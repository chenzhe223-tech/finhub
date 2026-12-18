// XueFeng AI · Education & Career Compass Engine (/api/edu-compass)
// Fuses FinHub China 36-City Health Index + Global 50-City 2016-2026E Archive
// with 48 AI-era majors, 52 CN universities, and 30 Global ROI universities.

import { computeAllChinaHealth } from './global-cities-api.js';

function r1(n) { return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0; }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

function jsonResponse(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'Access-Control-Allow-Origin': '*'
    }
  });
}

const SCORE_BAND_PCT = {
  top1:     { label: '顶尖高分段（前 1% / 660+ / GPA 3.8+）', targetPct: 0.45, reachMax: 0.35, matchMax: 1.4, safetyMax: 2.8 },
  high5:    { label: '强优分段（前 5% / 615–659 / GPA 3.5+）', targetPct: 2.0,  reachMax: 1.5,  matchMax: 3.6, safetyMax: 6.0 },
  mid15:    { label: '中坚分段（前 15% / 560–614 / GPA 3.2+）', targetPct: 5.5,  reachMax: 3.8,  matchMax: 8.5, safetyMax: 12.0 },
  steady30: { label: '实用稳健段（前 30% / 500–559 / GPA 3.0）', targetPct: 9.5,  reachMax: 5.5,  matchMax: 10.5, safetyMax: 15.0 }
};

const BUDGET_MAX_WAN = {
  low: 18,
  mid: 40,
  high: 99
};

export function diagnoseStudentProfile(rawInput, eduData, cnMacro, globalData, reChina = null) {
  const input = {
    stage: rawInput?.stage || 'gaokao',
    scoreLevel: SCORE_BAND_PCT[rawInput?.scoreLevel] ? rawInput.scoreLevel : 'high5',
    subjects: Array.isArray(rawInput?.subjects) && rawInput.subjects.length ? rawInput.subjects : ['数学', '物理'],
    traits: Array.isArray(rawInput?.traits) && rawInput.traits.length ? rawInput.traits : ['逻辑推演', '动手实操'],
    goal: rawInput?.goal || 'high_pay', // high_pay | stable | research | abroad
    budget: BUDGET_MAX_WAN[rawInput?.budget] ? rawInput.budget : 'mid',
    preferredCity: String(rawInput?.preferredCity || '').trim(),
    targetSchool: String(rawInput?.targetSchool || '').trim(),
    targetMajor: String(rawInput?.targetMajor || '').trim()
  };

  const majors = eduData?.majors || [];
  const cnUnis = eduData?.cnUniversities || [];
  const glUnis = eduData?.globalUniversities || [];
  const cnHealthList = computeAllChinaHealth(cnMacro?.cities || [], reChina?.cities || []);
  const cnHealthMap = new Map(cnHealthList.map((h) => [h.id, h]));
  const glCityMap = new Map((globalData?.cities || []).map((c) => [c.id, c]));

  const hasPhys = input.subjects.includes('物理');
  const hasMath = input.subjects.includes('数学');
  const hasChemBio = input.subjects.includes('化学') || input.subjects.includes('生物');
  const isLiberalOnly = !hasPhys && !hasChemBio;

  // 1. Score all 48 majors against student profile + AI resilience
  const scoredMajors = majors.map((m) => {
    let score = 45;
    // Subject alignment
    const subjHits = m.fitSubjects.filter((s) => input.subjects.includes(s)).length;
    score += subjHits * 9;

    // Hard prerequisite penalty if engineering/physics major but student has no physics
    if (m.category === '工学' && m.fitSubjects.includes('物理') && !hasPhys) {
      score -= 26;
    }
    if (m.category === '医学' && !hasChemBio && m.id !== 'elder_nursing') {
      score -= 18;
    }
    if (isLiberalOnly && (m.category === '法学' || m.category === '经济学' || m.category === '管理学' || m.category === '文学')) {
      score += 8;
    }

    // Trait alignment
    const traitHits = m.fitTraits.filter((t) => input.traits.includes(t)).length;
    score += traitHits * 7;

    // AI-era health & growth bonus
    if (m.quadrant === 'ai_dividend') score += 16;
    else if (m.quadrant === 'moat_steady') score += 12;
    else if (m.quadrant === 'red_ocean') score -= 8;
    else if (m.quadrant === 'high_risk') score -= 24;

    score += (100 - m.aiReplaceRisk) * 0.12 + m.growth2035 * 0.12;

    // Goal alignment
    if (input.goal === 'high_pay') {
      score += clamp((m.y5SalaryK - 14) * 0.9, -6, 16);
    } else if (input.goal === 'stable') {
      if (m.examTags.some((t) => /电网|央企|考公|三甲|编制|体制|军工/.test(t))) score += 14;
      if (m.quadrant === 'moat_steady') score += 6;
    } else if (input.goal === 'research') {
      if (/硕士|硕博/.test(m.degreeNeed)) score += 10;
      if (m.aiSynergy >= 86) score += 6;
    } else if (input.goal === 'abroad') {
      if (m.examTags.some((t) => /出海|远程|跨国|外派/.test(t)) || m.fitTraits.includes('跨国视野')) score += 12;
      if (m.quadrant === 'ai_dividend' || m.id === 'elder_nursing' || m.id === 'stat_actuary') score += 6;
    }

    // Low-budget protection: penalize long-cycle / top-school-only traps
    if (input.budget === 'low') {
      if (m.id === 'quantum_info' || m.id === 'bio_science') score -= 12;
      if (m.id === 'finance' && input.scoreLevel !== 'top1') score -= 12;
      if (m.degreeNeed.includes('本科直出')) score += 6;
    }

    // Preferred city industry alignment
    if (input.preferredCity) {
      const q = input.preferredCity.toLowerCase();
      const cityMatched = m.targetCityIds.some((cid) => {
        const h = cnHealthMap.get(cid);
        return h && (h.zh.includes(input.preferredCity) || h.id.includes(q));
      }) || m.globalCityIds.some((gid) => {
        const g = glCityMap.get(gid);
        return g && (g.zh.includes(input.preferredCity) || g.countryZh.includes(input.preferredCity));
      });
      if (cityMatched) score += 7;
    }

    return {
      ...m,
      matchScore: r1(clamp(score, 18, 99)),
      matchReason: [
        subjHits > 0 ? `契合优势学科（${m.fitSubjects.filter((s) => input.subjects.includes(s)).join('/')}）` : '需补足基础学科衔接',
        `AI 替代风险 ${m.aiReplaceRisk}%（${m.aiReplaceRisk <= 20 ? '极低护城河' : (m.aiReplaceRisk <= 45 ? '需 AI 协同升级' : '高替代警戒')}）`,
        `5 年中位月薪参考 ${m.y5SalaryK}k`
      ].join(' · ')
    };
  });

  const recommendedMajors = [...scoredMajors]
    .filter((m) => m.quadrant !== 'high_risk')
    .sort((a, b) => b.matchScore - a.matchScore)
    .slice(0, 6);

  const avoidMajors = [...scoredMajors]
    .filter((m) => m.quadrant === 'high_risk' || m.quadrant === 'red_ocean')
    .sort((a, b) => (b.aiReplaceRisk - a.aiReplaceRisk) || (a.matchScore - b.matchScore))
    .slice(0, 4);

  const topMajorIds = new Set(recommendedMajors.slice(0, 4).map((m) => m.id));

  // 2. Target School / Target Major direct frank feedback
  let targetCheck = null;
  if (input.targetMajor || input.targetSchool) {
    const tMaj = input.targetMajor
      ? scoredMajors.find((m) => m.zh.includes(input.targetMajor) || m.en.toLowerCase().includes(input.targetMajor.toLowerCase()))
      : null;
    const tCnUni = input.targetSchool
      ? cnUnis.find((u) => u.zh.includes(input.targetSchool))
      : null;
    const tGlUni = input.targetSchool
      ? glUnis.find((u) => u.zh.includes(input.targetSchool) || u.en.toLowerCase().includes(input.targetSchool.toLowerCase()))
      : null;

    let signal = 'yellow';
    const notes = [];
    if (tMaj) {
      if (tMaj.quadrant === 'ai_dividend' || tMaj.quadrant === 'moat_steady') {
        signal = 'green';
        notes.push(`目标专业「${tMaj.zh}」属于【${eduData.quadrants[tMaj.quadrant].zh}】，AI 替代风险仅 ${tMaj.aiReplaceRisk}%，方向扎实；注意：${tMaj.pitfalls}`);
      } else if (tMaj.quadrant === 'red_ocean') {
        signal = 'yellow';
        notes.push(`目标专业「${tMaj.zh}」处于【红海内卷预警】（AI 替代风险 ${tMaj.aiReplaceRisk}%），除非考入顶校王牌或叠加硬技能，否则建议优先对比推荐榜前 3 项。`);
      } else {
        signal = 'red';
        notes.push(`⚠ 高危预警：目标专业「${tMaj.zh}」属于【高 AI 替代坑位】（AI 替代风险 ${tMaj.aiReplaceRisk}%），${tMaj.verdict}。强烈建议改换相近高壁垒方向！`);
      }
      if (tMaj.category === '工学' && tMaj.fitSubjects.includes('物理') && !hasPhys) {
        signal = 'red';
        notes.push(`学科选考提示：该专业高度依赖物理底座，您当前未勾选物理，若高考选科不含物理将无法报考绝大多数院校该专业。`);
      }
    } else if (input.targetMajor) {
      notes.push(`已记录意向专业「${input.targetMajor}」，建议结合下方「AI 替代风险 ≤ 25% + 城市产业匹配」标准交叉验证。`);
    }

    if (tCnUni) {
      const h = cnHealthMap.get(tCnUni.cityId);
      const band = SCORE_BAND_PCT[input.scoreLevel];
      const gapNote = tCnUni.topPctMax < band.reachMax
        ? '属于高难度冲刺档，需超常发挥或考虑强基/综评/考研二次跨越'
        : (tCnUni.topPctMax <= band.matchMax ? '与您当前分段较为匹配，可列为核心稳冲目标' : '在您分段内具备较高录取把握，建议精选该校核心王牌专业');
      notes.push(`目标院校「${tCnUni.zh}」（${tCnUni.tier}，所在城市${tCnUni.cityZh} FinHub 健康度 ${h?.totalScore || '—'}/${h?.grade || '—'}）：${gapNote}。提示：${tCnUni.watchOut}`);
    } else if (tGlUni) {
      const budgetWarn = tGlUni.budgetWanPerYr > BUDGET_MAX_WAN[input.budget]
        ? `⚠ 预算预警：该校年均总花费约 ${tGlUni.budgetWanPerYr} 万，超出您当前预算档，建议对比德国/日本/荷兰/新加坡高 ROI 替代校。`
        : `该校年均总花费约 ${tGlUni.budgetWanPerYr} 万（ROI ${tGlUni.roiScore} 分，工签友好度 ${tGlUni.visaScore}），在当前预算范围内可行。`;
      notes.push(`目标海外院校「${tGlUni.zh}」（${tGlUni.countryZh}·${tGlUni.globalCityZh}）：${budgetWarn}`);
    }

    targetCheck = { signal, notes };
  }

  // 3. China Universities Reach / Match / Safety Tiers calibrated to scoreLevel + recommended majors + City Health
  const band = SCORE_BAND_PCT[input.scoreLevel];
  const scoredCnUnis = cnUnis.map((u) => {
    const overlap = u.strongMajors.filter((m) => topMajorIds.has(m)).length;
    const h = cnHealthMap.get(u.cityId);
    const cityHealth = h?.totalScore ?? 72;
    const cityPrefHit = input.preferredCity && (u.cityZh.includes(input.preferredCity) || u.cityId.includes(input.preferredCity.toLowerCase())) ? 12 : 0;
    const relScore = overlap * 22 + cityHealth * 0.45 + cityPrefHit;
    return {
      ...u,
      cityHealthScore: cityHealth,
      cityHealthGrade: h?.grade || 'B+',
      cityPti: h?.estPriceToIncome || 12,
      matchedMajors: u.strongMajors.filter((m) => topMajorIds.has(m)).map((id) => majors.find((x) => x.id === id)?.zh).filter(Boolean),
      relScore: r1(relScore)
    };
  });

  const pickTier = (minPct, maxPct, fallbackSort) => {
    let arr = scoredCnUnis.filter((u) => u.topPctMax >= minPct && u.topPctMax <= maxPct)
      .sort((a, b) => b.relScore - a.relScore);
    if (arr.length < 3) {
      arr = [...scoredCnUnis].sort(fallbackSort);
    }
    return arr.slice(0, 3);
  };

  const reachUnis = pickTier(0, band.reachMax, (a, b) => a.topPctMax - b.topPctMax);
  const usedIds = new Set(reachUnis.map((u) => u.id));
  const matchUnis = scoredCnUnis
    .filter((u) => !usedIds.has(u.id) && u.topPctMax > band.reachMax * 0.6 && u.topPctMax <= band.matchMax)
    .sort((a, b) => b.relScore - a.relScore)
    .slice(0, 3);
  matchUnis.forEach((u) => usedIds.add(u.id));
  const safetyUnis = scoredCnUnis
    .filter((u) => !usedIds.has(u.id) && u.topPctMax >= band.targetPct * 0.8 && u.topPctMax <= band.safetyMax)
    .sort((a, b) => b.relScore - a.relScore)
    .slice(0, 3);

  // 4. Global Study-Abroad High-ROI Picks calibrated strictly to family budget!
  const maxWan = BUDGET_MAX_WAN[input.budget];
  const globalUniPicks = glUnis
    .filter((u) => u.budgetWanPerYr <= maxWan)
    .map((u) => {
      const overlap = u.strongMajors.filter((m) => topMajorIds.has(m)).length;
      const gCity = glCityMap.get(u.globalCityId);
      const score = overlap * 20 + u.roiScore * 0.5 + u.visaScore * 0.25 + (input.budget === 'low' ? (25 - u.budgetWanPerYr) * 1.2 : 0);
      return {
        ...u,
        matchedMajors: u.strongMajors.filter((m) => topMajorIds.has(m)).map((id) => majors.find((x) => x.id === id)?.zh).filter(Boolean),
        cityWageUsd: gCity?.micro?.medianWageUsd || 0,
        cityPti: gCity?.micro?.priceToIncome || 10,
        cityCagr10y: gCity?.gdpCagr10y || 0,
        fitScore: r1(score)
      };
    })
    .sort((a, b) => b.fitScore - a.fitScore)
    .slice(0, 4);

  // 5. Fused FinHub City Recommendations (China Health + Global 50 Cities)
  const cnCityFreq = new Map();
  const glCityFreq = new Map();
  recommendedMajors.slice(0, 4).forEach((m, idx) => {
    const w = 4 - idx;
    m.targetCityIds.forEach((cid) => cnCityFreq.set(cid, (cnCityFreq.get(cid) || 0) + w));
    m.globalCityIds.forEach((gid) => glCityFreq.set(gid, (glCityFreq.get(gid) || 0) + w));
  });

  const recommendedCnCities = [...cnCityFreq.entries()]
    .map(([cid, freq]) => {
      const h = cnHealthMap.get(cid);
      if (!h) return null;
      return {
        id: h.id, zh: h.zh, tier: h.tier, totalScore: h.totalScore, grade: h.grade,
        estPriceToIncome: h.estPriceToIncome, topStrengths: h.topStrengths,
        rankScore: freq * 12 + h.totalScore
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, 4);

  const recommendedGlobalCities = [...glCityFreq.entries()]
    .map(([gid, freq]) => {
      const g = glCityMap.get(gid);
      if (!g) return null;
      return {
        id: g.id, zh: g.zh, countryZh: g.countryZh, economyType: g.economyType,
        gdpCagr10y: g.gdpCagr10y, medianWageUsd: g.micro.medianWageUsd,
        priceToIncome: g.micro.priceToIncome, momentumScore: g.forecast.momentumScore,
        rankScore: freq * 12 + g.forecast.momentumScore
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.rankScore - a.rankScore)
    .slice(0, 3);

  // 6. Family profile & headline verdict
  const famKey = input.budget === 'low' ? 'working_class' : (input.budget === 'high' ? 'global_family' : 'middle_class');
  const familyProfile = (eduData.familyProfiles || []).find((f) => f.id === famKey) || eduData.familyProfiles?.[0];

  const topM = recommendedMajors[0];
  const topC = recommendedCnCities[0];
  const headlineVerdict =
    `针对【${band.label.split('（')[0]} · ${input.budget === 'low' ? '工薪务实' : (input.budget === 'high' ? '全球出海' : '中产进取')}预算】：` +
    `首选【${topM?.zh || 'AI/硬核工科'}】等低 AI 替代壁垒赛道，落位【${topC?.zh || '高健康度城市'}（健康度 ${topC?.totalScore || 80}/${topC?.grade || 'A'}）】或对应海外高 ROI 枢纽，坚决避开纯翻译/传统文秘/空泛商科等高替代坑位。`;

  const fourYearRoadmap = [
    `第 1 阶段（底座与纠偏）：入学即检验专业 AI 替代率；无论读何专业，大一必须掌握 1 门编程语言/数据分析与 AI 工作流工具链，切忌陷入纯背诵式学习。`,
    `第 2 阶段（硬技能与证书/作品）：瞄准目标赛道建立可见资产（工科做开源/竞赛/硬件原型，经法医攻克法考/CPA/临床跟诊，出海向拿下雅思 7.0+ 或德/日/西语）。`,
    `第 3 阶段（城市产业实习验证）：利用寒暑假提前去目标城市（如 ${recommendedCnCities.slice(0, 2).map((c) => c.zh).join('/')}）头部企业或产业链龙头实习，用真实薪资与房租校验留城可行性。`,
    `第 4 阶段（毕业跃迁与风控）：对比“直接就业起薪 vs 读研/低成本欧亚留学（如 ${globalUniPicks[0]?.zh || 'TUM/NUS'}）回报率”，绝不为逃避就业而盲目二战或贷款读水硕。`
  ];

  const aiDeepPrompt = [
    `请以「学峰智脑 · 客观数据派升学与职业规划顾问」身份，结合以下 FinHub 实时经济数据与个人画像，给出深度二次规划：`,
    `【个人画像】阶段：${input.stage}｜成绩分段：${band.label}｜优势学科：${input.subjects.join('、')}｜特质：${input.traits.join('、')}｜核心诉求：${input.goal}｜家庭年预算档：${input.budget}${input.preferredCity ? '｜意向城市：' + input.preferredCity : ''}${input.targetSchool ? '｜意向院校：' + input.targetSchool : ''}${input.targetMajor ? '｜意向专业：' + input.targetMajor : ''}`,
    `【FinHub 量化初筛结果】首选专业：${recommendedMajors.slice(0, 3).map((m) => `${m.zh}(AI替代风险${m.aiReplaceRisk}%,5年月薪${m.y5SalaryK}k)`).join('；')}`,
    `【联动高健康度就业城市】国内：${recommendedCnCities.map((c) => `${c.zh}(健康度${c.totalScore}/${c.grade},房价收入比${c.estPriceToIncome}×)`).join('、')}；国际：${recommendedGlobalCities.map((c) => `${c.zh}(10年增速${c.gdpCagr10y}%,中位薪$${c.medianWageUsd})`).join('、')}`,
    `【请深度回答】1）基于我所在省份高考/考研/留学规则，细化冲稳保具体专业代码与防调剂策略；2）拆解我意向专业未来 5 年的真实招聘门槛与薪资中位数；3）给出 3 条最容易踩坑的反直觉提醒。`
  ].join('\n');

  return {
    input,
    scoreBandLabel: band.label,
    headlineVerdict,
    targetCheck,
    familyProfile,
    recommendedMajors,
    avoidMajors,
    cnUniTiers: { reach: reachUnis, match: matchUnis, safety: safetyUnis },
    globalUniPicks,
    recommendedCnCities,
    recommendedGlobalCities,
    fourYearRoadmap,
    aiDeepPrompt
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

export async function handleEduCompassRequest(request, env, url) {
  if (url.pathname !== '/api/edu-compass') return null;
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
    const [eduData, cnMacro, globalData, reChina] = await Promise.all([
      loadStaticJson(env, url, '/data/edu-compass.json'),
      loadStaticJson(env, url, '/data/china-macro.json'),
      loadStaticJson(env, url, '/data/global-cities.json'),
      loadStaticJson(env, url, '/data/realestate-china.json')
    ]);
    if (!eduData) return jsonResponse({ error: 'edu-compass.json unavailable' }, 503);

    if (request.method === 'POST') {
      const body = await request.json().catch(() => ({}));
      const diagnosis = diagnoseStudentProfile(body, eduData, cnMacro, globalData, reChina);
      return jsonResponse({ meta: eduData.meta, diagnosis });
    }

    if (request.method === 'GET') {
      const quadrant = url.searchParams.get('quadrant') || 'all';
      const filteredMajors = quadrant === 'all'
        ? eduData.majors
        : eduData.majors.filter((m) => m.quadrant === quadrant);
      return jsonResponse({
        meta: eduData.meta,
        quadrants: eduData.quadrants,
        majors: filteredMajors,
        cnUniversities: eduData.cnUniversities,
        globalUniversities: eduData.globalUniversities,
        familyProfiles: eduData.familyProfiles
      });
    }

    return jsonResponse({ error: 'Method Not Allowed' }, 405);
  } catch (err) {
    return jsonResponse({ error: err?.message || 'Internal Error' }, 500);
  }
}
