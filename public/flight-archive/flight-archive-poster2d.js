/* ==========================================================================
   FinHub Flight Archive — 2D Magazine Poster Studio v2.0 (3:4 1080x1440)
   - Photorealistic local WebP aerial cloud/sky photography (5 presets, zero CORS)
   - Real photorealistic Airbus A350 transparent cutout foreground whose winglet
     physically occludes the giant condensed mileage typography
   - Anti-clutter great-circle route constellation (co-located hub deduplication
     + strict AABB label collision avoidance)
   - Crisp bottom signature: By DAVYLAB + dynamic Chinese/English tagline
   - Zero debug overlays, zero internal terminology
   ========================================================================== */
(function (root) {
  'use strict';

  const POSTER_W = 1080;
  const POSTER_H = 1440;
  const FOOTER_H = 104;
  const HERO_H = POSTER_H - FOOTER_H;

  const PRESETS = [
    {
      id: 'cobalt_clouds',
      name: '钴蓝云海',
      bgUrl: '/assets/flight-archive/bg-cobalt.webp',
      fgUrl: '/assets/flight-archive/fg-airliner-day.webp',
      skyStops: ['#052E7A', '#0E4FB5', '#3B82DC', '#A6C8EE'],
      heroText: '#FBE884',
      heroShadow: 'rgba(4,24,66,0.28)',
      routeColor: 'rgba(255,255,255,0.88)',
      routeDash: 'rgba(255,255,255,0.52)',
      nodeColor: '#FFFFFF',
      capsuleBg: 'rgba(248,249,250,0.88)',
      capsuleInk: '#111827',
      footerBg: '#F8F9FA',
      footerInk: '#111827',
      footerSub: '#4B5563',
      isDark: false
    },
    {
      id: 'midnight_window',
      name: '暗夜舷窗',
      bgUrl: '/assets/flight-archive/bg-midnight.webp',
      fgUrl: '/assets/flight-archive/fg-airliner-night.webp',
      skyStops: ['#050811', '#0B1426', '#122645', '#1C3B63'],
      heroText: '#F3CB6E',
      heroShadow: 'rgba(0,0,0,0.52)',
      routeColor: 'rgba(243,203,110,0.92)',
      routeDash: 'rgba(125,211,252,0.56)',
      nodeColor: '#FDE68A',
      capsuleBg: 'rgba(15,23,42,0.80)',
      capsuleInk: '#F8FAFC',
      footerBg: '#0B0D12',
      footerInk: '#F8FAFC',
      footerSub: '#94A3B8',
      isDark: true
    },
    {
      id: 'minimal_gallery',
      name: '极简画廊',
      bgUrl: '/assets/flight-archive/bg-gallery.webp',
      fgUrl: '/assets/flight-archive/fg-airliner-day.webp',
      skyStops: ['#E8EDF4', '#F1F4F8', '#F8F9FA', '#DCE4EE'],
      heroText: '#0F172A',
      heroShadow: 'rgba(15,23,42,0.10)',
      routeColor: 'rgba(29,78,216,0.82)',
      routeDash: 'rgba(185,28,28,0.56)',
      nodeColor: '#1D4ED8',
      capsuleBg: 'rgba(255,255,255,0.86)',
      capsuleInk: '#0F172A',
      footerBg: '#FFFFFF',
      footerInk: '#0F172A',
      footerSub: '#475569',
      isDark: false
    },
    {
      id: 'teal_film',
      name: '青绿胶片',
      bgUrl: '/assets/flight-archive/bg-teal.webp',
      fgUrl: '/assets/flight-archive/fg-airliner-day.webp',
      skyStops: ['#092D36', '#14535E', '#2A7F85', '#92C7C4'],
      heroText: '#F5E1B5',
      heroShadow: 'rgba(5,28,34,0.34)',
      routeColor: 'rgba(255,250,235,0.90)',
      routeDash: 'rgba(245,225,181,0.55)',
      nodeColor: '#FFFBEB',
      capsuleBg: 'rgba(248,249,250,0.88)',
      capsuleInk: '#0F2A30',
      footerBg: '#F8F9FA',
      footerInk: '#0F2A30',
      footerSub: '#3D5F66',
      isDark: false
    },
    {
      id: 'pop_contrast',
      name: '高对比撞色',
      bgUrl: '/assets/flight-archive/bg-contrast.webp',
      fgUrl: '/assets/flight-archive/fg-airliner-night.webp',
      skyStops: ['#0B0D12', '#171C28', '#B82E1C', '#E0482A'],
      heroText: '#F8FAFC',
      heroShadow: 'rgba(0,0,0,0.48)',
      routeColor: 'rgba(253,224,71,0.92)',
      routeDash: 'rgba(255,255,255,0.58)',
      nodeColor: '#FDE047',
      capsuleBg: 'rgba(11,13,18,0.82)',
      capsuleInk: '#F8FAFC',
      footerBg: '#0B0D12',
      footerInk: '#F8FAFC',
      footerSub: '#9CA3AF',
      isDark: true
    }
  ];

  // Same-origin local image cache (zero CORS)
  const imageCache = new Map();
  const pendingCallbacks = new Map();

  function getCachedImage(url, onReady) {
    if (!url || typeof Image === 'undefined') return null;
    const hit = imageCache.get(url);
    if (hit) {
      if (hit.complete && hit.naturalWidth > 0) return hit;
      if (onReady && pendingCallbacks.has(url)) pendingCallbacks.get(url).add(onReady);
      return null;
    }
    const img = new Image();
    img.decoding = 'async';
    const cbs = new Set();
    if (onReady) cbs.add(onReady);
    pendingCallbacks.set(url, cbs);
    imageCache.set(url, img);
    img.onload = () => {
      const list = pendingCallbacks.get(url);
      pendingCallbacks.delete(url);
      if (list) list.forEach((fn) => { try { fn(); } catch (_) {} });
    };
    img.onerror = () => {
      pendingCallbacks.delete(url);
    };
    img.src = url;
    return null;
  }

  function ensureAssetsLoaded(presetId) {
    const preset = getPreset(presetId);
    if (typeof Image === 'undefined') return Promise.resolve();
    const urls = [preset.bgUrl, preset.fgUrl].filter(Boolean);
    return Promise.all(urls.map((u) => new Promise((resolve) => {
      const ready = getCachedImage(u, resolve);
      if (ready) resolve();
      else setTimeout(resolve, 2500);
    })));
  }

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

  function drawGiantHeroNumber(ctx, W, kmText, preset) {
    ctx.save();
    const targetW = W * 0.90;
    const compressX = 0.62;
    const fontFamily = '"Impact", "Arial Narrow", "DIN Condensed", "Helvetica Neue", sans-serif';
    let fontSize = 370;
    ctx.font = `900 ${fontSize}px ${fontFamily}`;
    let measured = ctx.measureText(kmText).width * compressX;
    if (measured > targetW) {
      fontSize = Math.floor(fontSize * (targetW / measured));
      ctx.font = `900 ${fontSize}px ${fontFamily}`;
    }

    ctx.translate(W / 2, 42);
    ctx.scale(compressX, 1.07);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.shadowColor = preset.heroShadow;
    ctx.shadowBlur = 24;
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

  // Pick 5 spatially distinct signature hubs (prevents SHA+PVG+WUX+HGH piling on top of each other)
  function pickDistinctPosterHubs(airports) {
    const valid = (airports || []).filter((a) => Number.isFinite(a.lat) && Number.isFinite(a.lon));
    const picked = [];
    for (let i = 0; i < valid.length && picked.length < 5; i++) {
      const cand = valid[i];
      const tooClose = picked.some((p) => {
        const dLat = Math.abs(p.lat - cand.lat);
        const dLon = Math.abs(p.lon - cand.lon);
        return Math.hypot(dLat, dLon) < 5.5; // ~550km minimum geographic separation on mini poster map
      });
      if (!tooClose) picked.push(cand);
    }
    // If all flights are in one tight region, fill up to 4 hubs with relaxed spacing
    if (picked.length < 3) {
      for (let i = 0; i < valid.length && picked.length < 4; i++) {
        if (!picked.includes(valid[i])) picked.push(valid[i]);
      }
    }
    return picked;
  }

  function drawMiniRouteTopology(ctx, W, H, analytics, preset) {
    const airports = (analytics && analytics.airports) || [];
    const hubs = pickDistinctPosterHubs(airports);
    if (!hubs.length) return;

    // Curated airy editorial constellation slots on the open left-center sky (never overlapping the A350 fuselage!)
    const slots = [
      { x: 246, y: 565 }, // Primary home hub
      { x: 162, y: 710 }, // Regional / SW hub
      { x: 342, y: 845 }, // Southern / Oceania hub
      { x: 520, y: 590 }, // Western / Europe hub
      { x: 138, y: 520 }  // Secondary distant hub
    ];

    const pts = hubs.map((ap, i) => ({
      ap,
      x: slots[i % slots.length].x,
      y: slots[i % slots.length].y,
      idx: i
    }));
    const primary = pts[0];

    ctx.save();
    // Draw graceful great-circle style sweeping arcs from primary hub to each constellation point
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i];
      const dist = Math.hypot(p.x - primary.x, p.y - primary.y);
      const mx = (primary.x + p.x) / 2;
      const my = (primary.y + p.y) / 2 - Math.min(115, dist * 0.34);

      ctx.beginPath();
      ctx.moveTo(primary.x, primary.y);
      ctx.quadraticCurveTo(mx, my, p.x, p.y);
      ctx.strokeStyle = i % 2 === 1 ? preset.routeColor : preset.routeDash;
      ctx.lineWidth = i <= 2 ? 2.1 : 1.6;
      ctx.setLineDash(i % 2 === 0 ? [6, 6] : []);
      ctx.stroke();

      // Secondary inter-hub connecting curve for balanced editorial rhythm
      if (i >= 2) {
        const prev = pts[i - 1];
        ctx.beginPath();
        ctx.moveTo(prev.x, prev.y);
        ctx.quadraticCurveTo((prev.x + p.x) / 2 - 22, (prev.y + p.y) / 2 - 58, p.x, p.y);
        ctx.strokeStyle = preset.routeDash;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([5, 6]);
        ctx.stroke();
      }
    }

    // 3 sweeping horizon extensions passing behind the real A350 winglet
    const sweeps = [
      { tx: -25, ty: 525, lift: 76, dash: false },
      { tx: -25, ty: 650, lift: 68, dash: false },
      { tx: W + 20, ty: 530, lift: 135, dash: true }
    ];
    sweeps.forEach((sw) => {
      ctx.beginPath();
      ctx.moveTo(primary.x, primary.y);
      ctx.quadraticCurveTo((primary.x + sw.tx) / 2, Math.min(primary.y, sw.ty) - sw.lift, sw.tx, sw.ty);
      ctx.strokeStyle = sw.dash ? preset.routeDash : preset.routeColor;
      ctx.lineWidth = 1.6;
      ctx.setLineDash(sw.dash ? [6, 6] : []);
      ctx.stroke();
    });
    ctx.setLineDash([]);

    // Draw 4-point star pins + strict AABB collision-free IATA labels
    ctx.font = '700 22px "Inter", "SF Pro Display", "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    const placedBoxes = pts.map((p) => ({ x: p.x - 14, y: p.y - 14, w: 28, h: 28 }));

    pts.forEach((p, idx) => {
      drawStarPin(ctx, p.x, p.y, idx === 0 ? 11.5 : 9.5, preset.nodeColor);
      const label = p.ap.iata || '';
      const tw = ctx.measureText(label).width;
      const th = 22;
      const candidates = [
        { cx: p.x, cy: p.y - 28 },
        { cx: p.x, cy: p.y + 30 },
        { cx: p.x - tw / 2 - 20, cy: p.y },
        { cx: p.x + tw / 2 + 20, cy: p.y }
      ];
      let chosen = candidates[0];
      for (let c = 0; c < candidates.length; c++) {
        const cand = candidates[c];
        const bx = cand.cx - tw / 2 - 4;
        const by = cand.cy - th / 2 - 4;
        const bw = tw + 8;
        const bh = th + 8;
        const hit = placedBoxes.some((b) => !(bx + bw < b.x || bx > b.x + b.w || by + bh < b.y || by > b.y + b.h));
        if (!hit && bx > 18 && bx + bw < W - 18) {
          chosen = cand;
          placedBoxes.push({ x: bx, y: by, w: bw, h: bh });
          break;
        }
      }
      ctx.save();
      ctx.shadowColor = preset.isDark ? 'rgba(0,0,0,0.65)' : 'rgba(4,24,66,0.35)';
      ctx.shadowBlur = 8;
      ctx.fillStyle = preset.nodeColor;
      ctx.textAlign = 'center';
      ctx.fillText(label, chosen.cx, chosen.cy);
      ctx.restore();
    });
    ctx.restore();
  }

  function drawCoverImage(ctx, W, H, img) {
    const iw = img.naturalWidth || img.width || 1;
    const ih = img.naturalHeight || img.height || 1;
    const scale = Math.max(W / iw, H / ih);
    const dw = iw * scale;
    const dh = ih * scale;
    const dx = (W - dw) / 2;
    const dy = (H - dh) / 2;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, H);
    ctx.clip();
    ctx.drawImage(img, dx, dy, dw, dh);
    ctx.restore();
  }

  function drawDataCapsules(ctx, W, H, meta, preset) {
    const items = [meta.flightsLabel, meta.airportsLabel, meta.regionsLabel];
    ctx.save();
    ctx.font = '700 20px "Inter", "SF Pro Display", "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';

    let x = 44;
    const y = H - FOOTER_H - 76;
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
    const footY = H - FOOTER_H;
    ctx.save();
    ctx.fillStyle = preset.footerBg;
    ctx.fillRect(0, footY, W, FOOTER_H);

    ctx.fillStyle = preset.isDark ? 'rgba(255,255,255,0.10)' : 'rgba(15,23,42,0.08)';
    ctx.fillRect(0, footY, W, 1);

    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    ctx.fillStyle = preset.footerInk;
    ctx.font = '500 26px "Inter", "Helvetica Neue", sans-serif';
    ctx.fillText('By ', 44, footY + FOOTER_H / 2 + 1);
    const byW = ctx.measureText('By ').width;
    ctx.font = '800 26px "Inter", "Helvetica Neue", sans-serif';
    ctx.fillText('DAVYLAB', 44 + byW, footY + FOOTER_H / 2 + 1);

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

  function renderPoster(canvas, analytics, options) {
    const opts = options || {};
    const preset = getPreset(opts.presetId);
    const meta = buildDynamicMeta(analytics, opts.filters);

    if (canvas.width !== POSTER_W) canvas.width = POSTER_W;
    if (canvas.height !== POSTER_H) canvas.height = POSTER_H;
    const ctx = canvas.getContext('2d');

    // 1. Real photorealistic sky/cloud backdrop or user-uploaded custom photo
    const bgImg = opts.customBgImage || getCachedImage(preset.bgUrl, opts.onAssetReady);
    if (bgImg) {
      drawCoverImage(ctx, POSTER_W, HERO_H, bgImg);
      if (opts.customBgImage) {
        const scrim = ctx.createLinearGradient(0, 0, 0, HERO_H);
        scrim.addColorStop(0, preset.isDark ? 'rgba(5,8,17,0.46)' : 'rgba(6,36,92,0.28)');
        scrim.addColorStop(0.55, 'rgba(0,0,0,0.08)');
        scrim.addColorStop(1, preset.isDark ? 'rgba(5,8,17,0.52)' : 'rgba(6,24,58,0.26)');
        ctx.fillStyle = scrim;
        ctx.fillRect(0, 0, POSTER_W, HERO_H);
      }
    } else {
      const grad = ctx.createLinearGradient(0, 0, 0, HERO_H);
      preset.skyStops.forEach((col, i) => grad.addColorStop(i / Math.max(1, preset.skyStops.length - 1), col));
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, POSTER_W, HERO_H);
    }

    // 2. Giant foreground-occluded display mileage
    drawGiantHeroNumber(ctx, POSTER_W, meta.kmText, preset);

    // 3. Pure local anti-collision great-circle route constellation
    drawMiniRouteTopology(ctx, POSTER_W, POSTER_H, analytics, preset);

    // 4. Real photorealistic Airbus A350 transparent foreground layer (winglet cuts across giant KM text!)
    if (opts.keepForegroundAircraft !== false) {
      const fgImg = getCachedImage(preset.fgUrl, opts.onAssetReady);
      if (fgImg) {
        ctx.save();
        ctx.beginPath();
        ctx.rect(0, 0, POSTER_W, HERO_H);
        ctx.clip();
        ctx.drawImage(fgImg, 0, 0, POSTER_W, HERO_H);
        ctx.restore();
      }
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
      usesRealPhotoAssets: Boolean(preset.bgUrl && preset.fgUrl),
      renderedTexts: [meta.kmText, meta.flightsLabel, meta.airportsLabel, meta.regionsLabel, 'By DAVYLAB', meta.cnTagline, meta.enSub]
    };
  }

  async function exportPosterPng(analytics, options) {
    if (typeof document === 'undefined') return null;
    const opts = options || {};
    await ensureAssetsLoaded(opts.presetId);
    const off = document.createElement('canvas');
    off.width = POSTER_W;
    off.height = POSTER_H;
    const result = renderPoster(off, analytics, opts);
    const url = off.toDataURL('image/png');
    const a = document.createElement('a');
    const yrTag = (opts.filters && opts.filters.years && opts.filters.years.length)
      ? opts.filters.years.join('-')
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
    ensureAssetsLoaded,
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
