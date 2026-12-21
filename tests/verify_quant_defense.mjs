import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeQuantTemperature,
  diagnoseStockQuantExposure,
  simulateGridDefense,
  handleQuantDefenseRequest
} from '../quant-defense-api.js';

const dataPath = path.resolve('public/data/quant-defense.json');
const qdData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

console.log('--- Suite 1: Quant-Defense Dataset Integrity ---');
assert.equal(qdData.meta.id, 'quant-defense');
assert.equal(qdData.kpiHighlights.length, 4, 'Expected 4 KPI highlights');
assert.ok(qdData.scaleTimeline.length >= 7, 'Expected >=7 timeline points');
assert.equal(qdData.globalComparison.length, 4, 'Expected 4 global comparison rows');
assert.equal(qdData.lhbStructure.length, 4, 'Expected 4 Dragon-Tiger capital rows');
assert.equal(qdData.strategies.length, 5, 'Expected 5 core quant strategies');
assert.equal(qdData.regulations.hftThresholds.length, 2, 'Expected 2 HFT redline metrics');
assert.equal(qdData.regulations.abnormalBehaviors.length, 4, 'Expected 4 abnormal behaviors');
assert.equal(qdData.microSignals.length, 6, 'Expected 6 quant microstructure signals');
assert.equal(qdData.defensePrinciples.length, 4, 'Expected 4 defense principles');
assert.equal(qdData.retailTools.length, 4, 'Expected 4 retail automation tool tiers');
assert.equal(qdData.retailChecklist.length, 3, 'Expected 3-phase retail survival checklist');
assert.equal(qdData.proInsights.length, 4, 'Expected 4 pro quant risk insights');
assert.ok(qdData.fallbackLiveSnapshot?.indices?.csi300, 'Fallback CSI 300 required');
console.log('PASS: Dataset integrity verified');

console.log('--- Suite 2: Quant Crowding Temperature Engine ---');
const calmTemp = computeQuantTemperature({
  indices: {
    sh: { pct: 0.2, amp: 0.6, amountYi: 4500 },
    sz: { pct: 0.3, amp: 0.8, amountYi: 5500 },
    csi300: { pct: 0.25, amp: 0.6, amountYi: 3200 },
    csi500: { pct: 0.2, amp: 0.7, amountYi: 1600 },
    csi1000: { pct: 0.2, amp: 0.8, amountYi: 1400 },
    gz2000: { pct: 0.3, amp: 0.9, amountYi: 1300 },
    dividend: { pct: 0.2, amp: 0.5, amountYi: 600 }
  }
});
assert.ok(calmTemp.temperature <= 50, `Expected calm temperature <=50, got ${calmTemp.temperature}`);

const stampedeTemp = computeQuantTemperature({
  indices: {
    sh: { pct: -0.4, amp: 1.8, amountYi: 9500 },
    sz: { pct: -2.2, amp: 3.4, amountYi: 13500 },
    csi300: { pct: 0.3, amp: 1.1, amountYi: 4200 },
    csi500: { pct: -1.8, amp: 3.1, amountYi: 3500 },
    csi1000: { pct: -3.2, amp: 4.3, amountYi: 5800 },
    gz2000: { pct: -4.1, amp: 5.2, amountYi: 6400 },
    dividend: { pct: 0.8, amp: 0.9, amountYi: 900 }
  }
});
assert.equal(stampedeTemp.regime, 'extreme_stampede', `Expected extreme_stampede, got ${stampedeTemp.regime} (${stampedeTemp.temperature})`);
assert.ok(stampedeTemp.metrics.smallLargeSpread < -3, 'Expected negative small/large spread');
console.log(`PASS: Calm temp=${calmTemp.temperature} (${calmTemp.regime}), Stampede temp=${stampedeTemp.temperature} (${stampedeTemp.regime})`);

console.log('--- Suite 3: Stock Quant-Exposure Scanner ---');
const blueChip = diagnoseStockQuantExposure({
  ticker: 'SH600519',
  name: '贵州茅台',
  marketCapYi: 19200,
  turnoverPct: 0.35,
  ampPct: 1.3,
  dayPct: 0.4,
  flags: []
});
assert.equal(blueChip.riskLevel, 'low', `Expected low risk for mega-cap blue chip, got ${blueChip.riskLevel}`);

const microTrap = diagnoseStockQuantExposure({
  ticker: 'SZ300999',
  name: '微盘题材样本',
  marketCapYi: 28,
  turnoverPct: 22.5,
  ampPct: 13.8,
  dayPct: 9.95,
  flags: ['same_sec_surge', 'continuous_board', 'fake_wall']
});
assert.equal(microTrap.riskLevel, 'extreme', `Expected extreme risk for micro-cap trap, got ${microTrap.riskLevel}`);
assert.ok(microTrap.exposureScore >= 85, `Expected high score >=85, got ${microTrap.exposureScore}`);
assert.ok(microTrap.pitfallAlerts.length >= 4, 'Expected detailed pitfall alerts');
console.log(`PASS: BlueChip=${blueChip.exposureScore}(${blueChip.riskLevel}), MicroTrap=${microTrap.exposureScore}(${microTrap.riskLevel})`);

console.log('--- Suite 4: Bounded ETF Grid Anti-Breakdown Simulator ---');
const healthyGrid = simulateGridDefense({
  totalPortfolio: 200000,
  capital: 50000,
  basePrice: 4.0,
  upperPrice: 4.6,
  lowerPrice: 3.4,
  gridCount: 10,
  stopLossPct: 5,
  commissionBps: 1.0,
  isEtf: true
});
assert.equal(healthyGrid.summary.safetyGrade, 'A', `Expected grade A, got ${healthyGrid.summary.safetyGrade}`);
assert.equal(healthyGrid.summary.allocationRatioPct, 25);
assert.equal(healthyGrid.levels.length, 11);
assert.ok(healthyGrid.summary.hardStopPrice < 3.4, 'Hard stop price must sit below lower bound');

const riskyGrid = simulateGridDefense({
  totalPortfolio: 100000,
  capital: 60000,
  basePrice: 10.0,
  upperPrice: 10.8,
  lowerPrice: 9.2,
  gridCount: 20,
  stopLossPct: 5,
  commissionBps: 3.0,
  isEtf: false
});
assert.ok(riskyGrid.summary.safetyGrade === 'C' || riskyGrid.summary.safetyGrade === 'B');
assert.ok(riskyGrid.warnings.length >= 3, 'Expected multiple warnings for risky single-stock tight grid');
console.log(`PASS: HealthyGrid=${healthyGrid.summary.safetyGrade} (net ${healthyGrid.summary.netProfitPerGridPct}%/grid), RiskyGrid=${riskyGrid.summary.safetyGrade} (${riskyGrid.warnings.length} warnings)`);

console.log('--- Suite 5: Worker /api/quant-defense Endpoints ---');
const mockEnv = {
  ASSETS: {
    async fetch(req) {
      const p = new URL(req.url).pathname.replace(/^\/+/, '');
      return new Response(fs.readFileSync(path.resolve('public', p), 'utf8'), {
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      });
    }
  }
};

const getReq = new Request('https://finhub.local/api/quant-defense?live=0');
const getRes = await handleQuantDefenseRequest(getReq, mockEnv, new URL(getReq.url));
assert.equal(getRes.status, 200);
const getJson = await getRes.json();
assert.equal(getJson.ok, true);
assert.ok(getJson.temperature.temperature >= 12 && getJson.temperature.temperature <= 98);

const diagReq = new Request('https://finhub.local/api/quant-defense/diagnose', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    ticker: 'TEST01',
    manualOnly: true,
    marketCapYi: 42,
    turnoverPct: 16,
    ampPct: 9.5,
    dayPct: 7.2,
    flags: ['tail_spike', 'no_fundamental']
  })
});
const diagRes = await handleQuantDefenseRequest(diagReq, mockEnv, new URL(diagReq.url));
assert.equal(diagRes.status, 200);
const diagJson = await diagRes.json();
assert.equal(diagJson.ok, true);
assert.equal(diagJson.diagnosis.riskLevel, 'extreme');

const gridReq = new Request('https://finhub.local/api/quant-defense/grid-sim', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ totalPortfolio: 200000, capital: 40000, basePrice: 1.0, upperPrice: 1.2, lowerPrice: 0.8, gridCount: 8, isEtf: true })
});
const gridRes = await handleQuantDefenseRequest(gridReq, mockEnv, new URL(gridReq.url));
assert.equal(gridRes.status, 200);
const gridJson = await gridRes.json();
assert.equal(gridJson.ok, true);
assert.equal(gridJson.simulation.summary.safetyGrade, 'A');

console.log('--- Suite 6: public/index.html & Poster Studio Integration Wiring ---');
const indexHtml = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
for (const marker of [
  '/finhub-quant-defense.css',
  '/finhub-quant-defense.js',
  'sec-quant-defense',
  'quant-defense-root',
  'openPosterStudio',
  'window.FinHubQuantDefense.render()',
  'window.FinHubQuantDefense.init()'
]) {
  assert.ok(indexHtml.includes(marker), `Missing integration marker in index.html: ${marker}`);
}
const frontJs = fs.readFileSync(path.resolve('public/finhub-quant-defense.js'), 'utf8');
for (const marker of [
  'STUDIO_BLOCKS',
  'AUDIENCE_PRESETS',
  'POSTER_THEMES',
  'openPosterStudio',
  'renderStudioModal',
  'launchDynamicExport',
  'DAVYLABMediaExporter'
]) {
  assert.ok(frontJs.includes(marker), `Missing Poster Studio marker in finhub-quant-defense.js: ${marker}`);
}
console.log('PASS: index.html & Poster Studio wiring verified');
console.log('ALL QUANT DEFENSE TESTS PASSED!');
