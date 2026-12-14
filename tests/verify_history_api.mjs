import assert from 'node:assert/strict';
import {
  archiveDailySnapshot,
  ensureTodayArchived,
  handleHistoryRequest
} from '../history-api.js';

function createMockKV() {
  const store = new Map();
  return {
    _store: store,
    async get(key, opts) {
      if (!store.has(key)) return null;
      const val = store.get(key);
      if (opts && opts.type === 'json') return JSON.parse(val);
      return val;
    },
    async put(key, val) {
      store.set(key, String(val));
    },
    async delete(key) {
      store.delete(key);
    }
  };
}

const env = {
  MARKET_KV: createMockKV(),
  ADMIN_API_SECRET: 'test-hist-admin-secret'
};

async function req(path, { method = 'GET', headers = {}, body = null } = {}) {
  const url = new URL(`https://finhub.test${path}`);
  const init = { method, headers: { ...headers } };
  if (body !== null) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
    if (!init.headers['Content-Type']) init.headers['Content-Type'] = 'application/json';
  }
  const request = new Request(url.toString(), init);
  const res = await handleHistoryRequest(request, env, url);
  const json = res.status === 204 ? null : await res.json();
  return { status: res.status, json };
}

const sampleMarketDay1 = {
  updatedAt: '2026-12-13 15:05 (GMT+8)',
  assets: {
    gold: { price: 2640.0, prevClose: 2620.0 },
    sh: { price: 3300.0, prevClose: 3290.0 },
    spx: { price: 6000.0, prevClose: 5980.0 },
    nvda: { price: 140.0, prevClose: 136.0 },
    tsla: { price: 380.0, prevClose: 390.0 }
  },
  fx: {
    USDCNY: { rate: 7.2400, prevClose: 7.2350 }
  }
};

const sampleValuationDay1 = {
  ok: true,
  updatedAt: '2026-12-13 15:05 (GMT+8)',
  benchmarks: { cn10y: 1.85, us10y: 4.20, spreadBps: 235, avgCnTemp: 38.5, avgUsTemp: 76.2 },
  valuations: [{ id: 'hs300', temp: 36 }]
};

const sampleMagazinesDay1 = {
  ok: true,
  updatedAt: '2026-12-13 15:05 (GMT+8)',
  items: [
    { title: 'Fed signals steady rate path', source: 'FT', category: 'Macro' },
    { title: 'AI capex climbs to record high', source: 'Bloomberg', category: 'Tech' }
  ]
};

const sampleMarketDay2 = {
  updatedAt: '2026-12-14 15:05 (GMT+8)',
  assets: {
    gold: { price: 2692.8, prevClose: 2640.0 },
    sh: { price: 3333.0, prevClose: 3300.0 },
    spx: { price: 6060.0, prevClose: 6000.0 },
    nvda: { price: 147.0, prevClose: 140.0 },
    tsla: { price: 361.0, prevClose: 380.0 }
  },
  fx: {
    USDCNY: { rate: 7.2545, prevClose: 7.2400 }
  }
};

const sampleValuationDay2 = {
  ok: true,
  updatedAt: '2026-12-14 15:05 (GMT+8)',
  benchmarks: { cn10y: 1.80, us10y: 4.25, spreadBps: 245, avgCnTemp: 40.0, avgUsTemp: 78.0 },
  valuations: [{ id: 'hs300', temp: 38 }]
};

const sampleMagazinesDay2 = {
  ok: true,
  updatedAt: '2026-12-14 15:05 (GMT+8)',
  items: [
    { title: 'Fed signals steady rate path', source: 'FT', category: 'Macro' },
    { title: 'China stimulus lifts semiconductor supply chain', source: 'Reuters', category: 'Markets' }
  ]
};

async function run() {
  // Pre-seed legacy cn_daily_flow_dates for backward compatibility check
  await env.MARKET_KV.put('cn_daily_flow_dates', JSON.stringify(['2026-12-12', '2026-12-13']));
  await env.MARKET_KV.put('cn_daily_flow:2026-12-12', JSON.stringify({
    tradeDate: '2026-12-12',
    updatedAt: '2026-12-12 15:00 (GMT+8)',
    sh: { inTop10: [{ code: '600519', name: '贵州茅台' }] }
  }));

  // 1. Archive day 1
  const r1 = await archiveDailySnapshot(env, {
    dateStr: '2026-12-13',
    market: sampleMarketDay1,
    valuation: sampleValuationDay1,
    magazines: sampleMagazinesDay1
  });
  assert.equal(r1.ok, true);
  assert.equal(r1.date, '2026-12-13');
  assert.ok(r1.modules.includes('market'));
  assert.ok(r1.modules.includes('valuation'));
  assert.ok(r1.modules.includes('magazines'));
  assert.ok(r1.modules.includes('digest'));

  // 2. Partial update on day 1 must NOT erase existing valuation/magazines
  const r1Partial = await archiveDailySnapshot(env, {
    dateStr: '2026-12-13',
    market: sampleMarketDay1,
    valuation: null,
    magazines: null
  });
  assert.equal(r1Partial.ok, true);
  assert.ok(r1Partial.modules.includes('valuation'));
  assert.ok(r1Partial.modules.includes('magazines'));

  // 3. Archive day 2 & seed live KV for live compare test
  await env.MARKET_KV.put('latest_snapshot', JSON.stringify(sampleMarketDay2));
  await env.MARKET_KV.put('latest_valuation_yields_v1', JSON.stringify(sampleValuationDay2));
  await env.MARKET_KV.put('latest_magazines_v2', JSON.stringify(sampleMagazinesDay2));

  const r2 = await archiveDailySnapshot(env, {
    dateStr: '2026-12-14',
    market: sampleMarketDay2,
    valuation: sampleValuationDay2,
    magazines: sampleMagazinesDay2
  });
  assert.equal(r2.ok, true);
  assert.equal(r2.summary.topGainer.id, 'nvda');
  assert.equal(r2.summary.topLoser.id, 'tsla');

  // 4. GET /api/history/dates merges hist:index:v1 + legacy cn_daily_flow_dates
  const datesRes = await req('/api/history/dates');
  assert.equal(datesRes.status, 200);
  assert.equal(datesRes.json.ok, true);
  const dateList = datesRes.json.dates.map((d) => d.date);
  assert.deepEqual(dateList, ['2026-12-14', '2026-12-13', '2026-12-12']);
  const legacyEntry = datesRes.json.dates.find((d) => d.date === '2026-12-12');
  assert.deepEqual(legacyEntry.modules, ['cnFlow']);

  // 5. GET /api/history/snapshot
  const snapRes = await req('/api/history/snapshot?date=2026-12-13');
  assert.equal(snapRes.status, 200);
  assert.equal(snapRes.json.ok, true);
  assert.equal(snapRes.json.market.assets.gold.price, 2640);
  assert.equal(snapRes.json.digest.headlines.length, 2);

  // Module filter
  const filteredSnap = await req('/api/history/snapshot?date=2026-12-13&modules=market');
  assert.equal(filteredSnap.status, 200);
  assert.ok(filteredSnap.json.market);
  assert.equal(filteredSnap.json.valuation, null);

  // Missing date -> 404 with availableDates
  const missingSnap = await req('/api/history/snapshot?date=2026-01-01');
  assert.equal(missingSnap.status, 404);
  assert.equal(missingSnap.json.notFound, true);
  assert.ok(missingSnap.json.availableDates.includes('2026-12-13'));

  // Invalid date -> 400
  const badDate = await req('/api/history/snapshot?date=2026-99-99');
  assert.equal(badDate.status, 400);

  // 6. GET /api/history/compare (historical vs historical & historical vs live)
  const cmpRes = await req('/api/history/compare?from=2026-12-13&to=2026-12-14');
  assert.equal(cmpRes.status, 200);
  assert.equal(cmpRes.json.ok, true);
  assert.equal(cmpRes.json.assets.gold.deltaPct, 2);
  assert.equal(cmpRes.json.assets.nvda.deltaPct, 5);
  assert.equal(cmpRes.json.assets.tsla.deltaPct, -5);
  assert.equal(cmpRes.json.highlights.topRisers[0].id, 'nvda');
  assert.equal(cmpRes.json.highlights.topFallers[0].id, 'tsla');
  assert.equal(cmpRes.json.valuation.cn10yDeltaBps, -5);
  assert.equal(cmpRes.json.valuation.us10yDeltaBps, 5);
  assert.equal(cmpRes.json.highlights.newHeadlineCount, 1);

  const cmpLive = await req('/api/history/compare?from=2026-12-13&to=live');
  assert.equal(cmpLive.status, 200);
  assert.equal(cmpLive.json.to.isLive, true);
  assert.equal(cmpLive.json.assets.sh.deltaPct, 1);

  // 7. POST /api/history/capture security & debounce
  const unauthCustom = await req('/api/history/capture', {
    method: 'POST',
    body: { date: '2026-12-10', market: sampleMarketDay1 }
  });
  assert.equal(unauthCustom.status, 403);

  const authCustom = await req('/api/history/capture', {
    method: 'POST',
    headers: { 'X-Admin-Secret': 'test-hist-admin-secret' },
    body: { date: '2026-12-10', market: sampleMarketDay1 }
  });
  assert.equal(authCustom.status, 200);
  assert.equal(authCustom.json.date, '2026-12-10');

  // Public capture (today) + debounce check
  const pubCap1 = await req('/api/history/capture', { method: 'POST', body: {} });
  assert.equal(pubCap1.status, 200);
  assert.equal(pubCap1.json.ok, true);

  const pubCap2 = await req('/api/history/capture', { method: 'POST', body: {} });
  assert.equal(pubCap2.status, 200);
  assert.equal(pubCap2.json.debounced, true);

  // 8. ensureTodayArchived runs cleanly without error
  await ensureTodayArchived(env, { market: sampleMarketDay2 });

  console.log('ALL HISTORY API TESTS PASSED (8 suites verified)');
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
