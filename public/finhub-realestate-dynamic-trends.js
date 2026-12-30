/**
 * FinHub Real Estate Unified 2016->Current 60fps Smooth Dynamic Trends & Auto-Rollover Engine
 * Exposes window.FinHubRealEstateTrends
 *
 * Architecture:
 *  - Fixed-2016 auto-rolling timeline engine (never shifts 2016 start, auto-extends to latest actuals).
 *  - Silky 60fps requestAnimationFrame 2x Retina Canvas rendering with continuous float interpolation,
 *    deterministic smooth rank-slot gliding for racing bars, progressive line growth & rising bars.
 *  - Zero DOM teardown during playback; 0..1000 stepless scrubber + direct button to open Video Poster Studio.
 */
(function (root) {
  'use strict';

  const BASELINE_START_YEAR = 2016;

  const SERIES_COLORS = [
    '#B42318', '#16355A', '#1D4ED8', '#059669', '#D97706', '#7C3AED',
    '#0891B2', '#DB2777', '#2563EB', '#4F46E5', '#0D9488', '#475569'
  ];

  // Runtime 60fps player state keyed by widgetId
  const players = new Map();

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(n, digits = 0) {
    const v = Number(n);
    if (!Number.isFinite(v)) return '—';
    return v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  function fmtSigned(n, digits = 1, suffix = '%') {
    const v = Number(n);
    if (!Number.isFinite(v)) return '—';
    return `${v >= 0 ? '+' : ''}${v.toFixed(digits)}${suffix}`;
  }

  function parseYearNum(label) {
    const m = String(label || '').match(/(\d{4})/);
    return m ? Number(m[1]) : null;
  }

  function clamp01(x) {
    return Math.max(0, Math.min(1, Number(x) || 0));
  }

  function easeInOutQuad(t) {
    const c = clamp01(t);
    return c < 0.5 ? 2 * c * c : 1 - Math.pow(-2 * c + 2, 2) / 2;
  }

  function cRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  // ==================== FIXED-2016 AUTO-ROLLING TIMELINE ENGINE ====================

  function resolveDynamicTimeline(baseYears, liveReportDate) {
    const rawYears = Array.isArray(baseYears) && baseYears.length
      ? baseYears.slice()
      : ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
    const baseLastYear = parseYearNum(rawYears[rawYears.length - 1]) || 2026;
    const baseLastIsYtd = /YTD/i.test(String(rawYears[rawYears.length - 1] || ''));

    let liveYear = null;
    let liveMonth = null;
    if (liveReportDate) {
      const m = String(liveReportDate).match(/^(\d{4})(?:[-./](\d{1,2}))?/);
      if (m) {
        liveYear = Number(m[1]);
        liveMonth = m[2] ? Number(m[2]) : null;
      }
    }

    const endYear = Math.max(baseLastYear, liveYear || baseLastYear);
    const out = [];
    for (let yr = BASELINE_START_YEAR; yr <= endYear; yr++) {
      if (yr < endYear) {
        out.push(String(yr));
      } else {
        const isFullYear = liveYear === endYear
          ? (liveMonth === 12)
          : (endYear === baseLastYear ? !baseLastIsYtd : false);
        out.push(isFullYear ? String(yr) : `${yr}YTD`);
      }
    }
    return {
      startYear: BASELINE_START_YEAR,
      endYear,
      latestLabel: out[out.length - 1],
      latestPeriodStr: liveReportDate ? String(liveReportDate).slice(0, 7) : `${endYear}`,
      years: out,
      isAutoExtended: endYear > baseLastYear
    };
  }

  function alignSeriesToTimeline(baseValues, targetYears, liveByYear = null) {
    const src = Array.isArray(baseValues) ? baseValues : [];
    const out = [];
    for (let i = 0; i < targetYears.length; i++) {
      const yr = parseYearNum(targetYears[i]);
      const liveVal = liveByYear && yr != null && Number.isFinite(Number(liveByYear[yr]))
        ? Number(liveByYear[yr])
        : null;
      if (liveVal != null) {
        out.push(liveVal);
      } else if (i < src.length && Number.isFinite(Number(src[i]))) {
        out.push(Number(src[i]));
      } else {
        out.push(out.length ? out[out.length - 1] : 0);
      }
    }
    return out;
  }

  // ==================== CONTINUOUS FLOAT INTERPOLATION HELPERS ====================

  /**
   * Maps video/playback progress [0, 1] -> continuous float index [0, count - 1],
   * reserving a short hold (~12%) at the end so viewers can absorb final numbers.
   */
  function progressToFloatIdx(progress, count, holdTailRatio = 0.12) {
    const maxIdx = Math.max(0, count - 1);
    const p = clamp01(progress);
    const activeSpan = Math.max(0.5, 1 - holdTailRatio);
    const norm = Math.min(1, p / activeSpan);
    return norm * maxIdx;
  }

  function sampleSeriesAtFloat(values, floatIdx) {
    if (!Array.isArray(values) || !values.length) return 0;
    const maxIdx = values.length - 1;
    const f = Math.max(0, Math.min(maxIdx, Number(floatIdx) || 0));
    const i0 = Math.floor(f);
    const i1 = Math.min(maxIdx, i0 + 1);
    const t = f - i0;
    const v0 = Number(values[i0]) || 0;
    const v1 = Number(values[i1]) || 0;
    return v0 + (v1 - v0) * t;
  }

  function formatFloatYearLabel(years, floatIdx) {
    if (!Array.isArray(years) || !years.length) return '2016';
    const maxIdx = years.length - 1;
    const f = Math.max(0, Math.min(maxIdx, Number(floatIdx) || 0));
    if (f >= maxIdx - 0.04) return String(years[maxIdx]);
    const i0 = Math.floor(f);
    const frac = f - i0;
    const yr = parseYearNum(years[i0]) || (BASELINE_START_YEAR + i0);
    if (frac < 0.08) return String(yr);
    const month = Math.min(12, Math.max(1, Math.round(frac * 12) + 1));
    return `${yr}.${String(month).padStart(2, '0')}`;
  }

  /**
   * Deterministic silky-smooth rank slot calculator:
   * blends rank indices between adjacent integer year snapshots (or short sliding window)
   * using easeInOutQuad so overtaking bars glide smoothly without jitter or stateful drift!
   */
  function computeSmoothRankEntries(seriesList, floatIdx) {
    const n = seriesList.length;
    if (!n) return [];
    const maxIdx = Math.max(0, (seriesList[0].values?.length || 1) - 1);
    const f = Math.max(0, Math.min(maxIdx, floatIdx));
    const i0 = Math.floor(f);
    const i1 = Math.min(maxIdx, i0 + 1);
    const frac = easeInOutQuad(f - i0);

    const rankMapAt = (idx) => {
      const sorted = seriesList
        .map((s, origIdx) => ({ id: s.id, v: Number(s.values[idx]) || 0, origIdx }))
        .sort((a, b) => (b.v - a.v) || (a.origIdx - b.origIdx));
      const map = new Map();
      sorted.forEach((item, r) => map.set(item.id, r));
      return map;
    };

    const r0 = rankMapAt(i0);
    const r1 = rankMapAt(i1);

    return seriesList.map((s) => {
      const cur = sampleSeriesAtFloat(s.values, f);
      const base = Math.max(1e-6, Number(s.values[0]) || 1);
      const vs2016 = ((cur / base) - 1) * 100;
      const rank0 = r0.get(s.id) ?? 0;
      const rank1 = r1.get(s.id) ?? rank0;
      const smoothRank = rank0 + (rank1 - rank0) * frac;
      return { ...s, cur, vs2016, smoothRank, targetRank: rank1 };
    });
  }

  // ==================== BUILD PRICE SERIES ====================

  function buildPriceSeriesList(payload, metric, group) {
    const { years, national, cities } = payload;
    const natHp = national?.housingPrice5y || {};
    const list = [];

    const natResale = alignSeriesToTimeline(natHp.resaleAvgYuanSqm || natHp.newAvgYuanSqm, years);
    const natNew = alignSeriesToTimeline(natHp.newAvgYuanSqm, years);
    const natIdx = alignSeriesToTimeline(natHp.resaleIndexBase2016, years);
    const natVals = metric === 'new' ? natNew : (metric === 'index2016' ? natIdx : natResale);
    list.push({
      id: 'national',
      name: '全国均值',
      en: 'China National',
      isNational: true,
      color: '#B42318',
      values: natVals
    });

    const filteredCities = (cities || []).filter((c) => {
      if (group === 'tier1') return c.tier === '一线';
      if (group === 'yrd') return Boolean(c.inYrd);
      return true;
    });

    filteredCities.forEach((c, idx) => {
      const rawResale = alignSeriesToTimeline(c.price5y?.resalePrice, years);
      const rawNew = alignSeriesToTimeline(c.price5y?.newPrice, years);
      let vals;
      if (metric === 'new') {
        vals = rawNew;
      } else if (metric === 'index2016') {
        const base = Math.max(1, rawResale[0] || 1);
        vals = rawResale.map((v) => Number(((v / base) * 100).toFixed(1)));
      } else {
        vals = rawResale;
      }
      list.push({
        id: c.id,
        name: c.zh,
        en: c.en,
        isNational: false,
        inYrd: Boolean(c.inYrd),
        tier: c.tier,
        color: SERIES_COLORS[(idx + 1) % SERIES_COLORS.length],
        values: vals
      });
    });

    return list;
  }

  // ==================== 60FPS CANVAS RENDERERS (SHARED BY WEB & VIDEO POSTER) ====================

  function drawPriceDynamicFrame(ctx, W, H, payload, opts = {}) {
    const years = payload.years || [];
    if (!years.length) return;
    const metric = opts.metric || 'resale';
    const group = opts.group || 'all';
    const isIndex = metric === 'index2016';
    const isDark = Boolean(opts.isDark);
    const holdTail = opts.holdTail != null ? opts.holdTail : 0.08;
    const floatIdx = opts.floatIdx != null
      ? Math.max(0, Math.min(years.length - 1, opts.floatIdx))
      : progressToFloatIdx(opts.progress != null ? opts.progress : 1, years.length, holdTail);

    const seriesList = buildPriceSeriesList(payload, metric, group);
    const entries = computeSmoothRankEntries(seriesList, floatIdx);
    const liveYearText = formatFloatYearLabel(years, floatIdx);

    const bg = opts.bg || (isDark ? '#141821' : '#FFFFFF');
    const panelBg = opts.panelBg || (isDark ? '#1B2130' : '#FAF8F4');
    const borderCol = isDark ? 'rgba(255,255,255,0.10)' : '#E7E1D5';
    const ink = isDark ? '#F3F4F6' : '#151E2B';
    const muted = isDark ? '#9CA3AF' : '#6B7280';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Top live KPI strip inside canvas (smoothly rolling numbers!)
    const padX = 16;
    const topBarH = 54;
    const sortedNow = [...entries].sort((a, b) => b.cur - a.cur);
    const natEntry = entries.find((e) => e.isNational) || sortedNow[0];
    const topCity = sortedNow.find((e) => !e.isNational) || sortedNow[0];
    const lowCity = [...sortedNow].reverse().find((e) => !e.isNational) || sortedNow[sortedNow.length - 1];

    cRoundRect(ctx, padX, 10, W - padX * 2, topBarH, 10);
    ctx.fillStyle = isDark ? '#162338' : '#142F52';
    ctx.fill();

    const kpis = [
      { l: '当前演进时刻', v: liveYearText, s: `起点 2016 → ${years[years.length - 1]}`, c: '#F8D488' },
      { l: isIndex ? '全国综合指数' : '全国参考均价', v: isIndex ? natEntry.cur.toFixed(1) : `¥${fmtNum(Math.round(natEntry.cur))}`, s: `较2016 ${fmtSigned(natEntry.vs2016, 1)}`, c: '#FFFFFF' },
      { l: '当前领跑城市', v: `${topCity.name} ${isIndex ? topCity.cur.toFixed(1) : `¥${fmtNum(Math.round(topCity.cur))}`}`, s: `较2016 ${fmtSigned(topCity.vs2016, 1)}`, c: '#FFA8A0' },
      { l: '当前低位城市', v: `${lowCity.name} ${isIndex ? lowCity.cur.toFixed(1) : `¥${fmtNum(Math.round(lowCity.cur))}`}`, s: `较2016 ${fmtSigned(lowCity.vs2016, 1)}`, c: '#86E6BE' }
    ];
    const kw = (W - padX * 2) / 4;
    kpis.forEach((k, i) => {
      const kx = padX + i * kw + 16;
      if (i > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.moveTo(padX + i * kw, 20);
        ctx.lineTo(padX + i * kw, 10 + topBarH - 10);
        ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(214,228,245,0.72)';
      ctx.font = '500 10.5px "PingFang SC", sans-serif';
      ctx.fillText(k.l, kx, 23);
      ctx.fillStyle = k.c;
      ctx.font = '800 15.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(k.v, kx, 42, kw - 26);
      ctx.fillStyle = 'rgba(214,228,245,0.72)';
      ctx.font = '500 10px ui-monospace, monospace';
      ctx.fillText(k.s, kx, 56, kw - 26);
    });

    // Split panes: Left = Progressive smooth curves, Right = Smooth gliding racing bars
    const bodyY = 10 + topBarH + 12;
    const bodyH = H - bodyY - 12;
    const gap = 14;
    const leftW = Math.round((W - padX * 2 - gap) * 0.54);
    const rightW = W - padX * 2 - gap - leftW;
    const leftX = padX;
    const rightX = leftX + leftW + gap;

    // Left pane card
    cRoundRect(ctx, leftX, bodyY, leftW, bodyH, 10);
    ctx.fillStyle = panelBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.font = '700 12.5px "PingFang SC", sans-serif';
    ctx.fillText(`丝滑轨迹演进（2016 → ${liveYearText}）`, leftX + 14, bodyY + 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = muted;
    ctx.font = '500 10.5px ui-monospace, monospace';
    ctx.fillText(isIndex ? '2016=100' : '元/㎡', leftX + leftW - 14, bodyY + 20);

    // Chart area inside left pane
    const cp = { left: leftX + 48, right: leftX + leftW - 76, top: bodyY + 38, bottom: bodyY + bodyH - 28 };
    const cw = cp.right - cp.left;
    const ch = cp.bottom - cp.top;
    const allVals = seriesList.flatMap((s) => s.values).filter(Number.isFinite);
    let minV = Math.min(...allVals);
    let maxV = Math.max(...allVals);
    if (isIndex) {
      minV = Math.min(minV, 95);
      maxV = Math.max(maxV, 110);
    }
    const vSpan = Math.max(1, maxV - minV);
    minV = Math.max(0, minV - vSpan * 0.06);
    maxV = maxV + vSpan * 0.08;

    const xOf = (idxFloat) => cp.left + (idxFloat / Math.max(1, years.length - 1)) * cw;
    const yOf = (val) => cp.bottom - ((val - minV) / Math.max(1e-6, maxV - minV)) * ch;

    // Big translucent year watermark inside chart
    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(22,53,90,0.055)';
    ctx.font = '900 54px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(liveYearText, cp.right - 8, cp.bottom - 10);
    ctx.restore();

    // Horizontal grid lines
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    for (let g = 0; g <= 4; g++) {
      const val = minV + ((maxV - minV) * g) / 4;
      const gy = yOf(val);
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cp.left, gy);
      ctx.lineTo(cp.right, gy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = muted;
      ctx.font = '500 9.5px ui-monospace, monospace';
      const lbl = isIndex ? val.toFixed(0) : (val >= 10000 ? `${(val / 10000).toFixed(1)}w` : fmtNum(Math.round(val)));
      ctx.fillText(lbl, cp.left - 6, gy);
    }

    if (isIndex) {
      const by = yOf(100);
      ctx.strokeStyle = '#B69560';
      ctx.lineWidth = 1.2;
      ctx.setLineDash([5, 3]);
      ctx.beginPath();
      ctx.moveTo(cp.left, by);
      ctx.lineTo(cp.right, by);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // X-axis year ticks
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    years.forEach((yr, i) => {
      if (years.length > 12 && i % 2 !== 0 && i !== years.length - 1) return;
      const tx = xOf(i);
      const near = Math.abs(i - floatIdx) < 0.5;
      ctx.fillStyle = near ? '#B42318' : muted;
      ctx.font = `${near ? '800' : '500'} 9.5px ui-monospace, monospace`;
      ctx.fillText(String(yr).replace('YTD', '*'), tx, cp.bottom + 7);
    });

    // Moving time cursor line
    const curX = xOf(floatIdx);
    ctx.strokeStyle = isDark ? 'rgba(248,212,136,0.45)' : 'rgba(22,53,90,0.34)';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(curX, cp.top);
    ctx.lineTo(curX, cp.bottom);
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw faint ghost curves + continuously extending active curves up to exact floatIdx
    const floorIdx = Math.floor(floatIdx);
    const tipLabels = [];
    for (const e of entries) {
      // Ghost full path
      ctx.save();
      ctx.strokeStyle = e.color;
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      e.values.forEach((v, i) => {
        const px = xOf(i), py = yOf(v);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();

      // Active continuously interpolated path
      ctx.save();
      ctx.strokeStyle = e.color;
      ctx.lineWidth = e.isNational ? 2.8 : 2.0;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (e.isNational) ctx.setLineDash([6, 3]);
      ctx.beginPath();
      for (let i = 0; i <= floorIdx; i++) {
        const px = xOf(i), py = yOf(e.values[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      const endY = yOf(e.cur);
      ctx.lineTo(curX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Glowing active head dot
      ctx.beginPath();
      ctx.arc(curX, endY, e.isNational ? 4.4 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = e.color;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.3;
      ctx.stroke();
      ctx.restore();

      tipLabels.push({ name: e.name, color: e.color, y: endY, val: e.cur, isNational: e.isNational });
    }

    // Spread right-edge labels cleanly
    tipLabels.sort((a, b) => a.y - b.y);
    const picked = tipLabels.length <= 7
      ? tipLabels
      : [
          tipLabels[0],
          tipLabels[1],
          ...tipLabels.filter((x) => x.isNational),
          tipLabels[Math.floor(tipLabels.length * 0.45)],
          tipLabels[Math.floor(tipLabels.length * 0.72)],
          tipLabels[tipLabels.length - 1]
        ].filter((v, idx, a) => a.indexOf(v) === idx).sort((a, b) => a.y - b.y);

    let lastLblY = cp.top - 4;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const lb of picked) {
      const ly = Math.max(lb.y, lastLblY + 14);
      lastLblY = ly;
      ctx.fillStyle = lb.color;
      ctx.font = `${lb.isNational ? '800' : '600'} 9.8px "PingFang SC", sans-serif`;
      const vTxt = isIndex ? lb.val.toFixed(0) : (lb.val >= 10000 ? `${(lb.val / 10000).toFixed(1)}w` : fmtNum(Math.round(lb.val)));
      ctx.fillText(`${lb.name} ${vTxt}`, cp.right + 6, Math.min(cp.bottom, ly));
    }

    // Right pane card: Smooth-gliding Racing Bars!
    cRoundRect(ctx, rightX, bodyY, rightW, bodyH, 10);
    ctx.fillStyle = panelBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.font = '700 12.5px "PingFang SC", sans-serif';
    ctx.fillText(`${liveYearText} 竞速排位`, rightX + 14, bodyY + 20);
    ctx.textAlign = 'right';
    ctx.fillStyle = muted;
    ctx.font = '500 10.5px "PingFang SC", sans-serif';
    ctx.fillText('实时值 · 较2016', rightX + rightW - 14, bodyY + 20);

    const listTop = bodyY + 36;
    const listH = bodyH - 46;
    const maxSlots = Math.min(12, entries.length);
    const slotH = listH / Math.max(1, maxSlots);
    const maxCurVal = Math.max(...entries.map((e) => e.cur), 1) * 1.04;

    const nameW = 62;
    const diffW = 48;
    const valW = 58;
    const barStartX = rightX + 12 + 22 + nameW;
    const barMaxW = Math.max(48, rightW - 24 - 22 - nameW - valW - diffW - 14);

    // Draw each bar at its smoothly interpolated vertical slot!
    const orderedDraw = [...entries].sort((a, b) => a.smoothRank - b.smoothRank);
    for (const e of orderedDraw) {
      if (e.smoothRank > maxSlots - 0.5) continue;
      const ry = listTop + e.smoothRank * slotH;
      const midY = ry + slotH / 2;
      const barH = Math.min(14, Math.max(8, slotH * 0.48));

      if (e.isNational) {
        cRoundRect(ctx, rightX + 6, ry + 1, rightW - 12, slotH - 2, 5);
        ctx.fillStyle = isDark ? 'rgba(180,35,24,0.18)' : 'rgba(180,35,24,0.08)';
        ctx.fill();
      }

      // Rank badge
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = e.isNational ? '#B42318' : '#9A7B45';
      ctx.font = '800 10px ui-monospace, monospace';
      ctx.fillText(e.isNational ? '国' : String(Math.round(e.smoothRank) + 1).padStart(2, '0'), rightX + 12, midY);

      // Name
      ctx.fillStyle = ink;
      ctx.font = `${e.isNational ? '800' : '600'} 11px "PingFang SC", sans-serif`;
      ctx.fillText(e.name, rightX + 34, midY, nameW - 4);

      // Bar track + smooth bar fill
      cRoundRect(ctx, barStartX, midY - barH / 2, barMaxW, barH, barH / 2);
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.07)' : 'rgba(22,53,90,0.08)';
      ctx.fill();

      const fillW = Math.max(6, (e.cur / maxCurVal) * barMaxW);
      cRoundRect(ctx, barStartX, midY - barH / 2, fillW, barH, barH / 2);
      ctx.fillStyle = e.color;
      ctx.fill();

      // Smoothly rolling numeric value
      ctx.textAlign = 'right';
      ctx.fillStyle = ink;
      ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      const valStr = isIndex ? e.cur.toFixed(1) : `¥${fmtNum(Math.round(e.cur))}`;
      ctx.fillText(valStr, rightX + rightW - diffW - 14, midY);

      // vs 2016 pill badge
      const px = rightX + rightW - diffW - 10;
      const py = midY - 8.5;
      const isUp = e.vs2016 > 0.05;
      const isDown = e.vs2016 < -0.05;
      cRoundRect(ctx, px, py, diffW, 17, 4);
      ctx.fillStyle = isUp ? '#FBEAE8' : (isDown ? '#E6F4EC' : '#EEF1F4');
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = isUp ? '#C43A2F' : (isDown ? '#1F7A54' : '#5B6472');
      ctx.font = '700 9.5px ui-monospace, monospace';
      ctx.fillText(fmtSigned(e.vs2016, 1), px + diffW / 2, midY + 0.5);
    }
  }

  function drawIndicatorDynamicFrame(ctx, W, H, payload, opts = {}) {
    const years = payload.years || [];
    const series = payload.series || [];
    if (!years.length || !series.length) return;
    const isDark = Boolean(opts.isDark);
    const holdTail = opts.holdTail != null ? opts.holdTail : 0.08;
    const floatIdx = opts.floatIdx != null
      ? Math.max(0, Math.min(years.length - 1, opts.floatIdx))
      : progressToFloatIdx(opts.progress != null ? opts.progress : 1, years.length, holdTail);

    const liveYearText = formatFloatYearLabel(years, floatIdx);
    const bg = opts.bg || (isDark ? '#141821' : '#FFFFFF');
    const cardBg = isDark ? '#1B2130' : '#FAF8F4';
    const borderCol = isDark ? 'rgba(255,255,255,0.10)' : '#E7E1D5';
    const ink = isDark ? '#F3F4F6' : '#151E2B';
    const muted = isDark ? '#9CA3AF' : '#6B7280';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Top live rolling KPI cards
    const padX = 16;
    const kpiY = 10;
    const kpiH = 62;
    const kGap = 10;
    const kW = (W - padX * 2 - kGap * (series.length - 1)) / series.length;

    series.forEach((s, idx) => {
      const kx = padX + idx * (kW + kGap);
      const cur = sampleSeriesAtFloat(s.values, floatIdx);
      const base = Number(s.values[0]) || 1;
      const peak = Math.max(...s.values.map(Number));
      const vs2016 = base > 0 ? ((cur / base - 1) * 100) : 0;
      const vsPeak = peak > 0 ? ((cur / peak - 1) * 100) : 0;
      const digits = s.digits != null ? s.digits : (cur < 100 ? 1 : 0);

      cRoundRect(ctx, kx, kpiY, kW, kpiH, 8);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.stroke();

      cRoundRect(ctx, kx, kpiY + 8, 3.5, kpiH - 16, 2);
      ctx.fillStyle = s.color;
      ctx.fill();

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = muted;
      ctx.font = '600 10.5px "PingFang SC", sans-serif';
      ctx.fillText(`${s.label} (${liveYearText})`, kx + 11, kpiY + 16, kW - 18);

      ctx.fillStyle = ink;
      ctx.font = '800 17px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(`${fmtNum(cur, digits)} ${s.unit || ''}`, kx + 11, kpiY + 37, kW - 18);

      ctx.fillStyle = muted;
      ctx.font = '500 9.8px ui-monospace, monospace';
      ctx.fillText(`较2016 ${fmtSigned(vs2016, 1)} · 距峰 ${fmtSigned(vsPeak, 1)}`, kx + 11, kpiY + 53, kW - 18);
    });

    // Main smooth combo chart
    const chartBoxY = kpiY + kpiH + 12;
    const chartBoxH = H - chartBoxY - 10;
    cRoundRect(ctx, padX, chartBoxY, W - padX * 2, chartBoxH, 10);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    const cp = { left: padX + 56, right: W - padX - 54, top: chartBoxY + 26, bottom: chartBoxY + chartBoxH - 32 };
    const cw = cp.right - cp.left;
    const ch = cp.bottom - cp.top;

    const barSeries = series.filter((s) => s.type === 'bar');
    const lineSeries = series.filter((s) => s.type !== 'bar');
    const primaryVals = (barSeries.length ? barSeries : series).flatMap((s) => s.values).filter(Number.isFinite);
    const maxPrimary = Math.max(...primaryVals, 1) * 1.15;

    const rightSeries = lineSeries.filter((s) => s.axis === 'right');
    const rightVals = rightSeries.flatMap((s) => s.values).filter(Number.isFinite);
    const minRight = rightVals.length ? Math.min(0, ...rightVals) : 0;
    const maxRight = rightVals.length ? Math.max(...rightVals, 10) * 1.15 : 100;

    const step = cw / Math.max(1, years.length);
    const xCenter = (fIdx) => cp.left + step * (fIdx + 0.5);
    const yLeft = (v) => cp.bottom - (Math.max(0, v) / Math.max(1e-6, maxPrimary)) * ch;
    const yRight = (v) => cp.bottom - ((v - minRight) / Math.max(1e-6, maxRight - minRight)) * ch;

    // Year watermark
    ctx.save();
    ctx.fillStyle = isDark ? 'rgba(255,255,255,0.05)' : 'rgba(22,53,90,0.05)';
    ctx.font = '900 48px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(liveYearText, cp.right - 10, cp.top + 4);
    ctx.restore();

    // Grid lines
    ctx.textBaseline = 'middle';
    for (let g = 0; g <= 4; g++) {
      const val = (maxPrimary * g) / 4;
      const gy = yLeft(val);
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(cp.left, gy);
      ctx.lineTo(cp.right, gy);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = 'right';
      ctx.fillStyle = muted;
      ctx.font = '500 9.5px ui-monospace, monospace';
      ctx.fillText(val >= 100 ? String(Math.round(val)) : val.toFixed(1), cp.left - 7, gy);
    }

    if (rightSeries.length) {
      for (let g = 0; g <= 4; g++) {
        const val = minRight + ((maxRight - minRight) * g) / 4;
        const gy = yRight(val);
        ctx.textAlign = 'left';
        ctx.fillStyle = rightSeries[0].color;
        ctx.font = '600 9.5px ui-monospace, monospace';
        ctx.fillText(`${val.toFixed(0)}%`, cp.right + 7, gy);
      }
    }

    // Active floating highlight column
    const curX = xCenter(floatIdx);
    ctx.fillStyle = isDark ? 'rgba(248,212,136,0.08)' : 'rgba(22,53,90,0.06)';
    cRoundRect(ctx, curX - step * 0.42, cp.top, step * 0.84, ch, 4);
    ctx.fill();

    // Smoothly rising bars (bars behind floatIdx at full height; active bar rises smoothly by fraction!)
    if (barSeries.length) {
      const bCount = barSeries.length;
      const totalBarW = Math.min(36, step * 0.62);
      const eachW = totalBarW / bCount;
      years.forEach((_, i) => {
        const cx = xCenter(i);
        const reveal = Math.max(0, Math.min(1, floatIdx - i + 1));
        const smoothReveal = easeInOutQuad(reveal);
        barSeries.forEach((s, bi) => {
          const val = Number(s.values[i]) || 0;
          const bx = cx - totalBarW / 2 + bi * eachW;
          const bw = Math.max(4, eachW - 2);
          // Faint ghost full bar
          const ghostY = yLeft(val);
          ctx.fillStyle = s.color;
          ctx.globalAlpha = 0.12;
          cRoundRect(ctx, bx, ghostY, bw, Math.max(1, cp.bottom - ghostY), 2.5);
          ctx.fill();
          // Smooth rising actual bar
          if (smoothReveal > 0.005) {
            const curH = Math.max(1, (cp.bottom - ghostY) * smoothReveal);
            const curY = cp.bottom - curH;
            ctx.globalAlpha = Math.abs(i - floatIdx) < 0.7 ? 0.96 : 0.76;
            cRoundRect(ctx, bx, curY, bw, curH, 2.5);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        });
      });
    }

    // Smoothly extending lines
    const floorIdx = Math.floor(floatIdx);
    for (const s of lineSeries) {
      const yFn = s.axis === 'right' ? yRight : yLeft;
      // Ghost full line
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.globalAlpha = 0.16;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      s.values.forEach((v, i) => {
        const px = xCenter(i), py = yFn(v);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
      ctx.restore();

      // Continuously growing active line
      const curVal = sampleSeriesAtFloat(s.values, floatIdx);
      const curY = yFn(curVal);
      ctx.save();
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 2.6;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let i = 0; i <= floorIdx; i++) {
        const px = xCenter(i), py = yFn(s.values[i]);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.lineTo(curX, curY);
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(curX, curY, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = s.color;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // X-axis ticks
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    years.forEach((yr, i) => {
      const tx = xCenter(i);
      const near = Math.abs(i - floatIdx) < 0.5;
      ctx.fillStyle = near ? '#B42318' : muted;
      ctx.font = `${near ? '800' : '500'} 10px ui-monospace, monospace`;
      ctx.fillText(String(yr).replace('YTD', '*'), tx, cp.bottom + 8);
    });
  }

  // ==================== 60FPS WEB PLAYBACK CONTROLLER ====================

  function stopTimer(widgetId) {
    const st = players.get(widgetId);
    if (!st) return;
    st.playing = false;
    if (st.rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(st.rafId);
      st.rafId = null;
    }
    if (st.timer) {
      clearInterval(st.timer);
      st.timer = null;
    }
  }

  function ensurePlayerState(widgetId, defaults) {
    let st = players.get(widgetId);
    if (!st) {
      st = {
        progress: 1,
        playing: false,
        speed: 1,
        metric: defaults.metric || 'resale',
        group: defaults.group || 'all',
        rafId: null,
        lastTs: 0,
        payload: null,
        kind: defaults.kind || 'price',
        animTopic: defaults.animTopic || 'price_race'
      };
      players.set(widgetId, st);
    }
    st.maxIdx = defaults.maxIdx;
    st.animTopic = defaults.animTopic || st.animTopic;
    return st;
  }

  function paintWidgetCanvas(widgetId) {
    if (typeof document === 'undefined') return false;
    const cv = document.getElementById(`${widgetId}-cv`);
    const st = players.get(widgetId);
    if (!cv || !st || !st.payload) {
      stopTimer(widgetId);
      return false;
    }
    const logicalW = st.kind === 'price' ? 920 : 880;
    const logicalH = st.kind === 'price' ? 405 : 330;
    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 2);
    if (cv.width !== logicalW * dpr || cv.height !== logicalH * dpr) {
      cv.width = logicalW * dpr;
      cv.height = logicalH * dpr;
    }
    const ctx = cv.getContext('2d');
    if (!ctx) return false;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const isDark = typeof document !== 'undefined' && document.documentElement?.getAttribute('data-theme') === 'dark';
    const floatIdx = progressToFloatIdx(st.progress, st.payload.years.length, 0.08);
    if (st.kind === 'price') {
      drawPriceDynamicFrame(ctx, logicalW, logicalH, st.payload, {
        metric: st.metric,
        group: st.group,
        floatIdx,
        isDark
      });
    } else {
      drawIndicatorDynamicFrame(ctx, logicalW, logicalH, st.payload, {
        floatIdx,
        isDark
      });
    }

    // Lightweight UI indicator sync (zero DOM rebuild!)
    const yrEl = document.getElementById(`${widgetId}-yr`);
    if (yrEl) yrEl.textContent = formatFloatYearLabel(st.payload.years, floatIdx);
    const rngEl = document.getElementById(`${widgetId}-rng`);
    if (rngEl) rngEl.value = String(Math.round(st.progress * 1000));
    const btnEl = document.getElementById(`${widgetId}-play`);
    if (btnEl) {
      btnEl.textContent = st.playing ? '⏸ 暂停' : '▶ 丝滑播放';
      btnEl.classList.toggle('is-playing', st.playing);
    }
    return true;
  }

  function startRafLoop(widgetId) {
    const st = players.get(widgetId);
    if (!st) return;
    if (st.visObs) { st.visObs.disconnect(); st.visObs = null; }
    st.lastTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
    const baseDurMs = 10500; // 10.5s at 1x -> silky smooth continuous progression

    const tick = (now) => {
      const cur = players.get(widgetId);
      if (!cur || !cur.playing) return;
      if (cur.visObs && !cur.visObs.isVisible()) {
        cur.rafId = null;
        return;
      }
      if (typeof window !== 'undefined' && window.FinHubPerf && window.FinHubPerf.isScrolling()) {
        cur.lastTs = now;
        cur.rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(80, Math.max(0, now - (cur.lastTs || now)));
      cur.lastTs = now;
      cur.progress = Math.min(1, cur.progress + (dt * (cur.speed || 1)) / baseDurMs);
      const alive = paintWidgetCanvas(widgetId);
      if (!alive) return;
      if (cur.progress >= 1) {
        stopTimer(widgetId);
        paintWidgetCanvas(widgetId);
        return;
      }
      if (typeof requestAnimationFrame === 'function') {
        cur.rafId = requestAnimationFrame(tick);
      }
    };

    const canvasEl = typeof document !== 'undefined' ? document.getElementById(`${widgetId}-canvas`) : null;
    if (canvasEl && typeof window !== 'undefined' && window.FinHubPerf && typeof window.FinHubPerf.observeVisibility === 'function') {
      st.visObs = window.FinHubPerf.observeVisibility(canvasEl, (vis) => {
        const cur = players.get(widgetId);
        if (!cur || !cur.playing) return;
        if (vis && !cur.rafId && typeof requestAnimationFrame === 'function') {
          cur.lastTs = typeof performance !== 'undefined' ? performance.now() : Date.now();
          cur.rafId = requestAnimationFrame(tick);
        } else if (!vis && cur.rafId && typeof cancelAnimationFrame === 'function') {
          cancelAnimationFrame(cur.rafId);
          cur.rafId = null;
        }
      });
    }

    if (typeof requestAnimationFrame === 'function' && (!st.visObs || st.visObs.isVisible())) {
      st.rafId = requestAnimationFrame(tick);
    }
  }

  function mountAllCanvases() {
    for (const widgetId of players.keys()) {
      paintWidgetCanvas(widgetId);
    }
  }

  function schedulePaint(widgetId) {
    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(() => paintWidgetCanvas(widgetId));
    } else if (typeof setTimeout === 'function') {
      setTimeout(() => paintWidgetCanvas(widgetId), 0);
    }
  }

  function togglePlay(widgetId) {
    const st = players.get(widgetId);
    if (!st) return;
    if (st.playing) {
      stopTimer(widgetId);
      paintWidgetCanvas(widgetId);
      return;
    }
    if (st.progress >= 0.995) st.progress = 0;
    st.playing = true;
    paintWidgetCanvas(widgetId);
    startRafLoop(widgetId);
  }

  function replay(widgetId) {
    const st = players.get(widgetId);
    if (!st) return;
    stopTimer(widgetId);
    st.progress = 0;
    st.playing = true;
    paintWidgetCanvas(widgetId);
    startRafLoop(widgetId);
  }

  function setProgress(widgetId, p) {
    const st = players.get(widgetId);
    if (!st) return;
    stopTimer(widgetId);
    st.progress = clamp01(p);
    paintWidgetCanvas(widgetId);
  }

  function setFrame(widgetId, idx) {
    const st = players.get(widgetId);
    if (!st || !st.payload) return;
    stopTimer(widgetId);
    const maxIdx = Math.max(1, st.payload.years.length - 1);
    const norm = Math.max(0, Math.min(1, Number(idx) / maxIdx));
    st.progress = norm * 0.92;
    paintWidgetCanvas(widgetId);
  }

  function setSpeed(widgetId, speed) {
    const st = players.get(widgetId);
    if (!st) return;
    st.speed = Number(speed) || 1;
    if (typeof document !== 'undefined') {
      const wrap = document.getElementById(`${widgetId}-speeds`);
      if (wrap) {
        wrap.querySelectorAll('button').forEach((b) => {
          b.classList.toggle('active', Number(b.getAttribute('data-sp')) === st.speed);
        });
      }
    }
  }

  function setMetric(widgetId, metric) {
    const st = players.get(widgetId);
    if (!st) return;
    st.metric = String(metric || 'resale');
    if (typeof document !== 'undefined') {
      const wrap = document.getElementById(`${widgetId}-metrics`);
      if (wrap) {
        wrap.querySelectorAll('button').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-m') === st.metric);
        });
      }
    }
    paintWidgetCanvas(widgetId);
  }

  function setGroup(widgetId, group) {
    const st = players.get(widgetId);
    if (!st) return;
    st.group = String(group || 'all');
    if (typeof document !== 'undefined') {
      const wrap = document.getElementById(`${widgetId}-groups`);
      if (wrap) {
        wrap.querySelectorAll('button').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-g') === st.group);
        });
      }
    }
    paintWidgetCanvas(widgetId);
  }

  // ==================== HTML SHELL RENDERERS ====================

  function renderPriceDynamicSection(opts) {
    const widgetId = opts.id || 'fhdt-cn-price-player';
    const years = opts.years || ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
    const zh = opts.zh !== false;
    const st = ensurePlayerState(widgetId, { maxIdx: years.length - 1, metric: 'resale', group: 'all', kind: 'price', animTopic: 'price_race' });
    st.payload = {
      years,
      national: opts.national,
      cities: opts.cities || [],
      zh,
      timelineMeta: opts.timelineMeta
    };
    const floatIdx = progressToFloatIdx(st.progress, years.length, 0.08);
    const yrLbl = formatFloatYearLabel(years, floatIdx);
    schedulePaint(widgetId);

    return `
      <div id="${esc(widgetId)}" class="fhdt-card">
        <div class="fhdt-head">
          <div>
            <div class="fhdt-title">
              <span class="fhdt-live-dot"></span>
              <strong>${zh ? `全国及 11 城房价动态演进（${years[0]}–${years[years.length - 1]}）` : `National & 11-City Housing Price Evolution (${years[0]}–${years[years.length - 1]})`}</strong>
              <span id="${esc(widgetId)}-yr" class="fhdt-year-badge">${esc(yrLbl)}</span>
            </div>
            <div class="fhdt-sub">
              ${zh
                ? `60fps 丝滑浮点插值 · 起点固定 2016 年并随官方实采自动更新（${esc(opts.timelineMeta?.latestPeriodStr || years[years.length - 1])}）`
                : `60fps smooth interpolation · Fixed 2016 start, auto-rolling (${esc(opts.timelineMeta?.latestPeriodStr || years[years.length - 1])})`}
            </div>
          </div>
          <div class="fhdt-controls">
            <button id="${esc(widgetId)}-play" class="fhdt-play-btn ${st.playing ? 'is-playing' : ''}" onclick="FinHubRealEstateTrends.togglePlay('${esc(widgetId)}')">
              ${st.playing ? '⏸ 暂停' : '▶ 丝滑播放'}
            </button>
            <button class="fhdt-btn" onclick="FinHubRealEstateTrends.replay('${esc(widgetId)}')">↺ 重播</button>
            <div id="${esc(widgetId)}-speeds" class="fhdt-seg">
              ${[0.5, 1, 2].map((sp) => `<button data-sp="${sp}" class="${st.speed === sp ? 'active' : ''}" onclick="FinHubRealEstateTrends.setSpeed('${esc(widgetId)}',${sp})">${sp}×</button>`).join('')}
            </div>
            <button class="fhdt-video-btn" onclick="FinHubRealEstate.openAnimPoster('price_race')">🎬 ${zh ? '导出动态视频海报' : 'Export Video Poster'}</button>
          </div>
        </div>

        <div class="fhdt-filter-bar">
          <div id="${esc(widgetId)}-metrics" class="fhdt-seg">
            <button data-m="resale" class="${st.metric === 'resale' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setMetric('${esc(widgetId)}','resale')">${zh ? '二手均价' : 'Resale'}</button>
            <button data-m="new" class="${st.metric === 'new' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setMetric('${esc(widgetId)}','new')">${zh ? '新房均价' : 'New Home'}</button>
            <button data-m="index2016" class="${st.metric === 'index2016' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setMetric('${esc(widgetId)}','index2016')">${zh ? '相对2016指数' : '2016=100'}</button>
          </div>
          <div id="${esc(widgetId)}-groups" class="fhdt-seg">
            <button data-g="all" class="${st.group === 'all' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setGroup('${esc(widgetId)}','all')">${zh ? '全国 + 11城' : 'All (12)'}</button>
            <button data-g="tier1" class="${st.group === 'tier1' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setGroup('${esc(widgetId)}','tier1')">${zh ? '一线 4城' : 'Tier-1'}</button>
            <button data-g="yrd" class="${st.group === 'yrd' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setGroup('${esc(widgetId)}','yrd')">${zh ? '江浙沪 5城' : 'YRD 5'}</button>
          </div>
        </div>

        <div class="fhdt-scrubber">
          <span class="fhdt-scrub-end">2016</span>
          <input id="${esc(widgetId)}-rng" type="range" min="0" max="1000" step="2" value="${Math.round(st.progress * 1000)}" oninput="FinHubRealEstateTrends.setProgress('${esc(widgetId)}',this.value/1000)" />
          <span class="fhdt-scrub-end">${esc(years[years.length - 1])}</span>
          <div class="fhdt-year-pills">
            ${years.map((yr, i) => `<button onclick="FinHubRealEstateTrends.setFrame('${esc(widgetId)}',${i})">${esc(String(yr).replace('YTD', '*'))}</button>`).join('')}
          </div>
        </div>

        <div class="fhdt-canvas-wrap">
          <canvas id="${esc(widgetId)}-cv" class="fhdt-canvas"></canvas>
        </div>
      </div>
    `;
  }

  function renderIndicatorDynamicPlayer(opts) {
    const widgetId = opts.id || 'fhdt-indicator-player';
    const years = opts.years || ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
    const zh = opts.zh !== false;
    const animTopic = opts.animTopic || (widgetId.includes('land') ? 'land_cycle' : (widgetId.includes('foreclosure') ? 'foreclosure_cycle' : 'fundamentals_4d'));
    const st = ensurePlayerState(widgetId, { maxIdx: years.length - 1, kind: 'indicator', animTopic });
    st.payload = {
      years,
      title: opts.title || '',
      subtitle: opts.subtitle || '',
      series: opts.series || [],
      zh,
      timelineMeta: opts.timelineMeta
    };
    const floatIdx = progressToFloatIdx(st.progress, years.length, 0.08);
    const yrLbl = formatFloatYearLabel(years, floatIdx);
    schedulePaint(widgetId);

    return `
      <div id="${esc(widgetId)}" class="fhdt-card">
        <div class="fhdt-head">
          <div>
            <div class="fhdt-title">
              <span class="fhdt-live-dot"></span>
              <strong>${esc(opts.title || '')}</strong>
              <span id="${esc(widgetId)}-yr" class="fhdt-year-badge">${esc(yrLbl)}</span>
            </div>
            <div class="fhdt-sub">${esc(opts.subtitle || `${years[0]}固定起点 → ${years[years.length - 1]}（60fps 丝滑演进 · 随实采自动滚动）`)}</div>
          </div>
          <div class="fhdt-controls">
            <button id="${esc(widgetId)}-play" class="fhdt-play-btn ${st.playing ? 'is-playing' : ''}" onclick="FinHubRealEstateTrends.togglePlay('${esc(widgetId)}')">
              ${st.playing ? '⏸ 暂停' : '▶ 丝滑播放'}
            </button>
            <button class="fhdt-btn" onclick="FinHubRealEstateTrends.replay('${esc(widgetId)}')">↺ 重播</button>
            <div id="${esc(widgetId)}-speeds" class="fhdt-seg">
              ${[0.5, 1, 2].map((sp) => `<button data-sp="${sp}" class="${st.speed === sp ? 'active' : ''}" onclick="FinHubRealEstateTrends.setSpeed('${esc(widgetId)}',${sp})">${sp}×</button>`).join('')}
            </div>
            <button class="fhdt-video-btn" onclick="FinHubRealEstate.openAnimPoster('${esc(animTopic)}')">🎬 ${zh ? '导出动态视频' : 'Export Video'}</button>
          </div>
        </div>

        <div class="fhdt-scrubber">
          <span class="fhdt-scrub-end">${esc(years[0])}</span>
          <input id="${esc(widgetId)}-rng" type="range" min="0" max="1000" step="2" value="${Math.round(st.progress * 1000)}" oninput="FinHubRealEstateTrends.setProgress('${esc(widgetId)}',this.value/1000)" />
          <span class="fhdt-scrub-end">${esc(years[years.length - 1])}</span>
          <div class="fhdt-year-pills">
            ${years.map((yr, i) => `<button onclick="FinHubRealEstateTrends.setFrame('${esc(widgetId)}',${i})">${esc(String(yr).replace('YTD', '*'))}</button>`).join('')}
          </div>
        </div>

        <div class="fhdt-canvas-wrap">
          <canvas id="${esc(widgetId)}-cv" class="fhdt-canvas"></canvas>
        </div>

        <div class="fhdt-legend-row">
          ${(opts.series || []).map((s) => `<span><i style="background:${s.color};"></i>${esc(s.label)}${s.unit ? ` (${esc(s.unit)})` : ''}</span>`).join('')}
          <span class="fhdt-legend-note">${zh ? '时间口径：2016起点不变，随实际最新数据自动更新' : 'Timeline: Fixed 2016 base, auto-updates with latest actuals'}</span>
        </div>
      </div>
    `;
  }

  root.FinHubRealEstateTrends = {
    BASELINE_START_YEAR,
    resolveDynamicTimeline,
    alignSeriesToTimeline,
    progressToFloatIdx,
    sampleSeriesAtFloat,
    formatFloatYearLabel,
    computeSmoothRankEntries,
    buildPriceSeriesList,
    drawPriceDynamicFrame,
    drawIndicatorDynamicFrame,
    renderPriceDynamicSection,
    renderIndicatorDynamicPlayer,
    mountAllCanvases,
    togglePlay,
    replay,
    setProgress,
    setFrame,
    setSpeed,
    setMetric,
    setGroup,
    stopTimer
  };
})(typeof window !== 'undefined' ? window : globalThis);
