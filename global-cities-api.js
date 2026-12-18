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
  // Estimate price-to-income: prefer realestate-china.json price5y.currentResale if matched, else clean tier proxy
  let estPti = 11.5;
  const resaleSqm = reCity?.price5y?.currentResale
    || (Array.isArray(reCity?.price5y?.resalePrice) ? reCity.price5y.resalePrice[reCity.price5y.resalePrice.length - 1] : null);
  const tierStr = cnCity.tier || '';
  const isStrictTier1 = !tierStr.includes('新一线') && /一线|特区|香港|澳门/.test(tierStr);
  if (reCity && Number.isFinite(reCity.priceToIncome)) {
    estPti = reCity.priceToIncome;
  } else if (Number.isFinite(resaleSqm) && resaleSqm > 0) {
    const pcCny = (cnCity.pcCny?.[cnCity.pcCny.length - 1] || 12) * 10000;
    // 90sqm home / 2-earner household disposable income proxy (~0.88x GDP per capita, floor 110k CNY)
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

  const glPti = globalCity.micro?.priceToIncome ?? 12;
  const cnPti = cnHealth?.estPriceToIncome ?? 12;
  const glAge = globalCity.demographics?.medianAge ?? 36;
  const glRd = globalCity.competitiveness?.rdPct ?? 1.5;
  const glWage = globalCity.micro?.medianWageUsd ?? 20000;
  const glCol = globalCity.micro?.costOfLivingIndex ?? 60;
  const cnListed = cnCity.listed?.total ?? 0;
  const cnPriv = cnCity.ownership?.privatePct ?? 50;

  // Data-driven contextual diagnosis (zero generic filler for any 36 x 50 dynamic pair)
  const autoIndustryCompare = preset?.industryCompare || (
    `${cnCity.zh}二产 ${cnSec}% / 三产 ${cnTert}%（境内外上市 ${cnListed} 家、民企占比 ${cnPriv}%），主导赛道为「${(cnCity.geo?.pillars || []).slice(0, 3).join('、')}」；` +
    `对标${globalCity.zh}（${globalCity.countryZh}，${globalCity.economyType === 'developed' ? '发达经济体' : '新兴高增经济体'}）二产 ${glSec}% / 三产 ${glTert}%（研发强度 ${glRd}%、跨国总部 ${globalCity.competitiveness?.hqCount || 0} 家），核心强项在「${(globalCity.pillars || []).slice(0, 3).join('、')}」。` +
    (glPcUsd > cnPcUsd
      ? `${cnCity.zh}人均 GDP 约为${globalCity.zh}的 ${pcRatio}%（近 10 年增速 ${cnHealth?.cagrUsd10y ?? 0}% vs ${globalCity.gdpCagr10y}%），${cnSec > glSec ? '制造规模与供应链响应占优，但研发密度与品牌定价权仍存在可观追赶溢价' : '正处在向高端专业服务与原始创新跃迁的关键窗口'}。`
      : `${cnCity.zh}人均产值与综合基建效率已领先${globalCity.zh}，具备向其所在区域反向输出装备、消费品牌与数字化运营标准的先发优势。`)
  );

  const dynOpps = [];
  if (glRd >= 4.0) {
    dynOpps.push(`高研发密度对标：${globalCity.zh}研发投入达 ${glRd}%（锚定${globalCity.pillars?.[0] || '前沿科创'}），${cnCity.zh}可聚焦工业软件、高端元器件与专利国产替代以抬升毛利`);
  } else if (globalCity.economyType === 'emerging' && glAge <= 33) {
    dynOpps.push(`年轻市场出海增量：${globalCity.zh}中位年龄仅 ${glAge} 岁、10 年增速 ${globalCity.gdpCagr10y}%，适合${cnCity.zh}优势制造与消费品牌输出供应链及本地化渠道`);
  } else {
    dynOpps.push(`错位互补机会：依托${cnCity.zh}「${cnCity.geo?.pillars?.[0] || '支柱产业'}」制造效率，切入${globalCity.zh}「${globalCity.pillars?.[0] || '现代服务'}」高附加值协同环节`);
  }
  if (glAge >= 43) {
    dynOpps.push(`老龄化先导周期镜鉴：${globalCity.zh}中位年龄已达 ${glAge} 岁，可提前 10 年把其验证成熟的银发康养、医疗器械与高质价比存量服务模式引入${cnCity.zh}`);
  } else {
    dynOpps.push(`AI 与数字效率放大：将${cnCity.zh}完整产业链（${cnListed} 家上市集群）与 AI 质检、跨境数字营销结合，拉高单位人力产值`);
  }
  if (glPti >= 16) {
    dynOpps.push(`居住成本剪刀差红利：${globalCity.zh}房价收入比高达 ${glPti}×（青年置业承压），${cnPti < glPti ? `${cnCity.zh}约 ${cnPti}× 的相对可控居住成本恰是争夺高端研发人才的核心护城河` : '两地均需重视保障房/租购并举对青年留存的托底作用'}`);
  } else {
    dynOpps.push(`低制度/居住成本启示：${globalCity.zh}房价收入比控制在 ${glPti}×、营商评分 ${globalCity.competitiveness?.taxBizScore || 80}，提示${cnCity.zh}以低生活门槛与产业配套留住青年工程师`);
  }
  const autoOpportunities = preset?.opportunities || dynOpps;

  const autoOrdinaryPerson = preset?.ordinaryPerson || {
    career: glRd >= 4.0
      ? `对照${globalCity.zh}（研发 ${glRd}%、中位年薪 ${glWage.toLocaleString()} 美元），普通人切忌停留在纯重复岗位，优先向 AI 工程、精密装备、芯片/医药研发或跨国技术服务迁移。`
      : (globalCity.economyType === 'emerging'
        ? `对照${globalCity.zh}（中位年龄 ${glAge} 岁、10 年增速 ${globalCity.gdpCagr10y}%），掌握跨境供应链、外语商拓与海外电商操盘能直接分享新兴增长溢价。`
        : `对照${globalCity.zh}（三产占比 ${glTert}%、中位薪 ${glWage.toLocaleString()} 美元），尽早从纯规模扩张岗转向高粘性专业服务、合规顾问或 AI 提效复合岗。`),
    asset: glPti >= 16
      ? `警示信号：${globalCity.zh}房价收入比高达 ${glPti}×（生活成本指数 ${glCol}），高房价严重透支青年现金流；在${cnCity.zh}（约 ${cnPti}×）同样应严控单一房产杠杆，坚持流动性+跨市场分散配置。`
      : `两地对比：${cnCity.zh}房价收入比约 ${cnPti}× vs ${globalCity.zh} ${glPti}×；优先用可控居住成本提高家庭可投资净资产比例，配置现金垫+稳健生息资产。`,
    sideBusiness: glAge >= 43
      ? `提前卡位“低增速存量刚需”：参考${globalCity.zh}老龄化市场，切入银发适老服务、宠物健康、情绪消费小众品牌或面向${cnCity.zh}中小企业的 AI 降本服务。`
      : `围绕${cnCity.zh}优势产业带（${cnCity.geo?.pillars?.[0] || '制造/数字'}）与${globalCity.zh}市场差，做轻资产外贸选品、多语种独立站运营或垂直行业技术咨询。`,
    avoid: glPti >= 16 || glAge >= 43
      ? `深刻吸取高房价/老龄化都市教训：绝不用高增长时代的杠杆习惯应对存量精细化周期，远离高息非正规理财与盲目跨国跟风买房。`
      : `理性穿透高增速叙事：任何海外新兴市场均伴随汇率折损与合规门槛，未经小单闭环验证切忌重金建厂或合伙开实体店。`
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
