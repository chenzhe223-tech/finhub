/* FinHub Global Security & Four-Flow AI Radar Frontend Module
 * Monitors Trade Chokepoints, Capital Flows, Aviation Airspaces, and US Naval OSINT
 * Strict Zero-Beige Gallery White / Tactical Obsidian Dark dual theme, IME-safe search
 */
(function () {
  'use strict';

  const STORAGE_THEME_KEY = 'finhub_security_theme_v1';

  const state = {
    initialized: false,
    loading: false,
    aiLoading: false,
    theme: (typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_THEME_KEY)) || 'light',
    mapViewMode: '3d', // '3d' (6-layer animated papercraft) | '2d' (clickable SVG)
    stagePlaying: true,
    stageDragPitch: 0,
    stageDragYaw: 0,
    activeTab: 'theaters', // theaters | trade | capital | aviation | naval
    layers: {
      trade: true,
      capital: true,
      aviation: true,
      naval: true
    },
    baseline: null,
    snapshot: null,
    aiBrief: null,
    selectedEntity: null, // { kind: 'chokepoint'|'airspace'|'naval'|'theater', id: string }
    navalSearch: '',
    navalStatusFilter: 'all', // all | deployed | underway | inport
    scenarioQuestion: '',
    showKeyConfig: false,
    aiProvider: 'deepseek',
    customApiKey: '',
    customBaseUrl: '',
    customModel: '',
    composingMap: {}
  };

  let stageRafId = null;
  let stageStartMs = 0;

  function stopStageLoop() {
    if (stageRafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(stageRafId);
    }
    stageRafId = null;
  }

  function mount3DStageCanvas() {
    stopStageLoop();
    if (state.mapViewMode !== '3d' || typeof document === 'undefined') return;
    const canvas = document.getElementById('fh-sec-3d-canvas');
    const eng = window.FinHubSecurity3DDiorama;
    if (!canvas || !eng || typeof eng.renderDioramaStage !== 'function') return;

    const dpr = Math.min(2, (typeof window !== 'undefined' && window.devicePixelRatio) || 1);
    const W = 960, H = 460;
    canvas.width = W * dpr;
    canvas.height = H * dpr;

    let dragging = false, lastX = 0, lastY = 0;
    canvas.onpointerdown = (e) => {
      dragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      canvas.style.cursor = 'grabbing';
    };
    const onMove = (e) => {
      if (!dragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      state.stageDragYaw = clamp(state.stageDragYaw + dx * 0.14, -14, 14);
      state.stageDragPitch = clamp(state.stageDragPitch - dy * 0.12, -10, 12);
    };
    const onUp = () => {
      if (!dragging) return;
      dragging = false;
      canvas.style.cursor = 'grab';
    };
    if (typeof window.addEventListener === 'function') {
      if (canvas._fhMove) window.removeEventListener('pointermove', canvas._fhMove);
      if (canvas._fhUp) window.removeEventListener('pointerup', canvas._fhUp);
      canvas._fhMove = onMove;
      canvas._fhUp = onUp;
      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
    }

    if (!stageStartMs) stageStartMs = Date.now();
    const drawFrame = () => {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const tSec = (Date.now() - stageStartMs) / 1000;
      eng.renderDioramaStage(ctx, { x: 0, y: 0, w: W, h: H }, state.snapshot, {
        material: state.theme === 'dark' ? 'obsidian_relief' : 'paper_white',
        layers: state.layers,
        timeSec: tSec,
        dragPitch: state.stageDragPitch,
        dragYaw: state.stageDragYaw,
        radius: 10
      });
      ctx.setTransform(1, 0, 0, 1, 0, 0);
    };

    drawFrame();
    if (state.stagePlaying && typeof requestAnimationFrame === 'function') {
      const tick = () => {
        if (state.mapViewMode !== '3d' || !state.stagePlaying || document.getElementById('fh-sec-3d-canvas') !== canvas) {
          stageRafId = null;
          return;
        }
        drawFrame();
        stageRafId = requestAnimationFrame(tick);
      };
      stageRafId = requestAnimationFrame(tick);
    }
  }

  // Simplified stylized world continent polygons (lon, lat) for crisp zero-dependency tactical SVG map
  const WORLD_CONTINENTS = [
    // North America
    [[-168, 66], [-140, 70], [-115, 68], [-82, 62], [-64, 46], [-70, 41], [-81, 25], [-97, 25], [-90, 15], [-79, 9], [-85, 10], [-105, 20], [-117, 32], [-125, 49], [-145, 60]],
    // Greenland
    [[-52, 60], [-42, 60], [-20, 72], [-25, 81], [-55, 79], [-58, 68]],
    // South America
    [[-79, 9], [-62, 10], [-50, 0], [-35, -8], [-40, -22], [-53, -34], [-67, -55], [-74, -50], [-71, -18], [-81, -5]],
    // Europe
    [[-9, 36], [-9, 43], [-2, 48], [2, 51], [8, 54], [12, 58], [22, 69], [42, 68], [58, 62], [44, 48], [38, 45], [29, 41], [23, 37], [15, 38], [12, 44], [5, 43], [-5, 36]],
    // UK / Ireland
    [[-6, 50], [1, 51], [-1, 58], [-6, 57]],
    // Africa
    [[-17, 15], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 12], [41, -3], [40, -15], [33, -26], [20, -35], [14, -22], [10, -2], [-5, 5], [-16, 11]],
    // Asia
    [[27, 41], [42, 42], [52, 47], [60, 62], [85, 72], [125, 72], [168, 66], [162, 55], [140, 52], [130, 41], [122, 39], [121, 31], [114, 22], [108, 16], [104, 2], [99, 8], [92, 22], [80, 8], [72, 20], [66, 25], [56, 26], [48, 30], [59, 22], [44, 13], [35, 29], [36, 37]],
    // Japan
    [[130, 31], [136, 34], [141, 38], [145, 44], [140, 42], [134, 35]],
    // Indonesia / Maritime SE Asia
    [[96, 5], [105, -6], [115, -8], [125, -8], [118, 2], [109, 1]],
    // Australia
    [[114, -22], [129, -14], [142, -11], [153, -26], [149, -38], [135, -35], [115, -34]]
  ];

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeHref(url) {
    const u = String(url || '').trim();
    return /^https?:\/\//i.test(u) ? u : '#';
  }

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function riskColor(score) {
    const s = Number(score) || 0;
    const isDark = state.theme === 'dark';
    if (s >= 80) return isDark ? '#F87171' : '#DC2626';
    if (s >= 65) return isDark ? '#FB923C' : '#EA580C';
    if (s >= 45) return isDark ? '#FBBF24' : '#D97706';
    if (s >= 25) return isDark ? '#60A5FA' : '#2563EB';
    return isDark ? '#34D399' : '#059669';
  }

  function proj(lon, lat) {
    // Equirectangular clipped to lat [-58, 78] onto 960 x 460
    const x = ((lon + 180) / 360) * 960;
    const clampedLat = clamp(lat, -58, 78);
    const y = ((78 - clampedLat) / 136) * 460;
    return [Number(x.toFixed(1)), Number(y.toFixed(1))];
  }

  function polyPath(pts) {
    return pts.map((p, idx) => {
      const [x, y] = proj(p[0], p[1]);
      return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
    }).join(' ') + ' Z';
  }

  function linePath(pts) {
    return pts.map((p, idx) => {
      const [x, y] = proj(p[0], p[1]);
      return `${idx === 0 ? 'M' : 'L'}${x},${y}`;
    }).join(' ');
  }

  function curvedArcPath(fromLonLat, toLonLat) {
    const [x1, y1] = proj(fromLonLat[0], fromLonLat[1]);
    const [x2, y2] = proj(toLonLat[0], toLonLat[1]);
    const mx = (x1 + x2) / 2;
    const my = Math.min(y1, y2) - Math.min(60, Math.hypot(x2 - x1, y2 - y1) * 0.22);
    return `M${x1},${y1} Q${mx.toFixed(1)},${my.toFixed(1)} ${x2},${y2}`;
  }

  function buildBaselineSnapshot(base) {
    if (!base) return null;
    const tradeCps = (base.chokepoints || []).map(cp => ({
      ...cp,
      riskScore: cp.baselineRiskScore,
      status: cp.defaultStatus,
      statusLabel: cp.defaultStatus === 'elevated' ? '绕行/承压' : cp.defaultStatus === 'watch' ? '重点警戒' : '通航顺畅',
      recentMentions72h: 0,
      sourceState: 'BASELINE_FALLBACK'
    }));
    const airZones = (base.airspaceZones || []).map(z => ({
      ...z,
      liveFlights: null,
      deviationPct: null,
      riskScore: z.notamLevel === 1 ? 76 : z.notamLevel === 2 ? 56 : 32,
      liveState: 'NOTAM_BASELINE'
    }));
    const vessels = (base.usNavalFleetCatalog || []).map(v => ({
      hull: v.hull,
      name: v.name,
      nameEn: v.nameEn,
      type: v.type.includes('ARG') ? 'ARG' : 'CSG',
      fleet: v.defaultFleet,
      homeport: v.homeport,
      region: v.defaultRegion,
      status: v.defaultStatus,
      statusLevel: v.statusLevel,
      lat: v.lat,
      lon: v.lon,
      theaterId: v.theaterId,
      coordPrecision: 'AOR_THEATER_CENTROID',
      osintMentions14d: 0,
      sourceState: 'OSINT_BASELINE',
      latestIntel: null
    }));
    const capSignals = (base.capitalSignals || []).map(s => ({
      ...s,
      price: null,
      chg1dPct: null,
      chg5dPct: null,
      liveState: 'LOADING'
    }));
    const theaters = (base.hotspots || []).map(h => {
      const deployedHere = vessels.filter(v => v.theaterId === h.id && v.statusLevel === 'deployed');
      const activePillars = [];
      if (h.baselineRisk >= 60) activePillars.push('贸易咽喉承压');
      if (airZones.some(z => z.theaterId === h.id && z.notamLevel <= 2)) activePillars.push('空域绕飞/禁飞');
      if (deployedHere.length) activePillars.push(`美军前沿部署(${deployedHere.length}支)`);
      return {
        ...h,
        riskScore: h.baselineRisk,
        alert: (base.alertLevels || []).find(a => h.baselineRisk >= a.min && h.baselineRisk <= a.max) || { code: 'L3', label: '区域戒备', color: '#D97706' },
        deployedVessels: deployedHere.map(v => `${v.hull} ${v.name}`),
        activePillars,
        convergenceCount: activePillars.length
      };
    }).sort((a, b) => b.riskScore - a.riskScore);

    return {
      ok: true,
      fetchedAt: `${base.updatedAt} (本地基线)`,
      cached: false,
      disclaimer: base.methodology?.disclaimer || '',
      gsri: {
        compositeScore: 54,
        alert: { code: 'L3', label: '区域戒备', labelEn: 'ELEVATED', color: '#D97706', darkColor: '#FBBF24' },
        pillars: { trade: 56, capital: 46, aviation: 55, naval: 58 },
        theaters
      },
      resonanceSignals: [
        { type: 'CONVERGENCE', severity: 'ELEVATED', theater: '中东 · 红海与波斯湾', title: '中东防区呈现多流叠加密集监测态', detail: '红海航运绕行、中东空域绕飞与第 5/6 舰队前沿存在形成联动。点击刷新获取实时遥测。' }
      ],
      flows: {
        trade: { score: 56, sourceState: 'BASELINE_FALLBACK', sourceLabel: '基线档案加载中...', chokepoints: tradeCps, recentAlerts: [], freightSnapshot: {} },
        capital: { score: 46, liveCount: 0, totalCount: capSignals.length, sourceState: 'BASELINE_FALLBACK', sourceLabel: '正在接入 Yahoo 实时资金流...', regime: { code: 'CAUTIOUS', label: '审慎平衡定价' }, highlights: ['等待实时避险行情同步'], signals: capSignals },
        aviation: { score: 55, liveZones: 0, totalZones: airZones.length, sourceState: 'NOTAM_BASELINE', sourceLabel: 'NOTAM 空域安全基线', zones: airZones, recentAlerts: [] },
        naval: { score: 58, deployedCarriersCount: 4, deployedTotalCount: 6, sourceState: 'OSINT_BASELINE', sourceLabel: '美海军航母/两栖戒备群公开基线', vessels, recentReports: [] }
      }
    };
  }

  async function init() {
    if (state.initialized) {
      render();
      return;
    }
    state.initialized = true;
    try {
      const res = await fetch('/data/global-security-baseline.json');
      if (res.ok) {
        state.baseline = await res.json();
        if (!state.snapshot) {
          state.snapshot = buildBaselineSnapshot(state.baseline);
          state.selectedEntity = { kind: 'chokepoint', id: 'bab-el-mandeb' };
        }
      }
    } catch (_) {}
    render();
    await fetchLiveRadar(false);
  }

  async function fetchLiveRadar(force = false) {
    state.loading = true;
    render();
    try {
      const res = await fetch(`/api/security-radar${force ? '?force=1' : ''}`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.gsri) {
          state.snapshot = data;
          if (!state.selectedEntity && data.flows?.trade?.chokepoints?.[0]) {
            state.selectedEntity = { kind: 'chokepoint', id: data.flows.trade.chokepoints[0].id };
          }
        }
      }
    } catch (_) {
      // Keep baseline snapshot gracefully
    } finally {
      state.loading = false;
      render();
    }
    if (!state.aiBrief) {
      fetchAiBrief('', false);
    }
  }

  async function fetchAiBrief(customQuestion = '', forceRefresh = false) {
    state.aiLoading = true;
    render();
    try {
      const payload = {
        question: String(customQuestion || '').trim(),
        provider: state.aiProvider,
        customApiKey: state.customApiKey,
        customBaseUrl: state.customBaseUrl,
        customModel: state.customModel,
        forceRefresh
      };
      const res = await fetch('/api/security-radar/ai-brief', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        const j = await res.json();
        if (j && j.brief) {
          state.aiBrief = { ...j.brief, needsApiKey: Boolean(j.needsApiKey), degraded: Boolean(j.degraded), cached: Boolean(j.cached) };
        }
      }
    } catch (_) {
      // Silent fallback
    } finally {
      state.aiLoading = false;
      render();
    }
  }

  function setTheme(next) {
    state.theme = next === 'dark' ? 'dark' : 'light';
    try { localStorage.setItem(STORAGE_THEME_KEY, state.theme); } catch (_) {}
    render();
  }

  function setTab(tab) {
    state.activeTab = tab;
    render();
  }

  function toggleLayer(layerKey) {
    state.layers[layerKey] = !state.layers[layerKey];
    render();
  }

  function selectEntity(kind, id) {
    state.selectedEntity = { kind, id };
    render();
  }

  function renderGaugeSvg(score, color) {
    const r = 60;
    const cx = 77;
    const cy = 78;
    const arcLen = Math.PI * r;
    const pct = clamp(Number(score) || 0, 0, 100) / 100;
    const dashOffset = (arcLen * (1 - pct)).toFixed(1);
    const trackColor = state.theme === 'dark' ? '#262C3A' : '#E5E7EB';
    return `
      <svg viewBox="0 0 154 92" width="154" height="92" aria-label="GSRI Gauge">
        <path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="${trackColor}" stroke-width="12" stroke-linecap="round" />
        <path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="${color}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${arcLen.toFixed(1)}" stroke-dashoffset="${dashOffset}" />
      </svg>
    `;
  }

  function renderWorldMapSvg(snap) {
    const routes = state.baseline?.tradeRoutes || [];
    const capArcs = state.baseline?.capitalFlowArcs || [];
    const cps = snap?.flows?.trade?.chokepoints || [];
    const zones = snap?.flows?.aviation?.zones || [];
    const vessels = snap?.flows?.naval?.vessels || [];
    const sel = state.selectedEntity;

    // Latitude/Longitude grid lines
    const gridLines = [];
    for (let lon = -150; lon <= 150; lon += 30) {
      const [x] = proj(lon, 0);
      gridLines.push(`<line x1="${x}" y1="0" x2="${x}" y2="460" stroke="var(--sec-map-grid)" stroke-width="0.7" />`);
    }
    for (let lat = -30; lat <= 60; lat += 30) {
      const [, y] = proj(0, lat);
      gridLines.push(`<line x1="0" y1="${y}" x2="960" y2="${y}" stroke="var(--sec-map-grid)" stroke-width="0.7" />`);
    }

    const landSvg = WORLD_CONTINENTS.map(pts =>
      `<path d="${polyPath(pts)}" fill="var(--sec-map-land)" stroke="var(--sec-map-land-stroke)" stroke-width="0.9" stroke-linejoin="round" />`
    ).join('');

    // Layer 1: Trade routes & Chokepoints
    let tradeSvg = '';
    if (state.layers.trade) {
      const routePaths = routes.map(r => {
        const cp = cps.find(c => c.id === r.chokepointId);
        const col = cp ? riskColor(cp.riskScore) : '#0284C7';
        return `<path d="${linePath(r.points)}" fill="none" stroke="${col}" stroke-width="1.6" stroke-opacity="0.55" stroke-dasharray="4 4" />`;
      }).join('');
      const cpNodes = cps.map(cp => {
        const [x, y] = proj(cp.lon, cp.lat);
        const col = riskColor(cp.riskScore);
        const isSel = sel?.kind === 'chokepoint' && sel.id === cp.id;
        return `
          <g style="cursor:pointer" onclick="window.FinHubGlobalSecurity.selectEntity('chokepoint','${esc(cp.id)}')">
            <circle cx="${x}" cy="${y}" r="${isSel ? 13 : 10}" fill="${col}" fill-opacity="0.22" />
            <circle cx="${x}" cy="${y}" r="${isSel ? 6.5 : 5}" fill="${col}" stroke="#FFFFFF" stroke-width="1.5" />
            <text x="${x + 9}" y="${y + 3}" font-size="9.5" font-weight="700" fill="var(--sec-text)">${esc(cp.name.split('/')[0].trim())} ${cp.riskScore}</text>
          </g>
        `;
      }).join('');
      tradeSvg = `<g data-layer="trade">${routePaths}${cpNodes}</g>`;
    }

    // Layer 2: Aviation FIR Bounding Boxes
    let aviationSvg = '';
    if (state.layers.aviation) {
      aviationSvg = `<g data-layer="aviation">` + zones.map(z => {
        const [x1, y1] = proj(z.bbox.lomin, z.bbox.lamax);
        const [x2, y2] = proj(z.bbox.lomax, z.bbox.lamin);
        const w = Math.max(12, x2 - x1);
        const h = Math.max(12, y2 - y1);
        const col = z.notamLevel === 1 ? '#DC2626' : z.notamLevel === 2 ? '#D97706' : '#0284C7';
        const isSel = sel?.kind === 'airspace' && sel.id === z.id;
        const countTxt = Number.isFinite(z.liveFlights) ? `${z.liveFlights}架` : `L${z.notamLevel}`;
        return `
          <g style="cursor:pointer" onclick="window.FinHubGlobalSecurity.selectEntity('airspace','${esc(z.id)}')">
            <rect x="${x1}" y="${y1}" width="${w}" height="${h}" rx="4" fill="${col}" fill-opacity="${isSel ? 0.22 : 0.11}" stroke="${col}" stroke-width="${isSel ? 1.8 : 1.1}" stroke-dasharray="3 2" />
            <text x="${x1 + 4}" y="${y1 + 11}" font-size="8.5" font-weight="700" fill="${col}">✈ ${esc(countTxt)}</text>
          </g>
        `;
      }).join('') + `</g>`;
    }

    // Layer 3: Capital Flow Risk-Off Arcs
    let capitalSvg = '';
    if (state.layers.capital) {
      const capColor = state.theme === 'dark' ? '#A78BFA' : '#7C3AED';
      capitalSvg = `<g data-layer="capital">` + capArcs.map(a => {
        const d = curvedArcPath(a.from, a.to);
        const [tx, ty] = proj(a.to[0], a.to[1]);
        return `
          <path d="${d}" fill="none" stroke="${capColor}" stroke-width="1.5" stroke-opacity="0.65" stroke-dasharray="6 3" />
          <circle cx="${tx}" cy="${ty}" r="3.5" fill="${capColor}" />
        `;
      }).join('') + `</g>`;
    }

    // Layer 4: US Naval Fleet OSINT (AOR Centroids)
    let navalSvg = '';
    if (state.layers.naval) {
      navalSvg = `<g data-layer="naval">` + vessels.filter(v => v.statusLevel !== 'inport').map(v => {
        const [x, y] = proj(v.lon, v.lat);
        const isSel = sel?.kind === 'naval' && sel.id === v.hull;
        const fill = v.statusLevel === 'deployed' ? '#1D4ED8' : '#64748B';
        const pts = `${x},${y - 6.5} ${x + 6.5},${y} ${x},${y + 6.5} ${x - 6.5},${y}`;
        return `
          <g style="cursor:pointer" onclick="window.FinHubGlobalSecurity.selectEntity('naval','${esc(v.hull)}')">
            ${isSel ? `<circle cx="${x}" cy="${y}" r="11" fill="#3B82F6" fill-opacity="0.25" />` : ''}
            <polygon points="${pts}" fill="${fill}" stroke="#FFFFFF" stroke-width="1.3" />
            <text x="${x - 16}" y="${y - 9}" font-size="8.5" font-weight="800" fill="${state.theme === 'dark' ? '#93C5FD' : '#1E3A8A'}">${esc(v.hull)}</text>
          </g>
        `;
      }).join('') + `</g>`;
    }

    return `
      <svg viewBox="0 0 960 460" role="img" aria-label="全球四流安全态势图">
        ${gridLines.join('')}
        ${landSvg}
        ${aviationSvg}
        ${capitalSvg}
        ${tradeSvg}
        ${navalSvg}
      </svg>
    `;
  }

  function renderInspector(snap) {
    const sel = state.selectedEntity;
    if (!snap) return `<div class="fh-sec-inspector"><p class="fh-sec-card-sub">正在加载四流态势数据...</p></div>`;

    if (sel?.kind === 'chokepoint') {
      const cp = (snap.flows?.trade?.chokepoints || []).find(c => c.id === sel.id) || snap.flows?.trade?.chokepoints?.[0];
      if (cp) {
        const col = riskColor(cp.riskScore);
        return `
          <div class="fh-sec-inspector">
            <div class="fh-sec-card-head">
              <div>
                <div class="fh-sec-eyebrow">贸易咽喉节点</div>
                <h4 class="fh-sec-inspector-title">${esc(cp.name)}</h4>
              </div>
              <span class="fh-sec-badge" style="background:${col}22;color:${col}">${cp.riskScore}/100 · ${esc(cp.statusLabel)}</span>
            </div>
            <div class="fh-sec-kv-list">
              <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">全球运力占比</div><div class="fh-sec-kv-v">${esc(cp.shareLabel)}</div></div>
              <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">72h 航运事件提及</div><div class="fh-sec-kv-v">${cp.recentMentions72h ?? 0} 条</div></div>
            </div>
            <div class="fh-sec-card-sub"><strong>核心中断影响：</strong>${esc(cp.detourImpact)}</div>
            ${cp.latestHeadline ? `
              <a class="fh-sec-alert-link" href="${esc(safeHref(cp.latestUrl))}" target="_blank" rel="noopener noreferrer">
                <span>${esc(cp.latestHeadline.slice(0, 88))}</span>
                <span style="white-space:nowrap;opacity:0.75">${esc(cp.latestDate || '72h')}</span>
              </a>
            ` : `<div class="fh-sec-card-sub">近 72 小时暂无新增突发性航运中断快讯（保持常态基线监测）。</div>`}
            <div class="fh-sec-card-sub">点击地图任意海峡圆点、空域虚线框或美军舰队菱形图标可实时切换情报透视。</div>
          </div>
        `;
      }
    }

    if (sel?.kind === 'airspace') {
      const z = (snap.flows?.aviation?.zones || []).find(a => a.id === sel.id);
      if (z) {
        const col = riskColor(z.riskScore);
        return `
          <div class="fh-sec-inspector">
            <div class="fh-sec-card-head">
              <div>
                <div class="fh-sec-eyebrow">民航空域监测区</div>
                <h4 class="fh-sec-inspector-title">${esc(z.name)}</h4>
              </div>
              <span class="fh-sec-badge" style="background:${col}22;color:${col}">${esc(z.notamLabel)}</span>
            </div>
            <div class="fh-sec-kv-list">
              <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">OpenSky 实时在飞</div><div class="fh-sec-kv-v">${Number.isFinite(z.liveFlights) ? `${z.liveFlights} 架` : '匿名限流/基线模式'}</div></div>
              <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">相对常规基线 (${z.baselineFlights}架)</div><div class="fh-sec-kv-v">${Number.isFinite(z.deviationPct) ? `${z.deviationPct > 0 ? '+' : ''}${z.deviationPct}%` : '按 NOTAM 评估'}</div></div>
            </div>
            <div class="fh-sec-card-sub"><strong>空域状态说明：</strong>${esc(z.notamNote)}</div>
            <div class="fh-sec-card-sub">监测经纬度边界：Lat ${z.bbox.lamin}°~${z.bbox.lamax}° / Lon ${z.bbox.lomin}°~${z.bbox.lomax}°</div>
          </div>
        `;
      }
    }

    if (sel?.kind === 'naval') {
      const v = (snap.flows?.naval?.vessels || []).find(n => n.hull === sel.id);
      if (v) {
        return `
          <div class="fh-sec-inspector">
            <div class="fh-sec-card-head">
              <div>
                <div class="fh-sec-eyebrow">美军舰队公开 OSINT（非实时 GPS）</div>
                <h4 class="fh-sec-inspector-title">${esc(v.hull)} · ${esc(v.name)}</h4>
              </div>
              <span class="fh-sec-source-tag osint">第 ${esc(v.fleet)} 舰队</span>
            </div>
            <div class="fh-sec-kv-list">
              <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">公开部署海域</div><div class="fh-sec-kv-v">${esc(v.region)}</div></div>
              <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">当前战备态势</div><div class="fh-sec-kv-v">${esc(v.status)}</div></div>
              <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">母港归属</div><div class="fh-sec-kv-v">${esc(v.homeport)}</div></div>
              <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">14日公开情报提及</div><div class="fh-sec-kv-v">${v.osintMentions14d ?? 0} 条</div></div>
            </div>
            ${v.latestIntel ? `
              <a class="fh-sec-alert-link" href="${esc(safeHref(v.latestIntel.url))}" target="_blank" rel="noopener noreferrer">
                <span>${esc(v.latestIntel.title.slice(0, 90))}</span>
                <span style="white-space:nowrap;opacity:0.75">${esc(v.latestIntel.source)} · ${esc(v.latestIntel.date)}</span>
              </a>
            ` : `<div class="fh-sec-card-sub">当前沿用 USNI 公开部署基线档案，待新一周舰队通报更新。</div>`}
            <div class="fh-sec-card-sub">口径提示：军舰战备期间关闭民用 AIS，地图坐标为所属战区/海域中心点示意。</div>
          </div>
        `;
      }
    }

    const th = snap.gsri?.theaters?.[0];
    return `
      <div class="fh-sec-inspector">
        <div class="fh-sec-eyebrow">头号焦点战区</div>
        <h4 class="fh-sec-inspector-title">${esc(th?.name || '全球态势总览')}</h4>
        <div class="fh-sec-card-sub">${esc(th?.focus || '点击地图任意节点查看四流详情。')}</div>
      </div>
    `;
  }

  function renderActiveTabBody(snap) {
    const tab = state.activeTab;

    if (tab === 'theaters') {
      const theaters = snap.gsri?.theaters || [];
      return `
        <div class="fh-sec-grid-3">
          ${theaters.map(th => {
            const col = riskColor(th.riskScore);
            return `
              <div class="fh-sec-card">
                <div class="fh-sec-card-head">
                  <div>
                    <div class="fh-sec-card-title">${esc(th.name)}</div>
                    <div class="fh-sec-card-sub">${th.convergenceCount >= 3 ? `⚡ ${th.convergenceCount}流共振` : `${th.convergenceCount} 项活跃风险`}</div>
                  </div>
                  <span class="fh-sec-badge" style="background:${col}22;color:${col}">${th.riskScore}/100 · ${esc(th.alert?.code || 'L3')}</span>
                </div>
                <div class="fh-sec-pillar-bar"><span style="width:${th.riskScore}%;background:${col}"></span></div>
                <div class="fh-sec-card-sub">${esc(th.focus)}</div>
                <div class="fh-sec-tags">
                  ${(th.activePillars || []).map(p => `<span class="fh-sec-tag">${esc(p)}</span>`).join('')}
                </div>
                ${th.deployedVessels?.length ? `<div class="fh-sec-card-sub"><strong>公开 OSINT 舰队：</strong>${esc(th.deployedVessels.join('、'))}</div>` : ''}
                <div class="fh-sec-card-sub"><strong>敏感资产：</strong>${esc((th.assetsAffected || []).join(' · '))}</div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    if (tab === 'trade') {
      const tr = snap.flows?.trade || {};
      const cps = tr.chokepoints || [];
      const alerts = tr.recentAlerts || [];
      return `
        <div class="fh-sec-grid-3">
          ${cps.map(cp => {
            const col = riskColor(cp.riskScore);
            return `
              <div class="fh-sec-card" style="cursor:pointer" onclick="window.FinHubGlobalSecurity.selectEntity('chokepoint','${esc(cp.id)}')">
                <div class="fh-sec-card-head">
                  <div>
                    <div class="fh-sec-card-title">${esc(cp.name)}</div>
                    <div class="fh-sec-card-sub">${esc(cp.shareLabel)}</div>
                  </div>
                  <span class="fh-sec-badge" style="background:${col}22;color:${col}">${cp.riskScore} · ${esc(cp.statusLabel)}</span>
                </div>
                <div class="fh-sec-pillar-bar"><span style="width:${cp.riskScore}%;background:${col}"></span></div>
                <div class="fh-sec-card-sub">${esc(cp.detourImpact)}</div>
                <div class="fh-sec-card-sub">72h 公开航运事件：<strong>${cp.recentMentions72h ?? 0}</strong> 条</div>
              </div>
            `;
          }).join('')}
        </div>
        ${alerts.length ? `
          <div class="fh-sec-card" style="margin-top:12px">
            <div class="fh-sec-card-title">近 72 小时全球海运与咽喉公开快讯（GDELT OSINT）</div>
            <div class="fh-sec-alert-list">
              ${alerts.slice(0, 5).map(a => `
                <a class="fh-sec-alert-link" href="${esc(safeHref(a.url))}" target="_blank" rel="noopener noreferrer">
                  <span>${esc(a.title)}</span>
                  <span style="white-space:nowrap;opacity:0.75">${esc(a.source)} · ${esc(a.date)}</span>
                </a>
              `).join('')}
            </div>
          </div>
        ` : ''}
      `;
    }

    if (tab === 'capital') {
      const cap = snap.flows?.capital || {};
      const signals = cap.signals || [];
      return `
        <div class="fh-sec-card" style="margin-bottom:12px">
          <div class="fh-sec-card-head">
            <div>
              <div class="fh-sec-card-title">全球资金流避险状态：${esc(cap.regime?.label || '审慎平衡')}</div>
              <div class="fh-sec-card-sub">${esc((cap.highlights || []).join('；'))}</div>
            </div>
            <span class="fh-sec-source-tag ${cap.sourceState === 'LIVE' ? 'live' : ''}">${esc(cap.sourceLabel || '')}</span>
          </div>
        </div>
        <div class="fh-sec-grid-4">
          ${signals.map(s => {
            const hasP = Number.isFinite(s.price);
            const c5 = Number.isFinite(s.chg5dPct) ? s.chg5dPct : null;
            const c1 = Number.isFinite(s.chg1dPct) ? s.chg1dPct : null;
            const cls = c5 == null ? '' : (c5 >= 0 ? 'fh-sec-up' : 'fh-sec-down');
            return `
              <div class="fh-sec-card">
                <div class="fh-sec-card-head">
                  <div>
                    <div class="fh-sec-card-title" style="font-size:13px">${esc(s.name)}</div>
                    <div class="fh-sec-card-sub">${esc(s.ticker)} · ${esc(s.category)}</div>
                  </div>
                  <span class="fh-sec-tag">${s.riskDir === 'up' ? '升=避险' : '降=避险'}</span>
                </div>
                <div style="font-size:20px;font-weight:800">${hasP ? `${s.price}` : '—'} <span style="font-size:11px;font-weight:500;color:var(--sec-text-muted)">${esc(s.unit)}</span></div>
                <div class="fh-sec-card-sub">
                  1D: <strong>${c1 != null ? `${c1 > 0 ? '+' : ''}${c1}%` : '—'}</strong> ·
                  5D: <span class="${cls}">${c5 != null ? `${c5 > 0 ? '+' : ''}${c5}%` : '—'}</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      `;
    }

    if (tab === 'aviation') {
      const av = snap.flows?.aviation || {};
      const zones = av.zones || [];
      const alerts = av.recentAlerts || [];
      return `
        <div class="fh-sec-grid-2">
          ${zones.map(z => {
            const col = riskColor(z.riskScore);
            return `
              <div class="fh-sec-card" style="cursor:pointer" onclick="window.FinHubGlobalSecurity.selectEntity('airspace','${esc(z.id)}')">
                <div class="fh-sec-card-head">
                  <div>
                    <div class="fh-sec-card-title">${esc(z.name)}</div>
                    <div class="fh-sec-card-sub">${esc(z.notamLabel)}</div>
                  </div>
                  <span class="fh-sec-badge" style="background:${col}22;color:${col}">${z.riskScore}/100</span>
                </div>
                <div class="fh-sec-kv-list">
                  <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">OpenSky 实时在飞</div><div class="fh-sec-kv-v">${Number.isFinite(z.liveFlights) ? `${z.liveFlights} 架` : '限流/降级'}</div></div>
                  <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">基线偏离 (基线 ${z.baselineFlights} 架)</div><div class="fh-sec-kv-v">${Number.isFinite(z.deviationPct) ? `${z.deviationPct > 0 ? '+' : ''}${z.deviationPct}%` : 'NOTAM 评级'}</div></div>
                </div>
                <div class="fh-sec-card-sub">${esc(z.notamNote)}</div>
              </div>
            `;
          }).join('')}
        </div>
        ${alerts.length ? `
          <div class="fh-sec-card" style="margin-top:12px">
            <div class="fh-sec-card-title">全球空域禁飞 / 绕飞 / GNSS 干扰动态</div>
            <div class="fh-sec-alert-list">
              ${alerts.slice(0, 5).map(a => `
                <a class="fh-sec-alert-link" href="${esc(safeHref(a.url))}" target="_blank" rel="noopener noreferrer">
                  <span>${esc(a.title)}</span>
                  <span style="white-space:nowrap;opacity:0.75">${esc(a.source)} · ${esc(a.date)}</span>
                </a>
              `).join('')}
            </div>
          </div>
        ` : ''}
      `;
    }

    // Tab 5: US Naval Fleet OSINT (IME-safe search + status filter)
    const nav = snap.flows?.naval || {};
    const q = state.navalSearch.trim().toLowerCase();
    const filtered = (nav.vessels || []).filter(v => {
      if (state.navalStatusFilter !== 'all' && v.statusLevel !== state.navalStatusFilter) return false;
      if (!q) return true;
      return `${v.hull} ${v.name} ${v.nameEn} ${v.fleet} ${v.region} ${v.homeport} ${v.status}`.toLowerCase().includes(q);
    });

    return `
      <div class="fh-sec-toolbar">
        <input
          id="fh-sec-naval-search"
          class="fh-sec-input"
          type="text"
          value="${esc(state.navalSearch)}"
          placeholder="搜索美军航母/舰队（如：华盛顿、林肯、第7舰队、红海、CVN-73）..."
          oncompositionstart="window.FinHubGlobalSecurity.onImeStart('naval')"
          oncompositionend="window.FinHubGlobalSecurity.onImeEnd('naval', this)"
          oninput="window.FinHubGlobalSecurity.onSearchInput('naval', this, event)"
        />
        <select class="fh-sec-select" onchange="window.FinHubGlobalSecurity.setNavalFilter(this.value)">
          <option value="all" ${state.navalStatusFilter === 'all' ? 'selected' : ''}>全部状态 (${(nav.vessels || []).length})</option>
          <option value="deployed" ${state.navalStatusFilter === 'deployed' ? 'selected' : ''}>海外战区部署</option>
          <option value="underway" ${state.navalStatusFilter === 'underway' ? 'selected' : ''}>演训机动</option>
          <option value="inport" ${state.navalStatusFilter === 'inport' ? 'selected' : ''}>母港维护/休整</option>
        </select>
        <span class="fh-sec-source-tag osint">${esc(nav.sourceLabel || 'USNI/GDELT 战区 OSINT')}</span>
      </div>
      <div class="fh-sec-grid-2">
        ${filtered.map(v => {
          const stColor = v.statusLevel === 'deployed' ? '#EA580C' : v.statusLevel === 'underway' ? '#2563EB' : '#6B7280';
          return `
            <div class="fh-sec-card" style="cursor:pointer" onclick="window.FinHubGlobalSecurity.selectEntity('naval','${esc(v.hull)}')">
              <div class="fh-sec-card-head">
                <div>
                  <div class="fh-sec-card-title">${esc(v.hull)} · ${esc(v.name)} <span style="font-weight:500;font-size:11.5px;color:var(--sec-text-muted)">${esc(v.nameEn)}</span></div>
                  <div class="fh-sec-card-sub">第 ${esc(v.fleet)} 舰队 · 母港：${esc(v.homeport)} · ${v.type === 'ARG' ? '两栖戒备群' : '核动力航母打击群'}</div>
                </div>
                <span class="fh-sec-badge" style="background:${stColor}22;color:${stColor}">${esc(v.status)}</span>
              </div>
              <div class="fh-sec-card-sub"><strong>公开海域（战区级）：</strong>${esc(v.region)}</div>
              ${v.latestIntel ? `
                <a class="fh-sec-alert-link" href="${esc(safeHref(v.latestIntel.url))}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">
                  <span>${esc(v.latestIntel.title.slice(0, 92))}</span>
                  <span style="white-space:nowrap;opacity:0.75">${esc(v.latestIntel.source)} · ${esc(v.latestIntel.date)}</span>
                </a>
              ` : `<div class="fh-sec-card-sub">来源：USNI 公开舰队基线档案（非实时 GPS）</div>`}
            </div>
          `;
        }).join('') || `<div class="fh-sec-card"><div class="fh-sec-card-sub">未匹配到符合条件的美军舰队记录。</div></div>`}
      </div>
    `;
  }

  function renderAiCockpit(snap) {
    const brief = state.aiBrief;
    const presets = state.baseline?.scenarioPresets || [
      '基于当前四流实时数据，全球哪些战区出现了“多流共振”预警信号？',
      '如果霍尔木兹海峡发生 7 天实质性通航受阻，原油、黄金、航运与科技股将如何传导？',
      '对比中东与西太两大热点：资金流、航班流和美军舰队动向各自定价到了什么程度？'
    ];

    return `
      <div class="fh-sec-ai-panel">
        <div class="fh-sec-ai-header">
          <div>
            <div class="fh-sec-eyebrow">AI 四流交叉印证与情景推演舱</div>
            <h4 class="fh-sec-inspector-title" style="margin-top:2px">${esc(brief?.headline || '正在生成当期四流交叉印证简报...')}</h4>
          </div>
          <div class="fh-sec-controls">
            ${brief ? `<span class="fh-sec-source-tag osint">${esc(brief.model || brief.engine)}</span>` : ''}
            <button class="fh-sec-btn" onclick="window.FinHubGlobalSecurity.toggleKeyConfig()">⚙ AI 模型配置</button>
            <button class="fh-sec-btn primary" ${state.aiLoading ? 'disabled' : ''} onclick="window.FinHubGlobalSecurity.runAiBrief(true)">
              ${state.aiLoading ? '研判生成中...' : '✦ 重新 AI 交叉研判'}
            </button>
          </div>
        </div>

        ${state.showKeyConfig ? `
          <div class="fh-sec-key-drawer">
            <select class="fh-sec-select" onchange="window.FinHubGlobalSecurity.updateAiConfig('aiProvider', this.value)">
              <option value="deepseek" ${state.aiProvider === 'deepseek' ? 'selected' : ''}>DeepSeek（默认走服务端 Key 或自定义）</option>
              <option value="gemini" ${state.aiProvider === 'gemini' ? 'selected' : ''}>Google Gemini（填入自定义 Key）</option>
              <option value="openai" ${state.aiProvider === 'openai' ? 'selected' : ''}>OpenAI 兼容接口（填入 Key/BaseURL）</option>
            </select>
            <input class="fh-sec-input" type="password" placeholder="可选：自定义 API Key（仅本次会话内存使用）" value="${esc(state.customApiKey)}" oninput="window.FinHubGlobalSecurity.updateAiConfig('customApiKey', this.value)" />
            <input class="fh-sec-input" type="text" placeholder="可选：自定义模型名（如 deepseek-chat / gemini-2.5-flash）" value="${esc(state.customModel)}" oninput="window.FinHubGlobalSecurity.updateAiConfig('customModel', this.value)" />
            ${state.aiProvider === 'openai' ? `<input class="fh-sec-input" type="text" placeholder="可选：HTTPS Base URL" value="${esc(state.customBaseUrl)}" oninput="window.FinHubGlobalSecurity.updateAiConfig('customBaseUrl', this.value)" />` : ''}
          </div>
        ` : ''}

        ${brief ? `
          <div class="fh-sec-ai-summary">
            <strong>全局态势研判：</strong>${esc(brief.executiveSummary)}
            ${brief.fallbackReason ? `<div style="margin-top:6px;font-size:11.5px;color:#D97706">降级提示：${esc(brief.fallbackReason)}</div>` : ''}
            ${brief.needsApiKey ? `<div style="margin-top:6px;font-size:11.5px;color:var(--sec-text-muted)">当前运行于「零幻觉确定性交叉规则引擎」；如需自然语言深度推理，可在上方「AI 模型配置」填入 DeepSeek / Gemini API Key 或在 Worker 配置 DEEPSEEK_API_KEY。</div>` : ''}
          </div>

          <div class="fh-sec-ai-grid">
            <div class="fh-sec-card" style="box-shadow:none">
              <div class="fh-sec-card-title" style="font-size:13px">交叉印证关键发现（Fact-Grounded）</div>
              <ul class="fh-sec-ai-list">
                ${(brief.resonanceFindings || []).map(item => `<li>${esc(item)}</li>`).join('')}
              </ul>
            </div>
            <div class="fh-sec-card" style="box-shadow:none">
              <div class="fh-sec-card-title" style="font-size:13px">大类资产与出行传导观察</div>
              <div class="fh-sec-watchlist">
                ${(brief.assetWatchlist || []).map(w => `
                  <div class="fh-sec-watch-row">
                    <div class="fh-sec-watch-top">
                      <span>${esc(w.asset)}</span>
                      <span class="fh-sec-tag">${esc(w.stance)}</span>
                    </div>
                    <div class="fh-sec-card-sub">${esc(w.driver)}</div>
                  </div>
                `).join('')}
              </div>
            </div>
          </div>
        ` : ''}

        <div style="margin-top:12px">
          <div class="fh-sec-card-title" style="font-size:13px;margin-bottom:8px">情景推演问答（基于当前四流实时快照）</div>
          <div class="fh-sec-presets">
            ${presets.map(p => `<button class="fh-sec-preset-btn" onclick="window.FinHubGlobalSecurity.askPreset('${esc(p)}')">${esc(p)}</button>`).join('')}
          </div>
          <div class="fh-sec-scenario-box">
            <input
              id="fh-sec-scenario-input"
              class="fh-sec-input"
              type="text"
              value="${esc(state.scenarioQuestion)}"
              placeholder="输入你的地缘安全情景推演问题（支持中文输入，回车或点击提交）..."
              oncompositionstart="window.FinHubGlobalSecurity.onImeStart('scenario')"
              oncompositionend="window.FinHubGlobalSecurity.onImeEnd('scenario', this)"
              oninput="window.FinHubGlobalSecurity.onSearchInput('scenario', this, event)"
              onkeydown="if(event.key==='Enter' && !event.isComposing){ window.FinHubGlobalSecurity.submitScenario(); }"
            />
            <button class="fh-sec-btn primary" ${state.aiLoading ? 'disabled' : ''} onclick="window.FinHubGlobalSecurity.submitScenario()">
              ${state.aiLoading ? '推演中...' : '发送推演'}
            </button>
          </div>
          ${brief?.scenarioAnswer ? `
            <div class="fh-sec-scenario-answer">
              <strong>AI 情景推演回复：</strong>${esc(brief.scenarioAnswer)}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function render() {
    const root = document.getElementById('global-security-module-root');
    if (!root) return;

    // Preserve active input focus & caret across re-renders (CJK IME safe)
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null;
    const activeId = activeEl && (activeEl.id === 'fh-sec-naval-search' || activeEl.id === 'fh-sec-scenario-input') ? activeEl.id : null;
    const selStart = activeId && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;
    const selEnd = activeId && typeof activeEl.selectionEnd === 'number' ? activeEl.selectionEnd : null;

    const snap = state.snapshot;
    if (!snap) {
      root.innerHTML = `<div class="fh-sec-root" data-theme="${esc(state.theme)}"><div class="fh-sec-card-sub">正在初始化全球安全四流 AI 监测台...</div></div>`;
      return;
    }

    const gsri = snap.gsri || {};
    const score = gsri.compositeScore ?? 50;
    const alert = gsri.alert || { code: 'L3', label: '区域戒备', labelEn: 'ELEVATED' };
    const gaugeCol = riskColor(score);
    const pillars = gsri.pillars || {};
    const flows = snap.flows || {};

    const pillarDefs = [
      { key: 'trade', tab: 'trade', title: '全球贸易流 (25%)', score: pillars.trade ?? 50, state: flows.trade?.sourceState, sub: `6 大海运咽喉 · ${flows.trade?.recentAlerts?.length || 0} 条72h事件` },
      { key: 'capital', tab: 'capital', title: '全球资金流 (25%)', score: pillars.capital ?? 45, state: flows.capital?.sourceState, sub: flows.capital?.regime?.label || '避险行情同步中' },
      { key: 'aviation', tab: 'aviation', title: '全球航班流 (20%)', score: pillars.aviation ?? 50, state: flows.aviation?.sourceState, sub: flows.aviation?.liveZones > 0 ? `OpenSky 实时空域 ${flows.aviation.liveZones}/4` : 'NOTAM 禁飞/绕飞监测' },
      { key: 'naval', tab: 'naval', title: '美军舰队 OSINT (30%)', score: pillars.naval ?? 55, state: flows.naval?.sourceState, sub: `前沿公开部署 ${flows.naval?.deployedCarriersCount ?? 0} 航母 / ${flows.naval?.deployedTotalCount ?? 0} 编队` }
    ];

    root.innerHTML = `
      <div class="fh-sec-root" data-theme="${esc(state.theme)}">
        <div class="fh-sec-topbar">
          <div class="fh-sec-title-group">
            <span class="fh-sec-eyebrow">FINHUB GLOBAL SECURITY & FOUR-FLOW AI RADAR</span>
            <h3 class="fh-sec-headline">全球安全态势四流交叉监测台（贸易 · 资金 · 航班 · 美军舰队 OSINT）</h3>
            <div class="fh-sec-sub">最近同步：${esc(snap.fetchedAt || '—')}${snap.cached ? ' · KV 缓存命中' : ' · 实时拉取'} · 事实遥测与 AI 研判严格分区</div>
          </div>
          <div class="fh-sec-controls">
            <button class="fh-sec-btn ${state.theme === 'light' ? 'active' : ''}" onclick="window.FinHubGlobalSecurity.setTheme('light')">画廊白</button>
            <button class="fh-sec-btn ${state.theme === 'dark' ? 'active' : ''}" onclick="window.FinHubGlobalSecurity.setTheme('dark')">战术黑</button>
            <button class="fh-sec-btn" ${state.loading ? 'disabled' : ''} onclick="window.FinHubGlobalSecurity.refreshLive()">
              ${state.loading ? '同步四流中...' : '↻ 强制刷新四流'}
            </button>
            <button class="fh-sec-btn primary" onclick="window.FinHubGlobalSecurity.openPoster('diorama_3d')">🏔 3D纸雕动态海报</button>
          </div>
        </div>

        <div class="fh-sec-hero-grid">
          <div class="fh-sec-gauge-card">
            <div class="fh-sec-gauge-wrap">
              ${renderGaugeSvg(score, gaugeCol)}
              <div class="fh-sec-gauge-val">${score}</div>
            </div>
            <div class="fh-sec-alert-pill" style="background:${gaugeCol}22;color:${gaugeCol}">
              ${esc(alert.code)} · ${esc(alert.label)} (${esc(alert.labelEn || '')})
            </div>
            <div class="fh-sec-card-sub">GSRI 全球安全综合风险指数 (0–100)</div>
          </div>

          <div class="fh-sec-pillars-grid">
            ${pillarDefs.map(p => {
              const c = riskColor(p.score);
              const badgeCls = p.state === 'LIVE' ? 'live' : (p.state === 'OSINT_FEED' || p.state === 'OSINT_LIVE' ? 'osint' : '');
              const badgeTxt = p.state === 'LIVE' ? 'LIVE' : (p.state === 'OSINT_FEED' || p.state === 'OSINT_LIVE' ? 'OSINT' : '基线');
              return `
                <div class="fh-sec-pillar-card" onclick="window.FinHubGlobalSecurity.setTab('${p.tab}')">
                  <div class="fh-sec-pillar-head">
                    <span>${esc(p.title)}</span>
                    <span class="fh-sec-source-tag ${badgeCls}">${badgeTxt}</span>
                  </div>
                  <div class="fh-sec-pillar-score" style="color:${c}">${p.score}</div>
                  <div class="fh-sec-pillar-bar"><span style="width:${p.score}%;background:${c}"></span></div>
                  <div class="fh-sec-card-sub">${esc(p.sub)}</div>
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="fh-sec-resonance-strip">
          ${(snap.resonanceSignals || []).map(sig => `
            <div class="fh-sec-resonance-item sev-${esc(sig.severity)}">
              <div class="fh-sec-resonance-title">${esc(sig.title)}</div>
              <div class="fh-sec-resonance-detail">${esc(sig.detail)}</div>
            </div>
          `).join('')}
        </div>

        <div class="fh-sec-map-layout">
          <div class="fh-sec-map-card">
            <div class="fh-sec-layer-bar">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="fh-sec-card-title" style="font-size:13.5px">全球四流叠加态势图</div>
                <div class="fh-sec-mode-pill">
                  <button class="${state.mapViewMode === '3d' ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.setMapViewMode('3d')">✨ 3D 纸雕动态版</button>
                  <button class="${state.mapViewMode === '2d' ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.setMapViewMode('2d')">🗺 平面点选图</button>
                </div>
              </div>
              <div class="fh-sec-layer-toggles">
                <button class="fh-sec-layer-chip ${state.layers.trade ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.toggleLayer('trade')"><span class="fh-sec-dot" style="background:#EA580C"></span>贸易咽喉</button>
                <button class="fh-sec-layer-chip ${state.layers.aviation ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.toggleLayer('aviation')"><span class="fh-sec-dot" style="background:#D97706"></span>航班空域</button>
                <button class="fh-sec-layer-chip ${state.layers.naval ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.toggleLayer('naval')"><span class="fh-sec-dot" style="background:#1D4ED8"></span>美军舰队 OSINT</button>
                <button class="fh-sec-layer-chip ${state.layers.capital ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.toggleLayer('capital')"><span class="fh-sec-dot" style="background:#7C3AED"></span>避险资金流</button>
              </div>
            </div>
            <div class="fh-sec-svg-wrap">
              ${state.mapViewMode === '3d'
                ? `<canvas id="fh-sec-3d-canvas" width="960" height="460" style="width:100%;height:auto;display:block;cursor:grab;"></canvas>`
                : renderWorldMapSvg(snap)}
            </div>
            <div class="fh-sec-map-note">
              <span>${state.mapViewMode === '3d'
                ? '按住画面拖拽可 3D 视差欣赏 · 纸雕柱高=咽喉风险分 · 光粒=贸易干线 · 高空弧=避险资金 · ◆=美军战区 OSINT'
                : '● 圆点=6大贸易咽喉（数值为风险分） · 虚线框=民航敏感空域 · ◆ 菱形=美军航母/两栖群公开战区中心（非实时 GPS）'}</span>
              <span style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;">
                ${state.mapViewMode === '3d' ? `
                  <button class="fh-sec-btn" style="padding:3px 8px;font-size:11px;" onclick="window.FinHubGlobalSecurity.toggleStagePlay()">${state.stagePlaying ? '⏸ 暂停运镜' : '▶ 继续运镜'}</button>
                  <button class="fh-sec-btn" style="padding:3px 8px;font-size:11px;" onclick="window.FinHubGlobalSecurity.resetStageView()">↺ 重置视角</button>
                ` : ''}
                <button class="fh-sec-btn" style="padding:3px 9px;font-size:11px;" onclick="window.FinHubGlobalSecurity.copyShareText()">📋 分享文案</button>
                <button class="fh-sec-btn primary" style="padding:3px 9px;font-size:11px;" onclick="window.FinHubGlobalSecurity.openPoster('${state.mapViewMode === '3d' ? 'diorama_3d' : 'radar_overview'}')">${state.mapViewMode === '3d' ? '🎬 导出3D视频/PNG' : '🖼 导出态势图'}</button>
              </span>
            </div>
          </div>
          ${renderInspector(snap)}
        </div>

        <div class="fh-sec-tabs" style="align-items:center;">
          <button class="fh-sec-tab ${state.activeTab === 'theaters' ? 'active' : ''}" onclick="window.FinHubGlobalSecurity.setTab('theaters')">6 大热点战区 (${(gsri.theaters || []).length})</button>
          <button class="fh-sec-tab ${state.activeTab === 'trade' ? 'active' : ''}" onclick="window.FinHubGlobalSecurity.setTab('trade')">贸易流与咽喉</button>
          <button class="fh-sec-tab ${state.activeTab === 'capital' ? 'active' : ''}" onclick="window.FinHubGlobalSecurity.setTab('capital')">资金流与避险 (${flows.capital?.liveCount ?? 0}/${flows.capital?.totalCount ?? 12})</button>
          <button class="fh-sec-tab ${state.activeTab === 'aviation' ? 'active' : ''}" onclick="window.FinHubGlobalSecurity.setTab('aviation')">航班流与空域</button>
          <button class="fh-sec-tab ${state.activeTab === 'naval' ? 'active' : ''}" onclick="window.FinHubGlobalSecurity.setTab('naval')">美军舰队 OSINT (${(flows.naval?.vessels || []).length})</button>
          <button class="fh-sec-btn primary" style="margin-left:auto;" onclick="window.FinHubGlobalSecurity.openActiveTabPoster()">🖼 导出当前模块海报</button>
        </div>

        <div class="fh-sec-tab-body">
          ${renderActiveTabBody(snap)}
        </div>

        ${renderAiCockpit(snap)}

        <div class="fh-sec-disclaimer">
          <strong>口径与免责声明：</strong>${esc(snap.disclaimer || state.baseline?.methodology?.disclaimer || '')}
        </div>
      </div>
    `;

    if (activeId) {
      const nextEl = document.getElementById(activeId);
      if (nextEl) {
        nextEl.focus();
        if (selStart != null && selEnd != null && typeof nextEl.setSelectionRange === 'function') {
          try { nextEl.setSelectionRange(selStart, selEnd); } catch (_) {}
        }
      }
    }

    mount3DStageCanvas();
  }

  function onImeStart(key) {
    state.composingMap[key] = true;
  }

  function onImeEnd(key, el) {
    state.composingMap[key] = false;
    if (key === 'naval') {
      state.navalSearch = el.value;
      render();
    } else if (key === 'scenario') {
      state.scenarioQuestion = el.value;
    }
  }

  function onSearchInput(key, el, ev) {
    if (state.composingMap[key] || (ev && ev.isComposing)) return;
    if (key === 'naval') {
      state.navalSearch = el.value;
      render();
    } else if (key === 'scenario') {
      state.scenarioQuestion = el.value;
    }
  }

  window.FinHubGlobalSecurity = {
    init,
    render,
    getState: () => state,
    setTheme,
    setTab,
    toggleLayer,
    selectEntity,
    setMapViewMode: (m) => {
      state.mapViewMode = m === '2d' ? '2d' : '3d';
      if (state.mapViewMode === '3d') {
        stageStartMs = Date.now();
        state.stagePlaying = true;
      }
      render();
    },
    toggleStagePlay: () => {
      state.stagePlaying = !state.stagePlaying;
      if (state.stagePlaying) stageStartMs = Date.now() - 1600;
      render();
    },
    resetStageView: () => {
      state.stageDragPitch = 0;
      state.stageDragYaw = 0;
      stageStartMs = Date.now();
      render();
    },
    copyShareText: () => {
      if (window.FinHubSecurityPoster && typeof window.FinHubSecurityPoster.copyShareText === 'function') {
        return window.FinHubSecurityPoster.copyShareText();
      }
      return '';
    },
    openPoster: (layoutId, formatId) => {
      if (window.FinHubSecurityPoster) window.FinHubSecurityPoster.openPoster(layoutId || 'diorama_3d', formatId);
    },
    openActiveTabPoster: () => {
      const map = {
        theaters: 'theaters_6',
        trade: 'trade_chokepoints',
        capital: 'capital_safe_haven',
        aviation: 'aviation_airspace',
        naval: 'naval_osint'
      };
      const lay = map[state.activeTab] || 'radar_overview';
      if (window.FinHubSecurityPoster) window.FinHubSecurityPoster.openPoster(lay);
    },
    refreshLive: () => fetchLiveRadar(true),
    runAiBrief: (force) => fetchAiBrief(state.scenarioQuestion, Boolean(force)),
    askPreset: (q) => {
      state.scenarioQuestion = q;
      fetchAiBrief(q, true);
    },
    submitScenario: () => {
      const el = document.getElementById('fh-sec-scenario-input');
      if (el) state.scenarioQuestion = el.value;
      fetchAiBrief(state.scenarioQuestion, true);
    },
    toggleKeyConfig: () => {
      state.showKeyConfig = !state.showKeyConfig;
      render();
    },
    updateAiConfig: (field, val) => {
      if (['aiProvider', 'customApiKey', 'customBaseUrl', 'customModel'].includes(field)) {
        state[field] = val;
        if (field === 'aiProvider') render();
      }
    },
    setNavalFilter: (val) => {
      state.navalStatusFilter = val;
      render();
    },
    onImeStart,
    onImeEnd,
    onSearchInput
  };
})();
