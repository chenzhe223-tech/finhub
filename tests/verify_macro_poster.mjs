import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const src = fs.readFileSync('public/finhub-macro-poster.js', 'utf8');
const devData = JSON.parse(fs.readFileSync('public/data/developed-economies.json', 'utf8'));
const macroDashboard = JSON.parse(fs.readFileSync('public/data/macro-dashboard.json', 'utf8'));

// Extract real GLOBAL_GDP_TOTAL, MACRO_GDP_10Y, MACRO_PPP_DATA, GLOBAL_CITIES from index.html
const html = fs.readFileSync('public/index.html', 'utf8');
const mGdpTot = html.match(/const GLOBAL_GDP_TOTAL = \[[\s\S]*?\];/);
const mGdp10y = html.match(/const MACRO_GDP_10Y = \[[\s\S]*?\];/);
const mPpp = html.match(/const MACRO_PPP_DATA = \[[\s\S]*?\];/);
const mCities = html.match(/const GLOBAL_CITIES = \[[\s\S]*?\];/);
assert.ok(mGdpTot && mGdp10y && mPpp && mCities, 'Failed to extract macro constants from index.html');

const dataCtx = vm.createContext({});
vm.runInContext(`${mGdpTot[0]}\n${mGdp10y[0]}\n${mPpp[0]}\n${mCities[0]}\nthis.bundle = { GLOBAL_GDP_TOTAL, MACRO_GDP_10Y, MACRO_PPP_DATA, GLOBAL_CITIES };`, dataCtx);
const bundle = Object.assign({}, dataCtx.bundle, { developedData: devData, macroDashboard });

function createMockCanvas() {
  const ctx = {
    font: '16px sans-serif',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    textAlign: 'left',
    textBaseline: 'alphabetic',
    setTransform() {},
    fillRect() {},
    strokeRect() {},
    beginPath() {},
    moveTo() {},
    lineTo() {},
    arc() {},
    arcTo() {},
    closePath() {},
    stroke() {},
    fill() {},
    clip() {},
    save() {},
    restore() {},
    setLineDash() {},
    drawImage() {},
    fillText() {},
    measureText(str) {
      const m = String(this.font || '').match(/(\d+(?:\.\d+)?)px/);
      const fsPx = m ? parseFloat(m[1]) : 16;
      let w = 0;
      for (const ch of Array.from(String(str || ''))) {
        w += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? fsPx * 1.02 : fsPx * 0.58;
      }
      return { width: w };
    }
  };
  return {
    width: 0,
    height: 0,
    getContext() { return ctx; }
  };
}

const sandbox = {
  window: { state: { posterStyle: 'paper', posterMode: 'macro' } },
  document: { getElementById() { return null; } },
  console,
  Date
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(src, sandbox);

const MP = sandbox.window.FinHubMacroPoster;
assert.ok(MP, 'FinHubMacroPoster must attach to window');
assert.equal(MP.LAYOUTS.length, 7, 'Must define 7 macro layouts');
assert.equal(MP.FORMATS.length, 5, 'Must define 5 poster formats');

const failures = [];
let combos = 0;

for (const lay of MP.LAYOUTS) {
  for (const fmt of MP.FORMATS) {
    MP.updateField('layout', lay.id, true);
    MP.updateField('format', fmt.id, true);
    const canvas = createMockCanvas();
    const audit = MP.drawPosterCanvas(canvas, null, bundle);
    combos += 1;

    assert.equal(canvas.width, fmt.w * 2, `${lay.id}/${fmt.id} width must be 2x`);
    assert.equal(canvas.height, fmt.h * 2, `${lay.id}/${fmt.id} height must be 2x`);
    assert.ok(audit.titleWithin20, `${lay.id} default title exceeds 20 chars: ${audit.titleChars}`);

    if (!audit.ok) {
      failures.push({
        combo: `${lay.id}@${fmt.id}`,
        hOverflows: audit.hOverflows,
        footerOverlaps: audit.footerOverlaps,
        textCollisions: audit.textCollisions
      });
    }
  }
}

// Audit region_country_gdp across Luxembourg, China, APAC, Europe, Americas, MEA, and Global x 5 formats
const scopeCases = [
  { label: 'country:LUX', scopeType: 'country', scopeIso3: 'LUX', expectSlug: 'WORLD-MACRO-LUX-' },
  { label: 'country:CHN', scopeType: 'country', scopeIso3: 'CHN', expectSlug: 'WORLD-MACRO-CHN-' },
  { label: 'region:apac', scopeType: 'region', scopeRegion: 'apac', expectSlug: 'WORLD-MACRO-REG-APAC-' },
  { label: 'region:europe', scopeType: 'region', scopeRegion: 'europe', expectSlug: 'WORLD-MACRO-REG-EUROPE-' },
  { label: 'region:americas', scopeType: 'region', scopeRegion: 'americas', expectSlug: 'WORLD-MACRO-REG-AMERICAS-' },
  { label: 'region:mea', scopeType: 'region', scopeRegion: 'mea', expectSlug: 'WORLD-MACRO-REG-MEA-' },
  { label: 'region:all', scopeType: 'region', scopeRegion: 'all', expectSlug: 'WORLD-MACRO-REG-ALL-' }
];

let scopeCombos = 0;
for (const sc of scopeCases) {
  MP.updateField('layout', 'region_country_gdp', true);
  MP.updateField('scopeType', sc.scopeType, true);
  if (sc.scopeIso3) MP.updateField('scopeIso3', sc.scopeIso3, true);
  if (sc.scopeRegion) MP.updateField('scopeRegion', sc.scopeRegion, true);
  MP.updateField('scopeYearIdx', 10, true);
  for (const fmt of MP.FORMATS) {
    MP.updateField('format', fmt.id, true);
    const canvas = createMockCanvas();
    const audit = MP.drawPosterCanvas(canvas, null, bundle);
    scopeCombos += 1;
    assert.ok(MP.getPosterFilenameSlug().startsWith(sc.expectSlug), `Unexpected slug for ${sc.label}: ${MP.getPosterFilenameSlug()}`);
    assert.ok(audit.titleWithin20, `${sc.label}/${fmt.id} title exceeds 20 chars: ${audit.titleChars}`);
    if (!audit.ok) {
      failures.push({
        combo: `region_country_gdp(${sc.label})@${fmt.id}`,
        hOverflows: audit.hOverflows,
        footerOverlaps: audit.footerOverlaps,
        textCollisions: audit.textCollisions
      });
    }
  }
}

let cnyCombos = 0;
const capturedTexts = [];
const origFillText = createMockCanvas().getContext().fillText;
function createCaptureCanvas() {
  const ctx = {
    font: '16px sans-serif', fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
    textAlign: 'left', textBaseline: 'alphabetic',
    setTransform() {}, fillRect() {}, strokeRect() {}, beginPath() {}, moveTo() {}, lineTo() {},
    arc() {}, arcTo() {}, closePath() {}, stroke() {}, fill() {}, clip() {}, save() {}, restore() {},
    setLineDash() {}, drawImage() {},
    fillText(txt) { capturedTexts.push(String(txt)); },
    measureText(str) {
      const m = String(this.font || '').match(/(\d+(?:\.\d+)?)px/);
      const fsPx = m ? parseFloat(m[1]) : 16;
      let w = 0;
      for (const ch of Array.from(String(str || ''))) {
        w += /[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch) ? fsPx * 1.02 : fsPx * 0.58;
      }
      return { width: w };
    }
  };
  return { width: 0, height: 0, getContext() { return ctx; } };
}

MP.updateField('currency', 'CNY', true);
const cnyBundle = Object.assign({}, bundle, { usdCnyRate: 7.2410 });

for (const lay of MP.LAYOUTS) {
  for (const fmt of MP.FORMATS) {
    MP.updateField('layout', lay.id, true);
    MP.updateField('format', fmt.id, true);
    const canvas = createMockCanvas();
    const audit = MP.drawPosterCanvas(canvas, null, cnyBundle);
    cnyCombos += 1;
    assert.ok(MP.getPosterFilenameSlug().endsWith('-RMB'), `CNY slug missing -RMB: ${MP.getPosterFilenameSlug()}`);
    if (!audit.ok) {
      failures.push({
        combo: `[CNY] ${lay.id}@${fmt.id}`,
        hOverflows: audit.hOverflows,
        footerOverlaps: audit.footerOverlaps,
        textCollisions: audit.textCollisions
      });
    }
  }
}

for (const sc of scopeCases) {
  MP.updateField('layout', 'region_country_gdp', true);
  MP.updateField('scopeType', sc.scopeType, true);
  if (sc.scopeIso3) MP.updateField('scopeIso3', sc.scopeIso3, true);
  if (sc.scopeRegion) MP.updateField('scopeRegion', sc.scopeRegion, true);
  MP.updateField('scopeYearIdx', 10, true);
  for (const fmt of MP.FORMATS) {
    MP.updateField('format', fmt.id, true);
    const canvas = sc.scopeIso3 === 'LUX' && fmt.id === 'xhs_34' ? createCaptureCanvas() : createMockCanvas();
    const audit = MP.drawPosterCanvas(canvas, null, cnyBundle);
    cnyCombos += 1;
    assert.ok(MP.getPosterFilenameSlug().endsWith('-RMB'), `CNY scope slug missing -RMB: ${MP.getPosterFilenameSlug()}`);
    if (!audit.ok) {
      failures.push({
        combo: `[CNY] region_country_gdp(${sc.label})@${fmt.id}`,
        hOverflows: audit.hOverflows,
        footerOverlaps: audit.footerOverlaps,
        textCollisions: audit.textCollisions
      });
    }
  }
}

// Verify Luxembourg 2026E USD->CNY conversion (147066 * 7.2410 = 1,064,905)
assert.ok(capturedTexts.some((t) => t.includes('¥1,064,905')), 'Expected LUX 2026E RMB per-capita ¥1,064,905 in rendered output');
assert.ok(capturedTexts.some((t) => t.includes('人民币计价')), 'Expected RMB currency note in subtitle');

if (failures.length) {
  console.error('LAYOUT AUDIT FAILURES:', JSON.stringify(failures, null, 2));
  assert.fail(`Found ${failures.length} layout audit failures across ${combos + scopeCombos + cnyCombos} combinations`);
}

console.log('verify_macro_poster PASS', { combosAudited: combos, scopeCombosAudited: scopeCombos, cnyCombosAudited: cnyCombos, layouts: MP.LAYOUTS.length, formats: MP.FORMATS.length, zeroDefects: true });
