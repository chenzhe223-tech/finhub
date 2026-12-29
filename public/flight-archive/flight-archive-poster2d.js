/* ==========================================================================
   FinHub Flight Archive — 2D Magazine Poster Studio (3:4 1080x1440, 2x Local)
   - Giant foreground-occluded display mileage bound to active filter
   - 5 curated magazine visual presets + custom user photo background blending
   - Pure local great-circle mini route topology + minimalist data capsules
   - Crisp bottom signature: By DAVYLAB (left) + dynamic Chinese/English tagline (right)
   - Zero CORS, zero debug labels, zero internal terminology
   ========================================================================== */
(function (root) {
  'use strict';

  const POSTER_W = 1080;
  const POSTER_H = 1440;

  const PRESETS = [
    {
      id: 'cobalt_clouds',
      name: '钴蓝云海',
      skyStops: ['#052E7A', '#0E4FB5', '#3B82DC', '#A6C8EE'],
      cloudColor: 'rgba(255,255,255,0.92)',
      cloudShadow: 'rgba(130,165,212,0.45)',
      heroText: '#FBE884',
      heroShadow: 'rgba(4,24,66,0.28)',
      routeColor: 'rgba(255,255,255,0.88)',
      routeDash: 'rgba(255,255,255,0.52)',
      nodeColor: '#FFFFFF',
      capsuleBg: 'rgba(248,249,250,0.86)',
      capsuleInk: '#111827',
      footerBg: '#F8F9FA',
      footerInk: '#111827',
      footerSub: '#4B5563',
      aircraftMode: 'daylight',
      isDark: false
    },
    {
      id: 'midnight_window',
      name: '暗夜舷窗',
      skyStops: ['#050811', '#0B1426', '#122645', '#1C3B63'],
      cloudColor: 'rgba(148,186,232,0.22)',
      cloudShadow: 'rgba(7,12,24,0.65)',
      heroText: '#F3CB6E',
      heroShadow: 'rgba(0,0,0,0.52)',
      routeColor: 'rgba(243,203,110,0.90)',
      routeDash: 'rgba(125,211,252,0.55)',
      nodeColor: '#FDE68A',
      capsuleBg: 'rgba(15,23,42,0.78)',
      capsuleInk: '#F8FAFC',
      footerBg: '#0B0D12',
      footerInk: '#F8FAFC',
      footerSub: '#94A3B8',
      aircraftMode: 'night',
      isDark: true
    },
    {
      id: 'minimal_gallery',
      name: '极简画廊',
      skyStops: ['#E8EDF4', '#F1F4F8', '#F8F9FA', '#DCE4EE'],
      cloudColor: 'rgba(255,255,255,0.78)',
      cloudShadow: 'rgba(148,163,184,0.25)',
      heroText: '#0F172A',
      heroShadow: 'rgba(15,23,42,0.08)',
      routeColor: 'rgba(29,78,216,0.82)',
      routeDash: 'rgba(185,28,28,0.56)',
      nodeColor: '#1D4ED8',
      capsuleBg: 'rgba(15,23,42,0.08)',
      capsuleInk: '#0F172A',
      footerBg: '#FFFFFF',
      footerInk: '#0F172A',
      footerSub: '#475569',
      aircraftMode: 'silver',
      isDark: false
    },
    {
      id: 'teal_film',
      name: '青绿胶片',
      skyStops: ['#092D36', '#14535E', '#2A7F85', '#92C7C4'],
      cloudColor: 'rgba(244,248,246,0.82)',
      cloudShadow: 'rgba(20,76,84,0.38)',
      heroText: '#F5E1B5',
      heroShadow: 'rgba(5,28,34,0.32)',
      routeColor: 'rgba(255,250,235,0.88)',
      routeDash: 'rgba(245,225,181,0.55)',
      nodeColor: '#FFFBEB',
      capsuleBg: 'rgba(248,249,250,0.86)',
      capsuleInk: '#0F2A30',
      footerBg: '#F8F9FA',
      footerInk: '#0F2A30',
      footerSub: '#3D5F66',
      aircraftMode: 'film',
      isDark: false
    },
    {
      id: 'pop_contrast',
      name: '高对比撞色',
      skyStops: ['#0B0D12', '#171C28', '#B82E1C', '#E0482A'],
      cloudColor: 'rgba(255,232,218,0.26)',
      cloudShadow: 'rgba(11,13,18,0.55)',
      heroText: '#F8FAFC',
      heroShadow: 'rgba(0,0,0,0.45)',
      routeColor: 'rgba(253,224,71,0.92)',
      routeDash: 'rgba(255,255,255,0.55)',
      nodeColor: '#FDE047',
      capsuleBg: 'rgba(11,13,18,0.82)',
      capsuleInk: '#F8FAFC',
      footerBg: '#0B0D12',
      footerInk: '#F8FAFC',
      footerSub: '#9CA3AF',
      aircraftMode: 'contrast',
      isDark: true
    }
  ];

  function getPreset(id) {
    return PRESETS.find((p) => p.id === id) || PRESETS[0];
  }

  function numberToCnSpan(n) {
    const map = { 1: '一', 2: '两', 3: '三', 4: '四', 5: '五', 6: '六', 7: '七', 8: '八', 9: '九', 10: '十', 11: '十一', 12: '十二', 13: '十三', 14: '十四', 15: '十五' };
    return map[n] || `${n}`;
  }

  function buildDynamicMeta(analytics, filters) {
    const kpi = (analytics && analytics.kpi) || {};
    const km = Math.round(kpi.totalDistanceKm || 0);
    const kmText = `${km.toLocaleString('en-US')} KM`;
    const laps = (kpi.earthLaps || 0).toFixed(1);
    const flights = kpi.flightCount || 0;
    const airports = kpi.airportCount || 0;
    const regions = kpi.regionCount || 0;

    const selYears = (filters && Array.isArray(filters.years) && filters.years.length)
      ? filters.years.slice().sort((a, b) => a - b)
      : [];

    let cnTagline = '';
    let enSub = 'FLIGHT ARCHIVE';
    if (selYears.length === 1) {
      cnTagline = `${selYears[0]} 飞越山海 · 绕地球${laps}圈`;
      enSub = `FLIGHT ARCHIVE ${selYears[0]}`;
    } else if (selYears.length > 1) {
      cnTagline = `${selYears[0]}–${selYears[selYears.length - 1]} 飞越山海 · 绕地球${laps}圈`;
      enSub = `FLIGHT ARCHIVE ${selYears[0]}–${selYears[selYears.length - 1]}`;
    } else if (kpi.minYear && kpi.maxYear && kpi.maxYear > kpi.minYear) {
      const span = kpi.maxYear - kpi.minYear + 1;
      cnTagline = `${numberToCnSpan(span)}年飞越山海 · 绕地球${laps}圈`;
      enSub = `FLIGHT ARCHIVE ${kpi.minYear}–${kpi.maxYear}`;
    } else if (kpi.minYear) {
      cnTagline = `${kpi.minYear} 飞越山海 · 绕地球${laps}圈`;
      enSub = `FLIGHT ARCHIVE ${kpi.minYear}`;
    } else {
      cnTagline = `飞越山海 · 绕地球${laps}圈`;
    }

    return {
      kmText,
      flightsLabel: `${flights} FLIGHTS`,
      airportsLabel: `${airports} AIRPORTS`,
      regionsLabel: `${regions} REGIONS`,
      cnTagline,
      enSub
    };
  }

  function drawRoundedRect(ctx, x, y, w, h, r) {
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

  function drawCloudLayer(ctx, W, H, preset) {
    // Soft cumulus cloud banks across lower half and horizon
    const banks = [
      { x: 160, y: 1020, r: 170 }, { x: 320, y: 1070, r: 195 }, { x: 80, y: 1150, r: 210 },
      { x: 520, y: 920, r: 155 }, { x: 640, y: 990, r: 210 }, { x: 960, y: 810, r: 180 },
      { x: 1010, y: 960, r: 220 }, { x: 450, y: 1210, r: 240 }, { x: 790, y: 1180, r: 230 },
      { x: 220, y: 1290, r: 220 }
    ];
    ctx.save();
    for (let i = 0; i < banks.length; i++) {
      const b = banks[i];
      // Shadow base
      const sg = ctx.createRadialGradient(b.x, b.y + b.r * 0.28, b.r * 0.1, b.x, b.y + b.r * 0.28, b.r * 1.12);
      sg.addColorStop(0, preset.cloudShadow);
      sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg;
      ctx.beginPath();
      ctx.arc(b.x, b.y + b.r * 0.28, b.r * 1.12, 0, Math.PI * 2);
      ctx.fill();

      // Sunlit crest
      const cg = ctx.createRadialGradient(b.x - b.r * 0.16, b.y - b.r * 0.18, b.r * 0.12, b.x, b.y, b.r);
      cg.addColorStop(0, preset.cloudColor);
      cg.addColorStop(0.62, preset.cloudColor);
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (preset.id === 'midnight_window') {
      // Subtle high-altitude stars
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      for (let s = 0; s < 55; s++) {
        const sx = ((s * 197 + 43) % (W - 40)) + 20;
        const sy = ((s * 131 + 29) % 720) + 20;
        const sr = (s % 3 === 0) ? 2.1 : 1.1;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawGiantHeroNumber(ctx, W, kmText, preset) {
    ctx.save();
    const targetW = W * 0.90;
    const compressX = 0.62; // Ultra-tall editorial condensed proportion
    const fontFamily = '"Impact", "Arial Narrow", "DIN Condensed", "Helvetica Neue", sans-serif';
    let fontSize = 370;
    ctx.font = `900 ${fontSize}px ${fontFamily}`;
    let measured = ctx.measureText(kmText).width * compressX;
    if (measured > targetW) {
      fontSize = Math.floor(fontSize * (targetW / measured));
      ctx.font = `900 ${fontSize}px ${fontFamily}`;
      measured = ctx.measureText(kmText).width * compressX;
    }

    const xCenter = W / 2;
    const yTop = 44;

    ctx.translate(xCenter, yTop);
    ctx.scale(compressX, 1.06);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.shadowColor = preset.heroShadow;
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = preset.heroText;
    ctx.fillText(kmText, 0, 0);
    ctx.restore();
  }

  function drawStarPin(ctx, x, y, r, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.quadraticCurveTo(x, y, x, y + r);
    ctx.quadraticCurveTo(x, y, x - r, y);
    ctx.quadraticCurveTo(x, y, x, y - r);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawMiniRouteTopology(ctx, W, H, analytics, preset) {
    const routes = (analytics && analytics.routes) || [];
    const airports = (analytics && analytics.airports) || [];
    if (!airports.length) return;

    // Pick top 6 most-visited hubs with valid coordinates for clean editorial constellation
    const topHubs = airports.filter((a) => Number.isFinite(a.lat) && Number.isFinite(a.lon)).slice(0, 6);
    if (!topHubs.length) return;

    // Project onto an airy left-to-mid sky box (x: 80..620, y: 520..950)
    const box = { x: 88, y: 540, w: 500, h: 370 };
    const pts = topHubs.map((ap, idx) => {
      // Shift lon around 105°E so China hubs sit upper-left-center cleanly
      let dLon = ap.lon - 105;
      while (dLon > 180) dLon -= 360;
      while (dLon < -180) dLon += 360;
      // Spread out tightly clustered hubs gracefully using deterministic editorial spacing
      let px = box.x + ((dLon + 140) / 280) * box.w;
      let py = box.y + ((65 - ap.lat) / 115) * box.h;
      px = Math.max(box.x, Math.min(box.x + box.w, px));
      py = Math.max(box.y, Math.min(box.y + box.h, py));
      return { ap, x: px, y: py, idx };
    });

    // Simple repulsion pass so IATA labels never collide
    for (let iter = 0; iter < 18; iter++) {
      for (let i = 0; i < pts.length; i++) {
        for (let j = i + 1; j < pts.length; j++) {
          const dx = pts[j].x - pts[i].x;
          const dy = pts[j].y - pts[i].y;
          const dist = Math.hypot(dx, dy) || 1;
          const minDist = 76;
          if (dist < minDist) {
            const push = (minDist - dist) * 0.5;
            const ux = dx / dist;
            const uy = dy / dist;
            pts[i].x -= ux * push;
            pts[i].y -= uy * push;
            pts[j].x += ux * push;
            pts[j].y += uy * push;
          }
        }
      }
    }

    const ptByIata = new Map(pts.map((p) => [p.ap.iata, p]));
    const primary = pts[0];

    ctx.save();
    // Draw graceful sweeping arcs between top hubs + horizon extensions
    const drawnPairs = new Set();
    const topRouteList = routes.slice(0, 12);
    for (let i = 0; i < topRouteList.length; i++) {
      const r = topRouteList[i];
      const p1 = ptByIata.get(r.a.iata);
      const p2 = ptByIata.get(r.b.iata);
      if (!p1 || !p2 || p1 === p2) continue;
      const key = p1.idx < p2.idx ? `${p1.idx}-${p2.idx}` : `${p2.idx}-${p1.idx}`;
      if (drawnPairs.has(key)) continue;
      drawnPairs.add(key);

      const mx = (p1.x + p2.x) / 2;
      const my = (p1.y + p2.y) / 2 - Math.min(130, Math.hypot(p2.x - p1.x, p2.y - p1.y) * 0.36);

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.quadraticCurveTo(mx, my, p2.x, p2.y);
      ctx.strokeStyle = i % 2 === 0 ? preset.routeColor : preset.routeDash;
      ctx.lineWidth = i < 3 ? 2.1 : 1.5;
      ctx.setLineDash(i % 2 === 1 ? [6, 6] : []);
      ctx.stroke();
    }

    // Add 3 graceful off-frame global flight arcs emanating from primary hub (like reference image 1)
    const sweepTargets = [
      { tx: -30, ty: 560, lift: 90, dash: false },
      { tx: -30, ty: 685, lift: 75, dash: false },
      { tx: W + 20, ty: 575, lift: 145, dash: true }
    ];
    sweepTargets.forEach((sw) => {
      ctx.beginPath();
      ctx.moveTo(primary.x, primary.y);
      ctx.quadraticCurveTo((primary.x + sw.tx) / 2, Math.min(primary.y, sw.ty) - sw.lift, sw.tx, sw.ty);
      ctx.strokeStyle = sw.dash ? preset.routeDash : preset.routeColor;
      ctx.lineWidth = 1.6;
      ctx.setLineDash(sw.dash ? [6, 6] : []);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Draw diamond star pins and crisp non-overlapping IATA codes
    ctx.font = '600 22px "Inter", "SF Pro Display", "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    pts.forEach((p, idx) => {
      drawStarPin(ctx, p.x, p.y, idx === 0 ? 11 : 9, preset.nodeColor);
      ctx.fillStyle = preset.nodeColor;
      ctx.textAlign = idx === 0 ? 'center' : (p.x < primary.x ? 'right' : 'center');
      const ox = idx === 0 ? 0 : (p.x < primary.x ? -16 : 0);
      const oy = idx === 0 ? -24 : (p.y > primary.y + 40 ? 24 : -22);
      ctx.fillText(p.ap.iata, p.x + ox, p.y + oy);
    });
    ctx.restore();
  }

  // Procedural high-craft foreground widebody airliner (nose + fuselage + tall swept sharklet winglet)
  // Positioned so the tall swept winglet rises up to y=310 and physically occludes the giant KM digits!
  function drawForegroundAirliner(ctx, W, H, preset) {
    ctx.save();
    const isNight = preset.aircraftMode === 'night';
    const isContrast = preset.aircraftMode === 'contrast';

    const bodyLight = isNight ? '#CBD5E1' : (isContrast ? '#F8FAFC' : '#FFFFFF');
    const bodyMid = isNight ? '#64748B' : (isContrast ? '#CBD5E1' : '#DCE4EE');
    const bodyDark = isNight ? '#1E293B' : (isContrast ? '#475569' : '#7E91A8');
    const cockpitGlass = '#0B1320';

    // 1. Far turbofan engine nacelle behind fuselage
    ctx.save();
    ctx.translate(645, 905);
    ctx.rotate(-0.18);
    const engGrad = ctx.createLinearGradient(0, -68, 0, 68);
    engGrad.addColorStop(0, bodyLight);
    engGrad.addColorStop(0.55, bodyMid);
    engGrad.addColorStop(1, bodyDark);
    ctx.fillStyle = engGrad;
    ctx.beginPath();
    ctx.ellipse(38, 0, 108, 66, 0, 0, Math.PI * 2);
    ctx.fill();
    // Intake fan dark ring
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.ellipse(-46, 0, 32, 54, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = bodyLight;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    // 2. Tall swept starboard wing + sharklet winglet rising up into the giant KM title (occlusion!)
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.28)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetX = -10;
    ctx.shadowOffsetY = 8;

    const wingGrad = ctx.createLinearGradient(680, 310, 960, 860);
    wingGrad.addColorStop(0, bodyLight);
    wingGrad.addColorStop(0.55, bodyMid);
    wingGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = wingGrad;
    ctx.beginPath();
    // Wing root at fuselage back -> sweeps sharply up-left to graceful curved sharklet tip at (735, 312)
    ctx.moveTo(765, 865);
    ctx.lineTo(682, 465);
    ctx.quadraticCurveTo(674, 412, 718, 344);
    ctx.quadraticCurveTo(732, 322, 742, 312); // Winglet apex occluding the giant number!
    ctx.quadraticCurveTo(734, 368, 742, 422);
    ctx.lineTo(962, 835);
    ctx.closePath();
    ctx.fill();

    // Wing leading-edge highlight rim
    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(766, 862);
    ctx.lineTo(683, 465);
    ctx.quadraticCurveTo(676, 412, 742, 312);
    ctx.stroke();

    // Subtle flap/panel line on wing
    ctx.strokeStyle = 'rgba(15,23,42,0.18)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(718, 495);
    ctx.lineTo(895, 822);
    ctx.stroke();
    ctx.restore();

    // 3. Main widebody fuselage nose & forward cabin entering from right edge
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.30)';
    ctx.shadowBlur = 32;
    ctx.shadowOffsetY = 14;

    const fuseGrad = ctx.createLinearGradient(680, 820, 740, 1185);
    fuseGrad.addColorStop(0, bodyLight);
    fuseGrad.addColorStop(0.48, bodyLight);
    fuseGrad.addColorStop(0.72, bodyMid);
    fuseGrad.addColorStop(1, bodyDark);

    ctx.fillStyle = fuseGrad;
    ctx.beginPath();
    // Radome nose around (452, 1135), sweeping smoothly back-right past W=1080
    ctx.moveTo(W + 30, 800);
    ctx.lineTo(755, 892);
    ctx.quadraticCurveTo(605, 938, 520, 1022);
    ctx.quadraticCurveTo(458, 1084, 452, 1138); // Nose tip
    ctx.quadraticCurveTo(456, 1184, 540, 1192);
    ctx.quadraticCurveTo(670, 1198, W + 30, 1110);
    ctx.closePath();
    ctx.fill();

    // Cockpit wrap-around A350-style black mask & 4-pane windshield
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = cockpitGlass;
    ctx.beginPath();
    ctx.moveTo(506, 1046);
    ctx.quadraticCurveTo(558, 1018, 622, 1030);
    ctx.quadraticCurveTo(632, 1045, 620, 1068);
    ctx.quadraticCurveTo(558, 1084, 504, 1072);
    ctx.quadraticCurveTo(498, 1058, 506, 1046);
    ctx.closePath();
    ctx.fill();

    // Cockpit glazing reflections & mullions
    ctx.strokeStyle = 'rgba(186,230,253,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(525, 1046);
    ctx.lineTo(548, 1071);
    ctx.moveTo(568, 1031);
    ctx.lineTo(576, 1072);
    ctx.moveTo(602, 1034);
    ctx.lineTo(606, 1068);
    ctx.stroke();

    // Forward L1 cabin door outline
    ctx.strokeStyle = 'rgba(15,23,42,0.32)';
    ctx.lineWidth = 2;
    ctx.save();
    ctx.translate(722, 1062);
    ctx.rotate(-0.18);
    drawRoundedRect(ctx, -22, -46, 44, 92, 12);
    ctx.stroke();
    ctx.fillStyle = cockpitGlass;
    ctx.beginPath();
    ctx.ellipse(0, -18, 6, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Row of passenger cabin windows
    for (let w = 0; w < 14; w++) {
      const wx = 786 + w * 23;
      const wy = 1046 - w * 4.6;
      if (wx > W + 10) break;
      ctx.fillStyle = isNight ? '#FDE68A' : '#1E293B';
      ctx.beginPath();
      ctx.ellipse(wx, wy, 5.2, 8.2, -0.15, 0, Math.PI * 2);
      ctx.fill();
    }

    // Near lower turbofan engine entering bottom-right corner
    ctx.save();
    ctx.translate(1045, 1235);
    ctx.rotate(-0.14);
    ctx.fillStyle = engGrad;
    ctx.beginPath();
    ctx.ellipse(18, 0, 88, 62, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0B1320';
    ctx.beginPath();
    ctx.ellipse(-42, 0, 26, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = bodyLight;
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.restore();

    ctx.restore();
    ctx.restore();
  }

  function drawDataCapsules(ctx, W, H, meta, preset) {
    const items = [meta.flightsLabel, meta.airportsLabel, meta.regionsLabel];
    ctx.save();
    ctx.font = '700 20px "Inter", "SF Pro Display", "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    let x = 44;
    const y = H - 186;
    const h = 44;
    for (let i = 0; i < items.length; i++) {
      const label = items[i];
      const tw = ctx.measureText(label).width;
      const w = Math.ceil(tw + 34);
      drawRoundedRect(ctx, x, y, w, h, 22);
      ctx.fillStyle = preset.capsuleBg;
      ctx.fill();
      ctx.strokeStyle = preset.isDark ? 'rgba(255,255,255,0.18)' : 'rgba(15,23,42,0.10)';
      ctx.lineWidth = 1.2;
      ctx.stroke();

      ctx.fillStyle = preset.capsuleInk;
      ctx.fillText(label, x + 17, y + h / 2 + 1);
      x += w + 14;
    }
    ctx.restore();
  }

  function drawEditorialFooter(ctx, W, H, meta, preset) {
    const footH = 104;
    const footY = H - footH;
    ctx.save();
    ctx.fillStyle = preset.footerBg;
    ctx.fillRect(0, footY, W, footH);

    // Subtle hairline divider
    ctx.fillStyle = preset.isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(0, footY, W, 1);

    // Left: restrained brand endorsement
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = preset.footerInk;
    ctx.font = '500 26px "Inter", "Helvetica Neue", sans-serif';
    ctx.fillText('By ', 44, footY + footH / 2 + 1);
    const byW = ctx.measureText('By ').width;
    ctx.font = '800 26px "Inter", "Helvetica Neue", sans-serif';
    ctx.fillText('DAVYLAB', 44 + byW, footY + footH / 2 + 1);

    // Right: dynamic Chinese tagline + English subtitle
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillStyle = preset.footerInk;
    ctx.font = '700 22px "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif';
    ctx.fillText(meta.cnTagline, W - 44, footY + 24);

    ctx.fillStyle = preset.footerSub;
    ctx.font = '600 17px "Inter", "SF Pro Display", "Segoe UI", sans-serif';
    ctx.fillText(meta.enSub, W - 44, footY + 58);
    ctx.restore();
  }

  function drawCustomBgPhoto(ctx, W, H, img, preset) {
    const coverH = H - 104;
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max(W / iw, coverH / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (W - dw) / 2;
    const dy = (coverH - dh) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, coverH);
    ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    // Editorial tonal scrim so giant typography & route arcs remain razor sharp
    const scrim = ctx.createLinearGradient(0, 0, 0, coverH);
    scrim.addColorStop(0, preset.isDark ? 'rgba(5,8,17,0.48)' : 'rgba(6,36,92,0.34)');
    scrim.addColorStop(0.55, 'rgba(0,0,0,0.12)');
    scrim.addColorStop(1, preset.isDark ? 'rgba(5,8,17,0.58)' : 'rgba(6,24,58,0.32)');
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, coverH);
    ctx.restore();
  }

  function renderPoster(canvas, analytics, options) {
    const opts = options || {};
    const preset = getPreset(opts.presetId);
    const meta = buildDynamicMeta(analytics, opts.filters);

    if (canvas.width !== POSTER_W) canvas.width = POSTER_W;
    if (canvas.height !== POSTER_H) canvas.height = POSTER_H;
    const ctx = canvas.getContext('2d');

    // 1. Background sky or user-uploaded custom photo
    if (opts.customBgImage) {
      drawCustomBgPhoto(ctx, POSTER_W, POSTER_H, opts.customBgImage, preset);
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, POSTER_H - 104);
      const stops = preset.skyStops;
      stops.forEach((col, i) => grad.addColorStop(i / Math.max(1, stops.length - 1), col));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, POSTER_W, POSTER_H - 104);
      drawCloudLayer(ctx, POSTER_W, POSTER_H - 104, preset);
    }

    // 2. Giant foreground-occluded display mileage
    drawGiantHeroNumber(ctx, POSTER_W, meta.kmText, preset);

    // 3. Pure local great-circle route mini-topology
    drawMiniRouteTopology(ctx, POSTER_W, POSTER_H, analytics, preset);

    // 4. Foreground occluding aircraft layer (winglet cuts across giant KM text!)
    if (!opts.customBgImage || opts.keepForegroundAircraft !== false) {
      drawForegroundAirliner(ctx, POSTER_W, POSTER_H, preset);
    }

    // 5. Minimalist data capsules
    drawDataCapsules(ctx, POSTER_W, POSTER_H, meta, preset);

    // 6. Clean editorial footer (By DAVYLAB + dynamic tagline)
    drawEditorialFooter(ctx, POSTER_W, POSTER_H, meta, preset);

    return {
      width: POSTER_W,
      height: POSTER_H,
      presetId: preset.id,
      meta,
      renderedTexts: [meta.kmText, meta.flightsLabel, meta.airportsLabel, meta.regionsLabel, 'By DAVYLAB', meta.cnTagline, meta.enSub]
    };
  }

  function exportPosterPng(analytics, options) {
    if (typeof document === 'undefined') return null;
    const off = document.createElement('canvas');
    off.width = POSTER_W;
    off.height = POSTER_H;
    const result = renderPoster(off, analytics, options);
    const url = off.toDataURL('image/png');
    const a = document.createElement('a');
    const yrTag = (options && options.filters && options.filters.years && options.filters.years.length)
      ? options.filters.years.join('-')
      : 'all';
    a.download = `finhub-flight-archive-poster-${yrTag}.png`;
    a.href = url;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return result;
  }

  const api = {
    POSTER_W,
    POSTER_H,
    PRESETS,
    getPreset,
    buildDynamicMeta,
    renderPoster,
    exportPosterPng
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.FinHubFlightPoster2D = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
