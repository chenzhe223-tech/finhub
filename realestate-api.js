// Global & China Real Estate Live Overlay Engine (/api/real-estate)
// Zero-API-key official public sources:
//   - BIS Selected Residential Property Prices via FRED CSV (Q*R628BIS, 2016-2026)
//   - US Housing Pulse via FRED CSV (MORTGAGE30US, CSUSHPINSA, MSPUS, HOUST)
//   - China NBS 70-City House Price Index via Eastmoney DataCenter (RPT_ECONOMY_HOUSE_PRICE)
//   - China 5Y LPR via Eastmoney DataCenter (RPT_ECONOMY_LPR)
//   - China National Real Estate Development & Sales via Eastmoney DataCenter (RPT_ECONOMY_HOUSE_INVEST)
//   - China Top 10 Developers Monthly Sales Filings via Eastmoney Public Announcements + KV Admin Override

const KV_KEY = 'latest_real_estate_v1';
const KV_DEVS_OVERRIDE_KEY = 'real_estate_top10_devs_override_v1';
const KV_TTL_SECONDS = 86400; // 24 hours
const KV_DEVS_OVERRIDE_TTL_SECONDS = 90 * 86400; // 90 days

export const TOP_DEVELOPER_FILING_SPECS = [
  { name: '保利发展', en: 'Poly Developments', ownership: '央企', code: '600048', market: 'A', defaultEquityRatio: 0.77, titleHints: ['销售情况简报', '签约销售'] },
  { name: '中海地产', en: 'COLI', ownership: '央企', code: '00688', market: 'HK', defaultEquityRatio: 0.87, titleHints: ['物业销售', '合约物业销售', '销售简报'] },
  { name: '华润置地', en: 'CR Land', ownership: '央企', code: '01109', market: 'HK', defaultEquityRatio: 0.71, titleHints: ['营运数据', '未经审核营运数据', '合同销售'] },
  { name: '绿城中国', en: 'Greentown China', ownership: '混合', code: '03900', market: 'HK', defaultEquityRatio: 0.67, titleHints: ['营运数据', '未经审核营运数据', '合同销售'] },
  { name: '招商蛇口', en: 'CMSK', ownership: '央企', code: '001979', market: 'A', defaultEquityRatio: 0.69, titleHints: ['销售及近期购得土地', '销售情况简报', '签约销售'] },
  { name: '建发房产', en: 'C&D Real Estate', ownership: '地方国企', code: '01908', market: 'HK', defaultEquityRatio: 0.73, titleHints: ['营运数据', '未经审核营运数据', '合同销售'], scopeNote: '建发国际上市口径' },
  { name: '越秀地产', en: 'Yuexiu Property', ownership: '地方国企', code: '00123', market: 'HK', defaultEquityRatio: 0.72, titleHints: ['销售资料', '未经审核销售资料', '合同销售'] },
  { name: '滨江集团', en: 'Binjiang Group', ownership: '民企', code: '002244', market: 'A', defaultEquityRatio: 0.55, titleHints: ['销售情况', '经营简报', '签约销售'] },
  { name: '万科地产', en: 'China Vanke', ownership: '混合', code: '000002', market: 'A', defaultEquityRatio: 0.66, titleHints: ['销售及近期新增项目', '销售情况简报', '合同销售'] },
  { name: '中国铁建', en: 'CRCC Real Estate', ownership: '央企', code: '601186', market: 'A', defaultEquityRatio: 0.75, titleHints: ['主要经营数据', '房地产开发'] }
];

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

export function normalizeAnnualRebased(rows, years = null) {
  if (!Array.isArray(rows) || !rows.length) return null;
  const byYear = new Map();
  let maxRowYear = 2026;
  for (const r of rows) {
    if (!Number.isFinite(r.year) || !Number.isFinite(r.value)) continue;
    if (r.year > maxRowYear) maxRowYear = r.year;
    const bucket = byYear.get(r.year) || [];
    bucket.push(r.value);
    byYear.set(r.year, bucket);
  }
  const targetYears = Array.isArray(years) && years.length
    ? years
    : Array.from({ length: Math.max(1, maxRowYear - 2016 + 1) }, (_, idx) => 2016 + idx);
  const baseBucket = byYear.get(targetYears[0]);
  if (!baseBucket || !baseBucket.length) return null;
  const baseVal = baseBucket.reduce((a, b) => a + b, 0) / baseBucket.length;
  if (!Number.isFinite(baseVal) || baseVal <= 0) return null;

  const series = targetYears.map((yr) => {
    const b = byYear.get(yr);
    if (!b || !b.length) return null;
    const avg = b.reduce((a, c) => a + c, 0) / b.length;
    return round1((avg / baseVal) * 100);
  });
  const latestRow = rows[rows.length - 1];
  return {
    years: targetYears,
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

  const parseRow = (r) => {
    if (!r) return null;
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
      year: /^\d{4}/.test(reportDate) ? Number(reportDate.slice(0, 4)) : null,
      month: /^\d{4}-\d{2}/.test(reportDate) ? Number(reportDate.slice(5, 7)) : null,
      reInvestmentWanYi,
      reInvestmentYoyPct,
      newStartsYiSqm,
      newStartsYoyPct,
      salesAreaYiSqm,
      salesAreaYoyPct,
      salesValueWanYi,
      salesValueYoyPct
    };
  };

  const parsedList = rows.map(parseRow).filter(Boolean);
  if (!parsedList.length) return null;
  const latest = parsedList[0];

  // Collect latest observation per year (2016+) so multi-year auto-rollover stays exact
  const annualByYear = {};
  for (const item of parsedList) {
    if (!item.year || item.year < 2016) continue;
    const prev = annualByYear[item.year];
    if (!prev || (item.month || 0) > (prev.month || 0)) {
      annualByYear[item.year] = item;
    }
  }

  return {
    reportDate: latest.reportDate,
    reInvestmentWanYi: latest.reInvestmentWanYi,
    reInvestmentYoyPct: latest.reInvestmentYoyPct,
    newStartsYiSqm: latest.newStartsYiSqm,
    newStartsYoyPct: latest.newStartsYoyPct,
    salesAreaYiSqm: latest.salesAreaYiSqm,
    salesAreaYoyPct: latest.salesAreaYoyPct,
    salesValueWanYi: latest.salesValueWanYi,
    salesValueYoyPct: latest.salesValueYoyPct,
    annualByYear
  };
}

const CN_MONTH_NUM_MAP = {
  '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6,
  '七': 7, '八': 8, '九': 9, '十': 10, '十一': 11, '十二': 12
};

function parseChineseOrDigitNum(raw) {
  if (raw == null) return null;
  const s = String(raw).trim();
  if (/^\d+$/.test(s)) return Number(s);
  return CN_MONTH_NUM_MAP[s] || null;
}

function cleanNumericText(raw) {
  if (raw == null) return null;
  const n = Number(String(raw).replace(/,/g, '').trim());
  return Number.isFinite(n) ? n : null;
}

export function parseDeveloperSalesAnnouncement(title, content = '', opts = {}) {
  const fullText = `${String(title || '')}\n${String(content || '')}`
    .replace(/\u3000/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!fullText) return null;

  const targetYear = Number(opts.targetYear) || getBeijingTimestamp().year;
  let periodYear = null;
  let periodEndMonth = null;

  // Match explicit cumulative period such as "2026年1-11月", "2026年1至12月", "截至2026年11月30日止十一个月"
  const mRange = fullText.match(/(20\d{2})\s*年\s*1\s*[-–—至到~]\s*(\d{1,2})\s*月/);
  if (mRange) {
    periodYear = Number(mRange[1]);
    periodEndMonth = Number(mRange[2]);
  } else {
    const mUntil = fullText.match(/截至\s*(20\d{2})\s*年\s*(\d{1,2})\s*月\s*\d{0,2}日?\s*止?\s*(?:[一二三四五六七八九十]{1,2}|\d{1,2})\s*个月/);
    if (mUntil) {
      periodYear = Number(mUntil[1]);
      periodEndMonth = Number(mUntil[2]);
    } else {
      const mQuarter = fullText.match(/(20\d{2})\s*年\s*前\s*([一二三四])\s*季度/);
      if (mQuarter) {
        periodYear = Number(mQuarter[1]);
        const q = parseChineseOrDigitNum(mQuarter[2]);
        if (q) periodEndMonth = q * 3;
      } else {
        const mSingle = fullText.match(/(20\d{2})\s*年\s*(\d{1,2})\s*月(?:份)?/);
        if (mSingle) {
          periodYear = Number(mSingle[1]);
          periodEndMonth = Number(mSingle[2]);
        }
      }
    }
  }

  if (periodYear && (periodYear < targetYear - 1 || periodYear > targetYear + 1)) {
    return null;
  }

  // Prefer cumulative (累计/1-X月/总合同销售) clause to avoid single-month numbers
  const cumSalesPatterns = [
    /(?:1\s*[-–—至到~]\s*\d{1,2}\s*月|累计|总计|共实现|总合同)[^。；;]{0,60}?(?:(?:签约|合同|合约|物业)(?:销售)?|销售)(?:总)?金额(?:约|为|达|合计|共计)?(?:人民币)?\s*([\d,]+(?:\.\d+)?)\s*(亿元|万元)/i,
    /(?:累计|总)(?:实现)?(?:签约|合同|合约)(?:物业)?(?:销售)?(?:总)?金额(?:约|为|达|合计)?(?:人民币)?\s*([\d,]+(?:\.\d+)?)\s*(亿元|万元)/i,
    /(?:实现签约金额|合同销售金额|合约物业销售金额)(?:约|为|达)?(?:人民币)?\s*([\d,]+(?:\.\d+)?)\s*(亿元|万元)/i
  ];

  let salesYi = null;
  for (const pat of cumSalesPatterns) {
    const m = fullText.match(pat);
    if (m) {
      const val = cleanNumericText(m[1]);
      if (val != null) {
        const yi = m[2] === '万元' ? val / 10000 : val;
        if (yi >= 20 && yi <= 10000) {
          salesYi = round1(yi);
          break;
        }
      }
    }
  }
  if (salesYi == null) return null;

  // Optional equity sales extraction
  let equitySalesYi = null;
  const eqPatterns = [
    /(?:权益|归属(?:本公司)?股东权益)(?:的)?(?:累计)?(?:合同|合约|签约)?(?:物业)?(?:销售)?(?:总)?金额(?:约|为|达)?(?:人民币)?\s*([\d,]+(?:\.\d+)?)\s*(亿元|万元)/i,
    /(?:累计)?(?:合同|合约|签约)?(?:物业)?(?:销售)?(?:总)?金额中(?:，|,)?归属(?:于)?(?:本公司)?股东权益(?:约|为)?(?:人民币)?\s*([\d,]+(?:\.\d+)?)\s*(亿元|万元)/i
  ];
  for (const pat of eqPatterns) {
    const m = fullText.match(pat);
    if (m) {
      const val = cleanNumericText(m[1]);
      if (val != null) {
        const yi = m[2] === '万元' ? val / 10000 : val;
        if (yi >= 10 && yi <= salesYi * 1.05) {
          equitySalesYi = round1(yi);
          break;
        }
      }
    }
  }

  // Optional cumulative area extraction
  let areaWanSqm = null;
  const areaPatterns = [
    /(?:1\s*[-–—至到~]\s*\d{1,2}\s*月|累计|总计|共实现|总合同)[^。；;]{0,60}?(?:(?:签约|合同|合约|物业)(?:销售)?|销售)(?:总)?面积(?:约|为|达|合计|共计)?\s*([\d,]+(?:\.\d+)?)\s*(万平方米|万㎡|平方米|㎡)/i,
    /(?:累计|总)(?:实现)?(?:签约|合同|合约)(?:物业)?(?:销售)?(?:总)?面积(?:约|为|达|合计)?\s*([\d,]+(?:\.\d+)?)\s*(万平方米|万㎡|平方米|㎡)/i,
    /(?:实现签约面积|累计签约面积|合同销售面积|合约物业销售面积)(?:约|为|达)?\s*([\d,]+(?:\.\d+)?)\s*(万平方米|万㎡|平方米|㎡)/i
  ];
  for (const pat of areaPatterns) {
    const m = fullText.match(pat);
    if (m) {
      const val = cleanNumericText(m[1]);
      if (val != null) {
        const wan = (m[2] === '平方米' || m[2] === '㎡') ? val / 10000 : val;
        if (wan >= 5 && wan <= 10000) {
          areaWanSqm = round1(wan);
          break;
        }
      }
    }
  }

  const ratio = Number(opts.defaultEquityRatio) || 0.72;
  const equityEstimated = equitySalesYi == null;
  if (equityEstimated) {
    equitySalesYi = round1(salesYi * ratio);
  }

  const periodLabel = periodYear && periodEndMonth
    ? (periodEndMonth === 1 ? `${periodYear}年1月` : `${periodYear}年1–${periodEndMonth}月`)
    : (periodYear ? `${periodYear} YTD` : `${targetYear} YTD`);

  return {
    periodYear: periodYear || targetYear,
    periodEndMonth: periodEndMonth || null,
    periodLabel,
    salesYi,
    equitySalesYi,
    equityEstimated,
    areaWanSqm
  };
}

async function fetchEastmoneyDeveloperFiling(spec, targetYear, fetchImpl = fetchWithTimeout) {
  const listUrl = `https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=12&page_index=1&ann_type=${spec.market === 'HK' ? 'H' : 'A'}&client_source=web&stock_list=${encodeURIComponent(spec.code)}&f_node=0&s_node=0`;
  const res = await fetchImpl(listUrl, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Referer': 'https://data.eastmoney.com/'
    }
  }, 6000);
  if (!res.ok) throw new Error(`Eastmoney ann list ${spec.code} HTTP ${res.status}`);
  const j = await res.json();
  const list = j?.data?.list;
  if (!Array.isArray(list) || !list.length) return null;

  const matched = list.find((item) => {
    const t = String(item?.title || '');
    return spec.titleHints.some((h) => t.includes(h));
  });
  if (!matched) return null;

  let content = String(matched.content || matched.digest || '');
  const artCode = String(matched.art_code || '');
  if (!content && artCode) {
    try {
      const detailUrl = `https://np-cnotice-stock.eastmoney.com/api/content/ann?art_code=${encodeURIComponent(artCode)}&client_source=web&page_index=1`;
      const dRes = await fetchImpl(detailUrl, {
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
          'Referer': 'https://data.eastmoney.com/'
        }
      }, 6000);
      if (dRes.ok) {
        const dj = await dRes.json();
        content = String(dj?.data?.notice_content || dj?.data?.content || '');
      }
    } catch (_) {}
  }

  const parsed = parseDeveloperSalesAnnouncement(matched.title, content, {
    targetYear,
    defaultEquityRatio: spec.defaultEquityRatio
  });
  if (!parsed) return null;

  const noticeDate = String(matched.notice_date || matched.display_time || '').slice(0, 10);
  return {
    name: spec.name,
    en: spec.en,
    ownership: spec.ownership,
    code: spec.code,
    market: spec.market,
    salesYi: parsed.salesYi,
    equitySalesYi: parsed.equitySalesYi,
    equityEstimated: parsed.equityEstimated,
    areaWanSqm: parsed.areaWanSqm,
    periodLabel: parsed.periodLabel,
    periodYear: parsed.periodYear,
    periodEndMonth: parsed.periodEndMonth,
    noticeDate: noticeDate || null,
    noticeTitle: String(matched.title || '').slice(0, 80),
    artCode: artCode || null,
    scopeNote: spec.scopeNote || null,
    sourceType: 'live_filing'
  };
}

export async function fetchNationalTop10DevelopersLive(fetchImpl = fetchWithTimeout, chinaInvest = null) {
  const bj = getBeijingTimestamp();
  const settled = await Promise.allSettled(
    TOP_DEVELOPER_FILING_SPECS.map((spec) => fetchEastmoneyDeveloperFiling(spec, bj.year, fetchImpl))
  );

  const items = [];
  for (const r of settled) {
    if (r.status === 'fulfilled' && r.value) items.push(r.value);
  }

  const nationalSalesYi = Number.isFinite(chinaInvest?.salesValueWanYi)
    ? round1(chinaInvest.salesValueWanYi * 10000)
    : null;

  if (!items.length) {
    return {
      mode: nationalSalesYi ? 'nbs_calibrated' : 'benchmark',
      periodLabel: chinaInvest?.reportDate ? `${chinaInvest.reportDate} 统计局联动` : null,
      updatedAt: bj.fullStr,
      sourceLabel: nationalSalesYi
        ? '国家统计局全国总盘实时联动市占率 · 房企基准快照'
        : '克而瑞 CRIC / 中指研究院基准快照',
      liveFilingCount: 0,
      totalTracked: TOP_DEVELOPER_FILING_SPECS.length,
      nationalSalesYi,
      items: []
    };
  }

  // Pick the freshest period label among live filings
  const sortedPeriods = items
    .slice()
    .sort((a, b) => ((b.periodYear || 0) * 100 + (b.periodEndMonth || 0)) - ((a.periodYear || 0) * 100 + (a.periodEndMonth || 0)));
  const latestPeriod = sortedPeriods[0]?.periodLabel || `${bj.year} YTD`;

  if (nationalSalesYi && nationalSalesYi > 0) {
    for (const it of items) {
      it.marketSharePct = round2((it.salesYi / nationalSalesYi) * 100);
    }
  }

  const mode = items.length >= 6 ? 'live' : 'partial';
  return {
    mode,
    periodLabel: latestPeriod,
    updatedAt: bj.fullStr,
    sourceLabel: `上市公司月度销售简报实采 (${items.length}/${TOP_DEVELOPER_FILING_SPECS.length} 家)${nationalSalesYi ? ' × 统计局总盘重算市占率' : ''}`,
    liveFilingCount: items.length,
    totalTracked: TOP_DEVELOPER_FILING_SPECS.length,
    nationalSalesYi,
    items
  };
}

function timingSafeStrEqual(a, b) {
  const sa = String(a || '');
  const sb = String(b || '');
  if (!sa || sa.length !== sb.length) return false;
  let diff = 0;
  for (let i = 0; i < sa.length; i++) {
    diff |= sa.charCodeAt(i) ^ sb.charCodeAt(i);
  }
  return diff === 0;
}

function getExpectedAdminSecret(env) {
  return String(env?.ADMIN_PASSCODE || env?.ADMIN_API_SECRET || '').trim();
}

export function normalizeDeveloperOverridePayload(body, nationalSalesYi = null) {
  if (!body || typeof body !== 'object') return { ok: false, error: 'Invalid JSON payload' };
  const rawItems = Array.isArray(body.items) ? body.items : (Array.isArray(body.developers) ? body.developers : null);
  if (!rawItems || rawItems.length < 3 || rawItems.length > 20) {
    return { ok: false, error: 'items must be an array of 3 to 20 developers' };
  }
  const bj = getBeijingTimestamp();
  const denomYi = Number(body.nationalSalesYi) > 0
    ? Number(body.nationalSalesYi)
    : (Number(nationalSalesYi) > 0 ? Number(nationalSalesYi) : null);

  const cleaned = [];
  for (const row of rawItems) {
    const name = String(row?.name || '').trim();
    const salesYi = Number(row?.salesYi);
    if (!name || !Number.isFinite(salesYi) || salesYi <= 0) {
      return { ok: false, error: `Invalid developer entry: ${name || 'unnamed'}` };
    }
    const spec = TOP_DEVELOPER_FILING_SPECS.find((s) => s.name === name);
    const equityRaw = Number(row?.equitySalesYi);
    const equitySalesYi = Number.isFinite(equityRaw) && equityRaw > 0
      ? round1(equityRaw)
      : round1(salesYi * (spec?.defaultEquityRatio || 0.72));
    const areaRaw = Number(row?.areaWanSqm);
    const areaWanSqm = Number.isFinite(areaRaw) && areaRaw > 0 ? round1(areaRaw) : null;
    const shareRaw = Number(row?.marketSharePct);
    const marketSharePct = Number.isFinite(shareRaw) && shareRaw > 0
      ? round2(shareRaw)
      : (denomYi ? round2((salesYi / denomYi) * 100) : null);

    cleaned.push({
      name,
      en: String(row?.en || spec?.en || name).trim(),
      ownership: String(row?.ownership || spec?.ownership || '央企').trim(),
      salesYi: round1(salesYi),
      equitySalesYi,
      areaWanSqm,
      marketSharePct,
      repProjects: String(row?.repProjects || '').trim() || undefined,
      sourceType: 'kv_override',
      noticeDate: String(body.asOfDate || bj.dateStr).slice(0, 10)
    });
  }

  cleaned.sort((a, b) => b.salesYi - a.salesYi);
  const top10 = cleaned.slice(0, 10).map((d, idx) => ({ ...d, rank: idx + 1 }));

  return {
    ok: true,
    data: {
      mode: 'override',
      periodLabel: String(body.periodLabel || body.period || `${bj.year} YTD`).trim(),
      updatedAt: bj.fullStr,
      sourceLabel: String(body.sourceLabel || '管理员同步最新 CRIC / 中指月度全口径榜单').trim(),
      liveFilingCount: top10.length,
      totalTracked: top10.length,
      nationalSalesYi: denomYi,
      items: top10
    }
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
            years: norm.years,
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
    fetchEastmoneyReport('RPT_ECONOMY_HOUSE_INVEST', 140, 'REPORT_DATE', fetchImpl).then(parseEastmoneyHouseInvest)
  ]);

  const usPulse = usPulseRes.status === 'fulfilled' ? usPulseRes.value : { okCount: 0, data: {} };
  const china70City = cn70Res.status === 'fulfilled' ? cn70Res.value : null;
  const chinaLpr = lprRes.status === 'fulfilled' ? lprRes.value : null;
  const chinaInvest = cnInvestRes.status === 'fulfilled' ? cnInvestRes.value : null;

  // Check KV admin override first; otherwise fetch live listed developer monthly sales filings
  let chinaTop10Devs = null;
  if (env?.MARKET_KV) {
    try {
      const ov = await env.MARKET_KV.get(KV_DEVS_OVERRIDE_KEY, { type: 'json' });
      if (ov && Array.isArray(ov.items) && ov.items.length) {
        chinaTop10Devs = ov;
      }
    } catch (_) {}
  }
  if (!chinaTop10Devs) {
    try {
      chinaTop10Devs = await fetchNationalTop10DevelopersLive(fetchImpl, chinaInvest);
    } catch (_) {
      chinaTop10Devs = null;
    }
  }

  const devsIsLive = chinaTop10Devs && ['live', 'partial', 'override'].includes(chinaTop10Devs.mode);
  const liveFeedCount = (bisLiveCount > 0 ? 1 : 0) + (usPulse.okCount > 0 ? 1 : 0) + (china70City ? 1 : 0) + (chinaLpr ? 1 : 0) + (chinaInvest ? 1 : 0) + (devsIsLive ? 1 : 0);

  const payload = {
    ok: true,
    updatedAt: bj.fullStr,
    fetchedAtMs: Date.now(),
    baselineStartYear: 2016,
    latestReportPeriod: chinaInvest?.reportDate || china70City?.latestMonth || bj.dateStr.slice(0, 7),
    liveFeedCount,
    bisLiveCountries: bisLiveCount,
    sourcesMeta: {
      zh: '国家统计局 70 城房价 & 全国开发投资/开工/销售（东财数据中心实采）· 人民银行 LPR · BIS/FRED 全球住宅指数 · 上市房企月度公告 · 财政部/自然资源部土拍与阿里法拍基准（2016固定起点→自动滚动至当前）',
      en: 'China NBS 70-City & RE Invest/Starts/Sales (Eastmoney Live) · PBOC LPR · BIS/FRED · Listed Developer Filings · MOF/MNR Land & Ali-Auction (2016 Fixed Base → Auto-Rolling Current)'
    },
    sourcesStatus: {
      bisFred: bisLiveCount > 0 ? 'live' : 'benchmark',
      usFred: usPulse.okCount > 0 ? 'live' : 'benchmark',
      chinaNbs70: china70City ? 'live' : 'benchmark',
      chinaLpr: chinaLpr ? 'live' : 'benchmark',
      chinaNbsInvest: chinaInvest ? 'live' : 'benchmark',
      chinaTop10Devs: chinaTop10Devs?.mode || 'benchmark'
    },
    globalLive: {
      bisRealByCountry,
      usPulse: usPulse.data
    },
    chinaLive: {
      lpr: chinaLpr,
      nbs70City: china70City,
      nbsInvest: chinaInvest,
      top10Developers: chinaTop10Devs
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
  if (url.pathname === '/api/real-estate/developers') {
    const corsHeaders = {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Passcode'
    };
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }
    if (request.method === 'GET') {
      const force = url.searchParams.get('force') === '1';
      let cached = null;
      if (!force && env?.MARKET_KV) {
        try {
          const ov = await env.MARKET_KV.get(KV_DEVS_OVERRIDE_KEY, { type: 'json' });
          if (ov && Array.isArray(ov.items) && ov.items.length) cached = ov;
        } catch (_) {}
      }
      if (!cached) {
        try {
          const cnInvest = await fetchEastmoneyReport('RPT_ECONOMY_HOUSE_INVEST', 12, 'REPORT_DATE')
            .then(parseEastmoneyHouseInvest)
            .catch(() => null);
          cached = await fetchNationalTop10DevelopersLive(fetchWithTimeout, cnInvest);
        } catch (err) {
          cached = { mode: 'benchmark', updatedAt: getBeijingTimestamp().fullStr, items: [], error: err?.message };
        }
      }
      return new Response(JSON.stringify({ ok: true, top10Developers: cached }), { headers: corsHeaders });
    }
    if (request.method === 'POST') {
      const expected = getExpectedAdminSecret(env);
      if (!expected) {
        return new Response(JSON.stringify({ ok: false, error: 'Admin secret not configured on worker' }), { status: 503, headers: corsHeaders });
      }
      let body = {};
      try {
        body = await request.json();
      } catch (_) {
        return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON body' }), { status: 400, headers: corsHeaders });
      }
      const authHeader = String(request.headers.get('Authorization') || '');
      const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const provided = String(request.headers.get('X-Admin-Passcode') || bearer || body.passcode || '').trim();
      if (!timingSafeStrEqual(provided, expected)) {
        return new Response(JSON.stringify({ ok: false, error: 'Unauthorized admin passcode' }), { status: 401, headers: corsHeaders });
      }
      if (!env?.MARKET_KV) {
        return new Response(JSON.stringify({ ok: false, error: 'MARKET_KV binding unavailable' }), { status: 503, headers: corsHeaders });
      }
      if (body.action === 'clear') {
        await env.MARKET_KV.delete(KV_DEVS_OVERRIDE_KEY);
        await env.MARKET_KV.delete(KV_KEY).catch(() => {});
        return new Response(JSON.stringify({ ok: true, cleared: true, updatedAt: getBeijingTimestamp().fullStr }), { headers: corsHeaders });
      }
      const norm = normalizeDeveloperOverridePayload(body);
      if (!norm.ok) {
        return new Response(JSON.stringify({ ok: false, error: norm.error }), { status: 400, headers: corsHeaders });
      }
      await env.MARKET_KV.put(KV_DEVS_OVERRIDE_KEY, JSON.stringify(norm.data), { expirationTtl: KV_DEVS_OVERRIDE_TTL_SECONDS });
      await env.MARKET_KV.delete(KV_KEY).catch(() => {});
      return new Response(JSON.stringify({
        ok: true,
        mode: 'override',
        count: norm.data.items.length,
        periodLabel: norm.data.periodLabel,
        updatedAt: norm.data.updatedAt
      }), { headers: corsHeaders });
    }
    return new Response(JSON.stringify({ ok: false, error: 'Method not allowed' }), { status: 405, headers: corsHeaders });
  }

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
        sourcesStatus: { bisFred: 'benchmark', usFred: 'benchmark', chinaNbs70: 'benchmark', chinaLpr: 'benchmark', chinaNbsInvest: 'benchmark', chinaTop10Devs: 'benchmark' },
        globalLive: { bisRealByCountry: {}, usPulse: {} },
        chinaLive: { lpr: null, nbs70City: null, nbsInvest: null, top10Developers: null },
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
