/* ==========================================================================
   FinHub Global Aviation Atlas (sec-macro-global-aviation)
   8 Interactive Sub-Views:
     1. atlas       — 以中国(105°E)为核心的全球航线态势图 (China / World / Polar)
     2. cn_carriers — 中国航司专栏 (三大航 / 民营地方强旅 / 港澳台旗舰 / 货运国家队)
     3. my_flights  — 我的飞行足迹 (XLSX/CSV/图片双轨导入 · 专属动静航线 · AI 制作指令)
     4. airports    — 机场枢纽档案库 (63 hubs, multi-airport systems, PK picker)
     5. airlines    — 全球航司与联盟矩阵 (48 carriers, 4 alliances)
     6. lab         — 大圆航程实验室 (Great Circle vs Straight, Jet Stream, CO2, 1-Stop)
     7. aircraft    — 机型谱系对比 (22 core models)
     8. cargo       — 货运与敏感空域联动 (Cargo Top 12 + OpenSky/NOTAM)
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

  const CN_CAMPS = [
    { id: 'all',              zh: '全部中国航司',     color: '#C84B4B', desc: '覆盖内地三大航、民营与地方强旅、港澳台旗舰及全货机国家队' },
    { id: 'big3',             zh: '国有三大骨干',     color: '#C84B4B', desc: '国航 · 东航 · 南航，掌控国内核心干线与 C919 商业化主阵地' },
    { id: 'private_regional', zh: '民营与地方强旅',   color: '#E6B85C', desc: '海航 · 厦航 · 深航 · 川航 · 春秋 · 吉祥，效率与差异化服务先锋' },
    { id: 'hk_mo_tw',         zh: '港澳台国际旗舰',   color: '#4CC9F0', desc: '国泰 · 长荣 · 华航 · 星宇，跨太平洋与半导体货运超级枢纽' },
    { id: 'cn_cargo',         zh: '航空货运国家队',   color: '#2CA58D', desc: '顺丰航空（鄂州花湖）· 中货航 · 中国邮政航空，跨境供应链动脉' }
  ];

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

  const BODY_TYPES = [
    { id: 'all', zh: '全部机型' }, { id: 'widebody', zh: '宽体客机' },
    { id: 'narrowbody', zh: '窄体客机' }, { id: 'regional', zh: '支线/跨界' },
    { id: 'freighter', zh: '全货机' }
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
    // Atlas (China-centered by default!)
    projection: 'china', // china | robinson | polar
    routeCategory: 'all',
    showAirspace: true,
    showStraightDemo: false,
    selectedAirport: 'PVG',
    // China Carriers Column
    cnCamp: 'all',
    // Personal Flights Import & AI Studio
    userFlights: [],
    userYear: 'all',
    importText: '',
    importMsg: '',
    importImages: [], // [{ name, url }]
    aiPlatform: 'chatgpt',
    aiStyle: 'gold_trail',
    aiPromptTab: 'image', // image | video | social
    // Airports
    apRegion: 'all',
    apCitySys: 'all',
    apSort: 'passengersM',
    apQuery: '',
    apComposing: false,
    pkAirportA: 'PVG',
    pkAirportB: 'HKG',
    // Airlines
    alAlliance: 'all',
    alModel: 'all',
    alSort: 'fleetTotal',
    alQuery: '',
    selectedAirline: 'MU',
    pkAirlineA: 'CA',
    pkAirlineB: 'MU',
    // Lab
    labFrom: 'PVG',
    labTo: 'LAX',
    labCabin: 'economy',
    labProjection: 'china',
    // Aircraft
    acBody: 'all',
    selectedAircraft: 'c919'
  };

  let initBound = false;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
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
    return `${Math.floor(totalMin / 60)}h ${String(totalMin % 60).padStart(2, '0')}m`;
  }

  function getGeo() { return root.FinHubWorldGeo || null; }
  function getImp() { return root.FinHubFlightImport || null; }
  function getAirport(code) { return state.airports.find((a) => a.code === code) || null; }
  function getAirline(code) { return state.airlines.find((a) => a.code === code) || null; }
  function getAircraft(id) { return state.aircraft.find((a) => a.id === id) || null; }
  function getAlliance(id) { return state.alliances.find((a) => a.id === id) || null; }
  function getCategoryColor(cat) { return (ROUTE_CATEGORIES.find((c) => c.id === cat) || {}).color || '#E6B85C'; }

  function getBandLabel(bandId) {
    return ({
      short: '短途区域 (<1,500 km)', medium: '中程干线 (1,500–4,000 km)',
      long: '洲际远程 (4,000–8,000 km)', very_long: '超远程 (8,000–13,000 km)',
      ultra_long: '极限超远程 (>13,000 km)'
    })[bandId] || '—';
  }

  function getAirportMap() {
    const m = new Map();
    for (const a of state.airports) m.set(a.code, a);
    return m;
  }

  function toast(msg) {
    if (typeof root.showToast === 'function') root.showToast(msg);
  }

  function copyText(text, label) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => toast(`已复制${label || '内容'}`)).catch(() => fallbackCopy(text, label));
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); toast(`已复制${label || '内容'}`); } catch (_) {}
    ta.remove();
  }

  function computeOneStopSuggestions(fromCode, toCode) {
    const geo = getGeo();
    const a = getAirport(fromCode), b = getAirport(toCode);
    if (!geo || !a || !b || fromCode === toCode) return [];
    const directKm = geo.haversineKm(a.lon, a.lat, b.lon, b.lat);
    const candidates = ['PVG', 'PEK', 'CAN', 'HKG', 'ICN', 'NRT', 'SIN', 'DXB', 'DOH', 'IST', 'FRA', 'AMS', 'LHR', 'ANC', 'SFO', 'LAX'];
    return candidates
      .filter((code) => code !== fromCode && code !== toCode)
      .map((code) => getAirport(code))
      .filter(Boolean)
      .map((h) => {
        const d1 = geo.haversineKm(a.lon, a.lat, h.lon, h.lat);
        const d2 = geo.haversineKm(h.lon, h.lat, b.lon, b.lat);
        const total = d1 + d2;
        return { hub: h, leg1Km: Math.round(d1), leg2Km: Math.round(d2), totalKm: Math.round(total), detourPct: Number((((total - directKm) / Math.max(1, directKm)) * 100).toFixed(1)) };
      })
      .sort((x, y) => x.totalKm - y.totalKm)
      .slice(0, 5);
  }

  function jumpToSection(secId) {
    if (typeof root.setActiveNav === 'function') root.setActiveNav(secId);
    const el = document.getElementById(secId);
    if (el && el.scrollIntoView) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function openPoster(preset) {
    if (root.FinHubAviationPoster && typeof root.FinHubAviationPoster.open === 'function') {
      root.FinHubAviationPoster.open(preset || {});
    } else {
      toast('海报工坊正在加载，请稍后重试');
    }
  }

  function getLiveAirspaceInfo() {
    const radar = root.__finhubSecurityRadarData || root.finhubSecurityState || null;
    if (radar && radar.aviation && Array.isArray(radar.aviation.zones) && radar.aviation.zones.length) {
      return {
        live: true,
        source: radar.aviation.sourceNote || 'OpenSky ADS-B 实时空域',
        zones: radar.aviation.zones.map((z) => ({
          id: z.id, name: z.name || z.id, level: z.riskLevel || z.level || '关注',
          liveFlights: z.liveFlights, deviationPct: z.deviationPct, impact: z.summary || '基于实时航班流监测'
        }))
      };
    }
    return { live: false, source: '静态空域基线（访问「全球安全AI四流监测」后自动复用 OpenSky 实时数据）', zones: FALLBACK_AIRSPACES };
  }

  // ===== Unified World Map SVG Builder (China 105°E / Robinson 0° / Polar) =====
  function buildWorldMapSvg(opts) {
    const geo = getGeo();
    const o = opts || {};
    const proj = o.projection || 'china';
    const routesToDraw = o.routes || [];
    const airportsToDraw = o.airports || state.airports;
    const activeAp = o.selectedAirport || null;
    const showAirspace = Boolean(o.showAirspace);
    const showStraightLine = Boolean(o.showStraightLine);
    const labPair = o.labPair || null;
    const customApMap = o.customApMap || null;
    const apMap = customApMap || getAirportMap();

    const W = 960;
    const H = proj === 'polar' ? 500 : 470;
    const cx = W / 2, cy = H / 2 + 6, polarR = 228;

    const project = (lon, lat) => {
      if (proj === 'polar') return geo.projectAzimuthalNorthPole(lon, lat, cx, cy, polarR, -20);
      if (proj === 'china' && typeof geo.projectRobinsonCentered === 'function') {
        return geo.projectRobinsonCentered(lon, lat, 105);
      }
      return geo.projectRobinson(lon, lat);
    };

    const getRouteSegs = (a, b, steps) => {
      if (proj === 'polar') return [geo.interpolateGreatCircle(a.lon, a.lat, b.lon, b.lat, steps)];
      if (proj === 'china' && typeof geo.splitGreatCircleSegmentsCentered === 'function') {
        return geo.splitGreatCircleSegmentsCentered(a.lon, a.lat, b.lon, b.lat, steps, 105);
      }
      return geo.splitGreatCircleSegments(a.lon, a.lat, b.lon, b.lat, steps);
    };

    const parts = [];
    parts.push(`<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="全球大圆航线态势图">`);
    parts.push('<defs><radialGradient id="gavSpaceBg" cx="50%" cy="45%" r="65%"><stop offset="0%" stop-color="#17273b"/><stop offset="100%" stop-color="#0a111a"/></radialGradient><filter id="gavGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>');
    parts.push(`<rect x="0" y="0" width="${W}" height="${H}" fill="url(#gavSpaceBg)"/>`);

    if (!geo || !geo.isLoaded()) {
      parts.push(`<text x="${W / 2}" y="${H / 2}" text-anchor="middle" fill="#9fb0c4" font-size="14">正在加载本地世界地图...</text></svg>`);
      return parts.join('');
    }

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
      [
        { lon: 112, lat: 33, zh: '中国/东亚' }, { lon: 103, lat: 8, zh: '东南亚' }, { lon: 78, lat: 21, zh: '南亚' },
        { lon: 50, lat: 26, zh: '中东' }, { lon: 14, lat: 50, zh: '欧洲' }, { lon: 20, lat: 8, zh: '非洲' },
        { lon: -100, lat: 43, zh: '北美' }, { lon: -150, lat: 64, zh: '北极走廊' }, { lon: 138, lat: -24, zh: '大洋洲' }
      ].forEach((reg) => {
        const [rx, ry] = project(reg.lon, reg.lat);
        parts.push(`<circle cx="${rx.toFixed(1)}" cy="${ry.toFixed(1)}" r="34" fill="rgba(36,56,80,0.38)" stroke="rgba(140,175,215,0.12)"/>`);
        parts.push(`<text x="${rx.toFixed(1)}" y="${(ry + 3).toFixed(1)}" text-anchor="middle" fill="rgba(195,215,235,0.6)" font-size="10.5" font-weight="600">${reg.zh}</text>`);
      });
      parts.push(`<circle cx="${cx}" cy="${cy}" r="3.5" fill="#72EFDD"/><text x="${cx + 8}" y="${cy + 3}" fill="#72EFDD" font-size="10" font-weight="700">北极点 90°N</text>`);
    } else {
      const grat = geo.getGraticuleLines(30, 30);
      grat.meridians.forEach((m) => {
        const d = m.pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        parts.push(`<path d="${d}" fill="none" stroke="rgba(140,175,215,0.08)" stroke-width="0.7"/>`);
      });
      grat.parallels.forEach((p) => {
        const d = p.pts.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ');
        parts.push(`<path d="${d}" fill="none" stroke="rgba(140,175,215,${p.lat === 0 ? '0.18' : '0.08'})" stroke-width="0.7" ${p.lat === 0 ? 'stroke-dasharray="4,3"' : ''}/>`);
      });

      if (proj === 'china' && typeof geo.getCenteredCountryRings === 'function') {
        const cList = geo.getCenteredCountryRings(105);
        for (const c of cList) {
          const isCN = c.iso3 === 'CHN' || c.iso2 === 'CN';
          const d = c.rings.map((ring) => ring.map((pt, i) => `${i === 0 ? 'M' : 'L'}${pt[0].toFixed(1)},${pt[1].toFixed(1)}`).join(' ') + ' Z').join(' ');
          if (!d) continue;
          parts.push(`<path d="${d}" fill="${isCN ? '#2c3e55' : '#1b2b3d'}" stroke="${isCN ? 'rgba(230,184,92,0.55)' : 'rgba(140,175,215,0.2)'}" stroke-width="${isCN ? '0.95' : '0.5'}"/>`);
        }
      } else {
        for (const c of geo.getCountries()) {
          const isCN = c.iso3 === 'CHN' || c.iso2 === 'CN';
          parts.push(`<path d="${c.d}" fill="${isCN ? '#2c3e55' : '#1b2b3d'}" stroke="${isCN ? 'rgba(230,184,92,0.55)' : 'rgba(140,175,215,0.2)'}" stroke-width="${isCN ? '0.95' : '0.5'}"/>`);
        }
      }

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
      const a = apMap.get ? apMap.get(r.from) : apMap[r.from];
      const b = apMap.get ? apMap.get(r.to) : apMap[r.to];
      if (!a || !b) continue;
      const isHighlight = activeAp ? (r.from === activeAp || r.to === activeAp) : true;
      const color = o.routeColor || getCategoryColor(r.category);
      const alpha = activeAp ? (isHighlight ? 0.92 : 0.08) : (o.routeAlpha || 0.58);
      const width = isHighlight && activeAp ? 1.9 : (r.category === 'ultra_long' || r.category === 'cargo' ? 1.45 : 1.15);

      const segs = getRouteSegs(a, b, 52);
      for (const seg of segs) {
        if (seg.length < 2) continue;
        const pts = seg.map((pt) => {
          if (proj === 'china') return geo.projectRobinson(pt[0], pt[1]);
          return project(pt[0], pt[1]);
        });
        const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        parts.push(`<path d="${d}" fill="none" stroke="${color}" stroke-opacity="${alpha}" stroke-width="${width}" ${r.category === 'detour' ? 'stroke-dasharray="4,2"' : ''} ${isHighlight && activeAp ? 'filter="url(#gavGlow)"' : ''}/>`);
      }
    }

    // Lab pair highlight
    if (labPair && labPair.from && labPair.to) {
      const a = labPair.from, b = labPair.to;
      if (showStraightLine && proj !== 'polar') {
        const [x1, y1] = project(a.lon, a.lat);
        const [x2, y2] = project(b.lon, b.lat);
        parts.push(`<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#FF595E" stroke-width="1.6" stroke-dasharray="5,4" stroke-opacity="0.9"/>`);
      }
      const segs = getRouteSegs(a, b, 72);
      for (const seg of segs) {
        const pts = seg.map((pt) => (proj === 'china' ? geo.projectRobinson(pt[0], pt[1]) : project(pt[0], pt[1])));
        const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');
        parts.push(`<path d="${d}" fill="none" stroke="#E6B85C" stroke-width="2.6" filter="url(#gavGlow)"/>`);
      }
    }

    // Simple SVG label collision avoidance
    const placedBoxes = [];
    const connectedSet = new Set();
    if (activeAp) {
      connectedSet.add(activeAp);
      routesToDraw.forEach((r) => {
        if (r.from === activeAp) connectedSet.add(r.to);
        if (r.to === activeAp) connectedSet.add(r.from);
      });
    }

    for (const ap of airportsToDraw) {
      const [px, py] = project(ap.lon, ap.lat);
      const isSelected = activeAp === ap.code || (labPair && (labPair.from?.code === ap.code || labPair.to?.code === ap.code));
      const isCN = ap.iso2 === 'CN' || ap.country === '中国';
      const isDim = activeAp && !connectedSet.has(ap.code) && !labPair;
      const isCargoKing = ap.tags && ap.tags.includes('cargo-king');
      const r = isSelected ? 5.6 : (isCN ? 4.0 : (ap.stats && ap.stats.passengersM >= 70 ? 3.6 : 2.7));
      const fill = isSelected ? '#FF7B54' : (isCargoKing ? '#2CA58D' : (isCN ? '#F0C46B' : '#4CC9F0'));
      parts.push(`<g class="gav-ap-node" data-ap="${esc(ap.code)}" style="cursor:pointer;opacity:${isDim ? 0.28 : 1}">`);
      parts.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="${r}" fill="${fill}" stroke="#0a111a" stroke-width="1"/>`);

      const wantLabel = isSelected || o.labelAll || (!activeAp && (isCN || isCargoKing || ['SIN', 'DXB', 'LHR', 'JFK', 'LAX', 'SYD', 'HND', 'CDG', 'IST'].includes(ap.code)));
      if (wantLabel) {
        const lw = ap.code.length * 6.5 + 4, lh = 11;
        const lx = Math.max(4, Math.min(W - lw - 4, px + r + 3));
        const ly = Math.max(12, Math.min(H - 6, py + 3));
        const hits = placedBoxes.some((b) => !(lx + lw < b.x || lx > b.x + b.w || ly < b.y || ly - lh > b.y + b.h));
        if (isSelected || !hits) {
          placedBoxes.push({ x: lx, y: ly - lh, w: lw, h: lh });
          parts.push(`<text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="${isSelected ? '#FFFFFF' : 'rgba(235,242,250,0.92)'}" font-size="${isSelected ? '11' : '8.8'}" font-weight="${isSelected ? '800' : '600'}" stroke="#0a111a" stroke-width="2.2" paint-order="stroke">${esc(ap.code)}</text>`);
        }
      }
      parts.push('</g>');
    }
    parts.push('</svg>');
    return parts.join('');
  }

  // ===== Sub-View 1: China-Centered Route Atlas =====
  function renderAtlasView() {
    const filteredRoutes = state.routeCategory === 'all' ? state.routes : state.routes.filter((r) => r.category === state.routeCategory);
    const ap = getAirport(state.selectedAirport) || getAirport('PVG') || state.airports[0];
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
          <div class="gav-mini-stat"><span>年客运量</span><strong>${fmtNum(ap.stats.passengersM)}M</strong></div>
          <div class="gav-mini-stat"><span>年货运量</span><strong>${fmtNum(ap.stats.cargoKt, 0)}kt</strong></div>
          <div class="gav-mini-stat"><span>国际客流占比</span><strong>${fmtNum(ap.stats.intlSharePct, 0)}%</strong></div>
          <div class="gav-mini-stat"><span>跑道 / 最长</span><strong>${ap.stats.runways}条 / ${fmtNum(ap.stats.longestRunwayM, 0)}m</strong></div>
        </div>
        <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.5;">${esc(ap.roleNote)}</div>
        <div style="font-size:11.5px;"><strong>关联本库航线：</strong>${apRoutes.length} 条 · <strong>主基地：</strong>${esc(ap.hubFor.join(' / '))}</div>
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
          <h3 class="gav-panel-title">全球大圆航线态势图（默认以中国 105°E 为视觉正中心）</h3>
          <div class="gav-actions">
            <button type="button" class="gav-btn ${state.projection === 'china' ? 'gav-btn-primary' : ''}" data-gav-proj="china">中国中心 105°E</button>
            <button type="button" class="gav-btn ${state.projection === 'robinson' ? 'gav-btn-primary' : ''}" data-gav-proj="robinson">全球均衡 0°</button>
            <button type="button" class="gav-btn ${state.projection === 'polar' ? 'gav-btn-primary' : ''}" data-gav-proj="polar">北极极地视角</button>
            <button type="button" class="gav-btn ${state.showAirspace ? 'gav-btn-primary' : ''}" data-gav-toggle-airspace="1">${state.showAirspace ? '已叠加敏感空域' : '叠加敏感空域'}</button>
            <button type="button" class="gav-btn" data-gav-poster-style="layered_relief">层叠浮雕动态图</button>
          </div>
        </div>
        <div class="gav-chips">${catChips}</div>
        <div class="gav-atlas-grid">
          <div class="gav-map-shell">
            ${mapSvg}
            <div class="gav-map-controls">
              <div class="gav-legend-row">
                <span><i class="gav-legend-dot" style="background:#F0C46B"></i>中国枢纽</span>
                <span><i class="gav-legend-dot" style="background:#4CC9F0"></i>海外核心枢纽</span>
                <span><i class="gav-legend-dot" style="background:#2CA58D"></i>全球货运王者</span>
                <span><i class="gav-legend-dot" style="background:#FF7B54"></i>当前聚焦节点</span>
              </div>
              <span>显示 ${filteredRoutes.length} 条球面大圆航线 · 太平洋/中美走廊一气呵成</span>
            </div>
          </div>
          ${detailHtml}
        </div>
      </div>
    `;
  }

  // ===== Sub-View 2: China Carriers Column =====
  function renderCnCarriersView() {
    const cnAll = state.airlines.filter((a) => a.cnGroup);
    const list = state.cnCamp === 'all' ? cnAll : cnAll.filter((a) => a.cnGroup === state.cnCamp);
    const totalFleet = cnAll.reduce((s, a) => s + (a.fleetTotal || 0), 0);
    const totalCargo = cnAll.reduce((s, a) => s + (a.cargoCount || 0), 0);
    const c919Count = cnAll.filter((a) => a.domesticJet && a.domesticJet.includes('C919')).length;

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">中国航空公司专栏（内地三大航 · 民营强旅 · 港澳台旗舰 · 货运国家队）</h3>
          <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="cn_carriers">生成中国航司实力海报</button>
        </div>
        <div class="gav-kpi-grid" style="grid-template-columns:repeat(4,minmax(0,1fr));">
          <div class="gav-kpi"><span class="gav-kpi-label">专栏收录中国航司</span><strong class="gav-kpi-value">${cnAll.length}</strong><span class="gav-kpi-sub">四大阵营全覆盖</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">样本总机队规模</span><strong class="gav-kpi-value">${totalFleet.toLocaleString('en-US')}</strong><span class="gav-kpi-sub">架客货主力机</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">全货机合计</span><strong class="gav-kpi-value">${totalCargo}</strong><span class="gav-kpi-sub">顺丰/中货航/邮政领衔</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">C919 商飞主力运营商</span><strong class="gav-kpi-value">${c919Count} 家</strong><span class="gav-kpi-sub">三大航全面商业投运</span></div>
        </div>
        <div class="gav-cn-camps">
          ${CN_CAMPS.filter((c) => c.id !== 'all').map((c) => {
            const cnt = cnAll.filter((a) => a.cnGroup === c.id).length;
            const fl = cnAll.filter((a) => a.cnGroup === c.id).reduce((s, a) => s + a.fleetTotal, 0);
            return `
              <div class="gav-alliance-card ${state.cnCamp === c.id ? 'active' : ''}" style="border-top-color:${c.color}" data-gav-cn-camp="${c.id}">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="font-size:13px;">${esc(c.zh)}</strong>
                  <span style="font-size:11px;color:var(--ink-secondary);">${cnt} 家 · ${fl} 架</span>
                </div>
                <div style="font-size:11px;color:var(--ink-secondary);margin-top:5px;line-height:1.45;">${esc(c.desc)}</div>
              </div>
            `;
          }).join('')}
        </div>
        <div class="gav-chips">
          ${CN_CAMPS.map((c) => `<button type="button" class="gav-chip ${state.cnCamp === c.id ? 'active' : ''}" data-gav-cn-camp="${c.id}">${esc(c.zh)}</button>`).join('')}
        </div>
        <div class="gav-table-wrap">
          <table class="gav-table">
            <thead><tr><th>代码</th><th>航空公司</th><th>阵营 / 联盟</th><th>机队</th><th>宽体%</th><th>客座率</th><th>国产干线</th><th>主枢纽与国际特色</th></tr></thead>
            <tbody>
              ${list.slice().sort((a, b) => b.fleetTotal - a.fleetTotal).map((a) => {
                const camp = CN_CAMPS.find((c) => c.id === a.cnGroup);
                return `
                  <tr data-gav-poster="airline_dossier" data-gav-code="${esc(a.code)}">
                    <td><strong>${esc(a.code)}</strong></td>
                    <td><strong>${esc(a.zh)}</strong><div style="font-size:10.5px;color:var(--ink-secondary);">${esc(a.hq)} · ${esc(a.flagship)}</div></td>
                    <td><span class="gav-tag" style="color:${camp ? camp.color : 'inherit'};">${esc(camp ? camp.zh : a.model)}</span></td>
                    <td><strong>${a.fleetTotal}</strong></td>
                    <td>${a.widebodyPct}%</td>
                    <td>${a.plfPct ? a.plfPct + '%' : '货机'}</td>
                    <td>${a.domesticJet && a.domesticJet !== '—' ? `<span class="gav-badge-c919">${esc(a.domesticJet)}</span>` : '—'}</td>
                    <td style="font-size:11px;color:var(--ink-secondary);">${esc(a.hubs.join('/'))} · ${esc(a.intlStrength || a.note)}</td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
        <div class="gav-insight-grid">
          <div class="gav-insight-card">
            <h4>C919 与三大航战略分工</h4>
            东航（MU）作为全球首发运营商率先建立上海—京/蓉/广等快线；国航（CA）与南航（CZ）陆续规模接收，开启中国民航干线多源化周期。
          </div>
          <div class="gav-insight-card">
            <h4>春秋 / 吉祥 / 厦航差异化样板</h4>
            春秋航空（9C）以 90%+ 高客座率跑赢行业周期；吉祥航空（HO）率先以民营身份规模执飞欧澳宽体线；厦航（MF）稳居内地精细化运营标杆。
          </div>
          <div class="gav-insight-card">
            <h4>鄂州花湖与跨境空运跃迁</h4>
            顺丰航空（O3）打造亚洲首个专业货运轴辐枢纽鄂州花湖，叠加中货航（CK）、国泰货运与华航全货机，撑起中国电子与电商全球出海动脉。
          </div>
        </div>
      </div>
    `;
  }

  // ===== Sub-View 3: Personal Flight Data Import & AI Production Studio =====
  function renderMyFlightsView() {
    const imp = getImp();
    if (!imp) return '<div class="gav-panel">飞行导入引擎加载中...</div>';
    const flights = state.userFlights.length ? state.userFlights : [];
    const stats = imp.computeFlightStats(flights, state.userYear);
    const customApMap = new Map(Object.entries(imp.getAirportIndex()));
    const visitedCodes = new Set();
    stats.flights.forEach((f) => { visitedCodes.add(f.from); visitedCodes.add(f.to); });
    const visitedAirports = Array.from(visitedCodes).map((c) => customApMap.get(c)).filter(Boolean);
    const routeObjs = stats.flights.map((f) => ({ from: f.from, to: f.to, category: f.km >= 8000 ? 'ultra_long' : 'trunk' }));

    const mapSvg = buildWorldMapSvg({
      projection: 'china',
      routes: routeObjs,
      airports: visitedAirports,
      customApMap,
      routeColor: '#F0C46B',
      routeAlpha: 0.78,
      labelAll: visitedAirports.length <= 20
    });

    const prompts = imp.buildAiProductionPrompts(stats, state.aiPlatform, state.aiStyle);
    const curPromptText = state.aiPromptTab === 'video' ? prompts.videoStoryboard
      : state.aiPromptTab === 'social' ? prompts.socialCopy
      : prompts.imagePrompt;

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">我的飞行足迹 · 多格式导入与专属航线海报/AI视频工坊</h3>
          <div class="gav-actions">
            <button type="button" class="gav-btn" id="gav-uf-demo">加载示例飞行数据</button>
            <button type="button" class="gav-btn" id="gav-uf-tpl">下载 CSV 模板</button>
            <button type="button" class="gav-btn" id="gav-uf-clear">清空</button>
          </div>
        </div>

        <div class="gav-import-grid">
          <div class="gav-dropzone" id="gav-uf-dropzone">
            <strong style="font-size:13px;">上传 Excel / CSV / TSV 表格，或各种格式飞行截图</strong>
            <div style="font-size:11.5px;color:var(--ink-secondary);">支持 .xlsx / .csv / .tsv / .json / .txt 及 PNG / JPG / WEBP / HEIC 图片预览（拖拽或直接粘贴 Ctrl+V）</div>
            <div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:4px;">
              <label class="gav-btn gav-btn-primary" style="cursor:pointer;">选择表格/文本<input id="gav-uf-file" type="file" accept=".xlsx,.xls,.csv,.tsv,.json,.txt" style="display:none;" /></label>
              <label class="gav-btn" style="cursor:pointer;">上传飞行截图<input id="gav-uf-img" type="file" accept="image/*" multiple style="display:none;" /></label>
              <button type="button" class="gav-btn" id="gav-uf-copy-ocr">复制截图识别 Prompt</button>
            </div>
            ${state.importImages.length ? `
              <div class="gav-img-thumbs" style="justify-content:center;margin-top:6px;">
                ${state.importImages.map((im, i) => `
                  <div class="gav-img-thumb" title="${esc(im.name)}">
                    <img src="${im.url}" alt="${esc(im.name)}" />
                    <button type="button" data-gav-rm-img="${i}">×</button>
                  </div>
                `).join('')}
              </div>
              <div style="font-size:10.5px;color:var(--ink-secondary);">提示：浏览器无离线中文 OCR；点上方「复制截图识别 Prompt」发给 ChatGPT / Gemini / Claude 上传截图，再把返回的 CSV 粘贴到右侧即可秒级成图。</div>
            ` : ''}
            ${state.importMsg ? `<div style="font-size:11.5px;color:#2CA58D;font-weight:600;">${esc(state.importMsg)}</div>` : ''}
          </div>

          <div style="display:flex;flex-direction:column;gap:6px;">
            <label style="font-size:11.5px;font-weight:700;">粘贴表格 / CSV / JSON / 航段文本（例：2026-01-14,PVG,HND,MU537 或 上海→东京）</label>
            <textarea id="gav-uf-textarea" class="gav-textarea" rows="4" placeholder="支持粘贴航旅纵横/飞常准/Excel 复制内容，或 AI 从截图识别出的 CSV/JSON...">${esc(state.importText)}</textarea>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="gav-btn gav-btn-primary" id="gav-uf-parse-replace">解析并覆盖当前记录</button>
              <button type="button" class="gav-btn" id="gav-uf-parse-append">解析并追加合并</button>
            </div>
          </div>
        </div>

        <div class="gav-panel-head" style="padding-top:4px;border-top:1px solid var(--border-hairline);">
          <div class="gav-chips">
            <strong style="font-size:12px;">统计周期：</strong>
            <button type="button" class="gav-chip ${state.userYear === 'all' ? 'active' : ''}" data-gav-uf-year="all">全部历史 (${flights.length})</button>
            ${stats.availableYears.map((yr) => `<button type="button" class="gav-chip ${state.userYear === yr ? 'active' : ''}" data-gav-uf-year="${yr}">${yr} 年度</button>`).join('')}
          </div>
          <div class="gav-actions">
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="my_flights" data-gav-poster-mode-style="atlas_archival">生成静态航线海报</button>
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="my_flights" data-gav-poster-mode-style="layered_relief">生成动态航线视频 / GIF</button>
          </div>
        </div>

        <div class="gav-kpi-grid">
          <div class="gav-kpi"><span class="gav-kpi-label">总航次</span><strong class="gav-kpi-value">${stats.count}</strong><span class="gav-kpi-sub">${esc(stats.yearLabel)}</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">累计飞行里程</span><strong class="gav-kpi-value">${fmtNum(stats.totalKm, 0)}</strong><span class="gav-kpi-sub">约绕地球 ${stats.earthLaps} 圈</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">累计在空时长</span><strong class="gav-kpi-value">${stats.totalHr}h</strong><span class="gav-kpi-sub">含急流修正估算</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">打卡机场 / 城 / 国</span><strong class="gav-kpi-value">${stats.airportsCount}</strong><span class="gav-kpi-sub">${stats.citiesCount} 城 · ${stats.countriesCount} 国</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">最远单程</span><strong class="gav-kpi-value" style="font-size:15px;">${stats.longest ? `${stats.longest.from}→${stats.longest.to}` : '—'}</strong><span class="gav-kpi-sub">${stats.longest ? fmtNum(stats.longest.km, 0) + ' km' : '请导入数据'}</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">专属飞行人格</span><strong class="gav-kpi-value" style="font-size:16px;color:var(--accent-gold);">${esc(stats.persona)}</strong><span class="gav-kpi-sub">CO₂ 估算 ${fmtNum(stats.totalCo2Kg, 0)} kg</span></div>
        </div>

        <div class="gav-atlas-grid">
          <div class="gav-map-shell">
            ${mapSvg}
            <div class="gav-map-controls">
              <span>${stats.flights.length ? `以中国 105°E 为中心 · 渲染 ${stats.flights.length} 段个人真实航迹` : '点击上方「加载示例飞行数据」或导入你的航班立即成图'}</span>
              <span>最常飞：${stats.topRoute ? `${stats.topRoute.pair} (${stats.topRoute.count}次)` : '—'} · 常用航司：${stats.topAirline ? stats.topAirline.code : '—'}</span>
            </div>
          </div>
          <div class="gav-detail-card" style="max-height:420px;overflow-y:auto;">
            <div style="display:flex;justify-content:space-between;align-items:center;">
              <strong style="font-size:13px;">航段明细校对（${stats.flights.length} 条）</strong>
              <span style="font-size:10.5px;color:var(--ink-secondary);">点击 × 删除单条</span>
            </div>
            ${stats.flights.length ? stats.flights.map((f, idx) => `
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:11.5px;padding:4px 6px;background:var(--bg-card);border:1px solid var(--border-hairline);border-radius:4px;">
                <div>
                  <strong>${esc(f.from)} → ${esc(f.to)}</strong>
                  <span style="color:var(--ink-secondary);margin-left:5px;">${esc(f.date || '无日期')} ${esc(f.flightNo || '')}</span>
                  <div style="font-size:10.5px;color:var(--ink-secondary);">${esc(f.fromAp.cityZh)} → ${esc(f.toAp.cityZh)} · ${fmtNum(f.km, 0)} km</div>
                </div>
                <button type="button" class="gav-btn" style="padding:2px 7px;" data-gav-rm-flight="${idx}">×</button>
              </div>
            `).join('') : '<div style="font-size:12px;color:var(--ink-secondary);padding:16px 0;text-align:center;">暂无飞行记录，支持导入 Excel / CSV 或一键加载示例体验。</div>'}
          </div>
        </div>

        <div class="gav-panel-head" style="padding-top:8px;border-top:1px solid var(--border-hairline);">
          <h3 class="gav-panel-title">多平台 AI 视频与生图制作指令生成器（朋友圈 / 社媒分享）</h3>
          <div class="gav-actions">
            <select id="gav-ai-platform" class="gav-select">
              ${imp.AI_PLATFORMS.map((p) => `<option value="${p.id}" ${state.aiPlatform === p.id ? 'selected' : ''}>${esc(p.zh)}</option>`).join('')}
            </select>
            <select id="gav-ai-style" class="gav-select">
              ${imp.AI_STYLES.map((s) => `<option value="${s.id}" ${state.aiStyle === s.id ? 'selected' : ''}>风格：${esc(s.zh)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="gav-chips">
          <button type="button" class="gav-chip ${state.aiPromptTab === 'image' ? 'active' : ''}" data-gav-ai-tab="image">海报错峰生图 Prompt</button>
          <button type="button" class="gav-chip ${state.aiPromptTab === 'video' ? 'active' : ''}" data-gav-ai-tab="video">12s 飞行视频分镜 Prompt</button>
          <button type="button" class="gav-chip ${state.aiPromptTab === 'social' ? 'active' : ''}" data-gav-ai-tab="social">朋友圈 / 小绿书配文</button>
        </div>
        <div class="gav-prompt-box">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:11.5px;color:var(--accent-gold);">${esc((imp.AI_PLATFORMS.find((p) => p.id === state.aiPlatform) || {}).zh)} · ${esc((imp.AI_STYLES.find((s) => s.id === state.aiStyle) || {}).zh)} · ${esc(stats.yearLabel)}</strong>
            <button type="button" class="gav-btn gav-btn-primary" id="gav-ai-copy">一键复制当前指令</button>
          </div>
          <pre id="gav-ai-prompt-pre">${esc(curPromptText)}</pre>
        </div>
      </div>
    `;
  }

  // ===== Sub-View 4–8 (Airports / Airlines / Lab / Aircraft / Cargo) =====
  function renderAirportsView() {
    const q = state.apQuery.trim().toLowerCase();
    let list = state.airports.slice();
    if (state.apRegion !== 'all') list = list.filter((a) => a.region === state.apRegion);
    if (state.apCitySys !== 'all') list = list.filter((a) => a.citySystemId === state.apCitySys);
    if (q) {
      list = list.filter((a) => a.code.toLowerCase().includes(q) || a.icao.toLowerCase().includes(q) || a.zh.toLowerCase().includes(q) || a.en.toLowerCase().includes(q) || a.cityZh.toLowerCase().includes(q) || a.country.toLowerCase().includes(q));
    }
    list.sort((a, b) => (Number(b.stats[state.apSort]) || 0) - (Number(a.stats[state.apSort]) || 0));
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
              <tbody>${list.map((a, idx) => `<tr class="${state.selectedAirport === a.code ? 'selected' : ''}" data-gav-select-ap="${esc(a.code)}"><td>${idx + 1}</td><td><strong>${esc(a.code)}</strong></td><td><strong>${esc(a.zh)}</strong><div style="font-size:10.5px;color:var(--ink-secondary);">${esc(a.country)} · ${esc(a.cityZh)}</div></td><td>${fmtNum(a.stats.passengersM)}M</td><td>${fmtNum(a.stats.cargoKt, 0)}</td><td>${fmtNum(a.stats.intlSharePct, 0)}%</td><td>${a.stats.runways}条 / ${fmtNum(a.stats.longestRunwayM, 0)}m</td><td>${esc(a.hubFor.slice(0, 3).join('/'))}</td></tr>`).join('')}</tbody>
            </table>
          </div>
          ${cur ? `
            <div class="gav-detail-card">
              <div class="gav-detail-code">${esc(cur.code)} · ${esc(cur.icao)} · 海拔 ${cur.elevM}m</div>
              <div><div style="font-size:15.5px;font-weight:800;">${esc(cur.zh)}</div><div style="font-size:11.5px;color:var(--ink-secondary);">${esc(cur.en)} · ${esc(cur.tz)}</div></div>
              <div class="gav-detail-stats">
                <div class="gav-mini-stat"><span>年客运量</span><strong>${fmtNum(cur.stats.passengersM)}M</strong></div>
                <div class="gav-mini-stat"><span>年货运量</span><strong>${fmtNum(cur.stats.cargoKt, 0)}kt</strong></div>
                <div class="gav-mini-stat"><span>起降架次</span><strong>${fmtNum(cur.stats.movementsK, 0)}k</strong></div>
                <div class="gav-mini-stat"><span>航站楼</span><strong>${cur.stats.terminals} 座</strong></div>
              </div>
              <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.55;">${esc(cur.roleNote)}</div>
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
    if (q) list = list.filter((a) => a.code.toLowerCase().includes(q) || a.zh.toLowerCase().includes(q) || a.en.toLowerCase().includes(q) || a.country.toLowerCase().includes(q) || a.flagship.toLowerCase().includes(q));
    list.sort((a, b) => (Number(b[state.alSort]) || 0) - (Number(a[state.alSort]) || 0));
    const cur = getAirline(state.selectedAirline) || list[0] || state.airlines[0];

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">全球三大航空联盟与 ${state.airlines.length} 大主力航空公司</h3>
          <div class="gav-pk-bar">
            <span>航司 PK：<strong>${esc(state.pkAirlineA)}</strong> vs <strong>${esc(state.pkAirlineB)}</strong></span>
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="aviation_pk" data-gav-pk-kind="airline">生成 PK 战报海报</button>
          </div>
        </div>
        <div class="gav-alliance-grid">
          ${state.alliances.map((al) => {
            const cnt = state.airlines.filter((x) => x.alliance === al.id).length;
            const fl = state.airlines.filter((x) => x.alliance === al.id).reduce((s, x) => s + (x.fleetTotal || 0), 0);
            return `<div class="gav-alliance-card ${state.alAlliance === al.id ? 'active' : ''}" style="border-top-color:${al.color}" data-gav-alliance="${al.id}"><div style="display:flex;justify-content:space-between;"><strong style="font-size:13px;">${esc(al.zh)}</strong><span style="font-size:11px;color:var(--ink-secondary);">${cnt} 家</span></div><div style="font-size:11px;color:var(--ink-secondary);margin:4px 0;">样本机队 <strong>${fl.toLocaleString('en-US')}</strong> 架</div><div style="font-size:11px;color:var(--ink-secondary);line-height:1.4;">${esc(al.desc)}</div></div>`;
          }).join('')}
        </div>
        <div class="gav-filter-bar">
          <input id="gav-al-search" type="text" class="gav-input" value="${esc(state.alQuery)}" placeholder="搜索航司 / 国家 / 旗舰机型..." />
          <select id="gav-al-model" class="gav-select"><option value="all" ${state.alModel === 'all' ? 'selected' : ''}>全部模式</option><option value="FSC" ${state.alModel === 'FSC' ? 'selected' : ''}>FSC</option><option value="LCC" ${state.alModel === 'LCC' ? 'selected' : ''}>LCC</option><option value="CARGO" ${state.alModel === 'CARGO' ? 'selected' : ''}>CARGO</option></select>
          <select id="gav-al-sort" class="gav-select"><option value="fleetTotal" ${state.alSort === 'fleetTotal' ? 'selected' : ''}>按机队规模</option><option value="revUsdB" ${state.alSort === 'revUsdB' ? 'selected' : ''}>按营收</option><option value="annualPaxM" ${state.alSort === 'annualPaxM' ? 'selected' : ''}>按客运量</option><option value="widebodyPct" ${state.alSort === 'widebodyPct' ? 'selected' : ''}>按宽体%</option></select>
        </div>
        <div class="gav-split-2">
          <div class="gav-table-wrap">
            <table class="gav-table">
              <thead><tr><th>代码</th><th>航司</th><th>模式</th><th>机队</th><th>宽体%</th><th>客运(M)</th><th>营收($B)</th><th>通航国</th></tr></thead>
              <tbody>${list.map((a) => `<tr class="${state.selectedAirline === a.code ? 'selected' : ''}" data-gav-select-al="${esc(a.code)}"><td><strong>${esc(a.code)}</strong></td><td><strong>${esc(a.zh)}</strong><div style="font-size:10.5px;color:var(--ink-secondary);">${esc(a.country)}</div></td><td><span class="gav-tag">${esc(a.model)}</span></td><td>${a.fleetTotal}</td><td>${a.widebodyPct}%</td><td>${a.annualPaxM || '—'}</td><td>${a.revUsdB ? '$' + fmtNum(a.revUsdB, 1) : '—'}</td><td>${a.destCountries}</td></tr>`).join('')}</tbody>
            </table>
          </div>
          ${cur ? `
            <div class="gav-detail-card">
              <div class="gav-detail-code">${esc(cur.code)} · ${esc(cur.icao)} · ${cur.founded}</div>
              <div style="font-size:15.5px;font-weight:800;">${esc(cur.zh)}</div>
              <div class="gav-detail-stats">
                <div class="gav-mini-stat"><span>总机队 / 机龄</span><strong>${cur.fleetTotal} / ${cur.avgAgeYr}年</strong></div>
                <div class="gav-mini-stat"><span>宽体机占比</span><strong>${cur.widebodyPct}%</strong></div>
                <div class="gav-mini-stat"><span>客座率 PLF</span><strong>${cur.plfPct ? cur.plfPct + '%' : '货运'}</strong></div>
                <div class="gav-mini-stat"><span>全货机数量</span><strong>${cur.cargoCount} 架</strong></div>
              </div>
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
    const metrics = geo && fromAp && toAp ? geo.estimateFlightMetrics(fromAp.lon, fromAp.lat, toAp.lon, toAp.lat, { cabin: state.labCabin }) : null;
    const matchingAircraft = metrics ? state.aircraft.filter((ac) => ac.body !== 'freighter' && ac.rangeKm >= metrics.actualEstKm).sort((a, b) => a.rangeKm - b.rangeKm).slice(0, 5) : [];
    const oneStops = fromAp && toAp ? computeOneStopSuggestions(fromAp.code, toAp.code) : [];
    const options = state.airports.map((a) => `<option value="${esc(a.code)}">${esc(a.code)} · ${esc(a.cityZh)}</option>`).join('');
    const presets = [['PVG','LAX'], ['PEK','JFK'], ['SIN','JFK'], ['CAN','SYD'], ['HEL','HND'], ['PER','LHR'], ['HKG','ANC']];
    const mapSvg = buildWorldMapSvg({ projection: state.labProjection, routes: [], airports: [fromAp, toAp].filter(Boolean), labPair: { from: fromAp, to: toAp }, showStraightLine: state.showStraightDemo });

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">大圆航程与飞行力学实验室（默认中国中心视角）</h3>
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
            ${mapSvg}
            <div class="gav-map-controls">
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <button type="button" class="gav-chip ${state.labProjection === 'china' ? 'active' : ''}" data-gav-lab-proj="china">中国中心 105°E</button>
                <button type="button" class="gav-chip ${state.labProjection === 'polar' ? 'active' : ''}" data-gav-lab-proj="polar">北极极地视角</button>
                <button type="button" class="gav-chip ${state.showStraightDemo ? 'active' : ''}" data-gav-toggle-straight="1">对比平面直线错觉</button>
              </div>
              <span>金线：大圆最短路径</span>
            </div>
          </div>
          <div class="gav-detail-card">
            ${metrics ? `
              <div class="gav-detail-code">${esc(fromAp.code)} → ${esc(toAp.code)} · ${esc(getBandLabel(metrics.bandId))}</div>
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
                ${oneStops.map((s) => `<div style="display:flex;justify-content:space-between;font-size:11.5px;padding:4px 6px;background:var(--bg-card);border:1px solid var(--border-hairline);border-radius:3px;"><span>经 <strong>${esc(s.hub.code)}</strong> ${esc(s.hub.cityZh)}</span><span>${fmtNum(s.totalKm, 0)} km (+${s.detourPct}%)</span></div>`).join('')}
              </div>
            ` : ''}
          </div>
        </div>
      </div>
    `;
  }

  function renderAircraftView() {
    const list = state.acBody === 'all' ? state.aircraft : state.aircraft.filter((a) => a.body === state.acBody);
    const cur = getAircraft(state.selectedAircraft) || list[0] || state.aircraft[0];
    const W = 720, H = 310, padL = 56, padR = 54, padT = 22, padB = 42;
    const xOf = (r) => padL + (r / 19000) * (W - padL - padR);
    const yOf = (s) => H - padB - ((s || 40) / 580) * (H - padT - padB);
    const bodyColors = { widebody: '#E6B85C', narrowbody: '#4CC9F0', regional: '#80ED99', freighter: '#FF7B54' };

    return `
      <div class="gav-panel">
        <div class="gav-panel-head">
          <h3 class="gav-panel-title">全球主力机型谱系（含商飞 C919 · 航程 × 座级矩阵）</h3>
          <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="aircraft_matrix">生成机型对比图鉴海报</button>
        </div>
        <div class="gav-chips">${BODY_TYPES.map((b) => `<button type="button" class="gav-chip ${state.acBody === b.id ? 'active' : ''}" data-gav-body="${b.id}">${b.zh}</button>`).join('')}</div>
        <div class="gav-split-2">
          <div class="gav-scatter-shell">
            <svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
              ${[4000, 8000, 12000, 16000].map((v) => `<line x1="${xOf(v)}" y1="${padT}" x2="${xOf(v)}" y2="${H - padB}" stroke="var(--border-hairline)" stroke-dasharray="3,3"/><text x="${xOf(v)}" y="${H - padB + 16}" text-anchor="middle" font-size="10" fill="var(--ink-secondary)">${v / 1000}k km</text>`).join('')}
              ${[0, 150, 300, 450].map((v) => `<line x1="${padL}" y1="${yOf(v)}" x2="${W - padR}" y2="${yOf(v)}" stroke="var(--border-hairline)" stroke-dasharray="3,3"/><text x="${padL - 8}" y="${yOf(v) + 3}" text-anchor="end" font-size="10" fill="var(--ink-secondary)">${v === 0 ? '货机' : v + '座'}</text>`).join('')}
              ${list.map((ac) => {
                const cx = xOf(ac.rangeKm), cy = yOf(ac.seatsTypical);
                const anchor = cx > W - 125 ? 'end' : 'start';
                const tx = anchor === 'end' ? cx - 8 : cx + 8;
                const active = cur && cur.id === ac.id;
                return `<g data-gav-select-ac="${esc(ac.id)}" style="cursor:pointer;"><circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${active ? 7.5 : 5}" fill="${bodyColors[ac.body]}" stroke="${active ? '#FFF' : '#0a111a'}" stroke-width="${active ? 2 : 1}"/><text x="${tx.toFixed(1)}" y="${(cy + 3).toFixed(1)}" text-anchor="${anchor}" font-size="9" fill="var(--ink-primary)" font-weight="${active ? '800' : '500'}">${esc(ac.en.replace('Boeing ', 'B').replace('Airbus ', 'A').replace('COMAC ', '').replace('Embraer ', ''))}</text></g>`;
              }).join('')}
            </svg>
          </div>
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
              <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.5;">${esc(cur.note)}</div>
            </div>
          ` : ''}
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
            ${cargoTop.map((a, i) => `<div class="gav-bar-row"><span>#${i + 1} ${esc(a.code)}</span><strong>${esc(a.cityZh)}</strong><div class="gav-bar-bg"><div class="gav-bar-fill" style="width:${((a.stats.cargoKt / maxCargo) * 100).toFixed(1)}%;background:${a.tags.includes('cargo-king') ? '#2CA58D' : '#E6B85C'};"></div></div><span style="text-align:right;">${fmtNum(a.stats.cargoKt, 0)} kt</span></div>`).join('')}
          </div>
          <div class="gav-detail-card">
            <div style="display:flex;justify-content:space-between;"><strong style="font-size:13px;">4 大敏感空域态势</strong><span class="gav-tag">${airspaceInfo.live ? 'OpenSky 实时' : '基线监测'}</span></div>
            <div class="gav-airspace-grid">${airspaceInfo.zones.map((z) => `<div class="gav-airspace-item"><div style="display:flex;justify-content:space-between;font-weight:700;margin-bottom:3px;"><span>${esc(z.name)}</span><span style="color:#FF7B54;">${esc(z.level)}</span></div><div style="color:var(--ink-secondary);line-height:1.4;">${esc(z.impact)}</div></div>`).join('')}</div>
          </div>
        </div>
        <div class="gav-table-wrap">
          <table class="gav-table">
            <thead><tr><th>典型绕飞/监测航线</th><th>大圆最短</th><th>修正估算</th><th>系数</th><th>去/返参考耗时</th><th>说明</th></tr></thead>
            <tbody>${detourRoutes.map((r) => `<tr data-gav-preset="${esc(r.from)}:${esc(r.to)}"><td><strong>${esc(r.from)} → ${esc(r.to)}</strong></td><td>${fmtNum(r.greatCircleKm, 0)} km</td><td>${fmtNum(r.actualEstKm, 0)} km</td><td><strong style="color:#FF7B54;">×${r.routingFactor}</strong></td><td>${fmtHrMin(r.outboundHr)} / ${fmtHrMin(r.returnHr)}</td><td>${esc(r.note)}</td></tr>`).join('')}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function render() {
    const el = document.getElementById(ROOT_ID);
    if (!el) return;
    if (state.loading) { el.innerHTML = '<div class="gav-panel"><div style="padding:28px;text-align:center;color:var(--ink-secondary);">正在加载全球航线与航空全景数据...</div></div>'; return; }
    if (state.error) { el.innerHTML = `<div class="gav-panel"><div style="padding:24px;color:#FF595E;">加载失败：${esc(state.error)}</div></div>`; return; }
    if (!state.loaded) return;

    const longest = state.routes.reduce((best, r) => (!best || r.greatCircleKm > best.greatCircleKm ? r : best), null);
    const tabs = [
      { id: 'atlas',       zh: '中国中心航线图' },
      { id: 'cn_carriers', zh: '中国航司专栏' },
      { id: 'my_flights',  zh: '我的飞行足迹' },
      { id: 'airports',    zh: `机场枢纽 (${state.airports.length})` },
      { id: 'airlines',    zh: `全球航司 (${state.airlines.length})` },
      { id: 'lab',         zh: '航程实验室' },
      { id: 'aircraft',    zh: `机型谱系 (${state.aircraft.length})` },
      { id: 'cargo',       zh: '货运与空域' }
    ];

    let bodyHtml = '';
    if (state.activeTab === 'atlas') bodyHtml = renderAtlasView();
    else if (state.activeTab === 'cn_carriers') bodyHtml = renderCnCarriersView();
    else if (state.activeTab === 'my_flights') bodyHtml = renderMyFlightsView();
    else if (state.activeTab === 'airports') bodyHtml = renderAirportsView();
    else if (state.activeTab === 'airlines') bodyHtml = renderAirlinesView();
    else if (state.activeTab === 'lab') bodyHtml = renderLabView();
    else if (state.activeTab === 'aircraft') bodyHtml = renderAircraftView();
    else if (state.activeTab === 'cargo') bodyHtml = renderCargoView();

    el.innerHTML = `
      <div class="gav-root">
        <div class="gav-toolbar">
          <div class="gav-tabs">${tabs.map((t) => `<button type="button" class="gav-tab ${state.activeTab === t.id ? 'active' : ''}" data-gav-tab="${t.id}">${t.zh}</button>`).join('')}</div>
          <div class="gav-actions">
            <button type="button" class="gav-btn" data-gav-poster-style="layered_relief">层叠浮雕动态图</button>
            <button type="button" class="gav-btn gav-btn-primary" data-gav-poster="route_atlas">海报工坊 / 导出</button>
          </div>
        </div>
        <div class="gav-kpi-grid">
          <div class="gav-kpi"><span class="gav-kpi-label">全球核心枢纽</span><strong class="gav-kpi-value">${state.airports.length}</strong><span class="gav-kpi-sub">六大洲多机场群</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">全球/中国航司</span><strong class="gav-kpi-value">${state.airlines.length}</strong><span class="gav-kpi-sub">含中国专栏 ${state.airlines.filter((a) => a.cnGroup).length} 家</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">精选代表航线</span><strong class="gav-kpi-value">${state.routes.length}</strong><span class="gav-kpi-sub">中国 105°E 居中</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">主力机型谱系</span><strong class="gav-kpi-value">${state.aircraft.length}</strong><span class="gav-kpi-sub">含商飞 C919</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">最长直飞基准</span><strong class="gav-kpi-value">${longest ? fmtNum(longest.greatCircleKm, 0) : '—'}<small style="font-size:11px;font-weight:500;">km</small></strong><span class="gav-kpi-sub">${longest ? `${longest.from}↔${longest.to}` : ''}</span></div>
          <div class="gav-kpi"><span class="gav-kpi-label">个人飞行记录</span><strong class="gav-kpi-value">${state.userFlights.length}</strong><span class="gav-kpi-sub">支持表格/图片导入</span></div>
        </div>
        ${bodyHtml}
        <div class="gav-note-footer"><strong>数据口径说明：</strong>${esc(state.meta?.noteZh || '基线参考 ACI World / OAG / IATA / 航司年报；航程按球面大圆实算。')}</div>
      </div>
    `;

    const selFrom = document.getElementById('gav-lab-from'); if (selFrom) selFrom.value = state.labFrom;
    const selTo = document.getElementById('gav-lab-to'); if (selTo) selTo.value = state.labTo;
  }

  function applyImportedFlights(res, append) {
    const imp = getImp();
    if (!res || !res.flights) return;
    if (res.flights.length) {
      state.userFlights = append ? state.userFlights.concat(res.flights) : res.flights.slice();
      if (imp) imp.saveStoredFlights(state.userFlights);
      state.importMsg = `成功导入 ${res.flights.length} 段航程${res.warnings && res.warnings.length ? `（跳过 ${res.warnings.length} 行）` : ''}`;
    } else {
      state.importMsg = (res.warnings && res.warnings[0]) || '未识别到有效航段，请检查格式';
    }
    render();
  }

  function bindEvents() {
    if (initBound) return;
    initBound = true;

    document.addEventListener('click', (e) => {
      const rootEl = document.getElementById(ROOT_ID);
      if (!rootEl || !rootEl.contains(e.target)) return;
      const imp = getImp();

      const tabBtn = e.target.closest('[data-gav-tab]');
      if (tabBtn) { state.activeTab = tabBtn.dataset.gavTab; render(); return; }
      const projBtn = e.target.closest('[data-gav-proj]');
      if (projBtn) { state.projection = projBtn.dataset.gavProj; render(); return; }
      const labProjBtn = e.target.closest('[data-gav-lab-proj]');
      if (labProjBtn) { state.labProjection = labProjBtn.dataset.gavLabProj; render(); return; }
      const catBtn = e.target.closest('[data-gav-cat]');
      if (catBtn) { state.routeCategory = catBtn.dataset.gavCat; render(); return; }
      const cnBtn = e.target.closest('[data-gav-cn-camp]');
      if (cnBtn) { state.cnCamp = cnBtn.dataset.gavCnCamp; render(); return; }
      if (e.target.closest('[data-gav-toggle-airspace]')) { state.showAirspace = !state.showAirspace; render(); return; }
      if (e.target.closest('[data-gav-toggle-straight]')) { state.showStraightDemo = !state.showStraightDemo; render(); return; }
      if (e.target.closest('[data-gav-clear-ap]')) { state.selectedAirport = null; render(); return; }
      const apNode = e.target.closest('[data-ap]');
      if (apNode) { state.selectedAirport = apNode.getAttribute('data-ap'); render(); return; }
      const selApRow = e.target.closest('[data-gav-select-ap]');
      if (selApRow) { state.selectedAirport = selApRow.dataset.gavSelectAp; render(); return; }
      const selAlRow = e.target.closest('[data-gav-select-al]');
      if (selAlRow) { state.selectedAirline = selAlRow.dataset.gavSelectAl; render(); return; }
      const selAcRow = e.target.closest('[data-gav-select-ac]');
      if (selAcRow) { state.selectedAircraft = selAcRow.dataset.gavSelectAc; render(); return; }
      const alCard = e.target.closest('[data-gav-alliance]');
      if (alCard) { state.alAlliance = state.alAlliance === alCard.dataset.gavAlliance ? 'all' : alCard.dataset.gavAlliance; render(); return; }
      const bodyBtn = e.target.closest('[data-gav-body]');
      if (bodyBtn) { state.acBody = bodyBtn.dataset.gavBody; render(); return; }
      const labFromBtn = e.target.closest('[data-gav-lab-from]');
      if (labFromBtn) { state.labFrom = labFromBtn.dataset.gavLabFrom; if (state.labFrom === state.labTo) state.labTo = 'LAX'; state.activeTab = 'lab'; render(); return; }
      const presetBtn = e.target.closest('[data-gav-preset]');
      if (presetBtn) { const [f, t] = presetBtn.dataset.gavPreset.split(':'); if (f && t) { state.labFrom = f; state.labTo = t; state.activeTab = 'lab'; render(); } return; }
      if (e.target.closest('#gav-lab-swap')) { const tmp = state.labFrom; state.labFrom = state.labTo; state.labTo = tmp; render(); return; }
      const pkBtn = e.target.closest('[data-gav-set-pk]');
      if (pkBtn) { const [slot, val] = pkBtn.dataset.gavSetPk.split(':'); if (slot === 'apA') state.pkAirportA = val; if (slot === 'apB') state.pkAirportB = val; if (slot === 'alA') state.pkAirlineA = val; if (slot === 'alB') state.pkAirlineB = val; render(); return; }
      const jumpBtn = e.target.closest('[data-gav-jump]');
      if (jumpBtn) { jumpToSection(jumpBtn.dataset.gavJump); return; }

      // Personal flight actions
      if (e.target.id === 'gav-uf-demo' && imp) {
        state.userFlights = imp.DEMO_FLIGHTS.slice();
        state.userYear = 'all';
        imp.saveStoredFlights(state.userFlights);
        state.importMsg = `已加载 ${state.userFlights.length} 段 2025–2026 示例航程`;
        render(); return;
      }
      if (e.target.id === 'gav-uf-tpl' && imp) { imp.downloadCsvTemplate(); return; }
      if (e.target.id === 'gav-uf-clear' && imp) {
        state.userFlights = []; state.userYear = 'all'; state.importMsg = '已清空飞行记录';
        imp.saveStoredFlights([]); render(); return;
      }
      if (e.target.id === 'gav-uf-copy-ocr' && imp) { copyText(imp.buildImageOcrPrompt(), '截图识别 Prompt'); return; }
      if (e.target.id === 'gav-uf-parse-replace' && imp) {
        const ta = document.getElementById('gav-uf-textarea');
        state.importText = ta ? ta.value : state.importText;
        applyImportedFlights(imp.parseFlightsFromText(state.importText), false); return;
      }
      if (e.target.id === 'gav-uf-parse-append' && imp) {
        const ta = document.getElementById('gav-uf-textarea');
        state.importText = ta ? ta.value : state.importText;
        applyImportedFlights(imp.parseFlightsFromText(state.importText), true); return;
      }
      const yrBtn = e.target.closest('[data-gav-uf-year]');
      if (yrBtn) { state.userYear = yrBtn.dataset.gavUfYear; render(); return; }
      const rmImg = e.target.closest('[data-gav-rm-img]');
      if (rmImg) { state.importImages.splice(parseInt(rmImg.dataset.gavRmImg, 10), 1); render(); return; }
      const rmFl = e.target.closest('[data-gav-rm-flight]');
      if (rmFl && imp) {
        const st = imp.computeFlightStats(state.userFlights, state.userYear);
        const target = st.flights[parseInt(rmFl.dataset.gavRmFlight, 10)];
        if (target) {
          const idx = state.userFlights.findIndex((x) => x.date === target.date && x.from === target.from && x.to === target.to && x.flightNo === target.flightNo);
          if (idx >= 0) { state.userFlights.splice(idx, 1); imp.saveStoredFlights(state.userFlights); render(); }
        }
        return;
      }
      const aiTab = e.target.closest('[data-gav-ai-tab]');
      if (aiTab) { state.aiPromptTab = aiTab.dataset.gavAiTab; render(); return; }
      if (e.target.id === 'gav-ai-copy') {
        const pre = document.getElementById('gav-ai-prompt-pre');
        if (pre) copyText(pre.textContent, 'AI 制作指令');
        return;
      }

      const stylePoster = e.target.closest('[data-gav-poster-style]');
      if (stylePoster) { openPoster({ layout: 'route_atlas', style: stylePoster.dataset.gavPosterStyle }); return; }

      const posterBtn = e.target.closest('[data-gav-poster]');
      if (posterBtn) {
        const layout = posterBtn.dataset.gavPoster;
        const code = posterBtn.dataset.gavCode || '';
        const pkKind = posterBtn.dataset.gavPkKind || 'airport';
        const modeStyle = posterBtn.dataset.gavPosterModeStyle || '';
        openPoster({
          layout,
          style: modeStyle || undefined,
          airportCode: layout === 'airport_dossier' ? (code || state.selectedAirport || 'PVG') : (state.selectedAirport || 'PVG'),
          airlineCode: layout === 'airline_dossier' ? (code || state.selectedAirline || 'MU') : (state.selectedAirline || 'MU'),
          pkKind,
          pkA: pkKind === 'airline' ? state.pkAirlineA : state.pkAirportA,
          pkB: pkKind === 'airline' ? state.pkAirlineB : state.pkAirportB,
          labFrom: state.labFrom,
          labTo: state.labTo,
          labCabin: state.labCabin,
          userYear: state.userYear
        });
      }
    });

    document.addEventListener('change', async (e) => {
      const rootEl = document.getElementById(ROOT_ID);
      if (!rootEl || !rootEl.contains(e.target)) return;
      const imp = getImp();
      const id = e.target.id;

      if (id === 'gav-uf-file' && e.target.files && e.target.files[0] && imp) {
        try {
          const res = await imp.importTableFile(e.target.files[0]);
          applyImportedFlights(res, false);
        } catch (err) {
          state.importMsg = `表格读取失败：${err.message || err}`;
          render();
        }
        return;
      }
      if (id === 'gav-uf-img' && e.target.files) {
        Array.from(e.target.files).slice(0, 8).forEach((file) => {
          const url = URL.createObjectURL(file);
          state.importImages.push({ name: file.name, url });
        });
        state.importMsg = `已预览 ${state.importImages.length} 张截图，点击「复制截图识别 Prompt」提取航段`;
        render(); return;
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
    const inp = document.getElementById(id);
    if (!inp) return;
    inp.focus();
    try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (_) {}
  }

  async function ensureData() {
    if (state.loaded || state.loading) return;
    state.loading = true;
    render();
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
      if (imp) {
        const stored = imp.loadStoredFlights();
        state.userFlights = stored.length ? stored : imp.DEMO_FLIGHTS.slice();
      }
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

  root.FinHubGlobalAviation = {
    init, render, ensureData,
    getData: () => ({ meta: state.meta, airports: state.airports, airlines: state.airlines, alliances: state.alliances, routes: state.routes, aircraft: state.aircraft }),
    getUserFlights: () => state.userFlights.slice(),
    getUserYear: () => state.userYear,
    computeOneStopSuggestions, getAirport, getAirline, getAircraft, getAlliance,
    getState: () => ({ ...state })
  };

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();
  }
})(typeof window !== 'undefined' ? window : globalThis);
