/* ==========================================================================
   FinHub World Economy Macro Poster Studio Engine
   6 Sub-module Layouts x 5 Social & Report Formats (incl. Xiaolvshu/XHS 3:4)
   Built-in Geometric Layout Auditor (Zero Overflow / Zero Overlap / Zero Clip)
   ========================================================================== */
(function () {
  'use strict';

  const QR_URL = '/assets/wechat-official-qr.webp';

  const FORMATS = [
    { id: 'xhs_34',    zh: '3:4 小绿书 / 小红书', en: '3:4 Social',   w: 1080, h: 1440 },
    { id: 'ig_45',     zh: '4:5 信息流竖图',      en: '4:5 Portrait', w: 1080, h: 1350 },
    { id: 'short_916', zh: '9:16 抖音 / 视频号',  en: '9:16 Vertical',w: 1080, h: 1920 },
    { id: 'sq_11',     zh: '1:1 方形图文',        en: '1:1 Square',   w: 1080, h: 1080 },
    { id: 'wide_169',  zh: '16:9 横版头图 / PPT', en: '16:9 Wide',    w: 1920, h: 1080 }
  ];

  const REGIONS = [
    { id: 'all',      zh: '全球',     en: 'Global',        titleZh: '全球经济GDP与人均全景' },
    { id: 'apac',     zh: '亚太地区', en: 'Asia-Pacific',  titleZh: '亚太地区GDP与人均全景' },
    { id: 'europe',   zh: '欧洲地区', en: 'Europe',        titleZh: '欧洲地区GDP与人均全景' },
    { id: 'americas', zh: '美洲地区', en: 'Americas',      titleZh: '美洲地区GDP与人均全景' },
    { id: 'mea',      zh: '中东非洲', en: 'MEA',           titleZh: '中东非洲GDP与人均全景' }
  ];

  const LAYOUTS = [
    { id: 'macro_panorama',       zh: '🌐 宏观全景总览',       defaultTitle: '世界经济十年全景图',     defaultSub: 'IMF WEO · World Bank · 2016–2026E 权威口径' },
    { id: 'region_country_gdp',   zh: '🗺 国家/地区GDP专卡',   defaultTitle: '地区GDP与人均全景图',    defaultSub: '支持单国十年走势与大区 GDP 总盘 + 人均双轨对比' },
    { id: 'per_capita_ppp',       zh: '💵 人均GDP与PPP双榜',   defaultTitle: '全球人均GDP与购买力榜',  defaultSub: '名义汇率 vs 购买力平价 (PPP) · 含中国坐标定位' },
    { id: 'core_cities_top20',    zh: '🏙 核心城市GDP排名',    defaultTitle: '全球核心城市GDP排行',    defaultSub: '市域同口径横向对标 · 全球经济超级引擎分布' },
    { id: 'developed_industry',   zh: '🏭 发达经济体产业结构', defaultTitle: '发达体三大产业结构图',   defaultSub: '农业 / 工业(含制造业) / 服务业 100% 堆叠对比' },
    { id: 'global_brands_matrix', zh: '🏆 全球品牌与优势矩阵', defaultTitle: '全球优势产业与品牌图谱', defaultSub: 'IMF 41 发达经济体 8 大护城河赛道与核心龙头' },
    { id: 'xiaolvshu_cover',      zh: '✨ 爆款社媒速读封面',   defaultTitle: '一图看懂世界经济格局',   defaultSub: '美中欧日印体量 · 城市引擎 · 发达体产业密码' }
  ];

  const PALETTES = {
    paper: { bg: '#F7F4EC', card: '#FFFFFF', soft: '#EFEAE0', ink: '#1E242B', sub: '#56606C', muted: '#7A838E', border: '#DDD5C5', accent: '#B8862D', accentSoft: 'rgba(184,134,45,0.12)', bmBg: '#FDF6E3', bmLine: '#D4AF37', blue: '#2B4C7E', coral: '#E07A5F', mfg: '#C85A3F', sage: '#6B9E78' },
    ink:   { bg: '#13171F', card: '#1C222D', soft: '#252C39', ink: '#F3F5F8', sub: '#B8C1CE', muted: '#8B95A5', border: '#2E3746', accent: '#E0B45A', accentSoft: 'rgba(224,180,90,0.14)', bmBg: '#2A2518', bmLine: '#E0B45A', blue: '#5A89C7', coral: '#E88B72', mfg: '#D26A4F', sage: '#7EB38B' },
    ivory: { bg: '#FAF9F6', card: '#FFFFFF', soft: '#F1EFE9', ink: '#181C20', sub: '#525962', muted: '#7F8790', border: '#E2DED5', accent: '#9A6B2F', accentSoft: 'rgba(154,107,47,0.10)', bmBg: '#FDF6E3', bmLine: '#D4AF37', blue: '#2B4C7E', coral: '#E07A5F', mfg: '#C85A3F', sage: '#6B9E78' },
    slate: { bg: '#F3F5F8', card: '#FFFFFF', soft: '#E8ECF2', ink: '#17202B', sub: '#4E5B6B', muted: '#778494', border: '#D5DCE5', accent: '#2B4C7E', accentSoft: 'rgba(43,76,126,0.10)', bmBg: '#FDF6E3', bmLine: '#D4AF37', blue: '#2B4C7E', coral: '#E07A5F', mfg: '#C85A3F', sage: '#6B9E78' }
  };

  const DEFAULT_USD_CNY = 7.2410;

  const mpState = {
    layout: 'macro_panorama',
    format: 'xhs_34',
    currency: 'USD',          // 'USD' | 'CNY'
    usdCnyRate: DEFAULT_USD_CNY,
    usdCnyManual: false,
    scopeType: 'region',      // 'region' | 'country'
    scopeRegion: 'apac',      // 'all' | 'apac' | 'europe' | 'americas' | 'mea'
    scopeIso3: 'LUX',         // ISO3 key in macro-dashboard.json
    scopeYearIdx: 10,         // 0..10 (2016..2026E)
    scopeSortBy: 'pcNom',     // 'pcNom' | 'pcPpp' | 'gdp'
    customTitle: '',
    customSubtitle: '',
    footerNote: '风险提示：市场有风险，投资需谨慎；仅供研究参考，不构成投资建议。',
    showChinaBenchmark: true,
    industrySort: 'mfg_desc', // mfg_desc | svc_desc | ind_desc | gdp_desc
    pppMode: 'pc',            // pc | tot
    cityLimit: 12,
    lastAudit: null
  };

  function isCny() {
    return mpState.currency === 'CNY';
  }

  function getFxRate() {
    const r = Number(mpState.usdCnyRate);
    return Number.isFinite(r) && r > 0 ? r : DEFAULT_USD_CNY;
  }

  function syncLiveFxRate(bundle) {
    if (mpState.usdCnyManual) return;
    const candidate = Number(bundle && bundle.usdCnyRate);
    if (Number.isFinite(candidate) && candidate > 0) {
      mpState.usdCnyRate = candidate;
    }
  }

  let qrImg = null;
  let qrLoaded = false;
  let macroDashCache = null;
  let macroDashPromise = null;
  let rafDrawId = null;
  let debounceTimer = null;

  function scheduleRedraw(delayMs) {
    if (typeof window === 'undefined' || typeof window.drawPosterCanvas !== 'function') return;
    if (debounceTimer) { clearTimeout(debounceTimer); debounceTimer = null; }
    const trigger = () => {
      if (typeof window.requestAnimationFrame === 'function') {
        if (rafDrawId) window.cancelAnimationFrame(rafDrawId);
        rafDrawId = window.requestAnimationFrame(() => {
          rafDrawId = null;
          window.drawPosterCanvas();
        });
      } else {
        window.drawPosterCanvas();
      }
    };
    if (delayMs && delayMs > 0) debounceTimer = setTimeout(trigger, delayMs);
    else trigger();
  }

  function ensureMacroDashLoaded() {
    if (macroDashCache || macroDashPromise || typeof fetch !== 'function') return macroDashPromise;
    macroDashPromise = fetch('/data/macro-dashboard.json')
      .then((res) => (res && res.ok ? res.json() : null))
      .then((json) => {
        if (json && json.countries) {
          macroDashCache = json;
          if (typeof window !== 'undefined' && window.state && window.state.posterMode === 'macro') {
            scheduleRedraw(0);
            renderPosterControls();
          }
        }
        return json;
      })
      .catch(() => null)
      .finally(() => { macroDashPromise = null; });
    return macroDashPromise;
  }

  function ensureQrImage() {
    if (qrImg || typeof Image === 'undefined') return;
    qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.onload = () => {
      qrLoaded = true;
      if (typeof window !== 'undefined' && window.state && window.state.posterMode === 'macro' && typeof window.drawPosterCanvas === 'function') {
        window.drawPosterCanvas();
      }
    };
    qrImg.src = QR_URL;
  }

  function unicodeLen(str) {
    return Array.from(String(str || '')).length;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function resolvePalette(st) {
    const stId = (st && st.id) || (typeof window !== 'undefined' && window.state && window.state.posterStyle) || 'paper';
    if (PALETTES[stId]) return PALETTES[stId];
    if (st && st.bg) {
      const dark = Boolean(st.isDark) || /^#0|^#1|^#2/i.test(st.bg);
      return Object.assign({}, dark ? PALETTES.ink : PALETTES.paper, {
        bg: st.bg, card: st.card || (dark ? '#1C222D' : '#FFFFFF'),
        ink: st.ink || (dark ? '#F3F5F8' : '#1E242B'),
        sub: st.sub || (dark ? '#B8C1CE' : '#56606C'),
        accent: st.accent || '#B8862D',
        border: st.border || (dark ? '#2E3746' : '#DDD5C5')
      });
    }
    return PALETTES.paper;
  }

  function getFormatMeta(id) {
    return FORMATS.find((f) => f.id === id) || FORMATS[0];
  }

  function getLayoutMeta(id) {
    return LAYOUTS.find((l) => l.id === id) || LAYOUTS[0];
  }

  function getDataSources(overrideBundle) {
    const winBundle = (typeof window !== 'undefined' && window.__finhubMacroData) ? window.__finhubMacroData : {};
    const b = Object.assign({}, winBundle, overrideBundle || {});
    let devData = b.developedData || null;
    if (!devData && typeof window !== 'undefined' && window.FinHubDevelopedEconomies) {
      const ds = window.FinHubDevelopedEconomies.getState();
      devData = ds && ds.data ? ds.data : null;
      if (!devData && !ds?.loading && typeof window.FinHubDevelopedEconomies.ensureLoaded === 'function') {
        window.FinHubDevelopedEconomies.ensureLoaded().then(() => {
          if (window.state && window.state.posterMode === 'macro' && typeof window.drawPosterCanvas === 'function') {
            window.drawPosterCanvas();
          }
        });
      }
    }
    let dashData = b.macroDashboard || macroDashCache || null;
    if (!dashData && typeof window !== 'undefined' && window.macroDynamicStore && window.macroDynamicStore.data && window.macroDynamicStore.data.countries) {
      dashData = window.macroDynamicStore.data;
      macroDashCache = dashData;
    }
    if (!dashData && mpState.layout === 'region_country_gdp') {
      ensureMacroDashLoaded();
    }
    syncLiveFxRate(b);
    return {
      GLOBAL_GDP_TOTAL: Array.isArray(b.GLOBAL_GDP_TOTAL) ? b.GLOBAL_GDP_TOTAL : [76.5, 81.4, 86.5, 87.8, 85.2, 97.1, 100.9, 105.4, 110.1, 115.2, 120.5],
      MACRO_GDP_10Y: Array.isArray(b.MACRO_GDP_10Y) ? b.MACRO_GDP_10Y : [],
      MACRO_PPP_DATA: Array.isArray(b.MACRO_PPP_DATA) ? b.MACRO_PPP_DATA : [],
      GLOBAL_CITIES: Array.isArray(b.GLOBAL_CITIES) ? b.GLOBAL_CITIES : [],
      developedData: devData,
      macroDashboard: dashData,
      usdCnyRate: getFxRate()
    };
  }

  function measureTextW(ctx, text) {
    if (!text) return 0;
    const m = ctx.measureText(String(text));
    return m && Number.isFinite(m.width) ? m.width : String(text).length * 14;
  }

  function fitText(ctx, text, maxW) {
    const s = String(text == null ? '' : text);
    if (!s || maxW <= 8) return '';
    if (measureTextW(ctx, s) <= maxW) return s;
    const chars = Array.from(s);
    const ell = '…';
    const ellW = measureTextW(ctx, ell);
    let lo = 0;
    let hi = chars.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (measureTextW(ctx, chars.slice(0, mid).join('')) + ellW <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return chars.slice(0, Math.max(0, lo)).join('') + ell;
  }

  function wrapText(ctx, text, maxW, maxLines) {
    const s = String(text == null ? '' : text).trim();
    if (!s || maxW <= 12) return [];
    const chars = Array.from(s);
    const lines = [];
    let cur = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === '\n') {
        lines.push(cur);
        cur = '';
        if (lines.length >= maxLines) break;
        continue;
      }
      const next = cur + ch;
      if (measureTextW(ctx, next) <= maxW) {
        cur = next;
      } else {
        if (lines.length === maxLines - 1) {
          lines.push(fitText(ctx, cur + chars.slice(i).join(''), maxW));
          cur = '';
          break;
        }
        if (cur) lines.push(cur);
        cur = ch;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r || 0, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function createAuditor(W, H, padX, footerTop) {
    const boxes = [];
    return {
      record(box) {
        boxes.push(box);
      },
      summarize(titleText) {
        const hOverflows = [];
        const footerOverlaps = [];
        const textCollisions = [];
        for (const b of boxes) {
          if (b.zone === 'body') {
            if (b.x < padX - 2 || b.x + b.w > W - padX + 2) {
              hOverflows.push({ label: b.label, x: Math.round(b.x), right: Math.round(b.x + b.w), limit: W - padX });
            }
            if (b.y + b.h > footerTop - 4) {
              footerOverlaps.push({ label: b.label, bottom: Math.round(b.y + b.h), footerTop: Math.round(footerTop) });
            }
          }
        }
        const textBoxes = boxes.filter((b) => b.kind === 'text' && b.zone === 'body');
        for (let i = 0; i < textBoxes.length; i++) {
          for (let j = i + 1; j < textBoxes.length; j++) {
            const a = textBoxes[i];
            const b = textBoxes[j];
            const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
            const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
            if (ox > 3 && oy > 3) {
              textCollisions.push({ a: a.label, b: b.label, ox: Math.round(ox), oy: Math.round(oy) });
            }
          }
        }
        return {
          ok: hOverflows.length === 0 && footerOverlaps.length === 0 && textCollisions.length === 0,
          layout: mpState.layout,
          format: mpState.format,
          width: W,
          height: H,
          titleChars: unicodeLen(titleText),
          titleWithin20: unicodeLen(titleText) <= 20,
          boxCount: boxes.length,
          hOverflows,
          footerOverlaps,
          textCollisions
        };
      }
    };
  }

  function drawTextSafe(ctx, auditor, text, x, y, maxW, opts) {
    const o = opts || {};
    const align = o.align || 'left';
    const fontSize = o.size || 16;
    const fitted = maxW ? fitText(ctx, text, maxW) : String(text == null ? '' : text);
    ctx.textAlign = align;
    ctx.textBaseline = o.baseline || 'alphabetic';
    ctx.fillText(fitted, x, y);
    const tw = Math.min(maxW || Infinity, measureTextW(ctx, fitted));
    const left = align === 'right' ? x - tw : (align === 'center' ? x - tw / 2 : x);
    const top = o.baseline === 'middle' ? y - fontSize * 0.5 : (o.baseline === 'top' ? y : y - fontSize * 0.82);
    auditor.record({
      kind: 'text',
      zone: o.zone || 'body',
      group: o.group || null,
      label: o.label || fitted.slice(0, 18),
      x: left,
      y: top,
      w: tw,
      h: fontSize * 1.05
    });
    return fitted;
  }

  function drawHeaderAndFooter(ctx, pal, W, H, padX, title, subtitle, auditor) {
    const isWide = W > H;
    // Outer frame
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    roundRect(ctx, 20, 20, W - 40, H - 40, 14);
    ctx.stroke();

    // Top accent ribbon
    ctx.fillStyle = pal.accent;
    ctx.fillRect(padX, 42, isWide ? 64 : 52, 5);

    ctx.fillStyle = pal.accent;
    ctx.font = `700 ${isWide ? 16 : 15}px "Segoe UI", "PingFang SC", sans-serif`;
    drawTextSafe(ctx, auditor, 'FINHUB · WORLD ECONOMY RESEARCH', padX + (isWide ? 78 : 64), 49, W - padX * 2 - 220, { size: 15, zone: 'header', label: 'kicker' });

    const today = new Date().toISOString().slice(0, 10);
    ctx.fillStyle = pal.muted;
    ctx.font = '600 14px monospace';
    drawTextSafe(ctx, auditor, `${today} · ${getFormatMeta(mpState.format).w}×${getFormatMeta(mpState.format).h}`, W - padX, 49, 240, { align: 'right', size: 14, zone: 'header', label: 'date' });

    // Main title
    const titleSize = isWide ? 46 : (H <= 1120 ? 38 : 44);
    ctx.fillStyle = pal.ink;
    ctx.font = `800 ${titleSize}px "Georgia", "PingFang SC", "Microsoft YaHei", serif`;
    drawTextSafe(ctx, auditor, title, padX, 108, W - padX * 2, { size: titleSize, zone: 'header', label: 'main_title' });

    // Subtitle
    ctx.fillStyle = pal.sub;
    ctx.font = `500 ${isWide ? 20 : 18}px "Segoe UI", "PingFang SC", sans-serif`;
    drawTextSafe(ctx, auditor, subtitle, padX, 144, W - padX * 2, { size: 20, zone: 'header', label: 'subtitle' });

    // Divider line
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padX, 164);
    ctx.lineTo(W - padX, 164);
    ctx.stroke();

    // Footer safe zone (DAVYLAB 5 elements: 收藏/转发/关注 DAVYLAB 公众号 + 官方二维码原图 + By DAVYLAB)
    const footerH = isWide ? 128 : (H <= 1120 ? 122 : 138);
    const footerTop = H - footerH - 28;
    ctx.fillStyle = pal.soft;
    roundRect(ctx, padX, footerTop, W - padX * 2, footerH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    const qrBoxSize = footerH - 24;
    const qrX = W - padX - qrBoxSize - 14;
    const qrY = footerTop + 12;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, qrX, qrY, qrBoxSize, qrBoxSize, 8);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    const qrPad = 8;
    if (qrImg && qrLoaded) {
      try {
        ctx.drawImage(qrImg, qrX + qrPad, qrY + qrPad, qrBoxSize - qrPad * 2, qrBoxSize - qrPad * 2);
      } catch (_) {}
    } else {
      ctx.fillStyle = '#64748B';
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DAVYLAB', qrX + qrBoxSize / 2, qrY + qrBoxSize / 2 - 8);
      ctx.fillText('官方公众号码', qrX + qrBoxSize / 2, qrY + qrBoxSize / 2 + 10);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }

    const leftMaxW = qrX - padX - 28;
    ctx.fillStyle = pal.ink;
    ctx.font = `700 ${isWide ? 19 : 17}px "Segoe UI", "PingFang SC", sans-serif`;
    drawTextSafe(ctx, auditor, '★ 觉得有启发？欢迎 收藏 · 转发 · 关注「DAVYLAB」公众号', padX + 18, footerTop + 38, leftMaxW, { size: 18, zone: 'footer', label: 'cta' });

    ctx.fillStyle = pal.sub;
    ctx.font = `500 ${isWide ? 14 : 12.5}px "Segoe UI", "PingFang SC", sans-serif`;
    drawTextSafe(ctx, auditor, mpState.footerNote || '风险提示：市场有风险，投资需谨慎；仅供研究参考，不构成投资建议。', padX + 18, footerTop + 68, leftMaxW, { size: 13.5, zone: 'footer', label: 'note' });

    ctx.fillStyle = pal.accent;
    ctx.font = '700 14px monospace';
    drawTextSafe(ctx, auditor, 'FinHub · By DAVYLAB  |  扫码获取更多全球宏观与财富工具', padX + 18, footerTop + footerH - 22, leftMaxW, { size: 14, zone: 'footer', label: 'brand' });

    return { bodyTop: 184, bodyBottom: footerTop - 16, footerTop };
  }

  function drawMacroPanorama(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor) {
    const innerW = W - padX * 2;
    const isWide = W > H_REF;
    const availH = bodyBottom - bodyTop;
    const gdpTot = data.GLOBAL_GDP_TOTAL[10] || 120.5;
    const usNom = data.MACRO_GDP_10Y.find((c) => c.id === 'us')?.nom?.[10] || 31.4;
    const cnNom = data.MACRO_GDP_10Y.find((c) => c.id === 'cn')?.nom?.[10] || 20.5;
    const cnPpp = data.MACRO_PPP_DATA.find((c) => c.code === 'CN')?.totPpp || 38.5;

    const kpis = [
      { label: '全球名义 GDP (2026E)', val: fmtGdpT(gdpTot), sub: isCny() ? `按 1 USD≈¥${getFxRate().toFixed(4)} 折算` : 'IMF WEO 现价美元预测' },
      { label: '美国 / 中国名义体量', val: `${fmtGdpT(usNom)} / ${fmtGdpT(cnNom)}`, sub: '中美合计占全球逾 43%' },
      { label: '中国购买力平价 (PPP)', val: fmtGdpT(cnPpp), sub: 'PPP 口径稳居世界首位' },
      { label: 'IMF 发达经济体覆盖', val: '41 经济体', sub: '含三产结构与 170 全球品牌' }
    ];

    const kpiCols = isWide ? 4 : 2;
    const kpiGap = 14;
    const kpiW = (innerW - kpiGap * (kpiCols - 1)) / kpiCols;
    const kpiH = isWide ? 104 : (availH < 820 ? 84 : 96);

    kpis.forEach((kp, idx) => {
      const col = idx % kpiCols;
      const row = Math.floor(idx / kpiCols);
      const x = padX + col * (kpiW + kpiGap);
      const y = bodyTop + row * (kpiH + 12);
      ctx.fillStyle = pal.card;
      roundRect(ctx, x, y, kpiW, kpiH, 10);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = pal.accent;
      ctx.fillRect(x, y + 12, 4, kpiH - 24);

      ctx.fillStyle = pal.muted;
      ctx.font = '600 14px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, kp.label, x + 16, y + 28, kpiW - 26, { size: 14, group: 'kpi', label: `kpi_l_${idx}` });

      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${kpiH < 90 ? 22 : 25}px monospace`;
      drawTextSafe(ctx, auditor, kp.val, x + 16, y + (kpiH < 90 ? 56 : 62), kpiW - 26, { size: 24, group: 'kpi', label: `kpi_v_${idx}` });

      ctx.fillStyle = pal.sub;
      ctx.font = '500 12.5px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, kp.sub, x + 16, y + kpiH - 12, kpiW - 26, { size: 13, group: 'kpi', label: `kpi_s_${idx}` });
    });

    const kpiRows = Math.ceil(kpis.length / kpiCols);
    const chartTop = bodyTop + kpiRows * (kpiH + 12) + 8;
    const restH = bodyBottom - chartTop;

    const lineBoxW = isWide ? innerW * 0.58 : innerW;
    const lineBoxH = isWide ? restH : Math.min(restH * 0.54, 420);

    // Line chart panel
    ctx.fillStyle = pal.card;
    roundRect(ctx, padX, chartTop, lineBoxW, lineBoxH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 18px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, isCny() ? '前五大经济体名义 GDP 十年走势 (2016–2026E · 万亿人民币)' : '前五大经济体名义 GDP 十年走势 (2016–2026E · 万亿美元)', padX + 20, chartTop + 34, lineBoxW - 40, { size: 18, group: 'line', label: 'line_title' });

    const top5 = data.MACRO_GDP_10Y.slice(0, 5);
    const pL = padX + 58;
    const pR = padX + lineBoxW - 148;
    const pT = chartTop + 58;
    const pB = chartTop + lineBoxH - 40;
    const pW = Math.max(120, pR - pL);
    const pH = Math.max(80, pB - pT);
    const maxV = 34;

    [0, 10, 20, 30].forEach((v) => {
      const yy = pB - (v / maxV) * pH;
      ctx.strokeStyle = pal.border;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pL, yy);
      ctx.lineTo(pR, yy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.muted;
      ctx.font = '600 12px monospace';
      drawTextSafe(ctx, auditor, isCny() ? `¥${Math.round(v * getFxRate())}万` : `$${v}T`, pL - 8, yy + 4, 48, { align: 'right', size: 12, group: 'yaxis', label: `y_${v}` });
    });

    ['2016', '2018', '2020', '2022', '2024', '2026E'].forEach((yr, idx) => {
      const xx = pL + (idx / 5) * pW;
      const al = idx === 0 ? 'left' : (idx === 5 ? 'right' : 'center');
      ctx.fillStyle = pal.muted;
      ctx.font = '600 12px monospace';
      drawTextSafe(ctx, auditor, yr, xx, pB + 22, 54, { align: al, size: 12, group: 'xaxis', label: `x_${yr}` });
    });

    // Compute anti-collision right-side labels clamped inside plot vertical range
    const lblGap = 19;
    const endLabels = top5.map((c) => {
      const lastV = c.nom[10] || 0;
      return { c, lastV, y: Math.min(pB - 4, Math.max(pT + 8, pB - (lastV / maxV) * pH)) };
    }).sort((a, b) => a.y - b.y);
    for (let i = 1; i < endLabels.length; i++) {
      if (endLabels[i].y - endLabels[i - 1].y < lblGap) endLabels[i].y = endLabels[i - 1].y + lblGap;
    }
    if (endLabels.length && endLabels[endLabels.length - 1].y > pB - 2) {
      const shift = endLabels[endLabels.length - 1].y - (pB - 2);
      endLabels.forEach((it) => { it.y -= shift; });
      for (let i = endLabels.length - 2; i >= 0; i--) {
        if (endLabels[i + 1].y - endLabels[i].y < lblGap) endLabels[i].y = endLabels[i + 1].y - lblGap;
      }
    }

    top5.forEach((c) => {
      ctx.strokeStyle = c.color || pal.blue;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      c.nom.forEach((v, i) => {
        const px = pL + (i / 10) * pW;
        const py = pB - (v / maxV) * pH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      const lx = pL + pW;
      const ly = pB - ((c.nom[10] || 0) / maxV) * pH;
      ctx.fillStyle = c.color || pal.blue;
      ctx.beginPath();
      ctx.arc(lx, ly, 4.5, 0, Math.PI * 2);
      ctx.fill();
    });

    endLabels.forEach((item, idx) => {
      ctx.fillStyle = item.c.color || pal.blue;
      ctx.font = '700 12.5px "Segoe UI", "PingFang SC", monospace';
      drawTextSafe(ctx, auditor, `${item.c.zh} ${fmtGdpT(item.lastV)}`, pR + 10, item.y + 4, 132, { size: 12.5, group: 'line_lbl', label: `lbl_${idx}` });
    });

    // Right / Bottom: Core cities Top 5/6
    const cityX = isWide ? padX + lineBoxW + 16 : padX;
    const cityY = isWide ? chartTop : chartTop + lineBoxH + 14;
    const cityW = isWide ? innerW - lineBoxW - 16 : innerW;
    const cityH = isWide ? restH : bodyBottom - cityY;

    ctx.fillStyle = pal.card;
    roundRect(ctx, cityX, cityY, cityW, cityH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 17px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, '核心城市 GDP 领跑榜 (市域同口径)', cityX + 18, cityY + 32, cityW - 36, { size: 17, group: 'city_box', label: 'city_h' });

    const maxCityRows = Math.max(4, Math.min(8, Math.floor((cityH - 52) / 38)));
    const topCities = data.GLOBAL_CITIES.slice(0, maxCityRows);
    const maxCityGdp = topCities[0]?.gdpB || 1354;
    const rowStep = (cityH - 56) / Math.max(1, topCities.length);

    topCities.forEach((ct, i) => {
      const ry = cityY + 52 + i * rowStep + rowStep * 0.5;
      const nameW = Math.min(180, cityW * 0.34);
      const valW = 86;
      const barX = cityX + 18 + nameW + 10;
      const barMaxW = Math.max(60, cityW - 36 - nameW - valW - 20);
      ctx.fillStyle = pal.ink;
      ctx.font = '600 14px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, `${String(i + 1).padStart(2, '0')} ${ct.zh.replace(/\s*\(.*?\)/g, '')}`, cityX + 18, ry + 4, nameW, { size: 14, group: 'city_name', label: `cn_${i}` });

      ctx.fillStyle = pal.soft;
      roundRect(ctx, barX, ry - 7, barMaxW, 14, 4);
      ctx.fill();
      ctx.fillStyle = ct.ctry === 'CN' ? pal.coral : pal.blue;
      roundRect(ctx, barX, ry - 7, Math.max(8, (ct.gdpB / maxCityGdp) * barMaxW), 14, 4);
      ctx.fill();

      ctx.fillStyle = pal.ink;
      ctx.font = '700 13px monospace';
      drawTextSafe(ctx, auditor, fmtGdpB(ct.gdpB), cityX + cityW - 18, ry + 4, valW + 12, { align: 'right', size: 13, group: 'city_val', label: `cv_${i}` });
    });
  }

  function drawPerCapitaPpp(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor) {
    const innerW = W - padX * 2;
    const availH = bodyBottom - bodyTop;
    const isPc = mpState.pppMode !== 'tot';

    // Top Legend + Methodology Pill
    ctx.fillStyle = pal.card;
    roundRect(ctx, padX, bodyTop, innerW, 56, 10);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 16px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, isPc ? '名义人均 GDP vs 购买力平价 (PPP) 人均双轨对比' : '名义经济总量 vs 购买力平价 (PPP) 总盘对比 ($T)', padX + 18, bodyTop + 34, innerW - 300, { size: 16, group: 'ppp_head', label: 'ppp_title' });

    // Legend dots
    const lgX = W - padX - 270;
    ctx.fillStyle = pal.blue;
    ctx.beginPath(); ctx.arc(lgX, bodyTop + 28, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sub;
    ctx.font = '600 13px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, '名义汇率 (Nominal)', lgX + 10, bodyTop + 33, 120, { size: 13, group: 'ppp_lg', label: 'lg_nom' });

    ctx.fillStyle = pal.accent;
    ctx.beginPath(); ctx.arc(lgX + 140, bodyTop + 28, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sub;
    drawTextSafe(ctx, auditor, '购买力 (PPP)', lgX + 150, bodyTop + 33, 110, { size: 13, group: 'ppp_lg', label: 'lg_ppp' });

    // Select rows with China always included
    const pool = data.MACRO_PPP_DATA.slice().sort((a, b) => isPc ? (b.pcNom - a.pcNom) : (b.totPpp - a.totPpp));
    const listTop = bodyTop + 70;
    const listH = bodyBottom - listTop;
    const rowH = availH < 820 ? 48 : 54;
    const maxRows = Math.max(8, Math.min(16, Math.floor((listH - 42) / rowH)));
    let rows = pool.slice(0, maxRows);
    const cnRow = pool.find((r) => r.code === 'CN');
    if (cnRow && !rows.some((r) => r.code === 'CN')) {
      rows = rows.slice(0, maxRows - 1).concat([cnRow]);
    }

    ctx.fillStyle = pal.card;
    roundRect(ctx, padX, listTop, innerW, listH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    const maxVal = Math.max(1, ...rows.map((r) => Math.max(isPc ? r.pcNom : r.totNom, isPc ? r.pcPpp : r.totPpp)));
    const step = (listH - 44) / Math.max(1, rows.length);
    const nameColW = 152;
    const rightColW = 228;
    const barX = padX + 20 + nameColW;
    const barMaxW = Math.max(120, innerW - 40 - nameColW - rightColW);

    // Table header
    const hdY = listTop + 26;
    ctx.fillStyle = pal.muted;
    ctx.font = '700 12.5px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, '经济体', padX + 20, hdY, nameColW, { size: 12.5, group: 'ppp_th', label: 'th_name' });
    drawTextSafe(ctx, auditor, isPc ? (isCny() ? '双轨对比（人民币元/人）' : '双轨对比（美元 / 国际元）') : (isCny() ? '双轨对比（万亿人民币）' : '双轨对比（万亿美元）'), barX, hdY, barMaxW, { size: 12.5, group: 'ppp_th', label: 'th_bar' });
    drawTextSafe(ctx, auditor, '名义 / PPP (倍率)', W - padX - 20, hdY, rightColW, { align: 'right', size: 12.5, group: 'ppp_th', label: 'th_val' });

    rows.forEach((r, idx) => {
      const y0 = listTop + 36 + idx * step;
      const isCn = r.code === 'CN';
      if (isCn) {
        ctx.fillStyle = pal.bmBg;
        roundRect(ctx, padX + 10, y0 + 2, innerW - 20, step - 4, 6);
        ctx.fill();
        ctx.fillStyle = pal.bmLine;
        ctx.fillRect(padX + 10, y0 + 2, 4, step - 4);
      }
      const midY = y0 + step / 2;
      ctx.fillStyle = isCn ? pal.accent : pal.ink;
      ctx.font = `${isCn ? '800' : '600'} 14.5px "Segoe UI", "PingFang SC", sans-serif`;
      drawTextSafe(ctx, auditor, `${isCn ? '★ ' : ''}${r.zh}`, padX + 22, midY + 5, nameColW - 12, { size: 14.5, group: 'ppp_name', label: `pn_${idx}` });

      const nom = isPc ? r.pcNom : r.totNom;
      const ppp = isPc ? r.pcPpp : r.totPpp;
      const wNom = Math.max(6, (nom / maxVal) * barMaxW);
      const wPpp = Math.max(6, (ppp / maxVal) * barMaxW);

      ctx.fillStyle = pal.soft;
      roundRect(ctx, barX, midY - 11, barMaxW, 9, 3); ctx.fill();
      roundRect(ctx, barX, midY + 2, barMaxW, 9, 3); ctx.fill();

      ctx.fillStyle = pal.blue;
      roundRect(ctx, barX, midY - 11, wNom, 9, 3); ctx.fill();
      ctx.fillStyle = pal.accent;
      roundRect(ctx, barX, midY + 2, wPpp, 9, 3); ctx.fill();

      const ratio = nom > 0 ? (ppp / nom).toFixed(2) : '1.00';
      const valTxt = isPc
        ? `${fmtPcK(nom)} / ${fmtPcK(ppp)} (${ratio}×)`
        : `${fmtGdpT(nom)} / ${fmtGdpT(ppp)} (${ratio}×)`;
      ctx.fillStyle = isCn ? pal.accent : pal.sub;
      ctx.font = `${isCn ? '800' : '600'} 13px monospace`;
      drawTextSafe(ctx, auditor, valTxt, W - padX - 20, midY + 5, rightColW - 8, { align: 'right', size: 13, group: 'ppp_val', label: `pv_${idx}` });
    });
  }

  function drawCoreCities(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor) {
    const innerW = W - padX * 2;
    const availH = bodyBottom - bodyTop;
    const regColor = { us: pal.blue, cn: pal.coral, euap: pal.sage };

    // Region legend bar
    ctx.fillStyle = pal.card;
    roundRect(ctx, padX, bodyTop, innerW, 52, 10);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 16px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, isCny() ? '全球核心城市市域 GDP 同口径排名 (人民币 · 含人均产值)' : '全球核心城市市域 GDP 同口径排名 (亿美元 · 含人均产值)', padX + 18, bodyTop + 31, innerW - 290, { size: 16, group: 'ct_hd', label: 'ct_h' });

    const lx = W - padX - 260;
    [['北美', pal.blue, 0], ['中国', pal.coral, 80], ['欧亚太', pal.sage, 160]].forEach(([lbl, col, dx]) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(lx + dx, bodyTop + 26, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.sub;
      ctx.font = '600 13px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, lbl, lx + dx + 10, bodyTop + 31, 66, { size: 13, group: 'ct_lg', label: `cl_${lbl}` });
    });

    const boxTop = bodyTop + 66;
    const boxH = bodyBottom - boxTop;
    ctx.fillStyle = pal.card;
    roundRect(ctx, padX, boxTop, innerW, boxH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    const maxFit = Math.max(8, Math.min(mpState.cityLimit || 12, Math.floor((boxH - 44) / 44)));
    const rows = data.GLOBAL_CITIES.slice(0, maxFit);
    const maxGdp = rows[0]?.gdpB || 1354;
    const step = (boxH - 44) / Math.max(1, rows.length);

    const nameW = 200;
    const rightW = 215;
    const barX = padX + 20 + nameW;
    const barW = Math.max(120, innerW - 40 - nameW - rightW);

    ctx.fillStyle = pal.muted;
    ctx.font = '700 12.5px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, '排名 / 城市', padX + 20, boxTop + 26, nameW, { size: 12.5, group: 'ct_th', label: 'cth1' });
    drawTextSafe(ctx, auditor, '市域 GDP 规模阶梯', barX, boxTop + 26, barW, { size: 12.5, group: 'ct_th', label: 'cth2' });
    drawTextSafe(ctx, auditor, 'GDP 总量 · 人均 GDP', W - padX - 20, boxTop + 26, rightW, { align: 'right', size: 12.5, group: 'ct_th', label: 'cth3' });

    rows.forEach((ct, idx) => {
      const y0 = boxTop + 36 + idx * step;
      const midY = y0 + step / 2;
      const isCn = ct.ctry === 'CN';
      if (isCn) {
        ctx.fillStyle = pal.bmBg;
        roundRect(ctx, padX + 10, y0 + 2, innerW - 20, step - 4, 6);
        ctx.fill();
        ctx.fillStyle = pal.bmLine;
        ctx.fillRect(padX + 10, y0 + 2, 4, step - 4);
      }

      const cleanName = ct.zh.replace(/\s*\(.*?\)/g, '');
      ctx.fillStyle = isCn ? pal.accent : pal.ink;
      ctx.font = `${isCn ? '800' : '700'} 14.5px "Segoe UI", "PingFang SC", sans-serif`;
      drawTextSafe(ctx, auditor, `${String(idx + 1).padStart(2, '0')}  ${cleanName}`, padX + 22, midY + 5, nameW - 14, { size: 14.5, group: 'ct_n', label: `ctn_${idx}` });

      const fillW = Math.max(10, (ct.gdpB / maxGdp) * barW);
      ctx.fillStyle = pal.soft;
      roundRect(ctx, barX, midY - 9, barW, 18, 4);
      ctx.fill();
      ctx.fillStyle = regColor[ct.region] || pal.blue;
      roundRect(ctx, barX, midY - 9, fillW, 18, 4);
      ctx.fill();

      if (fillW > 110 && ct.zhTag) {
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '600 11px "Segoe UI", "PingFang SC", sans-serif';
        drawTextSafe(ctx, auditor, ct.zhTag, barX + 10, midY + 4, fillW - 18, { size: 11, group: 'ct_tag', label: `ctag_${idx}` });
      }

      const valStr = `${fmtGdpB(ct.gdpB)} · ${fmtPcK(ct.pc)}`;
      ctx.fillStyle = isCn ? pal.accent : pal.ink;
      ctx.font = '700 13.5px monospace';
      drawTextSafe(ctx, auditor, valStr, W - padX - 20, midY + 5, rightW - 10, { align: 'right', size: 13.5, group: 'ct_v', label: `ctv_${idx}` });
    });
  }

  function drawDevelopedIndustry(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor) {
    const innerW = W - padX * 2;
    const dev = data.developedData;
    const economies = (dev && Array.isArray(dev.economies)) ? dev.economies : [];
    const cnBm = dev && dev.chinaBenchmark ? dev.chinaBenchmark : null;

    // Legend header
    ctx.fillStyle = pal.card;
    roundRect(ctx, padX, bodyTop, innerW, 54, 10);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 15.5px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, 'IMF 发达经济体三大产业 100% 堆叠对比（含制造业子层）', padX + 18, bodyTop + 32, innerW - 380, { size: 15.5, group: 'ind_hd', label: 'ih' });

    const lgStart = W - padX - 365;
    [['农业', pal.sage, 0], ['工业', pal.coral, 76], ['制造业子层', pal.mfg, 152], ['服务业', pal.blue, 266]].forEach(([lbl, col, dx]) => {
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(lgStart + dx, bodyTop + 27, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.sub;
      ctx.font = '600 13px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, lbl, lgStart + dx + 10, bodyTop + 32, 92, { size: 13, group: 'ind_lg', label: `ilg_${lbl}` });
    });

    const boxTop = bodyTop + 68;
    const boxH = bodyBottom - boxTop;
    ctx.fillStyle = pal.card;
    roundRect(ctx, padX, boxTop, innerW, boxH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    const sorted = economies.slice().sort((a, b) => {
      if (mpState.industrySort === 'svc_desc') return (b.industrySplit?.svc || 0) - (a.industrySplit?.svc || 0);
      if (mpState.industrySort === 'ind_desc') return (b.industrySplit?.ind || 0) - (a.industrySplit?.ind || 0);
      if (mpState.industrySort === 'gdp_desc') return (b.gdpT || 0) - (a.gdpT || 0);
      return (b.industrySplit?.mfg || 0) - (a.industrySplit?.mfg || 0);
    });

    const maxRows = Math.max(8, Math.min(18, Math.floor((boxH - 46) / 40)));
    let rows = sorted.slice(0, mpState.showChinaBenchmark && cnBm ? maxRows - 1 : maxRows);
    if (mpState.showChinaBenchmark && cnBm) rows = [Object.assign({ isBenchmark: true }, cnBm)].concat(rows);

    const nameW = 148;
    const rightW = 248;
    const barX = padX + 20 + nameW;
    const barW = Math.max(160, innerW - 40 - nameW - rightW);

    // Header row with 0/25/50/75/100 + 3 numeric column headers
    const headY = boxTop + 26;
    ctx.fillStyle = pal.muted;
    ctx.font = '700 12px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, '经济体', padX + 20 + nameW - 12, headY, nameW - 12, { align: 'right', size: 12, group: 'ind_th', label: 'ith_n' });

    [0, 25, 50, 75, 100].forEach((t) => {
      const tx = barX + (t / 100) * barW;
      const al = t === 0 ? 'left' : (t === 100 ? 'right' : 'center');
      ctx.fillStyle = pal.muted;
      ctx.font = '600 11px monospace';
      drawTextSafe(ctx, auditor, `${t}%`, tx, headY, 44, { align: al, size: 11, group: 'ind_ax', label: `iax_${t}` });

      ctx.strokeStyle = pal.border;
      ctx.setLineDash([3, 4]);
      ctx.beginPath();
      ctx.moveTo(tx, boxTop + 36);
      ctx.lineTo(tx, boxTop + boxH - 12);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    const col1X = W - padX - 20 - 166;
    const col2X = W - padX - 20 - 80;
    const col3X = W - padX - 20;
    ctx.fillStyle = pal.sub;
    ctx.font = '700 12px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, '工业', col1X, headY, 76, { align: 'right', size: 12, group: 'ind_th', label: 'ith_1' });
    drawTextSafe(ctx, auditor, '含制造业', col2X, headY, 80, { align: 'right', size: 12, group: 'ind_th', label: 'ith_2' });
    drawTextSafe(ctx, auditor, '服务业', col3X, headY, 74, { align: 'right', size: 12, group: 'ind_th', label: 'ith_3' });

    const step = (boxH - 46) / Math.max(1, rows.length);
    rows.forEach((e, idx) => {
      const y0 = boxTop + 38 + idx * step;
      const midY = y0 + step / 2;
      const isBm = Boolean(e.isBenchmark);
      if (isBm) {
        ctx.fillStyle = pal.bmBg;
        roundRect(ctx, padX + 10, y0 + 1, innerW - 20, step - 2, 5);
        ctx.fill();
        ctx.fillStyle = pal.bmLine;
        ctx.fillRect(padX + 10, y0 + 1, 4, step - 2);
      }

      const sp = e.industrySplit || { agri: 0, ind: 0, mfg: 0, svc: 0 };
      const labelTxt = isBm ? '中国内地（对照）' : e.zh;
      ctx.fillStyle = isBm ? pal.accent : pal.ink;
      ctx.font = `${isBm ? '800' : '600'} 13.5px "Segoe UI", "PingFang SC", sans-serif`;
      drawTextSafe(ctx, auditor, labelTxt, padX + 20 + nameW - 12, midY + 4.5, nameW - 16, { align: 'right', size: 13.5, group: 'ind_n', label: `in_${idx}` });

      const barH = 18;
      const by = midY - barH / 2;
      const wA = (sp.agri / 100) * barW;
      const wI = (sp.ind / 100) * barW;
      const wS = Math.max(0, barW - wA - wI);
      const wMfg = (Math.min(sp.mfg, sp.ind) / 100) * barW;

      ctx.save();
      roundRect(ctx, barX, by, barW, barH, 4);
      ctx.clip();
      if (wA > 0) { ctx.fillStyle = pal.sage; ctx.fillRect(barX, by, wA, barH); }
      if (wI > 0) {
        ctx.fillStyle = pal.coral; ctx.fillRect(barX + wA, by, wI, barH);
        if (wMfg > 0) {
          ctx.fillStyle = pal.mfg;
          ctx.fillRect(barX + wA, by, wMfg, barH);
        }
      }
      if (wS > 0) { ctx.fillStyle = pal.blue; ctx.fillRect(barX + wA + wI, by, wS, barH); }

      // Crisp 1.5px white dividers between segments
      ctx.fillStyle = '#FFFFFF';
      if (wA > 0 && wI > 0) ctx.fillRect(barX + wA - 0.75, by, 1.5, barH);
      if ((wA + wI) > 0 && wS > 0) ctx.fillRect(barX + wA + wI - 0.75, by, 1.5, barH);
      ctx.restore();

      // In-bar centered numbers (hide if < 6% or narrow)
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '700 10.5px monospace';
      if (sp.agri >= 6 && wA >= 36) drawTextSafe(ctx, auditor, `${sp.agri.toFixed(0)}%`, barX + wA / 2, midY + 3.5, wA - 4, { align: 'center', size: 10.5, group: 'ind_in', label: `ia_${idx}` });
      if (sp.ind >= 6 && wI >= 36) drawTextSafe(ctx, auditor, `${sp.ind.toFixed(0)}%`, barX + wA + wI / 2, midY + 3.5, wI - 4, { align: 'center', size: 10.5, group: 'ind_in', label: `ii_${idx}` });
      if (sp.svc >= 6 && wS >= 36) drawTextSafe(ctx, auditor, `${sp.svc.toFixed(0)}%`, barX + wA + wI + wS / 2, midY + 3.5, wS - 4, { align: 'center', size: 10.5, group: 'ind_in', label: `is_${idx}` });

      ctx.font = `${isBm ? '800' : '600'} 12.5px monospace`;
      ctx.fillStyle = isBm ? pal.accent : '#B85239';
      drawTextSafe(ctx, auditor, `${sp.ind.toFixed(1)}%`, col1X, midY + 4.5, 74, { align: 'right', size: 12.5, group: 'ind_c1', label: `ic1_${idx}` });
      ctx.fillStyle = isBm ? pal.accent : '#8F3E2A';
      drawTextSafe(ctx, auditor, `${sp.mfg.toFixed(1)}%`, col2X, midY + 4.5, 78, { align: 'right', size: 12.5, group: 'ind_c2', label: `ic2_${idx}` });
      ctx.fillStyle = isBm ? pal.accent : pal.blue;
      drawTextSafe(ctx, auditor, `${sp.svc.toFixed(1)}%`, col3X, midY + 4.5, 72, { align: 'right', size: 12.5, group: 'ind_c3', label: `ic3_${idx}` });
    });
  }

  function drawGlobalBrandsMatrix(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor) {
    const innerW = W - padX * 2;
    const availH = bodyBottom - bodyTop;
    const isWide = W > H_REF;
    const dev = data.developedData;
    const sectors = (dev && Array.isArray(dev.sectors)) ? dev.sectors : [];
    const economies = (dev && Array.isArray(dev.economies)) ? dev.economies : [];

    const cols = isWide ? 4 : 2;
    const rowsN = Math.ceil(Math.max(1, sectors.length) / cols);
    const gap = 14;
    const cardW = (innerW - gap * (cols - 1)) / cols;
    const cardH = Math.min(260, (availH - gap * (rowsN - 1)) / rowsN);

    sectors.forEach((sec, idx) => {
      const col = idx % cols;
      const row = Math.floor(idx / cols);
      const x = padX + col * (cardW + gap);
      const y = bodyTop + row * (cardH + gap);

      ctx.fillStyle = pal.card;
      roundRect(ctx, x, y, cardW, cardH, 12);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      // Colored top accent bar
      ctx.fillStyle = sec.color || pal.blue;
      roundRect(ctx, x, y, cardW, 6, 3);
      ctx.fill();

      const members = economies.filter((e) => Array.isArray(e.sectors) && e.sectors.includes(sec.id));
      const brandPool = [];
      members.forEach((m) => {
        (m.brands || []).slice(0, 2).forEach((b) => {
          if (brandPool.length < 6) brandPool.push(`${b.name}(${m.zh.replace('中国', '')})`);
        });
      });

      ctx.fillStyle = pal.ink;
      ctx.font = '800 17px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, sec.zh, x + 16, y + 32, cardW - 84, { size: 17, group: `bm_${idx}`, label: `bmt_${idx}` });

      ctx.fillStyle = sec.color || pal.blue;
      ctx.font = '700 12.5px monospace';
      drawTextSafe(ctx, auditor, `${members.length}经济体`, x + cardW - 16, y + 32, 74, { align: 'right', size: 12.5, group: `bm_${idx}`, label: `bmc_${idx}` });

      ctx.fillStyle = pal.sub;
      ctx.font = '500 13px "Segoe UI", "PingFang SC", sans-serif';
      const descLines = wrapText(ctx, sec.desc, cardW - 32, 2);
      descLines.forEach((ln, li) => {
        drawTextSafe(ctx, auditor, ln, x + 16, y + 56 + li * 19, cardW - 32, { size: 13, group: `bm_${idx}`, label: `bmd_${idx}_${li}` });
      });

      const countriesY = y + 56 + descLines.length * 19 + 12;
      const topCtry = members.slice(0, 6).map((m) => m.zh).join(' · ');
      ctx.fillStyle = pal.muted;
      ctx.font = '600 12px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, `核心阵营：${topCtry}`, x + 16, countriesY, cardW - 32, { size: 12, group: `bm_${idx}`, label: `bmct_${idx}` });

      // Brand pills wrapped cleanly inside remaining box height
      let px = x + 16;
      let py = countriesY + 14;
      const maxPy = y + cardH - 26;
      ctx.font = '600 12px "Segoe UI", "PingFang SC", sans-serif';
      for (let bi = 0; bi < brandPool.length; bi++) {
        const txt = fitText(ctx, brandPool[bi], cardW - 44);
        const pw = measureTextW(ctx, txt) + 16;
        if (px + pw > x + cardW - 16) {
          px = x + 16;
          py += 26;
        }
        if (py > maxPy) break;
        ctx.fillStyle = pal.soft;
        roundRect(ctx, px, py, pw, 21, 5);
        ctx.fill();
        ctx.fillStyle = pal.ink;
        drawTextSafe(ctx, auditor, txt, px + 8, py + 15, pw - 12, { size: 12, group: `bm_p_${idx}`, label: `bmp_${idx}_${bi}` });
        px += pw + 6;
      }
    });
  }

  function drawXiaolvshuCover(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor) {
    const innerW = W - padX * 2;
    const availH = bodyBottom - bodyTop;
    const isWide = W > H_REF;

    // Hero insight card
    const heroH = isWide ? 168 : (availH < 820 ? 150 : 185);
    ctx.fillStyle = pal.blue;
    roundRect(ctx, padX, bodyTop, innerW, heroH, 14);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.78)';
    ctx.font = '700 14px monospace';
    drawTextSafe(ctx, auditor, '2026E GLOBAL MACRO BRIEFING · 30秒速读卡', padX + 24, bodyTop + 34, innerW - 48, { size: 14, group: 'cov_h', label: 'ch_k' });

    ctx.fillStyle = '#FFFFFF';
    ctx.font = `800 ${isWide ? 36 : 32}px "Georgia", "PingFang SC", serif`;
    drawTextSafe(ctx, auditor, `全球 ${fmtGdpT(120.5)} 经济版图：谁在增长，谁握护城河？`, padX + 24, bodyTop + (heroH < 160 ? 84 : 94), innerW - 48, { size: 32, group: 'cov_h', label: 'ch_t' });

    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    ctx.font = '500 17px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, '中美双极占比超四成 · 41 个发达经济体靠什么赚取全球高附加值溢价', padX + 24, bodyTop + heroH - 28, innerW - 48, { size: 17, group: 'cov_h', label: 'ch_s' });

    // 4 High-impact highlight cards
    const gridTop = bodyTop + heroH + 16;
    const cols = isWide ? 4 : 2;
    const gap = 14;
    const cw = (innerW - gap * (cols - 1)) / cols;
    const ch = isWide ? 185 : Math.min(182, (bodyBottom - gridTop - 160) / 2 - 8);
    const highlights = [
      { k: '01 · 经济总盘', v: fmtGdpT(120.5), d: `美 ${fmtGdpT(31.4)} · 中 ${fmtGdpT(20.5)}，德印日争夺全球第三至第五` },
      { k: '02 · 购买力平价', v: '1.98×', d: `中国 PPP 总量达 ${fmtGdpT(38.5)}，卢森堡/新加坡人均领跑` },
      { k: '03 · 超级城市群', v: `纽约 ${fmtGdpT(1.354)}`, d: '纽约/东京/上海/伦敦领衔，中美欧亚多极引擎分化' },
      { k: '04 · 发达体护城河', v: '75%+ 服务业', d: '美抓AI金融、荷台韩卡位芯片、法瑞握顶奢与原研药' }
    ];

    highlights.forEach((it, idx) => {
      const x = padX + (idx % cols) * (cw + gap);
      const y = gridTop + Math.floor(idx / cols) * (ch + gap);
      ctx.fillStyle = pal.card;
      roundRect(ctx, x, y, cw, ch, 12);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      ctx.fillStyle = pal.accent;
      ctx.font = '700 13.5px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, it.k, x + 18, y + 30, cw - 36, { size: 13.5, group: `cov_c_${idx}`, label: `ck_${idx}` });

      ctx.fillStyle = pal.ink;
      ctx.font = '800 30px monospace';
      drawTextSafe(ctx, auditor, it.v, x + 18, y + 74, cw - 36, { size: 30, group: `cov_c_${idx}`, label: `cv_${idx}` });

      ctx.fillStyle = pal.sub;
      ctx.font = '500 14px "Segoe UI", "PingFang SC", sans-serif';
      const lines = wrapText(ctx, it.d, cw - 36, 3);
      lines.forEach((ln, li) => {
        drawTextSafe(ctx, auditor, ln, x + 18, y + 106 + li * 21, cw - 36, { size: 14, group: `cov_c_${idx}`, label: `cd_${idx}_${li}` });
      });
    });

    // Bottom quick comparison strip
    const stripY = gridTop + Math.ceil(highlights.length / cols) * (ch + gap) + 4;
    const stripH = bodyBottom - stripY;
    if (stripH >= 96) {
      ctx.fillStyle = pal.bmBg;
      roundRect(ctx, padX, stripY, innerW, stripH, 12);
      ctx.fill();
      ctx.strokeStyle = pal.bmLine;
      ctx.lineWidth = 1.5;
      ctx.stroke();

      ctx.fillStyle = pal.accent;
      ctx.font = '800 16px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, '★ 宏观投研核心启示', padX + 20, stripY + 34, innerW - 40, { size: 16, group: 'cov_b', label: 'cb_h' });

      ctx.fillStyle = pal.ink;
      ctx.font = '600 15.5px "Segoe UI", "PingFang SC", sans-serif';
      const takeaway = '看懂全球经济不能只看 GDP 总量：更要看人均购买力、核心城市群集聚度，以及 41 个发达经济体在半导体、原研药、顶奢与金融结算上的真实护城河。';
      const tLines = wrapText(ctx, takeaway, innerW - 40, 3);
      tLines.forEach((ln, li) => {
        drawTextSafe(ctx, auditor, ln, padX + 20, stripY + 62 + li * 23, innerW - 40, { size: 15.5, group: 'cov_b', label: `cb_t_${li}` });
      });
    }
  }

  let H_REF = 1080;

  function getRegionMeta(id) {
    return REGIONS.find((r) => r.id === id) || REGIONS[0];
  }

  function buildScopeDict(data) {
    const dash = data && data.macroDashboard;
    if (dash && dash.countries && Object.keys(dash.countries).length) {
      return {
        years: Array.isArray(dash.years) && dash.years.length ? dash.years : [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026],
        yearLabels: Array.isArray(dash.yearLabels) && dash.yearLabels.length ? dash.yearLabels : ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026E'],
        globalGdp: Array.isArray(dash.globalGdp) && dash.globalGdp.length ? dash.globalGdp : data.GLOBAL_GDP_TOTAL,
        countries: dash.countries
      };
    }
    const iso2To3 = {
      LU: 'LUX', CH: 'CHE', IE: 'IRL', NO: 'NOR', SG: 'SGP', US: 'USA', IS: 'ISL', QA: 'QAT', DK: 'DNK', AU: 'AUS',
      NL: 'NLD', SE: 'SWE', BE: 'BEL', AT: 'AUT', DE: 'DEU', CA: 'CAN', FI: 'FIN', IL: 'ISR', UK: 'GBR', AE: 'ARE',
      FR: 'FRA', NZ: 'NZL', IT: 'ITA', KR: 'KOR', ES: 'ESP', JP: 'JPN', SA: 'SAU', PL: 'POL', CL: 'CHL', RU: 'RUS',
      MX: 'MEX', AR: 'ARG', MY: 'MYS', CN: 'CHN', TR: 'TUR', BR: 'BRA', TH: 'THA', ZA: 'ZAF', ID: 'IDN', VN: 'VNM',
      PH: 'PHL', EG: 'EGY', IN: 'IND', NG: 'NGA'
    };
    const countries = {};
    (data.MACRO_PPP_DATA || []).forEach((p) => {
      const iso3 = iso2To3[p.code] || p.code;
      const hist = (data.MACRO_GDP_10Y || []).find((g) => g.id === p.code.toLowerCase() || (p.code === 'UK' && g.id === 'uk'));
      const ratio = p.pcNom > 0 ? p.pcPpp / p.pcNom : 1.25;
      const pcArr = hist ? hist.pc10y.slice() : Array(11).fill(p.pcNom);
      const gdpArr = hist ? hist.nom.slice() : Array(11).fill(p.totNom);
      const grArr = hist ? hist.gr.slice() : Array(11).fill(2.0);
      countries[iso3] = {
        iso3,
        iso2: p.code,
        zh: p.zh,
        en: p.en,
        region: p.region || 'apac',
        imfClass: p.imfClass || 'adv',
        color: (hist && hist.color) || '#2B4C7E',
        gdp: gdpArr,
        gdpPerCapita: pcArr,
        growth: grArr,
        pppPerCapita: pcArr.map((v) => Math.round(v * ratio))
      };
    });
    return {
      years: [2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025, 2026],
      yearLabels: ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026E'],
      globalGdp: data.GLOBAL_GDP_TOTAL,
      countries
    };
  }

  function resolveDynamicTitleSub(data) {
    const lay = getLayoutMeta(mpState.layout);
    const fxNote = isCny() ? ` · 人民币计价 (1 USD≈¥${getFxRate().toFixed(4)})` : '';
    if (mpState.layout !== 'region_country_gdp') {
      return {
        title: (mpState.customTitle || '').trim() || lay.defaultTitle,
        subtitle: (mpState.customSubtitle || '').trim() || `${lay.defaultSub}${fxNote}`
      };
    }
    const store = buildScopeDict(data);
    const yIdx = Math.max(0, Math.min(store.yearLabels.length - 1, mpState.scopeYearIdx | 0));
    const yLbl = store.yearLabels[yIdx] || '2026E';
    let autoTitle = lay.defaultTitle;
    let autoSub = lay.defaultSub;
    if (mpState.scopeType === 'country') {
      const c = store.countries[mpState.scopeIso3] || store.countries.LUX || Object.values(store.countries)[0];
      if (c) {
        const reg = getRegionMeta(c.region);
        const candidate = `${c.zh}人均GDP与十年走势`;
        autoTitle = unicodeLen(candidate) <= 20 ? candidate : `${c.zh}人均GDP专卡`;
        autoSub = `${c.en} (${c.iso3}) · ${reg.zh} · ${yLbl} 名义与 PPP 双轨${fxNote}`;
      }
    } else {
      const reg = getRegionMeta(mpState.scopeRegion);
      const count = Object.values(store.countries).filter((c) => reg.id === 'all' || c.region === reg.id).length;
      autoTitle = reg.titleZh;
      autoSub = `${reg.en} · ${yLbl} · 覆盖 ${count} 国 GDP 总盘与人均双轨${fxNote}`;
    }
    return {
      title: (mpState.customTitle || '').trim() || autoTitle,
      subtitle: (mpState.customSubtitle || '').trim() || autoSub
    };
  }

  function fmtGdpT(val) {
    const v = Number(val) || 0;
    if (isCny()) {
      const wy = v * getFxRate(); // 万亿人民币
      if (wy >= 10) return `¥${wy.toFixed(1)}万亿`;
      if (wy >= 1) return `¥${wy.toFixed(2)}万亿`;
      const yi = wy * 10000;
      return yi >= 100 ? `¥${Math.round(yi).toLocaleString('en-US')}亿` : `¥${yi.toFixed(1)}亿`;
    }
    if (v >= 10) return `$${v.toFixed(1)}T`;
    if (v >= 1) return `$${v.toFixed(2)}T`;
    if (v >= 0.1) return `$${(v * 1000).toFixed(0)}B`;
    return `$${(v * 1000).toFixed(1)}B`;
  }

  function fmtGdpB(valB) {
    return fmtGdpT((Number(valB) || 0) / 1000);
  }

  function fmtPc(val) {
    const raw = Number(val) || 0;
    if (isCny()) {
      return `¥${Math.round(raw * getFxRate()).toLocaleString('en-US')}`;
    }
    return `$${Math.round(raw).toLocaleString('en-US')}`;
  }

  function fmtPcK(val) {
    const raw = Number(val) || 0;
    if (isCny()) {
      const cny = raw * getFxRate();
      if (cny >= 10000) return `¥${(cny / 10000).toFixed(1)}万`;
      return `¥${Math.round(cny).toLocaleString('en-US')}`;
    }
    if (raw >= 10000) return `$${(raw / 1000).toFixed(1)}k`;
    return `$${Math.round(raw).toLocaleString('en-US')}`;
  }

  function drawCountryGdpCard(ctx, pal, W, bodyTop, bodyBottom, padX, store, yIdx, auditor) {
    const innerW = W - padX * 2;
    const availH = bodyBottom - bodyTop;
    const isWide = W > H_REF;
    const allList = Object.values(store.countries);
    const c = store.countries[mpState.scopeIso3] || store.countries.LUX || allList[0];
    if (!c) return;

    const yLbl = store.yearLabels[yIdx] || '2026E';
    const pcNom = Number(c.gdpPerCapita?.[yIdx] || 0);
    const pcPpp = Number(c.pppPerCapita?.[yIdx] || 0);
    const gdpVal = Number(c.gdp?.[yIdx] || 0);
    const grVal = Number(c.growth?.[yIdx] || 0);
    const globalTot = Number(store.globalGdp?.[yIdx] || 120.5);
    const sharePct = globalTot > 0 ? (gdpVal / globalTot) * 100 : 0;
    const pppRatio = pcNom > 0 ? pcPpp / pcNom : 1;

    const globalPcRank = allList.slice().sort((a, b) => (b.gdpPerCapita?.[yIdx] || 0) - (a.gdpPerCapita?.[yIdx] || 0)).findIndex((x) => x.iso3 === c.iso3) + 1;
    const globalPppRank = allList.slice().sort((a, b) => (b.pppPerCapita?.[yIdx] || 0) - (a.pppPerCapita?.[yIdx] || 0)).findIndex((x) => x.iso3 === c.iso3) + 1;
    const regPeersAll = allList.filter((x) => x.region === c.region).sort((a, b) => (b.gdpPerCapita?.[yIdx] || 0) - (a.gdpPerCapita?.[yIdx] || 0));
    const regPcRank = regPeersAll.findIndex((x) => x.iso3 === c.iso3) + 1;
    const regMeta = getRegionMeta(c.region);

    const kpis = [
      { label: `人均名义 GDP (${yLbl})`, val: fmtPc(pcNom), sub: `全球 #${globalPcRank} · ${regMeta.zh} #${regPcRank}` },
      { label: `人均 PPP 购买力 (${yLbl})`, val: fmtPc(pcPpp), sub: `全球 #${globalPppRank} · 倍率 ${pppRatio.toFixed(2)}×` },
      { label: `名义 GDP 总盘 (${yLbl})`, val: fmtGdpT(gdpVal), sub: `占全球经济总盘 ${sharePct >= 0.1 ? sharePct.toFixed(2) : sharePct.toFixed(3)}%` },
      { label: `实际 GDP 增速 (${yLbl})`, val: `${grVal >= 0 ? '+' : ''}${grVal.toFixed(1)}%`, sub: c.imfClass === 'adv' ? 'IMF 发达经济体' : 'IMF 新兴与发展中' }
    ];

    const kpiCols = isWide ? 4 : 2;
    const kpiGap = 14;
    const kpiW = (innerW - kpiGap * (kpiCols - 1)) / kpiCols;
    const kpiH = isWide ? 102 : (availH < 820 ? 84 : 96);

    kpis.forEach((kp, idx) => {
      const col = idx % kpiCols;
      const row = Math.floor(idx / kpiCols);
      const x = padX + col * (kpiW + kpiGap);
      const y = bodyTop + row * (kpiH + 12);
      ctx.fillStyle = pal.card;
      roundRect(ctx, x, y, kpiW, kpiH, 10);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = idx === 1 ? pal.blue : pal.accent;
      ctx.fillRect(x, y + 12, 4, kpiH - 24);

      ctx.fillStyle = pal.muted;
      ctx.font = '600 13px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, kp.label, x + 16, y + 27, kpiW - 26, { size: 13, group: 'ckpi', label: `ckl_${idx}` });

      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${kpiH < 90 ? 23 : 26}px monospace`;
      drawTextSafe(ctx, auditor, kp.val, x + 16, y + (kpiH < 90 ? 56 : 62), kpiW - 26, { size: 25, group: 'ckpi', label: `ckv_${idx}` });

      ctx.fillStyle = pal.sub;
      ctx.font = '500 12.5px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, kp.sub, x + 16, y + kpiH - 12, kpiW - 26, { size: 12.5, group: 'ckpi', label: `cks_${idx}` });
    });

    const kpiRows = Math.ceil(kpis.length / kpiCols);
    const mainTop = bodyTop + kpiRows * (kpiH + 12) + 8;
    const restH = bodyBottom - mainTop;

    // Trend box (Left on wide, Top on portrait)
    const trW = isWide ? innerW * 0.56 : innerW;
    const trH = isWide ? restH : Math.min(restH * 0.49, 410);

    ctx.fillStyle = pal.card;
    roundRect(ctx, padX, mainTop, trW, trH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 17px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, isCny() ? `${c.zh} 人均 GDP 十年走势 (2016–2026E · 人民币元)` : `${c.zh} 人均 GDP 十年走势 (2016–2026E · 美元/国际元)`, padX + 20, mainTop + 32, trW - 190, { size: 17, group: 'ctr', label: 'ctr_t' });

    // Legend top-right of trend card
    const lgX = padX + trW - 166;
    ctx.fillStyle = pal.blue;
    ctx.beginPath(); ctx.arc(lgX, mainTop + 26, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sub;
    ctx.font = '600 12px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, '名义人均', lgX + 8, mainTop + 31, 60, { size: 12, group: 'ctr_lg', label: 'clg_1' });

    ctx.fillStyle = pal.accent;
    ctx.beginPath(); ctx.arc(lgX + 76, mainTop + 26, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sub;
    drawTextSafe(ctx, auditor, 'PPP人均', lgX + 84, mainTop + 31, 66, { size: 12, group: 'ctr_lg', label: 'clg_2' });

    const nomArr = Array.isArray(c.gdpPerCapita) ? c.gdpPerCapita : [];
    const pppArr = Array.isArray(c.pppPerCapita) ? c.pppPerCapita : [];
    const maxV = Math.max(1000, ...nomArr, ...pppArr) * 1.12;
    const minV = Math.max(0, Math.min(...nomArr, ...pppArr) * 0.72);
    const spanV = Math.max(1, maxV - minV);

    const pL = padX + 66;
    const pR = padX + trW - 96;
    const pT = mainTop + 56;
    const pB = mainTop + trH - 42;
    const pW = Math.max(120, pR - pL);
    const pH = Math.max(80, pB - pT);

    for (let g = 0; g <= 3; g++) {
      const val = minV + (spanV * g) / 3;
      const yy = pB - ((val - minV) / spanV) * pH;
      ctx.strokeStyle = pal.border;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(pL, yy); ctx.lineTo(pR, yy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = pal.muted;
      ctx.font = '600 11.5px monospace';
      drawTextSafe(ctx, auditor, fmtPcK(val), pL - 8, yy + 4, 56, { align: 'right', size: 11.5, group: 'ctr_y', label: `cy_${g}` });
    }

    const totalPts = Math.max(1, store.yearLabels.length - 1);
    [0, 2, 4, 6, 8, 10].forEach((ti, li) => {
      if (ti >= store.yearLabels.length) return;
      const xx = pL + (ti / totalPts) * pW;
      const al = li === 0 ? 'left' : (ti === totalPts ? 'right' : 'center');
      ctx.fillStyle = ti === yIdx ? pal.accent : pal.muted;
      ctx.font = `${ti === yIdx ? '800' : '600'} 11.5px monospace`;
      drawTextSafe(ctx, auditor, store.yearLabels[ti], xx, pB + 22, 54, { align: al, size: 11.5, group: 'ctr_x', label: `cx_${ti}` });
    });

    // Vertical guide for selected year
    const selX = pL + (yIdx / totalPts) * pW;
    ctx.strokeStyle = pal.accentSoft;
    ctx.lineWidth = 10;
    ctx.beginPath(); ctx.moveTo(selX, pT); ctx.lineTo(selX, pB); ctx.stroke();
    ctx.lineWidth = 1;

    const plotLine = (arr, color) => {
      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      arr.forEach((v, i) => {
        const px = pL + (i / totalPts) * pW;
        const py = pB - ((v - minV) / spanV) * pH;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      arr.forEach((v, i) => {
        const px = pL + (i / totalPts) * pW;
        const py = pB - ((v - minV) / spanV) * pH;
        ctx.fillStyle = color;
        ctx.beginPath(); ctx.arc(px, py, i === yIdx ? 5.5 : 2.8, 0, Math.PI * 2); ctx.fill();
      });
    };
    plotLine(nomArr, pal.blue);
    plotLine(pppArr, pal.accent);

    // Anti-collision end labels (Nom & PPP at last year)
    const lastIdx = store.yearLabels.length - 1;
    const endNom = nomArr[lastIdx] || 0;
    const endPpp = pppArr[lastIdx] || 0;
    let yNomLbl = Math.max(pT + 8, Math.min(pB - 6, pB - ((endNom - minV) / spanV) * pH));
    let yPppLbl = Math.max(pT + 8, Math.min(pB - 6, pB - ((endPpp - minV) / spanV) * pH));
    if (Math.abs(yNomLbl - yPppLbl) < 22) {
      const mid = (yNomLbl + yPppLbl) / 2;
      if (endPpp >= endNom) { yPppLbl = Math.max(pT + 8, mid - 12); yNomLbl = Math.min(pB - 6, mid + 12); }
      else { yNomLbl = Math.max(pT + 8, mid - 12); yPppLbl = Math.min(pB - 6, mid + 12); }
    }
    ctx.fillStyle = pal.blue;
    ctx.font = '700 12px monospace';
    drawTextSafe(ctx, auditor, fmtPcK(endNom), pR + 10, yNomLbl + 4, 80, { size: 12, group: 'ctr_el', label: 'cel_nom' });
    ctx.fillStyle = pal.accent;
    drawTextSafe(ctx, auditor, fmtPcK(endPpp), pR + 10, yPppLbl + 4, 80, { size: 12, group: 'ctr_el', label: 'cel_ppp' });

    // Peer comparison panel
    const px0 = isWide ? padX + trW + 16 : padX;
    const py0 = isWide ? mainTop : mainTop + trH + 14;
    const pw0 = isWide ? innerW - trW - 16 : innerW;
    const ph0 = isWide ? restH : bodyBottom - py0;

    ctx.fillStyle = pal.card;
    roundRect(ctx, px0, py0, pw0, ph0, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 16.5px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, `${regMeta.zh}标杆对照（人均名义 / PPP / GDP总盘）`, px0 + 18, py0 + 30, pw0 - 36, { size: 16.5, group: 'cpeer', label: 'cpeer_t' });

    const maxPeerRows = Math.max(5, Math.min(8, Math.floor((ph0 - 52) / 42)));
    let peers = regPeersAll.slice(0, maxPeerRows);
    if (!peers.some((x) => x.iso3 === c.iso3)) {
      peers = peers.slice(0, maxPeerRows - 1).concat([c]);
    }
    if (mpState.showChinaBenchmark && c.iso3 !== 'CHN' && store.countries.CHN && !peers.some((x) => x.iso3 === 'CHN')) {
      peers = peers.slice(0, maxPeerRows - 1).concat([store.countries.CHN]);
    }
    peers.sort((a, b) => (b.gdpPerCapita?.[yIdx] || 0) - (a.gdpPerCapita?.[yIdx] || 0));

    const peerMax = Math.max(1, ...peers.map((p) => Math.max(p.gdpPerCapita?.[yIdx] || 0, p.pppPerCapita?.[yIdx] || 0)));
    const pStep = (ph0 - 54) / Math.max(1, peers.length);
    const nmW = Math.min(130, pw0 * 0.25);
    const valW = Math.min(188, pw0 * 0.34);
    const bX = px0 + 18 + nmW + 8;
    const bMaxW = Math.max(50, pw0 - 36 - nmW - valW - 16);

    peers.forEach((p, idx) => {
      const ry0 = py0 + 46 + idx * pStep;
      const midY = ry0 + pStep / 2;
      const isSelf = p.iso3 === c.iso3;
      const isCn = p.iso3 === 'CHN' && !isSelf;
      if (isSelf || isCn) {
        ctx.fillStyle = isSelf ? pal.accentSoft : pal.bmBg;
        roundRect(ctx, px0 + 10, ry0 + 2, pw0 - 20, pStep - 4, 6);
        ctx.fill();
        ctx.fillStyle = isSelf ? pal.accent : pal.bmLine;
        ctx.fillRect(px0 + 10, ry0 + 2, 4, pStep - 4);
      }

      ctx.fillStyle = isSelf ? pal.accent : (isCn ? pal.accent : pal.ink);
      ctx.font = `${isSelf || isCn ? '800' : '600'} 13.5px "Segoe UI", "PingFang SC", sans-serif`;
      const tag = isSelf ? `★ ${p.zh}` : (isCn ? `${p.zh}(对照)` : p.zh);
      drawTextSafe(ctx, auditor, tag, px0 + 20, midY + 4.5, nmW - 8, { size: 13.5, group: 'cp_n', label: `cpn_${idx}` });

      const pNom = Number(p.gdpPerCapita?.[yIdx] || 0);
      const pPpp = Number(p.pppPerCapita?.[yIdx] || 0);
      const pGdp = Number(p.gdp?.[yIdx] || 0);

      ctx.fillStyle = pal.soft;
      roundRect(ctx, bX, midY - 9, bMaxW, 7, 3); ctx.fill();
      roundRect(ctx, bX, midY + 1, bMaxW, 7, 3); ctx.fill();

      ctx.fillStyle = isSelf ? pal.blue : pal.blue;
      roundRect(ctx, bX, midY - 9, Math.max(5, (pNom / peerMax) * bMaxW), 7, 3); ctx.fill();
      ctx.fillStyle = pal.accent;
      roundRect(ctx, bX, midY + 1, Math.max(5, (pPpp / peerMax) * bMaxW), 7, 3); ctx.fill();

      ctx.fillStyle = isSelf ? pal.ink : pal.sub;
      ctx.font = `${isSelf ? '800' : '600'} 11.5px monospace`;
      drawTextSafe(ctx, auditor, `${fmtPcK(pNom)}/${fmtPcK(pPpp)} · ${fmtGdpT(pGdp)}`, px0 + pw0 - 18, midY + 4.5, valW, { align: 'right', size: 11.5, group: 'cp_v', label: `cpv_${idx}` });
    });
  }

  function drawRegionGdpPanel(ctx, pal, W, bodyTop, bodyBottom, padX, store, yIdx, auditor) {
    const innerW = W - padX * 2;
    const availH = bodyBottom - bodyTop;
    const isWide = W > H_REF;
    const regMeta = getRegionMeta(mpState.scopeRegion);
    const yLbl = store.yearLabels[yIdx] || '2026E';
    const allList = Object.values(store.countries);
    const list = allList.filter((c) => regMeta.id === 'all' || c.region === regMeta.id);
    if (!list.length) return;

    const totalGdp = list.reduce((s, c) => s + Number(c.gdp?.[yIdx] || 0), 0);
    const globalTot = Math.max(totalGdp, Number(store.globalGdp?.[yIdx] || 120.5));
    const sharePct = globalTot > 0 ? (totalGdp / globalTot) * 100 : 0;

    const byGdp = list.slice().sort((a, b) => (b.gdp?.[yIdx] || 0) - (a.gdp?.[yIdx] || 0));
    const byPc = list.slice().sort((a, b) => (b.gdpPerCapita?.[yIdx] || 0) - (a.gdpPerCapita?.[yIdx] || 0));
    const pcVals = byPc.map((c) => Number(c.gdpPerCapita?.[yIdx] || 0));
    const medianPc = pcVals[Math.floor(pcVals.length / 2)] || 0;
    const topGdp = byGdp[0];
    const topPc = byPc[0];

    const kpis = [
      { label: `${regMeta.zh} GDP 总盘 (${yLbl})`, val: fmtGdpT(totalGdp), sub: `汇总 ${list.length} 个主要样本经济体` },
      { label: '占全球经济比重', val: `${sharePct.toFixed(1)}%`, sub: `全球参考总盘 ${fmtGdpT(globalTot)}` },
      { label: '样本人均 GDP 中位数', val: fmtPc(medianPc), sub: `最高 ${topPc.zh} ${fmtPcK(topPc.gdpPerCapita?.[yIdx])}` },
      { label: '总盘 / 人均领跑', val: `${topGdp.zh} / ${topPc.zh}`, sub: `${fmtGdpT(topGdp.gdp?.[yIdx])} · ${fmtPcK(topPc.gdpPerCapita?.[yIdx])}` }
    ];

    const kpiCols = isWide ? 4 : 2;
    const kpiGap = 14;
    const kpiW = (innerW - kpiGap * (kpiCols - 1)) / kpiCols;
    const kpiH = isWide ? 100 : (availH < 820 ? 82 : 94);

    kpis.forEach((kp, idx) => {
      const col = idx % kpiCols;
      const row = Math.floor(idx / kpiCols);
      const x = padX + col * (kpiW + kpiGap);
      const y = bodyTop + row * (kpiH + 12);
      ctx.fillStyle = pal.card;
      roundRect(ctx, x, y, kpiW, kpiH, 10);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();
      ctx.fillStyle = idx % 2 === 0 ? pal.accent : pal.blue;
      ctx.fillRect(x, y + 12, 4, kpiH - 24);

      ctx.fillStyle = pal.muted;
      ctx.font = '600 13px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, kp.label, x + 16, y + 26, kpiW - 26, { size: 13, group: 'rkpi', label: `rkl_${idx}` });

      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${kpiH < 88 ? 22 : 24}px monospace`;
      drawTextSafe(ctx, auditor, kp.val, x + 16, y + (kpiH < 88 ? 55 : 60), kpiW - 26, { size: 23, group: 'rkpi', label: `rkv_${idx}` });

      ctx.fillStyle = pal.sub;
      ctx.font = '500 12px "Segoe UI", "PingFang SC", sans-serif';
      drawTextSafe(ctx, auditor, kp.sub, x + 16, y + kpiH - 12, kpiW - 26, { size: 12, group: 'rkpi', label: `rks_${idx}` });
    });

    const kpiRows = Math.ceil(kpis.length / kpiCols);
    const mainTop = bodyTop + kpiRows * (kpiH + 12) + 8;
    const restH = bodyBottom - mainTop;

    // Two side-by-side panels on wide; stacked on portrait/square
    const panelGap = 14;
    const gdpX = padX;
    const gdpY = mainTop;
    const gdpW = isWide ? (innerW - panelGap) * 0.46 : innerW;
    const gdpH = isWide ? restH : Math.floor((restH - panelGap) * 0.47);

    const pcX = isWide ? padX + gdpW + panelGap : padX;
    const pcY = isWide ? mainTop : mainTop + gdpH + panelGap;
    const pcW = isWide ? innerW - gdpW - panelGap : innerW;
    const pcH = isWide ? restH : bodyBottom - pcY;

    // Panel A: GDP Total ranking
    ctx.fillStyle = pal.card;
    roundRect(ctx, gdpX, gdpY, gdpW, gdpH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 16px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, `① ${regMeta.zh} GDP 总盘排行 (${yLbl})`, gdpX + 18, gdpY + 30, gdpW - 120, { size: 16, group: 'rgdp', label: 'rgdp_t' });
    ctx.fillStyle = pal.muted;
    ctx.font = '600 11.5px monospace';
    drawTextSafe(ctx, auditor, '总盘 / 区域占比', gdpX + gdpW - 18, gdpY + 30, 110, { align: 'right', size: 11.5, group: 'rgdp', label: 'rgdp_u' });

    const maxGdpRows = Math.max(5, Math.min(10, Math.floor((gdpH - 46) / 31)));
    const gdpRows = byGdp.slice(0, maxGdpRows);
    const maxGdpVal = Math.max(0.01, Number(gdpRows[0]?.gdp?.[yIdx] || 1));
    const gStep = (gdpH - 48) / Math.max(1, gdpRows.length);
    const gNameW = Math.min(126, gdpW * 0.25);
    const gValW = Math.min(144, gdpW * 0.28);
    const gBarX = gdpX + 18 + gNameW + 8;
    const gBarW = Math.max(50, gdpW - 36 - gNameW - gValW - 16);

    gdpRows.forEach((c, idx) => {
      const ry0 = gdpY + 42 + idx * gStep;
      const midY = ry0 + gStep / 2;
      const isCn = c.iso3 === 'CHN';
      if (isCn) {
        ctx.fillStyle = pal.bmBg;
        roundRect(ctx, gdpX + 10, ry0 + 1, gdpW - 20, gStep - 2, 5);
        ctx.fill();
      }
      ctx.fillStyle = isCn ? pal.accent : pal.ink;
      ctx.font = `${isCn ? '800' : '600'} 13px "Segoe UI", "PingFang SC", sans-serif`;
      drawTextSafe(ctx, auditor, `${String(idx + 1).padStart(2, '0')} ${c.zh}`, gdpX + 18, midY + 4, gNameW - 4, { size: 13, group: 'rgn', label: `rgn_${idx}` });

      const v = Number(c.gdp?.[yIdx] || 0);
      const pct = totalGdp > 0 ? (v / totalGdp) * 100 : 0;
      ctx.fillStyle = pal.soft;
      roundRect(ctx, gBarX, midY - 6, gBarW, 12, 4); ctx.fill();
      ctx.fillStyle = isCn ? pal.coral : pal.blue;
      roundRect(ctx, gBarX, midY - 6, Math.max(6, (v / maxGdpVal) * gBarW), 12, 4); ctx.fill();

      ctx.fillStyle = isCn ? pal.accent : pal.sub;
      ctx.font = `${isCn ? '800' : '600'} 12px monospace`;
      drawTextSafe(ctx, auditor, `${fmtGdpT(v)} (${pct.toFixed(1)}%)`, gdpX + gdpW - 18, midY + 4, gValW, { align: 'right', size: 12, group: 'rgv', label: `rgv_${idx}` });
    });

    // Panel B: GDP Per Capita (Nominal + PPP) ranking
    ctx.fillStyle = pal.card;
    roundRect(ctx, pcX, pcY, pcW, pcH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '700 16px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, `② ${regMeta.zh} 人均 GDP 双轨 (${yLbl})`, pcX + 18, pcY + 30, pcW - 190, { size: 16, group: 'rpc', label: 'rpc_t' });

    const lgX = pcX + pcW - 166;
    ctx.fillStyle = pal.blue;
    ctx.beginPath(); ctx.arc(lgX, pcY + 24, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sub;
    ctx.font = '600 11.5px "Segoe UI", "PingFang SC", sans-serif';
    drawTextSafe(ctx, auditor, '名义', lgX + 8, pcY + 29, 36, { size: 11.5, group: 'rpc_lg', label: 'rlg_1' });
    ctx.fillStyle = pal.accent;
    ctx.beginPath(); ctx.arc(lgX + 54, pcY + 24, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = pal.sub;
    drawTextSafe(ctx, auditor, 'PPP购买力', lgX + 62, pcY + 29, 86, { size: 11.5, group: 'rpc_lg', label: 'rlg_2' });

    const maxPcRows = Math.max(5, Math.min(10, Math.floor((pcH - 46) / 34)));
    let pcPool = byPc.slice();
    if (mpState.scopeSortBy === 'pcPpp') {
      pcPool = list.slice().sort((a, b) => (b.pppPerCapita?.[yIdx] || 0) - (a.pppPerCapita?.[yIdx] || 0));
    }
    let pcRows = pcPool.slice(0, maxPcRows);
    const cnRow = pcPool.find((x) => x.iso3 === 'CHN');
    if (mpState.showChinaBenchmark && cnRow && !pcRows.some((x) => x.iso3 === 'CHN')) {
      pcRows = pcRows.slice(0, maxPcRows - 1).concat([cnRow]);
    }
    const maxPcVal = Math.max(1000, ...pcRows.map((c) => Math.max(c.gdpPerCapita?.[yIdx] || 0, c.pppPerCapita?.[yIdx] || 0)));
    const pStep = (pcH - 48) / Math.max(1, pcRows.length);
    const pNameW = Math.min(126, pcW * 0.25);
    const pValW = Math.min(176, pcW * 0.34);
    const pBarX = pcX + 18 + pNameW + 8;
    const pBarW = Math.max(50, pcW - 36 - pNameW - pValW - 16);

    pcRows.forEach((c, idx) => {
      const ry0 = pcY + 42 + idx * pStep;
      const midY = ry0 + pStep / 2;
      const isCn = c.iso3 === 'CHN';
      if (isCn) {
        ctx.fillStyle = pal.bmBg;
        roundRect(ctx, pcX + 10, ry0 + 1, pcW - 20, pStep - 2, 5);
        ctx.fill();
      }
      ctx.fillStyle = isCn ? pal.accent : pal.ink;
      ctx.font = `${isCn ? '800' : '600'} 13px "Segoe UI", "PingFang SC", sans-serif`;
      drawTextSafe(ctx, auditor, `${isCn ? '★ ' : ''}${c.zh}`, pcX + 18, midY + 4, pNameW - 4, { size: 13, group: 'rpn', label: `rpn_${idx}` });

      const vNom = Number(c.gdpPerCapita?.[yIdx] || 0);
      const vPpp = Number(c.pppPerCapita?.[yIdx] || 0);
      const ratio = vNom > 0 ? (vPpp / vNom).toFixed(1) : '1.0';

      ctx.fillStyle = pal.soft;
      roundRect(ctx, pBarX, midY - 8, pBarW, 6.5, 3); ctx.fill();
      roundRect(ctx, pBarX, midY + 1.5, pBarW, 6.5, 3); ctx.fill();
      ctx.fillStyle = pal.blue;
      roundRect(ctx, pBarX, midY - 8, Math.max(5, (vNom / maxPcVal) * pBarW), 6.5, 3); ctx.fill();
      ctx.fillStyle = pal.accent;
      roundRect(ctx, pBarX, midY + 1.5, Math.max(5, (vPpp / maxPcVal) * pBarW), 6.5, 3); ctx.fill();

      ctx.fillStyle = isCn ? pal.accent : pal.sub;
      ctx.font = `${isCn ? '800' : '600'} 11.5px monospace`;
      drawTextSafe(ctx, auditor, `${fmtPcK(vNom)} / ${fmtPcK(vPpp)} (${ratio}×)`, pcX + pcW - 18, midY + 4, pValW, { align: 'right', size: 11.5, group: 'rpv', label: `rpv_${idx}` });
    });
  }

  function drawRegionCountryGdp(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor) {
    const store = buildScopeDict(data);
    const yIdx = Math.max(0, Math.min(store.yearLabels.length - 1, mpState.scopeYearIdx | 0));
    if (mpState.scopeType === 'country') {
      drawCountryGdpCard(ctx, pal, W, bodyTop, bodyBottom, padX, store, yIdx, auditor);
    } else {
      drawRegionGdpPanel(ctx, pal, W, bodyTop, bodyBottom, padX, store, yIdx, auditor);
    }
  }

  function drawPosterCanvas(canvas, st, dataOverride) {
    if (!canvas) return null;
    ensureQrImage();
    const fmt = getFormatMeta(mpState.format);
    const W = fmt.w;
    const H = fmt.h;
    H_REF = H;
    const dpr = 2;

    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const pal = resolvePalette(st);
    const padX = W >= 1600 ? 64 : 46;
    const data = getDataSources(dataOverride);
    const { title, subtitle } = resolveDynamicTitleSub(data);

    const auditor = createAuditor(W, H, padX, H - (W > H ? 128 : (H <= 1120 ? 122 : 138)) - 28);
    const { bodyTop, bodyBottom } = drawHeaderAndFooter(ctx, pal, W, H, padX, title, subtitle, auditor);

    if (mpState.layout === 'region_country_gdp') {
      drawRegionCountryGdp(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor);
    } else if (mpState.layout === 'per_capita_ppp') {
      drawPerCapitaPpp(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor);
    } else if (mpState.layout === 'core_cities_top20') {
      drawCoreCities(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor);
    } else if (mpState.layout === 'developed_industry') {
      drawDevelopedIndustry(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor);
    } else if (mpState.layout === 'global_brands_matrix') {
      drawGlobalBrandsMatrix(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor);
    } else if (mpState.layout === 'xiaolvshu_cover') {
      drawXiaolvshuCover(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor);
    } else {
      drawMacroPanorama(ctx, pal, W, bodyTop, bodyBottom, padX, data, auditor);
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const report = auditor.summarize(title);
    mpState.lastAudit = report;
    if (typeof document !== 'undefined') {
      const badge = document.getElementById('fhmp-audit-badge');
      if (badge) {
        badge.innerHTML = report.ok
          ? `<span style="color:#2A7B76;font-weight:700;">✓ 通过</span>（${report.width}×${report.height} · ${report.boxCount} 元素 · 0 溢出 / 0 遮盖）`
          : `<span style="color:#C84B4B;font-weight:700;">⚠ 检测到异常</span>（越界:${report.hOverflows.length} 压脚:${report.footerOverlaps.length} 重叠:${report.textCollisions.length}）`;
      }
      const cntEl = document.getElementById('fhmp-title-count');
      if (cntEl) {
        const tl = unicodeLen(title);
        cntEl.textContent = `${tl}/20 字`;
        cntEl.style.color = tl <= 20 ? '#2A7B76' : '#C84B4B';
      }
    }
    return report;
  }

  function renderPosterControls() {
    const panel = typeof document !== 'undefined' ? document.getElementById('poster-custom-panel') : null;
    if (!panel) return;
    const data = getDataSources();
    const { title: effTitle, subtitle: effSub } = resolveDynamicTitleSub(data);
    const tLen = unicodeLen(effTitle);
    const lenOk = tLen <= 20;
    const audit = mpState.lastAudit;
    const store = buildScopeDict(data);
    const countryOpts = Object.values(store.countries)
      .slice()
      .sort((a, b) => (b.gdpPerCapita?.[mpState.scopeYearIdx] || 0) - (a.gdpPerCapita?.[mpState.scopeYearIdx] || 0));

    panel.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;margin-bottom:6px;">
            <span>计价货币 (汇率折算)</span>
            ${isCny() ? `<span class="mono" style="font-size:11px;color:var(--accent-gold);">1 USD ≈ ¥${getFxRate().toFixed(4)}</span>` : ''}
          </div>
          <div style="display:flex;gap:6px;align-items:center;">
            <button type="button" class="btn-mini" style="flex:1;${!isCny() ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}"
              onclick="FinHubMacroPoster.updateField('currency','USD')">$ 美元 (USD)</button>
            <button type="button" class="btn-mini" style="flex:1;${isCny() ? 'background:var(--accent-gold);color:#fff;border-color:var(--accent-gold);font-weight:700;' : ''}"
              onclick="FinHubMacroPoster.updateField('currency','CNY')">¥ 人民币 (RMB)</button>
            ${isCny() ? `<input type="number" step="0.01" min="1" max="20" class="inp mono" style="width:82px;padding:4px 6px;font-size:11.5px;" value="${esc(getFxRate().toFixed(4))}" title="USD/CNY 折算汇率" oninput="FinHubMacroPoster.setUsdCnyRate(this.value)" />` : ''}
          </div>
        </div>

        <div>
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;">1. 选择世界宏观子模块版式 (7 套)</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            ${LAYOUTS.map((l) => `
              <button type="button" class="btn-mini ${mpState.layout === l.id ? 'active' : ''}"
                style="text-align:left;padding:6px 8px;${mpState.layout === l.id ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}"
                onclick="FinHubMacroPoster.updateField('layout','${l.id}')">${esc(l.zh)}</button>
            `).join('')}
          </div>
        </div>

        ${mpState.layout === 'region_country_gdp' ? `
          <div style="display:flex;flex-direction:column;gap:8px;padding:9px;border:1px solid var(--border-hairline);border-radius:6px;background:var(--bg-soft,rgba(0,0,0,0.02));">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <span style="font-size:12px;font-weight:700;">范围：单国家专卡 / 大区 GDP+人均</span>
              <span class="mono" style="font-size:10.5px;color:var(--ink-muted);">${countryOpts.length} 国库</span>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn-mini" style="flex:1;${mpState.scopeType === 'region' ? 'background:#2B4C7E;color:#fff;border-color:#2B4C7E;font-weight:700;' : ''}"
                onclick="FinHubMacroPoster.updateField('scopeType','region')">按地区（GDP + 人均）</button>
              <button type="button" class="btn-mini" style="flex:1;${mpState.scopeType === 'country' ? 'background:#2B4C7E;color:#fff;border-color:#2B4C7E;font-weight:700;' : ''}"
                onclick="FinHubMacroPoster.updateField('scopeType','country')">按单国（如卢森堡）</button>
            </div>
            ${mpState.scopeType === 'region' ? `
              <select class="inp" style="width:100%;box-sizing:border-box;" onchange="FinHubMacroPoster.updateField('scopeRegion', this.value)">
                ${REGIONS.map((r) => `<option value="${r.id}" ${mpState.scopeRegion === r.id ? 'selected' : ''}>${esc(r.zh)} (${esc(r.en)})</option>`).join('')}
              </select>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button type="button" class="btn-mini" style="${mpState.scopeSortBy !== 'pcPpp' ? 'background:var(--border-strong);color:var(--bg-card);' : ''}" onclick="FinHubMacroPoster.updateField('scopeSortBy','pcNom')">人均按名义排</button>
                <button type="button" class="btn-mini" style="${mpState.scopeSortBy === 'pcPpp' ? 'background:var(--border-strong);color:var(--bg-card);' : ''}" onclick="FinHubMacroPoster.updateField('scopeSortBy','pcPpp')">人均按PPP排</button>
              </div>
            ` : `
              <select class="inp" style="width:100%;box-sizing:border-box;" onchange="FinHubMacroPoster.updateField('scopeIso3', this.value)">
                ${countryOpts.map((c) => `<option value="${c.iso3}" ${mpState.scopeIso3 === c.iso3 ? 'selected' : ''}>${esc(c.zh)} (${esc(c.iso3)} · ${fmtPcK(c.gdpPerCapita?.[mpState.scopeYearIdx])})</option>`).join('')}
              </select>
            `}
            <div style="display:flex;gap:8px;align-items:center;">
              <label style="font-size:11.5px;white-space:nowrap;">年份：</label>
              <select class="inp" style="flex:1;" onchange="FinHubMacroPoster.updateField('scopeYearIdx', Number(this.value))">
                ${store.yearLabels.map((yl, i) => `<option value="${i}" ${mpState.scopeYearIdx === i ? 'selected' : ''}>${esc(yl)}</option>`).join('')}
              </select>
            </div>
            <label style="font-size:11.5px;display:flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" ${mpState.showChinaBenchmark ? 'checked' : ''} onchange="FinHubMacroPoster.updateField('showChinaBenchmark', this.checked)" />
              保留「中国」坐标对照高亮
            </label>
          </div>
        ` : ''}

        <div>
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;">2. 画幅与平台尺寸（默认适配小绿书 / 小红书）</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${FORMATS.map((f) => `
              <button type="button" class="btn-mini ${mpState.format === f.id ? 'active' : ''}"
                style="${mpState.format === f.id ? 'background:var(--accent-gold);color:#fff;border-color:var(--accent-gold);font-weight:700;' : ''}"
                onclick="FinHubMacroPoster.updateField('format','${f.id}')">${esc(f.zh)}</button>
            `).join('')}
          </div>
        </div>

        ${mpState.layout === 'developed_industry' ? `
          <div style="display:flex;flex-direction:column;gap:6px;padding:8px;border:1px solid var(--border-hairline);border-radius:6px;">
            <div style="font-size:11.5px;font-weight:700;">产业结构排序与中国对照</div>
            <div style="display:flex;gap:5px;flex-wrap:wrap;">
              ${[['mfg_desc', '按制造业占比'], ['ind_desc', '按工业占比'], ['svc_desc', '按服务业占比'], ['gdp_desc', '按GDP总量']].map(([k, lb]) => `
                <button type="button" class="btn-mini" style="${mpState.industrySort === k ? 'background:#2B4C7E;color:#fff;border-color:#2B4C7E;' : ''}"
                  onclick="FinHubMacroPoster.updateField('industrySort','${k}')">${lb}</button>
              `).join('')}
            </div>
            <label style="font-size:11.5px;display:flex;align-items:center;gap:5px;cursor:pointer;">
              <input type="checkbox" ${mpState.showChinaBenchmark ? 'checked' : ''} onchange="FinHubMacroPoster.updateField('showChinaBenchmark', this.checked)" />
              叠加「中国内地（对照）」高亮行
            </label>
          </div>
        ` : ''}

        ${mpState.layout === 'per_capita_ppp' ? `
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn-mini" style="${mpState.pppMode === 'pc' ? 'background:#2B4C7E;color:#fff;' : ''}" onclick="FinHubMacroPoster.updateField('pppMode','pc')">人均口径 ($/人)</button>
            <button type="button" class="btn-mini" style="${mpState.pppMode === 'tot' ? 'background:#2B4C7E;color:#fff;' : ''}" onclick="FinHubMacroPoster.updateField('pppMode','tot')">国家总盘 ($T)</button>
          </div>
        ` : ''}

        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;font-size:12px;font-weight:700;margin-bottom:5px;">
            <span>3. 标题与副标题（小绿书建议 ≤20 字符）</span>
            <span id="fhmp-title-count" class="mono" style="font-size:11px;color:${lenOk ? '#2A7B76' : '#C84B4B'};">${tLen}/20 字</span>
          </div>
          <input class="inp" style="width:100%;box-sizing:border-box;margin-bottom:6px;" value="${esc(mpState.customTitle)}"
            placeholder="留空默认：${esc(effTitle)}"
            oninput="FinHubMacroPoster.updateField('customTitle', this.value, true)" />
          <input class="inp" style="width:100%;box-sizing:border-box;margin-bottom:6px;" value="${esc(mpState.customSubtitle)}"
            placeholder="留空默认：${esc(effSub)}"
            oninput="FinHubMacroPoster.updateField('customSubtitle', this.value, true)" />
          <input class="inp" style="width:100%;box-sizing:border-box;" value="${esc(mpState.footerNote)}"
            placeholder="底部风险提示与数据口径"
            oninput="FinHubMacroPoster.updateField('footerNote', this.value, true)" />
        </div>

        <div style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-hairline);font-size:11px;line-height:1.5;background:var(--bg-soft,rgba(0,0,0,0.02));">
          <strong>排版边界自检：</strong>
          <span id="fhmp-audit-badge">${audit ? (audit.ok
            ? `<span style="color:#2A7B76;font-weight:700;">✓ 通过</span>（${audit.width}×${audit.height} · ${audit.boxCount} 元素 · 0 溢出 / 0 遮盖）`
            : `<span style="color:#C84B4B;font-weight:700;">⚠ 检测到异常</span>（越界:${audit.hOverflows.length} 压脚:${audit.footerOverlaps.length} 重叠:${audit.textCollisions.length}）`)
            : '渲染后自动执行几何边界校验'}</span>
        </div>
      </div>
    `;
  }

  window.FinHubMacroPoster = {
    FORMATS,
    LAYOUTS,
    REGIONS,
    openPoster(layoutId, formatId) {
      if (layoutId && LAYOUTS.some((l) => l.id === layoutId)) mpState.layout = layoutId;
      if (formatId && FORMATS.some((f) => f.id === formatId)) mpState.format = formatId;
      if (mpState.layout === 'region_country_gdp') ensureMacroDashLoaded();
      if (typeof window.openPosterModal === 'function') window.openPosterModal('macro');
    },
    openScopePoster(opts) {
      const o = opts || {};
      mpState.layout = 'region_country_gdp';
      mpState.customTitle = '';
      mpState.customSubtitle = '';
      if (o.format && FORMATS.some((f) => f.id === o.format)) mpState.format = o.format;
      if (o.scopeType === 'country' || o.iso3) {
        mpState.scopeType = 'country';
        mpState.scopeIso3 = String(o.iso3 || o.scopeValue || 'LUX').toUpperCase();
      } else {
        mpState.scopeType = 'region';
        const reg = o.region || o.scopeValue || 'apac';
        mpState.scopeRegion = REGIONS.some((r) => r.id === reg) ? reg : 'apac';
      }
      if (Number.isFinite(o.yearIdx)) mpState.scopeYearIdx = Math.max(0, Math.min(10, o.yearIdx | 0));
      if (o.sortBy === 'pcPpp' || o.sortBy === 'pcNom') mpState.scopeSortBy = o.sortBy;
      ensureMacroDashLoaded();
      if (typeof window.openPosterModal === 'function') window.openPosterModal('macro');
    },
    updateField(key, val, quietPanel) {
      mpState[key] = val;
      if (key === 'scopeType' || key === 'scopeRegion' || key === 'scopeIso3') {
        mpState.customTitle = '';
        mpState.customSubtitle = '';
      }
      if (key === 'layout' && val === 'region_country_gdp') {
        ensureMacroDashLoaded();
      }
      if (quietPanel) {
        scheduleRedraw(120);
      } else {
        scheduleRedraw(0);
        renderPosterControls();
      }
    },
    setUsdCnyRate(val) {
      const r = Number(val);
      if (!Number.isFinite(r) || r <= 0) return;
      mpState.usdCnyRate = r;
      mpState.usdCnyManual = true;
      scheduleRedraw(120);
    },
    renderPosterControls,
    drawPosterCanvas,
    getPosterFilenameSlug() {
      const curTag = isCny() ? '-RMB' : '';
      if (mpState.layout === 'region_country_gdp') {
        const tag = mpState.scopeType === 'country' ? mpState.scopeIso3 : `REG-${mpState.scopeRegion.toUpperCase()}`;
        return `WORLD-MACRO-${tag}-${mpState.format.toUpperCase()}${curTag}`;
      }
      return `WORLD-MACRO-${mpState.layout.toUpperCase()}-${mpState.format.toUpperCase()}${curTag}`;
    },
    getState: () => mpState
  };
})();
