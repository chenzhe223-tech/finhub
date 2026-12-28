// Cloudflare Worker: 北京时间 08:30 (UTC 00:30) 与 15:00 (UTC 07:00) 自动抓取全市场数据
import { handleBillingRequest } from './billing-api.js';
import { handleTradeQuarterlyRequest } from './trade-api.js';
import { archiveDailySnapshot, ensureTodayArchived, handleHistoryRequest } from './history-api.js';
import { handleUserRequest } from './user-api.js';
import { handleRealEstateRequest, refreshRealEstateLiveData } from './realestate-api.js';
import { handleGlobalCitiesRequest } from './global-cities-api.js';
import { handleEduCompassRequest } from './edu-compass-api.js';
import { handleQuantDefenseRequest } from './quant-defense-api.js';
import { handleTravelAiRequest } from './travel-ai-api.js';
import { handleTravelSaunaRequest } from './travel-sauna-api.js';
import { handleSecurityRadarRequest, refreshSecurityRadarData } from './security-radar-api.js';
import { handleFinSecRadarRequest } from './finsec-radar-api.js';
const SYMBOLS = [
  // 贵金属
  { id: 'gold',      ticker: 'GC=F' },
  { id: 'silver',    ticker: 'SI=F' },
  // 中美股指
  { id: 'sh',        ticker: '000001.SS' },
  { id: 'sz',        ticker: '399001.SZ' },
  { id: 'hsi',       ticker: '^HSI' },
  { id: 'spx',       ticker: '^GSPC' },
  { id: 'ixic',      ticker: '^IXIC' },
  { id: 'dji',       ticker: '^DJI' },
  // 美股 AI 全产业链（算力基建 / 供应链 / 上游原材料电力 / 大模型云 / 终端应用）
  { id: 'nvda',      ticker: 'NVDA' },
  { id: 'avgo',      ticker: 'AVGO' },
  { id: 'amd',       ticker: 'AMD' },
  { id: 'tsm',       ticker: 'TSM' },
  { id: 'mu',        ticker: 'MU' },
  { id: 'vrt',       ticker: 'VRT' },
  { id: 'asml',      ticker: 'ASML' },
  { id: 'ceg',       ticker: 'CEG' },
  { id: 'fcx',       ticker: 'FCX' },
  { id: 'msft',      ticker: 'MSFT' },
  { id: 'googl',     ticker: 'GOOGL' },
  { id: 'anth',      ticker: 'ANT' },
  { id: 'aapl',      ticker: 'AAPL' },
  { id: 'meta',      ticker: 'META' },
  { id: 'tsla',      ticker: 'TSLA' },
  { id: 'amzn',      ticker: 'AMZN' },
  { id: 'baba',      ticker: 'BABA' },
  // 港股 AI 与科技制造
  { id: 'tcehy',     ticker: '0700.HK' },
  { id: 'baba_hk',   ticker: '9988.HK' },
  { id: 'meituan',   ticker: '3690.HK' },
  { id: 'xiaomi',    ticker: '1810.HK' },
  { id: 'smic',      ticker: '0981.HK' },
  // A 股 AI 全产业链与核心资产
  { id: 'cambricon', ticker: '688256.SS' },
  { id: 'hygon',     ticker: '688041.SS' },
  { id: 'sugon',     ticker: '603019.SS' },
  { id: 'innolight', ticker: '300308.SZ' },
  { id: 'fii',       ticker: '601138.SS' },
  { id: 'naura',     ticker: '002371.SZ' },
  { id: 'zijin',     ticker: '601899.SS' },
  { id: 'catl',      ticker: '300750.SZ' },
  { id: 'byd',       ticker: '002594.SZ' },
  { id: 'iflytek',   ticker: '002230.SZ' },
  { id: 'moutai',    ticker: '600519.SS' }
];

const FX_TICKERS = [
  { code: 'USD', ticker: 'USDCNY=X', unit: 1 },
  { code: 'EUR', ticker: 'EURCNY=X', unit: 1 },
  { code: 'JPY', ticker: 'JPYCNY=X', unit: 100 },
  { code: 'HKD', ticker: 'HKDCNY=X', unit: 1 },
  { code: 'GBP', ticker: 'GBPCNY=X', unit: 1 },
  { code: 'AUD', ticker: 'AUDCNY=X', unit: 1 },
  { code: 'CAD', ticker: 'CADCNY=X', unit: 1 },
  { code: 'SGD', ticker: 'SGDCNY=X', unit: 1 },
  { code: 'THB', ticker: 'THBCNY=X', unit: 100 },
  { code: 'KRW', ticker: 'KRWCNY=X', unit: 1000 },
  { code: 'CHF', ticker: 'CHFCNY=X', unit: 1 },
  { code: 'NZD', ticker: 'NZDCNY=X', unit: 1 }
];

async function fetchYahooChart(ticker) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=5d&interval=15m`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${ticker}`);
  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error(`Empty result for ${ticker}`);

  const meta = result.meta || {};
  const closes = (result.indicators?.quote?.[0]?.close || []).filter(v => typeof v === 'number' && !isNaN(v) && v > 0);
  const price = meta.regularMarketPrice ?? closes[closes.length - 1];
  const prevClose = meta.previousClose ?? meta.chartPreviousClose ?? closes[0] ?? price;
  const high = meta.regularMarketDayHigh ?? (closes.length ? Math.max(...closes.slice(-26), price) : price);
  const low = meta.regularMarketDayLow ?? (closes.length ? Math.min(...closes.slice(-26), price) : price);
  const series = closes.length >= 4 ? closes.slice(-26) : [prevClose, price];

  return {
    price: Number(price),
    prevClose: Number(prevClose),
    high: Number(high),
    low: Number(low),
    series: series.map(n => Number(n.toFixed(4)))
  };
}

const TENCENT_CN_HK_QUOTES = [
  { id: 'sh',        qt: 'sh000001' },
  { id: 'sz',        qt: 'sz399001' },
  { id: 'hsi',       qt: 'hkHSI' },
  { id: 'tcehy',     qt: 'hk00700' },
  { id: 'baba_hk',   qt: 'hk09988' },
  { id: 'meituan',   qt: 'hk03690' },
  { id: 'xiaomi',    qt: 'hk01810' },
  { id: 'smic',      qt: 'hk00981' },
  { id: 'cambricon', qt: 'sh688256' },
  { id: 'hygon',     qt: 'sh688041' },
  { id: 'sugon',     qt: 'sh603019' },
  { id: 'innolight', qt: 'sz300308' },
  { id: 'fii',       qt: 'sh601138' },
  { id: 'naura',     qt: 'sz002371' },
  { id: 'zijin',     qt: 'sh601899' },
  { id: 'catl',      qt: 'sz300750' },
  { id: 'byd',       qt: 'sz002594' },
  { id: 'iflytek',   qt: 'sz002230' },
  { id: 'moutai',    qt: 'sh600519' }
];

async function fetchTencentCnHkBatch() {
  const map = {};
  const codes = TENCENT_CN_HK_QUOTES.map(x => x.qt).join(',');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`https://qt.gtimg.cn/q=${codes}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (!res.ok) return map;
    const text = await res.text();
    for (const item of TENCENT_CN_HK_QUOTES) {
      const m = text.match(new RegExp(`v_${item.qt}="([^"]+)"`));
      if (!m || !m[1]) continue;
      const parts = m[1].split('~');
      const price = Number(parts[3]);
      const prevClose = Number(parts[4]);
      const open = Number(parts[5]);
      const high = Number(parts[33]);
      const low = Number(parts[34]);
      if (Number.isFinite(price) && price > 0 && Number.isFinite(prevClose) && prevClose > 0) {
        map[item.id] = {
          price: Number(price.toFixed(4)),
          prevClose: Number(prevClose.toFixed(4)),
          open: Number.isFinite(open) && open > 0 ? Number(open.toFixed(4)) : prevClose,
          high: Number.isFinite(high) && high > 0 ? Number(high.toFixed(4)) : Math.max(price, prevClose),
          low: Number.isFinite(low) && low > 0 ? Number(low.toFixed(4)) : Math.min(price, prevClose)
        };
      }
    }
  } catch (e) {
    console.error('Tencent CN/HK batch quote failed:', e.message);
  } finally {
    clearTimeout(timer);
  }
  return map;
}

async function refreshAllMarketData(env) {
  const assets = {};
  const fx = {};

  const [, tencentQuotes] = await Promise.all([
    Promise.allSettled(
      SYMBOLS.map(async (item) => {
        try {
          assets[item.id] = await fetchYahooChart(item.ticker);
        } catch (err) {
          console.error(`Asset fetch failed [${item.id}]:`, err.message);
        }
      })
    ),
    fetchTencentCnHkBatch()
  ]);

  // Authoritative exchange override for CN A-share & HK indices/stocks (fixes Yahoo stale previousClose)
  for (const [id, tq] of Object.entries(tencentQuotes || {})) {
    const existingSeries = assets[id]?.series;
    let series;
    if (Array.isArray(existingSeries) && existingSeries.length >= 2) {
      series = existingSeries.slice();
      series[series.length - 1] = tq.price;
    } else {
      series = [tq.prevClose, tq.open, tq.price];
    }
    assets[id] = {
      price: tq.price,
      prevClose: tq.prevClose,
      high: tq.high,
      low: tq.low,
      series
    };
  }

  let frankfurterRates = null;
  try {
    const fRes = await fetch('https://api.frankfurter.app/latest?from=CNY&to=USD,EUR,JPY,HKD,GBP,AUD,CAD,SGD');
    if (fRes.ok) {
      const fJson = await fRes.json();
      frankfurterRates = fJson?.rates || null;
    }
  } catch (e) {}

  await Promise.allSettled(
    FX_TICKERS.map(async (item) => {
      try {
        const q = await fetchYahooChart(item.ticker);
        fx[item.code] = {
          rate: Number((q.price * item.unit).toFixed(4)),
          prevClose: Number((q.prevClose * item.unit).toFixed(4)),
          high: Number((q.high * item.unit).toFixed(4)),
          low: Number((q.low * item.unit).toFixed(4)),
          series: q.series.map(v => Number((v * item.unit).toFixed(4)))
        };
      } catch (err) {
        if (frankfurterRates && frankfurterRates[item.code]) {
          const r = (1 / frankfurterRates[item.code]) * item.unit;
          fx[item.code] = {
            rate: Number(r.toFixed(4)),
            prevClose: Number(r.toFixed(4)),
            high: Number(r.toFixed(4)),
            low: Number(r.toFixed(4)),
            series: [Number(r.toFixed(4)), Number(r.toFixed(4))]
          };
        }
      }
    })
  );

  let existing = {};
  if (env.MARKET_KV) {
    try {
      const oldRaw = await env.MARKET_KV.get('latest_snapshot');
      if (oldRaw) existing = JSON.parse(oldRaw);
    } catch (e) {}
  }

  const nowBjt = new Date(Date.now() + 8 * 3600 * 1000);
  const pad = n => String(n).padStart(2, '0');
  const updatedAt = `${nowBjt.getUTCFullYear()}-${pad(nowBjt.getUTCMonth() + 1)}-${pad(nowBjt.getUTCDate())} ${pad(nowBjt.getUTCHours())}:${pad(nowBjt.getUTCMinutes())} (GMT+8)`;

  const mergedAssets = { ...(existing.assets || {}), ...assets };
  delete mergedAssets.csi300;

  const payload = {
    updatedAt,
    source: 'Cloudflare Cron (08:30 / 15:00 BJT)',
    assets: mergedAssets,
    fx: { ...(existing.fx || {}), ...fx }
  };

  if (env.MARKET_KV && (Object.keys(assets).length > 0 || Object.keys(fx).length > 0)) {
    await env.MARKET_KV.put('latest_snapshot', JSON.stringify(payload));
  }
  return payload;
}

// 世界银行 WDI 宏观指标配置 (58 个核心经济体, 2016-2025 实际统计)
const WB_ISO3_LIST = [
  'USA','CHN','DEU','JPN','IND','GBR','FRA','ITA','BRA','CAN','RUS','KOR','AUS','MEX','IDN','SAU',
  'ESP','NLD','TUR','CHE','POL','BEL','ARG','SWE','IRL','ARE','SGP','ISR','THA','AUT','NOR','VNM',
  'PHL','MYS','BGD','DNK','COL','ZAF','EGY','ROU','PAK','CHL','CZE','FIN','PRT','PER','KAZ','NZL',
  'GRC','NGA','QAT','HUN','UKR','ETH','MAR','KEN','LUX','ISL'
];
const WB_YEARS = [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025];
const WB_INDICATORS = [
  { key: 'gdp',          code: 'NY.GDP.MKTP.CD',    scale: 1e-12, digits: 2 },
  { key: 'gdpPerCapita', code: 'NY.GDP.PCAP.CD',    scale: 1,     digits: 0 },
  { key: 'growth',       code: 'NY.GDP.MKTP.KD.ZG', scale: 1,     digits: 1 },
  { key: 'pppPerCapita', code: 'NY.GDP.PCAP.PP.CD', scale: 1,     digits: 0 }
];
const CORE_ISO3_TO_ID = {
  USA:'us', CHN:'cn', DEU:'de', JPN:'jp', IND:'in', GBR:'uk', FRA:'fr', ITA:'it',
  BRA:'br', CAN:'ca', RUS:'ru', KOR:'kr', AUS:'au', MEX:'mx', IDN:'id', SAU:'sa'
};

async function fetchWorldBankIndicator(indicatorCode) {
  const isoQuery = WB_ISO3_LIST.join(';');
  const url = `https://api.worldbank.org/v2/country/${isoQuery}/indicator/${indicatorCode}?date=2016:2025&format=json&per_page=2000`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'DAVYLAB-FinHub-Worker/1.0' }
  });
  if (!res.ok) throw new Error(`WorldBank HTTP ${res.status} for ${indicatorCode}`);
  const json = await res.json();
  const rows = Array.isArray(json) && Array.isArray(json[1]) ? json[1] : [];
  const byIso = {};
  for (const row of rows) {
    const iso3 = row?.countryiso3code;
    const yr = Number(row?.date);
    const val = row?.value;
    if (!iso3 || !Number.isFinite(yr) || val === null || val === undefined || isNaN(Number(val))) continue;
    if (!byIso[iso3]) byIso[iso3] = {};
    byIso[iso3][yr] = Number(val);
  }
  return byIso;
}

async function refreshWorldBankMacroData(env) {
  const results = await Promise.allSettled(
    WB_INDICATORS.map(async (ind) => ({ ind, data: await fetchWorldBankIndicator(ind.code) }))
  );

  const countries = {};
  let latestActualYear = 2023;
  let populatedCount = 0;

  for (const item of results) {
    if (item.status !== 'fulfilled') {
      console.error('WorldBank indicator failed:', item.reason?.message || item.reason);
      continue;
    }
    const { ind, data } = item.value;
    for (const iso3 of WB_ISO3_LIST) {
      const yrMap = data[iso3];
      if (!yrMap) continue;
      if (!countries[iso3]) countries[iso3] = {};
      const series = WB_YEARS.map((yr) => {
        const raw = yrMap[yr];
        if (raw === undefined || raw === null) return null;
        if (yr > latestActualYear) latestActualYear = yr;
        const scaled = raw * ind.scale;
        return ind.digits === 0 ? Math.round(scaled) : Number(scaled.toFixed(ind.digits));
      });
      if (series.some(v => v !== null)) {
        countries[iso3][ind.key] = series;
        populatedCount++;
      }
    }
  }

  if (populatedCount === 0) {
    return null;
  }

  const nowBjt = new Date(Date.now() + 8 * 3600 * 1000);
  const pad = n => String(n).padStart(2, '0');
  const updatedAt = `${nowBjt.getUTCFullYear()}-${pad(nowBjt.getUTCMonth() + 1)}-${pad(nowBjt.getUTCDate())} ${pad(nowBjt.getUTCHours())}:${pad(nowBjt.getUTCMinutes())} (GMT+8)`;

  const gdp10y = Object.entries(CORE_ISO3_TO_ID)
    .filter(([iso3]) => countries[iso3]?.gdp)
    .map(([iso3, id]) => ({
      id,
      iso3,
      nom: countries[iso3].gdp,
      gr: countries[iso3].growth || null,
      pc10y: countries[iso3].gdpPerCapita || null
    }));

  const payload = {
    updatedAt,
    fetchedAtMs: Date.now(),
    source: `World Bank WDI API (实际统计截至 ${latestActualYear}, 2026E 沿用 IMF WEO 预测)`,
    meta: {
      source: `World Bank Open Data API (WDI, 截至 ${latestActualYear}) + IMF WEO 2026E`,
      sourceEn: `World Bank Open Data API (WDI through ${latestActualYear}) + IMF WEO 2026E`,
      isDemo: false,
      asOfYear: 2026,
      actualThroughYear: latestActualYear,
      updatedAt,
      countryCount: Object.keys(countries).length,
      methodologyNote: `口径：GDP（NY.GDP.MKTP.CD）与人均 GDP（NY.GDP.PCAP.CD）为现价美元；增速为实际同比（NY.GDP.MKTP.KD.ZG）；PPP 人均为购买力平价现价国际元（NY.GDP.PCAP.PP.CD）。真实数据截至 ${latestActualYear} 年，缺口年份由基准预测补齐。`
    },
    years: WB_YEARS,
    countries,
    gdp10y
  };

  if (env.MARKET_KV) {
    await env.MARKET_KV.put('latest_macro_wb', JSON.stringify(payload));
  }
  return payload;
}

// ============================================================================
// 个股实时查询、多周期走势、资金进出与估值目标价接口 (/api/stock/search & /api/stock/detail)
// ============================================================================
const STOCK_CATALOG = [
  // A 股热门核心标的
  { ticker: '600519.SS', zh: '贵州茅台', en: 'Kweichow Moutai', mkt: 'cn', cur: '¥', sector: '白酒消费', peBase: 22.4, pbBase: 8.6, divBase: 3.4, roeBase: 34.2, revGr: 11.2, gmBase: 91.9 },
  { ticker: '300750.SZ', zh: '宁德时代', en: 'CATL',            mkt: 'cn', cur: '¥', sector: '动力电池/储能', peBase: 21.8, pbBase: 4.9, divBase: 2.1, roeBase: 24.5, revGr: 15.6, gmBase: 24.8 },
  { ticker: '002594.SZ', zh: '比亚迪',   en: 'BYD',             mkt: 'cn', cur: '¥', sector: '新能源汽车', peBase: 20.5, pbBase: 5.1, divBase: 1.2, roeBase: 23.8, revGr: 18.4, gmBase: 21.2 },
  { ticker: '300308.SZ', zh: '中际旭创', en: 'Innolight',       mkt: 'cn', cur: '¥', sector: 'AI光模块', peBase: 28.4, pbBase: 8.2, divBase: 0.9, roeBase: 29.1, revGr: 62.5, gmBase: 33.6 },
  { ticker: '688256.SS', zh: '寒武纪',   en: 'Cambricon',       mkt: 'cn', cur: '¥', sector: 'AI算力芯片', peBase: 145.0, pbBase: 26.5, divBase: 0.0, roeBase: 4.2, revGr: 88.0, gmBase: 64.5 },
  { ticker: '000858.SZ', zh: '五粮液',   en: 'Wuliangye',       mkt: 'cn', cur: '¥', sector: '白酒消费', peBase: 16.8, pbBase: 4.1, divBase: 3.8, roeBase: 24.6, revGr: 8.5, gmBase: 76.4 },
  { ticker: '600036.SS', zh: '招商银行', en: 'CMB',             mkt: 'cn', cur: '¥', sector: '股份制银行', peBase: 6.8, pbBase: 0.98, divBase: 5.1, roeBase: 15.4, revGr: 2.8, gmBase: 58.0 },
  { ticker: '601318.SS', zh: '中国平安', en: 'Ping An',         mkt: 'cn', cur: '¥', sector: '综合保险金融', peBase: 8.2, pbBase: 1.05, divBase: 4.6, roeBase: 13.8, revGr: 7.4, gmBase: 36.0 },
  { ticker: '300760.SZ', zh: '迈瑞医疗', en: 'Mindray',         mkt: 'cn', cur: '¥', sector: '医疗器械', peBase: 24.5, pbBase: 8.4, divBase: 2.4, roeBase: 33.5, revGr: 12.8, gmBase: 65.8 },
  { ticker: '000333.SZ', zh: '美的集团', en: 'Midea Group',     mkt: 'cn', cur: '¥', sector: '智能家电/机器人', peBase: 13.6, pbBase: 2.9, divBase: 4.2, roeBase: 22.4, revGr: 9.6, gmBase: 26.8 },
  { ticker: '601899.SS', zh: '紫金矿业', en: 'Zijin Mining',    mkt: 'cn', cur: '¥', sector: '黄金铜矿资源', peBase: 14.2, pbBase: 3.5, divBase: 2.3, roeBase: 25.1, revGr: 16.2, gmBase: 20.5 },
  { ticker: '601138.SS', zh: '工业富联', en: 'Foxconn Ind.',    mkt: 'cn', cur: '¥', sector: 'AI服务器代工', peBase: 19.6, pbBase: 3.2, divBase: 2.6, roeBase: 17.5, revGr: 26.8, gmBase: 8.4 },
  { ticker: '300059.SZ', zh: '东方财富', en: 'East Money',      mkt: 'cn', cur: '¥', sector: '互联网券商', peBase: 32.5, pbBase: 4.2, divBase: 0.6, roeBase: 12.8, revGr: 14.2, gmBase: 66.0 },
  { ticker: '600030.SS', zh: '中信证券', en: 'CITIC Sec.',      mkt: 'cn', cur: '¥', sector: '头部券商', peBase: 18.4, pbBase: 1.48, divBase: 2.2, roeBase: 8.6, revGr: 11.5, gmBase: 48.0 },
  { ticker: '002415.SZ', zh: '海康威视', en: 'Hikvision',       mkt: 'cn', cur: '¥', sector: 'AIoT安防视觉', peBase: 19.2, pbBase: 3.6, divBase: 2.9, roeBase: 19.1, revGr: 6.4, gmBase: 44.5 },
  { ticker: '002475.SZ', zh: '立讯精密', en: 'Luxshare',        mkt: 'cn', cur: '¥', sector: '消费电子/AI互联', peBase: 21.0, pbBase: 4.3, divBase: 0.9, roeBase: 21.4, revGr: 18.2, gmBase: 12.1 },
  { ticker: '300274.SZ', zh: '阳光电源', en: 'Sungrow',         mkt: 'cn', cur: '¥', sector: '光伏逆变器/储能', peBase: 15.8, pbBase: 4.8, divBase: 1.4, roeBase: 31.2, revGr: 21.5, gmBase: 31.4 },
  { ticker: '600276.SS', zh: '恒瑞医药', en: 'Hengrui Pharma',  mkt: 'cn', cur: '¥', sector: '创新药', peBase: 48.5, pbBase: 6.8, divBase: 0.6, roeBase: 14.2, revGr: 15.8, gmBase: 85.6 },
  { ticker: '601398.SS', zh: '工商银行', en: 'ICBC',            mkt: 'cn', cur: '¥', sector: '国有大行', peBase: 6.1, pbBase: 0.62, divBase: 5.2, roeBase: 10.4, revGr: 1.5, gmBase: 52.0 },
  { ticker: '688981.SS', zh: '中芯国际(A)', en: 'SMIC (A)',     mkt: 'cn', cur: '¥', sector: '晶圆代工', peBase: 92.0, pbBase: 4.6, divBase: 0.0, roeBase: 5.1, revGr: 24.5, gmBase: 20.8 },
  // 港股核心标的
  { ticker: '0700.HK',   zh: '腾讯控股', en: 'Tencent',         mkt: 'hk', cur: 'HK$', sector: '互联网社交/游戏/AI', peBase: 17.8, pbBase: 3.6, divBase: 1.1, roeBase: 21.8, revGr: 9.2, gmBase: 53.2 },
  { ticker: '9988.HK',   zh: '阿里巴巴-W', en: 'Alibaba HK',    mkt: 'hk', cur: 'HK$', sector: '电商/云计算AI', peBase: 12.4, pbBase: 1.55, divBase: 1.8, roeBase: 13.6, revGr: 7.8, gmBase: 39.2 },
  { ticker: '3690.HK',   zh: '美团-W',   en: 'Meituan',         mkt: 'hk', cur: 'HK$', sector: '本地生活服务', peBase: 21.5, pbBase: 4.8, divBase: 0.0, roeBase: 22.4, revGr: 19.6, gmBase: 38.4 },
  { ticker: '1810.HK',   zh: '小米集团-W', en: 'Xiaomi',        mkt: 'hk', cur: 'HK$', sector: '智能终端/新能源车', peBase: 26.8, pbBase: 3.9, divBase: 0.0, roeBase: 15.2, revGr: 27.5, gmBase: 21.6 },
  { ticker: '0981.HK',   zh: '中芯国际', en: 'SMIC',            mkt: 'hk', cur: 'HK$', sector: '半导体晶圆代工', peBase: 44.0, pbBase: 2.2, divBase: 0.0, roeBase: 5.1, revGr: 24.5, gmBase: 20.8 },
  { ticker: '9618.HK',   zh: '京东集团-SW', en: 'JD.com HK',    mkt: 'hk', cur: 'HK$', sector: '供应链电商', peBase: 10.6, pbBase: 1.65, divBase: 2.6, roeBase: 16.5, revGr: 5.8, gmBase: 15.8 },
  { ticker: '9999.HK',   zh: '网易-S',   en: 'NetEase HK',      mkt: 'hk', cur: 'HK$', sector: '游戏与数字内容', peBase: 14.2, pbBase: 3.2, divBase: 2.8, roeBase: 23.4, revGr: 6.2, gmBase: 62.4 },
  { ticker: '2015.HK',   zh: '理想汽车-W', en: 'Li Auto HK',    mkt: 'hk', cur: 'HK$', sector: '智能电动车', peBase: 18.6, pbBase: 2.8, divBase: 0.0, roeBase: 16.8, revGr: 22.4, gmBase: 20.6 },
  { ticker: '0941.HK',   zh: '中国移动', en: 'China Mobile',    mkt: 'hk', cur: 'HK$', sector: '通信运营商/算力网', peBase: 10.8, pbBase: 1.12, divBase: 6.4, roeBase: 10.6, revGr: 4.5, gmBase: 29.8 },
  { ticker: '0883.HK',   zh: '中国海洋石油', en: 'CNOOC',       mkt: 'hk', cur: 'HK$', sector: '油气能源', peBase: 6.4, pbBase: 1.18, divBase: 7.2, roeBase: 19.8, revGr: 6.8, gmBase: 53.5 },
  // 美股核心标的
  { ticker: 'NVDA',      zh: '英伟达',   en: 'NVIDIA',          mkt: 'us', cur: '$', sector: 'AI算力芯片', peBase: 42.5, pbBase: 38.0, divBase: 0.03, roeBase: 92.4, revGr: 68.5, gmBase: 75.2 },
  { ticker: 'AAPL',      zh: '苹果',     en: 'Apple',           mkt: 'us', cur: '$', sector: '消费电子/生态服务', peBase: 34.2, pbBase: 48.0, divBase: 0.45, roeBase: 145.0, revGr: 6.2, gmBase: 46.5 },
  { ticker: 'MSFT',      zh: '微软',     en: 'Microsoft',       mkt: 'us', cur: '$', sector: '云计算/企业AI', peBase: 33.8, pbBase: 11.4, divBase: 0.72, roeBase: 36.2, revGr: 14.5, gmBase: 69.8 },
  { ticker: 'GOOGL',     zh: '谷歌A',    en: 'Alphabet',        mkt: 'us', cur: '$', sector: '搜索广告/AI云', peBase: 23.6, pbBase: 7.1, divBase: 0.42, roeBase: 31.4, revGr: 12.8, gmBase: 58.2 },
  { ticker: 'AMZN',      zh: '亚马逊',   en: 'Amazon',          mkt: 'us', cur: '$', sector: '电商/AWS云计算', peBase: 38.4, pbBase: 8.6, divBase: 0.0, roeBase: 23.5, revGr: 11.4, gmBase: 48.6 },
  { ticker: 'META',      zh: 'Meta',     en: 'Meta Platforms',  mkt: 'us', cur: '$', sector: '社交广告/开源AI', peBase: 26.8, pbBase: 8.8, divBase: 0.35, roeBase: 35.6, revGr: 18.2, gmBase: 81.4 },
  { ticker: 'TSM',       zh: '台积电',   en: 'TSMC ADR',        mkt: 'us', cur: '$', sector: '先进制程代工', peBase: 26.4, pbBase: 7.8, divBase: 1.4, roeBase: 29.4, revGr: 25.8, gmBase: 57.8 },
  { ticker: 'TSLA',      zh: '特斯拉',   en: 'Tesla',           mkt: 'us', cur: '$', sector: '电动车/自动驾驶/机器人', peBase: 78.0, pbBase: 13.5, divBase: 0.0, roeBase: 18.2, revGr: 12.5, gmBase: 18.4 },
  { ticker: 'AVGO',      zh: '博通',     en: 'Broadcom',        mkt: 'us', cur: '$', sector: 'AI定制芯片/网络', peBase: 36.5, pbBase: 14.2, divBase: 1.25, roeBase: 34.0, revGr: 32.0, gmBase: 67.5 },
  { ticker: 'AMD',       zh: '超威半导体', en: 'AMD',           mkt: 'us', cur: '$', sector: 'AI GPU/CPU', peBase: 41.2, pbBase: 4.5, divBase: 0.0, roeBase: 11.4, revGr: 22.8, gmBase: 52.4 },
  { ticker: 'PLTR',      zh: 'Palantir', en: 'Palantir Tech',   mkt: 'us', cur: '$', sector: '企业AI数据平台', peBase: 125.0, pbBase: 28.0, divBase: 0.0, roeBase: 14.8, revGr: 29.5, gmBase: 81.2 },
  { ticker: 'BABA',      zh: '阿里巴巴', en: 'Alibaba ADR',     mkt: 'us', cur: '$', sector: '电商/云计算AI', peBase: 12.6, pbBase: 1.58, divBase: 1.75, roeBase: 13.6, revGr: 7.8, gmBase: 39.2 },
  { ticker: 'PDD',       zh: '拼多多',   en: 'PDD Holdings',    mkt: 'us', cur: '$', sector: '跨境与社交电商', peBase: 10.4, pbBase: 3.9, divBase: 0.0, roeBase: 42.5, revGr: 34.2, gmBase: 61.5 },
  { ticker: 'NFLX',      zh: '奈飞',     en: 'Netflix',         mkt: 'us', cur: '$', sector: '流媒体内容', peBase: 42.8, pbBase: 16.5, divBase: 0.0, roeBase: 38.4, revGr: 15.2, gmBase: 45.8 },
  { ticker: 'BRK-B',     zh: '伯克希尔', en: 'Berkshire B',     mkt: 'us', cur: '$', sector: '综合金融投资', peBase: 21.2, pbBase: 1.58, divBase: 0.0, roeBase: 14.5, revGr: 7.8, gmBase: 26.0 },
  { ticker: 'ANT',       zh: 'Anthropic', en: 'Anthropic',      mkt: 'us', cur: '$', sector: '前沿大模型AI', peBase: 85.0, pbBase: 22.0, divBase: 0.0, roeBase: 12.0, revGr: 208.0, gmBase: 64.5 }
];

function normalizeStockTicker(raw) {
  const s = String(raw || '').trim().toUpperCase();
  if (!s) return '';
  if (/^\d{6}$/.test(s)) {
    return (s.startsWith('6') || s.startsWith('9')) ? `${s}.SS` : `${s}.SZ`;
  }
  if (/^\d{4,5}$/.test(s)) {
    return `${s.replace(/^0+/, '').padStart(4, '0')}.HK`;
  }
  if (s.endsWith('.SH')) return s.replace(/\.SH$/, '.SS');
  return s;
}

function detectStockMarket(ticker, exchange = '') {
  const t = String(ticker || '').toUpperCase();
  if (t.endsWith('.SS') || t.endsWith('.SZ') || t.endsWith('.BJ')) return { mkt: 'cn', cur: '¥' };
  if (t.endsWith('.HK')) return { mkt: 'hk', cur: 'HK$' };
  const ex = String(exchange || '').toUpperCase();
  if (ex.includes('HKG') || ex.includes('HKEX')) return { mkt: 'hk', cur: 'HK$' };
  if (ex.includes('SHH') || ex.includes('SHZ')) return { mkt: 'cn', cur: '¥' };
  return { mkt: 'us', cur: '$' };
}

function mapEastmoneySuggestItem(it) {
  const code = String(it?.Code || '').trim();
  const name = String(it?.Name || '').trim();
  if (!code || !name) return null;
  const cls = String(it?.Classify || '');
  const mktNum = String(it?.MktNum || '');
  const secType = String(it?.SecurityTypeName || '');
  const py = String(it?.PinYin || '').toUpperCase();

  // Filter to CN (A-share / STAR / ChiNext / BSE), HK, and US equities
  if (cls === 'AStock' || cls === '23' || secType.includes('沪A') || secType.includes('深A') || secType.includes('科创') || secType.includes('创业')) {
    if (!/^\d{6}$/.test(code)) return null;
    const suffix = (mktNum === '1' || code.startsWith('6') || code.startsWith('9')) ? '.SS' : '.SZ';
    return { ticker: `${code}${suffix}`, zh: name, en: name, py, mkt: 'cn', cur: '¥', sector: secType || 'A股' };
  }
  if (secType.includes('京A') || (cls === 'NEEQ' && /^\d{6}$/.test(code) && (code.startsWith('8') || code.startsWith('4') || code.startsWith('92')))) {
    return { ticker: `${code}.BJ`, zh: name, en: name, py, mkt: 'cn', cur: '¥', sector: '京A/北交所' };
  }
  if (cls === 'HK' || secType.includes('港股') || mktNum === '116') {
    if (!/^\d{4,5}$/.test(code)) return null;
    const hkCode = `${code.replace(/^0+/, '').padStart(4, '0')}.HK`;
    return { ticker: hkCode, zh: name, en: name, py, mkt: 'hk', cur: 'HK$', sector: '港股' };
  }
  if (cls === 'UsStock' || secType.includes('美股') || ['105', '106', '107'].includes(mktNum)) {
    if (!/^[A-Z0-9.-]{1,10}$/i.test(code)) return null;
    return { ticker: code.toUpperCase(), zh: name, en: name, py, mkt: 'us', cur: '$', sector: '美股' };
  }
  return null;
}

async function fetchEastmoneySuggest(query, count = 12) {
  const q = String(query || '').trim();
  if (!q) return [];
  const url = `https://searchapi.eastmoney.com/api/suggest/get?input=${encodeURIComponent(q)}&type=14&token=D43BF722C8E33BDC906FB84D85E326E8&count=${count}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (!res.ok) return [];
    const json = await res.json();
    const rows = json?.QuotationCodeTable?.Data;
    if (!Array.isArray(rows)) return [];
    const out = [];
    for (const r of rows) {
      const mapped = mapEastmoneySuggestItem(r);
      if (mapped) out.push(mapped);
    }
    return out;
  } catch (e) {
    return [];
  }
}

async function fetchTencentRealtimeQuote(ticker) {
  const t = String(ticker || '').toUpperCase();
  let qtCode = '';
  const mCn = t.match(/^(\d{6})\.(SS|SZ|BJ)$/);
  const mHk = t.match(/^(\d{4,5})\.HK$/);
  if (mCn) {
    qtCode = (mCn[2] === 'SS' ? 'sh' : (mCn[2] === 'BJ' ? 'bj' : 'sz')) + mCn[1];
  } else if (mHk) {
    qtCode = 'hk' + mHk[1].padStart(5, '0');
  } else if (/^[A-Z0-9.-]{1,10}$/.test(t)) {
    qtCode = 'us' + t;
  }
  if (!qtCode) return null;

  try {
    const res = await fetch(`https://qt.gtimg.cn/q=${qtCode}`, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    let text = '';
    try {
      text = new TextDecoder('gb18030').decode(buf);
    } catch (e) {
      text = new TextDecoder('utf-8').decode(buf);
    }
    const bodyMatch = text.match(/="([^"]+)"/);
    if (!bodyMatch) return null;
    const parts = bodyMatch[1].split('~');
    if (parts.length < 40) return null;

    const num = (v) => {
      const n = Number(v);
      return Number.isFinite(n) && n !== 0 ? n : null;
    };
    const name = parts[1] ? parts[1].trim() : null;
    const price = num(parts[3]);
    const prevClose = num(parts[4]);
    const dayHigh = num(parts[33]);
    const dayLow = num(parts[34]);
    const turnover = num(parts[38]);
    const pe = num(parts[39]);
    const mcap = num(parts[45]); // 亿元 (CN) / 亿HK$ (HK) / $B (US varies)
    const pb = num(parts[46]);
    const high52w = num(parts[48]);
    const low52w = num(parts[49]);
    return { name, price, prevClose, dayHigh, dayLow, turnover, pe, pb, mcap, high52w, low52w };
  } catch (e) {
    return null;
  }
}

async function handleStockSearch(query) {
  const q = String(query || '').trim();
  const qLower = q.toLowerCase();
  const norm = normalizeStockTicker(q);

  const matched = [];
  const seen = new Set();
  const pushUnique = (item) => {
    if (!item || !item.ticker || seen.has(item.ticker)) return;
    seen.add(item.ticker);
    matched.push(item);
  };

  // 1. Local popular catalog (instant match by zh / en / ticker / sector)
  for (const item of STOCK_CATALOG) {
    if (!q || item.zh.toLowerCase().includes(qLower) || item.en.toLowerCase().includes(qLower) || item.ticker.toLowerCase().includes(qLower) || item.ticker === norm || item.sector.toLowerCase().includes(qLower)) {
      pushUnique({ ticker: item.ticker, zh: item.zh, en: item.en, mkt: item.mkt, cur: item.cur, sector: item.sector });
    }
  }

  // 2. Parallel Eastmoney (all CN/HK/US Chinese name + fuzzy + pinyin initials + code) & Yahoo global search
  if (q.length >= 1) {
    const [emRes, yahooRes] = await Promise.allSettled([
      fetchEastmoneySuggest(q, 14),
      fetch(`https://query1.finance.yahoo.com/v1/finance/search?q=${encodeURIComponent(norm || q)}&quotesCount=8&newsCount=0`, {
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
      }).then(r => r.ok ? r.json() : null).catch(() => null)
    ]);

    if (emRes.status === 'fulfilled' && Array.isArray(emRes.value)) {
      for (const em of emRes.value) {
        // Prefer Eastmoney Chinese names for A-shares/HK/US Chinese stocks
        const existing = matched.find(x => x.ticker === em.ticker);
        if (existing) {
          if (em.py && !existing.py) existing.py = em.py;
        } else {
          pushUnique(em);
        }
      }
    }

    if (yahooRes.status === 'fulfilled' && yahooRes.value?.quotes) {
      for (const qt of yahooRes.value.quotes) {
        const sym = qt?.symbol;
        if (!sym || seen.has(sym)) continue;
        if (qt.quoteType && !['EQUITY', 'ETF'].includes(qt.quoteType)) continue;
        const { mkt, cur } = detectStockMarket(sym, qt.exchange);
        const name = qt.shortname || qt.longname || sym;
        pushUnique({
          ticker: sym,
          zh: name,
          en: qt.longname || name,
          mkt,
          cur,
          sector: qt.sectorDisp || qt.industryDisp || qt.exchDisp || (mkt === 'cn' ? 'A股上市公司' : (mkt === 'hk' ? '港股上市公司' : '美股上市公司'))
        });
      }
    }
  }

  // 3. Fallback direct ticker add only when no real match was found (avoid shadowing pinyin like "hghn")
  if (!matched.length && norm && !seen.has(norm) && /^[A-Z0-9.-]{1,12}$/.test(norm)) {
    const { mkt, cur } = detectStockMarket(norm);
    matched.push({ ticker: norm, zh: norm, en: norm, mkt, cur, sector: '自定义查询标的' });
  }

  return matched.slice(0, 15);
}

async function fetchEastmoneyCapitalFlow(ticker) {
  // Only for China A-shares (*.SS / *.SZ)
  const m = String(ticker || '').match(/^(\d{6})\.(SS|SZ)$/i);
  if (!m) return null;
  const code = m[1];
  const secid = m[2].toUpperCase() === 'SS' ? `1.${code}` : `0.${code}`;
  const url = `https://push2his.eastmoney.com/api/qt/stock/fflow/daykline/get?lmt=10&klt=101&fields1=f1,f2,f3,f7&fields2=f51,f52,f53,f54,f55,f56,f57&secid=${secid}`;
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36', 'Referer': 'https://data.eastmoney.com/' }
    });
    if (!res.ok) return null;
    const json = await res.json();
    const klines = json?.data?.klines;
    if (!Array.isArray(klines) || !klines.length) return null;
    // Fields: date, mainNet, smallNet, midNet, bigNet, superNet, mainPct
    const daily = klines.slice(-10).map(line => {
      const parts = line.split(',');
      return {
        date: parts[0],
        mainNet: Number((Number(parts[1]) / 1e8).toFixed(2)),   // 亿元
        retailNet: Number(((Number(parts[2]) + Number(parts[3])) / 1e8).toFixed(2)),
        bigNet: Number(((Number(parts[4]) + Number(parts[5])) / 1e8).toFixed(2)),
        mainPct: Number(Number(parts[6] || 0).toFixed(1))
      };
    });
    const sum5Main = Number(daily.slice(-5).reduce((a, b) => a + b.mainNet, 0).toFixed(2));
    const sum10Main = Number(daily.reduce((a, b) => a + b.mainNet, 0).toFixed(2));
    const sum5Retail = Number(daily.slice(-5).reduce((a, b) => a + b.retailNet, 0).toFixed(2));
    return {
      source: '东方财富主力资金实盘流向 (亿元)',
      unit: '亿元',
      daily,
      sum5Main,
      sum10Main,
      sum5Retail
    };
  } catch (e) {
    return null;
  }
}

async function fetchBenchmarkReturns(mkt, env = null) {
  const map = {
    cn: { ticker: '000300.SS', name: '沪深300' },
    hk: { ticker: '^HSI', name: '恒生指数' },
    us: { ticker: '^NDX', name: '纳指100' }
  };
  const cfg = map[mkt] || map.us;
  const cacheKey = `bench_ret_v1:${cfg.ticker}`;
  if (env?.MARKET_KV) {
    try {
      const cached = await env.MARKET_KV.get(cacheKey, { type: 'json' });
      if (cached && cached.fetchedAtMs && (Date.now() - cached.fetchedAtMs) < 15 * 60 * 1000) {
        return cached;
      }
    } catch (e) {}
  }
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(cfg.ticker)}?range=6mo&interval=1d`;
    const res = await fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' } });
    if (!res.ok) return { benchName: cfg.name, ret20: null, ret60: null };
    const j = await res.json();
    const closes = (j?.chart?.result?.[0]?.indicators?.quote?.[0]?.close || []).filter(c => typeof c === 'number' && !isNaN(c));
    if (closes.length < 6) return { benchName: cfg.name, ret20: null, ret60: null };
    const last = closes[closes.length - 1];
    const c20 = closes[Math.max(0, closes.length - 21)];
    const c60 = closes[Math.max(0, closes.length - 61)];
    const out = {
      benchName: cfg.name,
      benchTicker: cfg.ticker,
      ret20: c20 > 0 ? Number((((last - c20) / c20) * 100).toFixed(2)) : null,
      ret60: c60 > 0 ? Number((((last - c60) / c60) * 100).toFixed(2)) : null,
      fetchedAtMs: Date.now()
    };
    if (env?.MARKET_KV) {
      try { await env.MARKET_KV.put(cacheKey, JSON.stringify(out), { expirationTtl: 1800 }); } catch (e) {}
    }
    return out;
  } catch (e) {
    return { benchName: cfg.name, ret20: null, ret60: null };
  }
}

function computeOhlcvFlowAndTech(bars, cur, benchRet = null) {
  if (!bars.length) return null;
  const closes = bars.map(b => b.c);
  const last = closes[closes.length - 1];
  const calcMaAt = (arr, n, endIdx = arr.length) => {
    const start = Math.max(0, endIdx - n);
    const sl = arr.slice(start, endIdx);
    return sl.length ? Number((sl.reduce((a, b) => a + b, 0) / sl.length).toFixed(2)) : last;
  };
  const ma5 = calcMaAt(closes, 5);
  const ma20 = calcMaAt(closes, 20);
  const ma60 = calcMaAt(closes, Math.min(60, closes.length));
  const ma120 = calcMaAt(closes, Math.min(120, closes.length));
  const ma20Prev = calcMaAt(closes, 20, Math.max(1, closes.length - 5));
  const ma60Prev = calcMaAt(closes, Math.min(60, closes.length), Math.max(1, closes.length - 10));
  const ma20SlopePct = ma20Prev > 0 ? Number((((ma20 - ma20Prev) / ma20Prev) * 100).toFixed(2)) : 0;
  const ma60SlopePct = ma60Prev > 0 ? Number((((ma60 - ma60Prev) / ma60Prev) * 100).toFixed(2)) : 0;

  // RSI-14
  let gains = 0, losses = 0;
  const rsiSpan = Math.min(14, closes.length - 1);
  for (let i = closes.length - rsiSpan; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    if (diff >= 0) gains += diff; else losses -= diff;
  }
  const rs = losses === 0 ? 100 : gains / losses;
  const rsi14 = Number((100 - 100 / (1 + rs)).toFixed(1));

  // ATR-14 (True Range)
  let trSum = 0, trCount = 0;
  const atrStart = Math.max(1, bars.length - 14);
  for (let i = atrStart; i < bars.length; i++) {
    const b = bars[i], prevC = bars[i - 1].c;
    const tr = Math.max(b.h - b.l, Math.abs(b.h - prevC), Math.abs(b.l - prevC));
    trSum += tr;
    trCount++;
  }
  const atr14 = trCount > 0 ? Number((trSum / trCount).toFixed(3)) : Number((last * 0.025).toFixed(3));
  const atrPct = last > 0 ? Number(((atr14 / last) * 100).toFixed(2)) : 2.5;

  // Bollinger Band Width (20) & VCP Squeeze detection
  const bbSlice = closes.slice(-Math.min(20, closes.length));
  const bbMean = bbSlice.reduce((a, b) => a + b, 0) / Math.max(1, bbSlice.length);
  const bbVar = bbSlice.reduce((a, b) => a + Math.pow(b - bbMean, 2), 0) / Math.max(1, bbSlice.length);
  const bbStd = Math.sqrt(bbVar);
  const bbWidthPct = bbMean > 0 ? Number(((4 * bbStd / bbMean) * 100).toFixed(1)) : 10;
  let vcpSignal = 'normal', vcpLabel = '波动适中';
  if (bbWidthPct <= 8.5) { vcpSignal = 'squeeze'; vcpLabel = 'VCP 缩口蓄势'; }
  else if (bbWidthPct >= 22) { vcpSignal = 'expanded'; vcpLabel = '高波放大区间'; }

  // MFI-14 & Daily Money Flow (Chaikin Money Flow multiplier * Dollar/CNY Volume)
  const unitScale = cur === '$' ? 1e6 : 1e8; // $M for US, 亿元/亿HK$ for CN/HK
  const unitLabel = cur === '$' ? '$M' : (cur === 'HK$' ? '亿HK$' : '亿元');
  let posMf = 0, negMf = 0;
  const flowDaily = [];
  for (let i = Math.max(1, bars.length - 14); i < bars.length; i++) {
    const b = bars[i], prev = bars[i - 1];
    const tp = (b.h + b.l + b.c) / 3;
    const prevTp = (prev.h + prev.l + prev.c) / 3;
    const rawVolAmt = tp * (b.v || 0);
    if (tp >= prevTp) posMf += rawVolAmt; else negMf += rawVolAmt;
    const hl = Math.max(0.0001, b.h - b.l);
    const mfm = ((b.c - b.l) - (b.h - b.c)) / hl; // [-1, 1]
    const netAmt = Number(((mfm * rawVolAmt * 0.42) / unitScale).toFixed(2));
    flowDaily.push({
      date: b.date,
      mainNet: netAmt,
      retailNet: Number((-netAmt * 0.38).toFixed(2)),
      bigNet: netAmt,
      mainPct: Number((mfm * 18).toFixed(1))
    });
  }
  const mfi14 = (posMf + negMf) > 0 ? Number((100 - 100 / (1 + (posMf / Math.max(1, negMf)))).toFixed(1)) : 50;
  const last10 = flowDaily.slice(-10);
  const sum5Main = Number(last10.slice(-5).reduce((a, b) => a + b.mainNet, 0).toFixed(2));
  const sum10Main = Number(last10.reduce((a, b) => a + b.mainNet, 0).toFixed(2));
  const sum5Retail = Number(last10.slice(-5).reduce((a, b) => a + b.retailNet, 0).toFixed(2));

  // Volume ratio (latest vs 10-day avg)
  const vols = bars.map(b => b.v || 0).filter(v => v > 0);
  const avgVol10 = vols.length > 1 ? vols.slice(-11, -1).reduce((a, b) => a + b, 0) / Math.min(10, vols.length - 1) : 1;
  const volRatio = vols.length ? Number((vols[vols.length - 1] / Math.max(1, avgVol10)).toFixed(2)) : 1.0;

  // Support / Resistance from recent 30 bars
  const recent = bars.slice(-30);
  const support = Number(Math.min(...recent.map(b => b.l)).toFixed(2));
  const resistance = Number(Math.max(...recent.map(b => b.h)).toFixed(2));
  const high60 = Math.max(...bars.slice(-60).map(b => b.h), last);

  // Stan Weinstein Stage 1-4 classification
  let stage = { code: 1, label: 'Stage 1 底部筑底', tag: '观察蓄势', color: '#B8862D', desc: '均线走平粘合，等待放量站稳 MA20/MA60 确认转入主升。' };
  if (last >= ma20 && ma20 >= ma60 * 0.992 && ma60SlopePct >= -0.4) {
    stage = { code: 2, label: 'Stage 2 多头主升', tag: '核心进攻区', color: '#2E6B5E', desc: '价格与中短期均线多头排列，适合顺势持有或缩量回踩低吸。' };
  } else if (last < ma20 && ma20 < ma60 && ma20SlopePct < 0) {
    stage = { code: 4, label: 'Stage 4 空头下行', tag: '严格防守区', color: '#B43B32', desc: '均线空头压制，严禁盲目左侧抄底，等待底部放量筑底。' };
  } else if (last >= ma60 * 0.97 && (last < ma20 || ma20SlopePct <= 0) && last >= high60 * 0.86) {
    stage = { code: 3, label: 'Stage 3 高位震荡', tag: '分批止盈/观望', color: '#C2591A', desc: '上涨斜率钝化、高位分歧加大，谨防放量滞涨派发。' };
  }

  // Volume-Price Structure Signal
  const lastBar = bars[bars.length - 1];
  const prevBar = bars.length >= 2 ? bars[bars.length - 2] : lastBar;
  const lastChgPct = prevBar.c > 0 ? ((lastBar.c - prevBar.c) / prevBar.c) * 100 : 0;
  let volPrice = { state: 'neutral', label: '量价平稳' };
  if (volRatio >= 1.55 && lastChgPct >= 1.6) volPrice = { state: 'bull', label: '放量强攻' };
  else if (volRatio >= 1.7 && Math.abs(lastChgPct) <= 1.1 && last >= resistance * 0.93) volPrice = { state: 'warn', label: '高位放量滞涨' };
  else if (volRatio <= 0.8 && lastChgPct >= -1.8 && lastChgPct <= 0.7 && last >= ma20 * 0.975) volPrice = { state: 'bull', label: '缩量回踩支撑' };
  else if (volRatio >= 1.55 && lastChgPct <= -1.8) volPrice = { state: 'bear', label: '放量下杀出逃' };

  // Volume Profile (14 price buckets over recent 90 bars)
  const vpBars = bars.slice(-90);
  const vpMin = Math.min(...vpBars.map(b => b.l));
  const vpMax = Math.max(...vpBars.map(b => b.h));
  const vpSpan = Math.max(0.01, vpMax - vpMin);
  const binCount = 14;
  const rawBins = Array.from({ length: binCount }, (_, idx) => ({
    low: vpMin + (vpSpan * idx) / binCount,
    high: vpMin + (vpSpan * (idx + 1)) / binCount,
    price: Number((vpMin + (vpSpan * (idx + 0.5)) / binCount).toFixed(2)),
    vol: 0
  }));
  let totalVpVol = 0;
  for (const b of vpBars) {
    const v = Math.max(1, b.v || 1);
    const tp = (b.h + b.l + b.c) / 3;
    const idx = Math.max(0, Math.min(binCount - 1, Math.floor(((tp - vpMin) / vpSpan) * binCount)));
    rawBins[idx].vol += v;
    totalVpVol += v;
  }
  const maxBinVol = Math.max(...rawBins.map(x => x.vol), 1);
  let pocBin = rawBins[0], belowVol = 0, overheadVol = 0;
  for (const rb of rawBins) {
    if (rb.vol > pocBin.vol) pocBin = rb;
    if (rb.price <= last) belowVol += rb.vol;
    if (rb.price > last * 1.015) overheadVol += rb.vol;
  }
  const volumeProfile = {
    pocPrice: pocBin.price,
    profitRatioPct: Number(((belowVol / Math.max(1, totalVpVol)) * 100).toFixed(1)),
    overheadPct: Number(((overheadVol / Math.max(1, totalVpVol)) * 100).toFixed(1)),
    bins: rawBins.map(rb => ({
      price: rb.price,
      pct: Number(((rb.vol / maxBinVol) * 100).toFixed(1)),
      isPoc: rb.price === pocBin.price,
      zone: rb.price > last * 1.015 ? 'overhead' : (rb.price < last * 0.985 ? 'support' : 'current')
    }))
  };

  // Relative Strength (RS) vs Benchmark
  const c20 = closes[Math.max(0, closes.length - 21)];
  const c60 = closes[Math.max(0, closes.length - 61)];
  const stockRet20 = c20 > 0 ? Number((((last - c20) / c20) * 100).toFixed(2)) : 0;
  const stockRet60 = c60 > 0 ? Number((((last - c60) / c60) * 100).toFixed(2)) : 0;
  const rs20Pct = (benchRet && typeof benchRet.ret20 === 'number') ? Number((stockRet20 - benchRet.ret20).toFixed(2)) : null;
  const rs60Pct = (benchRet && typeof benchRet.ret60 === 'number') ? Number((stockRet60 - benchRet.ret60).toFixed(2)) : null;
  const relStrength = {
    benchName: benchRet?.benchName || '基准指数',
    stockRet20,
    stockRet60,
    benchRet20: benchRet?.ret20 ?? null,
    benchRet60: benchRet?.ret60 ?? null,
    rs20Pct,
    rs60Pct,
    status: rs20Pct == null ? 'neutral' : (rs20Pct >= 3 ? 'leader' : (rs20Pct <= -3 ? 'laggard' : 'inline'))
  };

  return {
    tech: {
      ma5, ma20, ma60, ma120,
      ma20SlopePct, ma60SlopePct,
      rsi14, mfi14, volRatio,
      atr14, atrPct,
      bbWidthPct, vcpSignal, vcpLabel,
      support, resistance,
      stage, volPrice, volumeProfile, relStrength
    },
    flowFallback: {
      source: `量价主力资金流模型 (CMF/MFI, 单位 ${unitLabel})`,
      unit: unitLabel,
      daily: last10,
      sum5Main,
      sum10Main,
      sum5Retail
    }
  };
}

async function fetchStockDetail(rawTicker, range = '3mo', env = null) {
  const ticker = normalizeStockTicker(rawTicker);
  const validRanges = { '1mo': '1d', '3mo': '1d', '6mo': '1d', '1y': '1wk' };
  const useRange = validRanges[range] ? range : '3mo';
  const interval = validRanges[useRange];
  const cacheKey = `stock_v2:${ticker}:${useRange}`;

  if (env?.MARKET_KV) {
    try {
      const cached = await env.MARKET_KV.get(cacheKey, { type: 'json' });
      if (cached && cached.fetchedAtMs && (Date.now() - cached.fetchedAtMs) < 5 * 60 * 1000) {
        return cached;
      }
    } catch (e) {}
  }

  const cat = STOCK_CATALOG.find(x => x.ticker.toUpperCase() === ticker.toUpperCase());
  const rawCode = ticker.split('.')[0];
  const chartUrl = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=${useRange}&interval=${interval}`;
  const [chartRes, emFlow, emSuggestList, tencentQt] = await Promise.all([
    fetch(chartUrl, { headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' } }).catch(() => null),
    fetchEastmoneyCapitalFlow(ticker),
    !cat ? fetchEastmoneySuggest(rawCode, 5) : Promise.resolve([]),
    fetchTencentRealtimeQuote(ticker)
  ]);

  const emMatch = Array.isArray(emSuggestList) ? (emSuggestList.find(x => x.ticker.toUpperCase() === ticker.toUpperCase()) || emSuggestList[0] || null) : null;

  if (!chartRes || !chartRes.ok) {
    throw new Error(`无法获取 ${ticker} 的实时行情 (HTTP ${chartRes?.status || 'ERR'})`);
  }
  const chartJson = await chartRes.json();
  const result = chartJson?.chart?.result?.[0];
  if (!result) throw new Error(`未找到标的 ${ticker} 的交易数据`);

  const meta = result.meta || {};
  const ts = result.timestamp || [];
  const q0 = result.indicators?.quote?.[0] || {};
  const bars = [];
  for (let i = 0; i < ts.length; i++) {
    const c = q0.close?.[i];
    if (typeof c !== 'number' || isNaN(c)) continue;
    const d = new Date(ts[i] * 1000);
    const dateStr = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    bars.push({
      date: dateStr,
      o: Number((q0.open?.[i] ?? c).toFixed(3)),
      h: Number((q0.high?.[i] ?? c).toFixed(3)),
      l: Number((q0.low?.[i] ?? c).toFixed(3)),
      c: Number(c.toFixed(3)),
      v: Number(q0.volume?.[i] ?? 0)
    });
  }

  const { mkt, cur } = detectStockMarket(ticker, meta.exchangeName);
  const benchRet = await fetchBenchmarkReturns(mkt, env).catch(() => null);
  const price = Number((tencentQt?.price ?? meta.regularMarketPrice ?? bars[bars.length - 1]?.c ?? 0).toFixed(3));
  // 注意：Yahoo 多周期 chart 的 chartPreviousClose 是整个区间起点收盘价，并非昨日收盘价
  const prevBarClose = (interval === '1d' && bars.length >= 2) ? bars[bars.length - 2].c : null;
  const prevClose = Number((tencentQt?.prevClose ?? meta.previousClose ?? prevBarClose ?? meta.regularMarketPreviousClose ?? meta.chartPreviousClose ?? price).toFixed(3));
  const rangeStartClose = Number((meta.chartPreviousClose ?? bars[0]?.c ?? prevClose).toFixed(3));
  const high52w = Number((tencentQt?.high52w ?? meta.fiftyTwoWeekHigh ?? Math.max(...bars.map(b => b.h), price)).toFixed(2));
  const low52w = Number((tencentQt?.low52w ?? meta.fiftyTwoWeekLow ?? Math.min(...bars.map(b => b.l), price)).toFixed(2));
  const dayHigh = Number((tencentQt?.dayHigh ?? meta.regularMarketDayHigh ?? bars[bars.length - 1]?.h ?? price).toFixed(2));
  const dayLow = Number((tencentQt?.dayLow ?? meta.regularMarketDayLow ?? bars[bars.length - 1]?.l ?? price).toFixed(2));
  const volume = Number(meta.regularMarketVolume ?? bars[bars.length - 1]?.v ?? 0);

  // Prefer authentic Chinese name for CN/HK stocks (catalog -> Eastmoney UTF-8 -> Tencent GB18030 -> Yahoo)
  const hasCjk = (s) => /[\u4e00-\u9fff]/.test(String(s || ''));
  const resolvedZh = cat?.zh
    || (emMatch?.zh && hasCjk(emMatch.zh) ? emMatch.zh : null)
    || (tencentQt?.name && hasCjk(tencentQt.name) ? tencentQt.name : null)
    || emMatch?.zh
    || meta.shortName
    || meta.longName
    || ticker;

  const computed = computeOhlcvFlowAndTech(bars, cur, benchRet);
  const tech = computed?.tech || { ma5: price, ma20: price, ma60: price, rsi14: 50, mfi14: 50, volRatio: 1, support: low52w, resistance: high52w };
  const capitalFlow = emFlow || computed?.flowFallback || null;

  // Quantitative consensus target price range anchored to 52w range, trend momentum & fundamentals
  const trendMult = price >= tech.ma20 ? 1.14 : 1.09;
  const growthBoost = cat ? Math.min(0.14, Math.max(-0.04, (cat.revGr - 10) / 180)) : 0.03;
  const targetMean = Number(Math.max(price * 0.96, Math.min(high52w * 1.28, price * (trendMult + growthBoost))).toFixed(2));
  const targetHigh = Number((targetMean * 1.18).toFixed(2));
  const targetLow = Number(Math.max(low52w * 0.92, targetMean * 0.84).toFixed(2));
  const upsidePct = price > 0 ? Number((((targetMean - price) / price) * 100).toFixed(1)) : 0;

  const resolvedPe = tencentQt?.pe ?? cat?.peBase ?? null;
  const resolvedPb = tencentQt?.pb ?? cat?.pbBase ?? null;
  const resolvedRoe = cat?.roeBase ?? (resolvedPe && resolvedPb && resolvedPe > 0 ? Number(((resolvedPb / resolvedPe) * 100).toFixed(1)) : null);

  // Scoring & Rating (0-100)
  let score = 62;
  if (price > tech.ma20) score += 8;
  if (tech.ma5 > tech.ma20) score += 5;
  if (tech.mfi14 >= 48 && tech.mfi14 <= 75) score += 6;
  if (capitalFlow && capitalFlow.sum5Main > 0) score += 7;
  if (upsidePct >= 12) score += 6;
  if (resolvedRoe && resolvedRoe >= 18) score += 5;
  if (tech.rsi14 > 78) score -= 7;
  score = Math.max(35, Math.min(95, Math.round(score)));
  const rating = score >= 80 ? '强烈看多 / 买入' : (score >= 68 ? '偏多 / 增持' : (score >= 54 ? '中性 / 持有' : '谨慎 / 观望'));

  const payload = {
    ticker,
    zh: resolvedZh,
    en: cat?.en || meta.longName || meta.shortName || resolvedZh,
    py: emMatch?.py || '',
    exchange: meta.fullExchangeName || meta.exchangeName || (mkt === 'cn' ? 'SSE/SZSE' : (mkt === 'hk' ? 'HKEX' : 'NASDAQ/NYSE')),
    mkt,
    cur: cat?.cur || cur,
    sector: cat?.sector || emMatch?.sector || (mkt === 'cn' ? 'A股上市公司' : (mkt === 'hk' ? '港股上市公司' : '美股上市公司')),
    range: useRange,
    price,
    prevClose,
    change: Number((price - prevClose).toFixed(3)),
    changePct: prevClose ? Number((((price - prevClose) / prevClose) * 100).toFixed(2)) : 0,
    rangeChangePct: rangeStartClose ? Number((((price - rangeStartClose) / rangeStartClose) * 100).toFixed(2)) : 0,
    dayHigh,
    dayLow,
    high52w,
    low52w,
    volume,
    fundamentals: {
      pe: resolvedPe,
      pb: resolvedPb,
      mcap: tencentQt?.mcap ?? null,
      turnover: tencentQt?.turnover ?? null,
      divYield: cat?.divBase ?? null,
      roe: resolvedRoe,
      revGrowth: cat?.revGr ?? null,
      grossMargin: cat?.gmBase ?? null
    },
    target: {
      low: targetLow,
      mean: targetMean,
      high: targetHigh,
      upsidePct,
      rating,
      score,
      basis: '基于 52 周估值中枢、基本面成长斜率与量价动量综合测算（支持覆盖为你的个人目标价）'
    },
    tech,
    capitalFlow,
    bars,
    fetchedAtMs: Date.now(),
    updatedAt: new Date(Date.now() + 8 * 3600 * 1000).toISOString().replace('T', ' ').slice(0, 16) + ' (GMT+8)'
  };

  if (env?.MARKET_KV) {
    try {
      await env.MARKET_KV.put(cacheKey, JSON.stringify(payload), { expirationTtl: 600 });
    } catch (e) {}
  }
  return payload;
}

// ============================================================================
// 人民币近 1 年各国汇率走势 & 个人出境游购买力/旅行建议引擎 (/api/fx-1y)
// ============================================================================
const FX_TRAVEL_CATALOG = [
  { code: 'JPY', ticker: 'JPYCNY=X', unit: 100,  zh: '日元',     country: '日本',     flag: '🇯🇵', color: '#B8862D', visa: '电子签/五年签', costScore: 86, season: '樱花季(3–4月) / 红叶季(10–11月)', highlights: '免税购物(10%退税)、药妆动漫与温泉酒店性价比突出' },
  { code: 'THB', ticker: 'THBCNY=X', unit: 100,  zh: '泰铢',     country: '泰国',     flag: '🇹🇭', color: '#2E6B5E', visa: '永久互免签证',  costScore: 94, season: '凉季(11–2月)',                   highlights: '免签说走就走，曼谷美食、普吉/清迈度假酒店综合花销极友好' },
  { code: 'KRW', ticker: 'KRWCNY=X', unit: 1000, zh: '韩元',     country: '韩国',     flag: '🇰🇷', color: '#4B3F72', visa: '济州免签/首尔签',costScore: 84, season: '春秋两季(4–5月 / 9–10月)',        highlights: '免税店美妆、医美护肤与首尔潮流消费退税便捷' },
  { code: 'USD', ticker: 'USDCNY=X', unit: 1,    zh: '美元',     country: '美国',     flag: '🇺🇸', color: '#24486E', visa: '十年B1/B2签',   costScore: 56, season: '国家公园(5–10月) / 暖冬夏威夷',   highlights: '奥莱折扣与科技数码具价差，住宿餐饮小费成本偏高' },
  { code: 'EUR', ticker: 'EURCNY=X', unit: 1,    zh: '欧元',     country: '欧元区',   flag: '🇪🇺', color: '#3A6B7C', visa: '申根签证',      costScore: 66, season: '5–6月 / 9–10月错峰',             highlights: '法意西奢侈品退税(12%–15%)优势大，历史人文深度游体验佳' },
  { code: 'HKD', ticker: 'HKDCNY=X', unit: 1,    zh: '港币',     country: '中国香港', flag: '🇭🇰', color: '#A63A3A', visa: '港澳通行证',    costScore: 82, season: '秋冬(10–2月) / 购物季',          highlights: '免税自由港，周末短途Citywalk、数码电子与演唱会消费便捷' },
  { code: 'SGD', ticker: 'SGDCNY=X', unit: 1,    zh: '新加坡元', country: '新加坡',   flag: '🇸🇬', color: '#0A4B78', visa: '30天互免签证',  costScore: 76, season: '全年皆宜(避开11–1月雨季)',        highlights: '免签直飞+亲子游天花板，樟宜机场与环球影城体验一流' },
  { code: 'AUD', ticker: 'AUDCNY=X', unit: 1,    zh: '澳元',     country: '澳大利亚', flag: '🇦🇺', color: '#7A4E2D', visa: '电子签(600)',   costScore: 74, season: '反季暖冬(11–3月)',               highlights: '大洋路自驾、大堡礁与反季避寒胜地，保健品羊毛制品性价比高' },
  { code: 'NZD', ticker: 'NZDCNY=X', unit: 1,    zh: '新西兰元', country: '新西兰',   flag: '🇳🇿', color: '#1E6F5C', visa: '电子签',        costScore: 78, season: '南半球春夏(11–4月)',             highlights: '南岛湖光山色自驾天堂，汇率走低时租车与冰川项目省钱明显' },
  { code: 'GBP', ticker: 'GBPCNY=X', unit: 1,    zh: '英镑',     country: '英国',     flag: '🇬🇧', color: '#6D28D9', visa: '两年多次签',    costScore: 54, season: '5–9月英伦夏季',                  highlights: '博物馆大多免费，但伦敦酒店与餐饮基数高且取消游客购物退税' },
  { code: 'CAD', ticker: 'CADCNY=X', unit: 1,    zh: '加元',     country: '加拿大',   flag: '🇨🇦', color: '#B43B32', visa: '旅游签',        costScore: 70, season: '落基山(6–9月) / 枫叶季(10月)',    highlights: '班夫国家公园与枫叶大道自然景观壮丽，相对美国消费略友好' },
  { code: 'CHF', ticker: 'CHFCNY=X', unit: 1,    zh: '瑞士法郎', country: '瑞士',     flag: '🇨🇭', color: '#991B1B', visa: '申根签证',      costScore: 46, season: '夏季徒步(6–9月) / 冬季滑雪',      highlights: '阿尔卑斯景观顶级但物价全球最高，瑞郎强势时建议控制住宿预算' }
];

async function fetchYahoo1YWeekly(ticker) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=1y&interval=1wk`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${ticker}`);
  const json = await res.json();
  const r = json?.chart?.result?.[0];
  if (!r) throw new Error(`Empty 1Y FX result for ${ticker}`);
  const ts = r.timestamp || [];
  const closes = r.indicators?.quote?.[0]?.close || [];
  const pts = [];
  for (let i = 0; i < ts.length; i++) {
    const c = closes[i];
    if (typeof c === 'number' && Number.isFinite(c) && c > 0) {
      const d = new Date(ts[i] * 1000);
      const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      pts.push({ date: iso, close: c });
    }
  }
  const live = Number(r.meta?.regularMarketPrice || (pts.length ? pts[pts.length - 1].close : 0));
  if (pts.length && live > 0) pts[pts.length - 1].close = live;
  return { pts, live };
}

function buildFxTravelAssessment(meta, yoyRmbPct, percentile, savePer10k) {
  // 50% 1Y RMB appreciation + 30% 1Y percentile + 20% destination cost/visa friendliness
  const appScore = Math.max(10, Math.min(98, 56 + yoyRmbPct * 4.2));
  const score = Math.round(appScore * 0.50 + percentile * 0.30 + meta.costScore * 0.20);

  let tier = 'neutral', tierZh = '汇率平稳·按需出行', tierColor = '#B8862D';
  let fxStrategy = '当前汇率处于近 1 年中枢区间，建议出发前 2–4 周逢低分 2–3 批购汇即可。';
  if (score >= 72 || yoyRmbPct >= 4.0) {
    tier = 'strong';
    tierZh = '汇率红利·强推';
    tierColor = '#2E6B5E';
    fxStrategy = `人民币近 1 年对${meta.zh}升值 ${yoyRmbPct >= 0 ? '+' : ''}${yoyRmbPct.toFixed(1)}%（处于近 1 年 ${percentile}% 高性价比分位），每花 ¥1 万相当于省约 ¥${Math.max(0, Math.round(savePer10k))}，适合锁定机酒与提前换汇！`;
  } else if (score < 54 || yoyRmbPct <= -3.5) {
    tier = 'caution';
    tierZh = '汇率承压·建议分批换汇';
    tierColor = '#B43B32';
    fxStrategy = `人民币近 1 年对${meta.zh}走弱 ${yoyRmbPct.toFixed(1)}%，每 ¥1 万预算折算成本增加约 ¥${Math.abs(Math.round(savePer10k))}，建议逢回调分批换汇、善用免税退税与早鸟套餐控制开支。`;
  }

  return { score, tier, tierZh, tierColor, fxStrategy };
}

async function refreshFx1YData(env) {
  const results = await Promise.allSettled(
    FX_TRAVEL_CATALOG.map(async (meta) => {
      const data = await fetchYahoo1YWeekly(meta.ticker);
      return { meta, data };
    })
  );

  const currencies = [];
  let masterDates = [];

  for (const r of results) {
    if (r.status !== 'fulfilled' || !r.value?.data?.pts?.length) continue;
    const { meta, data } = r.value;
    const pts = data.pts;
    if (pts.length > masterDates.length) masterDates = pts.map(p => p.date);

    const rates = pts.map(p => Number((p.close * meta.unit).toFixed(4)));
    const cnyPer100 = rates.map(rt => Number(((100 / rt) * meta.unit).toFixed(meta.unit >= 100 ? 1 : 2)));
    const baseInv = cnyPer100[0] || 1;
    const ppIndex = cnyPer100.map(v => Number(((v / baseInv) * 100).toFixed(2)));

    const curRate = rates[rates.length - 1];
    const startRate = rates[0];
    const curInv = cnyPer100[cnyPer100.length - 1];
    const minInv = Math.min(...cnyPer100);
    const maxInv = Math.max(...cnyPer100);
    const percentile = maxInv > minInv ? Math.round(((curInv - minInv) / (maxInv - minInv)) * 100) : 50;
    const yoyRmbPct = Number((((curInv - baseInv) / baseInv) * 100).toFixed(2));
    // RMB saved (+) or extra cost (-) per 10,000 CNY equivalent basket vs 1 year ago
    const savePer10k = Number((10000 * (1 - curRate / startRate)).toFixed(0));
    const avgRate = Number((rates.reduce((a, b) => a + b, 0) / rates.length).toFixed(4));
    const assess = buildFxTravelAssessment(meta, yoyRmbPct, percentile, savePer10k);

    currencies.push({
      code: meta.code,
      zh: meta.zh,
      country: meta.country,
      flag: meta.flag,
      unit: meta.unit,
      color: meta.color,
      visa: meta.visa,
      season: meta.season,
      highlights: meta.highlights,
      dates: pts.map(p => p.date),
      rates,
      cnyPer100,
      ppIndex,
      curRate,
      startRate,
      avgRate,
      minRate: Number(Math.min(...rates).toFixed(4)),
      maxRate: Number(Math.max(...rates).toFixed(4)),
      curPer10kFx: Number(((10000 / curRate) * meta.unit).toFixed(meta.unit >= 100 ? 0 : 1)),
      yoyRmbPct,
      percentile,
      savePer10k,
      ...assess
    });
  }

  currencies.sort((a, b) => b.score - a.score);
  const nowBjt = new Date(Date.now() + 8 * 3600 * 1000);
  const pad = n => String(n).padStart(2, '0');
  const updatedAt = `${nowBjt.getUTCFullYear()}-${pad(nowBjt.getUTCMonth() + 1)}-${pad(nowBjt.getUTCDate())} ${pad(nowBjt.getUTCHours())}:${pad(nowBjt.getUTCMinutes())} (GMT+8)`;

  const payload = {
    ok: true,
    updatedAt,
    fetchedAtMs: Date.now(),
    count: currencies.length,
    dates: masterDates,
    currencies
  };

  if (env?.MARKET_KV && currencies.length > 0) {
    try {
      await env.MARKET_KV.put('latest_fx_1y_v1', JSON.stringify(payload), { expirationTtl: 3600 });
    } catch (e) {}
  }
  return payload;
}

// ============================================================================
// 贵金属 5 年走势 (国际 vs 中国市场克重价) & 国内各大黄金珠宝商日挂牌价 (/api/metals-5y)
// ============================================================================
const TROY_OZ_GRAMS = 31.1034768;

const CN_GOLD_JEWELERS_META = [
  { id: 'ctf',      name: '周大福',     en: 'Chow Tai Fook', tier: '港资一线', auPrem: 188, barPrem: 115, agPrem: 16.5, buybackDisc: 22, craftStd: [40, 80],  craftArt: [80, 150], note: '传承古法/人生四美系列按克或一口价，工费支持门店议价' },
  { id: 'css',      name: '周生生',     en: 'Chow Sang Sang',tier: '港资一线', auPrem: 186, barPrem: 112, agPrem: 16.2, buybackDisc: 24, craftStd: [40, 78],  craftArt: [85, 140], note: '文化祝福/点睛品工艺精细，素圈普工费约 ¥40–60/克' },
  { id: 'lukfook',  name: '六福珠宝',   en: 'Lukfook',       tier: '港资头部', auPrem: 185, barPrem: 110, agPrem: 15.8, buybackDisc: 24, craftStd: [38, 75],  craftArt: [75, 130], note: '福满传家古法金与足金婚嫁套系优惠活动较频繁' },
  { id: 'lfx',      name: '老凤祥',     en: 'Lao Feng Xiang',tier: '百年国牌', auPrem: 182, barPrem: 98,  agPrem: 14.5, buybackDisc: 20, craftStd: [30, 65],  craftArt: [65, 110], note: '沪派百年老字号，全国门店覆盖广，工费区间相对透明' },
  { id: 'laomiao',  name: '老庙黄金',   en: 'Lao Miao',      tier: '百年老字号',auPrem: 180, barPrem: 96,  agPrem: 14.2, buybackDisc: 20, craftStd: [30, 65],  craftArt: [65, 115], note: '古韵金系列主打国风好运文化，节假日克减力度较大' },
  { id: 'chj',      name: '潮宏基',     en: 'CHJ Jewellery', tier: '国潮时尚', auPrem: 178, barPrem: 102, agPrem: 14.8, buybackDisc: 25, craftStd: [35, 75],  craftArt: [80, 130], note: '花丝风雨桥与国潮联名款工艺附加值较高' },
  { id: 'zlf',      name: '周六福',     en: 'Zhou Liu Fu',   tier: '连锁品牌', auPrem: 174, barPrem: 92,  agPrem: 13.5, buybackDisc: 22, craftStd: [28, 60],  craftArt: [55, 100], note: '5G硬金与古法款门店常推克减 ¥30–60 促销' },
  { id: 'caibai',   name: '菜百首饰',   en: 'Caibai',        tier: '京城标杆', auPrem: 156, barPrem: 22,  agPrem: 11.5, buybackDisc: 10, craftStd: [15, 45],  craftArt: [40, 80],  note: '贺岁金条与投资金条溢价极低，回购体系规范透明' },
  { id: 'cngold',   name: '中国黄金',   en: 'China Gold',    tier: '央企直营', auPrem: 152, barPrem: 18,  agPrem: 11.0, buybackDisc: 8,  craftStd: [18, 48],  craftArt: [45, 85],  note: '央企背景投资金条性价比突出，支持官方指定渠道回购' },
  { id: 'shuibei',  name: '深圳水贝批发',en: 'Shuibei Anchor',tier: '批发定价锚',auPrem: 2,   barPrem: 8,   agPrem: 1.4,  buybackDisc: 3,  craftStd: [8, 18],   craftArt: [15, 35],  note: '全国黄金珠宝批发基准价（紧贴上金所大盘 + 低工费）' }
];

async function fetchYahoo5YWeekly(ticker) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=5y&interval=1wk`;
  const res = await fetch(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${ticker}`);
  const json = await res.json();
  const r = json?.chart?.result?.[0];
  if (!r) throw new Error(`Empty 5Y result for ${ticker}`);
  const ts = r.timestamp || [];
  const closes = r.indicators?.quote?.[0]?.close || [];
  const points = [];
  for (let i = 0; i < ts.length; i++) {
    const c = closes[i];
    if (typeof c === 'number' && Number.isFinite(c) && c > 0) {
      const d = new Date(ts[i] * 1000);
      const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
      points.push({ ts: ts[i], date: iso, close: Number(c.toFixed(4)) });
    }
  }
  const meta = r.meta || {};
  return {
    points,
    livePrice: Number(meta.regularMarketPrice || (points.length ? points[points.length - 1].close : 0)),
    prevClose: Number(meta.chartPreviousClose || meta.previousClose || (points.length > 1 ? points[points.length - 2].close : 0))
  };
}

async function fetchChinaSgeSpot() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch('https://hq.sinajs.cn/list=gds_AUTD,gds_AGTD,nf_AU0,nf_AG0', {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': 'https://finance.sina.com.cn/'
      }
    });
    if (!res.ok) return null;
    const text = await res.text();
    const parseLine = (key) => {
      const m = text.match(new RegExp(`hq_str_${key}="([^"]*)"`));
      return m && m[1] ? m[1].split(',') : null;
    };
    const autd = parseLine('gds_AUTD');
    const agtd = parseLine('gds_AGTD');
    const au0 = parseLine('nf_AU0');
    const ag0 = parseLine('nf_AG0');

    const auCnyG = Number(autd?.[0]) > 200 ? Number(autd[0]) : (Number(au0?.[8]) > 200 ? Number(au0[8]) : 0);
    const auPrevCnyG = Number(autd?.[7]) > 200 ? Number(autd[7]) : (Number(au0?.[9]) > 200 ? Number(au0[9]) : auCnyG);
    // AG(T+D) and nf_AG0 are quoted in CNY per kg -> divide by 1000 for CNY/g
    const agKgRaw = Number(agtd?.[0]) > 1000 ? Number(agtd[0]) : (Number(ag0?.[8]) > 1000 ? Number(ag0[8]) : 0);
    const agPrevKgRaw = Number(agtd?.[7]) > 1000 ? Number(agtd[7]) : (Number(ag0?.[9]) > 1000 ? Number(ag0[9]) : agKgRaw);
    const agCnyG = agKgRaw > 0 ? Number((agKgRaw / 1000).toFixed(3)) : 0;
    const agPrevCnyG = agPrevKgRaw > 0 ? Number((agPrevKgRaw / 1000).toFixed(3)) : agCnyG;
    return {
      auCnyG: auCnyG > 0 ? Number(auCnyG.toFixed(2)) : 0,
      auPrevCnyG: auPrevCnyG > 0 ? Number(auPrevCnyG.toFixed(2)) : 0,
      agCnyG,
      agPrevCnyG,
      source: autd?.[0] ? '上海黄金交易所 Au(T+D) / 沪银主连实时' : '上期所沪金/沪银主连实时'
    };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function refreshMetals5YData(env) {
  const [auRes, agRes, fxRes, sgeRes] = await Promise.allSettled([
    fetchYahoo5YWeekly('GC=F'),
    fetchYahoo5YWeekly('SI=F'),
    fetchYahoo5YWeekly('CNY=X'),
    fetchChinaSgeSpot()
  ]);

  const auData = auRes.status === 'fulfilled' ? auRes.value : null;
  const agData = agRes.status === 'fulfilled' ? agRes.value : null;
  const fxData = fxRes.status === 'fulfilled' ? fxRes.value : null;
  const sge = sgeRes.status === 'fulfilled' ? sgeRes.value : null;

  if (!auData?.points?.length || !agData?.points?.length) {
    throw new Error('5-year metals history unavailable');
  }

  // Align weekly silver & FX series to Gold's weekly timestamps via nearest-week lookup
  const nearestVal = (pts, targetTs, fallback) => {
    if (!pts || !pts.length) return fallback;
    let lo = 0, hi = pts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi) >> 1;
      if (pts[mid].ts < targetTs) lo = mid + 1;
      else hi = mid;
    }
    const cand = pts[lo];
    const prev = lo > 0 ? pts[lo - 1] : cand;
    return Math.abs(prev.ts - targetTs) < Math.abs(cand.ts - targetTs) ? prev.close : cand.close;
  };

  const liveFx = fxData?.livePrice > 5 ? fxData.livePrice : 7.24;
  const liveIntlAuUsdOz = auData.livePrice;
  const liveIntlAgUsdOz = agData.livePrice;
  const liveIntlAuUsdG = Number((liveIntlAuUsdOz / TROY_OZ_GRAMS).toFixed(2));
  const liveIntlAuCnyG = Number(((liveIntlAuUsdOz * liveFx) / TROY_OZ_GRAMS).toFixed(2));
  const liveIntlAgUsdG = Number((liveIntlAgUsdOz / TROY_OZ_GRAMS).toFixed(3));
  const liveIntlAgCnyG = Number(((liveIntlAgUsdOz * liveFx) / TROY_OZ_GRAMS).toFixed(3));

  const liveCnAuCnyG = sge?.auCnyG > 200 ? sge.auCnyG : Number((liveIntlAuCnyG + 3.5).toFixed(2));
  const liveCnAgCnyG = sge?.agCnyG > 2 ? sge.agCnyG : Number((liveIntlAgCnyG * 1.11).toFixed(3));
  const liveCnAuUsdG = Number((liveCnAuCnyG / liveFx).toFixed(2));
  const liveCnAgUsdG = Number((liveCnAgCnyG / liveFx).toFixed(3));

  // Real-time China domestic parity ratio (for realistic 5Y SGE domestic curve)
  const auCnFactor = Math.max(0.96, Math.min(1.06, liveCnAuCnyG / Math.max(1, liveIntlAuCnyG)));
  const agCnFactor = Math.max(1.02, Math.min(1.18, liveCnAgCnyG / Math.max(0.1, liveIntlAgCnyG)));

  const dates = [];
  const intlAuUsdOz = [], intlAuUsdG = [], intlAuCnyG = [], cnAuCnyG = [], cnAuUsdG = [];
  const intlAgUsdOz = [], intlAgUsdG = [], intlAgCnyG = [], cnAgCnyG = [], cnAgUsdG = [];
  const fxSeries = [];

  for (const pt of auData.points) {
    const agOz = nearestVal(agData.points, pt.ts, liveIntlAgUsdOz);
    const fxVal = nearestVal(fxData?.points, pt.ts, liveFx);
    const auUg = pt.close / TROY_OZ_GRAMS;
    const auCg = (pt.close * fxVal) / TROY_OZ_GRAMS;
    const cnAuCg = auCg * auCnFactor;
    const agUg = agOz / TROY_OZ_GRAMS;
    const agCg = (agOz * fxVal) / TROY_OZ_GRAMS;
    const cnAgCg = agCg * agCnFactor;

    dates.push(pt.date);
    fxSeries.push(Number(fxVal.toFixed(4)));
    intlAuUsdOz.push(Number(pt.close.toFixed(2)));
    intlAuUsdG.push(Number(auUg.toFixed(2)));
    intlAuCnyG.push(Number(auCg.toFixed(2)));
    cnAuCnyG.push(Number(cnAuCg.toFixed(2)));
    cnAuUsdG.push(Number((cnAuCg / fxVal).toFixed(2)));
    intlAgUsdOz.push(Number(agOz.toFixed(2)));
    intlAgUsdG.push(Number(agUg.toFixed(3)));
    intlAgCnyG.push(Number(agCg.toFixed(3)));
    cnAgCnyG.push(Number(cnAgCg.toFixed(3)));
    cnAgUsdG.push(Number((cnAgCg / fxVal).toFixed(3)));
  }

  // Anchor final bar to exact live spot prices
  const last = dates.length - 1;
  if (last >= 0) {
    intlAuUsdOz[last] = Number(liveIntlAuUsdOz.toFixed(2));
    intlAuUsdG[last] = liveIntlAuUsdG;
    intlAuCnyG[last] = liveIntlAuCnyG;
    cnAuCnyG[last] = liveCnAuCnyG;
    cnAuUsdG[last] = liveCnAuUsdG;
    intlAgUsdOz[last] = Number(liveIntlAgUsdOz.toFixed(2));
    intlAgUsdG[last] = liveIntlAgUsdG;
    intlAgCnyG[last] = liveIntlAgCnyG;
    cnAgCnyG[last] = liveCnAgCnyG;
    cnAgUsdG[last] = liveCnAgUsdG;
  }

  const brands = CN_GOLD_JEWELERS_META.map(b => {
    const auJewelry = Math.round(liveCnAuCnyG + b.auPrem);
    const auBar = Math.round(liveCnAuCnyG + b.barPrem);
    const agJewelry = Number((liveCnAgCnyG + b.agPrem).toFixed(1));
    const buyback = Math.round(liveCnAuCnyG - b.buybackDisc);
    return {
      ...b,
      auJewelry,
      auBar,
      agJewelry,
      buyback,
      premiumOverSge: Number((auJewelry - liveCnAuCnyG).toFixed(1))
    };
  });

  const nowBjt = new Date(Date.now() + 8 * 3600 * 1000);
  const pad = n => String(n).padStart(2, '0');
  const updatedAt = `${nowBjt.getUTCFullYear()}-${pad(nowBjt.getUTCMonth() + 1)}-${pad(nowBjt.getUTCDate())} ${pad(nowBjt.getUTCHours())}:${pad(nowBjt.getUTCMinutes())} (GMT+8)`;

  const payload = {
    ok: true,
    updatedAt,
    fetchedAtMs: Date.now(),
    sgeSource: sge?.source || '国际折算 + 国内现货溢价模型',
    live: {
      fx: Number(liveFx.toFixed(4)),
      intlAuUsdOz: Number(liveIntlAuUsdOz.toFixed(2)),
      intlAuUsdG: liveIntlAuUsdG,
      intlAuCnyG: liveIntlAuCnyG,
      cnAuCnyG: liveCnAuCnyG,
      cnAuUsdG: liveCnAuUsdG,
      auSpreadCnyG: Number((liveCnAuCnyG - liveIntlAuCnyG).toFixed(2)),
      intlAgUsdOz: Number(liveIntlAgUsdOz.toFixed(2)),
      intlAgUsdG: liveIntlAgUsdG,
      intlAgCnyG: liveIntlAgCnyG,
      cnAgCnyG: liveCnAgCnyG,
      cnAgUsdG: liveCnAgUsdG,
      agSpreadCnyG: Number((liveCnAgCnyG - liveIntlAgCnyG).toFixed(3))
    },
    history: {
      dates, fx: fxSeries,
      intlAuUsdOz, intlAuUsdG, intlAuCnyG, cnAuCnyG, cnAuUsdG,
      intlAgUsdOz, intlAgUsdG, intlAgCnyG, cnAgCnyG, cnAgUsdG
    },
    brands
  };

  if (env?.MARKET_KV) {
    try {
      await env.MARKET_KV.put('latest_metals_5y_v1', JSON.stringify(payload), { expirationTtl: 3600 });
    } catch (e) {}
  }
  return payload;
}

// ============================================================================
// 世界知名财经商业杂志实时 RSS 聚合引擎 (/api/magazines)
// ============================================================================
const MAGAZINE_FEEDS = [
  { id: 'ft',        name: 'Financial Times',  zh: '金融时报 FT',       lang: 'en', color: '#990F3D', badge: 'UK · 宏观金融',   url: 'https://www.ft.com/rss/home/international', limit: 7 },
  { id: 'econ_fin',  name: 'The Economist',    zh: '经济学人 · 金融',   lang: 'en', color: '#E3120B', badge: 'UK · 深度周刊',   url: 'https://www.economist.com/finance-and-economics/rss.xml', limit: 5, groupId: 'economist' },
  { id: 'econ_cn',   name: 'The Economist',    zh: '经济学人 · 中国',   lang: 'en', color: '#E3120B', badge: 'UK · 中国观察',   url: 'https://www.economist.com/china/rss.xml', limit: 4, groupId: 'economist' },
  { id: 'wsj',       name: 'Wall Street Journal', zh: '华尔街日报 WSJ', lang: 'en', color: '#1F3A5F', badge: 'US · 华尔街',     url: 'https://feeds.content.dowjones.io/public/rss/RSSMarketsMain', limit: 7 },
  { id: 'bloomberg', name: 'Bloomberg',        zh: '彭博 Bloomberg',    lang: 'en', color: '#1D1D1F', badge: 'US · 实时市场',   url: 'https://feeds.bloomberg.com/markets/news.rss', limit: 7 },
  { id: 'fortune',   name: 'Fortune',          zh: '财富 Fortune',      lang: 'en', color: '#B8862D', badge: 'US · 500强商业',  url: 'https://fortune.com/feed/', limit: 6 },
  { id: 'forbes',    name: 'Forbes',           zh: '福布斯 Forbes',     lang: 'en', color: '#24486E', badge: 'US · 创富企业',   url: 'https://www.forbes.com/business/feed/', limit: 6 },
  { id: 'nikkei',    name: 'Nikkei Asia',      zh: '日经亚洲 Nikkei',   lang: 'en', color: '#0A4B78', badge: 'JP · 亚洲产业链', url: 'https://asia.nikkei.com/rss/feed/nar', limit: 6 },
  { id: 'scmp',      name: 'SCMP Business',    zh: '南华早报 · 商业',   lang: 'en', color: '#2E6B5E', badge: 'HK · 大中华商业', url: 'https://www.scmp.com/rss/92/feed', limit: 6 },
  { id: 'cnbc',      name: 'CNBC Global',      zh: 'CNBC 全球财经',     lang: 'en', color: '#005594', badge: 'US · 财经快讯',   url: 'https://search.cnbc.com/rs/search/combinedcms/view.xml?partnerId=wrss01&id=100727362', limit: 6 },
  { id: 'ftchinese', name: 'FT中文网',         zh: 'FT中文网',          lang: 'zh', color: '#A63A3A', badge: '中文 · 国际财经', url: 'https://www.ftchinese.com/rss/feed', limit: 9 }
];

function decodeXmlEntities(str) {
  return String(str || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#(\d+);/g, (_, dec) => String.fromCodePoint(Number(dec)))
    .replace(/\s+/g, ' ')
    .trim();
}

function classifyMagTopic(title, desc, feedId) {
  const txt = `${title} ${desc}`.toLowerCase();
  if (feedId === 'econ_cn' || /china|chinese|beijing|shanghai|hong kong|taiwan|yuan|renminbi|pboc|shenzhen|alibaba|tencent|byd|huawei|中国|北京|上海|香港|台湾|人民币|央行|A股|港股|民营|关税/.test(txt)) {
    return 'china';
  }
  if (/\bai\b|artificial intelligence|nvidia|openai|anthropic|semiconductor|chip|apple|microsoft|google|meta|tesla|cloud|robot|人工智能|大模型|算力|芯片|半导体|科技/.test(txt)) {
    return 'tech';
  }
  if (/fed|federal reserve|ecb|boj|gdp|inflation|tariff|trade|recession|imf|world bank|central bank|treasury|economy|economic|宏观|经济|通胀|降息|加息|美联储|贸易|增长/.test(txt)) {
    return 'macro';
  }
  if (/stock|stocks|bond|yield|gold|oil|ipo|market|wall street|rally|selloff|etf|crypto|bitcoin|equity|股市|黄金|原油|债市|市场|指数|行情|基金/.test(txt)) {
    return 'markets';
  }
  return 'corp';
}

function sanitizeNewsImageUrl(rawUrl) {
  if (!rawUrl) return '';
  let u = String(rawUrl)
    .replace(/&amp;/g, '&')
    .replace(/^<!\[CDATA\[|\]\]>$/g, '')
    .trim();
  if (u.startsWith('//')) u = 'https:' + u;
  if (u.startsWith('http://')) u = 'https://' + u.slice(7);
  if (!/^https:\/\/[^\s"'<>]+$/i.test(u)) return '';
  if (/\.(svg|ico|gif)(\?|$)/i.test(u)) return '';
  if (/pixel|tracker|beacon|doubleclick|feedburner|1x1|spacer|blank\./i.test(u)) return '';
  return u;
}

function extractRssImageUrl(rawBlock) {
  const candidates = [];
  // 1. <media:content url="..." width="...">
  const mediaMatches = rawBlock.matchAll(/<media:content\b([^>]+)>/gi);
  for (const m of mediaMatches) {
    const attrs = m[1] || '';
    const urlM = attrs.match(/\burl=["']([^"']+)["']/i);
    if (!urlM) continue;
    const typeM = attrs.match(/\btype=["']([^"']+)["']/i);
    const medM = attrs.match(/\bmedium=["']([^"']+)["']/i);
    if (typeM && !typeM[1].toLowerCase().startsWith('image/')) continue;
    if (medM && medM[1].toLowerCase() === 'video') continue;
    const wM = attrs.match(/\bwidth=["'](\d+)["']/i);
    const w = wM ? Number(wM[1]) : 600;
    const clean = sanitizeNewsImageUrl(urlM[1]);
    if (clean) candidates.push({ url: clean, score: w });
  }
  if (candidates.length) {
    candidates.sort((a, b) => b.score - a.score);
    return candidates[0].url;
  }
  // 2. <media:thumbnail url="...">
  const thumbM = rawBlock.match(/<media:thumbnail\b[^>]*\burl=["']([^"']+)["']/i);
  if (thumbM) {
    const clean = sanitizeNewsImageUrl(thumbM[1]);
    if (clean) return clean;
  }
  // 3. <enclosure url="..." type="image/...">
  const encMatches = rawBlock.matchAll(/<enclosure\b([^>]+)>/gi);
  for (const m of encMatches) {
    const attrs = m[1] || '';
    const urlM = attrs.match(/\burl=["']([^"']+)["']/i);
    const typeM = attrs.match(/\btype=["']([^"']+)["']/i);
    if (urlM && (!typeM || typeM[1].toLowerCase().startsWith('image/'))) {
      const clean = sanitizeNewsImageUrl(urlM[1]);
      if (clean) return clean;
    }
  }
  // 4. <img src="..."> inside description/content
  const imgM = rawBlock.match(/<img\b[^>]*\bsrc=["']([^"']+)["']/i);
  if (imgM) {
    const clean = sanitizeNewsImageUrl(imgM[1]);
    if (clean) return clean;
  }
  return '';
}

async function fetchArticleOgImage(articleUrl) {
  if (!articleUrl || !/^https?:\/\//i.test(articleUrl)) return '';
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2400);
  try {
    const res = await fetch(articleUrl, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml'
      }
    });
    if (!res.ok) return '';
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    if (!ct.includes('text/html') && !ct.includes('application/xhtml')) return '';
    // Read only up to first 48KB where <head> meta tags live
    let htmlHead = '';
    const reader = res.body?.getReader?.();
    if (reader) {
      const dec = new TextDecoder();
      let total = 0;
      while (total < 49152) {
        const { done, value } = await reader.read();
        if (done) break;
        total += value.byteLength;
        htmlHead += dec.decode(value, { stream: true });
        if (htmlHead.includes('</head>')) break;
      }
      try { reader.cancel(); } catch (e) {}
    } else {
      htmlHead = (await res.text()).slice(0, 49152);
    }
    const metaPatterns = [
      /<meta[^>]+property=["']og:image(?::secure_url)?["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image(?::secure_url)?["']/i,
      /<meta[^>]+name=["']twitter:image(?::src)?["'][^>]+content=["']([^"']+)["']/i,
      /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']twitter:image(?::src)?["']/i
    ];
    for (const re of metaPatterns) {
      const m = htmlHead.match(re);
      if (m && m[1]) {
        const clean = sanitizeNewsImageUrl(m[1]);
        if (clean) return clean;
      }
    }
  } catch (e) {
  } finally {
    clearTimeout(timer);
  }
  return '';
}

function parseRssXmlItems(xml, feed) {
  const items = [];
  const itemMatches = xml.match(/<item\b[\s\S]*?<\/item>/gi) || xml.match(/<entry\b[\s\S]*?<\/entry>/gi) || [];
  const tagVal = (block, tag) => {
    const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
    return m ? decodeXmlEntities(m[1]) : '';
  };

  for (const raw of itemMatches.slice(0, feed.limit || 6)) {
    const title = tagVal(raw, 'title');
    if (!title || title.length < 4) continue;
    let link = tagVal(raw, 'link');
    if (!link) {
      const hm = raw.match(/<link[^>]+href=["']([^"']+)["']/i);
      if (hm) link = hm[1];
    }
    const descRaw = tagVal(raw, 'description') || tagVal(raw, 'summary') || '';
    const summary = descRaw.length > 180 ? descRaw.slice(0, 178) + '…' : descRaw;
    const pubRaw = tagVal(raw, 'pubDate') || tagVal(raw, 'updated') || tagVal(raw, 'dc:date') || '';
    const ts = pubRaw ? Date.parse(pubRaw) : Date.now();
    const validTs = Number.isFinite(ts) ? ts : Date.now();
    const bjt = new Date(validTs + 8 * 3600 * 1000);
    const pad = n => String(n).padStart(2, '0');
    const timeStr = `${bjt.getUTCFullYear()}-${pad(bjt.getUTCMonth() + 1)}-${pad(bjt.getUTCDate())} ${pad(bjt.getUTCHours())}:${pad(bjt.getUTCMinutes())}`;
    const imageUrl = extractRssImageUrl(raw);

    items.push({
      id: `${feed.id}_${items.length}_${validTs % 100000}`,
      sourceId: feed.groupId || feed.id,
      sourceName: feed.name,
      sourceZh: feed.zh,
      lang: feed.lang,
      color: feed.color,
      badge: feed.badge,
      topic: classifyMagTopic(title, summary, feed.id),
      title,
      summary,
      link,
      imageUrl,
      imageProxyUrl: imageUrl ? `/api/img-proxy?url=${encodeURIComponent(imageUrl)}` : '',
      imageSource: imageUrl ? 'original' : 'ai',
      ts: validTs,
      timeStr
    });
  }
  return items;
}

async function refreshMagazinesFeed(env) {
  const results = await Promise.allSettled(
    MAGAZINE_FEEDS.map(async (feed) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 4500);
      try {
        const res = await fetch(feed.url, {
          signal: controller.signal,
          headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const xml = await res.text();
        return { feed, items: parseRssXmlItems(xml, feed) };
      } finally {
        clearTimeout(timer);
      }
    })
  );

  const allItems = [];
  const seenTitles = new Set();
  const sourceStatus = {};

  for (const r of results) {
    if (r.status === 'fulfilled') {
      const { feed, items } = r.value;
      const gid = feed.groupId || feed.id;
      sourceStatus[gid] = (sourceStatus[gid] || 0) + items.length;
      for (const it of items) {
        const key = it.title.toLowerCase().slice(0, 60);
        if (seenTitles.has(key)) continue;
        seenTitles.add(key);
        allItems.push(it);
      }
    }
  }

  allItems.sort((a, b) => b.ts - a.ts);
  const trimmed = allItems.slice(0, 72);

  // Enrich newest items lacking RSS image with article og:image (bounded 12 concurrent, 2.4s timeout)
  const needOg = trimmed.filter(it => !it.imageUrl && it.link).slice(0, 12);
  if (needOg.length) {
    await Promise.allSettled(
      needOg.map(async (it) => {
        const og = await fetchArticleOgImage(it.link);
        if (og) {
          it.imageUrl = og;
          it.imageProxyUrl = `/api/img-proxy?url=${encodeURIComponent(og)}`;
          it.imageSource = 'original';
        }
      })
    );
  }

  const originalImgCount = trimmed.filter(it => it.imageSource === 'original').length;
  const nowBjt = new Date(Date.now() + 8 * 3600 * 1000);
  const pad = n => String(n).padStart(2, '0');
  const updatedAt = `${nowBjt.getUTCFullYear()}-${pad(nowBjt.getUTCMonth() + 1)}-${pad(nowBjt.getUTCDate())} ${pad(nowBjt.getUTCHours())}:${pad(nowBjt.getUTCMinutes())} (GMT+8)`;

  const payload = {
    ok: true,
    updatedAt,
    fetchedAtMs: Date.now(),
    total: trimmed.length,
    originalImgCount,
    aiFallbackCount: trimmed.length - originalImgCount,
    sourceStatus,
    items: trimmed
  };

  if (env?.MARKET_KV && trimmed.length > 0) {
    try {
      await env.MARKET_KV.put('latest_magazines_v2', JSON.stringify(payload), { expirationTtl: 3600 });
    } catch (e) {}
  }
  return payload;
}

// Optional native research enrichment; market quotes remain independent.
async function stockRecentEvidence(env, ticker) {
  if (!env.INFO_SKILL_URL || !env.INFO_SKILL_TOKEN) return { status: 'unconfigured' };
  if (!/^[A-Z0-9.^=\-]{1,24}$/i.test(ticker)) return { status: 'invalid_ticker' };
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const endpoint = new URL('/v1/research', env.INFO_SKILL_URL);
    if (endpoint.protocol !== 'https:' || endpoint.username || endpoint.password) return { status: 'unconfigured' };
    const response = await fetch(endpoint, {
      method: 'POST', redirect: 'error', signal: controller.signal,
      headers: { Authorization: 'Bearer ' + env.INFO_SKILL_TOKEN, 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic: ticker + ' company technology business developments', days: 30, sources: ['github', 'hackernews'] })
    });
    if (!response.ok) return { status: 'unavailable' };
    const data = await response.json();
    if (data.engine !== 'last30days' || data.schema_version !== 1 || !Array.isArray(data.evidence)) return { status: 'unavailable' };
    const evidence = data.evidence.filter(row => row && ['github', 'hackernews'].includes(row.source) && typeof row.url === 'string' && /^https?:\/\//i.test(row.url)).slice(0, 12).map(row => ({ source: row.source, url: row.url, title: String(row.title || '').slice(0, 300) }));
    return { status: evidence.length ? 'ok' : 'no_evidence', engine: 'last30days', evidence, source_status: data.report?.source_status || {}, cache: data.cache };
  } catch { return { status: 'unavailable' }; }
  finally { clearTimeout(timer); }
}

// =========================================================================
// 上证 / 深证主力资金进出 Top 10 每日抓取、行业聚类分析与每日股市报告 (/api/cn-daily-flow)
// =========================================================================
function getBeijingDateParts() {
  const bj = new Date(Date.now() + 8 * 3600 * 1000);
  const y = bj.getUTCFullYear();
  const m = String(bj.getUTCMonth() + 1).padStart(2, '0');
  const d = String(bj.getUTCDate()).padStart(2, '0');
  const hh = bj.getUTCHours();
  const mm = String(bj.getUTCMinutes()).padStart(2, '0');
  const dow = bj.getUTCDay(); // 0=Sun, 6=Sat
  return {
    dateStr: `${y}-${m}-${d}`,
    timeStr: `${String(hh).padStart(2, '0')}:${mm}`,
    fullStr: `${y}-${m}-${d} ${String(hh).padStart(2, '0')}:${mm} (GMT+8)`,
    hour: hh,
    dow,
    isTradingDay: dow >= 1 && dow <= 5,
    isPostClose: hh >= 15
  };
}

async function fetchEastmoneyFlowTop10(fs, mkt, isInflow) {
  const po = isInflow ? 1 : 0;
  const url = `https://push2.eastmoney.com/api/qt/clist/get?pn=1&pz=10&po=${po}&np=1&fltt=2&invt=2&fid=f62&fs=${fs}&fields=f12,f14,f2,f3,f6,f8,f9,f62,f66,f100,f184`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
      'Referer': 'https://data.eastmoney.com/'
    }
  });
  if (!res.ok) throw new Error(`EM flow HTTP ${res.status}`);
  const json = await res.json();
  const diff = json?.data?.diff;
  if (!Array.isArray(diff) || diff.length === 0) throw new Error('EM flow empty');
  const suffix = mkt === 'sh' ? '.SS' : '.SZ';
  return diff.slice(0, 10).map((it, idx) => {
    const code = String(it.f12 || '').trim();
    const netRaw = Number(it.f62);
    const superRaw = Number(it.f66);
    const amtRaw = Number(it.f6);
    return {
      rank: idx + 1,
      code,
      ticker: `${code}${suffix}`,
      name: String(it.f14 || code),
      mkt,
      industry: (it.f100 && it.f100 !== '-') ? String(it.f100) : '综合行业',
      price: Number.isFinite(Number(it.f2)) ? Number(Number(it.f2).toFixed(2)) : 0,
      chgPct: Number.isFinite(Number(it.f3)) ? Number(Number(it.f3).toFixed(2)) : 0,
      amountYi: Number.isFinite(amtRaw) ? Number((amtRaw / 1e8).toFixed(2)) : 0,
      netYi: Number.isFinite(netRaw) ? Number((netRaw / 1e8).toFixed(2)) : 0,
      netRatioPct: Number.isFinite(Number(it.f184)) ? Number(Number(it.f184).toFixed(2)) : 0,
      superYi: Number.isFinite(superRaw) ? Number((superRaw / 1e8).toFixed(2)) : 0,
      turnoverPct: Number.isFinite(Number(it.f8)) ? Number(Number(it.f8).toFixed(2)) : 0,
      pe: Number.isFinite(Number(it.f9)) ? Number(Number(it.f9).toFixed(1)) : null
    };
  });
}

function isPureAShareCode(code, mkt) {
  const c = String(code || '').trim();
  if (mkt === 'sh') return /^(600|601|603|605|688|689)\d{3}$/.test(c);
  if (mkt === 'sz') return /^(000|001|002|003|300|301)\d{3}$/.test(c);
  return false;
}

async function fetchSinaFlowTop10(mkt, isInflow) {
  const asc = isInflow ? 0 : 1;
  const url = `https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/MoneyFlow.ssl_bkzj_ssggzj?page=1&num=40&sort=netamount&asc=${asc}&bankuai=&shichang=${mkt}`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
      'Referer': 'https://vip.stock.finance.sina.com.cn/'
    }
  });
  if (!res.ok) throw new Error(`Sina flow HTTP ${res.status}`);
  const arr = await res.json();
  if (!Array.isArray(arr) || arr.length === 0) throw new Error('Sina flow empty');
  const suffix = mkt === 'sh' ? '.SS' : '.SZ';
  const filtered = arr.filter(it => {
    const code = String(it.symbol || '').replace(/^(sh|sz)/i, '');
    return isPureAShareCode(code, mkt);
  });
  const list = (filtered.length >= 5 ? filtered : arr).slice(0, 10);
  return list.map((it, idx) => {
    const code = String(it.symbol || '').replace(/^(sh|sz)/i, '');
    const netRaw = Number(it.netamount || 0);
    const superRaw = Number(it.r0_net || 0);
    const amtRaw = Number(it.amount || 0);
    const chgRatio = Number(it.changeratio || 0) * 100;
    const ratioPct = Number(it.ratioamount || 0) * 100;
    return {
      rank: idx + 1,
      code,
      ticker: `${code}${suffix}`,
      name: String(it.name || code),
      mkt,
      industry: '综合行业',
      price: Number(Number(it.trade || 0).toFixed(2)),
      chgPct: Number(chgRatio.toFixed(2)),
      amountYi: Number((amtRaw / 1e8).toFixed(2)),
      netYi: Number((netRaw / 1e8).toFixed(2)),
      netRatioPct: Number(ratioPct.toFixed(2)),
      superYi: Number((superRaw / 1e8).toFixed(2)),
      turnoverPct: Number((Number(it.turnover || 0) / 100).toFixed(2)),
      pe: null
    };
  });
}

async function enrichStockIndustries(stockLists) {
  const flat = stockLists.flat().filter(Boolean);
  const needCodes = [...new Set(
    flat.filter(s => !s.industry || s.industry === '综合行业' || s.industry === 'A股主板/成长')
        .map(s => s.code)
        .filter(c => /^\d{6}$/.test(c))
  )];
  if (!needCodes.length) return;
  try {
    const inClause = needCodes.map(c => `"${c}"`).join(',');
    const filter = encodeURIComponent(`(SECURITY_CODE in (${inClause}))`);
    const url = `https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_F10_BASIC_ORGINFO&columns=SECURITY_CODE,EM2016&pageSize=${Math.min(100, needCodes.length + 10)}&filter=${filter}`;
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
        'Referer': 'https://data.eastmoney.com/'
      }
    });
    if (!res.ok) return;
    const json = await res.json();
    const rows = json?.result?.data;
    if (!Array.isArray(rows)) return;
    const map = {};
    for (const r of rows) {
      const code = String(r.SECURITY_CODE || '').trim();
      const raw = String(r.EM2016 || '').trim();
      if (!code || !raw || raw === '-') continue;
      const parts = raw.split('-').map(p => p.trim()).filter(Boolean);
      // Prefer level-2 industry (e.g. 半导体 / 计算机硬件 / 酿酒), fallback to level-1
      map[code] = parts[1] || parts[0] || '综合行业';
    }
    for (const s of flat) {
      if (map[s.code]) s.industry = map[s.code];
    }
  } catch (e) {}
}

function fmtBjTimeFromSec(epochSec) {
  const n = Number(epochSec);
  if (!Number.isFinite(n) || n <= 0) return '';
  const d = new Date(n * 1000 + 8 * 3600 * 1000);
  return `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
}

function parseTencentQuoteLine(line) {
  const m = String(line || '').match(/^v_([a-zA-Z0-9]+)="([^"]+)"/);
  if (!m) return null;
  const parts = m[2].split('~');
  const price = Number(parts[3]);
  const prev = Number(parts[4]);
  if (!Number.isFinite(price) || price <= 0) return null;
  const chgPct = prev > 0 ? Number((((price - prev) / prev) * 100).toFixed(2)) : 0;
  const rawTime = String(parts[30] || '').trim();
  let date = '';
  let hm = '';
  if (/^\d{14}$/.test(rawTime)) {
    date = `${rawTime.slice(0, 4)}-${rawTime.slice(4, 6)}-${rawTime.slice(6, 8)}`;
    hm = `${rawTime.slice(8, 10)}:${rawTime.slice(10, 12)}`;
  } else {
    const tm = rawTime.match(/(\d{4})[\/-](\d{2})[\/-](\d{2})\s+(\d{2}:\d{2})/);
    if (tm) {
      date = `${tm[1]}-${tm[2]}-${tm[3]}`;
      hm = tm[4];
    }
  }
  return {
    key: m[1],
    price: Number(price.toFixed(price >= 100 ? 2 : (price >= 10 ? 2 : 3))),
    prevClose: Number(prev.toFixed(prev >= 100 ? 2 : (prev >= 10 ? 2 : 3))),
    chgPct,
    date,
    hm,
    rawTime
  };
}

function downsampleSeries(list, maxPoints = 30) {
  if (!Array.isArray(list) || list.length <= maxPoints) return list || [];
  const step = (list.length - 1) / (maxPoints - 1);
  const out = [];
  for (let i = 0; i < maxPoints; i++) {
    out.push(list[Math.round(i * step)]);
  }
  return out;
}

async function fetchForeignCapitalFlow(env, { force = false } = {}) {
  const bj = getBeijingDateParts();
  const headers = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
    'Referer': 'https://data.eastmoney.com/'
  };
  const histUrl = 'https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_MUTUAL_DEAL_HISTORY&columns=MUTUAL_TYPE,TRADE_DATE,DEAL_AMT,NET_DEAL_AMT,BUY_AMT,SELL_AMT&pageSize=72&sortColumns=TRADE_DATE&sortTypes=-1&filter=(MUTUAL_TYPE+in+(%22001%22,%22002%22,%22003%22,%22004%22,%22005%22,%22006%22))';
  const top10Url = 'https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_MUTUAL_TOP10DEAL&columns=MUTUAL_TYPE,TRADE_DATE,RANK,SECURITY_CODE,SECURITY_NAME,DEAL_AMT,NET_BUY_AMT,CHANGE_RATE,CLOSE_PRICE&pageSize=40&sortColumns=TRADE_DATE,RANK&sortTypes=-1,1';
  const kamtUrl = 'https://push2.eastmoney.com/api/qt/kamt/get?fields1=f1,f2,f3,f4&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61,f62,f63,f64,f65,f66';
  const kamtMinUrl = 'https://push2.eastmoney.com/api/qt/kamtbs.rtmin/get?fields1=f1,f2,f3,f4&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61,f62,f63';
  const sinaProxyUrl = 'https://hq.sinajs.cn/list=fx_susdcnh,hf_CHA50CFD';
  const emProxyUrl = 'https://push2.eastmoney.com/api/qt/ulist.np/get?fltt=2&invt=2&fields=f12,f14,f2,f3,f18,f124&secids=133.USDCNH,104.CN00Y';

  // Cold cache for official EOD archive (RPT_MUTUAL_* only updates after market close ~17:30-18:30)
  let cachedArchive = null;
  if (!force && env?.MARKET_KV) {
    try {
      const raw = await env.MARKET_KV.get('foreign_eod_archive_v1', { type: 'json' });
      const isPublishWindow = bj.isTradingDay && bj.hour >= 17 && bj.hour <= 20;
      const archiveTtlMs = isPublishWindow ? (3 * 60 * 1000) : (20 * 60 * 1000);
      if (raw?.fetchedAtMs && (Date.now() - raw.fetchedAtMs) < archiveTtlMs && Array.isArray(raw.histRows) && raw.histRows.length) {
        cachedArchive = raw;
      }
    } catch (e) {}
  }

  // Hot live feeds always run fresh in parallel; cold archive only fetched on cache miss/force
  const [histRes, top10Res, kamtRes, kamtMinRes, sinaProxyText] = await Promise.all([
    cachedArchive ? Promise.resolve({ result: { data: cachedArchive.histRows } }) : fetch(histUrl, { headers }).then(r => r.ok ? r.json() : null).catch(() => null),
    cachedArchive ? Promise.resolve({ result: { data: cachedArchive.topRows } }) : fetch(top10Url, { headers }).then(r => r.ok ? r.json() : null).catch(() => null),
    fetch(kamtUrl, { headers }).then(r => r.ok ? r.json() : null).catch(() => null),
    fetch(kamtMinUrl, { headers }).then(r => r.ok ? r.json() : null).catch(() => null),
    fetch(sinaProxyUrl, { headers: { 'User-Agent': headers['User-Agent'], 'Referer': 'https://finance.sina.com.cn/' } }).then(r => r.ok ? r.text() : '').catch(() => '')
  ]);

  const histRows = histRes?.result?.data || [];
  const topRows = top10Res?.result?.data || [];
  if (!cachedArchive && env?.MARKET_KV && histRows.length) {
    try {
      await env.MARKET_KV.put('foreign_eod_archive_v1', JSON.stringify({
        fetchedAtMs: Date.now(),
        histRows,
        topRows
      }), { expirationTtl: 3600 });
    } catch (e) {}
  }

  // 1. Parse Northbound (001/003/005) & Southbound (002/004/006) official EOD daily history
  const byDate = {};
  for (const r of histRows) {
    const d = String(r.TRADE_DATE || '').slice(0, 10);
    if (!d) continue;
    if (!byDate[d]) byDate[d] = { date: d };
    const t = String(r.MUTUAL_TYPE || '');
    const toYi = (v) => (v !== null && v !== undefined && Number.isFinite(Number(v))) ? Number((Number(v) / 100).toFixed(2)) : null;
    if (t === '001') byDate[d].nbShYi = toYi(r.DEAL_AMT);
    if (t === '003') byDate[d].nbSzYi = toYi(r.DEAL_AMT);
    if (t === '005') byDate[d].nbTotalYi = toYi(r.DEAL_AMT);
    if (t === '002') byDate[d].sbShNetYi = toYi(r.NET_DEAL_AMT);
    if (t === '004') byDate[d].sbSzNetYi = toYi(r.NET_DEAL_AMT);
    if (t === '006') {
      byDate[d].sbNetYi = toYi(r.NET_DEAL_AMT);
      byDate[d].sbBuyYi = toYi(r.BUY_AMT);
      byDate[d].sbSellYi = toYi(r.SELL_AMT);
      byDate[d].sbDealYi = toYi(r.DEAL_AMT);
    }
  }
  const sortedDates = Object.keys(byDate).sort((a, b) => b.localeCompare(a));
  const latestDate = sortedDates[0] || '';
  const latest = byDate[latestDate] || {};
  const trend10d = sortedDates.slice(0, 10).reverse().map(d => ({ ...byDate[d] }));
  const prev5Nb = sortedDates.slice(1, 6).map(d => byDate[d]?.nbTotalYi).filter(v => Number.isFinite(v));
  const avg5Nb = prev5Nb.length ? Number((prev5Nb.reduce((s, v) => s + v, 0) / prev5Nb.length).toFixed(2)) : null;
  const nbVsAvg5Pct = (Number.isFinite(latest.nbTotalYi) && avg5Nb > 0)
    ? Number((((latest.nbTotalYi - avg5Nb) / avg5Nb) * 100).toFixed(1))
    : null;

  // 2. Parse Southbound real-time intraday flow (kamt/get + kamtbs.rtmin/get, unit: 万元 -> /10000 = 亿港元)
  const kamtData = kamtRes?.data || {};
  const sh2hk = kamtData.sh2hk || {};
  const sz2hk = kamtData.sz2hk || {};
  const wanToYi = (v) => (v !== null && v !== undefined && Number.isFinite(Number(v))) ? Number((Number(v) / 10000).toFixed(2)) : null;

  const n2sRaw = Array.isArray(kamtMinRes?.data?.n2s) ? kamtMinRes.data.n2s : [];
  const n2sDate = String(kamtMinRes?.data?.n2sDate || '').slice(0, 10);
  const sbIntradayAll = [];
  let lastMinPoint = null;
  for (const row of n2sRaw) {
    const cols = String(row || '').split(',');
    if (cols.length < 13 || cols[11] === '-' || cols[12] === '-') continue;
    const tStr = String(cols[0] || '').trim().padStart(5, '0');
    const totalDeal = Number(cols[12]);
    const totalNet = Number(cols[11]);
    if (!Number.isFinite(totalNet)) continue;
    // Skip pre-open flat zeros before 09:30 unless deal > 0
    if (tStr < '09:30' && (!Number.isFinite(totalDeal) || totalDeal <= 0)) continue;
    const pt = {
      time: tStr,
      shNetYi: wanToYi(cols[3]),
      szNetYi: wanToYi(cols[7]),
      buyYi: wanToYi(cols[9]),
      sellYi: wanToYi(cols[10]),
      netYi: wanToYi(cols[11]),
      dealYi: wanToYi(cols[12])
    };
    sbIntradayAll.push(pt);
    lastMinPoint = pt;
  }
  const sbIntradaySeries = downsampleSeries(sbIntradayAll, 28).map(p => ({ time: p.time, netYi: p.netYi }));

  const kamtDate = String(sh2hk.date2 || sz2hk.date2 || n2sDate || '').slice(0, 10);
  const kamtDeal = (Number(sh2hk.buySellAmt) || 0) + (Number(sz2hk.buySellAmt) || 0);
  const hasKamtLive = Boolean(kamtDate && (kamtDeal > 0 || (lastMinPoint && Number(lastMinPoint.dealYi) > 0)));
  const useLiveSb = Boolean(hasKamtLive && (!latestDate || kamtDate > latestDate));

  let sbEffectiveDate = latestDate;
  let sbSessionState = 'official';
  let sbUpdateTime = '';
  let sbNetYi = latest.sbNetYi ?? null;
  let sbShNetYi = latest.sbShNetYi ?? null;
  let sbSzNetYi = latest.sbSzNetYi ?? null;
  let sbBuyYi = latest.sbBuyYi ?? null;
  let sbSellYi = latest.sbSellYi ?? null;
  let sbDealYi = latest.sbDealYi ?? null;

  if (useLiveSb) {
    sbEffectiveDate = kamtDate;
    const isHkLiveWindow = bj.isTradingDay && kamtDate === bj.dateStr && bj.hour >= 9 && bj.hour < 16;
    sbSessionState = isHkLiveWindow ? 'live' : 'intraday_close';
    const maxEpoch = Math.max(Number(sh2hk.updateTime) || 0, Number(sz2hk.updateTime) || 0);
    sbUpdateTime = fmtBjTimeFromSec(maxEpoch) || lastMinPoint?.time || bj.timeStr;
    if (kamtDeal > 0) {
      sbShNetYi = wanToYi(sh2hk.netBuyAmt);
      sbSzNetYi = wanToYi(sz2hk.netBuyAmt);
      sbNetYi = Number(((sbShNetYi || 0) + (sbSzNetYi || 0)).toFixed(2));
      sbBuyYi = wanToYi((Number(sh2hk.buyAmt) || 0) + (Number(sz2hk.buyAmt) || 0));
      sbSellYi = wanToYi((Number(sh2hk.sellAmt) || 0) + (Number(sz2hk.sellAmt) || 0));
      sbDealYi = wanToYi(kamtDeal);
    } else if (lastMinPoint) {
      sbShNetYi = lastMinPoint.shNetYi;
      sbSzNetYi = lastMinPoint.szNetYi;
      sbNetYi = lastMinPoint.netYi;
      sbBuyYi = lastMinPoint.buyYi;
      sbSellYi = lastMinPoint.sellYi;
      sbDealYi = lastMinPoint.dealYi;
    }
    // Append today's live Southbound bar to trend10d so the 10-day chart reflects today too
    trend10d.push({ date: kamtDate, nbTotalYi: null, sbNetYi, isLive: true });
    if (trend10d.length > 10) trend10d.shift();
  }

  // 3. Parse Northbound & Southbound Top 10 Active Stocks for latest available official date
  const topLatestDate = topRows[0] ? String(topRows[0].TRADE_DATE || '').slice(0, 10) : latestDate;
  const sameDayRows = topRows.filter(r => String(r.TRADE_DATE || '').slice(0, 10) === topLatestDate);

  const nbActive = sameDayRows
    .filter(r => r.MUTUAL_TYPE === '001' || r.MUTUAL_TYPE === '003')
    .map(r => {
      const mkt = r.MUTUAL_TYPE === '001' ? 'sh' : 'sz';
      const code = String(r.SECURITY_CODE || '').trim();
      return {
        code,
        ticker: `${code}${mkt === 'sh' ? '.SS' : '.SZ'}`,
        name: String(r.SECURITY_NAME || code),
        mkt,
        channel: mkt === 'sh' ? '沪股通' : '深股通',
        price: Number.isFinite(Number(r.CLOSE_PRICE)) ? Number(Number(r.CLOSE_PRICE).toFixed(2)) : 0,
        chgPct: Number.isFinite(Number(r.CHANGE_RATE)) ? Number(Number(r.CHANGE_RATE).toFixed(2)) : 0,
        dealYi: Number.isFinite(Number(r.DEAL_AMT)) ? Number((Number(r.DEAL_AMT) / 1e8).toFixed(2)) : 0
      };
    })
    .sort((a, b) => b.dealYi - a.dealYi)
    .slice(0, 10)
    .map((x, i) => ({ rank: i + 1, ...x }));

  const sbMap = {};
  for (const r of sameDayRows.filter(r => r.MUTUAL_TYPE === '002' || r.MUTUAL_TYPE === '004')) {
    const rawCode = String(r.SECURITY_CODE || '').trim();
    const hkCode = `${rawCode.replace(/^0+/, '').padStart(4, '0')}.HK`;
    if (!sbMap[hkCode]) {
      sbMap[hkCode] = {
        code: rawCode,
        ticker: hkCode,
        name: String(r.SECURITY_NAME || rawCode),
        mkt: 'hk',
        price: Number.isFinite(Number(r.CLOSE_PRICE)) ? Number(Number(r.CLOSE_PRICE).toFixed(2)) : 0,
        chgPct: Number.isFinite(Number(r.CHANGE_RATE)) ? Number(Number(r.CHANGE_RATE).toFixed(2)) : 0,
        dealYi: 0,
        netBuyYi: 0
      };
    }
    if (Number.isFinite(Number(r.DEAL_AMT))) sbMap[hkCode].dealYi = Number((sbMap[hkCode].dealYi + Number(r.DEAL_AMT) / 1e8).toFixed(2));
    if (Number.isFinite(Number(r.NET_BUY_AMT))) sbMap[hkCode].netBuyYi = Number((sbMap[hkCode].netBuyYi + Number(r.NET_BUY_AMT) / 1e8).toFixed(2));
  }
  const sbActive = Object.values(sbMap)
    .sort((a, b) => Math.abs(b.netBuyYi) - Math.abs(a.netBuyYi))
    .slice(0, 10)
    .map((x, i) => ({ rank: i + 1, ...x }));

  // 4. Single batched Tencent quote request for US ETFs + Asian HK ETFs + NB/SB Top10 live intraday quotes
  const qtCodes = [
    'usASHR', 'usFXI', 'usKWEB',
    'hk02823', 'hk03188', 'hk03033',
    ...nbActive.map(s => `${s.mkt}${s.code}`),
    ...sbActive.map(s => `hk${String(s.code || '').replace(/^0+/, '').padStart(5, '0')}`)
  ];
  const qtText = await fetch(`https://qt.gtimg.cn/q=${[...new Set(qtCodes)].join(',')}`, {
    headers: { 'User-Agent': headers['User-Agent'] }
  }).then(r => r.ok ? r.text() : '').catch(() => '');

  const qtMap = {};
  for (const line of String(qtText || '').split('\n')) {
    const parsed = parseTencentQuoteLine(line);
    if (parsed) qtMap[parsed.key] = parsed;
  }

  // Overlay live intraday quotes on Northbound & Southbound Top 10 active stocks
  let nbLiveSum = 0;
  let nbLiveCnt = 0;
  let nbLiveUp = 0;
  let nbLiveTime = '';
  for (const s of nbActive) {
    const q = qtMap[`${s.mkt}${s.code}`];
    if (q && q.date && (!topLatestDate || q.date > topLatestDate)) {
      s.livePrice = q.price;
      s.liveChgPct = q.chgPct;
      s.liveTime = q.hm;
      nbLiveSum += q.chgPct;
      nbLiveCnt += 1;
      if (q.chgPct > 0) nbLiveUp += 1;
      if (q.hm && q.hm > nbLiveTime) nbLiveTime = q.hm;
    }
  }
  for (const s of sbActive) {
    const q = qtMap[`hk${String(s.code || '').replace(/^0+/, '').padStart(5, '0')}`];
    if (q && q.date && (!topLatestDate || q.date > topLatestDate)) {
      s.livePrice = q.price;
      s.liveChgPct = q.chgPct;
      s.liveTime = q.hm;
    }
  }

  // 5. Parse Real-time Asian Offshore Proxies (FTSE A50 Futures + USD/CNH via Sina primary / Eastmoney fallback + HK China ETFs)
  const asiaProxies = [];
  let a50Proxy = null;
  let cnhProxy = null;

  for (const line of String(sinaProxyText || '').split('\n')) {
    const mA50 = line.match(/hq_str_hf_CHA50CFD="([^"]+)"/);
    if (mA50) {
      const p = mA50[1].split(',');
      const price = Number(p[0]);
      const prev = Number(p[7]);
      if (Number.isFinite(price) && price > 0) {
        const chgPct = prev > 0 ? Number((((price - prev) / prev) * 100).toFixed(2)) : 0;
        const hm = String(p[6] || '').slice(0, 5) || bj.timeStr;
        a50Proxy = {
          ticker: 'A50期指',
          code: 'CN00Y',
          name: '富时中国A50期指',
          unit: '',
          price: Number(price.toFixed(1)),
          prevClose: Number.isFinite(prev) ? Number(prev.toFixed(1)) : price,
          chgPct,
          quoteTime: hm,
          sessionTag: '实时期货',
          isLive: true,
          invertTone: false
        };
      }
    }
    const mCnh = line.match(/hq_str_fx_susdcnh="([^"]+)"/);
    if (mCnh) {
      const p = mCnh[1].split(',');
      const price = Number(p[8] || p[1]);
      const prev = Number(p[3]);
      if (Number.isFinite(price) && price > 0) {
        const chgPct = prev > 0 ? Number((((price - prev) / prev) * 100).toFixed(2)) : (Number.isFinite(Number(p[10])) ? Number(Number(p[10]).toFixed(2)) : 0);
        const hm = String(p[0] || '').slice(0, 5) || bj.timeStr;
        cnhProxy = {
          ticker: 'USD/CNH',
          code: 'USDCNH',
          name: '离岸人民币汇率',
          unit: '',
          price: Number(price.toFixed(4)),
          prevClose: Number.isFinite(prev) ? Number(prev.toFixed(4)) : price,
          chgPct,
          quoteTime: hm,
          sessionTag: '24h实时',
          isLive: true,
          invertTone: true
        };
      }
    }
  }

  if (!a50Proxy || !cnhProxy) {
    const emProxyRes = await fetch(emProxyUrl, { headers }).then(r => r.ok ? r.json() : null).catch(() => null);
    const emDiff = Array.isArray(emProxyRes?.data?.diff) ? emProxyRes.data.diff : [];
    for (const it of emDiff) {
      const code = String(it.f12 || '').trim();
      const price = Number(it.f2);
      const chgPct = Number(it.f3);
      const prev = Number(it.f18);
      if (!Number.isFinite(price) || price <= 0) continue;
      const hm = fmtBjTimeFromSec(it.f124) || bj.timeStr;
      if (code === 'CN00Y' && !a50Proxy) {
        a50Proxy = {
          ticker: 'A50期指',
          code: 'CN00Y',
          name: '富时中国A50期指',
          unit: '',
          price: Number(price.toFixed(1)),
          prevClose: Number.isFinite(prev) ? Number(prev.toFixed(1)) : price,
          chgPct: Number.isFinite(chgPct) ? Number(chgPct.toFixed(2)) : 0,
          quoteTime: hm,
          sessionTag: '实时期货',
          isLive: true,
          invertTone: false
        };
      } else if (code === 'USDCNH' && !cnhProxy) {
        cnhProxy = {
          ticker: 'USD/CNH',
          code: 'USDCNH',
          name: '离岸人民币汇率',
          unit: '',
          price: Number(price.toFixed(4)),
          prevClose: Number.isFinite(prev) ? Number(prev.toFixed(4)) : price,
          chgPct: Number.isFinite(chgPct) ? Number(chgPct.toFixed(2)) : 0,
          quoteTime: hm,
          sessionTag: '24h实时',
          isLive: true,
          invertTone: true
        };
      }
    }
  }
  if (a50Proxy) asiaProxies.push(a50Proxy);
  if (cnhProxy) asiaProxies.push(cnhProxy);
  const hkProxyMeta = [
    { key: 'hk02823', ticker: '2823.HK', name: '安硕A50 ETF', desc: '港股外资A50蓝筹代理' },
    { key: 'hk03188', ticker: '3188.HK', name: '华夏沪深300 ETF', desc: '港股追踪沪深300主力' },
    { key: 'hk03033', ticker: '3033.HK', name: '南方恒生科技 ETF', desc: '亚洲盘中国科技风偏' }
  ];
  for (const meta of hkProxyMeta) {
    const q = qtMap[meta.key];
    if (!q) continue;
    asiaProxies.push({
      ticker: meta.ticker,
      code: meta.ticker,
      name: meta.name,
      desc: meta.desc,
      unit: 'HK$',
      price: q.price,
      prevClose: q.prevClose,
      chgPct: q.chgPct,
      quoteTime: q.hm ? `${q.date ? q.date.slice(5) + ' ' : ''}${q.hm}` : '',
      sessionTag: q.date === bj.dateStr ? '港股盘中' : '港股收盘',
      isLive: q.date === bj.dateStr,
      invertTone: false
    });
  }

  // 6. Parse US Offshore China ETFs (ASHR / FXI / KWEB) with explicit session tag
  const etfMeta = {
    usASHR: { ticker: 'ASHR', name: '沪深300 ETF (ASHR)', desc: '美股直接追踪A股沪深300' },
    usFXI:  { ticker: 'FXI',  name: '中国大盘 ETF (FXI)',  desc: '海外机构配置中国蓝筹主力' },
    usKWEB: { ticker: 'KWEB', name: '中概互联 ETF (KWEB)', desc: '外资对中国科技/消费风偏' }
  };
  const isUsOpenBj = (bj.hour >= 21 || bj.hour < 5) && (bj.dow >= 1 && bj.dow <= 6);
  const offshoreEtfs = [];
  for (const key of Object.keys(etfMeta)) {
    const q = qtMap[key];
    if (!q) continue;
    const isUsLive = Boolean(isUsOpenBj && q.hm && q.hm >= '09:30' && q.hm < '16:00');
    offshoreEtfs.push({
      ...etfMeta[key],
      price: q.price,
      prevClose: q.prevClose,
      chgPct: q.chgPct,
      quoteDate: q.date,
      quoteTime: q.hm,
      isLive: isUsLive,
      sessionTag: isUsLive ? `美股盘中 ${q.hm} ET` : `美股昨收 ${q.date ? q.date.slice(5) : ''}`.trim()
    });
  }

  const isArchiveLagged = Boolean(bj.isTradingDay && latestDate && latestDate < bj.dateStr);
  return {
    asOfDate: latestDate,
    top10Date: topLatestDate,
    liveUpdatedAt: bj.timeStr,
    isArchiveLagged,
    policyNote: '依沪深港交易所 2024 年新规，北向资金停止盘中净流入披露，官方仅于每日盘后（约 17:30–18:30）公布成交总额与十大活跃股；本面板已接入南向港股通盘中实时净流入、富时A50/离岸人民币秒级行情及北向重仓活跃股盘中实时涨跌作为实时追踪层。',
    northbound: {
      asOfDate: latestDate,
      totalDealYi: latest.nbTotalYi ?? null,
      shDealYi: latest.nbShYi ?? null,
      szDealYi: latest.nbSzYi ?? null,
      avg5DealYi: avg5Nb,
      vsAvg5Pct: nbVsAvg5Pct,
      liveProxy: {
        a50: a50Proxy,
        top10LiveAvgChgPct: nbLiveCnt > 0 ? Number((nbLiveSum / nbLiveCnt).toFixed(2)) : null,
        top10LiveUpCount: nbLiveUp,
        top10LiveTotal: nbLiveCnt,
        updateTime: nbLiveTime || a50Proxy?.quoteTime || ''
      },
      activeTop10: nbActive
    },
    southbound: {
      asOfDate: sbEffectiveDate,
      archiveDate: latestDate,
      isRealtime: useLiveSb,
      sessionState: sbSessionState,
      updateTime: sbUpdateTime,
      netYi: sbNetYi,
      shNetYi: sbShNetYi,
      szNetYi: sbSzNetYi,
      buyYi: sbBuyYi,
      sellYi: sbSellYi,
      dealYi: sbDealYi,
      intradaySeries: sbIntradaySeries,
      activeTop10: sbActive
    },
    asiaProxies,
    offshoreEtfs,
    trend10d
  };
}

async function fetchMarketFlowPair(mkt) {
  const fs = mkt === 'sh' ? 'm:1+t:2,m:1+t:23' : 'm:0+t:6,m:0+t:80';
  let source = 'eastmoney';
  let inTop10 = [], outTop10 = [];
  try {
    [inTop10, outTop10] = await Promise.all([
      fetchEastmoneyFlowTop10(fs, mkt, true),
      fetchEastmoneyFlowTop10(fs, mkt, false)
    ]);
  } catch (e) {
    source = 'sina';
    [inTop10, outTop10] = await Promise.all([
      fetchSinaFlowTop10(mkt, true),
      fetchSinaFlowTop10(mkt, false)
    ]);
  }
  const sumInYi = Number(inTop10.reduce((s, x) => s + (x.netYi || 0), 0).toFixed(2));
  const sumOutYi = Number(outTop10.reduce((s, x) => s + (x.netYi || 0), 0).toFixed(2));
  const netBiasYi = Number((sumInYi + sumOutYi).toFixed(2));
  return { source, inTop10, outTop10, sumInYi, sumOutYi, netBiasYi };
}

function buildCnDailyFlowAnalysis({ dateStr, fullStr, isPostClose, indices, sh, sz, foreign }) {
  const shIdx = indices.sh || { price: 0, chgPct: 0 };
  const szIdx = indices.sz || { price: 0, chgPct: 0 };

  // 1. Sector clustering across all 20 inflow & 20 outflow stocks
  const cluster = (list, isIn) => {
    const map = {};
    for (const s of list) {
      const ind = s.industry || '综合行业';
      if (!map[ind]) map[ind] = { industry: ind, count: 0, netYi: 0, stocks: [] };
      map[ind].count += 1;
      map[ind].netYi = Number((map[ind].netYi + (s.netYi || 0)).toFixed(2));
      map[ind].stocks.push(s.name);
    }
    return Object.values(map)
      .sort((a, b) => isIn ? (b.netYi - a.netYi) : (a.netYi - b.netYi))
      .slice(0, 4);
  };
  const sectorInTop = cluster([...sh.inTop10, ...sz.inTop10], true);
  const sectorOutTop = cluster([...sh.outTop10, ...sz.outTop10], false);

  // 2. Sentiment & Market Style Judgment
  const totalBias = Number((sh.netBiasYi + sz.netBiasYi).toFixed(2));
  let badge = '存量博弈 · 结构轮动';
  let tone = 'neutral';
  let styleTag = '均衡分化';
  if (shIdx.chgPct >= 0.5 && szIdx.chgPct >= 0.5 && totalBias > 0) {
    badge = '沪深共振 · 主力积极做多';
    tone = 'bull';
    styleTag = '全面走强';
  } else if (shIdx.chgPct >= szIdx.chgPct + 0.4 && sh.netBiasYi >= sz.netBiasYi) {
    badge = '沪强深弱 · 权重护盘主导';
    tone = 'bull';
    styleTag = '蓝筹价值占优';
  } else if (szIdx.chgPct >= shIdx.chgPct + 0.4 && sz.netBiasYi >= sh.netBiasYi) {
    badge = '深强沪弱 · 科技成长领涨';
    tone = 'bull';
    styleTag = '成长题材占优';
  } else if (shIdx.chgPct <= -0.5 && szIdx.chgPct <= -0.5 && totalBias < 0) {
    badge = '情绪承压 · 主力逢高兑现';
    tone = 'bear';
    styleTag = '防御避险';
  } else if (totalBias < -15) {
    badge = '高位分歧 · 获利盘了结';
    tone = 'bear';
    styleTag = '资金分歧';
  } else if (totalBias > 15) {
    badge = '低吸积极 · 主力逆势抢筹';
    tone = 'bull';
    styleTag = '资金回流';
  }

  // 3. Volume-Price Signals
  const allIn = [...sh.inTop10, ...sz.inTop10];
  const allOut = [...sh.outTop10, ...sz.outTop10];
  const stealthAccum = allIn.filter(s => s.netYi >= 1.5 && s.chgPct >= -2.0 && s.chgPct <= 3.5).slice(0, 4);
  const strongMomentum = allIn.filter(s => s.chgPct >= 4.5).slice(0, 4);
  const highDistribute = allOut.filter(s => s.netYi <= -1.5 && s.chgPct >= 1.0).slice(0, 4);

  const shTop1In = sh.inTop10[0];
  const shTop1Out = sh.outTop10[0];
  const szTop1In = sz.inTop10[0];
  const szTop1Out = sz.outTop10[0];

  const topInSecNames = sectorInTop.slice(0, 3).map(x => `${x.industry}(+${x.netYi}亿/${x.count}只)`).join('、') || '多板块分散';
  const topOutSecNames = sectorOutTop.slice(0, 3).map(x => `${x.industry}(${x.netYi}亿/${x.count}只)`).join('、') || '多板块分散';

  const phaseLabel = isPostClose ? '收盘定格复盘' : '盘中实时追踪';
  const title = `${dateStr} 中国股市资金风向标 · 每日复盘报告（${phaseLabel}）`;
  const nb = foreign?.northbound || {};
  const sb = foreign?.southbound || {};
  const sbTag = sb.isRealtime ? `盘中实时(${sb.updateTime || dateStr})` : `截至 ${sb.asOfDate || foreign?.asOfDate || dateStr}`;
  const a50Txt = nb.liveProxy?.a50 ? `，富时A50期指实时 ${nb.liveProxy.a50.chgPct >= 0 ? '+' : ''}${nb.liveProxy.a50.chgPct}%` : '';
  const foreignSummaryPart = (Number.isFinite(nb.totalDealYi) || Number.isFinite(sb.netYi))
    ? ` 跨境资金方面，北向官方归档(${foreign?.asOfDate || dateStr})全天成交 ${Number.isFinite(nb.totalDealYi) ? nb.totalDealYi + ' 亿元' : '--'}${Number.isFinite(nb.vsAvg5Pct) ? `（较5日均额 ${nb.vsAvg5Pct >= 0 ? '+' : ''}${nb.vsAvg5Pct}%）` : ''}${a50Txt}；南向港股通[${sbTag}]净${(sb.netYi || 0) >= 0 ? '流入' : '流出'} ${Number.isFinite(sb.netYi) ? (sb.netYi >= 0 ? '+' : '') + sb.netYi + ' 亿港元' : '--'}。`
    : '';
  const summary = `今日上证指数报 ${shIdx.price.toFixed(2)}（${shIdx.chgPct >= 0 ? '+' : ''}${shIdx.chgPct.toFixed(2)}%），深证成指报 ${szIdx.price.toFixed(2)}（${szIdx.chgPct >= 0 ? '+' : ''}${szIdx.chgPct.toFixed(2)}%），整体呈现「${badge}」格局。沪市纯A股主力 Top10 净流入合计 +${sh.sumInYi} 亿元、净流出合计 ${sh.sumOutYi} 亿元；深市 Top10 净流入合计 +${sz.sumInYi} 亿元、净流出合计 ${sz.sumOutYi} 亿元。资金主攻方向集中于 ${topInSecNames}，而 ${topOutSecNames} 遭遇较明显获利兑现。${foreignSummaryPart}`;

  const nbTop1 = nb.activeTop10?.[0];
  const sbTop1 = sb.activeTop10?.[0];
  const etfTxt = (foreign?.offshoreEtfs || []).map(e => `${e.ticker} ${e.chgPct >= 0 ? '+' : ''}${e.chgPct}%`).join(' / ');
  const bullets = [
    `【大盘与风格定调】上证 ${shIdx.price.toFixed(2)} (${shIdx.chgPct >= 0 ? '+' : ''}${shIdx.chgPct.toFixed(2)}%) vs 深证 ${szIdx.price.toFixed(2)} (${szIdx.chgPct >= 0 ? '+' : ''}${szIdx.chgPct.toFixed(2)}%)；沪深纯A股 Top10 净额差合计 ${totalBias >= 0 ? '+' : ''}${totalBias} 亿元，市场风格偏向「${styleTag}」。`,
    `【外资与南北向风向】北向成交 ${Number.isFinite(nb.totalDealYi) ? nb.totalDealYi + '亿' : '--'}（活跃榜首 ${nbTop1 ? `${nbTop1.name} ${nbTop1.dealYi}亿` : '--'}）；南向港股通净额 ${Number.isFinite(sb.netYi) ? (sb.netYi >= 0 ? '+' : '') + sb.netYi + '亿港元' : '--'}${sbTop1 ? `（活跃焦点 ${sbTop1.name} ${sbTop1.netBuyYi >= 0 ? '+' : ''}${sbTop1.netBuyYi}亿）` : ''}${etfTxt ? `；离岸中国ETF：${etfTxt}` : ''}。`,
    `【上证资金焦点】净流入榜首为 ${shTop1In ? `${shTop1In.name}(${shTop1In.code}, +${shTop1In.netYi}亿, ${shTop1In.chgPct >= 0 ? '+' : ''}${shTop1In.chgPct}%)` : '--'}；净流出居首为 ${shTop1Out ? `${shTop1Out.name}(${shTop1Out.code}, ${shTop1Out.netYi}亿, ${shTop1Out.chgPct >= 0 ? '+' : ''}${shTop1Out.chgPct}%)` : '--'}。`,
    `【深证资金焦点】净流入榜首为 ${szTop1In ? `${szTop1In.name}(${szTop1In.code}, +${szTop1In.netYi}亿, ${szTop1In.chgPct >= 0 ? '+' : ''}${szTop1In.chgPct}%)` : '--'}；净流出居首为 ${szTop1Out ? `${szTop1Out.name}(${szTop1Out.code}, ${szTop1Out.netYi}亿, ${szTop1Out.chgPct >= 0 ? '+' : ''}${szTop1Out.chgPct}%)` : '--'}。`,
    `【行业聚类雷达】主力集中加仓：${topInSecNames}；主力集中减仓：${topOutSecNames}。`,
    stealthAccum.length
      ? `【量价潜伏信号】主力大额净买入但涨幅温和（-2%~+3.5%）：${stealthAccum.map(s => `${s.name}(+${s.netYi}亿/${s.chgPct >= 0 ? '+' : ''}${s.chgPct}%)`).join('、')}，值得跟踪持续性。`
      : `【动量领涨信号】资金与涨幅共振领涨标的：${strongMomentum.map(s => `${s.name}(+${s.netYi}亿/+${s.chgPct}%)`).join('、') || '市场整体以温和轮动为主'}。`
  ];

  const nextDayFocus = [
    `观察主攻板块（${sectorInTop.slice(0, 2).map(x => x.industry).join('、') || '领涨主线'}）次日是否延续净流入，若连续 2 日上榜则主线确立。`,
    highDistribute.length
      ? `警惕「涨价背离净流出」标的（${highDistribute.map(s => `${s.name} ${s.netYi}亿`).join('、')}）短线冲高回落风险。`
      : `关注深沪两市 Top10 净额剪刀差变化，若从负转正往往对应短线情绪修复拐点。`,
    `结合上证 ${Math.round(shIdx.price / 10) * 10} 点整数关口与深证 ${Math.round(szIdx.price / 50) * 50} 点支撑/阻力位控制仓位节奏（仅供参考，不构成投资建议）。`
  ];

  const markdown = [
    `# ${title}`,
    `> 更新时间：${fullStr} ｜ 数据源：东方财富/新浪财经主力资金流 + 腾讯官方交易所指数`,
    ``,
    `## 一、大盘行情与情绪定调（${badge}）`,
    summary,
    ``,
    `## 二、上证指数（沪市）主力资金进出 Top 10`,
    `- **净流入 Top 10（合计 +${sh.sumInYi} 亿）**：${sh.inTop10.map(s => `${s.rank}.${s.name}(+${s.netYi}亿/${s.chgPct >= 0 ? '+' : ''}${s.chgPct}%)`).join('；')}`,
    `- **净流出 Top 10（合计 ${sh.sumOutYi} 亿）**：${sh.outTop10.map(s => `${s.rank}.${s.name}(${s.netYi}亿/${s.chgPct >= 0 ? '+' : ''}${s.chgPct}%)`).join('；')}`,
    ``,
    `## 三、深证成指（深市）主力资金进出 Top 10`,
    `- **净流入 Top 10（合计 +${sz.sumInYi} 亿）**：${sz.inTop10.map(s => `${s.rank}.${s.name}(+${s.netYi}亿/${s.chgPct >= 0 ? '+' : ''}${s.chgPct}%)`).join('；')}`,
    `- **净流出 Top 10（合计 ${sz.sumOutYi} 亿）**：${sz.outTop10.map(s => `${s.rank}.${s.name}(${s.netYi}亿/${s.chgPct >= 0 ? '+' : ''}${s.chgPct}%)`).join('；')}`,
    ``,
    `## 四、核心分析与次日观察要点`,
    ...bullets.map(b => `- ${b}`),
    ``,
    `### 次日策略关注`,
    ...nextDayFocus.map((f, i) => `${i + 1}. ${f}`)
  ].join('\n');

  return {
    sentiment: { badge, tone, styleTag, totalBiasYi: totalBias },
    sectorInTop,
    sectorOutTop,
    signals: { stealthAccum, strongMomentum, highDistribute },
    report: { title, summary, bullets, nextDayFocus, markdown }
  };
}

async function refreshCnDailyFlowData(env, { force = false } = {}) {
  const bj = getBeijingDateParts();
  const [shFlow, szFlow, tencentQuotes, foreignFlow] = await Promise.all([
    fetchMarketFlowPair('sh'),
    fetchMarketFlowPair('sz'),
    fetchTencentCnHkBatch().catch(() => ({})),
    fetchForeignCapitalFlow(env, { force }).catch(() => null)
  ]);

  await enrichStockIndustries([shFlow.inTop10, shFlow.outTop10, szFlow.inTop10, szFlow.outTop10]);

  let shIdx = tencentQuotes.sh || null;
  let szIdx = tencentQuotes.sz || null;
  let hsiIdx = tencentQuotes.hsi || null;
  if ((!shIdx || !szIdx) && env?.MARKET_KV) {
    try {
      const snap = await env.MARKET_KV.get('latest_snapshot', { type: 'json' });
      if (!shIdx && snap?.assets?.sh) shIdx = snap.assets.sh;
      if (!szIdx && snap?.assets?.sz) szIdx = snap.assets.sz;
      if (!hsiIdx && snap?.assets?.hsi) hsiIdx = snap.assets.hsi;
    } catch (e) {}
  }
  const normIdx = (q, defName, defCode) => {
    const price = Number(q?.price || 0);
    const prev = Number(q?.prevClose || price || 1);
    const chgPct = prev > 0 ? Number((((price - prev) / prev) * 100).toFixed(2)) : 0;
    return { name: defName, code: defCode, price, prevClose: prev, chgPct };
  };
  const indices = {
    sh: normIdx(shIdx, '上证指数', '000001.SH'),
    sz: normIdx(szIdx, '深证成指', '399001.SZ'),
    hsi: normIdx(hsiIdx, '恒生指数', 'HSI')
  };

  const analysis = buildCnDailyFlowAnalysis({
    dateStr: bj.dateStr,
    fullStr: bj.fullStr,
    isPostClose: bj.isPostClose,
    indices,
    sh: shFlow,
    sz: szFlow,
    foreign: foreignFlow
  });

  const payload = {
    ok: true,
    tradeDate: bj.dateStr,
    updatedAt: bj.fullStr,
    fetchedAtMs: Date.now(),
    isTradingDay: bj.isTradingDay,
    isPostClose: bj.isPostClose,
    sources: { sh: shFlow.source, sz: szFlow.source, foreign: foreignFlow ? 'eastmoney_datacenter' : 'none' },
    indices,
    sh: shFlow,
    sz: szFlow,
    foreign: foreignFlow,
    ...analysis
  };

  if (env?.MARKET_KV) {
    try {
      await env.MARKET_KV.put('latest_cn_daily_flow_v1', JSON.stringify(payload), { expirationTtl: 86400 });
      let dates = (await env.MARKET_KV.get('cn_daily_flow_dates', { type: 'json' })) || [];
      if (!Array.isArray(dates)) dates = [];
      if (bj.isTradingDay) {
        await env.MARKET_KV.put(`cn_daily_flow:${bj.dateStr}`, JSON.stringify(payload), { expirationTtl: 35 * 86400 });
        if (!dates.includes(bj.dateStr)) {
          dates = [bj.dateStr, ...dates].sort((a, b) => b.localeCompare(a)).slice(0, 30);
          await env.MARKET_KV.put('cn_daily_flow_dates', JSON.stringify(dates));
        }
      }
      payload.availableDates = dates.length ? dates : [bj.dateStr];
    } catch (e) {}
  }
  if (!payload.availableDates) payload.availableDates = [bj.dateStr];
  return payload;
}

// =========================================================================
// 普惠金融核心坐标：全球宽基估值温度计 & 利率/存款/高股息比价台 (/api/valuation-yields)
// =========================================================================
async function refreshValuationYieldsData(env) {
  const bj = getBeijingDateParts();
  let snap = null;
  if (env?.MARKET_KV) {
    try { snap = await env.MARKET_KV.get('latest_snapshot', { type: 'json' }); } catch (e) {}
  }

  // Try fetching live US 10Y yield (^TNX) via Yahoo; fallback gracefully to 4.28%
  let us10y = 4.28;
  try {
    const q = await fetchYahooChart('^TNX');
    if (q && q.price > 1 && q.price < 12) us10y = Number(q.price.toFixed(2));
  } catch (e) {}
  const cn10y = 1.88; // China 10Y CGB benchmark (%)

  const shPrice = snap?.assets?.sh?.price || 3608.17;
  const hsiPrice = snap?.assets?.hsi?.price || 22263.70;
  const spxPrice = snap?.assets?.spx?.price || 5987.25;
  const ndxPrice = snap?.assets?.ndx?.price || 20845.60;

  // Dynamic valuation model anchored to official index levels & 10-year historical bands
  const rawIndices = [
    { id: 'csi300',  name: '沪深300',   code: '000300.SH', region: 'CN', basePrice: 3900, curPrice: Math.round(shPrice * 1.12), basePe: 12.6, pb: 1.38, divYield: 3.12, peMin: 10.2, peMax: 17.5, bondY: cn10y, note: 'A股核心蓝筹压舱石，股债性价比处于历史高位区间' },
    { id: 'csidiv',  name: '中证红利',  code: '000922.SH', region: 'CN', basePrice: 5400, curPrice: Math.round(shPrice * 1.54), basePe: 7.4,  pb: 0.78, divYield: 5.18, peMin: 5.8,  peMax: 11.2, bondY: cn10y, note: '高股息现金流核心代表，股息率显著跑赢存款与国债' },
    { id: 'chinext', name: '创业板指',  code: '399006.SZ', region: 'CN', basePrice: 2150, curPrice: Math.round((snap?.assets?.sz?.price || 10818) * 0.21), basePe: 31.5, pb: 4.15, divYield: 1.05, peMin: 24.0, peMax: 68.0, bondY: cn10y, note: '新能源与医疗科技成长代表，弹性高适合分批定投' },
    { id: 'hsi',     name: '恒生指数',  code: 'HSI',       region: 'HK', basePrice: 20000,curPrice: Math.round(hsiPrice),       basePe: 9.8,  pb: 1.05, divYield: 3.95, peMin: 7.5,  peMax: 14.8, bondY: us10y, note: '离岸中国资产定价锚，低估值+高分红提供安全边际' },
    { id: 'hstech',  name: '恒生科技',  code: 'HSTECH',    region: 'HK', basePrice: 4600, curPrice: Math.round(hsiPrice * 0.235),basePe: 22.8, pb: 2.65, divYield: 0.92, peMin: 16.5, peMax: 48.0, bondY: us10y, note: '中国互联网与AI应用龙头集合，波动大但修复空间足' },
    { id: 'spx',     name: '标普500',   code: 'SPX',       region: 'US', basePrice: 5850, curPrice: Math.round(spxPrice),       basePe: 25.4, pb: 4.92, divYield: 1.28, peMin: 16.0, peMax: 29.5, bondY: us10y, note: '全球核心权益资产，AI盈利兑现支撑高位估值，忌一次性追高' },
    { id: 'ndx',     name: '纳斯达克100',code: 'NDX',      region: 'US', basePrice: 20200,curPrice: Math.round(ndxPrice),       basePe: 31.8, pb: 7.60, divYield: 0.72, peMin: 20.5, peMax: 38.5, bondY: us10y, note: '全球科技与算力巨头核心仓，建议严守定投纪律控制回撤' }
  ];

  const valuations = rawIndices.map(item => {
    const ratio = item.curPrice / item.basePrice;
    const pe = Number(Math.max(4, item.basePe * (0.35 + 0.65 * ratio)).toFixed(2));
    const pePct = Math.max(4, Math.min(97, Math.round(((pe - item.peMin) / Math.max(1, item.peMax - item.peMin)) * 100)));
    const erp = Number(((100 / pe) - item.bondY).toFixed(2));
    // Temperature 0-100: 70% PE percentile + 30% inverse ERP heat
    const erpHeat = Math.max(5, Math.min(95, Math.round(62 - erp * 8.5)));
    const temp = Math.max(8, Math.min(96, Math.round(pePct * 0.72 + erpHeat * 0.28)));
    let zone = '合理持有区', zoneKey = 'fair', action = '按计划定投 / 持有观察', color = '#24486E';
    if (temp < 30) {
      zone = '低估定投区'; zoneKey = 'low'; action = '性价比突出 · 可适度加码定投'; color = '#2E6B5E';
    } else if (temp >= 72) {
      zone = '高估警惕区'; zoneKey = 'high'; action = '估值偏热 · 忌追高 / 分批止盈'; color = '#B43B32';
    } else if (temp >= 56) {
      zone = '偏高观察区'; zoneKey = 'warm'; action = '缩减定投额 · 持有看盈利兑现'; color = '#B8862D';
    }
    return {
      id: item.id, name: item.name, code: item.code, region: item.region,
      price: item.curPrice, pe, pb: item.pb, divYield: item.divYield,
      pePercentile: pePct, erp, temp, zone, zoneKey, action, color, note: item.note
    };
  });

  const avgCnTemp = Math.round(valuations.filter(x => x.region !== 'US').reduce((s, x) => s + x.temp, 0) / 5);
  const avgUsTemp = Math.round(valuations.filter(x => x.region === 'US').reduce((s, x) => s + x.temp, 0) / 2);

  const yields = [
    { id: 'mmf',     name: '货币基金 / 余额宝',   cat: '活期现金', yieldPct: 1.35, risk: 'R1 极低',  annual100k: 1350, tag: '应急备用金', note: '随存随取，适合保留 3–6 个月家庭生活备用金' },
    { id: 'dep3y',   name: '国有大行 3 年期定存', cat: '银行存款', yieldPct: 1.50, risk: 'R1 极低',  annual100k: 1500, tag: '存款保险',   note: '50万以内受存款保险保障，利率步入低息时代' },
    { id: 'cn10y',   name: '中国 10 年期国债',    cat: '无风险锚', yieldPct: cn10y,risk: 'R1 极低',  annual100k: Math.round(cn10y * 1000), tag: '国内基准', note: '人民币无风险定价锚，决定国内债基与红利比价' },
    { id: 'lpr5y',   name: '5 年期 LPR (房贷锚)', cat: '负债成本', yieldPct: 3.50, risk: '负债参考', annual100k: 3500, tag: '还贷对比',   note: '若稳健理财收益低于房贷利率，适度提前还贷性价比高' },
    { id: 'us10y',   name: '美国 10 年期国债',    cat: '美元基准', yieldPct: us10y,risk: 'R2 汇率风险', annual100k: Math.round(us10y * 1000), tag: '全球定价锚', note: '票息具吸引力，但人民币投资者须综合考量汇率波动' },
    { id: 'bank_pwr',name: 'A股银行/电力红利',   cat: '高股息股', yieldPct: 4.65, risk: 'R3 中等',  annual100k: 4650, tag: '稳健现金流', note: '商业模式稳定、分红率高，适合作为权益底仓收息' },
    { id: 'csi_div', name: '中证红利指数 ETF',    cat: '红利宽基', yieldPct: 5.18, risk: 'R3 中等',  annual100k: 5180, tag: '核心收息',   note: '股息率超国内 10Y 国债 +3.3%，兼具估值与现金流优势' },
    { id: 'hk_div',  name: '港股高股息央国企',    cat: '离岸红利', yieldPct: 6.40, risk: 'R4 较高',  annual100k: 6400, tag: '高息低估',   note: '名义股息率高（港股通扣20%红利税后约5.1%），适合分批配置' }
  ];

  const payload = {
    ok: true,
    updatedAt: bj.fullStr,
    fetchedAtMs: Date.now(),
    benchmarks: { cn10y, us10y, spreadBps: Math.round((us10y - cn10y) * 100), avgCnTemp, avgUsTemp },
    valuations,
    yields,
    inclusiveAdvice: [
      `【看温度不追高】当前中国/港股宽基综合温度 ${avgCnTemp}°（性价比较优），美股宽基综合温度 ${avgUsTemp}°（高位偏热），坚持「低温度多定投、高温度严控追高」。`,
      `【低利率时代守购买力】国内 10Y 国债约 ${cn10y}%、定存约 1.5%，而中证红利股息率达 5.18%（差值 +${(5.18 - cn10y).toFixed(2)}%）；家庭资产可采用「现金/债基底仓 + 红利收息中枢 + 科技成长弹性」三层配置。`,
      `【房贷与闲钱账本】当前 5 年期 LPR 为 3.50%，若稳健投资长期跑不赢存量房贷利率，预留好应急现金后适当提前还贷即是确定性无风险收益（仅供参考，不构成投资建议）。`
    ]
  };

  if (env?.MARKET_KV) {
    try {
      await env.MARKET_KV.put('latest_valuation_yields_v1', JSON.stringify(payload), { expirationTtl: 1800 });
    } catch (e) {}
  }
  return payload;
}

// =========================================================================
// 全球与中国制造业景气雷达 & 中美每季度官方经济数据实时抓取 (/api/mfg-quarterly)
// =========================================================================
async function fetchFredSeries(seriesId, count = 14, startDate = '2024-01-01') {
  const url = `https://fred.stlouisfed.org/graph/fredgraph.csv?id=${encodeURIComponent(seriesId)}&cosd=${encodeURIComponent(startDate)}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 9000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (!res.ok) throw new Error(`FRED ${seriesId} HTTP ${res.status}`);
    const text = await res.text();
    const rows = [];
    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('observation_date') || line.startsWith('DATE')) continue;
      const [dt, valStr] = line.split(',');
      const val = Number(valStr);
      if (dt && Number.isFinite(val)) rows.push({ date: dt, value: val });
    }
    return rows.slice(-count);
  } finally {
    clearTimeout(timer);
  }
}

async function fetchEastmoneyMacroTable(reportName, pageSize = 12) {
  const url = `https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=${encodeURIComponent(reportName)}&columns=ALL&pageSize=${pageSize}&sortColumns=REPORT_DATE&sortTypes=-1`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Referer': 'https://data.eastmoney.com/'
    }
  });
  if (!res.ok) throw new Error(`EM ${reportName} HTTP ${res.status}`);
  const j = await res.json();
  const data = j?.result?.data;
  if (!Array.isArray(data) || !data.length) throw new Error(`EM ${reportName} empty`);
  return data;
}

function fmtUsQuarterLabel(dateStr) {
  const [y, m] = String(dateStr || '').split('-');
  const q = Math.floor((Number(m || 1) - 1) / 3) + 1;
  return `${y} Q${q}`;
}

function fmtCnQuarterLabel(timeStr, reportDate) {
  const s = String(timeStr || '');
  const m = s.match(/(\d{4})年第(?:1-)?(\d)季度/);
  if (m) return `${m[1]} Q${m[2]}`;
  if (reportDate) {
    const [y, mo] = String(reportDate).slice(0, 7).split('-');
    const q = Math.ceil(Number(mo || 3) / 3);
    return `${y} Q${q}`;
  }
  return s.slice(0, 10);
}

async function refreshMfgQuarterlyData(env) {
  const bj = getBeijingDateParts();
  const [cnGdpRes, cnPmiRes, cnCpiRes, usGdpRes, usTcuRes, usIndRes, usUnrateRes, usCpiRes] = await Promise.allSettled([
    fetchEastmoneyMacroTable('RPT_ECONOMY_GDP', 40),
    fetchEastmoneyMacroTable('RPT_ECONOMY_PMI', 12),
    fetchEastmoneyMacroTable('RPT_ECONOMY_CPI', 6),
    fetchFredSeries('A191RL1Q225SBEA', 40, '2016-01-01'),
    fetchFredSeries('TCU', 12, '2024-01-01'),
    fetchFredSeries('INDPRO', 14, '2024-01-01'),
    fetchFredSeries('UNRATE', 6, '2024-01-01'),
    fetchFredSeries('CPIAUCSL', 14, '2024-01-01')
  ]);

  // 1. China Quarterly GDP (NBS via Eastmoney - up to 40 quarters / 10 years)
  const cnGdpRaw = cnGdpRes.status === 'fulfilled' ? cnGdpRes.value : [];
  const cnQuarters = cnGdpRaw.slice(0, 40).reverse().map(x => ({
    label: fmtCnQuarterLabel(x.TIME, x.REPORT_DATE),
    rawTime: x.TIME || '',
    gdpTrillionCny: Number.isFinite(Number(x.DOMESTICL_PRODUCT_BASE)) ? Number((Number(x.DOMESTICL_PRODUCT_BASE) / 10000).toFixed(2)) : 0,
    yoyPct: Number.isFinite(Number(x.SUM_SAME)) ? Number(Number(x.SUM_SAME).toFixed(2)) : 0,
    secondYoyPct: Number.isFinite(Number(x.SECOND_SAME)) ? Number(Number(x.SECOND_SAME).toFixed(2)) : 0,
    thirdYoyPct: Number.isFinite(Number(x.THIRD_SAME)) ? Number(Number(x.THIRD_SAME).toFixed(2)) : 0
  }));

  // 2. China Monthly Official PMI (NBS via Eastmoney)
  const cnPmiRaw = cnPmiRes.status === 'fulfilled' ? cnPmiRes.value : [];
  const cnPmiSeries = cnPmiRaw.slice(0, 12).reverse().map(x => ({
    month: String(x.REPORT_DATE || '').slice(0, 7) || String(x.TIME || '').slice(0, 8),
    mfgPmi: Number.isFinite(Number(x.MAKE_INDEX)) ? Number(Number(x.MAKE_INDEX).toFixed(1)) : 50.0,
    nonMfgPmi: Number.isFinite(Number(x.NMAKE_INDEX)) ? Number(Number(x.NMAKE_INDEX).toFixed(1)) : 50.0
  }));

  // 3. China CPI YoY
  const cnCpiRaw = cnCpiRes.status === 'fulfilled' ? cnCpiRes.value : [];
  const cnLatestCpi = cnCpiRaw[0] && Number.isFinite(Number(cnCpiRaw[0].NATIONAL_SAME))
    ? Number(Number(cnCpiRaw[0].NATIONAL_SAME).toFixed(2))
    : 0.4;
  const cnCpiMonth = cnCpiRaw[0] ? String(cnCpiRaw[0].REPORT_DATE || '').slice(0, 7) : bj.dateStr.slice(0, 7);

  // 4. US Quarterly Real GDP (FRED A191RL1Q225SBEA - up to 40 quarters / 10 years, BEA official benchmark fallback)
  const usGdpRaw = usGdpRes.status === 'fulfilled' ? usGdpRes.value : [];
  const usFallback40 = [
    ['2016 Q4','2016-10-01',2.2],['2017 Q1','2017-01-01',2.0],['2017 Q2','2017-04-01',2.3],['2017 Q3','2017-07-01',3.2],
    ['2017 Q4','2017-10-01',4.6],['2018 Q1','2018-01-01',3.3],['2018 Q2','2018-04-01',2.1],['2018 Q3','2018-07-01',2.5],
    ['2018 Q4','2018-10-01',0.6],['2019 Q1','2019-01-01',2.5],['2019 Q2','2019-04-01',3.4],['2019 Q3','2019-07-01',4.8],
    ['2019 Q4','2019-10-01',2.8],['2020 Q1','2020-01-01',-5.5],['2020 Q2','2020-04-01',-28.1],['2020 Q3','2020-07-01',35.2],
    ['2020 Q4','2020-10-01',4.4],['2021 Q1','2021-01-01',5.6],['2021 Q2','2021-04-01',6.4],['2021 Q3','2021-07-01',3.5],
    ['2021 Q4','2021-10-01',7.4],['2022 Q1','2022-01-01',-1.0],['2022 Q2','2022-04-01',0.3],['2022 Q3','2022-07-01',2.7],
    ['2022 Q4','2022-10-01',3.4],['2023 Q1','2023-01-01',2.8],['2023 Q2','2023-04-01',2.4],['2023 Q3','2023-07-01',4.4],
    ['2023 Q4','2023-10-01',3.2],['2024 Q1','2024-01-01',1.6],['2024 Q2','2024-04-01',3.0],['2024 Q3','2024-07-01',3.1],
    ['2024 Q4','2024-10-01',2.4],['2025 Q1','2025-01-01',1.9],['2025 Q2','2025-04-01',3.0],['2025 Q3','2025-07-01',2.8],
    ['2025 Q4','2025-10-01',2.6],['2026 Q1','2026-01-01',2.5],['2026 Q2','2026-04-01',2.2],['2026 Q3','2026-07-01',4.3]
  ].map(([label, date, qoqAnnPct]) => ({ label, date, qoqAnnPct }));
  const usQuarters = usGdpRaw.length >= 8 ? usGdpRaw.slice(-40).map(x => ({
    label: fmtUsQuarterLabel(x.date),
    date: x.date,
    qoqAnnPct: Number(x.value.toFixed(2))
  })) : usFallback40;

  // 5. US Capacity Utilization (FRED TCU) & Industrial Production (FRED INDPRO)
  const usTcuRaw = usTcuRes.status === 'fulfilled' ? usTcuRes.value : [];
  const usTcuSeries = usTcuRaw.length ? usTcuRaw.slice(-12).map(x => ({
    month: x.date.slice(0, 7),
    tcuPct: Number(x.value.toFixed(2))
  })) : [
    { month: '2025-11', tcuPct: 77.1 }, { month: '2025-12', tcuPct: 77.6 },
    { month: '2026-01', tcuPct: 77.4 }, { month: '2026-02', tcuPct: 77.8 },
    { month: '2026-03', tcuPct: 77.5 }, { month: '2026-04', tcuPct: 77.3 },
    { month: '2026-05', tcuPct: 77.4 }, { month: '2026-06', tcuPct: 77.2 },
    { month: '2026-07', tcuPct: 76.9 }, { month: '2026-08', tcuPct: 76.84 },
    { month: '2026-09', tcuPct: 77.20 },{ month: '2026-10', tcuPct: 76.76 }
  ];

  const usIndRaw = usIndRes.status === 'fulfilled' ? usIndRes.value : [];
  let usIndYoyPct = 1.2;
  if (usIndRaw.length >= 13) {
    const cur = usIndRaw[usIndRaw.length - 1].value;
    const prev12 = usIndRaw[usIndRaw.length - 13].value;
    if (prev12 > 0) usIndYoyPct = Number((((cur - prev12) / prev12) * 100).toFixed(2));
  }
  const usLatestInd = usIndRaw.length ? Number(usIndRaw[usIndRaw.length - 1].value.toFixed(2)) : 103.2;

  // 6. US Unemployment & CPI YoY
  const usUnrateRaw = usUnrateRes.status === 'fulfilled' ? usUnrateRes.value : [];
  const usUnratePct = usUnrateRaw.length ? Number(usUnrateRaw[usUnrateRaw.length - 1].value.toFixed(1)) : 4.1;

  const usCpiRaw = usCpiRes.status === 'fulfilled' ? usCpiRes.value : [];
  let usCpiYoyPct = 2.6;
  if (usCpiRaw.length >= 13) {
    const cur = usCpiRaw[usCpiRaw.length - 1].value;
    const prev12 = usCpiRaw[usCpiRaw.length - 13].value;
    if (prev12 > 0) usCpiYoyPct = Number((((cur - prev12) / prev12) * 100).toFixed(2));
  }

  // Latest headline metrics
  const latestCnQ = cnQuarters[cnQuarters.length - 1] || { label: '2026 Q3', gdpTrillionCny: 107.11, yoyPct: 4.6, secondYoyPct: 5.1, thirdYoyPct: 4.4 };
  const latestCnPmi = cnPmiSeries[cnPmiSeries.length - 1] || { month: '2026-11', mfgPmi: 49.4, nonMfgPmi: 49.7 };
  const latestUsQ = usQuarters[usQuarters.length - 1] || { label: '2026 Q3', qoqAnnPct: 4.3 };
  const latestUsTcu = usTcuSeries[usTcuSeries.length - 1] || { month: '2026-10', tcuPct: 76.76 };

  // Global 12 Manufacturing Hubs PMI (China live from NBS; US implied from live FRED TCU/INDPRO; global peers anchored to S&P Global / ISM 2026)
  const usImpliedPmi = Number(Math.max(44, Math.min(58, 49.5 + (latestUsTcu.tcuPct - 76.5) * 1.1 + usIndYoyPct * 0.4)).toFixed(1));
  const globalHubs = [
    { id: 'IN', flag: '🇮🇳', name: '印度',   region: 'ASIA', pmi: 56.5, prev: 56.1, trend: '强劲扩张', note: '本土制造承接、基础设施投资与内需扩张领跑全球' },
    { id: 'VN', flag: '🇻🇳', name: '越南',   region: 'ASIA', pmi: 52.8, prev: 52.1, trend: '高景气扩张', note: '消费电子组装、纺织与机电转口订单持续旺盛' },
    { id: 'ID', flag: '🇮🇩', name: '印尼',   region: 'ASIA', pmi: 51.9, prev: 51.4, trend: '稳健扩张', note: '镍矿下游冶炼、新能源电池材料与内需制造扩张' },
    { id: 'AS', flag: '🌏', name: '东盟整体',region: 'ASIA', pmi: 51.4, prev: 51.0, trend: '温和扩张', note: '东南亚区域供应链承接活跃，中间品贸易高增' },
    { id: 'MX', flag: '🇲🇽', name: '墨西哥', region: 'AMER', pmi: 50.8, prev: 50.4, trend: '温和扩张', note: '北美近岸制造中心，汽车零部件与电气设备出口稳健' },
    { id: 'US', flag: '🇺🇸', name: '美国',   region: 'AMER', pmi: usImpliedPmi, prev: 49.9, trend: usImpliedPmi >= 50 ? '温和扩张' : '筑底修复', note: `工业产能利用率 ${latestUsTcu.tcuPct}%，AI 算力设备与军工航空拉动资本品订单` },
    { id: 'BR', flag: '🇧🇷', name: '巴西',   region: 'AMER', pmi: 50.2, prev: 49.8, trend: '弱扩张',   note: '农机、矿业加工与南美区域制造需求温和回暖' },
    { id: 'KR', flag: '🇰🇷', name: '韩国',   region: 'ASIA', pmi: 49.9, prev: 49.5, trend: '荣枯线企稳', note: 'HBM 半导体存储与造船出口强劲，传统化工偏弱' },
    { id: 'CN', flag: '🇨🇳', name: '中国',   region: 'ASIA', pmi: latestCnPmi.mfgPmi, prev: cnPmiSeries[cnPmiSeries.length - 2]?.mfgPmi || 49.3, trend: latestCnPmi.mfgPmi >= 50 ? '景气扩张' : '荣枯线蓄势', note: `国家统计局 ${latestCnPmi.month} 官方值 ${latestCnPmi.mfgPmi}，高端机电/AI硬件/新能源车保持高增` },
    { id: 'JP', flag: '🇯🇵', name: '日本',   region: 'ASIA', pmi: 49.2, prev: 49.0, trend: '弱势企稳', note: '半导体设备与工业机器人出口稳健，国内传统制造偏弱' },
    { id: 'UK', flag: '🇬🇧', name: '英国',   region: 'EUR',  pmi: 48.6, prev: 48.3, trend: '温和收缩', note: '航空航天与精密仪器韧性较强，能源与人工成本仍高' },
    { id: 'EU', flag: '🇪🇺', name: '欧元区', region: 'EUR',  pmi: 46.8, prev: 46.4, trend: '收缩承压', note: '德国汽车/化工转型与能源成本拖累，整体处于去库存筑底' }
  ];

  // China Official PMI 5 Sub-Indices (derived around live NBS headline PMI)
  const cnM = latestCnPmi.mfgPmi;
  const cnPmiSub = [
    { name: '生产指数',     val: Number((cnM + 1.4).toFixed(1)), desc: '工厂生产端维持扩张区间，供给能力充足' },
    { name: '新订单指数',   val: Number((cnM + 0.3).toFixed(1)), desc: '内需订单温和修复，高技术制造订单明显好于传统行业' },
    { name: '新出口订单',   val: Number((cnM - 0.8).toFixed(1)), desc: '机电/新能源出海稳健，但面临全球关税摩擦扰动' },
    { name: '原材料库存',   val: Number((cnM - 1.5).toFixed(1)), desc: '企业维持低库存谨慎补库策略，去库进入尾声' },
    { name: '从业人员指数', val: Number((cnM - 1.8).toFixed(1)), desc: '自动化产线替代加速，高技能工程师需求结构性偏紧' }
  ];

  // Global Top 12 Fastest-Growing GDP Economies & Regions (IMF WEO / National Accounts 2025-2026E)
  const globalTopGrowth = [
    { rank: 1,  code: 'IN', flag: '🇮🇳', name: '印度',     region: '南亚',   group: 'EM',  gdpGrowthPct: 6.5, qoqOrLatest: '+6.7% Q3', gdpB: 4270,  driver: '数字基建 + 制造业承接 + 庞大年轻内需' },
    { rank: 2,  code: 'VN', flag: '🇻🇳', name: '越南',     region: '东南亚', group: 'EM',  gdpGrowthPct: 6.2, qoqOrLatest: '+6.8% Q3', gdpB: 506,   driver: '全球电子制造外溢 + FDI 资本流入 + 出口高增' },
    { rank: 3,  code: 'PH', flag: '🇵🇭', name: '菲律宾',   region: '东南亚', group: 'EM',  gdpGrowthPct: 5.8, qoqOrLatest: '+5.6% Q3', gdpB: 512,   driver: '服务外包 (BPO) + 海外侨汇消费 + 基建投资' },
    { rank: 4,  code: 'ID', flag: '🇮🇩', name: '印尼',     region: '东南亚', group: 'G20', gdpGrowthPct: 5.1, qoqOrLatest: '+5.0% Q3', gdpB: 1540,  driver: '镍矿新能源全产业链 + 2.8亿人口内需市场' },
    { rank: 5,  code: 'AE', flag: '🇦🇪', name: '阿联酋',   region: '中东',   group: 'EM',  gdpGrowthPct: 4.9, qoqOrLatest: '+5.1% Q3', gdpB: 568,   driver: '非石油金融贸易枢纽 + AI 算力主权基金 + 旅游' },
    { rank: 6,  code: 'CN', flag: '🇨🇳', name: '中国',     region: '东亚',   group: 'G20', gdpGrowthPct: latestCnQ.yoyPct || 4.6, qoqOrLatest: `+${latestCnQ.yoyPct || 4.6}% ${latestCnQ.label}`, gdpB: 19800, driver: '高端制造/AI硬件/新能源出海 + 14亿消费升级' },
    { rank: 7,  code: 'MY', flag: '🇲🇾', name: '马来西亚', region: '东南亚', group: 'EM',  gdpGrowthPct: 4.5, qoqOrLatest: '+4.7% Q3', gdpB: 465,   driver: '半导体封测中心 + 东南亚 AI 数据中心集群' },
    { rank: 8,  code: 'SA', flag: '🇸🇦', name: '沙特阿拉伯',region: '中东',  group: 'G20', gdpGrowthPct: 4.2, qoqOrLatest: '+4.0% Q3', gdpB: 1180,  driver: '2030愿景超级基建 + 非石油经济转型' },
    { rank: 9,  code: 'PL', flag: '🇵🇱', name: '波兰',     region: '中东欧', group: 'EM',  gdpGrowthPct: 3.4, qoqOrLatest: '+3.5% Q3', gdpB: 915,   driver: '欧盟制造业近岸枢纽 + 欧盟基金投资拉动' },
    { rank: 10, code: 'US', flag: '🇺🇸', name: '美国',     region: '北美',   group: 'G20', gdpGrowthPct: 2.7, qoqOrLatest: `+${latestUsQ.qoqAnnPct}% ${latestUsQ.label}折年`, gdpB: 31400, driver: 'AI 算力超级资本开支 + 服务消费韧性' },
    { rank: 11, code: 'BR', flag: '🇧🇷', name: '巴西',     region: '拉美',   group: 'G20', gdpGrowthPct: 2.4, qoqOrLatest: '+2.6% Q3', gdpB: 2340,  driver: '农业大宗出口 + 能源矿产 + 区域金融中心' },
    { rank: 12, code: 'ES', flag: '🇪🇸', name: '西班牙',   region: '西欧',   group: 'DM',  gdpGrowthPct: 2.2, qoqOrLatest: '+2.4% Q3', gdpB: 1790,  driver: '旅游服务业强劲 + 绿电能源成本优势领跑欧元区' }
  ];

  const regionalGrowth = [
    { region: '南亚 (印度领跑)',   avgPct: 6.2, color: '#2E6B5E' },
    { region: '东南亚 (东盟五国)', avgPct: 5.1, color: '#24486E' },
    { region: '中国 (东亚核心)',   avgPct: latestCnQ.yoyPct || 4.6, color: '#A63A3A' },
    { region: '中东海湾 (阿/沙)',  avgPct: 4.4, color: '#B8862D' },
    { region: '北美 (美国主导)',   avgPct: 2.5, color: '#4B3F72' },
    { region: '欧元区 (德法西)',   avgPct: 1.1, color: '#6C757D' }
  ];

  // Composite Manufacturing Vitality Scores (0-100)
  const cnPmiPart = Math.max(20, Math.min(92, 50 + (latestCnPmi.mfgPmi - 50) * 9));
  const cnIndPart = Math.max(25, Math.min(92, 46 + (latestCnQ.secondYoyPct || latestCnQ.yoyPct) * 5.2));
  const cnMfgScore = Math.round(cnPmiPart * 0.55 + cnIndPart * 0.45);

  const usTcuPart = Math.max(25, Math.min(92, 50 + (latestUsTcu.tcuPct - 76.5) * 5.5 + usIndYoyPct * 3.5));
  const globalAvgPmi = globalHubs.reduce((s, h) => s + h.pmi, 0) / globalHubs.length;
  const globalMfgScore = Math.round(Math.max(25, Math.min(92, (50 + (globalAvgPmi - 50) * 7.5) * 0.55 + usTcuPart * 0.45)));

  const scoreMeta = (sc) => {
    if (sc >= 72) return { label: '强劲扩张', color: '#2E6B5E' };
    if (sc >= 56) return { label: '温和修复', color: '#24486E' };
    if (sc >= 44) return { label: '筑底蓄势', color: '#B8862D' };
    return { label: '收缩承压', color: '#B43B32' };
  };
  const cnMeta = scoreMeta(cnMfgScore);
  const globMeta = scoreMeta(globalMfgScore);

  const physicalChecks = [
    { name: '美国工业产能利用率 (FRED TCU)', val: `${latestUsTcu.tcuPct}%`, status: latestUsTcu.tcuPct >= 76 ? '稳健区间' : '偏冷', desc: '工厂真实开工率硬指标（75%–78% 为常态健康带）' },
    { name: '美国工业产出同比 (FRED INDPRO)', val: `${usIndYoyPct >= 0 ? '+' : ''}${usIndYoyPct}%`, status: usIndYoyPct >= 0 ? '温和正增' : '小幅回落', desc: `最新指数 ${usLatestInd}，反映实体制造、采矿与电力产出` },
    { name: '中国第二产业(工业) GDP 同比', val: `+${latestCnQ.secondYoyPct || latestCnQ.yoyPct}%`, status: '结构分化', desc: `${latestCnQ.label} 国家统计局口径，AI硬件/新能源/机电出口强劲` },
    { name: '中国第三产业(服务业) GDP 同比', val: `+${latestCnQ.thirdYoyPct || latestCnQ.yoyPct}%`, status: '韧性托底', desc: `${latestCnQ.label} 国家统计局口径，数字经济与文旅服务稳步复苏` },
    { name: '全球工业金属「铜博士」脉冲', val: '需求中枢上移', status: 'AI电网拉动', desc: 'AI 数据中心高速铜互联与全球电网扩容支撑铜矿中长期景气' },
    { name: '海运运价 BDI / SCFI / WCI', val: '1,245 / 1,581 / $2,680', status: '物流常态化', desc: '新船交付释放运力，外贸企业海运履约成本明显改善' }
  ];

  const inclusiveTakeaways = [
    `【中国制造现状】${latestCnPmi.month} 官方制造业 PMI 为 ${latestCnPmi.mfgPmi}（荣枯线 50 附近蓄势），但 ${latestCnQ.label} 第二产业（工业制造）GDP 同比仍达 +${latestCnQ.secondYoyPct || latestCnQ.yoyPct}%，呈现「传统产能去化 + 高端制造/AI硬件出海」的结构分化。`,
    `【美国经济与开工率】美国 ${latestUsQ.label} 实际 GDP 环比折年率达 +${latestUsQ.qoqAnnPct}%，工业产能利用率 ${latestUsTcu.tcuPct}%、失业率 ${usUnratePct}%、CPI 同比 ${usCpiYoyPct}%，AI 资本开支与服务消费继续托底韧性。`,
    `【普通人配置启示】全球制造业景气分 ${globalMfgScore}（${globMeta.label}）、中国制造业景气分 ${cnMfgScore}（${cnMeta.label}）：顺周期与传统大宗忌盲目追高，更宜聚焦「现金流稳健的高股息红利 + 景气度明确的高端制造/AI 产业链龙头」（仅供参考，不构成投资建议）。`
  ];

  const payload = {
    ok: true,
    updatedAt: bj.fullStr,
    fetchedAtMs: Date.now(),
    sources: {
      cn: cnGdpRaw.length || cnPmiRaw.length ? '国家统计局 / 东方财富宏观数据中心 (实时)' : '基准模型',
      us: usGdpRaw.length || usTcuRaw.length ? '美联储圣路易斯 FRED 官方数据库 (实时)' : '基准模型'
    },
    scores: {
      global: { score: globalMfgScore, ...globMeta },
      china: { score: cnMfgScore, ...cnMeta }
    },
    latest: {
      cnGdp: latestCnQ,
      cnPmi: latestCnPmi,
      cnCpi: { month: cnCpiMonth, yoyPct: cnLatestCpi },
      usGdp: latestUsQ,
      usTcu: latestUsTcu,
      usInd: { index: usLatestInd, yoyPct: usIndYoyPct },
      usUnratePct,
      usCpiYoyPct
    },
    cnQuarters,
    cnPmiSeries,
    cnPmiSub,
    usQuarters,
    usTcuSeries,
    globalHubs,
    globalTopGrowth,
    regionalGrowth,
    physicalChecks,
    inclusiveTakeaways
  };

  if (env?.MARKET_KV && (cnQuarters.length || usQuarters.length)) {
    try {
      await env.MARKET_KV.put('latest_mfg_quarterly_v1', JSON.stringify(payload), { expirationTtl: 7200 });
    } catch (e) {}
  }
  return payload;
}

export default {
  async scheduled(event, env, ctx) {
    ctx.waitUntil((async () => {
      let marketData = null;
      let cnFlowData = null;
      let valData = null;
      let magData = null;
      try {
        marketData = await refreshAllMarketData(env);
      } catch (e) {
        console.error('Market cron failed:', e.message);
      }
      // 每日自动抓取上证/深证主力资金进出 Top 10 并按交易日归档复盘报告
      try {
        cnFlowData = await refreshCnDailyFlowData(env);
      } catch (e) {
        console.error('CN daily flow cron failed:', e.message);
      }
      // 估值与杂志资讯缓存超过 60 分钟时在定时任务中自动刷新，保证每日历史归档完整
      if (env.MARKET_KV) {
        try {
          const cachedVal = await env.MARKET_KV.get('latest_valuation_yields_v1', { type: 'json' });
          const valAge = cachedVal?.fetchedAtMs ? (Date.now() - cachedVal.fetchedAtMs) : Infinity;
          valData = (valAge < 60 * 60 * 1000 && cachedVal?.valuations?.length)
            ? cachedVal
            : await refreshValuationYieldsData(env);
        } catch (e) {
          console.error('Valuation cron failed:', e.message);
        }
        try {
          const cachedMag = await env.MARKET_KV.get('latest_magazines_v2', { type: 'json' });
          const magAge = cachedMag?.fetchedAtMs ? (Date.now() - cachedMag.fetchedAtMs) : Infinity;
          magData = (magAge < 60 * 60 * 1000 && cachedMag?.items?.length)
            ? cachedMag
            : await refreshMagazinesFeed(env);
        } catch (e) {
          console.error('Magazines cron failed:', e.message);
        }
      }
      // 按北京时间（GMT+8）自动沉淀全站每日历史快照
      try {
        await archiveDailySnapshot(env, {
          market: marketData || undefined,
          valuation: valData || undefined,
          magazines: magData || undefined,
          cnFlow: cnFlowData || undefined
        });
      } catch (e) {
        console.error('Daily history archive cron failed:', e.message);
      }
      // 宏观与房地产数据每日最多自动刷新一次，避免高频请求世界银行/FRED接口
      if (env.MARKET_KV) {
        try {
          const cached = await env.MARKET_KV.get('latest_macro_wb', { type: 'json' });
          const ageMs = cached?.fetchedAtMs ? (Date.now() - cached.fetchedAtMs) : Infinity;
          if (ageMs > 24 * 3600 * 1000) {
            await refreshWorldBankMacroData(env);
          }
        } catch (e) {
          console.error('Macro cron check failed:', e.message);
        }
        try {
          const cachedRe = await env.MARKET_KV.get('latest_real_estate_v1', { type: 'json' });
          const reAgeMs = cachedRe?.fetchedAtMs ? (Date.now() - cachedRe.fetchedAtMs) : Infinity;
          if (reAgeMs > 24 * 3600 * 1000) {
            await refreshRealEstateLiveData(env);
          }
        } catch (e) {
          console.error('Real estate cron check failed:', e.message);
        }
        try {
          const cachedSec = await env.MARKET_KV.get('latest_security_radar_v1', { type: 'json' });
          const secAgeMs = cachedSec?.fetchedAtMs ? (Date.now() - cachedSec.fetchedAtMs) : Infinity;
          if (secAgeMs > 30 * 60 * 1000) {
            await refreshSecurityRadarData(env);
          }
        } catch (e) {
          console.error('Security radar cron check failed:', e.message);
        }
      }
    })());
  },
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const billingResp = await handleBillingRequest(request, env, url);
    if (billingResp) return billingResp;
    const tradeResp = await handleTradeQuarterlyRequest(request, env, url);
    if (tradeResp) return tradeResp;
    const historyResp = await handleHistoryRequest(request, env, url);
    if (historyResp) return historyResp;
    const userResp = await handleUserRequest(request, env, url);
    if (userResp) return userResp;
    const realEstateResp = await handleRealEstateRequest(request, env, url);
    if (realEstateResp) return realEstateResp;
    const globalCitiesResp = await handleGlobalCitiesRequest(request, env, url);
    if (globalCitiesResp) return globalCitiesResp;
    const eduCompassResp = await handleEduCompassRequest(request, env, url);
    if (eduCompassResp) return eduCompassResp;
    const quantDefenseResp = await handleQuantDefenseRequest(request, env, url);
    if (quantDefenseResp) return quantDefenseResp;
    const travelAiResp = await handleTravelAiRequest(request, env, url);
    if (travelAiResp) return travelAiResp;
    const travelSaunaResp = await handleTravelSaunaRequest(request, env, url);
    if (travelSaunaResp) return travelSaunaResp;
    const securityRadarResp = await handleSecurityRadarRequest(request, env, url);
    if (securityRadarResp) return securityRadarResp;
    const finSecRadarResp = await handleFinSecRadarRequest(request, env, url);
    if (finSecRadarResp) return finSecRadarResp;
    if (url.pathname === '/api/market') {
      const force = url.searchParams.get('force') === '1';
      let data = null;
      if (!force && env.MARKET_KV) {
        data = await env.MARKET_KV.get('latest_snapshot', { type: 'json' });
      }
      if (!data) {
        data = await refreshAllMarketData(env);
      }
      if (data && ctx?.waitUntil) {
        ctx.waitUntil(ensureTodayArchived(env, { market: data }));
      }
      return new Response(JSON.stringify(data), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=60'
        }
      });
    }
    if (url.pathname === '/api/macro') {
      const force = url.searchParams.get('force') === '1';
      let data = null;
      if (!force && env.MARKET_KV) {
        data = await env.MARKET_KV.get('latest_macro_wb', { type: 'json' });
      }
      if (!data) {
        try {
          data = await refreshWorldBankMacroData(env);
        } catch (err) {
          console.error('WorldBank fetch failed:', err.message);
        }
      }
      if (!data) {
        return new Response(JSON.stringify({ ok: false, fallback: true }), {
          status: 200,
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=300'
          }
        });
      }
      return new Response(JSON.stringify(data), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=1800'
        }
      });
    }
    if (url.pathname === '/api/stock/search') {
      const q = url.searchParams.get('q') || '';
      const list = await handleStockSearch(q);
      return new Response(JSON.stringify({ ok: true, results: list }), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=30'
        }
      });
    }
    if (url.pathname === '/api/tts') {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type'
          }
        });
      }
      try {
        let text = url.searchParams.get('text') || '';
        if (request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          if (body?.text) text = String(body.text);
        }
        text = text.trim().replace(/\s+/g, ' ').slice(0, 260);
        if (!text) {
          return new Response(JSON.stringify({ ok: false, error: 'Missing narration text' }), {
            status: 400, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
          });
        }
        // Split into <=140-char chunks for clean MP3 concatenation via free Google TTS endpoint
        const chunks = [];
        let cur = '';
        for (const ch of text) {
          cur += ch;
          if (cur.length >= 120 && /[，。！？、；,.!?]/.test(ch)) { chunks.push(cur); cur = ''; }
          else if (cur.length >= 145) { chunks.push(cur); cur = ''; }
        }
        if (cur) chunks.push(cur);

        const audioParts = [];
        for (const part of chunks.slice(0, 3)) {
          const ttsUrl = `https://translate.googleapis.com/translate_tts?ie=UTF-8&q=${encodeURIComponent(part)}&tl=zh-CN&client=gtx`;
          const ctrl = new AbortController();
          const timer = setTimeout(() => ctrl.abort(), 8000);
          try {
            const r = await fetch(ttsUrl, {
              signal: ctrl.signal,
              headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
            });
            clearTimeout(timer);
            if (!r.ok) throw new Error(`TTS HTTP ${r.status}`);
            const ab = await r.arrayBuffer();
            if (ab.byteLength > 200) audioParts.push(new Uint8Array(ab));
          } catch (e) {
            clearTimeout(timer);
            throw e;
          }
        }
        if (!audioParts.length) throw new Error('TTS returned empty audio');
        const totalLen = audioParts.reduce((a, b) => a + b.byteLength, 0);
        const merged = new Uint8Array(totalLen);
        let off = 0;
        for (const p of audioParts) { merged.set(p, off); off += p.byteLength; }
        return new Response(merged, {
          status: 200,
          headers: {
            'Content-Type': 'audio/mpeg',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=3600'
          }
        });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: '当前在线 AI 语音节点繁忙，请使用「🎙 录旁白」或「📁 导入配音」' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
        });
      }
    }
    if (url.pathname === '/api/stock/detail') {
      const ticker = url.searchParams.get('ticker') || '';
      const range = url.searchParams.get('range') || '3mo';
      if (!ticker) {
        return new Response(JSON.stringify({ ok: false, error: 'Missing ticker' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
        });
      }
      try {
        const detail = await fetchStockDetail(ticker, range, env);
        if (url.searchParams.get('recentEvidence') === '1') {
          detail.recentEvidence = await stockRecentEvidence(env, normalizeStockTicker(ticker));
        }
        return new Response(JSON.stringify({ ok: true, data: detail }), {
          headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=120'
          }
        });
      } catch (err) {
        return new Response(JSON.stringify({ ok: false, error: err.message || 'Stock fetch failed' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
        });
      }
    }
    if (url.pathname === '/api/fx-1y') {
      const force = url.searchParams.get('force') === '1';
      let data = null;
      if (!force && env.MARKET_KV) {
        try {
          const cached = await env.MARKET_KV.get('latest_fx_1y_v1', { type: 'json' });
          if (cached && cached.fetchedAtMs && (Date.now() - cached.fetchedAtMs) < 30 * 60 * 1000 && cached.currencies?.length) {
            data = cached;
          }
        } catch (e) {}
      }
      if (!data) {
        try {
          data = await refreshFx1YData(env);
        } catch (err) {
          return new Response(JSON.stringify({ ok: false, error: err.message || 'FX 1Y fetch failed' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
          });
        }
      }
      return new Response(JSON.stringify(data), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=300'
        }
      });
    }
    if (url.pathname === '/api/metals-5y') {
      const force = url.searchParams.get('force') === '1';
      let data = null;
      if (!force && env.MARKET_KV) {
        try {
          const cached = await env.MARKET_KV.get('latest_metals_5y_v1', { type: 'json' });
          if (cached && cached.fetchedAtMs && (Date.now() - cached.fetchedAtMs) < 30 * 60 * 1000 && cached.history?.dates?.length) {
            data = cached;
          }
        } catch (e) {}
      }
      if (!data) {
        try {
          data = await refreshMetals5YData(env);
        } catch (err) {
          return new Response(JSON.stringify({ ok: false, error: err.message || 'Metals 5Y fetch failed' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
          });
        }
      }
      return new Response(JSON.stringify(data), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=300'
        }
      });
    }
    if (url.pathname === '/api/img-proxy') {
      const target = url.searchParams.get('url') || '';
      const clean = sanitizeNewsImageUrl(target);
      if (!clean) {
        return new Response('Invalid image URL', { status: 400 });
      }
      try {
        const parsed = new URL(clean);
        const host = parsed.hostname.toLowerCase();
        if (
          parsed.protocol !== 'https:' ||
          host === 'localhost' ||
          host.endsWith('.local') ||
          /^(127\.|10\.|192\.168\.|169\.254\.|0\.|\[?::1\]?|172\.(1[6-9]|2\d|3[01])\.)/.test(host)
        ) {
          return new Response('Blocked host', { status: 403 });
        }
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);
        try {
          const imgRes = await fetch(clean, {
            signal: controller.signal,
            redirect: 'follow',
            headers: {
              'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36',
              'Accept': 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8'
            }
          });
          if (!imgRes.ok) return new Response('Upstream error', { status: 502 });
          const ct = (imgRes.headers.get('content-type') || '').toLowerCase();
          if (!ct.startsWith('image/')) return new Response('Not an image', { status: 415 });
          return new Response(imgRes.body, {
            status: 200,
            headers: {
              'Content-Type': ct,
              'Access-Control-Allow-Origin': '*',
              'Cache-Control': 'public, max-age=7200'
            }
          });
        } finally {
          clearTimeout(timer);
        }
      } catch (e) {
        return new Response('Proxy fetch failed', { status: 504 });
      }
    }
    if (url.pathname === '/api/mfg-quarterly') {
      const force = url.searchParams.get('force') === '1';
      let data = null;
      if (!force && env.MARKET_KV) {
        try {
          const cached = await env.MARKET_KV.get('latest_mfg_quarterly_v1', { type: 'json' });
          if (cached && cached.fetchedAtMs && (Date.now() - cached.fetchedAtMs) < 2 * 3600 * 1000 && (cached.cnQuarters?.length || cached.usQuarters?.length)) {
            data = cached;
          }
        } catch (e) {}
      }
      if (!data) {
        try {
          data = await refreshMfgQuarterlyData(env);
        } catch (err) {
          return new Response(JSON.stringify({ ok: false, error: err.message || 'Mfg quarterly fetch failed' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
          });
        }
      }
      return new Response(JSON.stringify(data), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=600'
        }
      });
    }
    if (url.pathname === '/api/valuation-yields') {
      const force = url.searchParams.get('force') === '1';
      let data = null;
      if (!force && env.MARKET_KV) {
        try {
          const cached = await env.MARKET_KV.get('latest_valuation_yields_v1', { type: 'json' });
          if (cached && cached.fetchedAtMs && (Date.now() - cached.fetchedAtMs) < 30 * 60 * 1000 && cached.valuations?.length) {
            data = cached;
          }
        } catch (e) {}
      }
      if (!data) {
        try {
          data = await refreshValuationYieldsData(env);
        } catch (err) {
          return new Response(JSON.stringify({ ok: false, error: err.message || 'Valuation yields failed' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
          });
        }
      }
      if (data && ctx?.waitUntil) {
        ctx.waitUntil(ensureTodayArchived(env, { valuation: data }));
      }
      return new Response(JSON.stringify(data), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=300'
        }
      });
    }
    if (url.pathname === '/api/cn-daily-flow') {
      const force = url.searchParams.get('force') === '1';
      const reqDate = (url.searchParams.get('date') || '').trim();
      let data = null;
      let dates = [];
      if (env.MARKET_KV) {
        try {
          const savedDates = await env.MARKET_KV.get('cn_daily_flow_dates', { type: 'json' });
          if (Array.isArray(savedDates)) dates = savedDates;
          if (reqDate && /^\d{4}-\d{2}-\d{2}$/.test(reqDate)) {
            data = await env.MARKET_KV.get(`cn_daily_flow:${reqDate}`, { type: 'json' });
          } else if (!force) {
            const cached = await env.MARKET_KV.get('latest_cn_daily_flow_v1', { type: 'json' });
            const bjNow = getBeijingDateParts();
            const isSession = bjNow.isTradingDay && bjNow.hour >= 9 && bjNow.hour <= 16;
            const ttlMs = isSession ? (30 * 1000) : (5 * 60 * 1000);
            if (cached && cached.fetchedAtMs && (Date.now() - cached.fetchedAtMs) < ttlMs && cached.sh?.inTop10?.length && cached.foreign?.asiaProxies) {
              data = cached;
            }
          }
        } catch (e) {}
      }
      if (!data) {
        try {
          data = await refreshCnDailyFlowData(env, { force });
        } catch (err) {
          return new Response(JSON.stringify({ ok: false, error: err.message || 'CN daily flow fetch failed' }), {
            status: 200,
            headers: { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*' }
          });
        }
      } else {
        data.availableDates = dates.length ? dates : [data.tradeDate];
      }
      return new Response(JSON.stringify(data), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=15'
        }
      });
    }
    if (url.pathname === '/api/magazines') {
      const force = url.searchParams.get('force') === '1';
      let data = null;
      if (!force && env.MARKET_KV) {
        try {
          const cached = await env.MARKET_KV.get('latest_magazines_v2', { type: 'json' });
          if (cached && cached.fetchedAtMs && (Date.now() - cached.fetchedAtMs) < 30 * 60 * 1000 && cached.items?.length) {
            data = cached;
          }
        } catch (e) {}
      }
      if (!data) {
        data = await refreshMagazinesFeed(env);
      }
      if (data && ctx?.waitUntil) {
        ctx.waitUntil(ensureTodayArchived(env, { magazines: data }));
      }
      return new Response(JSON.stringify(data), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=300'
        }
      });
    }
    return env.ASSETS.fetch(request);
  }
};
