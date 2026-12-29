import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  fetchNationalTop10DevelopersLive,
  handleRealEstateRequest,
  normalizeAnnualRebased,
  normalizeDeveloperOverridePayload,
  parseDeveloperSalesAnnouncement,
  parseEastmoney70City,
  parseEastmoneyHouseInvest,
  parseEastmoneyLpr,
  refreshRealEstateLiveData
} from '../realestate-api.js';

const root = process.cwd();
const globalData = JSON.parse(fs.readFileSync(path.join(root, 'public/data/realestate-global.json'), 'utf8'));
const chinaData = JSON.parse(fs.readFileSync(path.join(root, 'public/data/realestate-china.json'), 'utf8'));
const usData = JSON.parse(fs.readFileSync(path.join(root, 'public/data/realestate-us.json'), 'utf8'));

// 1. Validate Global Real Estate Dataset
assert.equal(globalData.meta.years.length, 11, 'Global dataset must cover 11 points (2016-2026)');
assert.ok(globalData.countries.length >= 20, 'Global dataset must include at least 20 countries');
for (const c of globalData.countries) {
  assert.equal(c.nominal10y.length, 11, `${c.code} nominal10y must have 11 points`);
  assert.equal(c.real10y.length, 11, `${c.code} real10y must have 11 points`);
  const s = c.structure;
  assert.ok(Math.abs((s.homeownershipPct + s.privateRentPct + s.socialHousingPct) - 100) < 0.5, `${c.code} tenure split must sum to 100%`);
  assert.ok(Math.abs((s.detachedPct + s.townhousePct + s.apartmentPct) - 100) < 0.5, `${c.code} dwelling split must sum to 100%`);
  assert.ok(typeof c.financeAndTax.mortgageRatePct === 'number', `${c.code} mortgageRatePct required`);
  assert.ok(typeof c.valuation.priceToIncome === 'number', `${c.code} priceToIncome required`);
}
assert.ok(globalData.cities.length >= 23, `Global dataset must include at least 23 benchmark cities, got ${globalData.cities.length}`);
for (const reqGlobalCity of ['osaka', 'zurich', 'amsterdam', 'madrid', 'losangeles', 'melbourne', 'milan']) {
  assert.ok(globalData.cities.some((c) => c.id === reqGlobalCity), `Global cities missing required city: ${reqGlobalCity}`);
}

// 2. Validate China Real Estate Dataset
const requiredCities = ['beijing', 'shanghai', 'guangzhou', 'shenzhen', 'hangzhou', 'suzhou', 'wuxi', 'nanjing', 'chengdu', 'xian', 'qingdao'];
const actualCityIds = chinaData.cities.map((c) => c.id);
for (const reqId of requiredCities) {
  assert.ok(actualCityIds.includes(reqId), `China dataset missing required city: ${reqId}`);
}
const yrdIds = chinaData.cities.filter((c) => c.inYrd).map((c) => c.id);
assert.deepEqual(yrdIds.sort(), ['hangzhou', 'nanjing', 'shanghai', 'suzhou', 'wuxi'], 'YRD cities must match 5-city core');

assert.equal(chinaData.national.foreclosure5y.years.length, 11, 'National foreclosure must cover 2016-2026YTD (11 periods)');
assert.equal(chinaData.national.foreclosure5y.years[0], '2016', 'National foreclosure must start at fixed 2016 baseline');
assert.equal(chinaData.national.landAuction.length, 11, 'National land auction must cover 2016-2026YTD (11 periods)');
assert.equal(chinaData.national.landAuction[0].period, '2016', 'National land auction must start at fixed 2016 baseline');
assert.equal(chinaData.national.lpr5ySeries.length, 11, 'National LPR series must cover 2016-2026YTD (11 periods)');
assert.equal(chinaData.national.housingPrice5y.years.length, 11, 'National housing price must cover 2016-2026YTD (11 periods)');
assert.equal(chinaData.national.japanBenchmark.alignedOffsets.length, 15, 'Japan benchmark must have 15 aligned offsets');
assert.ok(chinaData.national.japanBenchmark.metroComparison.length >= 7, 'Japan benchmark must compare Tokyo/Osaka vs China Tier-1/2');
assert.equal(chinaData.national.fundamentals10y.years.length, 11, 'National fundamentals10y must cover 11 points (2016-2026YTD)');
assert.equal(chinaData.national.fundamentals10y.newStartsYiSqm.length, 11, 'National newStartsYiSqm must have 11 points');
assert.equal(chinaData.national.fundamentals10y.reInvestmentWanYi.length, 11, 'National reInvestmentWanYi must have 11 points');
assert.equal(chinaData.national.fundamentals10y.salesValueWanYi.length, 11, 'National salesValueWanYi must have 11 points');
assert.equal(chinaData.national.fundamentals10y.salesAreaYiSqm.length, 11, 'National salesAreaYiSqm must have 11 points');
assert.equal(chinaData.national.top10Developers.length, 10, 'National top10Developers must have 10 items');
assert.equal(chinaData.national.extraRankingCities.length, 21, 'National extraRankingCities must have 21 new cities (11+21=32)');
const extraCityIds = chinaData.national.extraRankingCities.map((c) => c.id);
for (const reqExtra of ['ningbo', 'hefei', 'changzhou', 'wenzhou', 'nantong', 'foshan', 'dongguan', 'zhuhai', 'tianjin', 'jinan', 'wuhan', 'changsha', 'zhengzhou', 'chongqing', 'kunming', 'xiamen', 'fuzhou', 'shenyang', 'dalian', 'haikou', 'sanya']) {
  assert.ok(extraCityIds.includes(reqExtra), `extraRankingCities missing required city: ${reqExtra}`);
}
for (const ec of chinaData.national.extraRankingCities) {
  assert.equal(ec.top10Projects.length, 10, `${ec.id} extra city top10Projects must have 10 items`);
  assert.equal(ec.top10Developers.length, 10, `${ec.id} extra city top10Developers must have 10 items`);
  assert.ok(ec.salesValueYi > 0 && ec.salesAreaWanSqm > 0, `${ec.id} extra city sales metrics valid`);
}

// 2c. Automated Data Accuracy & Brand-Attribution QA Gate (All 32 Cities)
const all32Cities = [...chinaData.cities, ...chinaData.national.extraRankingCities];
assert.equal(all32Cities.length, 32, 'Total ranking cities must be exactly 32');

// Factual attribution regression assertions
const shCityQa = all32Cities.find((c) => c.id === 'shanghai');
const shBaihe = shCityQa.top10Projects.find((p) => p.name === '前滩百合园');
assert.ok(shBaihe && shBaihe.developer.includes('绿城') && !shBaihe.developer.includes('陆家嘴'), 'QA: 前滩百合园 must be attributed to 绿城中国, NOT 陆家嘴集团');
const shLjzDev = shCityQa.top10Developers.find((d) => d.name === '陆家嘴集团');
assert.ok(shLjzDev && !shLjzDev.repProjects.includes('前滩百合园'), 'QA: 陆家嘴集团 repProjects must NOT list 前滩百合园');

const bjCityQa = all32Cities.find((c) => c.id === 'beijing');
assert.ok(bjCityQa.top10Projects.some((p) => p.name === '和樾玉鸣' && p.developer.includes('绿城') && p.developer.includes('越秀')), 'QA: 北京功德寺项目 must be 和樾玉鸣 (绿城/越秀)');

const hzCityQa = all32Cities.find((c) => c.id === 'hangzhou');
assert.equal(hzCityQa.top10Projects.find((p) => p.name === '绿城玉澜月华')?.district, '钱江新城二期', 'QA: 绿城玉澜月华 must be in 钱江新城二期');

const szCityQa = all32Cities.find((c) => c.id === 'suzhou');
assert.equal(szCityQa.top10Projects.find((p) => p.name === '建发朗云')?.district, '高新区狮山', 'QA: 建发朗云 must be in 高新区狮山');

const wxCityQa = all32Cities.find((c) => c.id === 'wuxi');
assert.ok(!wxCityQa.top10Projects.some((p) => p.name.includes('保利达') && p.developer === '保利发展'), 'QA: 保利达 must NOT be misattributed to 保利发展');

const gzCityQa = all32Cities.find((c) => c.id === 'guangzhou');
assert.ok(!JSON.stringify(gzCityQa).includes('亚伦央璟颂'), 'QA: Guangzhou must NOT include Shenyang project 亚伦央璟颂');

// Automated brand-prefix & repProjects consistency check across all 320 projects
const qaBrandPrefixes = [
  ['保利达', '保利达'], ['中海', '中海'], ['保利', '保利'], ['华润', '华润'], ['绿城', '绿城'],
  ['招商', '招商'], ['建发', '建发'], ['越秀', '越秀'], ['万科', '万科'], ['龙湖', '龙湖'],
  ['仁恒', '仁恒'], ['华发', '华发'], ['国贸', '国贸'], ['联发', '联发'], ['象屿', '象屿'],
  ['铁建', '铁建'], ['首开', '首开'], ['银丰', '银丰'], ['海信', '海信'], ['伟星', '伟星']
];
for (const c of all32Cities) {
  for (const p of c.top10Projects) {
    for (const [prefix, devKey] of qaBrandPrefixes) {
      if (p.name.startsWith(prefix)) {
        assert.ok(p.developer.includes(devKey), `QA brand mismatch in ${c.zh}: project "${p.name}" has developer "${p.developer}" (expected "${devKey}")`);
        break;
      }
    }
  }
  for (const dev of c.top10Developers) {
    const devCore = dev.name.replace(/地产|集团|置地|置业|房产|发展|中国|控股|股份|实业|投资|城投|城建/g, '').slice(0, 2);
    for (const p of c.top10Projects) {
      if (dev.repProjects && dev.repProjects.includes(p.name) && devCore.length >= 2) {
        assert.ok(
          p.developer.includes(devCore) || p.name.includes(devCore),
          `QA repProjects mismatch in ${c.zh}: dev "${dev.name}" cites "${p.name}" whose developer is "${p.developer}"`
        );
      }
    }
  }
}

const requiredLandTypes = ['residential', 'commercial', 'office', 'industrial', 'other'];
let totalSubDistricts = 0;
let totalProjects = 0;
let totalCityDevs = 0;
for (const city of chinaData.cities) {
  assert.ok(city.policy.easingScore >= 0 && city.policy.easingScore <= 100, `${city.id} policy score valid`);
  assert.equal(city.price5y.newPrice.length, 11, `${city.id} newPrice must have 11 points (2016-2026YTD)`);
  assert.equal(city.price5y.resalePrice.length, 11, `${city.id} resalePrice must have 11 points (2016-2026YTD)`);
  assert.equal(city.foreclosure5y.listedSets.length, 11, `${city.id} foreclosure listedSets must have 11 points (2016-2026YTD)`);
  assert.equal(city.fundamentals10y.years.length, 11, `${city.id} fundamentals10y must have 11 points`);
  assert.equal(city.fundamentals10y.newStartsWanSqm.length, 11, `${city.id} newStartsWanSqm must have 11 points`);
  assert.equal(city.fundamentals10y.reInvestmentYi.length, 11, `${city.id} reInvestmentYi must have 11 points`);
  assert.equal(city.fundamentals10y.salesValueYi.length, 11, `${city.id} salesValueYi must have 11 points`);
  assert.equal(city.fundamentals10y.salesAreaWanSqm.length, 11, `${city.id} salesAreaWanSqm must have 11 points`);
  assert.equal(city.top10Projects.length, 10, `${city.id} top10Projects must have 10 items`);
  assert.equal(city.top10Developers.length, 10, `${city.id} top10Developers must have 10 items`);
  for (const p of city.top10Projects) {
    assert.ok(p.name && p.developer && p.salesYi > 0 && p.areaWanSqm > 0 && p.avgPriceYuan > 0, `${city.id} project ${p.rank} valid`);
    totalProjects++;
  }
  for (const d of city.top10Developers) {
    assert.ok(d.name && d.ownership && d.salesYi > 0 && d.marketSharePct > 0, `${city.id} developer ${d.rank} valid`);
    totalCityDevs++;
  }
  assert.equal(city.landAuction.length, 11, `${city.id} landAuction must have 11 periods (2016-2026YTD)`);
  assert.equal(city.landAuction[0].period, '2016', `${city.id} landAuction must start at 2016`);
  for (const lp of city.landAuction) {
    for (const lt of requiredLandTypes) {
      assert.ok(lp.byUseType[lt] && typeof lp.byUseType[lt].revenueYi === 'number', `${city.id} ${lp.period} missing land type ${lt}`);
    }
    const buyerSum = lp.buyerMix.soePct + lp.buyerMix.privatePct + lp.buyerMix.lgfvPct;
    assert.equal(buyerSum, 100, `${city.id} ${lp.period} buyerMix must sum to 100`);
  }
  assert.ok(city.subDistricts.length >= 6, `${city.id} must have at least 6 sub-districts`);
  for (const sd of city.subDistricts) {
    assert.equal(sd.trend5y.length, 11, `${sd.id} trend5y must have 11 points (2016-2026YTD)`);
    totalSubDistricts++;
  }
}
assert.ok(totalSubDistricts >= 66, `Expected at least 66 sub-districts, got ${totalSubDistricts}`);

// 2b. Validate US Real Estate Deep Dive & US-China Stage Dataset
assert.ok(usData.overviewKpis.totalHousingValueUsdTn > 40, 'US housing value valid');
assert.equal(usData.operatingModel.ironTriangle.length, 3, 'US ironTriangle must have 3 steps');
assert.equal(usData.operatingModel.pillars.length, 4, 'US pillars must have 4 cards');
assert.equal(usData.operatingModel.cnUsComparisonMatrix.length, 8, 'US-CN comparison matrix must have 8 dimensions');
assert.equal(usData.stageComparison.offsets.length, 19, 'US-CN stageComparison must have 19 offsets (Y0-Y30)');
assert.equal(usData.stageComparison.series.chinaNationalNominal.length, 19, 'CN nominal stage series must have 19 points');
assert.equal(usData.stageComparison.series.us1950Nominal.length, 19, 'US 1950-1980 anchor must have 19 points');
assert.equal(usData.stageComparison.series.us1996Nominal.length, 19, 'US 1996-2026 anchor must have 19 points');
assert.equal(usData.stageComparison.peakAligned.offsets.length, 15, 'Peak aligned clearing series must have 15 offsets');
assert.equal(usData.stageComparison.stageCoordinates.length, 6, 'Stage coordinates must have 6 macro metrics');
assert.equal(usData.coreMetros.years.length, 16, 'US core metros must span 16 checkpoints (1996-2026)');
assert.equal(usData.coreMetros.metros.length, 8, 'US core metros must have 8 representative metros');
for (const m of usData.coreMetros.metros) {
  assert.equal(m.index1996.length, 16, `${m.id} index1996 must have 16 points`);
  assert.ok(m.cnMirror && m.supplyElasticity, `${m.id} must include cnMirror and supplyElasticity`);
}
assert.equal(usData.chinaOutlook.bottomSignals.length, 3, 'China outlook must have 3 bottoming signals');
assert.equal(usData.chinaOutlook.archetypeMappings.length, 4, 'China outlook must have 4 archetype tiers');
assert.equal(usData.chinaOutlook.structuralShifts.length, 4, 'China outlook must have 4 structural shifts');

// 3. Validate Pure Parsers & Normalizers
const norm = normalizeAnnualRebased([
  { date: '2016-01-01', year: 2016, value: 100 },
  { date: '2016-07-01', year: 2016, value: 100 },
  { date: '2025-01-01', year: 2025, value: 135 },
  { date: '2026-01-01', year: 2026, value: 140 }
]);
assert.equal(norm.series[0], 100);
assert.equal(norm.series[9], 135);
assert.equal(norm.series[10], 140);

const parsed70 = parseEastmoney70City([
  { REPORT_DATE: '2026-10-01 00:00:00', CITY: '上海', FIRST_COMHOUSE_LR: 100.3, FIRST_COMHOUSE_SAME: 104.2, SECOND_HOUSE_LR: 99.8, SECOND_HOUSE_SAME: 98.1 },
  { REPORT_DATE: '2026-10-01 00:00:00', CITY: '北京市', FIRST_COMHOUSE_LR: 99.9, FIRST_COMHOUSE_SAME: 98.4, SECOND_HOUSE_LR: 99.7, SECOND_HOUSE_SAME: 96.9 }
]);
assert.equal(parsed70.latestMonth, '2026-10');
assert.equal(parsed70.cities.shanghai.newYoyPct, 4.2);
assert.equal(parsed70.cities.beijing.resaleYoyPct, -3.1);

const parsedLpr = parseEastmoneyLpr([{ TRADE_DATE: '2026-11-20', LPR5: 3.4, LPR1: 2.9 }]);
assert.equal(parsedLpr.lpr5y, 3.4);

const parsedInvest = parseEastmoneyHouseInvest([{
  REPORT_DATE: '2026-11-01 00:00:00',
  INVEST_ACCUMULATE: 82400,
  INVEST_ACCUMULATE_SAME: -6.4,
  NEW_START_AREA_ACCUMULATE: 51200,
  NEW_START_AREA_ACCUMULATE_SAME: -9.8,
  SALES_AREA_ACCUMULATE: 82800,
  SALES_AREA_ACCUMULATE_SAME: -2.4,
  SALES_AMOUNT_ACCUMULATE: 80200,
  SALES_AMOUNT_ACCUMULATE_SAME: -3.1
}]);
assert.equal(parsedInvest.reportDate, '2026-11');
assert.equal(parsedInvest.reInvestmentWanYi, 8.24);
assert.equal(parsedInvest.newStartsYiSqm, 5.12);
assert.equal(parsedInvest.salesAreaYiSqm, 8.28);
assert.equal(parsedInvest.salesValueWanYi, 8.02);
assert.equal(parseEastmoneyHouseInvest([]), null);

// 3b. Validate Developer Monthly Sales Filing Parser & Override Normalizer
const polyParsed = parseDeveloperSalesAnnouncement(
  '保利发展：2026年12月份销售情况简报',
  '2026年1-12月，公司累计实现签约面积1,720.5万平方米，同比减少4.1%；累计实现签约金额3,180.6亿元，同比减少2.3%。',
  { targetYear: 2026, defaultEquityRatio: 0.77 }
);
assert.ok(polyParsed, 'Poly A-share filing must parse');
assert.equal(polyParsed.periodLabel, '2026年1–12月');
assert.equal(polyParsed.salesYi, 3180.6);
assert.equal(polyParsed.areaWanSqm, 1720.5);
assert.equal(polyParsed.equityEstimated, true);
assert.ok(polyParsed.equitySalesYi > 2400 && polyParsed.equitySalesYi < 2500);

const coliParsed = parseDeveloperSalesAnnouncement(
  '中国海外发展：截至2026年12月31日止十二个月物业销售更新',
  '截至2026年12月31日止十二个月，累计合约物业销售金额约人民币3,020.4亿元，权益合约销售金额约人民币2,628.0亿元，累计签约面积1,165.2万平方米。',
  { targetYear: 2026, defaultEquityRatio: 0.87 }
);
assert.ok(coliParsed, 'COLI HK-share filing must parse');
assert.equal(coliParsed.periodLabel, '2026年1–12月');
assert.equal(coliParsed.salesYi, 3020.4);
assert.equal(coliParsed.equitySalesYi, 2628);
assert.equal(coliParsed.equityEstimated, false);
assert.equal(coliParsed.areaWanSqm, 1165.2);

assert.equal(parseDeveloperSalesAnnouncement('无关公告', '董事会决议公告', { targetYear: 2026 }), null);

const normOv = normalizeDeveloperOverridePayload({
  periodLabel: '2026年1–12月',
  nationalSalesYi: 86000,
  items: [
    { name: '中海地产', salesYi: 3050, equitySalesYi: 2650, areaWanSqm: 1180 },
    { name: '保利发展', salesYi: 3210, equitySalesYi: 2472, areaWanSqm: 1740 },
    { name: '华润置地', salesYi: 2640, equitySalesYi: 1874, areaWanSqm: 1110 }
  ]
});
assert.equal(normOv.ok, true);
assert.equal(normOv.data.items[0].name, '保利发展');
assert.equal(normOv.data.items[0].rank, 1);
assert.equal(normOv.data.items[0].marketSharePct, 3.73);

// 4. Validate Worker Handler Routing, Mocked Live Refresh & KV Caching
const kvStore = new Map();
const mockEnv = {
  ADMIN_PASSCODE: 'test-admin-secret-2026',
  MARKET_KV: {
    async get(k, opts) {
      const v = kvStore.get(k);
      if (!v) return null;
      return opts?.type === 'json' ? JSON.parse(v) : v;
    },
    async put(k, v) { kvStore.set(k, v); },
    async delete(k) { kvStore.delete(k); }
  }
};

const mockFetch = async (url) => {
  if (url.includes('fredgraph.csv?id=QUSR628BIS')) {
    return new Response('DATE,QUSR628BIS\n2016-01-01,100\n2025-01-01,132.5\n2026-01-01,133.0\n', { status: 200 });
  }
  if (url.includes('fredgraph.csv?id=MORTGAGE30US')) {
    return new Response('DATE,MORTGAGE30US\n2026-11-12,6.22\n', { status: 200 });
  }
  if (url.includes('RPT_ECONOMY_HOUSE_PRICE')) {
    return new Response(JSON.stringify({
      result: { data: [{ REPORT_DATE: '2026-11-01', CITY: '上海', FIRST_COMHOUSE_LR: 100.4, FIRST_COMHOUSE_SAME: 104.5, SECOND_HOUSE_LR: 100.1, SECOND_HOUSE_SAME: 98.4 }] }
    }), { status: 200 });
  }
  if (url.includes('RPT_ECONOMY_LPR')) {
    return new Response(JSON.stringify({
      result: { data: [{ TRADE_DATE: '2026-11-20', LPR5: 3.40, LPR1: 2.90 }] }
    }), { status: 200 });
  }
  if (url.includes('RPT_ECONOMY_HOUSE_INVEST')) {
    return new Response(JSON.stringify({
      result: {
        data: [{
          REPORT_DATE: '2026-11-01',
          INVEST_ACCUMULATE: 82400,
          INVEST_ACCUMULATE_SAME: -6.4,
          NEW_START_AREA_ACCUMULATE: 51200,
          NEW_START_AREA_ACCUMULATE_SAME: -9.8,
          SALES_AREA_ACCUMULATE: 82800,
          SALES_AREA_ACCUMULATE_SAME: -2.4,
          SALES_AMOUNT_ACCUMULATE: 80200,
          SALES_AMOUNT_ACCUMULATE_SAME: -3.1
        }]
      }
    }), { status: 200 });
  }
  if (url.includes('np-anotice-stock.eastmoney.com') && url.includes('stock_list=600048')) {
    return new Response(JSON.stringify({
      data: {
        list: [{
          title: '保利发展2026年12月份销售情况简报',
          notice_date: '2026-12-23 00:00:00',
          art_code: 'AN_POLY_202612'
        }]
      }
    }), { status: 200 });
  }
  if (url.includes('np-cnotice-stock.eastmoney.com') && url.includes('AN_POLY_202612')) {
    return new Response(JSON.stringify({
      data: {
        notice_content: '2026年1-12月，公司累计实现签约面积1,720.5万平方米，累计实现签约金额3,180.6亿元。'
      }
    }), { status: 200 });
  }
  return new Response('not found', { status: 404 });
};

const livePayload = await refreshRealEstateLiveData(mockEnv, mockFetch);
assert.equal(livePayload.ok, true);
assert.equal(livePayload.bisLiveCountries, 1);
assert.equal(livePayload.sourcesStatus.bisFred, 'live');
assert.equal(livePayload.sourcesStatus.usFred, 'live');
assert.equal(livePayload.sourcesStatus.chinaNbs70, 'live');
assert.equal(livePayload.sourcesStatus.chinaLpr, 'live');
assert.equal(livePayload.sourcesStatus.chinaNbsInvest, 'live');
assert.equal(livePayload.sourcesStatus.chinaTop10Devs, 'partial');
assert.equal(livePayload.chinaLive.lpr.lpr5y, 3.4);
assert.equal(livePayload.chinaLive.nbsInvest.salesValueWanYi, 8.02);
assert.equal(livePayload.chinaLive.top10Developers.liveFilingCount, 1);
assert.equal(livePayload.chinaLive.top10Developers.items[0].name, '保利发展');
assert.equal(livePayload.chinaLive.top10Developers.items[0].salesYi, 3180.6);
assert.equal(livePayload.chinaLive.top10Developers.items[0].marketSharePct, 3.97);
assert.ok(kvStore.has('latest_real_estate_v1'), 'Payload must be cached into MARKET_KV');

// Validate direct live developer fetch helper
const directDevs = await fetchNationalTop10DevelopersLive(mockFetch, parsedInvest);
assert.equal(directDevs.mode, 'partial');
assert.equal(directDevs.items[0].periodLabel, '2026年1–12月');

// Validate POST /api/real-estate/developers admin auth + KV override + clear
const badAuthResp = await handleRealEstateRequest(
  new Request('https://example.com/api/real-estate/developers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Admin-Passcode': 'wrong' },
    body: JSON.stringify({ items: [] })
  }),
  mockEnv,
  new URL('https://example.com/api/real-estate/developers')
);
assert.equal(badAuthResp.status, 401, 'Wrong admin passcode must return 401');

const goodOvResp = await handleRealEstateRequest(
  new Request('https://example.com/api/real-estate/developers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Admin-Passcode': 'test-admin-secret-2026' },
    body: JSON.stringify({
      periodLabel: '2026年1–12月',
      sourceLabel: 'CRIC 2026全年快报',
      nationalSalesYi: 86000,
      items: [
        { name: '保利发展', salesYi: 3210, equitySalesYi: 2472, areaWanSqm: 1740 },
        { name: '中海地产', salesYi: 3050, equitySalesYi: 2650, areaWanSqm: 1180 },
        { name: '华润置地', salesYi: 2640, equitySalesYi: 1874, areaWanSqm: 1110 }
      ]
    })
  }),
  mockEnv,
  new URL('https://example.com/api/real-estate/developers')
);
assert.equal(goodOvResp.status, 200);
const goodOvJson = await goodOvResp.json();
assert.equal(goodOvJson.ok, true);
assert.equal(goodOvJson.mode, 'override');

const refreshedWithOv = await refreshRealEstateLiveData(mockEnv, mockFetch);
assert.equal(refreshedWithOv.sourcesStatus.chinaTop10Devs, 'override');
assert.equal(refreshedWithOv.chinaLive.top10Developers.items[0].salesYi, 3210);

const clearOvResp = await handleRealEstateRequest(
  new Request('https://example.com/api/real-estate/developers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Admin-Passcode': 'test-admin-secret-2026' },
    body: JSON.stringify({ action: 'clear' })
  }),
  mockEnv,
  new URL('https://example.com/api/real-estate/developers')
);
assert.equal(clearOvResp.status, 200);
await refreshRealEstateLiveData(mockEnv, mockFetch);

// Verify non-matching route returns null & matching route returns KV-cached JSON
const miss = await handleRealEstateRequest(new Request('https://example.com/api/other'), mockEnv, new URL('https://example.com/api/other'));
assert.equal(miss, null);

const hit = await handleRealEstateRequest(new Request('https://example.com/api/real-estate'), mockEnv, new URL('https://example.com/api/real-estate'));
assert.equal(hit.status, 200);
const hitJson = await hit.json();
assert.equal(hitJson.ok, true);
assert.equal(hitJson.chinaLive.lpr.lpr5y, 3.4);

// 5. Frontend Module Render Smoke Tests (All 8 Views + Edge Toggles, Zero NaN/undefined)
const vm = await import('node:vm');
const rootEl = { innerHTML: '' };
const sandbox = {
  console,
  window: {
    __finhubBridge: { getLang: () => 'zh', showToast: () => {} }
  },
  document: {
    getElementById: (id) => (id === 'realestate-module-root' ? rootEl : null)
  },
  fetch: async (u) => {
    if (u === '/data/realestate-global.json') return { ok: true, json: async () => globalData };
    if (u === '/data/realestate-china.json') return { ok: true, json: async () => chinaData };
    if (u === '/data/realestate-us.json') return { ok: true, json: async () => usData };
    if (u.startsWith('/api/real-estate')) return { ok: true, json: async () => hitJson };
    return { ok: false };
  }
};
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
const feCode = fs.readFileSync(path.join(root, 'public/finhub-realestate.js'), 'utf8');
vm.runInContext(feCode, sandbox);

const mod = sandbox.window.FinHubRealEstate;
assert.ok(mod && typeof mod.init === 'function', 'FinHubRealEstate must attach to window');
mod.init();
await new Promise((r) => setTimeout(r, 30));

const viewMatrix = [
  { name: 'global/trend10y/real',    patch: { scope: 'global', globalTab: 'trend10y', globalMetric: 'real' }, mustContain: ['<svg', 'BIS LIVE', '美国', '中国'] },
  { name: 'global/trend10y/nominal', patch: { scope: 'global', globalTab: 'trend10y', globalMetric: 'nominal' }, mustContain: ['<svg', '20 国近 10 年涨跌'] },
  { name: 'global/structure',        patch: { scope: 'global', globalTab: 'structure' }, mustContain: ['fhre-stack-bar', '房产结构', '4 大底层规律'] },
  { name: 'global/cities/USD',       patch: { scope: 'global', globalTab: 'cities', currency: 'USD' }, mustContain: ['<svg', '纽约', '东京', '大阪', '苏黎世', '阿姆斯特丹', '马德里', '洛杉矶', '墨尔本', '米兰', '$'] },
  { name: 'china/policy',            patch: { scope: 'china', chinaTab: 'policy', currency: 'CNY' }, mustContain: ['<svg', 'LPR', '3.40%', '江浙沪', '5·17'] },
  { name: 'china/jpcompare/aligned', patch: { scope: 'china', chinaTab: 'jpcompare', jpChartMode: 'aligned' }, mustContain: ['<svg', '东京23区', '大阪核心', '中国当前区间定位', '1995'] },
  { name: 'china/jpcompare/history', patch: { scope: 'china', chinaTab: 'jpcompare', jpChartMode: 'history' }, mustContain: ['<svg', '1991', '东京', '大阪', '2002–2004'] },
  { name: 'china/fundamentals/nat',  patch: { scope: 'china', chinaTab: 'fundamentals', fundScope: 'national', fundMetric: 'indexed' }, mustContain: ['<svg', '新开工面积', '开发投资额', '商品房销售额', '商品房销售面积', 'LIVE'] },
  { name: 'china/fundamentals/yrd',  patch: { scope: 'china', chinaTab: 'fundamentals', fundScope: 'yrd', fundMetric: 'salesValue' }, mustContain: ['<svg', '江浙沪 5 城汇总', '开售比'] },
  { name: 'china/fundamentals/cmp',  patch: { scope: 'china', chinaTab: 'fundamentals', fundScope: 'compare', fundMetric: 'newStarts' }, mustContain: ['<svg', '上海', '北京', '杭州', '成都'] },
  { name: 'china/fundamentals/city', patch: { scope: 'china', chinaTab: 'fundamentals', fundScope: 'shanghai', fundMetric: 'indexed' }, mustContain: ['<svg', '上海', '开售比'] },
  { name: 'china/rankings/national', patch: { scope: 'china', chinaTab: 'rankings', rankCity: 'national' }, mustContain: ['保利发展', '中海地产', '滨江集团', '状元巡礼'] },
  { name: 'china/rankings/shanghai', patch: { scope: 'china', chinaTab: 'rankings', rankCity: 'shanghai', rankView: 'both' }, mustContain: ['中海领邸·玖序', '翠湖天地六和', '中海地产', 'CR10'] },
  { name: 'china/rankings/hangzhou', patch: { scope: 'china', chinaTab: 'rankings', rankCity: 'hangzhou', rankView: 'projects', rankProjSort: 'avgPriceYuan' }, mustContain: ['滨江潮语映月', '绿城玉澜月华', '滨江集团'] },
  { name: 'china/prices/yrd',        patch: { scope: 'china', chinaTab: 'prices', priceFocus: 'yrd', priceMode: 'absolute' }, mustContain: ['<svg', '江浙沪核心圈', '2016固定起点', '上海', '杭州', '苏州', '无锡', '南京'] },
  { name: 'china/prices/yrd/idx',    patch: { scope: 'china', chinaTab: 'prices', priceFocus: 'yrd', priceMode: 'index2016' }, mustContain: ['<svg', '2016=100', '上海', '杭州'] },
  { name: 'china/prices/national',   patch: { scope: 'china', chinaTab: 'prices', priceFocus: 'national' }, mustContain: ['<svg', '全国商品房新房均价', '2016 = 100'] },
  { name: 'china/prices/beijing',    patch: { scope: 'china', chinaTab: 'prices', priceFocus: 'beijing', priceMode: 'absolute' }, mustContain: ['<svg', '北京', '新房 vs 二手房', '2016–2026'] },
  { name: 'china/subdistricts/city', patch: { scope: 'china', chinaTab: 'subdistricts', sdMode: 'city', sdCity: 'hangzhou', sdTag: 'all' }, mustContain: ['<svg', '钱江新城', '未来科技城', '奥体'] },
  { name: 'china/subdistricts/cross',patch: { scope: 'china', chinaTab: 'subdistricts', sdMode: 'cross', sdTag: '科创产业' }, mustContain: ['海淀中关村', '张江科学城', '高新二期'] },
  { name: 'china/foreclosure/nat',   patch: { scope: 'china', chinaTab: 'foreclosure', foreclosureFocus: 'national' }, mustContain: ['<svg', '全国法拍房', '万套'] },
  { name: 'china/foreclosure/yrd',   patch: { scope: 'china', chinaTab: 'foreclosure', foreclosureFocus: 'yrd' }, mustContain: ['<svg', '江浙沪 5 城'] },
  { name: 'china/land/national',     patch: { scope: 'china', chinaTab: 'land', landFocus: 'national', landMetric: 'revenueYi' }, mustContain: ['<svg', '住宅用地', '商业用地', '办公用地', '工业用地'] },
  { name: 'china/land/yrd/gfa',      patch: { scope: 'china', chinaTab: 'land', landFocus: 'yrd', landMetric: 'gfaWanSqm' }, mustContain: ['<svg', '江浙沪 5 城', '规划建面'] },
  { name: 'china/land/qingdao/cnt',  patch: { scope: 'china', chinaTab: 'land', landFocus: 'qingdao', landMetric: 'parcels' }, mustContain: ['<svg', '青岛土地拍卖', '成交宗数'] },
  { name: 'us/model',                patch: { scope: 'us', usTab: 'model' }, mustContain: ['铁三角', 'MBS', '房产税', '8 维核心对比矩阵', 'REITs'] },
  { name: 'us/stage/nominal',        patch: { scope: 'us', usTab: 'cn_us_stage', usStageMode: 'nominal' }, mustContain: ['<svg', '1950–1980', '1998–2026', '6 大硬指标坐标定位表', '存量拐点'] },
  { name: 'us/stage/real',           patch: { scope: 'us', usTab: 'cn_us_stage', usStageMode: 'real' }, mustContain: ['<svg', '扣除CPI', '中国一线实际', '美国增长期实际'] },
  { name: 'us/stage/peak_clearing',  patch: { scope: 'us', usTab: 'cn_us_stage', usStageMode: 'peak_clearing' }, mustContain: ['<svg', '2006=100', '2021=100', 'T+5'] },
  { name: 'us/cities_outlook',       patch: { scope: 'us', usTab: 'cities_outlook' }, mustContain: ['<svg', '旧金山湾区', '奥斯汀', '底特律', '纽约都市圈', '租售利差收敛锚', '上海 · 北京'] }
];

for (const v of viewMatrix) {
  mod.setState(v.patch);
  const html = rootEl.innerHTML;
  assert.ok(html.length > 500, `${v.name} rendered HTML unexpectedly short`);
  assert.ok(!html.includes('NaN'), `${v.name} rendered NaN`);
  assert.ok(!html.includes('undefined'), `${v.name} rendered undefined`);
  for (const token of v.mustContain) {
    assert.ok(html.includes(token), `${v.name} missing expected token: ${token}`);
  }
}

// 6. Real Estate Canvas Poster Engine & Poster Hub Block Tests
const customPanelEl = { innerHTML: '' };
sandbox.document.getElementById = (id) => {
  if (id === 'realestate-module-root') return rootEl;
  if (id === 'poster-custom-panel') return customPanelEl;
  return null;
};

function createMockCanvas() {
  const texts = [];
  const textCalls = [];
  const rectCalls = [];
  const measureText = (s) => {
    const m = String(ctx.font || '').match(/(\d+(?:\.\d+)?)px/);
    const px = m ? Number(m[1]) : 11;
    let w = 0;
    const str = String(s || '');
    for (let i = 0; i < str.length; i++) w += str.charCodeAt(i) > 255 ? px * 1.0 : px * 0.56;
    return { width: w };
  };
  const ctx = {
    fillStyle: '', strokeStyle: '', lineWidth: 1, font: '', textAlign: 'left',
    setTransform() {},
    fillRect(x, y, w, h) { rectCalls.push({ x, y, w, h }); },
    strokeRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, arcTo() {}, arc() {}, fill() {}, stroke() {}, save() {}, restore() {},
    setLineDash() {},
    measureText,
    fillText(txt, x, y, maxW) {
      const s = String(txt);
      texts.push(s);
      textCalls.push({ text: s, x, y, maxW, estW: measureText(s).width, align: ctx.textAlign, font: ctx.font });
    }
  };
  return { width: 0, height: 0, getContext: () => ctx, _texts: texts, _textCalls: textCalls, _rectCalls: rectCalls };
}

const themes = [
  { id: 'paper', bg: '#F5F2EB', card: '#EAE5D9', ink: '#1A1918', sub: '#5C5852', accent: '#B8862D', border: '#23211E' },
  { id: 'obsidian', bg: '#101114', card: '#1A1C22', ink: '#F2EFE9', sub: '#9E9A90', accent: '#D4AF37', border: '#D4AF37' }
];
const posterTopics = ['overview', 'china_fundamentals', 'cn_jp_cycle', 'us_model_report', 'cn_us_cycle_outlook', 'china_city_top10', 'global_10y', 'global_structure_tax', 'global_cities_cashflow', 'china_policy_prices', 'yrd_subdistricts', 'china_foreclosure', 'china_land'];
const posterFormats = ['long_2x', 'wechat_34', 'square_11'];

for (const topic of posterTopics) {
  for (const fmt of posterFormats) {
    mod.updatePosterField('topic', topic, false);
    if (topic === 'china_city_top10') mod.updatePosterField('focusCity', 'hangzhou', false);
    mod.updatePosterField('format', fmt, true);
    assert.ok(customPanelEl.innerHTML.includes('房地产专题海报配置'), `Poster controls failed for ${topic}`);
    assert.ok(customPanelEl.innerHTML.includes('14选1'), 'Poster controls must list 14 topics');
    if (topic === 'china_city_top10') {
      assert.ok(customPanelEl.innerHTML.includes('Top10 榜单范围（支持全国 / 32城）'), 'Top10 poster must expose national + 32-city scope selector');
      assert.ok(customPanelEl.innerHTML.includes('全国总榜') && customPanelEl.innerHTML.includes('珠海') && customPanelEl.innerHTML.includes('三亚'), 'Top10 poster dropdown must include national, Zhuhai and Sanya');
    }
    const cv = createMockCanvas();
    const st = themes[posterTopics.indexOf(topic) % themes.length];
    mod.drawPosterCanvas(cv, st);
    assert.ok(cv.width >= 2160, `${topic}/${fmt} canvas width should be 2x Retina (>=2160), got ${cv.width}`);
    assert.ok(cv.height >= 1600, `${topic}/${fmt} canvas height unexpectedly small: ${cv.height}`);
    const logicalW = cv.width / 2;
    const logicalH = cv.height / 2;
    const joined = cv._texts.join(' | ');
    assert.ok(!joined.includes('NaN'), `${topic}/${fmt} canvas text contains NaN`);
    assert.ok(!joined.includes('undefined'), `${topic}/${fmt} canvas text contains undefined`);
    assert.ok(!joined.includes('[object Object]'), `${topic}/${fmt} canvas text contains [object Object]`);
    assert.ok(!joined.includes('■'), `${topic}/${fmt} canvas text must not use Unicode gray square ■`);
    assert.ok(cv._texts.length > 20, `${topic}/${fmt} drew too few text elements`);

    // Poster Visual Quality QA: verify zero vertical/horizontal clipping
    let maxTextY = 0;
    for (const tc of cv._textCalls) {
      assert.ok(Number.isFinite(tc.x) && Number.isFinite(tc.y), `${topic}/${fmt} non-finite text coords for "${tc.text}"`);
      assert.ok(tc.y >= 0 && tc.y <= logicalH, `${topic}/${fmt} text vertical clip at y=${tc.y} (H=${logicalH}): "${tc.text}"`);
      assert.ok(tc.x >= 0 && tc.x <= logicalW, `${topic}/${fmt} text horizontal clip at x=${tc.x} (W=${logicalW}): "${tc.text}"`);
      if (tc.y > maxTextY) maxTextY = tc.y;
    }
    for (const rc of cv._rectCalls) {
      assert.ok(rc.y + rc.h <= logicalH + 1, `${topic}/${fmt} rect bottom clip at y+h=${rc.y + rc.h} (H=${logicalH})`);
    }
    assert.ok(joined.includes('FINHUB · REAL ESTATE LAB'), `${topic}/${fmt} missing footer watermark`);
    assert.ok(maxTextY <= logicalH - 10, `${topic}/${fmt} bottom text too close to edge (maxY=${maxTextY}, H=${logicalH})`);

    if (topic === 'us_model_report') {
      assert.ok(joined.includes('铁三角') && joined.includes('中美房地产运行模式 8 维核心对比矩阵'), 'us_model_report poster missing core sections');
      assert.ok(joined.includes('$51.8T') && joined.includes('84% / 92%'), 'us_model_report poster missing core KPIs');
      // QA: wrapped Chinese table/card text must not be severely horizontally squished
      for (const tc of cv._textCalls) {
        if (tc.maxW && tc.maxW > 60 && tc.text.length > 4) {
          assert.ok(tc.estW / tc.maxW <= 1.25, `${topic}/${fmt} squished text (ratio ${(tc.estW / tc.maxW).toFixed(2)}): "${tc.text}"`);
        }
      }
    }
    if (topic === 'cn_us_cycle_outlook') {
      assert.ok(joined.includes('中美同发展阶段 30 年走势双锚对照') && joined.includes('美国 8 大代表性核心都市圈 30 年分化走势'), 'cn_us_cycle_outlook poster missing core charts');
      assert.ok(joined.includes('上海 · 北京') && joined.includes('深圳 · 杭州') && joined.includes('底特律'), 'cn_us_cycle_outlook poster missing outlook mapping');
      for (const tc of cv._textCalls) {
        if (tc.maxW && tc.maxW > 60 && tc.text.length > 4) {
          assert.ok(tc.estW / tc.maxW <= 1.25, `${topic}/${fmt} squished text (ratio ${(tc.estW / tc.maxW).toFixed(2)}): "${tc.text}"`);
        }
      }
    }
    if (topic === 'china_fundamentals') {
      assert.ok(joined.includes('全国新开工面积') && joined.includes('商品房销售额'), 'china_fundamentals poster missing core KPIs');
    }
    if (topic === 'china_city_top10') {
      assert.ok(joined.includes('杭州房地产热销项目 Top 10') && joined.includes('滨江集团'), 'china_city_top10 poster missing city top10 data');
    }
    if (topic === 'global_structure_tax') {
      assert.ok(joined.includes('房产结构') && joined.includes('20国平均住房自有率'), 'global_structure_tax poster missing core KPIs');
    }
    if (topic === 'global_cities_cashflow') {
      assert.ok(joined.includes('全球 23 大核心城市绝对房价与现金流回报对比表'), 'global_cities_cashflow poster missing 23-city table');
      if (fmt !== 'square_11') {
        assert.ok(joined.includes('洛杉矶') && joined.includes('墨尔本') && joined.includes('米兰') && joined.includes('大阪'), 'global_cities_cashflow long poster missing new cities');
      }
    }
    if (topic === 'cn_jp_cycle') {
      assert.ok(joined.includes('中日楼市 30 年周期对照组') && joined.includes('东京 23 区') && joined.includes('大阪核心'), 'cn_jp_cycle poster missing Japan-China data');
    }
  }
}

assert.ok(mod.getPosterFilenameSlug().startsWith('REAL-ESTATE-'), 'Poster filename slug format valid');

// Test National Top 10 poster export (focusCity = 'national') across all 3 formats + openPoster state preservation
mod.setState({ scope: 'china', chinaTab: 'rankings', rankCity: 'national', rankRegion: 'all', rankSearch: '' });
assert.ok(rootEl.innerHTML.includes('导出全国双榜海报'), 'National rankings tab must render national poster export button');
assert.ok(rootEl.innerHTML.includes('导出全国数据 (CSV)'), 'National rankings tab must render national CSV export button');
assert.ok(rootEl.innerHTML.includes('刷新全国房企榜'), 'National rankings tab must render dedicated developer sync button');
assert.ok(rootEl.innerHTML.includes('全国 32 重点城市') && rootEl.innerHTML.includes('珠海') && rootEl.innerHTML.includes('三亚'), 'National rankings tab must list all 32 cities including Zhuhai & Sanya');

// Test region filter + instant search + drill-down into extra cities (Zhuhai & Sanya)
mod.setState({ rankRegion: 'gba' });
assert.ok(rootEl.innerHTML.includes('华发·湾玺壹号') && rootEl.innerHTML.includes('深圳') && !rootEl.innerHTML.includes('和平金廊青年大街'), 'GBA filter must narrow champion table to GBA cities');
mod.setState({ rankRegion: 'all' });
mod.setRankSearch('三亚');
assert.ok(rootEl.innerHTML.includes('华润·海棠悦府') && !rootEl.innerHTML.includes('中海领邸·玖序'), 'Search for Sanya must show Sanya flagship project');
mod.setRankSearch('');

mod.updatePosterField('format', 'long_2x', false);
for (const extraCityId of ['zhuhai', 'sanya', 'wuhan', 'xiamen']) {
  mod.setState({ rankCity: extraCityId, rankView: 'both' });
  assert.ok(rootEl.innerHTML.includes('2026 YTD 地产销售项目 Top 10') && rootEl.innerHTML.includes('2026 YTD 房企销售 Top 10'), `Drill-down into ${extraCityId} must render full dual Top 10`);
  assert.ok(rootEl.innerHTML.includes('fhre-rank-stack') && rootEl.innerHTML.includes('fhre-col-dev'), `Rankings view (${extraCityId}) must use full-width stack and non-wrapping developer column`);
  mod.openPoster('china_city_top10', extraCityId);
  const ecv = createMockCanvas();
  mod.drawPosterCanvas(ecv, themes[0]);
  const eJoined = ecv._texts.join(' | ');
  assert.ok(!eJoined.includes('NaN') && !eJoined.includes('undefined'), `${extraCityId} poster contains invalid text`);
  assert.ok(eJoined.includes('2026 YTD 地产销售项目 Top 10'), `${extraCityId} poster missing projects section`);
}

mod.setState({ rankCity: 'national' });
mod.openPoster();
assert.equal(mod.getState().poster.topic, 'china_city_top10');
assert.equal(mod.getState().poster.focusCity, 'national', 'openPoster from national rankings must keep focusCity=national');

for (const fmt of posterFormats) {
  mod.updatePosterField('format', fmt, true);
  assert.ok(mod.getPosterFilenameSlug().includes('NATIONAL'), `National Top10 poster slug must include NATIONAL (${fmt})`);
  const ncv = createMockCanvas();
  mod.drawPosterCanvas(ncv, themes[0]);
  const nJoined = ncv._texts.join(' | ');
  assert.ok(nJoined.includes('中国全国房企商品房销售 Top 10 与 32 城状元盘'), `National poster (${fmt}) missing 32-city title`);
  assert.ok(nJoined.includes('保利发展') && nJoined.includes('全国 Top10 房企合计'), `National poster (${fmt}) missing developer metrics`);
  assert.ok(nJoined.includes('单盘销售状元巡礼') && nJoined.includes('上海'), `National poster (${fmt}) missing city champions table`);
  if (fmt !== 'square_11') {
    assert.ok(nJoined.includes('珠海') && nJoined.includes('三亚') && nJoined.includes('厦门') && nJoined.includes('重庆'), `National ${fmt} poster must include all 32 cities (Zhuhai, Sanya, Xiamen, Chongqing)`);
  }
  assert.ok(!nJoined.includes('NaN') && !nJoined.includes('undefined'), `National poster (${fmt}) contains invalid text`);
  const nLogicalH = ncv.height / 2;
  for (const tc of ncv._textCalls) {
    assert.ok(tc.y >= 0 && tc.y <= nLogicalH, `National poster (${fmt}) vertical clip at y=${tc.y} (H=${nLogicalH})`);
  }
}

// Test National & City (including extra city Sanya) CSV Export
let capturedCsvBlobs = [];
let capturedDownloads = [];
sandbox.Blob = Blob;
sandbox.setTimeout = setTimeout;
sandbox.document.createElement = (tag) => {
  return { tagName: tag, href: '', download: '', click() { capturedDownloads.push(this.download); } };
};
sandbox.document.body = { appendChild() {}, removeChild() {} };
sandbox.URL = {
  createObjectURL: (blob) => { capturedCsvBlobs.push(blob); return 'blob:mock'; },
  revokeObjectURL: () => {}
};

mod.exportDataCsv('national');
mod.exportDataCsv('sanya');
assert.equal(capturedDownloads.length, 2, 'Should trigger 2 CSV downloads');
assert.ok(capturedDownloads[0].startsWith('finhub-china-national-realestate-'), 'National CSV filename valid');
assert.ok(capturedDownloads[1].startsWith('finhub-china-sanya-realestate-'), 'Extra city (Sanya) CSV filename valid');
const natCsvText = await capturedCsvBlobs[0].text();
assert.ok(natCsvText.includes('全国房企商品房销售 Top 10') && natCsvText.includes('保利发展') && natCsvText.includes('3180.6'), 'National CSV must reflect live-updated developer sales');
assert.ok(natCsvText.includes('全国 32 重点城市 2026 YTD 单盘销售状元巡礼') && natCsvText.includes('珠海') && natCsvText.includes('三亚'), 'National CSV must include all 32 cities including Zhuhai & Sanya');
const sanyaCsvText = await capturedCsvBlobs[1].text();
assert.ok(sanyaCsvText.includes('三亚 2026 YTD 热销项目 Top 10') && sanyaCsvText.includes('华润·海棠悦府') && sanyaCsvText.includes('三亚 2026 YTD 房企销售 Top 10'), 'Sanya CSV missing city dual Top 10');

// Test Poster Hub composite block #15
const hubCv = createMockCanvas();
const hubH = mod.drawHubBlock(hubCv.getContext('2d'), themes[0], '05', 36, 1028, 120, '#ccc', '#eee', true, () => 28);
assert.equal(hubH, 296, 'Hub block height should be 296');
assert.ok(hubCv._texts.join(' ').includes('全球20国10年实际均值'), 'Hub block must render real-estate KPIs');
assert.ok(hubCv._texts.join(' ').includes('全国26YTD销售/投资'), 'Hub block must render national sales/investment KPI');
assert.ok(!hubCv._texts.join(' ').includes('NaN'), 'Hub block text must not contain NaN');

console.log(`PASS verify_realestate_api.mjs (20 countries, ${globalData.cities.length} global cities, US deep dive + 8 US metros + 30Y CN-US stage comparison, 11 CN cities + YRD [2016 base 11 periods], Japan 30Y control group, ${totalSubDistricts} sub-districts, ${totalProjects} projects, ${totalCityDevs} city devs, live API + KV cache + ${viewMatrix.length} frontend views + ${posterTopics.length * posterFormats.length} QA-verified poster canvases + hub block verified)`);
