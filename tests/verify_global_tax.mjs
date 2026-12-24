import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const rootDir = process.cwd();
const taxPath = path.join(rootDir, 'public', 'data', 'global-tax.json');
const mapPath = path.join(rootDir, 'public', 'data', 'world-map.json');
const jsPath = path.join(rootDir, 'public', 'finhub-global-tax.js');
const cssPath = path.join(rootDir, 'public', 'finhub-global-tax.css');
const htmlPath = path.join(rootDir, 'public', 'index.html');

const taxData = JSON.parse(fs.readFileSync(taxPath, 'utf8'));
const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
const jsCode = fs.readFileSync(jsPath, 'utf8');
const cssCode = fs.readFileSync(cssPath, 'utf8');
const htmlCode = fs.readFileSync(htmlPath, 'utf8');

// 1. Dataset integrity
assert.equal(taxData.jurisdictions.length, 37, 'Expected 37 jurisdictions');
assert.equal(taxData.meta.jurisdictionCount, taxData.jurisdictions.length, 'meta.jurisdictionCount mismatch');
assert.ok(taxData.templates.length >= 5, 'Expected >=5 templates');
assert.ok(taxData.riskTopics.length >= 5, 'Expected >=5 riskTopics');
assert.ok(taxData.quizQuestions.length >= 4, 'Expected >=4 quizQuestions');

const iso3Set = new Set(mapData.countries.map((c) => c.iso3));
const seenCodes = new Set();
const seenIso3 = new Set();
const validRegimes = new Set(Object.keys(taxData.regimeMeta));
const validRegions = new Set(Object.keys(taxData.regionMeta));
const radarKeys = ['income', 'capital', 'corporate', 'exit', 'estate', 'compliance'];

for (const j of taxData.jurisdictions) {
  assert.ok(j.code && !seenCodes.has(j.code), `Duplicate or missing code: ${j.code}`);
  seenCodes.add(j.code);
  assert.ok(j.iso3 && !seenIso3.has(j.iso3), `Duplicate or missing iso3: ${j.iso3}`);
  seenIso3.add(j.iso3);
  assert.ok(validRegimes.has(j.regime), `Invalid regime for ${j.code}: ${j.regime}`);
  assert.ok(validRegions.has(j.region), `Invalid region for ${j.code}: ${j.region}`);
  assert.ok(j.taxYear && j.source && j.pitfallZh && j.residencyRuleZh, `Missing core fields for ${j.code}`);
  assert.ok(j.burdenIndex >= 0 && j.burdenIndex <= 100, `Invalid burdenIndex for ${j.code}`);
  for (const rk of radarKeys) {
    assert.equal(typeof j.radar[rk], 'number', `Missing radar.${rk} for ${j.code}`);
    assert.ok(j.radar[rk] >= 0 && j.radar[rk] <= 100, `Out of range radar.${rk} for ${j.code}`);
  }
  assert.ok(Array.isArray(j.pitModel?.brackets) && j.pitModel.brackets.length >= 1, `Missing pitModel.brackets for ${j.code}`);
  let prevCap = 0;
  for (const [cap, rate] of j.pitModel.brackets) {
    assert.ok(cap > prevCap, `Brackets not ascending for ${j.code}`);
    assert.ok(rate >= 0 && rate <= 0.65, `Unreasonable bracket rate for ${j.code}: ${rate}`);
    prevCap = cap;
  }
  // Ensure either polygon exists in world-map.json by ISO3 OR pin marker is provided
  const hasPoly = iso3Set.has(j.iso3);
  const hasPin = Array.isArray(j.pin) && j.pin.length === 2;
  assert.ok(hasPoly || hasPin, `Jurisdiction ${j.code} (${j.iso3}) missing both map polygon and pin`);
}

// Specific check for Canada iso3 mapping (world-map.json has CA->CAF iso2 quirk)
const ca = taxData.jurisdictions.find((j) => j.code === 'CA');
assert.equal(ca.iso3, 'CAN', 'Canada must map via ISO3 CAN');
assert.ok(iso3Set.has('CAN'), 'world-map.json must contain CAN');

// 2. HTML & CSS wiring checks
for (const token of [
  '/finhub-global-tax.css',
  '/finhub-global-tax.js',
  'sec-macro-global-tax',
  'global-tax-module-root',
  'FinHubGlobalTax.render()',
  'FinHubGlobalTax.init()'
]) {
  assert.ok(htmlCode.includes(token), `public/index.html missing required hook: ${token}`);
}
assert.ok(cssCode.includes('.fhgt-root') && cssCode.includes('.fhgt-modal'), 'CSS missing core selectors');

// 3. VM execution: unit-test computeTaxScenario + render all 5 tabs & modal
const rootEl = {
  innerHTML: '',
  querySelectorAll: () => [],
  querySelector: () => null
};
const sandbox = {
  window: { innerWidth: 1280, innerHeight: 800, __finhubBridge: { getLang: () => 'zh' } },
  document: {
    getElementById: (id) => (id === 'global-tax-module-root' ? rootEl : null),
    createElement: () => ({ id: '', className: '', innerHTML: '', style: {}, classList: { add() {}, remove() {} } }),
    body: { appendChild() {} }
  },
  fetch: async (url) => ({
    ok: true,
    status: 200,
    json: async () => (url.includes('world-map.json') ? mapData : taxData)
  }),
  console,
  Math,
  Number,
  String,
  Array,
  Object,
  JSON,
  Set
};
sandbox.window.document = sandbox.document;
vm.runInNewContext(jsCode, sandbox, { filename: 'public/finhub-global-tax.js' });

const api = sandbox.window.FinHubGlobalTax;
assert.ok(api, 'window.FinHubGlobalTax not exported');
await api.init();

// Check rendered HTML for all tabs & modal
for (const tab of ['map', 'compare', 'calc', 'radar', 'quiz']) {
  api.setTab(tab);
  assert.ok(rootEl.innerHTML.length > 500, `Tab ${tab} rendered too little HTML`);
  assert.ok(!rootEl.innerHTML.includes('undefined'), `Tab ${tab} contains raw "undefined"`);
}

// Check map tab uses iso3 paths & Canada polygon is mapped
api.setTab('map');
assert.ok(rootEl.innerHTML.includes('data-gt-code="CA"'), 'Map must render interactive Canada path');
assert.ok(rootEl.innerHTML.includes('data-gt-code="HK"'), 'Map must render Hong Kong pin');
assert.ok(rootEl.innerHTML.includes('data-gt-code="KY"'), 'Map must render Cayman pin');
assert.ok(rootEl.innerHTML.includes('data-gt-code="VG"'), 'Map must render BVI pin');

// Check detail modal opens cleanly
api.openCountry('SG');
assert.ok(rootEl.innerHTML.includes('fhgt-modal'), 'Detail modal did not render for SG');
assert.ok(rootEl.innerHTML.includes('新加坡'), 'Detail modal missing SG Chinese name');

// Check calculator math sanity
const byCode = Object.fromEntries(taxData.jurisdictions.map((j) => [j.code, j]));
const zero = api.computeTaxScenario(byCode.CN, { salary: 0, dividend: 0, cgt: 0, rental: 0 });
assert.equal(zero.totalTax, 0);
assert.equal(zero.etr, 0);

const founder = { salary: 120000, dividend: 80000, cgt: 2000000, rental: 0 };
const rCN = api.computeTaxScenario(byCode.CN, founder);
const rUS = api.computeTaxScenario(byCode.US, founder);
const rHK = api.computeTaxScenario(byCode.HK, founder);
const rSG = api.computeTaxScenario(byCode.SG, founder);
const rAE = api.computeTaxScenario(byCode.AE, founder);

assert.equal(rAE.totalTax, 0, 'UAE personal tax scenario should be 0');
assert.equal(rHK.cgtTax, 0, 'HK equity CGT should be 0');
assert.equal(rSG.cgtTax, 0, 'SG equity CGT should be 0');
assert.ok(rCN.totalTax > rHK.totalTax, 'CN founder tax should exceed HK');
assert.ok(rUS.totalTax > rSG.totalTax, 'US founder tax should exceed SG');
assert.ok(rCN.etr > 15 && rCN.etr < 35, `Unexpected CN founder ETR: ${rCN.etr}`);
assert.ok(rUS.etr > 18 && rUS.etr < 35, `Unexpected US founder ETR: ${rUS.etr}`);

// Check social cap works
const execHigh = api.computeTaxScenario(byCode.HK, { salary: 1000000, dividend: 0, cgt: 0, rental: 0 });
assert.equal(execHigh.socialTax, byCode.HK.pitModel.socialCapUsd, 'HK MPF cap not enforced');

console.log('verify_global_tax PASS:', {
  jurisdictions: taxData.jurisdictions.length,
  cnFounderEtr: rCN.etr.toFixed(1) + '%',
  usFounderEtr: rUS.etr.toFixed(1) + '%',
  hkFounderEtr: rHK.etr.toFixed(1) + '%',
  sgFounderEtr: rSG.etr.toFixed(1) + '%',
  aeFounderEtr: rAE.etr.toFixed(1) + '%'
});
