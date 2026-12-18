/* ==========================================================================
   FinHub 学峰智脑 · AI 升学与专业罗盘 (XueFeng AI Education Compass)
   Fuses China 36-City Health + Global 50-City Archive + 48 Majors + 82 Unis
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_PROFILE_KEY = 'finhub_edu_profile_v1';

  const SUBJECT_OPTIONS = ['数学', '物理', '化学', '生物', '英语', '历史', '政治'];
  const TRAIT_OPTIONS = ['逻辑推演', '动手实操', '人际沟通', '稳健体制', '创意表达', '跨国视野'];

  const POSTER_TOPICS = {
    personal_diag:      { zh: '个人定制升学诊断书 (可脱敏)', en: 'Personal AI Diagnosis' },
    major_full_catalog: { zh: '48专业全量详表 (无截断长图)', en: 'All 48 Majors Full Catalog' },
    major_red_black:    { zh: 'AI时代专业红黑避坑榜',       en: 'AI-Era Majors Red & Black List' },
    cn_uni_triangle:    { zh: '中国高校×专业×城市黄金三角',   en: 'China University-City Triangle' },
    global_roi:         { zh: '全球高ROI留学名校与预算榜',    en: 'Global High-ROI Study Abroad' }
  };

  const SCORE_BAND_PCT = {
    top1:     { label: '顶尖高分段（前 1% / 660+ / GPA 3.8+）', targetPct: 0.45, reachMax: 0.35, matchMax: 1.4, safetyMax: 2.8 },
    high5:    { label: '强优分段（前 5% / 615–659 / GPA 3.5+）', targetPct: 2.0,  reachMax: 1.5,  matchMax: 3.6, safetyMax: 6.0 },
    mid15:    { label: '中坚分段（前 15% / 560–614 / GPA 3.2+）', targetPct: 5.5,  reachMax: 3.8,  matchMax: 8.5, safetyMax: 12.0 },
    steady30: { label: '实用稳健段（前 30% / 500–559 / GPA 3.0）', targetPct: 9.5,  reachMax: 5.5,  matchMax: 10.5, safetyMax: 15.0 }
  };

  const BUDGET_MAX_WAN = { low: 18, mid: 40, high: 99 };

  const state = {
    loaded: false,
    loading: false,
    eduData: null,
    cnMacro: null,
    glData: null,
    reChina: null,
    cnHealthMap: new Map(),
    glCityMap: new Map(),

    activeTab: 'ai_brain', // ai_brain | red_black | cn_unis | global_unis | family_matrix
    quadFilter: 'all',
    majorCat: 'all',
    majorQuery: '',
    cnUniTier: 'all',
    cnUniQuery: '',
    glBudgetFilter: 'all', // all | low20 | mid45 | high
    glRegionFilter: 'all',

    profile: loadSavedProfile(),
    diagnosis: null,
    poster: {
      topic: 'personal_diag',
      format: 'long_2x', // long_2x | wechat_34 | slide_169
      anonymize: true,
      catalogScope: 'all48' // all48 | current_filter | safe28 | warn20
    }
  };

  function loadSavedProfile() {
    const def = {
      nickname: '2026届考生',
      stage: 'gaokao',
      scoreLevel: 'high5',
      subjects: ['数学', '物理', '英语'],
      traits: ['逻辑推演', '动手实操'],
      goal: 'high_pay',
      budget: 'mid',
      preferredCity: '',
      targetSchool: '',
      targetMajor: ''
    };
    try {
      const raw = localStorage.getItem(STORAGE_PROFILE_KEY);
      if (!raw) return def;
      return { ...def, ...JSON.parse(raw) };
    } catch (_) {
      return def;
    }
  }

  function saveProfile() {
    try {
      localStorage.setItem(STORAGE_PROFILE_KEY, JSON.stringify(state.profile));
    } catch (_) {}
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function r1(n) { return Number.isFinite(n) ? Math.round(n * 10) / 10 : 0; }
  function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }

  // Transparent China City Health computation (matches global-cities-api.js)
  function computeCnHealthMap(cnCities, reCities) {
    const reMap = new Map((reCities || []).map((x) => [x.id, x]));
    const list = (cnCities || []).map((cnCity) => {
      const gdpUsd = cnCity.gdpUsd || [];
      const gdpCny = cnCity.gdpCny || [];
      const growth = cnCity.growth || [];
      const popWan = cnCity.popWan || [];
      const pcUsd = cnCity.pcUsd || [];
      const n = Math.max(1, gdpCny.length - 1);
      const cagrCny = gdpCny.length >= 2 && gdpCny[0] > 0 ? (Math.pow(gdpCny[gdpCny.length - 1] / gdpCny[0], 1 / n) - 1) * 100 : 6.0;
      const recentG = growth.length >= 3 ? (growth[growth.length - 1] + growth[growth.length - 2] + growth[growth.length - 3]) / 3 : 5.0;
      const growthScore = clamp((clamp(cagrCny, 1, 10) / 9.2) * 52 + (clamp(recentG, 1, 8) / 7.2) * 48, 25, 98);
      const tert = cnCity.industry?.tertiary ?? 60;
      const sec = cnCity.industry?.secondary ?? 35;
      const tertBal = tert >= 52 && tert <= 84 ? 90 : (tert > 84 ? 82 : clamp(tert * 1.4, 45, 85));
      const mfgBonus = sec >= 22 && sec <= 45 ? 10 : 4;
      const listedScore = clamp(Math.log10(Math.max(10, cnCity.listed?.total ?? 40)) * 34, 30, 98);
      const privScore = clamp((cnCity.ownership?.privatePct ?? 50) * 1.35, 30, 96);
      const industryScore = clamp(tertBal * 0.35 + mfgBonus + listedScore * 0.35 + privScore * 0.25, 30, 98);

      const popStart = popWan[0] || 500;
      const popEnd = popWan[popWan.length - 1] || popStart;
      const popPct10y = ((popEnd - popStart) / Math.max(1, popStart)) * 100;
      const popAbs = Number.isFinite(cnCity.popChg10y) ? cnCity.popChg10y : (popEnd - popStart);
      const popScore = clamp(50 + clamp(popPct10y, -12, 40) * 1.15 + clamp(popAbs / 50, -8, 16) + ((cnCity.urbanPct ?? 75) >= 75 ? 6 : 0), 22, 98);

      const latestPcUsd = pcUsd[pcUsd.length - 1] || 18000;
      const incomePart = clamp((latestPcUsd / 34000) * 88 + 10, 28, 98);
      const reCity = reMap.get(cnCity.id);
      let estPti = 11.5;
      if (reCity && Number.isFinite(reCity.priceToIncome)) estPti = reCity.priceToIncome;
      else if (reCity && Array.isArray(reCity.resalePrice) && reCity.resalePrice.length) {
        const sqm = reCity.resalePrice[reCity.resalePrice.length - 1];
        const pcCny = (cnCity.pcCny?.[cnCity.pcCny.length - 1] || 12) * 10000;
        estPti = clamp((sqm * 90) / Math.max(100000, pcCny * 0.65), 6.5, 30);
      } else if (/一线|特区|香港|澳门/.test(cnCity.tier || '')) estPti = 21.5;
      else if (/新一线|省会/.test(cnCity.tier || '')) estPti = 11.8;
      else estPti = 9.2;
      const affordPart = clamp(104 - (estPti - 6) * 3.1, 30, 96);
      const incomeLivingScore = clamp(incomePart * 0.56 + affordPart * 0.44, 30, 96);

      const opennessScore = clamp(42 + clamp((cnCity.ownership?.foreignPct ?? 10) * 1.8, 4, 34) + clamp((cnCity.composition?.netExport ?? 3) * 1.2, -6, 16) + (/长三角|粤港澳|京津冀|成渝/.test(cnCity.geo?.beltZh || '') ? 16 : 8), 30, 98);
      const entitiesPerWan = ((cnCity.enterprises?.totalEntitiesWan || 100) / Math.max(100, popEnd)) * 100;
      const resilienceScore = clamp(40 + clamp((cnCity.composition?.consumption ?? 50) * 0.55, 15, 42) + clamp(entitiesPerWan * 0.5, 5, 22), 32, 96);

      const totalScore = r1(growthScore * 0.20 + industryScore * 0.20 + popScore * 0.18 + incomeLivingScore * 0.16 + opennessScore * 0.14 + resilienceScore * 0.12);
      const grade = totalScore >= 82 ? 'A+' : (totalScore >= 76 ? 'A' : (totalScore >= 70 ? 'B+' : (totalScore >= 64 ? 'B' : 'C+')));
      return { id: cnCity.id, zh: cnCity.zh, tier: cnCity.tier, totalScore, grade, estPriceToIncome: r1(estPti), gdpUsdLatest: gdpUsd[gdpUsd.length - 1] || 0 };
    });
    return new Map(list.map((h) => [h.id, h]));
  }

  // Client-side mirror of edu-compass-api.js diagnosis engine (zero latency)
  function runLocalDiagnosis() {
    if (!state.loaded || !state.eduData) return null;
    const p = state.profile;
    const majors = state.eduData.majors;
    const cnUnis = state.eduData.cnUniversities;
    const glUnis = state.eduData.globalUniversities;

    const hasPhys = p.subjects.includes('物理');
    const hasChemBio = p.subjects.includes('化学') || p.subjects.includes('生物');
    const isLiberalOnly = !hasPhys && !hasChemBio;

    const scoredMajors = majors.map((m) => {
      let score = 45;
      const subjHits = m.fitSubjects.filter((s) => p.subjects.includes(s)).length;
      score += subjHits * 9;
      if (m.category === '工学' && m.fitSubjects.includes('物理') && !hasPhys) score -= 26;
      if (m.category === '医学' && !hasChemBio && m.id !== 'elder_nursing') score -= 18;
      if (isLiberalOnly && ['法学', '经济学', '管理学', '文学'].includes(m.category)) score += 8;

      const traitHits = m.fitTraits.filter((t) => p.traits.includes(t)).length;
      score += traitHits * 7;

      if (m.quadrant === 'ai_dividend') score += 16;
      else if (m.quadrant === 'moat_steady') score += 12;
      else if (m.quadrant === 'red_ocean') score -= 8;
      else if (m.quadrant === 'high_risk') score -= 24;

      score += (100 - m.aiReplaceRisk) * 0.12 + m.growth2035 * 0.12;

      if (p.goal === 'high_pay') score += clamp((m.y5SalaryK - 14) * 0.9, -6, 16);
      else if (p.goal === 'stable') {
        if (m.examTags.some((t) => /电网|央企|考公|三甲|编制|体制|军工/.test(t))) score += 14;
        if (m.quadrant === 'moat_steady') score += 6;
      } else if (p.goal === 'research') {
        if (/硕士|硕博/.test(m.degreeNeed)) score += 10;
        if (m.aiSynergy >= 86) score += 6;
      } else if (p.goal === 'abroad') {
        if (m.examTags.some((t) => /出海|远程|跨国|外派/.test(t)) || m.fitTraits.includes('跨国视野')) score += 12;
        if (m.quadrant === 'ai_dividend' || m.id === 'elder_nursing' || m.id === 'stat_actuary') score += 6;
      }

      if (p.budget === 'low') {
        if (m.id === 'quantum_info' || m.id === 'bio_science') score -= 12;
        if (m.id === 'finance' && p.scoreLevel !== 'top1') score -= 12;
        if (m.degreeNeed.includes('本科直出')) score += 6;
      }

      if (p.preferredCity) {
        const q = p.preferredCity.toLowerCase();
        const hit = m.targetCityIds.some((cid) => {
          const h = state.cnHealthMap.get(cid);
          return h && (h.zh.includes(p.preferredCity) || h.id.includes(q));
        }) || m.globalCityIds.some((gid) => {
          const g = state.glCityMap.get(gid);
          return g && (g.zh.includes(p.preferredCity) || g.countryZh.includes(p.preferredCity));
        });
        if (hit) score += 7;
      }

      return {
        ...m,
        matchScore: r1(clamp(score, 18, 99)),
        matchReason: [
          subjHits > 0 ? `契合学科（${m.fitSubjects.filter((s) => p.subjects.includes(s)).join('/')}）` : '需补足前置学科',
          `AI 替代风险 ${m.aiReplaceRisk}%`,
          `5 年参考月薪 ${m.y5SalaryK}k`
        ].join(' · ')
      };
    });

    const recommendedMajors = [...scoredMajors].filter((m) => m.quadrant !== 'high_risk').sort((a, b) => b.matchScore - a.matchScore).slice(0, 6);
    const avoidMajors = [...scoredMajors].filter((m) => m.quadrant === 'high_risk' || m.quadrant === 'red_ocean')
      .sort((a, b) => (b.aiReplaceRisk - a.aiReplaceRisk) || (a.matchScore - b.matchScore)).slice(0, 4);

    const topMajorIds = new Set(recommendedMajors.slice(0, 4).map((m) => m.id));
    const band = SCORE_BAND_PCT[p.scoreLevel] || SCORE_BAND_PCT.high5;

    // Target Check
    let targetCheck = null;
    if (p.targetMajor.trim() || p.targetSchool.trim()) {
      const tm = p.targetMajor.trim();
      const ts = p.targetSchool.trim();
      const tMaj = tm ? scoredMajors.find((m) => m.zh.includes(tm) || m.en.toLowerCase().includes(tm.toLowerCase())) : null;
      const tCn = ts ? cnUnis.find((u) => u.zh.includes(ts)) : null;
      const tGl = ts ? glUnis.find((u) => u.zh.includes(ts) || u.en.toLowerCase().includes(ts.toLowerCase())) : null;
      let signal = 'yellow';
      const notes = [];
      if (tMaj) {
        if (tMaj.quadrant === 'ai_dividend' || tMaj.quadrant === 'moat_steady') {
          signal = 'green';
          notes.push(`意向专业「${tMaj.zh}」属于【${state.eduData.quadrants[tMaj.quadrant].zh}】，AI 替代风险 ${tMaj.aiReplaceRisk}%，方向扎实。提醒：${tMaj.pitfalls}`);
        } else if (tMaj.quadrant === 'red_ocean') {
          signal = 'yellow';
          notes.push(`意向专业「${tMaj.zh}」处于【红海内卷预警】（AI 替代风险 ${tMaj.aiReplaceRisk}%），高度依赖顶校或复合技能，建议重点对比下方推荐榜前 3 项。`);
        } else {
          signal = 'red';
          notes.push(`⚠ 高危预警：意向专业「${tMaj.zh}」属于【高 AI 替代坑位】（替代风险 ${tMaj.aiReplaceRisk}%），${tMaj.verdict}。强烈建议调整方向！`);
        }
        if (tMaj.category === '工学' && tMaj.fitSubjects.includes('物理') && !hasPhys) {
          signal = 'red';
          notes.push('选考硬约束：该专业需物理基础，当前未勾选物理，高考将受限绝大多数理工院校报考资格。');
        }
      } else if (tm) {
        notes.push(`已记录意向专业「${tm}」，建议以“AI 替代风险 ≤ 25% + 城市产业匹配”原则对照下表筛查。`);
      }

      if (tCn) {
        const h = state.cnHealthMap.get(tCn.cityId);
        const gap = tCn.topPctMax < band.reachMax ? '属高难度冲刺档' : (tCn.topPctMax <= band.matchMax ? '与当前分段吻合，可作核心稳冲' : '录取把握较大，建议精选其核心王牌专业');
        notes.push(`意向国内院校「${tCn.zh}」（${tCn.tier}，${tCn.cityZh} FinHub 健康度 ${h?.totalScore || '—'}/${h?.grade || '—'}）：${gap}。提示：${tCn.watchOut}`);
      } else if (tGl) {
        const over = tGl.budgetWanPerYr > BUDGET_MAX_WAN[p.budget];
        if (over && signal === 'green') signal = 'yellow';
        notes.push(`意向海外院校「${tGl.zh}」（${tGl.countryZh}·${tGl.globalCityZh}）：年均花费约 ${tGl.budgetWanPerYr} 万（ROI ${tGl.roiScore}），${over ? '⚠ 超出当前家庭预算档，建议对比德国/日本/马来西亚高 ROI 替代校。' : '在当前预算承受范围内可行。'}`);
      }
      targetCheck = { signal, notes };
    }

    // China Universities Reach / Match / Safety
    const scoredCn = cnUnis.map((u) => {
      const overlap = u.strongMajors.filter((m) => topMajorIds.has(m)).length;
      const h = state.cnHealthMap.get(u.cityId);
      const cityHealth = h?.totalScore ?? 72;
      const prefHit = p.preferredCity && (u.cityZh.includes(p.preferredCity) || u.cityId.includes(p.preferredCity.toLowerCase())) ? 12 : 0;
      return {
        ...u,
        cityHealthScore: cityHealth,
        cityHealthGrade: h?.grade || 'B+',
        cityPti: h?.estPriceToIncome || 12,
        matchedMajors: u.strongMajors.filter((m) => topMajorIds.has(m)).map((id) => majors.find((x) => x.id === id)?.zh).filter(Boolean),
        relScore: r1(overlap * 22 + cityHealth * 0.45 + prefHit)
      };
    });

    const reach = scoredCn.filter((u) => u.topPctMax <= band.reachMax).sort((a, b) => b.relScore - a.relScore).slice(0, 3);
    const used = new Set(reach.map((u) => u.id));
    const match = scoredCn.filter((u) => !used.has(u.id) && u.topPctMax > band.reachMax * 0.6 && u.topPctMax <= band.matchMax).sort((a, b) => b.relScore - a.relScore).slice(0, 3);
    match.forEach((u) => used.add(u.id));
    const safety = scoredCn.filter((u) => !used.has(u.id) && u.topPctMax >= band.targetPct * 0.8 && u.topPctMax <= band.safetyMax).sort((a, b) => b.relScore - a.relScore).slice(0, 3);

    // Global ROI picks filtered strictly by budget
    const maxWan = BUDGET_MAX_WAN[p.budget] || 40;
    const globalUniPicks = glUnis.filter((u) => u.budgetWanPerYr <= maxWan).map((u) => {
      const overlap = u.strongMajors.filter((m) => topMajorIds.has(m)).length;
      const gc = state.glCityMap.get(u.globalCityId);
      return {
        ...u,
        matchedMajors: u.strongMajors.filter((m) => topMajorIds.has(m)).map((id) => majors.find((x) => x.id === id)?.zh).filter(Boolean),
        cityWageUsd: gc?.micro?.medianWageUsd || 0,
        cityPti: gc?.micro?.priceToIncome || 10,
        cityCagr10y: gc?.gdpCagr10y || 0,
        fitScore: r1(overlap * 20 + u.roiScore * 0.5 + u.visaScore * 0.25 + (p.budget === 'low' ? (25 - u.budgetWanPerYr) * 1.2 : 0))
      };
    }).sort((a, b) => b.fitScore - a.fitScore).slice(0, 4);

    // Cities fused with FinHub data
    const cnFreq = new Map();
    const glFreq = new Map();
    recommendedMajors.slice(0, 4).forEach((m, idx) => {
      const w = 4 - idx;
      m.targetCityIds.forEach((cid) => cnFreq.set(cid, (cnFreq.get(cid) || 0) + w));
      m.globalCityIds.forEach((gid) => glFreq.set(gid, (glFreq.get(gid) || 0) + w));
    });
    const recommendedCnCities = [...cnFreq.entries()].map(([cid, f]) => {
      const h = state.cnHealthMap.get(cid);
      return h ? { ...h, rankScore: f * 12 + h.totalScore } : null;
    }).filter(Boolean).sort((a, b) => b.rankScore - a.rankScore).slice(0, 4);

    const recommendedGlobalCities = [...glFreq.entries()].map(([gid, f]) => {
      const g = state.glCityMap.get(gid);
      return g ? {
        id: g.id, zh: g.zh, countryZh: g.countryZh, gdpCagr10y: g.gdpCagr10y,
        medianWageUsd: g.micro.medianWageUsd, priceToIncome: g.micro.priceToIncome,
        momentumScore: g.forecast.momentumScore, rankScore: f * 12 + g.forecast.momentumScore
      } : null;
    }).filter(Boolean).sort((a, b) => b.rankScore - a.rankScore).slice(0, 3);

    const famKey = p.budget === 'low' ? 'working_class' : (p.budget === 'high' ? 'global_family' : 'middle_class');
    const familyProfile = state.eduData.familyProfiles.find((x) => x.id === famKey) || state.eduData.familyProfiles[0];
    const topM = recommendedMajors[0];
    const topC = recommendedCnCities[0];
    const headlineVerdict =
      `【${band.label.split('（')[0]} · ${p.budget === 'low' ? '工薪务实' : (p.budget === 'high' ? '全球出海' : '中产进取')}策略】` +
      `优先锚定「${topM?.zh || 'AI/硬核工科'}」等低 AI 替代壁垒专业，落位「${topC?.zh || '高健康度城市'}（健康度 ${topC?.totalScore || 80}/${topC?.grade || 'A'}）」或匹配预算的海外高 ROI 枢纽，坚决规避纯翻译、基础美工与空泛行政管理等高替代陷阱。`;

    const fourYearRoadmap = [
      '第 1 阶段（底座建立）：无论专业名称为何，大一必须拿下 1 门数据分析/编程工具与 AI 工作流能力，把 AI 变成个人杠杆。',
      '第 2 阶段（护城河作品/执照）：工科做开源项目/竞赛/硬件原型，法医财税锚定法考/CPA/临床跟诊，出海向早考雅思 7.0+ 或德/日/西语。',
      `第 3 阶段（产业城市验证）：大三前赴目标城市（${recommendedCnCities.slice(0, 2).map((c) => c.zh).join('/')}）产业链龙头实习，用真实薪资与房租校验留城回报。`,
      `第 4 阶段（就业/深造精算）：横向比对直接起薪与读研/低成本欧亚留学（如 ${globalUniPicks[0]?.zh || 'TUM/NUS'}）投入产出比，绝不盲目跟风二战或借贷读水硕。`
    ];

    const aiDeepPrompt = [
      '请以「学峰智脑 · 理性客观升学与职业规划顾问」身份，结合以下个人画像与 FinHub 城市产业数据做深度追问与细化：',
      `【学生画像】学段：${p.stage}｜分段：${band.label}｜学科强项：${p.subjects.join('、')}｜特质：${p.traits.join('、')}｜诉求：${p.goal}｜年预算档：${p.budget}${p.preferredCity ? '｜意向城市：' + p.preferredCity : ''}${p.targetSchool ? '｜意向院校：' + p.targetSchool : ''}${p.targetMajor ? '｜意向专业：' + p.targetMajor : ''}`,
      `【学峰智脑初筛首选】${recommendedMajors.slice(0, 3).map((m) => `${m.zh}(AI替代风险${m.aiReplaceRisk}%,5年月薪${m.y5SalaryK}k)`).join('；')}`,
      `【FinHub 联动城市】国内：${recommendedCnCities.map((c) => `${c.zh}(健康度${c.totalScore}/${c.grade},房价收入比${c.estPriceToIncome}×)`).join('、')}；全球：${recommendedGlobalCities.map((c) => `${c.zh}(10年CAGR ${c.gdpCagr10y}%,中位年薪$${c.medianWageUsd})`).join('、')}`,
      '【请继续帮我拆解】1）结合我所在省份近 3 年位次，细化冲稳保专业代码与防调剂策略；2）列出意向专业 5 年内最真实的招聘门槛与天花板；3）指出 3 条最容易踩坑的反直觉风险。'
    ].join('\n');

    state.diagnosis = {
      scoreBandLabel: band.label,
      headlineVerdict,
      targetCheck,
      familyProfile,
      recommendedMajors,
      avoidMajors,
      cnUniTiers: { reach, match, safety },
      globalUniPicks,
      recommendedCnCities,
      recommendedGlobalCities,
      fourYearRoadmap,
      aiDeepPrompt
    };
    return state.diagnosis;
  }

  async function ensureLoaded() {
    if (state.loaded) return true;
    if (state.loading) return false;
    state.loading = true;
    try {
      const [eRes, cRes, gRes, rRes] = await Promise.all([
        fetch('/data/edu-compass.json').then((r) => r.json()),
        window.CHINA_MACRO ? Promise.resolve(window.CHINA_MACRO) : fetch('/data/china-macro.json').then((r) => r.json()),
        fetch('/data/global-cities.json').then((r) => r.json()),
        fetch('/data/realestate-china.json').then((r) => r.ok ? r.json() : null).catch(() => null)
      ]);
      state.eduData = eRes;
      state.cnMacro = cRes;
      state.glData = gRes;
      state.reChina = rRes;
      state.cnHealthMap = computeCnHealthMap(cRes?.cities || [], rRes?.cities || []);
      state.glCityMap = new Map((gRes?.cities || []).map((c) => [c.id, c]));
      state.loaded = true;
      runLocalDiagnosis();
      return true;
    } catch (err) {
      console.error('[FinHubEduCompass] load failed:', err);
      return false;
    } finally {
      state.loading = false;
    }
  }

  function quadTagClass(q) {
    if (q === 'ai_dividend') return 'dividend';
    if (q === 'moat_steady') return 'moat';
    if (q === 'red_ocean') return 'red-ocean';
    return 'high-risk';
  }

  // ==================== STRICT 2x2 EQUAL-SIZE QUADRANT MATRIX ====================
  function buildMajorQuadrantMatrix(allMajors) {
    // 4 equal-sized 50%x50% boxes mapped 1-to-1 to orthogonal AI-era forces:
    // Vertical: Top = High Moat / Low AI Replace Risk | Bottom = Low Moat / Red Ocean or High AI Replace Risk
    // Horizontal: Left = Offline/License/Traditional | Right = High AI Leverage / Tech Synergy
    const boxes = [
      {
        key: 'moat_steady',
        cls: 'q-moat',
        pos: '左上象限 · 高壁垒 × 线下/执照刚需',
        title: '🔵 强刚需护城河（稳健抗周期）',
        action: '稳健优选',
        desc: '靠执业执照、临床手法、人类信任或基础数理吃饭；AI 只能辅助提效，无法替代执业主体。'
      },
      {
        key: 'ai_dividend',
        cls: 'q-dividend',
        pos: '右上象限 · 高壁垒 × 强 AI 乘数放大',
        title: '🟢 AI 乘数红利（值得重仓）',
        action: '强烈推荐',
        desc: 'AI 算力、芯片、电网与智能硬件直接放大产值与个人杠杆，2026–2035 岗位增长最确定。'
      },
      {
        key: 'high_risk',
        cls: 'q-high-risk',
        pos: '左下象限 · 低壁垒 × 高 AI 直接替代',
        title: '🔴 高 AI 替代避坑（红牌慎选）',
        action: '明确避坑',
        desc: '标准化文字/翻译/基础绘图/事务管理正被大模型低成本接管，或本科投入产出严重倒挂。'
      },
      {
        key: 'red_ocean',
        cls: 'q-red-ocean',
        pos: '右下象限 · 红海供给过剩 × 必须靠 AI/顶校分化',
        title: '🟡 红海分化转型（严看门槛）',
        action: '慎选转型',
        desc: '行业周期收缩或毕业生严重过剩；仅顶校光环或主动叠加“AI 工具链 + 出海”才能突围。'
      }
    ];

    return `
      <div class="fhec-quad-shell">
        <div class="fhec-quad-axis-top">▲ 纵轴上方：高职业壁垒 · 抗 AI 替代（安全稳健区）</div>
        <div class="fhec-quad-axis-x">
          <span>◀ 横轴左侧：线下现场 / 执照 / 传统路径</span>
          <span>横轴右侧：AI 协同放大 / 数字化转型压力 ▶</span>
        </div>
        <div class="fhec-quad-grid">
          ${boxes.map((b) => {
            const list = allMajors
              .filter((m) => m.quadrant === b.key)
              .sort((a, c) => (a.aiReplaceRisk - c.aiReplaceRisk) || (c.y5SalaryK - a.y5SalaryK));
            const isSel = state.quadFilter === b.key;
            return `
              <div class="fhec-quad-box ${b.cls} ${isSel ? 'is-selected' : ''}">
                <div class="fhec-quad-head" onclick="FinHubEduCompass.setFilter('quadFilter','${isSel ? 'all' : b.key}')">
                  <div>
                    <div style="font-size:10.5px;font-weight:700;color:var(--ink-secondary);margin-bottom:2px;">${b.pos}</div>
                    <div class="fhec-quad-title">${b.title}</div>
                    <div class="fhec-quad-desc">${b.desc}</div>
                  </div>
                  <span class="fhec-tag ${quadTagClass(b.key)}" style="white-space:nowrap;">${b.action} · ${list.length}</span>
                </div>
                <div class="fhec-quad-pills">
                  ${list.map((m) => {
                    const shortName = m.zh.replace(/（.*）/g, '');
                    return `<button class="fhec-major-pill" title="${esc(m.zh)}｜AI替代风险 ${m.aiReplaceRisk}%｜5年月薪 ${m.y5SalaryK}k｜${esc(m.verdict)}" onclick="FinHubEduCompass.focusMajor('${esc(shortName)}','${b.key}')">
                      <strong>${esc(shortName)}</strong>
                      <span class="m-meta">${m.aiReplaceRisk}% · ${m.y5SalaryK}k</span>
                    </button>`;
                  }).join('')}
                </div>
              </div>`;
          }).join('')}
        </div>
        <div class="fhec-quad-axis-bottom">▼ 纵轴下方：低壁垒 / 供给过剩或高 AI 替代（警戒与避坑区）· 点击象限标题或任意专业胶囊可即时筛选下表</div>
      </div>`;
  }

  // ==================== VIEW RENDERERS ====================
  function renderAiBrainTab() {
    const p = state.profile;
    const d = state.diagnosis || runLocalDiagnosis();
    if (!d) return '';

    return `
      <div class="fhec-panel">
        <div class="fhec-panel-head">
          <div>
            <h3 class="fhec-panel-title">学峰智脑 · 个人升学 / 专业 / 城市综合诊断台</h3>
            <div class="fhec-panel-sub">输入学业画像，即时联动 FinHub 中国 36 城健康度 + 全球 50 城 2016–2026E 薪资/房价数据推演</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="fhec-btn" onclick="FinHubEduCompass.exportPersonalReport('pdf')">📄 导出个人诊断研报 (PDF)</button>
            <button class="fhec-btn primary" onclick="FinHubEduCompass.openPoster('personal_diag')">🖼 导出个人诊断海报</button>
          </div>
        </div>

        <div class="fhec-form-grid" style="margin-bottom:10px;">
          <div class="fhec-field">
            <label>当前学段 / 场景</label>
            <select class="fhec-select" onchange="FinHubEduCompass.updateProfile('stage',this.value)">
              <option value="gaokao" ${p.stage === 'gaokao' ? 'selected' : ''}>高考选科 / 志愿填报</option>
              <option value="postgrad" ${p.stage === 'postgrad' ? 'selected' : ''}>考研 / 保研方向选择</option>
              <option value="abroad" ${p.stage === 'abroad' ? 'selected' : ''}>海外留学选校与 ROI 评估</option>
              <option value="pivot" ${p.stage === 'pivot' ? 'selected' : ''}>大学生转专业 / 职业转型</option>
            </select>
          </div>
          <div class="fhec-field">
            <label>学业成绩分段（换算全省位次 / GPA）</label>
            <select class="fhec-select" onchange="FinHubEduCompass.updateProfile('scoreLevel',this.value)">
              ${Object.entries(SCORE_BAND_PCT).map(([k, v]) => `<option value="${k}" ${p.scoreLevel === k ? 'selected' : ''}>${esc(v.label)}</option>`).join('')}
            </select>
          </div>
          <div class="fhec-field">
            <label>家庭年教育预算与分层</label>
            <select class="fhec-select" onchange="FinHubEduCompass.updateProfile('budget',this.value)">
              <option value="low" ${p.budget === 'low' ? 'selected' : ''}>工薪务实档（≤ 5 万/年 · 严控性价比）</option>
              <option value="mid" ${p.budget === 'mid' ? 'selected' : ''}>中产进取档（10–30 万/年 · 平台与就业兼顾）</option>
              <option value="high" ${p.budget === 'high' ? 'selected' : ''}>出海国际档（35 万+/年 · 全球流动性优先）</option>
            </select>
          </div>
          <div class="fhec-field">
            <label>核心发展诉求</label>
            <select class="fhec-select" onchange="FinHubEduCompass.updateProfile('goal',this.value)">
              <option value="high_pay" ${p.goal === 'high_pay' ? 'selected' : ''}>高薪成长（AI/硬科技/高弹性）</option>
              <option value="stable" ${p.goal === 'stable' ? 'selected' : ''}>稳健抗周期（电网/医疗/法考/体制）</option>
              <option value="research" ${p.goal === 'research' ? 'selected' : ''}>科研深造（硕博/前沿实验室）</option>
              <option value="abroad" ${p.goal === 'abroad' ? 'selected' : ''}>出海与跨国就业（多币种创收）</option>
            </select>
          </div>
        </div>

        <div class="fhec-form-grid" style="margin-bottom:10px;">
          <div class="fhec-field">
            <label>意向城市（选填，如 深圳 / 杭州 / 慕尼黑）</label>
            <input class="fhec-input" type="text" placeholder="留空则由算法自动推荐" value="${esc(p.preferredCity)}" oninput="FinHubEduCompass.updateProfile('preferredCity',this.value,true)" />
          </div>
          <div class="fhec-field">
            <label>目标院校校验（选填，如 浙江大学 / TUM）</label>
            <input class="fhec-input" type="text" placeholder="输入意向校做红黄绿灯诊断" value="${esc(p.targetSchool)}" oninput="FinHubEduCompass.updateProfile('targetSchool',this.value,true)" />
          </div>
          <div class="fhec-field">
            <label>意向专业排雷（选填，如 金融 / 翻译 / 电气）</label>
            <input class="fhec-input" type="text" placeholder="输入意向专业查 AI 替代风险" value="${esc(p.targetMajor)}" oninput="FinHubEduCompass.updateProfile('targetMajor',this.value,true)" />
          </div>
          <div class="fhec-field">
            <label>诊断书称呼（海报支持一键脱敏）</label>
            <input class="fhec-input" type="text" value="${esc(p.nickname)}" oninput="FinHubEduCompass.updateProfile('nickname',this.value,true)" />
          </div>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:12px;">
          <div class="fhec-chip-row">
            <strong style="font-size:11.5px;min-width:68px;">优势学科：</strong>
            ${SUBJECT_OPTIONS.map((s) => `<button class="fhec-chip ${p.subjects.includes(s) ? 'active' : ''}" onclick="FinHubEduCompass.toggleProfileArray('subjects','${s}')">${s}</button>`).join('')}
          </div>
          <div class="fhec-chip-row">
            <strong style="font-size:11.5px;min-width:68px;">特质喜好：</strong>
            ${TRAIT_OPTIONS.map((t) => `<button class="fhec-chip ${p.traits.includes(t) ? 'active' : ''}" onclick="FinHubEduCompass.toggleProfileArray('traits','${t}')">${t}</button>`).join('')}
            <button class="fhec-btn primary" style="margin-left:auto;" onclick="FinHubEduCompass.recalculate()">⚡ 重新综合推演</button>
          </div>
        </div>

        <div class="fhec-verdict">
          <h3>${esc(d.headlineVerdict)}</h3>
          <div style="font-size:12px;color:var(--ink-secondary);">
            匹配家庭策略：<strong>${esc(d.familyProfile.title)}</strong> ｜ 取舍公式：<strong>${esc(d.familyProfile.formula)}</strong>
          </div>
        </div>

        ${d.targetCheck ? `
          <div class="fhec-signal ${d.targetCheck.signal}" style="margin-top:10px;">
            <strong>${d.targetCheck.signal === 'green' ? '🟢 意向目标红绿灯：可行扎实' : (d.targetCheck.signal === 'red' ? '🔴 意向目标高危预警：建议纠偏' : '🟡 意向目标客观提示：需严看门槛')}</strong>
            <ul class="fhec-list" style="margin-top:4px;">${d.targetCheck.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
          </div>` : ''}
      </div>

      <div class="fhec-grid-2">
        <div class="fhec-panel">
          <div class="fhec-panel-head">
            <h4 class="fhec-panel-title">✅ 强烈推荐专业 Top 6（AI 时代高壁垒匹配）</h4>
            <span class="fhec-panel-sub">综合学科、特质、AI 替代率与 5 年成长</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${d.recommendedMajors.map((m, i) => `
              <div class="fhec-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <h4>${i + 1}. ${esc(m.zh)}</h4>
                  <div style="display:flex;gap:5px;align-items:center;">
                    <span class="fhec-tag ${quadTagClass(m.quadrant)}">${esc(state.eduData.quadrants[m.quadrant].badge)}</span>
                    <strong style="font-size:13px;">匹配 ${m.matchScore}</strong>
                  </div>
                </div>
                <p><strong>定性：</strong>${esc(m.verdict)}</p>
                <div style="font-size:11.5px;color:var(--ink-secondary);">
                  AI 替代风险 <strong>${m.aiReplaceRisk}%</strong> · 起薪 <strong>${m.startSalaryK}k</strong> → 5年 <strong>${m.y5SalaryK}k</strong> · ${esc(m.degreeNeed)}
                </div>
                <div style="font-size:11.5px;color:#166534;">💡 AI 时代读法：${esc(m.aiEraPath)}</div>
              </div>`).join('')}
          </div>
        </div>

        <div class="fhec-panel">
          <div class="fhec-panel-head">
            <h4 class="fhec-panel-title">⛔ 重点避坑预警 & 联动高健康度就业城市</h4>
            <span class="fhec-panel-sub">直连 FinHub 中国 36 城与全球 50 城数据库</span>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
            ${d.avoidMajors.map((m) => `
              <div class="fhec-card" style="border-left:3px solid #B42318;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <h4>${esc(m.zh)}</h4>
                  <span class="fhec-tag high-risk">AI 替代风险 ${m.aiReplaceRisk}%</span>
                </div>
                <p>${esc(m.verdict)} — ${esc(m.pitfalls)}</p>
              </div>`).join('')}
          </div>

          <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">🇨🇳 最匹配你的中国就业城市（按 FinHub 健康度排序）</div>
          <div class="fhec-grid-2" style="margin-bottom:12px;">
            ${d.recommendedCnCities.map((c) => `
              <div class="fhec-card" style="padding:9px 11px;">
                <div style="display:flex;justify-content:space-between;">
                  <strong>${esc(c.zh)}</strong>
                  <span class="fhec-tag dividend">${c.totalScore}分 · ${c.grade}</span>
                </div>
                <div style="font-size:11px;color:var(--ink-secondary);">房价收入比 ${c.estPriceToIncome}× · ${esc(c.tier)}</div>
              </div>`).join('')}
          </div>

          <div style="font-size:12.5px;font-weight:700;margin-bottom:6px;">🌐 国际对标与出海目标城市（全球 50 城库）</div>
          <div class="fhec-grid-3">
            ${d.recommendedGlobalCities.map((g) => `
              <div class="fhec-card" style="padding:9px 10px;">
                <strong>${esc(g.zh)}</strong>
                <div style="font-size:11px;color:var(--ink-secondary);">${esc(g.countryZh)} · 10Y ${g.gdpCagr10y}%</div>
                <div style="font-size:11px;">中位薪 $${Math.round(g.medianWageUsd / 1000)}k · ${g.priceToIncome}×</div>
              </div>`).join('')}
          </div>
        </div>
      </div>

      <div class="fhec-panel">
        <div class="fhec-panel-head">
          <h4 class="fhec-panel-title">🎓 中国高校「冲 / 稳 / 保」梯队 + 全球高 ROI 留学匹配</h4>
          <span class="fhec-panel-sub">已结合您的成绩分段、专业匹配度、所在城市健康度与家庭预算过滤</span>
        </div>
        <div class="fhec-grid-3" style="margin-bottom:14px;">
          ${[
            ['🚀 冲刺档（跳一跳够得着）', d.cnUniTiers.reach],
            ['🎯 稳妥核心档（精准匹配）', d.cnUniTiers.match],
            ['🛡 保底兜底档（保专业不掉坑）', d.cnUniTiers.safety]
          ].map(([title, list]) => `
            <div class="fhec-card">
              <h4 style="border-bottom:1px solid var(--border-hairline);padding-bottom:6px;">${title}</h4>
              ${list.length ? list.map((u) => `
                <div style="padding:6px 0;border-bottom:1px dashed var(--border-hairline);">
                  <div style="display:flex;justify-content:space-between;align-items:center;">
                    <strong>${esc(u.zh)}</strong>
                    <span class="fhec-tag moat">${esc(u.cityZh)} ${u.cityHealthScore}/${u.cityHealthGrade}</span>
                  </div>
                  <div style="font-size:11px;color:var(--ink-secondary);">${esc(u.tier)} · 参考段 ${esc(u.scoreBand)}</div>
                  <div style="font-size:11.2px;margin-top:2px;">匹配王牌：${esc(u.matchedMajors.join('、') || '综合工科/优势专业')}</div>
                  <div style="font-size:11px;color:var(--ink-secondary);margin-top:2px;">⚠ ${esc(u.watchOut)}</div>
                </div>`).join('') : '<p>当前分段可重点参考相邻梯队或调整意向专业</p>'}
            </div>`).join('')}
        </div>

        <div style="font-size:12.5px;font-weight:700;margin-bottom:8px;">✈️ 符合你当前家庭预算（≤ ${BUDGET_MAX_WAN[p.budget]} 万/年）的全球高 ROI 留学匹配校</div>
        <div class="fhec-grid-4">
          ${d.globalUniPicks.map((u) => `
            <div class="fhec-card">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <strong>${esc(u.zh)}</strong>
                <span class="fhec-tag dividend">ROI ${u.roiScore}</span>
              </div>
              <div style="font-size:11px;color:var(--ink-secondary);">${esc(u.countryZh)} · ${esc(u.globalCityZh)} · 约 ${u.budgetWanPerYr} 万/年</div>
              <p style="font-size:11.5px;">${esc(u.highlight)}</p>
              <div style="font-size:11px;color:#8C6322;">工签分 ${u.visaScore} · 当地中位年薪 $${Math.round(u.cityWageUsd / 1000)}k</div>
            </div>`).join('')}
        </div>
      </div>

      <div class="fhec-grid-2">
        <div class="fhec-panel">
          <div class="fhec-panel-head">
            <h4 class="fhec-panel-title">🗺 AI 时代学子 4 年落地行动路线图</h4>
          </div>
          <ul class="fhec-list">${d.fourYearRoadmap.map((step) => `<li>${esc(step)}</li>`).join('')}</ul>
        </div>
        <div class="fhec-panel">
          <div class="fhec-panel-head">
            <h4 class="fhec-panel-title">🤖 深度 AI 二次追问提示词（已注入 FinHub 实时数据）</h4>
            <button class="fhec-btn mini primary" onclick="FinHubEduCompass.copyAiPrompt()">📋 一键复制发给 Gemini / Claude / DeepSeek</button>
          </div>
          <textarea id="fhec-ai-prompt-box" class="fhec-prompt-box" readonly>${esc(d.aiDeepPrompt)}</textarea>
        </div>
      </div>`;
  }

  function renderRedBlackTab() {
    const all = state.eduData.majors;
    const cats = ['all', ...new Set(all.map((m) => m.category))];
    const filtered = all.filter((m) => {
      if (state.quadFilter !== 'all' && m.quadrant !== state.quadFilter) return false;
      if (state.majorCat !== 'all' && m.category !== state.majorCat) return false;
      if (state.majorQuery.trim()) {
        const q = state.majorQuery.trim().toLowerCase();
        if (!`${m.zh} ${m.en} ${m.verdict} ${m.examTags.join(' ')}`.toLowerCase().includes(q)) return false;
      }
      return true;
    }).sort((a, b) => (a.aiReplaceRisk - b.aiReplaceRisk) || (b.y5SalaryK - a.y5SalaryK));

    return `
      <div class="fhec-panel">
        <div class="fhec-panel-head">
          <div>
            <h3 class="fhec-panel-title">AI 时代 48 核心专业四象限矩阵（等分 2×2 格局）</h3>
            <div class="fhec-panel-sub">每个胶囊标注「AI 替代风险% · 5 年参考月薪」｜点击象限或专业即可定位下方详表</div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="fhec-btn gold" onclick="FinHubEduCompass.openPoster('major_full_catalog')">📜 全量 48 专业详表海报</button>
            <button class="fhec-btn primary" onclick="FinHubEduCompass.openPoster('major_red_black')">🖼 红黑对比海报</button>
          </div>
        </div>
        ${buildMajorQuadrantMatrix(all)}
      </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <div class="fhec-chip-row">
              <button class="fhec-chip ${state.quadFilter === 'all' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('quadFilter','all')">全部 (48)</button>
              <button class="fhec-chip ${state.quadFilter === 'ai_dividend' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('quadFilter','ai_dividend')">🟢 AI乘数红利 (14)</button>
              <button class="fhec-chip ${state.quadFilter === 'moat_steady' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('quadFilter','moat_steady')">🔵 强刚需护城河 (14)</button>
              <button class="fhec-chip ${state.quadFilter === 'red_ocean' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('quadFilter','red_ocean')">🟡 红海内卷预警 (11)</button>
              <button class="fhec-chip ${state.quadFilter === 'high_risk' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('quadFilter','high_risk')">🔴 高AI替代避坑 (9)</button>
            </div>
            <select class="fhec-select" onchange="FinHubEduCompass.setFilter('majorCat',this.value)">
              ${cats.map((c) => `<option value="${c}" ${state.majorCat === c ? 'selected' : ''}>${c === 'all' ? '全部学科门类' : c}</option>`).join('')}
            </select>
            <input class="fhec-input" type="text" placeholder="搜索专业/出路关键词..." value="${esc(state.majorQuery)}" oninput="FinHubEduCompass.setFilter('majorQuery',this.value)" />
          </div>
          <button class="fhec-btn mini gold" onclick="FinHubEduCompass.openPoster('major_full_catalog','current_filter')">🖼 导出当前列表海报 (${filtered.length}项)</button>
        </div>

      <div class="fhec-table-wrap">
        <table class="fhec-table">
          <thead>
            <tr>
              <th>专业名称 / 类别</th>
              <th>评级象限</th>
              <th class="fhec-num">AI替代风险</th>
              <th class="fhec-num">起薪→5年</th>
              <th>核心定性与避坑真相</th>
              <th>AI 时代正确读法</th>
            </tr>
          </thead>
          <tbody>
            ${filtered.map((m) => `
              <tr>
                <td style="min-width:170px;">
                  <strong>${esc(m.zh)}</strong>
                  <div style="font-size:10.5px;color:var(--ink-secondary);">${esc(m.category)} · ${esc(m.degreeNeed)}</div>
                </td>
                <td style="white-space:nowrap;width:92px;"><span class="fhec-tag ${quadTagClass(m.quadrant)}">${esc(state.eduData.quadrants[m.quadrant].badge)}</span></td>
                <td class="fhec-num" style="font-weight:700;color:${m.aiReplaceRisk >= 60 ? '#B42318' : (m.aiReplaceRisk <= 20 ? '#166534' : 'inherit')};">${m.aiReplaceRisk}%</td>
                <td class="fhec-num">${m.startSalaryK}k → <strong>${m.y5SalaryK}k</strong></td>
                <td style="min-width:230px;font-size:11.8px;line-height:1.5;">
                  <div><strong>${esc(m.verdict)}</strong></div>
                  <div style="color:var(--ink-secondary);margin-top:2px;">⚠ ${esc(m.pitfalls)}</div>
                </td>
                <td style="min-width:210px;font-size:11.8px;line-height:1.5;color:#166534;">${esc(m.aiEraPath)}</td>
              </tr>`).join('')}
          </tbody>
        </table>
      </div>`;
  }

  function renderCnUnisTab() {
    const all = state.eduData.cnUniversities;
    const majorMap = new Map(state.eduData.majors.map((m) => [m.id, m.zh]));
    const filtered = all.filter((u) => {
      if (state.cnUniTier === 'c9' && !u.tier.includes('C9')) return false;
      if (state.cnUniTier === '985' && !u.tier.includes('985')) return false;
      if (state.cnUniTier === '211' && !u.tier.includes('211')) return false;
      if (state.cnUniTier === 'value' && !/双非|新锐/.test(u.tier)) return false;
      if (state.cnUniQuery.trim()) {
        const q = state.cnUniQuery.trim().toLowerCase();
        const hay = `${u.zh} ${u.cityZh} ${u.tier} ${u.highlight} ${u.strongMajors.map((id) => majorMap.get(id)).join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return `
      <div class="fhec-panel">
        <div class="fhec-panel-head">
          <div>
            <h3 class="fhec-panel-title">中国 52 所标杆与高性价比高校 × 城市健康度黄金三角</h3>
            <div class="fhec-panel-sub">打破唯排名论：每所院校实时挂载 FinHub 所在城市健康度得分、房价收入比与王牌就业真相</div>
          </div>
          <button class="fhec-btn primary" onclick="FinHubEduCompass.openPoster('cn_uni_triangle')">🖼 导出中国选校三角海报</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">
          <div class="fhec-chip-row">
            <button class="fhec-chip ${state.cnUniTier === 'all' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('cnUniTier','all')">全部 (${all.length})</button>
            <button class="fhec-chip ${state.cnUniTier === 'c9' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('cnUniTier','c9')">C9 顶校</button>
            <button class="fhec-chip ${state.cnUniTier === '985' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('cnUniTier','985')">985 梯队</button>
            <button class="fhec-chip ${state.cnUniTier === '211' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('cnUniTier','211')">行业王牌 211</button>
            <button class="fhec-chip ${state.cnUniTier === 'value' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('cnUniTier','value')">新锐 & 高性价比双非王牌</button>
          </div>
          <input class="fhec-input" type="text" placeholder="搜高校/城市/王牌专业..." value="${esc(state.cnUniQuery)}" oninput="FinHubEduCompass.setFilter('cnUniQuery',this.value)" />
        </div>
        <div class="fhec-table-wrap">
          <table class="fhec-table">
            <thead>
              <tr>
                <th>高校 / 层次</th>
                <th>所在城市与 FinHub 健康度</th>
                <th class="fhec-num">参考分段</th>
                <th>核心王牌专业</th>
                <th>真实优势与防踩坑提示</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((u) => {
                const h = state.cnHealthMap.get(u.cityId);
                return `
                  <tr>
                    <td style="min-width:155px;">
                      <strong>${esc(u.zh)}</strong>
                      <div style="font-size:10.5px;color:var(--ink-secondary);">${esc(u.tier)}</div>
                    </td>
                    <td style="white-space:nowrap;">
                      <strong>${esc(u.cityZh)}</strong>
                      <span class="fhec-tag dividend">${h?.totalScore || '—'} · ${h?.grade || '—'}</span>
                      <div style="font-size:10.5px;color:var(--ink-secondary);">房价收入比 ${h?.estPriceToIncome || '—'}×</div>
                    </td>
                    <td class="fhec-num"><strong>${esc(u.scoreBand)}</strong></td>
                    <td style="min-width:190px;">
                      <div style="display:flex;flex-wrap:wrap;gap:4px;">
                        ${u.strongMajors.slice(0, 4).map((id) => `<span class="fhec-tag">${esc((majorMap.get(id) || id).replace(/（.*）/g, ''))}</span>`).join('')}
                      </div>
                    </td>
                    <td style="min-width:250px;font-size:11.8px;line-height:1.5;">
                      <div>${esc(u.highlight)}</div>
                      <div style="color:#8C6322;margin-top:2px;">⚠ ${esc(u.watchOut)}</div>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderGlobalUnisTab() {
    const all = state.eduData.globalUniversities;
    const majorMap = new Map(state.eduData.majors.map((m) => [m.id, m.zh]));
    const filtered = all.filter((u) => {
      if (state.glBudgetFilter === 'low20' && u.budgetWanPerYr > 22) return false;
      if (state.glBudgetFilter === 'mid45' && (u.budgetWanPerYr <= 22 || u.budgetWanPerYr > 46)) return false;
      if (state.glBudgetFilter === 'high' && u.budgetWanPerYr <= 46) return false;
      if (state.glRegionFilter !== 'all' && u.region !== state.glRegionFilter) return false;
      return true;
    }).sort((a, b) => b.roiScore - a.roiScore);

    return `
      <div class="fhec-panel">
        <div class="fhec-panel-head">
          <div>
            <h3 class="fhec-panel-title">全球 30 所留学名校 ROI 排行榜（拒绝中介滤镜）</h3>
            <div class="fhec-panel-sub">联动 FinHub 全球 50 城中位薪资与工签友好度，按年均总花费（学费+生活费）透明拆解回报</div>
          </div>
          <button class="fhec-btn primary" onclick="FinHubEduCompass.openPoster('global_roi')">🖼 导出全球留学 ROI 海报</button>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:12px;">
          <div class="fhec-chip-row">
            <button class="fhec-chip ${state.glBudgetFilter === 'all' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('glBudgetFilter','all')">全预算 (${all.length})</button>
            <button class="fhec-chip ${state.glBudgetFilter === 'low20' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('glBudgetFilter','low20')">💎 欧亚低学费高ROI (≤22万/年)</button>
            <button class="fhec-chip ${state.glBudgetFilter === 'mid45' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('glBudgetFilter','mid45')">中产优选 (23–46万/年)</button>
            <button class="fhec-chip ${state.glBudgetFilter === 'high' ? 'active' : ''}" onclick="FinHubEduCompass.setFilter('glBudgetFilter','high')">英美顶校 (47万+/年)</button>
          </div>
          <select class="fhec-select" onchange="FinHubEduCompass.setFilter('glRegionFilter',this.value)">
            <option value="all" ${state.glRegionFilter === 'all' ? 'selected' : ''}>全部大区</option>
            <option value="欧洲" ${state.glRegionFilter === '欧洲' ? 'selected' : ''}>欧洲（德/瑞/荷/英/北欧）</option>
            <option value="亚太" ${state.glRegionFilter === '亚太' ? 'selected' : ''}>亚太（新/港/日/澳/马/韩）</option>
            <option value="北美" ${state.glRegionFilter === '北美' ? 'selected' : ''}>北美（美/加）</option>
          </select>
        </div>
        <div class="fhec-table-wrap">
          <table class="fhec-table">
            <thead>
              <tr>
                <th>海外名校 / 国家</th>
                <th>所在城市与当地中位年薪</th>
                <th class="fhec-num">年花费(万)</th>
                <th class="fhec-num">工签分</th>
                <th class="fhec-num">ROI分</th>
                <th>优势王牌与避坑真相</th>
              </tr>
            </thead>
            <tbody>
              ${filtered.map((u) => {
                const gc = state.glCityMap.get(u.globalCityId);
                return `
                  <tr>
                    <td style="min-width:165px;">
                      <strong>${esc(u.zh)}</strong>
                      <div style="font-size:10.5px;color:var(--ink-secondary);">${esc(u.en)} · ${esc(u.countryZh)}</div>
                    </td>
                    <td style="white-space:nowrap;">
                      <strong>${esc(u.globalCityZh)}</strong>
                      <div style="font-size:10.5px;color:var(--ink-secondary);">中位年薪 $${gc ? Math.round(gc.micro.medianWageUsd / 1000) : '—'}k · 房价收入比 ${gc?.micro.priceToIncome || '—'}×</div>
                    </td>
                    <td class="fhec-num" style="font-weight:700;color:${u.budgetWanPerYr <= 22 ? '#166534' : 'inherit'};">¥${u.budgetWanPerYr}万</td>
                    <td class="fhec-num">${u.visaScore}</td>
                    <td class="fhec-num"><strong>${u.roiScore}</strong></td>
                    <td style="min-width:260px;font-size:11.8px;line-height:1.5;">
                      <div><strong>${esc(u.highlight)}</strong></div>
                      <div style="font-size:11px;color:var(--ink-secondary);margin-top:2px;">强项：${esc(u.strongMajors.map((id) => (majorMap.get(id) || id).replace(/（.*）/g, '')).join(' / '))}</div>
                      <div style="color:#8C6322;margin-top:2px;">⚠ ${esc(u.watchOut)}</div>
                    </td>
                  </tr>`;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>`;
  }

  function renderFamilyMatrixTab() {
    const fps = state.eduData.familyProfiles || [];
    return `
      <div class="fhec-grid-3">
        ${fps.map((f, idx) => `
          <div class="fhec-panel" style="display:flex;flex-direction:column;gap:10px;">
            <span class="fhec-tag ${idx === 0 ? 'dividend' : (idx === 1 ? 'moat' : 'red-ocean')}">家庭决策模型 0${idx + 1}</span>
            <h3 class="fhec-panel-title" style="font-size:15px;">${esc(f.title)}</h3>
            <div class="fhec-verdict" style="padding:10px 12px;">
              <div style="font-size:11.5px;font-weight:700;color:var(--accent-gold,#8C6322);">核心权重公式</div>
              <div style="font-size:13px;font-weight:700;margin-top:2px;">${esc(f.formula)}</div>
            </div>
            <p style="font-size:12.4px;line-height:1.65;margin:0;">${esc(f.coreRule)}</p>
            <div>
              <div style="font-size:12px;font-weight:700;color:#166534;margin-bottom:4px;">✅ 建议优先做法</div>
              <ul class="fhec-list">${f.doList.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            </div>
            <div>
              <div style="font-size:12px;font-weight:700;color:#B42318;margin-bottom:4px;">⛔ 坚决避开误区</div>
              <ul class="fhec-list">${f.avoidList.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>
            </div>
          </div>`).join('')}
      </div>
      <div class="fhec-panel">
        <p style="margin:0;font-size:12px;color:var(--ink-secondary);line-height:1.65;">${esc(state.eduData.meta.disclaimerZh)}</p>
      </div>`;
  }

  function render() {
    const root = document.getElementById('edu-compass-module-root');
    if (!root) return;
    if (!state.loaded) {
      root.innerHTML = `<div style="padding:28px;text-align:center;color:var(--ink-secondary);font-size:13px;">正在加载「学峰智脑 · AI 升学与专业罗盘」数据库（48 专业 × 82 中外名校 × FinHub 城市联动）...</div>`;
      ensureLoaded().then((ok) => { if (ok) render(); });
      return;
    }

    const tabs = [
      { id: 'ai_brain',      lbl: '🧠 个人升学 AI 诊断台' },
      { id: 'red_black',     lbl: '📊 AI 时代专业红黑榜 (48)' },
      { id: 'cn_unis',       lbl: '🇨🇳 中国高校×城市三角 (52)' },
      { id: 'global_unis',   lbl: '🌐 全球高 ROI 留学库 (30)' },
      { id: 'family_matrix', lbl: '⚖️ 家庭分层决策矩阵' }
    ];

    let body = '';
    if (state.activeTab === 'red_black') body = renderRedBlackTab();
    else if (state.activeTab === 'cn_unis') body = renderCnUnisTab();
    else if (state.activeTab === 'global_unis') body = renderGlobalUnisTab();
    else if (state.activeTab === 'family_matrix') body = renderFamilyMatrixTab();
    else body = renderAiBrainTab();

    root.innerHTML = `
      <div class="fhec-root">
        <div class="fhec-topbar">
          <div class="fhec-tabs">
            ${tabs.map((t) => `<button class="fhec-tab ${state.activeTab === t.id ? 'active' : ''}" onclick="FinHubEduCompass.setTab('${t.id}')">${esc(t.lbl)}</button>`).join('')}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="fhec-btn" onclick="FinHubEduCompass.exportPersonalReport('md')">📝 导出规划书 (.md)</button>
            <button class="fhec-btn primary" onclick="FinHubEduCompass.openPoster()">🖼 升学/专业专题海报</button>
          </div>
        </div>
        ${body}
      </div>`;
  }

  // ==================== POSTER STUDIO & POSTER HUB BLOCK #17 ====================
  function openPoster(explicitTopic, explicitCatalogScope) {
    if (explicitTopic && POSTER_TOPICS[explicitTopic]) {
      state.poster.topic = explicitTopic;
    } else if (state.activeTab === 'red_black') state.poster.topic = 'major_full_catalog';
    else if (state.activeTab === 'cn_unis') state.poster.topic = 'cn_uni_triangle';
    else if (state.activeTab === 'global_unis') state.poster.topic = 'global_roi';
    else state.poster.topic = 'personal_diag';

    if (explicitCatalogScope) state.poster.catalogScope = explicitCatalogScope;
    else if (explicitTopic === 'major_full_catalog') state.poster.catalogScope = 'all48';

    ensureLoaded().then(() => {
      if (typeof window.openPosterModal === 'function') {
        window.openPosterModal('edu_compass_full');
      }
    });
  }

  function renderPosterControls() {
    const panel = document.getElementById('poster-custom-panel');
    if (!panel) return;
    const cfg = state.poster;
    const topicBtns = Object.entries(POSTER_TOPICS).map(([k, m]) => `
      <button class="btn-mini" style="${cfg.topic === k ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}"
        onclick="FinHubEduCompass.updatePosterField('topic','${k}')">${esc(m.zh)}</button>`).join('');
    const fmtBtns = [
      { id: 'long_2x',   lbl: '2× 杂志长图 (1080×1920)' },
      { id: 'wechat_34', lbl: '社媒 3:4 (1080×1440)' },
      { id: 'slide_169', lbl: '演示横版 16:9 (1600×900)' }
    ].map((f) => `
      <button class="btn-mini" style="${cfg.format === f.id ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}"
        onclick="FinHubEduCompass.updatePosterField('format','${f.id}')">${esc(f.lbl)}</button>`).join('');

    const scopeBtns = [
      { id: 'all48',          lbl: '全量 48 专业' },
      { id: 'current_filter', lbl: '按当前页面筛选' },
      { id: 'safe28',         lbl: '仅安全优选 (28项)' },
      { id: 'warn20',         lbl: '仅红海与避坑 (20项)' }
    ].map((s) => `
      <button class="btn-mini" style="${cfg.catalogScope === s.id ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}"
        onclick="FinHubEduCompass.updatePosterField('catalogScope','${s.id}')">${esc(s.lbl)}</button>`).join('');

    panel.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:8px;">
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <span style="font-size:11.5px;font-weight:700;">学峰智脑海报专题：</span>${topicBtns}
        </div>
        ${cfg.topic === 'major_full_catalog' ? `
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <span style="font-size:11.5px;font-weight:700;">导出范围：</span>${scopeBtns}
        </div>` : `
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
          <span style="font-size:11.5px;font-weight:700;">画幅规格：</span>${fmtBtns}
          ${cfg.topic === 'personal_diag' ? `
            <label style="font-size:11.5px;margin-left:8px;cursor:pointer;">
              <input type="checkbox" ${cfg.anonymize ? 'checked' : ''} onchange="FinHubEduCompass.updatePosterField('anonymize',this.checked)" />
              脱敏隐藏称呼（适合公开分享）
            </label>` : ''}
        </div>`}
      </div>`;
  }

  function updatePosterField(field, val) {
    state.poster[field] = val;
    renderPosterControls();
    if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas();
  }

  function getPosterFilenameSlug() {
    return `XUEFENG-AI-${(state.poster.topic || 'DIAGNOSIS').toUpperCase()}`;
  }

  function wrapCanvas(ctx, text, x, y, maxW, lineH, maxLines = 3) {
    const chars = String(text || '').split('');
    let line = '', lines = 0;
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
      } else line = test;
    }
    if (line) { ctx.fillText(line, x, y + lines * lineH); lines++; }
    return y + lines * lineH;
  }

  function drawPosterCanvas(canvas, st) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cfg = state.poster;
    const bg = st?.bg || '#FAF8F4';
    const card = st?.card || '#FFFFFF';
    const ink = st?.ink || '#1A1918';
    const sub = st?.sub || '#5F5A52';
    const gold = st?.gold || st?.accent || '#A17A38';
    const border = st?.line || 'rgba(26,25,24,0.14)';

    if (!state.loaded || !state.eduData) {
      const W0 = 1080, H0 = 640, dpr0 = 2;
      canvas.width = W0 * dpr0; canvas.height = H0 * dpr0;
      ctx.setTransform(dpr0, 0, 0, dpr0, 0, 0);
      ctx.fillStyle = bg; ctx.fillRect(0, 0, W0, H0);
      ctx.fillStyle = ink; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('正在加载「学峰智脑」升学数据...', W0 / 2, H0 / 2);
      ctx.textAlign = 'left';
      ensureLoaded().then(() => { if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas(); });
      return;
    }

    // Dynamic full-length high-res poster for All 48 Majors / Filtered Catalog (zero truncation!)
    if (cfg.topic === 'major_full_catalog') {
      const all = state.eduData.majors;
      let list = all;
      let scopeLabel = '全量 48 核心专业（按四大象限分组 · 无截断）';
      if (cfg.catalogScope === 'current_filter') {
        list = all.filter((m) => {
          if (state.quadFilter !== 'all' && m.quadrant !== state.quadFilter) return false;
          if (state.majorCat !== 'all' && m.category !== state.majorCat) return false;
          if (state.majorQuery.trim()) {
            const q = state.majorQuery.trim().toLowerCase();
            if (!`${m.zh} ${m.en} ${m.verdict} ${m.examTags.join(' ')}`.toLowerCase().includes(q)) return false;
          }
          return true;
        });
        scopeLabel = `当前页面筛选详表（共 ${list.length} 项专业）`;
      } else if (cfg.catalogScope === 'safe28') {
        list = all.filter((m) => m.quadrant === 'ai_dividend' || m.quadrant === 'moat_steady');
        scopeLabel = `AI 时代安全优选专业全集（红利 + 护城河共 ${list.length} 项）`;
      } else if (cfg.catalogScope === 'warn20') {
        list = all.filter((m) => m.quadrant === 'red_ocean' || m.quadrant === 'high_risk');
        scopeLabel = `红海内卷与高 AI 替代避坑全集（共 ${list.length} 项）`;
      }

      const groupDefs = [
        { key: 'ai_dividend', title: '🟢 AI 乘数红利（强烈推荐 · 值得重仓）', badge: '强烈推荐', color: '#166534' },
        { key: 'moat_steady', title: '🔵 强刚需护城河（稳健优选 · 长期抗周期）', badge: '稳健优选', color: '#2A5282' },
        { key: 'red_ocean',   title: '🟡 红海分化转型（慎选分化 · 严看名校与转型）', badge: '慎选分化', color: '#8C6322' },
        { key: 'high_risk',   title: '🔴 高 AI 替代坑位（红牌避坑 · 坚决慎选）', badge: '红牌避坑', color: '#B42318' }
      ];
      const groups = groupDefs.map((g) => ({
        ...g,
        items: list.filter((m) => m.quadrant === g.key).sort((a, b) => (a.aiReplaceRisk - b.aiReplaceRisk) || (b.y5SalaryK - a.y5SalaryK))
      })).filter((g) => g.items.length > 0);

      const W = 1200, pad = 48, innerW = W - pad * 2;
      const rowH = 78, grpHeadH = 44, colHeadH = 34;
      const totalRows = groups.reduce((s, g) => s + g.items.length, 0);
      const H = Math.max(900, 232 + groups.length * (grpHeadH + colHeadH + 14) + totalRows * rowH + 84);
      const dpr = (H * 2 > 14000) ? 1.5 : 2;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = ink; ctx.fillRect(pad, 34, innerW, 3);
      ctx.fillStyle = gold; ctx.fillRect(pad, 40, 130, 2);
      ctx.fillStyle = sub; ctx.font = '700 13.5px sans-serif';
      ctx.fillText('FINHUB · 学峰智脑 AI 升学与专业罗盘 · 全量专业红黑详表长图', pad, 64);
      ctx.textAlign = 'right';
      ctx.fillText(`共收录 ${totalRows} 项专业 · 2× RETINA EDITION`, W - pad, 64);
      ctx.textAlign = 'left';

      ctx.fillStyle = ink; ctx.font = 'bold 40px "Noto Serif SC", Georgia, serif';
      ctx.fillText('AI 时代大学专业全景详表（替代风险 × 5年月薪 × 读法）', pad, 112);
      ctx.fillStyle = sub; ctx.font = '600 17px sans-serif';
      ctx.fillText(scopeLabel, pad, 144);

      // Summary 4-pill strip
      const statItems = [
        ['AI乘数红利', all.filter((m) => m.quadrant === 'ai_dividend').length + '项', '#166534'],
        ['强刚需护城河', all.filter((m) => m.quadrant === 'moat_steady').length + '项', '#2A5282'],
        ['红海内卷预警', all.filter((m) => m.quadrant === 'red_ocean').length + '项', '#8C6322'],
        ['高AI替代避坑', all.filter((m) => m.quadrant === 'high_risk').length + '项', '#B42318']
      ];
      const sw = (innerW - 36) / 4;
      statItems.forEach((si, idx) => {
        const sx = pad + idx * (sw + 12);
        ctx.fillStyle = card; ctx.fillRect(sx, 162, sw, 46);
        ctx.strokeStyle = border; ctx.strokeRect(sx, 162, sw, 46);
        ctx.fillStyle = si[2]; ctx.fillRect(sx, 162, 4, 46);
        ctx.fillStyle = sub; ctx.font = '600 13px sans-serif';
        ctx.fillText(si[0], sx + 14, 190);
        ctx.textAlign = 'right'; ctx.fillStyle = si[2]; ctx.font = 'bold 18px Georgia, serif';
        ctx.fillText(si[1], sx + sw - 14, 191);
        ctx.textAlign = 'left';
      });

      let y = 228;
      let seq = 1;
      groups.forEach((g) => {
        // Group banner
        ctx.fillStyle = g.color; ctx.fillRect(pad, y, innerW, grpHeadH);
        ctx.fillStyle = '#FFFFFF'; ctx.font = 'bold 17px "Noto Serif SC", sans-serif';
        ctx.fillText(`${g.title}（${g.items.length} 项）`, pad + 16, y + 28);
        y += grpHeadH;

        // Column headers
        ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, colHeadH);
        ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, colHeadH);
        ctx.fillStyle = sub; ctx.font = '700 12.5px sans-serif';
        ctx.fillText('专业名称 / 类别与学历', pad + 14, y + 22);
        ctx.fillText('评级象限', pad + 266, y + 22);
        ctx.fillText('AI风险', pad + 368, y + 22);
        ctx.fillText('起薪→5年', pad + 442, y + 22);
        ctx.fillText('核心定性与 AI 时代读法', pad + 556, y + 22);
        y += colHeadH;

        g.items.forEach((m, idx) => {
          ctx.fillStyle = idx % 2 === 0 ? card : bg;
          ctx.fillRect(pad, y, innerW, rowH);
          ctx.strokeStyle = border;
          ctx.strokeRect(pad, y, innerW, rowH);

          // Col 1: Name + category/degree
          ctx.fillStyle = ink; ctx.font = 'bold 15px sans-serif';
          const shortTitle = `${String(seq).padStart(2, '0')}. ${m.zh}`;
          wrapCanvas(ctx, shortTitle, pad + 14, y + 26, 244, 19, 1);
          ctx.fillStyle = sub; ctx.font = '500 12px sans-serif';
          ctx.fillText(`${m.category} · ${m.degreeNeed}`, pad + 14, y + 52);

          // Col 2: Single-line crisp badge
          ctx.strokeStyle = g.color; ctx.lineWidth = 1.2;
          ctx.strokeRect(pad + 264, y + 20, 82, 26);
          ctx.fillStyle = g.color; ctx.font = 'bold 12.5px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText(g.badge, pad + 305, y + 38);
          ctx.textAlign = 'left';

          // Col 3: AI Replace Risk
          ctx.fillStyle = m.aiReplaceRisk >= 60 ? '#B42318' : (m.aiReplaceRisk <= 20 ? '#166534' : ink);
          ctx.font = 'bold 16px Georgia, serif';
          ctx.fillText(`${m.aiReplaceRisk}%`, pad + 368, y + 39);

          // Col 4: Salary
          ctx.fillStyle = ink; ctx.font = 'bold 14px sans-serif';
          ctx.fillText(`${m.startSalaryK}k→${m.y5SalaryK}k`, pad + 442, y + 39);

          // Col 5: Verdict + AI era path (2 crisp lines)
          ctx.fillStyle = ink; ctx.font = '600 13px sans-serif';
          wrapCanvas(ctx, m.verdict, pad + 556, y + 26, innerW - 570, 18, 1);
          ctx.fillStyle = sub; ctx.font = '500 12px sans-serif';
          wrapCanvas(ctx, `读法/提示：${m.aiEraPath}`, pad + 556, y + 50, innerW - 570, 17, 1);

          y += rowH;
          seq++;
        });
        y += 14;
      });

      ctx.strokeStyle = border; ctx.beginPath(); ctx.moveTo(pad, H - 52); ctx.lineTo(W - pad, H - 52); ctx.stroke();
      ctx.fillStyle = sub; ctx.font = '500 13px sans-serif';
      ctx.fillText('学峰智脑 · 基于 FinHub 全球 50 城与中国 36 城经济中枢量化生成 · 仅供理性选科与职业参考', pad, H - 26);
      ctx.textAlign = 'right'; ctx.fillText('finhub.chenzhe223.workers.dev', W - pad, H - 26); ctx.textAlign = 'left';
      return;
    }

    const dpr = 2;
    const [W, H] = cfg.format === 'slide_169' ? [1600, 900] : (cfg.format === 'wechat_34' ? [1080, 1440] : [1080, 1920]);
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

    const pad = 54, innerW = W - pad * 2;
    ctx.fillStyle = ink; ctx.fillRect(pad, 36, innerW, 3);
    ctx.fillStyle = gold; ctx.fillRect(pad, 42, 120, 2);
    ctx.fillStyle = sub; ctx.font = '700 14px sans-serif';
    ctx.fillText('FINHUB · 学峰智脑 AI 升学与专业罗盘 · 联动全球50城与中国36城经济中枢', pad, 66);
    ctx.textAlign = 'right';
    ctx.fillText('DAVYLAB EDUCATION INTELLIGENCE', W - pad, 66);
    ctx.textAlign = 'left';

    let y = 108;
    const d = state.diagnosis || runLocalDiagnosis();

    if (cfg.topic === 'personal_diag' && d) {
      const who = cfg.anonymize ? '学子匿名档案' : (state.profile.nickname || '考生档案');
      ctx.fillStyle = ink; ctx.font = 'bold 42px "Noto Serif SC", Georgia, serif';
      ctx.fillText(`个人升学 AI 诊断书 · ${who}`, pad, y);
      ctx.fillStyle = sub; ctx.font = '600 18px sans-serif';
      ctx.fillText(`${d.scoreBandLabel}  |  优势学科：${state.profile.subjects.join('/')}  |  家庭策略：${d.familyProfile.formula}`, pad, y + 34);
      y += 58;

      // Verdict box
      ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, 92);
      ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, 92);
      ctx.fillStyle = gold; ctx.fillRect(pad, y, 5, 92);
      ctx.fillStyle = ink; ctx.font = '600 17px sans-serif';
      wrapCanvas(ctx, d.headlineVerdict, pad + 20, y + 32, innerW - 36, 26, 3);
      y += 110;

      // 2-col: Recommended Majors vs Avoid + Cities
      const colW = (innerW - 18) / 2;
      const midH = cfg.format === 'slide_169' ? 280 : 410;
      ctx.fillStyle = card; ctx.fillRect(pad, y, colW, midH); ctx.strokeStyle = border; ctx.strokeRect(pad, y, colW, midH);
      ctx.fillStyle = '#166534'; ctx.font = 'bold 19px "Noto Serif SC", serif';
      ctx.fillText('✅ AI 时代首选高壁垒专业 Top 5', pad + 18, y + 32);
      let my = y + 62;
      d.recommendedMajors.slice(0, 5).forEach((m, i) => {
        if (my < y + midH - 28) {
          ctx.fillStyle = ink; ctx.font = 'bold 16px sans-serif';
          ctx.fillText(`${i + 1}. ${m.zh}`, pad + 18, my);
          ctx.textAlign = 'right'; ctx.fillStyle = '#166534';
          ctx.fillText(`匹配 ${m.matchScore}`, pad + colW - 18, my);
          ctx.textAlign = 'left'; ctx.fillStyle = sub; ctx.font = '500 13.5px sans-serif';
          ctx.fillText(`AI替代风险 ${m.aiReplaceRisk}% · 5年月薪 ${m.y5SalaryK}k · ${m.degreeNeed}`, pad + 18, my + 22);
          my += cfg.format === 'slide_169' ? 42 : 64;
        }
      });

      const rx = pad + colW + 18;
      ctx.fillStyle = card; ctx.fillRect(rx, y, colW, midH); ctx.strokeStyle = border; ctx.strokeRect(rx, y, colW, midH);
      ctx.fillStyle = '#B42318'; ctx.font = 'bold 19px "Noto Serif SC", serif';
      ctx.fillText('⛔ 重点避坑预警 & 联动就业城市', rx + 18, y + 32);
      let ay = y + 62;
      d.avoidMajors.slice(0, 3).forEach((m) => {
        ctx.fillStyle = ink; ctx.font = 'bold 15.5px sans-serif';
        ctx.fillText(`✕ ${m.zh}（AI 替代风险 ${m.aiReplaceRisk}%）`, rx + 18, ay);
        ctx.fillStyle = sub; ctx.font = '500 13px sans-serif';
        ay = wrapCanvas(ctx, m.verdict, rx + 18, ay + 20, colW - 36, 20, 2) + 12;
      });
      ctx.fillStyle = gold; ctx.font = 'bold 16px sans-serif';
      ctx.fillText('FinHub 联动推荐城市', rx + 18, Math.min(y + midH - 68, ay + 10));
      ctx.fillStyle = ink; ctx.font = '500 14px sans-serif';
      const cnStr = '国内：' + d.recommendedCnCities.map((c) => `${c.zh}(${c.totalScore}/${c.grade})`).join(' · ');
      const glStr = '国际：' + d.recommendedGlobalCities.map((g) => `${g.zh}($${Math.round(g.medianWageUsd / 1000)}k)`).join(' · ');
      wrapCanvas(ctx, cnStr, rx + 18, Math.min(y + midH - 42, ay + 34), colW - 36, 20, 1);
      wrapCanvas(ctx, glStr, rx + 18, Math.min(y + midH - 18, ay + 58), colW - 36, 20, 1);
      y += midH + 20;

      // Bottom: Reach/Match/Safety + Global ROI
      const botH = H - y - 78;
      ctx.fillStyle = card; ctx.fillRect(pad, y, innerW, botH); ctx.strokeStyle = border; ctx.strokeRect(pad, y, innerW, botH);
      ctx.fillStyle = ink; ctx.font = 'bold 19px "Noto Serif SC", serif';
      ctx.fillText('🎓 国内高校「冲 / 稳 / 保」梯队 & 符合预算的全球高 ROI 留学匹配', pad + 20, y + 34);
      const tCols = [
        ['🚀 冲刺档', d.cnUniTiers.reach.map((u) => `${u.zh} (${u.cityZh} ${u.cityHealthGrade})`)],
        ['🎯 稳妥核心档', d.cnUniTiers.match.map((u) => `${u.zh} (${u.cityZh} ${u.cityHealthGrade})`)],
        ['🛡 保底档', d.cnUniTiers.safety.map((u) => `${u.zh} (${u.cityZh} ${u.cityHealthGrade})`)],
        ['✈️ 全球高ROI', d.globalUniPicks.slice(0, 3).map((u) => `${u.zh} (¥${u.budgetWanPerYr}万/ROI ${u.roiScore})`)]
      ];
      const tw = (innerW - 40) / 4;
      tCols.forEach(([hd, arr], idx) => {
        const tx = pad + 20 + idx * tw;
        ctx.fillStyle = gold; ctx.font = 'bold 15px sans-serif';
        ctx.fillText(hd, tx, y + 66);
        ctx.fillStyle = ink; ctx.font = '500 14px sans-serif';
        arr.forEach((ln, li) => wrapCanvas(ctx, `• ${ln}`, tx, y + 92 + li * 42, tw - 14, 19, 2));
      });
      if (botH > 260) {
        ctx.fillStyle = sub; ctx.font = 'bold 15px sans-serif';
        ctx.fillText('AI 时代 4 年关键行动路线：', pad + 20, y + 236);
        ctx.font = '500 14.5px sans-serif';
        let ry = y + 264;
        d.fourYearRoadmap.forEach((stItem) => {
          if (ry < y + botH - 22) ry = wrapCanvas(ctx, `▸ ${stItem}`, pad + 20, ry, innerW - 40, 23, 2) + 10;
        });
      }
    } else if (cfg.topic === 'major_red_black') {
      ctx.fillStyle = ink; ctx.font = 'bold 42px "Noto Serif SC", Georgia, serif';
      ctx.fillText('AI 时代值得上 & 红牌避坑专业红黑榜', pad, y);
      ctx.fillStyle = sub; ctx.font = '600 18px sans-serif';
      ctx.fillText('基于 2026–2035 AI 替代风险指数、行业资本开支与 5 年成长薪酬综合排位', pad, y + 34);
      y += 62;
      const colW = (innerW - 18) / 2;
      const boxH = H - y - 82;
      const redList = state.eduData.majors.filter((m) => m.quadrant === 'ai_dividend' || m.quadrant === 'moat_steady').slice(0, cfg.format === 'slide_169' ? 8 : 12);
      const blkList = state.eduData.majors.filter((m) => m.quadrant === 'high_risk' || m.quadrant === 'red_ocean').sort((a, b) => b.aiReplaceRisk - a.aiReplaceRisk).slice(0, cfg.format === 'slide_169' ? 8 : 12);

      [
        { title: '🟢 红榜：AI 乘数红利与强刚需护城河', color: '#166534', list: redList, x: pad },
        { title: '🔴 黑榜：高 AI 替代坑位与红海内卷预警', color: '#B42318', list: blkList, x: pad + colW + 18 }
      ].forEach((col) => {
        ctx.fillStyle = card; ctx.fillRect(col.x, y, colW, boxH); ctx.strokeStyle = border; ctx.strokeRect(col.x, y, colW, boxH);
        ctx.fillStyle = col.color; ctx.font = 'bold 19px "Noto Serif SC", serif';
        ctx.fillText(col.title, col.x + 18, y + 34);
        const stepH = Math.min(82, (boxH - 60) / col.list.length);
        col.list.forEach((m, i) => {
          const ry = y + 60 + i * stepH;
          ctx.fillStyle = ink; ctx.font = 'bold 15.5px sans-serif';
          ctx.fillText(`${i + 1}. ${m.zh}`, col.x + 18, ry);
          ctx.textAlign = 'right'; ctx.fillStyle = col.color; ctx.font = 'bold 14px sans-serif';
          ctx.fillText(`替代风险 ${m.aiReplaceRisk}% · 5年${m.y5SalaryK}k`, col.x + colW - 16, ry);
          ctx.textAlign = 'left'; ctx.fillStyle = sub; ctx.font = '500 13px sans-serif';
          wrapCanvas(ctx, m.verdict, col.x + 18, ry + 20, colW - 34, 18, 2);
        });
      });
    } else if (cfg.topic === 'cn_uni_triangle') {
      ctx.fillStyle = ink; ctx.font = 'bold 40px "Noto Serif SC", Georgia, serif';
      ctx.fillText('中国高校 × 专业 × 城市健康度黄金三角榜', pad, y);
      ctx.fillStyle = sub; ctx.font = '600 18px sans-serif';
      ctx.fillText('精选顶 985 / 行业王牌 211 / 高性价比双非强势校 · 挂载 FinHub 城市健康度评分', pad, y + 34);
      y += 62;
      const picks = ['tsinghua', 'sjtu', 'zju', 'hit', 'uestc', 'bupt', 'xidian', 'ncepu', 'hfut', 'suda', 'szu', 'hdu', 'cqupt', 'gdut']
        .map((id) => state.eduData.cnUniversities.find((u) => u.id === id)).filter(Boolean);
      const count = cfg.format === 'slide_169' ? 10 : picks.length;
      const rowH = Math.min(78, (H - y - 82) / count);
      picks.slice(0, count).forEach((u, i) => {
        const h = state.cnHealthMap.get(u.cityId);
        const ry = y + i * rowH;
        ctx.fillStyle = i % 2 === 0 ? card : bg; ctx.fillRect(pad, ry, innerW, rowH - 4);
        ctx.strokeStyle = border; ctx.strokeRect(pad, ry, innerW, rowH - 4);
        ctx.fillStyle = ink; ctx.font = 'bold 17px sans-serif';
        ctx.fillText(`${u.zh}（${u.tier}）`, pad + 16, ry + 26);
        ctx.fillStyle = gold; ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'right';
        ctx.fillText(`${u.cityZh} 健康度 ${h?.totalScore || '—'}/${h?.grade || '—'} · 参考段 ${u.scoreBand}`, pad + innerW - 16, ry + 26);
        ctx.textAlign = 'left'; ctx.fillStyle = sub; ctx.font = '500 13.5px sans-serif';
        wrapCanvas(ctx, u.highlight, pad + 16, ry + 48, innerW - 32, 18, 1);
      });
    } else {
      ctx.fillStyle = ink; ctx.font = 'bold 40px "Noto Serif SC", Georgia, serif';
      ctx.fillText('全球 30 所留学名校高 ROI 榜单（按性价比排序）', pad, y);
      ctx.fillStyle = sub; ctx.font = '600 18px sans-serif';
      ctx.fillText('直连全球 50 城当地中位年薪与工签友好度 · 穿透中介滤镜', pad, y + 34);
      y += 62;
      const topG = [...state.eduData.globalUniversities].sort((a, b) => b.roiScore - a.roiScore);
      const count = cfg.format === 'slide_169' ? 10 : 14;
      const rowH = Math.min(78, (H - y - 82) / count);
      topG.slice(0, count).forEach((u, i) => {
        const gc = state.glCityMap.get(u.globalCityId);
        const ry = y + i * rowH;
        ctx.fillStyle = i % 2 === 0 ? card : bg; ctx.fillRect(pad, ry, innerW, rowH - 4);
        ctx.strokeStyle = border; ctx.strokeRect(pad, ry, innerW, rowH - 4);
        ctx.fillStyle = ink; ctx.font = 'bold 17px sans-serif';
        ctx.fillText(`#${i + 1} ${u.zh}（${u.countryZh}·${u.globalCityZh}）`, pad + 16, ry + 26);
        ctx.textAlign = 'right'; ctx.fillStyle = u.budgetWanPerYr <= 22 ? '#166534' : gold; ctx.font = 'bold 15px sans-serif';
        ctx.fillText(`年花费 ¥${u.budgetWanPerYr}万 · 工签 ${u.visaScore} · ROI ${u.roiScore} · 当地中位薪 $${gc ? Math.round(gc.micro.medianWageUsd / 1000) : '—'}k`, pad + innerW - 16, ry + 26);
        ctx.textAlign = 'left'; ctx.fillStyle = sub; ctx.font = '500 13.5px sans-serif';
        wrapCanvas(ctx, u.highlight, pad + 16, ry + 48, innerW - 32, 18, 1);
      });
    }

    ctx.strokeStyle = border; ctx.beginPath(); ctx.moveTo(pad, H - 52); ctx.lineTo(W - pad, H - 52); ctx.stroke();
    ctx.fillStyle = sub; ctx.font = '500 13px sans-serif';
    ctx.fillText('学峰智脑 · 基于 FinHub 宏观经济与城市健康度中枢量化生成 · 不替代官方招生章程', pad, H - 26);
    ctx.textAlign = 'right'; ctx.fillText('finhub.chenzhe223.workers.dev', W - pad, H - 26); ctx.textAlign = 'left';
  }

  // Poster Hub Block #17
  function drawHubBlock(ctx, st, numStr, padX, innerW, y, lineCol, subtleBg, draw, renderChapterHeader) {
    const bh = 250;
    if (!draw) return bh;
    ctx.fillStyle = st.card; ctx.fillRect(padX, y, innerW, bh);
    ctx.strokeStyle = lineCol; ctx.lineWidth = 1; ctx.strokeRect(padX, y, innerW, bh);

    const hh = typeof renderChapterHeader === 'function'
      ? renderChapterHeader(ctx, st, numStr, '学峰智脑 · AI 时代专业红黑榜与高 ROI 选校', '48 专业 AI 替代评估 × 82 中外高校 × 城市健康度联动', padX + 16, innerW - 32, y + 14, lineCol)
      : 28;
    const cy = y + 14 + hh + 8;

    if (!state.loaded || !state.eduData) {
      ctx.fillStyle = st.sub; ctx.font = '500 12.5px sans-serif';
      ctx.fillText('正在加载「学峰智脑」专业与高校数据库...', padX + 18, cy + 28);
      ensureLoaded().then(() => { if (typeof window.renderPosterHubCanvas === 'function') window.renderPosterHubCanvas(); });
      return bh;
    }

    const colW = (innerW - 44) / 2;
    const topPos = state.eduData.majors.filter((m) => m.quadrant === 'ai_dividend').slice(0, 5);
    const topRisk = state.eduData.majors.filter((m) => m.quadrant === 'high_risk').sort((a, b) => b.aiReplaceRisk - a.aiReplaceRisk).slice(0, 5);

    ctx.fillStyle = '#166534'; ctx.font = 'bold 13px sans-serif';
    ctx.fillText('AI 乘数红利首选 Top 5（低替代·高成长）', padX + 16, cy + 14);
    ctx.fillStyle = '#B42318';
    ctx.fillText('高 AI 替代避坑警戒 Top 5（慎选纯单一赛道）', padX + 28 + colW, cy + 14);

    topPos.forEach((m, i) => {
      const ry = cy + 36 + i * 29;
      ctx.fillStyle = st.ink; ctx.font = '600 12px sans-serif';
      ctx.fillText(`${i + 1}. ${m.zh}`, padX + 16, ry);
      ctx.textAlign = 'right'; ctx.fillStyle = '#166534'; ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`风险 ${m.aiReplaceRisk}% · 5年${m.y5SalaryK}k`, padX + 16 + colW - 6, ry);
      ctx.textAlign = 'left';
    });

    topRisk.forEach((m, i) => {
      const ry = cy + 36 + i * 29;
      const rx = padX + 28 + colW;
      ctx.fillStyle = st.ink; ctx.font = '600 12px sans-serif';
      ctx.fillText(`${i + 1}. ${m.zh}`, rx, ry);
      ctx.textAlign = 'right'; ctx.fillStyle = '#B42318'; ctx.font = 'bold 12px sans-serif';
      ctx.fillText(`AI 替代风险 ${m.aiReplaceRisk}%`, padX + innerW - 18, ry);
      ctx.textAlign = 'left';
    });
    return bh;
  }

  // ==================== PERSONAL REPORT EXPORT (PDF / MARKDOWN) ====================
  function exportPersonalReport(format) {
    const d = state.diagnosis || runLocalDiagnosis();
    if (!d) return;
    const p = state.profile;
    const md = [
      `# 学峰智脑 · 个人升学与专业规划诊断报告`,
      `> 档案：${p.nickname || '学子'} ｜ 分段：${d.scoreBandLabel} ｜ 学科：${p.subjects.join('、')} ｜ 家庭公式：${d.familyProfile.formula}\n`,
      `## 一、核心战略总评`,
      `${d.headlineVerdict}\n`,
      d.targetCheck ? `### 意向目标直断\n${d.targetCheck.notes.map((n) => `- ${n}`).join('\n')}\n` : '',
      `## 二、AI 时代首选推荐专业 Top 6`,
      `| 专业 | 匹配分 | AI替代风险 | 起薪→5年月薪 | 核心定性与 AI 时代读法 |`,
      `|---|---:|---:|---:|---|`,
      ...d.recommendedMajors.map((m) => `| ${m.zh} | **${m.matchScore}** | ${m.aiReplaceRisk}% | ${m.startSalaryK}k→${m.y5SalaryK}k | ${m.verdict}；${m.aiEraPath} |`),
      '',
      `## 三、重点避坑专业预警`,
      ...d.avoidMajors.map((m) => `- **${m.zh}**（AI 替代风险 ${m.aiReplaceRisk}%）：${m.verdict} — ${m.pitfalls}`),
      '',
      `## 四、中国高校「冲 / 稳 / 保」梯队（含 FinHub 城市健康度）`,
      `- **冲刺档**：${d.cnUniTiers.reach.map((u) => `${u.zh}（${u.cityZh} 健康度 ${u.cityHealthScore}/${u.cityHealthGrade}，${u.scoreBand}）`).join('；')}`,
      `- **稳妥档**：${d.cnUniTiers.match.map((u) => `${u.zh}（${u.cityZh} 健康度 ${u.cityHealthScore}/${u.cityHealthGrade}，${u.scoreBand}）`).join('；')}`,
      `- **保底档**：${d.cnUniTiers.safety.map((u) => `${u.zh}（${u.cityZh} 健康度 ${u.cityHealthScore}/${u.cityHealthGrade}，${u.scoreBand}）`).join('；')}`,
      '',
      `## 五、符合预算的全球高 ROI 留学匹配`,
      ...d.globalUniPicks.map((u) => `- **${u.zh}**（${u.countryZh}·${u.globalCityZh}）：年花费约 ¥${u.budgetWanPerYr} 万 · ROI ${u.roiScore} · 工签 ${u.visaScore} — ${u.highlight}`),
      '',
      `## 六、AI 时代 4 年落地行动路线图`,
      ...d.fourYearRoadmap.map((s) => `- ${s}`),
      '',
      `## 七、深度 AI 追问提示词`,
      '```text',
      d.aiDeepPrompt,
      '```'
    ].join('\n');

    if (format === 'md') {
      const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = 'XueFeng-AI-Diagnosis-Report.md';
      document.body.appendChild(a); a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(url); }, 300);
    } else {
      const html = `<!DOCTYPE html><html lang="zh-CN"><head><meta charset="utf-8"/><title>学峰智脑 · 个人升学诊断报告</title>
<style>
  @page { size: A4; margin: 16mm 15mm; }
  body { font-family: "Noto Serif SC", "PingFang SC", Georgia, serif; color: #1A1918; background: #FAF8F4; margin: 0; padding: 26px; line-height: 1.72; font-size: 13.5px; }
  .sheet { max-width: 800px; margin: 0 auto; background: #FFF; padding: 34px 40px; border: 1px solid #DDD7CC; }
  .bar { max-width: 800px; margin: 0 auto 12px; display: flex; justify-content: space-between; align-items: center; font-family: sans-serif; }
  .bar button { background: #1A1918; color: #FAF8F4; border: none; padding: 8px 16px; border-radius: 4px; font-weight: 700; cursor: pointer; }
  h1 { border-top: 3px solid #1A1918; border-bottom: 1px solid #C8B898; padding: 14px 0; font-size: 22px; margin-top: 0; }
  h2 { font-size: 16px; border-bottom: 1px solid #1A1918; padding-bottom: 4px; margin-top: 22px; }
  table { width: 100%; border-collapse: collapse; font-family: sans-serif; font-size: 11.5px; margin: 10px 0; }
  th, td { border-bottom: 1px solid #E5DFD4; padding: 6px 8px; text-align: left; }
  th { background: #F4F0E8; }
  pre { background: #F8F5EE; padding: 12px; white-space: pre-wrap; font-size: 11.5px; border-left: 3px solid #A17A38; }
  @media print { body { background: #FFF; padding: 0; } .bar { display: none; } .sheet { border: none; padding: 0; } }
</style></head><body>
  <div class="bar"><span style="font-size:12px;color:#5F5A52;">学峰智脑 · 出版级个人诊断报告预览</span><button onclick="window.print()">🖨 打印 / 另存为 PDF</button></div>
  <div class="sheet">
    <h1>学峰智脑 · 个人升学与专业规划诊断报告</h1>
    <p style="font-size:12px;color:#6B655D;">${esc(p.nickname || '学子')} ｜ ${esc(d.scoreBandLabel)} ｜ 学科：${esc(p.subjects.join('、'))} ｜ 家庭策略：${esc(d.familyProfile.formula)}</p>
    <h2>一、核心战略总评</h2>
    <p><strong>${esc(d.headlineVerdict)}</strong></p>
    ${d.targetCheck ? `<ul>${d.targetCheck.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}
    <h2>二、AI 时代首选推荐专业 Top 6</h2>
    <table><thead><tr><th>专业</th><th>匹配</th><th>AI风险</th><th>起薪→5年</th><th>定性与 AI 时代读法</th></tr></thead><tbody>
      ${d.recommendedMajors.map((m) => `<tr><td><strong>${esc(m.zh)}</strong></td><td>${m.matchScore}</td><td>${m.aiReplaceRisk}%</td><td>${m.startSalaryK}k→${m.y5SalaryK}k</td><td>${esc(m.verdict)}；${esc(m.aiEraPath)}</td></tr>`).join('')}
    </tbody></table>
    <h2>三、重点避坑预警</h2>
    <ul>${d.avoidMajors.map((m) => `<li><strong>${esc(m.zh)}</strong>（AI 替代风险 ${m.aiReplaceRisk}%）：${esc(m.verdict)} — ${esc(m.pitfalls)}</li>`).join('')}</ul>
    <h2>四、中国高校「冲 / 稳 / 保」与全球高 ROI 匹配</h2>
    <ul>
      <li><strong>冲刺档：</strong>${esc(d.cnUniTiers.reach.map((u) => `${u.zh}(${u.cityZh} ${u.cityHealthScore}/${u.cityHealthGrade})`).join('；'))}</li>
      <li><strong>稳妥档：</strong>${esc(d.cnUniTiers.match.map((u) => `${u.zh}(${u.cityZh} ${u.cityHealthScore}/${u.cityHealthGrade})`).join('；'))}</li>
      <li><strong>保底档：</strong>${esc(d.cnUniTiers.safety.map((u) => `${u.zh}(${u.cityZh} ${u.cityHealthScore}/${u.cityHealthGrade})`).join('；'))}</li>
      <li><strong>全球高 ROI：</strong>${esc(d.globalUniPicks.map((u) => `${u.zh}(${u.countryZh} ¥${u.budgetWanPerYr}万/ROI ${u.roiScore})`).join('；'))}</li>
    </ul>
    <h2>五、AI 时代 4 年行动路线图</h2>
    <ul>${d.fourYearRoadmap.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
    <h2>六、深度 AI 二次追问提示词</h2>
    <pre>${esc(d.aiDeepPrompt)}</pre>
  </div>
</body></html>`;
      const win = window.open('', '_blank');
      if (win) { win.document.open(); win.document.write(html); win.document.close(); }
    }
  }

  // ==================== PUBLIC CONTROLLER ====================
  window.FinHubEduCompass = {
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
      if (key === 'quadFilter' && val === 'all') state.majorQuery = '';
      render();
    },
    focusMajor(shortName, quadKey) {
      state.quadFilter = quadKey;
      state.majorQuery = state.majorQuery === shortName ? '' : shortName;
      render();
    },
    updateProfile(key, val, deferRender) {
      state.profile[key] = val;
      saveProfile();
      runLocalDiagnosis();
      if (!deferRender) render();
    },
    toggleProfileArray(key, item) {
      const arr = state.profile[key] || [];
      const exists = arr.includes(item);
      if (exists && arr.length > 1) state.profile[key] = arr.filter((x) => x !== item);
      else if (!exists) state.profile[key] = [...arr, item];
      saveProfile();
      runLocalDiagnosis();
      render();
    },
    recalculate() {
      saveProfile();
      runLocalDiagnosis();
      render();
      if (window.__finhubBridge?.showToast) window.__finhubBridge.showToast('学峰智脑已完成最新画像推演');
    },
    copyAiPrompt() {
      const box = document.getElementById('fhec-ai-prompt-box');
      const txt = box ? box.value : (state.diagnosis?.aiDeepPrompt || '');
      if (navigator.clipboard && txt) {
        navigator.clipboard.writeText(txt).then(() => {
          if (window.__finhubBridge?.showToast) window.__finhubBridge.showToast('已复制深度追问提示词，可直接粘贴至 AI 对话');
        });
      }
    },
    openPoster,
    renderPosterControls,
    updatePosterField,
    drawPosterCanvas,
    drawHubBlock,
    getPosterFilenameSlug,
    exportPersonalReport
  };
})();
