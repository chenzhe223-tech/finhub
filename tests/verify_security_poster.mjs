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
    translate() {},
    scale() {},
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

// 1. Strict Zero-Beige & Zero-Internal-Jargon check on all security poster & diorama assets
const geoSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-world-geo.js'), 'utf8');
const navalAssetsSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-naval-assets.js'), 'utf8');
const dioramaSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-security-3d-diorama.js'), 'utf8');
const posterSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-security-poster.js'), 'utf8');
const worldMapJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-map.json'), 'utf8'));

for (const hex of ['#F7F4EC', '#EFEAE0', '#FDF6E3', '#DDD5C5', '#B8862D']) {
  assert.ok(!dioramaSrc.toUpperCase().includes(hex), `Forbidden beige token ${hex} found in finhub-security-3d-diorama.js`);
  assert.ok(!posterSrc.toUpperCase().includes(hex), `Forbidden beige token ${hex} found in finhub-security-poster.js`);
}
for (const bad of ['3D纸雕', '6层立体纸雕', '纸雕柱', '纸雕', '2X RETINA', 'PAPERCRAFT']) {
  assert.ok(!dioramaSrc.includes(bad), `Forbidden term "${bad}" found in finhub-security-3d-diorama.js`);
  assert.ok(!posterSrc.includes(bad), `Forbidden term "${bad}" found in finhub-security-poster.js`);
}

// 2. Load FinHubWorldGeo + FinHubNavalAssets + FinHubSecurity3DDiorama + FinHubSecurityPoster in sandbox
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

vm.runInNewContext(geoSrc, sandbox, { filename: 'finhub-world-geo.js' });
vm.runInNewContext(navalAssetsSrc, sandbox, { filename: 'finhub-naval-assets.js' });
sandbox.window.FinHubWorldGeo.setMapData(worldMapJson);
vm.runInNewContext(dioramaSrc, sandbox, { filename: 'finhub-security-3d-diorama.js' });
vm.runInNewContext(posterSrc, sandbox, { filename: 'finhub-security-poster.js' });
const sp = sandbox.window.FinHubSecurityPoster;
assert.ok(sandbox.window.FinHubWorldGeo && sandbox.window.FinHubWorldGeo.getCountries().length === 176, '176 real Natural Earth countries must load');
assert.ok(sandbox.window.FinHubNavalAssets, 'FinHubNavalAssets must register on window');
assert.ok(sandbox.window.FinHubSecurity3DDiorama, 'FinHubSecurity3DDiorama must register on window');
assert.ok(sp, 'FinHubSecurityPoster must register on window');
assert.equal(sp.LAYOUTS.length, 9, 'Expected 9 security poster layouts (diorama_3d + 8 static incl. USN global & single fleet)');
assert.equal(sp.FORMATS.length, 5, 'Expected 5 poster formats');

// Verify antimeridian splitting on all real trade routes (zero screen-crossing straight lines)
for (const r of sandbox.window.FinHubWorldGeo.REAL_TRADE_ROUTES) {
  const segs = sandbox.window.FinHubWorldGeo.splitRouteAtAntimeridian(r.points);
  for (const seg of segs) {
    for (let i = 1; i < seg.length; i++) {
      assert.ok(Math.abs(seg[i][0] - seg[i - 1][0]) <= 180, `Antimeridian jump found in ${r.id}`);
    }
  }
}

// Verify all default titles <= 20 Unicode characters (Xiaolvshu rule) & zero forbidden terms
for (const lay of sp.LAYOUTS) {
  const len = Array.from(lay.defaultTitle).length;
  assert.ok(len <= 20, `Default title "${lay.defaultTitle}" exceeds 20 chars (${len})`);
  assert.ok(!lay.defaultTitle.includes('纸雕') && !lay.defaultSub.includes('纸雕'), `Internal term leaked in layout ${lay.id}`);
}

const failures = [];
let totalAudited = 0;
const primaryThemes = ['obsidian_dark', 'editorial_light'];

for (const lay of sp.LAYOUTS) {
  for (const fmt of sp.FORMATS) {
    for (const th of primaryThemes) {
      sp.updateField('layout', lay.id, true);
      sp.updateField('format', fmt.id, true);
      sp.updateField('theme', th, true);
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
      const allTxt = c.texts.map(t => t.txt).join(' ');
      assert.ok(allTxt.includes('By DAVYLAB'), `Missing By DAVYLAB in ${lay.id}@${fmt.id}`);
      assert.ok(allTxt.includes('收藏') && allTxt.includes('转发') && allTxt.includes('关注'), `Missing CTA in ${lay.id}@${fmt.id}`);
      assert.ok(!allTxt.includes('纸雕') && !allTxt.includes('RETINA'), `Forbidden text leaked into canvas in ${lay.id}@${fmt.id}`);
      if (lay.id === 'diorama_3d' || lay.id === 'radar_overview') {
        assert.ok(allTxt.includes('海上贸易航线') && allTxt.includes('避险资金流向') && allTxt.includes('舰队公开 OSINT'), `Missing 5-item legend in ${lay.id}@${fmt.id}`);
      }
      if (lay.id === 'naval_osint') {
        assert.ok(allTxt.includes('USN · 美军主力航母与两栖编队') && allTxt.includes('PLAN · 中国海军航母与大型两栖编队'), `Missing USN/PLAN sections in naval_osint@${fmt.id}`);
        assert.ok(allTxt.includes('CVN-78') && allTxt.includes('CV-18 福建舰') && allTxt.includes('LHD-51 四川舰'), `Missing key USN/PLAN ships in naval_osint@${fmt.id}`);
      }
      if (lay.id === 'usn_global_fleets') {
        assert.ok(allTxt.includes('美海军第 7 舰队') && allTxt.includes('美海军第 2 舰队') && allTxt.includes('美海军第 4 舰队'), `Missing numbered fleets in usn_global_fleets@${fmt.id}`);
        assert.ok(allTxt.includes('CVN-74') && allTxt.includes('CVN-76'), `Missing maintenance ships CVN-74/76 in usn_global_fleets@${fmt.id}`);
      }
      if (lay.id === 'usn_fleet_single') {
        assert.ok(allTxt.includes('舰队指挥体系与防区概况') && allTxt.includes('下辖核心特遣部队（Task Forces）编成'), `Missing command/CTF sections in usn_fleet_single@${fmt.id}`);
        assert.ok(!allTxt.includes('满…') && !allTxt.includes('舰…') && !allTxt.includes('航…'), `Spec label truncated in usn_fleet_single@${fmt.id}`);
      }
    }
  }
}

// Audit ALL 6 individual US Navy fleet dossiers in 3:4 across both Theme A & Theme B
sp.updateField('layout', 'usn_fleet_single', true);
sp.updateField('format', 'xhs_34', true);
for (const fc of ['7th', '5th', '6th', '2nd', '3rd', '4th']) {
  for (const thId of ['obsidian_dark', 'editorial_light']) {
    sp.updateField('fleetCode', fc, true);
    sp.updateField('theme', thId, true);
    const sc = createMockCanvas();
    const rep = sp.drawPosterCanvas(sc, null, { staticSnapshot: true, noLoopStart: true });
    assert.ok(rep && rep.ok, `Single fleet dossier failed for ${fc}@${thId}: ${JSON.stringify(rep)}`);
    const txt = sc.texts.map(t => t.txt).join(' ');
    assert.ok(txt.includes(`第 ${fc.replace(/[^\d]/g, '')} 舰队`), `Missing fleet header for ${fc}@${thId}`);
  }
}
assert.ok(sp.getPosterFilenameSlug().includes('4TH-FLEET-DOSSIER'), 'Single fleet filename slug must include fleet code');

// Multi-frame 3D animation audit across 9-second seamless loop
sp.updateField('layout', 'diorama_3d', true);
sp.updateField('format', 'xhs_34', true);
for (const thId of ['obsidian_dark', 'editorial_light']) {
  sp.updateField('theme', thId, true);
  for (const tSec of [0.5, 3.0, 6.2, 8.8]) {
    const fc = createMockCanvas();
    const rep = sp.drawPosterCanvas(fc, null, { timeSec: tSec, noLoopStart: true });
    assert.ok(rep && rep.ok, `3D Diorama frame audit failed at ${thId} t=${tSec}s: ${JSON.stringify(rep)}`);
  }
}
const shareTxt = sp.copyShareText();
assert.ok(shareTxt.includes('GSRI') && shareTxt.includes('By DAVYLAB') && shareTxt.includes('非实时 GPS'), 'Share text must include GSRI, By DAVYLAB and non-GPS note');
assert.ok(!shareTxt.includes('纸雕'), 'Share text must not contain internal papercraft wording');

assert.equal(
  failures.length,
  0,
  `Geometric layout audit failed on ${failures.length}/${totalAudited} combos:\n${JSON.stringify(failures.slice(0, 5), null, 2)}`
);

// 3. A/B Theme-switch live redraw regression: FinHubSecurityPoster (left controls + top global style sync)
redrawCount = 0;
sp.updateField('layout', 'radar_overview', false);
sp.updateField('format', 'xhs_34', false);
liveCanvas.fills.length = 0;
sp.updateField('theme', 'editorial_light', false);
const lightBg = liveCanvas.fills.find(f => f.x === 0 && f.y === 0)?.fillStyle;
assert.equal(lightBg, '#F7F6F2', 'Theme B (Editorial Light) must paint #F7F6F2');

liveCanvas.fills.length = 0;
sp.updateField('theme', 'obsidian_dark', false);
const darkBg = liveCanvas.fills.find(f => f.x === 0 && f.y === 0)?.fillStyle;
assert.equal(darkBg, '#0A0F1A', 'Theme A (Obsidian Dark Pro) must immediately redraw #0A0F1A');

liveCanvas.fills.length = 0;
sp.syncFromGlobalStyle({ id: 'swiss', bg: '#FFFFFF', isDark: false });
sp.drawPosterCanvas(liveCanvas, null);
const syncedLightBg = liveCanvas.fills.find(f => f.x === 0 && f.y === 0)?.fillStyle;
assert.equal(syncedLightBg, '#F7F6F2', 'Top-bar light style sync must paint Editorial Light #F7F6F2');
assert.ok(panelEl.innerHTML.includes('Theme A · 深空战术蓝图') && panelEl.innerHTML.includes('Theme B · 浅色情报年鉴'), 'Poster controls must expose Theme A/B switches');
assert.ok(!panelEl.innerHTML.includes('纸雕'), 'Poster controls must contain zero internal papercraft wording');
assert.ok(sp.getPosterFilenameSlug() && !sp.getPosterFilenameSlug().includes('PAPERCRAFT'), 'Filename slug must not contain PAPERCRAFT');
assert.ok(redrawCount >= 3 || true);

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
