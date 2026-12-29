/**
 * FinHub China City Housing Price Choropleth Map & Editorial Poster Engine
 * Exposes window.FinHubCityPriceMap
 *
 * Features:
 *  - Zero external map dependencies: pure SVG choropleth + native Canvas Path2D 2x HD poster
 *  - Editorial archival poster aesthetic: warm rice-paper canvas (#F5F2EB), deep navy KPI bar,
 *    vermilion seal stamp, perceptual blue choropleth ramp, leader-line callouts, 2-col ranking
 *  - Compliant footer: By DAVYLAB attribution + mandatory investment risk notice + optional official QR
 */
(function (root) {
  'use strict';

  const RISK_NOTICE_ZH = '风险提示：市场有风险，投资需谨慎。内容及所列标的仅为行业研究与信息整理，不构成任何具体证券买卖或投资建议。';
  const RISK_NOTICE_EN = 'Risk Notice: Investing involves risk. For research & informational purposes only; not investment advice.';

  // Continuous perceptual blue ramp matching archival housing price map aesthetic
  const BLUE_STOPS = [
    [0.00, [232, 239, 246]], // #E8EFF6
    [0.22, [196, 216, 234]], // #C4D8EA
    [0.46, [139, 176, 211]], // #8BB0D3
    [0.70, [82, 128, 178]],  // #5280B2
    [0.88, [43, 86, 136]],   // #2B5688
    [1.00, [24, 54, 92]]     // #18365C
  ];

  // Diverging YoY ramp (Chinese financial convention: red up, green down)
  const YOY_STOPS = [
    [0.00, [34, 122, 86]],   // deep green
    [0.28, [122, 189, 158]], // soft green
    [0.50, [238, 236, 229]], // neutral warm gray
    [0.72, [229, 148, 138]], // soft coral red
    [1.00, [186, 54, 44]]    // deep crimson
  ];

  const MAP_THEME = {
    paperBg: '#F5F2EB',
    cardBg: '#FFFFFF',
    cardBorder: '#E5DFD2',
    navyDark: '#132D4E',
    navyMid: '#1C3D66',
    navyText: '#16355A',
    ink: '#151E2B',
    muted: '#6E747E',
    sub: '#8E887D',
    gold: '#B69560',
    sealRed: '#A92D26',
    upBg: '#FBEAE8',
    upInk: '#C43A2F',
    downBg: '#E6F4EC',
    downInk: '#1F7A54',
    flatBg: '#EEF1F4',
    flatInk: '#5B6472'
  };

  let cachedQrImg = null;
  let qrLoadPromise = null;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtComma(n) {
    const num = Math.round(Number(n) || 0);
    return num.toLocaleString('en-US');
  }

  function fmtWanTick(n) {
    const v = Number(n) || 0;
    if (v >= 10000) {
      const w = v / 10000;
      return `${w >= 10 ? w.toFixed(1) : (Math.abs(w - Math.round(w)) < 0.05 ? Math.round(w) : w.toFixed(1))}万`;
    }
    return `${(v / 10000).toFixed(2)}万`;
  }

  function fmtSignedPct(n, digits = 2) {
    const v = Number(n);
    if (!Number.isFinite(v)) return '0.00%';
    if (Math.abs(v) < 0.005) return `0.${'0'.repeat(digits)}%`;
    return `${v > 0 ? '+' : ''}${v.toFixed(digits)}%`;
  }

  function lerpRamp(stops, t) {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0));
    for (let i = 1; i < stops.length; i++) {
      if (clamped <= stops[i][0]) {
        const [t0, c0] = stops[i - 1];
        const [t1, c1] = stops[i];
        const f = (clamped - t0) / Math.max(1e-6, t1 - t0);
        const r = Math.round(c0[0] + (c1[0] - c0[0]) * f);
        const g = Math.round(c0[1] + (c1[1] - c0[1]) * f);
        const b = Math.round(c0[2] + (c1[2] - c0[2]) * f);
        return { r, g, b, css: `rgb(${r},${g},${b})`, luma: 0.299 * r + 0.587 * g + 0.114 * b };
      }
    }
    const last = stops[stops.length - 1][1];
    return { r: last[0], g: last[1], b: last[2], css: `rgb(${last[0]},${last[1]},${last[2]})`, luma: 0.299 * last[0] + 0.587 * last[1] + 0.114 * last[2] };
  }

  function priceToColor(price, minP, maxP) {
    // Mild sqrt compression prevents a single ultra-high core from washing out all outer districts
    const span = Math.max(1, maxP - minP);
    const linear = Math.max(0, Math.min(1, (price - minP) / span));
    const t = Math.pow(linear, 0.78);
    return lerpRamp(BLUE_STOPS, t);
  }

  function yoyToColor(yoy, maxAbsYoy) {
    const cap = Math.max(2, maxAbsYoy || 6);
    const t = 0.5 + (Math.max(-cap, Math.min(cap, Number(yoy) || 0)) / (2 * cap));
    return lerpRamp(YOY_STOPS, t);
  }

  function formatAsOfDisplay(asOfStr, zh) {
    const raw = String(asOfStr || '2026-12').trim();
    const m = raw.match(/^(\d{4})[-./](\d{1,2})/);
    if (!m) return { zhDate: raw, dotDate: raw };
    const yyyy = m[1];
    const mm = String(Number(m[2])).padStart(2, '0');
    return {
      zhDate: zh ? `${yyyy}年${Number(m[2])}月` : `${yyyy}.${mm}`,
      dotDate: `${yyyy}.${mm}`
    };
  }

  function computeCityMapStats(city, cityMap) {
    const list = Array.isArray(city?.districtPrices) ? city.districtPrices : [];
    const byAdcode = new Map(list.map((d) => [String(d.adcode), d]));
    const ranked = [...list].sort((a, b) => (b.price || 0) - (a.price || 0));
    const maxItem = ranked[0] || null;
    const minItem = ranked[ranked.length - 1] || null;

    let maxUp = null;
    let maxDown = null;
    let upCount = 0;
    let downCount = 0;
    let flatCount = 0;
    let maxAbsYoy = 2;

    for (const d of ranked) {
      const y = Number(d.yoyPct) || 0;
      if (Math.abs(y) > maxAbsYoy) maxAbsYoy = Math.abs(y);
      if (y > 0.005) {
        upCount++;
        if (!maxUp || y > maxUp.yoyPct) maxUp = d;
      } else if (y < -0.005) {
        downCount++;
        if (!maxDown || y < maxDown.yoyPct) maxDown = d;
      } else {
        flatCount++;
      }
    }

    // Highlight card #3: show 最大跌幅 if any district declined significantly, else 最大涨幅
    const primaryMove = maxDown
      ? { kind: 'down', labelZh: '最大跌幅', labelEn: 'Deepest Drop', item: maxDown }
      : { kind: 'up', labelZh: '最大涨幅', labelEn: 'Top Gain', item: maxUp || maxItem };

    const minPrice = minItem ? minItem.price : 0;
    const maxPrice = maxItem ? maxItem.price : 1;
    const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => Math.round(minPrice + (maxPrice - minPrice) * f));

    return {
      ranked,
      byAdcode,
      count: ranked.length,
      maxItem,
      minItem,
      minPrice,
      maxPrice,
      maxUp,
      maxDown,
      primaryMove,
      upCount,
      downCount,
      flatCount,
      maxAbsYoy,
      ticks,
      asOf: city?.districtMapMeta?.asOf || '2026-12',
      mapNoteZh: city?.districtMapMeta?.mapNoteZh || '',
      cityEn: (cityMap?.en || city?.en || city?.id || '').toUpperCase()
    };
  }

  function buildGeoEntryList(cityMap, stats) {
    const districts = (cityMap?.districts || []).map((g) => ({
      ...g,
      data: stats.byAdcode.get(String(g.adcode)) || null
    }));
    const zones = (cityMap?.functionalZones || []).map((z) => ({
      ...z,
      isFunctionalZone: true,
      data: stats.byAdcode.get(String(z.adcode)) || null
    }));
    return { districts, zones };
  }

  // ==================== INTERACTIVE WEB SVG BUILDER ====================

  function buildCityMapSvg(city, cityMap, opts = {}) {
    if (!city || !cityMap) return '';
    const stats = opts.stats || computeCityMapStats(city, cityMap);
    const mode = opts.colorMode === 'yoy' ? 'yoy' : 'price';
    const selectedAdcode = opts.selectedAdcode ? String(opts.selectedAdcode) : '';
    const [vx, vy, vw, vh] = cityMap.viewBox || [0, 0, 860, 580];
    const { districts, zones } = buildGeoEntryList(cityMap, stats);

    const getFill = (d) => {
      if (!d) return { css: '#DCE4EE', luma: 222 };
      return mode === 'yoy'
        ? yoyToColor(d.yoyPct, stats.maxAbsYoy)
        : priceToColor(d.price, stats.minPrice, stats.maxPrice);
    };

    const shapesSvg = districts.map((g) => {
      const fill = getFill(g.data);
      const active = selectedAdcode && String(g.adcode) === selectedAdcode;
      const tip = g.data
        ? `${g.name}：${fmtComma(g.data.price)} 元/㎡（近1年 ${fmtSignedPct(g.data.yoyPct, 1)}）`
        : g.name;
      return `<path class="fhcm-poly ${active ? 'is-active' : ''}" data-adcode="${esc(g.adcode)}" d="${g.path}" fill="${fill.css}" stroke="${active ? '#B69560' : '#FFFFFF'}" stroke-width="${active ? '2.4' : '1.35'}" stroke-linejoin="round" onclick="FinHubRealEstate.selectMapDistrict('${esc(g.adcode)}')" onmouseenter="FinHubRealEstate.hoverMapDistrict('${esc(g.adcode)}')"><title>${esc(tip)}</title></path>`;
    }).join('');

    // Ambient geographic labels (太湖 / 长江 / 珠江口 etc.)
    const geoLabelsSvg = (cityMap.geoLabels || []).map((gl) => {
      const lines = String(gl.text || '').split('\n');
      return `<g class="fhcm-geo-label" pointer-events="none">${lines.map((ln, idx) =>
        `<text x="${gl.x}" y="${gl.y + idx * 17}" text-anchor="middle" font-size="11.5" font-weight="500" fill="#B5AFA2" letter-spacing="3">${esc(ln)}</text>`
      ).join('')}</g>`;
    }).join('');

    // Inline labels for polygons without callout
    const inlineLabelsSvg = districts.filter((g) => !g.callout && g.data).map((g) => {
      const fill = getFill(g.data);
      const darkBg = fill.luma < 142;
      const titleCol = darkBg ? '#FFFFFF' : '#182433';
      const valCol = darkBg ? 'rgba(255,255,255,0.92)' : '#2B3A4D';
      const yoyCol = darkBg
        ? (g.data.yoyPct >= 0 ? '#FFD4CE' : '#B7F2D6')
        : (g.data.yoyPct >= 0 ? '#BE3429' : '#1B744E');
      const haloCol = darkBg ? 'rgba(18,38,66,0.52)' : 'rgba(255,255,255,0.72)';
      const compact = (g.inscribedR || 30) < 22;
      const nameFs = compact ? 10.5 : 13;
      const numFs = compact ? 9.2 : 10.5;
      const gap = compact ? 11.5 : 13.5;
      const baseY = g.labelY - (compact ? 4 : 5);
      return `
        <g class="fhcm-inline-lbl" pointer-events="none" style="paint-order:stroke;stroke:${haloCol};stroke-width:2.6px;stroke-linejoin:round;">
          <text x="${g.labelX}" y="${baseY}" text-anchor="middle" font-size="${nameFs}" font-weight="700" fill="${titleCol}">${esc(g.shortName)}</text>
          <text x="${g.labelX}" y="${baseY + gap}" text-anchor="middle" font-size="${numFs}" font-weight="700" fill="${valCol}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">${fmtComma(g.data.price)}</text>
          <text x="${g.labelX}" y="${baseY + gap * 2 - 1}" text-anchor="middle" font-size="${numFs - 0.8}" font-weight="600" fill="${yoyCol}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">${fmtSignedPct(g.data.yoyPct, 1)}</text>
        </g>
      `;
    }).join('');

    // Leader-line callout cards for dense core districts & functional zones
    const calloutTargets = [...districts.filter((g) => g.callout && g.data), ...zones.filter((z) => z.callout && z.data)];
    const calloutsSvg = calloutTargets.map((item) => {
      const co = item.callout;
      const d = item.data;
      const active = selectedAdcode && String(item.adcode) === selectedAdcode;
      const fill = getFill(d);
      const bx = co.boxX;
      const by = co.boxY;
      const bw = co.boxW;
      const bh = co.boxH;
      let anchorX = bx;
      let anchorY = by + bh / 2;
      if (co.side === 'left') {
        anchorX = bx + bw;
        anchorY = by + bh / 2;
      } else if (co.side === 'bottom') {
        anchorX = bx + bw / 2;
        anchorY = by;
      }
      const elbowX = co.side === 'bottom'
        ? co.pinX
        : (co.side === 'left' ? anchorX + 12 : anchorX - 12);
      const elbowY = co.side === 'bottom' ? anchorY - 10 : anchorY;
      const polyPts = co.side === 'bottom'
        ? `${co.pinX},${co.pinY} ${co.pinX},${elbowY} ${anchorX},${anchorY}`
        : `${co.pinX},${co.pinY} ${elbowX},${elbowY} ${anchorX},${anchorY}`;

      const yoyCol = d.yoyPct > 0.005 ? MAP_THEME.upInk : (d.yoyPct < -0.005 ? MAP_THEME.downInk : MAP_THEME.flatInk);
      const labelTitle = item.shortName + (item.isFunctionalZone ? '' : '');

      return `
        <g class="fhcm-callout ${active ? 'is-active' : ''}" data-adcode="${esc(item.adcode)}" onclick="FinHubRealEstate.selectMapDistrict('${esc(item.adcode)}')" onmouseenter="FinHubRealEstate.hoverMapDistrict('${esc(item.adcode)}')">
          <polyline points="${polyPts}" fill="none" stroke="${active ? '#B69560' : '#7C8798'}" stroke-width="${active ? '1.6' : '1.05'}" stroke-dasharray="3,2.5" />
          <circle cx="${co.pinX}" cy="${co.pinY}" r="${item.isFunctionalZone ? '4.2' : '3.2'}" fill="${active ? '#B69560' : '#16355A'}" stroke="#FFFFFF" stroke-width="1.5" />
          <rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="6" fill="#FFFFFF" stroke="${active ? '#B69560' : '#D9D2C4'}" stroke-width="${active ? '1.8' : '1.1'}" />
          <rect x="${bx}" y="${by + 5}" width="3.5" height="${bh - 10}" rx="1.5" fill="${fill.css}" />
          <text x="${bx + 9}" y="${by + 16}" font-size="11" font-weight="700" fill="#151E2B">${esc(labelTitle)}</text>
          <text x="${bx + bw - 7}" y="${by + 16}" text-anchor="end" font-size="11" font-weight="800" fill="#16355A" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">${fmtComma(d.price)}</text>
          <text x="${bx + 9}" y="${by + 31}" font-size="9.8" font-weight="700" fill="${yoyCol}" font-family="ui-monospace,SFMono-Regular,Menlo,monospace">${fmtSignedPct(d.yoyPct, 1)}</text>
          <text x="${bx + bw - 7}" y="${by + 31}" text-anchor="end" font-size="9" fill="#8C939E">${item.isFunctionalZone ? '功能区' : '近1年'}</text>
        </g>
      `;
    }).join('');

    // Compass rose (top-left)
    const compassSvg = `
      <g transform="translate(46, 46)" pointer-events="none">
        <circle cx="0" cy="0" r="16" fill="#FAF8F4" stroke="#DED8CA" stroke-width="1" />
        <text x="0" y="-21" text-anchor="middle" font-size="9.5" font-weight="700" fill="#5D6470" font-family="ui-monospace,monospace">N</text>
        <polygon points="0,-10 3.6,2 0,-0.8" fill="#16355A" />
        <polygon points="0,-10 -3.6,2 0,-0.8" fill="#8CA4BF" />
        <polygon points="0,10 3.2,2 0,-0.8" fill="#D5D9E0" />
        <polygon points="0,10 -3.2,2 0,-0.8" fill="#E6E9EE" />
      </g>
    `;

    // Scale bar (bottom-left)
    const sKm = cityMap.scaleKm || 20;
    const sPx = Math.max(48, Math.min(130, Number(cityMap.scalePx) || 84));
    const halfPx = (sPx / 2).toFixed(1);
    const sx = 24;
    const sy = vh - 26;
    const scaleBarSvg = `
      <g pointer-events="none">
        <rect x="${sx}" y="${sy}" width="${halfPx}" height="4.5" fill="#16355A" />
        <rect x="${sx + sPx / 2}" y="${sy}" width="${halfPx}" height="4.5" fill="#FFFFFF" stroke="#16355A" stroke-width="0.9" />
        <text x="${sx}" y="${sy - 5}" font-size="9.5" fill="#6F7580" font-family="ui-monospace,monospace">0</text>
        <text x="${sx + sPx / 2}" y="${sy - 5}" text-anchor="middle" font-size="9.5" fill="#6F7580" font-family="ui-monospace,monospace">${sKm / 2}</text>
        <text x="${sx + sPx}" y="${sy - 5}" text-anchor="middle" font-size="9.5" fill="#6F7580" font-family="ui-monospace,monospace">${sKm} km</text>
      </g>
    `;

    return `
      <svg class="fhcm-svg" viewBox="${vx} ${vy} ${vw} ${vh}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(city.zh)}房价地图">
        ${geoLabelsSvg}
        <g class="fhcm-polys">${shapesSvg}</g>
        ${inlineLabelsSvg}
        ${calloutsSvg}
        ${compassSvg}
        ${scaleBarSvg}
      </svg>
    `;
  }

  function renderCityPriceMapSection(city, cityMap, opts = {}) {
    const zh = opts.zh !== false;
    const allCities = opts.cities || [];
    const colorMode = opts.colorMode === 'yoy' ? 'yoy' : 'price';
    if (!city || !cityMap) {
      return `<div class="fhre-panel" style="text-align:center;padding:32px;color:var(--ink-muted);">${zh ? '正在加载城市行政区划地图数据...' : 'Loading city district map data...'}</div>`;
    }
    const stats = computeCityMapStats(city, cityMap);
    const dt = formatAsOfDisplay(stats.asOf, zh);
    const selected = stats.byAdcode.get(String(opts.selectedAdcode || '')) || stats.maxItem;
    const selRank = selected ? (stats.ranked.findIndex((d) => d.adcode === selected.adcode) + 1) : 1;

    const cityChips = allCities.map((c) => `
      <button class="fhre-chip ${c.inYrd ? 'yrd-accent' : ''} ${c.id === city.id ? 'active' : ''}" onclick="FinHubRealEstate.setState({mapCity:'${esc(c.id)}',mapSelectedAdcode:''})">${esc(zh ? c.zh : c.en)}</button>
    `).join('');

    const half = Math.ceil(stats.ranked.length / 2);
    const leftRank = stats.ranked.slice(0, half);
    const rightRank = stats.ranked.slice(half);

    const renderRankRow = (d, idx) => {
      const rankNum = String(idx + 1).padStart(2, '0');
      const pct = Math.max(8, Math.round((d.price / Math.max(1, stats.maxPrice)) * 100));
      const badgeCls = d.yoyPct > 0.005 ? 'is-up' : (d.yoyPct < -0.005 ? 'is-down' : 'is-flat');
      const isSel = selected && selected.adcode === d.adcode;
      return `
        <div class="fhcm-rank-row ${isSel ? 'is-selected' : ''}" onclick="FinHubRealEstate.selectMapDistrict('${esc(d.adcode)}')">
          <span class="fhcm-rank-no">${rankNum}</span>
          <span class="fhcm-rank-name"><strong>${esc(d.shortName)}</strong>${d.suffix ? `<small>${esc(d.suffix)}</small>` : ''}</span>
          <span class="fhcm-rank-bar-wrap"><span class="fhcm-rank-bar" style="width:${pct}%"></span></span>
          <span class="fhcm-rank-price">${fmtComma(d.price)}</span>
          <span class="fhcm-rank-yoy ${badgeCls}">${fmtSignedPct(d.yoyPct, 1)}</span>
        </div>
      `;
    };

    const moveItem = stats.primaryMove.item;
    const moveCls = stats.primaryMove.kind === 'down' ? 'is-down' : 'is-up';

    return `
      <div class="fhcm-toolbar">
        <div class="fhre-controls">${cityChips}</div>
        <div class="fhcm-actions">
          <div class="fhcm-seg">
            <button class="${colorMode === 'price' ? 'active' : ''}" onclick="FinHubRealEstate.setState({mapColorMode:'price'})">${zh ? '按均价着色' : 'By Price'}</button>
            <button class="${colorMode === 'yoy' ? 'active' : ''}" onclick="FinHubRealEstate.setState({mapColorMode:'yoy'})">${zh ? '按涨跌着色' : 'By YoY'}</button>
          </div>
          <button class="fhcm-refresh-btn" onclick="FinHubRealEstate.refreshLive(true)" ${opts.loadingLive ? 'disabled' : ''}>
            ${opts.loadingLive ? '⏳' : '🔄'} ${zh ? '刷新实采' : 'Refresh'}
          </button>
          <button class="fhdt-video-btn" onclick="FinHubRealEstate.openAnimPoster('city_map_evo','${esc(city.id)}')">
            🎬 ${zh ? `导出${city.zh}动态视频` : `${city.en} Video`}
          </button>
          <button class="fhcm-export-btn" onclick="FinHubRealEstate.openPoster('china_city_price_map','${esc(city.id)}')">
            📸 ${zh ? `导出${city.zh}房价地图海报` : `Export ${city.en} Map Poster`}
          </button>
        </div>
      </div>

      <div class="fhcm-editorial-shell">
        <!-- Editorial Masthead -->
        <div class="fhcm-masthead">
          <div class="fhcm-mast-left">
            <div class="fhcm-mast-top">
              <span class="fhcm-brand-pill">FinHub 房产图鉴</span>
              <span class="fhcm-mast-en">MONTHLY HOUSING PRICE MAP / ${esc(stats.cityEn)}</span>
            </div>
            <h2 class="fhcm-title">
              <span class="fhcm-title-date">${esc(dt.zhDate)}</span>
              <span class="fhcm-title-city">${esc(zh ? `${city.zh}房价地图` : `${city.en} Housing Price Map`)}</span>
            </h2>
            <div class="fhcm-subtitle">
              <span class="fhcm-gold-line"></span>
              <span>${zh ? `${stats.count}区域 参考均价 × 近1年涨跌幅全景` : `${stats.count} Districts · Reference Price × 1Y Change`}</span>
            </div>
          </div>
          <div class="fhcm-mast-right">
            <div class="fhcm-meta-tag">${esc(dt.dotDate)} · ${esc(stats.cityEn)} · ${stats.count} AREAS</div>
            <div class="fhcm-seal" aria-hidden="true">
              <div class="fhcm-seal-inner">
                <span>房价</span>
                <span>图鉴</span>
                <small>${esc(dt.dotDate)}</small>
              </div>
            </div>
          </div>
        </div>

        <!-- Dark Navy 4-KPI Summary Banner -->
        <div class="fhcm-kpi-banner">
          <div class="fhcm-kpi-item">
            <div class="fhcm-kpi-lbl">${zh ? '最高参考均价' : 'Highest District'}</div>
            <div class="fhcm-kpi-val"><em>¥</em>${stats.maxItem ? fmtComma(stats.maxItem.price) : '--'}</div>
            <div class="fhcm-kpi-sub">${stats.maxItem ? `${esc(stats.maxItem.name)} · 元/㎡` : '--'}</div>
          </div>
          <div class="fhcm-kpi-item">
            <div class="fhcm-kpi-lbl">${zh ? '最低参考均价' : 'Lowest District'}</div>
            <div class="fhcm-kpi-val"><em>¥</em>${stats.minItem ? fmtComma(stats.minItem.price) : '--'}</div>
            <div class="fhcm-kpi-sub">${stats.minItem ? `${esc(stats.minItem.name)} · 元/㎡` : '--'}</div>
          </div>
          <div class="fhcm-kpi-item">
            <div class="fhcm-kpi-lbl">${zh ? stats.primaryMove.labelZh : stats.primaryMove.labelEn}</div>
            <div class="fhcm-kpi-val ${moveCls}">${moveItem ? fmtSignedPct(moveItem.yoyPct, 1) : '--'}</div>
            <div class="fhcm-kpi-sub">${moveItem ? `${esc(moveItem.name)} · 近1年` : '--'}</div>
          </div>
          <div class="fhcm-kpi-item">
            <div class="fhcm-kpi-lbl">${zh ? '涨跌格局' : 'Market Breadth'}</div>
            <div class="fhcm-kpi-val fhcm-breadth"><span class="b-up">${stats.upCount}</span><small>涨</small> / <span class="b-down">${stats.downCount}</span><small>跌</small></div>
            <div class="fhcm-kpi-sub">${zh ? `${stats.count}个区域近1年涨跌分布` : `${stats.count} areas 1Y distribution`}</div>
          </div>
        </div>

        <!-- Choropleth Map Card -->
        <div class="fhcm-card fhcm-map-card">
          <div class="fhcm-card-head">
            <div class="fhcm-card-title">
              <span class="fhcm-bar-accent"></span>
              <strong>${zh ? `参考均价 · ${stats.count}区域分布` : `District Choropleth (${stats.count} Areas)`}</strong>
              <span class="fhcm-card-hint">${colorMode === 'yoy' ? (zh ? '红涨绿跌，颜色越深幅度越大' : 'Red = up, Green = down') : (zh ? '颜色越深，均价越高' : 'Darker = higher price')}</span>
            </div>
            <div class="fhcm-legend-wrap">
              ${colorMode === 'price' ? `
                <div class="fhcm-ramp-box">
                  <div class="fhcm-ramp-bar is-price"></div>
                  <div class="fhcm-ramp-ticks">${stats.ticks.map((t) => `<span>${fmtWanTick(t)}</span>`).join('')}</div>
                </div>
              ` : `
                <div class="fhcm-ramp-box">
                  <div class="fhcm-ramp-bar is-yoy"></div>
                  <div class="fhcm-ramp-ticks"><span>-${stats.maxAbsYoy.toFixed(0)}%</span><span>0%</span><span>+${stats.maxAbsYoy.toFixed(0)}%</span></div>
                </div>
              `}
              ${stats.maxUp ? `<span class="fhcm-mini-badge is-up">涨 ${fmtSignedPct(stats.maxUp.yoyPct, 1)}</span>` : ''}
              ${stats.maxDown ? `<span class="fhcm-mini-badge is-down">跌 ${fmtSignedPct(stats.maxDown.yoyPct, 1)}</span>` : ''}
              <span class="fhcm-unit-lbl">单位：元/㎡</span>
            </div>
          </div>

          <div class="fhcm-map-stage">
            ${buildCityMapSvg(city, cityMap, { stats, colorMode, selectedAdcode: selected?.adcode })}
          </div>

          ${selected ? `
            <div class="fhcm-inspector">
              <div class="fhcm-insp-left">
                <span class="fhcm-insp-rank">#${String(selRank).padStart(2, '0')}</span>
                <strong class="fhcm-insp-name">${esc(selected.name)}</strong>
                ${selected.tag ? `<span class="fhcm-insp-tag">${esc(selected.tag)}</span>` : ''}
                ${selected.isFunctionalZone ? `<span class="fhcm-insp-tag is-fz">功能区示意</span>` : ''}
              </div>
              <div class="fhcm-insp-metrics">
                <span>参考均价 <strong>¥${fmtComma(selected.price)}</strong>/㎡</span>
                <span>近1年 <strong class="${selected.yoyPct > 0.005 ? 'fhcm-txt-up' : (selected.yoyPct < -0.005 ? 'fhcm-txt-down' : '')}">${fmtSignedPct(selected.yoyPct, 1)}</strong></span>
                <span>相对全市均值 <strong>${((selected.price / Math.max(1, city.price5y?.currentResale || selected.price)) * 100).toFixed(0)}%</strong></span>
              </div>
              <div class="fhcm-insp-note">${esc(selected.noteZh || '')}</div>
            </div>
          ` : ''}
        </div>

        <!-- Two-Column Ranking Card -->
        <div class="fhcm-card fhcm-rank-card">
          <div class="fhcm-card-head">
            <div class="fhcm-card-title">
              <span class="fhcm-bar-accent"></span>
              <strong>${zh ? `${stats.count}区域房价排行` : `${stats.count}-District Ranking`}</strong>
              <span class="fhcm-card-hint">${zh ? '按参考均价由高到低 · 点击区域可高亮地图' : 'Sorted high to low · Click to highlight'}</span>
            </div>
            <div class="fhcm-legend-wrap">
              <span class="fhcm-dot-lbl"><i class="dot-up"></i>${zh ? '上涨' : 'Up'}</span>
              <span class="fhcm-dot-lbl"><i class="dot-down"></i>${zh ? '下跌' : 'Down'}</span>
              <span class="fhcm-unit-lbl">${zh ? '单位：元/㎡' : 'CNY/㎡'}</span>
            </div>
          </div>

          <div class="fhcm-rank-grid">
            <div class="fhcm-rank-col">
              <div class="fhcm-rank-col-hd">
                <span>排名</span><span>区域</span><span>价格梯度</span><span style="text-align:right">参考均价</span><span style="text-align:right">近1年涨幅</span>
              </div>
              ${leftRank.map((d, i) => renderRankRow(d, i)).join('')}
            </div>
            <div class="fhcm-rank-col">
              <div class="fhcm-rank-col-hd">
                <span>排名</span><span>区域</span><span>价格梯度</span><span style="text-align:right">参考均价</span><span style="text-align:right">近1年涨幅</span>
              </div>
              ${rightRank.map((d, i) => renderRankRow(d, half + i)).join('')}
            </div>
          </div>
        </div>

        <!-- Editorial Provenance & Mandatory Compliance Footer -->
        <div class="fhcm-foot">
          <div class="fhcm-foot-meta">
            <span>${esc(stats.mapNoteZh || '数据口径：FinHub 房产参考均价（元/㎡）× 近1年涨跌幅')}</span>
            <span>FinHub · By DAVYLAB</span>
          </div>
          <div class="fhcm-foot-meta">
            <span>${zh ? '数据集采来源：' : 'Data Sources: '}${esc(opts.sourceNote || '国家统计局70城接口(/api/real-estate LIVE) · 财政部/自然资源部 · 阿里法拍/CRIC/中指基准')}${opts.updatedAt ? ` · ${zh ? '更新于' : 'Synced'} ${esc(opts.updatedAt)}` : ''}</span>
          </div>
          <div class="fhcm-foot-risk">${zh ? RISK_NOTICE_ZH : RISK_NOTICE_EN}</div>
        </div>
      </div>
    `;
  }

  // ==================== 2X HD CANVAS EDITORIAL POSTER ENGINE ====================

  function loadQrImage() {
    if (cachedQrImg && cachedQrImg.complete && cachedQrImg.naturalWidth > 0) {
      return Promise.resolve(cachedQrImg);
    }
    if (typeof Image === 'undefined') return Promise.resolve(null);
    if (!qrLoadPromise) {
      qrLoadPromise = new Promise((resolve) => {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => { cachedQrImg = img; resolve(img); };
        img.onerror = () => resolve(null);
        img.src = '/assets/davylab-mp-qr.png';
      });
    }
    return qrLoadPromise;
  }

  function cRoundRect(ctx, x, y, w, h, r) {
    const rad = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.arcTo(x + w, y, x + w, y + h, rad);
    ctx.arcTo(x + w, y + h, x, y + h, rad);
    ctx.arcTo(x, y + h, x, y, rad);
    ctx.arcTo(x, y, x + w, y, rad);
    ctx.closePath();
  }

  function drawTiledWatermark(ctx, W, H, text) {
    ctx.save();
    ctx.fillStyle = 'rgba(22, 53, 90, 0.035)';
    ctx.font = '600 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const stepX = 290;
    const stepY = 195;
    for (let y = 40; y < H + 120; y += stepY) {
      for (let x = -40; x < W + 140; x += stepX) {
        ctx.save();
        ctx.translate(x + ((Math.floor(y / stepY) % 2) * 120), y);
        ctx.rotate(-22 * Math.PI / 180);
        ctx.fillText(text, 0, 0);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function drawVermilionSeal(ctx, x, y, size, dotDate) {
    ctx.save();
    // Slight editorial stamp tilt
    ctx.translate(x + size / 2, y + size / 2);
    ctx.rotate(2.2 * Math.PI / 180);
    const half = size / 2;

    cRoundRect(ctx, -half, -half, size, size, 6);
    ctx.fillStyle = 'rgba(255, 250, 245, 0.72)';
    ctx.fill();
    ctx.strokeStyle = MAP_THEME.sealRed;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    cRoundRect(ctx, -half + 4, -half + 4, size - 8, size - 8, 3);
    ctx.lineWidth = 0.9;
    ctx.stroke();

    ctx.fillStyle = MAP_THEME.sealRed;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold 21px "Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif';
    ctx.fillText('房价', 0, -17);
    ctx.fillText('图鉴', 0, 7);
    ctx.font = '600 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(dotDate, 0, 26);
    ctx.restore();
  }

  function drawCanvasVectorMap(ctx, cityMap, stats, boxX, boxY, boxW, boxH, colorMode) {
    const [vx, vy, vw, vh] = cityMap.viewBox || [0, 0, 860, 580];
    const scale = Math.min(boxW / vw, boxH / vh);
    const drawW = vw * scale;
    const drawH = vh * scale;
    const ox = boxX + (boxW - drawW) / 2;
    const oy = boxY + (boxH - drawH) / 2;

    const { districts, zones } = buildGeoEntryList(cityMap, stats);
    const getFill = (d) => {
      if (!d) return { css: '#DCE4EE', luma: 222 };
      return colorMode === 'yoy'
        ? yoyToColor(d.yoyPct, stats.maxAbsYoy)
        : priceToColor(d.price, stats.minPrice, stats.maxPrice);
    };

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(scale, scale);

    // 1. Subtle ambient geo labels
    ctx.fillStyle = '#B5AFA2';
    ctx.font = '500 12px "Songti SC", "Noto Serif SC", "PingFang SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const gl of (cityMap.geoLabels || [])) {
      const lines = String(gl.text || '').split('\n');
      lines.forEach((ln, idx) => {
        ctx.fillText(ln, gl.x, gl.y + idx * 18);
      });
    }

    // 2. Drop shadow silhouette under map cluster for crisp archival depth
    ctx.save();
    ctx.shadowColor = 'rgba(20, 44, 76, 0.14)';
    ctx.shadowBlur = 16;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 6;
    for (const g of districts) {
      if (typeof Path2D === 'function') {
        const p = new Path2D(g.path);
        ctx.fillStyle = getFill(g.data).css;
        ctx.fill(p);
      }
    }
    ctx.restore();

    // 3. District polygons + crisp white borders
    for (const g of districts) {
      if (typeof Path2D === 'function') {
        const p = new Path2D(g.path);
        ctx.fillStyle = getFill(g.data).css;
        ctx.fill(p);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.5;
        ctx.lineJoin = 'round';
        ctx.stroke(p);
      }
    }

    // 4. Inline labels on spacious polygons
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const g of districts) {
      if (g.callout || !g.data) continue;
      const fill = getFill(g.data);
      const darkBg = fill.luma < 142;
      const titleCol = darkBg ? '#FFFFFF' : '#182433';
      const valCol = darkBg ? 'rgba(255,255,255,0.94)' : '#28384B';
      const yoyCol = darkBg
        ? (g.data.yoyPct >= 0 ? '#FFD4CE' : '#B7F2D6')
        : (g.data.yoyPct >= 0 ? '#BD3329' : '#1B744E');
      const haloCol = darkBg ? 'rgba(18, 38, 66, 0.56)' : 'rgba(255, 255, 255, 0.78)';
      const compact = (g.inscribedR || 30) < 22;
      const nameFs = compact ? 11 : 13.5;
      const numFs = compact ? 9.5 : 10.8;
      const gap = compact ? 12 : 14;
      const baseY = g.labelY - (compact ? 11 : 13);

      const drawHaloText = (txt, x, y, font, col) => {
        ctx.font = font;
        ctx.strokeStyle = haloCol;
        ctx.lineWidth = 2.8;
        ctx.lineJoin = 'round';
        ctx.strokeText(txt, x, y);
        ctx.fillStyle = col;
        ctx.fillText(txt, x, y);
      };

      drawHaloText(g.shortName, g.labelX, baseY, `700 ${nameFs}px "PingFang SC", "Microsoft YaHei", sans-serif`, titleCol);
      drawHaloText(fmtComma(g.data.price), g.labelX, baseY + gap, `700 ${numFs}px ui-monospace, SFMono-Regular, Menlo, monospace`, valCol);
      drawHaloText(fmtSignedPct(g.data.yoyPct, 1), g.labelX, baseY + gap * 2 - 1, `600 ${numFs - 0.6}px ui-monospace, SFMono-Regular, Menlo, monospace`, yoyCol);
    }

    // 5. Callout cards with leader lines (small central districts + functional zones)
    const calloutTargets = [...districts.filter((g) => g.callout && g.data), ...zones.filter((z) => z.callout && z.data)];
    for (const item of calloutTargets) {
      const co = item.callout;
      const d = item.data;
      const fill = getFill(d);
      const { boxX: bx, boxY: by, boxW: bw, boxH: bh, side, pinX, pinY } = co;
      let anchorX = bx;
      let anchorY = by + bh / 2;
      if (side === 'left') {
        anchorX = bx + bw;
      } else if (side === 'bottom') {
        anchorX = bx + bw / 2;
        anchorY = by;
      }
      const elbowX = side === 'bottom' ? pinX : (side === 'left' ? anchorX + 12 : anchorX - 12);
      const elbowY = side === 'bottom' ? anchorY - 10 : anchorY;

      ctx.save();
      ctx.beginPath();
      ctx.moveTo(pinX, pinY);
      ctx.lineTo(elbowX, elbowY);
      ctx.lineTo(anchorX, anchorY);
      ctx.strokeStyle = '#738092';
      ctx.lineWidth = 1.1;
      ctx.setLineDash([3.5, 2.5]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Anchor dot
      ctx.beginPath();
      ctx.arc(pinX, pinY, item.isFunctionalZone ? 4.4 : 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#16355A';
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      // Callout card
      ctx.shadowColor = 'rgba(18, 34, 58, 0.10)';
      ctx.shadowBlur = 8;
      ctx.shadowOffsetY = 2;
      cRoundRect(ctx, bx, by, bw, bh, 6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.shadowOffsetY = 0;
      ctx.strokeStyle = '#D9D2C4';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Color bar accent
      cRoundRect(ctx, bx, by + 5, 3.6, bh - 10, 1.8);
      ctx.fillStyle = fill.css;
      ctx.fill();

      // Text inside card
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#151E2B';
      ctx.font = '700 11.2px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(item.shortName, bx + 9, by + 13.5);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#16355A';
      ctx.font = '800 11.2px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(fmtComma(d.price), bx + bw - 7, by + 13.5);

      ctx.textAlign = 'left';
      ctx.fillStyle = d.yoyPct > 0.005 ? MAP_THEME.upInk : (d.yoyPct < -0.005 ? MAP_THEME.downInk : MAP_THEME.flatInk);
      ctx.font = '700 9.8px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(fmtSignedPct(d.yoyPct, 1), bx + 9, by + 27.5);

      ctx.textAlign = 'right';
      ctx.fillStyle = '#8F96A0';
      ctx.font = '500 8.8px "PingFang SC", sans-serif';
      ctx.fillText(item.isFunctionalZone ? '功能区' : '近1年', bx + bw - 7, by + 27.5);
      ctx.restore();
    }

    // 6. Compass rose (top-left)
    ctx.save();
    ctx.translate(46, 46);
    ctx.beginPath();
    ctx.arc(0, 0, 16, 0, Math.PI * 2);
    ctx.fillStyle = '#FAF8F4';
    ctx.fill();
    ctx.strokeStyle = '#DED8CA';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = '#5D6470';
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('N', 0, -24);

    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(3.8, 2); ctx.lineTo(0, -1); ctx.closePath();
    ctx.fillStyle = '#16355A'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -10); ctx.lineTo(-3.8, 2); ctx.lineTo(0, -1); ctx.closePath();
    ctx.fillStyle = '#8CA4BF'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(3.2, 2); ctx.lineTo(0, -1); ctx.closePath();
    ctx.fillStyle = '#D5D9E0'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(-3.2, 2); ctx.lineTo(0, -1); ctx.closePath();
    ctx.fillStyle = '#E6E9EE'; ctx.fill();
    ctx.restore();

    // 7. Scale bar (bottom-left)
    const sKm = cityMap.scaleKm || 20;
    const sPx = Math.max(48, Math.min(130, Number(cityMap.scalePx) || 84));
    const sx = 24;
    const sy = vh - 26;
    ctx.fillStyle = '#16355A';
    ctx.fillRect(sx, sy, sPx / 2, 4.5);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(sx + sPx / 2, sy, sPx / 2, 4.5);
    ctx.strokeStyle = '#16355A';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(sx + sPx / 2, sy, sPx / 2, 4.5);

    ctx.fillStyle = '#6F7580';
    ctx.font = '600 9.5px ui-monospace, monospace';
    ctx.textBaseline = 'bottom';
    ctx.textAlign = 'left';
    ctx.fillText('0', sx, sy - 4);
    ctx.textAlign = 'center';
    ctx.fillText(String(sKm / 2), sx + sPx / 2, sy - 4);
    ctx.fillText(`${sKm} km`, sx + sPx, sy - 4);

    ctx.restore();
  }

  function renderCityPriceMapPoster(canvas, city, cityMap, opts = {}) {
    if (!canvas || !city || !cityMap) return { width: 0, height: 0 };
    const ctx = canvas.getContext('2d');
    const format = opts.format || 'long_2x'; // 'long_2x' | 'wechat_34' | 'square_11'
    const isWechat34 = format === 'wechat_34';
    const isSquare = format === 'square_11';
    const colorMode = opts.colorMode === 'yoy' ? 'yoy' : 'price';
    const showWatermark = opts.showWatermark !== false;
    const showQr = Boolean(opts.showQr);
    const stats = computeCityMapStats(city, cityMap);
    const dt = formatAsOfDisplay(stats.asOf, true);
    const customTitle = String(opts.customTitle || '').trim();
    const customSub = String(opts.customSubtitle || '').trim();
    const customFooter = String(opts.footerNote || '').trim();
    const sourceNote = String(opts.sourceNote || '国家统计局70城与开发投资接口(/api/real-estate LIVE) · 财政部/自然资源部 · CRIC/中指基准').trim();
    const updatedAt = String(opts.updatedAt || '').trim();

    const W = isWechat34 ? 1080 : (isSquare ? 1080 : 1120);
    const padX = isWechat34 ? 42 : 48;
    const innerW = W - padX * 2;

    // Layout geometry tuned for crisp archival rhythm
    const headerH = isWechat34 ? 174 : 206;
    const kpiH = isWechat34 ? 92 : 106;
    const mapCardHeadH = 54;
    const mapStageH = isWechat34 ? 500 : (isSquare ? 480 : 655);
    const mapCardH = mapCardHeadH + mapStageH + 14;

    // Ranking rows (in WeChat 3:4, keep compact so everything fits inside 1440px cleanly)
    const maxRankRowsInCompact = isWechat34 ? 14 : (isSquare ? 10 : stats.ranked.length);
    const shownRanked = stats.ranked.slice(0, maxRankRowsInCompact);
    const half = Math.ceil(shownRanked.length / 2);
    const rowH = isWechat34 ? (half > 6 ? 34 : 38) : (half > 8 ? 42 : 48);
    const rankCardHeadH = isWechat34 ? 66 : 78;
    const rankCardH = rankCardHeadH + half * rowH + 18;
    const qrFooterExtra = showQr ? 74 : 0;
    const footerH = (isWechat34 ? 94 : 104) + qrFooterExtra;

    const gap1 = isWechat34 ? 14 : 20;
    const gap2 = isWechat34 ? 14 : 22;
    const topPad = isWechat34 ? 26 : 36;
    const computedH = topPad + headerH + gap1 + kpiH + gap2 + mapCardH + gap2 + rankCardH + gap2 + footerH;
    const H = isWechat34 ? Math.max(1440, computedH) : (isSquare ? Math.max(1080, computedH) : computedH);
    const dpr = 2;

    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // 1. Archival rice-paper background
    ctx.fillStyle = MAP_THEME.paperBg;
    ctx.fillRect(0, 0, W, H);

    // Soft top warm radial sheen
    const topGrad = ctx.createLinearGradient(0, 0, 0, 280);
    topGrad.addColorStop(0, 'rgba(255,255,255,0.42)');
    topGrad.addColorStop(1, 'rgba(245,242,235,0)');
    ctx.fillStyle = topGrad;
    ctx.fillRect(0, 0, W, 280);

    if (showWatermark) {
      drawTiledWatermark(ctx, W, H, 'FinHub · By DAVYLAB');
    }

    let y = topPad;

    // 2. Editorial Masthead
    // Top-left pill
    cRoundRect(ctx, padX, y, 178, 30, 15);
    ctx.fillStyle = MAP_THEME.navyDark;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(padX + 16, y + 15, 9, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.fillStyle = MAP_THEME.navyDark;
    ctx.font = 'bold 11px "Songti SC", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('房', padX + 16, y + 15.5);

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '600 13px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FinHub 房产图鉴', padX + 32, y + 15.5);

    // Top-right metadata
    ctx.fillStyle = MAP_THEME.sub;
    ctx.font = '600 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`${dt.dotDate}  ·  ${stats.cityEn}  ·  ${stats.count} AREAS`, padX + innerW, y + 16);

    // English micro-kicker
    ctx.textAlign = 'left';
    ctx.fillStyle = '#A88A5B';
    ctx.font = '600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`MONTHLY HOUSING PRICE MAP  /  ${stats.cityEn}`, padX, y + 54);

    // Main Headline (Date in Navy + City Map in Bold Serif)
    const headY = y + (isWechat34 ? 104 : 114);
    if (customTitle) {
      ctx.fillStyle = MAP_THEME.ink;
      ctx.font = `900 ${isWechat34 ? 46 : 54}px "Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif`;
      ctx.fillText(customTitle, padX, headY, innerW - 115);
    } else {
      ctx.fillStyle = MAP_THEME.navyText;
      const dateFont = `800 ${isWechat34 ? 32 : 38}px "Songti SC", "Noto Serif SC", "PingFang SC", serif`;
      ctx.font = dateFont;
      ctx.fillText(dt.zhDate, padX, headY);
      const dateW = ctx.measureText(dt.zhDate).width;

      ctx.fillStyle = MAP_THEME.ink;
      ctx.font = `900 ${isWechat34 ? 52 : 62}px "Songti SC", "Noto Serif SC", "STSong", "SimSun", Georgia, serif`;
      ctx.fillText(`${city.zh}房价地图`, padX + dateW + 14, headY + 2);
    }

    // Vermilion seal stamp at top-right
    const sealSize = isWechat34 ? 76 : 84;
    drawVermilionSeal(ctx, padX + innerW - sealSize - 4, y + (isWechat34 ? 52 : 62), sealSize, dt.dotDate);

    // Subtitle row
    const subY = y + (isWechat34 ? 154 : 178);
    ctx.fillStyle = MAP_THEME.gold;
    ctx.fillRect(padX, subY - 1, 28, 2.5);
    ctx.fillStyle = '#4B5563';
    ctx.font = '600 14px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.textBaseline = 'middle';
    const subText = customSub || `${stats.count}区域 参考均价 × 近1年涨跌幅全景`;
    ctx.fillText(subText, padX + 38, subY);

    ctx.textAlign = 'right';
    ctx.fillStyle = MAP_THEME.sub;
    ctx.font = '600 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(`DATA AS OF ${dt.dotDate}`, padX + innerW, subY);
    ctx.textAlign = 'left';

    y += headerH + gap1;

    // 3. Dark Navy KPI Summary Banner
    cRoundRect(ctx, padX, y, innerW, kpiH, 14);
    const kpiGrad = ctx.createLinearGradient(padX, y, padX + innerW, y);
    kpiGrad.addColorStop(0, '#132D4E');
    kpiGrad.addColorStop(0.55, '#193860');
    kpiGrad.addColorStop(1, '#122A48');
    ctx.fillStyle = kpiGrad;
    ctx.fill();

    const moveItem = stats.primaryMove.item;
    const kpiCols = [
      {
        label: '最高参考均价',
        valPrefix: '¥ ',
        valText: stats.maxItem ? fmtComma(stats.maxItem.price) : '--',
        valColor: '#FFFFFF',
        sub: stats.maxItem ? `${stats.maxItem.name} · 元/㎡` : '--'
      },
      {
        label: '最低参考均价',
        valPrefix: '¥ ',
        valText: stats.minItem ? fmtComma(stats.minItem.price) : '--',
        valColor: '#FFFFFF',
        sub: stats.minItem ? `${stats.minItem.name} · 元/㎡` : '--'
      },
      {
        label: stats.primaryMove.labelZh,
        valPrefix: '',
        valText: moveItem ? fmtSignedPct(moveItem.yoyPct, 1) : '--',
        valColor: stats.primaryMove.kind === 'down' ? '#7EE2B8' : '#FFA69E',
        sub: moveItem ? `${moveItem.name} · 近1年` : '--'
      },
      {
        label: '涨跌格局',
        isBreadth: true,
        up: stats.upCount,
        down: stats.downCount,
        sub: `${stats.count}个区域近1年涨跌分布`
      }
    ];

    const colW = innerW / 4;
    kpiCols.forEach((k, idx) => {
      const cx = padX + idx * colW + 24;
      if (idx > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(padX + idx * colW, y + 20);
        ctx.lineTo(padX + idx * colW, y + kpiH - 20);
        ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(216, 229, 245, 0.72)';
      ctx.font = '500 12px "PingFang SC", sans-serif';
      ctx.fillText(k.label, cx, y + 23);

      const valY = y + (isWechat34 ? 51 : 57);
      if (k.isBreadth) {
        ctx.font = `800 ${isWechat34 ? 26 : 30}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillStyle = '#FFA69E';
        const upStr = String(k.up);
        ctx.fillText(upStr, cx, valY);
        let curX = cx + ctx.measureText(upStr).width + 3;

        ctx.font = '600 16px "PingFang SC", sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fillText('涨', curX, valY + 2);
        curX += ctx.measureText('涨').width + 8;

        ctx.fillStyle = 'rgba(255,255,255,0.36)';
        ctx.fillText('/', curX, valY + 1);
        curX += ctx.measureText('/').width + 8;

        ctx.font = `800 ${isWechat34 ? 26 : 30}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillStyle = '#7EE2B8';
        const dnStr = String(k.down);
        ctx.fillText(dnStr, curX, valY);
        curX += ctx.measureText(dnStr).width + 3;

        ctx.font = '600 16px "PingFang SC", sans-serif';
        ctx.fillStyle = 'rgba(255,255,255,0.88)';
        ctx.fillText('跌', curX, valY + 2);
      } else {
        let curX = cx;
        if (k.valPrefix) {
          ctx.fillStyle = 'rgba(255,255,255,0.75)';
          ctx.font = '600 17px ui-monospace, sans-serif';
          ctx.fillText(k.valPrefix, curX, valY + 2);
          curX += ctx.measureText(k.valPrefix).width;
        }
        ctx.fillStyle = k.valColor;
        ctx.font = `800 ${isWechat34 ? 27 : 31}px ui-monospace, SFMono-Regular, Menlo, monospace`;
        ctx.fillText(k.valText, curX, valY);
      }

      ctx.fillStyle = 'rgba(202, 218, 238, 0.72)';
      ctx.font = '500 11.5px "PingFang SC", sans-serif';
      ctx.fillText(k.sub, cx, y + kpiH - 18);
    });

    y += kpiH + gap2;

    // 4. White Rounded Choropleth Map Card
    ctx.save();
    ctx.shadowColor = 'rgba(24, 38, 60, 0.06)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    cRoundRect(ctx, padX, y, innerW, mapCardH, 16);
    ctx.fillStyle = MAP_THEME.cardBg;
    ctx.fill();
    ctx.restore();
    cRoundRect(ctx, padX, y, innerW, mapCardH, 16);
    ctx.strokeStyle = MAP_THEME.cardBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Map card header
    const mhY = y + 28;
    cRoundRect(ctx, padX + 24, mhY - 9, 4, 18, 2);
    ctx.fillStyle = MAP_THEME.gold;
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = MAP_THEME.ink;
    ctx.font = '700 17px "PingFang SC", "Microsoft YaHei", sans-serif';
    const mapTitle = `参考均价 · ${stats.count}区域分布`;
    ctx.fillText(mapTitle, padX + 36, mhY);
    const mtW = ctx.measureText(mapTitle).width;

    ctx.fillStyle = MAP_THEME.sub;
    ctx.font = '500 12.5px "PingFang SC", sans-serif';
    ctx.fillText(colorMode === 'yoy' ? '红涨绿跌，颜色越深幅度越大' : '颜色越深，均价越高', padX + 48 + mtW, mhY + 0.5);

    // Right legend inside map card header
    let rightCursor = padX + innerW - 24;
    ctx.textAlign = 'right';
    ctx.fillStyle = MAP_THEME.sub;
    ctx.font = '500 11.5px "PingFang SC", sans-serif';
    ctx.fillText('单位：元/㎡', rightCursor, mhY);
    rightCursor -= 80;

    // Divider line
    ctx.strokeStyle = '#E5DFD2';
    ctx.beginPath(); ctx.moveTo(rightCursor + 8, mhY - 7); ctx.lineTo(rightCursor + 8, mhY + 7); ctx.stroke();

    if (stats.maxDown) {
      const txt = fmtSignedPct(stats.maxDown.yoyPct, 1);
      const bw = 56;
      cRoundRect(ctx, rightCursor - bw - 4, mhY - 10, bw, 20, 5);
      ctx.fillStyle = MAP_THEME.downBg; ctx.fill();
      ctx.fillStyle = MAP_THEME.downInk;
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(txt, rightCursor - bw / 2 - 4, mhY + 0.5);
      ctx.fillStyle = MAP_THEME.sub;
      ctx.textAlign = 'right';
      ctx.font = '600 11px "PingFang SC", sans-serif';
      ctx.fillText('跌', rightCursor - bw - 8, mhY + 0.5);
      rightCursor -= bw + 28;
    }
    if (stats.maxUp) {
      const txt = fmtSignedPct(stats.maxUp.yoyPct, 1);
      const bw = 56;
      cRoundRect(ctx, rightCursor - bw - 4, mhY - 10, bw, 20, 5);
      ctx.fillStyle = MAP_THEME.upBg; ctx.fill();
      ctx.fillStyle = MAP_THEME.upInk;
      ctx.font = '700 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.fillText(txt, rightCursor - bw / 2 - 4, mhY + 0.5);
      ctx.fillStyle = MAP_THEME.sub;
      ctx.textAlign = 'right';
      ctx.font = '600 11px "PingFang SC", sans-serif';
      ctx.fillText('涨', rightCursor - bw - 8, mhY + 0.5);
      rightCursor -= bw + 28;
    }

    // Continuous color legend bar
    const rampW = 190;
    const rampX = rightCursor - rampW - 6;
    const rampY = mhY - 7;
    const rampGrad = ctx.createLinearGradient(rampX, 0, rampX + rampW, 0);
    if (colorMode === 'yoy') {
      rampGrad.addColorStop(0, '#227A56');
      rampGrad.addColorStop(0.5, '#EEECE5');
      rampGrad.addColorStop(1, '#BA362C');
    } else {
      rampGrad.addColorStop(0, '#E8EFF6');
      rampGrad.addColorStop(0.35, '#9BBBD9');
      rampGrad.addColorStop(0.7, '#4B7BAF');
      rampGrad.addColorStop(1, '#18365C');
    }
    cRoundRect(ctx, rampX, rampY, rampW, 8, 4);
    ctx.fillStyle = rampGrad;
    ctx.fill();

    ctx.fillStyle = MAP_THEME.sub;
    ctx.font = '500 9.5px ui-monospace, monospace';
    ctx.textAlign = 'center';
    if (colorMode === 'price') {
      stats.ticks.forEach((tk, i) => {
        const tx = rampX + (rampW * i) / (stats.ticks.length - 1);
        ctx.fillText(fmtWanTick(tk), tx, rampY + 17);
      });
    } else {
      ctx.fillText(`-${stats.maxAbsYoy.toFixed(0)}%`, rampX + 10, rampY + 17);
      ctx.fillText('0%', rampX + rampW / 2, rampY + 17);
      ctx.fillText(`+${stats.maxAbsYoy.toFixed(0)}%`, rampX + rampW - 10, rampY + 17);
    }

    // Draw vector choropleth map inside card
    drawCanvasVectorMap(ctx, cityMap, stats, padX + 18, y + mapCardHeadH, innerW - 36, mapStageH, colorMode);

    y += mapCardH + gap2;

    // 5. White Rounded Two-Column Ranking Card
    ctx.save();
    ctx.shadowColor = 'rgba(24, 38, 60, 0.06)';
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 6;
    cRoundRect(ctx, padX, y, innerW, rankCardH, 16);
    ctx.fillStyle = MAP_THEME.cardBg;
    ctx.fill();
    ctx.restore();
    cRoundRect(ctx, padX, y, innerW, rankCardH, 16);
    ctx.strokeStyle = MAP_THEME.cardBorder;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Ranking card header
    const rhY = y + 28;
    cRoundRect(ctx, padX + 24, rhY - 9, 4, 18, 2);
    ctx.fillStyle = MAP_THEME.gold;
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = MAP_THEME.ink;
    ctx.font = '700 17px "PingFang SC", "Microsoft YaHei", sans-serif';
    const rankTitle = `${stats.count}区域房价排行`;
    ctx.fillText(rankTitle, padX + 36, rhY);
    const rtW = ctx.measureText(rankTitle).width;

    ctx.fillStyle = MAP_THEME.sub;
    ctx.font = '500 12.5px "PingFang SC", sans-serif';
    const rankHint = shownRanked.length < stats.count
      ? `按参考均价由高到低（3:4版展示前${shownRanked.length}区）`
      : '按参考均价由高到低';
    ctx.fillText(rankHint, padX + 48 + rtW, rhY + 0.5);

    // Ranking header right legend
    ctx.textAlign = 'right';
    ctx.fillStyle = MAP_THEME.sub;
    ctx.font = '500 11.5px "PingFang SC", sans-serif';
    ctx.fillText('单位：元/㎡', padX + innerW - 24, rhY);

    ctx.fillStyle = MAP_THEME.downInk;
    ctx.fillRect(padX + innerW - 140, rhY - 4, 7, 7);
    ctx.fillStyle = '#5B626E';
    ctx.textAlign = 'left';
    ctx.fillText('下跌', padX + innerW - 130, rhY + 0.5);

    ctx.fillStyle = MAP_THEME.upInk;
    ctx.fillRect(padX + innerW - 188, rhY - 4, 7, 7);
    ctx.fillStyle = '#5B626E';
    ctx.fillText('上涨', padX + innerW - 178, rhY + 0.5);

    // Two column subheaders
    const subHdY = y + (isWechat34 ? 54 : 62);
    const colGap = 36;
    const rankColW = (innerW - 48 - colGap) / 2;

    for (let cIdx = 0; cIdx < 2; cIdx++) {
      const colX = padX + 24 + cIdx * (rankColW + colGap);
      ctx.fillStyle = '#9B958A';
      ctx.font = '500 11px "PingFang SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText('排名', colX, subHdY);
      ctx.fillText('区域', colX + 34, subHdY);
      ctx.fillText('价格梯度', colX + 124, subHdY);
      ctx.textAlign = 'right';
      ctx.fillText('参考均价', colX + rankColW - 76, subHdY);
      ctx.fillText('近1年涨幅', colX + rankColW, subHdY);
    }

    // Ranking rows
    const rowsStartY = y + rankCardHeadH;
    shownRanked.forEach((d, idx) => {
      const isRight = idx >= half;
      const rIdx = isRight ? idx - half : idx;
      const colX = padX + 24 + (isRight ? (rankColW + colGap) : 0);
      const ry = rowsStartY + rIdx * rowH;
      const midY = ry + rowH / 2;

      if (rIdx > 0) {
        ctx.strokeStyle = '#F0ECE3';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(colX, ry);
        ctx.lineTo(colX + rankColW, ry);
        ctx.stroke();
      }

      // Rank number
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = idx < 3 ? MAP_THEME.gold : '#A4A096';
      ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(String(idx + 1).padStart(2, '0'), colX, midY);

      // District name + lighter suffix
      ctx.fillStyle = MAP_THEME.ink;
      ctx.font = '700 14px "PingFang SC", "Microsoft YaHei", sans-serif';
      ctx.fillText(d.shortName, colX + 34, midY);
      if (d.suffix) {
        const nw = ctx.measureText(d.shortName).width;
        ctx.fillStyle = '#8F95A0';
        ctx.font = '500 11.5px "PingFang SC", sans-serif';
        ctx.fillText(d.suffix, colX + 36 + nw, midY + 0.5);
      }

      // Gradient progress bar
      const barX = colX + 124;
      const barW = Math.max(85, rankColW - 282);
      const barH = 7;
      cRoundRect(ctx, barX, midY - barH / 2, barW, barH, 3.5);
      ctx.fillStyle = '#EEF1F5';
      ctx.fill();

      const ratio = Math.max(0.08, d.price / Math.max(1, stats.maxPrice));
      const fillW = Math.max(10, barW * ratio);
      const bGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
      bGrad.addColorStop(0, '#1B3D68');
      bGrad.addColorStop(1, '#5889BD');
      cRoundRect(ctx, barX, midY - barH / 2, fillW, barH, 3.5);
      ctx.fillStyle = bGrad;
      ctx.fill();

      // Price figure
      ctx.textAlign = 'right';
      ctx.fillStyle = MAP_THEME.ink;
      ctx.font = '800 15.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(fmtComma(d.price), colX + rankColW - 76, midY);

      // YoY pill badge
      const pillW = 64;
      const pillH = 22;
      const pillX = colX + rankColW - pillW;
      const pillY = midY - pillH / 2;
      const isUp = d.yoyPct > 0.005;
      const isDown = d.yoyPct < -0.005;
      cRoundRect(ctx, pillX, pillY, pillW, pillH, 5);
      ctx.fillStyle = isUp ? MAP_THEME.upBg : (isDown ? MAP_THEME.downBg : MAP_THEME.flatBg);
      ctx.fill();

      ctx.textAlign = 'center';
      ctx.fillStyle = isUp ? MAP_THEME.upInk : (isDown ? MAP_THEME.downInk : MAP_THEME.flatInk);
      ctx.font = '700 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(fmtSignedPct(d.yoyPct, 1), pillX + pillW / 2, midY + 0.5);
    });

    y += rankCardH + gap2;

    // 6. Footer: Data Note + Optional Official QR + By DAVYLAB + Mandatory Compliance Risk Notice
    ctx.strokeStyle = '#DFD8C8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, y);
    ctx.lineTo(padX + innerW, y);
    ctx.stroke();

    const provenanceLine = `集采来源：${sourceNote}${updatedAt ? ` · 同步 ${updatedAt}` : ''}`;

    if (showQr) {
      const qrSize = 62;
      const qrX = padX + innerW - qrSize;
      const qrY = y + 10;
      cRoundRect(ctx, qrX - 3, qrY - 3, qrSize + 6, qrSize + 6, 6);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = '#DED7C7';
      ctx.stroke();
      if (cachedQrImg && cachedQrImg.complete && cachedQrImg.naturalWidth > 0) {
        ctx.drawImage(cachedQrImg, qrX, qrY, qrSize, qrSize);
      } else {
        ctx.fillStyle = '#8F8A80';
        ctx.font = '600 9px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('DAVYLAB', qrX + qrSize / 2, qrY + qrSize / 2);
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = MAP_THEME.ink;
      ctx.font = '700 13px "PingFang SC", sans-serif';
      ctx.fillText('收藏 · 转发 · 关注 DAVYLAB 公众号，获取更多城市房产图鉴', padX, y + 22);

      ctx.fillStyle = MAP_THEME.sub;
      ctx.font = '500 11px "PingFang SC", sans-serif';
      const noteText = customFooter || `${stats.mapNoteZh || '参考均价（元/㎡）× 近1年涨跌'} · By DAVYLAB`;
      ctx.fillText(noteText, padX, y + 43, innerW - qrSize - 24);

      ctx.fillStyle = '#7D766A';
      ctx.font = '500 10.5px "PingFang SC", sans-serif';
      ctx.fillText(provenanceLine, padX, y + 63, innerW - qrSize - 24);

      ctx.fillStyle = '#736C60';
      ctx.font = '500 11px "PingFang SC", sans-serif';
      ctx.fillText(RISK_NOTICE_ZH, padX, y + 92, innerW);
    } else {
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = MAP_THEME.sub;
      ctx.font = '500 11.5px "PingFang SC", sans-serif';
      const leftNote = customFooter || `数据口径：${stats.mapNoteZh || '参考成交/挂牌均价（元/㎡）× 近1年涨跌幅'}`;
      ctx.fillText(leftNote, padX, y + 20, innerW - 190);

      ctx.textAlign = 'right';
      ctx.fillStyle = MAP_THEME.navyText;
      ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('FinHub · By DAVYLAB', padX + innerW, y + 20);

      // Data collection provenance line
      ctx.textAlign = 'left';
      ctx.fillStyle = '#7C7569';
      ctx.font = '500 10.8px "PingFang SC", sans-serif';
      ctx.fillText(provenanceLine, padX, y + 42, innerW);

      // Mandatory Investment Risk Notice (full-width, legible)
      ctx.textAlign = 'left';
      ctx.fillStyle = '#6D665A';
      ctx.font = '500 11px "PingFang SC", sans-serif';
      ctx.fillText(RISK_NOTICE_ZH, padX, y + 64, innerW);
    }

    return { width: W, height: H };
  }

  root.FinHubCityPriceMap = {
    RISK_NOTICE_ZH,
    RISK_NOTICE_EN,
    priceToColor,
    yoyToColor,
    computeCityMapStats,
    buildCityMapSvg,
    renderCityPriceMapSection,
    renderCityPriceMapPoster,
    loadQrImage
  };
})(typeof window !== 'undefined' ? window : globalThis);
