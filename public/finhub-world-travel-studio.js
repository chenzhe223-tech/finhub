/* =========================================================================
   FinHub · 旅行博主素材制作中心 v2.0 (Travel Creator Studio)
   - Measure-Then-Draw 紧凑高密度排版：零徽章溢出、零卡片大片死白、手机端大字号清晰可读
   - 尺寸驱动智能分页交付包：3:4 / 9:16 / 16:9 满幅适配，单张装不下自动拆分为多张连载交付包
   - 2× / 3× 超清无损矢量渲染，杜绝放大失真模糊
   - 7 大内容模式：城市档案 / 三档攻略 / DeepSeek 当季定制路线 / Top20榜 / 双城PK / 4图套图 / 宏观专题
   ========================================================================= */
(function () {
  "use strict";

  const STUDIO_THEMES = [
    { id: "editorial_ivory", label: "① 杂志典藏 · Condé Nast 米白", bg: "#F7F4EC", card: "#FFFFFF", cardAlt: "#EFEAE0", ink: "#191816", sub: "#555049", accent: "#B64336", accent2: "#24486E", gold: "#B8862D", green: "#2E6B5E", isDark: false, bgm: "oriental_chill" },
    { id: "xhs_cream",       label: "② 小红书爆款 · 奶油活力卡片",   bg: "#FFFBF2", card: "#FFFFFF", cardAlt: "#FFF2DA", ink: "#1F2329", sub: "#555D6B", accent: "#E11D48", accent2: "#2563EB", gold: "#D97706", green: "#059669", isDark: false, bgm: "finance_pulse" },
    { id: "davylab_navy",    label: "③ DAVYLAB · 深海鎏金典藏",      bg: "#0B1628", card: "#13233C", cardAlt: "#1B2F4D", ink: "#F8FAFC", sub: "#CBD5E1", accent: "#F2C97D", accent2: "#60A5FA", gold: "#F2C97D", green: "#4ADE80", isDark: true,  bgm: "nocturne_tech" },
    { id: "guofeng_crimson", label: "④ 故宫朱砂 · 国风宣纸鎏金",     bg: "#F5ECE0", card: "#FCF8F0", cardAlt: "#EFE2CE", ink: "#2A1812", sub: "#6E5245", accent: "#9E2A2B", accent2: "#2B4C48", gold: "#C59B43", green: "#3A6B5C", isDark: false, bgm: "oriental_chill" },
    { id: "ink_emerald",     label: "⑤ 水墨青黛 · 东方极简留白",     bg: "#EFF3EF", card: "#FAFCF9", cardAlt: "#E4EDE7", ink: "#1A2421", sub: "#4C5E58", accent: "#2B4C48", accent2: "#A8322D", gold: "#9A7B3E", green: "#2E6B5E", isDark: false, bgm: "oriental_chill" },
    { id: "cyber_night",     label: "⑥ 赛博暗夜 · 全息霓虹高对比",   bg: "#090C15", card: "#121829", cardAlt: "#1A2238", ink: "#F1F5F9", sub: "#94A3B8", accent: "#00E5FF", accent2: "#FF2A85", gold: "#FACC15", green: "#34D399", isDark: true,  bgm: "nocturne_tech" }
  ];

  const ASPECTS = {
    "3:4":  { w: 1080, h: 1440, label: "3:4 微信/小红书 (1080×1440)" },
    "9:16": { w: 1080, h: 1920, label: "9:16 抖音/竖屏长图 (1080×1920)" },
    "16:9": { w: 1600, h: 900,  label: "16:9 公众号/横屏 (1600×900)" }
  };

  const studioState = {
    mode: "city_dossier", // "city_dossier" | "city_guides" | "ai_plan" | "ranking_top20" | "city_pk" | "carousel" | "macro_topic"
    themeId: "editorial_ivory",
    aspect: "3:4",
    exportScale: 2,       // 2 (2x Ultra HD) | 3 (3x Print Grade)
    cityId: "jp-kanazawa",
    pkCityB: "jp-setouchi",
    guideTier: "all",     // "all" | "compact" | "comfort" | "unlimited"
    rankYear: "2026",
    rankSlice: "pack2",   // "pack2" (auto 2-page Top1-10 + Top11-20) | "all20" | "top10" | "top11_20"
    rankContinent: "all",
    pageIndex: 0,
    macroTopic: "top10",
    macroLegacyStyle: "pyramid_rank",
    watermark: "DAVYLAB · 全球旅行档案",
    aiPlan: null,
    planDate: "",
    planDays: 5,
    planTier: "comfort"
  };

  function getTheme(id) {
    return STUDIO_THEMES.find((t) => t.id === id) || STUDIO_THEMES[0];
  }

  function getDestinations() {
    if (window.FinHubWorldTravel && typeof window.FinHubWorldTravel.getDestinations === "function") {
      return window.FinHubWorldTravel.getDestinations() || [];
    }
    return [];
  }

  function getCity(id) {
    const list = getDestinations();
    return list.find((d) => d.id === id) || list[0] || null;
  }

  function esc(str) {
    return String(str == null ? "" : str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function toast(msg) {
    if (window.__finhubBridge && typeof window.__finhubBridge.showToast === "function") {
      window.__finhubBridge.showToast(msg);
    } else if (typeof window.showToast === "function") {
      window.showToast(msg);
    }
  }

  function fitText(ctx, text, maxW) {
    const s = String(text || "");
    if (ctx.measureText(s).width <= maxW) return s;
    let lo = 0, hi = s.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(s.slice(0, mid) + "…").width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return s.slice(0, Math.max(1, lo)) + "…";
  }

  const NO_LINE_START = new Set(["。", "，", "、", "；", "：", "！", "？", "）", ")", "」", "』", "”", "’", ".", ",", ";", ":"]);

  function wrapText(ctx, text, maxW, maxLines = 10) {
    const chars = Array.from(String(text || ""));
    const lines = [];
    let cur = "";
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === "\n") {
        lines.push(cur);
        cur = "";
        if (lines.length >= maxLines) break;
        continue;
      }
      if (ctx.measureText(cur + ch).width > maxW && cur.length > 0) {
        if (NO_LINE_START.has(ch) && cur.length > 2) {
          // Pull last non-punctuation char down with punctuation to avoid orphan punctuation at line start
          const prevChar = cur.slice(-1);
          lines.push(cur.slice(0, -1));
          cur = prevChar + ch;
        } else {
          lines.push(cur);
          cur = ch;
        }
        if (lines.length >= maxLines) {
          lines[maxLines - 1] = fitText(ctx, lines[maxLines - 1] + chars.slice(i + 1).join(""), maxW);
          return lines;
        }
      } else {
        cur += ch;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  // FIXED: Always set ctx.font BEFORE measuring badge width -> zero text overflow!
  function drawBackdrop(ctx, th, W, H, badgeText, watermark, pageTag = "") {
    ctx.save();
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);

    if (th.id === "davylab_navy") {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#091426");
      g.addColorStop(1, "#12243F");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(242,201,125,0.10)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.arc(W - 80, 90, 80 + i * 58, 0, Math.PI * 2); ctx.stroke();
      }
    } else if (th.id === "cyber_night") {
      ctx.strokeStyle = "rgba(0,229,255,0.07)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = th.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(18, 18, W - 36, H - 36);
    } else if (th.id === "guofeng_crimson") {
      ctx.strokeStyle = "#9E2A2B"; ctx.lineWidth = 4; ctx.strokeRect(18, 18, W - 36, H - 36);
      ctx.strokeStyle = "#C59B43"; ctx.lineWidth = 1.5; ctx.strokeRect(28, 28, W - 56, H - 56);
    } else {
      ctx.strokeStyle = th.isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(20, 20, W - 40, H - 40);
    }

    const pad = 46;
    // Set font FIRST so badge pill width is 100% accurate!
    ctx.font = "800 16px 'PingFang SC', 'Microsoft YaHei', monospace";
    const safeBadge = fitText(ctx, badgeText, Math.min(540, W * 0.56));
    const badgeW = Math.ceil(ctx.measureText(safeBadge).width) + 32;
    ctx.fillStyle = th.accent;
    ctx.beginPath();
    ctx.roundRect(pad, 34, badgeW, 34, 7);
    ctx.fill();
    ctx.fillStyle = (th.id === "cyber_night" || th.id === "davylab_navy") ? "#091426" : "#FFFFFF";
    ctx.fillText(safeBadge, pad + 16, 57);

    // Top-right watermark + optional page counter pill
    let rightEdge = W - pad;
    if (pageTag) {
      ctx.font = "900 16px monospace";
      const ptW = Math.ceil(ctx.measureText(pageTag).width) + 24;
      ctx.fillStyle = th.accent2;
      ctx.beginPath(); ctx.roundRect(rightEdge - ptW, 34, ptW, 34, 7); ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.textAlign = "center";
      ctx.fillText(pageTag, rightEdge - ptW / 2, 57);
      ctx.textAlign = "left";
      rightEdge -= (ptW + 14);
    }

    ctx.textAlign = "right";
    ctx.fillStyle = th.sub;
    ctx.font = "700 16px 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(fitText(ctx, watermark || studioState.watermark, Math.max(160, rightEdge - pad - badgeW - 18)), rightEdge, 57);
    ctx.textAlign = "left";
    ctx.restore();
  }

  function drawFooter(ctx, th, W, H, leftNote, watermark) {
    const pad = 46;
    const fy = H - 48;
    ctx.save();
    ctx.strokeStyle = th.isDark ? "rgba(255,255,255,0.16)" : "rgba(0,0,0,0.12)";
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad, fy - 18); ctx.lineTo(W - pad, fy - 18); ctx.stroke();
    ctx.fillStyle = th.sub;
    ctx.font = "600 16px 'PingFang SC', 'Microsoft YaHei', sans-serif";
    ctx.fillText(fitText(ctx, leftNote, W - pad * 2 - 280), pad, fy + 8);
    ctx.textAlign = "right";
    ctx.fillStyle = th.accent;
    ctx.font = "italic 800 20px Georgia, serif";
    ctx.fillText(`// ${watermark || studioState.watermark}`, W - pad, fy + 9);
    ctx.textAlign = "left";
    ctx.restore();
  }

  function drawCardBox(ctx, th, x, y, w, h, topBarColor = null, radius = 12) {
    ctx.save();
    ctx.shadowColor = th.isDark ? "rgba(0,0,0,0.34)" : "rgba(35,30,22,0.08)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = th.card;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = th.isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.10)";
    ctx.lineWidth = 1.3;
    ctx.stroke();
    if (topBarColor) {
      ctx.fillStyle = topBarColor;
      ctx.beginPath();
      ctx.roundRect(x, y, w, 6, [radius, radius, 0, 0]);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawFlagSafe(ctx, code, x, y, w, h) {
    if (typeof window.drawVectorFlag === "function") {
      window.drawVectorFlag(ctx, code, x, y, w, h);
    } else {
      ctx.fillStyle = "#24486E";
      ctx.fillRect(x, y, w, h);
      ctx.fillStyle = "#fff";
      ctx.font = "bold 16px monospace";
      ctx.fillText(code || "GLB", x + 10, y + h / 2 + 6);
    }
  }

  function splitBudgetMainAndNote(budgetStr) {
    const s = String(budgetStr || "").trim();
    const m = s.match(/^(.*?)\s*[（(]([^）)]+)[）)]\s*$/);
    if (m) return { main: m[1].trim(), note: m[2].trim() };
    return { main: s, note: "" };
  }

  // Collision-proof left-right header row: mathematically guarantees ZERO text overlap
  function drawHeaderLeftRight(ctx, leftText, rightText, leftX, rightX, y, leftSize, rightSize, leftCol, rightCol, gap = 20) {
    const totalW = Math.max(120, rightX - leftX);
    const maxRightW = Math.floor(totalW * 0.48);
    let rSize = rightSize;
    ctx.font = `900 ${rSize}px monospace, 'PingFang SC', sans-serif`;
    while (rSize > 16 && ctx.measureText(rightText).width > maxRightW) {
      rSize -= 2;
      ctx.font = `900 ${rSize}px monospace, 'PingFang SC', sans-serif`;
    }
    const fittedRight = fitText(ctx, rightText, maxRightW);
    const actualRightW = ctx.measureText(fittedRight).width;

    ctx.textAlign = "right";
    ctx.fillStyle = rightCol;
    ctx.fillText(fittedRight, rightX, y);
    ctx.textAlign = "left";

    const maxLeftW = Math.max(80, totalW - actualRightW - gap);
    let lSize = leftSize;
    ctx.font = `900 ${lSize}px 'PingFang SC', 'Microsoft YaHei', sans-serif`;
    while (lSize > 17 && ctx.measureText(leftText).width > maxLeftW) {
      lSize -= 1.5;
      ctx.font = `900 ${lSize}px 'PingFang SC', 'Microsoft YaHei', sans-serif`;
    }
    const fittedLeft = fitText(ctx, leftText, maxLeftW);
    ctx.fillStyle = leftCol;
    ctx.fillText(fittedLeft, leftX, y);
  }

  function resolveAiPlanForStudio(cityId) {
    const wt = window.FinHubWorldTravel;
    const wtState = wt?.getState?.() || {};
    const pDate = studioState.planDate || wtState.planDate || "";
    const pDays = Math.max(1, Math.min(14, Number(studioState.planDays || wtState.planDays || 5)));
    const pTier = studioState.planTier || wtState.planTier || "comfort";
    const id = cityId || studioState.cityId;

    // 1. If studioState.aiPlan matches current city + date + days + tier, use it directly
    const sp = studioState.aiPlan;
    const targetCity = getCity(id);
    if (
      sp &&
      targetCity &&
      String(sp.destination || "").includes(targetCity.city) &&
      (!pDate || sp.planDate === pDate) &&
      Number(sp.days) === pDays &&
      (!sp.budgetTier || sp.budgetTier === pTier)
    ) {
      return sp;
    }

    // 2. Check cached server/DeepSeek plan with exact key match
    const cached = wt?.getActiveAiPlan?.(id, { planDate: pDate, days: pDays, budgetTier: pTier });
    if (cached) {
      studioState.aiPlan = cached;
      return cached;
    }

    // 3. Synchronously generate strictly consistent local seasonal plan matching current date/days/tier
    if (wt && typeof wt.buildLocalSeasonalPreview === "function") {
      const generated = wt.buildLocalSeasonalPreview(id, { planDate: pDate, days: pDays, budgetTier: pTier });
      if (generated) {
        studioState.aiPlan = generated;
        return generated;
      }
    }
    return sp || null;
  }

  // Helper: Draw a labeled paragraph block with strict width & optional bottom-clip guard
  function drawLabeledLines(ctx, label, text, x, y, maxW, fontSize, lineH, labelColor, textColor, maxLines = 4, maxBottomY = Infinity) {
    const boldFont = `800 ${fontSize}px 'PingFang SC', 'Microsoft YaHei', sans-serif`;
    const bodyFont = `500 ${fontSize}px 'PingFang SC', 'Microsoft YaHei', sans-serif`;
    ctx.font = boldFont;
    const full = `${label}${text}`;
    const lines = wrapText(ctx, full, maxW, maxLines);
    for (let i = 0; i < lines.length; i++) {
      if (y > maxBottomY) break;
      const ln = lines[i];
      if (i === 0 && label) {
        ctx.font = boldFont;
        const lw = ctx.measureText(label).width;
        ctx.fillStyle = labelColor;
        ctx.fillText(label, x, y);
        ctx.fillStyle = textColor;
        ctx.font = bodyFont;
        ctx.fillText(fitText(ctx, ln.slice(label.length), Math.max(20, maxW - lw)), x + lw, y);
      } else {
        ctx.fillStyle = textColor;
        ctx.font = bodyFont;
        ctx.fillText(fitText(ctx, ln, maxW), x, y);
      }
      y += lineH;
    }
    return y;
  }

  /* -------------------------------------------------------------------------
     Smart Delivery Pack Page Planner (Size-Driven Pagination!)
     ------------------------------------------------------------------------- */
  function getPackPages() {
    const mode = studioState.mode;
    const isWide = studioState.aspect === "16:9";
    if (mode === "carousel") {
      return [
        { label: "P1 封面钩子", kind: "carousel", slide: 0 },
        { label: "P2 七维档案", kind: "carousel", slide: 1 },
        { label: "P3 吃玩必买", kind: "carousel", slide: 2 },
        { label: "P4 三档攻略", kind: "carousel", slide: 3 }
      ];
    }
    if (mode === "ranking_top20") {
      if (studioState.rankContinent !== "all" || studioState.rankSlice === "all20") {
        return [{ label: "P1 总榜", kind: "ranking", slice: studioState.rankSlice === "all20" ? "all20" : "all20" }];
      }
      if (studioState.rankSlice === "top10") return [{ label: "P1 Top1–10", kind: "ranking", slice: "top10" }];
      if (studioState.rankSlice === "top11_20") return [{ label: "P1 Top11–20", kind: "ranking", slice: "top11_20" }];
      return [
        { label: "P1 Top1–10", kind: "ranking", slice: "top10" },
        { label: "P2 Top11–20", kind: "ranking", slice: "top11_20" }
      ];
    }
    if (mode === "ai_plan") {
      const plan = resolveAiPlanForStudio(studioState.cityId);
      const days = plan?.dailyPlan || [];
      const pages = [{ label: "P1 时令总览", kind: "ai_overview" }];
      const perPage = isWide ? 3 : (studioState.aspect === "9:16" ? 5 : (days.length <= 5 ? Math.max(1, days.length) : 4));
      for (let i = 0; i < days.length; i += perPage) {
        const end = Math.min(days.length, i + perPage);
        const rangeLbl = i + 1 === end ? `D${i + 1}` : `D${i + 1}–D${end}`;
        pages.push({ label: `P${pages.length + 1} ${rangeLbl}`, kind: "ai_days", start: i, end });
      }
      return pages;
    }
    if (mode === "city_guides" && studioState.guideTier === "all" && isWide) {
      // On 16:9 widescreen, 3 columns fit comfortably on 1 slide
      return [{ label: "P1 三档横版", kind: "guides", tier: "all" }];
    }
    return [{ label: "P1 精选主图", kind: mode }];
  }

  /* -------------------------------------------------------------------------
     1. 城市深度旅行档案海报 (高密度 21px 正文 · 零大片空包)
     ------------------------------------------------------------------------- */
  function renderCityDossierCanvas(ctx, d, th, W, H, progress = 1, pageTag = "") {
    const pad = 46;
    const isWide = W > H;
    const rankTag = d.listGroup === "gateway"
      ? "GLOBAL GATEWAY"
      : (d.listGroup === "explore" ? "GLOBAL ATLAS" : `${d.listGroup} BEST #${d.rank}`);
    drawBackdrop(ctx, th, W, H, `TRAVEL DOSSIER · ${rankTag}`, studioState.watermark, pageTag);

    const heroY = 84;
    drawFlagSafe(ctx, d.code, pad, heroY + 6, 84, 54);
    ctx.fillStyle = th.ink;
    ctx.font = `900 ${isWide ? 42 : 46}px 'PingFang SC', Georgia, serif`;
    ctx.fillText(fitText(ctx, `${d.country} · ${d.city}`, W - pad * 2 - 240), pad + 102, heroY + 42);
    ctx.fillStyle = th.sub;
    ctx.font = "600 18px 'PingFang SC', monospace";
    ctx.fillText(fitText(ctx, `${d.enCity}  |  🗓 ${d.bestMonths} · ${d.recommendedDays} · 🛂 ${d.visaBrief}`, W - pad * 2 - 240), pad + 102, heroY + 68);

    // Score card
    const scX = W - pad - 126;
    drawCardBox(ctx, th, scX, heroY, 126, 74, th.accent, 10);
    ctx.textAlign = "center";
    ctx.fillStyle = th.accent;
    ctx.font = "900 34px monospace";
    ctx.fillText(Number(d.scores?.overall || 9.0).toFixed(1), scX + 63, heroY + 43);
    ctx.fillStyle = th.sub;
    ctx.font = "700 14px 'PingFang SC', sans-serif";
    ctx.fillText("综合评分", scX + 63, heroY + 64);
    ctx.textAlign = "left";

    // Headline + 6-dimension mini score bar strip
    const hlY = heroY + 86;
    ctx.fillStyle = th.cardAlt;
    ctx.beginPath(); ctx.roundRect(pad, hlY, W - pad * 2, 44, 8); ctx.fill();
    ctx.fillStyle = th.ink;
    ctx.font = "700 19px 'PingFang SC', sans-serif";
    ctx.fillText(fitText(ctx, `✨ ${d.headline}`, W - pad * 2 - 24), pad + 14, hlY + 29);

    const p = d.profile;
    const cards = [
      { title: "🛡️ 01 安全评估", col: th.green,  items: [["评级：", `${p.safety.grade} · ${p.safety.nightWalk}`], ["避坑：", p.safety.tips], ["急救：", p.safety.emergency]] },
      { title: "🏙️ 02 城市环境", col: th.accent2, items: [["气候：", p.environment.climate], ["氛围：", p.environment.vibe], ["错峰：", p.environment.crowding]] },
      { title: "💳 03 消费购物", col: th.gold,   items: [["支付：", `${p.spending.currency}；${p.spending.payment}`], ["餐饮：", p.spending.dining], ["退税：", p.spending.shopping]] },
      { title: "🗣️ 04 语言沟通", col: "#7C3AED", items: [["语言：", `${p.language.official}（英语：${p.language.english}）`], ["中文：", p.language.chinese], ["工具：", p.language.tools]] },
      { title: "🚇 05 交通网约车", col: th.accent2, items: [["抵达：", p.transit.airport], ["公交：", p.transit.public], ["打车：", p.transit.rideHailing]] },
      { title: "🎯 06 吃玩必买", col: th.accent, items: [["必玩：", (p.highlights.mustDo || []).slice(0, 3).join(" · ")], ["必吃：", (p.highlights.food || []).slice(0, 3).join(" · ")], ["必买：", (p.highlights.souvenirs || []).slice(0, 3).join(" · ")]] }
    ];

    const gridY = hlY + 58;
    const cols = isWide ? 3 : 2;
    const rows = Math.ceil(cards.length / cols);
    const gapX = 16, gapY = 16;
    const revH = isWide ? 116 : (H >= 1800 ? 226 : 184);
    const availH = H - gridY - revH - 86;
    const cardW = (W - pad * 2 - gapX * (cols - 1)) / cols;
    const cardH = Math.floor((availH - gapY * (rows - 1)) / rows);

    const bodyFs = isWide ? 16 : (H >= 1800 ? 22 : 19.5);
    const bodyLh = isWide ? 22 : (H >= 1800 ? 31 : 27);

    cards.forEach((c, idx) => {
      const vis = Math.max(0, Math.min(1, progress * 3.2 - idx * 0.14));
      if (vis <= 0.02) return;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = pad + col * (cardW + gapX);
      const cy = gridY + row * (cardH + gapY) + (1 - vis) * 14;
      ctx.save();
      ctx.globalAlpha = vis;
      drawCardBox(ctx, th, cx, cy, cardW, cardH, c.col, 11);
      ctx.fillStyle = th.ink;
      ctx.font = `800 ${isWide ? 20 : 23}px 'PingFang SC', sans-serif`;
      ctx.fillText(c.title, cx + 18, cy + 38);

      let ty = cy + 68;
      const maxY = cy + cardH - 14;
      for (const [k, v] of c.items) {
        if (ty + bodyLh > maxY + 6) break;
        const remainLines = Math.max(1, Math.floor((maxY - ty + bodyLh * 0.4) / bodyLh));
        ty = drawLabeledLines(ctx, k, v, cx + 18, ty, cardW - 36, bodyFs, bodyLh, c.col, th.ink, Math.min(3, remainLines));
        ty += 6;
      }
      ctx.restore();
    });

    // Bottom Strip: Authoritative Review + 3-Tier Budget Pills
    const botY = gridY + rows * (cardH + gapY) + 2;
    drawCardBox(ctx, th, pad, botY, W - pad * 2, revH, th.gold, 11);
    const rev0 = (p.reviews || [])[0] || { source: "权威旅行媒体", tag: "年度精选", quote: d.headline };
    ctx.fillStyle = th.ink;
    ctx.font = `800 ${isWide ? 18 : 22}px 'PingFang SC', sans-serif`;
    ctx.fillText(fitText(ctx, `📰 权威评价 · ${rev0.source}（${rev0.tag}）`, W - pad * 2 - 40), pad + 20, botY + 38);
    ctx.fillStyle = th.sub;
    ctx.font = `${isWide ? 16 : 19}px 'PingFang SC', sans-serif`;
    wrapText(ctx, `“${rev0.quote}”`, W - pad * 2 - 40, isWide ? 1 : 2).forEach((ln, i) => {
      ctx.fillText(ln, pad + 20, botY + 68 + i * 26);
    });

    const bPillY = botY + revH - 48;
    const tierSnap = [
      `🎒 紧凑 ${d.guides.compact.budget}`,
      `🧳 宽松 ${d.guides.comfort.budget}`,
      `🥂 不设限 ${d.guides.unlimited.budget}`
    ];
    const pw = (W - pad * 2 - 60) / 3;
    tierSnap.forEach((txt, i) => {
      const px = pad + 20 + i * (pw + 10);
      ctx.fillStyle = th.cardAlt;
      ctx.beginPath(); ctx.roundRect(px, bPillY, pw, 36, 7); ctx.fill();
      ctx.fillStyle = i === 1 ? th.accent2 : (i === 2 ? th.gold : th.green);
      ctx.font = `800 ${isWide ? 14.5 : 15.5}px 'PingFang SC', monospace`;
      ctx.fillText(fitText(ctx, txt, pw - 16), px + 10, bPillY + 24);
    });

    drawFooter(ctx, th, W, H, `自由行7维实测档案 · 2×/3× 高清原图`, studioState.watermark);
  }

  /* -------------------------------------------------------------------------
     2. 自由行三档预算攻略海报 (彻底修复截图1空白空包：高密度大字号 + 动态饱满排版 + 时令提示)
     ------------------------------------------------------------------------- */
  function renderCityGuidesCanvas(ctx, d, th, W, H, progress = 1, pageTag = "") {
    const pad = 46;
    const isWide = W > H;
    const tierKey = studioState.guideTier || "all";
    drawBackdrop(ctx, th, W, H, `自由行三档预算攻略 · PLAYBOOK`, studioState.watermark, pageTag);

    // Header
    ctx.fillStyle = th.ink;
    ctx.font = `900 ${isWide ? 40 : 46}px 'PingFang SC', Georgia, serif`;
    const headTitle = tierKey === "all"
      ? `${d.country} · ${d.city}｜三档自由行攻略`
      : `${d.country} · ${d.city}｜${d.guides[tierKey]?.label || ""}`;
    ctx.fillText(fitText(ctx, headTitle, W - pad * 2), pad, 124);

    // Check seasonal warning for active planDate
    const pDate = studioState.planDate || (window.FinHubWorldTravel?.getState?.()?.planDate) || "";
    const warns = (pDate && window.FinHubWorldTravel?.getClientSeasonalWarnings)
      ? window.FinHubWorldTravel.getClientSeasonalWarnings(d, pDate)
      : [];

    ctx.fillStyle = th.sub;
    ctx.font = "600 18px 'PingFang SC', sans-serif";
    ctx.fillText(fitText(ctx, `最佳季：${d.bestMonths} · 建议 ${d.recommendedDays} · 🛂 ${d.visaBrief}${pDate ? ` · 参考日期 ${pDate}` : ""}`, W - pad * 2), pad, 156);

    let topY = 176;
    if (warns.length) {
      ctx.fillStyle = th.isDark ? "rgba(217,119,6,0.20)" : "#FEF3C7";
      ctx.strokeStyle = "#D97706";
      ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.roundRect(pad, topY, W - pad * 2, 46, 8); ctx.fill(); ctx.stroke();
      ctx.fillStyle = th.isDark ? "#FCD34D" : "#92400E";
      ctx.font = "800 17px 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, `⚠️ 时令提示（${pDate}）：避开过季「${warns[0].avoid}」→ ${warns[0].replacement}`, W - pad * 2 - 24), pad + 14, topY + 29);
      topY += 58;
    }

    const allTiers = [
      { key: "compact",   icon: "🎒", col: th.green,   data: d.guides.compact },
      { key: "comfort",   icon: "🧳", col: th.accent2, data: d.guides.comfort },
      { key: "unlimited", icon: "🥂", col: th.gold,    data: d.guides.unlimited }
    ];
    const list = tierKey === "all" ? allTiers : allTiers.filter((x) => x.key === tierKey);
    const availH = H - topY - 76;

    if (list.length === 3 && isWide) {
      // 16:9 Widescreen: 3 crisp equal columns filled cleanly top-to-bottom, zero overflow
      const gap = 18;
      const cw = (W - pad * 2 - gap * 2) / 3;
      list.forEach((t, idx) => {
        const cx = pad + idx * (cw + gap);
        const bSplit = splitBudgetMainAndNote(t.data.budget);
        drawCardBox(ctx, th, cx, topY, cw, availH, t.col, 12);
        ctx.fillStyle = t.col;
        ctx.font = "900 22px 'PingFang SC', sans-serif";
        ctx.fillText(fitText(ctx, `${t.icon} ${t.data.label}`, cw - 36), cx + 18, topY + 38);
        ctx.fillStyle = th.accent;
        ctx.font = "900 23px monospace, 'PingFang SC', sans-serif";
        ctx.fillText(fitText(ctx, bSplit.main, cw - 36), cx + 18, topY + 70);
        ctx.fillStyle = th.sub;
        ctx.font = "600 15px 'PingFang SC', sans-serif";
        const dailyLine = bSplit.note ? `${t.data.daily} · ${bSplit.note}` : t.data.daily;
        ctx.fillText(fitText(ctx, dailyLine, cw - 36), cx + 18, topY + 96);

        let by = topY + 126;
        const maxY = topY + availH - 16;
        const rows = [
          ["🏨 住宿：", t.data.stay, 2],
          ["🚇 交通：", t.data.transport, 2],
          ["🍽 餐饮：", t.data.dining, 2],
          ["🗺 动线：", t.data.itinerary, 5],
          ["💡 贴士：", t.data.tip, 3]
        ];
        for (const [k, v, ml] of rows) {
          if (by > maxY - 18) break;
          by = drawLabeledLines(ctx, k, v, cx + 18, by, cw - 36, 16.5, 23, t.col, th.ink, ml, maxY);
          by += 7;
        }
      });
    } else if (list.length === 3) {
      // Portrait 3:4 / 9:16: Collision-proof left/right header + crisp vertical breathing room
      const gap = 16;
      const ch = Math.floor((availH - gap * 2) / 3);
      const isTall = H >= 1800;
      const fs = isTall ? 21.5 : 19;
      const lh = isTall ? 30 : 26;

      list.forEach((t, idx) => {
        const vis = Math.max(0, Math.min(1, progress * 3 - idx * 0.22));
        const cy = topY + idx * (ch + gap) + (1 - vis) * 16;
        const bSplit = splitBudgetMainAndNote(t.data.budget);
        ctx.save();
        ctx.globalAlpha = vis;
        drawCardBox(ctx, th, pad, cy, W - pad * 2, ch, t.col, 12);

        // Tier Header Strip with guaranteed non-overlapping left title & right budget
        ctx.fillStyle = th.cardAlt;
        ctx.beginPath(); ctx.roundRect(pad + 1, cy + 6, W - pad * 2 - 2, 52, [0, 0, 0, 0]); ctx.fill();

        drawHeaderLeftRight(
          ctx,
          `${t.icon} ${t.data.label}`,
          bSplit.main,
          pad + 20,
          W - pad - 20,
          cy + 40,
          isTall ? 25 : 23,
          isTall ? 26 : 24,
          t.col,
          th.accent,
          20
        );

        // Body 2-column balanced grid with comfortable top clearance below header strip
        const bodyY = cy + 88;
        const cardBottom = cy + ch - 12;
        const innerPad = 20;
        const leftW = Math.round((W - pad * 2 - innerPad * 2 - 20) * 0.47);
        const rightX = pad + innerPad + leftW + 20;
        const rightW = W - pad - innerPad - rightX;

        // Left Column: Daily (+ optional note) + Stay + Transit + Food
        let ly = bodyY;
        ctx.fillStyle = th.sub;
        ctx.font = `700 ${fs - 2}px 'PingFang SC', monospace`;
        const dailyTxt = bSplit.note ? `📅 ${t.data.daily}（${bSplit.note}）` : `📅 ${t.data.daily}`;
        ctx.fillText(fitText(ctx, dailyTxt, leftW), pad + innerPad, ly);
        ly += lh + 4;

        ly = drawLabeledLines(ctx, "🏨 住宿：", t.data.stay, pad + innerPad, ly, leftW, fs, lh, t.col, th.ink, isTall ? 3 : 2, cardBottom);
        ly += 7;
        ly = drawLabeledLines(ctx, "🚇 交通：", t.data.transport, pad + innerPad, ly, leftW, fs, lh, t.col, th.ink, 2, cardBottom);
        ly += 7;
        drawLabeledLines(ctx, "🍽 餐饮：", t.data.dining, pad + innerPad, ly, leftW, fs, lh, t.col, th.ink, isTall ? 3 : 2, cardBottom);

        // Right Column: Compact Itinerary Box + Highlighted Tip Banner (never overlapping!)
        const rBoxTop = cy + 70;
        const rBoxH = ch - 82;
        ctx.fillStyle = th.cardAlt;
        ctx.beginPath(); ctx.roundRect(rightX, rBoxTop, rightW, rBoxH, 9); ctx.fill();

        const tipFontSize = fs - 1.5;
        const tipLh = lh - 2;
        ctx.font = `700 ${tipFontSize}px 'PingFang SC', sans-serif`;
        const tipLines = wrapText(ctx, `💡 贴士：${t.data.tip}`, rightW - 36, isTall ? 3 : 2);
        const tipBoxH = tipLines.length * tipLh + 18;
        const tipBoxY = rBoxTop + rBoxH - tipBoxH - 10;

        let ry = rBoxTop + 28;
        const itinMaxY = tipBoxY - 12;
        const maxItinLines = Math.max(2, Math.floor((itinMaxY - ry + lh * 0.5) / lh));
        drawLabeledLines(ctx, "🗺️ 推荐动线：", t.data.itinerary, rightX + 14, ry, rightW - 28, fs, lh, th.ink, th.ink, Math.min(isTall ? 8 : 6, maxItinLines), itinMaxY);

        ctx.fillStyle = th.isDark ? "rgba(255,255,255,0.08)" : "#FFFFFF";
        ctx.strokeStyle = t.col;
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.roundRect(rightX + 12, tipBoxY, rightW - 24, tipBoxH, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = t.col;
        ctx.font = `700 ${tipFontSize}px 'PingFang SC', sans-serif`;
        tipLines.forEach((ln, li) => ctx.fillText(fitText(ctx, ln, rightW - 40), rightX + 20, tipBoxY + 23 + li * tipLh));

        ctx.restore();
      });
    } else {
      // Single-tier deep-dive poster (5 large, spacious editorial blocks, fitText guarded)
      const t = list[0];
      const bSplit = splitBudgetMainAndNote(t.data.budget);
      drawCardBox(ctx, th, pad, topY, W - pad * 2, availH, t.col, 14);
      ctx.fillStyle = t.col;
      ctx.font = "900 32px 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, `${t.icon} ${t.data.label}`, W - pad * 2 - 52), pad + 26, topY + 52);
      ctx.fillStyle = th.accent;
      ctx.font = "900 28px monospace, 'PingFang SC', sans-serif";
      const subBud = `${bSplit.main}  ·  ${t.data.daily}${bSplit.note ? `（${bSplit.note}）` : ""}`;
      ctx.fillText(fitText(ctx, subBud, W - pad * 2 - 52), pad + 26, topY + 94);

      const sections = [
        ["🏨 住宿选区与酒店建议", t.data.stay],
        ["🚇 城际与市内交通方案", t.data.transport],
        ["🍽️ 餐饮梯度与必吃安排", t.data.dining],
        ["🗺️ 自由行核心行程动线", t.data.itinerary],
        ["💡 博主实战省钱与避坑贴士", t.data.tip]
      ];
      let sy = topY + 122;
      const boxH = Math.floor((availH - 142) / sections.length) - 12;
      sections.forEach(([ttl, body]) => {
        ctx.fillStyle = th.cardAlt;
        ctx.beginPath(); ctx.roundRect(pad + 24, sy, W - pad * 2 - 48, boxH, 10); ctx.fill();
        ctx.fillStyle = t.col;
        ctx.font = "800 21px 'PingFang SC', sans-serif";
        ctx.fillText(fitText(ctx, ttl, W - pad * 2 - 80), pad + 40, sy + 32);
        ctx.fillStyle = th.ink;
        ctx.font = "20px 'PingFang SC', sans-serif";
        const maxL = Math.max(2, Math.floor((boxH - 44) / 28));
        wrapText(ctx, body, W - pad * 2 - 80, maxL).forEach((ln, li) => {
          if (sy + 64 + li * 28 <= sy + boxH - 8) {
            ctx.fillText(ln, pad + 40, sy + 64 + li * 28);
          }
        });
        sy += boxH + 12;
      });
    }

    drawFooter(ctx, th, W, H, `三档自由行预算仅供参考，淡旺季机酒浮动 ±25%`, studioState.watermark);
  }

  /* -------------------------------------------------------------------------
     3. DeepSeek 当季定制路线分页交付包 (P1总览+过季避坑 / P2..Pn每日早中晚)
     ------------------------------------------------------------------------- */
  function renderAiPlanPageCanvas(ctx, d, plan, pageObj, pageIdx, totalPages, th, W, H) {
    const pad = 46;
    const isWide = W > H;
    const pageTag = `${String(pageIdx + 1).padStart(2, "0")} / ${String(totalPages).padStart(2, "0")}`;
    drawBackdrop(ctx, th, W, H, `AI 当季定制路线 · ${plan.planDate}`, studioState.watermark, pageTag);

    if (pageObj.kind === "ai_overview") {
      const dnLbl = plan.dayNightLabel || (plan.days === 1 ? "1天日游（0晚）" : `${plan.days}天${Math.max(0, plan.days - 1)}晚`);
      ctx.fillStyle = th.ink;
      ctx.font = `900 ${isWide ? 38 : 44}px 'PingFang SC', Georgia, serif`;
      ctx.fillText(fitText(ctx, `${plan.destination}｜${dnLbl}当季路线`, W - pad * 2), pad, 122);
      ctx.fillStyle = th.accent;
      ctx.font = "800 19.5px 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, `${plan.seasonLabel} · ${plan.budgetTierLabel} · ${plan.party}`, W - pad * 2), pad, 155);

      let y = 176;
      const bodyW = W - pad * 2 - 40;
      const fitH = isWide ? 185 : 244;
      drawCardBox(ctx, th, pad, y, W - pad * 2, fitH, th.green, 12);
      ctx.fillStyle = th.green;
      ctx.font = "900 23px 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, `🌡️ 当季适配度：${plan.seasonalFit?.score || 9.0} / 10`, bodyW), pad + 20, y + 36);
      let fy = y + 70;
      const fitBot = y + fitH - 12;
      fy = drawLabeledLines(ctx, "结论：", plan.seasonalFit?.verdict || "", pad + 20, fy, bodyW, 19.5, 27, th.ink, th.ink, 2, fitBot);
      fy += 4;
      fy = drawLabeledLines(ctx, "气候：", plan.seasonalFit?.weather || "", pad + 20, fy, bodyW, 19, 26, th.accent2, th.sub, 2, fitBot);
      fy += 4;
      drawLabeledLines(ctx, "穿衣：", plan.seasonalFit?.packing || "", pad + 20, fy, bodyW, 19, 26, th.gold, th.sub, 2, fitBot);
      y += fitH + 14;

      const warns = plan.seasonalWarnings || [];
      const warnH = warns.length ? (isWide ? 175 : 228) : 122;
      drawCardBox(ctx, th, pad, y, W - pad * 2, warnH, warns.length ? th.accent : th.green, 12);
      ctx.fillStyle = warns.length ? th.accent : th.green;
      ctx.font = "900 23px 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, warns.length ? "🚫 已主动剔除的过季/避坑项与当季替代" : "✅ 当季全景点均处于黄金体验期", bodyW), pad + 20, y + 36);
      let wy = y + 70;
      const warnBot = y + warnH - 12;
      if (warns.length) {
        warns.slice(0, 2).forEach((w) => {
          wy = drawLabeledLines(ctx, `❌ 剔除「${w.avoid}」：`, w.reason, pad + 20, wy, bodyW, 19, 26, th.accent, th.ink, 2, warnBot);
          wy += 4;
          wy = drawLabeledLines(ctx, "✅ 当季替换：", w.replacement, pad + 20, wy, bodyW, 19, 26, th.green, th.ink, 2, warnBot);
          wy += 6;
        });
      } else {
        drawLabeledLines(ctx, "当季红利：", `所选日期（${plan.planDate}）契合黄金旅行窗，核心景点正常开放，请提前锁定热门门票与住宿。`, pad + 20, wy, bodyW, 19.5, 27, th.green, th.ink, 2, warnBot);
      }
      y += warnH + 14;

      const budH = isWide ? Math.max(190, H - y - 74) : 276;
      drawCardBox(ctx, th, pad, y, W - pad * 2, budH, th.accent2, 12);
      ctx.fillStyle = th.accent2;
      ctx.font = "900 22.5px 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, `💰 ${dnLbl}预算与住宿拆解（${plan.budgetBreakdown?.total || d.budgetMid}）`, bodyW), pad + 20, y + 36);
      let by = y + 70;
      const budBot = y + budH - 12;
      for (const [k, v] of [
        ["🏨 住宿：", plan.budgetBreakdown?.hotel || ""],
        ["🚇 交通：", plan.budgetBreakdown?.transit || ""],
        ["🍽 餐饮：", plan.budgetBreakdown?.food || ""],
        ["💡 贴士：", plan.budgetBreakdown?.savingTip || ""]
      ]) {
        if (by > budBot - 10) break;
        by = drawLabeledLines(ctx, k, v, pad + 20, by, bodyW, 19, 26, th.accent2, th.ink, 2, budBot);
        by += 7;
      }
      y += budH + 14;

      const tipsH = Math.max(170, H - y - 74);
      if (!isWide && tipsH >= 150) {
        drawCardBox(ctx, th, pad, y, W - pad * 2, tipsH, th.gold, 12);
        ctx.fillStyle = th.gold;
        ctx.font = "900 22.5px 'PingFang SC', sans-serif";
        ctx.fillText("📌 当地行前必读贴士 & 行程金句", pad + 20, y + 36);
        let ty = y + 70;
        const tipsBot = y + tipsH - 68;
        (plan.localTips || []).slice(0, 3).forEach((tp, idx) => {
          if (ty > tipsBot) return;
          ty = drawLabeledLines(ctx, `0${idx + 1}. `, tp, pad + 20, ty, bodyW, 18.5, 25, th.gold, th.ink, 2, tipsBot);
          ty += 5;
        });
        if (plan.bloggerHook) {
          const hkY = y + tipsH - 56;
          ctx.fillStyle = th.cardAlt;
          ctx.beginPath(); ctx.roundRect(pad + 18, hkY, W - pad * 2 - 36, 44, 8); ctx.fill();
          ctx.fillStyle = th.accent;
          ctx.font = "800 18.5px 'PingFang SC', sans-serif";
          ctx.fillText(fitText(ctx, `✨ ${plan.bloggerHook}`, W - pad * 2 - 60), pad + 32, hkY + 29);
        }
      }

      drawFooter(ctx, th, W, H, `按 ${plan.planDate} 真实物候排线（${dnLbl}）· 右滑查看逐日动线`, studioState.watermark);
      return;
    }

    // Daily Route Pages (1 to 5 days cleanly bounded per card!)
    const daysSlice = (plan.dailyPlan || []).slice(pageObj.start, pageObj.end);
    const rangeTag = daysSlice.length === 1 ? daysSlice[0]?.day : `${daysSlice[0]?.day}–${daysSlice[daysSlice.length - 1]?.day}`;
    ctx.fillStyle = th.ink;
    ctx.font = `900 ${isWide ? 36 : 40}px 'PingFang SC', Georgia, serif`;
    ctx.fillText(fitText(ctx, `${plan.destination}｜逐日当季顺路动线 (${rangeTag})`, W - pad * 2), pad, 122);

    const topY = 146;
    const availH = H - topY - 76;
    const gap = 14;

    if (isWide) {
      const cw = (W - pad * 2 - gap * Math.max(0, daysSlice.length - 1)) / Math.max(1, daysSlice.length);
      daysSlice.forEach((day, idx) => {
        const cx = pad + idx * (cw + gap);
        const cardBot = topY + availH - 14;
        drawCardBox(ctx, th, cx, topY, cw, availH, idx % 2 === 0 ? th.accent : th.accent2, 12);
        ctx.fillStyle = th.accent;
        ctx.font = "900 22px 'PingFang SC', sans-serif";
        ctx.fillText(fitText(ctx, `${day.day} · ${day.title}`, cw - 36), cx + 18, topY + 40);
        let dy = topY + 78;
        dy = drawLabeledLines(ctx, "☀ 上午：", day.morning, cx + 18, dy, cw - 36, 17.5, 25, th.gold, th.ink, 4, cardBot); dy += 8;
        dy = drawLabeledLines(ctx, "🌤 下午：", day.afternoon, cx + 18, dy, cw - 36, 17.5, 25, th.accent2, th.ink, 4, cardBot); dy += 8;
        dy = drawLabeledLines(ctx, "🌙 晚间：", day.evening, cx + 18, dy, cw - 36, 17.5, 25, th.accent, th.ink, 4, cardBot); dy += 10;
        drawLabeledLines(ctx, "💡 贴士：", day.paceTip, cx + 18, dy, cw - 36, 16.5, 24, th.green, th.sub, 3, cardBot);
      });
    } else {
      const ch = Math.floor((availH - gap * Math.max(0, daysSlice.length - 1)) / Math.max(1, daysSlice.length));
      const compactCard = daysSlice.length >= 5;
      const fs = compactCard ? 18 : (daysSlice.length === 4 ? 19.5 : (daysSlice.length <= 2 ? 23 : 21));
      const lh = compactCard ? 24 : (daysSlice.length === 4 ? 26.5 : (daysSlice.length <= 2 ? 33 : 29));
      const headH = compactCard ? 42 : 48;
      const ml = daysSlice.length === 1 ? 5 : (daysSlice.length === 2 ? 4 : (daysSlice.length === 3 ? 3 : 2));
      daysSlice.forEach((day, idx) => {
        const cy = topY + idx * (ch + gap);
        const cardBot = cy + ch - 12;
        drawCardBox(ctx, th, pad, cy, W - pad * 2, ch, idx % 2 === 0 ? th.accent : th.accent2, 11);
        ctx.fillStyle = th.cardAlt;
        ctx.beginPath(); ctx.roundRect(pad + 1, cy + 6, W - pad * 2 - 2, headH, 0); ctx.fill();
        ctx.fillStyle = idx % 2 === 0 ? th.accent : th.accent2;
        ctx.font = `900 ${compactCard ? 20.5 : 23}px 'PingFang SC', sans-serif`;
        ctx.fillText(fitText(ctx, `${day.day} · ${day.title}`, W - pad * 2 - 40), pad + 18, cy + headH - 8);

        let dy = cy + headH + 28;
        const maxW = W - pad * 2 - 36;
        const tipReserve = ch >= 260 ? 64 : 0;
        const bodyBot = cardBot - tipReserve;
        dy = drawLabeledLines(ctx, "☀ 上午：", day.morning, pad + 18, dy, maxW, fs, lh, th.gold, th.ink, ml, bodyBot); dy += 7;
        dy = drawLabeledLines(ctx, "🌤 下午：", day.afternoon, pad + 18, dy, maxW, fs, lh, th.accent2, th.ink, ml, bodyBot); dy += 7;
        dy = drawLabeledLines(ctx, "🌙 晚间：", day.evening, pad + 18, dy, maxW, fs, lh, th.accent, th.ink, ml, bodyBot); dy += 8;
        if (tipReserve > 0) {
          const tipBoxH = 50;
          const tipBoxY = cy + ch - tipBoxH - 12;
          ctx.fillStyle = th.cardAlt;
          ctx.beginPath(); ctx.roundRect(pad + 16, tipBoxY, W - pad * 2 - 32, tipBoxH, 8); ctx.fill();
          ctx.fillStyle = th.green;
          ctx.font = `700 ${fs - 1.5}px 'PingFang SC', sans-serif`;
          ctx.fillText(fitText(ctx, `💡 避坑：${day.paceTip}`, W - pad * 2 - 58), pad + 28, tipBoxY + 32);
        } else if (dy < cardBot - 4) {
          drawLabeledLines(ctx, "💡 避坑：", day.paceTip, pad + 18, dy, maxW, fs - 1, lh - 1, th.green, th.sub, 1, cardBot);
        }
      });
    }

    drawFooter(ctx, th, W, H, `${plan.planDate} 出发当季规划 · 第 ${pageIdx + 1}/${totalPages} 张交付包`, studioState.watermark);
  }

  /* -------------------------------------------------------------------------
     4. 年度最佳旅行目的地排行榜 (默认智能分页 Top1-10 + Top11-20 双图更清晰!)
     ------------------------------------------------------------------------- */
  function renderRankingTop20Canvas(ctx, th, W, H, progress = 1, sliceOverride = null, pageTag = "") {
    const pad = 44;
    const isWide = W > H;
    const yr = studioState.rankYear || "2026";
    const cont = studioState.rankContinent || "all";
    const slice = sliceOverride || studioState.rankSlice || "top10";

    let pool = getDestinations().filter((d) => d.listGroup === yr);
    if (cont !== "all") pool = pool.filter((d) => d.continent === cont);
    let shown = pool;
    let sliceLabel = cont === "all" ? `全球 TOP ${pool.length}` : `${cont}精选 (${pool.length}城)`;
    if (cont === "all") {
      if (slice === "top10") { shown = pool.slice(0, 10); sliceLabel = "TOP 1–10 领跑榜"; }
      else if (slice === "top11_20") { shown = pool.slice(10, 20); sliceLabel = "TOP 11–20 宝藏榜"; }
    }

    drawBackdrop(ctx, th, W, H, `${yr} 全球旅行榜 · ${sliceLabel}`, studioState.watermark, pageTag);

    ctx.fillStyle = th.ink;
    ctx.font = `900 ${isWide ? 40 : 48}px 'PingFang SC', Georgia, serif`;
    const mainTitle = yr === "2026" ? `2026 全球最佳旅行目的地排行榜` : `2027 全球推荐旅行目的地排行榜`;
    ctx.fillText(fitText(ctx, mainTitle, W - pad * 2), pad, 126);
    ctx.fillStyle = th.sub;
    ctx.font = "600 18px 'PingFang SC', sans-serif";
    ctx.fillText(fitText(ctx, `${sliceLabel} · 综合权威媒体口碑、安全、汇率性价比与签证便利严选`, W - pad * 2), pad, 158);

    const gridY = 182;
    const availH = H - gridY - 76;
    const isDense20 = shown.length > 10;
    const cols = isWide ? (isDense20 ? 4 : 2) : 2;
    const rows = Math.ceil(shown.length / cols) || 1;
    const gapX = 14, gapY = isDense20 ? 10 : 16;
    const cw = (W - pad * 2 - gapX * (cols - 1)) / cols;
    const ch = Math.floor((availH - gapY * (rows - 1)) / rows);

    shown.forEach((d, idx) => {
      const vis = Math.max(0, Math.min(1, progress * 3.5 - idx * 0.06));
      if (vis <= 0.02) return;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = pad + col * (cw + gapX);
      const cy = gridY + row * (ch + gapY) + (1 - vis) * 12;
      ctx.save();
      ctx.globalAlpha = vis;
      drawCardBox(ctx, th, cx, cy, cw, ch, d.rank <= 3 ? th.accent : th.accent2, 10);

      const pillW = 48;
      ctx.fillStyle = d.rank <= 3 ? th.accent : th.accent2;
      ctx.beginPath(); ctx.roundRect(cx + 14, cy + 16, pillW, 28, 6); ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 16px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`#${d.rank}`, cx + 14 + pillW / 2, cy + 35);
      ctx.textAlign = "left";

      drawHeaderLeftRight(
        ctx,
        `${d.country} · ${d.city}`,
        d.budgetMid,
        cx + 70,
        cx + cw - 14,
        cy + 38,
        isDense20 ? (isWide ? 17 : 21) : 24,
        isDense20 ? 18 : 22,
        th.ink,
        th.accent,
        12
      );

      if (ch >= 88) {
        ctx.fillStyle = th.sub;
        ctx.font = `${isDense20 ? 15 : 18.5}px 'PingFang SC', sans-serif`;
        const descLines = wrapText(ctx, d.headline, cw - 28, ch >= 165 ? 3 : (ch >= 120 ? 2 : 1));
        descLines.forEach((ln, li) => ctx.fillText(ln, cx + 14, cy + 72 + li * (isDense20 ? 21 : 26)));
      }

      if (ch >= 100) {
        ctx.fillStyle = th.green;
        ctx.font = `700 ${isDense20 ? 13.5 : 16}px 'PingFang SC', monospace`;
        ctx.fillText(fitText(ctx, `${d.tagZh}  ·  🗓 ${d.bestMonths}  ·  ★ ${Number(d.scores?.overall || 9).toFixed(1)}`, cw - 28), cx + 14, cy + ch - 16);
      }
      ctx.restore();
    });

    drawFooter(ctx, th, W, H, `完整 100 城 7 维旅行档案与三档自由行攻略见 DAVYLAB 全球旅行档案`, studioState.watermark);
  }

  /* -------------------------------------------------------------------------
     5. 双城 PK 对比海报
     ------------------------------------------------------------------------- */
  function renderCityPkCanvas(ctx, cityA, cityB, th, W, H, progress = 1) {
    const pad = 44;
    drawBackdrop(ctx, th, W, H, `双城硬核 PK · CITY VERSUS`, studioState.watermark);

    const halfW = (W - pad * 2 - 28) / 2;
    const leftX = pad;
    const rightX = pad + halfW + 28;
    const headY = 86;

    [
      { d: cityA, x: leftX,  col: th.accent,  tag: "CITY A" },
      { d: cityB, x: rightX, col: th.accent2, tag: "CITY B" }
    ].forEach((side) => {
      drawCardBox(ctx, th, side.x, headY, halfW, 140, side.col, 12);
      drawFlagSafe(ctx, side.d.code, side.x + 16, headY + 20, 64, 42);
      ctx.fillStyle = side.col;
      ctx.font = "800 14px monospace";
      ctx.fillText(`${side.tag} · ${side.d.continent}`, side.x + 92, headY + 34);
      ctx.fillStyle = th.ink;
      ctx.font = "900 28px 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, `${side.d.country} · ${side.d.city}`, halfW - 108), side.x + 92, headY + 66);
      ctx.fillStyle = th.sub;
      ctx.font = "600 16px 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, `🗓 ${side.d.bestMonths} · 🛂 ${side.d.visaBrief}`, halfW - 32), side.x + 16, headY + 98);
      ctx.fillStyle = side.col;
      ctx.font = "800 18.5px monospace, 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, `综合 ★ ${Number(side.d.scores?.overall || 9).toFixed(1)}  ｜  参考 ${side.d.budgetMid}`, halfW - 32), side.x + 16, headY + 126);
    });

    ctx.fillStyle = th.accent;
    ctx.beginPath(); ctx.arc(W / 2, headY + 70, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 22px monospace"; ctx.textAlign = "center";
    ctx.fillText("VS", W / 2, headY + 78);
    ctx.textAlign = "left";

    const barBoxY = headY + 156;
    const barBoxH = 224;
    drawCardBox(ctx, th, pad, barBoxY, W - pad * 2, barBoxH, null, 12);
    const metrics = [
      ["🛡️ 安全指数", "safety"],
      ["🏙️ 城市环境", "environment"],
      ["💰 性价比",   "value"],
      ["🚇 交通便利", "transit"],
      ["🍜 美食体验", "food"]
    ];
    metrics.forEach(([lbl, key], i) => {
      const my = barBoxY + 38 + i * 38;
      const vA = Number(cityA.scores?.[key] || 8.5);
      const vB = Number(cityB.scores?.[key] || 8.5);
      const centerW = 152;
      const trackW = (W - pad * 2 - centerW - 144) / 2;
      const anim = Math.min(1, progress * 1.6);

      ctx.textAlign = "center";
      ctx.fillStyle = th.ink; ctx.font = "800 17px 'PingFang SC', sans-serif";
      ctx.fillText(lbl, W / 2, my + 6);

      const lxEnd = W / 2 - centerW / 2;
      const lFill = (vA / 10) * trackW * anim;
      ctx.fillStyle = th.cardAlt;
      ctx.beginPath(); ctx.roundRect(lxEnd - trackW, my - 10, trackW, 20, 6); ctx.fill();
      ctx.fillStyle = th.accent;
      ctx.beginPath(); ctx.roundRect(lxEnd - lFill, my - 10, lFill, 20, 6); ctx.fill();
      ctx.textAlign = "right";
      ctx.fillStyle = th.accent; ctx.font = "900 18px monospace";
      ctx.fillText(vA.toFixed(1), lxEnd - trackW - 10, my + 6);

      const rxStart = W / 2 + centerW / 2;
      const rFill = (vB / 10) * trackW * anim;
      ctx.fillStyle = th.cardAlt;
      ctx.beginPath(); ctx.roundRect(rxStart, my - 10, trackW, 20, 6); ctx.fill();
      ctx.fillStyle = th.accent2;
      ctx.beginPath(); ctx.roundRect(rxStart, my - 10, rFill, 20, 6); ctx.fill();
      ctx.textAlign = "left";
      ctx.fillStyle = th.accent2; ctx.font = "900 18px monospace";
      ctx.fillText(vB.toFixed(1), rxStart + trackW + 10, my + 6);
    });

    const rows = [
      ["🎒 三档预算", `${cityA.guides.compact.budget.split("/")[0]} / ${cityA.guides.comfort.budget.split("/")[0]} / ${cityA.guides.unlimited.budget.split("/")[0]}`, `${cityB.guides.compact.budget.split("/")[0]} / ${cityB.guides.comfort.budget.split("/")[0]} / ${cityB.guides.unlimited.budget.split("/")[0]}`],
      ["💳 消费餐饮", `${cityA.profile.spending.currency} · ${cityA.profile.spending.dining}`, `${cityB.profile.spending.currency} · ${cityB.profile.spending.dining}`],
      ["🚇 交通打车", cityA.profile.transit.rideHailing, cityB.profile.transit.rideHailing],
      ["📸 核心必玩", (cityA.profile.highlights.mustDo || []).slice(0, 3).join(" · "), (cityB.profile.highlights.mustDo || []).slice(0, 3).join(" · ")],
      ["🍽️ 招牌必吃", (cityA.profile.highlights.food || []).slice(0, 3).join(" · "), (cityB.profile.highlights.food || []).slice(0, 3).join(" · ")]
    ];

    const tblY = barBoxY + barBoxH + 16;
    const availH = H - tblY - 76;
    const rowH = Math.floor((availH - (rows.length - 1) * 12) / rows.length);

    rows.forEach(([dimLabel, valA, valB], idx) => {
      const ry = tblY + idx * (rowH + 12);
      drawCardBox(ctx, th, pad, ry, W - pad * 2, rowH, null, 10);
      ctx.strokeStyle = th.isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)";
      ctx.beginPath(); ctx.moveTo(W / 2, ry + 36); ctx.lineTo(W / 2, ry + rowH - 12); ctx.stroke();

      ctx.fillStyle = th.gold;
      ctx.font = "800 18px 'PingFang SC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(dimLabel, W / 2, ry + 28);
      ctx.textAlign = "left";

      ctx.fillStyle = th.ink;
      const fs = rowH < 110 ? 16 : 18.5;
      const lh = rowH < 110 ? 22 : 25;
      ctx.font = `${fs}px 'PingFang SC', sans-serif`;
      const colW = (W - pad * 2 - 56) / 2;
      const maxL = Math.max(2, Math.floor((rowH - 40) / lh));
      wrapText(ctx, valA, colW, maxL).forEach((ln, li) => ctx.fillText(ln, pad + 18, ry + 58 + li * lh));
      wrapText(ctx, valB, colW, maxL).forEach((ln, li) => ctx.fillText(ln, W / 2 + 18, ry + 58 + li * lh));
    });

    drawFooter(ctx, th, W, H, `评论区投票：${cityA.city} vs ${cityB.city}，你会把机票投给哪座城？`, studioState.watermark);
  }

  /* -------------------------------------------------------------------------
     6. 社媒 4 图连载套图 (P1封面 / P2七维档案 / P3吃玩必买 / P4三档攻略)
     ------------------------------------------------------------------------- */
  function renderCarouselSlideCanvas(ctx, d, slideIdx, th, W, H, progress = 1) {
    const pTag = `0${slideIdx + 1} / 04`;
    if (slideIdx === 1) {
      renderCityDossierCanvas(ctx, d, th, W, H, progress, pTag);
      return;
    }
    if (slideIdx === 3) {
      const prev = studioState.guideTier;
      studioState.guideTier = "all";
      renderCityGuidesCanvas(ctx, d, th, W, H, progress, pTag);
      studioState.guideTier = prev;
      return;
    }

    const pad = 50;
    const isWide = W > H;

    if (slideIdx === 0) {
      drawBackdrop(ctx, th, W, H, `全球旅行档案 · 精选封面`, studioState.watermark, pTag);
      const yrTag = d.listGroup === "gateway"
        ? "全球必去门户城市"
        : (d.listGroup === "explore" ? `全球精选档案 · ${d.continent}` : `${d.listGroup} 年度全球精选 #${d.rank}`);

      ctx.fillStyle = th.accent;
      ctx.font = "800 24px 'PingFang SC', monospace";
      ctx.fillText(`★ ${yrTag} · 综合评分 ${Number(d.scores?.overall || 9).toFixed(1)} / 10`, pad, isWide ? 136 : 170);

      ctx.fillStyle = th.ink;
      ctx.font = `900 ${isWide ? 64 : 80}px 'PingFang SC', Georgia, serif`;
      ctx.fillText(fitText(ctx, d.city, W - pad * 2), pad, isWide ? 220 : 276);

      ctx.fillStyle = th.accent2;
      ctx.font = `800 ${isWide ? 30 : 36}px 'PingFang SC', serif`;
      ctx.fillText(`${d.country}  ·  ${d.enCity}`, pad, isWide ? 268 : 336);

      ctx.fillStyle = th.accent;
      ctx.fillRect(pad, isWide ? 290 : 366, 116, 6);

      ctx.fillStyle = th.ink;
      ctx.font = `700 ${isWide ? 24 : 30}px 'PingFang SC', sans-serif`;
      wrapText(ctx, d.headline, W - pad * 2, 3).forEach((ln, i) => {
        ctx.fillText(ln, pad, (isWide ? 336 : 426) + i * (isWide ? 34 : 44));
      });

      const hooks = [
        { k: "🗓 最佳旅行季", v: `${d.bestMonths}（建议 ${d.recommendedDays}）`, c: th.accent2 },
        { k: "🛂 签证门槛",   v: d.visaBrief, c: th.green },
        { k: "🛡️ 安全评级",   v: d.profile.safety.grade, c: th.gold },
        { k: "💰 三档预算",   v: `紧凑 ${d.guides.compact.budget.split("/")[0]} ｜ 顶奢 ${d.guides.unlimited.budget.split("/")[0]}`, c: th.accent }
      ];
      const boxY = isWide ? 462 : 596;
      const cols = isWide ? 4 : 2;
      const gap = 18;
      const cw = (W - pad * 2 - gap * (cols - 1)) / cols;
      const ch = isWide ? 148 : (H >= 1800 ? 240 : 186);
      hooks.forEach((hk, i) => {
        const cx = pad + (i % cols) * (cw + gap);
        const cy = boxY + Math.floor(i / cols) * (ch + gap);
        drawCardBox(ctx, th, cx, cy, cw, ch, hk.c, 12);
        ctx.fillStyle = hk.c;
        ctx.font = "800 22px 'PingFang SC', sans-serif";
        ctx.fillText(hk.k, cx + 20, cy + 46);
        ctx.fillStyle = th.ink;
        ctx.font = "800 23px 'PingFang SC', sans-serif";
        wrapText(ctx, hk.v, cw - 40, 3).forEach((ln, li) => ctx.fillText(ln, cx + 20, cy + 90 + li * 34));
      });

      // Swipe cue banner anchored nicely above footer
      const cueY = H - 172;
      ctx.fillStyle = th.accent;
      ctx.beginPath(); ctx.roundRect(pad, cueY, W - pad * 2, 76, 12); ctx.fill();
      ctx.fillStyle = (th.id === "cyber_night" || th.id === "davylab_navy") ? "#091426" : "#FFFFFF";
      ctx.font = "900 24px 'PingFang SC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("👉 右滑解锁：P2 七维避坑档案 · P3 吃玩必买清单 · P4 三档攻略", W / 2, cueY + 47);
      ctx.textAlign = "left";

      drawFooter(ctx, th, W, H, `先收藏再出发 · 完整 100 城档案见 DAVYLAB 全球旅行档案`, studioState.watermark);
      return;
    }

    // P3: Highlights 4-Quadrant + Media Reviews
    drawBackdrop(ctx, th, W, H, `吃喝玩乐与必买清单 · HIGHLIGHTS`, studioState.watermark, pTag);
    ctx.fillStyle = th.ink;
    ctx.font = `900 ${isWide ? 38 : 44}px 'PingFang SC', Georgia, serif`;
    ctx.fillText(fitText(ctx, `${d.country} · ${d.city}｜特色玩法与美食手信`, W - pad * 2), pad, 124);

    const hl = d.profile.highlights;
    const quads = [
      { t: "📸 必打卡旅游项目", col: th.accent,  items: hl.mustDo || [] },
      { t: "🍽️ 地道特色美食",   col: th.gold,    items: hl.food || [] },
      { t: "🎁 特色纪念品伴手礼", col: th.green,  items: hl.souvenirs || [] },
      { t: "🎭 在地文化特色",   col: th.accent2, items: [hl.culture || ""] }
    ];
    const qY = 152;
    const revH = isWide ? 168 : 264;
    const availH = H - qY - revH - 92;
    const gap = 18;
    const cw = (W - pad * 2 - gap) / 2;
    const ch = Math.floor((availH - gap) / 2);

    quads.forEach((q, idx) => {
      const cx = pad + (idx % 2) * (cw + gap);
      const cy = qY + Math.floor(idx / 2) * (ch + gap);
      drawCardBox(ctx, th, cx, cy, cw, ch, q.col, 12);
      ctx.fillStyle = q.col;
      ctx.font = "900 24px 'PingFang SC', sans-serif";
      ctx.fillText(q.t, cx + 20, cy + 44);
      ctx.fillStyle = th.ink;
      const fs = isWide ? 18 : 21.5;
      const lh = isWide ? 25 : 31;
      ctx.font = `${fs}px 'PingFang SC', sans-serif`;
      let ty = cy + 84;
      q.items.forEach((it, i) => {
        const prefix = q.items.length > 1 ? `0${i + 1}. ` : "";
        wrapText(ctx, `${prefix}${it}`, cw - 40, q.items.length === 1 ? 7 : 2).forEach((ln) => {
          if (ty < cy + ch - 18) { ctx.fillText(ln, cx + 20, ty); ty += lh; }
        });
        ty += 8;
      });
    });

    const rY = qY + ch * 2 + gap + 18;
    drawCardBox(ctx, th, pad, rY, W - pad * 2, revH, th.gold, 12);
    ctx.fillStyle = th.ink;
    ctx.font = "900 24px 'PingFang SC', sans-serif";
    ctx.fillText("📰 国际权威旅行媒体杂志评价", pad + 20, rY + 42);
    const revs = d.profile.reviews || [];
    const rColW = (W - pad * 2 - 58) / Math.max(1, revs.length);
    revs.forEach((r, idx) => {
      const rx = pad + 20 + idx * (rColW + 18);
      ctx.fillStyle = th.accent;
      ctx.font = "800 20px 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, `${r.source} · ${r.tag}`, rColW - 10), rx, rY + 82);
      ctx.fillStyle = th.sub;
      ctx.font = "19px 'PingFang SC', sans-serif";
      wrapText(ctx, `“${r.quote}”`, rColW - 10, 4).forEach((ln, li) => ctx.fillText(ln, rx, rY + 116 + li * 29));
    });

    drawFooter(ctx, th, W, H, `右滑 P4 查看：紧凑 / 宽松 / 不设限 三档自由行完整攻略 →`, studioState.watermark);
  }

  /* -------------------------------------------------------------------------
     Unified Canvas Dispatcher (supports multi-page pack index)
     ------------------------------------------------------------------------- */
  function renderCurrentFrame(ctx, W, H, progress = 1, pageIndexOverride = null) {
    const th = getTheme(studioState.themeId);
    const mode = studioState.mode;
    const pages = getPackPages();
    const pIdx = Math.max(0, Math.min(pages.length - 1, pageIndexOverride != null ? pageIndexOverride : studioState.pageIndex));
    const pageObj = pages[pIdx] || pages[0];
    const pTag = pages.length > 1 ? `${String(pIdx + 1).padStart(2, "0")} / ${String(pages.length).padStart(2, "0")}` : "";

    if (mode === "macro_topic") {
      const ds = window.__finhubBridge?.getState()?.worldTravel?.data || window.state?.worldTravel?.data;
      if (ds && typeof window.drawWorldTravelStyledPoster === "function") {
        window.drawWorldTravelStyledPoster(ctx, ds, studioState.macroLegacyStyle || "pyramid_rank", studioState.macroTopic || "top10", W, H, progress);
        return;
      }
    }
    if (mode === "ranking_top20") {
      renderRankingTop20Canvas(ctx, th, W, H, progress, pageObj.slice || studioState.rankSlice, pTag);
      return;
    }
    if (mode === "city_pk") {
      const a = getCity(studioState.cityId);
      const b = getCity(studioState.pkCityB);
      if (a && b) renderCityPkCanvas(ctx, a, b, th, W, H, progress);
      return;
    }
    const city = getCity(studioState.cityId);
    if (!city) return;
    if (mode === "ai_plan") {
      const plan = resolveAiPlanForStudio(city.id);
      if (plan) {
        renderAiPlanPageCanvas(ctx, city, plan, pageObj, pIdx, pages.length, th, W, H);
        return;
      }
      renderCityGuidesCanvas(ctx, city, th, W, H, progress, pTag);
      return;
    }
    if (mode === "city_guides") {
      renderCityGuidesCanvas(ctx, city, th, W, H, progress, pTag);
    } else if (mode === "carousel") {
      renderCarouselSlideCanvas(ctx, city, pageObj.slide || 0, th, W, H, progress);
    } else {
      renderCityDossierCanvas(ctx, city, th, W, H, progress, pTag);
    }
  }

  function buildBloggerCopy() {
    const mode = studioState.mode;
    if (mode === "ai_plan") {
      const plan = resolveAiPlanForStudio(studioState.cityId);
      if (plan) {
        const wTxt = (plan.seasonalWarnings || []).length
          ? `\n🚫 已避开过季坑：${plan.seasonalWarnings.map((w) => `${w.avoid}（改玩${w.replacement}）`).join("；")}`
          : "";
        return [
          `🗓 ${plan.bloggerHook || `${plan.planDate} ${plan.destination} ${plan.days}日当季实测路线`}`,
          `📅 计划日期：${plan.planDate}（${plan.seasonLabel}）· ${plan.budgetTierLabel}`,
          `🌡️ 当季适配度：${plan.seasonalFit?.score || 8.8}/10 — ${plan.seasonalFit?.verdict || ""}${wTxt}`,
          ``,
          ...(plan.dailyPlan || []).map((d) => `${d.day} ${d.title}：${d.morning.slice(0, 26)} → ${d.afternoon.slice(0, 26)}`),
          ``,
          `💰 参考总预算：${plan.budgetBreakdown?.total || ""}`,
          `#自由行攻略 #当季旅行 #避坑指南 #DeepSeek路线规划 #DAVYLAB`
        ].join("\n");
      }
    }
    if (mode === "ranking_top20") {
      const yr = studioState.rankYear;
      const top5 = getDestinations().filter((d) => d.listGroup === yr).slice(0, 5);
      return [
        `🔥 建议收藏！${yr} 全球最值得去的 20 个旅行目的地完整榜（分上下双图高清版）！`,
        `🏆 领跑前五：${top5.map((x) => `#${x.rank} ${x.country}${x.city}(${x.budgetMid})`).join("、")}`,
        `💬 评论区留下你最想冲的一座城，发你它的【当季实测路线 + 7维档案 + 三档预算】！`,
        `#${yr}旅行清单 #全球旅行目的地 #自由行攻略 #宝藏旅行地 #DAVYLAB`
      ].join("\n");
    }
    if (mode === "city_pk") {
      const a = getCity(studioState.cityId);
      const b = getCity(studioState.pkCityB);
      if (!a || !b) return "";
      return [
        `⚔️ 纠结党必看！【${a.country}·${a.city}】VS【${b.country}·${b.city}】，到底怎么选？`,
        `• 综合评分：${a.city} ${a.scores.overall} 分 vs ${b.city} ${b.scores.overall} 分`,
        `• 签证政策：${a.visaBrief} vs ${b.visaBrief}`,
        `• 参考预算：${a.budgetMid} vs ${b.budgetMid}`,
        `💬 评论区告诉我你的选择！#${a.city} #${b.city} #自由行攻略`
      ].join("\n");
    }
    const d = getCity(studioState.cityId);
    if (!d) return "";
    return [
      `🌍 去了不踩坑！${d.country}·${d.city} 终极自由行档案（紧凑/宽松/不设限三档直接抄作业）`,
      `✨ 核心亮点：${d.headline}`,
      `🗓 最佳季：${d.bestMonths}｜🛂 ${d.visaBrief}｜🛡️ ${d.profile.safety.grade}`,
      `💰 预算参考：🎒 ${d.guides.compact.budget} ｜ 🧳 ${d.guides.comfort.budget} ｜ 🥂 ${d.guides.unlimited.budget}`,
      `#${d.country}旅游 #${d.city}攻略 #自由行攻略 #旅行档案`
    ].join("\n");
  }

  function downloadCanvasPng(canvas, filename) {
    if (typeof window !== "undefined" && window.FinHubExport) {
      window.FinHubExport.saveCanvasPng(canvas, filename, { toast });
      return;
    }
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  async function exportAllPackPages() {
    const pages = getPackPages();
    const dim = ASPECTS[studioState.aspect] || ASPECTS["3:4"];
    const dpr = studioState.exportScale || 2;
    const d = getCity(studioState.cityId);
    const baseTag = studioState.mode === "ranking_top20"
      ? `${studioState.rankYear}_Top20`
      : `${d?.city || "travel"}_${studioState.mode}`;

    if (typeof window !== "undefined" && window.FinHubExport) {
      const entries = pages.map((_, idx) => {
        const off = document.createElement("canvas");
        off.width = dim.w * dpr;
        off.height = dim.h * dpr;
        const octx = off.getContext("2d");
        octx.setTransform(dpr, 0, 0, dpr, 0, 0);
        octx.clearRect(0, 0, dim.w, dim.h);
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = "high";
        renderCurrentFrame(octx, dim.w, dim.h, 1, idx);
        return {
          canvas: off,
          filename: `DAVYLAB_${baseTag}_P${idx + 1}of${pages.length}_${dpr}x.png`,
          label: `第 ${idx + 1} / ${pages.length} 张`
        };
      });
      await window.FinHubExport.saveMultipleCanvasPngs(entries, {
        title: `旅行档案高清套图（共 ${pages.length} 张）`,
        successMessage: `已启动打包下载：共 ${pages.length} 张 ${dpr}× 超清交付包 PNG（${dim.w * dpr}×${dim.h * dpr}）！`,
        toast
      });
      return;
    }

    const off = document.createElement("canvas");
    off.width = dim.w * dpr;
    off.height = dim.h * dpr;
    const octx = off.getContext("2d");

    pages.forEach((_, idx) => {
      setTimeout(() => {
        octx.setTransform(dpr, 0, 0, dpr, 0, 0);
        octx.clearRect(0, 0, dim.w, dim.h);
        octx.imageSmoothingEnabled = true;
        octx.imageSmoothingQuality = "high";
        renderCurrentFrame(octx, dim.w, dim.h, 1, idx);
        downloadCanvasPng(off, `DAVYLAB_${baseTag}_P${idx + 1}of${pages.length}_${dpr}x.png`);
      }, idx * 280);
    });
    toast(`已启动打包下载：共 ${pages.length} 张 ${dpr}× 超清交付包 PNG（${dim.w * dpr}×${dim.h * dpr}）！`);
  }

  function exportStudioVideo() {
    if (!window.DAVYLABMediaExporter) {
      toast("动态视频导出引擎正在加载，请稍候重试");
      return;
    }
    const dim = ASPECTS[studioState.aspect] || ASPECTS["3:4"];
    const th = getTheme(studioState.themeId);
    const d = getCity(studioState.cityId);
    window.DAVYLABMediaExporter.openExportModal({
      workName: `旅行档案_${d?.city || studioState.rankYear}`,
      sourceWidth: dim.w,
      sourceHeight: dim.h,
      defaultAspect: studioState.aspect,
      defaultDuration: 15,
      defaultBgm: th.bgm || "oriental_chill",
      defaultNarration: buildBloggerCopy().replace(/[#\n]/g, " ").slice(0, 140),
      bgColor: th.bg,
      isDark: th.isDark,
      renderFrame: (ctx, srcW, srcH, progress) => {
        renderCurrentFrame(ctx, srcW, srcH, Math.min(1, progress * 1.15), studioState.pageIndex);
      }
    });
  }

  function open(opts = {}) {
    if (opts.mode) studioState.mode = opts.mode;
    if (opts.cityId) studioState.cityId = opts.cityId;
    if (opts.pkCityB) studioState.pkCityB = opts.pkCityB;
    if (opts.rankYear) studioState.rankYear = opts.rankYear;
    if (opts.macroTopic) studioState.macroTopic = opts.macroTopic;
    if (opts.aiPlan) studioState.aiPlan = opts.aiPlan;
    if (opts.planDate) studioState.planDate = opts.planDate;
    if (opts.planDays != null) studioState.planDays = Math.max(1, Math.min(14, Number(opts.planDays) || 5));
    if (opts.planTier) studioState.planTier = opts.planTier;
    const wtState0 = window.FinHubWorldTravel?.getState?.();
    if (!studioState.planDate && wtState0?.planDate) studioState.planDate = wtState0.planDate;
    if (opts.planDays == null && wtState0?.planDays) studioState.planDays = wtState0.planDays;
    if (!opts.planTier && wtState0?.planTier) studioState.planTier = wtState0.planTier;
    studioState.pageIndex = 0;

    const old = document.getElementById("wt-creator-studio-backdrop");
    if (old) old.remove();

    const backdrop = document.createElement("div");
    backdrop.id = "wt-creator-studio-backdrop";
    backdrop.className = "wt-studio-backdrop";
    backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };
    document.body.appendChild(backdrop);

    const drawModal = () => {
      const list = getDestinations();
      const pages = getPackPages();
      if (studioState.pageIndex >= pages.length) studioState.pageIndex = 0;
      const dim = ASPECTS[studioState.aspect] || ASPECTS["3:4"];
      const dpr = studioState.exportScale || 2;
      const cityOpts = (selId) => list.map((x) => {
        const tag = x.listGroup === "gateway" ? "门户" : (x.listGroup === "explore" ? "精选" : `${x.listGroup}#${x.rank}`);
        return `<option value="${esc(x.id)}" ${x.id === selId ? "selected" : ""}>${esc(x.country)} · ${esc(x.city)} (${tag})</option>`;
      }).join("");

      const legacyStyles = window.WORLD_TRAVEL_POSTER_STYLES || [];
      const legacyTopics = window.WORLD_TRAVEL_POSTER_TOPICS || [];

      let modeControlsHtml = "";
      if (["city_dossier", "city_guides", "carousel", "ai_plan"].includes(studioState.mode)) {
        modeControlsHtml += `
          <label class="wt-studio-field">
            <span>📍 选择目标城市（${list.length}城可选）：</span>
            <select id="wts-city" class="inp" style="padding:5px 8px;font-size:12px;">${cityOpts(studioState.cityId)}</select>
          </label>
        `;
      }
      if (studioState.mode === "ai_plan") {
        const activeDate = studioState.planDate || window.FinHubWorldTravel?.getState?.()?.planDate || "";
        const activeDays = Math.max(1, Math.min(14, Number(studioState.planDays || window.FinHubWorldTravel?.getState?.()?.planDays || 5)));
        const activeTier = studioState.planTier || window.FinHubWorldTravel?.getState?.()?.planTier || "comfort";
        modeControlsHtml += `
          <div class="wt-studio-ai-bar">
            <label class="wt-studio-field">
              <span>📅 出发日期（同步时令校核）：</span>
              <input id="wts-ai-date" class="inp" type="date" value="${esc(activeDate)}" style="padding:5px 8px;font-size:12px;" />
            </label>
            <label class="wt-studio-field">
              <span>⏱ 计划天数（关联住宿晚数与预算）：</span>
              <select id="wts-ai-days" class="inp" style="padding:5px 8px;font-size:12px;">
                ${[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 14].map((n) => `<option value="${n}" ${activeDays === n ? "selected" : ""}>${n === 1 ? "1 天（当日往返 · 0晚）" : `${n} 天（${n - 1} 晚）`}</option>`).join("")}
              </select>
            </label>
            <label class="wt-studio-field">
              <span>💰 预算档位：</span>
              <select id="wts-ai-tier" class="inp" style="padding:5px 8px;font-size:12px;">
                <option value="compact" ${activeTier === "compact" ? "selected" : ""}>🎒 紧凑档（高性价比）</option>
                <option value="comfort" ${activeTier === "comfort" ? "selected" : ""}>🧳 宽松档（舒适品质）</option>
                <option value="unlimited" ${activeTier === "unlimited" ? "selected" : ""}>🥂 不设限档（顶奢私享）</option>
              </select>
            </label>
          </div>
        `;
      }
      if (studioState.mode === "city_guides") {
        modeControlsHtml += `
          <label class="wt-studio-field">
            <span>💰 选择攻略档位：</span>
            <select id="wts-tier" class="inp" style="padding:5px 8px;font-size:12px;">
              <option value="all" ${studioState.guideTier === "all" ? "selected" : ""}>三档同屏对比（紧凑 + 宽松 + 不设限）</option>
              <option value="compact" ${studioState.guideTier === "compact" ? "selected" : ""}>🎒 仅紧凑档（精算深读单图）</option>
              <option value="comfort" ${studioState.guideTier === "comfort" ? "selected" : ""}>🧳 仅宽松档（品质深读单图）</option>
              <option value="unlimited" ${studioState.guideTier === "unlimited" ? "selected" : ""}>🥂 仅不设限档（顶奢深读单图）</option>
            </select>
          </label>
        `;
      }
      if (studioState.mode === "ranking_top20") {
        modeControlsHtml += `
          <label class="wt-studio-field">
            <span>📅 选择年度榜单：</span>
            <select id="wts-ryear" class="inp" style="padding:5px 8px;font-size:12px;">
              <option value="2026" ${studioState.rankYear === "2026" ? "selected" : ""}>✨ 2026 年度全球最佳目的地 (20城)</option>
              <option value="2027" ${studioState.rankYear === "2027" ? "selected" : ""}>🚀 2027 年度全球推荐目的地 (20城)</option>
            </select>
          </label>
          <label class="wt-studio-field">
            <span>📊 分页交付粒度：</span>
            <select id="wts-rslice" class="inp" style="padding:5px 8px;font-size:12px;">
              <option value="pack2" ${studioState.rankSlice === "pack2" ? "selected" : ""}>📦 智能双图交付包（P1 Top1–10 + P2 Top11–20，推荐）</option>
              <option value="all20" ${studioState.rankSlice === "all20" ? "selected" : ""}>完整 20 城单图总览</option>
              <option value="top10" ${studioState.rankSlice === "top10" ? "selected" : ""}>仅 Top 1–10</option>
              <option value="top11_20" ${studioState.rankSlice === "top11_20" ? "selected" : ""}>仅 Top 11–20</option>
            </select>
          </label>
          <label class="wt-studio-field">
            <span>🌍 按大洲聚焦（可选）：</span>
            <select id="wts-rcont" class="inp" style="padding:5px 8px;font-size:12px;">
              ${[["all", "全球全大洲"], ["亚洲", "仅亚洲"], ["欧洲", "仅欧洲"], ["北美洲", "仅北美洲"], ["南美洲", "仅南美洲"], ["大洋洲", "仅大洋洲"], ["非洲", "仅非洲"]].map(([k, l]) =>
                `<option value="${k}" ${studioState.rankContinent === k ? "selected" : ""}>${l}</option>`
              ).join("")}
            </select>
          </label>
        `;
      }
      if (studioState.mode === "city_pk") {
        modeControlsHtml += `
          <label class="wt-studio-field">
            <span>🔴 左侧 PK 城市 A：</span>
            <select id="wts-city" class="inp" style="padding:5px 8px;font-size:12px;">${cityOpts(studioState.cityId)}</select>
          </label>
          <label class="wt-studio-field">
            <span>🔵 右侧 PK 城市 B：</span>
            <select id="wts-city-b" class="inp" style="padding:5px 8px;font-size:12px;">${cityOpts(studioState.pkCityB)}</select>
          </label>
        `;
      }
      if (studioState.mode === "macro_topic") {
        modeControlsHtml += `
          <label class="wt-studio-field">
            <span>📌 宏观与工具专题：</span>
            <select id="wts-mtopic" class="inp" style="padding:5px 8px;font-size:12px;">
              ${legacyTopics.map((t) => `<option value="${esc(t.id)}" ${studioState.macroTopic === t.id ? "selected" : ""}>${esc(t.zh)}</option>`).join("")}
            </select>
          </label>
          <label class="wt-studio-field">
            <span>🎨 10 套经典全模块风格：</span>
            <select id="wts-mstyle" class="inp" style="padding:5px 8px;font-size:12px;">
              ${legacyStyles.map((s) => `<option value="${esc(s.id)}" ${studioState.macroLegacyStyle === s.id ? "selected" : ""}>${esc(s.zh)}</option>`).join("")}
            </select>
          </label>
        `;
      }

      const copyText = buildBloggerCopy();

      backdrop.innerHTML = `
        <div class="wt-studio-modal">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
              <strong style="font-size:16px;">🎬 旅行博主素材制作中心（智能分页交付包 · 2×/3× 超清）</strong>
              <div style="font-size:11px;color:var(--ink-muted);">按所选画幅满幅紧凑排版，单图装不下自动规划多张完整交付包，杜绝留白空包与放大模糊</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${pages.length > 1 ? `<button class="btn-mini" style="background:#D97706;color:#fff;border-color:#D97706;font-weight:700;" id="wts-dl-pack">📦 一键导出全套 ${pages.length} 张交付包</button>` : ""}
              <button class="btn-mini" style="background:#2E6B5E;color:#fff;border-color:#2E6B5E;font-weight:700;" id="wts-dl-png">⬇ 下载当前页 ${dpr}× PNG</button>
              <button class="btn-mini" style="background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" id="wts-exp-vid">🎬 动态视频</button>
              <button class="btn-mini" id="wts-close">✕ 关闭</button>
            </div>
          </div>

          <div class="wt-studio-mode-tabs" style="grid-template-columns:repeat(7,minmax(0,1fr));">
            ${[
              ["city_dossier",  "📑 城市档案"],
              ["city_guides",   "🗺️ 三档攻略"],
              ["ai_plan",       "🤖 AI当季路线"],
              ["ranking_top20", "🏆 Top20榜"],
              ["city_pk",       "⚔️ 双城PK"],
              ["carousel",      "📱 4图套图"],
              ["macro_topic",   "🌍 宏观/签证"]
            ].map(([k, l]) => `
              <button class="wt-studio-mode-btn ${studioState.mode === k ? "active" : ""}" data-mode="${k}">${l}</button>
            `).join("")}
          </div>

          <div class="wt-studio-body">
            <div class="wt-studio-controls">
              ${modeControlsHtml}
              ${studioState.mode !== "macro_topic" ? `
                <label class="wt-studio-field">
                  <span>🎨 视觉皮肤（6套高定）：</span>
                  <select id="wts-theme" class="inp" style="padding:5px 8px;font-size:12px;">
                    ${STUDIO_THEMES.map((t) => `<option value="${t.id}" ${studioState.themeId === t.id ? "selected" : ""}>${esc(t.label)}</option>`).join("")}
                  </select>
                </label>
                <label class="wt-studio-field">
                  <span>📐 画幅比例：</span>
                  <select id="wts-aspect" class="inp" style="padding:5px 8px;font-size:12px;">
                    ${Object.entries(ASPECTS).map(([k, v]) => `<option value="${k}" ${studioState.aspect === k ? "selected" : ""}>${esc(v.label)}</option>`).join("")}
                  </select>
                </label>
                <label class="wt-studio-field">
                  <span>🔍 导出清晰度：</span>
                  <select id="wts-dpr" class="inp" style="padding:5px 8px;font-size:12px;">
                    <option value="2" ${dpr === 2 ? "selected" : ""}>2× 超清（推荐 · 2160px）</option>
                    <option value="3" ${dpr === 3 ? "selected" : ""}>3× 印刷级（3240px）</option>
                  </select>
                </label>
                <label class="wt-studio-field">
                  <span>✍ 自定义博主署名：</span>
                  <input id="wts-watermark" class="inp" type="text" value="${esc(studioState.watermark)}" style="padding:5px 8px;font-size:12px;" />
                </label>
              ` : ""}
              ${copyText ? `
                <div class="wt-studio-copy-box">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:5px;">
                    <strong style="font-size:11.5px;">✍ 配套社媒文案 & 标签</strong>
                    <button class="btn-mini" id="wts-copy-btn" style="background:#24486E;color:#fff;border-color:#24486E;">📋 复制文案</button>
                  </div>
                  <textarea id="wts-copy-ta" readonly>${esc(copyText)}</textarea>
                </div>
              ` : ""}
            </div>

            <div class="wt-studio-preview-pane">
              ${pages.length > 1 ? `
                <div class="wt-carousel-strip">
                  ${pages.map((pg, i) => `
                    <button class="btn-mini" data-page="${i}" style="${studioState.pageIndex === i ? "background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" : "background:#1E293B;color:#E2E8F0;border-color:#334155;"}">${esc(pg.label)}</button>
                  `).join("")}
                </div>
              ` : ""}
              <canvas id="wts-preview-canvas" style="max-width:100%;max-height:68vh;height:auto;border-radius:5px;box-shadow:0 14px 36px rgba(0,0,0,0.48);"></canvas>
              <div class="mono" style="font-size:11px;color:#94A3B8;">${dpr}× 无损高清渲染 · 导出分辨率 ${(studioState.mode === "macro_topic" ? 1080 : dim.w) * dpr} × ${(studioState.mode === "macro_topic" ? 1440 : dim.h) * dpr} px · 交付包共 ${pages.length} 张</div>
            </div>
          </div>
        </div>
      `;

      const canvas = backdrop.querySelector("#wts-preview-canvas");
      const cw = studioState.mode === "macro_topic" ? 1080 : dim.w;
      const ch = studioState.mode === "macro_topic" ? 1440 : dim.h;
      canvas.width = cw * dpr;
      canvas.height = ch * dpr;
      const ctx = canvas.getContext("2d");
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      renderCurrentFrame(ctx, cw, ch, 1, studioState.pageIndex);

      backdrop.querySelectorAll("[data-mode]").forEach((btn) => {
        btn.onclick = () => { studioState.mode = btn.dataset.mode; studioState.pageIndex = 0; drawModal(); };
      });
      backdrop.querySelectorAll("[data-page]").forEach((btn) => {
        btn.onclick = () => { studioState.pageIndex = Number(btn.dataset.page); drawModal(); };
      });
      const bindSel = (sel, key, asNum = false) => {
        const el = backdrop.querySelector(sel);
        if (el) el.onchange = (e) => {
          studioState[key] = asNum ? Number(e.target.value) : e.target.value;
          if (key === "cityId" || key === "planDate" || key === "planDays" || key === "planTier") {
            studioState.aiPlan = null;
            if (window.FinHubWorldTravel && typeof window.FinHubWorldTravel.setPlanField === "function") {
              if (key === "planDate") window.FinHubWorldTravel.setPlanField("planDate", studioState.planDate);
              if (key === "planDays") window.FinHubWorldTravel.setPlanField("planDays", studioState.planDays);
              if (key === "planTier") window.FinHubWorldTravel.setPlanField("planTier", studioState.planTier);
            }
          }
          studioState.pageIndex = 0;
          drawModal();
        };
      };
      bindSel("#wts-city", "cityId");
      bindSel("#wts-ai-date", "planDate");
      bindSel("#wts-ai-days", "planDays", true);
      bindSel("#wts-ai-tier", "planTier");
      bindSel("#wts-city-b", "pkCityB");
      bindSel("#wts-tier", "guideTier");
      bindSel("#wts-ryear", "rankYear");
      bindSel("#wts-rslice", "rankSlice");
      bindSel("#wts-rcont", "rankContinent");
      bindSel("#wts-theme", "themeId");
      bindSel("#wts-aspect", "aspect");
      bindSel("#wts-dpr", "exportScale", true);
      bindSel("#wts-mtopic", "macroTopic");
      bindSel("#wts-mstyle", "macroLegacyStyle");

      const wmInp = backdrop.querySelector("#wts-watermark");
      if (wmInp) wmInp.onchange = (e) => { studioState.watermark = e.target.value.trim() || "DAVYLAB · 全球旅行档案"; drawModal(); };

      const copyBtn = backdrop.querySelector("#wts-copy-btn");
      if (copyBtn) {
        copyBtn.onclick = () => {
          const ta = backdrop.querySelector("#wts-copy-ta");
          if (ta) {
            navigator.clipboard?.writeText(ta.value).then(() => toast("已复制博主社媒文案！")).catch(() => {
              ta.select(); document.execCommand("copy"); toast("已复制文案！");
            });
          }
        };
      }

      const packBtn = backdrop.querySelector("#wts-dl-pack");
      if (packBtn) packBtn.onclick = exportAllPackPages;

      backdrop.querySelector("#wts-dl-png").onclick = () => {
        const d = getCity(studioState.cityId);
        const tag = studioState.mode === "ranking_top20"
          ? `${studioState.rankYear}_${studioState.rankSlice}`
          : `${d?.city || "travel"}_${studioState.mode}`;
        downloadCanvasPng(canvas, `DAVYLAB_${tag}_P${studioState.pageIndex + 1}_${dpr}x.png`);
        toast(`已导出 ${dpr}× 超清 PNG（${canvas.width}×${canvas.height}）！`);
      };
      backdrop.querySelector("#wts-exp-vid").onclick = () => { backdrop.remove(); exportStudioVideo(); };
      backdrop.querySelector("#wts-close").onclick = () => backdrop.remove();
    };

    drawModal();
  }

  window.FinHubTravelStudio = {
    open,
    getThemes: () => STUDIO_THEMES,
    getPackPages,
    buildBloggerCopy,
    renderCurrentFrame,
    setStateForTest(patch) { Object.assign(studioState, patch); }
  };
})();
