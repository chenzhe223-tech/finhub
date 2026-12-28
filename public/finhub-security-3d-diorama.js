/* FinHub Global Security — Architectural 40° Perspective 3D Relief Sandbox Engine
 * Pure Canvas 2D zero-CORS 60fps 3D architectural relief diorama powering:
 *   1. Main page interactive 3D tactical sandbox (horizontal-centered 40° perspective + drag parallax)
 *   2. Poster Studio 3D tactical diorama (2x HD static PNG + 9s seamless loop WebM/MP4 video)
 * Features:
 *   - True horizontal-centered 38°-42° perspective trapezoid tray with 16-20px physical front bezel & soft tabletop AO shadow
 *   - 3-tier coastal bathymetry shelf halos + fine 30° Robinson graticule
 *   - 6-layer visibly extruded Natural Earth 110m coastlines (176 countries) with directional shadow & rim highlight
 *   - Catmull-Rom ocean-only trade routes (180°-clipped), elevated 3D capital arcs, hovering hatched L1-L3 slabs
 *   - Architectural faceted chokepoint columns + strictly X-sorted, pure vertical, zero-crossing top leader lines
 *   - 4-facet 3D sapphire/cyan naval OSINT diamond buoys
 */
(function (root) {
  'use strict';

  const LOOP_DURATION_SEC = 9.0;

  const MATERIALS = {
    obsidian_dark: {
      id: 'obsidian_dark',
      zh: '深空战术蓝图',
      isDark: true,
      bgCenter: '#0D1526',
      bgEdge: '#060A13',
      // Physical obsidian diorama tray box
      trayTopBevel: '#222E44',
      trayTopStroke: 'rgba(148,163,184,0.38)',
      trayFrontWall: '#121A2B',
      trayFrontWallBot: '#090E18',
      traySideWall: '#162033',
      trayInnerWell: '#070C16',
      trayShadow: 'rgba(0,0,0,0.72)',
      // Deep-to-shallow bathymetry ocean
      oceanDeep: '#08101D',
      oceanMid: '#0C182B',
      oceanShallow1: 'rgba(20,42,72,0.52)',
      oceanShallow2: 'rgba(28,58,96,0.44)',
      oceanShallow3: 'rgba(56,189,248,0.14)',
      gridCol: 'rgba(56,189,248,0.09)',
      // 6-layer visibly extruded charcoal relief strata
      landShadow: 'rgba(0,0,0,0.62)',
      strata: ['#0B111E', '#111A2C', '#162339', '#1D2D48', '#243757', '#2B4166'],
      coastRim: '#D99B38',
      coastRimSub: 'rgba(56,189,248,0.28)',
      // Crisp non-muddy four-flow colors
      tradeCore: '#F59E0B',
      tradeHot: '#FBBF24',
      tradeInner: 'rgba(255,251,235,0.82)',
      tradeDetour: 'rgba(245,158,11,0.72)',
      capitalStart: '#A855F7',
      capitalEnd: '#38BDF8',
      airspaceL1: { fill: 'rgba(239,68,68,0.22)', stroke: '#EF4444', hatch: 'rgba(248,113,113,0.46)', text: '#FCA5A5' },
      airspaceL2: { fill: 'rgba(245,158,11,0.20)', stroke: '#F59E0B', hatch: 'rgba(251,191,36,0.42)', text: '#FDE68A' },
      airspaceL3: { fill: 'rgba(56,189,248,0.18)', stroke: '#38BDF8', hatch: 'rgba(125,211,252,0.40)', text: '#BAE6FD' },
      // 4-facet 3D cyan/sapphire naval diamond buoy
      navalF1: '#BAE6FD',
      navalF2: '#38BDF8',
      navalF3: '#0284C7',
      navalF4: '#0369A1',
      navalRipple: 'rgba(56,189,248,0.55)',
      ink: '#F8FAFC',
      sub: '#CBD5E1',
      muted: '#94A3B8',
      chipBg: 'rgba(15,23,42,0.92)',
      chipBorder: 'rgba(148,163,184,0.40)',
      leaderCol: 'rgba(148,163,184,0.68)',
      sweepColor: 'rgba(148,197,255,0.08)'
    },
    editorial_light: {
      id: 'editorial_light',
      zh: '浅色情报年鉴',
      isDark: false,
      bgCenter: '#F6F4EE',
      bgEdge: '#EBE7DE',
      // Physical warm-white architectural wood/stone diorama tray box
      trayTopBevel: '#F4F1EA',
      trayTopStroke: '#FFFFFF',
      trayFrontWall: '#D9D3C6',
      trayFrontWallBot: '#C5BEB0',
      traySideWall: '#E4DFD4',
      trayInnerWell: '#B9C7D4',
      trayShadow: 'rgba(15,23,42,0.22)',
      // Deep-to-shallow coastal bathymetry ocean (#A6CCE0 -> #C5DFEE -> #EBF5FA)
      oceanDeep: '#A6CCE0',
      oceanMid: '#C2DCEE',
      oceanShallow1: 'rgba(218,236,247,0.68)',
      oceanShallow2: 'rgba(235,245,250,0.78)',
      oceanShallow3: 'rgba(255,255,255,0.52)',
      gridCol: 'rgba(71,85,105,0.14)',
      // 6-layer visibly extruded museum architectural terrain strata
      landShadow: 'rgba(15,23,42,0.20)',
      strata: ['#B5B0A5', '#C4C0B6', '#D4D0C7', '#E3E0D8', '#F0EDE6', '#FAF8F2'],
      coastRim: '#8D97A5',
      coastRimSub: 'rgba(255,255,255,0.85)',
      // Crisp terracotta maritime ribbon (minimal blur, high sharpness)
      tradeCore: '#D96B27',
      tradeHot: '#C2410C',
      tradeInner: 'rgba(255,247,237,0.78)',
      tradeDetour: 'rgba(217,107,39,0.76)',
      capitalStart: '#6D4AFF',
      capitalEnd: '#2563EB',
      airspaceL1: { fill: 'rgba(220,38,38,0.15)', stroke: '#DC2626', hatch: 'rgba(220,38,38,0.40)', text: '#991B1B' },
      airspaceL2: { fill: 'rgba(217,119,6,0.15)', stroke: '#D97706', hatch: 'rgba(217,119,6,0.38)', text: '#92400E' },
      airspaceL3: { fill: 'rgba(37,99,235,0.13)', stroke: '#2563EB', hatch: 'rgba(37,99,235,0.34)', text: '#1E40AF' },
      // 4-facet 3D sapphire naval diamond buoy
      navalF1: '#93C5FD',
      navalF2: '#2563EB',
      navalF3: '#1D4ED8',
      navalF4: '#1E3A8A',
      navalRipple: 'rgba(29,78,216,0.44)',
      ink: '#0D1321',
      sub: '#475569',
      muted: '#64748B',
      chipBg: 'rgba(255,255,255,0.97)',
      chipBorder: '#CBD5E1',
      leaderCol: 'rgba(71,85,105,0.68)',
      sweepColor: 'rgba(255,255,255,0.24)'
    }
  };

  function resolveMaterial(id) {
    if (id === 'obsidian_dark' || id === 'obsidian_relief' || id === 'dark') return MATERIALS.obsidian_dark;
    if (id === 'editorial_light' || id === 'paper_white' || id === 'gallery_white' || id === 'light') return MATERIALS.editorial_light;
    return MATERIALS.obsidian_dark;
  }

  // Architectural miniature column material palette (crisp faceted planes, zero muddy blobs)
  function pillarPalette(score, isDark) {
    const s = Number(score) || 0;
    if (isDark) {
      if (s >= 65) return { top: '#FDE68A', left: '#F59E0B', right: '#B45309', rim: '#FEF3C7', baseRing: '#F59E0B', badge: '#F87171' };
      if (s >= 50) return { top: '#FEF3C7', left: '#D97706', right: '#92400E', rim: '#FDE68A', baseRing: '#FBBF24', badge: '#FBBF24' };
      return { top: '#BAE6FD', left: '#38BDF8', right: '#0369A1', rim: '#E0F2FE', baseRing: '#38BDF8', badge: '#60A5FA' };
    }
    if (s >= 65) return { top: '#FFFFFF', left: '#E5E7EB', right: '#94A3B8', rim: '#DC2626', baseRing: '#DC2626', badge: '#DC2626' };
    if (s >= 50) return { top: '#FFFFFF', left: '#E2E8F0', right: '#94A3B8', rim: '#D97706', baseRing: '#D97706', badge: '#D97706' };
    return { top: '#FFFFFF', left: '#E2E8F0', right: '#94A3B8', rim: '#2563EB', baseRing: '#2563EB', badge: '#059669' };
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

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

  function getGeo() {
    if (typeof window !== 'undefined' && window.FinHubWorldGeo) return window.FinHubWorldGeo;
    if (typeof globalThis !== 'undefined' && globalThis.FinHubWorldGeo) return globalThis.FinHubWorldGeo;
    return null;
  }

  const FALLBACK_POLYS = [
    [[140, 62], [295, 58], [320, 145], [272, 232], [238, 200], [185, 130]],
    [[285, 240], [385, 275], [340, 425], [305, 420], [278, 285]],
    [[462, 85], [560, 75], [568, 138], [462, 145]],
    [[445, 152], [568, 165], [595, 230], [545, 365], [500, 315], [440, 225]],
    [[565, 78], [840, 75], [820, 178], [745, 248], [678, 238], [625, 182], [575, 150]],
    [[758, 305], [858, 308], [845, 395], [762, 378]]
  ];

  // True 40° horizontal-centered architectural perspective camera
  // Bottom edge is strictly horizontal & centered (zero sideways tilt when static!)
  function makeCamera(box, tSec, dragPitch, dragYaw, staticMode) {
    const phase = ((tSec || 0) % LOOP_DURATION_SEC) / LOOP_DURATION_SEC * Math.PI * 2;
    const driftPitch = staticMode ? 0 : Math.sin(phase) * 1.4;
    const driftYaw = staticMode ? 0 : Math.sin(phase) * 1.2; // Gentle ±1.2° only during animation; strictly 0° static!

    const pitchDeg = clamp(40.0 + driftPitch + (dragPitch || 0), 30, 50);
    const yawDeg = clamp(driftYaw + (dragYaw || 0), -12, 12);

    const pitch = pitchDeg * Math.PI / 180;
    const yaw = yawDeg * Math.PI / 180;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

    // Reserve crisp ~14% top gallery band & comfortable left/right tabletop framing
    const halfW = box.w * 0.415;
    const halfH = box.h * 0.465;
    const cx = box.x + box.w * 0.50;
    const cy = box.y + box.h * 0.560;
    const camDist = Math.max(box.w, box.h) * 1.40;

    function projectUVZ(u, v, z) {
      const wx = u * halfW;
      const wy = v * halfH; // v = -1 back (north), v = +1 front (south)
      const wz = z || 0;    // z > 0 upward elevation

      const rx = wx * cosY - wy * sinY;
      const ry = wx * sinY + wy * cosY;

      // True pinhole perspective: front edge (ry > 0) is closer -> wider; back edge (ry < 0) is farther -> narrower!
      const dist = Math.max(camDist * 0.35, camDist - ry * cosP - wz * sinP);
      const persp = camDist / dist;

      return {
        x: cx + rx * persp,
        y: cy + (ry * sinP - wz * cosP) * persp,
        s: persp,
        depth: dist
      };
    }

    function projectRob(rx, ry, z) {
      const u = (rx / 960) * 2 - 1;
      const v = (ry / 470) * 2 - 1;
      return projectUVZ(u, v, z);
    }

    function projectLonLat(lon, lat, z) {
      const geo = getGeo();
      let rx, ry;
      if (geo && typeof geo.projectRobinson === 'function') {
        [rx, ry] = geo.projectRobinson(lon, lat);
      } else {
        rx = ((lon + 180) / 360) * 960;
        ry = ((90 - lat) / 180) * 470;
      }
      return projectRob(rx, ry, z);
    }

    return { projectUVZ, projectRob, projectLonLat, pitchDeg, yawDeg, cx, cy };
  }

  function fillQuad(ctx, pts, fill, stroke, lineWidth) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth || 1; ctx.stroke(); }
  }

  function drawHatchedSlab(ctx, screenPts, style) {
    if (screenPts.length < 3) return;
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(screenPts[0].x, screenPts[0].y);
    for (let i = 1; i < screenPts.length; i++) ctx.lineTo(screenPts[i].x, screenPts[i].y);
    ctx.closePath();
    ctx.fillStyle = style.fill;
    ctx.fill();
    ctx.clip();

    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < screenPts.length; i++) {
      if (screenPts[i].x < minX) minX = screenPts[i].x;
      if (screenPts[i].x > maxX) maxX = screenPts[i].x;
      if (screenPts[i].y < minY) minY = screenPts[i].y;
      if (screenPts[i].y > maxY) maxY = screenPts[i].y;
    }
    ctx.strokeStyle = style.hatch;
    ctx.lineWidth = 1.2;
    const step = 6.5;
    const span = (maxY - minY) + 12;
    ctx.beginPath();
    for (let x = minX - span; x < maxX + span; x += step) {
      ctx.moveTo(x, minY - 4);
      ctx.lineTo(x + span, maxY + 4);
    }
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(screenPts[0].x, screenPts[0].y);
    for (let i = 1; i < screenPts.length; i++) ctx.lineTo(screenPts[i].x, screenPts[i].y);
    ctx.closePath();
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = 1.45;
    ctx.stroke();
    ctx.restore();
  }

  // Architectural miniature faceted column with crisp base ring pedestal (zero muddy glow blobs)
  function drawChokepointPillar(ctx, cam, lon, lat, heightZ, score, isDark) {
    const pal = pillarPalette(score, isDark);
    const base = cam.projectLonLat(lon, lat, 15.5);
    const top = cam.projectLonLat(lon, lat, 15.5 + heightZ);
    const r = 4.6 * base.s;

    ctx.save();
    // Crisp architectural circular pedestal ring on terrain
    ctx.beginPath();
    ctx.ellipse(base.x, base.y + 1, r * 1.95, r * 1.1, 0, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? 'rgba(10,15,26,0.72)' : 'rgba(255,255,255,0.88)';
    ctx.fill();
    ctx.strokeStyle = pal.baseRing;
    ctx.lineWidth = 1.35;
    ctx.stroke();

    // Directional architectural cast shadow (light from upper-left)
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(base.x + heightZ * 0.42 * base.s, base.y + heightZ * 0.22 * base.s);
    ctx.strokeStyle = isDark ? 'rgba(0,0,0,0.52)' : 'rgba(15,23,42,0.16)';
    ctx.lineWidth = Math.max(3.2, r * 1.35);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Left sunlit facet
    const gL = ctx.createLinearGradient(top.x, top.y, base.x, base.y);
    gL.addColorStop(0, pal.top);
    gL.addColorStop(1, pal.left);
    ctx.beginPath();
    ctx.moveTo(base.x - r, base.y);
    ctx.lineTo(base.x, base.y + r * 0.52);
    ctx.lineTo(top.x, top.y + r * 0.48);
    ctx.lineTo(top.x - r * 0.94, top.y);
    ctx.closePath();
    ctx.fillStyle = gL;
    ctx.fill();

    // Right shaded facet
    const gR = ctx.createLinearGradient(top.x, top.y, base.x, base.y);
    gR.addColorStop(0, pal.left);
    gR.addColorStop(1, pal.right);
    ctx.beginPath();
    ctx.moveTo(base.x, base.y + r * 0.52);
    ctx.lineTo(base.x + r, base.y);
    ctx.lineTo(top.x + r * 0.94, top.y);
    ctx.lineTo(top.x, top.y + r * 0.48);
    ctx.closePath();
    ctx.fillStyle = gR;
    ctx.fill();

    // Crisp vertical center ridge + outer architectural edge
    ctx.beginPath();
    ctx.moveTo(top.x, top.y + r * 0.48);
    ctx.lineTo(base.x, base.y + r * 0.52);
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.65)' : 'rgba(255,255,255,0.92)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Top diamond cap with risk-coded accent rim
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - r * 0.48);
    ctx.lineTo(top.x + r * 0.94, top.y);
    ctx.lineTo(top.x, top.y + r * 0.48);
    ctx.lineTo(top.x - r * 0.94, top.y);
    ctx.closePath();
    ctx.fillStyle = pal.top;
    ctx.fill();
    ctx.strokeStyle = pal.rim;
    ctx.lineWidth = 1.25;
    ctx.stroke();

    ctx.restore();
    return { base, top, pal };
  }

  // 4-facet 3D sapphire/cyan naval diamond buoy with neat shadow ellipse
  function drawNavalBeacon(ctx, cam, lon, lat, hull, mat, tSec, phaseOffset) {
    const bob = Math.sin(tSec * 2.0 + phaseOffset) * 2.0;
    const sea = cam.projectLonLat(lon, lat, 10);
    const mid = cam.projectLonLat(lon, lat, 28 + bob);
    const sz = 8.4 * mid.s;

    ctx.save();
    // Neat small shadow ellipse on water surface
    ctx.beginPath();
    ctx.ellipse(sea.x, sea.y + 1, sz * 0.95, sz * 0.45, 0, 0, Math.PI * 2);
    ctx.fillStyle = mat.isDark ? 'rgba(0,0,0,0.48)' : 'rgba(15,23,42,0.18)';
    ctx.fill();

    // Subtle radar ring
    const rPhase = ((tSec * 0.5 + phaseOffset * 0.25) % 1);
    const ripR = (6 + rPhase * 12) * sea.s;
    ctx.beginPath();
    ctx.ellipse(sea.x, sea.y + 1, ripR, ripR * 0.48, 0, 0, Math.PI * 2);
    ctx.strokeStyle = mat.navalRipple;
    ctx.globalAlpha = (1 - rPhase) * 0.75;
    ctx.lineWidth = 1.15;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 4-facet 3D sapphire/cyan octahedron diamond
    const topPt = [mid.x, mid.y - sz * 1.18];
    const botPt = [mid.x, mid.y + sz * 1.05];
    const leftPt = [mid.x - sz * 0.85, mid.y];
    const rightPt = [mid.x + sz * 0.85, mid.y];
    const ctrPt = [mid.x + sz * 0.08, mid.y + sz * 0.14];

    const drawFacet = (a, b, c, fill) => {
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    };
    drawFacet(topPt, leftPt, ctrPt, mat.navalF1);
    drawFacet(topPt, rightPt, ctrPt, mat.navalF2);
    drawFacet(botPt, leftPt, ctrPt, mat.navalF3);
    drawFacet(botPt, rightPt, ctrPt, mat.navalF4);

    // Crisp outer specular bevel
    ctx.beginPath();
    ctx.moveTo(topPt[0], topPt[1]);
    ctx.lineTo(rightPt[0], rightPt[1]);
    ctx.lineTo(botPt[0], botPt[1]);
    ctx.lineTo(leftPt[0], leftPt[1]);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Compact hull tag cleanly anchored below water shadow
    ctx.font = '800 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    const tw = ctx.measureText(hull).width;
    const pw = tw + 11, ph = 17;
    const px = sea.x - pw / 2;
    const py = sea.y + 7;
    rRect(ctx, px, py, pw, ph, 4.5);
    ctx.fillStyle = mat.chipBg;
    ctx.fill();
    ctx.strokeStyle = mat.isDark ? 'rgba(56,189,248,0.55)' : 'rgba(29,78,216,0.35)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = mat.isDark ? '#BAE6FD' : '#1E3A8A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hull, px + pw / 2, py + ph / 2 + 0.5);
    ctx.restore();
  }

  // ==================== Main 40° Perspective 3D Relief Sandbox Renderer ====================
  function renderDioramaStage(ctx, box, snapshot, opts) {
    const o = opts || {};
    const mat = resolveMaterial(o.material);
    const layers = Object.assign({ trade: true, capital: true, aviation: true, naval: true }, o.layers || {});
    const tSec = Number(o.timeSec || 0);
    const staticMode = Boolean(o.staticSnapshot);
    const radius = typeof o.radius === 'number' ? o.radius : 12;
    const geo = getGeo();

    ctx.save();
    rRect(ctx, box.x, box.y, box.w, box.h, radius);
    ctx.clip();

    // 1. Studio / Tactical Backdrop
    const bgGrad = ctx.createRadialGradient(
      box.x + box.w * 0.5, box.y + box.h * 0.45, box.w * 0.08,
      box.x + box.w * 0.5, box.y + box.h * 0.55, box.w * 0.82
    );
    bgGrad.addColorStop(0, mat.bgCenter);
    bgGrad.addColorStop(1, mat.bgEdge);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(box.x, box.y, box.w, box.h);

    if (mat.isDark) {
      ctx.strokeStyle = 'rgba(56,189,248,0.04)';
      ctx.lineWidth = 1;
      const step = 36;
      ctx.beginPath();
      for (let gx = box.x; gx < box.x + box.w; gx += step) { ctx.moveTo(gx, box.y); ctx.lineTo(gx, box.y + box.h); }
      for (let gy = box.y; gy < box.y + box.h; gy += step) { ctx.moveTo(box.x, gy); ctx.lineTo(box.x + box.w, gy); }
      ctx.stroke();
    }

    const cam = makeCamera(box, tSec, o.dragPitch || 0, o.dragYaw || 0, staticMode);

    // 2. Physical Diorama Tray Box + Large Soft Ambient Occlusion Tabletop Shadow
    const TRAY_OUT = 1.045;
    const TRAY_DEPTH_Z = -24; // Produces a crisp 16-20px visible front vertical wall thickness!
    const shCorners = [
      cam.projectUVZ(-TRAY_OUT - 0.02, -TRAY_OUT, TRAY_DEPTH_Z - 6),
      cam.projectUVZ(TRAY_OUT + 0.03, -TRAY_OUT, TRAY_DEPTH_Z - 6),
      cam.projectUVZ(TRAY_OUT + 0.05, TRAY_OUT + 0.06, TRAY_DEPTH_Z - 6),
      cam.projectUVZ(-TRAY_OUT - 0.01, TRAY_OUT + 0.06, TRAY_DEPTH_Z - 6)
    ];
    ctx.save();
    ctx.filter = 'blur(16px)';
    fillQuad(ctx, shCorners, mat.trayShadow);
    ctx.restore();

    const botB = [
      cam.projectUVZ(-TRAY_OUT, -TRAY_OUT, TRAY_DEPTH_Z),
      cam.projectUVZ(TRAY_OUT, -TRAY_OUT, TRAY_DEPTH_Z),
      cam.projectUVZ(TRAY_OUT, TRAY_OUT, TRAY_DEPTH_Z),
      cam.projectUVZ(-TRAY_OUT, TRAY_OUT, TRAY_DEPTH_Z)
    ];
    const topB = [
      cam.projectUVZ(-TRAY_OUT, -TRAY_OUT, 6),
      cam.projectUVZ(TRAY_OUT, -TRAY_OUT, 6),
      cam.projectUVZ(TRAY_OUT, TRAY_OUT, 6),
      cam.projectUVZ(-TRAY_OUT, TRAY_OUT, 6)
    ];

    // Left & right side tray walls
    fillQuad(ctx, [topB[0], topB[3], botB[3], botB[0]], mat.traySideWall, mat.trayTopStroke, 0.7);
    fillQuad(ctx, [topB[1], topB[2], botB[2], botB[1]], mat.traySideWall, mat.trayTopStroke, 0.7);

    // Prominent 16-20px physical front tray wall with vertical lighting gradient
    const frontGrad = ctx.createLinearGradient(topB[3].x, topB[3].y, botB[3].x, botB[3].y);
    frontGrad.addColorStop(0, mat.trayFrontWall);
    frontGrad.addColorStop(1, mat.trayFrontWallBot);
    fillQuad(ctx, [topB[3], topB[2], botB[2], botB[3]], frontGrad, mat.trayTopStroke, 0.9);

    // Top wide architectural bezel frame
    fillQuad(ctx, topB, mat.trayTopBevel, mat.trayTopStroke, 1.3);

    // 3. Recessed Ocean Well + Multi-Stop Bathymetry + 30° Robinson Graticule
    const seaOuter = [
      cam.projectUVZ(-0.985, -0.975, 0),
      cam.projectUVZ(0.985, -0.975, 0),
      cam.projectUVZ(0.985, 0.975, 0),
      cam.projectUVZ(-0.985, 0.975, 0)
    ];
    const rimInner = [
      cam.projectUVZ(-0.985, -0.975, 6),
      cam.projectUVZ(0.985, -0.975, 6),
      cam.projectUVZ(0.985, 0.975, 6),
      cam.projectUVZ(-0.985, 0.975, 6)
    ];

    // Clip ocean interior neatly inside the recessed tray well
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(rimInner[0].x, rimInner[0].y);
    for (let i = 1; i < 4; i++) ctx.lineTo(rimInner[i].x, rimInner[i].y);
    ctx.closePath();
    ctx.clip();

    const seaGrad = ctx.createRadialGradient(
      cam.cx, cam.cy + 20, box.w * 0.08,
      cam.cx, cam.cy, box.w * 0.56
    );
    seaGrad.addColorStop(0, mat.oceanMid);
    seaGrad.addColorStop(1, mat.oceanDeep);
    ctx.fillStyle = seaGrad;
    ctx.fillRect(box.x, box.y, box.w, box.h);

    // Inner recessed tray lip shadow (top/back & left inner wall)
    fillQuad(ctx, [rimInner[0], rimInner[1], seaOuter[1], seaOuter[0]], mat.trayInnerWell);
    fillQuad(ctx, [rimInner[0], rimInner[3], seaOuter[3], seaOuter[0]], mat.isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.12)');

    // 30° Robinson Graticule curves projected onto ocean plane
    if (geo && typeof geo.getGraticuleLines === 'function') {
      const grat = geo.getGraticuleLines(30, 30);
      ctx.strokeStyle = mat.gridCol;
      ctx.lineWidth = 0.85;
      ctx.beginPath();
      for (let i = 0; i < grat.meridians.length; i++) {
        const pts = grat.meridians[i].pts;
        for (let k = 0; k < pts.length; k++) {
          const p = cam.projectRob(pts[k][0], pts[k][1], 0.5);
          if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
      }
      for (let i = 0; i < grat.parallels.length; i++) {
        const pts = grat.parallels[i].pts;
        for (let k = 0; k < pts.length; k++) {
          const p = cam.projectRob(pts[k][0], pts[k][1], 0.5);
          if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
      }
      ctx.stroke();
    }

    // Gather all 176 real Natural Earth 110m country rings
    const countries = (geo && geo.isLoaded()) ? geo.getCountries() : null;
    const allRings = [];
    if (countries && countries.length) {
      for (let c = 0; c < countries.length; c++) {
        const rs = countries[c].rings;
        for (let r = 0; r < rs.length; r++) {
          if (rs[r].length >= 3) allRings.push(rs[r]);
        }
      }
    } else {
      for (let f = 0; f < FALLBACK_POLYS.length; f++) allRings.push(FALLBACK_POLYS[f]);
    }

    // 4. 3-Tier Stepped Coastal Bathymetry Shelf Halos (shallow near-shore -> deep ocean)
    const buildLandPathAtZ = (z, dxRob, dyRob) => {
      ctx.beginPath();
      for (let r = 0; r < allRings.length; r++) {
        const ring = allRings[r];
        for (let k = 0; k < ring.length; k++) {
          const p = cam.projectRob(ring[k][0] + (dxRob || 0), ring[k][1] + (dyRob || 0), z);
          if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
      }
    };

    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    buildLandPathAtZ(0.8, 0, 0);
    ctx.strokeStyle = mat.oceanShallow1;
    ctx.lineWidth = 22;
    ctx.stroke();
    ctx.strokeStyle = mat.oceanShallow2;
    ctx.lineWidth = 11;
    ctx.stroke();
    ctx.strokeStyle = mat.oceanShallow3;
    ctx.lineWidth = 4.5;
    ctx.stroke();

    // 5. True 6-Layer Extruded Relief Terrain (visibly stepped 15px height + directional cast shadow)
    // Soft directional shadow cast toward bottom-right on the sea shelf
    ctx.save();
    buildLandPathAtZ(1.0, 5.5, 7.0);
    ctx.fillStyle = mat.landShadow;
    ctx.fill();
    ctx.restore();

    // 6 distinct vertical relief strata (z = 2.0 -> 15.0, step dz = 2.6px per layer!)
    const strataCount = mat.strata.length;
    for (let s = 0; s < strataCount; s++) {
      const z = 2.0 + s * 2.6;
      buildLandPathAtZ(z, 0, 0);
      ctx.fillStyle = mat.strata[s];
      ctx.fill();
      if (s === strataCount - 1) {
        // Crisp coastline outline + top bevel highlight
        ctx.strokeStyle = mat.coastRim;
        ctx.lineWidth = mat.isDark ? 1.05 : 0.9;
        ctx.stroke();
      } else if (s === 0 || s === 2) {
        // Subtle architectural step contour edge between layers
        ctx.strokeStyle = mat.isDark ? 'rgba(56,189,248,0.09)' : 'rgba(15,23,42,0.12)';
        ctx.lineWidth = 0.65;
        ctx.stroke();
      }
    }

    ctx.restore(); // End recessed ocean clip

    // Crisp inner rim outline around recessed well
    fillQuad(ctx, rimInner, null, mat.isDark ? 'rgba(56,189,248,0.28)' : 'rgba(148,163,184,0.65)', 1.1);

    const chokepoints = (snapshot && snapshot.flows && snapshot.flows.trade && snapshot.flows.trade.chokepoints)
      || (snapshot && snapshot.trade && snapshot.trade.chokepoints) || [];
    const cpScoreMap = {};
    chokepoints.forEach((c) => { cpScoreMap[c.id] = Number(c.riskScore || 50); });

    // 6. Sharp Catmull-Rom Oceanic Trade Routes (clipped cleanly inside the recessed tray well!)
    if (layers.trade && geo) {
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(rimInner[0].x, rimInner[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(rimInner[i].x, rimInner[i].y);
      ctx.closePath();
      ctx.clip();

      const routes = geo.REAL_TRADE_ROUTES || [];
      for (let i = 0; i < routes.length; i++) {
        const route = routes[i];
        const risk = cpScoreMap[route.chokepointId] || 50;
        const segments = geo.splitRouteAtAntimeridian(route.points);
        const lw = route.detour ? 2.2 : (2.6 + (risk / 100) * 1.1);

        for (let sg = 0; sg < segments.length; sg++) {
          const smoothLL = typeof geo.sampleCatmullRom === 'function'
            ? geo.sampleCatmullRom(segments[sg], 5)
            : segments[sg];
          const proj = smoothLL.map((pt) => cam.projectLonLat(pt[0], pt[1], 15.8));
          if (proj.length < 2) continue;

          ctx.save();
          ctx.beginPath();
          ctx.moveTo(proj[0].x, proj[0].y);
          for (let k = 1; k < proj.length; k++) ctx.lineTo(proj[k].x, proj[k].y);

          if (route.detour) ctx.setLineDash([7, 4]);
          if (mat.isDark) {
            ctx.strokeStyle = 'rgba(245,158,11,0.22)';
            ctx.lineWidth = lw * 2.1;
            ctx.lineCap = 'round';
            ctx.stroke();
          }
          ctx.strokeStyle = route.detour ? mat.tradeDetour : (risk >= 62 ? mat.tradeHot : mat.tradeCore);
          ctx.lineWidth = lw;
          ctx.lineCap = 'round';
          ctx.lineJoin = 'round';
          ctx.stroke();

          if (!route.detour) {
            ctx.strokeStyle = mat.tradeInner;
            ctx.lineWidth = 0.85;
            ctx.stroke();
          }
          ctx.setLineDash([]);

          const speedMult = 1 + (risk / 140);
          const count = route.detour ? 2 : 3;
          for (let pIdx = 0; pIdx < count; pIdx++) {
            const frac = ((tSec * (route.speed || 0.22) * speedMult) / 2.2 + pIdx / count + i * 0.19) % 1;
            const fIdx = frac * (proj.length - 1);
            const idx0 = Math.min(proj.length - 2, Math.floor(fIdx));
            const subT = fIdx - idx0;
            const px = proj[idx0].x + (proj[idx0 + 1].x - proj[idx0].x) * subT;
            const py = proj[idx0].y + (proj[idx0 + 1].y - proj[idx0].y) * subT;

            ctx.beginPath();
            ctx.arc(px, py, mat.isDark ? 2.6 : 2.3, 0, Math.PI * 2);
            ctx.fillStyle = mat.isDark ? '#FFFBEB' : '#FFFFFF';
            ctx.fill();
            ctx.strokeStyle = mat.tradeHot;
            ctx.lineWidth = 0.9;
            ctx.stroke();
          }
          ctx.restore();
        }
      }
      ctx.restore();
    }

    // 7. Hovering Sensitive Airspace Hatched Slabs (L1/L2/L3) — badges drawn after pillars for 100% legibility
    const airBadgeAnchors = {
      'easteurope-blacksea': [36.5, 48.5],
      'mideast-gulf': [48.5, 22.8],
      'east-med': [30.5, 34.0],
      'westpac-taiwan': [124.5, 26.8]
    };
    const pendingAirBadges = [];
    if (layers.aviation && geo) {
      const airDefs = geo.AIRSPACE_POLYGONS || {};
      Object.keys(airDefs).forEach((zId) => {
        const def = airDefs[zId];
        const elev = def.level === 1 ? 23 : def.level === 2 ? 20 : 18;
        const pts = def.poly.map((ll) => cam.projectLonLat(ll[0], ll[1], elev));
        const style = def.level === 1 ? mat.airspaceL1 : def.level === 2 ? mat.airspaceL2 : mat.airspaceL3;
        drawHatchedSlab(ctx, pts, style);

        const llBadge = airBadgeAnchors[zId];
        let cx = 0, cy = 0;
        if (llBadge) {
          const bp = cam.projectLonLat(llBadge[0], llBadge[1], elev + 2);
          cx = bp.x; cy = bp.y;
        } else {
          for (let k = 0; k < pts.length; k++) { cx += pts[k].x; cy += pts[k].y; }
          cx /= pts.length; cy /= pts.length;
        }
        pendingAirBadges.push({ badge: def.badge, cx, cy, style });
      });
    }

    // 8. Elevated 3D Safe-Haven Capital Arcs (bold royal purple / purple-cyan + solid arrowheads)
    if (layers.capital && geo) {
      const arcs = geo.REAL_CAPITAL_ARCS || [];
      for (let i = 0; i < arcs.length; i++) {
        const arc = arcs[i];
        const steps = 28;
        const pts = [];
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const lon = arc.from[0] + (arc.to[0] - arc.from[0]) * u;
          const lat = arc.from[1] + (arc.to[1] - arc.from[1]) * u;
          const z = 16 + Math.sin(u * Math.PI) * (arc.peakZ + 14);
          pts.push(cam.projectLonLat(lon, lat, z));
        }

        const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[steps].x, pts[steps].y);
        grad.addColorStop(0, mat.capitalStart);
        grad.addColorStop(1, mat.capitalEnd);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.4;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Crisp solid directional arrowhead at hub destination
        const end = pts[steps];
        const prev = pts[steps - 2];
        const ang = Math.atan2(end.y - prev.y, end.x - prev.x);
        ctx.beginPath();
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(end.x - 10 * Math.cos(ang - 0.4), end.y - 10 * Math.sin(ang - 0.4));
        ctx.lineTo(end.x - 10 * Math.cos(ang + 0.4), end.y - 10 * Math.sin(ang + 0.4));
        ctx.closePath();
        ctx.fillStyle = mat.capitalEnd;
        ctx.fill();

        // Moving pulse pearl along the capital arc
        const pFrac = ((tSec * 0.22 + arc.phase) % 1);
        const pIdx = Math.min(steps - 1, Math.floor(pFrac * steps));
        const comet = pts[pIdx];
        ctx.beginPath();
        ctx.arc(comet.x, comet.y, 3.2, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.strokeStyle = mat.capitalStart;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.restore();
      }
    }

    // 9. Architectural 3D Chokepoint Pillars + 3D Sapphire/Cyan Naval Diamond Buoys
    const pillarAnchors = [];
    if (layers.trade) {
      const list = chokepoints.length ? chokepoints : [
        { id: 'panama', name: '巴拿马', lon: -79.7, lat: 9.1, riskScore: 39 },
        { id: 'bosphorus', name: '博斯普鲁斯', lon: 29.1, lat: 41.1, riskScore: 65 },
        { id: 'bab-el-mandeb', name: '曼德海峡', lon: 43.3, lat: 12.6, riskScore: 67 },
        { id: 'hormuz', name: '霍尔木兹', lon: 56.3, lat: 26.5, riskScore: 57 },
        { id: 'malacca', name: '马六甲', lon: 101.2, lat: 2.5, riskScore: 37 },
        { id: 'taiwan-strait', name: '台湾海峡', lon: 119.5, lat: 24.1, riskScore: 55 }
      ];
      // Painter's algorithm back-to-front by screen Y
      const sortedByY = list.slice().sort((a, b) => {
        const pa = cam.projectLonLat(a.lon, a.lat, 15);
        const pb = cam.projectLonLat(b.lon, b.lat, 15);
        return pa.y - pb.y;
      });
      sortedByY.forEach((cp) => {
        const sc = Number(cp.riskScore || 50);
        // Strong height contrast: 67 -> ~60px vs 37 -> ~28px
        const hZ = 14 + Math.pow(clamp(sc, 10, 100) / 100, 1.45) * 76;
        const res = drawChokepointPillar(ctx, cam, cp.lon, cp.lat, hZ, sc, mat.isDark);
        const shortZh = (geo && geo.CHOKEPOINT_CALLOUT_ANCHORS[cp.id] && geo.CHOKEPOINT_CALLOUT_ANCHORS[cp.id].shortZh)
          || String(cp.name || '').split('/')[0].trim().slice(0, 5);
        pillarAnchors.push({ id: cp.id, shortZh, score: sc, top: res.top, pal: res.pal });
      });
    }

    if (pendingAirBadges.length) {
      pendingAirBadges.forEach((b) => {
        ctx.save();
        rRect(ctx, b.cx - 13, b.cy - 8.5, 26, 17, 4);
        ctx.fillStyle = mat.isDark ? 'rgba(10,15,26,0.94)' : 'rgba(255,255,255,0.96)';
        ctx.fill();
        ctx.strokeStyle = b.style.stroke;
        ctx.lineWidth = 1.15;
        ctx.stroke();
        ctx.font = '800 9.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = b.style.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.badge, b.cx, b.cy + 0.5);
        ctx.restore();
      });
    }

    if (layers.naval) {
      const fleet = (snapshot && snapshot.flows && snapshot.flows.naval && snapshot.flows.naval.vessels)
        || (snapshot && snapshot.naval && snapshot.naval.fleet) || [];
      const keyHulls = ['CVN-75', 'CVN-72', 'CVN-73'];
      const offsets = (geo && geo.NAVAL_MAP_OFFSETS) || {};
      keyHulls.forEach((hull, idx) => {
        const f = fleet.find((x) => x.hull === hull);
        const pos = offsets[hull] || { lon: (f && f.lon) || 0, lat: (f && f.lat) || 0 };
        drawNavalBeacon(ctx, cam, pos.lon, pos.lat, hull, mat, tSec, idx * 1.9);
      });
    }

    // 10. Strictly X-Sorted, Pure Vertical, Zero-Crossing Top Leader Lines & Pill Callouts
    if (pillarAnchors.length) {
      // STRICTLY sort left-to-right by actual projected pillar top X coordinate
      const byX = pillarAnchors.slice().sort((a, b) => a.top.x - b.top.x);

      ctx.save();
      ctx.font = '700 11.5px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      const rowHighY = box.y + 10;
      const rowLowY = box.y + 40;
      const pillH = 24;

      // Measure every pill and assign staggered row ONLY for the central dense cluster (idx 2, 3)
      const nodes = byX.map((item, idx) => {
        const scoreStr = String(item.score);
        const nameW = ctx.measureText(item.shortZh).width;
        ctx.font = '800 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        const numW = ctx.measureText(scoreStr).width;
        ctx.font = '700 11.5px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
        const bw = Math.ceil(nameW + numW + 26);
        const row = (idx === 2 || idx === 3) ? 0 : 1; // Row 0 = upper (Mandeb, Hormuz), Row 1 = lower (Panama, Bosphorus, Malacca, Taiwan)
        const by = row === 0 ? rowHighY : rowLowY;
        const cx = clamp(item.top.x, box.x + 12 + bw / 2, box.x + box.w - 12 - bw / 2);
        return { item, scoreStr, nameW, numW, bw, bh: pillH, row, by, cx };
      });

      // Ensure Row 1 pills stay cleanly clear of Row 0 vertical leader shafts (zero line passing behind any pill!)
      const r0Nodes = nodes.filter((n) => n.row === 0);
      const r1Nodes = nodes.filter((n) => n.row === 1);
      if (r0Nodes.length >= 1 && r1Nodes.length >= 2) {
        // Bosphorus (r1Nodes[1]) sits to the left of Mandeb's vertical shaft (r0Nodes[0].item.top.x)
        const leftShaft = r0Nodes[0].item.top.x;
        const maxRightForBosph = leftShaft - 8;
        if (r1Nodes[1].cx + r1Nodes[1].bw / 2 > maxRightForBosph) {
          r1Nodes[1].cx = maxRightForBosph - r1Nodes[1].bw / 2;
        }
      }
      if (r0Nodes.length >= 2 && r1Nodes.length >= 3) {
        // Malacca (r1Nodes[2]) sits to the right of Hormuz's vertical shaft (r0Nodes[1].item.top.x)
        const rightShaft = r0Nodes[1].item.top.x;
        const minLeftForMalacca = rightShaft + 8;
        if (r1Nodes[2].cx - r1Nodes[2].bw / 2 < minLeftForMalacca) {
          r1Nodes[2].cx = minLeftForMalacca + r1Nodes[2].bw / 2;
        }
      }

      // Minimal same-row horizontal separation (strictly preserves monotonic X order => ZERO crossing!)
      const minGap = 10;
      for (const r of [0, 1]) {
        const rowNodes = nodes.filter((n) => n.row === r);
        for (let pass = 0; pass < 8; pass++) {
          for (let i = 1; i < rowNodes.length; i++) {
            const prev = rowNodes[i - 1];
            const cur = rowNodes[i];
            const overlap = (prev.cx + prev.bw / 2 + minGap) - (cur.cx - cur.bw / 2);
            if (overlap > 0) {
              prev.cx -= overlap / 2;
              cur.cx += overlap / 2;
            }
          }
          for (let i = 0; i < rowNodes.length; i++) {
            rowNodes[i].cx = clamp(rowNodes[i].cx, box.x + 12 + rowNodes[i].bw / 2, box.x + box.w - 12 - rowNodes[i].bw / 2);
          }
        }
      }

      // Draw pure vertical leader lines from each pillar top up to its own pill (optional <=14px top elbow ONLY if nudged)
      nodes.forEach((n) => {
        const px = n.item.top.x;
        const py = n.item.top.y - 2;
        const pillBot = n.by + n.bh;
        ctx.beginPath();
        ctx.moveTo(px, py);
        if (Math.abs(n.cx - px) <= 1.5) {
          ctx.lineTo(px, pillBot);
        } else {
          const elbowY = pillBot + 12;
          ctx.lineTo(px, elbowY);
          ctx.lineTo(n.cx, pillBot);
        }
        ctx.strokeStyle = mat.leaderCol;
        ctx.lineWidth = 1.05;
        ctx.stroke();

        // Tiny crisp anchor pin on pillar top
        ctx.beginPath();
        ctx.arc(px, py, 2.2, 0, Math.PI * 2);
        ctx.fillStyle = n.item.pal.rim;
        ctx.fill();
      });

      // Draw pill badges on top of leader lines
      nodes.forEach((n) => {
        const bx = n.cx - n.bw / 2;
        rRect(ctx, bx, n.by, n.bw, n.bh, 12);
        ctx.fillStyle = mat.chipBg;
        ctx.fill();
        ctx.strokeStyle = mat.isDark ? n.item.pal.badge + '88' : mat.chipBorder;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        const startX = bx + 11;
        const midY = n.by + n.bh / 2 + 0.5;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.font = '700 11.5px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
        ctx.fillStyle = mat.ink;
        ctx.fillText(n.item.shortZh, startX, midY);

        ctx.font = '800 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = n.item.pal.badge;
        ctx.fillText(n.scoreStr, startX + n.nameW + 5, midY);
      });
      ctx.restore();
    }

    // Subtle periodic studio light sweep (only when animated)
    if (!staticMode) {
      const sweepFrac = ((tSec || 0) % LOOP_DURATION_SEC) / LOOP_DURATION_SEC;
      const sweepX = box.x - box.w * 0.35 + sweepFrac * (box.w * 1.7);
      ctx.save();
      const swGrad = ctx.createLinearGradient(sweepX - 70, box.y, sweepX + 70, box.y + box.h);
      swGrad.addColorStop(0, 'rgba(255,255,255,0)');
      swGrad.addColorStop(0.5, mat.sweepColor);
      swGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = swGrad;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      ctx.restore();
    }

    // Outer subtle container hairline
    rRect(ctx, box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1, radius);
    ctx.strokeStyle = mat.isDark ? 'rgba(148,163,184,0.20)' : '#E2E8F0';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  // ==================== 9s Seamless Loop Video Recorder ====================
  function recordDioramaVideo(renderFrameFn, opts) {
    const o = opts || {};
    const width = o.width || 1080;
    const height = o.height || 1440;
    const durationMs = o.durationMs || Math.round(LOOP_DURATION_SEC * 1000);
    const fps = o.fps || 30;
    const onProgress = typeof o.onProgress === 'function' ? o.onProgress : null;

    if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
      return Promise.reject(new Error('当前浏览器不支持原生视频录制 (MediaRecorder)'));
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx || typeof canvas.captureStream !== 'function') {
      return Promise.reject(new Error('当前环境不支持 Canvas 视频流捕获'));
    }

    const candidates = [
      'video/mp4;codecs=avc1.42E01E',
      'video/mp4',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    let mimeType = '';
    for (let i = 0; i < candidates.length; i++) {
      if (MediaRecorder.isTypeSupported(candidates[i])) {
        mimeType = candidates[i];
        break;
      }
    }

    const stream = canvas.captureStream(fps);
    const recorder = new MediaRecorder(stream, {
      mimeType: mimeType || undefined,
      videoBitsPerSecond: 9000000
    });
    const chunks = [];
    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) chunks.push(ev.data);
    };

    return new Promise((resolve, reject) => {
      let stopped = false;
      const startTs = performance.now();
      recorder.onstop = () => {
        const blob = new Blob(chunks, { type: mimeType || 'video/webm' });
        const ext = (mimeType || '').includes('mp4') ? 'mp4' : 'webm';
        if (onProgress) onProgress(100);
        resolve({ blob, ext, mimeType: mimeType || 'video/webm', durationMs });
      };
      recorder.onerror = (e) => reject(e.error || new Error('视频录制失败'));

      renderFrameFn(ctx, 0);
      recorder.start(250);

      const stepFrame = () => {
        if (stopped) return;
        const elapsed = performance.now() - startTs;
        const pct = Math.min(99, Math.round((elapsed / durationMs) * 100));
        if (onProgress) onProgress(pct);
        renderFrameFn(ctx, elapsed / 1000);
        if (elapsed >= durationMs) {
          stopped = true;
          try { recorder.stop(); } catch (_) {}
          return;
        }
        requestAnimationFrame(stepFrame);
      };
      requestAnimationFrame(stepFrame);
    });
  }

  function buildShareCopy(snapshot, materialId) {
    const gsri = (snapshot && snapshot.gsri) || {};
    const comp = gsri.compositeScore ?? gsri.composite ?? 59;
    const al = gsri.alert || gsri.alertLevel || { code: 'L3', label: '区域戒备' };
    const p = gsri.pillars || {};
    const theaters = gsri.theaters || (snapshot && snapshot.theaters) || [];
    const topTheater = theaters[0];
    const themeLabel = resolveMaterial(materialId).zh;
    return [
      `【全球安全四流态势图 · ${themeLabel}】`,
      `GSRI 综合指数：${comp}/100（${al.code || 'L3'} ${al.label || '区域戒备'}）`,
      `四流读数：贸易流 ${p.trade ?? 59} | 资金流 ${p.capital ?? 35} | 航班流 ${p.aviation ?? 55} | 舰队态势 ${p.naval ?? 83}`,
      topTheater ? `当前焦点战区：${topTheater.name}（风险 ${topTheater.riskScore}/100）` : '',
      `公开源四流交叉监测（非实时 GPS），由 FinHub · By DAVYLAB 生成。`
    ].filter(Boolean).join('\n');
  }

  const api = {
    LOOP_DURATION_SEC,
    MATERIALS,
    resolveMaterial,
    renderDioramaStage,
    recordDioramaVideo,
    buildShareCopy
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FinHubSecurity3DDiorama = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
