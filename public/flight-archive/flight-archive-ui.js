/* ==========================================================================
   FinHub Flight Archive — Interactive UI Controller
   - Module Name: 我的飞行足迹 · FLIGHT ARCHIVE
   - Views: 数据总览 | 2D 杂志海报 | 3D 立体航迹沙盘
   - Strict Theme Sync: Theme A Obsidian Dark Pro (#0B0D12) / Theme B Editorial Light (#F8F9FA)
   - Privacy Isolated: Demo (6 anonymous seed flights) vs Personal (local IndexedDB/localStorage)
   ========================================================================== */
(function (root) {
  'use strict';

  const DARK_HOST_THEMES = new Set(['evening', 'wallstreet', 'obsidian']);

  const state = {
    initialized: false,
    theme: 'light', // 'dark' | 'light'
    themeOverride: false,
    mode: 'demo',   // 'demo' | 'personal'
    personalArchive: null,
    activeView: 'overview', // 'overview' | 'poster2d' | 'sandbox3d'
    filters: {
      years: [],
      multiYear: false,
      includeUpcoming: false,
      scope: 'all' // 'all' | 'domestic' | 'international_hmt'
    },
    airlineSort: 'count', // 'count' | 'distance'
    showAllAirlines: false,
    // 2D Poster state
    posterPreset: 'cobalt_clouds',
    customBgImage: null,
    customBgName: '',
    keepForegroundAircraft: true,
    // 3D Sandbox state (V2 Three-Layer Offscreen Baking + Smart Viewport)
    sandbox: {
      viewMode: 'smart', // 'smart' | 'global'
      centerLon: 105,
      camera: { yaw: 0, pitch: 40, zoom: 1.0 },
      animPlaying: true,
      dragging: false,
      dragStartX: 0,
      dragStartY: 0,
      startYaw: 0,
      startPitch: 40,
      rebakeTimer: 0,
      previewScale: 1,
      replayActive: false,
      replayProgress: 1,
      tNorm: 0,
      rafId: 0,
      lastTs: 0,
      visObs: null,
      resizeObs: null,
      cachedW: 960,
      cachedH: 540,
      hitPins: [],
      exportingVideo: false
    },
    // Modals & Drawers
    importModalOpen: false,
    importTab: 'json', // 'json' | 'table' | 'media' | 'manual'
    tablePreview: null,
    mediaFiles: [],
    byokProvider: 'gemini',
    byokApiKey: '',
    byokBusy: false,
    pasteJsonText: '',
    manualForm: { date: new Date().toISOString().slice(0, 10), airline: '', flightNo: '', depQuery: '', arrQuery: '', depAirport: null, arrAirport: null },
    reviewBatch: null,
    reviewFilter: 'all', // 'all' | 'issues'
    reviewWriteMode: 'replace', // 'replace' | 'merge'
    reviewDedupPolicy: 'skip', // 'skip' | 'overwrite'
    airportDrawerKey: null,
    toastMsg: ''
  };

  let themeObserver = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtNum(n) {
    return Math.round(Number(n) || 0).toLocaleString('en-US');
  }

  function detectHostTheme() {
    if (typeof document === 'undefined' || !document.body) return 'light';
    const host = document.body.getAttribute('data-theme') || 'paper';
    return DARK_HOST_THEMES.has(host) ? 'dark' : 'light';
  }

  function getActiveFlights() {
    if (state.mode === 'personal' && state.personalArchive && Array.isArray(state.personalArchive.flights)) {
      return state.personalArchive.flights;
    }
    return root.FinHubFlightSampleSeed ? root.FinHubFlightSampleSeed.getSampleSeedClone().flights : [];
  }

  function getAnalytics() {
    const store = root.FinHubFlightArchiveStore;
    return store.computeAnalytics(getActiveFlights(), state.filters);
  }

  function showToast(msg) {
    state.toastMsg = msg;
    const el = document.getElementById('fa-toast-banner');
    if (el) {
      el.textContent = msg;
      el.style.display = 'block';
    }
    setTimeout(() => {
      if (state.toastMsg === msg) {
        state.toastMsg = '';
        const b = document.getElementById('fa-toast-banner');
        if (b) b.style.display = 'none';
      }
    }, 3600);
  }

  // ---------- Rendering: Overview (6 Dimensions) ----------
  function renderAnnualDualChart(annualSeries) {
    if (!annualSeries || !annualSeries.length) {
      return '<div class="fa-card-sub">当前筛选条件下暂无年度数据</div>';
    }
    const W = 680;
    const H = 228;
    const padL = 42, padR = 54, padT = 24, padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    const maxCnt = Math.max(1, ...annualSeries.map((d) => d.count));
    const maxKm = Math.max(1, ...annualSeries.map((d) => d.distanceKm));
    const step = plotW / annualSeries.length;
    const barW = Math.min(34, Math.max(12, step * 0.54));

    const linePts = [];
    const barsHtml = annualSeries.map((d, i) => {
      const cx = padL + i * step + step / 2;
      const bh = (d.count / maxCnt) * plotH;
      const by = padT + plotH - bh;
      const ly = padT + plotH - (d.distanceKm / maxKm) * plotH;
      linePts.push(`${cx.toFixed(1)},${ly.toFixed(1)}`);

      const isSelected = state.filters.years.length === 0 || state.filters.years.includes(d.year);
      const fill = isSelected ? 'var(--fa-accent)' : 'var(--fa-border-strong)';
      return `
        <g class="fa-chart-bar" onclick="window.FinHubFlightArchive.toggleYear(${d.year})">
          <title>${d.year}年：${d.count} 次飞行 · ${fmtNum(d.distanceKm)} KM（点击切换年份筛选）</title>
          <rect x="${(cx - barW / 2).toFixed(1)}" y="${by.toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(3, bh).toFixed(1)}" rx="4" fill="${fill}" opacity="${isSelected ? '0.88' : '0.42'}" />
          <text x="${cx.toFixed(1)}" y="${(by - 5).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="var(--fa-sub)">${d.count}</text>
          <text x="${cx.toFixed(1)}" y="${H - 12}" text-anchor="middle" font-size="11" font-weight="${state.filters.years.includes(d.year) ? '800' : '600'}" fill="${state.filters.years.includes(d.year) ? 'var(--fa-accent)' : 'var(--fa-muted)'}">${d.year}</text>
        </g>`;
    }).join('');

    const dotsHtml = annualSeries.map((d, i) => {
      const cx = padL + i * step + step / 2;
      const ly = padT + plotH - (d.distanceKm / maxKm) * plotH;
      return `<circle cx="${cx.toFixed(1)}" cy="${ly.toFixed(1)}" r="4" fill="var(--fa-gold)" stroke="var(--fa-surface)" stroke-width="1.6"><title>${d.year}年里程：${fmtNum(d.distanceKm)} KM</title></circle>`;
    }).join('');

    return `
      <div class="fa-chart-box">
        <svg class="fa-chart-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
          <line x1="${padL}" y1="${padT + plotH}" x2="${W - padR}" y2="${padT + plotH}" stroke="var(--fa-border-strong)" stroke-width="1" />
          <line x1="${padL}" y1="${padT}" x2="${W - padR}" y2="${padT}" stroke="var(--fa-border)" stroke-dasharray="3 3" />
          <line x1="${padL}" y1="${padT + plotH / 2}" x2="${W - padR}" y2="${padT + plotH / 2}" stroke="var(--fa-border)" stroke-dasharray="3 3" />
          <text x="${padL - 6}" y="${padT + 4}" text-anchor="end" font-size="10" fill="var(--fa-muted)">${maxCnt}次</text>
          <text x="${padL - 6}" y="${padT + plotH}" text-anchor="end" font-size="10" fill="var(--fa-muted)">0</text>
          <text x="${W - padR + 6}" y="${padT + 4}" text-anchor="start" font-size="10" fill="var(--fa-gold)">${Math.round(maxKm / 1000)}k km</text>
          ${barsHtml}
          <polyline fill="none" stroke="var(--fa-gold)" stroke-width="2.4" stroke-linejoin="round" points="${linePts.join(' ')}" />
          ${dotsHtml}
        </svg>
      </div>
    `;
  }

  function renderOverview(analytics) {
    const { kpi, annualSeries, airlines, airports, topRoutes, retiredAirports, geoTree, habits } = analytics;
    const sortedAirlines = airlines.slice().sort((a, b) =>
      state.airlineSort === 'distance' ? (b.distanceKm - a.distanceKm) : (b.count - a.count || b.distanceKm - a.distanceKm)
    );
    const maxAirlineMetric = Math.max(1, ...sortedAirlines.map((a) => state.airlineSort === 'distance' ? a.distanceKm : a.count));
    const displayAirlines = state.showAllAirlines ? sortedAirlines : sortedAirlines.slice(0, 10);

    const topAirports = airports.slice(0, 12);
    const maxApTotal = Math.max(1, ...topAirports.map((a) => a.total));
    const maxMonthCnt = Math.max(1, ...habits.monthly.map((m) => m.count));

    const ex = habits.extremes;

    return `
      <!-- 1. 核心里程碑 KPI 矩阵 -->
      <div class="fa-card">
        <div class="fa-card-head">
          <h3 class="fa-card-title">核心里程碑 KPI 矩阵</h3>
          <span class="fa-card-sub fa-num">${kpi.minYear ? `${kpi.minYear}–${kpi.maxYear}` : '暂无年份'} · ${kpi.incompleteCount > 0 ? `含 ${kpi.incompleteCount} 条残缺记录` : '字段完整'}${kpi.upcomingCount > 0 ? ` · 含 ${kpi.upcomingCount} 条待出行` : ''}</span>
        </div>
        <div class="fa-kpi-grid">
          <div class="fa-kpi-box hero">
            <span class="fa-kpi-label">累计飞行里程</span>
            <span class="fa-kpi-val">${fmtNum(kpi.totalDistanceKm)} <small style="font-size:14px;font-weight:700;">KM</small></span>
            <span class="fa-kpi-sub fa-num">绕地球赤道 <strong>${kpi.earthLaps.toFixed(1)}</strong> 圈 · 地月距离 <strong>${kpi.moonRatioPct.toFixed(1)}%</strong></span>
          </div>
          <div class="fa-kpi-box">
            <span class="fa-kpi-label">飞行总次数</span>
            <span class="fa-kpi-val">${fmtNum(kpi.flightCount)}</span>
            <span class="fa-kpi-sub fa-num">有效航线 ${fmtNum(kpi.validRouteCount)} 段</span>
          </div>
          <div class="fa-kpi-box">
            <span class="fa-kpi-label">覆盖大洲 / 国及地区</span>
            <span class="fa-kpi-val">${kpi.continentCount} <small style="font-size:13px;color:var(--fa-muted)">/</small> ${kpi.regionCount}</span>
            <span class="fa-kpi-sub">${esc(kpi.continents.join(' · ') || '—')}</span>
          </div>
          <div class="fa-kpi-box">
            <span class="fa-kpi-label">覆盖城市 / 机场</span>
            <span class="fa-kpi-val">${kpi.cityCount} <small style="font-size:13px;color:var(--fa-muted)">/</small> ${kpi.airportCount}</span>
            <span class="fa-kpi-sub fa-num">历史停用机场 ${retiredAirports.length} 座</span>
          </div>
          <div class="fa-kpi-box">
            <span class="fa-kpi-label">乘坐航空公司</span>
            <span class="fa-kpi-val">${kpi.airlineCount}</span>
            <span class="fa-kpi-sub fa-num">高频往返航线 ${analytics.routes.length} 条</span>
          </div>
        </div>
        <div class="fa-ratio-bar-wrap">
          <div class="fa-ratio-track">
            <div class="fa-ratio-dom" style="width:${kpi.domesticPct.toFixed(1)}%"></div>
            <div class="fa-ratio-intl" style="width:${kpi.intlPct.toFixed(1)}%"></div>
          </div>
          <div class="fa-ratio-legend fa-num">
            <span><i class="fa-dot" style="background:var(--fa-accent)"></i>中国内地：<strong>${kpi.domesticCount}</strong> 次 (${kpi.domesticPct.toFixed(1)}%) · ${fmtNum(kpi.domesticKm)} KM</span>
            <span><i class="fa-dot" style="background:var(--fa-gold)"></i>国际及港澳台：<strong>${kpi.intlCount}</strong> 次 (${kpi.intlPct.toFixed(1)}%) · ${fmtNum(kpi.intlKm)} KM</span>
          </div>
        </div>
      </div>

      <!-- 2. 年度飞行演变双轴图 -->
      <div class="fa-card">
        <div class="fa-card-head">
          <h3 class="fa-card-title">年度飞行演变双轴图</h3>
          <span class="fa-card-sub">柱状：年度航次 · 折线：年度里程（点击任意年份柱子联动筛选）</span>
        </div>
        ${renderAnnualDualChart(annualSeries)}
      </div>

      <!-- 3 & 4. 航司舰队排行 + 枢纽机场与高频航线 -->
      <div class="fa-grid-2">
        <div class="fa-card">
          <div class="fa-card-head">
            <h3 class="fa-card-title">航司舰队排行（${airlines.length} 家）</h3>
            <div class="fa-seg">
              <button class="${state.airlineSort === 'count' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setAirlineSort('count')">乘坐次数</button>
              <button class="${state.airlineSort === 'distance' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setAirlineSort('distance')">累计里程</button>
            </div>
          </div>
          <div class="fa-rank-list">
            ${displayAirlines.map((a, idx) => {
              const val = state.airlineSort === 'distance' ? a.distanceKm : a.count;
              const pct = Math.max(4, (val / maxAirlineMetric) * 100);
              const share = state.airlineSort === 'distance' ? a.shareKmPct : a.shareCountPct;
              return `
                <div class="fa-rank-row">
                  <span class="fa-rank-idx">#${idx + 1}</span>
                  <span class="fa-rank-name" title="${esc(a.airline)}">${esc(a.airline)}</span>
                  <div class="fa-bar-track"><div class="fa-bar-fill ${state.airlineSort === 'distance' ? 'gold' : ''}" style="width:${pct.toFixed(1)}%"></div></div>
                  <span class="fa-rank-val">${state.airlineSort === 'distance' ? `${fmtNum(a.distanceKm)} km` : `${a.count}次 · ${share.toFixed(1)}%`}</span>
                </div>`;
            }).join('')}
          </div>
          ${sortedAirlines.length > 10 ? `
            <div style="margin-top:10px;text-align:center;">
              <button class="fa-btn sm" onclick="window.FinHubFlightArchive.toggleAllAirlines()">
                ${state.showAllAirlines ? '收起航司榜单' : `展开全部 ${sortedAirlines.length} 家航司`}
              </button>
            </div>` : ''}
        </div>

        <div class="fa-card">
          <div class="fa-card-head">
            <h3 class="fa-card-title">枢纽机场热力榜 & 高频航线</h3>
            <span class="fa-card-sub">点击机场查看起降明细</span>
          </div>
          <div class="fa-rank-list" style="margin-bottom:14px;">
            ${topAirports.map((ap, idx) => {
              const pct = Math.max(5, (ap.total / maxApTotal) * 100);
              return `
                <div class="fa-rank-row clickable" onclick="window.FinHubFlightArchive.openAirportDrawer('${esc(ap.key)}')">
                  <span class="fa-rank-idx">#${idx + 1}</span>
                  <span class="fa-rank-name">${esc(ap.iata)} ${esc(ap.name)}${ap.retired ? ' [绝版]' : ''}</span>
                  <div class="fa-bar-track"><div class="fa-bar-fill gold" style="width:${pct.toFixed(1)}%"></div></div>
                  <span class="fa-rank-val">${ap.total} 起降</span>
                </div>`;
            }).join('')}
          </div>
          <div class="fa-card-sub" style="font-weight:700;margin-bottom:8px;color:var(--fa-ink);">往返合并 Top 10 高频航线</div>
          <div class="fa-routes-grid">
            ${topRoutes.map((r) => `
              <div class="fa-route-card">
                <div>
                  <div class="fa-route-pair">${esc(r.a.city || r.a.name)} ↔ ${esc(r.b.city || r.b.name)}</div>
                  <div class="fa-route-meta fa-num">${esc(r.a.iata)}-${esc(r.b.iata)} · 单程 ${fmtNum(r.distanceKm)} km</div>
                </div>
                <span class="fa-route-cnt fa-num">${r.count} 次</span>
              </div>`).join('')}
          </div>
          ${retiredAirports.length > 0 ? `
            <div class="fa-retired-strip">
              <div class="fa-retired-title">历史绝版机场徽章（已点亮 ${retiredAirports.length} 座已停用民航机场）</div>
              <div class="fa-retired-badges">
                ${retiredAirports.map((ap) => `
                  <button class="fa-retired-badge" onclick="window.FinHubFlightArchive.openAirportDrawer('${esc(ap.key)}')">
                    <span>${esc(ap.iata)} ${esc(ap.name)}</span>
                    <span class="tag">已停用</span>
                    <span class="fa-num" style="color:var(--fa-muted);font-size:11px;">${ap.total}次 · 首访 ${esc(ap.firstVisit)}</span>
                  </button>`).join('')}
              </div>
            </div>` : ''}
        </div>
      </div>

      <!-- 5 & 6. 地理版图下钻清单 + 飞行习惯与极值档案 -->
      <div class="fa-grid-2">
        <div class="fa-card">
          <div class="fa-card-head">
            <h3 class="fa-card-title">地理版图四级下钻清单</h3>
            <span class="fa-card-sub">大洲 → 国家/地区 → 城市 → 机场（首访日期与累计起降）</span>
          </div>
          <div class="fa-geo-tree">
            ${geoTree.map((cont, ci) => `
              <details class="fa-geo-details" ${ci === 0 ? 'open' : ''}>
                <summary>
                  <span>${esc(cont.name)}（${cont.regions.length} 国/地区）</span>
                  <span class="fa-num" style="color:var(--fa-accent);">${cont.total} 起降</span>
                </summary>
                <div class="fa-geo-children">
                  ${cont.regions.map((reg) => `
                    <details class="fa-geo-details" style="background:var(--fa-surface);">
                      <summary style="font-size:12.5px;">
                        <span>${esc(reg.name)}（${reg.cities.length} 城）</span>
                        <span class="fa-num" style="color:var(--fa-sub);">${reg.total} 起降</span>
                      </summary>
                      <div class="fa-geo-children">
                        ${reg.cities.map((ct) => ct.airports.map((ap) => `
                          <div class="fa-geo-ap-row" onclick="window.FinHubFlightArchive.openAirportDrawer('${esc(ap.key)}')">
                            <span><strong>${esc(ap.iata)}</strong> ${esc(ct.name)} · ${esc(ap.name)}${ap.retired ? ' <span class="fa-pill red">绝版</span>' : ''}</span>
                            <span class="fa-num" style="color:var(--fa-muted);">首访 ${esc(ap.firstVisit || '—')} · <strong>${ap.total}</strong> 次</span>
                          </div>`).join('')).join('')}
                      </div>
                    </details>`).join('')}
                </div>
              </details>`).join('')}
          </div>
        </div>

        <div class="fa-card">
          <div class="fa-card-head">
            <h3 class="fa-card-title">飞行习惯与极值档案</h3>
            <span class="fa-card-sub">季节分布 · 起飞时段 · 个人飞行极值</span>
          </div>
          <div class="fa-month-grid">
            ${habits.monthly.map((m) => {
              const hPct = m.count ? Math.max(10, (m.count / maxMonthCnt) * 78) : 4;
              return `
                <div class="fa-month-col" title="${m.month}月：${m.count}次 · ${fmtNum(m.distanceKm)} KM">
                  <span class="fa-num" style="font-size:10px;color:var(--fa-sub);">${m.count || ''}</span>
                  <div class="fa-month-bar" style="height:${hPct.toFixed(0)}%;opacity:${m.count ? (0.35 + 0.65 * (m.count / maxMonthCnt)).toFixed(2) : '0.15'}"></div>
                  <span class="fa-month-lbl">${m.month}月</span>
                </div>`;
            }).join('')}
          </div>
          <div class="fa-tod-grid">
            <div class="fa-tod-box"><div class="fa-extreme-k">上午 06–12</div><div class="fa-extreme-v fa-num">${habits.timeOfDay.morning} 次</div></div>
            <div class="fa-tod-box"><div class="fa-extreme-k">下午 12–18</div><div class="fa-extreme-v fa-num">${habits.timeOfDay.afternoon} 次</div></div>
            <div class="fa-tod-box"><div class="fa-extreme-k">晚间 18–23</div><div class="fa-extreme-v fa-num">${habits.timeOfDay.evening} 次</div></div>
            <div class="fa-tod-box"><div class="fa-extreme-k">深夜红眼 23–06</div><div class="fa-extreme-v fa-num">${habits.timeOfDay.redeye} 次</div></div>
          </div>
          <div class="fa-extremes-grid">
            <div class="fa-extreme-card">
              <div class="fa-extreme-k">最长直飞航段</div>
              <div class="fa-extreme-v fa-num">${ex.longestFlight ? `${fmtNum(ex.longestFlight.distanceKm)} KM` : '—'}</div>
              <div class="fa-extreme-s">${ex.longestFlight ? `${esc(ex.longestFlight.departure.name)} → ${esc(ex.longestFlight.arrival.name)} (${esc(ex.longestFlight.date)})` : '暂无'}</div>
            </div>
            <div class="fa-extreme-card">
              <div class="fa-extreme-k">最短跳跃航段</div>
              <div class="fa-extreme-v fa-num">${ex.shortestFlight ? `${fmtNum(ex.shortestFlight.distanceKm)} KM` : '—'}</div>
              <div class="fa-extreme-s">${ex.shortestFlight ? `${esc(ex.shortestFlight.departure.name)} → ${esc(ex.shortestFlight.arrival.name)} (${esc(ex.shortestFlight.date)})` : '暂无'}</div>
            </div>
            <div class="fa-extreme-card">
              <div class="fa-extreme-k">最北 / 最南抵达航点</div>
              <div class="fa-extreme-v">${ex.northernmost ? `${esc(ex.northernmost.city)} (${ex.northernmost.lat.toFixed(1)}°N)` : '—'}</div>
              <div class="fa-extreme-s">最南：${ex.southernmost ? `${esc(ex.southernmost.city)} (${ex.southernmost.lat >= 0 ? `${ex.southernmost.lat.toFixed(1)}°N` : `${Math.abs(ex.southernmost.lat).toFixed(1)}°S`})` : '—'}</div>
            </div>
            <div class="fa-extreme-card">
              <div class="fa-extreme-k">最忙碌单月记录</div>
              <div class="fa-extreme-v fa-num">${ex.busiestMonth ? `${esc(ex.busiestMonth.ym)} · ${ex.busiestMonth.count} 次` : '—'}</div>
              <div class="fa-extreme-s fa-num">${ex.busiestMonth ? `当月飞行 ${fmtNum(ex.busiestMonth.distanceKm)} KM` : '暂无'}</div>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ---------- Rendering: 2D Magazine Poster Studio ----------
  function renderPoster2DView(analytics) {
    const engine = root.FinHubFlightPoster2D;
    const meta = engine.buildDynamicMeta(analytics, state.filters);
    const presets = engine.PRESETS;
    return `
      <div class="fa-card">
        <div class="fa-poster-layout">
          <div class="fa-poster-stage">
            <canvas id="fa-poster2d-canvas" class="fa-poster-canvas" width="1080" height="1440"></canvas>
          </div>
          <div style="display:flex;flex-direction:column;gap:14px;">
            <div>
              <h3 class="fa-card-title" style="font-size:17px;">2D 杂志海报工坊</h3>
              <p class="fa-card-sub" style="margin:4px 0 0;">当前实时绑定：<strong>${esc(meta.kmText)}</strong> · ${esc(meta.flightsLabel)} · ${esc(meta.airportsLabel)} · ${esc(meta.regionsLabel)}（切换顶部年份/范围筛选实时重绘）</p>
            </div>

            <div>
              <div style="font-size:12.5px;font-weight:700;margin-bottom:4px;">杂志视觉母题（5 套一键切换）</div>
              <div class="fa-preset-grid">
                ${presets.map((p) => `
                  <button class="fa-preset-btn ${state.posterPreset === p.id ? 'active' : ''}" onclick="window.FinHubFlightArchive.setPosterPreset('${p.id}')">
                    <span class="fa-preset-swatch" style="background:linear-gradient(135deg,${p.skyStops[0]},${p.skyStops[p.skyStops.length - 1]})"></span>
                    <span>${esc(p.name)}</span>
                  </button>`).join('')}
              </div>
            </div>

            <div style="padding:12px;border-radius:9px;background:var(--fa-surface-2);border:1px solid var(--fa-border);display:flex;flex-direction:column;gap:10px;">
              <div style="font-size:12.5px;font-weight:700;">自定义背景照片融合</div>
              <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
                <label class="fa-btn sm" style="cursor:pointer;">
                  上传航拍/旅拍背景图
                  <input type="file" accept="image/*" style="display:none" onchange="window.FinHubFlightArchive.handlePosterBgUpload(this.files)" />
                </label>
                ${state.customBgImage ? `<button class="fa-btn sm" onclick="window.FinHubFlightArchive.clearPosterBg()">恢复默认云海背景</button><span class="fa-card-sub">已加载：${esc(state.customBgName)}</span>` : '<span class="fa-card-sub">纯本地 Canvas 渲染，零上传零跨域风险</span>'}
              </div>
              <label class="fa-switch-label">
                <input type="checkbox" ${state.keepForegroundAircraft ? 'checked' : ''} onchange="window.FinHubFlightArchive.togglePosterForeground(this.checked)" />
                保留前景客机遮挡层次（翼梢穿越巨型里程数字）
              </label>
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding-top:6px;">
              <button class="fa-btn primary" onclick="window.FinHubFlightArchive.exportPoster2DPng()">导出 3:4 高清 PNG（1080×1440）</button>
              <span class="fa-card-sub">适配微信小绿书与朋友圈分享 · 洁净画面 · 底部克制落款 By DAVYLAB</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ---------- Rendering: 3D Layered Relief Flight Track Sandbox (V2) ----------
  function renderSandbox3DView() {
    const sb = state.sandbox;
    const isSmart = sb.viewMode !== 'global';
    return `
      <div class="fa-card" style="padding:0;overflow:hidden;">
        <div class="fa-sandbox-wrap" data-fa-sb-theme="${esc(state.theme)}">
          <canvas id="fa-sandbox3d-canvas" class="fa-sandbox-canvas"></canvas>
          <div id="fa-sandbox-tooltip" class="fa-sandbox-tooltip" hidden></div>
          ${sb.replayActive ? `
            <div class="fa-sandbox-replay-strip">
              <span style="font-size:11.5px;font-weight:700;white-space:nowrap;">时间回放</span>
              <input type="range" min="1" max="100" value="${Math.round(sb.replayProgress * 100)}" style="flex:1;accent-color:var(--fa-gold);" oninput="window.FinHubFlightArchive.seekReplay(this.value)" />
              <span id="fa-replay-date" class="fa-num" style="font-size:11.5px;font-weight:700;min-width:80px;text-align:right;">—</span>
            </div>` : ''}
          <div class="fa-sandbox-hud-float">
            <div class="fa-legend-pills">
              <span><i class="fa-dot fa-dot-intl"></i>国际及港澳</span>
              <span><i class="fa-dot fa-dot-dom"></i>中国内地</span>
              <span><i class="fa-dot fa-dot-hub"></i>枢纽节点</span>
            </div>
            <div class="fa-sandbox-actions">
              <button class="fa-hud-btn ${isSmart ? 'active' : ''}" onclick="window.FinHubFlightArchive.toggleSandboxViewMode()" title="在智能聚焦航区与全球全览之间切换">
                ${isSmart ? '智能聚焦' : '全球全览'}
              </button>
              ${!isSmart ? `
                <button class="fa-hud-btn ${sb.centerLon === 105 ? 'active' : ''}" onclick="window.FinHubFlightArchive.setSandboxCenter(105)">105°E</button>
                <button class="fa-hud-btn ${sb.centerLon === 0 ? 'active' : ''}" onclick="window.FinHubFlightArchive.setSandboxCenter(0)">0°</button>` : ''}
              <button class="fa-hud-btn ${sb.replayActive ? 'active' : ''}" onclick="window.FinHubFlightArchive.toggleReplay()">
                ${sb.replayActive ? '退出回放' : '时间轴回放'}
              </button>
              <button class="fa-hud-btn ${sb.animPlaying ? 'active' : ''}" onclick="window.FinHubFlightArchive.toggleSandboxPlay()">
                ${sb.animPlaying ? '暂停' : '播放'}
              </button>
              <button class="fa-hud-btn" onclick="window.FinHubFlightArchive.resetSandboxCamera()" title="重置水平端正视角">重置</button>
              <button class="fa-hud-btn" onclick="window.FinHubFlightArchive.exportSandboxPng()">导出静图 PNG</button>
              <button class="fa-hud-btn primary" ${sb.exportingVideo ? 'disabled' : ''} onclick="window.FinHubFlightArchive.exportSandboxVideo()">
                ${sb.exportingVideo ? '渲染中…' : '导出 8s 循环视频'}
              </button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  // ---------- Rendering: Unified Import Center Modal ----------
  function renderImportModal() {
    if (!state.importModalOpen) return '';
    const importer = root.FinHubFlightArchiveImporter;
    const store = root.FinHubFlightArchiveStore;
    const dictCount = store.getDictionaryCount();

    let tabBody = '';
    if (state.importTab === 'json') {
      tabBody = `
        <div class="fa-dropzone" onclick="document.getElementById('fa-json-file-input').click()"
             ondragover="event.preventDefault();this.classList.add('dragover')"
             ondragleave="this.classList.remove('dragover')"
             ondrop="event.preventDefault();this.classList.remove('dragover');window.FinHubFlightArchive.handleJsonFiles(event.dataTransfer.files)">
          <div style="font-size:15px;font-weight:800;margin-bottom:6px;">拖入或选择标准 JSON 导入包（davylab-flight-archive/1.0）</div>
          <div class="fa-card-sub">支持 <code>flight_archive_2016_2027_import.json</code> 等标准备份文件，秒级校验并进入核对抽屉</div>
          <input id="fa-json-file-input" type="file" accept=".json,application/json" style="display:none" onchange="window.FinHubFlightArchive.handleJsonFiles(this.files)" />
        </div>
      `;
    } else if (state.importTab === 'table') {
      const tp = state.tablePreview;
      tabBody = `
        <div class="fa-dropzone" onclick="document.getElementById('fa-table-file-input').click()"
             ondragover="event.preventDefault();this.classList.add('dragover')"
             ondragleave="this.classList.remove('dragover')"
             ondrop="event.preventDefault();this.classList.remove('dragover');window.FinHubFlightArchive.handleTableFiles(event.dataTransfer.files)">
          <div style="font-size:15px;font-weight:800;margin-bottom:6px;">拖入 CSV / TSV / Excel (.xlsx) 行程表格</div>
          <div class="fa-card-sub">自动识别 UTF-8 / UTF-8 BOM / GB18030 / GBK，兼容航旅纵横、飞常准、携程、TripIt，缺失里程自动按大圆公式补算</div>
          <input id="fa-table-file-input" type="file" accept=".csv,.tsv,.xlsx" style="display:none" onchange="window.FinHubFlightArchive.handleTableFiles(this.files)" />
        </div>
        ${tp ? `
          <div style="padding:12px;border-radius:9px;background:var(--fa-surface-2);border:1px solid var(--fa-border);display:flex;flex-direction:column;gap:10px;">
            <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
              <strong>已解析：${esc(tp.fileName)}（编码 ${esc(tp.encoding)} · ${tp.dataRows.length} 行）</strong>
              <button class="fa-btn sm primary" onclick="window.FinHubFlightArchive.confirmTableMapping()">进入导入前核对抽屉</button>
            </div>
            <div style="font-size:12px;color:var(--fa-muted);">可视化列字段映射（已自动识别，可手动微调）：</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(165px,1fr));gap:8px;">
              ${importer.STANDARD_FIELDS.map((sf) => `
                <label style="font-size:11.5px;display:flex;flex-direction:column;gap:3px;">
                  <span style="color:var(--fa-sub);font-weight:600;">${esc(sf.label)}</span>
                  <select class="fa-select" style="padding:5px 7px;font-size:12px;" onchange="window.FinHubFlightArchive.updateTableColumnMap('${sf.key}', this.value)">
                    <option value="-1">（忽略）</option>
                    ${tp.headers.map((h, ci) => `<option value="${ci}" ${tp.mapping[sf.key] === ci ? 'selected' : ''}>列 ${ci + 1}: ${esc(h)}</option>`).join('')}
                  </select>
                </label>`).join('')}
            </div>
          </div>` : ''}
      `;
    } else if (state.importTab === 'media') {
      tabBody = `
        <div class="fa-dropzone" onclick="document.getElementById('fa-media-file-input').click()"
             ondragover="event.preventDefault();this.classList.add('dragover')"
             ondragleave="this.classList.remove('dragover')"
             ondrop="event.preventDefault();this.classList.remove('dragover');window.FinHubFlightArchive.handleMediaFiles(event.dataTransfer.files)">
          <div style="font-size:14.5px;font-weight:800;margin-bottom:5px;">批量拖入航旅纵横长截图 / 电子客票 PDF / 登机牌照片</div>
          <div class="fa-card-sub">${state.mediaFiles.length ? `已选 ${state.mediaFiles.length} 个文件：${esc(state.mediaFiles.map((f) => f.name).join('、'))}` : '支持 PNG / JPG / WEBP / HEIC / PDF'}</div>
          <input id="fa-media-file-input" type="file" multiple accept="image/*,.pdf" style="display:none" onchange="window.FinHubFlightArchive.handleMediaFiles(this.files)" />
        </div>

        <div class="fa-grid-2">
          <div style="padding:12px;border-radius:9px;background:var(--fa-surface-2);border:1px solid var(--fa-border);display:flex;flex-direction:column;gap:8px;">
            <strong style="font-size:13px;">轨道 A：BYOK 多模态视觉自动解析</strong>
            <div style="display:flex;gap:6px;">
              <select class="fa-select" style="width:128px;" onchange="window.FinHubFlightArchive.updateByok('provider', this.value)">
                <option value="gemini" ${state.byokProvider === 'gemini' ? 'selected' : ''}>Gemini Vision</option>
                <option value="openai" ${state.byokProvider === 'openai' ? 'selected' : ''}>OpenAI 兼容</option>
              </select>
              <input class="fa-input" type="password" placeholder="自动复用 FinHub Key 或临时粘贴 API Key" value="${esc(state.byokApiKey)}" oninput="window.FinHubFlightArchive.updateByok('apiKey', this.value)" />
            </div>
            <button class="fa-btn sm primary" ${state.byokBusy ? 'disabled' : ''} onclick="window.FinHubFlightArchive.runByokExtract()">
              ${state.byokBusy ? '视觉模型解析中…' : '开始自动识别并进入核对抽屉'}
            </button>
          </div>

          <div style="padding:12px;border-radius:9px;background:var(--fa-surface-2);border:1px solid var(--fa-border);display:flex;flex-direction:column;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:13px;">轨道 B：免 Key 兜底模式</strong>
              <button class="fa-btn sm" onclick="window.FinHubFlightArchive.copyExtractPrompt()">一键复制标准化提取 Prompt</button>
            </div>
            <textarea class="fa-textarea" placeholder="将截图发给任意 AI 后，把返回的 JSON 粘贴在此处…" oninput="window.FinHubFlightArchive.updatePasteJson(this.value)">${esc(state.pasteJsonText)}</textarea>
            <button class="fa-btn sm primary" onclick="window.FinHubFlightArchive.parsePastedJson()">解析粘贴的 JSON 并进入核对</button>
          </div>
        </div>
      `;
    } else {
      const mf = state.manualForm;
      const depHits = mf.depQuery && !mf.depAirport ? store.searchAirports(mf.depQuery, 6) : [];
      const arrHits = mf.arrQuery && !mf.arrAirport ? store.searchAirports(mf.arrQuery, 6) : [];
      tabBody = `
        <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;">
          <label style="font-size:12px;display:flex;flex-direction:column;gap:4px;">
            <span>起飞日期 *</span>
            <input class="fa-input" type="date" value="${esc(mf.date)}" onchange="window.FinHubFlightArchive.updateManual('date', this.value)" />
          </label>
          <label style="font-size:12px;display:flex;flex-direction:column;gap:4px;">
            <span>航班号</span>
            <input class="fa-input" placeholder="如 MU551" value="${esc(mf.flightNo)}" oninput="window.FinHubFlightArchive.updateManual('flightNo', this.value)" />
          </label>
          <label style="font-size:12px;display:flex;flex-direction:column;gap:4px;">
            <span>航空公司（可留空自动推断）</span>
            <input class="fa-input" placeholder="如 东方航空" value="${esc(mf.airline)}" oninput="window.FinHubFlightArchive.updateManual('airline', this.value)" />
          </label>
        </div>
        <div class="fa-grid-2">
          <div>
            <label style="font-size:12px;display:flex;flex-direction:column;gap:4px;">
              <span>出发机场（支持中文/英文/IATA 模糊搜索）*</span>
              <input class="fa-input" placeholder="输入 浦东 / PVG / London…" value="${esc(mf.depAirport ? `${mf.depAirport.iata} ${mf.depAirport.name}` : mf.depQuery)}" oninput="window.FinHubFlightArchive.updateManualAirportQuery('dep', this.value)" />
            </label>
            ${depHits.length ? `<div class="fa-autocomplete-list">${depHits.map((a) => `<button class="fa-autocomplete-opt" onclick="window.FinHubFlightArchive.selectManualAirport('dep','${esc(a.iata)}','${esc(a.name)}')"><strong>${esc(a.iata)}</strong> ${esc(a.name)} · ${esc(a.city)} (${esc(a.region)})${a.retired ? ' [已停用]' : ''}</button>`).join('')}</div>` : ''}
          </div>
          <div>
            <label style="font-size:12px;display:flex;flex-direction:column;gap:4px;">
              <span>到达机场（支持中文/英文/IATA 模糊搜索）*</span>
              <input class="fa-input" placeholder="输入 希思罗 / LHR / Sydney…" value="${esc(mf.arrAirport ? `${mf.arrAirport.iata} ${mf.arrAirport.name}` : mf.arrQuery)}" oninput="window.FinHubFlightArchive.updateManualAirportQuery('arr', this.value)" />
            </label>
            ${arrHits.length ? `<div class="fa-autocomplete-list">${arrHits.map((a) => `<button class="fa-autocomplete-opt" onclick="window.FinHubFlightArchive.selectManualAirport('arr','${esc(a.iata)}','${esc(a.name)}')"><strong>${esc(a.iata)}</strong> ${esc(a.name)} · ${esc(a.city)} (${esc(a.region)})${a.retired ? ' [已停用]' : ''}</button>`).join('')}</div>` : ''}
          </div>
        </div>
        <div style="display:flex;justify-content:flex-end;">
          <button class="fa-btn primary" onclick="window.FinHubFlightArchive.submitManualFlight()">校验并进入核对抽屉</button>
        </div>
      `;
    }

    return `
      <div class="fa-modal-backdrop" onclick="if(event.target===this) window.FinHubFlightArchive.closeImportModal()">
        <div class="fa-modal">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <h3 style="margin:0;font-size:17px;">导入我的飞行数据中心</h3>
              <div class="fa-card-sub">纯本地浏览器存储，绝不上传服务端 · 内置 ${fmtNum(dictCount)} 座离线全球机场字典</div>
            </div>
            <button class="fa-btn sm" onclick="window.FinHubFlightArchive.closeImportModal()">关闭</button>
          </div>
          <div class="fa-view-tabs" style="align-self:flex-start;flex-wrap:wrap;">
            <button class="fa-view-tab ${state.importTab === 'json' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setImportTab('json')">标准 JSON 导入</button>
            <button class="fa-view-tab ${state.importTab === 'table' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setImportTab('table')">表格 CSV / XLSX</button>
            <button class="fa-view-tab ${state.importTab === 'media' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setImportTab('media')">图片 / PDF 提取</button>
            <button class="fa-view-tab ${state.importTab === 'manual' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setImportTab('manual')">手动极速补录</button>
          </div>
          ${tabBody}
        </div>
      </div>
    `;
  }

  // ---------- Rendering: Mandatory Review Drawer ----------
  function renderReviewDrawer() {
    const batch = state.reviewBatch;
    if (!batch) return '';

    const items = batch.items || [];
    const shown = state.reviewFilter === 'issues'
      ? items.filter((it) => it.level !== 'green')
      : items;
    // Sort issues to the top so red/yellow rows are immediately visible
    const ordered = shown.slice().sort((a, b) => {
      const rank = { red: 0, yellow: 1, green: 2 };
      return rank[a.level] - rank[b.level];
    });
    const cap = ordered.slice(0, 80);

    return `
      <div class="fa-drawer-backdrop" onclick="if(event.target===this) window.FinHubFlightArchive.closeReviewDrawer()">
        <div class="fa-drawer">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
            <div>
              <h3 style="margin:0;font-size:17px;">导入前核对抽屉（Mandatory Review Gate）</h3>
              <div class="fa-card-sub">来源：${esc(batch.source)} · 共 ${batch.total} 条（已勾选写入 ${batch.includedCount} 条）</div>
            </div>
            <button class="fa-btn sm" onclick="window.FinHubFlightArchive.closeReviewDrawer()">取消</button>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <span class="fa-pill green fa-num">绿色完整 ${batch.green}</span>
            <span class="fa-pill yellow fa-num">黄色补算/待确认 ${batch.yellow}</span>
            <span class="fa-pill red fa-num">红色残缺 ${batch.red}</span>
            ${batch.duplicates > 0 ? `<span class="fa-pill yellow fa-num">检测到重复 ${batch.duplicates}</span>` : ''}
            <div style="margin-left:auto;display:flex;gap:6px;">
              <button class="fa-btn sm ${state.reviewFilter === 'all' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setReviewFilter('all')">全部</button>
              <button class="fa-btn sm ${state.reviewFilter === 'issues' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setReviewFilter('issues')">仅看黄/红项 (${batch.yellow + batch.red})</button>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;padding:10px 12px;border-radius:8px;background:var(--fa-surface-2);border:1px solid var(--fa-border);font-size:12.5px;">
            <label>写入方式：
              <select class="fa-select" style="width:auto;display:inline-block;padding:4px 8px;" onchange="window.FinHubFlightArchive.setReviewOption('writeMode', this.value)">
                <option value="replace" ${state.reviewWriteMode === 'replace' ? 'selected' : ''}>替换当前本地库（推荐导入完整包）</option>
                <option value="merge" ${state.reviewWriteMode === 'merge' ? 'selected' : ''}>合并追加至现有本地库</option>
              </select>
            </label>
            ${state.reviewWriteMode === 'merge' ? `
              <label>重复处理：
                <select class="fa-select" style="width:auto;display:inline-block;padding:4px 8px;" onchange="window.FinHubFlightArchive.setReviewOption('dedupPolicy', this.value)">
                  <option value="skip" ${state.reviewDedupPolicy === 'skip' ? 'selected' : ''}>跳过重复</option>
                  <option value="overwrite" ${state.reviewDedupPolicy === 'overwrite' ? 'selected' : ''}>覆盖更新</option>
                </select>
              </label>` : ''}
          </div>

          <div style="display:flex;flex-direction:column;gap:8px;flex:1;overflow-y:auto;">
            ${cap.map((it) => {
              const r = it.record;
              const depTxt = r.departure ? `${r.departure.iata} ${r.departure.name}` : '【缺失出发机场】';
              const arrTxt = r.arrival ? `${r.arrival.iata} ${r.arrival.name}` : '【缺失到达机场】';
              return `
                <div class="fa-review-item ${it.level}">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                    <label style="display:flex;align-items:center;gap:7px;font-weight:700;font-size:13px;cursor:pointer;">
                      <input type="checkbox" ${it.included ? 'checked' : ''} onchange="window.FinHubFlightArchive.toggleReviewItem('${it.reviewId}', this.checked)" />
                      <span class="fa-num">${esc(r.date || '无日期')}</span>
                      <span>${esc(r.flightNo || '无航班号')}</span>
                      <span style="color:var(--fa-sub);font-weight:600;">${esc(r.airline)}</span>
                    </label>
                    <span class="fa-pill ${it.level}">${it.level === 'green' ? '完整' : (it.level === 'yellow' ? '自动补算/需确认' : '残缺待补全')}</span>
                  </div>
                  <div style="font-size:12.5px;display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;">
                    <span>${esc(depTxt)} → ${esc(arrTxt)}</span>
                    <span class="fa-num" style="color:var(--fa-muted);">${r.distanceKm ? `${fmtNum(r.distanceKm)} km` : '里程待定'} · ${r.status === 'upcoming' ? '待出行' : '已结束'}</span>
                  </div>
                  ${it.errors.length ? `<div style="font-size:11.5px;color:var(--fa-red);font-weight:600;">异常：${esc(it.errors.join('；'))}</div>` : ''}
                  ${it.warnings.length ? `<div style="font-size:11.5px;color:var(--fa-amber);">提示：${esc(it.warnings.join('；'))}</div>` : ''}
                  ${(!r.departure || !r.arrival) ? `
                    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-top:4px;">
                      <span style="font-size:11.5px;font-weight:700;">行内快速补全${!r.arrival ? '到达' : '出发'}机场：</span>
                      <input class="fa-input" style="max-width:240px;padding:5px 8px;font-size:12px;" placeholder="输入三字码或机场名（如 HGH / 杭州）"
                             oninput="window.FinHubFlightArchive.searchReviewInlineAirport('${it.reviewId}','${!r.arrival ? 'arrival' : 'departure'}', this.value)" />
                      <div id="fa-inline-hits-${it.reviewId}" style="width:100%;"></div>
                    </div>` : ''}
                </div>`;
            }).join('')}
            ${ordered.length > cap.length ? `<div class="fa-card-sub" style="text-align:center;padding:6px;">为保证流畅渲染，列表优先置顶问题行并预览前 ${cap.length} 条；点击下方按钮将完整写入全部 ${batch.includedCount} 条勾选记录。</div>` : ''}
          </div>

          <div style="display:flex;justify-content:flex-end;gap:10px;padding-top:10px;border-top:1px solid var(--fa-border);">
            <button class="fa-btn" onclick="window.FinHubFlightArchive.closeReviewDrawer()">取消</button>
            <button class="fa-btn primary" onclick="window.FinHubFlightArchive.confirmReviewCommit()">确认写入本地库（${batch.includedCount} 条）</button>
          </div>
        </div>
      </div>
    `;
  }

  // ---------- Rendering: Airport Click History Drawer ----------
  function renderAirportDrawer(analytics) {
    if (!state.airportDrawerKey) return '';
    const ap = analytics.airports.find((a) => a.key === state.airportDrawerKey);
    if (!ap) return '';
    const store = root.FinHubFlightArchiveStore;
    const flights = store.getFlightsForAirport(analytics.filteredFlights, ap.key);

    return `
      <div class="fa-drawer-backdrop" onclick="if(event.target===this) window.FinHubFlightArchive.closeAirportDrawer()">
        <div class="fa-drawer" style="width:min(540px,95vw);">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <div>
              <h3 style="margin:0;font-size:17px;">${esc(ap.iata)} · ${esc(ap.name)}${ap.retired ? ' <span class="fa-pill red">已停用绝版机场</span>' : ''}</h3>
              <div class="fa-card-sub">${esc(ap.continent)} / ${esc(ap.region)} / ${esc(ap.city)} · 累计 ${ap.total} 次起降（首访 ${esc(ap.firstVisit || '—')}）</div>
            </div>
            <button class="fa-btn sm" onclick="window.FinHubFlightArchive.closeAirportDrawer()">关闭</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;overflow-y:auto;">
            ${flights.map((f) => `
              <div class="fa-route-card" style="flex-direction:column;align-items:stretch;">
                <div style="display:flex;justify-content:space-between;font-weight:700;font-size:13px;">
                  <span class="fa-num">${esc(f.date)} · ${esc(f.flightNo || '—')} (${esc(f.airline)})</span>
                  <span class="fa-num" style="color:var(--fa-accent);">${f.distanceKm ? `${fmtNum(f.distanceKm)} km` : '—'}</span>
                </div>
                <div style="font-size:12px;color:var(--fa-sub);margin-top:3px;">
                  ${esc(f.departure ? `${f.departure.iata} ${f.departure.name}` : '未知')} → ${esc(f.arrival ? `${f.arrival.iata} ${f.arrival.name}` : '未知')}
                  ${f.depTime ? ` · ${esc(f.depTime)}${f.arrTime ? `–${esc(f.arrTime)}` : ''}` : ''}
                  ${f.status === 'upcoming' ? ' · <span class="fa-pill yellow">待出行</span>' : ''}
                </div>
              </div>`).join('')}
          </div>
        </div>
      </div>
    `;
  }

  // ---------- Main Render ----------
  function render() {
    const mount = document.getElementById('fa-app-root');
    if (!mount) return;
    stopSandboxLoop();

    const store = root.FinHubFlightArchiveStore;
    const allFlights = getActiveFlights();
    const availableYears = store.getAvailableYears(allFlights, state.filters.includeUpcoming);
    const analytics = getAnalytics();
    const hasPersonal = Boolean(state.personalArchive && state.personalArchive.flights && state.personalArchive.flights.length);

    mount.innerHTML = `
      <div class="fa-root" data-fa-theme="${state.theme}">
        <!-- Top Privacy & Mode Bar -->
        <div class="fa-topbar">
          <div class="fa-status-left">
            <span class="fa-mode-badge ${state.mode}">
              ${state.mode === 'personal' ? '我的数据（本地存储）' : '演示数据（6 条匿名示例）'}
            </span>
            <span class="fa-privacy-note">
              ${state.mode === 'personal' ? `已载入 ${allFlights.length} 条本地行程 · 仅保存在当前浏览器 IndexedDB，绝不上传服务端` : '零配置体验统计、2D 海报与 3D 沙盘 · 导入个人数据仅存于本机'}
            </span>
          </div>
          <div class="fa-topbar-actions">
            <button class="fa-btn primary" onclick="window.FinHubFlightArchive.openImportModal()">导入我的数据</button>
            ${hasPersonal ? `
              <button class="fa-btn" onclick="window.FinHubFlightArchive.toggleDataMode()">
                ${state.mode === 'personal' ? '切换演示数据' : '切换我的数据'}
              </button>
              <button class="fa-btn" onclick="window.FinHubFlightArchive.exportPersonalJson()">导出 JSON 备份</button>
              <button class="fa-btn danger" onclick="window.FinHubFlightArchive.clearPersonalData()">清空个人数据</button>
            ` : ''}
            <button class="fa-btn sm" onclick="window.FinHubFlightArchive.toggleTheme()">
              ${state.theme === 'dark' ? 'Editorial Light' : 'Obsidian Dark Pro'}
            </button>
          </div>
        </div>

        <div id="fa-toast-banner" style="display:${state.toastMsg ? 'block' : 'none'};padding:9px 14px;border-radius:8px;background:var(--fa-accent-soft);color:var(--fa-accent);font-size:12.5px;font-weight:700;border:1px solid var(--fa-accent);">
          ${esc(state.toastMsg)}
        </div>

        <!-- Global Filter & View Switcher Console -->
        <div class="fa-console">
          <div class="fa-console-row">
            <div class="fa-view-tabs">
              <button class="fa-view-tab ${state.activeView === 'overview' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setView('overview')">数据总览</button>
              <button class="fa-view-tab ${state.activeView === 'poster2d' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setView('poster2d')">2D 杂志海报</button>
              <button class="fa-view-tab ${state.activeView === 'sandbox3d' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setView('sandbox3d')">3D 立体航迹沙盘</button>
            </div>
            <div class="fa-filter-controls">
              <label class="fa-switch-label">
                <input type="checkbox" ${state.filters.includeUpcoming ? 'checked' : ''} onchange="window.FinHubFlightArchive.toggleUpcoming(this.checked)" />
                包含待出行
              </label>
              <div class="fa-seg">
                <button class="${state.filters.scope === 'all' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setScope('all')">全部</button>
                <button class="${state.filters.scope === 'domestic' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setScope('domestic')">中国内地</button>
                <button class="${state.filters.scope === 'international_hmt' ? 'active' : ''}" onclick="window.FinHubFlightArchive.setScope('international_hmt')">国际及港澳</button>
              </div>
            </div>
          </div>

          <div class="fa-year-strip">
            <button class="fa-year-pill ${state.filters.years.length === 0 ? 'active' : ''}" onclick="window.FinHubFlightArchive.clearYears()">全部年份</button>
            ${availableYears.map((y) => `
              <button class="fa-year-pill ${state.filters.years.includes(y) ? 'active' : ''}" onclick="window.FinHubFlightArchive.toggleYear(${y})">${y}</button>
            `).join('')}
            <label class="fa-switch-label" style="margin-left:auto;font-size:11.5px;">
              <input type="checkbox" ${state.filters.multiYear ? 'checked' : ''} onchange="window.FinHubFlightArchive.toggleMultiYear(this.checked)" />
              多选年份对比
            </label>
          </div>
        </div>

        <!-- Active View Content -->
        ${state.activeView === 'overview' ? renderOverview(analytics) : ''}
        ${state.activeView === 'poster2d' ? renderPoster2DView(analytics) : ''}
        ${state.activeView === 'sandbox3d' ? renderSandbox3DView(analytics) : ''}

        <!-- Modals & Drawers -->
        ${renderImportModal()}
        ${renderReviewDrawer()}
        ${renderAirportDrawer(analytics)}
      </div>
    `;

    // Post-render canvas hydration
    if (state.activeView === 'poster2d') {
      paintPoster2D(analytics);
    } else if (state.activeView === 'sandbox3d') {
      bindSandboxEvents(analytics);
      startSandboxLoop();
    }
  }

  function paintPoster2D(analytics) {
    const canvas = document.getElementById('fa-poster2d-canvas');
    if (!canvas || !root.FinHubFlightPoster2D) return;
    root.FinHubFlightPoster2D.renderPoster(canvas, analytics || getAnalytics(), {
      presetId: state.posterPreset,
      filters: state.filters,
      customBgImage: state.customBgImage,
      keepForegroundAircraft: state.keepForegroundAircraft,
      onAssetReady: () => {
        if (state.activeView === 'poster2d') paintPoster2D();
      }
    });
  }

  function stopSandboxLoop() {
    if (state.sandbox.rafId) {
      cancelAnimationFrame(state.sandbox.rafId);
      state.sandbox.rafId = 0;
    }
    if (state.sandbox.rebakeTimer) {
      clearTimeout(state.sandbox.rebakeTimer);
      state.sandbox.rebakeTimer = 0;
    }
    if (state.sandbox.visObs) {
      state.sandbox.visObs.disconnect();
      state.sandbox.visObs = null;
    }
    if (state.sandbox.resizeObs) {
      state.sandbox.resizeObs.disconnect();
      state.sandbox.resizeObs = null;
    }
  }

  function scheduleSandboxRebake() {
    if (state.sandbox.rebakeTimer) clearTimeout(state.sandbox.rebakeTimer);
    state.sandbox.rebakeTimer = setTimeout(() => {
      state.sandbox.rebakeTimer = 0;
      const canvas = document.getElementById('fa-sandbox3d-canvas');
      if (canvas) canvas.style.transform = '';
      state.sandbox.previewScale = 1;
      if (state.activeView === 'sandbox3d') paintSandboxFrame();
    }, 120);
  }

  function startSandboxLoop() {
    stopSandboxLoop();
    const canvas = document.getElementById('fa-sandbox3d-canvas');
    if (!canvas || !root.FinHubFlightSandbox3D) return;

    const initRect = canvas.getBoundingClientRect();
    state.sandbox.cachedW = Math.max(320, Math.round(initRect.width || 960));
    state.sandbox.cachedH = Math.max(320, Math.round(initRect.height || 540));
    if (typeof ResizeObserver === 'function') {
      state.sandbox.resizeObs = new ResizeObserver((entries) => {
        if (entries && entries[0] && entries[0].contentRect) {
          const cr = entries[0].contentRect;
          if (cr.width > 0) state.sandbox.cachedW = Math.max(320, Math.round(cr.width));
          if (cr.height > 0) state.sandbox.cachedH = Math.max(320, Math.round(cr.height));
          scheduleSandboxRebake();
        }
      });
      state.sandbox.resizeObs.observe(canvas);
    }

    const geo = root.FinHubWorldGeo;
    if (geo && typeof geo.ensureLoaded === 'function' && !geo.isLoaded()) {
      geo.ensureLoaded().then(() => {
        if (state.activeView === 'sandbox3d') paintSandboxFrame();
      });
    }

    state.sandbox.lastTs = performance.now();
    // 60fps dynamic layer loop (Layer 1 & 2 are offscreen-baked; per-frame cost < 1.5ms)
    function tick(now) {
      if (state.activeView !== 'sandbox3d') { stopSandboxLoop(); return; }
      if (!state.sandbox.animPlaying && !state.sandbox.replayActive) {
        state.sandbox.rafId = 0;
        return;
      }
      if (state.sandbox.visObs && !state.sandbox.visObs.isVisible()) {
        state.sandbox.rafId = 0;
        return;
      }
      if (state.sandbox.dragging) {
        // Pause canvas re-baking during drag for silky CSS transform feedback
        state.sandbox.lastTs = now;
        state.sandbox.rafId = requestAnimationFrame(tick);
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - state.sandbox.lastTs) / 1000));
      state.sandbox.lastTs = now;
      if (state.sandbox.animPlaying) {
        state.sandbox.tNorm = (state.sandbox.tNorm + dt / 8.0) % 1;
      }
      if (state.sandbox.replayActive) {
        state.sandbox.replayProgress += dt * 0.14;
        if (state.sandbox.replayProgress > 1) state.sandbox.replayProgress = 0.02;
      }
      paintSandboxFrame();
      state.sandbox.rafId = requestAnimationFrame(tick);
    }
    if (root.FinHubPerf && typeof root.FinHubPerf.observeVisibility === 'function') {
      state.sandbox.visObs = root.FinHubPerf.observeVisibility(canvas, (vis) => {
        if (vis && state.activeView === 'sandbox3d' && (state.sandbox.animPlaying || state.sandbox.replayActive) && !state.sandbox.rafId) {
          state.sandbox.lastTs = performance.now();
          state.sandbox.rafId = requestAnimationFrame(tick);
        } else if (!vis && state.sandbox.rafId) {
          cancelAnimationFrame(state.sandbox.rafId);
          state.sandbox.rafId = 0;
        }
      });
    }
    paintSandboxFrame();
    if ((state.sandbox.animPlaying || state.sandbox.replayActive) && (!state.sandbox.visObs || state.sandbox.visObs.isVisible())) {
      state.sandbox.rafId = requestAnimationFrame(tick);
    }
  }

  function paintSandboxFrame() {
    const canvas = document.getElementById('fa-sandbox3d-canvas');
    if (!canvas || !root.FinHubFlightSandbox3D) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = state.sandbox.cachedW || 960;
    const H = state.sandbox.cachedH || 540;
    if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const res = root.FinHubFlightSandbox3D.drawScene(ctx, W, H, getAnalytics(), {
      theme: state.theme,
      viewMode: state.sandbox.viewMode,
      centerLon: state.sandbox.centerLon,
      camera: state.sandbox.camera,
      tNorm: state.sandbox.tNorm,
      replayActive: state.sandbox.replayActive,
      replayProgress: state.sandbox.replayProgress,
      exportMode: false,
      useCache: true,
      dpr
    });
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    state.sandbox.hitPins = res.hitPins || [];
    if (state.sandbox.replayActive && res.replayDateLabel) {
      const lbl = document.getElementById('fa-replay-date');
      if (lbl) lbl.textContent = res.replayDateLabel;
    }
  }

  function hideSandboxTooltip() {
    const tip = document.getElementById('fa-sandbox-tooltip');
    if (tip) tip.hidden = true;
  }

  function bindSandboxEvents() {
    const canvas = document.getElementById('fa-sandbox3d-canvas');
    if (!canvas) return;
    let moved = false;

    canvas.onpointerdown = (e) => {
      state.sandbox.dragging = true;
      moved = false;
      hideSandboxTooltip();
      state.sandbox.dragStartX = e.clientX;
      state.sandbox.dragStartY = e.clientY;
      state.sandbox.startYaw = state.sandbox.camera.yaw;
      state.sandbox.startPitch = state.sandbox.camera.pitch;
      if (state.sandbox.rebakeTimer) {
        clearTimeout(state.sandbox.rebakeTimer);
        state.sandbox.rebakeTimer = 0;
      }
      canvas.setPointerCapture(e.pointerId);
    };
    canvas.onpointermove = (e) => {
      if (state.sandbox.dragging) {
        const dx = e.clientX - state.sandbox.dragStartX;
        const dy = e.clientY - state.sandbox.dragStartY;
        if (Math.hypot(dx, dy) > 4) moved = true;
        const nextYaw = Math.max(-28, Math.min(28, state.sandbox.startYaw + dx * 0.12));
        const nextPitch = Math.max(32, Math.min(56, state.sandbox.startPitch + dy * 0.10));
        state.sandbox.camera.yaw = nextYaw;
        state.sandbox.camera.pitch = nextPitch;
        // Zero-bake instant CSS transform preview while dragging
        const dYaw = (nextYaw - state.sandbox.startYaw) * 0.45;
        const dPitch = (state.sandbox.startPitch - nextPitch) * 0.45;
        canvas.style.transform = `perspective(1200px) rotateY(${dYaw.toFixed(2)}deg) rotateX(${dPitch.toFixed(2)}deg) scale(${state.sandbox.previewScale.toFixed(3)})`;
        return;
      }
      // Hover airport pin tooltip
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const hit = (state.sandbox.hitPins || []).find((p) => Math.hypot(p.x - x, p.y - y) <= p.r + 3);
      const tip = document.getElementById('fa-sandbox-tooltip');
      if (hit && hit.airport && tip) {
        const ap = hit.airport;
        canvas.style.cursor = 'pointer';
        tip.innerHTML = `<strong>${esc(ap.city || ap.name || ap.iata)} · ${esc(ap.iata)}</strong><span>${ap.visits || ap.count || 0} 次起降 · 点击查看明细</span>`;
        tip.style.left = `${Math.min(Math.max(12, x + 12), Math.max(12, rect.width - 190))}px`;
        tip.style.top = `${Math.max(12, y - 44)}px`;
        tip.hidden = false;
      } else {
        canvas.style.cursor = 'grab';
        hideSandboxTooltip();
      }
    };
    canvas.onpointerleave = () => hideSandboxTooltip();
    canvas.onpointerup = (e) => {
      if (!state.sandbox.dragging) return;
      state.sandbox.dragging = false;
      if (!moved) {
        const rect = canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const hit = (state.sandbox.hitPins || []).find((p) => Math.hypot(p.x - x, p.y - y) <= p.r + 3);
        if (hit && hit.airport) {
          state.airportDrawerKey = hit.airport.key;
          render();
          return;
        }
      }
      // Debounce high-DPI re-bake 120ms after release
      scheduleSandboxRebake();
    };
    canvas.onwheel = (e) => {
      e.preventDefault();
      hideSandboxTooltip();
      const prevZoom = state.sandbox.camera.zoom || 1;
      const delta = e.deltaY > 0 ? -0.09 : 0.09;
      const nextZoom = Math.max(0.78, Math.min(2.2, prevZoom + delta));
      state.sandbox.camera.zoom = nextZoom;
      state.sandbox.previewScale = Math.max(0.85, Math.min(1.22, state.sandbox.previewScale * (nextZoom / prevZoom)));
      canvas.style.transform = `scale(${state.sandbox.previewScale.toFixed(3)})`;
      scheduleSandboxRebake();
    };
  }

  // ---------- Public Actions ----------
  async function init() {
    const store = root.FinHubFlightArchiveStore;
    if (!store) return;

    if (!state.themeOverride) {
      state.theme = detectHostTheme();
    }
    if (!themeObserver && typeof MutationObserver !== 'undefined' && document.body) {
      themeObserver = new MutationObserver(() => {
        const next = detectHostTheme();
        state.themeOverride = false;
        if (next !== state.theme) {
          state.theme = next;
          render();
        }
      });
      themeObserver.observe(document.body, { attributes: true, attributeFilter: ['data-theme'] });
    }

    if (!state.initialized) {
      state.initialized = true;
      await store.ensureDictionaryLoaded();
      const saved = await store.loadPersonalArchive();
      if (saved && Array.isArray(saved.flights) && saved.flights.length) {
        state.personalArchive = saved;
        state.mode = store.getSavedMode() === 'personal' ? 'personal' : 'demo';
      } else {
        state.mode = 'demo';
      }
      const detected = root.FinHubFlightArchiveImporter.detectExistingFinHubByokKey();
      state.byokProvider = detected.provider || 'gemini';
      state.byokApiKey = detected.apiKey || '';
    }
    render();
  }

  const api = {
    init,
    render,
    getState: () => state,
    setView(v) { state.activeView = v; render(); },
    toggleTheme() {
      state.themeOverride = true;
      state.theme = state.theme === 'dark' ? 'light' : 'dark';
      render();
    },
    toggleDataMode() {
      if (!state.personalArchive || !state.personalArchive.flights.length) return;
      state.mode = state.mode === 'personal' ? 'demo' : 'personal';
      root.FinHubFlightArchiveStore.setSavedMode(state.mode);
      state.filters.years = [];
      render();
    },
    async clearPersonalData() {
      await root.FinHubFlightArchiveStore.clearPersonalArchive();
      state.personalArchive = null;
      state.mode = 'demo';
      state.filters.years = [];
      showToast('已清空本地个人飞行数据，并切换回 6 条匿名演示数据');
      render();
    },
    exportPersonalJson() {
      const store = root.FinHubFlightArchiveStore;
      const flights = getActiveFlights();
      const jsonObj = store.buildStandardExportJson(flights, state.mode === 'personal' ? '我的飞行足迹本地备份' : '演示数据导出');
      const blob = new Blob([JSON.stringify(jsonObj, null, 2)], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.download = `flight-archive-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.href = url;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('已导出标准 davylab-flight-archive/1.0 JSON 备份');
    },
    clearYears() { state.filters.years = []; render(); },
    toggleMultiYear(checked) {
      state.filters.multiYear = Boolean(checked);
      if (!state.filters.multiYear && state.filters.years.length > 1) {
        state.filters.years = [state.filters.years[0]];
      }
      render();
    },
    toggleYear(y) {
      const yr = Number(y);
      if (state.filters.multiYear) {
        if (state.filters.years.includes(yr)) state.filters.years = state.filters.years.filter((v) => v !== yr);
        else state.filters.years = [...state.filters.years, yr];
      } else {
        state.filters.years = (state.filters.years.length === 1 && state.filters.years[0] === yr) ? [] : [yr];
      }
      render();
    },
    toggleUpcoming(checked) { state.filters.includeUpcoming = Boolean(checked); render(); },
    setScope(sc) { state.filters.scope = sc; render(); },
    setAirlineSort(s) { state.airlineSort = s; render(); },
    toggleAllAirlines() { state.showAllAirlines = !state.showAllAirlines; render(); },
    openAirportDrawer(key) { state.airportDrawerKey = key; render(); },
    closeAirportDrawer() { state.airportDrawerKey = null; render(); },

    // 2D Poster actions
    setPosterPreset(id) { state.posterPreset = id; render(); },
    togglePosterForeground(checked) { state.keepForegroundAircraft = Boolean(checked); paintPoster2D(); },
    handlePosterBgUpload(files) {
      if (!files || !files.length) return;
      const file = files[0];
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          state.customBgImage = img;
          state.customBgName = file.name;
          render();
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    },
    clearPosterBg() { state.customBgImage = null; state.customBgName = ''; render(); },
    async exportPoster2DPng() {
      await root.FinHubFlightPoster2D.exportPosterPng(getAnalytics(), {
        presetId: state.posterPreset,
        filters: state.filters,
        customBgImage: state.customBgImage,
        keepForegroundAircraft: state.keepForegroundAircraft
      });
      showToast('已导出 3:4 高清 2D 杂志海报 PNG（1080×1440）');
    },

    // 3D Sandbox actions (V2)
    toggleSandboxViewMode() {
      state.sandbox.viewMode = state.sandbox.viewMode === 'global' ? 'smart' : 'global';
      render();
    },
    setSandboxCenter(lon) {
      state.sandbox.viewMode = 'global';
      state.sandbox.centerLon = Number(lon);
      render();
    },
    toggleSandboxPlay() {
      state.sandbox.animPlaying = !state.sandbox.animPlaying;
      if (state.sandbox.animPlaying) startSandboxLoop();
      else if (state.sandbox.rafId) {
        cancelAnimationFrame(state.sandbox.rafId);
        state.sandbox.rafId = 0;
      }
      render();
    },
    resetSandboxCamera() {
      state.sandbox.camera = { yaw: 0, pitch: 40, zoom: 1.0 };
      const canvas = document.getElementById('fa-sandbox3d-canvas');
      if (canvas) canvas.style.transform = '';
      paintSandboxFrame();
    },
    toggleReplay() {
      state.sandbox.replayActive = !state.sandbox.replayActive;
      state.sandbox.replayProgress = state.sandbox.replayActive ? 0.05 : 1;
      render();
    },
    seekReplay(val) { state.sandbox.replayProgress = Math.max(0.01, Number(val) / 100); paintSandboxFrame(); },
    exportSandboxPng() {
      root.FinHubFlightSandbox3D.exportStaticPng(getAnalytics(), {
        theme: state.theme,
        viewMode: state.sandbox.viewMode,
        centerLon: state.sandbox.centerLon,
        camera: state.sandbox.camera,
        tNorm: state.sandbox.tNorm
      });
      showToast('已导出 3D 立体航迹沙盘高清静图 PNG');
    },
    async exportSandboxVideo() {
      const exporter = root.DAVYLABMediaExporter;
      if (!exporter || (typeof exporter.openExportModal !== 'function' && typeof exporter.exportMedia !== 'function')) {
        showToast('未检测到本地视频导出引擎，请先导出高清静图 PNG');
        return;
      }
      const job = root.FinHubFlightSandbox3D.buildLoopVideoJob(getAnalytics(), {
        theme: state.theme,
        viewMode: state.sandbox.viewMode,
        centerLon: state.sandbox.centerLon,
        camera: state.sandbox.camera,
        durationSec: 8
      });
      if (typeof exporter.openExportModal === 'function') {
        exporter.openExportModal(job);
        return;
      }
      state.sandbox.exportingVideo = true;
      render();
      try {
        await exporter.exportMedia(job);
        showToast('已导出 8 秒无缝循环 3D 立体航迹沙盘视频');
      } catch (e) {
        showToast(`视频导出提示：${e && e.message ? e.message : '请重试'}`);
      } finally {
        state.sandbox.exportingVideo = false;
        render();
      }
    },

    // Import Center actions
    openImportModal() { state.importModalOpen = true; render(); },
    closeImportModal() { state.importModalOpen = false; render(); },
    setImportTab(tab) { state.importTab = tab; render(); },
    async handleJsonFiles(files) {
      if (!files || !files.length) return;
      try {
        await root.FinHubFlightArchiveStore.ensureDictionaryLoaded();
        const text = await files[0].text();
        const existing = state.personalArchive ? state.personalArchive.flights : [];
        state.reviewBatch = root.FinHubFlightArchiveImporter.parseJsonText(text, existing, files[0].name);
        state.reviewWriteMode = 'replace';
        state.reviewFilter = 'all';
        state.importModalOpen = false;
        render();
      } catch (e) {
        showToast(`JSON 解析失败：${e.message}`);
      }
    },
    async handleTableFiles(files) {
      if (!files || !files.length) return;
      try {
        await root.FinHubFlightArchiveStore.ensureDictionaryLoaded();
        const buf = await files[0].arrayBuffer();
        state.tablePreview = await root.FinHubFlightArchiveImporter.inspectTableBuffer(buf, files[0].name);
        render();
      } catch (e) {
        showToast(`表格解析失败：${e.message}`);
      }
    },
    updateTableColumnMap(field, colVal) {
      if (!state.tablePreview) return;
      const idx = parseInt(colVal, 10);
      if (idx < 0) delete state.tablePreview.mapping[field];
      else state.tablePreview.mapping[field] = idx;
    },
    confirmTableMapping() {
      if (!state.tablePreview) return;
      const existing = state.personalArchive ? state.personalArchive.flights : [];
      state.reviewBatch = root.FinHubFlightArchiveImporter.mapRowsToReviewBatch(
        state.tablePreview.headers,
        state.tablePreview.dataRows,
        state.tablePreview.mapping,
        existing,
        `${state.tablePreview.fileName} (${state.tablePreview.encoding})`
      );
      state.reviewWriteMode = existing.length ? 'merge' : 'replace';
      state.reviewFilter = 'all';
      state.importModalOpen = false;
      render();
    },
    handleMediaFiles(files) {
      state.mediaFiles = Array.from(files || []);
      render();
    },
    updateByok(field, val) {
      if (field === 'provider') state.byokProvider = val;
      if (field === 'apiKey') state.byokApiKey = val;
    },
    async runByokExtract() {
      if (!state.mediaFiles.length) { showToast('请先拖入或选择至少 1 张截图或 PDF 行程单'); return; }
      state.byokBusy = true;
      render();
      try {
        await root.FinHubFlightArchiveStore.ensureDictionaryLoaded();
        const existing = state.personalArchive ? state.personalArchive.flights : [];
        state.reviewBatch = await root.FinHubFlightArchiveImporter.extractFlightsWithByok(
          state.mediaFiles,
          { provider: state.byokProvider, apiKey: state.byokApiKey },
          existing
        );
        state.reviewWriteMode = existing.length ? 'merge' : 'replace';
        state.importModalOpen = false;
      } catch (e) {
        showToast(`AI 解析失败：${e.message}`);
      } finally {
        state.byokBusy = false;
        render();
      }
    },
    copyExtractPrompt() {
      const prompt = root.FinHubFlightArchiveImporter.getStandardExtractionPrompt();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(prompt).then(() => showToast('已复制标准化提取 Prompt，可连同截图发给任意 AI'));
      } else {
        showToast('请手动复制标准 Prompt');
      }
    },
    updatePasteJson(val) { state.pasteJsonText = val; },
    async parsePastedJson() {
      try {
        await root.FinHubFlightArchiveStore.ensureDictionaryLoaded();
        const existing = state.personalArchive ? state.personalArchive.flights : [];
        state.reviewBatch = root.FinHubFlightArchiveImporter.parseJsonText(state.pasteJsonText, existing, '免 Key 粘贴 JSON 导入');
        state.reviewWriteMode = existing.length ? 'merge' : 'replace';
        state.importModalOpen = false;
        render();
      } catch (e) {
        showToast(`JSON 解析失败：${e.message}`);
      }
    },
    updateManual(field, val) { state.manualForm[field] = val; },
    updateManualAirportQuery(side, val) {
      if (side === 'dep') { state.manualForm.depQuery = val; state.manualForm.depAirport = null; }
      else { state.manualForm.arrQuery = val; state.manualForm.arrAirport = null; }
      render();
    },
    selectManualAirport(side, iata, name) {
      const res = root.FinHubFlightArchiveStore.resolveAirport(name || iata, state.manualForm.date);
      if (side === 'dep') state.manualForm.depAirport = res.airport;
      else state.manualForm.arrAirport = res.airport;
      render();
    },
    async submitManualFlight() {
      await root.FinHubFlightArchiveStore.ensureDictionaryLoaded();
      const mf = state.manualForm;
      const existing = state.personalArchive ? state.personalArchive.flights : [];
      state.reviewBatch = root.FinHubFlightArchiveImporter.createManualReviewBatch({
        date: mf.date,
        airline: mf.airline,
        flightNo: mf.flightNo,
        departure: mf.depAirport || mf.depQuery,
        arrival: mf.arrAirport || mf.arrQuery
      }, existing);
      state.reviewWriteMode = existing.length ? 'merge' : 'replace';
      state.importModalOpen = false;
      render();
    },

    // Review Drawer actions
    closeReviewDrawer() { state.reviewBatch = null; render(); },
    setReviewFilter(f) { state.reviewFilter = f; render(); },
    setReviewOption(k, v) {
      if (k === 'writeMode') state.reviewWriteMode = v;
      if (k === 'dedupPolicy') state.reviewDedupPolicy = v;
      render();
    },
    toggleReviewItem(revId, checked) {
      if (!state.reviewBatch) return;
      const it = state.reviewBatch.items.find((x) => x.reviewId === revId);
      if (it) it.included = Boolean(checked);
      state.reviewBatch = root.FinHubFlightArchiveImporter.summarizeReviewBatch(state.reviewBatch.items, state.reviewBatch.source);
      render();
    },
    searchReviewInlineAirport(revId, side, query) {
      const box = document.getElementById(`fa-inline-hits-${revId}`);
      if (!box) return;
      const q = String(query || '').trim();
      if (!q) { box.innerHTML = ''; return; }
      const hits = root.FinHubFlightArchiveStore.searchAirports(q, 6);
      box.innerHTML = `<div class="fa-autocomplete-list">${hits.map((a) => `
        <button class="fa-autocomplete-opt" onclick="window.FinHubFlightArchive.applyInlineAirportFix('${revId}','${side}','${esc(a.name)}')">
          <strong>${esc(a.iata)}</strong> ${esc(a.name)} · ${esc(a.city)} (${esc(a.region)})${a.retired ? ' [已停用]' : ''}
        </button>`).join('')}</div>`;
    },
    applyInlineAirportFix(revId, side, airportName) {
      if (!state.reviewBatch) return;
      const it = state.reviewBatch.items.find((x) => x.reviewId === revId);
      if (!it) return;
      root.FinHubFlightArchiveImporter.patchReviewItemAirport(it, side, airportName);
      state.reviewBatch = root.FinHubFlightArchiveImporter.summarizeReviewBatch(state.reviewBatch.items, state.reviewBatch.source);
      render();
    },
    async confirmReviewCommit() {
      if (!state.reviewBatch) return;
      const store = root.FinHubFlightArchiveStore;
      const existing = state.personalArchive ? state.personalArchive.flights : [];
      const merged = root.FinHubFlightArchiveImporter.commitReviewBatch(existing, state.reviewBatch, {
        mode: state.reviewWriteMode,
        dedupPolicy: state.reviewDedupPolicy
      });
      const saved = await store.savePersonalArchive({
        source: state.reviewBatch.source,
        flights: merged
      });
      state.personalArchive = saved;
      state.mode = 'personal';
      store.setSavedMode('personal');
      state.filters.years = [];
      state.reviewBatch = null;
      showToast(`已安全写入 ${saved.flights.length} 条个人飞行记录至本地浏览器存储`);
      render();
    }
  };

  root.FinHubFlightArchive = api;
})(typeof window !== 'undefined' ? window : globalThis);
