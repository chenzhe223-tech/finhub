// FinHub A-Share Quant Ecosystem & Retail Defense Engine (/api/quant-defense)
// Provides:
// 1. GET  /api/quant-defense           -> Benchmark dataset + Live Quant Crowding Temperature
// 2. POST /api/quant-defense/diagnose  -> Stock / Position Quant-Exposure Scanner
// 3. POST /api/quant-defense/grid-sim  -> Bounded ETF Grid & Anti-Breakdown Defense Simulator

const LIVE_INDEX_LIST = [
  { key: 'sh',       qt: 'sh000001', nameZh: '上证指数', nameEn: 'SSE Composite' },
  { key: 'sz',       qt: 'sz399001', nameZh: '深证成指', nameEn: 'SZSE Component' },
  { key: 'csi300',   qt: 'sh000300', nameZh: '沪深300',  nameEn: 'CSI 300' },
  { key: 'csi500',   qt: 'sh000905', nameZh: '中证500',  nameEn: 'CSI 500' },
  { key: 'csi1000',  qt: 'sh000852', nameZh: '中证1000', nameEn: 'CSI 1000' },
  { key: 'gz2000',   qt: 'sz399303', nameZh: '国证2000', nameEn: 'CNI 2000' },
  { key: 'dividend', qt: 'sh000922', nameZh: '中证红利', nameEn: 'CSI Dividend' }
];

function r1(n) { return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0; }
function r2(n) { return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0; }
function r3(n) { return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : 0; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function jsonResponse(data, status = 200, cacheMaxAge = 0) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': cacheMaxAge > 0 ? `public, max-age=${cacheMaxAge}` : 'no-store',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

function getBeijingNow() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, '0');
  const day = d.getUTCDay();
  return {
    dateStr: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`,
    tsStr: `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`,
    hour: d.getUTCHours(),
    isTradingDay: day >= 1 && day <= 5
  };
}

async function loadStaticJson(env, url, relPath) {
  if (env?.ASSETS && typeof env.ASSETS.fetch === 'function') {
    const assetUrl = new URL(relPath, url.origin);
    const res = await env.ASSETS.fetch(new Request(assetUrl.toString()));
    if (res.ok) return await res.json();
  }
  return null;
}

export async function fetchLiveQuantIndices() {
  const codes = LIVE_INDEX_LIST.map((x) => x.qt).join(',');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`https://qt.gtimg.cn/q=${codes}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (!res.ok) return null;
    const text = await res.text();
    const indices = {};
    let parsedCount = 0;
    for (const item of LIVE_INDEX_LIST) {
      const m = text.match(new RegExp(`v_${item.qt}="([^"]+)"`));
      if (!m || !m[1]) continue;
      const p = m[1].split('~');
      const price = Number(p[3]);
      const prevClose = Number(p[4]);
      if (!Number.isFinite(price) || price <= 0 || !Number.isFinite(prevClose) || prevClose <= 0) continue;
      const pctRaw = Number(p[32]);
      const pct = Number.isFinite(pctRaw) ? pctRaw : ((price - prevClose) / prevClose) * 100;
      const high = Number(p[33]);
      const low = Number(p[34]);
      const ampRaw = Number(p[43]);
      const amp = Number.isFinite(ampRaw) && ampRaw > 0
        ? ampRaw
        : (Number.isFinite(high) && Number.isFinite(low) && prevClose > 0 ? ((high - low) / prevClose) * 100 : Math.abs(pct));
      const amountWan = Number(p[37]);
      const amountYi = Number.isFinite(amountWan) && amountWan > 0 ? r1(amountWan / 10000) : 0;
      indices[item.key] = {
        code: item.qt,
        nameZh: item.nameZh,
        nameEn: item.nameEn,
        price: r2(price),
        prevClose: r2(prevClose),
        pct: r2(pct),
        amp: r2(amp),
        amountYi
      };
      parsedCount++;
    }
    if (parsedCount < 4 || !indices.csi300) return null;
    const bj = getBeijingNow();
    return {
      tradeDate: bj.dateStr,
      fetchedAt: bj.tsStr,
      fetchedAtMs: Date.now(),
      isLive: true,
      sourceNoteZh: '腾讯实时指数行情（盘中每 60 秒更新）',
      sourceNoteEn: 'Live A-share index feed (60s intraday cache)',
      indices
    };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchStockQuoteForScanner(tickerRaw) {
  const raw = String(tickerRaw || '').trim().toUpperCase();
  if (!raw) return null;
  let qtCode = '';
  const mFull = raw.match(/^(SH|SZ|BJ)(\d{6})$/);
  const mDot = raw.match(/^(\d{6})\.(SS|SH|SZ|BJ)$/);
  const mDigits = raw.match(/^(\d{6})$/);
  if (mFull) {
    qtCode = mFull[1].toLowerCase() + mFull[2];
  } else if (mDot) {
    const pfx = mDot[2] === 'SS' || mDot[2] === 'SH' ? 'sh' : mDot[2].toLowerCase();
    qtCode = pfx + mDot[1];
  } else if (mDigits) {
    const d = mDigits[1];
    const pfx = d.startsWith('6') ? 'sh' : (d.startsWith('8') || d.startsWith('4') || d.startsWith('92') ? 'bj' : 'sz');
    qtCode = pfx + d;
  } else {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const res = await fetch(`https://qt.gtimg.cn/q=${qtCode}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    let text = '';
    try { text = new TextDecoder('gb18030').decode(buf); } catch (_) { text = new TextDecoder('utf-8').decode(buf); }
    const m = text.match(/="([^"]+)"/);
    if (!m || !m[1]) return null;
    const p = m[1].split('~');
    if (p.length < 46) return null;
    const price = Number(p[3]);
    const prevClose = Number(p[4]);
    if (!Number.isFinite(price) || price <= 0) return null;
    const pct = Number.isFinite(Number(p[32])) ? Number(p[32]) : (prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0);
    const high = Number(p[33]);
    const low = Number(p[34]);
    const amp = Number.isFinite(Number(p[43])) && Number(p[43]) > 0
      ? Number(p[43])
      : (Number.isFinite(high) && Number.isFinite(low) && prevClose > 0 ? ((high - low) / prevClose) * 100 : Math.abs(pct));
    const turnoverPct = Number.isFinite(Number(p[38])) ? Number(p[38]) : 0;
    const floatCapYi = Number.isFinite(Number(p[44])) ? Number(p[44]) : 0;
    const totalCapYi = Number.isFinite(Number(p[45])) ? Number(p[45]) : floatCapYi;
    const amountYi = Number.isFinite(Number(p[37])) ? r2(Number(p[37]) / 10000) : 0;
    const pe = Number.isFinite(Number(p[39])) ? r1(Number(p[39])) : null;
    return {
      ticker: qtCode.toUpperCase(),
      name: (p[1] || qtCode).trim(),
      price: r2(price),
      pct: r2(pct),
      amp: r2(amp),
      turnoverPct: r2(turnoverPct),
      floatCapYi: r1(floatCapYi),
      marketCapYi: r1(totalCapYi || floatCapYi),
      amountYi,
      pe
    };
  } catch (e) {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export function computeQuantTemperature(liveSnapshot) {
  const idx = liveSnapshot?.indices || {};
  const sh = idx.sh || { pct: 0, amp: 1.0, amountYi: 6000 };
  const sz = idx.sz || { pct: 0, amp: 1.4, amountYi: 8000 };
  const csi300 = idx.csi300 || { pct: 0, amp: 1.0, amountYi: 3500 };
  const csi500 = idx.csi500 || { pct: 0, amp: 1.5, amountYi: 2400 };
  const csi1000 = idx.csi1000 || { pct: 0, amp: 1.8, amountYi: 2800 };
  const gz2000 = idx.gz2000 || { pct: 0, amp: 2.0, amountYi: 3000 };
  const dividend = idx.dividend || { pct: 0, amp: 0.9, amountYi: 650 };

  const totalTurnoverYi = r1((sh.amountYi || 0) + (sz.amountYi || 0));
  const estQuantVolumeYi = r1(totalTurnoverYi * 0.34);
  const smallLargeSpread = r2((gz2000.pct || 0) - (csi300.pct || 0));
  const smallDivSpread = r2((csi1000.pct || 0) - (dividend.pct || 0));
  const smallAmpPremium = r2((gz2000.amp || 0) - (csi300.amp || 0));
  const smallCapTurnoverShare = totalTurnoverYi > 0
    ? r1(clamp(((csi1000.amountYi || 0) + (gz2000.amountYi || 0)) / totalTurnoverYi * 100, 15, 75))
    : 42.0;

  // Composite Crowding & Quant Activity Temperature (0-100)
  // 1. Small/Large divergence intensity (both sharp surge and sharp dump signal quant stress)
  const spreadAbs = Math.abs(smallLargeSpread);
  const spreadScore = clamp(25 + spreadAbs * 18 + (smallLargeSpread < -1.5 ? 16 : 0), 10, 95);
  // 2. Intraday volatility & amplitude premium of small caps
  const volScore = clamp(20 + (gz2000.amp || 1.5) * 16 + Math.max(0, smallAmpPremium) * 14, 15, 96);
  // 3. Turnover regime: >16000亿 high quant churning; <8000亿 liquidity-drain stress
  const turnoverScore = totalTurnoverYi >= 12000
    ? clamp(45 + ((totalTurnoverYi - 12000) / 10000) * 42, 45, 92)
    : clamp(58 + ((12000 - totalTurnoverYi) / 6000) * 28, 45, 88);
  // 4. Small-cap share of total turnover
  const shareScore = clamp((smallCapTurnoverShare - 25) * 2.2 + 25, 20, 95);

  const temperature = Math.round(clamp(
    spreadScore * 0.30 + volScore * 0.30 + turnoverScore * 0.20 + shareScore * 0.20,
    12,
    98
  ));

  let regime = 'balanced';
  let regimeZh = '常态量化博弈区';
  let regimeEn = 'Balanced Quant Regime';
  let postureZh = '中小盘与大盘分化可控，坚持分批低吸、不追日内脉冲即可。';
  let postureEn = 'Small/large divergence is moderate. Stick to staged pullbacks and avoid chasing intraday spikes.';
  if (temperature >= 76) {
    regime = 'extreme_stampede';
    regimeZh = '高拥挤 / 踩踏预警区';
    regimeEn = 'High Crowding / Stampede Alert';
    postureZh = smallLargeSpread < -1.0
      ? '小微盘相对沪深300出现显著剪刀差杀跌，量化同向减仓风险升温，建议严控微盘仓位、向大盘红利/宽基ETF防御。'
      : '小微盘波动与成交拥挤度处于高位，量化高频反手兑现概率大增，切忌追高接力、优先兑现或收紧移动止盈。';
    postureEn = 'Small-cap crowding and volatility are elevated. Tighten trailing stops and tilt toward broad/dividend ETFs.';
  } else if (temperature >= 58) {
    regime = 'elevated';
    regimeZh = '博弈升温 · 警惕脉冲';
    regimeEn = 'Elevated Churn · Watch Spikes';
    postureZh = '量化成交活跃度偏高，板块同秒脉冲与尾盘异动增多；建议放弃追涨，改用条件单回落低吸或 ETF 区间网格。';
    postureEn = 'Quant churning is elevated with frequent intraday spikes. Use conditional dip orders or bounded ETF grids.';
  } else if (temperature <= 38) {
    regime = 'low_crowding';
    regimeZh = '低拥挤 · 温和修复区';
    regimeEn = 'Low Crowding · Calm Zone';
    postureZh = '市场微观波动收敛，适合按基本面与估值左侧分批布局宽基或高股息核心资产。';
    postureEn = 'Microstructure volatility is subdued—favorable for calm, fundamental staged allocation.';
  }

  return {
    temperature,
    regime,
    regimeZh,
    regimeEn,
    postureZh,
    postureEn,
    metrics: {
      totalTurnoverYi,
      estQuantVolumeYi,
      smallLargeSpread,
      smallDivSpread,
      smallAmpPremium,
      smallCapTurnoverShare
    },
    breakdown: [
      { id: 'spread', labelZh: '大小盘剪刀差', labelEn: 'Small/Large Spread', value: `${smallLargeSpread >= 0 ? '+' : ''}${smallLargeSpread}%`, score: Math.round(spreadScore) },
      { id: 'vol', labelZh: '微盘振幅溢价', labelEn: 'Micro-Cap Amp Premium', value: `${smallAmpPremium >= 0 ? '+' : ''}${smallAmpPremium}%`, score: Math.round(volScore) },
      { id: 'turnover', labelZh: '两市成交 / 估算量化额', labelEn: 'Total / Est. Quant Vol', value: `${Math.round(totalTurnoverYi)}亿 / ~${Math.round(estQuantVolumeYi)}亿`, score: Math.round(turnoverScore) },
      { id: 'share', labelZh: '中小盘成交拥挤比', labelEn: 'Small-Cap Vol Share', value: `${smallCapTurnoverShare}%`, score: Math.round(shareScore) }
    ]
  };
}

const MICRO_FLAG_WEIGHTS = {
  same_sec_surge:   { weight: 14, zh: '无重大公告却出现板块同秒直线脉冲（高度疑似因子共振）', en: 'Newsless same-second sector spike (factor resonance)' },
  tail_spike:       { weight: 12, zh: '尾盘 14:55–15:00 急拉或急砸（疑似收盘对齐/T0 平仓）', en: '14:55–15:00 sudden spike/dump (closing unwind)' },
  fake_wall:        { weight: 11, zh: '买卖五档频繁出现巨单毫秒级撤单（幌骗探盘特征）', en: 'Flash big-lot walls vanishing before fill (spoofing cue)' },
  continuous_board: { weight: 16, zh: '处于纯情绪连板接力阶段（量化打板次日核按钮高危区）', en: 'Pure story limit-up relay (high next-day dump risk)' },
  no_fundamental:   { weight: 10, zh: '缺乏业绩/高股息支撑，主要依赖短期题材与资金博弈', en: 'Weak earnings/dividend anchor; purely flow-driven' }
};

export function diagnoseStockQuantExposure(rawInput = {}) {
  const ticker = String(rawInput.ticker || '').trim().toUpperCase();
  const name = String(rawInput.name || (ticker || '自定义标的')).trim();
  const marketCapYi = Number.isFinite(Number(rawInput.marketCapYi)) && Number(rawInput.marketCapYi) > 0
    ? Number(rawInput.marketCapYi) : 120;
  const turnoverPct = Number.isFinite(Number(rawInput.turnoverPct)) && Number(rawInput.turnoverPct) >= 0
    ? Number(rawInput.turnoverPct) : 3.5;
  const ampPct = Number.isFinite(Number(rawInput.ampPct)) && Number(rawInput.ampPct) >= 0
    ? Number(rawInput.ampPct) : 3.2;
  const dayPct = Number.isFinite(Number(rawInput.dayPct)) ? Number(rawInput.dayPct) : 1.2;
  const flags = Array.isArray(rawInput.flags)
    ? rawInput.flags.filter((f) => Boolean(MICRO_FLAG_WEIGHTS[f]))
    : [];

  // 1. Market-cap exposure (micro/small caps are heavily penetrated by CSI 1000/2000 & micro-cap quant)
  let capScore = 14;
  let capBandZh = '超大盘核心资产（>1000亿）';
  let capBandEn = 'Mega-Cap Core (>¥100B)';
  if (marketCapYi < 50) {
    capScore = 36; capBandZh = '微盘高危区（<50亿）'; capBandEn = 'Micro-Cap High-Risk (<¥5B)';
  } else if (marketCapYi < 150) {
    capScore = 30; capBandZh = '小盘量化主战场（50–150亿）'; capBandEn = 'Small-Cap Quant Turf (¥5B–15B)';
  } else if (marketCapYi < 500) {
    capScore = 22; capBandZh = '中盘博弈区（150–500亿）'; capBandEn = 'Mid-Cap Zone (¥15B–50B)';
  } else if (marketCapYi < 1000) {
    capScore = 16; capBandZh = '大盘机构主导区（500–1000亿）'; capBandEn = 'Large-Cap Institutional (¥50B–100B)';
  }

  // 2. Turnover rate exposure (high turnover = high algo/quant churning)
  let turnScore = 6;
  if (turnoverPct >= 15) turnScore = 26;
  else if (turnoverPct >= 8) turnScore = 20;
  else if (turnoverPct >= 4) turnScore = 13;
  else if (turnoverPct >= 2) turnScore = 9;

  // 3. Intraday amplitude & spike exposure
  let ampScore = 5;
  if (ampPct >= 9 || Math.abs(dayPct) >= 8.5) ampScore = 22;
  else if (ampPct >= 5.5 || Math.abs(dayPct) >= 5) ampScore = 16;
  else if (ampPct >= 3) ampScore = 10;

  // 4. Microstructure flag penalties (capped at 32)
  const flagRaw = flags.reduce((acc, f) => acc + MICRO_FLAG_WEIGHTS[f].weight, 0);
  const flagScore = clamp(flagRaw, 0, 32);

  const exposureScore = Math.round(clamp(capScore + turnScore + ampScore + flagScore, 10, 99));

  let riskLevel = 'low';
  let verdictZh = '低量化暴露 · 适合中长线纪律持有';
  let verdictEn = 'Low Quant Exposure · Suitable for Patient Holding';
  if (exposureScore >= 75) {
    riskLevel = 'extreme';
    verdictZh = '极高量化收割暴露 · 严禁追高接力';
    verdictEn = 'Extreme Quant-Trap Exposure · Do Not Chase';
  } else if (exposureScore >= 55) {
    riskLevel = 'high';
    verdictZh = '高量化博弈暴露 · 谨防日内脉冲与次日反杀';
    verdictEn = 'High Quant Churn · Beware Intraday Reversals';
  } else if (exposureScore >= 36) {
    riskLevel = 'medium';
    verdictZh = '中等量化参与 · 需拉长周期并用条件单保护';
    verdictEn = 'Moderate Quant Presence · Use Longer Horizon & Orders';
  }

  const pitfallAlerts = [];
  if (marketCapYi < 150) {
    pitfallAlerts.push({
      zh: `市值约 ${r1(marketCapYi)} 亿元，落入中证1000/2000及微盘量化密集覆盖区间，风格切换时易发生流动性踩踏。`,
      en: `Market cap ~¥${r1(marketCapYi)}00M sits in heavy small/micro-cap quant territory with crowding risk.`
    });
  }
  if (turnoverPct >= 8) {
    pitfallAlerts.push({
      zh: `换手率达 ${r2(turnoverPct)}%，高频回转与短线筹码剧烈交换，分时图追涨极易沦为对手盘。`,
      en: `Turnover at ${r2(turnoverPct)}% signals heavy algo/short-term churning; chasing intraday is unfavorable.`
    });
  }
  if (ampPct >= 5.5 || Math.abs(dayPct) >= 5) {
    pitfallAlerts.push({
      zh: `日内振幅 ${r2(ampPct)}%（涨跌 ${dayPct >= 0 ? '+' : ''}${r2(dayPct)}%），波动显著放大，易触发均值回归模型反向收割。`,
      en: `Intraday amplitude ${r2(ampPct)}% (chg ${dayPct >= 0 ? '+' : ''}${r2(dayPct)}%) elevates mean-reversion reversal risk.`
    });
  }
  for (const f of flags) {
    pitfallAlerts.push({ zh: MICRO_FLAG_WEIGHTS[f].zh, en: MICRO_FLAG_WEIGHTS[f].en });
  }
  if (!pitfallAlerts.length) {
    pitfallAlerts.push({
      zh: '当前市值、换手与日内波动相对温和，量化微观收割特征不显著。',
      en: 'Cap size, turnover, and amplitude look calm with limited short-term quant distortion.'
    });
  }

  const counterActions = exposureScore >= 55
    ? [
        { zh: '绝不在盘中直线拉升时市价追单；若已持仓，立即设置移动回落止盈（如高点回撤 3%–5% 自动卖出）。', en: 'Never market-chase spikes; protect existing gains with a 3%–5% trailing take-profit order.' },
        { zh: '将单只高暴露小盘股仓位限制在总资产 10% 以内，避免被单一量化风格切换重创。', en: 'Cap any single high-exposure small-cap position to ≤10% of total portfolio.' },
        { zh: '优先在收盘前 10 分钟结合日线趋势做决策，屏蔽盘中 1 分钟分时噪音。', en: 'Decide near the close on daily structure instead of reacting to 1-minute intraday noise.' }
      ]
    : [
        { zh: '以季度业绩、现金流与股息率为锚，忽略 1–3 天的正常盘口波动。', en: 'Anchor on quarterly earnings, cash flow, and yield; ignore 1–3 day noise.' },
        { zh: '采用“左侧分批 + 券商条件单”建仓，不一次性梭哈。', en: 'Scale in gradually via conditional dip orders rather than lump-sum entries.' },
        { zh: '若希望进一步平滑波动，可将部分仓位映射至对应宽基/红利 ETF 搭配防御网格。', en: 'Consider pairing with broad/dividend ETFs and a bounded defense grid.' }
      ];

  return {
    ticker: ticker || 'CUSTOM',
    name,
    metrics: {
      marketCapYi: r1(marketCapYi),
      turnoverPct: r2(turnoverPct),
      ampPct: r2(ampPct),
      dayPct: r2(dayPct),
      capBandZh,
      capBandEn
    },
    exposureScore,
    riskLevel,
    verdictZh,
    verdictEn,
    factors: [
      { id: 'cap', labelZh: '市值量化渗透', labelEn: 'Cap-Band Density', score: capScore, max: 36 },
      { id: 'turnover', labelZh: '换手率拥挤度', labelEn: 'Turnover Churn', score: turnScore, max: 26 },
      { id: 'amp', labelZh: '振幅脉冲强度', labelEn: 'Amplitude Spike', score: ampScore, max: 22 },
      { id: 'micro', labelZh: '盘口异常特征', labelEn: 'Microstructure Flags', score: flagScore, max: 32 }
    ],
    pitfallAlerts,
    counterActions
  };
}

export function simulateGridDefense(rawParams = {}) {
  const totalPortfolio = clamp(Number(rawParams.totalPortfolio) || 200000, 10000, 100000000);
  const capital = clamp(Number(rawParams.capital) || 50000, 5000, totalPortfolio);
  const basePrice = clamp(Number(rawParams.basePrice) || 1.0, 0.1, 10000);
  const upperRaw = Number(rawParams.upperPrice) || r3(basePrice * 1.18);
  const lowerRaw = Number(rawParams.lowerPrice) || r3(basePrice * 0.82);
  const upperPrice = Math.max(upperRaw, r3(basePrice * 1.03));
  const lowerPrice = Math.min(lowerRaw, r3(basePrice * 0.97));
  const gridCount = Math.round(clamp(Number(rawParams.gridCount) || 10, 4, 30));
  const stopLossPct = clamp(Number(rawParams.stopLossPct) || 5, 1, 20);
  const commissionBps = clamp(Number(rawParams.commissionBps) || 1.5, 0.5, 10); // 万1.5默认
  const isEtf = rawParams.isEtf !== false;

  const spanPct = ((upperPrice - lowerPrice) / basePrice) * 100;
  const gridStepPrice = (upperPrice - lowerPrice) / gridCount;
  const gridStepPct = (gridStepPrice / basePrice) * 100;
  const roundTripFeePct = (commissionBps * 2) / 100 + (isEtf ? 0 : 0.05); // ETF免印花税，股票卖方0.05%
  const netProfitPerGridPct = r2(gridStepPct - roundTripFeePct);

  const perGridCapital = Math.floor(capital / gridCount);
  const allocationRatioPct = r1((capital / totalPortfolio) * 100);
  const hardStopPrice = r3(lowerPrice * (1 - stopLossPct / 100));

  // Build grid levels from upper to lower and compute worst-case drawdown if price falls straight to lowerPrice / hardStopPrice
  const levels = [];
  let cumShares = 0;
  let cumCost = 0;
  for (let i = 0; i <= gridCount; i++) {
    const price = r3(upperPrice - gridStepPrice * i);
    const isBuyZone = price <= basePrice + 1e-9;
    const estShares = isBuyZone ? Math.max(100, Math.floor(perGridCapital / price / 100) * 100) : 0;
    const estCost = r1(estShares * price);
    if (isBuyZone) {
      cumShares += estShares;
      cumCost += estCost;
    }
    levels.push({
      index: i,
      price,
      zone: isBuyZone ? 'buy' : 'sell',
      estShares,
      estCost: r1(estCost),
      avgCost: cumShares > 0 ? r3(cumCost / cumShares) : null
    });
  }

  const avgEntryAtLower = cumShares > 0 ? cumCost / cumShares : basePrice;
  const maxDrawdownAtLowerPct = avgEntryAtLower > 0
    ? r1(((lowerPrice - avgEntryAtLower) / avgEntryAtLower) * 100)
    : 0;
  const maxLossAtHardStopYuan = Math.round(Math.max(0, cumCost - cumShares * hardStopPrice));
  const maxLossOfPortfolioPct = r2((maxLossAtHardStopYuan / totalPortfolio) * 100);

  const warnings = [];
  if (allocationRatioPct > 30) {
    warnings.push({
      level: 'warn',
      zh: `网格资金占总资产 ${allocationRatioPct}%（高于建议上限 30%），单边熊市易拖累整体流动性，建议缩减网格仓位。`,
      en: `Grid allocation is ${allocationRatioPct}% (>30% recommended cap); trim size to guard against bear trends.`
    });
  }
  if (gridStepPct < 2.0) {
    warnings.push({
      level: 'warn',
      zh: `单格间距仅 ${r2(gridStepPct)}%，过密网格容易被量化盘中毛刺频繁触发，建议宽基 ETF 间距设在 2.5%–5%。`,
      en: `Grid spacing ${r2(gridStepPct)}% is tight and vulnerable to intraday quant noise; prefer 2.5%–5%.`
    });
  }
  if (!isEtf) {
    warnings.push({
      level: 'warn',
      zh: '个股网格需额外承担 0.05% 印花税与单股暴雷/退市风险，强烈建议改用宽基或红利 ETF 执行网格。',
      en: 'Single-stock grids incur 0.05% stamp duty and idiosyncratic risk; prefer broad/dividend ETFs.'
    });
  }
  if (netProfitPerGridPct <= 0.5) {
    warnings.push({
      level: 'danger',
      zh: `扣除双边费率后单格净收益仅 ${netProfitPerGridPct}%，性价比偏低，请拉大网格间距或减少格数。`,
      en: `Net profit per grid (${netProfitPerGridPct}%) is too thin after fees; widen spacing or reduce grid count.`
    });
  }
  if (!warnings.length) {
    warnings.push({
      level: 'ok',
      zh: `参数结构健康：网格占比 ${allocationRatioPct}%、单格净利 ${netProfitPerGridPct}%，且在 ${hardStopPrice} 设有硬止损兜底。`,
      en: `Healthy setup: ${allocationRatioPct}% allocation, ${netProfitPerGridPct}% net per grid, hard stop at ${hardStopPrice}.`
    });
  }

  let safetyGrade = 'A';
  if (warnings.some((w) => w.level === 'danger') || allocationRatioPct > 50) safetyGrade = 'C';
  else if (warnings.some((w) => w.level === 'warn')) safetyGrade = 'B';

  return {
    params: {
      totalPortfolio,
      capital,
      basePrice: r3(basePrice),
      upperPrice: r3(upperPrice),
      lowerPrice: r3(lowerPrice),
      gridCount,
      stopLossPct,
      commissionBps,
      isEtf
    },
    summary: {
      spanPct: r1(spanPct),
      gridStepPrice: r3(gridStepPrice),
      gridStepPct: r2(gridStepPct),
      roundTripFeePct: r3(roundTripFeePct),
      netProfitPerGridPct,
      perGridCapital,
      allocationRatioPct,
      hardStopPrice,
      avgEntryAtLower: r3(avgEntryAtLower),
      maxDrawdownAtLowerPct,
      maxLossAtHardStopYuan,
      maxLossOfPortfolioPct,
      safetyGrade
    },
    warnings,
    levels
  };
}

export const QUANT_MONITOR_UNIVERSE = [
  { qt: 'sz300059', sector: '互联网券商' }, { qt: 'sz300033', sector: '金融科技' },
  { qt: 'sh688256', sector: 'AI芯片' },    { qt: 'sz300308', sector: '光模块算力' },
  { qt: 'sz300502', sector: '光模块算力' }, { qt: 'sz300394', sector: '光通信' },
  { qt: 'sh688981', sector: '晶圆代工' },  { qt: 'sh688041', sector: 'AI算力CPU' },
  { qt: 'sh601138', sector: 'AI服务器' },  { qt: 'sz000977', sector: '服务器算力' },
  { qt: 'sh603019', sector: '高性能计算' }, { qt: 'sz002230', sector: '大模型AI' },
  { qt: 'sz300476', sector: 'AI PCB' },    { qt: 'sz002371', sector: '半导体设备' },
  { qt: 'sh603501', sector: '模拟芯片' },  { qt: 'sz002050', sector: '机器人热管理' },
  { qt: 'sh601127', sector: '智能汽车' },  { qt: 'sh600418', sector: '智驾整车' },
  { qt: 'sz002594', sector: '新能源车' },  { qt: 'sz300750', sector: '动力电池' },
  { qt: 'sz300274', sector: '光储逆变' },  { qt: 'sz002475', sector: '消费电子' },
  { qt: 'sz000063', sector: '通信设备' },  { qt: 'sz002415', sector: '安防物联' },
  { qt: 'sh600588', sector: '企业软件' },  { qt: 'sh600030', sector: '头部券商' },
  { qt: 'sh600519', sector: '白酒龙头' },  { qt: 'sz000858', sector: '白酒消费' },
  { qt: 'sz000333', sector: '家电白马' },  { qt: 'sh600276', sector: '创新医药' },
  { qt: 'sh600036', sector: '零售银行' },  { qt: 'sh601318', sector: '保险综合' },
  { qt: 'sh601088', sector: '煤炭红利' },  { qt: 'sh600900', sector: '水电红利' },
  { qt: 'sh601899', sector: '有色金铜' },  { qt: 'sh601919', sector: '航运周期' }
];

const FALLBACK_TOP10_SAMPLES = [
  { ticker: 'SH688256', name: '寒武纪',   sector: 'AI芯片',    price: 685.2,  pct: 4.82,  amp: 8.6,  turnoverPct: 6.8,  marketCapYi: 2860, amountYi: 142.5 },
  { ticker: 'SZ300033', name: '同花顺',   sector: '金融科技',  price: 298.5,  pct: 3.65,  amp: 7.9,  turnoverPct: 9.4,  marketCapYi: 1605, amountYi: 98.2 },
  { ticker: 'SZ300502', name: '新易盛',   sector: '光模块算力', price: 118.4, pct: 3.12,  amp: 7.2,  turnoverPct: 8.1,  marketCapYi: 840,  amountYi: 74.6 },
  { ticker: 'SZ300476', name: '胜宏科技', sector: 'AI PCB',    price: 74.8,   pct: 4.25,  amp: 8.1,  turnoverPct: 10.2, marketCapYi: 645,  amountYi: 66.3 },
  { ticker: 'SZ300308', name: '中际旭创', sector: '光模块算力', price: 132.6, pct: 2.85,  amp: 6.4,  turnoverPct: 5.9,  marketCapYi: 1485, amountYi: 89.4 },
  { ticker: 'SZ300059', name: '东方财富', sector: '互联网券商', price: 24.8,  pct: 2.34,  amp: 5.8,  turnoverPct: 5.6,  marketCapYi: 3915, amountYi: 196.8 },
  { ticker: 'SH600418', name: '江淮汽车', sector: '智驾整车',  price: 39.2,   pct: -2.15, amp: 6.7,  turnoverPct: 6.3,  marketCapYi: 856,  amountYi: 54.1 },
  { ticker: 'SH600588', name: '用友网络', sector: '企业软件',  price: 16.4,   pct: 3.40,  amp: 6.9,  turnoverPct: 7.4,  marketCapYi: 560,  amountYi: 41.2 },
  { ticker: 'SZ002050', name: '三花智控', sector: '机器人热管理', price: 29.6, pct: 2.68, amp: 6.1,  turnoverPct: 5.2,  marketCapYi: 1105, amountYi: 58.0 },
  { ticker: 'SH603019', name: '中科曙光', sector: '高性能计算', price: 76.5,  pct: 2.10,  amp: 5.5,  turnoverPct: 4.9,  marketCapYi: 1118, amountYi: 55.4 },
  { ticker: 'SH600900', name: '长江电力', sector: '水电红利',  price: 29.2,   pct: 0.35,  amp: 1.1,  turnoverPct: 0.32, marketCapYi: 7145, amountYi: 21.8 },
  { ticker: 'SH601088', name: '中国神华', sector: '煤炭红利',  price: 41.8,   pct: 0.42,  amp: 1.2,  turnoverPct: 0.28, marketCapYi: 8305, amountYi: 19.6 },
  { ticker: 'SH600519', name: '贵州茅台', sector: '白酒龙头',  price: 1518.0, pct: 0.48,  amp: 1.4,  turnoverPct: 0.34, marketCapYi: 19060, amountYi: 62.5 },
  { ticker: 'SH600036', name: '招商银行', sector: '零售银行',  price: 39.6,   pct: 0.65,  amp: 1.5,  turnoverPct: 0.45, marketCapYi: 9985, amountYi: 38.4 },
  { ticker: 'SZ000333', name: '美的集团', sector: '家电白马',  price: 75.2,   pct: 0.80,  amp: 1.8,  turnoverPct: 0.58, marketCapYi: 5750, amountYi: 31.2 },
  { ticker: 'SH601318', name: '中国平安', sector: '保险综合',  price: 54.6,   pct: 0.92,  amp: 2.0,  turnoverPct: 0.72, marketCapYi: 9940, amountYi: 46.8 },
  { ticker: 'SZ000858', name: '五粮液',   sector: '白酒消费',  price: 142.5,  pct: 0.55,  amp: 1.7,  turnoverPct: 0.64, marketCapYi: 5530, amountYi: 35.1 },
  { ticker: 'SZ002415', name: '海康威视', sector: '安防物联',  price: 31.4,   pct: 0.40,  amp: 1.6,  turnoverPct: 0.52, marketCapYi: 2930, amountYi: 15.2 },
  { ticker: 'SZ002594', name: '比亚迪',   sector: '新能源车',  price: 298.0,  pct: 1.15,  amp: 2.3,  turnoverPct: 0.88, marketCapYi: 8670, amountYi: 52.0 },
  { ticker: 'SZ300750', name: '宁德时代', sector: '动力电池',  price: 264.5,  pct: 1.38,  amp: 2.6,  turnoverPct: 0.95, marketCapYi: 11640, amountYi: 95.4 }
];

function normalizeQtCode(tickerRaw) {
  const raw = String(tickerRaw || '').trim().toUpperCase();
  if (!raw) return null;
  const mFull = raw.match(/^(SH|SZ|BJ)(\d{6})$/);
  if (mFull) return mFull[1].toLowerCase() + mFull[2];
  const mDot = raw.match(/^(\d{6})\.(SS|SH|SZ|BJ)$/);
  if (mDot) {
    const pfx = mDot[2] === 'SS' || mDot[2] === 'SH' ? 'sh' : mDot[2].toLowerCase();
    return pfx + mDot[1];
  }
  const mDigits = raw.match(/^(\d{6})$/);
  if (mDigits) {
    const d = mDigits[1];
    const pfx = d.startsWith('6') ? 'sh' : (d.startsWith('8') || d.startsWith('4') || d.startsWith('92') ? 'bj' : 'sz');
    return pfx + d;
  }
  return null;
}

export async function searchAshareStocks(queryRaw) {
  const q = String(queryRaw || '').trim();
  if (!q) return [];
  const directQt = normalizeQtCode(q);
  if (directQt) {
    const one = await fetchStockQuoteForScanner(directQt);
    if (one) return [{ ticker: one.ticker, code6: one.ticker.slice(2), name: one.name, market: one.ticker.slice(0, 2) }];
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 4500);
  try {
    const res = await fetch(`https://smartbox.gtimg.cn/s3/?v=2&t=gp&c=1&q=${encodeURIComponent(q)}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0' }
    });
    if (!res.ok) return [];
    const text = await res.text();
    const m = text.match(/v_hint="([^"]*)"/);
    if (!m || !m[1]) return [];
    const out = [];
    for (const seg of m[1].split('^')) {
      const cols = seg.split('~');
      const mkt = String(cols[0] || '').toLowerCase();
      const code6 = String(cols[1] || '');
      const rawName = String(cols[2] || '');
      if (!['sh', 'sz', 'bj'].includes(mkt) || !/^\d{6}$/.test(code6)) continue;
      let name = rawName;
      try { name = JSON.parse(`"${rawName.replace(/"/g, '\\"')}"`); } catch (_) {}
      out.push({ ticker: (mkt + code6).toUpperCase(), code6, name, market: mkt.toUpperCase() });
      if (out.length >= 10) break;
    }
    return out;
  } catch (_) {
    // Offline local fallback against FALLBACK_TOP10_SAMPLES
    const ql = q.toLowerCase();
    return FALLBACK_TOP10_SAMPLES
      .filter((x) => x.name.toLowerCase().includes(ql) || x.ticker.toLowerCase().includes(ql) || x.sector.toLowerCase().includes(ql))
      .slice(0, 8)
      .map((x) => ({ ticker: x.ticker, code6: x.ticker.slice(2), name: x.name, market: x.ticker.slice(0, 2) }));
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchBatchStockQuotes(rawTickers = []) {
  const qtList = [];
  const seen = new Set();
  for (const t of rawTickers) {
    const qt = normalizeQtCode(t);
    if (qt && !seen.has(qt)) {
      seen.add(qt);
      qtList.push(qt);
    }
    if (qtList.length >= 45) break;
  }
  if (!qtList.length) return [];

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5500);
  try {
    const res = await fetch(`https://qt.gtimg.cn/q=${qtList.join(',')}`, {
      signal: controller.signal,
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    });
    if (!res.ok) return [];
    const buf = await res.arrayBuffer();
    let text = '';
    try { text = new TextDecoder('gb18030').decode(buf); } catch (_) { text = new TextDecoder('utf-8').decode(buf); }

    const results = [];
    for (const qt of qtList) {
      const m = text.match(new RegExp(`v_${qt}="([^"]+)"`));
      if (!m || !m[1]) continue;
      const p = m[1].split('~');
      if (p.length < 46) continue;
      const price = Number(p[3]);
      const prevClose = Number(p[4]);
      if (!Number.isFinite(price) || price <= 0) continue;
      const pct = Number.isFinite(Number(p[32])) ? Number(p[32]) : (prevClose > 0 ? ((price - prevClose) / prevClose) * 100 : 0);
      const high = Number(p[33]);
      const low = Number(p[34]);
      const amp = Number.isFinite(Number(p[43])) && Number(p[43]) > 0
        ? Number(p[43])
        : (Number.isFinite(high) && Number.isFinite(low) && prevClose > 0 ? ((high - low) / prevClose) * 100 : Math.abs(pct));
      const turnoverPct = Number.isFinite(Number(p[38])) ? Number(p[38]) : 0;
      const floatCapYi = Number.isFinite(Number(p[44])) ? Number(p[44]) : 0;
      const totalCapYi = Number.isFinite(Number(p[45])) ? Number(p[45]) : floatCapYi;
      const amountYi = Number.isFinite(Number(p[37])) ? r2(Number(p[37]) / 10000) : 0;
      const pe = Number.isFinite(Number(p[39])) ? r1(Number(p[39])) : null;
      results.push({
        ticker: qt.toUpperCase(),
        name: (p[1] || qt).trim(),
        price: r2(price),
        pct: r2(pct),
        amp: r2(amp),
        turnoverPct: r2(turnoverPct),
        floatCapYi: r1(floatCapYi),
        marketCapYi: r1(totalCapYi || floatCapYi),
        amountYi,
        pe
      });
    }
    return results;
  } catch (_) {
    return [];
  } finally {
    clearTimeout(timer);
  }
}

export async function buildQuantTop10Rankings(env, force = false) {
  const bj = getBeijingNow();
  const cacheKey = 'latest_quant_top10_v1';
  if (env?.MARKET_KV && !force) {
    try {
      const cached = await env.MARKET_KV.get(cacheKey, { type: 'json' });
      const ttlMs = (bj.isTradingDay && bj.hour >= 9 && bj.hour <= 15) ? 60 * 1000 : 10 * 60 * 1000;
      if (cached?.fetchedAtMs && (Date.now() - cached.fetchedAtMs) < ttlMs) return cached;
    } catch (_) {}
  }

  const sectorMap = Object.fromEntries(QUANT_MONITOR_UNIVERSE.map((u) => [u.qt.toUpperCase(), u.sector]));
  const liveQuotes = await fetchBatchStockQuotes(QUANT_MONITOR_UNIVERSE.map((u) => u.qt));
  const isLive = liveQuotes.length >= 12;
  const sourceRows = isLive ? liveQuotes : FALLBACK_TOP10_SAMPLES;

  const riskMetaMap = {
    extreme: { zh: '极高暴露', color: '#C0392B' },
    high:    { zh: '高暴露区', color: '#D66618' },
    medium:  { zh: '中度博弈', color: '#B4822A' },
    low:     { zh: '低干扰区', color: '#1E7E53' }
  };

  const scored = sourceRows.map((q) => {
    const diag = diagnoseStockQuantExposure({
      ticker: q.ticker,
      name: q.name,
      marketCapYi: q.marketCapYi,
      turnoverPct: q.turnoverPct,
      ampPct: q.amp,
      dayPct: q.pct,
      flags: []
    });
    const baseScore = Number(diag.exposureScore) || 0;
    const rm = riskMetaMap[diag.riskLevel] || riskMetaMap.medium;
    // Composite Quant Activity Score combining exposure + liquidity intensity
    const activityScore = r1(clamp(
      baseScore * 0.68 +
      clamp(q.turnoverPct * 2.2, 0, 22) +
      clamp(q.amp * 1.4, 0, 12) +
      (q.amountYi >= 50 ? 6 : (q.amountYi >= 20 ? 3 : 0)),
      8, 98
    ));
    return {
      ticker: q.ticker,
      code6: q.ticker.slice(2),
      name: q.name,
      sector: sectorMap[q.ticker] || q.sector || 'A股核心',
      price: q.price,
      pct: q.pct,
      amp: q.amp,
      turnoverPct: q.turnoverPct,
      marketCapYi: q.marketCapYi,
      amountYi: q.amountYi,
      quantScore: baseScore,
      activityScore,
      riskLevel: diag.riskLevel,
      levelZh: rm.zh,
      color: rm.color
    };
  });

  const hotTop10 = [...scored]
    .sort((a, b) => (b.activityScore - a.activityScore) || (b.turnoverPct - a.turnoverPct))
    .slice(0, 10)
    .map((x, i) => ({ rank: i + 1, ...x }));

  const calmTop10 = [...scored]
    .sort((a, b) => (a.quantScore - b.quantScore) || (b.marketCapYi - a.marketCapYi))
    .slice(0, 10)
    .map((x, i) => ({ rank: i + 1, ...x }));

  const payload = {
    isLive,
    fetchedAt: bj.tsStr,
    fetchedAtMs: Date.now(),
    universeSize: sourceRows.length,
    methodologyZh: '基于全市场 36 只跨市值高关注核心样本的实时换手率、日内振幅、成交密度与市值结构模型估算（非交易所内部席位披露）',
    hotTop10,
    calmTop10
  };

  if (isLive && env?.MARKET_KV) {
    try {
      await env.MARKET_KV.put(cacheKey, JSON.stringify(payload), { expirationTtl: 3600 });
    } catch (_) {}
  }
  return payload;
}

export async function handleQuantDefenseRequest(request, env, url) {
  if (!url.pathname.startsWith('/api/quant-defense')) return null;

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

  try {
    // POST /api/quant-defense/diagnose (supports 6-digit code OR Chinese stock name!)
    if (url.pathname === '/api/quant-defense/diagnose' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      let quote = null;
      if (body.ticker && !body.manualOnly) {
        quote = await fetchStockQuoteForScanner(body.ticker);
        if (!quote) {
          const hits = await searchAshareStocks(body.ticker);
          if (hits.length) quote = await fetchStockQuoteForScanner(hits[0].ticker);
        }
      }
      const mergedInput = quote
        ? {
            ticker: quote.ticker,
            name: quote.name,
            marketCapYi: quote.marketCapYi || body.marketCapYi,
            turnoverPct: quote.turnoverPct || body.turnoverPct,
            ampPct: quote.amp || body.ampPct,
            dayPct: quote.pct,
            flags: body.flags || []
          }
        : body;
      const diagnosis = diagnoseStockQuantExposure(mergedInput);
      return jsonResponse({ ok: true, liveQuote: quote, diagnosis });
    }

    // GET /api/quant-defense/search?q=...
    if (url.pathname === '/api/quant-defense/search' && request.method === 'GET') {
      const q = url.searchParams.get('q') || '';
      const items = await searchAshareStocks(q);
      return jsonResponse({ ok: true, items }, 200, 60);
    }

    // GET /api/quant-defense/top10
    if (url.pathname === '/api/quant-defense/top10' && request.method === 'GET') {
      const force = url.searchParams.get('force') === '1';
      const rankings = await buildQuantTop10Rankings(env, force);
      return jsonResponse({ ok: true, ...rankings }, 200, 30);
    }

    // POST /api/quant-defense/batch-scan (scan user holdings / watchlist)
    if (url.pathname === '/api/quant-defense/batch-scan' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const rawTickers = Array.isArray(body.tickers) ? body.tickers.slice(0, 20) : [];
      const quotes = await fetchBatchStockQuotes(rawTickers);
      const quoteMap = new Map(quotes.map((q) => [q.ticker, q]));
      const items = [];
      for (const raw of rawTickers) {
        const qt = normalizeQtCode(raw);
        if (!qt) continue;
        const q = quoteMap.get(qt.toUpperCase());
        if (q) {
          const diag = diagnoseStockQuantExposure({
            ticker: q.ticker,
            name: q.name,
            marketCapYi: q.marketCapYi,
            turnoverPct: q.turnoverPct,
            ampPct: q.amp,
            dayPct: q.pct,
            flags: []
          });
          const rmMap = { extreme: { zh: '极高暴露', color: '#C0392B' }, high: { zh: '高暴露区', color: '#D66618' }, medium: { zh: '中度博弈', color: '#B4822A' }, low: { zh: '低干扰区', color: '#1E7E53' } };
          const rm = rmMap[diag.riskLevel] || rmMap.medium;
          items.push({ ...q, code6: q.ticker.slice(2), quantScore: diag.exposureScore, riskLevel: diag.riskLevel, levelZh: rm.zh, color: rm.color, adviceZh: diag.verdictZh });
        }
      }
      return jsonResponse({ ok: true, count: items.length, fetchedAt: getBeijingNow().tsStr, items });
    }

    // POST /api/quant-defense/grid-sim
    if (url.pathname === '/api/quant-defense/grid-sim' && request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const simulation = simulateGridDefense(body);
      return jsonResponse({ ok: true, simulation });
    }

    // GET /api/quant-defense
    if (url.pathname === '/api/quant-defense' && request.method === 'GET') {
      const staticData = await loadStaticJson(env, url, '/data/quant-defense.json');
      if (!staticData) return jsonResponse({ ok: false, error: 'quant-defense.json unavailable' }, 503);

      const force = url.searchParams.get('force') === '1';
      const skipLive = url.searchParams.get('live') === '0';
      let liveSnapshot = null;

      if (!skipLive && env?.MARKET_KV && !force) {
        try {
          const cached = await env.MARKET_KV.get('latest_quant_defense_live_v1', { type: 'json' });
          const bj = getBeijingNow();
          const isSession = bj.isTradingDay && bj.hour >= 9 && bj.hour <= 15;
          const ttlMs = isSession ? 60 * 1000 : 5 * 60 * 1000;
          if (cached?.fetchedAtMs && (Date.now() - cached.fetchedAtMs) < ttlMs) {
            liveSnapshot = cached;
          }
        } catch (_) {}
      }

      if (!skipLive && !liveSnapshot) {
        liveSnapshot = await fetchLiveQuantIndices();
        if (liveSnapshot && env?.MARKET_KV) {
          try {
            await env.MARKET_KV.put('latest_quant_defense_live_v1', JSON.stringify(liveSnapshot), { expirationTtl: 86400 });
          } catch (_) {}
        }
      }

      const activeLive = liveSnapshot || staticData.fallbackLiveSnapshot;
      const temperature = computeQuantTemperature(activeLive);

      return jsonResponse({
        ok: true,
        ...staticData,
        live: activeLive,
        temperature
      }, 200, 30);
    }

    return jsonResponse({ ok: false, error: 'Not Found' }, 404);
  } catch (err) {
    return jsonResponse({ ok: false, error: err?.message || 'Internal Error' }, 500);
  }
}
