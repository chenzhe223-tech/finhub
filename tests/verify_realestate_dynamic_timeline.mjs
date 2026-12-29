#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { normalizeAnnualRebased, parseEastmoneyHouseInvest } from '../realestate-api.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const china = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/realestate-china.json'), 'utf8'));
const maps = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/realestate-city-maps.json'), 'utf8'));
const trendsSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-realestate-dynamic-trends.js'), 'utf8');
const mapPosterSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-realestate-map-poster.js'), 'utf8');

// 1. Verify unified 2016 start year across ALL 7 indicators (national + 11 cities)
assert.equal(china.meta.baselineYear, '2016');
assert.equal(china.meta.priceYears[0], '2016');
assert.equal(china.meta.fundamentalsYears[0], '2016');
assert.equal(china.meta.landPeriods[0], '2016');
assert.equal(china.meta.foreclosureYears[0], '2016');
assert.equal(china.meta.foreclosureYears.length, china.meta.priceYears.length);

assert.equal(china.national.housingPrice5y.years[0], '2016');
assert.equal(china.national.housingPrice5y.resaleAvgYuanSqm.length, china.meta.priceYears.length);
assert.equal(china.national.fundamentals10y.years[0], '2016');
assert.equal(china.national.foreclosure5y.years[0], '2016');
assert.equal(china.national.foreclosure5y.listedSetsWan.length, china.meta.foreclosureYears.length);
assert.equal(china.national.landAuction[0].period, '2016');

for (const c of china.cities) {
  assert.equal(c.price5y.years[0], '2016', `${c.id} price5y must start at 2016`);
  assert.equal(c.fundamentals10y.years[0], '2016', `${c.id} fundamentals10y must start at 2016`);
  assert.equal(c.landAuction[0].period, '2016', `${c.id} landAuction must start at 2016`);
  assert.equal(c.foreclosure5y.years[0], '2016', `${c.id} foreclosure5y must start at 2016`);
  assert.equal(c.foreclosure5y.listedSets.length, china.meta.foreclosureYears.length, `${c.id} foreclosure listed length mismatch`);
  assert.equal(c.foreclosure5y.soldSets.length, china.meta.foreclosureYears.length, `${c.id} foreclosure sold length mismatch`);
}

// 2. Verify backend auto-extension beyond 2026 while locking 2016 start
const mockFredRows = [];
for (let yr = 2016; yr <= 2028; yr++) {
  mockFredRows.push({ date: `${yr}-06-01`, year: yr, value: 100 + (yr - 2016) * 5 });
}
const rebased = normalizeAnnualRebased(mockFredRows);
assert.equal(rebased.years[0], 2016);
assert.equal(rebased.years[rebased.years.length - 1], 2028);
assert.equal(rebased.series[0], 100);
assert.equal(rebased.series.length, 13);

const mockInvestRows = [
  { REPORT_DATE: '2027-04-01', INVEST_ACCUMULATE: 26500, NEW_START_AREA_ACCUMULATE: 18500, SALES_AREA_ACCUMULATE: 24200, SALES_AMOUNT_ACCUMULATE: 23800 },
  { REPORT_DATE: '2026-12-01', INVEST_ACCUMULATE: 89200, NEW_START_AREA_ACCUMULATE: 61800, SALES_AREA_ACCUMULATE: 88600, SALES_AMOUNT_ACCUMULATE: 85400 }
];
const parsedInvest = parseEastmoneyHouseInvest(mockInvestRows);
assert.equal(parsedInvest.reportDate, '2027-04');
assert.equal(parsedInvest.annualByYear[2026].salesValueWanYi, 8.54);
assert.equal(parsedInvest.annualByYear[2027].salesValueWanYi, 2.38);

// 3. Load frontend dynamic trends & map poster engines in VM sandbox
const sandbox = {
  window: {},
  Path2D: class MockPath2D { constructor(d) { this.d = d; } },
  setInterval: () => 1,
  clearInterval: () => {}
};
sandbox.globalThis = sandbox.window;
vm.runInNewContext(trendsSrc, sandbox);
vm.runInNewContext(mapPosterSrc, sandbox);

const trends = sandbox.window.FinHubRealEstateTrends;
const mapApi = sandbox.window.FinHubCityPriceMap;
assert.ok(trends && mapApi);

// 4. Verify timeline auto-rollover keeps 2016 fixed and rolls 2026 -> 2027YTD -> 2028YTD
const tl2026Dec = trends.resolveDynamicTimeline(china.meta.priceYears, '2026-12');
assert.equal(tl2026Dec.years[0], '2016');
assert.equal(tl2026Dec.latestLabel, '2026');
assert.equal(tl2026Dec.years.length, 11);

const tl2027Apr = trends.resolveDynamicTimeline(china.meta.priceYears, '2027-04');
assert.equal(tl2027Apr.years[0], '2016');
assert.equal(tl2027Apr.years[10], '2026');
assert.equal(tl2027Apr.latestLabel, '2027YTD');
assert.equal(tl2027Apr.years.length, 12);
assert.equal(tl2027Apr.isAutoExtended, true);

const aligned2027 = trends.alignSeriesToTimeline(
  china.national.fundamentals10y.salesValueWanYi,
  tl2027Apr.years,
  { 2026: 8.54, 2027: 2.38 }
);
assert.equal(aligned2027.length, 12);
assert.equal(aligned2027[0], china.national.fundamentals10y.salesValueWanYi[0]); // 2016 untouched
assert.equal(aligned2027[10], 8.54);
assert.equal(aligned2027[11], 2.38);

// 5. Verify National + 11-City Price Dynamic Trend Section & Indicator Dynamic Players
const priceHtml = trends.renderPriceDynamicSection({
  id: 'test-price-widget',
  years: tl2027Apr.years,
  national: china.national,
  cities: china.cities,
  zh: true,
  timelineMeta: tl2027Apr
});
assert.ok(priceHtml.includes('全国及 11 城房价动态演进（2016–2027YTD）'));
assert.ok(priceHtml.includes('<canvas') && priceHtml.includes('▶ 丝滑播放') && priceHtml.includes('导出动态视频海报'));
const dynTexts = [];
const mockDynCtx = {
  save() {}, restore() {}, translate() {}, scale() {}, rotate() {},
  setTransform() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
  arc() {}, arcTo() {}, rect() {}, fillRect() {}, strokeRect() {},
  setLineDash() {}, fill() {}, stroke() {}, strokeText() {},
  fillText(t) { dynTexts.push(String(t)); },
  measureText(t) { return { width: String(t).length * 9 }; },
  createLinearGradient() { return { addColorStop() {} }; }
};
trends.drawPriceDynamicFrame(mockDynCtx, 920, 405, { years: tl2027Apr.years, national: china.national, cities: china.cities }, { metric: 'resale', group: 'all', progress: 0.6 });
assert.ok(dynTexts.includes('全国均值') && dynTexts.includes('苏州') && dynTexts.includes('上海'));

const indHtml = trends.renderIndicatorDynamicPlayer({
  id: 'test-fund-widget',
  years: tl2027Apr.years,
  title: '全国基本面动态演进（2016–2027YTD）',
  zh: true,
  timelineMeta: tl2027Apr,
  series: [
    { label: '新开工面积', type: 'bar', color: '#DC2626', unit: '亿㎡', values: trends.alignSeriesToTimeline(china.national.fundamentals10y.newStartsYiSqm, tl2027Apr.years) },
    { label: '商品房销售额', type: 'line', color: '#1D4ED8', unit: '万亿', values: aligned2027 }
  ]
});
assert.ok(indHtml.includes('2016起点不变'));
assert.ok(indHtml.includes('新开工面积') && indHtml.includes('商品房销售额'));

// 6. Verify City Price Map page & 2x Canvas poster include data source provenance + refresh button
const suzhou = china.cities.find((c) => c.id === 'suzhou');
const suzhouHtml = mapApi.renderCityPriceMapSection(suzhou, maps.cities.suzhou, {
  zh: true,
  cities: china.cities,
  sourceNote: '实时直连：统计局70城(LIVE) · 基准快照',
  updatedAt: '2026-12-29 15:30 CST'
});
assert.ok(suzhouHtml.includes('刷新实采'), 'City price map toolbar must include refresh button');
assert.ok(suzhouHtml.includes('数据集采来源：') && suzhouHtml.includes('统计局70城(LIVE)'), 'City price map footer must display data source provenance');

const texts = [];
const mockCanvas = {
  width: 0,
  height: 0,
  getContext() {
    return {
      save() {}, restore() {}, translate() {}, scale() {}, rotate() {},
      setTransform() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
      arc() {}, arcTo() {}, rect() {}, fillRect() {}, strokeRect() {},
      setLineDash() {}, drawImage() {}, fill() {}, stroke() {}, strokeText() {},
      fillText(t) { texts.push(String(t)); },
      measureText(t) { return { width: String(t).length * 10 }; },
      createLinearGradient() { return { addColorStop() {} }; }
    };
  }
};
mapApi.renderCityPriceMapPoster(mockCanvas, suzhou, maps.cities.suzhou, {
  format: 'long_2x',
  sourceNote: '实时直连：统计局70城(LIVE) · 财政部土拍',
  updatedAt: '2026-12-29 15:30 CST'
});
assert.ok(texts.some((t) => t.includes('集采来源：') && t.includes('统计局70城(LIVE)')), 'City map poster canvas must draw data collection source provenance');
assert.ok(texts.some((t) => t.includes('风险提示：市场有风险，投资需谨慎')), 'City map poster canvas must keep mandatory risk notice');

console.log('PASS verify_realestate_dynamic_timeline: fixed-2016 baseline across all 7 datasets, 2027/2028 auto-rollover, dynamic players, and poster provenance/refresh verified.');
