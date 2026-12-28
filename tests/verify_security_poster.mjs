import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

const ROOT = process.cwd();

function createMockCanvas() {
  const fills = [];
  const texts = [];
  const ctx = {
    font: '14px sans-serif',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    globalAlpha: 1,
    textAlign: 'left',
    textBaseline: 'alphabetic',
    setTransform() {},
    save() {},
    restore() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    ellipse() {},
    arc() {},
    arcTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    rect() {},
    clip() {},
    fill() {},
    stroke() {},
    setLineDash() {},
    drawImage() {},
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    fillRect(x, y, w, h) {
      fills.push({ x, y, w, h, fillStyle: this.fillStyle });
    },
    strokeRect() {},
    clearRect() {},
    fillText(txt, x, y) {
      texts.push({ txt: String(txt), x, y, font: this.font, fillStyle: this.fillStyle });
    },
    measureText(str) {
      const s = String(str == null ? '' : str);
      const m = /(\d+(?:\.\d+)?)px/.exec(this.font || '');
      const px = m ? parseFloat(m[1]) : 14;
      let w = 0;
      for (const ch of s) w += ch.charCodeAt(0) > 127 ? px * 1.0 : px * 0.56;
      return { width: w };
    }
  };
  return {
    width: 0,
    height: 0,
    fills,
    texts,
    getContext: () => ctx,
    toDataURL: () => 'data:image/png;base64,MOCK'
  };
}

// 1. Strict Zero-Beige check on finhub-security-poster.js & finhub-security-3d-diorama.js
const dioramaSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-security-3d-diorama.js'), 'utf8');
const posterSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-security-poster.js'), 'utf8');
for (const hex of ['#F7F4EC', '#EFEAE0', '#FDF6E3', '#DDD5C5', '#B8862D']) {
  assert.ok(!dioramaSrc.toUpperCase().includes(hex), `Forbidden beige token ${hex} found in finhub-security-3d-diorama.js`);
  assert.ok(!posterSrc.toUpperCase().includes(hex), `Forbidden beige token ${hex} found in finhub-security-poster.js`);
}

// 2. Load FinHubSecurityPoster in sandbox & audit ALL 6 layouts x 5 formats x 2 themes (= 60 combos) + extra 2 themes
let redrawCount = 0;
const panelEl = { innerHTML: '' };
const liveCanvas = createMockCanvas();
const sandbox = {
  window: {},
  document: {
    getElementById: (id) => {
      if (id === 'poster-custom-panel') return panelEl;
      if (id === 'poster-canvas') return liveCanvas;
      return null;
    },
    createElement: () => createMockCanvas(),
    body: { appendChild() {}, removeChild() {} }
  },
  console
};
sandbox.window = sandbox;
sandbox.window.state = { posterMode: 'global_security_full', posterStyle: 'paper' };
sandbox.window.drawPosterCanvas = () => {
  redrawCount++;
  return sandbox.window.FinHubSecurityPoster.drawPosterCanvas(liveCanvas, null);
};

vm.runInNewContext(dioramaSrc, sandbox, { filename: 'finhub-security-3d-diorama.js' });
vm.runInNewContext(posterSrc, sandbox, { filename: 'finhub-security-poster.js' });
const sp = sandbox.window.FinHubSecurityPoster;
assert.ok(sandbox.window.FinHubSecurity3DDiorama, 'FinHubSecurity3DDiorama must register on window');
assert.ok(sp, 'FinHubSecurityPoster must register on window');
assert.equal(sp.LAYOUTS.length, 7, 'Expected 7 security poster layouts (diorama_3d + 6 static)');
assert.equal(sp.FORMATS.length, 5, 'Expected 5 poster formats');

// Verify all default titles <= 20 Unicode characters (Xiaolvshu rule)
for (const lay of sp.LAYOUTS) {
  const len = Array.from(lay.defaultTitle).length;
  assert.ok(len <= 20, `Default title "${lay.defaultTitle}" exceeds 20 chars (${len})`);
}

const failures = [];
let totalAudited = 0;
const primaryThemes = ['gallery_white', 'obsidian_dark'];

for (const lay of sp.LAYOUTS) {
  for (const fmt of sp.FORMATS) {
    for (const th of primaryThemes) {
      sp.updateField('layout', lay.id, true);
      sp.updateField('format', fmt.id, true);
      sp.updateField('theme', th, true);
      sp.updateField('dioramaMaterial', th === 'obsidian_dark' ? 'obsidian_relief' : 'paper_white', true);
      const c = createMockCanvas();
      const report = sp.drawPosterCanvas(c, null, { staticSnapshot: true, noLoopStart: true, timeSec: 2.6 });
      totalAudited++;
      if (!report || !report.ok) {
        failures.push({
          combo: `${lay.id}@${fmt.id}@${th}`,
          hOverflows: report?.hOverflows || [],
          footerOverlaps: report?.footerOverlaps || [],
          textCollisions: report?.textCollisions || []
        });
      }
      // Verify DAVYLAB footer elements present
      const allTxt = c.texts.map(t => t.txt).join(' ');
      assert.ok(allTxt.includes('By DAVYLAB'), `Missing By DAVYLAB in ${lay.id}@${fmt.id}`);
      assert.ok(allTxt.includes('收藏') && allTxt.includes('转发') && allTxt.includes('关注'), `Missing CTA in ${lay.id}@${fmt.id}`);
    }
  }
}

// Multi-frame 3D animation audit (growth 0.5s, mid-sway 2.8s, sweep 5.2s)
sp.updateField('layout', 'diorama_3d', true);
sp.updateField('format', 'xhs_34', true);
for (const matId of ['paper_white', 'obsidian_relief']) {
  sp.updateField('dioramaMaterial', matId, true);
  for (const tSec of [0.5, 2.8, 5.2]) {
    const fc = createMockCanvas();
    const rep = sp.drawPosterCanvas(fc, null, { timeSec: tSec, noLoopStart: true });
    assert.ok(rep && rep.ok, `3D Diorama frame audit failed at ${matId} t=${tSec}s: ${JSON.stringify(rep)}`);
  }
}
const shareTxt = sp.copyShareText();
assert.ok(shareTxt.includes('GSRI') && shareTxt.includes('By DAVYLAB') && shareTxt.includes('非实时 GPS'), 'Share text must include GSRI, By DAVYLAB and non-GPS note');

assert.equal(
  failures.length,
  0,
  `Geometric layout audit failed on ${failures.length}/${totalAudited} combos:\n${JSON.stringify(failures.slice(0, 5), null, 2)}`
);

// 3. Theme-switch live redraw regression: FinHubSecurityPoster (left controls + top global style sync)
redrawCount = 0;
sp.updateField('layout', 'radar_overview', false);
sp.updateField('format', 'xhs_34', false);
liveCanvas.fills.length = 0;
sp.updateField('theme', 'gallery_white', false);
const lightBg = liveCanvas.fills.find(f => f.x === 0 && f.y === 0)?.fillStyle;
assert.equal(lightBg, '#F8F9FA', 'Gallery white theme must paint #F8F9FA');

liveCanvas.fills.length = 0;
sp.updateField('theme', 'obsidian_dark', false);
const darkBg = liveCanvas.fills.find(f => f.x === 0 && f.y === 0)?.fillStyle;
assert.equal(darkBg, '#0B0D12', 'Switching left theme to obsidian_dark must immediately redraw #0B0D12');

liveCanvas.fills.length = 0;
sp.syncFromGlobalStyle({ id: 'wallstreet', bg: '#0D1624', isDark: true });
sp.drawPosterCanvas(liveCanvas, null);
const navyBg = liveCanvas.fills.find(f => f.x === 0 && f.y === 0)?.fillStyle;
assert.equal(navyBg, '#0D1624', 'Top-bar wallstreet style sync must paint #0D1624');
assert.ok(redrawCount >= 3, 'Left control changes must trigger right canvas redraw');

// 4. Regression test: FinHubBrandsPoster left theme switch works even WITHOUT window.state!
const brandsRegSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-brand-svg-registry.js'), 'utf8');
const brandsPosterSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-brands-poster.js'), 'utf8');
const brandsCanvas = createMockCanvas();
let brandsRedrawCalls = 0;
const brandsSandbox = {
  window: {},
  document: {
    getElementById: (id) => (id === 'poster-canvas' ? brandsCanvas : id === 'poster-custom-panel' ? { innerHTML: '' } : null),
    createElement: () => createMockCanvas()
  },
  console
};
brandsSandbox.window = brandsSandbox;
// Deliberately leave window.state undefined to prove fix works even in edge case
brandsSandbox.window.drawPosterCanvas = () => {
  brandsRedrawCalls++;
  brandsSandbox.window.FinHubBrandsPoster.drawPosterCanvas(brandsCanvas, null, { staticSnapshot: true });
};
vm.runInNewContext(brandsRegSrc, brandsSandbox, { filename: 'finhub-brand-svg-registry.js' });
vm.runInNewContext(brandsPosterSrc, brandsSandbox, { filename: 'finhub-brands-poster.js' });
brandsCanvas.fills.length = 0;
brandsSandbox.window.FinHubBrandsPoster.updateField('style', 'obsidian_dark');
assert.ok(brandsRedrawCalls >= 1, 'FinHubBrandsPoster left theme click must redraw right canvas');
assert.equal(brandsCanvas.fills.find(f => f.x === 0 && f.y === 0)?.fillStyle, '#0B0D12', 'Brands poster must repaint obsidian_dark');
brandsSandbox.window.FinHubBrandsPoster.syncFromGlobalStyle({ id: 'swiss', bg: '#FFFFFF', isDark: false });
assert.equal(brandsSandbox.window.FinHubBrandsPoster.getState().style, 'gallery_white', 'Global light style must sync Brands poster to gallery_white');

// 5. Regression test: FinHubMacroPoster honors st dark style even if window.state is unset
const macroPosterSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-macro-poster.js'), 'utf8');
const macroCanvas = createMockCanvas();
const macroSandbox = {
  window: {},
  document: { getElementById: () => null },
  console
};
macroSandbox.window = macroSandbox;
vm.runInNewContext(macroPosterSrc, macroSandbox, { filename: 'finhub-macro-poster.js' });
macroSandbox.window.FinHubMacroPoster.drawPosterCanvas(
  macroCanvas,
  { id: 'obsidian', bg: '#101114', card: '#1A1C22', ink: '#F2EFE9', sub: '#9E9A90', accent: '#D4AF37', border: '#D4AF37', isDark: true },
  { MACRO_GDP_10Y: [], MACRO_PPP_DATA: [], GLOBAL_CITIES: [] }
);
assert.equal(macroCanvas.fills.find(f => f.x === 0 && f.y === 0)?.fillStyle, '#101114', 'FinHubMacroPoster must respect passed dark st theme');

// 6. Verify FinHubGlobalSecurity 5-tab poster mapping
const secModuleSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-global-security.js'), 'utf8');
const openedLayouts = [];
const secSandbox = {
  window: {},
  document: { activeElement: null, getElementById: () => null },
  localStorage: { getItem: () => null, setItem() {} },
  fetch: async () => ({ ok: false }),
  console
};
secSandbox.window = secSandbox;
secSandbox.window.FinHubSecurityPoster = { openPoster: (lay) => openedLayouts.push(lay) };
vm.runInNewContext(secModuleSrc, secSandbox, { filename: 'finhub-global-security.js' });
for (const tab of ['theaters', 'trade', 'capital', 'aviation', 'naval']) {
  secSandbox.window.FinHubGlobalSecurity.setTab(tab);
  secSandbox.window.FinHubGlobalSecurity.openActiveTabPoster();
}
assert.deepEqual(openedLayouts, ['theaters_6', 'trade_chokepoints', 'capital_safe_haven', 'aviation_airspace', 'naval_osint']);

// 7. Verify index.html global bindings & Poster Hub integration
const indexHtml = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
assert.ok(indexHtml.includes('window.state = state;'), 'index.html must expose window.state = state');
assert.ok(indexHtml.includes('function setPosterStyle('), 'index.html must define setPosterStyle()');
assert.ok(indexHtml.includes('isDark: true'), 'POSTER_STYLES must declare isDark flags');
assert.ok(indexHtml.includes('/finhub-security-3d-diorama.js'), 'index.html must load finhub-security-3d-diorama.js');
assert.ok(indexHtml.includes('stopDioramaLoop()'), 'index.html must stop 3D diorama loop in stopPosterAnimation()');
assert.ok(indexHtml.includes('/finhub-security-poster.js'), 'index.html must load finhub-security-poster.js');
assert.ok(indexHtml.includes('global_security_full'), 'index.html must register global_security_full in Poster Studio & Hub');

console.log(JSON.stringify({
  status: 'verify_security_poster PASS',
  combosAudited: totalAudited,
  zeroDefects: true,
  brandsThemeSyncFixed: true,
  macroThemeSyncFixed: true,
  allFiveTabsMapped: true
}, null, 2));
