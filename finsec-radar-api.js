// FinHub Financial Cyber Upgrade Radar API (/api/finsec-radar)
// A-Share Mainline (Tencent Live Quotes) + Global Cybersecurity Bellwethers (Yahoo Finance) + GDELT OSINT
// Endpoints:
//   GET  /api/finsec-radar          -> Full supply chain + live A-share/US quotes + pulse temperature + OSINT
//   POST /api/finsec-radar/evaluate -> 4-Filter A-Share Anti-Spike Candidate Evaluator

const KV_CACHE_KEY = 'latest_finsec_radar_v1';
const CACHE_TTL_SEC = 600; // 10 min

function r1(n) { return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0; }
function r2(n) { return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function jsonResponse(data, status = 200, cacheMaxAge = 0) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheMaxAge > 0 ? `public, max-age=${cacheMaxAge}` : 'no-store',
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
}

function getBeijingDateParts(nowMs = Date.now()) {
  const d = new Date(nowMs + 8 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const year = d.getUTCFullYear();
  const month = pad(d.getUTCMonth() + 1);
  const day = pad(d.getUTCDate());
  return {
    year,
    dateStr: `${year}-${month}-${day}`,
    tsStr: `${year}-${month}-${day} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`
  };
}

function getBeijingNow(nowMs = Date.now()) {
  return getBeijingDateParts(nowMs).tsStr;
}

function truncateChars(str, maxLen = 20) {
  const chars = Array.from(String(str || '').trim());
  return chars.length <= maxLen ? chars.join('') : chars.slice(0, maxLen).join('');
}

function daysBetweenDateStr(dateStr, nowMs = Date.now()) {
  if (!dateStr || !/^\d{4}-\d{2}-\d{2}/.test(String(dateStr))) return 999;
  const parsed = Date.parse(`${String(dateStr).slice(0, 10)}T00:00:00Z`);
  if (!Number.isFinite(parsed)) return 999;
  const bjNow = nowMs + 8 * 3600 * 1000;
  return (bjNow - parsed) / (24 * 3600 * 1000);
}

async function loadBaseline(env, url) {
  if (env?.ASSETS && typeof env.ASSETS.fetch === 'function') {
    try {
      const assetUrl = new URL('/data/finsec-radar.json', url.origin);
      const res = await env.ASSETS.fetch(new Request(assetUrl.toString()));
      if (res.ok) return await res.json();
    } catch (_) {}
  }
  return null;
}

async function fetchTencentQuotes(qtCodes) {
  if (!qtCodes.length) return {};
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(`https://qt.gtimg.cn/q=${qtCodes.join(',')}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (!res.ok) return {};
    const text = await res.text();
    const out = {};
    for (const qt of qtCodes) {
      const m = text.match(new RegExp(`v_${qt}="([^"]+)"`));
      if (!m || !m[1]) continue;
      const p = m[1].split('~');
      const price = Number(p[3]);
      const prevClose = Number(p[4]);
      if (!Number.isFinite(price) || price <= 0) continue;
      const pctRaw = Number(p[32]);
      const pct = Number.isFinite(pctRaw) ? pctRaw : (prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0);
      const turnover = Number(p[38]);
      const ampRaw = Number(p[43]);
      const high = Number(p[33]);
      const low = Number(p[34]);
      const amp = Number.isFinite(ampRaw) && ampRaw > 0
        ? ampRaw
        : (prevClose > 0 && Number.isFinite(high) && Number.isFinite(low) && high > 0 && low > 0 ? ((high - low) / prevClose) * 100 : 0);
      const mcapYi = Number(p[45]);
      out[qt] = {
        price: r2(price),
        prevClose: r2(prevClose || price),
        pct: r2(pct),
        turnover: Number.isFinite(turnover) && turnover >= 0 ? r2(turnover) : null,
        amp: Number.isFinite(amp) && amp >= 0 ? r2(amp) : null,
        mcapYi: Number.isFinite(mcapYi) && mcapYi > 0 ? r1(mcapYi) : null,
        live: true
      };
    }
    return out;
  } catch (_) {
    return {};
  } finally {
    clearTimeout(timer);
  }
}

async function fetchYahooQuote(ticker) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4000);
  try {
    const res = await fetch(
      `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(ticker)}?range=5d&interval=1d`,
      {
        signal: controller.signal,
        headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
      }
    );
    if (!res.ok) return null;
    const json = await res.json();
    const result = json?.chart?.result?.[0];
    if (!result) return null;
    const meta = result.meta || {};
    const closes = (result.indicators?.quote?.[0]?.close || []).filter((v) => typeof v === 'number' && Number.isFinite(v) && v > 0);
    const price = Number(meta.regularMarketPrice ?? closes[closes.length - 1]);
    const prevClose = Number(meta.chartPreviousClose ?? meta.previousClose ?? closes[closes.length - 2] ?? price);
    if (!Number.isFinite(price) || price <= 0) return null;
    const pct = prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0;
    const fiveDayPct = closes.length >= 2 && closes[0] > 0 ? ((price - closes[0]) / closes[0]) * 100 : pct;
    return {
      price: r2(price),
      prevClose: r2(prevClose),
      pct: r2(pct),
      fiveDayPct: r2(fiveDayPct),
      live: true
    };
  } catch (_) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchGlobalFinCyberOsint() {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const q = encodeURIComponent('(bank OR financial OR banking) (cyberattack OR breach OR ransomware OR "post-quantum" OR DORA)');
    const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${q}&mode=ArtList&maxrecords=8&timespan=14d&sort=DateDesc&format=json`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; FinHub-FinSecRadar/1.0)' }
    });
    if (!res.ok) return [];
    const data = await res.json();
    const articles = Array.isArray(data?.articles) ? data.articles : [];
    const seen = new Set();
    const list = [];
    for (const art of articles) {
      const title = String(art?.title || '').trim();
      if (!title || seen.has(title.toLowerCase())) continue;
      seen.add(title.toLowerCase());
      const rawDate = String(art?.seendate || '');
      const date = rawDate.length >= 8 ? `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}` : '';
      const lower = title.toLowerCase();
      let tag = '金融网安';
      if (lower.includes('quantum') || lower.includes('pqc')) tag = '后量子 PQC';
      else if (lower.includes('dora') || lower.includes('mas') || lower.includes('regulator')) tag = '强监管合规';
      else if (lower.includes('fraud') || lower.includes('deepfake') || lower.includes('phishing')) tag = 'AI 反欺诈';
      else if (lower.includes('bank') || lower.includes('attack') || lower.includes('breach')) tag = '银行攻击';
      list.push({
        date,
        region: String(art?.sourcecountry || 'Global'),
        tag,
        title,
        source: String(art?.domain || 'GDELT OSINT'),
        url: String(art?.url || '')
      });
      if (list.length >= 6) break;
    }
    return list;
  } catch (_) {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

function avg(arr) {
  const valid = arr.filter((v) => typeof v === 'number' && Number.isFinite(v));
  if (!valid.length) return 0;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

export function computeRadarMetrics({ layers, cnEtfs, globalBellwethers, csi300Quote, ixicQuote }) {
  const allCnStocks = layers.flatMap((l) => l.stocks || []);
  const cnStockAvgPct = r2(avg(allCnStocks.map((s) => s.pct)));
  const cnStockAvgTurnover = r2(avg(allCnStocks.map((s) => s.turnover ?? 2.5)));
  const cnStockAvgAmp = r2(avg(allCnStocks.map((s) => s.amp ?? 3.0)));
  const cnEtfAvgPct = r2(avg(cnEtfs.map((e) => e.pct)));
  const csi300Pct = r2(csi300Quote?.pct ?? 0.2);
  const cnExcessPct = r2(cnStockAvgPct - csi300Pct);

  // A-Share Pulse Temperature (0-100): high values warn against chasing headline spikes
  const pctScore = clamp(45 + cnStockAvgPct * 8.5, 5, 95);
  const excessScore = clamp(45 + cnExcessPct * 10, 5, 95);
  const turnoverScore = clamp((cnStockAvgTurnover / 6.5) * 100, 10, 100);
  const ampScore = clamp((cnStockAvgAmp / 6.0) * 100, 10, 100);
  const cnPulseTemp = Math.round(clamp(
    pctScore * 0.35 + excessScore * 0.25 + turnoverScore * 0.25 + ampScore * 0.15,
    0,
    100
  ));

  let cnPulseZone;
  if (cnPulseTemp >= 72) {
    cnPulseZone = {
      code: 'SPIKE_WARN',
      level: 'danger',
      labelZh: '脉冲过热 · 严禁追高',
      labelEn: 'Spike Overheated · Do Not Chase',
      actionZh: 'A 股安全/信创短线情绪躁动，警惕新闻催化 2–3 日回落，核心仓位可分批兑现浮盈，耐心等回踩。',
      actionEn: 'Short-term A-share spike risk elevated; avoid chasing headlines and trim tactical gains.'
    };
  } else if (cnPulseTemp >= 48) {
    cnPulseZone = {
      code: 'ACTIVE_TREND',
      level: 'warn',
      labelZh: '活跃轮动 · 择优低吸',
      labelEn: 'Active Rotation · Selective Pullbacks',
      actionZh: '板块资金承接良好，优先盯紧「合同负债改善 + 大行试点落地」的 L1/L2 龙头回踩机会。',
      actionEn: 'Healthy rotation; focus on L1/L2 leaders with rising contract liabilities on pullbacks.'
    };
  } else {
    cnPulseZone = {
      code: 'COOL_ACCUMULATE',
      level: 'safe',
      labelZh: '低温潜伏 · 左侧定投窗',
      labelEn: 'Cool Base · Accumulation Window',
      actionZh: '板块关注度偏冷、换手温和，正是以金融科技/信创 ETF 分批建底仓的舒适区间。',
      actionEn: 'Low crowding and calm turnover offer a favorable window to DCA core FinTech/Xinchuang ETFs.'
    };
  }

  const globalEtfs = globalBellwethers.filter((g) => g.type === 'ETF');
  const globalStocks = globalBellwethers.filter((g) => g.type === 'Stock');
  const globalEtfAvgPct = r2(avg(globalEtfs.map((g) => g.pct)));
  const globalStockAvgPct = r2(avg(globalStocks.map((g) => g.pct)));
  const ixicPct = r2(ixicQuote?.pct ?? 0.4);
  const globalExcessPct = r2(globalEtfAvgPct - ixicPct);
  const globalMomentum = Math.round(clamp(50 + globalEtfAvgPct * 12 + globalExcessPct * 10, 0, 100));

  const crossSpread = r2(globalEtfAvgPct - cnEtfAvgPct);
  let resonance;
  if (globalEtfAvgPct > 0.6 && cnEtfAvgPct < 0.3) {
    resonance = {
      code: 'GLOBAL_LEAD',
      labelZh: '海外领跑 · A 股映射滞后窗',
      labelEn: 'Global Leading · A-Share Lag Window',
      noteZh: '美股网安 ETF 与平台龙头走强，但 A 股尚未脉冲过热，具备跨市场映射观察价值。',
      noteEn: 'US cyber leaders are strengthening while A-shares remain calm—watch for spillover.'
    };
  } else if (cnPulseTemp >= 72 && globalEtfAvgPct <= 0.5) {
    resonance = {
      code: 'CN_OVERHEAT',
      labelZh: 'A 股单边脉冲 · 谨防情绪回撤',
      labelEn: 'A-Share Isolated Spike · Caution',
      noteZh: 'A 股受事件刺激单边拉升而海外风向标平淡，往往对应题材脉冲，严禁追高。',
      noteEn: 'A-share surge lacks global confirmation—classic headline spike risk.'
    };
  } else if (globalEtfAvgPct > 0.4 && cnEtfAvgPct > 0.4) {
    resonance = {
      code: 'DUAL_RESONANCE',
      labelZh: '中美共振走强 · 景气验证',
      labelEn: 'US-China Dual Resonance',
      noteZh: '全球网安预算主线与国内金融信创/密改同步活跃，重点跟踪量能持续性与季报验证。',
      noteEn: 'Global cyber CapEx and domestic Xinchuang/PQC advance together; track earnings follow-through.'
    };
  } else {
    resonance = {
      code: 'CONSOLIDATING',
      labelZh: '跨市场同步整固 · 耐心跟踪指标',
      labelEn: 'Cross-Market Consolidation',
      noteZh: '海内外波动温和，适合按月核对大行招标与美股龙头 RPO，按纪律逢低布局核心 ETF。',
      noteEn: 'Calm tape across both markets—ideal for fundamental tracking and disciplined ETF DCA.'
    };
  }

  return {
    cnPulseTemp,
    cnPulseZone,
    cnStockAvgPct,
    cnEtfAvgPct,
    cnStockAvgTurnover,
    cnStockAvgAmp,
    csi300Pct,
    cnExcessPct,
    globalMomentum,
    globalEtfAvgPct,
    globalStockAvgPct,
    ixicPct,
    globalExcessPct,
    crossSpread,
    resonance
  };
}

export function buildLiveCatalystAndHeadlines({
  nowMs = Date.now(),
  triggerCase = null,
  osintFeed = [],
  metrics,
  supplyChainLayers = []
}) {
  const { year, dateStr } = getBeijingDateParts(nowMs);
  const sortedLayers = [...(supplyChainLayers || [])].sort(
    (a, b) => Number(b?.stats?.avgPct ?? -999) - Number(a?.stats?.avgPct ?? -999)
  );
  const topLayer = sortedLayers[0] || null;
  const topLayerName = topLayer?.id === 'upstream_crypto_hw'
    ? 'L1 密码芯片/HSM'
    : (topLayer?.id === 'mid_upstream_identity_ai'
      ? 'L2 AI反欺诈/身份'
      : (topLayer?.id === 'midstream_fin_xinchuang' ? 'L3 金融核心信创' : '金融安全核心链'));
  const topLayerPct = Number(topLayer?.stats?.avgPct ?? 0);
  const fmtSigned = (v) => `${v > 0 ? '+' : ''}${Number(v).toFixed(2)}%`;

  // 1. Determine Live Catalyst with strict time-decay (Tier 1: <=72h OSINT / fresh trigger -> Tier 2: Live Market Signal)
  const freshOsint = (osintFeed || []).find((item) => {
    const age = daysBetweenDateStr(item?.date, nowMs);
    return age >= -1 && age <= 3 && item?.url;
  });
  const triggerAge = triggerCase ? daysBetweenDateStr(triggerCase.date, nowMs) : 999;

  let liveCatalyst;
  if (freshOsint) {
    liveCatalyst = {
      tier: 'live_osint',
      isFresh: true,
      date: freshOsint.date || dateStr,
      badgeZh: `72h 全球实时催化 · ${freshOsint.tag || '金融网安'}`,
      badgeEn: `72h Live OSINT · ${freshOsint.tag || 'FinSec'}`,
      tag: freshOsint.tag || '金融网安',
      titleZh: freshOsint.title,
      titleEn: freshOsint.title,
      summaryZh: `来源：${freshOsint.source || 'GDELT OSINT'}（${freshOsint.date || dateStr}）。全球金融安全催化持续发酵，今日 A 股情绪温度 ${metrics.cnPulseTemp}/100（${metrics.cnPulseZone.labelZh}），${topLayerName} 领跑（${fmtSigned(topLayerPct)}）。`,
      summaryEn: `Source: ${freshOsint.source || 'GDELT OSINT'} (${freshOsint.date || dateStr}). A-Share pulse ${metrics.cnPulseTemp}/100; ${topLayerName} leads (${fmtSigned(topLayerPct)}).`,
      url: freshOsint.url || ''
    };
  } else if (triggerCase && triggerAge >= -1 && triggerAge <= 3) {
    liveCatalyst = {
      tier: 'fresh_event',
      isFresh: true,
      date: triggerCase.date,
      badgeZh: `近 72h 突发样本 · ${triggerCase.date}`,
      badgeEn: `72h Breaking Case · ${triggerCase.date}`,
      tag: '银行攻击',
      titleZh: triggerCase.titleZh,
      titleEn: triggerCase.titleEn,
      summaryZh: triggerCase.summaryZh,
      summaryEn: triggerCase.summaryEn,
      url: ''
    };
  } else {
    // Auto-switch to Today's Live Market & Cross-Market Signal when no 72h breaking attack exists
    const leaderTxt = topLayer?.stats?.leader
      ? `领涨样本 ${topLayer.stats.leader.name}(${topLayer.stats.leader.code}) ${fmtSigned(topLayer.stats.leader.pct)}`
      : '';
    liveCatalyst = {
      tier: 'market_signal',
      isFresh: true,
      date: dateStr,
      badgeZh: `今日盘面实时信号 · ${dateStr}`,
      badgeEn: `Live Market Signal · ${dateStr}`,
      tag: metrics.resonance.code === 'GLOBAL_LEAD' ? '跨市场温差' : '盘面轮动',
      titleZh: `${metrics.resonance.labelZh}：${topLayerName}表现领先（${fmtSigned(topLayerPct)}）`,
      titleEn: `${metrics.resonance.labelEn}: ${topLayerName} leads (${fmtSigned(topLayerPct)})`,
      summaryZh: `截至 ${dateStr}，A 股金融安全情绪温度 ${metrics.cnPulseTemp}/100（${metrics.cnPulseZone.labelZh}），美股网安 ETF 均涨 ${fmtSigned(metrics.globalEtfAvgPct)}，海外-A股温差 ${fmtSigned(metrics.crossSpread)}。${leaderTxt ? leaderTxt + '。' : ''}${metrics.cnPulseZone.actionZh}`,
      summaryEn: `As of ${dateStr}, A-share FinSec temp ${metrics.cnPulseTemp}/100, US cyber ETFs ${fmtSigned(metrics.globalEtfAvgPct)}, spread ${fmtSigned(metrics.crossSpread)}.`,
      url: ''
    };
  }

  // Historical Benchmark (clearly labeled so old news never pretends to be breaking today)
  const historicalBenchmark = triggerCase
    ? {
        ...triggerCase,
        isArchived: triggerAge > 7,
        badgeZh: triggerAge > 7 ? `历史典型标杆案 · ${triggerCase.date}` : `近期标杆案例 · ${triggerCase.date}`,
        badgeEn: triggerAge > 7 ? `Archived Case · ${triggerCase.date}` : `Recent Case · ${triggerCase.date}`
      }
    : null;

  // 2. Synthesize 3 Daily Dynamic Headlines (each strictly <= 20 Unicode code points)
  const temp = Math.round(Number(metrics.cnPulseTemp || 50));
  let hTemp;
  if (temp >= 72) {
    hTemp = `网安脉冲${temp}分！防追高看这四层`;
  } else if (temp < 48) {
    hTemp = `金融安全降温${temp}分，四层低吸图`;
  } else {
    hTemp = `金融安全温度${temp}分，四层轮动图`;
  }

  let hLeader;
  if (metrics.resonance.code === 'GLOBAL_LEAD') {
    hLeader = '美股网安领跑，A股四层映射窗';
  } else if (metrics.resonance.code === 'CN_OVERHEAT') {
    hLeader = 'A股网安脉冲过热，四层防追高';
  } else if (topLayer?.id === 'upstream_crypto_hw') {
    hLeader = '密码芯片领涨，金融安全四层图';
  } else if (topLayer?.id === 'mid_upstream_identity_ai') {
    hLeader = 'AI反欺诈走强，金融安全看四层';
  } else if (topLayer?.id === 'midstream_fin_xinchuang') {
    hLeader = '金融信创领跑，四层供应链梳理';
  } else {
    hLeader = '中美网安共振，普通人看这四层';
  }

  let hCatalyst;
  if (liveCatalyst.tier === 'live_osint' || liveCatalyst.tier === 'fresh_event') {
    if (liveCatalyst.tag === '后量子 PQC') {
      hCatalyst = '后量子换锁提速，普通人看四层';
    } else if (liveCatalyst.tag === '强监管合规') {
      hCatalyst = '金融强监管落地，安全看这四层';
    } else {
      hCatalyst = '银行再遭攻击，普通人看这四层';
    }
  } else {
    hCatalyst = `${year}金融换锁潮：普通人看四层`;
  }

  const rawHeadlines = [
    { id: 'live_temp',     tagZh: '今日温度', zh: hTemp },
    { id: 'live_leader',   tagZh: '领涨/温差', zh: hLeader },
    { id: 'live_catalyst', tagZh: liveCatalyst.tier === 'market_signal' ? '周期主线' : '72h突发', zh: hCatalyst }
  ];

  const dynamicHeadlines = rawHeadlines.map((item) => {
    const clean = truncateChars(item.zh, 20);
    return {
      id: item.id,
      tagZh: item.tagZh,
      zh: clean,
      charCount: Array.from(clean).length
    };
  });

  return { liveCatalyst, historicalBenchmark, dynamicHeadlines };
}

export function evaluateCandidate(body) {
  const name = String(body?.name || '自定义标的').trim().slice(0, 32);
  const finRevPct = Number(body?.finRevPct ?? 30);
  const hasHardwareOrSubMoat = Boolean(body?.hasHardwareOrSubMoat);
  const contractLiabilityUp = Boolean(body?.contractLiabilityUp);
  const hasBankPilot = Boolean(body?.hasBankPilot);
  const recent3dGainPct = Number(body?.recent3dGainPct ?? 2);
  const turnoverPct = Number(body?.turnoverPct ?? 3);

  let score = 0;
  const checks = [];

  if (finRevPct >= 25) {
    score += 25;
    checks.push({ pass: true, zh: `金融营收占比 ${r1(finRevPct)}%（达标 ≥25%）`, en: `Finance rev ${r1(finRevPct)}% (Pass ≥25%)` });
  } else {
    score += Math.round(clamp(finRevPct, 0, 24) * 0.6);
    checks.push({ pass: false, zh: `金融营收占比仅 ${r1(finRevPct)}%（偏低，警惕泛概念）`, en: `Low finance rev ${r1(finRevPct)}% (concept risk)` });
  }

  if (hasHardwareOrSubMoat) {
    score += 25;
    checks.push({ pass: true, zh: '具备芯片/HSM/牌照或高续费订阅壁垒', en: 'Verified silicon/HSM/subscription moat' });
  } else {
    checks.push({ pass: false, zh: '缺少硬壁垒，易陷入银行低价集成内卷', en: 'Weak moat; vulnerable to low-margin bidding' });
  }

  if (contractLiabilityUp && hasBankPilot) {
    score += 25;
    checks.push({ pass: true, zh: '合同负债改善 + 大行试点/中标已验证', en: 'Rising contract liabilities + bank pilot verified' });
  } else if (contractLiabilityUp || hasBankPilot) {
    score += 14;
    checks.push({ pass: false, zh: '仅满足单侧订单/财务指标，需待下季财报交叉确认', en: 'Partial order/financial verification; await next quarter' });
  } else {
    checks.push({ pass: false, zh: '尚无合同负债改善或大行试点实证，建议观望', en: 'No contract liability or bank pilot evidence yet' });
  }

  const isChasing = recent3dGainPct >= 10 || turnoverPct >= 10;
  if (!isChasing && recent3dGainPct <= 6 && turnoverPct <= 6) {
    score += 25;
    checks.push({ pass: true, zh: `近 3 日涨幅 ${r1(recent3dGainPct)}% / 换手 ${r1(turnoverPct)}%，非脉冲追高区`, en: 'Calm entry tape; not chasing a spike' });
  } else if (!isChasing) {
    score += 14;
    checks.push({ pass: false, zh: `短线已有一定活跃度（3日 ${r1(recent3dGainPct)}%），宜分批回踩介入`, en: 'Moderate short-term heat; wait for pullback' });
  } else {
    checks.push({ pass: false, zh: `短线脉冲过热（3日 ${r1(recent3dGainPct)}% / 换手 ${r1(turnoverPct)}%），严禁此时追高`, en: 'Headline spike overheat—do not chase' });
  }

  score = clamp(score, 0, 100);
  let verdict;
  if (score >= 75 && !isChasing) {
    verdict = {
      level: 'safe',
      labelZh: '通过 4 滤网 · 可纳入卫星观察/分批配置',
      labelEn: 'Pass · Eligible for Satellite Allocation',
      capZh: '建议单票上限 ≤ 10%，配合核心 ETF 底仓执行。',
      capEn: 'Suggested single-stock cap ≤10% alongside core ETFs.'
    };
  } else if (isChasing) {
    verdict = {
      level: 'danger',
      labelZh: '情绪脉冲熔断 · 暂缓追高',
      labelEn: 'Spike Alert · Hold Off Entry',
      capZh: '即便基本面不错，也请等待 3–5 个交易日换手回落再观察。',
      capEn: 'Wait 3–5 sessions for turnover and volatility to cool before entry.'
    };
  } else if (score >= 50) {
    verdict = {
      level: 'warn',
      labelZh: '部分达标 · 列入季度跟踪清单',
      labelEn: 'Watchlist Only · Await Confirmation',
      capZh: '待合同负债或大行集采中标兑现后再考虑切入，当前优先用 ETF 替代。',
      capEn: 'Prefer ETF exposure until contract liabilities or bank tenders confirm.'
    };
  } else {
    verdict = {
      level: 'danger',
      labelZh: '高危伪概念 · 建议剔除',
      labelEn: 'Reject · High Concept-Trap Risk',
      capZh: '金融纯度、壁垒与订单均未跑通，避免沦为事件脉冲接盘方。',
      capEn: 'Lacks finance purity, moat, and order proof—avoid.'
    };
  }

  return { name, score, isChasing, checks, verdict };
}

export async function handleFinSecRadarRequest(request, env, url) {
  if (!url.pathname.startsWith('/api/finsec-radar')) return null;

  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      }
    });
  }

  if (url.pathname === '/api/finsec-radar/evaluate' && request.method === 'POST') {
    let body = {};
    try {
      body = await request.json();
    } catch (_) {
      return jsonResponse({ error: 'Invalid JSON payload' }, 400);
    }
    return jsonResponse({ ok: true, result: evaluateCandidate(body) }, 200);
  }

  if (url.pathname === '/api/finsec-radar' && request.method === 'GET') {
    const force = url.searchParams.get('force') === '1';
    if (!force && env?.MARKET_KV) {
      try {
        const cached = await env.MARKET_KV.get(KV_CACHE_KEY, { type: 'json' });
        if (cached && cached.metrics && cached.supplyChainLayers) {
          return jsonResponse({ ...cached, fromCache: true }, 200, 120);
        }
      } catch (_) {}
    }

    const baseline = await loadBaseline(env, url);
    if (!baseline) {
      return jsonResponse({ error: 'Baseline dataset finsec-radar.json not available' }, 503);
    }

    const cnQtList = ['sh000300'];
    for (const etf of baseline.cnEtfs || []) cnQtList.push(etf.qt);
    for (const layer of baseline.supplyChainLayers || []) {
      for (const st of layer.stocks || []) cnQtList.push(st.qt);
    }
    const uniqueCnQt = [...new Set(cnQtList)];
    const globalTickers = ['^IXIC', ...(baseline.globalBellwethers || []).map((g) => g.ticker)];

    const [cnLiveMap, globalResults, liveOsint] = await Promise.all([
      fetchTencentQuotes(uniqueCnQt),
      Promise.all(globalTickers.map(async (t) => [t, await fetchYahooQuote(t)])),
      fetchGlobalFinCyberOsint()
    ]);

    const globalLiveMap = Object.fromEntries(globalResults.filter(([, q]) => Boolean(q)));

    const cnEtfs = (baseline.cnEtfs || []).map((item) => {
      const q = cnLiveMap[item.qt];
      return {
        ...item,
        price: q ? q.price : item.fallback.price,
        pct: q ? q.pct : item.fallback.pct,
        turnover: q && q.turnover !== null ? q.turnover : item.fallback.turnover,
        amp: q && q.amp !== null ? q.amp : item.fallback.amp,
        live: Boolean(q)
      };
    });

    const supplyChainLayers = (baseline.supplyChainLayers || []).map((layer) => {
      const stocks = (layer.stocks || []).map((st) => {
        const q = cnLiveMap[st.qt];
        return {
          ...st,
          price: q ? q.price : st.fallback.price,
          pct: q ? q.pct : st.fallback.pct,
          turnover: q && q.turnover !== null ? q.turnover : st.fallback.turnover,
          amp: q && q.amp !== null ? q.amp : st.fallback.amp,
          mcapYi: q ? q.mcapYi : null,
          live: Boolean(q)
        };
      });
      const avgPct = r2(avg(stocks.map((s) => s.pct)));
      const avgTurnover = r2(avg(stocks.map((s) => s.turnover ?? 0)));
      const sorted = [...stocks].sort((a, b) => b.pct - a.pct);
      return {
        ...layer,
        stocks,
        stats: {
          avgPct,
          avgTurnover,
          leader: sorted[0] ? { name: sorted[0].name, code: sorted[0].code, pct: sorted[0].pct } : null
        }
      };
    });

    const globalBellwethers = (baseline.globalBellwethers || []).map((item) => {
      const q = globalLiveMap[item.ticker];
      return {
        ...item,
        price: q ? q.price : item.fallback.price,
        pct: q ? q.pct : item.fallback.pct,
        fiveDayPct: q ? q.fiveDayPct : item.fallback.pct,
        live: Boolean(q)
      };
    });

    const metrics = computeRadarMetrics({
      layers: supplyChainLayers,
      cnEtfs,
      globalBellwethers,
      csi300Quote: cnLiveMap['sh000300'] || null,
      ixicQuote: globalLiveMap['^IXIC'] || null
    });

    const cnLiveCount = Object.keys(cnLiveMap).length;
    const globalLiveCount = Object.keys(globalLiveMap).length;
    const osintFeed = liveOsint.length >= 2
      ? [...(baseline.fallbackOsint || []).slice(0, 1), ...liveOsint].slice(0, 7)
      : (baseline.fallbackOsint || []);

    const { liveCatalyst, historicalBenchmark, dynamicHeadlines } = buildLiveCatalystAndHeadlines({
      nowMs: Date.now(),
      triggerCase: baseline.triggerCase,
      osintFeed,
      metrics,
      supplyChainLayers
    });

    const payload = {
      ok: true,
      fetchedAt: getBeijingNow(),
      fromCache: false,
      provenance: {
        cnMarket: cnLiveCount > 0 ? 'live' : 'baseline',
        cnLiveCount,
        globalMarket: globalLiveCount > 0 ? 'live' : 'baseline',
        globalLiveCount,
        osint: liveOsint.length >= 2 ? 'live' : 'baseline'
      },
      meta: baseline.meta,
      triggerCase: baseline.triggerCase,
      liveCatalyst,
      historicalBenchmark,
      dynamicHeadlines,
      kpis: baseline.kpis,
      metrics,
      cnEtfs,
      supplyChainLayers,
      globalBellwethers,
      policyTimeline: baseline.policyTimeline,
      osintFeed,
      screeningRules: baseline.screeningRules,
      allocationPlaybook: baseline.allocationPlaybook
    };

    if (env?.MARKET_KV && (cnLiveCount > 0 || globalLiveCount > 0)) {
      try {
        await env.MARKET_KV.put(KV_CACHE_KEY, JSON.stringify(payload), { expirationTtl: CACHE_TTL_SEC });
      } catch (_) {}
    }

    return jsonResponse(payload, 200, 120);
  }

  return jsonResponse({ error: 'Method or endpoint not supported' }, 404);
}
