/**
 * FinHub Real Estate Unified 2016->Current Dynamic Trends & Timeline Auto-Rollover Engine
 * Exposes window.FinHubRealEstateTrends
 *
 * Capabilities:
 *  1. Fixed-2016 auto-rolling timeline engine: keeps 2016 as immutable start year and
 *     automatically extends end period as live actual reports advance (e.g. 2026YTD -> 2026 -> 2027YTD).
 *  2. National + 11-City Housing Price Dynamic Trend section (progressive SVG lines + racing bar chart
 *     with Play/Pause, speed control, year scrubber, and metric/region switches).
 *  3. Reusable 2016->Current Dynamic Trend Player for Land Auctions, Foreclosures, New Starts,
 *     Sales Area, RE Investment, and Sales Value.
 */
(function (root) {
  'use strict';

  const BASELINE_START_YEAR = 2016;

  const SERIES_COLORS = [
    '#B42318', '#16355A', '#1D4ED8', '#059669', '#D97706', '#7C3AED',
    '#0891B2', '#DB2777', '#2563EB', '#4F46E5', '#0D9488', '#475569'
  ];

  // Runtime player registry keyed by widgetId so timers stay isolated & never leak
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

  // ==================== FIXED-2016 AUTO-ROLLING TIMELINE ENGINE ====================

  /**
   * Resolves a unified timeline anchored at 2016 through the latest actual year/month.
   * When liveReportDate advances into a future year (e.g. "2027-04"), automatically locks
   * previous YTD years to full calendar years and appends "2027YTD" (or "2027" if month === 12).
   */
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

  /**
   * Aligns a 2016-based numeric array to the resolved dynamic timeline.
   * Supports overlaying live annual values keyed by 4-digit year (e.g. { 2026: 8.1, 2027: 2.4 }).
   */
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
        const fallback = out.length ? out[out.length - 1] : 0;
        out.push(fallback);
      }
    }
    return out;
  }

  // ==================== RUNTIME PLAYBACK CONTROLLER ====================

  function stopTimer(widgetId) {
    const st = players.get(widgetId);
    if (st && st.timer) {
      clearInterval(st.timer);
      st.timer = null;
    }
    if (st) st.playing = false;
  }

  function ensurePlayerState(widgetId, defaults) {
    let st = players.get(widgetId);
    if (!st) {
      st = {
        frameIdx: defaults.maxIdx,
        playing: false,
        speed: 1,
        metric: defaults.metric || 'resale',
        group: defaults.group || 'all',
        timer: null,
        payload: null,
        kind: defaults.kind || 'price'
      };
      players.set(widgetId, st);
    }
    st.maxIdx = defaults.maxIdx;
    if (st.frameIdx > st.maxIdx || st.frameIdx < 0) st.frameIdx = st.maxIdx;
    return st;
  }

  function rerenderWidget(widgetId) {
    if (typeof document === 'undefined') return false;
    const host = document.getElementById(widgetId);
    const st = players.get(widgetId);
    if (!host || !st || !st.payload) {
      stopTimer(widgetId);
      return false;
    }
    if (st.kind === 'price') {
      host.innerHTML = buildPriceWidgetInner(widgetId, st.payload, st);
    } else {
      host.innerHTML = buildIndicatorWidgetInner(widgetId, st.payload, st);
    }
    return true;
  }

  function togglePlay(widgetId) {
    const st = players.get(widgetId);
    if (!st) return;
    if (st.playing) {
      stopTimer(widgetId);
      rerenderWidget(widgetId);
      return;
    }
    if (st.frameIdx >= st.maxIdx) st.frameIdx = 0;
    st.playing = true;
    rerenderWidget(widgetId);
    startLoop(widgetId);
  }

  function startLoop(widgetId) {
    const st = players.get(widgetId);
    if (!st) return;
    if (st.timer) clearInterval(st.timer);
    const ms = Math.max(240, Math.round(900 / (st.speed || 1)));
    st.timer = setInterval(() => {
      const cur = players.get(widgetId);
      if (!cur || !cur.playing) return;
      if (typeof document !== 'undefined' && !document.getElementById(widgetId)) {
        stopTimer(widgetId);
        return;
      }
      if (cur.frameIdx >= cur.maxIdx) {
        stopTimer(widgetId);
        rerenderWidget(widgetId);
        return;
      }
      cur.frameIdx++;
      rerenderWidget(widgetId);
    }, ms);
  }

  function replay(widgetId) {
    const st = players.get(widgetId);
    if (!st) return;
    stopTimer(widgetId);
    st.frameIdx = 0;
    st.playing = true;
    rerenderWidget(widgetId);
    startLoop(widgetId);
  }

  function setFrame(widgetId, idx) {
    const st = players.get(widgetId);
    if (!st) return;
    stopTimer(widgetId);
    st.frameIdx = Math.max(0, Math.min(st.maxIdx, Number(idx) || 0));
    rerenderWidget(widgetId);
  }

  function setSpeed(widgetId, speed) {
    const st = players.get(widgetId);
    if (!st) return;
    st.speed = Number(speed) || 1;
    if (st.playing) startLoop(widgetId);
    rerenderWidget(widgetId);
  }

  function setMetric(widgetId, metric) {
    const st = players.get(widgetId);
    if (!st) return;
    st.metric = String(metric || 'resale');
    rerenderWidget(widgetId);
  }

  function setGroup(widgetId, group) {
    const st = players.get(widgetId);
    if (!st) return;
    st.group = String(group || 'all');
    rerenderWidget(widgetId);
  }

  // ==================== 1. NATIONAL + 11-CITY PRICE DYNAMIC TREND SECTION ====================

  function buildPriceSeriesList(payload, metric, group) {
    const { years, national, cities } = payload;
    const natHp = national?.housingPrice5y || {};
    const list = [];

    // National benchmark series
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

  function buildProgressiveLineSvg(years, seriesList, frameIdx, opts = {}) {
    const W = 560;
    const H = 310;
    const pad = { top: 22, right: 86, bottom: 32, left: 52 };
    const cw = W - pad.left - pad.right;
    const ch = H - pad.top - pad.bottom;

    const allVals = seriesList.flatMap((s) => s.values).filter(Number.isFinite);
    let minV = Math.min(...allVals);
    let maxV = Math.max(...allVals);
    if (opts.baseline != null) {
      minV = Math.min(minV, opts.baseline);
      maxV = Math.max(maxV, opts.baseline);
    }
    const span = Math.max(1, maxV - minV);
    minV = Math.max(0, minV - span * 0.06);
    maxV = maxV + span * 0.08;

    const xOf = (i) => pad.left + (i / Math.max(1, years.length - 1)) * cw;
    const yOf = (v) => pad.top + ch - ((v - minV) / Math.max(1e-6, maxV - minV)) * ch;

    let grid = '';
    for (let g = 0; g <= 4; g++) {
      const val = minV + ((maxV - minV) * g) / 4;
      const y = yOf(val);
      const lbl = opts.yFormat ? opts.yFormat(val) : fmtNum(val, 0);
      grid += `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3,3" />`;
      grid += `<text x="${pad.left - 7}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.6" font-family="ui-monospace,monospace">${esc(lbl)}</text>`;
    }

    if (opts.baseline != null) {
      const by = yOf(opts.baseline);
      grid += `<line x1="${pad.left}" y1="${by.toFixed(1)}" x2="${W - pad.right}" y2="${by.toFixed(1)}" stroke="#B69560" stroke-width="1.2" stroke-dasharray="5,3" />`;
      grid += `<text x="${pad.left + 4}" y="${(by - 4).toFixed(1)}" font-size="9.5" fill="#9A7B45" font-weight="600">2016=100</text>`;
    }

    const xAxis = years.map((yr, i) => {
      const x = xOf(i);
      const active = i === frameIdx;
      const show = years.length <= 12 || i % 2 === 0 || i === years.length - 1 || active;
      if (!show) return '';
      return `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="${active ? '10.5' : '9.5'}" font-weight="${active ? '800' : '500'}" fill="${active ? '#B42318' : 'currentColor'}" opacity="${active ? '1' : '0.62'}" font-family="ui-monospace,monospace">${esc(String(yr).replace('YTD', '年*'))}</text>`;
    }).join('');

    const curX = xOf(frameIdx);
    const cursorLine = `
      <line x1="${curX.toFixed(1)}" y1="${pad.top}" x2="${curX.toFixed(1)}" y2="${pad.top + ch}" stroke="#16355A" stroke-opacity="0.32" stroke-width="1.4" stroke-dasharray="3,3" />
      <rect x="${(curX - 28).toFixed(1)}" y="2" width="56" height="16" rx="4" fill="#16355A" />
      <text x="${curX.toFixed(1)}" y="13" text-anchor="middle" font-size="9.5" font-weight="700" fill="#FFFFFF" font-family="ui-monospace,monospace">${esc(years[frameIdx])}</text>
    `;

    // Draw full ghost trajectory faintly + bright active trajectory up to frameIdx
    let paths = '';
    const endLabels = [];
    for (const s of seriesList) {
      const fullPts = s.values.map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
      paths += `<polyline fill="none" stroke="${s.color}" stroke-opacity="0.16" stroke-width="1.2" points="${fullPts}" />`;

      const activePts = s.values.slice(0, frameIdx + 1).map((v, i) => `${xOf(i).toFixed(1)},${yOf(v).toFixed(1)}`).join(' ');
      const dash = s.isNational ? 'stroke-dasharray="5,3"' : '';
      const sw = s.isNational ? 2.8 : 2.0;
      paths += `<polyline fill="none" stroke="${s.color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round" ${dash} points="${activePts}" />`;

      const curVal = s.values[frameIdx];
      const cx = xOf(frameIdx);
      const cy = yOf(curVal);
      paths += `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${s.isNational ? 4.2 : 3.2}" fill="${s.color}" stroke="#FFFFFF" stroke-width="1.3" />`;
      endLabels.push({ name: s.name, color: s.color, y: cy, val: curVal, isNational: s.isNational });
    }

    // Spread right-edge labels to prevent overlap (show top/national + evenly spaced up to 8)
    endLabels.sort((a, b) => a.y - b.y);
    const visibleLbls = endLabels.length <= 8
      ? endLabels
      : [
          endLabels[0],
          endLabels[1],
          ...endLabels.filter((e) => e.isNational),
          endLabels[Math.floor(endLabels.length * 0.45)],
          endLabels[Math.floor(endLabels.length * 0.72)],
          endLabels[endLabels.length - 1]
        ].filter((v, idx, arr) => arr.indexOf(v) === idx).sort((a, b) => a.y - b.y);

    let lastY = pad.top - 6;
    const labelsSvg = visibleLbls.map((e) => {
      const y = Math.max(e.y, lastY + 13);
      lastY = y;
      const valTxt = opts.yFormat ? opts.yFormat(e.val) : fmtNum(e.val, 0);
      return `<text x="${(W - pad.right + 6).toFixed(1)}" y="${(y + 3).toFixed(1)}" font-size="10" font-weight="${e.isNational ? '800' : '600'}" fill="${e.color}">${esc(e.name)} ${esc(valTxt)}</text>`;
    }).join('');

    return `<svg class="fhdt-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${grid}${xAxis}${cursorLine}${paths}${labelsSvg}</svg>`;
  }

  function buildPriceWidgetInner(widgetId, payload, st) {
    const { years, zh, timelineMeta } = payload;
    const metric = st.metric || 'resale';
    const group = st.group || 'all';
    const frameIdx = Math.max(0, Math.min(years.length - 1, st.frameIdx));
    const curYearLabel = years[frameIdx];
    const seriesList = buildPriceSeriesList(payload, metric, group);
    const isIndex = metric === 'index2016';
    const unitLbl = isIndex ? '指数 (2016=100)' : '元/㎡';

    // Current frame ranking (Racing Bar)
    const ranked = seriesList.map((s) => {
      const cur = s.values[frameIdx];
      const base = Math.max(1e-6, s.values[0]);
      const vs2016 = ((cur / base) - 1) * 100;
      return { ...s, cur, vs2016 };
    }).sort((a, b) => b.cur - a.cur);

    const maxCur = Math.max(...ranked.map((r) => r.cur), 1);
    const natEntry = ranked.find((r) => r.isNational);
    const topCity = ranked.find((r) => !r.isNational) || ranked[0];
    const lowCity = [...ranked].reverse().find((r) => !r.isNational) || ranked[ranked.length - 1];

    const lineSvg = buildProgressiveLineSvg(years, seriesList, frameIdx, {
      baseline: isIndex ? 100 : null,
      yFormat: (v) => isIndex ? v.toFixed(0) : (v >= 10000 ? `${(v / 10000).toFixed(1)}w` : fmtNum(v, 0))
    });

    const barsHtml = ranked.map((r, idx) => {
      const wPct = Math.max(10, Math.round((r.cur / maxCur) * 100));
      const valStr = isIndex ? r.cur.toFixed(1) : `¥${fmtNum(r.cur, 0)}`;
      const diffCls = r.vs2016 > 0.05 ? 'is-up' : (r.vs2016 < -0.05 ? 'is-down' : 'is-flat');
      return `
        <div class="fhdt-race-row ${r.isNational ? 'is-nat' : ''}">
          <span class="fhdt-race-rank">${r.isNational ? '国' : String(idx + 1).padStart(2, '0')}</span>
          <span class="fhdt-race-name">${esc(r.name)}</span>
          <span class="fhdt-race-track">
            <span class="fhdt-race-fill" style="width:${wPct}%;background:${r.color};"></span>
          </span>
          <span class="fhdt-race-val">${esc(valStr)}</span>
          <span class="fhdt-race-diff ${diffCls}">${fmtSigned(r.vs2016, 1)}</span>
        </div>
      `;
    }).join('');

    return `
      <div class="fhdt-head">
        <div>
          <div class="fhdt-title">
            <span class="fhdt-live-dot"></span>
            <strong>${zh ? `全国及 11 城房价动态演进（${years[0]}–${years[years.length - 1]}）` : `National & 11-City Housing Price Evolution (${years[0]}–${years[years.length - 1]})`}</strong>
            <span class="fhdt-year-badge">${esc(curYearLabel)}</span>
          </div>
          <div class="fhdt-sub">
            ${zh
              ? `起点固定 2016 年，随官方实采自动滚动至当前（${esc(timelineMeta?.latestPeriodStr || years[years.length - 1])}） · 支持播放/倍速/拖拽任意年份`
              : `Fixed 2016 start, auto-rolling to current (${esc(timelineMeta?.latestPeriodStr || years[years.length - 1])})`}
          </div>
        </div>
        <div class="fhdt-controls">
          <button class="fhdt-play-btn ${st.playing ? 'is-playing' : ''}" onclick="FinHubRealEstateTrends.togglePlay('${esc(widgetId)}')">
            ${st.playing ? '⏸ 暂停' : '▶ 播放演进'}
          </button>
          <button class="fhdt-btn" onclick="FinHubRealEstateTrends.replay('${esc(widgetId)}')">↺ 重播</button>
          <div class="fhdt-seg">
            ${[0.5, 1, 2].map((sp) => `<button class="${st.speed === sp ? 'active' : ''}" onclick="FinHubRealEstateTrends.setSpeed('${esc(widgetId)}',${sp})">${sp}×</button>`).join('')}
          </div>
        </div>
      </div>

      <div class="fhdt-filter-bar">
        <div class="fhdt-seg">
          <button class="${metric === 'resale' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setMetric('${esc(widgetId)}','resale')">${zh ? '二手均价' : 'Resale'}</button>
          <button class="${metric === 'new' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setMetric('${esc(widgetId)}','new')">${zh ? '新房均价' : 'New Home'}</button>
          <button class="${metric === 'index2016' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setMetric('${esc(widgetId)}','index2016')">${zh ? '相对2016指数' : '2016=100'}</button>
        </div>
        <div class="fhdt-seg">
          <button class="${group === 'all' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setGroup('${esc(widgetId)}','all')">${zh ? '全国 + 11城' : 'All (12)'}</button>
          <button class="${group === 'tier1' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setGroup('${esc(widgetId)}','tier1')">${zh ? '一线 4城' : 'Tier-1'}</button>
          <button class="${group === 'yrd' ? 'active' : ''}" onclick="FinHubRealEstateTrends.setGroup('${esc(widgetId)}','yrd')">${zh ? '江浙沪 5城' : 'YRD 5'}</button>
        </div>
        <div class="fhdt-kpi-inline">
          <span>${esc(curYearLabel)} 全国：<strong>${isIndex ? natEntry?.cur.toFixed(1) : `¥${fmtNum(natEntry?.cur, 0)}`}</strong>（较2016 ${fmtSigned(natEntry?.vs2016, 1)}）</span>
          <span>领跑：<strong>${esc(topCity?.name)}</strong> ${isIndex ? topCity?.cur.toFixed(1) : `¥${fmtNum(topCity?.cur, 0)}`}</span>
          <span>低位：<strong>${esc(lowCity?.name)}</strong> ${isIndex ? lowCity?.cur.toFixed(1) : `¥${fmtNum(lowCity?.cur, 0)}`}</span>
        </div>
      </div>

      <div class="fhdt-scrubber">
        <span class="fhdt-scrub-end">2016</span>
        <input type="range" min="0" max="${years.length - 1}" value="${frameIdx}" oninput="FinHubRealEstateTrends.setFrame('${esc(widgetId)}',this.value)" />
        <span class="fhdt-scrub-end">${esc(years[years.length - 1])}</span>
        <div class="fhdt-year-pills">
          ${years.map((yr, i) => `<button class="${i === frameIdx ? 'active' : ''}" onclick="FinHubRealEstateTrends.setFrame('${esc(widgetId)}',${i})">${esc(String(yr).replace('YTD', '*'))}</button>`).join('')}
        </div>
      </div>

      <div class="fhdt-split">
        <div class="fhdt-pane">
          <div class="fhdt-pane-title">${zh ? `渐进轨迹折线（2016 → ${curYearLabel}）` : `Progressive Trajectory (2016 → ${curYearLabel})`}<span>${esc(unitLbl)}</span></div>
          ${lineSvg}
        </div>
        <div class="fhdt-pane">
          <div class="fhdt-pane-title">${zh ? `${curYearLabel} 全国与城市动态排位` : `${curYearLabel} Dynamic Ranking`}<span>较2016累计</span></div>
          <div class="fhdt-race-list">${barsHtml}</div>
        </div>
      </div>
    `;
  }

  function renderPriceDynamicSection(opts) {
    const widgetId = opts.id || 'fhdt-cn-price-player';
    const years = opts.years || ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
    const st = ensurePlayerState(widgetId, { maxIdx: years.length - 1, metric: 'resale', group: 'all', kind: 'price' });
    st.payload = {
      years,
      national: opts.national,
      cities: opts.cities || [],
      zh: opts.zh !== false,
      timelineMeta: opts.timelineMeta
    };
    return `<div id="${esc(widgetId)}" class="fhdt-card">${buildPriceWidgetInner(widgetId, st.payload, st)}</div>`;
  }

  // ==================== 2. REUSABLE 2016->CURRENT INDICATOR DYNAMIC PLAYER ====================

  function buildIndicatorSvg(years, series, frameIdx) {
    const W = 820;
    const H = 250;
    const pad = { top: 24, right: 56, bottom: 32, left: 56 };
    const cw = W - pad.left - pad.right;
    const ch = H - pad.top - pad.bottom;

    const barSeries = series.filter((s) => s.type === 'bar');
    const lineSeries = series.filter((s) => s.type !== 'bar');

    const primaryVals = (barSeries.length ? barSeries : series).flatMap((s) => s.values).filter(Number.isFinite);
    const maxPrimary = Math.max(...primaryVals, 1) * 1.15;
    const minPrimary = 0;

    const rightSeries = lineSeries.filter((s) => s.axis === 'right');
    const rightVals = rightSeries.flatMap((s) => s.values).filter(Number.isFinite);
    const minRight = rightVals.length ? Math.min(0, ...rightVals) : 0;
    const maxRight = rightVals.length ? Math.max(...rightVals, 10) * 1.15 : 100;

    const step = cw / Math.max(1, years.length);
    const xCenter = (i) => pad.left + step * i + step / 2;
    const yLeft = (v) => pad.top + ch - ((v - minPrimary) / Math.max(1e-6, maxPrimary - minPrimary)) * ch;
    const yRight = (v) => pad.top + ch - ((v - minRight) / Math.max(1e-6, maxRight - minRight)) * ch;

    let svg = '';
    for (let g = 0; g <= 4; g++) {
      const val = minPrimary + ((maxPrimary - minPrimary) * g) / 4;
      const y = yLeft(val);
      svg += `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3,3" />`;
      svg += `<text x="${pad.left - 7}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.6" font-family="ui-monospace,monospace">${val >= 100 ? Math.round(val) : val.toFixed(1)}</text>`;
    }

    if (rightSeries.length) {
      for (let g = 0; g <= 4; g++) {
        const val = minRight + ((maxRight - minRight) * g) / 4;
        const y = yRight(val);
        svg += `<text x="${W - pad.right + 7}" y="${(y + 3.5).toFixed(1)}" text-anchor="start" font-size="10" fill="${rightSeries[0].color}" opacity="0.82" font-family="ui-monospace,monospace">${val.toFixed(0)}%</text>`;
      }
    }

    // Highlight current year column
    const curX = xCenter(frameIdx);
    svg += `<rect x="${(curX - step * 0.44).toFixed(1)}" y="${pad.top}" width="${(step * 0.88).toFixed(1)}" height="${ch}" rx="4" fill="#16355A" fill-opacity="0.07" />`;

    // Bars (fade future years to faint ghost so progressive animation is super legible)
    if (barSeries.length) {
      const bCount = barSeries.length;
      const totalBarW = Math.min(34, step * 0.62);
      const eachW = totalBarW / bCount;
      years.forEach((_, i) => {
        const isFuture = i > frameIdx;
        const cx = xCenter(i);
        barSeries.forEach((s, bi) => {
          const val = Number(s.values[i]) || 0;
          const y = yLeft(val);
          const h = Math.max(1, pad.top + ch - y);
          const bx = cx - totalBarW / 2 + bi * eachW;
          svg += `<rect x="${bx.toFixed(1)}" y="${y.toFixed(1)}" width="${Math.max(4, eachW - 2).toFixed(1)}" height="${h.toFixed(1)}" rx="2.5" fill="${s.color}" fill-opacity="${isFuture ? '0.14' : (i === frameIdx ? '0.96' : '0.72')}" />`;
        });
      });
    }

    // Lines (ghost full trajectory + bright active trajectory up to frameIdx)
    for (const s of lineSeries) {
      const yFn = s.axis === 'right' ? yRight : yLeft;
      const fullPts = s.values.map((v, i) => `${xCenter(i).toFixed(1)},${yFn(v).toFixed(1)}`).join(' ');
      const actPts = s.values.slice(0, frameIdx + 1).map((v, i) => `${xCenter(i).toFixed(1)},${yFn(v).toFixed(1)}`).join(' ');
      svg += `<polyline fill="none" stroke="${s.color}" stroke-opacity="0.18" stroke-width="1.4" points="${fullPts}" />`;
      svg += `<polyline fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" points="${actPts}" />`;
      const cy = yFn(s.values[frameIdx]);
      svg += `<circle cx="${curX.toFixed(1)}" cy="${cy.toFixed(1)}" r="4.2" fill="${s.color}" stroke="#FFFFFF" stroke-width="1.5" />`;
    }

    // X-axis labels
    years.forEach((yr, i) => {
      const x = xCenter(i);
      const active = i === frameIdx;
      svg += `<text x="${x.toFixed(1)}" y="${H - 10}" text-anchor="middle" font-size="${active ? '10.5' : '9.5'}" font-weight="${active ? '800' : '500'}" fill="${active ? '#B42318' : 'currentColor'}" opacity="${active ? '1' : '0.65'}" font-family="ui-monospace,monospace">${esc(String(yr).replace('YTD', '*'))}</text>`;
    });

    return `<svg class="fhdt-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${svg}</svg>`;
  }

  function buildIndicatorWidgetInner(widgetId, payload, st) {
    const { years, title, subtitle, series, zh, timelineMeta } = payload;
    const frameIdx = Math.max(0, Math.min(years.length - 1, st.frameIdx));
    const curYearLabel = years[frameIdx];

    const kpiHtml = series.map((s) => {
      const cur = s.values[frameIdx];
      const base = s.values[0];
      const peak = Math.max(...s.values);
      const vs2016 = base > 0 ? ((cur / base - 1) * 100) : null;
      const vsPeak = peak > 0 ? ((cur / peak - 1) * 100) : null;
      const digits = s.digits != null ? s.digits : (cur < 100 ? 1 : 0);
      return `
        <div class="fhdt-ind-kpi" style="border-left-color:${s.color};">
          <div class="fhdt-ind-lbl">${esc(s.label)} (${esc(curYearLabel)})</div>
          <div class="fhdt-ind-val">${fmtNum(cur, digits)} <small>${esc(s.unit || '')}</small></div>
          <div class="fhdt-ind-sub">较2016 ${vs2016 != null ? fmtSigned(vs2016, 1) : '—'} · 距峰 ${vsPeak != null ? fmtSigned(vsPeak, 1) : '—'}</div>
        </div>
      `;
    }).join('');

    return `
      <div class="fhdt-head">
        <div>
          <div class="fhdt-title">
            <span class="fhdt-live-dot"></span>
            <strong>${esc(title)}</strong>
            <span class="fhdt-year-badge">${esc(curYearLabel)}</span>
          </div>
          <div class="fhdt-sub">${esc(subtitle || `${years[0]}固定起点 → ${years[years.length - 1]}（实采自动滚动更新，最新口径 ${timelineMeta?.latestPeriodStr || years[years.length - 1]}）`)}</div>
        </div>
        <div class="fhdt-controls">
          <button class="fhdt-play-btn ${st.playing ? 'is-playing' : ''}" onclick="FinHubRealEstateTrends.togglePlay('${esc(widgetId)}')">
            ${st.playing ? '⏸ 暂停' : '▶ 播放演进'}
          </button>
          <button class="fhdt-btn" onclick="FinHubRealEstateTrends.replay('${esc(widgetId)}')">↺ 重播</button>
          <div class="fhdt-seg">
            ${[0.5, 1, 2].map((sp) => `<button class="${st.speed === sp ? 'active' : ''}" onclick="FinHubRealEstateTrends.setSpeed('${esc(widgetId)}',${sp})">${sp}×</button>`).join('')}
          </div>
        </div>
      </div>

      <div class="fhdt-scrubber">
        <span class="fhdt-scrub-end">${esc(years[0])}</span>
        <input type="range" min="0" max="${years.length - 1}" value="${frameIdx}" oninput="FinHubRealEstateTrends.setFrame('${esc(widgetId)}',this.value)" />
        <span class="fhdt-scrub-end">${esc(years[years.length - 1])}</span>
        <div class="fhdt-year-pills">
          ${years.map((yr, i) => `<button class="${i === frameIdx ? 'active' : ''}" onclick="FinHubRealEstateTrends.setFrame('${esc(widgetId)}',${i})">${esc(String(yr).replace('YTD', '*'))}</button>`).join('')}
        </div>
      </div>

      <div class="fhdt-ind-grid">${kpiHtml}</div>
      <div class="fhdt-ind-chart">${buildIndicatorSvg(years, series, frameIdx)}</div>
      <div class="fhdt-legend-row">
        ${series.map((s) => `<span><i style="background:${s.color};"></i>${esc(s.label)}${s.unit ? ` (${esc(s.unit)})` : ''}</span>`).join('')}
        <span class="fhdt-legend-note">${zh ? '时间口径：2016起点不变，随实际最新数据自动更新' : 'Timeline: Fixed 2016 base, auto-updates with latest actuals'}</span>
      </div>
    `;
  }

  function renderIndicatorDynamicPlayer(opts) {
    const widgetId = opts.id || 'fhdt-indicator-player';
    const years = opts.years || ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
    const st = ensurePlayerState(widgetId, { maxIdx: years.length - 1, kind: 'indicator' });
    st.payload = {
      years,
      title: opts.title || '',
      subtitle: opts.subtitle || '',
      series: opts.series || [],
      zh: opts.zh !== false,
      timelineMeta: opts.timelineMeta
    };
    return `<div id="${esc(widgetId)}" class="fhdt-card">${buildIndicatorWidgetInner(widgetId, st.payload, st)}</div>`;
  }

  root.FinHubRealEstateTrends = {
    BASELINE_START_YEAR,
    resolveDynamicTimeline,
    alignSeriesToTimeline,
    renderPriceDynamicSection,
    renderIndicatorDynamicPlayer,
    togglePlay,
    replay,
    setFrame,
    setSpeed,
    setMetric,
    setGroup,
    stopTimer
  };
})(typeof window !== 'undefined' ? window : globalThis);
