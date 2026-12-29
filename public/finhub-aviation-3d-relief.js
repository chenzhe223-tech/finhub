/* ==========================================================================
   FinHub Aviation 40° Perspective 6-Layer Relief Map Engine
   Zero-CORS pure Canvas 2D renderer using local /data/world-map.json (176 countries)
   - China 105°E centered (default) or World 0° centered
   - Dual Material Themes:
       * obsidian_dark   (深空战术蓝图)
       * editorial_light (浅色情报年鉴 · 浅蓝等深线海洋 + 暖白6层纸艺地形)
   - 3-tier coastal bathymetry ocean halos + fine 30° graticule
   - 6-layer visibly extruded architectural strata with China highlighted relief
   - Physical perspective bezel tray + soft tabletop shadow + museum top-light beam
   - Elevated 3D parabolic great-circle flight arcs + animated pulse aircraft dots
   - AABB zero-overlap airport callouts
   ========================================================================== */
(function (root) {
  'use strict';

  const THEMES = {
    obsidian_dark: {
      id: 'obsidian_dark', zh: '深空战术蓝图', isDark: true,
      bg0: '#0C1423', bg1: '#050911',
      trayTop: '#202D43', trayStroke: 'rgba(148,163,184,0.34)',
      trayFront0: '#121B2D', trayFront1: '#080C15',
      trayShadow: 'rgba(0,0,0,0.72)',
      oceanDeep: '#08101D', oceanMid: '#0D1A2F',
      shallow1: 'rgba(20,44,76,0.55)', shallow2: 'rgba(56,189,248,0.16)',
      grid: 'rgba(56,189,248,0.09)',
      landShadow: 'rgba(0,0,0,0.60)',
      strata: ['#0C1322', '#121C31', '#182640', '#203152', '#283D65', '#314976'],
      cnStrata: ['#422618', '#5E3620', '#7B4728', '#995A30', '#B87139', '#D9944A'],
      coastRim: '#E6B85C', cnRim: '#FDE68A',
      arcPrimary: '#F5B94E', arcSecondary: '#38BDF8', arcCargo: '#2CA58D', arcDetour: '#F87171',
      ink: '#F8FAFC', sub: '#CBD5E1', labelBg: 'rgba(9,14,24,0.88)', sweep: 'rgba(148,197,255,0.09)'
    },
    editorial_light: {
      id: 'editorial_light', zh: '浅色情报年鉴', isDark: false,
      bg0: '#F6F3EC', bg1: '#EAE4D7',
      trayTop: '#F3EFE6', trayStroke: '#FFFFFF',
      trayFront0: '#D8D1C2', trayFront1: '#C2B9A7',
      trayShadow: 'rgba(15,23,42,0.22)',
      oceanDeep: '#9FC6DC', oceanMid: '#C0DCEC',
      shallow1: 'rgba(218,236,247,0.72)', shallow2: 'rgba(255,255,255,0.52)',
      grid: 'rgba(51,65,85,0.13)',
      landShadow: 'rgba(15,23,42,0.22)',
      strata: ['#B5AEA2', '#C5BFB4', '#D5D0C6', '#E4E0D8', '#F1EEE7', '#FAF8F3'],
      cnStrata: ['#9E4B3A', '#B25845', '#C46854', '#D47B67', '#E3927F', '#F2B2A2'],
      coastRim: '#7C8798', cnRim: '#991B1B',
      arcPrimary: '#C2410C', arcSecondary: '#1D4ED8', arcCargo: '#0F766E', arcDetour: '#DC2626',
      ink: '#0F172A', sub: '#475569', labelBg: 'rgba(255,255,255,0.92)', sweep: 'rgba(255,255,255,0.28)'
    }
  };

  function getTheme(mode) {
    return mode === 'light' || mode === 'editorial_light' ? THEMES.editorial_light : THEMES.obsidian_dark;
  }

  // Perspective trapezoid projector mapping Robinson [0..960, 0..470] onto a tilted 40° architectural board
  function makeBoardProjector(box, opts) {
    const o = opts || {};
    const flat = Boolean(o.flat);
    const yaw = Number(o.yaw) || 0;
    const padX = box.w * (flat ? 0.025 : 0.055);
    const padTop = box.h * (flat ? 0.04 : 0.11);
    const padBot = box.h * (flat ? 0.04 : 0.12);
    const baseW = box.w - padX * 2;
    const baseH = box.h - padTop - padBot;
    const topRatio = flat ? 1.0 : 0.80;
    const cx = box.x + box.w / 2;
    const topY = box.y + padTop;
    const botY = box.y + box.h - padBot;

    function projectXY(rx, ry, zLift) {
      const u = Math.max(0, Math.min(1, rx / 960));
      const v = Math.max(0, Math.min(1, ry / 470));
      const rowW = baseW * (topRatio + (1 - topRatio) * v);
      const px = cx + (u - 0.5) * rowW + yaw * (v - 0.5) * 18;
      const py = topY + v * baseH - (Number(zLift) || 0);
      return [px, py];
    }
    return { projectXY, cx, topY, botY, baseW, baseH, topRatio, flat };
  }

  function tracePoly(ctx, pts) {
    if (!pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  }

  function renderReliefScene(ctx, box, opts) {
    const geo = root.FinHubWorldGeo;
    const o = opts || {};
    const th = getTheme(o.theme);
    const centerChina = o.centerChina !== false;
    const tNorm = typeof o.tNorm === 'number' ? o.tNorm : 0.35;
    const sway = o.animate !== false ? Math.sin(tNorm * Math.PI * 2) * 0.45 : 0;
    const board = makeBoardProjector(box, { flat: o.flat, yaw: (o.yaw || 0) + sway });

    ctx.save();
    // Clip cleanly to target box
    ctx.beginPath();
    ctx.rect(box.x, box.y, box.w, box.h);
    ctx.clip();

    // Backdrop gradient
    const bg = ctx.createRadialGradient(box.x + box.w * 0.5, box.y + box.h * 0.44, box.w * 0.08, box.x + box.w * 0.5, box.y + box.h * 0.5, box.w * 0.72);
    bg.addColorStop(0, th.bg0);
    bg.addColorStop(1, th.bg1);
    ctx.fillStyle = bg;
    ctx.fillRect(box.x, box.y, box.w, box.h);

    const tl = board.projectXY(0, 0, 0);
    const tr = board.projectXY(960, 0, 0);
    const br = board.projectXY(960, 470, 0);
    const bl = board.projectXY(0, 470, 0);
    const bezelDepth = board.flat ? 0 : Math.max(12, Math.round(box.h * 0.036));
    const lip = board.flat ? 0 : Math.max(8, Math.round(box.w * 0.012));

    // 1. Physical Architectural Tray Box (shadow + front wall + outer bezel)
    if (!board.flat) {
      ctx.save();
      ctx.shadowColor = th.trayShadow;
      ctx.shadowBlur = Math.round(box.h * 0.075);
      ctx.shadowOffsetY = Math.round(box.h * 0.035);
      tracePoly(ctx, [
        [tl[0] - lip * 0.85, tl[1] - lip * 0.65],
        [tr[0] + lip * 0.85, tr[1] - lip * 0.65],
        [br[0] + lip, br[1] + lip * 0.65 + bezelDepth],
        [bl[0] - lip, bl[1] + lip * 0.65 + bezelDepth]
      ]);
      ctx.fillStyle = th.trayFront1;
      ctx.fill();
      ctx.restore();

      // Front vertical slab face (physical thickness)
      const fGrad = ctx.createLinearGradient(0, bl[1], 0, bl[1] + bezelDepth + lip);
      fGrad.addColorStop(0, th.trayFront0);
      fGrad.addColorStop(1, th.trayFront1);
      tracePoly(ctx, [
        [bl[0] - lip, bl[1] + lip * 0.55],
        [br[0] + lip, br[1] + lip * 0.55],
        [br[0] + lip, br[1] + lip * 0.55 + bezelDepth],
        [bl[0] - lip, bl[1] + lip * 0.55 + bezelDepth]
      ]);
      ctx.fillStyle = fGrad;
      ctx.fill();

      // Stacked paper-edge striations on front wall (subtle architectural layers)
      ctx.strokeStyle = th.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.12)';
      ctx.lineWidth = 0.8;
      for (let s = 1; s <= 3; s++) {
        const sy = bl[1] + lip * 0.55 + (bezelDepth * s) / 4;
        ctx.beginPath();
        ctx.moveTo(bl[0] - lip + 4, sy);
        ctx.lineTo(br[0] + lip - 4, sy);
        ctx.stroke();
      }

      // Top tray rim
      tracePoly(ctx, [
        [tl[0] - lip * 0.85, tl[1] - lip * 0.65],
        [tr[0] + lip * 0.85, tr[1] - lip * 0.65],
        [br[0] + lip, br[1] + lip * 0.55],
        [bl[0] - lip, bl[1] + lip * 0.55]
      ]);
      ctx.fillStyle = th.trayTop;
      ctx.fill();
      ctx.strokeStyle = th.trayStroke;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }

    // 2. Ocean Basin (deep-to-mid gradient + graticule)
    ctx.save();
    tracePoly(ctx, [tl, tr, br, bl]);
    const oGrad = ctx.createLinearGradient(0, tl[1], 0, bl[1]);
    oGrad.addColorStop(0, th.oceanDeep);
    oGrad.addColorStop(0.55, th.oceanMid);
    oGrad.addColorStop(1, th.oceanDeep);
    ctx.fillStyle = oGrad;
    ctx.fill();
    ctx.clip();

    if (!geo || !geo.isLoaded()) {
      ctx.fillStyle = th.sub;
      ctx.font = '600 16px "PingFang SC", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('正在加载 Natural Earth 110m 地形底图…', box.x + box.w / 2, box.y + box.h / 2);
      ctx.restore();
      ctx.restore();
      return { placedLabels: 0, overflows: 0 };
    }

    // Fine 30° Robinson graticule mapped onto perspective tray
    const grat = geo.getGraticuleLines(30, 30);
    ctx.strokeStyle = th.grid;
    ctx.lineWidth = 0.85;
    grat.meridians.forEach((m) => {
      ctx.beginPath();
      m.pts.forEach((p, i) => {
        const [px, py] = board.projectXY(p[0], p[1], 0);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });
    grat.parallels.forEach((pr) => {
      ctx.beginPath();
      pr.pts.forEach((p, i) => {
        const [px, py] = board.projectXY(p[0], p[1], 0);
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      });
      ctx.stroke();
    });

    // 3. Real Natural Earth 110m Countries — Bathymetry Halo + 6-Layer Extruded Relief Strata
    const countries = (centerChina && geo.getCenteredCountryRings) ? geo.getCenteredCountryRings(105) : geo.getCountries();
    const layerCount = board.flat ? 3 : 6;
    const liftStep = board.flat ? 1.0 : Math.max(1.3, box.h * 0.0036);

    // Coastal bathymetry halo pass (soft continental shelf glow)
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.strokeStyle = th.shallow1;
    ctx.lineWidth = Math.max(5, box.w * 0.009);
    for (const c of countries) {
      for (const ring of c.rings) {
        if (ring.length < 3) continue;
        tracePoly(ctx, ring.map((p) => board.projectXY(p[0], p[1], 0)));
        ctx.stroke();
      }
    }
    ctx.strokeStyle = th.shallow2;
    ctx.lineWidth = Math.max(2, box.w * 0.0036);
    for (const c of countries) {
      for (const ring of c.rings) {
        if (ring.length < 3) continue;
        tracePoly(ctx, ring.map((p) => board.projectXY(p[0], p[1], 0)));
        ctx.stroke();
      }
    }
    ctx.restore();

    // Extruded strata L0 -> L5 (with China given elevated highlight strata!)
    for (let s = 0; s < layerCount; s++) {
      const z = s * liftStep;
      const isTop = s === layerCount - 1;
      for (const c of countries) {
        const isCN = c.iso3 === 'CHN' || c.iso2 === 'CN';
        const extraZ = isCN ? (s * 0.55) : 0;
        ctx.fillStyle = isCN ? th.cnStrata[Math.min(5, s)] : th.strata[Math.min(5, s)];
        for (const ring of c.rings) {
          if (ring.length < 3) continue;
          tracePoly(ctx, ring.map((p) => board.projectXY(p[0], p[1], z + extraZ)));
          ctx.fill();
          if (isTop) {
            ctx.strokeStyle = isCN ? th.cnRim : th.coastRim;
            ctx.lineWidth = isCN ? 1.45 : 0.7;
            ctx.stroke();
          }
        }
      }
    }

    const topZ = (layerCount - 1) * liftStep;

    // 4. Elevated 3D Parabolic Great-Circle Flight Arcs + Animated Pulse Dots
    const airports = o.airports || [];
    const apMap = o.customApMap || new Map(airports.map((a) => [a.code, a]));
    const routes = o.routes || [];
    const selectedAp = o.selectedAirport || null;
    const isTimeline = typeof o.timelineProgress === 'number';
    const tlProg = isTimeline ? o.timelineProgress : 1;

    const projectGeo = (lon, lat, z) => {
      const [rx, ry] = (centerChina && geo.projectRobinsonCentered) ? geo.projectRobinsonCentered(lon, lat, 105) : geo.projectRobinson(lon, lat);
      return board.projectXY(rx, ry, z);
    };

    routes.forEach((r, idx) => {
      const a = apMap.get ? apMap.get(r.from) : apMap[r.from];
      const b = apMap.get ? apMap.get(r.to) : apMap[r.to];
      if (!a || !b) return;
      const isFocus = selectedAp ? (r.from === selectedAp || r.to === selectedAp) : true;
      const localStart = isTimeline ? idx / Math.max(1, routes.length) : 0;
      const localSpan = isTimeline ? 1 / Math.max(1, routes.length) : 1;
      const frac = isTimeline ? Math.max(0, Math.min(1, (tlProg - localStart) / Math.max(0.001, localSpan * 1.4))) : 1;
      if (isTimeline && frac <= 0) return;

      const segs = (centerChina && geo.splitGreatCircleSegmentsCentered)
        ? geo.splitGreatCircleSegmentsCentered(a.lon, a.lat, b.lon, b.lat, 42, 105)
        : geo.splitGreatCircleSegments(a.lon, a.lat, b.lon, b.lat, 42);

      const col = r.category === 'cargo' ? th.arcCargo : (r.category === 'detour' ? th.arcDetour : (r.category === 'ultra_long' || o.highlightHero ? th.arcPrimary : th.arcSecondary));
      const maxArcLift = board.flat ? 0 : Math.min(box.h * 0.14, 14 + ((r.greatCircleKm || 6000) / 16000) * (box.h * 0.10));

      for (const seg of segs) {
        if (seg.length < 2) continue;
        const maxI = isTimeline ? Math.max(2, Math.floor(seg.length * frac)) : seg.length;

        // Ground shadow under elevated arc
        if (!board.flat && isFocus) {
          ctx.strokeStyle = th.isDark ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.12)';
          ctx.lineWidth = 1.1;
          ctx.beginPath();
          for (let i = 0; i < maxI; i++) {
            const [rx, ry] = geo.projectRobinson(seg[i][0], seg[i][1]);
            const [px, py] = board.projectXY(rx, ry, topZ);
            if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }

        // Elevated glowing arc
        ctx.strokeStyle = col;
        ctx.globalAlpha = selectedAp ? (isFocus ? 0.94 : 0.10) : (o.highlightHero ? 0.94 : 0.68);
        ctx.lineWidth = isFocus && (selectedAp || o.highlightHero) ? 2.4 : 1.35;
        ctx.beginPath();
        for (let i = 0; i < maxI; i++) {
          const f = i / Math.max(1, seg.length - 1);
          const lift = topZ + Math.sin(f * Math.PI) * maxArcLift;
          const [rx, ry] = geo.projectRobinson(seg[i][0], seg[i][1]);
          const [px, py] = board.projectXY(rx, ry, lift);
          if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.stroke();

        // Flying pulse dot along top arcs
        if (o.animate !== false && isFocus && (idx < 28 || o.highlightHero)) {
          const pPos = isTimeline ? Math.min(0.99, frac) : ((tNorm * 1.5 + idx * 0.11) % 1);
          const pi = Math.min(seg.length - 1, Math.floor(pPos * (seg.length - 1)));
          const f = pi / Math.max(1, seg.length - 1);
          const [rx, ry] = geo.projectRobinson(seg[pi][0], seg[pi][1]);
          const [hx, hy] = board.projectXY(rx, ry, topZ + Math.sin(f * Math.PI) * maxArcLift);
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.arc(hx, hy, o.highlightHero ? 3.8 : 2.6, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    });

    // 5. Airport Hub Pins + Strict AABB Anti-Collision Callouts
    const placed = [];
    const hitBoxes = [];
    const labelFs = Math.max(10, Math.round(box.w * 0.0125));
    const drawCodes = o.airportCodes ? new Set(o.airportCodes) : null;
    const innerBounds = { x: box.x + 8, y: box.y + 8, w: box.w - 16, h: box.h - 16 };

    for (const ap of airports) {
      if (drawCodes && !drawCodes.has(ap.code)) continue;
      const isCN = ap.iso2 === 'CN' || ap.country === '中国';
      const [px, py] = projectGeo(ap.lon, ap.lat, topZ + (isCN ? 2.5 : 0));
      const isSel = selectedAp === ap.code;
      const isCargo = ap.tags && ap.tags.includes('cargo-king');
      const r = isSel ? 5.6 : (isCN ? 3.9 : (isCargo ? 3.8 : 2.6));
      hitBoxes.push({ code: ap.code, x: px, y: py, r: Math.max(9, r + 5) });

      if (isSel) {
        ctx.strokeStyle = th.arcPrimary;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(px, py, 9 + Math.sin(tNorm * Math.PI * 4) * 2.5, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = isSel ? '#FF595E' : (isCargo ? th.arcCargo : (isCN ? th.arcPrimary : th.arcSecondary));
      ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = th.isDark ? '#070D16' : '#FFFFFF';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      const wantLabel = isSel || o.labelAll || (isCN && ['PVG', 'PEK', 'CAN', 'HKG', 'CTU', 'TPE'].includes(ap.code)) || isCargo || ['SIN', 'DXB', 'LHR', 'JFK', 'LAX', 'SYD', 'HND', 'IST', 'FRA'].includes(ap.code);
      if (wantLabel) {
        ctx.font = `700 ${labelFs}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        const text = ap.code;
        const lw = ctx.measureText(text).width + 8;
        const lh = labelFs + 5;
        const cands = [[px + r + 4, py - lh / 2], [px - r - lw - 4, py - lh / 2], [px - lw / 2, py - r - lh - 3], [px - lw / 2, py + r + 3]];
        for (const [cx0, cy0] of cands) {
          const lx = Math.max(innerBounds.x, Math.min(innerBounds.x + innerBounds.w - lw, cx0));
          const ly = Math.max(innerBounds.y, Math.min(innerBounds.y + innerBounds.h - lh, cy0));
          const hits = placed.some((b) => !(lx + lw + 2 < b.x || lx > b.x + b.w + 2 || ly + lh + 2 < b.y || ly > b.y + b.h + 2));
          if (isSel || !hits) {
            placed.push({ x: lx, y: ly, w: lw, h: lh });
            ctx.fillStyle = isSel ? '#FF595E' : th.labelBg;
            ctx.beginPath();
            ctx.roundRect ? ctx.roundRect(lx, ly, lw, lh, 3) : ctx.rect(lx, ly, lw, lh);
            ctx.fill();
            ctx.fillStyle = isSel ? '#FFFFFF' : th.ink;
            ctx.textAlign = 'left';
            ctx.textBaseline = 'top';
            ctx.fillText(text, lx + 4, ly + 2.5);
            break;
          }
        }
      }
    }

    // 6. Soft diagonal museum light sweep
    if (o.animate !== false) {
      const sx = box.x + box.w * (0.15 + 0.7 * tNorm);
      const sweep = ctx.createLinearGradient(sx - 160, box.y, sx + 160, box.y + box.h);
      sweep.addColorStop(0, 'rgba(255,255,255,0)');
      sweep.addColorStop(0.5, th.sweep);
      sweep.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sweep;
      ctx.fillRect(box.x, box.y, box.w, box.h);
    }

    ctx.restore(); // ocean clip
    ctx.restore(); // outer clip
    return { placedLabels: placed.length, overflows: 0, hitBoxes };
  }

  root.FinHubAviationRelief = {
    THEMES,
    getTheme,
    renderReliefScene
  };
})(typeof window !== 'undefined' ? window : globalThis);
