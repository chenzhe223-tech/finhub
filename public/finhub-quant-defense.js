/* ==========================================================================
   FinHub A-Share Quant Ecosystem & Retail Defense Compass (v2.0)
   Tabs: Panorama & Rules | Live Crowding & Checklist | Stock Scanner | Sandbox & Pro
   Studio: Live Preview Modal + Retail/Pro Custom Block Picker + Dynamic Motion Export
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_GRID_KEY = 'finhub_quant_grid_v1';
  const STORAGE_STUDIO_KEY = 'finhub_quant_poster_studio_v1';
  const STORAGE_WATCHLIST_KEY = 'finhub_quant_watchlist_v1';
  let isScannerComposing = false;
  let pendingScannerRender = false;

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

  const STUDIO_BLOCKS = [
    { id: 'kpi',              tier: 'both',   zh: '核心量化规模与占比 KPI（4大指标）',        en: 'Core Quant AUM & Share KPIs' },
    { id: 'live_gauge',       tier: 'both',   zh: '实时拥挤度温度计 & 七大宽基剪刀差',        en: 'Live Crowding Gauge & 7 Indices' },
    { id: 'retail_checklist', tier: 'retail', zh: '普通股民盘前/盘中/尾盘防割红绿灯',         en: 'Retail 3-Phase Survival Checklist' },
    { id: 'micro_traps',      tier: 'retail', zh: '量化六大经典盘口陷阱与防收割动作',         en: '6 Quant Microstructure Traps' },
    { id: 'stock_diag',       tier: 'both',   zh: '当前自检个股「量化暴露度」诊断卡',         en: 'Current Stock Quant-Exposure Card' },
    { id: 'top10_quant',      tier: 'both',   zh: '实时「量化交易活跃度 Top 10」监测榜',      en: 'Live Quant Activity Top 10 Ranking' },
    { id: 'grid_sandbox',     tier: 'retail', zh: '当前 ETF 防击穿网格参数 & 止损测算卡',     en: 'Current ETF Grid Defense Card' },
    { id: 'principles',       tier: 'retail', zh: '普通人应对量化四大「反脆弱」原则',         en: '4 Anti-Fragile Retail Principles' },
    { id: 'scale_chart',      tier: 'pro',    zh: '2020–2026Q3 私募/公募规模与百亿家数图',    en: '2020–2026Q3 Quant AUM Growth Chart' },
    { id: 'global_lhb',       tier: 'pro',    zh: '全球程序化占比对比 & 龙虎榜席位迁移',      en: 'Global Share & Dragon-Tiger Shift' },
    { id: 'strategies',       tier: 'pro',    zh: '五大量化策略机制、散户痛点与反制图谱',     en: '5 Quant Strategies & Countermeasures' },
    { id: 'regulations',      tier: 'pro',    zh: '2024–2026 监管演进、高频红线与四类异常',   en: '2024–2026 Rules & HFT Redlines' },
    { id: 'pro_insights',     tier: 'pro',    zh: '专业量化风控参数（拥挤/基差/流动性/合规）', en: 'Pro Risk Thresholds & Compliance' },
    { id: 'tools',            tier: 'both',   zh: '散户/进阶工具平权对照（条件单/Ptrade/QMT）', en: 'Automation Tools Matrix (QMT/Ptrade)' }
  ];

  const AUDIENCE_PRESETS = {
    retail: {
      zh: '🛡 普通股民防割实战版',
      en: '🛡 Retail Defense Pack',
      blocks: ['kpi', 'live_gauge', 'retail_checklist', 'micro_traps', 'stock_diag', 'top10_quant', 'grid_sandbox', 'principles']
    },
    pro: {
      zh: '⚡ 专业/量化进阶情报版',
      en: '⚡ Pro Quant Intel Pack',
      blocks: ['kpi', 'scale_chart', 'global_lhb', 'live_gauge', 'top10_quant', 'strategies', 'regulations', 'pro_insights']
    },
    full: {
      zh: '📚 全量深度研报长图版',
      en: '📚 Full 13-Block Dossier',
      blocks: STUDIO_BLOCKS.map((b) => b.id)
    }
  };

  const POSTER_THEMES = {
    paper: {
      zh: '暖纸杂志风', en: 'Paper Editorial', isDark: false,
      bg: '#F7F4EC', card: '#FCFBF8', cardAlt: '#F1ECE0', border: 'rgba(35,33,30,0.16)', strong: '#23211E',
      ink: '#1A1918', muted: '#5C5750', accent: '#B4822A', accentSoft: 'rgba(180,130,42,0.12)',
      danger: '#C0392B', warn: '#D66618', safe: '#1E7E53', bannerBg: '#23211E', bannerInk: '#FCFBF8', bannerSub: '#E5B85B'
    },
    obsidian: {
      zh: '暗夜量化终端', en: 'Obsidian Terminal', isDark: true,
      bg: '#0C1118', card: '#141B26', cardAlt: '#1A2433', border: 'rgba(110,175,215,0.22)', strong: '#38BDF8',
      ink: '#F1F5F9', muted: '#94A3B8', accent: '#38BDF8', accentSoft: 'rgba(56,189,248,0.12)',
      danger: '#F87171', warn: '#FB923C', safe: '#34D399', bannerBg: '#091B2A', bannerInk: '#F8FAFC', bannerSub: '#38BDF8'
    },
    crimson: {
      zh: '东方头条红金', en: 'Crimson Headline', isDark: false,
      bg: '#FAF5F2', card: '#FFFFFF', cardAlt: '#F5EAE4', border: 'rgba(155,34,38,0.18)', strong: '#8B1E24',
      ink: '#211515', muted: '#695351', accent: '#A82026', accentSoft: 'rgba(168,32,38,0.09)',
      danger: '#B91C1C', warn: '#C2590A', safe: '#16794B', bannerBg: '#6E1419', bannerInk: '#FFF9F5', bannerSub: '#F5C469'
    },
    emerald: {
      zh: '机构研报冷绿', en: 'Institutional Slate', isDark: true,
      bg: '#0E1917', card: '#162623', cardAlt: '#1C302C', border: 'rgba(52,211,153,0.22)', strong: '#D4A853',
      ink: '#EEF6F3', muted: '#9BB5AC', accent: '#D4A853', accentSoft: 'rgba(212,168,83,0.14)',
      danger: '#F87171', warn: '#FBBF24', safe: '#34D399', bannerBg: '#0A1311', bannerInk: '#F2FAF7', bannerSub: '#34D399'
    }
  };

  const POSTER_FORMATS = {
    social_34:    { zh: '3:4 微信/小红书分页套图', en: '3:4 Paginated Pack', w: 1080, h: 1440, aspect: '3:4' },
    vertical_916: { zh: '9:16 竖屏社媒/视频',     en: '9:16 Vertical Pack', w: 1080, h: 1920, aspect: '9:16' },
    slide_169:    { zh: '16:9 演示横版分页',      en: '16:9 Slide Pack',    w: 1600, h: 900,  aspect: '16:9' },
    auto_long:    { zh: '自适应一图流长图',       en: 'Auto Full-Length',   w: 1080, h: null, aspect: 'original' }
  };

  function getUserAshareHoldings() {
    let raw = [];
    try {
      const bridgeStocks = window.__finhubBridge?.getState?.()?.myStocks;
      if (Array.isArray(bridgeStocks) && bridgeStocks.length) raw = bridgeStocks;
      else {
        const saved = JSON.parse(localStorage.getItem('gfi_my_stocks_v1') || 'null');
        if (Array.isArray(saved)) raw = saved;
      }
    } catch (_) {}
    const out = [];
    const seen = new Set();
    for (const s of raw) {
      const tk = String(s.ticker || '').toUpperCase();
      const m = tk.match(/^(\d{6})(?:\.(SS|SH|SZ|BJ))?$/) || tk.match(/^(SH|SZ|BJ)(\d{6})$/);
      const isCn = s.mkt === 'cn' || !!m;
      if (!isCn) continue;
      const code6 = tk.replace(/[^0-9]/g, '').slice(0, 6);
      if (code6.length !== 6 || seen.has(code6)) continue;
      seen.add(code6);
      out.push({ code6, ticker: tk, name: s.zh || s.name || code6, sector: s.sector || '' });
    }
    return out;
  }

  function loadSavedWatchlist() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_WATCHLIST_KEY) || 'null');
      if (Array.isArray(saved) && saved.length) return saved;
    } catch (_) {}
    const holdings = getUserAshareHoldings().map((h) => ({ code6: h.code6, name: h.name }));
    const defaults = [
      ...holdings,
      { code6: '300308', name: '中际旭创' },
      { code6: '688256', name: '寒武纪' },
      { code6: '300750', name: '宁德时代' },
      { code6: '600900', name: '长江电力' }
    ];
    const uniq = [];
    const seen = new Set();
    for (const x of defaults) {
      if (!seen.has(x.code6)) { seen.add(x.code6); uniq.push(x); }
    }
    return uniq.slice(0, 12);
  }

  function saveWatchlist() {
    try { localStorage.setItem(STORAGE_WATCHLIST_KEY, JSON.stringify(state.watchlist)); } catch (_) {}
  }

  const state = {
    loaded: false,
    loading: false,
    refreshingLive: false,
    scanningStock: false,
    data: null,
    activeTab: 'panorama', // panorama | live_gauge | scanner | sandbox

    scanner: {
      tickerInput: '',
      name: '',
      marketCapYi: 11200,
      turnoverPct: 0.95,
      ampPct: 2.6,
      dayPct: 1.35,
      flags: [],
      liveQuoteNote: '',
      result: null
    },
    searchResults: [],
    searchLoading: false,
    watchlist: loadSavedWatchlist(),
    watchlistRows: [],
    watchlistLoading: false,
    top10: null,
    top10Tab: 'hot', // 'hot' | 'calm'
    top10Loading: false,

    grid: loadSavedGrid(),
    gridSim: null,

    studio: loadSavedStudio(),
    studioOpen: false,
    studioPageIndex: 0,
    motionPlaying: true,
    motionProgress: 0.32,
    motionRafId: 0,
    motionLastTs: 0,
    lastLayoutHeight: 1600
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

  function loadSavedStudio() {
    const def = {
      audience: 'retail',
      blocks: [...AUDIENCE_PRESETS.retail.blocks],
      theme: 'paper',
      mode: 'static', // static | dynamic
      format: 'auto_long',
      durationSec: 15,
      customTitle: ''
    };
    try {
      const raw = localStorage.getItem(STORAGE_STUDIO_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      const validIds = new Set(STUDIO_BLOCKS.map((b) => b.id));
      const cleanBlocks = Array.isArray(parsed.blocks) ? parsed.blocks.filter((id) => validIds.has(id)) : def.blocks;
      return {
        ...def,
        ...parsed,
        blocks: cleanBlocks.length ? cleanBlocks : def.blocks
      };
    } catch (_) {
      return def;
    }
  }

  function saveStudio() {
    try { localStorage.setItem(STORAGE_STUDIO_KEY, JSON.stringify(state.studio)); } catch (_) {}
  }

  function isZh() {
    try { return (window.__finhubBridge?.getLang?.() || 'zh') === 'zh'; } catch (_) { return true; }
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
  function easeOutCubic(t) { const x = clamp(t, 0, 1); return 1 - Math.pow(1 - x, 3); }
  function easeInOutQuad(t) { const x = clamp(t, 0, 1); return x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2; }

  function toast(msg) {
    if (window.__finhubBridge?.showToast) window.__finhubBridge.showToast(msg);
  }

  // ==================== CLIENT-SIDE MIRROR ENGINES ====================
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
      if (state.studioOpen) renderStudioPreview();
    }
    return false;
  }

  // ==================== SVG VISUALIZATIONS (MAIN PAGE) ====================
  function renderScaleChartSvg(timeline, zh) {
    const W = 720, H = 230, padL = 48, padR = 46, padT = 24, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const maxAum = 2600;
    const maxCnt = 85;
    const stepX = plotW / Math.max(1, timeline.length);

    let bars = '';
    const linePts = [];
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

    const checklistHtml = (d.retailChecklist || []).map((c) => `
      <div class="fhqd-card">
        <div class="fhqd-card-head">
          <h4 class="fhqd-card-title">${esc(zh ? c.phaseZh : c.phaseEn)}</h4>
          <span class="fhqd-badge low">${zh ? '防割纪律' : 'Playbook'}</span>
        </div>
        <p class="fhqd-card-text"><strong style="color:#176944;">✓ ${zh ? '该做：' : 'DO: '}</strong>${esc(zh ? c.doZh : c.doEn)}</p>
        <p class="fhqd-card-text"><strong style="color:#B02A1E;">✕ ${zh ? '禁做：' : 'DON’T: '}</strong>${esc(zh ? c.dontZh : c.dontEn)}</p>
      </div>`).join('');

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

      ${checklistHtml ? `
      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <h3 class="fhqd-panel-title">${zh ? '普通股民交易日三阶段「防量化收割」红绿灯清单' : 'Retail 3-Phase Daily Anti-Quant Checklist'}</h3>
          <button class="fhqd-btn mini gold" onclick="window.FinHubQuantDefense && FinHubQuantDefense.openPosterStudio('retail')">🖼 ${zh ? '预览并导出防割长图' : 'Preview Retail Poster'}</button>
        </div>
        <div class="fhqd-grid-3">${checklistHtml}</div>
      </div>` : ''}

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
    const holdings = getUserAshareHoldings();

    const presetBtns = SCANNER_PRESETS.map((p) =>
      `<button class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.applyScannerPreset('${p.id}')">${esc(p.zh)}</button>`
    ).join('');

    const holdingsHtml = holdings.length
      ? holdings.map((h) =>
          `<button class="fhqd-btn mini gold" onclick="window.FinHubQuantDefense && FinHubQuantDefense.scanSpecificTicker('${esc(h.code6)}','${esc(h.name)}')">📌 ${esc(h.name)} (${esc(h.code6)})</button>`
        ).join('')
      : `<span style="color:var(--ink-muted);">暂未在「我的持仓」添加 A 股，可直接在下方搜股或从右侧 Top 10 载入</span>`;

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

    const ddHtml = (state.searchResults && state.searchResults.length) ? `
      <div class="fhqd-search-dd">
        ${state.searchResults.map((item) => `
          <div class="fhqd-search-dd-item" onclick="window.FinHubQuantDefense && FinHubQuantDefense.scanSpecificTicker('${esc(item.code6)}','${esc(item.name)}')">
            <strong>${esc(item.name)}</strong>
            <span style="font-family:monospace;color:var(--ink-muted);">${esc(item.ticker)}</span>
          </div>
        `).join('')}
      </div>
    ` : '';

    // Watchlist batch table
    const wlRows = state.watchlistRows || [];
    const wlHtml = `
      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <div>
            <h3 class="fhqd-panel-title">⭐ ${zh ? '我的关注股票 · 实时量化暴露度监控池' : 'My Watchlist Quant Monitor'}</h3>
            <span class="fhqd-panel-sub">${zh ? '支持从「我的持仓」一键导入或自定义加关注，批量测算每只关注股的量化活跃度与风险等级' : 'Batch scan your holdings & watched A-shares for real-time quant exposure'}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.importHoldingsToWatchlist()">📂 同步我的持仓</button>
            <button class="fhqd-btn mini primary" onclick="window.FinHubQuantDefense && FinHubQuantDefense.refreshWatchlistQuant()">${state.watchlistLoading ? '⏳ 扫描中...' : '🔄 一键扫描全部关注股'}</button>
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table class="fhqd-rank-table">
            <thead>
              <tr>
                <th>股票</th><th>现价 / 涨跌</th><th>总市值</th><th>换手率</th><th>振幅</th><th>量化暴露分</th><th>风险评估</th><th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${wlRows.length ? wlRows.map((r) => `
                <tr>
                  <td><strong>${esc(r.name)}</strong> <span style="font-family:monospace;font-size:11px;color:var(--ink-muted);">${esc(r.code6)}</span></td>
                  <td style="font-family:monospace;font-weight:700;color:${r.pct >= 0 ? '#C0392B' : '#1E7E53'};">¥${r.price} (${r.pct >= 0 ? '+' : ''}${r.pct}%)</td>
                  <td style="font-family:monospace;">${r.marketCapYi}亿</td>
                  <td style="font-family:monospace;font-weight:700;">${r.turnoverPct}%</td>
                  <td style="font-family:monospace;">${r.amp}%</td>
                  <td style="font-family:monospace;font-weight:900;color:${r.color};">${r.quantScore}分</td>
                  <td><span style="padding:2px 7px;border-radius:4px;font-size:11px;font-weight:700;background:${r.color}22;color:${r.color};">${esc(r.levelZh)}</span></td>
                  <td style="white-space:nowrap;">
                    <button class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.scanSpecificTicker('${esc(r.code6)}','${esc(r.name)}')">深度诊断</button>
                    <button class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.removeFromWatchlist('${esc(r.code6)}')">✕</button>
                  </td>
                </tr>
              `).join('') : `
                <tr><td colspan="8" style="text-align:center;color:var(--ink-muted);padding:14px;">已收藏 ${(state.watchlist || []).map((w) => `${w.name}(${w.code6})`).join('、') || '暂无股票'} — 点击右上角「🔄 一键扫描全部关注股」拉取实时量化评分</td></tr>
              `}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Real-time Top 10 Quant Rankings
    const t10 = state.top10;
    const t10List = t10 ? (state.top10Tab === 'calm' ? (t10.calmTop10 || []) : (t10.hotTop10 || [])) : [];
    const top10Html = `
      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <div>
            <h3 class="fhqd-panel-title">🏆 ${zh ? 'A 股量化交易活跃度 Top 10 实时监测榜' : 'Live A-Share Quant Activity Top 10'}</h3>
            <span class="fhqd-panel-sub">${esc(t10?.methodologyZh || '基于 36 只跨市值核心样本实时换手率、振幅与成交密度模型估算')} ${t10?.fetchedAt ? `· 更新于 ${esc(t10.fetchedAt)}` : ''}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="fhqd-btn mini ${state.top10Tab === 'hot' ? 'primary' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.setTop10Tab('hot')">🔥 量化活跃 Top 10</button>
            <button class="fhqd-btn mini ${state.top10Tab === 'calm' ? 'primary' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.setTop10Tab('calm')">🛡 低量化防守 Top 10</button>
            <button class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.refreshTop10(true)">${state.top10Loading ? '⏳' : '↻ 刷新榜单'}</button>
          </div>
        </div>
        <div style="overflow-x:auto;">
          <table class="fhqd-rank-table">
            <thead>
              <tr>
                <th>排名</th><th>股票 / 行业</th><th>现价 / 涨跌</th><th>换手率</th><th>日内振幅</th><th>成交额</th><th>量化指数</th><th>操作</th>
              </tr>
            </thead>
            <tbody>
              ${t10List.length ? t10List.map((r) => `
                <tr>
                  <td style="font-family:monospace;font-weight:900;color:${r.rank <= 3 ? '#B64336' : 'var(--ink-primary)'};">#${r.rank}</td>
                  <td><strong>${esc(r.name)}</strong> <span style="font-family:monospace;font-size:11px;color:var(--ink-muted);">${esc(r.code6)}</span> <span style="font-size:10.5px;padding:1px 5px;border-radius:3px;background:var(--bg-subtle);margin-left:3px;">${esc(r.sector)}</span></td>
                  <td style="font-family:monospace;font-weight:700;color:${r.pct >= 0 ? '#C0392B' : '#1E7E53'};">¥${r.price} (${r.pct >= 0 ? '+' : ''}${r.pct}%)</td>
                  <td style="font-family:monospace;font-weight:700;">${r.turnoverPct}%</td>
                  <td style="font-family:monospace;">${r.amp}%</td>
                  <td style="font-family:monospace;">${r.amountYi}亿</td>
                  <td><strong style="font-family:monospace;color:${r.color};">${state.top10Tab === 'hot' ? r.activityScore : r.quantScore}</strong> <span style="font-size:10.5px;color:${r.color};">${esc(r.levelZh)}</span></td>
                  <td style="white-space:nowrap;">
                    <button class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.scanSpecificTicker('${esc(r.code6)}','${esc(r.name)}')">自检</button>
                    <button class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.addToWatchlist('${esc(r.code6)}','${esc(r.name)}')">⭐</button>
                  </td>
                </tr>
              `).join('') : `<tr><td colspan="8" style="text-align:center;color:var(--ink-muted);padding:14px;">正在加载实时量化 Top 10 榜单...</td></tr>`}
            </tbody>
          </table>
        </div>
      </div>
    `;

    return `
      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <div>
            <h3 class="fhqd-panel-title">${zh ? '个股 / 我的持仓「量化陷阱暴露度」实时自检器' : 'Stock / Position Quant-Exposure Scanner'}</h3>
            <span class="fhqd-panel-sub">${zh ? '支持输入股票中文名或 6 位代码检索，也可一键从「我的持仓」导入，自检结果与 Top 10 榜自动同步至海报' : 'Search by name/code or pick from My Holdings; syncs directly to Poster Studio'}</span>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">${presetBtns}</div>
        </div>

        <div class="fhqd-holdings-strip">
          <strong style="color:var(--ink-primary);">📂 我的持仓快捷自选：</strong>
          ${holdingsHtml}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">
          <div style="position:relative;flex:1 1 240px;max-width:290px;">
            <input id="fhqd-scanner-search" class="fhqd-input" style="width:100%;" type="text" value="${esc(s.tickerInput)}" placeholder="${zh ? '输名称或代码：如 宁德时代 / 中际旭创 / 300750' : 'Name or code e.g. 300750'}"
              oncompositionstart="window.FinHubQuantDefense && FinHubQuantDefense.onScannerCompStart()"
              oncompositionend="window.FinHubQuantDefense && FinHubQuantDefense.onScannerCompEnd(this.value)"
              oninput="window.FinHubQuantDefense && FinHubQuantDefense.onScannerSearchInput(this.value, event)"
              onkeydown="if(event.key==='Enter' && !event.isComposing){ window.FinHubQuantDefense && FinHubQuantDefense.fetchAndScanTicker(); }" />
            ${ddHtml}
          </div>
          <button class="fhqd-btn primary" onclick="window.FinHubQuantDefense && FinHubQuantDefense.fetchAndScanTicker()">
            ${state.scanningStock ? (zh ? '拉取实时行情中...' : 'Fetching...') : (zh ? '🔍 查股并量化诊断' : '🔍 Live Scan')}
          </button>
          <button class="fhqd-btn" onclick="window.FinHubQuantDefense && FinHubQuantDefense.addToWatchlist('${esc(s.tickerInput)}','${esc(s.name)}')">⭐ 加入关注监控</button>
          <button class="fhqd-btn gold" onclick="window.FinHubQuantDefense && FinHubQuantDefense.openPosterStudio('retail')">🖼 ${zh ? '生成 3:4 分页海报包' : 'Export 3:4 Poster Pack'}</button>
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
      ${wlHtml}
      ${top10Html}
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

    const proInsightsHtml = (d.proInsights || []).map((p) => `
      <div class="fhqd-card">
        <div class="fhqd-card-head">
          <h4 class="fhqd-card-title">${esc(zh ? p.titleZh : p.titleEn)}</h4>
          <span class="fhqd-badge medium">${esc(zh ? p.tagZh : p.tagEn)}</span>
        </div>
        <div style="font-family:var(--font-mono,monospace);font-size:12px;font-weight:800;color:#9A6B1C;">${esc(zh ? p.metricZh : p.metricEn)}</div>
        <p class="fhqd-card-text">${esc(zh ? p.detailZh : p.detailEn)}</p>
        <div class="fhqd-card-action"><strong>${zh ? '专业风控对策：' : 'Pro Action: '}</strong>${esc(zh ? p.actionZh : p.actionEn)}</div>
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
            <span class="fhqd-panel-sub">${zh ? '用机械高抛低吸 + 硬止损下沿替代情绪化交易，测算参数自动同步至海报工作室' : 'Replace emotional trading with bounded grids & hard stops; syncs to Poster Studio'}</span>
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
                  <th>${zh ? '档位' : 'Lvl'}</th><th>${zh ? '触发价' : 'Price'}</th><th>${zh ? '方向' : 'Zone'}</th>
                  <th>${zh ? '估算股数' : 'Est. Shares'}</th><th>${zh ? '单格金额' : 'Grid Amt'}</th><th>${zh ? '累计持仓均价' : 'Cum Avg Cost'}</th>
                </tr>
              </thead>
              <tbody>${levelsHtml}</tbody>
            </table>
          </div>
        </details>
      </div>

      ${proInsightsHtml ? `
      <div class="fhqd-panel">
        <div class="fhqd-panel-head">
          <div>
            <h3 class="fhqd-panel-title">${zh ? '⚡ 专业 / 量化进阶用户核心风控参数与实操门槛' : '⚡ Pro Quant Risk Thresholds & Compliance Guardrails'}</h3>
            <span class="fhqd-panel-sub">${zh ? '因子拥挤阈值、IM/IC 贴水基差风控、成交额双阈值与 QMT/Ptrade 合规限流' : 'Alpha crowding, futures basis, liquidity gates & algo compliance'}</span>
          </div>
          <button class="fhqd-btn mini gold" onclick="window.FinHubQuantDefense && FinHubQuantDefense.openPosterStudio('pro')">⚡ ${zh ? '预览专业情报海报' : 'Preview Pro Intel Poster'}</button>
        </div>
        <div class="fhqd-grid-2">${proInsightsHtml}</div>
      </div>` : ''}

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
                <th>${zh ? '工具方案' : 'Tool'}</th><th>${zh ? '资金门槛' : 'Threshold'}</th><th>${zh ? '编程要求' : 'Coding'}</th>
                <th>${zh ? '运行方式' : 'Hosting'}</th><th>${zh ? '最适用场景' : 'Best Fit'}</th><th>${zh ? '核心避坑提示' : 'Key Caution'}</th>
              </tr>
            </thead>
            <tbody>${toolsRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ==================== MODULAR LONG-FORM & DYNAMIC POSTER ENGINE ====================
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

  function drawRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawSectionHeader(ctx, th, numStr, title, sub, x, y, w) {
    ctx.fillStyle = th.accent;
    ctx.fillRect(x, y, 5, 28);
    ctx.font = '800 18px Georgia, serif';
    ctx.fillText(numStr, x + 14, y + 21);
    ctx.fillStyle = th.ink;
    ctx.font = '800 25px "Noto Serif SC", Georgia, serif';
    ctx.fillText(title, x + 52, y + 22);
    if (sub) {
      ctx.fillStyle = th.muted;
      ctx.font = '500 15px -apple-system, "PingFang SC", sans-serif';
      const sw = ctx.measureText(sub).width;
      if (sw < w * 0.45) ctx.fillText(sub, x + w - sw, y + 21);
    }
    ctx.fillStyle = th.border;
    ctx.fillRect(x, y + 36, w, 1.5);
    return y + 50;
  }

  function estimateBlockHeight(blockId) {
    switch (blockId) {
      case 'kpi':              return 296;
      case 'live_gauge':       return 392;
      case 'retail_checklist': return 366;
      case 'micro_traps':      return 480;
      case 'stock_diag':       return 350;
      case 'top10_quant':      return 430;
      case 'grid_sandbox':     return 340;
      case 'principles':       return 330;
      case 'scale_chart':      return 390;
      case 'global_lhb':       return 440;
      case 'strategies':       return 540;
      case 'regulations':      return 400;
      case 'pro_insights':     return 440;
      case 'tools':            return 370;
      default:                 return 300;
    }
  }

  function planStudioPages(cfg) {
    const blocks = (cfg.blocks && cfg.blocks.length) ? cfg.blocks : ['kpi', 'live_gauge'];
    const fmt = POSTER_FORMATS[cfg.format] || POSTER_FORMATS.social_34;
    if (cfg.format === 'auto_long' || cfg.mode === 'dynamic') {
      return [blocks];
    }
    if (cfg.format === 'slide_169') {
      // 16:9 widescreen: cleanly pair 2 blocks side-by-side per slide
      const pages = [];
      for (let i = 0; i < blocks.length; i += 2) {
        pages.push(blocks.slice(i, i + 2));
      }
      return pages.length ? pages : [blocks];
    }
    // Fixed portrait (3:4 = 1080x1440 or 9:16 = 1080x1920): true size-driven bin-packing pagination!
    const headerH = 200;
    const footerH = 112;
    const availH = (fmt.h || 1440) - headerH - footerH;
    const pages = [];
    let cur = [];
    let usedH = 0;
    for (const id of blocks) {
      const bh = estimateBlockHeight(id);
      const gap = cur.length ? 22 : 0;
      if (cur.length && usedH + gap + bh > availH) {
        pages.push(cur);
        cur = [id];
        usedH = bh;
      } else {
        cur.push(id);
        usedH += gap + bh;
      }
    }
    if (cur.length) pages.push(cur);
    return pages.length ? pages : [blocks];
  }

  function renderModularDossierCanvas(cfg, progress = 1, isAnimated = false, pageSpec = null) {
    const d = state.data;
    const zh = isZh();
    const th = POSTER_THEMES[cfg.theme] || POSTER_THEMES.paper;
    const blocks = (pageSpec && Array.isArray(pageSpec.blocks) && pageSpec.blocks.length)
      ? pageSpec.blocks
      : ((cfg.blocks && cfg.blocks.length) ? cfg.blocks : ['kpi', 'live_gauge']);
    const DPR = 2; // 2x Ultra-HD Retina super-sampling!
    const W = 1080;
    const padX = 56;
    const innerW = W - padX * 2;
    const headerH = pageSpec ? 200 : 216;
    const footerH = pageSpec ? 112 : 122;
    const rawContentH = blocks.reduce((acc, id, idx) => acc + estimateBlockHeight(id) + (idx ? 22 : 0), 0);
    const totalH = (pageSpec && pageSpec.fixedH)
      ? pageSpec.fixedH
      : Math.max(980, headerH + rawContentH + footerH + 16);
    state.lastLayoutHeight = totalH;

    // Distribute modest vertical breathing room evenly inside fixed pages so there is NEVER a giant bottom void
    const availH = totalH - headerH - footerH;
    const extraSpace = Math.max(0, availH - rawContentH);
    const topOffset = pageSpec && pageSpec.fixedH ? Math.min(36, Math.round(extraSpace * 0.25)) : 8;
    const dynamicGap = pageSpec && pageSpec.fixedH && blocks.length > 1
      ? 22 + Math.min(44, Math.round((extraSpace - topOffset * 1.6) / (blocks.length - 1)))
      : 22;

    const off = document.createElement('canvas');
    off.width = Math.round(W * DPR);
    off.height = Math.round(totalH * DPR);
    const ctx = off.getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    // Background & outer frame
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, totalH);
    ctx.strokeStyle = th.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, totalH - 48);

    // Subtle terminal grid lines for dark themes or dynamic mode
    if (th.isDark || isAnimated) {
      ctx.save();
      ctx.strokeStyle = th.isDark ? 'rgba(56,189,248,0.045)' : 'rgba(180,130,42,0.05)';
      ctx.lineWidth = 1;
      for (let gx = 56; gx < W - 40; gx += 72) {
        ctx.beginPath(); ctx.moveTo(gx, 26); ctx.lineTo(gx, totalH - 26); ctx.stroke();
      }
      ctx.restore();
    }

    // Masthead Header
    const audLabel = AUDIENCE_PRESETS[cfg.audience]
      ? (zh ? AUDIENCE_PRESETS[cfg.audience].zh : AUDIENCE_PRESETS[cfg.audience].en)
      : (zh ? '自定义深度版' : 'Custom Edition');
    ctx.fillStyle = th.accent;
    ctx.font = '700 17px monospace';
    ctx.fillText(`FINHUB · QUANT DEFENSE COMPASS  |  ${audLabel.replace(/^[^\u4e00-\u9fa5A-Za-z0-9]+/, '')}`, padX, 68);

    if (pageSpec && pageSpec.totalPages > 1) {
      const pTag = `${String(pageSpec.pageIndex + 1).padStart(2, '0')} / ${String(pageSpec.totalPages).padStart(2, '0')}`;
      ctx.font = '800 15px monospace';
      const pw = ctx.measureText(pTag).width + 26;
      drawRoundRect(ctx, W - padX - pw, 46, pw, 28, 6);
      ctx.fillStyle = th.accent;
      ctx.fill();
      ctx.fillStyle = th.isDark ? '#091426' : '#FFFFFF';
      ctx.fillText(pTag, W - padX - pw + 13, 65);
    }

    const headline = (cfg.customTitle || '').trim() || (
      cfg.audience === 'pro'
        ? (zh ? '中国 A 股量化生态与专业风控情报图鉴' : 'China A-Share Quant Ecosystem & Pro Risk Brief')
        : (zh ? '中国 A 股量化生态与普通人防御实战图鉴' : 'China A-Share Quant & Retail Defense Playbook')
    );
    ctx.fillStyle = th.ink;
    ctx.font = '800 38px "Noto Serif SC", Georgia, serif';
    drawWrapText(ctx, headline, padX, 118, innerW, 44, 2);

    ctx.fillStyle = th.muted;
    ctx.font = '500 17px -apple-system, "PingFang SC", sans-serif';
    const live = d.live || d.fallbackLiveSnapshot || {};
    const posterDateLabel = live.isLive && (live.fetchedAt || live.tradeDate)
      ? `${live.fetchedAt || live.tradeDate} ${zh ? '实时' : 'Live'}`
      : (state.top10?.isLive && state.top10?.fetchedAt
        ? `${state.top10.fetchedAt} ${zh ? '实时' : 'Live'}`
        : ((live.tradeDate || d.meta?.updatedAt)
          ? `${live.tradeDate || d.meta?.updatedAt} ${zh ? '基准快照' : 'Baseline'}`
          : ''));
    const subLine = pageSpec && pageSpec.totalPages > 1
      ? `${posterDateLabel ? `${posterDateLabel}  ·  ` : ''}${zh ? `分页交付包第 ${pageSpec.pageIndex + 1}/${pageSpec.totalPages} 张 · 本页 ${blocks.length} 模块` : `Pack Slide ${pageSpec.pageIndex + 1}/${pageSpec.totalPages}`}  ·  2× HD`
      : `${posterDateLabel ? `${posterDateLabel}  ·  ` : ''}${zh ? `已定制 ${blocks.length} 大高价值模块` : `${blocks.length} Custom Modules`}  ·  ${isAnimated ? (zh ? '动态情报模式' : 'Dynamic Motion Mode') : (zh ? '2× 高清研报模式' : '2× HD Editorial Mode')}`;
    ctx.fillText(subLine, padX, 166);

    // Animated telemetry EKG ribbon in header
    if (isAnimated) {
      ctx.save();
      ctx.strokeStyle = th.accent;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      const waveY = 202;
      for (let x = padX; x <= padX + innerW; x += 8) {
        const phase = ((x - padX) / 95) - progress * 14;
        const spike = Math.sin(phase) * 4 + (Math.sin(phase * 3.1) > 0.85 ? Math.sin(phase * 9) * 8 : 0);
        if (x === padX) ctx.moveTo(x, waveY + spike);
        else ctx.lineTo(x, waveY + spike);
      }
      ctx.stroke();
      ctx.restore();
    } else {
      ctx.fillStyle = th.strong;
      ctx.fillRect(padX, 186, innerW, 2.5);
    }

    let y = headerH + topOffset;
    const temp = d.temperature || computeLocalTemperature(live);
    const animGrow = isAnimated ? easeOutCubic(clamp(progress * 2.2, 0.15, 1)) : 1;
    const pulseAlpha = isAnimated ? (0.55 + 0.45 * Math.sin(progress * Math.PI * 8)) : 1;

    blocks.forEach((blockId, idx) => {
      const globalIdx = (cfg.blocks || blocks).indexOf(blockId);
      const numStr = String((globalIdx >= 0 ? globalIdx : idx) + 1).padStart(2, '0');
      const blockTop = y;

      if (blockId === 'kpi') {
        y = drawSectionHeader(ctx, th, numStr, zh ? 'A 股量化规模、成交占比与监管红线' : 'A-Share Quant Scale, Share & Redlines', zh ? '2024–2026 核心基准' : '2024–2026 Benchmark', padX, y, innerW);
        const kpis = d.kpiHighlights || [];
        const cw = (innerW - 24) / 2;
        kpis.slice(0, 4).forEach((k, i) => {
          const col = i % 2, row = Math.floor(i / 2);
          const x = padX + col * (cw + 24);
          const ky = y + row * 124;
          drawRoundRect(ctx, x, ky, cw, 108, 8);
          ctx.fillStyle = th.card; ctx.fill();
          ctx.strokeStyle = th.border; ctx.lineWidth = 1.5; ctx.stroke();
          ctx.fillStyle = k.tone === 'danger' ? th.danger : (k.tone === 'safe' ? th.safe : th.accent);
          ctx.fillRect(x, ky, cw, 4);

          ctx.fillStyle = th.muted;
          ctx.font = '600 16px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(zh ? k.labelZh : k.labelEn, x + 18, ky + 32);

          ctx.fillStyle = th.ink;
          ctx.font = '800 33px Georgia, "Noto Serif SC", serif';
          ctx.fillText(zh ? k.value : k.valueEn, x + 18, ky + 72);

          ctx.fillStyle = th.muted;
          ctx.font = '500 14.5px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? k.subZh : k.subEn, x + 18, ky + 95, cw - 34, 18, 1);
        });
        y = blockTop + estimateBlockHeight('kpi') + dynamicGap;
      }

      else if (blockId === 'live_gauge') {
        y = drawSectionHeader(ctx, th, numStr, zh ? '实时量化拥挤度温度计与七大宽基剪刀差' : 'Live Quant Crowding Gauge & Style Indices', live.fetchedAt || live.tradeDate || '', padX, y, innerW);
        // Banner card with animated semicircular gauge
        drawRoundRect(ctx, padX, y, innerW, 200, 10);
        ctx.fillStyle = th.bannerBg; ctx.fill();

        const targetScore = clamp(temp.temperature || 50, 0, 100);
        const shownScore = Math.round(targetScore * animGrow);
        const gx = padX + 125, gy = y + 148, gr = 82;
        const segments = [
          { a0: Math.PI, a1: Math.PI * 1.25, c: th.safe },
          { a0: Math.PI * 1.27, a1: Math.PI * 1.56, c: th.accent },
          { a0: Math.PI * 1.58, a1: Math.PI * 1.78, c: th.warn },
          { a0: Math.PI * 1.80, a1: Math.PI * 2.0, c: th.danger }
        ];
        segments.forEach((seg) => {
          ctx.beginPath();
          ctx.arc(gx, gy, gr, seg.a0, seg.a1);
          ctx.strokeStyle = seg.c;
          ctx.lineWidth = 14;
          ctx.stroke();
        });
        const angle = Math.PI + (shownScore / 100) * Math.PI;
        const nx = gx + Math.cos(angle) * (gr - 12);
        const ny = gy + Math.sin(angle) * (gr - 12);
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(nx, ny);
        ctx.strokeStyle = th.bannerSub; ctx.lineWidth = 4; ctx.stroke();
        ctx.beginPath(); ctx.arc(gx, gy, 7, 0, Math.PI * 2);
        ctx.fillStyle = th.bannerSub; ctx.fill();

        ctx.fillStyle = th.bannerInk;
        ctx.font = '800 42px Georgia, serif';
        ctx.textAlign = 'center';
        ctx.fillText(String(shownScore), gx, gy - 20);
        ctx.textAlign = 'left';

        // Right side metrics & posture
        const rx = padX + 250;
        const rw = innerW - 275;
        ctx.fillStyle = th.bannerSub;
        ctx.font = '700 22px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(`${zh ? temp.regimeZh : temp.regimeEn}  (${shownScore}/100)`, rx, y + 46);
        ctx.fillStyle = th.bannerInk;
        ctx.font = '500 17px -apple-system, "PingFang SC", sans-serif';
        drawWrapText(ctx, zh ? temp.postureZh : temp.postureEn, rx, y + 80, rw, 25, 2);

        // 4 breakdown tags
        (temp.breakdown || []).slice(0, 4).forEach((b, bi) => {
          const bx = rx + (bi % 2) * (rw / 2);
          const by = y + 144 + Math.floor(bi / 2) * 26;
          ctx.fillStyle = 'rgba(255,255,255,0.72)';
          ctx.font = '600 14.5px monospace';
          ctx.fillText(`• ${zh ? b.labelZh : b.labelEn}: ${b.value}`, bx, by);
        });

        // 7 index tiles strip
        const keys = ['sh', 'sz', 'csi300', 'csi500', 'csi1000', 'gz2000', 'dividend'];
        const tw = (innerW - 6 * 10) / 7;
        const iy = y + 216;
        keys.forEach((k, ki) => {
          const it = live.indices?.[k];
          if (!it) return;
          const ix = padX + ki * (tw + 10);
          drawRoundRect(ctx, ix, iy, tw, 114, 6);
          ctx.fillStyle = th.card; ctx.fill();
          ctx.strokeStyle = th.border; ctx.lineWidth = 1; ctx.stroke();

          ctx.fillStyle = th.muted;
          ctx.font = '600 13.5px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(zh ? it.nameZh : it.nameEn, ix + 10, iy + 26);

          ctx.fillStyle = th.ink;
          ctx.font = '800 18px monospace';
          ctx.fillText(Number(it.price).toFixed(1), ix + 10, iy + 54);

          ctx.fillStyle = it.pct >= 0 ? th.danger : th.safe;
          ctx.font = '700 16px monospace';
          ctx.fillText(`${it.pct >= 0 ? '+' : ''}${Number(it.pct).toFixed(2)}%`, ix + 10, iy + 80);

          ctx.fillStyle = th.muted;
          ctx.font = '500 12px monospace';
          ctx.fillText(`${zh ? '振' : 'A'}${Number(it.amp || 0).toFixed(1)}% · ${Math.round(it.amountYi || 0)}亿`, ix + 10, iy + 102);
        });
        y = blockTop + estimateBlockHeight('live_gauge') + dynamicGap;
      }

      else if (blockId === 'retail_checklist') {
        y = drawSectionHeader(ctx, th, numStr, zh ? '普通股民交易日三阶段「防量化收割」红绿灯' : 'Retail 3-Phase Daily Anti-Quant Checklist', zh ? '盘前 · 盘中 · 尾盘' : 'Pre · Intraday · Close', padX, y, innerW);
        const list = d.retailChecklist || [];
        list.forEach((c, ci) => {
          const cy = y + ci * 102;
          drawRoundRect(ctx, padX, cy, innerW, 90, 7);
          ctx.fillStyle = th.card; ctx.fill();
          ctx.strokeStyle = th.border; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = th.accent; ctx.fillRect(padX, cy, 6, 90);

          ctx.fillStyle = th.ink;
          ctx.font = '800 18px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(zh ? c.phaseZh : c.phaseEn, padX + 20, cy + 28);

          ctx.fillStyle = th.safe;
          ctx.font = '600 15.5px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, `✓ ${zh ? '该做：' : 'DO: '}${zh ? c.doZh : c.doEn}`, padX + 20, cy + 54, innerW - 36, 20, 1);

          ctx.fillStyle = th.danger;
          drawWrapText(ctx, `✕ ${zh ? '禁做：' : 'DON’T: '}${zh ? c.dontZh : c.dontEn}`, padX + 20, cy + 78, innerW - 36, 20, 1);
        });
        y = blockTop + estimateBlockHeight('retail_checklist') + dynamicGap;
      }

      else if (blockId === 'micro_traps') {
        y = drawSectionHeader(ctx, th, numStr, zh ? '量化六大经典盘口陷阱识别与防收割动作' : '6 Classic Quant Microstructure Traps', zh ? '盘中遇到立刻暂停冲动下单' : 'Pause on these cues', padX, y, innerW);
        const sigs = d.microSignals || [];
        const cw = (innerW - 20) / 2;
        sigs.slice(0, 6).forEach((m, mi) => {
          const col = mi % 2, row = Math.floor(mi / 2);
          const x = padX + col * (cw + 20);
          const my = y + row * 136;
          drawRoundRect(ctx, x, my, cw, 124, 7);
          ctx.fillStyle = th.card; ctx.fill();
          ctx.strokeStyle = th.border; ctx.lineWidth = 1.2; ctx.stroke();

          ctx.fillStyle = th.danger;
          ctx.font = '700 13.5px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(`[${zh ? m.tagZh : m.tagEn}]`, x + 16, my + 26);

          ctx.fillStyle = th.ink;
          ctx.font = '700 17px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? m.titleZh : m.titleEn, x + 98, my + 26, cw - 112, 20, 1);

          ctx.fillStyle = th.muted;
          ctx.font = '500 14.5px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? m.symptomZh : m.symptomEn, x + 16, my + 56, cw - 30, 20, 2);

          ctx.fillStyle = th.accent;
          ctx.font = '700 14.5px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, `→ ${zh ? m.actionZh : m.actionEn}`, x + 16, my + 102, cw - 30, 19, 1);
        });
        y = blockTop + estimateBlockHeight('micro_traps') + dynamicGap;
      }

      else if (blockId === 'stock_diag') {
        if (!state.scanner.result) runLocalStockDiagnose();
        const res = state.scanner.result;
        y = drawSectionHeader(ctx, th, numStr, zh ? '当前自检标的「量化陷阱暴露度」诊断书' : 'Stock Quant-Trap Exposure Diagnosis', `${res.name} (${res.ticker})`, padX, y, innerW);
        drawRoundRect(ctx, padX, y, innerW, 272, 8);
        ctx.fillStyle = th.card; ctx.fill();
        ctx.strokeStyle = th.border; ctx.lineWidth = 1.5; ctx.stroke();

        const rCol = res.riskLevel === 'extreme' ? th.danger : (res.riskLevel === 'high' ? th.warn : (res.riskLevel === 'medium' ? th.accent : th.safe));
        ctx.fillStyle = rCol; ctx.fillRect(padX, y, 7, 272);

        const shownExp = Math.round(res.exposureScore * animGrow);
        ctx.fillStyle = rCol;
        ctx.font = '800 58px Georgia, serif';
        ctx.fillText(String(shownExp), padX + 28, y + 78);

        ctx.fillStyle = th.ink;
        ctx.font = '800 22px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(`${res.name} · ${zh ? res.verdictZh : res.verdictEn}`, padX + 122, y + 48);

        ctx.fillStyle = th.muted;
        ctx.font = '500 15.5px monospace';
        ctx.fillText(`${zh ? '市值' : 'Cap'} ${res.metrics.marketCapYi}亿  |  ${zh ? '换手' : 'Turn'} ${res.metrics.turnoverPct}%  |  ${zh ? '振幅' : 'Amp'} ${res.metrics.ampPct}%  |  ${zh ? '涨跌' : 'Chg'} ${res.metrics.dayPct >= 0 ? '+' : ''}${res.metrics.dayPct}%`, padX + 122, y + 78);

        // 4 factor bars
        const fw = (innerW - 76) / 2;
        (res.factors || []).forEach((f, fi) => {
          const fx = padX + 28 + (fi % 2) * (fw + 24);
          const fy = y + 106 + Math.floor(fi / 2) * 34;
          const pct = clamp(f.score / Math.max(1, f.max), 0, 1) * animGrow;
          ctx.fillStyle = th.muted;
          ctx.font = '600 14px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(`${zh ? f.labelZh : f.labelEn} (${f.score}/${f.max})`, fx, fy);
          ctx.fillStyle = th.cardAlt; ctx.fillRect(fx, fy + 8, fw, 9);
          ctx.fillStyle = pct >= 0.72 ? th.danger : (pct >= 0.5 ? th.warn : th.safe);
          ctx.fillRect(fx, fy + 8, fw * pct, 9);
        });

        // Counter actions
        const actY = y + 186;
        ctx.fillStyle = th.accent;
        ctx.font = '700 15px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(zh ? '核心防御建议：' : 'Key Counter-Actions:', padX + 28, actY);
        ctx.fillStyle = th.ink;
        ctx.font = '500 15px -apple-system, "PingFang SC", sans-serif';
        (res.counterActions || []).slice(0, 2).forEach((a, ai) => {
          drawWrapText(ctx, `${ai + 1}. ${zh ? a.zh : a.en}`, padX + 28, actY + 26 + ai * 26, innerW - 56, 22, 1);
        });
        y = blockTop + estimateBlockHeight('stock_diag') + dynamicGap;
      }

      else if (blockId === 'grid_sandbox') {
        if (!state.gridSim) runLocalGridSim();
        const sim = state.gridSim;
        const p = sim.params, sm = sim.summary;
        y = drawSectionHeader(ctx, th, numStr, zh ? 'ETF 区间网格「防击穿」参数测算卡' : 'Bounded ETF Grid Anti-Breakdown Parameters', `${zh ? '安全评级' : 'Grade'} ${sm.safetyGrade}`, padX, y, innerW);
        const cards = [
          { lbl: zh ? '网格资金 / 总资产占比' : 'Grid / Portfolio', val: `¥${(p.capital / 10000).toFixed(1)}万 (${sm.allocationRatioPct}%)`, tone: sm.allocationRatioPct > 30 ? th.warn : th.safe },
          { lbl: zh ? '运行区间 & 格数' : 'Bounds & Count', val: `${p.lowerPrice}–${p.upperPrice} (${p.gridCount}格)`, tone: th.accent },
          { lbl: zh ? '单格间距 → 扣费净利' : 'Step → Net/Grid', val: `${sm.gridStepPct}% → ${sm.netProfitPerGridPct}%`, tone: th.accent },
          { lbl: zh ? '硬止损价 / 最大可控亏' : 'Hard Stop / Max Loss', val: `${sm.hardStopPrice} (-¥${sm.maxLossAtHardStopYuan.toLocaleString()})`, tone: th.danger }
        ];
        const cw = (innerW - 20) / 2;
        cards.forEach((c, ci) => {
          const x = padX + (ci % 2) * (cw + 20);
          const cy = y + Math.floor(ci / 2) * 90;
          drawRoundRect(ctx, x, cy, cw, 78, 7);
          ctx.fillStyle = th.card; ctx.fill();
          ctx.strokeStyle = th.border; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = c.tone; ctx.fillRect(x, cy, 5, 78);
          ctx.fillStyle = th.muted; ctx.font = '600 14.5px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(c.lbl, x + 16, cy + 28);
          ctx.fillStyle = th.ink; ctx.font = '800 23px monospace';
          ctx.fillText(c.val, x + 16, cy + 60);
        });
        const warn0 = sim.warnings?.[0];
        if (warn0) {
          drawRoundRect(ctx, padX, y + 188, innerW, 64, 6);
          ctx.fillStyle = th.accentSoft; ctx.fill();
          ctx.fillStyle = th.ink; ctx.font = '600 15.5px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, `${zh ? '风控结论：' : 'Risk Check: '}${zh ? warn0.zh : warn0.en}`, padX + 18, y + 216, innerW - 36, 22, 2);
        }
        y = blockTop + estimateBlockHeight('grid_sandbox') + dynamicGap;
      }

      else if (blockId === 'principles') {
        y = drawSectionHeader(ctx, th, numStr, zh ? '普通人应对量化的四大「反脆弱」结构原则' : '4 Anti-Fragile Retail Defense Principles', zh ? '用周期与仓位自由赢回赔率' : 'Horizon & Cash Optionality', padX, y, innerW);
        const cw = (innerW - 20) / 2;
        (d.defensePrinciples || []).slice(0, 4).forEach((p, pi) => {
          const x = padX + (pi % 2) * (cw + 20);
          const py = y + Math.floor(pi / 2) * 126;
          drawRoundRect(ctx, x, py, cw, 112, 7);
          ctx.fillStyle = th.card; ctx.fill();
          ctx.strokeStyle = th.border; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = th.accent; ctx.fillRect(x, py, 5, 112);

          ctx.font = '800 24px Georgia, serif';
          ctx.fillText(p.num, x + 16, py + 34);
          ctx.fillStyle = th.ink;
          ctx.font = '700 18px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(zh ? p.titleZh : p.titleEn, x + 56, py + 33);
          ctx.fillStyle = th.muted;
          ctx.font = '500 15px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? p.summaryZh : p.summaryEn, x + 16, py + 62, cw - 30, 21, 2);
        });
        y = blockTop + estimateBlockHeight('principles') + dynamicGap;
      }

      else if (blockId === 'scale_chart') {
        y = drawSectionHeader(ctx, th, numStr, zh ? '2020–2026Q3 中国量化私募/公募规模与百亿家数' : '2020–2026Q3 China Quant AUM & ¥10B+ Count', zh ? '柱状：万亿规模 · 折线：百亿私募家数' : 'Bars: ¥T AUM · Line: ¥10B+ Count', padX, y, innerW);
        drawRoundRect(ctx, padX, y, innerW, 306, 8);
        ctx.fillStyle = th.card; ctx.fill();
        ctx.strokeStyle = th.border; ctx.lineWidth = 1.2; ctx.stroke();

        const tl = d.scaleTimeline || [];
        const cx0 = padX + 58, cy0 = y + 36, cw = innerW - 96, ch = 216;
        const maxAum = 2600, maxCnt = 85;
        const stepX = cw / Math.max(1, tl.length);

        [0, 0.25, 0.5, 0.75, 1].forEach((f) => {
          const gy = cy0 + ch * (1 - f);
          ctx.strokeStyle = th.border; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(cx0, gy); ctx.lineTo(cx0 + cw, gy); ctx.stroke();
          ctx.fillStyle = th.muted; ctx.font = '500 13px monospace';
          ctx.fillText(`${(maxAum * f / 1000).toFixed(1)}T`, padX + 12, gy + 4);
        });

        const pts = [];
        tl.forEach((item, ti) => {
          const bx = cx0 + stepX * ti + stepX * 0.5;
          const bw = Math.min(54, stepX * 0.44);
          const pH = (item.privateStockQuantBn / maxAum) * ch * animGrow;
          const uH = (item.publicQuantBn / maxAum) * ch * animGrow;
          const yP = cy0 + ch - pH;
          const yU = yP - uH;

          ctx.fillStyle = th.strong;
          ctx.fillRect(bx - bw / 2, yP, bw, pH);
          ctx.fillStyle = th.accent;
          ctx.fillRect(bx - bw / 2, yU, bw, uH);

          ctx.fillStyle = th.ink;
          ctx.font = '700 13px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${((item.privateStockQuantBn + item.publicQuantBn) / 1000).toFixed(2)}T`, bx, Math.max(cy0 + 12, yU - 6));
          ctx.fillStyle = th.muted;
          ctx.font = '600 14px monospace';
          ctx.fillText(item.year, bx, cy0 + ch + 24);
          ctx.textAlign = 'left';

          const ly = cy0 + ch - (item.hundredBnCount / maxCnt) * ch * animGrow;
          pts.push([bx, ly, item.hundredBnCount]);
        });

        if (pts.length > 1) {
          ctx.beginPath();
          pts.forEach(([px, py], pi) => { if (pi === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py); });
          ctx.strokeStyle = th.danger; ctx.lineWidth = 3; ctx.stroke();
          pts.forEach(([px, py, cnt]) => {
            ctx.beginPath(); ctx.arc(px, py, 5.5, 0, Math.PI * 2);
            ctx.fillStyle = th.danger; ctx.fill();
            ctx.fillStyle = th.danger; ctx.font = '700 12.5px monospace';
            ctx.fillText(`${cnt}家`, px + 8, py - 4);
          });
        }
        y = blockTop + estimateBlockHeight('scale_chart') + dynamicGap;
      }

      else if (blockId === 'global_lhb') {
        y = drawSectionHeader(ctx, th, numStr, zh ? '全球程序化占比对比与龙虎榜席位结构迁移' : 'Global Programmatic Share & LHB Shift', zh ? '2023 → 2026 资金机构化' : '2023 → 2026 Institutionalization', padX, y, innerW);
        // Left: Global comparison bars; Right: LHB table
        const halfW = (innerW - 22) / 2;
        drawRoundRect(ctx, padX, y, halfW, 354, 8);
        ctx.fillStyle = th.card; ctx.fill();
        ctx.strokeStyle = th.border; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = th.ink; ctx.font = '700 17px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(zh ? '全球股市程序化交易占比' : 'Global Programmatic Share', padX + 18, y + 32);

        (d.globalComparison || []).forEach((g, gi) => {
          const gy = y + 66 + gi * 70;
          ctx.fillStyle = th.ink; ctx.font = '700 15px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(zh ? g.marketZh : g.marketEn, padX + 18, gy);
          ctx.fillStyle = th.accent; ctx.font = '800 15px monospace';
          const lbl = `${g.quantSharePct}% (${zh ? '高频' : 'HFT'} ${g.hftSharePct}%)`;
          ctx.fillText(lbl, padX + halfW - ctx.measureText(lbl).width - 18, gy);

          ctx.fillStyle = th.cardAlt; ctx.fillRect(padX + 18, gy + 10, halfW - 36, 12);
          ctx.fillStyle = g.marketZh.includes('中小') ? th.danger : (g.marketZh.includes('A股') ? th.accent : th.strong);
          ctx.fillRect(padX + 18, gy + 10, (halfW - 36) * (g.quantSharePct / 100) * animGrow, 12);

          ctx.fillStyle = th.muted; ctx.font = '500 13px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? g.noteZh : g.noteEn, padX + 18, gy + 40, halfW - 36, 17, 1);
        });

        const rx = padX + halfW + 22;
        drawRoundRect(ctx, rx, y, halfW, 354, 8);
        ctx.fillStyle = th.card; ctx.fill();
        ctx.strokeStyle = th.border; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = th.ink; ctx.font = '700 17px -apple-system, "PingFang SC", sans-serif';
        ctx.fillText(zh ? '龙虎榜资金结构迁移 (2023→2026)' : 'LHB Capital Migration (2023→2026)', rx + 18, y + 32);

        (d.lhbStructure || []).forEach((r, ri) => {
          const ry = y + 64 + ri * 70;
          ctx.fillStyle = th.ink; ctx.font = '700 14.5px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? r.categoryZh : r.categoryEn, rx + 18, ry, halfW - 140, 18, 1);
          const delta = r1(r.share2026 - r.share2023);
          ctx.fillStyle = delta >= 0 ? th.danger : th.safe;
          ctx.font = '800 14.5px monospace';
          const dStr = `${r.share2023}%→${r.share2026}%`;
          ctx.fillText(dStr, rx + halfW - ctx.measureText(dStr).width - 18, ry);
          ctx.fillStyle = th.muted; ctx.font = '500 13px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? r.trendZh : r.trendEn, rx + 18, ry + 24, halfW - 36, 18, 2);
        });
        y = blockTop + estimateBlockHeight('global_lhb') + dynamicGap;
      }

      else if (blockId === 'strategies') {
        y = drawSectionHeader(ctx, th, numStr, zh ? 'A 股五大量化策略机制、散户痛点与反制对照' : '5 Quant Strategies & Retail Countermeasures', zh ? '专业对手盘解剖' : 'Counterparty Anatomy', padX, y, innerW);
        (d.strategies || []).slice(0, 5).forEach((s, si) => {
          const sy = y + si * 94;
          drawRoundRect(ctx, padX, sy, innerW, 84, 7);
          ctx.fillStyle = th.card; ctx.fill();
          ctx.strokeStyle = th.border; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = s.retailImpactScore >= 85 ? th.danger : th.accent;
          ctx.fillRect(padX, sy, 6, 84);

          ctx.fillStyle = th.ink; ctx.font = '800 17.5px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(`${zh ? s.nameZh : s.nameEn}  ·  ${zh ? s.holdingHorizonZh : s.holdingHorizonEn}`, padX + 20, sy + 26);

          ctx.fillStyle = th.danger; ctx.font = '700 14px monospace';
          const impLbl = `${zh ? '冲击' : 'Impact'} ${s.retailImpactScore}`;
          ctx.fillText(impLbl, padX + innerW - ctx.measureText(impLbl).width - 18, sy + 26);

          ctx.fillStyle = th.muted; ctx.font = '500 14.5px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, `${zh ? '机制：' : 'Logic: '}${zh ? s.mechanismZh : s.mechanismEn}`, padX + 20, sy + 50, innerW - 36, 18, 1);

          ctx.fillStyle = th.accent; ctx.font = '600 14.5px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, `${zh ? '应对：' : 'Defense: '}${zh ? s.counterZh : s.counterEn}`, padX + 20, sy + 73, innerW - 36, 18, 1);
        });
        y = blockTop + estimateBlockHeight('strategies') + dynamicGap;
      }

      else if (blockId === 'regulations') {
        y = drawSectionHeader(ctx, th, numStr, zh ? '2024–2026 程序化监管红线与四类重点监控行为' : '2024–2026 Rules, HFT Redlines & Monitored Acts', '≥300/s · ≥20,000/day', padX, y, innerW);
        const reg = d.regulations || {};
        // 4 timeline boxes
        const tw = (innerW - 36) / 4;
        (reg.timeline || []).slice(0, 4).forEach((t, ti) => {
          const tx = padX + ti * (tw + 12);
          drawRoundRect(ctx, tx, y, tw, 134, 7);
          ctx.fillStyle = th.card; ctx.fill();
          ctx.strokeStyle = th.border; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = th.accent; ctx.fillRect(tx, y, tw, 4);
          ctx.font = '800 14px monospace'; ctx.fillText(t.date, tx + 12, y + 26);
          ctx.fillStyle = th.ink; ctx.font = '700 15.5px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? t.titleZh : t.titleEn, tx + 12, y + 50, tw - 24, 19, 1);
          ctx.fillStyle = th.muted; ctx.font = '500 13px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? t.detailZh : t.detailEn, tx + 12, y + 74, tw - 24, 18, 3);
        });
        // 4 abnormal behaviors
        const aw = (innerW - 20) / 2;
        (reg.abnormalBehaviors || []).slice(0, 4).forEach((a, ai) => {
          const ax = padX + (ai % 2) * (aw + 20);
          const ay = y + 152 + Math.floor(ai / 2) * 86;
          drawRoundRect(ctx, ax, ay, aw, 74, 7);
          ctx.fillStyle = th.card; ctx.fill();
          ctx.strokeStyle = th.border; ctx.lineWidth = 1.2; ctx.stroke();
          ctx.fillStyle = th.danger; ctx.font = '800 15px monospace';
          ctx.fillText(a.code, ax + 14, ay + 28);
          ctx.fillStyle = th.ink; ctx.font = '700 16px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(zh ? a.nameZh : a.nameEn, ax + 44, ay + 28);
          ctx.fillStyle = th.muted; ctx.font = '500 13.5px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? a.descZh : a.descEn, ax + 14, ay + 52, aw - 28, 18, 1);
        });
        y = blockTop + estimateBlockHeight('regulations') + dynamicGap;
      }

      else if (blockId === 'pro_insights') {
        y = drawSectionHeader(ctx, th, numStr, zh ? '专业 / 量化进阶用户核心风控参数与合规模板' : 'Pro Quant Risk Parameters & Compliance Guardrails', zh ? '高价值进阶情报' : 'High-Value Pro Intel', padX, y, innerW);
        const cw = (innerW - 20) / 2;
        (d.proInsights || []).slice(0, 4).forEach((p, pi) => {
          const x = padX + (pi % 2) * (cw + 20);
          const py = y + Math.floor(pi / 2) * 184;
          drawRoundRect(ctx, x, py, cw, 170, 8);
          ctx.fillStyle = th.card; ctx.fill();
          ctx.strokeStyle = th.border; ctx.lineWidth = 1.3; ctx.stroke();
          ctx.fillStyle = th.accent; ctx.fillRect(x, py, cw, 4);

          ctx.font = '700 13.5px monospace';
          ctx.fillText(`${zh ? p.tagZh : p.tagEn}  |  ${zh ? p.metricZh : p.metricEn}`, x + 16, py + 28);
          ctx.fillStyle = th.ink; ctx.font = '800 17.5px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? p.titleZh : p.titleEn, x + 16, py + 56, cw - 32, 22, 1);
          ctx.fillStyle = th.muted; ctx.font = '500 14px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, zh ? p.detailZh : p.detailEn, x + 16, py + 84, cw - 32, 19, 2);
          ctx.fillStyle = th.safe; ctx.font = '700 14px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, `→ ${zh ? p.actionZh : p.actionEn}`, x + 16, py + 132, cw - 32, 19, 2);
        });
        y = blockTop + estimateBlockHeight('pro_insights') + dynamicGap;
      }

      else if (blockId === 'tools') {
        y = drawSectionHeader(ctx, th, numStr, zh ? '工具平权：条件单 vs ETF 网格 vs Ptrade vs QMT' : 'Automation Tools: Conditional Orders vs Ptrade vs QMT', zh ? '按资金体量选型' : 'Tiered Selection', padX, y, innerW);
        (d.retailTools || []).slice(0, 4).forEach((t, ti) => {
          const ty = y + ti * 76;
          drawRoundRect(ctx, padX, ty, innerW, 66, 6);
          ctx.fillStyle = th.card; ctx.fill();
          ctx.strokeStyle = th.border; ctx.lineWidth = 1.1; ctx.stroke();

          ctx.fillStyle = th.ink; ctx.font = '800 16.5px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(zh ? t.nameZh : t.nameEn, padX + 16, ty + 26);

          ctx.fillStyle = th.accent; ctx.font = '700 14px monospace';
          const meta = `${zh ? t.thresholdZh : t.thresholdEn} · ${zh ? t.codingZh : t.codingEn}`;
          ctx.fillText(meta, padX + innerW - ctx.measureText(meta).width - 16, ty + 26);

          ctx.fillStyle = th.muted; ctx.font = '500 14px -apple-system, "PingFang SC", sans-serif';
          drawWrapText(ctx, `${zh ? '适用：' : 'Fit: '}${zh ? t.bestForZh : t.bestForEn}  |  ⚠ ${zh ? t.cautionZh : t.cautionEn}`, padX + 16, ty + 51, innerW - 32, 18, 1);
        });
        y = blockTop + estimateBlockHeight('tools') + dynamicGap;
      }

      if (blockId === 'top10_quant') {
        const y0 = drawSectionHeader(ctx, th, numStr, zh ? 'A 股量化交易活跃度 Top 10 实时监测榜' : 'Live A-Share Quant Activity Top 10', state.top10?.fetchedAt || (zh ? '换手·振幅·成交密度模型' : 'Live Activity Model'), padX, y, innerW);
        const rows = (state.top10?.hotTop10 || []).slice(0, 10);
        const colW = (innerW - 18) / 2;
        const rowH = 62;
        if (!rows.length) {
          drawRoundRect(ctx, padX, y0, innerW, 110, 10);
          ctx.fillStyle = th.card; ctx.fill(); ctx.strokeStyle = th.border; ctx.stroke();
          ctx.fillStyle = th.muted; ctx.font = '600 17px -apple-system, "PingFang SC", sans-serif';
          ctx.fillText(zh ? '正在拉取全市场量化活跃样本实时排行，刷新榜单后即可同步渲染。' : 'Loading live Top 10 quant activity ranking...', padX + 20, y0 + 60);
        } else {
          rows.forEach((r, idx) => {
            const c = idx >= 5 ? 1 : 0;
            const row = idx % 5;
            const rx = padX + c * (colW + 18);
            const ry = y0 + row * (rowH + 10);
            drawRoundRect(ctx, rx, ry, colW, rowH, 8);
            ctx.fillStyle = th.card; ctx.fill();
            ctx.strokeStyle = th.border; ctx.lineWidth = 1.2; ctx.stroke();
            ctx.fillStyle = r.rank <= 3 ? th.danger : th.accent;
            ctx.fillRect(rx, ry, 5, rowH);

            ctx.fillStyle = r.rank <= 3 ? th.danger : th.accent;
            ctx.font = '800 17px monospace';
            ctx.fillText(`#${r.rank}`, rx + 14, ry + 26);

            ctx.fillStyle = th.ink;
            ctx.font = '800 18px -apple-system, "PingFang SC", sans-serif';
            ctx.fillText(`${r.name}`, rx + 50, ry + 26);

            ctx.fillStyle = th.muted;
            ctx.font = '600 13px monospace';
            ctx.fillText(`${r.code6} · ${r.sector}`, rx + 50, ry + 48);

            ctx.textAlign = 'right';
            ctx.fillStyle = r.color || th.danger;
            ctx.font = '800 18px monospace';
            ctx.fillText(`${r.activityScore}分`, rx + colW - 14, ry + 26);
            ctx.fillStyle = th.muted;
            ctx.font = '600 13px monospace';
            ctx.fillText(`换手${r.turnoverPct}% · 振幅${r.amp}%`, rx + colW - 14, ry + 48);
            ctx.textAlign = 'left';
          });
        }
        y = blockTop + estimateBlockHeight('top10_quant') + dynamicGap;
      }
    });

    // Footer compliance bar (strictly non-overlapping vertical rhythm)
    const fy = totalH - footerH + 10;
    ctx.fillStyle = th.border;
    ctx.fillRect(padX, fy, innerW, 1.5);
    ctx.fillStyle = th.muted;
    ctx.font = '500 13.5px -apple-system, "PingFang SC", sans-serif';
    drawWrapText(ctx, zh ? (d.meta?.sourcesZh || '') : (d.meta?.sourcesEn || ''), padX, fy + 22, innerW, 18, 1);
    drawWrapText(ctx, zh ? (d.meta?.disclaimerZh || '') : (d.meta?.disclaimerEn || ''), padX, fy + 44, innerW, 18, 1);

    ctx.fillStyle = th.accent;
    ctx.font = '700 15px monospace';
    const footLeft = pageSpec && pageSpec.totalPages > 1
      ? `FINHUB.DAVYLAB  ·  QUANT DEFENSE PACK  ·  PAGE ${pageSpec.pageIndex + 1}/${pageSpec.totalPages}`
      : `FINHUB.DAVYLAB  ·  QUANT DEFENSE STUDIO  ${isAnimated ? `· LIVE TELEMETRY ${Math.round(pulseAlpha * 100)}%` : ''}`;
    ctx.fillText(footLeft, padX, totalH - 32);

    return off;
  }

  function renderSlide169Canvas(cfg, pageBlocks, pageIndex, totalPages, progress = 1) {
    const th = POSTER_THEMES[cfg.theme] || POSTER_THEMES.paper;
    const DPR = 2;
    const W = 1600, H = 900;
    const out = document.createElement('canvas');
    out.width = W * DPR;
    out.height = H * DPR;
    const ctx = out.getContext('2d');
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = th.border;
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, W - 40, H - 40);

    // Slide Masthead
    ctx.fillStyle = th.accent;
    ctx.font = '700 16px monospace';
    ctx.fillText(`FINHUB · QUANT DEFENSE SLIDE DECK  |  SLIDE ${String(pageIndex + 1).padStart(2, '0')} / ${String(totalPages).padStart(2, '0')}`, 46, 56);
    const headline = (cfg.customTitle || '').trim() || '中国 A 股量化生态与普通人防御实战图鉴';
    ctx.fillStyle = th.ink;
    ctx.font = '800 32px "Noto Serif SC", Georgia, serif';
    ctx.fillText(headline, 46, 98);

    // Render each block cleanly into its own offscreen card strip and compose side-by-side in 16:9
    const cols = pageBlocks.length;
    const padX = 46, gap = 28;
    const colW = (W - padX * 2 - gap * (cols - 1)) / cols;
    const bodyTop = 118, bodyH = H - bodyTop - 52;

    pageBlocks.forEach((bId, idx) => {
      const miniCfg = { ...cfg, blocks: [bId] };
      const single = renderModularDossierCanvas(miniCfg, progress, false, { blocks: [bId], pageIndex, totalPages, fixedH: null });
      // Crop out just the block body region (skip masthead & footer) at 2x coordinates
      const srcY = 216 * 2;
      const srcH = Math.max(200, single.height - (216 + 122) * 2);
      const scale = Math.min(colW / (single.width / 2), bodyH / (srcH / 2));
      const dw = (single.width / 2) * scale;
      const dh = (srcH / 2) * scale;
      const dx = padX + idx * (colW + gap) + (colW - dw) / 2;
      const dy = bodyTop + (bodyH - dh) / 2;
      ctx.drawImage(single, 0, srcY, single.width, srcH, dx, dy, dw, dh);
    });

    const live169 = state.data?.live || state.data?.fallbackLiveSnapshot || {};
    const slideDate = live169.isLive && (live169.fetchedAt || live169.tradeDate)
      ? (live169.fetchedAt || live169.tradeDate)
      : (state.top10?.isLive && state.top10?.fetchedAt
        ? state.top10.fetchedAt
        : (live169.tradeDate || state.data?.meta?.updatedAt || ''));
    ctx.fillStyle = th.accent;
    ctx.font = '700 14px monospace';
    ctx.fillText(`FINHUB.DAVYLAB · 16:9 HD PRESENTATION PACK${slideDate ? ` · ${slideDate}` : ''} · ${pageIndex + 1}/${totalPages}`, 46, H - 28);
    return out;
  }

  function drawStudioFrameToCanvas(targetCanvas, cfg, progress = 1, pageIndexOverride = null) {
    if (!state.data || !targetCanvas) return;
    const isDynamic = cfg.mode === 'dynamic';
    const fmt = POSTER_FORMATS[cfg.format] || POSTER_FORMATS.social_34;
    const th = POSTER_THEMES[cfg.theme] || POSTER_THEMES.paper;
    const zh = isZh();

    if (!isDynamic) {
      const pages = planStudioPages(cfg);
      const pIdx = clamp(pageIndexOverride != null ? pageIndexOverride : (state.studioPageIndex || 0), 0, pages.length - 1);
      const pageBlocks = pages[pIdx];

      let rendered;
      if (cfg.format === 'auto_long') {
        rendered = renderModularDossierCanvas(cfg, 1, false, null);
      } else if (cfg.format === 'slide_169') {
        rendered = renderSlide169Canvas(cfg, pageBlocks, pIdx, pages.length, 1);
      } else {
        rendered = renderModularDossierCanvas(cfg, 1, false, {
          blocks: pageBlocks,
          pageIndex: pIdx,
          totalPages: pages.length,
          fixedH: fmt.h || 1440
        });
      }
      targetCanvas.width = rendered.width;
      targetCanvas.height = rendered.height;
      const ctx = targetCanvas.getContext('2d');
      ctx.drawImage(rendered, 0, 0);
      return;
    }

    // Dynamic Motion Mode: Smooth cinematic camera pan across full 2x dossier + kinetic HUD overlays
    const dossier = renderModularDossierCanvas(cfg, progress, true, null);
    const outW = fmt.w || 1080;
    const outH = fmt.h || 1920;
    targetCanvas.width = outW;
    targetCanvas.height = outH;
    const ctx = targetCanvas.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, outW, outH);

    const scaleX = outW / dossier.width;
    const scaledH = dossier.height * scaleX;
    const hudFooterH = 54;
    const viewH = outH - hudFooterH;
    const maxScroll = Math.max(0, scaledH - viewH);

    let scrollT = 0;
    if (progress > 0.14) {
      scrollT = easeInOutQuad(clamp((progress - 0.14) / 0.74, 0, 1));
    }
    const scrollY = maxScroll * scrollT;

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, outW, viewH);
    ctx.clip();
    ctx.drawImage(dossier, 0, -scrollY, outW, scaledH);

    const scanY = ((progress * 2.6) % 1) * viewH;
    const grad = ctx.createLinearGradient(0, scanY - 48, 0, scanY + 6);
    grad.addColorStop(0, 'rgba(0,0,0,0)');
    grad.addColorStop(1, th.isDark ? 'rgba(56,189,248,0.16)' : 'rgba(180,130,42,0.11)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, scanY - 48, outW, 54);
    ctx.fillStyle = th.accent;
    ctx.globalAlpha = 0.55;
    ctx.fillRect(0, scanY, outW, 2);
    ctx.restore();

    ctx.fillStyle = th.bannerBg;
    ctx.fillRect(0, viewH, outW, hudFooterH);
    ctx.fillStyle = th.accent;
    ctx.fillRect(0, viewH, outW * clamp(progress, 0, 1), 3.5);

    const pulseDot = 0.45 + 0.55 * Math.abs(Math.sin(progress * Math.PI * 10));
    ctx.beginPath();
    ctx.arc(28, viewH + 28, 5.5, 0, Math.PI * 2);
    ctx.fillStyle = th.danger;
    ctx.globalAlpha = pulseDot;
    ctx.fill();
    ctx.globalAlpha = 1;

    ctx.fillStyle = th.bannerInk;
    ctx.font = '700 15px monospace';
    const pctStr = `${Math.round(progress * 100)}%`;
    ctx.fillText(`LIVE MOTION BRIEF  ·  ${cfg.blocks.length} MODULES  ·  ${pctStr}`, 44, viewH + 33);

    ctx.fillStyle = th.bannerSub;
    ctx.font = '600 14px -apple-system, "PingFang SC", sans-serif';
    const rightTag = zh ? 'FinHub 量化防御动态图鉴' : 'FinHub Quant Defense Motion';
    ctx.fillText(rightTag, outW - ctx.measureText(rightTag).width - 24, viewH + 33);
  }

  // ==================== PREVIEW STUDIO MODAL UI & LIFECYCLE ====================
  function stopMotionLoop() {
    if (state.motionRafId) {
      cancelAnimationFrame(state.motionRafId);
      state.motionRafId = 0;
    }
    state.motionLastTs = 0;
  }

  function startMotionLoop() {
    stopMotionLoop();
    if (!state.studioOpen || state.studio.mode !== 'dynamic' || !state.motionPlaying) return;
    const step = (ts) => {
      if (!state.studioOpen || state.studio.mode !== 'dynamic' || !state.motionPlaying) {
        state.motionRafId = 0;
        return;
      }
      if (!state.motionLastTs) state.motionLastTs = ts;
      const dt = (ts - state.motionLastTs) / 1000;
      state.motionLastTs = ts;
      const dur = Math.max(6, Number(state.studio.durationSec) || 15);
      state.motionProgress = (state.motionProgress + dt / dur) % 1;
      const canvas = document.getElementById('fhqd-preview-canvas');
      if (canvas) drawStudioFrameToCanvas(canvas, state.studio, state.motionProgress);
      const slider = document.getElementById('fhqd-motion-slider');
      if (slider) slider.value = String(Math.round(state.motionProgress * 1000));
      const pctEl = document.getElementById('fhqd-motion-pct');
      if (pctEl) pctEl.textContent = `${Math.round(state.motionProgress * 100)}%`;
      state.motionRafId = requestAnimationFrame(step);
    };
    state.motionRafId = requestAnimationFrame(step);
  }

  function renderStudioPreview() {
    const canvas = document.getElementById('fhqd-preview-canvas');
    if (!canvas || !state.data) return;
    drawStudioFrameToCanvas(canvas, state.studio, state.studio.mode === 'dynamic' ? state.motionProgress : 1);
    const dimEl = document.getElementById('fhqd-preview-dims');
    if (dimEl) {
      dimEl.textContent = `${canvas.width} × ${canvas.height}px · ${state.studio.blocks.length}/${STUDIO_BLOCKS.length} ${isZh() ? '模块' : 'blocks'}`;
    }
  }

  function renderStudioModal() {
    let modalWrap = document.getElementById('fhqd-poster-modal-host');
    if (!state.studioOpen) {
      stopMotionLoop();
      if (modalWrap) modalWrap.remove();
      return;
    }
    if (!modalWrap) {
      modalWrap = document.createElement('div');
      modalWrap.id = 'fhqd-poster-modal-host';
      document.body.appendChild(modalWrap);
    }

    const zh = isZh();
    const cfg = state.studio;
    const selectedSet = new Set(cfg.blocks || []);

    const audienceBtns = Object.entries(AUDIENCE_PRESETS).map(([k, p]) =>
      `<button type="button" class="fhqd-pill-btn ${cfg.audience === k ? 'active' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.applyStudioAudience('${k}')">${esc(zh ? p.zh : p.en)}</button>`
    ).join('');

    const themeBtns = Object.entries(POSTER_THEMES).map(([k, t]) =>
      `<button type="button" class="fhqd-pill-btn ${cfg.theme === k ? 'active' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.updateStudioField('theme','${k}')">${esc(zh ? t.zh : t.en)}</button>`
    ).join('');

    const formatBtns = Object.entries(POSTER_FORMATS).map(([k, f]) =>
      `<button type="button" class="fhqd-pill-btn ${cfg.format === k ? 'active' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.updateStudioField('format','${k}')">${esc(zh ? f.zh : f.en)}</button>`
    ).join('');

    const blockChecks = STUDIO_BLOCKS.map((b) => {
      const checked = selectedSet.has(b.id);
      const tierLabel = b.tier === 'retail' ? (zh ? '普通' : 'Retail') : (b.tier === 'pro' ? (zh ? '专业' : 'Pro') : (zh ? '通用' : 'Core'));
      return `
        <div class="fhqd-block-item ${checked ? 'checked' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.toggleStudioBlock('${b.id}')">
          <div class="fhqd-block-item-left">
            <input type="checkbox" ${checked ? 'checked' : ''} onclick="event.stopPropagation(); window.FinHubQuantDefense && FinHubQuantDefense.toggleStudioBlock('${b.id}')" />
            <span>${esc(zh ? b.zh : b.en)}</span>
          </div>
          <span class="fhqd-tier-tag ${b.tier}">${tierLabel}</span>
        </div>`;
    }).join('');

    const isDyn = cfg.mode === 'dynamic';
    const pages = planStudioPages(cfg);
    if (state.studioPageIndex >= pages.length) state.studioPageIndex = 0;

    modalWrap.innerHTML = `
      <div class="fhqd-modal-backdrop" onclick="if(event.target===this){ window.FinHubQuantDefense && FinHubQuantDefense.closePosterStudio(); }">
        <div class="fhqd-modal" role="dialog" aria-modal="true" aria-label="Quant Poster Studio">
          <div class="fhqd-modal-head">
            <div>
              <h3 class="fhqd-modal-title">🎨 ${zh ? 'A股量化防御海报 · 2× 超清智能分页制片室' : 'Quant Defense Poster · 2× HD Paginated Studio'}</h3>
              <div class="fhqd-panel-sub">${zh ? '按目标尺寸自动重排与智能分页，杜绝 3:4 缩放模糊与截断 · 一键导出完整高清交付包' : 'True aspect-ratio auto-pagination · 2× Retina PNG delivery pack & video'}</div>
            </div>
            <button type="button" class="fhqd-btn" onclick="window.FinHubQuantDefense && FinHubQuantDefense.closePosterStudio()">✕ ${zh ? '关闭' : 'Close'}</button>
          </div>

          <div class="fhqd-modal-body">
            <div class="fhqd-studio-controls">
              <div class="fhqd-ctrl-group">
                <div class="fhqd-ctrl-label"><span>① ${zh ? '用户视角高价值预设' : 'Audience High-Value Preset'}</span></div>
                <div class="fhqd-pill-row">${audienceBtns}</div>
              </div>

              <div class="fhqd-ctrl-group">
                <div class="fhqd-ctrl-label"><span>② ${zh ? '海报形态与动效模式' : 'Static vs Dynamic Mode'}</span></div>
                <div class="fhqd-pill-row">
                  <button type="button" class="fhqd-pill-btn ${!isDyn ? 'active' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.updateStudioField('mode','static')">🖼 ${zh ? '静态高清海报 (PNG)' : 'Static HD (PNG)'}</button>
                  <button type="button" class="fhqd-pill-btn ${isDyn ? 'motion-on' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.updateStudioField('mode','dynamic')">⚡ ${zh ? '动态海报模式 (MP4/GIF)' : 'Dynamic Motion (MP4/GIF)'}</button>
                </div>
                ${isDyn ? `
                <div class="fhqd-pill-row" style="margin-top:4px;">
                  <span style="font-size:11px;color:var(--ink-secondary);align-self:center;">${zh ? '动效时长：' : 'Duration:'}</span>
                  ${[10, 15, 20].map((sec) => `<button type="button" class="fhqd-pill-btn ${Number(cfg.durationSec) === sec ? 'active' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.updateStudioField('durationSec',${sec})">${sec}s</button>`).join('')}
                </div>` : ''}
              </div>

              <div class="fhqd-ctrl-group">
                <div class="fhqd-ctrl-label"><span>③ ${zh ? '视觉风格 & 画幅比例' : 'Theme & Aspect Ratio'}</span></div>
                <div class="fhqd-pill-row">${themeBtns}</div>
                <div class="fhqd-pill-row" style="margin-top:3px;">${formatBtns}</div>
              </div>

              <div class="fhqd-ctrl-group">
                <div class="fhqd-ctrl-label"><span>④ ${zh ? '自定义主标题（选填）' : 'Custom Headline (Optional)'}</span></div>
                <input class="fhqd-input" type="text" value="${esc(cfg.customTitle || '')}" placeholder="${zh ? '留空自动按普通/专业视角生成标题' : 'Leave blank for smart default headline'}"
                  oninput="window.FinHubQuantDefense && FinHubQuantDefense.updateStudioField('customTitle', this.value, true)" />
              </div>

              <div class="fhqd-ctrl-group">
                <div class="fhqd-ctrl-label">
                  <span>⑤ ${zh ? `自由勾选导出信息 (${cfg.blocks.length}/${STUDIO_BLOCKS.length})` : `Custom Blocks (${cfg.blocks.length}/${STUDIO_BLOCKS.length})`}</span>
                  <div style="display:flex;gap:4px;">
                    <button type="button" class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.selectAllStudioBlocks(true)">${zh ? '全选' : 'All'}</button>
                    <button type="button" class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.selectAllStudioBlocks(false)">${zh ? '精简' : 'Min'}</button>
                  </div>
                </div>
                <div class="fhqd-block-checklist">${blockChecks}</div>
              </div>
            </div>

            <div class="fhqd-studio-preview">
              <div class="fhqd-preview-toolbar">
                <span>${isDyn ? (zh ? '⚡ 动态海报实时预览' : '⚡ Live Dynamic Motion Preview') : (pages.length > 1 ? (zh ? `📦 智能分页交付包：共 ${pages.length} 张（按所选画幅满幅排版，零缩放失真）` : `📦 Paginated Pack: ${pages.length} slides`) : (zh ? '👁 2× 超清实时预览' : '👁 2× HD Preview'))}</span>
                <span id="fhqd-preview-dims" style="font-family:monospace;color:#E5B85B;">--</span>
              </div>
              ${!isDyn && pages.length > 1 ? `
              <div class="fhqd-page-bar">
                <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;">
                  <span>交付包分页预览：</span>
                  ${pages.map((_, idx) => `<button type="button" class="fhqd-btn mini ${state.studioPageIndex === idx ? 'primary' : ''}" onclick="window.FinHubQuantDefense && FinHubQuantDefense.setStudioPage(${idx})">P${idx + 1}</button>`).join('')}
                </div>
                <button type="button" class="fhqd-btn mini gold" onclick="window.FinHubQuantDefense && FinHubQuantDefense.downloadAllStudioPages()">📦 一键导出全套 ${pages.length} 张交付包</button>
              </div>` : ''}
              <div class="fhqd-preview-stage">
                <canvas id="fhqd-preview-canvas" class="fhqd-preview-canvas"></canvas>
              </div>
              ${isDyn ? `
              <div class="fhqd-motion-bar">
                <button type="button" class="fhqd-btn mini" onclick="window.FinHubQuantDefense && FinHubQuantDefense.toggleMotionPlay()">${state.motionPlaying ? (zh ? '⏸ 暂停' : '⏸ Pause') : (zh ? '▶ 播放' : '▶ Play')}</button>
                <input id="fhqd-motion-slider" type="range" min="0" max="1000" value="${Math.round(state.motionProgress * 1000)}"
                  oninput="window.FinHubQuantDefense && FinHubQuantDefense.scrubMotion(this.value / 1000)" />
                <span id="fhqd-motion-pct" style="font-family:monospace;min-width:38px;text-align:right;">${Math.round(state.motionProgress * 100)}%</span>
              </div>` : ''}
            </div>
          </div>

          <div class="fhqd-modal-foot">
            <span class="fhqd-panel-sub">${zh ? '提示：已自动联动你在页面中测算的个股自检结果与 ETF 网格参数，导出前可随时增删模块。' : 'Synced with your live stock scan & ETF grid simulation.'}</span>
            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              ${!isDyn && pages.length > 1 ? `<button type="button" class="fhqd-btn gold" onclick="window.FinHubQuantDefense && FinHubQuantDefense.downloadAllStudioPages()">📦 ${zh ? `打包导出全套 ${pages.length} 张 2× PNG` : `Export All ${pages.length} Slides`}</button>` : ''}
              <button type="button" class="fhqd-btn" onclick="window.FinHubQuantDefense && FinHubQuantDefense.downloadStaticPng()">⬇ ${zh ? (isDyn ? '保存当前帧 PNG' : (pages.length > 1 ? `导出当前第 P${state.studioPageIndex + 1} 张 PNG` : '导出 2× 超清 PNG')) : 'Download 2× HD PNG'}</button>
              <button type="button" class="fhqd-btn primary" onclick="window.FinHubQuantDefense && FinHubQuantDefense.launchDynamicExport()">🎬 ${zh ? '导出动态视频 / GIF (MP4·WebM·GIF)' : 'Export Dynamic Video / GIF'}</button>
            </div>
          </div>
        </div>
      </div>`;

    renderStudioPreview();
    if (isDyn && state.motionPlaying) startMotionLoop();
    else stopMotionLoop();
  }

  async function downloadStaticPng() {
    if (!state.data) { toast('数据尚未就绪'); return; }
    const pages = planStudioPages(state.studio);
    const outCanvas = document.createElement('canvas');
    drawStudioFrameToCanvas(outCanvas, state.studio, state.studio.mode === 'dynamic' ? state.motionProgress : 1, state.studioPageIndex);
    const tag = `${state.studio.audience || 'custom'}-${state.studio.format || '34'}`.toUpperCase();
    const pSuffix = pages.length > 1 ? `-P${state.studioPageIndex + 1}of${pages.length}` : '';
    const fname = `FINHUB-QUANT-DEFENSE-${tag}${pSuffix}-2X.png`;
    const okMsg = isZh() ? `已导出 2× 超清 PNG (${outCanvas.width}×${outCanvas.height})` : `Exported 2× HD PNG (${outCanvas.width}×${outCanvas.height})`;
    if (typeof window !== 'undefined' && window.FinHubExport) {
      await window.FinHubExport.saveCanvasPng(outCanvas, fname, { successMessage: okMsg, toast });
      return;
    }
    const a = document.createElement('a');
    a.href = outCanvas.toDataURL('image/png');
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast(okMsg);
  }

  async function downloadAllStudioPages() {
    if (!state.data) { toast('数据尚未就绪'); return; }
    const pages = planStudioPages(state.studio);
    const tag = `${state.studio.audience || 'custom'}-${state.studio.format || '34'}`.toUpperCase();
    const okMsg = isZh() ? `已启动打包导出：共 ${pages.length} 张 2× 超清交付包 PNG！` : `Exporting ${pages.length} 2× HD slides!`;
    if (typeof window !== 'undefined' && window.FinHubExport) {
      const entries = pages.map((_, idx) => {
        const outCanvas = document.createElement('canvas');
        drawStudioFrameToCanvas(outCanvas, state.studio, 1, idx);
        return {
          canvas: outCanvas,
          filename: `FINHUB-QUANT-DEFENSE-${tag}-P${idx + 1}of${pages.length}-2X.png`,
          label: `第 ${idx + 1} / ${pages.length} 张`
        };
      });
      await window.FinHubExport.saveMultipleCanvasPngs(entries, {
        title: `量化防卫高清套图（共 ${pages.length} 张）`,
        successMessage: okMsg,
        toast
      });
      return;
    }
    pages.forEach((_, idx) => {
      setTimeout(() => {
        const outCanvas = document.createElement('canvas');
        drawStudioFrameToCanvas(outCanvas, state.studio, 1, idx);
        const a = document.createElement('a');
        a.href = outCanvas.toDataURL('image/png');
        a.download = `FINHUB-QUANT-DEFENSE-${tag}-P${idx + 1}of${pages.length}-2X.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, idx * 260);
    });
    toast(okMsg);
  }

  function launchDynamicExport() {
    if (!state.data) { toast('数据尚未就绪'); return; }
    if (!window.DAVYLABMediaExporter || typeof window.DAVYLABMediaExporter.openExportModal !== 'function') {
      toast(isZh() ? '媒体导出引擎未加载，已为您降级保存高清 PNG' : 'Media exporter unavailable; saving HD PNG instead');
      downloadStaticPng();
      return;
    }

    // Ensure dynamic mode config for motion rendering
    const cfgSnap = {
      ...state.studio,
      mode: 'dynamic',
      format: state.studio.format === 'auto_long' ? 'vertical_916' : state.studio.format
    };
    const fmt = POSTER_FORMATS[cfgSnap.format] || POSTER_FORMATS.vertical_916;
    const th = POSTER_THEMES[cfgSnap.theme] || POSTER_THEMES.paper;
    const temp = state.data.temperature || computeLocalTemperature(state.data.live);
    const scratch = document.createElement('canvas');

    stopMotionLoop();
    window.DAVYLABMediaExporter.openExportModal({
      workName: `FinHub_A股量化防御_${cfgSnap.audience === 'pro' ? '专业情报版' : '股民实战版'}`,
      sourceWidth: fmt.w || 1080,
      sourceHeight: fmt.h || 1920,
      defaultAspect: fmt.aspect || '9:16',
      defaultDuration: Number(cfgSnap.durationSec) || 15,
      defaultBgm: 'tech_pulse',
      defaultNarration: `FinHub A股量化生态与防御罗盘：截至2026年，50亿以上量化私募累计规模突破2.3万亿元，程序化交易占全市场成交约34%。当前市场量化拥挤度温度为${temp.temperature}分，处于${temp.regimeZh}。${temp.postureZh}`,
      bgColor: th.bg,
      isDark: th.isDark,
      renderFrame: (ctx, srcW, srcH, progress) => {
        drawStudioFrameToCanvas(scratch, cfgSnap, clamp(progress, 0, 1));
        ctx.drawImage(scratch, 0, 0, srcW, srcH);
      }
    });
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
      { id: 'live_gauge', zh: '② 实时拥挤度与防割清单', en: '2. Live Gauge & Checklist' },
      { id: 'scanner',    zh: '③ 个股量化陷阱自检',   en: '3. Stock Trap Scanner' },
      { id: 'sandbox',    zh: '④ 防御沙盒与专业风控', en: '4. Sandbox & Pro Intel' }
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
            <button class="fhqd-btn gold" onclick="window.FinHubQuantDefense && FinHubQuantDefense.openPosterStudio('retail')">🖼 ${zh ? '预览/自定义海报' : 'Preview Poster Studio'}</button>
            <button class="fhqd-btn primary" onclick="window.FinHubQuantDefense && FinHubQuantDefense.openPosterStudio('pro','dynamic')">⚡ ${zh ? '动态海报模式' : 'Dynamic Poster'}</button>
          </div>
        </div>
        ${bodyHtml}
        <div class="fhqd-footnote">
          <span>${esc(zh ? (d.meta?.sourcesZh || '') : (d.meta?.sourcesEn || ''))}</span>
          <span>${esc(zh ? (d.meta?.disclaimerZh || '') : (d.meta?.disclaimerEn || ''))}</span>
        </div>
      </div>`;
  }

  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && state.studioOpen) {
      state.studioOpen = false;
      renderStudioModal();
    }
  });

  let searchDebounceTimer = 0;

  // ==================== PUBLIC CONTROLLER ====================
  window.FinHubQuantDefense = {
    init() {
      const holdings = getUserAshareHoldings();
      if (holdings.length && !state.scanner.tickerInput) {
        state.scanner.tickerInput = holdings[0].code6;
        state.scanner.name = `${holdings[0].name} (我的持仓)`;
      } else if (!state.scanner.tickerInput) {
        state.scanner.tickerInput = '300750';
        state.scanner.name = '宁德时代';
      }
      ensureLoaded(false);
      this.refreshTop10(false);
    },
    render,
    setTab(tab) {
      state.activeTab = tab;
      if (tab === 'scanner' && !state.top10 && !state.top10Loading) {
        this.refreshTop10(false);
      }
      if (tab === 'scanner' && !state.watchlistRows.length && !state.watchlistLoading) {
        this.refreshWatchlistQuant();
      }
      render();
    },
    onScannerCompStart() {
      isScannerComposing = true;
    },
    onScannerCompEnd(val) {
      isScannerComposing = false;
      this.onScannerSearchInput(val, null, true);
      if (pendingScannerRender) {
        pendingScannerRender = false;
        const el = document.getElementById('fhqd-scanner-search');
        const pos = el && typeof el.selectionStart === 'number' ? el.selectionStart : null;
        render();
        const next = document.getElementById('fhqd-scanner-search');
        if (next) {
          try { next.focus({ preventScroll: true }); } catch (_) {}
          const p = pos !== null ? Math.min(pos, next.value.length) : next.value.length;
          try { next.setSelectionRange(p, p); } catch (_) {}
        }
      }
    },
    onScannerSearchInput(val, evt, force) {
      if (!force && (isScannerComposing || (evt && evt.isComposing))) return;
      state.scanner.tickerInput = String(val || '');
      const q = state.scanner.tickerInput.trim();
      clearTimeout(searchDebounceTimer);
      if (!q) {
        state.searchResults = [];
        render();
        const next = document.getElementById('fhqd-scanner-search');
        if (next) { try { next.focus({ preventScroll: true }); } catch (_) {} }
        return;
      }
      searchDebounceTimer = setTimeout(async () => {
        try {
          const res = await fetch(`/api/quant-defense/search?q=${encodeURIComponent(q)}`);
          if (res.ok) {
            const json = await res.json();
            state.searchResults = json.items || [];
            if (isScannerComposing) {
              pendingScannerRender = true;
              return;
            }
            const el = document.getElementById('fhqd-scanner-search');
            const pos = el && typeof el.selectionStart === 'number' ? el.selectionStart : null;
            const hadFocus = el && document.activeElement === el;
            render();
            if (hadFocus) {
              const next = document.getElementById('fhqd-scanner-search');
              if (next) {
                try { next.focus({ preventScroll: true }); } catch (_) {}
                const p = pos !== null ? Math.min(pos, next.value.length) : next.value.length;
                try { next.setSelectionRange(p, p); } catch (_) {}
              }
            }
          }
        } catch (_) {}
      }, 260);
    },
    async scanSpecificTicker(code6, nameHint) {
      state.searchResults = [];
      state.scanner.tickerInput = String(code6 || '').trim();
      if (nameHint) state.scanner.name = nameHint;
      await this.fetchAndScanTicker();
    },
    addToWatchlist(codeRaw, nameRaw) {
      const code6 = String(codeRaw || '').replace(/[^0-9]/g, '').slice(0, 6);
      if (code6.length !== 6) {
        toast('请先搜索或选择一只 6 位 A 股代码');
        return;
      }
      if (!state.watchlist.some((w) => w.code6 === code6)) {
        state.watchlist.unshift({ code6, name: (nameRaw || code6).replace(/\s*\(.*\)$/, '') });
        state.watchlist = state.watchlist.slice(0, 15);
        saveWatchlist();
        toast(`已加入量化关注监控池：${nameRaw || code6}`);
        this.refreshWatchlistQuant();
      } else {
        toast('该股票已在量化关注监控池中');
      }
    },
    removeFromWatchlist(code6) {
      state.watchlist = state.watchlist.filter((w) => w.code6 !== code6);
      state.watchlistRows = state.watchlistRows.filter((r) => r.code6 !== code6);
      saveWatchlist();
      render();
    },
    importHoldingsToWatchlist() {
      const holdings = getUserAshareHoldings();
      if (!holdings.length) {
        toast('「我的持仓」中暂未找到 A 股持仓，可先在个股投研区添加 A 股');
        return;
      }
      let added = 0;
      for (const h of holdings) {
        if (!state.watchlist.some((w) => w.code6 === h.code6)) {
          state.watchlist.unshift({ code6: h.code6, name: h.name });
          added++;
        }
      }
      saveWatchlist();
      toast(added ? `已从我的持仓同步 ${added} 只 A 股至量化关注池` : '我的持仓 A 股均已在关注池中，正在刷新行情');
      this.refreshWatchlistQuant();
    },
    async refreshWatchlistQuant() {
      const codes = (state.watchlist || []).map((w) => w.code6).filter(Boolean);
      if (!codes.length) return;
      state.watchlistLoading = true;
      render();
      try {
        const res = await fetch('/api/quant-defense/batch-scan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tickers: codes })
        });
        if (res.ok) {
          const json = await res.json();
          if (json.ok && Array.isArray(json.items)) {
            state.watchlistRows = json.items;
          }
        }
      } catch (_) {
      } finally {
        state.watchlistLoading = false;
        render();
      }
    },
    async refreshTop10(force = false) {
      if (state.top10Loading) return;
      state.top10Loading = true;
      if (state.activeTab === 'scanner') render();
      try {
        const res = await fetch(`/api/quant-defense/top10${force ? '?force=1' : ''}`);
        if (res.ok) {
          const json = await res.json();
          if (json.ok) state.top10 = json;
        }
      } catch (_) {
      } finally {
        state.top10Loading = false;
        if (state.activeTab === 'scanner') render();
      }
    },
    setTop10Tab(tab) {
      state.top10Tab = tab === 'calm' ? 'calm' : 'hot';
      render();
    },
    setStudioPage(idx) {
      state.studioPageIndex = Math.max(0, Number(idx) || 0);
      renderStudioModal();
    },
    planStudioPages: () => planStudioPages(state.studio),
    downloadAllStudioPages,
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
    // Studio public API
    openPosterStudio(audiencePreset, explicitMode) {
      ensureLoaded(false).then(() => {
        if (audiencePreset && AUDIENCE_PRESETS[audiencePreset]) {
          state.studio.audience = audiencePreset;
          state.studio.blocks = [...AUDIENCE_PRESETS[audiencePreset].blocks];
        }
        if (explicitMode === 'dynamic' || explicitMode === 'static') {
          state.studio.mode = explicitMode;
          if (explicitMode === 'dynamic') {
            if (state.studio.format === 'auto_long') state.studio.format = 'vertical_916';
            if (state.studio.theme === 'paper') state.studio.theme = 'obsidian';
            state.motionPlaying = true;
            state.motionProgress = 0.05;
          }
        }
        saveStudio();
        state.studioOpen = true;
        renderStudioModal();
      });
    },
    closePosterStudio() {
      state.studioOpen = false;
      renderStudioModal();
    },
    applyStudioAudience(key) {
      if (!AUDIENCE_PRESETS[key]) return;
      state.studio.audience = key;
      state.studio.blocks = [...AUDIENCE_PRESETS[key].blocks];
      saveStudio();
      renderStudioModal();
    },
    toggleStudioBlock(blockId) {
      const cur = state.studio.blocks || [];
      if (cur.includes(blockId)) {
        if (cur.length <= 1) { toast(isZh() ? '请至少保留 1 个导出模块' : 'Keep at least 1 block'); return; }
        state.studio.blocks = cur.filter((x) => x !== blockId);
      } else {
        // Preserve canonical order from STUDIO_BLOCKS
        const nextSet = new Set([...cur, blockId]);
        state.studio.blocks = STUDIO_BLOCKS.map((b) => b.id).filter((id) => nextSet.has(id));
      }
      state.studio.audience = 'custom';
      saveStudio();
      renderStudioModal();
    },
    selectAllStudioBlocks(all) {
      state.studio.blocks = all ? STUDIO_BLOCKS.map((b) => b.id) : ['kpi', 'live_gauge', 'retail_checklist'];
      state.studio.audience = all ? 'full' : 'custom';
      saveStudio();
      renderStudioModal();
    },
    updateStudioField(key, val, previewOnly) {
      state.studio[key] = val;
      if (key === 'mode' && val === 'dynamic') {
        if (state.studio.format === 'auto_long') state.studio.format = 'vertical_916';
        state.motionPlaying = true;
        state.motionProgress = 0.05;
      }
      saveStudio();
      if (previewOnly) {
        renderStudioPreview();
      } else {
        renderStudioModal();
      }
    },
    toggleMotionPlay() {
      state.motionPlaying = !state.motionPlaying;
      renderStudioModal();
    },
    scrubMotion(p) {
      state.motionPlaying = false;
      state.motionProgress = clamp(Number(p) || 0, 0, 1);
      stopMotionLoop();
      renderStudioPreview();
      const pctEl = document.getElementById('fhqd-motion-pct');
      if (pctEl) pctEl.textContent = `${Math.round(state.motionProgress * 100)}%`;
    },
    downloadStaticPng,
    launchDynamicExport,
    // Backwards-compatible alias
    exportSummaryCard() {
      this.openPosterStudio('retail', 'static');
    }
  };
})();
