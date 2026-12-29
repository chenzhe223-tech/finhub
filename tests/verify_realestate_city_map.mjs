#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const maps = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/realestate-city-maps.json'), 'utf8'));
const china = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/realestate-china.json'), 'utf8'));
const modSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-realestate-map-poster.js'), 'utf8');

// Load module in clean sandbox with mock Path2D
const sandbox = {
  window: {},
  Path2D: class MockPath2D {
    constructor(d) {
      assert.equal(typeof d, 'string');
      assert.ok(d.startsWith('M') && d.includes('Z'), 'SVG path must be closed');
      this.d = d;
    }
  }
};
sandbox.globalThis = sandbox.window;
vm.runInNewContext(modSrc, sandbox);
const api = sandbox.window.FinHubCityPriceMap;
assert.ok(api, 'FinHubCityPriceMap should attach to window');

function createMockCanvas() {
  const texts = [];
  const fills = [];
  const ctx = {
    save() {}, restore() {}, translate() {}, scale() {}, rotate() {},
    setTransform() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    arc() {}, arcTo() {}, rect() {}, fillRect() {}, strokeRect() {},
    setLineDash() {}, drawImage() {},
    fill(p) { fills.push(p || 'rect'); },
    stroke() {},
    fillText(t) { texts.push(String(t)); },
    strokeText() {},
    measureText(t) { return { width: String(t).length * 10 }; },
    createLinearGradient() { return { addColorStop() {} }; }
  };
  return {
    width: 0,
    height: 0,
    texts,
    fills,
    getContext() { return ctx; }
  };
}

assert.equal(china.cities.length, 11, 'Expected 11 core Chinese cities');

let totalDistricts = 0;
for (const city of china.cities) {
  const cm = maps.cities[city.id];
  assert.ok(cm, `Missing vector map for ${city.id}`);
  assert.ok(Array.isArray(city.districtPrices) && city.districtPrices.length >= 8, `${city.id} should have >= 8 district prices`);

  const allGeo = [...cm.districts, ...(cm.functionalZones || [])];
  assert.equal(allGeo.length, city.districtPrices.length, `${city.id}: geo count must match districtPrices count`);

  const geoCodes = new Set(allGeo.map((g) => String(g.adcode)));
  for (const d of city.districtPrices) {
    assert.ok(geoCodes.has(String(d.adcode)), `${city.id}: unknown adcode ${d.adcode}`);
    assert.ok(Number.isFinite(d.price) && d.price > 2000 && d.price < 200000, `${city.id} ${d.name} invalid price ${d.price}`);
    assert.ok(Number.isFinite(d.yoyPct) && d.yoyPct > -30 && d.yoyPct < 30, `${city.id} ${d.name} invalid yoy ${d.yoyPct}`);
  }

  // Verify polygon bounding box doesn't collide with callout margin cards
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const g of cm.districts) {
    const nums = g.path.match(/-?\d+(?:\.\d+)?/g).map(Number);
    for (let i = 0; i < nums.length; i += 2) {
      if (nums[i] < minX) minX = nums[i];
      if (nums[i] > maxX) maxX = nums[i];
      if (nums[i + 1] < minY) minY = nums[i + 1];
      if (nums[i + 1] > maxY) maxY = nums[i + 1];
    }
  }
  const callouts = allGeo.filter((g) => g.callout);
  if (callouts.some((g) => g.callout.side === 'right')) assert.ok(maxX <= 725, `${city.id} right callout overlap: maxX=${maxX}`);
  if (callouts.some((g) => g.callout.side === 'left')) assert.ok(minX >= 132, `${city.id} left callout overlap: minX=${minX}`);
  if (callouts.some((g) => g.callout.side === 'bottom')) assert.ok(maxY <= 525, `${city.id} bottom callout overlap: maxY=${maxY}`);

  // Verify interactive SVG & HTML section rendering
  const stats = api.computeCityMapStats(city, cm);
  assert.equal(stats.count, city.districtPrices.length);
  assert.ok(stats.maxItem.price >= stats.minItem.price);

  const svg = api.buildCityMapSvg(city, cm, { stats, colorMode: 'price' });
  assert.ok(svg.includes('<svg') && svg.includes('</svg>'), `${city.id} SVG malformed`);
  assert.ok(svg.includes(`${cm.scaleKm} km`), `${city.id} scale bar missing`);

  const sectionHtml = api.renderCityPriceMapSection(city, cm, { zh: true, cities: china.cities });
  assert.ok(sectionHtml.includes(`${city.zh}房价地图`), `${city.id} title missing in section HTML`);
  assert.ok(sectionHtml.includes(api.RISK_NOTICE_ZH), `${city.id} mandatory risk notice missing in section HTML`);

  // Verify 2x Canvas Poster rendering for both long_2x and wechat_34
  for (const format of ['long_2x', 'wechat_34']) {
    const canvas = createMockCanvas();
    const res = api.renderCityPriceMapPoster(canvas, city, cm, {
      format,
      colorMode: 'price',
      showWatermark: true,
      showQr: format === 'wechat_34'
    });
    assert.ok(res.width >= 1080 && res.height >= 1400, `${city.id} ${format} unexpected poster size ${res.width}x${res.height}`);
    assert.equal(canvas.width, res.width * 2, 'Poster canvas must be 2x retina DPR');
    assert.equal(canvas.height, res.height * 2, 'Poster canvas must be 2x retina DPR');
    assert.ok(canvas.texts.some((t) => t.includes(`${city.zh}房价地图`)), `${city.id} ${format} missing headline`);
    assert.ok(canvas.texts.some((t) => t.includes('风险提示：市场有风险，投资需谨慎')), `${city.id} ${format} missing mandatory risk notice`);
    assert.ok(canvas.texts.some((t) => t.includes('By DAVYLAB')), `${city.id} ${format} missing DAVYLAB attribution`);
  }

  totalDistricts += city.districtPrices.length;
}

console.log(`PASS verify_realestate_city_map: 11 cities, ${totalDistricts} districts, SVG + 2x Canvas posters (long_2x & wechat_34) all verified.`);
