/**
 * FinHub Daily History Archive & Time-Machine API
 *
 * Stores daily snapshots in Cloudflare KV (MARKET_KV) using Beijing Time (GMT+8):
 *   - hist:index:v1                 -> array of daily index entries (newest first)
 *   - hist:market:YYYY-MM-DD        -> market snapshot (assets + fx)
 *   - hist:valuation:YYYY-MM-DD     -> valuation & yields snapshot
 *   - hist:magazines:YYYY-MM-DD     -> magazines/news snapshot
 *   - hist:digest:YYYY-MM-DD        -> aggregated daily digest (top movers, benchmarks, headlines)
 *   - cn_daily_flow:YYYY-MM-DD      -> existing CN daily flow archive (read-integrated)
 *
 * Endpoints:
 *   GET  /api/history/dates
 *   GET  /api/history/snapshot?date=YYYY-MM-DD[&modules=market,valuation,magazines,cnFlow,digest]
 *   GET  /api/history/compare?from=YYYY-MM-DD&to=YYYY-MM-DD|live
 *   POST /api/history/capture
 */

const INDEX_KEY = 'hist:index:v1';
const MARKET_PREFIX = 'hist:market:';
const VALUATION_PREFIX = 'hist:valuation:';
const MAGAZINES_PREFIX = 'hist:magazines:';
const DIGEST_PREFIX = 'hist:digest:';
const CN_FLOW_PREFIX = 'cn_daily_flow:';
const CN_FLOW_DATES_KEY = 'cn_daily_flow_dates';

const DEFAULT_RETENTION_DAYS = 180;
const RETENTION_TTL_SECONDS = DEFAULT_RETENTION_DAYS * 86400;
const CAPTURE_MIN_INTERVAL_MS = 2 * 60 * 1000; // 2 min debounce for public manual capture

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function corsHeaders(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Secret',
    ...extra
  };
}

function jsonResponse(body, status = 200, cacheControl = 'no-store') {
  return new Response(JSON.stringify(body), {
    status,
    headers: corsHeaders({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheControl
    })
  });
}

export function getBeijingParts(nowMs = Date.now()) {
  const bj = new Date(nowMs + 8 * 3600 * 1000);
  const y = bj.getUTCFullYear();
  const m = String(bj.getUTCMonth() + 1).padStart(2, '0');
  const d = String(bj.getUTCDate()).padStart(2, '0');
  const hh = bj.getUTCHours();
  const mm = String(bj.getUTCMinutes()).padStart(2, '0');
  const dow = bj.getUTCDay();
  let sessionTag = 'intraday';
  if (hh < 9) sessionTag = 'morning_open';
  else if (hh >= 15 && hh < 21) sessionTag = 'asia_close';
  else if (hh >= 21) sessionTag = 'night_session';
  return {
    dateStr: `${y}-${m}-${d}`,
    timeStr: `${String(hh).padStart(2, '0')}:${mm}`,
    fullStr: `${y}-${m}-${d} ${String(hh).padStart(2, '0')}:${mm} (GMT+8)`,
    hour: hh,
    dow,
    isTradingDay: dow >= 1 && dow <= 5,
    sessionTag
  };
}

export function isValidDateStr(str) {
  if (!str || typeof str !== 'string' || !DATE_RE.test(str)) return false;
  const [y, m, d] = str.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function roundNum(n, digits = 2) {
  const num = Number(n);
  if (!Number.isFinite(num)) return null;
  const factor = Math.pow(10, digits);
  return Math.round(num * factor) / factor;
}

function computeAssetPct(asset) {
  if (!asset || typeof asset !== 'object') return null;
  const price = Number(asset.price);
  const prev = Number(asset.prevClose);
  if (Number.isFinite(asset.pct)) return roundNum(asset.pct, 2);
  if (Number.isFinite(price) && Number.isFinite(prev) && prev > 0) {
    return roundNum(((price - prev) / prev) * 100, 2);
  }
  return null;
}

/**
 * Build compact daily digest from available module payloads.
 */
export function buildDailyDigest({ dateStr, updatedAt, sessionTag, market, valuation, magazines, cnFlow }) {
  const assets = market?.assets || {};
  const fx = market?.fx || {};

  const movers = [];
  for (const [id, item] of Object.entries(assets)) {
    const price = Number(item?.price);
    const pct = computeAssetPct(item);
    if (Number.isFinite(price) && pct !== null) {
      movers.push({ id, price: roundNum(price, 4), prevClose: roundNum(item.prevClose, 4), pct });
    }
  }
  const sortedDesc = [...movers].sort((a, b) => b.pct - a.pct);
  const topGainers = sortedDesc.slice(0, 5);
  const topLosers = [...sortedDesc].reverse().slice(0, 5);

  const pickAsset = (id) => {
    const a = assets[id];
    if (!a || !Number.isFinite(Number(a.price))) return null;
    return { price: roundNum(a.price, 2), pct: computeAssetPct(a) };
  };
  const pickFx = (code) => {
    const f = fx[code];
    if (!f || !Number.isFinite(Number(f.rate))) return null;
    const rate = roundNum(f.rate, 4);
    const prev = Number(f.prevClose);
    const pct = Number.isFinite(prev) && prev > 0 ? roundNum(((rate - prev) / prev) * 100, 2) : null;
    return { rate, pct };
  };

  const headlines = Array.isArray(magazines?.items)
    ? magazines.items.slice(0, 12).map((item) => ({
        title: String(item.title || item.zhTitle || '').slice(0, 160),
        source: String(item.source || item.magazine || '').slice(0, 60),
        category: String(item.category || '').slice(0, 40),
        url: typeof item.link === 'string' ? item.link : (typeof item.url === 'string' ? item.url : '')
      }))
    : [];

  const summary = {
    gold: pickAsset('gold'),
    silver: pickAsset('silver'),
    sh: pickAsset('sh'),
    sz: pickAsset('sz'),
    hsi: pickAsset('hsi'),
    spx: pickAsset('spx'),
    ixic: pickAsset('ixic'),
    nvda: pickAsset('nvda'),
    usdcny: pickFx('USDCNY') || pickFx('CNY'),
    topGainer: topGainers[0] ? { id: topGainers[0].id, pct: topGainers[0].pct } : null,
    topLoser: topLosers[0] ? { id: topLosers[0].id, pct: topLosers[0].pct } : null,
    avgCnTemp: valuation?.benchmarks?.avgCnTemp ?? null,
    avgUsTemp: valuation?.benchmarks?.avgUsTemp ?? null,
    newsCount: Array.isArray(magazines?.items) ? magazines.items.length : 0,
    assetCount: Object.keys(assets).length,
    hasCnFlow: Boolean(cnFlow?.sh?.inTop10?.length || cnFlow?.sz?.inTop10?.length)
  };

  return {
    ok: true,
    date: dateStr,
    updatedAt,
    sessionTag,
    summary,
    topGainers,
    topLosers,
    benchmarks: valuation?.benchmarks || null,
    headlines
  };
}

/**
 * Archive daily snapshot into MARKET_KV and update hist:index:v1.
 * Safely merges with any existing snapshot for the same date so partial cron failures never erase already captured modules.
 */
export async function archiveDailySnapshot(env, opts = {}) {
  if (!env?.MARKET_KV) {
    return { ok: false, error: 'MARKET_KV binding not configured' };
  }
  const nowMs = Number.isFinite(opts.nowMs) ? opts.nowMs : Date.now();
  const bj = getBeijingParts(nowMs);
  const dateStr = isValidDateStr(opts.dateStr) ? opts.dateStr : bj.dateStr;
  const sessionTag = opts.sessionTag || bj.sessionTag;

  // Resolve payloads: prefer passed-in data -> live KV -> existing archived data for this date
  const [
    liveMarket,
    liveValuation,
    liveMagazines,
    liveCnFlow,
    existingMarket,
    existingValuation,
    existingMagazines
  ] = await Promise.all([
    opts.market !== undefined ? Promise.resolve(opts.market) : env.MARKET_KV.get('latest_snapshot', { type: 'json' }).catch(() => null),
    opts.valuation !== undefined ? Promise.resolve(opts.valuation) : env.MARKET_KV.get('latest_valuation_yields_v1', { type: 'json' }).catch(() => null),
    opts.magazines !== undefined ? Promise.resolve(opts.magazines) : env.MARKET_KV.get('latest_magazines_v2', { type: 'json' }).catch(() => null),
    opts.cnFlow !== undefined ? Promise.resolve(opts.cnFlow) : env.MARKET_KV.get(`${CN_FLOW_PREFIX}${dateStr}`, { type: 'json' }).catch(() => null),
    env.MARKET_KV.get(`${MARKET_PREFIX}${dateStr}`, { type: 'json' }).catch(() => null),
    env.MARKET_KV.get(`${VALUATION_PREFIX}${dateStr}`, { type: 'json' }).catch(() => null),
    env.MARKET_KV.get(`${MAGAZINES_PREFIX}${dateStr}`, { type: 'json' }).catch(() => null)
  ]);

  const market = (liveMarket && (Object.keys(liveMarket.assets || {}).length > 0 || Object.keys(liveMarket.fx || {}).length > 0))
    ? { ...liveMarket, archivedDate: dateStr, archivedAt: bj.fullStr, archivedAtMs: nowMs }
    : existingMarket;

  const valuation = (liveValuation && Array.isArray(liveValuation.valuations) && liveValuation.valuations.length > 0)
    ? { ...liveValuation, archivedDate: dateStr, archivedAt: bj.fullStr, archivedAtMs: nowMs }
    : existingValuation;

  const magazines = (liveMagazines && Array.isArray(liveMagazines.items) && liveMagazines.items.length > 0)
    ? { ...liveMagazines, archivedDate: dateStr, archivedAt: bj.fullStr, archivedAtMs: nowMs }
    : existingMagazines;

  const cnFlow = liveCnFlow || null;

  const modules = [];
  const writes = [];

  if (market) {
    modules.push('market');
    writes.push(env.MARKET_KV.put(`${MARKET_PREFIX}${dateStr}`, JSON.stringify(market), { expirationTtl: RETENTION_TTL_SECONDS }));
  }
  if (valuation) {
    modules.push('valuation');
    writes.push(env.MARKET_KV.put(`${VALUATION_PREFIX}${dateStr}`, JSON.stringify(valuation), { expirationTtl: RETENTION_TTL_SECONDS }));
  }
  if (magazines) {
    modules.push('magazines');
    writes.push(env.MARKET_KV.put(`${MAGAZINES_PREFIX}${dateStr}`, JSON.stringify(magazines), { expirationTtl: RETENTION_TTL_SECONDS }));
  }
  if (cnFlow) {
    modules.push('cnFlow');
  }

  if (modules.length === 0) {
    return { ok: false, skipped: true, reason: 'no_data_available', date: dateStr };
  }

  const digest = buildDailyDigest({
    dateStr,
    updatedAt: bj.fullStr,
    sessionTag,
    market,
    valuation,
    magazines,
    cnFlow
  });
  modules.push('digest');
  writes.push(env.MARKET_KV.put(`${DIGEST_PREFIX}${dateStr}`, JSON.stringify(digest), { expirationTtl: RETENTION_TTL_SECONDS }));

  await Promise.all(writes);

  // Update index
  let indexList = [];
  try {
    const existingIdx = await env.MARKET_KV.get(INDEX_KEY, { type: 'json' });
    if (Array.isArray(existingIdx)) indexList = existingIdx;
  } catch (e) {}

  const entry = {
    date: dateStr,
    updatedAt: bj.fullStr,
    capturedAtMs: nowMs,
    sessionTag,
    modules,
    summary: digest.summary
  };

  const filtered = indexList.filter((item) => item && item.date !== dateStr && isValidDateStr(item.date));
  filtered.push(entry);
  filtered.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const trimmed = filtered.slice(0, DEFAULT_RETENTION_DAYS);

  await env.MARKET_KV.put(INDEX_KEY, JSON.stringify(trimmed));

  return {
    ok: true,
    date: dateStr,
    updatedAt: bj.fullStr,
    modules,
    summary: digest.summary,
    totalArchivedDays: trimmed.length
  };
}

/**
 * Lightweight lazy archival helper called from fetch handlers via ctx.waitUntil:
 * ensures today has at least one baseline snapshot even before the first cron runs.
 */
export async function ensureTodayArchived(env, partial = {}) {
  if (!env?.MARKET_KV) return;
  try {
    const bj = getBeijingParts();
    const idx = await env.MARKET_KV.get(INDEX_KEY, { type: 'json' });
    const todayEntry = Array.isArray(idx) ? idx.find((item) => item && item.date === bj.dateStr) : null;
    const needed = Object.keys(partial).filter((k) => partial[k]);
    const hasAll = todayEntry && needed.every((m) => Array.isArray(todayEntry.modules) && todayEntry.modules.includes(m));
    const freshEnough = todayEntry && todayEntry.capturedAtMs && (Date.now() - todayEntry.capturedAtMs) < 30 * 60 * 1000;
    if (hasAll && freshEnough) return;
    await archiveDailySnapshot(env, { ...partial, dateStr: bj.dateStr });
  } catch (e) {
    // Non-blocking best-effort archival
  }
}

async function getMergedDateList(env) {
  const [histIdx, cnDates] = await Promise.all([
    env.MARKET_KV.get(INDEX_KEY, { type: 'json' }).catch(() => null),
    env.MARKET_KV.get(CN_FLOW_DATES_KEY, { type: 'json' }).catch(() => null)
  ]);

  const byDate = new Map();
  if (Array.isArray(histIdx)) {
    for (const item of histIdx) {
      if (item && isValidDateStr(item.date)) {
        byDate.set(item.date, {
          ...item,
          modules: Array.isArray(item.modules) ? [...new Set(item.modules)] : []
        });
      }
    }
  }
  if (Array.isArray(cnDates)) {
    for (const d of cnDates) {
      if (!isValidDateStr(d)) continue;
      if (byDate.has(d)) {
        const cur = byDate.get(d);
        if (!cur.modules.includes('cnFlow')) cur.modules.push('cnFlow');
      } else {
        byDate.set(d, {
          date: d,
          updatedAt: `${d} 15:00 (GMT+8)`,
          capturedAtMs: null,
          sessionTag: 'asia_close',
          modules: ['cnFlow'],
          summary: { hasCnFlow: true }
        });
      }
    }
  }

  return Array.from(byDate.values()).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

async function loadSnapshotForDate(env, target, requestedModules = null) {
  const allow = requestedModules ? new Set(requestedModules) : null;
  const want = (m) => !allow || allow.has(m);

  if (target === 'live') {
    const bj = getBeijingParts();
    const [market, valuation, magazines, cnFlow] = await Promise.all([
      want('market') ? env.MARKET_KV.get('latest_snapshot', { type: 'json' }).catch(() => null) : null,
      want('valuation') ? env.MARKET_KV.get('latest_valuation_yields_v1', { type: 'json' }).catch(() => null) : null,
      want('magazines') ? env.MARKET_KV.get('latest_magazines_v2', { type: 'json' }).catch(() => null) : null,
      want('cnFlow') ? env.MARKET_KV.get('latest_cn_daily_flow_v1', { type: 'json' }).catch(() => null) : null
    ]);
    const digest = want('digest')
      ? buildDailyDigest({ dateStr: bj.dateStr, updatedAt: bj.fullStr, sessionTag: 'live', market, valuation, magazines, cnFlow })
      : null;
    const modules = [];
    if (market) modules.push('market');
    if (valuation) modules.push('valuation');
    if (magazines) modules.push('magazines');
    if (cnFlow) modules.push('cnFlow');
    if (digest) modules.push('digest');
    return {
      date: bj.dateStr,
      isLive: true,
      updatedAt: market?.updatedAt || bj.fullStr,
      modules,
      market,
      valuation,
      magazines,
      cnFlow,
      digest
    };
  }

  const [market, valuation, magazines, cnFlow, digest] = await Promise.all([
    want('market') ? env.MARKET_KV.get(`${MARKET_PREFIX}${target}`, { type: 'json' }).catch(() => null) : null,
    want('valuation') ? env.MARKET_KV.get(`${VALUATION_PREFIX}${target}`, { type: 'json' }).catch(() => null) : null,
    want('magazines') ? env.MARKET_KV.get(`${MAGAZINES_PREFIX}${target}`, { type: 'json' }).catch(() => null) : null,
    want('cnFlow') ? env.MARKET_KV.get(`${CN_FLOW_PREFIX}${target}`, { type: 'json' }).catch(() => null) : null,
    want('digest') ? env.MARKET_KV.get(`${DIGEST_PREFIX}${target}`, { type: 'json' }).catch(() => null) : null
  ]);

  const modules = [];
  if (market) modules.push('market');
  if (valuation) modules.push('valuation');
  if (magazines) modules.push('magazines');
  if (cnFlow) modules.push('cnFlow');
  if (digest) modules.push('digest');

  return {
    date: target,
    isLive: false,
    updatedAt: digest?.updatedAt || market?.archivedAt || market?.updatedAt || cnFlow?.updatedAt || null,
    modules,
    market,
    valuation,
    magazines,
    cnFlow,
    digest
  };
}

/**
 * Compute structured diff between two snapshots (from -> to).
 */
export function computeHistoryCompare(fromSnap, toSnap) {
  const fromAssets = fromSnap?.market?.assets || {};
  const toAssets = toSnap?.market?.assets || {};
  const assetIds = Array.from(new Set([...Object.keys(fromAssets), ...Object.keys(toAssets)]));

  const assetDiffs = {};
  const rankedChanges = [];

  for (const id of assetIds) {
    const aFrom = fromAssets[id];
    const aTo = toAssets[id];
    const pFrom = Number(aFrom?.price);
    const pTo = Number(aTo?.price);
    const hasBoth = Number.isFinite(pFrom) && Number.isFinite(pTo) && pFrom > 0;
    const delta = hasBoth ? roundNum(pTo - pFrom, 4) : null;
    const deltaPct = hasBoth ? roundNum(((pTo - pFrom) / pFrom) * 100, 2) : null;
    assetDiffs[id] = {
      fromPrice: Number.isFinite(pFrom) ? roundNum(pFrom, 4) : null,
      toPrice: Number.isFinite(pTo) ? roundNum(pTo, 4) : null,
      delta,
      deltaPct,
      fromDayPct: computeAssetPct(aFrom),
      toDayPct: computeAssetPct(aTo)
    };
    if (deltaPct !== null) {
      rankedChanges.push({ id, fromPrice: roundNum(pFrom, 4), toPrice: roundNum(pTo, 4), delta, deltaPct });
    }
  }

  rankedChanges.sort((a, b) => b.deltaPct - a.deltaPct);
  const topRisers = rankedChanges.slice(0, 5);
  const topFallers = [...rankedChanges].reverse().slice(0, 5);

  const fromFx = fromSnap?.market?.fx || {};
  const toFx = toSnap?.market?.fx || {};
  const fxCodes = Array.from(new Set([...Object.keys(fromFx), ...Object.keys(toFx)]));
  const fxDiffs = {};
  for (const code of fxCodes) {
    const rFrom = Number(fromFx[code]?.rate);
    const rTo = Number(toFx[code]?.rate);
    const hasBoth = Number.isFinite(rFrom) && Number.isFinite(rTo) && rFrom > 0;
    fxDiffs[code] = {
      fromRate: Number.isFinite(rFrom) ? roundNum(rFrom, 4) : null,
      toRate: Number.isFinite(rTo) ? roundNum(rTo, 4) : null,
      delta: hasBoth ? roundNum(rTo - rFrom, 4) : null,
      deltaPct: hasBoth ? roundNum(((rTo - rFrom) / rFrom) * 100, 2) : null,
      deltaBps: hasBoth ? Math.round(((rTo - rFrom) / rFrom) * 10000) : null
    };
  }

  const fromBench = fromSnap?.valuation?.benchmarks || null;
  const toBench = toSnap?.valuation?.benchmarks || null;
  const valuationDiff = (fromBench && toBench)
    ? {
        cn10yDeltaBps: Math.round((Number(toBench.cn10y) - Number(fromBench.cn10y)) * 100),
        us10yDeltaBps: Math.round((Number(toBench.us10y) - Number(fromBench.us10y)) * 100),
        avgCnTempDelta: roundNum(Number(toBench.avgCnTemp) - Number(fromBench.avgCnTemp), 1),
        avgUsTempDelta: roundNum(Number(toBench.avgUsTemp) - Number(fromBench.avgUsTemp), 1)
      }
    : null;

  const fromTitles = new Set((fromSnap?.magazines?.items || []).map((x) => x.title || x.zhTitle).filter(Boolean));
  const newHeadlines = (toSnap?.magazines?.items || [])
    .filter((x) => {
      const t = x.title || x.zhTitle;
      return t && !fromTitles.has(t);
    })
    .slice(0, 10)
    .map((x) => ({
      title: String(x.title || x.zhTitle || '').slice(0, 160),
      source: String(x.source || x.magazine || '').slice(0, 60)
    }));

  return {
    from: { date: fromSnap.date, isLive: Boolean(fromSnap.isLive), updatedAt: fromSnap.updatedAt },
    to: { date: toSnap.date, isLive: Boolean(toSnap.isLive), updatedAt: toSnap.updatedAt },
    assets: assetDiffs,
    fx: fxDiffs,
    valuation: valuationDiff,
    highlights: {
      comparedAssets: rankedChanges.length,
      topRisers,
      topFallers,
      newHeadlineCount: newHeadlines.length,
      newHeadlines
    }
  };
}

function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export async function handleHistoryRequest(request, env, url) {
  const path = url.pathname;
  if (!path.startsWith('/api/history/')) return null;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (!env?.MARKET_KV) {
    return jsonResponse({ ok: false, error: 'MARKET_KV unavailable' }, 503);
  }

  // GET /api/history/dates
  if (path === '/api/history/dates' && request.method === 'GET') {
    const limitParam = parseInt(url.searchParams.get('limit') || '90', 10);
    const limit = Number.isFinite(limitParam) ? Math.min(Math.max(limitParam, 1), DEFAULT_RETENTION_DAYS) : 90;
    const bj = getBeijingParts();
    const allDates = await getMergedDateList(env);
    const items = allDates.slice(0, limit);
    const dateStrings = items.map((x) => x.date);
    const latestDate = dateStrings[0] || null;
    const previousDate = dateStrings.find((d) => d < bj.dateStr) || null;
    return jsonResponse({
      ok: true,
      today: bj.dateStr,
      latestDate,
      previousDate,
      retentionDays: DEFAULT_RETENTION_DAYS,
      total: allDates.length,
      dates: items
    }, 200, 'public, max-age=60');
  }

  // GET /api/history/snapshot?date=YYYY-MM-DD[&modules=...]
  if (path === '/api/history/snapshot' && request.method === 'GET') {
    const reqDate = (url.searchParams.get('date') || '').trim();
    const modulesRaw = (url.searchParams.get('modules') || '').trim();
    const requestedModules = modulesRaw
      ? modulesRaw.split(',').map((s) => s.trim()).filter(Boolean)
      : null;

    if (reqDate !== 'live' && !isValidDateStr(reqDate)) {
      return jsonResponse({ ok: false, error: 'Invalid date parameter, expected YYYY-MM-DD or live' }, 400);
    }

    const snap = await loadSnapshotForDate(env, reqDate, requestedModules);
    if (!snap.modules.length) {
      const allDates = await getMergedDateList(env);
      return jsonResponse({
        ok: false,
        notFound: true,
        date: reqDate,
        error: `暂无 ${reqDate} 的历史归档快照`,
        availableDates: allDates.slice(0, 30).map((d) => d.date)
      }, 404);
    }

    const cacheControl = reqDate === 'live' ? 'no-store' : 'public, max-age=300';
    return jsonResponse({
      ok: true,
      ...snap
    }, 200, cacheControl);
  }

  // GET /api/history/compare?from=YYYY-MM-DD&to=YYYY-MM-DD|live
  if (path === '/api/history/compare' && request.method === 'GET') {
    const fromParam = (url.searchParams.get('from') || '').trim();
    const toParam = (url.searchParams.get('to') || 'live').trim();

    if (!isValidDateStr(fromParam)) {
      return jsonResponse({ ok: false, error: 'Invalid from date, expected YYYY-MM-DD' }, 400);
    }
    if (toParam !== 'live' && !isValidDateStr(toParam)) {
      return jsonResponse({ ok: false, error: 'Invalid to date, expected YYYY-MM-DD or live' }, 400);
    }

    const [fromSnap, toSnap] = await Promise.all([
      loadSnapshotForDate(env, fromParam, ['market', 'valuation', 'magazines']),
      loadSnapshotForDate(env, toParam, ['market', 'valuation', 'magazines'])
    ]);

    if (!fromSnap.modules.length) {
      return jsonResponse({ ok: false, notFound: true, missing: 'from', date: fromParam, error: `缺少基准日 ${fromParam} 快照` }, 404);
    }
    if (!toSnap.modules.length) {
      return jsonResponse({ ok: false, notFound: true, missing: 'to', date: toParam, error: `缺少对比日 ${toParam} 快照` }, 404);
    }

    const comparison = computeHistoryCompare(fromSnap, toSnap);
    return jsonResponse({ ok: true, ...comparison }, 200, toParam === 'live' ? 'no-store' : 'public, max-age=300');
  }

  // POST /api/history/capture
  if (path === '/api/history/capture' && request.method === 'POST') {
    let body = {};
    try {
      const text = await request.text();
      if (text) body = JSON.parse(text);
    } catch (e) {
      return jsonResponse({ ok: false, error: 'Invalid JSON body' }, 400);
    }

    const bj = getBeijingParts();
    const isCustomDate = body.date && body.date !== bj.dateStr;
    const isAdminAttempt = Boolean(isCustomDate || body.force === true || body.market || body.valuation || body.magazines);

    if (isAdminAttempt) {
      const providedSecret = request.headers.get('X-Admin-Secret') || '';
      const expectedSecret = env.ADMIN_API_SECRET || '';
      if (!expectedSecret || !constantTimeEqual(providedSecret, expectedSecret)) {
        return jsonResponse({ ok: false, error: 'Admin secret required for custom or forced history capture' }, 403);
      }
      if (body.date && !isValidDateStr(body.date)) {
        return jsonResponse({ ok: false, error: 'Invalid date format, expected YYYY-MM-DD' }, 400);
      }
      const res = await archiveDailySnapshot(env, {
        dateStr: body.date || bj.dateStr,
        sessionTag: body.sessionTag,
        market: body.market,
        valuation: body.valuation,
        magazines: body.magazines,
        cnFlow: body.cnFlow
      });
      return jsonResponse(res, res.ok ? 200 : 400);
    }

    // Standard non-admin capture: debounce to prevent KV write abuse, only captures today's live state
    const existingIdx = await env.MARKET_KV.get(INDEX_KEY, { type: 'json' }).catch(() => null);
    const todayEntry = Array.isArray(existingIdx) ? existingIdx.find((x) => x && x.date === bj.dateStr) : null;
    if (todayEntry?.capturedAtMs && (Date.now() - todayEntry.capturedAtMs) < CAPTURE_MIN_INTERVAL_MS) {
      return jsonResponse({
        ok: true,
        debounced: true,
        date: bj.dateStr,
        updatedAt: todayEntry.updatedAt,
        modules: todayEntry.modules,
        summary: todayEntry.summary
      });
    }

    const res = await archiveDailySnapshot(env, { dateStr: bj.dateStr });
    return jsonResponse(res, res.ok ? 200 : 200);
  }

  return jsonResponse({ ok: false, error: 'Not found or method not allowed' }, 405);
}
