/* ==========================================================================
   FinHub Financial Cyber Upgrade · 4-Layer Supply Chain Poster Studio (v1.0)
   - Formats: 3:4 Paginated 4-Card Pack (1080x1440) | Single Long Infographic | 9:16 Motion
   - Themes:  Paper Editorial | Obsidian Terminal | Crimson Headline | Institutional Emerald
   - Exports: 2x HD PNG (single / batch) & MP4/WebM/GIF via window.DAVYLABMediaExporter
   - Brand:   Official QR (/assets/davylab-mp-qr.png) with quiet zone + 5-item CTA footer
   ========================================================================== */
(function () {
  'use strict';

  const QR_ASSET_URL = '/assets/davylab-mp-qr.png';

  const FALLBACK_TITLE_PRESETS = [
    { id: 'live_temp',     tagZh: '今日温度', zh: '金融安全降温44分，四层低吸图' },
    { id: 'live_leader',   tagZh: '领涨/温差', zh: '中美网安共振，普通人看这四层' },
    { id: 'live_catalyst', tagZh: '周期主线', zh: '2026金融换锁潮：普通人看四层' }
  ];

  const POSTER_THEMES = {
    paper: {
      zh: '暖纸杂志风', en: 'Paper Editorial', isDark: false,
      bg: '#F7F4EC', card: '#FCFBF8', cardAlt: '#EFE9DC', border: 'rgba(35,33,30,0.15)', strong: '#23211E',
      ink: '#1A1918', muted: '#5C5750', accent: '#B4822A', accentSoft: 'rgba(180,130,42,0.12)',
      up: '#C0392B', down: '#1E7E53', danger: '#C0392B', warn: '#C2590A', safe: '#1E7E53',
      bannerBg: '#23211E', bannerInk: '#FCFBF8', bannerSub: '#E5B85B'
    },
    obsidian: {
      zh: '暗夜终端', en: 'Obsidian Terminal', isDark: true,
      bg: '#0C1118', card: '#141B26', cardAlt: '#1A2433', border: 'rgba(110,175,215,0.22)', strong: '#38BDF8',
      ink: '#F1F5F9', muted: '#94A3B8', accent: '#38BDF8', accentSoft: 'rgba(56,189,248,0.14)',
      up: '#F87171', down: '#34D399', danger: '#F87171', warn: '#FB923C', safe: '#34D399',
      bannerBg: '#091827', bannerInk: '#F8FAFC', bannerSub: '#38BDF8'
    },
    crimson: {
      zh: '东方红金', en: 'Crimson Headline', isDark: false,
      bg: '#FAF5F2', card: '#FFFFFF', cardAlt: '#F4E8E2', border: 'rgba(155,34,38,0.18)', strong: '#8B1E24',
      ink: '#211515', muted: '#695351', accent: '#A82026', accentSoft: 'rgba(168,32,38,0.10)',
      up: '#B91C1C', down: '#16794B', danger: '#B91C1C', warn: '#C2590A', safe: '#16794B',
      bannerBg: '#6E1419', bannerInk: '#FFF9F5', bannerSub: '#F5C469'
    },
    emerald: {
      zh: '机构冷绿', en: 'Institutional Emerald', isDark: true,
      bg: '#0E1917', card: '#162623', cardAlt: '#1D322E', border: 'rgba(52,211,153,0.22)', strong: '#D4A853',
      ink: '#EEF6F3', muted: '#9BB5AC', accent: '#D4A853', accentSoft: 'rgba(212,168,83,0.14)',
      up: '#F87171', down: '#34D399', danger: '#F87171', warn: '#FBBF24', safe: '#34D399',
      bannerBg: '#091210', bannerInk: '#F2FAF7', bannerSub: '#34D399'
    }
  };

  const POSTER_FORMATS = {
    social_34:    { zh: '3:4 小绿书四页套图 (1080×1440)', en: '3:4 4-Slide Pack (1080×1440)', w: 1080, h: 1440, aspect: '3:4', pages: 4 },
    single_long:  { zh: '一图读懂四层供应链 (单张长图)',  en: 'Single Long Infographic',      w: 1080, h: 2240, aspect: 'original', pages: 1 },
    vertical_916: { zh: '9:16 竖屏动态海报 (1080×1920)',  en: '9:16 Vertical Motion',         w: 1080, h: 1920, aspect: '9:16', pages: 1 }
  };

  const studioState = {
    open: false,
    format: 'social_34',
    theme: 'paper',
    titleId: 'live_temp',
    customTitle: '',
    catalystMode: 'live', // live | benchmark | custom
    customCatalystTitle: '',
    customCatalystSummary: '',
    pageIdx: 0,
    qrImg: null,
    qrStatus: 'idle', // idle | loading | loaded | error
    modalEl: null
  };

  function getLang() {
    try {
      if (window.__finhubBridge && typeof window.__finhubBridge.getLang === 'function') {
        return window.__finhubBridge.getLang() || 'zh';
      }
    } catch (_) {}
    return 'zh';
  }

  function toast(msg) {
    try {
      if (window.__finhubBridge && typeof window.__finhubBridge.showToast === 'function') {
        window.__finhubBridge.showToast(msg);
        return;
      }
    } catch (_) {}
    console.log('[FinSecPoster]', msg);
  }

  function getData() {
    if (window.FinHubFinSecRadar && typeof window.FinHubFinSecRadar.getData === 'function') {
      return window.FinHubFinSecRadar.getData();
    }
    return null;
  }

  function ensureQrLoaded(cb) {
    if (studioState.qrStatus === 'loaded' && studioState.qrImg) {
      if (cb) cb(studioState.qrImg);
      return;
    }
    if (studioState.qrStatus === 'loading') return;
    studioState.qrStatus = 'loading';
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      studioState.qrImg = img;
      studioState.qrStatus = 'loaded';
      if (studioState.open) renderPreviewCanvas();
      if (cb) cb(img);
    };
    img.onerror = () => {
      studioState.qrStatus = 'error';
      if (studioState.open) renderPreviewCanvas();
      if (cb) cb(null);
    };
    img.src = QR_ASSET_URL;
  }

  function fmtPct(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return '--';
    return `${n > 0 ? '+' : ''}${n.toFixed(2)}%`;
  }

  function getDynamicHeadlines(d) {
    if (d && Array.isArray(d.dynamicHeadlines) && d.dynamicHeadlines.length >= 3) {
      return d.dynamicHeadlines;
    }
    const temp = Math.round(Number(d?.metrics?.cnPulseTemp ?? 44));
    const h1 = temp >= 72
      ? `网安脉冲${temp}分！防追高看这四层`
      : (temp < 48 ? `金融安全降温${temp}分，四层低吸图` : `金融安全温度${temp}分，四层轮动图`);
    return [
      { id: 'live_temp', tagZh: '今日温度', zh: h1, charCount: Array.from(h1).length },
      ...FALLBACK_TITLE_PRESETS.slice(1).map((x) => ({ ...x, charCount: Array.from(x.zh).length }))
    ];
  }

  function getSelectedTitle(d) {
    const manual = String(studioState.customTitle || '').trim();
    if (manual) return manual;
    const list = getDynamicHeadlines(d || getData());
    const found = list.find((t) => t.id === studioState.titleId) || list[0];
    return found ? found.zh : FALLBACK_TITLE_PRESETS[0].zh;
  }

  function resolveCatalyst(d) {
    const data = d || getData();
    const todayDate = String(data?.fetchedAt || '2026-12-28').slice(0, 10);
    if (studioState.catalystMode === 'custom') {
      return {
        badgeZh: `自定义实时催化 · ${todayDate}`,
        titleZh: String(studioState.customCatalystTitle || '').trim() || '今日金融安全突发与主线观察',
        summaryZh: String(studioState.customCatalystSummary || '').trim() || '可在左侧输入今日最新金融网安快讯、大行招标或监管政策要点，即时生成合规海报。',
        isDanger: true
      };
    }
    if (studioState.catalystMode === 'benchmark' && (data?.historicalBenchmark || data?.triggerCase)) {
      const bm = data.historicalBenchmark || data.triggerCase;
      return {
        badgeZh: bm.badgeZh || `历史典型标杆案 · ${bm.date}`,
        titleZh: bm.titleZh,
        summaryZh: bm.summaryZh,
        isDanger: false
      };
    }
    if (data?.liveCatalyst) {
      return {
        badgeZh: data.liveCatalyst.badgeZh,
        titleZh: data.liveCatalyst.titleZh,
        summaryZh: data.liveCatalyst.summaryZh,
        isDanger: data.liveCatalyst.tier !== 'market_signal'
      };
    }
    const tc = data?.triggerCase || {};
    return {
      badgeZh: `标杆案例 · ${tc.date || todayDate}`,
      titleZh: tc.titleZh || '全球金融网络韧性升级观察',
      summaryZh: tc.summaryZh || '',
      isDanger: true
    };
  }

  // ==================== CANVAS DRAWING PRIMITIVES ====================
  function roundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function fillCard(ctx, x, y, w, h, r, fill, stroke) {
    roundRect(ctx, x, y, w, h, r);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }

  function wrapLines(ctx, text, maxWidth, maxLines) {
    const chars = Array.from(String(text || ''));
    const lines = [];
    let cur = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === '\n') {
        lines.push(cur);
        cur = '';
        continue;
      }
      const next = cur + ch;
      if (ctx.measureText(next).width > maxWidth && cur.length > 0) {
        lines.push(cur);
        cur = ch;
        if (maxLines && lines.length >= maxLines) break;
      } else {
        cur = next;
      }
    }
    if (cur && (!maxLines || lines.length < maxLines)) {
      lines.push(cur);
    }
    if (maxLines && lines.length > maxLines) {
      lines.length = maxLines;
    }
    return lines;
  }

  function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const lines = wrapLines(ctx, text, maxWidth, maxLines);
    lines.forEach((line, idx) => {
      ctx.fillText(line, x, y + idx * lineHeight);
    });
    return y + lines.length * lineHeight;
  }

  function drawBadge(ctx, text, x, y, bg, fg, fontSize = 20) {
    ctx.save();
    ctx.font = `700 ${fontSize}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    const tw = ctx.measureText(text).width;
    const padX = 14;
    const h = fontSize + 14;
    fillCard(ctx, x, y, tw + padX * 2, h, 8, bg, null);
    ctx.fillStyle = fg;
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + padX, y + h / 2 + 1);
    ctx.restore();
    return tw + padX * 2;
  }

  function drawSlideHeader(ctx, W, th, eyebrow, title, pageLabel) {
    const pad = 54;
    // Top hairline accent
    ctx.fillStyle = th.accent;
    ctx.fillRect(pad, 44, 68, 5);

    ctx.fillStyle = th.muted;
    ctx.font = '700 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(eyebrow, pad, 60);

    if (pageLabel) {
      ctx.save();
      ctx.font = '800 22px "Consolas", "PingFang SC", monospace';
      const pw = ctx.measureText(pageLabel).width;
      fillCard(ctx, W - pad - pw - 28, 50, pw + 28, 38, 19, th.accentSoft, th.accent);
      ctx.fillStyle = th.accent;
      ctx.textBaseline = 'middle';
      ctx.fillText(pageLabel, W - pad - pw - 14, 70);
      ctx.restore();
    }

    ctx.fillStyle = th.ink;
    ctx.font = '800 42px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(title, pad, 94);

    ctx.strokeStyle = th.border;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, 154);
    ctx.lineTo(W - pad, 154);
    ctx.stroke();
    return 174;
  }

  function drawCompactFooter(ctx, W, H, th, leftNote, rightNote) {
    const pad = 54;
    const y = H - 56;
    ctx.strokeStyle = th.border;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad, y - 16);
    ctx.lineTo(W - pad, y - 16);
    ctx.stroke();

    ctx.fillStyle = th.muted;
    ctx.font = '600 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(leftNote, pad, y + 6);

    ctx.save();
    ctx.font = '700 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    const rw = ctx.measureText(rightNote).width;
    ctx.fillStyle = th.accent;
    ctx.fillText(rightNote, W - pad - rw, y + 6);
    ctx.restore();
  }

  function drawOfficialQrOutroBox(ctx, x, y, w, h, th, dateStr) {
    fillCard(ctx, x, y, w, h, 16, th.bannerBg, th.accent);

    // Right QR white quiet-zone container (strict 1:1 original image, >=12px quiet zone)
    const qrBoxSize = Math.min(h - 36, 176);
    const qrX = x + w - qrBoxSize - 24;
    const qrY = y + Math.round((h - qrBoxSize) / 2);
    fillCard(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 12, '#FFFFFF', 'rgba(0,0,0,0.08)');

    const quiet = 12;
    if (studioState.qrImg && studioState.qrStatus === 'loaded') {
      ctx.drawImage(studioState.qrImg, qrX + quiet, qrY + quiet, qrBoxSize - quiet * 2, qrBoxSize - quiet * 2);
    } else {
      ctx.fillStyle = '#334155';
      ctx.font = '600 16px "PingFang SC", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('官方二维码', qrX + 38, qrY + qrBoxSize / 2 - 12);
      ctx.fillText('加载中...', qrX + 46, qrY + qrBoxSize / 2 + 14);
    }

    // Left 5-item compliance CTA (收藏 · 转发 · 关注 DAVYLAB 公众号 · 官方二维码 · By DAVYLAB)
    const textMaxW = w - qrBoxSize - 76;
    const tx = x + 28;

    drawBadge(ctx, '收藏 · 转发 · 关注 DAVYLAB 公众号', tx, y + 16, th.accent, '#FFFFFF', 18);

    ctx.fillStyle = th.bannerInk;
    ctx.font = '800 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('扫码关注 DAVYLAB 公众号', tx, y + 56);

    ctx.fillStyle = th.bannerSub;
    ctx.font = '600 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    drawWrappedText(
      ctx,
      '持续跟踪金融安全升级、A 股四层供应链与全球先行指标，欢迎点赞、收藏、转发。',
      tx,
      y + 90,
      textMaxW,
      24,
      2
    );

    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    ctx.font = '700 16px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`By DAVYLAB  ·  FinHub 财智中枢  ·  ${dateStr || '2026-12-28'}`, tx, y + h - 54);

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '500 13.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    drawWrappedText(
      ctx,
      '风险提示：市场有风险，投资需谨慎。内容及所列标的仅为行业研究与信息整理，不构成任何具体证券买卖或投资建议。',
      tx,
      y + h - 32,
      textMaxW,
      17,
      2
    );
  }

  function drawLayerBlock(ctx, x, y, w, h, th, layer, compact = false) {
    fillCard(ctx, x, y, w, h, 14, th.card, th.border);
    // Left accent strip
    ctx.fillStyle = th.accent;
    roundRect(ctx, x, y, 7, h, 4);
    ctx.fill();

    const padX = 24;
    let cy = y + (compact ? 16 : 20);

    // Tier label & stats pill
    ctx.fillStyle = th.accent;
    ctx.font = `800 ${compact ? 19 : 21}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(`${layer.tierCode}  ·  ${layer.windowZh}`, x + padX, cy);

    const avgStr = `层均 ${fmtPct(layer.stats?.avgPct)} · 均换手 ${Number(layer.stats?.avgTurnover || 0).toFixed(1)}%`;
    ctx.save();
    ctx.font = '700 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    const sw = ctx.measureText(avgStr).width;
    const pillColor = (layer.stats?.avgPct || 0) >= 0 ? th.up : th.down;
    fillCard(ctx, x + w - sw - 38, cy - 4, sw + 22, 32, 16, th.cardAlt, th.border);
    ctx.fillStyle = pillColor;
    ctx.textBaseline = 'middle';
    ctx.fillText(avgStr, x + w - sw - 27, cy + 12);
    ctx.restore();

    cy += compact ? 30 : 34;
    ctx.fillStyle = th.ink;
    ctx.font = `800 ${compact ? 26 : 30}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    ctx.textBaseline = 'top';
    ctx.fillText(layer.nameZh, x + padX, cy);

    cy += compact ? 36 : 42;
    ctx.fillStyle = th.muted;
    ctx.font = `500 ${compact ? 19 : 21}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    cy = drawWrappedText(ctx, layer.thesisZh, x + padX, cy, w - padX * 2, compact ? 26 : 29, 2);
    cy += compact ? 10 : 14;

    // Stocks 2x2 grid
    const stocks = (layer.stocks || []).slice(0, 4);
    const colW = (w - padX * 2 - 14) / 2;
    const rowH = compact ? 74 : 92;
    stocks.forEach((st, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const sx = x + padX + col * (colW + 14);
      const sy = cy + row * (rowH + 10);
      fillCard(ctx, sx, sy, colW, rowH, 10, th.cardAlt, th.border);

      ctx.fillStyle = th.ink;
      ctx.font = `800 ${compact ? 21 : 23}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      ctx.textBaseline = 'top';
      ctx.fillText(`${st.name}`, sx + 14, sy + 10);

      ctx.fillStyle = th.muted;
      ctx.font = '600 17px "Consolas", monospace';
      const nameW = ctx.measureText(st.name).width;
      ctx.fillText(st.code, sx + 22 + nameW, sy + 14);

      const pctText = fmtPct(st.pct);
      ctx.save();
      ctx.font = `800 ${compact ? 21 : 23}px "Consolas", "PingFang SC", monospace`;
      const pw = ctx.measureText(pctText).width;
      ctx.fillStyle = Number(st.pct) >= 0 ? th.up : th.down;
      ctx.fillText(pctText, sx + colW - pw - 14, sy + 10);
      ctx.restore();

      ctx.fillStyle = th.muted;
      ctx.font = `500 ${compact ? 16 : 18}px "PingFang SC", "Microsoft YaHei", sans-serif`;
      drawWrappedText(ctx, st.roleZh, sx + 14, sy + (compact ? 40 : 44), colW - 28, 22, compact ? 1 : 2);
    });

    // Global benchmark footer line
    const bmY = y + h - 32;
    ctx.fillStyle = th.muted;
    ctx.font = '600 17px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(`海外风向标对标：${(layer.globalBenchmarks || []).join(' / ')}`, x + padX, bmY);
  }

  // ==================== 3:4 FOUR-SLIDE DECK RENDERERS ====================
  function drawSlide1Cover(ctx, W, H, th, d) {
    const pad = 54;
    const m = d.metrics;
    const cat = resolveCatalyst(d);
    const mainTitle = getSelectedTitle(d);

    // Measure main title dynamically to eliminate excess blank gap on 1-line headlines
    ctx.save();
    ctx.font = '900 56px "PingFang SC", "Microsoft YaHei", sans-serif';
    const titleLines = wrapLines(ctx, mainTitle, W - pad * 2 - 64, 2);
    ctx.restore();

    const isOneLine = titleLines.length <= 1;
    const heroH = isOneLine ? 364 : 424;

    // Top Hero Dark Banner
    fillCard(ctx, pad, 44, W - pad * 2, heroH, 20, th.bannerBg, th.accent);
    drawBadge(ctx, 'FINHUB 深度产业图谱 · 01 / 04', pad + 32, 74, th.accent, '#FFFFFF', 20);

    // Main Title
    ctx.fillStyle = th.bannerInk;
    ctx.font = '900 56px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'top';
    titleLines.forEach((line, idx) => {
      ctx.fillText(line, pad + 32, 130 + idx * 68);
    });

    // Dynamic Subtitle right below actual title lines
    const subY = 130 + titleLines.length * 68 + (isOneLine ? 24 : 16);
    ctx.fillStyle = th.bannerSub;
    ctx.font = '600 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    drawWrappedText(
      ctx,
      'AI 攻防失衡 × 后量子密码（PQC）换锁 × 金融信创深水区\n普通人如何看懂真上游，避开新闻脉冲收割？',
      pad + 32,
      subY,
      W - pad * 2 - 64,
      35,
      2
    );

    ctx.fillStyle = 'rgba(255,255,255,0.72)';
    ctx.font = '600 19px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`A 股核心主线 + 全球网安风向标  ·  实时数据 ${d.fetchedAt || '2026-12-28'}`, pad + 32, 44 + heroH - 44);

    // Live Catalyst / Benchmark Card (auto-adapts to today's signal or 72h breaking event)
    const yCase = 44 + heroH + 22;
    const caseH = isOneLine ? 248 : 220;
    fillCard(ctx, pad, yCase, W - pad * 2, caseH, 16, th.card, th.border);
    drawBadge(ctx, cat.badgeZh, pad + 24, yCase + 20, cat.isDanger ? th.danger : th.accent, '#FFFFFF', 19);
    ctx.fillStyle = th.ink;
    ctx.font = '800 26px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'top';
    const catTitleEndY = drawWrappedText(ctx, cat.titleZh, pad + 24, yCase + 62, W - pad * 2 - 48, 34, 2);

    ctx.fillStyle = th.muted;
    ctx.font = '500 21px "PingFang SC", "Microsoft YaHei", sans-serif';
    drawWrappedText(ctx, cat.summaryZh, pad + 24, catTitleEndY + 8, W - pad * 2 - 48, 30, 3);

    // Key Misconception Correction Callout
    const yCorr = yCase + caseH + 20;
    const corrH = 152;
    fillCard(ctx, pad, yCorr, W - pad * 2, corrH, 16, th.accentSoft, th.accent);
    ctx.fillStyle = th.accent;
    ctx.font = '800 24px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('核心认知纠偏：别去买铜和硅，看懂真正的“数字原材料”', pad + 26, yCorr + 20);

    ctx.fillStyle = th.ink;
    ctx.font = '600 21.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    drawWrappedText(
      ctx,
      '金融安全升级是大额高毛利 IT 资本开支，钱真正流向：L1 密码芯片/HSM → L2 AI反欺诈/身份 → L3 金融核心信创 → L4 主题 ETF 底仓。',
      pad + 26,
      yCorr + 60,
      W - pad * 2 - 52,
      33,
      2
    );

    // Dual-Market Live Temperature Cards
    const yDual = yCorr + corrH + 20;
    const halfW = (W - pad * 2 - 20) / 2;
    const dualH = 276;

    // Left: A-Share Pulse
    fillCard(ctx, pad, yDual, halfW, dualH, 16, th.card, th.border);
    ctx.fillStyle = th.muted;
    ctx.font = '700 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('A 股金融安全情绪温度', pad + 22, yDual + 22);

    const pulseColor = m.cnPulseZone.level === 'danger' ? th.danger : (m.cnPulseZone.level === 'safe' ? th.safe : th.warn);
    ctx.fillStyle = pulseColor;
    ctx.font = '900 58px "Consolas", "PingFang SC", sans-serif';
    ctx.fillText(`${m.cnPulseTemp}`, pad + 22, yDual + 58);
    ctx.font = '700 22px "PingFang SC", sans-serif';
    ctx.fillText('/ 100', pad + 104, yDual + 88);

    drawBadge(ctx, m.cnPulseZone.labelZh, pad + 22, yDual + 132, pulseColor, '#FFFFFF', 19);
    ctx.fillStyle = th.muted;
    ctx.font = '600 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`链条均涨 ${fmtPct(m.cnStockAvgPct)}  ·  超额沪深300 ${fmtPct(m.cnExcessPct)}`, pad + 22, yDual + 184);
    ctx.fillText(`均换手 ${Number(m.cnStockAvgTurnover).toFixed(2)}%  ·  ≥72 脉冲严禁追高`, pad + 22, yDual + 220);

    // Right: Global Bellwether
    const rx = pad + halfW + 20;
    fillCard(ctx, rx, yDual, halfW, dualH, 16, th.card, th.border);
    ctx.fillStyle = th.muted;
    ctx.font = '700 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('全球网安风向标（美股领先指标）', rx + 22, yDual + 22);

    ctx.fillStyle = th.accent;
    ctx.font = '900 58px "Consolas", "PingFang SC", sans-serif';
    ctx.fillText(`${m.globalMomentum}`, rx + 22, yDual + 58);
    ctx.font = '700 22px "PingFang SC", sans-serif';
    ctx.fillText('/ 100', rx + 104, yDual + 88);

    drawBadge(ctx, m.resonance.labelZh, rx + 22, yDual + 132, th.bannerBg, th.bannerSub, 18);
    ctx.fillStyle = th.muted;
    ctx.font = '600 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(`美股网安 ETF ${fmtPct(m.globalEtfAvgPct)}  ·  A股ETF ${fmtPct(m.cnEtfAvgPct)}`, rx + 22, yDual + 184);
    ctx.fillText(`海外 - A 股温差 ${fmtPct(m.crossSpread)}（领先1–2季）`, rx + 22, yDual + 220);

    // 4-KPI compact strip
    const yKpi = Math.min(yDual + dualH + 20, H - 194);
    const kw = (W - pad * 2 - 36) / 4;
    (d.kpis || []).slice(0, 4).forEach((k, i) => {
      const kx = pad + i * (kw + 12);
      fillCard(ctx, kx, yKpi, kw, 114, 12, th.cardAlt, th.border);
      ctx.fillStyle = th.ink;
      ctx.font = '900 29px "Consolas", "PingFang SC", sans-serif';
      ctx.fillText(k.value, kx + 14, yKpi + 14);
      ctx.font = '700 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillStyle = th.muted;
      drawWrappedText(ctx, k.labelZh, kx + 14, yKpi + 54, kw - 24, 24, 2);
    });

    drawCompactFooter(ctx, W, H, th, '风险提示：市场有风险，投资需谨慎；仅供研究参考，不构成投资建议', '左滑看四层供应链 →');
  }

  function drawSlide2Upstream(ctx, W, H, th, d) {
    const pad = 54;
    let cy = drawSlideHeader(ctx, W, th, 'A 股主线 × 全球映射 · 四层供应链（上）', '真上游卖水人：硬件换锁 & AI 止损', '02 / 04');

    const layers = d.supplyChainLayers || [];
    if (layers[0]) {
      drawLayerBlock(ctx, pad, cy, W - pad * 2, 540, th, layers[0], false);
      cy += 564;
    }
    if (layers[1]) {
      drawLayerBlock(ctx, pad, cy, W - pad * 2, 540, th, layers[1], false);
    }

    drawCompactFooter(ctx, W, H, th, '风险提示：市场有风险，投资需谨慎；所列代码仅为产业链样本，不构成投资建议', '02 / 04 · FinHub');
  }

  function drawSlide3MidAndEtf(ctx, W, H, th, d) {
    const pad = 54;
    let cy = drawSlideHeader(ctx, W, th, 'A 股主线 × 全球映射 · 四层供应链（下）', '核心信创底座 + 普通人 ETF 底仓', '03 / 04');

    const layers = d.supplyChainLayers || [];
    if (layers[2]) {
      drawLayerBlock(ctx, pad, cy, W - pad * 2, 516, th, layers[2], false);
      cy += 538;
    }

    // L4 Core ETF Anchor Block
    fillCard(ctx, pad, cy, W - pad * 2, 376, 14, th.card, th.border);
    ctx.fillStyle = th.safe;
    roundRect(ctx, pad, cy, 7, 376, 4);
    ctx.fill();

    ctx.fillStyle = th.safe;
    ctx.font = '800 21px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText('L4 · 指数底仓工具（普通人 60%–70% 核心配置，防单票暴雷）', pad + 24, cy + 20);

    ctx.fillStyle = th.ink;
    ctx.font = '800 29px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('A 股金融科技 / 信创 / 软件主题 ETF', pad + 24, cy + 54);

    const etfs = (d.cnEtfs || []).slice(0, 4);
    const ew = (W - pad * 2 - 48 - 16) / 2;
    const eh = 112;
    etfs.forEach((e, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const ex = pad + 24 + col * (ew + 16);
      const ey = cy + 106 + row * (eh + 14);
      fillCard(ctx, ex, ey, ew, eh, 10, th.cardAlt, th.border);

      ctx.fillStyle = th.ink;
      ctx.font = '800 23px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`${e.name} (${e.code})`, ex + 16, ey + 14);

      const pctStr = fmtPct(e.pct);
      ctx.save();
      ctx.font = '800 24px "Consolas", monospace';
      const pw = ctx.measureText(pctStr).width;
      ctx.fillStyle = Number(e.pct) >= 0 ? th.up : th.down;
      ctx.fillText(pctStr, ex + ew - pw - 16, ey + 14);
      ctx.restore();

      ctx.fillStyle = th.muted;
      ctx.font = '600 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`现价 ¥${Number(e.price).toFixed(3)} · 换手 ${Number(e.turnover || 0).toFixed(1)}%`, ex + 16, ey + 48);
      ctx.font = '500 17px "PingFang SC", "Microsoft YaHei", sans-serif';
      drawWrappedText(ctx, e.roleZh, ex + 16, ey + 78, ew - 32, 22, 1);
    });

    cy += 398;
    // Global Bellwethers Compact Strip
    fillCard(ctx, pad, cy, W - pad * 2, 222, 14, th.cardAlt, th.border);
    ctx.fillStyle = th.ink;
    ctx.font = '800 23px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('全球网安先行风向标（紧盯美股财报 RPO / 金融大单增速）', pad + 22, cy + 18);

    const globals = (d.globalBellwethers || []).slice(0, 6);
    const gw = (W - pad * 2 - 44 - 24) / 3;
    globals.forEach((g, idx) => {
      const col = idx % 3;
      const row = Math.floor(idx / 3);
      const gx = pad + 22 + col * (gw + 12);
      const gy = cy + 60 + row * 72;
      fillCard(ctx, gx, gy, gw, 62, 8, th.card, th.border);
      ctx.fillStyle = th.ink;
      ctx.font = '800 21px "Consolas", sans-serif';
      ctx.fillText(g.ticker, gx + 12, gy + 10);
      ctx.fillStyle = Number(g.pct) >= 0 ? th.up : th.down;
      ctx.font = '800 20px "Consolas", monospace';
      const pTxt = fmtPct(g.pct);
      const pw = ctx.measureText(pTxt).width;
      ctx.fillText(pTxt, gx + gw - pw - 12, gy + 10);
      ctx.fillStyle = th.muted;
      ctx.font = '500 16px "PingFang SC", sans-serif';
      drawWrappedText(ctx, g.name, gx + 12, gy + 36, gw - 24, 18, 1);
    });

    drawCompactFooter(ctx, W, H, th, '风险提示：市场有风险，投资需谨慎；ETF与海外标的仅作研究参考，不构成投资建议', '03 / 04 · FinHub');
  }

  function drawSlide4PlaybookOutro(ctx, W, H, th, d) {
    const pad = 54;
    let cy = drawSlideHeader(ctx, W, th, '普通人实战手册 · 防脉冲收割', '4 条排雷铁律 + 分批配置 + 防盗刷', '04 / 04');

    // 4 Screening Rules (2x2)
    const rules = (d.screeningRules || []).slice(0, 4);
    const rw = (W - pad * 2 - 18) / 2;
    const rh = 186;
    rules.forEach((r, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const rx = pad + col * (rw + 18);
      const ry = cy + row * (rh + 16);
      fillCard(ctx, rx, ry, rw, rh, 14, th.card, th.border);
      drawBadge(ctx, `滤网 0${idx + 1} · ${r.weight}分`, rx + 18, ry + 16, th.accentSoft, th.accent, 18);
      ctx.fillStyle = th.ink;
      ctx.font = '800 23px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.textBaseline = 'top';
      drawWrappedText(ctx, r.titleZh, rx + 18, ry + 60, rw - 36, 30, 2);
      ctx.fillStyle = th.muted;
      ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      drawWrappedText(ctx, r.descZh, rx + 18, ry + 122, rw - 36, 25, 2);
    });

    cy += rh * 2 + 40;

    // 3 Allocation Playbook Cards
    const pb = (d.allocationPlaybook || []).slice(0, 3);
    pb.forEach((p, idx) => {
      const py = cy + idx * 142;
      fillCard(ctx, pad, py, W - pad * 2, 128, 12, th.cardAlt, th.border);
      ctx.fillStyle = idx === 2 ? th.safe : th.accent;
      roundRect(ctx, pad, py, 6, 128, 3);
      ctx.fill();

      ctx.fillStyle = th.ink;
      ctx.font = '800 23px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(p.bucketZh, pad + 22, py + 14);

      ctx.fillStyle = th.accent;
      ctx.font = '700 19px "PingFang SC", "Microsoft YaHei", sans-serif';
      drawWrappedText(ctx, p.targetZh, pad + 22, py + 46, W - pad * 2 - 44, 24, 1);

      ctx.fillStyle = th.muted;
      ctx.font = '500 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      drawWrappedText(ctx, p.disciplineZh, pad + 22, py + 76, W - pad * 2 - 44, 24, 2);
    });

    // Official 5-Item Brand Compliance Outro Box with QR
    const outroY = H - 252;
    drawOfficialQrOutroBox(ctx, pad, outroY, W - pad * 2, 212, th, d.meta?.updatedAt || '2026-12-28');
  }

  // ==================== SINGLE LONG INFOGRAPHIC RENDERER ====================
  function drawSingleLongInfographic(ctx, W, H, th, d) {
    const pad = 48;
    const m = d.metrics;
    const cat = resolveCatalyst(d);

    // Header Banner
    fillCard(ctx, pad, 36, W - pad * 2, 276, 18, th.bannerBg, th.accent);
    drawBadge(ctx, `FINHUB 一图读懂 · ${cat.badgeZh}`, pad + 28, 62, th.accent, '#FFFFFF', 19);

    ctx.fillStyle = th.bannerInk;
    ctx.font = '900 48px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(getSelectedTitle(d), pad + 28, 112);

    ctx.fillStyle = th.bannerSub;
    ctx.font = '600 20.5px "PingFang SC", "Microsoft YaHei", sans-serif';
    drawWrappedText(
      ctx,
      `${cat.titleZh}｜别炒铜和硅，紧盯 A 股四层数字基础设施 + 全球风向标`,
      pad + 28,
      176,
      W - pad * 2 - 56,
      29,
      2
    );

    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '700 18px "Consolas", "PingFang SC", sans-serif';
    ctx.fillText(
      `A股脉冲温度 ${m.cnPulseTemp}/100（${m.cnPulseZone.labelZh}）  |  海外网安动量 ${m.globalMomentum}/100  |  ${d.fetchedAt || '2026-12-28'}`,
      pad + 28,
      258
    );

    let cy = 334;
    // L1, L2, L3 Compact Layer Blocks
    const layers = d.supplyChainLayers || [];
    for (let i = 0; i < 3; i++) {
      if (layers[i]) {
        drawLayerBlock(ctx, pad, cy, W - pad * 2, 368, th, layers[i], true);
        cy += 384;
      }
    }

    // L4 ETFs + Global Strip
    fillCard(ctx, pad, cy, W - pad * 2, 210, 14, th.card, th.border);
    ctx.fillStyle = th.safe;
    roundRect(ctx, pad, cy, 7, 210, 4);
    ctx.fill();
    ctx.fillStyle = th.safe;
    ctx.font = '800 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('L4 · 普通人核心底仓（A 股主题 ETF 60%–70%） + 全球风向标对照', pad + 22, cy + 16);

    const etfs = (d.cnEtfs || []).slice(0, 4);
    const ew = (W - pad * 2 - 44 - 30) / 4;
    etfs.forEach((e, idx) => {
      const ex = pad + 22 + idx * (ew + 10);
      const ey = cy + 52;
      fillCard(ctx, ex, ey, ew, 102, 10, th.cardAlt, th.border);
      ctx.fillStyle = th.ink;
      ctx.font = '800 19px "PingFang SC", sans-serif';
      ctx.fillText(e.name, ex + 10, ey + 10);
      ctx.fillStyle = th.muted;
      ctx.font = '600 15px "Consolas", monospace';
      ctx.fillText(e.code, ex + 10, ey + 36);
      ctx.fillStyle = Number(e.pct) >= 0 ? th.up : th.down;
      ctx.font = '800 21px "Consolas", monospace';
      ctx.fillText(fmtPct(e.pct), ex + 10, ey + 64);
    });

    const gLine = (d.globalBellwethers || []).slice(0, 5).map((g) => `${g.ticker} ${fmtPct(g.pct)}`).join('   ·   ');
    ctx.fillStyle = th.muted;
    ctx.font = '700 17px "Consolas", "PingFang SC", sans-serif';
    ctx.fillText(`海外先行风向标：${gLine}`, pad + 22, cy + 174);

    cy += 228;
    // 4-Filter Discipline Strip
    fillCard(ctx, pad, cy, W - pad * 2, 206, 14, th.accentSoft, th.accent);
    ctx.fillStyle = th.accent;
    ctx.font = '800 22px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText('普通人防脉冲收割 4 条铁律（≥75 分且非脉冲才看卫星仓，单票 ≤10%）', pad + 22, cy + 18);

    const rules = (d.screeningRules || []).slice(0, 4);
    const rw = (W - pad * 2 - 44 - 14) / 2;
    rules.forEach((r, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const rx = pad + 22 + col * (rw + 14);
      const ry = cy + 56 + row * 68;
      fillCard(ctx, rx, ry, rw, 58, 8, th.card, th.border);
      ctx.fillStyle = th.ink;
      ctx.font = '700 18px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(`0${idx + 1}. ${r.titleZh}`, rx + 12, ry + 18);
    });

    // Official 5-item Footer with QR
    drawOfficialQrOutroBox(ctx, pad, H - 242, W - pad * 2, 206, th, d.meta?.updatedAt || '2026-12-28');
  }

  // ==================== MASTER DRAW & MOTION FRAME ====================
  function drawPageToCanvas(canvas, cfg, pageIdx, scale = 1) {
    const d = getData();
    if (!d) return;
    const fmt = POSTER_FORMATS[cfg.format] || POSTER_FORMATS.social_34;
    const th = POSTER_THEMES[cfg.theme] || POSTER_THEMES.paper;
    const W = fmt.w;
    const H = fmt.h;

    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    const ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(scale, scale);

    ctx.fillStyle = th.bg;
    ctx.fillRect(0, 0, W, H);

    if (cfg.format === 'single_long') {
      drawSingleLongInfographic(ctx, W, H, th, d);
    } else if (cfg.format === 'vertical_916') {
      // Scale/compose 4-layer vertical showcase cleanly inside 1080x1920
      const pad = 48;
      const innerH = 1440;
      const offsetY = 120;
      ctx.save();
      ctx.translate(0, offsetY);
      if (pageIdx === 0) drawSlide1Cover(ctx, W, innerH, th, d);
      else if (pageIdx === 1) drawSlide2Upstream(ctx, W, innerH, th, d);
      else if (pageIdx === 2) drawSlide3MidAndEtf(ctx, W, innerH, th, d);
      else drawSlide4PlaybookOutro(ctx, W, innerH, th, d);
      ctx.restore();

      // Top & bottom cinema header/footer bands for 9:16
      ctx.fillStyle = th.bannerBg;
      ctx.fillRect(0, 0, W, 110);
      ctx.fillStyle = th.bannerSub;
      ctx.font = '800 24px "PingFang SC", sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('FINHUB · 金融安全大升级四层供应链研报', pad, 56);

      drawOfficialQrOutroBox(ctx, pad, H - 236, W - pad * 2, 198, th, d.meta?.updatedAt || '2026-12-28');
    } else {
      if (pageIdx === 0) drawSlide1Cover(ctx, W, H, th, d);
      else if (pageIdx === 1) drawSlide2Upstream(ctx, W, H, th, d);
      else if (pageIdx === 2) drawSlide3MidAndEtf(ctx, W, H, th, d);
      else drawSlide4PlaybookOutro(ctx, W, H, th, d);
    }

    ctx.restore();
  }

  function drawMotionFrame(canvas, cfg, progress) {
    const p = Math.max(0, Math.min(1, Number(progress) || 0));
    const slideIdx = p < 0.25 ? 0 : (p < 0.52 ? 1 : (p < 0.78 ? 2 : 3));
    drawPageToCanvas(canvas, cfg, slideIdx, 1);

    // Subtle animated progress bar at top edge for dynamic video polish
    const ctx = canvas.getContext('2d');
    const th = POSTER_THEMES[cfg.theme] || POSTER_THEMES.paper;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, 0, canvas.width, 8);
    ctx.fillStyle = th.accent;
    ctx.fillRect(0, 0, Math.round(canvas.width * p), 8);
  }

  // ==================== EXPORT ACTIONS ====================
  async function downloadCurrentPng() {
    const d = getData();
    if (!d) { toast('数据尚未就绪'); return; }
    const out = document.createElement('canvas');
    const scale = studioState.format === 'single_long' ? 1.5 : 2;
    drawPageToCanvas(out, studioState, studioState.pageIdx, scale);
    const tag = studioState.format === 'single_long' ? 'LONG-4LAYERS' : `P${studioState.pageIdx + 1}of4`;
    const fname = `FINHUB-FINSEC-SUPPLY-CHAIN-${tag}-${studioState.theme.toUpperCase()}.png`;
    if (typeof window !== 'undefined' && window.FinHubExport) {
      await window.FinHubExport.saveCanvasPng(out, fname, { successMessage: `已导出高清 PNG（${tag}）`, toast });
      return;
    }
    const a = document.createElement('a');
    a.href = out.toDataURL('image/png');
    a.download = fname;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast(`已导出高清 PNG（${tag}）`);
  }

  async function downloadAllSlidesPng() {
    const d = getData();
    if (!d) { toast('数据尚未就绪'); return; }
    if (studioState.format === 'single_long') {
      downloadCurrentPng();
      return;
    }
    const pages = [0, 1, 2, 3];
    if (typeof window !== 'undefined' && window.FinHubExport) {
      const entries = pages.map((idx) => {
        const out = document.createElement('canvas');
        drawPageToCanvas(out, { ...studioState, format: 'social_34' }, idx, 2);
        return {
          canvas: out,
          filename: `FINHUB-FINSEC-4LAYERS-P${idx + 1}of4-${studioState.theme.toUpperCase()}-2X.png`,
          label: `第 ${idx + 1} / 4 张`
        };
      });
      await window.FinHubExport.saveMultipleCanvasPngs(entries, {
        title: '金融安全 4 张小绿书套图已生成',
        successMessage: '已启动 4 张 2× 超清 3:4 小绿书套图打包下载！',
        toast
      });
      return;
    }
    pages.forEach((idx) => {
      setTimeout(() => {
        const out = document.createElement('canvas');
        drawPageToCanvas(out, { ...studioState, format: 'social_34' }, idx, 2);
        const a = document.createElement('a');
        a.href = out.toDataURL('image/png');
        a.download = `FINHUB-FINSEC-4LAYERS-P${idx + 1}of4-${studioState.theme.toUpperCase()}-2X.png`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
      }, idx * 280);
    });
    toast('已启动 4 张 2× 超清 3:4 小绿书套图打包下载！');
  }

  function launchDynamicExport() {
    const d = getData();
    if (!d) { toast('数据尚未就绪'); return; }
    if (!window.DAVYLABMediaExporter || typeof window.DAVYLABMediaExporter.openExportModal !== 'function') {
      toast('动态媒体引擎未加载，已为您改为导出高清 PNG');
      downloadCurrentPng();
      return;
    }
    const cfgSnap = {
      ...studioState,
      format: studioState.format === 'single_long' ? 'vertical_916' : studioState.format
    };
    const fmt = POSTER_FORMATS[cfgSnap.format] || POSTER_FORMATS.vertical_916;
    const th = POSTER_THEMES[cfgSnap.theme] || POSTER_THEMES.paper;
    const scratch = document.createElement('canvas');

    window.DAVYLABMediaExporter.openExportModal({
      workName: 'FinHub_金融安全大升级_四层供应链',
      sourceWidth: fmt.w,
      sourceHeight: fmt.h,
      defaultAspect: fmt.aspect === 'original' ? '9:16' : fmt.aspect,
      defaultDuration: 16,
      defaultBgm: 'tech_pulse',
      defaultNarration: `${getSelectedTitle(d)}。${resolveCatalyst(d).titleZh}。普通人布局别买铜和硅，重点跟踪密码芯片HSM、AI反欺诈与身份安全、金融核心信创以及主题ETF四层供应链，严守新闻脉冲日不追高铁律。`,
      bgColor: th.bg,
      isDark: th.isDark,
      renderFrame: (ctx, srcW, srcH, progress) => {
        drawMotionFrame(scratch, cfgSnap, progress);
        ctx.drawImage(scratch, 0, 0, srcW, srcH);
      }
    });
  }

  // ==================== MODAL UI ====================
  function renderPreviewCanvas() {
    if (!studioState.modalEl) return;
    const canvas = studioState.modalEl.querySelector('#fhfs-poster-canvas');
    if (!canvas) return;
    drawPageToCanvas(canvas, studioState, studioState.pageIdx, 1);

    const pageInfo = studioState.modalEl.querySelector('#fhfs-poster-page-info');
    if (pageInfo) {
      if (studioState.format === 'single_long') {
        pageInfo.textContent = '单张长图 · 一图读懂四层供应链';
      } else {
        const names = ['P1 封面与温差', 'P2 L1/L2 真上游', 'P3 L3信创+L4 ETF', 'P4 排雷铁律与尾页'];
        pageInfo.textContent = `${names[studioState.pageIdx] || ''} (${studioState.pageIdx + 1}/4)`;
      }
    }
  }

  function renderModalBody() {
    if (!studioState.modalEl) return;
    const d = getData();
    const isZh = getLang() !== 'en';
    const isMulti = studioState.format !== 'single_long';
    const headlines = getDynamicHeadlines(d);
    const activeTitle = getSelectedTitle(d);
    const charLen = Array.from(activeTitle).length;
    const overLimit = charLen > 20;
    const escHtml = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

    studioState.modalEl.innerHTML = `
      <div class="fhfs-modal-card" role="dialog" aria-modal="true" aria-label="金融安全四层供应链海报工坊">
        <div class="fhfs-modal-head">
          <div>
            <div style="font-size:15px;font-weight:800;">🖼 ${isZh ? '金融安全大升级 · 四层供应链海报工坊' : 'FinSec 4-Layer Supply Chain Poster Studio'}</div>
            <div style="font-size:11.5px;color:var(--ink-secondary);margin-top:2px;">
              ${isZh ? '每日实时标题引擎 + 72h 催化分级 · 3:4 小绿书套图 / 一图读懂长图 / 动态视频导出' : 'Daily Live Headline Engine + 72h Catalyst Tiering · 3:4 / Long / Motion'}
            </div>
          </div>
          <button class="fhfs-btn-xs" id="fhfs-modal-close" style="padding:5px 10px;font-size:13px;">✕ 关闭</button>
        </div>

        <div class="fhfs-modal-body">
          <div class="fhfs-modal-controls">
            <div class="fhfs-ctrl-group">
              <div class="fhfs-ctrl-label">${isZh ? '1. 版式选择' : '1. Format'}</div>
              <div class="fhfs-ctrl-pills">
                ${Object.entries(POSTER_FORMATS).map(([k, f]) => `
                  <button class="fhfs-btn-xs ${studioState.format === k ? 'active' : ''}" data-poster-fmt="${k}">${isZh ? f.zh : f.en}</button>
                `).join('')}
              </div>
            </div>

            <div class="fhfs-ctrl-group">
              <div class="fhfs-ctrl-label" style="display:flex;justify-content:space-between;align-items:center;">
                <span>${isZh ? '2. 今日实时标题（随行情与事件自动变化）' : '2. Daily Live Headline'}</span>
                <span class="fhfs-char-count ${overLimit ? 'over' : ''}" id="fhfs-title-count">${charLen} / 20 字${overLimit ? ' · 超红线' : ''}</span>
              </div>
              <div class="fhfs-ctrl-pills">
                ${headlines.map((t) => `
                  <button class="fhfs-btn-xs ${!studioState.customTitle && studioState.titleId === t.id ? 'active' : ''}" data-poster-title="${t.id}">[${escHtml(t.tagZh)}] ${escHtml(t.zh)}</button>
                `).join('')}
              </div>
              <input class="fhfs-input" id="fhfs-custom-title" type="text" placeholder="或直接输入今日自定义主标题（建议 12–18 字，≤20 字）" value="${escHtml(studioState.customTitle || activeTitle)}" />
            </div>

            <div class="fhfs-ctrl-group">
              <div class="fhfs-ctrl-label">${isZh ? '3. 封面催化卡片来源（防旧闻过时）' : '3. Cover Catalyst Source'}</div>
              <div class="fhfs-ctrl-pills">
                <button class="fhfs-btn-xs ${studioState.catalystMode === 'live' ? 'active' : ''}" data-poster-cat="live">今日实时催化/盘面</button>
                <button class="fhfs-btn-xs ${studioState.catalystMode === 'benchmark' ? 'active' : ''}" data-poster-cat="benchmark">历史标杆案 (Maybank)</button>
                <button class="fhfs-btn-xs ${studioState.catalystMode === 'custom' ? 'active' : ''}" data-poster-cat="custom">自定义今日突发</button>
              </div>
              ${studioState.catalystMode === 'custom' ? `
                <input class="fhfs-input" id="fhfs-custom-cat-title" type="text" placeholder="输入今日突发新闻标题" value="${escHtml(studioState.customCatalystTitle)}" />
                <textarea class="fhfs-textarea" id="fhfs-custom-cat-summary" rows="2" placeholder="输入 1–2 句核心事实摘要...">${escHtml(studioState.customCatalystSummary)}</textarea>
              ` : ''}
            </div>

            <div class="fhfs-ctrl-group">
              <div class="fhfs-ctrl-label">${isZh ? '4. 杂志配色主题' : '4. Editorial Theme'}</div>
              <div class="fhfs-ctrl-pills">
                ${Object.entries(POSTER_THEMES).map(([k, t]) => `
                  <button class="fhfs-btn-xs ${studioState.theme === k ? 'active' : ''}" data-poster-theme="${k}">${isZh ? t.zh : t.en}</button>
                `).join('')}
              </div>
            </div>

            ${isMulti ? `
              <div class="fhfs-ctrl-group">
                <div class="fhfs-ctrl-label">${isZh ? '5. 切换预览页（点击逐页检查）' : '5. Slide Preview'}</div>
                <div class="fhfs-ctrl-pills">
                  ${['P1 封面与温差', 'P2 L1/L2 真上游', 'P3 L3信创+ETF', 'P4 铁律与二维码尾页'].map((lbl, idx) => `
                    <button class="fhfs-btn-xs ${studioState.pageIdx === idx ? 'active' : ''}" data-poster-page="${idx}">${lbl}</button>
                  `).join('')}
                </div>
              </div>
            ` : ''}

            <div class="fhfs-ctrl-group" style="margin-top:auto;padding-top:8px;border-top:1px solid var(--border-hairline);">
              <div style="display:flex;flex-direction:column;gap:8px;">
                <button class="btn primary" id="fhfs-dl-all">${isMulti ? '⬇ 打包下载 4 张 2× 小绿书套图 PNG' : '⬇ 下载一图读懂高清长图 PNG'}</button>
                ${isMulti ? `<button class="btn" id="fhfs-dl-one">⬇ 仅下载当前预览页 PNG</button>` : ''}
                <button class="btn" id="fhfs-dl-motion">⚡ 导出动态海报（MP4 / WebM / GIF）</button>
              </div>
              <div style="font-size:11px;color:var(--ink-secondary);line-height:1.5;margin-top:6px;">
                提示：已内置每日动态标题、标准化投资风险提示与官方二维码原图（/assets/davylab-mp-qr.png）。
              </div>
            </div>
          </div>

          <div class="fhfs-modal-preview">
            <div class="fhfs-preview-bar">
              <span id="fhfs-poster-page-info" style="font-size:12px;font-weight:700;"></span>
              <span style="font-size:11px;color:var(--ink-secondary);">二维码状态：${studioState.qrStatus === 'loaded' ? '✓ 官方原图已就绪' : (studioState.qrStatus === 'error' ? '⚠ 未加载' : '加载中...')}</span>
            </div>
            <div class="fhfs-canvas-stage">
              <canvas id="fhfs-poster-canvas"></canvas>
            </div>
          </div>
        </div>
      </div>
    `;

    studioState.modalEl.querySelector('#fhfs-modal-close')?.addEventListener('click', closeStudio);
    studioState.modalEl.querySelectorAll('[data-poster-fmt]').forEach((b) => {
      b.addEventListener('click', () => {
        studioState.format = b.getAttribute('data-poster-fmt');
        if (studioState.format === 'single_long') studioState.pageIdx = 0;
        renderModalBody();
      });
    });
    studioState.modalEl.querySelectorAll('[data-poster-title]').forEach((b) => {
      b.addEventListener('click', () => {
        studioState.titleId = b.getAttribute('data-poster-title');
        studioState.customTitle = '';
        renderModalBody();
      });
    });
    studioState.modalEl.querySelector('#fhfs-custom-title')?.addEventListener('input', (ev) => {
      studioState.customTitle = ev.target.value;
      const len = Array.from(String(ev.target.value || '').trim()).length;
      const badge = studioState.modalEl?.querySelector('#fhfs-title-count');
      if (badge) {
        badge.textContent = `${len} / 20 字${len > 20 ? ' · 超红线' : ''}`;
        badge.classList.toggle('over', len > 20);
      }
      renderPreviewCanvas();
    });
    studioState.modalEl.querySelectorAll('[data-poster-cat]').forEach((b) => {
      b.addEventListener('click', () => {
        studioState.catalystMode = b.getAttribute('data-poster-cat') || 'live';
        renderModalBody();
      });
    });
    studioState.modalEl.querySelector('#fhfs-custom-cat-title')?.addEventListener('input', (ev) => {
      studioState.customCatalystTitle = ev.target.value;
      renderPreviewCanvas();
    });
    studioState.modalEl.querySelector('#fhfs-custom-cat-summary')?.addEventListener('input', (ev) => {
      studioState.customCatalystSummary = ev.target.value;
      renderPreviewCanvas();
    });
    studioState.modalEl.querySelectorAll('[data-poster-theme]').forEach((b) => {
      b.addEventListener('click', () => {
        studioState.theme = b.getAttribute('data-poster-theme');
        renderModalBody();
      });
    });
    studioState.modalEl.querySelectorAll('[data-poster-page]').forEach((b) => {
      b.addEventListener('click', () => {
        studioState.pageIdx = Number(b.getAttribute('data-poster-page') || 0);
        renderModalBody();
      });
    });
    studioState.modalEl.querySelector('#fhfs-dl-all')?.addEventListener('click', downloadAllSlidesPng);
    studioState.modalEl.querySelector('#fhfs-dl-one')?.addEventListener('click', downloadCurrentPng);
    studioState.modalEl.querySelector('#fhfs-dl-motion')?.addEventListener('click', launchDynamicExport);

    renderPreviewCanvas();
  }

  function closeStudio() {
    studioState.open = false;
    if (studioState.modalEl) {
      studioState.modalEl.remove();
      studioState.modalEl = null;
    }
  }

  function openStudio(presetFormat, autoLaunchDynamic = false) {
    const d = getData();
    if (!d) {
      toast('正在加载金融安全雷达数据，请稍候 1 秒再打开海报工坊');
      if (window.FinHubFinSecRadar) window.FinHubFinSecRadar.init();
      return;
    }
    if (presetFormat && POSTER_FORMATS[presetFormat]) {
      studioState.format = presetFormat;
    }
    studioState.pageIdx = 0;
    ensureQrLoaded();

    if (autoLaunchDynamic) {
      studioState.format = presetFormat || 'vertical_916';
      launchDynamicExport();
      return;
    }

    if (studioState.modalEl) studioState.modalEl.remove();
    const overlay = document.createElement('div');
    overlay.className = 'fhfs-modal-backdrop';
    overlay.addEventListener('click', (e) => {
      if (e.target === overlay) closeStudio();
    });
    document.body.appendChild(overlay);
    studioState.modalEl = overlay;
    studioState.open = true;
    renderModalBody();
  }

  window.FinHubFinSecPoster = {
    open: (format = 'social_34') => openStudio(format, false),
    openMotion: () => openStudio('vertical_916', true),
    close: closeStudio,
    FALLBACK_TITLE_PRESETS,
    QR_ASSET_URL
  };
})();
