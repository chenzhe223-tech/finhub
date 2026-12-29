/* ==========================================================================
   FinHub Flight Archive — 3D Layered Relief Flight Track Sandbox (v2.0)
   - Local world-map.json (Natural Earth 110m simplified topology, zero CORS)
   - Strict 180° International Date Line / map-seam segmentation
   - Museum gallery oblique pedestal (yaw +11°, pitch 48°, 18px laminated cutaway)
   - 3-tier ocean bathymetry contours + 5-tier multi-tone topographic land relief
   - Sleek metallic gold / cobalt 3D great-circle arcs + 3D shaded cruising airliners
   - Clean micro-pins & anti-clutter hub beacons + interactive orbit / zoom / replay
   ========================================================================== */
(function (root) {
  'use strict';

  const DEFAULT_CAMERA = { yaw: 11, pitch: 48, zoom: 1.24 };

  const THEMES = {
    dark: {
      id: 'dark',
      bgTop: '#0B0D12',
      bgBot: '#121826',
      studioGlow: 'rgba(56,189,248,0.08)',
      frameTop: '#1E2636',
      frameInner: '#0C1320',
      frameSideFront: '#151B28',
      frameSideRight: '#0D121C',
      frameRim: 'rgba(148,163,184,0.34)',
      striation: 'rgba(255,255,255,0.09)',
      oceanDeep: '#0B1726',
      oceanMid: '#11243B',
      oceanShelf1: 'rgba(56,189,248,0.16)',
      oceanShelf2: 'rgba(56,189,248,0.09)',
      oceanShelf3: 'rgba(56,189,248,0.04)',
      graticule: 'rgba(148,163,184,0.07)',
      strata: ['#142030', '#1B2C42', '#233854', '#2D4769', '#38587E'],
      visitedCap: '#466A94',
      landStroke: 'rgba(186,214,244,0.22)',
      intlArc: '#F5B942',
      intlArcSoft: 'rgba(245,185,66,0.72)',
      intlGlow: 'rgba(245,185,66,0.34)',
      domArc: '#38BDF8',
      domArcSoft: 'rgba(56,189,248,0.74)',
      domGlow: 'rgba(56,189,248,0.30)',
      upcomingArc: '#C084FC',
      planeTop: '#FFFFFF',
      planeShade: '#94A3B8',
      planeStroke: '#0F172A',
      planeShadow: 'rgba(0,0,0,0.44)',
      pinFill: '#F5B942',
      pinCore: '#FFFBEB',
      pinStroke: '#0B0D12',
      labelBg: 'rgba(11,13,18,0.78)',
      labelInk: '#F8FAFC',
      footerInk: '#F1F5F9',
      footerSub: '#94A3B8'
    },
    light: {
      id: 'light',
      bgTop: '#F8F9FA',
      bgBot: '#EAECEF',
      studioGlow: 'rgba(255,255,255,0.75)',
      frameTop: '#F4F5F6',
      frameInner: '#7B98AC',
      frameSideFront: '#D2D6DC',
      frameSideRight: '#B8BEC7',
      frameRim: 'rgba(15,23,42,0.14)',
      striation: 'rgba(71,85,105,0.16)',
      oceanDeep: '#7C9DB2',
      oceanMid: '#8FAEC1',
      oceanShelf1: 'rgba(236,243,248,0.52)',
      oceanShelf2: 'rgba(220,234,242,0.30)',
      oceanShelf3: 'rgba(205,224,235,0.16)',
      graticule: 'rgba(15,23,42,0.05)',
      // Multi-tone gallery relief: sage coastal shelf -> soft sand -> warm plateau -> subtle ochre ridge
      strata: ['#AFC2AE', '#C4D1BC', '#D6D8C2', '#E2D9C2', '#D8C39E'],
      visitedCap: '#CFDDC6',
      landStroke: 'rgba(51,65,85,0.26)',
      intlArc: '#B37B1C',
      intlArcSoft: 'rgba(179,123,28,0.76)',
      intlGlow: 'rgba(179,123,28,0.16)',
      domArc: '#2563EB',
      domArcSoft: 'rgba(37,99,235,0.72)',
      domGlow: 'rgba(37,99,235,0.14)',
      upcomingArc: '#7C3AED',
      planeTop: '#FFFFFF',
      planeShade: '#CBD5E1',
      planeStroke: '#475569',
      planeShadow: 'rgba(15,23,42,0.22)',
      pinFill: '#B88322',
      pinCore: '#FFFDF5',
      pinStroke: '#FFFFFF',
      labelBg: 'rgba(255,255,255,0.82)',
      labelInk: '#0F172A',
      footerInk: '#0F172A',
      footerSub: '#475569'
    }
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

  function computeSegmentedGreatCircle(lat1, lon1, lat2, lon2, centerLon, steps) {
    const geo = getGeo();
    const n = steps || 44;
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
      const proj = (geo && typeof geo.projectRobinson === 'function')
        ? geo.projectRobinson(shiftedLon, lat)
        : [480 + (shiftedLon / 180) * 450, 240 - (lat / 90) * 220];
      const pt = { x: proj[0], y: proj[1], lon, lat, shiftedLon, t: i / Math.max(1, rawPts.length - 1) };

      if (current.length > 0) {
        const prev = current[current.length - 1];
        const lonJump = Math.abs(shiftedLon - prev.shiftedLon);
        const xJump = Math.abs(pt.x - prev.x);
        if (lonJump > 165 || xJump > 260) {
          const edgeSign = prev.shiftedLon >= 0 ? 1 : -1;
          const prevDistToEdge = 180 - Math.abs(prev.shiftedLon);
          const nextDistToEdge = 180 - Math.abs(pt.shiftedLon);
          const frac = (prevDistToEdge + nextDistToEdge) > 0.0001
            ? prevDistToEdge / (prevDistToEdge + nextDistToEdge)
            : 0.5;
          const edgeLat = prev.lat + (pt.lat - prev.lat) * frac;
          const edgeT = prev.t + (pt.t - prev.t) * frac;

          const exitProj = geo && geo.projectRobinson ? geo.projectRobinson(edgeSign * 179.9, edgeLat) : [edgeSign > 0 ? 940 : 20, prev.y];
          const enterProj = geo && geo.projectRobinson ? geo.projectRobinson(-edgeSign * 179.9, edgeLat) : [edgeSign > 0 ? 20 : 940, pt.y];

          current.push({ x: exitProj[0], y: exitProj[1], lon: wrapLon(cLon + edgeSign * 179.9), lat: edgeLat, shiftedLon: edgeSign * 179.9, t: edgeT, isSeam: true });
          segments.push(current);
          current = [{ x: enterProj[0], y: enterProj[1], lon: wrapLon(cLon - edgeSign * 179.9), lat: edgeLat, shiftedLon: -edgeSign * 179.9, t: edgeT, isSeam: true }];
        }
      }
      current.push(pt);
    }
    if (current.length >= 2) segments.push(current);
    return segments;
  }

  function makeCamera(W, H, camState) {
    const yawDeg = clamp(Number(camState && camState.yaw != null ? camState.yaw : DEFAULT_CAMERA.yaw), -34, 34);
    const pitchDeg = clamp(Number(camState && camState.pitch != null ? camState.pitch : DEFAULT_CAMERA.pitch), 28, 60);
    const zoom = clamp(Number(camState && camState.zoom != null ? camState.zoom : DEFAULT_CAMERA.zoom), 0.78, 2.25);

    const yaw = (yawDeg * Math.PI) / 180;
    const pitch = (pitchDeg * Math.PI) / 180;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const baseScale = Math.min(W / 1040, H / 560) * zoom;
    const cx = W * 0.50;
    const cy = H * 0.55;
    const persp = 1680 * baseScale;

    function project(mapX, mapY, zLift) {
      const lx = (mapX - 480) * baseScale;
      const ly = (mapY - 235) * baseScale;
      const lz = (zLift || 0) * baseScale;

      const rx = lx * cosY - ly * sinY;
      const ry = lx * sinY + ly * cosY;

      const screenY = ry * cosP - lz * sinP;
      const depth = ry * sinP + lz * cosP;

      const k = persp / Math.max(460, persp + depth * 0.36);
      return [cx + rx * k, cy + screenY * k, k, depth];
    }

    return { project, baseScale, yawDeg, pitchDeg, zoom };
  }

  function traceRing(ctx, ring, cam, zLift) {
    if (!ring || ring.length < 3) return;
    for (let i = 0; i < ring.length; i++) {
      const p = cam.project(ring[i][0], ring[i][1], zLift);
      if (i === 0) ctx.moveTo(p[0], p[1]);
      else ctx.lineTo(p[0], p[1]);
    }
    ctx.closePath();
  }

  function drawPedestalBoard(ctx, cam, theme) {
    const padX = 28;
    const padY = 24;
    const x0 = -padX, x1 = 960 + padX;
    const y0 = -padY, y1 = 470 + padY;
    const thick = 24; // Renders visually ~16-18px laminated front & side thickness

    const topTL = cam.project(x0, y0, 0);
    const topTR = cam.project(x1, y0, 0);
    const topBR = cam.project(x1, y1, 0);
    const topBL = cam.project(x0, y1, 0);

    const botTL = cam.project(x0, y0, -thick);
    const botTR = cam.project(x1, y0, -thick);
    const botBR = cam.project(x1, y1, -thick);
    const botBL = cam.project(x0, y1, -thick);

    // 1. Soft directional gallery drop shadow
    ctx.save();
    ctx.shadowColor = theme.id === 'dark' ? 'rgba(0,0,0,0.72)' : 'rgba(15,23,42,0.18)';
    ctx.shadowBlur = 42;
    ctx.shadowOffsetX = -8;
    ctx.shadowOffsetY = 24;
    ctx.fillStyle = theme.frameSideRight;
    ctx.beginPath();
    ctx.moveTo(botTL[0], botTL[1]);
    ctx.lineTo(botTR[0], botTR[1]);
    ctx.lineTo(botBR[0], botBR[1]);
    ctx.lineTo(botBL[0], botBL[1]);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Front laminated cutaway edge (bottom face)
    ctx.save();
    const fGrad = ctx.createLinearGradient(topBL[0], topBL[1], botBR[0], botBR[1]);
    fGrad.addColorStop(0, theme.frameSideFront);
    fGrad.addColorStop(1, theme.frameSideRight);
    ctx.fillStyle = fGrad;
    ctx.beginPath();
    ctx.moveTo(topBL[0], topBL[1]);
    ctx.lineTo(topBR[0], topBR[1]);
    ctx.lineTo(botBR[0], botBR[1]);
    ctx.lineTo(botBL[0], botBL[1]);
    ctx.closePath();
    ctx.fill();

    // 3. Side laminated cutaway edge (right side when yaw > 0, left side when yaw < 0)
    const showRightSide = cam.yawDeg >= 0;
    ctx.fillStyle = theme.frameSideRight;
    ctx.beginPath();
    if (showRightSide) {
      ctx.moveTo(topTR[0], topTR[1]);
      ctx.lineTo(topBR[0], topBR[1]);
      ctx.lineTo(botBR[0], botBR[1]);
      ctx.lineTo(botTR[0], botTR[1]);
    } else {
      ctx.moveTo(topTL[0], topTL[1]);
      ctx.lineTo(topBL[0], topBL[1]);
      ctx.lineTo(botBL[0], botBL[1]);
      ctx.lineTo(botTL[0], botTL[1]);
    }
    ctx.closePath();
    ctx.fill();

    // 4. Laminated horizontal sheet striations along visible cutaway
    ctx.strokeStyle = theme.striation;
    ctx.lineWidth = 0.85;
    for (let s = 1; s <= 5; s++) {
      const z = -(thick * s) / 6;
      const fl = cam.project(x0, y1, z);
      const fr = cam.project(x1, y1, z);
      ctx.beginPath();
      ctx.moveTo(fl[0], fl[1]);
      ctx.lineTo(fr[0], fr[1]);
      ctx.stroke();

      if (showRightSide) {
        const sr = cam.project(x1, y0, z);
        ctx.beginPath();
        ctx.moveTo(fr[0], fr[1]);
        ctx.lineTo(sr[0], sr[1]);
        ctx.stroke();
      } else {
        const sl = cam.project(x0, y0, z);
        ctx.beginPath();
        ctx.moveTo(fl[0], fl[1]);
        ctx.lineTo(sl[0], sl[1]);
        ctx.stroke();
      }
    }

    // 5. Matte top frame bevel
    ctx.fillStyle = theme.frameTop;
    ctx.beginPath();
    ctx.moveTo(topTL[0], topTL[1]);
    ctx.lineTo(topTR[0], topTR[1]);
    ctx.lineTo(topBR[0], topBR[1]);
    ctx.lineTo(topBL[0], topBL[1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = theme.frameRim;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // 6. Recessed ocean basin with inner wall shadow
    const inTL = cam.project(0, 0, -2);
    const inTR = cam.project(960, 0, -2);
    const inBR = cam.project(960, 470, -2);
    const inBL = cam.project(0, 470, -2);

    const oceanGrad = ctx.createLinearGradient(inTL[0], inTL[1], inBR[0], inBR[1]);
    oceanGrad.addColorStop(0, theme.oceanDeep);
    oceanGrad.addColorStop(0.5, theme.oceanMid);
    oceanGrad.addColorStop(1, theme.oceanDeep);
    ctx.fillStyle = oceanGrad;
    ctx.beginPath();
    ctx.moveTo(inTL[0], inTL[1]);
    ctx.lineTo(inTR[0], inTR[1]);
    ctx.lineTo(inBR[0], inBR[1]);
    ctx.lineTo(inBL[0], inBL[1]);
    ctx.closePath();
    ctx.fill();

    // Inner recessed bevel shadow along top & left frame lips
    ctx.strokeStyle = theme.id === 'dark' ? 'rgba(0,0,0,0.55)' : 'rgba(15,23,42,0.22)';
    ctx.lineWidth = 2.0;
    ctx.beginPath();
    ctx.moveTo(inBL[0], inBL[1]);
    ctx.lineTo(inTL[0], inTL[1]);
    ctx.lineTo(inTR[0], inTR[1]);
    ctx.stroke();
    ctx.strokeStyle = theme.id === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(inTR[0], inTR[1]);
    ctx.lineTo(inBR[0], inBR[1]);
    ctx.lineTo(inBL[0], inBL[1]);
    ctx.stroke();
    ctx.restore();
  }

  function drawGraticule(ctx, cam, theme) {
    const geo = getGeo();
    if (!geo || typeof geo.projectRobinson !== 'function') return;
    ctx.save();
    ctx.strokeStyle = theme.graticule;
    ctx.lineWidth = 0.7;
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      for (let lon = -180; lon <= 180; lon += 12) {
        const r = geo.projectRobinson(lon, lat);
        const p = cam.project(r[0], r[1], -1);
        if (lon === -180) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
    }
    for (let lon = -150; lon <= 150; lon += 30) {
      ctx.beginPath();
      for (let lat = -75; lat <= 75; lat += 10) {
        const r = geo.projectRobinson(lon, lat);
        const p = cam.project(r[0], r[1], -1);
        if (lat === -75) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawLayeredReliefContinents(ctx, cam, centerLon, theme, visitedRegionsSet) {
    const geo = getGeo();
    if (!geo || !geo.isLoaded || !geo.isLoaded()) return;

    const countries = (centerLon !== 0 && typeof geo.getCenteredCountryRings === 'function')
      ? geo.getCenteredCountryRings(centerLon)
      : geo.getCountries();
    if (!countries || !countries.length) return;

    // 1. 3-tier ocean bathymetry contours stepping outward from every shoreline
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let c = 0; c < countries.length; c++) {
      const rings = countries[c].rings || [];
      for (let r = 0; r < rings.length; r++) traceRing(ctx, rings[r], cam, -0.5);
    }
    ctx.strokeStyle = theme.oceanShelf3;
    ctx.lineWidth = 18 * cam.baseScale;
    ctx.stroke();
    ctx.strokeStyle = theme.oceanShelf2;
    ctx.lineWidth = 10 * cam.baseScale;
    ctx.stroke();
    ctx.strokeStyle = theme.oceanShelf1;
    ctx.lineWidth = 4.2 * cam.baseScale;
    ctx.stroke();
    ctx.restore();

    // 2. Five stepped multi-tone terrain relief layers (z = 1.5 .. 13.5)
    const layers = theme.strata;
    for (let li = 0; li < layers.length; li++) {
      const z = 1.4 + li * 2.8;
      ctx.save();
      ctx.beginPath();
      for (let c = 0; c < countries.length; c++) {
        const rings = countries[c].rings || [];
        for (let r = 0; r < rings.length; r++) traceRing(ctx, rings[r], cam, z);
      }
      ctx.fillStyle = layers[li];
      if (li === 0) {
        ctx.shadowColor = theme.id === 'dark' ? 'rgba(0,0,0,0.48)' : 'rgba(15,23,42,0.20)';
        ctx.shadowBlur = 7;
        ctx.shadowOffsetX = -2;
        ctx.shadowOffsetY = 3;
      }
      ctx.fill();
      if (li === layers.length - 1) {
        ctx.strokeStyle = theme.landStroke;
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Elevated cap for visited regions
    if (visitedRegionsSet && visitedRegionsSet.size > 0) {
      ctx.save();
      ctx.beginPath();
      for (let c = 0; c < countries.length; c++) {
        const co = countries[c];
        const zh = co.zh || '';
        const isVisited = visitedRegionsSet.has(zh) || (zh === '中国' && visitedRegionsSet.has('中国内地'));
        if (!isVisited) continue;
        const rings = co.rings || [];
        for (let r = 0; r < rings.length; r++) traceRing(ctx, rings[r], cam, 14.8);
      }
      ctx.fillStyle = theme.visitedCap;
      ctx.fill();
      ctx.strokeStyle = theme.landStroke;
      ctx.lineWidth = 0.7;
      ctx.stroke();
      ctx.restore();
    }
  }

  // Sculpted 3D-shaded miniature commercial airliner (wings + twin engines + fuselage ridge + tailplane)
  function drawMiniatureAircraft(ctx, x, y, angle, scale, theme) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    // Subtle underside / wing shadow
    ctx.fillStyle = theme.planeShade;
    ctx.beginPath();
    ctx.moveTo(12, 0.8);
    ctx.lineTo(4.2, -1.6);
    ctx.lineTo(-2.8, -11.5);
    ctx.lineTo(-5.4, -11.0);
    ctx.lineTo(-1.8, -1.6);
    ctx.lineTo(-8.4, -1.2);
    ctx.lineTo(-11.2, -5.0);
    ctx.lineTo(-12.8, -4.6);
    ctx.lineTo(-10.4, 0.8);
    ctx.lineTo(-12.8, 5.2);
    ctx.lineTo(-11.2, 5.6);
    ctx.lineTo(-8.4, 1.8);
    ctx.lineTo(-1.8, 2.2);
    ctx.lineTo(-5.4, 11.6);
    ctx.lineTo(-2.8, 12.0);
    ctx.lineTo(4.2, 2.2);
    ctx.closePath();
    ctx.fill();

    // Sunlit top fuselage & swept wings
    ctx.fillStyle = theme.planeTop;
    ctx.strokeStyle = theme.planeStroke;
    ctx.lineWidth = 0.65;
    ctx.beginPath();
    ctx.moveTo(12.2, 0);
    ctx.lineTo(4.5, -1.8);
    ctx.lineTo(-2.6, -11.4);
    ctx.lineTo(-5.0, -11.0);
    ctx.lineTo(-1.6, -1.8);
    ctx.lineTo(-8.2, -1.3);
    ctx.lineTo(-11.0, -4.9);
    ctx.lineTo(-12.4, -4.5);
    ctx.lineTo(-10.2, 0);
    ctx.lineTo(-12.4, 4.5);
    ctx.lineTo(-11.0, 4.9);
    ctx.lineTo(-8.2, 1.3);
    ctx.lineTo(-1.6, 1.8);
    ctx.lineTo(-5.0, 11.0);
    ctx.lineTo(-2.6, 11.4);
    ctx.lineTo(4.5, 1.8);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Twin turbofan engine pods under wings
    ctx.fillStyle = theme.planeStroke;
    ctx.fillRect(0.2, -5.2, 3.2, 1.4);
    ctx.fillRect(0.2, 3.8, 3.2, 1.4);

    // Cockpit visor glint
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(9.2, 0, 1.4, 0.9, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  function drawScene(ctx, W, H, analytics, options) {
    const opts = options || {};
    const theme = THEMES[opts.theme === 'light' ? 'light' : 'dark'];
    const centerLon = opts.centerLon != null ? Number(opts.centerLon) : 105;
    const tNorm = ((Number(opts.tNorm) || 0) % 1 + 1) % 1;
    const replayActive = Boolean(opts.replayActive);
    const replayProgress = clamp(Number(opts.replayProgress != null ? opts.replayProgress : 1), 0, 1);

    // 1. Clean studio backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(1, theme.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.46, H * 0.38, 10, W * 0.46, H * 0.38, W * 0.62);
    glow.addColorStop(0, theme.studioGlow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const cam = makeCamera(W, H, opts.camera);

    // 2. Gallery pedestal + recessed ocean basin
    drawPedestalBoard(ctx, cam, theme);
    drawGraticule(ctx, cam, theme);

    // 3. Stepped multi-tone terrain relief
    const visitedRegions = new Set();
    const airports = (analytics && analytics.airports) || [];
    airports.forEach((a) => {
      if (a.region) visitedRegions.add(a.region);
      if (a.country) visitedRegions.add(a.country);
    });
    drawLayeredReliefContinents(ctx, cam, centerLon, theme, visitedRegions);

    // 4. Determine active routes (supports chronological timeline replay)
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

    // 5. Sleek metallic gold / cobalt 3D great-circle arcs (de-cluttered height & finesse)
    const renderedSegments = [];
    const baseTerrainZ = 15.2;
    const denseMode = activeRoutes.length > 35;

    for (let i = 0; i < activeRoutes.length; i++) {
      const r = activeRoutes[i];
      if (!r.a || !r.b || !Number.isFinite(r.a.lat) || !Number.isFinite(r.b.lat)) continue;

      const segs = computeSegmentedGreatCircle(r.a.lat, r.a.lon, r.b.lat, r.b.lon, centerLon, 40);
      const km = r.distanceKm || 1500;
      const arcPeak = clamp(16 + km * 0.0078, 20, 108);
      const isDomestic = r.scope === 'domestic';
      const isMajor = i < 16 || (r.count || 1) >= 2;
      const strokeColor = r.hasUpcoming
        ? theme.upcomingArc
        : (isDomestic ? (isMajor ? theme.domArc : theme.domArcSoft) : (isMajor ? theme.intlArc : theme.intlArcSoft));
      const lineW = denseMode
        ? clamp(0.8 + Math.log2(1 + (r.count || 1)) * 0.36, 0.85, 1.95)
        : clamp(1.1 + Math.log2(1 + (r.count || 1)) * 0.48, 1.1, 2.3);

      for (let s = 0; s < segs.length; s++) {
        const seg = segs[s];
        const screenPts = [];
        const groundPts = [];
        for (let k = 0; k < seg.length; k++) {
          const pt = seg[k];
          const lift = baseTerrainZ + Math.sin(pt.t * Math.PI) * arcPeak;
          screenPts.push(cam.project(pt.x, pt.y, lift));
          groundPts.push(cam.project(pt.x, pt.y, baseTerrainZ));
        }

        // Subtle cast shadow on relief terrain for major arcs
        if (isMajor) {
          ctx.save();
          ctx.beginPath();
          for (let k = 0; k < groundPts.length; k++) {
            if (k === 0) ctx.moveTo(groundPts[k][0], groundPts[k][1]);
            else ctx.lineTo(groundPts[k][0], groundPts[k][1]);
          }
          ctx.strokeStyle = theme.id === 'dark' ? 'rgba(0,0,0,0.20)' : 'rgba(15,23,42,0.06)';
          ctx.lineWidth = lineW * 1.15;
          ctx.stroke();
          ctx.restore();
        }

        // Crisp 3D flight thread
        ctx.save();
        ctx.beginPath();
        for (let k = 0; k < screenPts.length; k++) {
          if (k === 0) ctx.moveTo(screenPts[k][0], screenPts[k][1]);
          else ctx.lineTo(screenPts[k][0], screenPts[k][1]);
        }
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineW;
        if (r.hasUpcoming) ctx.setLineDash([5, 4]);
        if (theme.id === 'dark' && isMajor) {
          ctx.shadowColor = isDomestic ? theme.domGlow : theme.intlGlow;
          ctx.shadowBlur = 7;
        }
        ctx.stroke();
        ctx.restore();

        renderedSegments.push({ route: r, seg, screenPts, groundPts, segCount: segs.length });
      }
    }

    // 6. Clean Airport Micro-Pins + Glowing Primary Hub Beacon (NO muddy pile!)
    const hitPins = [];
    const geo = getGeo();
    const placedLabels = [];
    let labelCount = 0;

    for (let i = 0; i < airports.length; i++) {
      const ap = airports[i];
      if (!Number.isFinite(ap.lat) || !Number.isFinite(ap.lon)) continue;
      const shiftedLon = wrapLon(ap.lon - centerLon);
      const rob = (geo && geo.projectRobinson) ? geo.projectRobinson(shiftedLon, ap.lat) : [480, 235];
      const basePt = cam.project(rob[0], rob[1], baseTerrainZ);
      const isPrimary = i === 0;
      const isMajorHub = i < 6;
      const pinH = isPrimary ? 10 : (isMajorHub ? 5.5 : 1.5);
      const topPt = cam.project(rob[0], rob[1], baseTerrainZ + pinH);
      const rad = isPrimary ? 4.4 : (isMajorHub ? 3.0 : 1.9);

      // Luminous golden hub halo at #1 home hub (like reference image 2)
      if (isPrimary) {
        ctx.save();
        const hg = ctx.createRadialGradient(basePt[0], basePt[1], 1, basePt[0], basePt[1], 24);
        hg.addColorStop(0, theme.id === 'dark' ? 'rgba(245,185,66,0.65)' : 'rgba(217,155,38,0.52)');
        hg.addColorStop(1, 'rgba(245,185,66,0)');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.arc(basePt[0], basePt[1], 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      if (isMajorHub) {
        ctx.save();
        ctx.strokeStyle = ap.retired ? '#DC2626' : theme.pinFill;
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(basePt[0], basePt[1]);
        ctx.lineTo(topPt[0], topPt[1]);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.fillStyle = ap.retired ? '#DC2626' : theme.pinFill;
      ctx.beginPath();
      ctx.arc(topPt[0], topPt[1], rad, 0, Math.PI * 2);
      ctx.fill();
      if (isMajorHub) {
        ctx.fillStyle = theme.pinCore;
        ctx.beginPath();
        ctx.arc(topPt[0] - rad * 0.25, topPt[1] - rad * 0.25, rad * 0.35, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      hitPins.push({ x: topPt[0], y: topPt[1], r: Math.max(10, rad + 6), airport: ap });

      // Minimalist translucent micro-tags (max 5 globally spaced hubs, zero clutter)
      if (i < 8 && labelCount < 5) {
        const text = `${ap.iata}`;
        ctx.save();
        ctx.font = '700 10px "Inter", "SF Pro Display", sans-serif';
        const tw = ctx.measureText(text).width + 10;
        const th = 16;
        const lx = topPt[0] - tw / 2;
        const ly = topPt[1] - th - 6;
        const collides = placedLabels.some((b) => !(lx + tw + 44 < b.x || lx > b.x + b.w + 44 || ly + th + 24 < b.y || ly > b.y + b.h + 24));
        if (!collides && lx > 14 && lx + tw < W - 14 && ly > 14) {
          placedLabels.push({ x: lx, y: ly, w: tw, h: th });
          labelCount += 1;
          ctx.fillStyle = theme.labelBg;
          ctx.fillRect(lx, ly, tw, th);
          ctx.strokeStyle = theme.frameRim;
          ctx.lineWidth = 0.7;
          ctx.strokeRect(lx, ly, tw, th);
          ctx.fillStyle = theme.labelInk;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, lx + tw / 2, ly + th / 2 + 0.5);
        }
        ctx.restore();
      }
    }

    // 7. Cruising 3D Shaded Miniature Airliners along top long-haul & trunk arcs
    const sortedSegs = renderedSegments.slice().sort((a, b) => (b.route.distanceKm || 0) - (a.route.distanceKm || 0));
    const maxPlanes = Math.min(8, sortedSegs.length);
    const seenRoutesForPlanes = new Set();
    let planeIdx = 0;
    for (let i = 0; i < sortedSegs.length && planeIdx < maxPlanes; i++) {
      const item = sortedSegs[i];
      if (seenRoutesForPlanes.has(item.route.key)) continue;
      if (item.screenPts.length < 5) continue;
      seenRoutesForPlanes.add(item.route.key);

      const phase = (tNorm + planeIdx * 0.143) % 1;
      const fIdx = phase * (item.screenPts.length - 1);
      const i0 = Math.min(item.screenPts.length - 2, Math.floor(fIdx));
      const frac = fIdx - i0;

      const p0 = item.screenPts[i0];
      const p1 = item.screenPts[i0 + 1];
      const px = p0[0] + (p1[0] - p0[0]) * frac;
      const py = p0[1] + (p1[1] - p0[1]) * frac;
      const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);

      const g0 = item.groundPts[i0];
      const g1 = item.groundPts[i0 + 1];
      const gx = g0[0] + (g1[0] - g0[0]) * frac;
      const gy = g0[1] + (g1[1] - g0[1]) * frac;

      ctx.save();
      ctx.fillStyle = theme.planeShadow;
      ctx.beginPath();
      ctx.ellipse(gx, gy, 7.2 * cam.baseScale, 2.8 * cam.baseScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      drawMiniatureAircraft(ctx, px, py, ang, clamp(0.95 * cam.baseScale, 0.80, 1.32), theme);
      planeIdx += 1;
    }

    // 8. Clean restrained export overlay
    if (opts.exportMode) {
      const kpi = (analytics && analytics.kpi) || {};
      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.footerInk;
      ctx.font = '800 30px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(`${Math.round(kpi.totalDistanceKm || 0).toLocaleString('en-US')} KM`, 36, 26);
      ctx.fillStyle = theme.footerSub;
      ctx.font = '600 14px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(
        `${kpi.flightCount || 0} 次飞行 · ${kpi.airportCount || 0} 座机场 · ${kpi.regionCount || 0} 国及地区 · 绕地球 ${(kpi.earthLaps || 0).toFixed(1)} 圈`,
        36, 64
      );

      ctx.textBaseline = 'bottom';
      ctx.fillStyle = theme.footerInk;
      ctx.font = '700 16px "Inter", sans-serif';
      ctx.fillText('By DAVYLAB', 36, H - 22);
      ctx.textAlign = 'right';
      ctx.fillStyle = theme.footerSub;
      ctx.font = '600 13px "Inter", "PingFang SC", sans-serif';
      ctx.fillText('FLIGHT ARCHIVE', W - 36, H - 22);
      ctx.restore();
    }

    return {
      hitPins,
      renderedRouteSegments: renderedSegments.length,
      planesDrawn: planeIdx,
      replayDateLabel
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
    const res = drawScene(ctx, W, H, analytics, { ...(options || {}), exportMode: true });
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
    const durationSec = clamp(Number(opts.durationSec || 9), 8, 10);
    const fps = 30;
    const baseCam = { ...(opts.camera || DEFAULT_CAMERA) };

    function renderSync(ctx, W, H, progress) {
      const p = ((Number(progress) || 0) % 1 + 1) % 1;
      const animatedCam = {
        yaw: baseCam.yaw + Math.sin(p * Math.PI * 2) * 5.0,
        pitch: baseCam.pitch + Math.cos(p * Math.PI * 2) * 1.2 - 1.2,
        zoom: baseCam.zoom
      };
      drawScene(ctx, W, H, analytics, {
        ...opts,
        camera: animatedCam,
        tNorm: p,
        exportMode: true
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
    computeSegmentedGreatCircle,
    makeCamera,
    drawScene,
    exportStaticPng,
    buildLoopVideoJob
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.FinHubFlightSandbox3D = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
