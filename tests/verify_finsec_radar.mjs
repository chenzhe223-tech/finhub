import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  computeRadarMetrics,
  evaluateCandidate,
  handleFinSecRadarRequest
} from '../finsec-radar-api.js';

const dataPath = path.resolve('public/data/finsec-radar.json');
const radarData = JSON.parse(fs.readFileSync(dataPath, 'utf8'));

console.log('--- Suite 1: FinSec Radar Dataset Integrity ---');
assert.equal(radarData.triggerCase.date, '2026-12-25');
assert.equal(radarData.kpis.length, 4, 'Expected 4 KPIs');
assert.equal(radarData.supplyChainLayers.length, 3, 'Expected 3 A-share supply chain layers');
const totalStocks = radarData.supplyChainLayers.reduce((n, l) => n + l.stocks.length, 0);
assert.equal(totalStocks, 12, 'Expected 12 representative A-share stocks');
assert.equal(radarData.cnEtfs.length, 4, 'Expected 4 A-share core ETFs');
assert.equal(radarData.globalBellwethers.length, 8, 'Expected 8 global cybersecurity ETFs/leaders');
assert.ok(radarData.policyTimeline.length >= 5, 'Expected >=5 policy milestones');
assert.equal(radarData.screeningRules.length, 4, 'Expected 4 anti-trap screening rules');
assert.equal(radarData.allocationPlaybook.length, 3, 'Expected 3 allocation buckets');
console.log('PASS: Dataset integrity verified');

console.log('--- Suite 2: Cross-Market Metrics & Spike Guard ---');
const coolMetrics = computeRadarMetrics({
  layers: [{ stocks: [{ pct: -0.4, turnover: 1.4, amp: 1.8 }, { pct: -0.2, turnover: 1.6, amp: 2.0 }] }],
  cnEtfs: [{ pct: -0.1 }, { pct: 0.1 }],
  globalBellwethers: [
    { type: 'ETF', pct: 1.4 },
    { type: 'ETF', pct: 1.1 },
    { type: 'Stock', pct: 1.8 }
  ],
  csi300Quote: { pct: 0.1 },
  ixicQuote: { pct: 0.4 }
});
assert.equal(coolMetrics.cnPulseZone.code, 'COOL_ACCUMULATE', `Expected COOL_ACCUMULATE, got ${coolMetrics.cnPulseZone.code} (${coolMetrics.cnPulseTemp})`);
assert.equal(coolMetrics.resonance.code, 'GLOBAL_LEAD', `Expected GLOBAL_LEAD, got ${coolMetrics.resonance.code}`);

const spikeMetrics = computeRadarMetrics({
  layers: [{ stocks: [{ pct: 6.5, turnover: 8.2, amp: 7.4 }, { pct: 5.8, turnover: 7.5, amp: 6.8 }] }],
  cnEtfs: [{ pct: 4.5 }, { pct: 4.2 }],
  globalBellwethers: [
    { type: 'ETF', pct: 0.1 },
    { type: 'ETF', pct: -0.2 },
    { type: 'Stock', pct: 0.2 }
  ],
  csi300Quote: { pct: 0.2 },
  ixicQuote: { pct: 0.3 }
});
assert.equal(spikeMetrics.cnPulseZone.code, 'SPIKE_WARN', `Expected SPIKE_WARN, got ${spikeMetrics.cnPulseZone.code} (${spikeMetrics.cnPulseTemp})`);
assert.equal(spikeMetrics.resonance.code, 'CN_OVERHEAT', `Expected CN_OVERHEAT, got ${spikeMetrics.resonance.code}`);
console.log(`PASS: Cool=${coolMetrics.cnPulseTemp}(${coolMetrics.resonance.code}), Spike=${spikeMetrics.cnPulseTemp}(${spikeMetrics.resonance.code})`);

console.log('--- Suite 3: 4-Filter Anti-Trap Screener ---');
const passRes = evaluateCandidate({
  name: '三未信安 (688489)',
  finRevPct: 45,
  hasHardwareOrSubMoat: true,
  contractLiabilityUp: true,
  hasBankPilot: true,
  recent3dGainPct: 2.0,
  turnoverPct: 2.3
});
assert.equal(passRes.score, 100);
assert.equal(passRes.verdict.level, 'safe');

const chaseRes = evaluateCandidate({
  name: '脉冲热股',
  finRevPct: 50,
  hasHardwareOrSubMoat: true,
  contractLiabilityUp: true,
  hasBankPilot: true,
  recent3dGainPct: 18.5,
  turnoverPct: 16.0
});
assert.equal(chaseRes.isChasing, true);
assert.equal(chaseRes.verdict.level, 'danger');

const trapRes = evaluateCandidate({
  name: '伪概念外包股',
  finRevPct: 8,
  hasHardwareOrSubMoat: false,
  contractLiabilityUp: false,
  hasBankPilot: false,
  recent3dGainPct: 3.0,
  turnoverPct: 4.0
});
assert.ok(trapRes.score < 50, `Expected trap score < 50, got ${trapRes.score}`);
assert.equal(trapRes.verdict.level, 'danger');
console.log(`PASS: Screener pass=${passRes.score}, chase=${chaseRes.score}(breaker), trap=${trapRes.score}`);

console.log('--- Suite 4: API Handler & Offline Fallback ---');
const mockEnv = {
  ASSETS: {
    async fetch(req) {
      const reqUrl = new URL(req.url);
      if (reqUrl.pathname === '/data/finsec-radar.json') {
        return new Response(JSON.stringify(radarData), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      }
      return new Response('Not found', { status: 404 });
    }
  }
};

const getUrl = new URL('https://finhub.local/api/finsec-radar');
const getResp = await handleFinSecRadarRequest(new Request(getUrl.toString()), mockEnv, getUrl);
assert.equal(getResp.status, 200);
const getJson = await getResp.json();
assert.equal(getJson.ok, true);
assert.equal(getJson.supplyChainLayers.length, 3);
assert.equal(getJson.cnEtfs.length, 4);
assert.equal(getJson.globalBellwethers.length, 8);
assert.ok(getJson.metrics && typeof getJson.metrics.cnPulseTemp === 'number');

const evalUrl = new URL('https://finhub.local/api/finsec-radar/evaluate');
const evalResp = await handleFinSecRadarRequest(
  new Request(evalUrl.toString(), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: '电科网安',
      finRevPct: 55,
      hasHardwareOrSubMoat: true,
      contractLiabilityUp: true,
      hasBankPilot: true,
      recent3dGainPct: 1.5,
      turnoverPct: 1.8
    })
  }),
  mockEnv,
  evalUrl
);
assert.equal(evalResp.status, 200);
const evalJson = await evalResp.json();
assert.equal(evalJson.ok, true);
assert.equal(evalJson.result.score, 100);

const unrelated = await handleFinSecRadarRequest(
  new Request('https://finhub.local/api/other'),
  mockEnv,
  new URL('https://finhub.local/api/other')
);
assert.equal(unrelated, null);
console.log('PASS: Worker API handler & fallback verified');

console.log('--- Suite 5: Worker & Frontend Mount Wiring ---');
const workerSrc = fs.readFileSync(path.resolve('worker.js'), 'utf8');
assert.ok(workerSrc.includes("import { handleFinSecRadarRequest } from './finsec-radar-api.js'"), 'worker.js missing import');
assert.ok(workerSrc.includes('handleFinSecRadarRequest(request, env, url)'), 'worker.js missing route call');

const htmlSrc = fs.readFileSync(path.resolve('public/index.html'), 'utf8');
assert.ok(htmlSrc.includes('/finhub-finsec-radar.css'), 'index.html missing CSS link');
assert.ok(htmlSrc.includes('/finhub-finsec-radar.js'), 'index.html missing JS script');
assert.ok(htmlSrc.includes('id="sec-finsec-radar"'), 'index.html missing section container');
assert.ok(htmlSrc.includes('id="finsec-radar-root"'), 'index.html missing mount root');
assert.ok(htmlSrc.includes('window.FinHubFinSecRadar.render()'), 'index.html missing render hook');
assert.ok(htmlSrc.includes('window.FinHubFinSecRadar.init()'), 'index.html missing init hook');
console.log('PASS: Worker & index.html mount integrity verified');

console.log('--- Suite 6: Poster Studio & Brand Compliance ---');
const posterSrc = fs.readFileSync(path.resolve('public/finhub-finsec-poster.js'), 'utf8');
const radarClientSrc = fs.readFileSync(path.resolve('public/finhub-finsec-radar.js'), 'utf8');
assert.ok(htmlSrc.includes('/finhub-finsec-poster.js'), 'index.html missing poster script');
assert.ok(htmlSrc.includes("FinHubFinSecPoster.open('social_34')"), 'index.html missing poster open button');
assert.ok(htmlSrc.includes('FinHubFinSecPoster.openMotion()'), 'index.html missing motion poster button');
assert.ok(radarClientSrc.includes('getData()'), 'finhub-finsec-radar.js missing getData() bridge');
assert.ok(posterSrc.includes("'/assets/davylab-mp-qr.png'"), 'poster missing official QR path');
assert.ok(fs.existsSync(path.resolve('public/assets/davylab-mp-qr.png')), 'official QR file missing in public/assets/');
assert.ok(posterSrc.includes('收藏') && posterSrc.includes('转发') && posterSrc.includes('关注 DAVYLAB 公众号') && posterSrc.includes('By DAVYLAB'), 'poster missing 5-item compliance footer');
assert.ok(posterSrc.includes('风险提示：市场有风险，投资需谨慎') && posterSrc.includes('不构成任何具体证券买卖或投资建议'), 'poster missing mandatory investment risk disclaimer');
assert.ok(!posterSrc.includes('AI生图') && !posterSrc.includes('AI示意图'), 'poster should not contain unnecessary AI generation labels');

const titleMatches = [...posterSrc.matchAll(/zh:\s*'([^']+)'/g)].slice(0, 3);
assert.equal(titleMatches.length, 3, 'Expected 3 headline presets');
for (const [, title] of titleMatches) {
  const len = Array.from(title).length;
  assert.ok(len <= 20, `Cover title exceeds 20 chars: "${title}" (${len})`);
}
console.log(`PASS: Poster studio, QR asset & 3 cover headlines (<=20 chars) verified`);
console.log('ALL FINSEC RADAR CHECKS PASSED!');
