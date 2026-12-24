import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const rootDir = process.cwd();
const taxPath = path.join(rootDir, 'public', 'data', 'global-tax.json');
const mapPath = path.join(rootDir, 'public', 'data', 'world-map.json');
const citiesPath = path.join(rootDir, 'public', 'data', 'global-cities.json');
const qrPath = path.join(rootDir, 'public', 'assets', 'wechat-official-qr.webp');
const jsPath = path.join(rootDir, 'public', 'finhub-global-tax.js');
const cssPath = path.join(rootDir, 'public', 'finhub-global-tax.css');
const htmlPath = path.join(rootDir, 'public', 'index.html');

const taxData = JSON.parse(fs.readFileSync(taxPath, 'utf8'));
const mapData = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
const citiesData = JSON.parse(fs.readFileSync(citiesPath, 'utf8'));
const jsCode = fs.readFileSync(jsPath, 'utf8');
const cssCode = fs.readFileSync(cssPath, 'utf8');
const htmlCode = fs.readFileSync(htmlPath, 'utf8');

// 0. Verify official QR asset byte-for-byte SHA256 matches BRAND-CURRENT.json
assert.ok(fs.existsSync(qrPath), 'Missing public/assets/wechat-official-qr.webp');
const qrHash = crypto.createHash('sha256').update(fs.readFileSync(qrPath)).digest('hex');
assert.equal(qrHash, 'ce145a0e07513b274b91d1bc10f6965e9d1650d0a8703f99edf01a0ab0b5492c', 'QR SHA256 mismatch');

// 1. Dataset integrity (including V2 policyTimeline + V3 tenYearTrends)
assert.equal(taxData.jurisdictions.length, 37, 'Expected 37 jurisdictions');
assert.equal(taxData.meta.jurisdictionCount, taxData.jurisdictions.length);
assert.ok(taxData.policyTimeline.length >= 12);
assert.ok(taxData.tenYearTrends && taxData.tenYearTrends.years.length === 11, 'Expected 11 years (2016-2026)');
assert.equal(taxData.tenYearTrends.years[0], 2016);
assert.equal(taxData.tenYearTrends.years[10], 2026);
for (const mk of ['cit', 'pit', 'burden']) {
  const s = taxData.tenYearTrends.metrics[mk]?.series;
  assert.ok(s && Object.keys(s).length >= 12, `Expected >=12 series for tenYearTrends.${mk}`);
  for (const [cc, arr] of Object.entries(s)) {
    assert.equal(arr.length, 11, `Series ${mk}.${cc} must have 11 points`);
  }
}
assert.ok(taxData.tenYearTrends.inflections.length >= 8, 'Expected >=8 policy inflections');
assert.ok(taxData.cnBenchmark && taxData.cnBenchmark.groups.length === 4, 'Expected 4 cnBenchmark groups');
assert.ok(taxData.cnBenchmark.traits.length >= 4, 'Expected >=4 cnBenchmark traits');

const iso3Set = new Set(mapData.countries.map((c) => c.iso3));
for (const j of taxData.jurisdictions) {
  assert.ok(iso3Set.has(j.iso3) || (Array.isArray(j.pin) && j.pin.length === 2), `Missing map geometry/pin for ${j.code}`);
}
assert.equal(taxData.jurisdictions.find((j) => j.code === 'CA').iso3, 'CAN');

// 2. HTML & CSS wiring checks
for (const token of [
  '/finhub-global-tax.css', '/finhub-global-tax.js', 'sec-macro-global-tax',
  'global-tax-module-root', 'FinHubGlobalTax.render()', 'FinHubGlobalTax.init()',
  'global_tax_full', 'global_tax_anim', 'FinHubGlobalTax.renderPosterControls()',
  'FinHubGlobalTax.renderAnimPosterControls()', 'FinHubGlobalTax.drawPosterCanvas(canvas, st)',
  'FinHubGlobalTax.drawAnimPosterFrame(ctx, st, pOverride)', 'FinHubGlobalTax.getPosterFilenameSlug()',
  'FinHubGlobalTax.getAnimFilenameSlug()'
]) {
  assert.ok(htmlCode.includes(token), `public/index.html missing hook: ${token}`);
}
for (const cls of ['.fhgt-acc-list', '.fhgt-diorama-card', '.fhgt-race-wrap', '.fhgt-timeline', '.fhgt-netsav-panel']) {
  assert.ok(cssCode.includes(cls), `CSS missing selector: ${cls}`);
}

// 3. VM execution: test all 6 tabs, collapsible default, 3D paper-cut, 10Y race/line, and posters
const rootEl = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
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
    json: async () => (url.includes('world-map.json') ? mapData : (url.includes('global-cities.json') ? citiesData : taxData))
  }),
  console, Math, Number, String, Array, Object, JSON, Set,
  setInterval: () => 1, clearInterval: () => {}
};
sandbox.window.document = sandbox.document;
vm.runInNewContext(jsCode, sandbox, { filename: 'public/finhub-global-tax.js' });

const api = sandbox.window.FinHubGlobalTax;
await api.init();

// All 6 tabs render cleanly
for (const tab of ['map', 'trends', 'compare', 'calc', 'radar', 'quiz']) {
  api.setTab(tab);
  assert.ok(rootEl.innerHTML.length > 600, `Tab ${tab} too short`);
  assert.ok(!rootEl.innerHTML.includes('undefined'), `Tab ${tab} has undefined`);
}

// Map tab: default collapsed accordion + search + sort
api.setTab('map');
assert.ok(rootEl.innerHTML.includes('fhgt-acc-item'), 'Accordion rows missing');
assert.ok(!rootEl.innerHTML.includes('fhgt-acc-body'), 'Accordion should start collapsed by default');
assert.ok(rootEl.innerHTML.includes('fhgt-search-input'), 'Search input missing');
assert.ok(rootEl.innerHTML.includes('fhgt-sort-select'), 'Sort select missing');
assert.ok(rootEl.innerHTML.includes('data-gt-code="CA"'), 'Canada polygon missing');
assert.ok(rootEl.innerHTML.includes('data-gt-code="HK"'), 'HK pin missing');
assert.ok(rootEl.innerHTML.includes('fhgt-cn-strip'), 'China stage benchmark strip missing on map tab');

// Trends tab: Architectural 3D paper-cut diorama + dynamic race + static line
api.setTab('trends');
assert.ok(rootEl.innerHTML.includes('fhgt-dio-col'), '3D paper-cut prisms missing');
assert.ok(rootEl.innerHTML.includes('fhgtPaperShadow'), 'Paper-cut drop shadow filter missing');
assert.ok(rootEl.innerHTML.includes('fhgtFiberNoise'), 'Paper fiber turbulence filter missing');
assert.ok(rootEl.innerHTML.includes('fhgtIsoGrid'), 'Isometric dot-matrix grid missing');
assert.ok(rootEl.innerHTML.includes('fhgtPlinthShadow'), 'Stepped plinth shadow missing');
assert.ok(rootEl.innerHTML.includes('#D4AF37'), 'China gold filigree border missing');
for (const sw of ['#8C2D2D', '#C2593F', '#D48A5C', '#9EA8B0', '#2A7B76']) {
  assert.ok(rootEl.innerHTML.includes(sw), `Morandi paper color missing: ${sw}`);
}
for (const fullName of ['澳大利亚', '马来西亚', '阿联酋', '★ 中国']) {
  assert.ok(rootEl.innerHTML.includes(`>${fullName}</text>`), `Full horizontal label missing or truncated: ${fullName}`);
}
assert.ok(rootEl.innerHTML.includes('fhgt-dio-tooltip'), 'Frosted glass diorama tooltip container missing');
assert.ok(rootEl.innerHTML.includes('fhgt-dio-leader'), 'Dashed elbow leader layer missing');
assert.ok(cssCode.includes('#F4F5F7') && cssCode.includes('blur(12px)') && cssCode.includes('translateY(-12px)'), 'CSS missing architectural diorama tokens');
assert.ok(rootEl.innerHTML.includes('fhgt-race-wrap'), 'Dynamic racing bar missing');

// Test interpolation math
const rows2016 = api.getInterpolatedTrendRows('cit', 0);
const rows2026 = api.getInterpolatedTrendRows('cit', 10);
assert.ok(rows2016.find((r) => r.cc === 'US').val > 35, '2016 US CIT should be ~38.9%');
assert.ok(rows2026.find((r) => r.cc === 'US').val < 27, '2026 US CIT should be ~25.8%');
assert.ok(rows2016.find((r) => r.cc === 'AE').val === 0, '2016 UAE CIT should be 0%');
assert.ok(rows2026.find((r) => r.cc === 'AE').val === 9, '2026 UAE CIT should be 9%');

// Test 6 rich static poster layouts x 4 social formats AND capture fillText to assert explicit legends & China
const drawnTexts = [];
const noopCtx = {
  save() {}, restore() {}, translate() {}, scale() {}, beginPath() {}, arc() {}, fill() {}, stroke() {},
  setTransform() {}, fillRect() {}, strokeRect() {}, drawImage() {},
  fillText: (txt) => drawnTexts.push(String(txt || '')),
  measureText: (s) => ({ width: String(s || '').length * 8 }),
  fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left', canvas: null
};
const mockCanvas = { width: 0, height: 0, getContext: () => noopCtx };
noopCtx.canvas = mockCanvas;

const fmtDims = {
  wechat_34: [2160, 2880],
  douyin_916: [2160, 3840],
  square_11: [2160, 2160],
  slide_169: [3200, 1800]
};
const requiredTextsByTopic = {
  tax_index_atlas: ['0 极低', '77–100 极高', '★ 中国内地', '色阶说明'],
  cn_stage_benchmark: ['★中国68', '发达高税', '发展中/同阶段', '属地/低税枢纽'],
  tax_matrix_card: ['深绿 = 0% 免税', '深红 = 偏高', '★ 中国内地'],
  social_cover: ['全球征税', '属地征税', '68'],
  city_net_savings: ['红色 = 年度总税费', '青绿 = 税后生活净结余']
};
for (const topic of ['tax_index_atlas', 'cn_stage_benchmark', 'tax_matrix_card', 'social_cover', 'risk_cheatsheet', 'city_net_savings']) {
  api.updatePosterField('topic', topic);
  for (const [fmt, [ew, eh]] of Object.entries(fmtDims)) {
    drawnTexts.length = 0;
    api.updatePosterField('format', fmt);
    api.drawPosterCanvas(mockCanvas, { bg: '#FAF8F4', card: '#FFFFFF', ink: '#1A1918', sub: '#5F5A52', isDark: false });
    assert.equal(mockCanvas.width, ew, `Wrong width for ${topic}/${fmt}`);
    assert.equal(mockCanvas.height, eh, `Wrong height for ${topic}/${fmt}`);
    const joined = drawnTexts.join(' | ');
    for (const req of requiredTextsByTopic[topic] || []) {
      assert.ok(joined.includes(req), `Poster ${topic}/${fmt} missing required legend/China marker: ${req}`);
    }
  }
}

// Test dynamic 10Y animation frame renderer across ratios
for (const [ratio, [ew, eh]] of Object.entries({ '9:16': [1080, 1920], '3:4': [1080, 1440], '1:1': [1080, 1080], '16:9': [1600, 900] })) {
  api.updateAnimField('ratio', ratio);
  api.drawAnimPosterFrame(noopCtx, { bg: '#FAF8F4', card: '#FFFFFF', ink: '#1A1918', sub: '#5F5A52', isDark: false }, 0.5);
  assert.equal(mockCanvas.width, ew, `Wrong anim width for ${ratio}`);
  assert.equal(mockCanvas.height, eh, `Wrong anim height for ${ratio}`);
}

// Core tax math + global-cities net savings
const byCode = Object.fromEntries(taxData.jurisdictions.map((j) => [j.code, j]));
const founder = { salary: 120000, dividend: 80000, cgt: 2000000, rental: 0 };
assert.ok(api.computeTaxScenario(byCode.CN, founder).etr > 15);
assert.equal(api.computeTaxScenario(byCode.AE, founder).totalTax, 0);
assert.equal(api.resolveCityForJurisdiction('SG').isRef, false);
assert.equal(api.resolveCityForJurisdiction('US').isRef, false);

console.log('verify_global_tax V3.1 PASS:', {
  jurisdictions: taxData.jurisdictions.length,
  qrSha256Ok: true,
  trendYears: `${taxData.tenYearTrends.years[0]}-${taxData.tenYearTrends.years[10]}`,
  staticPosterCombos: 6 * 4,
  animRatios: 4,
  legendsAndChinaVerified: true
});
