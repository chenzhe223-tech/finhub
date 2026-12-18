import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeChinaCityHealth,
  computeAllChinaHealth,
  buildTwinCityComparison,
  handleGlobalCitiesRequest
} from '../global-cities-api.js';

const dataDir = path.resolve('public/data');
const globalData = JSON.parse(fs.readFileSync(path.join(dataDir, 'global-cities.json'), 'utf8'));
const cnMacro = JSON.parse(fs.readFileSync(path.join(dataDir, 'china-macro.json'), 'utf8'));
const reChina = JSON.parse(fs.readFileSync(path.join(dataDir, 'realestate-china.json'), 'utf8'));

console.log('--- Suite 1: 50 Global Cities Dataset Integrity (2016-2026E) ---');
assert.equal(globalData.meta.baseYear, 2016);
assert.equal(globalData.meta.currentYear, 2026);
assert.deepEqual(globalData.years, [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]);
assert.equal(globalData.cities.length, 50, 'Must have exactly 50 global cities');

const ids = new Set();
for (const c of globalData.cities) {
  assert.ok(!ids.has(c.id), `Duplicate city id: ${c.id}`);
  ids.add(c.id);
  assert.equal(c.gdpUsd.length, 11, `${c.id} gdpUsd length must be 11`);
  assert.equal(c.gdpGrowth.length, 11, `${c.id} gdpGrowth length must be 11`);
  assert.equal(c.popWan.length, 11, `${c.id} popWan length must be 11`);
  assert.equal(c.pcUsd.length, 11, `${c.id} pcUsd length must be 11`);
  const sum16 = +(c.industry2016.primary + c.industry2016.secondary + c.industry2016.tertiary).toFixed(1);
  const sum26 = +(c.industry2026.primary + c.industry2026.secondary + c.industry2026.tertiary).toFixed(1);
  assert.ok(Math.abs(sum16 - 100) <= 0.2, `${c.id} industry2016 sum ${sum16} != 100`);
  assert.ok(Math.abs(sum26 - 100) <= 0.2, `${c.id} industry2026 sum ${sum26} != 100`);
  assert.ok(c.dossier.strengths.length >= 2 && c.dossier.risks.length >= 2 && c.dossier.citizenTips.length >= 1, `${c.id} dossier incomplete`);
  assert.ok(c.forecast.momentumScore >= 20 && c.forecast.momentumScore <= 100, `${c.id} momentumScore out of range`);
}

// Required emerging Asian cities explicitly requested by user
for (const reqId of ['ho_chi_minh', 'hanoi', 'jakarta', 'singapore', 'bengaluru', 'tokyo', 'new_york', 'london', 'munich', 'dubai']) {
  assert.ok(ids.has(reqId), `Missing required benchmark city: ${reqId}`);
}
assert.ok(globalData.meta.developedCount >= 25 && globalData.meta.emergingCount >= 20, 'Balanced developed vs emerging sample');
console.log(`PASS: 50 cities verified (Developed=${globalData.meta.developedCount}, Emerging=${globalData.meta.emergingCount})`);

console.log('--- Suite 2: China 36-City Health Scoring Model ---');
const healthList = computeAllChinaHealth(cnMacro.cities, reChina.cities);
assert.equal(healthList.length, cnMacro.cities.length, 'Health score computed for all 36 Chinese cities');
for (const h of healthList) {
  assert.ok(h.totalScore >= 30 && h.totalScore <= 100, `${h.id} score out of range: ${h.totalScore}`);
  assert.ok(['A+', 'A', 'B+', 'B', 'C+'].includes(h.grade), `${h.id} invalid grade`);
  assert.equal(Object.keys(h.dimensions).length, 6, `${h.id} must have 6 dimensions`);
}
assert.equal(healthList[0].rank, 1);
assert.ok(healthList[0].totalScore >= healthList[healthList.length - 1].totalScore);
const szhHealth = healthList.find(h => h.id === 'suzhou');
const shHealth = healthList.find(h => h.id === 'shanghai');
assert.ok(szhHealth.estPriceToIncome >= 8 && szhHealth.estPriceToIncome <= 14.5, `Suzhou PTI must reflect real price5y (got ${szhHealth.estPriceToIncome})`);
assert.ok(shHealth.estPriceToIncome >= 20, `Shanghai PTI must reflect Tier-1 price5y (got ${shHealth.estPriceToIncome})`);
console.log(`PASS: Top 3 China Health -> ${healthList.slice(0, 3).map(x => `${x.zh}(${x.totalScore}/${x.grade})`).join(', ')} | Suzhou PTI=${szhHealth.estPriceToIncome}x, Shanghai PTI=${shHealth.estPriceToIncome}x`);

console.log('--- Suite 3: Twin-City Benchmark Comparison (Preset + Dynamic Contextual) ---');
const sz = cnMacro.cities.find(c => c.id === 'shenzhen');
const suzhou = cnMacro.cities.find(c => c.id === 'suzhou');
const sf = globalData.cities.find(c => c.id === 'san_francisco');
const hcm = globalData.cities.find(c => c.id === 'ho_chi_minh');
const seoul = globalData.cities.find(c => c.id === 'seoul');
const szHealth = healthList.find(h => h.id === 'shenzhen');

const presetCmp = buildTwinCityComparison(sz, sf, szHealth, globalData.twinBenchmarks);
assert.equal(presetCmp.isPreset, true);
assert.ok(presetCmp.opportunities.length >= 3);
assert.ok(presetCmp.ordinaryPerson.career && presetCmp.ordinaryPerson.avoid);

const dynCmp = buildTwinCityComparison(sz, hcm, szHealth, globalData.twinBenchmarks);
assert.equal(dynCmp.isPreset, false);
assert.ok(dynCmp.industryCompare.includes('深圳') && dynCmp.industryCompare.includes('胡志明市'));
assert.ok(dynCmp.ordinaryPerson.career && dynCmp.ordinaryPerson.asset);

const szSeoul = buildTwinCityComparison(suzhou, seoul, szhHealth, globalData.twinBenchmarks);
assert.equal(szSeoul.isPreset, false);
assert.ok(!szSeoul.opportunities.join(' ').includes('居住成本平衡'), 'High-PTI Seoul (22.4x) must NOT say 居住成本平衡');
assert.ok(szSeoul.opportunities.join(' ').includes('4.9%') || szSeoul.opportunities.join(' ').includes('老龄化'), 'Seoul dynamic diagnosis must cite R&D or aging');
console.log('PASS: Preset & contextual dynamic twin-city comparisons verified');

console.log('--- Suite 4: /api/global-cities Worker Handler ---');
const mockEnv = {
  ASSETS: {
    async fetch(req) {
      const p = new URL(req.url).pathname.replace(/^\/+/, '');
      const full = path.resolve('public', p);
      const body = fs.readFileSync(full, 'utf8');
      return new Response(body, { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
  }
};

const req1 = new Request('https://finhub.local/api/global-cities?region=sea_sa&economyType=emerging');
const res1 = await handleGlobalCitiesRequest(req1, mockEnv, new URL(req1.url));
assert.equal(res1.status, 200);
const body1 = await res1.json();
assert.equal(body1.filteredCount, 11, 'SE & South Asia emerging filter must return 11 cities');

const req2 = new Request('https://finhub.local/api/global-cities?cityId=ho_chi_minh&compareCn=suzhou&compareGlobal=munich');
const res2 = await handleGlobalCitiesRequest(req2, mockEnv, new URL(req2.url));
assert.equal(res2.status, 200);
const body2 = await res2.json();
assert.equal(body2.selectedCity.id, 'ho_chi_minh');
assert.equal(body2.chinaHealth.length, cnMacro.cities.length);
assert.equal(body2.comparison.isPreset, true);
assert.equal(body2.comparison.cn.id, 'suzhou');
assert.equal(body2.comparison.global.id, 'munich');

console.log('ALL GLOBAL CITIES API TESTS PASSED!');
