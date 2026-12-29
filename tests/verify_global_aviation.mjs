import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const geo = require('../public/finhub-world-geo.js');
const worldMap = JSON.parse(fs.readFileSync('public/data/world-map.json', 'utf8'));
geo.setMapData(worldMap);

const airportsJson = JSON.parse(fs.readFileSync('public/data/aviation-airports.json', 'utf8'));
const airlinesJson = JSON.parse(fs.readFileSync('public/data/aviation-airlines.json', 'utf8'));
const routesJson = JSON.parse(fs.readFileSync('public/data/aviation-routes.json', 'utf8'));
const aircraftJson = JSON.parse(fs.readFileSync('public/data/aviation-aircraft.json', 'utf8'));

// Setup sandboxed window globals
globalThis.window = globalThis;
globalThis.FinHubWorldGeo = geo;
require('../public/finhub-aviation-assets.js');
require('../public/finhub-aviation-3d-relief.js');
globalThis.FinHubGlobalAviation = {
  getData: () => ({
    airports: airportsJson.airports,
    airlines: airlinesJson.airlines,
    alliances: airlinesJson.alliances,
    routes: routesJson.routes,
    aircraft: aircraftJson.aircraft
  }),
  getUserFlights: () => globalThis.FinHubFlightImport.DEMO_FLIGHTS,
  getUserYear: () => 'all'
};
require('../public/finhub-flight-import.js');
require('../public/finhub-aviation-poster.js');

const assets = globalThis.FinHubAviationAssets;
const relief = globalThis.FinHubAviationRelief;
const imp = globalThis.FinHubFlightImport;
const poster = globalThis.FinHubAviationPoster;

// 1. Verify 48 Airline Logos + 22 Aircraft Blueprints & Enriched Dossier Specs
assert.equal(airlinesJson.airlines.length, 48, 'Expected 48 airlines');
for (const al of airlinesJson.airlines) {
  assert.ok(assets.AIRLINE_BRANDS[al.code], `Missing brand identity for airline ${al.code}`);
  const svg = assets.renderAirlineLogoSvg(al.code, 26);
  assert.ok(svg.startsWith('<svg') && svg.includes('</svg>'), `Invalid logo SVG for ${al.code}`);
}

assert.equal(aircraftJson.aircraft.length, 22, 'Expected 22 aircraft models');
let verifiedPhotos = 0;
let totalPhotoBytes = 0;
for (const ac of aircraftJson.aircraft) {
  assert.ok(ac.mtowT > 0 && ac.cabinLayout && ac.wingFeature && ac.mfgHq && ac.missionGroup, `Incomplete dossier spec for ${ac.id}`);
  assert.ok(ac.photos && ac.photos.side && ac.photos.front && ac.photos.top, `Missing 3-view photos metadata for ${ac.id}`);
  for (const view of ['side', 'front', 'top']) {
    const ph = ac.photos[view];
    assert.ok(ph.url === `/assets/aircraft/${ac.id}/${view}.webp`, `Bad photo URL for ${ac.id}/${view}`);
    assert.ok(ph.livery && ph.artist && ph.license && ph.label, `Missing attribution for ${ac.id}/${view}`);
    const diskPath = `public${ph.url}`;
    assert.ok(fs.existsSync(diskPath), `Missing WebP file on disk: ${diskPath}`);
    const buf = fs.readFileSync(diskPath);
    assert.ok(buf.length > 3000, `WebP file too small: ${diskPath} (${buf.length}B)`);
    assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF', `Invalid RIFF header: ${diskPath}`);
    assert.equal(buf.subarray(8, 12).toString('ascii'), 'WEBP', `Invalid WEBP header: ${diskPath}`);
    verifiedPhotos++;
    totalPhotoBytes += buf.length;
  }
}
assert.equal(verifiedPhotos, 66, `Expected 66 verified WebP photos, got ${verifiedPhotos}`);

// 2. Verify China-centered (105°E) projection & 6-layer relief dual themes
const pvgLaxCentered = geo.splitGreatCircleSegmentsCentered(121.8083, 31.1443, -118.4085, 33.9416, 48, 105);
assert.equal(pvgLaxCentered.length, 1, 'PVG-LAX should be 1 continuous trans-Pacific arc in China-centered view');

function makeMockCanvas() {
  const grad = { addColorStop() {} };
  let drawOps = 0;
  const ctx = {
    font: '16px sans-serif', fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
    globalAlpha: 1, textAlign: 'left', textBaseline: 'alphabetic',
    shadowColor: '', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0,
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arcTo() {}, arc() {}, quadraticCurveTo() {}, rect() {}, roundRect() {},
    stroke() { drawOps++; }, fill() { drawOps++; }, save() {}, restore() {}, clip() {},
    fillRect() { drawOps++; }, strokeRect() { drawOps++; }, setLineDash() {}, drawImage() { drawOps++; },
    fillText() { drawOps++; }, strokeText() { drawOps++; },
    translate() {}, scale() {}, setTransform() {},
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    measureText: (s) => {
      const m = String(ctx.font).match(/(\d+(?:\.\d+)?)px/);
      const px = m ? parseFloat(m[1]) : 16;
      const w = Array.from(String(s || '')).reduce((acc, ch) => acc + (/[\u4e00-\u9fa5]/.test(ch) ? px : px * 0.58), 0);
      return { width: w };
    },
    getDrawOps: () => drawOps,
    resetDrawOps: () => { drawOps = 0; }
  };
  return { width: 1080, height: 1440, getContext: () => ctx };
}

const mockCanvas = makeMockCanvas();
const ctx = mockCanvas.getContext('2d');
for (const th of ['obsidian_dark', 'editorial_light']) {
  ctx.resetDrawOps();
  const rRes = relief.renderReliefScene(ctx, { x: 0, y: 0, w: 960, h: 500 }, { theme: th, routes: routesJson.routes, airports: airportsJson.airports, tNorm: 0.35 });
  assert.equal(rRes.overflows, 0, `Relief ${th} had overflows`);
  assert.ok(ctx.getDrawOps() > 200, `Relief ${th} rendered too few geometry ops: ${ctx.getDrawOps()}`);
}

// 3. Screenshot #1 Regression: Verify Header Kicker/Title Clearance (>= 14px) & Zero Overflows across 5 Formats x 11 Layouts
assert.equal(poster.LAYOUTS.length, 11, 'Expected 11 single-image poster layouts');
let auditedCases = 0;
for (const fmt of poster.FORMATS) {
  for (const lay of poster.LAYOUTS) {
    const audit = poster.renderPresetToCanvas(mockCanvas, { format: fmt.id, layout: lay.id, style: 'atlas_archival', includeRiskNotice: true }, 0.5);
    assert.equal(audit.overflows, 0, `Overflow in ${lay.id} @ ${fmt.id}`);
    assert.ok(audit.headerClearancePx >= 14, `Header kicker/title clearance too tight (${audit.headerClearancePx}px) in ${lay.id} @ ${fmt.id}`);
    auditedCases++;
  }
}

// 4. Bug #5 Regression: Verify Synchronous Video Export Job (Anti Black-Screen!)
const mediaJob = poster.buildMediaExportJob();
assert.equal(typeof mediaJob.renderNative, 'function', 'Media export job must provide synchronous renderNative');
assert.equal(typeof mediaJob.renderFrame, 'function', 'Media export job must provide synchronous renderFrame');
assert.ok(mediaJob.sourceWidth >= 1080 && mediaJob.sourceHeight >= 1080, 'Media export job needs valid sourceWidth/sourceHeight');
ctx.resetDrawOps();
const syncRet = mediaJob.renderNative(ctx, 1080, 1920, 0.35, 2.1, {});
assert.equal(syncRet, undefined, 'renderNative must run synchronously (not return a Promise)');
assert.ok(ctx.getDrawOps() > 200, `renderNative drew only ${ctx.getDrawOps()} ops — risk of black screen!`);

// 5. Screenshot #2 Regression: Rank & Code Alignment CSS Check
const css = fs.readFileSync('public/finhub-global-aviation.css', 'utf8');
assert.ok(css.includes('.gav-rank-num') && css.includes('.gav-code-pill') && css.includes('grid-template-columns: 34px 48px 86px minmax(0, 1fr) 74px'), 'Fixed 5-column non-wrapping ranked row CSS missing');

// 6. Banned words & XiaoLvShu title <= 20 chars check
const banned = ['3D书雕', '3D 书雕', '书雕动', '书雕动态'];
for (const fp of ['public/finhub-global-aviation.js', 'public/finhub-aviation-poster.js', 'public/finhub-aviation-assets.js', 'public/finhub-aviation-3d-relief.js', 'public/finhub-flight-import.js']) {
  const src = fs.readFileSync(fp, 'utf8');
  for (const w of banned) assert.ok(!src.includes(w), `Banned phrase "${w}" found in ${fp}`);
}
for (const ser of poster.SERIES) {
  assert.ok(poster.codePointLen(ser.coverTitle) <= 20);
  for (const pg of ser.pages) assert.ok(poster.codePointLen(pg.title) <= 20);
}

// 7. HTML mount check
const html = fs.readFileSync('public/index.html', 'utf8');
assert.ok(html.includes('/finhub-aviation-assets.js') && html.includes('/finhub-aviation-3d-relief.js') && html.includes('/finhub-flight-import.js'), 'index.html missing required aviation scripts');

console.log('ALL GLOBAL AVIATION v3.1 CHECKS PASSED:', {
  airports: airportsJson.airports.length,
  airlineLogos: airlinesJson.airlines.length,
  aircraftRealPhotosWebP: verifiedPhotos,
  totalPhotoMB: Number((totalPhotoBytes / 1024 / 1024).toFixed(2)),
  auditedPosterMatrix: auditedCases,
  videoSyncDrawOps: ctx.getDrawOps(),
  reliefDualThemes: 2
});
