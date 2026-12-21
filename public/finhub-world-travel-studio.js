/* =========================================================================
   FinHub · 旅行博主素材制作中心 (Travel Creator Studio)
   - 6 大内容导出模式：城市档案 / 三档攻略 / Top20排行榜 / 双城PK / 4图社媒套图 / 宏观专题
   - 6 套高定博主视觉皮肤 × 3 种画幅 (3:4 小红书 / 9:16 短视频 / 16:9 公众号横图)
   - 支持自定义博主署名水印、4图连载批量导出 2× PNG、一键复制社媒配文与标签、动态视频直出
   ========================================================================= */
(function () {
  "use strict";

  const STUDIO_THEMES = [
    { id: "editorial_ivory", label: "① 杂志典藏 · Condé Nast 米白", bg: "#F7F4EC", card: "#FFFFFF", cardAlt: "#EFE9DC", ink: "#1B1917", sub: "#5E5850", accent: "#B64336", accent2: "#24486E", gold: "#B8862D", green: "#2E6B5E", isDark: false, bgm: "oriental_chill" },
    { id: "xhs_cream",       label: "② 小红书爆款 · 奶油活力卡片",   bg: "#FFFBF2", card: "#FFFFFF", cardAlt: "#FFF3DC", ink: "#1F2329", sub: "#5C6370", accent: "#FF385C", accent2: "#2563EB", gold: "#D97706", green: "#059669", isDark: false, bgm: "finance_pulse" },
    { id: "davylab_navy",    label: "③ DAVYLAB · 深海鎏金典藏",      bg: "#0B1628", card: "#13233C", cardAlt: "#1B2E4B", ink: "#F8FAFC", sub: "#CBD5E1", accent: "#F2C97D", accent2: "#60A5FA", gold: "#F2C97D", green: "#4ADE80", isDark: true,  bgm: "nocturne_tech" },
    { id: "guofeng_crimson", label: "④ 故宫朱砂 · 国风宣纸鎏金",     bg: "#F5ECE0", card: "#FCF8F0", cardAlt: "#EFE2CE", ink: "#2A1812", sub: "#6E5245", accent: "#9E2A2B", accent2: "#2B4C48", gold: "#C59B43", green: "#3A6B5C", isDark: false, bgm: "oriental_chill" },
    { id: "ink_emerald",     label: "⑤ 水墨青黛 · 东方极简留白",     bg: "#EFF3EF", card: "#FAFCF9", cardAlt: "#E3ECE6", ink: "#1A2421", sub: "#52635D", accent: "#2B4C48", accent2: "#A8322D", gold: "#9A7B3E", green: "#2E6B5E", isDark: false, bgm: "oriental_chill" },
    { id: "cyber_night",     label: "⑥ 赛博暗夜 · 全息霓虹高对比",   bg: "#090C15", card: "#121829", cardAlt: "#1A2238", ink: "#F1F5F9", sub: "#94A3B8", accent: "#00E5FF", accent2: "#FF2A85", gold: "#FACC15", green: "#34D399", isDark: true,  bgm: "nocturne_tech" }
  ];

  const ASPECTS = {
    "3:4":  { w: 1080, h: 1440, label: "3:4 小红书/图文 (1080×1440)" },
    "9:16": { w: 1080, h: 1920, label: "9:16 短视频/长图 (1080×1920)" },
    "16:9": { w: 1600, h: 900,  label: "16:9 公众号/横屏 (1600×900)" }
  };

  const studioState = {
    mode: "city_dossier", // "city_dossier" | "city_guides" | "ranking_top20" | "city_pk" | "carousel" | "macro_topic"
    themeId: "editorial_ivory",
    aspect: "3:4",
    cityId: "jp-kanazawa",
    pkCityB: "jp-setouchi",
    guideTier: "all",     // "all" | "compact" | "comfort" | "unlimited"
    rankYear: "2026",     // "2026" | "2027"
    rankSlice: "all20",   // "all20" | "top10" | "top11_20"
    rankContinent: "all",
    carouselSlide: 0,     // 0..3
    macroTopic: "top10",
    macroLegacyStyle: "pyramid_rank",
    watermark: "DAVYLAB · 全球旅行档案"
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

  function wrapText(ctx, text, maxW, maxLines = 4) {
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
        lines.push(cur);
        cur = ch;
        if (lines.length >= maxLines) {
          lines[maxLines - 1] = fitText(ctx, lines[maxLines - 1] + chars.slice(i).join(""), maxW);
          return lines;
        }
      } else {
        cur += ch;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  function drawBackdrop(ctx, th, W, H, badgeText, watermark) {
    ctx.save();
    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);

    // Theme-signature subtle texture/framing
    if (th.id === "davylab_navy") {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, "#091426");
      g.addColorStop(1, "#12243F");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "rgba(242,201,125,0.12)";
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath();
        ctx.arc(W - 80, 90, 80 + i * 58, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (th.id === "cyber_night") {
      ctx.strokeStyle = "rgba(0,229,255,0.08)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
      for (let y = 0; y <= H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
      ctx.strokeStyle = th.accent;
      ctx.lineWidth = 3;
      ctx.strokeRect(20, 20, W - 40, H - 40);
    } else if (th.id === "guofeng_crimson") {
      ctx.strokeStyle = "#9E2A2B"; ctx.lineWidth = 4; ctx.strokeRect(20, 20, W - 40, H - 40);
      ctx.strokeStyle = "#C59B43"; ctx.lineWidth = 1.5; ctx.strokeRect(30, 30, W - 60, H - 60);
    } else if (th.id === "ink_emerald") {
      ctx.fillStyle = "rgba(43,76,72,0.07)";
      ctx.beginPath();
      ctx.moveTo(0, H); ctx.lineTo(0, H - 150);
      ctx.bezierCurveTo(W * 0.3, H - 220, W * 0.65, H - 90, W, H - 170);
      ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
    } else {
      ctx.strokeStyle = th.isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)";
      ctx.lineWidth = 1.5;
      ctx.strokeRect(22, 22, W - 44, H - 44);
    }

    // Top-left masthead badge + top-right watermark
    const pad = 48;
    ctx.fillStyle = th.accent;
    ctx.beginPath();
    ctx.roundRect(pad, 36, Math.min(340, ctx.measureText(badgeText).width * 1.45 + 36), 30, 6);
    ctx.fill();
    ctx.fillStyle = th.id === "cyber_night" || th.id === "davylab_navy" ? "#091426" : "#FFFFFF";
    ctx.font = "800 15px monospace, 'PingFang SC', sans-serif";
    ctx.fillText(badgeText, pad + 14, 56);

    ctx.textAlign = "right";
    ctx.fillStyle = th.sub;
    ctx.font = "700 16px 'PingFang SC', sans-serif";
    ctx.fillText(watermark || studioState.watermark, W - pad, 56);
    ctx.textAlign = "left";
    ctx.restore();
  }

  function drawFooter(ctx, th, W, H, leftNote, watermark) {
    const pad = 48;
    const fy = H - 56;
    ctx.save();
    ctx.strokeStyle = th.isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.12)";
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(pad, fy - 18); ctx.lineTo(W - pad, fy - 18); ctx.stroke();
    ctx.fillStyle = th.sub;
    ctx.font = "15px 'PingFang SC', sans-serif";
    ctx.fillText(fitText(ctx, leftNote, W - pad * 2 - 260), pad, fy + 10);
    ctx.textAlign = "right";
    ctx.fillStyle = th.accent;
    ctx.font = "italic 800 19px Georgia, serif";
    ctx.fillText(`// ${watermark || studioState.watermark}`, W - pad, fy + 11);
    ctx.textAlign = "left";
    ctx.restore();
  }

  function drawCardBox(ctx, th, x, y, w, h, topBarColor = null, radius = 12) {
    ctx.save();
    ctx.shadowColor = th.isDark ? "rgba(0,0,0,0.34)" : "rgba(40,35,28,0.08)";
    ctx.shadowBlur = 12;
    ctx.shadowOffsetY = 4;
    ctx.fillStyle = th.card;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    ctx.fill();
    ctx.shadowColor = "transparent";
    ctx.strokeStyle = th.isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.09)";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    if (topBarColor) {
      ctx.fillStyle = topBarColor;
      ctx.beginPath();
      ctx.roundRect(x, y, w, 5, [radius, radius, 0, 0]);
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

  /* -------------------------------------------------------------------------
     1. 城市深度旅行档案海报 (7大维度 + 评分条)
     ------------------------------------------------------------------------- */
  function renderCityDossierCanvas(ctx, d, th, W, H, progress = 1) {
    const pad = 48;
    const isWide = W > H;
    const rankTag = d.listGroup === "gateway" ? "GLOBAL GATEWAY" : `${d.listGroup} BEST #${d.rank}`;
    drawBackdrop(ctx, th, W, H, `TRAVEL DOSSIER · ${rankTag}`, studioState.watermark);

    // Hero Header
    const heroY = 82;
    drawFlagSafe(ctx, d.code, pad, heroY + 4, 86, 56);
    ctx.fillStyle = th.ink;
    ctx.font = `900 ${isWide ? 42 : 46}px 'PingFang SC', Georgia, serif`;
    ctx.fillText(fitText(ctx, `${d.country} · ${d.city}`, W - pad * 2 - 260), pad + 104, heroY + 42);
    ctx.fillStyle = th.sub;
    ctx.font = "600 18px monospace, sans-serif";
    ctx.fillText(`${d.enCity}  |  ${d.continent} · ${d.bestMonths} · ${d.recommendedDays} · 🛂 ${d.visaBrief}`, pad + 104, heroY + 68);

    // Overall score stamp on right
    const scX = W - pad - 128;
    drawCardBox(ctx, th, scX, heroY, 128, 72, th.accent, 10);
    ctx.textAlign = "center";
    ctx.fillStyle = th.accent;
    ctx.font = "900 32px monospace";
    ctx.fillText(Number(d.scores?.overall || 9.0).toFixed(1), scX + 64, heroY + 42);
    ctx.fillStyle = th.sub;
    ctx.font = "700 13px 'PingFang SC', sans-serif";
    ctx.fillText("综合旅行评分", scX + 64, heroY + 62);
    ctx.textAlign = "left";

    // Headline ribbon
    const hlY = heroY + 86;
    ctx.fillStyle = th.cardAlt;
    ctx.beginPath(); ctx.roundRect(pad, hlY, W - pad * 2, 42, 8); ctx.fill();
    ctx.fillStyle = th.ink;
    ctx.font = "700 18px 'PingFang SC', sans-serif";
    ctx.fillText(fitText(ctx, `✨ ${d.headline}`, W - pad * 2 - 24), pad + 14, hlY + 27);

    // 7 Dimensions Grid
    const p = d.profile;
    const cards = [
      { title: "🛡️ 01 安全评估", col: th.green,  lines: [`${p.safety.grade} · ${p.safety.nightWalk}`, `防坑：${p.safety.tips}`] },
      { title: "🏙️ 02 城市环境", col: th.accent2, lines: [`气候：${p.environment.climate}`, `氛围：${p.environment.vibe}`] },
      { title: "💳 03 消费餐饮", col: th.gold,   lines: [`${p.spending.currency}｜${p.spending.payment}`, `餐饮：${p.spending.dining}`] },
      { title: "🗣️ 04 语言沟通", col: "#8B5CF6", lines: [`语言：${p.language.official}（英语:${p.language.english}）`, `中文：${p.language.chinese}｜工具：${p.language.tools}`] },
      { title: "🚇 05 交通打车", col: th.accent2, lines: [`抵达：${p.transit.airport}`, `网约车：${p.transit.rideHailing}`] },
      { title: "🎯 06 吃玩必买", col: th.accent, lines: [`必玩：${(p.highlights.mustDo || []).slice(0, 3).join(" / ")}`, `必吃：${(p.highlights.food || []).slice(0, 3).join(" / ")}`, `伴手礼：${(p.highlights.souvenirs || []).slice(0, 2).join(" / ")}`] }
    ];

    const gridY = hlY + 56;
    const cols = isWide ? 3 : 2;
    const rows = Math.ceil(cards.length / cols);
    const gapX = 18, gapY = 16;
    const revH = isWide ? 112 : (H >= 1800 ? 220 : 168);
    const availH = H - gridY - revH - 96;
    const cardW = (W - pad * 2 - gapX * (cols - 1)) / cols;
    const cardH = Math.floor((availH - gapY * (rows - 1)) / rows);

    cards.forEach((c, idx) => {
      const vis = Math.max(0, Math.min(1, progress * 3.2 - idx * 0.14));
      if (vis <= 0.02) return;
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const cx = pad + col * (cardW + gapX);
      const cy = gridY + row * (cardH + gapY) + (1 - vis) * 18;
      ctx.save();
      ctx.globalAlpha = vis;
      drawCardBox(ctx, th, cx, cy, cardW, cardH, c.col, 10);
      ctx.fillStyle = th.ink;
      ctx.font = `800 ${isWide ? 19 : 21}px 'PingFang SC', sans-serif`;
      ctx.fillText(c.title, cx + 16, cy + 34);
      ctx.fillStyle = th.sub;
      ctx.font = `${isWide ? 15 : 17}px 'PingFang SC', sans-serif`;
      let ty = cy + 62;
      const lineStep = isWide ? 21 : 25;
      const maxL = Math.max(2, Math.floor((cardH - 64) / lineStep));
      let used = 0;
      for (const raw of c.lines) {
        if (used >= maxL) break;
        const wrapped = wrapText(ctx, raw, cardW - 32, maxL - used);
        for (const ln of wrapped) {
          if (used >= maxL) break;
          ctx.fillText(ln, cx + 16, ty);
          ty += lineStep;
          used++;
        }
      }
      ctx.restore();
    });

    // Bottom Strip: Media Review + 3-Tier Budget Snapshot
    const botY = gridY + rows * (cardH + gapY) + 2;
    drawCardBox(ctx, th, pad, botY, W - pad * 2, revH, th.gold, 10);
    const rev0 = (p.reviews || [])[0] || { source: "权威旅行媒体", tag: "精选", quote: d.headline };
    ctx.fillStyle = th.ink;
    ctx.font = `800 ${isWide ? 18 : 20}px 'PingFang SC', sans-serif`;
    ctx.fillText(`📰 权威评价 · ${rev0.source}（${rev0.tag}）`, pad + 18, botY + 34);
    ctx.fillStyle = th.sub;
    ctx.font = `${isWide ? 15 : 18}px 'PingFang SC', sans-serif`;
    const rLines = wrapText(ctx, `“${rev0.quote}”`, W - pad * 2 - 36, isWide ? 1 : 2);
    rLines.forEach((ln, i) => ctx.fillText(ln, pad + 18, botY + 62 + i * 24));

    // Mini 3-tier budget summary pills inside bottom strip
    const bPillY = botY + revH - 44;
    const tierSnap = [
      `🎒 紧凑 ${d.guides.compact.budget}`,
      `🧳 宽松 ${d.guides.comfort.budget}`,
      `🥂 不设限 ${d.guides.unlimited.budget}`
    ];
    const pw = (W - pad * 2 - 56) / 3;
    tierSnap.forEach((txt, i) => {
      const px = pad + 18 + i * (pw + 10);
      ctx.fillStyle = th.cardAlt;
      ctx.beginPath(); ctx.roundRect(px, bPillY, pw, 32, 6); ctx.fill();
      ctx.fillStyle = i === 1 ? th.accent2 : (i === 2 ? th.gold : th.green);
      ctx.font = `800 ${isWide ? 14 : 15}px 'PingFang SC', monospace`;
      ctx.fillText(fitText(ctx, txt, pw - 16), px + 10, bPillY + 21);
    });

    drawFooter(ctx, th, W, H, `自由行7维实测档案 · 建议收藏转发给同行伙伴`, studioState.watermark);
  }

  /* -------------------------------------------------------------------------
     2. 自由行三档预算攻略海报 (紧凑 / 宽松 / 不设限)
     ------------------------------------------------------------------------- */
  function renderCityGuidesCanvas(ctx, d, th, W, H, progress = 1) {
    const pad = 48;
    const isWide = W > H;
    const tierKey = studioState.guideTier || "all";
    drawBackdrop(ctx, th, W, H, `INDEPENDENT TRAVEL PLAYBOOK · 自由行攻略`, studioState.watermark);

    // Header
    ctx.fillStyle = th.ink;
    ctx.font = `900 ${isWide ? 40 : 46}px 'PingFang SC', Georgia, serif`;
    const headTitle = tierKey === "all"
      ? `${d.country}·${d.city}｜三档自由行攻略`
      : `${d.country}·${d.city}｜${d.guides[tierKey]?.label || ""}`;
    ctx.fillText(fitText(ctx, headTitle, W - pad * 2), pad, 126);
    ctx.fillStyle = th.sub;
    ctx.font = "18px 'PingFang SC', sans-serif";
    ctx.fillText(fitText(ctx, `最佳季：${d.bestMonths} · 建议 ${d.recommendedDays} · 🛂 ${d.visaBrief} · 按预算一键选定你的玩法`, W - pad * 2), pad, 158);

    const allTiers = [
      { key: "compact",   icon: "🎒", col: th.green,   data: d.guides.compact },
      { key: "comfort",   icon: "🧳", col: th.accent2, data: d.guides.comfort },
      { key: "unlimited", icon: "🥂", col: th.gold,    data: d.guides.unlimited }
    ];
    const list = tierKey === "all" ? allTiers : allTiers.filter((x) => x.key === tierKey);

    const topY = 184;
    const availH = H - topY - 82;

    if (list.length === 3 && isWide) {
      // 3 vertical columns for 16:9 widescreen
      const gap = 18;
      const cw = (W - pad * 2 - gap * 2) / 3;
      list.forEach((t, idx) => {
        const cx = pad + idx * (cw + gap);
        drawCardBox(ctx, th, cx, topY, cw, availH, t.col, 12);
        ctx.fillStyle = t.col;
        ctx.font = "800 21px 'PingFang SC', sans-serif";
        ctx.fillText(`${t.icon} ${t.data.label}`, cx + 16, topY + 36);
        ctx.fillStyle = th.accent;
        ctx.font = "900 24px monospace";
        ctx.fillText(t.data.budget, cx + 16, topY + 68);
        ctx.fillStyle = th.sub;
        ctx.font = "14px 'PingFang SC', sans-serif";
        ctx.fillText(t.data.daily, cx + 16, topY + 90);

        const blocks = [
          ["🏨 住宿", t.data.stay],
          ["🚇 交通", t.data.transport],
          ["🍽 餐饮", t.data.dining],
          ["🗺 动线", t.data.itinerary],
          ["💡 贴士", t.data.tip]
        ];
        let by = topY + 124;
        ctx.font = "15px 'PingFang SC', sans-serif";
        for (const [k, v] of blocks) {
          if (by > topY + availH - 28) break;
          ctx.fillStyle = th.ink;
          const lines = wrapText(ctx, `${k}：${v}`, cw - 32, k === "🗺 动线" ? 5 : 3);
          for (const ln of lines) {
            if (by > topY + availH - 18) break;
            ctx.fillText(ln, cx + 16, by);
            by += 22;
          }
          by += 6;
        }
      });
    } else if (list.length === 3) {
      // 3 stacked horizontal rich cards for 3:4 & 9:16 portrait
      const gap = 18;
      const ch = Math.floor((availH - gap * 2) / 3);
      list.forEach((t, idx) => {
        const vis = Math.max(0, Math.min(1, progress * 3 - idx * 0.25));
        const cy = topY + idx * (ch + gap) + (1 - vis) * 20;
        ctx.save();
        ctx.globalAlpha = vis;
        drawCardBox(ctx, th, pad, cy, W - pad * 2, ch, t.col, 12);

        // Header inside tier card
        ctx.fillStyle = t.col;
        ctx.font = "900 24px 'PingFang SC', sans-serif";
        ctx.fillText(`${t.icon} ${t.data.label}`, pad + 20, cy + 40);
        ctx.textAlign = "right";
        ctx.fillStyle = th.accent;
        ctx.font = "900 26px monospace";
        ctx.fillText(t.data.budget, W - pad - 20, cy + 40);
        ctx.textAlign = "left";

        // 2-column content inside card
        const leftW = (W - pad * 2 - 58) * 0.46;
        const rightX = pad + 20 + leftW + 18;
        const rightW = W - pad - 20 - rightX;

        ctx.fillStyle = th.ink;
        ctx.font = "17px 'PingFang SC', sans-serif";
        let ly = cy + 74;
        for (const rowTxt of [`🏨 住：${t.data.stay}`, `🚇 行：${t.data.transport}`, `🍽 吃：${t.data.dining}`]) {
          const ls = wrapText(ctx, rowTxt, leftW, 3);
          for (const ln of ls) {
            if (ly < cy + ch - 14) { ctx.fillText(ln, pad + 20, ly); ly += 24; }
          }
          ly += 5;
        }

        // Right box: Itinerary + Tip
        ctx.fillStyle = th.cardAlt;
        ctx.beginPath(); ctx.roundRect(rightX, cy + 56, rightW, ch - 72, 8); ctx.fill();
        ctx.fillStyle = th.ink;
        ctx.font = "700 16px 'PingFang SC', sans-serif";
        let ry = cy + 82;
        const itLines = wrapText(ctx, `🗺️ 推荐动线：${t.data.itinerary}`, rightW - 22, ch > 420 ? 7 : 5);
        for (const ln of itLines) { ctx.fillText(ln, rightX + 12, ry); ry += 23; }
        ctx.fillStyle = t.col;
        ctx.font = "700 15.5px 'PingFang SC', sans-serif";
        const tipLines = wrapText(ctx, `💡 ${t.data.tip}`, rightW - 22, 3);
        tipLines.forEach((ln, i) => {
          const yPos = Math.min(cy + ch - 26 - (tipLines.length - 1 - i) * 21, ry + 10 + i * 21);
          ctx.fillText(ln, rightX + 12, yPos);
        });
        ctx.restore();
      });
    } else {
      // Single-tier deep-dive poster
      const t = list[0];
      drawCardBox(ctx, th, pad, topY, W - pad * 2, availH, t.col, 14);
      ctx.fillStyle = t.col;
      ctx.font = "900 32px 'PingFang SC', sans-serif";
      ctx.fillText(`${t.icon} ${t.data.label}`, pad + 26, topY + 54);
      ctx.fillStyle = th.accent;
      ctx.font = "900 34px monospace";
      ctx.fillText(`${t.data.budget}  (${t.data.daily})`, pad + 26, topY + 102);

      const sections = [
        ["🏨 住宿选区与酒店建议", t.data.stay],
        ["🚇 城际与市内交通方案", t.data.transport],
        ["🍽️ 餐饮梯度与必吃安排", t.data.dining],
        ["🗺️ 自由行核心行程动线", t.data.itinerary],
        ["💡 博主实战省钱与避坑贴士", t.data.tip]
      ];
      let sy = topY + 144;
      const boxH = Math.floor((availH - 168) / sections.length) - 12;
      sections.forEach(([ttl, body]) => {
        ctx.fillStyle = th.cardAlt;
        ctx.beginPath(); ctx.roundRect(pad + 24, sy, W - pad * 2 - 48, boxH, 10); ctx.fill();
        ctx.fillStyle = t.col;
        ctx.font = "800 20px 'PingFang SC', sans-serif";
        ctx.fillText(ttl, pad + 40, sy + 32);
        ctx.fillStyle = th.ink;
        ctx.font = "19px 'PingFang SC', sans-serif";
        wrapText(ctx, body, W - pad * 2 - 80, Math.max(2, Math.floor((boxH - 42) / 28))).forEach((ln, li) => {
          ctx.fillText(ln, pad + 40, sy + 64 + li * 28);
        });
        sy += boxH + 12;
      });
    }

    drawFooter(ctx, th, W, H, `三档自由行预算仅供参考，淡旺季机酒浮动 ±25%`, studioState.watermark);
  }

  /* -------------------------------------------------------------------------
     3. 年度最佳旅行目的地排行榜 (2026 Top20 / 2027 Top20 / Top1-10 / Top11-20)
     ------------------------------------------------------------------------- */
  function renderRankingTop20Canvas(ctx, th, W, H, progress = 1) {
    const pad = 44;
    const isWide = W > H;
    const yr = studioState.rankYear || "2026";
    const cont = studioState.rankContinent || "all";
    const slice = studioState.rankSlice || "all20";

    let pool = getDestinations().filter((d) => d.listGroup === yr);
    if (cont !== "all") pool = pool.filter((d) => d.continent === cont);
    let shown = pool;
    let sliceLabel = cont === "all" ? `全球 TOP ${pool.length}` : `${cont}精选 (${pool.length}城)`;
    if (cont === "all") {
      if (slice === "top10") { shown = pool.slice(0, 10); sliceLabel = "TOP 1–10 领跑榜"; }
      else if (slice === "top11_20") { shown = pool.slice(10, 20); sliceLabel = "TOP 11–20 宝藏榜"; }
    }

    drawBackdrop(ctx, th, W, H, `${yr} ANNUAL TRAVEL RANKING · ${sliceLabel}`, studioState.watermark);

    ctx.fillStyle = th.ink;
    ctx.font = `900 ${isWide ? 40 : 48}px 'PingFang SC', Georgia, serif`;
    const mainTitle = yr === "2026"
      ? `2026 全球最佳旅行目的地排行榜`
      : `2027 全球推荐旅行目的地排行榜`;
    ctx.fillText(fitText(ctx, mainTitle, W - pad * 2), pad, 126);
    ctx.fillStyle = th.sub;
    ctx.font = "18px 'PingFang SC', sans-serif";
    ctx.fillText(fitText(ctx, `${sliceLabel} · 综合权威媒体口碑、安全、汇率性价比与签证便利度严选`, W - pad * 2), pad, 158);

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
      const cy = gridY + row * (ch + gapY) + (1 - vis) * 14;
      ctx.save();
      ctx.globalAlpha = vis;
      drawCardBox(ctx, th, cx, cy, cw, ch, d.rank <= 3 ? th.accent : th.accent2, 9);

      // Rank pill + flag
      const pillW = 46;
      ctx.fillStyle = d.rank <= 3 ? th.accent : th.accent2;
      ctx.beginPath(); ctx.roundRect(cx + 12, cy + 14, pillW, 26, 5); ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 15px monospace";
      ctx.textAlign = "center";
      ctx.fillText(`#${d.rank}`, cx + 12 + pillW / 2, cy + 32);
      ctx.textAlign = "left";

      ctx.fillStyle = th.ink;
      ctx.font = `800 ${isDense20 ? (isWide ? 17 : 21) : 24}px 'PingFang SC', sans-serif`;
      ctx.fillText(fitText(ctx, `${d.country} · ${d.city}`, cw - 140), cx + 66, cy + 35);

      ctx.textAlign = "right";
      ctx.fillStyle = th.accent;
      ctx.font = `900 ${isDense20 ? 18 : 22}px monospace`;
      ctx.fillText(d.budgetMid, cx + cw - 12, cy + 35);
      ctx.textAlign = "left";

      if (ch >= 88) {
        ctx.fillStyle = th.sub;
        ctx.font = `${isDense20 ? 14 : 16.5}px 'PingFang SC', sans-serif`;
        const descLines = wrapText(ctx, d.headline, cw - 24, ch >= 140 ? 2 : 1);
        descLines.forEach((ln, li) => ctx.fillText(ln, cx + 12, cy + 64 + li * 21));
      }

      if (ch >= 102) {
        ctx.fillStyle = th.green;
        ctx.font = `700 ${isDense20 ? 13 : 14.5}px 'PingFang SC', monospace`;
        ctx.fillText(fitText(ctx, `${d.tagZh}  ·  🗓 ${d.bestMonths}  ·  ★ ${Number(d.scores?.overall || 9).toFixed(1)}`, cw - 24), cx + 12, cy + ch - 13);
      }
      ctx.restore();
    });

    drawFooter(ctx, th, W, H, `包含 2026(20城) 与 2027(20城) 完整旅行档案与三档自由行攻略`, studioState.watermark);
  }

  /* -------------------------------------------------------------------------
     4. 博主爆款：双城 PK 对比海报
     ------------------------------------------------------------------------- */
  function renderCityPkCanvas(ctx, cityA, cityB, th, W, H, progress = 1) {
    const pad = 44;
    drawBackdrop(ctx, th, W, H, `DUAL CITY PK · 旅行目的地硬核对决`, studioState.watermark);

    const halfW = (W - pad * 2 - 28) / 2;
    const leftX = pad;
    const rightX = pad + halfW + 28;
    const headY = 86;

    // Two City Header Cards
    [
      { d: cityA, x: leftX,  col: th.accent,  tag: "PLAYER A" },
      { d: cityB, x: rightX, col: th.accent2, tag: "PLAYER B" }
    ].forEach((side) => {
      drawCardBox(ctx, th, side.x, headY, halfW, 136, side.col, 12);
      drawFlagSafe(ctx, side.d.code, side.x + 16, headY + 20, 64, 42);
      ctx.fillStyle = side.col;
      ctx.font = "800 13px monospace";
      ctx.fillText(`${side.tag} · ${side.d.continent}`, side.x + 92, headY + 34);
      ctx.fillStyle = th.ink;
      ctx.font = "900 28px 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, `${side.d.country} · ${side.d.city}`, halfW - 108), side.x + 92, headY + 64);
      ctx.fillStyle = th.sub;
      ctx.font = "15px 'PingFang SC', sans-serif";
      ctx.fillText(fitText(ctx, `🗓 ${side.d.bestMonths} · 🛂 ${side.d.visaBrief}`, halfW - 32), side.x + 16, headY + 94);
      ctx.fillStyle = side.col;
      ctx.font = "800 18px monospace";
      ctx.fillText(`综合评分 ★ ${Number(side.d.scores?.overall || 9).toFixed(1)}   ｜   参考预算 ${side.d.budgetMid}`, side.x + 16, headY + 122);
    });

    // Center VS badge
    ctx.fillStyle = th.accent;
    ctx.beginPath(); ctx.arc(W / 2, headY + 68, 28, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 22px monospace"; ctx.textAlign = "center";
    ctx.fillText("VS", W / 2, headY + 76);
    ctx.textAlign = "left";

    // Middle Score Tug-of-War Bars
    const barBoxY = headY + 152;
    const barBoxH = 220;
    drawCardBox(ctx, th, pad, barBoxY, W - pad * 2, barBoxH, null, 12);
    const metrics = [
      ["🛡️ 安全指数", "safety"],
      ["🏙️ 城市环境", "environment"],
      ["💰 性价比",   "value"],
      ["🚇 交通便利", "transit"],
      ["🍜 美食体验", "food"]
    ];
    metrics.forEach(([lbl, key], i) => {
      const my = barBoxY + 36 + i * 38;
      const vA = Number(cityA.scores?.[key] || 8.5);
      const vB = Number(cityB.scores?.[key] || 8.5);
      const centerW = 146;
      const trackW = (W - pad * 2 - centerW - 140) / 2;
      const anim = Math.min(1, progress * 1.6);

      ctx.textAlign = "center";
      ctx.fillStyle = th.ink; ctx.font = "800 16px 'PingFang SC', sans-serif";
      ctx.fillText(lbl, W / 2, my + 5);

      // Left bar (grows right-to-left from center)
      const lxEnd = W / 2 - centerW / 2;
      const lFill = (vA / 10) * trackW * anim;
      ctx.fillStyle = th.cardAlt;
      ctx.beginPath(); ctx.roundRect(lxEnd - trackW, my - 10, trackW, 18, 5); ctx.fill();
      ctx.fillStyle = th.accent;
      ctx.beginPath(); ctx.roundRect(lxEnd - lFill, my - 10, lFill, 18, 5); ctx.fill();
      ctx.textAlign = "right";
      ctx.fillStyle = th.accent; ctx.font = "900 17px monospace";
      ctx.fillText(vA.toFixed(1), lxEnd - trackW - 10, my + 5);

      // Right bar (grows left-to-right from center)
      const rxStart = W / 2 + centerW / 2;
      const rFill = (vB / 10) * trackW * anim;
      ctx.fillStyle = th.cardAlt;
      ctx.beginPath(); ctx.roundRect(rxStart, my - 10, trackW, 18, 5); ctx.fill();
      ctx.fillStyle = th.accent2;
      ctx.beginPath(); ctx.roundRect(rxStart, my - 10, rFill, 18, 5); ctx.fill();
      ctx.textAlign = "left";
      ctx.fillStyle = th.accent2; ctx.font = "900 17px monospace";
      ctx.fillText(vB.toFixed(1), rxStart + trackW + 10, my + 5);
    });

    // Bottom Dimension Comparison Table
    const rows = [
      ["🎒 紧凑/宽松/顶奢", `${cityA.guides.compact.budget.split("/")[0]} / ${cityA.guides.comfort.budget.split("/")[0]} / ${cityA.guides.unlimited.budget.split("/")[0]}`, `${cityB.guides.compact.budget.split("/")[0]} / ${cityB.guides.comfort.budget.split("/")[0]} / ${cityB.guides.unlimited.budget.split("/")[0]}`],
      ["💳 消费与支付", `${cityA.profile.spending.currency} · ${cityA.profile.spending.dining}`, `${cityB.profile.spending.currency} · ${cityB.profile.spending.dining}`],
      ["🚇 交通与网约车", cityA.profile.transit.rideHailing, cityB.profile.transit.rideHailing],
      ["📸 核心必玩", (cityA.profile.highlights.mustDo || []).slice(0, 3).join(" · "), (cityB.profile.highlights.mustDo || []).slice(0, 3).join(" · ")],
      ["🍽️ 招牌必吃", (cityA.profile.highlights.food || []).slice(0, 3).join(" · "), (cityB.profile.highlights.food || []).slice(0, 3).join(" · ")]
    ];

    const tblY = barBoxY + barBoxH + 16;
    const availH = H - tblY - 76;
    const rowH = Math.floor((availH - (rows.length - 1) * 12) / rows.length);

    rows.forEach(([dimLabel, valA, valB], idx) => {
      const ry = tblY + idx * (rowH + 12);
      drawCardBox(ctx, th, pad, ry, W - pad * 2, rowH, null, 10);
      // Center vertical divider
      ctx.strokeStyle = th.isDark ? "rgba(255,255,255,0.12)" : "rgba(0,0,0,0.08)";
      ctx.beginPath(); ctx.moveTo(W / 2, ry + 34); ctx.lineTo(W / 2, ry + rowH - 10); ctx.stroke();

      ctx.fillStyle = th.gold;
      ctx.font = "800 16px 'PingFang SC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(dimLabel, W / 2, ry + 26);
      ctx.textAlign = "left";

      ctx.fillStyle = th.ink;
      ctx.font = `${rowH < 105 ? 14.5 : 16.5}px 'PingFang SC', sans-serif`;
      const colW = (W - pad * 2 - 52) / 2;
      const maxL = Math.max(2, Math.floor((rowH - 36) / 22));
      wrapText(ctx, valA, colW, maxL).forEach((ln, li) => ctx.fillText(ln, pad + 18, ry + 54 + li * 22));
      wrapText(ctx, valB, colW, maxL).forEach((ln, li) => ctx.fillText(ln, W / 2 + 16, ry + 54 + li * 22));
    });

    drawFooter(ctx, th, W, H, `评论区告诉我：${cityA.city} vs ${cityB.city}，你今年更想冲哪一座？`, studioState.watermark);
  }

  /* -------------------------------------------------------------------------
     5. 社媒 4 图连载套图引擎 (P1封面 / P2七维避坑 / P3吃喝玩乐 / P4三档攻略)
     ------------------------------------------------------------------------- */
  function renderCarouselSlideCanvas(ctx, d, slideIdx, th, W, H, progress = 1) {
    if (slideIdx === 3) {
      // Slide 4: 3-tier budget playbook
      const prev = studioState.guideTier;
      studioState.guideTier = "all";
      renderCityGuidesCanvas(ctx, d, th, W, H, progress);
      studioState.guideTier = prev;
      return;
    }

    const pad = 52;
    const isWide = W > H;

    if (slideIdx === 0) {
      // P1: High-impact Magazine / Xiaohongshu Cover
      drawBackdrop(ctx, th, W, H, `SLIDE 1/4 · 目的地深度档案封面`, studioState.watermark);
      const yrTag = d.listGroup === "gateway" ? "全球必去门户城市" : `${d.listGroup} 年度全球精选第 #${d.rank} 名`;

      ctx.fillStyle = th.accent;
      ctx.font = "800 24px 'PingFang SC', monospace";
      ctx.fillText(`★ ${yrTag} · 综合评分 ${Number(d.scores?.overall || 9).toFixed(1)} / 10`, pad, isWide ? 140 : 180);

      ctx.fillStyle = th.ink;
      ctx.font = `900 ${isWide ? 66 : 82}px 'PingFang SC', Georgia, serif`;
      ctx.fillText(fitText(ctx, d.city, W - pad * 2), pad, isWide ? 226 : 290);

      ctx.fillStyle = th.accent2;
      ctx.font = `800 ${isWide ? 32 : 38}px 'PingFang SC', serif`;
      ctx.fillText(`${d.country}  ·  ${d.enCity}`, pad, isWide ? 276 : 352);

      // Divider
      ctx.fillStyle = th.accent;
      ctx.fillRect(pad, isWide ? 298 : 382, 110, 6);

      // Editorial lead
      ctx.fillStyle = th.ink;
      ctx.font = `700 ${isWide ? 24 : 30}px 'PingFang SC', sans-serif`;
      wrapText(ctx, d.headline, W - pad * 2, 3).forEach((ln, i) => {
        ctx.fillText(ln, pad, (isWide ? 344 : 440) + i * (isWide ? 34 : 44));
      });

      // 4 Cover Hook Cards
      const hooks = [
        { k: "🗓 最佳旅行季", v: `${d.bestMonths}（建议 ${d.recommendedDays}）`, c: th.accent2 },
        { k: "🛂 签证门槛",   v: d.visaBrief, c: th.green },
        { k: "🛡️ 安全评级",   v: d.profile.safety.grade, c: th.gold },
        { k: "💰 三档预算",   v: `紧凑 ${d.guides.compact.budget.split("/")[0]}｜顶奢 ${d.guides.unlimited.budget.split("/")[0]}`, c: th.accent }
      ];
      const boxY = isWide ? 470 : 620;
      const cols = isWide ? 4 : 2;
      const gap = 18;
      const cw = (W - pad * 2 - gap * (cols - 1)) / cols;
      const ch = isWide ? 140 : 170;
      hooks.forEach((hk, i) => {
        const cx = pad + (i % cols) * (cw + gap);
        const cy = boxY + Math.floor(i / cols) * (ch + gap);
        drawCardBox(ctx, th, cx, cy, cw, ch, hk.c, 12);
        ctx.fillStyle = hk.c;
        ctx.font = "800 20px 'PingFang SC', sans-serif";
        ctx.fillText(hk.k, cx + 18, cy + 42);
        ctx.fillStyle = th.ink;
        ctx.font = "800 22px 'PingFang SC', sans-serif";
        wrapText(ctx, hk.v, cw - 36, 3).forEach((ln, li) => ctx.fillText(ln, cx + 18, cy + 82 + li * 30));
      });

      // Swipe cue box
      const cueY = H - 180;
      ctx.fillStyle = th.accent;
      ctx.beginPath(); ctx.roundRect(pad, cueY, W - pad * 2, 74, 12); ctx.fill();
      ctx.fillStyle = th.id === "cyber_night" || th.id === "davylab_navy" ? "#091426" : "#FFFFFF";
      ctx.font = "900 24px 'PingFang SC', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("👉 右滑解锁：P2 七维行前避坑 · P3 吃玩必买清单 · P4 三档自由行攻略", W / 2, cueY + 46);
      ctx.textAlign = "left";

      drawFooter(ctx, th, W, H, `先收藏再出发 · 完整 52 城档案见 DAVYLAB 全球旅行档案`, studioState.watermark);
      return;
    }

    if (slideIdx === 1) {
      // P2: Practical Pre-Trip Dossier (Safety, Env, Spending, Language, Transit)
      renderCityDossierCanvas(ctx, d, th, W, H, progress);
      return;
    }

    // P3: Highlights 4-Quadrant (Must-Do, Culture, Must-Eat, Souvenirs) + Media Reviews
    drawBackdrop(ctx, th, W, H, `SLIDE 3/4 · 吃喝玩乐必买清单与权威评价`, studioState.watermark);
    ctx.fillStyle = th.ink;
    ctx.font = `900 ${isWide ? 38 : 44}px 'PingFang SC', Georgia, serif`;
    ctx.fillText(`${d.country} · ${d.city}｜特色玩法与美食手信`, pad, 124);

    const hl = d.profile.highlights;
    const quads = [
      { t: "📸 必打卡旅游项目", col: th.accent,  items: hl.mustDo || [] },
      { t: "🍽️ 地道特色美食",   col: th.gold,    items: hl.food || [] },
      { t: "🎁 特色纪念品伴手礼", col: th.green,  items: hl.souvenirs || [] },
      { t: "🎭 在地文化特色",   col: th.accent2, items: [hl.culture || ""] }
    ];
    const qY = 156;
    const revH = isWide ? 160 : 250;
    const availH = H - qY - revH - 94;
    const gap = 18;
    const cols = 2;
    const cw = (W - pad * 2 - gap) / 2;
    const ch = Math.floor((availH - gap) / 2);

    quads.forEach((q, idx) => {
      const cx = pad + (idx % 2) * (cw + gap);
      const cy = qY + Math.floor(idx / 2) * (ch + gap);
      drawCardBox(ctx, th, cx, cy, cw, ch, q.col, 12);
      ctx.fillStyle = q.col;
      ctx.font = "900 24px 'PingFang SC', sans-serif";
      ctx.fillText(q.t, cx + 20, cy + 42);
      ctx.fillStyle = th.ink;
      ctx.font = `${isWide ? 17 : 20}px 'PingFang SC', sans-serif`;
      let ty = cy + 82;
      q.items.forEach((it, i) => {
        const prefix = q.items.length > 1 ? `0${i + 1}. ` : "";
        wrapText(ctx, `${prefix}${it}`, cw - 40, q.items.length === 1 ? 6 : 2).forEach((ln) => {
          if (ty < cy + ch - 18) { ctx.fillText(ln, cx + 20, ty); ty += (isWide ? 24 : 30); }
        });
        ty += 8;
      });
    });

    const rY = qY + ch * 2 + gap + 18;
    drawCardBox(ctx, th, pad, rY, W - pad * 2, revH, th.gold, 12);
    ctx.fillStyle = th.ink;
    ctx.font = "900 23px 'PingFang SC', sans-serif";
    ctx.fillText("📰 国际权威旅行媒体杂志评价", pad + 20, rY + 40);
    const revs = d.profile.reviews || [];
    const rColW = (W - pad * 2 - 56) / Math.max(1, revs.length);
    revs.forEach((r, idx) => {
      const rx = pad + 20 + idx * (rColW + 16);
      ctx.fillStyle = th.accent;
      ctx.font = "800 19px 'PingFang SC', sans-serif";
      ctx.fillText(`${r.source} · ${r.tag}`, rx, rY + 78);
      ctx.fillStyle = th.sub;
      ctx.font = "18px 'PingFang SC', sans-serif";
      wrapText(ctx, `“${r.quote}”`, rColW - 10, 4).forEach((ln, li) => ctx.fillText(ln, rx, rY + 110 + li * 27));
    });

    drawFooter(ctx, th, W, H, `右滑 P4 查看：紧凑 / 宽松 / 不设限 三档自由行完整攻略 →`, studioState.watermark);
  }

  /* -------------------------------------------------------------------------
     Unified Canvas Dispatcher
     ------------------------------------------------------------------------- */
  function renderCurrentFrame(ctx, W, H, progress = 1) {
    const th = getTheme(studioState.themeId);
    const mode = studioState.mode;
    if (mode === "macro_topic") {
      const ds = window.__finhubBridge?.getState()?.worldTravel?.data || window.state?.worldTravel?.data;
      if (ds && typeof window.drawWorldTravelStyledPoster === "function") {
        window.drawWorldTravelStyledPoster(ctx, ds, studioState.macroLegacyStyle || "pyramid_rank", studioState.macroTopic || "top10", W, H, progress);
        return;
      }
    }
    if (mode === "ranking_top20") {
      renderRankingTop20Canvas(ctx, th, W, H, progress);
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
    if (mode === "city_guides") {
      renderCityGuidesCanvas(ctx, city, th, W, H, progress);
    } else if (mode === "carousel") {
      renderCarouselSlideCanvas(ctx, city, studioState.carouselSlide, th, W, H, progress);
    } else {
      renderCityDossierCanvas(ctx, city, th, W, H, progress);
    }
  }

  /* -------------------------------------------------------------------------
     Blogger Social Copy Generator (小红书 / 公众号一键配文 + Hashtag)
     ------------------------------------------------------------------------- */
  function buildBloggerCopy() {
    const mode = studioState.mode;
    if (mode === "ranking_top20") {
      const yr = studioState.rankYear;
      const top5 = getDestinations().filter((d) => d.listGroup === yr).slice(0, 5);
      return [
        `🔥 建议收藏！${yr} 全球最值得去的 20 个旅行目的地清单出炉！`,
        ``,
        `综合安全指数、汇率性价比、签证门槛与权威杂志口碑，帮你把今年最不踩坑的 20 城整理成一图流👇`,
        `🏆 领跑前五：${top5.map((x) => `#${x.rank} ${x.country}${x.city}(${x.budgetMid})`).join("、")}`,
        ``,
        `✅ 无论你是 ¥4,000+ 短途免签说走就走，还是计划一次人生清单级冰川/极光/海岛远行，这份榜都能直接抄作业！`,
        `💬 评论区留下你最想冲的一座城市，我发你它的【7维避坑档案 + 紧凑/宽松/不设限三档自由行攻略】！`,
        ``,
        `#${yr}旅行清单 #全球旅行目的地 #自由行攻略 #宝藏小众旅行地 #出国旅游 #旅行博主 #DAVYLAB`
      ].join("\n");
    }
    if (mode === "city_pk") {
      const a = getCity(studioState.cityId);
      const b = getCity(studioState.pkCityB);
      if (!a || !b) return "";
      return [
        `⚔️ 纠结党必看！【${a.country}·${a.city}】VS【${b.country}·${b.city}】，到底怎么选？`,
        ``,
        `📊 硬核数据对比：`,
        `• 综合评分：${a.city} ${a.scores.overall} 分 vs ${b.city} ${b.scores.overall} 分`,
        `• 签证政策：${a.city}（${a.visaBrief}） vs ${b.city}（${b.visaBrief}）`,
        `• 参考预算：${a.city} ${a.budgetMid} vs ${b.city} ${b.budgetMid}`,
        `• 必吃必玩：${a.city}看${a.profile.highlights.mustDo[0]}；${b.city}看${b.profile.highlights.mustDo[0]}`,
        ``,
        `💬 如果假期只有一次，这两座城你会把机票投给谁？评论区聊聊！`,
        `#${a.city}旅行 #${b.city}旅行 #旅行目的地对比 #自由行攻略 #出国游怎么选`
      ].join("\n");
    }
    const d = getCity(studioState.cityId);
    if (!d) return "";
    return [
      `🌍 去了不踩坑！${d.country}·${d.city} 终极自由行档案（含 3 档预算直接抄作业）`,
      ``,
      `✨ 为什么值得去：${d.headline}`,
      `🗓 最佳季节：${d.bestMonths}｜建议天数：${d.recommendedDays}｜🛂 ${d.visaBrief}`,
      ``,
      `📂 7 大行前干货速览：`,
      `1️⃣ 安全：${d.profile.safety.grade}（${d.profile.safety.tips}）`,
      `2️⃣ 交通打车：${d.profile.transit.rideHailing}`,
      `3️⃣ 必玩打卡：${d.profile.highlights.mustDo.join(" · ")}`,
      `4️⃣ 必吃美食：${d.profile.highlights.food.join(" · ")}`,
      ``,
      `💰 自由行三档预算参考：`,
      `🎒 紧凑档 ${d.guides.compact.budget}｜🧳 宽松档 ${d.guides.comfort.budget}｜🥂 不设限 ${d.guides.unlimited.budget}`,
      ``,
      `👉 先点收藏再慢慢看，需要同款高清原图或定制路线欢迎留言！`,
      `#${d.country}旅游 #${d.city}攻略 #自由行攻略 #旅行档案 #${d.listGroup === "gateway" ? "全球旅行" : d.listGroup + "旅行清单"}`
    ].join("\n");
  }

  function downloadCanvasPng(canvas, filename) {
    const a = document.createElement("a");
    a.href = canvas.toDataURL("image/png");
    a.download = filename;
    a.click();
  }

  function exportAllCarouselSlides() {
    const d = getCity(studioState.cityId);
    if (!d) return;
    const dim = ASPECTS[studioState.aspect] || ASPECTS["3:4"];
    const th = getTheme(studioState.themeId);
    const off = document.createElement("canvas");
    off.width = dim.w * 2;
    off.height = dim.h * 2;
    const octx = off.getContext("2d");

    [0, 1, 2, 3].forEach((idx) => {
      setTimeout(() => {
        octx.setTransform(2, 0, 0, 2, 0, 0);
        octx.clearRect(0, 0, dim.w, dim.h);
        renderCarouselSlideCanvas(octx, d, idx, th, dim.w, dim.h, 1);
        downloadCanvasPng(off, `DAVYLAB_${d.city}_博主套图P${idx + 1}_${studioState.themeId}_2x.png`);
      }, idx * 280);
    });
    toast(`已启动连续下载：${d.city} 4 张 2× 超清社媒套图（P1–P4）！`);
  }

  function exportStudioVideo() {
    if (!window.DAVYLABMediaExporter) {
      toast("动态视频导出引擎正在加载，请稍候重试");
      return;
    }
    const dim = ASPECTS[studioState.aspect] || ASPECTS["3:4"];
    const th = getTheme(studioState.themeId);
    const d = getCity(studioState.cityId);
    const workName = studioState.mode === "ranking_top20"
      ? `${studioState.rankYear}全球最佳旅行目的地榜`
      : (studioState.mode === "city_pk"
        ? `双城PK_${d?.city}VS${getCity(studioState.pkCityB)?.city}`
        : `旅行档案_${d?.country || ""}${d?.city || ""}`);

    const narration = studioState.mode === "ranking_top20"
      ? `${studioState.rankYear}年全球最佳旅行目的地排行榜出炉，综合安全、汇率性价比与权威杂志口碑精选二十座全球必去城市。`
      : (d ? `${d.country}${d.city}自由行深度档案：${d.headline}。最佳季节${d.bestMonths}，紧凑档预算${d.guides.compact.budget}，宽松档${d.guides.comfort.budget}。` : "");

    window.DAVYLABMediaExporter.openExportModal({
      workName,
      sourceWidth: dim.w,
      sourceHeight: dim.h,
      defaultAspect: studioState.aspect,
      defaultDuration: 15,
      defaultBgm: th.bgm || "oriental_chill",
      defaultNarration: narration,
      bgColor: th.bg,
      isDark: th.isDark,
      renderFrame: (ctx, srcW, srcH, progress) => {
        renderCurrentFrame(ctx, srcW, srcH, Math.min(1, progress * 1.15));
      }
    });
  }

  /* -------------------------------------------------------------------------
     Modal UI
     ------------------------------------------------------------------------- */
  function open(opts = {}) {
    if (opts.mode) studioState.mode = opts.mode;
    if (opts.cityId) studioState.cityId = opts.cityId;
    if (opts.pkCityB) studioState.pkCityB = opts.pkCityB;
    if (opts.rankYear) studioState.rankYear = opts.rankYear;
    if (opts.macroTopic) studioState.macroTopic = opts.macroTopic;

    const old = document.getElementById("wt-creator-studio-backdrop");
    if (old) old.remove();

    const backdrop = document.createElement("div");
    backdrop.id = "wt-creator-studio-backdrop";
    backdrop.className = "wt-studio-backdrop";
    backdrop.onclick = (e) => { if (e.target === backdrop) backdrop.remove(); };
    document.body.appendChild(backdrop);

    const drawModal = () => {
      const list = getDestinations();
      const dim = ASPECTS[studioState.aspect] || ASPECTS["3:4"];
      const cityOpts = (selId) => list.map((x) =>
        `<option value="${esc(x.id)}" ${x.id === selId ? "selected" : ""}>${esc(x.country)} · ${esc(x.city)} (${x.listGroup === "gateway" ? "门户" : x.listGroup + "#" + x.rank})</option>`
      ).join("");

      const legacyStyles = window.WORLD_TRAVEL_POSTER_STYLES || [];
      const legacyTopics = window.WORLD_TRAVEL_POSTER_TOPICS || [];

      let modeControlsHtml = "";
      if (studioState.mode === "city_dossier" || studioState.mode === "city_guides" || studioState.mode === "carousel") {
        modeControlsHtml += `
          <label class="wt-studio-field">
            <span>📍 选择目标城市（52城可选）：</span>
            <select id="wts-city" class="inp" style="padding:5px 8px;font-size:12px;">${cityOpts(studioState.cityId)}</select>
          </label>
        `;
      }
      if (studioState.mode === "city_guides") {
        modeControlsHtml += `
          <label class="wt-studio-field">
            <span>💰 选择攻略档位：</span>
            <select id="wts-tier" class="inp" style="padding:5px 8px;font-size:12px;">
              <option value="all" ${studioState.guideTier === "all" ? "selected" : ""}>三档同屏对比（紧凑 + 宽松 + 不设限）</option>
              <option value="compact" ${studioState.guideTier === "compact" ? "selected" : ""}>🎒 仅紧凑档（高性价比精算单图）</option>
              <option value="comfort" ${studioState.guideTier === "comfort" ? "selected" : ""}>🧳 仅宽松档（舒适品质单图）</option>
              <option value="unlimited" ${studioState.guideTier === "unlimited" ? "selected" : ""}>🥂 仅不设限档（顶奢尊享单图）</option>
            </select>
          </label>
        `;
      }
      if (studioState.mode === "carousel") {
        modeControlsHtml += `
          <div class="wt-studio-field">
            <span>📱 切换 4 图连载分页（支持一键全下）：</span>
            <div class="wt-carousel-strip">
              ${["P1 封面钩子", "P2 七维档案", "P3 吃玩必买", "P4 三档攻略"].map((lbl, i) => `
                <button class="btn-mini" data-slide="${i}" style="${studioState.carouselSlide === i ? "background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" : ""}">${lbl}</button>
              `).join("")}
            </div>
          </div>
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
            <span>📊 榜单排版粒度：</span>
            <select id="wts-rslice" class="inp" style="padding:5px 8px;font-size:12px;">
              <option value="all20" ${studioState.rankSlice === "all20" ? "selected" : ""}>完整 20 城一图流总榜</option>
              <option value="top10" ${studioState.rankSlice === "top10" ? "selected" : ""}>Top 1–10 高清上榜（适合小红书首图）</option>
              <option value="top11_20" ${studioState.rankSlice === "top11_20" ? "selected" : ""}>Top 11–20 高清下榜（适合接续第二图）</option>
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
          <button class="btn-mini" style="background:#2E6B5E;color:#fff;border-color:#2E6B5E;" id="wts-open-single-visa">🛂 切换至单国签证一图流工坊 →</button>
        `;
      }

      const copyText = buildBloggerCopy();

      backdrop.innerHTML = `
        <div class="wt-studio-modal">
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
            <div>
              <strong style="font-size:16px;">🎬 旅行博主素材制作中心（Travel Creator Studio）</strong>
              <div style="font-size:11px;color:var(--ink-muted);">城市旅行档案 · 三档攻略 · Top20排行榜 · 双城PK · 4图小红书套图与配文一站式生成</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;">
              ${studioState.mode === "carousel" ? `<button class="btn-mini" style="background:#D97706;color:#fff;border-color:#D97706;font-weight:700;" id="wts-dl-all4">📦 一键批量下载 P1–P4 套图</button>` : ""}
              <button class="btn-mini" style="background:#2E6B5E;color:#fff;border-color:#2E6B5E;font-weight:700;" id="wts-dl-png">⬇ 下载 2× 超清 PNG</button>
              <button class="btn-mini" style="background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" id="wts-exp-vid">🎬 导出动态视频</button>
              <button class="btn-mini" id="wts-close">✕ 关闭</button>
            </div>
          </div>

          <div class="wt-studio-mode-tabs">
            ${[
              ["city_dossier",  "📑 城市旅行档案"],
              ["city_guides",   "🗺️ 三档自由行攻略"],
              ["ranking_top20", "🏆 Top20 排行榜"],
              ["city_pk",       "⚔️ 双城 PK 对比"],
              ["carousel",      "📱 4图博主套图"],
              ["macro_topic",   "🌍 宏观/酒店/签证"]
            ].map(([k, l]) => `
              <button class="wt-studio-mode-btn ${studioState.mode === k ? "active" : ""}" data-mode="${k}">${l}</button>
            `).join("")}
          </div>

          <div class="wt-studio-body">
            <div class="wt-studio-controls">
              ${modeControlsHtml}
              ${studioState.mode !== "macro_topic" ? `
                <label class="wt-studio-field">
                  <span>🎨 博主视觉皮肤（6套高定）：</span>
                  <select id="wts-theme" class="inp" style="padding:5px 8px;font-size:12px;">
                    ${STUDIO_THEMES.map((t) => `<option value="${t.id}" ${studioState.themeId === t.id ? "selected" : ""}>${esc(t.label)}</option>`).join("")}
                  </select>
                </label>
                <label class="wt-studio-field">
                  <span>📐 导出画幅比例：</span>
                  <select id="wts-aspect" class="inp" style="padding:5px 8px;font-size:12px;">
                    ${Object.entries(ASPECTS).map(([k, v]) => `<option value="${k}" ${studioState.aspect === k ? "selected" : ""}>${esc(v.label)}</option>`).join("")}
                  </select>
                </label>
                <label class="wt-studio-field">
                  <span>✍ 自定义博主署名水印：</span>
                  <input id="wts-watermark" class="inp" type="text" value="${esc(studioState.watermark)}" style="padding:5px 8px;font-size:12px;" placeholder="输入你的账号名/栏目名" />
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
              <canvas id="wts-preview-canvas" style="max-width:100%;max-height:70vh;height:auto;border-radius:5px;box-shadow:0 14px 36px rgba(0,0,0,0.48);"></canvas>
              <div class="mono" style="font-size:11px;color:#94A3B8;">实时 2× 超清矢量画布渲染 · 输出尺寸 ${dim.w * 2} × ${dim.h * 2} px</div>
            </div>
          </div>
        </div>
      `;

      const canvas = backdrop.querySelector("#wts-preview-canvas");
      const cw = studioState.mode === "macro_topic" ? 1080 : dim.w;
      const ch = studioState.mode === "macro_topic" ? 1440 : dim.h;
      canvas.width = cw * 2;
      canvas.height = ch * 2;
      const ctx = canvas.getContext("2d");
      ctx.setTransform(2, 0, 0, 2, 0, 0);
      renderCurrentFrame(ctx, cw, ch, 1);

      // Bindings
      backdrop.querySelectorAll("[data-mode]").forEach((btn) => {
        btn.onclick = () => { studioState.mode = btn.dataset.mode; drawModal(); };
      });
      backdrop.querySelectorAll("[data-slide]").forEach((btn) => {
        btn.onclick = () => { studioState.carouselSlide = Number(btn.dataset.slide); drawModal(); };
      });
      const bindSel = (sel, key) => {
        const el = backdrop.querySelector(sel);
        if (el) el.onchange = (e) => { studioState[key] = e.target.value; drawModal(); };
      };
      bindSel("#wts-city", "cityId");
      bindSel("#wts-city-b", "pkCityB");
      bindSel("#wts-tier", "guideTier");
      bindSel("#wts-ryear", "rankYear");
      bindSel("#wts-rslice", "rankSlice");
      bindSel("#wts-rcont", "rankContinent");
      bindSel("#wts-theme", "themeId");
      bindSel("#wts-aspect", "aspect");
      bindSel("#wts-mtopic", "macroTopic");
      bindSel("#wts-mstyle", "macroLegacyStyle");

      const wmInp = backdrop.querySelector("#wts-watermark");
      if (wmInp) {
        wmInp.onchange = (e) => { studioState.watermark = e.target.value.trim() || "DAVYLAB · 全球旅行档案"; drawModal(); };
      }

      const copyBtn = backdrop.querySelector("#wts-copy-btn");
      if (copyBtn) {
        copyBtn.onclick = () => {
          const ta = backdrop.querySelector("#wts-copy-ta");
          if (ta) {
            navigator.clipboard?.writeText(ta.value).then(() => toast("已复制博主社媒配文与标签！")).catch(() => {
              ta.select(); document.execCommand("copy"); toast("已复制配文！");
            });
          }
        };
      }

      const singleVisaBtn = backdrop.querySelector("#wts-open-single-visa");
      if (singleVisaBtn) {
        singleVisaBtn.onclick = () => {
          backdrop.remove();
          if (typeof window.openSingleVisaPoster === "function") window.openSingleVisaPoster("JP");
        };
      }

      const dlAllBtn = backdrop.querySelector("#wts-dl-all4");
      if (dlAllBtn) dlAllBtn.onclick = exportAllCarouselSlides;

      backdrop.querySelector("#wts-dl-png").onclick = () => {
        const d = getCity(studioState.cityId);
        const tag = studioState.mode === "ranking_top20"
          ? `${studioState.rankYear}_${studioState.rankSlice}`
          : (studioState.mode === "city_pk" ? `${d?.city}_VS_${getCity(studioState.pkCityB)?.city}` : `${d?.city || "travel"}_${studioState.mode}`);
        downloadCanvasPng(canvas, `DAVYLAB_${tag}_${studioState.themeId}_2x.png`);
        toast("已导出 2× 超清 PNG 海报！");
      };

      backdrop.querySelector("#wts-exp-vid").onclick = () => { backdrop.remove(); exportStudioVideo(); };
      backdrop.querySelector("#wts-close").onclick = () => backdrop.remove();
    };

    drawModal();
  }

  window.FinHubTravelStudio = {
    open,
    getThemes: () => STUDIO_THEMES,
    buildBloggerCopy,
    renderCurrentFrame
  };
})();
