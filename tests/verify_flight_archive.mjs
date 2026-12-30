import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const ROOT = process.cwd();

const worldGeo = require(path.join(ROOT, 'public/finhub-world-geo.js'));
const seedMod = require(path.join(ROOT, 'public/flight-archive/flight-sample-seed.js'));
const store = require(path.join(ROOT, 'public/flight-archive/flight-archive-store.js'));
const importer = require(path.join(ROOT, 'public/flight-archive/flight-archive-importer.js'));
const poster2d = require(path.join(ROOT, 'public/flight-archive/flight-archive-poster2d.js'));
const sandbox3d = require(path.join(ROOT, 'public/flight-archive/flight-archive-sandbox3d.js'));

function createMockCanvas(w = 1080, h = 1440) {
  const texts = [];
  let drawOps = 0;
  const ctx = {
    font: '16px sans-serif',
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1,
    textAlign: 'left',
    textBaseline: 'alphabetic',
    shadowColor: 'transparent',
    shadowBlur: 0,
    shadowOffsetX: 0,
    shadowOffsetY: 0,
    lineJoin: 'miter',
    save() {},
    restore() {},
    translate() {},
    rotate() {},
    scale() {},
    beginPath() {},
    closePath() {},
    moveTo() { drawOps++; },
    lineTo() { drawOps++; },
    quadraticCurveTo() { drawOps++; },
    arc() { drawOps++; },
    ellipse() { drawOps++; },
    rect() { drawOps++; },
    clip() {},
    fill() { drawOps++; },
    stroke() { drawOps++; },
    fillRect() { drawOps++; },
    strokeRect() { drawOps++; },
    setLineDash() {},
    drawImage() { drawOps++; },
    createLinearGradient() { return { addColorStop() {} }; },
    createRadialGradient() { return { addColorStop() {} }; },
    measureText(t) { return { width: String(t || '').length * 10 }; },
    fillText(t) { texts.push(String(t || '')); drawOps++; }
  };
  return {
    width: w,
    height: h,
    getContext: () => ctx,
    _texts: texts,
    _getOps: () => drawOps
  };
}

// 1. Load world map & offline airport dictionary
const worldJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-map.json'), 'utf8'));
assert.equal(worldGeo.setMapData(worldJson), true, 'world-map.json must load cleanly');

const dictJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/flight-airport-dict.json'), 'utf8'));
store.loadDictionaryData(dictJson);
assert.ok(store.getDictionaryCount() >= 1500, `Expected >=1500 offline airports, got ${store.getDictionaryCount()}`);
assert.ok(store.getRetiredDictionaryCount() >= 5, `Expected >=5 retired airports, got ${store.getRetiredDictionaryCount()}`);

// Verify date & alias disambiguation for TAO (Liuting retired vs Jiaodong active)
const taoOld = store.resolveAirport('青岛流亭', '2019-06-01');
assert.equal(taoOld.airport.iata, 'TAO');
assert.equal(taoOld.airport.retired, true, '青岛流亭 must resolve as retired: true');
const taoNew = store.resolveAirport('青岛胶东', '2024-06-01');
assert.equal(taoNew.airport.iata, 'TAO');
assert.equal(taoNew.airport.retired, false, '青岛胶东 must resolve as retired: false');

// 2. Verify anonymous 6-flight seed
const seed = seedMod.getSampleSeedClone();
assert.equal(seed.schema, 'davylab-flight-archive/1.0');
assert.equal(seed.flights.length, 6, 'Default seed must contain strictly 6 anonymous flights');
const seedStats = store.computeAnalytics(seed.flights, { years: [], includeUpcoming: false, scope: 'all' });
assert.equal(seedStats.kpi.flightCount, 6);
assert.equal(seedStats.kpi.continentCount, 4, '6 demo flights must cover Asia, Europe, Oceania, North America');

// 3. Forbidden internal terminology & legacy beige surface audit
const BANNED_TERMS = ['3D纸雕', '6层立体纸雕', 'editorial-pop-poster', 'paper-roadbook', '3D书雕', '3D 书雕', '3D书雕动', '书雕动态', '2X RETINA'];
const auditFiles = [
  'public/flight-archive/flight-sample-seed.js',
  'public/flight-archive/flight-archive-store.js',
  'public/flight-archive/flight-archive-importer.js',
  'public/flight-archive/flight-archive-poster2d.js',
  'public/flight-archive/flight-archive-sandbox3d.js',
  'public/flight-archive/flight-archive-ui.js',
  'public/flight-archive/flight-archive.css'
];
for (const rel of auditFiles) {
  const txt = fs.readFileSync(path.join(ROOT, rel), 'utf8');
  for (const term of BANNED_TERMS) {
    assert.ok(!txt.includes(term), `Forbidden term "${term}" leaked in ${rel}`);
  }
  assert.ok(!txt.includes('#F5F2EB') && !txt.includes('#f5f2eb'), `Legacy beige background leaked in ${rel}`);
}

// 4. Verify CSV import: Haversine backfill (Yellow), Deduplication, Red row inline repair
const csvSample = [
  '起飞日期,航班号,航空公司,出发机场,到达机场,飞行里程',
  '2026-03-01,MU551,东方航空,上海浦东,伦敦希思罗,',
  '2026-03-01,MU551,东方航空,上海浦东,伦敦希思罗,',
  '2026-03-05,CA999,中国国航,北京首都,,'
].join('\n');
const buf = Buffer.from(csvSample, 'utf8');
const tbl = await importer.inspectTableBuffer(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), 'test.csv');
const tblBatch = importer.mapRowsToReviewBatch(tbl.headers, tbl.dataRows, tbl.mapping, [], 'test.csv');
assert.equal(tblBatch.total, 3);
assert.equal(tblBatch.yellow, 2, 'Backfilled mileage row and duplicate row should be yellow');
assert.equal(tblBatch.red, 1, 'Missing arrival row should be red');
assert.equal(tblBatch.duplicates, 1, 'Duplicate row should be flagged');
const redItem = tblBatch.items.find((x) => x.level === 'red');
importer.patchReviewItemAirport(redItem, 'arrival', '巴黎戴高乐');
assert.equal(redItem.level, 'green', 'Inline airport fix must turn red item green');
assert.ok(redItem.record.distanceKm > 8000, 'Inline airport fix must auto-calculate Haversine distance');

// 5. Verify 180° Antimeridian & Map-Seam Segmentation (CAN -> LAX & YYZ -> PEK)
for (const centerLon of [105, 0]) {
  for (const [label, aLat, aLon, bLat, bLon] of [
    ['CAN->LAX', 23.3924, 113.2988, 33.9416, -118.4085],
    ['YYZ->PEK', 43.6777, -79.6248, 40.0799, 116.6031]
  ]) {
    const segs = sandbox3d.computeSegmentedGreatCircle(aLat, aLon, bLat, bLon, centerLon, 44);
    assert.ok(segs.length >= 1, `${label} must produce segments at centerLon=${centerLon}`);
    if (centerLon === 0 && label === 'CAN->LAX') {
      assert.ok(segs.length >= 2, 'CAN->LAX must split cleanly across ±180° dateline in standard 0° view');
    }
    for (const seg of segs) {
      for (let i = 1; i < seg.length; i++) {
        const dx = Math.abs(seg[i].x - seg[i - 1].x);
        assert.ok(dx < 160, `${label} (centerLon=${centerLon}) has cross-map jump dx=${dx.toFixed(1)}px`);
      }
    }
  }
}

// 6. Verify all 7 local photographic 2D poster WebP assets (zero CORS, real A350 cutout + 5 real sky backdrops)
const requiredPosterWebps = [
  'public/assets/flight-archive/bg-cobalt.webp',
  'public/assets/flight-archive/bg-midnight.webp',
  'public/assets/flight-archive/bg-gallery.webp',
  'public/assets/flight-archive/bg-teal.webp',
  'public/assets/flight-archive/bg-contrast.webp',
  'public/assets/flight-archive/fg-airliner-day.webp',
  'public/assets/flight-archive/fg-airliner-night.webp'
];
for (const rel of requiredPosterWebps) {
  const full = path.join(ROOT, rel);
  assert.ok(fs.existsSync(full), `Missing local photorealistic poster asset: ${rel}`);
  const header = fs.readFileSync(full);
  assert.ok(header.length > 10000, `Poster asset unexpectedly small: ${rel} (${header.length}B)`);
  assert.equal(header.subarray(0, 4).toString('ascii'), 'RIFF', `Invalid WebP RIFF header: ${rel}`);
  assert.equal(header.subarray(8, 12).toString('ascii'), 'WEBP', `Invalid WebP signature: ${rel}`);
}

// Verify aviation poster modal CSS variable scope (prevents white-on-white invisible buttons)
const gavCss = fs.readFileSync(path.join(ROOT, 'public/finhub-global-aviation.css'), 'utf8');
assert.ok(gavCss.includes('#gav-poster-modal'), 'finhub-global-aviation.css must scope CSS vars to #gav-poster-modal');
assert.ok(gavCss.includes('var(--gav-accent, #B5442C)'), 'Primary modal buttons must have high-contrast fallback');

// 6b. Render 2D Magazine Poster (all 5 presets) & 3D Relief Sandbox (both themes + sync video loop)
for (const preset of poster2d.PRESETS) {
  const c2 = createMockCanvas(1080, 1440);
  const res = poster2d.renderPoster(c2, seedStats, { presetId: preset.id, filters: { years: [], includeUpcoming: false, scope: 'all' } });
  assert.ok(res.usesRealPhotoAssets, `2D poster preset ${preset.id} must bind real local photo assets`);
  assert.ok(c2._getOps() > 40, `2D poster preset ${preset.id} must execute rich draw ops`);
  assert.ok(res.renderedTexts.includes('By DAVYLAB'), '2D poster must include By DAVYLAB');
  const joined = c2._texts.join(' ');
  assert.ok(!/RETINA|DEBUG|FPS|3D纸雕|editorial-pop-poster/i.test(joined), `Debug/internal text found in 2D poster: ${joined}`);
}

// V2 camera & architectural framing verification (level yaw=0°, pitch=40°, zoom=1.0, 86–90% width)
assert.equal(sandbox3d.DEFAULT_CAMERA.yaw, 0, '3D sandbox V2 default yaw must be 0° level');
assert.equal(sandbox3d.DEFAULT_CAMERA.pitch, 40, '3D sandbox V2 default pitch must be 40°');
assert.equal(sandbox3d.DEFAULT_CAMERA.zoom, 1.0, '3D sandbox V2 default zoom must be 1.0');
assert.equal(typeof sandbox3d.computeSmartViewport, 'function', 'Must export computeSmartViewport');
assert.equal(typeof sandbox3d.invalidateCache, 'function', 'Must export invalidateCache');
assert.equal(typeof sandbox3d.getCacheStats, 'function', 'Must export getCacheStats');

// Check pedestal width occupies 86%-90% of canvas width on 1280x720
const camCheck = sandbox3d.makeCamera(1280, 720, sandbox3d.DEFAULT_CAMERA);
const bl = camCheck.project(-camCheck.padX, 470 + camCheck.padY, 0);
const br = camCheck.project(960 + camCheck.padX, 470 + camCheck.padY, 0);
const boardWidthFrac = (br[0] - bl[0]) / 1280;
assert.ok(boardWidthFrac >= 0.85 && boardWidthFrac <= 0.92, `Pedestal front width should be ~86-90% of canvas, got ${(boardWidthFrac * 100).toFixed(1)}%`);

// Smart viewport focusing: Eurasia+Oceania cluster must crop empty Americas!
const eurasiaOceania = [
  { lat: 31.14, lon: 121.81 }, // PVG
  { lat: 52.31, lon: 4.76 },   // AMS
  { lat: 40.47, lon: -3.57 },  // MAD
  { lat: -33.95, lon: 151.18 } // SYD
];
const smartVp = sandbox3d.computeSmartViewport(eurasiaOceania, 105, 'smart');
assert.equal(smartVp.isSmartActive, true, 'Eurasia+Oceania must activate smart focusing');
assert.ok(smartVp.lonMin > -40 && smartVp.lonMax < 190, `Smart viewport must crop Americas: [${smartVp.lonMin}, ${smartVp.lonMax}]`);

// Strict zero shadowBlur inside dynamic render path check
const sbSrc = fs.readFileSync(path.join(ROOT, 'public/flight-archive/flight-archive-sandbox3d.js'), 'utf8');
assert.ok(!/\.shadowBlur\s*=/.test(sbSrc), 'V2 sandbox must NOT use shadowBlur anywhere (use solid offset relief & opacity gradients)');
assert.ok(sbSrc.includes('bakedTerrain') || sbSrc.includes('terrainCanvas'), 'V2 sandbox must implement offscreen terrain cache');
assert.ok(sbSrc.includes('routesCanvas'), 'V2 sandbox must implement offscreen routes cache');

for (const th of ['dark', 'light']) {
  const c3 = createMockCanvas(1280, 720);
  const res3 = sandbox3d.drawScene(c3.getContext('2d'), 1280, 720, seedStats, { theme: th, centerLon: 105, viewMode: 'smart', tNorm: 0.35, exportMode: true });
  assert.ok(c3._getOps() > 500, `3D sandbox (${th}) must draw terrain + arcs + planes`);
  assert.ok(res3.planesDrawn > 0 && res3.planesDrawn <= 10, `3D sandbox (${th}) must draw 1-10 curated aircraft, got ${res3.planesDrawn}`);
  assert.ok(res3.hitPins.length >= 6, `3D sandbox (${th}) must expose clickable airport pins`);
  assert.ok(res3.labelsDrawn <= 5, `3D sandbox (${th}) must cap persistent hub labels to Top 5`);
  assert.ok(c3._texts.includes('By DAVYLAB'), `3D sandbox export (${th}) must include By DAVYLAB`);
  const joined3 = c3._texts.join(' ');
  assert.ok(!/RETINA|DEBUG|FPS|3D纸雕/i.test(joined3), `Debug/internal text found in 3D sandbox export`);
}

// Verify synchronous 8s loop video job (zero black screen)
const vCanvas = createMockCanvas(1280, 720);
const job = sandbox3d.buildLoopVideoJob(seedStats, { theme: 'dark', centerLon: 105, durationSec: 8 });
assert.equal(job.durationSec, 8);
job.renderNative(vCanvas.getContext('2d'), 1280, 720, 0.25);
assert.ok(vCanvas._getOps() > 500, '3D loop video renderNative must synchronously draw complete frame');

// 7. Optional local acceptance test against personal import JSON (never committed to repo)
const localImportPath = process.env.FLIGHT_IMPORT_FILE || 'd:\\DAVYLAB_Sync\\Inbox\\flight_archive_2016_2027_import.json';
let personalVerified = false;
if (fs.existsSync(localImportPath)) {
  const raw = fs.readFileSync(localImportPath, 'utf8');
  const review = importer.parseJsonText(raw, [], 'flight_archive_2016_2027_import.json');
  assert.equal(review.total, 290);
  assert.equal(review.red, 1, 'Review drawer must flag exactly 1 incomplete red row');
  const hu = review.items.find((it) => it.record.date === '2016-01-18' && it.record.flightNo === 'HU7659');
  assert.ok(hu && hu.level === 'red', '2016-01-18 HU7659 must be flagged RED in review drawer');

  const committed = importer.commitReviewBatch([], review, { mode: 'replace' });
  assert.equal(committed.length, 290);

  // Completed view (includeUpcoming = false)
  const completedStats = store.computeAnalytics(committed, { years: [], includeUpcoming: false, scope: 'all' });
  assert.equal(completedStats.kpi.flightCount, 283, 'Completed flights must be 283');
  assert.equal(completedStats.kpi.totalDistanceKm, 550504, 'Completed distance must be 550,504 KM');
  assert.equal(completedStats.kpi.regionCount, 30, 'Completed regions must be 30');
  assert.equal(completedStats.kpi.airportCount, 94, 'Completed airports must be 94 (including retired TAO Liuting)');
  assert.equal(completedStats.kpi.airlineCount, 51, 'Completed airlines must be 51');
  assert.equal(completedStats.retiredAirports.length, 3, 'Must detect 3 retired airports (TAO/TXL/REP)');

  // Include upcoming view (includeUpcoming = true)
  const allStats = store.computeAnalytics(committed, { years: [], includeUpcoming: true, scope: 'all' });
  assert.equal(allStats.kpi.flightCount, 290, 'All flights with upcoming must be 290');
  assert.equal(allStats.kpi.totalDistanceKm, 578017, 'All distance with upcoming must be 578,017 KM');
  assert.equal(allStats.kpi.continentCount, 4, 'All continents with upcoming must be 4');

  // Year 2026 filter -> 142,575 KM on KPI & 2D Poster hero text
  const y2026Filters = { years: [2026], includeUpcoming: false, scope: 'all' };
  const y2026Stats = store.computeAnalytics(committed, y2026Filters);
  assert.equal(y2026Stats.kpi.totalDistanceKm, 142575, '2026 distance must be 142,575 KM');
  const p26 = createMockCanvas(1080, 1440);
  const p26Res = poster2d.renderPoster(p26, y2026Stats, { presetId: 'cobalt_clouds', filters: y2026Filters });
  assert.equal(p26Res.meta.kmText, '142,575 KM', '2D poster giant hero text must sync to 142,575 KM');
  assert.equal(p26Res.meta.enSub, 'FLIGHT ARCHIVE 2026');

  personalVerified = true;
}

console.log(JSON.stringify({
  status: 'PASSED',
  airportDictCount: store.getDictionaryCount(),
  retiredDictCount: store.getRetiredDictionaryCount(),
  demoSeedFlights: seed.flights.length,
  posterPresetsVerified: poster2d.PRESETS.length,
  sandboxVideoSyncOps: vCanvas._getOps(),
  personalArchiveAcceptanceVerified: personalVerified
}, null, 2));
