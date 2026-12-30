/* FinHub Global Security & Four-Flow AI Radar Frontend Module
 * Monitors Trade Chokepoints, Capital Flows, Aviation Airspaces, and US Naval OSINT
 * Strict Zero-Beige Gallery White / Tactical Obsidian Dark dual theme, IME-safe search
 */
(function () {
  'use strict';

  const STORAGE_THEME_KEY = 'finhub_security_theme_v1';

  function detectSiteTheme() {
    if (typeof window !== 'undefined' && window.FinHubPerf && typeof window.FinHubPerf.isDarkTheme === 'function') {
      return window.FinHubPerf.isDarkTheme() ? 'dark' : 'light';
    }
    const b = typeof document !== 'undefined' ? document.body : null;
    const t = b && b.getAttribute('data-theme');
    return (t === 'evening' || t === 'wallstreet' || t === 'obsidian') ? 'dark' : 'light';
  }

  const state = {
    initialized: false,
    loading: false,
    aiLoading: false,
    theme: detectSiteTheme(),
    mapViewMode: '3d', // '3d' (6-layer animated relief sandbox) | '2d' (clickable real-geo SVG)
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
    navalFactionFilter: 'all', // all | usn | plan
    navalStatusFilter: 'all', // all | deployed | underway | inport | maintenance
    activeFleetDossier: null, // null | '7th' | '5th' | '6th' | '2nd' | '3rd' | '4th'
    dossierHighlightHull: null,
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
  let stageVisObs = null;

  function stopStageLoop() {
    if (stageRafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(stageRafId);
    }
    stageRafId = null;
    if (stageVisObs) {
      stageVisObs.disconnect();
      stageVisObs = null;
    }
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
        material: state.theme === 'dark' ? 'obsidian_dark' : 'editorial_light',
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
      let lastDraw = 0;
      const tick = (now) => {
        if (state.mapViewMode !== '3d' || !state.stagePlaying || document.getElementById('fh-sec-3d-canvas') !== canvas) {
          stageRafId = null;
          return;
        }
        if (stageVisObs && !stageVisObs.isVisible()) {
          stageRafId = null;
          return;
        }
        const minInterval = dragging ? 16 : 33;
        if ((!dragging && window.FinHubPerf && window.FinHubPerf.isScrolling()) || (now - lastDraw < minInterval)) {
          stageRafId = requestAnimationFrame(tick);
          return;
        }
        lastDraw = now;
        drawFrame();
        stageRafId = requestAnimationFrame(tick);
      };
      if (window.FinHubPerf && typeof window.FinHubPerf.observeVisibility === 'function') {
        stageVisObs = window.FinHubPerf.observeVisibility(canvas, (vis) => {
          if (vis && state.mapViewMode === '3d' && state.stagePlaying && !stageRafId && document.getElementById('fh-sec-3d-canvas') === canvas) {
            lastDraw = 0;
            stageRafId = requestAnimationFrame(tick);
          } else if (!vis && stageRafId && typeof cancelAnimationFrame === 'function') {
            cancelAnimationFrame(stageRafId);
            stageRafId = null;
          }
        });
      }
      if (!stageVisObs || stageVisObs.isVisible()) {
        stageRafId = requestAnimationFrame(tick);
      }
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
    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && !window.__fhSecEscBound) {
      window.__fhSecEscBound = true;
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && state.activeFleetDossier) {
          state.activeFleetDossier = null;
          state.dossierHighlightHull = null;
          render();
        }
      });
      window.addEventListener('finhub:themechange', (e) => {
        const nextTheme = e && e.detail && e.detail.isDark ? 'dark' : 'light';
        if (state.theme !== nextTheme) {
          state.theme = nextTheme;
          render();
        }
      });
    }
    if (typeof window !== 'undefined' && window.FinHubWorldGeo) {
      window.FinHubWorldGeo.onLoaded(() => render());
      window.FinHubWorldGeo.ensureLoaded();
    }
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
      const url = force ? `/api/security-radar?force=1&_t=${Date.now()}` : '/api/security-radar';
      const res = await fetch(url, { cache: force ? 'no-store' : 'default' });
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
    if (!state.aiBrief || force) {
      fetchAiBrief('', Boolean(force));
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

  function setTheme(next, opts) {
    state.theme = next === 'dark' ? 'dark' : 'light';
    try { localStorage.setItem(STORAGE_THEME_KEY, state.theme); } catch (_) {}
    if ((!opts || !opts.fromPoster) && typeof window !== 'undefined' && window.FinHubSecurityPoster && typeof window.FinHubSecurityPoster.setTheme === 'function') {
      window.FinHubSecurityPoster.setTheme(state.theme === 'dark' ? 'obsidian_dark' : 'editorial_light', { fromMain: true });
    }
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
    const geo = typeof window !== 'undefined' ? window.FinHubWorldGeo : null;
    const isDark = state.theme === 'dark';
    const cps = snap?.flows?.trade?.chokepoints || [];
    const zones = snap?.flows?.aviation?.zones || [];
    const vessels = snap?.flows?.naval?.vessels || [];
    const sel = state.selectedEntity;

    const toXY = (lon, lat) => (geo && typeof geo.projectRobinson === 'function' ? geo.projectRobinson(lon, lat) : proj(lon, lat));

    // SVG defs: diagonal hatch patterns for L1/L2/L3 + directional arrowhead marker + soft light-mode coastline shadow
    const capStart = isDark ? '#A855F7' : '#6D4AFF';
    const capEnd = isDark ? '#38BDF8' : '#2563EB';
    const tradeCol = isDark ? '#F59E0B' : '#D96B27';
    const tradeHot = isDark ? '#FBBF24' : '#EA580C';
    const usnCol = isDark ? '#38BDF8' : '#1D4ED8';

    const defsSvg = `
      <defs>
        <pattern id="fh-hatch-l1" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="${isDark ? 'rgba(248,113,113,0.48)' : 'rgba(220,38,38,0.38)'}" stroke-width="1.6" />
        </pattern>
        <pattern id="fh-hatch-l2" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="${isDark ? 'rgba(251,191,36,0.45)' : 'rgba(217,119,6,0.36)'}" stroke-width="1.5" />
        </pattern>
        <pattern id="fh-hatch-l3" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="${isDark ? 'rgba(125,211,252,0.42)' : 'rgba(37,99,235,0.32)'}" stroke-width="1.5" />
        </pattern>
        <marker id="fh-cap-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.2 L 9 5 L 0 8.8 z" fill="${capEnd}" />
        </marker>
        <linearGradient id="fh-cap-grad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${capStart}" />
          <stop offset="100%" stop-color="${capEnd}" />
        </linearGradient>
        <filter id="fh-land-shadow" x="-2%" y="-2%" width="104%" height="106%">
          <feDropShadow dx="1.5" dy="2.5" stdDeviation="2" flood-color="#0F172A" flood-opacity="${isDark ? '0.45' : '0.12'}" />
        </filter>
      </defs>
    `;

    // Real Robinson 30° Graticule
    let gridSvg = '';
    if (geo && typeof geo.getGraticuleLines === 'function') {
      const grat = geo.getGraticuleLines(30, 30);
      const mPaths = grat.meridians.map(m =>
        `<path d="${m.pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ')}" fill="none" stroke="var(--sec-map-grid)" stroke-width="0.75" />`
      ).join('');
      const pPaths = grat.parallels.map(p =>
        `<path d="${p.pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ')}" fill="none" stroke="var(--sec-map-grid)" stroke-width="0.75" />`
      ).join('');
      gridSvg = `<g data-layer="graticule">${mPaths}${pPaths}</g>`;
    }

    // Real Natural Earth 110m 176 Countries
    const countries = (geo && geo.isLoaded()) ? geo.getCountries() : [];
    const landSvg = countries.length
      ? `<g data-layer="land" filter="url(#fh-land-shadow)">${countries.map(c =>
          `<path d="${c.d}" fill="var(--sec-map-land)" stroke="var(--sec-map-land-stroke)" stroke-width="0.75" stroke-linejoin="round" />`
        ).join('')}</g>`
      : WORLD_CONTINENTS.map(pts =>
          `<path d="${polyPath(pts)}" fill="var(--sec-map-land)" stroke="var(--sec-map-land-stroke)" stroke-width="0.9" stroke-linejoin="round" />`
        ).join('');

    // Layer 2: Sensitive Airspace Hatched Polygons (L1 / L2 / L3)
    let aviationSvg = '';
    if (state.layers.aviation && geo) {
      const airDefs = geo.AIRSPACE_POLYGONS || {};
      aviationSvg = `<g data-layer="aviation">` + zones.map(z => {
        const def = airDefs[z.id];
        if (!def) return '';
        const pts = def.poly.map(ll => toXY(ll[0], ll[1]));
        const polyStr = pts.map(p => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        const col = def.level === 1 ? (isDark ? '#EF4444' : '#DC2626') : def.level === 2 ? (isDark ? '#F59E0B' : '#D97706') : (isDark ? '#38BDF8' : '#2563EB');
        const fillBase = def.level === 1 ? (isDark ? 'rgba(239,68,68,0.22)' : 'rgba(220,38,38,0.14)') : def.level === 2 ? (isDark ? 'rgba(245,158,11,0.20)' : 'rgba(217,119,6,0.14)') : (isDark ? 'rgba(56,189,248,0.18)' : 'rgba(37,99,235,0.12)');
        const patId = def.level === 1 ? 'fh-hatch-l1' : def.level === 2 ? 'fh-hatch-l2' : 'fh-hatch-l3';
        const isSel = sel?.kind === 'airspace' && sel.id === z.id;
        let cx = 0, cy = 0;
        pts.forEach(p => { cx += p[0]; cy += p[1]; });
        cx /= pts.length; cy /= pts.length;
        return `
          <g style="cursor:pointer" onclick="window.FinHubGlobalSecurity.selectEntity('airspace','${esc(z.id)}')">
            <polygon points="${polyStr}" fill="${fillBase}" stroke="${col}" stroke-width="${isSel ? 2.1 : 1.25}" />
            <polygon points="${polyStr}" fill="url(#${patId})" />
            <text x="${cx.toFixed(1)}" y="${(cy + 3).toFixed(1)}" text-anchor="middle" font-size="10" font-weight="800" fill="${col}">${esc(def.badge)}</text>
          </g>
        `;
      }).join('') + `</g>`;
    }

    // Layer 1: Maritime Trade Lanes (strict ±180° antimeridian splitting — zero cross-screen straight lines)
    let tradeSvg = '';
    if (state.layers.trade && geo) {
      const cpScoreMap = {};
      cps.forEach(c => { cpScoreMap[c.id] = Number(c.riskScore || 50); });
      const routePaths = (geo.REAL_TRADE_ROUTES || []).map(r => {
        const risk = cpScoreMap[r.chokepointId] || 50;
        const lw = r.detour ? 1.8 : (2.3 + (risk / 100) * 1.9);
        const col = risk >= 60 ? tradeHot : tradeCol;
        const segs = geo.splitRouteAtAntimeridian(r.points);
        return segs.map(seg => {
          const smoothLL = typeof geo.sampleCatmullRom === 'function' ? geo.sampleCatmullRom(seg, 4) : seg;
          const pts = smoothLL.map(ll => toXY(ll[0], ll[1]));
          const d = geo.pointsToSmoothSvgPath(pts);
          const dash = r.detour ? 'stroke-dasharray="5 4"' : '';
          return `
            ${isDark ? `<path d="${d}" fill="none" stroke="${col}" stroke-opacity="0.22" stroke-width="${(lw * 2.1).toFixed(1)}" stroke-linecap="round" ${dash} />` : ''}
            <path d="${d}" fill="none" stroke="${col}" stroke-opacity="0.92" stroke-width="${lw.toFixed(1)}" stroke-linecap="round" ${dash} />
          `;
        }).join('');
      }).join('');

      // Collision-free leader-line callout pills for all 6 chokepoints
      const rawCallouts = cps.map(cp => {
        const [px, py] = toXY(cp.lon, cp.lat);
        const anchor = geo.CHOKEPOINT_CALLOUT_ANCHORS[cp.id] || { dx: 0, dy: -34, shortZh: cp.name.split('/')[0].trim() };
        const bw = Math.max(66, anchor.shortZh.length * 10.5 + 22);
        const bh = 34;
        return { cp, shortZh: anchor.shortZh, px, py, bx: px + anchor.dx - bw / 2, by: py + anchor.dy - bh / 2, bw, bh };
      });
      const placed = geo.resolveCalloutCollisions(rawCallouts, { x: 8, y: 8, w: 944, h: 454 });

      const cpNodes = placed.map(it => {
        const cp = it.cp;
        const col = riskColor(cp.riskScore);
        const isSel = sel?.kind === 'chokepoint' && sel.id === cp.id;
        const cx = it.bx + it.bw / 2;
        const cy = it.by + it.bh / 2;
        return `
          <g style="cursor:pointer" onclick="window.FinHubGlobalSecurity.selectEntity('chokepoint','${esc(cp.id)}')">
            <line x1="${it.px.toFixed(1)}" y1="${it.py.toFixed(1)}" x2="${cx.toFixed(1)}" y2="${cy.toFixed(1)}" stroke="${isDark ? 'rgba(245,158,11,0.55)' : 'rgba(100,116,139,0.55)'}" stroke-width="1.15" />
            <circle cx="${it.px.toFixed(1)}" cy="${it.py.toFixed(1)}" r="${isSel ? 12 : 9.5}" fill="${col}" fill-opacity="0.26" />
            <circle cx="${it.px.toFixed(1)}" cy="${it.py.toFixed(1)}" r="${isSel ? 6 : 5}" fill="${col}" stroke="#FFFFFF" stroke-width="1.4" />
            <rect x="${it.bx.toFixed(1)}" y="${it.by.toFixed(1)}" width="${it.bw.toFixed(1)}" height="${it.bh}" rx="6"
              fill="${isDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.96)'}"
              stroke="${isSel ? col : (isDark ? 'rgba(148,163,184,0.34)' : '#CBD5E1')}" stroke-width="${isSel ? 1.6 : 1}" />
            <text x="${cx.toFixed(1)}" y="${(it.by + 13).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="var(--sec-text)">${esc(it.shortZh)}</text>
            <text x="${cx.toFixed(1)}" y="${(it.by + 27).toFixed(1)}" text-anchor="middle" font-size="11" font-weight="800" fill="${col}">${cp.riskScore}</text>
          </g>
        `;
      }).join('');
      tradeSvg = `<g data-layer="trade">${routePaths}${cpNodes}</g>`;
    }

    // Layer 3: Elevated Safe-Haven Capital Flow Arcs + Financial Hubs
    let capitalSvg = '';
    if (state.layers.capital && geo) {
      const arcs = (geo.REAL_CAPITAL_ARCS || []).map(a => {
        const [x1, y1] = toXY(a.from[0], a.from[1]);
        const [x2, y2] = toXY(a.to[0], a.to[1]);
        const mx = (x1 + x2) / 2;
        const my = Math.min(y1, y2) - (a.lift2d || 44);
        return `<path d="M ${x1.toFixed(1)} ${y1.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${x2.toFixed(1)} ${y2.toFixed(1)}" fill="none" stroke="url(#fh-cap-grad)" stroke-width="2" stroke-opacity="0.88" stroke-dasharray="6 4" marker-end="url(#fh-cap-arrow)" />`;
      }).join('');
      const hubs = (geo.SAFE_HAVEN_HUBS || []).map(h => {
        const [hx, hy] = toXY(h.lon, h.lat);
        const dx = h.align === 'right' ? -7 : 7;
        const anchor = h.align === 'right' ? 'end' : 'start';
        return `
          <circle cx="${hx.toFixed(1)}" cy="${hy.toFixed(1)}" r="3.2" fill="${capEnd}" stroke="#FFFFFF" stroke-width="1" />
          <text x="${(hx + dx).toFixed(1)}" y="${(hy + (h.id === 'nyc' ? 11 : -6)).toFixed(1)}" text-anchor="${anchor}" font-size="9.5" font-weight="700" fill="${isDark ? '#E2E8F0' : '#1E293B'}">${esc(h.name)}</text>
        `;
      }).join('');
      capitalSvg = `<g data-layer="capital">${arcs}${hubs}</g>`;
    }

    // Layer 4: US Naval Fleet OSINT Diamond Beacons
    let navalSvg = '';
    if (state.layers.naval) {
      const offsets = (geo && geo.NAVAL_MAP_OFFSETS) || {};
      const shown = vessels.filter(v => v.statusLevel !== 'inport');
      navalSvg = `<g data-layer="naval">` + shown.map(v => {
        const pos = offsets[v.hull] || { lon: v.lon, lat: v.lat, dx: 0, dy: 14 };
        const [x, y] = toXY(pos.lon, pos.lat);
        const isSel = sel?.kind === 'naval' && sel.id === v.hull;
        const pts = `${x.toFixed(1)},${(y - 6.5).toFixed(1)} ${(x + 6.5).toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${(y + 6.5).toFixed(1)} ${(x - 6.5).toFixed(1)},${y.toFixed(1)}`;
        return `
          <g style="cursor:pointer" onclick="window.FinHubGlobalSecurity.selectEntity('naval','${esc(v.hull)}')">
            ${isSel ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="${usnCol}" fill-opacity="0.28" />` : ''}
            <polygon points="${pts}" fill="${usnCol}" stroke="#FFFFFF" stroke-width="1.3" />
            <text x="${(x + (pos.dx || 0) * 0.35).toFixed(1)}" y="${(y + 15).toFixed(1)}" text-anchor="middle" font-size="9" font-weight="800" fill="${isDark ? '#BAE6FD' : '#1E3A8A'}">${esc(v.hull)}</text>
          </g>
        `;
      }).join('') + `</g>`;
    }

    // Layer 5: Real-Time Breaking Security Event Pulse Markers (e.g. Havana/Cuba or any global flashpoint)
    const breakingList = (snap.breakingEvents || []).filter(e =>
      (e.severity === 'CRITICAL' || e.severity === 'HIGH') &&
      Number.isFinite(e.lat) && Number.isFinite(e.lon)
    );
    const seenLocs = new Set();
    const pinnedBreaking = [];
    for (const ev of breakingList) {
      const k = `${Math.round(ev.lat)}:${Math.round(ev.lon)}`;
      if (seenLocs.has(k)) continue;
      seenLocs.add(k);
      pinnedBreaking.push(ev);
      if (pinnedBreaking.length >= 4) break;
    }
    const breakingSvg = pinnedBreaking.length ? `<g data-layer="breaking">` + pinnedBreaking.map(ev => {
      const [bx, by] = toXY(ev.lon, ev.lat);
      const col = ev.severity === 'CRITICAL' ? '#DC2626' : '#EA580C';
      const isSel = sel?.kind === 'breaking' && sel.id === ev.id;
      const lbl = String(ev.locationLabel || '突发热点').slice(0, 10);
      const bw = Math.max(66, lbl.length * 10 + 18);
      return `
        <g style="cursor:pointer" onclick="window.FinHubGlobalSecurity.selectEntity('breaking','${esc(ev.id)}')">
          <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="${isSel ? 17 : 14}" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="1.2" stroke-dasharray="3 2" />
          <circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="5.5" fill="${col}" stroke="#FFFFFF" stroke-width="1.6" />
          <rect x="${(bx - bw / 2).toFixed(1)}" y="${(by - 28).toFixed(1)}" width="${bw}" height="18" rx="9" fill="${col}" stroke="#FFFFFF" stroke-width="1" />
          <text x="${bx.toFixed(1)}" y="${(by - 15.5).toFixed(1)}" text-anchor="middle" font-size="9.2" font-weight="800" fill="#FFFFFF">⚡ ${esc(lbl)}</text>
        </g>
      `;
    }).join('') + `</g>` : '';

    return `
      <svg viewBox="0 0 960 470" role="img" aria-label="全球安全四流态势图">
        ${defsSvg}
        ${gridSvg}
        ${landSvg}
        ${aviationSvg}
        ${tradeSvg}
        ${capitalSvg}
        ${navalSvg}
        ${breakingSvg}
      </svg>
    `;
  }

  function renderFiveItemLegendHtml() {
    const isDark = state.theme === 'dark';
    const tradeCol = isDark ? '#F59E0B' : '#D96B27';
    const capCol = isDark ? '#A855F7' : '#6D4AFF';
    const airCol = isDark ? '#EF4444' : '#DC2626';
    const usnCol = isDark ? '#38BDF8' : '#1D4ED8';
    return `
      <div class="fh-sec-legend-bar" aria-label="全球安全四流图例">
        <div class="fh-sec-legend-item">
          <svg width="24" height="14" viewBox="0 0 24 14"><line x1="1" y1="7" x2="23" y2="7" stroke="${tradeCol}" stroke-width="3.2" stroke-linecap="round" /></svg>
          <span><strong>海上贸易航线</strong><em>线宽=咽喉承压</em></span>
        </div>
        <div class="fh-sec-legend-item">
          <svg width="26" height="14" viewBox="0 0 26 14"><path d="M1 11 Q13 0 22 7" fill="none" stroke="${capCol}" stroke-width="2" stroke-dasharray="3.5 2.5" /><polygon points="25,8 19,4 20,10" fill="${usnCol}" /></svg>
          <span><strong>避险资金流向</strong><em>流向避险枢纽</em></span>
        </div>
        <div class="fh-sec-legend-item">
          <svg width="20" height="14" viewBox="0 0 20 14"><rect x="1" y="1" width="18" height="12" rx="2.5" fill="${airCol}26" stroke="${airCol}" stroke-width="1.2" /><line x1="3" y1="13" x2="11" y2="1" stroke="${airCol}" stroke-width="1.1" /><line x1="9" y1="13" x2="17" y2="1" stroke="${airCol}" stroke-width="1.1" /></svg>
          <span><strong>敏感/禁飞空域</strong><em>L1–L3 分级</em></span>
        </div>
        <div class="fh-sec-legend-item">
          <svg width="18" height="14" viewBox="0 0 18 14"><circle cx="9" cy="7" r="6" fill="${tradeCol}33" /><circle cx="9" cy="7" r="3.6" fill="${tradeCol}" /><circle cx="9" cy="7" r="1.4" fill="#FFF" /></svg>
          <span><strong>全球贸易咽喉节点</strong><em>数值=风险分</em></span>
        </div>
        <div class="fh-sec-legend-item">
          <svg width="16" height="14" viewBox="0 0 16 14"><polygon points="8,1 14,7 8,13 2,7" fill="${usnCol}" stroke="#FFF" stroke-width="1" /></svg>
          <span><strong>舰队公开战区 OSINT</strong><em>非实时 GPS</em></span>
        </div>
      </div>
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
      const liveList = snap.flows?.naval?.vessels || [];
      const assets = typeof window !== 'undefined' ? window.FinHubNavalAssets : null;
      const mergedList = assets ? assets.mergeUsnWithOsint(liveList) : liveList;
      const v = mergedList.find(n => n.hull === sel.id) || liveList.find(n => n.hull === sel.id);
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

    if (sel?.kind === 'breaking') {
      const ev = (snap.breakingEvents || []).find(b => b.id === sel.id);
      if (ev) {
        const col = ev.severity === 'CRITICAL' ? '#DC2626' : (ev.severity === 'HIGH' ? '#EA580C' : '#D97706');
        return `
          <div class="fh-sec-inspector">
            <div class="fh-sec-card-head">
              <div>
                <div class="fh-sec-eyebrow">48h 全球突发安全快讯 · ${esc(ev.theaterName || '全球热点')}</div>
                <h4 class="fh-sec-inspector-title">${esc(ev.locationLabel || '突发事态')}</h4>
              </div>
              <span class="fh-sec-badge" style="background:${col}22;color:${col}">${esc(ev.severity)} · ${ev.score}/100</span>
            </div>
            <div class="fh-sec-card-sub" style="font-weight:700;color:var(--sec-text);line-height:1.45">${esc(ev.title)}</div>
            ${ev.snippet ? `<div class="fh-sec-card-sub">${esc(ev.snippet)}</div>` : ''}
            <div class="fh-sec-kv-list">
              <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">权威信源</div><div class="fh-sec-kv-v">${esc((ev.sources || [ev.source]).join(' / '))}</div></div>
              <div class="fh-sec-kv-box"><div class="fh-sec-kv-k">捕捉日期</div><div class="fh-sec-kv-v">${esc(ev.date || '-')}</div></div>
            </div>
            ${ev.url ? `
              <a class="fh-sec-alert-link" href="${esc(safeHref(ev.url))}" target="_blank" rel="noopener noreferrer">
                <span>查看原始权威报道原文</span>
                <span style="white-space:nowrap;opacity:0.75">${esc(ev.source)} ↗</span>
              </a>
            ` : ''}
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
                ${th.breakingEvents?.length ? `
                  <div class="fh-sec-theater-brk">
                    ${th.breakingEvents.slice(0, 2).map(ev => `
                      <a class="fh-sec-alert-link" href="${esc(safeHref(ev.url))}" target="_blank" rel="noopener noreferrer">
                        <span><strong>[${esc(ev.severity === 'CRITICAL' ? '紧急' : '快讯')}]</strong> ${esc(ev.title.slice(0, 68))}</span>
                        <span style="white-space:nowrap;opacity:0.75">${esc(ev.source)}</span>
                      </a>
                    `).join('')}
                  </div>
                ` : ''}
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

    // Tab 5: USN & PLAN Capital Fleet Public Dossier (IME-safe search + 6-cell specs + blueprint silhouettes)
    const nav = snap.flows?.naval || {};
    const assets = typeof window !== 'undefined' ? window.FinHubNavalAssets : null;
    const isDark = state.theme === 'dark';
    const usnAll = assets ? assets.mergeUsnWithOsint(nav.vessels || []) : (nav.vessels || []);
    const planAll = assets ? assets.PLAN_FLEET : [];

    const q = state.navalSearch.trim().toLowerCase();
    const matchShip = (s) => {
      if (state.navalStatusFilter !== 'all' && s.statusLevel !== state.navalStatusFilter) return false;
      if (!q) return true;
      return `${s.hull} ${s.name} ${s.nameEn || ''} ${s.shipClass || ''} ${s.fleetLabel || ''} ${s.region || ''} ${s.status || ''} ${s.airWing || ''}`.toLowerCase().includes(q);
    };

    const showUsn = state.navalFactionFilter === 'all' || state.navalFactionFilter === 'usn';
    const showPlan = state.navalFactionFilter === 'all' || state.navalFactionFilter === 'plan';
    const filteredUsn = showUsn ? usnAll.filter(matchShip) : [];
    const filteredPlan = showPlan ? planAll.filter(matchShip) : [];

    const fleetDossiers = (assets && assets.USN_FLEET_DOSSIERS) || [];
    const recentReports = nav.recentReports || [];

    const statusMeta = (lvl) => {
      if (lvl === 'deployed') return { tag: '前沿', label: '前沿部署', bgDark: 'rgba(16,185,129,0.20)', fgDark: '#6EE7B7', bgLight: '#15803D', fgLight: '#FFFFFF', dot: '#10B981' };
      if (lvl === 'underway') return { tag: '演训', label: '战备演训', bgDark: 'rgba(56,189,248,0.20)', fgDark: '#7DD3FC', bgLight: '#1D4ED8', fgLight: '#FFFFFF', dot: '#38BDF8' };
      if (lvl === 'maintenance') return { tag: '维修', label: '船厂维修/大修', bgDark: 'rgba(245,158,11,0.22)', fgDark: '#FDE68A', bgLight: '#B45309', fgLight: '#FFFFFF', dot: '#F59E0B' };
      return { tag: '休整', label: '母港休整', bgDark: 'rgba(148,163,184,0.22)', fgDark: '#CBD5E1', bgLight: '#475569', fgLight: '#FFFFFF', dot: '#94A3B8' };
    };

    const cntDeployed = usnAll.filter(u => u.statusLevel === 'deployed').length;
    const cntUnderway = usnAll.filter(u => u.statusLevel === 'underway').length;
    const cntInport = usnAll.filter(u => u.statusLevel === 'inport').length;
    const cntMaint = usnAll.filter(u => u.statusLevel === 'maintenance').length;

    const renderShipCard = (s, isPlan) => {
      const faction = isPlan ? 'PLAN' : 'USN';
      const silHtml = assets ? assets.renderSilhouetteSvg(s.silhouette, { isDark, faction, width: 126, height: 30 }) : '';
      const sm = statusMeta(s.statusLevel);
      const badgeBg = isPlan
        ? (isDark ? 'rgba(249,115,22,0.20)' : '#B91C1C')
        : (isDark ? sm.bgDark : sm.bgLight);
      const badgeFg = isPlan
        ? (isDark ? '#FDBA74' : '#FFFFFF')
        : (isDark ? sm.fgDark : sm.fgLight);
      return `
        <div class="fh-sec-card fh-sec-ship-card ${isPlan ? 'plan' : 'usn'}" ${!isPlan ? `style="cursor:pointer" onclick="window.FinHubGlobalSecurity.selectEntity('naval','${esc(s.hull)}')"` : ''}>
          <div class="fh-sec-ship-head">
            <div class="fh-sec-ship-title-col">
              <div class="fh-sec-card-title">${esc(s.hull)} ${esc(s.name)} <span style="font-weight:500;font-size:11.5px;color:var(--sec-text-muted)">(${esc(s.nameEn || '')})</span></div>
              <div class="fh-sec-card-sub">${esc(s.shipClass || '')}${!isPlan && s.homeport ? ` · 母港：${esc(s.homeport)}` : ''}</div>
              <span class="fh-sec-ship-badge" style="background:${badgeBg};color:${badgeFg}">${esc(s.statusBadge || s.status || '战备部署')}</span>
            </div>
            <div class="fh-sec-ship-sil">${silHtml}</div>
          </div>
          <div class="fh-sec-spec-grid">
            <div><span>满载排水量</span><strong>${esc(s.displacement || '—')}</strong></div>
            <div><span>舰长 × 舰宽</span><strong>${esc(s.dimensions || '—')}</strong></div>
            <div><span>最高航速</span><strong>${esc(s.speed || '—')}</strong></div>
            <div><span>服役年份</span><strong>${esc(s.commissioned || '—')}</strong></div>
            <div><span>单舰造价</span><strong>${esc(s.cost || '—')}</strong></div>
            <div><span>动力与起飞/弹射</span><strong>${esc(s.propulsion || '—')}</strong></div>
          </div>
          <div class="fh-sec-ship-deploy">
            <div><strong>所属战区/舰队：</strong>${esc(s.fleetLabel || '')} · ${esc(s.region || '')}</div>
            <div><strong>核心载机/两栖编制：</strong>${esc(s.airWing || '')}${!isPlan && s.osintMentions14d > 0 ? ` · 近14日 OSINT 提及 ${s.osintMentions14d} 条` : ''}</div>
            ${!isPlan && s.latestIntel ? `
              <a class="fh-sec-alert-link" style="margin-top:4px;" href="${esc(safeHref(s.latestIntel.url))}" target="_blank" rel="noopener noreferrer" onclick="event.stopPropagation()">
                <span>${esc((s.latestIntel.title || '').slice(0, 88))}</span>
                <span style="white-space:nowrap;opacity:0.75">${esc(s.latestIntel.source || 'OSINT')} · ${esc(s.latestIntel.date || '')}</span>
              </a>
            ` : ''}
          </div>
        </div>
      `;
    };

    return `
      <div class="fh-sec-naval-vs">
        <div class="fh-sec-vs-side usn">
          <div class="fh-sec-vs-title">USN 美军主力编队（全 11 核航母 + 6 主力两栖群）</div>
          <div class="fh-sec-vs-sub">前沿部署 ${cntDeployed} · 战备演训 ${cntUnderway} · 母港休整 ${cntInport} · 船厂维修/大修 ${cntMaint}（共 ${usnAll.length} 艘）</div>
        </div>
        <div class="fh-sec-vs-badge">VS</div>
        <div class="fh-sec-vs-side plan">
          <div class="fh-sec-vs-title">PLAN 中国海军主力</div>
          <div class="fh-sec-vs-sub">三航母体系（福建/山东/辽宁）· 076 四川舰 + 075 型四舰（共 ${planAll.length} 艘主力舰）</div>
        </div>
      </div>

      <div class="fh-sec-aor-panel" aria-label="美军舰队全球动向分布">
        <div class="fh-sec-aor-head">
          <div>
            <div class="fh-sec-eyebrow">US NAVY GLOBAL DEPLOYMENT &amp; MAINTENANCE DISTRIBUTION</div>
            <div class="fh-sec-card-title" style="font-size:14px;">美军舰队全球动向分布（全部 6 大现役舰队 · 含母港休整与船厂维修 · 点击任意舰队打开完整档案）</div>
          </div>
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <div class="fh-sec-aor-legend">
              <span><i style="background:#10B981"></i>前沿部署 ${cntDeployed}</span>
              <span><i style="background:#38BDF8"></i>战备演训 ${cntUnderway}</span>
              <span><i style="background:#94A3B8"></i>母港休整 ${cntInport}</span>
              <span><i style="background:#F59E0B"></i>船厂维修/大修 ${cntMaint}</span>
            </div>
            <button type="button" class="fh-sec-btn primary" style="padding:5px 10px;font-size:11.5px;" onclick="window.FinHubGlobalSecurity.openPoster('usn_global_fleets')">导出美国整体舰队海报（PNG）</button>
          </div>
        </div>
        <div class="fh-sec-aor-grid">
          ${fleetDossiers.map(fl => {
            const ships = usnAll.filter(u => String(u.fleet || '').toLowerCase() === fl.code);
            const depCnt = ships.filter(u => u.statusLevel === 'deployed').length;
            const uwCnt = ships.filter(u => u.statusLevel === 'underway').length;
            const restMaintCnt = ships.filter(u => u.statusLevel === 'inport' || u.statusLevel === 'maintenance').length;
            const borderCol = isDark ? fl.colorDark : fl.colorLight;
            return `
              <div class="fh-sec-aor-card" style="border-top:3px solid ${borderCol}" role="button" tabindex="0"
                onclick="window.FinHubGlobalSecurity.openFleetDossier('${esc(fl.code)}')"
                onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();window.FinHubGlobalSecurity.openFleetDossier('${esc(fl.code)}');}">
                <div class="fh-sec-aor-card-top">
                  <div class="fh-sec-aor-title">${esc(fl.shortTitle)}</div>
                  <span class="fh-sec-aor-open-cue">舰队档案 →</span>
                </div>
                <div class="fh-sec-aor-zone">${esc(fl.zoneShort)}</div>
                <div class="fh-sec-aor-stat">
                  在籍 <strong>${ships.length}</strong> 艘 · 前沿 <strong>${depCnt}</strong> · 演训 <strong>${uwCnt}</strong> · 休整/维修 <strong>${restMaintCnt}</strong>
                </div>
                <div class="fh-sec-aor-chips">
                  ${ships.length ? ships.map(u => {
                    const sm = statusMeta(u.statusLevel);
                    return `
                      <button type="button" class="fh-sec-aor-chip status-${esc(u.statusLevel)}"
                        onclick="event.stopPropagation();window.FinHubGlobalSecurity.openFleetDossier('${esc(fl.code)}','${esc(u.hull)}')">
                        <i class="fh-sec-chip-dot" style="background:${sm.dot}"></i>
                        <span>${esc(u.hull)} ${esc(u.shortName || u.name)}</span>
                        <em class="fh-sec-chip-tag">${esc(sm.tag)}</em>
                      </button>
                    `;
                  }).join('') : '<span class="fh-sec-card-sub">以巡逻/驱逐/两栖轮换编队为主，点击查看舰队档案</span>'}
                </div>
              </div>
            `;
          }).join('')}
        </div>
        ${recentReports.length ? `
          <div class="fh-sec-alert-list" style="margin-top:10px;">
            ${recentReports.slice(0, 3).map(r => `
              <a class="fh-sec-alert-link" href="${esc(safeHref(r.url))}" target="_blank" rel="noopener noreferrer">
                <span>${esc((r.title || '').slice(0, 96))}</span>
                <span style="white-space:nowrap;opacity:0.75">${esc(r.source || 'USNI')} · ${esc(r.date || '')}</span>
              </a>
            `).join('')}
          </div>
        ` : ''}
      </div>

      <div class="fh-sec-toolbar">
        <input
          id="fh-sec-naval-search"
          class="fh-sec-input"
          type="text"
          value="${esc(state.navalSearch)}"
          placeholder="搜索中美主力舰（如：福建舰、四川舰、斯坦尼斯、里根、布什、维修、休整、第4舰队）..."
          oncompositionstart="window.FinHubGlobalSecurity.onImeStart('naval')"
          oncompositionend="window.FinHubGlobalSecurity.onImeEnd('naval', this)"
          oninput="window.FinHubGlobalSecurity.onSearchInput('naval', this, event)"
        />
        <select class="fh-sec-select" onchange="window.FinHubGlobalSecurity.setNavalFaction(this.value)">
          <option value="all" ${state.navalFactionFilter === 'all' ? 'selected' : ''}>全部舰队 (${usnAll.length + planAll.length})</option>
          <option value="usn" ${state.navalFactionFilter === 'usn' ? 'selected' : ''}>USN 美军主力 (${usnAll.length})</option>
          <option value="plan" ${state.navalFactionFilter === 'plan' ? 'selected' : ''}>PLAN 中国海军 (${planAll.length})</option>
        </select>
        <select class="fh-sec-select" onchange="window.FinHubGlobalSecurity.setNavalFilter(this.value)">
          <option value="all" ${state.navalStatusFilter === 'all' ? 'selected' : ''}>全部战备状态 (${usnAll.length + planAll.length})</option>
          <option value="deployed" ${state.navalStatusFilter === 'deployed' ? 'selected' : ''}>前沿/常态战备</option>
          <option value="underway" ${state.navalStatusFilter === 'underway' ? 'selected' : ''}>演训/海试机动</option>
          <option value="inport" ${state.navalStatusFilter === 'inport' ? 'selected' : ''}>母港休整/待命</option>
          <option value="maintenance" ${state.navalStatusFilter === 'maintenance' ? 'selected' : ''}>船厂大修/维护 (RCOH/DPIA/PIA)</option>
        </select>
        <button class="fh-sec-btn primary" onclick="window.FinHubGlobalSecurity.openPoster('naval_osint')">导出中美舰队档案（PNG）</button>
      </div>

      ${filteredUsn.length ? `
        <div class="fh-sec-faction-banner usn">
          <span>USN · 美军主力航母与两栖编队 (${filteredUsn.length})</span>
          <span class="mono" style="font-size:11px;opacity:0.8;">FORWARD-DEPLOYED & FORCES IN THEATER</span>
        </div>
        <div class="fh-sec-grid-2" style="margin-bottom:14px;">
          ${filteredUsn.map(s => renderShipCard(s, false)).join('')}
        </div>
      ` : ''}

      ${filteredPlan.length ? `
        <div class="fh-sec-faction-banner plan">
          <span>PLAN · 中国海军航母与大型两栖编队 (${filteredPlan.length})</span>
          <span class="mono" style="font-size:11px;opacity:0.85;">PLAN CAPITAL FLEET & AMPHIBIOUS GROUPS</span>
        </div>
        <div class="fh-sec-grid-2">
          ${filteredPlan.map(s => renderShipCard(s, true)).join('')}
        </div>
      ` : ''}

      ${(!filteredUsn.length && !filteredPlan.length) ? `<div class="fh-sec-card"><div class="fh-sec-card-sub">未匹配到符合条件的中美主力舰记录。</div></div>` : ''}
    `;
  }

  function renderFleetDossierModal(snap) {
    if (!state.activeFleetDossier) return '';
    const assets = typeof window !== 'undefined' ? window.FinHubNavalAssets : null;
    const dossiers = (assets && assets.USN_FLEET_DOSSIERS) || [];
    const fleet = dossiers.find(f => f.code === state.activeFleetDossier) || dossiers[0];
    if (!fleet) return '';

    const isDark = state.theme === 'dark';
    const nav = snap?.flows?.naval || {};
    const usnAll = assets ? assets.mergeUsnWithOsint(nav.vessels || []) : (nav.vessels || []);
    const assigned = usnAll.filter(u => String(u.fleet || '').toLowerCase() === fleet.code);
    const accent = isDark ? fleet.colorDark : fleet.colorLight;

    const statusBadgeStyle = (lvl) => {
      if (lvl === 'deployed') return isDark ? 'background:rgba(16,185,129,0.20);color:#6EE7B7;' : 'background:#15803D;color:#FFFFFF;';
      if (lvl === 'underway') return isDark ? 'background:rgba(56,189,248,0.20);color:#7DD3FC;' : 'background:#1D4ED8;color:#FFFFFF;';
      if (lvl === 'maintenance') return isDark ? 'background:rgba(245,158,11,0.22);color:#FDE68A;' : 'background:#B45309;color:#FFFFFF;';
      return isDark ? 'background:rgba(148,163,184,0.22);color:#CBD5E1;' : 'background:#475569;color:#FFFFFF;';
    };

    return `
      <div class="fh-sec-modal-backdrop" role="dialog" aria-modal="true" aria-label="${esc(fleet.title)}档案"
        onclick="if(event.target===this){window.FinHubGlobalSecurity.closeFleetDossier();}">
        <div class="fh-sec-modal-sheet">
          <div class="fh-sec-modal-top" style="border-top:4px solid ${accent}">
            <div class="fh-sec-modal-switcher">
              ${dossiers.map(d => `
                <button type="button" class="fh-sec-modal-pill ${d.code === fleet.code ? 'active' : ''}"
                  onclick="window.FinHubGlobalSecurity.openFleetDossier('${esc(d.code)}')">
                  ${esc(d.title.replace('美海军', ''))}
                </button>
              `).join('')}
            </div>
            <div style="display:flex;align-items:center;gap:8px;">
              <button type="button" class="fh-sec-btn primary" style="padding:5px 11px;font-size:12px;" onclick="window.FinHubGlobalSecurity.exportFleetDossierPoster('${esc(fleet.code)}')">导出本舰队档案海报（PNG）</button>
              <button type="button" class="fh-sec-modal-close" aria-label="关闭档案" onclick="window.FinHubGlobalSecurity.closeFleetDossier()">✕ 关闭</button>
            </div>
          </div>

          <div class="fh-sec-modal-body">
            <div class="fh-sec-modal-hero">
              <div>
                <div class="fh-sec-eyebrow" style="color:${accent}">US NAVY NUMBERED FLEET DOSSIER · ${esc(fleet.code.toUpperCase())} FLEET</div>
                <h3 class="fh-sec-modal-title">${esc(fleet.title)} <span class="fh-sec-modal-en">${esc(fleet.nameEn)}</span></h3>
              </div>
              <span class="fh-sec-source-tag osint">成立：${esc(fleet.established)}</span>
            </div>

            <div class="fh-sec-dossier-meta">
              <div><span>舰队司令部</span><strong>${esc(fleet.hq)}</strong></div>
              <div><span>指挥旗舰 / 中心</span><strong>${esc(fleet.flagship)}</strong></div>
              <div><span>上级作战司令部</span><strong>${esc(fleet.combatantCommand)}</strong></div>
              <div><span>核心管辖海域</span><strong>${esc(fleet.zoneShort)}</strong></div>
            </div>

            <div class="fh-sec-dossier-cols">
              <div class="fh-sec-dossier-box">
                <div class="fh-sec-dossier-box-title">责任防区（AOR）与关键咽喉</div>
                <p class="fh-sec-dossier-p">${esc(fleet.aorArea)}</p>
                <div class="fh-sec-dossier-tags">
                  ${(fleet.keyChokepoints || []).map(k => `<span class="fh-sec-tag">${esc(k)}</span>`).join('')}
                </div>
                <div class="fh-sec-dossier-box-title" style="margin-top:10px;">核心海军基地与保障网</div>
                <ul class="fh-sec-dossier-list">
                  ${(fleet.keyBases || []).map(b => `<li>${esc(b)}</li>`).join('')}
                </ul>
              </div>
              <div class="fh-sec-dossier-box">
                <div class="fh-sec-dossier-box-title">常备兵力结构</div>
                <p class="fh-sec-dossier-p">${esc(fleet.forceStructure)}</p>
                <div class="fh-sec-dossier-box-title" style="margin-top:10px;">核心战略使命</div>
                <p class="fh-sec-dossier-p">${esc(fleet.coreMission)}</p>
              </div>
            </div>

            <div class="fh-sec-dossier-roster-head">
              <strong>当前配属 / 在籍主力舰艇全景（共 ${assigned.length} 艘 · 含前沿部署、演训、母港休整与船厂大修）</strong>
            </div>

            <div class="fh-sec-grid-2">
              ${assigned.length ? assigned.map(s => {
                const silHtml = assets ? assets.renderSilhouetteSvg(s.silhouette, { isDark, faction: 'USN', width: 118, height: 28 }) : '';
                const isHl = state.dossierHighlightHull === s.hull;
                return `
                  <div class="fh-sec-card fh-sec-ship-card usn ${isHl ? 'highlighted' : ''}">
                    <div class="fh-sec-ship-head">
                      <div class="fh-sec-ship-title-col">
                        <div class="fh-sec-card-title">${esc(s.hull)} ${esc(s.name)} <span style="font-weight:500;font-size:11px;color:var(--sec-text-muted)">(${esc(s.nameEn || '')})</span></div>
                        <div class="fh-sec-card-sub">${esc(s.shipClass || '')} · 母港：${esc(s.homeport || '—')}</div>
                        <span class="fh-sec-ship-badge" style="${statusBadgeStyle(s.statusLevel)}">${esc(s.statusBadge || s.status)}</span>
                      </div>
                      <div class="fh-sec-ship-sil">${silHtml}</div>
                    </div>
                    <div class="fh-sec-spec-grid">
                      <div><span>满排</span><strong>${esc(s.displacement || '—')}</strong></div>
                      <div><span>舰长</span><strong>${esc(s.dimensions || '—')}</strong></div>
                      <div><span>航速</span><strong>${esc(s.speed || '—')}</strong></div>
                      <div><span>服役</span><strong>${esc(s.commissioned || '—')}</strong></div>
                      <div><span>造价</span><strong>${esc(s.cost || '—')}</strong></div>
                      <div><span>动力</span><strong>${esc(s.propulsionShort || s.propulsion || '—')}</strong></div>
                    </div>
                    <div class="fh-sec-ship-deploy">
                      <div><strong>当前动态/船厂：</strong>${esc(s.region || '—')}</div>
                      <div><strong>载机/编制：</strong>${esc(s.airWing || '—')}</div>
                    </div>
                    <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:2px;">
                      <button type="button" class="fh-sec-btn" style="padding:3px 9px;font-size:11px;"
                        onclick="window.FinHubGlobalSecurity.inspectFromDossier('${esc(s.hull)}')">地图定位透视 →</button>
                    </div>
                  </div>
                `;
              }).join('') : `<div class="fh-sec-card"><div class="fh-sec-card-sub">该舰队当前未常驻核动力航母，日常由驱逐舰、濒海战斗舰及轮换两栖编队执行任务。</div></div>`}
            </div>
          </div>
        </div>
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
            <button class="fh-sec-btn ${state.theme === 'dark' ? 'active' : ''}" onclick="window.FinHubGlobalSecurity.setTheme('dark')">Theme A · 深空战术蓝图</button>
            <button class="fh-sec-btn ${state.theme === 'light' ? 'active' : ''}" onclick="window.FinHubGlobalSecurity.setTheme('light')">Theme B · 浅色情报年鉴</button>
            <button class="fh-sec-btn" ${state.loading ? 'disabled' : ''} onclick="window.FinHubGlobalSecurity.refreshLive()">
              ${state.loading ? '同步四流中...' : '↻ 刷新四流数据'}
            </button>
            <button class="fh-sec-btn primary" onclick="window.FinHubGlobalSecurity.openPoster('diorama_3d')">导出立体海报（PNG）</button>
            <button class="fh-sec-btn" onclick="window.FinHubGlobalSecurity.openPoster('naval_osint')">导出中美舰队档案（PNG）</button>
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

        ${(snap.breakingEvents && snap.breakingEvents.length) ? `
          <div class="fh-sec-breaking-panel">
            <div class="fh-sec-breaking-head">
              <div class="fh-sec-breaking-title">
                <span class="fh-sec-brk-dot"></span>
                <span>48h 全球突发安全快讯 (Breaking OSINT)</span>
                <span class="fh-sec-badge" style="background:rgba(220,38,38,0.14);color:#DC2626">${snap.breakingEvents.length} 条实时命中</span>
              </div>
              <div class="fh-sec-breaking-meta">${esc(snap.breakingMeta?.sourceLabel || '多源全球实时快讯直连')}</div>
            </div>
            <div class="fh-sec-breaking-grid">
              ${snap.breakingEvents.slice(0, 6).map(ev => {
                const sevLbl = ev.severity === 'CRITICAL' ? '紧急 CRITICAL' : (ev.severity === 'HIGH' ? '高危 HIGH' : '警戒 ELEVATED');
                return `
                  <div class="fh-sec-breaking-card sev-${esc(ev.severity)}">
                    <div class="fh-sec-breaking-card-top">
                      <span class="fh-sec-brk-sev sev-${esc(ev.severity)}">${sevLbl}</span>
                      <span class="fh-sec-brk-loc">${esc(ev.locationLabel || ev.theaterName)}</span>
                      <span class="fh-sec-brk-date">${esc(ev.date || '')}</span>
                    </div>
                    <a class="fh-sec-breaking-link" href="${esc(safeHref(ev.url))}" target="_blank" rel="noopener noreferrer">${esc(ev.title)}</a>
                    <div class="fh-sec-breaking-foot">
                      <span>${esc((ev.sources && ev.sources.length > 1) ? `多源印证：${ev.sources.join(' · ')}` : ev.source)}</span>
                      ${Number.isFinite(ev.lat) && Number.isFinite(ev.lon) ? `<button type="button" class="fh-sec-brk-pin-btn" onclick="window.FinHubGlobalSecurity.selectEntity('breaking','${esc(ev.id)}')">地图定位</button>` : ''}
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        ` : ''}

        <div class="fh-sec-map-layout">
          <div class="fh-sec-map-card">
            <div class="fh-sec-layer-bar">
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <div class="fh-sec-card-title" style="font-size:13.5px">全球安全四流态势图</div>
                <div class="fh-sec-mode-pill">
                  <button class="${state.mapViewMode === '3d' ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.setMapViewMode('3d')">3D 立体动态沙盘</button>
                  <button class="${state.mapViewMode === '2d' ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.setMapViewMode('2d')">真实地理 2D 图</button>
                </div>
              </div>
              <div class="fh-sec-layer-toggles">
                <button class="fh-sec-layer-chip ${state.layers.trade ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.toggleLayer('trade')"><span class="fh-sec-dot" style="background:#D96B27"></span>贸易咽喉</button>
                <button class="fh-sec-layer-chip ${state.layers.aviation ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.toggleLayer('aviation')"><span class="fh-sec-dot" style="background:#DC2626"></span>敏感空域</button>
                <button class="fh-sec-layer-chip ${state.layers.naval ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.toggleLayer('naval')"><span class="fh-sec-dot" style="background:#1D4ED8"></span>舰队 OSINT</button>
                <button class="fh-sec-layer-chip ${state.layers.capital ? 'on' : ''}" onclick="window.FinHubGlobalSecurity.toggleLayer('capital')"><span class="fh-sec-dot" style="background:#6D4AFF"></span>避险资金流</button>
              </div>
            </div>
            <div class="fh-sec-svg-wrap">
              ${state.mapViewMode === '3d'
                ? `<canvas id="fh-sec-3d-canvas" width="960" height="460" style="width:100%;height:auto;display:block;cursor:grab;"></canvas>`
                : renderWorldMapSvg(snap)}
            </div>
            ${renderFiveItemLegendHtml()}
            <div class="fh-sec-map-note">
              <span>${state.mapViewMode === '3d'
                ? '真实地理立体沙盘 · 按住拖拽微调视角 · 贸易咽喉 · 避险资金 · 敏感空域 · 舰队 OSINT'
                : '真实地理底图（Natural Earth Robinson）· 点击海峡圆点、斜纹空域或舰队菱形信标查看透视'}</span>
              <span style="display:inline-flex;gap:6px;align-items:center;flex-wrap:wrap;">
                ${state.mapViewMode === '3d' ? `
                  <button class="fh-sec-btn" style="padding:3px 8px;font-size:11px;" onclick="window.FinHubGlobalSecurity.toggleStagePlay()">${state.stagePlaying ? '暂停运镜' : '继续运镜'}</button>
                  <button class="fh-sec-btn" style="padding:3px 8px;font-size:11px;" onclick="window.FinHubGlobalSecurity.resetStageView()">重置视角</button>
                ` : ''}
                <button class="fh-sec-btn" style="padding:3px 9px;font-size:11px;" onclick="window.FinHubGlobalSecurity.copyShareText()">复制分享文案</button>
                <button class="fh-sec-btn primary" style="padding:3px 9px;font-size:11px;" onclick="window.FinHubGlobalSecurity.openPoster('${state.mapViewMode === '3d' ? 'diorama_3d' : 'radar_overview'}')">${state.mapViewMode === '3d' ? '导出动态态势视频（WebM/MP4）' : '导出立体海报（PNG）'}</button>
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
          <button class="fh-sec-tab ${state.activeTab === 'naval' ? 'active' : ''}" onclick="window.FinHubGlobalSecurity.setTab('naval')">中美海军主力舰队 (${(flows.naval?.vessels?.length || 17) + 8})</button>
          <button class="fh-sec-btn primary" style="margin-left:auto;" onclick="window.FinHubGlobalSecurity.openActiveTabPoster()">导出当前模块海报</button>
        </div>

        <div class="fh-sec-tab-body">
          ${renderActiveTabBody(snap)}
        </div>

        ${renderAiCockpit(snap)}

        <div class="fh-sec-disclaimer">
          <strong>口径与免责声明：</strong>${esc(snap.disclaimer || state.baseline?.methodology?.disclaimer || '')}
        </div>
        ${renderFleetDossierModal(snap)}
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
    getSnapshot: () => state.snapshot,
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
    openPoster: (layoutId, formatId, fleetCode) => {
      if (window.FinHubSecurityPoster) window.FinHubSecurityPoster.openPoster(layoutId || 'diorama_3d', formatId, fleetCode);
    },
    exportFleetDossierPoster: (fleetCode) => {
      state.activeFleetDossier = null;
      state.dossierHighlightHull = null;
      render();
      if (window.FinHubSecurityPoster && typeof window.FinHubSecurityPoster.openFleetPoster === 'function') {
        window.FinHubSecurityPoster.openFleetPoster(fleetCode || '7th');
      }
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
    setNavalFaction: (val) => {
      state.navalFactionFilter = val;
      render();
    },
    setNavalFilter: (val) => {
      state.navalStatusFilter = val;
      render();
    },
    openFleetDossier: (fleetCode, highlightHull) => {
      state.activeFleetDossier = fleetCode || '7th';
      state.dossierHighlightHull = highlightHull || null;
      render();
    },
    closeFleetDossier: () => {
      state.activeFleetDossier = null;
      state.dossierHighlightHull = null;
      render();
    },
    inspectFromDossier: (hull) => {
      state.activeFleetDossier = null;
      state.dossierHighlightHull = null;
      state.selectedEntity = { kind: 'naval', id: hull };
      render();
    },
    onImeStart,
    onImeEnd,
    onSearchInput
  };
})();
