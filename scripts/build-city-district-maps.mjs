#!/usr/bin/env node
/**
 * Build lightweight pre-projected district choropleth maps for FinHub's 11 core Chinese cities.
 * Source: Aliyun DataV GeoAtlas v3 (official GB/T 2260 district boundaries).
 * Output: public/data/realestate-city-maps.json
 *
 * Each city entry contains:
 *   - id, zh, en, adcode, viewBox [0, 0, 860, 580]
 *   - scaleKm: nice round scale bar total km (e.g. 20, 30, 50)
 *   - scalePx: exact pixel width for scaleKm on the projected viewBox
 *   - geoLabels: subtle ambient geographic labels (e.g. 太湖, 长江, 珠江口, 钱塘江)
 *   - districts: [{ adcode, name, shortName, suffix, path, labelX, labelY, areaPx, bbox, callout? }]
 *   - functionalZones: [{ id, name, shortName, suffix, pinX, pinY, boxX, boxY, side }]
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_PATH = path.join(ROOT, 'public', 'data', 'realestate-city-maps.json');

const VIEW_W = 860;
const VIEW_H = 580;

// 11 core Chinese cities in FinHub Real Estate module
const CITY_SPECS = [
  {
    id: 'beijing', zh: '北京', en: 'BEIJING', adcode: '110000',
    pad: { top: 34, right: 145, bottom: 38, left: 135 },
    geoLabels: [
      { text: '燕 山', lon: 116.62, lat: 40.82 },
      { text: '永定河', lon: 115.65, lat: 39.72 }
    ]
  },
  {
    id: 'shanghai', zh: '上海', en: 'SHANGHAI', adcode: '310000',
    pad: { top: 32, right: 155, bottom: 34, left: 165 },
    geoLabels: [
      { text: '长 江 口', lon: 121.95, lat: 31.52 },
      { text: '东 海', lon: 122.05, lat: 30.88 },
      { text: '杭州湾', lon: 121.52, lat: 30.65 }
    ],
    // Small Puxi central districts forced to crisp margin callout cards
    forceCallouts: {
      '黄浦区': 'right',
      '静安区': 'left',
      '虹口区': 'right',
      '杨浦区': 'right',
      '长宁区': 'left',
      '普陀区': 'left',
      '徐汇区': 'left'
    }
  },
  {
    id: 'guangzhou', zh: '广州', en: 'GUANGZHOU', adcode: '440100',
    pad: { top: 30, right: 150, bottom: 34, left: 150 },
    geoLabels: [
      { text: '珠 江 口', lon: 113.72, lat: 22.65 },
      { text: '珠 江', lon: 113.45, lat: 22.95 }
    ],
    forceCallouts: {
      '越秀区': 'left',
      '荔湾区': 'left',
      '海珠区': 'left',
      '天河区': 'right'
    }
  },
  {
    id: 'shenzhen', zh: '深圳', en: 'SHENZHEN', adcode: '440300',
    pad: { top: 44, right: 148, bottom: 72, left: 72 },
    geoLabels: [
      { text: '珠 江 口', lon: 113.73, lat: 22.56 },
      { text: '深 圳 湾', lon: 113.98, lat: 22.46 },
      { text: '大 亚 湾', lon: 114.62, lat: 22.62 }
    ],
    forceCallouts: {
      '福田区': 'bottom',
      '罗湖区': 'bottom',
      '盐田区': 'bottom'
    },
    functionalZones: [
      {
        id: '440399',
        name: '大鹏新区',
        shortName: '大鹏',
        suffix: '新区',
        lon: 114.48,
        lat: 22.58,
        side: 'right',
        note: '大鹏新区为功能区（点位示意）'
      }
    ]
  },
  {
    id: 'hangzhou', zh: '杭州', en: 'HANGZHOU', adcode: '330100',
    pad: { top: 32, right: 155, bottom: 34, left: 100 },
    geoLabels: [
      { text: '钱 塘 江', lon: 120.38, lat: 30.22 },
      { text: '千 岛 湖', lon: 118.96, lat: 29.55 }
    ],
    forceCallouts: {
      '上城区': 'right',
      '拱墅区': 'right',
      '滨江区': 'right',
      '西湖区': 'right',
      '临平区': 'right',
      '钱塘区': 'right'
    }
  },
  {
    id: 'suzhou', zh: '苏州', en: 'SUZHOU', adcode: '320500',
    pad: { top: 30, right: 145, bottom: 34, left: 95 },
    geoLabels: [
      { text: '太\n湖', lon: 120.02, lat: 31.32 },
      { text: '长\n江', lon: 121.38, lat: 31.32 }
    ],
    aliasMap: {
      '虎丘区': { shortName: '高新', suffix: '区', displayName: '高新区', noteSuffix: '高新区即虎丘区' }
    },
    functionalZones: [
      {
        id: '320599',
        name: '工业园区',
        shortName: '工业园区',
        suffix: '',
        lon: 120.725,
        lat: 31.328,
        side: 'right',
        note: '工业园区为功能区（点位示意）'
      }
    ],
    forceCallouts: {
      '姑苏区': 'inline' // Keep inside if readable, or small font
    }
  },
  {
    id: 'wuxi', zh: '无锡', en: 'WUXI', adcode: '320200',
    pad: { top: 30, right: 145, bottom: 34, left: 95 },
    geoLabels: [
      { text: '太 湖', lon: 120.16, lat: 31.28 },
      { text: '长 江', lon: 120.22, lat: 31.98 }
    ],
    functionalZones: [
      {
        id: '320299',
        name: '经开区',
        shortName: '经开区',
        suffix: '',
        lon: 120.312,
        lat: 31.488,
        side: 'right',
        note: '经开区为功能区（太湖新城点位示意）'
      }
    ],
    forceCallouts: {
      '梁溪区': 'left'
    }
  },
  {
    id: 'nanjing', zh: '南京', en: 'NANJING', adcode: '320100',
    pad: { top: 28, right: 155, bottom: 30, left: 155 },
    geoLabels: [
      { text: '长 江', lon: 118.66, lat: 32.02 },
      { text: '石 臼 湖', lon: 118.88, lat: 31.44 }
    ],
    forceCallouts: {
      '鼓楼区': 'left',
      '玄武区': 'right',
      '秦淮区': 'right',
      '建邺区': 'left',
      '雨花台区': 'left'
    }
  },
  {
    id: 'chengdu', zh: '成都', en: 'CHENGDU', adcode: '510100',
    pad: { top: 30, right: 165, bottom: 34, left: 165 },
    geoLabels: [
      { text: '龙 泉 山', lon: 104.42, lat: 30.58 },
      { text: '岷 江', lon: 103.52, lat: 30.92 }
    ],
    functionalZones: [
      {
        id: '510199',
        name: '高新区',
        shortName: '高新区',
        suffix: '',
        lon: 104.065,
        lat: 30.565,
        side: 'right',
        note: '高新区/天府新区直管区为重点功能区示意'
      }
    ],
    forceCallouts: {
      '锦江区': 'right',
      '青羊区': 'left',
      '金牛区': 'left',
      '武侯区': 'left',
      '成华区': 'right'
    }
  },
  {
    id: 'xian', zh: '西安', en: 'XIAN', adcode: '610100',
    pad: { top: 36, right: 148, bottom: 42, left: 148 },
    geoLabels: [
      { text: '秦 岭', lon: 108.62, lat: 33.86 },
      { text: '渭 河', lon: 108.85, lat: 34.43 }
    ],
    functionalZones: [
      {
        id: '610199',
        name: '高新区',
        shortName: '高新',
        suffix: '区',
        lon: 108.86,
        lat: 34.21,
        side: 'left',
        note: '高新区为重点功能区（点位示意）'
      }
    ],
    forceCallouts: {
      '新城区': 'right',
      '碑林区': 'right',
      '莲湖区': 'left',
      '未央区': 'left',
      '雁塔区': 'right'
    }
  },
  {
    id: 'qingdao', zh: '青岛', en: 'QINGDAO', adcode: '370200',
    pad: { top: 28, right: 150, bottom: 32, left: 105 },
    geoLabels: [
      { text: '胶 州 湾', lon: 120.22, lat: 36.12 },
      { text: '黄 海', lon: 120.82, lat: 36.05 }
    ],
    forceCallouts: {
      '市南区': 'right',
      '市北区': 'right',
      '李沧区': 'right',
      '崂山区': 'right'
    }
  }
];

function stripSuffix(name) {
  const s = String(name || '').trim();
  if (s.length <= 2) return { shortName: s, suffix: '' };
  if (s.endsWith('新区')) return { shortName: s.slice(0, -2), suffix: '新区' };
  if (s.endsWith('区') || s.endsWith('市') || s.endsWith('县')) {
    return { shortName: s.slice(0, -1), suffix: s.slice(-1) };
  }
  return { shortName: s, suffix: '' };
}

// Web Mercator projection (degrees -> unitless planar meters/radians)
function mercatorProject(lon, lat) {
  const x = (lon * Math.PI) / 180;
  const clampedLat = Math.max(-85, Math.min(85, lat));
  const rad = (clampedLat * Math.PI) / 180;
  const y = -Math.log(Math.tan(Math.PI / 4 + rad / 2));
  return [x, y];
}

// Douglas-Peucker polyline simplification in screen px
function dpSimplify(pts, tol) {
  if (pts.length <= 4) return pts;
  const sqTol = tol * tol;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];

  while (stack.length) {
    const [first, last] = stack.pop();
    let maxDist = 0;
    let idx = -1;
    const [x1, y1] = pts[first];
    const [x2, y2] = pts[last];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;

    for (let i = first + 1; i < last; i++) {
      const [px, py] = pts[i];
      let dSq;
      if (lenSq === 0) {
        dSq = (px - x1) * (px - x1) + (py - y1) * (py - y1);
      } else {
        let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
        t = Math.max(0, Math.min(1, t));
        const projX = x1 + t * dx;
        const projY = y1 + t * dy;
        dSq = (px - projX) * (px - projX) + (py - projY) * (py - projY);
      }
      if (dSq > maxDist) {
        maxDist = dSq;
        idx = i;
      }
    }
    if (maxDist > sqTol && idx !== -1) {
      keep[idx] = 1;
      stack.push([first, idx], [idx, last]);
    }
  }
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    if (keep[i]) out.push(pts[i]);
  }
  return out.length >= 3 ? out : pts.slice(0, 3);
}

// Shoelace signed area and centroid for a ring
function ringStats(ring) {
  let area2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x0, y0] = ring[j];
    const [x1, y1] = ring[i];
    const cross = x0 * y1 - x1 * y0;
    area2 += cross;
    cx += (x0 + x1) * cross;
    cy += (y0 + y1) * cross;
  }
  const area = Math.abs(area2) / 2;
  if (Math.abs(area2) < 1e-6) {
    const mid = ring[Math.floor(ring.length / 2)] || [0, 0];
    return { area: 0, cx: mid[0], cy: mid[1] };
  }
  return { area, cx: cx / (3 * area2), cy: cy / (3 * area2) };
}

function pointInRing(px, py, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    const intersect = ((yi > py) !== (yj > py)) && (px < ((xj - xi) * (py - yi)) / (yj - yi + 1e-12) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

function distToRing(px, py, ring) {
  let minSq = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [x1, y1] = ring[j];
    const [x2, y2] = ring[i];
    const dx = x2 - x1;
    const dy = y2 - y1;
    const lenSq = dx * dx + dy * dy;
    let t = lenSq === 0 ? 0 : ((px - x1) * dx + (py - y1) * dy) / lenSq;
    t = Math.max(0, Math.min(1, t));
    const projX = x1 + t * dx;
    const projY = y1 + t * dy;
    const dSq = (px - projX) * (px - projX) + (py - projY) * (py - projY);
    if (dSq < minSq) minSq = dSq;
  }
  return Math.sqrt(minSq);
}

// Fast visual center (pole-of-inaccessibility grid refinement) so labels sit comfortably inside concave polygons
function visualCenter(ring) {
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const [x, y] of ring) {
    if (x < minX) minX = x;
    if (x > maxX) maxX = x;
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const st = ringStats(ring);
  let best = { x: st.cx, y: st.cy, d: pointInRing(st.cx, st.cy, ring) ? distToRing(st.cx, st.cy, ring) : -1 };
  const steps = 12;
  const stepX = (maxX - minX) / steps;
  const stepY = (maxY - minY) / steps;
  if (stepX > 0.5 && stepY > 0.5) {
    for (let ix = 1; ix < steps; ix++) {
      for (let iy = 1; iy < steps; iy++) {
        const px = minX + ix * stepX;
        const py = minY + iy * stepY;
        if (pointInRing(px, py, ring)) {
          const d = distToRing(px, py, ring);
          if (d > best.d) best = { x: px, y: py, d };
        }
      }
    }
    // Fine local search around best
    for (let dx = -2; dx <= 2; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        const px = best.x + dx * stepX * 0.25;
        const py = best.y + dy * stepY * 0.25;
        if (pointInRing(px, py, ring)) {
          const d = distToRing(px, py, ring);
          if (d > best.d) best = { x: px, y: py, d };
        }
      }
    }
  }
  return { x: Number(best.x.toFixed(1)), y: Number(best.y.toFixed(1)), radius: Number(Math.max(0, best.d).toFixed(1)) };
}

function chooseNiceScaleKm(kmPer100Px) {
  const candidates = [5, 10, 15, 20, 25, 30, 40, 50, 60, 80, 100];
  let best = 20;
  let bestDiff = Infinity;
  for (const c of candidates) {
    const px = (c / kmPer100Px) * 100;
    if (px >= 56 && px <= 135) {
      const diff = Math.abs(px - 88);
      if (diff < bestDiff) {
        bestDiff = diff;
        best = c;
      }
    }
  }
  return best;
}

function r1(n) {
  return Number(n.toFixed(1));
}

function ringToPath(ring) {
  if (!ring.length) return '';
  let d = `M${r1(ring[0][0])},${r1(ring[0][1])}`;
  for (let i = 1; i < ring.length; i++) {
    d += `L${r1(ring[i][0])},${r1(ring[i][1])}`;
  }
  return `${d}Z`;
}

async function fetchCityGeoJson(adcode) {
  const url = `https://geo.datav.aliyun.com/areas_v3/bound/${adcode}_full.json`;
  const res = await fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Referer': 'https://datav.aliyun.com/'
    }
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
  return res.json();
}

function layoutCalloutGroup(items, side, viewW, viewH) {
  if (!items.length) return;
  if (side === 'left' || side === 'right') {
    items.sort((a, b) => a.pinY - b.pinY);
    const boxW = 114;
    const boxH = 38;
    const gap = 8;
    const totalH = items.length * boxH + (items.length - 1) * gap;
    const minTop = 44;
    const maxBottom = viewH - 42;
    const centerAnchor = items.reduce((s, it) => s + it.pinY, 0) / items.length;
    let startY = Math.round(centerAnchor - totalH / 2);
    startY = Math.max(minTop, Math.min(maxBottom - totalH, startY));
    const boxX = side === 'left' ? 14 : (viewW - boxW - 14);
    items.forEach((it, idx) => {
      it.boxX = boxX;
      it.boxY = Math.round(startY + idx * (boxH + gap));
      it.boxW = boxW;
      it.boxH = boxH;
      it.side = side;
    });
  } else if (side === 'bottom') {
    items.sort((a, b) => a.pinX - b.pinX);
    const boxW = 112;
    const boxH = 38;
    const gap = 14;
    const totalW = items.length * boxW + (items.length - 1) * gap;
    const centerAnchor = items.reduce((s, it) => s + it.pinX, 0) / items.length;
    let startX = Math.round(centerAnchor - totalW / 2);
    startX = Math.max(150, Math.min(viewW - 16 - totalW, startX));
    const boxY = viewH - boxH - 14;
    items.forEach((it, idx) => {
      it.boxX = Math.round(startX + idx * (boxW + gap));
      it.boxY = boxY;
      it.boxW = boxW;
      it.boxH = boxH;
      it.side = 'bottom';
    });
  }
}

function buildCityMap(spec, geojson) {
  const features = (geojson.features || []).filter((f) => f && f.geometry && f.properties?.name);
  if (!features.length) throw new Error(`No features for ${spec.id}`);

  // 1. Collect Mercator bounds across all polygons
  let minMX = Infinity, maxMX = -Infinity, minMY = Infinity, maxMY = -Infinity;
  let latSum = 0, latCnt = 0;

  const extracted = features.map((f) => {
    const geom = f.geometry;
    const polyList = geom.type === 'Polygon'
      ? [geom.coordinates]
      : geom.type === 'MultiPolygon'
        ? geom.coordinates
        : [];
    const projectedPolys = polyList.map((poly) =>
      poly.map((ring) =>
        ring.map(([lon, lat]) => {
          latSum += lat;
          latCnt++;
          const [mx, my] = mercatorProject(lon, lat);
          if (mx < minMX) minMX = mx;
          if (mx > maxMX) maxMX = mx;
          if (my < minMY) minMY = my;
          if (my > maxMY) maxMY = my;
          return [mx, my];
        })
      )
    );
    return {
      adcode: String(f.properties.adcode || ''),
      rawName: String(f.properties.name || '').trim(),
      projectedPolys
    };
  });

  const pad = spec.pad || { top: 32, right: 140, bottom: 36, left: 120 };
  const availW = VIEW_W - pad.left - pad.right;
  const availH = VIEW_H - pad.top - pad.bottom;
  const spanX = Math.max(1e-6, maxMX - minMX);
  const spanY = Math.max(1e-6, maxMY - minMY);
  const scale = Math.min(availW / spanX, availH / spanY);
  const drawnW = spanX * scale;
  const drawnH = spanY * scale;
  const offsetX = pad.left + (availW - drawnW) / 2;
  const offsetY = pad.top + (availH - drawnH) / 2;

  const toScreen = (mx, my) => [
    offsetX + (mx - minMX) * scale,
    offsetY + (my - minMY) * scale
  ];
  const lonLatToScreen = (lon, lat) => {
    const [mx, my] = mercatorProject(lon, lat);
    return toScreen(mx, my);
  };

  // Real-world scale: at mean latitude, 1 radian of Mercator X = EarthRadius * cos(lat) km
  const meanLatRad = ((latSum / Math.max(1, latCnt)) * Math.PI) / 180;
  const kmPerMercatorRad = 6371.0088 * Math.cos(meanLatRad);
  const kmPerPx = kmPerMercatorRad / scale;
  const scaleKm = chooseNiceScaleKm(kmPerPx * 100);
  const scalePx = r1(scaleKm / kmPerPx);

  // 2. Simplify polygons & compute visual centers
  const districts = [];
  const calloutBuckets = { left: [], right: [], bottom: [] };

  for (const item of extracted) {
    const pathParts = [];
    let bestRing = null;
    let bestArea = -1;
    let totalArea = 0;
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;

    for (const poly of item.projectedPolys) {
      for (let rIdx = 0; rIdx < poly.length; rIdx++) {
        const screenRing = poly[rIdx].map(([mx, my]) => toScreen(mx, my));
        const st = ringStats(screenRing);
        // Drop microscopic islands (< 8 sq px) to keep JSON crisp & clean, unless it's the only polygon
        if (rIdx === 0 && st.area < 8 && item.projectedPolys.length > 1) continue;
        const simplified = dpSimplify(screenRing, 0.85);
        if (simplified.length < 3) continue;
        pathParts.push(ringToPath(simplified));
        if (rIdx === 0) {
          totalArea += st.area;
          if (st.area > bestArea) {
            bestArea = st.area;
            bestRing = simplified;
          }
          for (const [x, y] of simplified) {
            if (x < minX) minX = x;
            if (x > maxX) maxX = x;
            if (y < minY) minY = y;
            if (y > maxY) maxY = y;
          }
        }
      }
    }
    if (!pathParts.length || !bestRing) continue;

    const vc = visualCenter(bestRing);
    const alias = spec.aliasMap?.[item.rawName];
    const parsed = stripSuffix(alias?.displayName || item.rawName);
    const shortName = alias?.shortName || parsed.shortName;
    const suffix = alias?.suffix != null ? alias.suffix : parsed.suffix;

    const district = {
      adcode: item.adcode,
      name: alias?.displayName || item.rawName,
      rawName: item.rawName,
      shortName,
      suffix,
      path: pathParts.join(''),
      labelX: vc.x,
      labelY: vc.y,
      inscribedR: vc.radius,
      areaPx: Math.round(totalArea)
    };

    const forced = spec.forceCallouts?.[item.rawName];
    const needsCallout = (forced && forced !== 'inline') || (!forced && vc.radius < 15.5);
    if (needsCallout) {
      const side = (forced && forced !== 'inline')
        ? forced
        : (vc.x < VIEW_W * 0.48 ? 'left' : 'right');
      const co = { pinX: vc.x, pinY: vc.y, target: district };
      calloutBuckets[side].push(co);
    }

    districts.push(district);
  }

  // Add functional zone callouts (e.g., 苏州工业园区, 无锡经开区, 成都高新区)
  const functionalZones = (spec.functionalZones || []).map((fz) => {
    const [px, py] = lonLatToScreen(fz.lon, fz.lat);
    const zone = {
      adcode: fz.id,
      name: fz.name,
      shortName: fz.shortName || fz.name,
      suffix: fz.suffix || '',
      isFunctionalZone: true,
      note: fz.note || '',
      pinX: r1(px),
      pinY: r1(py)
    };
    const side = fz.side || (px < VIEW_W * 0.5 ? 'left' : 'right');
    calloutBuckets[side].push({ pinX: zone.pinX, pinY: zone.pinY, target: zone });
    return zone;
  });

  // Layout all callout boxes without overlap
  for (const side of ['left', 'right', 'bottom']) {
    layoutCalloutGroup(calloutBuckets[side], side, VIEW_W, VIEW_H);
    for (const co of calloutBuckets[side]) {
      co.target.callout = {
        pinX: r1(co.pinX),
        pinY: r1(co.pinY),
        boxX: co.boxX,
        boxY: co.boxY,
        boxW: co.boxW,
        boxH: co.boxH,
        side: co.side
      };
    }
  }

  const geoLabels = (spec.geoLabels || []).map((gl) => {
    const [x, y] = lonLatToScreen(gl.lon, gl.lat);
    return { text: gl.text, x: r1(x), y: r1(y) };
  });

  return {
    id: spec.id,
    zh: spec.zh,
    en: spec.en,
    adcode: spec.adcode,
    viewBox: [0, 0, VIEW_W, VIEW_H],
    scaleKm,
    scalePx,
    geoLabels,
    districts,
    functionalZones
  };
}

async function main() {
  const out = {
    meta: {
      source: 'Aliyun DataV GeoAtlas v3 (GB/T 2260 administrative boundaries, simplified)',
      generatedAt: new Date().toISOString().slice(0, 10),
      viewBox: [0, 0, VIEW_W, VIEW_H]
    },
    cities: {}
  };

  for (const spec of CITY_SPECS) {
    process.stdout.write(`Fetching ${spec.zh} (${spec.adcode})... `);
    const geo = await fetchCityGeoJson(spec.adcode);
    const cityMap = buildCityMap(spec, geo);
    out.cities[spec.id] = cityMap;
    console.log(`${cityMap.districts.length} districts + ${cityMap.functionalZones.length} functional zones, scale ${cityMap.scaleKm}km=${cityMap.scalePx}px`);
  }

  fs.mkdirSync(path.dirname(OUT_PATH), { recursive: true });
  const jsonText = JSON.stringify(out);
  fs.writeFileSync(OUT_PATH, jsonText, 'utf8');
  console.log(`\nWrote ${OUT_PATH} (${(jsonText.length / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
