import assert from 'node:assert/strict';
import { aggregateMonthlyToQuarterly, handleTradeQuarterlyRequest, refreshTradeQuarterlyData } from '../trade-api.js';

let passed = 0;
function test(name, fn) {
  return Promise.resolve().then(fn).then(() => {
    passed++;
    console.log(`PASS: ${name}`);
  });
}

async function run() {
  // 1. Partial quarter same-month YoY matching (prevents false -33% drop when Q4 only has Oct+Nov)
  await test('partial Q4 compares strictly against prior-year same months (Oct+Nov)', () => {
    const rows = [
      // 2025 full year: 100 exp, 80 imp every month
      ...Array.from({ length: 12 }, (_, i) => ({
        month: `2025-${String(i + 1).padStart(2, '0')}`,
        expB: 100, impB: 80, balB: 20
      })),
      // 2026 Jan-Nov: +10% every month (110 exp, 88 imp)
      ...Array.from({ length: 11 }, (_, i) => ({
        month: `2026-${String(i + 1).padStart(2, '0')}`,
        expB: 110, impB: 88, balB: 22
      }))
    ];
    const agg = aggregateMonthlyToQuarterly(rows, 2026);
    assert.equal(agg.year, 2026);
    assert.equal(agg.quarters.length, 4);
    assert.equal(agg.quarters[0].available, true);
    assert.equal(agg.quarters[0].isPartial, false);
    assert.equal(agg.quarters[0].expB, 330);
    assert.equal(agg.quarters[0].expYoyPct, 10);

    const q4 = agg.quarters[3];
    assert.equal(q4.available, true);
    assert.equal(q4.isPartial, true);
    assert.equal(q4.monthsCount, 2);
    assert.equal(q4.latestMonth, '2026-11');
    assert.equal(q4.expB, 220);
    assert.equal(q4.expYoyPct, 10); // 220 vs 200 (Oct+Nov 2025), NOT 220 vs 300!
    assert.equal(q4.totYoyPct, 10);

    assert.equal(agg.ytd.monthsCount, 11);
    assert.equal(agg.ytd.throughMonth, '2026-11');
    assert.equal(agg.ytd.expB, 1210);
    assert.equal(agg.ytd.expYoyPct, 10);
    assert.equal(agg.latestMonth.month, '2026-11');
    assert.equal(agg.latestMonth.expYoyPct, 10);
    assert.equal(agg.recent8Quarters.length, 8);
    assert.equal(agg.recent8Quarters[0].label, '2025 Q1');
    assert.equal(agg.recent8Quarters[7].label, '2026 Q4');
  });

  // 2. Missing Q4 when latest data is Sep
  await test('Q4 is marked available=false when latest month is September', () => {
    const rows = Array.from({ length: 9 }, (_, i) => ({
      month: `2026-${String(i + 1).padStart(2, '0')}`,
      expB: 50, impB: 60, balB: -10
    }));
    const agg = aggregateMonthlyToQuarterly(rows, 2026);
    assert.equal(agg.quarters[2].available, true);
    assert.equal(agg.quarters[2].isPartial, false);
    assert.equal(agg.quarters[3].available, false);
    assert.equal(agg.quarters[3].monthsCount, 0);
    assert.equal(agg.latestQuarter.label, '2026 Q3');
  });

  // 3. China Customs official YTD accumulate override
  await test('preferOfficialAccumulate uses official cumulative China Customs YTD', () => {
    const rows = [
      { month: '2026-10', expB: 412.3, impB: 307.1, balB: 105.2 },
      { month: '2026-11', expB: 429.7, impB: 312.2, balB: 117.5, accExpB: 4212.2, accImpB: 3052.7, accExpYoyPct: 23.4, accImpYoyPct: 30.2 }
    ];
    const agg = aggregateMonthlyToQuarterly(rows, 2026, { preferOfficialAccumulate: true });
    assert.equal(agg.ytd.expB, 4212.2);
    assert.equal(agg.ytd.impB, 3052.7);
    assert.equal(agg.ytd.balB, 1159.5);
    assert.equal(agg.ytd.expYoyPct, 23.4);
    assert.equal(agg.ytd.impYoyPct, 30.2);
  });

  // 4. Route handler KV cache hit + non-matching path returns null
  await test('handleTradeQuarterlyRequest returns null for unrelated paths and serves fresh KV cache', async () => {
    const fakeKv = {
      store: new Map(),
      async get(k) { return this.store.get(k) || null; },
      async put(k, v) { this.store.set(k, JSON.parse(v)); }
    };
    const other = await handleTradeQuarterlyRequest(new Request('https://x.test/api/market'), { MARKET_KV: fakeKv }, new URL('https://x.test/api/market'));
    assert.equal(other, null);

    fakeKv.store.set('latest_trade_quarterly_v1', {
      ok: true, year: 2026, fetchedAtMs: Date.now(), economies: [{ code: 'CN' }]
    });
    const cachedResp = await handleTradeQuarterlyRequest(new Request('https://x.test/api/trade-quarterly'), { MARKET_KV: fakeKv }, new URL('https://x.test/api/trade-quarterly'));
    assert.equal(cachedResp.status, 200);
    const body = await cachedResp.json();
    assert.equal(body.ok, true);
    assert.equal(body.year, 2026);
    assert.equal(body.economies[0].code, 'CN');
  });

  // 5. Optional live integration check
  if (process.argv.includes('--live')) {
    await test('live refreshTradeQuarterlyData returns 11 economies with >=7 live official feeds', async () => {
      const payload = await refreshTradeQuarterlyData({});
      assert.equal(payload.ok, true);
      assert.equal(payload.economies.length, 11);
      assert.ok(payload.liveEconomiesCount >= 7, `expected >=7 live economies, got ${payload.liveEconomiesCount}`);
      const codes = payload.economies.map(e => e.code);
      for (const req of ['CN', 'US', 'EU', 'DE', 'JP', 'KR', 'UK', 'ASEAN', 'VN', 'MX', 'IN']) {
        assert.ok(codes.includes(req), `missing economy ${req}`);
      }
      const cn = payload.economies.find(e => e.code === 'CN');
      const us = payload.economies.find(e => e.code === 'US');
      const eu = payload.economies.find(e => e.code === 'EU');
      const vn = payload.economies.find(e => e.code === 'VN');
      const mx = payload.economies.find(e => e.code === 'MX');
      const ind = payload.economies.find(e => e.code === 'IN');
      console.log('LIVE SUMMARY:', {
        year: payload.year,
        liveCount: payload.liveEconomiesCount,
        latestObservedMonth: payload.latestObservedMonth,
        CN: { isLive: cn.isLive, lm: cn.latestMonth?.month, ytdExp: cn.ytd?.expB, q4: cn.quarters[3]?.monthsCount },
        US: { isLive: us.isLive, lm: us.latestMonth?.month, ytdExp: us.ytd?.expB, q4: us.quarters[3]?.monthsCount },
        EU: { isLive: eu.isLive, lm: eu.latestMonth?.month, ytdExp: eu.ytd?.expB, q3: eu.quarters[2]?.expB },
        MX: { isLive: mx.isLive, lm: mx.latestMonth?.month, ytdExp: mx.ytd?.expB },
        IN: { isLive: ind.isLive, lm: ind.latestMonth?.month, ytdExp: ind.ytd?.expB },
        VN: { isLive: vn.isLive, lm: vn.latestMonth?.month, ytdExp: vn.ytd?.expB },
        freight: { ppi: payload.freightPulse.deepSeaPpi.value, tsi: payload.freightPulse.freightTsi.value }
      });
    });
  }

  console.log(`ALL ${passed} TRADE QUARTERLY TESTS PASSED`);
}

run().catch(err => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
