import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const data = JSON.parse(fs.readFileSync('public/data/global-brands-100.json', 'utf8'));
const src = fs.readFileSync('public/finhub-global-brands.js', 'utf8');
const html = fs.readFileSync('public/index.html', 'utf8');

// 1. Dataset 100-brand & 8-dimension integrity
assert.equal(data.brands.length, 100, 'Must contain exactly 100 global brands');
assert.equal(data.sectors.length, 10, 'Must contain 10 sectors');
const secIds = new Set(data.sectors.map((s) => s.id));
const seenIds = new Set();
const countries = new Set();

for (const b of data.brands) {
  assert.ok(!seenIds.has(b.id), `Duplicate brand id: ${b.id}`);
  seenIds.add(b.id);
  assert.ok(secIds.has(b.sector), `Invalid sector on ${b.id}: ${b.sector}`);
  assert.ok(b.zh && b.en && b.iso3 && b.countryZh && b.hqCity, `Missing identity fields on ${b.id}`);
  assert.ok(Number.isFinite(b.founded) && b.founded >= 1300 && b.founded <= 2025, `Invalid founded year on ${b.id}`);
  assert.ok(b.founders && b.originStory && b.philosophy && b.highlight, `Missing narrative dims on ${b.id}`);
  assert.ok(Array.isArray(b.products) && b.products.length >= 2, `Missing products on ${b.id}`);
  assert.ok(Array.isArray(b.milestones) && b.milestones.length >= 3, `Missing milestones on ${b.id}`);
  assert.ok(Number.isFinite(b.revUsdB) && b.revUsdB > 0 && b.revMeta, `Invalid revenue metadata on ${b.id}`);
  countries.add(b.iso3);
}
assert.ok(countries.size >= 18, `Expected broad global country coverage, got ${countries.size}`);

// 2. index.html wiring assertions
assert.ok(html.includes('<script src="/finhub-macro-poster.js"></script>'), 'index.html missing finhub-macro-poster.js');
assert.ok(html.includes('<script src="/finhub-global-brands.js"></script>'), 'index.html missing finhub-global-brands.js');
assert.ok(html.includes('id="sec-macro-global-brands"'), 'index.html missing sec-macro-global-brands section');
assert.ok(html.includes('id="global-brands-module-root"'), 'index.html missing global-brands-module-root');
assert.ok(html.includes('global_brands_full'), 'index.html missing global_brands_full poster mode');

// 3. VM runtime: 4 tabs + IME guard + Detail modal + PK + 12 poster combos
const rootEl = { innerHTML: '' };
const styleNodes = [];
const mockDoc = {
  getElementById(id) {
    if (id === 'global-brands-module-root') return rootEl;
    if (id === 'fhgb-scoped-styles') return styleNodes[0] || null;
    if (id === 'fhgb-search-input') return { value: mod.getState().searchQuery, selectionStart: mod.getState().searchQuery.length, focus() {}, setSelectionRange() {} };
    return null;
  },
  createElement() { return { id: '', textContent: '' }; },
  head: { appendChild(n) { styleNodes.push(n); } }
};

function createMockCanvas() {
  const ctx = {
    font: '16px sans-serif', fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, textAlign: 'left', textBaseline: 'alphabetic',
    setTransform() {}, fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, arc() {}, arcTo() {},
    closePath() {}, stroke() {}, fill() {}, clip() {}, save() {}, restore() {}, drawImage() {}, fillText() {},
    measureText(str) {
      const m = String(this.font || '').match(/(\d+(?:\.\d+)?)px/);
      const fsPx = m ? parseFloat(m[1]) : 16;
      let w = 0;
      for (const ch of Array.from(String(str || ''))) w += /[\u4e00-\u9fff]/.test(ch) ? fsPx * 1.02 : fsPx * 0.58;
      return { width: w };
    }
  };
  return { width: 0, height: 0, getContext() { return ctx; } };
}

const sandbox = { window: { state: { lang: 'zh' } }, document: mockDoc, console, Promise };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);

const mod = sandbox.window.FinHubGlobalBrands;
assert.ok(mod, 'FinHubGlobalBrands must attach to window');
await mod.init(data);

assert.ok(rootEl.innerHTML.includes('100 家'), 'Gallery must show 100 brands KPI');
assert.ok(rootEl.innerHTML.includes('劳力士') && rootEl.innerHTML.includes('贵州茅台'), 'Gallery must render representative brands');

// IME guard test
mod.onSearchCompStart();
mod.setSearch('laolishi', { isComposing: true });
assert.equal(mod.getState().searchQuery, '', 'IME composing must not mutate searchQuery');
mod.onSearchCompEnd('劳力士');
assert.equal(mod.getFilteredBrands().length, 1);
assert.equal(mod.getFilteredBrands()[0].id, 'rolex');
mod.resetFilters();

// Detail modal test (8 dimensions)
mod.openDetail('hermes');
assert.ok(rootEl.innerHTML.includes('01 · 品牌起源与创始人') && rootEl.innerHTML.includes('06 · 传播亮点 / 商业冷知识') && rootEl.innerHTML.includes('爱马仕'), 'Detail modal must display all 8-dimension sections');
mod.closeDetail();

// Other 3 views
mod.setTab('matrix');
assert.ok(rootEl.innerHTML.includes('全球百强品牌所属国家/地区分布'), 'Matrix tab must render');
mod.setTab('timeline');
assert.ok(rootEl.innerHTML.includes('1900 以前 (百年世家)'), 'Timeline tab must render');
mod.setTab('pk');
mod.applyPkPreset('toyota_byd');
assert.ok(rootEl.innerHTML.includes('丰田') && rootEl.innerHTML.includes('特斯拉') && rootEl.innerHTML.includes('比亚迪'), 'PK tab must render 3-way comparison');

// 3 layouts x 4 formats = 12 brand poster combos
let posterCombos = 0;
for (const lay of mod.POSTER_LAYOUTS) {
  for (const fmt of mod.POSTER_FORMATS) {
    mod.updatePosterField('layout', lay.id, true);
    mod.updatePosterField('format', fmt.id, true);
    const canvas = createMockCanvas();
    const audit = mod.drawPosterCanvas(canvas, null);
    assert.ok(audit.ok, `Brand poster failed audit for ${lay.id}@${fmt.id}: ${JSON.stringify(audit.violations)}`);
    assert.equal(canvas.width, fmt.w * 2);
    assert.equal(canvas.height, fmt.h * 2);
    posterCombos += 1;
  }
}

console.log('verify_global_brands PASS', {
  brands: data.brands.length,
  sectors: data.sectors.length,
  countries: countries.size,
  posterCombos
});
