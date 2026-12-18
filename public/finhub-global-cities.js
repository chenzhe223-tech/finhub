/* ==========================================================================
   FinHub Global 50 Cities Economy, China Health Index, Twin-City Benchmark,
   Single-City Poster Studio & Custom Macro/Micro Report Export Engine
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_REPORT_KEY = 'finhub_gc_report_cfg_v1';

  // 8 Chapters x 3 Granular Sub-items = 24 Customizable Report Blocks
  const REPORT_SCHEMA = [
    {
      id: 'ch1', title: '一、执行摘要与全球格局总览', items: [
        { id: 'c1_kpi', label: '50 城宏微观核心 KPI 仪表板（2016–2026E）' },
        { id: 'c1_spread', label: '发达 29 城 vs 新兴 21 城十年增速与年龄剪刀差' },
        { id: 'c1_quadrant', label: '人均 GDP × 10 年 CAGR 四象限格局定位' }
      ]
    },
    {
      id: 'ch2', title: '二、全球 50 城十年核心榜单与区域演化', items: [
        { id: 'c2_top_gdp', label: '2026E 全球重点城市 GDP 与位次变动榜' },
        { id: 'c2_top_cagr', label: '2016–2026E 十年复合增速领跑榜（含胡志明/河内/雅加达）' },
        { id: 'c2_micro_cost', label: '全球城市微观体感对比（中位薪资/房价收入比/生活成本）' }
      ]
    },
    {
      id: 'ch3', title: '三、焦点国际城市深度经济档案', items: [
        { id: 'c3_series', label: '焦点城 2016–2026E GDP 与实际增速 11 年序列图' },
        { id: 'c3_industry', label: '2016 vs 2026E 三产结构变迁与核心支柱产业' },
        { id: 'c3_swot', label: '核心优势、结构性短板与 2026–2030 理性研判' }
      ]
    },
    {
      id: 'ch4', title: '四、世界城市 2026–2030 发展趋势与预测', items: [
        { id: 'c4_five_trends', label: '全球城市演化五大核心趋势（供应链/AI/人口/财富/居住）' },
        { id: 'c4_momentum', label: '四因子量化动能模型排名与 2026–2030 情景增速区间' },
        { id: 'c4_sea_focus', label: '亚洲高增长带专题（胡志明/河内/雅加达/槟城/班加罗尔）' }
      ]
    },
    {
      id: 'ch5', title: '五、中国 36 城发展健康度量化测评', items: [
        { id: 'c5_model', label: '六维度健康度测评方法论与权重公式（公开透明）' },
        { id: 'c5_ranking', label: '中国 36 城健康度总榜（得分/评级/短板预警）' },
        { id: 'c5_focus_health', label: '焦点中国城市六维体检雷达拆解' }
      ]
    },
    {
      id: 'ch6', title: '六、中外双城对标与产业结构对照', items: [
        { id: 'c6_metrics', label: '中外双城宏观体量、人均产值与居住负担关键差值表' },
        { id: 'c6_industry_gap', label: '产业结构现状对照与错位竞争深度诊断' },
        { id: 'c6_opps', label: '基于对标差距推导的可落地产业与商业机会' }
      ]
    },
    {
      id: 'ch7', title: '七、普通人的宏观与微观理性行动指南', items: [
        { id: 'c7_twin_tips', label: '针对所选中外双城的普通人专属行动建议' },
        { id: 'c7_four_pillars', label: '跨周期四维框架（职业技能/择城资产/出海小微/避坑）' },
        { id: 'c7_checklist', label: '个人与家庭年度宏观财务健康自检清单' }
      ]
    },
    {
      id: 'ch8', title: '八、数据口径、方法论与免责声明', items: [
        { id: 'c8_sources', label: '2016 基准年起算口径与权威数据源说明' },
        { id: 'c8_formulas', label: '健康度与四因子动能模型计算参数附录' },
        { id: 'c8_disclaimer', label: '客观中立研判原则与投资风险提示' }
      ]
    }
  ];

  const ALL_ITEM_IDS = REPORT_SCHEMA.flatMap((ch) => ch.items.map((it) => it.id));
  const MINIMAL_ITEM_IDS = [
    'c1_kpi', 'c1_spread', 'c2_top_cagr', 'c3_swot',
    'c5_focus_health', 'c6_metrics', 'c6_opps', 'c7_twin_tips'
  ];

  const POSTER_TOPICS = {
    city_dossier:   { zh: '单城经济档案 (50城任选)', en: 'Single City Dossier' },
    twin_benchmark: { zh: '中外双城对标与机会',      en: 'China vs Global Twin-City' },
    china_health:   { zh: '中国城市发展健康度榜',    en: 'China City Health Index' }
  };

  const state = {
    loaded: false,
    loading: false,
    globalData: null,
    chinaMacro: null,
    reChina: null,
    chinaHealth: [],

    activeTab: 'overview', // overview | dossier | trends | benchmark | guide
    region: 'all',
    economyType: 'all',    // all | developed | emerging
    worldTier: 'all',      // all | tier1 | tier2
    sortBy: 'gdp26',       // gdp26 | cagr | pc26 | popChg | pti | momentum
    query: '',

    selectedGlobalId: 'ho_chi_minh',
    selectedCnId: 'shenzhen',
    trendView: 'top',      // top | watch

    poster: {
      topic: 'city_dossier', // city_dossier | twin_benchmark | china_health
      format: 'long_2x',     // long_2x | wechat_34 | slide_169
      globalCityId: 'ho_chi_minh',
      cnCityId: 'shenzhen'
    },

    report: loadReportConfig()
  };

  function loadReportConfig() {
    const def = {
      template: 'full', // full | minimal | custom
      regionScope: 'all',
      globalCityId: 'ho_chi_minh',
      cnCityId: 'shenzhen',
      selectedItems: [...ALL_ITEM_IDS]
    };
    try {
      const raw = localStorage.getItem(STORAGE_REPORT_KEY);
      if (!raw) return def;
      const parsed = JSON.parse(raw);
      return {
        ...def,
        ...parsed,
        selectedItems: Array.isArray(parsed.selectedItems) && parsed.selectedItems.length
          ? parsed.selectedItems.filter((id) => ALL_ITEM_IDS.includes(id))
          : [...ALL_ITEM_IDS]
      };
    } catch (_) {
      return def;
    }
  }

  function saveReportConfig() {
    try {
      localStorage.setItem(STORAGE_REPORT_KEY, JSON.stringify(state.report));
    } catch (_) {}
  }

  function isZh() {
    return !(window.state && window.state.lang === 'en');
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function r1(n) { return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0; }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  function fmtUsdBn(n) {
    if (!Number.isFinite(n)) return '—';
    return n >= 1000 ? `$${(n / 1000).toFixed(2)}T` : `$${n.toFixed(1)}B`;
  }

  function fmtUsdInt(n) {
    if (!Number.isFinite(n)) return '—';
    return '$' + Math.round(n).toLocaleString('en-US');
  }

  // Client-side mirror of global-cities-api.js transparent 6-dimension China City Health model
  function computeChinaCityHealth(cnCity, reCity) {
    if (!cnCity) return null;
    const gdpUsd = Array.isArray(cnCity.gdpUsd) ? cnCity.gdpUsd : [];
    const gdpCny = Array.isArray(cnCity.gdpCny) ? cnCity.gdpCny : [];
    const growth = Array.isArray(cnCity.growth) ? cnCity.growth : [];
    const popWan = Array.isArray(cnCity.popWan) ? cnCity.popWan : [];
    const pcUsd = Array.isArray(cnCity.pcUsd) ? cnCity.pcUsd : [];

    const n = Math.max(1, gdpUsd.length - 1);
    const cagrUsd = gdpUsd.length >= 2 && gdpUsd[0] > 0
      ? (Math.pow(gdpUsd[gdpUsd.length - 1] / gdpUsd[0], 1 / n) - 1) * 100 : 5.0;
    const cagrCny = gdpCny.length >= 2 && gdpCny[0] > 0
      ? (Math.pow(gdpCny[gdpCny.length - 1] / gdpCny[0], 1 / n) - 1) * 100 : 6.0;
    const recentGrowth = growth.length >= 3
      ? (growth[growth.length - 1] + growth[growth.length - 2] + growth[growth.length - 3]) / 3
      : (growth[growth.length - 1] || 5.0);

    const growthScore = clamp((clamp(cagrCny, 1, 10) / 9.2) * 52 + (clamp(recentGrowth, 1, 8) / 7.2) * 48, 25, 98);
    const tert = cnCity.industry?.tertiary ?? 60;
    const sec = cnCity.industry?.secondary ?? 35;
    const listedTotal = cnCity.listed?.total ?? 40;
    const privatePct = cnCity.ownership?.privatePct ?? 50;
    const tertBal = tert >= 52 && tert <= 84 ? 90 : (tert > 84 ? 82 : clamp(tert * 1.4, 45, 85));
    const mfgBonus = sec >= 22 && sec <= 45 ? 10 : 4;
    const listedScore = clamp(Math.log10(Math.max(10, listedTotal)) * 34, 30, 98);
    const privScore = clamp(privatePct * 1.35, 30, 96);
    const industryScore = clamp(tertBal * 0.35 + mfgBonus + listedScore * 0.35 + privScore * 0.25, 30, 98);

    const popStart = popWan[0] || 500;
    const popEnd = popWan[popWan.length - 1] || popStart;
    const popPct10y = ((popEnd - popStart) / Math.max(1, popStart)) * 100;
    const popAbs = Number.isFinite(cnCity.popChg10y) ? cnCity.popChg10y : (popEnd - popStart);
    const urbanPct = cnCity.urbanPct ?? 75;
    const popScore = clamp(50 + clamp(popPct10y, -12, 40) * 1.15 + clamp(popAbs / 50, -8, 16) + (urbanPct >= 75 ? 6 : 0), 22, 98);

    const latestPcUsd = pcUsd[pcUsd.length - 1] || 18000;
    const incomePart = clamp((latestPcUsd / 34000) * 88 + 10, 28, 98);
    let estPti = 11.5;
    if (reCity && Number.isFinite(reCity.priceToIncome)) {
      estPti = reCity.priceToIncome;
    } else if (reCity && Array.isArray(reCity.resalePrice) && reCity.resalePrice.length) {
      const sqm = reCity.resalePrice[reCity.resalePrice.length - 1];
      const pcCny = (cnCity.pcCny?.[cnCity.pcCny.length - 1] || 12) * 10000;
      estPti = clamp((sqm * 90) / Math.max(100000, pcCny * 0.65), 6.5, 30);
    } else if (/一线|特区|香港|澳门/.test(cnCity.tier || '')) {
      estPti = 21.5;
    } else if (/新一线|省会/.test(cnCity.tier || '')) {
      estPti = 11.8;
    } else {
      estPti = 9.2;
    }
    const affordPart = clamp(104 - (estPti - 6) * 3.1, 30, 96);
    const incomeLivingScore = clamp(incomePart * 0.56 + affordPart * 0.44, 30, 96);

    const foreignPct = cnCity.ownership?.foreignPct ?? 10;
    const netExp = cnCity.composition?.netExport ?? 3;
    const beltBonus = /长三角|粤港澳|京津冀|成渝/.test(cnCity.geo?.beltZh || '') ? 16 : 8;
    const opennessScore = clamp(42 + clamp(foreignPct * 1.8, 4, 34) + clamp(netExp * 1.2, -6, 16) + beltBonus, 30, 98);

    const cons = cnCity.composition?.consumption ?? 50;
    const entitiesPerWan = ((cnCity.enterprises?.totalEntitiesWan || 100) / Math.max(100, popEnd)) * 100;
    let stdDev = 1.8;
    if (growth.length >= 4) {
      const mean = growth.reduce((a, b) => a + b, 0) / growth.length;
      const v = growth.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / growth.length;
      stdDev = Math.sqrt(v);
    }
    const resilienceScore = clamp(40 + clamp(cons * 0.55, 15, 42) + clamp(entitiesPerWan * 0.5, 5, 22) - clamp((stdDev - 1.5) * 4, 0, 15), 32, 96);

    const totalScore = r1(
      growthScore * 0.20 + industryScore * 0.20 + popScore * 0.18 +
      incomeLivingScore * 0.16 + opennessScore * 0.14 + resilienceScore * 0.12
    );

    let grade = 'B';
    let statusZh = '转型承压 · 需破局';
    if (totalScore >= 82) { grade = 'A+'; statusZh = '卓越均衡 · 全球标杆级'; }
    else if (totalScore >= 76) { grade = 'A'; statusZh = '健康领跑 · 强磁吸极'; }
    else if (totalScore >= 70) { grade = 'B+'; statusZh = '稳健向好 · 具比较优势'; }
    else if (totalScore >= 64) { grade = 'B'; statusZh = '结构分化 · 存量优化期'; }
    else { grade = 'C+'; statusZh = '动能偏弱 · 警惕外流'; }

    const dims = [
      { key: 'growth', label: '增长动能', score: r1(growthScore) },
      { key: 'industry', label: '产业含金量', score: r1(industryScore) },
      { key: 'population', label: '人口吸引力', score: r1(popScore) },
      { key: 'incomeLiving', label: '收入与居住体感', score: r1(incomeLivingScore) },
      { key: 'openness', label: '开放与协同', score: r1(opennessScore) },
      { key: 'resilience', label: '抗周期安全垫', score: r1(resilienceScore) }
    ];
    const sortedDims = [...dims].sort((a, b) => b.score - a.score);

    return {
      id: cnCity.id, zh: cnCity.zh, en: cnCity.en, tier: cnCity.tier,
      beltZh: cnCity.geo?.beltZh || '',
      totalScore, grade, statusZh,
      estPriceToIncome: r1(estPti),
      gdpUsdLatest: gdpUsd[gdpUsd.length - 1] || 0,
      pcUsdLatest: latestPcUsd,
      cagrUsd10y: r1(cagrUsd),
      cagrCny10y: r1(cagrCny),
      popEndWan: popEnd,
      popChg10yPct: r1(popPct10y),
      dimensions: {
        growth: r1(growthScore), industry: r1(industryScore), population: r1(popScore),
        incomeLiving: r1(incomeLivingScore), openness: r1(opennessScore), resilience: r1(resilienceScore)
      },
      topStrengths: sortedDims.slice(0, 2).map((d) => `${d.label} (${d.score})`),
      watchPoints: sortedDims.slice(-2).reverse().map((d) => `${d.label} (${d.score})`)
    };
  }

  function buildTwinComparison(cnCityId, globalCityId) {
    const cnCity = (state.chinaMacro?.cities || []).find((c) => c.id === cnCityId) || state.chinaMacro?.cities?.[0];
    const glCity = (state.globalData?.cities || []).find((c) => c.id === globalCityId) || state.globalData?.cities?.[0];
    if (!cnCity || !glCity) return null;
    const cnHealth = state.chinaHealth.find((h) => h.id === cnCity.id);
    const preset = (state.globalData?.twinBenchmarks || []).find((b) => b.cnId === cnCity.id && b.globalId === glCity.id) || null;

    const cnGdp = cnCity.gdpUsd?.[cnCity.gdpUsd.length - 1] || 0;
    const glGdp = glCity.gdpUsd?.[glCity.gdpUsd.length - 1] || 0;
    const cnPc = cnCity.pcUsd?.[cnCity.pcUsd.length - 1] || 0;
    const glPc = glCity.pcUsd?.[glCity.pcUsd.length - 1] || 0;
    const cnSec = cnCity.industry?.secondary ?? 35;
    const cnTert = cnCity.industry?.tertiary ?? 60;
    const glSec = glCity.industry2026?.secondary ?? 20;
    const glTert = glCity.industry2026?.tertiary ?? 75;
    const pcRatio = glPc > 0 ? r1((cnPc / glPc) * 100) : 0;

    return {
      title: preset?.title || `${cnCity.zh} ↔ ${glCity.zh}｜中外双城宏微观对照`,
      isPreset: Boolean(preset),
      cn: {
        id: cnCity.id, zh: cnCity.zh, tier: cnCity.tier, gdpUsd: cnGdp, pcUsd: cnPc,
        cagr10y: cnHealth?.cagrUsd10y ?? 0, popWan: cnHealth?.popEndWan ?? 0,
        popChg10yPct: cnHealth?.popChg10yPct ?? 0, sec: cnSec, tert: cnTert,
        pti: cnHealth?.estPriceToIncome ?? 12, healthScore: cnHealth?.totalScore ?? 70,
        healthGrade: cnHealth?.grade ?? 'B+', pillars: cnCity.geo?.pillars || []
      },
      gl: {
        id: glCity.id, zh: glCity.zh, countryZh: glCity.countryZh, economyType: glCity.economyType,
        gawc: glCity.gawc, gdpUsd: glGdp, pcUsd: glPc, cagr10y: glCity.gdpCagr10y,
        popWan: glCity.popWan?.[glCity.popWan.length - 1] || 0, popChg10yPct: glCity.popChg10yPct,
        sec: glSec, tert: glTert, pti: glCity.micro?.priceToIncome ?? 12,
        wage: glCity.micro?.medianWageUsd ?? 0, rdPct: glCity.competitiveness?.rdPct ?? 0,
        medianAge: glCity.demographics?.medianAge ?? 36, momentum: glCity.forecast?.momentumScore ?? 70,
        pillars: glCity.pillars || []
      },
      pcRatio,
      industryCompare: preset?.industryCompare || (
        `${cnCity.zh}二产 ${cnSec}% / 三产 ${cnTert}%，主导赛道「${(cnCity.geo?.pillars || []).slice(0, 3).join('、')}」；` +
        `对标${glCity.zh}（${glCity.countryZh}，${glCity.economyType === 'developed' ? '发达' : '新兴'}）二产 ${glSec}% / 三产 ${glTert}%，支柱为「${(glCity.pillars || []).slice(0, 3).join('、')}」。` +
        (glPc > cnPc
          ? `${cnCity.zh}人均 GDP 约为${glCity.zh}的 ${pcRatio}%，制造效率与基建突出，高端服务与研发溢价存在可观跃迁空间。`
          : `${cnCity.zh}人均产值与工业配套已领先${glCity.zh}，具备向其所在区域反向输出装备、品牌与数字化运营的先发优势。`)
      ),
      opportunities: preset?.opportunities || [
        glCity.economyType === 'developed'
          ? `对标${glCity.zh}「${glCity.pillars?.[0] || '高端服务'}」，推动${cnCity.zh}向工业软件、研发设计与高毛利专业服务延伸`
          : `依托${cnCity.zh}制造与数字底座，面向${glCity.zh}区域输出性价比设备、消费品牌与跨境运营服务`,
        `结合${cnCity.zh}「${cnCity.geo?.pillars?.[0] || '优势产业'}」与 AI 工作流提效，提高全球化交付毛利率`,
        `借鉴${glCity.zh}营商与居住成本平衡机制，深耕本地细分消费、银发健康或青年新服务`
      ],
      ordinaryPerson: preset?.ordinaryPerson || {
        career: glCity.economyType === 'developed'
          ? `对标${glCity.zh}中位年薪 ${fmtUsdInt(glCity.micro?.medianWageUsd)}，主动向高研发密度、跨国可交易技能（AI 工具链、精密工程、合规服务）迁移。`
          : `对标${glCity.zh}年轻人口（中位年龄 ${glCity.demographics?.medianAge} 岁）与 ${glCity.gdpCagr10y}% 十年增速，跨境供应链、外语商拓与海外电商具明确增量。`,
        asset: `参照两地房价收入比（${cnCity.zh} ${cnHealth?.estPriceToIncome || 12}× vs ${glCity.zh} ${glCity.micro?.priceToIncome}×），严控高杠杆单一地产风险，重视流动性与分散配置。`,
        sideBusiness: `围绕${cnCity.zh}产业带与${glCity.zh}市场差，切入轻资产外贸选品、AI 多语种内容运营或垂直专业咨询。`,
        avoid: `理性穿透高增速或高福利叙事，先做小额验证，远离非正规跨境资金盘与高杠杆远郊置业。`
      }
    };
  }

  async function ensureLoaded() {
    if (state.loaded) return true;
    if (state.loading) return false;
    state.loading = true;
    try {
      const [gRes, cRes, rRes] = await Promise.all([
        fetch('/data/global-cities.json').then((r) => r.json()),
        window.CHINA_MACRO ? Promise.resolve(window.CHINA_MACRO) : fetch('/data/china-macro.json').then((r) => r.json()),
        fetch('/data/realestate-china.json').then((r) => r.ok ? r.json() : null).catch(() => null)
      ]);
      state.globalData = gRes;
      state.chinaMacro = cRes;
      state.reChina = rRes;
      const reMap = new Map((rRes?.cities || []).map((x) => [x.id, x]));
      state.chinaHealth = (cRes?.cities || [])
        .map((c) => computeChinaCityHealth(c, reMap.get(c.id) || null))
        .filter(Boolean)
        .sort((a, b) => b.totalScore - a.totalScore);
      state.chinaHealth.forEach((h, i) => { h.rank = i + 1; });
      state.loaded = true;
      return true;
    } catch (e) {
      console.error('[FinHubGlobalCities] load failed:', e);
      return false;
    } finally {
      state.loading = false;
    }
  }

  function getFilteredCities() {
    const list = (state.globalData?.cities || []).filter((c) => {
      if (state.region !== 'all' && c.region !== state.region) return false;
      if (state.economyType !== 'all' && c.economyType !== state.economyType) return false;
      if (state.worldTier !== 'all' && c.worldTier !== state.worldTier) return false;
      if (state.query.trim()) {
        const q = state.query.trim().toLowerCase();
        const hay = `${c.zh} ${c.en} ${c.countryZh} ${c.countryEn} ${c.pillars.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sortFns = {
      gdp26:    (a, b) => b.gdpUsd[10] - a.gdpUsd[10],
      cagr:     (a, b) => b.gdpCagr10y - a.gdpCagr10y,
      pc26:     (a, b) => b.pcUsd[10] - a.pcUsd[10],
      popChg:   (a, b) => b.popChg10yPct - a.popChg10yPct,
      pti:      (a, b) => a.micro.priceToIncome - b.micro.priceToIncome,
      momentum: (a, b) => b.forecast.momentumScore - a.forecast.momentumScore
    };
    return list.sort(sortFns[state.sortBy] || sortFns.gdp26);
  }

  // ==================== SVG CHART BUILDERS ====================
  function buildQuadrantSvg(cities) {
    const W = 760, H = 290, pL = 56, pR = 24, pT = 26, pB = 38;
    const plotW = W - pL - pR, plotH = H - pT - pB;
    // X: log scale per-capita GDP ($4k .. $200k), threshold $35k
    // Y: 10Y CAGR (0% .. 9.5%), threshold 4.5%
    const minLog = Math.log10(4000), maxLog = Math.log10(200000);
    const xOf = (pc) => pL + ((Math.log10(clamp(pc, 4000, 200000)) - minLog) / (maxLog - minLog)) * plotW;
    const yOf = (cagr) => pT + plotH - (clamp(cagr, 0, 9.5) / 9.5) * plotH;
    const xSplit = xOf(35000);
    const ySplit = yOf(4.5);

    const xTicks = [5000, 10000, 20000, 35000, 60000, 100000, 180000];
    const yTicks = [0, 2, 4.5, 6, 8];

    const keyLabels = new Set([
      'new_york', 'tokyo', 'san_francisco', 'london', 'singapore', 'dubai',
      'ho_chi_minh', 'hanoi', 'jakarta', 'bengaluru', 'munich', 'austin',
      'warsaw', 'seoul', 'mexico_city', 'penang', 'sao_paulo', 'nairobi', state.selectedGlobalId
    ]);

    const dots = cities.map((c) => {
      const cx = xOf(c.pcUsd[10]);
      const cy = yOf(c.gdpCagr10y);
      const r = clamp(Math.sqrt(c.gdpUsd[10]) * 0.24 + 3.5, 4.2, 13);
      const isSel = c.id === state.selectedGlobalId;
      const fill = c.economyType === 'developed' ? '#2A5282' : '#A17A38';
      const label = keyLabels.has(c.id)
        ? `<text x="${(cx + r + 3).toFixed(1)}" y="${(cy + 3).toFixed(1)}" font-size="${isSel ? 11 : 9.5}" font-weight="${isSel ? 700 : 600}" fill="currentColor">${esc(c.zh)}</text>`
        : '';
      return `
        <g style="cursor:pointer" onclick="FinHubGlobalCities.openDossier('${c.id}')">
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" fill-opacity="${isSel ? 0.92 : 0.62}" stroke="${isSel ? '#B42318' : fill}" stroke-width="${isSel ? 2.2 : 1}">
            <title>${esc(c.zh)} (${esc(c.countryZh)})｜2026E GDP ${fmtUsdBn(c.gdpUsd[10])}｜人均 ${fmtUsdInt(c.pcUsd[10])}｜10Y CAGR ${c.gdpCagr10y}%</title>
          </circle>
          ${label}
        </g>`;
    }).join('');

    return `
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="全球50城人均GDP与10年增速四象限图">
        <rect x="${pL}" y="${pT}" width="${xSplit - pL}" height="${ySplit - pT}" fill="rgba(161,122,56,0.06)"/>
        <rect x="${xSplit}" y="${pT}" width="${pL + plotW - xSplit}" height="${ySplit - pT}" fill="rgba(22,101,52,0.06)"/>
        <rect x="${pL}" y="${ySplit}" width="${xSplit - pL}" height="${pT + plotH - ySplit}" fill="rgba(180,35,24,0.04)"/>
        <rect x="${xSplit}" y="${ySplit}" width="${pL + plotW - xSplit}" height="${pT + plotH - ySplit}" fill="rgba(42,82,130,0.04)"/>

        <line x1="${xSplit.toFixed(1)}" y1="${pT}" x2="${xSplit.toFixed(1)}" y2="${pT + plotH}" stroke="currentColor" stroke-opacity="0.32" stroke-dasharray="4 3"/>
        <line x1="${pL}" y1="${ySplit.toFixed(1)}" x2="${pL + plotW}" y2="${ySplit.toFixed(1)}" stroke="currentColor" stroke-opacity="0.32" stroke-dasharray="4 3"/>

        <text x="${pL + 8}" y="${pT + 14}" font-size="10" font-weight="700" fill="#8C6322">新兴高增引擎 (CAGR ≥ 4.5%)</text>
        <text x="${pL + plotW - 8}" y="${pT + 14}" text-anchor="end" font-size="10" font-weight="700" fill="#166534">高收入跃升极 (人均 ≥ $3.5万)</text>
        <text x="${pL + 8}" y="${pT + plotH - 8}" font-size="10" fill="#991B1B" opacity="0.85">转型瓶颈观察</text>
        <text x="${pL + plotW - 8}" y="${pT + plotH - 8}" text-anchor="end" font-size="10" fill="#2A5282" opacity="0.85">成熟稳健核心</text>

        ${yTicks.map((v) => {
          const yy = yOf(v);
          return `<line x1="${pL}" y1="${yy.toFixed(1)}" x2="${pL + plotW}" y2="${yy.toFixed(1)}" stroke="currentColor" stroke-opacity="0.08"/>
            <text x="${pL - 6}" y="${(yy + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="currentColor" opacity="0.65">${v}%</text>`;
        }).join('')}
        ${xTicks.map((v) => {
          const xx = xOf(v);
          return `<line x1="${xx.toFixed(1)}" y1="${pT}" x2="${xx.toFixed(1)}" y2="${pT + plotH}" stroke="currentColor" stroke-opacity="0.08"/>
            <text x="${xx.toFixed(1)}" y="${pT + plotH + 15}" text-anchor="middle" font-size="9.5" fill="currentColor" opacity="0.65">$${v >= 1000 ? (v / 1000) + 'k' : v}</text>`;
        }).join('')}

        <text x="${pL + plotW / 2}" y="${H - 6}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.7">2026E 人均 GDP（美元，对数坐标）· 气泡大小 = 城市 GDP 体量 · 点击气泡直达城市档案</text>
        <text x="13" y="${pT + plotH / 2}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.7" transform="rotate(-90 13 ${pT + plotH / 2})">2016–2026 十年 CAGR</text>

        ${dots}
      </svg>`;
  }

  function buildCitySeriesSvg(city) {
    const W = 680, H = 230, pL = 52, pR = 46, pT = 24, pB = 30;
    const plotW = W - pL - pR, plotH = H - pT - pB;
    const years = state.globalData.yearLabels;
    const maxGdp = Math.max(...city.gdpUsd) * 1.15;
    const minG = Math.min(-6, Math.min(...city.gdpGrowth) - 1);
    const maxG = Math.max(10, Math.max(...city.gdpGrowth) + 1.5);

    const stepX = plotW / years.length;
    const barW = Math.min(28, stepX * 0.56);
    const yGdp = (v) => pT + plotH - (v / maxGdp) * plotH;
    const yGr = (v) => pT + plotH - ((v - minG) / (maxG - minG)) * plotH;

    const bars = city.gdpUsd.map((v, i) => {
      const cx = pL + stepX * i + stepX / 2;
      const top = yGdp(v);
      const h = pT + plotH - top;
      const isLast = i === 10;
      return `
        <rect x="${(cx - barW / 2).toFixed(1)}" y="${top.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(1, h).toFixed(1)}" rx="2" fill="${isLast ? '#A17A38' : '#2A5282'}" fill-opacity="${isLast ? 0.85 : 0.36}"/>
        <text x="${cx.toFixed(1)}" y="${pT + plotH + 14}" text-anchor="middle" font-size="9.5" fill="currentColor" opacity="${isLast ? 1 : 0.7}" font-weight="${isLast ? 700 : 500}">${years[i]}</text>`;
    }).join('');

    const pts = city.gdpGrowth.map((g, i) => {
      const cx = pL + stepX * i + stepX / 2;
      return `${cx.toFixed(1)},${yGr(g).toFixed(1)}`;
    }).join(' ');

    const nodes = city.gdpGrowth.map((g, i) => {
      const cx = pL + stepX * i + stepX / 2;
      const cy = yGr(g);
      return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="3.2" fill="#A17A38" stroke="#fff" stroke-width="1"/>
        <text x="${cx.toFixed(1)}" y="${(cy - 6).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="600" fill="#8C6322">${g > 0 ? '+' : ''}${g}%</text>`;
    }).join('');

    const zeroY = yGr(0);
    return `
      <svg viewBox="0 0 ${W} ${H}">
        <line x1="${pL}" y1="${zeroY.toFixed(1)}" x2="${pL + plotW}" y2="${zeroY.toFixed(1)}" stroke="currentColor" stroke-opacity="0.22" stroke-dasharray="3 3"/>
        ${[0, 0.33, 0.66, 1].map((t) => {
          const v = maxGdp * t;
          const yy = yGdp(v);
          return `<line x1="${pL}" y1="${yy.toFixed(1)}" x2="${pL + plotW}" y2="${yy.toFixed(1)}" stroke="currentColor" stroke-opacity="0.07"/>
            <text x="${pL - 6}" y="${(yy + 3).toFixed(1)}" text-anchor="end" font-size="9" fill="currentColor" opacity="0.6">$${Math.round(v)}B</text>`;
        }).join('')}
        ${bars}
        <polyline fill="none" stroke="#A17A38" stroke-width="2.2" points="${pts}"/>
        ${nodes}
        <text x="${pL}" y="14" font-size="10" font-weight="700" fill="#2A5282">柱：名义 GDP (十亿美元, 2016–2026E)</text>
        <text x="${pL + plotW}" y="14" text-anchor="end" font-size="10" font-weight="700" fill="#8C6322">线：实际 GDP 增速 (%)</text>
      </svg>`;
  }

  // ==================== VIEW RENDERERS ====================
  function renderOverview() {
    const s = state.globalData.summary;
    const filtered = getFilteredCities();
    const regionOpts = (state.globalData.regions || []).map((r) =>
      `<option value="${r.id}" ${state.region === r.id ? 'selected' : ''}>${esc(r.zh)}</option>`
    ).join('');

    const rows = filtered.map((c) => {
      const deltaStr = c.rankDelta > 0
        ? `<span class="fhgc-tag up">↑${c.rankDelta}</span>`
        : (c.rankDelta < 0 ? `<span class="fhgc-tag warn">↓${Math.abs(c.rankDelta)}</span>` : `<span class="fhgc-tag">—</span>`);
      const isSel = c.id === state.selectedGlobalId;
      return `
        <tr class="${isSel ? 'is-active' : ''}">
          <td class="fhgc-num"><strong>#${c.rank2026}</strong> ${deltaStr}</td>
          <td>
            <a href="javascript:void(0)" onclick="FinHubGlobalCities.openDossier('${c.id}')" style="color:inherit;text-decoration:none;font-weight:700;">${esc(c.zh)}</a>
            <div style="font-size:10.5px;color:var(--ink-secondary);">${esc(c.countryZh)} · ${esc(c.gawc)}</div>
          </td>
          <td>
            <span class="fhgc-tag ${c.economyType === 'developed' ? 'dev' : 'em'}">${c.economyType === 'developed' ? '发达' : '新兴'}</span>
            <span class="fhgc-tag">${c.worldTier === 'tier1' ? '一线' : '二线'}</span>
          </td>
          <td class="fhgc-num"><strong>${fmtUsdBn(c.gdpUsd[10])}</strong><div style="font-size:10.5px;color:var(--ink-secondary);">16年 ${fmtUsdBn(c.gdpUsd[0])}</div></td>
          <td class="fhgc-num" style="font-weight:700;color:${c.gdpCagr10y >= 5 ? '#166534' : 'inherit'};">${c.gdpCagr10y}%</td>
          <td class="fhgc-num">${c.gdpGrowth[10]}%</td>
          <td class="fhgc-num">${fmtUsdInt(c.pcUsd[10])}</td>
          <td class="fhgc-num">${c.popWan[10]}万<div style="font-size:10.5px;color:${c.popChg10yPct >= 10 ? '#166534' : 'var(--ink-secondary)'};">${c.popChg10yPct >= 0 ? '+' : ''}${c.popChg10yPct}%</div></td>
          <td class="fhgc-num">${c.micro.priceToIncome}×</td>
          <td class="fhgc-num"><strong>${c.forecast.momentumScore}</strong></td>
          <td style="text-align:right;">
            <button class="fhgc-btn mini" onclick="FinHubGlobalCities.openDossier('${c.id}')">档案</button>
            <button class="fhgc-btn mini gold" onclick="FinHubGlobalCities.openCityPoster('${c.id}')">🖼 海报</button>
          </td>
        </tr>`;
    }).join('');

    return `
      <div class="fhgc-kpi-grid">
        <div class="fhgc-kpi">
          <div class="fhgc-kpi-label">50 城 2026E 经济总量</div>
          <div class="fhgc-kpi-val">${fmtUsdBn(s.totalGdp2026UsdBn)}</div>
          <div class="fhgc-kpi-sub">2016 基期 ${fmtUsdBn(s.totalGdp2016UsdBn)} · 10Y CAGR ${s.totalGdpCagr10y}%</div>
        </div>
        <div class="fhgc-kpi accent-gold">
          <div class="fhgc-kpi-label">新兴 vs 发达 10 年增速差</div>
          <div class="fhgc-kpi-val">+${s.cagrSpreadEmVsDev} pct</div>
          <div class="fhgc-kpi-sub">新兴 21 城均速 ${s.avgCagrEm}% vs 发达 29 城 ${s.avgCagrDev}%</div>
        </div>
        <div class="fhgc-kpi">
          <div class="fhgc-kpi-label">发达 vs 新兴中位年龄差</div>
          <div class="fhgc-kpi-val">${r1(s.avgAgeDev - s.avgAgeEm)} 岁</div>
          <div class="fhgc-kpi-sub">发达均值 ${s.avgAgeDev} 岁 · 新兴均值 ${s.avgAgeEm} 岁</div>
        </div>
        <div class="fhgc-kpi accent-gold">
          <div class="fhgc-kpi-label">亚洲高增样板领跑 (10Y CAGR)</div>
          <div class="fhgc-kpi-val">7.5%–8.9%</div>
          <div class="fhgc-kpi-sub">班加罗尔 · 河内 · 胡志明市 · 金奈 · 雅加达</div>
        </div>
      </div>

      <div class="fhgc-panel">
        <div class="fhgc-panel-head">
          <h3 class="fhgc-panel-title">全球 50 城十年格局四象限（2016 起点 → 2026E）</h3>
          <span class="fhgc-panel-sub">蓝点 = 发达经济体 (29) · 金点 = 发展中/新兴经济体 (21) · 点击任意气泡打开城市档案</span>
        </div>
        <div class="fhgc-svg-wrap">${buildQuadrantSvg(filtered)}</div>
      </div>

      <div class="fhgc-filters">
        <div class="fhgc-pill-group">
          <button class="fhgc-pill ${state.economyType === 'all' ? 'active' : ''}" onclick="FinHubGlobalCities.setFilter('economyType','all')">全部 (50)</button>
          <button class="fhgc-pill ${state.economyType === 'developed' ? 'active' : ''}" onclick="FinHubGlobalCities.setFilter('economyType','developed')">发达经济体 (29)</button>
          <button class="fhgc-pill ${state.economyType === 'emerging' ? 'active' : ''}" onclick="FinHubGlobalCities.setFilter('economyType','emerging')">发展中/新兴 (21)</button>
        </div>
        <div class="fhgc-pill-group">
          <button class="fhgc-pill ${state.worldTier === 'all' ? 'active' : ''}" onclick="FinHubGlobalCities.setFilter('worldTier','all')">一二线全览</button>
          <button class="fhgc-pill ${state.worldTier === 'tier1' ? 'active' : ''}" onclick="FinHubGlobalCities.setFilter('worldTier','tier1')">世界一线</button>
          <button class="fhgc-pill ${state.worldTier === 'tier2' ? 'active' : ''}" onclick="FinHubGlobalCities.setFilter('worldTier','tier2')">世界二线/高增极</button>
        </div>
        <select class="fhgc-select" onchange="FinHubGlobalCities.setFilter('region', this.value)">${regionOpts}</select>
        <select class="fhgc-select" onchange="FinHubGlobalCities.setFilter('sortBy', this.value)">
          <option value="gdp26" ${state.sortBy === 'gdp26' ? 'selected' : ''}>排序：2026E GDP</option>
          <option value="cagr" ${state.sortBy === 'cagr' ? 'selected' : ''}>排序：10年 CAGR</option>
          <option value="pc26" ${state.sortBy === 'pc26' ? 'selected' : ''}>排序：人均 GDP</option>
          <option value="popChg" ${state.sortBy === 'popChg' ? 'selected' : ''}>排序：10年人口增幅</option>
          <option value="pti" ${state.sortBy === 'pti' ? 'selected' : ''}>排序：居住友好(房价收入比低优先)</option>
          <option value="momentum" ${state.sortBy === 'momentum' ? 'selected' : ''}>排序：2026–2030 动能分</option>
        </select>
        <input class="fhgc-input" type="text" placeholder="搜索城市/国家/产业..." value="${esc(state.query)}" oninput="FinHubGlobalCities.setFilter('query', this.value)" />
        <span style="margin-left:auto;font-size:11.5px;color:var(--ink-secondary);">当前显示 <strong>${filtered.length}</strong> / 50 城</span>
      </div>

      <div class="fhgc-table-wrap">
        <table class="fhgc-table">
          <thead>
            <tr>
              <th class="fhgc-num">位次/变动</th>
              <th>城市 / 国家</th>
              <th>分类</th>
              <th class="fhgc-num">2026E GDP</th>
              <th class="fhgc-num">10Y CAGR</th>
              <th class="fhgc-num">26E增速</th>
              <th class="fhgc-num">人均GDP</th>
              <th class="fhgc-num">人口 / 10Y</th>
              <th class="fhgc-num">房价收入比</th>
              <th class="fhgc-num">动能分</th>
              <th style="text-align:right;">档案 / 海报</th>
            </tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="11" style="text-align:center;padding:24px;color:var(--ink-secondary);">无匹配城市，请调整筛选条件</td></tr>'}</tbody>
        </table>
      </div>`;
  }

  function renderDossier() {
    const cities = state.globalData.cities;
    const city = cities.find((c) => c.id === state.selectedGlobalId) || cities[0];
    const quickIds = ['ho_chi_minh', 'hanoi', 'jakarta', 'singapore', 'bengaluru', 'tokyo', 'new_york', 'san_francisco', 'london', 'munich', 'dubai', 'austin'];

    const selectOpts = cities.map((c) =>
      `<option value="${c.id}" ${c.id === city.id ? 'selected' : ''}>#${c.rank2026} ${esc(c.zh)} · ${esc(c.countryZh)} (${c.economyType === 'developed' ? '发达' : '新兴'})</option>`
    ).join('');

    const ind16 = city.industry2016;
    const ind26 = city.industry2026;
    const f = city.forecast;

    return `
      <div class="fhgc-filters" style="justify-content:space-between;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;">
          <strong style="font-size:12px;">切换城市档案：</strong>
          <select class="fhgc-select" style="min-width:210px;" onchange="FinHubGlobalCities.selectGlobalCity(this.value)">${selectOpts}</select>
          <div class="fhgc-pill-group">
            ${quickIds.map((id) => {
              const cc = cities.find((x) => x.id === id);
              return cc ? `<button class="fhgc-pill ${city.id === id ? 'active' : ''}" onclick="FinHubGlobalCities.selectGlobalCity('${id}')">${esc(cc.zh)}</button>` : '';
            }).join('')}
          </div>
        </div>
      </div>

      <div class="fhgc-dossier-hero">
        <div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
            <span class="fhgc-tag ${city.economyType === 'developed' ? 'dev' : 'em'}">${city.economyType === 'developed' ? '发达经济体' : '发展中 / 新兴高增'}</span>
            <span class="fhgc-tag">${city.worldTier === 'tier1' ? '世界一线' : '世界二线/枢纽'} · GaWC ${esc(city.gawc)}</span>
            <span class="fhgc-tag">2026 位次 #${city.rank2026} (${city.rankDelta >= 0 ? '↑' + city.rankDelta : '↓' + Math.abs(city.rankDelta)} vs 2016)</span>
            <span class="fhgc-tag up">2026–2030 预测 ${f.cagr2026_2030Low}%–${f.cagr2026_2030High}% /年</span>
          </div>
          <h3 class="fhgc-dossier-title">${esc(city.zh)} <span style="font-weight:400;font-size:15px;color:var(--ink-secondary);">${esc(city.en)} · ${esc(city.countryZh)}</span></h3>
          <p class="fhgc-dossier-kw">${esc(city.dossier.keyword)}</p>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button class="fhgc-btn primary" onclick="FinHubGlobalCities.openCityPoster('${city.id}')">🖼 导出该城独立海报</button>
          <button class="fhgc-btn gold" onclick="FinHubGlobalCities.jumpToBenchmarkWithGlobal('${city.id}')">⇄ 与中国城市对标</button>
          <button class="fhgc-btn" onclick="FinHubGlobalCities.openReportStudio('${city.id}')">📄 导出该城研报</button>
        </div>
      </div>

      <div class="fhgc-kpi-grid">
        <div class="fhgc-kpi">
          <div class="fhgc-kpi-label">2026E GDP / 10年增幅</div>
          <div class="fhgc-kpi-val">${fmtUsdBn(city.gdpUsd[10])}</div>
          <div class="fhgc-kpi-sub">2016 ${fmtUsdBn(city.gdpUsd[0])} · 10Y CAGR ${city.gdpCagr10y}%</div>
        </div>
        <div class="fhgc-kpi accent-gold">
          <div class="fhgc-kpi-label">人均 GDP / 中位年薪</div>
          <div class="fhgc-kpi-val">${fmtUsdInt(city.pcUsd[10])}</div>
          <div class="fhgc-kpi-sub">白领/城镇中位年薪约 ${fmtUsdInt(city.micro.medianWageUsd)}</div>
        </div>
        <div class="fhgc-kpi">
          <div class="fhgc-kpi-label">人口结构与人才池</div>
          <div class="fhgc-kpi-val">${city.popWan[10]} 万</div>
          <div class="fhgc-kpi-sub">10Y ${city.popChg10yPct >= 0 ? '+' : ''}${city.popChg10yPct}% · 中位年龄 ${city.demographics.medianAge} 岁 · 高教 ${city.demographics.collegePct}%</div>
        </div>
        <div class="fhgc-kpi accent-gold">
          <div class="fhgc-kpi-label">居住与生活体感</div>
          <div class="fhgc-kpi-val">${city.micro.priceToIncome}× 房价收入比</div>
          <div class="fhgc-kpi-sub">房租占收入 ${city.micro.rentBurdenPct}% · 物价指数 ${city.micro.costOfLivingIndex} (NY=100)</div>
        </div>
      </div>

      <div class="fhgc-grid-2">
        <div class="fhgc-panel">
          <div class="fhgc-panel-head">
            <h4 class="fhgc-panel-title">2016–2026E 十年 GDP 与实际增速曲线</h4>
            <span class="fhgc-panel-sub">当年 2026E 预期增速 ${city.gdpGrowth[10]}%</span>
          </div>
          <div class="fhgc-svg-wrap">${buildCitySeriesSvg(city)}</div>
        </div>

        <div class="fhgc-panel">
          <div class="fhgc-panel-head">
            <h4 class="fhgc-panel-title">产业结构十年变迁与微观竞争力</h4>
            <span class="fhgc-panel-sub">R&D 强度 ${city.competitiveness.rdPct}% · 营商评分 ${city.competitiveness.taxBizScore}</span>
          </div>
          <div style="margin-bottom:10px;">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">
              <span><strong>2016 基准结构</strong></span>
              <span>一产 ${ind16.primary}% · 二产 ${ind16.secondary}% · 三产 ${ind16.tertiary}%</span>
            </div>
            <div class="fhgc-stacked-bar">
              <div style="width:${ind16.primary}%;background:#94A3B8;"></div>
              <div style="width:${ind16.secondary}%;background:#2A5282;"></div>
              <div style="width:${ind16.tertiary}%;background:#A17A38;"></div>
            </div>
          </div>
          <div style="margin-bottom:12px;">
            <div style="display:flex;justify-content:space-between;font-size:11.5px;margin-bottom:4px;">
              <span><strong>2026E 当年结构</strong></span>
              <span>一产 ${ind26.primary}% · 二产 ${ind26.secondary}% · 三产 ${ind26.tertiary}%</span>
            </div>
            <div class="fhgc-stacked-bar">
              <div style="width:${ind26.primary}%;background:#94A3B8;"></div>
              <div style="width:${ind26.secondary}%;background:#2A5282;"></div>
              <div style="width:${ind26.tertiary}%;background:#A17A38;"></div>
            </div>
          </div>

          <div style="font-size:11.5px;font-weight:700;margin-bottom:6px;">核心支柱赛道</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
            ${city.pillars.map((p) => `<span class="fhgc-tag" style="padding:3px 8px;">${esc(p)}</span>`).join('')}
          </div>

          <div style="font-size:11.5px;font-weight:700;margin-bottom:6px;">2026–2030 动能四因子拆解（综合 ${f.momentumScore} 分）</div>
          ${[
            ['十年增速动量 (35%)', f.factors.cagr],
            ['人口青年红利 (25%)', f.factors.demographic],
            ['研发科创强度 (20%)', f.factors.innovation],
            ['FDI 与开放度 (20%)', f.factors.fdi]
          ].map(([lbl, val]) => `
            <div class="fhgc-bar-row">
              <span>${lbl}</span>
              <div class="fhgc-bar-track"><div class="fhgc-bar-fill ${val >= 75 ? 'gold' : ''}" style="width:${val}%;"></div></div>
              <span class="fhgc-num"><strong>${val}</strong></span>
            </div>`).join('')}
        </div>
      </div>

      <div class="fhgc-grid-3">
        <div class="fhgc-card-editorial">
          <h4>核心优势与护城河</h4>
          <ul class="fhgc-list">${city.dossier.strengths.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
        <div class="fhgc-card-editorial">
          <h4>结构性短板与风险</h4>
          <ul class="fhgc-list">${city.dossier.risks.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
        <div class="fhgc-card-editorial">
          <h4>2026–2030 预测与普通人观察</h4>
          <div class="fhgc-callout">${esc(city.dossier.outlook)}</div>
          <ul class="fhgc-list" style="margin-top:6px;">${city.dossier.citizenTips.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
        </div>
      </div>`;
  }

  function renderTrends() {
    const trends = state.globalData.trends2026_2030 || [];
    const sortedMom = [...state.globalData.cities].sort((a, b) => b.forecast.momentumScore - a.forecast.momentumScore);
    const list = state.trendView === 'top' ? sortedMom.slice(0, 15) : sortedMom.slice(-12).reverse();

    return `
      <div class="fhgc-grid-2">
        ${trends.map((t, idx) => `
          <div class="fhgc-card-editorial">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span class="fhgc-tag em">趋势 0${idx + 1} · ${esc(t.tag)}</span>
              <span style="font-size:11.5px;font-weight:700;color:var(--accent-gold,#8C6322);">${esc(t.metricLabel)}：${esc(t.metricValue)}</span>
            </div>
            <h4>${esc(t.title)}</h4>
            <p>${esc(t.finding)}</p>
            <div class="fhgc-callout"><strong>对中国城市的镜鉴：</strong>${esc(t.implicationCn)}</div>
            <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:2px;">
              ${t.sampleCities.map((cid) => {
                const cc = state.globalData.cities.find((x) => x.id === cid);
                return cc ? `<button class="fhgc-btn mini" onclick="FinHubGlobalCities.openDossier('${cid}')">${esc(cc.zh)}</button>` : '';
              }).join('')}
            </div>
          </div>`).join('')}
      </div>

      <div class="fhgc-panel">
        <div class="fhgc-panel-head">
          <div>
            <h3 class="fhgc-panel-title">2026–2030 全球城市动能预测模型（四因子透明评分）</h3>
            <div class="fhgc-panel-sub">公式：35% 十年 CAGR + 25% 人口青年红利 + 20% 研发强度 + 20% FDI 吸引力</div>
          </div>
          <div class="fhgc-pill-group">
            <button class="fhgc-pill ${state.trendView === 'top' ? 'active' : ''}" onclick="FinHubGlobalCities.setTrendView('top')">领跑 Top 15</button>
            <button class="fhgc-pill ${state.trendView === 'watch' ? 'active' : ''}" onclick="FinHubGlobalCities.setTrendView('watch')">承压/低速观察 12 城</button>
          </div>
        </div>
        <div class="fhgc-table-wrap">
          <table class="fhgc-table">
            <thead>
              <tr>
                <th>城市</th>
                <th>经济体</th>
                <th class="fhgc-num">综合动能分</th>
                <th class="fhgc-num">增速因子</th>
                <th class="fhgc-num">人口因子</th>
                <th class="fhgc-num">研发因子</th>
                <th class="fhgc-num">FDI因子</th>
                <th class="fhgc-num">2026–2030 预测区间</th>
                <th style="text-align:right;">操作</th>
              </tr>
            </thead>
            <tbody>
              ${list.map((c) => `
                <tr>
                  <td><strong>${esc(c.zh)}</strong> <span style="font-size:11px;color:var(--ink-secondary);">${esc(c.countryZh)}</span></td>
                  <td><span class="fhgc-tag ${c.economyType === 'developed' ? 'dev' : 'em'}">${c.economyType === 'developed' ? '发达' : '新兴'}</span></td>
                  <td class="fhgc-num"><strong>${c.forecast.momentumScore}</strong></td>
                  <td class="fhgc-num">${c.forecast.factors.cagr}</td>
                  <td class="fhgc-num">${c.forecast.factors.demographic}</td>
                  <td class="fhgc-num">${c.forecast.factors.innovation}</td>
                  <td class="fhgc-num">${c.forecast.factors.fdi}</td>
                  <td class="fhgc-num" style="font-weight:700;color:#166534;">${c.forecast.cagr2026_2030Low}%–${c.forecast.cagr2026_2030High}% /年</td>
                  <td style="text-align:right;">
                    <button class="fhgc-btn mini" onclick="FinHubGlobalCities.openDossier('${c.id}')">档案</button>
                    <button class="fhgc-btn mini gold" onclick="FinHubGlobalCities.openCityPoster('${c.id}')">🖼 海报</button>
                  </td>
                </tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderBenchmark() {
    const healthList = state.chinaHealth || [];
    const activeHealth = healthList.find((h) => h.id === state.selectedCnId) || healthList[0];
    const cmp = buildTwinComparison(state.selectedCnId, state.selectedGlobalId);
    const presets = state.globalData.twinBenchmarks || [];

    const gradeCls = (g) => g === 'A+' ? 'grade-ap' : (g === 'A' ? 'grade-a' : 'grade-bp');

    return `
      <div class="fhgc-panel">
        <div class="fhgc-panel-head">
          <div>
            <h3 class="fhgc-panel-title">中国 36 城发展健康度量化测评（0–100 分，公式公开）</h3>
            <div class="fhgc-panel-sub">${esc(state.globalData.chinaHealthModel.methodologyZh)}</div>
          </div>
          <button class="fhgc-btn gold" onclick="FinHubGlobalCities.openPoster('china_health')">🖼 导出中国健康度海报</button>
        </div>

        <div class="fhgc-grid-2" style="align-items:start;">
          <div class="fhgc-table-wrap" style="max-height:360px;overflow-y:auto;">
            <table class="fhgc-table">
              <thead>
                <tr>
                  <th class="fhgc-num">#</th>
                  <th>中国城市</th>
                  <th class="fhgc-num">总分</th>
                  <th>评级</th>
                  <th class="fhgc-num">10Y增速</th>
                  <th class="fhgc-num">房价收入比</th>
                </tr>
              </thead>
              <tbody>
                ${healthList.map((h) => `
                  <tr class="${h.id === state.selectedCnId ? 'is-active' : ''}" style="cursor:pointer;" onclick="FinHubGlobalCities.selectCnCity('${h.id}')">
                    <td class="fhgc-num">${h.rank}</td>
                    <td><strong>${esc(h.zh)}</strong> <span style="font-size:10.5px;color:var(--ink-secondary);">${esc(h.beltZh || h.tier)}</span></td>
                    <td class="fhgc-num"><strong>${h.totalScore}</strong></td>
                    <td><span class="fhgc-tag ${gradeCls(h.grade)}">${h.grade}</span></td>
                    <td class="fhgc-num">${h.cagrCny10y}%</td>
                    <td class="fhgc-num">${h.estPriceToIncome}×</td>
                  </tr>`).join('')}
              </tbody>
            </table>
          </div>

          ${activeHealth ? `
            <div class="fhgc-card-editorial">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                <div>
                  <h4 style="font-size:17px;">${esc(activeHealth.zh)} · 健康度体检单</h4>
                  <div style="font-size:11.5px;color:var(--ink-secondary);margin-top:2px;">排名 #${activeHealth.rank} / 36 · ${esc(activeHealth.statusZh)}</div>
                </div>
                <div style="text-align:right;">
                  <span class="fhgc-tag ${gradeCls(activeHealth.grade)}" style="font-size:13px;padding:3px 9px;">${activeHealth.totalScore} 分 · ${activeHealth.grade}</span>
                </div>
              </div>

              <div style="margin-top:6px;">
                ${(state.globalData.chinaHealthModel.dimensions || []).map((d) => {
                  const sc = activeHealth.dimensions[d.key] || 0;
                  return `
                    <div class="fhgc-bar-row">
                      <span>${esc(d.labelZh)} (${d.weight}%)</span>
                      <div class="fhgc-bar-track"><div class="fhgc-bar-fill ${sc >= 80 ? 'gold' : ''}" style="width:${sc}%;"></div></div>
                      <span class="fhgc-num"><strong>${sc}</strong></span>
                    </div>`;
                }).join('')}
              </div>

              <div class="fhgc-callout">
                <div><strong>突出优势：</strong>${esc(activeHealth.topStrengths.join(' · '))}</div>
                <div style="margin-top:4px;"><strong>重点短板预警：</strong>${esc(activeHealth.watchPoints.join(' · '))}</div>
              </div>
            </div>` : ''}
        </div>
      </div>

      ${cmp ? `
      <div class="fhgc-panel">
        <div class="fhgc-panel-head">
          <div>
            <h3 class="fhgc-panel-title">中外双城对标实验室：产业现状、机会与普通人行动指南</h3>
            <div class="fhgc-panel-sub">支持一键切换 10 组经典中外对标，或任意自由配对（36 中国城 × 50 国际城）</div>
          </div>
          <button class="fhgc-btn primary" onclick="FinHubGlobalCities.openPoster('twin_benchmark')">🖼 导出双城对标海报</button>
        </div>

        <div class="fhgc-preset-strip">
          ${presets.map((p) => {
            const cn = state.chinaMacro.cities.find((x) => x.id === p.cnId);
            const gl = state.globalData.cities.find((x) => x.id === p.globalId);
            const isAct = p.cnId === state.selectedCnId && p.globalId === state.selectedGlobalId;
            return `<button class="fhgc-preset-chip ${isAct ? 'active' : ''}" onclick="FinHubGlobalCities.selectTwinPair('${p.cnId}','${p.globalId}')">${esc(cn?.zh || p.cnId)} ↔ ${esc(gl?.zh || p.globalId)}</button>`;
          }).join('')}
        </div>

        <div class="fhgc-filters" style="margin-bottom:12px;">
          <strong style="font-size:12px;">自由配对：</strong>
          <select class="fhgc-select" onchange="FinHubGlobalCities.selectCnCity(this.value)">
            ${(state.chinaMacro.cities || []).map((c) => `<option value="${c.id}" ${c.id === state.selectedCnId ? 'selected' : ''}>🇨🇳 ${esc(c.zh)} (${esc(c.tier)})</option>`).join('')}
          </select>
          <span style="font-weight:700;">↔</span>
          <select class="fhgc-select" onchange="FinHubGlobalCities.selectGlobalCity(this.value, true)">
            ${(state.globalData.cities || []).map((c) => `<option value="${c.id}" ${c.id === state.selectedGlobalId ? 'selected' : ''}>🌐 ${esc(c.zh)} · ${esc(c.countryZh)}</option>`).join('')}
          </select>
        </div>

        <div class="fhgc-table-wrap" style="margin-bottom:14px;">
          <table class="fhgc-table">
            <thead>
              <tr>
                <th>核心对比维度</th>
                <th class="fhgc-num">🇨🇳 ${esc(cmp.cn.zh)}</th>
                <th class="fhgc-num">🌐 ${esc(cmp.gl.zh)} (${esc(cmp.gl.countryZh)})</th>
                <th>客观结构读数</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>GDP 总量 (美元口径)</td>
                <td class="fhgc-num"><strong>${fmtUsdBn(cmp.cn.gdpUsd)}</strong></td>
                <td class="fhgc-num"><strong>${fmtUsdBn(cmp.gl.gdpUsd)}</strong></td>
                <td>${cmp.cn.zh}体量为${cmp.gl.zh}的 ${cmp.gl.gdpUsd ? r1((cmp.cn.gdpUsd / cmp.gl.gdpUsd) * 100) : 0}%</td>
              </tr>
              <tr>
                <td>人均 GDP (美元)</td>
                <td class="fhgc-num">${fmtUsdInt(cmp.cn.pcUsd)}</td>
                <td class="fhgc-num">${fmtUsdInt(cmp.gl.pcUsd)}</td>
                <td>${cmp.cn.zh}约为${cmp.gl.zh}的 ${cmp.pcRatio}%</td>
              </tr>
              <tr>
                <td>近 10 年美元 CAGR</td>
                <td class="fhgc-num">${cmp.cn.cagr10y}%</td>
                <td class="fhgc-num">${cmp.gl.cagr10y}%</td>
                <td>${cmp.cn.cagr10y >= cmp.gl.cagr10y ? cmp.cn.zh + '十年增速占优' : cmp.gl.zh + '十年增速占优'}</td>
              </tr>
              <tr>
                <td>二产 / 三产占比</td>
                <td class="fhgc-num">${cmp.cn.sec}% / ${cmp.cn.tert}%</td>
                <td class="fhgc-num">${cmp.gl.sec}% / ${cmp.gl.tert}%</td>
                <td>${cmp.cn.sec > cmp.gl.sec ? '中国城制造底座更厚' : '国际城制造业占比更高'}</td>
              </tr>
              <tr>
                <td>房价收入比 (居住负担)</td>
                <td class="fhgc-num">${cmp.cn.pti}×</td>
                <td class="fhgc-num">${cmp.gl.pti}×</td>
                <td>${cmp.cn.pti <= cmp.gl.pti ? cmp.cn.zh + '居住负担更温和' : cmp.gl.zh + '居住性价比更高'}</td>
              </tr>
              <tr>
                <td>健康度 / 动能评分</td>
                <td class="fhgc-num"><strong>${cmp.cn.healthScore} (${cmp.cn.healthGrade})</strong></td>
                <td class="fhgc-num"><strong>${cmp.gl.momentum} 分</strong> (中位龄 ${cmp.gl.medianAge}岁)</td>
                <td>双库透明量化基准对照</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="fhgc-grid-2" style="margin-bottom:14px;">
          <div class="fhgc-card-editorial">
            <h4>产业结构现状与差距诊断</h4>
            <p>${esc(cmp.industryCompare)}</p>
            <div style="font-size:11.5px;color:var(--ink-secondary);margin-top:4px;">
              <strong>${esc(cmp.cn.zh)}支柱：</strong>${esc(cmp.cn.pillars.join(' · '))}<br/>
              <strong>${esc(cmp.gl.zh)}支柱：</strong>${esc(cmp.gl.pillars.join(' · '))}
            </div>
          </div>
          <div class="fhgc-card-editorial">
            <h4>可落地的产业与商业机会</h4>
            <ul class="fhgc-list">${cmp.opportunities.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
          </div>
        </div>

        <div class="fhgc-panel" style="background:var(--bg-paper,rgba(0,0,0,0.018));">
          <div class="fhgc-panel-head" style="margin-bottom:10px;">
            <h4 class="fhgc-panel-title">普通人能做什么？｜${esc(cmp.cn.zh)} ↔ ${esc(cmp.gl.zh)} 理性行动框架</h4>
            <span class="fhgc-panel-sub">宏观落到微观 · 拒绝情绪化与焦虑贩卖</span>
          </div>
          <div class="fhgc-grid-4">
            <div class="fhgc-card-editorial">
              <span class="fhgc-tag dev">01 职业与技能</span>
              <p>${esc(cmp.ordinaryPerson.career)}</p>
            </div>
            <div class="fhgc-card-editorial">
              <span class="fhgc-tag em">02 地域与资产</span>
              <p>${esc(cmp.ordinaryPerson.asset)}</p>
            </div>
            <div class="fhgc-card-editorial">
              <span class="fhgc-tag up">03 务实小微机会</span>
              <p>${esc(cmp.ordinaryPerson.sideBusiness)}</p>
            </div>
            <div class="fhgc-card-editorial">
              <span class="fhgc-tag warn">04 理性避坑清单</span>
              <p>${esc(cmp.ordinaryPerson.avoid)}</p>
            </div>
          </div>
        </div>
      </div>` : ''}`;
  }

  function renderGuide() {
    const fw = state.globalData.ordinaryPersonFramework;
    return `
      <div class="fhgc-dossier-hero">
        <div>
          <h3 class="fhgc-dossier-title">普通人的宏微观理性行动总纲</h3>
          <p class="fhgc-dossier-kw">${esc(fw.principleZh)}</p>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="fhgc-btn primary" onclick="FinHubGlobalCities.openReportStudio()">📄 打开专业研报导出中心</button>
          <button class="fhgc-btn gold" onclick="FinHubGlobalCities.openPoster('twin_benchmark')">🖼 导出双城对标海报</button>
        </div>
      </div>

      <div class="fhgc-grid-2">
        ${fw.pillars.map((p, i) => `
          <div class="fhgc-card-editorial">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <h4>0${i + 1} · ${esc(p.title)}</h4>
              <span class="fhgc-tag ${i === 3 ? 'warn' : 'em'}">${esc(p.tag)}</span>
            </div>
            <ul class="fhgc-list">${p.points.map((pt) => `<li>${esc(pt)}</li>`).join('')}</ul>
          </div>`).join('')}
      </div>

      <div class="fhgc-panel">
        <div class="fhgc-panel-head">
          <h4 class="fhgc-panel-title">数据口径与客观研究声明</h4>
          <span class="fhgc-panel-sub">固定起点：2016 年 · 覆盖 50 国际城 + 36 中国城</span>
        </div>
        <p style="font-size:12.4px;line-height:1.7;margin:0;color:var(--ink-secondary);">${esc(state.globalData.meta.dataNoteZh)}</p>
      </div>`;
  }

  function render() {
    const root = document.getElementById('global-cities-module-root');
    if (!root) return;
    if (!state.loaded) {
      root.innerHTML = `<div style="padding:28px;text-align:center;color:var(--ink-secondary);font-size:13px;">正在加载全球 50 城 2016–2026E 宏微观数据库与中外对标引擎...</div>`;
      ensureLoaded().then((ok) => { if (ok) render(); });
      return;
    }

    const tabs = [
      { id: 'overview',  lbl: '全球50城总览与四象限' },
      { id: 'dossier',   lbl: '单城经济档案 (50城)' },
      { id: 'trends',    lbl: '2026–2030趋势与预测' },
      { id: 'benchmark', lbl: '中国健康度测评与国际对标' },
      { id: 'guide',     lbl: '普通人行动总纲' }
    ];

    let bodyHtml = '';
    if (state.activeTab === 'dossier') bodyHtml = renderDossier();
    else if (state.activeTab === 'trends') bodyHtml = renderTrends();
    else if (state.activeTab === 'benchmark') bodyHtml = renderBenchmark();
    else if (state.activeTab === 'guide') bodyHtml = renderGuide();
    else bodyHtml = renderOverview();

    root.innerHTML = `
      <div class="fhgc-root">
        <div class="fhgc-topbar">
          <div class="fhgc-tabs">
            ${tabs.map((t) => `<button class="fhgc-tab ${state.activeTab === t.id ? 'active' : ''}" onclick="FinHubGlobalCities.setTab('${t.id}')">${esc(t.lbl)}</button>`).join('')}
          </div>
          <div class="fhgc-actions">
            <button class="fhgc-btn" onclick="FinHubGlobalCities.openReportStudio()">📄 报告导出 (完整/极简/自定义)</button>
            <button class="fhgc-btn primary" onclick="FinHubGlobalCities.openPoster()">🖼 单城/对标海报</button>
          </div>
        </div>
        ${bodyHtml}
      </div>`;
  }

  // ==================== POSTER STUDIO & POSTER HUB BLOCK #16 ====================
  function openPoster(explicitTopic, explicitGlobalId) {
    if (explicitTopic && POSTER_TOPICS[explicitTopic]) {
      state.poster.topic = explicitTopic;
    } else if (state.activeTab === 'benchmark') {
      state.poster.topic = 'twin_benchmark';
    } else {
      state.poster.topic = 'city_dossier';
    }
    state.poster.globalCityId = explicitGlobalId || state.selectedGlobalId || 'ho_chi_minh';
    state.poster.cnCityId = state.selectedCnId || 'shenzhen';
    ensureLoaded().then(() => {
      if (typeof window.openPosterModal === 'function') {
        window.openPosterModal('global_cities_full');
      }
    });
  }

  function openCityPoster(cityId) {
    state.selectedGlobalId = cityId;
    openPoster('city_dossier', cityId);
  }

  function renderPosterControls() {
    const panel = document.getElementById('poster-custom-panel');
    if (!panel) return;
    const cfg = state.poster;
    const gCities = state.globalData?.cities || [];
    const cCities = state.chinaMacro?.cities || [];

    const topicBtns = Object.entries(POSTER_TOPICS).map(([k, m]) => `
      <button class="btn-mini" style="${cfg.topic === k ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}"
        onclick="FinHubGlobalCities.updatePosterField('topic','${k}')">${esc(m.zh)}</button>`).join('');

    const fmtBtns = [
      { id: 'long_2x',   lbl: '2× 杂志长图 (1080×1920)' },
      { id: 'wechat_34', lbl: '社媒 3:4 (1080×1440)' },
      { id: 'slide_169', lbl: '演示横版 16:9 (1600×900)' }
    ].map((f) => `
      <button class="btn-mini" style="${cfg.format === f.id ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}"
        onclick="FinHubGlobalCities.updatePosterField('format','${f.id}')">${esc(f.lbl)}</button>`).join('');

    panel.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <span style="font-size:11.5px;font-weight:700;">海报专题：</span>${topicBtns}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <span style="font-size:11.5px;font-weight:700;">画幅规格：</span>${fmtBtns}
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          ${cfg.topic !== 'china_health' ? `
            <label style="font-size:11.5px;font-weight:700;">国际城市：
              <select class="inp" style="padding:3px 6px;font-size:12px;" onchange="FinHubGlobalCities.updatePosterField('globalCityId',this.value)">
                ${gCities.map((c) => `<option value="${c.id}" ${c.id === cfg.globalCityId ? 'selected' : ''}>#${c.rank2026} ${esc(c.zh)} (${esc(c.countryZh)})</option>`).join('')}
              </select>
            </label>` : ''}
          ${cfg.topic !== 'city_dossier' ? `
            <label style="font-size:11.5px;font-weight:700;">中国城市：
              <select class="inp" style="padding:3px 6px;font-size:12px;" onchange="FinHubGlobalCities.updatePosterField('cnCityId',this.value)">
                ${cCities.map((c) => `<option value="${c.id}" ${c.id === cfg.cnCityId ? 'selected' : ''}>${esc(c.zh)}</option>`).join('')}
              </select>
            </label>` : ''}
        </div>
      </div>`;
  }

  function updatePosterField(field, value) {
    state.poster[field] = value;
    if (field === 'globalCityId') state.selectedGlobalId = value;
    if (field === 'cnCityId') state.selectedCnId = value;
    renderPosterControls();
    if (typeof window.drawPoster === 'function') window.drawPoster();
  }

  function getPosterFilenameSlug() {
    const cfg = state.poster;
    if (cfg.topic === 'city_dossier') return `GLOBAL-CITY-${(cfg.globalCityId || 'CITY').toUpperCase()}-2016-2026`;
    if (cfg.topic === 'twin_benchmark') return `TWIN-CITY-${(cfg.cnCityId || 'CN').toUpperCase()}-VS-${(cfg.globalCityId || 'GL').toUpperCase()}`;
    return 'CHINA-36-CITIES-HEALTH-INDEX';
  }

  function wrapCanvasText(ctx, text, x, y, maxW, lineH, maxLines = 4) {
    const chars = String(text || '').split('');
    let line = '';
    let lines = 0;
    for (let i = 0; i < chars.length; i++) {
      const test = line + chars[i];
      if (ctx.measureText(test).width > maxW && line) {
        ctx.fillText(line, x, y + lines * lineH);
        line = chars[i];
        lines++;
        if (lines >= maxLines - 1) {
          let rest = line + chars.slice(i + 1).join('');
          while (ctx.measureText(rest + '…').width > maxW && rest.length > 2) rest = rest.slice(0, -1);
          ctx.fillText(rest + (rest.length < (line + chars.slice(i + 1).join('')).length ? '…' : ''), x, y + lines * lineH);
          return y + (lines + 1) * lineH;
        }
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, y + lines * lineH);
      lines++;
    }
    return y + lines * lineH;
  }

  function drawPosterCanvas(canvas, st) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cfg = state.poster;
    const dpr = 2;
    const dims = cfg.format === 'slide_169' ? [1600, 900] : (cfg.format === 'wechat_34' ? [1080, 1440] : [1080, 1920]);
    const [W, H] = dims;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bg = st?.bg || '#FAF8F4';
    const card = st?.card || '#FFFFFF';
    const ink = st?.ink || '#1A1918';
    const sub = st?.sub || '#5F5A52';
    const gold = st?.gold || st?.accent || '#A17A38';
    const border = st?.line || 'rgba(26,25,24,0.14)';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (!state.loaded || !state.globalData) {
      ctx.fillStyle = ink;
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('正在加载全球 50 城数据...', W / 2, H / 2);
      ctx.textAlign = 'left';
      ensureLoaded().then(() => { if (typeof window.drawPoster === 'function') window.drawPoster(); });
      return;
    }

    const pad = cfg.format === 'slide_169' ? 54 : 56;
    const innerW = W - pad * 2;

    // Editorial Top Rule & Masthead
    ctx.fillStyle = ink;
    ctx.fillRect(pad, 36, innerW, 3);
    ctx.fillStyle = gold;
    ctx.fillRect(pad, 42, 110, 2);

    ctx.fillStyle = sub;
    ctx.font = '700 14px sans-serif';
    ctx.fillText('FINHUB · GLOBAL 50 CITIES ECONOMIC ARCHIVE · BASELINE 2016 → 2026E', pad, 66);
    ctx.textAlign = 'right';
    ctx.fillText('DAVYLAB RESEARCH EDITION', W - pad, 66);
    ctx.textAlign = 'left';

    let y = 108;

    if (cfg.topic === 'city_dossier') {
      const city = state.globalData.cities.find((c) => c.id === cfg.globalCityId) || state.globalData.cities[0];
      ctx.fillStyle = ink;
      ctx.font = 'bold 46px "Noto Serif SC", Georgia, serif';
      ctx.fillText(`${city.zh} · 城市经济档案`, pad, y);
      ctx.fillStyle = sub;
      ctx.font = '600 20px sans-serif';
      ctx.fillText(`${city.en} · ${city.countryZh}  |  ${city.economyType === 'developed' ? '发达经济体' : '新兴高增经济体'} · GaWC ${city.gawc} · 2026 位次 #${city.rank2026}`, pad, y + 36);
      ctx.fillStyle = gold;
      ctx.font = '700 18px sans-serif';
      ctx.fillText(`“${city.dossier.keyword}”`, pad, y + 66);
      y += 96;

      // 4 KPI Cards
      const kpis = [
        ['2026E 名义 GDP', fmtUsdBn(city.gdpUsd[10]), `2016 ${fmtUsdBn(city.gdpUsd[0])} · 10Y CAGR ${city.gdpCagr10y}%`],
        ['人均 GDP / 中位薪资', fmtUsdInt(city.pcUsd[10]), `中位年薪约 ${fmtUsdInt(city.micro.medianWageUsd)}`],
        ['都市圈人口与年龄', `${city.popWan[10]} 万`, `10Y ${city.popChg10yPct >= 0 ? '+' : ''}${city.popChg10yPct}% · 中位龄 ${city.demographics.medianAge} 岁`],
        ['房价收入比 / 动能分', `${city.micro.priceToIncome}× / ${city.forecast.momentumScore}分`, `26–30 预测 ${city.forecast.cagr2026_2030Low}%–${city.forecast.cagr2026_2030High}%/年`]
      ];
      const cols = 4;
      const gap = 14;
      const kw = (innerW - gap * (cols - 1)) / cols;
      const kh = 108;
      kpis.forEach((k, i) => {
        const kx = pad + i * (kw + gap);
        ctx.fillStyle = card;
        ctx.fillRect(kx, y, kw, kh);
        ctx.strokeStyle = border;
        ctx.strokeRect(kx, y, kw, kh);
        ctx.fillStyle = i % 2 === 1 ? gold : ink;
        ctx.fillRect(kx, y, kw, 3);
        ctx.fillStyle = sub;
        ctx.font = '600 13px sans-serif';
        ctx.fillText(k[0], kx + 14, y + 28);
        ctx.fillStyle = ink;
        ctx.font = 'bold 26px Georgia, serif';
        ctx.fillText(k[1], kx + 14, y + 64);
        ctx.fillStyle = sub;
        ctx.font = '500 12.5px sans-serif';
        ctx.fillText(k[2], kx + 14, y + 90);
      });
      y += kh + 26;

      // 2016-2026E GDP Chart Card
      const chartH = cfg.format === 'slide_169' ? 235 : 270;
      ctx.fillStyle = card;
      ctx.fillRect(pad, y, innerW, chartH);
      ctx.strokeStyle = border;
      ctx.strokeRect(pad, y, innerW, chartH);
      ctx.fillStyle = ink;
      ctx.font = 'bold 18px sans-serif';
      ctx.fillText('2016–2026E 十年名义 GDP 柱状图（十亿美元）与实际增速折线（%）', pad + 20, y + 32);

      const cpX = pad + 54, cpY = y + 54, cpW = innerW - 90, cpH = chartH - 96;
      const maxGdp = Math.max(...city.gdpUsd) * 1.16;
      const minGr = Math.min(-6, Math.min(...city.gdpGrowth) - 1);
      const maxGr = Math.max(10, Math.max(...city.gdpGrowth) + 1.5);
      const step = cpW / 11;
      const bw = Math.min(44, step * 0.52);

      city.gdpUsd.forEach((v, i) => {
        const cx = cpX + step * i + step / 2;
        const bh = (v / maxGdp) * cpH;
        ctx.fillStyle = i === 10 ? gold : 'rgba(42,82,130,0.42)';
        ctx.fillRect(cx - bw / 2, cpY + cpH - bh, bw, bh);
        ctx.fillStyle = sub;
        ctx.font = '600 12px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(state.globalData.yearLabels[i], cx, cpY + cpH + 18);
      });

      ctx.beginPath();
      ctx.strokeStyle = gold;
      ctx.lineWidth = 3;
      city.gdpGrowth.forEach((g, i) => {
        const cx = cpX + step * i + step / 2;
        const gy = cpY + cpH - ((g - minGr) / (maxGr - minGr)) * cpH;
        if (i === 0) ctx.moveTo(cx, gy); else ctx.lineTo(cx, gy);
      });
      ctx.stroke();

      city.gdpGrowth.forEach((g, i) => {
        const cx = cpX + step * i + step / 2;
        const gy = cpY + cpH - ((g - minGr) / (maxGr - minGr)) * cpH;
        ctx.fillStyle = gold;
        ctx.beginPath();
        ctx.arc(cx, gy, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ink;
        ctx.font = 'bold 12px sans-serif';
        ctx.fillText(`${g > 0 ? '+' : ''}${g}%`, cx, gy - 10);
      });
      ctx.textAlign = 'left';
      y += chartH + 24;

      // Dossier Pillars & Strengths/Risks/Citizen Notes
      const col2W = (innerW - 18) / 2;
      const boxH = cfg.format === 'slide_169' ? 248 : (cfg.format === 'wechat_34' ? 360 : 540);
      [
        {
          title: '核心产业支柱与优势',
          lines: [
            `支柱赛道：${city.pillars.join(' / ')}`,
            `三产演进：2016(${city.industry2016.tertiary}%) → 2026E(${city.industry2026.tertiary}%) · R&D ${city.competitiveness.rdPct}%`,
            ...city.dossier.strengths.map((s, idx) => `优势 ${idx + 1}：${s}`)
          ]
        },
        {
          title: '结构风险、2026–2030 预测与普通人建议',
          lines: [
            ...city.dossier.risks.slice(0, 2).map((r, idx) => `风险 ${idx + 1}：${r}`),
            `前瞻研判：${city.dossier.outlook}`,
            `普通人观察：${city.dossier.citizenTips[0] || ''}`
          ]
        }
      ].forEach((blk, idx) => {
        const bx = pad + idx * (col2W + 18);
        ctx.fillStyle = card;
        ctx.fillRect(bx, y, col2W, boxH);
        ctx.strokeStyle = border;
        ctx.strokeRect(bx, y, col2W, boxH);
        ctx.fillStyle = ink;
        ctx.font = 'bold 19px "Noto Serif SC", Georgia, serif';
        ctx.fillText(blk.title, bx + 20, y + 34);
        ctx.fillStyle = sub;
        ctx.font = '500 15px sans-serif';
        let ty = y + 66;
        blk.lines.forEach((ln) => {
          if (ty < y + boxH - 22) {
            ty = wrapCanvasText(ctx, `• ${ln}`, bx + 20, ty, col2W - 40, 24, cfg.format === 'slide_169' ? 2 : 3) + 10;
          }
        });
      });

    } else if (cfg.topic === 'twin_benchmark') {
      const cmp = buildTwinComparison(cfg.cnCityId, cfg.globalCityId);
      if (cmp) {
        ctx.fillStyle = ink;
        ctx.font = 'bold 42px "Noto Serif SC", Georgia, serif';
        ctx.fillText(`${cmp.cn.zh} ↔ ${cmp.gl.zh} · 双城对标研判`, pad, y);
        ctx.fillStyle = sub;
        ctx.font = '600 19px sans-serif';
        ctx.fillText(`${cmp.cn.zh} (${cmp.cn.tier} · 健康度 ${cmp.cn.healthScore}/${cmp.cn.healthGrade})  VS  ${cmp.gl.zh} (${cmp.gl.countryZh} · GaWC ${cmp.gl.gawc})`, pad, y + 34);
        y += 66;

        // Comparison Grid
        const rows = [
          ['GDP 总量 (USD)', fmtUsdBn(cmp.cn.gdpUsd), fmtUsdBn(cmp.gl.gdpUsd)],
          ['人均 GDP (USD)', fmtUsdInt(cmp.cn.pcUsd), fmtUsdInt(cmp.gl.pcUsd)],
          ['10 年 CAGR', `${cmp.cn.cagr10y}%`, `${cmp.gl.cagr10y}%`],
          ['二产 / 三产占比', `${cmp.cn.sec}% / ${cmp.cn.tert}%`, `${cmp.gl.sec}% / ${cmp.gl.tert}%`],
          ['房价收入比', `${cmp.cn.pti}×`, `${cmp.gl.pti}×`]
        ];
        const tblH = 54 + rows.length * 46;
        ctx.fillStyle = card;
        ctx.fillRect(pad, y, innerW, tblH);
        ctx.strokeStyle = border;
        ctx.strokeRect(pad, y, innerW, tblH);
        ctx.fillStyle = ink;
        ctx.font = 'bold 17px sans-serif';
        ctx.fillText('核心指标', pad + 20, y + 34);
        ctx.fillText(`🇨🇳 ${cmp.cn.zh}`, pad + innerW * 0.42, y + 34);
        ctx.fillText(`🌐 ${cmp.gl.zh}`, pad + innerW * 0.72, y + 34);
        rows.forEach((r, i) => {
          const ry = y + 54 + i * 46;
          ctx.strokeStyle = border;
          ctx.beginPath(); ctx.moveTo(pad, ry); ctx.lineTo(pad + innerW, ry); ctx.stroke();
          ctx.fillStyle = sub; ctx.font = '600 16px sans-serif'; ctx.fillText(r[0], pad + 20, ry + 30);
          ctx.fillStyle = ink; ctx.font = 'bold 18px Georgia, serif'; ctx.fillText(r[1], pad + innerW * 0.42, ry + 30);
          ctx.fillStyle = gold; ctx.fillText(r[2], pad + innerW * 0.72, ry + 30);
        });
        y += tblH + 24;

        // Industry + Ordinary person 2 columns
        const colW = (innerW - 18) / 2;
        const boxH = H - y - 92;
        [
          {
            title: '产业差距诊断与可落地机会',
            items: [cmp.industryCompare, ...cmp.opportunities]
          },
          {
            title: '普通人的理性行动框架（四维）',
            items: [
              `职业技能：${cmp.ordinaryPerson.career}`,
              `地域资产：${cmp.ordinaryPerson.asset}`,
              `务实机会：${cmp.ordinaryPerson.sideBusiness}`,
              `避坑底线：${cmp.ordinaryPerson.avoid}`
            ]
          }
        ].forEach((b, idx) => {
          const bx = pad + idx * (colW + 18);
          ctx.fillStyle = card; ctx.fillRect(bx, y, colW, boxH);
          ctx.strokeStyle = border; ctx.strokeRect(bx, y, colW, boxH);
          ctx.fillStyle = ink; ctx.font = 'bold 19px "Noto Serif SC", Georgia, serif';
          ctx.fillText(b.title, bx + 20, y + 34);
          ctx.fillStyle = sub; ctx.font = '500 15px sans-serif';
          let ty = y + 68;
          b.items.forEach((txt) => {
            if (ty < y + boxH - 20) {
              ty = wrapCanvasText(ctx, `• ${txt}`, bx + 20, ty, colW - 40, 24, cfg.format === 'slide_169' ? 2 : 4) + 12;
            }
          });
        });
      }
    } else {
      // China 36-City Health Leaderboard Poster
      ctx.fillStyle = ink;
      ctx.font = 'bold 42px "Noto Serif SC", Georgia, serif';
      ctx.fillText('中国 36 城发展健康度量化测评榜', pad, y);
      ctx.fillStyle = sub;
      ctx.font = '600 18px sans-serif';
      ctx.fillText('六维公开模型：增长动能(20%) · 产业含金量(20%) · 人口吸引(18%) · 收入居住(16%) · 开放协同(14%) · 抗周期(12%)', pad, y + 34);
      y += 66;

      const topN = cfg.format === 'slide_169' ? 10 : 15;
      const list = state.chinaHealth.slice(0, topN);
      const rowH = Math.min(64, (H - y - 100) / topN);
      list.forEach((h, i) => {
        const ry = y + i * rowH;
        ctx.fillStyle = i % 2 === 0 ? card : bg;
        ctx.fillRect(pad, ry, innerW, rowH - 4);
        ctx.strokeStyle = border;
        ctx.strokeRect(pad, ry, innerW, rowH - 4);
        ctx.fillStyle = ink;
        ctx.font = 'bold 18px Georgia, serif';
        ctx.fillText(`#${h.rank}`, pad + 16, ry + rowH * 0.62);
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText(`${h.zh}`, pad + 72, ry + rowH * 0.62);
        ctx.fillStyle = sub;
        ctx.font = '500 14px sans-serif';
        ctx.fillText(`${h.statusZh} · 优势：${h.topStrengths[0]}`, pad + 185, ry + rowH * 0.62);
        // Bar
        const barX = pad + innerW - 260, barW = 150;
        ctx.fillStyle = border;
        ctx.fillRect(barX, ry + rowH * 0.42, barW, 10);
        ctx.fillStyle = h.totalScore >= 80 ? gold : ink;
        ctx.fillRect(barX, ry + rowH * 0.42, barW * (h.totalScore / 100), 10);
        ctx.textAlign = 'right';
        ctx.fillStyle = ink;
        ctx.font = 'bold 19px Georgia, serif';
        ctx.fillText(`${h.totalScore} (${h.grade})`, pad + innerW - 16, ry + rowH * 0.64);
        ctx.textAlign = 'left';
      });
    }

    // Editorial Footer
    ctx.strokeStyle = border;
    ctx.beginPath(); ctx.moveTo(pad, H - 54); ctx.lineTo(W - pad, H - 54); ctx.stroke();
    ctx.fillStyle = sub;
    ctx.font = '500 13px sans-serif';
    ctx.fillText('数据来源：IMF / World Bank / OECD / 国家统计局 / FinHub 2016–2026E 量化研究库 · 仅供客观分析参考', pad, H - 28);
    ctx.textAlign = 'right';
    ctx.fillText('finhub.chenzhe223.workers.dev', W - pad, H - 28);
    ctx.textAlign = 'left';
  }

  // Poster Control Hub Block #16
  function drawHubBlock(ctx, st, numStr, padX, innerW, y, lineCol, subtleBg, draw, renderChapterHeader) {
    const bh = 260;
    if (!draw) return bh;

    ctx.fillStyle = st.card;
    ctx.fillRect(padX, y, innerW, bh);
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = 1;
    ctx.strokeRect(padX, y, innerW, bh);

    const hh = typeof renderChapterHeader === 'function'
      ? renderChapterHeader(ctx, st, numStr, '全球 50 城经济档案与中外双城对标（2016→2026E）', '发达 29 城 × 新兴 21 城 · 亚洲高增带 · 中国 36 城健康度测评', padX + 16, innerW - 32, y + 14, lineCol)
      : 28;
    const cy = y + 14 + hh + 8;

    if (!state.loaded || !state.globalData) {
      ctx.fillStyle = st.sub;
      ctx.font = '500 12.5px sans-serif';
      ctx.fillText('正在加载全球 50 城 2016–2026E 数据集...', padX + 18, cy + 28);
      ensureLoaded().then(() => { if (typeof window.renderPosterHubCanvas === 'function') window.renderPosterHubCanvas(); });
      return bh;
    }

    const topGrowth = [...state.globalData.cities].sort((a, b) => b.gdpCagr10y - a.gdpCagr10y).slice(0, 5);
    const topCn = state.chinaHealth.slice(0, 5);
    const colW = (innerW - 44) / 2;

    ctx.fillStyle = st.ink;
    ctx.font = 'bold 13px sans-serif';
    ctx.fillText('近 10 年全球增速领跑 5 城 (2016–2026E CAGR)', padX + 16, cy + 14);
    ctx.fillText('中国城市发展健康度 Top 5 (透明六维量化)', padX + 28 + colW, cy + 14);

    topGrowth.forEach((c, i) => {
      const ry = cy + 36 + i * 31;
      ctx.fillStyle = st.ink; ctx.font = '600 12px sans-serif';
      ctx.fillText(`${i + 1}. ${c.zh} (${c.countryZh})`, padX + 16, ry);
      ctx.fillStyle = st.sub; ctx.font = '500 11.5px sans-serif';
      ctx.fillText(`26E ${fmtUsdBn(c.gdpUsd[10])} · 房价收入比 ${c.micro.priceToIncome}×`, padX + 145, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = '#166534'; ctx.font = 'bold 12.5px sans-serif';
      ctx.fillText(`${c.gdpCagr10y}%`, padX + 16 + colW - 6, ry);
      ctx.textAlign = 'left';
    });

    topCn.forEach((h, i) => {
      const ry = cy + 36 + i * 31;
      const rx = padX + 28 + colW;
      ctx.fillStyle = st.ink; ctx.font = '600 12px sans-serif';
      ctx.fillText(`#${h.rank} ${h.zh}`, rx, ry);
      ctx.fillStyle = st.sub; ctx.font = '500 11.5px sans-serif';
      ctx.fillText(`${h.topStrengths[0]}`, rx + 96, ry);
      ctx.textAlign = 'right';
      ctx.fillStyle = st.gold || '#A17A38'; ctx.font = 'bold 12.5px sans-serif';
      ctx.fillText(`${h.totalScore} (${h.grade})`, padX + innerW - 18, ry);
      ctx.textAlign = 'left';
    });

    return bh;
  }

  // ==================== REPORT EXPORT STUDIO (FULL / MINIMAL / CUSTOM 24) ====================
  function ensureReportModalDom() {
    let el = document.getElementById('fhgc-report-modal');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'fhgc-report-modal';
    el.className = 'fhgc-modal-backdrop';
    el.addEventListener('click', (e) => {
      if (e.target === el) closeReportStudio();
    });
    document.body.appendChild(el);
    return el;
  }

  function openReportStudio(explicitGlobalId) {
    if (explicitGlobalId) {
      state.report.globalCityId = explicitGlobalId;
      saveReportConfig();
    } else {
      state.report.globalCityId = state.selectedGlobalId || state.report.globalCityId;
      state.report.cnCityId = state.selectedCnId || state.report.cnCityId;
    }
    ensureLoaded().then(() => {
      const modal = ensureReportModalDom();
      renderReportModalContent();
      modal.classList.add('open');
    });
  }

  function closeReportStudio() {
    const modal = document.getElementById('fhgc-report-modal');
    if (modal) modal.classList.remove('open');
  }

  function getActiveReportItems() {
    if (state.report.template === 'full') return ALL_ITEM_IDS;
    if (state.report.template === 'minimal') return MINIMAL_ITEM_IDS;
    return state.report.selectedItems;
  }

  function renderReportModalContent() {
    const modal = document.getElementById('fhgc-report-modal');
    if (!modal || !state.loaded) return;
    const cfg = state.report;
    const activeSet = new Set(getActiveReportItems());
    const count = activeSet.size;
    const estPages = Math.max(1, Math.round(count * 0.45));
    const estWords = count * 260;

    modal.innerHTML = `
      <div class="fhgc-modal" role="dialog" aria-modal="true" aria-label="全球与中国城市宏微观分析报告导出中心">
        <div class="fhgc-modal-head">
          <h3>📄 全球与中国城市宏微观经济分析报告导出中心</h3>
          <button class="fhgc-btn mini" onclick="FinHubGlobalCities.closeReportStudio()">✕ 关闭</button>
        </div>
        <div class="fhgc-modal-body">
          <div class="fhgc-tpl-cards">
            <div class="fhgc-tpl-card ${cfg.template === 'full' ? 'active' : ''}" onclick="FinHubGlobalCities.setReportTemplate('full')">
              <strong>📚 固定完整专业研报模版</strong>
              <span>全量 8 大章节 · 24 个分析细项，涵盖 50 城全景、单城深度档案、趋势预测、中国 36 城健康度、中外对标与普通人行动指南。</span>
            </div>
            <div class="fhgc-tpl-card ${cfg.template === 'minimal' ? 'active' : ''}" onclick="FinHubGlobalCities.setReportTemplate('minimal')">
              <strong>⚡ 固定极简决策简报模版</strong>
              <span>高浓缩 8 项核心模块（约 2–3 页）：核心 KPI、增速领跑、焦点城研判、双城关键差值、产业机会与 4 条核心行动建议。</span>
            </div>
            <div class="fhgc-tpl-card ${cfg.template === 'custom' ? 'active' : ''}" onclick="FinHubGlobalCities.setReportTemplate('custom')">
              <strong>🎛 细项自由自定义模版</strong>
              <span>按需勾选下方 8 大章 × 24 项细分模块，配置自动记忆，灵活拼装专属深度研报或客户演示底稿。</span>
            </div>
          </div>

          <div class="fhgc-filters">
            <label style="font-size:12px;font-weight:700;">焦点国际城市：
              <select class="fhgc-select" onchange="FinHubGlobalCities.setReportField('globalCityId',this.value)">
                ${state.globalData.cities.map((c) => `<option value="${c.id}" ${c.id === cfg.globalCityId ? 'selected' : ''}>#${c.rank2026} ${esc(c.zh)} (${esc(c.countryZh)})</option>`).join('')}
              </select>
            </label>
            <label style="font-size:12px;font-weight:700;">焦点中国城市：
              <select class="fhgc-select" onchange="FinHubGlobalCities.setReportField('cnCityId',this.value)">
                ${(state.chinaMacro.cities || []).map((c) => `<option value="${c.id}" ${c.id === cfg.cnCityId ? 'selected' : ''}>${esc(c.zh)}</option>`).join('')}
              </select>
            </label>
            <label style="font-size:12px;font-weight:700;">50 城样本范围：
              <select class="fhgc-select" onchange="FinHubGlobalCities.setReportField('regionScope',this.value)">
                <option value="all" ${cfg.regionScope === 'all' ? 'selected' : ''}>全部 50 城</option>
                <option value="sea_sa" ${cfg.regionScope === 'sea_sa' ? 'selected' : ''}>东南亚与南亚高增 (11城)</option>
                <option value="developed" ${cfg.regionScope === 'developed' ? 'selected' : ''}>仅发达经济体 (29城)</option>
                <option value="emerging" ${cfg.regionScope === 'emerging' ? 'selected' : ''}>仅发展中/新兴 (21城)</option>
              </select>
            </label>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <span style="font-size:12px;font-weight:700;">报告内容细项勾选（已选 ${count} / 24 项 · 预计约 ${estPages} 页 / ${estWords.toLocaleString()} 字）</span>
            <div style="display:flex;gap:6px;">
              <button class="fhgc-btn mini" onclick="FinHubGlobalCities.selectAllReportItems(true)">全选 24 项</button>
              <button class="fhgc-btn mini" onclick="FinHubGlobalCities.setReportTemplate('minimal')">恢复极简 8 项</button>
              <button class="fhgc-btn mini" onclick="FinHubGlobalCities.selectAllReportItems(false)">清空</button>
            </div>
          </div>

          <div class="fhgc-check-tree">
            ${REPORT_SCHEMA.map((ch) => `
              <div class="fhgc-check-group">
                <div class="fhgc-check-group-title">
                  <span>${esc(ch.title)}</span>
                  <span style="font-size:10.5px;color:var(--ink-secondary);">${ch.items.filter((i) => activeSet.has(i.id)).length}/${ch.items.length}</span>
                </div>
                ${ch.items.map((it) => `
                  <label class="fhgc-check-item">
                    <input type="checkbox" ${activeSet.has(it.id) ? 'checked' : ''} onchange="FinHubGlobalCities.toggleReportItem('${it.id}', this.checked)" />
                    <span>${esc(it.label)}</span>
                  </label>`).join('')}
              </div>`).join('')}
          </div>
        </div>
        <div class="fhgc-modal-foot">
          <span style="font-size:11.5px;color:var(--ink-secondary);">离线直出，零云端等待 · 杂志 PDF 支持浏览器一键“另存为 PDF”</span>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="fhgc-btn" onclick="FinHubGlobalCities.exportReport('csv')">📊 导出数据表 (.csv)</button>
            <button class="fhgc-btn" onclick="FinHubGlobalCities.exportReport('md')">📝 导出 Markdown (.md)</button>
            <button class="fhgc-btn primary" onclick="FinHubGlobalCities.exportReport('pdf')">🖨 导出杂志排版 PDF / HTML</button>
          </div>
        </div>
      </div>`;
  }

  function getScopedReportCities() {
    const all = state.globalData.cities;
    const sc = state.report.regionScope;
    if (sc === 'sea_sa') return all.filter((c) => c.region === 'sea_sa');
    if (sc === 'developed') return all.filter((c) => c.economyType === 'developed');
    if (sc === 'emerging') return all.filter((c) => c.economyType === 'emerging');
    return all;
  }

  function triggerDownload(filename, content, mime) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    }, 300);
  }

  function buildReportPayload() {
    const items = new Set(getActiveReportItems());
    const cities = getScopedReportCities();
    const glCity = state.globalData.cities.find((c) => c.id === state.report.globalCityId) || state.globalData.cities[0];
    const cnHealth = state.chinaHealth.find((h) => h.id === state.report.cnCityId) || state.chinaHealth[0];
    const cmp = buildTwinComparison(state.report.cnCityId, state.report.globalCityId);
    const tplName = state.report.template === 'full' ? '完整专业研报版' : (state.report.template === 'minimal' ? '极简决策简报版' : '自定义勾选版');
    return { items, cities, glCity, cnHealth, cmp, tplName, dateStr: state.globalData.meta.updatedAt };
  }

  function buildMarkdownReport(p) {
    const has = (id) => p.items.has(id);
    const s = state.globalData.summary;
    const lines = [];
    lines.push(`# 全球 50 城与中国城市宏微观经济分析报告（${p.tplName}）`);
    lines.push(`> 基准时间轴：2016–2026E ｜ 焦点对照：${p.cmp?.cn.zh || ''} ↔ ${p.glCity.zh} ｜ 生成日期：${p.dateStr} ｜ FinHub DAVYLAB\n`);

    if (has('c1_kpi') || has('c1_spread') || has('c1_quadrant')) {
      lines.push('## 一、执行摘要与全球格局总览');
      if (has('c1_kpi')) {
        lines.push(`- **50 城经济总盘**：2016 年 ${fmtUsdBn(s.totalGdp2016UsdBn)} → 2026E ${fmtUsdBn(s.totalGdp2026UsdBn)}（10 年 CAGR ${s.totalGdpCagr10y}%）`);
      }
      if (has('c1_spread')) {
        lines.push(`- **发达 vs 新兴剪刀差**：新兴 21 城十年均值 CAGR **${s.avgCagrEm}%** vs 发达 29 城 **${s.avgCagrDev}%**（增速差 +${s.cagrSpreadEmVsDev} pct）；中位年龄差 **${r1(s.avgAgeDev - s.avgAgeEm)} 岁**。`);
      }
      if (has('c1_quadrant')) {
        lines.push(`- **四象限结构**：高收入跃升极（旧金山/西雅图/奥斯汀/新加坡/都柏林）、新兴高增引擎（班加罗尔/河内/胡志明/雅加达/槟城/金奈）、成熟稳健核心（纽约/东京/伦敦/巴黎/慕尼黑）、转型瓶颈观察（约翰内斯堡/曼谷等）。`);
      }
      lines.push('');
    }

    if (has('c2_top_gdp') || has('c2_top_cagr') || has('c2_micro_cost')) {
      lines.push(`## 二、全球样本城市核心数据（当前范围：${p.cities.length} 城）`);
      if (has('c2_top_gdp')) {
        lines.push('### 2026E GDP 前 12 城');
        lines.push('| 位次 | 城市 | 国家 | 类型 | 2026E GDP | 10Y CAGR | 人均 GDP | 房价收入比 |');
        lines.push('|---:|---|---|---|---:|---:|---:|---:|');
        [...p.cities].sort((a, b) => b.gdpUsd[10] - a.gdpUsd[10]).slice(0, 12).forEach((c) => {
          lines.push(`| #${c.rank2026} | ${c.zh} | ${c.countryZh} | ${c.economyType === 'developed' ? '发达' : '新兴'} | ${fmtUsdBn(c.gdpUsd[10])} | ${c.gdpCagr10y}% | ${fmtUsdInt(c.pcUsd[10])} | ${c.micro.priceToIncome}× |`);
        });
        lines.push('');
      }
      if (has('c2_top_cagr')) {
        lines.push('### 2016–2026E 十年复合增速领跑 Top 10');
        lines.push('| 城市 | 国家 | 2016 GDP | 2026E GDP | 10Y CAGR | 2026E 增速 | 中位年龄 |');
        lines.push('|---|---|---:|---:|---:|---:|---:|');
        [...p.cities].sort((a, b) => b.gdpCagr10y - a.gdpCagr10y).slice(0, 10).forEach((c) => {
          lines.push(`| ${c.zh} | ${c.countryZh} | ${fmtUsdBn(c.gdpUsd[0])} | ${fmtUsdBn(c.gdpUsd[10])} | **${c.gdpCagr10y}%** | ${c.gdpGrowth[10]}% | ${c.demographics.medianAge} 岁 |`);
        });
        lines.push('');
      }
      if (has('c2_micro_cost')) {
        lines.push('### 微观居住友好度 Top 10（房价收入比最低）');
        lines.push('| 城市 | 中位年薪 | 房价收入比 | 房租占比 | 生活成本(NY=100) | 失业率 |');
        lines.push('|---|---:|---:|---:|---:|---:|');
        [...p.cities].sort((a, b) => a.micro.priceToIncome - b.micro.priceToIncome).slice(0, 10).forEach((c) => {
          lines.push(`| ${c.zh} | ${fmtUsdInt(c.micro.medianWageUsd)} | ${c.micro.priceToIncome}× | ${c.micro.rentBurdenPct}% | ${c.micro.costOfLivingIndex} | ${c.micro.unemploymentPct}% |`);
        });
        lines.push('');
      }
    }

    if (has('c3_series') || has('c3_industry') || has('c3_swot')) {
      const c = p.glCity;
      lines.push(`## 三、焦点国际城市深度经济档案：${c.zh}（${c.countryZh}）`);
      lines.push(`> ${c.dossier.keyword} ｜ 2026 位次 #${c.rank2026} ｜ 2026E GDP ${fmtUsdBn(c.gdpUsd[10])} ｜ 人均 ${fmtUsdInt(c.pcUsd[10])} ｜ 10Y CAGR ${c.gdpCagr10y}%\n`);
      if (has('c3_series')) {
        lines.push('| 年份 | ' + state.globalData.yearLabels.join(' | ') + ' |');
        lines.push('|---|' + state.globalData.yearLabels.map(() => '---:').join('|') + '|');
        lines.push('| GDP ($B) | ' + c.gdpUsd.join(' | ') + ' |');
        lines.push('| 实际增速(%) | ' + c.gdpGrowth.join(' | ') + ' |\n');
      }
      if (has('c3_industry')) {
        lines.push(`- **产业变迁**：2016（一产 ${c.industry2016.primary}% / 二产 ${c.industry2016.secondary}% / 三产 ${c.industry2016.tertiary}%）→ 2026E（${c.industry2026.primary}% / ${c.industry2026.secondary}% / ${c.industry2026.tertiary}%）`);
        lines.push(`- **支柱产业**：${c.pillars.join('、')}`);
        lines.push(`- **微观体感**：中位年薪 ${fmtUsdInt(c.micro.medianWageUsd)}、房价收入比 ${c.micro.priceToIncome}×、R&D 强度 ${c.competitiveness.rdPct}%\n`);
      }
      if (has('c3_swot')) {
        lines.push('- **核心优势**：' + c.dossier.strengths.join('；'));
        lines.push('- **结构短板**：' + c.dossier.risks.join('；'));
        lines.push('- **2026–2030 预测**：' + c.dossier.outlook);
        lines.push('- **普通人观察**：' + c.dossier.citizenTips.join('；') + '\n');
      }
    }

    if (has('c4_five_trends') || has('c4_momentum') || has('c4_sea_focus')) {
      lines.push('## 四、世界城市 2026–2030 发展趋势与预测');
      if (has('c4_five_trends')) {
        state.globalData.trends2026_2030.forEach((t, i) => {
          lines.push(`### ${i + 1}. ${t.title}（${t.metricLabel}：${t.metricValue}）`);
          lines.push(`${t.finding}\n- **中国启示**：${t.implicationCn}\n`);
        });
      }
      if (has('c4_momentum')) {
        lines.push('### 2026–2030 四因子动能预测 Top 10');
        lines.push('| 城市 | 动能分 | 预测区间 (年化) | 增速因子 | 人口因子 | 研发因子 | FDI因子 |');
        lines.push('|---|---:|---|---:|---:|---:|---:|');
        [...state.globalData.cities].sort((a, b) => b.forecast.momentumScore - a.forecast.momentumScore).slice(0, 10).forEach((c) => {
          lines.push(`| ${c.zh} | **${c.forecast.momentumScore}** | ${c.forecast.cagr2026_2030Low}%–${c.forecast.cagr2026_2030High}% | ${c.forecast.factors.cagr} | ${c.forecast.factors.demographic} | ${c.forecast.factors.innovation} | ${c.forecast.factors.fdi} |`);
        });
        lines.push('');
      }
      if (has('c4_sea_focus')) {
        lines.push('### 亚洲高增长带专题（胡志明/河内/雅加达/槟城/班加罗尔）');
        ['ho_chi_minh', 'hanoi', 'jakarta', 'penang', 'bengaluru'].forEach((id) => {
          const c = state.globalData.cities.find((x) => x.id === id);
          if (c) lines.push(`- **${c.zh}**（${c.countryZh}）：2026E ${fmtUsdBn(c.gdpUsd[10])}，10Y CAGR ${c.gdpCagr10y}%，中位龄 ${c.demographics.medianAge} 岁 — ${c.dossier.outlook}`);
        });
        lines.push('');
      }
    }

    if (has('c5_model') || has('c5_ranking') || has('c5_focus_health')) {
      lines.push('## 五、中国 36 城发展健康度量化测评');
      if (has('c5_model')) {
        lines.push(state.globalData.chinaHealthModel.methodologyZh);
        state.globalData.chinaHealthModel.dimensions.forEach((d) => {
          lines.push(`- **${d.labelZh} (${d.weight}%)**：${d.formulaZh}`);
        });
        lines.push('');
      }
      if (has('c5_focus_health') && p.cnHealth) {
        const h = p.cnHealth;
        lines.push(`### 焦点城市体检：${h.zh}（第 #${h.rank} 名 · ${h.totalScore} 分 · ${h.grade} 级 · ${h.statusZh}）`);
        lines.push(`- 六维得分：增长 ${h.dimensions.growth} / 产业 ${h.dimensions.industry} / 人口 ${h.dimensions.population} / 收入居住 ${h.dimensions.incomeLiving} / 开放 ${h.dimensions.openness} / 抗周期 ${h.dimensions.resilience}`);
        lines.push(`- 优势：${h.topStrengths.join('、')} ｜ 预警：${h.watchPoints.join('、')}\n`);
      }
      if (has('c5_ranking')) {
        lines.push('### 中国 36 城健康度总榜（Top 15）');
        lines.push('| 排名 | 城市 | 总分 | 评级 | 10Y本币增速 | 估算房价收入比 | 突出优势 |');
        lines.push('|---:|---|---:|---|---:|---:|---|');
        state.chinaHealth.slice(0, 15).forEach((h) => {
          lines.push(`| #${h.rank} | ${h.zh} | **${h.totalScore}** | ${h.grade} | ${h.cagrCny10y}% | ${h.estPriceToIncome}× | ${h.topStrengths[0]} |`);
        });
        lines.push('');
      }
    }

    if ((has('c6_metrics') || has('c6_industry_gap') || has('c6_opps')) && p.cmp) {
      const cmp = p.cmp;
      lines.push(`## 六、中外双城对标与产业机会：${cmp.cn.zh} ↔ ${cmp.gl.zh}`);
      if (has('c6_metrics')) {
        lines.push(`| 维度 | ${cmp.cn.zh} | ${cmp.gl.zh} (${cmp.gl.countryZh}) |`);
        lines.push('|---|---:|---:|');
        lines.push(`| GDP 总量 | ${fmtUsdBn(cmp.cn.gdpUsd)} | ${fmtUsdBn(cmp.gl.gdpUsd)} |`);
        lines.push(`| 人均 GDP | ${fmtUsdInt(cmp.cn.pcUsd)} | ${fmtUsdInt(cmp.gl.pcUsd)} |`);
        lines.push(`| 10Y CAGR | ${cmp.cn.cagr10y}% | ${cmp.gl.cagr10y}% |`);
        lines.push(`| 二产/三产 | ${cmp.cn.sec}% / ${cmp.cn.tert}% | ${cmp.gl.sec}% / ${cmp.gl.tert}% |`);
        lines.push(`| 房价收入比 | ${cmp.cn.pti}× | ${cmp.gl.pti}× |\n`);
      }
      if (has('c6_industry_gap')) lines.push(`- **产业结构诊断**：${cmp.industryCompare}\n`);
      if (has('c6_opps')) {
        lines.push('### 可落地产业机会');
        cmp.opportunities.forEach((o) => lines.push(`- ${o}`));
        lines.push('');
      }
    }

    if (has('c7_twin_tips') || has('c7_four_pillars') || has('c7_checklist')) {
      lines.push('## 七、普通人的宏观与微观理性行动指南');
      if (has('c7_twin_tips') && p.cmp) {
        const op = p.cmp.ordinaryPerson;
        lines.push(`### 针对 ${p.cmp.cn.zh} ↔ ${p.cmp.gl.zh} 的专属行动建议`);
        lines.push(`- **职业与技能**：${op.career}`);
        lines.push(`- **地域与资产**：${op.asset}`);
        lines.push(`- **务实机会**：${op.sideBusiness}`);
        lines.push(`- **避坑底线**：${op.avoid}\n`);
      }
      if (has('c7_four_pillars')) {
        state.globalData.ordinaryPersonFramework.pillars.forEach((pl) => {
          lines.push(`### ${pl.title}（${pl.tag}）`);
          pl.points.forEach((pt) => lines.push(`- ${pt}`));
          lines.push('');
        });
      }
      if (has('c7_checklist')) {
        lines.push('### 个人年度宏观财务自检清单');
        lines.push('- [ ] 家庭应急流动性是否覆盖至少 12 个月刚性开支');
        lines.push('- [ ] 单一房产/单一行业风险敞口是否控制在可承受范围内');
        lines.push('- [ ] 核心职业技能是否已结合 AI 工作流或具备跨区域可迁移性');
        lines.push('- [ ] 是否避免参与高息非持牌跨境资金盘与盲目高杠杆置业\n');
      }
    }

    if (has('c8_sources') || has('c8_formulas') || has('c8_disclaimer')) {
      lines.push('## 八、数据口径与方法论说明');
      if (has('c8_sources')) lines.push(`- **数据基准**：${state.globalData.meta.dataNoteZh}`);
      if (has('c8_formulas')) lines.push('- **模型参数**：全球动能分 = 35% 10Y CAGR + 25% 人口青年红利 + 20% 研发强度 + 20% FDI；中国健康度 = 20% 增长 + 20% 产业 + 18% 人口 + 16% 收入居住 + 14% 开放 + 12% 抗周期。');
      if (has('c8_disclaimer')) lines.push('- **客观声明**：本报告由 FinHub 数据引擎基于公开宏微观面板自动汇编，力求理性客观，不构成任何具体投资、置业或移民承诺。');
    }

    return lines.join('\n');
  }

  function buildEditorialHtmlReport(p) {
    const md = buildMarkdownReport(p);
    // Clean structured editorial HTML with embedded vector SVG chart for focus city + @media print rules
    const hasChart = p.items.has('c3_series');
    const chartSvg = hasChart ? buildCitySeriesSvg(p.glCity) : '';

    // Lightweight deterministic Markdown -> Editorial HTML converter for our controlled report output
    const htmlBlocks = md.split('\n\n').map((block) => {
      const lines = block.split('\n').filter(Boolean);
      if (!lines.length) return '';
      if (lines[0].startsWith('# ')) {
        return `<div class="masthead"><h1>${esc(lines[0].slice(2))}</h1>${lines[1] ? `<p class="meta">${esc(lines[1].replace(/^>\s*/, ''))}</p>` : ''}</div>`;
      }
      if (lines[0].startsWith('## ')) {
        const rest = lines.slice(1).map((l) => `<p>${esc(l.replace(/^>\s*/, ''))}</p>`).join('');
        return `<h2>${esc(lines[0].slice(3))}</h2>${rest}`;
      }
      if (lines[0].startsWith('### ')) {
        const head = `<h3>${esc(lines[0].slice(4))}</h3>`;
        const rest = lines.slice(1);
        if (!rest.length) return head;
        if (rest[0].startsWith('|')) return head + renderMdTable(rest);
        if (rest[0].startsWith('- ')) return head + `<ul>${rest.map((l) => `<li>${formatBold(l.slice(2))}</li>`).join('')}</ul>`;
        return head + rest.map((l) => `<p>${formatBold(l)}</p>`).join('');
      }
      if (lines[0].startsWith('|')) return renderMdTable(lines);
      if (lines[0].startsWith('- ')) {
        return `<ul>${lines.map((l) => `<li>${formatBold(l.slice(2))}</li>`).join('')}</ul>`;
      }
      return lines.map((l) => `<p>${formatBold(l.replace(/^>\s*/, ''))}</p>`).join('');
    }).join('\n');

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="utf-8"/>
<title>FinHub 宏微观经济分析报告 - ${esc(p.glCity.zh)} & ${esc(p.cmp?.cn.zh || '')}</title>
<style>
  @page { size: A4; margin: 16mm 15mm; }
  body { font-family: "Noto Serif SC", "Songti SC", "PingFang SC", Georgia, serif; color: #1A1918; background: #FAF8F4; margin: 0; padding: 28px; line-height: 1.72; font-size: 13.5px; }
  .sheet { max-width: 820px; margin: 0 auto; background: #FFF; padding: 36px 42px; border: 1px solid #DDD7CC; box-shadow: 0 12px 32px rgba(0,0,0,0.06); }
  .toolbar { max-width: 820px; margin: 0 auto 14px; display: flex; justify-content: space-between; align-items: center; font-family: -apple-system, sans-serif; }
  .toolbar button { background: #1A1918; color: #FAF8F4; border: none; padding: 8px 16px; border-radius: 4px; font-weight: 700; cursor: pointer; }
  .masthead { border-top: 3px solid #1A1918; border-bottom: 1px solid #C8B898; padding: 16px 0 14px; margin-bottom: 20px; }
  .masthead h1 { font-size: 24px; margin: 0 0 6px; line-height: 1.3; }
  .masthead .meta { font-family: -apple-system, sans-serif; font-size: 11.5px; color: #6B655D; margin: 0; }
  h2 { font-size: 16.5px; border-bottom: 1px solid #1A1918; padding-bottom: 5px; margin: 24px 0 10px; page-break-after: avoid; }
  h3 { font-size: 14px; color: #8C6322; margin: 14px 0 6px; page-break-after: avoid; }
  p { margin: 6px 0; }
  ul { margin: 6px 0 10px; padding-left: 20px; }
  li { margin-bottom: 4px; }
  table { width: 100%; border-collapse: collapse; margin: 10px 0 14px; font-family: -apple-system, sans-serif; font-size: 11.5px; font-variant-numeric: tabular-nums; page-break-inside: avoid; }
  th { background: #F4F0E8; text-align: left; padding: 6px 8px; border-top: 1.5px solid #1A1918; border-bottom: 1px solid #1A1918; }
  td { padding: 6px 8px; border-bottom: 1px solid #E6E0D6; }
  .chart-box { border: 1px solid #E6E0D6; padding: 12px; margin: 12px 0; background: #FCFBF8; page-break-inside: avoid; }
  @media print {
    body { background: #FFF; padding: 0; }
    .toolbar { display: none; }
    .sheet { box-shadow: none; border: none; padding: 0; max-width: 100%; }
  }
</style>
</head>
<body>
  <div class="toolbar">
    <span style="font-size:12px;color:#5F5A52;">FinHub 出版级杂志研报预览 · 已选 ${p.items.size} / 24 细项</span>
    <button onclick="window.print()">🖨 打印 / 另存为 PDF</button>
  </div>
  <div class="sheet">
    ${htmlBlocks}
    ${hasChart ? `<div class="chart-box"><div style="font-size:12px;font-weight:700;margin-bottom:6px;">附图：${esc(p.glCity.zh)} 2016–2026E 名义 GDP 与实际增速曲线</div>${chartSvg}</div>` : ''}
  </div>
</body>
</html>`;
  }

  function formatBold(text) {
    return esc(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  function renderMdTable(lines) {
    const cleanRow = (r) => r.trim().replace(/^\||\|$/g, '').split('|').map((c) => c.trim());
    const header = cleanRow(lines[0]);
    const body = lines.slice(2).map(cleanRow);
    return `<table><thead><tr>${header.map((h) => `<th>${formatBold(h)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${formatBold(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  }

  function exportReport(format) {
    const p = buildReportPayload();
    if (!p.items.size) {
      alert('请至少勾选 1 项报告导出内容。');
      return;
    }
    const baseName = `FinHub-GlobalCities-${p.glCity.id}-${p.cmp?.cn.id || 'cn'}-${state.report.template}`;
    if (format === 'md') {
      const md = buildMarkdownReport(p);
      triggerDownload(`${baseName}.md`, md, 'text/markdown;charset=utf-8');
    } else if (format === 'csv') {
      const header = ['Rank2026', 'CityZh', 'CityEn', 'Country', 'EconomyType', 'WorldTier', 'GaWC', 'GDP2016_USD_B', 'GDP2026E_USD_B', 'CAGR_10Y_Pct', 'Growth2026E_Pct', 'PerCapita2026E_USD', 'Pop2026E_Wan', 'PopChg10Y_Pct', 'MedianAge', 'RD_Pct', 'MedianWage_USD', 'PriceToIncome', 'MomentumScore'];
      const rows = p.cities.map((c) => [
        c.rank2026, c.zh, c.en, c.countryZh, c.economyType, c.worldTier, c.gawc,
        c.gdpUsd[0], c.gdpUsd[10], c.gdpCagr10y, c.gdpGrowth[10], c.pcUsd[10],
        c.popWan[10], c.popChg10yPct, c.demographics.medianAge, c.competitiveness.rdPct,
        c.micro.medianWageUsd, c.micro.priceToIncome, c.forecast.momentumScore
      ].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(','));
      const csv = '\uFEFF' + [header.join(','), ...rows].join('\n');
      triggerDownload(`${baseName}.csv`, csv, 'text/csv;charset=utf-8');
    } else {
      const html = buildEditorialHtmlReport(p);
      const win = window.open('', '_blank');
      if (win) {
        win.document.open();
        win.document.write(html);
        win.document.close();
      } else {
        triggerDownload(`${baseName}.html`, html, 'text/html;charset=utf-8');
      }
    }
  }

  // ==================== PUBLIC CONTROLLER ====================
  window.FinHubGlobalCities = {
    init() {
      ensureLoaded().then((ok) => { if (ok) render(); });
    },
    render,
    setTab(tab) {
      state.activeTab = tab;
      render();
    },
    setFilter(key, val) {
      state[key] = val;
      render();
    },
    setTrendView(v) {
      state.trendView = v;
      render();
    },
    openDossier(cityId) {
      state.selectedGlobalId = cityId;
      state.activeTab = 'dossier';
      render();
    },
    selectGlobalCity(cityId, stayInTab) {
      state.selectedGlobalId = cityId;
      if (!stayInTab && state.activeTab !== 'benchmark') state.activeTab = 'dossier';
      render();
    },
    selectCnCity(cnId) {
      state.selectedCnId = cnId;
      render();
    },
    selectTwinPair(cnId, globalId) {
      state.selectedCnId = cnId;
      state.selectedGlobalId = globalId;
      state.activeTab = 'benchmark';
      render();
    },
    jumpToBenchmarkWithGlobal(globalId) {
      state.selectedGlobalId = globalId;
      const gl = state.globalData?.cities?.find((c) => c.id === globalId);
      if (gl?.cnBenchmarks?.[0]) state.selectedCnId = gl.cnBenchmarks[0];
      state.activeTab = 'benchmark';
      render();
    },
    openPoster,
    openCityPoster,
    renderPosterControls,
    updatePosterField,
    drawPosterCanvas,
    drawHubBlock,
    getPosterFilenameSlug,
    openReportStudio,
    closeReportStudio,
    setReportTemplate(tpl) {
      state.report.template = tpl;
      if (tpl === 'full') state.report.selectedItems = [...ALL_ITEM_IDS];
      else if (tpl === 'minimal') state.report.selectedItems = [...MINIMAL_ITEM_IDS];
      saveReportConfig();
      renderReportModalContent();
    },
    setReportField(key, val) {
      state.report[key] = val;
      saveReportConfig();
      renderReportModalContent();
    },
    toggleReportItem(itemId, checked) {
      const set = new Set(getActiveReportItems());
      if (checked) set.add(itemId); else set.delete(itemId);
      state.report.template = 'custom';
      state.report.selectedItems = ALL_ITEM_IDS.filter((id) => set.has(id));
      saveReportConfig();
      renderReportModalContent();
    },
    selectAllReportItems(flag) {
      state.report.template = flag ? 'full' : 'custom';
      state.report.selectedItems = flag ? [...ALL_ITEM_IDS] : [];
      saveReportConfig();
      renderReportModalContent();
    },
    exportReport
  };
})();
