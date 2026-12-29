/* ==========================================================================
   FinHub Global Aviation Atlas (sec-macro-global-aviation)
   6 Interactive Sub-Views:
     1. atlas    — 全球航线态势图 (Robinson / North-Polar + Great Circle + Airspace)
     2. airports — 机场枢纽档案库 (63 hubs, multi-airport city systems, PK picker)
     3. airlines — 航司与联盟矩阵 (40 carriers, 4 alliances, fleet & KPI compare)
     4. lab      — 航程实验室 (Great Circle vs Straight Illusion, Jet Stream, CO2, 1-Stop Hubs)
     5. aircraft — 机型谱系对比 (22 core models, Range-Capacity scatter + PK)
     6. cargo    — 货运与敏感空域联动 (Cargo Top 12 + OpenSky/NOTAM airspace overlay)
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
    { id: 'all',           zh: '全部 100 条', color: '#E6B85C' },
    { id: 'ultra_long',    zh: '超远程直飞',   color: '#FF7B54' },
    { id: 'busy_intl',     zh: '最忙国际线',   color: '#4CC9F0' },
    { id: 'busy_dom',      zh: '最忙国内线',   color: '#72EFDD' },
    { id: 'trunk',         zh: '跨洋商务干线', color: '#E6B85C' },
    { id: 'fifth_freedom', zh: '第五航权',     color: '#C77DFF' },
    { id: 'cargo',         zh: '货运生命线',   color: '#2CA58D' },
    { id: 'emerging',      zh: '新兴高增走廊', color: '#80ED99' },
    { id: 'detour',        zh: '绕飞监测线',   color: '#FF595E' }
  ];

  const REGIONS = [
    { id: 'all',     zh: '全球六大洲' },
    { id: 'apac',    zh: '亚太' },
    { id: 'eu',      zh: '欧洲' },
    { id: 'na',      zh: '北美' },
    { id: 'mena',    zh: '中东' },
    { id: 'oceania', zh: '大洋洲' },
    { id: 'africa',  zh: '非洲' },
    { id: 'latam',   zh: '拉美' }
  ];

  const CITY_SYSTEMS = [
    { id: 'all',     zh: '全部单/多机场' },
    { id: 'TYO_SYS', zh: '东京双场 HND/NRT' },
    { id: 'SHA_SYS', zh: '上海双场 PVG/SHA' },
    { id: 'BJS_SYS', zh: '北京双场 PEK/PKX' },
    { id: 'LON_SYS', zh: '伦敦双场 LHR/LGW' },
    { id: 'NYC_SYS', zh: '纽约双场 JFK/EWR' },
    { id: 'FRA_SYS', zh: '德语双核 FRA' }
  ];

  const BODY_TYPES = [
    { id: 'all',        zh: '全部机型' },
    { id: 'widebody',   zh: '宽体客机' },
    { id: 'narrowbody', zh: '窄体客机' },
    { id: 'regional',   zh: '支线/跨界' },
    { id: 'freighter',  zh: '全货机' }
  ];

  const CABINS = [
    { id: 'economy',  zh: '经济舱 ×1.0' },
    { id: 'premium',  zh: '超经舱 ×1.3' },
    { id: 'business', zh: '商务舱 ×2.1' },
    { id: 'first',    zh: '头等舱 ×3.0' }
  ];

  const FALLBACK_AIRSPACES = [
    { id: 'mideast-gulf', name: '中东 · 波斯湾与红海空域', level: 'L2 警戒', impact: '欧亚与海湾主航道动态评估，部分航班改道沙特/埃及走廊' },
    { id: 'easteurope-blacksea', name: '东欧 · 黑海与俄乌空域', level: 'L3 绕飞', impact: '欧美航司普遍绕飞俄乌领空，欧日/欧韩单程新增约 1.5–3.5 小时' },
    { id: 'east-med', name: '东地中海 · 黎凡特走廊', level: 'L2 警戒', impact: '需持续关注 NOTAM 与 GPS 干扰预警对备降油量的影响' },
    { id: 'westpac-taiwan', name: '西太 · 台海与东海走廊', level: 'L1 关注', impact: '全球最密集半导体空运与亚太主干，常规监控高度层流控' }
  ];

  const state = {
    loaded: false,
    loading: false,
    error: '',
    meta: null,
    airports: [],
    airlines: [],
    alliances: [],
    routes: [],
    aircraft: [],
    activeTab: 'atlas',
    // Atlas
    projection: 'robinson', // robinson | polar
    routeCategory: 'all',
    showAirspace: true,
    showStraightDemo: false,
    selectedAirport: 'SIN',
    // Airports
    apRegion: 'all',
    apCitySys: 'all',
    apSort: 'passengersM',
    apQuery: '',
    apComposing: false,
    pkAirportA: 'HKG',
    pkAirportB: 'SIN',
    // Airlines
    alAlliance: 'all',
    alModel: 'all',
    alSort: 'fleetTotal',
    alQuery: '',
    selectedAirline: 'SQ',
    pkAirlineA: 'EK',
    pkAirlineB: 'QR',
    // Lab
    labFrom: 'SIN',
    labTo: 'JFK',
    labCabin: 'economy',
    labProjection: 'robinson',
    // Aircraft
    acBody: 'all',
    selectedAircraft: 'a350-900ulr',
    pkAircraftA: 'a350-900ulr',
    pkAircraftB: 'b777-9'
  };

  let initBound = false;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtNum(v, digits) {
    const n = Number(v);
    if (!Number.isFinite(n)) return '—';
    return n.toLocaleString('en-US', { maximumFractionDigits: digits == null ? 1 : digits });
  }

  function fmtHrMin(hr) {
    const n = Number(hr);
    if (!Number.isFinite(n) || n <= 0) return '—';
    const totalMin = Math.round(n * 60);
    const h = Math.floor(totalMin / 60);
    const m = totalMin % 60;
    return `${h}h ${String(m).padStart(2, '0')}m`;
  }

  function getGeo() {
    return root.FinHubWorldGeo || null;
  }

  function getAirport(code) {
    return state.airports.find((a) => a.code === code) || null;
  }

  function getAirline(code) {
    return state.airlines.find((a) => a.code === code) || null;
  }

  function getAircraft(id) {
    return state.aircraft.find((a) => a.id === id) || null;
  }

  function getAlliance(id) {
    return state.alliances.find((a) => a.id === id) || null;
  }

  function getCategoryColor(cat) {
    const f = ROUTE_CATEGORIES.find((c) => c.id === cat);
    return f ? f.color : '#E6B85C';
  }

  function getCategoryLabel(cat) {
    const f = ROUTE_CATEGORIES.find((c) => c.id === cat);
    return f ? f.zh : cat;
  }

  function getBandLabel(bandId) {
    const map = {
      short: '短途区域 (<1,500 km)',
      medium: '中程干线 (1,500–4,000 km)',
      long: '洲际远程 (4,000–8,000 km)',
      very_long: '超远程 (8,000–13,000 km)',
      ultra_long: '极限超远程 (>13,000 km)'
    };
    return map[bandId] || '—';
  }

  function getAirportMap() {
    const m = new Map();
    for (const a of state.airports) m.set(a.code, a);
    return m;
  }

  function computeOneStopSuggestions(fromCode, toCode) {
    const geo = getGeo();
    const a = getAirport(fromCode);
    const b = getAirport(toCode);
    if (!geo || !a || !b || fromCode === toCode) return [];
    const directKm = geo.haversineKm(a.lon, a.lat, b.lon, b.lat);
    const candidates = ['DXB', 'DOH', 'IST', 'SIN', 'HKG', 'ICN', 'NRT', 'FRA', 'AMS', 'LHR', 'ANC', 'SFO', 'LAX', 'ORD', 'PTY', 'ADD'];
    const rows = [];
    for (const code of candidates) {
      if (code === fromCode || code === toCode) continue;
      const h = getAirport(code);
      if (!h) continue;
      const d1 = geo.haversineKm(a.lon, a.lat, h.lon, h.lat);
      const d2 = geo.haversineKm(h.lon, h.lat, b.lon, b.lat);
      const total = d1 + d2;
      const detourPct = ((total - directKm) / Math.max(1, directKm)) * 100;
      rows.push({
        hub: h,
        leg1Km: Math.round(d1),
        leg2Km: Math.round(d2),
        totalKm: Math.round(total),
        detourPct: Number(detourPct.toFixed(1))
      });
    }
    return rows.sort((x, y) => x.totalKm - y.totalKm).slice(0, 5);
  }

  function jumpToSection(secId) {
    if (typeof root.setActiveNav === 'function') {
      root.setActiveNav(secId);
    }
    const el = document.getElementById(secId);
    if (el && el.scrollIntoView) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function openPoster(preset) {
    if (root.FinHubAviationPoster && typeof root.FinHubAviationPoster.open === 'function') {
      root.FinHubAviationPoster.open(preset || {});
    } else if (typeof root.showToast === 'function') {
      root.showToast('海报工坊正在加载，请稍后重试');
    }
  }

  function getLiveAirspaceInfo() {
    // Reuse security-radar live cache if already loaded in the session
    const radar = root.__finhubSecurityRadarData || root.finhubSecurityState || null;
    if (radar && radar.aviation && Array.isArray(radar.aviation.zones) && radar.aviation.zones.length) {
      return {
        live: true,
        source: radar.aviation.sourceNote || 'OpenSky ADS-B 实时空域',
        zones: radar.aviation.zones.map((z) => ({
          id: z.id,
          name: z.name || z.id,
          level: z.riskLevel || z.level || '关注',
          liveFlights: z.liveFlights,
          deviationPct: z.deviationPct,
          impact: z.summary || '基于实时航班流与基线对比监测'
        }))
      };
    }
    return {
      live: false,
      source: '静态空域基线（访问「全球安全AI四流监测」后自动复用 OpenSky 实时数据）',
      zones: FALLBACK_AIRSPACES
    };
  }

  // ===== World Map SVG Builder (Robinson & North-Polar) =====
  function buildWorldMapSvg(opts) {
    const geo = getGeo();
    const o = opts || {};
    const proj = o.projection || 'robinson';
    const routesToDraw = o.routes || [];
    const airportsToDraw = o.airports || state.airports;
    const activeAp = o.selectedAirport || null;
    const showAirspace = Boolean(o.showAirspace);
    const showStraightLine = Boolean(o.showStraightLine);
    const labPair = o.labPair || null;
    const apMap = getAirportMap();

    const W = 960;
    const H = proj === 'polar' ? 500 : 470;
    const cx = W / 2;
    const cy = H / 2 + 6;
    const polarR = 228;

    const project = (lon, lat) => {
      if (proj === 'polar') {
        return geo.projectAzimuthalNorthPole(lon, lat, cx, cy, polarR, -20);
      }
      return geo.projectRobinson(lon, lat);
    };

    const parts = [];
    parts.push(`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="全球大圆航线态势图">`);
    parts.push('<defs>');
    parts.push('<radialGradient id="gavSpaceBg" cx="50%" cy="45%" r="65%"><stop offset="0%" stop-color="#162436"/><stop offset="100%" stop-color="#0b121b"/></radialGradient>');
    parts.push('<filter id="gavGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>');
    parts.push('</defs>');
    parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="url(#gavSpaceBg)"/>`);

    if (!geo || !geo.isLoaded()) {
      parts.push(`<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#9fb0c4" font-size="14">正在加载本地世界地图 /data/world-map.json ...</text></svg>`);
      return parts.join('');
    }

    // Graticule
    if (proj === 'polar') {
      for (const lat of [60, 30, 0, -20]) {
        const rr = polarR * ((90 - lat) / 110);
        parts.push(`<circle cx="${cx}" cy="${cy}" r="${rr.toFixed(1)}" fill="none" stroke="rgba(160,190,225,0.14)" stroke-dasharray="${lat === 0 ? '4,3' : '2,4'}"/>`);
        parts.push(`<text x="${cx + 4}" y="${(cy - rr + 11).toFixed(1)}" fill="rgba(180,205,230,0.45)" font-size="9">${lat === 0 ? '赤道 0°' : lat > 0 ? lat + '°N' : Math.abs(lat) + '°S'}</text>`);
      }
      for (let lon = -180; lon < 180; lon += 30) {
        const [x2, y2] = project(lon, -20);
        parts.push(`<line x1="${cx}" y1="${cy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="rgba(160,190,225,0.09)"/>`);
      }
      // Subtle polar land hint rings (since world-map.json polygons are Robinson-baked, we project continent marker discs & graticule accurately + real GC arcs!)
      const regionAnchors = [
        { lon: 112, lat: 33, zh: '东亚' },
        { lon: 103, lat: 8, zh: '东南亚' },
        { lon: 78, lat: 21, zh: '南亚' },
        { lon: 50, lat: 26, zh: '中东' },
        { lon: 14, lat: 50, zh: '欧洲' },
        { lon: 20, lat: 8, zh: '非洲' },
        { lon: -100, lat: 43, zh: '北美' },
        { lon: -150, lat: 64, zh: '阿拉斯加/北极走廊' },
        { lon: 138, lat: -24, zh: '大洋洲' }
      ];
      for (const reg of regionAnchors) {
        const [rx, ry] = project(reg.lon, reg.lat);
        parts.push(`<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="34" fill="rgba(36,56,80,0.38)" stroke="rgba(140,175,215,0.12)"/>`);
        parts.push(`<text x="${rx.toFixed(1)}" y="${(ry + 3).toFixed(1)}" text-anchor="middle" fill="rgba(195,215,235,0.58)" font-size="10.5" font-weight="600">${reg.zh}</text>`);
      }
      // North Pole marker
      parts.push(`<circle cx="${cx}" cy="${cy}" r="3.5" fill="#72EFDD"/><text x="${cx + 8}" y="${cy + 3}" fill="#72EFDD" font-size="10" font-weight="700">北极点 90°N</text>`);
    } else {
      const grat = geo.getGraticuleLines(30, 30);
      for (const m of grat.meridians) {
        const d = m.pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        parts.push(`<path d="${d}" fill="none" stroke="rgba(140,175,215,0.08)" stroke-width="0.7"/>`);
      }
      for (const p of grat.parallels) {
        const d = p.pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ');
        parts.push(`<path d="${d}" fill="none" stroke="rgba(140,175,215,${p.lat === 0 ? '0.18' : '0.08'})" stroke-width="0.7" ${p.lat === 0 ? 'stroke-dasharray="4,3"' : ''}/>`);
      }
      // Countries
      const countries = geo.getCountries();
      for (const c of countries) {
        parts.push(`<path d="${c.d}" fill="#1b2b3d" stroke="rgba(140,175,215,0.22)" stroke-width="0.55"/>`);
      }
      // Sensitive Airspaces overlay
      if (showAirspace && Array.isArray(geo.AIRSPACE_POLYGONS)) {
        for (const z of geo.AIRSPACE_POLYGONS) {
          const ring = z.ring || z.points || z.polygon || [];
          if (!ring.length) continue;
          const pts = ring.map((pt) => project(pt[0], pt[1]));
          const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ') + ' Z';
          const fill = z.level === 'L3' ? 'rgba(255,89,94,0.22)' : 'rgba(255,183,77,0.16)';
          const stroke = z.level === 'L3' ? '#FF595E' : '#FFB74D';
          parts.push(`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="0.9" stroke-dasharray="3,2"/>`);
        }
      }
    }

    // Draw routes
    for (const r of routesToDraw) {
      const a = apMap.get(r.from);
      const b = apMap.get(r.to);
      if (!a || !b) continue;
      const isHighlight = activeAp ? (r.from === activeAp || r.to === activeAp) : true;
      const color = getCategoryColor(r.category);
      const alpha = activeAp ? (isHighlight ? 0.92 : 0.08) : 0.56;
      const width = isHighlight && activeAp ? 1.85 : (r.category === 'ultra_long' || r.category === 'cargo' ? 1.45 : 1.05);

      const segs = proj === 'polar'
        ? [geo.interpolateGreatCircle(a.lon, a.lat, b.lon, b.lat, 56)]
        : geo.splitGreatCircleSegments(a.lon, a.lat, b.lon, b.lat, 52);

      for (const seg of segs) {
        if (seg.length < 2) continue;
        const pts = seg.map((pt) => project(pt[0], pt[1]));
        const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        parts.push(`<path d="${d}" fill="none" stroke="${color}" stroke-opacity="${alpha}" stroke-width="${width}" ${r.category === 'detour' ? 'stroke-dasharray="4,2"' : ''} ${isHighlight && activeAp ? 'filter="url(#gavGlow)"' : ''}/>`);
      }
    }

    // Lab pair special overlay (Great Circle + optional straight illusion line)
    if (labPair && labPair.from && labPair.to) {
      const a = labPair.from, b = labPair.to;
      if (showStraightLine && proj === 'robinson') {
        const [x1, y1] = project(a.lon, a.lat);
        const [x2, y2] = project(b.lon, b.lat);
        parts.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#FF595E" stroke-width="1.6" stroke-dasharray="5,4" stroke-opacity="0.88"/>`);
      }
      const segs = proj === 'polar'
        ? [geo.interpolateGreatCircle(a.lon, a.lat, b.lon, b.lat, 72)]
        : geo.splitGreatCircleSegments(a.lon, a.lat, b.lon, b.lat, 72);
      for (const seg of segs) {
        const pts = seg.map((pt) => project(pt[0], pt[1]));
        const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        parts.push(`<path d="${d}" fill="none" stroke="#E6B85C" stroke-width="2.6" filter="url(#gavGlow)"/>`);
      }
    }

    // Airports nodes
    const connectedSet = new Set();
    if (activeAp) {
      connectedSet.add(activeAp);
      for (const r of routesToDraw) {
        if (r.from === activeAp) connectedSet.add(r.to);
        if (r.to === activeAp) connectedSet.add(r.from);
      }
    }

    for (const ap of airportsToDraw) {
      const [px, py] = project(ap.lon, ap.lat);
      const isSelected = activeAp === ap.code || (labPair && (labPair.from?.code === ap.code || labPair.to?.code === ap.code));
      const isDim = activeAp && !connectedSet.has(ap.code) && !labPair;
      const isCargoKing = ap.tags.includes('cargo-king');
      const r = isSelected ? 5.6 : (ap.stats.passengersM >= 70 || isCargoKing ? 3.8 : 2.8);
      const fill = isSelected ? '#FF7B54' : (isCargoKing ? '#2CA58D' : '#E6B85C');
      parts.push(`<g class="gav-ap-node" data-ap="${esc(ap.code)}" style="cursor:pointer;opacity:${isDim ? 0.28 : 1}">`);
      parts.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r}" fill="${fill}" stroke="#0b121b" stroke-width="1"/>`);
      if (isSelected || (!activeAp && (ap.stats.passengersM >= 76 || isCargoKing || ap.code === 'SIN' || ap.code === 'DXB' || ap.code === 'LHR' || ap.code === 'JFK' || ap.code === 'SYD'))) {
        parts.push(`<text x="${(px + r + 3).toFixed(1)}" y="${(py + 3).toFixed(1)}" fill="${isSelected ? '#FFFFFF' : 'rgba(232,240,248,0.88)'}" font-size="${isSelected ? '11' : '8.8'}" font-weight="${isSelected ? '800' : '600'}" stroke="#0b121b" stroke-width="2.2" paint-order="stroke">${esc(ap.code)}</text>`);
      }
      parts.push('</g>');
    }

    parts.push('</svg>');
    return parts.join('');
  }

  // ===== Sub-View Renderers =====
  function renderAtlasView() {
    const filteredRoutes = state.routeCategory === 'all'
      ? state.routes
      : state.routes.filter((r) => r.category === state.routeCategory);
    const ap = getAirport(state.selectedAirport) || state.airports[0];
    const apRoutes = ap ? state.routes.filter((r) => r.from === ap.code || r.to === ap.code) : [];

    const mapSvg = buildWorldMapSvg({
      projection: state.projection,
      routes: filteredRoutes,
      selectedAirport: ap ? ap.code : null,
      showAirspace: state.showAirspace
    });

    const catChips = ROUTE_CATEGORIES.map((c) => `
      <button type="button" class="gav-chip ${state.routeCategory === c.id ? 'active' : ''}" data-gav-cat="${c.id}">
        <span class="gav-legend-dot" style="background:${c.color}"></span>${esc(c.zh)}
      </button>
    `).join('');

    const detailHtml = ap ? `
      <div class="gav-detail-card">
        <div class="gav-detail-code">${esc(ap.code)} · ${esc(ap.icao)} <span>| ${esc(ap.country)}</span></div>
        <div>
          <div style="font-size:15.5px;font-weight:800;">${esc(ap.zh)}</div>
          <div style="font-size:11.5px;color:var(--ink-secondary);">${esc(ap.en)} · ${esc(ap.cityZh)}</div>
        </div>
        <div class="gav-detail-stats">
          <div class="gav-mini-stat"><span>年客运量 (百万)</span><strong>${fmtNum(ap.stats.passengersM)}M</strong></div>
          <div class="gav-mini-stat"><span>年货运量 (千吨)</span><strong>${fmtNum(ap.stats.cargoKt, 0)}kt</strong></div>
          <div class="gav-mini-stat"><span>国际客流占比</span><strong>${fmtNum(ap.stats.intlSharePct, 0)}%</strong></div>
          <div class="gav-mini-stat"><span>跑道 / 最长</span><strong>${ap.stats.runways}条 / ${fmtNum(ap.stats.longestRunwayM, 0)}m</strong></div>
        </div>
        <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.5;">${esc(ap.roleNote)}</div>
        <div style="font-size:11.5px;"><strong>关联本库航线：</strong>${apRoutes.length} 条 · <strong>主基地：</strong>${esc(ap.hubFor.join(' / '))}</div>
        <div class="gav-tag-row">${ap.tags.slice(0, 4).map((t) => `<span class="gav-tag">${esc(t)}</span>`).join('')}</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;">
          <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="airport_dossier" data-gav-code="${esc(ap.code)}">机场名片海报</button>
          <button type="button" class="gav-btn" data-gav-lab-from="${esc(ap.code)}">设为航程起点</button>
          ${ap.cityId ? `<button type="button" class="gav-btn" data-gav-jump="sec-macro-global-cities">城市对标</button>` : ''}
        </div>
        ${state.selectedAirport ? `<button type="button" class="gav-btn" data-gav-clear-ap="1">显示全网航线</button>` : ''}
      </div>
    ` : '';

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">全球核心大圆航线态势图（点击任意机场聚焦辐射航网）</h3>
          <div class="gav-actions">
            <button type="button" class="gav-btn ${state.projection === 'robinson' ? 'gav-btn-primary' : ''}" data-gav-proj="robinson">Robinson 世界投影</button>
            <button type="button" class="gav-btn ${state.projection === 'polar' ? 'gav-btn-primary' : ''}" data-gav-proj="polar">北极极地视角</button>
            <button type="button" class="gav-btn ${state.showAirspace ? 'gav-btn-primary' : ''}" data-gav-toggle-airspace="1">${state.showAirspace ? '已叠加敏感空域' : '叠加敏感空域'}</button>
          </div>
        </div>
        <div class="gav-chips">${catChips}</div>
        <div class="gav-atlas-grid">
          <div class="gav-map-shell">
            ${mapSvg}
            <div class="gav-map-controls">
              <div class="gav-legend-row">
                <span><i class="gav-legend-dot" style="background:#E6B85C"></i>客运核心枢纽</span>
                <span><i class="gav-legend-dot" style="background:#2CA58D"></i>全球货运王者 (HKG/MEM/SDF/ANC)</span>
                <span><i class="gav-legend-dot" style="background:#FF7B54"></i>当前聚焦节点</span>
              </div>
              <span>显示 ${filteredRoutes.length} 条球面大圆航线 · ±180° 日界线自动平滑切割</span>
            </div>
          </div>
          ${detailHtml}
        </div>
        <div class="gav-insight-grid">
          <div class="gav-insight-card">
            <h4>为什么飞美国总要绕北极？</h4>
            平面麦卡托地图会放大高纬度面积，真正球面最短距离是「大圆弧」。切换上方<strong>「北极极地视角」</strong>，就能直观看到东亚与北美之间近乎直线的极地走廊。
          </div>
          <div class="gav-insight-card">
            <h4>为什么去程 12h，回程 14h？</h4>
            中纬度高空（约 1 万米）常年存在自西向东的高空急流（Jet Stream）。向东飞可借 100–250 km/h 顺风大幅节时省油，向西飞则需顶风前行。
          </div>
          <div class="gav-insight-card">
            <h4>安克雷奇为何是货运心脏？</h4>
            满载全货机跨太平洋若直飞美东需以货重换航油。经停阿拉斯加安克雷奇（ANC）加油，可多装数十吨高价值芯片/电商货物，是极致的地理套利节点。
          </div>
        </div>
      </div>
    `;
  }

  function renderAirportsView() {
    const q = state.apQuery.trim().toLowerCase();
    let list = state.airports.slice();
    if (state.apRegion !== 'all') list = list.filter((a) => a.region === state.apRegion);
    if (state.apCitySys !== 'all') list = list.filter((a) => a.citySystemId === state.apCitySys);
    if (q) {
      list = list.filter((a) =>
        a.code.toLowerCase().includes(q) ||
        a.icao.toLowerCase().includes(q) ||
        a.zh.toLowerCase().includes(q) ||
        a.en.toLowerCase().includes(q) ||
        a.cityZh.toLowerCase().includes(q) ||
        a.country.toLowerCase().includes(q)
      );
    }
    const sortKey = state.apSort;
    list.sort((a, b) => (Number(b.stats[sortKey]) || 0) - (Number(a.stats[sortKey]) || 0));

    const rows = list.map((a, idx) => `
      <tr class="${state.selectedAirport === a.code ? 'selected' : ''}" data-gav-select-ap="${esc(a.code)}">
        <td>${idx + 1}</td>
        <td><strong>${esc(a.code)}</strong> <span style="color:var(--ink-secondary);font-size:10.5px;">${esc(a.icao)}</span></td>
        <td><strong>${esc(a.zh)}</strong><div style="font-size:10.5px;color:var(--ink-secondary);">${esc(a.country)} · ${esc(a.cityZh)}</div></td>
        <td>${fmtNum(a.stats.passengersM)}M</td>
        <td>${fmtNum(a.stats.cargoKt, 0)}</td>
        <td>${fmtNum(a.stats.intlSharePct, 0)}%</td>
        <td>${a.stats.runways}条 / ${fmtNum(a.stats.longestRunwayM, 0)}m</td>
        <td>${esc(a.hubFor.slice(0, 3).join('/'))}</td>
      </tr>
    `).join('');

    const cur = getAirport(state.selectedAirport) || list[0] || state.airports[0];

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">全球主要枢纽机场档案库（${list.length} / ${state.airports.length} 座）</h3>
          <div class="gav-pk-bar">
            <span>双雄 PK：<strong>${esc(state.pkAirportA)}</strong> vs <strong>${esc(state.pkAirportB)}</strong></span>
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="aviation_pk" data-gav-pk-kind="airport">生成 PK 战报海报</button>
          </div>
        </div>
        <div class="gav-filter-bar">
          <input id="gav-ap-search" type="text" class="gav-input" value="${esc(state.apQuery)}" placeholder="搜索机场名 / 城市 / IATA / ICAO..." />
          <select id="gav-ap-region" class="gav-select">${REGIONS.map((r) => `<option value="${r.id}" ${state.apRegion === r.id ? 'selected' : ''}>${r.zh}</option>`).join('')}</select>
          <select id="gav-ap-citysys" class="gav-select">${CITY_SYSTEMS.map((r) => `<option value="${r.id}" ${state.apCitySys === r.id ? 'selected' : ''}>${r.zh}</option>`).join('')}</select>
          <select id="gav-ap-sort" class="gav-select">
            <option value="passengersM" ${state.apSort === 'passengersM' ? 'selected' : ''}>按客运吞吐排序</option>
            <option value="cargoKt" ${state.apSort === 'cargoKt' ? 'selected' : ''}>按货运吞吐排序</option>
            <option value="intlSharePct" ${state.apSort === 'intlSharePct' ? 'selected' : ''}>按国际客流占比</option>
            <option value="movementsK" ${state.apSort === 'movementsK' ? 'selected' : ''}>按起降架次排序</option>
            <option value="longestRunwayM" ${state.apSort === 'longestRunwayM' ? 'selected' : ''}>按最长跑道排序</option>
          </select>
        </div>
        <div class="gav-split-2">
          <div class="gav-table-wrap">
            <table class="gav-table">
              <thead><tr><th>#</th><th>代码</th><th>机场 / 城市</th><th>客运</th><th>货运(kt)</th><th>国际%</th><th>跑道</th><th>基地航司</th></tr></thead>
              <tbody>${rows || '<tr><td colspan="8" style="text-align:center;color:var(--ink-secondary);">无匹配机场</td></tr>'}</tbody>
            </table>
          </div>
          ${cur ? `
            <div class="gav-detail-card">
              <div class="gav-detail-code">${esc(cur.code)} · ${esc(cur.icao)} · 海拔 ${cur.elevM}m</div>
              <div>
                <div style="font-size:15.5px;font-weight:800;">${esc(cur.zh)}</div>
                <div style="font-size:11.5px;color:var(--ink-secondary);">${esc(cur.en)} · ${esc(cur.tz)}</div>
              </div>
              <div class="gav-detail-stats">
                <div class="gav-mini-stat"><span>年客运量</span><strong>${fmtNum(cur.stats.passengersM)}M</strong></div>
                <div class="gav-mini-stat"><span>年货运量</span><strong>${fmtNum(cur.stats.cargoKt, 0)}kt</strong></div>
                <div class="gav-mini-stat"><span>起降架次</span><strong>${fmtNum(cur.stats.movementsK, 0)}k</strong></div>
                <div class="gav-mini-stat"><span>航站楼</span><strong>${cur.stats.terminals} 座</strong></div>
              </div>
              <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.55;">${esc(cur.roleNote)}</div>
              <div style="font-size:11px;color:var(--ink-secondary);">口径：${esc(cur.stats.asOf)} · ${esc(cur.stats.source)}</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="airport_dossier" data-gav-code="${esc(cur.code)}">导出机场名片</button>
                <button type="button" class="gav-btn" data-gav-set-pk="apA:${esc(cur.code)}">设为 PK A</button>
                <button type="button" class="gav-btn" data-gav-set-pk="apB:${esc(cur.code)}">设为 PK B</button>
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
    if (q) {
      list = list.filter((a) =>
        a.code.toLowerCase().includes(q) ||
        a.zh.toLowerCase().includes(q) ||
        a.en.toLowerCase().includes(q) ||
        a.country.toLowerCase().includes(q) ||
        a.flagship.toLowerCase().includes(q)
      );
    }
    list.sort((a, b) => (Number(b[state.alSort]) || 0) - (Number(a[state.alSort]) || 0));

    const allianceCards = state.alliances.map((al) => {
      const cnt = state.airlines.filter((x) => x.alliance === al.id).length;
      const fleet = state.airlines.filter((x) => x.alliance === al.id).reduce((s, x) => s + (x.fleetTotal || 0), 0);
      return `
        <div class="gav-alliance-card ${state.alAlliance === al.id ? 'active' : ''}" style="border-top-color:${al.color}" data-gav-alliance="${al.id}">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:13px;">${esc(al.zh)}</strong>
            <span style="font-size:11px;color:var(--ink-secondary);">${cnt} 家入选</span>
          </div>
          <div style="font-size:11px;color:var(--ink-secondary);margin:4px 0;">样本机队合计 <strong>${fleet.toLocaleString('en-US')}</strong> 架${al.founded ? ` · 创立 ${al.founded}` : ''}</div>
          <div style="font-size:11px;color:var(--ink-secondary);line-height:1.45;">${esc(al.desc)}</div>
        </div>
      `;
    }).join('');

    const cur = getAirline(state.selectedAirline) || list[0] || state.airlines[0];

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">全球三大航空联盟与 40 大主力航空公司</h3>
          <div class="gav-pk-bar">
            <span>航司 PK：<strong>${esc(state.pkAirlineA)}</strong> vs <strong>${esc(state.pkAirlineB)}</strong></span>
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="aviation_pk" data-gav-pk-kind="airline">生成 PK 战报海报</button>
          </div>
        </div>
        <div class="gav-alliance-grid">${allianceCards}</div>
        <div class="gav-filter-bar">
          <input id="gav-al-search" type="text" class="gav-input" value="${esc(state.alQuery)}" placeholder="搜索航司 / 国家 / 旗舰机型..." />
          <select id="gav-al-alliance" class="gav-select">
            <option value="all" ${state.alAlliance === 'all' ? 'selected' : ''}>全部联盟/独立</option>
            ${state.alliances.map((a) => `<option value="${a.id}" ${state.alAlliance === a.id ? 'selected' : ''}>${a.zh}</option>`).join('')}
          </select>
          <select id="gav-al-model" class="gav-select">
            <option value="all" ${state.alModel === 'all' ? 'selected' : ''}>全部商业模式</option>
            <option value="FSC" ${state.alModel === 'FSC' ? 'selected' : ''}>全服务航司 (FSC)</option>
            <option value="LCC" ${state.alModel === 'LCC' ? 'selected' : ''}>低成本航司 (LCC)</option>
            <option value="CARGO" ${state.alModel === 'CARGO' ? 'selected' : ''}>全货机专营 (CARGO)</option>
          </select>
          <select id="gav-al-sort" class="gav-select">
            <option value="fleetTotal" ${state.alSort === 'fleetTotal' ? 'selected' : ''}>按机队规模</option>
            <option value="revUsdB" ${state.alSort === 'revUsdB' ? 'selected' : ''}>按年营收(USD)</option>
            <option value="annualPaxM" ${state.alSort === 'annualPaxM' ? 'selected' : ''}>按年客运量</option>
            <option value="widebodyPct" ${state.alSort === 'widebodyPct' ? 'selected' : ''}>按宽体机占比</option>
            <option value="destCountries" ${state.alSort === 'destCountries' ? 'selected' : ''}>按通航国家数</option>
          </select>
        </div>
        <div class="gav-split-2">
          <div class="gav-table-wrap">
            <table class="gav-table">
              <thead><tr><th>代码</th><th>航司</th><th>模式/联盟</th><th>机队</th><th>宽体%</th><th>客运(M)</th><th>营收($B)</th><th>通航国</th></tr></thead>
              <tbody>
                ${list.map((a) => {
                  const alObj = getAlliance(a.alliance);
                  return `
                    <tr class="${state.selectedAirline === a.code ? 'selected' : ''}" data-gav-select-al="${esc(a.code)}">
                      <td><strong>${esc(a.code)}</strong></td>
                      <td><strong>${esc(a.zh)}</strong><div style="font-size:10.5px;color:var(--ink-secondary);">${esc(a.country)} · ${esc(a.hq)}</div></td>
                      <td><span class="gav-tag">${esc(a.model)}</span> <span style="font-size:10.5px;color:${alObj ? alObj.color : 'inherit'};">${esc(alObj ? alObj.zh.slice(0, 4) : '')}</span></td>
                      <td>${a.fleetTotal}</td>
                      <td>${a.widebodyPct}%</td>
                      <td>${a.annualPaxM ? fmtNum(a.annualPaxM, 0) : '—'}</td>
                      <td>${a.revUsdB ? '$' + fmtNum(a.revUsdB, 1) : '—'}</td>
                      <td>${a.destCountries}</td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
          ${cur ? `
            <div class="gav-detail-card">
              <div class="gav-detail-code">${esc(cur.code)} · ${esc(cur.icao)} · 创立 ${cur.founded}</div>
              <div>
                <div style="font-size:15.5px;font-weight:800;">${esc(cur.zh)}</div>
                <div style="font-size:11.5px;color:var(--ink-secondary);">${esc(cur.en)} · ${cur.ticker ? '代码 ' + esc(cur.ticker) : '非上市/国营'}</div>
              </div>
              <div class="gav-detail-stats">
                <div class="gav-mini-stat"><span>总机队 / 机龄</span><strong>${cur.fleetTotal}架 / ${cur.avgAgeYr}年</strong></div>
                <div class="gav-mini-stat"><span>宽体机占比</span><strong>${cur.widebodyPct}%</strong></div>
                <div class="gav-mini-stat"><span>客座率 PLF</span><strong>${cur.plfPct ? cur.plfPct + '%' : '货运'}</strong></div>
                <div class="gav-mini-stat"><span>全货机数量</span><strong>${cur.cargoCount} 架</strong></div>
              </div>
              <div>
                <div style="display:flex;justify-content:space-between;font-size:10.5px;color:var(--ink-secondary);margin-bottom:3px;"><span>宽体机 ${cur.widebodyPct}%</span><span>窄体/支线 ${100 - cur.widebodyPct}%</span></div>
                <div class="gav-bar-bg"><div class="gav-bar-fill" style="width:${cur.widebodyPct}%;background:#E6B85C;"></div></div>
              </div>
              <div style="font-size:11.5px;"><strong>主枢纽：</strong>${esc(cur.hubs.join(' / '))} · <strong>旗舰：</strong>${esc(cur.flagship)}</div>
              <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.5;">${esc(cur.note)}</div>
              <div style="display:flex;flex-wrap:wrap;gap:6px;">
                <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="airline_dossier" data-gav-code="${esc(cur.code)}">导出航司档案</button>
                <button type="button" class="gav-btn" data-gav-set-pk="alA:${esc(cur.code)}">设为 PK A</button>
                <button type="button" class="gav-btn" data-gav-set-pk="alB:${esc(cur.code)}">设为 PK B</button>
              </div>
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  function renderLabView() {
    const geo = getGeo();
    const fromAp = getAirport(state.labFrom) || state.airports[0];
    const toAp = getAirport(state.labTo) || state.airports[1];
    const metrics = geo && fromAp && toAp
      ? geo.estimateFlightMetrics(fromAp.lon, fromAp.lat, toAp.lon, toAp.lat, { cabin: state.labCabin })
      : null;

    const matchingAircraft = metrics
      ? state.aircraft.filter((ac) => ac.body !== 'freighter' && ac.rangeKm >= metrics.actualEstKm).sort((a, b) => a.rangeKm - b.rangeKm).slice(0, 5)
      : [];
    const oneStops = fromAp && toAp ? computeOneStopSuggestions(fromAp.code, toAp.code) : [];

    const options = state.airports.map((a) => `<option value="${esc(a.code)}">${esc(a.code)} · ${esc(a.cityZh)}（${esc(a.country)}）</option>`).join('');
    const presets = [['SIN','JFK'],['PVG','LAX'],['HND','JFK'],['PEK','SHA'],['HEL','HND'],['PER','LHR'],['HKG','ANC']];

    const mapSvg = buildWorldMapSvg({
      projection: state.labProjection,
      routes: [],
      airports: [fromAp, toAp].filter(Boolean),
      labPair: { from: fromAp, to: toAp },
      showStraightLine: state.showStraightDemo
    });

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">大圆航程与飞行力学实验室（任意两城即测）</h3>
          <div class="gav-actions">
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="route_brief">生成专属航程简报海报</button>
          </div>
        </div>
        <div class="gav-chips">
          <span style="font-size:11.5px;color:var(--ink-secondary);">经典样本：</span>
          ${presets.map((p) => `<button type="button" class="gav-chip ${state.labFrom === p[0] && state.labTo === p[1] ? 'active' : ''}" data-gav-preset="${p[0]}:${p[1]}">${p[0]} ↔ ${p[1]}</button>`).join('')}
        </div>
        <div class="gav-picker-row">
          <div class="gav-field">
            <label for="gav-lab-from">起点机场</label>
            <select id="gav-lab-from" class="gav-select">${options}</select>
          </div>
          <button type="button" class="gav-btn" id="gav-lab-swap" title="交换起终点">⇄ 互换</button>
          <div class="gav-field">
            <label for="gav-lab-to">终点机场</label>
            <select id="gav-lab-to" class="gav-select">${options}</select>
          </div>
          <div class="gav-field">
            <label for="gav-lab-cabin">CO₂ 测算舱位</label>
            <select id="gav-lab-cabin" class="gav-select">${CABINS.map((c) => `<option value="${c.id}" ${state.labCabin === c.id ? 'selected' : ''}>${c.zh}</option>`).join('')}</select>
          </div>
        </div>
        <div class="gav-lab-grid">
          <div class="gav-map-shell">
            ${mapSvg}
            <div class="gav-map-controls">
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="gav-chip ${state.labProjection === 'robinson' ? 'active' : ''}" data-gav-lab-proj="robinson">世界均衡投影</button>
                <button type="button" class="gav-chip ${state.labProjection === 'polar' ? 'active' : ''}" data-gav-lab-proj="polar">北极极地视角</button>
                <button type="button" class="gav-chip ${state.showStraightDemo ? 'active' : ''}" data-gav-toggle-straight="1">对比平面直线错觉</button>
              </div>
              <span>金线：球面大圆最短路径${state.showStraightDemo ? ' · 红虚线：平面误导直线' : ''}</span>
            </div>
          </div>
          <div class="gav-detail-card">
            ${metrics ? `
              <div class="gav-detail-code">${esc(fromAp.code)} → ${esc(toAp.code)} · ${esc(getBandLabel(metrics.bandId))}</div>
              <div class="gav-detail-stats">
                <div class="gav-mini-stat"><span>球面大圆距离</span><strong>${fmtNum(metrics.greatCircleKm, 0)} km</strong></div>
                <div class="gav-mini-stat"><span>海里 / 实飞参考</span><strong>${fmtNum(metrics.greatCircleNm, 0)} nm</strong></div>
                <div class="gav-mini-stat"><span>去程参考耗时</span><strong>${fmtHrMin(metrics.outboundHr)}</strong></div>
                <div class="gav-mini-stat"><span>返程参考耗时</span><strong>${fmtHrMin(metrics.returnHr)}</strong></div>
                <div class="gav-mini-stat"><span>顺逆风时间差</span><strong>${metrics.windDeltaMin > 0 ? '+' : ''}${metrics.windDeltaMin} min</strong></div>
                <div class="gav-mini-stat"><span>单客 CO₂ 参考</span><strong>${fmtNum(metrics.co2Kg, 0)} kg</strong></div>
              </div>
              <div style="font-size:11.5px;"><strong>起始航向角：</strong>${metrics.bearingDeg}° · <strong>含航路绕飞修正系数：</strong>×${metrics.routingFactor}</div>
              <div>
                <div style="font-size:11.5px;font-weight:700;margin-bottom:5px;">可执行该直飞航程的代表客机：</div>
                <div class="gav-tag-row">
                  ${matchingAircraft.length ? matchingAircraft.map((m) => `<span class="gav-tag">${esc(m.zh)} (${fmtNum(m.rangeKm, 0)}km)</span>`).join('') : '<span class="gav-tag">超出常规商用直飞极限，建议中转</span>'}
                </div>
              </div>
              <div>
                <div style="font-size:11.5px;font-weight:700;margin-bottom:4px;">最优 1-Stop 中转枢纽测算（按总里程排序）：</div>
                <div style="display:flex;flex-direction:column;gap:4px;">
                  ${oneStops.map((s) => `
                    <div style="display:flex;justify-content:space-between;font-size:11.5px;padding:4px 6px;background:var(--bg-card);border:1px solid var(--border-hairline);border-radius:3px;">
                      <span>经 <strong>${esc(s.hub.code)}</strong> ${esc(s.hub.cityZh)}</span>
                      <span style="font-variant-numeric:tabular-nums;">${fmtNum(s.totalKm, 0)} km <span style="color:var(--ink-secondary);">(+${s.detourPct}%)</span></span>
                    </div>
                  `).join('')}
                </div>
              </div>
              <div style="font-size:10.5px;color:var(--ink-secondary);">注：飞行耗时含起降滑行与中纬度西风急流简模偏差，CO₂ 按 ICAO 分级系数估算，仅供参考。</div>
            ` : '<div>请选择两个不同机场</div>'}
          </div>
        </div>
      </div>
    `;
  }

  function renderAircraftView() {
    const list = state.acBody === 'all' ? state.aircraft : state.aircraft.filter((a) => a.body === state.acBody);
    const cur = getAircraft(state.selectedAircraft) || list[0] || state.aircraft[0];

    // SVG Range vs Seats Scatter Plot
    const W = 720, H = 310, padL = 56, padR = 24, padT = 22, padB = 42;
    const maxR = 19000, maxS = 580;
    const xOf = (range) => padL + (range / maxR) * (W - padL - padR);
    const yOf = (seats) => H - padB - (seats / maxS) * (H - padT - padB);
    const bodyColors = { widebody: '#E6B85C', narrowbody: '#4CC9F0', regional: '#80ED99', freighter: '#FF7B54' };

    const dots = list.map((ac) => {
      const cx = xOf(ac.rangeKm);
      const cy = yOf(ac.seatsTypical || 40);
      const active = cur && cur.id === ac.id;
      return `
        <g data-gav-select-ac="${esc(ac.id)}" style="cursor:pointer;">
          <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${active ? 7.5 : 5}" fill="${bodyColors[ac.body] || '#E6B85C'}" fill-opacity="${active ? 1 : 0.78}" stroke="${active ? '#FFFFFF' : 'rgba(10,15,22,0.7)'}" stroke-width="${active ? 2 : 1}"/>
          <text x="${(cx + 7).toFixed(1)}" y="${(cy + 3).toFixed(1)}" font-size="9.5" fill="var(--ink-primary)" font-weight="${active ? '800' : '500'}">${esc(ac.en.replace('Boeing ', 'B').replace('Airbus ', 'A').replace('COMAC ', '').replace('Embraer ', ''))}</text>
        </g>
      `;
    }).join('');

    const scatterSvg = `
      <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
        ${[4000, 8000, 12000, 16000].map((v) => `<line x1="${xOf(v)}" y1="${padT}" x2="${xOf(v)}" y2="${H - padB}" stroke="var(--border-hairline)" stroke-dasharray="3,3"/><text x="${xOf(v)}" y="${H - padB + 16}" text-anchor="middle" font-size="10" fill="var(--ink-secondary)">${v / 1000}k km</text>`).join('')}
        ${[0, 150, 300, 450].map((v) => `<line x1="${padL}" y1="${yOf(v)}" x2="${W - padR}" y2="${yOf(v)}" stroke="var(--border-hairline)" stroke-dasharray="3,3"/><text x="${padL - 8}" y="${yOf(v) + 3}" text-anchor="end" font-size="10" fill="var(--ink-secondary)">${v === 0 ? '货机' : v + '座'}</text>`).join('')}
        <text x="${W / 2}" y="${H - 6}" text-anchor="middle" font-size="10.5" fill="var(--ink-secondary)">最大设计航程 (km)</text>
        ${dots}
      </svg>
    `;

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">全球主力机型谱系（航程 × 座级矩阵）</h3>
          <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="aircraft_matrix">生成机型对比图鉴海报</button>
        </div>
        <div class="gav-chips">
          ${BODY_TYPES.map((b) => `<button type="button" class="gav-chip ${state.acBody === b.id ? 'active' : ''}" data-gav-body="${b.id}">${b.zh}</button>`).join('')}
        </div>
        <div class="gav-split-2">
          <div class="gav-scatter-shell">${scatterSvg}</div>
          ${cur ? `
            <div class="gav-detail-card">
              <div class="gav-detail-code">${esc(cur.mfg)} · ${esc(cur.roleTag)}</div>
              <div style="font-size:15.5px;font-weight:800;">${esc(cur.zh)}</div>
              <div class="gav-detail-stats">
                <div class="gav-mini-stat"><span>最大航程</span><strong>${fmtNum(cur.rangeKm, 0)} km</strong></div>
                <div class="gav-mini-stat"><span>典型座级</span><strong>${cur.seatsTypical ? cur.seatsTypical + ' 座' : '全货机'}</strong></div>
                <div class="gav-mini-stat"><span>巡航马赫</span><strong>M ${cur.mach}</strong></div>
                <div class="gav-mini-stat"><span>机身 / 翼展</span><strong>${cur.lengthM}/${cur.wingspanM}m</strong></div>
              </div>
              <div style="font-size:11.5px;"><strong>动力：</strong>${esc(cur.engines)} · <strong>首飞/交付：</strong>${cur.entryYear}</div>
              <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.5;">${esc(cur.note)}</div>
              <div class="gav-tag-row">${cur.operators.map((op) => `<span class="gav-tag">${esc(op)}</span>`).join('')}</div>
            </div>
          ` : ''}
        </div>
        <div class="gav-table-wrap">
          <table class="gav-table">
            <thead><tr><th>机型</th><th>制造商</th><th>类型</th><th>最大航程</th><th>典型座级</th><th>巡航速度</th><th>翼展</th><th>定位标签</th></tr></thead>
            <tbody>
              ${list.slice().sort((a, b) => b.rangeKm - a.rangeKm).map((ac) => `
                <tr class="${cur && cur.id === ac.id ? 'selected' : ''}" data-gav-select-ac="${esc(ac.id)}">
                  <td><strong>${esc(ac.zh)}</strong></td>
                  <td>${esc(ac.mfg)}</td>
                  <td>${esc(BODY_TYPES.find((x) => x.id === ac.body)?.zh || ac.body)}</td>
                  <td>${fmtNum(ac.rangeKm, 0)} km</td>
                  <td>${ac.seatsTypical || '货机'}</td>
                  <td>M ${ac.mach}</td>
                  <td>${ac.wingspanM}m</td>
                  <td><span class="gav-tag">${esc(ac.roleTag)}</span></td>
                </tr>
              `).join('')}
            </tbody>
          </table>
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
        <div class="gav-insight-grid">
          <div class="gav-insight-card">
            <h4>电子 / 半导体 / AI 服务器</h4>
            以台桃园 (TPE)、香港 (HKG)、上海浦东 (PVG)、仁川 (ICN) 为核心起点，经安克雷奇 (ANC) 直输北美数据中心与装配端，对时效极其敏感。
          </div>
          <div class="gav-insight-card">
            <h4>跨境电商与快时尚小包</h4>
            深圳 (SZX)、香港 (HKG)、广州 (CAN) 联动鄂州/欧美全货机，重塑全球 B2C 直邮网络并推高亚欧与跨太平洋舱位紧俏度。
          </div>
          <div class="gav-insight-card">
            <h4>医药冷链与南美鲜花走廊</h4>
            波哥大 (BOG) → 迈阿密 (MIA) 是全球最大鲜花空运动脉；法兰克福 (FRA)、多哈 (DOH) 与迪拜 (DXB) 承载大量温控生物制品中转。
          </div>
        </div>
        <div class="gav-cargo-grid">
          <div class="gav-detail-card">
            <div style="font-size:13px;font-weight:700;margin-bottom:4px;">全球 Top 12 货运枢纽机场（千吨参考口径）</div>
            ${cargoTop.map((a, i) => `
              <div class="gav-bar-row">
                <span style="color:var(--ink-secondary);">#${i + 1} ${esc(a.code)}</span>
                <strong style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${esc(a.cityZh)}</strong>
                <div class="gav-bar-bg"><div class="gav-bar-fill" style="width:${((a.stats.cargoKt / maxCargo) * 100).toFixed(1)}%;background:${a.tags.includes('cargo-king') ? '#2CA58D' : '#E6B85C'};"></div></div>
                <span style="text-align:right;font-variant-numeric:tabular-nums;">${fmtNum(a.stats.cargoKt, 0)} kt</span>
              </div>
            `).join('')}
          </div>
          <div class="gav-detail-card">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <strong style="font-size:13px;">4 大敏感空域态势（复用安全雷达）</strong>
              <span class="gav-tag">${airspaceInfo.live ? 'OpenSky 实时' : '基线监测'}</span>
            </div>
            <div class="gav-airspace-grid">
              ${airspaceInfo.zones.map((z) => `
                <div class="gav-airspace-item">
                  <div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:4px;">
                    <span>${esc(z.name)}</span>
                    <span style="color:#FF7B54;">${esc(z.level)}</span>
                  </div>
                  ${z.liveFlights != null ? `<div style="font-size:11px;margin-bottom:3px;">在空航班：<strong>${z.liveFlights}</strong> (${z.deviationPct > 0 ? '+' : ''}${z.deviationPct}%)</div>` : ''}
                  <div style="color:var(--ink-secondary);line-height:1.45;">${esc(z.impact)}</div>
                </div>
              `).join('')}
            </div>
            <div style="font-size:11px;color:var(--ink-secondary);margin-top:4px;">${esc(airspaceInfo.source)}</div>
          </div>
        </div>
        <div class="gav-table-wrap">
          <table class="gav-table">
            <thead><tr><th>典型绕飞/监测航线</th><th>球面最短距离</th><th>修正估算航程</th><th>修正系数</th><th>去/返参考耗时</th><th>观察说明</th></tr></thead>
            <tbody>
              ${detourRoutes.map((r) => `
                <tr data-gav-preset="${esc(r.from)}:${esc(r.to)}">
                  <td><strong>${esc(r.from)} → ${esc(r.to)}</strong></td>
                  <td>${fmtNum(r.greatCircleKm, 0)} km</td>
                  <td>${fmtNum(r.actualEstKm, 0)} km</td>
                  <td><strong style="color:#FF7B54;">×${r.routingFactor}</strong></td>
                  <td>${fmtHrMin(r.outboundHr)} / ${fmtHrMin(r.returnHr)}</td>
                  <td style="color:var(--ink-secondary);">${esc(r.note)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function render() {
    const el = document.getElementById(ROOT_ID);
    if (!el) return;

    if (state.loading) {
      el.innerHTML = '<div class="gav-panel"><div style="padding:28px;text-align:center;color:var(--ink-secondary);">正在加载全球航线与航空全景基线数据...</div></div>';
      return;
    }
    if (state.error) {
      el.innerHTML = `<div class="gav-panel"><div style="padding:24px;color:#FF595E;">加载失败：${esc(state.error)}</div></div>`;
      return;
    }
    if (!state.loaded) {
      el.innerHTML = '<div class="gav-panel"><div style="padding:24px;text-align:center;color:var(--ink-secondary);">准备初始化模块...</div></div>';
      return;
    }

    const longest = state.routes.reduce((best, r) => (!best || r.greatCircleKm > best.greatCircleKm ? r : best), null);
    const tabs = [
      { id: 'atlas',    zh: '航线态势图' },
      { id: 'airports', zh: '机场枢纽 (63)' },
      { id: 'airlines', zh: '航司与联盟 (40)' },
      { id: 'lab',      zh: '航程实验室' },
      { id: 'aircraft', zh: '机型谱系 (22)' },
      { id: 'cargo',    zh: '货运与空域' }
    ];

    let bodyHtml = '';
    if (state.activeTab === 'atlas') bodyHtml = renderAtlasView();
    else if (state.activeTab === 'airports') bodyHtml = renderAirportsView();
    else if (state.activeTab === 'airlines') bodyHtml = renderAirlinesView();
    else if (state.activeTab === 'lab') bodyHtml = renderLabView();
    else if (state.activeTab === 'aircraft') bodyHtml = renderAircraftView();
    else if (state.activeTab === 'cargo') bodyHtml = renderCargoView();

    el.innerHTML = `
      <div class="gav-root">
        <div class="gav-toolbar">
          <div class="gav-tabs">
            ${tabs.map((t) => `<button type="button" class="gav-tab ${state.activeTab === t.id ? 'active' : ''}" data-gav-tab="${t.id}">${t.zh}</button>`).join('')}
          </div>
          <div class="gav-actions">
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="route_atlas">海报工坊 / 导出</button>
          </div>
        </div>
        <div class="gav-kpi-grid">
          <div class="gav-kpi"><span class="gav-kpi-label">全球核心枢纽机场</span><strong class="gav-kpi-value">${state.airports.length}</strong><span class="gav-kpi-sub">覆盖六大洲与多机场群</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">主力航空公司</span><strong class="gav-kpi-value">${state.airlines.length}</strong><span class="gav-kpi-sub">含三大联盟与海湾/货运</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">精选代表性航线</span><strong class="gav-kpi-value">${state.routes.length}</strong><span class="gav-kpi-sub">客运 · 货运 · 第五航权</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">主力机型谱系</span><strong class="gav-kpi-value">${state.aircraft.length}</strong><span class="gav-kpi-sub">窄体 / 宽体 / 全货机</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">最长直飞基准</span><strong class="gav-kpi-value">${longest ? fmtNum(longest.greatCircleKm, 0) : '—'}<small style="font-size:11px;font-weight:500;">km</small></strong><span class="gav-kpi-sub">${longest ? `${longest.from} ↔ ${longest.to}` : ''}</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">货运核心双极</span><strong class="gav-kpi-value">HKG·MEM</strong><span class="gav-kpi-sub">ANC 亚太赴美加油心脏</span></div>
        </div>
        ${bodyHtml}
        <div class="gav-note-footer">
          <strong>数据口径说明：</strong>${esc(state.meta?.noteZh || '基线参考 ACI World / OAG / IATA / 航司年报；航程按球面大圆实算。')}
        </div>
      </div>
    `;

    // Sync select values explicitly for Lab view
    const selFrom = document.getElementById('gav-lab-from');
    const selTo = document.getElementById('gav-lab-to');
    if (selFrom) selFrom.value = state.labFrom;
    if (selTo) selTo.value = state.labTo;
  }

  function bindEvents() {
    if (initBound) return;
    initBound = true;

    document.addEventListener('click', (e) => {
      const rootEl = document.getElementById(ROOT_ID);
      if (!rootEl || !rootEl.contains(e.target)) return;

      const tabBtn = e.target.closest('[data-gav-tab]');
      if (tabBtn) { state.activeTab = tabBtn.dataset.gavTab; render(); return; }

      const projBtn = e.target.closest('[data-gav-proj]');
      if (projBtn) { state.projection = projBtn.dataset.gavProj; render(); return; }

      const labProjBtn = e.target.closest('[data-gav-lab-proj]');
      if (labProjBtn) { state.labProjection = labProjBtn.dataset.gavLabProj; render(); return; }

      const catBtn = e.target.closest('[data-gav-cat]');
      if (catBtn) { state.routeCategory = catBtn.dataset.gavCat; render(); return; }

      if (e.target.closest('[data-gav-toggle-airspace]')) {
        state.showAirspace = !state.showAirspace; render(); return;
      }
      if (e.target.closest('[data-gav-toggle-straight]')) {
        state.showStraightDemo = !state.showStraightDemo; render(); return;
      }
      if (e.target.closest('[data-gav-clear-ap]')) {
        state.selectedAirport = null; render(); return;
      }

      const apNode = e.target.closest('[data-ap]');
      if (apNode) { state.selectedAirport = apNode.getAttribute('data-ap'); render(); return; }

      const selApRow = e.target.closest('[data-gav-select-ap]');
      if (selApRow) { state.selectedAirport = selApRow.dataset.gavSelectAp; render(); return; }

      const selAlRow = e.target.closest('[data-gav-select-al]');
      if (selAlRow) { state.selectedAirline = selAlRow.dataset.gavSelectAl; render(); return; }

      const selAcRow = e.target.closest('[data-gav-select-ac]');
      if (selAcRow) { state.selectedAircraft = selAcRow.dataset.gavSelectAc; render(); return; }

      const alCard = e.target.closest('[data-gav-alliance]');
      if (alCard) {
        const id = alCard.dataset.gavAlliance;
        state.alAlliance = state.alAlliance === id ? 'all' : id;
        render(); return;
      }

      const bodyBtn = e.target.closest('[data-gav-body]');
      if (bodyBtn) { state.acBody = bodyBtn.dataset.gavBody; render(); return; }

      const labFromBtn = e.target.closest('[data-gav-lab-from]');
      if (labFromBtn) {
        state.labFrom = labFromBtn.dataset.gavLabFrom;
        if (state.labFrom === state.labTo) state.labTo = state.labFrom === 'JFK' ? 'SIN' : 'JFK';
        state.activeTab = 'lab'; render(); return;
      }

      const presetBtn = e.target.closest('[data-gav-preset]');
      if (presetBtn) {
        const [f, t] = presetBtn.dataset.gavPreset.split(':');
        if (f && t) { state.labFrom = f; state.labTo = t; state.activeTab = 'lab'; render(); }
        return;
      }

      if (e.target.closest('#gav-lab-swap')) {
        const tmp = state.labFrom; state.labFrom = state.labTo; state.labTo = tmp;
        render(); return;
      }

      const pkBtn = e.target.closest('[data-gav-set-pk]');
      if (pkBtn) {
        const [slot, val] = pkBtn.dataset.gavSetPk.split(':');
        if (slot === 'apA') state.pkAirportA = val;
        if (slot === 'apB') state.pkAirportB = val;
        if (slot === 'alA') state.pkAirlineA = val;
        if (slot === 'alB') state.pkAirlineB = val;
        render(); return;
      }

      const jumpBtn = e.target.closest('[data-gav-jump]');
      if (jumpBtn) { jumpToSection(jumpBtn.dataset.gavJump); return; }

      const posterBtn = e.target.closest('[data-gav-poster]');
      if (posterBtn) {
        const layout = posterBtn.dataset.gavPoster;
        const code = posterBtn.dataset.gavCode || '';
        const pkKind = posterBtn.dataset.gavPkKind || 'airport';
        openPoster({
          layout,
          airportCode: layout === 'airport_dossier' ? (code || state.selectedAirport || 'SIN') : (state.selectedAirport || 'SIN'),
          airlineCode: layout === 'airline_dossier' ? (code || state.selectedAirline || 'SQ') : (state.selectedAirline || 'SQ'),
          pkKind,
          pkA: pkKind === 'airline' ? state.pkAirlineA : state.pkAirportA,
          pkB: pkKind === 'airline' ? state.pkAirlineB : state.pkAirportB,
          labFrom: state.labFrom,
          labTo: state.labTo,
          labCabin: state.labCabin
        });
      }
    });

    document.addEventListener('change', (e) => {
      const rootEl = document.getElementById(ROOT_ID);
      if (!rootEl || !rootEl.contains(e.target)) return;
      const id = e.target.id;
      if (id === 'gav-ap-region') { state.apRegion = e.target.value; render(); }
      else if (id === 'gav-ap-citysys') { state.apCitySys = e.target.value; render(); }
      else if (id === 'gav-ap-sort') { state.apSort = e.target.value; render(); }
      else if (id === 'gav-al-alliance') { state.alAlliance = e.target.value; render(); }
      else if (id === 'gav-al-model') { state.alModel = e.target.value; render(); }
      else if (id === 'gav-al-sort') { state.alSort = e.target.value; render(); }
      else if (id === 'gav-lab-from') { state.labFrom = e.target.value; render(); }
      else if (id === 'gav-lab-to') { state.labTo = e.target.value; render(); }
      else if (id === 'gav-lab-cabin') { state.labCabin = e.target.value; render(); }
    });

    document.addEventListener('compositionstart', (e) => {
      if (e.target.id === 'gav-ap-search' || e.target.id === 'gav-al-search') state.apComposing = true;
    });
    document.addEventListener('compositionend', (e) => {
      if (e.target.id === 'gav-ap-search') { state.apComposing = false; state.apQuery = e.target.value; render(); restoreFocus('gav-ap-search'); }
      if (e.target.id === 'gav-al-search') { state.apComposing = false; state.alQuery = e.target.value; render(); restoreFocus('gav-al-search'); }
    });
    document.addEventListener('input', (e) => {
      if (state.apComposing) return;
      if (e.target.id === 'gav-ap-search') { state.apQuery = e.target.value; render(); restoreFocus('gav-ap-search'); }
      if (e.target.id === 'gav-al-search') { state.alQuery = e.target.value; render(); restoreFocus('gav-al-search'); }
    });
  }

  function restoreFocus(id) {
    const inp = document.getElementById(id);
    if (!inp) return;
    inp.focus();
    const len = inp.value.length;
    try { inp.setSelectionRange(len, len); } catch (_) {}
  }

  async function ensureData() {
    if (state.loaded || state.loading) return;
    state.loading = true;
    render();
    try {
      const geo = getGeo();
      if (geo && typeof geo.ensureLoaded === 'function') {
        geo.ensureLoaded().then(() => { if (state.loaded) render(); });
      }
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
      state.loaded = true;
      state.error = '';
    } catch (err) {
      state.error = err && err.message ? err.message : String(err);
    } finally {
      state.loading = false;
      render();
    }
  }

  function init() {
    bindEvents();
    if (document.getElementById(ROOT_ID)) {
      if (state.loaded) render();
      else ensureData();
    }
  }

  // Expose API cleanly for poster engine & tests
  root.FinHubGlobalAviation = {
    init,
    render,
    ensureData,
    getData: () => ({
      meta: state.meta,
      airports: state.airports,
      airlines: state.airlines,
      alliances: state.alliances,
      routes: state.routes,
      aircraft: state.aircraft
    }),
    computeOneStopSuggestions,
    getAirport,
    getAirline,
    getAircraft,
    getAlliance,
    getState: () => ({ ...state })
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }
})(typeof window !== 'undefined' ? window : globalThis);
