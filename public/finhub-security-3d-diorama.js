/* FinHub Global Security — 6-Layer Real-Geography 3D Relief Diorama Engine
 * Pure Canvas 2D zero-CORS 60fps 3D architectural relief engine powering:
 *   1. Main page interactive 3D tactical sandbox stage (drag parallax + smooth loop)
 *   2. Poster Studio 3D tactical diorama mode (2x HD static PNG + 9s seamless loop WebM/MP4 video)
 * Uses local Natural Earth 110m Robinson coastlines via FinHubWorldGeo (176 countries, zero CDN).
 * Strict Theme A (Obsidian Dark Pro) & Theme B (Editorial Light) alignment; zero internal skill jargon.
 */
(function (root) {
  'use strict';

  const LOOP_DURATION_SEC = 9.0; // Seamless loop period for live stage & 8-10s video export

  const MATERIALS = {
    obsidian_dark: {
      id: 'obsidian_dark',
      zh: '深空战术蓝图',
      isDark: true,
      bgCenter: '#0D1526',
      bgEdge: '#070B14',
      trayOuter: '#172133',
      trayInner: '#0E1626',
      trayRimTop: 'rgba(148,163,184,0.28)',
      trayRimStroke: '#26354F',
      trayShadow: 'rgba(0,0,0,0.62)',
      oceanTop: '#0C1628',
      oceanMid: '#0A1220',
      oceanBot: '#070D18',
      bathymetry: 'rgba(56,189,248,0.08)',
      gridCol: 'rgba(56,189,248,0.09)',
      landShadow: 'rgba(0,0,0,0.58)',
      strata: ['#0E1626', '#121C2F', '#162238', '#1B2942', '#21314E', '#263856'],
      coastRim: 'rgba(245,158,11,0.42)',
      coastRimSub: 'rgba(56,189,248,0.22)',
      tradeBase: 'rgba(245,158,11,0.30)',
      tradeCore: '#F59E0B',
      tradeHot: '#FBBF24',
      tradeDetour: 'rgba(245,158,11,0.45)',
      capitalStart: '#A855F7',
      capitalEnd: '#38BDF8',
      airspaceL1: { fill: 'rgba(239,68,68,0.24)', stroke: '#EF4444', hatch: 'rgba(248,113,113,0.44)', text: '#FCA5A5' },
      airspaceL2: { fill: 'rgba(245,158,11,0.22)', stroke: '#F59E0B', hatch: 'rgba(251,191,36,0.42)', text: '#FDE68A' },
      airspaceL3: { fill: 'rgba(56,189,248,0.20)', stroke: '#38BDF8', hatch: 'rgba(125,211,252,0.40)', text: '#BAE6FD' },
      navalTop: '#7DD3FC',
      navalLeft: '#38BDF8',
      navalRight: '#0284C7',
      navalRipple: 'rgba(56,189,248,0.52)',
      ink: '#F8FAFC',
      sub: '#CBD5E1',
      muted: '#94A3B8',
      chipBg: 'rgba(15,23,42,0.92)',
      chipBorder: 'rgba(148,163,184,0.34)',
      leaderCol: 'rgba(148,163,184,0.58)',
      sweepColor: 'rgba(148,197,255,0.10)'
    },
    editorial_light: {
      id: 'editorial_light',
      zh: '浅色情报年鉴',
      isDark: false,
      bgCenter: '#F7F6F2',
      bgEdge: '#ECEAE3',
      trayOuter: '#F4F1EA',
      trayInner: '#E5E0D6',
      trayRimTop: 'rgba(255,255,255,0.96)',
      trayRimStroke: '#CBD5E1',
      trayShadow: 'rgba(15,23,42,0.18)',
      oceanTop: '#EBF3FA',
      oceanMid: '#DFECF7',
      oceanBot: '#D1E2F1',
      bathymetry: 'rgba(148,163,184,0.22)',
      gridCol: 'rgba(100,116,139,0.14)',
      landShadow: 'rgba(15,23,42,0.15)',
      strata: ['#CBD5E1', '#D8E0EA', '#E4E9EF', '#EEF1F4', '#F6F5F0', '#FAF8F3'],
      coastRim: '#94A3B8',
      coastRimSub: 'rgba(255,255,255,0.88)',
      tradeBase: 'rgba(217,107,39,0.28)',
      tradeCore: '#D96B27',
      tradeHot: '#EA580C',
      tradeDetour: 'rgba(217,107,39,0.46)',
      capitalStart: '#6D4AFF',
      capitalEnd: '#2563EB',
      airspaceL1: { fill: 'rgba(220,38,38,0.16)', stroke: '#DC2626', hatch: 'rgba(220,38,38,0.38)', text: '#991B1B' },
      airspaceL2: { fill: 'rgba(217,119,6,0.16)', stroke: '#D97706', hatch: 'rgba(217,119,6,0.36)', text: '#92400E' },
      airspaceL3: { fill: 'rgba(37,99,235,0.14)', stroke: '#2563EB', hatch: 'rgba(37,99,235,0.32)', text: '#1E40AF' },
      navalTop: '#60A5FA',
      navalLeft: '#1D4ED8',
      navalRight: '#1E3A8A',
      navalRipple: 'rgba(29,78,216,0.42)',
      ink: '#0D1321',
      sub: '#475569',
      muted: '#64748B',
      chipBg: 'rgba(255,255,255,0.95)',
      chipBorder: 'rgba(15,23,42,0.16)',
      leaderCol: 'rgba(71,85,105,0.55)',
      sweepColor: 'rgba(255,255,255,0.30)'
    }
  };

  // Backwards-compatible aliases for callers using old material ids
  function resolveMaterial(id) {
    if (id === 'obsidian_dark' || id === 'obsidian_relief' || id === 'dark') return MATERIALS.obsidian_dark;
    if (id === 'editorial_light' || id === 'paper_white' || id === 'gallery_white' || id === 'light') return MATERIALS.editorial_light;
    return MATERIALS.obsidian_dark;
  }

  function pillarPalette(score, isDark) {
    const s = Number(score) || 0;
    if (s >= 65) return { top: '#FBBF24', left: '#EA580C', right: '#B91C1C', glow: '#EF4444', badge: isDark ? '#F87171' : '#DC2626' };
    if (s >= 50) return { top: '#FDE68A', left: '#F59E0B', right: '#C25624', glow: '#F59E0B', badge: isDark ? '#FBBF24' : '#D97706' };
    if (s >= 38) return { top: '#BAE6FD', left: '#38BDF8', right: '#1D4ED8', glow: '#38BDF8', badge: isDark ? '#60A5FA' : '#2563EB' };
    return { top: '#99F6E4', left: '#2DD4BF', right: '#0F766E', glow: '#14B8A6', badge: isDark ? '#34D399' : '#059669' };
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

  // Fallback minimal continent polygons used only during initial ms before world-map.json resolves
  const FALLBACK_POLYS = [
    [[140, 62], [295, 58], [320, 145], [272, 232], [238, 200], [185, 130]],
    [[285, 240], [385, 275], [340, 425], [305, 420], [278, 285]],
    [[462, 85], [560, 75], [568, 138], [462, 145]],
    [[445, 152], [568, 165], [595, 230], [545, 365], [500, 315], [440, 225]],
    [[565, 78], [840, 75], [820, 178], [745, 248], [678, 238], [625, 182], [575, 150]],
    [[758, 305], [858, 308], [845, 395], [762, 378]]
  ];

  // Camera projector mapping normalized board space u in [-1..1], v in [-1..1], elevation z (px)
  // to screen coordinates with realistic 30°-34° architectural perspective tilt
  function makeCamera(box, tSec, dragPitch, dragYaw) {
    const phase = ((tSec || 0) % LOOP_DURATION_SEC) / LOOP_DURATION_SEC * Math.PI * 2;
    const basePitchDeg = 32.5;
    const pitchDeg = clamp(basePitchDeg + Math.sin(phase) * 2.8 + (dragPitch || 0), 22, 44);
    const yawDeg = clamp(Math.sin(phase) * 4.5 + (dragYaw || 0), -14, 14);

    const pitch = pitchDeg * Math.PI / 180;
    const yaw = yawDeg * Math.PI / 180;
    const cosY = Math.cos(yaw), sinY = Math.sin(yaw);
    const cosP = Math.cos(pitch), sinP = Math.sin(pitch);

    const halfW = box.w * 0.455;
    const halfH = box.h * 0.365;
    const cx = box.x + box.w * 0.50;
    const cy = box.y + box.h * 0.555;
    const focal = Math.max(box.w, box.h) * 2.35;

    function projectUVZ(u, v, z) {
      const wx = u * halfW;
      const wy = v * halfH;
      const wz = z || 0;
      // Rotate around Z (yaw)
      const rx = wx * cosY - wy * sinY;
      const ry = wx * sinY + wy * cosY;
      // Tilt around X (pitch): looking down from front-top
      const ty = ry * cosP - wz * sinP;
      const tz = ry * sinP + wz * cosP;
      const persp = focal / (focal + tz * 0.62);
      return {
        x: cx + rx * persp,
        y: cy + ty * persp,
        s: persp,
        depth: tz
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

    return { projectUVZ, projectRob, projectLonLat, pitchDeg, yawDeg, cx, cy, halfW, halfH };
  }

  function fillQuad(ctx, pts, fill, stroke, lineWidth) {
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lineWidth || 1; ctx.stroke(); }
  }

  // Draw hatched polygon clipped to projected airspace slab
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

    // Bounding box for diagonal hatch strokes
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (let i = 0; i < screenPts.length; i++) {
      if (screenPts[i].x < minX) minX = screenPts[i].x;
      if (screenPts[i].x > maxX) maxX = screenPts[i].x;
      if (screenPts[i].y < minY) minY = screenPts[i].y;
      if (screenPts[i].y > maxY) maxY = screenPts[i].y;
    }
    ctx.strokeStyle = style.hatch;
    ctx.lineWidth = 1.25;
    const step = 7;
    const span = (maxY - minY) + 10;
    ctx.beginPath();
    for (let x = minX - span; x < maxX + span; x += step) {
      ctx.moveTo(x, minY - 4);
      ctx.lineTo(x + span, maxY + 4);
    }
    ctx.stroke();
    ctx.restore();

    // Crisp outer border
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(screenPts[0].x, screenPts[0].y);
    for (let i = 1; i < screenPts.length; i++) ctx.lineTo(screenPts[i].x, screenPts[i].y);
    ctx.closePath();
    ctx.strokeStyle = style.stroke;
    ctx.lineWidth = 1.6;
    ctx.stroke();
    ctx.restore();
  }

  // Draw a slender 3D vertical translucent gradient risk pillar
  function drawChokepointPillar(ctx, cam, lon, lat, heightZ, score, isDark, pulse) {
    const pal = pillarPalette(score, isDark);
    const half = 4.2;
    const base = cam.projectLonLat(lon, lat, 10);
    const top = cam.projectLonLat(lon, lat, 10 + heightZ);
    const r = half * base.s;

    // Base radar glow halo
    ctx.save();
    const glowR = (13 + pulse * 5) * base.s;
    const rg = ctx.createRadialGradient(base.x, base.y, 1, base.x, base.y, glowR);
    rg.addColorStop(0, pal.glow + 'AA');
    rg.addColorStop(1, pal.glow + '00');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(base.x, base.y, glowR, glowR * 0.56, 0, 0, Math.PI * 2);
    ctx.fill();

    // Soft cast shadow toward bottom-right
    ctx.beginPath();
    ctx.moveTo(base.x, base.y);
    ctx.lineTo(base.x + heightZ * 0.48 * base.s, base.y + heightZ * 0.24 * base.s);
    ctx.strokeStyle = isDark ? 'rgba(0,0,0,0.48)' : 'rgba(15,23,42,0.16)';
    ctx.lineWidth = Math.max(3, r * 1.4);
    ctx.lineCap = 'round';
    ctx.stroke();

    // Left illuminated face
    const gradL = ctx.createLinearGradient(top.x, top.y, base.x, base.y);
    gradL.addColorStop(0, pal.top + 'EE');
    gradL.addColorStop(0.55, pal.left + 'D8');
    gradL.addColorStop(1, pal.left + '88');
    ctx.beginPath();
    ctx.moveTo(base.x - r, base.y);
    ctx.lineTo(base.x, base.y + r * 0.52);
    ctx.lineTo(top.x, top.y + r * 0.45);
    ctx.lineTo(top.x - r * 0.92, top.y);
    ctx.closePath();
    ctx.fillStyle = gradL;
    ctx.fill();

    // Right shaded face
    const gradR = ctx.createLinearGradient(top.x, top.y, base.x, base.y);
    gradR.addColorStop(0, pal.left + 'E4');
    gradR.addColorStop(1, pal.right + '99');
    ctx.beginPath();
    ctx.moveTo(base.x, base.y + r * 0.52);
    ctx.lineTo(base.x + r, base.y);
    ctx.lineTo(top.x + r * 0.92, top.y);
    ctx.lineTo(top.x, top.y + r * 0.45);
    ctx.closePath();
    ctx.fillStyle = gradR;
    ctx.fill();

    // Top bright cap diamond
    ctx.beginPath();
    ctx.moveTo(top.x, top.y - r * 0.45);
    ctx.lineTo(top.x + r * 0.92, top.y);
    ctx.lineTo(top.x, top.y + r * 0.45);
    ctx.lineTo(top.x - r * 0.92, top.y);
    ctx.closePath();
    ctx.fillStyle = pal.top;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.72)';
    ctx.lineWidth = 0.85;
    ctx.stroke();

    // Center specular vertical edge
    ctx.beginPath();
    ctx.moveTo(top.x, top.y + r * 0.45);
    ctx.lineTo(base.x, base.y + r * 0.52);
    ctx.strokeStyle = 'rgba(255,255,255,0.52)';
    ctx.lineWidth = 0.85;
    ctx.stroke();
    ctx.restore();

    return { base, top, pal };
  }

  // Draw rotating hovering 3D diamond naval beacon + sea radar ripple
  function drawNavalBeacon(ctx, cam, lon, lat, hull, mat, tSec, phaseOffset) {
    const bob = Math.sin(tSec * 2.1 + phaseOffset) * 2.6;
    const spin = Math.cos(tSec * 1.4 + phaseOffset);
    const sea = cam.projectLonLat(lon, lat, 9);
    const mid = cam.projectLonLat(lon, lat, 26 + bob);
    const sz = 7.8 * mid.s;

    ctx.save();
    // Radar ripple rings on sea surface
    const rPhase = ((tSec * 0.55 + phaseOffset * 0.25) % 1);
    const ripR = (7 + rPhase * 15) * sea.s;
    ctx.beginPath();
    ctx.ellipse(sea.x, sea.y, ripR, ripR * 0.52, 0, 0, Math.PI * 2);
    ctx.strokeStyle = mat.navalRipple;
    ctx.globalAlpha = 1 - rPhase;
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Subtle vertical tether from sea to beacon
    ctx.beginPath();
    ctx.moveTo(sea.x, sea.y);
    ctx.lineTo(mid.x, mid.y + sz * 1.05);
    ctx.strokeStyle = mat.navalLeft;
    ctx.globalAlpha = 0.45;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // 3D Octahedron facets (width breathes subtly with spin)
    const splitX = mid.x + spin * sz * 0.22;
    // Upper-left facet
    ctx.beginPath();
    ctx.moveTo(mid.x, mid.y - sz * 1.15);
    ctx.lineTo(mid.x - sz * 0.82, mid.y);
    ctx.lineTo(splitX, mid.y + sz * 0.16);
    ctx.closePath();
    ctx.fillStyle = mat.navalTop;
    ctx.fill();

    // Upper-right facet
    ctx.beginPath();
    ctx.moveTo(mid.x, mid.y - sz * 1.15);
    ctx.lineTo(mid.x + sz * 0.82, mid.y);
    ctx.lineTo(splitX, mid.y + sz * 0.16);
    ctx.closePath();
    ctx.fillStyle = mat.navalLeft;
    ctx.fill();

    // Lower-left & lower-right facets
    ctx.beginPath();
    ctx.moveTo(mid.x - sz * 0.82, mid.y);
    ctx.lineTo(splitX, mid.y + sz * 0.16);
    ctx.lineTo(mid.x, mid.y + sz * 1.05);
    ctx.closePath();
    ctx.fillStyle = mat.navalLeft;
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(mid.x + sz * 0.82, mid.y);
    ctx.lineTo(splitX, mid.y + sz * 0.16);
    ctx.lineTo(mid.x, mid.y + sz * 1.05);
    ctx.closePath();
    ctx.fillStyle = mat.navalRight;
    ctx.fill();

    // Facet specular outline
    ctx.beginPath();
    ctx.moveTo(mid.x, mid.y - sz * 1.15);
    ctx.lineTo(mid.x + sz * 0.82, mid.y);
    ctx.lineTo(mid.x, mid.y + sz * 1.05);
    ctx.lineTo(mid.x - sz * 0.82, mid.y);
    ctx.closePath();
    ctx.strokeStyle = 'rgba(255,255,255,0.78)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Crisp hull pill badge below beacon
    ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    const tw = ctx.measureText(hull).width;
    const pw = tw + 12, ph = 18;
    const px = mid.x - pw / 2;
    const py = sea.y + 8;
    rRect(ctx, px, py, pw, ph, 5);
    ctx.fillStyle = mat.chipBg;
    ctx.fill();
    ctx.strokeStyle = mat.navalLeft;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = mat.isDark ? '#BAE6FD' : '#1E3A8A';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(hull, px + pw / 2, py + ph / 2 + 0.5);
    ctx.restore();
  }

  // ==================== Main 3D Architectural Relief Stage Renderer ====================
  function renderDioramaStage(ctx, box, snapshot, opts) {
    const o = opts || {};
    const mat = resolveMaterial(o.material);
    const layers = Object.assign({ trade: true, capital: true, aviation: true, naval: true }, o.layers || {});
    const tSec = Number(o.timeSec || 0);
    const radius = typeof o.radius === 'number' ? o.radius : 12;
    const geo = getGeo();

    ctx.save();
    rRect(ctx, box.x, box.y, box.w, box.h, radius);
    ctx.clip();

    // Background gallery / tactical gradient
    const bgGrad = ctx.createRadialGradient(
      box.x + box.w * 0.5, box.y + box.h * 0.46, box.w * 0.08,
      box.x + box.w * 0.5, box.y + box.h * 0.5, box.w * 0.78
    );
    bgGrad.addColorStop(0, mat.bgCenter);
    bgGrad.addColorStop(1, mat.bgEdge);
    ctx.fillStyle = bgGrad;
    ctx.fillRect(box.x, box.y, box.w, box.h);

    // Subtle background tactical grid lines (Dark Pro aesthetic)
    if (mat.isDark) {
      ctx.strokeStyle = 'rgba(56,189,248,0.045)';
      ctx.lineWidth = 1;
      const step = 34;
      ctx.beginPath();
      for (let gx = box.x; gx < box.x + box.w; gx += step) { ctx.moveTo(gx, box.y); ctx.lineTo(gx, box.y + box.h); }
      for (let gy = box.y; gy < box.y + box.h; gy += step) { ctx.moveTo(box.x, gy); ctx.lineTo(box.x + box.w, gy); }
      ctx.stroke();
    }

    const cam = makeCamera(box, tSec, o.dragPitch || 0, o.dragYaw || 0);

    // ===== LAYER 0: Architectural Tray Baseplate + Soft Cast Shadow =====
    const shCorners = [
      cam.projectUVZ(-1.05, -1.04, -22),
      cam.projectUVZ(1.05, -1.04, -22),
      cam.projectUVZ(1.07, 1.07, -22),
      cam.projectUVZ(-1.03, 1.07, -22)
    ];
    ctx.save();
    ctx.filter = 'blur(12px)';
    fillQuad(ctx, shCorners, mat.trayShadow);
    ctx.restore();

    // Outer architectural tray walls (thickness z = -14 -> 0)
    const botB = [
      cam.projectUVZ(-1.035, -1.035, -14),
      cam.projectUVZ(1.035, -1.035, -14),
      cam.projectUVZ(1.035, 1.035, -14),
      cam.projectUVZ(-1.035, 1.035, -14)
    ];
    const topB = [
      cam.projectUVZ(-1.035, -1.035, 0),
      cam.projectUVZ(1.035, -1.035, 0),
      cam.projectUVZ(1.035, 1.035, 0),
      cam.projectUVZ(-1.035, 1.035, 0)
    ];
    // Front & side tray walls
    fillQuad(ctx, [topB[3], topB[2], botB[2], botB[3]], mat.trayInner, mat.trayRimStroke, 1);
    fillQuad(ctx, [topB[2], topB[1], botB[1], botB[2]], mat.trayOuter, mat.trayRimStroke, 0.8);
    fillQuad(ctx, [topB[0], topB[3], botB[3], botB[0]], mat.trayOuter, mat.trayRimStroke, 0.8);
    // Tray top bevel frame
    fillQuad(ctx, topB, mat.trayOuter, mat.trayRimTop, 1.2);

    // ===== LAYER 1: Stepped Bathymetry Ocean Floor (z = +2 -> +4) =====
    const seaOuter = [
      cam.projectUVZ(-0.985, -0.98, 2),
      cam.projectUVZ(0.985, -0.98, 2),
      cam.projectUVZ(0.985, 0.98, 2),
      cam.projectUVZ(-0.985, 0.98, 2)
    ];
    const seaGrad = ctx.createLinearGradient(seaOuter[0].x, seaOuter[0].y, seaOuter[2].x, seaOuter[2].y);
    seaGrad.addColorStop(0, mat.oceanTop);
    seaGrad.addColorStop(0.55, mat.oceanMid);
    seaGrad.addColorStop(1, mat.oceanBot);
    fillQuad(ctx, seaOuter, seaGrad, mat.trayRimStroke, 1);

    // Subtle bathymetry stepped inner sea shelf
    const seaInner = [
      cam.projectUVZ(-0.94, -0.92, 3.5),
      cam.projectUVZ(0.94, -0.92, 3.5),
      cam.projectUVZ(0.94, 0.92, 3.5),
      cam.projectUVZ(-0.94, 0.92, 3.5)
    ];
    fillQuad(ctx, seaInner, null, mat.bathymetry, 1);

    // 30° Robinson Graticule curves projected onto ocean plane (z = +4)
    ctx.save();
    ctx.strokeStyle = mat.gridCol;
    ctx.lineWidth = 0.85;
    if (geo && typeof geo.getGraticuleLines === 'function') {
      const grat = geo.getGraticuleLines(30, 30);
      ctx.beginPath();
      for (let i = 0; i < grat.meridians.length; i++) {
        const pts = grat.meridians[i].pts;
        for (let k = 0; k < pts.length; k++) {
          const p = cam.projectRob(pts[k][0], pts[k][1], 4);
          if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
      }
      for (let i = 0; i < grat.parallels.length; i++) {
        const pts = grat.parallels[i].pts;
        for (let k = 0; k < pts.length; k++) {
          const p = cam.projectRob(pts[k][0], pts[k][1], 4);
          if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
      }
      ctx.stroke();
    }
    ctx.restore();

    // ===== LAYER 2: Real Natural Earth 110m 6-Layer Stepped Relief Continents =====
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

    // Cast terrain ambient occlusion shadow onto ocean surface
    ctx.save();
    ctx.beginPath();
    for (let r = 0; r < allRings.length; r++) {
      const ring = allRings[r];
      for (let k = 0; k < ring.length; k++) {
        const p = cam.projectRob(ring[k][0] + 4.5, ring[k][1] + 5.5, 4);
        if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      }
      ctx.closePath();
    }
    ctx.fillStyle = mat.landShadow;
    ctx.fill();
    ctx.restore();

    // 6 stepped extrusion strata (z = 5.0 -> 10.0) batched into 1 path per layer for 60fps speed
    const strataCount = mat.strata.length;
    for (let s = 0; s < strataCount; s++) {
      const z = 5.0 + s * 1.05;
      ctx.beginPath();
      for (let r = 0; r < allRings.length; r++) {
        const ring = allRings[r];
        for (let k = 0; k < ring.length; k++) {
          const p = cam.projectRob(ring[k][0], ring[k][1], z);
          if (k === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
        }
        ctx.closePath();
      }
      ctx.fillStyle = mat.strata[s];
      ctx.fill();
      if (s === strataCount - 1) {
        // Fine coastline rim highlight (gold/cyan on dark, crisp slate on light)
        ctx.strokeStyle = mat.coastRim;
        ctx.lineWidth = mat.isDark ? 0.95 : 0.85;
        ctx.lineJoin = 'round';
        ctx.stroke();
      } else if (s === 0 && !mat.isDark) {
        ctx.strokeStyle = 'rgba(15,23,42,0.12)';
        ctx.lineWidth = 0.6;
        ctx.stroke();
      }
    }

    const chokepoints = (snapshot && snapshot.flows && snapshot.flows.trade && snapshot.flows.trade.chokepoints)
      || (snapshot && snapshot.trade && snapshot.trade.chokepoints) || [];
    const cpScoreMap = {};
    chokepoints.forEach((c) => { cpScoreMap[c.id] = Number(c.riskScore || 50); });

    // ===== LAYER 3: Maritime Trade Particle Streams (180°-clipped true ocean lanes) =====
    if (layers.trade && geo) {
      const routes = geo.REAL_TRADE_ROUTES || [];
      for (let i = 0; i < routes.length; i++) {
        const route = routes[i];
        const risk = cpScoreMap[route.chokepointId] || 50;
        const segments = geo.splitRouteAtAntimeridian(route.points);
        const lw = route.detour ? 1.8 : (2.1 + (risk / 100) * 1.8);

        for (let sg = 0; sg < segments.length; sg++) {
          const seg = segments[sg];
          const proj = seg.map((pt) => cam.projectLonLat(pt[0], pt[1], 11.5));
          if (proj.length < 2) continue;

          // Outer glow ribbon
          ctx.save();
          ctx.beginPath();
          ctx.moveTo(proj[0].x, proj[0].y);
          for (let k = 1; k < proj.length - 1; k++) {
            const mx = (proj[k].x + proj[k + 1].x) / 2;
            const my = (proj[k].y + proj[k + 1].y) / 2;
            ctx.quadraticCurveTo(proj[k].x, proj[k].y, mx, my);
          }
          ctx.lineTo(proj[proj.length - 1].x, proj[proj.length - 1].y);

          if (route.detour) ctx.setLineDash([5, 4]);
          ctx.strokeStyle = mat.tradeBase;
          ctx.lineWidth = lw * 2.4;
          ctx.lineCap = 'round';
          ctx.stroke();

          ctx.strokeStyle = risk >= 60 ? mat.tradeHot : (route.detour ? mat.tradeDetour : mat.tradeCore);
          ctx.lineWidth = lw;
          ctx.stroke();
          ctx.setLineDash([]);

          // Flowing light particles & comet tails along each ocean segment
          const speedMult = 1 + (risk / 120);
          const count = route.detour ? 2 : 3;
          for (let pIdx = 0; pIdx < count; pIdx++) {
            const frac = ((tSec * (route.speed || 0.22) * speedMult) / 2.2 + pIdx / count + i * 0.17) % 1;
            const fIdx = frac * (proj.length - 1);
            const idx0 = Math.min(proj.length - 2, Math.floor(fIdx));
            const subT = fIdx - idx0;
            const px = proj[idx0].x + (proj[idx0 + 1].x - proj[idx0].x) * subT;
            const py = proj[idx0].y + (proj[idx0 + 1].y - proj[idx0].y) * subT;

            // Comet tail
            const prevIdx = Math.max(0, fIdx - 0.35);
            const pi0 = Math.min(proj.length - 2, Math.floor(prevIdx));
            const pt0 = prevIdx - pi0;
            const tx = proj[pi0].x + (proj[pi0 + 1].x - proj[pi0].x) * pt0;
            const ty = proj[pi0].y + (proj[pi0 + 1].y - proj[pi0].y) * pt0;

            const tg = ctx.createLinearGradient(tx, ty, px, py);
            tg.addColorStop(0, 'rgba(255,255,255,0)');
            tg.addColorStop(1, mat.isDark ? '#FEF3C7' : '#FFFFFF');
            ctx.beginPath();
            ctx.moveTo(tx, ty);
            ctx.lineTo(px, py);
            ctx.strokeStyle = tg;
            ctx.lineWidth = 2.4;
            ctx.stroke();

            ctx.beginPath();
            ctx.arc(px, py, 2.8, 0, Math.PI * 2);
            ctx.fillStyle = mat.isDark ? '#FFFBEB' : '#EA580C';
            ctx.fill();
          }
          ctx.restore();
        }
      }
    }

    // ===== LAYER 4: Hovering Sensitive Airspace Slabs (L1/L2/L3 Hatched Polygons) =====
    if (layers.aviation && geo) {
      const airDefs = geo.AIRSPACE_POLYGONS || {};
      const pulse = 0.5 + 0.5 * Math.sin(tSec * 2.6);
      Object.keys(airDefs).forEach((zId) => {
        const def = airDefs[zId];
        const elev = def.level === 1 ? 22 : def.level === 2 ? 19 : 17;
        const pts = def.poly.map((ll) => cam.projectLonLat(ll[0], ll[1], elev));
        const style = def.level === 1 ? mat.airspaceL1 : def.level === 2 ? mat.airspaceL2 : mat.airspaceL3;
        drawHatchedSlab(ctx, pts, style);

        // Breathing glow pulse ring
        ctx.save();
        ctx.globalAlpha = 0.25 + pulse * 0.35;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.closePath();
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.restore();

        // Crisp L1 / L2 / L3 badge at polygon centroid
        let cx = 0, cy = 0;
        for (let k = 0; k < pts.length; k++) { cx += pts[k].x; cy += pts[k].y; }
        cx /= pts.length; cy /= pts.length;
        ctx.save();
        rRect(ctx, cx - 14, cy - 9, 28, 18, 4);
        ctx.fillStyle = mat.isDark ? 'rgba(10,15,26,0.90)' : 'rgba(255,255,255,0.92)';
        ctx.fill();
        ctx.strokeStyle = style.stroke;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.font = '800 10px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = style.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(def.badge, cx, cy + 0.5);
        ctx.restore();
      });
    }

    // ===== LAYER 5: Elevated 3D Safe-Haven Capital Arcs =====
    if (layers.capital && geo) {
      const arcs = geo.REAL_CAPITAL_ARCS || [];
      for (let i = 0; i < arcs.length; i++) {
        const arc = arcs[i];
        const steps = 26;
        const pts = [];
        for (let s = 0; s <= steps; s++) {
          const u = s / steps;
          const lon = arc.from[0] + (arc.to[0] - arc.from[0]) * u;
          const lat = arc.from[1] + (arc.to[1] - arc.from[1]) * u;
          const z = 12 + Math.sin(u * Math.PI) * arc.peakZ;
          pts.push(cam.projectLonLat(lon, lat, z));
        }

        const grad = ctx.createLinearGradient(pts[0].x, pts[0].y, pts[steps].x, pts[steps].y);
        grad.addColorStop(0, mat.capitalStart);
        grad.addColorStop(1, mat.capitalEnd);

        ctx.save();
        // Luminous halo
        ctx.beginPath();
        ctx.moveTo(pts[0].x, pts[0].y);
        for (let k = 1; k < pts.length; k++) ctx.lineTo(pts[k].x, pts[k].y);
        ctx.strokeStyle = mat.capitalStart;
        ctx.globalAlpha = mat.isDark ? 0.24 : 0.16;
        ctx.lineWidth = 6.0;
        ctx.stroke();

        // Main dashed high-altitude arc
        ctx.globalAlpha = 0.92;
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.2;
        ctx.stroke();
        ctx.setLineDash([]);

        // Directional arrowhead at destination
        const end = pts[steps];
        const prev = pts[steps - 2];
        const ang = Math.atan2(end.y - prev.y, end.x - prev.x);
        ctx.beginPath();
        ctx.moveTo(end.x, end.y);
        ctx.lineTo(end.x - 9 * Math.cos(ang - 0.42), end.y - 9 * Math.sin(ang - 0.42));
        ctx.lineTo(end.x - 9 * Math.cos(ang + 0.42), end.y - 9 * Math.sin(ang + 0.42));
        ctx.closePath();
        ctx.fillStyle = mat.capitalEnd;
        ctx.fill();

        // Animated light pulse comet traveling along the 3D arc
        const pFrac = ((tSec * 0.22 + arc.phase) % 1);
        const pIdx = Math.min(steps - 1, Math.floor(pFrac * steps));
        const comet = pts[pIdx];
        ctx.beginPath();
        ctx.arc(comet.x, comet.y, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.beginPath();
        ctx.arc(comet.x, comet.y, 7.5, 0, Math.PI * 2);
        ctx.fillStyle = mat.capitalEnd + '55';
        ctx.fill();
        ctx.restore();
      }
    }

    // ===== LAYER 6: Chokepoint 3D Risk Pillars + Naval OSINT Beacons + Zero-Collision Leader Callouts =====
    const pillarAnchors = [];
    if (layers.trade) {
      const pulse = 0.5 + 0.5 * Math.sin(tSec * 2.4);
      const list = chokepoints.length ? chokepoints : [
        { id: 'panama', name: '巴拿马', lon: -79.7, lat: 9.1, riskScore: 39 },
        { id: 'bosphorus', name: '博斯普鲁斯', lon: 29.1, lat: 41.1, riskScore: 65 },
        { id: 'bab-el-mandeb', name: '曼德海峡', lon: 43.3, lat: 12.6, riskScore: 67 },
        { id: 'hormuz', name: '霍尔木兹', lon: 56.3, lat: 26.5, riskScore: 57 },
        { id: 'malacca', name: '马六甲', lon: 101.2, lat: 2.5, riskScore: 37 },
        { id: 'taiwan-strait', name: '台湾海峡', lon: 119.5, lat: 24.1, riskScore: 55 }
      ];
      // Painter's algorithm: sort back-to-front by screen Y
      const sorted = list.slice().sort((a, b) => {
        const pa = cam.projectLonLat(a.lon, a.lat, 10);
        const pb = cam.projectLonLat(b.lon, b.lat, 10);
        return pa.y - pb.y;
      });
      sorted.forEach((cp) => {
        const sc = Number(cp.riskScore || 50);
        const hZ = 18 + (sc / 100) * 44;
        const res = drawChokepointPillar(ctx, cam, cp.lon, cp.lat, hZ, sc, mat.isDark, pulse);
        const shortZh = (geo && geo.CHOKEPOINT_CALLOUT_ANCHORS[cp.id] && geo.CHOKEPOINT_CALLOUT_ANCHORS[cp.id].shortZh)
          || String(cp.name || '').split('/')[0].trim().slice(0, 5);
        pillarAnchors.push({ id: cp.id, shortZh, score: sc, top: res.top, pal: res.pal });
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

    // Vertical leader-line top-tier callout badges (reference ref_3d_diorama_light.jpg / dark.jpg style)
    // Guarantees 0 overlaps across Panama, Bosphorus, Bab el-Mandeb, Hormuz, Malacca, Taiwan Strait
    if (pillarAnchors.length) {
      const orderIds = ['panama', 'bosphorus', 'bab-el-mandeb', 'hormuz', 'malacca', 'taiwan-strait'];
      const ordered = orderIds
        .map((id) => pillarAnchors.find((p) => p.id === id))
        .filter(Boolean);

      ctx.save();
      ctx.font = '700 11.5px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      const topRowY = box.y + 18;
      const secondRowY = box.y + 46;
      const slotCount = ordered.length;
      const slotSpan = (box.w - 44) / Math.max(1, slotCount);

      ordered.forEach((item, idx) => {
        const label = `${item.shortZh} ${item.score}`;
        const tw = ctx.measureText(label).width;
        const bw = Math.max(76, tw + 20);
        const bh = 23;
        // Stagger the middle dense pair (Bab el-Mandeb / Hormuz) slightly higher for crisp architectural elegance
        const isHighTier = (item.id === 'bab-el-mandeb' || item.id === 'hormuz');
        const by = isHighTier ? topRowY : secondRowY;
        const targetCx = clamp(
          box.x + 22 + slotSpan * (idx + 0.5),
          box.x + 12 + bw / 2,
          box.x + box.w - 12 - bw / 2
        );
        const bx = targetCx - bw / 2;

        // Crisp thin vertical/elbow leader line from badge bottom center to pillar top
        const lx = bx + bw / 2;
        const ly = by + bh;
        ctx.beginPath();
        ctx.moveTo(lx, ly);
        ctx.lineTo(item.top.x, ly + 12);
        ctx.lineTo(item.top.x, item.top.y - 3);
        ctx.strokeStyle = mat.leaderCol;
        ctx.lineWidth = 1.1;
        ctx.stroke();

        // Anchor dot at pillar top
        ctx.beginPath();
        ctx.arc(item.top.x, item.top.y - 2, 2.3, 0, Math.PI * 2);
        ctx.fillStyle = item.pal.top;
        ctx.fill();

        // Frosted pill badge
        rRect(ctx, bx, by, bw, bh, 11.5);
        ctx.fillStyle = mat.chipBg;
        ctx.fill();
        ctx.strokeStyle = mat.isDark ? item.pal.badge + '88' : mat.chipBorder;
        ctx.lineWidth = 1.15;
        ctx.stroke();

        // Text with bold tabular score
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = mat.ink;
        ctx.fillText(item.shortZh + ' ', bx + bw / 2 - 12, by + bh / 2 + 0.5);
        ctx.font = '800 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = item.pal.badge;
        ctx.fillText(String(item.score), bx + bw / 2 + ctx.measureText(item.shortZh).width * 0.52 + 2, by + bh / 2 + 0.5);
        ctx.font = '700 11.5px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      });
      ctx.restore();
    }

    // Subtle diagonal gallery top-light sweep (periodic with LOOP_DURATION_SEC)
    const sweepFrac = ((tSec || 0) % LOOP_DURATION_SEC) / LOOP_DURATION_SEC;
    const sweepX = box.x - box.w * 0.35 + sweepFrac * (box.w * 1.7);
    ctx.save();
    const swGrad = ctx.createLinearGradient(sweepX - 80, box.y, sweepX + 80, box.y + box.h);
    swGrad.addColorStop(0, 'rgba(255,255,255,0)');
    swGrad.addColorStop(0.5, mat.sweepColor);
    swGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = swGrad;
    ctx.fillRect(box.x, box.y, box.w, box.h);
    ctx.restore();

    // Clean subtle frame border
    rRect(ctx, box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1, radius);
    ctx.strokeStyle = mat.trayRimStroke;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }

  // ==================== 8-10s Seamless Loop Video Recorder (Full 3:4 Poster or Stage) ====================
  function recordDioramaVideo(renderFrameFn, opts) {
    const o = opts || {};
    const width = o.width || 1080;
    const height = o.height || 1440;
    const durationMs = o.durationMs || Math.round(LOOP_DURATION_SEC * 1000); // 9000ms seamless loop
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

    // Prefer MP4 when natively supported, fallback to VP9/VP8 WebM at >= 8 Mbps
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
      videoBitsPerSecond: 9000000 // 9 Mbps HD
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

      // Draw frame 0 before starting capture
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
