// FinHub Seasonal Travel AI Planner API (/api/travel/ai-plan)
// Powered by DeepSeek API (deepseek-chat) with strict seasonal/date-aware guardrails
// and zero-failure local seasonal rule fallback.

const SEASONAL_RULES = {
  "cn-tengchong-dali": [
    {
      months: [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      checkDate: (m, day) => !(m === 11 && day >= 8) && !(m === 12 && day <= 6),
      avoid: "固东银杏村赏银杏",
      reason: "腾冲银杏最佳金黄期极短（仅约 11月10日–12月5日），当前计划日期银杏叶已落光或未黄，专程前往价值极低",
      replacement: "替换为：腾冲热海天然地热温泉 + 北海湿地冬日候鸟/草排 + 高黎贡山轻徒步 + 大理洱海生态廊道喂红嘴鸥（11–3月）"
    },
    {
      months: [7, 8],
      avoid: "户外长时间无雨具徒步",
      reason: "7–8月为滇西雨季，午后阵雨频繁且部分湿地泥泞",
      replacement: "优先安排和顺古镇博物馆、茶室咖啡、温泉泡汤与喜洲室内扎染体验"
    }
  ],
  "th-chiangmai-krabi": [
    {
      months: [3, 4],
      avoid: "清迈户外登素贴山/长时间古城骑行",
      reason: "每年 3–4 月泰北进入烧山农耕季，清迈 PM2.5 空气质量常处于极差水平",
      replacement: "强烈建议大幅压缩清迈停留，将重心移至空气洁净的甲米莱利海滩、兰塔岛或苏梅岛"
    },
    {
      months: [6, 7, 8, 9, 10],
      avoid: "甲米外海小船长距离跳岛",
      reason: "安达曼海西南季风期风浪大，部分外岛可能因海况临时封航",
      replacement: "优先在清迈深度咖啡馆与泰北厨艺体验，海岛端改为奥南近海泻湖与泳池度假"
    }
  ],
  "is-south-ring": [
    {
      months: [4, 5, 6, 7, 8, 9],
      avoid: "瓦特纳天然蓝冰洞 & 夜间追极光",
      reason: "4–10 月气温回升天然蓝冰洞融水关闭，且 5–8 月冰岛极昼无黑夜无法看到极光",
      replacement: "替换为：杰古沙龙冰河湖两栖船/皮划艇、内陆高地彩色火山徒步、迪霍拉里海崖看海鹦（Puffin）与午夜阳光"
    }
  ],
  "es-andalusia": [
    {
      months: [7, 8],
      avoid: "塞维利亚/科尔多瓦午间 12:00–17:00 暴走露天遗址",
      reason: "盛夏安达卢西亚内陆酷热常超 40–43°C，白天室外极易中暑",
      replacement: "改为清晨 8:30 首批进宫殿 + 午间博物馆/酒店泳池避暑 + 傍晚 20:00 后逛街吃 Tapas，或偏重马拉加海滨与内尔哈"
    }
  ],
  "jp-kanazawa": [
    {
      months: [1, 2, 5, 6, 7, 8, 9, 10, 12],
      checkDate: (m, day) => !(m === 3 && day >= 25) && !(m === 4 && day <= 20) && !(m === 11),
      avoid: "盲目追樱花或红叶打卡",
      reason: "金泽兼六园樱花仅 4 月上中旬、红叶仅 11 月；12–2 月冬季则为著名的「雪吊（Yukitsuri）」与松叶蟹肥美季",
      replacement: "冬季主打兼六园雪吊奇观 + 加能蟹/甜虾海鲜宴 + 山中温泉雪见泡汤；夏季主打 21 世纪美术馆冷气看展与东茶屋街宇治金时"
    }
  ],
  "cn-chengdu-western-sichuan": [
    {
      months: [12, 1, 2, 3],
      avoid: "高海拔无暖气野露营与盲目找秋季彩林",
      reason: "深冬川西彩林已落、部分垭口结冰暗冰风险高，普通两驱车不建议强闯高海拔野路",
      replacement: "替换为：川青铁路动车直达九寨沟看冬日蓝冰海子 + 成都大熊猫基地/三星堆/老茶馆火锅 + 毕棚沟/达古冰川赏雪"
    }
  ],
  "cn-xinjiang-yili-kashgar": [
    {
      months: [10, 11, 12, 1, 2, 3, 4, 5],
      avoid: "自驾独库公路与伊犁草原看花海",
      reason: "独库公路仅每年 6 月中旬–9 月底开放，冬春大雪封路且伊犁草原尚未返青",
      replacement: "12–3 月改走：赛里木湖冬日蓝冰气泡湖 + 禾木/阿勒泰世界级粉雪，或南疆喀什古城暖冬人文与帕米尔雪峰"
    }
  ],
  "no-tromso-lofoten": [
    {
      months: [5, 6, 7, 8],
      avoid: "追极光与冬季狗拉雪橇",
      reason: "北极圈夏季为午夜阳光极昼，天空永不黑无法观测极光且无积雪",
      replacement: "替换为：罗弗敦 Reinebringen 山脊午夜徒步、峡湾皮划艇、白沙滩海湾与观鸟出海"
    }
  ],
  "fi-lapland-helsinki": [
    {
      months: [5, 6, 7, 8, 9],
      avoid: "破冰船、雪地摩托与冬季极光玻璃屋",
      reason: "夏秋波罗的海无海冰、拉普兰无雪且 5–8 月极昼无极光",
      replacement: "替换为：赫尔辛基群岛跳岛 + 海滨木桑拿跳冰海 + 拉普兰森林采野莓与 9 月初秋红叶（Ruska）"
    }
  ],
  "om-muscat": [
    {
      months: [5, 6, 7, 8, 9],
      avoid: "白天瓦希巴沙漠徒步与午间峡谷暴晒",
      reason: "夏季阿曼低地气温常达 42–48°C 极其酷热",
      replacement: "替换为：海拔 2,000 米凉爽的绿山悬崖度假村避暑，或转向南阿曼塞拉莱（Salalah）7–8 月独有的季风绿洲雨季奇观"
    }
  ],
  "ae-dubai": [
    {
      months: [5, 6, 7, 8, 9],
      avoid: "白天老城步行街与午间沙漠户外活动",
      reason: "迪拜夏季室外常超 45°C，极易脱水",
      replacement: "全线切换至室内空调奇观：未来博物馆、阿布扎比海上卢浮宫、亚特兰蒂斯室内水族馆及日落后的夜间冲沙"
    }
  ],
  "eg-cairo-luxor": [
    {
      months: [6, 7, 8],
      avoid: "卢克索/阿斯旺午间 11:00–16:00 逛露天神庙",
      reason: "上埃及夏季午间高温常破 45°C",
      replacement: "神庙与帝王谷严格压缩在 06:00–10:00 清晨游览，午后全部安排大埃及博物馆冷气观展、游轮休整或红海潜水"
    }
  ],
  "tz-serengeti": [
    {
      months: [3, 4, 5],
      checkDate: (m, day) => (m === 3 && day >= 22) || m === 4 || m === 5,
      avoid: "盲目追北部马拉河渡河与偏远泥泞土路",
      reason: "3月下旬–5月为东非长雨季，角马群尚未北上马拉河且部分偏远路线易陷车",
      replacement: "主打塞伦盖蒂中心区 Seronera 与恩戈罗恩戈罗火山口常驻大型猫科与黑犀牛，并享淡季野奢营地大幅折扣"
    },
    {
      months: [1, 2, 3],
      checkDate: (m, day) => m === 1 || m === 2 || (m === 3 && day < 22),
      avoid: "专程飞北部马拉河蹲守角马渡河",
      reason: "1–3月中旬大迁徙主力集中在南部 Ndutu 草原产崽，北部河段几乎没有大迁徙群",
      replacement: "精准锁定南部 Ndutu 草原产崽季：目睹每日数千头角马新生儿与猎豹、狮群高频捕猎现场"
    }
  ],
  "ke-masaimara-nairobi": [
    {
      months: [4, 5],
      avoid: "押注马拉河百万角马渡河奇观",
      reason: "4–5月为肯尼亚长雨季且迁徙主力尚在坦桑尼亚境内（渡河高峰为 7–10月）",
      replacement: "改为追踪保护区全年常驻狮群、猎豹、花豹，结合内罗毕长颈鹿中心、大象孤儿院与安博塞利雪山象群"
    }
  ],
  "tz-dar-es-salaam": [
    {
      months: [4, 5],
      avoid: "无备选的全天露天跳岛行程",
      reason: "4–5月为达累斯萨拉姆长雨季，短时强阵雨频发、海况多变",
      replacement: "将室内国家博物馆、Tingatinga 艺术画廊与 Masaki 美食结合，选上午晴朗窗口短途乘船赴姆布迪亚岛"
    }
  ],
  "tz-zanzibar": [
    {
      months: [4, 5],
      avoid: "按干季预期安排连日风筝冲浪与出海",
      reason: "4–5月桑给巴尔为长雨季高峰，部分海滨精品度假村季节性歇业维护",
      replacement: "侧重石头城世界遗产建筑文化、香料庄园与室内斯瓦希里烹饪课，选雨隙前往北岸 Nungwi 游泳"
    }
  ],
  "mx-cancun-tulum": [
    {
      months: [6, 7, 8, 9, 10],
      avoid: "盲目预订东岸开放沙滩躺平或忽视飓风预警",
      reason: "5–9月加勒比海偶发大面积马尾藻（Sargassum）冲滩，8–10月为大西洋热带飓风多发期",
      replacement: "替换为：女人岛背风北滩（极少海藻）+ 尤卡坦地下水翡翠溶洞（Cenote 恒温澄澈不受藻类影响）+ 奇琴伊察/巴利亚多利德人文"
    }
  ],
  "bo-uyuni": [
    {
      months: [5, 6, 7, 8, 9, 10, 11],
      avoid: "期待整片盐原呈现积水“天空之镜”倒影",
      reason: "5–11月为玻利维亚高原旱季，乌尤尼盐沼干涸无水（大面积镜面仅限 1–3 月雨季）",
      replacement: "主打旱季限定王炸：登仙人掌鱼岛（雨季常积水关闭）+ 纯白六边形盐壳借位大片 + 3天南下红湖火烈鸟与绝美南半球银河"
    }
  ],
  "fr-provence-riviera": [
    {
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      checkDate: (m, day) => !((m === 6 && day >= 18) || (m === 7 && day <= 20)),
      avoid: "专程驱车瓦朗索勒打卡大片紫色薰衣草花海",
      reason: "普罗旺斯薰衣草盛花期极短（仅约 6月20日–7月18日），7月下旬即全面收割",
      replacement: "当季高价值主打：尼斯天使湾 + 埃兹悬崖植物园 + 摩纳哥 + 芒通柠檬小镇 + 韦尔东圣十字湖翡翠峡谷"
    }
  ],
  "jp-hokkaido": [
    {
      months: [12, 1, 2, 3],
      avoid: "前往富良野富田农场看薰衣草花海",
      reason: "冬季花田被厚雪覆盖（薰衣草仅限 7 月盛开）",
      replacement: "冬季限定王炸：二世谷/留寿都顶级香槟粉雪 + 登别/洞爷湖露天雪见温泉 + 小樽运河雪灯 + 旭山动物园企鹅散步"
    },
    {
      months: [6, 7, 8, 9],
      avoid: "计划冬季滑雪或破冰船体验",
      reason: "夏秋北海道无降雪且气候清凉宜人（18–25°C）",
      replacement: "夏秋王炸：7月富良野富田农场彩虹花海 + 美瑛青池拼布之路骑行 + 积丹半岛海胆美食"
    }
  ]
};

function jsonResp(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    }
  });
}

function parsePlanDate(dateStr) {
  const m = String(dateStr || "").trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  let y, mo, d;
  if (m) {
    y = Number(m[1]); mo = Number(m[2]); d = Number(m[3]);
  } else {
    const now = new Date(Date.now() + 8 * 3600 * 1000);
    y = now.getUTCFullYear(); mo = now.getUTCMonth() + 1; d = now.getUTCDate();
  }
  const dt = new Date(Date.UTC(y, mo - 1, d));
  const weekdays = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];
  const seasonZh = mo >= 3 && mo <= 5 ? "春季" : (mo >= 6 && mo <= 8 ? "夏季" : (mo >= 9 && mo <= 11 ? "秋季" : "冬季"));
  const phase = d <= 10 ? "上旬" : (d <= 20 ? "中旬" : "下旬");
  return {
    iso: `${y}-${String(mo).padStart(2, "0")}-${String(d).padStart(2, "0")}`,
    year: y,
    month: mo,
    day: d,
    weekday: weekdays[dt.getUTCDay()],
    seasonZh,
    monthPhase: `${mo}月${phase}`
  };
}

export function evaluateSeasonalWarnings(destId, dateInfo, destCtx = null) {
  const warnings = [];
  const rules = SEASONAL_RULES[destId] || [];
  for (const r of rules) {
    const monthHit = !r.months || r.months.includes(dateInfo.month);
    const customHit = typeof r.checkDate === "function" ? r.checkDate(dateInfo.month, dateInfo.day) : true;
    if (monthHit && customHit) {
      warnings.push({ avoid: r.avoid, reason: r.reason, replacement: r.replacement });
    }
  }
  // Generic check against bestMonths text if present
  if (!warnings.length && destCtx?.bestMonths && !destCtx.bestMonths.includes("全年")) {
    const m = dateInfo.month;
    const ranges = [...String(destCtx.bestMonths).matchAll(/(\d{1,2})\s*[–\-~至到]\s*(\d{1,2})/g)];
    const singles = [...String(destCtx.bestMonths).matchAll(/(?:^|[\/\s、,])(\d{1,2})月/g)];
    let inBest = false;
    for (const rg of ranges) {
      const a = Number(rg[1]), b = Number(rg[2]);
      if (a <= b ? (m >= a && m <= b) : (m >= a || m <= b)) inBest = true;
    }
    for (const sg of singles) {
      if (Number(sg[1]) === m) inBest = true;
    }
    if ((ranges.length || singles.length) && !inBest) {
      warnings.push({
        avoid: `按常规旺季（${destCtx.bestMonths}）照搬露天行程`,
        reason: `${dateInfo.monthPhase}不属于该目的地传统最佳季（${destCtx.bestMonths}），气候、花期或部分季节项目可能受限`,
        replacement: "优先放大室内博物馆、在地美食、温泉/酒庄/设计酒店体验，并预留天气弹性窗口"
      });
    }
  }
  return warnings;
}

function buildFallbackSeasonalPlan({ destId, city, country, dateInfo, days, budgetTier, party, interests, destCtx }) {
  const warnings = evaluateSeasonalWarnings(destId, dateInfo, destCtx);
  const tierLabels = { compact: "紧凑档（高性价比精算）", comfort: "宽松档（舒适品质游）", unlimited: "不设限档（顶奢私享）" };
  const tierObj = destCtx?.guides?.[budgetTier] || destCtx?.guides?.comfort || {};
  const mustDo = (destCtx?.profile?.highlights?.mustDo || []).filter((item) => {
    // Strip sights explicitly flagged by seasonal warnings (e.g. 银杏村)
    return !warnings.some((w) => {
      const key = w.avoid.replace(/赏|逛|游|盲目追|户外|白天/g, "").slice(0, 3);
      return key.length >= 2 && item.includes(key);
    });
  });
  const foods = destCtx?.profile?.highlights?.food || ["当地招牌菜", "街头特色小吃"];
  const nDays = Math.max(2, Math.min(10, Number(days) || 5));

  const dailyPlan = [];
  for (let i = 1; i <= nDays; i++) {
    const spotA = mustDo[(i - 1) % Math.max(1, mustDo.length)] || `${city}核心地标漫步`;
    const spotB = warnings[0] && i === 2
      ? warnings[0].replacement.replace(/^替换为：/, "").split("+")[0].trim()
      : (mustDo[i % Math.max(1, mustDo.length)] || `${city}文化街区与咖啡体验`);
    const foodPick = foods[(i - 1) % foods.length];
    dailyPlan.push({
      day: `D${i}`,
      title: i === 1 ? `抵达${city} · 城市初探与当季适应` : (i === nDays ? `慢享收官 · 伴手礼采购与返程` : `${dateInfo.monthPhase}当季精华 · ${spotA.slice(0, 14)}`),
      morning: i === 1 ? `抵达${city}办理入住（${tierObj.stay ? tierObj.stay.split("（")[0] : "核心区酒店"}），熟悉周边交通。` : `错峰游览「${spotA}」，避开团客高峰。`,
      afternoon: i === nDays ? `选购特色伴手礼（${(destCtx?.profile?.highlights?.souvenirs || ["当地特产"]).slice(0, 2).join("、")}），从容前往机场/车站。` : `顺路深入「${spotB}」，结合${dateInfo.monthPhase}气候节奏安排室内/暖阳体验。`,
      evening: `品尝地道「${foodPick}」，${tierObj.dining ? tierObj.dining.split("、")[0] : "选择本地高分口碑馆"}。`,
      paceTip: i === 2 && warnings[0] ? `已避开过季项「${warnings[0].avoid}」，改走当季高价值玩法。` : (tierObj.tip || "建议提前确认景点当月开放时间与预约要求。")
    });
  }

  return {
    engine: "seasonal_rules_fallback",
    model: "FinHub 时令规则引擎（配置 DEEPSEEK_API_KEY 后自动启用 DeepSeek 深度定制）",
    planDate: dateInfo.iso,
    seasonLabel: `${dateInfo.monthPhase} · ${dateInfo.seasonZh}（${dateInfo.weekday}出发）`,
    destination: `${country} · ${city}`,
    budgetTier,
    budgetTierLabel: tierLabels[budgetTier] || tierLabels.comfort,
    days: nDays,
    party: party || "自由行",
    seasonalFit: {
      score: warnings.length ? 7.8 : 9.2,
      verdict: warnings.length
        ? `${dateInfo.monthPhase}属于错峰/特定物候窗口，需主动避开过季景观并切换当季王牌玩法`
        : `${dateInfo.monthPhase}高度契合${city}黄金旅行窗口，气候与景观体验俱佳`,
      weather: destCtx?.profile?.environment?.climate || `请结合${dateInfo.month}月当地实时气温预报准备分层衣物`,
      packing: warnings.length
        ? `针对${dateInfo.monthPhase}气候备好防风保暖/防雨装备，以及${destCtx?.profile?.language?.tools || "离线地图与打车App"}`
        : `舒适步行鞋、防晒与昼夜温差外套，备好${destCtx?.profile?.transit?.rideHailing?.slice(0, 24) || "当地交通卡与网约车App"}`
    },
    seasonalWarnings: warnings,
    dailyPlan,
    budgetBreakdown: {
      total: tierObj.budget || destCtx?.budgetMid || "视出发地机票浮动",
      daily: tierObj.daily || "按所选档位动态配置",
      hotel: tierObj.stay || "建议入住交通枢纽或核心步行区",
      food: tierObj.dining || "结合本地口碑餐馆与特色小吃",
      transit: tierObj.transport || destCtx?.profile?.transit?.public || "公共交通 + 网约车结合",
      savingTip: tierObj.tip || "提前 3–4 周锁订核心门票与住宿可节省 20%+"
    },
    localTips: [
      destCtx?.profile?.safety?.tips || "出行注意随身财物安全并核实开放时间",
      `交通与打车：${destCtx?.profile?.transit?.rideHailing || "优先使用正规网约车平台"}`,
      `支付与语言：${destCtx?.profile?.spending?.payment || "准备双币卡与少量现金"}`
    ],
    bloggerHook: `${dateInfo.month}月去${city}别再照抄过季攻略！避开过季雷区，这份${nDays}天${tierLabels[budgetTier] || ""}真实动线直接抄作业。`,
    interests: interests || ""
  };
}

function buildDeepSeekPrompts({ city, country, dateInfo, days, budgetTier, party, interests, destCtx, preWarnings }) {
  const tierMap = {
    compact: "紧凑档（高性价比精算：青旅/精品连锁、公共交通为主、地道平价美食、巧用免费/早鸟）",
    comfort: "宽松档（舒适品质自由行：核心区四星/设计酒店、轻度打车/高铁、口碑餐厅+特色小团体验）",
    unlimited: "不设限档（顶奢私享定制：地标奢华/隐世酒店、专车/包船/直升机、米其林/私厨与稀缺 VIP 体验）"
  };

  const systemPrompt = [
    "你是一位拥有 15 年全球实地踩线经验的资深自由行规划师与权威旅行编辑。",
    "你的第一铁律是【真实时令优先、坚决杜绝反季节瞎推荐】：",
    "1. 必须严格根据用户给定的【精确出发日期（年-月-日）】判断目的地在该精确日期的真实气候、物候（花期/红叶/银杏/极光/蓝冰洞/雨季/烧山季/公路封路/景点休园）。",
    "2. 如果某个著名景点在用户出发日期已过季、未到季或体验大打折扣（例如12月下旬云南腾冲固东银杏村银杏早已落光，4-9月冰岛无蓝冰洞与极光，3-4月清迈烧山雾霾，冬季独库公路封路），你【严禁】把它排进 dailyPlan，必须在 seasonalWarnings 数组中明确指出「为何剔除该景点」以及「此时真正值得去的当季王牌替代项目」。",
    "3. 行程按真实地理位置顺路串联，不走回头路，贴合用户的预算档位、天数、同行人群与兴趣偏好。",
    "4. 仅输出合法的纯 JSON 对象（不要 Markdown 代码块、不要多余说明文字），严格遵循指定字段结构。"
  ].join("\n");

  const contextSummary = destCtx ? JSON.stringify({
    bestMonths: destCtx.bestMonths,
    visa: destCtx.visaBrief,
    climate: destCtx.profile?.environment?.climate,
    safetyTips: destCtx.profile?.safety?.tips,
    transit: destCtx.profile?.transit,
    highlights: destCtx.profile?.highlights,
    referenceTier: destCtx.guides?.[budgetTier]
  }) : "{}";

  const userPrompt = `请为以下自由行需求定制高度真实、符合精确出发日期时令的线路规划，返回严格 JSON：
- 目的地：${country} · ${city}
- 精确计划出发日期：${dateInfo.iso}（${dateInfo.monthPhase}，${dateInfo.weekday}，北半球${dateInfo.seasonZh}）
- 计划天数：${days} 天
- 预算档位：${tierMap[budgetTier] || tierMap.comfort}
- 同行人群：${party || "自由行"}
- 个人偏好：${interests || "兼顾自然人文、在地美食与松弛感"}
- 已知时令预检参考：${JSON.stringify(preWarnings)}
- 目的地档案参考数据：${contextSummary}

必须严格返回以下 JSON 结构（所有内容用简体中文，简洁实用、信息密度高）：
{
  "seasonalFit": {
    "score": 8.8,
    "verdict": "一句话给出该日期是否适合去及核心亮点",
    "weather": "该日期当地真实气温范围与降水/日照特征",
    "packing": "针对该精确日期的穿衣与必备物品清单"
  },
  "seasonalWarnings": [
    {
      "avoid": "该日期已过季/不推荐/闭园的具体景点或活动名",
      "reason": "客观真实原因（如落叶/封路/酷热/休馆）",
      "replacement": "该日期真正高价值的当季替代项目"
    }
  ],
  "dailyPlan": [
    {
      "day": "D1",
      "title": "当日核心主题（14字以内）",
      "morning": "上午具体顺路安排（不含过季景点）",
      "afternoon": "下午具体顺路安排",
      "evening": "晚间餐饮/夜景/体验建议（给出具体本地菜名或街区）",
      "paceTip": "当日交通/预约/避坑实操一句贴士"
    }
  ],
  "budgetBreakdown": {
    "total": "对应所选档位与天数的总预算区间（人民币）",
    "daily": "日均预算估算",
    "hotel": "符合该档位的具体推荐住区与酒店等级/示例",
    "food": "符合该档位的餐饮策略与代表菜品",
    "transit": "符合该档位的机场+市内+网约车/自驾策略",
    "savingTip": "该日期出发最实用的省钱或抢票贴士"
  },
  "localTips": ["实用贴士1", "实用贴士2", "实用贴士3"],
  "bloggerHook": "适合做旅行海报封面/小红书标题的一句高传播金句（30字以内）"
}`;

  return { systemPrompt, userPrompt };
}

function safeParseAiJson(rawText) {
  const cleaned = String(rawText || "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  const parsed = JSON.parse(cleaned);
  if (!parsed || !Array.isArray(parsed.dailyPlan) || !parsed.dailyPlan.length) {
    throw new Error("Invalid AI travel plan schema");
  }
  return parsed;
}

export async function handleTravelAiRequest(request, env, url) {
  if (url.pathname !== "/api/travel/ai-plan") return null;
  if (request.method === "OPTIONS") return jsonResp({ ok: true }, 200);
  if (request.method !== "POST") return jsonResp({ ok: false, error: "Method Not Allowed" }, 405);

  let body = {};
  try {
    body = await request.json();
  } catch (_) {
    return jsonResp({ ok: false, error: "Invalid JSON body" }, 400);
  }

  const destId = String(body.destinationId || "").trim();
  const city = String(body.city || "").trim();
  const country = String(body.country || "").trim();
  if (!city) return jsonResp({ ok: false, error: "Missing city parameter" }, 400);

  const dateInfo = parsePlanDate(body.planDate);
  const days = Math.max(2, Math.min(10, Number(body.days) || 5));
  const budgetTier = ["compact", "comfort", "unlimited"].includes(body.budgetTier) ? body.budgetTier : "comfort";
  const party = String(body.party || "自由行").slice(0, 30);
  const interests = String(body.interests || "").slice(0, 120);
  const destCtx = body.destinationContext || null;
  const customApiKey = String(body.customApiKey || "").trim();
  const apiKey = customApiKey || (env && env.DEEPSEEK_API_KEY ? String(env.DEEPSEEK_API_KEY).trim() : "");

  const preWarnings = evaluateSeasonalWarnings(destId, dateInfo, destCtx);

  // Check KV cache when using server key and no custom free-text interests
  const cacheKey = `travel_ai_plan_v1:${destId || city}:${dateInfo.year}-${dateInfo.month}-${dateInfo.day <= 15 ? "H1" : "H2"}:${days}:${budgetTier}:${party}:${interests.slice(0, 24)}`;
  if (apiKey && !customApiKey && env?.MARKET_KV && !body.forceRefresh) {
    try {
      const cached = await env.MARKET_KV.get(cacheKey, { type: "json" });
      if (cached && cached.dailyPlan?.length) {
        return jsonResp({ ok: true, cached: true, data: cached });
      }
    } catch (_) {}
  }

  // If no DeepSeek key configured, return seasonal rule-filtered fallback gracefully
  if (!apiKey) {
    const fallback = buildFallbackSeasonalPlan({ destId, city, country, dateInfo, days, budgetTier, party, interests, destCtx });
    return jsonResp({ ok: true, cached: false, needsApiKey: true, data: fallback });
  }

  const { systemPrompt, userPrompt } = buildDeepSeekPrompts({
    city, country, dateInfo, days, budgetTier, party, interests, destCtx, preWarnings
  });

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 28000);
  try {
    const dsRes = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        temperature: 0.4,
        max_tokens: 2400,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt }
        ]
      })
    });

    if (!dsRes.ok) {
      const errTxt = await dsRes.text().catch(() => "");
      throw new Error(`DeepSeek HTTP ${dsRes.status}: ${errTxt.slice(0, 120)}`);
    }

    const dsJson = await dsRes.json();
    const content = dsJson?.choices?.[0]?.message?.content || "";
    const parsed = safeParseAiJson(content);

    const tierLabels = { compact: "紧凑档（高性价比精算）", comfort: "宽松档（舒适品质游）", unlimited: "不设限档（顶奢私享）" };
    // Merge mandatory preWarnings if LLM missed any known hard seasonal closure
    const mergedWarnings = Array.isArray(parsed.seasonalWarnings) ? [...parsed.seasonalWarnings] : [];
    for (const pw of preWarnings) {
      const key = pw.avoid.slice(0, 3);
      if (!mergedWarnings.some((w) => String(w.avoid || "").includes(key))) {
        mergedWarnings.unshift(pw);
      }
    }

    const result = {
      engine: "deepseek",
      model: "DeepSeek-V3 (deepseek-chat)",
      planDate: dateInfo.iso,
      seasonLabel: `${dateInfo.monthPhase} · ${dateInfo.seasonZh}（${dateInfo.weekday}出发）`,
      destination: `${country} · ${city}`,
      budgetTier,
      budgetTierLabel: tierLabels[budgetTier] || tierLabels.comfort,
      days,
      party,
      interests,
      seasonalFit: parsed.seasonalFit || { score: 8.5, verdict: "", weather: "", packing: "" },
      seasonalWarnings: mergedWarnings,
      dailyPlan: parsed.dailyPlan,
      budgetBreakdown: parsed.budgetBreakdown || {},
      localTips: Array.isArray(parsed.localTips) ? parsed.localTips : [],
      bloggerHook: parsed.bloggerHook || `${dateInfo.month}月${city}${days}日当季实测路线`
    };

    if (!customApiKey && env?.MARKET_KV) {
      try {
        await env.MARKET_KV.put(cacheKey, JSON.stringify(result), { expirationTtl: 7 * 86400 });
      } catch (_) {}
    }

    return jsonResp({ ok: true, cached: false, data: result });
  } catch (err) {
    const fallback = buildFallbackSeasonalPlan({ destId, city, country, dateInfo, days, budgetTier, party, interests, destCtx });
    fallback.fallbackReason = err.message || "DeepSeek 请求超时，已自动降级为本地时令规则引擎";
    return jsonResp({ ok: true, cached: false, degraded: true, data: fallback });
  } finally {
    clearTimeout(timer);
  }
}
