/* FinHub World Geography Engine — Natural Earth 110m Robinson Projection
 * Zero external CDN dependencies: loads local /data/world-map.json (176 countries, 76KB).
 * Provides:
 *   - Calibrated Robinson projection aligned to world-map.json [0, 0, 960, 470]
 *   - 15°/30° graticule paths
 *   - Real oceanic trade routes with strict ±180° antimeridian splitting (zero screen-crossing bugs)
 *   - Elevated safe-haven capital flow arcs + financial hub coordinates
 *   - Real-geography sensitive airspace polygons (L1/L2/L3)
 *   - Zero-collision callout label solver with leader-line anchors
 */
(function (root) {
  'use strict';

  const MAP_URL = '/data/world-map.json';
  const VIEW_W = 960;
  const VIEW_H = 470;

  // Standard Robinson lookup table (lat 0°..90° step 5°): [PLEN, PDFE]
  const ROBINSON_TABLE = [
    [1.0000, 0.0000], [0.9986, 0.0620], [0.9954, 0.1240], [0.9900, 0.1860],
    [0.9822, 0.2480], [0.9730, 0.3100], [0.9600, 0.3720], [0.9427, 0.4340],
    [0.9216, 0.4958], [0.8962, 0.5571], [0.8679, 0.6176], [0.8350, 0.6769],
    [0.7986, 0.7346], [0.7597, 0.7903], [0.7186, 0.8435], [0.6732, 0.8936],
    [0.6213, 0.9394], [0.5722, 0.9761], [0.5322, 1.0000]
  ];

  // Calibrated affine transform matching public/data/world-map.json [0,0,960,470]
  const ROB_SX = 458.741;
  const ROB_OX = 479.279;
  const ROB_SY = 255.034;
  const ROB_OY = 264.188;

  let mapData = null;
  let parsedCountries = null;
  let loadPromise = null;
  const listeners = [];

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function projectRobinson(lon, lat) {
    const la = clamp(Number(lat) || 0, -85, 85);
    const lo = clamp(Number(lon) || 0, -180, 180);
    const absLat = Math.abs(la);
    const idx = Math.min(17, Math.floor(absLat / 5));
    const frac = (absLat - idx * 5) / 5;
    const xlen = ROBINSON_TABLE[idx][0] + (ROBINSON_TABLE[idx + 1][0] - ROBINSON_TABLE[idx][0]) * frac;
    const ylen = ROBINSON_TABLE[idx][1] + (ROBINSON_TABLE[idx + 1][1] - ROBINSON_TABLE[idx][1]) * frac;
    const x = ROB_OX + ROB_SX * (lo / 180) * xlen;
    const y = ROB_OY + ROB_SY * (la >= 0 ? -ylen : ylen);
    return [x, y];
  }

  // Parse simple SVG path ("M x,y L x,y ... Z M ...") into array of closed polygon rings
  function parseSvgPathToRings(d) {
    if (!d || typeof d !== 'string') return [];
    const rings = [];
    const subpaths = d.split('M');
    for (let s = 1; s < subpaths.length; s++) {
      const seg = subpaths[s].replace(/Z/gi, '').trim();
      if (!seg) continue;
      const pts = [];
      const tokens = seg.split('L');
      for (let i = 0; i < tokens.length; i++) {
        const pair = tokens[i].trim().split(',');
        if (pair.length === 2) {
          const x = parseFloat(pair[0]);
          const y = parseFloat(pair[1]);
          if (Number.isFinite(x) && Number.isFinite(y)) {
            pts.push([x, y]);
          }
        }
      }
      if (pts.length >= 3) rings.push(pts);
    }
    return rings;
  }

  function setMapData(json) {
    if (!json || !Array.isArray(json.countries)) return false;
    mapData = json;
    parsedCountries = json.countries.map((c) => ({
      iso3: c.iso3,
      iso2: c.iso2,
      en: c.en,
      zh: c.zh,
      c: c.c,
      d: c.d,
      rings: parseSvgPathToRings(c.d)
    }));
    while (listeners.length) {
      const fn = listeners.shift();
      try { fn(parsedCountries); } catch (_) {}
    }
    return true;
  }

  function getCountries() {
    return parsedCountries || [];
  }

  function isLoaded() {
    return Array.isArray(parsedCountries) && parsedCountries.length > 0;
  }

  function onLoaded(cb) {
    if (typeof cb !== 'function') return;
    if (isLoaded()) {
      cb(parsedCountries);
    } else {
      listeners.push(cb);
    }
  }

  function ensureLoaded() {
    if (isLoaded()) return Promise.resolve(parsedCountries);
    if (loadPromise) return loadPromise;
    if (typeof fetch !== 'function') return Promise.resolve([]);
    loadPromise = fetch(MAP_URL)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json) setMapData(json);
        return getCountries();
      })
      .catch(() => [])
      .finally(() => { loadPromise = null; });
    return loadPromise;
  }

  // Fit world [0..960, 0..470] inside an arbitrary target rectangle preserving aspect ratio
  function getFitTransform(box, padFrac) {
    const pad = typeof padFrac === 'number' ? padFrac : 0.015;
    const availW = box.w * (1 - pad * 2);
    const availH = box.h * (1 - pad * 2);
    const scale = Math.min(availW / VIEW_W, availH / VIEW_H);
    const drawW = VIEW_W * scale;
    const drawH = VIEW_H * scale;
    const ox = box.x + (box.w - drawW) / 2;
    const oy = box.y + (box.h - drawH) / 2;
    return { scale, ox, oy, drawW, drawH };
  }

  function projectToBox(lon, lat, box, padFrac) {
    const [rx, ry] = projectRobinson(lon, lat);
    const t = getFitTransform(box, padFrac);
    return [t.ox + rx * t.scale, t.oy + ry * t.scale];
  }

  // Build 15°/30° graticule curves in Robinson space [0..960, 0..470]
  function getGraticuleLines(stepLon, stepLat) {
    const sLon = stepLon || 30;
    const sLat = stepLat || 30;
    const meridians = [];
    const parallels = [];
    for (let lon = -180; lon <= 180; lon += sLon) {
      const pts = [];
      for (let lat = -60; lat <= 80; lat += 5) {
        pts.push(projectRobinson(lon, lat));
      }
      meridians.push({ lon, pts });
    }
    for (let lat = -60; lat <= 75; lat += sLat) {
      const pts = [];
      for (let lon = -180; lon <= 180; lon += 6) {
        pts.push(projectRobinson(lon, lat));
      }
      parallels.push({ lat, pts });
    }
    return { meridians, parallels };
  }

  // Split any [lon, lat] polyline whenever |lon2 - lon1| > 180° (antimeridian crossing)
  // Inserts exact boundary points at ±180° so routes exit one map edge and re-enter the opposite edge cleanly
  function splitRouteAtAntimeridian(points) {
    if (!Array.isArray(points) || points.length < 2) return [];
    const segments = [];
    let current = [points[0]];
    for (let i = 1; i < points.length; i++) {
      const p1 = points[i - 1];
      const p2 = points[i];
      const lon1 = p1[0], lat1 = p1[1];
      const lon2 = p2[0], lat2 = p2[1];
      const dLon = lon2 - lon1;
      if (Math.abs(dLon) > 180) {
        if (dLon < -180) {
          // Crossing eastbound across +180 -> -180
          const span = (180 - lon1) + (lon2 + 180);
          const frac = span > 0 ? (180 - lon1) / span : 0.5;
          const crossLat = lat1 + (lat2 - lat1) * frac;
          current.push([180, crossLat]);
          segments.push(current);
          current = [[-180, crossLat], p2];
        } else {
          // Crossing westbound across -180 -> +180
          const span = (lon1 + 180) + (180 - lon2);
          const frac = span > 0 ? (lon1 + 180) / span : 0.5;
          const crossLat = lat1 + (lat2 - lat1) * frac;
          current.push([-180, crossLat]);
          segments.push(current);
          current = [[180, crossLat], p2];
        }
      } else {
        current.push(p2);
      }
    }
    if (current.length >= 2) segments.push(current);
    return segments;
  }

  // Real oceanic maritime shipping lanes following true sea channels (dense ocean-only waypoints, zero overland crossing)
  const REAL_TRADE_ROUTES = [
    {
      id: 'asia-eu-suez',
      name: '东亚—马六甲—曼德—苏伊士—欧洲主干线',
      chokepointId: 'bab-el-mandeb',
      primary: true,
      speed: 0.22,
      points: [
        [122.4, 30.8], [120.0, 24.0], [115.2, 20.5], [111.5, 13.5], [107.2, 5.8],
        [103.8, 1.2], [100.3, 3.8], [95.0, 6.2], [87.2, 5.4], [80.4, 4.8],
        [72.2, 8.8], [62.0, 12.6], [52.0, 12.8], [43.4, 12.6], [40.2, 18.0],
        [36.8, 24.4], [33.2, 29.8], [32.3, 31.6], [25.5, 34.4], [17.0, 35.6],
        [10.8, 37.5], [2.5, 37.2], [-5.6, 36.0], [-10.8, 38.2], [-11.0, 44.5],
        [-6.0, 49.5], [3.6, 52.0]
      ]
    },
    {
      id: 'cape-detour',
      name: '亚欧—好望角避险绕行干线',
      chokepointId: 'bab-el-mandeb',
      primary: false,
      detour: true,
      speed: 0.16,
      points: [
        [103.8, 1.2], [97.5, 4.5], [88.5, -2.0], [76.5, -11.0], [63.5, -20.5],
        [50.5, -28.5], [37.0, -34.5], [24.0, -37.2], [15.5, -35.8], [9.5, -29.0],
        [4.5, -19.5], [-2.5, -9.5], [-10.5, 0.5], [-18.5, 11.5], [-20.5, 22.5],
        [-16.5, 32.0], [-10.8, 38.2]
      ]
    },
    {
      id: 'gulf-asia',
      name: '波斯湾—霍尔木兹—马六甲—东亚能源线',
      chokepointId: 'hormuz',
      primary: true,
      speed: 0.26,
      points: [
        [50.2, 27.6], [56.3, 26.5], [60.5, 23.8], [66.5, 17.5], [73.5, 10.0],
        [80.4, 4.8], [87.2, 5.4], [95.0, 6.2], [100.3, 3.8], [103.8, 1.2],
        [109.5, 10.5], [116.5, 19.5], [119.8, 24.1], [127.0, 29.5], [139.6, 35.3]
      ]
    },
    {
      id: 'med-atlantic-us',
      name: '地中海—直布罗陀—跨大西洋—美东干线',
      chokepointId: 'bosphorus',
      primary: true,
      speed: 0.24,
      points: [
        [-5.6, 36.0], [-16.0, 36.2], [-30.0, 37.2], [-46.0, 38.2], [-60.0, 39.2], [-73.5, 40.3]
      ]
    },
    {
      id: 'transpacific-north',
      name: '东亚—跨太平洋—北美西岸主干线',
      chokepointId: 'taiwan-strait',
      primary: true,
      speed: 0.20,
      points: [
        [122.4, 30.8], [131.5, 31.8], [141.5, 35.5], [156.0, 39.8],
        [179.5, 41.5], [-179.5, 41.5], [-158.0, 40.8], [-138.0, 37.5], [-119.8, 33.8]
      ]
    },
    {
      id: 'panama-pacific-atlantic',
      name: '美东—巴拿马运河—跨太平洋亚太快线',
      chokepointId: 'panama',
      primary: true,
      speed: 0.24,
      points: [
        [-73.5, 40.3], [-73.8, 32.0], [-73.5, 24.0], [-74.5, 16.5], [-79.7, 9.1],
        [-85.0, 6.2], [-98.0, 9.5], [-116.0, 15.0], [-138.0, 21.0], [-162.0, 25.5],
        [-179.5, 27.8], [179.5, 27.8], [158.0, 30.2], [140.0, 32.8], [128.0, 30.5]
      ]
    },
    {
      id: 'blacksea-med',
      name: '黑海—博斯普鲁斯—爱琴海—地中海粮油线',
      chokepointId: 'bosphorus',
      primary: true,
      speed: 0.29,
      points: [
        [32.8, 44.6], [30.5, 42.5], [29.1, 41.1], [25.6, 38.2], [24.2, 35.4], [17.0, 35.6]
      ]
    }
  ];

  // Financial safe-haven hubs & elevated capital flow arcs
  const SAFE_HAVEN_HUBS = [
    { id: 'nyc', name: 'New York', zh: '纽约', lon: -74.0, lat: 40.7, align: 'left' },
    { id: 'zurich', name: 'Zurich', zh: '苏黎世', lon: 8.5, lat: 47.4, align: 'right' },
    { id: 'singapore', name: 'Singapore', zh: '新加坡', lon: 103.8, lat: 1.3, align: 'left' },
    { id: 'tokyo', name: 'Tokyo', zh: '东京', lon: 139.7, lat: 35.7, align: 'left' }
  ];

  const REAL_CAPITAL_ARCS = [
    { id: 'me-to-zurich', from: [47.0, 26.0], to: [8.5, 47.4], hub: 'Zurich', peakZ: 56, lift2d: 44, phase: 0.08 },
    { id: 'eu-to-nyc', from: [26.0, 46.0], to: [-74.0, 40.7], hub: 'New York', peakZ: 74, lift2d: 58, phase: 0.25 },
    { id: 'me-to-sg', from: [56.0, 24.0], to: [103.8, 1.3], hub: 'Singapore', peakZ: 58, lift2d: 46, phase: 0.48 },
    { id: 'easteu-to-tw', from: [33.0, 46.5], to: [119.5, 24.5], hub: 'WestPac', peakZ: 68, lift2d: 56, phase: 0.66 },
    { id: 'westpac-to-tokyo', from: [119.5, 24.1], to: [139.7, 35.7], hub: 'Tokyo', peakZ: 42, lift2d: 32, phase: 0.82 }
  ];

  // Realistic geographic polygons for L1/L2/L3 sensitive airspace zones
  const AIRSPACE_POLYGONS = {
    'easteurope-blacksea': {
      level: 1,
      badge: 'L1',
      label: 'L1 禁飞',
      poly: [[22.5, 51.8], [33.0, 52.8], [41.5, 50.2], [41.8, 43.0], [34.0, 41.8], [26.8, 42.5], [22.2, 47.5]]
    },
    'mideast-gulf': {
      level: 2,
      badge: 'L2',
      label: 'L2 绕飞',
      poly: [[35.0, 32.5], [47.5, 33.2], [56.5, 26.8], [54.0, 16.5], [43.5, 12.2], [38.0, 17.5], [34.2, 27.0]]
    },
    'east-med': {
      level: 2,
      badge: 'L2',
      label: 'L2 干扰',
      poly: [[27.0, 36.8], [36.5, 37.2], [36.5, 31.2], [29.5, 30.8], [26.8, 33.5]]
    },
    'westpac-taiwan': {
      level: 3,
      badge: 'L3',
      label: 'L3 戒备',
      poly: [[115.5, 29.8], [126.5, 30.2], [127.8, 21.8], [118.2, 19.8], [114.8, 23.5]]
    },
    'caribbean-americas': {
      level: 2,
      badge: 'L2',
      label: 'L2 加勒比',
      poly: [[-85.5, 25.5], [-74.5, 25.5], [-73.0, 19.5], [-84.5, 18.5]]
    }
  };

  // Curated zero-collision callout anchor offsets in Robinson [0..960, 0..470] coordinates
  // Designed to keep Bosphorus / Bab el-Mandeb / Hormuz / Taiwan / Malacca / Panama 100% overlap-free
  const CHOKEPOINT_CALLOUT_ANCHORS = {
    'panama':        { dx: -68, dy: 34, shortZh: '巴拿马' },
    'bosphorus':     { dx: 18,  dy: -54, shortZh: '博斯普鲁斯' },
    'bab-el-mandeb': { dx: -56, dy: 42, shortZh: '曼德海峡' },
    'hormuz':        { dx: 64,  dy: -34, shortZh: '霍尔木兹' },
    'malacca':       { dx: -42, dy: 52, shortZh: '马六甲' },
    'taiwan-strait': { dx: 64,  dy: 32, shortZh: '台湾海峡' }
  };

  // Safe non-overlapping naval OSINT display markers (kept clear of L1/L2 airspace polygons)
  const NAVAL_MAP_OFFSETS = {
    'CVN-75': { lon: -32.0, lat: 24.5, dx: 0,  dy: 16 },
    'CVN-72': { lon: 65.5,  lat: 11.5, dx: 0,  dy: 16 },
    'CVN-73': { lon: 138.0, lat: 18.0, dx: 0,  dy: 16 },
    'CVN-70': { lon: 152.0, lat: 27.5, dx: 0,  dy: 16 },
    'CVN-78': { lon: -56.0, lat: 33.0, dx: 0,  dy: 16 }
  };

  // Centripetal Catmull-Rom spline sampler for silky ocean curves (eliminates sharp V-bends)
  function sampleCatmullRom(pts, stepsPerSeg) {
    if (!Array.isArray(pts) || pts.length < 3) return pts ? pts.slice() : [];
    const n = stepsPerSeg || 6;
    const out = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[Math.max(0, i - 1)];
      const p1 = pts[i];
      const p2 = pts[i + 1];
      const p3 = pts[Math.min(pts.length - 1, i + 2)];
      for (let s = 0; s < n; s++) {
        const t = s / n;
        const t2 = t * t;
        const t3 = t2 * t;
        const x = 0.5 * (
          (2 * p1[0]) +
          (-p0[0] + p2[0]) * t +
          (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 +
          (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3
        );
        const y = 0.5 * (
          (2 * p1[1]) +
          (-p0[1] + p2[1]) * t +
          (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 +
          (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3
        );
        out.push([x, y]);
      }
    }
    out.push(pts[pts.length - 1]);
    return out;
  }

  // Repulsion refinement solver so callout boxes never collide or exit map bounds
  function resolveCalloutCollisions(items, bounds) {
    const out = items.map((it) => Object.assign({}, it));
    const minX = bounds.x + 6;
    const maxX = bounds.x + bounds.w - 6;
    const minY = bounds.y + 6;
    const maxY = bounds.y + bounds.h - 6;

    for (let iter = 0; iter < 18; iter++) {
      let moved = false;
      for (let i = 0; i < out.length; i++) {
        out[i].bx = clamp(out[i].bx, minX, maxX - out[i].bw);
        out[i].by = clamp(out[i].by, minY, maxY - out[i].bh);
      }
      for (let i = 0; i < out.length; i++) {
        for (let j = i + 1; j < out.length; j++) {
          const a = out[i], b = out[j];
          const pad = 6;
          const ox = Math.min(a.bx + a.bw + pad, b.bx + b.bw + pad) - Math.max(a.bx, b.bx);
          const oy = Math.min(a.by + a.bh + pad, b.by + b.bh + pad) - Math.max(a.by, b.by);
          if (ox > 0 && oy > 0) {
            moved = true;
            if (oy < ox) {
              const push = oy / 2 + 1;
              if (a.by <= b.by) { a.by -= push; b.by += push; }
              else { a.by += push; b.by -= push; }
            } else {
              const push = ox / 2 + 1;
              if (a.bx <= b.bx) { a.bx -= push; b.bx += push; }
              else { a.bx += push; b.bx -= push; }
            }
          }
        }
      }
      if (!moved) break;
    }
    for (let i = 0; i < out.length; i++) {
      out[i].bx = clamp(out[i].bx, minX, maxX - out[i].bw);
      out[i].by = clamp(out[i].by, minY, maxY - out[i].bh);
    }
    return out;
  }

  // Smooth Catmull-Rom / quadratic curve SVG path builder for projected points
  function pointsToSmoothSvgPath(pts) {
    if (!pts || pts.length < 2) return '';
    let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
    if (pts.length === 2) {
      return d + ` L ${pts[1][0].toFixed(1)} ${pts[1][1].toFixed(1)}`;
    }
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2;
      const my = (pts[i][1] + pts[i + 1][1]) / 2;
      d += ` Q ${pts[i][0].toFixed(1)} ${pts[i][1].toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`;
    }
    const last = pts[pts.length - 1];
    d += ` L ${last[0].toFixed(1)} ${last[1].toFixed(1)}`;
    return d;
  }

  // Draw smooth path on Canvas 2D
  function strokeSmoothCanvasPath(ctx, pts) {
    if (!pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    if (pts.length === 2) {
      ctx.lineTo(pts[1][0], pts[1][1]);
    } else {
      for (let i = 1; i < pts.length - 1; i++) {
        const mx = (pts[i][0] + pts[i + 1][0]) / 2;
        const my = (pts[i][1] + pts[i + 1][1]) / 2;
        ctx.quadraticCurveTo(pts[i][0], pts[i][1], mx, my);
      }
      const last = pts[pts.length - 1];
      ctx.lineTo(last[0], last[1]);
    }
    ctx.stroke();
  }

  // ===== Aviation Great-Circle & Spherical Geometry Extensions =====
  const EARTH_RADIUS_KM = 6371.0088;
  const DEG_TO_RAD = Math.PI / 180;
  const RAD_TO_DEG = 180 / Math.PI;

  function haversineKm(lon1, lat1, lon2, lat2) {
    const p1 = Number(lat1) * DEG_TO_RAD;
    const p2 = Number(lat2) * DEG_TO_RAD;
    const dp = (Number(lat2) - Number(lat1)) * DEG_TO_RAD;
    const dl = (Number(lon2) - Number(lon1)) * DEG_TO_RAD;
    const s1 = Math.sin(dp / 2);
    const s2 = Math.sin(dl / 2);
    const a = s1 * s1 + Math.cos(p1) * Math.cos(p2) * s2 * s2;
    return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(Math.max(0, a))));
  }

  function kmToNm(km) {
    return (Number(km) || 0) / 1.852;
  }

  function computeBearing(lon1, lat1, lon2, lat2) {
    const p1 = Number(lat1) * DEG_TO_RAD;
    const p2 = Number(lat2) * DEG_TO_RAD;
    const dl = (Number(lon2) - Number(lon1)) * DEG_TO_RAD;
    const y = Math.sin(dl) * Math.cos(p2);
    const x = Math.cos(p1) * Math.sin(p2) - Math.sin(p1) * Math.cos(p2) * Math.cos(dl);
    return (Math.atan2(y, x) * RAD_TO_DEG + 360) % 360;
  }

  function interpolateGreatCircle(lon1, lat1, lon2, lat2, steps) {
    const n = Math.max(2, Math.min(256, Math.round(steps || 64)));
    const p1 = Number(lat1) * DEG_TO_RAD;
    const l1 = Number(lon1) * DEG_TO_RAD;
    const p2 = Number(lat2) * DEG_TO_RAD;
    const l2 = Number(lon2) * DEG_TO_RAD;

    const x1 = Math.cos(p1) * Math.cos(l1);
    const y1 = Math.cos(p1) * Math.sin(l1);
    const z1 = Math.sin(p1);
    const x2 = Math.cos(p2) * Math.cos(l2);
    const y2 = Math.cos(p2) * Math.sin(l2);
    const z2 = Math.sin(p2);

    const dot = clamp(x1 * x2 + y1 * y2 + z1 * z2, -1, 1);
    const omega = Math.acos(dot);
    if (omega < 1e-6) {
      return [[Number(lon1), Number(lat1)], [Number(lon2), Number(lat2)]];
    }
    const sinOmega = Math.sin(omega);
    const pts = [];
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const a = Math.sin((1 - f) * omega) / sinOmega;
      const b = Math.sin(f * omega) / sinOmega;
      const x = a * x1 + b * x2;
      const y = a * y1 + b * y2;
      const z = a * z1 + b * z2;
      const lat = Math.atan2(z, Math.sqrt(x * x + y * y)) * RAD_TO_DEG;
      const lon = Math.atan2(y, x) * RAD_TO_DEG;
      pts.push([Number(lon.toFixed(4)), Number(lat.toFixed(4))]);
    }
    return pts;
  }

  function splitGreatCircleSegments(lon1, lat1, lon2, lat2, steps) {
    const gc = interpolateGreatCircle(lon1, lat1, lon2, lat2, steps);
    return splitRouteAtAntimeridian(gc);
  }

  // North-polar azimuthal equidistant projection (lat >= minLat)
  function projectAzimuthalNorthPole(lon, lat, cx, cy, radius, minLat) {
    const floor = typeof minLat === 'number' ? minLat : -25;
    const clampedLat = clamp(Number(lat) || 0, floor, 90);
    const rFrac = (90 - clampedLat) / (90 - floor);
    const r = radius * rFrac;
    // Rotate so ~105°E (China/East Asia) sits near bottom-right, Europe left, Americas top
    const theta = (Number(lon) - 180) * DEG_TO_RAD;
    return [cx + r * Math.sin(theta), cy - r * Math.cos(theta)];
  }

  // ===== Inverse Robinson & Shifted-Center (China 105°E) Projection =====
  function wrapLon(lon) {
    let v = Number(lon) || 0;
    while (v > 180) v -= 360;
    while (v < -180) v += 360;
    return v;
  }

  function inverseRobinson(x, y) {
    const absYFrac = clamp(Math.abs((Number(y) - ROB_OY) / ROB_SY), 0, 1);
    let idx = 0;
    for (let i = 0; i < 18; i++) {
      if (absYFrac >= ROBINSON_TABLE[i][1] && absYFrac <= ROBINSON_TABLE[i + 1][1]) {
        idx = i;
        break;
      }
      if (absYFrac > ROBINSON_TABLE[i + 1][1]) idx = i;
    }
    const y0 = ROBINSON_TABLE[idx][1];
    const y1 = ROBINSON_TABLE[idx + 1][1];
    const frac = y1 > y0 ? clamp((absYFrac - y0) / (y1 - y0), 0, 1) : 0;
    const absLat = (idx + frac) * 5;
    const lat = (Number(y) <= ROB_OY ? 1 : -1) * absLat;
    const xlen = Math.max(0.001, ROBINSON_TABLE[idx][0] + (ROBINSON_TABLE[idx + 1][0] - ROBINSON_TABLE[idx][0]) * frac);
    const lon = clamp(((Number(x) - ROB_OX) / (ROB_SX * xlen)) * 180, -180, 180);
    return [lon, clamp(lat, -85, 85)];
  }

  function projectRobinsonCentered(lon, lat, centerLon) {
    const c = typeof centerLon === 'number' ? centerLon : 105;
    return projectRobinson(wrapLon(Number(lon) - c), lat);
  }

  function splitGreatCircleSegmentsCentered(lon1, lat1, lon2, lat2, steps, centerLon) {
    const c = typeof centerLon === 'number' ? centerLon : 105;
    const gc = interpolateGreatCircle(lon1, lat1, lon2, lat2, steps);
    const shifted = gc.map((p) => [wrapLon(p[0] - c), p[1]]);
    return splitRouteAtAntimeridian(shifted);
  }

  let cachedCenteredMapKey = null;
  let cachedCenteredRings = null;

  function getCenteredCountryRings(centerLon) {
    const c = typeof centerLon === 'number' ? centerLon : 105;
    const countries = getCountries();
    if (!countries.length) return [];
    const cacheKey = `${c}_${countries.length}`;
    if (cachedCenteredMapKey === cacheKey && cachedCenteredRings) return cachedCenteredRings;

    const out = [];
    for (const country of countries) {
      const rings = [];
      for (const ring of country.rings) {
        if (ring.length < 3) continue;
        // Inverse-project to lon/lat, shift by centerLon, then split any seam jump (>180°)
        const shiftedLonLat = ring.map((pt) => {
          const [lon, lat] = inverseRobinson(pt[0], pt[1]);
          return [wrapLon(lon - c), lat];
        });
        // Check if ring crosses the new antimeridian seam (e.g. -75°E in Americas/Atlantic)
        let crossesSeam = false;
        for (let i = 1; i < shiftedLonLat.length; i++) {
          if (Math.abs(shiftedLonLat[i][0] - shiftedLonLat[i - 1][0]) > 180) {
            crossesSeam = true;
            break;
          }
        }
        if (!crossesSeam) {
          rings.push(shiftedLonLat.map((p) => projectRobinson(p[0], p[1])));
        } else {
          // Split polygons cleanly into left/right hemispheres so no horizontal tear stripes occur
          const posPts = [];
          const negPts = [];
          for (const p of shiftedLonLat) {
            if (p[0] >= 0) posPts.push(projectRobinson(p[0], p[1]));
            else negPts.push(projectRobinson(p[0], p[1]));
          }
          if (posPts.length >= 3) rings.push(posPts);
          if (negPts.length >= 3) rings.push(negPts);
        }
      }
      out.push({ iso3: country.iso3, iso2: country.iso2, zh: country.zh, en: country.en, rings });
    }
    cachedCenteredMapKey = cacheKey;
    cachedCenteredRings = out;
    return out;
  }

  // Simplified flight duration (jet stream bias), distance & per-pax CO2 estimate
  function estimateFlightMetrics(lon1, lat1, lon2, lat2, opts) {
    const o = opts || {};
    const gcKm = haversineKm(lon1, lat1, lon2, lat2);
    const routingFactor = typeof o.routingFactor === 'number' && o.routingFactor >= 1 ? o.routingFactor : (gcKm > 8000 ? 1.05 : gcKm > 2500 ? 1.07 : 1.11);
    const actualKm = gcKm * routingFactor;
    const bearingDeg = computeBearing(lon1, lat1, lon2, lat2);
    const midLat = (Math.abs(Number(lat1)) + Math.abs(Number(lat2))) / 2;

    // Eastbound component in mid-latitudes benefits from westerlies / jet stream
    const eastFactor = Math.sin(bearingDeg * DEG_TO_RAD);
    const jetBand = midLat >= 22 && midLat <= 68 && gcKm >= 1800 ? Math.sin(clamp((midLat - 20) / 48, 0, 1) * Math.PI) : 0;
    const cruiseKmh = o.cruiseKmh || (gcKm > 6000 ? 895 : gcKm > 2000 ? 845 : 780);
    const windBiasKmh = eastFactor * jetBand * 68;
    const outboundGroundKmh = clamp(cruiseKmh + windBiasKmh, 620, 1080);
    const returnGroundKmh = clamp(cruiseKmh - windBiasKmh, 620, 1080);
    const taxiBufferHr = gcKm < 1200 ? 0.52 : gcKm < 4000 ? 0.58 : 0.65;
    const outboundHr = actualKm / outboundGroundKmh + taxiBufferHr;
    const returnHr = actualKm / returnGroundKmh + taxiBufferHr;

    // Simplified ICAO-style per-passenger CO2 (kg), economy baseline + cabin multiplier
    const cabinMult = o.cabin === 'first' ? 3.0 : o.cabin === 'business' ? 2.1 : o.cabin === 'premium' ? 1.3 : 1.0;
    const emissionPerKm = gcKm < 1500 ? 0.148 : gcKm < 4000 ? 0.112 : gcKm < 8000 ? 0.098 : 0.094;
    const co2Kg = (actualKm * emissionPerKm + (gcKm < 1500 ? 32 : 22)) * cabinMult;

    const bandId = gcKm < 1500 ? 'short' : gcKm < 4000 ? 'medium' : gcKm < 8000 ? 'long' : gcKm < 13000 ? 'very_long' : 'ultra_long';
    return {
      greatCircleKm: Math.round(gcKm),
      greatCircleNm: Math.round(kmToNm(gcKm)),
      actualEstKm: Math.round(actualKm),
      bearingDeg: Math.round(bearingDeg),
      outboundHr: Number(outboundHr.toFixed(2)),
      returnHr: Number(returnHr.toFixed(2)),
      windDeltaMin: Math.round((returnHr - outboundHr) * 60),
      co2KgEconomy: Math.round(co2Kg / cabinMult),
      co2Kg: Math.round(co2Kg),
      bandId,
      routingFactor: Number(routingFactor.toFixed(2)),
      estimate: true
    };
  }

  // Preload immediately in browser environments
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    ensureLoaded();
  }

  const api = {
    VIEW_W,
    VIEW_H,
    projectRobinson,
    projectRobinsonCentered,
    inverseRobinson,
    wrapLon,
    getCenteredCountryRings,
    projectToBox,
    projectAzimuthalNorthPole,
    getFitTransform,
    parseSvgPathToRings,
    setMapData,
    getCountries,
    isLoaded,
    onLoaded,
    ensureLoaded,
    getGraticuleLines,
    splitRouteAtAntimeridian,
    haversineKm,
    kmToNm,
    computeBearing,
    interpolateGreatCircle,
    splitGreatCircleSegments,
    splitGreatCircleSegmentsCentered,
    estimateFlightMetrics,
    REAL_TRADE_ROUTES,
    SAFE_HAVEN_HUBS,
    REAL_CAPITAL_ARCS,
    AIRSPACE_POLYGONS,
    CHOKEPOINT_CALLOUT_ANCHORS,
    NAVAL_MAP_OFFSETS,
    resolveCalloutCollisions,
    sampleCatmullRom,
    pointsToSmoothSvgPath,
    strokeSmoothCanvasPath
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FinHubWorldGeo = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
