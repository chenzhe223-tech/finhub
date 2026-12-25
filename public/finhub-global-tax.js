/* ==========================================================================
   FinHub Global Tax Burden & Cross-Border Wealth Compass Module (V3)
   Mounted into #global-tax-module-root
   Features:
   - Interactive Robinson SVG World Map (strictly matched by ISO3) + Hub Pins
   - Collapsible searchable & sortable Accordion Directory (37 jurisdictions)
   - Multi-country Matrix & 6-axis Radar
   - After-tax Calculator + Global 50 Cities Net Savings link
   - Cross-border Risk Radar + Verified Policy Timeline
   - 3D Paper-Cut Isometric Diorama + 10-Year Tax Evolution (Static + Dynamic)
   - Rich Social Poster Studio (5 layouts x 4 formats) + Native 10Y Anim Export
   ========================================================================== */
(function () {
  'use strict';

  const COMPARE_COLORS = ['#B42318', '#0F766E', '#1D4ED8', '#B45309'];
  const TREND_PALETTE = [
    '#B42318', '#0F766E', '#1D4ED8', '#B45309', '#7C3AED', '#0E7490',
    '#BE123C', '#4D7C0F', '#C2410C', '#4338CA', '#0369A1', '#475569'
  ];

  const METRICS = [
    { key: 'burdenIndex', zh: '综合税负指数', en: 'Burden Index' },
    { key: 'regime',      zh: '征税模式',     en: 'Tax Regime' },
    { key: 'pitTop',      zh: '个税最高档',   en: 'Top PIT %' },
    { key: 'cgtRate',     zh: '资本利得税',   en: 'Equity CGT %' },
    { key: 'dividendRate',zh: '股息红利税',   en: 'Dividend %' },
    { key: 'citRate',     zh: '企业所得税',   en: 'CIT %' },
    { key: 'estateTaxTop',zh: '遗产税上限',   en: 'Estate Tax %' },
    { key: 'exitTax',     zh: '离境税与CRS',  en: 'Exit Tax / CRS' }
  ];

  const SORT_OPTIONS = [
    { key: 'burden_asc',  zh: '综合税负：低 → 高', en: 'Burden: Low → High' },
    { key: 'burden_desc', zh: '综合税负：高 → 低', en: 'Burden: High → Low' },
    { key: 'pit_asc',     zh: '个税顶档：低 → 高', en: 'Top PIT: Low → High' },
    { key: 'cgt_asc',     zh: '利得税：低 → 高',   en: 'CGT: Low → High' },
    { key: 'estate_asc',  zh: '遗产税：低 → 高',   en: 'Estate: Low → High' },
    { key: 'name_zh',     zh: '按名称排序',         en: 'By Name' }
  ];

  const COMPARE_PRESETS = [
    { id: 'cn_us_hk_sg', zh: '中 · 美 · 港 · 新', codes: ['CN', 'US', 'HK', 'SG'] },
    { id: 'eu_special',  zh: '英 · 德 · 瑞 · 塞', codes: ['GB', 'DE', 'CH', 'CY'] },
    { id: 'apac_hubs',   zh: '日 · 新 · 马 · 迪拜', codes: ['JP', 'SG', 'MY', 'AE'] },
    { id: 'offshore',    zh: '中 · 开曼 · BVI · 泽西', codes: ['CN', 'KY', 'VG', 'JE'] }
  ];

  const DEFAULT_CITY_BY_CC = {
    US: 'new_york', SG: 'singapore', AE: 'dubai', GB: 'london', JP: 'tokyo',
    KR: 'seoul', CH: 'zurich', DE: 'frankfurt', FR: 'paris', CA: 'toronto',
    AU: 'sydney', NZ: 'auckland', IE: 'dublin', NL: 'amsterdam', ES: 'madrid',
    IT: 'milan', MY: 'kuala_lumpur', TH: 'bangkok', VN: 'ho_chi_minh',
    ID: 'jakarta', IN: 'mumbai', SA: 'riyadh', MX: 'mexico_city', BR: 'sao_paulo'
  };

  const REF_COL_PROXIES = {
    CN: { zh: '上海（参考基准）', en: 'Shanghai (Ref)', col: 52, rentPct: 32, isRef: true },
    HK: { zh: '香港（参考基准）', en: 'Hong Kong (Ref)', col: 92, rentPct: 45, isRef: true },
    TW: { zh: '台北（参考基准）', en: 'Taipei (Ref)', col: 58, rentPct: 30, isRef: true },
    LU: { zh: '卢森堡市（参考基准）', en: 'Luxembourg (Ref)', col: 88, rentPct: 36, isRef: true },
    PT: { zh: '里斯本（参考基准）', en: 'Lisbon (Ref)', col: 56, rentPct: 38, isRef: true },
    GR: { zh: '雅典（参考基准）', en: 'Athens (Ref)', col: 52, rentPct: 30, isRef: true },
    MT: { zh: '瓦莱塔（参考基准）', en: 'Valletta (Ref)', col: 66, rentPct: 33, isRef: true },
    CY: { zh: '利马索尔（参考基准）', en: 'Limassol (Ref)', col: 64, rentPct: 36, isRef: true },
    MC: { zh: '摩纳哥（参考基准）', en: 'Monaco (Ref)', col: 145, rentPct: 48, isRef: true },
    KY: { zh: '乔治城（参考基准）', en: 'George Town (Ref)', col: 120, rentPct: 42, isRef: true },
    VG: { zh: '罗德城（参考基准）', en: 'Road Town (Ref)', col: 96, rentPct: 38, isRef: true },
    BM: { zh: '汉密尔顿（参考基准）', en: 'Hamilton (Ref)', col: 138, rentPct: 44, isRef: true },
    JE: { zh: '圣赫利尔（参考基准）', en: 'St. Helier (Ref)', col: 95, rentPct: 38, isRef: true }
  };

  const LIFESTYLE_TIERS = [
    { id: 'single', zh: '单身品质 ($42k NYC基准)', en: 'Single ($42k NYC base)', nycUsd: 42000 },
    { id: 'family', zh: '中产家庭 ($78k NYC基准)', en: 'Family ($78k NYC base)', nycUsd: 78000 },
    { id: 'hnwi',   zh: '高净值家庭 ($140k NYC基准)', en: 'HNWI ($140k NYC base)', nycUsd: 140000 }
  ];

  const POSTER_TOPICS = {
    tax_index_atlas:    { zh: '🗺 全球税负指数图',   en: 'Tax Index Atlas' },
    cn_stage_benchmark: { zh: '🇨🇳 中国坐标与阶段',  en: 'China Stage Position' },
    tax_matrix_card:    { zh: '📊 六税种热力矩阵',   en: 'Tax Rate Matrix' },
    social_cover:       { zh: '🔥 爆款图文封面卡',   en: 'Social Cover' },
    risk_cheatsheet:    { zh: '🚨 跨境避坑速查卡',   en: 'Risk Cheatsheet' },
    city_net_savings:   { zh: '💰 税后净结余图',     en: 'City Net Savings' }
  };

  const POSTER_FORMATS = {
    wechat_34:  { zh: '小绿书/小红书 3:4', dims: [1080, 1440] },
    douyin_916: { zh: '抖音竖屏 9:16',     dims: [1080, 1920] },
    square_11:  { zh: '社媒方图 1:1',      dims: [1080, 1080] },
    slide_169:  { zh: '横版演示 16:9',     dims: [1600, 900] }
  };

  const DIO_THEMES = {
    ivory:    { zh: '图纸冷白', cls: 'paper-ivory',    text: '#1F2933', sub: '#64748B', gridDot: 'rgba(31,41,51,0.12)', shadow: 'rgba(15,23,42,0.18)', ao: 'rgba(15,23,42,0.12)', plinthTopA: '#FFFFFF', plinthSideA: '#DDE2E8', plinthTopB: '#E2E6EA', plinthSideB: '#C7CDD5', plinthTopC: '#FFFFFF', plinthSideC: '#D5DBE2', edge: 'rgba(255,255,255,0.45)' },
    slate:    { zh: '深空石板', cls: 'paper-slate',    text: '#F1F5F9', sub: '#94A3B8', gridDot: 'rgba(226,232,240,0.12)', shadow: 'rgba(0,0,0,0.42)', ao: 'rgba(0,0,0,0.34)', plinthTopA: '#334155', plinthSideA: '#1E293B', plinthTopB: '#263241', plinthSideB: '#161F2A', plinthTopC: '#39485D', plinthSideC: '#232F3E', edge: 'rgba(255,255,255,0.28)' },
    archival: { zh: '柔灰建筑', cls: 'paper-archival', text: '#1F242B', sub: '#5C6470', gridDot: 'rgba(31,36,43,0.12)', shadow: 'rgba(15,23,42,0.20)', ao: 'rgba(15,23,42,0.14)', plinthTopA: '#F7F8FA', plinthSideA: '#D7DCE2', plinthTopB: '#E2E6EA', plinthSideB: '#C2C8D0', plinthTopC: '#F7F8FA', plinthSideC: '#CFD5DC', edge: 'rgba(255,255,255,0.50)' }
  };

  /* Morandi Architectural Paper Palette for 3D Diorama */
  function morandiPaperSwatch(j, metric) {
    const raw = Number(j[metric] || 0);
    // Normalize non-burden metrics onto 0..100 equivalent tiers
    let score = raw;
    if (metric === 'pitTop') score = (raw / 55) * 90;
    else if (metric === 'cgtRate') score = (raw / 35) * 90;
    else if (metric === 'estateTaxTop') score = (raw / 55) * 90;

    if (score >= 80) return { front: '#8C2D2D', top: '#A63A3A', side: '#6E2020', tier: '极高 (80+)' };
    if (score >= 70) return { front: '#C2593F', top: '#D96B4F', side: '#9E442E', tier: '高 (70–79)' };
    if (score >= 50) return { front: '#D48A5C', top: '#E89F72', side: '#B06E45', tier: '中 (50–69)' };
    if (score >= 30) return { front: '#9EA8B0', top: '#B5BEC7', side: '#7F8A93', tier: '低 (30–49)' };
    return { front: '#2A7B76', top: '#38948E', side: '#1E5C58', tier: '极低 (<30)' };
  }

  function fullDioramaLabel(j) {
    const map = {
      CN: '★ 中国',
      US: '美国',
      GB: '英国',
      FR: '法国',
      DE: '德国',
      JP: '日本',
      KR: '韩国',
      ES: '西班牙',
      IT: '意大利',
      PT: '葡萄牙',
      GR: '希腊',
      NL: '荷兰',
      CH: '瑞士',
      IE: '爱尔兰',
      LU: '卢森堡',
      MT: '马耳他',
      CY: '塞浦路斯',
      MC: '摩纳哥',
      CA: '加拿大',
      AU: '澳大利亚',
      NZ: '新西兰',
      SG: '新加坡',
      HK: '中国香港',
      TW: '中国台湾',
      MY: '马来西亚',
      TH: '泰国',
      VN: '越南',
      ID: '印度尼西亚',
      IN: '印度',
      AE: '阿联酋',
      SA: '沙特',
      MX: '墨西哥',
      BR: '巴西',
      KY: '开曼群岛',
      VG: 'BVI',
      BM: '百慕大',
      JE: '泽西岛'
    };
    return map[j.code] || j.zh.replace('（迪拜）', '').replace(' (BVI)', '');
  }

  let trendPlayTimer = null;
  let cachedQrImg = null;
  let qrLoadAttempted = false;

  const gtState = {
    initialized: false,
    loading: false,
    loadError: null,
    data: null,
    worldMap: null,
    globalCities: null,
    tab: 'map',                  // 'map' | 'trends' | 'compare' | 'calc' | 'radar' | 'quiz'
    mapMetric: 'burdenIndex',
    regionFilter: 'all',
    sortKey: 'burden_asc',
    searchQuery: '',
    expandedCodes: {},           // default all collapsed
    compareCodes: ['CN', 'US', 'HK', 'SG'],
    calcTemplate: 'founder',
    calcCurrency: 'USD',
    calcBase: 'CN',
    calcTargets: ['HK', 'SG', 'US'],
    calcInputs: { salary: 120000, dividend: 80000, cgt: 2000000, rental: 0 },
    lifestyleTier: 'family',
    openTopics: { residency: true, indirect: true },
    tlFilter: 'all',
    // V3: 3D Paper-Cut Diorama & 10-Year Trend state
    dioMetric: 'burdenIndex',    // 'burdenIndex' | 'pitTop' | 'cgtRate' | 'estateTaxTop'
    dioTheme: 'ivory',           // 'ivory' | 'slate' | 'archival'
    dioSet: 'core16',            // 'core16' | 'top_heavy' | 'top_low'
    trendMode: 'race',           // 'race' | 'line'
    trendMetric: 'burden',       // 'burden' | 'cit' | 'pit'
    trendYearFloat: 10,          // 0..10 (2016..2026)
    trendPlaying: false,
    trendSpeed: 1,
    quizAnswers: { domicile: 'cn', income_type: 'equity', relocate: 'maybe', estate: 'family' },
    detailCode: null,
    poster: {
      topic: 'tax_index_atlas',
      format: 'wechat_34',
      customTitle: '',
      customSubtitle: '',
      footerNote: '收藏 · 转发 · 关注 DAVYLAB 公众号 · By DAVYLAB',
      showWatermark: true,
      showQr: true
    },
    animPoster: {
      metric: 'burden',
      startIdx: 0,
      endIdx: 10,
      durationSec: 8,
      fps: 24,
      ratio: '9:16',
      footerNote: '全球税负十年演变（2016–2026）· FinHub · By DAVYLAB'
    }
  };

  function isZh() {
    try {
      const lang = window.__finhubBridge?.getLang?.();
      return !lang || lang === 'zh';
    } catch (_) {
      return true;
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function charLen(str) {
    return Array.from(String(str || '')).length;
  }

  function fmtPct(v) {
    if (v == null || isNaN(v)) return '—';
    const num = Number(v);
    if (num === 0) return '0%';
    return (Number.isInteger(num) ? num : num.toFixed(1)) + '%';
  }

  function fmtMoney(usd, cur) {
    const fx = (gtState.data?.meta?.defaultUsdCny) || 7.2;
    const isCny = cur === 'CNY';
    const val = isCny ? usd * fx : usd;
    const sym = isCny ? '¥' : '$';
    const abs = Math.abs(val);
    if (abs >= 1e6) return (val < 0 ? '-' : '') + sym + (abs / 1e6).toFixed(2) + (isCny ? '百万' : 'M');
    if (abs >= 1e4 && isCny) return (val < 0 ? '-' : '') + sym + (abs / 1e4).toFixed(1) + '万';
    return (val < 0 ? '-' : '') + sym + Math.round(abs).toLocaleString('en-US');
  }

  function getJurisdiction(code) {
    return gtState.data?.jurisdictions?.find((j) => j.code === code) || null;
  }

  function ensureQrImage() {
    if (qrLoadAttempted) return cachedQrImg;
    if (typeof Image === 'undefined') return null;
    qrLoadAttempted = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      cachedQrImg = img;
      if (typeof window.drawPosterCanvas === 'function' && document.getElementById('poster-modal')?.classList?.contains('open')) {
        window.drawPosterCanvas();
      }
    };
    img.onerror = () => { cachedQrImg = null; };
    img.src = '/assets/wechat-official-qr.webp';
    return cachedQrImg;
  }

  function getProgressiveTax(income, brackets) {
    if (!income || income <= 0) return 0;
    let prev = 0;
    let tax = 0;
    for (let i = 0; i < brackets.length; i++) {
      const [cap, rate] = brackets[i];
      if (income > prev) {
        tax += (Math.min(income, cap) - prev) * rate;
        prev = cap;
      } else {
        break;
      }
    }
    return tax;
  }

  function computeTaxScenario(j, inputs) {
    const salary = Math.max(0, Number(inputs.salary) || 0);
    const dividend = Math.max(0, Number(inputs.dividend) || 0);
    const cgt = Math.max(0, Number(inputs.cgt) || 0);
    const rental = Math.max(0, Number(inputs.rental) || 0);
    const gross = salary + dividend + cgt + rental;
    if (!j || gross <= 0) {
      return { gross: 0, incomeTax: 0, socialTax: 0, dividendTax: 0, cgtTax: 0, rentalTax: 0, totalTax: 0, net: 0, etr: 0 };
    }
    const pm = j.pitModel || { brackets: [[999999999, j.pitTop / 100]], socialRate: 0, socialCapUsd: 0 };
    let incomeTax = getProgressiveTax(salary, pm.brackets || [[999999999, j.pitTop / 100]]);
    if (pm.stateProxy && salary > 0) incomeTax += salary * pm.stateProxy;
    let socialTax = 0;
    if (pm.socialRate > 0 && salary > 0) {
      socialTax = salary * pm.socialRate;
      if (pm.socialCapUsd > 0) socialTax = Math.min(socialTax, pm.socialCapUsd);
    }
    const dividendTax = dividend * ((Number(j.dividendRate) || 0) / 100);
    const cgtTax = cgt * ((Number(j.cgtRate) || 0) / 100);
    const rentalTax = rental * ((Number(j.rentalRate) || 0) / 100);
    const totalTax = incomeTax + socialTax + dividendTax + cgtTax + rentalTax;
    const net = Math.max(0, gross - totalTax);
    return { gross, incomeTax, socialTax, dividendTax, cgtTax, rentalTax, totalTax, net, etr: (totalTax / gross) * 100 };
  }

  function resolveCityForJurisdiction(code) {
    const cities = gtState.globalCities?.cities || [];
    const prefId = DEFAULT_CITY_BY_CC[code];
    let matched = prefId ? cities.find((c) => c.id === prefId) : null;
    if (!matched && cities.length) matched = cities.find((c) => c.cc === code) || null;
    if (matched && matched.micro?.costOfLivingIndex) {
      return { zh: matched.zh, en: matched.en, col: Number(matched.micro.costOfLivingIndex), rentPct: matched.micro.rentBurdenPct, isRef: false };
    }
    const proxy = REF_COL_PROXIES[code] || { zh: code, en: code, col: 70, rentPct: 32, isRef: true };
    return { zh: proxy.zh, en: proxy.en, col: proxy.col, rentPct: proxy.rentPct, isRef: true };
  }

  function computeNetSavings(j, inputs, lifestyleTierId) {
    const taxRes = computeTaxScenario(j, inputs);
    const tier = LIFESTYLE_TIERS.find((t) => t.id === lifestyleTierId) || LIFESTYLE_TIERS[1];
    const city = resolveCityForJurisdiction(j.code);
    const annualLivingUsd = Math.round(tier.nycUsd * (city.col / 100));
    const netSavingsUsd = taxRes.net - annualLivingUsd;
    const savingsRatePct = taxRes.gross > 0 ? (netSavingsUsd / taxRes.gross) * 100 : 0;
    return { ...taxRes, city, annualLivingUsd, netSavingsUsd, savingsRatePct, tier };
  }

  function colorForMetric(j, metric) {
    if (!j) return '#E5E1D8';
    if (metric === 'regime') return gtState.data?.regimeMeta?.[j.regime]?.color || '#64748B';
    if (metric === 'exitTax') {
      if (j.exitTax) return '#B42318';
      if (j.cfcLookthroughRisk === 'high') return '#D97706';
      if (j.crs) return '#0F766E';
      return '#64748B';
    }
    const val = Number(j[metric] || 0);
    let maxVal = 55;
    if (metric === 'burdenIndex') maxVal = 90;
    else if (metric === 'cgtRate') maxVal = 35;
    else if (metric === 'dividendRate') maxVal = 50;
    else if (metric === 'citRate') maxVal = 35;
    else if (metric === 'estateTaxTop') maxVal = 55;
    const ratio = Math.max(0, Math.min(1, val / maxVal));
    if (ratio === 0) return '#0F766E';
    if (ratio < 0.25) return '#2A9D8F';
    if (ratio < 0.45) return '#E9C46A';
    if (ratio < 0.65) return '#E76F51';
    if (ratio < 0.85) return '#C2410C';
    return '#991B1B';
  }

  function shadeHex(hex, pct) {
    const clean = String(hex || '#0F766E').replace('#', '');
    const num = parseInt(clean, 16);
    const amt = Math.round(2.55 * pct);
    const r = Math.max(0, Math.min(255, (num >> 16) + amt));
    const g = Math.max(0, Math.min(255, ((num >> 8) & 0x00ff) + amt));
    const b = Math.max(0, Math.min(255, (num & 0x0000ff) + amt));
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function renderLegend(metric) {
    if (metric === 'regime') {
      const rm = gtState.data?.regimeMeta || {};
      return Object.keys(rm).map((k) => `<span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:${rm[k].color}"></i>${esc(isZh() ? rm[k].zh : rm[k].en)}</span>`).join('');
    }
    if (metric === 'exitTax') {
      return [
        { c: '#B42318', t: isZh() ? '设个人离境税' : 'Exit Tax' },
        { c: '#D97706', t: isZh() ? '高 CFC/穿透风险' : 'High CFC Risk' },
        { c: '#0F766E', t: isZh() ? '无离境税 · CRS' : 'No Exit · CRS' },
        { c: '#64748B', t: isZh() ? '未实施 CRS' : 'Non-CRS' }
      ].map((x) => `<span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:${x.c}"></i>${esc(x.t)}</span>`).join('');
    }
    if (metric === 'burdenIndex') {
      return [
        { c: '#0F766E', t: isZh() ? '0 极低' : '0' },
        { c: '#2A9D8F', t: isZh() ? '1–22 低' : '1–22' },
        { c: '#E9C46A', t: isZh() ? '23–40 中低' : '23–40' },
        { c: '#E76F51', t: isZh() ? '41–58 中高' : '41–58' },
        { c: '#C2410C', t: isZh() ? '59–76 高' : '59–76' },
        { c: '#991B1B', t: isZh() ? '77–100 极高' : '77–100' },
        { c: '#E2DDD2', t: isZh() ? '未收录' : 'N/A' }
      ].map((x) => `<span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:${x.c}"></i>${esc(x.t)}</span>`).join('');
    }
    return [
      { c: '#0F766E', t: isZh() ? '极低/0%' : '0%' },
      { c: '#2A9D8F', t: isZh() ? '低' : 'Low' },
      { c: '#E9C46A', t: isZh() ? '中低' : 'Low-Mid' },
      { c: '#E76F51', t: isZh() ? '中高' : 'Mid-High' },
      { c: '#C2410C', t: isZh() ? '高' : 'High' },
      { c: '#991B1B', t: isZh() ? '极高' : 'Very High' },
      { c: '#E2DDD2', t: isZh() ? '未收录' : 'N/A' }
    ].map((x) => `<span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:${x.c}"></i>${esc(x.t)}</span>`).join('');
  }

  function renderWorldMapSvg() {
    if (!gtState.worldMap || !Array.isArray(gtState.worldMap.countries)) {
      return `<div class="fhgt-loading">${isZh() ? '地图底图加载中…' : 'Loading map basemap…'}</div>`;
    }
    const vb = gtState.worldMap.viewBox || [0, 0, 960, 470];
    const byIso3 = {};
    (gtState.data?.jurisdictions || []).forEach((j) => { if (j.iso3) byIso3[j.iso3] = j; });
    const paths = gtState.worldMap.countries.map((c) => {
      const j = byIso3[c.iso3];
      const fill = j ? colorForMetric(j, gtState.mapMetric) : '#E2DDD2';
      return `<path d="${c.d}" fill="${fill}" class="${j ? 'fhgt-country-path interactive' : 'fhgt-country-path'}"${j ? ` data-gt-code="${esc(j.code)}"` : ''}></path>`;
    }).join('');
    const pins = (gtState.data?.jurisdictions || [])
      .filter((j) => Array.isArray(j.pin) && j.pin.length === 2)
      .map((j) => {
        const [x, y] = j.pin;
        return `<g class="fhgt-pin-group" data-gt-code="${esc(j.code)}">
          <circle cx="${x}" cy="${y}" r="4.6" fill="${colorForMetric(j, gtState.mapMetric)}" class="fhgt-pin-dot"></circle>
          <text x="${x}" y="${y - 6.5}" text-anchor="middle" class="fhgt-pin-label">${esc(j.code === 'VG' ? 'BVI' : j.code)}</text>
        </g>`;
      }).join('');
    return `<svg viewBox="${vb.join(' ')}" role="img" aria-label="Global Tax Map">
      <rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="transparent"></rect>
      ${paths}${pins}
    </svg>`;
  }

  function sortJurisdictions(arr, key) {
    const out = arr.slice();
    if (key === 'burden_desc') return out.sort((a, b) => b.burdenIndex - a.burdenIndex);
    if (key === 'pit_asc') return out.sort((a, b) => a.pitTop - b.pitTop || a.burdenIndex - b.burdenIndex);
    if (key === 'cgt_asc') return out.sort((a, b) => a.cgtRate - b.cgtRate || a.burdenIndex - b.burdenIndex);
    if (key === 'estate_asc') return out.sort((a, b) => a.estateTaxTop - b.estateTaxTop || a.burdenIndex - b.burdenIndex);
    if (key === 'name_zh') return out.sort((a, b) => a.zh.localeCompare(b.zh, 'zh-CN'));
    return out.sort((a, b) => a.burdenIndex - b.burdenIndex);
  }

  function renderMapTab() {
    const zh = isZh();
    const list = gtState.data.jurisdictions;
    const regions = gtState.data.regionMeta || {};
    const q = gtState.searchQuery.trim().toLowerCase();
    const filtered = sortJurisdictions(list.filter((j) => {
      if (gtState.regionFilter !== 'all' && j.region !== gtState.regionFilter) return false;
      if (!q) return true;
      return (j.zh + ' ' + j.en + ' ' + j.code + ' ' + j.taglineZh + ' ' + j.regimeLabelZh + ' ' + j.pitfallZh).toLowerCase().includes(q);
    }), gtState.sortKey);

    const activeMetricObj = METRICS.find((m) => m.key === gtState.mapMetric) || METRICS[0];
    const worldwideCount = list.filter((j) => j.regime === 'worldwide' || j.regime === 'citizenship').length;
    const zeroCgtCount = list.filter((j) => Number(j.cgtRate) === 0).length;
    const exitTaxCount = list.filter((j) => j.exitTax).length;
    const crsCount = list.filter((j) => j.crs).length;

    return `
      <div class="fhgt-kpi-row">
        <div class="fhgt-kpi"><div class="fhgt-kpi-label">${zh ? '精选司法区' : 'Jurisdictions'}</div><div class="fhgt-kpi-val">${list.length}</div><div class="fhgt-kpi-sub">${zh ? '大国 + 枢纽 + 离岸' : 'Major + Hubs + Offshore'}</div></div>
        <div class="fhgt-kpi"><div class="fhgt-kpi-label">${zh ? '全球 / 公民税' : 'Worldwide/CBT'}</div><div class="fhgt-kpi-val">${worldwideCount}</div><div class="fhgt-kpi-sub">${zh ? '境外所得需申报' : 'Global income'}</div></div>
        <div class="fhgt-kpi"><div class="fhgt-kpi-label">${zh ? '股票利得 0%' : '0% Equity CGT'}</div><div class="fhgt-kpi-val">${zeroCgtCount}</div><div class="fhgt-kpi-sub">${zh ? '含条件免税枢纽' : 'Incl. conditional'}</div></div>
        <div class="fhgt-kpi"><div class="fhgt-kpi-label">${zh ? '设个人离境税' : 'Exit Tax'}</div><div class="fhgt-kpi-val">${exitTaxCount}</div><div class="fhgt-kpi-sub">${zh ? '美/加/德/法/日/西等' : 'US/CA/DE/FR/JP/ES'}</div></div>
        <div class="fhgt-kpi"><div class="fhgt-kpi-label">${zh ? '参与 OECD CRS' : 'CRS Active'}</div><div class="fhgt-kpi-val">${crsCount} / ${list.length}</div><div class="fhgt-kpi-sub">${zh ? '美行 FATCA' : 'US uses FATCA'}</div></div>
      </div>

      <div class="fhgt-controls">
        <div class="fhgt-pills">
          ${METRICS.map((m) => `<button type="button" class="fhgt-pill ${gtState.mapMetric === m.key ? 'active' : ''}" data-gt-metric="${m.key}">${esc(zh ? m.zh : m.en)}</button>`).join('')}
        </div>
        <button type="button" class="fhgt-btn sm primary" data-gt-tab="trends">🧊 ${zh ? '3D纸雕 & 十年趋势' : '3D Diorama & 10Y'}</button>
      </div>

      <div class="fhgt-map-card">
        <div class="fhgt-map-head">
          <div class="fhgt-map-title">${zh ? `当前图层：${activeMetricObj.zh}（点击国家或锚点查看档案）` : `Layer: ${activeMetricObj.en}`}</div>
          <div class="fhgt-legend">${renderLegend(gtState.mapMetric)}</div>
        </div>
        <div class="fhgt-map-svg-wrap" id="fhgt-map-wrap">${renderWorldMapSvg()}</div>
      </div>

      ${(() => {
        const bm = gtState.data.cnBenchmark;
        if (!bm) return '';
        return `<div class="fhgt-cn-strip">
          <div class="fhgt-cn-strip-head">
            <div class="fhgt-cn-strip-title">★ ${zh ? '中国税负发展阶段与国际坐标：' : 'China Tax Stage: '}${esc(bm.stageLabelZh)}</div>
            <button type="button" class="fhgt-btn sm primary" data-gt-open-poster="cn_stage_benchmark">${zh ? '🖼 导出中国坐标海报' : 'China Poster'}</button>
          </div>
          <div class="fhgt-cn-strip-desc">${esc(bm.summaryZh)}</div>
          <div class="fhgt-cn-groups">
            ${bm.groups.map((g) => `<div class="fhgt-cn-gbox ${g.id === 'china' ? 'is-cn' : ''}">
              <strong style="color:${g.color};">${esc(g.zh)}</strong>
              <span>${g.codes.map((c) => { const jj = getJurisdiction(c); return jj ? `${jj.zh.replace('（迪拜）', '').replace('中国', '')} ${jj.burdenIndex}` : c; }).join(' · ')}</span>
            </div>`).join('')}
          </div>
          <div style="font-size:10.5px;color:var(--ink-secondary);">${esc(bm.methodNoteZh)}</div>
        </div>`;
      })()}

      <div class="fhgt-dir-bar">
        <div class="fhgt-pills">
          <button type="button" class="fhgt-pill ${gtState.regionFilter === 'all' ? 'active' : ''}" data-gt-region="all">${zh ? `全部 (${list.length})` : `All (${list.length})`}</button>
          ${Object.keys(regions).map((rk) => `<button type="button" class="fhgt-pill ${gtState.regionFilter === rk ? 'active' : ''}" data-gt-region="${rk}">${esc(zh ? regions[rk].zh : regions[rk].en)} (${list.filter((j) => j.region === rk).length})</button>`).join('')}
        </div>
        <div class="fhgt-select-row">
          <input type="search" class="fhgt-search" id="fhgt-search-input" value="${esc(gtState.searchQuery)}" placeholder="${zh ? '搜索国家 / 代码 / 税制 / 雷区…' : 'Search country / regime…'}" />
          <select class="fhgt-select" id="fhgt-sort-select">
            ${SORT_OPTIONS.map((s) => `<option value="${s.key}" ${gtState.sortKey === s.key ? 'selected' : ''}>${esc(zh ? s.zh : s.en)}</option>`).join('')}
          </select>
          <button type="button" class="fhgt-btn sm" id="fhgt-expand-all">${zh ? '全部展开' : 'Expand All'}</button>
          <button type="button" class="fhgt-btn sm" id="fhgt-collapse-all">${zh ? '全部收起' : 'Collapse All'}</button>
        </div>
      </div>

      <div style="font-size:11.5px;color:var(--ink-secondary);">
        ${zh ? `当前匹配 ${filtered.length} 个司法管辖区（默认折叠显示，点击任意一行展开完整税制细节与隐形坑）：` : `Showing ${filtered.length} jurisdictions (click any row to expand):`}
      </div>

      <div class="fhgt-acc-list">
        ${filtered.map((j) => {
          const isOpen = Boolean(gtState.expandedCodes[j.code]);
          const rColor = gtState.data.regimeMeta?.[j.regime]?.color || '#64748B';
          return `<div class="fhgt-acc-item ${isOpen ? 'open' : ''}">
            <button type="button" class="fhgt-acc-head" data-gt-toggle="${esc(j.code)}" aria-expanded="${isOpen}">
              <div class="fhgt-acc-title">
                <strong>${esc(zh ? j.zh : j.en)}</strong>
                <span>${esc(j.code)} · ${esc(zh ? j.en : j.code)}</span>
              </div>
              <span class="fhgt-badge" style="background:${rColor}">${esc(zh ? gtState.data.regimeMeta[j.regime].zh : gtState.data.regimeMeta[j.regime].en)}</span>
              <div class="fhgt-acc-metrics">
                <div><span>${zh ? '个税顶' : 'PIT'}</span><b>${fmtPct(j.pitTop)}</b></div>
                <div><span>${zh ? '利得' : 'CGT'}</span><b>${fmtPct(j.cgtRate)}</b></div>
                <div><span>${zh ? '股息' : 'Div'}</span><b>${fmtPct(j.dividendRate)}</b></div>
                <div><span>${zh ? '遗产' : 'Estate'}</span><b>${fmtPct(j.estateTaxTop)}</b></div>
                <div><span>${zh ? '指数' : 'Idx'}</span><b style="color:${j.burdenIndex >= 70 ? '#B42318' : (j.burdenIndex <= 30 ? '#0F766E' : 'inherit')}">${j.burdenIndex}</b></div>
              </div>
              <div class="fhgt-jcard-flags">
                ${j.exitTax ? `<span class="fhgt-badge warn">${zh ? '离境' : 'Exit'}</span>` : ''}
                ${j.crs ? `<span class="fhgt-badge soft">CRS</span>` : `<span class="fhgt-badge soft">${j.code === 'US' ? 'FATCA' : '非CRS'}</span>`}
              </div>
              <span class="fhgt-acc-chevron">▼</span>
            </button>
            ${isOpen ? `<div class="fhgt-acc-body">
              <div class="fhgt-acc-detail-grid">
                <div><b>${zh ? '税务居民判定：' : 'Residency: '}</b>${esc(zh ? j.residencyRuleZh : j.residencyRuleEn)}</div>
                <div><b>${zh ? '企业税 / 预提税：' : 'CIT / WHT: '}</b>${fmtPct(j.citRate)} / ${fmtPct(j.whtDividend)}</div>
                <div><b>${zh ? '资本利得细节：' : 'CGT Note: '}</b>${esc(j.cgtNoteZh)}</div>
                <div><b>${zh ? '股息与分红：' : 'Dividends: '}</b>${esc(j.dividendNoteZh)}</div>
                <div><b>${zh ? '房产与财富税：' : 'Property: '}</b>${esc(j.propertyTaxNoteZh)}${j.wealthTax ? (zh ? '（另有年度净财富税）' : ' (Wealth tax)') : ''}</div>
                <div><b>${zh ? '离境税政策：' : 'Exit Tax: '}</b>${esc(j.exitTaxNoteZh)}</div>
                <div><b>${zh ? '社保与附加：' : 'Social: '}</b>${esc(j.pitModel?.socialNoteZh || '—')}</div>
                <div><b>${zh ? '中国协定 / CFC：' : 'CN DTA / CFC: '}</b>${j.cnDta ? '✓' : '×'} · ${j.cfcLookthroughRisk.toUpperCase()}</div>
              </div>
              <div class="fhgt-alert-box" style="margin-top:4px;"><b>${zh ? '⚠ 最大隐形坑：' : '⚠ Pitfall: '}</b>${esc(zh ? j.pitfallZh : j.pitfallEn)}</div>
              <div class="fhgt-acc-actions">
                <span style="font-size:11px;color:var(--ink-secondary);">${esc(j.taxYear)} · ${esc(j.source)}</span>
                <div style="display:flex;gap:6px;">
                  <button type="button" class="fhgt-btn sm" data-gt-open="${esc(j.code)}">${zh ? '打开完整弹窗' : 'Full Modal'}</button>
                  <button type="button" class="fhgt-btn sm" data-gt-add-cmp="${esc(j.code)}">${zh ? '＋ 加入对比' : '+ Compare'}</button>
                  <button type="button" class="fhgt-btn sm primary" data-gt-send-calc="${esc(j.code)}">${zh ? '去试算 →' : 'Calc →'}</button>
                </div>
              </div>
            </div>` : ''}
          </div>`;
        }).join('')}
      </div>
    `;
  }

  /* ==================== V3.2: ARCHITECTURAL 3D PAPER-CUT DIORAMA ==================== */
  function getDioramaItems() {
    const all = gtState.data.jurisdictions;
    if (gtState.dioSet === 'top_heavy') {
      return all.slice().sort((a, b) => Number(b[gtState.dioMetric] || 0) - Number(a[gtState.dioMetric] || 0)).slice(0, 14);
    }
    if (gtState.dioSet === 'top_low') {
      return all.slice().sort((a, b) => Number(a[gtState.dioMetric] || 0) - Number(b[gtState.dioMetric] || 0)).slice(0, 14);
    }
    const core = ['FR', 'DE', 'JP', 'ES', 'CA', 'GB', 'AU', 'US', 'CN', 'BR', 'TH', 'CH', 'MY', 'SG', 'HK', 'AE'];
    return core.map((c) => getJurisdiction(c)).filter(Boolean)
      .sort((a, b) => Number(b[gtState.dioMetric] || 0) - Number(a[gtState.dioMetric] || 0));
  }

  function renderPaperDioramaSvg() {
    const th = DIO_THEMES[gtState.dioTheme] || DIO_THEMES.ivory;
    const metric = gtState.dioMetric;
    const items = getDioramaItems();
    const maxVal = Math.max(10, ...items.map((j) => Number(j[metric] || 0)));

    const W = 1080, H = 500;
    const n = items.length;
    const dx = n > 14 ? 54 : 60;  // generous horizontal spacing to eliminate crowding
    const dy = 4.2;               // gentle architectural isometric rise
    const bw = 32;                // front prism width
    const depthX = 16;            // isometric depth X (lit from top-left 45°)
    const depthY = -11;           // isometric depth Y
    const maxH = 210;
    const totalSpan = (n - 1) * dx + bw + depthX;
    const startX = Math.max(66, (W - totalSpan) / 2);
    const baseY = 342;

    // Isometric dot-matrix blueprint grid + 3% paper fiber turbulence
    const dotGrid = `<pattern id="fhgtIsoGrid" width="28" height="16.16" patternUnits="userSpaceOnUse">
      <circle cx="0" cy="0" r="0.9" fill="${th.gridDot}"></circle>
      <circle cx="14" cy="8.08" r="0.9" fill="${th.gridDot}"></circle>
      <circle cx="28" cy="16.16" r="0.9" fill="${th.gridDot}"></circle>
    </pattern>`;

    // 3-tier stepped layered paper-cut plinths (pure white & cool light gray alternating, 10px thick each)
    const xL = startX - 38;
    const xR = startX + (n - 1) * dx + bw + 28;
    const yL = baseY + 12;
    const yR = baseY - ((n - 1) * dy) + 12;
    const plinthTiers = [
      { padX: 28, padY: 22, offY: 22, top: th.plinthTopC, side: th.plinthSideC, h: 10 },
      { padX: 14, padY: 11, offY: 11, top: th.plinthTopB, side: th.plinthSideB, h: 11 },
      { padX: 0,  padY: 0,  offY: 0,  top: th.plinthTopA, side: th.plinthSideA, h: 11 }
    ];
    const plinthsSvg = plinthTiers.map((p, idx) => {
      const lx = xL - p.padX, rx = xR + p.padX;
      const ly = yL + p.offY, ry = yR + p.offY;
      const dpX = 36 + p.padX * 0.45, dpY = -24 - p.padY * 0.25;
      const topPts = `${lx},${ly} ${rx},${ry} ${rx + dpX},${ry + dpY} ${lx + dpX},${ly + dpY}`;
      const frontPts = `${lx},${ly} ${rx},${ry} ${rx},${ry + p.h} ${lx},${ly + p.h}`;
      const rightPts = `${rx},${ry} ${rx + dpX},${ry + dpY} ${rx + dpX},${ry + dpY + p.h} ${rx},${ry + p.h}`;
      return `<g filter="${idx === 0 ? 'url(#fhgtPlinthShadow)' : 'url(#fhgtSoftStepShadow)'}">
        <polygon points="${topPts}" fill="${p.top}" stroke="rgba(255,255,255,0.85)" stroke-width="1"></polygon>
        <polygon points="${frontPts}" fill="${p.side}" stroke="rgba(255,255,255,0.45)" stroke-width="0.6"></polygon>
        <polygon points="${rightPts}" fill="${shadeHex(p.side, -10)}" stroke="rgba(255,255,255,0.35)" stroke-width="0.6"></polygon>
      </g>`;
    }).join('');

    // Build prisms + cast shadows (light from top-left 45° -> cast shadow bottom-right)
    const colsSvg = items.map((j, i) => {
      const val = Number(j[metric] || 0);
      const h = Math.max(12, (val / maxVal) * maxH);
      const x = startX + i * dx;
      const y = baseY - i * dy;
      const sw = morandiPaperSwatch(j, metric);
      const isCn = j.code === 'CN';

      const frontPts = `${x},${y} ${x + bw},${y} ${x + bw},${y - h} ${x},${y - h}`;
      const topPts = `${x},${y - h} ${x + depthX},${y - h + depthY} ${x + bw + depthX},${y - h + depthY} ${x + bw},${y - h}`;
      const rightPts = `${x + bw},${y} ${x + bw + depthX},${y + depthY} ${x + bw + depthX},${y - h + depthY} ${x + bw},${y - h}`;

      // Trapezoid cast shadow extending bottom-right from the prism footprint (45° top-left light)
      const shLenX = Math.min(48, 12 + h * 0.2);
      const shLenY = Math.min(18, 5 + h * 0.06);
      const castShadowPts = `${x + bw},${y} ${x + bw + depthX},${y + depthY} ${x + bw + depthX + shLenX},${y + depthY + shLenY} ${x + bw + shLenX * 0.85},${y + shLenY + 2}`;
      const aoPts = `${x - 2},${y + 1.5} ${x + bw + 3},${y + 1.5} ${x + bw + depthX + 3},${y + depthY + 1.5} ${x + depthX - 2},${y + depthY + 1.5}`;

      // Paper-cut gold filigree base frame for ★ 中国
      const goldHalo = isCn ? (() => {
        const gp = 4;
        const gPts = `${x - gp},${y + gp * 0.6} ${x + bw + gp},${y + gp * 0.6} ${x + bw + depthX + gp},${y + depthY - gp * 0.4} ${x + depthX - gp},${y + depthY - gp * 0.4}`;
        return `<polygon points="${gPts}" fill="rgba(212,175,55,0.22)" stroke="#D4AF37" stroke-width="2" filter="url(#fhgtGoldGlow)"></polygon>`;
      })() : '';

      // Horizontal full label staggered cleanly onto 2 rows below the plinth with crisp leader lines
      const lbl = metric === 'burdenIndex' ? String(val) : fmtPct(val);
      const fullLabel = fullDioramaLabel(j);
      const isLowRow = i % 2 === 1;
      const lx = x + bw / 2;
      const anchorY = y + 18;
      const labelY = isLowRow ? baseY + 104 : baseY + 76;

      // Exact top center coords (for smart Tooltip leader line)
      const topCx = x + bw / 2 + depthX / 2;
      const topCy = y - h + depthY - (isCn ? 6 : 0);

      // 0.5px semi-transparent white paper-core cut edge along all outer & fold lines
      const edgeCol = isCn ? '#D4AF37' : th.edge;
      const edgeW = isCn ? 1.4 : 0.6;

      return `<g class="fhgt-dio-col${isCn ? ' is-cn' : ''}" data-gt-dio-code="${esc(j.code)}" data-cx="${topCx.toFixed(1)}" data-cy="${topCy.toFixed(1)}" data-vw="${W}" data-vh="${H}" tabindex="-1">
        <polygon class="fhgt-dio-shadow" points="${castShadowPts}" fill="url(#fhgtCastGrad)" opacity="0.62"></polygon>
        <polygon points="${aoPts}" fill="${th.ao}"></polygon>
        ${goldHalo}
        <g class="fhgt-dio-body">
          <g filter="url(#fhgtPaperShadow)">
            <polygon points="${frontPts}" fill="${sw.front}" stroke="${edgeCol}" stroke-width="${edgeW}" stroke-linejoin="round"></polygon>
            <polygon points="${rightPts}" fill="${sw.side}" stroke="${edgeCol}" stroke-width="${edgeW}" stroke-linejoin="round"></polygon>
            <polygon points="${topPts}" fill="${sw.top}" stroke="${isCn ? '#F5DC7E' : 'rgba(255,255,255,0.68)'}" stroke-width="${isCn ? 1.3 : 0.7}" stroke-linejoin="round"></polygon>
            <!-- Paper-fiber micro texture overlay on prism faces -->
            <polygon points="${frontPts}" fill="url(#fhgtPaperNoiseOverlay)" pointer-events="none"></polygon>
            <polygon points="${rightPts}" fill="url(#fhgtPaperNoiseOverlay)" pointer-events="none"></polygon>
            <!-- Crisp 0.5px white-core cut edge highlight -->
            <polyline points="${x},${y - h} ${x + bw},${y - h} ${x + bw},${y}" fill="none" stroke="rgba(255,255,255,0.55)" stroke-width="0.6" pointer-events="none"></polyline>
            <line x1="${x + bw}" y1="${y - h}" x2="${x + bw + depthX}" y2="${y - h + depthY}" stroke="rgba(255,255,255,0.55)" stroke-width="0.6" pointer-events="none"></line>
          </g>
          <!-- Orthogonal upright floating value (10px above top face) -->
          <text x="${x + bw / 2 + depthX / 2}" y="${y - h + depthY - 10}" text-anchor="middle" font-family="'DIN Alternate','Inter',ui-monospace,sans-serif" font-size="${isCn ? 12.5 : 11.5}" font-weight="800" fill="${isCn ? '#8C2D2D' : th.text}" filter="url(#fhgtTextLift)">${esc(lbl)}</text>
        </g>
        <!-- Crisp vertical leader line + horizontal full country label (ZERO truncation) -->
        <line x1="${lx}" y1="${anchorY + 6}" x2="${lx}" y2="${labelY - 13}" stroke="${isCn ? '#D4AF37' : 'rgba(100,116,139,0.34)'}" stroke-width="${isCn ? 1.2 : 0.8}" stroke-dasharray="${isCn ? 'none' : '2 2'}" pointer-events="none"></line>
        <circle cx="${lx}" cy="${anchorY + 6}" r="${isCn ? 2.6 : 1.7}" fill="${isCn ? '#D4AF37' : th.sub}" opacity="${isCn ? 1 : 0.6}" pointer-events="none"></circle>
        <text x="${lx}" y="${labelY}" text-anchor="middle" font-size="${isCn ? 11.5 : 10.8}" font-weight="${isCn ? 900 : 700}" fill="${isCn ? '#8C2D2D' : th.text}">${esc(fullLabel)}</text>
      </g>`;
    }).join('');

    return `<svg id="fhgt-dio-svg" class="fhgt-dio-stage-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="3D Paper-Cut Tax Diorama">
      <defs>
        ${dotGrid}
        <!-- Architectural fiber noise (3% opacity) -->
        <filter id="fhgtFiberNoise" x="0%" y="0%" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" seed="11" result="noise"></feTurbulence>
          <feColorMatrix type="saturate" values="0" in="noise" result="mono"></feColorMatrix>
          <feComponentTransfer in="mono">
            <feFuncA type="linear" slope="0.032"></feFuncA>
          </feComponentTransfer>
        </filter>
        <pattern id="fhgtPaperNoiseOverlay" width="120" height="120" patternUnits="userSpaceOnUse">
          <rect width="120" height="120" fill="rgba(255,255,255,0.03)"></rect>
          <circle cx="18" cy="24" r="0.6" fill="rgba(15,23,42,0.05)"></circle>
          <circle cx="64" cy="48" r="0.5" fill="rgba(255,255,255,0.12)"></circle>
          <circle cx="96" cy="18" r="0.55" fill="rgba(15,23,42,0.04)"></circle>
          <circle cx="38" cy="86" r="0.6" fill="rgba(15,23,42,0.045)"></circle>
          <circle cx="84" cy="96" r="0.5" fill="rgba(255,255,255,0.1)"></circle>
        </pattern>
        <linearGradient id="fhgtCastGrad" x1="0%" y1="0%" x2="100%" y2="40%">
          <stop offset="0%" stop-color="${th.shadow}" stop-opacity="0.72"></stop>
          <stop offset="100%" stop-color="${th.shadow}" stop-opacity="0"></stop>
        </linearGradient>
        <filter id="fhgtPaperShadow" x="-30%" y="-25%" width="180%" height="180%">
          <feDropShadow dx="5" dy="8" stdDeviation="4.2" flood-color="${th.shadow}"></feDropShadow>
        </filter>
        <filter id="fhgtPlinthShadow" x="-15%" y="-15%" width="140%" height="160%">
          <feDropShadow dx="8" dy="14" stdDeviation="8" flood-color="${th.shadow}"></feDropShadow>
        </filter>
        <filter id="fhgtSoftStepShadow" x="-12%" y="-12%" width="132%" height="145%">
          <feDropShadow dx="4" dy="7" stdDeviation="4" flood-color="${th.shadow}"></feDropShadow>
        </filter>
        <filter id="fhgtGoldGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feDropShadow dx="0" dy="0" stdDeviation="3.2" flood-color="#D4AF37" flood-opacity="0.65"></feDropShadow>
        </filter>
        <filter id="fhgtTextLift" x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="rgba(15,23,42,0.16)"></feDropShadow>
        </filter>
      </defs>

      <!-- Blueprint dot-matrix grid + subtle fiber texture -->
      <rect width="${W}" height="${H}" fill="url(#fhgtIsoGrid)" opacity="0.85"></rect>
      <rect width="${W}" height="${H}" fill="#000" filter="url(#fhgtFiberNoise)" pointer-events="none"></rect>

      <!-- Subtle editorial title -->
      <text x="36" y="42" font-size="16.5" font-weight="900" fill="${th.text}">3D 纸雕立体税负阶梯 · ${esc(METRICS.find((m) => m.key === metric)?.zh || '')}</text>
      <text x="36" y="62" font-size="11.5" fill="${th.sub}">光源：左上 45° 漫反射投影 · 悬停柱体上浮 12px 智能展开详情 · 点击进入全量档案</text>

      <!-- Stepped 3-layer paper plinths + 3D prisms -->
      ${plinthsSvg}
      ${colsSvg}
    </svg>`;
  }

  /* ==================== V3: 10-YEAR TAX EVOLUTION (STATIC + DYNAMIC) ==================== */
  function getInterpolatedTrendRows(metricKey, yearFloat) {
    const tData = gtState.data?.tenYearTrends;
    const mObj = tData?.metrics?.[metricKey];
    if (!mObj) return [];
    const idx0 = Math.max(0, Math.min(9, Math.floor(yearFloat)));
    const idx1 = idx0 + 1;
    const frac = Math.max(0, Math.min(1, yearFloat - idx0));
    return Object.entries(mObj.series).map(([cc, arr], i) => {
      const v0 = arr[idx0] ?? arr[arr.length - 1];
      const v1 = arr[idx1] ?? v0;
      const val = v0 + (v1 - v0) * frac;
      const j = getJurisdiction(cc);
      return {
        cc,
        zh: j ? j.zh : cc,
        en: j ? j.en : cc,
        val,
        color: TREND_PALETTE[i % TREND_PALETTE.length]
      };
    }).sort((a, b) => b.val - a.val || a.cc.localeCompare(b.cc));
  }

  function renderTenYearLineSvg() {
    const tData = gtState.data?.tenYearTrends;
    const mObj = tData?.metrics?.[gtState.trendMetric];
    if (!mObj) return '';
    const years = tData.years;
    const W = 940, H = 360, padL = 52, padR = 110, padT = 30, padB = 42;
    const innerW = W - padL - padR;
    const innerH = H - padT - padB;
    const allVals = Object.values(mObj.series).flat();
    const maxV = Math.ceil(Math.max(20, ...allVals) / 10) * 10;

    const xAt = (i) => padL + (i / (years.length - 1)) * innerW;
    const yAt = (v) => padT + innerH - (v / maxV) * innerH;

    const gridSvg = [0, 0.25, 0.5, 0.75, 1].map((r) => {
      const y = padT + innerH * (1 - r);
      const lbl = Math.round(maxV * r);
      return `<line x1="${padL}" y1="${y}" x2="${padL + innerW}" y2="${y}" stroke="rgba(120,115,105,0.2)" stroke-dasharray="3 3"></line>
        <text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="11" fill="var(--ink-secondary)">${lbl}</text>`;
    }).join('');

    const yearLabels = years.map((yr, i) => `<text x="${xAt(i)}" y="${H - 14}" text-anchor="middle" font-size="11" fill="var(--ink-secondary)">${yr}</text>`).join('');

    const lines = Object.entries(mObj.series).map(([cc, arr], idx) => {
      const col = cc === 'CN' ? '#B42318' : TREND_PALETTE[idx % TREND_PALETTE.length];
      const isCn = cc === 'CN';
      const d = arr.map((v, i) => `${i === 0 ? 'M' : 'L'}${xAt(i).toFixed(1)},${yAt(v).toFixed(1)}`).join(' ');
      const endV = arr[arr.length - 1];
      const j = getJurisdiction(cc);
      return `<path d="${d}" fill="none" stroke="${col}" stroke-width="${isCn ? 3.8 : 2.1}" opacity="${isCn ? 1 : 0.85}"></path>
        <circle cx="${xAt(arr.length - 1)}" cy="${yAt(endV)}" r="${isCn ? 4.8 : 3.2}" fill="${col}"></circle>
        <text x="${xAt(arr.length - 1) + 7}" y="${yAt(endV) + 3.5}" font-size="${isCn ? 11.5 : 10.5}" font-weight="${isCn ? 900 : 700}" fill="${col}">${esc((isCn ? '★中国' : (j?.zh || cc).slice(0, 4)))} ${gtState.trendMetric === 'burden' ? Math.round(endV) : endV.toFixed(1) + '%'}</text>`;
    }).join('');

    const infDots = (tData.inflections || [])
      .filter((inf) => inf.metric === gtState.trendMetric && mObj.series[inf.cc])
      .map((inf) => {
        const yi = years.indexOf(inf.year);
        if (yi < 0) return '';
        const val = mObj.series[inf.cc][yi];
        return `<circle cx="${xAt(yi)}" cy="${yAt(val)}" r="5.5" fill="#FFFFFF" stroke="#B42318" stroke-width="2"><title>${esc(inf.year + ' ' + inf.labelZh)}</title></circle>`;
      }).join('');

    return `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;display:block;">
      ${gridSvg}${yearLabels}${lines}${infDots}
    </svg>`;
  }

  function renderTrendsTab() {
    const zh = isZh();
    const tData = gtState.data.tenYearTrends;
    const years = tData?.years || [2016, 2026];
    const yrFloat = gtState.trendYearFloat;
    const curYr = years[Math.min(years.length - 1, Math.round(yrFloat))];
    const rows = getInterpolatedTrendRows(gtState.trendMetric, yrFloat);
    const maxRace = Math.max(10, ...Object.values(tData?.metrics?.[gtState.trendMetric]?.series || {}).flat());

    return `
      <div class="fhgt-controls">
        <div class="fhgt-pills">
          ${[
            { id: 'burdenIndex', zh: '综合税负指数' },
            { id: 'pitTop',      zh: '个税顶档' },
            { id: 'cgtRate',     zh: '资本利得税' },
            { id: 'estateTaxTop',zh: '遗产税上限' }
          ].map((m) => `<button type="button" class="fhgt-pill ${gtState.dioMetric === m.id ? 'active' : ''}" data-gt-dio-metric="${m.id}">${m.zh}</button>`).join('')}
        </div>
        <div class="fhgt-select-row">
          <select class="fhgt-select" id="fhgt-dio-set">
            <option value="core16" ${gtState.dioSet === 'core16' ? 'selected' : ''}>${zh ? '16 核心代表国' : '16 Core'}</option>
            <option value="top_heavy" ${gtState.dioSet === 'top_heavy' ? 'selected' : ''}>${zh ? '税负最高 Top 14' : 'Highest 14'}</option>
            <option value="top_low" ${gtState.dioSet === 'top_low' ? 'selected' : ''}>${zh ? '税负最低 Top 14' : 'Lowest 14'}</option>
          </select>
          ${Object.entries(DIO_THEMES).map(([k, th]) => `<button type="button" class="fhgt-btn sm ${gtState.dioTheme === k ? 'primary' : ''}" data-gt-dio-theme="${k}">${th.zh}</button>`).join('')}
        </div>
      </div>

      <div class="fhgt-diorama-card ${DIO_THEMES[gtState.dioTheme]?.cls || 'paper-ivory'}">
        <div class="fhgt-diorama-stage" id="fhgt-dio-stage">
          <div class="fhgt-diorama-svg-wrap">${renderPaperDioramaSvg()}</div>
          <svg class="fhgt-dio-leader-layer" id="fhgt-dio-leader"></svg>
          <div class="fhgt-dio-tooltip" id="fhgt-dio-tooltip"></div>
        </div>
        <div class="fhgt-dio-legend-row">
          <span style="font-weight:700;">莫兰迪纸张色阶：</span>
          <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#8C2D2D"></i>极高 (80–87+)</span>
          <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#C2593F"></i>高 (70–79)</span>
          <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#D48A5C"></i>中 (50–69)</span>
          <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#9EA8B0"></i>低 (30–49)</span>
          <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#2A7B76"></i>极低 / 免税港 (&lt;30)</span>
          <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#D48A5C;border:2px solid #D4AF37;"></i>★ 中国金边微抬高亮</span>
        </div>
      </div>

      <div class="fhgt-section-divider">
        <div class="fhgt-section-subtitle">📈 ${zh ? '近 10 年全球税负演变趋势（2016–2026）' : '10-Year Global Tax Evolution (2016–2026)'}</div>
        <div class="fhgt-select-row">
          <button type="button" class="fhgt-btn sm ${gtState.trendMode === 'race' ? 'primary' : ''}" data-gt-tr-mode="race">${zh ? '🎬 动态排名竞速' : 'Dynamic Race'}</button>
          <button type="button" class="fhgt-btn sm ${gtState.trendMode === 'line' ? 'primary' : ''}" data-gt-tr-mode="line">${zh ? '📉 静态折线趋势' : 'Static Lines'}</button>
          <button type="button" class="fhgt-btn sm" data-gt-open-anim="global_tax_anim">${zh ? '📹 录制十年动图 (MP4/GIF)' : 'Export Anim'}</button>
        </div>
      </div>

      <div class="fhgt-controls">
        <div class="fhgt-pills">
          ${Object.entries(tData?.metrics || {}).map(([k, m]) => `<button type="button" class="fhgt-pill ${gtState.trendMetric === k ? 'active' : ''}" data-gt-tr-metric="${k}">${esc(zh ? m.zh : m.en)}</button>`).join('')}
        </div>
      </div>

      ${gtState.trendMode === 'race' ? `
        <div class="fhgt-player-bar">
          <button type="button" class="fhgt-btn sm primary" id="fhgt-tr-play">${gtState.trendPlaying ? '⏸ 暂停' : '▶ 播放演变'}</button>
          <span class="fhgt-player-year" id="fhgt-tr-year">${curYr}</span>
          <input type="range" id="fhgt-tr-range" min="0" max="100" value="${Math.round(yrFloat * 10)}" />
          <select class="fhgt-select" id="fhgt-tr-speed">
            <option value="0.5" ${gtState.trendSpeed === 0.5 ? 'selected' : ''}>0.5×</option>
            <option value="1" ${gtState.trendSpeed === 1 ? 'selected' : ''}>1×</option>
            <option value="2" ${gtState.trendSpeed === 2 ? 'selected' : ''}>2×</option>
          </select>
        </div>
        <div class="fhgt-race-wrap" id="fhgt-race-wrap">
          ${rows.map((r) => `
            <div class="fhgt-race-row">
              <div class="fhgt-race-name">${esc(zh ? r.zh : r.en)}</div>
              <div class="fhgt-race-track"><div class="fhgt-race-fill" style="width:${((r.val / maxRace) * 100).toFixed(1)}%;background:${r.color};"></div></div>
              <div class="fhgt-race-val">${gtState.trendMetric === 'burden' ? Math.round(r.val) : r.val.toFixed(1) + '%'}</div>
            </div>
          `).join('')}
        </div>
      ` : `
        <div class="fhgt-panel">${renderTenYearLineSvg()}</div>
      `}

      <div class="fhgt-inflection-bar">
        ${(tData?.inflections || []).map((inf) => `<button type="button" class="fhgt-inf-chip" data-gt-inf-year="${inf.year}" data-gt-inf-metric="${inf.metric}"><b>${inf.year}</b> · ${esc(inf.labelZh)}</button>`).join('')}
      </div>
      <div style="font-size:11px;color:var(--ink-secondary);line-height:1.5;">${esc(tData?.noteZh || '')}</div>
    `;
  }

  function renderRadarSvg(items) {
    const zh = isZh();
    const dims = [
      { key: 'income', zh: '工薪税负', en: 'Income' },
      { key: 'capital', zh: '投资税负', en: 'Capital' },
      { key: 'corporate', zh: '企业税负', en: 'Corporate' },
      { key: 'exit', zh: '离境壁垒', en: 'Exit Tax' },
      { key: 'estate', zh: '遗产传承', en: 'Estate' },
      { key: 'compliance', zh: '穿透监管', en: 'Oversight' }
    ];
    const cx = 150, cy = 135, rMax = 92;
    const pointAt = (i, ratio) => {
      const ang = (Math.PI * 2 * i) / dims.length - Math.PI / 2;
      return [cx + Math.cos(ang) * rMax * ratio, cy + Math.sin(ang) * rMax * ratio];
    };
    const gridSvg = [0.25, 0.5, 0.75, 1].map((r) => `<polygon points="${dims.map((_, i) => pointAt(i, r).join(',')).join(' ')}" fill="none" stroke="rgba(120,115,105,0.22)" stroke-width="0.9"></polygon>`).join('');
    const axesSvg = dims.map((d, i) => {
      const [x2, y2] = pointAt(i, 1);
      const [lx, ly] = pointAt(i, 1.24);
      return `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="rgba(120,115,105,0.22)" stroke-width="0.9"></line>
        <text x="${lx}" y="${ly + 3}" text-anchor="middle" font-size="10.5" font-weight="600" fill="currentColor">${esc(zh ? d.zh : d.en)}</text>`;
    }).join('');
    const polys = items.map((j, idx) => {
      const col = COMPARE_COLORS[idx % COMPARE_COLORS.length];
      return `<polygon points="${dims.map((d, i) => pointAt(i, Math.max(0.03, (j.radar?.[d.key] || 0) / 100)).join(',')).join(' ')}" fill="${col}" fill-opacity="0.14" stroke="${col}" stroke-width="2"></polygon>`;
    }).join('');
    return `<svg viewBox="0 0 300 270" style="width:100%;max-width:300px;display:block;margin:0 auto;">${gridSvg}${axesSvg}${polys}</svg>`;
  }

  function renderCompareTab() {
    const zh = isZh();
    const all = gtState.data.jurisdictions;
    const selected = gtState.compareCodes.map((c) => getJurisdiction(c)).filter(Boolean);
    const rows = [
      { label: zh ? '征税模式' : 'Regime', fn: (j) => esc(zh ? j.regimeLabelZh : j.regimeLabelEn) },
      { label: zh ? '税务居民规则' : 'Residency', fn: (j) => esc(zh ? j.residencyRuleZh : j.residencyRuleEn) },
      { label: zh ? '综合税负指数' : 'Burden Index', fn: (j) => `<b>${j.burdenIndex}</b> / 100` },
      { label: zh ? '个税最高边际' : 'Top PIT', fn: (j) => `<b>${fmtPct(j.pitTop)}</b>` },
      { label: zh ? '股票资本利得' : 'Equity CGT', fn: (j) => `<b>${fmtPct(j.cgtRate)}</b><br><span style="font-size:10.5px;color:var(--ink-secondary)">${esc(j.cgtNoteZh)}</span>` },
      { label: zh ? '股息红利税' : 'Dividend', fn: (j) => `<b>${fmtPct(j.dividendRate)}</b>` },
      { label: zh ? '企业税 / 股息预提' : 'CIT / WHT', fn: (j) => `${fmtPct(j.citRate)} / ${fmtPct(j.whtDividend)}` },
      { label: zh ? '遗产 / 赠与税' : 'Estate / Gift', fn: (j) => `${fmtPct(j.estateTaxTop)} / ${fmtPct(j.giftTaxTop)}` },
      { label: zh ? '净财富税' : 'Wealth Tax', fn: (j) => j.wealthTax ? `<span class="fhgt-badge warn">${zh ? '有' : 'Yes'}</span>` : (zh ? '无' : 'No') },
      { label: zh ? '个人离境税' : 'Exit Tax', fn: (j) => j.exitTax ? `<span class="fhgt-badge warn">${zh ? '有' : 'Yes'}</span> <span style="font-size:10.5px">${esc(j.exitTaxNoteZh)}</span>` : `<span class="fhgt-badge ok">${zh ? '无' : 'No'}</span>` },
      { label: zh ? 'CRS / 中协定' : 'CRS / DTA', fn: (j) => `${j.crs ? 'CRS ✓' : (j.code === 'US' ? 'FATCA' : 'Non-CRS')} · ${j.cnDta ? (zh ? '中协定 ✓' : 'DTA ✓') : (zh ? '无' : 'No')}` },
      { label: zh ? '最大隐形坑' : 'Pitfall', fn: (j) => `<div class="fhgt-pitfall-cell">${esc(zh ? j.pitfallZh : j.pitfallEn)}</div>` }
    ];
    return `
      <div class="fhgt-controls">
        <div class="fhgt-pills">${COMPARE_PRESETS.map((p) => `<button type="button" class="fhgt-pill" data-gt-preset="${p.id}">${esc(p.zh)}</button>`).join('')}</div>
        <div class="fhgt-select-row">
          ${[0, 1, 2, 3].map((idx) => `<select class="fhgt-select" data-gt-cmp-slot="${idx}">${all.map((j) => `<option value="${esc(j.code)}" ${gtState.compareCodes[idx] === j.code ? 'selected' : ''}>${esc(zh ? j.zh : j.en)}</option>`).join('')}</select>`).join('')}
        </div>
      </div>
      <div class="fhgt-compare-layout">
        <div class="fhgt-panel">
          <div class="fhgt-panel-title"><span>${zh ? '六维税负与穿透雷达' : '6-Axis Radar'}</span><span style="font-size:10.5px;font-weight:400;color:var(--ink-secondary)">${zh ? '外扩=更重' : 'Outer=heavier'}</span></div>
          ${renderRadarSvg(selected)}
          <div class="fhgt-radar-legend">${selected.map((j, idx) => `<span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:${COMPARE_COLORS[idx % COMPARE_COLORS.length]}"></i>${esc(zh ? j.zh : j.en)}</span>`).join('')}</div>
        </div>
        <div class="fhgt-table-wrap">
          <table class="fhgt-table">
            <thead><tr><th>${zh ? '维度' : 'Dim'}</th>${selected.map((j, idx) => `<th style="border-top:3px solid ${COMPARE_COLORS[idx % COMPARE_COLORS.length]};min-width:165px;"><a href="javascript:void(0)" data-gt-open="${esc(j.code)}" style="color:inherit;text-decoration:none;">${esc(zh ? j.zh : j.en)}</a></th>`).join('')}</tr></thead>
            <tbody>${rows.map((r) => `<tr><td class="dim">${esc(r.label)}</td>${selected.map((j) => `<td>${r.fn(j)}</td>`).join('')}</tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderCalcTab() {
    const zh = isZh();
    const all = gtState.data.jurisdictions;
    const fx = gtState.data.meta.defaultUsdCny || 7.2;
    const isCny = gtState.calcCurrency === 'CNY';
    const baseJ = getJurisdiction(gtState.calcBase);
    const baseRes = computeTaxScenario(baseJ, gtState.calcInputs);
    const compareList = [gtState.calcBase, ...gtState.calcTargets]
      .filter((v, i, arr) => v && arr.indexOf(v) === i)
      .map((code) => ({ j: getJurisdiction(code), res: computeTaxScenario(getJurisdiction(code), gtState.calcInputs) }))
      .filter((x) => x.j);

    const warnings = [];
    if (baseJ?.exitTax && gtState.calcInputs.cgt >= 100000) {
      warnings.push(zh ? `⚠️ 离境税警示：基准地「${baseJ.zh}」大额浮盈迁出可能触发 Exit Tax（${baseJ.exitTaxNoteZh}）。` : `⚠️ Exit Tax Alert for ${baseJ.en}.`);
    }
    if (gtState.calcBase === 'CN' && compareList.some((x) => ['HK', 'SG', 'AE', 'KY', 'VG', 'MC'].includes(x.j.code))) {
      warnings.push(zh ? '⚠️ 中国税务居民警示：保留境内户籍/家庭/经济中心仍具全球申报义务，间接转让须防 7 号公告与 CFC 穿透。' : '⚠️ China domicile alert.');
    }
    const displayInput = (usdVal) => Math.round(isCny ? usdVal * fx : usdVal);
    const maxInput = isCny ? 20000000 : 3000000;

    return `
      <div class="fhgt-controls">
        <div class="fhgt-pills">${gtState.data.templates.map((t) => `<button type="button" class="fhgt-pill ${gtState.calcTemplate === t.id ? 'active' : ''}" data-gt-tpl="${t.id}">${esc(zh ? t.zh : t.en)}</button>`).join('')}</div>
        <div class="fhgt-select-row">
          <button type="button" class="fhgt-btn sm ${!isCny ? 'primary' : ''}" data-gt-cur="USD">USD ($)</button>
          <button type="button" class="fhgt-btn sm ${isCny ? 'primary' : ''}" data-gt-cur="CNY">CNY (¥)</button>
        </div>
      </div>
      <div class="fhgt-calc-grid">
        <div class="fhgt-panel">
          <div class="fhgt-panel-title">${zh ? '年度收入与资产结构' : 'Annual Income Mix'}</div>
          <div class="fhgt-field"><label><span>${zh ? '工资 / 奖金 / 期权' : 'Salary'}</span><span>${fmtMoney(gtState.calcInputs.salary, gtState.calcCurrency)}</span></label><input type="number" data-gt-inp="salary" value="${displayInput(gtState.calcInputs.salary)}" min="0" step="10000" /><input type="range" data-gt-rng="salary" min="0" max="${isCny ? 8000000 : 1200000}" step="${isCny ? 50000 : 10000}" value="${Math.min(displayInput(gtState.calcInputs.salary), isCny ? 8000000 : 1200000)}" /></div>
          <div class="fhgt-field"><label><span>${zh ? '股息 / 红利' : 'Dividends'}</span><span>${fmtMoney(gtState.calcInputs.dividend, gtState.calcCurrency)}</span></label><input type="number" data-gt-inp="dividend" value="${displayInput(gtState.calcInputs.dividend)}" min="0" step="5000" /><input type="range" data-gt-rng="dividend" min="0" max="${isCny ? 4000000 : 600000}" step="${isCny ? 20000 : 5000}" value="${Math.min(displayInput(gtState.calcInputs.dividend), isCny ? 4000000 : 600000)}" /></div>
          <div class="fhgt-field"><label><span>${zh ? '资本利得' : 'Capital Gains'}</span><span>${fmtMoney(gtState.calcInputs.cgt, gtState.calcCurrency)}</span></label><input type="number" data-gt-inp="cgt" value="${displayInput(gtState.calcInputs.cgt)}" min="0" step="50000" /><input type="range" data-gt-rng="cgt" min="0" max="${maxInput}" step="${isCny ? 100000 : 25000}" value="${Math.min(displayInput(gtState.calcInputs.cgt), maxInput)}" /></div>
          <div class="fhgt-field"><label><span>${zh ? '净租金收入' : 'Rental'}</span><span>${fmtMoney(gtState.calcInputs.rental, gtState.calcCurrency)}</span></label><input type="number" data-gt-inp="rental" value="${displayInput(gtState.calcInputs.rental)}" min="0" step="5000" /></div>
          <div class="fhgt-field" style="margin-top:12px;"><label><span>${zh ? '基准地' : 'Base'}</span></label><select class="fhgt-select" style="width:100%" id="fhgt-calc-base">${all.map((j) => `<option value="${esc(j.code)}" ${gtState.calcBase === j.code ? 'selected' : ''}>${esc(zh ? j.zh : j.en)}</option>`).join('')}</select></div>
          <div class="fhgt-field"><label><span>${zh ? '对比目标' : 'Targets'}</span></label><div style="display:grid;gap:6px;">${[0, 1, 2].map((idx) => `<select class="fhgt-select" data-gt-tgt-slot="${idx}">${all.map((j) => `<option value="${esc(j.code)}" ${gtState.calcTargets[idx] === j.code ? 'selected' : ''}>${esc(zh ? j.zh : j.en)}</option>`).join('')}</select>`).join('')}</div></div>
        </div>
        <div>
          <div class="fhgt-calc-bars">
            ${compareList.map(({ j, res }) => {
              const isBase = j.code === gtState.calcBase;
              const diff = res.net - baseRes.net;
              const p = (v) => (res.gross > 0 ? (v / res.gross) * 100 : 0);
              const pNet = Math.max(0, 100 - p(res.totalTax));
              return `<div class="fhgt-cbar-card">
                <div class="fhgt-cbar-head"><span class="fhgt-cbar-name"><a href="javascript:void(0)" data-gt-open="${esc(j.code)}" style="color:inherit;text-decoration:none;">${esc(zh ? j.zh : j.en)}</a>${isBase ? ` <span class="fhgt-badge soft">${zh ? '基准' : 'Base'}</span>` : ''}</span><span class="fhgt-cbar-etr">ETR ${res.etr.toFixed(1)}% · ${zh ? '到手' : 'Net'} ${fmtMoney(res.net, gtState.calcCurrency)}</span></div>
                <div class="fhgt-cbar-track">
                  <div class="fhgt-cbar-seg" style="width:${p(res.incomeTax).toFixed(2)}%;background:#B42318;"></div>
                  <div class="fhgt-cbar-seg" style="width:${p(res.socialTax).toFixed(2)}%;background:#DC6803;"></div>
                  <div class="fhgt-cbar-seg" style="width:${p(res.dividendTax).toFixed(2)}%;background:#D97706;"></div>
                  <div class="fhgt-cbar-seg" style="width:${p(res.cgtTax).toFixed(2)}%;background:#7C3AED;"></div>
                  <div class="fhgt-cbar-seg" style="width:${p(res.rentalTax).toFixed(2)}%;background:#2563EB;"></div>
                  <div class="fhgt-cbar-seg" style="width:${pNet.toFixed(2)}%;background:#0F766E;"></div>
                </div>
                <div class="fhgt-cbar-detail"><span>${zh ? '总税' : 'Tax'} <b>${fmtMoney(res.totalTax, gtState.calcCurrency)}</b></span><span>${zh ? '工薪+社保' : 'PIT+Soc'} <b>${fmtMoney(res.incomeTax + res.socialTax, gtState.calcCurrency)}</b></span><span>${zh ? '股息' : 'Div'} <b>${fmtMoney(res.dividendTax, gtState.calcCurrency)}</b></span><span>${zh ? '利得' : 'CGT'} <b>${fmtMoney(res.cgtTax, gtState.calcCurrency)}</b></span>${!isBase ? `<span>${zh ? '净差额' : 'vs Base'} <b style="color:${diff >= 0 ? '#0F766E' : '#B42318'}">${diff >= 0 ? '+' : ''}${fmtMoney(diff, gtState.calcCurrency)}</b></span>` : ''}</div>
              </div>`;
            }).join('')}
          </div>
          ${warnings.length ? `<div class="fhgt-alert-box">${warnings.join('<br>')}</div>` : ''}
          <div class="fhgt-netsav-panel">
            <div class="fhgt-panel-title" style="margin-bottom:6px;">
              <span>${zh ? '🏙 税后生活净结余（联动全球 50 城生活成本）' : '🏙 After-Tax Net Savings'}</span>
              <button type="button" class="fhgt-btn sm" data-gt-open-poster="city_net_savings">${zh ? '🖼 导出海报' : 'Poster'}</button>
            </div>
            <div class="fhgt-pills">${LIFESTYLE_TIERS.map((t) => `<button type="button" class="fhgt-pill ${gtState.lifestyleTier === t.id ? 'active' : ''}" data-gt-tier="${t.id}">${esc(zh ? t.zh : t.en)}</button>`).join('')}</div>
            <div class="fhgt-netsav-grid">
              ${(() => {
                const items = compareList.map(({ j }) => ({ j, ns: computeNetSavings(j, gtState.calcInputs, gtState.lifestyleTier) }));
                const best = items.reduce((a, x) => (!a || x.ns.netSavingsUsd > a.ns.netSavingsUsd ? x : a), null);
                return items.map(({ j, ns }) => `<div class="fhgt-ns-card ${best && j.code === best.j.code ? 'best' : ''}">
                  <div class="fhgt-ns-top"><span class="fhgt-ns-city">${esc(zh ? j.zh : j.en)} · ${esc(zh ? ns.city.zh : ns.city.en)}</span>${best && j.code === best.j.code ? `<span class="fhgt-badge ok">${zh ? '最高' : 'Top'}</span>` : ''}</div>
                  <div class="fhgt-ns-val ${ns.netSavingsUsd < 0 ? 'neg' : ''}">${fmtMoney(ns.netSavingsUsd, gtState.calcCurrency)}</div>
                  <div class="fhgt-ns-meta">${zh ? '留存率' : 'Rate'} <b>${ns.savingsRatePct.toFixed(1)}%</b> · COL ${ns.city.col}<br>${zh ? '税后' : 'Net'} ${fmtMoney(ns.net, gtState.calcCurrency)} − ${zh ? '生活费' : 'Living'} ${fmtMoney(ns.annualLivingUsd, gtState.calcCurrency)}${ns.city.isRef ? '<br>(参考基准)' : ''}</div>
                </div>`).join('');
              })()}
            </div>
          </div>
        </div>
      </div>
    `;
  }

  function renderRadarTab() {
    const zh = isZh();
    const timeline = gtState.data.policyTimeline || [];
    const filteredTl = timeline.filter((it) => {
      if (gtState.tlFilter === 'all') return true;
      if (gtState.tlFilter === '2025') return it.year === 2025;
      if (gtState.tlFilter === '2024') return it.year === 2024;
      if (gtState.tlFilter === 'CN') return it.cc === 'CN' || it.cc === 'HK';
      if (gtState.tlFilter === 'high') return it.impact === 'high';
      return true;
    });
    return `
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">
        <div style="font-size:12.5px;color:var(--ink-secondary);">${zh ? '基于公开成文法与 OECD 规则整理的 5 大高频穿透引爆点：' : 'Five statutory cross-border tax risk mechanisms:'}</div>
        <button type="button" class="fhgt-btn sm primary" data-gt-open-poster="risk_cheatsheet">${zh ? '🖼 导出避坑速查卡' : 'Export Cheatsheet'}</button>
      </div>
      <div class="fhgt-topic-list">
        ${gtState.data.riskTopics.map((t) => {
          const open = Boolean(gtState.openTopics[t.id]);
          return `<div class="fhgt-topic-card">
            <div class="fhgt-topic-head" data-gt-topic="${esc(t.id)}">
              <div><div class="fhgt-topic-tag">${esc(t.tag)}</div><div class="fhgt-topic-title">${esc(t.titleZh)}</div><div class="fhgt-topic-summary">${esc(t.summaryZh)}</div></div>
              <span class="fhgt-btn sm">${open ? (zh ? '收起' : 'Hide') : (zh ? '展开' : 'Expand')}</span>
            </div>
            ${open ? `<div class="fhgt-topic-body">
              <div class="fhgt-steps">${t.steps.map((s, i) => `<div class="fhgt-step"><div class="fhgt-step-q">Step ${i + 1} · ${esc(s.q)}</div><div class="fhgt-step-a">${esc(s.a)}</div></div>`).join('')}</div>
              <div class="fhgt-alert-box" style="margin-top:0;"><b>${zh ? '常见误区：' : 'Misconception: '}</b>${esc(t.redFlagZh)}</div>
              <div class="fhgt-auth">${esc(t.authorityZh)}</div>
            </div>` : ''}
          </div>`;
        }).join('')}
      </div>
      <div class="fhgt-section-divider">
        <div class="fhgt-section-subtitle">📜 ${zh ? '官方核验政策时间线' : 'Verified Policy Timeline'}</div>
        <div class="fhgt-pills">${[{ id: 'all', t: `全部 (${timeline.length})` }, { id: '2025', t: '2025' }, { id: '2024', t: '2024' }, { id: 'CN', t: '中国内地/香港' }, { id: 'high', t: '高影响' }].map((f) => `<button type="button" class="fhgt-pill ${gtState.tlFilter === f.id ? 'active' : ''}" data-gt-tl="${f.id}">${f.t}</button>`).join('')}</div>
      </div>
      <div class="fhgt-timeline">
        ${filteredTl.map((it) => `<div class="fhgt-tl-item impact-${esc(it.impact)}">
          <div class="fhgt-tl-head"><span class="fhgt-tl-date">${esc(it.date)}</span><button type="button" class="fhgt-badge soft" style="cursor:pointer" data-gt-open="${esc(it.cc)}">${esc(it.regionZh)}</button><span class="fhgt-badge ${it.impact === 'high' ? 'warn' : 'ok'}">${esc(it.tagZh)}</span><span class="fhgt-tl-doc">${esc(it.docNo)} · ${esc(it.authority)}</span></div>
          <div class="fhgt-tl-title">${esc(it.titleZh)}</div>
          <div class="fhgt-tl-text">${esc(it.factZh)}</div>
          <div class="fhgt-tl-imp"><b>${zh ? '规划含义：' : 'Implication: '}</b>${esc(it.implicationZh)}</div>
        </div>`).join('')}
      </div>
    `;
  }

  function renderQuizTab() {
    const zh = isZh();
    const a = gtState.quizAnswers;
    const risks = [], actions = [];
    let recCodes = ['HK', 'SG', 'MY', 'CH'];
    if (a.domicile === 'cn' && a.relocate === 'no') {
      risks.push(zh ? '中国户籍与家庭/经济中心保留境内：原则上仍具全球所得申报义务。' : 'Retained China domicile preserves worldwide obligations.');
      actions.push(zh ? '梳理境外券商股息/资本利得台账，依法办理双边协定抵免。' : 'Maintain foreign brokerage records for DTA credits.');
      recCodes = ['CN', 'HK', 'SG'];
    } else if (a.domicile === 'high_tax') {
      risks.push(zh ? '美/加/德/法/日/西/澳等国设离境税（Exit Tax）或高额遗产税。' : 'High-tax countries impose Exit/Estate taxes.');
      actions.push(zh ? '迁徙前先测算未实现浮盈“视同出售”成本。' : 'Model deemed-disposition Exit Tax before moving.');
      recCodes = ['CH', 'CY', 'AE', 'SG'];
    } else if (a.domicile === 'hub') {
      risks.push(zh ? '须确保实质居住证明（TRC）完备并满足经济实质规则。' : 'Keep TRC & economic substance documentation.');
      actions.push(zh ? '定期核查境外控股公司 FSIE/ES 经济实质。' : 'Audit entity substance periodically.');
      recCodes = ['SG', 'HK', 'AE', 'MC'];
    }
    if (a.income_type === 'equity') {
      risks.push(zh ? '股权退出易触发间接转让穿透（如 7 号公告）与 CFC 规则。' : 'Equity exits trigger indirect-transfer and CFC rules.');
      actions.push(zh ? '签约前完成税务身份与架构双论证。' : 'Conduct tax review before signing exit docs.');
    }
    if (a.estate === 'family') {
      risks.push(zh ? '子女获美/英/日等身份后，离岸信托可能面临高额继承/追溯税。' : 'Overseas heirs expose trusts to estate/throwback taxes.');
      actions.push(zh ? '装入信托前由双法域持牌律师审阅契约。' : 'Use dual-jurisdiction counsel before funding trusts.');
    }
    return `
      <div class="fhgt-quiz-grid">${gtState.data.quizQuestions.map((q) => `<div class="fhgt-quiz-card"><div class="fhgt-quiz-q">${esc(q.zh)}</div><div class="fhgt-quiz-opts">${q.options.map((o) => `<button type="button" class="fhgt-quiz-opt ${a[q.id] === o.v ? 'active' : ''}" data-gt-q="${esc(q.id)}" data-gt-v="${esc(o.v)}">${esc(zh ? o.zh : o.en)}</button>`).join('')}</div></div>`).join('')}</div>
      <div class="fhgt-result-card">
        <div class="fhgt-panel-title"><span>${zh ? '个性化风险清单与合规研究路径' : 'Personalized Risk Checklist'}</span><span class="fhgt-badge soft">${zh ? '仅供参考' : 'Educational'}</span></div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(250px,1fr));gap:14px;">
          <div><div style="font-size:12px;font-weight:800;color:#B42318;margin-bottom:6px;">${zh ? '核心关注风险' : 'Risks'}</div><ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.65;">${risks.map((r) => `<li>${esc(r)}</li>`).join('')}</ul></div>
          <div><div style="font-size:12px;font-weight:800;color:#0F766E;margin-bottom:6px;">${zh ? '建议合规动作' : 'Next Steps'}</div><ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.65;">${actions.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div>
        </div>
        <div style="margin-top:12px;"><div class="fhgt-pills">${recCodes.map((c) => { const j = getJurisdiction(c); return j ? `<button type="button" class="fhgt-btn sm" data-gt-open="${esc(c)}">${esc(zh ? j.zh : j.en)} · ${j.burdenIndex}</button>` : ''; }).join('')}</div></div>
        <div class="fhgt-cross-links">
          <a href="#sec-macro-global-cities" class="fhgt-cross-link"><strong>🏙 全球 50 城对标</strong><span>叠加生活成本算购买力</span></a>
          <a href="#sec-macro-realestate" class="fhgt-cross-link"><strong>🏠 全球与中国房产</strong><span>海外印花税与持有税</span></a>
          <a href="#sec-studio-edu-compass" class="fhgt-cross-link"><strong>🎓 AI 升学罗盘</strong><span>陪读警惕 183 天税籍</span></a>
        </div>
      </div>
    `;
  }

  function renderDetailModal() {
    if (!gtState.detailCode) return '';
    const j = getJurisdiction(gtState.detailCode);
    if (!j) return '';
    const zh = isZh();
    const rm = gtState.data.regimeMeta?.[j.regime];
    return `<div class="fhgt-modal-backdrop" id="fhgt-modal-backdrop"><div class="fhgt-modal" role="dialog" aria-modal="true">
      <div class="fhgt-modal-head"><div><span class="fhgt-badge" style="background:${rm?.color || '#64748B'};margin-bottom:6px;">${esc(zh ? j.regimeLabelZh : j.regimeLabelEn)}</span><div class="fhgt-modal-title">${esc(zh ? j.zh : j.en)} <span style="font-size:13px;font-weight:500;color:var(--ink-secondary)">${esc(j.en)} · ${esc(j.code)}</span></div><div style="font-size:12.5px;color:var(--ink-secondary);margin-top:3px;">${esc(zh ? j.taglineZh : j.taglineEn)}</div></div><button type="button" class="fhgt-btn sm" id="fhgt-modal-close">✕</button></div>
      <div class="fhgt-detail-grid">
        <div class="fhgt-detail-box"><span>综合指数</span><b>${j.burdenIndex}/100</b></div>
        <div class="fhgt-detail-box"><span>个税最高</span><b>${fmtPct(j.pitTop)}</b></div>
        <div class="fhgt-detail-box"><span>股票利得</span><b>${fmtPct(j.cgtRate)}</b></div>
        <div class="fhgt-detail-box"><span>股息税</span><b>${fmtPct(j.dividendRate)}</b></div>
        <div class="fhgt-detail-box"><span>企业税</span><b>${fmtPct(j.citRate)}</b></div>
        <div class="fhgt-detail-box"><span>预提税</span><b>${fmtPct(j.whtDividend)}</b></div>
        <div class="fhgt-detail-box"><span>遗产/赠与</span><b>${fmtPct(j.estateTaxTop)}/${fmtPct(j.giftTaxTop)}</b></div>
        <div class="fhgt-detail-box"><span>CRS/离境</span><b>${j.crs ? '✓' : '×'}/${j.exitTax ? '有' : '无'}</b></div>
      </div>
      <div class="fhgt-detail-list">
        <div><b>居民判定：</b>${esc(j.residencyRuleZh)}</div>
        <div><b>资本利得：</b>${esc(j.cgtNoteZh)}</div>
        <div><b>股息红利：</b>${esc(j.dividendNoteZh)}</div>
        <div><b>房产财富：</b>${esc(j.propertyTaxNoteZh)}${j.wealthTax ? '（另有年度净财富税）' : ''}</div>
        <div><b>离境税：</b>${esc(j.exitTaxNoteZh)}</div>
        <div><b>社保说明：</b>${esc(j.pitModel?.socialNoteZh || '—')}</div>
      </div>
      <div class="fhgt-alert-box" style="margin-bottom:14px;"><b>⚠ 最大隐形坑：</b>${esc(j.pitfallZh)}</div>
      <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
        <span style="font-size:11px;color:var(--ink-secondary);">${esc(j.taxYear)} · ${esc(j.source)}</span>
        <div style="display:flex;gap:8px;"><button type="button" class="fhgt-btn sm" data-gt-add-cmp="${esc(j.code)}">＋ 加入对比</button><button type="button" class="fhgt-btn sm primary" data-gt-send-calc="${esc(j.code)}">设为试算目标 →</button></div>
      </div>
    </div></div>`;
  }

  /* ==================== V3: RICH SOCIAL POSTER ENGINE ==================== */
  function openPoster(explicitTopic) {
    if (explicitTopic && POSTER_TOPICS[explicitTopic]) gtState.poster.topic = explicitTopic;
    ensureQrImage();
    init().then(() => { if (typeof window.openPosterModal === 'function') window.openPosterModal('global_tax_full'); });
  }

  function openAnimPoster() {
    init().then(() => { if (typeof window.openPosterModal === 'function') window.openPosterModal('global_tax_anim'); });
  }

  function updatePosterField(key, val) {
    gtState.poster[key] = val;
    renderPosterControls();
    if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas();
  }

  function updateAnimField(key, val) {
    gtState.animPoster[key] = val;
    renderAnimPosterControls();
    if (typeof window.renderAnimPreviewBar === 'function') window.renderAnimPreviewBar();
    if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas();
  }

  function getPosterFilenameSlug() {
    return `GLOBAL-TAX-${String(gtState.poster.topic).toUpperCase()}-${String(gtState.poster.format).toUpperCase()}`;
  }

  function getAnimFilenameSlug() {
    return `GLOBAL-TAX-10Y-${gtState.animPoster.metric.toUpperCase()}-${gtState.animPoster.ratio.replace(':', 'x')}`;
  }

  function renderPosterControls() {
    const panel = document.getElementById('poster-custom-panel');
    if (!panel) return;
    const cfg = gtState.poster;
    const titleVal = cfg.customTitle || '';
    const titleLen = charLen(titleVal);
    const lenColor = titleLen > 20 ? '#B42318' : '#0F766E';
    panel.innerHTML = `
      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>1. 富图文海报版式（小绿书/小红书/抖音）</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${Object.entries(POSTER_TOPICS).map(([k, m]) => `<button class="btn-mini" style="${cfg.topic === k ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubGlobalTax.updatePosterField('topic','${k}')">${esc(m.zh)}</button>`).join('')}
        </div>
        <div style="margin-top:7px;"><button class="btn-mini" style="background:#B42318;color:#fff;font-weight:700;" onclick="FinHubGlobalTax.openAnimPoster()">🎬 切换十年动态竞速视频/GIF</button></div>
      </div>
      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>2. 社媒标准画幅</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${Object.entries(POSTER_FORMATS).map(([k, f]) => `<button class="btn-mini" style="${cfg.format === k ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubGlobalTax.updatePosterField('format','${k}')">${esc(f.zh)}</button>`).join('')}
        </div>
      </div>
      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>3. 主标题（小绿书建议 ≤20 字符）</span><span style="font-family:monospace;font-size:11px;color:${lenColor};">${titleLen}/20</span></div>
        <input class="inp" style="width:100%;margin-bottom:6px;" value="${esc(titleVal)}" placeholder="留空使用默认短标题（≤18字）" oninput="FinHubGlobalTax.updatePosterField('customTitle', this.value)" />
        <input class="inp" style="width:100%;" value="${esc(cfg.customSubtitle || '')}" placeholder="留空自动生成副标题" oninput="FinHubGlobalTax.updatePosterField('customSubtitle', this.value)" />
      </div>
      <div class="poster-cfg-group" style="margin-bottom:0;">
        <div class="poster-cfg-title"><label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;"><input type="checkbox" ${cfg.showQr ? 'checked' : ''} onchange="FinHubGlobalTax.updatePosterField('showQr', this.checked)" /><span>底部合成官方公众号二维码原图</span></label></div>
        <div style="font-size:10.5px;color:var(--ink-secondary);line-height:1.4;margin-bottom:6px;">五要素：收藏 · 转发 · 关注 DAVYLAB 公众号 · 官方二维码原图 · By DAVYLAB（微信内扫码请以最终成图实测为准）</div>
        <input class="inp" style="width:100%;" value="${esc(cfg.footerNote || '')}" oninput="FinHubGlobalTax.updatePosterField('footerNote', this.value)" />
      </div>
    `;
  }

  function renderAnimPosterControls() {
    const panel = document.getElementById('poster-custom-panel');
    if (!panel) return;
    const ap = gtState.animPoster;
    const tData = gtState.data?.tenYearTrends;
    panel.innerHTML = `
      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>1. 十年动态演变指标</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${Object.entries(tData?.metrics || { burden: { zh: '综合税负指数' }, cit: { zh: '企业税 CIT' }, pit: { zh: '个税顶档 PIT' } }).map(([k, m]) => `<button class="btn-mini" style="${ap.metric === k ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubGlobalTax.updateAnimField('metric','${k}')">${esc(m.zh)}</button>`).join('')}
        </div>
      </div>
      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>2. 视频/GIF 画幅</span></div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          ${['9:16', '3:4', '1:1', '16:9'].map((r) => `<button class="btn-mini" style="${ap.ratio === r ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubGlobalTax.updateAnimField('ratio','${r}')">${r}</button>`).join('')}
        </div>
      </div>
      <div class="poster-cfg-group" style="margin-bottom:0;">
        <div class="poster-cfg-title"><span>3. 时长（秒）</span></div>
        <div style="display:flex;gap:6px;">
          ${[6, 8, 12].map((d) => `<button class="btn-mini" style="${ap.durationSec === d ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubGlobalTax.updateAnimField('durationSec',${d})">${d}s</button>`).join('')}
        </div>
      </div>
    `;
  }

  function wrapCanvasText(ctx, text, maxW, maxLines) {
    const chars = Array.from(String(text || ''));
    const lines = [];
    let cur = '';
    for (let i = 0; i < chars.length; i++) {
      const next = cur + chars[i];
      if (ctx.measureText(next).width > maxW && cur) {
        lines.push(cur);
        cur = chars[i];
        if (maxLines && lines.length >= maxLines - 1) {
          lines.push(cur + chars.slice(i + 1).join(''));
          return lines;
        }
      } else {
        cur = next;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function drawWorldMapToCanvas(ctx, boxX, boxY, boxW, boxH, metric, isDark) {
    if (!gtState.worldMap?.countries) return;
    const vb = gtState.worldMap.viewBox || [0, 0, 960, 470];
    const scale = Math.min(boxW / vb[2], boxH / vb[3]);
    const ox = boxX + (boxW - vb[2] * scale) / 2;
    const oy = boxY + (boxH - vb[3] * scale) / 2;
    const byIso3 = {};
    (gtState.data?.jurisdictions || []).forEach((j) => { if (j.iso3) byIso3[j.iso3] = j; });

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);
    gtState.worldMap.countries.forEach((c) => {
      const j = byIso3[c.iso3];
      ctx.fillStyle = j ? colorForMetric(j, metric) : (isDark ? '#334155' : '#DDD7CA');
      if (typeof Path2D !== 'undefined') {
        const p = new Path2D(c.d);
        ctx.fill(p);
        ctx.strokeStyle = isDark ? 'rgba(15,23,42,0.7)' : 'rgba(255,255,255,0.7)';
        ctx.lineWidth = 0.6;
        ctx.stroke(p);
      }
    });
    (gtState.data?.jurisdictions || []).filter((j) => Array.isArray(j.pin)).forEach((j) => {
      ctx.beginPath();
      ctx.arc(j.pin[0], j.pin[1], 5.5, 0, Math.PI * 2);
      ctx.fillStyle = colorForMetric(j, metric);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    });
    ctx.restore();
  }

  function drawSocialFooter(ctx, W, H, pad, st, cfg) {
    const sub = st?.sub || '#5F5A52';
    const ink = st?.ink || '#1A1918';
    const border = st?.line || 'rgba(26,25,24,0.14)';
    const accent = '#0F766E';
    const barH = H >= 1400 ? 118 : 96;
    const fy = H - barH;
    ctx.fillStyle = st?.isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.03)';
    ctx.fillRect(0, fy, W, barH);
    ctx.fillStyle = border;
    ctx.fillRect(pad, fy, W - pad * 2, 1.5);

    const qrSize = barH - 22;
    const qrImg = cfg.showQr ? ensureQrImage() : null;
    if (cfg.showQr && qrImg && qrImg.complete && qrImg.naturalWidth > 0) {
      const qx = W - pad - qrSize;
      const qy = fy + 11;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(qx - 5, qy - 5, qrSize + 10, qrSize + 10);
      ctx.drawImage(qrImg, qx, qy, qrSize, qrSize);
    } else if (cfg.showQr) {
      const qx = W - pad - qrSize;
      const qy = fy + 11;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(qx - 3, qy - 3, qrSize + 6, qrSize + 6);
      ctx.strokeStyle = border;
      ctx.strokeRect(qx - 3, qy - 3, qrSize + 6, qrSize + 6);
      ctx.fillStyle = sub; ctx.font = '600 11px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('QR加载中', qx + qrSize / 2, qy + qrSize / 2 + 4);
      ctx.textAlign = 'left';
    }

    ctx.fillStyle = ink; ctx.font = '800 19px sans-serif';
    ctx.fillText('收藏 ★  ·  转发 ↗  ·  关注 DAVYLAB 公众号', pad, fy + (barH * 0.44));
    ctx.fillStyle = accent; ctx.font = '700 14px monospace';
    ctx.fillText('By DAVYLAB  |  FinHub 全球税负与跨境财富罗盘', pad, fy + (barH * 0.72));
    return barH;
  }

  function drawCanvasLegendRow(ctx, items, x, y, maxW, subColor) {
    let cx = x;
    let cy = y;
    const lineH = 22;
    ctx.font = '700 12.5px sans-serif';
    items.forEach((it) => {
      const tw = ctx.measureText(it.t).width + 26;
      if (cx + tw > x + maxW && cx > x) {
        cx = x;
        cy += lineH;
      }
      ctx.fillStyle = it.c;
      ctx.fillRect(cx, cy - 10, 12, 12);
      ctx.strokeStyle = 'rgba(0,0,0,0.16)';
      ctx.lineWidth = 0.8;
      ctx.strokeRect(cx, cy - 10, 12, 12);
      ctx.fillStyle = subColor;
      ctx.fillText(it.t, cx + 16, cy);
      cx += tw + 8;
    });
    return (cy - y) + lineH;
  }

  function drawPosterCanvas(canvas, st) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cfg = gtState.poster;
    const dpr = 2;
    const [W, H] = POSTER_FORMATS[cfg.format]?.dims || [1080, 1440];
    const isSlide = cfg.format === 'slide_169';
    const isSq = cfg.format === 'square_11';
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bg = st?.bg || '#FAF8F4';
    const card = st?.card || '#FFFFFF';
    const ink = st?.ink || '#1A1918';
    const sub = st?.sub || '#5F5A52';
    const accent = '#0F766E';
    const red = st?.isDark ? '#F87171' : '#B42318';
    const amber = st?.isDark ? '#FBBF24' : '#B45309';
    const border = st?.line || 'rgba(26,25,24,0.14)';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);
    if (!gtState.data) {
      ctx.fillStyle = ink; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('正在加载全球税负数据...', W / 2, H / 2); ctx.textAlign = 'left';
      init().then(() => { if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas(); });
      return;
    }

    const pad = isSlide ? 50 : 46;
    const innerW = W - pad * 2;
    const footerH = cfg.showWatermark ? (H >= 1400 ? 118 : 96) : 24;
    const contentBottom = H - footerH - 18;

    // Masthead
    ctx.fillStyle = ink; ctx.fillRect(pad, 26, innerW, 3);
    ctx.fillStyle = accent; ctx.fillRect(pad, 32, 130, 2.5);
    ctx.fillStyle = sub; ctx.font = '700 13px sans-serif';
    ctx.fillText(`FINHUB · GLOBAL TAX COMPASS · ${gtState.data.meta.taxYear}`, pad, 54);
    ctx.textAlign = 'right'; ctx.fillText('BY DAVYLAB', W - pad, 54); ctx.textAlign = 'left';

    const defaults = {
      tax_index_atlas:    ['全球税负全景指数图（含中国坐标）', '世界地图色阶 + 发达/中国/发展中/低税枢纽 4 组对照'],
      cn_stage_benchmark: ['中国税负在全球什么位置？', '发达经济体 vs 中国 vs 发展中/同阶段 vs 属地低税枢纽'],
      tax_matrix_card:    ['六大税种×各国税率速查', '含色深档位说明：一眼看清个税/利得/股息/企业/遗产/离境税'],
      social_cover:       ['全球税负真相：别只看名义税率', '3个反常识结论 × 征税模式图例 · 收藏备用'],
      risk_cheatsheet:    ['跨境税务避坑5大核心雷区', 'CRS透明与反避税穿透时代 · 成文法核验清单'],
      city_net_savings:   ['全球城市税后生活净结余图', '税负试算 × 全球50城生活成本真实留存对照']
    };
    const [dTitle, dSub] = defaults[cfg.topic] || defaults.tax_index_atlas;
    ctx.fillStyle = ink; ctx.font = `900 ${isSlide ? 36 : (isSq ? 34 : 42)}px sans-serif`;
    ctx.fillText(cfg.customTitle || dTitle, pad, isSq ? 102 : 110);
    ctx.fillStyle = sub; ctx.font = `500 ${isSlide ? 15.5 : 17}px sans-serif`;
    ctx.fillText(cfg.customSubtitle || dSub, pad, isSq ? 128 : 140);
    let y = isSq ? 150 : 166;

    const burdenLegendItems = [
      { c: '#0F766E', t: '0 极低' },
      { c: '#2A9D8F', t: '1–22 低' },
      { c: '#E9C46A', t: '23–40 中低' },
      { c: '#E76F51', t: '41–58 中高' },
      { c: '#C2410C', t: '59–76 高' },
      { c: '#991B1B', t: '77–100 极高' },
      { c: st?.isDark ? '#334155' : '#DDD7CA', t: '未收录' }
    ];

    if (cfg.topic === 'tax_index_atlas') {
      const mapW = isSlide ? innerW * 0.56 : innerW;
      const mapH = isSlide ? 420 : (isSq ? 290 : 410);
      ctx.fillStyle = st?.isDark ? 'rgba(255,255,255,0.03)' : '#F2EDE2';
      ctx.fillRect(pad, y, mapW, mapH);
      ctx.strokeStyle = border; ctx.strokeRect(pad, y, mapW, mapH);
      drawWorldMapToCanvas(ctx, pad + 8, y + 8, mapW - 16, mapH - 16, 'burdenIndex', Boolean(st?.isDark));

      // Explicit Color-Depth Legend directly below the map!
      const legY = y + mapH + 18;
      const legUsedH = drawCanvasLegendRow(ctx, burdenLegendItems, pad, legY, mapW, sub);
      ctx.fillStyle = sub; ctx.font = '500 11.5px sans-serif';
      ctx.fillText('色阶说明：综合税负与穿透指数(0–100)，颜色越深=法定税负及CRS/CFC穿透越重（不等同于宏观税负/GDP）。', pad, legY + legUsedH + 4);

      // 4-Group Stage Ladder INCLUDING ★ 中国内地 (68)
      const ladderCodes = [
        { c: 'FR', grp: '发达' }, { c: 'DE', grp: '发达' }, { c: 'JP', grp: '发达' },
        { c: 'GB', grp: '发达' }, { c: 'US', grp: '发达' },
        { c: 'CN', grp: '中国' },
        { c: 'IN', grp: '同阶' }, { c: 'BR', grp: '同阶' }, { c: 'MX', grp: '同阶' },
        { c: 'VN', grp: '发展' },
        { c: 'SG', grp: '枢纽' }, { c: 'HK', grp: '枢纽' }, { c: 'AE', grp: '枢纽' }
      ];
      const lx = isSlide ? pad + innerW * 0.59 : pad;
      const lw = isSlide ? innerW * 0.41 : innerW;
      let ly = isSlide ? y + 10 : legY + legUsedH + 26;
      ctx.fillStyle = ink; ctx.font = '800 17px sans-serif';
      ctx.fillText('国际坐标：发达 / ★中国 / 发展中 / 低税枢纽', lx, ly + 8);
      ly += 24;
      const maxRows = isSq ? 10 : 13;
      const shown = isSq ? ladderCodes.filter((x) => !['GB', 'BR', 'MX'].includes(x.c)) : ladderCodes;
      const rowStep = Math.min(44, Math.max(28, (contentBottom - ly) / Math.min(maxRows, shown.length)));
      shown.forEach(({ c, grp }) => {
        const j = getJurisdiction(c);
        if (!j || ly + 22 > contentBottom) return;
        const isCn = c === 'CN';
        const barCol = isCn ? '#B42318' : (grp === '发达' ? '#991B1B' : (grp === '枢纽' ? '#0F766E' : '#D97706'));
        if (isCn) {
          ctx.fillStyle = st?.isDark ? 'rgba(180,35,24,0.22)' : 'rgba(180,35,24,0.09)';
          ctx.fillRect(lx - 6, ly - 2, lw + 12, Math.max(24, rowStep - 4));
          ctx.strokeStyle = '#B42318'; ctx.lineWidth = 1.4;
          ctx.strokeRect(lx - 6, ly - 2, lw + 12, Math.max(24, rowStep - 4));
        }
        ctx.fillStyle = isCn ? '#B42318' : ink;
        ctx.font = `${isCn ? '900' : '700'} ${isSlide ? 13 : 14}px sans-serif`;
        ctx.fillText(`${isCn ? '★ 中国内地' : `${grp}·${j.zh.replace('（迪拜）', '').replace('中国', '')}`}`, lx, ly + 15);
        const bx = lx + (isSlide ? 124 : 136);
        const bw = Math.max(80, lw - (isSlide ? 174 : 204));
        ctx.fillStyle = st?.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)';
        ctx.fillRect(bx, ly + 5, bw, 13);
        ctx.fillStyle = barCol;
        ctx.fillRect(bx, ly + 5, Math.max(6, (j.burdenIndex / 100) * bw), 13);
        ctx.fillStyle = barCol; ctx.font = '800 13.5px monospace'; ctx.textAlign = 'right';
        ctx.fillText(`${j.burdenIndex}`, lx + lw, ly + 16);
        ctx.textAlign = 'left';
        ly += rowStep;
      });
    } else if (cfg.topic === 'cn_stage_benchmark') {
      const bm = gtState.data.cnBenchmark;
      // 1) Horizontal 0-100 Global Spectrum Bar
      ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, isSlide ? 178 : 220);
      ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, isSlide ? 178 : 220);
      ctx.fillStyle = ink; ctx.font = '800 18px sans-serif';
      ctx.fillText('全球综合税负标尺（0 → 100）：颜色越深代表名义税率及穿透监管越重', pad + 18, y + 32);

      const sx = pad + 26, sw = innerW - 52, sy = y + (isSlide ? 78 : 96), sh = 24;
      const bands = [
        { from: 0, to: 22, c: '#2A9D8F', lbl: '低税枢纽' },
        { from: 22, to: 40, c: '#E9C46A', lbl: '中低' },
        { from: 40, to: 58, c: '#E76F51', lbl: '发展中主力' },
        { from: 58, to: 76, c: '#C2410C', lbl: '高档过渡' },
        { from: 76, to: 100, c: '#991B1B', lbl: '发达高税' }
      ];
      bands.forEach((b) => {
        const bx = sx + (b.from / 100) * sw;
        const bw = ((b.to - b.from) / 100) * sw;
        ctx.fillStyle = b.c; ctx.fillRect(bx, sy, bw, sh);
        ctx.fillStyle = '#FFFFFF'; ctx.font = '700 11.5px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(b.lbl, bx + bw / 2, sy + 16);
      });
      ctx.textAlign = 'left';

      // Plot benchmark country pins on spectrum
      const pins = [
        { c: 'AE', lbl: '阿14', up: true }, { c: 'HK', lbl: '港24', up: false }, { c: 'SG', lbl: '新26', up: true },
        { c: 'TH', lbl: '泰48', up: true }, { c: 'VN', lbl: '越50', up: false }, { c: 'MX', lbl: '墨58', up: true },
        { c: 'BR', lbl: '巴62', up: false }, { c: 'IN', lbl: '印65', up: true },
        { c: 'CN', lbl: '★中国68', up: false },
        { c: 'US', lbl: '美76', up: true }, { c: 'GB', lbl: '英78', up: false }, { c: 'JP', lbl: '日82', up: true },
        { c: 'DE', lbl: '德83', up: false }, { c: 'FR', lbl: '法87', up: true }
      ];
      pins.forEach((p) => {
        const j = getJurisdiction(p.c);
        if (!j) return;
        const px = sx + (j.burdenIndex / 100) * sw;
        const isCn = p.c === 'CN';
        ctx.fillStyle = isCn ? '#B42318' : ink;
        ctx.fillRect(px - (isCn ? 2 : 1), sy - (isCn ? 14 : 6), isCn ? 4 : 2, sh + (isCn ? 28 : 12));
        ctx.font = `${isCn ? '900 15px' : '700 12px'} sans-serif`; ctx.textAlign = 'center';
        ctx.fillText(p.lbl, px, p.up ? sy - 16 : sy + sh + (isCn ? 32 : 24));
      });
      ctx.textAlign = 'left';
      y += (isSlide ? 196 : 240);

      // 2) 4-Group Comparison Cards
      const gap = 14;
      const gCols = isSlide ? 4 : 2;
      const gW = (innerW - gap * (gCols - 1)) / gCols;
      const gH = isSlide ? 142 : 138;
      (bm?.groups || []).forEach((g, gi) => {
        const col = gi % gCols, row = Math.floor(gi / gCols);
        const gx = pad + col * (gW + gap), gy = y + row * (gH + gap);
        ctx.fillStyle = g.id === 'china' ? (st?.isDark ? 'rgba(180,35,24,0.18)' : 'rgba(180,35,24,0.06)') : card;
        ctx.fillRect(gx, gy, gW, gH);
        ctx.strokeStyle = g.id === 'china' ? '#B42318' : border; ctx.lineWidth = g.id === 'china' ? 2 : 1;
        ctx.strokeRect(gx, gy, gW, gH);
        ctx.fillStyle = g.color; ctx.fillRect(gx, gy, gW, 5);
        ctx.font = '800 17px sans-serif'; ctx.fillText(g.zh, gx + 14, gy + 30);
        ctx.fillStyle = ink; ctx.font = '600 13.5px sans-serif';
        const txt = g.codes.map((c) => {
          const jj = getJurisdiction(c);
          return jj ? `${jj.zh.replace('（迪拜）', '')} ${jj.burdenIndex}（个${fmtPct(jj.pitTop)}/企${fmtPct(jj.citRate)}）` : c;
        });
        txt.slice(0, 4).forEach((ln, li) => ctx.fillText(ln, gx + 14, gy + 56 + li * 21));
      });
      y += (isSlide ? 160 : (gH + gap) * 2 + 12);

      // 3) Structural Traits explaining China's Stage
      const traits = bm?.traits || [];
      ctx.fillStyle = ink; ctx.font = '800 18px sans-serif';
      ctx.fillText(`中国定位研判：${bm?.stageLabelZh || ''}`, pad, y + 18);
      y += 32;
      const th = isSlide ? 56 : Math.min(84, (contentBottom - y - 50) / Math.max(1, traits.length));
      traits.forEach((tr) => {
        if (y + th > contentBottom - 26) return;
        ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, th - 8);
        ctx.fillStyle = '#B42318'; ctx.fillRect(pad, y, 5, th - 8);
        ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, th - 8);
        ctx.fillStyle = ink; ctx.font = '800 15.5px sans-serif'; ctx.fillText(`${tr.dim}：${tr.cn}`, pad + 18, y + 26);
        ctx.fillStyle = sub; ctx.font = '500 13.5px sans-serif'; ctx.fillText(`对比参照：${tr.cmp}`, pad + 18, y + (th > 60 ? 50 : 44));
        y += th;
      });
      ctx.fillStyle = sub; ctx.font = '500 11.5px sans-serif';
      ctx.fillText(bm?.methodNoteZh || '', pad, Math.min(contentBottom - 6, y + 16));
    } else if (cfg.topic === 'tax_matrix_card') {
      // Explicit Matrix Color Legend at top
      const matLeg = [
        { c: 'rgba(15,118,110,0.28)', t: '深绿 = 0% 免税' },
        { c: 'rgba(42,157,143,0.22)', t: '浅绿 = 偏低(<35%上限)' },
        { c: 'rgba(217,119,6,0.26)',  t: '琥珀 = 中等(35–60%上限)' },
        { c: 'rgba(180,35,24,0.32)',  t: '深红 = 偏高(≥60%上限)' },
        { c: 'rgba(180,35,24,0.20)',  t: '离境列：红=有 / 绿=无' }
      ];
      y += drawCanvasLegendRow(ctx, matLeg, pad, y + 4, innerW, sub) + 6;

      const codes = ['CN', 'US', 'JP', 'GB', 'DE', 'FR', 'CH', 'BR', 'VN', 'SG', 'HK', 'AE'];
      const items = codes.map((c) => getJurisdiction(c)).filter(Boolean);
      const cols = ['司法区', '个税顶', '利得', '股息', '企业', '遗产', '离境'];
      const colW = [innerW * 0.24, innerW * 0.125, innerW * 0.125, innerW * 0.125, innerW * 0.125, innerW * 0.125, innerW * 0.135];
      const hdrH = 42;
      const rowH = Math.min(68, Math.max(36, (contentBottom - y - hdrH) / items.length));
      let cx = pad;
      ctx.fillStyle = st?.isDark ? '#334155' : '#23211E'; ctx.fillRect(pad, y, innerW, hdrH);
      cols.forEach((lbl, ci) => {
        ctx.fillStyle = '#FCFBF8'; ctx.font = '800 15px sans-serif';
        ctx.textAlign = ci === 0 ? 'left' : 'center';
        ctx.fillText(lbl, ci === 0 ? cx + 14 : cx + colW[ci] / 2, y + 27);
        cx += colW[ci];
      });
      ctx.textAlign = 'left'; y += hdrH;
      const heat = (v, max) => {
        const r = Math.max(0, Math.min(1, v / max));
        if (r === 0) return 'rgba(15,118,110,0.28)';
        if (r < 0.35) return 'rgba(42,157,143,0.22)';
        if (r < 0.6) return 'rgba(217,119,6,0.26)';
        return 'rgba(180,35,24,0.32)';
      };
      items.forEach((j) => {
        const isCn = j.code === 'CN';
        cx = pad;
        ctx.fillStyle = isCn ? (st?.isDark ? 'rgba(180,35,24,0.18)' : 'rgba(180,35,24,0.06)') : card;
        ctx.fillRect(pad, y, innerW, rowH);
        ctx.strokeStyle = isCn ? '#B42318' : border; ctx.lineWidth = isCn ? 1.6 : 1;
        ctx.strokeRect(pad, y, innerW, rowH);
        ctx.fillStyle = isCn ? '#B42318' : ink; ctx.font = `${isCn ? '900' : '800'} 15.5px sans-serif`;
        ctx.fillText(isCn ? '★ 中国内地' : j.zh.replace('（迪拜）', ''), cx + 14, y + rowH / 2 + 5);
        cx += colW[0];
        [{ v: j.pitTop, max: 55, t: fmtPct(j.pitTop) }, { v: j.cgtRate, max: 35, t: fmtPct(j.cgtRate) }, { v: j.dividendRate, max: 50, t: fmtPct(j.dividendRate) }, { v: j.citRate, max: 35, t: fmtPct(j.citRate) }, { v: j.estateTaxTop, max: 55, t: fmtPct(j.estateTaxTop) }].forEach((cell, ci) => {
          ctx.fillStyle = heat(cell.v, cell.max); ctx.fillRect(cx + 3, y + 3, colW[ci + 1] - 6, rowH - 6);
          ctx.fillStyle = ink; ctx.font = '700 14.5px monospace'; ctx.textAlign = 'center';
          ctx.fillText(cell.t, cx + colW[ci + 1] / 2, y + rowH / 2 + 5);
          cx += colW[ci + 1];
        });
        ctx.fillStyle = j.exitTax ? 'rgba(180,35,24,0.22)' : 'rgba(15,118,110,0.18)';
        ctx.fillRect(cx + 3, y + 3, colW[6] - 6, rowH - 6);
        ctx.fillStyle = j.exitTax ? red : accent; ctx.font = '800 13.5px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(j.exitTax ? '有离境税' : '无', cx + colW[6] / 2, y + rowH / 2 + 5);
        ctx.textAlign = 'left'; y += rowH;
      });
    } else if (cfg.topic === 'social_cover') {
      const kpis = [
        { num: '37', lbl: '核心司法管辖区', sub: '大国+属地枢纽+离岸', col: ink },
        { num: '32/37', lbl: '已实施 CRS 交换', sub: '美行 FATCA 独立穿透', col: red },
        { num: '68', lbl: '中国综合指数', sub: '中高位过渡（法87/新26）', col: amber }
      ];
      const gap = 16, kw = (innerW - gap * 2) / 3;
      kpis.forEach((k, i) => {
        const kx = pad + i * (kw + gap);
        ctx.fillStyle = card; ctx.fillRect(kx, y, kw, 122);
        ctx.strokeStyle = border; ctx.strokeRect(kx, y, kw, 122);
        ctx.fillStyle = k.col; ctx.fillRect(kx, y, kw, 5);
        ctx.font = '900 40px sans-serif'; ctx.fillText(k.num, kx + 18, y + 58);
        ctx.fillStyle = ink; ctx.font = '800 16px sans-serif'; ctx.fillText(k.lbl, kx + 18, y + 84);
        ctx.fillStyle = sub; ctx.font = '500 12.5px sans-serif'; ctx.fillText(k.sub, kx + 18, y + 106);
      });
      y += 140;
      const mapH = Math.max(200, Math.min(390, (contentBottom - y) * 0.54));
      ctx.fillStyle = st?.isDark ? 'rgba(255,255,255,0.03)' : '#F2EDE2';
      ctx.fillRect(pad, y, innerW, mapH);
      ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, mapH);
      drawWorldMapToCanvas(ctx, pad + 8, y + 8, innerW - 16, mapH - 16, 'regime', Boolean(st?.isDark));
      y += mapH + 18;
      // Explicit 5-Regime Map Legend
      const rm = gtState.data.regimeMeta || {};
      const regItems = Object.keys(rm).map((k) => ({ c: rm[k].color, t: rm[k].zh }));
      regItems.push({ c: st?.isDark ? '#334155' : '#DDD7CA', t: '未收录' });
      y += drawCanvasLegendRow(ctx, regItems, pad, y, innerW, sub) + 10;

      const pts = [
        '01 · 征税模式 > 名义税率：全球征税、属地、汇入制差出一个数量级',
        '02 · 离岸零税 ≠ 股东免税：CRS + 7号公告 + CFC 穿透无死角',
        '03 · 迁出比迁入更贵：大额浮盈离开美/加/德/日易触发离境税'
      ];
      const ph = Math.min(68, (contentBottom - y - 16) / 3);
      pts.forEach((txt) => {
        if (y + ph > contentBottom + 10) return;
        ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, ph);
        ctx.fillStyle = accent; ctx.fillRect(pad, y, 6, ph);
        ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, ph);
        ctx.fillStyle = ink; ctx.font = `800 ${isSlide ? 16 : 18}px sans-serif`;
        ctx.fillText(txt, pad + 20, y + ph / 2 + 6);
        y += ph + 10;
      });
    } else if (cfg.topic === 'risk_cheatsheet') {
      const topics = gtState.data.riskTopics || [];
      const gap = 14;
      const rowH = Math.max(100, (contentBottom - y - gap * 4) / 5);
      topics.slice(0, 5).forEach((t, i) => {
        ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, rowH);
        ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, rowH);
        ctx.fillStyle = red; ctx.fillRect(pad, y, 6, rowH);
        ctx.font = '800 13px monospace'; ctx.fillText(`0${i + 1} · ${t.tag}`, pad + 20, y + 26);
        ctx.fillStyle = ink; ctx.font = `800 ${isSlide ? 18 : 20}px sans-serif`; ctx.fillText(t.titleZh, pad + 20, y + 54);
        ctx.fillStyle = sub; ctx.font = `500 ${isSlide ? 13 : 14.5}px sans-serif`;
        wrapCanvasText(ctx, t.redFlagZh, innerW - 44, isSlide ? 1 : 2).forEach((ln, li) => ctx.fillText(ln, pad + 20, y + 80 + li * 21));
        if (!isSlide && rowH > 130) { ctx.fillStyle = accent; ctx.font = '600 12.5px sans-serif'; ctx.fillText(t.authorityZh, pad + 20, y + rowH - 16); }
        y += rowH + gap;
      });
    } else if (cfg.topic === 'city_net_savings') {
      // Explicit 3-segment bar legend
      y += drawCanvasLegendRow(ctx, [
        { c: red, t: '红色 = 年度总税费' },
        { c: amber, t: '琥珀 = 估算年度生活费（NYC=100 折算）' },
        { c: accent, t: '青绿 = 税后生活净结余' }
      ], pad, y + 4, innerW, sub) + 10;

      const codes = [gtState.calcBase, ...gtState.calcTargets].filter((v, i, a) => v && a.indexOf(v) === i);
      const items = codes.map((c) => getJurisdiction(c)).filter(Boolean).map((j) => ({ j, ns: computeNetSavings(j, gtState.calcInputs, gtState.lifestyleTier) }));
      const maxGross = Math.max(1, ...items.map((x) => x.ns.gross));
      const gap = 16;
      const rowH = Math.max(115, (contentBottom - y - gap * 3) / Math.max(1, Math.min(4, items.length)));
      items.slice(0, 4).forEach(({ j, ns }) => {
        ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, rowH);
        ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, rowH);
        ctx.fillStyle = ink; ctx.font = '800 22px sans-serif'; ctx.fillText(`${j.code === 'CN' ? '★ ' : ''}${j.zh} · ${ns.city.zh}`, pad + 22, y + 36);
        ctx.textAlign = 'right'; ctx.fillStyle = ns.netSavingsUsd >= 0 ? accent : red; ctx.font = '900 23px sans-serif';
        ctx.fillText(`净结余 ${fmtMoney(ns.netSavingsUsd, gtState.calcCurrency)} (${ns.savingsRatePct.toFixed(1)}%)`, pad + innerW - 22, y + 36);
        ctx.textAlign = 'left';
        const bw = innerW - 44;
        const wTax = (ns.totalTax / maxGross) * bw;
        const wLiv = (ns.annualLivingUsd / maxGross) * bw;
        const wSav = Math.max(0, (ns.netSavingsUsd / maxGross) * bw);
        ctx.fillStyle = st?.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.06)'; ctx.fillRect(pad + 22, y + 54, bw, 26);
        ctx.fillStyle = red; ctx.fillRect(pad + 22, y + 54, wTax, 26);
        ctx.fillStyle = amber; ctx.fillRect(pad + 22 + wTax, y + 54, wLiv, 26);
        ctx.fillStyle = accent; ctx.fillRect(pad + 22 + wTax + wLiv, y + 54, wSav, 26);
        ctx.fillStyle = sub; ctx.font = '600 13.5px sans-serif';
        ctx.fillText(`有效税率 ${ns.etr.toFixed(1)}% · 生活费 ${fmtMoney(ns.annualLivingUsd, gtState.calcCurrency)} (COL ${ns.city.col})`, pad + 22, y + 104);
        y += rowH + gap;
      });
    }

    if (cfg.showWatermark) drawSocialFooter(ctx, W, H, pad, st, cfg);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* Native animated 10-year tax evolution frame renderer (used by index.html MP4/GIF exporter) */
  function drawAnimPosterFrame(ctx, st, pOverride) {
    const ap = gtState.animPoster;
    const progress = pOverride != null ? Math.max(0, Math.min(1, pOverride)) : (window.__finhubBridge?.getState?.()?.animPoster?.progress || 0);
    const canvas = ctx.canvas;
    const ratioMap = { '9:16': [1080, 1920], '3:4': [1080, 1440], '1:1': [1080, 1080], '16:9': [1600, 900] };
    const [W, H] = ratioMap[ap.ratio] || [1080, 1920];
    if (canvas && (canvas.width !== W || canvas.height !== H)) { canvas.width = W; canvas.height = H; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const bg = st?.bg || '#FAF8F4', card = st?.card || '#FFFFFF', ink = st?.ink || '#1A1918', sub = st?.sub || '#5F5A52', accent = '#0F766E';
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    if (!gtState.data?.tenYearTrends) return;

    const tData = gtState.data.tenYearTrends;
    const curFloat = ap.startIdx + (ap.endIdx - ap.startIdx) * progress;
    const yrLabel = tData.years[Math.min(tData.years.length - 1, Math.round(curFloat))];
    const rows = getInterpolatedTrendRows(ap.metric, curFloat);
    const maxVal = Math.max(10, ...Object.values(tData.metrics[ap.metric]?.series || {}).flat());

    const pad = 52;
    ctx.fillStyle = ink; ctx.fillRect(pad, 36, W - pad * 2, 4);
    ctx.fillStyle = '#B42318'; ctx.fillRect(pad, 44, 140, 3);
    ctx.fillStyle = sub; ctx.font = '700 16px sans-serif'; ctx.fillText('FINHUB · 全球税负十年演变（2016–2026）', pad, 76);
    ctx.textAlign = 'right'; ctx.fillText('BY DAVYLAB', W - pad, 76); ctx.textAlign = 'left';

    ctx.fillStyle = ink; ctx.font = `900 ${W >= 1500 ? 42 : 46}px sans-serif`;
    ctx.fillText(tData.metrics[ap.metric]?.zh || '全球税负指数', pad, 134);
    ctx.fillStyle = '#B42318'; ctx.font = `900 ${W >= 1500 ? 74 : 96}px monospace`;
    ctx.textAlign = 'right'; ctx.fillText(String(yrLabel), W - pad, H - 108); ctx.textAlign = 'left';

    const topY = 178, bottomY = H - 170;
    const step = (bottomY - topY) / rows.length;
    rows.forEach((r, i) => {
      const y = topY + i * step;
      const barH = Math.max(18, step * 0.62);
      const trackX = pad + 128, trackW = W - pad * 2 - 224;
      ctx.fillStyle = ink; ctx.font = `800 ${step > 60 ? 22 : 18}px sans-serif`;
      ctx.textAlign = 'right'; ctx.fillText(r.zh.replace('（迪拜）', ''), trackX - 16, y + barH * 0.72); ctx.textAlign = 'left';
      ctx.fillStyle = st?.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(trackX, y, trackW, barH);
      const bw = Math.max(6, (r.val / maxVal) * trackW);
      ctx.fillStyle = r.color; ctx.fillRect(trackX, y, bw, barH);
      ctx.fillStyle = ink; ctx.font = `800 ${step > 60 ? 22 : 18}px monospace`;
      ctx.fillText(ap.metric === 'burden' ? Math.round(r.val).toString() : r.val.toFixed(1) + '%', trackX + bw + 12, y + barH * 0.72);
    });

    // Progress timeline bar
    ctx.fillStyle = card; ctx.fillRect(pad, H - 72, W - pad * 2, 10);
    ctx.fillStyle = accent; ctx.fillRect(pad, H - 72, (W - pad * 2) * progress, 10);
    ctx.fillStyle = sub; ctx.font = '600 14px sans-serif'; ctx.fillText(ap.footerNote || 'By DAVYLAB', pad, H - 36);
  }

  function stopTrendTimer() {
    if (trendPlayTimer) { clearInterval(trendPlayTimer); trendPlayTimer = null; }
    gtState.trendPlaying = false;
  }

  function toggleTrendPlay() {
    if (gtState.trendPlaying) { stopTrendTimer(); render(); return; }
    if (gtState.trendYearFloat >= 9.95) gtState.trendYearFloat = 0;
    gtState.trendPlaying = true;
    render();
    trendPlayTimer = setInterval(() => {
      if (!gtState.trendPlaying || gtState.tab !== 'trends' || gtState.trendMode !== 'race') { stopTrendTimer(); return; }
      gtState.trendYearFloat = Math.min(10, gtState.trendYearFloat + 0.08 * gtState.trendSpeed);
      const wrap = document.getElementById('fhgt-race-wrap');
      const yrEl = document.getElementById('fhgt-tr-year');
      const rng = document.getElementById('fhgt-tr-range');
      if (rng) rng.value = Math.round(gtState.trendYearFloat * 10);
      if (yrEl) yrEl.textContent = String(gtState.data.tenYearTrends.years[Math.min(10, Math.round(gtState.trendYearFloat))]);
      if (wrap) {
        const rows = getInterpolatedTrendRows(gtState.trendMetric, gtState.trendYearFloat);
        const maxRace = Math.max(10, ...Object.values(gtState.data.tenYearTrends.metrics[gtState.trendMetric].series).flat());
        wrap.innerHTML = rows.map((r) => `<div class="fhgt-race-row"><div class="fhgt-race-name">${esc(isZh() ? r.zh : r.en)}</div><div class="fhgt-race-track"><div class="fhgt-race-fill" style="width:${((r.val / maxRace) * 100).toFixed(1)}%;background:${r.color};"></div></div><div class="fhgt-race-val">${gtState.trendMetric === 'burden' ? Math.round(r.val) : r.val.toFixed(1) + '%'}</div></div>`).join('');
      }
      if (gtState.trendYearFloat >= 10) { stopTrendTimer(); render(); }
    }, 60);
  }

  function bindEvents(root) {
    root.querySelectorAll('[data-gt-tab]').forEach((btn) => btn.addEventListener('click', () => { stopTrendTimer(); gtState.tab = btn.getAttribute('data-gt-tab'); render(); }));
    root.querySelectorAll('[data-gt-metric]').forEach((btn) => btn.addEventListener('click', () => { gtState.mapMetric = btn.getAttribute('data-gt-metric'); render(); }));
    root.querySelectorAll('[data-gt-region]').forEach((btn) => btn.addEventListener('click', () => { gtState.regionFilter = btn.getAttribute('data-gt-region'); render(); }));
    root.querySelectorAll('[data-gt-toggle]').forEach((btn) => btn.addEventListener('click', () => {
      const code = btn.getAttribute('data-gt-toggle');
      gtState.expandedCodes[code] = !gtState.expandedCodes[code];
      render();
    }));

    const sortSel = root.querySelector('#fhgt-sort-select');
    if (sortSel) sortSel.addEventListener('change', () => { gtState.sortKey = sortSel.value; render(); });
    const expAll = root.querySelector('#fhgt-expand-all');
    if (expAll) expAll.addEventListener('click', () => { gtState.data.jurisdictions.forEach((j) => { gtState.expandedCodes[j.code] = true; }); render(); });
    const colAll = root.querySelector('#fhgt-collapse-all');
    if (colAll) colAll.addEventListener('click', () => { gtState.expandedCodes = {}; render(); });

    const search = root.querySelector('#fhgt-search-input');
    if (search) {
      let isComp = false;
      const commitSearch = (target) => {
        const pos = target && typeof target.selectionStart === 'number' ? target.selectionStart : null;
        gtState.searchQuery = target ? target.value : '';
        render();
        const next = root.querySelector('#fhgt-search-input');
        if (next) {
          try { next.focus({ preventScroll: true }); } catch (_) { try { next.focus(); } catch (__) {} }
          const p = pos !== null ? Math.min(pos, next.value.length) : next.value.length;
          try { next.setSelectionRange(p, p); } catch (_) {}
        }
      };
      search.addEventListener('compositionstart', () => { isComp = true; });
      search.addEventListener('compositionend', (e) => { isComp = false; commitSearch(e.target || search); });
      search.addEventListener('input', (e) => {
        if (isComp || (e && e.isComposing)) return;
        commitSearch(e.target || search);
      });
    }

    root.querySelectorAll('[data-gt-open]').forEach((el) => el.addEventListener('click', () => { gtState.detailCode = el.getAttribute('data-gt-open'); render(); }));

    // Diorama & Trends controls
    root.querySelectorAll('[data-gt-dio-metric]').forEach((b) => b.addEventListener('click', () => { gtState.dioMetric = b.getAttribute('data-gt-dio-metric'); render(); }));
    root.querySelectorAll('[data-gt-dio-theme]').forEach((b) => b.addEventListener('click', () => { gtState.dioTheme = b.getAttribute('data-gt-dio-theme'); render(); }));
    const dioSet = root.querySelector('#fhgt-dio-set');
    if (dioSet) dioSet.addEventListener('change', () => { gtState.dioSet = dioSet.value; render(); });
    root.querySelectorAll('[data-gt-tr-mode]').forEach((b) => b.addEventListener('click', () => { stopTrendTimer(); gtState.trendMode = b.getAttribute('data-gt-tr-mode'); render(); }));
    root.querySelectorAll('[data-gt-tr-metric]').forEach((b) => b.addEventListener('click', () => { gtState.trendMetric = b.getAttribute('data-gt-tr-metric'); render(); }));
    const playBtn = root.querySelector('#fhgt-tr-play');
    if (playBtn) playBtn.addEventListener('click', toggleTrendPlay);
    const trRange = root.querySelector('#fhgt-tr-range');
    if (trRange) trRange.addEventListener('input', () => { stopTrendTimer(); gtState.trendYearFloat = Number(trRange.value) / 10; render(); });
    const trSpeed = root.querySelector('#fhgt-tr-speed');
    if (trSpeed) trSpeed.addEventListener('change', () => { gtState.trendSpeed = Number(trSpeed.value) || 1; });
    root.querySelectorAll('[data-gt-inf-year]').forEach((b) => b.addEventListener('click', () => {
      stopTrendTimer();
      const yr = Number(b.getAttribute('data-gt-inf-year'));
      gtState.trendMetric = b.getAttribute('data-gt-inf-metric') || gtState.trendMetric;
      gtState.trendYearFloat = Math.max(0, Math.min(10, yr - 2016));
      render();
    }));

    // Map/Diorama tooltips & click
    const tooltip = document.getElementById('fhgt-tooltip') || (() => {
      const div = document.createElement('div');
      div.id = 'fhgt-tooltip'; div.className = 'fhgt-map-tooltip';
      document.body.appendChild(div);
      return div;
    })();
    root.querySelectorAll('[data-gt-code]').forEach((el) => {
      const code = el.getAttribute('data-gt-code');
      const j = getJurisdiction(code);
      if (!j) return;
      el.addEventListener('click', () => { tooltip.classList.remove('show'); gtState.detailCode = code; render(); });
      el.addEventListener('mousemove', (e) => {
        tooltip.innerHTML = `<strong>${esc(j.zh)} · ${esc(j.regimeLabelZh)}</strong><div>个税顶 ${fmtPct(j.pitTop)} · 利得 ${fmtPct(j.cgtRate)} · 股息 ${fmtPct(j.dividendRate)}</div><div>遗产 ${fmtPct(j.estateTaxTop)} · 离境 ${j.exitTax ? '有' : '无'} · 综合 ${j.burdenIndex}</div>`;
        tooltip.classList.add('show');
        tooltip.style.left = Math.min(window.innerWidth - 270, e.clientX + 14) + 'px';
        tooltip.style.top = Math.min(window.innerHeight - 95, e.clientY + 14) + 'px';
      });
      el.addEventListener('mouseleave', () => tooltip.classList.remove('show'));
    });

    // V3.2: 3D Paper-Cut Diorama smart-avoiding frosted glass Tooltip + dashed elbow leader + Z-lift hover focus
    const dioStage = root.querySelector('#fhgt-dio-stage');
    const dioSvg = root.querySelector('#fhgt-dio-svg');
    const dioTip = root.querySelector('#fhgt-dio-tooltip');
    const dioLeader = root.querySelector('#fhgt-dio-leader');
    if (dioStage && dioSvg && dioTip && dioLeader) {
      const clearDioHover = () => {
        dioSvg.classList.remove('has-hover');
        dioSvg.querySelectorAll('.is-hovered').forEach((n) => n.classList.remove('is-hovered'));
        dioTip.classList.remove('show');
        dioLeader.innerHTML = '';
      };

      dioSvg.querySelectorAll('[data-gt-dio-code]').forEach((el) => {
        const code = el.getAttribute('data-gt-dio-code');
        const j = getJurisdiction(code);
        if (!j) return;

        el.addEventListener('mouseenter', () => {
          clearDioHover();
          dioSvg.classList.add('has-hover');
          el.classList.add('is-hovered');

          const sw = morandiPaperSwatch(j, gtState.dioMetric);
          dioTip.innerHTML = `
            <div class="fhgt-dio-tooltip-head">
              <strong>${j.code === 'CN' ? '★ ' : ''}${esc(j.zh)}</strong>
              <span class="fhgt-dio-tooltip-badge" style="background:${sw.front}18;color:${sw.side};">${esc(sw.tier)}</span>
            </div>
            <table class="fhgt-dio-tooltip-table">
              <tr><td class="lbl">综合税负指数</td><td class="val">${j.burdenIndex} / 100</td></tr>
              <tr><td class="lbl">个税最高边际</td><td class="val">${fmtPct(j.pitTop)}</td></tr>
              <tr><td class="lbl">股票资本利得</td><td class="val">${fmtPct(j.cgtRate)}</td></tr>
              <tr><td class="lbl">股息红利税</td><td class="val">${fmtPct(j.dividendRate)}</td></tr>
              <tr><td class="lbl">企业所得税</td><td class="val">${fmtPct(j.citRate)}</td></tr>
              <tr><td class="lbl">遗产 / 离境税</td><td class="val">${fmtPct(j.estateTaxTop)} / ${j.exitTax ? '有' : '无'}</td></tr>
            </table>
            <div class="fhgt-dio-tooltip-note">${esc(j.regimeLabelZh)} · 点击查看完整档案</div>
          `;

          // Compute exact anchor position inside stage for smart left/right avoidance
          const stageRect = dioStage.getBoundingClientRect();
          const svgRect = dioSvg.getBoundingClientRect();
          const vw = Number(el.getAttribute('data-vw')) || 1080;
          const vh = Number(el.getAttribute('data-vh')) || 500;
          const ax = (svgRect.left - stageRect.left) + (Number(el.getAttribute('data-cx')) / vw) * svgRect.width;
          const liftPx = j.code === 'CN' ? 18 : 12;
          const ay = (svgRect.top - stageRect.top) + ((Number(el.getAttribute('data-cy')) - liftPx) / vh) * svgRect.height;

          const tipW = 248;
          const tipH = 192;
          const openRight = ax < stageRect.width * 0.52;
          let tx = openRight ? Math.min(stageRect.width - tipW - 8, ax + 54) : Math.max(8, ax - tipW - 54);
          let ty = Math.max(8, Math.min(stageRect.height - tipH - 8, Math.min(ay - 120, 48)));

          // Anchor point on card edge + elbow dashed leader line
          const ex = openRight ? tx : tx + tipW;
          const ey = ty + 46;
          const midX = openRight ? ax + 22 : ax - 22;
          const midY = Math.min(ay - 18, ey);

          dioTip.style.left = `${Math.round(tx)}px`;
          dioTip.style.top = `${Math.round(ty)}px`;
          dioTip.classList.add('show');

          dioLeader.setAttribute('viewBox', `0 0 ${Math.max(1, stageRect.width)} ${Math.max(1, stageRect.height)}`);
          dioLeader.innerHTML = `
            <polyline points="${ax.toFixed(1)},${ay.toFixed(1)} ${midX.toFixed(1)},${midY.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}"
              fill="none" stroke="${j.code === 'CN' ? '#D4AF37' : '#475569'}" stroke-width="1" stroke-dasharray="3.5 3"></polyline>
            <circle cx="${ax.toFixed(1)}" cy="${ay.toFixed(1)}" r="3.2" fill="#FFFFFF" stroke="${j.code === 'CN' ? '#D4AF37' : sw.front}" stroke-width="1.6"></circle>
          `;
        });

        el.addEventListener('mouseleave', clearDioHover);
        el.addEventListener('click', () => {
          clearDioHover();
          gtState.detailCode = code;
          render();
        });
      });
    }

    // Compare, Calc, Radar, Quiz, Modal
    root.querySelectorAll('[data-gt-preset]').forEach((btn) => btn.addEventListener('click', () => { const p = COMPARE_PRESETS.find((x) => x.id === btn.getAttribute('data-gt-preset')); if (p) { gtState.compareCodes = p.codes.slice(); render(); } }));
    root.querySelectorAll('[data-gt-cmp-slot]').forEach((sel) => sel.addEventListener('change', () => { gtState.compareCodes[Number(sel.getAttribute('data-gt-cmp-slot'))] = sel.value; render(); }));
    root.querySelectorAll('[data-gt-tpl]').forEach((btn) => btn.addEventListener('click', () => { const tpl = gtState.data.templates.find((t) => t.id === btn.getAttribute('data-gt-tpl')); if (tpl) { gtState.calcTemplate = tpl.id; gtState.calcInputs = { salary: tpl.salary, dividend: tpl.dividend, cgt: tpl.cgt, rental: tpl.rental }; render(); } }));
    root.querySelectorAll('[data-gt-cur]').forEach((btn) => btn.addEventListener('click', () => { gtState.calcCurrency = btn.getAttribute('data-gt-cur'); render(); }));
    const fx = gtState.data.meta.defaultUsdCny || 7.2;
    const toUsd = (raw) => (gtState.calcCurrency === 'CNY' ? Number(raw) / fx : Number(raw)) || 0;
    root.querySelectorAll('[data-gt-inp]').forEach((inp) => inp.addEventListener('change', () => { gtState.calcInputs[inp.getAttribute('data-gt-inp')] = Math.max(0, toUsd(inp.value)); gtState.calcTemplate = 'custom'; render(); }));
    root.querySelectorAll('[data-gt-rng]').forEach((rng) => rng.addEventListener('change', () => { gtState.calcInputs[rng.getAttribute('data-gt-rng')] = Math.max(0, toUsd(rng.value)); gtState.calcTemplate = 'custom'; render(); }));
    const calcBase = root.querySelector('#fhgt-calc-base');
    if (calcBase) calcBase.addEventListener('change', () => { gtState.calcBase = calcBase.value; render(); });
    root.querySelectorAll('[data-gt-tgt-slot]').forEach((sel) => sel.addEventListener('change', () => { gtState.calcTargets[Number(sel.getAttribute('data-gt-tgt-slot'))] = sel.value; render(); }));
    root.querySelectorAll('[data-gt-topic]').forEach((head) => head.addEventListener('click', () => { const id = head.getAttribute('data-gt-topic'); gtState.openTopics[id] = !gtState.openTopics[id]; render(); }));
    root.querySelectorAll('[data-gt-tl]').forEach((btn) => btn.addEventListener('click', () => { gtState.tlFilter = btn.getAttribute('data-gt-tl'); render(); }));
    root.querySelectorAll('[data-gt-tier]').forEach((btn) => btn.addEventListener('click', () => { gtState.lifestyleTier = btn.getAttribute('data-gt-tier'); render(); }));
    root.querySelectorAll('[data-gt-open-poster]').forEach((btn) => btn.addEventListener('click', () => openPoster(btn.getAttribute('data-gt-open-poster'))));
    root.querySelectorAll('[data-gt-open-anim]').forEach((btn) => btn.addEventListener('click', openAnimPoster));
    root.querySelectorAll('[data-gt-q]').forEach((btn) => btn.addEventListener('click', () => { gtState.quizAnswers[btn.getAttribute('data-gt-q')] = btn.getAttribute('data-gt-v'); render(); }));

    const closeBtn = root.querySelector('#fhgt-modal-close');
    const backdrop = root.querySelector('#fhgt-modal-backdrop');
    if (closeBtn) closeBtn.addEventListener('click', () => { gtState.detailCode = null; render(); });
    if (backdrop) backdrop.addEventListener('click', (e) => { if (e.target === backdrop) { gtState.detailCode = null; render(); } });
    root.querySelectorAll('[data-gt-add-cmp]').forEach((btn) => btn.addEventListener('click', () => { const c = btn.getAttribute('data-gt-add-cmp'); if (!gtState.compareCodes.includes(c)) gtState.compareCodes = [...gtState.compareCodes.slice(0, 3), c]; gtState.detailCode = null; gtState.tab = 'compare'; render(); }));
    root.querySelectorAll('[data-gt-send-calc]').forEach((btn) => btn.addEventListener('click', () => { const c = btn.getAttribute('data-gt-send-calc'); if (c !== gtState.calcBase && !gtState.calcTargets.includes(c)) gtState.calcTargets = [c, ...gtState.calcTargets.slice(0, 2)]; gtState.detailCode = null; gtState.tab = 'calc'; render(); }));
  }

  function render() {
    const root = document.getElementById('global-tax-module-root');
    if (!root) return;
    const zh = isZh();
    if (gtState.loading && !gtState.data) { root.innerHTML = `<div class="fhgt-root"><div class="fhgt-loading">${zh ? '正在加载全球 37 国税制档案…' : 'Loading…'}</div></div>`; return; }
    if (gtState.loadError) { root.innerHTML = `<div class="fhgt-root"><div class="fhgt-alert-box">${esc(gtState.loadError)}</div></div>`; return; }
    if (!gtState.data) { root.innerHTML = `<div class="fhgt-root"><div class="fhgt-loading">${zh ? '初始化中…' : 'Initializing…'}</div></div>`; return; }

    const tabs = [
      { id: 'map',     zh: '🌍 地图与折叠档案', en: '🌍 Map & List' },
      { id: 'trends',  zh: '🧊 3D纸雕与十年趋势', en: '🧊 3D & 10Y' },
      { id: 'compare', zh: '⚖️ 多国对比',       en: '⚖️ Compare' },
      { id: 'calc',    zh: '🧮 税负与净结余',   en: '🧮 Calculator' },
      { id: 'radar',   zh: '🚨 新规雷达',       en: '🚨 Risk Radar' },
      { id: 'quiz',    zh: '🧭 规划体检',       en: '🧭 Self-Check' }
    ];

    let bodyHtml = '';
    if (gtState.tab === 'map') bodyHtml = renderMapTab();
    else if (gtState.tab === 'trends') bodyHtml = renderTrendsTab();
    else if (gtState.tab === 'compare') bodyHtml = renderCompareTab();
    else if (gtState.tab === 'calc') bodyHtml = renderCalcTab();
    else if (gtState.tab === 'radar') bodyHtml = renderRadarTab();
    else if (gtState.tab === 'quiz') bodyHtml = renderQuizTab();

    root.innerHTML = `
      <div class="fhgt-root">
        <div class="fhgt-topbar">
          <div class="fhgt-tabs">${tabs.map((t) => `<button type="button" class="fhgt-tab ${gtState.tab === t.id ? 'active' : ''}" data-gt-tab="${t.id}">${esc(zh ? t.zh : t.en)}</button>`).join('')}</div>
          <div class="fhgt-actions">
            <span class="fhgt-meta-pill">${esc(gtState.data.meta.taxYear)} · ${gtState.data.jurisdictions.length} ${zh ? '辖区' : 'Juris.'}</span>
            <button type="button" class="fhgt-btn sm" data-gt-open-anim="global_tax_anim">🎬 ${zh ? '动态视频/GIF' : 'Anim'}</button>
            <button type="button" class="fhgt-btn sm primary" data-gt-open-poster="tax_index_atlas">🖼 ${zh ? '社媒图文海报' : 'Social Poster'}</button>
          </div>
        </div>
        ${bodyHtml}
        <div class="fhgt-disclaimer"><b>${zh ? '合规与免责声明：' : 'Disclaimer: '}</b>${esc(zh ? gtState.data.meta.disclaimerZh : gtState.data.meta.disclaimerEn)}<div style="margin-top:4px;opacity:0.85;">${zh ? '来源口径：' : 'Sources: '}${esc((gtState.data.meta.sources || []).join(' · '))}</div></div>
        ${renderDetailModal()}
      </div>
    `;
    bindEvents(root);
  }

  async function init() {
    if (gtState.initialized) { render(); return; }
    gtState.initialized = true;
    gtState.loading = true;
    render();
    try {
      const [taxRes, mapRes, cityRes] = await Promise.all([
        fetch('/data/global-tax.json'),
        fetch('/data/world-map.json'),
        fetch('/data/global-cities.json').catch(() => null)
      ]);
      if (!taxRes.ok) throw new Error('HTTP ' + taxRes.status + ' loading global-tax.json');
      gtState.data = await taxRes.json();
      if (mapRes.ok) gtState.worldMap = await mapRes.json();
      if (cityRes && cityRes.ok) gtState.globalCities = await cityRes.json();
      gtState.loadError = null;
      ensureQrImage();
    } catch (err) {
      gtState.loadError = err?.message || String(err);
    } finally {
      gtState.loading = false;
      render();
    }
  }

  window.FinHubGlobalTax = {
    init,
    render,
    setTab: (tab) => { stopTrendTimer(); gtState.tab = tab; render(); },
    openCountry: (code) => { gtState.detailCode = code; render(); },
    openPoster,
    openAnimPoster,
    renderPosterControls,
    renderAnimPosterControls,
    updatePosterField,
    updateAnimField,
    getPosterFilenameSlug,
    getAnimFilenameSlug,
    drawPosterCanvas,
    drawAnimPosterFrame,
    computeTaxScenario,
    computeNetSavings,
    resolveCityForJurisdiction,
    getInterpolatedTrendRows,
    getState: () => gtState
  };
})();
