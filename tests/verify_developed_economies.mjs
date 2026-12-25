import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const raw = fs.readFileSync('public/data/developed-economies.json', 'utf8');
const data = JSON.parse(raw);

// 1. Dataset completeness & integrity
assert.equal(data.economies.length, 41, 'Must cover all 41 IMF advanced economies');
const isoSet = new Set();
const sectorSet = new Set(data.sectors.map((s) => s.id));
assert.equal(sectorSet.size, 8, 'Must define 8 core sectors');

const mustHaveIso3 = [
  'USA', 'DEU', 'JPN', 'GBR', 'FRA', 'ITA', 'CAN',
  'NLD', 'BEL', 'AUT', 'ESP', 'PRT', 'FIN', 'IRL', 'LUX',
  'GRC', 'SVK', 'SVN', 'EST', 'LTU', 'LVA', 'CYP', 'MLT', 'HRV',
  'CHE', 'SWE', 'NOR', 'DNK', 'ISL', 'CZE', 'AND', 'SMR',
  'KOR', 'AUS', 'NZL', 'SGP', 'HKG', 'TWN', 'MAC', 'ISR', 'PRI'
];
for (const code of mustHaveIso3) {
  assert.ok(data.economies.some((e) => e.iso3 === code), `Missing IMF advanced economy ${code}`);
}

for (const e of data.economies) {
  assert.ok(!isoSet.has(e.iso3), `Duplicate iso3: ${e.iso3}`);
  isoSet.add(e.iso3);
  const sum = e.industrySplit.agri + e.industrySplit.ind + e.industrySplit.svc;
  assert.ok(Math.abs(sum - 100) <= 0.15, `${e.iso3} industry split sum != 100 (${sum})`);
  assert.ok(e.brands.length >= 3, `${e.iso3} must list at least 3 brands`);
  assert.ok(e.advantages.length >= 2, `${e.iso3} must list at least 2 advantages`);
  assert.ok(e.sectors.every((s) => sectorSet.has(s)), `${e.iso3} references invalid sector`);
}
assert.ok(data.chinaBenchmark && data.chinaBenchmark.iso3 === 'CHN', 'Missing China benchmark baseline');

// 2. Verify index.html wiring
const html = fs.readFileSync('public/index.html', 'utf8');
assert.ok(html.includes('<script src="/finhub-developed-economies.js"></script>'), 'index.html missing script tag');
assert.ok(html.includes('developed_industry'), 'index.html missing developed_industry tab hook');

// 3. VM render + search + IME + sector + expand test
const src = fs.readFileSync('public/finhub-developed-economies.js', 'utf8');
const box = { innerHTML: '' };
const styleNodes = [];
const mockDoc = {
  getElementById(id) {
    if (id === 'macro-tab-content') return box;
    if (id === 'fhde-scoped-styles') return styleNodes[0] || null;
    if (id === 'fhde-search-input') return { value: mod.getState().searchQuery, selectionStart: mod.getState().searchQuery.length, focus() {}, setSelectionRange() {} };
    return null;
  },
  createElement() { return { id: '', textContent: '' }; },
  head: { appendChild(n) { styleNodes.push(n); } }
};
const sandbox = {
  window: { state: { lang: 'zh' } },
  document: mockDoc,
  console,
  fetch: async () => ({ ok: true, json: async () => data })
};
sandbox.globalThis = sandbox;
vm.runInNewContext(src, sandbox);

const mod = sandbox.window.FinHubDevelopedEconomies;
assert.ok(mod, 'FinHubDevelopedEconomies must attach to window');
mod.init(data);
mod.render('macro-tab-content');

assert.ok(box.innerHTML.includes('IMF 41 个发达经济体'), 'Render must show 41 coverage title');
assert.ok(box.innerHTML.includes('中国内地（对照基线）'), 'Render must show China benchmark');
assert.ok(box.innerHTML.includes('台积电') || box.innerHTML.includes('中国台湾'), 'Render must include Taiwan economy');
assert.ok(box.innerHTML.includes('中国香港'), 'Render must include Hong Kong');
assert.ok(box.innerHTML.includes('中国澳门'), 'Render must include Macao');
assert.ok(box.innerHTML.includes('fhde-stack-table'), 'Render must include refactored 3-sector stacked chart grid');
assert.ok(box.innerHTML.includes('<span>工业</span>') && box.innerHTML.includes('<span>含制造业</span>') && box.innerHTML.includes('<span>服务业</span>'), 'Stacked chart must show 3 aligned column headers');
assert.ok(box.innerHTML.includes('fhde-seg-ind-mfg'), 'Stacked chart must include manufacturing sub-layer hatch');
assert.ok(box.innerHTML.includes('中国内地（对照）') && box.innerHTML.includes('is-bm'), 'Stacked chart must highlight China benchmark row cleanly');
assert.ok(styleNodes[0].textContent.includes('#6B9E78') && styleNodes[0].textContent.includes('#E07A5F') && styleNodes[0].textContent.includes('#2B4C7E') && styleNodes[0].textContent.includes('#FDF6E3'), 'Must apply new soft palette and benchmark row tint');
assert.ok(box.innerHTML.includes('按工业占比') && box.innerHTML.includes('按制造业占比') && box.innerHTML.includes('按服务业占比'), 'Must include quick sort buttons');
assert.ok(box.innerHTML.includes('>6.8%<'), 'Benchmark agri segment >= 5% must display internal percentage');
assert.ok(!box.innerHTML.includes('>0.9%<'), 'USA agri segment < 5% must auto-hide internal percentage');

// IME guard test: during composition, search query must NOT change
mod.onSearchCompStart();
mod.setSearch('zho', { isComposing: true });
assert.equal(mod.getState().searchQuery, '', 'Must ignore search while composing');
mod.onSearchCompEnd('台积电');
assert.equal(mod.getState().searchQuery, '台积电');
assert.equal(mod.getFilteredEconomies().length, 1);
assert.equal(mod.getFilteredEconomies()[0].iso3, 'TWN');

// Sector filter test
mod.setSearch('', null, true);
mod.setSector('semi');
const semiList = mod.getFilteredEconomies();
assert.ok(semiList.length >= 6 && semiList.some((e) => e.iso3 === 'NLD'), 'Semi sector filter must include Netherlands (ASML)');

// Expand card test
mod.setSector('all');
mod.toggleExpand('CHE');
assert.ok(box.innerHTML.includes('罗氏') && box.innerHTML.includes('瑞银集团'), 'Expanded CHE card must show Roche & UBS');

console.log('verify_developed_economies PASS', {
  economies: data.economies.length,
  sectors: data.sectors.length,
  totalBrands: data.economies.reduce((s, e) => s + e.brands.length, 0),
  semiCount: semiList.length
});
