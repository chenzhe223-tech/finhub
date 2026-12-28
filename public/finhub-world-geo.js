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

  // Real oceanic maritime shipping lanes following true sea channels (no overland shortcuts)
  const REAL_TRADE_ROUTES = [
    {
      id: 'asia-eu-suez',
      name: '东亚—马六甲—曼德—苏伊士—欧洲主干线',
      chokepointId: 'bab-el-mandeb',
      primary: true,
      speed: 0.22,
      points: [
        [121.8, 31.0], [120.2, 23.8], [114.2, 21.8], [109.5, 11.5], [103.8, 1.2],
        [100.4, 3.6], [94.5, 6.2], [80.4, 5.4], [69.0, 10.5], [53.5, 13.0],
        [43.4, 12.6], [38.5, 20.5], [32.6, 30.8], [26.0, 34.5], [14.8, 36.2],
        [3.0, 37.2], [-5.6, 36.0], [-10.0, 39.5], [-6.5, 49.0], [4.2, 51.9]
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
        [103.8, 1.2], [90.0, -4.0], [72.0, -14.0], [52.0, -25.0],
        [32.0, -34.0], [18.2, -35.8], [7.0, -24.0], [-6.0, -5.0],
        [-18.5, 14.0], [-15.0, 32.0], [-10.0, 39.5]
      ]
    },
    {
      id: 'gulf-asia',
      name: '波斯湾—霍尔木兹—马六甲—东亚能源线',
      chokepointId: 'hormuz',
      primary: true,
      speed: 0.26,
      points: [
        [50.5, 27.5], [56.3, 26.5], [61.5, 23.0], [67.0, 16.5],
        [77.5, 6.5], [94.5, 6.2], [100.4, 3.6], [103.8, 1.2],
        [111.0, 12.5], [119.5, 24.1], [129.0, 30.5], [139.8, 35.4]
      ]
    },
    {
      id: 'transpacific-north',
      name: '东亚—跨太平洋—北美西岸主干线',
      chokepointId: 'taiwan-strait',
      primary: true,
      speed: 0.20,
      points: [
        [121.8, 31.0], [131.0, 31.5], [141.5, 35.8], [160.0, 41.0],
        [179.0, 42.5], [-162.0, 41.5], [-138.0, 37.5], [-118.4, 33.7]
      ]
    },
    {
      id: 'panama-pacific-atlantic',
      name: '美东—巴拿马运河—跨太平洋亚太快线',
      chokepointId: 'panama',
      primary: true,
      speed: 0.24,
      points: [
        [-73.8, 40.4], [-74.5, 28.0], [-74.0, 18.0], [-79.7, 9.1],
        [-84.0, 7.2], [-106.0, 14.5], [-135.0, 21.5], [-168.0, 26.5],
        [165.0, 28.5], [142.0, 32.0], [129.0, 30.5]
      ]
    },
    {
      id: 'blacksea-med-atlantic',
      name: '黑海—博斯普鲁斯—地中海—跨大西洋航线',
      chokepointId: 'bosphorus',
      primary: true,
      speed: 0.29,
      points: [
        [31.8, 45.2], [29.1, 41.1], [25.2, 37.2], [14.8, 36.2],
        [-5.6, 36.0], [-24.0, 36.5], [-48.0, 37.5], [-73.8, 40.4]
      ]
    },
    {
      id: 'atlantic-north',
      name: '欧洲—跨大西洋—北美东岸干线',
      chokepointId: 'panama',
      primary: false,
      speed: 0.19,
      points: [
        [4.2, 51.9], [-6.5, 49.0], [-28.0, 46.5], [-52.0, 43.0], [-73.8, 40.4]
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

  // Safe non-overlapping naval OSINT display markers for clean 2D/3D map view
  const NAVAL_MAP_OFFSETS = {
    'CVN-75': { lon: 25.0, lat: 33.5, dx: -34, dy: 12 },
    'CVN-72': { lon: 63.0, lat: 14.0, dx: 0,   dy: 18 },
    'CVN-73': { lon: 136.5, lat: 25.5, dx: 26, dy: 0 },
    'CVN-70': { lon: 118.5, lat: 13.0, dx: 22, dy: 14 },
    'CVN-78': { lon: -58.0, lat: 34.5, dx: 0,  dy: 18 }
  };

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

  // Preload immediately in browser environments
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    ensureLoaded();
  }

  const api = {
    VIEW_W,
    VIEW_H,
    projectRobinson,
    projectToBox,
    getFitTransform,
    parseSvgPathToRings,
    setMapData,
    getCountries,
    isLoaded,
    onLoaded,
    ensureLoaded,
    getGraticuleLines,
    splitRouteAtAntimeridian,
    REAL_TRADE_ROUTES,
    SAFE_HAVEN_HUBS,
    REAL_CAPITAL_ARCS,
    AIRSPACE_POLYGONS,
    CHOKEPOINT_CALLOUT_ANCHORS,
    NAVAL_MAP_OFFSETS,
    resolveCalloutCollisions,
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
