/* ==========================================================================
   FinHub Global 50 Cities Economy, China Health Index, Twin-City Benchmark,
   Single-City Poster Studio & Custom Macro/Micro Report Export Engine
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_REPORT_KEY = 'finhub_gc_report_cfg_v1';
  let isSearchComposing = false;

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
    tableExpanded: false,  // default collapsed so 50 rows don't flood the page

    selectedGlobalId: 'ho_chi_minh',
    selectedCnId: 'shenzhen',
    trendView: 'top',      // top | watch
    twinChartMode: 'gdp',  // gdp | perCapita | growth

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
    const resaleSqm = reCity?.price5y?.currentResale
      || (Array.isArray(reCity?.price5y?.resalePrice) ? reCity.price5y.resalePrice[reCity.price5y.resalePrice.length - 1] : null);
    const tierStr = cnCity.tier || '';
    const isStrictTier1 = !tierStr.includes('新一线') && /一线|特区|香港|澳门/.test(tierStr);
    if (reCity && Number.isFinite(reCity.priceToIncome)) {
      estPti = reCity.priceToIncome;
    } else if (Number.isFinite(resaleSqm) && resaleSqm > 0) {
      const pcCny = (cnCity.pcCny?.[cnCity.pcCny.length - 1] || 12) * 10000;
      estPti = clamp((resaleSqm * 90) / Math.max(110000, pcCny * 0.88), 6.5, 32);
    } else if (isStrictTier1) {
      estPti = 22.0;
    } else if (/新一线|省会/.test(tierStr)) {
      estPti = 11.8;
    } else {
      estPti = 9.0;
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
    const glPti = glCity.micro?.priceToIncome ?? 12;
    const cnPti = cnHealth?.estPriceToIncome ?? 12;
    const glAge = glCity.demographics?.medianAge ?? 36;
    const glRd = glCity.competitiveness?.rdPct ?? 1.5;
    const glWage = glCity.micro?.medianWageUsd ?? 20000;
    const glCol = glCity.micro?.costOfLivingIndex ?? 60;
    const cnListed = cnCity.listed?.total ?? 0;
    const cnPriv = cnCity.ownership?.privatePct ?? 50;
    const reMatch = (state.reChina?.cities || []).find((x) => x.id === cnCity.id) || null;

    // Data-driven contextual diagnosis (zero generic filler for any 36 x 50 pair)
    const dynOpps = [];
    if (glRd >= 4.0) {
      dynOpps.push(`高研发密度对标：${glCity.zh}研发投入达 ${glRd}%（锚定${glCity.pillars?.[0] || '前沿科创'}），${cnCity.zh}可聚焦工业软件、高端元器件与专利国产替代以抬升毛利`);
    } else if (glCity.economyType === 'emerging' && glAge <= 33) {
      dynOpps.push(`年轻市场出海增量：${glCity.zh}中位年龄仅 ${glAge} 岁、10 年增速 ${glCity.gdpCagr10y}%，适合${cnCity.zh}优势制造与消费品牌输出供应链及本地化渠道`);
    } else {
      dynOpps.push(`错位互补机会：依托${cnCity.zh}「${cnCity.geo?.pillars?.[0] || '支柱产业'}」制造效率，切入${glCity.zh}「${glCity.pillars?.[0] || '现代服务'}」高附加值协同环节`);
    }
    if (glAge >= 43) {
      dynOpps.push(`老龄化先导周期镜鉴：${glCity.zh}中位年龄已达 ${glAge} 岁，可提前 10 年把其验证成熟的银发康养、医疗器械与高质价比存量服务模式引入${cnCity.zh}`);
    } else {
      dynOpps.push(`AI 与数字效率放大：将${cnCity.zh}完整产业链（${cnListed} 家上市集群）与 AI 质检、跨境数字营销结合，拉高单位人力产值`);
    }
    if (glPti >= 16) {
      dynOpps.push(`居住成本剪刀差红利：${glCity.zh}房价收入比高达 ${glPti}×（青年置业承压），${cnPti < glPti ? `${cnCity.zh}约 ${cnPti}× 的相对可控居住成本恰是争夺高端研发人才的核心护城河` : '两地均需重视保障房/租购并举对青年留存的托底作用'}`);
    } else {
      dynOpps.push(`低制度/居住成本启示：${glCity.zh}房价收入比控制在 ${glPti}×、营商评分 ${glCity.competitiveness?.taxBizScore || 80}，提示${cnCity.zh}以低生活门槛与产业配套留住青年工程师`);
    }

    return {
      title: preset?.title || `${cnCity.zh} ↔ ${glCity.zh}｜中外双城宏微观对照`,
      isPreset: Boolean(preset),
      cnRaw: cnCity,
      glRaw: glCity,
      reMatch,
      cn: {
        id: cnCity.id, zh: cnCity.zh, tier: cnCity.tier, beltZh: cnCity.geo?.beltZh || '',
        gdpUsd: cnGdp, pcUsd: cnPc,
        cagr10y: cnHealth?.cagrUsd10y ?? 0, popWan: cnHealth?.popEndWan ?? 0,
        popChg10yPct: cnHealth?.popChg10yPct ?? 0, sec: cnSec, tert: cnTert,
        pti: cnPti, healthScore: cnHealth?.totalScore ?? 70,
        healthGrade: cnHealth?.grade ?? 'B+', pillars: cnCity.geo?.pillars || [],
        ownership: cnCity.ownership || { privatePct: 50, soePct: 30, foreignPct: 15, otherPct: 5 },
        composition: cnCity.composition || { consumption: 50, investment: 40, netExport: 10 },
        listed: cnCity.listed || { total: 0, aShare: 0, hkShare: 0, usShare: 0, topListed: [] },
        entitiesWan: cnCity.enterprises?.totalEntitiesWan || 0
      },
      gl: {
        id: glCity.id, zh: glCity.zh, countryZh: glCity.countryZh, economyType: glCity.economyType,
        gawc: glCity.gawc, gdpUsd: glGdp, pcUsd: glPc, cagr10y: glCity.gdpCagr10y,
        popWan: glCity.popWan?.[glCity.popWan.length - 1] || 0, popChg10yPct: glCity.popChg10yPct,
        sec: glSec, tert: glTert, pti: glPti,
        wage: glWage, rdPct: glRd, hqCount: glCity.competitiveness?.hqCount ?? 0,
        fdiScore: glCity.competitiveness?.fdiScore ?? 75, taxBizScore: glCity.competitiveness?.taxBizScore ?? 80,
        collegePct: glCity.demographics?.collegePct ?? 45, expatPct: glCity.demographics?.expatPct ?? 10,
        colIndex: glCol, unempPct: glCity.micro?.unemploymentPct ?? 4,
        rentBurdenPct: glCity.micro?.rentBurdenPct ?? 30,
        forecastLow: glCity.forecast?.cagr2026_2030Low ?? 2.0,
        forecastHigh: glCity.forecast?.cagr2026_2030High ?? 3.0,
        keyword: glCity.dossier?.keyword || '',
        medianAge: glAge, momentum: glCity.forecast?.momentumScore ?? 70,
        pillars: glCity.pillars || []
      },
      pcRatio,
      industryCompare: preset?.industryCompare || (
        `${cnCity.zh}二产 ${cnSec}% / 三产 ${cnTert}%（境内外上市 ${cnListed} 家、民企占比 ${cnPriv}%），主导赛道「${(cnCity.geo?.pillars || []).slice(0, 3).join('、')}」；` +
        `对标${glCity.zh}（${glCity.countryZh}，${glCity.economyType === 'developed' ? '发达经济体' : '新兴高增'}）二产 ${glSec}% / 三产 ${glTert}%（研发强度 ${glRd}%、跨国总部 ${glCity.competitiveness?.hqCount || 0} 家），支柱为「${(glCity.pillars || []).slice(0, 3).join('、')}」。` +
        (glPc > cnPc
          ? `${cnCity.zh}人均 GDP 约为${glCity.zh}的 ${pcRatio}%，${cnSec > glSec ? '制造规模与基建效率占优，研发密度与品牌溢价具追赶空间' : '高端服务与研发转化正处在跃迁窗口'}。`
          : `${cnCity.zh}人均产值与工业配套已领先${glCity.zh}，具备向其所在区域反向输出装备、品牌与数字化运营的先发优势。`)
      ),
      opportunities: preset?.opportunities || dynOpps,
      ordinaryPerson: preset?.ordinaryPerson || {
        career: glRd >= 4.0
          ? `对照${glCity.zh}（研发 ${glRd}%、中位年薪 ${fmtUsdInt(glWage)}），优先向 AI 工程、精密装备、芯片/医药研发或跨国技术服务迁移，远离纯重复岗位。`
          : (glCity.economyType === 'emerging'
            ? `对照${glCity.zh}（中位年龄 ${glAge} 岁、10 年增速 ${glCity.gdpCagr10y}%），跨境供应链、外语商拓与海外电商操盘能直接分享新兴增长红利。`
            : `对照${glCity.zh}（三产占比 ${glTert}%、中位薪 ${fmtUsdInt(glWage)}），尽早转向高粘性专业服务、合规顾问或 AI 提效复合岗。`),
        asset: glPti >= 16
          ? `高房价警示：${glCity.zh}房价收入比高达 ${glPti}×（物价指数 ${glCol}），严重透支青年现金流；在${cnCity.zh}（约 ${cnPti}×）同样严控单一房产杠杆，重视流动性与跨市场分散。`
          : `参照两地房价收入比（${cnCity.zh} ${cnPti}× vs ${glCity.zh} ${glPti}×），善用可控居住成本提高家庭可投资净资产比例，配置现金垫+稳健生息资产。`,
        sideBusiness: glAge >= 43
          ? `提前卡位“存量刚需”：参考${glCity.zh}老龄化周期，切入银发适老服务、宠物健康、情绪消费或面向${cnCity.zh}中小企业的 AI 降本服务。`
          : `围绕${cnCity.zh}产业带与${glCity.zh}市场差，切入轻资产外贸选品、AI 多语种内容运营或垂直行业技术咨询。`,
        avoid: glPti >= 16 || glAge >= 43
          ? `吸取高房价/老龄化都市教训：绝不用高增长期的高负债习惯应对存量精细化周期，远离高息非正规理财与盲目跟风置业。`
          : `理性穿透高增速叙事：任何海外市场均伴随汇率与合规成本，未经小单闭环验证切忌重金建厂或合伙开实体店。`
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

  // ==================== STRICT 2x2 EQUAL-SIZE QUADRANT MATRIX ====================
  function buildCityQuadrantMatrix(cities) {
    const boxes = [
      {
        key: 'emerging_boom', cls: 'q-em-boom',
        pos: '左上象限 · 人均 < $3.5万 × 10年 CAGR ≥ 4.5%',
        title: '🟡 新兴高增引擎（供应链与年轻人口红利）',
        desc: '承接制造转移与内需爆发，过去十年增速领跑全球，重在把握出海增量与本土合规。'
      },
      {
        key: 'innovation_surge', cls: 'q-hi-surge',
        pos: '右上象限 · 人均 ≥ $3.5万 × 10年 CAGR ≥ 4.5%',
        title: '🟢 高收入跃升极（AI 科创 / 财富总部赢家）',
        desc: '既已跨入高收入门槛又维持高复合增速，靠 AI 算力、研发壁垒或低税枢纽虹吸全球资本。'
      },
      {
        key: 'bottleneck_watch', cls: 'q-watch',
        pos: '左下象限 · 人均 < $3.5万 × 10年 CAGR < 4.5%',
        title: '🔴 转型瓶颈观察（警惕基建 / 老龄化 / 周期约束）',
        desc: '尚未进入高收入梯队但增速放缓，反映电力基建、老龄化或汇率通胀对增长的刚性拖累。'
      },
      {
        key: 'mature_steady', cls: 'q-mature',
        pos: '右下象限 · 人均 ≥ $3.5万 × 10年 CAGR < 4.5%',
        title: '🔵 成熟稳健核心（存量高附加值与资产沉淀）',
        desc: '发达经济体传统金融与精密制造枢纽，增速温和但定价权、法治与品牌溢价深厚。'
      }
    ];
    return `
      <div class="fhgc-quad-shell">
        <div class="fhgc-quad-axis-y">▲ 纵轴上方：2016–2026E 十年高复合增速（CAGR ≥ 4.5%）</div>
        <div class="fhgc-quad-axis-x">
          <span>◀ 横轴左侧：发展中 / 追赶梯队（人均 GDP &lt; $3.5万）</span>
          <span>横轴右侧：发达高收入梯队（人均 GDP ≥ $3.5万）▶</span>
        </div>
        <div class="fhgc-quad-grid">
          ${boxes.map((b) => {
            const list = cities.filter((c) => c.quadrant === b.key).sort((a, d) => d.gdpCagr10y - a.gdpCagr10y);
            return `
              <div class="fhgc-quad-box ${b.cls}">
                <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                  <div>
                    <div style="font-size:10.5px;font-weight:700;color:var(--ink-secondary);margin-bottom:2px;">${b.pos}</div>
                    <div class="fhgc-quad-title">${b.title}</div>
                    <div class="fhgc-quad-desc">${b.desc}</div>
                  </div>
                  <span class="fhgc-tag" style="white-space:nowrap;">${list.length} 城</span>
                </div>
                <div class="fhgc-quad-pills">
                  ${list.map((c) => `
                    <button class="fhgc-city-pill ${c.id === state.selectedGlobalId ? 'active' : ''}" title="${esc(c.zh)} (${esc(c.countryZh)})｜2026E GDP ${fmtUsdBn(c.gdpUsd[10])}｜人均 ${fmtUsdInt(c.pcUsd[10])}｜10Y CAGR ${c.gdpCagr10y}%" onclick="FinHubGlobalCities.openDossier('${c.id}')">
                      <strong>${esc(c.zh)}</strong>
                      <span class="c-meta">${c.gdpCagr10y}% · $${Math.round(c.pcUsd[10] / 1000)}k</span>
                    </button>`).join('') || '<span style="font-size:11.5px;color:var(--ink-secondary);">当前筛选条件下暂无城市</span>'}
                </div>
              </div>`;
          }).join('')}
        </div>
        <div class="fhgc-quad-axis-y">▼ 纵轴下方：2016–2026E 十年温和或低速增长（CAGR &lt; 4.5%）· 点击任意城市胶囊直达独立经济档案</div>
      </div>`;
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

    const hasSearch = Boolean(state.query.trim());
    const hasNarrowFilter = state.economyType !== 'all' || state.worldTier !== 'all' || state.region !== 'all';
    const showTable = state.tableExpanded || hasSearch || hasNarrowFilter;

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

      <div class="fhgc-filters" style="gap:10px;padding:12px 14px;border-left:3px solid var(--accent-gold,#A17A38);">
        <div style="display:flex;align-items:center;gap:8px;flex:1;min-width:240px;">
          <span style="font-size:13px;font-weight:700;white-space:nowrap;">🔍 速查全球 50 城</span>
          <input id="fhgc-city-search" class="fhgc-input" style="flex:1;width:auto;min-width:180px;padding:7px 11px;font-size:12.5px;" type="text"
            placeholder="输入城市、国家或产业（如：胡志明、雅加达、东京、新加坡、半导体、AI...）"
            value="${esc(state.query)}"
            oncompositionstart="FinHubGlobalCities.onSearchCompStart()"
            oncompositionend="FinHubGlobalCities.onSearchCompEnd(this.value)"
            oninput="FinHubGlobalCities.setSearchQuery(this.value, event)" />
          ${hasSearch ? `<button class="fhgc-btn mini" onclick="FinHubGlobalCities.setSearchQuery('')">✕ 清空</button>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
          <span style="font-size:11.5px;color:var(--ink-secondary);">命中 <strong>${filtered.length}</strong> / 50 城</span>
          <button class="fhgc-btn ${showTable ? '' : 'primary'}" onclick="FinHubGlobalCities.toggleTableExpanded()">
            ${showTable ? '▴ 收起 50 城明细表' : `▾ 展开 50 城明细表 (${filtered.length})`}
          </button>
        </div>
      </div>

      <div class="fhgc-panel">
        <div class="fhgc-panel-head">
          <h3 class="fhgc-panel-title">全球 50 城十年格局四象限矩阵（等分 2×2 · 2016 → 2026E）</h3>
          <span class="fhgc-panel-sub">每个胶囊标注「10Y CAGR · 人均 GDP」｜点击任意城市直达独立档案</span>
        </div>
        ${buildCityQuadrantMatrix(filtered)}
      </div>

      <div class="fhgc-panel" style="padding:12px 14px;">
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px;${showTable ? 'padding-bottom:10px;margin-bottom:10px;border-bottom:1px solid var(--border-hairline);' : ''}">
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <strong style="font-family:var(--font-serif,Georgia,serif);font-size:14.5px;">全球 50 城宏微观指标全量明细表</strong>
            <span class="fhgc-tag">${showTable ? `已展开 · ${filtered.length} 城` : `已默认折叠 · 共 ${filtered.length} 城`}</span>
          </div>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            ${hasNarrowFilter ? `<button class="fhgc-btn mini" onclick="FinHubGlobalCities.resetOverviewFilters()">重置筛选</button>` : ''}
            <button class="fhgc-btn mini ${showTable ? '' : 'primary'}" onclick="FinHubGlobalCities.toggleTableExpanded()">
              ${showTable ? '▴ 收起列表' : `▾ 展开全部 (${filtered.length}城)`}
            </button>
          </div>
        </div>

        ${showTable ? `
        <div class="fhgc-filters" style="margin-bottom:10px;">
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
            <tbody>${rows || '<tr><td colspan="11" style="text-align:center;padding:24px;color:var(--ink-secondary);">无匹配城市，请调整搜索关键词或筛选条件</td></tr>'}</tbody>
          </table>
        </div>
        <div style="display:flex;justify-content:flex-end;margin-top:8px;">
          <button class="fhgc-btn mini" onclick="FinHubGlobalCities.toggleTableExpanded()">▴ 收起明细表</button>
        </div>` : `
        <div style="font-size:12px;color:var(--ink-secondary);margin-top:6px;">
          提示：在上方搜索栏输入城市/国家/产业将自动展开匹配行；或点击右侧「展开全部」浏览完整 50 城 2016–2026E 排行、筛选与单城海报入口。
        </div>`}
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

        <div class="fhgc-filters" style="margin-bottom:14px;">
          <strong style="font-size:12px;">自由配对：</strong>
          <select class="fhgc-select" onchange="FinHubGlobalCities.selectCnCity(this.value)">
            ${(state.chinaMacro.cities || []).map((c) => `<option value="${c.id}" ${c.id === state.selectedCnId ? 'selected' : ''}>🇨🇳 ${esc(c.zh)} (${esc(c.tier)})</option>`).join('')}
          </select>
          <span style="font-weight:700;">↔</span>
          <select class="fhgc-select" onchange="FinHubGlobalCities.selectGlobalCity(this.value, true)">
            ${(state.globalData.cities || []).map((c) => `<option value="${c.id}" ${c.id === state.selectedGlobalId ? 'selected' : ''}>🌐 ${esc(c.zh)} · ${esc(c.countryZh)}</option>`).join('')}
          </select>
          <span style="margin-left:auto;font-size:11.5px;color:var(--ink-secondary);">${cmp.isPreset ? '★ 深度预设经典对标' : '⚡ 实时量化情境推演 (36×50全覆盖)'}</span>
        </div>

        ${renderTwinTerminalBody(cmp)}
      </div>` : ''}`;
  }

  // ==================== 6-LAYER TWIN-CITY TERMINAL RENDERER ====================
  function buildDuelDonutSvg(score, color, subLbl) {
    const r = 27, c = 2 * Math.PI * r;
    const dash = (clamp(score, 5, 100) / 100) * c;
    return `
      <svg width="68" height="68" viewBox="0 0 68 68" style="flex-shrink:0;">
        <circle cx="34" cy="34" r="${r}" fill="none" stroke="currentColor" stroke-opacity="0.1" stroke-width="6"/>
        <circle cx="34" cy="34" r="${r}" fill="none" stroke="${color}" stroke-width="6" stroke-linecap="round"
          stroke-dasharray="${dash.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 34 34)"/>
        <text x="34" y="34" text-anchor="middle" font-size="15" font-weight="700" font-family="Georgia,serif" fill="currentColor">${score}</text>
        <text x="34" y="47" text-anchor="middle" font-size="9" font-weight="600" fill="currentColor" opacity="0.65">${esc(subLbl)}</text>
      </svg>`;
  }

  function buildTwinTrendSvg(cmp) {
    const mode = state.twinChartMode || 'gdp';
    const years = ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025'];
    let s1 = [], s2 = [], fmtVal = fmtUsdBn, unitLbl = '名义 GDP (十亿美元)';
    if (mode === 'perCapita') {
      s1 = (cmp.cnRaw?.pcUsd || []).slice(0, 10);
      s2 = (cmp.glRaw?.pcUsd || []).slice(0, 10);
      fmtVal = (v) => `$${Math.round(v / 1000)}k`;
      unitLbl = '人均 GDP (美元)';
    } else if (mode === 'growth') {
      s1 = (cmp.cnRaw?.growth || []).slice(0, 10);
      s2 = (cmp.glRaw?.gdpGrowth || []).slice(0, 10);
      fmtVal = (v) => `${v}%`;
      unitLbl = '年度实际 GDP 增速 (%)';
    } else {
      s1 = (cmp.cnRaw?.gdpUsd || []).slice(0, 10);
      s2 = (cmp.glRaw?.gdpUsd || []).slice(0, 10);
    }

    const W = 540, H = 225, pL = 52, pR = 24, pT = 26, pB = 28;
    const pw = W - pL - pR, ph = H - pT - pB;
    const all = [...s1, ...s2].filter(Number.isFinite);
    const minV = mode === 'growth' ? Math.min(-4, Math.min(...all) - 1) : 0;
    const maxV = Math.max(...all, 10) * (mode === 'growth' ? 1.18 : 1.14);
    const stepX = pw / Math.max(1, years.length - 1);
    const yOf = (v) => pT + ph - ((v - minV) / Math.max(1, maxV - minV)) * ph;

    const pts1 = s1.map((v, i) => `${(pL + i * stepX).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
    const pts2 = s2.map((v, i) => `${(pL + i * stepX).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
    const area1 = `${pts1} ${(pL + (s1.length - 1) * stepX).toFixed(1)},${(pT + ph).toFixed(1)} ${pL},${(pT + ph).toFixed(1)}`;
    const area2 = `${pts2} ${(pL + (s2.length - 1) * stepX).toFixed(1)},${(pT + ph).toFixed(1)} ${pL},${(pT + ph).toFixed(1)}`;

    const ticks = [0, 0.33, 0.66, 1].map((t) => minV + (maxV - minV) * t);
    const zeroLine = mode === 'growth' ? `<line x1="${pL}" y1="${yOf(0).toFixed(1)}" x2="${pL + pw}" y2="${yOf(0).toFixed(1)}" stroke="currentColor" stroke-opacity="0.28" stroke-dasharray="3 3"/>` : '';

    return `
      <svg viewBox="0 0 ${W} ${H}">
        ${ticks.map((v) => {
          const yy = yOf(v);
          return `<line x1="${pL}" y1="${yy.toFixed(1)}" x2="${pL + pw}" y2="${yy.toFixed(1)}" stroke="currentColor" stroke-opacity="0.08"/>
            <text x="${pL - 6}" y="${(yy + 3).toFixed(1)}" text-anchor="end" font-size="9.5" fill="currentColor" opacity="0.6">${fmtVal(v)}</text>`;
        }).join('')}
        ${zeroLine}
        ${years.map((yr, i) => (i % 2 === 0 || i === 9) ? `<text x="${(pL + i * stepX).toFixed(1)}" y="${pT + ph + 16}" text-anchor="middle" font-size="9.5" fill="currentColor" opacity="0.65">${yr}</text>` : '').join('')}
        ${mode !== 'growth' ? `<polygon points="${area2}" fill="rgba(161,122,56,0.11)"/><polygon points="${area1}" fill="rgba(42,82,130,0.12)"/>` : ''}
        <polyline fill="none" stroke="#A17A38" stroke-width="2.4" points="${pts2}"/>
        <polyline fill="none" stroke="#2A5282" stroke-width="2.6" points="${pts1}"/>
        ${s2.length ? `<circle cx="${(pL + (s2.length - 1) * stepX).toFixed(1)}" cy="${yOf(s2[s2.length - 1]).toFixed(1)}" r="4" fill="#A17A38"/><text x="${(pL + (s2.length - 1) * stepX).toFixed(1)}" y="${(yOf(s2[s2.length - 1]) - 8).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="700" fill="#8C6322">${fmtVal(s2[s2.length - 1])}</text>` : ''}
        ${s1.length ? `<circle cx="${(pL + (s1.length - 1) * stepX).toFixed(1)}" cy="${yOf(s1[s1.length - 1]).toFixed(1)}" r="4" fill="#2A5282"/><text x="${(pL + (s1.length - 1) * stepX).toFixed(1)}" y="${(yOf(s1[s1.length - 1]) - 8).toFixed(1)}" text-anchor="end" font-size="10.5" font-weight="700" fill="#2A5282">${fmtVal(s1[s1.length - 1])}</text>` : ''}
        <text x="${pL}" y="14" font-size="10" font-weight="700" fill="currentColor" opacity="0.72">${unitLbl}</text>
        <rect x="${W - 188}" y="6" width="10" height="3.5" fill="#2A5282"/><text x="${W - 174}" y="12" font-size="10.5" font-weight="700" fill="currentColor">${esc(cmp.cn.zh)}</text>
        <rect x="${W - 96}" y="6" width="10" height="3.5" fill="#A17A38"/><text x="${W - 82}" y="12" font-size="10.5" font-weight="700" fill="currentColor">${esc(cmp.gl.zh)}</text>
      </svg>`;
  }

  function buildTwinRadarSvg(cmp) {
    const W = 340, H = 225, cx = 170, cy = 118, R = 74;
    const labels = ['经济体量', '人均产值', '十年增速', '三产高度', '人口活力', '居住友好'];
    const norm = (v, max) => clamp((v / max) * 100, 14, 98);
    const cnV = [
      norm(Math.sqrt(cmp.cn.gdpUsd), 45),
      norm(cmp.cn.pcUsd, 80000),
      norm(Math.max(1, cmp.cn.cagr10y), 8.5),
      norm(cmp.cn.tert, 95),
      norm(cmp.cn.popChg10yPct + 15, 50),
      clamp(112 - cmp.cn.pti * 3.6, 18, 96)
    ];
    const glV = [
      norm(Math.sqrt(cmp.gl.gdpUsd), 45),
      norm(cmp.gl.pcUsd, 80000),
      norm(Math.max(1, cmp.gl.cagr10y), 8.5),
      norm(cmp.gl.tert, 95),
      norm(cmp.gl.popChg10yPct + 15, 50),
      clamp(112 - cmp.gl.pti * 3.6, 18, 96)
    ];
    const pt = (i, pct) => {
      const a = -Math.PI / 2 + (Math.PI * 2 * i) / 6;
      const rr = R * (pct / 100);
      return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr];
    };
    const poly = (vals) => vals.map((v, i) => pt(i, v).map((n) => n.toFixed(1)).join(',')).join(' ');

    return `
      <svg viewBox="0 0 ${W} ${H}">
        ${[25, 50, 75, 100].map((lv) => `<polygon points="${labels.map((_, i) => pt(i, lv).map((n) => n.toFixed(1)).join(',')).join(' ')}" fill="none" stroke="currentColor" stroke-opacity="${lv === 100 ? 0.22 : 0.1}"/>`).join('')}
        ${labels.map((lbl, i) => {
          const [ex, ey] = pt(i, 100);
          const [lx, ly] = pt(i, 126);
          const anchor = lx > cx + 10 ? 'start' : (lx < cx - 10 ? 'end' : 'middle');
          return `<line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="currentColor" stroke-opacity="0.1"/>
            <text x="${lx.toFixed(1)}" y="${(ly + 3).toFixed(1)}" text-anchor="${anchor}" font-size="10.5" font-weight="700" fill="currentColor" opacity="0.78">${lbl}</text>`;
        }).join('')}
        <polygon points="${poly(glV)}" fill="rgba(161,122,56,0.22)" stroke="#A17A38" stroke-width="2"/>
        <polygon points="${poly(cnV)}" fill="rgba(42,82,130,0.22)" stroke="#2A5282" stroke-width="2.2"/>
        <rect x="14" y="8" width="10" height="4" fill="#2A5282"/><text x="28" y="14" font-size="10.5" font-weight="700" fill="currentColor">${esc(cmp.cn.zh)}</text>
        <rect x="106" y="8" width="10" height="4" fill="#A17A38"/><text x="120" y="14" font-size="10.5" font-weight="700" fill="currentColor">${esc(cmp.gl.zh)}</text>
      </svg>`;
  }

  function renderTwinTerminalBody(cmp) {
    // Compute 10Y Catch-Up Trajectory (2016 vs 2025 ratio + pace estimate)
    const cn16 = cmp.cnRaw?.gdpUsd?.[0] || 1;
    const gl16 = cmp.glRaw?.gdpUsd?.[0] || 1;
    const cn25 = cmp.cnRaw?.gdpUsd?.[9] || cmp.cn.gdpUsd;
    const gl25 = cmp.glRaw?.gdpUsd?.[9] || cmp.gl.gdpUsd;
    const ratio16 = r1((cn16 / gl16) * 100);
    const ratio25 = r1((cn25 / gl25) * 100);
    const pc16Ratio = cmp.glRaw?.pcUsd?.[0] ? r1(((cmp.cnRaw?.pcUsd?.[0] || 0) / cmp.glRaw.pcUsd[0]) * 100) : 0;
    const cagrSpread = r1(cmp.cn.cagr10y - cmp.gl.cagr10y);
    let catchupText = `2016→2025 体量比从 ${ratio16}% 演进至 ${ratio25}%（人均比 ${pc16Ratio}% → ${cmp.pcRatio}%）`;
    if (cmp.cn.pcUsd < cmp.gl.pcUsd && cagrSpread > 0.6) {
      const yrsEst = Math.min(35, Math.max(1, Math.round(Math.log(cmp.gl.pcUsd / Math.max(1, cmp.cn.pcUsd)) / Math.log((1 + cmp.cn.cagr10y / 100) / Math.max(0.95, 1 + cmp.gl.cagr10y / 100)))));
      catchupText += ` · 按近十年增速差 (+${cagrSpread}pct) 线性推演，人均 GDP 追平约需 ${yrsEst} 年（受汇率与基数收敛影响）。`;
    } else if (cmp.cn.pcUsd >= cmp.gl.pcUsd) {
      catchupText += ` · ${cmp.cn.zh}当前人均 GDP 已领先${cmp.gl.zh} ${r1((cmp.cn.pcUsd / Math.max(1, cmp.gl.pcUsd) - 1) * 100)}%。`;
    } else {
      catchupText += ` · ${cmp.gl.zh}近十年增速更占优（差值 ${cagrSpread}pct），反映新兴高增或强科创溢价。`;
    }

    const bfRows = [
      { lbl: 'GDP 总量', lv: cmp.cn.gdpUsd, rv: cmp.gl.gdpUsd, lt: fmtUsdBn(cmp.cn.gdpUsd), rt: fmtUsdBn(cmp.gl.gdpUsd) },
      { lbl: '人均 GDP', lv: cmp.cn.pcUsd, rv: cmp.gl.pcUsd, lt: fmtUsdInt(cmp.cn.pcUsd), rt: fmtUsdInt(cmp.gl.pcUsd) },
      { lbl: '10Y CAGR', lv: Math.max(0.3, cmp.cn.cagr10y), rv: Math.max(0.3, cmp.gl.cagr10y), lt: `${cmp.cn.cagr10y}%`, rt: `${cmp.gl.cagr10y}%`, max: 9 },
      { lbl: '人口规模', lv: cmp.cn.popWan, rv: cmp.gl.popWan, lt: `${cmp.cn.popWan}万`, rt: `${cmp.gl.popWan}万` },
      { lbl: '房价收入比', lv: cmp.cn.pti, rv: cmp.gl.pti, lt: `${cmp.cn.pti}×`, rt: `${cmp.gl.pti}×`, max: 28 },
      { lbl: '三产占比', lv: cmp.cn.tert, rv: cmp.gl.tert, lt: `${cmp.cn.tert}%`, rt: `${cmp.gl.tert}%`, max: 100 }
    ];

    const rePrice = cmp.reMatch?.price5y;
    const own = cmp.cn.ownership;
    const comp = cmp.cn.composition;
    const listed = cmp.cn.listed;

    return `
      <!-- Band 1: Hero Duel Banner -->
      <div class="fhgc-duel-hero">
        <div class="fhgc-duel-card">
          ${buildDuelDonutSvg(cmp.cn.healthScore, '#2A5282', `健康 ${cmp.cn.healthGrade}`)}
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="fhgc-duel-city">🇨🇳 ${esc(cmp.cn.zh)}</span>
              <span class="fhgc-tag dev">${esc(cmp.cn.tier)}</span>
              ${cmp.cn.beltZh ? `<span class="fhgc-tag">${esc(cmp.cn.beltZh)}</span>` : ''}
            </div>
            <div class="fhgc-duel-nums">
              <span>GDP <strong>${fmtUsdBn(cmp.cn.gdpUsd)}</strong></span>
              <span>人均 <strong>${fmtUsdInt(cmp.cn.pcUsd)}</strong></span>
              <span>10Y <strong>${cmp.cn.cagr10y}%</strong></span>
            </div>
            <div style="display:flex;flex-wrap:wrap;gap:4px;margin-top:6px;">
              ${cmp.cn.pillars.slice(0, 4).map((p) => `<span class="fhgc-tag">${esc(p)}</span>`).join('')}
            </div>
          </div>
        </div>

        <div class="fhgc-duel-vs"><span class="fhgc-duel-vs-badge">VS</span></div>

        <div class="fhgc-duel-card is-global">
          ${buildDuelDonutSvg(cmp.gl.momentum, '#A17A38', '动能分')}
          <div style="min-width:0;flex:1;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <span class="fhgc-duel-city">🌐 ${esc(cmp.gl.zh)}</span>
              <span class="fhgc-tag em">${esc(cmp.gl.countryZh)} · ${esc(cmp.gl.gawc)}</span>
              <span class="fhgc-tag">${cmp.gl.economyType === 'developed' ? '发达经济体' : '新兴高增'}</span>
            </div>
            <div class="fhgc-duel-nums">
              <span>GDP <strong>${fmtUsdBn(cmp.gl.gdpUsd)}</strong></span>
              <span>人均 <strong>${fmtUsdInt(cmp.gl.pcUsd)}</strong></span>
              <span>10Y <strong>${cmp.gl.cagr10y}%</strong></span>
            </div>
            <div class="fhgc-duel-meta" style="margin-top:5px;">${esc(cmp.gl.keyword)}</div>
          </div>
        </div>
      </div>

      <!-- Band 2: Interactive 10Y Dual Trend Chart + 6-Dimension Radar -->
      <div class="fhgc-duel-charts">
        <div class="fhgc-panel" style="padding:12px 14px;">
          <div class="fhgc-panel-head" style="margin-bottom:8px;padding-bottom:7px;">
            <h4 class="fhgc-panel-title" style="font-size:14px;">2016–2025 十年轨迹双折线对照</h4>
            <div class="fhgc-pill-group">
              <button class="fhgc-pill ${state.twinChartMode === 'gdp' ? 'active' : ''}" onclick="FinHubGlobalCities.setTwinChartMode('gdp')">GDP 总量</button>
              <button class="fhgc-pill ${state.twinChartMode === 'perCapita' ? 'active' : ''}" onclick="FinHubGlobalCities.setTwinChartMode('perCapita')">人均 GDP</button>
              <button class="fhgc-pill ${state.twinChartMode === 'growth' ? 'active' : ''}" onclick="FinHubGlobalCities.setTwinChartMode('growth')">实际增速</button>
            </div>
          </div>
          <div class="fhgc-svg-wrap">${buildTwinTrendSvg(cmp)}</div>
          <div class="fhgc-catchup-strip">
            <span><strong>📈 十年追赶轨迹：</strong>${esc(catchupText)}</span>
          </div>
        </div>

        <div class="fhgc-panel" style="padding:12px 14px;">
          <div class="fhgc-panel-head" style="margin-bottom:6px;padding-bottom:7px;">
            <h4 class="fhgc-panel-title" style="font-size:14px;">六维竞争力雷达 (0–100)</h4>
            <span class="fhgc-panel-sub">蓝 = ${esc(cmp.cn.zh)} · 金 = ${esc(cmp.gl.zh)}</span>
          </div>
          <div class="fhgc-svg-wrap">${buildTwinRadarSvg(cmp)}</div>
        </div>
      </div>

      <!-- Band 3: Mirrored Butterfly Bars + Hardcore Corporate & Innovation Base -->
      <div class="fhgc-grid-2" style="margin-bottom:14px;">
        <div class="fhgc-panel" style="padding:12px 14px;">
          <div class="fhgc-panel-head" style="margin-bottom:10px;padding-bottom:7px;">
            <h4 class="fhgc-panel-title" style="font-size:14px;">核心指标镜像蝴蝶对比</h4>
            <span class="fhgc-panel-sub">左：${esc(cmp.cn.zh)}（蓝） vs 右：${esc(cmp.gl.zh)}（金）</span>
          </div>
          <div class="fhgc-bf-list">
            ${bfRows.map((r) => {
              const mx = Math.max(r.max || 1, r.lv, r.rv);
              const lw = clamp((r.lv / mx) * 100, 5, 100).toFixed(1);
              const rw = clamp((r.rv / mx) * 100, 5, 100).toFixed(1);
              return `
                <div class="fhgc-bf-row">
                  <div class="fhgc-bf-val-l">${esc(r.lt)}</div>
                  <div class="fhgc-bf-track-l"><div class="fhgc-bf-bar-l" style="width:${lw}%;"></div></div>
                  <div class="fhgc-bf-lbl">${esc(r.lbl)}</div>
                  <div class="fhgc-bf-track-r"><div class="fhgc-bf-bar-r" style="width:${rw}%;"></div></div>
                  <div class="fhgc-bf-val-r">${esc(r.rt)}</div>
                </div>`;
            }).join('')}
          </div>
          <div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--border-hairline);">
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
              <span><strong>${esc(cmp.cn.zh)} 三产结构</strong></span>
              <span>二产 ${cmp.cn.sec}% · 三产 ${cmp.cn.tert}%</span>
            </div>
            <div class="fhgc-stacked-bar" style="margin-bottom:8px;">
              <div style="width:${Math.max(0, 100 - cmp.cn.sec - cmp.cn.tert)}%;background:#94A3B8;"></div>
              <div style="width:${cmp.cn.sec}%;background:#2A5282;"></div>
              <div style="width:${cmp.cn.tert}%;background:#3F6E5C;"></div>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:11px;margin-bottom:4px;">
              <span><strong>${esc(cmp.gl.zh)} 三产结构</strong></span>
              <span>二产 ${cmp.gl.sec}% · 三产 ${cmp.gl.tert}%</span>
            </div>
            <div class="fhgc-stacked-bar">
              <div style="width:${Math.max(0, 100 - cmp.gl.sec - cmp.gl.tert)}%;background:#94A3B8;"></div>
              <div style="width:${cmp.gl.sec}%;background:#64748B;"></div>
              <div style="width:${cmp.gl.tert}%;background:#A17A38;"></div>
            </div>
          </div>
        </div>

        <div class="fhgc-panel" style="padding:12px 14px;display:flex;flex-direction:column;gap:10px;">
          <div class="fhgc-panel-head" style="margin-bottom:0;padding-bottom:7px;">
            <h4 class="fhgc-panel-title" style="font-size:14px;">企业资本、研发与创新硬核家底</h4>
            <span class="fhgc-panel-sub">双库深层微观指标联动</span>
          </div>

          <div class="fhgc-base-sub">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
              <strong>🇨🇳 ${esc(cmp.cn.zh)} · 资本与所有制底座</strong>
              <span class="fhgc-tag dev">上市 ${listed.total} 家 (A${listed.aShare}/港${listed.hkShare}/美${listed.usShare})</span>
            </div>
            <div style="font-size:11px;color:var(--ink-secondary);display:flex;justify-content:space-between;">
              <span>所有制：民企 ${own.privatePct}% · 国企 ${own.soePct}% · 外资 ${own.foreignPct}%</span>
              <span>三驾马车：消费 ${comp.consumption}% / 投资 ${comp.investment}%</span>
            </div>
            <div class="fhgc-stacked-bar" style="height:9px;">
              <div style="width:${own.privatePct}%;background:#2A5282;" title="民企"></div>
              <div style="width:${own.soePct}%;background:#64748B;" title="国企"></div>
              <div style="width:${own.foreignPct}%;background:#A17A38;" title="外资"></div>
            </div>
            ${listed.topListed?.length ? `<div style="display:flex;flex-wrap:wrap;gap:4px;font-size:11px;align-items:center;"><span style="color:var(--ink-secondary);">代表龙头：</span>${listed.topListed.slice(0, 5).map((nm) => `<span class="fhgc-tag">${esc(nm)}</span>`).join('')}</div>` : ''}
          </div>

          <div class="fhgc-base-sub">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;">
              <strong>🌐 ${esc(cmp.gl.zh)} · 研发总部与人口素质</strong>
              <span class="fhgc-tag em">26–30 预测 ${cmp.gl.forecastLow}%–${cmp.gl.forecastHigh}%/年</span>
            </div>
            <div class="fhgc-mini-kv">
              <div class="fhgc-mini-kv-item"><div class="k">R&D 研发强度</div><div class="v">${cmp.gl.rdPct}%</div></div>
              <div class="fhgc-mini-kv-item"><div class="k">跨国/大型总部</div><div class="v">${cmp.gl.hqCount} 家</div></div>
              <div class="fhgc-mini-kv-item"><div class="k">营商 / FDI 评分</div><div class="v">${cmp.gl.taxBizScore} / ${cmp.gl.fdiScore}</div></div>
              <div class="fhgc-mini-kv-item"><div class="k">中位年龄</div><div class="v">${cmp.gl.medianAge} 岁</div></div>
              <div class="fhgc-mini-kv-item"><div class="k">高教 / 外籍占比</div><div class="v">${cmp.gl.collegePct}% / ${cmp.gl.expatPct}%</div></div>
              <div class="fhgc-mini-kv-item"><div class="k">失业率 / 物价</div><div class="v">${cmp.gl.unempPct}% / ${cmp.gl.colIndex}</div></div>
            </div>
          </div>
        </div>
      </div>

      <!-- Band 4: Micro Living Ledger (4 Tangible Individual-Level Cards) -->
      <div class="fhgc-ledger-grid">
        <div class="fhgc-ledger-card accent-navy">
          <div class="fhgc-ledger-title">① 收入与购买力落差</div>
          <div class="fhgc-ledger-val">${cmp.pcRatio}% <span style="font-size:11.5px;font-weight:500;">(人均比)</span></div>
          <div class="fhgc-ledger-sub">${esc(cmp.cn.zh)}人均 ${fmtUsdInt(cmp.cn.pcUsd)} vs ${esc(cmp.gl.zh)}中位年薪 ${fmtUsdInt(cmp.gl.wage)}（物价指数 ${cmp.gl.colIndex}）</div>
        </div>
        <div class="fhgc-ledger-card ${cmp.cn.pti <= cmp.gl.pti ? 'accent-green' : 'accent-red'}">
          <div class="fhgc-ledger-title">② 真实置业与租住压力</div>
          <div class="fhgc-ledger-val">${cmp.cn.pti}× vs ${cmp.gl.pti}×</div>
          <div class="fhgc-ledger-sub">${rePrice ? `${esc(cmp.cn.zh)}二手均价 ¥${rePrice.currentResale.toLocaleString()}/㎡（租售比 ${rePrice.rentalYieldPct}%）` : `${esc(cmp.cn.zh)}估算房价收入比 ${cmp.cn.pti}×`} · ${esc(cmp.gl.zh)}房租占收 ${cmp.gl.rentBurdenPct}%</div>
        </div>
        <div class="fhgc-ledger-card accent-gold">
          <div class="fhgc-ledger-title">③ 人口代际与吸引力</div>
          <div class="fhgc-ledger-val">${cmp.cn.popChg10yPct >= 0 ? '+' : ''}${cmp.cn.popChg10yPct}% vs ${cmp.gl.medianAge}岁</div>
          <div class="fhgc-ledger-sub">${esc(cmp.cn.zh)}十年人口变动 ${cmp.cn.popChg10yPct >= 0 ? '+' : ''}${cmp.cn.popChg10yPct}%；${esc(cmp.gl.zh)}中位龄 ${cmp.gl.medianAge} 岁（${cmp.gl.medianAge >= 43 ? '深度老龄化周期' : (cmp.gl.medianAge <= 33 ? '年轻人口红利期' : '成熟壮年结构')}）</div>
        </div>
        <div class="fhgc-ledger-card accent-navy">
          <div class="fhgc-ledger-title">④ 研发与资本活跃度</div>
          <div class="fhgc-ledger-val">${listed.total}家 vs ${cmp.gl.rdPct}% R&D</div>
          <div class="fhgc-ledger-sub">${esc(cmp.cn.zh)}市场主体 ${cmp.cn.entitiesWan} 万户（民企 ${own.privatePct}%）对标${esc(cmp.gl.zh)} ${cmp.gl.hqCount} 家跨国总部与 ${cmp.gl.collegePct}% 高教池</div>
        </div>
      </div>

      <!-- Band 5: Contextual Deep Diagnosis + Actionable Industrial Opportunities -->
      <div class="fhgc-grid-2" style="margin-bottom:14px;">
        <div class="fhgc-card-editorial" style="border-top:3px solid #2A5282;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h4>产业结构现状与差距深度诊断</h4>
            <span class="fhgc-tag dev">数据驱动诊断</span>
          </div>
          <p style="color:var(--ink-primary);">${esc(cmp.industryCompare)}</p>
          <div class="fhgc-callout">
            <div><strong>${esc(cmp.cn.zh)}支柱赛道：</strong>${esc(cmp.cn.pillars.join(' · '))}</div>
            <div style="margin-top:3px;"><strong>${esc(cmp.gl.zh)}支柱赛道：</strong>${esc(cmp.gl.pillars.join(' · '))}</div>
          </div>
        </div>
        <div class="fhgc-card-editorial" style="border-top:3px solid var(--accent-gold,#A17A38);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <h4>基于差距推导的可落地产业与商业机会</h4>
            <span class="fhgc-tag em">结构性机会</span>
          </div>
          <ul class="fhgc-list">${cmp.opportunities.map((o) => `<li>${esc(o)}</li>`).join('')}</ul>
        </div>
      </div>

      <!-- Band 6: Ordinary Person 4-Pillar Rational Action Framework -->
      <div class="fhgc-panel" style="background:var(--bg-paper,rgba(0,0,0,0.018));">
        <div class="fhgc-panel-head" style="margin-bottom:10px;">
          <h4 class="fhgc-panel-title">普通人能做什么？｜${esc(cmp.cn.zh)} ↔ ${esc(cmp.gl.zh)} 理性行动清单</h4>
          <span class="fhgc-panel-sub">穿透宏微观指标 · 拒绝情绪化与焦虑贩卖</span>
        </div>
        <div class="fhgc-grid-4">
          <div class="fhgc-action-card">
            <span class="fhgc-tag dev" style="align-self:flex-start;">01 职业与技能迁移</span>
            <p>${esc(cmp.ordinaryPerson.career)}</p>
          </div>
          <div class="fhgc-action-card c-gold">
            <span class="fhgc-tag em" style="align-self:flex-start;">02 地域与资产防线</span>
            <p>${esc(cmp.ordinaryPerson.asset)}</p>
          </div>
          <div class="fhgc-action-card c-green">
            <span class="fhgc-tag up" style="align-self:flex-start;">03 务实小微机会</span>
            <p>${esc(cmp.ordinaryPerson.sideBusiness)}</p>
          </div>
          <div class="fhgc-action-card c-red">
            <span class="fhgc-tag warn" style="align-self:flex-start;">04 理性避坑红线</span>
            <p>${esc(cmp.ordinaryPerson.avoid)}</p>
          </div>
        </div>
      </div>`;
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
    if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas();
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

  // ==================== INFOGRAPHIC CANVAS DATA-VIZ HELPERS ====================
  function drawDonutRing(ctx, cx, cy, r, pct, valText, labelText, color, trackCol, inkCol, subCol) {
    const start = -Math.PI / 2;
    const end = start + Math.PI * 2 * clamp(pct / 100, 0.02, 1);
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.strokeStyle = trackCol;
    ctx.lineWidth = Math.max(6, r * 0.22);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, r, start, end);
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.stroke();
    ctx.lineCap = 'butt';

    ctx.fillStyle = inkCol;
    ctx.font = `bold ${Math.round(r * 0.54)}px Georgia, serif`;
    ctx.textAlign = 'center';
    ctx.fillText(valText, cx, cy + r * 0.18);
    if (labelText) {
      ctx.fillStyle = subCol;
      ctx.font = `600 ${Math.max(11, Math.round(r * 0.34))}px sans-serif`;
      ctx.fillText(labelText, cx, cy + r + 18);
    }
    ctx.textAlign = 'left';
  }

  function drawHexRadar(ctx, cx, cy, radius, labels, seriesList, gridCol, inkCol, subCol) {
    const n = labels.length;
    const angleOf = (i) => -Math.PI / 2 + (Math.PI * 2 * i) / n;
    // Concentric rings
    [0.25, 0.5, 0.75, 1].forEach((lvl) => {
      ctx.beginPath();
      for (let i = 0; i < n; i++) {
        const a = angleOf(i);
        const px = cx + Math.cos(a) * radius * lvl;
        const py = cy + Math.sin(a) * radius * lvl;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.strokeStyle = gridCol;
      ctx.lineWidth = lvl === 1 ? 1.2 : 0.8;
      ctx.stroke();
    });
    // Spokes + axis labels
    for (let i = 0; i < n; i++) {
      const a = angleOf(i);
      const ex = cx + Math.cos(a) * radius;
      const ey = cy + Math.sin(a) * radius;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(ex, ey);
      ctx.strokeStyle = gridCol;
      ctx.lineWidth = 0.8;
      ctx.stroke();

      const lx = cx + Math.cos(a) * (radius + 20);
      const ly = cy + Math.sin(a) * (radius + 18);
      ctx.fillStyle = subCol;
      ctx.font = '700 12px sans-serif';
      ctx.textAlign = Math.cos(a) > 0.25 ? 'left' : (Math.cos(a) < -0.25 ? 'right' : 'center');
      ctx.fillText(labels[i], lx, ly + 4);
    }
    ctx.textAlign = 'left';

    // Polygons
    seriesList.forEach((s) => {
      ctx.beginPath();
      s.values.forEach((v, i) => {
        const a = angleOf(i);
        const rr = radius * clamp(v / 100, 0.08, 1);
        const px = cx + Math.cos(a) * rr;
        const py = cy + Math.sin(a) * rr;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fillStyle = s.fill;
      ctx.fill();
      ctx.strokeStyle = s.stroke;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      s.values.forEach((v, i) => {
        const a = angleOf(i);
        const rr = radius * clamp(v / 100, 0.08, 1);
        ctx.fillStyle = s.stroke;
        ctx.beginPath();
        ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, 3.6, 0, Math.PI * 2);
        ctx.fill();
      });
    });
  }

  function drawStackedBar(ctx, x, y, w, h, segs) {
    let cx = x;
    segs.forEach((s) => {
      const sw = Math.max(0, (s.pct / 100) * w);
      ctx.fillStyle = s.color;
      ctx.fillRect(cx, y, sw, h);
      if (sw > 38 && s.label) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(s.label, cx + sw / 2, y + h * 0.72);
        ctx.textAlign = 'left';
      }
      cx += sw;
    });
  }

  function drawDualTrendChart(ctx, x, y, w, h, labels, s1, s2, inkCol, subCol, gridCol) {
    const pL = 48, pR = 22, pT = 32, pB = 28;
    const pw = w - pL - pR, ph = h - pT - pB;
    const allVals = [...s1.values, ...s2.values].filter(Number.isFinite);
    const maxV = Math.max(...allVals, 10) * 1.15;
    const minV = 0;
    const stepX = pw / Math.max(1, labels.length - 1);
    const yOf = (v) => y + pT + ph - ((v - minV) / (maxV - minV)) * ph;

    // Horizontal grid
    [0, 0.33, 0.66, 1].forEach((t) => {
      const v = maxV * t;
      const gy = yOf(v);
      ctx.strokeStyle = gridCol;
      ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.moveTo(x + pL, gy); ctx.lineTo(x + pL + pw, gy); ctx.stroke();
      ctx.fillStyle = subCol;
      ctx.font = '500 10.5px sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText(v >= 1000 ? `$${(v / 1000).toFixed(1)}T` : `$${Math.round(v)}B`, x + pL - 6, gy + 3);
    });
    ctx.textAlign = 'left';

    // X labels (every 2 years + end)
    labels.forEach((lbl, i) => {
      if (i % 2 === 0 || i === labels.length - 1) {
        const lx = x + pL + i * stepX;
        ctx.fillStyle = subCol;
        ctx.font = '600 10.5px sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(lbl, lx, y + pT + ph + 16);
      }
    });
    ctx.textAlign = 'left';

    // Series areas & lines
    [s2, s1].forEach((s) => {
      ctx.beginPath();
      s.values.forEach((v, i) => {
        const px = x + pL + i * stepX;
        const py = yOf(v);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2.8;
      ctx.stroke();

      // Subtle area fill
      ctx.lineTo(x + pL + (s.values.length - 1) * stepX, y + pT + ph);
      ctx.lineTo(x + pL, y + pT + ph);
      ctx.closePath();
      ctx.fillStyle = s.area;
      ctx.fill();

      // Start & end value dots
      [0, s.values.length - 1].forEach((idx) => {
        const px = x + pL + idx * stepX;
        const py = yOf(s.values[idx]);
        ctx.fillStyle = s.color;
        ctx.beginPath(); ctx.arc(px, py, 4.2, 0, Math.PI * 2); ctx.fill();
        if (idx === s.values.length - 1) {
          ctx.fillStyle = s.color;
          ctx.font = 'bold 11.5px Georgia, serif';
          ctx.textAlign = 'right';
          ctx.fillText(fmtUsdBn(s.values[idx]), px, py - 8);
          ctx.textAlign = 'left';
        }
      });
    });

    // Legend top-right
    ctx.fillStyle = s1.color; ctx.fillRect(x + w - 210, y + 10, 12, 4);
    ctx.fillStyle = inkCol; ctx.font = '700 11.5px sans-serif'; ctx.fillText(s1.name, x + w - 192, y + 16);
    ctx.fillStyle = s2.color; ctx.fillRect(x + w - 108, y + 10, 12, 4);
    ctx.fillStyle = inkCol; ctx.fillText(s2.name, x + w - 90, y + 16);
  }

  function drawButterflyBars(ctx, x, y, w, rows, leftCol, rightCol, inkCol, subCol, trackCol) {
    const midLabelW = 148;
    const halfW = (w - midLabelW) / 2;
    const rowH = 38;
    rows.forEach((r, idx) => {
      const ry = y + idx * rowH;
      const maxVal = Math.max(r.max || 1, r.leftVal, r.rightVal);
      const lBar = clamp(r.leftVal / maxVal, 0.06, 1) * (halfW - 76);
      const rBar = clamp(r.rightVal / maxVal, 0.06, 1) * (halfW - 76);
      const midL = x + halfW;
      const midR = x + halfW + midLabelW;

      // Center label pill
      ctx.fillStyle = trackCol;
      ctx.fillRect(midL + 6, ry + 5, midLabelW - 12, 24);
      ctx.fillStyle = inkCol;
      ctx.font = '700 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(r.label, midL + midLabelW / 2, ry + 21);

      // Left track + bar (grows right-to-left)
      ctx.fillStyle = trackCol;
      ctx.fillRect(x + 70, ry + 10, halfW - 76, 14);
      ctx.fillStyle = leftCol;
      ctx.fillRect(midL - 6 - lBar, ry + 10, lBar, 14);
      ctx.fillStyle = inkCol;
      ctx.font = 'bold 12.5px Georgia, serif';
      ctx.textAlign = 'right';
      ctx.fillText(r.leftText, x + 64, ry + 21);

      // Right track + bar (grows left-to-right)
      ctx.fillStyle = trackCol;
      ctx.fillRect(midR + 6, ry + 10, halfW - 76, 14);
      ctx.fillStyle = rightCol;
      ctx.fillRect(midR + 6, ry + 10, rBar, 14);
      ctx.fillStyle = rightCol;
      ctx.textAlign = 'left';
      ctx.fillText(r.rightText, midR + 12 + (halfW - 76), ry + 21);
    });
    ctx.textAlign = 'left';
    return rows.length * rowH;
  }

  function drawPosterCanvas(canvas, st) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cfg = state.poster;
    const dpr = 2;
    const isSlide = cfg.format === 'slide_169';
    const is34 = cfg.format === 'wechat_34';
    const [W, H] = isSlide ? [1600, 900] : (is34 ? [1080, 1440] : [1080, 1920]);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bg = st?.bg || '#FAF8F4';
    const card = st?.card || '#FFFFFF';
    const ink = st?.ink || '#1A1918';
    const sub = st?.sub || '#5F5A52';
    const gold = st?.gold || st?.accent || '#A17A38';
    const navy = st?.isDark ? '#60A5FA' : '#2A5282';
    const green = st?.isDark ? '#34D399' : '#166534';
    const red = st?.isDark ? '#F87171' : '#B42318';
    const border = st?.line || 'rgba(26,25,24,0.14)';
    const track = st?.isDark ? 'rgba(255,255,255,0.09)' : 'rgba(26,25,24,0.07)';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    if (!state.loaded || !state.globalData) {
      ctx.fillStyle = ink;
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('正在加载全球 50 城数据...', W / 2, H / 2);
      ctx.textAlign = 'left';
      ensureLoaded().then(() => { if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas(); });
      return;
    }

    const pad = isSlide ? 46 : 44;
    const innerW = W - pad * 2;

    // Editorial Masthead Rule
    ctx.fillStyle = ink; ctx.fillRect(pad, 28, innerW, 3);
    ctx.fillStyle = gold; ctx.fillRect(pad, 34, 120, 2);
    ctx.fillStyle = sub; ctx.font = '700 13px sans-serif';
    ctx.fillText('FINHUB · GLOBAL 50 CITIES ECONOMIC ARCHIVE · 2016 → 2026E', pad, 56);
    ctx.textAlign = 'right';
    ctx.fillText('DAVYLAB DATA JOURNALISM EDITION', W - pad, 56);
    ctx.textAlign = 'left';

    let y = 94;

    // ==================== TOPIC 1: TWIN-CITY INFOGRAPHIC ====================
    if (cfg.topic === 'twin_benchmark') {
      const cmp = buildTwinComparison(cfg.cnCityId, cfg.globalCityId);
      const cnRaw = state.chinaMacro.cities.find((c) => c.id === cfg.cnCityId) || state.chinaMacro.cities[0];
      const glRaw = state.globalData.cities.find((c) => c.id === cfg.globalCityId) || state.globalData.cities[0];
      if (!cmp) return;

      ctx.fillStyle = ink; ctx.font = `bold ${isSlide ? 34 : 38}px "Noto Serif SC", Georgia, serif`;
      ctx.fillText(`${cmp.cn.zh} ↔ ${cmp.gl.zh} · 双城多维对标信息图`, pad, y);
      ctx.fillStyle = sub; ctx.font = '600 15.5px sans-serif';
      ctx.fillText(`2016 基准起算十年演进 × 六维能力雷达 × 镜像结构柱图 × 普通人行动框架`, pad, y + 28);
      y += 46;

      // BAND 1: Dual Hero Versus Cards with Donut Rings
      const heroH = isSlide ? 112 : 124;
      const halfHeroW = (innerW - 44) / 2;
      // Left CN Card
      ctx.fillStyle = card; ctx.fillRect(pad, y, halfHeroW, heroH);
      ctx.strokeStyle = border; ctx.strokeRect(pad, y, halfHeroW, heroH);
      ctx.fillStyle = navy; ctx.fillRect(pad, y, halfHeroW, 4);
      drawDonutRing(ctx, pad + 56, y + heroH / 2 + 2, 34, cmp.cn.healthScore, `${cmp.cn.healthScore}`, '', navy, track, ink, sub);
      ctx.fillStyle = ink; ctx.font = 'bold 24px "Noto Serif SC", serif';
      ctx.fillText(`🇨🇳 ${cmp.cn.zh}`, pad + 106, y + 40);
      ctx.fillStyle = navy; ctx.font = 'bold 13px sans-serif';
      ctx.fillText(`健康度 ${cmp.cn.healthGrade} · ${cmp.cn.tier}`, pad + 106, y + 63);
      ctx.fillStyle = sub; ctx.font = '600 13px sans-serif';
      ctx.fillText(`GDP ${fmtUsdBn(cmp.cn.gdpUsd)} · 人均 ${fmtUsdInt(cmp.cn.pcUsd)}`, pad + 106, y + 86);
      ctx.fillText(`人口 ${cmp.cn.popWan}万 (10Y ${cmp.cn.popChg10yPct >= 0 ? '+' : ''}${cmp.cn.popChg10yPct}%)`, pad + 106, y + 106);

      // Center VS Medallion
      const vsX = pad + halfHeroW + 22, vsY = y + heroH / 2;
      ctx.fillStyle = ink; ctx.beginPath(); ctx.arc(vsX, vsY, 19, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = card; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('VS', vsX, vsY + 5); ctx.textAlign = 'left';

      // Right Global Card
      const rHeroX = pad + halfHeroW + 44;
      ctx.fillStyle = card; ctx.fillRect(rHeroX, y, halfHeroW, heroH);
      ctx.strokeStyle = border; ctx.strokeRect(rHeroX, y, halfHeroW, heroH);
      ctx.fillStyle = gold; ctx.fillRect(rHeroX, y, halfHeroW, 4);
      drawDonutRing(ctx, rHeroX + 56, y + heroH / 2 + 2, 34, cmp.gl.momentum, `${cmp.gl.momentum}`, '', gold, track, ink, sub);
      ctx.fillStyle = ink; ctx.font = 'bold 24px "Noto Serif SC", serif';
      ctx.fillText(`🌐 ${cmp.gl.zh}`, rHeroX + 106, y + 40);
      ctx.fillStyle = gold; ctx.font = 'bold 13px sans-serif';
      ctx.fillText(`${cmp.gl.countryZh} · GaWC ${cmp.gl.gawc} · 动能分`, rHeroX + 106, y + 63);
      ctx.fillStyle = sub; ctx.font = '600 13px sans-serif';
      ctx.fillText(`GDP ${fmtUsdBn(cmp.gl.gdpUsd)} · 人均 ${fmtUsdInt(cmp.gl.pcUsd)}`, rHeroX + 106, y + 86);
      ctx.fillText(`中位薪 ${fmtUsdInt(cmp.gl.wage)} · 中位龄 ${cmp.gl.medianAge}岁`, rHeroX + 106, y + 106);
      y += heroH + 16;

      // BAND 2: Dual-Line 10Y GDP Trend Chart (Left) + 6-Dimension Radar Chart (Right)
      const chartBandH = isSlide ? 268 : (is34 ? 305 : 370);
      const trendW = Math.round(innerW * 0.56);
      const radarW = innerW - trendW - 14;

      // Left: 2016-2025/26 10Y GDP Dual Line
      ctx.fillStyle = card; ctx.fillRect(pad, y, trendW, chartBandH);
      ctx.strokeStyle = border; ctx.strokeRect(pad, y, trendW, chartBandH);
      ctx.fillStyle = ink; ctx.font = 'bold 15px sans-serif';
      ctx.fillText('2016–2025 十年美元 GDP 演进对照', pad + 14, y + 24);
      const cnSeries10 = (cnRaw?.gdpUsd || []).slice(0, 10);
      const glSeries10 = (glRaw?.gdpUsd || []).slice(0, 10);
      const yrs10 = ['16', '17', '18', '19', '20', '21', '22', '23', '24', '25'];
      drawDualTrendChart(
        ctx, pad + 6, y + 26, trendW - 12, chartBandH - 34, yrs10,
        { name: cmp.cn.zh, values: cnSeries10, color: navy, area: 'rgba(42,82,130,0.12)' },
        { name: cmp.gl.zh, values: glSeries10, color: gold, area: 'rgba(161,122,56,0.12)' },
        ink, sub, border
      );

      // Right: 6-Dimension Normalized Capability Radar
      const radX = pad + trendW + 14;
      ctx.fillStyle = card; ctx.fillRect(radX, y, radarW, chartBandH);
      ctx.strokeStyle = border; ctx.strokeRect(radX, y, radarW, chartBandH);
      ctx.fillStyle = ink; ctx.font = 'bold 15px sans-serif';
      ctx.fillText('六维竞争力雷达对比 (0–100)', radX + 14, y + 24);
      const norm = (v, max) => clamp((v / max) * 100, 14, 98);
      const radAxes = ['经济体量', '人均产值', '十年增速', '三产高度', '人口活力', '居住友好'];
      const cnRadVals = [
        norm(Math.sqrt(cmp.cn.gdpUsd), 45),
        norm(cmp.cn.pcUsd, 80000),
        norm(Math.max(1, cmp.cn.cagr10y), 8.5),
        norm(cmp.cn.tert, 95),
        norm(cmp.cn.popChg10yPct + 15, 50),
        clamp(112 - cmp.cn.pti * 3.6, 18, 96)
      ];
      const glRadVals = [
        norm(Math.sqrt(cmp.gl.gdpUsd), 45),
        norm(cmp.gl.pcUsd, 80000),
        norm(Math.max(1, cmp.gl.cagr10y), 8.5),
        norm(cmp.gl.tert, 95),
        norm(cmp.gl.popChg10yPct + 15, 50),
        clamp(112 - cmp.gl.pti * 3.6, 18, 96)
      ];
      const radR = isSlide ? 76 : (is34 ? 90 : 112);
      drawHexRadar(
        ctx, radX + radarW / 2, y + chartBandH / 2 + 12, radR, radAxes,
        [
          { values: cnRadVals, stroke: navy, fill: 'rgba(42,82,130,0.22)' },
          { values: glRadVals, stroke: gold, fill: 'rgba(161,122,56,0.22)' }
        ],
        border, ink, sub
      );
      y += chartBandH + 16;

      // BAND 3: Butterfly Mirrored Comparison Bars + Industry Stacked Composition
      if (!isSlide) {
        const bfCardH = is34 ? 320 : 374;
        ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, bfCardH);
        ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, bfCardH);
        ctx.fillStyle = ink; ctx.font = 'bold 16px sans-serif';
        ctx.fillText(`宏微观核心指标镜像对比（左：${cmp.cn.zh}  vs  右：${cmp.gl.zh}）`, pad + 16, y + 26);

        const bfRows = [
          { label: 'GDP 总量 (USD)', leftVal: cmp.cn.gdpUsd, rightVal: cmp.gl.gdpUsd, leftText: fmtUsdBn(cmp.cn.gdpUsd), rightText: fmtUsdBn(cmp.gl.gdpUsd) },
          { label: '人均 GDP (USD)', leftVal: cmp.cn.pcUsd, rightVal: cmp.gl.pcUsd, leftText: fmtUsdInt(cmp.cn.pcUsd), rightText: fmtUsdInt(cmp.gl.pcUsd) },
          { label: '10 年复合增速', leftVal: Math.max(0.4, cmp.cn.cagr10y), rightVal: Math.max(0.4, cmp.gl.cagr10y), leftText: `${cmp.cn.cagr10y}%`, rightText: `${cmp.gl.cagr10y}%`, max: 9 },
          { label: '都市圈人口规模', leftVal: cmp.cn.popWan, rightVal: cmp.gl.popWan, leftText: `${cmp.cn.popWan}万`, rightText: `${cmp.gl.popWan}万` },
          { label: '房价收入比 (低更优)', leftVal: cmp.cn.pti, rightVal: cmp.gl.pti, leftText: `${cmp.cn.pti}×`, rightText: `${cmp.gl.pti}×`, max: 28 }
        ];
        const bfUsed = drawButterflyBars(ctx, pad + 16, y + 40, innerW - 32, bfRows, navy, gold, ink, sub, track);

        // Industry Stacked Bars right below butterfly
        const indY = y + 46 + bfUsed;
        const barW2 = (innerW - 56) / 2;
        ctx.fillStyle = sub; ctx.font = '700 12px sans-serif';
        ctx.fillText(`${cmp.cn.zh} 产业结构（二产 ${cmp.cn.sec}% · 三产 ${cmp.cn.tert}%）`, pad + 16, indY + 12);
        drawStackedBar(ctx, pad + 16, indY + 18, barW2, 20, [
          { pct: Math.max(0, 100 - cmp.cn.sec - cmp.cn.tert), color: '#94A3B8' },
          { pct: cmp.cn.sec, color: navy, label: `二产 ${cmp.cn.sec}%` },
          { pct: cmp.cn.tert, color: '#3F6E5C', label: `三产 ${cmp.cn.tert}%` }
        ]);
        ctx.fillStyle = sub; ctx.font = '500 11.5px sans-serif';
        wrapCanvasText(ctx, `支柱：${cmp.cn.pillars.slice(0, 4).join(' · ')}`, pad + 16, indY + 56, barW2, 16, 1);

        const rx2 = pad + 40 + barW2;
        ctx.fillStyle = sub; ctx.font = '700 12px sans-serif';
        ctx.fillText(`${cmp.gl.zh} 产业结构（二产 ${cmp.gl.sec}% · 三产 ${cmp.gl.tert}%）`, rx2, indY + 12);
        drawStackedBar(ctx, rx2, indY + 18, barW2, 20, [
          { pct: Math.max(0, 100 - cmp.gl.sec - cmp.gl.tert), color: '#94A3B8' },
          { pct: cmp.gl.sec, color: '#64748B', label: `二产 ${cmp.gl.sec}%` },
          { pct: cmp.gl.tert, color: gold, label: `三产 ${cmp.gl.tert}%` }
        ]);
        ctx.fillStyle = sub; ctx.font = '500 11.5px sans-serif';
        wrapCanvasText(ctx, `支柱：${cmp.gl.pillars.slice(0, 4).join(' · ')}`, rx2, indY + 56, barW2, 16, 1);
        y += bfCardH + 16;

        // Extra chart band on 2x Long Poster (1080x1920): 2016-2025 Real GDP Growth % Dual-Line Comparison
        if (!is34) {
          const grH = 264;
          ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, grH);
          ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, grH);
          ctx.fillStyle = ink; ctx.font = 'bold 16px sans-serif';
          ctx.fillText(`2016–2025 年度实际 GDP 增速轨迹对照（${cmp.cn.zh} vs ${cmp.gl.zh} · 单位 %）`, pad + 16, y + 26);

          const cnGr = (cnRaw?.growth || []).slice(0, 10);
          const glGr = (glRaw?.gdpGrowth || []).slice(0, 10);
          const allGr = [...cnGr, ...glGr].filter(Number.isFinite);
          const minG = Math.min(-4, Math.min(...allGr) - 1);
          const maxG = Math.max(10, Math.max(...allGr) + 1.5);
          const gx0 = pad + 52, gy0 = y + 46, gw0 = innerW - 84, gh0 = grH - 80;
          const stepG = gw0 / Math.max(1, yrs10.length - 1);
          const yOfG = (v) => gy0 + gh0 - ((v - minG) / (maxG - minG)) * gh0;

          // Zero baseline & grid
          const zY = yOfG(0);
          ctx.strokeStyle = border; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(gx0, zY); ctx.lineTo(gx0 + gw0, zY); ctx.stroke();
          [-5, 0, 5, 10].forEach((tk) => {
            if (tk >= minG && tk <= maxG) {
              const ty = yOfG(tk);
              ctx.strokeStyle = track; ctx.beginPath(); ctx.moveTo(gx0, ty); ctx.lineTo(gx0 + gw0, ty); ctx.stroke();
              ctx.fillStyle = sub; ctx.font = '500 11px sans-serif'; ctx.textAlign = 'right';
              ctx.fillText(`${tk}%`, gx0 - 8, ty + 4);
            }
          });
          ctx.textAlign = 'left';

          yrs10.forEach((yr, i) => {
            ctx.fillStyle = sub; ctx.font = '600 11px sans-serif'; ctx.textAlign = 'center';
            ctx.fillText(`20${yr}`, gx0 + i * stepG, gy0 + gh0 + 18);
          });
          ctx.textAlign = 'left';

          [
            { name: cmp.cn.zh, arr: cnGr, col: navy },
            { name: cmp.gl.zh, arr: glGr, col: gold }
          ].forEach((sr, sIdx) => {
            ctx.beginPath();
            sr.arr.forEach((v, i) => {
              const px = gx0 + i * stepG, py = yOfG(v);
              if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
            });
            ctx.strokeStyle = sr.col; ctx.lineWidth = 2.8; ctx.stroke();
            sr.arr.forEach((v, i) => {
              const px = gx0 + i * stepG, py = yOfG(v);
              ctx.fillStyle = sr.col; ctx.beginPath(); ctx.arc(px, py, 3.8, 0, Math.PI * 2); ctx.fill();
              if (i === 0 || i === 4 || i === sr.arr.length - 1) {
                ctx.font = 'bold 11px Georgia, serif'; ctx.textAlign = 'center';
                ctx.fillText(`${v}%`, px, py + (sIdx === 0 ? -9 : 16));
              }
            });
            ctx.textAlign = 'left';
          });

          ctx.fillStyle = navy; ctx.fillRect(pad + innerW - 210, y + 14, 14, 4);
          ctx.fillStyle = ink; ctx.font = '700 12px sans-serif'; ctx.fillText(cmp.cn.zh, pad + innerW - 190, y + 20);
          ctx.fillStyle = gold; ctx.fillRect(pad + innerW - 110, y + 14, 14, 4);
          ctx.fillStyle = ink; ctx.fillText(cmp.gl.zh, pad + innerW - 90, y + 20);
          y += grH + 16;
        }
      }

      // BAND 4: Tight 2x2 Action & Industry Insight Cards (ZERO DEAD WHITESPACE!)
      const remH = H - y - 62;
      const cards4 = [
        { tag: '01 产业错位与商业机会', color: navy, text: `${cmp.industryCompare} 机会：${cmp.opportunities.slice(0, 2).join('；')}` },
        { tag: '02 普通人 · 职业与技能', color: green, text: cmp.ordinaryPerson.career },
        { tag: '03 普通人 · 地域与资产', color: gold, text: cmp.ordinaryPerson.asset },
        { tag: '04 务实机会与避坑底线', color: red, text: `机会：${cmp.ordinaryPerson.sideBusiness} 避坑：${cmp.ordinaryPerson.avoid}` }
      ];
      if (isSlide) {
        const cw = (innerW - 36) / 4;
        cards4.forEach((c4, idx) => {
          const cx = pad + idx * (cw + 12);
          ctx.fillStyle = card; ctx.fillRect(cx, y, cw, remH);
          ctx.strokeStyle = border; ctx.strokeRect(cx, y, cw, remH);
          ctx.fillStyle = c4.color; ctx.fillRect(cx, y, cw, 4);
          ctx.fillStyle = c4.color; ctx.font = 'bold 14.5px sans-serif';
          ctx.fillText(c4.tag, cx + 14, y + 28);
          ctx.fillStyle = ink; ctx.font = '500 13.5px sans-serif';
          wrapCanvasText(ctx, c4.text, cx + 14, y + 54, cw - 28, 22, 8);
        });
      } else {
        const cw = (innerW - 14) / 2;
        const ch = (remH - 12) / 2;
        cards4.forEach((c4, idx) => {
          const col = idx % 2, row = Math.floor(idx / 2);
          const cx = pad + col * (cw + 14), cy = y + row * (ch + 12);
          ctx.fillStyle = card; ctx.fillRect(cx, cy, cw, ch);
          ctx.strokeStyle = border; ctx.strokeRect(cx, cy, cw, ch);
          ctx.fillStyle = c4.color; ctx.fillRect(cx, cy, 4, ch);
          ctx.fillStyle = c4.color; ctx.font = 'bold 15px "Noto Serif SC", serif';
          ctx.fillText(c4.tag, cx + 16, cy + 28);
          ctx.fillStyle = ink; ctx.font = '500 14px sans-serif';
          const maxLn = ch > 220 ? 8 : 5;
          wrapCanvasText(ctx, c4.text, cx + 16, cy + 54, cw - 30, 23, maxLn);
        });
      }

    // ==================== TOPIC 2: SINGLE GLOBAL CITY DOSSIER INFOGRAPHIC ====================
    } else if (cfg.topic === 'city_dossier') {
      const city = state.globalData.cities.find((c) => c.id === cfg.globalCityId) || state.globalData.cities[0];
      ctx.fillStyle = ink; ctx.font = `bold ${isSlide ? 36 : 42}px "Noto Serif SC", Georgia, serif`;
      ctx.fillText(`${city.zh} · 2016–2026E 经济档案信息图`, pad, y);
      ctx.fillStyle = sub; ctx.font = '600 16.5px sans-serif';
      ctx.fillText(`${city.en} · ${city.countryZh}  |  ${city.economyType === 'developed' ? '发达经济体' : '新兴高增经济体'} · GaWC ${city.gawc} · 位次 #${city.rank2026} (${city.rankDelta >= 0 ? '↑' + city.rankDelta : '↓' + Math.abs(city.rankDelta)})`, pad, y + 30);
      ctx.fillStyle = gold; ctx.font = '700 15.5px sans-serif';
      ctx.fillText(`“${city.dossier.keyword}”`, pad, y + 54);
      y += 74;

      // 4 KPI Cards
      const kpis = [
        ['2026E 名义 GDP', fmtUsdBn(city.gdpUsd[10]), `2016 ${fmtUsdBn(city.gdpUsd[0])} · 10Y CAGR ${city.gdpCagr10y}%`, navy],
        ['人均 GDP / 中位薪资', fmtUsdInt(city.pcUsd[10]), `白领中位年薪约 ${fmtUsdInt(city.micro.medianWageUsd)}`, gold],
        ['人口与人才池', `${city.popWan[10]} 万`, `10Y ${city.popChg10yPct >= 0 ? '+' : ''}${city.popChg10yPct}% · 中位龄 ${city.demographics.medianAge}岁`, green],
        ['居住负担 / 预测动能', `${city.micro.priceToIncome}× / ${city.forecast.momentumScore}分`, `26–30 预测 ${city.forecast.cagr2026_2030Low}%–${city.forecast.cagr2026_2030High}%/年`, city.micro.priceToIncome > 15 ? red : navy]
      ];
      const kw = (innerW - 36) / 4, kh = 96;
      kpis.forEach((k, i) => {
        const kx = pad + i * (kw + 12);
        ctx.fillStyle = card; ctx.fillRect(kx, y, kw, kh);
        ctx.strokeStyle = border; ctx.strokeRect(kx, y, kw, kh);
        ctx.fillStyle = k[3]; ctx.fillRect(kx, y, kw, 3.5);
        ctx.fillStyle = sub; ctx.font = '600 12px sans-serif'; ctx.fillText(k[0], kx + 12, y + 24);
        ctx.fillStyle = ink; ctx.font = 'bold 24px Georgia, serif'; ctx.fillText(k[1], kx + 12, y + 56);
        ctx.fillStyle = sub; ctx.font = '500 11.5px sans-serif'; ctx.fillText(k[2], kx + 12, y + 80);
      });
      y += kh + 16;

      // Dual-Axis 11Y GDP & Growth Chart
      const chartH = isSlide ? 225 : (is34 ? 255 : 300);
      ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, chartH);
      ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, chartH);
      ctx.fillStyle = ink; ctx.font = 'bold 16px sans-serif';
      ctx.fillText('2016–2026E 十年名义 GDP 柱图（十亿美元）× 实际 GDP 增速折线（%）', pad + 18, y + 28);
      const cpX = pad + 52, cpY = y + 48, cpW = innerW - 84, cpH = chartH - 84;
      const maxGdp = Math.max(...city.gdpUsd) * 1.16;
      const minGr = Math.min(-6, Math.min(...city.gdpGrowth) - 1);
      const maxGr = Math.max(10, Math.max(...city.gdpGrowth) + 1.5);
      const step = cpW / 11, bw = Math.min(44, step * 0.52);
      city.gdpUsd.forEach((v, i) => {
        const cx = cpX + step * i + step / 2, bh = (v / maxGdp) * cpH;
        ctx.fillStyle = i === 10 ? gold : 'rgba(42,82,130,0.42)';
        ctx.fillRect(cx - bw / 2, cpY + cpH - bh, bw, bh);
        ctx.fillStyle = sub; ctx.font = '600 11.5px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText(state.globalData.yearLabels[i], cx, cpY + cpH + 17);
      });
      ctx.beginPath(); ctx.strokeStyle = gold; ctx.lineWidth = 3;
      city.gdpGrowth.forEach((g, i) => {
        const cx = cpX + step * i + step / 2, gy = cpY + cpH - ((g - minGr) / (maxGr - minGr)) * cpH;
        if (i === 0) ctx.moveTo(cx, gy); else ctx.lineTo(cx, gy);
      });
      ctx.stroke();
      city.gdpGrowth.forEach((g, i) => {
        const cx = cpX + step * i + step / 2, gy = cpY + cpH - ((g - minGr) / (maxGr - minGr)) * cpH;
        ctx.fillStyle = gold; ctx.beginPath(); ctx.arc(cx, gy, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = ink; ctx.font = 'bold 11.5px sans-serif';
        ctx.fillText(`${g > 0 ? '+' : ''}${g}%`, cx, gy - 9);
      });
      ctx.textAlign = 'left';
      y += chartH + 16;

      // Visual Band: Left = 2016 vs 2026 Industry + 4 Momentum Factors Bars | Right = 3 Micro/Demo Donut Rings + Cost Gauge
      const midH = isSlide ? 210 : (is34 ? 278 : 340);
      const leftW = Math.round(innerW * 0.54), rightW = innerW - leftW - 14;
      ctx.fillStyle = card; ctx.fillRect(pad, y, leftW, midH); ctx.strokeStyle = border; ctx.strokeRect(pad, y, leftW, midH);
      ctx.fillStyle = ink; ctx.font = 'bold 15.5px sans-serif';
      ctx.fillText('产业十年演进（2016 → 2026E）与四因子动能拆解', pad + 16, y + 26);

      ctx.fillStyle = sub; ctx.font = '600 12px sans-serif';
      ctx.fillText(`2016 结构：二产 ${city.industry2016.secondary}% · 三产 ${city.industry2016.tertiary}%`, pad + 16, y + 50);
      drawStackedBar(ctx, pad + 16, y + 56, leftW - 32, 18, [
        { pct: city.industry2016.primary, color: '#94A3B8' },
        { pct: city.industry2016.secondary, color: navy, label: `${city.industry2016.secondary}%` },
        { pct: city.industry2016.tertiary, color: gold, label: `${city.industry2016.tertiary}%` }
      ]);
      ctx.fillStyle = sub; ctx.font = '600 12px sans-serif';
      ctx.fillText(`2026 结构：二产 ${city.industry2026.secondary}% · 三产 ${city.industry2026.tertiary}%`, pad + 16, y + 92);
      drawStackedBar(ctx, pad + 16, y + 98, leftW - 32, 18, [
        { pct: city.industry2026.primary, color: '#94A3B8' },
        { pct: city.industry2026.secondary, color: navy, label: `${city.industry2026.secondary}%` },
        { pct: city.industry2026.tertiary, color: gold, label: `${city.industry2026.tertiary}%` }
      ]);

      const f = city.forecast.factors;
      const facRows = [
        ['十年增速 (35%)', f.cagr, gold],
        ['人口红利 (25%)', f.demographic, green],
        ['研发创新 (20%)', f.innovation, navy],
        ['FDI 开放 (20%)', f.fdi, ink]
      ];
      const fStep = Math.max(24, (midH - 134) / 4);
      facRows.forEach((fr, idx) => {
        const fy = y + 132 + idx * fStep;
        ctx.fillStyle = sub; ctx.font = '600 12px sans-serif'; ctx.fillText(fr[0], pad + 16, fy + 11);
        const bx = pad + 126, bw2 = leftW - 186;
        ctx.fillStyle = track; ctx.fillRect(bx, fy + 1, bw2, 12);
        ctx.fillStyle = fr[2]; ctx.fillRect(bx, fy + 1, bw2 * (fr[1] / 100), 12);
        ctx.fillStyle = ink; ctx.font = 'bold 12.5px Georgia, serif'; ctx.textAlign = 'right';
        ctx.fillText(`${fr[1]}`, pad + leftW - 16, fy + 11); ctx.textAlign = 'left';
      });

      // Right: Micro & Demographic Rings
      const rX = pad + leftW + 14;
      ctx.fillStyle = card; ctx.fillRect(rX, y, rightW, midH); ctx.strokeStyle = border; ctx.strokeRect(rX, y, rightW, midH);
      ctx.fillStyle = ink; ctx.font = 'bold 15.5px sans-serif';
      ctx.fillText('人口素质、微观体感与营商仪表', rX + 16, y + 26);

      const ringR = isSlide ? 30 : 38;
      const ringY = y + (isSlide ? 84 : 104);
      const rGap = rightW / 3;
      drawDonutRing(ctx, rX + rGap * 0.5, ringY, ringR, city.demographics.collegePct, `${city.demographics.collegePct}%`, '高教占比', navy, track, ink, sub);
      drawDonutRing(ctx, rX + rGap * 1.5, ringY, ringR, city.competitiveness.taxBizScore, `${city.competitiveness.taxBizScore}`, '营商便利', green, track, ink, sub);
      drawDonutRing(ctx, rX + rGap * 2.5, ringY, ringR, clamp(100 - city.micro.rentBurdenPct, 20, 95), `${city.micro.rentBurdenPct}%`, '房租占收入', city.micro.rentBurdenPct > 35 ? red : gold, track, ink, sub);

      // Cost & R&D horizontal gauges below rings
      const gY = ringY + ringR + 40;
      const microBars = [
        ['生活成本 (NY=100)', city.micro.costOfLivingIndex, 115, gold, `${city.micro.costOfLivingIndex}`],
        ['R&D 研发强度', city.competitiveness.rdPct, 6.5, navy, `${city.competitiveness.rdPct}%`],
        ['外籍人口占比', city.demographics.expatPct, 90, green, `${city.demographics.expatPct}%`]
      ];
      microBars.forEach((mb, idx) => {
        const my = gY + idx * (isSlide ? 22 : 34);
        if (my < y + midH - 14) {
          ctx.fillStyle = sub; ctx.font = '600 11.5px sans-serif'; ctx.fillText(mb[0], rX + 16, my + 10);
          const bx = rX + 136, bw3 = rightW - 202;
          ctx.fillStyle = track; ctx.fillRect(bx, my + 1, bw3, 10);
          ctx.fillStyle = mb[3]; ctx.fillRect(bx, my + 1, bw3 * clamp(mb[1] / mb[2], 0.04, 1), 10);
          ctx.fillStyle = ink; ctx.font = 'bold 12px Georgia, serif'; ctx.textAlign = 'right';
          ctx.fillText(mb[4], rX + rightW - 16, my + 10); ctx.textAlign = 'left';
        }
      });
      y += midH + 16;

      // Bottom Band: 3 Tight Editorial Summary Cards filling exact remaining height
      const remH = H - y - 62;
      const cols3 = [
        { title: '核心支柱与优势护城河', color: navy, lines: [`支柱：${city.pillars.join(' / ')}`, ...city.dossier.strengths.slice(0, 2)] },
        { title: '结构性短板与风险预警', color: red, lines: city.dossier.risks.slice(0, 3) },
        { title: '2026–2030 预测与普通人观察', color: gold, lines: [city.dossier.outlook, ...city.dossier.citizenTips.slice(0, 2)] }
      ];
      const cw3 = (innerW - 24) / 3;
      cols3.forEach((c3, idx) => {
        const bx = pad + idx * (cw3 + 12);
        ctx.fillStyle = card; ctx.fillRect(bx, y, cw3, remH);
        ctx.strokeStyle = border; ctx.strokeRect(bx, y, cw3, remH);
        ctx.fillStyle = c3.color; ctx.fillRect(bx, y, cw3, 3.5);
        ctx.fillStyle = c3.color; ctx.font = 'bold 15px "Noto Serif SC", serif';
        ctx.fillText(c3.title, bx + 14, y + 28);
        ctx.fillStyle = ink; ctx.font = '500 13px sans-serif';
        let ty = y + 52;
        c3.lines.forEach((ln) => {
          if (ty < y + remH - 18) {
            ty = wrapCanvasText(ctx, `• ${ln}`, bx + 14, ty, cw3 - 28, 21, remH > 320 ? 4 : 2) + 8;
          }
        });
      });

    // ==================== TOPIC 3: CHINA 36-CITY HEALTH STACKED INFOGRAPHIC ====================
    } else {
      const focusCn = state.chinaHealth.find((h) => h.id === cfg.cnCityId) || state.chinaHealth[0];
      ctx.fillStyle = ink; ctx.font = `bold ${isSlide ? 34 : 38}px "Noto Serif SC", Georgia, serif`;
      ctx.fillText('中国 36 城发展健康度量化测评信息图', pad, y);
      ctx.fillStyle = sub; ctx.font = '600 15.5px sans-serif';
      ctx.fillText('六维公开模型拼接拆解：增长(20%) · 产业(20%) · 人口(18%) · 收入居住(16%) · 开放(14%) · 抗周期(12%)', pad, y + 28);
      y += 48;

      const dimColors = [
        { key: 'growth',       label: '增长20%', w: 0.20, color: '#166534' },
        { key: 'industry',     label: '产业20%', w: 0.20, color: '#2A5282' },
        { key: 'population',   label: '人口18%', w: 0.18, color: '#A17A38' },
        { key: 'incomeLiving', label: '居住16%', w: 0.16, color: '#7C3AED' },
        { key: 'openness',     label: '开放14%', w: 0.14, color: '#0E7490' },
        { key: 'resilience',   label: '韧性12%', w: 0.12, color: '#64748B' }
      ];

      // Top Spotlight Card: Focus China City 6-Dimension Radar + Dimension Bars
      if (focusCn) {
        const spotH = isSlide ? 235 : 275;
        ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, spotH);
        ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, spotH);
        ctx.fillStyle = gold; ctx.fillRect(pad, y, innerW, 3.5);
        ctx.fillStyle = ink; ctx.font = 'bold 18px "Noto Serif SC", serif';
        ctx.fillText(`焦点体检：${focusCn.zh}（第 #${focusCn.rank} 名 · ${focusCn.totalScore} 分 · ${focusCn.grade} 级 · ${focusCn.statusZh}）`, pad + 18, y + 30);

        const radCx = pad + 165, radCy = y + spotH / 2 + 16, radR = isSlide ? 68 : 82;
        drawHexRadar(
          ctx, radCx, radCy, radR,
          ['增长动能', '产业含金', '人口吸引', '收入居住', '开放协同', '抗周期'],
          [{ values: dimColors.map((d) => focusCn.dimensions[d.key]), stroke: navy, fill: 'rgba(42,82,130,0.24)' }],
          border, ink, sub
        );

        const barStartX = pad + 340, barAreaW = innerW - 360;
        const stepH = (spotH - 56) / 6;
        dimColors.forEach((d, idx) => {
          const score = focusCn.dimensions[d.key];
          const by = y + 46 + idx * stepH;
          ctx.fillStyle = sub; ctx.font = '600 12.5px sans-serif';
          ctx.fillText(d.label, barStartX, by + 13);
          const bx = barStartX + 74, bw4 = barAreaW - 134;
          ctx.fillStyle = track; ctx.fillRect(bx, by + 3, bw4, 13);
          ctx.fillStyle = d.color; ctx.fillRect(bx, by + 3, bw4 * (score / 100), 13);
          ctx.fillStyle = ink; ctx.font = 'bold 13px Georgia, serif'; ctx.textAlign = 'right';
          ctx.fillText(`${score}`, barStartX + barAreaW, by + 14);
          ctx.textAlign = 'left';
        });
        y += spotH + 14;
      }

      // Legend Strip for Stacked Leaderboard
      ctx.fillStyle = sub; ctx.font = '600 11.5px sans-serif';
      let lx = pad;
      dimColors.forEach((d) => {
        ctx.fillStyle = d.color; ctx.fillRect(lx, y + 2, 12, 10);
        ctx.fillStyle = sub; ctx.fillText(d.label, lx + 16, y + 11);
        lx += 86;
      });
      y += 22;

      // Stacked 6-Dimension Horizontal Bars Leaderboard (fills exact remaining height!)
      const remH = H - y - 62;
      const topN = isSlide ? 9 : (is34 ? 14 : 20);
      const list = state.chinaHealth.slice(0, topN);
      const rowH = remH / list.length;
      list.forEach((h, i) => {
        const ry = y + i * rowH;
        const isFocus = focusCn && h.id === focusCn.id;
        ctx.fillStyle = isFocus ? 'rgba(161,122,56,0.12)' : (i % 2 === 0 ? card : bg);
        ctx.fillRect(pad, ry, innerW, rowH - 3);
        ctx.strokeStyle = isFocus ? gold : border;
        ctx.strokeRect(pad, ry, innerW, rowH - 3);

        ctx.fillStyle = ink; ctx.font = 'bold 15px Georgia, serif';
        ctx.fillText(`#${h.rank}`, pad + 12, ry + rowH * 0.62);
        ctx.font = 'bold 15.5px sans-serif';
        ctx.fillText(h.zh, pad + 56, ry + rowH * 0.62);
        ctx.fillStyle = sub; ctx.font = '500 12px sans-serif';
        ctx.fillText(`房价收入比 ${h.estPriceToIncome}×`, pad + 138, ry + rowH * 0.62);

        // 6-segment stacked score contribution bar
        const sbX = pad + 266, sbW = innerW - 395, sbH = Math.min(18, rowH * 0.48);
        const sbY = ry + (rowH - 3 - sbH) / 2;
        ctx.fillStyle = track; ctx.fillRect(sbX, sbY, sbW, sbH);
        let curX = sbX;
        dimColors.forEach((d) => {
          const contrib = (h.dimensions[d.key] || 0) * d.w;
          const sw = (contrib / 100) * sbW;
          ctx.fillStyle = d.color;
          ctx.fillRect(curX, sbY, sw, sbH);
          curX += sw;
        });

        ctx.textAlign = 'right';
        ctx.fillStyle = h.totalScore >= 80 ? gold : ink;
        ctx.font = 'bold 16px Georgia, serif';
        ctx.fillText(`${h.totalScore} (${h.grade})`, pad + innerW - 14, ry + rowH * 0.64);
        ctx.textAlign = 'left';
      });
    }

    // Editorial Footer
    ctx.strokeStyle = border;
    ctx.beginPath(); ctx.moveTo(pad, H - 48); ctx.lineTo(W - pad, H - 48); ctx.stroke();
    ctx.fillStyle = sub; ctx.font = '500 12.5px sans-serif';
    ctx.fillText('数据来源：IMF / World Bank / OECD / 国家统计局 / FinHub 2016–2026E 量化研究库 · 仅供客观分析参考', pad, H - 22);
    ctx.textAlign = 'right';
    ctx.fillText('finhub.chenzhe223.workers.dev', W - pad, H - 22);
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
      if (key !== 'sortBy' && val !== 'all') state.tableExpanded = true;
      render();
    },
    onSearchCompStart() {
      isSearchComposing = true;
    },
    onSearchCompEnd(val) {
      isSearchComposing = false;
      this.setSearchQuery(val, null, true);
    },
    setSearchQuery(val, evt, force) {
      if (!force && (isSearchComposing || (evt && evt.isComposing))) return;
      const el = document.getElementById('fhgc-city-search');
      const pos = el ? el.selectionStart : null;
      state.query = val;
      render();
      const next = document.getElementById('fhgc-city-search');
      if (next) {
        try { next.focus({ preventScroll: true }); } catch (_) { try { next.focus(); } catch (__) {} }
        const p = pos !== null ? Math.min(pos, next.value.length) : next.value.length;
        try { next.setSelectionRange(p, p); } catch (_) {}
      }
    },
    toggleTableExpanded() {
      const hasNarrow = state.economyType !== 'all' || state.worldTier !== 'all' || state.region !== 'all' || Boolean(state.query.trim());
      if (state.tableExpanded || hasNarrow) {
        state.tableExpanded = false;
        state.query = '';
        state.economyType = 'all';
        state.worldTier = 'all';
        state.region = 'all';
      } else {
        state.tableExpanded = true;
      }
      render();
    },
    resetOverviewFilters() {
      state.query = '';
      state.economyType = 'all';
      state.worldTier = 'all';
      state.region = 'all';
      render();
    },
    setTrendView(v) {
      state.trendView = v;
      render();
    },
    setTwinChartMode(mode) {
      state.twinChartMode = mode;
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
