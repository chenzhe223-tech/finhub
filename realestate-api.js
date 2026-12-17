// Global & China Real Estate Live Overlay Engine (/api/real-estate)
// Zero-API-key official public sources:
//   - BIS Selected Residential Property Prices via FRED CSV (Q*R628BIS, 2016-2026)
//   - US Housing Pulse via FRED CSV (MORTGAGE30US, CSUSHPINSA, MSPUS, HOUST)
//   - China NBS 70-City House Price Index via Eastmoney DataCenter (RPT_ECONOMY_HOUSE_PRICE)
//   - China 5Y LPR via Eastmoney DataCenter (RPT_ECONOMY_LPR)
//   - China National Real Estate Development & Sales via Eastmoney DataCenter (RPT_ECONOMY_HOUSE_INVEST)

const KV_KEY = 'latest_real_estate_v1';
const KV_TTL_SECONDS = 86400; // 24 hours

const BIS_SERIES_MAP = [
  { code: 'US', series: 'QUSR628BIS' },
  { code: 'CN', series: 'QCNR628BIS' },
  { code: 'JP', series: 'QJPR628BIS' },
  { code: 'GB', series: 'QGBR628BIS' },
  { code: 'DE', series: 'QDER628BIS' },
  { code: 'FR', series: 'QFRR628BIS' },
  { code: 'CA', series: 'QCAR628BIS' },
  { code: 'AU', series: 'QAUR628BIS' },
  { code: 'SG', series: 'QSGR628BIS' },
  { code: 'HK', series: 'QHKR628BIS' },
  { code: 'KR', series: 'QKRR628BIS' },
  { code: 'IN', series: 'QINR628BIS' },
  { code: 'CH', series: 'QCHR628BIS' },
  { code: 'ES', series: 'QESR628BIS' },
  { code: 'IT', series: 'QITR628BIS' },
  { code: 'SE', series: 'QSER628BIS' },
  { code: 'NL', series: 'QNLR628BIS' },
  { code: 'MX', series: 'QMXR628BIS' },
  { code: 'BR', series: 'QBRR628BIS' },
  { code: 'AE', series: 'QAER628BIS' }
];

const CN_CITY_NAME_TO_ID = {
  '北京': 'beijing',
  '上海': 'shanghai',
  '广州': 'guangzhou',
  '深圳': 'shenzhen',
  '杭州': 'hangzhou',
  '苏州': 'suzhou',
  '无锡': 'wuxi',
  '南京': 'nanjing',
  '成都': 'chengdu',
  '西安': 'xian',
  '青岛': 'qingdao'
};

function round1(n) {
  return Number.isFinite(n) ? Number(n.toFixed(1)) : null;
}

function round2(n) {
  return Number.isFinite(n) ? Number(n.toFixed(2)) : null;
}

function getBeijingTimestamp() {
  const bj = new Date(Date.now() + 8 * 3600 * 1000);
  const y = bj.getUTCFullYear();
  const m = String(bj.getUTCMonth() + 1).padStart(2, '0');
  const d = String(bj.getUTCDate()).padStart(2, '0');
  const hh = String(bj.getUTCHours()).padStart(2, '0');
  const mm = String(bj.getUTCMinutes()).padStart(2, '0');
  return { year: y, dateStr: `${y}-${m}-${d}`, fullStr: `${y}-${m}-${d} ${hh}:${mm} CST` };
}

async function fetchWithTimeout(url, opts = {}, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchFredCsvSeries(seriesId, startDate = '2016-01-01', fetchImpl = fetchWithTimeout) {
  const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${encodeURIComponent(seriesId)}&cosd=${encodeURIComponent(startDate)}`;
  const res = await fetchImpl(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  });
  if (!res.ok) throw new Error(`FRED ${seriesId} HTTP ${res.status}`);
  const text = await res.text();
  const rows = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('observation_date') || line.startsWith('DATE')) continue;
    const [dt, valStr] = line.split(',');
    if (!dt || !valStr || valStr === '.') continue;
    const val = Number(valStr);
    if (Number.isFinite(val)) rows.push({ date: dt, year: Number(dt.slice(0, 4)), value: val });
  }
  return rows;
}

export function normalizeAnnualRebased(rows, years = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026]) {
  if (!Array.isArray(rows) || !rows.length) return null;
  const byYear = new Map();
  for (const r of rows) {
    if (!Number.isFinite(r.year) || !Number.isFinite(r.value)) continue;
    const bucket = byYear.get(r.year) || [];
    bucket.push(r.value);
    byYear.set(r.year, bucket);
  }
  const baseBucket = byYear.get(years[0]);
  if (!baseBucket || !baseBucket.length) return null;
  const baseVal = baseBucket.reduce((a, b) => a + b, 0) / baseBucket.length;
  if (!Number.isFinite(baseVal) || baseVal <= 0) return null;

  const series = years.map((yr) => {
    const b = byYear.get(yr);
    if (!b || !b.length) return null;
    const avg = b.reduce((a, c) => a + c, 0) / b.length;
    return round1((avg / baseVal) * 100);
  });
  const latestRow = rows[rows.length - 1];
  return {
    series,
    latestDate: latestRow?.date || null,
    latestRaw: round2(latestRow?.value)
  };
}

async function fetchUsHousingPulse(fetchImpl = fetchWithTimeout) {
  const targets = [
    { key: 'mortgage30y', id: 'MORTGAGE30US', start: '2024-01-01' },
    { key: 'caseShiller', id: 'CSUSHPINSA', start: '2023-01-01' },
    { key: 'medianPriceUsd', id: 'MSPUS', start: '2023-01-01' },
    { key: 'housingStartsK', id: 'HOUST', start: '2024-01-01' }
  ];
  const out = {};
  let okCount = 0;
  await Promise.all(targets.map(async (t) => {
    try {
      const rows = await fetchFredCsvSeries(t.id, t.start, fetchImpl);
      if (rows.length) {
        const latest = rows[rows.length - 1];
        let yoyPct = null;
        if (rows.length >= 13 && t.key === 'caseShiller') {
          const prev = rows[rows.length - 13];
          if (prev?.value > 0) yoyPct = round1(((latest.value - prev.value) / prev.value) * 100);
        } else if (rows.length >= 5 && t.key === 'medianPriceUsd') {
          const prev = rows[rows.length - 5];
          if (prev?.value > 0) yoyPct = round1(((latest.value - prev.value) / prev.value) * 100);
        }
        out[t.key] = { value: round2(latest.value), date: latest.date, yoyPct };
        okCount++;
      }
    } catch (_) {}
  }));
  return { okCount, data: out };
}

async function fetchEastmoneyReport(reportName, pageSize = 80, sortCol = 'REPORT_DATE', fetchImpl = fetchWithTimeout) {
  const url = `https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=${encodeURIComponent(reportName)}&columns=ALL&pageSize=${pageSize}&sortColumns=${encodeURIComponent(sortCol)}&sortTypes=-1`;
  const res = await fetchImpl(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Referer': 'https://data.eastmoney.com/'
    }
  });
  if (!res.ok) throw new Error(`Eastmoney ${reportName} HTTP ${res.status}`);
  const j = await res.json();
  const data = j?.result?.data;
  if (!Array.isArray(data) || !data.length) throw new Error(`Eastmoney ${reportName} empty`);
  return data;
}

export function parseEastmoney70City(rows) {
  if (!Array.isArray(rows) || !rows.length) return null;
  let latestMonth = '';
  const cities = {};
  for (const r of rows) {
    const dt = String(r.REPORT_DATE || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(dt)) continue;
    if (!latestMonth || dt > latestMonth) latestMonth = dt;
  }
  if (!latestMonth) return null;

  for (const r of rows) {
    const dt = String(r.REPORT_DATE || '').slice(0, 7);
    if (dt !== latestMonth) continue;
    const rawName = String(r.CITY || r.CITY_NAME || '').replace(/市$/, '').trim();
    const cityId = CN_CITY_NAME_TO_ID[rawName];
    if (!cityId) continue;
    // Eastmoney 70-city index fields typically represent 100-based indices (e.g. 98.2 -> -1.8%)
    const toPct = (v) => {
      const n = Number(v);
      if (!Number.isFinite(n)) return null;
      return n > 50 ? round1(n - 100) : round1(n);
    };
    cities[cityId] = {
      month: latestMonth,
      newMomPct: toPct(r.FIRST_COMHOUSE_LR ?? r.NEW_HOUSE_MOM),
      newYoyPct: toPct(r.FIRST_COMHOUSE_SAME ?? r.NEW_HOUSE_YOY),
      resaleMomPct: toPct(r.SECOND_HOUSE_LR ?? r.RESALE_HOUSE_MOM),
      resaleYoyPct: toPct(r.SECOND_HOUSE_SAME ?? r.RESALE_HOUSE_YOY)
    };
  }
  return Object.keys(cities).length ? { latestMonth, cities } : null;
}

export function parseEastmoneyLpr(rows) {
  if (!Array.isArray(rows) || !rows.length) return null;
  const r = rows[0];
  const lpr5y = Number(r.LPR5 ?? r.RATE_5Y ?? r.LPR_5Y);
  const lpr1y = Number(r.LPR1 ?? r.RATE_1Y ?? r.LPR_1Y);
  const date = String(r.TRADE_DATE || r.REPORT_DATE || '').slice(0, 10);
  if (!Number.isFinite(lpr5y)) return null;
  return { date, lpr5y: round2(lpr5y), lpr1y: Number.isFinite(lpr1y) ? round2(lpr1y) : null };
}

export function parseEastmoneyHouseInvest(rows) {
  if (!Array.isArray(rows) || !rows.length) return null;
  const r = rows.find((item) => item && (item.REPORT_DATE || item.TIME)) || rows[0];
  const rawDate = String(r.REPORT_DATE || r.TIME || '').trim();
  const reportDate = /^\d{4}-\d{2}/.test(rawDate) ? rawDate.slice(0, 7) : rawDate.slice(0, 10);

  const pickNum = (keys) => {
    for (const k of keys) {
      if (r[k] != null && r[k] !== '') {
        const n = Number(r[k]);
        if (Number.isFinite(n)) return n;
      }
    }
    return null;
  };

  // Eastmoney RPT_ECONOMY_HOUSE_INVEST reports cumulative values in 亿元 (money) and 万㎡ (area)
  const normWanYi = (val) => {
    if (!Number.isFinite(val) || val <= 0) return null;
    return val > 200 ? round2(val / 10000) : round2(val);
  };
  const normYiSqm = (val) => {
    if (!Number.isFinite(val) || val <= 0) return null;
    return val > 200 ? round2(val / 10000) : round2(val);
  };

  const reInvestmentWanYi = normWanYi(pickNum(['INVEST_ACCUMULATE', 'DEVELOP_INVEST', 'RE_INVEST_ACCUMULATE', 'INVEST_AMOUNT']));
  const reInvestmentYoyPct = round1(pickNum(['INVEST_ACCUMULATE_SAME', 'DEVELOP_INVEST_YOY', 'INVEST_SAME']));
  const newStartsYiSqm = normYiSqm(pickNum(['NEW_START_AREA_ACCUMULATE', 'NEW_START_AREA', 'START_AREA_ACCUMULATE']));
  const newStartsYoyPct = round1(pickNum(['NEW_START_AREA_ACCUMULATE_SAME', 'NEW_START_AREA_YOY', 'START_AREA_SAME']));
  const salesAreaYiSqm = normYiSqm(pickNum(['SALES_AREA_ACCUMULATE', 'SALE_AREA_ACCUMULATE', 'COMHOUSE_SALE_AREA']));
  const salesAreaYoyPct = round1(pickNum(['SALES_AREA_ACCUMULATE_SAME', 'SALE_AREA_YOY', 'COMHOUSE_SALE_AREA_SAME']));
  const salesValueWanYi = normWanYi(pickNum(['SALES_AMOUNT_ACCUMULATE', 'SALE_AMOUNT_ACCUMULATE', 'COMHOUSE_SALE_MONEY']));
  const salesValueYoyPct = round1(pickNum(['SALES_AMOUNT_ACCUMULATE_SAME', 'SALE_AMOUNT_YOY', 'COMHOUSE_SALE_MONEY_SAME']));

  const hasAny = [reInvestmentWanYi, newStartsYiSqm, salesAreaYiSqm, salesValueWanYi].some((v) => v != null);
  if (!hasAny) return null;

  return {
    reportDate: reportDate || null,
    reInvestmentWanYi,
    reInvestmentYoyPct,
    newStartsYiSqm,
    newStartsYoyPct,
    salesAreaYiSqm,
    salesAreaYoyPct,
    salesValueWanYi,
    salesValueYoyPct
  };
}

export async function refreshRealEstateLiveData(env, fetchImpl = fetchWithTimeout) {
  const bj = getBeijingTimestamp();
  const bisRealByCountry = {};
  let bisLiveCount = 0;

  // Fetch BIS real housing indices via FRED in bounded batches (avoid Worker connection spikes)
  const batchSize = 10;
  for (let i = 0; i < BIS_SERIES_MAP.length; i += batchSize) {
    const slice = BIS_SERIES_MAP.slice(i, i + batchSize);
    await Promise.all(slice.map(async (item) => {
      try {
        const rows = await fetchFredCsvSeries(item.series, '2016-01-01', fetchImpl);
        const norm = normalizeAnnualRebased(rows);
        if (norm) {
          bisRealByCountry[item.code] = {
            seriesId: item.series,
            real10y: norm.series,
            latestDate: norm.latestDate
          };
          bisLiveCount++;
        }
      } catch (_) {}
    }));
  }

  const [usPulseRes, cn70Res, lprRes, cnInvestRes] = await Promise.allSettled([
    fetchUsHousingPulse(fetchImpl),
    fetchEastmoneyReport('RPT_ECONOMY_HOUSE_PRICE', 140, 'REPORT_DATE', fetchImpl).then(parseEastmoney70City),
    fetchEastmoneyReport('RPT_ECONOMY_LPR', 12, 'TRADE_DATE', fetchImpl).then(parseEastmoneyLpr),
    fetchEastmoneyReport('RPT_ECONOMY_HOUSE_INVEST', 12, 'REPORT_DATE', fetchImpl).then(parseEastmoneyHouseInvest)
  ]);

  const usPulse = usPulseRes.status === 'fulfilled' ? usPulseRes.value : { okCount: 0, data: {} };
  const china70City = cn70Res.status === 'fulfilled' ? cn70Res.value : null;
  const chinaLpr = lprRes.status === 'fulfilled' ? lprRes.value : null;
  const chinaInvest = cnInvestRes.status === 'fulfilled' ? cnInvestRes.value : null;

  const liveFeedCount = (bisLiveCount > 0 ? 1 : 0) + (usPulse.okCount > 0 ? 1 : 0) + (china70City ? 1 : 0) + (chinaLpr ? 1 : 0) + (chinaInvest ? 1 : 0);

  const payload = {
    ok: true,
    updatedAt: bj.fullStr,
    fetchedAtMs: Date.now(),
    liveFeedCount,
    bisLiveCountries: bisLiveCount,
    sourcesStatus: {
      bisFred: bisLiveCount > 0 ? 'live' : 'benchmark',
      usFred: usPulse.okCount > 0 ? 'live' : 'benchmark',
      chinaNbs70: china70City ? 'live' : 'benchmark',
      chinaLpr: chinaLpr ? 'live' : 'benchmark',
      chinaNbsInvest: chinaInvest ? 'live' : 'benchmark'
    },
    globalLive: {
      bisRealByCountry,
      usPulse: usPulse.data
    },
    chinaLive: {
      lpr: chinaLpr,
      nbs70City: china70City,
      nbsInvest: chinaInvest
    }
  };

  if (env?.MARKET_KV && liveFeedCount > 0) {
    try {
      await env.MARKET_KV.put(KV_KEY, JSON.stringify(payload), { expirationTtl: KV_TTL_SECONDS });
    } catch (_) {}
  }

  return payload;
}

export async function handleRealEstateRequest(request, env, url) {
  if (url.pathname !== '/api/real-estate') return null;

  const force = url.searchParams.get('force') === '1';
  let data = null;

  if (!force && env?.MARKET_KV) {
    try {
      const cached = await env.MARKET_KV.get(KV_KEY, { type: 'json' });
      if (cached && cached.fetchedAtMs && (Date.now() - cached.fetchedAtMs) < KV_TTL_SECONDS * 1000) {
        data = cached;
      }
    } catch (_) {}
  }

  if (!data) {
    try {
      data = await refreshRealEstateLiveData(env);
    } catch (err) {
      return new Response(JSON.stringify({
        ok: true,
        updatedAt: getBeijingTimestamp().fullStr,
        fetchedAtMs: Date.now(),
        liveFeedCount: 0,
        bisLiveCountries: 0,
        sourcesStatus: { bisFred: 'benchmark', usFred: 'benchmark', chinaNbs70: 'benchmark', chinaLpr: 'benchmark', chinaNbsInvest: 'benchmark' },
        globalLive: { bisRealByCountry: {}, usPulse: {} },
        chinaLive: { lpr: null, nbs70City: null, nbsInvest: null },
        fallbackReason: err?.message || 'Live overlay unavailable'
      }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
      });
    }
  }

  return new Response(JSON.stringify(data), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=1800'
    }
  });
}
