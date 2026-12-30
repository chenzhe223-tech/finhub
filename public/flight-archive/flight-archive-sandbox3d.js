/* ==========================================================================
   FinHub Flight Archive — 3D Layered Relief Flight Track Sandbox (V2.0)
   - Three-Layer Offscreen Baking Pipeline (Terrain Cache + Routes Cache + 60fps Dynamic)
   - Zero shadowBlur in dynamic animation loop (< 1.5ms/frame target)
   - Level architectural framing (Yaw = 0°, Pitch = 40°, 88% canvas width)
   - Smart Geographic Viewport Focusing (auto-crops unused ocean/continents)
   - 3-tier solid bathymetry + 4-tier stepped relief strata with visited-country shading
   - Ground shadow arcs + 12-15px borderless gliding airliners + 18% comet trails
   - Topmost Top-5 frosted hub micro-pills with AABB collision avoidance
   ========================================================================== */
(function (root) {
  'use strict';

  const MAP_W = 960;
  const MAP_H = 470;
  const DEFAULT_CAMERA = { yaw: 0, pitch: 40, zoom: 1.0 };

  const COUNTRY_ALIASES = {
    '中国内地': '中国', '中国香港': '中国', '中国澳门': '中国', '中国台湾': '中国',
    '香港': '中国', '澳门': '中国', '台湾': '中国',
    '美国': 'United States of America', '英国': 'United Kingdom', '法国': 'France',
    '德国': 'Germany', '荷兰': 'Netherlands', '西班牙': 'Spain', '葡萄牙': 'Portugal',
    '意大利': 'Italy', '瑞士': 'Switzerland', '奥地利': 'Austria', '比利时': 'Belgium',
    '瑞典': 'Sweden', '挪威': 'Norway', '丹麦': 'Denmark', '芬兰': 'Finland',
    '希腊': 'Greece', '土耳其': 'Turkey', '俄罗斯': 'Russia', '乌克兰': 'Ukraine',
    '波兰': 'Poland', '捷克': 'Czechia', '匈牙利': 'Hungary', '塞尔维亚': 'Republic of Serbia',
    '克罗地亚': 'Croatia', '爱尔兰': 'Ireland', '冰岛': 'Iceland', '日本': 'Japan',
    '韩国': 'South Korea', '新加坡': 'Malaysia', '马来西亚': 'Malaysia', '泰国': 'Thailand',
    '越南': 'Vietnam', '印度尼西亚': 'Indonesia', '印尼': 'Indonesia', '菲律宾': 'Philippines',
    '印度': 'India', '斯里兰卡': 'Sri Lanka', '文莱': 'Brunei', '老挝': 'Laos',
    '柬埔寨': 'Cambodia', '缅甸': 'Myanmar', '尼泊尔': 'Nepal', '巴基斯坦': 'Pakistan',
    '阿联酋': 'United Arab Emirates', '卡塔尔': 'Qatar', '沙特阿拉伯': 'Saudi Arabia',
    '沙特': 'Saudi Arabia', '约旦': 'Jordan', '以色列': 'Israel', '埃及': 'Egypt',
    '南非': 'South Africa', '摩洛哥': 'Morocco', '埃塞俄比亚': 'Ethiopia', '肯尼亚': 'Kenya',
    '澳大利亚': 'Australia', '新西兰': 'New Zealand', '加拿大': 'Canada', '墨西哥': 'Mexico',
    '巴西': 'Brazil', '阿根廷': 'Argentina', '智利': 'Chile', '哥伦比亚': 'Colombia',
    '秘鲁': 'Peru', '哈萨克斯坦': 'Kazakhstan', '乌兹别克斯坦': 'Uzbekistan',
    '格鲁吉亚': 'Georgia', '亚美尼亚': 'Armenia', '阿塞拜疆': 'Azerbaijan', '巴林': 'Bahrain'
  };

  const THEMES = {
    dark: {
      id: 'dark',
      bgInner: '#131B2E',
      bgOuter: '#090C14',
      frameTop: '#1E2738',
      frameSideFront: '#151D2C',
      frameSideRight: '#0E1420',
      frameRim: 'rgba(148,163,184,0.28)',
      frameInnerShadow: 'rgba(0,0,0,0.58)',
      frameInnerHighlight: 'rgba(148,163,184,0.12)',
      striation: 'rgba(255,255,255,0.075)',
      contactShadow: 'rgba(0,0,0,0.54)',
      contactShadowSoft: 'rgba(0,0,0,0.26)',
      // 3-tier ocean bathymetry (deep -> mid -> nearshore)
      oceanDeep: '#101828',
      oceanMid: '#162238',
      oceanNear: '#1D2D4A',
      graticule: 'rgba(148,163,184,0.08)',
      // 4-tier solid stepped relief (dy: +6, +4, +2, 0)
      landShadow: 'rgba(0,0,0,0.48)',
      landSideDeep: '#0F172A',
      landSideMid: '#162033',
      landUnvisited: '#1E293B',
      landUnvisitedStroke: 'rgba(148,163,184,0.20)',
      landVisited: '#273B63',
      landVisitedStroke: 'rgba(245,184,65,0.52)',
      // Routes & ground shadows
      groundArc: 'rgba(0,0,0,0.32)',
      intlArc: '#F5B841',
      intlArcSoft: 'rgba(245,184,65,0.62)',
      domArc: '#4CC9F0',
      domArcSoft: 'rgba(76,201,240,0.64)',
      upcomingArc: '#C084FC',
      // Borderless cruising miniature airliner
      planeBody: '#F8FAFC',
      planeHighlight: '#F5B841',
      planeShadowDot: 'rgba(0,0,0,0.45)',
      trailIntl: '#F5B841',
      trailDom: '#4CC9F0',
      trailUpcoming: '#C084FC',
      // Pins & frosted pill labels
      pinFill: '#F5B841',
      pinDom: '#4CC9F0',
      pinCore: '#FFFBEB',
      pinHalo: 'rgba(245,184,65,0.28)',
      pillBg: 'rgba(15,23,42,0.82)',
      pillBorder: 'rgba(148,163,184,0.30)',
      pillInk: '#F8FAFC',
      pillSub: '#94A3B8',
      leaderLine: 'rgba(245,184,65,0.68)',
      grainDot: 'rgba(255,255,255,0.018)',
      footerInk: '#F1F5F9',
      footerSub: '#94A3B8'
    },
    light: {
      id: 'light',
      bgInner: '#F1F4F8',
      bgOuter: '#E6EBF2',
      frameTop: '#F8FAFC',
      frameSideFront: '#CFD6DF',
      frameSideRight: '#B8C1CD',
      frameRim: 'rgba(15,23,42,0.14)',
      frameInnerShadow: 'rgba(15,23,42,0.18)',
      frameInnerHighlight: 'rgba(255,255,255,0.75)',
      striation: 'rgba(71,85,105,0.16)',
      contactShadow: 'rgba(15,23,42,0.16)',
      contactShadowSoft: 'rgba(15,23,42,0.07)',
      // 3-tier ocean bathymetry (deep slate -> soft gray-blue -> pale mist blue)
      oceanDeep: '#AFC5D8',
      oceanMid: '#C5D6E4',
      oceanNear: '#DCE7F0',
      graticule: 'rgba(15,23,42,0.065)',
      // 4-tier solid stepped relief (dy: +6, +4, +2, 0)
      landShadow: 'rgba(15,23,42,0.22)',
      landSideDeep: '#C2BEB5',
      landSideMid: '#DAD6CE',
      landUnvisited: '#ECEAE4',
      landUnvisitedStroke: 'rgba(71,85,105,0.22)',
      landVisited: '#D4E2D4',
      landVisitedStroke: 'rgba(65,98,74,0.34)',
      // Routes & ground shadows
      groundArc: 'rgba(15,23,42,0.14)',
      intlArc: '#C9922E',
      intlArcSoft: 'rgba(201,146,46,0.68)',
      domArc: '#2E6BE6',
      domArcSoft: 'rgba(46,107,230,0.64)',
      upcomingArc: '#7C3AED',
      // Borderless cruising miniature airliner
      planeBody: '#FFFFFF',
      planeHighlight: '#C9922E',
      planeShadowDot: 'rgba(15,23,42,0.24)',
      trailIntl: '#C9922E',
      trailDom: '#2E6BE6',
      trailUpcoming: '#7C3AED',
      // Pins & frosted pill labels
      pinFill: '#C9922E',
      pinDom: '#2E6BE6',
      pinCore: '#FFFFFF',
      pinHalo: 'rgba(201,146,46,0.24)',
      pillBg: 'rgba(255,255,255,0.82)',
      pillBorder: 'rgba(15,23,42,0.14)',
      pillInk: '#0F172A',
      pillSub: '#475569',
      leaderLine: 'rgba(15,23,42,0.34)',
      grainDot: 'rgba(15,23,42,0.015)',
      footerInk: '#0F172A',
      footerSub: '#475569'
    }
  };

  // Three-layer persistent browser cache (terrain + routes + stats)
  const cache = {
    terrainCanvas: null,
    terrainKey: '',
    terrainBakes: 0,
    routesCanvas: null,
    routesKey: '',
    routesBakes: 0,
    lastFrameMeta: null,
    dynamicFrames: 0
  };

  function getGeo() {
    if (typeof module !== 'undefined' && module.exports) {
      return require('../finhub-world-geo.js');
    }
    return root.FinHubWorldGeo;
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

  function wrapLon(lon) {
    let x = Number(lon) || 0;
    while (x > 180) x -= 360;
    while (x < -180) x += 360;
    return x;
  }

  function createOffscreenCanvas(w, h) {
    if (typeof document === 'undefined' || typeof document.createElement !== 'function') return null;
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c;
  }

  // Round-rect helper with safe fallback for older engines & Node mocks
  function traceRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  // Smallest-arc geographic bounding box solver for Smart Viewport Focusing
  function computeSmartViewport(airports, requestedCenterLon, viewMode) {
    const fallbackCenter = Number.isFinite(Number(requestedCenterLon)) ? Number(requestedCenterLon) : 105;
    const globalVp = {
      mode: 'global',
      isSmartActive: false,
      centerLon: fallbackCenter,
      lonMin: -180,
      lonMax: 180,
      latMin: -60,
      latMax: 78,
      scaleX: 1,
      scaleY: 1,
      offsetX: 0,
      offsetY: 0,
      label: '全球全览',
      sig: `G_${fallbackCenter}`
    };

    if (viewMode === 'global') return globalVp;
    const valid = (airports || []).filter((a) => a && Number.isFinite(Number(a.lat)) && Number.isFinite(Number(a.lon)));
    if (valid.length < 2) return globalVp;

    // Sort longitudes normalized to [0, 360) and find the largest empty gap
    const lons360 = valid.map((a) => ((Number(a.lon) % 360) + 360) % 360).sort((a, b) => a - b);
    let maxGap = -1;
    let gapStart = 0;
    for (let i = 0; i < lons360.length; i++) {
      const next = i === lons360.length - 1 ? lons360[0] + 360 : lons360[i + 1];
      const gap = next - lons360[i];
      if (gap > maxGap) {
        maxGap = gap;
        gapStart = lons360[i];
      }
    }

    const rawSpan = 360 - maxGap;
    if (rawSpan > 218) {
      // Flights span nearly all continents (e.g. Americas + Europe + Asia + Oceania) -> auto global
      return { ...globalVp, label: '全球全览' };
    }

    const startLon = wrapLon(gapStart + maxGap);
    const rawCenter = wrapLon(startLon + rawSpan / 2);
    const lonPad = Math.max(14, rawSpan * 0.12);
    const latVals = valid.map((a) => Number(a.lat));
    const minLatRaw = Math.min(...latVals);
    const maxLatRaw = Math.max(...latVals);
    const rawLatSpan = Math.max(24, maxLatRaw - minLatRaw);
    const latPad = Math.max(10, rawLatSpan * 0.12);

    const lonSpan = clamp(rawSpan + lonPad * 2, 58, 225);
    const lonMin = rawCenter - lonSpan / 2;
    const lonMax = rawCenter + lonSpan / 2;
    const latMin = clamp(minLatRaw - latPad, -56, 30);
    const latMax = clamp(maxLatRaw + latPad, 20, 74);

    // Compute affine Robinson fit that maps the bounding box into [0..MAP_W, 0..MAP_H] preserving aspect ratio
    const geo = getGeo();
    const samplePts = [];
    for (let i = 0; i <= 4; i++) {
      const fx = i / 4;
      const dx = -lonSpan / 2 + lonSpan * fx;
      const clampedDx = clamp(dx, -179, 179);
      for (let j = 0; j <= 2; j++) {
        const la = latMin + (latMax - latMin) * (j / 2);
        const r = (geo && geo.projectRobinson)
          ? geo.projectRobinson(clampedDx, la)
          : [MAP_W / 2 + (clampedDx / 180) * 450, MAP_H / 2 - (la / 90) * 220];
        samplePts.push(r);
      }
    }
    const rxMin = Math.min(...samplePts.map((p) => p[0]));
    const rxMax = Math.max(...samplePts.map((p) => p[0]));
    const ryMin = Math.min(...samplePts.map((p) => p[1]));
    const ryMax = Math.max(...samplePts.map((p) => p[1]));
    const boxW = Math.max(60, rxMax - rxMin);
    const boxH = Math.max(40, ryMax - ryMin);
    const fitScale = Math.min(MAP_W / boxW, MAP_H / boxH);
    const cxBox = (rxMin + rxMax) / 2;
    const cyBox = (ryMin + ryMax) / 2;

    return {
      mode: 'smart',
      isSmartActive: true,
      centerLon: Math.round(rawCenter * 10) / 10,
      lonMin: Math.round(lonMin * 10) / 10,
      lonMax: Math.round(lonMax * 10) / 10,
      latMin: Math.round(latMin * 10) / 10,
      latMax: Math.round(latMax * 10) / 10,
      scale: fitScale,
      cxBox,
      cyBox,
      label: '智能聚焦航区',
      sig: `S_${Math.round(rawCenter)}_${Math.round(lonSpan)}_${Math.round(latMin)}_${Math.round(latMax)}`
    };
  }

  // Transform a Robinson map point (already centered on viewport.centerLon) into pedestal basin [0..MAP_W, 0..MAP_H]
  function applyViewportMap(rx, ry, vp) {
    if (!vp || !vp.isSmartActive) return [rx, ry];
    return [
      MAP_W * 0.5 + (rx - vp.cxBox) * vp.scale,
      MAP_H * 0.5 + (ry - vp.cyBox) * vp.scale
    ];
  }

  function computeSegmentedGreatCircle(lat1, lon1, lat2, lon2, centerLon, steps, vp) {
    const geo = getGeo();
    const n = steps || 42;
    const cLon = Number.isFinite(Number(centerLon)) ? Number(centerLon) : 105;

    let rawPts;
    if (geo && typeof geo.interpolateGreatCircle === 'function') {
      rawPts = geo.interpolateGreatCircle(lon1, lat1, lon2, lat2, n);
    } else {
      rawPts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        rawPts.push([lon1 + (lon2 - lon1) * t, lat1 + (lat2 - lat1) * t]);
      }
    }

    const segments = [];
    let current = [];

    for (let i = 0; i < rawPts.length; i++) {
      const lon = rawPts[i][0];
      const lat = rawPts[i][1];
      const shiftedLon = wrapLon(lon - cLon);
      const rawProj = (geo && typeof geo.projectRobinson === 'function')
        ? geo.projectRobinson(shiftedLon, lat)
        : [MAP_W / 2 + (shiftedLon / 180) * 450, MAP_H / 2 - (lat / 90) * 220];
      const mapped = applyViewportMap(rawProj[0], rawProj[1], vp);
      const pt = { x: mapped[0], y: mapped[1], lon, lat, shiftedLon, t: i / Math.max(1, rawPts.length - 1) };

      if (current.length > 0) {
        const prev = current[current.length - 1];
        const lonJump = Math.abs(shiftedLon - prev.shiftedLon);
        const xJump = Math.abs(rawProj[0] - (prev.rawX != null ? prev.rawX : rawProj[0]));
        if (lonJump > 165 || xJump > 260) {
          const edgeSign = prev.shiftedLon >= 0 ? 1 : -1;
          const prevDistToEdge = 180 - Math.abs(prev.shiftedLon);
          const nextDistToEdge = 180 - Math.abs(pt.shiftedLon);
          const frac = (prevDistToEdge + nextDistToEdge) > 0.0001
            ? prevDistToEdge / (prevDistToEdge + nextDistToEdge)
            : 0.5;
          const edgeLat = prev.lat + (pt.lat - prev.lat) * frac;
          const edgeT = prev.t + (pt.t - prev.t) * frac;

          const exitRaw = geo && geo.projectRobinson ? geo.projectRobinson(edgeSign * 179.9, edgeLat) : [edgeSign > 0 ? 940 : 20, prev.y];
          const enterRaw = geo && geo.projectRobinson ? geo.projectRobinson(-edgeSign * 179.9, edgeLat) : [edgeSign > 0 ? 20 : 940, pt.y];
          const exitMapped = applyViewportMap(exitRaw[0], exitRaw[1], vp);
          const enterMapped = applyViewportMap(enterRaw[0], enterRaw[1], vp);

          current.push({ x: exitMapped[0], y: exitMapped[1], rawX: exitRaw[0], lon: wrapLon(cLon + edgeSign * 179.9), lat: edgeLat, shiftedLon: edgeSign * 179.9, t: edgeT, isSeam: true });
          segments.push(current);
          current = [{ x: enterMapped[0], y: enterMapped[1], rawX: enterRaw[0], lon: wrapLon(cLon - edgeSign * 179.9), lat: edgeLat, shiftedLon: -edgeSign * 179.9, t: edgeT, isSeam: true }];
        }
      }
      pt.rawX = rawProj[0];
      current.push(pt);
    }
    if (current.length >= 2) segments.push(current);
    return segments;
  }

  // Level architectural pedestal camera (default Yaw = 0°, Pitch = 40°, board occupies ~88% width)
  function makeCamera(W, H, camState) {
    const yawDeg = clamp(Number(camState && camState.yaw != null ? camState.yaw : DEFAULT_CAMERA.yaw), -28, 28);
    const pitchDeg = clamp(Number(camState && camState.pitch != null ? camState.pitch : DEFAULT_CAMERA.pitch), 32, 56);
    const zoom = clamp(Number(camState && camState.zoom != null ? camState.zoom : DEFAULT_CAMERA.zoom), 0.78, 2.2);

    const padX = 18;
    const padY = 14;
    const boardLogicalW = MAP_W + padX * 2;
    const boardLogicalH = MAP_H + padY * 2;

    const yaw = (yawDeg * Math.PI) / 180;
    const pitch = (pitchDeg * Math.PI) / 180;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    // Target 88% canvas width while reserving breathing room for arcs + bottom floating HUD bar
    const fitW = (W * 0.88) / boardLogicalW;
    const fitH = (H * 0.72) / (boardLogicalH * Math.max(0.62, cosP));
    const baseScale = Math.min(fitW, fitH) * zoom;

    const cx = W * 0.50;
    const cy = H * 0.485;
    const persp = 2850 * baseScale;

    function project(mapX, mapY, zLift) {
      const lx = (mapX - MAP_W * 0.5) * baseScale;
      const ly = (mapY - MAP_H * 0.5) * baseScale;
      const lz = (zLift || 0) * baseScale;

      const rx = lx * cosY - ly * sinY;
      const ry = lx * sinY + ly * cosY;

      const screenY = ry * cosP - lz * sinP;
      const depth = ry * sinP + lz * cosP;

      const k = persp / Math.max(520, persp + depth * 0.30);
      return [cx + rx * k, cy + screenY * k, k, depth];
    }

    return { project, baseScale, yawDeg, pitchDeg, zoom, padX, padY };
  }

  function buildVisitedMatcher(airports) {
    const tokens = new Set();
    (airports || []).forEach((a) => {
      if (!a) return;
      [a.region, a.country, a.iso2, a.iso3].forEach((val) => {
        if (!val) return;
        const s = String(val).trim();
        if (!s) return;
        tokens.add(s);
        if (COUNTRY_ALIASES[s]) tokens.add(COUNTRY_ALIASES[s]);
      });
    });
    return function isVisitedCountry(co) {
      if (!co) return false;
      if (tokens.has(co.zh) || tokens.has(co.en) || tokens.has(co.iso2) || tokens.has(co.iso3)) return true;
      if (co.zh === '中国' && (tokens.has('中国内地') || tokens.has('中国香港') || tokens.has('中国澳门') || tokens.has('中国台湾'))) return true;
      return false;
    };
  }

  function traceMappedRing(ctx, ring, cam, zLift, dyPx, vp) {
    if (!ring || ring.length < 3) return;
    for (let i = 0; i < ring.length; i++) {
      const mapped = applyViewportMap(ring[i][0], ring[i][1], vp);
      const p = cam.project(mapped[0], mapped[1], zLift);
      const sy = dyPx ? p[1] + dyPx : p[1];
      if (i === 0) ctx.moveTo(p[0], sy);
      else ctx.lineTo(p[0], sy);
    }
    ctx.closePath();
  }

  function clipInnerBasin(ctx, cam) {
    const inTL = cam.project(0, 0, -1);
    const inTR = cam.project(MAP_W, 0, -1);
    const inBR = cam.project(MAP_W, MAP_H, -1);
    const inBL = cam.project(0, MAP_H, -1);
    ctx.beginPath();
    ctx.moveTo(inTL[0], inTL[1]);
    ctx.lineTo(inTR[0], inTR[1]);
    ctx.lineTo(inBR[0], inBR[1]);
    ctx.lineTo(inBL[0], inBL[1]);
    ctx.closePath();
    ctx.clip();
  }

  // ===== LAYER 1: Static Baked Terrain Canvas (Pedestal + Ocean Bathymetry + 4-Tier Relief) =====
  function drawTerrainLayer(ctx, W, H, cam, vp, theme, countries, isVisited) {
    // 1. Clean studio backdrop (Editorial Light / Obsidian Dark Pro)
    if (theme.id === 'dark') {
      const rg = ctx.createRadialGradient(W * 0.50, H * 0.44, 40, W * 0.50, H * 0.48, Math.max(W, H) * 0.68);
      rg.addColorStop(0, theme.bgInner);
      rg.addColorStop(1, theme.bgOuter);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, W, H);
    } else {
      const bg = ctx.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, theme.bgInner);
      bg.addColorStop(1, theme.bgOuter);
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Architectural pedestal outer geometry (16px crisp laminated front rim)
    const padX = cam.padX;
    const padY = cam.padY;
    const x0 = -padX, x1 = MAP_W + padX;
    const y0 = -padY, y1 = MAP_H + padY;

    const topTL = cam.project(x0, y0, 0);
    const topTR = cam.project(x1, y0, 0);
    const topBR = cam.project(x1, y1, 0);
    const topBL = cam.project(x0, y1, 0);
    const frontThickPx = 16; // Exact 16px front architectural edge thickness

    // Wide soft ambient contact shadow underneath pedestal (stacked solid translucent slabs, no blur cost)
    ctx.save();
    ctx.fillStyle = theme.contactShadowSoft;
    ctx.beginPath();
    ctx.moveTo(topBL[0] - 18, topBL[1] + frontThickPx + 22);
    ctx.lineTo(topBR[0] + 18, topBR[1] + frontThickPx + 22);
    ctx.lineTo(topBR[0] + 10, topBR[1] + frontThickPx - 2);
    ctx.lineTo(topBL[0] - 10, topBL[1] + frontThickPx - 2);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = theme.contactShadow;
    ctx.beginPath();
    ctx.moveTo(topBL[0] - 6, topBL[1] + frontThickPx + 10);
    ctx.lineTo(topBR[0] + 6, topBR[1] + frontThickPx + 10);
    ctx.lineTo(topBR[0] + 2, topBR[1] + frontThickPx);
    ctx.lineTo(topBL[0] - 2, topBL[1] + frontThickPx);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Front 16px laminated cutaway edge + horizontal paper striations
    ctx.save();
    const fGrad = ctx.createLinearGradient(topBL[0], topBL[1], topBL[0], topBL[1] + frontThickPx);
    fGrad.addColorStop(0, theme.frameSideFront);
    fGrad.addColorStop(1, theme.frameSideRight);
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(topBL[0], topBL[1]);
    ctx.lineTo(topBR[0], topBR[1]);
    ctx.lineTo(topBR[0], topBR[1] + frontThickPx);
    ctx.lineTo(topBL[0], topBL[1] + frontThickPx);
    ctx.closePath();
    ctx.fill();

    // Delicate laminated sheet striations
    ctx.strokeStyle = theme.striation;
    ctx.lineWidth = 0.85;
    for (let s = 1; s <= 4; s++) {
      const sy = (frontThickPx * s) / 5;
      ctx.beginPath();
      ctx.moveTo(topBL[0], topBL[1] + sy);
      ctx.lineTo(topBR[0], topBR[1] + sy);
      ctx.stroke();
    }

    // Side cutaway only when user orbits yaw away from 0°
    if (Math.abs(cam.yawDeg) > 1.2) {
      ctx.fillStyle = theme.frameSideRight;
      ctx.beginPath();
      if (cam.yawDeg > 0) {
        ctx.moveTo(topTR[0], topTR[1]);
        ctx.lineTo(topBR[0], topBR[1]);
        ctx.lineTo(topBR[0], topBR[1] + frontThickPx);
        ctx.lineTo(topTR[0], topTR[1] + frontThickPx);
      } else {
        ctx.moveTo(topTL[0], topTL[1]);
        ctx.lineTo(topBL[0], topBL[1]);
        ctx.lineTo(topBL[0], topBL[1] + frontThickPx);
        ctx.lineTo(topTL[0], topTL[1] + frontThickPx);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Outer gallery frame matte top bevel
    ctx.fillStyle = theme.frameTop;
    ctx.beginPath();
    ctx.moveTo(topTL[0], topTL[1]);
    ctx.lineTo(topTR[0], topTR[1]);
    ctx.lineTo(topBR[0], topBR[1]);
    ctx.lineTo(topBL[0], topBL[1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = theme.frameRim;
    ctx.lineWidth = 1.1;
    ctx.stroke();
    ctx.restore();

    // 3. Recessed ocean basin + 3-tier solid bathymetry contours + clipped 4-tier relief land
    const inTL = cam.project(0, 0, -1);
    const inTR = cam.project(MAP_W, 0, -1);
    const inBR = cam.project(MAP_W, MAP_H, -1);
    const inBL = cam.project(0, MAP_H, -1);

    ctx.save();
    clipInnerBasin(ctx, cam);

    // Base deep ocean basin fill
    ctx.fillStyle = theme.oceanDeep;
    ctx.fillRect(0, 0, W, H);

    // Subtle stepped basin depth bands around center
    const bc = cam.project(MAP_W * 0.5, MAP_H * 0.5, -1);
    const bw = Math.max(120, Math.abs(inBR[0] - inBL[0]) * 0.55);
    const bh = Math.max(80, Math.abs(inBL[1] - inTL[1]) * 0.58);
    ctx.fillStyle = theme.oceanMid;
    ctx.beginPath();
    ctx.ellipse(bc[0], bc[1], bw * 0.96, bh * 0.92, 0, 0, Math.PI * 2);
    ctx.fill();

    // Delicate graticule
    const geo = getGeo();
    if (geo && typeof geo.projectRobinson === 'function') {
      ctx.strokeStyle = theme.graticule;
      ctx.lineWidth = 0.7;
      for (let lat = -60; lat <= 75; lat += 20) {
        ctx.beginPath();
        let started = false;
        for (let lon = -180; lon <= 180; lon += 10) {
          const raw = geo.projectRobinson(lon, lat);
          const m = applyViewportMap(raw[0], raw[1], vp);
          const p = cam.project(m[0], m[1], -0.8);
          if (!started) { ctx.moveTo(p[0], p[1]); started = true; }
          else ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();
      }
      for (let lon = -180; lon <= 180; lon += 30) {
        ctx.beginPath();
        let started = false;
        for (let lat = -65; lat <= 75; lat += 8) {
          const raw = geo.projectRobinson(lon, lat);
          const m = applyViewportMap(raw[0], raw[1], vp);
          const p = cam.project(m[0], m[1], -0.8);
          if (!started) { ctx.moveTo(p[0], p[1]); started = true; }
          else ctx.lineTo(p[0], p[1]);
        }
        ctx.stroke();
      }
    }

    // 3-tier concentric coastline bathymetry shelves (solid stepped strokes, NO shadowBlur!)
    if (countries && countries.length) {
      ctx.lineJoin = 'round';
      ctx.beginPath();
      for (let c = 0; c < countries.length; c++) {
        const rings = countries[c].rings || [];
        for (let r = 0; r < rings.length; r++) traceMappedRing(ctx, rings[r], cam, -0.5, 0, vp);
      }
      ctx.strokeStyle = theme.oceanMid;
      ctx.lineWidth = Math.max(12, 22 * cam.baseScale);
      ctx.stroke();
      ctx.strokeStyle = theme.oceanNear;
      ctx.lineWidth = Math.max(6, 10.5 * cam.baseScale);
      ctx.stroke();

      // 4-tier solid vertical-offset continent relief (dy = +6px, +4px, +2px, 0px)
      const strataDefs = [
        { dy: 6, fill: theme.landShadow, stroke: null },
        { dy: 4, fill: theme.landSideDeep, stroke: null },
        { dy: 2, fill: theme.landSideMid, stroke: null }
      ];
      for (let s = 0; s < strataDefs.length; s++) {
        const st = strataDefs[s];
        ctx.beginPath();
        for (let c = 0; c < countries.length; c++) {
          const rings = countries[c].rings || [];
          for (let r = 0; r < rings.length; r++) traceMappedRing(ctx, rings[r], cam, 0, st.dy, vp);
        }
        ctx.fillStyle = st.fill;
        ctx.fill();
      }

      // Top Layer (dy = 0px): Visited-state architectural color stratification
      // Unvisited countries first
      ctx.beginPath();
      for (let c = 0; c < countries.length; c++) {
        if (isVisited(countries[c])) continue;
        const rings = countries[c].rings || [];
        for (let r = 0; r < rings.length; r++) traceMappedRing(ctx, rings[r], cam, 0, 0, vp);
      }
      ctx.fillStyle = theme.landUnvisited;
      ctx.fill();
      ctx.strokeStyle = theme.landUnvisitedStroke;
      ctx.lineWidth = 0.65;
      ctx.stroke();

      // Visited countries elevated cap (sage green / warm sand in Light; deep cobalt + faint gold rim in Dark)
      ctx.beginPath();
      for (let c = 0; c < countries.length; c++) {
        if (!isVisited(countries[c])) continue;
        const rings = countries[c].rings || [];
        for (let r = 0; r < rings.length; r++) traceMappedRing(ctx, rings[r], cam, 0, -0.8, vp);
      }
      ctx.fillStyle = theme.landVisited;
      ctx.fill();
      ctx.strokeStyle = theme.landVisitedStroke;
      ctx.lineWidth = theme.id === 'dark' ? 0.9 : 0.75;
      ctx.stroke();
    }

    // Subtle deterministic paper grain stipple (zero per-frame overhead, crisp matte feel)
    ctx.fillStyle = theme.grainDot;
    const stepX = 28;
    const stepY = 24;
    for (let gx = 8; gx < W; gx += stepX) {
      for (let gy = 8; gy < H; gy += stepY) {
        const jx = ((gx * 37 + gy * 17) % 13) - 6;
        const jy = ((gx * 13 + gy * 41) % 11) - 5;
        ctx.fillRect(gx + jx, gy + jy, 1.5, 1.5);
      }
    }

    ctx.restore();

    // Inner recessed bevel lines (top/left shadow, bottom/right highlight)
    ctx.save();
    ctx.strokeStyle = theme.frameInnerShadow;
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(inBL[0], inBL[1]);
    ctx.lineTo(inTL[0], inTL[1]);
    ctx.lineTo(inTR[0], inTR[1]);
    ctx.stroke();
    ctx.strokeStyle = theme.frameInnerHighlight;
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(inTR[0], inTR[1]);
    ctx.lineTo(inBR[0], inBR[1]);
    ctx.lineTo(inBL[0], inBL[1]);
    ctx.stroke();
    ctx.restore();
  }

  // ===== Precompute Screen Routes & Airport Positions =====
  function buildRouteGeometry(analytics, cam, vp, replayActive, replayProgress) {
    const allRoutes = (analytics && analytics.routes) || [];
    let activeRoutes = allRoutes;
    let replayDateLabel = '';
    if (replayActive && analytics && analytics.filteredFlights && analytics.filteredFlights.length) {
      const chrono = analytics.filteredFlights
        .filter((f) => f.departure && f.arrival)
        .slice()
        .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));
      const visibleCount = Math.max(1, Math.ceil(chrono.length * replayProgress));
      const slice = chrono.slice(0, visibleCount);
      if (slice.length) replayDateLabel = slice[slice.length - 1].date || '';
      const activeKeys = new Set();
      slice.forEach((f) => {
        activeKeys.add(`${f.departure.iata}__${f.arrival.iata}`);
        activeKeys.add(`${f.arrival.iata}__${f.departure.iata}`);
      });
      activeRoutes = allRoutes.filter((r) => activeKeys.has(`${r.a.iata}__${r.b.iata}`) || activeKeys.has(`${r.b.iata}__${r.a.iata}`));
    }

    const renderedSegments = [];
    const baseTerrainZ = 0.8;
    const denseMode = activeRoutes.length > 35;

    for (let i = 0; i < activeRoutes.length; i++) {
      const r = activeRoutes[i];
      if (!r.a || !r.b || !Number.isFinite(r.a.lat) || !Number.isFinite(r.b.lat)) continue;

      const segs = computeSegmentedGreatCircle(r.a.lat, r.a.lon, r.b.lat, r.b.lon, vp.centerLon, 44, vp);
      const km = r.distanceKm || 1500;
      // Scale arc peak gracefully by real geographic distance (short hops hug terrain, intercontinental soar)
      const arcPeak = clamp(12 + km * 0.0085, 14, 108);
      const isDomestic = r.scope === 'domestic';
      const isMajor = i < 16 || (r.count || 1) >= 2;
      const lineW = isDomestic
        ? clamp(1.15 + Math.log2(1 + (r.count || 1)) * 0.25, 1.15, 1.75)
        : clamp(1.4 + Math.log2(1 + (r.count || 1)) * 0.42, 1.4, 2.6);

      for (let s = 0; s < segs.length; s++) {
        const seg = segs[s];
        const screenPts = [];
        const groundPts = [];
        for (let k = 0; k < seg.length; k++) {
          const pt = seg[k];
          const lift = baseTerrainZ + Math.sin(pt.t * Math.PI) * arcPeak;
          screenPts.push(cam.project(pt.x, pt.y, lift));
          // Slightly arched ground shadow for depth coherence on globe projection
          groundPts.push(cam.project(pt.x, pt.y, baseTerrainZ));
        }
        renderedSegments.push({
          route: r,
          seg,
          screenPts,
          groundPts,
          isDomestic,
          isMajor,
          lineW: denseMode ? Math.max(0.95, lineW * 0.85) : lineW
        });
      }
    }

    const geo = getGeo();
    const airportPins = [];
    const airports = (analytics && analytics.airports) || [];
    for (let i = 0; i < airports.length; i++) {
      const ap = airports[i];
      if (!Number.isFinite(ap.lat) || !Number.isFinite(ap.lon)) continue;
      const shiftedLon = wrapLon(ap.lon - vp.centerLon);
      const raw = (geo && geo.projectRobinson) ? geo.projectRobinson(shiftedLon, ap.lat) : [MAP_W / 2, MAP_H / 2];
      const mapped = applyViewportMap(raw[0], raw[1], vp);
      const p = cam.project(mapped[0], mapped[1], baseTerrainZ);
      airportPins.push({
        ap,
        x: p[0],
        y: p[1],
        isPrimary: i === 0,
        isTopHub: i < 5,
        rank: i,
        r: i === 0 ? 4.2 : (i < 5 ? 3.2 : 2.1)
      });
    }

    return { renderedSegments, airportPins, replayDateLabel, activeRouteCount: activeRoutes.length };
  }

  // ===== LAYER 2: Static Baked Routes & Airport Dots Canvas =====
  function drawRoutesLayer(ctx, cam, theme, geom) {
    const segs = geom.renderedSegments;

    // 1. Ground Shadow Arcs clipped strictly to inner basin (instant 3D levitation!)
    ctx.save();
    clipInnerBasin(ctx, cam);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = theme.groundArc;
    for (let i = 0; i < segs.length; i++) {
      const item = segs[i];
      const gPts = item.groundPts;
      if (gPts.length < 2) continue;
      ctx.beginPath();
      for (let k = 0; k < gPts.length; k++) {
        if (k === 0) ctx.moveTo(gPts[k][0], gPts[k][1]);
        else ctx.lineTo(gPts[k][0], gPts[k][1]);
      }
      ctx.lineWidth = Math.max(0.9, item.lineW * 0.9);
      ctx.stroke();
    }
    ctx.restore();

    // 2. Elevated 3D great-circle arcs (unclipped so tall intercontinental arcs soar freely above the rim!)
    ctx.save();
    ctx.lineJoin = 'round';
    for (let i = 0; i < segs.length; i++) {
      const item = segs[i];
      const sPts = item.screenPts;
      if (sPts.length < 2) continue;
      ctx.beginPath();
      for (let k = 0; k < sPts.length; k++) {
        if (k === 0) ctx.moveTo(sPts[k][0], sPts[k][1]);
        else ctx.lineTo(sPts[k][0], sPts[k][1]);
      }
      if (item.route.hasUpcoming) {
        ctx.strokeStyle = theme.upcomingArc;
        ctx.setLineDash([5, 4]);
      } else {
        ctx.strokeStyle = item.isDomestic
          ? (item.isMajor ? theme.domArc : theme.domArcSoft)
          : (item.isMajor ? theme.intlArc : theme.intlArcSoft);
        ctx.setLineDash([]);
      }
      ctx.lineWidth = item.lineW;
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 3. Static base dots for all airports (crisp architectural markers)
    for (let i = geom.airportPins.length - 1; i >= 0; i--) {
      const pin = geom.airportPins[i];
      ctx.beginPath();
      ctx.arc(pin.x, pin.y, pin.r, 0, Math.PI * 2);
      ctx.fillStyle = pin.ap.retired ? '#DC2626' : (pin.isTopHub ? theme.pinFill : theme.pinDom);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(pin.x, pin.y, Math.max(1.0, pin.r * 0.42), 0, Math.PI * 2);
      ctx.fillStyle = theme.pinCore;
      ctx.fill();
    }

    ctx.restore();
  }

  // ===== Borderless Miniature Geometric Airliner (12–15px visual size, zero black outline!) =====
  function drawBorderlessAirliner(ctx, x, y, angle, sizePx, theme, isDom) {
    const s = sizePx / 14;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(s, s);

    // Pure white/warm-gold minimalist geometric silhouette (no dark stroke!)
    ctx.fillStyle = theme.planeBody;
    ctx.beginPath();
    ctx.moveTo(7.2, 0);        // nose
    ctx.lineTo(2.4, -1.1);
    ctx.lineTo(-1.4, -6.8);    // swept wing left
    ctx.lineTo(-3.1, -6.5);
    ctx.lineTo(-0.9, -1.1);
    ctx.lineTo(-5.2, -0.8);
    ctx.lineTo(-6.8, -3.1);    // tailplane left
    ctx.lineTo(-7.7, -2.8);
    ctx.lineTo(-6.3, 0);
    ctx.lineTo(-7.7, 2.8);     // tailplane right
    ctx.lineTo(-6.8, 3.1);
    ctx.lineTo(-5.2, 0.8);
    ctx.lineTo(-0.9, 1.1);
    ctx.lineTo(-3.1, 6.5);     // swept wing right
    ctx.lineTo(-1.4, 6.8);
    ctx.lineTo(2.4, 1.1);
    ctx.closePath();
    ctx.fill();

    // Subtle warm-gold or cyan fuselage ridge glint
    ctx.fillStyle = isDom ? theme.trailDom : theme.planeHighlight;
    ctx.beginPath();
    ctx.moveTo(5.8, 0);
    ctx.lineTo(-4.8, -0.55);
    ctx.lineTo(-4.8, 0.55);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }

  function hexToRgba(hex, alpha) {
    const h = String(hex || '#FFFFFF').replace('#', '');
    if (h.length !== 6) return `rgba(245,184,65,${alpha})`;
    const r = parseInt(h.slice(0, 2), 16);
    const g = parseInt(h.slice(2, 4), 16);
    const b = parseInt(h.slice(4, 6), 16);
    return `rgba(${r},${g},${b},${alpha})`;
  }

  // ===== LAYER 3: 60fps Minimalist Dynamic Foreground (Airliners + Trails + Halos + Topmost Labels) =====
  function drawDynamicLayer(ctx, W, H, theme, geom, tNorm, analytics, exportMode) {
    const segs = geom.renderedSegments;

    // 1. Subtle breathing halos on Top 5 hub airports (pure opacity circle pulse, NO shadowBlur)
    const pulse = 0.5 + 0.5 * Math.sin(tNorm * Math.PI * 2);
    const hubLimit = Math.min(5, geom.airportPins.length);
    for (let i = 0; i < hubLimit; i++) {
      const pin = geom.airportPins[i];
      const maxR = pin.isPrimary ? 15 : 10;
      const r = pin.r + 2.5 + pulse * (maxR - pin.r);
      const alpha = (pin.isPrimary ? 0.42 : 0.25) * (1 - pulse * 0.55);
      ctx.save();
      ctx.strokeStyle = hexToRgba(pin.isPrimary ? theme.pinFill : theme.pinDom, alpha.toFixed(3));
      ctx.lineWidth = pin.isPrimary ? 1.4 : 1.0;
      ctx.beginPath();
      ctx.arc(pin.x, pin.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 2. Select up to 9 weighted active long-haul/frequent cruising airliners
    const weighted = segs.slice().sort((a, b) => {
      const wa = (a.route.distanceKm || 1000) * (1 + 0.35 * Math.log2(1 + (a.route.count || 1)));
      const wb = (b.route.distanceKm || 1000) * (1 + 0.35 * Math.log2(1 + (b.route.count || 1)));
      return wb - wa;
    });
    const maxPlanes = Math.min(9, weighted.length);
    const seenKeys = new Set();
    let planeIdx = 0;

    for (let i = 0; i < weighted.length && planeIdx < maxPlanes; i++) {
      const item = weighted[i];
      if (seenKeys.has(item.route.key) || item.screenPts.length < 6) continue;
      seenKeys.add(item.route.key);

      const nPts = item.screenPts.length - 1;
      const phase = (tNorm + planeIdx * 0.111) % 1;
      const headIdx = phase * nPts;
      const i0 = Math.min(nPts - 1, Math.floor(headIdx));
      const frac = headIdx - i0;

      const p0 = item.screenPts[i0];
      const p1 = item.screenPts[i0 + 1];
      const px = p0[0] + (p1[0] - p0[0]) * frac;
      const py = p0[1] + (p1[1] - p0[1]) * frac;
      const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);

      // Ground shadow dot (4px diameter -> radius 2px) gliding directly beneath the airliner
      const g0 = item.groundPts[i0];
      const g1 = item.groundPts[i0 + 1];
      const gx = g0[0] + (g1[0] - g0[0]) * frac;
      const gy = g0[1] + (g1[1] - g0[1]) * frac;
      ctx.beginPath();
      ctx.fillStyle = theme.planeShadowDot;
      ctx.arc(gx, gy, 2.0, 0, Math.PI * 2);
      ctx.fill();

      // 18% arc-length comet trail (pure segmented polyline alpha gradient, ZERO shadowBlur!)
      const trailColor = item.route.hasUpcoming
        ? theme.trailUpcoming
        : (item.isDomestic ? theme.trailDom : theme.trailIntl);
      const trailSteps = 6;
      const trailSpan = Math.max(0.06, 0.18 * nPts);
      for (let t = 0; t < trailSteps; t++) {
        const aFrac = (t + 1) / trailSteps;
        const segStart = Math.max(0, headIdx - trailSpan * aFrac);
        const segEnd = Math.max(0, headIdx - trailSpan * (t / trailSteps));
        if (segEnd <= segStart + 0.05) continue;
        const s0 = Math.min(nPts - 1, Math.floor(segStart));
        const s1 = Math.min(nPts, Math.ceil(segEnd));
        ctx.beginPath();
        ctx.moveTo(item.screenPts[s0][0], item.screenPts[s0][1]);
        for (let m = s0 + 1; m <= s1; m++) {
          ctx.lineTo(item.screenPts[m][0], item.screenPts[m][1]);
        }
        ctx.strokeStyle = hexToRgba(trailColor, (0.85 * (1 - t / trailSteps)).toFixed(2));
        ctx.lineWidth = Math.max(1.2, item.lineW * (1.25 - 0.5 * (t / trailSteps)));
        ctx.stroke();
      }

      // 12–15px borderless miniature geometric airliner
      drawBorderlessAirliner(ctx, px, py, ang, 13.5, theme, item.isDomestic);
      planeIdx += 1;
    }

    // 3. ALWAYS TOPMOST: Top 5 Core Hub Micro-Pill Labels with AABB Collision Avoidance
    const hitPins = [];
    const placedBoxes = [];
    const maxLabels = Math.min(5, geom.airportPins.length);
    let labelCount = 0;

    for (let i = 0; i < geom.airportPins.length; i++) {
      const pin = geom.airportPins[i];
      hitPins.push({ x: pin.x, y: pin.y, r: Math.max(11, pin.r + 7), airport: pin.ap });

      if (i >= maxLabels || labelCount >= 5) continue;
      const city = pin.ap.city || '';
      const iata = pin.ap.iata || '';
      const text = city && city.length <= 5 ? `${city} ${iata}` : iata;

      ctx.save();
      ctx.font = '700 10.5px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
      const tw = Math.ceil(ctx.measureText(text).width) + 14;
      const th = 19;

      // Try non-overlapping vertical offsets via lightweight AABB collision detection
      const candidates = [
        { ox: -tw / 2, oy: -th - 11, down: true },
        { ox: -tw / 2, oy: -th - 31, down: true },
        { ox: -tw / 2, oy: 12, down: false },
        { ox: 10, oy: -th / 2, down: false },
        { ox: -tw - 10, oy: -th / 2, down: false }
      ];
      let chosen = null;
      for (let c = 0; c < candidates.length; c++) {
        const cand = candidates[c];
        const lx = pin.x + cand.ox;
        const ly = pin.y + cand.oy;
        if (lx < 12 || lx + tw > W - 12 || ly < 12 || ly + th > H - 52) continue;
        const pad = 6;
        const collides = placedBoxes.some((b) => !(
          lx + tw + pad < b.x || lx - pad > b.x + b.w ||
          ly + th + pad < b.y || ly - pad > b.y + b.h
        ));
        if (!collides) {
          chosen = { lx, ly, down: cand.down };
          break;
        }
      }

      if (chosen) {
        placedBoxes.push({ x: chosen.lx, y: chosen.ly, w: tw, h: th });
        labelCount += 1;

        // Short vertical leader pin connecting exact airport dot to frosted pill
        const leaderX = clamp(pin.x, chosen.lx + 6, chosen.lx + tw - 6);
        const leaderYEnd = chosen.down ? chosen.ly + th : chosen.ly;
        ctx.strokeStyle = theme.leaderLine;
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(pin.x, pin.y);
        ctx.lineTo(leaderX, leaderYEnd);
        ctx.stroke();

        // Frosted glass micro-pill (subtle border, zero heavy block)
        traceRoundRect(ctx, chosen.lx, chosen.ly, tw, th, 9.5);
        ctx.fillStyle = theme.pillBg;
        ctx.fill();
        ctx.strokeStyle = theme.pillBorder;
        ctx.lineWidth = 0.85;
        ctx.stroke();

        ctx.fillStyle = theme.pillInk;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(text, chosen.lx + tw / 2, chosen.ly + th / 2 + 0.5);
      }
      ctx.restore();
    }

    // 4. Clean export overlay (minimalist By DAVYLAB in bottom-right only, zero debug text)
    if (exportMode) {
      const kpi = (analytics && analytics.kpi) || {};
      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.footerInk;
      ctx.font = '800 30px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(`${Math.round(kpi.totalDistanceKm || 0).toLocaleString('en-US')} KM`, 36, 26);
      ctx.fillStyle = theme.footerSub;
      ctx.font = '600 13.5px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(
        `${kpi.flightCount || 0} 次飞行 · ${kpi.airportCount || 0} 座机场 · ${kpi.regionCount || 0} 国及地区 · 绕地球 ${(kpi.earthLaps || 0).toFixed(1)} 圈`,
        36, 62
      );

      ctx.textAlign = 'right';
      ctx.textBaseline = 'bottom';
      ctx.fillStyle = theme.footerInk;
      ctx.font = '700 15px "Inter", sans-serif';
      ctx.fillText('By DAVYLAB', W - 32, H - 22);
      ctx.restore();
    }

    return { hitPins, planesDrawn: planeIdx, labelsDrawn: labelCount };
  }

  function invalidateCache() {
    cache.terrainKey = '';
    cache.routesKey = '';
    cache.lastFrameMeta = null;
  }

  function getCacheStats() {
    return {
      terrainBakes: cache.terrainBakes,
      routesBakes: cache.routesBakes,
      dynamicFrames: cache.dynamicFrames
    };
  }

  function drawScene(ctx, W, H, analytics, options) {
    const opts = options || {};
    const theme = THEMES[opts.theme === 'light' ? 'light' : 'dark'];
    const requestedCenterLon = opts.centerLon != null ? Number(opts.centerLon) : 105;
    const viewMode = opts.viewMode === 'global' ? 'global' : 'smart';
    const tNorm = ((Number(opts.tNorm) || 0) % 1 + 1) % 1;
    const replayActive = Boolean(opts.replayActive);
    const replayProgress = clamp(Number(opts.replayProgress != null ? opts.replayProgress : 1), 0, 1);
    const exportMode = Boolean(opts.exportMode);
    const useCache = opts.useCache !== false && !exportMode && typeof document !== 'undefined';
    const dpr = clamp(Number(opts.dpr) || 1, 1, 2);

    const airports = (analytics && analytics.airports) || [];
    const routes = (analytics && analytics.routes) || [];
    const vp = computeSmartViewport(airports, requestedCenterLon, viewMode);
    const cam = makeCamera(W, H, opts.camera);

    const geo = getGeo();
    const hasGeo = Boolean(geo && geo.isLoaded && geo.isLoaded());
    const countries = hasGeo
      ? ((vp.centerLon !== 0 && typeof geo.getCenteredCountryRings === 'function')
        ? geo.getCenteredCountryRings(vp.centerLon)
        : geo.getCountries())
      : [];

    const isVisited = buildVisitedMatcher(airports);
    const visitedSig = airports.map((a) => a.region || a.country || '').filter(Boolean).sort().filter((v, i, arr) => i === 0 || arr[i - 1] !== v).join(',');
    const terrainKey = `${theme.id}|${W}x${H}@${dpr}|${vp.sig}|${cam.yawDeg.toFixed(2)},${cam.pitchDeg.toFixed(2)},${cam.zoom.toFixed(2)}|${countries.length}|${visitedSig}`;
    const replayKey = replayActive ? `R${Math.round(replayProgress * 100)}` : 'ALL';
    const routesKey = `${terrainKey}|${routes.length}|${airports.length}|${replayKey}`;

    let geom = null;
    if (useCache) {
      // Layer 1: Baked Terrain Cache (rebuilt ONLY when theme, size, camera, viewport or visited countries change)
      if (!cache.terrainCanvas || cache.terrainKey !== terrainKey) {
        const tc = createOffscreenCanvas(Math.round(W * dpr), Math.round(H * dpr));
        if (tc) {
          const tctx = tc.getContext('2d');
          tctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          drawTerrainLayer(tctx, W, H, cam, vp, theme, countries, isVisited);
          cache.terrainCanvas = tc;
          cache.terrainKey = terrainKey;
          cache.terrainBakes += 1;
        }
      }

      // Layer 2: Baked Routes & Ground Shadow Arcs Cache (rebuilt ONLY when filters/replay/camera change)
      if (!cache.routesCanvas || cache.routesKey !== routesKey || !cache.lastFrameMeta) {
        geom = buildRouteGeometry(analytics, cam, vp, replayActive, replayProgress);
        const rc = createOffscreenCanvas(Math.round(W * dpr), Math.round(H * dpr));
        if (rc) {
          const rctx = rc.getContext('2d');
          rctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          rctx.clearRect(0, 0, W, H);
          drawRoutesLayer(rctx, cam, theme, geom);
          cache.routesCanvas = rc;
          cache.routesKey = routesKey;
          cache.lastFrameMeta = geom;
          cache.routesBakes += 1;
        }
      } else {
        geom = cache.lastFrameMeta;
      }

      // Composite Layer 1 + Layer 2 in 2 fast GPU blits (< 0.5ms total!)
      if (cache.terrainCanvas && cache.routesCanvas) {
        ctx.drawImage(cache.terrainCanvas, 0, 0, W, H);
        ctx.drawImage(cache.routesCanvas, 0, 0, W, H);
      } else {
        drawTerrainLayer(ctx, W, H, cam, vp, theme, countries, isVisited);
        drawRoutesLayer(ctx, cam, theme, geom);
      }
    } else {
      geom = buildRouteGeometry(analytics, cam, vp, replayActive, replayProgress);
      drawTerrainLayer(ctx, W, H, cam, vp, theme, countries, isVisited);
      drawRoutesLayer(ctx, cam, theme, geom);
    }

    // Layer 3: Ultra-light dynamic foreground (airliners + comet trails + pulsing halos + topmost labels)
    const dyn = drawDynamicLayer(ctx, W, H, theme, geom, tNorm, analytics, exportMode);
    cache.dynamicFrames += 1;

    return {
      hitPins: dyn.hitPins,
      renderedRouteSegments: geom.renderedSegments.length,
      planesDrawn: dyn.planesDrawn,
      labelsDrawn: dyn.labelsDrawn,
      replayDateLabel: geom.replayDateLabel,
      viewport: vp
    };
  }

  function exportStaticPng(analytics, options) {
    if (typeof document === 'undefined') return null;
    const W = 1920;
    const H = 1080;
    const off = document.createElement('canvas');
    off.width = W;
    off.height = H;
    const ctx = off.getContext('2d');
    const res = drawScene(ctx, W, H, analytics, { ...(options || {}), exportMode: true, useCache: false, dpr: 1 });
    const a = document.createElement('a');
    a.download = 'finhub-flight-archive-3d-sandbox.png';
    a.href = off.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return res;
  }

  function buildLoopVideoJob(analytics, options) {
    const opts = options || {};
    const durationSec = clamp(Number(opts.durationSec || 8), 8, 10);
    const fps = 30;
    const baseCam = { ...(opts.camera || DEFAULT_CAMERA) };

    function renderSync(ctx, W, H, progress) {
      const p = ((Number(progress) || 0) % 1 + 1) % 1;
      const animatedCam = {
        yaw: baseCam.yaw + Math.sin(p * Math.PI * 2) * 2.8,
        pitch: baseCam.pitch + Math.cos(p * Math.PI * 2) * 0.8 - 0.8,
        zoom: baseCam.zoom
      };
      drawScene(ctx, W, H, analytics, {
        ...opts,
        camera: animatedCam,
        tNorm: p,
        exportMode: true,
        useCache: false,
        dpr: 1
      });
    }

    return {
      id: 'finhub-flight-archive-3d-loop',
      title: '我的飞行足迹 · 3D 立体航迹沙盘',
      filename: 'finhub-flight-archive-3d-loop',
      durationSec,
      fps,
      width: 1280,
      height: 720,
      renderNative: (ctx, W, H, progress) => renderSync(ctx, W, H, progress),
      renderFrame: (ctx, srcW, srcH, progress) => renderSync(ctx, srcW, srcH, progress)
    };
  }

  const api = {
    DEFAULT_CAMERA,
    THEMES,
    computeSmartViewport,
    computeSegmentedGreatCircle,
    makeCamera,
    drawScene,
    invalidateCache,
    getCacheStats,
    exportStaticPng,
    buildLoopVideoJob
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.FinHubFlightSandbox3D = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
