import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const data = JSON.parse(fs.readFileSync('public/data/global-brands-100.json', 'utf8'));
const src = fs.readFileSync('public/finhub-global-brands.js', 'utf8');
const html = fs.readFileSync('public/index.html', 'utf8');

// 1. Strict Zero-Beige Audit on finhub-global-brands.js
const forbiddenBeige = ['#F7F4EC', '#EFEAE0', '#FDF6E3', '#DDD5C5', '#B8862D', 'rgba(184,134,45'];
for (const bad of forbiddenBeige) {
  assert.ok(!src.toUpperCase().includes(bad.toUpperCase()), `Found forbidden beige/warm-yellow token in finhub-global-brands.js: ${bad}`);
}
assert.ok(src.includes('#F8F9FA') && src.includes('#FFFFFF') && src.includes('#E5E7EB'), 'Missing Gallery White palette tokens');
assert.ok(src.includes('#0B0D12') && src.includes('#141821') && src.includes('#262C3A'), 'Missing Obsidian Dark palette tokens');
assert.ok(src.includes('tabular-nums'), 'Must enforce font-variant-numeric: tabular-nums');

// 2. Dataset 100-brand & 12-dimension integrity
assert.equal(data.brands.length, 100, 'Must contain exactly 100 global brands');
assert.equal(data.sectors.length, 10, 'Must contain 10 sectors');
const secIds = new Set(data.sectors.map((s) => s.id));
const seenIds = new Set();
const countries = new Set();

for (const b of data.brands) {
  assert.ok(!seenIds.has(b.id), `Duplicate brand id: ${b.id}`);
  seenIds.add(b.id);
  assert.ok(secIds.has(b.sector), `Invalid sector on ${b.id}: ${b.sector}`);
  assert.ok(/^#[0-9A-Fa-f]{6}$/.test(b.brandColor), `Invalid brandColor on ${b.id}: ${b.brandColor}`);
  assert.ok(b.textColor === '#FFFFFF' || b.textColor === '#111827', `Invalid textColor on ${b.id}: ${b.textColor}`);
  assert.ok(b.domain && b.domain.includes('.'), `Missing domain fallback on ${b.id}`);
  assert.ok(b.headquarters && b.founder && b.marketCap && b.profitMargin, `Missing 12-dim fields on ${b.id}`);
  assert.ok(Array.isArray(b.revenueBreakdown) && b.revenueBreakdown.length >= 2, `Missing revenueBreakdown on ${b.id}`);
  const sumShare = b.revenueBreakdown.reduce((s, x) => s + x.share, 0);
  assert.equal(sumShare, 100, `${b.id} revenueBreakdown sum must equal 100 (got ${sumShare})`);
  assert.ok(Array.isArray(b.businessModelTags) && b.businessModelTags.length >= 2 && b.businessModelTags.length <= 4, `Invalid businessModelTags on ${b.id}`);
  countries.add(b.iso3);
}

// 3. index.html wiring assertions
assert.ok(html.includes('<script src="/finhub-global-brands.js"></script>'), 'index.html missing finhub-global-brands.js');
assert.ok(html.includes('id="sec-macro-global-brands"'), 'index.html missing sec-macro-global-brands');
assert.ok(html.includes('global_brands_full'), 'index.html missing global_brands_full poster mode');

// 4. VM runtime: Dual-Theme + BrandLogo zero-broken-image + 4 views + IME + 4 poster modes x 2 themes x 2x/3x
const rootEl = { innerHTML: '' };
const styleNodes = [];
const mockDoc = {
  getElementById(id) {
    if (id === 'global-brands-module-root') return rootEl;
    if (id === 'fhgb-scoped-styles-v2') return styleNodes[0] || null;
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

// Verify all 100 BrandLogos have CORS + fallback monogram (0 broken images possible)
for (const b of data.brands) {
  const logoHtml = mod.renderBrandLogoHtml(b, 40);
  assert.ok(logoHtml.includes('fhgb-logo-mono'), `BrandLogo missing monogram fallback for ${b.id}`);
  assert.ok(logoHtml.includes('crossorigin="anonymous"'), `BrandLogo missing CORS attribute for ${b.id}`);
  assert.ok(logoHtml.includes('onerror='), `BrandLogo missing onerror fallback for ${b.id}`);
}

// Verify Dual Theme switching
assert.ok(rootEl.innerHTML.includes('data-theme="light"'), 'Default theme must be Gallery White (light)');
mod.setTheme('dark');
assert.ok(rootEl.innerHTML.includes('data-theme="dark"'), 'Dark theme switch must apply Obsidian Dark');
mod.setTheme('light');

// Verify IME guard
mod.onSearchCompStart();
mod.setSearch('aimashi', { isComposing: true });
assert.equal(mod.getState().searchQuery, '', 'IME composing must not mutate searchQuery');
mod.onSearchCompEnd('爱马仕');
assert.ok(mod.getFilteredBrands().some((b) => b.id === 'hermes'), 'Search for 爱马仕 must match hermes');
mod.resetFilters();

// Verify Bento 12-dimension Detail Modal
mod.openDetail('apple');
assert.ok(rootEl.innerHTML.includes('核心业务营收占比结构') && rootEl.innerHTML.includes('商业模式标签') && rootEl.innerHTML.includes('$3.5T'), 'Bento detail modal must display new 12-dim fields');
mod.closeDetail();

// Verify Matrix (Power Map), Timeline, and PK (Tale of the Tape)
mod.setTab('matrix');
assert.ok(rootEl.innerHTML.includes('fhgb-mini-chip') && rootEl.innerHTML.includes('fhgb-logo-badge'), 'Matrix must embed brand logo badges');
mod.setTab('timeline');
assert.ok(rootEl.innerHTML.includes('fhgb-era-item') && rootEl.innerHTML.includes('fhgb-logo-badge'), 'Timeline must embed micro brand logos');
mod.setTab('pk');
mod.applyPkPreset('apple_huawei');
assert.ok(rootEl.innerHTML.includes('fhgb-pk-tug') && rootEl.innerHTML.includes('苹果') && rootEl.innerHTML.includes('华为'), 'PK tab must render bidirectional comparison bars');

// Verify 4 poster modes x 2 themes + Treemap scopes + 2x/3x scale
let posterAudits = 0;
for (const lay of mod.POSTER_LAYOUTS) {
  for (const theme of ['light', 'dark']) {
    mod.updatePosterField('layout', lay.id, true);
    mod.updatePosterField('theme', theme, true);
    mod.updatePosterField('scale', theme === 'dark' ? 3 : 2, true);
    const canvas = createMockCanvas();
    const audit = mod.drawPosterCanvas(canvas);
    assert.ok(audit.ok, `Poster audit failed for ${lay.id}@${theme}: ${JSON.stringify(audit.violations)}`);
    assert.ok(audit.titleWithin20, `Poster title exceeds 20 chars for ${lay.id}: ${audit.titleChars}`);
    const expectedScale = theme === 'dark' ? 3 : 2;
    assert.equal(canvas.width, 1080 * expectedScale);
    assert.equal(canvas.height, 1440 * expectedScale);
    posterAudits += 1;
  }
}

// Extra Treemap scope audits (Top 20 rev, Top 15 cap, China, Luxury)
for (const sc of ['top20_rev', 'top15_cap', 'country:CHN', 'sector:luxury_fash']) {
  mod.updatePosterField('layout', 'treemap', true);
  mod.updatePosterField('treemapScope', sc, true);
  const canvas = createMockCanvas();
  const audit = mod.drawPosterCanvas(canvas);
  assert.ok(audit.ok, `Treemap scope ${sc} failed audit: ${JSON.stringify(audit.violations)}`);
  posterAudits += 1;
}

console.log('verify_global_brands V2 PASS', {
  brands: data.brands.length,
  zeroBeigeVerified: true,
  all100LogosCorsVerified: true,
  posterAuditsPassed: posterAudits
});
