/* =========================================================================
   FinHub · 全球旅行档案与指南 (Global Travel Atlas) 核心交互模块
   - 4 大清晰主域导航：精选目的地与城市档案 / 出入境工具 / 榜单与世界之最 / 酒店商业
   - 2026 最佳20城 + 2027 推荐20城 + 12 门户城 + 48 全球精选城 = 100 城结构化深度档案
   - 国家/城市实时模糊检索（支持中文 IME 组合态无跳字）+ 列表默认折叠与按需展开
   - 7 大维度城市档案 + 自由行三档预算攻略（紧凑 / 宽松 / 不设限）
   - 完整保留并平滑衔接原有 32国签证 / 中国双向游 / 欧洲三圈 / 十大酒店 / 3D纸雕剧场
   ========================================================================= */
(function () {
  "use strict";

  function getLocalTodayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function getSeasonSummary(isoDate) {
    const m = String(isoDate || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const mo = m ? Number(m[2]) : (new Date().getMonth() + 1);
    const day = m ? Number(m[3]) : new Date().getDate();
    const season = mo >= 3 && mo <= 5 ? "春季" : (mo >= 6 && mo <= 8 ? "夏季" : (mo >= 9 && mo <= 11 ? "秋季" : "冬季"));
    const phase = day <= 10 ? "上旬" : (day <= 20 ? "中旬" : "下旬");
    return { month: mo, day, season, label: `${mo}月${phase} · ${season}` };
  }

  // Client-side immediate seasonal warning rules (mirrored with travel-ai-api.js)
  function getClientSeasonalWarnings(d, isoDate) {
    if (!d) return [];
    const s = getSeasonSummary(isoDate);
    const warns = [];
    if (d.id === "cn-tengchong-dali" && !((s.month === 11 && s.day >= 8) || (s.month === 12 && s.day <= 6))) {
      warns.push({
        avoid: "固东银杏村赏银杏",
        reason: `当前计划日期（${isoDate} / ${s.label}）已过银杏金黄期（仅约 11月10日–12月5日），银杏叶已落光或未黄`,
        replacement: "当季高价值替代：热海天然地热温泉 + 和顺古镇冬日暖阳 + 北海湿地冬候鸟 + 大理洱海喂红嘴鸥"
      });
    } else if (d.id === "th-chiangmai-krabi" && (s.month === 3 || s.month === 4)) {
      warns.push({
        avoid: "清迈户外长时间徒步",
        reason: "3–4月泰北烧山农耕季空气质量差",
        replacement: "建议重心转向甲米海滩与兰塔岛跳岛"
      });
    } else if (d.id === "is-south-ring" && s.month >= 4 && s.month <= 9) {
      warns.push({
        avoid: "蓝冰洞与极光追寻",
        reason: "4–9月天然蓝冰洞关闭且夏季极昼无黑夜",
        replacement: "改为冰河湖游船、火山高地徒步与午夜阳光观海鹦"
      });
    } else if (d.id === "cn-xinjiang-yili-kashgar" && (s.month <= 5 || s.month >= 10)) {
      warns.push({
        avoid: "独库公路与伊犁草原花海",
        reason: "独库公路仅 6月中旬–9月底通车，冬春大雪封路",
        replacement: "替换为赛里木湖蓝冰/阿勒泰粉雪或南疆喀什暖冬人文"
      });
    } else if (d.id === "es-andalusia" && (s.month === 7 || s.month === 8)) {
      warns.push({
        avoid: "午间露天暴走遗址",
        reason: "7–8月内陆酷热超 40°C",
        replacement: "改为早 8:30 进宫殿 + 傍晚 Tapas 夜游 + 马拉加海滨"
      });
    } else if ((d.id === "no-tromso-lofoten" || d.id === "fi-lapland-helsinki") && s.month >= 5 && s.month <= 8) {
      warns.push({
        avoid: "冬季追极光与冰雪项目",
        reason: "5–8月北极圈极昼无黑夜无积雪",
        replacement: "改为午夜阳光峡湾徒步、岛屿桑拿与皮划艇"
      });
    } else if ((d.id === "om-muscat" || d.id === "ae-dubai") && s.month >= 5 && s.month <= 9) {
      warns.push({
        avoid: "白天沙漠徒步与户外步行",
        reason: "夏季午间气温超 44°C",
        replacement: "切换绿山海拔 2000m 避暑 / 室内未来博物馆与卢浮宫 / 夜间冲沙"
      });
    } else if (d.id === "tz-serengeti" && (s.month === 4 || s.month === 5 || (s.month === 3 && s.day >= 22))) {
      warns.push({
        avoid: "盲目追马拉河渡河或泥泞偏远土路",
        reason: `当前日期（${isoDate}）正值东非长雨季，草原部分泥路易陷车且角马群尚未北上马拉河`,
        replacement: "当季优势：塞伦盖蒂绿意盎然、淡季奢华营地价格直降 40%，主攻中心区 Seronera 与恩戈罗恩戈罗火山口常驻狮群花豹"
      });
    } else if (d.id === "tz-serengeti" && (s.month === 1 || s.month === 2 || (s.month === 3 && s.day < 22))) {
      warns.push({
        avoid: "专程飞北部马拉河蹲守角马渡河",
        reason: `当前日期（${isoDate}）大迁徙主力位于南部 Ndutu 草原产崽，北部马拉河几乎无迁徙群`,
        replacement: "当季高价值主打：南部 Ndutu 草原看每天数千头小角马出生 + 猎豹与狮群高频捕猎现场"
      });
    } else if (d.id === "mx-cancun-tulum" && (s.month >= 6 && s.month <= 10)) {
      warns.push({
        avoid: "仅押注东岸开放海滩躺平",
        reason: `当前日期（${isoDate}）处于加勒比海夏季马尾藻多发期（5–9月）或 8–10月大西洋飓风季`,
        replacement: "当季高价值替代：女人岛西岸（北滩背风少藻）+ 尤卡坦地下水翡翠溶洞（Cenote 恒温不受藻类影响）+ 奇琴伊察文化深度游"
      });
    } else if ((d.id === "tz-dar-es-salaam" || d.id === "tz-zanzibar") && (s.month === 4 || s.month === 5)) {
      warns.push({
        avoid: "全天无备选的露天跳岛暴晒计划",
        reason: "4–5月为坦桑尼亚长雨季高峰，短时倾盆热带阵雨较多且部分海滩营地歇业修整",
        replacement: "聚焦石头城世界遗产文化漫步、香料庄园、Masaki 美食与雨隙短暂出海，享超高淡季酒店折扣"
      });
    } else if (d.id === "bo-uyuni" && s.month >= 5 && s.month <= 11) {
      warns.push({
        avoid: "期待整片盐沼水天一色“天空之镜”",
        reason: `当前日期（${isoDate}）为旱季，盐原基本干涸无薄积水（天空之镜最佳期为 1–3 月雨季）`,
        replacement: "旱季限定王炸玩法：登仙人掌鱼岛（雨季封岛去不了）+ 纯白六边形盐壳创意借位摄影 + 3天南下红湖绿湖绝美银河"
      });
    } else if (d.id === "fr-provence-riviera" && !((s.month === 6 && s.day >= 18) || (s.month === 7 && s.day <= 20))) {
      warns.push({
        avoid: "专程驱车瓦朗索勒看盛开紫色薰衣草花海",
        reason: `当前日期（${isoDate}）不在薰衣草花期（仅约 6月20日–7月18日，7月底收割完毕）`,
        replacement: "当季高价值替代：蔚蓝海岸尼斯天使湾 + 埃兹悬崖植物园 + 摩纳哥 + 芒通柠檬小镇 + 圣十字湖翡翠峡谷"
      });
    } else if (d.id === "jp-hokkaido" && (s.month <= 5 || s.month >= 9)) {
      if (s.month >= 12 || s.month <= 3) {
        warns.push({
          avoid: "前往富良野富田农场看薰衣草花海",
          reason: "冬季花田被厚雪完全覆盖（花季仅 7 月中旬）",
          replacement: "冬季核心王炸：二世谷/留寿都顶级香槟粉雪 + 登别/洞爷湖露天雪见温泉 + 小樽雪灯运河 + 旭山企鹅巡游"
        });
      }
    }
    return warns;
  }

  function parseClientPhaseBound(phaseWord, isStart) {
    if (!phaseWord) return isStart ? 1 : 31;
    if (phaseWord.includes("上") || phaseWord.includes("初")) return isStart ? 1 : 12;
    if (phaseWord.includes("中")) return isStart ? 10 : 22;
    if (phaseWord.includes("下") || phaseWord.includes("底")) return isStart ? 18 : 31;
    return isStart ? 1 : 31;
  }

  function isClientDateInBestMonths(bestMonthsStr, month, day = 15) {
    const raw = String(bestMonthsStr || "").trim();
    if (!raw || raw.includes("全年")) return true;
    const clean = raw.replace(/（[^）]*）|\([^)]*\)/g, " ");
    let matchedAny = false;
    if (clean.includes("冬季")) { matchedAny = true; if (month === 12 || month === 1 || month === 2) return true; }
    if (clean.includes("春季")) { matchedAny = true; if (month >= 3 && month <= 5) return true; }
    if (clean.includes("夏季")) { matchedAny = true; if (month >= 6 && month <= 8) return true; }
    if (clean.includes("秋季")) { matchedAny = true; if (month >= 9 && month <= 11) return true; }
    const rangeRe = /(\d{1,2})\s*(?:月)?\s*(上旬|中旬|下旬|月初|月中|月底|初|中|底)?\s*[–\-~至到]\s*(\d{1,2})\s*(?:月)?\s*(上旬|中旬|下旬|月初|月中|月底|初|中|底)?/g;
    let scrubbed = clean;
    for (const m of clean.matchAll(rangeRe)) {
      const a = Number(m[1]), b = Number(m[3]);
      if (a < 1 || a > 12 || b < 1 || b > 12) continue;
      matchedAny = true;
      scrubbed = scrubbed.replace(m[0], " ");
      const inSpan = a <= b ? (month >= a && month <= b) : (month >= a || month <= b);
      if (!inSpan) continue;
      const minD = month === a ? parseClientPhaseBound(m[2] || "", true) : 1;
      const maxD = month === b ? parseClientPhaseBound(m[4] || "", false) : 31;
      if (day >= minD && day <= maxD) return true;
    }
    for (const m of scrubbed.matchAll(/(\d{1,2})\s*月/g)) {
      const sm = Number(m[1]);
      if (sm < 1 || sm > 12) continue;
      matchedAny = true;
      if (sm === month) return true;
    }
    return matchedAny ? false : true;
  }

  function stripClientNightTokens(text) {
    return String(text || "")
      .replace(/(?:连住|住)?\s*\d+\s*(?:[–\-~]\s*\d+)?\s*晚\s*/g, "")
      .replace(/^\s*[:：,，、\+\s]+/, "")
      .replace(/[\+\s,，、]+$/, "")
      .trim();
  }

  function adaptClientStayForNights(rawStay, nights, city) {
    const n = Math.max(0, Math.round(Number(nights) || 0));
    const cleanRaw = String(rawStay || "").trim();
    if (n === 0) {
      const baseArea = stripClientNightTokens(cleanRaw.split("+")[0] || "").replace(/（[^）]*）/g, "").trim();
      return `0晚（当日往返日游，无需过夜住宿；如需前夜中转落脚可参考${baseArea || (city + "核心区酒店")}）`;
    }
    if (!cleanRaw) return `连住 ${n}晚 ${city}核心区酒店`;
    const innerPairRe = /(\d+)\s*晚([^+，,）)]+)\+\s*(\d+)\s*晚([^，,）)]+)/;
    const innerMatch = cleanRaw.match(innerPairRe);
    if (innerMatch && !cleanRaw.includes(" + ")) {
      const aName = innerMatch[2].trim(), bName = innerMatch[4].trim();
      if (n === 1) return cleanRaw.replace(innerPairRe, `1晚${bName}（2天1晚不折腾换房）`);
      const aN = Math.max(1, Math.floor(n / 2));
      return cleanRaw.replace(innerPairRe, `${aN}晚${aName}+${n - aN}晚${bName}`);
    }
    const hasAnyNight = /\d+\s*(?:[–\-~]\s*\d+)?\s*晚/.test(cleanRaw);
    const parts = cleanRaw.split(/\s*\+\s*/).filter(Boolean);
    if (hasAnyNight && parts.length >= 2) {
      const parsedParts = parts.map((seg) => {
        const m = seg.match(/(\d+)(?:\s*[–\-~]\s*(\d+))?\s*晚/);
        return { nights: m ? Number(m[1]) : 0, label: stripClientNightTokens(seg) };
      });
      if (n <= 2) {
        const primary = parsedParts[0].label || stripClientNightTokens(cleanRaw);
        const skipped = parsedParts.slice(1).map((p) => p.label.replace(/（[^）]*）/g, "").slice(0, 12)).filter(Boolean).join("/");
        return `连住 ${n}晚 ${primary}（${n + 1}天${n}晚建议单城深玩，免去频繁退房换酒店${skipped ? `，不折腾转宿${skipped}` : ""}）`;
      }
      const targetSegs = parsedParts.slice(0, Math.min(parsedParts.length, n));
      const weights = targetSegs.map((p) => Math.max(1, p.nights || 1));
      const wSum = weights.reduce((a, b) => a + b, 0);
      const alloc = targetSegs.map((_, i) => Math.max(1, Math.round((weights[i] / wSum) * n)));
      let diff = n - alloc.reduce((a, b) => a + b, 0);
      let idx = 0;
      while (diff !== 0) {
        if (diff > 0) { alloc[idx % alloc.length] += 1; diff -= 1; }
        else { const c = alloc.findIndex((v) => v > 1); if (c === -1) break; alloc[c] -= 1; diff += 1; }
        idx++;
      }
      return targetSegs.map((p, i) => `${alloc[i]}晚${p.label}`).join(" + ");
    }
    if (hasAnyNight) return cleanRaw.replace(/(?:住\s*)?\d+(?:\s*[–\-~]\s*\d+)?\s*晚/g, `${n}晚`);
    return `共 ${n}晚 · ${cleanRaw}`;
  }

  function scaleClientBudgetForDays(tierObj, days, d) {
    const nDays = Math.max(1, Math.min(14, Math.round(Number(days) || 5)));
    const nights = Math.max(0, nDays - 1);
    const dayTag = nights === 0 ? "1天日游" : `${nDays}天${nights}晚`;
    const rawBudget = String(tierObj?.budget || d?.budgetMid || "").trim();
    const rawDaily = String(tierObj?.daily || "").trim();
    const refDayM = rawBudget.match(/\/\s*(\d+)\s*天/);
    if (refDayM && Number(refDayM[1]) === nDays) {
      return { total: rawBudget.replace(/\/\s*\d+\s*天/, `/ ${dayTag}`), daily: rawDaily || "按档位动态配置" };
    }
    const rnd = (v) => (v < 500 ? Math.round(v / 50) * 50 : Math.round(v / 100) * 100);
    const fmt = (v) => "¥" + Math.round(v).toLocaleString("en-US");
    const dr = rawDaily.match(/¥\s*([\d,]+)\s*[–\-~]\s*([\d,]+)/);
    if (dr) {
      const factor = nDays === 1 ? 0.72 : nDays;
      const lo = rnd(Number(dr[1].replace(/,/g, "")) * factor);
      const hi = rnd(Number(dr[2].replace(/,/g, "")) * factor);
      const landed = rawDaily.includes("落地");
      return { total: `${landed ? "落地约 " : ""}${fmt(lo)}–${fmt(hi).replace(/^¥/, "")} / ${dayTag}${landed ? "（不含往返大交通）" : ""}`, daily: rawDaily };
    }
    const dp = rawDaily.match(/¥\s*([\d,]+)\s*\+/);
    if (dp) {
      const factor = nDays === 1 ? 0.75 : nDays;
      const base = rnd(Number(dp[1].replace(/,/g, "")) * factor);
      const landed = rawDaily.includes("落地");
      return { total: `${landed ? "落地 " : ""}${fmt(base)}+ / ${dayTag}${landed ? "（不含往返大交通）" : ""}`, daily: rawDaily };
    }
    return { total: `${rawBudget.replace(/\/\s*\d+\s*天/, "").trim()} / ${dayTag}`, daily: rawDaily || "按档位动态配置" };
  }

  function buildLocalSeasonalPreview(cityId, opts = {}) {
    const d = findDestinationById(cityId);
    if (!d) return null;
    const isoDate = opts.planDate || atlasState.planDate || getLocalTodayIso();
    const nDays = Math.max(1, Math.min(14, Math.round(Number(opts.days != null ? opts.days : atlasState.planDays) || 5)));
    const nights = Math.max(0, nDays - 1);
    const tierKey = ["compact", "comfort", "unlimited"].includes(opts.budgetTier || atlasState.planTier) ? (opts.budgetTier || atlasState.planTier) : "comfort";
    const party = opts.party || atlasState.planParty || "自由行";
    const s = getSeasonSummary(isoDate);
    const warns = getClientSeasonalWarnings(d, isoDate);
    if (!warns.length && d.bestMonths && !isClientDateInBestMonths(d.bestMonths, s.month, s.day)) {
      warns.push({
        avoid: `按常规旺季（${d.bestMonths}）照搬露天行程`,
        reason: `${s.month}月${s.day <= 10 ? "上旬" : (s.day <= 20 ? "中旬" : "下旬")}不属于该目的地传统最佳季（${d.bestMonths}）`,
        replacement: "优先放大室内博物馆、在地美食、温泉/酒庄/设计酒店体验，并预留天气弹性窗口"
      });
    }
    const tierLabels = { compact: "紧凑档（高性价比精算）", comfort: "宽松档（舒适品质游）", unlimited: "不设限档（顶奢私享）" };
    const tierObj = d.guides?.[tierKey] || d.guides?.comfort || {};
    const adaptedStay = adaptClientStayForNights(tierObj.stay, nights, d.city);
    const stayShort = adaptedStay.split("（")[0];
    const scaledBudget = scaleClientBudgetForDays(tierObj, nDays, d);
    const transitStr = String(tierObj.transport || d.profile?.transit?.public || "").replace(/(\d+)\s*[日天](?=深度|包车|游|自驾|私导|行程|环岛|环线|船宿)/g, (_, x) => `${Math.min(Number(x), nDays)}日`);

    const safeMustDo = (d.profile?.highlights?.mustDo || []).filter((item) => !warns.some((w) => {
      const k = w.avoid.replace(/赏|逛|游|盲目追|户外|白天|按常规旺季/g, "").slice(0, 3);
      return k.length >= 2 && item.includes(k);
    }));
    const pool = [];
    const pushU = (t) => { const x = String(t || "").trim(); if (x && !pool.some((p) => p === x || (p.length > 6 && x.includes(p.slice(0, 6))))) pool.push(x); };
    warns.forEach((w) => String(w.replacement || "").replace(/^替换为：|^当季高价值替代：|^当季主打：/g, "").split(/[+＋、]/).forEach((seg) => { if (seg.trim().length >= 4 && !seg.includes("优先放大室内博物馆")) pushU(seg); }));
    safeMustDo.forEach(pushU);
    const foods = d.profile?.highlights?.food || ["当地招牌美食"];
    const souv = (d.profile?.highlights?.souvenirs || ["当地特色手信"]).slice(0, 2).join("、");
    let cur = 0;
    const take = (fb) => (cur < pool.length ? pool[cur++] : fb);
    const dailyPlan = [];
    if (nDays === 1) {
      dailyPlan.push({
        day: "D1",
        title: `${d.city}当季高密度一日精华`,
        morning: `上午抵达${d.city}（当日往返 0 晚），直奔核心必游「${take(d.city + "核心地标")}」。`,
        afternoon: `午后顺路串联「${take(d.city + "特色街区与日落机位")}」，选购特色伴手礼（${souv}）。`,
        evening: `傍晚品尝地道「${foods[0]}」后从容返程。`,
        paceTip: warns[0] ? `已避开过季项「${warns[0].avoid}」，聚焦单日高价值精华。` : (tierObj.tip || "单日聚焦 2–3 个顺路核心点。")
      });
    } else {
      for (let i = 1; i <= nDays; i++) {
        const fp = foods[(i - 1) % foods.length];
        if (i === 1) {
          dailyPlan.push({
            day: "D1",
            title: `抵达${d.city} · 入住与初探精华`,
            morning: `抵达${d.city}办理入住（${stayShort}），轻装休整并熟悉周边交通。`,
            afternoon: `顺路打卡首个核心王牌「${take(d.city + "老城地标")}」。`,
            evening: `品尝地道「${fp}」，感受首晚在地氛围。`,
            paceTip: tierObj.tip || "首日节奏宜松，预留抵港与休整时间。"
          });
        } else if (i === nDays) {
          dailyPlan.push({
            day: `D${i}`,
            title: `慢享收官 · 伴手礼与返程`,
            morning: `退房寄存行李后，轻松游览「${take(d.city + "慢游咖啡街区")}」。`,
            afternoon: `选购特色伴手礼（${souv}），从容前往机场/车站返程。`,
            evening: `返程前简餐回味「${fp}」。`,
            paceTip: "国际航班建议提前 3 小时抵机场预留退税与值机。"
          });
        } else {
          const sAm = take(`${d.city}深度人文巡礼`);
          const sPm = take(`${d.city}当季自然/海滨/街区漫步`);
          dailyPlan.push({
            day: `D${i}`,
            title: `${s.month}月当季精华 · ${sAm.replace(/[（(][^）)]*[）)]/g, "").slice(0, 14)}`,
            morning: `早起错峰游览「${sAm}」，享受低人流黄金光线。`,
            afternoon: `午后顺路串联「${sPm}」，兼顾松弛节奏。`,
            evening: `品尝地道「${fp}」，体验当地晚间餐酒文化。`,
            paceTip: i === 2 && warns[0] ? `已避开过季项「${warns[0].avoid}」，改走当季高价值玩法。` : (tierObj.tip || "热门门票与口碑餐厅建议提前预约。")
          });
        }
      }
    }

    return {
      engine: "client_seasonal_preview",
      model: "FinHub 同源时令实时规划（点击「生成当季真实路线」可调用 DeepSeek 深化）",
      planDate: isoDate,
      seasonLabel: `${s.label}`,
      destination: `${d.country} · ${d.city}`,
      budgetTier: tierKey,
      budgetTierLabel: tierLabels[tierKey] || tierLabels.comfort,
      days: nDays,
      nights,
      dayNightLabel: nights === 0 ? "1天日游（0晚）" : `${nDays}天${nights}晚`,
      party,
      seasonalFit: {
        score: warns.length ? 7.8 : 9.3,
        verdict: warns.length
          ? `${s.label}属于错峰/特定物候窗口，已主动避开过季景观并切换当季王牌玩法`
          : `${s.label}正处${d.city}黄金旅行季（${d.bestMonths}），核心体验均在巅峰状态`,
        weather: d.profile?.environment?.climate || "",
        packing: `按${s.label}气候备分层衣物及${d.profile?.language?.tools || "离线地图与网约车App"}`
      },
      seasonalWarnings: warns,
      dailyPlan,
      budgetBreakdown: {
        total: scaledBudget.total,
        daily: scaledBudget.daily,
        hotel: adaptedStay,
        food: tierObj.dining || "",
        transit: transitStr,
        savingTip: tierObj.tip || ""
      },
      localTips: [
        d.profile?.safety?.tips || "",
        `交通打车：${d.profile?.transit?.rideHailing || ""}`,
        `支付货币：${d.profile?.spending?.payment || ""}`
      ].filter(Boolean),
      bloggerHook: `${s.month}月去${d.city}这份${nights === 0 ? "1日精华" : `${nDays}天${nights}晚`}当季实测路线，直接抄作业不踩坑！`,
      interests: atlasState.planInterests || ""
    };
  }

  const atlasState = {
    destinations: [],
    destMeta: null,
    destLoading: false,
    destLoaded: false,

    domain: "atlas",      // "atlas" | "entry" | "rankings" | "hotels"
    atlasSub: "2026",     // "2026" | "2027" | "all"
    entrySub: "visa",     // "visa" | "china_bi" | "eu_circles"
    rankSub: "top10",     // "top10" | "records" | "lgbtq"

    query: "",
    continent: "all",
    theme: "all",
    budgetBand: "all",    // "all" | "low" | "mid" | "high" | "ultra"
    visaFilter: "all",    // "all" | "free" | "evisa" | "sticker"

    selectedId: null,     // currently opened city dossier id
    destListCollapsed: true, // default collapsed for clean 100-city layout
    guideMode: "compare", // "compare" | "compact" | "comfort" | "unlimited"
    pkIds: ["jp-kanazawa", "jp-setouchi"],
    stageCollapsed: true,

    // Seasonal & DeepSeek AI Planner State
    planDate: getLocalTodayIso(),
    planDays: 5,
    planTier: "comfort",
    planParty: "情侣/双人",
    planInterests: "",
    customDeepSeekKey: (typeof sessionStorage !== "undefined" && sessionStorage.getItem("finhub_ds_key")) || "",
    showKeyBox: false,
    aiPlanning: false,
    aiPlansByKey: {}
  };

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function getGlobalState() {
    if (window.__finhubBridge && typeof window.__finhubBridge.getState === "function") {
      return window.__finhubBridge.getState();
    }
    return window.state || null;
  }

  function toast(msg) {
    if (window.__finhubBridge && typeof window.__finhubBridge.showToast === "function") {
      window.__finhubBridge.showToast(msg);
    } else if (typeof window.showToast === "function") {
      window.showToast(msg);
    }
  }

  async function ensureDataLoaded() {
    const g = getGlobalState();
    const tasks = [];

    if (!atlasState.destLoaded && !atlasState.destLoading) {
      atlasState.destLoading = true;
      tasks.push(
        fetch("/data/travel_destinations.json", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((json) => {
            if (json && Array.isArray(json.destinations)) {
              atlasState.destinations = json.destinations;
              atlasState.destMeta = json.meta || null;
              atlasState.destLoaded = true;
            }
          })
          .catch(() => {})
          .finally(() => {
            atlasState.destLoading = false;
          })
      );
    }

    if (g && g.worldTravel && !g.worldTravel.loaded && !g.worldTravel.loading) {
      g.worldTravel.loading = true;
      tasks.push(
        fetch("/data/world_travel.json", { cache: "no-store" })
          .then((r) => (r.ok ? r.json() : null))
          .then((json) => {
            if (json) {
              g.worldTravel.data = json;
              g.worldTravel.loaded = true;
            }
          })
          .catch(() => {})
          .finally(() => {
            g.worldTravel.loading = false;
          })
      );
    }

    if (tasks.length) {
      await Promise.all(tasks);
      render();
    }
  }

  function getFilteredDestinations() {
    const q = atlasState.query.trim().toLowerCase();
    return atlasState.destinations.filter((d) => {
      // When typing a search query, search across ALL 52 cities so users never miss a city on another year tab!
      if (!q && atlasState.atlasSub !== "all") {
        if (d.listGroup !== atlasState.atlasSub) return false;
      }
      if (atlasState.continent !== "all" && d.continent !== atlasState.continent) return false;
      if (atlasState.theme !== "all" && d.tag !== atlasState.theme) return false;
      if (atlasState.budgetBand !== "all") {
        const b = d.budgetMidNum || 0;
        if (atlasState.budgetBand === "low" && b > 7000) return false;
        if (atlasState.budgetBand === "mid" && (b <= 7000 || b > 16000)) return false;
        if (atlasState.budgetBand === "high" && (b <= 16000 || b > 22000)) return false;
        if (atlasState.budgetBand === "ultra" && b <= 22000) return false;
      }
      if (atlasState.visaFilter !== "all") {
        if (atlasState.visaFilter === "free" && d.visaType !== "visa_free" && d.visaType !== "domestic") return false;
        if (atlasState.visaFilter === "evisa" && d.visaType !== "evisa" && d.visaType !== "voa") return false;
        if (atlasState.visaFilter === "sticker" && d.visaType !== "sticker") return false;
      }
      if (q) {
        const hay = [
          d.city, d.enCity, d.country, d.enCountry, d.code, d.continent, d.region,
          d.tagZh, d.visaBrief, d.headline, ...(d.aliases || []),
          ...(d.profile?.highlights?.mustDo || []),
          ...(d.profile?.highlights?.food || [])
        ].join(" ").toLowerCase();
        // Support multi-keyword space search
        const terms = q.split(/\s+/).filter(Boolean);
        for (const t of terms) {
          if (!hay.includes(t)) return false;
        }
      }
      return true;
    });
  }

  function findDestinationById(id) {
    return atlasState.destinations.find((x) => x.id === id) || null;
  }

  function isSaunaAdminAllowed() {
    return Boolean(window.FinHubBilling && typeof window.FinHubBilling.isAdmin === "function" && window.FinHubBilling.isAdmin());
  }

  let saunaAuthListenerBound = false;
  function ensureSaunaAuthListener() {
    if (saunaAuthListenerBound) return;
    if (window.FinHubBilling && typeof window.FinHubBilling.onChange === "function") {
      saunaAuthListenerBound = true;
      window.FinHubBilling.onChange(() => {
        if (!isSaunaAdminAllowed()) {
          if (window.FinHubTravelSauna && typeof window.FinHubTravelSauna.clearCache === "function") {
            window.FinHubTravelSauna.clearCache();
          }
          if (atlasState.domain === "sauna") atlasState.domain = "atlas";
        }
        render();
      });
    }
  }

  function syncLegacyTabForStage() {
    const g = getGlobalState();
    if (!g || !g.worldTravel) return;
    if (atlasState.domain === "atlas") g.worldTravel.tab = "best2026";
    else if (atlasState.domain === "hotels") g.worldTravel.tab = "hotels";
    else if (atlasState.domain === "entry") g.worldTravel.tab = atlasState.entrySub;
    else if (atlasState.domain === "sauna") g.worldTravel.tab = "lgbtq";
    else g.worldTravel.tab = atlasState.rankSub;
    g.worldTravel.stageCollapsed = atlasState.stageCollapsed;
  }

  function renderDossierHtml(d) {
    const p = d.profile;
    const sc = d.scores || {};
    const scoreItems = [
      ["安全指数", sc.safety],
      ["城市环境", sc.environment],
      ["消费性价比", sc.value],
      ["交通便利", sc.transit],
      ["美食体验", sc.food],
      ["综合评分", sc.overall]
    ];

    const listBadge = d.listGroup === "2026"
      ? `<span class="wt-rank-pill y2026 mono">2026 最佳 #${d.rank}</span>`
      : (d.listGroup === "2027"
        ? `<span class="wt-rank-pill y2027 mono">2027 推荐 #${d.rank}</span>`
        : (d.listGroup === "gateway"
          ? `<span class="wt-rank-pill gw mono">全球高频门户</span>`
          : `<span class="wt-rank-pill exp mono">全球精选档案</span>`));

    const tiers = [
      { key: "compact", cls: "compact", icon: "🎒", data: d.guides.compact },
      { key: "comfort", cls: "comfort", icon: "🧳", data: d.guides.comfort },
      { key: "unlimited", cls: "unlimited", icon: "🥂", data: d.guides.unlimited }
    ];
    const shownTiers = atlasState.guideMode === "compare"
      ? tiers
      : tiers.filter((t) => t.key === atlasState.guideMode);

    const citySelectOpts = atlasState.destinations
      .map((x) => {
        const tag = x.listGroup === "gateway" ? "门户" : (x.listGroup === "explore" ? "精选" : `${x.listGroup}#${x.rank}`);
        return `<option value="${esc(x.id)}" ${x.id === d.id ? "selected" : ""}>${esc(x.country)} · ${esc(x.city)} (${tag})</option>`;
      })
      .join("");

    const seasonSum = getSeasonSummary(atlasState.planDate);
    const clientWarns = getClientSeasonalWarnings(d, atlasState.planDate);
    const planCacheKey = `${d.id}|${atlasState.planDate}|${atlasState.planDays}|${atlasState.planTier}`;
    const aiPlan = atlasState.aiPlansByKey[planCacheKey] || null;
    const tzName = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Local"; } catch (_) { return "Local"; } })();

    return `
      <div class="wt-dossier" id="wt-active-dossier">
        <div class="wt-dossier-head">
          <div class="wt-dossier-title-wrap">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              ${listBadge}
              <span class="wt-meta-pill">${esc(d.continent)} · ${esc(d.region)}</span>
              <span class="wt-meta-pill">${esc(d.tagZh)}</span>
              <span class="wt-meta-pill">🛂 ${esc(d.visaBrief)}</span>
              <span class="wt-meta-pill">🗓 最佳季：${esc(d.bestMonths)} · 建议 ${esc(d.recommendedDays)}</span>
            </div>
            <h3>${esc(d.country)} · ${esc(d.city)} <span class="mono" style="font-size:13px;font-weight:600;color:var(--ink-muted);margin-left:6px;">${esc(d.enCity)}</span></h3>
            <div style="font-size:12.5px;color:var(--ink-secondary);">${esc(d.headline)}</div>
          </div>
          <div class="wt-dossier-export-bar">
            <select class="wt-filter-select" aria-label="快速切换城市档案" onchange="window.FinHubWorldTravel.selectCity(this.value)">
              ${citySelectOpts}
            </select>
            <button class="btn-mini" style="background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" onclick="window.FinHubWorldTravel.openCreatorStudio('city_dossier','${esc(d.id)}')">📑 导出档案海报</button>
            <button class="btn-mini" style="background:#24486E;color:#fff;border-color:#24486E;font-weight:700;" onclick="window.FinHubWorldTravel.openCreatorStudio('city_guides','${esc(d.id)}')">🗺️ 三档攻略海报</button>
            <button class="btn-mini" style="background:#2E6B5E;color:#fff;border-color:#2E6B5E;font-weight:700;" onclick="window.FinHubWorldTravel.openCreatorStudio('carousel','${esc(d.id)}')">📱 4图博主套图</button>
            <button class="btn-mini" onclick="window.FinHubWorldTravel.addToPk('${esc(d.id)}')">⚔️ 对比PK</button>
            <button class="btn-mini" onclick="window.FinHubWorldTravel.closeCity()">✕ 收起档案</button>
          </div>
        </div>

        ${clientWarns.length ? `
          <div class="wt-season-banner">
            <div style="font-weight:800;color:#B45309;">⚠️ 时令实时校核（基于你当前计划出发日期 ${esc(atlasState.planDate)} · ${esc(seasonSum.label)}）</div>
            ${clientWarns.map((w) => `
              <div>❌ <strong>暂不推荐「${esc(w.avoid)}」</strong>：${esc(w.reason)}。</div>
              <div style="color:#2E6B5E;">✅ <strong>${esc(w.replacement)}</strong></div>
            `).join("")}
          </div>
        ` : ""}

        <div class="wt-ai-planner">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
              <strong style="font-size:14px;color:#24486E;">🤖 DeepSeek 时令智能线路规划（拒绝反季节过时攻略）</strong>
              <div style="font-size:11px;color:var(--ink-muted);">默认按你所在时区（${esc(tzName)}）今日日期自动匹配当前物候，主动剔除过季景点并重排顺路动线</div>
            </div>
            <button class="btn-mini" onclick="window.FinHubWorldTravel.toggleKeyBox()">🔑 ${atlasState.customDeepSeekKey ? "已填个人 Key" : "配置个人 DeepSeek Key"}</button>
          </div>

          ${atlasState.showKeyBox ? `
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--bg-card);padding:8px 10px;border-radius:6px;border:1px dashed var(--border-strong);font-size:11.5px;">
              <span>可选个人 Key（仅暂存浏览器 sessionStorage，优先覆盖服务端 Secret）：</span>
              <input type="password" class="inp" style="flex:1;min-width:220px;padding:4px 8px;font-size:12px;" value="${esc(atlasState.customDeepSeekKey)}" placeholder="sk-..." onchange="window.FinHubWorldTravel.setDeepSeekKey(this.value)" />
            </div>
          ` : ""}

          <div class="wt-ai-controls">
            <label class="wt-ai-field">
              <span>📅 计划出发日期（${esc(seasonSum.label)}）</span>
              <input type="date" value="${esc(atlasState.planDate)}" onchange="window.FinHubWorldTravel.setPlanField('planDate', this.value)" />
            </label>
            <label class="wt-ai-field">
              <span>⏱ 计划天数（关联住宿晚数与预算）</span>
              <select onchange="window.FinHubWorldTravel.setPlanField('planDays', Number(this.value))">
                ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14].map((n) => `<option value="${n}" ${atlasState.planDays === n ? "selected" : ""}>${n === 1 ? "1 天（当日往返 · 0晚）" : `${n} 天（${n - 1} 晚）`}</option>`).join("")}
              </select>
            </label>
            <label class="wt-ai-field">
              <span>💰 预算档位</span>
              <select onchange="window.FinHubWorldTravel.setPlanField('planTier', this.value)">
                <option value="compact" ${atlasState.planTier === "compact" ? "selected" : ""}>🎒 紧凑档（高性价比）</option>
                <option value="comfort" ${atlasState.planTier === "comfort" ? "selected" : ""}>🧳 宽松档（舒适品质）</option>
                <option value="unlimited" ${atlasState.planTier === "unlimited" ? "selected" : ""}>🥂 不设限（顶奢私享）</option>
              </select>
            </label>
            <label class="wt-ai-field">
              <span>👥 同行人群</span>
              <select onchange="window.FinHubWorldTravel.setPlanField('planParty', this.value)">
                ${["独行侠", "情侣/双人", "亲子家庭", "带父母长辈", "好友结伴"].map((pt) => `<option value="${pt}" ${atlasState.planParty === pt ? "selected" : ""}>${pt}</option>`).join("")}
              </select>
            </label>
            <label class="wt-ai-field">
              <span>✨ 个人偏好（选填）</span>
              <input type="text" value="${esc(atlasState.planInterests)}" placeholder="如：温泉、少走路、摄影、美食..." oninput="window.FinHubWorldTravel.setPlanInterestsQuiet(this.value)" />
            </label>
            <button class="btn-mini" style="background:#24486E;color:#fff;border-color:#24486E;font-weight:800;padding:8px 12px;font-size:12px;" ${atlasState.aiPlanning ? "disabled" : ""} onclick="window.FinHubWorldTravel.generateAiSeasonalPlan('${esc(d.id)}')">
              ${atlasState.aiPlanning ? "⏳ DeepSeek 正在结合时令排线..." : "✨ 生成当季真实路线"}
            </button>
          </div>

          ${aiPlan ? `
            <div style="display:flex;flex-direction:column;gap:10px;padding-top:8px;border-top:1px dashed var(--border-hairline);">
              <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
                <div>
                  <span class="mono" style="background:${aiPlan.engine === "deepseek" ? "#2E6B5E" : "#B8862D"};color:#fff;font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:4px;">${esc(aiPlan.model)}</span>
                  <strong style="font-size:13.5px;margin-left:6px;">${esc(aiPlan.planDate)} 出发 · ${esc(aiPlan.seasonLabel)} · ${esc(aiPlan.dayNightLabel || (aiPlan.days === 1 ? "1天日游（0晚）" : `${aiPlan.days}天${Math.max(0, aiPlan.days - 1)}晚`))} · ${esc(aiPlan.budgetTierLabel)}</strong>
                </div>
                <button class="btn-mini" style="background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" onclick="window.FinHubWorldTravel.openCreatorStudio('ai_plan','${esc(d.id)}')">🎨 将此当季定制路线导出海报</button>
              </div>
              <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;background:var(--bg-card);border:1px solid var(--border-hairline);border-radius:6px;padding:9px 11px;font-size:11.8px;line-height:1.5;">
                <div><strong>🌡️ 当季适配度 (${aiPlan.seasonalFit?.score || 8.8}/10)：</strong>${esc(aiPlan.seasonalFit?.verdict)}</div>
                <div><strong>🌤️ 当月气候：</strong>${esc(aiPlan.seasonalFit?.weather)}</div>
                <div><strong>🎒 穿衣与必备：</strong>${esc(aiPlan.seasonalFit?.packing)}</div>
              </div>
              ${(aiPlan.seasonalWarnings || []).length ? `
                <div style="display:flex;flex-direction:column;gap:6px;">
                  ${aiPlan.seasonalWarnings.map((w) => `
                    <div class="wt-ai-warn-item">
                      <strong style="color:#B64336;">🚫 已主动剔除过季/避坑项：${esc(w.avoid)}</strong>（${esc(w.reason)}）
                      <div style="color:#2E6B5E;margin-top:2px;">✅ <strong>当季替换方案：</strong>${esc(w.replacement)}</div>
                    </div>
                  `).join("")}
                </div>
              ` : ""}
              <div class="wt-ai-days-grid">
                ${(aiPlan.dailyPlan || []).map((day) => `
                  <div class="wt-ai-day-card">
                    <div style="font-weight:800;color:#24486E;font-size:13px;">${esc(day.day)} · ${esc(day.title)}</div>
                    <div><strong>☀ 上午：</strong>${esc(day.morning)}</div>
                    <div><strong>🌤 下午：</strong>${esc(day.afternoon)}</div>
                    <div><strong>🌙 晚间：</strong>${esc(day.evening)}</div>
                    <div style="font-size:11px;color:var(--accent-gold-text);background:var(--accent-gold-soft);padding:4px 7px;border-radius:4px;margin-top:auto;">💡 ${esc(day.paceTip)}</div>
                  </div>
                `).join("")}
              </div>
              <div style="background:var(--bg-card);border:1px solid var(--border-hairline);border-radius:6px;padding:9px 11px;font-size:11.5px;display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:6px;">
                <div><strong>💰 档位总预算：</strong><span class="mono" style="color:#B64336;font-weight:800;">${esc(aiPlan.budgetBreakdown?.total)}</span>（${esc(aiPlan.budgetBreakdown?.daily)}）</div>
                <div><strong>🏨 住宿建议：</strong>${esc(aiPlan.budgetBreakdown?.hotel)}</div>
                <div><strong>🚇 交通方案：</strong>${esc(aiPlan.budgetBreakdown?.transit)}</div>
                <div><strong>💡 实操贴士：</strong>${esc(aiPlan.budgetBreakdown?.savingTip)}</div>
              </div>
            </div>
          ` : ""}
        </div>

        <div class="wt-score-strip">
          ${scoreItems.map(([lbl, val]) => `
            <div class="wt-score-cell">
              <div class="sc-top"><span>${lbl}</span><strong class="mono" style="color:var(--ink-primary);">${Number(val || 0).toFixed(1)}</strong></div>
              <div class="sc-bar"><span style="width:${Math.min(100, Math.round((Number(val || 0) / 10) * 100))}%;"></span></div>
            </div>
          `).join("")}
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
            <strong style="font-size:14px;">📂 7 大核心维度 · 真实旅行档案</strong>
            <span class="mono" style="font-size:10.5px;color:var(--ink-muted);">安全 · 环境 · 消费 · 语言 · 交通 · 特色项目 · 权威评价</span>
          </div>
          <div class="wt-dim-grid">
            <div class="wt-dim-card safety">
              <div class="wt-dim-title"><span>🛡️ 01 安全评估</span><span class="mono" style="font-size:11px;color:#2E6B5E;">${esc(p.safety.grade)}</span></div>
              <div class="wt-kv-row"><strong>夜间出行：</strong>${esc(p.safety.nightWalk)}</div>
              <div class="wt-kv-row"><strong>防坑与警示：</strong>${esc(p.safety.tips)}</div>
              <div class="wt-kv-row mono" style="font-size:11px;"><strong>紧急电话：</strong>${esc(p.safety.emergency)}</div>
            </div>

            <div class="wt-dim-card env">
              <div class="wt-dim-title"><span>🏙️ 02 城市环境</span><span class="mono" style="font-size:11px;color:#24486E;">${esc(d.bestMonths)}</span></div>
              <div class="wt-kv-row"><strong>气候与季节：</strong>${esc(p.environment.climate)}</div>
              <div class="wt-kv-row"><strong>街景与氛围：</strong>${esc(p.environment.vibe)}</div>
              <div class="wt-kv-row"><strong>拥挤与错峰：</strong>${esc(p.environment.crowding)}</div>
            </div>

            <div class="wt-dim-card spend">
              <div class="wt-dim-title"><span>💳 03 消费与餐饮购物</span><span class="mono" style="font-size:11px;color:#B8862D;">参考 ${esc(d.budgetMid)}</span></div>
              <div class="wt-kv-row"><strong>货币与支付：</strong>${esc(p.spending.currency)}；${esc(p.spending.payment)}</div>
              <div class="wt-kv-row"><strong>餐饮梯度：</strong>${esc(p.spending.dining)}</div>
              <div class="wt-kv-row"><strong>购物退税与小费：</strong>${esc(p.spending.shopping)}</div>
            </div>

            <div class="wt-dim-card lang">
              <div class="wt-dim-title"><span>🗣️ 04 语言沟通</span><span class="mono" style="font-size:11px;color:#7C3AED;">${esc(p.language.official)}</span></div>
              <div class="wt-kv-row"><strong>英语普及：</strong>${esc(p.language.english)}</div>
              <div class="wt-kv-row"><strong>中文友好度：</strong>${esc(p.language.chinese)}</div>
              <div class="wt-kv-row"><strong>必备工具：</strong>${esc(p.language.tools)}</div>
            </div>

            <div class="wt-dim-card transit">
              <div class="wt-dim-title"><span>🚇 05 交通出行（含网约车）</span></div>
              <div class="wt-kv-row"><strong>机场/城际抵达：</strong>${esc(p.transit.airport)}</div>
              <div class="wt-kv-row"><strong>市内公共交通：</strong>${esc(p.transit.public)}</div>
              <div class="wt-kv-row"><strong>网约车/打车：</strong>${esc(p.transit.rideHailing)}</div>
              <div class="wt-kv-row"><strong>自驾建议：</strong>${esc(p.transit.driving)}</div>
            </div>

            <div class="wt-dim-card hl">
              <div class="wt-dim-title"><span>🎯 06 特色项目（必玩打卡 · 文化特色 · 特色美食 · 必买纪念品）</span></div>
              <div class="wt-hl-subgrid">
                <div class="wt-hl-box">
                  <h5>📸 旅游打卡必玩</h5>
                  <div class="wt-tag-list">${(p.highlights.mustDo || []).map((x) => `<span class="wt-tag-item">${esc(x)}</span>`).join("")}</div>
                </div>
                <div class="wt-hl-box">
                  <h5>🎭 文化与在地特色</h5>
                  <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.55;">${esc(p.highlights.culture)}</div>
                </div>
                <div class="wt-hl-box">
                  <h5>🍽️ 必吃特色美食</h5>
                  <div class="wt-tag-list">${(p.highlights.food || []).map((x) => `<span class="wt-tag-item">${esc(x)}</span>`).join("")}</div>
                </div>
                <div class="wt-hl-box">
                  <h5>🎁 特色纪念品与伴手礼</h5>
                  <div class="wt-tag-list">${(p.highlights.souvenirs || []).map((x) => `<span class="wt-tag-item">${esc(x)}</span>`).join("")}</div>
                </div>
              </div>
            </div>

            <div class="wt-dim-card rev">
              <div class="wt-dim-title"><span>📰 07 权威旅行媒体与榜单评价</span></div>
              <div class="wt-reviews-grid">
                ${(p.reviews || []).map((r) => `
                  <div class="wt-review-quote">
                    <div class="wt-review-head">
                      <span class="wt-review-src">${esc(r.source)}</span>
                      <span class="wt-review-tag">${esc(r.tag)}</span>
                    </div>
                    <div style="font-size:11.8px;color:var(--ink-secondary);line-height:1.52;">“${esc(r.quote)}”</div>
                  </div>
                `).join("")}
              </div>
            </div>
          </div>
        </div>

        <div class="wt-guides-wrap">
          <div class="wt-guides-head">
            <div>
              <strong style="font-size:14.5px;">🧭 自由行三档预算攻略（紧凑 · 宽松 · 不设限）</strong>
              <div style="font-size:11px;color:var(--ink-muted);">针对自由行深度定制：同屏横向对比三档住宿、交通、餐饮与推荐行程动线</div>
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${[
                ["compare", "三档同屏对比"],
                ["compact", "🎒 仅看紧凑档"],
                ["comfort", "🧳 仅看宽松档"],
                ["unlimited", "🥂 仅看不设限"]
              ].map(([k, l]) => `
                <button class="btn-mini" style="${atlasState.guideMode === k ? "background:var(--border-strong);color:var(--bg-card);font-weight:700;" : ""}" onclick="window.FinHubWorldTravel.setGuideMode('${k}')">${l}</button>
              `).join("")}
            </div>
          </div>
          <div class="wt-guides-grid" style="${atlasState.guideMode !== "compare" ? "grid-template-columns:1fr;" : ""}">
            ${shownTiers.map((t) => `
              <div class="wt-guide-tier ${t.cls}">
                <div class="wt-tier-header">
                  <div>
                    <div style="font-size:13.5px;font-weight:800;">${t.icon} ${esc(t.data.label)}</div>
                    <div class="mono" style="font-size:10.5px;color:var(--ink-muted);margin-top:2px;">${esc(t.data.daily)}</div>
                  </div>
                  <div class="wt-tier-budget mono">${esc(t.data.budget)}</div>
                </div>
                <div class="wt-kv-row"><strong>🏨 住宿选区：</strong>${esc(t.data.stay)}</div>
                <div class="wt-kv-row"><strong>🚇 交通方案：</strong>${esc(t.data.transport)}</div>
                <div class="wt-kv-row"><strong>🍽️ 餐饮玩法：</strong>${esc(t.data.dining)}</div>
                <div class="wt-tier-itinerary"><strong>🗺️ 推荐动线：</strong>${esc(t.data.itinerary)}</div>
                <div class="wt-tier-tip"><strong>💡 实战贴士：</strong>${esc(t.data.tip)}</div>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
  }

  let isSearchComposing = false;

  function hasActiveSearchOrFilter() {
    return Boolean(
      atlasState.query.trim() ||
      atlasState.continent !== "all" ||
      atlasState.theme !== "all" ||
      atlasState.budgetBand !== "all" ||
      atlasState.visaFilter !== "all"
    );
  }

  function renderDestCardsRegionHtml(ds, filtered) {
    const q = atlasState.query.trim();
    const cAll = atlasState.destinations.length;
    const autoExpanded = hasActiveSearchOrFilter();
    const isCollapsed = atlasState.destListCollapsed && !autoExpanded;

    if (isCollapsed) {
      const subLabel = atlasState.atlasSub === "2026"
        ? `2026 全球最佳目的地 (${filtered.length} 城)`
        : (atlasState.atlasSub === "2027"
          ? `2027 全球推荐目的地 (${filtered.length} 城)`
          : `全球完整旅行档案库 (${filtered.length} 城)`);
      const africaCnt = atlasState.destinations.filter((x) => x.continent === "非洲").length;
      const asiaCnt = atlasState.destinations.filter((x) => x.continent === "亚洲").length;
      const euCnt = atlasState.destinations.filter((x) => x.continent === "欧洲").length;
      const amCnt = atlasState.destinations.filter((x) => x.continent === "北美洲" || x.continent === "南美洲").length;
      const ocCnt = atlasState.destinations.filter((x) => x.continent === "大洋洲").length;
      return `
        <div class="wt-fold-banner" id="wt-dest-fold-banner">
          <div class="wt-fold-banner-info">
            <div class="wt-fold-banner-title">📚 目的地卡片列表已默认折叠 · 当前分组：${esc(subLabel)}</div>
            <div class="wt-fold-banner-sub">
              全库收录 <strong>${cAll} 城</strong>（亚洲 ${asiaCnt} · 欧洲 ${euCnt} · 非洲 ${africaCnt} · 美洲 ${amCnt} · 大洋洲 ${ocCnt}），涵盖坎昆、塞伦盖蒂、达累斯萨拉姆等深度档案。上方输入中文/英文检索或选筛选条件将自动展开结果。
            </div>
          </div>
          <div class="wt-fold-actions">
            <button class="btn-mini" style="background:#B64336;color:#fff;border-color:#B64336;font-weight:700;padding:6px 12px;" onclick="window.FinHubWorldTravel.toggleDestList(false)">📂 展开当前 ${filtered.length} 城 ▾</button>
            <button class="btn-mini" style="background:#24486E;color:#fff;border-color:#24486E;font-weight:700;padding:6px 11px;" onclick="window.FinHubWorldTravel.expandAll100()">🌍 展开全部 ${cAll} 城</button>
            <button class="btn-mini" style="background:#2E6B5E;color:#fff;border-color:#2E6B5E;font-weight:700;padding:6px 11px;" onclick="window.FinHubWorldTravel.setFilter('continent','非洲')">🦁 直看非洲 ${africaCnt} 城</button>
          </div>
        </div>
      `;
    }

    // Smart fallback when search query matches visa country even if exact city isn't in 100-city atlas
    let emptyFallbackHtml = "";
    if (!filtered.length && q) {
      const ql = q.toLowerCase();
      const visaMatches = (ds?.visaGuide?.countries || []).filter((c) =>
        (`${c.country} ${c.code} ${c.region || ""}`).toLowerCase().includes(ql)
      );
      emptyFallbackHtml = `
        <div style="grid-column:1/-1;background:var(--bg-canvas);border:1px dashed var(--border-strong);border-radius:8px;padding:18px;text-align:center;">
          <div style="font-size:14px;font-weight:800;margin-bottom:6px;">未在 ${cAll} 城深度档案中直接命中「${esc(q)}」</div>
          <div style="font-size:12px;color:var(--ink-secondary);margin-bottom:10px;">你可以清空筛选条件、改搜所属国家或大洲（如“非洲”“墨西哥”“坦桑尼亚”“日本”），或查看以下出入境签证数据：</div>
          ${visaMatches.length ? `
            <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap;margin-bottom:10px;">
              ${visaMatches.slice(0, 4).map((v) => `
                <button class="btn-mini" style="background:#2E6B5E;color:#fff;border-color:#2E6B5E;" onclick="window.FinHubWorldTravel.jumpToVisa('${esc(v.country)}')">🛂 查看 ${esc(v.country)} 签证实战 (${esc(v.typeZh)})</button>
              `).join("")}
            </div>
          ` : ""}
          <button class="btn-mini" onclick="window.FinHubWorldTravel.resetFilters()">↺ 重置全部搜索与筛选</button>
        </div>
      `;
    }

    const cardsHtml = filtered.length ? filtered.map((d) => {
      const pillCls = d.listGroup === "2026" ? "y2026" : (d.listGroup === "2027" ? "y2027" : (d.listGroup === "gateway" ? "gw" : "exp"));
      const pillTxt = d.listGroup === "gateway" ? "门户" : (d.listGroup === "explore" ? "精选" : `${d.listGroup} #${d.rank}`);
      const isSel = atlasState.selectedId === d.id;
      return `
        <div class="wt-dest-card ${isSel ? "selected" : ""}">
          <div class="wt-dest-top">
            <div onclick="window.FinHubWorldTravel.selectCity('${esc(d.id)}')" style="cursor:pointer;">
              <div class="wt-dest-title"><span class="wt-rank-pill ${pillCls} mono">${pillTxt}</span>${esc(d.country)} · ${esc(d.city)}</div>
              <div class="wt-dest-en mono">${esc(d.enCity)} · ${esc(d.continent)}</div>
            </div>
            <span class="wt-score-badge mono">★ ${Number(d.scores?.overall || 9.0).toFixed(1)}</span>
          </div>
          <div class="wt-dest-headline">${esc(d.headline)}</div>
          <div class="wt-dest-meta">
            <span class="wt-meta-pill">${esc(d.tagZh)}</span>
            <span class="wt-meta-pill">🗓 ${esc(d.bestMonths)}</span>
            <span class="wt-meta-pill">🛂 ${esc(d.visaBrief.slice(0, 14))}${d.visaBrief.length > 14 ? "…" : ""}</span>
          </div>
          <div class="wt-dest-budget-bar mono">
            <div><div class="t-lbl">🎒 紧凑档</div><div class="t-val">${esc(d.guides.compact.budget.split("/")[0].trim())}</div></div>
            <div><div class="t-lbl">🧳 宽松档</div><div class="t-val" style="color:#24486E;">${esc(d.guides.comfort.budget.split("/")[0].trim())}</div></div>
            <div><div class="t-lbl">🥂 不设限</div><div class="t-val" style="color:#B8862D;">${esc(d.guides.unlimited.budget.split("/")[0].trim())}</div></div>
          </div>
          <div class="wt-dest-actions">
            <button class="btn-mini" style="background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" onclick="window.FinHubWorldTravel.selectCity('${esc(d.id)}')">📖 档案与三档攻略</button>
            <button class="btn-mini" onclick="window.FinHubWorldTravel.openCreatorStudio('carousel','${esc(d.id)}')">📱 套图</button>
            <button class="btn-mini" onclick="window.FinHubWorldTravel.addToPk('${esc(d.id)}')" title="加入双城PK">⚔️ PK</button>
          </div>
        </div>
      `;
    }).join("") : emptyFallbackHtml;

    return `
      <div class="wt-grid-toolbar">
        <span>已展开 <strong>${filtered.length}</strong> 座目的地${autoExpanded ? "（由当前搜索/筛选自动展开）" : ""}</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${autoExpanded ? `<button class="btn-mini" onclick="window.FinHubWorldTravel.resetFilters()">↺ 清空并折叠</button>` : `<button class="btn-mini" onclick="window.FinHubWorldTravel.toggleDestList(true)">▴ 收起目的地列表</button>`}
        </div>
      </div>
      <div class="wt-dest-grid" id="wt-dest-cards-grid">${cardsHtml}</div>
      ${filtered.length > 12 ? `
        <div style="text-align:center;margin-top:10px;">
          <button class="btn-mini" onclick="window.FinHubWorldTravel.toggleDestList(true)">▴ 收起 ${filtered.length} 城列表</button>
        </div>
      ` : ""}
    `;
  }

  function updateAtlasResultsOnly() {
    const regionEl = document.getElementById("wt-dest-cards-region");
    if (!regionEl) {
      // Fallback for non-browser unit-test DOM sandboxes
      render();
      return;
    }
    const g = getGlobalState();
    const ds = g?.worldTravel?.data;
    const filtered = getFilteredDestinations();
    const q = atlasState.query.trim();
    const cAll = atlasState.destinations.length;

    const hitEl = document.getElementById("wt-atlas-hit-count");
    if (hitEl) hitEl.textContent = `命中 ${filtered.length} / ${cAll} 城`;

    const clearBtn = document.getElementById("wt-atlas-clear-btn");
    if (clearBtn) clearBtn.style.display = q ? "inline-block" : "none";

    const resetBtn = document.getElementById("wt-filter-reset-btn");
    if (resetBtn) resetBtn.style.display = hasActiveSearchOrFilter() ? "inline-block" : "none";

    // Sync subtab active state when searching across all 100 cities
    const sub2026 = document.getElementById("wt-subtab-2026");
    const sub2027 = document.getElementById("wt-subtab-2027");
    const subAll = document.getElementById("wt-subtab-all");
    if (sub2026) sub2026.classList.toggle("active", atlasState.atlasSub === "2026" && !q);
    if (sub2027) sub2027.classList.toggle("active", atlasState.atlasSub === "2027" && !q);
    if (subAll) subAll.classList.toggle("active", atlasState.atlasSub === "all" || Boolean(q));

    // Sync hot chip active states without touching the input node
    const chipsWrap = document.getElementById("wt-hot-chips-wrap");
    if (chipsWrap && typeof chipsWrap.querySelectorAll === "function") {
      chipsWrap.querySelectorAll(".wt-chip").forEach((btn) => {
        const kw = btn.getAttribute("data-kw") || "";
        btn.classList.toggle("active", q === kw);
      });
    }

    regionEl.innerHTML = renderDestCardsRegionHtml(ds, filtered);
  }

  function renderAtlasDomain(ds) {
    const filtered = getFilteredDestinations();
    const selectedDest = atlasState.selectedId ? findDestinationById(atlasState.selectedId) : null;
    const pkA = findDestinationById(atlasState.pkIds[0]) || atlasState.destinations[0];
    const pkB = findDestinationById(atlasState.pkIds[1]) || atlasState.destinations[20] || atlasState.destinations[1];

    const q = atlasState.query.trim();
    const c2026 = atlasState.destinations.filter((x) => x.listGroup === "2026").length;
    const c2027 = atlasState.destinations.filter((x) => x.listGroup === "2027").length;
    const cAll = atlasState.destinations.length;

    return `
      <div class="wt-subbar">
        <div class="wt-subtabs">
          <button id="wt-subtab-2026" class="wt-subtab-btn ${atlasState.atlasSub === "2026" && !q ? "active" : ""}" onclick="window.FinHubWorldTravel.setAtlasSub('2026')">✨ 2026 全球最佳目的地 (${c2026}城)</button>
          <button id="wt-subtab-2027" class="wt-subtab-btn ${atlasState.atlasSub === "2027" && !q ? "active" : ""}" onclick="window.FinHubWorldTravel.setAtlasSub('2027')">🚀 2027 全球推荐目的地 (${c2027}城)</button>
          <button id="wt-subtab-all" class="wt-subtab-btn ${atlasState.atlasSub === "all" || q ? "active" : ""}" onclick="window.FinHubWorldTravel.setAtlasSub('all')">🌍 全部目的地档案库 (${cAll}城)</button>
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-mini" style="background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" onclick="window.FinHubWorldTravel.openCreatorStudio('ranking_top20','${atlasState.atlasSub === "2027" ? "2027" : "2026"}')">🏆 导出 ${atlasState.atlasSub === "2027" ? "2027" : "2026"} Top20 排行榜海报</button>
          <button class="btn-mini" style="background:#D97706;color:#fff;border-color:#D97706;font-weight:700;" onclick="window.FinHubWorldTravel.spinBlindBox40()">🎲 ${cAll}城盲盒抽下一站</button>
        </div>
      </div>

      <div class="wt-search-panel">
        <div class="wt-search-row">
          <div class="wt-search-input-wrap">
            <input id="wt-atlas-search-inp" class="wt-search-input" type="text" autocomplete="off" value="${esc(atlasState.query)}"
              placeholder="🔍 输入国家、城市、英文名或玩法直查（如：坎昆、塞伦盖蒂、达累斯萨拉姆、非洲、墨西哥、免签...）"
              oninput="window.FinHubWorldTravel.onSearchInput(this.value, event)" />
            <button id="wt-atlas-clear-btn" class="wt-search-clear" title="清空" style="display:${q ? "inline-block" : "none"};" onclick="window.FinHubWorldTravel.applySearchKeyword('')">✕</button>
          </div>
          <span id="wt-atlas-hit-count" class="mono" style="font-size:11.5px;color:var(--ink-secondary);font-weight:700;">命中 ${filtered.length} / ${cAll} 城</span>
        </div>

        <div class="wt-hot-chips" id="wt-hot-chips-wrap">
          <span>热门直达：</span>
          ${["非洲", "坦桑尼亚", "塞伦盖蒂", "达累斯萨拉姆", "坎昆", "墨西哥", "日本", "中国", "免签", "欧洲", "极光", "海岛"].map((kw) => `
            <button class="wt-chip ${q === kw ? "active" : ""}" data-kw="${esc(kw)}" onclick="window.FinHubWorldTravel.applySearchKeyword('${esc(kw)}')">${esc(kw)}</button>
          `).join("")}
        </div>

        <div class="wt-filter-row">
          <div class="wt-filter-group">
            <span>大洲：</span>
            <select class="wt-filter-select" onchange="window.FinHubWorldTravel.setFilter('continent', this.value)">
              ${[["all", "全部大洲"], ["亚洲", "亚洲"], ["欧洲", "欧洲"], ["非洲", "非洲 (18城)"], ["北美洲", "北美洲"], ["南美洲", "南美洲"], ["大洋洲", "大洋洲"]].map(([k, l]) =>
                `<option value="${k}" ${atlasState.continent === k ? "selected" : ""}>${l}</option>`
              ).join("")}
            </select>
          </div>
          <div class="wt-filter-group">
            <span>主题：</span>
            <select class="wt-filter-select" onchange="window.FinHubWorldTravel.setFilter('theme', this.value)">
              ${[
                ["all", "全部主题"],
                ["nature", "🏔 自然奇观"],
                ["culture", "🏛 历史人文"],
                ["food", "🍜 美食微醺"],
                ["island", "🏝 海岛躺平"],
                ["fx", "💰 汇率红利"],
                ["city", "🏙 全球门户"]
              ].map(([k, l]) => `<option value="${k}" ${atlasState.theme === k ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </div>
          <div class="wt-filter-group">
            <span>参考预算：</span>
            <select class="wt-filter-select" onchange="window.FinHubWorldTravel.setFilter('budgetBand', this.value)">
              ${[
                ["all", "全部预算"],
                ["low", "¥7,000 以内（短途高性价比）"],
                ["mid", "¥7,000–16,000（中程主流）"],
                ["high", "¥16,000–22,000（欧美长线）"],
                ["ultra", "¥22,000+（远途极境）"]
              ].map(([k, l]) => `<option value="${k}" ${atlasState.budgetBand === k ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </div>
          <div class="wt-filter-group">
            <span>签证便利：</span>
            <select class="wt-filter-select" onchange="window.FinHubWorldTravel.setFilter('visaFilter', this.value)">
              ${[
                ["all", "全部签证"],
                ["free", "🟢 国内 / 免签直飞"],
                ["evisa", "🟡 电子签 / 落地签"],
                ["sticker", "🔵 贴纸 / 申根 / 美英加签"]
              ].map(([k, l]) => `<option value="${k}" ${atlasState.visaFilter === k ? "selected" : ""}>${l}</option>`).join("")}
            </select>
          </div>
          <button id="wt-filter-reset-btn" class="btn-mini" style="display:${hasActiveSearchOrFilter() ? "inline-block" : "none"};" onclick="window.FinHubWorldTravel.resetFilters()">↺ 清空筛选</button>
        </div>
      </div>

      ${pkA && pkB ? `
        <div class="wt-pk-bar">
          <div>
            <strong>⚔️ 博主双城 PK 工作台：</strong>
            <span class="wt-meta-pill">${esc(pkA.country)} · ${esc(pkA.city)}</span>
            <strong style="margin:0 4px;color:#B64336;">VS</strong>
            <span class="wt-meta-pill">${esc(pkB.country)} · ${esc(pkB.city)}</span>
          </div>
          <button class="btn-mini" style="background:#24486E;color:#fff;border-color:#24486E;font-weight:700;" onclick="window.FinHubWorldTravel.openCreatorStudio('city_pk','${esc(pkA.id)}','${esc(pkB.id)}')">🎨 一键生成双城 PK 对比海报</button>
        </div>
      ` : ""}

      ${selectedDest ? renderDossierHtml(selectedDest) : ""}

      <div id="wt-dest-cards-region">
        ${renderDestCardsRegionHtml(ds, filtered)}
      </div>
    `;
  }

  /* Reuse legacy rich renderers cleanly for Domains 2 / 3 / 4 */
  function renderEntryDomain(ds, wt) {
    const sub = atlasState.entrySub;
    let content = "";
    if (sub === "visa") {
      const vg = ds.visaGuide || {};
      const sum = vg.cnPassportSummary || {};
      const vf = wt.visaFilter || "all";
      const vr = wt.visaRegion || "all";
      const cardsHtml = typeof window.buildWorldTravelVisaCardsHtml === "function"
        ? window.buildWorldTravelVisaCardsHtml(ds, vf, wt.visaQuery || "", vr)
        : "";
      content = `
        <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-left:4px solid #2E6B5E;border-radius:6px;padding:10px 13px;margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
            <strong style="font-size:14px;">🛂 中国护照出境签证政策全景 & 全球 ${(vg.countries || []).length} 国实操办理指南</strong>
            <span class="mono" style="font-size:11px;font-weight:700;color:#2E6B5E;">免签/落地签覆及 ${esc(sum.visaFreeCount || "90+")} 国 · 全面互免 ${esc(sum.mutualFreeCount || 25)} 国</span>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:10px;font-size:11.5px;color:var(--ink-secondary);line-height:1.5;">
            ${(sum.tips || []).map((tp, i) => `<span><strong>0${i + 1}.</strong> ${esc(tp)}</span>`).join("")}
          </div>
        </div>
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:7px;">
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            ${[
              ["all", `全部 (${(vg.countries || []).length})`],
              ["visa_free", "🟢 免签直飞"],
              ["evisa", "🟡 电子签 eVisa"],
              ["voa", "🟠 落地签"],
              ["sticker_int", "🔵 贴纸 / 面签 / 录指纹"]
            ].map(([k, l]) => `
              <button class="btn-mini" style="${vf === k ? "background:var(--border-strong);color:var(--bg-card);font-weight:700;" : ""}" onclick="state.worldTravel.visaFilter='${k}';window.FinHubWorldTravel.render()">${l}</button>
            `).join("")}
          </div>
          <input type="text" class="inp" id="wt-visa-search-inp" value="${esc(wt.visaQuery || "")}" oninput="filterWorldTravelVisaGrid(this.value)" placeholder="🔍 搜国家/大洲/EVUS/十年签..." style="padding:4px 9px;font-size:12px;width:230px;" />
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;align-items:center;margin-bottom:10px;font-size:11px;">
          <span style="color:var(--ink-muted);font-weight:700;">按区域直达：</span>
          ${["all", "中东", "南亚", "东南亚", "东亚", "欧洲", "美洲", "澳新", "中亚", "非洲"].map((rg) => `
            <button class="btn-mini" style="padding:2px 8px;font-size:11px;${vr === rg ? "background:#24486E;color:#fff;border-color:#24486E;font-weight:700;" : ""}" onclick="state.worldTravel.visaRegion='${rg}';window.FinHubWorldTravel.render()">${rg === "all" ? "全部大洲" : rg}</button>
          `).join("")}
        </div>
        <div id="wt-visa-cards-grid" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(320px,1fr));gap:10px;">
          ${cardsHtml}
        </div>
      `;
    } else if (sub === "china_bi") {
      const cb = ds.chinaBidirectional || {};
      const inPol = cb.inboundPolicy || {};
      content = `
        <div class="grid-2" style="margin-bottom:12px;">
          <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-top:3px solid #D12B20;border-radius:6px;padding:11px 13px;">
            <strong style="font-size:14px;">🇨🇳 入境游「China Travel」政策红利全景</strong>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin:8px 0;">
              <div class="kpi-box"><div style="font-size:10px;color:var(--ink-muted);">过境免签</div><div class="mono" style="font-size:16px;font-weight:800;color:#D12B20;">${esc(inPol.transitHours)}小时</div><div style="font-size:10px;color:var(--ink-muted);">${esc(inPol.transitCountries)}国跨省漫游</div></div>
              <div class="kpi-box"><div style="font-size:10px;color:var(--ink-muted);">单方面免签</div><div class="mono" style="font-size:16px;font-weight:800;color:#2E6B5E;">${esc(inPol.unilateralCountries)}+国</div><div style="font-size:10px;color:var(--ink-muted);">免签停留30天</div></div>
              <div class="kpi-box"><div style="font-size:10px;color:var(--ink-muted);">离境退税</div><div class="mono" style="font-size:16px;font-weight:800;color:#24486E;">${esc(inPol.taxRefundPct)}%</div><div style="font-size:10px;color:var(--ink-muted);">核心商圈即买即退</div></div>
            </div>
            ${(inPol.highlights || []).map((hl, i) => `<div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.55;margin-top:3px;"><strong>0${i + 1}.</strong> ${esc(hl)}</div>`).join("")}
          </div>
          <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-top:3px solid #24486E;border-radius:6px;padding:11px 13px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
              <strong style="font-size:14px;">✈️ 出境游：签证 · 退税 · 5日预算速查</strong>
              <a href="#sec-fx" class="btn-mini" style="text-decoration:none;">联动实时汇率 →</a>
            </div>
            <div style="overflow-x:auto;">
              <table class="data-table" style="font-size:11px;">
                <thead><tr><th>目的地</th><th>签证政策</th><th>退税率</th><th>5日参考预算</th></tr></thead>
                <tbody>
                  ${(cb.outboundTaxVisa || []).map((o) => `
                    <tr><td><strong>${esc(o.country)}</strong></td><td>${esc(o.visa)}</td><td class="mono" style="color:#2E6B5E;font-weight:700;">${esc(o.taxRefund)}</td><td class="mono">${esc(o.budget5d)}</td></tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-radius:6px;padding:11px 13px;">
          <strong style="font-size:13.5px;display:block;margin-bottom:8px;">🏙️ 海外游客来华「China Travel」Top 10 热门入境城市</strong>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:8px;">
            ${(cb.inboundTopCities || []).map((ct) => `
              <div style="background:var(--bg-card);border:1px solid var(--border-hairline);border-radius:5px;padding:8px 10px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="font-size:13.5px;">#${ct.rank} ${esc(ct.city)}</strong>
                  <span style="font-size:10px;padding:1px 6px;border-radius:3px;background:rgba(182,67,54,0.12);color:#B64336;font-weight:700;">${esc(ct.tag)}</span>
                </div>
                <div style="font-size:11px;color:#24486E;margin-top:4px;">📍 ${esc(ct.spots)}</div>
                <div style="font-size:10.5px;color:var(--ink-muted);margin-top:3px;line-height:1.45;">${esc(ct.appeal)}</div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    } else {
      const ec = ds.europeCircles || {};
      const zones = ec.zones || [];
      const selZ = wt.euZoneFilter || "all";
      const showZones = selZ === "all" ? zones : zones.filter((z) => z.id === selZ);
      content = `
        <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-left:4px solid #24486E;border-radius:6px;padding:10px 13px;margin-bottom:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:5px;">
            <strong style="font-size:14.5px;">🇪🇺 欧洲三大圈层交互交集图谱：欧盟 EU (${ec.summary?.euCount || 27}国) × 申根区 (${ec.summary?.schengenCount || 29}国) × 欧元区 (${ec.summary?.eurozoneCount || 20}国)</strong>
            <span class="mono" style="font-size:11px;color:#24486E;font-weight:700;">点击韦恩图或标签快速筛选交集国家</span>
          </div>
          <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.5;">${esc(ec.summary?.updatedNote || "")}</div>
        </div>
        <div style="display:grid;grid-template-columns:minmax(290px,1fr) 1.35fr;gap:12px;align-items:start;margin-bottom:12px;">
          <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-radius:6px;padding:12px;text-align:center;">
            <svg viewBox="0 0 420 310" style="width:100%;max-width:420px;height:auto;">
              <circle cx="168" cy="130" r="96" fill="rgba(36,72,110,0.16)" stroke="#24486E" stroke-width="2.2" />
              <circle cx="252" cy="130" r="96" fill="rgba(184,134,45,0.16)" stroke="#B8862D" stroke-width="2.2" />
              <circle cx="210" cy="196" r="92" fill="rgba(46,107,94,0.16)" stroke="#2E6B5E" stroke-width="2.2" />
              <text x="86" y="42" font-size="12" font-weight="800" fill="#24486E">欧盟 EU (27国)</text>
              <text x="242" y="42" font-size="12" font-weight="800" fill="#B8862D">申根区 Schengen (29国)</text>
              <text x="152" y="302" font-size="12" font-weight="800" fill="#2E6B5E">欧元区 Eurozone (20国)</text>
              <g style="cursor:pointer;" onclick="state.worldTravel.euZoneFilter='all3';window.FinHubWorldTravel.render()">
                <rect x="166" y="142" width="88" height="36" rx="6" fill="#2E6B5E" opacity="0.92" />
                <text x="210" y="158" text-anchor="middle" font-size="11" font-weight="800" fill="#fff">三圈全满</text>
                <text x="210" y="172" text-anchor="middle" font-size="10" fill="#E6F4EF">法德意西等19国</text>
              </g>
              <g style="cursor:pointer;" onclick="state.worldTravel.euZoneFilter='eu_sch';window.FinHubWorldTravel.render()">
                <rect x="172" y="76" width="76" height="32" rx="5" fill="#24486E" opacity="0.9" />
                <text x="210" y="90" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">EU+申根</text>
                <text x="210" y="102" text-anchor="middle" font-size="9.5" fill="#DCE8F5">瑞丹波捷等6国</text>
              </g>
              <g style="cursor:pointer;" onclick="state.worldTravel.euZoneFilter='sch_only';window.FinHubWorldTravel.render()">
                <rect x="272" y="114" width="72" height="34" rx="5" fill="#B8862D" opacity="0.92" />
                <text x="308" y="129" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">仅申根 4国</text>
                <text x="308" y="142" text-anchor="middle" font-size="9.5" fill="#FFF7E0">瑞士挪威冰岛</text>
              </g>
              <g style="cursor:pointer;" onclick="state.worldTravel.euZoneFilter='eu_eur';window.FinHubWorldTravel.render()">
                <rect x="84" y="168" width="74" height="34" rx="5" fill="#D12B20" opacity="0.92" />
                <text x="121" y="183" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">非申根 2国</text>
                <text x="121" y="196" text-anchor="middle" font-size="9.5" fill="#FFE6E4">爱尔兰/塞浦路斯</text>
              </g>
              <g style="cursor:pointer;" onclick="state.worldTravel.euZoneFilter='none';window.FinHubWorldTravel.render()">
                <rect x="308" y="246" width="96" height="34" rx="5" fill="#6E655B" opacity="0.92" />
                <text x="356" y="261" text-anchor="middle" font-size="10" font-weight="700" fill="#fff">三圈皆非 4国</text>
                <text x="356" y="274" text-anchor="middle" font-size="9" fill="#F2EFE9">英国/塞/波黑/土</text>
              </g>
            </svg>
            <div style="display:flex;gap:4px;flex-wrap:wrap;justify-content:center;margin-top:6px;">
              <button class="btn-mini" style="${selZ === "all" ? "background:var(--border-strong);color:var(--bg-card);font-weight:700;" : ""}" onclick="state.worldTravel.euZoneFilter='all';window.FinHubWorldTravel.render()">显示全部5区</button>
              ${zones.map((z) => `<button class="btn-mini" style="${selZ === z.id ? `background:${z.color};color:#fff;border-color:${z.color};font-weight:700;` : ""}" onclick="state.worldTravel.euZoneFilter='${z.id}';window.FinHubWorldTravel.render()">${esc(z.short)}</button>`).join("")}
            </div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${showZones.map((z) => `
              <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-left:4px solid ${z.color};border-radius:6px;padding:10px 12px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
                  <strong style="font-size:13.5px;color:${z.color};">${esc(z.title)}</strong>
                  <span class="mono" style="font-size:11px;font-weight:700;padding:1px 7px;border-radius:3px;background:${z.bg};color:${z.color};">${z.count} 国</span>
                </div>
                <div style="font-size:11.5px;color:var(--ink-secondary);margin-bottom:6px;line-height:1.45;">${esc(z.rule)}</div>
                <div style="display:flex;flex-wrap:wrap;gap:5px;">
                  ${(z.countries || []).map((cn) => `<span class="mono" style="font-size:10.5px;padding:2px 7px;border-radius:3px;background:var(--bg-card);border:1px solid var(--border-hairline);color:var(--ink-primary);">${esc(cn)}</span>`).join("")}
                </div>
              </div>
            `).join("")}
          </div>
        </div>
        <div style="background:var(--accent-gold-soft);border:1px solid var(--accent-gold);border-radius:6px;padding:10px 13px;">
          <strong style="font-size:13px;color:var(--accent-gold-text);display:block;margin-bottom:5px;">⚠ 赴欧旅客必读：4 大签证 / 退税 / 刷卡避坑铁律</strong>
          ${(ec.pitfalls || []).map((pf) => `<div style="font-size:11.5px;color:var(--ink-primary);line-height:1.6;margin-top:2px;">${esc(pf)}</div>`).join("")}
        </div>
      `;
    }

    return `
      <div class="wt-subbar">
        <div class="wt-subtabs">
          <button class="wt-subtab-btn ${sub === "visa" ? "active" : ""}" onclick="window.FinHubWorldTravel.setEntrySub('visa')">🛂 全球签证实战 (32国)</button>
          <button class="wt-subtab-btn ${sub === "china_bi" ? "active" : ""}" onclick="window.FinHubWorldTravel.setEntrySub('china_bi')">🇨🇳 中国出入境双向游</button>
          <button class="wt-subtab-btn ${sub === "eu_circles" ? "active" : ""}" onclick="window.FinHubWorldTravel.setEntrySub('eu_circles')">🇪🇺 欧洲三圈交集 (欧盟×申根×欧元)</button>
        </div>
        <button class="btn-mini" style="background:#24486E;color:#fff;border-color:#24486E;font-weight:700;" onclick="window.FinHubWorldTravel.openCreatorStudio('macro_topic','${sub}')">🎨 导出当前专题海报</button>
      </div>
      ${content}
    `;
  }

  function renderRankingsDomain(ds, wt) {
    const sub = atlasState.rankSub;
    let content = "";
    if (sub === "top10") {
      const list = ds.top10Inbound || [];
      const tiers = [
        { name: "亿级独一档", items: list.slice(0, 1) },
        { name: "九千万与七千万", items: list.slice(1, 3) },
        { name: "六千万到四千五", items: list.slice(3, 6) },
        { name: "四千万四国贴身", items: list.slice(6, 10) }
      ];
      content = `
        <div style="text-align:center;margin-bottom:14px;">
          <div class="serif" style="font-size:22px;font-weight:800;letter-spacing:0.02em;">接待国际游客<span style="color:#D12B20;">最多的十国</span></div>
          <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:3px;">法国一年 1.02 亿人次（日本的 2.8 倍）· 美国以 2,150 亿美元稳居旅游收入全球第一</div>
          <div class="mono" style="font-size:10.5px;color:var(--ink-muted);margin-top:2px;">口径：UN Tourism 国际入境过夜旅客人次（全球合计 ${ds.meta?.globalArrivalsBn || 1.47} 亿人次）</div>
        </div>
        ${tiers.map((tr) => `
          <div style="margin-bottom:12px;">
            <div style="display:flex;align-items:center;gap:8px;margin-bottom:7px;">
              <span style="background:#D12B20;color:#fff;font-size:11px;font-weight:700;padding:2px 10px;border-radius:2px;transform:skewX(-10deg);display:inline-block;"><span style="display:inline-block;transform:skewX(10deg);">${tr.name}</span></span>
              <div style="flex:1;height:1px;background:var(--border-hairline);"></div>
            </div>
            <div style="display:flex;justify-content:center;gap:10px;flex-wrap:wrap;">
              ${tr.items.map((it) => `
                <div style="flex:0 1 ${tr.items.length === 1 ? "260px" : (tr.items.length === 2 ? "230px" : "205px")};background:var(--bg-canvas);border:1px solid var(--border-hairline);border-radius:6px;padding:10px 12px;text-align:center;">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                    <span class="mono" style="background:#D12B20;color:#fff;font-size:11px;font-weight:700;padding:1px 7px;border-radius:3px;">#${it.rank}${it.rank === 1 ? " 👑" : ""}</span>
                    <span class="mono" style="font-size:10.5px;color:var(--ink-muted);">${it.code} · +${it.yoyPct}%</span>
                  </div>
                  <div style="font-size:16px;font-weight:800;margin-bottom:2px;">${esc(it.zh)} <span class="mono" style="color:#D12B20;">${esc(it.arrivalsLabel)}</span></div>
                  <div style="font-size:11.5px;color:var(--ink-secondary);margin-bottom:5px;">${esc(it.note)}</div>
                  <div class="mono" style="font-size:10.5px;color:var(--ink-muted);border-top:1px dashed var(--border-hairline);padding-top:5px;">收入 $${it.receiptsBn}B · 人均 $${it.perCapitaUsd}</div>
                  <div style="font-size:10px;color:var(--ink-muted);margin-top:2px;">${esc(it.icon)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        `).join("")}
      `;
    } else if (sub === "records") {
      const uf = wt.unescoFilter || "all";
      const uList = (ds.unescoTop10 || []).slice().sort((a, b) => {
        if (uf === "cultural") return b.cultural - a.cultural;
        if (uf === "natural") return b.natural - a.natural;
        if (uf === "mixed") return b.mixed - a.mixed;
        return b.total - a.total;
      });
      content = `
        <div style="margin-bottom:14px;">
          <strong style="font-size:13.5px;display:block;margin-bottom:8px;">🏆 世界旅游之最 · 10 大极致奇观</strong>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(215px,1fr));gap:8px;">
            ${(ds.worldRecords || []).map((r) => `
              <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-top:3px solid #B8862D;border-radius:5px;padding:9px 11px;">
                <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--ink-muted);"><span>${esc(r.title)}</span><span style="color:#B64336;font-weight:700;">${esc(r.cat)}</span></div>
                <div style="font-size:14px;font-weight:700;margin-top:3px;">${esc(r.name)}</div>
                <div class="mono" style="font-size:12px;font-weight:700;color:#24486E;margin-top:2px;">${esc(r.metric)} · ${esc(r.loc)}</div>
                <div style="font-size:11px;color:var(--ink-secondary);margin-top:4px;line-height:1.45;">💡 ${esc(r.tip)}</div>
              </div>
            `).join("")}
          </div>
        </div>
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
            <strong style="font-size:13.5px;">🏛 UNESCO 全球世界文化遗产 Top 10 强国</strong>
            <div style="display:flex;gap:4px;">
              ${[["all", "按总数"], ["cultural", "文化遗产"], ["natural", "自然遗产"], ["mixed", "双遗产"]].map(([k, l]) => `
                <button class="btn-mini" style="${uf === k ? "background:var(--border-strong);color:var(--bg-card);font-weight:700;" : ""}" onclick="state.worldTravel.unescoFilter='${k}';window.FinHubWorldTravel.render()">${l}</button>
              `).join("")}
            </div>
          </div>
          <div style="overflow-x:auto;">
            <table class="data-table">
              <thead><tr><th>排名</th><th>国家</th><th style="text-align:right;">总计</th><th style="text-align:right;">文化</th><th style="text-align:right;">自然</th><th style="text-align:right;">双遗产</th><th>代表性世界遗产地标</th><th>最佳季</th></tr></thead>
              <tbody>
                ${uList.map((u, idx) => `
                  <tr>
                    <td class="mono" style="font-weight:700;">#${idx + 1}</td>
                    <td><strong>${esc(u.zh)}</strong> <span class="mono" style="font-size:10px;color:var(--ink-muted);">${esc(u.code)}</span></td>
                    <td class="mono" style="text-align:right;font-weight:800;color:#D12B20;">${u.total} 项</td>
                    <td class="mono" style="text-align:right;">${u.cultural}</td>
                    <td class="mono" style="text-align:right;color:#2E6B5E;font-weight:700;">${u.natural}</td>
                    <td class="mono" style="text-align:right;">${u.mixed}</td>
                    <td style="font-size:11.5px;color:var(--ink-secondary);">${esc(u.landmarks)}</td>
                    <td class="mono" style="font-size:11px;color:var(--ink-muted);">${esc(u.season)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else {
      content = `
        <div style="background:linear-gradient(90deg,rgba(228,3,3,0.08),rgba(255,140,0,0.08),rgba(255,237,0,0.08),rgba(0,128,38,0.08),rgba(36,64,142,0.08),rgba(115,41,130,0.08));border:1px solid var(--border-hairline);border-radius:6px;padding:10px 13px;margin-bottom:12px;font-size:12px;line-height:1.55;">
          <strong>🏳️‍🌈 全球多元友好旅行与骄傲月指南：</strong>基于 Spartacus Gay Travel Index 与 Equaldex 公开平权/安全指标整理，覆盖全球 Top 12 高安全包容目的地及全年 9 大标志性 Pride 大游行时间表。
        </div>
        <div style="margin-bottom:14px;">
          <strong style="font-size:13.5px;display:block;margin-bottom:8px;">🌍 全球 LGBTQ+ 友好国家 / 地区 Top 12</strong>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;">
            ${(ds.lgbtqFriendly || []).map((g) => `
              <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-left:3px solid #6D28D9;border-radius:5px;padding:9px 11px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="font-size:14px;">#${g.rank} ${esc(g.zh)}</strong>
                  <span class="mono" style="font-size:11px;font-weight:700;padding:1px 6px;border-radius:3px;background:rgba(46,107,94,0.12);color:#2E6B5E;">友好 ${g.score}分 · 安全:${esc(g.safety)}</span>
                </div>
                <div style="font-size:11px;color:#24486E;font-weight:600;margin-top:4px;">⚖ ${esc(g.legal)}</div>
                <div style="font-size:11px;color:var(--ink-secondary);margin-top:3px;">📍 地标街区：${esc(g.hub)}</div>
                <div style="font-size:11px;color:var(--ink-muted);margin-top:3px;">${esc(g.note)}</div>
              </div>
            `).join("")}
          </div>
        </div>
        <div>
          <strong style="font-size:13.5px;display:block;margin-bottom:8px;">🎉 全年全球骄傲月（Pride Month）大游行日历</strong>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;">
            ${(ds.prideCalendar || []).map((p) => `
              <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-radius:5px;padding:9px 11px;">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
                  <span class="mono" style="background:#B64336;color:#fff;font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:3px;">${esc(p.month)} · ${esc(p.city)}</span>
                  <span class="mono" style="font-size:10.5px;color:var(--ink-muted);">${esc(p.scale)}</span>
                </div>
                <strong style="font-size:12.5px;">${esc(p.event)}</strong>
                <div style="font-size:11px;color:var(--ink-secondary);margin-top:3px;line-height:1.45;">${esc(p.highlight)}</div>
              </div>
            `).join("")}
          </div>
        </div>
      `;
    }

    return `
      <div class="wt-subbar">
        <div class="wt-subtabs">
          <button class="wt-subtab-btn ${sub === "top10" ? "active" : ""}" onclick="window.FinHubWorldTravel.setRankSub('top10')">🌍 全球入境 Top 10</button>
          <button class="wt-subtab-btn ${sub === "records" ? "active" : ""}" onclick="window.FinHubWorldTravel.setRankSub('records')">🏆 世界之最 & UNESCO 遗产</button>
          <button class="wt-subtab-btn ${sub === "lgbtq" ? "active" : ""}" onclick="window.FinHubWorldTravel.setRankSub('lgbtq')">🏳️‍🌈 多元友好 & 骄傲月日历</button>
        </div>
        <button class="btn-mini" style="background:#24486E;color:#fff;border-color:#24486E;font-weight:700;" onclick="window.FinHubWorldTravel.openCreatorStudio('macro_topic','${sub === "records" ? "unesco" : sub}')">🎨 导出当前榜单海报</button>
      </div>
      ${content}
    `;
  }

  function renderHotelsDomain(ds, wt) {
    const hs = wt.hotelSort || "rooms";
    const hList = (ds.top10Hotels || []).slice().sort((a, b) =>
      hs === "rev" ? b.revBn - a.revBn : (hs === "hotels" ? b.hotels - a.hotels : b.rooms10k - a.rooms10k)
    );
    return `
      <div class="wt-subbar">
        <div>
          <strong style="font-size:14px;">🏨 世界十大酒店集团商业全景（客房 · 营收 · 区域分布 · 品牌矩阵）</strong>
          <div style="font-size:11px;color:var(--ink-muted);">点击上市代码可直接跳转 FinHub「我的持仓与个股投研」查看实时行情</div>
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          ${[["rooms", "按客房规模"], ["rev", "按年营收"], ["hotels", "按门店总数"]].map(([k, l]) => `
            <button class="btn-mini" style="${hs === k ? "background:var(--border-strong);color:var(--bg-card);font-weight:700;" : ""}" onclick="state.worldTravel.hotelSort='${k}';window.FinHubWorldTravel.render()">${l}</button>
          `).join("")}
          <button class="btn-mini" style="background:#24486E;color:#fff;border-color:#24486E;font-weight:700;" onclick="window.FinHubWorldTravel.openCreatorStudio('macro_topic','hotels')">🎨 酒店榜海报</button>
        </div>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${hList.map((h, i) => `
          <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-radius:6px;padding:10px 12px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:6px;">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span class="mono" style="background:${i < 3 ? "#B64336" : "#24486E"};color:#fff;font-size:11px;font-weight:700;padding:2px 7px;border-radius:3px;">#${i + 1}</span>
                <strong style="font-size:15px;">${esc(h.zh)}</strong>
                <span class="mono" style="font-size:11px;color:var(--ink-muted);">${esc(h.en)} · ${esc(h.hq)}</span>
                <button class="btn-mini mono" style="font-size:10.5px;color:#24486E;border-color:#24486E;font-weight:700;" onclick="jumpHotelTickerToMyStocks('${esc(h.ticker)}','${esc(h.zh)}')">📈 ${esc(h.ticker)}</button>
              </div>
              <div class="mono" style="display:flex;gap:12px;font-size:12px;flex-wrap:wrap;">
                <span>客房 <strong style="color:#D12B20;">${h.rooms10k}万间</strong></span>
                <span>门店 <strong>${h.hotels.toLocaleString()}家</strong></span>
                <span>年营收 <strong style="color:#2E6B5E;">$${h.revBn}B</strong></span>
                <span>市值 <strong>$${h.mcapBn}B</strong></span>
              </div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1.6fr;gap:10px;align-items:center;">
              <div>
                <div style="font-size:10.5px;color:var(--ink-muted);margin-bottom:3px;">全球客房区域分布（北美/欧洲/大中华/亚太其他）</div>
                <div style="height:8px;border-radius:4px;overflow:hidden;display:flex;background:var(--bg-subtle);margin-bottom:3px;">
                  <div style="width:${h.reg.na}%;background:#24486E;"></div>
                  <div style="width:${h.reg.eu}%;background:#B8862D;"></div>
                  <div style="width:${h.reg.cn}%;background:#B64336;"></div>
                  <div style="width:${h.reg.apac}%;background:#2E6B5E;"></div>
                </div>
                <div class="mono" style="font-size:10px;color:var(--ink-muted);display:flex;gap:8px;flex-wrap:wrap;">
                  <span>■北美${h.reg.na}%</span><span>■欧洲${h.reg.eu}%</span><span>■大中华${h.reg.cn}%</span><span>■亚太${h.reg.apac}%</span>
                </div>
              </div>
              <div style="font-size:11px;line-height:1.55;color:var(--ink-secondary);">
                <div><strong>奢华：</strong>${esc(h.luxury)} ｜ <strong>高端：</strong>${esc(h.upscale)}</div>
                <div><strong>中端：</strong>${esc(h.mid)}</div>
                <div style="color:var(--accent-gold-text);margin-top:2px;">💳 ${esc(h.loyalty)}</div>
              </div>
            </div>
          </div>
        `).join("")}
      </div>
    `;
  }

  function render() {
    const root = document.getElementById("world-travel-root");
    if (!root) return;
    const g = getGlobalState();
    const wt = g?.worldTravel || {};
    const ds = wt.data;

    if (!atlasState.destLoaded || !ds) {
      ensureDataLoaded();
      root.innerHTML = `<div style="padding:28px;text-align:center;color:var(--ink-muted);">正在加载全球 100 城旅行档案与出行全景数据...</div>`;
      return;
    }

    ensureSaunaAuthListener();
    const showSaunaAdmin = isSaunaAdminAllowed();
    if (atlasState.domain === "sauna" && !showSaunaAdmin) {
      atlasState.domain = "atlas";
    }

    syncLegacyTabForStage();

    // Preserve search input cursor focus if user is actively typing
    const activeEl = document.activeElement;
    const keepSearchFocus = activeEl && activeEl.id === "wt-atlas-search-inp";
    const selStart = keepSearchFocus ? activeEl.selectionStart : null;

    let domainBody = "";
    if (atlasState.domain === "atlas") domainBody = renderAtlasDomain(ds);
    else if (atlasState.domain === "entry") domainBody = renderEntryDomain(ds, wt);
    else if (atlasState.domain === "rankings") domainBody = renderRankingsDomain(ds, wt);
    else if (atlasState.domain === "sauna" && showSaunaAdmin) {
      domainBody = (window.FinHubTravelSauna && typeof window.FinHubTravelSauna.render === "function")
        ? window.FinHubTravelSauna.render()
        : `<div class="wt-sauna-locked">正在初始化管理员三温暖地图模块...</div>`;
    } else domainBody = renderHotelsDomain(ds, wt);

    const stageSkins = window.WT_STAGE_SKINS || {
      paper: { id: "paper", label: "纸雕暖白" },
      ink: { id: "ink", label: "水墨青黛" },
      twilight: { id: "twilight", label: "暮色流金" }
    };

    const blindPick = wt.blindBoxPick;

    root.innerHTML = `
      <div class="wt-shell">
        <div class="wt-domain-bar ${showSaunaAdmin ? "wt-domain-bar-admin" : ""}">
          <button class="wt-domain-btn ${atlasState.domain === "atlas" ? "active" : ""}" onclick="window.FinHubWorldTravel.setDomain('atlas')">
            <span class="wt-d-title">🧭 精选目的地与城市档案</span>
            <span class="wt-d-sub">2026(20城) · 2027(20城) · ${atlasState.destinations.length || 100}城检索与三档攻略</span>
          </button>
          <button class="wt-domain-btn ${atlasState.domain === "entry" ? "active" : ""}" onclick="window.FinHubWorldTravel.setDomain('entry')">
            <span class="wt-d-title">🛂 出入境与行前工具</span>
            <span class="wt-d-sub">32国签证实战 · 中外双向游 · 欧洲三圈交集</span>
          </button>
          <button class="wt-domain-btn ${atlasState.domain === "rankings" ? "active" : ""}" onclick="window.FinHubWorldTravel.setDomain('rankings')">
            <span class="wt-d-title">🏆 全球榜单与世界之最</span>
            <span class="wt-d-sub">入境Top10 · 世界奇观与UNESCO · 多元友好</span>
          </button>
          <button class="wt-domain-btn ${atlasState.domain === "hotels" ? "active" : ""}" onclick="window.FinHubWorldTravel.setDomain('hotels')">
            <span class="wt-d-title">🏨 酒店商业生态</span>
            <span class="wt-d-sub">世界十大酒店集团 · 会员体系 · 直连个股投研</span>
          </button>
          ${showSaunaAdmin ? `
            <button class="wt-domain-btn wt-domain-btn-admin ${atlasState.domain === "sauna" ? "active" : ""}" onclick="window.FinHubWorldTravel.setDomain('sauna')">
              <span class="wt-d-title">🔒 全球三温暖地图 <span class="wt-sauna-tab-badge">ADMIN</span></span>
              <span class="wt-d-sub">世界海外版 · 中国(港澳台/大陆分色) · 私有KV</span>
            </button>
          ` : ""}
        </div>

        <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-radius:7px;padding:7px 11px;">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong style="font-size:12px;">🎭 3D 纸雕剧场 & ${atlasState.destinations.length || 100}城盲盒</strong>
              ${blindPick ? `
                <span class="wt-meta-pill" style="border-color:#D97706;color:var(--ink-primary);">
                  🎫 已抽中：<strong>${esc(blindPick.name)}</strong> (${esc(blindPick.budget)})
                  ${blindPick.id ? `<a href="javascript:void(0)" style="margin-left:5px;color:#B64336;font-weight:700;" onclick="window.FinHubWorldTravel.selectCity('${esc(blindPick.id)}')">直达档案 →</a>` : ""}
                </span>
              ` : `<span style="font-size:11px;color:var(--ink-muted);">折叠态默认不占屏，可随时展开体验 3D 纸雕互动与视频导出</span>`}
            </div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${!atlasState.stageCollapsed ? Object.values(stageSkins).map((s) => `
                <button class="btn-mini" style="padding:2px 7px;font-size:11px;${wt.stageSkin === s.id ? "background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" : ""}" onclick="state.worldTravel.stageSkin='${s.id}';window.FinHubWorldTravel.render()">${esc(s.label)}</button>
              `).join("") : ""}
              <button class="btn-mini" style="background:#D97706;color:#fff;border-color:#D97706;font-weight:700;" onclick="window.FinHubWorldTravel.spinBlindBox40()">🎲 抽盲盒</button>
              ${!atlasState.stageCollapsed ? `
                <button class="btn-mini" onclick="exportWorldTravelStagePng()">⬇ 存纸雕图</button>
                <button class="btn-mini" style="background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" onclick="exportWorldTravelStageVideo()">🎬 纸雕视频</button>
              ` : ""}
              <button class="btn-mini" onclick="window.FinHubWorldTravel.toggleStage()">${atlasState.stageCollapsed ? "展开3D剧场 ▾" : "收起 ▴"}</button>
            </div>
          </div>
          ${!atlasState.stageCollapsed ? `
            <div style="position:relative;border-radius:6px;overflow:hidden;border:1px solid var(--border-hairline);cursor:grab;margin-top:8px;">
              <canvas id="wt-papercut-canvas" style="width:100%;height:auto;display:block;"
                onmousemove="const r=this.getBoundingClientRect();state.worldTravel.stageTiltX=((event.clientX-r.left)/r.width-0.5)*2;state.worldTravel.stageTiltY=((event.clientY-r.top)/r.height-0.5)*2;if(!state.worldTravel.stagePlaying&&typeof startWorldTravelStageLoop==='function')startWorldTravelStageLoop();"
                onmouseleave="state.worldTravel.stageTiltX=0;state.worldTravel.stageTiltY=0;if(!state.worldTravel.stagePlaying&&typeof startWorldTravelStageLoop==='function')startWorldTravelStageLoop();"></canvas>
            </div>
          ` : ""}
        </div>

        ${domainBody}

        <div class="mono" style="font-size:10.5px;color:var(--ink-muted);margin-top:4px;padding-top:8px;border-top:1px dashed var(--border-hairline);display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
          <span>数据来源：${esc(atlasState.destMeta?.sources || ds.meta?.sources || "")}</span>
          <span>DAVYLAB · 全球旅行档案与博主素材中枢</span>
        </div>
      </div>
    `;

    if (!atlasState.stageCollapsed && typeof window.startWorldTravelStageLoop === "function") {
      window.startWorldTravelStageLoop();
    }

    if (typeof document !== "undefined" && typeof document.getElementById === "function") {
      const searchInp = document.getElementById("wt-atlas-search-inp");
      if (searchInp && typeof searchInp.addEventListener === "function") {
        searchInp.addEventListener("compositionstart", () => {
          isSearchComposing = true;
        });
        searchInp.addEventListener("compositionend", (e) => {
          isSearchComposing = false;
          atlasState.query = String((e && e.target ? e.target.value : searchInp.value) || "");
          updateAtlasResultsOnly();
        });
      }
      if (keepSearchFocus && searchInp) {
        searchInp.focus();
        if (typeof selStart === "number") searchInp.setSelectionRange(selStart, selStart);
      }
    }
  }

  function setDomain(dom) {
    if (dom === "sauna" && !isSaunaAdminAllowed()) {
      toast("仅限管理员模式访问全球三温暖地图");
      return;
    }
    atlasState.domain = dom;
    render();
  }

  function setAtlasSub(sub) {
    atlasState.domain = "atlas";
    atlasState.atlasSub = sub;
    if (sub !== "all") atlasState.query = "";
    render();
  }

  function setEntrySub(sub) {
    atlasState.domain = "entry";
    atlasState.entrySub = sub;
    render();
  }

  function setRankSub(sub) {
    atlasState.domain = "rankings";
    atlasState.rankSub = sub;
    render();
  }

  function onSearchComposition(composing, val) {
    isSearchComposing = Boolean(composing);
    if (!isSearchComposing) {
      atlasState.query = String(val || "");
      updateAtlasResultsOnly();
    }
  }

  function onSearchInput(val, evt) {
    if (isSearchComposing || (evt && evt.isComposing)) return;
    atlasState.query = String(val || "");
    updateAtlasResultsOnly();
  }

  function applySearchKeyword(val) {
    isSearchComposing = false;
    atlasState.query = String(val || "");
    const inp = document.getElementById("wt-atlas-search-inp");
    if (inp) inp.value = atlasState.query;
    updateAtlasResultsOnly();
  }

  function toggleDestList(collapsed) {
    atlasState.destListCollapsed = typeof collapsed === "boolean" ? collapsed : !atlasState.destListCollapsed;
    updateAtlasResultsOnly();
  }

  function expandAll100() {
    atlasState.atlasSub = "all";
    atlasState.destListCollapsed = false;
    render();
  }

  function setFilter(key, val) {
    atlasState[key] = val;
    if (val !== "all") {
      atlasState.atlasSub = "all";
      atlasState.destListCollapsed = false;
    }
    render();
  }

  function resetFilters() {
    isSearchComposing = false;
    atlasState.query = "";
    atlasState.continent = "all";
    atlasState.theme = "all";
    atlasState.budgetBand = "all";
    atlasState.visaFilter = "all";
    atlasState.destListCollapsed = true;
    render();
  }

  function selectCity(id) {
    const d = findDestinationById(id);
    if (!d) return;
    atlasState.domain = "atlas";
    atlasState.selectedId = id;
    render();
    setTimeout(() => {
      const el = document.getElementById("wt-active-dossier");
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 30);
  }

  function closeCity() {
    atlasState.selectedId = null;
    render();
  }

  function setGuideMode(mode) {
    atlasState.guideMode = mode;
    render();
  }

  function addToPk(id) {
    const d = findDestinationById(id);
    if (!d) return;
    if (atlasState.pkIds[0] === id) {
      toast(`${d.city} 已在 PK 左侧，请再选另一座城市`);
      return;
    }
    atlasState.pkIds = [atlasState.pkIds[1] || atlasState.pkIds[0], id];
    if (atlasState.pkIds[0] === atlasState.pkIds[1]) {
      const other = atlasState.destinations.find((x) => x.id !== id);
      if (other) atlasState.pkIds[0] = other.id;
    }
    render();
    toast(`已加入双城 PK：${findDestinationById(atlasState.pkIds[0])?.city} VS ${d.city}`);
  }

  function spinBlindBox40() {
    const pool = atlasState.destinations.length ? atlasState.destinations : [];
    if (!pool.length) return;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    const g = getGlobalState();
    if (g && g.worldTravel) {
      g.worldTravel.blindBoxPick = {
        id: pick.id,
        name: `${pick.country} · ${pick.city}`,
        budget: pick.budgetMid,
        months: pick.bestMonths,
        reason: pick.headline
      };
      g.worldTravel.blindBoxBurst = 1.0;
      g.worldTravel.stagePlaying = true;
    }
    atlasState.selectedId = pick.id;
    atlasState.domain = "atlas";
    render();
    const badge = pick.listGroup === "2026" || pick.listGroup === "2027" ? `${pick.listGroup} #${pick.rank}` : pick.continent;
    toast(`🎲 ${pool.length}城盲盒抽中：${pick.country}·${pick.city}（${badge} · 参考 ${pick.budgetMid}）`);
  }

  function toggleStage() {
    atlasState.stageCollapsed = !atlasState.stageCollapsed;
    render();
  }

  function jumpToVisa(countryName) {
    const g = getGlobalState();
    if (g && g.worldTravel) {
      g.worldTravel.visaQuery = countryName;
      g.worldTravel.visaFilter = "all";
      g.worldTravel.visaRegion = "all";
    }
    atlasState.domain = "entry";
    atlasState.entrySub = "visa";
    render();
  }

  function setPlanField(key, val) {
    atlasState[key] = val;
    render();
  }

  function setPlanInterestsQuiet(val) {
    atlasState.planInterests = String(val || "");
  }

  function toggleKeyBox() {
    atlasState.showKeyBox = !atlasState.showKeyBox;
    render();
  }

  function setDeepSeekKey(val) {
    atlasState.customDeepSeekKey = String(val || "").trim();
    try {
      if (atlasState.customDeepSeekKey) sessionStorage.setItem("finhub_ds_key", atlasState.customDeepSeekKey);
      else sessionStorage.removeItem("finhub_ds_key");
    } catch (_) {}
  }

  function getActiveAiPlan(cityId, opts = null) {
    const id = cityId || atlasState.selectedId;
    if (!id) return null;
    const pDate = opts?.planDate || atlasState.planDate;
    const pDays = opts?.days != null ? Number(opts.days) : atlasState.planDays;
    const pTier = opts?.budgetTier || atlasState.planTier;
    const exactKey = `${id}|${pDate}|${pDays}|${pTier}`;
    if (atlasState.aiPlansByKey[exactKey]) return atlasState.aiPlansByKey[exactKey];
    return null;
  }

  async function generateAiSeasonalPlan(cityId) {
    const d = findDestinationById(cityId);
    if (!d || atlasState.aiPlanning) return;
    atlasState.aiPlanning = true;
    render();
    const tzName = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Shanghai"; } catch (_) { return "Asia/Shanghai"; } })();
    try {
      const res = await fetch("/api/travel/ai-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          destinationId: d.id,
          city: d.city,
          country: d.country,
          planDate: atlasState.planDate,
          timezone: tzName,
          days: atlasState.planDays,
          budgetTier: atlasState.planTier,
          party: atlasState.planParty,
          interests: atlasState.planInterests,
          customApiKey: atlasState.customDeepSeekKey || "",
          destinationContext: d
        })
      });
      const json = await res.json();
      if (json && json.ok && json.data) {
        const key = `${d.id}|${atlasState.planDate}|${atlasState.planDays}|${atlasState.planTier}`;
        atlasState.aiPlansByKey[key] = json.data;
        if (json.data.engine === "deepseek") {
          toast(`✅ DeepSeek 已完成 ${d.city}（${atlasState.planDate}）当季线路规划！`);
        } else {
          toast(`已按 ${atlasState.planDate} 时令规则生成定制路线（配置 DEEPSEEK_API_KEY 可启用 DeepSeek 深度模型）`);
        }
      } else {
        toast(`规划失败：${json?.error || "请稍后重试"}`);
      }
    } catch (e) {
      toast(`网络异常：${e.message || "无法连接规划接口"}`);
    } finally {
      atlasState.aiPlanning = false;
      render();
    }
  }

  function openCreatorStudio(mode = "city_dossier", primaryId = null, secondaryId = null) {
      if (window.FinHubTravelStudio && typeof window.FinHubTravelStudio.open === "function") {
        const defaultCityId = atlasState.selectedId || atlasState.destinations[0]?.id || "jp-kanazawa";
        const targetCityId = mode === "ranking_top20" || mode === "macro_topic" ? defaultCityId : (primaryId || defaultCityId);
        const exactPlan = getActiveAiPlan(targetCityId) || (mode === "ai_plan" ? buildLocalSeasonalPreview(targetCityId) : null);
        window.FinHubTravelStudio.open({
          mode,
          cityId: targetCityId,
          pkCityB: secondaryId || atlasState.pkIds[1] || "jp-setouchi",
          rankYear: mode === "ranking_top20" ? (primaryId === "2027" ? "2027" : "2026") : (atlasState.atlasSub === "2027" ? "2027" : "2026"),
          macroTopic: mode === "macro_topic" ? (primaryId || "top10") : "top10",
          aiPlan: exactPlan,
          planDate: atlasState.planDate,
          planDays: atlasState.planDays,
          planTier: atlasState.planTier
        });
      } else if (typeof window.openWorldTravelPoster === "function") {
        window.openWorldTravelPoster("pyramid_rank", true);
      }
    }

  window.FinHubWorldTravel = {
    init: () => ensureDataLoaded(),
    render,
    getState: () => atlasState,
    getDestinations: () => atlasState.destinations,
    findDestinationById,
    getClientSeasonalWarnings,
    isClientDateInBestMonths,
    buildLocalSeasonalPreview,
    getActiveAiPlan,
    setDomain,
    setAtlasSub,
    setEntrySub,
    setRankSub,
    onSearchComposition,
    onSearchInput,
    applySearchKeyword,
    toggleDestList,
    expandAll100,
    setFilter,
    resetFilters,
    selectCity,
    closeCity,
    setGuideMode,
    addToPk,
    spinBlindBox40,
    toggleStage,
    jumpToVisa,
    setPlanField,
    setPlanInterestsQuiet,
    toggleKeyBox,
    setDeepSeekKey,
    generateAiSeasonalPlan,
    openCreatorStudio
  };
})();
