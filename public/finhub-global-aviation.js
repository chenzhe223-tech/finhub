/* ==========================================================================
   FinHub Global Aviation Atlas v3.0 (sec-macro-global-aviation)
   - Dual Theme Switch: 深空战术蓝图 (dark) / 浅色情报年鉴 (light)
   - China 105°E Centered 6-Layer Real-Terrain 40° Relief Sandbox (Live Canvas)
   - 48 Airline Inline Vector Logos across China Column & Global Airlines
   - Professional Aviation Fleet Hangar (22 accurate side-profile blueprints,
     true length scale ruler, mission tiers, click-to-open Engineering Dossier)
   - Personal Flight Data Import (XLSX/CSV/Image Dual-Track) + AI Prompt Studio
   ========================================================================== */
(function (root) {
  'use strict';

  const ROOT_ID = 'gav-app-root';
  const DATA_URLS = {
    airports: '/data/aviation-airports.json',
    airlines: '/data/aviation-airlines.json',
    routes: '/data/aviation-routes.json',
    aircraft: '/data/aviation-aircraft.json'
  };

  const ROUTE_CATEGORIES = [
    { id: 'all', zh: '全部 100 条', color: '#E6B85C' },
    { id: 'ultra_long', zh: '超远程直飞', color: '#FF7B54' },
    { id: 'busy_intl', zh: '最忙国际线', color: '#38BDF8' },
    { id: 'busy_dom', zh: '最忙国内线', color: '#2DD4BF' },
    { id: 'trunk', zh: '跨洋商务干线', color: '#E6B85C' },
    { id: 'fifth_freedom', zh: '第五航权', color: '#C084FC' },
    { id: 'cargo', zh: '货运生命线', color: '#2CA58D' },
    { id: 'emerging', zh: '新兴高增走廊', color: '#4ADE80' },
    { id: 'detour', zh: '绕飞监测线', color: '#F87171' }
  ];

  const CN_CAMPS = [
    { id: 'all', zh: '全部中国航司', color: '#C84B4B', desc: '覆盖内地三大航、民营与地方强旅、港澳台旗舰及全货机国家队' },
    { id: 'big3', zh: '国有三大骨干', color: '#C84B4B', desc: '国航 · 东航 · 南航，掌控国内核心干线与 C919 商业化主阵地' },
    { id: 'private_regional', zh: '民营与地方强旅', color: '#E6B85C', desc: '海航 · 厦航 · 深航 · 川航 · 春秋 · 吉祥，效率与差异化先锋' },
    { id: 'hk_mo_tw', zh: '港澳台国际旗舰', color: '#38BDF8', desc: '国泰 · 长荣 · 华航 · 星宇，跨太平洋与半导体货运超级枢纽' },
    { id: 'cn_cargo', zh: '航空货运国家队', color: '#2CA58D', desc: '顺丰航空（鄂州花湖）· 中货航 · 中国邮政航空，跨境供应链动脉' }
  ];

  const MISSION_GROUPS = [
    { id: 'all', zh: '全部 22 款主力机型' },
    { id: 'narrow', zh: '窄体与支干主力' },
    { id: 'wide_mid', zh: '中远程点对点宽体' },
    { id: 'wide_ulr', zh: '超远程旗舰与双层巨无霸' },
    { id: 'cargo', zh: '专业全货机' }
  ];

  const MFGS = ['all', 'Airbus', 'Boeing', 'COMAC', 'Embraer'];
  const REGIONS = [
    { id: 'all', zh: '全球六大洲' }, { id: 'apac', zh: '亚太' }, { id: 'eu', zh: '欧洲' },
    { id: 'na', zh: '北美' }, { id: 'mena', zh: '中东' }, { id: 'oceania', zh: '大洋洲' },
    { id: 'africa', zh: '非洲' }, { id: 'latam', zh: '拉美' }
  ];
  const CITY_SYSTEMS = [
    { id: 'all', zh: '全部单/多机场' }, { id: 'TYO_SYS', zh: '东京双场 HND/NRT' },
    { id: 'SHA_SYS', zh: '上海双场 PVG/SHA' }, { id: 'BJS_SYS', zh: '北京双场 PEK/PKX' },
    { id: 'LON_SYS', zh: '伦敦双场 LHR/LGW' }, { id: 'NYC_SYS', zh: '纽约双场 JFK/EWR' }
  ];
  const CABINS = [
    { id: 'economy', zh: '经济舱 ×1.0' }, { id: 'premium', zh: '超经舱 ×1.3' },
    { id: 'business', zh: '商务舱 ×2.1' }, { id: 'first', zh: '头等舱 ×3.0' }
  ];
  const FALLBACK_AIRSPACES = [
    { id: 'mideast-gulf', name: '中东 · 波斯湾与红海空域', level: 'L2 警戒', impact: '欧亚与海湾主航道动态评估，部分航班改道沙特/埃及走廊' },
    { id: 'easteurope-blacksea', name: '东欧 · 黑海与俄乌空域', level: 'L3 绕飞', impact: '欧美航司普遍绕飞俄乌领空，欧日/欧韩单程新增约 1.5–3.5 小时' },
    { id: 'east-med', name: '东地中海 · 黎凡特走廊', level: 'L2 警戒', impact: '需持续关注 NOTAM 与 GPS 干扰预警对备降油量的影响' },
    { id: 'westpac-taiwan', name: '西太 · 台海与东海走廊', level: 'L1 关注', impact: '全球最密集半导体空运与亚太主干，常规监控高度层流控' }
  ];

  function detectSiteTheme() {
    if (root.FinHubPerf && typeof root.FinHubPerf.isDarkTheme === 'function') {
      return root.FinHubPerf.isDarkTheme() ? 'dark' : 'light';
    }
    const b = typeof document !== 'undefined' ? document.body : null;
    const t = b && b.getAttribute('data-theme');
    return (t === 'evening' || t === 'wallstreet' || t === 'obsidian') ? 'dark' : 'light';
  }

  const state = {
    loaded: false, loading: false, error: '', meta: null,
    airports: [], airlines: [], alliances: [], routes: [], aircraft: [],
    theme: detectSiteTheme(), // Syncs automatically with FinHub global 6 palettes
    activeTab: 'atlas',
    // Atlas view
    mapMode: 'relief', // relief (6层40°立体地貌) | flat_cn (平面中国中心) | polar (北极极地)
    routeCategory: 'all',
    showAirspace: true,
    showStraightDemo: false,
    selectedAirport: 'PVG',
    // China Carriers
    cnCamp: 'all',
    // My Flights
    userFlights: [], userYear: 'all', importText: '', importMsg: '', importImages: [],
    aiPlatform: 'chatgpt', aiStyle: 'paper_relief', aiPromptTab: 'image',
    // Airports / Airlines / Lab / Hangar
    apRegion: 'all', apCitySys: 'all', apSort: 'passengersM', apQuery: '', apComposing: false,
    pkAirportA: 'PVG', pkAirportB: 'HKG',
    alAlliance: 'all', alModel: 'all', alSort: 'fleetTotal', alQuery: '', selectedAirline: 'MU',
    pkAirlineA: 'CA', pkAirlineB: 'MU',
    labFrom: 'PVG', labTo: 'LAX', labCabin: 'economy', labProjection: 'china',
    acMission: 'all', acMfg: 'all', acView: 'side', modalAcView: 'side', modalAircraftId: null
  };

  let initBound = false;
  let reliefRafId = null;
  let reliefStartMs = 0;
  let reliefVisObs = null;
  let reliefResizeObs = null;
  let cachedReliefCssW = 720;
  let lastReliefHits = [];

  function esc(str) { return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmtNum(v, d) { const n = Number(v); return Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: d == null ? 1 : d }) : '—'; }
  function fmtHrMin(hr) { const n = Number(hr); if (!Number.isFinite(n) || n <= 0) return '—'; const m = Math.round(n * 60); return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, '0')}m`; }
  function getGeo() { return root.FinHubWorldGeo || null; }
  function getImp() { return root.FinHubFlightImport || null; }
  function getAssets() { return root.FinHubAviationAssets || null; }
  function getRelief() { return root.FinHubAviationRelief || null; }
  function getAirport(code) { return state.airports.find((a) => a.code === code) || null; }
  function getAirline(code) { return state.airlines.find((a) => a.code === code) || null; }
  function getAircraft(id) { return state.aircraft.find((a) => a.id === id) || null; }
  function getCategoryColor(cat) { return (ROUTE_CATEGORIES.find((c) => c.id === cat) || {}).color || '#E6B85C'; }
  function toast(msg) { if (typeof root.showToast === 'function') root.showToast(msg); }

  function logoHtml(code, size) {
    const ast = getAssets();
    return ast ? ast.renderAirlineLogoSvg(code, size || 26) : `<strong>${esc(code)}</strong>`;
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast(`已复制${label || '内容'}`)).catch(() => fallbackCopy(text, label));
    } else fallbackCopy(text, label);
  }
  function fallbackCopy(text, label) {
    const ta = document.createElement('textarea'); ta.value = text;
    document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast(`已复制${label || '内容'}`); } catch (_) {}
    ta.remove();
  }

  function computeOneStopSuggestions(fromCode, toCode) {
    const geo = getGeo(), a = getAirport(fromCode), b = getAirport(toCode);
    if (!geo || !a || !b || fromCode === toCode) return [];
    const directKm = geo.haversineKm(a.lon, a.lat, b.lon, b.lat);
    return ['PVG', 'PEK', 'CAN', 'HKG', 'ICN', 'NRT', 'SIN', 'DXB', 'DOH', 'IST', 'FRA', 'AMS', 'LHR', 'ANC', 'SFO', 'LAX']
      .filter((c) => c !== fromCode && c !== toCode)
      .map((c) => getAirport(c)).filter(Boolean)
      .map((h) => {
        const d1 = geo.haversineKm(a.lon, a.lat, h.lon, h.lat), d2 = geo.haversineKm(h.lon, h.lat, b.lon, b.lat);
        const total = d1 + d2;
        return { hub: h, totalKm: Math.round(total), detourPct: Number((((total - directKm) / Math.max(1, directKm)) * 100).toFixed(1)) };
      }).sort((x, y) => x.totalKm - y.totalKm).slice(0, 5);
  }

  function jumpToSection(secId) {
    if (typeof root.setActiveNav === 'function') root.setActiveNav(secId);
    const el = document.getElementById(secId);
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openPoster(preset) {
    if (root.FinHubAviationPoster && typeof root.FinHubAviationPoster.open === 'function') {
      const defStyle = state.theme === 'light' ? 'atlas_archival' : 'aero_obsidian';
      root.FinHubAviationPoster.open(Object.assign({ style: defStyle }, preset || {}));
    } else toast('海报工坊正在加载，请稍后重试');
  }

  function getLiveAirspaceInfo() {
    const radar = root.__finhubSecurityRadarData || root.finhubSecurityState || null;
    if (radar && radar.aviation && Array.isArray(radar.aviation.zones) && radar.aviation.zones.length) {
      return {
        live: true, source: radar.aviation.sourceNote || 'OpenSky ADS-B 实时空域',
        zones: radar.aviation.zones.map((z) => ({ id: z.id, name: z.name || z.id, level: z.riskLevel || '关注', impact: z.summary || '实时空域监测' }))
      };
    }
    return { live: false, source: '静态空域基线（访问「全球安全AI四流监测」后自动复用 OpenSky 实时数据）', zones: FALLBACK_AIRSPACES };
  }

  // ===== Live 6-Layer Relief Canvas Animator =====
  function stopReliefLoop() {
    if (reliefRafId) { cancelAnimationFrame(reliefRafId); reliefRafId = null; }
    if (reliefVisObs) { reliefVisObs.disconnect(); reliefVisObs = null; }
    if (reliefResizeObs) { reliefResizeObs.disconnect(); reliefResizeObs = null; }
  }

  function paintLiveReliefCanvas(canvas, tNorm) {
    const rel = getRelief();
    if (!canvas || !rel) return;
    const isMy = canvas.id === 'gav-my-relief-canvas';
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const cssW = cachedReliefCssW || canvas.clientWidth || 720;
    const cssH = Math.round(cssW * 0.52);
    const targetW = Math.round(cssW * dpr), targetH = Math.round(cssH * dpr);
    if (canvas.width !== targetW || canvas.height !== targetH) { canvas.width = targetW; canvas.height = targetH; }
    const ctx = canvas.getContext('2d');
    ctx.save(); ctx.scale(dpr, dpr);

    let routes = state.routeCategory === 'all' ? state.routes : state.routes.filter((r) => r.category === state.routeCategory);
    let airports = state.airports;
    let customApMap = null;
    let highlightHero = false;
    let timelineProgress = null;

    if (isMy) {
      const imp = getImp();
      const st = imp ? imp.computeFlightStats(state.userFlights, state.userYear) : { flights: [] };
      customApMap = imp ? new Map(Object.entries(imp.getAirportIndex())) : null;
      routes = st.flights.map((f) => ({ from: f.from, to: f.to, category: f.km >= 8000 ? 'ultra_long' : 'trunk', greatCircleKm: f.km }));
      const codes = new Set(st.flights.flatMap((f) => [f.from, f.to]));
      airports = Array.from(codes).map((c) => customApMap && customApMap.get(c)).filter(Boolean);
      highlightHero = true;
      timelineProgress = 0.15 + ((tNorm * 1.15) % 1);
    }

    const res = rel.renderReliefScene(ctx, { x: 0, y: 0, w: cssW, h: cssH }, {
      theme: state.theme,
      centerChina: true,
      flat: !isMy && state.mapMode === 'flat_cn',
      routes,
      airports,
      customApMap,
      selectedAirport: isMy ? null : state.selectedAirport,
      highlightHero,
      labelAll: isMy && airports.length <= 16,
      timelineProgress,
      tNorm
    });
    if (!isMy && res && res.hitBoxes) lastReliefHits = res.hitBoxes;
    ctx.restore();
  }

  function startReliefLoop() {
    stopReliefLoop();
    const canvas = document.getElementById('gav-live-relief-canvas') || document.getElementById('gav-my-relief-canvas');
    if (!canvas) return;
    cachedReliefCssW = canvas.clientWidth || 720;
    if (typeof ResizeObserver === 'function') {
      reliefResizeObs = new ResizeObserver((entries) => {
        if (entries && entries[0] && entries[0].contentRect && entries[0].contentRect.width > 0) {
          cachedReliefCssW = Math.round(entries[0].contentRect.width);
        }
      });
      reliefResizeObs.observe(canvas);
    }
    reliefStartMs = performance.now();
    let lastDraw = 0;
    const tick = (now) => {
      const c = document.getElementById('gav-live-relief-canvas') || document.getElementById('gav-my-relief-canvas');
      if (!c) { reliefRafId = null; return; }
      if (reliefVisObs && !reliefVisObs.isVisible()) { reliefRafId = null; return; }
      if ((root.FinHubPerf && root.FinHubPerf.isScrolling()) || (now - lastDraw < 33)) {
        reliefRafId = requestAnimationFrame(tick);
        return;
      }
      lastDraw = now;
      const tNorm = (((now - reliefStartMs) / 1000) % 9) / 9;
      paintLiveReliefCanvas(c, tNorm);
      reliefRafId = requestAnimationFrame(tick);
    };
    if (root.FinHubPerf && typeof root.FinHubPerf.observeVisibility === 'function') {
      reliefVisObs = root.FinHubPerf.observeVisibility(canvas, (vis) => {
        if (vis && !reliefRafId) {
          lastDraw = 0;
          reliefRafId = requestAnimationFrame(tick);
        } else if (!vis && reliefRafId) {
          cancelAnimationFrame(reliefRafId);
          reliefRafId = null;
        }
      });
    }
    paintLiveReliefCanvas(canvas, 0);
    if (!reliefVisObs || reliefVisObs.isVisible()) {
      reliefRafId = requestAnimationFrame(tick);
    }
  }

  // SVG fallback for Polar projection & Lab straight-vs-GC comparison
  function buildPolarOrLabSvg(opts) {
    const geo = getGeo();
    const o = opts || {};
    const proj = o.projection || 'polar';
    const isDark = state.theme === 'dark';
    const W = 960, H = proj === 'polar' ? 490 : 460;
    const cx = W / 2, cy = H / 2 + 4, polarR = 220;
    const project = (lon, lat) => proj === 'polar'
      ? geo.projectAzimuthalNorthPole(lon, lat, cx, cy, polarR, -20)
      : geo.projectRobinsonCentered(lon, lat, 105);

    const p = [`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">`];
    p.push(`<rect width="${W}" height="${H}" fill="${isDark ? '#0B1321' : '#C8DFEE'}"/>`);
    if (!geo || !geo.isLoaded()) { p.push('</svg>'); return p.join(''); }

    if (proj === 'polar') {
      [60, 30, 0, -20].forEach((lat) => {
        const rr = polarR * ((90 - lat) / 110);
        p.push(`<circle cx="${cx}" cy="${cy}" r="${rr.toFixed(1)}" fill="none" stroke="${isDark ? 'rgba(148,163,184,0.2)' : 'rgba(15,23,42,0.18)'}" stroke-dasharray="${lat === 0 ? '4,3' : '2,4'}"/>`);
      });
      [{ lon: 112, lat: 33, zh: '中国 / 东亚' }, { lon: 14, lat: 50, zh: '欧洲' }, { lon: -100, lat: 43, zh: '北美' }, { lon: 50, lat: 26, zh: '中东' }, { lon: -150, lat: 64, zh: '北极走廊' }]
        .forEach((reg) => {
          const [rx, ry] = project(reg.lon, reg.lat);
          p.push(`<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="34" fill="${isDark ? 'rgba(36,56,82,0.45)' : 'rgba(248,245,238,0.68)'}"/>`);
          p.push(`<text x="${rx.toFixed(1)}" y="${(ry + 3).toFixed(1)}" text-anchor="middle" fill="${isDark ? '#CBD5E1' : '#334155'}" font-size="11" font-weight="700">${reg.zh}</text>`);
        });
      p.push(`<circle cx="${cx}" cy="${cy}" r="4" fill="#E6B85C"/><text x="${cx + 8}" y="${cy + 4}" fill="${isDark ? '#FDE68A' : '#991B1B'}" font-size="10.5" font-weight="800">北极点 90°N</text>`);
    } else {
      for (const c of geo.getCenteredCountryRings(105)) {
        const isCN = c.iso3 === 'CHN' || c.iso2 === 'CN';
        const d = c.rings.map((ring) => ring.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ') + ' Z').join(' ');
        if (d) p.push(`<path d="${d}" fill="${isCN ? (isDark ? '#8A522B' : '#DF9D8C') : (isDark ? '#1D2E46' : '#F3EFE6')}" stroke="${isCN ? '#E6B85C' : (isDark ? 'rgba(148,163,184,0.22)' : 'rgba(71,85,105,0.28)')}" stroke-width="${isCN ? 1.2 : 0.6}"/>`);
      }
    }

    const apMap = new Map(state.airports.map((a) => [a.code, a]));
    (o.routes || []).forEach((r) => {
      const a = apMap.get(r.from), b = apMap.get(r.to); if (!a || !b) return;
      const segs = proj === 'polar' ? [geo.interpolateGreatCircle(a.lon, a.lat, b.lon, b.lat, 52)] : geo.splitGreatCircleSegmentsCentered(a.lon, a.lat, b.lon, b.lat, 52, 105);
      segs.forEach((seg) => {
        const pts = seg.map((pt) => proj === 'polar' ? project(pt[0], pt[1]) : geo.projectRobinson(pt[0], pt[1]));
        p.push(`<path d="${pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ')}" fill="none" stroke="${getCategoryColor(r.category)}" stroke-opacity="0.68" stroke-width="1.4"/>`);
      });
    });

    if (o.labPair && o.labPair.from && o.labPair.to) {
      const a = o.labPair.from, b = o.labPair.to;
      if (o.showStraight && proj !== 'polar') {
        const [x1, y1] = project(a.lon, a.lat), [x2, y2] = project(b.lon, b.lat);
        p.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#EF4444" stroke-width="2" stroke-dasharray="6,4"/>`);
      }
      const segs = proj === 'polar' ? [geo.interpolateGreatCircle(a.lon, a.lat, b.lon, b.lat, 64)] : geo.splitGreatCircleSegmentsCentered(a.lon, a.lat, b.lon, b.lat, 64, 105);
      segs.forEach((seg) => {
        const pts = seg.map((pt) => proj === 'polar' ? project(pt[0], pt[1]) : geo.projectRobinson(pt[0], pt[1]));
        p.push(`<path d="${pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ')}" fill="none" stroke="${isDark ? '#F5B94E' : '#B5442C'}" stroke-width="2.8"/>`);
      });
      [a, b].forEach((ap) => {
        const [px, py] = project(ap.lon, ap.lat);
        p.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="5.5" fill="#FF595E" stroke="#FFF" stroke-width="1.5"/>`);
        p.push(`<text x="${(px + 8).toFixed(1)}" y="${(py + 4).toFixed(1)}" fill="${isDark ? '#FFF' : '#0F172A'}" font-size="11.5" font-weight="800">${esc(ap.code)} ${esc(ap.cityZh)}</text>`);
      });
    }
    p.push('</svg>');
    return p.join('');
  }

  // ===== Sub-View 1: 6-Layer Relief China-Centered Atlas =====
  function renderAtlasView() {
    const filteredRoutes = state.routeCategory === 'all' ? state.routes : state.routes.filter((r) => r.category === state.routeCategory);
    const ap = getAirport(state.selectedAirport) || getAirport('PVG') || state.airports[0];
    const apRoutes = ap ? state.routes.filter((r) => r.from === ap.code || r.to === ap.code) : [];

    const mapInner = state.mapMode === 'polar'
      ? buildPolarOrLabSvg({ projection: 'polar', routes: filteredRoutes })
      : `<canvas id="gav-live-relief-canvas" style="cursor:pointer;" title="点击任意机场聚焦航线"></canvas>`;

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">以中国 (105°E) 为核心的全球航线立体地貌沙盘（真实 110m 地形 6 层挤出）</h3>
          <div class="gav-actions">
            <button type="button" class="gav-btn ${state.mapMode === 'relief' ? 'gav-btn-primary' : ''}" data-gav-mapmode="relief">40° 立体地貌沙盘</button>
            <button type="button" class="gav-btn ${state.mapMode === 'flat_cn' ? 'gav-btn-primary' : ''}" data-gav-mapmode="flat_cn">平面中国中心图</button>
            <button type="button" class="gav-btn ${state.mapMode === 'polar' ? 'gav-btn-primary' : ''}" data-gav-mapmode="polar">北极极地视角</button>
            <button type="button" class="gav-btn" data-gav-poster-style="layered_relief">层叠浮雕动态海报</button>
          </div>
        </div>
        <div class="gav-chips">
          ${ROUTE_CATEGORIES.map((c) => `<button type="button" class="gav-chip ${state.routeCategory === c.id ? 'active' : ''}" data-gav-cat="${c.id}"><span class="gav-legend-dot" style="background:${c.color}"></span>${esc(c.zh)}</button>`).join('')}
        </div>
        <div class="gav-atlas-grid">
          <div class="gav-map-shell">
            ${mapInner}
            <div class="gav-map-controls">
              <div class="gav-legend-row">
                <span><i class="gav-legend-dot" style="background:#F5B94E"></i>中国枢纽与高亮地层</span>
                <span><i class="gav-legend-dot" style="background:#38BDF8"></i>海外主要枢纽</span>
                <span><i class="gav-legend-dot" style="background:#2CA58D"></i>全球货运王者</span>
              </div>
              <span>实时渲染 ${filteredRoutes.length} 条球面大圆高空弧线 · 点击机场节点聚焦</span>
            </div>
          </div>
          ${ap ? `
            <div class="gav-detail-card">
              <div class="gav-detail-code">${esc(ap.code)} · ${esc(ap.icao)} <span>| ${esc(ap.country)}</span></div>
              <div>
                <div style="font-size:15.5px;font-weight:800;">${esc(ap.zh)}</div>
                <div style="font-size:11.5px;color:var(--gav-sub);">${esc(ap.en)} · ${esc(ap.cityZh)}</div>
              </div>
              <div class="gav-detail-stats">
                <div class="gav-mini-stat"><span>年客运量</span><strong>${fmtNum(ap.stats.passengersM)}M</strong></div>
                <div class="gav-mini-stat"><span>年货运量</span><strong>${fmtNum(ap.stats.cargoKt, 0)}kt</strong></div>
                <div class="gav-mini-stat"><span>国际客流占比</span><strong>${fmtNum(ap.stats.intlSharePct, 0)}%</strong></div>
                <div class="gav-mini-stat"><span>跑道 / 最长</span><strong>${ap.stats.runways}条 / ${fmtNum(ap.stats.longestRunwayM, 0)}m</strong></div>
              </div>
              <div style="font-size:11.5px;color:var(--gav-sub);line-height:1.5;">${esc(ap.roleNote)}</div>
              <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11.5px;">
                <strong>主基地：</strong>
                ${ap.hubFor.slice(0, 4).map((hc) => `<span style="display:inline-flex;align-items:center;gap:4px;">${logoHtml(hc, 20)}<strong>${esc(hc)}</strong></span>`).join('')}
              </div>
              <div style="font-size:11.5px;color:var(--gav-sub);">关联本库航线：<strong>${apRoutes.length} 条</strong></div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="airport_dossier" data-gav-code="${esc(ap.code)}">机场名片海报</button>
                <button type="button" class="gav-btn" data-gav-lab-from="${esc(ap.code)}">设为航程起点</button>
                ${ap.cityId ? `<button type="button" class="gav-btn" data-gav-jump="sec-macro-global-cities">城市对标</button>` : ''}
              </div>
              ${state.selectedAirport ? `<button type="button" class="gav-btn" data-gav-clear-ap="1">显示全网 100 条航线</button>` : ''}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  // ===== Sub-View 2: China Carriers Column (with 16 Vector Logos!) =====
  function renderCnCarriersView() {
    const cnAll = state.airlines.filter((a) => a.cnGroup);
    const list = state.cnCamp === 'all' ? cnAll : cnAll.filter((a) => a.cnGroup === state.cnCamp);
    const totalFleet = cnAll.reduce((s, a) => s + (a.fleetTotal || 0), 0);
    const totalCargo = cnAll.reduce((s, a) => s + (a.cargoCount || 0), 0);
    const c919Count = cnAll.filter((a) => a.domesticJet && a.domesticJet.includes('C919')).length;

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">中国航空公司专栏（16 家全矢量徽标 · 四大阵营深度图鉴）</h3>
          <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="cn_carriers">生成中国航司实力海报</button>
        </div>
        <div class="gav-kpi-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));">
          <div class="gav-kpi"><span class="gav-kpi-label">专栏收录中国航司</span><strong class="gav-kpi-value">${cnAll.length}</strong><span class="gav-kpi-sub">三大航 / 民营 / 港澳台 / 货航</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">样本总机队规模</span><strong class="gav-kpi-value">${totalFleet.toLocaleString('en-US')}</strong><span class="gav-kpi-sub">架客货主力机</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">全货机合计</span><strong class="gav-kpi-value">${totalCargo}</strong><span class="gav-kpi-sub">顺丰 / 中货航 / 邮政领衔</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">C919 商飞主力运营商</span><strong class="gav-kpi-value">${c919Count} 家</strong><span class="gav-kpi-sub">三大航全面商业运营</span></div>
        </div>
        <div class="gav-cn-camps">
          ${CN_CAMPS.filter((c) => c.id !== 'all').map((c) => {
            const cnt = cnAll.filter((a) => a.cnGroup === c.id).length;
            const fl = cnAll.filter((a) => a.cnGroup === c.id).reduce((s, a) => s + a.fleetTotal, 0);
            return `<div class="gav-alliance-card ${state.cnCamp === c.id ? 'active' : ''}" style="border-top-color:${c.color}" data-gav-cn-camp="${c.id}"><div style="display:flex;justify-content:space-between;"><strong style="font-size:13px;">${esc(c.zh)}</strong><span style="font-size:11px;color:var(--gav-sub);white-space:nowrap;">${cnt}家 · ${fl}架</span></div><div style="font-size:11px;color:var(--gav-sub);margin-top:5px;line-height:1.45;">${esc(c.desc)}</div></div>`;
          }).join('')}
        </div>
        <div class="gav-chips">${CN_CAMPS.map((c) => `<button type="button" class="gav-chip ${state.cnCamp === c.id ? 'active' : ''}" data-gav-cn-camp="${c.id}">${esc(c.zh)}</button>`).join('')}</div>
        <div class="gav-table-wrap">
          <table class="gav-table">
            <thead><tr><th>#</th><th>航空公司</th><th>阵营</th><th>机队</th><th>宽体%</th><th>客座率</th><th>国产干线</th><th>主枢纽与国际特色</th></tr></thead>
            <tbody>
              ${list.slice().sort((a, b) => b.fleetTotal - a.fleetTotal).map((a, idx) => {
                const camp = CN_CAMPS.find((c) => c.id === a.cnGroup);
                return `
                  <tr data-gav-poster="airline_dossier" data-gav-code="${esc(a.code)}">
                    <td class="gav-nowrap" style="color:var(--gav-sub);font-weight:700;">#${idx + 1}</td>
                    <td class="gav-nowrap"><div class="gav-airline-cell">${logoHtml(a.code, 28)}<div><strong>${esc(a.zh)}</strong> <span class="gav-code-pill">${esc(a.code)}</span><div style="font-size:10.5px;color:var(--gav-sub);">${esc(a.hq)} · ${esc(a.flagship)}</div></div></div></td>
                    <td class="gav-nowrap"><span class="gav-tag" style="color:${camp ? camp.color : 'inherit'};">${esc(camp ? camp.zh : a.model)}</span></td>
                    <td class="gav-nowrap"><strong>${a.fleetTotal}</strong></td>
                    <td class="gav-nowrap">${a.widebodyPct}%</td>
                    <td class="gav-nowrap">${a.plfPct ? a.plfPct + '%' : '货机'}</td>
                    <td class="gav-nowrap">${a.domesticJet && a.domesticJet !== '—' ? `<span class="gav-badge-c919">${esc(a.domesticJet)}</span>` : '—'}</td>
                    <td style="font-size:11px;color:var(--gav-sub);">${esc(a.hubs.join('/'))} · ${esc(a.intlStrength || a.note)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ===== Sub-View 3: Professional Aviation Fleet Hangar (Real 3-View Photography!) =====
  function renderAircraftView() {
    let list = state.aircraft.slice();
    if (state.acMission !== 'all') list = list.filter((a) => a.missionGroup === state.acMission);
    if (state.acMfg !== 'all') list = list.filter((a) => a.mfg === state.acMfg);
    list.sort((a, b) => b.rangeKm - a.rangeKm);

    const viewTabs = [
      { id: 'side',  zh: '侧面全貌' },
      { id: 'front', zh: '正面 / 进近' },
      { id: 'top',   zh: '俯瞰 / 爬升航拍' }
    ];
    const activeView = state.acView || 'side';
    const modalAc = state.modalAircraftId ? getAircraft(state.modalAircraftId) : null;
    const modalView = state.modalAcView || activeView;
    const modalPhoto = modalAc && modalAc.photos ? (modalAc.photos[modalView] || modalAc.photos.side) : null;

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <div>
            <h3 class="gav-panel-title">全球主力机型专业机库（22 款机型 × 3 视角共 66 张真实航司实拍 · 点击展开档案）</h3>
            <div style="font-size:11.5px;color:var(--gav-sub);margin-top:2px;">支持全局一键切换「侧面全貌 / 正面进近 / 俯瞰航拍」三视角真实摄影，同源 WebP 极速加载</div>
          </div>
          <div class="gav-actions">
            ${viewTabs.map((v) => `<button type="button" class="gav-btn ${activeView === v.id ? 'gav-btn-primary' : ''}" data-gav-ac-view="${v.id}">${v.zh}</button>`).join('')}
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="aircraft_matrix">生成实拍机库海报</button>
          </div>
        </div>
        <div class="gav-chips">
          ${MISSION_GROUPS.map((g) => `<button type="button" class="gav-chip ${state.acMission === g.id ? 'active' : ''}" data-gav-mission="${g.id}">${esc(g.zh)}</button>`).join('')}
          <span style="margin:0 4px;color:var(--gav-border);">|</span>
          ${MFGS.map((m) => `<button type="button" class="gav-chip ${state.acMfg === m ? 'active' : ''}" data-gav-mfg="${m}">${m === 'all' ? '全部制造商' : m}</button>`).join('')}
        </div>
        <div class="gav-hangar-grid">
          ${list.map((ac) => {
            const pct = Math.min(100, Math.round((ac.rangeKm / 18000) * 100));
            const ph = (ac.photos && (ac.photos[activeView] || ac.photos.side)) || null;
            return `
              <div class="gav-ac-card" data-gav-open-ac="${esc(ac.id)}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <div>
                    <div style="font-size:13.5px;font-weight:800;">${esc(ac.zh)}</div>
                    <div style="font-size:10.5px;color:var(--gav-sub);">${esc(ac.mfg)} · ${esc(ac.mfgHq || '')} · ${ac.entryYear}</div>
                  </div>
                  <span class="gav-tag" style="color:var(--gav-accent);font-weight:700;">${esc(ac.roleTag)}</span>
                </div>
                <div class="gav-ac-blueprint">
                  ${ph ? `<img src="${esc(ph.url)}" alt="${esc(ac.zh)} ${esc(ph.label)}" loading="lazy" decoding="async" />` : ''}
                  ${ph ? `<span class="gav-ac-view-pill">${esc(ph.label)}</span>` : ''}
                  ${ph ? `<span class="gav-ac-photo-badge">${esc(ph.livery)} · 长 ${ac.lengthM}m / 翼展 ${ac.wingspanM}m</span>` : ''}
                </div>
                <div>
                  <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--gav-sub);margin-bottom:3px;">
                    <span>最大航程</span><strong>${fmtNum(ac.rangeKm, 0)} km</strong>
                  </div>
                  <div class="gav-bar-bg"><div class="gav-bar-fill" style="width:${pct}%;background:${ac.body === 'freighter' ? '#2CA58D' : 'var(--gav-accent)'};"></div></div>
                </div>
                <div class="gav-ac-metrics">
                  <div><span>典型座级</span><strong>${ac.seatsTypical ? ac.seatsTypical + ' 座' : '全货机'}</strong></div>
                  <div><span>巡航马赫</span><strong>M ${ac.mach}</strong></div>
                  <div><span>起飞重</span><strong>${ac.mtowT ? ac.mtowT + ' t' : '—'}</strong></div>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;padding-top:2px;">
                  <div style="display:flex;gap:4px;align-items:center;">${ac.operators.slice(0, 4).map((op) => logoHtml(op, 20)).join('')}</div>
                  <span style="font-size:11px;color:var(--gav-accent);font-weight:700;">三视角实拍与档案 →</span>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>

      ${modalAc ? `
        <div class="gav-modal-backdrop" id="gav-ac-modal">
          <div class="gav-modal-card">
            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
              <div>
                <div class="gav-detail-code">${esc(modalAc.mfg)} · ${esc(modalAc.mfgHq || '')} · ${esc(modalAc.roleTag)}</div>
                <h3 style="margin:4px 0 2px;font-size:20px;font-weight:800;">${esc(modalAc.zh)} <span style="font-size:13px;font-weight:500;color:var(--gav-sub);">${esc(modalAc.en)}</span></h3>
              </div>
              <div style="display:flex;gap:8px;">
                <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="aircraft_dossier" data-gav-ac-id="${esc(modalAc.id)}">生成三视角实拍海报</button>
                <button type="button" class="gav-btn" id="gav-ac-modal-close">关闭</button>
              </div>
            </div>
            ${modalPhoto ? `
              <div class="gav-ac-modal-hero">
                <img src="${esc(modalPhoto.url)}" alt="${esc(modalAc.zh)} ${esc(modalPhoto.label)}" />
                <span class="gav-ac-view-pill">${esc(modalPhoto.label)}</span>
                <span class="gav-ac-photo-badge">${esc(modalPhoto.livery)}${modalPhoto.note ? ' · ' + esc(modalPhoto.note) : ''}</span>
              </div>
              <div class="gav-ac-thumbs-3">
                ${viewTabs.map((v) => {
                  const p = modalAc.photos && modalAc.photos[v.id];
                  return p ? `<button type="button" class="gav-ac-thumb-btn ${modalView === v.id ? 'active' : ''}" data-gav-modal-view="${v.id}"><img src="${esc(p.url)}" alt="${esc(v.zh)}" /><span>${esc(v.zh)} · ${esc(p.livery)}</span></button>` : '';
                }).join('')}
              </div>
            ` : ''}
            <div class="gav-kpi-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));">
              <div class="gav-mini-stat"><span>最大设计航程</span><strong>${fmtNum(modalAc.rangeKm, 0)} km</strong></div>
              <div class="gav-mini-stat"><span>典型座级 / 构型</span><strong>${modalAc.seatsTypical ? modalAc.seatsTypical + ' 座' : '全货机'}</strong></div>
              <div class="gav-mini-stat"><span>最大起飞重量 MTOW</span><strong>${modalAc.mtowT ? modalAc.mtowT + ' 吨' : '—'}</strong></div>
              <div class="gav-mini-stat"><span>巡航速度 / 升限</span><strong>M ${modalAc.mach} / ${modalAc.ceilingFt ? Math.round(modalAc.ceilingFt / 100) + 'FL' : '—'}</strong></div>
              <div class="gav-mini-stat"><span>机身长度</span><strong>${modalAc.lengthM} m</strong></div>
              <div class="gav-mini-stat"><span>翼展尺寸</span><strong>${modalAc.wingspanM} m</strong></div>
              <div class="gav-mini-stat"><span>动力装置</span><strong style="font-size:12px;">${esc(modalAc.engines)}</strong></div>
              <div class="gav-mini-stat"><span>首飞 / 投运</span><strong>${modalAc.firstFlight || '—'} / ${modalAc.entryYear}</strong></div>
            </div>
            <div class="gav-detail-card" style="gap:6px;">
              <div style="font-size:12px;"><strong>机舱布局：</strong>${esc(modalAc.cabinLayout || '—')} · <strong>气动/结构亮点：</strong>${esc(modalAc.wingFeature || '—')}</div>
              <div style="font-size:12px;"><strong>典型代表航线：</strong>${esc(modalAc.typicalRoutes || '—')}</div>
              <div style="font-size:12px;color:var(--gav-sub);line-height:1.6;"><strong>航空工程评价：</strong>${esc(modalAc.note)}</div>
            </div>
            <div>
              <div style="font-size:12px;font-weight:700;margin-bottom:6px;">全球代表性运营航司：</div>
              <div style="display:flex;flex-wrap:wrap;gap:10px;">
                ${modalAc.operators.map((code) => {
                  const al = getAirline(code);
                  return `<span style="display:inline-flex;align-items:center;gap:6px;padding:4px 8px;border:1px solid var(--gav-border);border-radius:6px;background:var(--gav-surface);font-size:12px;">${logoHtml(code, 22)}<strong>${esc(al ? al.zh : code)}</strong><span style="color:var(--gav-sub);font-size:10.5px;">${esc(code)}</span></span>`;
                }).join('')}
              </div>
            </div>
            <div style="font-size:10.5px;color:var(--gav-sub);line-height:1.5;">
              技术参数：${esc(modalAc.source || '制造商公开技术规格')}${modalPhoto ? ` · 实拍摄影：${esc(modalPhoto.artist)}（${esc(modalPhoto.license)} / Wikimedia Commons）` : ''}
            </div>
          </div>
        </div>
      ` : ''}
    `;
  }

  // ===== Sub-View 4: Personal Flight Import + 3D Relief Timeline + AI Prompts =====
  function renderMyFlightsView() {
    const imp = getImp();
    if (!imp) return '<div class="gav-panel">飞行导入引擎加载中...</div>';
    const flights = state.userFlights || [];
    const stats = imp.computeFlightStats(flights, state.userYear);
    const prompts = imp.buildAiProductionPrompts(stats, state.aiPlatform, state.aiStyle);
    const curPromptText = state.aiPromptTab === 'video' ? prompts.videoStoryboard : (state.aiPromptTab === 'social' ? prompts.socialCopy : prompts.imagePrompt);

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">我的飞行足迹 · 多格式导入与专属立体航线 / AI 视频工坊</h3>
          <div class="gav-actions">
            <button type="button" class="gav-btn" id="gav-uf-demo">加载示例数据</button>
            <button type="button" class="gav-btn" id="gav-uf-tpl">下载 CSV 模板</button>
            <button type="button" class="gav-btn" id="gav-uf-clear">清空</button>
          </div>
        </div>
        <div class="gav-import-grid">
          <div class="gav-dropzone">
            <strong style="font-size:13px;">上传 Excel / CSV / TSV 表格，或各种格式飞行截图</strong>
            <div style="font-size:11.5px;color:var(--gav-sub);">支持 .xlsx / .csv / .tsv / .json / .txt 及 PNG / JPG / WEBP / HEIC 图片预览</div>
            <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;">
              <label class="gav-btn gav-btn-primary" style="cursor:pointer;">选择表格<input id="gav-uf-file" type="file" accept=".xlsx,.xls,.csv,.tsv,.json,.txt" style="display:none;" /></label>
              <label class="gav-btn" style="cursor:pointer;">上传截图<input id="gav-uf-img" type="file" accept="image/*" multiple style="display:none;" /></label>
              <button type="button" class="gav-btn" id="gav-uf-copy-ocr">复制截图识别 Prompt</button>
            </div>
            ${state.importImages.length ? `<div class="gav-img-thumbs" style="justify-content:center;">${state.importImages.map((im, i) => `<div class="gav-img-thumb"><img src="${im.url}" alt="${esc(im.name)}" /><button type="button" data-gav-rm-img="${i}">×</button></div>`).join('')}</div>` : ''}
            ${state.importMsg ? `<div style="font-size:11.5px;color:#2CA58D;font-weight:700;">${esc(state.importMsg)}</div>` : ''}
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <label style="font-size:11.5px;font-weight:700;">粘贴 CSV / JSON / 自由航段（如 2026-01-14,PVG,HND,MU537 或 上海→东京）</label>
            <textarea id="gav-uf-textarea" class="gav-textarea" rows="4">${esc(state.importText)}</textarea>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="gav-btn gav-btn-primary" id="gav-uf-parse-replace">解析并覆盖</button>
              <button type="button" class="gav-btn" id="gav-uf-parse-append">解析并追加</button>
            </div>
          </div>
        </div>
        <div class="gav-panel-head" style="padding-top:6px;border-top:1px solid var(--gav-border);">
          <div class="gav-chips">
            <strong style="font-size:12px;">统计周期：</strong>
            <button type="button" class="gav-chip ${state.userYear === 'all' ? 'active' : ''}" data-gav-uf-year="all">全部 (${flights.length})</button>
            ${stats.availableYears.map((yr) => `<button type="button" class="gav-chip ${state.userYear === yr ? 'active' : ''}" data-gav-uf-year="${yr}">${yr} 年度</button>`).join('')}
          </div>
          <div class="gav-actions">
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="my_flights" data-gav-poster-mode-style="${state.theme === 'light' ? 'atlas_archival' : 'aero_obsidian'}">生成静态海报</button>
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="my_flights" data-gav-poster-mode-style="layered_relief">生成动态航线视频 / GIF</button>
          </div>
        </div>
        <div class="gav-kpi-grid">
          <div class="gav-kpi"><span class="gav-kpi-label">总航次</span><strong class="gav-kpi-value">${stats.count}</strong><span class="gav-kpi-sub">${esc(stats.yearLabel)}</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">累计飞行里程</span><strong class="gav-kpi-value">${fmtNum(stats.totalKm, 0)}</strong><span class="gav-kpi-sub">约绕地球 ${stats.earthLaps} 圈</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">累计在空时长</span><strong class="gav-kpi-value">${stats.totalHr}h</strong><span class="gav-kpi-sub">急流修正估算</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">打卡机场</span><strong class="gav-kpi-value">${stats.airportsCount}</strong><span class="gav-kpi-sub">${stats.citiesCount}城 · ${stats.countriesCount}国</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">最远单程</span><strong class="gav-kpi-value" style="font-size:15px;">${stats.longest ? `${stats.longest.from}→${stats.longest.to}` : '—'}</strong><span class="gav-kpi-sub">${stats.longest ? fmtNum(stats.longest.km, 0) + ' km' : ''}</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">飞行人格</span><strong class="gav-kpi-value" style="font-size:15.5px;color:var(--gav-accent);">${esc(stats.persona)}</strong><span class="gav-kpi-sub">CO₂ ${fmtNum(stats.totalCo2Kg, 0)} kg</span></div>
        </div>
        <div class="gav-atlas-grid">
          <div class="gav-map-shell">
            <canvas id="gav-my-relief-canvas"></canvas>
            <div class="gav-map-controls">
              <span>中国 105°E 居中 6 层立体地貌 · 个人航迹时间轴动态演示</span>
              <span>最常飞：${stats.topRoute ? `${stats.topRoute.pair} (${stats.topRoute.count}次)` : '—'}</span>
            </div>
          </div>
          <div class="gav-detail-card" style="max-height:420px;overflow-y:auto;">
            <strong style="font-size:13px;">航段校对表（${stats.flights.length} 条）</strong>
            ${stats.flights.map((f, idx) => `<div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:5px 7px;background:var(--gav-card);border:1px solid var(--gav-border);border-radius:5px;"><div style="display:flex;align-items:center;gap:7px;">${logoHtml(f.airline, 22)}<div><strong>${esc(f.from)} → ${esc(f.to)}</strong> <span style="color:var(--gav-sub);">${esc(f.date)} ${esc(f.flightNo)}</span><div style="font-size:10.5px;color:var(--gav-sub);">${esc(f.fromAp.cityZh)}→${esc(f.toAp.cityZh)} · ${fmtNum(f.km, 0)}km</div></div></div><button type="button" class="gav-btn" style="padding:2px 7px;" data-gav-rm-flight="${idx}">×</button></div>`).join('') || '<div style="font-size:12px;color:var(--gav-sub);padding:12px 0;">暂无记录</div>'}
          </div>
        </div>
        <div class="gav-panel-head" style="padding-top:8px;border-top:1px solid var(--gav-border);">
          <h3 class="gav-panel-title">多平台 AI 视频与生图制作指令生成器</h3>
          <div class="gav-actions">
            <select id="gav-ai-platform" class="gav-select">${imp.AI_PLATFORMS.map((p) => `<option value="${p.id}" ${state.aiPlatform === p.id ? 'selected' : ''}>${esc(p.zh)}</option>`).join('')}</select>
            <select id="gav-ai-style" class="gav-select">${imp.AI_STYLES.map((s) => `<option value="${s.id}" ${state.aiStyle === s.id ? 'selected' : ''}>风格：${esc(s.zh)}</option>`).join('')}</select>
          </div>
        </div>
        <div class="gav-chips">
          <button type="button" class="gav-chip ${state.aiPromptTab === 'image' ? 'active' : ''}" data-gav-ai-tab="image">海报生图 Prompt</button>
          <button type="button" class="gav-chip ${state.aiPromptTab === 'video' ? 'active' : ''}" data-gav-ai-tab="video">12s 飞行视频分镜 Prompt</button>
          <button type="button" class="gav-chip ${state.aiPromptTab === 'social' ? 'active' : ''}" data-gav-ai-tab="social">朋友圈 / 小绿书配文</button>
        </div>
        <div class="gav-prompt-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:11.5px;color:var(--gav-accent);">${esc((imp.AI_PLATFORMS.find((p) => p.id === state.aiPlatform) || {}).zh)} · ${esc((imp.AI_STYLES.find((s) => s.id === state.aiStyle) || {}).zh)}</strong>
            <button type="button" class="gav-btn gav-btn-primary" id="gav-ai-copy">一键复制指令</button>
          </div>
          <pre id="gav-ai-prompt-pre">${esc(curPromptText)}</pre>
        </div>
      </div>
    `;
  }

  // ===== Sub-View 5–8: Airports, Global Airlines (with Logos!), Lab, Cargo (Fixed # Alignment!) =====
  function renderAirportsView() {
    const q = state.apQuery.trim().toLowerCase();
    let list = state.airports.slice();
    if (state.apRegion !== 'all') list = list.filter((a) => a.region === state.apRegion);
    if (state.apCitySys !== 'all') list = list.filter((a) => a.citySystemId === state.apCitySys);
    if (q) list = list.filter((a) => a.code.toLowerCase().includes(q) || a.icao.toLowerCase().includes(q) || a.zh.toLowerCase().includes(q) || a.cityZh.toLowerCase().includes(q) || a.country.toLowerCase().includes(q));
    list.sort((a, b) => (Number(b.stats[state.apSort]) || 0) - (Number(a.stats[state.apSort]) || 0));
    const cur = getAirport(state.selectedAirport) || list[0] || state.airports[0];

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">全球主要枢纽机场档案库（${list.length} / ${state.airports.length} 座）</h3>
          <div class="gav-pk-bar"><span>双雄 PK：<strong>${esc(state.pkAirportA)}</strong> vs <strong>${esc(state.pkAirportB)}</strong></span><button type="button" class="gav-btn gav-btn-primary" data-gav-poster="aviation_pk" data-gav-pk-kind="airport">生成 PK 海报</button></div>
        </div>
        <div class="gav-filter-bar">
          <input id="gav-ap-search" type="text" class="gav-input" value="${esc(state.apQuery)}" placeholder="搜索机场 / 城市 / IATA..." />
          <select id="gav-ap-region" class="gav-select">${REGIONS.map((r) => `<option value="${r.id}" ${state.apRegion === r.id ? 'selected' : ''}>${r.zh}</option>`).join('')}</select>
          <select id="gav-ap-citysys" class="gav-select">${CITY_SYSTEMS.map((r) => `<option value="${r.id}" ${state.apCitySys === r.id ? 'selected' : ''}>${r.zh}</option>`).join('')}</select>
          <select id="gav-ap-sort" class="gav-select">
            <option value="passengersM" ${state.apSort === 'passengersM' ? 'selected' : ''}>按客运吞吐</option>
            <option value="cargoKt" ${state.apSort === 'cargoKt' ? 'selected' : ''}>按货运吞吐</option>
            <option value="intlSharePct" ${state.apSort === 'intlSharePct' ? 'selected' : ''}>按国际占比</option>
            <option value="longestRunwayM" ${state.apSort === 'longestRunwayM' ? 'selected' : ''}>按最长跑道</option>
          </select>
        </div>
        <div class="gav-split-2">
          <div class="gav-table-wrap">
            <table class="gav-table">
              <thead><tr><th>#</th><th>代码</th><th>机场 / 城市</th><th>客运</th><th>货运(kt)</th><th>国际%</th><th>跑道</th><th>基地航司</th></tr></thead>
              <tbody>${list.map((a, idx) => `<tr class="${state.selectedAirport === a.code ? 'selected' : ''}" data-gav-select-ap="${esc(a.code)}"><td class="gav-nowrap" style="color:var(--gav-sub);font-weight:700;">#${idx + 1}</td><td class="gav-nowrap"><span class="gav-code-pill">${esc(a.code)}</span></td><td><strong>${esc(a.zh)}</strong><div style="font-size:10.5px;color:var(--gav-sub);">${esc(a.country)} · ${esc(a.cityZh)}</div></td><td class="gav-nowrap">${fmtNum(a.stats.passengersM)}M</td><td class="gav-nowrap">${fmtNum(a.stats.cargoKt, 0)}</td><td class="gav-nowrap">${fmtNum(a.stats.intlSharePct, 0)}%</td><td class="gav-nowrap">${a.stats.runways}条 / ${fmtNum(a.stats.longestRunwayM, 0)}m</td><td class="gav-nowrap">${a.hubFor.slice(0, 3).map((hc) => logoHtml(hc, 20)).join(' ')}</td></tr>`).join('')}</tbody>
            </table>
          </div>
          ${cur ? `
            <div class="gav-detail-card">
              <div class="gav-detail-code">${esc(cur.code)} · ${esc(cur.icao)} · 海拔 ${cur.elevM}m</div>
              <div><div style="font-size:15.5px;font-weight:800;">${esc(cur.zh)}</div><div style="font-size:11.5px;color:var(--gav-sub);">${esc(cur.en)}</div></div>
              <div class="gav-detail-stats">
                <div class="gav-mini-stat"><span>年客运量</span><strong>${fmtNum(cur.stats.passengersM)}M</strong></div>
                <div class="gav-mini-stat"><span>年货运量</span><strong>${fmtNum(cur.stats.cargoKt, 0)}kt</strong></div>
                <div class="gav-mini-stat"><span>起降架次</span><strong>${fmtNum(cur.stats.movementsK, 0)}k</strong></div>
                <div class="gav-mini-stat"><span>航站楼</span><strong>${cur.stats.terminals} 座</strong></div>
              </div>
              <div style="font-size:11.5px;color:var(--gav-sub);line-height:1.5;">${esc(cur.roleNote)}</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="airport_dossier" data-gav-code="${esc(cur.code)}">导出机场名片</button>
                <button type="button" class="gav-btn" data-gav-set-pk="apA:${esc(cur.code)}">PK A</button>
                <button type="button" class="gav-btn" data-gav-set-pk="apB:${esc(cur.code)}">PK B</button>
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderAirlinesView() {
    const q = state.alQuery.trim().toLowerCase();
    let list = state.airlines.slice();
    if (state.alAlliance !== 'all') list = list.filter((a) => a.alliance === state.alAlliance);
    if (state.alModel !== 'all') list = list.filter((a) => a.model === state.alModel);
    if (q) list = list.filter((a) => a.code.toLowerCase().includes(q) || a.zh.toLowerCase().includes(q) || a.country.toLowerCase().includes(q) || a.flagship.toLowerCase().includes(q));
    list.sort((a, b) => (Number(b[state.alSort]) || 0) - (Number(a[state.alSort]) || 0));
    const cur = getAirline(state.selectedAirline) || list[0] || state.airlines[0];

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">全球三大航空联盟与 ${state.airlines.length} 家主力航司（全品牌矢量徽标）</h3>
          <div class="gav-pk-bar"><span>航司 PK：<strong>${esc(state.pkAirlineA)}</strong> vs <strong>${esc(state.pkAirlineB)}</strong></span><button type="button" class="gav-btn gav-btn-primary" data-gav-poster="aviation_pk" data-gav-pk-kind="airline">生成 PK 海报</button></div>
        </div>
        <div class="gav-alliance-grid">
          ${state.alliances.map((al) => {
            const cnt = state.airlines.filter((x) => x.alliance === al.id).length;
            const fl = state.airlines.filter((x) => x.alliance === al.id).reduce((s, x) => s + (x.fleetTotal || 0), 0);
            return `<div class="gav-alliance-card ${state.alAlliance === al.id ? 'active' : ''}" style="border-top-color:${al.color}" data-gav-alliance="${al.id}"><div style="display:flex;justify-content:space-between;"><strong style="font-size:13px;">${esc(al.zh)}</strong><span style="font-size:11px;color:var(--gav-sub);">${cnt}家 · ${fl}架</span></div><div style="font-size:11px;color:var(--gav-sub);margin-top:4px;line-height:1.4;">${esc(al.desc)}</div></div>`;
          }).join('')}
        </div>
        <div class="gav-filter-bar">
          <input id="gav-al-search" type="text" class="gav-input" value="${esc(state.alQuery)}" placeholder="搜索航司 / 国家 / 旗舰机型..." />
          <select id="gav-al-model" class="gav-select"><option value="all" ${state.alModel === 'all' ? 'selected' : ''}>全部模式</option><option value="FSC" ${state.alModel === 'FSC' ? 'selected' : ''}>FSC</option><option value="LCC" ${state.alModel === 'LCC' ? 'selected' : ''}>LCC</option><option value="CARGO" ${state.alModel === 'CARGO' ? 'selected' : ''}>CARGO</option></select>
          <select id="gav-al-sort" class="gav-select"><option value="fleetTotal" ${state.alSort === 'fleetTotal' ? 'selected' : ''}>按机队</option><option value="revUsdB" ${state.alSort === 'revUsdB' ? 'selected' : ''}>按营收</option><option value="annualPaxM" ${state.alSort === 'annualPaxM' ? 'selected' : ''}>按客运</option><option value="widebodyPct" ${state.alSort === 'widebodyPct' ? 'selected' : ''}>按宽体%</option></select>
        </div>
        <div class="gav-split-2">
          <div class="gav-table-wrap">
            <table class="gav-table">
              <thead><tr><th>#</th><th>航空公司</th><th>模式</th><th>机队</th><th>宽体%</th><th>客运(M)</th><th>营收($B)</th><th>通航国</th></tr></thead>
              <tbody>${list.map((a, idx) => `<tr class="${state.selectedAirline === a.code ? 'selected' : ''}" data-gav-select-al="${esc(a.code)}"><td class="gav-nowrap" style="color:var(--gav-sub);font-weight:700;">#${idx + 1}</td><td class="gav-nowrap"><div class="gav-airline-cell">${logoHtml(a.code, 26)}<div><strong>${esc(a.zh)}</strong> <span class="gav-code-pill">${esc(a.code)}</span><div style="font-size:10.5px;color:var(--gav-sub);">${esc(a.country)}</div></div></div></td><td class="gav-nowrap"><span class="gav-tag">${esc(a.model)}</span></td><td class="gav-nowrap"><strong>${a.fleetTotal}</strong></td><td class="gav-nowrap">${a.widebodyPct}%</td><td class="gav-nowrap">${a.annualPaxM || '—'}</td><td class="gav-nowrap">${a.revUsdB ? '$' + fmtNum(a.revUsdB, 1) : '—'}</td><td class="gav-nowrap">${a.destCountries}</td></tr>`).join('')}</tbody>
            </table>
          </div>
          ${cur ? `
            <div class="gav-detail-card">
              <div style="display:flex;align-items:center;gap:10px;">${logoHtml(cur.code, 42)}<div><div class="gav-detail-code">${esc(cur.code)} · ${esc(cur.icao)} · ${cur.founded}</div><div style="font-size:16px;font-weight:800;">${esc(cur.zh)}</div></div></div>
              <div class="gav-detail-stats">
                <div class="gav-mini-stat"><span>总机队 / 机龄</span><strong>${cur.fleetTotal} / ${cur.avgAgeYr}年</strong></div>
                <div class="gav-mini-stat"><span>宽体机占比</span><strong>${cur.widebodyPct}%</strong></div>
                <div class="gav-mini-stat"><span>客座率 PLF</span><strong>${cur.plfPct ? cur.plfPct + '%' : '货运'}</strong></div>
                <div class="gav-mini-stat"><span>全货机</span><strong>${cur.cargoCount} 架</strong></div>
              </div>
              <div style="font-size:11.5px;color:var(--gav-sub);line-height:1.5;">${esc(cur.note)}</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="airline_dossier" data-gav-code="${esc(cur.code)}">导出航司档案</button>
                <button type="button" class="gav-btn" data-gav-set-pk="alA:${esc(cur.code)}">PK A</button>
                <button type="button" class="gav-btn" data-gav-set-pk="alB:${esc(cur.code)}">PK B</button>
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderLabView() {
    const geo = getGeo();
    const fromAp = getAirport(state.labFrom) || state.airports[0], toAp = getAirport(state.labTo) || state.airports[1];
    const metrics = geo && fromAp && toAp ? geo.estimateFlightMetrics(fromAp.lon, fromAp.lat, toAp.lon, toAp.lat, { cabin: state.labCabin }) : null;
    const matchingAircraft = metrics ? state.aircraft.filter((ac) => ac.body !== 'freighter' && ac.rangeKm >= metrics.actualEstKm).sort((a, b) => a.rangeKm - b.rangeKm).slice(0, 5) : [];
    const oneStops = fromAp && toAp ? computeOneStopSuggestions(fromAp.code, toAp.code) : [];
    const options = state.airports.map((a) => `<option value="${esc(a.code)}">${esc(a.code)} · ${esc(a.cityZh)}</option>`).join('');
    const presets = [['PVG', 'LAX'], ['PEK', 'JFK'], ['SIN', 'JFK'], ['CAN', 'SYD'], ['HEL', 'HND'], ['PER', 'LHR'], ['HKG', 'ANC']];

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">大圆航程与飞行力学实验室（中国 105°E 居中 / 北极视角）</h3>
          <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="route_brief">生成专属航程简报海报</button>
        </div>
        <div class="gav-chips">${presets.map((p) => `<button type="button" class="gav-chip ${state.labFrom === p[0] && state.labTo === p[1] ? 'active' : ''}" data-gav-preset="${p[0]}:${p[1]}">${p[0]} ↔ ${p[1]}</button>`).join('')}</div>
        <div class="gav-picker-row">
          <div class="gav-field"><label>起点机场</label><select id="gav-lab-from" class="gav-select">${options}</select></div>
          <button type="button" class="gav-btn" id="gav-lab-swap">⇄ 互换</button>
          <div class="gav-field"><label>终点机场</label><select id="gav-lab-to" class="gav-select">${options}</select></div>
          <div class="gav-field"><label>CO₂ 舱位</label><select id="gav-lab-cabin" class="gav-select">${CABINS.map((c) => `<option value="${c.id}" ${state.labCabin === c.id ? 'selected' : ''}>${c.zh}</option>`).join('')}</select></div>
        </div>
        <div class="gav-lab-grid">
          <div class="gav-map-shell">
            ${buildPolarOrLabSvg({ projection: state.labProjection, labPair: { from: fromAp, to: toAp }, showStraight: state.showStraightDemo })}
            <div class="gav-map-controls">
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="gav-chip ${state.labProjection === 'china' ? 'active' : ''}" data-gav-lab-proj="china">中国中心 105°E</button>
                <button type="button" class="gav-chip ${state.labProjection === 'polar' ? 'active' : ''}" data-gav-lab-proj="polar">北极极地视角</button>
                <button type="button" class="gav-chip ${state.showStraightDemo ? 'active' : ''}" data-gav-toggle-straight="1">对比平面直线错觉</button>
              </div>
              <span>实线：真实大圆最短路径</span>
            </div>
          </div>
          <div class="gav-detail-card">
            ${metrics ? `
              <div class="gav-detail-code">${esc(fromAp.code)} → ${esc(toAp.code)}</div>
              <div class="gav-detail-stats">
                <div class="gav-mini-stat"><span>球面大圆距离</span><strong>${fmtNum(metrics.greatCircleKm, 0)} km</strong></div>
                <div class="gav-mini-stat"><span>海里参考</span><strong>${fmtNum(metrics.greatCircleNm, 0)} nm</strong></div>
                <div class="gav-mini-stat"><span>去程参考耗时</span><strong>${fmtHrMin(metrics.outboundHr)}</strong></div>
                <div class="gav-mini-stat"><span>返程参考耗时</span><strong>${fmtHrMin(metrics.returnHr)}</strong></div>
                <div class="gav-mini-stat"><span>顺逆风差</span><strong>${metrics.windDeltaMin > 0 ? '+' : ''}${metrics.windDeltaMin} min</strong></div>
                <div class="gav-mini-stat"><span>单客 CO₂</span><strong>${fmtNum(metrics.co2Kg, 0)} kg</strong></div>
              </div>
              <div class="gav-tag-row">${matchingAircraft.map((m) => `<span class="gav-tag">${esc(m.zh)}</span>`).join('')}</div>
              <div style="display:flex;flex-direction:column;gap:4px;">
                ${oneStops.map((s) => `<div style="display:flex;justify-content:space-between;font-size:11.5px;padding:4px 7px;background:var(--gav-card);border:1px solid var(--gav-border);border-radius:4px;"><span>经 <strong>${esc(s.hub.code)}</strong> ${esc(s.hub.cityZh)}</span><span style="font-variant-numeric:tabular-nums;">${fmtNum(s.totalKm, 0)} km (+${s.detourPct}%)</span></div>`).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function renderCargoView() {
    const cargoTop = state.airports.slice().sort((a, b) => b.stats.cargoKt - a.stats.cargoKt).slice(0, 12);
    const maxCargo = cargoTop[0] ? cargoTop[0].stats.cargoKt : 1;
    const airspaceInfo = getLiveAirspaceInfo();
    const detourRoutes = state.routes.filter((r) => r.category === 'detour');

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">全球航空货运命脉与敏感空域联动</h3>
          <div class="gav-actions">
            <button type="button" class="gav-btn" data-gav-jump="sec-macro-global-security">前往四流安全监测台</button>
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="cargo_corridors">生成货运走廊海报</button>
          </div>
        </div>
        <div class="gav-cargo-grid">
          <div class="gav-detail-card">
            <strong style="font-size:13px;">全球 Top 12 货运枢纽机场（千吨参考）</strong>
            <div>
              ${cargoTop.map((a, i) => `
                <div class="gav-bar-row">
                  <span class="gav-rank-num">#${i + 1}</span>
                  <span class="gav-code-pill">${esc(a.code)}</span>
                  <span class="gav-bar-city">${esc(a.cityZh)}</span>
                  <div class="gav-bar-bg"><div class="gav-bar-fill" style="width:${((a.stats.cargoKt / maxCargo) * 100).toFixed(1)}%;background:${a.tags.includes('cargo-king') ? '#2CA58D' : '#E6B85C'};"></div></div>
                  <span class="gav-bar-val">${fmtNum(a.stats.cargoKt, 0)} kt</span>
                </div>
              `).join('')}
            </div>
          </div>
          <div class="gav-detail-card">
            <div style="display:flex;justify-content:space-between;"><strong style="font-size:13px;">4 大敏感空域态势</strong><span class="gav-tag">${airspaceInfo.live ? 'OpenSky 实时' : '基线监测'}</span></div>
            <div class="gav-airspace-grid">${airspaceInfo.zones.map((z) => `<div class="gav-airspace-item"><div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:3px;"><span>${esc(z.name)}</span><span style="color:#FF7B54;">${esc(z.level)}</span></div><div style="color:var(--gav-sub);line-height:1.4;">${esc(z.impact)}</div></div>`).join('')}</div>
          </div>
        </div>
        <div class="gav-table-wrap">
          <table class="gav-table">
            <thead><tr><th>#</th><th>监测航线</th><th>大圆最短</th><th>修正估算</th><th>系数</th><th>去/返耗时</th><th>观察说明</th></tr></thead>
            <tbody>${detourRoutes.map((r, i) => `<tr data-gav-preset="${esc(r.from)}:${esc(r.to)}"><td class="gav-nowrap" style="color:var(--gav-sub);font-weight:700;">#${i + 1}</td><td class="gav-nowrap"><strong>${esc(r.from)} → ${esc(r.to)}</strong></td><td class="gav-nowrap">${fmtNum(r.greatCircleKm, 0)} km</td><td class="gav-nowrap">${fmtNum(r.actualEstKm, 0)} km</td><td class="gav-nowrap"><strong style="color:#FF7B54;">×${r.routingFactor}</strong></td><td class="gav-nowrap">${fmtHrMin(r.outboundHr)} / ${fmtHrMin(r.returnHr)}</td><td>${esc(r.note)}</td></tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function render() {
    const el = document.getElementById(ROOT_ID);
    if (!el) return;
    stopReliefLoop();

    if (state.loading) { el.innerHTML = `<div class="gav-root" data-gav-theme="${state.theme}"><div class="gav-panel"><div style="padding:28px;text-align:center;color:var(--gav-sub);">正在加载全球航线与航空全景数据...</div></div></div>`; return; }
    if (state.error) { el.innerHTML = `<div class="gav-root" data-gav-theme="${state.theme}"><div class="gav-panel"><div style="padding:24px;color:#FF595E;">加载失败：${esc(state.error)}</div></div></div>`; return; }
    if (!state.loaded) return;

    const longest = state.routes.reduce((best, r) => (!best || r.greatCircleKm > best.greatCircleKm ? r : best), null);
    const tabs = [
      { id: 'atlas', zh: '中国中心航线沙盘' },
      { id: 'cn_carriers', zh: '中国航司专栏' },
      { id: 'aircraft', zh: `机型专业机库 (${state.aircraft.length})` },
      { id: 'my_flights', zh: '我的飞行足迹' },
      { id: 'airports', zh: `机场枢纽 (${state.airports.length})` },
      { id: 'airlines', zh: `全球航司 (${state.airlines.length})` },
      { id: 'lab', zh: '航程实验室' },
      { id: 'cargo', zh: '货运与空域' }
    ];

    let bodyHtml = '';
    if (state.activeTab === 'atlas') bodyHtml = renderAtlasView();
    else if (state.activeTab === 'cn_carriers') bodyHtml = renderCnCarriersView();
    else if (state.activeTab === 'aircraft') bodyHtml = renderAircraftView();
    else if (state.activeTab === 'my_flights') bodyHtml = renderMyFlightsView();
    else if (state.activeTab === 'airports') bodyHtml = renderAirportsView();
    else if (state.activeTab === 'airlines') bodyHtml = renderAirlinesView();
    else if (state.activeTab === 'lab') bodyHtml = renderLabView();
    else if (state.activeTab === 'cargo') bodyHtml = renderCargoView();

    el.innerHTML = `
      <div class="gav-root" data-gav-theme="${state.theme}">
        <div class="gav-toolbar">
          <div class="gav-tabs">${tabs.map((t) => `<button type="button" class="gav-tab ${state.activeTab === t.id ? 'active' : ''}" data-gav-tab="${t.id}">${t.zh}</button>`).join('')}</div>
          <div class="gav-actions">
            <button type="button" class="gav-btn" data-gav-toggle-theme="1">${state.theme === 'dark' ? '☀ 切换浅色年鉴' : '☾ 切换深空战术'}</button>
            <button type="button" class="gav-btn" data-gav-poster-style="layered_relief">层叠浮雕动态图</button>
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="route_atlas">海报工坊 / 导出</button>
          </div>
        </div>
        <div class="gav-kpi-grid">
          <div class="gav-kpi"><span class="gav-kpi-label">全球核心枢纽</span><strong class="gav-kpi-value">${state.airports.length}</strong><span class="gav-kpi-sub">真实 110m 地形沙盘</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">全徽标航司库</span><strong class="gav-kpi-value">${state.airlines.length}</strong><span class="gav-kpi-sub">含中国专栏 16 家</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">精选代表航线</span><strong class="gav-kpi-value">${state.routes.length}</strong><span class="gav-kpi-sub">中国 105°E 正中</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">主力机型蓝图</span><strong class="gav-kpi-value">${state.aircraft.length}</strong><span class="gav-kpi-sub">真实长度比例尺对比</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">最长直飞基准</span><strong class="gav-kpi-value">${longest ? fmtNum(longest.greatCircleKm, 0) : '—'}<small style="font-size:11px;font-weight:500;">km</small></strong><span class="gav-kpi-sub">${longest ? `${longest.from}↔${longest.to}` : ''}</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">我的飞行足迹</span><strong class="gav-kpi-value">${state.userFlights.length}</strong><span class="gav-kpi-sub">表格/截图导入与AI指令</span></div>
        </div>
        ${bodyHtml}
        <div class="gav-note-footer"><strong>数据口径说明：</strong>${esc(state.meta?.noteZh || '基线参考 ACI World / OAG / IATA / 航司年报；航程按球面大圆实算。')}</div>
      </div>
    `;

    const selFrom = document.getElementById('gav-lab-from'); if (selFrom) selFrom.value = state.labFrom;
    const selTo = document.getElementById('gav-lab-to'); if (selTo) selTo.value = state.labTo;

    if ((state.activeTab === 'atlas' && state.mapMode !== 'polar') || state.activeTab === 'my_flights') {
      startReliefLoop();
    }
  }

  function applyImportedFlights(res, append) {
    const imp = getImp();
    if (!res || !res.flights) return;
    if (res.flights.length) {
      state.userFlights = append ? state.userFlights.concat(res.flights) : res.flights.slice();
      if (imp) imp.saveStoredFlights(state.userFlights);
      state.importMsg = `成功导入 ${res.flights.length} 段航程${res.warnings && res.warnings.length ? `（跳过 ${res.warnings.length} 行）` : ''}`;
    } else state.importMsg = (res.warnings && res.warnings[0]) || '未识别到有效航段';
    render();
  }

  function bindEvents() {
    if (initBound) return;
    initBound = true;

    if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
      window.addEventListener('finhub:themechange', (e) => {
        const nextTheme = e && e.detail && e.detail.isDark ? 'dark' : 'light';
        if (state.theme !== nextTheme) {
          state.theme = nextTheme;
          if (state.loaded) render();
        }
      });
    }

    document.addEventListener('click', (e) => {
      const rootEl = document.getElementById(ROOT_ID);
      if (!rootEl || !rootEl.contains(e.target)) return;
      const imp = getImp();

      // Click airport pins on live 6-layer relief canvas
      if (e.target.id === 'gav-live-relief-canvas' && lastReliefHits.length) {
        const rect = e.target.getBoundingClientRect();
        const mx = e.clientX - rect.left, my = e.clientY - rect.top;
        let hit = null, bestD = 18;
        for (const h of lastReliefHits) {
          const d = Math.hypot(mx - h.x, my - h.y);
          if (d < bestD) { bestD = d; hit = h; }
        }
        if (hit) { state.selectedAirport = hit.code; render(); return; }
      }

      if (e.target.closest('[data-gav-toggle-theme]')) { state.theme = state.theme === 'dark' ? 'light' : 'dark'; render(); return; }
      const tabBtn = e.target.closest('[data-gav-tab]'); if (tabBtn) { state.activeTab = tabBtn.dataset.gavTab; render(); return; }
      const mmBtn = e.target.closest('[data-gav-mapmode]'); if (mmBtn) { state.mapMode = mmBtn.dataset.gavMapmode; render(); return; }
      const catBtn = e.target.closest('[data-gav-cat]'); if (catBtn) { state.routeCategory = catBtn.dataset.gavCat; render(); return; }
      const cnBtn = e.target.closest('[data-gav-cn-camp]'); if (cnBtn) { state.cnCamp = cnBtn.dataset.gavCnCamp; render(); return; }
      const misBtn = e.target.closest('[data-gav-mission]'); if (misBtn) { state.acMission = misBtn.dataset.gavMission; render(); return; }
      const mfgBtn = e.target.closest('[data-gav-mfg]'); if (mfgBtn) { state.acMfg = mfgBtn.dataset.gavMfg; render(); return; }
      const acViewBtn = e.target.closest('[data-gav-ac-view]'); if (acViewBtn) { state.acView = acViewBtn.dataset.gavAcView; render(); return; }
      const modalViewBtn = e.target.closest('[data-gav-modal-view]'); if (modalViewBtn) { state.modalAcView = modalViewBtn.dataset.gavModalView; render(); return; }
      const openAc = e.target.closest('[data-gav-open-ac]'); if (openAc) { state.modalAircraftId = openAc.dataset.gavOpenAc; state.modalAcView = state.acView || 'side'; render(); return; }
      if (e.target.id === 'gav-ac-modal' || e.target.id === 'gav-ac-modal-close') { state.modalAircraftId = null; render(); return; }
      if (e.target.closest('[data-gav-clear-ap]')) { state.selectedAirport = null; render(); return; }
      const selAp = e.target.closest('[data-gav-select-ap]'); if (selAp) { state.selectedAirport = selAp.dataset.gavSelectAp; render(); return; }
      const selAl = e.target.closest('[data-gav-select-al]'); if (selAl) { state.selectedAirline = selAl.dataset.gavSelectAl; render(); return; }
      const alCard = e.target.closest('[data-gav-alliance]'); if (alCard) { state.alAlliance = state.alAlliance === alCard.dataset.gavAlliance ? 'all' : alCard.dataset.gavAlliance; render(); return; }
      const labProj = e.target.closest('[data-gav-lab-proj]'); if (labProj) { state.labProjection = labProj.dataset.gavLabProj; render(); return; }
      if (e.target.closest('[data-gav-toggle-straight]')) { state.showStraightDemo = !state.showStraightDemo; render(); return; }
      const labFrom = e.target.closest('[data-gav-lab-from]'); if (labFrom) { state.labFrom = labFrom.dataset.gavLabFrom; if (state.labFrom === state.labTo) state.labTo = 'LAX'; state.activeTab = 'lab'; render(); return; }
      const preset = e.target.closest('[data-gav-preset]'); if (preset) { const [f, t] = preset.dataset.gavPreset.split(':'); if (f && t) { state.labFrom = f; state.labTo = t; state.activeTab = 'lab'; render(); } return; }
      if (e.target.closest('#gav-lab-swap')) { const tmp = state.labFrom; state.labFrom = state.labTo; state.labTo = tmp; render(); return; }
      const pkBtn = e.target.closest('[data-gav-set-pk]'); if (pkBtn) { const [s, v] = pkBtn.dataset.gavSetPk.split(':'); if (s === 'apA') state.pkAirportA = v; if (s === 'apB') state.pkAirportB = v; if (s === 'alA') state.pkAirlineA = v; if (s === 'alB') state.pkAirlineB = v; render(); return; }
      const jump = e.target.closest('[data-gav-jump]'); if (jump) { jumpToSection(jump.dataset.gavJump); return; }

      if (e.target.id === 'gav-uf-demo' && imp) { state.userFlights = imp.DEMO_FLIGHTS.slice(); state.userYear = 'all'; imp.saveStoredFlights(state.userFlights); state.importMsg = `已加载 ${state.userFlights.length} 段示例航程`; render(); return; }
      if (e.target.id === 'gav-uf-tpl' && imp) { imp.downloadCsvTemplate(); return; }
      if (e.target.id === 'gav-uf-clear' && imp) { state.userFlights = []; state.userYear = 'all'; state.importMsg = '已清空'; imp.saveStoredFlights([]); render(); return; }
      if (e.target.id === 'gav-uf-copy-ocr' && imp) { copyText(imp.buildImageOcrPrompt(), '截图识别 Prompt'); return; }
      if (e.target.id === 'gav-uf-parse-replace' && imp) { const ta = document.getElementById('gav-uf-textarea'); state.importText = ta ? ta.value : state.importText; applyImportedFlights(imp.parseFlightsFromText(state.importText), false); return; }
      if (e.target.id === 'gav-uf-parse-append' && imp) { const ta = document.getElementById('gav-uf-textarea'); state.importText = ta ? ta.value : state.importText; applyImportedFlights(imp.parseFlightsFromText(state.importText), true); return; }
      const yr = e.target.closest('[data-gav-uf-year]'); if (yr) { state.userYear = yr.dataset.gavUfYear; render(); return; }
      const rmIm = e.target.closest('[data-gav-rm-img]'); if (rmIm) { state.importImages.splice(parseInt(rmIm.dataset.gavRmImg, 10), 1); render(); return; }
      const rmFl = e.target.closest('[data-gav-rm-flight]');
      if (rmFl && imp) {
        const st = imp.computeFlightStats(state.userFlights, state.userYear);
        const tgt = st.flights[parseInt(rmFl.dataset.gavRmFlight, 10)];
        if (tgt) { const i = state.userFlights.findIndex((x) => x.date === tgt.date && x.from === tgt.from && x.to === tgt.to); if (i >= 0) { state.userFlights.splice(i, 1); imp.saveStoredFlights(state.userFlights); render(); } }
        return;
      }
      const aiTab = e.target.closest('[data-gav-ai-tab]'); if (aiTab) { state.aiPromptTab = aiTab.dataset.gavAiTab; render(); return; }
      if (e.target.id === 'gav-ai-copy') { const pre = document.getElementById('gav-ai-prompt-pre'); if (pre) copyText(pre.textContent, 'AI 制作指令'); return; }

      const styleP = e.target.closest('[data-gav-poster-style]');
      if (styleP) { openPoster({ layout: 'route_atlas', style: styleP.dataset.gavPosterStyle, reliefMaterial: state.theme === 'light' ? 'paper_white' : 'obsidian_relief' }); return; }

      const posterBtn = e.target.closest('[data-gav-poster]');
      if (posterBtn) {
        const layout = posterBtn.dataset.gavPoster;
        openPoster({
          layout,
          style: posterBtn.dataset.gavPosterModeStyle || (state.theme === 'light' ? 'atlas_archival' : 'aero_obsidian'),
          reliefMaterial: state.theme === 'light' ? 'paper_white' : 'obsidian_relief',
          airportCode: posterBtn.dataset.gavCode || state.selectedAirport || 'PVG',
          airlineCode: posterBtn.dataset.gavCode || state.selectedAirline || 'MU',
          aircraftId: posterBtn.dataset.gavAcId || state.modalAircraftId || 'a350-900ulr',
          pkKind: posterBtn.dataset.gavPkKind || 'airport',
          pkA: posterBtn.dataset.gavPkKind === 'airline' ? state.pkAirlineA : state.pkAirportA,
          pkB: posterBtn.dataset.gavPkKind === 'airline' ? state.pkAirlineB : state.pkAirportB,
          labFrom: state.labFrom, labTo: state.labTo, labCabin: state.labCabin, userYear: state.userYear
        });
      }
    });

    document.addEventListener('change', async (e) => {
      const rootEl = document.getElementById(ROOT_ID); if (!rootEl || !rootEl.contains(e.target)) return;
      const imp = getImp(); const id = e.target.id;
      if (id === 'gav-uf-file' && e.target.files?.[0] && imp) {
        try { applyImportedFlights(await imp.importTableFile(e.target.files[0]), false); } catch (err) { state.importMsg = `读取失败：${err.message || err}`; render(); }
        return;
      }
      if (id === 'gav-uf-img' && e.target.files) {
        Array.from(e.target.files).slice(0, 8).forEach((f) => state.importImages.push({ name: f.name, url: URL.createObjectURL(f) }));
        state.importMsg = `已预览 ${state.importImages.length} 张截图`; render(); return;
      }
      if (id === 'gav-ai-platform') { state.aiPlatform = e.target.value; render(); }
      else if (id === 'gav-ai-style') { state.aiStyle = e.target.value; render(); }
      else if (id === 'gav-ap-region') { state.apRegion = e.target.value; render(); }
      else if (id === 'gav-ap-citysys') { state.apCitySys = e.target.value; render(); }
      else if (id === 'gav-ap-sort') { state.apSort = e.target.value; render(); }
      else if (id === 'gav-al-model') { state.alModel = e.target.value; render(); }
      else if (id === 'gav-al-sort') { state.alSort = e.target.value; render(); }
      else if (id === 'gav-lab-from') { state.labFrom = e.target.value; render(); }
      else if (id === 'gav-lab-to') { state.labTo = e.target.value; render(); }
      else if (id === 'gav-lab-cabin') { state.labCabin = e.target.value; render(); }
    });

    document.addEventListener('compositionstart', (e) => { if (e.target.id === 'gav-ap-search' || e.target.id === 'gav-al-search') state.apComposing = true; });
    document.addEventListener('compositionend', (e) => {
      if (e.target.id === 'gav-ap-search') { state.apComposing = false; state.apQuery = e.target.value; render(); restoreFocus('gav-ap-search'); }
      if (e.target.id === 'gav-al-search') { state.apComposing = false; state.alQuery = e.target.value; render(); restoreFocus('gav-al-search'); }
    });
    document.addEventListener('input', (e) => {
      if (e.target.id === 'gav-uf-textarea') { state.importText = e.target.value; return; }
      if (state.apComposing) return;
      if (e.target.id === 'gav-ap-search') { state.apQuery = e.target.value; render(); restoreFocus('gav-ap-search'); }
      if (e.target.id === 'gav-al-search') { state.alQuery = e.target.value; render(); restoreFocus('gav-al-search'); }
    });
  }

  function restoreFocus(id) {
    const inp = document.getElementById(id); if (!inp) return; inp.focus();
    try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_) {}
  }

  async function ensureData() {
    if (state.loaded || state.loading) return;
    state.loading = true; render();
    try {
      const geo = getGeo();
      if (geo && typeof geo.ensureLoaded === 'function') geo.ensureLoaded().then(() => { if (state.loaded) render(); });
      const [apRes, alRes, rtRes, acRes] = await Promise.all([
        fetch(DATA_URLS.airports).then((r) => r.json()),
        fetch(DATA_URLS.airlines).then((r) => r.json()),
        fetch(DATA_URLS.routes).then((r) => r.json()),
        fetch(DATA_URLS.aircraft).then((r) => r.json())
      ]);
      state.meta = rtRes.meta || apRes.meta;
      state.airports = apRes.airports || [];
      state.airlines = alRes.airlines || [];
      state.alliances = alRes.alliances || [];
      state.routes = rtRes.routes || [];
      state.aircraft = acRes.aircraft || [];
      const imp = getImp();
      if (imp) { const s = imp.loadStoredFlights(); state.userFlights = s.length ? s : imp.DEMO_FLIGHTS.slice(); }
      state.loaded = true; state.error = '';
    } catch (err) {
      state.error = err && err.message ? err.message : String(err);
    } finally { state.loading = false; render(); }
  }

  function init() {
    bindEvents();
    if (document.getElementById(ROOT_ID)) { if (state.loaded) render(); else ensureData(); }
  }

  root.FinHubGlobalAviation = {
    init, render, ensureData,
    getData: () => ({ meta: state.meta, airports: state.airports, airlines: state.airlines, alliances: state.alliances, routes: state.routes, aircraft: state.aircraft }),
    getUserFlights: () => state.userFlights.slice(),
    getUserYear: () => state.userYear,
    computeOneStopSuggestions, getAirport, getAirline, getAircraft, getState: () => ({ ...state })
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
