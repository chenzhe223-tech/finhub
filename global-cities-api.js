// Global 50 Cities Economy & China Twin-City Benchmark Engine (/api/global-cities)
// Combines static curated 2016-2026E 50-city dataset with China 36-city health scoring
// and real-time twin-city comparison.

function r1(n) {
  return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0;
}

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'public, max-age=300',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

// Transparent 6-dimension China City Development Health Scoring Model (0..100)
// Inputs: cnCity from public/data/china-macro.json, optional reCity from public/data/realestate-china.json
export function computeChinaCityHealth(cnCity, reCity = null) {
  if (!cnCity) return null;
  const gdpUsd = Array.isArray(cnCity.gdpUsd) ? cnCity.gdpUsd : [];
  const gdpCny = Array.isArray(cnCity.gdpCny) ? cnCity.gdpCny : [];
  const growth = Array.isArray(cnCity.growth) ? cnCity.growth : [];
  const popWan = Array.isArray(cnCity.popWan) ? cnCity.popWan : [];
  const pcUsd = Array.isArray(cnCity.pcUsd) ? cnCity.pcUsd : [];

  const n = Math.max(1, gdpUsd.length - 1);
  const cagrUsd = gdpUsd.length >= 2 && gdpUsd[0] > 0
    ? (Math.pow(gdpUsd[gdpUsd.length - 1] / gdpUsd[0], 1 / n) - 1) * 100
    : 5.0;
  const cagrCny = gdpCny.length >= 2 && gdpCny[0] > 0
    ? (Math.pow(gdpCny[gdpCny.length - 1] / gdpCny[0], 1 / n) - 1) * 100
    : 6.0;
  const recentGrowth = growth.length >= 3
    ? (growth[growth.length - 1] + growth[growth.length - 2] + growth[growth.length - 3]) / 3
    : (growth[growth.length - 1] || 5.0);

  // 1. Growth Momentum (20%)
  const growthScore = clamp(
    (clamp(cagrCny, 1, 10) / 9.2) * 52 + (clamp(recentGrowth, 1, 8) / 7.2) * 48,
    25, 98
  );

  // 2. Industry Quality (20%): Tertiary + balanced advanced manufacturing + listed companies + private economy
  const tert = cnCity.industry?.tertiary ?? 60;
  const sec = cnCity.industry?.secondary ?? 35;
  const listedTotal = cnCity.listed?.total ?? 40;
  const privatePct = cnCity.ownership?.privatePct ?? 50;
  const tertBal = tert >= 52 && tert <= 84 ? 90 : (tert > 84 ? 82 : clamp(tert * 1.4, 45, 85));
  const mfgBonus = sec >= 22 && sec <= 45 ? 10 : 4;
  const listedScore = clamp(Math.log10(Math.max(10, listedTotal)) * 34, 30, 98);
  const privScore = clamp(privatePct * 1.35, 30, 96);
  const industryScore = clamp(tertBal * 0.35 + mfgBonus + listedScore * 0.35 + privScore * 0.25, 30, 98);

  // 3. Population Attraction (18%)
  const popStart = popWan[0] || 500;
  const popEnd = popWan[popWan.length - 1] || popStart;
  const popPct10y = ((popEnd - popStart) / Math.max(1, popStart)) * 100;
  const popAbs = Number.isFinite(cnCity.popChg10y) ? cnCity.popChg10y : (popEnd - popStart);
  const urbanPct = cnCity.urbanPct ?? 75;
  const popScore = clamp(
    50 + clamp(popPct10y, -12, 40) * 1.15 + clamp(popAbs / 50, -8, 16) + (urbanPct >= 75 ? 6 : 0),
    22, 98
  );

  // 4. Income & Living Affordability (16%)
  const latestPcUsd = pcUsd[pcUsd.length - 1] || 18000;
  const incomePart = clamp((latestPcUsd / 34000) * 88 + 10, 28, 98);
  // Estimate price-to-income: prefer realestate-china.json price if matched, else proxy by tier/per-capita
  let estPti = 11.5;
  if (reCity && Number.isFinite(reCity.priceToIncome)) {
    estPti = reCity.priceToIncome;
  } else if (reCity && Array.isArray(reCity.resalePrice) && reCity.resalePrice.length) {
    const sqm = reCity.resalePrice[reCity.resalePrice.length - 1];
    const pcCny = (cnCity.pcCny?.[cnCity.pcCny.length - 1] || 12) * 10000;
    // 90sqm household vs ~1.45x per-capita disposable proxy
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

  // 5. Openness & Cluster Synergy (14%)
  const foreignPct = cnCity.ownership?.foreignPct ?? 10;
  const netExp = cnCity.composition?.netExport ?? 3;
  const beltBonus = /长三角|粤港澳|京津冀|成渝/.test(cnCity.geo?.beltZh || '') ? 16 : 8;
  const opennessScore = clamp(
    42 + clamp(foreignPct * 1.8, 4, 34) + clamp(netExp * 1.2, -6, 16) + beltBonus,
    30, 98
  );

  // 6. Anti-Cycle Resilience (12%)
  const cons = cnCity.composition?.consumption ?? 50;
  const entitiesPerWan = ((cnCity.enterprises?.totalEntitiesWan || 100) / Math.max(100, popEnd)) * 100;
  let stdDev = 1.8;
  if (growth.length >= 4) {
    const mean = growth.reduce((a, b) => a + b, 0) / growth.length;
    const v = growth.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / growth.length;
    stdDev = Math.sqrt(v);
  }
  const resilienceScore = clamp(
    40 + clamp(cons * 0.55, 15, 42) + clamp(entitiesPerWan * 0.5, 5, 22) - clamp((stdDev - 1.5) * 4, 0, 15),
    32, 96
  );

  const totalScore = r1(
    growthScore * 0.20 +
    industryScore * 0.20 +
    popScore * 0.18 +
    incomeLivingScore * 0.16 +
    opennessScore * 0.14 +
    resilienceScore * 0.12
  );

  let grade = 'B';
  let statusZh = '转型承压 · 需破局';
  if (totalScore >= 82) { grade = 'A+'; statusZh = '卓越均衡 · 全球标杆级'; }
  else if (totalScore >= 76) { grade = 'A'; statusZh = '健康领跑 · 强磁吸极'; }
  else if (totalScore >= 70) { grade = 'B+'; statusZh = '稳健向好 · 具比较优势'; }
  else if (totalScore >= 64) { grade = 'B'; statusZh = '结构分化 · 存量优化期'; }
  else { grade = 'C+'; statusZh = '动能偏弱 · 警惕人口/产业外流'; }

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
    id: cnCity.id,
    zh: cnCity.zh,
    en: cnCity.en,
    tier: cnCity.tier,
    beltZh: cnCity.geo?.beltZh || '',
    totalScore,
    grade,
    statusZh,
    estPriceToIncome: r1(estPti),
    gdpUsdLatest: gdpUsd[gdpUsd.length - 1] || 0,
    pcUsdLatest: latestPcUsd,
    cagrUsd10y: r1(cagrUsd),
    cagrCny10y: r1(cagrCny),
    popEndWan: popEnd,
    popChg10yPct: r1(popPct10y),
    dimensions: {
      growth: r1(growthScore),
      industry: r1(industryScore),
      population: r1(popScore),
      incomeLiving: r1(incomeLivingScore),
      openness: r1(opennessScore),
      resilience: r1(resilienceScore)
    },
    topStrengths: sortedDims.slice(0, 2).map((d) => `${d.label} (${d.score})`),
    watchPoints: sortedDims.slice(-2).reverse().map((d) => `${d.label} (${d.score})`)
  };
}

export function computeAllChinaHealth(cnCities = [], reCities = []) {
  const reMap = new Map();
  for (const rc of reCities || []) {
    if (rc?.id) reMap.set(rc.id, rc);
  }
  const scored = (cnCities || [])
    .map((c) => computeChinaCityHealth(c, reMap.get(c.id) || null))
    .filter(Boolean)
    .sort((a, b) => b.totalScore - a.totalScore);
  scored.forEach((item, idx) => { item.rank = idx + 1; });
  return scored;
}

export function buildTwinCityComparison(cnCity, globalCity, cnHealth, presetBenchmarks = []) {
  if (!cnCity || !globalCity) return null;
  const preset = (presetBenchmarks || []).find(
    (b) => b.cnId === cnCity.id && b.globalId === globalCity.id
  ) || null;

  const cnGdpUsd = cnCity.gdpUsd?.[cnCity.gdpUsd.length - 1] || 0;
  const glGdpUsd = globalCity.gdpUsd?.[globalCity.gdpUsd.length - 1] || 0;
  const cnPcUsd = cnCity.pcUsd?.[cnCity.pcUsd.length - 1] || 0;
  const glPcUsd = globalCity.pcUsd?.[globalCity.pcUsd.length - 1] || 0;
  const cnTert = cnCity.industry?.tertiary ?? 60;
  const glTert = globalCity.industry2026?.tertiary ?? 75;
  const cnSec = cnCity.industry?.secondary ?? 35;
  const glSec = globalCity.industry2026?.secondary ?? 20;

  const gdpRatio = glGdpUsd > 0 ? r1((cnGdpUsd / glGdpUsd) * 100) : 0;
  const pcRatio = glPcUsd > 0 ? r1((cnPcUsd / glPcUsd) * 100) : 0;

  const autoIndustryCompare = preset?.industryCompare || (
    `${cnCity.zh}二产占比 ${cnSec}%、三产 ${cnTert}%，主导赛道为「${(cnCity.geo?.pillars || []).slice(0, 3).join('、')}」；` +
    `对标${globalCity.zh}（${globalCity.countryZh}，${globalCity.economyType === 'developed' ? '发达经济体' : '新兴经济体'}）二产 ${glSec}%、三产 ${glTert}%，` +
    `核心优势集中在「${(globalCity.pillars || []).slice(0, 3).join('、')}」。` +
    (glPcUsd > cnPcUsd
      ? `${cnCity.zh}当前人均 GDP 约为${globalCity.zh}的 ${pcRatio}%，制造与规模效率占优，但在高毛利研发与全球专业服务溢价上仍有较大追赶红利。`
      : `${cnCity.zh}当前人均 GDP 与基础设施综合效率已领先${globalCity.zh}，可反向向其输出供应链管理、数字基建与品牌标准。`)
  );

  const autoOpportunities = preset?.opportunities || [
    globalCity.economyType === 'developed'
      ? `对标${globalCity.zh}高附加值三产（${globalCity.pillars?.[0] || '现代服务'}），推动${cnCity.zh}本土产业向研发设计、工业软件与品牌溢价延伸`
      : `依托${cnCity.zh}完整制造与数字生态，面向${globalCity.zh}所在区域输出高性价比设备、消费品牌与数字化运营方案`,
    `结合${cnCity.zh}「${cnCity.geo?.pillars?.[0] || '支柱制造'}」与 AI 工具链提效，提升单位人力产值与出海毛利`,
    `借鉴${globalCity.zh}在营商效率（${globalCity.competitiveness?.taxBizScore || 80}分）或居住成本平衡上的经验，挖掘本地细分服务与银发/青年新消费`
  ];

  const autoOrdinaryPerson = preset?.ordinaryPerson || {
    career: globalCity.economyType === 'developed'
      ? `对照${globalCity.zh}（中位年薪约 $${globalCity.micro?.medianWageUsd?.toLocaleString()}），普通职场人应主动向高研发密度、跨国可交易技能（AI 工程、精密制造、专业服务）跃迁。`
      : `对照${globalCity.zh}（中位年龄 ${globalCity.demographics?.medianAge} 岁、10年增速 ${globalCity.gdpCagr10y}%），掌握跨境供应链、多语种市场拓展或海外电商运营能直接分享新兴增长红利。`,
    asset: `参考两地房价收入比（${cnCity.zh} 约 ${cnHealth?.estPriceToIncome || 12}× vs ${globalCity.zh} ${globalCity.micro?.priceToIncome}×），严控高杠杆单一房产敞口，保留流动性现金与跨市场稳健配置。`,
    sideBusiness: `围绕${cnCity.zh}优势产业带与${globalCity.zh}市场差，切入轻资产 B2B 选品、AI 多语种内容代运营、垂直技术咨询或本地精细化生活服务。`,
    avoid: `客观评估汇率、合规与本地税负，不盲目高杠杆追涨高房价都市房产，也不轻信脱离真实订单的“快速出海致富”故事。`
  };

  return {
    title: preset?.title || `${cnCity.zh} ↔ ${globalCity.zh}｜宏微观与产业双城对照`,
    isPreset: Boolean(preset),
    cn: {
      id: cnCity.id,
      zh: cnCity.zh,
      gdpUsd: cnGdpUsd,
      pcUsd: cnPcUsd,
      cagr10y: cnHealth?.cagrUsd10y ?? 0,
      popWan: cnHealth?.popEndWan ?? 0,
      popChg10yPct: cnHealth?.popChg10yPct ?? 0,
      secondaryPct: cnSec,
      tertiaryPct: cnTert,
      priceToIncome: cnHealth?.estPriceToIncome ?? 12,
      healthScore: cnHealth?.totalScore ?? 70,
      healthGrade: cnHealth?.grade ?? 'B+',
      pillars: cnCity.geo?.pillars || []
    },
    global: {
      id: globalCity.id,
      zh: globalCity.zh,
      countryZh: globalCity.countryZh,
      economyType: globalCity.economyType,
      worldTier: globalCity.worldTier,
      gawc: globalCity.gawc,
      gdpUsd: glGdpUsd,
      pcUsd: glPcUsd,
      cagr10y: globalCity.gdpCagr10y,
      popWan: globalCity.popWan?.[globalCity.popWan.length - 1] || 0,
      popChg10yPct: globalCity.popChg10yPct,
      secondaryPct: glSec,
      tertiaryPct: glTert,
      priceToIncome: globalCity.micro?.priceToIncome ?? 12,
      medianWageUsd: globalCity.micro?.medianWageUsd ?? 0,
      rdPct: globalCity.competitiveness?.rdPct ?? 0,
      medianAge: globalCity.demographics?.medianAge ?? 36,
      momentumScore: globalCity.forecast?.momentumScore ?? 70,
      pillars: globalCity.pillars || []
    },
    ratios: { gdpRatioPct: gdpRatio, pcRatioPct: pcRatio },
    industryCompare: autoIndustryCompare,
    opportunities: autoOpportunities,
    ordinaryPerson: autoOrdinaryPerson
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

export async function handleGlobalCitiesRequest(request, env, url) {
  if (url.pathname !== '/api/global-cities') return null;
  if (request.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type'
      }
    });
  }
  if (request.method !== 'GET') {
    return jsonResponse({ error: 'Method Not Allowed' }, 405);
  }

  try {
    const globalData = await loadStaticJson(env, url, '/data/global-cities.json');
    if (!globalData) {
      return jsonResponse({ error: 'global-cities.json unavailable' }, 503);
    }

    const region = url.searchParams.get('region') || 'all';
    const economyType = url.searchParams.get('economyType') || 'all';
    const worldTier = url.searchParams.get('worldTier') || 'all';
    const cityId = url.searchParams.get('cityId') || '';
    const compareCn = url.searchParams.get('compareCn') || '';
    const compareGlobal = url.searchParams.get('compareGlobal') || '';
    const includeHealth = url.searchParams.get('health') === '1' || Boolean(compareCn);

    let cities = globalData.cities || [];
    if (region !== 'all') cities = cities.filter((c) => c.region === region);
    if (economyType !== 'all') cities = cities.filter((c) => c.economyType === economyType);
    if (worldTier !== 'all') cities = cities.filter((c) => c.worldTier === worldTier);

    const selectedCity = cityId
      ? (globalData.cities || []).find((c) => c.id === cityId) || null
      : null;

    let chinaHealth = null;
    let comparison = null;
    if (includeHealth) {
      const [cnMacro, reChina] = await Promise.all([
        loadStaticJson(env, url, '/data/china-macro.json'),
        loadStaticJson(env, url, '/data/realestate-china.json')
      ]);
      const cnCities = cnMacro?.cities || [];
      const reCities = reChina?.cities || [];
      chinaHealth = computeAllChinaHealth(cnCities, reCities);

      if (compareCn && compareGlobal) {
        const cnObj = cnCities.find((c) => c.id === compareCn);
        const glObj = (globalData.cities || []).find((c) => c.id === compareGlobal);
        const healthObj = chinaHealth.find((h) => h.id === compareCn);
        comparison = buildTwinCityComparison(cnObj, glObj, healthObj, globalData.twinBenchmarks);
      }
    }

    return jsonResponse({
      meta: globalData.meta,
      years: globalData.years,
      yearLabels: globalData.yearLabels,
      summary: globalData.summary,
      filteredCount: cities.length,
      cities: cityId ? (selectedCity ? [selectedCity] : []) : cities,
      selectedCity,
      chinaHealth,
      comparison
    });
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Internal Error' }, 500);
  }
}
