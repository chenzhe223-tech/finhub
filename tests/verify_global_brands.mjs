import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const data = JSON.parse(fs.readFileSync('public/data/global-brands-100.json', 'utf8'));
const f500Data = JSON.parse(fs.readFileSync('public/data/fortune-global-500.json', 'utf8'));
const regSrc = fs.readFileSync('public/finhub-brand-svg-registry.js', 'utf8');
const posterSrc = fs.readFileSync('public/finhub-brands-poster.js', 'utf8');
const mainSrc = fs.readFileSync('public/finhub-global-brands.js', 'utf8');
const html = fs.readFileSync('public/index.html', 'utf8');

// 1. Strict Zero-Beige Audit across all 3 brand modules
const forbiddenBeige = ['#F7F4EC', '#EFEAE0', '#FDF6E3', '#DDD5C5', '#B8862D', 'rgba(184,134,45'];
for (const [name, content] of [['registry', regSrc], ['poster', posterSrc], ['main', mainSrc]]) {
  for (const bad of forbiddenBeige) {
    assert.ok(!content.toUpperCase().includes(bad.toUpperCase()), `Forbidden beige token ${bad} found in ${name}`);
  }
}
assert.ok(!posterSrc.includes('2X RETINA') && !posterSrc.includes('RETINA'), 'Poster must NOT contain debug RETINA text');
assert.ok(posterSrc.includes('FY2024/2025 · GLOBAL BUSINESS MAP'), 'Obsidian Dark Pro must display magazine header');
assert.ok(posterSrc.includes('全球营收最高的 15 大商业帝国'), 'Default Treemap title must match spec');
assert.ok(posterSrc.includes('exportBookSculptureVideo') && posterSrc.includes('captureStream(60)'), 'Must support 60fps 6s video export');

// 2. index.html wiring assertions
assert.ok(html.includes('<script src="/finhub-brand-svg-registry.js"></script>'), 'index.html missing registry script');
assert.ok(html.includes('<script src="/finhub-brands-poster.js"></script>'), 'index.html missing brands poster script');
assert.ok(html.includes('window.FinHubBrandsPoster.stopBookLoop()'), 'stopPosterAnimation must stop 3D book loop');
// Regression guard: renderAll() and renderSidebarAndLayout() MUST re-mount FinHubGlobalBrands after rebuilding sections-root
const renderAllMatch = html.match(/function renderAll\(\) \{[\s\S]*?\n    \}/);
assert.ok(renderAllMatch && renderAllMatch[0].includes('window.FinHubGlobalBrands.render()'), 'renderAll() must invoke FinHubGlobalBrands.render() to prevent blank module after layout rebuild');
assert.ok(html.includes('window.FinHubGlobalBrands.getState().initialized'), 'renderSidebarAndLayout() must re-render FinHubGlobalBrands after replacing sections-root');

// 3. VM runtime: Registry + Poster Engine + Main Module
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
  const texts = [];
  const ctx = {
    font: '16px sans-serif', fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, globalAlpha: 1,
    textAlign: 'left', textBaseline: 'alphabetic', lineCap: 'butt',
    setTransform() {}, transform() {}, translate() {}, scale() {}, rotate() {},
    fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, quadraticCurveTo() {},
    arc() {}, arcTo() {}, ellipse() {}, roundRect() {}, rect() {}, closePath() {},
    stroke() {}, fill() {}, clip() {}, save() {}, restore() {}, drawImage() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    fillText(t) { texts.push(String(t)); },
    measureText(str) {
      const m = String(this.font || '').match(/(\d+(?:\.\d+)?)px/);
      const fsPx = m ? parseFloat(m[1]) : 16;
      let w = 0;
      for (const ch of Array.from(String(str || ''))) w += /[\u4e00-\u9fff]/.test(ch) ? fsPx * 1.02 : fsPx * 0.58;
      return { width: w };
    }
  };
  return { width: 0, height: 0, texts, getContext() { return ctx; } };
}

const sandbox = { window: { state: { lang: 'zh', posterMode: 'global_brands_full' } }, document: mockDoc, console, Promise, Date };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(regSrc, sandbox);
vm.runInContext(posterSrc, sandbox);
vm.runInContext(mainSrc, sandbox);

const reg = sandbox.window.FinHubBrandSvgRegistry;
const poster = sandbox.window.FinHubBrandsPoster;
const mod = sandbox.window.FinHubGlobalBrands;
assert.ok(reg && poster && mod, 'All 3 global brand engines must attach to window');

// 4. Verify Top 15 Revenue Empires 100% covered by inline SVG Registry & Anti-Collision Palette
const top15 = data.brands.slice().sort((a, b) => b.revUsdB - a.revUsdB).slice(0, 15);
for (const b of top15) {
  assert.ok(reg.hasInlineMark(b.id), `Revenue Top 15 brand ${b.id} (${b.zh}) missing inline vector SVG`);
  assert.ok(reg.TILE_PALETTES[b.id], `Revenue Top 15 brand ${b.id} missing dual-theme anti-collision palette`);
  const domLogo = mod.renderBrandLogoHtml(b, 42);
  assert.ok(domLogo.includes('<svg '), `Top 15 brand ${b.id} DOM logo must render inline <svg> directly`);
}

await mod.init(data);
assert.ok(rootEl.innerHTML.includes('fhgb-grid') && rootEl.innerHTML.includes('沃尔玛'), 'Initial render must populate 100-brand gallery');

// Verify 8-dimension coverage & China >= 18 benchmarks (power, energy, finance, infra, mfg, hardware, software)
const cnBrands = data.brands.filter((b) => b.iso3 === 'CHN');
assert.ok(cnBrands.length >= 18, `China mainland benchmarks must be >= 18, got ${cnBrands.length}`);
const cnDims = new Set(cnBrands.map((b) => b.macroDim));
for (const reqDim of ['power_grid', 'energy_mat', 'finance', 'infra_comm', 'mfg', 'hardware', 'software_ai', 'service_retail']) {
  assert.ok(cnDims.has(reqDim), `China benchmarks must cover dimension ${reqDim}`);
}

// Verify US Power Map badges MUST include NVIDIA (both in Web Matrix tab & Poster Mode D)
const usItems = data.brands.filter((b) => b.iso3 === 'USA');
const usRep = mod.pickRepresentativeBrands(usItems, 'composite', 7);
assert.ok(usRep.some((b) => b.id === 'nvidia'), `US composite badge wall MUST include NVIDIA, got: ${usRep.map((b) => b.id).join(',')}`);
assert.ok(usRep.some((b) => b.id === 'apple') && usRep.some((b) => b.id === 'microsoft'), 'US badge wall must include Apple & Microsoft');
const cnRep = mod.pickRepresentativeBrands(cnBrands, 'composite', 7);
assert.ok(cnRep.some((b) => b.id === 'sgcc') && cnRep.some((b) => b.id === 'tencent'), `CN badge wall must include State Grid & Tencent, got: ${cnRep.map((b) => b.id).join(',')}`);

mod.setTab('matrix');
const usIdx = rootEl.innerHTML.indexOf('data-country-iso3="USA"');
const nextRowIdx = rootEl.innerHTML.indexOf('data-country-iso3="', usIdx + 24);
const usRowHtml = rootEl.innerHTML.slice(usIdx, nextRowIdx > usIdx ? nextRowIdx : usIdx + 2500);
assert.ok(usRowHtml.includes('data-badge-brand="nvidia"'), 'Rendered US matrix badge wall must include NVIDIA');
mod.setTab('gallery');

// Verify Fortune Global 500 panel is COLLAPSED by default and expands cleanly with search
assert.ok(rootEl.innerHTML.includes('data-f500-expanded="false"'), 'Fortune Global 500 panel MUST be collapsed by default');
assert.ok(!rootEl.innerHTML.includes('id="fhgb-f500-search"'), 'Collapsed Fortune 500 panel must not render expanded search/table');
mod.toggleFortune500(f500Data);
assert.ok(rootEl.innerHTML.includes('data-f500-expanded="true"') && rootEl.innerHTML.includes('国家电网') && rootEl.innerHTML.includes('联合健康'), 'Expanded Fortune 500 must render Top 50 table');
mod.onF500CompStart();
mod.setF500Query('guojia', { isComposing: true });
assert.equal(mod.getState().f500Query, '', 'Fortune 500 search must guard IME composing');
mod.onF500CompEnd('英伟达');
assert.ok(rootEl.innerHTML.includes('英伟达') && !rootEl.innerHTML.includes('沃尔玛</td>'), 'Fortune 500 search must filter rows');
mod.toggleFortune500();
assert.ok(rootEl.innerHTML.includes('data-f500-expanded="false"'), 'Fortune 500 panel must collapse again');

// Simulate renderSidebarAndLayout() clearing #global-brands-module-root, then re-rendering via renderAll()
rootEl.innerHTML = '';
mod.render();
assert.ok(rootEl.innerHTML.includes('fhgb-grid') && rootEl.innerHTML.includes('苹果'), 'Re-render after DOM rebuild must restore full 100-brand gallery content');

// 5. Verify Static Mode 1 (Gallery White) & Mode 2 (Obsidian Dark Pro) across all 4 layouts
let totalAudits = 0;
for (const stId of ['gallery_white', 'obsidian_dark']) {
  for (const lay of poster.CONTENT_MODES) {
    poster.updateField('style', stId, true);
    poster.updateField('layout', lay.id, true);
    poster.updateField('scale', stId === 'obsidian_dark' ? 3 : 2, true);
    const canvas = createMockCanvas();
    const audit = poster.drawPosterCanvas(canvas, null, { dataOverride: data, noLoopStart: true });
    assert.ok(audit.ok, `Static poster ${stId}/${lay.id} failed: ${JSON.stringify(audit.violations)}`);
    assert.ok(!canvas.texts.some((t) => /RETINA|3:4 ·/i.test(t)), `Debug text leaked in ${stId}/${lay.id}`);
    if (stId === 'gallery_white') assert.ok(canvas.texts.includes('FY2024/2025'), 'Gallery White must render FY2024/2025');
    if (stId === 'obsidian_dark') assert.ok(canvas.texts.includes('FY2024/2025 · GLOBAL BUSINESS MAP'), 'Obsidian Dark must render GLOBAL BUSINESS MAP');
    if (lay.id === 'power_map') assert.ok(canvas.texts.includes('英伟达'), `Poster Power Map (${stId}) must include 英伟达 in US badge row`);
    const expScale = stId === 'obsidian_dark' ? 3 : 2;
    assert.equal(canvas.width, 1080 * expScale);
    assert.equal(canvas.height, 1440 * expScale);
    totalAudits += 1;
  }
}

// 6. Verify Mode 3: 3D Book Sculpture (Paper White & Obsidian Relief) across animation timeline & static 2x/3x snapshot
for (const mat of ['paper_white', 'obsidian_relief']) {
  poster.updateField('style', 'book_3d', true);
  poster.updateField('bookMaterial', mat, true);
  for (const tSec of [0.4, 1.5, 3.2, 5.8]) {
    const cAnim = createMockCanvas();
    const aud = poster.drawPosterCanvas(cAnim, null, { dataOverride: data, timeSec: tSec, noLoopStart: true });
    assert.ok(aud.ok, `3D Book ${mat} at t=${tSec}s failed`);
    assert.equal(aud.blockCount, 15, '3D Book Top 15 must render 15 extruded blocks');
    totalAudits += 1;
  }
  const cSnap = createMockCanvas();
  poster.updateField('scale', 3, true);
  const audSnap = poster.drawPosterCanvas(cSnap, null, { dataOverride: data, staticSnapshot: true, noLoopStart: true });
  assert.ok(audSnap.ok, `3D Book ${mat} 3x snapshot failed`);
  assert.equal(cSnap.width, 3240);
  assert.equal(cSnap.height, 4320);
  totalAudits += 1;
}

console.log('verify_global_brands V3 (Ref1 + Ref2 + 3D Book Sculpture) PASS', {
  brands: data.brands.length,
  inlineVectorMarks: Object.keys(reg.SVG_REGISTRY).length,
  top15ZeroFallback: true,
  zeroBeige: true,
  zeroDebugLabel: true,
  totalPosterAudits: totalAudits
});
