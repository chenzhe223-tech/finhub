/* ==========================================================================
   FinHub A-Share Quant Ecosystem & Retail Defense Compass
   Tabs: Panorama & Rules | Live Crowding Gauge | Stock Scanner | Defense Sandbox
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_GRID_KEY = 'finhub_quant_grid_v1';

  const FLAG_META = [
    { id: 'same_sec_surge',   zh: '板块同秒直线脉冲', en: 'Same-Sec Sector Spike' },
    { id: 'tail_spike',       zh: '尾盘3分钟急拉/急砸', en: '14:55-15:00 Closing Spike' },
    { id: 'fake_wall',        zh: '五档巨单毫秒撤单', en: 'Flash Spoofing Walls' },
    { id: 'continuous_board', zh: '纯情绪连板接力',   en: 'Pure Story Limit-Up' },
    { id: 'no_fundamental',   zh: '缺乏业绩/股息锚',  en: 'Weak Fundamental Anchor' }
  ];

  const SCANNER_PRESETS = [
    { id: 'mega_div',  zh: '大盘蓝筹样本 (600519)', ticker: '600519', name: '贵州茅台 (样本)', marketCapYi: 19200, turnoverPct: 0.35, ampPct: 1.4, dayPct: 0.5, flags: [] },
    { id: 'mid_grow',  zh: '中盘成长样本 (300750)', ticker: '300750', name: '宁德时代 (样本)', marketCapYi: 11200, turnoverPct: 0.9, ampPct: 2.8, dayPct: 1.6, flags: [] },
    { id: 'small_hot', zh: '小盘热点博弈样本',      ticker: 'SAMPLE-S', name: '中小盘活跃题材股', marketCapYi: 78, turnoverPct: 12.6, ampPct: 7.4, dayPct: 4.8, flags: ['same_sec_surge', 'tail_spike'] },
    { id: 'micro_lmt', zh: '微盘连板高危样本',      ticker: 'SAMPLE-M', name: '微盘纯情绪连板股', marketCapYi: 29, turnoverPct: 21.5, ampPct: 14.2, dayPct: 9.98, flags: ['continuous_board', 'no_fundamental', 'fake_wall'] }
  ];

  const GRID_PRESETS = [
    { id: 'csi300',   zh: '沪深300 ETF 稳健网格',   en: 'CSI 300 ETF Steady',    totalPortfolio: 200000, capital: 50000, basePrice: 4.00, upperPrice: 4.60, lowerPrice: 3.40, gridCount: 10, stopLossPct: 5, commissionBps: 1.0, isEtf: true },
    { id: 'dividend', zh: '红利低波 ETF 防御网格',  en: 'Dividend Low-Vol ETF',  totalPortfolio: 200000, capital: 60000, basePrice: 1.10, upperPrice: 1.24, lowerPrice: 0.96, gridCount: 8,  stopLossPct: 5, commissionBps: 1.0, isEtf: true },
    { id: 'tech_vol', zh: '恒科/科创 高波宽幅网格', en: 'Tech High-Vol Wide',    totalPortfolio: 300000, capital: 60000, basePrice: 0.80, upperPrice: 1.04, lowerPrice: 0.56, gridCount: 12, stopLossPct: 6, commissionBps: 1.0, isEtf: true }
  ];

  const state = {
    loaded: false,
    loading: false,
    refreshingLive: false,
    scanningStock: false,
    data: null,
    activeTab: 'panorama', // panorama | live_gauge | scanner | sandbox

    scanner: {
      tickerInput: '600519',
      name: '贵州茅台 (样本)',
      marketCapYi: 19200,
      turnoverPct: 0.35,
      ampPct: 1.4,
      dayPct: 0.5,
      flags: [],
      liveQuoteNote: '',
      result: null
    },

    grid: loadSavedGrid(),
    gridSim: null
  };

  function loadSavedGrid() {
    const def = { ...GRID_PRESETS[0] };
    try {
      const raw = localStorage.getItem(STORAGE_GRID_KEY);
      if (!raw) return def;
      return { ...def, ...JSON.parse(raw) };
    } catch (_) {
      return def;
    }
  }

  function saveGrid() {
    try { localStorage.setItem(STORAGE_GRID_KEY, JSON.stringify(state.grid)); } catch (_) {}
  }

  function isZh() {
    try {
      return (window.__finhubBridge?.getLang?.() || 'zh') === 'zh';
    } catch (_) {
      return true;
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function r1(n) { return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0; }
  function r2(n) { return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0; }
  function r3(n) { return Number.isFinite(n) ? Math.round(n * 1000) / 1000 : 0; }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function toast(msg) {
    if (window.__finhubBridge?.showToast) window.__finhubBridge.showToast(msg);
  }

  // ==================== CLIENT-SIDE MIRROR ENGINES (ZERO LATENCY) ====================
  function computeLocalTemperature(liveSnapshot) {
    const idx = liveSnapshot?.indices || {};
    const sh = idx.sh || { pct: 0, amp: 1.0, amountYi: 6000 };
    const sz = idx.sz || { pct: 0, amp: 1.4, amountYi: 8000 };
    const csi300 = idx.csi300 || { pct: 0, amp: 1.0, amountYi: 3500 };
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

    const spreadScore = clamp(25 + Math.abs(smallLargeSpread) * 18 + (smallLargeSpread < -1.5 ? 16 : 0), 10, 95);
    const volScore = clamp(20 + (gz2000.amp || 1.5) * 16 + Math.max(0, smallAmpPremium) * 14, 15, 96);
    const turnoverScore = totalTurnoverYi >= 12000
      ? clamp(45 + ((totalTurnoverYi - 12000) / 10000) * 42, 45, 92)
      : clamp(58 + ((12000 - totalTurnoverYi) / 6000) * 28, 45, 88);
    const shareScore = clamp((smallCapTurnoverShare - 25) * 2.2 + 25, 20, 95);

    const temperature = Math.round(clamp(spreadScore * 0.30 + volScore * 0.30 + turnoverScore * 0.20 + shareScore * 0.20, 12, 98));
    let regime = 'balanced', regimeZh = '常态量化博弈区', regimeEn = 'Balanced Quant Regime';
    let postureZh = '中小盘与大盘分化可控，坚持分批低吸、不追日内脉冲即可。';
    let postureEn = 'Small/large divergence is moderate. Stick to staged pullbacks and avoid chasing intraday spikes.';
    if (temperature >= 76) {
      regime = 'extreme_stampede'; regimeZh = '高拥挤 / 踩踏预警区'; regimeEn = 'High Crowding / Stampede Alert';
      postureZh = '小微盘波动与成交拥挤度处于高位，量化高频反手兑现概率大增，建议严控微盘仓位、向大盘红利/宽基ETF防御。';
      postureEn = 'Small-cap crowding and volatility are elevated. Tighten stops and tilt toward broad/dividend ETFs.';
    } else if (temperature >= 58) {
      regime = 'elevated'; regimeZh = '博弈升温 · 警惕脉冲'; regimeEn = 'Elevated Churn · Watch Spikes';
      postureZh = '量化成交活跃度偏高，板块同秒脉冲与尾盘异动增多；建议放弃追涨，改用条件单回落低吸或 ETF 区间网格。';
      postureEn = 'Quant churning is elevated with frequent intraday spikes. Use conditional dip orders or bounded ETF grids.';
    } else if (temperature <= 38) {
      regime = 'low_crowding'; regimeZh = '低拥挤 · 温和修复区'; regimeEn = 'Low Crowding · Calm Zone';
      postureZh = '市场微观波动收敛，适合按基本面与估值左侧分批布局宽基或高股息核心资产。';
      postureEn = 'Microstructure volatility is subdued—favorable for calm, fundamental staged allocation.';
    }

    return {
      temperature, regime, regimeZh, regimeEn, postureZh, postureEn,
      metrics: { totalTurnoverYi, estQuantVolumeYi, smallLargeSpread, smallDivSpread, smallAmpPremium, smallCapTurnoverShare },
      breakdown: [
        { id: 'spread', labelZh: '大小盘剪刀差', labelEn: 'Small/Large Spread', value: `${smallLargeSpread >= 0 ? '+' : ''}${smallLargeSpread}%`, score: Math.round(spreadScore) },
        { id: 'vol', labelZh: '微盘振幅溢价', labelEn: 'Micro-Cap Amp Premium', value: `${smallAmpPremium >= 0 ? '+' : ''}${smallAmpPremium}%`, score: Math.round(volScore) },
        { id: 'turnover', labelZh: '两市成交 / 估算量化额', labelEn: 'Total / Est. Quant Vol', value: `${Math.round(totalTurnoverYi)}亿 / ~${Math.round(estQuantVolumeYi)}亿`, score: Math.round(turnoverScore) },
        { id: 'share', labelZh: '中小盘成交拥挤比', labelEn: 'Small-Cap Vol Share', value: `${smallCapTurnoverShare}%`, score: Math.round(shareScore) }
      ]
    };
  }

  function runLocalStockDiagnose() {
    const s = state.scanner;
    const marketCapYi = Number(s.marketCapYi) > 0 ? Number(s.marketCapYi) : 120;
    const turnoverPct = Number(s.turnoverPct) >= 0 ? Number(s.turnoverPct) : 3.5;
    const ampPct = Number(s.ampPct) >= 0 ? Number(s.ampPct) : 3.2;
    const dayPct = Number.isFinite(Number(s.dayPct)) ? Number(s.dayPct) : 0;
    const flags = s.flags || [];

    const wMap = {
      same_sec_surge:   { w: 14, zh: '无重大公告却出现板块同秒直线脉冲（高度疑似因子共振）', en: 'Newsless same-second sector spike (factor resonance)' },
      tail_spike:       { w: 12, zh: '尾盘 14:55–15:00 急拉或急砸（疑似收盘对齐/T0 平仓）', en: '14:55–15:00 sudden spike/dump (closing unwind)' },
      fake_wall:        { w: 11, zh: '买卖五档频繁出现巨单毫秒级撤单（幌骗探盘特征）', en: 'Flash big-lot walls vanishing before fill (spoofing)' },
      continuous_board: { w: 16, zh: '处于纯情绪连板接力阶段（量化打板次日核按钮高危区）', en: 'Pure story limit-up relay (next-day dump risk)' },
      no_fundamental:   { w: 10, zh: '缺乏业绩/高股息支撑，主要依赖短期题材与资金博弈', en: 'Weak earnings/dividend anchor; flow-driven' }
    };

    let capScore = 14, capBandZh = '超大盘核心资产（>1000亿）', capBandEn = 'Mega-Cap Core (>¥100B)';
    if (marketCapYi < 50) { capScore = 36; capBandZh = '微盘高危区（<50亿）'; capBandEn = 'Micro-Cap High-Risk (<¥5B)'; }
    else if (marketCapYi < 150) { capScore = 30; capBandZh = '小盘量化主战场（50–150亿）'; capBandEn = 'Small-Cap Quant Turf (¥5B–15B)'; }
    else if (marketCapYi < 500) { capScore = 22; capBandZh = '中盘博弈区（150–500亿）'; capBandEn = 'Mid-Cap Zone (¥15B–50B)'; }
    else if (marketCapYi < 1000) { capScore = 16; capBandZh = '大盘机构主导区（500–1000亿）'; capBandEn = 'Large-Cap Institutional (¥50B–100B)'; }

    let turnScore = 6;
    if (turnoverPct >= 15) turnScore = 26;
    else if (turnoverPct >= 8) turnScore = 20;
    else if (turnoverPct >= 4) turnScore = 13;
    else if (turnoverPct >= 2) turnScore = 9;

    let ampScore = 5;
    if (ampPct >= 9 || Math.abs(dayPct) >= 8.5) ampScore = 22;
    else if (ampPct >= 5.5 || Math.abs(dayPct) >= 5) ampScore = 16;
    else if (ampPct >= 3) ampScore = 10;

    const flagScore = clamp(flags.reduce((acc, f) => acc + (wMap[f]?.w || 0), 0), 0, 32);
    const exposureScore = Math.round(clamp(capScore + turnScore + ampScore + flagScore, 10, 99));

    let riskLevel = 'low', verdictZh = '低量化暴露 · 适合中长线纪律持有', verdictEn = 'Low Quant Exposure · Suitable for Patient Holding';
    if (exposureScore >= 75) { riskLevel = 'extreme'; verdictZh = '极高量化收割暴露 · 严禁追高接力'; verdictEn = 'Extreme Quant-Trap Exposure · Do Not Chase'; }
    else if (exposureScore >= 55) { riskLevel = 'high'; verdictZh = '高量化博弈暴露 · 谨防日内脉冲与次日反杀'; verdictEn = 'High Quant Churn · Beware Intraday Reversals'; }
    else if (exposureScore >= 36) { riskLevel = 'medium'; verdictZh = '中等量化参与 · 需拉长周期并用条件单保护'; verdictEn = 'Moderate Quant Presence · Use Longer Horizon'; }

    const pitfallAlerts = [];
    if (marketCapYi < 150) pitfallAlerts.push({ zh: `市值约 ${r1(marketCapYi)} 亿元，处于中小微盘量化高频覆盖区，警惕风格切换踩踏。`, en: `Cap ~¥${r1(marketCapYi)}00M lies in heavy small/micro-cap quant territory.` });
    if (turnoverPct >= 8) pitfallAlerts.push({ zh: `换手率 ${r2(turnoverPct)}%，高频回转筹码交换剧烈，盘中追高胜率偏低。`, en: `Turnover ${r2(turnoverPct)}% indicates heavy algo churning.` });
    if (ampPct >= 5.5 || Math.abs(dayPct) >= 5) pitfallAlerts.push({ zh: `日内振幅 ${r2(ampPct)}%（涨跌 ${dayPct >= 0 ? '+' : ''}${r2(dayPct)}%），均值回归模型反手压力显著。`, en: `Amplitude ${r2(ampPct)}% elevates mean-reversion pullback risk.` });
    flags.forEach((f) => { if (wMap[f]) pitfallAlerts.push({ zh: wMap[f].zh, en: wMap[f].en }); });
    if (!pitfallAlerts.length) pitfallAlerts.push({ zh: '当前市值、换手与日内波动相对温和，量化微观收割特征不显著。', en: 'Current cap, turnover, and volatility look calm with low quant distortion.' });

    const counterActions = exposureScore >= 55
      ? [
          { zh: '绝不在盘中直线拉升时市价追单；已有盈利立即挂移动回落止盈（回撤 3%–5% 自动止盈）。', en: 'Never chase spikes; protect gains with a 3%–5% trailing take-profit order.' },
          { zh: '单只高暴露小盘股仓位控制在总资产 10% 以内，防范风格突变带来的流动性冲击。', en: 'Limit single high-exposure small-cap weight to ≤10% of portfolio.' },
          { zh: '改用“收盘前 10 分钟 + 日线结构”做交易决策，彻底屏蔽盘中分时毛刺。', en: 'Make decisions near market close on daily structure, ignoring 1-min noise.' }
        ]
      : [
          { zh: '锚定季度业绩、自由现金流与股息率，忽略 1–3 天的盘口正常噪音。', en: 'Anchor on quarterly earnings, cash flow, and yield; ignore short-term noise.' },
          { zh: '通过券商智能条件单分批低吸，拒绝情绪化一次性重仓。', en: 'Scale in gradually via conditional dip orders instead of lump sums.' },
          { zh: '可将部分仓位映射至对应宽基/红利 ETF，叠加防御网格平滑波动。', en: 'Pair with broad/dividend ETFs and a bounded grid to smooth volatility.' }
        ];

    state.scanner.result = {
      ticker: s.tickerInput || 'CUSTOM',
      name: s.name || s.tickerInput || '自定义标的',
      metrics: { marketCapYi: r1(marketCapYi), turnoverPct: r2(turnoverPct), ampPct: r2(ampPct), dayPct: r2(dayPct), capBandZh, capBandEn },
      exposureScore, riskLevel, verdictZh, verdictEn,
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

  function runLocalGridSim() {
    const g = state.grid;
    const totalPortfolio = clamp(Number(g.totalPortfolio) || 200000, 10000, 100000000);
    const capital = clamp(Number(g.capital) || 50000, 5000, totalPortfolio);
    const basePrice = clamp(Number(g.basePrice) || 1.0, 0.1, 10000);
    const upperPrice = Math.max(Number(g.upperPrice) || r3(basePrice * 1.18), r3(basePrice * 1.03));
    const lowerPrice = Math.min(Number(g.lowerPrice) || r3(basePrice * 0.82), r3(basePrice * 0.97));
    const gridCount = Math.round(clamp(Number(g.gridCount) || 10, 4, 30));
    const stopLossPct = clamp(Number(g.stopLossPct) || 5, 1, 20);
    const commissionBps = clamp(Number(g.commissionBps) || 1.0, 0.5, 10);
    const isEtf = g.isEtf !== false;

    const spanPct = ((upperPrice - lowerPrice) / basePrice) * 100;
    const gridStepPrice = (upperPrice - lowerPrice) / gridCount;
    const gridStepPct = (gridStepPrice / basePrice) * 100;
    const roundTripFeePct = (commissionBps * 2) / 100 + (isEtf ? 0 : 0.05);
    const netProfitPerGridPct = r2(gridStepPct - roundTripFeePct);
    const perGridCapital = Math.floor(capital / gridCount);
    const allocationRatioPct = r1((capital / totalPortfolio) * 100);
    const hardStopPrice = r3(lowerPrice * (1 - stopLossPct / 100));

    const levels = [];
    let cumShares = 0, cumCost = 0;
    for (let i = 0; i <= gridCount; i++) {
      const price = r3(upperPrice - gridStepPrice * i);
      const isBuyZone = price <= basePrice + 1e-9;
      const estShares = isBuyZone ? Math.max(100, Math.floor(perGridCapital / price / 100) * 100) : 0;
      const estCost = r1(estShares * price);
      if (isBuyZone) { cumShares += estShares; cumCost += estCost; }
      levels.push({ index: i, price, zone: isBuyZone ? 'buy' : 'sell', estShares, estCost, avgCost: cumShares > 0 ? r3(cumCost / cumShares) : null });
    }

    const avgEntryAtLower = cumShares > 0 ? cumCost / cumShares : basePrice;
    const maxDrawdownAtLowerPct = avgEntryAtLower > 0 ? r1(((lowerPrice - avgEntryAtLower) / avgEntryAtLower) * 100) : 0;
    const maxLossAtHardStopYuan = Math.round(Math.max(0, cumCost - cumShares * hardStopPrice));
    const maxLossOfPortfolioPct = r2((maxLossAtHardStopYuan / totalPortfolio) * 100);

    const warnings = [];
    if (allocationRatioPct > 30) warnings.push({ level: 'warn', zh: `网格资金占总资产 ${allocationRatioPct}%（高于建议上限 30%），单边熊市易拖累整体流动性，建议缩减仓位。`, en: `Grid allocation ${allocationRatioPct}% exceeds recommended 30% cap.` });
    if (gridStepPct < 2.0) warnings.push({ level: 'warn', zh: `单格间距仅 ${r2(gridStepPct)}%，过密网格易被量化日内毛刺反复触发，建议宽基 ETF 设在 2.5%–5%。`, en: `Grid step ${r2(gridStepPct)}% is tight and exposed to intraday quant whipsaws; prefer 2.5%–5%.` });
    if (!isEtf) warnings.push({ level: 'warn', zh: '个股网格需承担 0.05% 卖方印花税与单股暴雷风险，强烈建议改用宽基/红利 ETF。', en: 'Single-stock grids pay 0.05% stamp duty and carry single-name risk; prefer ETFs.' });
    if (netProfitPerGridPct <= 0.5) warnings.push({ level: 'danger', zh: `扣费后单格净利仅 ${netProfitPerGridPct}%，性价比偏低，请拉大网格间距。`, en: `Net profit per grid (${netProfitPerGridPct}%) is too thin after fees.` });
    if (!warnings.length) warnings.push({ level: 'ok', zh: `参数健康：网格占比 ${allocationRatioPct}%、单格净利 ${netProfitPerGridPct}%，并在 ${hardStopPrice} 设有硬止损兜底。`, en: `Healthy setup: ${allocationRatioPct}% allocation, ${netProfitPerGridPct}% net/grid, hard stop at ${hardStopPrice}.` });

    let safetyGrade = 'A';
    if (warnings.some((w) => w.level === 'danger') || allocationRatioPct > 50) safetyGrade = 'C';
    else if (warnings.some((w) => w.level === 'warn')) safetyGrade = 'B';

    state.gridSim = {
      params: { totalPortfolio, capital, basePrice: r3(basePrice), upperPrice: r3(upperPrice), lowerPrice: r3(lowerPrice), gridCount, stopLossPct, commissionBps, isEtf },
      summary: { spanPct: r1(spanPct), gridStepPrice: r3(gridStepPrice), gridStepPct: r2(gridStepPct), roundTripFeePct: r3(roundTripFeePct), netProfitPerGridPct, perGridCapital, allocationRatioPct, hardStopPrice, avgEntryAtLower: r3(avgEntryAtLower), maxDrawdownAtLowerPct, maxLossAtHardStopYuan, maxLossOfPortfolioPct, safetyGrade },
      warnings,
      levels
    };
  }

  // ==================== DATA LOADING ====================
  async function ensureLoaded(forceLive = false) {
    if (state.loading) return false;
    if (state.loaded && !forceLive) return true;
    state.loading = true;
    if (forceLive) { state.refreshingLive = true; render(); }
    try {
      const apiUrl = forceLive ? '/api/quant-defense?force=1' : '/api/quant-defense';
      let payload = null;
      try {
        const res = await fetch(apiUrl);
        if (res.ok) payload = await res.json();
      } catch (_) {}

      if (!payload || !payload.scaleTimeline) {
        const fallbackRes = await fetch('/data/quant-defense.json');
        if (fallbackRes.ok) {
          const base = await fallbackRes.json();
          const live = base.fallbackLiveSnapshot;
          payload = { ...base, live, temperature: computeLocalTemperature(live) };
        }
      }

      if (payload) {
        if (!payload.live) payload.live = payload.fallbackLiveSnapshot;
        if (!payload.temperature) payload.temperature = computeLocalTemperature(payload.live);
        state.data = payload;
        state.loaded = true;
        if (!state.scanner.result) runLocalStockDiagnose();
        if (!state.gridSim) runLocalGridSim();
        return true;
      }
    } catch (e) {
      console.error('QuantDefense load error:', e);
    } finally {
      state.loading = false;
      state.refreshingLive = false;
      render();
    }
    return false;
  }

  // ==================== SVG VISUALIZATIONS ====================
  function renderScaleChartSvg(timeline, zh) {
    const W = 720, H = 230, padL = 48, padR = 46, padT = 24, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxAum = 2600; // 亿元
    const maxCnt = 85;
    const stepX = plotW / Math.max(1, timeline.length);

    let bars = '';
    let linePts = [];
    let xLabels = '';
    timeline.forEach((d, i) => {
      const cx = padL + stepX * i + stepX * 0.5;
      const bw = Math.min(34, stepX * 0.42);
      const privH = (d.privateStockQuantBn / maxAum) * plotH;
      const pubH = (d.publicQuantBn / maxAum) * plotH;
      const yPriv = padT + plotH - privH;
      const yPub = yPriv - pubH;

      bars += `
        <rect x="${(cx - bw / 2).toFixed(1)}" y="${yPriv.toFixed(1)}" width="${bw.toFixed(1)}" height="${privH.toFixed(1)}" rx="2" fill="#23211E" opacity="0.88">
          <title>${esc(d.year)} ${zh ? '股票量化私募' : 'Private Quant'}: ${d.privateStockQuantBn}0亿</title>
        </rect>
        <rect x="${(cx - bw / 2).toFixed(1)}" y="${Math.max(padT, yPub).toFixed(1)}" width="${bw.toFixed(1)}" height="${Math.max(0, pubH).toFixed(1)}" rx="2" fill="#B4822A" opacity="0.88">
          <title>${esc(d.year)} ${zh ? '公募量化' : 'Public Quant'}: ${d.publicQuantBn}0亿</title>
        </rect>
        <text x="${cx.toFixed(1)}" y="${Math.max(14, yPub - 5).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="currentColor">${((d.privateStockQuantBn + d.publicQuantBn) / 1000).toFixed(2)}T</text>
      `;

      const ly = padT + plotH - (d.hundredBnCount / maxCnt) * plotH;
      linePts.push(`${cx.toFixed(1)},${ly.toFixed(1)}`);
      xLabels += `<text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="10.5" font-weight="600" fill="var(--ink-secondary,#6B655D)">${esc(d.year)}</text>`;
    });

    const dots = timeline.map((d, i) => {
      const cx = padL + stepX * i + stepX * 0.5;
      const ly = padT + plotH - (d.hundredBnCount / maxCnt) * plotH;
      return `<circle cx="${cx.toFixed(1)}" cy="${ly.toFixed(1)}" r="4" fill="#C0392B" stroke="#FCFBF8" stroke-width="1.5"><title>${esc(d.year)} ${zh ? '百亿量化私募' : '¥10B+ Quant Funds'}: ${d.hundredBnCount}</title></circle>`;
    }).join('');

    const gridY = [0, 0.25, 0.5, 0.75, 1].map((f) => {
      const y = padT + plotH * (1 - f);
      const val = Math.round(maxAum * f / 100) / 10;
      return `<line x1="${padL}" y1="${y.toFixed(1)}" x2="${W - padR}" y2="${y.toFixed(1)}" stroke="var(--border-hairline,rgba(0,0,0,0.09))" stroke-dasharray="3,3" />
              <text x="${padL - 6}" y="${(y + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="var(--ink-secondary,#6B655D)">${val.toFixed(1)}T</text>`;
    }).join('');

    return `
      <svg class="fhqd-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="China Quant AUM Growth">
        ${gridY}
        ${bars}
        <polyline fill="none" stroke="#C0392B" stroke-width="2.2" points="${linePts.join(' ')}" />
        ${dots}
        ${xLabels}
        <g font-size="10" fill="var(--ink-secondary,#5C5750)">
          <rect x="${padL}" y="5" width="9" height="9" rx="1.5" fill="#23211E" />
          <text x="${padL + 13}" y="13">${zh ? '量化私募规模(万亿)' : 'Private Quant (¥T)'}</text>
          <rect x="${padL + 135}" y="5" width="9" height="9" rx="1.5" fill="#B4822A" />
          <text x="${padL + 148}" y="13">${zh ? '公募量化(万亿)' : 'Public Quant (¥T)'}</text>
          <circle cx="${padL + 250}" cy="9.5" r="3.5" fill="#C0392B" />
          <text x="${padL + 258}" y="13">${zh ? '百亿量化私募家数 (右轴)' : '¥10B+ Quant Count'}</text>
        </g>
      </svg>`;
  }

  function renderTempGaugeSvg(tempObj, zh) {
    const score = clamp(tempObj?.temperature || 50, 0, 100);
    const angleDeg = -180 + (score / 100) * 180;
    const rad = (angleDeg * Math.PI) / 180;
    const cx = 120, cy = 112, r = 82;
    const nx = cx + Math.cos(rad) * (r - 12);
    const ny = cy + Math.sin(rad) * (r - 12);
    const toneColor = score >= 76 ? '#C0392B' : (score >= 58 ? '#D66618' : (score <= 38 ? '#1E7E53' : '#B4822A'));

    return `
      <svg width="240" height="138" viewBox="0 0 240 138" role="img" aria-label="Quant Crowding Gauge">
        <path d="M 38 112 A 82 82 0 0 1 82 40" fill="none" stroke="#1E7E53" stroke-width="14" stroke-linecap="round" opacity="0.82"/>
        <path d="M 88 37 A 82 82 0 0 1 152 37" fill="none" stroke="#B4822A" stroke-width="14" opacity="0.85"/>
        <path d="M 158 40 A 82 82 0 0 1 188 68" fill="none" stroke="#D66618" stroke-width="14" opacity="0.88"/>
        <path d="M 192 74 A 82 82 0 0 1 202 112" fill="none" stroke="#C0392B" stroke-width="14" stroke-linecap="round" opacity="0.92"/>
        <line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="${toneColor}" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="${cx}" cy="${cy}" r="6" fill="${toneColor}" />
        <text x="${cx}" y="${cy - 22}" text-anchor="middle" font-size="30" font-weight="800" fill="${toneColor}" font-family="Georgia,serif">${score}</text>
        <text x="${cx}" y="132" text-anchor="middle" font-size="11" font-weight="700" fill="var(--ink-secondary,#5C5750)">${zh ? '量化拥挤度温度 (0–100)' : 'Quant Crowding Temp (0–100)'}</text>
      </svg>`;
  }

  // ==================== TAB RENDERERS ====================
  function renderPanoramaTab(d, zh) {
    const kpis = (d.kpiHighlights || []).map((k) => `
      <div class="fhqd-kpi tone-${esc(k.tone || 'ink')}">
        <div class="fhqd-kpi-label">${esc(zh ? k.labelZh : k.labelEn)}</div>
        <div class="fhqd-kpi-val">${esc(zh ? k.value : k.valueEn)}</div>
        <div class="fhqd-kpi-sub">${esc(zh ? k.subZh : k.subEn)}</div>
      </div>`).join('');

    const globalBars = (d.globalComparison || []).map((g) => `
      <div class="fhqd-bar-row">
        <div class="fhqd-bar-meta">
          <strong>${esc(zh ? g.marketZh : g.marketEn)}</strong>
          <span>${zh ? '程序化' : 'Algo'} <strong>${g.quantSharePct}%</strong> · ${zh ? '高频' : 'HFT'} ${g.hftSharePct}% · ${zh ? '散户' : 'Retail'} ${g.retailSharePct}%</span>
        </div>
        <div class="fhqd-bar-track">
          <div class="fhqd-bar-fill ${g.quantSharePct >= 40 && g.marketZh.includes('A股') ? 'danger' : (g.marketZh.includes('A股') ? 'gold' : '')}" style="width:${g.quantSharePct}%"></div>
        </div>
        <div class="fhqd-panel-sub">${esc(zh ? g.noteZh : g.noteEn)}</div>
      </div>`).join('');

    const lhbRows = (d.lhbStructure || []).map((r) => `
      <tr>
        <td><strong>${esc(zh ? r.categoryZh : r.categoryEn)}</strong><div class="fhqd-panel-sub">${esc(zh ? r.repZh : r.repEn)}</div></td>
        <td>${r.share2023}%</td>
        <td>${r.share2025}%</td>
        <td><strong>${r.share2026}%</strong></td>
        <td>${esc(zh ? r.trendZh : r.trendEn)}</td>
      </tr>`).join('');

    const strategiesHtml = (d.strategies || []).map((s) => `
      <div class="fhqd-card">
        <div class="fhqd-card-head">
          <div>
            <h4 class="fhqd-card-title">${esc(zh ? s.nameZh : s.nameEn)}</h4>
            <div class="fhqd-panel-sub">${esc(zh ? s.shareLabelZh : s.shareLabelEn)} · ${esc(zh ? s.holdingHorizonZh : s.holdingHorizonEn)}</div>
          </div>
          <span class="fhqd-badge ${s.retailImpactScore >= 85 ? 'extreme' : (s.retailImpactScore >= 70 ? 'high' : 'medium')}">${zh ? '散户冲击' : 'Impact'} ${s.retailImpactScore}</span>
        </div>
        <p class="fhqd-card-text"><strong>${zh ? '运作机制：' : 'Mechanism: '}</strong>${esc(zh ? s.mechanismZh : s.mechanismEn)}</p>
        <p class="fhqd-card-text"><strong>${zh ? '散户痛点：' : 'Retail Pain: '}</strong>${esc(zh ? s.retailPainZh : s.retailPainEn)}</p>
        <div class="fhqd-card-action"><strong>${zh ? '应对建议：' : 'Defense: '}</strong>${esc(zh ? s.counterZh : s.counterEn)}</div>
      </div>`).join('');

    const reg = d.regulations || {};
    const tlHtml = (reg.timeline || []).map((t) => `
      <div class="fhqd-tl-item">
        <div class="fhqd-tl-date">${esc(t.date)}</div>
        <div style="font-weight:700;font-size:12.5px;">${esc(zh ? t.titleZh : t.titleEn)}</div>
        <div class="fhqd-card-text">${esc(zh ? t.detailZh : t.detailEn)}</div>
      </div>`).join('');

    const abnHtml = (reg.abnormalBehaviors || []).map((a) => `
      <div class="fhqd-card" style="padding:10px 12px;">
        <div style="font-weight:700;font-size:12.5px;"><span style="color:#B4822A;margin-right:4px;">${esc(a.code)}</span>${esc(zh ? a.nameZh : a.nameEn)}</div>
        <div class="fhqd-card-text">${esc(zh ? a.descZh : a.descEn)}</div>
      </div>`).join('');

    return `
      <div class="fhqd-grid-4">${kpis}</div>

      <div class="fhqd-grid-2">
        <div class="fhqd-panel">
          <div class="fhqd-panel-head">
            <h3 class="fhqd-panel-title">${zh ? '2020–2026Q3 中国量化规模与百亿家数演进' : '2020–2026Q3 China Quant AUM & ¥10B+ Fund Count'}</h3>
            <span class="fhqd-panel-sub">${zh ? '私募 + 公募叠加（万亿元）' : 'Private + Public (¥ Trillion)'}</span>
          </div>
          <div class="fhqd-chart-wrap">${renderScaleChartSvg(d.scaleTimeline || [], zh)}</div>
          <div class="fhqd-panel-sub" style="margin-top:8px;">
            ${zh ? '关键拐点：2024H1 微盘股/DMA 危机引发超 30% 回撤 → 2025 年 7 月细则降频规范后百亿量化首次反超主观多头 → 2026Q3 50 亿+量化累计突破 2.3 万亿。'
                 : 'Inflection: 2024H1 micro-cap/DMA drawdown (-30%+) → July 2025 rules curbed HFT; ¥10B+ quants overtook discretionary funds → 2026Q3 top quants exceeded ¥2.3T.'}
          </div>
        </div>

        <div class="fhqd-panel">
          <div class="fhqd-panel-head">
            <h3 class="fhqd-panel-title">${zh ? '全球股市程序化成交占比对比' : 'Global Programmatic Volume Share'}</h3>
            <span class="fhqd-panel-sub">${zh ? 'A 股中小微盘局部已达 40%+' : 'A-Share small-caps reach 40%+'}</span>
          </div>
          ${globalBars}
        </div>
      </div>

      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <h3 class="fhqd-panel-title">${zh ? 'A 股龙虎榜资金结构演化（2023 → 2026）' : 'Dragon-Tiger List Capital Shift (2023 → 2026)'}</h3>
          <span class="fhqd-panel-sub">${zh ? '2025 龙虎榜总成交 5.56 万亿创新高，机构占比首破 20.57%' : '2025 LHB hit ¥5.56T; Institutions crossed 20.57%'}</span>
        </div>
        <div class="fhqd-table-wrap">
          <table class="fhqd-table">
            <thead>
              <tr>
                <th>${zh ? '资金类别与代表席位' : 'Capital Type & Desks'}</th>
                <th>2023</th><th>2025</th><th>2026E</th>
                <th>${zh ? '结构变化特征' : 'Structural Trend'}</th>
              </tr>
            </thead>
            <tbody>${lhbRows}</tbody>
          </table>
        </div>
      </div>

      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <h3 class="fhqd-panel-title">${zh ? 'A 股五大主流策略与散户痛点对照图谱' : '5 Core Quant Strategies & Retail Countermeasures'}</h3>
          <span class="fhqd-panel-sub">${zh ? '知己知彼：看清对手盘的盈利来源与弱点' : 'Understand counterparty mechanics & edges'}</span>
        </div>
        <div class="fhqd-grid-3">${strategiesHtml}</div>
      </div>

      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <h3 class="fhqd-panel-title">${zh ? '中国程序化交易监管框架与高频红线（2024–2026）' : 'China Programmatic Trading Rules & HFT Redlines'}</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            ${(reg.hftThresholds || []).map((h) => `<span class="fhqd-badge high">${esc(zh ? h.metricZh : h.metricEn)}: ${esc(zh ? h.value : h.valueEn)}</span>`).join('')}
          </div>
        </div>
        <div class="fhqd-timeline">${tlHtml}</div>
        <div style="margin-top:14px;font-size:12px;font-weight:700;margin-bottom:8px;">${zh ? '交易所重点监控四类程序化异常交易行为：' : 'Four Exchange-Monitored Abnormal Behaviors:'}</div>
        <div class="fhqd-grid-4">${abnHtml}</div>
      </div>
    `;
  }

  function renderLiveGaugeTab(d, zh) {
    const live = d.live || d.fallbackLiveSnapshot || {};
    const temp = d.temperature || computeLocalTemperature(live);
    const badgeCls = temp.regime === 'extreme_stampede' ? 'extreme' : (temp.regime === 'elevated' ? 'high' : (temp.regime === 'low_crowding' ? 'low' : 'medium'));

    const breakdownHtml = (temp.breakdown || []).map((b) => {
      const fillCls = b.score >= 75 ? 'danger' : (b.score >= 58 ? 'warn' : (b.score <= 38 ? 'safe' : 'gold'));
      return `
        <div class="fhqd-bar-row">
          <div class="fhqd-bar-meta">
            <span><strong>${esc(zh ? b.labelZh : b.labelEn)}</strong></span>
            <span>${esc(b.value)} · <strong>${b.score}/100</strong></span>
          </div>
          <div class="fhqd-bar-track"><div class="fhqd-bar-fill ${fillCls}" style="width:${b.score}%"></div></div>
        </div>`;
    }).join('');

    const indexKeys = ['sh', 'sz', 'csi300', 'csi500', 'csi1000', 'gz2000', 'dividend'];
    const idxHtml = indexKeys.map((k) => {
      const it = live.indices?.[k];
      if (!it) return '';
      const pctCls = it.pct >= 0 ? 'fhqd-num-pos' : 'fhqd-num-neg';
      return `
        <div class="fhqd-index-tile">
          <div class="fhqd-index-name">${esc(zh ? it.nameZh : it.nameEn)}</div>
          <div class="fhqd-index-price">${Number(it.price).toFixed(2)}</div>
          <div class="${pctCls}" style="font-size:12px;">${it.pct >= 0 ? '+' : ''}${Number(it.pct).toFixed(2)}%</div>
          <div class="fhqd-index-sub">${zh ? '振幅' : 'Amp'} ${Number(it.amp || 0).toFixed(2)}% · ${Math.round(it.amountYi || 0)}${zh ? '亿' : '00M'}</div>
        </div>`;
    }).join('');

    const signalsHtml = (d.microSignals || []).map((m) => `
      <div class="fhqd-card">
        <div class="fhqd-card-head">
          <h4 class="fhqd-card-title">${esc(zh ? m.titleZh : m.titleEn)}</h4>
          <span class="fhqd-badge high">${esc(zh ? m.tagZh : m.tagEn)}</span>
        </div>
        <p class="fhqd-card-text"><strong>${zh ? '盘口特征：' : 'Cue: '}</strong>${esc(zh ? m.symptomZh : m.symptomEn)}</p>
        <div class="fhqd-card-action"><strong>${zh ? '防收割动作：' : 'Defense: '}</strong>${esc(zh ? m.actionZh : m.actionEn)}</div>
      </div>`).join('');

    return `
      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <div>
            <h3 class="fhqd-panel-title">${zh ? 'A 股实时量化拥挤度与大小盘剪刀差温度计' : 'Live A-Share Quant Crowding & Small/Large Spread Gauge'}</h3>
            <span class="fhqd-panel-sub">${esc(zh ? (live.sourceNoteZh || '') : (live.sourceNoteEn || ''))} ${live.fetchedAt ? `· ${esc(live.fetchedAt)}` : ''}</span>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <span class="fhqd-badge ${live.isLive ? 'live' : 'fallback'}">${live.isLive ? (zh ? '● 实时行情' : '● LIVE') : (zh ? '○ 基准快照' : '○ FALLBACK')}</span>
            <button class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.refreshLive()">${state.refreshingLive ? (zh ? '刷新中...' : 'Refreshing...') : (zh ? '↻ 刷新实时数据' : '↻ Refresh Live')}</button>
          </div>
        </div>

        <div class="fhqd-gauge-hero">
          <div class="fhqd-gauge-box">
            ${renderTempGaugeSvg(temp, zh)}
            <span class="fhqd-badge ${badgeCls}" style="margin-top:4px;">${esc(zh ? temp.regimeZh : temp.regimeEn)}</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div class="fhqd-alert ${temp.regime === 'extreme_stampede' ? 'danger' : (temp.regime === 'elevated' ? 'warn' : 'ok')}">
              <strong>${zh ? '当前防御姿态：' : 'Current Defense Posture: '}</strong>${esc(zh ? temp.postureZh : temp.postureEn)}
            </div>
            <div>${breakdownHtml}</div>
          </div>
        </div>

        <div style="margin-top:14px;">
          <div class="fhqd-panel-sub" style="margin-bottom:6px;font-weight:700;">${zh ? '七大核心宽基与风格指数实时切片（大小盘剪刀差来源）' : '7 Core Benchmark & Style Indices Live Strip'}</div>
          <div class="fhqd-index-strip">${idxHtml}</div>
        </div>
      </div>

      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <h3 class="fhqd-panel-title">${zh ? '量化六大经典盘口陷阱识别与防收割清单' : '6 Classic Quant Microstructure Traps & Counter-Actions'}</h3>
          <span class="fhqd-panel-sub">${zh ? '盘中遇到以下信号时，请立刻暂停冲动下单' : 'Pause impulsive entries when spotting these cues'}</span>
        </div>
        <div class="fhqd-grid-3">${signalsHtml}</div>
      </div>
    `;
  }

  function renderScannerTab(zh) {
    const s = state.scanner;
    const res = s.result;
    const riskCls = res?.riskLevel || 'low';

    const presetBtns = SCANNER_PRESETS.map((p) =>
      `<button class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.applyScannerPreset('${p.id}')">${esc(p.zh)}</button>`
    ).join('');

    const flagChips = FLAG_META.map((f) => {
      const on = (s.flags || []).includes(f.id);
      return `<button type="button" class="fhqd-flag-chip ${on ? 'active' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.toggleScannerFlag('${f.id}')">${on ? '✓ ' : '+ '}${esc(zh ? f.zh : f.en)}</button>`;
    }).join('');

    const factorsHtml = (res?.factors || []).map((f) => {
      const pct = Math.round((f.score / Math.max(1, f.max)) * 100);
      const fillCls = pct >= 75 ? 'danger' : (pct >= 55 ? 'warn' : (pct <= 38 ? 'safe' : 'gold'));
      return `
        <div class="fhqd-bar-row">
          <div class="fhqd-bar-meta">
            <span>${esc(zh ? f.labelZh : f.labelEn)}</span>
            <strong>${f.score} / ${f.max}</strong>
          </div>
          <div class="fhqd-bar-track"><div class="fhqd-bar-fill ${fillCls}" style="width:${pct}%"></div></div>
        </div>`;
    }).join('');

    return `
      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <div>
            <h3 class="fhqd-panel-title">${zh ? '个股 / 持仓「量化陷阱暴露度」实时自检器' : 'Stock / Position Quant-Exposure Scanner'}</h3>
            <span class="fhqd-panel-sub">${zh ? '输入 6 位 A 股代码拉取实时市值/换手/振幅，或手动调整参数与盘口特征' : 'Enter a 6-digit A-share code for live metrics or test custom parameters'}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">${presetBtns}</div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">
          <input class="fhqd-input" style="max-width:210px;" type="text" value="${esc(s.tickerInput)}" placeholder="${zh ? '输入A股代码如 600519 / 300750' : 'e.g. 600519 / 300750'}"
            oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateScannerField('tickerInput', this.value, true)"
            onkeydown="if(event.key==='Enter'){ window.FinHubQuantDefense && FinHubQuantDefense.fetchAndScanTicker(); }" />
          <button class="fhqd-btn primary" onclick="window.FinHubQuantDefense && FinHubQuantDefense.fetchAndScanTicker()">
            ${state.scanningStock ? (zh ? '拉取实时行情中...' : 'Fetching...') : (zh ? '🔍 拉取实时数据并自检' : '🔍 Live Scan Ticker')}
          </button>
          ${s.liveQuoteNote ? `<span class="fhqd-panel-sub">${esc(s.liveQuoteNote)}</span>` : ''}
        </div>

        <div class="fhqd-form-grid">
          <div class="fhqd-field">
            <label>${zh ? '总市值（亿元）' : 'Market Cap (¥100M)'}</label>
            <input class="fhqd-input" type="number" step="1" min="1" value="${esc(s.marketCapYi)}" oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateScannerField('marketCapYi', this.value)" />
          </div>
          <div class="fhqd-field">
            <label>${zh ? '当日换手率（%）' : 'Turnover Rate (%)'}</label>
            <input class="fhqd-input" type="number" step="0.1" min="0" value="${esc(s.turnoverPct)}" oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateScannerField('turnoverPct', this.value)" />
          </div>
          <div class="fhqd-field">
            <label>${zh ? '日内振幅（%）' : 'Intraday Amplitude (%)'}</label>
            <input class="fhqd-input" type="number" step="0.1" min="0" value="${esc(s.ampPct)}" oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateScannerField('ampPct', this.value)" />
          </div>
          <div class="fhqd-field">
            <label>${zh ? '当日涨跌幅（%）' : 'Daily Change (%)'}</label>
            <input class="fhqd-input" type="number" step="0.1" value="${esc(s.dayPct)}" oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateScannerField('dayPct', this.value)" />
          </div>
        </div>

        <div style="margin-top:12px;">
          <div style="font-size:11.5px;font-weight:700;color:var(--ink-secondary,#5C5750);">${zh ? '勾选你观察到的盘口/情绪异常特征（即时重算）：' : 'Toggle observed microstructure cues (instant recalc):'}</div>
          <div class="fhqd-flag-list">${flagChips}</div>
        </div>
      </div>

      ${res ? `
      <div class="fhqd-grid-2">
        <div class="fhqd-panel">
          <div class="fhqd-panel-head">
            <div>
              <h3 class="fhqd-panel-title">${esc(res.name)} <span style="font-size:12px;color:var(--ink-secondary,#6B655D);">${esc(res.ticker)}</span></h3>
              <span class="fhqd-panel-sub">${esc(zh ? res.metrics.capBandZh : res.metrics.capBandEn)}</span>
            </div>
            <span class="fhqd-badge ${riskCls}">${esc(zh ? res.verdictZh : res.verdictEn)}</span>
          </div>
          <div style="display:flex;align-items:baseline;gap:12px;margin-bottom:10px;">
            <div style="font-family:var(--font-serif,Georgia,serif);font-size:40px;font-weight:800;line-height:1;color:${riskCls === 'extreme' ? '#B02A1E' : (riskCls === 'high' ? '#B4490C' : (riskCls === 'medium' ? '#8A5E14' : '#176944'))};">${res.exposureScore}</div>
            <div class="fhqd-panel-sub">${zh ? '/ 100 量化博弈暴露度评分（分值越高越易沦为量化高频对手盘）' : '/ 100 Quant Exposure Score (higher = greater microstructure trap risk)'}</div>
          </div>
          ${factorsHtml}
        </div>

        <div class="fhqd-panel" style="display:flex;flex-direction:column;gap:10px;">
          <div class="fhqd-panel-head" style="margin-bottom:4px;">
            <h3 class="fhqd-panel-title">${zh ? '风险诊断与反收割应对动作' : 'Risk Alerts & Retail Defense Actions'}</h3>
          </div>
          ${(res.pitfallAlerts || []).map((a) => `<div class="fhqd-alert ${riskCls === 'extreme' ? 'danger' : (riskCls === 'high' ? 'warn' : 'ok')}">${esc(zh ? a.zh : a.en)}</div>`).join('')}
          <div style="font-size:12px;font-weight:700;margin-top:4px;">${zh ? '建议执行的纪律防线：' : 'Recommended Discipline Playbook:'}</div>
          <ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.65;color:var(--ink-primary,#1A1918);">
            ${(res.counterActions || []).map((c) => `<li>${esc(zh ? c.zh : c.en)}</li>`).join('')}
          </ul>
        </div>
      </div>` : ''}
    `;
  }

  function renderSandboxTab(d, zh) {
    const g = state.grid;
    const sim = state.gridSim;
    const sum = sim?.summary || {};

    const presetBtns = GRID_PRESETS.map((p) =>
      `<button class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.applyGridPreset('${p.id}')">${esc(zh ? p.zh : p.en)}</button>`
    ).join('');

    const levelsHtml = (sim?.levels || []).map((lv) => `
      <tr>
        <td>#${lv.index}</td>
        <td><strong>${lv.price.toFixed(3)}</strong></td>
        <td><span class="fhqd-badge ${lv.zone === 'buy' ? 'low' : 'medium'}">${lv.zone === 'buy' ? (zh ? '低吸买入格' : 'Buy Grid') : (zh ? '高抛卖出格' : 'Sell Grid')}</span></td>
        <td>${lv.estShares ? lv.estShares.toLocaleString() : '—'}</td>
        <td>${lv.estCost ? `¥${Math.round(lv.estCost).toLocaleString()}` : '—'}</td>
        <td>${lv.avgCost ? lv.avgCost.toFixed(3) : '—'}</td>
      </tr>`).join('');

    const principlesHtml = (d.defensePrinciples || []).map((p) => `
      <div class="fhqd-card">
        <div style="font-family:var(--font-serif,Georgia,serif);font-size:18px;font-weight:800;color:#B4822A;">${esc(p.num)}</div>
        <h4 class="fhqd-card-title">${esc(zh ? p.titleZh : p.titleEn)}</h4>
        <p class="fhqd-card-text">${esc(zh ? p.summaryZh : p.summaryEn)}</p>
      </div>`).join('');

    const toolsRows = (d.retailTools || []).map((t) => `
      <tr>
        <td><strong>${esc(zh ? t.nameZh : t.nameEn)}</strong></td>
        <td>${esc(zh ? t.thresholdZh : t.thresholdEn)}</td>
        <td>${esc(zh ? t.codingZh : t.codingEn)}</td>
        <td>${esc(zh ? t.hostingZh : t.hostingEn)}</td>
        <td>${esc(zh ? t.bestForZh : t.bestForEn)}</td>
        <td style="color:#A82519;">${esc(zh ? t.cautionZh : t.cautionEn)}</td>
      </tr>`).join('');

    return `
      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <div>
            <h3 class="fhqd-panel-title">${zh ? 'ETF 区间网格「防击穿」纪律参数沙盒' : 'Bounded ETF Grid Anti-Breakdown Sandbox'}</h3>
            <span class="fhqd-panel-sub">${zh ? '用机械高抛低吸 + 硬止损下沿替代情绪化交易，杜绝“越补越套”' : 'Replace emotional trading with bounded grids & hard lower stops'}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">${presetBtns}</div>
        </div>

        <div class="fhqd-form-grid">
          <div class="fhqd-field">
            <label>${zh ? '总股票资产（元）' : 'Total Portfolio (¥)'}</label>
            <input class="fhqd-input" type="number" step="10000" min="10000" value="${esc(g.totalPortfolio)}" oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateGridField('totalPortfolio', this.value)" />
          </div>
          <div class="fhqd-field">
            <label>${zh ? '网格投入资金（元）' : 'Grid Capital (¥)'}</label>
            <input class="fhqd-input" type="number" step="5000" min="5000" value="${esc(g.capital)}" oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateGridField('capital', this.value)" />
          </div>
          <div class="fhqd-field">
            <label>${zh ? '基准价（元）' : 'Base Price (¥)'}</label>
            <input class="fhqd-input" type="number" step="0.01" min="0.1" value="${esc(g.basePrice)}" oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateGridField('basePrice', this.value)" />
          </div>
          <div class="fhqd-field">
            <label>${zh ? '网格总格数（4–30）' : 'Grid Count (4–30)'}</label>
            <input class="fhqd-input" type="number" step="1" min="4" max="30" value="${esc(g.gridCount)}" oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateGridField('gridCount', this.value)" />
          </div>
          <div class="fhqd-field">
            <label>${zh ? '网格上沿价（元）' : 'Upper Price (¥)'}</label>
            <input class="fhqd-input" type="number" step="0.01" value="${esc(g.upperPrice)}" oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateGridField('upperPrice', this.value)" />
          </div>
          <div class="fhqd-field">
            <label>${zh ? '网格下沿价（元）' : 'Lower Price (¥)'}</label>
            <input class="fhqd-input" type="number" step="0.01" value="${esc(g.lowerPrice)}" oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateGridField('lowerPrice', this.value)" />
          </div>
          <div class="fhqd-field">
            <label>${zh ? '跌破下沿止损缓冲（%）' : 'Hard Stop Buffer (%)'}</label>
            <input class="fhqd-input" type="number" step="1" min="1" max="20" value="${esc(g.stopLossPct)}" oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateGridField('stopLossPct', this.value)" />
          </div>
          <div class="fhqd-field">
            <label>${zh ? '标的类别（影响印花税）' : 'Asset Type (Stamp Duty)'}</label>
            <select class="fhqd-input" onchange="window.FinHubQuantDefense && FinHubQuantDefense.updateGridField('isEtf', this.value === 'etf')">
              <option value="etf" ${g.isEtf !== false ? 'selected' : ''}>${zh ? '宽基/红利 ETF（免印花税）' : 'Broad/Dividend ETF (0% Stamp)'}</option>
              <option value="stock" ${g.isEtf === false ? 'selected' : ''}>${zh ? 'A 股个股（卖方 0.05% 印花税）' : 'Single Stock (0.05% Stamp)'}</option>
            </select>
          </div>
        </div>

        <div class="fhqd-grid-4" style="margin-top:14px;">
          <div class="fhqd-kpi tone-${sum.safetyGrade === 'A' ? 'safe' : (sum.safetyGrade === 'C' ? 'danger' : 'gold')}">
            <div class="fhqd-kpi-label">${zh ? '风控安全评级 / 资产占比' : 'Safety Grade / Allocation'}</div>
            <div class="fhqd-kpi-val">${esc(sum.safetyGrade || 'B')} · ${sum.allocationRatioPct || 0}%</div>
            <div class="fhqd-kpi-sub">${zh ? '建议网格资金 ≤ 总资产 30%' : 'Recommended cap ≤ 30%'}</div>
          </div>
          <div class="fhqd-kpi tone-gold">
            <div class="fhqd-kpi-label">${zh ? '单格间距 / 扣费净利' : 'Grid Step / Net Profit'}</div>
            <div class="fhqd-kpi-val">${sum.gridStepPct || 0}% → ${sum.netProfitPerGridPct || 0}%</div>
            <div class="fhqd-kpi-sub">${zh ? `每格约 ¥${(sum.perGridCapital || 0).toLocaleString()} · 双边费率 ${sum.roundTripFeePct}%` : `¥${(sum.perGridCapital || 0).toLocaleString()}/grid · fee ${sum.roundTripFeePct}%`}</div>
          </div>
          <div class="fhqd-kpi tone-danger">
            <div class="fhqd-kpi-label">${zh ? '硬止损价（防单边击穿）' : 'Hard Stop-Loss Price'}</div>
            <div class="fhqd-kpi-val">${Number(sum.hardStopPrice || 0).toFixed(3)}</div>
            <div class="fhqd-kpi-sub">${zh ? `击穿下沿 ${g.lowerPrice} 后再跌 ${g.stopLossPct}% 强制退出` : `${g.stopLossPct}% below lower bound ${g.lowerPrice}`}</div>
          </div>
          <div class="fhqd-kpi tone-ink">
            <div class="fhqd-kpi-label">${zh ? '极端击穿最大亏损估算' : 'Worst-Case Stop Loss'}</div>
            <div class="fhqd-kpi-val">-¥${(sum.maxLossAtHardStopYuan || 0).toLocaleString()}</div>
            <div class="fhqd-kpi-sub">${zh ? `占总资产 ${sum.maxLossOfPortfolioPct || 0}%（可控亏损上限）` : `${sum.maxLossOfPortfolioPct || 0}% of total portfolio`}</div>
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;margin-top:12px;">
          ${(sim?.warnings || []).map((w) => `<div class="fhqd-alert ${esc(w.level)}">${esc(zh ? w.zh : w.en)}</div>`).join('')}
        </div>

        <details style="margin-top:12px;">
          <summary style="cursor:pointer;font-size:12.5px;font-weight:700;color:var(--ink-primary,#1A1918);">${zh ? `展开查看全部 ${g.gridCount + 1} 档网格触发价与累计均价表` : `Show All ${g.gridCount + 1} Grid Trigger Levels`}</summary>
          <div class="fhqd-table-wrap" style="margin-top:8px;">
            <table class="fhqd-table">
              <thead>
                <tr>
                  <th>${zh ? '档位' : 'Lvl'}</th>
                  <th>${zh ? '触发价' : 'Price'}</th>
                  <th>${zh ? '方向' : 'Zone'}</th>
                  <th>${zh ? '估算股数' : 'Est. Shares'}</th>
                  <th>${zh ? '单格金额' : 'Grid Amt'}</th>
                  <th>${zh ? '累计持仓均价' : 'Cum Avg Cost'}</th>
                </tr>
              </thead>
              <tbody>${levelsHtml}</tbody>
            </table>
          </div>
        </details>
      </div>

      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <h3 class="fhqd-panel-title">${zh ? '普通人应对量化的四大「反脆弱」结构原则' : '4 Anti-Fragile Retail Defense Principles'}</h3>
          <span class="fhqd-panel-sub">${zh ? '打不赢速度，就用周期、仓位自由与规则赢回赔率' : 'Win with horizon, cash optionality & discipline—not speed'}</span>
        </div>
        <div class="fhqd-grid-4">${principlesHtml}</div>
      </div>

      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <h3 class="fhqd-panel-title">${zh ? '散户工具平权：条件单 vs ETF 网格 vs Ptrade vs QMT 对照表' : 'Retail Automation Tools: Conditional Orders vs Ptrade vs QMT'}</h3>
          <span class="fhqd-panel-sub">${zh ? '按资金体量与技术能力选择最匹配的纪律执行工具' : 'Match tool tier to portfolio size & technical comfort'}</span>
        </div>
        <div class="fhqd-table-wrap">
          <table class="fhqd-table">
            <thead>
              <tr>
                <th>${zh ? '工具方案' : 'Tool'}</th>
                <th>${zh ? '资金门槛' : 'Threshold'}</th>
                <th>${zh ? '编程要求' : 'Coding'}</th>
                <th>${zh ? '运行方式' : 'Hosting'}</th>
                <th>${zh ? '最适用场景' : 'Best Fit'}</th>
                <th>${zh ? '核心避坑提示' : 'Key Caution'}</th>
              </tr>
            </thead>
            <tbody>${toolsRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ==================== MAGAZINE CARD EXPORTER (2x PNG) ====================
  function drawWrapText(ctx, text, x, y, maxW, lineH, maxLines = 4) {
    const chars = Array.from(String(text || ''));
    let line = '';
    let drawn = 0;
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y + drawn * lineH);
        drawn++;
        line = chars[i];
        if (drawn >= maxLines - 1) {
          let rest = line + chars.slice(i + 1).join('');
          while (rest.length > 1 && ctx.measureText(rest + '…').width > maxW) rest = rest.slice(0, -1);
          ctx.fillText(rest + (rest.length < line.length + chars.length - i - 1 ? '…' : ''), x, y + drawn * lineH);
          return y + (drawn + 1) * lineH;
        }
      } else {
        line = test;
      }
    }
    if (line) { ctx.fillText(line, x, y + drawn * lineH); drawn++; }
    return y + drawn * lineH;
  }

  function exportSummaryCard() {
    if (!state.data) { toast('数据尚未就绪'); return; }
    const zh = isZh();
    const d = state.data;
    const temp = d.temperature || computeLocalTemperature(d.live);

    const W = 1080, H = 1520;
    const canvas = document.createElement('canvas');
    canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');

    // Warm magazine paper background
    ctx.fillStyle = '#F7F4EC';
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = '#23211E';
    ctx.lineWidth = 3;
    ctx.strokeRect(36, 36, W - 72, H - 72);

    // Header masthead
    ctx.fillStyle = '#B4822A';
    ctx.font = '700 20px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText('FINHUB · QUANT ECOSYSTEM & RETAIL DEFENSE BRIEF', 70, 92);

    ctx.fillStyle = '#1A1918';
    ctx.font = '800 44px "Noto Serif SC", Georgia, serif';
    ctx.fillText(zh ? 'A股量化生态与普通人防御罗盘' : 'China A-Share Quant & Retail Defense', 70, 152);

    ctx.fillStyle = '#5C5750';
    ctx.font = '500 22px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(`${d.meta?.updatedAt || ''}  ·  ${zh ? '2024–2026 核心统计与反收割行动手册' : '2024–2026 Statistics & Playbook'}`, 70, 192);

    ctx.fillStyle = '#23211E';
    ctx.fillRect(70, 214, W - 140, 2);

    // 4 KPI cards
    const kpis = d.kpiHighlights || [];
    const cardW = (W - 140 - 36) / 2;
    kpis.slice(0, 4).forEach((k, i) => {
      const col = i % 2, row = Math.floor(i / 2);
      const x = 70 + col * (cardW + 36);
      const y = 242 + row * 144;
      ctx.fillStyle = '#FCFBF8';
      ctx.fillRect(x, y, cardW, 124);
      ctx.strokeStyle = 'rgba(0,0,0,0.12)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(x, y, cardW, 124);
      ctx.fillStyle = k.tone === 'danger' ? '#C0392B' : (k.tone === 'safe' ? '#1E7E53' : '#B4822A');
      ctx.fillRect(x, y, cardW, 5);

      ctx.fillStyle = '#5C5750';
      ctx.font = '600 18px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(zh ? k.labelZh : k.labelEn, x + 20, y + 36);

      ctx.fillStyle = '#1A1918';
      ctx.font = '800 36px Georgia, "Noto Serif SC", serif';
      ctx.fillText(zh ? k.value : k.valueEn, x + 20, y + 82);

      ctx.fillStyle = '#6B655D';
      ctx.font = '500 16px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(zh ? k.subZh : k.subEn, x + 20, y + 108);
    });

    // Live temperature banner
    const ty = 556;
    ctx.fillStyle = '#23211E';
    ctx.fillRect(70, ty, W - 140, 152);
    ctx.fillStyle = '#E5B85B';
    ctx.font = '700 18px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(zh ? '当前市场量化拥挤度监测' : 'LIVE QUANT CROWDING GAUGE', 98, ty + 38);

    ctx.fillStyle = '#FCFBF8';
    ctx.font = '800 54px Georgia, serif';
    ctx.fillText(`${temp.temperature}`, 98, ty + 104);

    ctx.fillStyle = '#E5B85B';
    ctx.font = '700 24px -apple-system, "PingFang SC", sans-serif';
    ctx.fillText(`/ 100 · ${zh ? temp.regimeZh : temp.regimeEn}`, 182, ty + 98);

    ctx.fillStyle = '#DDD6C8';
    ctx.font = '500 18px -apple-system, "PingFang SC", sans-serif';
    drawWrapText(ctx, zh ? temp.postureZh : temp.postureEn, 98, ty + 132, W - 196, 24, 1);

    // 4 Retail Defense Principles
    let py = 754;
    ctx.fillStyle = '#1A1918';
    ctx.font = '800 28px "Noto Serif SC", Georgia, serif';
    ctx.fillText(zh ? '普通人应对量化的四大「反脆弱」原则' : '4 Anti-Fragile Retail Defense Principles', 70, py);
    py += 26;

    (d.defensePrinciples || []).forEach((p) => {
      ctx.fillStyle = '#FCFBF8';
      ctx.fillRect(70, py, W - 140, 118);
      ctx.strokeStyle = 'rgba(0,0,0,0.1)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(70, py, W - 140, 118);
      ctx.fillStyle = '#B4822A';
      ctx.fillRect(70, py, 6, 118);

      ctx.font = '800 28px Georgia, serif';
      ctx.fillText(p.num, 96, py + 44);

      ctx.fillStyle = '#1A1918';
      ctx.font = '700 23px -apple-system, "PingFang SC", sans-serif';
      ctx.fillText(zh ? p.titleZh : p.titleEn, 148, py + 42);

      ctx.fillStyle = '#555049';
      ctx.font = '500 19px -apple-system, "PingFang SC", sans-serif';
      drawWrapText(ctx, zh ? p.summaryZh : p.summaryEn, 148, py + 76, W - 245, 27, 2);
      py += 136;
    });

    // Footer disclaimer
    ctx.fillStyle = '#7A746C';
    ctx.font = '500 16px -apple-system, "PingFang SC", sans-serif';
    drawWrapText(ctx, zh ? (d.meta?.disclaimerZh || '') : (d.meta?.disclaimerEn || ''), 70, H - 102, W - 140, 22, 2);
    ctx.fillStyle = '#23211E';
    ctx.font = '700 17px monospace';
    ctx.fillText('FINHUB.DAVYLAB · QUANT DEFENSE COMPASS', 70, H - 56);

    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `FINHUB-QUANT-DEFENSE-${(d.meta?.updatedAt || '2026').replace(/[^0-9-]/g, '')}.png`;
    a.click();
    toast(zh ? '已导出高清量化防御杂志卡片 (PNG)' : 'Exported Quant Defense Card (PNG)');
  }

  // ==================== MAIN RENDER ====================
  function render() {
    const root = document.getElementById('quant-defense-root');
    if (!root) return;
    const zh = isZh();

    if (!state.loaded || !state.data) {
      root.innerHTML = `<div class="fhqd-panel"><div class="fhqd-panel-sub">${zh ? '正在加载 A 股量化生态与实时拥挤度数据...' : 'Loading China A-Share Quant Ecosystem & Live Gauge...'}</div></div>`;
      if (!state.loading) ensureLoaded(false);
      return;
    }

    const d = state.data;
    const tabs = [
      { id: 'panorama',   zh: '① 量化全景与监管红线', en: '1. Ecosystem & Rules' },
      { id: 'live_gauge', zh: '② 实时拥挤度与盘口陷阱', en: '2. Live Crowding & Traps' },
      { id: 'scanner',    zh: '③ 个股量化陷阱自检',   en: '3. Stock Trap Scanner' },
      { id: 'sandbox',    zh: '④ 防御网格沙盒与工具', en: '4. Grid Sandbox & Tools' }
    ];

    let bodyHtml = '';
    if (state.activeTab === 'panorama') bodyHtml = renderPanoramaTab(d, zh);
    else if (state.activeTab === 'live_gauge') bodyHtml = renderLiveGaugeTab(d, zh);
    else if (state.activeTab === 'scanner') bodyHtml = renderScannerTab(zh);
    else bodyHtml = renderSandboxTab(d, zh);

    root.innerHTML = `
      <div class="fhqd-root">
        <div class="fhqd-topbar">
          <div class="fhqd-tabs">
            ${tabs.map((t) => `<button class="fhqd-tab ${state.activeTab === t.id ? 'active' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.setTab('${t.id}')">${esc(zh ? t.zh : t.en)}</button>`).join('')}
          </div>
          <div class="fhqd-actions">
            <button class="fhqd-btn gold" onclick="window.FinHubQuantDefense && FinHubQuantDefense.exportSummaryCard()">🖼 ${zh ? '导出杂志卡片 (PNG)' : 'Export Card (PNG)'}</button>
          </div>
        </div>
        ${bodyHtml}
        <div class="fhqd-footnote">
          <span>${esc(zh ? (d.meta?.sourcesZh || '') : (d.meta?.sourcesEn || ''))}</span>
          <span>${esc(zh ? (d.meta?.disclaimerZh || '') : (d.meta?.disclaimerEn || ''))}</span>
        </div>
      </div>`;
  }

  // ==================== PUBLIC CONTROLLER ====================
  window.FinHubQuantDefense = {
    init() {
      ensureLoaded(false);
    },
    render,
    setTab(tab) {
      state.activeTab = tab;
      render();
    },
    refreshLive() {
      ensureLoaded(true).then((ok) => {
        if (ok) toast(isZh() ? '已刷新 A 股量化拥挤度与指数切片' : 'Refreshed live quant crowding gauge');
      });
    },
    applyScannerPreset(presetId) {
      const p = SCANNER_PRESETS.find((x) => x.id === presetId);
      if (!p) return;
      state.scanner.tickerInput = p.ticker;
      state.scanner.name = p.name;
      state.scanner.marketCapYi = p.marketCapYi;
      state.scanner.turnoverPct = p.turnoverPct;
      state.scanner.ampPct = p.ampPct;
      state.scanner.dayPct = p.dayPct;
      state.scanner.flags = [...p.flags];
      state.scanner.liveQuoteNote = isZh() ? '已载入预设样本参数' : 'Loaded preset sample';
      runLocalStockDiagnose();
      render();
    },
    updateScannerField(key, val, deferRender) {
      state.scanner[key] = key === 'tickerInput' ? String(val || '').trim() : Number(val);
      if (!deferRender) {
        runLocalStockDiagnose();
        render();
      }
    },
    toggleScannerFlag(flagId) {
      const cur = state.scanner.flags || [];
      state.scanner.flags = cur.includes(flagId) ? cur.filter((x) => x !== flagId) : [...cur, flagId];
      runLocalStockDiagnose();
      render();
    },
    async fetchAndScanTicker() {
      const code = String(state.scanner.tickerInput || '').trim();
      if (!code) { toast(isZh() ? '请输入 6 位 A 股代码' : 'Enter a 6-digit A-share code'); return; }
      state.scanningStock = true;
      render();
      try {
        const res = await fetch('/api/quant-defense/diagnose', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            ticker: code,
            marketCapYi: state.scanner.marketCapYi,
            turnoverPct: state.scanner.turnoverPct,
            ampPct: state.scanner.ampPct,
            dayPct: state.scanner.dayPct,
            flags: state.scanner.flags
          })
        });
        if (res.ok) {
          const json = await res.json();
          if (json.liveQuote) {
            state.scanner.name = json.liveQuote.name;
            state.scanner.marketCapYi = json.liveQuote.marketCapYi || state.scanner.marketCapYi;
            state.scanner.turnoverPct = json.liveQuote.turnoverPct ?? state.scanner.turnoverPct;
            state.scanner.ampPct = json.liveQuote.amp ?? state.scanner.ampPct;
            state.scanner.dayPct = json.liveQuote.pct ?? state.scanner.dayPct;
            state.scanner.liveQuoteNote = isZh()
              ? `已实时拉取 ${json.liveQuote.name} (${json.liveQuote.ticker}) · 现价 ¥${json.liveQuote.price}`
              : `Live: ${json.liveQuote.name} (${json.liveQuote.ticker}) ¥${json.liveQuote.price}`;
          } else {
            state.scanner.liveQuoteNote = isZh() ? '未匹配到实时行情，已按当前参数完成诊断' : 'Live quote not found; scored with current inputs';
          }
          if (json.diagnosis) state.scanner.result = json.diagnosis;
          else runLocalStockDiagnose();
        } else {
          runLocalStockDiagnose();
        }
      } catch (_) {
        runLocalStockDiagnose();
        state.scanner.liveQuoteNote = isZh() ? '离线兜底：已按本地引擎完成暴露度测算' : 'Offline fallback calculation completed';
      } finally {
        state.scanningStock = false;
        render();
      }
    },
    applyGridPreset(presetId) {
      const p = GRID_PRESETS.find((x) => x.id === presetId);
      if (!p) return;
      state.grid = { ...p };
      saveGrid();
      runLocalGridSim();
      render();
    },
    updateGridField(key, val) {
      state.grid[key] = key === 'isEtf' ? Boolean(val) : Number(val);
      saveGrid();
      runLocalGridSim();
      render();
    },
    exportSummaryCard
  };
})();
