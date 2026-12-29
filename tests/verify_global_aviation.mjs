import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const geo = require('../public/finhub-world-geo.js');

const airportsJson = JSON.parse(fs.readFileSync('public/data/aviation-airports.json', 'utf8'));
const airlinesJson = JSON.parse(fs.readFileSync('public/data/aviation-airlines.json', 'utf8'));
const routesJson = JSON.parse(fs.readFileSync('public/data/aviation-routes.json', 'utf8'));
const aircraftJson = JSON.parse(fs.readFileSync('public/data/aviation-aircraft.json', 'utf8'));

// 1. Dataset scale & integrity
assert.ok(airportsJson.airports.length >= 60, `Expected >=60 airports, got ${airportsJson.airports.length}`);
assert.equal(airlinesJson.airlines.length, 40, 'Expected 40 airlines');
assert.equal(airlinesJson.alliances.length, 4, 'Expected 4 alliances');
assert.equal(routesJson.routes.length, 100, 'Expected 100 routes');
assert.equal(aircraftJson.aircraft.length, 22, 'Expected 22 aircraft models');

const apSet = new Set();
for (const ap of airportsJson.airports) {
  assert.ok(!apSet.has(ap.code), `Duplicate airport code: ${ap.code}`);
  apSet.add(ap.code);
  assert.ok(ap.lat >= -90 && ap.lat <= 90, `Bad lat for ${ap.code}`);
  assert.ok(ap.lon >= -180 && ap.lon <= 180, `Bad lon for ${ap.code}`);
  assert.ok(ap.stats && ap.stats.asOf && ap.stats.source, `Missing source/asOf for ${ap.code}`);
}

const acSet = new Set(aircraftJson.aircraft.map((a) => a.id));
for (const rt of routesJson.routes) {
  assert.ok(apSet.has(rt.from), `Route missing origin: ${rt.from}`);
  assert.ok(apSet.has(rt.to), `Route missing dest: ${rt.to}`);
  assert.ok(acSet.has(rt.aircraftId), `Route missing aircraft: ${rt.aircraftId}`);
  assert.ok(rt.greatCircleKm > 200 && rt.greatCircleKm < 20000, `Unexpected distance for ${rt.from}-${rt.to}: ${rt.greatCircleKm}`);
}

// 2. Great-circle math & antimeridian split accuracy
const sinJfk = geo.haversineKm(103.9915, 1.3644, -73.7781, 40.6413);
assert.ok(sinJfk > 15250 && sinJfk < 15450, `SIN-JFK great circle out of range: ${sinJfk}`);

const lhrJfk = geo.haversineKm(-0.4543, 51.47, -73.7781, 40.6413);
assert.ok(lhrJfk > 5480 && lhrJfk < 5620, `LHR-JFK great circle out of range: ${lhrJfk}`);

const pekSha = geo.haversineKm(116.6031, 40.0799, 121.3363, 31.1979);
assert.ok(pekSha > 1040 && pekSha < 1120, `PEK-SHA great circle out of range: ${pekSha}`);

const transPacSegs = geo.splitGreatCircleSegments(121.8083, 31.1443, -118.4085, 33.9416, 48);
assert.ok(transPacSegs.length >= 2, 'PVG-LAX great circle should split across antimeridian');

const polarPt = geo.projectAzimuthalNorthPole(120, 90, 480, 250, 200, -20);
assert.ok(Math.abs(polarPt[0] - 480) < 0.01 && Math.abs(polarPt[1] - 250) < 0.01, 'North pole must project to center');

const flightEst = geo.estimateFlightMetrics(139.7798, 35.5494, -73.7781, 40.6413, { cabin: 'economy' });
assert.ok(flightEst.outboundHr < flightEst.returnHr, 'Eastbound HND->JFK should be faster than westbound return due to jet stream');
assert.ok(flightEst.co2Kg > 400, 'HND-JFK economy CO2 estimate should be realistic');

// 3. Poster engine compliance (load via sandboxed global mock)
globalThis.window = globalThis;
require('../public/finhub-aviation-poster.js');
const poster = globalThis.FinHubAviationPoster;
assert.ok(poster, 'FinHubAviationPoster should attach to window');
assert.equal(poster.STYLES.length, 3, 'Expected 3 poster styles');
assert.equal(poster.LAYOUTS.length, 8, 'Expected 8 single-image poster layouts');
assert.equal(poster.SERIES.length, 3, 'Expected 3 XiaoLvShu multi-page series');
for (const ser of poster.SERIES) {
  const cLen = poster.codePointLen(ser.coverTitle);
  assert.ok(cLen <= 20, `Series cover title exceeds 20 chars: ${ser.coverTitle} (${cLen})`);
  for (const pg of ser.pages) {
    const pLen = poster.codePointLen(pg.title);
    assert.ok(pLen <= 20, `Series page title exceeds 20 chars: ${pg.title} (${pLen})`);
  }
  assert.equal(ser.pages[ser.pages.length - 1].kind, 'tail', `Series ${ser.id} must end with tail page`);
}

// Confirm official QR path & risk notice wording in poster source
const posterSrc = fs.readFileSync('public/finhub-aviation-poster.js', 'utf8');
assert.ok(posterSrc.includes('/assets/wechat-official-qr.webp'), 'Poster must reference authorized official QR asset');
assert.ok(posterSrc.includes('收藏备用') && posterSrc.includes('转发分享') && posterSrc.includes('关注 DAVYLAB 公众号') && posterSrc.includes('By DAVYLAB'), 'Tail footer must include all 5 required elements');
assert.ok(posterSrc.includes('风险提示：市场有风险，投资需谨慎。内容及所列标的仅为行业研究与信息整理，不构成任何具体证券买卖或投资建议。'), 'Standard investment risk notice must be present verbatim');

// 4. Mount check in public/index.html
const html = fs.readFileSync('public/index.html', 'utf8');
assert.ok(html.includes('sec-macro-global-aviation'), 'index.html missing sec-macro-global-aviation');
assert.ok(html.includes('/finhub-global-aviation.css'), 'index.html missing aviation CSS');
assert.ok(html.includes('/finhub-global-aviation.js'), 'index.html missing aviation JS');
assert.ok(html.includes('/finhub-aviation-poster.js'), 'index.html missing aviation poster JS');
assert.ok(html.includes('id="gav-app-root"'), 'index.html missing gav-app-root container');

console.log('ALL GLOBAL AVIATION CHECKS PASSED:', {
  airports: airportsJson.airports.length,
  airlines: airlinesJson.airlines.length,
  routes: routesJson.routes.length,
  aircraft: aircraftJson.aircraft.length,
  sinJfkKm: Math.round(sinJfk),
  lhrJfkKm: Math.round(lhrJfk),
  pekShaKm: Math.round(pekSha),
  transPacSplitSegments: transPacSegs.length,
  hndJfkOutHr: flightEst.outboundHr,
  hndJfkRetHr: flightEst.returnHr
});
