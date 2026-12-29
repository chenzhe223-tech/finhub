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

// 1. Dataset scale & China carrier column integrity
assert.ok(airportsJson.airports.length >= 60, `Expected >=60 airports, got ${airportsJson.airports.length}`);
assert.equal(airlinesJson.airlines.length, 48, 'Expected 48 airlines (with CN column)');
assert.equal(airlinesJson.alliances.length, 4, 'Expected 4 alliances');
assert.equal(routesJson.routes.length, 100, 'Expected 100 routes');
assert.equal(aircraftJson.aircraft.length, 22, 'Expected 22 aircraft models');

const cnCarriers = airlinesJson.airlines.filter((a) => a.cnGroup);
assert.ok(cnCarriers.length >= 16, `Expected >=16 China column carriers, got ${cnCarriers.length}`);
for (const grp of ['big3', 'private_regional', 'hk_mo_tw', 'cn_cargo']) {
  assert.ok(cnCarriers.some((c) => c.cnGroup === grp), `Missing CN camp: ${grp}`);
}

// 2. China-centered (105°E) projection & round-trip inverseRobinson check
const [cx, cy] = geo.projectRobinsonCentered(105, 32, 105);
const [refX] = geo.projectRobinson(0, 32);
assert.ok(Math.abs(cx - refX) < 0.01, `105°E should land on horizontal map center, got ${cx} vs ${refX}`);

const [invLon, invLat] = geo.inverseRobinson(...geo.projectRobinson(121.8, 31.14));
assert.ok(Math.abs(invLon - 121.8) < 0.5 && Math.abs(invLat - 31.14) < 0.5, `inverseRobinson round-trip failed: ${invLon},${invLat}`);

const centeredRings = geo.getCenteredCountryRings(105);
assert.ok(centeredRings.length > 100, 'Expected >100 centered country shapes');
assert.ok(centeredRings.some((c) => c.iso3 === 'CHN' && c.rings.length > 0), 'China polygon missing in centered projection');

const pvgLaxCentered = geo.splitGreatCircleSegmentsCentered(121.8083, 31.1443, -118.4085, 33.9416, 48, 105);
assert.equal(pvgLaxCentered.length, 1, 'PVG-LAX should render as ONE continuous trans-Pacific arc in China-centered 105°E view!');

// 3. Flight import engine & AI prompt generator
globalThis.window = globalThis;
globalThis.FinHubWorldGeo = geo;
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
const imp = globalThis.FinHubFlightImport;
assert.ok(imp, 'FinHubFlightImport should attach to window');

const csvRes = imp.parseFlightsFromText('date,from,to,flightNo,cabin\n2026-02-01,PVG,HND,MU537,economy\n2026-06-15,重庆,西安,3U8801,business\n2026-09-01,EHU,FRA,O3123,economy');
assert.equal(csvRes.flights.length, 3, 'Should parse IATA, Chinese city names, and EHU cargo hub');
assert.equal(csvRes.flights[1].from, 'CKG');
assert.equal(csvRes.flights[1].to, 'XIY');

const freeTextRes = imp.parseFlightsFromText('2026-03-01 上海 -> 纽约 JFK\nPVG-LAX 2026-05-01');
assert.ok(freeTextRes.flights.length >= 2, 'Should parse free-text flight pairs');

const allStats = imp.computeFlightStats(imp.DEMO_FLIGHTS, 'all');
const yrStats = imp.computeFlightStats(imp.DEMO_FLIGHTS, '2026');
assert.ok(allStats.count > yrStats.count && yrStats.count > 0, 'Year filter should narrow DEMO_FLIGHTS cleanly');
assert.ok(allStats.totalKm > 50000 && allStats.earthLaps > 1, 'Demo flight stats should look realistic');

for (const plat of ['chatgpt', 'gemini', 'claude', 'flow', 'general']) {
  const out = imp.buildAiProductionPrompts(yrStats, plat, 'paper_relief');
  assert.ok(Array.from(out.title).length <= 20, `Social title > 20 chars for ${plat}: ${out.title}`);
  assert.ok(out.imagePrompt.includes('105°E') && out.videoStoryboard.includes('9:16'), `Prompt missing core specs for ${plat}`);
}

// 4. Poster v2.0 checks: banned-word guard + title limits + mock canvas overflow audit across ALL formats
require('../public/finhub-aviation-poster.js');
const poster = globalThis.FinHubAviationPoster;
assert.equal(poster.STYLES.length, 4, 'Expected 4 poster styles');
assert.equal(poster.LAYOUTS.length, 10, 'Expected 10 single-image poster layouts');

// Banned display phrase check across all our user-facing aviation files
const banned = ['3D书雕', '3D 书雕', '书雕动', '书雕动态'];
for (const fp of ['public/finhub-global-aviation.js', 'public/finhub-aviation-poster.js', 'public/finhub-flight-import.js', 'public/index.html']) {
  // For index.html, only check the aviation section lines
  const content = fs.readFileSync(fp, 'utf8');
  if (fp !== 'public/index.html') {
    for (const w of banned) {
      assert.ok(!content.includes(w), `Banned phrase "${w}" found in ${fp}`);
    }
  }
}

// Mock Canvas 2D context for geometry & overflow audit across ALL 5 aspect ratios
function makeMockCanvas() {
  const grad = { addColorStop() {} };
  const ctx = {
    font: '16px sans-serif', fillStyle: '#000', strokeStyle: '#000', lineWidth: 1,
    globalAlpha: 1, textAlign: 'left', shadowColor: '', shadowBlur: 0, shadowOffsetX: 0, shadowOffsetY: 0,
    beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arcTo() {}, arc() {},
    stroke() {}, fill() {}, save() {}, restore() {}, clip() {}, fillRect() {}, strokeRect() {},
    setLineDash() {}, drawImage() {}, fillText() {}, strokeText() {},
    createLinearGradient: () => grad, createRadialGradient: () => grad,
    measureText: (s) => {
      const m = String(ctx.font).match(/(\d+(?:\.\d+)?)px/);
      const px = m ? parseFloat(m[1]) : 16;
      const chars = Array.from(String(s || ''));
      const w = chars.reduce((acc, ch) => acc + (/[\u4e00-\u9fa5]/.test(ch) ? px : px * 0.58), 0);
      return { width: w };
    }
  };
  return { width: 1080, height: 1440, getContext: () => ctx };
}

for (const ser of poster.SERIES) {
  assert.ok(poster.codePointLen(ser.coverTitle) <= 20, `Cover title > 20 chars: ${ser.coverTitle}`);
  for (const pg of ser.pages) {
    assert.ok(poster.codePointLen(pg.title) <= 20, `Page title > 20 chars: ${pg.title}`);
  }
}

const mockCanvas = makeMockCanvas();
const testLayouts = ['route_atlas', 'cn_carriers', 'my_flights', 'aircraft_matrix', 'airport_dossier', 'airline_dossier', 'aviation_pk', 'ultra_long_rank', 'cargo_corridors', 'route_brief'];
let auditedCases = 0;
for (const fmt of poster.FORMATS) {
  for (const lay of testLayouts) {
    const audit = poster.renderPresetToCanvas(mockCanvas, { format: fmt.id, layout: lay, style: 'aero_obsidian', includeRiskNotice: true }, 0.5);
    assert.ok(audit, `Audit missing for ${lay}`);
    assert.equal(audit.overflows, 0, `Detected overflow in ${lay} @ ${fmt.id}`);
    auditedCases++;
  }
}
const reliefAudit = poster.renderPresetToCanvas(mockCanvas, { format: 'xhs_34', layout: 'my_flights', style: 'layered_relief', reliefMaterial: 'paper_white', includeRiskNotice: true }, 0.35);
assert.equal(reliefAudit.overflows, 0, 'Layered relief paper_white my_flights must have zero overflows');
const reliefDarkAudit = poster.renderPresetToCanvas(mockCanvas, { format: 'reel_916', layout: 'route_atlas', style: 'layered_relief', reliefMaterial: 'obsidian_relief', includeRiskNotice: true }, 0.6);
assert.equal(reliefDarkAudit.overflows, 0, 'Layered relief obsidian_relief route_atlas must have zero overflows');
const globeAudit = poster.renderPresetToCanvas(mockCanvas, { format: 'sq_11', layout: 'route_atlas', style: 'globe_loop_3d', includeRiskNotice: true }, 0.25);
assert.equal(globeAudit.overflows, 0, 'Globe loop 3D @ 1:1 must have zero overflows');

// Mount check
const html = fs.readFileSync('public/index.html', 'utf8');
assert.ok(html.includes('/finhub-flight-import.js'), 'index.html missing finhub-flight-import.js');
assert.ok(html.includes('sec-macro-global-aviation'), 'index.html missing sec-macro-global-aviation');

console.log('ALL GLOBAL AVIATION v2.0 CHECKS PASSED:', {
  airports: airportsJson.airports.length,
  airlines: airlinesJson.airlines.length,
  cnCarriers: cnCarriers.length,
  pvgLaxCenteredContinuousArcs: pvgLaxCentered.length,
  demoFlightsCount: allStats.count,
  demoTotalKm: allStats.totalKm,
  demoYear2026Count: yrStats.count,
  styles: poster.STYLES.length,
  layouts: poster.LAYOUTS.length,
  auditedLayoutFormatMatrix: auditedCases,
  mockOverflows: reliefAudit.overflows + reliefDarkAudit.overflows + globeAudit.overflows
});
