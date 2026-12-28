/* FinHub Global Security — 6-Layer Architectural 3D Paper-Cut Diorama Engine
 * Pure Canvas 2D zero-CORS 60fps 3D relief engine powering:
 *   1. Main page interactive 3D papercraft stage (drag parallax + live loop)
 *   2. Poster Studio 3D Diorama mode (2x/3x HD static PNG + 6s 60fps WebM/MP4 video)
 * Strict Zero-Beige materials: Museum Gallery Paper-Cut (#F4F6F9) & Obsidian Relief (#0B0E15)
 */
(function () {
  'use strict';

  const MATERIALS = {
    paper_white: {
      id: 'paper_white',
      zh: '美术馆纯白纸雕',
      isDark: false,
      bgCenter: '#F7F9FC',
      bgEdge: '#E6ECF3',
      frameOuter: '#FFFFFF',
      frameMid: '#EEF2F7',
      frameEdge: 'rgba(255,255,255,0.92)',
      frameStroke: '#D5DEE9',
      oceanTop: '#DFE8F2',
      oceanBot: '#CEDCEB',
      gridCol: 'rgba(100,116,139,0.16)',
      landShadow: 'rgba(15,23,42,0.16)',
      landSide: '#C7D3E1',
      landMid: '#E3EAF2',
      landTop: '#FFFFFF',
      landCutEdge: 'rgba(255,255,255,0.95)',
      landOutline: '#B9C7D8',
      ink: '#111827',
      sub: '#4B5563',
      muted: '#64748B',
      chipBg: 'rgba(255,255,255,0.94)',
      chipBorder: 'rgba(15,23,42,0.14)',
      navalFill: '#1D4ED8',
      navalTop: '#3B82F6',
      navalSide: '#1E3A8A',
      capitalArc: '#7C3AED',
      sweepColor: 'rgba(255,255,255,0.34)',
      grainCol: 'rgba(15,23,42,0.032)'
    },
    obsidian_relief: {
      id: 'obsidian_relief',
      zh: '黑曜石立体纸雕',
      isDark: true,
      bgCenter: '#121723',
      bgEdge: '#07090F',
      frameOuter: '#171E2E',
      frameMid: '#111622',
      frameEdge: 'rgba(226,232,240,0.22)',
      frameStroke: '#28344B',
      oceanTop: '#0D1422',
      oceanBot: '#090E18',
      gridCol: 'rgba(148,163,184,0.13)',
      landShadow: 'rgba(0,0,0,0.52)',
      landSide: '#131C2D',
      landMid: '#1C283E',
      landTop: '#26344E',
      landCutEdge: 'rgba(203,213,225,0.26)',
      landOutline: '#334566',
      ink: '#F8FAFC',
      sub: '#CBD5E1',
      muted: '#94A3B8',
      chipBg: 'rgba(15,20,32,0.92)',
      chipBorder: 'rgba(148,163,184,0.26)',
      navalFill: '#3B82F6',
      navalTop: '#60A5FA',
      navalSide: '#1D4ED8',
      capitalArc: '#A78BFA',
      sweepColor: 'rgba(148,197,255,0.14)',
      grainCol: 'rgba(255,255,255,0.025)'
    }
  };

  // Architectural Morandi / refined tactile palette for 3D chokepoint paper pillars
  function pillarPalette(score, isDark) {
    const s = Number(score) || 0;
    if (s >= 75) return { top: '#C84B4B', left: '#9E3131', right: '#742020', glow: '#EF4444' };
    if (s >= 60) return { top: '#DF6D4F', left: '#C2563A', right: '#963E28', glow: '#F97316' };
    if (s >= 45) return { top: '#E59B56', left: '#C97E3B', right: '#9D5E26', glow: '#F59E0B' };
    if (s >= 30) return { top: isDark ? '#5A9BD4' : '#4E82B4', left: '#396895', right: '#284C6F', glow: '#38BDF8' };
    return { top: '#3B948D', left: '#2A7570', right: '#1D5652', glow: '#10B981' };
  }

  const WORLD_CONTINENTS = [
    [[-168, 66], [-140, 70], [-115, 68], [-82, 62], [-64, 46], [-70, 41], [-81, 25], [-97, 25], [-90, 15], [-79, 9], [-85, 10], [-105, 20], [-117, 32], [-125, 49], [-145, 60]],
    [[-52, 60], [-42, 60], [-20, 72], [-25, 81], [-55, 79], [-58, 68]],
    [[-79, 9], [-62, 10], [-50, 0], [-35, -8], [-40, -22], [-53, -34], [-67, -55], [-74, -50], [-71, -18], [-81, -5]],
    [[-9, 36], [-9, 43], [-2, 48], [2, 51], [8, 54], [12, 58], [22, 69], [42, 68], [58, 62], [44, 48], [38, 45], [29, 41], [23, 37], [15, 38], [12, 44], [5, 43], [-5, 36]],
    [[-6, 50], [1, 51], [-1, 58], [-6, 57]],
    [[-17, 15], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 12], [41, -3], [40, -15], [33, -26], [20, -35], [14, -22], [10, -2], [-5, 5], [-16, 11]],
    [[27, 41], [42, 42], [52, 47], [60, 62], [85, 72], [125, 72], [168, 66], [162, 55], [140, 52], [130, 41], [122, 39], [121, 31], [114, 22], [108, 16], [104, 2], [99, 8], [92, 22], [80, 8], [72, 20], [66, 25], [56, 26], [48, 30], [59, 22], [44, 13], [35, 29], [36, 37]],
    [[130, 31], [136, 34], [141, 38], [145, 44], [140, 42], [134, 35]],
    [[96, 5], [105, -6], [115, -8], [125, -8], [118, 2], [109, 1]],
    [[114, -22], [129, -14], [142, -11], [153, -26], [149, -38], [135, -35], [115, -34]]
  ];

  const TRADE_ROUTES = [
    { id: 'asia-eu', chokepointId: 'bab-el-mandeb', speed: 0.24, points: [[121.5, 31.2], [114.2, 22.3], [101.2, 2.5], [72.0, 12.0], [43.3, 12.6], [32.3, 30.8], [4.5, 51.9]] },
    { id: 'gulf-asia', chokepointId: 'hormuz', speed: 0.28, points: [[56.3, 26.5], [68.0, 18.0], [80.0, 6.0], [101.2, 2.5], [119.5, 24.1], [139.7, 35.6]] },
    { id: 'transpacific', chokepointId: 'taiwan-strait', speed: 0.21, points: [[121.5, 31.2], [139.7, 35.6], [175.0, 38.0], [-145.0, 36.0], [-118.2, 33.7]] },
    { id: 'panama-us', chokepointId: 'panama', speed: 0.30, points: [[-95.0, 29.0], [-79.7, 9.1], [-105.0, 14.0], [-135.0, 24.0]] },
    { id: 'blacksea-med', chokepointId: 'bosphorus', speed: 0.34, points: [[33.0, 44.5], [29.1, 41.1], [23.5, 36.0], [14.0, 36.5], [-5.5, 36.0]] }
  ];

  const CAPITAL_ARCS = [
    { from: [105.0, 15.0], to: [-74.0, 40.7], peakZ: 74, phase: 0.0 },
    { from: [13.4, 52.5],  to: [8.5, 47.4],   peakZ: 48, phase: 0.28 },
    { from: [55.3, 25.2],  to: [-0.1, 51.5],  peakZ: 64, phase: 0.55 },
    { from: [127.0, 37.5], to: [139.7, 35.6], peakZ: 44, phase: 0.78 }
  ];

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function easeOutCubic(x) { const c = clamp(x, 0, 1); return 1 - Math.pow(1 - c, 3); }

  function rRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r || 0, Math.max(0, w / 2), Math.max(0, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function measureW(ctx, str) {
    const s = String(str == null ? '' : str);
    const m = ctx.measureText(s);
    if (m && typeof m.width === 'number' && Number.isFinite(m.width) && m.width > 0) return m.width;
    const fm = /(\d+(?:\.\d+)?)px/.exec(ctx.font || '');
    const px = fm ? parseFloat(fm[1]) : 12;
    let w = 0;
    for (const ch of s) w += ch.charCodeAt(0) > 127 ? px * 1.0 : px * 0.56;
    return w;
  }

  function samplePolyline(pts, t01) {
    if (!pts || pts.length < 2) return pts?.[0] || [0, 0];
    const segs = [];
    let total = 0;
    for (let i = 0; i < pts.length - 1; i++) {
      const len = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
      segs.push(len);
      total += len;
    }
    if (total <= 0) return pts[0];
    let target = clamp(t01, 0, 1) * total;
    for (let i = 0; i < segs.length; i++) {
      if (target <= segs[i] || i === segs.length - 1) {
        const f = segs[i] > 0 ? target / segs[i] : 0;
        return [
          pts[i][0] + (pts[i + 1][0] - pts[i][0]) * f,
          pts[i][1] + (pts[i + 1][1] - pts[i][1]) * f
        ];
      }
      target -= segs[i];
    }
    return pts[pts.length - 1];
  }

  // Subtle deterministic paper fiber grain (no external image, zero CORS)
  function drawPaperGrain(ctx, x, y, w, h, color) {
    ctx.fillStyle = color;
    let seed = 1337;
    const dots = Math.min(260, Math.floor((w * h) / 2400));
    for (let i = 0; i < dots; i++) {
      seed = (seed * 16807) % 2147483647;
      const rx = (seed % 1000) / 1000;
      seed = (seed * 16807) % 2147483647;
      const ry = (seed % 1000) / 1000;
      ctx.fillRect(x + rx * w, y + ry * h, 1.4, 1.4);
    }
  }

  // ==================== Core 6-Layer 3D Paper-Cut Renderer ====================
  function renderDioramaStage(ctx, box, snap, opts = {}) {
    const { x, y, w, h } = box;
    const mat = MATERIALS[opts.material] || MATERIALS.paper_white;
    const layers = Object.assign({ trade: true, aviation: true, naval: true, capital: true }, opts.layers || {});
    const tRaw = typeof opts.timeSec === 'number' ? opts.timeSec : 2.6;
    const cycleT = ((tRaw % 6.0) + 6.0) % 6.0;
    const isStatic = Boolean(opts.staticSnapshot);

    // Entrance growth (0..1.35s) + calm museum hover sway (1.35..6.0s)
    const grow = isStatic ? 1 : easeOutCubic(Math.min(1, cycleT / 1.35));
    const orbitPhase = isStatic ? 0.35 : (cycleT / 6.0) * Math.PI * 2;
    const pitchDeg = clamp(15 + Math.sin(orbitPhase) * 2.6 + (opts.dragPitch || 0), 4, 28);
    const yawDeg = clamp(Math.cos(orbitPhase) * 4.2 + (opts.dragYaw || 0), -14, 14);
    const pitchRad = (pitchDeg * Math.PI) / 180;
    const yawRad = (yawDeg * Math.PI) / 180;

    ctx.save();
    rRect(ctx, x, y, w, h, opts.radius != null ? opts.radius : 14);
    ctx.clip();

    // L0: Gallery paper backdrop with radial glow + fine grain
    const bgGrad = ctx.createRadialGradient(x + w * 0.42, y + h * 0.35, 20, x + w * 0.5, y + h * 0.5, Math.max(w, h) * 0.85);
    bgGrad.addColorStop(0, mat.bgCenter);
    bgGrad.addColorStop(1, mat.bgEdge);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(x, y, w, h);
    drawPaperGrain(ctx, x, y, w, h, mat.grainCol);

    // L1–L2: 2-tier stepped recessed cut-paper architectural mat frames
    const pad1 = Math.max(10, Math.round(Math.min(w, h) * 0.028));
    const pad2 = pad1 + Math.max(8, Math.round(Math.min(w, h) * 0.022));
    const legendReserve = 24;

    // Frame Layer 1 shadow + card
    ctx.fillStyle = mat.landShadow;
    rRect(ctx, x + pad1 + 5, y + pad1 + 7, w - pad1 * 2, h - pad1 * 2 - legendReserve, 12);
    ctx.fill();
    ctx.fillStyle = mat.frameOuter;
    rRect(ctx, x + pad1, y + pad1, w - pad1 * 2, h - pad1 * 2 - legendReserve, 12);
    ctx.fill();
    ctx.strokeStyle = mat.frameStroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Inner recessed basin (L2 cut-out window)
    const bx = x + pad2;
    const by = y + pad2;
    const bw = w - pad2 * 2;
    const bh = h - pad2 * 2 - legendReserve;

    const oceanGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
    oceanGrad.addColorStop(0, mat.oceanTop);
    oceanGrad.addColorStop(1, mat.oceanBot);
    ctx.fillStyle = oceanGrad;
    rRect(ctx, bx, by, bw, bh, 9);
    ctx.fill();

    // Inner cut-paper rim bevel shadow (45° top-left light source)
    ctx.save();
    rRect(ctx, bx, by, bw, bh, 9);
    ctx.clip();

    // Top-left recessed cast shadow from L2 frame onto ocean basin
    ctx.fillStyle = mat.isDark ? 'rgba(0,0,0,0.34)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(bx, by, bw, 9);
    ctx.fillRect(bx, by, 9, bh);

    // 3D Projection helper: maps (lon, lat, z) into the tilted paper-cut basin
    const cx = bx + bw * 0.5;
    const cy = by + bh * 0.53;
    const scaleX = bw * 0.92;
    const scaleY = bh * 0.90;
    const zUnit = Math.min(bw, bh) / 420;

    function project3D(lon, lat, z = 0) {
      // Normalized plane coordinates u in [-0.5, 0.5], v in [-0.5, 0.5]
      const u = (lon / 360);
      const v = ((10 - clamp(lat, -58, 78)) / 136);
      // Subtle 3D tilt around center (yaw + pitch foreshortening)
      const xr = u * Math.cos(yawRad) - v * Math.sin(yawRad) * 0.35;
      const yr = v * Math.cos(pitchRad) + u * Math.sin(yawRad) * 0.14;
      const persp = 1 + yr * 0.14;
      const sx = cx + xr * scaleX * persp - z * Math.sin(yawRad) * 0.55 * zUnit;
      const sy = cy + yr * scaleY * persp - z * Math.cos(pitchRad) * 0.95 * zUnit;
      return [sx, sy];
    }

    // Isometric / tilted graticule grid
    ctx.strokeStyle = mat.gridCol;
    ctx.lineWidth = 0.75;
    for (let lon = -150; lon <= 150; lon += 30) {
      ctx.beginPath();
      for (let lat = -55; lat <= 75; lat += 15) {
        const [gx, gy] = project3D(lon, lat, 0);
        if (lat === -55) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
    }
    for (let lat = -30; lat <= 60; lat += 30) {
      ctx.beginPath();
      for (let lon = -170; lon <= 170; lon += 20) {
        const [gx, gy] = project3D(lon, lat, 0);
        if (lon === -170) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
    }

    // L3: Multi-strata 3D Paper-Cut Relief Continents
    const landLift = 7.5 * grow;
    const drawContinentLayer = (zLevel, dx, dy, fill, stroke, strokeW) => {
      ctx.fillStyle = fill;
      if (stroke) {
        ctx.strokeStyle = stroke;
        ctx.lineWidth = strokeW || 0.8;
      }
      for (const poly of WORLD_CONTINENTS) {
        ctx.beginPath();
        poly.forEach((pt, idx) => {
          const [px, py] = project3D(pt[0], pt[1], zLevel);
          if (idx === 0) ctx.moveTo(px + dx, py + dy);
          else ctx.lineTo(px + dx, py + dy);
        });
        ctx.closePath();
        ctx.fill();
        if (stroke) ctx.stroke();
      }
    };

    // Cast shadow onto ocean (45° top-left light -> shadow bottom-right)
    drawContinentLayer(0, 6.5 * grow, 8.5 * grow, mat.landShadow, null, 0);
    // Paper wall stratum 1 (bottom thickness)
    drawContinentLayer(landLift * 0.35, 1.5, 2.2, mat.landSide, null, 0);
    // Paper wall stratum 2 (mid card)
    drawContinentLayer(landLift * 0.7, 0.6, 1.0, mat.landMid, null, 0);
    // Top crisp paper surface + white cut-edge highlight
    drawContinentLayer(landLift, 0, 0, mat.landTop, mat.landOutline, 0.85);
    drawContinentLayer(landLift + 0.5, -0.4, -0.4, 'rgba(0,0,0,0)', mat.landCutEdge, 0.65);

    // L4A: Trade Routes + Animated Cargo Light Particles
    const cps = snap?.flows?.trade?.chokepoints || [];
    if (layers.trade) {
      for (let ri = 0; ri < TRADE_ROUTES.length; ri++) {
        const r = TRADE_ROUTES[ri];
        const cp = cps.find(c => c.id === r.chokepointId);
        const pp = pillarPalette(cp?.riskScore ?? 50, mat.isDark);

        ctx.strokeStyle = pp.glow;
        ctx.globalAlpha = mat.isDark ? 0.45 : 0.42;
        ctx.lineWidth = 1.6;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        r.points.forEach((pt, idx) => {
          const [px, py] = project3D(pt[0], pt[1], 2);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;

        // 2 luminous particles gliding along each maritime corridor
        for (let k = 0; k < 2; k++) {
          const frac = ((cycleT * r.speed + k * 0.5 + ri * 0.13) % 1 + 1) % 1;
          const pos = samplePolyline(r.points, frac);
          const [px, py] = project3D(pos[0], pos[1], 3.5);
          ctx.fillStyle = pp.glow + '44';
          ctx.beginPath(); ctx.arc(px, py, 5.2, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.arc(px, py, 2.2, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    // L4B: Aviation Sensitive FIR Floating Frosted Plates (z = 22)
    const zones = snap?.flows?.aviation?.zones || [];
    if (layers.aviation) {
      for (const z of zones) {
        if (!z.bbox) continue;
        const col = z.notamLevel === 1 ? '#DC2626' : z.notamLevel === 2 ? '#D97706' : '#0284C7';
        const corners = [
          [z.bbox.lomin, z.bbox.lamax],
          [z.bbox.lomax, z.bbox.lamax],
          [z.bbox.lomax, z.bbox.lamin],
          [z.bbox.lomin, z.bbox.lamin]
        ];
        // Soft ground shadow
        ctx.fillStyle = mat.isDark ? 'rgba(0,0,0,0.28)' : 'rgba(15,23,42,0.08)';
        ctx.beginPath();
        corners.forEach((pt, i) => {
          const [px, py] = project3D(pt[0], pt[1], landLift + 1);
          if (i === 0) ctx.moveTo(px + 6, py + 7);
          else ctx.lineTo(px + 6, py + 7);
        });
        ctx.closePath();
        ctx.fill();

        // Floating frosted plate
        const zPlate = (18 + Math.sin(orbitPhase + z.notamLevel) * 2) * grow;
        ctx.fillStyle = col + (mat.isDark ? '24' : '1C');
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([5, 3]);
        ctx.beginPath();
        corners.forEach((pt, i) => {
          const [px, py] = project3D(pt[0], pt[1], zPlate);
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // L4C: 3D Paper-Cut Chokepoint Pillars (sorted back-to-front by lat descending for painter's order)
    const placedLabels = [];
    const labelPx = bw >= 860 ? 11.5 : 10.5;
    ctx.font = `700 ${labelPx}px "PingFang SC", "Inter", sans-serif`;

    function tryDrawTag(anchorX, anchorY, text, fg, borderCol, dirs, groupId) {
      const tw = measureW(ctx, text);
      const pw = tw + 10;
      const ph = labelPx + 6;
      let pick = null;
      for (const [dx, dy] of dirs) {
        const lx = clamp(anchorX + dx, bx + 4, bx + bw - pw - 4);
        const ly = clamp(anchorY + dy, by + 4, by + bh - ph - 4);
        const clash = placedLabels.some(p =>
          lx < p.x + p.w + 4 && lx + pw + 4 > p.x && ly < p.y + p.h + 3 && ly + ph + 3 > p.y
        );
        if (!clash) {
          pick = { x: lx, y: ly, w: pw, h: ph };
          break;
        }
      }
      if (!pick) return;
      placedLabels.push(pick);

      ctx.fillStyle = mat.chipBg;
      rRect(ctx, pick.x, pick.y, pick.w, pick.h, 4);
      ctx.fill();
      ctx.strokeStyle = borderCol || mat.chipBorder;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.fillStyle = fg;
      const baseY = pick.y + labelPx + 1;
      if (opts.auditor && typeof opts.auditor.drawTrackedText === 'function') {
        opts.auditor.drawTrackedText(ctx, text, pick.x + 5, baseY, tw + 2, {
          group: groupId,
          minX: pick.x,
          maxX: pick.x + pick.w
        });
      } else {
        ctx.fillText(text, pick.x + 5, baseY);
      }
    }

    if (layers.trade) {
      const sortedCps = [...cps].sort((a, b) => b.lat - a.lat);
      sortedCps.forEach((cp, idx) => {
        const stagger = isStatic ? 1 : easeOutCubic(clamp((cycleT - idx * 0.08) / 1.05, 0, 1));
        const pH = (18 + (cp.riskScore / 100) * 56) * stagger;
        const halfW = Math.max(5.5, Math.min(9.5, bw * 0.009));
        const depthY = halfW * 0.56;
        const [baseX, baseY] = project3D(cp.lon, cp.lat, landLift * 0.6);
        const [topX, topY] = project3D(cp.lon, cp.lat, landLift * 0.6 + pH);
        const pp = pillarPalette(cp.riskScore, mat.isDark);

        // Pulse ring on ocean for elevated chokepoints
        if (cp.riskScore >= 55) {
          const pulse = ((cycleT * 0.55 + idx * 0.25) % 1);
          const rad = 7 + pulse * 14;
          ctx.strokeStyle = pp.glow;
          ctx.globalAlpha = (1 - pulse) * 0.55;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.ellipse(baseX, baseY, rad, rad * 0.55, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
        }

        // 45° Cast shadow onto ocean/continent
        ctx.fillStyle = mat.isDark ? 'rgba(0,0,0,0.42)' : 'rgba(15,23,42,0.16)';
        ctx.beginPath();
        ctx.moveTo(baseX - halfW, baseY);
        ctx.lineTo(baseX + halfW, baseY);
        ctx.lineTo(baseX + halfW + pH * 0.42 * zUnit, baseY + pH * 0.34 * zUnit + depthY);
        ctx.lineTo(baseX - halfW + pH * 0.42 * zUnit, baseY + pH * 0.34 * zUnit + depthY);
        ctx.closePath();
        ctx.fill();

        // Left face (lit side)
        ctx.fillStyle = pp.left;
        ctx.beginPath();
        ctx.moveTo(baseX - halfW, baseY);
        ctx.lineTo(baseX, baseY + depthY);
        ctx.lineTo(topX, topY + depthY);
        ctx.lineTo(topX - halfW, topY);
        ctx.closePath();
        ctx.fill();

        // Right face (shaded side)
        ctx.fillStyle = pp.right;
        ctx.beginPath();
        ctx.moveTo(baseX, baseY + depthY);
        ctx.lineTo(baseX + halfW, baseY);
        ctx.lineTo(topX + halfW, topY);
        ctx.lineTo(topX, topY + depthY);
        ctx.closePath();
        ctx.fill();

        // Top diamond deck
        ctx.fillStyle = pp.top;
        ctx.beginPath();
        ctx.moveTo(topX, topY - depthY);
        ctx.lineTo(topX + halfW, topY);
        ctx.lineTo(topX, topY + depthY);
        ctx.lineTo(topX - halfW, topY);
        ctx.closePath();
        ctx.fill();

        // Crisp 0.6px white paper-cut fold highlight lines
        ctx.strokeStyle = 'rgba(255,255,255,0.52)';
        ctx.lineWidth = 0.65;
        ctx.beginPath();
        ctx.moveTo(topX - halfW, topY);
        ctx.lineTo(topX, topY - depthY);
        ctx.lineTo(topX + halfW, topY);
        ctx.moveTo(topX, topY + depthY);
        ctx.lineTo(baseX, baseY + depthY);
        ctx.stroke();

        // Non-colliding short tag floating near pillar cap
        const shortName = cp.name.split('/')[0].replace('海峡', '').trim();
        tryDrawTag(
          topX,
          topY,
          `${shortName} ${cp.riskScore}`,
          mat.ink,
          pp.top + '88',
          [[10, -22], [-72, -22], [10, 4], [-72, 4], [12, -38]],
          `d3_cp_${cp.id}`
        );
      });
    }

    // L4D: High-Altitude 3D Capital Safe-Haven Parabolic Arcs + Glowing Comets
    if (layers.capital) {
      for (let ai = 0; ai < CAPITAL_ARCS.length; ai++) {
        const arc = CAPITAL_ARCS[ai];
        const steps = 22;
        const pts3d = [];
        for (let s = 0; s <= steps; s++) {
          const f = s / steps;
          const lon = arc.from[0] + (arc.to[0] - arc.from[0]) * f;
          const lat = arc.from[1] + (arc.to[1] - arc.from[1]) * f;
          const zArc = landLift + Math.sin(f * Math.PI) * arc.peakZ * grow;
          pts3d.push(project3D(lon, lat, zArc));
        }
        ctx.strokeStyle = mat.capitalArc;
        ctx.globalAlpha = mat.isDark ? 0.62 : 0.54;
        ctx.lineWidth = 1.65;
        ctx.beginPath();
        pts3d.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
        ctx.stroke();
        ctx.globalAlpha = 1;

        // Animated comet head flying along the 3D capital arc
        const cf = ((cycleT * 0.34 + arc.phase) % 1 + 1) % 1;
        const cLon = arc.from[0] + (arc.to[0] - arc.from[0]) * cf;
        const cLat = arc.from[1] + (arc.to[1] - arc.from[1]) * cf;
        const cZ = landLift + Math.sin(cf * Math.PI) * arc.peakZ * grow;
        const [cx2, cy2] = project3D(cLon, cLat, cZ);
        ctx.fillStyle = mat.capitalArc + '44';
        ctx.beginPath(); ctx.arc(cx2, cy2, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(cx2, cy2, 2.5, 0, Math.PI * 2); ctx.fill();
      }
    }

    // L4E: US Naval OSINT Floating 3D Diamond Beacons (AOR Theater Centroids)
    if (layers.naval) {
      const deployed = (snap?.flows?.naval?.vessels || []).filter(v => v.statusLevel === 'deployed');
      deployed.forEach((v, idx) => {
        const hoverZ = (30 + Math.sin(orbitPhase * 2 + idx * 1.1) * 3.5) * grow;
        const [gx, gy] = project3D(v.lon, v.lat, landLift * 0.5);
        const [bx2, by2] = project3D(v.lon, v.lat, hoverZ);

        // Drop pin tether to ocean surface
        ctx.strokeStyle = mat.navalFill + '88';
        ctx.lineWidth = 1;
        ctx.setLineDash([2, 2]);
        ctx.beginPath(); ctx.moveTo(gx, gy); ctx.lineTo(bx2, by2 + 6); ctx.stroke();
        ctx.setLineDash([]);

        // Surface anchor ring
        ctx.fillStyle = mat.navalFill + '33';
        ctx.beginPath(); ctx.ellipse(gx, gy, 5.5, 3, 0, 0, Math.PI * 2); ctx.fill();

        // 3D Beveled Diamond Beacon (2 facets + white cut edge)
        const r = 7;
        ctx.fillStyle = mat.navalTop;
        ctx.beginPath();
        ctx.moveTo(bx2, by2 - r);
        ctx.lineTo(bx2 + r, by2);
        ctx.lineTo(bx2, by2 + r);
        ctx.lineTo(bx2 - r, by2);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = mat.navalSide;
        ctx.beginPath();
        ctx.moveTo(bx2, by2);
        ctx.lineTo(bx2 + r, by2);
        ctx.lineTo(bx2, by2 + r);
        ctx.closePath();
        ctx.fill();

        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.1;
        ctx.beginPath();
        ctx.moveTo(bx2, by2 - r);
        ctx.lineTo(bx2 + r, by2);
        ctx.lineTo(bx2, by2 + r);
        ctx.lineTo(bx2 - r, by2);
        ctx.closePath();
        ctx.stroke();

        tryDrawTag(
          bx2,
          by2,
          v.hull,
          mat.isDark ? '#93C5FD' : '#1E3A8A',
          mat.navalFill + '66',
          [[10, -18], [-56, -18], [10, 8], [-56, 8], [12, -32]],
          `d3_nav_${v.hull}`
        );
      });
    }

    // L5: Diagonal Museum Gallery Top-Light Sweep
    const sweepPos = isStatic ? 0.38 : ((cycleT / 6.0) * 1.5 - 0.25);
    const sx0 = bx + sweepPos * bw;
    const sweepGrad = ctx.createLinearGradient(sx0 - 120, by, sx0 + 120, by + bh);
    sweepGrad.addColorStop(0, 'rgba(255,255,255,0)');
    sweepGrad.addColorStop(0.5, mat.sweepColor);
    sweepGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sweepGrad;
    ctx.fillRect(bx, by, bw, bh);

    ctx.restore(); // end basin clip

    // Crisp outer cut-edge border around recessed basin
    ctx.strokeStyle = mat.frameEdge;
    ctx.lineWidth = 1.1;
    rRect(ctx, bx, by, bw, bh, 9);
    ctx.stroke();

    // Bottom legend bar inside L0 mat
    ctx.fillStyle = mat.muted;
    ctx.font = '600 11px "PingFang SC", "Inter", sans-serif';
    const legTxt = '3D 纸雕高程=咽喉风险分 · 流动光粒=贸易干线 · 高空弧线=避险资金 · ◆ 立体信标=美军舰队公开战区 OSINT（非实时 GPS）';
    if (opts.auditor && typeof opts.auditor.drawTrackedText === 'function') {
      opts.auditor.drawTrackedText(ctx, legTxt, x + pad1, y + h - 8, w - pad1 * 2, {
        group: 'd3_legend',
        minX: x + pad1 - 2,
        maxX: x + w - pad1 + 2
      });
    } else {
      ctx.fillText(legTxt, x + pad1, y + h - 8, w - pad1 * 2);
    }

    ctx.restore(); // end outer clip
    return { pitchDeg, yawDeg, grow };
  }

  // ==================== 6-Second 60fps Video Recorder ====================
  async function recordVideo6s(drawFrameFn, opts = {}) {
    const width = opts.width || 1080;
    const height = opts.height || 1440;
    const fps = opts.fps || 60;
    const durationMs = opts.durationMs || 6000;
    const filename = opts.filename || 'FinHub-Global-Security-3D-Papercraft-6s';

    if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
      throw new Error('当前浏览器不支持原生 MediaRecorder 视频录制，请改用高清 PNG 导出');
    }
    const recCanvas = document.createElement('canvas');
    recCanvas.width = width;
    recCanvas.height = height;
    if (typeof recCanvas.captureStream !== 'function') {
      throw new Error('当前浏览器不支持 canvas.captureStream 视频流录制');
    }

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    const chosenMime = mimeCandidates.find(m => typeof MediaRecorder.isTypeSupported === 'function' && MediaRecorder.isTypeSupported(m)) || '';
    const ext = chosenMime.includes('mp4') ? 'mp4' : 'webm';
    const stream = recCanvas.captureStream(fps);
    const recorder = chosenMime
      ? new MediaRecorder(stream, { mimeType: chosenMime, videoBitsPerSecond: 8000000 })
      : new MediaRecorder(stream);

    const chunks = [];
    recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: chosenMime || 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${filename}.${ext}`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        resolve({ ext, sizeBytes: blob.size });
      };
    });

    recorder.start(100);
    const startMs = performance.now();
    await new Promise((resolve) => {
      const tick = () => {
        const elapsed = performance.now() - startMs;
        const tSec = Math.min(durationMs / 1000, elapsed / 1000);
        drawFrameFn(recCanvas, tSec);
        if (typeof opts.onProgress === 'function') {
          opts.onProgress(Math.min(100, Math.round((elapsed / durationMs) * 100)));
        }
        if (elapsed < durationMs) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });

    recorder.stop();
    return donePromise;
  }

  // ==================== Ready-to-Share Social Copy Builder ====================
  function buildShareCopy(snap) {
    const gsri = snap?.gsri || {};
    const score = gsri.compositeScore ?? 54;
    const alert = gsri.alert || { code: 'L3', label: '区域戒备' };
    const p = gsri.pillars || {};
    const top2 = (gsri.theaters || []).slice(0, 2).map(t => `${t.name}(${t.riskScore}分)`).join('、');
    const sig = snap?.resonanceSignals?.[0]?.title || '全球四流常态监测中';
    return [
      `【全球安全四流态势雷达】当前 GSRI 指数 ${score}/100（${alert.code} · ${alert.label}）`,
      `• 四流分项：贸易咽喉 ${p.trade ?? '-'} ｜ 避险资金 ${p.capital ?? '-'} ｜ 敏感空域 ${p.aviation ?? '-'} ｜ 美军舰队 OSINT ${p.naval ?? '-'}`,
      `• 焦点战区：${top2 || '中东、东欧'}`,
      `• 核心共振：${sig}`,
      `数据来源：Yahoo 实时行情 / OpenSky 空域 / USNI & GDELT 公开防务 OSINT（非实时 GPS）。`,
      `— FinHub · By DAVYLAB`
    ].join('\n');
  }

  window.FinHubSecurity3DDiorama = {
    MATERIALS,
    renderDioramaStage,
    recordVideo6s,
    buildShareCopy
  };
})();
