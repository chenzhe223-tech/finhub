/* ==========================================================================
   FinHub Flight Archive — 3D Layered Relief Flight Track Sandbox
   - Local world-map.json (Natural Earth 110m simplified topology, zero CORS)
   - Strict 180° International Date Line / map-seam segmentation (zero cross-Eurasia straight lines)
   - 38°–42° oblique gallery pedestal with 16px layered front/side thickness cutaway
     and soft ambient shadow
   - 5-tier stepped matte continental terrain relief + layered ocean bathymetry contours
   - Dual-color 3D great-circle luminous flight arcs + cruising miniature aircraft with ground shadows
   - Interactive drag-to-orbit, scroll-to-zoom, clickable airport pins, chronological timeline replay
   - Clean static PNG export & 8–10s seamless loop WebM/MP4 export via DAVYLABMediaExporter
   ========================================================================== */
(function (root) {
  'use strict';

  const THEMES = {
    dark: {
      id: 'dark',
      bgTop: '#0B0D12',
      bgBot: '#111622',
      studioGlow: 'rgba(56,189,248,0.08)',
      frameTop: '#1E2534',
      frameSide: '#121722',
      frameSideDeep: '#090C12',
      frameRim: 'rgba(148,163,184,0.32)',
      oceanDeep: '#0D1726',
      oceanMid: '#122238',
      oceanShelf: 'rgba(56,189,248,0.14)',
      oceanShelf2: 'rgba(56,189,248,0.08)',
      graticule: 'rgba(148,163,184,0.09)',
      strata: ['#161F2E', '#1D293D', '#25354E', '#2F4362', '#3B5275'],
      visitedCap: '#4A658E',
      landStroke: 'rgba(148,163,184,0.28)',
      intlArc: '#F5B942',
      intlGlow: 'rgba(245,185,66,0.42)',
      domArc: '#38BDF8',
      domGlow: 'rgba(56,189,248,0.38)',
      upcomingArc: '#C084FC',
      planeFill: '#F8FAFC',
      planeStroke: '#0F172A',
      planeShadow: 'rgba(0,0,0,0.42)',
      pinFill: '#F5B942',
      pinStroke: '#0B0D12',
      labelBg: 'rgba(11,13,18,0.84)',
      labelInk: '#F8FAFC',
      footerInk: '#E2E8F0',
      footerSub: '#94A3B8'
    },
    light: {
      id: 'light',
      bgTop: '#F8F9FA',
      bgBot: '#ECEFF3',
      studioGlow: 'rgba(37,99,235,0.05)',
      frameTop: '#FFFFFF',
      frameSide: '#D5DCE4',
      frameSideDeep: '#B5C0CC',
      frameRim: 'rgba(15,23,42,0.14)',
      oceanDeep: '#9FB8C8',
      oceanMid: '#8BA8BC',
      oceanShelf: 'rgba(255,255,255,0.34)',
      oceanShelf2: 'rgba(255,255,255,0.18)',
      graticule: 'rgba(15,23,42,0.07)',
      strata: ['#C8D1C4', '#D5D9C8', '#DFDEC9', '#E6E2CC', '#EDE7D4'],
      visitedCap: '#DCE6D5',
      landStroke: 'rgba(51,65,85,0.28)',
      intlArc: '#B87A18',
      intlGlow: 'rgba(184,122,24,0.18)',
      domArc: '#1D5FD1',
      domGlow: 'rgba(29,95,209,0.16)',
      upcomingArc: '#7C3AED',
      planeFill: '#FFFFFF',
      planeStroke: '#334155',
      planeShadow: 'rgba(15,23,42,0.24)',
      pinFill: '#B87A18',
      pinStroke: '#FFFFFF',
      labelBg: 'rgba(255,255,255,0.92)',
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

  // Strict 180° antimeridian / map-seam segmentation for great-circle paths
  // Guarantees trans-Pacific arcs (CAN->LAX, YYZ->PEK, PVG->SFO) exit/enter edges cleanly
  // and NEVER draw a straight line backwards across Eurasia.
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
          // Interpolate clean exit/entry points at the ±180° seam boundary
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

  // 3D oblique perspective projector (centered 40° tilt + interactive yaw & zoom)
  function makeCamera(W, H, camState) {
    const yawDeg = clamp(Number(camState && camState.yaw != null ? camState.yaw : -10), -34, 34);
    const pitchDeg = clamp(Number(camState && camState.pitch != null ? camState.pitch : 40), 24, 58);
    const zoom = clamp(Number(camState && camState.zoom != null ? camState.zoom : 1.0), 0.72, 2.25);

    const yaw = (yawDeg * Math.PI) / 180;
    const pitch = (pitchDeg * Math.PI) / 180;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch);
    const sinP = Math.sin(pitch);

    const baseScale = Math.min(W / 1060, H / 640) * zoom;
    const cx = W * 0.5;
    const cy = H * 0.54;
    const persp = 1520 * baseScale;

    function project(mapX, mapY, zLift) {
      const lx = (mapX - 480) * baseScale;
      const ly = (mapY - 235) * baseScale;
      const lz = (zLift || 0) * baseScale;

      // Rotate around Z (yaw)
      const rx = lx * cosY - ly * sinY;
      const ry = lx * sinY + ly * cosY;

      // Tilt around X (oblique pitch)
      const screenY = ry * cosP - lz * sinP;
      const depth = ry * sinP + lz * cosP;

      const k = persp / Math.max(420, persp + depth * 0.42);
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
    const padX = 24;
    const padY = 22;
    const x0 = -padX, x1 = 960 + padX;
    const y0 = -padY, y1 = 470 + padY;
    const thick = 22; // Renders visually ~15-18px front/side cutaway thickness

    const topTL = cam.project(x0, y0, 0);
    const topTR = cam.project(x1, y0, 0);
    const topBR = cam.project(x1, y1, 0);
    const topBL = cam.project(x0, y1, 0);

    const botTL = cam.project(x0, y0, -thick);
    const botTR = cam.project(x1, y0, -thick);
    const botBR = cam.project(x1, y1, -thick);
    const botBL = cam.project(x0, y1, -thick);

    // Soft gallery ambient shadow underneath pedestal
    ctx.save();
    ctx.shadowColor = theme.id === 'dark' ? 'rgba(0,0,0,0.68)' : 'rgba(15,23,42,0.22)';
    ctx.shadowBlur = 46;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 28;
    ctx.fillStyle = theme.frameSideDeep;
    ctx.beginPath();
    ctx.moveTo(botTL[0], botTL[1]);
    ctx.lineTo(botTR[0], botTR[1]);
    ctx.lineTo(botBR[0], botBR[1]);
    ctx.lineTo(botBL[0], botBL[1]);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Visible front cutaway face (bottom edge of board)
    ctx.save();
    const frontGrad = ctx.createLinearGradient(topBL[0], topBL[1], botBR[0], botBR[1]);
    frontGrad.addColorStop(0, theme.frameSide);
    frontGrad.addColorStop(1, theme.frameSideDeep);
    ctx.fillStyle = frontGrad;
    ctx.beginPath();
    ctx.moveTo(topBL[0], topBL[1]);
    ctx.lineTo(topBR[0], topBR[1]);
    ctx.lineTo(botBR[0], botBR[1]);
    ctx.lineTo(botBL[0], botBL[1]);
    ctx.closePath();
    ctx.fill();

    // Visible side cutaway face (right or left depending on yaw)
    if (cam.yawDeg <= 0) {
      ctx.fillStyle = theme.frameSideDeep;
      ctx.beginPath();
      ctx.moveTo(topTR[0], topTR[1]);
      ctx.lineTo(topBR[0], topBR[1]);
      ctx.lineTo(botBR[0], botBR[1]);
      ctx.lineTo(botTR[0], botTR[1]);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillStyle = theme.frameSideDeep;
      ctx.beginPath();
      ctx.moveTo(topTL[0], topTL[1]);
      ctx.lineTo(topBL[0], topBL[1]);
      ctx.lineTo(botBL[0], botBL[1]);
      ctx.lineTo(botTL[0], botTL[1]);
      ctx.closePath();
      ctx.fill();
    }

    // Laminated horizontal relief layer striations along the 16px visible cutaway thickness
    ctx.strokeStyle = theme.id === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.12)';
    ctx.lineWidth = 0.9;
    for (let s = 1; s <= 4; s++) {
      const z = -(thick * s) / 5;
      const fl = cam.project(x0, y1, z);
      const fr = cam.project(x1, y1, z);
      ctx.beginPath();
      ctx.moveTo(fl[0], fl[1]);
      ctx.lineTo(fr[0], fr[1]);
      ctx.stroke();

      if (cam.yawDeg <= 0) {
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

    // Top gallery frame surface
    ctx.fillStyle = theme.frameTop;
    ctx.beginPath();
    ctx.moveTo(topTL[0], topTL[1]);
    ctx.lineTo(topTR[0], topTR[1]);
    ctx.lineTo(topBR[0], topBR[1]);
    ctx.lineTo(topBL[0], topBL[1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = theme.frameRim;
    ctx.lineWidth = 1.4;
    ctx.stroke();

    // Inner recessed ocean well
    const inTL = cam.project(0, 0, -1);
    const inTR = cam.project(960, 0, -1);
    const inBR = cam.project(960, 470, -1);
    const inBL = cam.project(0, 470, -1);

    const oceanGrad = ctx.createLinearGradient(inTL[0], inTL[1], inBR[0], inBR[1]);
    oceanGrad.addColorStop(0, theme.oceanDeep);
    oceanGrad.addColorStop(0.55, theme.oceanMid);
    oceanGrad.addColorStop(1, theme.oceanDeep);
    ctx.fillStyle = oceanGrad;
    ctx.beginPath();
    ctx.moveTo(inTL[0], inTL[1]);
    ctx.lineTo(inTR[0], inTR[1]);
    ctx.lineTo(inBR[0], inBR[1]);
    ctx.lineTo(inBL[0], inBL[1]);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = theme.id === 'dark' ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.18)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  function drawGraticule(ctx, cam, theme) {
    const geo = getGeo();
    if (!geo || typeof geo.projectRobinson !== 'function') return;
    ctx.save();
    ctx.strokeStyle = theme.graticule;
    ctx.lineWidth = 0.8;

    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath();
      for (let lon = -180; lon <= 180; lon += 12) {
        const r = geo.projectRobinson(lon, lat);
        const p = cam.project(r[0], r[1], 0);
        if (lon === -180) ctx.moveTo(p[0], p[1]);
        else ctx.lineTo(p[0], p[1]);
      }
      ctx.stroke();
    }
    for (let lon = -150; lon <= 150; lon += 30) {
      ctx.beginPath();
      for (let lat = -75; lat <= 75; lat += 10) {
        const r = geo.projectRobinson(lon, lat);
        const p = cam.project(r[0], r[1], 0);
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

    // 1. Layered ocean bathymetry ripples around shorelines (2 soft stepped contours)
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let c = 0; c < countries.length; c++) {
      const rings = countries[c].rings || [];
      for (let r = 0; r < rings.length; r++) traceRing(ctx, rings[r], cam, 0.2);
    }
    ctx.strokeStyle = theme.oceanShelf2;
    ctx.lineWidth = 13 * cam.baseScale;
    ctx.stroke();
    ctx.strokeStyle = theme.oceanShelf;
    ctx.lineWidth = 6 * cam.baseScale;
    ctx.stroke();
    ctx.restore();

    // 2. Five stepped matte terrain relief strata (z = 1.5, 4.5, 7.5, 10.5, 13.5)
    const layers = theme.strata;
    for (let li = 0; li < layers.length; li++) {
      const z = 1.6 + li * 3.0;
      ctx.save();
      ctx.beginPath();
      for (let c = 0; c < countries.length; c++) {
        const rings = countries[c].rings || [];
        for (let r = 0; r < rings.length; r++) traceRing(ctx, rings[r], cam, z);
      }
      ctx.fillStyle = layers[li];
      if (li === 0) {
        ctx.shadowColor = theme.id === 'dark' ? 'rgba(0,0,0,0.48)' : 'rgba(15,23,42,0.18)';
        ctx.shadowBlur = 8;
        ctx.shadowOffsetY = 3;
      }
      ctx.fill();
      if (li === layers.length - 1) {
        ctx.strokeStyle = theme.landStroke;
        ctx.lineWidth = 0.7;
        ctx.stroke();
      }
      ctx.restore();
    }

    // 3. Elevated cap for visited countries/regions (subtle tactile highlight)
    if (visitedRegionsSet && visitedRegionsSet.size > 0) {
      ctx.save();
      ctx.beginPath();
      for (let c = 0; c < countries.length; c++) {
        const co = countries[c];
        const zh = co.zh || '';
        const isVisited = visitedRegionsSet.has(zh) || (zh === '中国' && visitedRegionsSet.has('中国内地'));
        if (!isVisited) continue;
        const rings = co.rings || [];
        for (let r = 0; r < rings.length; r++) traceRing(ctx, rings[r], cam, 16.0);
      }
      ctx.fillStyle = theme.visitedCap;
      ctx.fill();
      ctx.strokeStyle = theme.id === 'dark' ? 'rgba(245,185,66,0.34)' : 'rgba(184,122,24,0.36)';
      ctx.lineWidth = 0.9;
      ctx.stroke();
      ctx.restore();
    }
  }

  function drawMiniatureAircraft(ctx, x, y, angle, scale, theme) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    ctx.fillStyle = theme.planeFill;
    ctx.strokeStyle = theme.planeStroke;
    ctx.lineWidth = 0.9;

    // Swept-wing jet airliner top silhouette (nose pointing +X)
    ctx.beginPath();
    ctx.moveTo(11, 0);          // Nose
    ctx.lineTo(4, -1.7);
    ctx.lineTo(-2.5, -10.5);    // Left wingtip
    ctx.lineTo(-5.0, -10.2);
    ctx.lineTo(-1.8, -1.7);
    ctx.lineTo(-7.8, -1.3);
    ctx.lineTo(-10.5, -4.8);    // Left tailplane
    ctx.lineTo(-12.0, -4.4);
    ctx.lineTo(-10.0, 0);
    ctx.lineTo(-12.0, 4.4);     // Right tailplane
    ctx.lineTo(-10.5, 4.8);
    ctx.lineTo(-7.8, 1.3);
    ctx.lineTo(-1.8, 1.7);
    ctx.lineTo(-5.0, 10.2);
    ctx.lineTo(-2.5, 10.5);     // Right wingtip
    ctx.lineTo(4, 1.7);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  function drawScene(ctx, W, H, analytics, options) {
    const opts = options || {};
    const theme = THEMES[opts.theme === 'light' ? 'light' : 'dark'];
    const centerLon = opts.centerLon != null ? Number(opts.centerLon) : 105;
    const tNorm = ((Number(opts.tNorm) || 0) % 1 + 1) % 1;
    const replayActive = Boolean(opts.replayActive);
    const replayProgress = clamp(Number(opts.replayProgress != null ? opts.replayProgress : 1), 0, 1);

    // 1. Studio backdrop
    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, theme.bgTop);
    bg.addColorStop(1, theme.bgBot);
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.5, H * 0.45, 20, W * 0.5, H * 0.45, W * 0.58);
    glow.addColorStop(0, theme.studioGlow);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    const cam = makeCamera(W, H, opts.camera);

    // 2. Gallery pedestal + recessed ocean
    drawPedestalBoard(ctx, cam, theme);
    drawGraticule(ctx, cam, theme);

    // 3. Stepped terrain relief
    const visitedRegions = new Set();
    const airports = (analytics && analytics.airports) || [];
    airports.forEach((a) => {
      if (a.region) visitedRegions.add(a.region);
      if (a.country) visitedRegions.add(a.country);
    });
    drawLayeredReliefContinents(ctx, cam, centerLon, theme, visitedRegions);

    // 4. Determine active routes (supports chronological timeline replay!)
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
        const k1 = `${f.departure.iata}__${f.arrival.iata}`;
        const k2 = `${f.arrival.iata}__${f.departure.iata}`;
        activeKeys.add(k1);
        activeKeys.add(k2);
      });
      activeRoutes = allRoutes.filter((r) => activeKeys.has(`${r.a.iata}__${r.b.iata}`) || activeKeys.has(`${r.b.iata}__${r.a.iata}`));
    }

    // 5. Draw 3D parabolic luminous great-circle arcs + record segments for cruising aircraft
    const renderedSegments = [];
    const baseTerrainZ = 16.5;

    for (let i = 0; i < activeRoutes.length; i++) {
      const r = activeRoutes[i];
      if (!r.a || !r.b || !Number.isFinite(r.a.lat) || !Number.isFinite(r.b.lat)) continue;

      const segs = computeSegmentedGreatCircle(r.a.lat, r.a.lon, r.b.lat, r.b.lon, centerLon, 38);
      const km = r.distanceKm || 1500;
      const arcPeak = clamp(24 + km * 0.0115, 28, 162);
      const isDomestic = r.scope === 'domestic';
      const strokeColor = r.hasUpcoming ? theme.upcomingArc : (isDomestic ? theme.domArc : theme.intlArc);
      const glowColor = isDomestic ? theme.domGlow : theme.intlGlow;
      const lineW = clamp(1.1 + Math.log2(1 + (r.count || 1)) * 0.65, 1.15, 3.0);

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

        // Soft cast shadow of arc on terrain
        ctx.save();
        ctx.beginPath();
        for (let k = 0; k < groundPts.length; k++) {
          if (k === 0) ctx.moveTo(groundPts[k][0], groundPts[k][1]);
          else ctx.lineTo(groundPts[k][0], groundPts[k][1]);
        }
        ctx.strokeStyle = theme.id === 'dark' ? 'rgba(0,0,0,0.22)' : 'rgba(15,23,42,0.08)';
        ctx.lineWidth = lineW * 1.1;
        ctx.stroke();

        // Luminous 3D arc
        ctx.beginPath();
        for (let k = 0; k < screenPts.length; k++) {
          if (k === 0) ctx.moveTo(screenPts[k][0], screenPts[k][1]);
          else ctx.lineTo(screenPts[k][0], screenPts[k][1]);
        }
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = lineW;
        if (r.hasUpcoming) ctx.setLineDash([6, 5]);
        if (theme.id === 'dark') {
          ctx.shadowColor = glowColor;
          ctx.shadowBlur = 9;
        }
        ctx.stroke();
        ctx.restore();

        renderedSegments.push({ route: r, seg, screenPts, groundPts, segCount: segs.length });
      }
    }

    // 6. Cruising miniature aircraft along top active routes with projected ground shadows
    const maxPlanes = Math.min(10, activeRoutes.length);
    const seenRoutesForPlanes = new Set();
    let planeIdx = 0;
    for (let i = 0; i < renderedSegments.length && planeIdx < maxPlanes; i++) {
      const item = renderedSegments[i];
      if (seenRoutesForPlanes.has(item.route.key)) continue;
      if (item.screenPts.length < 4) continue;
      seenRoutesForPlanes.add(item.route.key);

      const phase = (tNorm + planeIdx * 0.137) % 1;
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

      // Ground shadow directly beneath airplane
      ctx.save();
      ctx.fillStyle = theme.planeShadow;
      ctx.beginPath();
      ctx.ellipse(gx, gy, 7.5 * cam.baseScale, 3.2 * cam.baseScale, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Cruising miniature 3D airliner
      drawMiniatureAircraft(ctx, px, py, ang, clamp(0.86 * cam.baseScale, 0.72, 1.35), theme);
      planeIdx += 1;
    }

    // 7. Clickable Airport Pins & AABB Non-Overlapping Hub Labels
    const hitPins = [];
    const geo = getGeo();
    const placedLabels = [];

    for (let i = 0; i < airports.length; i++) {
      const ap = airports[i];
      if (!Number.isFinite(ap.lat) || !Number.isFinite(ap.lon)) continue;
      const shiftedLon = wrapLon(ap.lon - centerLon);
      const rob = (geo && geo.projectRobinson) ? geo.projectRobinson(shiftedLon, ap.lat) : [480, 235];
      const basePt = cam.project(rob[0], rob[1], baseTerrainZ);
      const pinH = i < 8 ? 11 : 6;
      const topPt = cam.project(rob[0], rob[1], baseTerrainZ + pinH);
      const rad = i < 5 ? 5.2 : (i < 15 ? 3.8 : 2.7);

      // Pin stem for top hubs
      if (i < 12) {
        ctx.save();
        ctx.strokeStyle = ap.retired ? '#EF4444' : theme.pinFill;
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(basePt[0], basePt[1]);
        ctx.lineTo(topPt[0], topPt[1]);
        ctx.stroke();
        ctx.restore();
      }

      ctx.save();
      ctx.fillStyle = ap.retired ? '#EF4444' : theme.pinFill;
      ctx.strokeStyle = theme.pinStroke;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(topPt[0], topPt[1], rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();

      hitPins.push({ x: topPt[0], y: topPt[1], r: Math.max(11, rad + 7), airport: ap });

      // Label top 10 hubs with strict AABB collision avoidance
      if (i < 10) {
        const text = `${ap.iata} ${ap.city || ap.name}`;
        ctx.save();
        ctx.font = '600 11.5px "Inter", "PingFang SC", sans-serif';
        const tw = ctx.measureText(text).width + 12;
        const th = 20;
        const lx = topPt[0] - tw / 2;
        const ly = topPt[1] - th - 7;
        const collides = placedLabels.some((b) => !(lx + tw + 4 < b.x || lx > b.x + b.w + 4 || ly + th + 4 < b.y || ly > b.y + b.h + 4));
        if (!collides && lx > 10 && lx + tw < W - 10 && ly > 10) {
          placedLabels.push({ x: lx, y: ly, w: tw, h: th });
          ctx.fillStyle = theme.labelBg;
          ctx.fillRect(lx, ly, tw, th);
          ctx.strokeStyle = theme.frameRim;
          ctx.lineWidth = 0.8;
          ctx.strokeRect(lx, ly, tw, th);
          ctx.fillStyle = theme.labelInk;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(text, lx + tw / 2, ly + th / 2 + 0.5);
        }
        ctx.restore();
      }
    }

    // 8. Clean restrained export overlay (no debug info, only clean title/stats + By DAVYLAB)
    if (opts.exportMode) {
      const kpi = (analytics && analytics.kpi) || {};
      ctx.save();
      ctx.textAlign = 'left';
      ctx.textBaseline = 'top';
      ctx.fillStyle = theme.footerInk;
      ctx.font = '800 28px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(`${Math.round(kpi.totalDistanceKm || 0).toLocaleString('en-US')} KM`, 36, 28);
      ctx.fillStyle = theme.footerSub;
      ctx.font = '600 14px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(
        `${kpi.flightCount || 0} 次飞行 · ${kpi.airportCount || 0} 座机场 · ${kpi.regionCount || 0} 国及地区 · 绕地球 ${(kpi.earthLaps || 0).toFixed(1)} 圈`,
        36, 64
      );

      // Clean bottom brand signature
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
    a.download = `finhub-flight-archive-3d-sandbox.png`;
    a.href = off.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return res;
  }

  // Synchronous DAVYLABMediaExporter job builder (8–10s seamless loop, zero black frames)
  function buildLoopVideoJob(analytics, options) {
    const opts = options || {};
    const durationSec = clamp(Number(opts.durationSec || 9), 8, 10);
    const fps = 30;
    const baseCam = { ...(opts.camera || { yaw: -10, pitch: 40, zoom: 1.0 }) };

    function renderSync(ctx, W, H, progress) {
      const p = ((Number(progress) || 0) % 1 + 1) % 1;
      // Seamless subtle camera breathing oscillation (sin(2πp) starts & ends at exact same angle!)
      const animatedCam = {
        yaw: baseCam.yaw + Math.sin(p * Math.PI * 2) * 5.5,
        pitch: baseCam.pitch + Math.cos(p * Math.PI * 2) * 1.4 - 1.4,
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
