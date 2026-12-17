/* ==========================================================================
   FinHub Global & China Real Estate Panorama Module
   Modular external engine mounted into #realestate-module-root
   Zero external chart dependencies: pure responsive SVG + live API overlay
   ========================================================================== */
(function () {
  'use strict';

  const PALETTE = [
    '#1D4ED8', '#DC2626', '#059669', '#D97706',
    '#7C3AED', '#0891B2', '#DB2777', '#4B5563'
  ];

  const LAND_USE_META = [
    { key: 'residential', zh: '住宅用地', en: 'Residential', color: '#B42318' },
    { key: 'commercial',  zh: '商业用地', en: 'Commercial',  color: '#D97706' },
    { key: 'office',      zh: '办公用地', en: 'Office',      color: '#7C3AED' },
    { key: 'industrial',  zh: '工业用地', en: 'Industrial',  color: '#2563EB' },
    { key: 'other',       zh: '其他用地', en: 'Other',       color: '#64748B' }
  ];

  const COUNTRY_PRESETS = {
    major:    { zh: '主要经济体 G6', en: 'Major G6',       codes: ['US', 'CN', 'JP', 'GB', 'DE', 'FR'] },
    apac:     { zh: '亚太核心 6',    en: 'Asia-Pacific 6', codes: ['CN', 'JP', 'SG', 'HK', 'AU', 'KR'] },
    europe:   { zh: '欧洲 6 国',     en: 'Europe 6',       codes: ['GB', 'DE', 'FR', 'CH', 'ES', 'NL'] },
    emerging: { zh: '高弹性/新兴',   en: 'High-Beta/EM',   codes: ['AE', 'MX', 'IN', 'CA', 'BR', 'SE'] }
  };

  const reState = {
    initialized: false,
    loadingBase: false,
    loadingLive: false,
    globalBase: null,
    chinaBase: null,
    liveData: null,
    scope: 'global',           // 'global' | 'china'
    currency: 'CNY',           // 'CNY' | 'USD'
    globalTab: 'trend10y',     // 'trend10y' | 'structure' | 'cities'
    globalMetric: 'real',      // 'real' | 'nominal'
    globalPreset: 'major',
    selectedCountries: ['US', 'CN', 'JP', 'GB', 'DE', 'FR'],
    citySort: 'corePriceUsdSqm',
    chinaTab: 'policy',        // 'policy' | 'prices' | 'subdistricts' | 'foreclosure' | 'land'
    policyRegion: 'all',       // 'all' | 'tier1' | 'yrd' | 'other'
    priceFocus: 'yrd',         // 'yrd' | 'national' | cityId
    sdMode: 'city',            // 'city' | 'cross'
    sdCity: 'shanghai',
    sdTag: 'all',
    foreclosureFocus: 'national', // 'national' | 'yrd' | cityId
    landFocus: 'national',        // 'national' | 'yrd' | cityId
    landMetric: 'revenueYi',      // 'revenueYi' | 'gfaWanSqm' | 'parcels'
    poster: {
      topic: 'overview',          // 'overview' | 'global_10y' | 'china_policy_prices' | 'yrd_subdistricts' | 'china_foreclosure' | 'china_land'
      format: 'long_2x',          // 'long_2x' | 'wechat_34' | 'square_11'
      focusCity: 'shanghai',
      customTitle: '',
      customSubtitle: '',
      footerNote: 'DAVYLAB · FinHub 全球与中国房地产全景投研（仅供参考，不构成投资建议）',
      showTimestamp: true,
      showWatermark: true
    }
  };

  function isZh() {
    try {
      const lang = window.__finhubBridge?.getLang?.();
      return !lang || lang === 'zh';
    } catch (_) {
      return true;
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtNum(n, digits = 0) {
    if (n == null || !Number.isFinite(Number(n))) return '—';
    return Number(n).toLocaleString('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  }

  function fmtSigned(n, digits = 1, suffix = '%') {
    if (n == null || !Number.isFinite(Number(n))) return '—';
    const v = Number(n);
    const sign = v > 0 ? '+' : '';
    return `${sign}${v.toFixed(digits)}${suffix}`;
  }

  function fmtGlobalPrice(usdSqm) {
    if (!Number.isFinite(Number(usdSqm))) return '—';
    const fx = reState.globalBase?.meta?.usdCnyRate || 7.18;
    if (reState.currency === 'USD') {
      return `$${fmtNum(Math.round(usdSqm))}/㎡`;
    }
    return `¥${((usdSqm * fx) / 10000).toFixed(1)}万/㎡`;
  }

  function fmtCnPrice(yuanSqm) {
    if (!Number.isFinite(Number(yuanSqm))) return '—';
    const fx = reState.globalBase?.meta?.usdCnyRate || 7.18;
    if (reState.currency === 'USD') {
      return `$${fmtNum(Math.round(yuanSqm / fx))}/㎡`;
    }
    return `¥${fmtNum(Math.round(yuanSqm))}`;
  }

  function deltaClass(val, invert = false) {
    if (!Number.isFinite(Number(val)) || Number(val) === 0) return 'fhre-muted';
    const pos = Number(val) > 0;
    if (invert) return pos ? 'fhre-neg' : 'fhre-pos';
    return pos ? 'fhre-pos' : 'fhre-neg';
  }

  // Merge live overlay into baseline country series safely
  function getMergedCountries() {
    const base = reState.globalBase?.countries || [];
    const liveBis = reState.liveData?.globalLive?.bisRealByCountry || {};
    const usPulse = reState.liveData?.globalLive?.usPulse || {};
    return base.map((c) => {
      const liveEntry = liveBis[c.code];
      let real10y = c.real10y.slice();
      let isLiveBis = false;
      let bisLatestDate = null;
      if (liveEntry && Array.isArray(liveEntry.real10y) && liveEntry.real10y.length === real10y.length) {
        real10y = real10y.map((v, i) => (liveEntry.real10y[i] != null ? liveEntry.real10y[i] : v));
        isLiveBis = true;
        bisLatestDate = liveEntry.latestDate;
      }
      const financeAndTax = { ...c.financeAndTax };
      if (c.code === 'US' && Number.isFinite(usPulse?.mortgage30y?.value)) {
        financeAndTax.mortgageRatePct = usPulse.mortgage30y.value;
      }
      const valuation = { ...c.valuation };
      valuation.yieldSpreadPct = Number((valuation.grossRentalYieldPct - financeAndTax.mortgageRatePct).toFixed(2));
      return { ...c, real10y, financeAndTax, valuation, isLiveBis, bisLatestDate };
    });
  }

  function getMergedChinaCities() {
    const base = reState.chinaBase?.cities || [];
    const live70 = reState.liveData?.chinaLive?.nbs70City?.cities || {};
    return base.map((city) => {
      const l = live70[city.id];
      const price5y = { ...city.price5y };
      let isLiveNbs = false;
      let nbsMonth = null;
      if (l) {
        if (l.newYoyPct != null) price5y.nbs70NewYoyPct = l.newYoyPct;
        if (l.resaleYoyPct != null) price5y.nbs70ResaleYoyPct = l.resaleYoyPct;
        isLiveNbs = true;
        nbsMonth = l.month;
      }
      return { ...city, price5y, isLiveNbs, nbsMonth };
    });
  }

  function getLiveLpr5y() {
    const live = reState.liveData?.chinaLive?.lpr?.lpr5y;
    if (Number.isFinite(live)) return { value: live, isLive: true, date: reState.liveData.chinaLive.lpr.date };
    const arr = reState.chinaBase?.national?.lpr5ySeries || [];
    const last = arr[arr.length - 1];
    return { value: last ? last.rate : 3.40, isLive: false, date: '2026-11' };
  }

  function aggregateYrdForeclosure(cities) {
    const yrd = cities.filter((c) => c.inYrd);
    const years = reState.chinaBase?.meta?.foreclosureYears || ['2021', '2022', '2023', '2024', '2025', '2026YTD'];
    const listedSets = years.map((_, i) => yrd.reduce((s, c) => s + (c.foreclosure5y.listedSets[i] || 0), 0));
    const soldSets = years.map((_, i) => yrd.reduce((s, c) => s + (c.foreclosure5y.soldSets[i] || 0), 0));
    const yoyListedPct = listedSets.map((v, i) => {
      if (i === 0) return 13.5;
      if (i === years.length - 1) return 4.3; // YTD annualized comparable growth
      return Number((((v - listedSets[i - 1]) / Math.max(1, listedSets[i - 1])) * 100).toFixed(1));
    });
    const lastListed = listedSets[listedSets.length - 1];
    const lastSold = soldSets[soldSets.length - 1];
    const avgDiscount = Number((yrd.reduce((s, c) => s + c.foreclosure5y.discountRatePct, 0) / Math.max(1, yrd.length)).toFixed(1));
    const avgPrem = Number((yrd.reduce((s, c) => s + c.foreclosure5y.avgPremiumPct, 0) / Math.max(1, yrd.length)).toFixed(1));
    const resShare = Number((yrd.reduce((s, c) => s + c.foreclosure5y.residentialSharePct, 0) / Math.max(1, yrd.length)).toFixed(1));
    const comShare = Number((yrd.reduce((s, c) => s + c.foreclosure5y.commercialSharePct, 0) / Math.max(1, yrd.length)).toFixed(1));
    const indShare = Number((yrd.reduce((s, c) => s + c.foreclosure5y.industrialSharePct, 0) / Math.max(1, yrd.length)).toFixed(1));
    return {
      years,
      listedSets,
      soldSets,
      yoyListedPct,
      clearanceRatePct: Number(((lastSold / Math.max(1, lastListed)) * 100).toFixed(1)),
      discountRatePct: avgDiscount,
      avgPremiumPct: avgPrem,
      residentialSharePct: resShare,
      commercialSharePct: comShare,
      industrialSharePct: indShare,
      riskLevel: '中低'
    };
  }

  function aggregateYrdLandAuction(cities) {
    const yrd = cities.filter((c) => c.inYrd);
    const periods = reState.chinaBase?.meta?.landPeriods || ['2023', '2024', '2025', '2026YTD'];
    return periods.map((period, idx) => {
      let parcelsOffered = 0, parcelsSold = 0, plannedGfaWanSqm = 0, revenueYi = 0;
      let premWeight = 0, soeW = 0, privW = 0, lgfvW = 0;
      const byUseType = {};
      for (const lt of LAND_USE_META) {
        byUseType[lt.key] = { revenueYi: 0, gfaWanSqm: 0, parcels: 0 };
      }
      for (const c of yrd) {
        const rec = c.landAuction[idx];
        if (!rec) continue;
        parcelsOffered += rec.parcelsOffered;
        parcelsSold += rec.parcelsSold;
        plannedGfaWanSqm += rec.plannedGfaWanSqm;
        revenueYi += rec.revenueYi;
        premWeight += rec.premiumRatePct * rec.revenueYi;
        soeW += rec.buyerMix.soePct * rec.revenueYi;
        privW += rec.buyerMix.privatePct * rec.revenueYi;
        lgfvW += rec.buyerMix.lgfvPct * rec.revenueYi;
        for (const lt of LAND_USE_META) {
          byUseType[lt.key].revenueYi += rec.byUseType[lt.key]?.revenueYi || 0;
          byUseType[lt.key].gfaWanSqm += rec.byUseType[lt.key]?.gfaWanSqm || 0;
          byUseType[lt.key].parcels += rec.byUseType[lt.key]?.parcels || 0;
        }
      }
      const revSafe = Math.max(1, revenueYi);
      return {
        period,
        parcelsOffered,
        parcelsSold,
        plannedGfaWanSqm,
        revenueYi,
        revenueYoyPct: period === '2026YTD' ? 5.3 : (idx === 0 ? -19.2 : null),
        floorPriceYuan: Math.round((revenueYi * 10000) / Math.max(1, plannedGfaWanSqm)),
        premiumRatePct: Number((premWeight / revSafe).toFixed(1)),
        unsoldRatePct: Number((((parcelsOffered - parcelsSold) / Math.max(1, parcelsOffered)) * 100).toFixed(1)),
        byUseType,
        buyerMix: {
          soePct: Math.round(soeW / revSafe),
          privatePct: Math.round(privW / revSafe),
          lgfvPct: Math.max(0, 100 - Math.round(soeW / revSafe) - Math.round(privW / revSafe))
        }
      };
    }).map((row, idx, arr) => {
      if (row.revenueYoyPct == null && idx > 0) {
        const prev = arr[idx - 1].revenueYi;
        row.revenueYoyPct = Number((((row.revenueYi - prev) / Math.max(1, prev)) * 100).toFixed(1));
      }
      return row;
    });
  }

  // ==================== SVG CHART BUILDERS ====================

  function buildMultiLineSvg(labels, seriesList, opts = {}) {
    const W = opts.width || 780;
    const H = opts.height || 265;
    const pad = { top: 20, right: 64, bottom: 28, left: 48 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const allVals = [];
    for (const s of seriesList) {
      for (const v of s.values) {
        if (Number.isFinite(v)) allVals.push(v);
      }
    }
    if (!allVals.length) return '';
    let minV = Math.min(...allVals);
    let maxV = Math.max(...allVals);
    if (opts.baseline != null) {
      minV = Math.min(minV, opts.baseline);
      maxV = Math.max(maxV, opts.baseline);
    }
    const span = Math.max(1, maxV - minV);
    minV = minV - span * 0.08;
    maxV = maxV + span * 0.08;

    const xOf = (i) => pad.left + (labels.length > 1 ? (i / (labels.length - 1)) * plotW : plotW / 2);
    const yOf = (v) => pad.top + ((maxV - v) / (maxV - minV)) * plotH;

    let grid = '';
    const ticks = 4;
    for (let t = 0; t <= ticks; t++) {
      const val = minV + ((maxV - minV) * t) / ticks;
      const y = yOf(val);
      const lbl = opts.yFormat ? opts.yFormat(val) : Math.round(val);
      grid += `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3,3" />`;
      grid += `<text x="${pad.left - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.62" font-family="var(--font-mono, monospace)">${esc(lbl)}</text>`;
    }

    if (opts.baseline != null) {
      const by = yOf(opts.baseline);
      grid += `<line x1="${pad.left}" y1="${by.toFixed(1)}" x2="${W - pad.right}" y2="${by.toFixed(1)}" stroke="currentColor" stroke-opacity="0.32" stroke-width="1.2" stroke-dasharray="5,4" />`;
    }

    let xAxis = '';
    labels.forEach((lbl, i) => {
      const x = xOf(i);
      xAxis += `<text x="${x.toFixed(1)}" y="${H - 7}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.68" font-family="var(--font-mono, monospace)">${esc(lbl)}</text>`;
    });

    // End label collision avoidance
    const endLabels = [];
    let paths = '';
    seriesList.forEach((s, idx) => {
      const color = s.color || PALETTE[idx % PALETTE.length];
      const pts = [];
      let lastPt = null;
      s.values.forEach((v, i) => {
        if (!Number.isFinite(v)) return;
        const x = xOf(i);
        const y = yOf(v);
        pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
        lastPt = { x, y, v, i };
      });
      if (!pts.length) return;
      paths += `<polyline fill="none" stroke="${color}" stroke-width="${s.width || 2.2}" stroke-linejoin="round" stroke-linecap="round" ${s.dashed ? 'stroke-dasharray="5,4"' : ''} points="${pts.join(' ')}" />`;
      s.values.forEach((v, i) => {
        if (!Number.isFinite(v)) return;
        const x = xOf(i);
        const y = yOf(v);
        paths += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.7" fill="${color}" stroke="var(--bg-card, #fff)" stroke-width="1"><title>${esc(s.label)} (${esc(labels[i])}): ${esc(opts.yFormat ? opts.yFormat(v) : v)}</title></circle>`;
      });
      if (lastPt) {
        endLabels.push({ y: lastPt.y, rawY: lastPt.y, color, text: s.shortLabel || s.label });
      }
    });

    endLabels.sort((a, b) => a.y - b.y);
    for (let i = 1; i < endLabels.length; i++) {
      if (endLabels[i].y - endLabels[i - 1].y < 12) {
        endLabels[i].y = endLabels[i - 1].y + 12;
      }
    }
    let rightLabels = '';
    for (const el of endLabels) {
      rightLabels += `<text x="${W - pad.right + 6}" y="${(el.y + 3.5).toFixed(1)}" font-size="10.5" font-weight="700" fill="${el.color}">${esc(el.text)}</text>`;
    }

    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${grid}${xAxis}${paths}${rightLabels}</svg>`;
  }

  function buildSparklineSvg(values, color = '#1D4ED8') {
    const W = 120, H = 30, pad = 3;
    const nums = values.filter((v) => Number.isFinite(v));
    if (nums.length < 2) return '';
    const min = Math.min(...nums);
    const max = Math.max(...nums);
    const span = Math.max(1, max - min);
    const pts = values.map((v, i) => {
      const x = pad + (i / (values.length - 1)) * (W - pad * 2);
      const y = pad + ((max - v) / span) * (H - pad * 2);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    });
    const last = pts[pts.length - 1].split(',');
    return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><polyline fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" points="${pts.join(' ')}" /><circle cx="${last[0]}" cy="${last[1]}" r="2.4" fill="${color}" /></svg>`;
  }

  function buildValuationScatterSvg(cities, zh) {
    const W = 780, H = 290;
    const pad = { top: 24, right: 24, bottom: 38, left: 54 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const minX = 4, maxX = 20;      // Price-to-Income
    const minY = -3.0, maxY = 3.0;  // Yield Spread %

    const xOf = (v) => pad.left + ((Math.max(minX, Math.min(maxX, v)) - minX) / (maxX - minX)) * plotW;
    const yOf = (v) => pad.top + ((maxY - Math.max(minY, Math.min(maxY, v))) / (maxY - minY)) * plotH;

    const zeroY = yOf(0);
    const midX = xOf(11);

    const qColors = {
      overheated:    '#DC2626',
      rate_pressure: '#D97706',
      stabilizing:   '#2563EB',
      value_yield:   '#059669'
    };

    let bg = `
      <rect x="${pad.left}" y="${pad.top}" width="${(midX - pad.left).toFixed(1)}" height="${(zeroY - pad.top).toFixed(1)}" fill="rgba(5,150,105,0.06)" />
      <rect x="${midX.toFixed(1)}" y="${pad.top}" width="${(W - pad.right - midX).toFixed(1)}" height="${(zeroY - pad.top).toFixed(1)}" fill="rgba(37,99,235,0.05)" />
      <rect x="${pad.left}" y="${zeroY.toFixed(1)}" width="${(midX - pad.left).toFixed(1)}" height="${(H - pad.bottom - zeroY).toFixed(1)}" fill="rgba(217,119,6,0.05)" />
      <rect x="${midX.toFixed(1)}" y="${zeroY.toFixed(1)}" width="${(W - pad.right - midX).toFixed(1)}" height="${(H - pad.bottom - zeroY).toFixed(1)}" fill="rgba(220,38,38,0.06)" />
      <line x1="${pad.left}" y1="${zeroY.toFixed(1)}" x2="${W - pad.right}" y2="${zeroY.toFixed(1)}" stroke="currentColor" stroke-opacity="0.38" stroke-dasharray="4,3" />
      <line x1="${midX.toFixed(1)}" y1="${pad.top}" x2="${midX.toFixed(1)}" y2="${H - pad.bottom}" stroke="currentColor" stroke-opacity="0.25" stroke-dasharray="4,3" />
      <text x="${pad.left + 8}" y="${pad.top + 14}" font-size="10.5" font-weight="700" fill="#059669" opacity="0.85">${zh ? '正现金流 · 低估值安全区' : 'Positive Carry · Value'}</text>
      <text x="${W - pad.right - 8}" y="${pad.top + 14}" text-anchor="end" font-size="10.5" font-weight="700" fill="#2563EB" opacity="0.85">${zh ? '正利差 · 高估值门户' : 'Positive Carry · Premium'}</text>
      <text x="${pad.left + 8}" y="${H - pad.bottom - 8}" font-size="10.5" font-weight="700" fill="#B45309" opacity="0.85">${zh ? '负利差 · 高息承压区' : 'Negative Carry · Rate Pressure'}</text>
      <text x="${W - pad.right - 8}" y="${H - pad.bottom - 8}" text-anchor="end" font-size="10.5" font-weight="700" fill="#DC2626" opacity="0.85">${zh ? '负利差 + 高房价收入比 · 泡沫/回调敏感区' : 'Negative Carry + Stretched Affordability'}</text>
    `;

    for (let xVal = 6; xVal <= 18; xVal += 3) {
      const x = xOf(xVal);
      bg += `<text x="${x.toFixed(1)}" y="${H - 18}" text-anchor="middle" font-size="10" fill="currentColor" opacity="0.65" font-family="var(--font-mono, monospace)">${xVal}x</text>`;
    }
    for (let yVal = -2; yVal <= 2; yVal += 1) {
      const y = yOf(yVal);
      bg += `<text x="${pad.left - 7}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.65" font-family="var(--font-mono, monospace)">${yVal > 0 ? '+' : ''}${yVal}%</text>`;
    }

    bg += `<text x="${(pad.left + plotW / 2).toFixed(1)}" y="${H - 4}" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor" opacity="0.72">${zh ? '房价收入比 (Price-to-Income Ratio, 倍)' : 'Price-to-Income Ratio (x)'}</text>`;
    bg += `<text x="14" y="${(pad.top + plotH / 2).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor" opacity="0.72" transform="rotate(-90 14 ${(pad.top + plotH / 2).toFixed(1)})">${zh ? '租售利差 (租金−房贷 %)' : 'Yield Spread (%)'}</text>`;

    let dots = '';
    for (const c of cities) {
      const x = xOf(c.priceToIncome);
      const y = yOf(c.yieldSpreadPct);
      const col = qColors[c.quadrant] || '#475569';
      const r = Math.max(5.5, Math.min(11, 4.5 + (c.corePriceUsdSqm / 3800)));
      const label = zh ? c.zh.replace(/\(.*\)/, '') : c.en;
      dots += `<g>
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${col}" fill-opacity="0.76" stroke="var(--bg-card, #fff)" stroke-width="1.3">
          <title>${esc(zh ? c.zh : c.en)} | PIR: ${c.priceToIncome}x | ${zh ? '利差' : 'Spread'}: ${fmtSigned(c.yieldSpreadPct, 2)} | ${fmtGlobalPrice(c.corePriceUsdSqm)}</title>
        </circle>
        <text x="${(x + r + 3).toFixed(1)}" y="${(y + 3.5).toFixed(1)}" font-size="10" font-weight="700" fill="currentColor" opacity="0.88">${esc(label)}</text>
      </g>`;
    }
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${bg}${dots}</svg>`;
  }

  function buildForeclosureComboSvg(fc, unitLabel, zh) {
    const W = 760, H = 250;
    const pad = { top: 24, right: 50, bottom: 30, left: 52 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;
    const years = fc.years || [];
    const listed = fc.listedSets || fc.listedSetsWan || [];
    const sold = fc.soldSets || fc.soldSetsWan || [];
    const yoy = fc.yoyListedPct || [];

    const maxBar = Math.max(...listed, 1) * 1.15;
    const minYoy = Math.min(-10, ...yoy);
    const maxYoy = Math.max(45, ...yoy) * 1.1;

    const yBar = (v) => pad.top + ((maxBar - v) / maxBar) * plotH;
    const yLine = (v) => pad.top + ((maxYoy - v) / (maxYoy - minYoy)) * plotH;

    let svg = '';
    for (let t = 0; t <= 4; t++) {
      const val = (maxBar * t) / 4;
      const y = yBar(val);
      svg += `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3,3" />`;
      svg += `<text x="${pad.left - 6}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.65" font-family="var(--font-mono, monospace)">${val >= 100 ? Math.round(val) : val.toFixed(0)}</text>`;
    }

    const slotW = plotW / Math.max(1, years.length);
    const barW = Math.min(26, slotW * 0.28);
    const linePts = [];

    years.forEach((yr, i) => {
      const cx = pad.left + slotW * (i + 0.5);
      const hL = (listed[i] / maxBar) * plotH;
      const hS = (sold[i] / maxBar) * plotH;
      svg += `<rect x="${(cx - barW - 2).toFixed(1)}" y="${(pad.top + plotH - hL).toFixed(1)}" width="${barW.toFixed(1)}" height="${hL.toFixed(1)}" rx="2" fill="#DC2626" fill-opacity="0.78"><title>${esc(yr)} ${zh ? '挂拍' : 'Listed'}: ${fmtNum(listed[i], listed[i] < 100 ? 1 : 0)} ${esc(unitLabel)}</title></rect>`;
      svg += `<rect x="${(cx + 2).toFixed(1)}" y="${(pad.top + plotH - hS).toFixed(1)}" width="${barW.toFixed(1)}" height="${hS.toFixed(1)}" rx="2" fill="#2563EB" fill-opacity="0.82"><title>${esc(yr)} ${zh ? '成交' : 'Sold'}: ${fmtNum(sold[i], sold[i] < 100 ? 1 : 0)} ${esc(unitLabel)}</title></rect>`;
      svg += `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10.5" fill="currentColor" opacity="0.72" font-family="var(--font-mono, monospace)">${esc(yr)}</text>`;
      if (Number.isFinite(yoy[i])) {
        const ly = yLine(yoy[i]);
        linePts.push({ x: cx, y: ly, v: yoy[i], yr });
      }
    });

    if (linePts.length) {
      svg += `<polyline fill="none" stroke="#D97706" stroke-width="2.4" stroke-linejoin="round" points="${linePts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')}" />`;
      for (const p of linePts) {
        svg += `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="3.4" fill="#D97706" stroke="var(--bg-card, #fff)" stroke-width="1.2"><title>${esc(p.yr)} YoY: ${fmtSigned(p.v, 1)}</title></circle>`;
        svg += `<text x="${p.x.toFixed(1)}" y="${(p.y - 7).toFixed(1)}" text-anchor="middle" font-size="9.5" font-weight="700" fill="#B45309" font-family="var(--font-mono, monospace)">${fmtSigned(p.v, 0)}</text>`;
      }
    }

    svg += `<text x="${pad.left}" y="13" font-size="10" fill="currentColor" opacity="0.65">${zh ? '单位：' : 'Unit: '}${esc(unitLabel)}</text>`;
    svg += `<text x="${W - pad.right}" y="13" text-anchor="end" font-size="10" fill="#B45309">${zh ? '折线：挂拍同比增速 %' : 'Line: Listed YoY %'}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${svg}</svg>`;
  }

  function buildLandStackedSvg(landList, metricKey, zh) {
    const W = 760, H = 250;
    const pad = { top: 24, right: 24, bottom: 30, left: 58 };
    const plotW = W - pad.left - pad.right;
    const plotH = H - pad.top - pad.bottom;

    const totals = landList.map((row) =>
      LAND_USE_META.reduce((s, lt) => s + (row.byUseType?.[lt.key]?.[metricKey] || 0), 0)
    );
    const maxTot = Math.max(...totals, 1) * 1.15;
    const yOf = (v) => pad.top + ((maxTot - v) / maxTot) * plotH;

    let svg = '';
    for (let t = 0; t <= 4; t++) {
      const v = (maxTot * t) / 4;
      const y = yOf(v);
      svg += `<line x1="${pad.left}" y1="${y.toFixed(1)}" x2="${W - pad.right}" y2="${y.toFixed(1)}" stroke="currentColor" stroke-opacity="0.1" stroke-dasharray="3,3" />`;
      svg += `<text x="${pad.left - 7}" y="${(y + 3.5).toFixed(1)}" text-anchor="end" font-size="10" fill="currentColor" opacity="0.65" font-family="var(--font-mono, monospace)">${fmtNum(Math.round(v))}</text>`;
    }

    const slotW = plotW / Math.max(1, landList.length);
    const barW = Math.min(72, slotW * 0.45);

    landList.forEach((row, idx) => {
      const cx = pad.left + slotW * (idx + 0.5);
      let acc = 0;
      for (const lt of LAND_USE_META) {
        const val = row.byUseType?.[lt.key]?.[metricKey] || 0;
        const yTop = yOf(acc + val);
        const yBot = yOf(acc);
        const h = Math.max(0, yBot - yTop);
        const pct = ((val / Math.max(1, totals[idx])) * 100).toFixed(1);
        svg += `<rect x="${(cx - barW / 2).toFixed(1)}" y="${yTop.toFixed(1)}" width="${barW.toFixed(1)}" height="${h.toFixed(1)}" fill="${lt.color}" fill-opacity="0.86"><title>${esc(row.period)} ${esc(zh ? lt.zh : lt.en)}: ${fmtNum(Math.round(val))} (${pct}%)</title></rect>`;
        acc += val;
      }
      const topY = yOf(totals[idx]);
      svg += `<text x="${cx.toFixed(1)}" y="${(topY - 6).toFixed(1)}" text-anchor="middle" font-size="10.5" font-weight="800" fill="currentColor" font-family="var(--font-mono, monospace)">${fmtNum(Math.round(totals[idx]))}</text>`;
      svg += `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="10.5" font-weight="700" fill="currentColor" opacity="0.75" font-family="var(--font-mono, monospace)">${esc(row.period)}</text>`;
    });

    const unitText = metricKey === 'revenueYi'
      ? (zh ? '单位：亿元（土地出让金收入）' : 'Unit: RMB 100M (Revenue)')
      : metricKey === 'gfaWanSqm'
        ? (zh ? '单位：万㎡（规划建筑面积）' : 'Unit: 10k ㎡ (Planned GFA)')
        : (zh ? '单位：宗（成交地块数）' : 'Unit: Parcels Sold');
    svg += `<text x="${pad.left}" y="13" font-size="10" fill="currentColor" opacity="0.68">${esc(unitText)}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">${svg}</svg>`;
  }

  // ==================== VIEW RENDERERS: GLOBAL ====================

  function renderGlobalScope(zh) {
    const countries = getMergedCountries();
    const cities = reState.globalBase?.cities || [];
    const years = reState.globalBase?.meta?.yearLabels || [];
    const usPulse = reState.liveData?.globalLive?.usPulse || {};
    const usCountry = countries.find((c) => c.code === 'US');
    const cnCountry = countries.find((c) => c.code === 'CN');
    const jpCountry = countries.find((c) => c.code === 'JP');

    const avg10yReal = countries.reduce((s, c) => s + (c.real10y[c.real10y.length - 1] - 100), 0) / Math.max(1, countries.length);
    const positiveSpreadCount = countries.filter((c) => c.valuation.yieldSpreadPct > 0).length;

    const kpis = `
      <div class="fhre-kpi-grid">
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '全球20国10年实际均值' : '20-Nation 10Y Real Avg'}</span><span class="fhre-pill ${reState.liveData?.bisLiveCountries > 0 ? 'live' : 'benchmark'}">${reState.liveData?.bisLiveCountries > 0 ? 'BIS LIVE' : 'BENCHMARK'}</span></div>
          <div class="fhre-kpi-val ${deltaClass(avg10yReal)}">${fmtSigned(avg10yReal, 1)}</div>
          <div class="fhre-kpi-sub">${zh ? '2016–2026 扣除 CPI 真实涨幅均值' : '2016–2026 CPI-adjusted average'}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '美国30年期按揭利率' : 'US 30Y Mortgage'}</span><span class="fhre-pill ${usPulse.mortgage30y ? 'live' : 'benchmark'}">${usPulse.mortgage30y ? 'FRED LIVE' : 'BENCHMARK'}</span></div>
          <div class="fhre-kpi-val">${fmtNum(usCountry?.financeAndTax?.mortgageRatePct, 2)}%</div>
          <div class="fhre-kpi-sub">${usPulse.medianPriceUsd ? (zh ? `美中位房价 $${fmtNum(usPulse.medianPriceUsd.value)}` : `US Median $${fmtNum(usPulse.medianPriceUsd.value)}`) : (zh ? '高利率引发二手房锁定效应' : 'Rate lock-in constrains US supply')}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '正租售利差市场' : 'Positive-Carry Markets'}</span></div>
          <div class="fhre-kpi-val">${positiveSpreadCount} / ${countries.length}</div>
          <div class="fhre-kpi-sub">${zh ? `东京(+${jpCountry?.valuation?.yieldSpreadPct}%)、迪拜、西班牙居前` : `Led by Japan (+${jpCountry?.valuation?.yieldSpreadPct}%), UAE, Spain`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '中国 10 年实际位置' : 'China 10Y Real Position'}</span></div>
          <div class="fhre-kpi-val ${deltaClass((cnCountry?.real10y?.[10] || 90) - 100)}">${fmtSigned((cnCountry?.real10y?.[10] || 90) - 100, 1)}</div>
          <div class="fhre-kpi-sub">${zh ? `较2021峰值回撤 ${cnCountry?.drawdownFromPeakPct}%` : `${cnCountry?.drawdownFromPeakPct}% off 2021 peak`}</div>
        </div>
      </div>
    `;

    const subtabs = `
      <div class="fhre-subtabs">
        <button class="fhre-subtab ${reState.globalTab === 'trend10y' ? 'active' : ''}" onclick="FinHubRealEstate.setState({globalTab:'trend10y'})">📈 ${zh ? '近10年房价走势 (2016–2026)' : '10Y Price Trends'}</button>
        <button class="fhre-subtab ${reState.globalTab === 'structure' ? 'active' : ''}" onclick="FinHubRealEstate.setState({globalTab:'structure'})">🏛 ${zh ? '房产结构与金融税制' : 'Housing Structure & Tax'}</button>
        <button class="fhre-subtab ${reState.globalTab === 'cities' ? 'active' : ''}" onclick="FinHubRealEstate.setState({globalTab:'cities'})">🌆 ${zh ? '全球16城房价与估值雷达' : '16 Global Cities & Valuation'}</button>
      </div>
    `;

    let body = '';
    if (reState.globalTab === 'trend10y') {
      const selected = countries.filter((c) => reState.selectedCountries.includes(c.code));
      const series = selected.map((c, idx) => ({
        label: zh ? c.zh : c.en,
        shortLabel: `${zh ? c.zh : c.code} ${fmtNum(reState.globalMetric === 'real' ? c.real10y[10] : c.nominal10y[10], 0)}`,
        color: PALETTE[idx % PALETTE.length],
        values: reState.globalMetric === 'real' ? c.real10y : c.nominal10y
      }));

      const presetButtons = Object.entries(COUNTRY_PRESETS).map(([k, p]) =>
        `<button class="fhre-chip ${reState.globalPreset === k ? 'active' : ''}" onclick="FinHubRealEstate.applyPreset('${k}')">${esc(zh ? p.zh : p.en)}</button>`
      ).join('');

      const countryChips = countries.map((c) => {
        const active = reState.selectedCountries.includes(c.code);
        return `<button class="fhre-chip ${active ? 'active' : ''}" onclick="FinHubRealEstate.toggleCountry('${c.code}')">${esc(zh ? c.zh : c.code)}</button>`;
      }).join('');

      const rows = countries.slice().sort((a, b) => {
        const va = reState.globalMetric === 'real' ? a.real10y[10] : a.nominal10y[10];
        const vb = reState.globalMetric === 'real' ? b.real10y[10] : b.nominal10y[10];
        return vb - va;
      }).map((c) => {
        const nom10 = c.nominal10y[10] - 100;
        const real10 = c.real10y[10] - 100;
        const cagrReal = (Math.pow(c.real10y[10] / 100, 1 / 10) - 1) * 100;
        return `<tr>
          <td><strong>${esc(zh ? c.zh : c.en)}</strong> ${c.isLiveBis ? '<span class="fhre-tag green">BIS LIVE</span>' : ''}</td>
          <td class="num ${deltaClass(nom10)}">${fmtSigned(nom10, 1)}</td>
          <td class="num ${deltaClass(real10)}">${fmtSigned(real10, 1)}</td>
          <td class="num ${deltaClass(cagrReal)}">${fmtSigned(cagrReal, 1)}</td>
          <td class="num ${c.drawdownFromPeakPct < -5 ? 'fhre-neg' : 'fhre-muted'}">${c.drawdownFromPeakPct === 0 ? (zh ? '创新高' : 'At Peak') : fmtSigned(c.drawdownFromPeakPct, 1)}</td>
          <td class="num">${fmtNum(c.financeAndTax.mortgageRatePct, 2)}%</td>
          <td style="max-width:300px;font-size:11.5px;color:var(--ink-secondary);">${esc(zh ? c.insightZh : c.insightEn)}</td>
        </tr>`;
      }).join('');

      body = `
        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div>
              <div class="fhre-panel-title">${zh ? '全球住宅价格 10 年轨迹对比（2016 = 100）' : 'Global 10Y Residential Price Index (2016 = 100)'}</div>
              <div class="fhre-panel-sub">${zh ? '点击上方预设组或下方国家标签自由叠线（最多同时展示 8 国），可切换扣除通胀的“实际房价”与“名义房价”' : 'Select presets or toggle up to 8 economies; switch between inflation-adjusted Real and Nominal indices'}</div>
            </div>
            <div class="fhre-controls">
              <button class="fhre-chip ${reState.globalMetric === 'real' ? 'active' : ''}" onclick="FinHubRealEstate.setState({globalMetric:'real'})">${zh ? '实际房价(扣通胀)' : 'Real (CPI-Adj)'}</button>
              <button class="fhre-chip ${reState.globalMetric === 'nominal' ? 'active' : ''}" onclick="FinHubRealEstate.setState({globalMetric:'nominal'})">${zh ? '名义房价' : 'Nominal'}</button>
            </div>
          </div>
          <div class="fhre-controls" style="margin-bottom:8px;">${presetButtons}</div>
          <div class="fhre-svg-wrap">${buildMultiLineSvg(years, series, { baseline: 100, yFormat: (v) => v.toFixed(0) })}</div>
          <div class="fhre-controls" style="margin-top:8px;">${countryChips}</div>
        </div>

        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div class="fhre-panel-title">${zh ? '20 国近 10 年涨跌与回撤全景榜' : '20-Country 10Y Performance & Drawdown'}</div>
          </div>
          <div class="fhre-table-wrap">
            <table class="fhre-table">
              <thead>
                <tr>
                  <th>${zh ? '经济体' : 'Economy'}</th>
                  <th class="num">${zh ? '10年名义涨幅' : '10Y Nominal'}</th>
                  <th class="num">${zh ? '10年实际涨幅' : '10Y Real'}</th>
                  <th class="num">${zh ? '实际年化CAGR' : 'Real CAGR'}</th>
                  <th class="num">${zh ? '距10年峰值回撤' : 'From Peak'}</th>
                  <th class="num">${zh ? '按揭利率' : 'Mortgage'}</th>
                  <th>${zh ? '结构性点评' : 'Key Takeaway'}</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      `;
    } else if (reState.globalTab === 'structure') {
      const structRows = countries.map((c) => {
        const s = c.structure;
        const f = c.financeAndTax;
        return `<tr>
          <td><strong>${esc(zh ? c.zh : c.en)}</strong></td>
          <td style="min-width:145px;">
            <div style="display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:2px;">
              <span>${zh ? '自有' : 'Own'} <b>${s.homeownershipPct}%</b></span>
              <span class="fhre-muted">${zh ? '租' : 'Rent'} ${(s.privateRentPct + s.socialHousingPct).toFixed(0)}%</span>
            </div>
            <div class="fhre-stack-bar" title="${zh ? `自有 ${s.homeownershipPct}% / 市场租赁 ${s.privateRentPct}% / 保障房 ${s.socialHousingPct}%` : `Own ${s.homeownershipPct}% / Private ${s.privateRentPct}% / Social ${s.socialHousingPct}%`}">
              <div class="fhre-stack-seg" style="width:${s.homeownershipPct}%;background:#1D4ED8;"></div>
              <div class="fhre-stack-seg" style="width:${s.privateRentPct}%;background:#D97706;"></div>
              <div class="fhre-stack-seg" style="width:${s.socialHousingPct}%;background:#059669;"></div>
            </div>
          </td>
          <td style="min-width:145px;">
            <div style="display:flex;justify-content:space-between;font-size:10.5px;margin-bottom:2px;">
              <span>${zh ? '独栋' : 'Det'} ${s.detachedPct}%</span>
              <span>${zh ? '公寓' : 'Apt'} <b>${s.apartmentPct}%</b></span>
            </div>
            <div class="fhre-stack-bar" title="${zh ? `独栋 ${s.detachedPct}% / 联排 ${s.townhousePct}% / 公寓 ${s.apartmentPct}%` : `Detached ${s.detachedPct}% / Townhouse ${s.townhousePct}% / Apt ${s.apartmentPct}%`}">
              <div class="fhre-stack-seg" style="width:${s.detachedPct}%;background:#0891B2;"></div>
              <div class="fhre-stack-seg" style="width:${s.townhousePct}%;background:#7C3AED;"></div>
              <div class="fhre-stack-seg" style="width:${s.apartmentPct}%;background:#B42318;"></div>
            </div>
          </td>
          <td class="num">${s.resaleSharePct}%</td>
          <td class="num">${s.housingWealthSharePct}%</td>
          <td class="num">${f.fixedRateSharePct}%</td>
          <td class="num">${f.householdDebtGdpPct}%</td>
          <td class="num">${f.propertyTaxPct}% / ${f.stampDutyPct}%</td>
          <td class="num">${f.vacancyRatePct}%</td>
          <td style="font-size:11px;max-width:185px;">${esc(zh ? f.tenureZh : f.tenureEn)}</td>
        </tr>`;
      }).join('');

      const drivers = (reState.globalBase?.globalKeyDrivers || []).map((d) => `
        <div class="fhre-driver-card">
          <div class="fhre-driver-title">${esc(zh ? d.titleZh : d.titleEn)}</div>
          <div class="fhre-driver-body">${esc(zh ? d.bodyZh : d.bodyEn)}</div>
        </div>
      `).join('');

      body = `
        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div>
              <div class="fhre-panel-title">${zh ? '20 国房产结构、杠杆与持有税制全景对照' : '20-Nation Housing Structure, Leverage & Tax Regimes'}</div>
              <div class="fhre-panel-sub">${zh ? '图例 — 产权条：蓝=自有 / 橙=市场租 / 绿=保障房；形态条：青=独栋 / 紫=联排 / 红=公寓' : 'Legend — Tenure: Blue=Own / Amber=Private Rent / Green=Social; Dwelling: Teal=Detached / Purple=Townhouse / Red=Apt'}</div>
            </div>
          </div>
          <div class="fhre-table-wrap">
            <table class="fhre-table">
              <thead>
                <tr>
                  <th>${zh ? '经济体' : 'Economy'}</th>
                  <th>${zh ? '居住产权结构' : 'Tenure Split'}</th>
                  <th>${zh ? '住宅形态结构' : 'Dwelling Split'}</th>
                  <th class="num">${zh ? '二手占比' : 'Resale%'}</th>
                  <th class="num">${zh ? '居民财富比' : 'Wealth%'}</th>
                  <th class="num">${zh ? '固息按揭%' : 'Fixed%'}</th>
                  <th class="num">${zh ? '居民债/GDP' : 'Debt/GDP'}</th>
                  <th class="num">${zh ? '房产税/交易税' : 'Prop/Stamp'}</th>
                  <th class="num">${zh ? '空置率' : 'Vacancy'}</th>
                  <th>${zh ? '产权制度特征' : 'Tenure & Regime'}</th>
                </tr>
              </thead>
              <tbody>${structRows}</tbody>
            </table>
          </div>
        </div>
        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div class="fhre-panel-title">💡 ${zh ? '跨国看懂房地产必须知道的 4 大底层规律' : '4 Structural Laws of Global Real Estate'}</div>
          </div>
          <div class="fhre-drivers-grid">${drivers}</div>
        </div>
      `;
    } else {
      const sortedCities = cities.slice().sort((a, b) => (b[reState.citySort] || 0) - (a[reState.citySort] || 0));
      const quadBadge = (q) => {
        if (q === 'value_yield') return `<span class="fhre-tag green">${zh ? '正利差价值' : 'Positive Carry'}</span>`;
        if (q === 'stabilizing') return `<span class="fhre-tag blue">${zh ? '筑底修复' : 'Stabilizing'}</span>`;
        if (q === 'rate_pressure') return `<span class="fhre-tag amber">${zh ? '高息承压' : 'Rate Pressure'}</span>`;
        return `<span class="fhre-tag red">${zh ? '高估/过热' : 'Overheated'}</span>`;
      };

      const cityRows = sortedCities.map((c) => `<tr>
        <td><strong>${esc(zh ? c.zh : c.en)}</strong></td>
        <td class="num"><strong>${fmtGlobalPrice(c.corePriceUsdSqm)}</strong></td>
        <td class="num">${fmtGlobalPrice(c.nonCorePriceUsdSqm)}</td>
        <td class="num ${deltaClass(c.yoyPct)}">${fmtSigned(c.yoyPct, 1)}</td>
        <td class="num ${deltaClass(c.tenYearPct)}">${fmtSigned(c.tenYearPct, 1)}</td>
        <td class="num">${c.priceToIncome}x</td>
        <td class="num">${c.grossRentalYieldPct.toFixed(2)}%</td>
        <td class="num">${c.mortgageRatePct.toFixed(2)}%</td>
        <td class="num ${deltaClass(c.yieldSpreadPct)}">${fmtSigned(c.yieldSpreadPct, 2)}</td>
        <td>${quadBadge(c.quadrant)}</td>
        <td style="font-size:11.5px;max-width:230px;color:var(--ink-secondary);">${esc(zh ? c.noteZh : c.noteEn)}</td>
      </tr>`).join('');

      body = `
        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div>
              <div class="fhre-panel-title">${zh ? '全球 16 标杆城市估值与租售利差象限雷达' : '16 Global Gateway Cities: Valuation vs. Carry Radar'}</div>
              <div class="fhre-panel-sub">${zh ? '横轴=房价收入比（越左越负担得起），纵轴=租金回报率减房贷利率（越上现金流越安全），气泡大小代表核心区单价' : 'X=Price-to-Income, Y=Rental Yield minus Mortgage Rate, Bubble Size=Core Price/㎡'}</div>
            </div>
          </div>
          <div class="fhre-svg-wrap">${buildValuationScatterSvg(cities, zh)}</div>
        </div>

        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div class="fhre-panel-title">${zh ? '全球 16 大核心城市绝对房价与现金流回报对比表' : '16 Global Cities Price & Cash-Flow Table'}</div>
            <div class="fhre-controls">
              <button class="fhre-chip ${reState.citySort === 'corePriceUsdSqm' ? 'active' : ''}" onclick="FinHubRealEstate.setState({citySort:'corePriceUsdSqm'})">${zh ? '按核心均价' : 'Core Price'}</button>
              <button class="fhre-chip ${reState.citySort === 'yieldSpreadPct' ? 'active' : ''}" onclick="FinHubRealEstate.setState({citySort:'yieldSpreadPct'})">${zh ? '按租售利差' : 'Carry Spread'}</button>
              <button class="fhre-chip ${reState.citySort === 'grossRentalYieldPct' ? 'active' : ''}" onclick="FinHubRealEstate.setState({citySort:'grossRentalYieldPct'})">${zh ? '按租金回报' : 'Rental Yield'}</button>
              <button class="fhre-chip ${reState.citySort === 'tenYearPct' ? 'active' : ''}" onclick="FinHubRealEstate.setState({citySort:'tenYearPct'})">${zh ? '按10年涨幅' : '10Y Gain'}</button>
            </div>
          </div>
          <div class="fhre-table-wrap">
            <table class="fhre-table">
              <thead>
                <tr>
                  <th>${zh ? '城市' : 'City'}</th>
                  <th class="num">${zh ? '核心区均价' : 'Core Price'}</th>
                  <th class="num">${zh ? '非核心均价' : 'Outer Price'}</th>
                  <th class="num">${zh ? '近1年' : '1Y'}</th>
                  <th class="num">${zh ? '近10年' : '10Y'}</th>
                  <th class="num">${zh ? '房价收入比' : 'PIR'}</th>
                  <th class="num">${zh ? '毛租金回报' : 'Yield'}</th>
                  <th class="num">${zh ? '房贷利率' : 'Mortgage'}</th>
                  <th class="num">${zh ? '净利差' : 'Spread'}</th>
                  <th>${zh ? '周期象限' : 'Cycle'}</th>
                  <th>${zh ? '核心观察' : 'Insight'}</th>
                </tr>
              </thead>
              <tbody>${cityRows}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    return `${kpis}${subtabs}${body}<div class="fhre-footnote">📌 ${esc(zh ? reState.globalBase?.meta?.sourceZh : reState.globalBase?.meta?.sourceEn)} — ${esc(zh ? reState.globalBase?.meta?.methodologyZh : '')}</div>`;
  }

  // ==================== VIEW RENDERERS: CHINA ====================

  function renderChinaScope(zh) {
    const cities = getMergedChinaCities();
    const nat = reState.chinaBase?.national || {};
    const lprInfo = getLiveLpr5y();
    const fcNat = nat.foreclosure5y || {};
    const landYtd = (nat.landAuction || []).find((x) => x.period === '2026YTD') || (nat.landAuction || [])[3] || {};
    const fullOpenCount = cities.filter((c) => c.policy.purchaseLimitStatus.includes('全面取消')).length;

    const kpis = `
      <div class="fhre-kpi-grid">
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '5年期以上 LPR' : 'China 5Y LPR'}</span><span class="fhre-pill ${lprInfo.isLive ? 'live' : 'benchmark'}">${lprInfo.isLive ? 'LIVE' : 'BENCHMARK'}</span></div>
          <div class="fhre-kpi-val">${lprInfo.value.toFixed(2)}%</div>
          <div class="fhre-kpi-sub">${zh ? '重点城首套商贷普遍 2.95%–3.05%' : 'Tier-1/2 first-home rates 2.95–3.05%'}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '11重点城限购放开' : '11-City Limit Easing'}</span></div>
          <div class="fhre-kpi-val">${fullOpenCount} / ${cities.length}</div>
          <div class="fhre-kpi-sub">${zh ? '8城全面放开；京沪深仅核心区审慎保留' : '8 fully open; BJ/SH/SZ core-only'}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '全国法拍房 (2026YTD)' : 'Foreclosures (2026YTD)'}</span></div>
          <div class="fhre-kpi-val">${fmtNum(fcNat.listedSetsWan?.[5], 1)}${zh ? '万套' : '0k'}</div>
          <div class="fhre-kpi-sub">${zh ? `较2021增长 +${(((fcNat.listedSetsWan?.[5] || 79.2) / (fcNat.listedSetsWan?.[0] || 44.8) - 1) * 100).toFixed(0)}% · 均折 ${((fcNat.discountRatePct?.[5] || 71.8) / 10).toFixed(2)}折` : `Clearance ${fcNat.clearanceRatePct?.[5]}% · Discount ${fcNat.discountRatePct?.[5]}%`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '全国土拍收入 (2026YTD)' : 'Land Revenue (2026YTD)'}</span></div>
          <div class="fhre-kpi-val">${(Number(landYtd.revenueYi || 0) / 10000).toFixed(2)}${zh ? '万亿' : 'T'}</div>
          <div class="fhre-kpi-sub">${zh ? `同比 ${fmtSigned(landYtd.revenueYoyPct, 1)} · 溢价率 ${landYtd.premiumRatePct}%` : `YoY ${fmtSigned(landYtd.revenueYoyPct, 1)} · Prem ${landYtd.premiumRatePct}%`}</div>
        </div>
      </div>
    `;

    const subtabs = `
      <div class="fhre-subtabs">
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'policy' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'policy'})">📜 ${zh ? '国家与各地政策库' : 'Policies'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'prices' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'prices'})">📊 ${zh ? '11城+江浙沪 5年均价' : '5Y City Prices'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'subdistricts' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'subdistricts'})">🗺 ${zh ? '城市细分板块均价走势' : 'Sub-Districts (66)'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'foreclosure' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'foreclosure'})">⚖ ${zh ? '全国及城市法拍房(5年)' : 'Foreclosures (5Y)'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'land' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'land'})">🏗 ${zh ? '土拍规模·收入·用地类型' : 'Land Auctions (3Y+YTD)'}</button>
      </div>
    `;

    let body = '';
    if (reState.chinaTab === 'policy') {
      body = renderChinaPolicyTab(cities, nat, zh);
    } else if (reState.chinaTab === 'prices') {
      body = renderChinaPricesTab(cities, nat, zh);
    } else if (reState.chinaTab === 'subdistricts') {
      body = renderChinaSubDistrictsTab(cities, zh);
    } else if (reState.chinaTab === 'foreclosure') {
      body = renderChinaForeclosureTab(cities, nat, zh);
    } else {
      body = renderChinaLandTab(cities, nat, zh);
    }

    return `${kpis}${subtabs}${body}<div class="fhre-footnote">📌 ${esc(zh ? reState.chinaBase?.meta?.sourceZh : reState.chinaBase?.meta?.sourceEn)}</div>`;
  }

  function renderChinaPolicyTab(cities, nat, zh) {
    const lprSeries = (nat.lpr5ySeries || []).map((x) => x.rate);
    const lprLabels = (nat.lpr5ySeries || []).map((x) => x.period);
    const filteredCities = cities.filter((c) => {
      if (reState.policyRegion === 'tier1') return c.tier === '一线';
      if (reState.policyRegion === 'yrd') return c.inYrd;
      if (reState.policyRegion === 'other') return c.tier !== '一线' && !c.inYrd;
      return true;
    });

    const timelineHtml = (nat.policyTimeline || []).slice().reverse().map((p) => {
      const isTighten = p.direction === '收紧';
      const tagClass = isTighten ? 'gray' : (p.direction === '强宽松' ? 'red' : (p.direction === '减税' ? 'green' : 'blue'));
      return `<div class="fhre-tl-item ${isTighten ? 'tighten' : ''}">
        <div class="fhre-tl-meta">
          <span>${esc(p.date)} · ${esc(p.level)}</span>
          <span class="fhre-tag ${tagClass}">${esc(p.direction)}</span>
        </div>
        <div class="fhre-tl-title">${esc(zh ? p.titleZh : p.titleEn)}</div>
        <div class="fhre-tl-desc">${esc(p.impactZh)}</div>
      </div>`;
    }).join('');

    const matrixRows = filteredCities.map((c) => {
      const p = c.policy;
      const statusCls = p.purchaseLimitStatus.includes('全面取消') ? 'green' : 'amber';
      return `<tr>
        <td><strong>${esc(zh ? c.zh : c.en)}</strong> ${c.inYrd ? '<span class="fhre-tag red">江浙沪</span>' : `<span class="fhre-tag gray">${esc(c.tier)}</span>`}</td>
        <td><span class="fhre-tag ${statusCls}">${esc(p.purchaseLimitStatus)}</span></td>
        <td style="font-size:11.5px;max-width:220px;">${esc(p.purchaseLimitZh)}</td>
        <td class="num">${p.downPaymentFirstPct}% / ${p.downPaymentSecondPct}%</td>
        <td class="num">${p.mortgageRateFirstPct.toFixed(2)}%</td>
        <td class="num">${p.providentFundMaxWan}${zh ? '万' : '0k'}</td>
        <td style="font-size:11.5px;max-width:210px;">${esc(p.incentivesZh)}</td>
        <td class="num"><span class="fhre-meter"><span class="fhre-meter-fill" style="width:${p.easingScore}%;"></span></span><b>${p.easingScore}</b></td>
      </tr>`;
    }).join('');

    return `
      <div class="fhre-grid-2">
        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div class="fhre-panel-title">${zh ? '5年期以上 LPR 房贷锚定利率轨迹（2021–2026）' : 'China 5Y LPR Trajectory (2021–2026)'}</div>
            <span class="fhre-panel-sub">${zh ? '累计下调 125bp，打开一线与强二线利率底' : '-125bp cumulative easing since 2021'}</span>
          </div>
          <div class="fhre-svg-wrap">${buildMultiLineSvg(lprLabels, [{ label: '5Y LPR', shortLabel: `${lprSeries[lprSeries.length - 1]}%`, color: '#B42318', values: lprSeries }], { height: 210, yFormat: (v) => `${v.toFixed(2)}%` })}</div>
        </div>
        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div class="fhre-panel-title">${zh ? '2026 年政策核心主线解读' : '2026 Policy Core Pillars'}</div>
          </div>
          <div class="fhre-drivers-grid" style="grid-template-columns:1fr;">
            <div class="fhre-driver-card">
              <div class="fhre-driver-title">1. ${zh ? '需求端应松尽松：15% 首付 + 3% 左右商贷 + 契税放宽至 140㎡' : 'Demand Easing: 15% Down Payment & ~3% Rates'}</div>
              <div class="fhre-driver-body">${zh ? '11 城中已有 8 城全域取消限购限售；京沪深保留核心区审慎限购但大幅放宽外环/非核心社保与套数，普宅标准取消释放改善链条。' : '8 of 11 focus cities lifted all restrictions; BJ/SH/SZ retain targeted core caps while easing outer rings.'}</div>
            </div>
            <div class="fhre-driver-card">
              <div class="fhre-driver-title">2. ${zh ? '供给端深度改革：专项债收储 + 房票安置 + “好房子”产品迭代' : 'Supply Reform: Special Bonds, Vouchers & Good Housing'}</div>
              <div class="fhre-driver-body">${zh ? '土拍取消限价叠加第四代立体生态住宅高得房率新规，使核心区新房形成“品质溢价”，而老旧二手房则依赖以旧换新与房票加速出清。' : 'Price-cap removals and new high-efficiency building codes create quality premiums for new core projects.'}</div>
            </div>
          </div>
        </div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div class="fhre-panel-title">${zh ? '11 个重点城市 + 江浙沪房产政策差异矩阵' : '11 Focus Cities & YRD Policy Matrix'}</div>
          <div class="fhre-controls">
            <button class="fhre-chip ${reState.policyRegion === 'all' ? 'active' : ''}" onclick="FinHubRealEstate.setState({policyRegion:'all'})">${zh ? '全部 11 城' : 'All 11'}</button>
            <button class="fhre-chip ${reState.policyRegion === 'tier1' ? 'active' : ''}" onclick="FinHubRealEstate.setState({policyRegion:'tier1'})">${zh ? '北上广深' : 'Tier-1'}</button>
            <button class="fhre-chip yrd-accent ${reState.policyRegion === 'yrd' ? 'active' : ''}" onclick="FinHubRealEstate.setState({policyRegion:'yrd'})">${zh ? '江浙沪 5 城' : 'YRD Core 5'}</button>
            <button class="fhre-chip ${reState.policyRegion === 'other' ? 'active' : ''}" onclick="FinHubRealEstate.setState({policyRegion:'other'})">${zh ? '成都/西安/青岛' : 'CD/XA/QD'}</button>
          </div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th>${zh ? '城市' : 'City'}</th>
                <th>${zh ? '限购状态' : 'Restriction'}</th>
                <th>${zh ? '核心限购口径' : 'Policy Detail'}</th>
                <th class="num">${zh ? '首/二套首付' : 'Down Pmt'}</th>
                <th class="num">${zh ? '首套商贷' : '1st Rate'}</th>
                <th class="num">${zh ? '公积金上限' : 'HPF Cap'}</th>
                <th>${zh ? '特色激励（以旧换新/补贴）' : 'Key Incentives'}</th>
                <th class="num">${zh ? '宽松指数' : 'Easing'}</th>
              </tr>
            </thead>
            <tbody>${matrixRows}</tbody>
          </table>
        </div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div class="fhre-panel-title">${zh ? '中央宏观房产政策演进时间轴（2021–2026）' : 'National Housing Policy Timeline (2021–2026)'}</div>
        </div>
        <div class="fhre-timeline">${timelineHtml}</div>
      </div>
    `;
  }

  function renderChinaPricesTab(cities, nat, zh) {
    const years = reState.chinaBase?.meta?.priceYears || ['2021', '2022', '2023', '2024', '2025', '2026YTD'];
    const yrdCities = cities.filter((c) => c.inYrd);
    const shResale = cities.find((c) => c.id === 'shanghai')?.price5y?.currentResale || 54900;

    const focusChips = `
      <button class="fhre-chip yrd-accent ${reState.priceFocus === 'yrd' ? 'active' : ''}" onclick="FinHubRealEstate.setState({priceFocus:'yrd'})">🌐 ${zh ? '江浙沪 5 城联比' : 'YRD 5-City'}</button>
      <button class="fhre-chip ${reState.priceFocus === 'national' ? 'active' : ''}" onclick="FinHubRealEstate.setState({priceFocus:'national'})">🇨🇳 ${zh ? '全国总盘' : 'National'}</button>
      ${cities.map((c) => `<button class="fhre-chip ${reState.priceFocus === c.id ? 'active' : ''}" onclick="FinHubRealEstate.setState({priceFocus:'${c.id}'})">${esc(zh ? c.zh : c.en)}</button>`).join('')}
    `;

    let chartPanel = '';
    if (reState.priceFocus === 'yrd') {
      const series = yrdCities.map((c, idx) => ({
        label: `${zh ? c.zh : c.en} (${zh ? '二手' : 'Resale'})`,
        shortLabel: `${zh ? c.zh : c.en} ${(c.price5y.currentResale / 10000).toFixed(1)}w`,
        color: PALETTE[idx % PALETTE.length],
        values: c.price5y.resalePrice
      }));

      const gradientCards = yrdCities.map((c) => {
        const ratio = (c.price5y.currentResale / shResale).toFixed(2);
        return `<div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${esc(zh ? c.zh : c.en)}</span><span class="fhre-tag red">${ratio}x ${zh ? '上海' : 'SH'}</span></div>
          <div class="fhre-kpi-val">${fmtCnPrice(c.price5y.currentResale)}</div>
          <div class="fhre-kpi-sub">${zh ? `新房 ${fmtCnPrice(c.price5y.currentNew)} · 距峰值 ${c.price5y.drawdownPct}%` : `New ${fmtCnPrice(c.price5y.currentNew)} · ${c.price5y.drawdownPct}% peak`}</div>
        </div>`;
      }).join('');

      chartPanel = `
        <div class="fhre-yrd-banner">
          <div class="fhre-panel-title" style="margin-bottom:4px;">🌊 ${esc(zh ? reState.chinaBase?.yrdRegion?.zh : reState.chinaBase?.yrdRegion?.en)}</div>
          <div style="font-size:12px;color:var(--ink-secondary);line-height:1.5;">${esc(zh ? reState.chinaBase?.yrdRegion?.summaryZh : reState.chinaBase?.yrdRegion?.summaryEn)}</div>
        </div>
        <div class="fhre-kpi-grid">${gradientCards}</div>
        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div>
              <div class="fhre-panel-title">${zh ? '江浙沪 5 城近 5 年二手住宅均价走势对比（元/㎡）' : 'YRD 5-City 5Y Resale Price Trajectory (CNY/㎡)'}</div>
              <div class="fhre-panel-sub">${zh ? '清晰呈现上海价格锚定效应、杭州次新韧性与苏锡宁梯度承接' : 'Shanghai price anchor vs Hangzhou, Suzhou, Nanjing, Wuxi tiers'}</div>
            </div>
          </div>
          <div class="fhre-svg-wrap">${buildMultiLineSvg(years, series, { yFormat: (v) => `${(v / 10000).toFixed(1)}w` })}</div>
        </div>
      `;
    } else if (reState.priceFocus === 'national') {
      const hp = nat.housingPrice5y || {};
      chartPanel = `
        <div class="fhre-grid-2">
          <div class="fhre-panel">
            <div class="fhre-panel-head">
              <div class="fhre-panel-title">${zh ? '全国商品房新房均价（2021–2026 YTD）' : 'National New Housing Avg Price'}</div>
              <span class="fhre-panel-sub">${zh ? '元/㎡（高能级城市占比抬升支撑新房名义均价）' : 'CNY/㎡ (Mix shift supports nominal new price)'}</span>
            </div>
            <div class="fhre-svg-wrap">${buildMultiLineSvg(years, [{ label: zh ? '全国新房均价' : 'National New', shortLabel: `${fmtNum(hp.newAvgYuanSqm?.[5])}`, color: '#B42318', values: hp.newAvgYuanSqm || [] }], { height: 225, yFormat: (v) => fmtNum(Math.round(v)) })}</div>
          </div>
          <div class="fhre-panel">
            <div class="fhre-panel-head">
              <div class="fhre-panel-title">${zh ? '全国 70 城二手住宅综合指数（2021 = 100）' : 'NBS 70-City Resale Composite Index (2021=100)'}</div>
              <span class="fhre-panel-sub">${zh ? '真实反映存量市场以价换量与泡沫出清节奏' : 'Captures true secondary-market price clearing'}</span>
            </div>
            <div class="fhre-svg-wrap">${buildMultiLineSvg(years, [{ label: zh ? '70城二手指数' : '70-City Resale', shortLabel: `${hp.resaleIndexBase2021?.[5]}`, color: '#1D4ED8', values: hp.resaleIndexBase2021 || [] }], { height: 225, baseline: 100, yFormat: (v) => v.toFixed(0) })}</div>
          </div>
        </div>
      `;
    } else {
      const city = cities.find((c) => c.id === reState.priceFocus) || cities[0];
      const p5 = city.price5y;
      chartPanel = `
        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div>
              <div class="fhre-panel-title">${esc(zh ? city.zh : city.en)} · ${zh ? '近 5 年新房 vs 二手房均价剪刀差走势（2021–2026 YTD）' : '5Y New vs. Resale Price Divergence'}</div>
              <div class="fhre-panel-sub">${zh ? `新房均价 ${fmtCnPrice(p5.currentNew)}（高端改善产品抬升均值） vs 二手均价 ${fmtCnPrice(p5.currentResale)}（距峰值 ${p5.drawdownPct}%）` : `New ${fmtCnPrice(p5.currentNew)} vs Resale ${fmtCnPrice(p5.currentResale)} (${p5.drawdownPct}% off peak)`}</div>
            </div>
            <div class="fhre-controls">
              <span class="fhre-tag blue">${zh ? `租售比 ${p5.rentalYieldPct}%` : `Yield ${p5.rentalYieldPct}%`}</span>
              <span class="fhre-tag amber">${zh ? `去化周期 ${p5.inventoryMonths}月` : `Inventory ${p5.inventoryMonths}m`}</span>
              <span class="fhre-tag gray">${zh ? `二手挂牌 ${p5.listingVolumeWan}万套` : `Listings ${p5.listingVolumeWan}0k`}</span>
            </div>
          </div>
          <div class="fhre-svg-wrap">${buildMultiLineSvg(years, [
            { label: zh ? '新建商品住宅' : 'New Housing', shortLabel: `${zh ? '新房' : 'New'} ${(p5.currentNew / 10000).toFixed(2)}w`, color: '#B42318', values: p5.newPrice },
            { label: zh ? '二手住宅' : 'Resale', shortLabel: `${zh ? '二手' : 'Resale'} ${(p5.currentResale / 10000).toFixed(2)}w`, color: '#1D4ED8', values: p5.resalePrice, dashed: false }
          ], { yFormat: (v) => `${(v / 10000).toFixed(1)}w` })}</div>
        </div>
      `;
    }

    const tableRows = cities.map((c) => {
      const p5 = c.price5y;
      const spread = p5.currentNew - p5.currentResale;
      return `<tr style="cursor:pointer;" onclick="FinHubRealEstate.setState({priceFocus:'${c.id}'})">
        <td><strong>${esc(zh ? c.zh : c.en)}</strong> ${c.inYrd ? '<span class="fhre-tag red">江浙沪</span>' : ''} ${c.isLiveNbs ? '<span class="fhre-tag green">NBS LIVE</span>' : ''}</td>
        <td class="num"><strong>${fmtCnPrice(p5.currentNew)}</strong></td>
        <td class="num"><strong>${fmtCnPrice(p5.currentResale)}</strong></td>
        <td class="num ${deltaClass(spread)}">${fmtSigned((spread / Math.max(1, p5.currentResale)) * 100, 1)}</td>
        <td class="num fhre-neg">${fmtSigned(p5.drawdownPct, 1)}</td>
        <td class="num ${deltaClass(p5.nbs70NewYoyPct)}">${fmtSigned(p5.nbs70NewYoyPct, 1)}</td>
        <td class="num ${deltaClass(p5.nbs70ResaleYoyPct)}">${fmtSigned(p5.nbs70ResaleYoyPct, 1)}</td>
        <td class="num">${p5.rentalYieldPct.toFixed(2)}%</td>
        <td class="num">${p5.inventoryMonths}${zh ? '月' : 'm'}</td>
        <td class="num">${buildSparklineSvg(p5.resalePrice, '#1D4ED8')}</td>
      </tr>`;
    }).join('');

    return `
      <div class="fhre-controls">${focusChips}</div>
      ${chartPanel}
      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div class="fhre-panel-title">${zh ? '11 重点城市房价、峰值回撤与去化周期全景表（点击行切换上方走势图）' : '11 Focus Cities Housing Prices & Inventory'}</div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th>${zh ? '城市' : 'City'}</th>
                <th class="num">${zh ? '新房均价' : 'New Avg'}</th>
                <th class="num">${zh ? '二手均价' : 'Resale Avg'}</th>
                <th class="num">${zh ? '新房溢价%' : 'New Prem'}</th>
                <th class="num">${zh ? '二手距峰值' : 'Peak DD'}</th>
                <th class="num">${zh ? '70城新房同比' : 'NBS New YoY'}</th>
                <th class="num">${zh ? '70城二手同比' : 'NBS Res YoY'}</th>
                <th class="num">${zh ? '租金回报' : 'Yield'}</th>
                <th class="num">${zh ? '去化周期' : 'Inv(m)'}</th>
                <th class="num">${zh ? '5年二手轨迹' : '5Y Spark'}</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderChinaSubDistrictsTab(cities, zh) {
    const tags = ['all', '核心豪宅', 'CBD金融', '科创产业', '核心学区', '主城改善', '近郊刚需', '承压新城'];
    const resTagColor = (r) => {
      if (r === 'A+') return 'green';
      if (r === 'A') return 'blue';
      if (r === 'B+') return 'purple';
      if (r === 'B') return 'amber';
      return 'red';
    };

    const modeBar = `
      <div class="fhre-panel-head" style="margin-bottom:0;">
        <div class="fhre-controls">
          <button class="fhre-chip ${reState.sdMode === 'city' ? 'active' : ''}" onclick="FinHubRealEstate.setState({sdMode:'city'})">🏙 ${zh ? '按城市深潜板块' : 'By City'}</button>
          <button class="fhre-chip ${reState.sdMode === 'cross' ? 'active' : ''}" onclick="FinHubRealEstate.setState({sdMode:'cross'})">🔀 ${zh ? '跨城同类板块横评 (66板块)' : 'Cross-City Sector Benchmark (66)'}</button>
        </div>
        <div class="fhre-controls">
          ${tags.map((t) => `<button class="fhre-chip ${reState.sdTag === t ? 'active' : ''}" onclick="FinHubRealEstate.setState({sdTag:'${t}'})">${t === 'all' ? (zh ? '全部分类' : 'All Tags') : esc(t)}</button>`).join('')}
        </div>
      </div>
    `;

    if (reState.sdMode === 'city') {
      const city = cities.find((c) => c.id === reState.sdCity) || cities[0];
      const list = city.subDistricts.filter((sd) => reState.sdTag === 'all' || sd.tag === reState.sdTag);
      const years = reState.chinaBase?.meta?.priceYears || ['2021', '2022', '2023', '2024', '2025', '2026YTD'];
      const series = list.map((sd, idx) => ({
        label: zh ? sd.zh : sd.en,
        shortLabel: `${sd.zh.slice(0, 5)} ${(sd.currentPrice / 10000).toFixed(1)}w`,
        color: PALETTE[idx % PALETTE.length],
        values: sd.trend5y
      }));

      const cards = list.map((sd, idx) => `
        <div class="fhre-sd-card">
          <div class="fhre-sd-top">
            <div>
              <div class="fhre-sd-name">${esc(zh ? sd.zh : sd.en)}</div>
              <div style="margin-top:3px;display:flex;gap:5px;flex-wrap:wrap;">
                <span class="fhre-tag gray">${esc(sd.tag)}</span>
                <span class="fhre-tag ${resTagColor(sd.resilience)}">${zh ? '抗跌' : 'Grade'} ${esc(sd.resilience)}</span>
              </div>
            </div>
            <div style="text-align:right;">
              <div class="fhre-sd-price">${fmtCnPrice(sd.currentPrice)}</div>
              <div style="font-size:11px;" class="${sd.drawdownPct === 0 ? 'fhre-pos' : 'fhre-neg'}">${sd.drawdownPct === 0 ? (zh ? '新高/零回撤' : 'At Peak') : `${zh ? '距峰值' : 'Peak'} ${sd.drawdownPct}%`}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
            <span style="font-size:10.5px;color:var(--ink-muted);font-family:var(--font-mono,monospace);">2021: ${fmtCnPrice(sd.trend5y[0])} → 2026: ${fmtCnPrice(sd.currentPrice)}</span>
            ${buildSparklineSvg(sd.trend5y, PALETTE[idx % PALETTE.length])}
          </div>
          <div class="fhre-sd-note">${esc(sd.noteZh)}</div>
        </div>
      `).join('');

      return `
        ${modeBar}
        <div class="fhre-controls">
          ${cities.map((c) => `<button class="fhre-chip ${c.inYrd ? 'yrd-accent' : ''} ${reState.sdCity === c.id ? 'active' : ''}" onclick="FinHubRealEstate.setState({sdCity:'${c.id}'})">${esc(zh ? c.zh : c.en)}</button>`).join('')}
        </div>
        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div>
              <div class="fhre-panel-title">${esc(zh ? city.zh : city.en)} · ${zh ? '代表板块近 5 年均价走势叠线（2021–2026 YTD）' : 'Sub-District 5Y Price Trends'}</div>
              <div class="fhre-panel-sub">${zh ? '直观对比城市内部“核心豪宅/科创产业”与“近郊/承压新城”的分化剪刀差' : 'Compare intra-city divergence across luxury, tech, school, and outer districts'}</div>
            </div>
          </div>
          <div class="fhre-svg-wrap">${list.length ? buildMultiLineSvg(years, series, { yFormat: (v) => `${(v / 10000).toFixed(1)}w` }) : `<div class="fhre-muted" style="padding:18px;text-align:center;">${zh ? '当前城市该标签下无板块，请切换全部分类' : 'No sub-districts match this tag'}</div>`}</div>
        </div>
        <div class="fhre-sd-grid">${cards}</div>
      `;
    } else {
      const allSds = [];
      for (const c of cities) {
        for (const sd of c.subDistricts) {
          if (reState.sdTag === 'all' || sd.tag === reState.sdTag) {
            allSds.push({ ...sd, cityZh: c.zh, cityEn: c.en, inYrd: c.inYrd });
          }
        }
      }
      allSds.sort((a, b) => b.currentPrice - a.currentPrice);
      const rows = allSds.map((sd) => `<tr>
        <td><strong>${esc(zh ? sd.cityZh : sd.cityEn)}</strong> ${sd.inYrd ? '<span class="fhre-tag red">江浙沪</span>' : ''}</td>
        <td><strong>${esc(zh ? sd.zh : sd.en)}</strong></td>
        <td><span class="fhre-tag gray">${esc(sd.tag)}</span></td>
        <td class="num"><strong>${fmtCnPrice(sd.currentPrice)}</strong></td>
        <td class="num">${fmtCnPrice(sd.peakPrice)}</td>
        <td class="num ${sd.drawdownPct === 0 ? 'fhre-pos' : 'fhre-neg'}">${fmtSigned(sd.drawdownPct, 1)}</td>
        <td><span class="fhre-tag ${resTagColor(sd.resilience)}">${esc(sd.resilience)}</span></td>
        <td class="num">${buildSparklineSvg(sd.trend5y, sd.drawdownPct > -18 ? '#059669' : '#DC2626')}</td>
        <td style="font-size:11.5px;color:var(--ink-secondary);max-width:250px;">${esc(sd.noteZh)}</td>
      </tr>`).join('');

      return `
        ${modeBar}
        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div class="fhre-panel-title">${zh ? `跨城板块横评榜单（共匹配 ${allSds.length} 个板块，按均价降序）` : `Cross-City Sub-District Benchmark (${allSds.length} districts)`}</div>
          </div>
          <div class="fhre-table-wrap">
            <table class="fhre-table">
              <thead>
                <tr>
                  <th>${zh ? '城市' : 'City'}</th>
                  <th>${zh ? '板块名称' : 'Sub-District'}</th>
                  <th>${zh ? '定位标签' : 'Tag'}</th>
                  <th class="num">${zh ? '当前均价' : 'Current'}</th>
                  <th class="num">${zh ? '5年峰值' : '5Y Peak'}</th>
                  <th class="num">${zh ? '距峰值回撤' : 'Drawdown'}</th>
                  <th>${zh ? '抗跌级' : 'Grade'}</th>
                  <th class="num">${zh ? '5年走势' : '5Y Trend'}</th>
                  <th>${zh ? '核心逻辑' : 'Drivers'}</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        </div>
      `;
    }
  }

  function renderChinaForeclosureTab(cities, nat, zh) {
    const yrdFc = aggregateYrdForeclosure(cities);
    const focusChips = `
      <button class="fhre-chip ${reState.foreclosureFocus === 'national' ? 'active' : ''}" onclick="FinHubRealEstate.setState({foreclosureFocus:'national'})">🇨🇳 ${zh ? '全国总盘' : 'National'}</button>
      <button class="fhre-chip yrd-accent ${reState.foreclosureFocus === 'yrd' ? 'active' : ''}" onclick="FinHubRealEstate.setState({foreclosureFocus:'yrd'})">🌊 ${zh ? '江浙沪 5 城汇总' : 'YRD Core 5'}</button>
      ${cities.map((c) => `<button class="fhre-chip ${reState.foreclosureFocus === c.id ? 'active' : ''}" onclick="FinHubRealEstate.setState({foreclosureFocus:'${c.id}'})">${esc(zh ? c.zh : c.en)}</button>`).join('')}
    `;

    let activeTitle, fcObj, unitLbl, listedArr, soldArr, clearance, discount, prem, resPct, comPct, indPct;
    if (reState.foreclosureFocus === 'national') {
      const f = nat.foreclosure5y;
      activeTitle = zh ? '全国法拍房近 5 年挂拍、成交与增速走势（2021–2026 YTD）' : 'China National Foreclosure 5Y Trend';
      fcObj = f;
      unitLbl = zh ? '万套' : '10k sets';
      listedArr = f.listedSetsWan;
      soldArr = f.soldSetsWan;
      clearance = f.clearanceRatePct[5];
      discount = f.discountRatePct[5];
      prem = f.avgPremiumPct[5];
      resPct = f.byType.residentialPct;
      comPct = f.byType.commercialPct;
      indPct = f.byType.industrialPct;
    } else if (reState.foreclosureFocus === 'yrd') {
      activeTitle = zh ? '江浙沪 5 城（沪杭苏锡宁）近 5 年法拍房趋势汇总' : 'YRD 5-City Foreclosure 5Y Aggregate';
      fcObj = yrdFc;
      unitLbl = zh ? '套' : 'sets';
      listedArr = yrdFc.listedSets;
      soldArr = yrdFc.soldSets;
      clearance = yrdFc.clearanceRatePct;
      discount = yrdFc.discountRatePct;
      prem = yrdFc.avgPremiumPct;
      resPct = yrdFc.residentialSharePct;
      comPct = yrdFc.commercialSharePct;
      indPct = yrdFc.industrialSharePct;
    } else {
      const c = cities.find((x) => x.id === reState.foreclosureFocus) || cities[0];
      const f = c.foreclosure5y;
      activeTitle = `${zh ? c.zh : c.en} · ${zh ? '近 5 年法拍房挂拍与成交趋势（2021–2026 YTD）' : '5Y Foreclosure Trend'}`;
      fcObj = f;
      unitLbl = zh ? '套' : 'sets';
      listedArr = f.listedSets;
      soldArr = f.soldSets;
      clearance = f.clearanceRatePct;
      discount = f.discountRatePct;
      prem = f.avgPremiumPct;
      resPct = f.residentialSharePct;
      comPct = f.commercialSharePct;
      indPct = f.industrialSharePct;
    }

    const growth5y = ((listedArr[5] / Math.max(1, listedArr[0]) - 1) * 100);
    const cityRows = cities.map((c) => {
      const f = c.foreclosure5y;
      const g5 = ((f.listedSets[5] / Math.max(1, f.listedSets[0]) - 1) * 100);
      const riskCls = f.riskLevel === '低' ? 'green' : (f.riskLevel === '中低' ? 'blue' : (f.riskLevel === '中' ? 'amber' : 'red'));
      return `<tr style="cursor:pointer;" onclick="FinHubRealEstate.setState({foreclosureFocus:'${c.id}'})">
        <td><strong>${esc(zh ? c.zh : c.en)}</strong> ${c.inYrd ? '<span class="fhre-tag red">江浙沪</span>' : ''}</td>
        <td class="num">${fmtNum(f.listedSets[0])}</td>
        <td class="num"><strong>${fmtNum(f.listedSets[5])}</strong></td>
        <td class="num">${fmtNum(f.soldSets[5])}</td>
        <td class="num fhre-neg">${fmtSigned(g5, 0)}</td>
        <td class="num">${f.clearanceRatePct.toFixed(1)}%</td>
        <td class="num">${(f.discountRatePct / 10).toFixed(2)}${zh ? '折' : 'x'}</td>
        <td class="num">${f.residentialSharePct}% / ${f.commercialSharePct}%</td>
        <td><span class="fhre-tag ${riskCls}">${esc(f.riskLevel)}</span></td>
        <td class="num">${buildSparklineSvg(f.listedSets, '#DC2626')}</td>
      </tr>`;
    }).join('');

    return `
      <div class="fhre-controls">${focusChips}</div>
      <div class="fhre-kpi-grid">
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '2026 YTD 挂拍规模' : '2026 YTD Listed'}</span></div>
          <div class="fhre-kpi-val">${fmtNum(listedArr[5], listedArr[5] < 100 ? 1 : 0)} ${esc(unitLbl)}</div>
          <div class="fhre-kpi-sub">${zh ? `较 2021 年累计增长 ${fmtSigned(growth5y, 1)}` : `${fmtSigned(growth5y, 1)} vs 2021`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '2026 YTD 成交量与清仓率' : 'Sold & Clearance Rate'}</span></div>
          <div class="fhre-kpi-val">${fmtNum(soldArr[5], soldArr[5] < 100 ? 1 : 0)} (${clearance}%)</div>
          <div class="fhre-kpi-sub">${zh ? '核心城高流动性住宅清仓率远高于商业标的' : 'Core residential clears much faster than commercial'}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '平均成交折价与溢价' : 'Avg Discount & Premium'}</span></div>
          <div class="fhre-kpi-val">${(discount / 10).toFixed(2)}${zh ? '折' : 'x'}</div>
          <div class="fhre-kpi-sub">${zh ? `成交价约评估价 ${discount}% · 竞拍平均溢价 +${prem}%` : `${discount}% of appraisal · +${prem}% bid premium`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '法拍标的资产结构' : 'Asset Type Mix'}</span></div>
          <div class="fhre-kpi-val" style="font-size:15px;">${zh ? `住${resPct}% / 商${comPct}% / 工${indPct}%` : `Res ${resPct}% / Com ${comPct}%`}</div>
          <div class="fhre-stack-bar" style="margin-top:4px;">
            <div class="fhre-stack-seg" style="width:${resPct}%;background:#B42318;"></div>
            <div class="fhre-stack-seg" style="width:${comPct}%;background:#D97706;"></div>
            <div class="fhre-stack-seg" style="width:${indPct}%;background:#2563EB;"></div>
          </div>
        </div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${esc(activeTitle)}</div>
            <div class="fhre-panel-sub">${zh ? '红柱=挂拍量，蓝柱=成交量，橙线=挂拍同比增速（2022–2023 爆发增长，2024–2026 进入高位趋缓平台期）' : 'Red=Listed, Blue=Sold, Amber Line=Listed YoY Growth %'}</div>
          </div>
        </div>
        <div class="fhre-svg-wrap">${buildForeclosureComboSvg(fcObj, unitLbl, zh)}</div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div class="fhre-panel-title">${zh ? '11 重点城市法拍房近 5 年增长、折价与风险排行（点击行切换图表）' : '11 Focus Cities 5Y Foreclosure Comparison'}</div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th>${zh ? '城市' : 'City'}</th>
                <th class="num">2021${zh ? '挂拍' : ''}</th>
                <th class="num">2026YTD${zh ? '挂拍' : ''}</th>
                <th class="num">2026YTD${zh ? '成交' : ''}</th>
                <th class="num">${zh ? '5年增幅' : '5Y Growth'}</th>
                <th class="num">${zh ? '成交率' : 'Clear%'}</th>
                <th class="num">${zh ? '均折价' : 'Discount'}</th>
                <th class="num">${zh ? '住宅/商业%' : 'Res/Com%'}</th>
                <th>${zh ? '断供风险' : 'Risk'}</th>
                <th class="num">${zh ? '5年曲线' : '5Y Curve'}</th>
              </tr>
            </thead>
            <tbody>${cityRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderChinaLandTab(cities, nat, zh) {
    const yrdLand = aggregateYrdLandAuction(cities);
    const focusChips = `
      <button class="fhre-chip ${reState.landFocus === 'national' ? 'active' : ''}" onclick="FinHubRealEstate.setState({landFocus:'national'})">🇨🇳 ${zh ? '全国总盘' : 'National'}</button>
      <button class="fhre-chip yrd-accent ${reState.landFocus === 'yrd' ? 'active' : ''}" onclick="FinHubRealEstate.setState({landFocus:'yrd'})">🌊 ${zh ? '江浙沪 5 城汇总' : 'YRD Core 5'}</button>
      ${cities.map((c) => `<button class="fhre-chip ${reState.landFocus === c.id ? 'active' : ''}" onclick="FinHubRealEstate.setState({landFocus:'${c.id}'})">${esc(zh ? c.zh : c.en)}</button>`).join('')}
    `;

    let titlePrefix, landSeries;
    if (reState.landFocus === 'national') {
      titlePrefix = zh ? '全国土地拍卖总盘' : 'China National Land Auctions';
      landSeries = nat.landAuction || [];
    } else if (reState.landFocus === 'yrd') {
      titlePrefix = zh ? '江浙沪 5 城（沪杭苏锡宁）土拍汇总' : 'YRD 5-City Land Auctions';
      landSeries = yrdLand;
    } else {
      const c = cities.find((x) => x.id === reState.landFocus) || cities[0];
      titlePrefix = zh ? `${c.zh}土地拍卖` : `${c.en} Land Auctions`;
      landSeries = c.landAuction || [];
    }

    const latest = landSeries[landSeries.length - 1] || {};
    const revTot = Math.max(1, latest.revenueYi || 1);
    const resRevPct = ((latest.byUseType?.residential?.revenueYi || 0) / revTot * 100).toFixed(1);
    const indGfaTot = Math.max(1, latest.plannedGfaWanSqm || 1);
    const indGfaPct = ((latest.byUseType?.industrial?.gfaWanSqm || 0) / indGfaTot * 100).toFixed(1);

    const periodRows = landSeries.map((r) => {
      const u = r.byUseType || {};
      return `<tr>
        <td><strong>${esc(r.period)}</strong></td>
        <td class="num">${fmtNum(r.parcelsSold)} / ${fmtNum(r.parcelsOffered)}</td>
        <td class="num">${fmtNum(r.plannedGfaWanSqm)}</td>
        <td class="num"><strong>${fmtNum(r.revenueYi)}</strong></td>
        <td class="num ${deltaClass(r.revenueYoyPct)}">${fmtSigned(r.revenueYoyPct, 1)}</td>
        <td class="num">${fmtNum(r.floorPriceYuan)}</td>
        <td class="num ${r.premiumRatePct >= 10 ? 'fhre-pos' : ''}">${r.premiumRatePct.toFixed(1)}%</td>
        <td class="num">${r.unsoldRatePct.toFixed(1)}%</td>
        <td class="num">${fmtNum(u.residential?.revenueYi)}</td>
        <td class="num">${fmtNum(u.commercial?.revenueYi)}</td>
        <td class="num">${fmtNum(u.office?.revenueYi)}</td>
        <td class="num">${fmtNum(u.industrial?.revenueYi)}</td>
        <td style="min-width:125px;">
          <div style="font-size:10px;display:flex;justify-content:space-between;margin-bottom:2px;">
            <span>${zh ? '央国' : 'SOE'} ${r.buyerMix.soePct}%</span>
            <span>${zh ? '民' : 'Prv'} ${r.buyerMix.privatePct}%</span>
            <span>${zh ? '城投' : 'LGFV'} ${r.buyerMix.lgfvPct}%</span>
          </div>
          <div class="fhre-stack-bar">
            <div class="fhre-stack-seg" style="width:${r.buyerMix.soePct}%;background:#1D4ED8;"></div>
            <div class="fhre-stack-seg" style="width:${r.buyerMix.privatePct}%;background:#059669;"></div>
            <div class="fhre-stack-seg" style="width:${r.buyerMix.lgfvPct}%;background:#94A3B8;"></div>
          </div>
        </td>
      </tr>`;
    }).join('');

    const cityCompareRows = cities.slice().sort((a, b) => (b.landAuction[3]?.revenueYi || 0) - (a.landAuction[3]?.revenueYi || 0)).map((c) => {
      const ytd = c.landAuction[3];
      const u = ytd.byUseType;
      const totR = Math.max(1, ytd.revenueYi);
      return `<tr style="cursor:pointer;" onclick="FinHubRealEstate.setState({landFocus:'${c.id}'})">
        <td><strong>${esc(zh ? c.zh : c.en)}</strong> ${c.inYrd ? '<span class="fhre-tag red">江浙沪</span>' : ''}</td>
        <td class="num"><strong>${fmtNum(ytd.revenueYi)}</strong></td>
        <td class="num ${deltaClass(ytd.revenueYoyPct)}">${fmtSigned(ytd.revenueYoyPct, 1)}</td>
        <td class="num">${fmtNum(ytd.plannedGfaWanSqm)}</td>
        <td class="num">${fmtNum(ytd.floorPriceYuan)}</td>
        <td class="num ${ytd.premiumRatePct >= 12 ? 'fhre-pos' : ''}">${ytd.premiumRatePct.toFixed(1)}%</td>
        <td class="num">${((u.residential.revenueYi / totR) * 100).toFixed(0)}%</td>
        <td class="num">${(((u.commercial.revenueYi + u.office.revenueYi) / totR) * 100).toFixed(0)}%</td>
        <td class="num">${((u.industrial.revenueYi / totR) * 100).toFixed(0)}%</td>
        <td class="num">${ytd.buyerMix.privatePct}% / ${ytd.buyerMix.lgfvPct}%</td>
      </tr>`;
    }).join('');

    return `
      <div class="fhre-controls">${focusChips}</div>
      <div class="fhre-kpi-grid">
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '2026 YTD 土拍出让金' : '2026 YTD Land Revenue'}</span></div>
          <div class="fhre-kpi-val">${fmtNum(latest.revenueYi)}${zh ? '亿' : '00M'}</div>
          <div class="fhre-kpi-sub">${zh ? `同比 ${fmtSigned(latest.revenueYoyPct, 1)} · 住宅收入占 ${resRevPct}%` : `YoY ${fmtSigned(latest.revenueYoyPct, 1)} · Res ${resRevPct}%`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '成交宗数与规划建面' : 'Parcels & Planned GFA'}</span></div>
          <div class="fhre-kpi-val">${fmtNum(latest.parcelsSold)}${zh ? '宗' : ''}</div>
          <div class="fhre-kpi-sub">${zh ? `建面 ${fmtNum(latest.plannedGfaWanSqm)}万㎡ · 工业占建面 ${indGfaPct}%` : `GFA ${fmtNum(latest.plannedGfaWanSqm)}0k㎡ · Ind ${indGfaPct}%`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '楼面均价与平均溢价率' : 'Floor Price & Premium'}</span></div>
          <div class="fhre-kpi-val">${fmtNum(latest.floorPriceYuan)}${zh ? '元/㎡' : ''}</div>
          <div class="fhre-kpi-sub">${zh ? `溢价率 ${latest.premiumRatePct}% · 流拍撤牌率 ${latest.unsoldRatePct}%` : `Prem ${latest.premiumRatePct}% · Unsold ${latest.unsoldRatePct}%`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '2026 YTD 拿地主体结构' : 'Buyer Structure'}</span></div>
          <div class="fhre-kpi-val" style="font-size:15px;">${zh ? `央国${latest.buyerMix?.soePct}% · 民${latest.buyerMix?.privatePct}% · 城投${latest.buyerMix?.lgfvPct}%` : `SOE ${latest.buyerMix?.soePct}% / Prv ${latest.buyerMix?.privatePct}%`}</div>
          <div class="fhre-kpi-sub">${zh ? '民企拿地占比回升与城投托底下降是真回暖关键信号' : 'Higher private share & lower LGFV backstop signal true recovery'}</div>
        </div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${esc(titlePrefix)} · ${zh ? '近 3 年及 2026 YTD 分用地类型结构（住宅/商业/办公/工业/其他）' : '3Y + 2026 YTD Breakdown by Land Use Type'}</div>
            <div class="fhre-panel-sub">${zh ? '切换“出让金收入 / 规划建面 / 成交宗数”透视“住宅贡献财政、工业支撑产业建面”的结构规律' : 'Switch metric to contrast residential revenue dominance vs industrial GFA volume'}</div>
          </div>
          <div class="fhre-controls">
            <button class="fhre-chip ${reState.landMetric === 'revenueYi' ? 'active' : ''}" onclick="FinHubRealEstate.setState({landMetric:'revenueYi'})">${zh ? '出让金(亿)' : 'Revenue'}</button>
            <button class="fhre-chip ${reState.landMetric === 'gfaWanSqm' ? 'active' : ''}" onclick="FinHubRealEstate.setState({landMetric:'gfaWanSqm'})">${zh ? '规划建面(万㎡)' : 'Planned GFA'}</button>
            <button class="fhre-chip ${reState.landMetric === 'parcels' ? 'active' : ''}" onclick="FinHubRealEstate.setState({landMetric:'parcels'})">${zh ? '成交宗数' : 'Parcels'}</button>
          </div>
        </div>
        <div class="fhre-svg-wrap">${buildLandStackedSvg(landSeries, reState.landMetric, zh)}</div>
        <div class="fhre-legend">
          ${LAND_USE_META.map((lt) => `<span class="fhre-legend-item"><span class="fhre-swatch" style="background:${lt.color};"></span>${esc(zh ? lt.zh : lt.en)}</span>`).join('')}
        </div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div class="fhre-panel-title">${esc(titlePrefix)} · ${zh ? '年度交易明细（含住宅/商业/办公/工业出让金与拿地主体）' : 'Annual Land Auction Ledger'}</div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th>${zh ? '时期' : 'Period'}</th>
                <th class="num">${zh ? '成交/推出宗数' : 'Sold/Off'}</th>
                <th class="num">${zh ? '建面(万㎡)' : 'GFA'}</th>
                <th class="num">${zh ? '总收入(亿)' : 'Rev(100M)'}</th>
                <th class="num">${zh ? '同比%' : 'YoY%'}</th>
                <th class="num">${zh ? '楼面价' : 'Floor'}</th>
                <th class="num">${zh ? '溢价率' : 'Prem%'}</th>
                <th class="num">${zh ? '流拍率' : 'Unsold'}</th>
                <th class="num">${zh ? '住宅(亿)' : 'Res'}</th>
                <th class="num">${zh ? '商业(亿)' : 'Com'}</th>
                <th class="num">${zh ? '办公(亿)' : 'Off'}</th>
                <th class="num">${zh ? '工业(亿)' : 'Ind'}</th>
                <th>${zh ? '拿地主体结构' : 'Buyer Mix'}</th>
              </tr>
            </thead>
            <tbody>${periodRows}</tbody>
          </table>
        </div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div class="fhre-panel-title">${zh ? '11 重点城市 2026 YTD 土拍规模、收入与用地结构横评（点击行切换上方视图）' : '11 Focus Cities 2026 YTD Land Auction Ranking'}</div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th>${zh ? '城市' : 'City'}</th>
                <th class="num">${zh ? '2026YTD收入(亿)' : 'YTD Rev'}</th>
                <th class="num">${zh ? '同比%' : 'YoY%'}</th>
                <th class="num">${zh ? '建面(万㎡)' : 'GFA'}</th>
                <th class="num">${zh ? '楼面价' : 'Floor'}</th>
                <th class="num">${zh ? '溢价率' : 'Prem%'}</th>
                <th class="num">${zh ? '住宅收入%' : 'Res%'}</th>
                <th class="num">${zh ? '商办收入%' : 'Com+Off%'}</th>
                <th class="num">${zh ? '工业收入%' : 'Ind%'}</th>
                <th class="num">${zh ? '民企/城投%' : 'Prv/LGFV%'}</th>
              </tr>
            </thead>
            <tbody>${cityCompareRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ==================== MAIN RENDER & LIFECYCLE ====================

  function render() {
    const root = document.getElementById('realestate-module-root');
    if (!root) return;
    const zh = isZh();

    if (!reState.globalBase || !reState.chinaBase) {
      root.innerHTML = `<div style="padding:28px;text-align:center;color:var(--ink-secondary);font-size:13px;">⏳ ${zh ? '正在加载全球与中国房地产全景数据...' : 'Loading Global & China Real Estate datasets...'}</div>`;
      return;
    }

    const liveCount = reState.liveData?.liveFeedCount || 0;
    const livePill = liveCount > 0
      ? `<span class="fhre-pill live"><span class="fhre-dot-live"></span>${zh ? `已叠接 ${liveCount} 路官方实时接口` : `${liveCount} Live Official Feeds`}</span>`
      : `<span class="fhre-pill benchmark">${zh ? '基准快照模式 (截至 2026-11)' : 'Benchmark Snapshot (Nov 2026)'}</span>`;

    const topbar = `
      <div class="fhre-topbar">
        <div class="fhre-scope-switch">
          <button class="fhre-scope-btn ${reState.scope === 'global' ? 'active' : ''}" onclick="FinHubRealEstate.setState({scope:'global'})">🌍 ${zh ? '全球房地产全景 (20国 · 16城)' : 'Global Panorama (20 Nations)'}</button>
          <button class="fhre-scope-btn is-cn ${reState.scope === 'china' ? 'active' : ''}" onclick="FinHubRealEstate.setState({scope:'china'})">🇨🇳 ${zh ? '中国房地产深度 (全国 · 11城 · 江浙沪)' : 'China Deep Dive (11 Cities + YRD)'}</button>
        </div>
        <div class="fhre-status-bar">
          ${livePill}
          <div style="display:inline-flex;border:1px solid var(--border-hairline);border-radius:4px;overflow:hidden;">
            <button class="btn-mini" style="border:none;border-radius:0;${reState.currency === 'CNY' ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstate.setState({currency:'CNY'})">¥ RMB</button>
            <button class="btn-mini" style="border:none;border-radius:0;${reState.currency === 'USD' ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstate.setState({currency:'USD'})">$ USD</button>
          </div>
          <button class="btn-mini" onclick="FinHubRealEstate.refreshLive(true)" ${reState.loadingLive ? 'disabled' : ''}>${reState.loadingLive ? '⏳' : '🔄'} ${zh ? '刷新官方接口' : 'Refresh Live'}</button>
        </div>
      </div>
    `;

    const content = reState.scope === 'global' ? renderGlobalScope(zh) : renderChinaScope(zh);
    root.innerHTML = `<div class="fhre-root">${topbar}${content}</div>`;
  }

  async function ensureBaselineLoaded() {
    if (reState.globalBase && reState.chinaBase) return;
    if (reState.loadingBase) return;
    reState.loadingBase = true;
    try {
      const [gRes, cRes] = await Promise.all([
        fetch('/data/realestate-global.json'),
        fetch('/data/realestate-china.json')
      ]);
      if (gRes.ok) reState.globalBase = await gRes.json();
      if (cRes.ok) reState.chinaBase = await cRes.json();
    } catch (e) {
      console.error('Failed to load real-estate baseline datasets:', e);
    } finally {
      reState.loadingBase = false;
      render();
      if (document.getElementById('poster-modal')?.classList?.contains('open') && typeof window.drawPosterCanvas === 'function') {
        window.drawPosterCanvas();
      }
    }
  }

  async function refreshLive(force = false) {
    if (reState.loadingLive) return;
    reState.loadingLive = true;
    render();
    try {
      const res = await fetch(`/api/real-estate${force ? '?force=1' : ''}`);
      if (res.ok) {
        const j = await res.json();
        if (j && j.ok) {
          reState.liveData = j;
          if (force && window.__finhubBridge?.showToast) {
            window.__finhubBridge.showToast(isZh() ? `已同步全球/中国房地产官方最新指标（${j.liveFeedCount || 0} 路实时源）` : `Synced real-estate live feeds (${j.liveFeedCount || 0})`);
          }
        }
      }
    } catch (e) {
      console.warn('Real estate live overlay unavailable, using benchmark snapshot:', e);
    } finally {
      reState.loadingLive = false;
      render();
      if (document.getElementById('poster-modal')?.classList?.contains('open') && typeof window.drawPosterCanvas === 'function') {
        window.drawPosterCanvas();
      }
    }
  }

  function setState(patch) {
    Object.assign(reState, patch);
    render();
  }

  function applyPreset(key) {
    const p = COUNTRY_PRESETS[key];
    if (!p) return;
    reState.globalPreset = key;
    reState.selectedCountries = p.codes.slice();
    render();
  }

  function toggleCountry(code) {
    reState.globalPreset = '';
    const idx = reState.selectedCountries.indexOf(code);
    if (idx >= 0) {
      if (reState.selectedCountries.length > 1) {
        reState.selectedCountries.splice(idx, 1);
      }
    } else {
      if (reState.selectedCountries.length >= 8) {
        reState.selectedCountries.shift();
      }
      reState.selectedCountries.push(code);
    }
    render();
  }

  // ==================== CANVAS POSTER STUDIO & HUB ENGINE ====================

  const POSTER_TOPICS = {
    overview: {
      zh: '全球×中国全景总览',
      en: 'Global × China Overview',
      titleZh: '全球与中国房地产全景研报（2016–2026）',
      subZh: '20国近10年房价轨迹 · 中国11重点城与江浙沪格局 · 法拍与土拍深度透视'
    },
    global_10y: {
      zh: '全球10年走势与估值',
      en: 'Global 10Y & Valuation',
      titleZh: '全球房地产10年走势、房产结构与估值雷达',
      subZh: 'BIS 国际清算银行实际房价指数 · 16大标杆城市房价收入比与租售利差象限'
    },
    china_policy_prices: {
      zh: '中国政策与11城均价',
      en: 'CN Policy & 11-City Prices',
      titleZh: '中国房产政策矩阵与11重点城5年均价分化',
      subZh: '5年期LPR轨迹 · 北上广深杭苏锡宁成西青限购/信贷政策 · 新房vs二手剪刀差'
    },
    yrd_subdistricts: {
      zh: '江浙沪与城市细分板块',
      en: 'YRD & Sub-Districts',
      titleZh: '江浙沪核心圈梯度与热门城市板块5年走势',
      subZh: '上海价格锚点 × 杭苏宁锡梯次承接 · 细分板块均价、峰值回撤与抗跌评级'
    },
    china_foreclosure: {
      zh: '法拍房近5年趋势',
      en: '5Y Foreclosures',
      titleZh: '中国全国及11重点城市法拍房5年趋势监测',
      subZh: '2021–2026 YTD 挂拍与成交量 · 5年累计增幅 · 清仓率、折价深度与风险排行'
    },
    china_land: {
      zh: '土拍规模·收入与用地',
      en: 'Land Auctions (3Y+YTD)',
      titleZh: '中国土地拍卖规模、出让金收入与用地结构',
      subZh: '2023–2026 YTD 住宅/商业/办公/工业拆解 · 溢价率与央国企/民企/城投占比'
    }
  };

  function isDarkPalette(st) {
    const bg = String(st?.bg || '#F5F2EB').replace('#', '');
    if (bg.length !== 6) return false;
    const r = parseInt(bg.slice(0, 2), 16);
    const g = parseInt(bg.slice(2, 4), 16);
    const b = parseInt(bg.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
  }

  function cRoundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  function drawCanvasSectionTitle(ctx, st, x, y, w, title, rightSub) {
    ctx.fillStyle = st.accent;
    ctx.fillRect(x, y + 2, 4, 16);
    ctx.fillStyle = st.ink;
    ctx.font = 'bold 16px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(title, x + 12, y + 16);
    if (rightSub) {
      ctx.fillStyle = st.sub;
      ctx.font = '500 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", monospace';
      ctx.textAlign = 'right';
      ctx.fillText(rightSub, x + w, y + 15);
      ctx.textAlign = 'left';
    }
    return y + 28;
  }

  function drawCanvasKpiRow(ctx, st, x, y, w, items) {
    const gap = 12;
    const cardW = (w - gap * (items.length - 1)) / items.length;
    const cardH = 82;
    const dark = isDarkPalette(st);
    const borderCol = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.10)';
    items.forEach((it, idx) => {
      const cx = x + idx * (cardW + gap);
      cRoundRect(ctx, cx, y, cardW, cardH, 6);
      ctx.fillStyle = st.card;
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = st.sub;
      ctx.font = '600 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(it.label, cx + 13, y + 22, cardW - 24);

      ctx.fillStyle = it.color || st.ink;
      ctx.font = 'bold 24px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(it.value, cx + 13, y + 52, cardW - 24);

      ctx.fillStyle = st.sub;
      ctx.font = '500 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(it.sub || '', cx + 13, y + 71, cardW - 24);
    });
    return y + cardH + 16;
  }

  function drawCanvasLineChart(ctx, st, x, y, w, h, labels, seriesList, opts = {}) {
    const dark = isDarkPalette(st);
    const gridCol = dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.09)';
    const borderCol = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
    cRoundRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = st.card;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    const pad = { top: 20, right: 86, bottom: 28, left: 52 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    const vals = [];
    seriesList.forEach((s) => s.values.forEach((v) => { if (Number.isFinite(v)) vals.push(v); }));
    if (!vals.length) return y + h + 14;

    let minV = Math.min(...vals);
    let maxV = Math.max(...vals);
    if (opts.baseline != null) {
      minV = Math.min(minV, opts.baseline);
      maxV = Math.max(maxV, opts.baseline);
    }
    const span = Math.max(1, maxV - minV);
    minV -= span * 0.08;
    maxV += span * 0.08;

    const xOf = (i) => x + pad.left + (labels.length > 1 ? (i / (labels.length - 1)) * pw : pw / 2);
    const yOf = (v) => y + pad.top + ((maxV - v) / (maxV - minV)) * ph;

    ctx.strokeStyle = gridCol;
    ctx.lineWidth = 1;
    ctx.font = '10.5px ui-monospace, SFMono-Regular, monospace';
    for (let t = 0; t <= 4; t++) {
      const val = minV + ((maxV - minV) * t) / 4;
      const gy = yOf(val);
      ctx.beginPath();
      ctx.moveTo(x + pad.left, gy);
      ctx.lineTo(x + w - pad.right, gy);
      ctx.stroke();
      ctx.fillStyle = st.sub;
      ctx.textAlign = 'right';
      ctx.fillText(opts.yFormat ? opts.yFormat(val) : String(Math.round(val)), x + pad.left - 8, gy + 3.5);
    }

    if (opts.baseline != null) {
      const by = yOf(opts.baseline);
      ctx.save();
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.35)' : 'rgba(0,0,0,0.32)';
      ctx.beginPath();
      ctx.moveTo(x + pad.left, by);
      ctx.lineTo(x + w - pad.right, by);
      ctx.stroke();
      ctx.restore();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = st.sub;
    labels.forEach((lbl, i) => {
      if (labels.length > 8 && i % 2 === 1 && i !== labels.length - 1) return;
      ctx.fillText(lbl, xOf(i), y + h - 9);
    });

    const endLabels = [];
    seriesList.forEach((s, idx) => {
      const col = s.color || PALETTE[idx % PALETTE.length];
      ctx.strokeStyle = col;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      let started = false;
      let lastPt = null;
      s.values.forEach((v, i) => {
        if (!Number.isFinite(v)) return;
        const px = xOf(i);
        const py = yOf(v);
        if (!started) { ctx.moveTo(px, py); started = true; } else { ctx.lineTo(px, py); }
        lastPt = { px, py, v };
      });
      ctx.stroke();
      if (lastPt) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(lastPt.px, lastPt.py, 3.5, 0, Math.PI * 2);
        ctx.fill();
        endLabels.push({ y: lastPt.py, col, text: s.shortLabel || s.label });
      }
    });

    endLabels.sort((a, b) => a.y - b.y);
    for (let i = 1; i < endLabels.length; i++) {
      if (endLabels[i].y - endLabels[i - 1].y < 14) endLabels[i].y = endLabels[i - 1].y + 14;
    }
    ctx.textAlign = 'left';
    ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    endLabels.forEach((el) => {
      ctx.fillStyle = el.col;
      ctx.fillText(el.text, x + w - pad.right + 8, el.y + 4, pad.right - 12);
    });
    return y + h + 14;
  }

  function drawCanvasForeclosureChart(ctx, st, x, y, w, h, fc) {
    const dark = isDarkPalette(st);
    const borderCol = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
    const gridCol = dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)';
    cRoundRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = st.card;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    const pad = { top: 26, right: 44, bottom: 28, left: 52 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;
    const years = fc.years || [];
    const listed = fc.listedSetsWan || fc.listedSets || [];
    const sold = fc.soldSetsWan || fc.soldSets || [];
    const yoy = fc.yoyListedPct || [];
    const maxB = Math.max(...listed, 1) * 1.18;
    const minY = Math.min(-10, ...yoy);
    const maxY = Math.max(45, ...yoy) * 1.1;

    ctx.strokeStyle = gridCol;
    ctx.font = '10.5px ui-monospace, monospace';
    for (let t = 0; t <= 4; t++) {
      const v = (maxB * t) / 4;
      const gy = y + pad.top + ((maxB - v) / maxB) * ph;
      ctx.beginPath(); ctx.moveTo(x + pad.left, gy); ctx.lineTo(x + w - pad.right, gy); ctx.stroke();
      ctx.fillStyle = st.sub; ctx.textAlign = 'right';
      ctx.fillText(v >= 100 ? String(Math.round(v)) : v.toFixed(0), x + pad.left - 7, gy + 3.5);
    }

    const slotW = pw / Math.max(1, years.length);
    const barW = Math.min(28, slotW * 0.28);
    const pts = [];
    years.forEach((yr, i) => {
      const cx = x + pad.left + slotW * (i + 0.5);
      const hL = (listed[i] / maxB) * ph;
      const hS = (sold[i] / maxB) * ph;
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(cx - barW - 2, y + pad.top + ph - hL, barW, hL);
      ctx.fillStyle = '#2563EB';
      ctx.fillRect(cx + 2, y + pad.top + ph - hS, barW, hS);
      ctx.fillStyle = st.sub;
      ctx.textAlign = 'center';
      ctx.fillText(yr, cx, y + h - 8);
      if (Number.isFinite(yoy[i])) {
        pts.push({ x: cx, y: y + pad.top + ((maxY - yoy[i]) / (maxY - minY)) * ph, v: yoy[i] });
      }
    });

    if (pts.length) {
      ctx.strokeStyle = '#D97706';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
      ctx.font = 'bold 10.5px ui-monospace, monospace';
      pts.forEach((p) => {
        ctx.fillStyle = '#D97706';
        ctx.beginPath(); ctx.arc(p.x, p.y, 3.6, 0, Math.PI * 2); ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillText(fmtSigned(p.v, 0), p.x, p.y - 8);
      });
    }
    ctx.textAlign = 'left';
    ctx.fillStyle = st.sub;
    ctx.font = '600 10.5px -apple-system, sans-serif';
    ctx.fillText('■ 挂拍量(红)   ■ 成交量(蓝)   ● 同比增速%(橙)', x + pad.left, y + 16);
    return y + h + 14;
  }

  function drawCanvasLandStacked(ctx, st, x, y, w, h, landList) {
    const dark = isDarkPalette(st);
    const borderCol = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
    const gridCol = dark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)';
    cRoundRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = st.card;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    const pad = { top: 28, right: 24, bottom: 30, left: 60 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;
    const totals = landList.map((r) => LAND_USE_META.reduce((s, lt) => s + (r.byUseType?.[lt.key]?.revenueYi || 0), 0));
    const maxT = Math.max(...totals, 1) * 1.18;

    ctx.strokeStyle = gridCol;
    ctx.font = '10.5px ui-monospace, monospace';
    for (let t = 0; t <= 4; t++) {
      const v = (maxT * t) / 4;
      const gy = y + pad.top + ((maxT - v) / maxT) * ph;
      ctx.beginPath(); ctx.moveTo(x + pad.left, gy); ctx.lineTo(x + w - pad.right, gy); ctx.stroke();
      ctx.fillStyle = st.sub; ctx.textAlign = 'right';
      ctx.fillText(fmtNum(Math.round(v)), x + pad.left - 8, gy + 3.5);
    }

    const slotW = pw / Math.max(1, landList.length);
    const barW = Math.min(76, slotW * 0.44);
    landList.forEach((r, idx) => {
      const cx = x + pad.left + slotW * (idx + 0.5);
      let acc = 0;
      LAND_USE_META.forEach((lt) => {
        const val = r.byUseType?.[lt.key]?.revenueYi || 0;
        const yTop = y + pad.top + ((maxT - (acc + val)) / maxT) * ph;
        const yBot = y + pad.top + ((maxT - acc) / maxT) * ph;
        ctx.fillStyle = lt.color;
        ctx.fillRect(cx - barW / 2, yTop, barW, Math.max(0, yBot - yTop));
        acc += val;
      });
      const topY = y + pad.top + ((maxT - totals[idx]) / maxT) * ph;
      ctx.fillStyle = st.ink;
      ctx.textAlign = 'center';
      ctx.font = 'bold 11.5px ui-monospace, monospace';
      ctx.fillText(`${fmtNum(Math.round(totals[idx]))}亿`, cx, topY - 7);
      ctx.fillStyle = st.sub;
      ctx.font = 'bold 11px ui-monospace, monospace';
      ctx.fillText(r.period, cx, y + h - 9);
    });

    let lx = x + pad.left;
    ctx.font = '600 10.5px -apple-system, sans-serif';
    ctx.textAlign = 'left';
    LAND_USE_META.forEach((lt) => {
      ctx.fillStyle = lt.color;
      ctx.fillRect(lx, y + 9, 10, 10);
      ctx.fillStyle = st.sub;
      ctx.fillText(lt.zh, lx + 14, y + 18);
      lx += 78;
    });
    return y + h + 14;
  }

  function drawCanvasTable(ctx, st, x, y, w, columns, rows, rowH = 30) {
    const dark = isDarkPalette(st);
    const borderCol = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.10)';
    const headerH = 30;
    const totalH = headerH + rows.length * rowH + 6;
    cRoundRect(ctx, x, y, w, totalH, 6);
    ctx.fillStyle = st.card;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Header row
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.04)';
    ctx.fillRect(x + 1, y + 1, w - 2, headerH);
    ctx.font = 'bold 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillStyle = st.sub;
    columns.forEach((col) => {
      ctx.textAlign = col.align || 'left';
      const tx = col.align === 'right' ? (x + col.x + col.w) : (x + col.x);
      ctx.fillText(col.label, tx, y + 20, col.w);
    });

    rows.forEach((r, ri) => {
      const ry = y + headerH + ri * rowH;
      if (ri > 0) {
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
        ctx.beginPath(); ctx.moveTo(x + 10, ry); ctx.lineTo(x + w - 10, ry); ctx.stroke();
      }
      columns.forEach((col, ci) => {
        const cell = r[ci];
        const isObj = cell && typeof cell === 'object';
        const txt = isObj ? cell.text : String(cell ?? '—');
        ctx.fillStyle = (isObj && cell.color) ? cell.color : (ci === 0 ? st.ink : st.ink);
        ctx.font = (isObj && cell.bold) || ci === 0
          ? 'bold 12px -apple-system, BlinkMacSystemFont, "PingFang SC", monospace'
          : '500 11.8px ui-monospace, SFMono-Regular, "PingFang SC", monospace';
        ctx.textAlign = col.align || 'left';
        const tx = col.align === 'right' ? (x + col.x + col.w) : (x + col.x);
        ctx.fillText(txt, tx, ry + 20, col.w);
      });
    });
    ctx.textAlign = 'left';
    return y + totalH + 14;
  }

  function renderRealEstatePosterBody(ctx, st, W, dryRun = false) {
    const cfg = reState.poster;
    const topicMeta = POSTER_TOPICS[cfg.topic] || POSTER_TOPICS.overview;
    const countries = getMergedCountries();
    const gCities = reState.globalBase?.cities || [];
    const cnCities = getMergedChinaCities();
    const nat = reState.chinaBase?.national || {};
    const lprInfo = getLiveLpr5y();
    const padX = 44;
    const innerW = W - padX * 2;
    const dark = isDarkPalette(st);
    const posCol = dark ? '#34D399' : '#15803D';
    const negCol = dark ? '#F87171' : '#DC2626';

    let y = 36;
    const title = (cfg.customTitle || '').trim() || topicMeta.titleZh;
    const subtitle = (cfg.customSubtitle || '').trim() || topicMeta.subZh;

    // Header banner
    if (!dryRun) {
      ctx.fillStyle = st.accent;
      ctx.fillRect(padX, y, innerW, 4);
      ctx.fillStyle = st.accent;
      ctx.font = 'bold 11.5px ui-monospace, SFMono-Regular, monospace';
      ctx.textAlign = 'left';
      ctx.fillText('FINHUB · GLOBAL & CHINA REAL ESTATE PANORAMA', padX, y + 24);
      if (cfg.showTimestamp) {
        ctx.textAlign = 'right';
        ctx.fillStyle = st.sub;
        const ts = reState.liveData?.updatedAt || reState.chinaBase?.meta?.updatedAt || '2026-12-17';
        ctx.fillText(`UPDATED: ${ts}`, padX + innerW, y + 24);
        ctx.textAlign = 'left';
      }
      ctx.fillStyle = st.ink;
      ctx.font = 'bold 28px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(title, padX, y + 58, innerW);
      ctx.fillStyle = st.sub;
      ctx.font = '500 13px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(subtitle, padX, y + 82, innerW);
    }
    y += 102;

    const avg10yReal = countries.reduce((s, c) => s + (c.real10y[10] - 100), 0) / Math.max(1, countries.length);
    const usC = countries.find((c) => c.code === 'US');
    const fcNat = nat.foreclosure5y || {};
    const landYtd = (nat.landAuction || [])[3] || {};
    const fullOpenCnt = cnCities.filter((c) => c.policy.purchaseLimitStatus.includes('全面取消')).length;
    const compact = cfg.format === 'square_11';

    if (cfg.topic === 'overview') {
      const kpis = [
        { label: '全球20国10年实际均涨', value: fmtSigned(avg10yReal, 1), sub: '2016–2026 扣除CPI', color: posCol },
        { label: '美国30Y按揭 / 中国5Y LPR', value: `${fmtNum(usC?.financeAndTax?.mortgageRatePct, 2)}% / ${lprInfo.value.toFixed(2)}%`, sub: '中美房贷利率锚点差' },
        { label: '全国法拍房 (2026YTD)', value: `${fmtNum(fcNat.listedSetsWan?.[5], 1)}万套`, sub: `均折 ${((fcNat.discountRatePct?.[5] || 71.8) / 10).toFixed(2)}折 · 清仓 ${fcNat.clearanceRatePct?.[5]}%`, color: negCol },
        { label: '全国土拍收入 (2026YTD)', value: `${(Number(landYtd.revenueYi || 0) / 10000).toFixed(2)}万亿`, sub: `同比 ${fmtSigned(landYtd.revenueYoyPct, 1)} · 溢价 ${landYtd.premiumRatePct}%` }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 全球主要经济体近 10 年实际房价走势（2016 = 100）', 'BIS / FRED 口径');
      else y += 28;
      const g6 = ['US', 'CN', 'JP', 'GB', 'DE', 'SG'].map((cd) => countries.find((x) => x.code === cd)).filter(Boolean);
      const chartH = compact ? 185 : 225;
      if (!dryRun) {
        y = drawCanvasLineChart(ctx, st, padX, y, innerW, chartH, reState.globalBase?.meta?.yearLabels || [], g6.map((c, i) => ({
          label: c.zh,
          shortLabel: `${c.zh} ${fmtNum(c.real10y[10], 0)}`,
          color: PALETTE[i % PALETTE.length],
          values: c.real10y
        })), { baseline: 100, yFormat: (v) => v.toFixed(0) });
      } else {
        y += chartH + 14;
      }

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '02 中国 11 重点城市 + 江浙沪核心指标快照', '房价 · 回撤 · 法拍 · 土拍');
      else y += 28;
      const showCities = compact ? cnCities.slice(0, 6) : cnCities;
      const cols = [
        { label: '城市', x: 14, w: 120, align: 'left' },
        { label: '新房均价', x: 145, w: 110, align: 'right' },
        { label: '二手均价', x: 265, w: 110, align: 'right' },
        { label: '二手距峰值', x: 385, w: 95, align: 'right' },
        { label: '限购政策', x: 500, w: 120, align: 'left' },
        { label: '26YTD法拍(套)', x: 635, w: 115, align: 'right' },
        { label: '26YTD土拍(亿)', x: 765, w: 115, align: 'right' },
        { label: '土拍溢价', x: 895, w: innerW - 910, align: 'right' }
      ];
      const rows = showCities.map((c) => {
        const ytdLand = c.landAuction[3];
        return [
          c.inYrd ? `${c.zh} · 江浙沪` : c.zh,
          fmtCnPrice(c.price5y.currentNew),
          { text: fmtCnPrice(c.price5y.currentResale), bold: true },
          { text: fmtSigned(c.price5y.drawdownPct, 1), color: negCol },
          c.policy.purchaseLimitStatus,
          fmtNum(c.foreclosure5y.listedSets[5]),
          fmtNum(ytdLand.revenueYi),
          { text: `${ytdLand.premiumRatePct.toFixed(1)}%`, color: ytdLand.premiumRatePct >= 12 ? posCol : st.ink }
        ];
      });
      y = dryRun ? y + 36 + rows.length * 30 + 14 : drawCanvasTable(ctx, st, padX, y, innerW, cols, rows, 30);
    } else if (cfg.topic === 'global_10y') {
      const topPos = countries.filter((c) => c.valuation.yieldSpreadPct > 0).length;
      const kpis = [
        { label: '20国10年实际均值', value: fmtSigned(avg10yReal, 1), sub: '2016=100 扣除通胀', color: posCol },
        { label: '正租售利差经济体', value: `${topPos} / ${countries.length}`, sub: '租金回报 > 按揭利率' },
        { label: '美国30Y按揭利率', value: `${fmtNum(usC?.financeAndTax?.mortgageRatePct, 2)}%`, sub: '92% 固息锁定二手供给' },
        { label: '全球最高核心均价', value: fmtGlobalPrice(21800), sub: '中国香港 · 新加坡/纽约紧随' }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 全球核心经济体近 10 年实际房价曲线（2016–2026）', '实线=扣除通胀实际指数');
      else y += 28;
      const picked = reState.selectedCountries.slice(0, 6).map((cd) => countries.find((x) => x.code === cd)).filter(Boolean);
      const chartH = compact ? 185 : 230;
      if (!dryRun) {
        y = drawCanvasLineChart(ctx, st, padX, y, innerW, chartH, reState.globalBase?.meta?.yearLabels || [], picked.map((c, i) => ({
          label: c.zh,
          shortLabel: `${c.zh} ${fmtNum(c.real10y[10], 0)}`,
          color: PALETTE[i % PALETTE.length],
          values: c.real10y
        })), { baseline: 100, yFormat: (v) => v.toFixed(0) });
      } else y += chartH + 14;

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '02 全球标杆城市绝对房价、房价收入比与租售利差榜', `当前币种: ${reState.currency}`);
      else y += 28;
      const showGC = gCities.slice(0, compact ? 7 : 12);
      const cols = [
        { label: '城市', x: 14, w: 145, align: 'left' },
        { label: '核心区均价', x: 165, w: 115, align: 'right' },
        { label: '非核心均价', x: 290, w: 115, align: 'right' },
        { label: '近10年', x: 415, w: 85, align: 'right' },
        { label: '房价收入比', x: 510, w: 90, align: 'right' },
        { label: '毛租金回报', x: 610, w: 90, align: 'right' },
        { label: '房贷利率', x: 710, w: 85, align: 'right' },
        { label: '净利差', x: 805, w: innerW - 820, align: 'right' }
      ];
      const rows = showGC.map((c) => [
        c.zh,
        { text: fmtGlobalPrice(c.corePriceUsdSqm), bold: true },
        fmtGlobalPrice(c.nonCorePriceUsdSqm),
        { text: fmtSigned(c.tenYearPct, 1), color: c.tenYearPct >= 0 ? posCol : negCol },
        `${c.priceToIncome}x`,
        `${c.grossRentalYieldPct.toFixed(2)}%`,
        `${c.mortgageRatePct.toFixed(2)}%`,
        { text: fmtSigned(c.yieldSpreadPct, 2), color: c.yieldSpreadPct >= 0 ? posCol : negCol, bold: true }
      ]);
      y = dryRun ? y + 36 + rows.length * 29 + 14 : drawCanvasTable(ctx, st, padX, y, innerW, cols, rows, 29);
    } else if (cfg.topic === 'china_policy_prices') {
      const avgDd = cnCities.reduce((s, c) => s + c.price5y.drawdownPct, 0) / Math.max(1, cnCities.length);
      const kpis = [
        { label: '5年期以上 LPR', value: `${lprInfo.value.toFixed(2)}%`, sub: '较2021累计下调 125bp', color: st.accent },
        { label: '11城限购全面取消', value: `${fullOpenCnt} / ${cnCities.length}`, sub: '首付统一下限 15%' },
        { label: '11城二手平均回撤', value: fmtSigned(avgDd, 1), sub: '较2021–2022峰值均值', color: negCol },
        { label: '首套商贷主流利率', value: '2.95%–3.05%', sub: '取消利率下限与普宅标准' }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 5 年期 LPR 利率下行轨迹（2021–2026）', '历史性宽松通道');
      else y += 28;
      const lprSeries = (nat.lpr5ySeries || []).map((x) => x.rate);
      const lprLabels = (nat.lpr5ySeries || []).map((x) => x.period);
      const chH = compact ? 155 : 185;
      if (!dryRun) {
        y = drawCanvasLineChart(ctx, st, padX, y, innerW, chH, lprLabels, [{ label: '5Y LPR', shortLabel: `${lprSeries[lprSeries.length - 1]}%`, color: '#B42318', values: lprSeries }], { yFormat: (v) => `${v.toFixed(2)}%` });
      } else y += chH + 14;

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '02 11 重点城市政策宽松度与新房/二手均价对照', '宽松指数 0–100');
      else y += 28;
      const showCities = compact ? cnCities.slice(0, 7) : cnCities;
      const cols = [
        { label: '城市', x: 14, w: 120, align: 'left' },
        { label: '限购现状', x: 140, w: 125, align: 'left' },
        { label: '首套利率', x: 270, w: 80, align: 'right' },
        { label: '宽松指数', x: 360, w: 75, align: 'right' },
        { label: '新房均价', x: 445, w: 105, align: 'right' },
        { label: '二手均价', x: 560, w: 105, align: 'right' },
        { label: '二手峰值回撤', x: 675, w: 105, align: 'right' },
        { label: '租售比 / 去化', x: 790, w: innerW - 805, align: 'right' }
      ];
      const rows = showCities.map((c) => [
        c.inYrd ? `${c.zh} (江浙沪)` : c.zh,
        c.policy.purchaseLimitStatus,
        `${c.policy.mortgageRateFirstPct.toFixed(2)}%`,
        { text: `${c.policy.easingScore}分`, color: c.policy.easingScore >= 90 ? posCol : st.accent, bold: true },
        fmtCnPrice(c.price5y.currentNew),
        { text: fmtCnPrice(c.price5y.currentResale), bold: true },
        { text: fmtSigned(c.price5y.drawdownPct, 1), color: negCol },
        `${c.price5y.rentalYieldPct.toFixed(2)}% / ${c.price5y.inventoryMonths}月`
      ]);
      y = dryRun ? y + 36 + rows.length * 29 + 14 : drawCanvasTable(ctx, st, padX, y, innerW, cols, rows, 29);
    } else if (cfg.topic === 'yrd_subdistricts') {
      const yrdCities = cnCities.filter((c) => c.inYrd);
      const focusC = cnCities.find((c) => c.id === cfg.focusCity) || cnCities[1];
      const shRes = cnCities.find((c) => c.id === 'shanghai')?.price5y?.currentResale || 54900;
      const kpis = [
        { label: '焦点城市', value: focusC.zh, sub: `${focusC.tier} · ${focusC.region}` },
        { label: `${focusC.zh}新房 / 二手`, value: `${(focusC.price5y.currentNew / 10000).toFixed(1)}w / ${(focusC.price5y.currentResale / 10000).toFixed(1)}w`, sub: '元/㎡ 均价结构' },
        { label: `${focusC.zh}二手峰值回撤`, value: fmtSigned(focusC.price5y.drawdownPct, 1), sub: `去化周期 ${focusC.price5y.inventoryMonths} 月`, color: negCol },
        { label: '江浙沪锚点比值', value: `${(focusC.price5y.currentResale / shRes).toFixed(2)}x`, sub: '相对上海二手均价系数', color: st.accent }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 江浙沪 5 城（沪·杭·苏·宁·锡）近 5 年二手均价走势', '2021–2026 YTD 元/㎡');
      else y += 28;
      const chH = compact ? 185 : 225;
      if (!dryRun) {
        y = drawCanvasLineChart(ctx, st, padX, y, innerW, chH, reState.chinaBase?.meta?.priceYears || [], yrdCities.map((c, i) => ({
          label: c.zh,
          shortLabel: `${c.zh} ${(c.price5y.currentResale / 10000).toFixed(1)}w`,
          color: PALETTE[i % PALETTE.length],
          values: c.price5y.resalePrice
        })), { yFormat: (v) => `${(v / 10000).toFixed(1)}w` });
      } else y += chH + 14;

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, `02 ${focusC.zh} 6 大代表细分板块均价、5年回撤与抗跌评级`, '2021 vs 2026 YTD');
      else y += 28;
      const cols = [
        { label: '板块名称', x: 14, w: 195, align: 'left' },
        { label: '板块定位', x: 215, w: 95, align: 'left' },
        { label: '2021均价', x: 320, w: 100, align: 'right' },
        { label: '当前均价', x: 430, w: 105, align: 'right' },
        { label: '距峰值回撤', x: 545, w: 95, align: 'right' },
        { label: '抗跌级', x: 650, w: 65, align: 'center' },
        { label: '板块核心逻辑', x: 725, w: innerW - 740, align: 'left' }
      ];
      const rows = focusC.subDistricts.map((sd) => [
        sd.zh,
        sd.tag,
        fmtCnPrice(sd.trend5y[0]),
        { text: fmtCnPrice(sd.currentPrice), bold: true },
        { text: sd.drawdownPct === 0 ? '零回撤' : fmtSigned(sd.drawdownPct, 1), color: sd.drawdownPct === 0 ? posCol : negCol },
        { text: sd.resilience, color: sd.resilience.startsWith('A') ? posCol : (sd.resilience === 'C' ? negCol : st.accent), bold: true },
        sd.noteZh
      ]);
      y = dryRun ? y + 36 + rows.length * 32 + 14 : drawCanvasTable(ctx, st, padX, y, innerW, cols, rows, 32);
    } else if (cfg.topic === 'china_foreclosure') {
      const g5 = ((fcNat.listedSetsWan?.[5] / Math.max(1, fcNat.listedSetsWan?.[0]) - 1) * 100);
      const kpis = [
        { label: '全国2026YTD挂拍', value: `${fmtNum(fcNat.listedSetsWan?.[5], 1)}万套`, sub: `较2021增长 ${fmtSigned(g5, 1)}`, color: negCol },
        { label: '2026YTD成交与清仓率', value: `${fmtNum(fcNat.soldSetsWan?.[5], 1)}万套`, sub: `清仓率 ${fcNat.clearanceRatePct?.[5]}%` },
        { label: '平均成交折价率', value: `${((fcNat.discountRatePct?.[5] || 71.8) / 10).toFixed(2)}折`, sub: `平均溢价 +${fcNat.avgPremiumPct?.[5]}%`, color: st.accent },
        { label: '标的资产结构', value: `住${fcNat.byType?.residentialPct}% / 商${fcNat.byType?.commercialPct}%`, sub: `工业 ${fcNat.byType?.industrialPct}% · 其他 ${fcNat.byType?.otherPct}%` }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 全国法拍房近 5 年挂拍、成交与同比增速走势（万套）', '2021–2026 YTD');
      else y += 28;
      const chH = compact ? 185 : 225;
      if (!dryRun) y = drawCanvasForeclosureChart(ctx, st, padX, y, innerW, chH, fcNat);
      else y += chH + 14;

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '02 11 重点城市法拍房 5 年增长、折价与风险排行', '单位：套');
      else y += 28;
      const showCities = compact ? cnCities.slice(0, 7) : cnCities;
      const cols = [
        { label: '城市', x: 14, w: 120, align: 'left' },
        { label: '2021挂拍', x: 140, w: 95, align: 'right' },
        { label: '26YTD挂拍', x: 245, w: 100, align: 'right' },
        { label: '26YTD成交', x: 355, w: 95, align: 'right' },
        { label: '5年增幅', x: 460, w: 95, align: 'right' },
        { label: '清仓率', x: 565, w: 85, align: 'right' },
        { label: '均折价', x: 660, w: 85, align: 'right' },
        { label: '住宅占比', x: 755, w: 95, align: 'right' },
        { label: '风险评级', x: 860, w: innerW - 875, align: 'right' }
      ];
      const rows = showCities.map((c) => {
        const f = c.foreclosure5y;
        const cg5 = ((f.listedSets[5] / Math.max(1, f.listedSets[0]) - 1) * 100);
        return [
          c.inYrd ? `${c.zh} · 江浙沪` : c.zh,
          fmtNum(f.listedSets[0]),
          { text: fmtNum(f.listedSets[5]), bold: true },
          fmtNum(f.soldSets[5]),
          { text: fmtSigned(cg5, 0), color: negCol },
          `${f.clearanceRatePct.toFixed(1)}%`,
          `${(f.discountRatePct / 10).toFixed(2)}折`,
          `${f.residentialSharePct}%`,
          { text: f.riskLevel, color: f.riskLevel === '低' ? posCol : (f.riskLevel === '中高' ? negCol : st.accent), bold: true }
        ];
      });
      y = dryRun ? y + 36 + rows.length * 29 + 14 : drawCanvasTable(ctx, st, padX, y, innerW, cols, rows, 29);
    } else {
      // china_land
      const resPct = ((landYtd.byUseType?.residential?.revenueYi || 0) / Math.max(1, landYtd.revenueYi || 1) * 100).toFixed(1);
      const indGfaPct = ((landYtd.byUseType?.industrial?.gfaWanSqm || 0) / Math.max(1, landYtd.plannedGfaWanSqm || 1) * 100).toFixed(1);
      const kpis = [
        { label: '全国2026YTD土拍收入', value: `${fmtNum(landYtd.revenueYi)}亿`, sub: `同比 ${fmtSigned(landYtd.revenueYoyPct, 1)} · 住宅占 ${resPct}%` },
        { label: '成交宗数与规划建面', value: `${fmtNum(landYtd.parcelsSold)}宗`, sub: `建面 ${fmtNum(landYtd.plannedGfaWanSqm)}万㎡ · 工业占 ${indGfaPct}%` },
        { label: '楼面均价与溢价率', value: `${fmtNum(landYtd.floorPriceYuan)}元/㎡`, sub: `溢价 ${landYtd.premiumRatePct}% · 流拍 ${landYtd.unsoldRatePct}%`, color: posCol },
        { label: '拿地主体结构', value: `央国${landYtd.buyerMix?.soePct}% / 民${landYtd.buyerMix?.privatePct}%`, sub: `地方城投托底降至 ${landYtd.buyerMix?.lgfvPct}%`, color: st.accent }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 全国近 3 年及 2026 YTD 分用地类型土拍收入（亿元）', '住宅 / 商业 / 办公 / 工业 / 其他');
      else y += 28;
      const chH = compact ? 185 : 225;
      if (!dryRun) y = drawCanvasLandStacked(ctx, st, padX, y, innerW, chH, nat.landAuction || []);
      else y += chH + 14;

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '02 11 重点城市 2026 YTD 土拍规模、收入与用地拆解榜', '按出让金降序');
      else y += 28;
      const sortedLand = cnCities.slice().sort((a, b) => (b.landAuction[3]?.revenueYi || 0) - (a.landAuction[3]?.revenueYi || 0));
      const showCities = compact ? sortedLand.slice(0, 7) : sortedLand;
      const cols = [
        { label: '城市', x: 14, w: 120, align: 'left' },
        { label: '26YTD收入(亿)', x: 140, w: 110, align: 'right' },
        { label: '同比%', x: 260, w: 75, align: 'right' },
        { label: '建面(万㎡)', x: 345, w: 95, align: 'right' },
        { label: '楼面价', x: 450, w: 90, align: 'right' },
        { label: '溢价率', x: 550, w: 75, align: 'right' },
        { label: '住宅%', x: 635, w: 70, align: 'right' },
        { label: '商办%', x: 715, w: 70, align: 'right' },
        { label: '工业%', x: 795, w: 70, align: 'right' },
        { label: '民企/城投', x: 875, w: innerW - 890, align: 'right' }
      ];
      const rows = showCities.map((c) => {
        const ytd = c.landAuction[3];
        const u = ytd.byUseType;
        const tR = Math.max(1, ytd.revenueYi);
        return [
          c.inYrd ? `${c.zh} · 江浙沪` : c.zh,
          { text: fmtNum(ytd.revenueYi), bold: true },
          { text: fmtSigned(ytd.revenueYoyPct, 1), color: ytd.revenueYoyPct >= 0 ? posCol : negCol },
          fmtNum(ytd.plannedGfaWanSqm),
          fmtNum(ytd.floorPriceYuan),
          { text: `${ytd.premiumRatePct.toFixed(1)}%`, color: ytd.premiumRatePct >= 12 ? posCol : st.ink },
          `${((u.residential.revenueYi / tR) * 100).toFixed(0)}%`,
          `${(((u.commercial.revenueYi + u.office.revenueYi) / tR) * 100).toFixed(0)}%`,
          `${((u.industrial.revenueYi / tR) * 100).toFixed(0)}%`,
          `${ytd.buyerMix.privatePct}% / ${ytd.buyerMix.lgfvPct}%`
        ];
      });
      y = dryRun ? y + 36 + rows.length * 29 + 14 : drawCanvasTable(ctx, st, padX, y, innerW, cols, rows, 29);
    }

    // Footer provenance
    if (!dryRun) {
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
      ctx.beginPath(); ctx.moveTo(padX, y + 6); ctx.lineTo(padX + innerW, y + 6); ctx.stroke();
      ctx.fillStyle = st.sub;
      ctx.font = '500 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(cfg.footerNote || 'DAVYLAB · FinHub 全球与中国房地产全景投研', padX, y + 26, innerW - 180);
      if (cfg.showWatermark) {
        ctx.textAlign = 'right';
        ctx.fillStyle = st.accent;
        ctx.font = 'bold 11.5px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText('FINHUB · REAL ESTATE LAB', padX + innerW, y + 26);
        ctx.textAlign = 'left';
      }
    }
    return y + 48;
  }

  function drawPosterCanvas(canvas, st) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cfg = reState.poster;
    const dpr = 2;

    if (!reState.globalBase || !reState.chinaBase) {
      const W = 1080, H = 640;
      canvas.width = W * dpr;
      canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = st.bg;
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = st.ink;
      ctx.font = 'bold 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('正在加载全球与中国房地产全景数据...', W / 2, H / 2);
      ctx.textAlign = 'left';
      ensureBaselineLoaded().then(() => {
        if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas();
      });
      return;
    }

    const W = cfg.format === 'long_2x' ? 1100 : 1080;
    const contentH = renderRealEstatePosterBody(ctx, st, W, true);
    let H = contentH;
    if (cfg.format === 'wechat_34') H = Math.max(1440, contentH);
    else if (cfg.format === 'square_11') H = Math.max(1080, contentH);

    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = st.bg;
    ctx.fillRect(0, 0, W, H);
    renderRealEstatePosterBody(ctx, st, W, false);
  }

  function renderPosterControls() {
    const panel = document.getElementById('poster-custom-panel');
    if (!panel) return;
    const zh = isZh();
    const cfg = reState.poster;
    const cities = reState.chinaBase?.cities || [];

    const topicBtns = Object.entries(POSTER_TOPICS).map(([k, m]) => `
      <button class="btn-mini" style="${cfg.topic === k ? 'background:var(--accent-cn,#B42318);color:#fff;font-weight:700;border-color:var(--accent-cn,#B42318);' : ''}" onclick="FinHubRealEstate.updatePosterField('topic','${k}',true)">${esc(zh ? m.zh : m.en)}</button>
    `).join('');

    const fmtBtns = [
      { id: 'long_2x',   lbl: zh ? '2×超清长图 (2200px)' : '2× Long (2200px)' },
      { id: 'wechat_34', lbl: zh ? '微信3:4 (1080×1440)' : 'WeChat 3:4' },
      { id: 'square_11', lbl: zh ? '社交方图 (1:1)' : 'Square 1:1' }
    ].map((f) => `
      <button class="btn-mini" style="${cfg.format === f.id ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstate.updatePosterField('format','${f.id}',true)">${esc(f.lbl)}</button>
    `).join('');

    const cityOpts = cities.map((c) => `<option value="${c.id}" ${cfg.focusCity === c.id ? 'selected' : ''}>${esc(zh ? c.zh : c.en)} (${esc(c.region)})</option>`).join('');

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
        <strong style="font-size:13px;">🏠 ${zh ? '房地产专题海报配置' : 'Real Estate Poster Studio'}</strong>
        <button class="btn-mini" onclick="FinHubRealEstate.resetPosterConfig()">${zh ? '恢复默认' : 'Reset'}</button>
      </div>

      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>${zh ? '1. 专题版式模板（6选1）' : '1. Topic Template'}</span></div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">${topicBtns}</div>
      </div>

      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>${zh ? '2. 输出画幅尺寸' : '2. Output Format'}</span></div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">${fmtBtns}</div>
      </div>

      ${cfg.topic === 'yrd_subdistricts' ? `
        <div class="poster-cfg-group">
          <div class="poster-cfg-title"><span>${zh ? '3. 细分板块焦点城市' : '3. Focus City'}</span></div>
          <select class="inp poster-field-inp" onchange="FinHubRealEstate.updatePosterField('focusCity', this.value, true)">${cityOpts}</select>
        </div>
      ` : ''}

      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>${zh ? '币种与显示开关' : 'Currency & Display'}</span></div>
        <div style="display:flex;gap:6px;margin-bottom:6px;">
          <button class="btn-mini" style="${reState.currency === 'CNY' ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstate.setCurrencyFromPoster('CNY')">¥ RMB</button>
          <button class="btn-mini" style="${reState.currency === 'USD' ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstate.setCurrencyFromPoster('USD')">$ USD</button>
        </div>
        <div class="poster-chk-grid">
          <label class="poster-chk-pill ${cfg.showTimestamp ? 'checked' : ''}">
            <input type="checkbox" ${cfg.showTimestamp ? 'checked' : ''} onchange="FinHubRealEstate.updatePosterField('showTimestamp', this.checked, true)" />
            <span>${zh ? '同步时间戳' : 'Timestamp'}</span>
          </label>
          <label class="poster-chk-pill ${cfg.showWatermark ? 'checked' : ''}">
            <input type="checkbox" ${cfg.showWatermark ? 'checked' : ''} onchange="FinHubRealEstate.updatePosterField('showWatermark', this.checked, true)" />
            <span>${zh ? '品牌角标' : 'Brand Tag'}</span>
          </label>
        </div>
      </div>

      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>${zh ? '标题与底部署名（留空自动匹配模板）' : 'Custom Title & Footer'}</span></div>
        <input type="text" class="inp poster-field-inp" placeholder="${esc(POSTER_TOPICS[cfg.topic]?.titleZh || '')}" value="${esc(cfg.customTitle)}" oninput="FinHubRealEstate.updatePosterField('customTitle', this.value, false)" />
        <input type="text" class="inp poster-field-inp" placeholder="${esc(POSTER_TOPICS[cfg.topic]?.subZh || '')}" value="${esc(cfg.customSubtitle)}" oninput="FinHubRealEstate.updatePosterField('customSubtitle', this.value, false)" />
        <input type="text" class="inp poster-field-inp" placeholder="${zh ? '底部署名' : 'Footer Note'}" value="${esc(cfg.footerNote)}" oninput="FinHubRealEstate.updatePosterField('footerNote', this.value, false)" />
      </div>
    `;
  }

  function updatePosterField(key, val, refreshControls) {
    reState.poster[key] = val;
    if (refreshControls) renderPosterControls();
    if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas();
  }

  function setCurrencyFromPoster(cur) {
    reState.currency = cur;
    render();
    renderPosterControls();
    if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas();
  }

  function resetPosterConfig() {
    reState.poster = {
      topic: 'overview',
      format: 'long_2x',
      focusCity: 'shanghai',
      customTitle: '',
      customSubtitle: '',
      footerNote: 'DAVYLAB · FinHub 全球与中国房地产全景投研（仅供参考，不构成投资建议）',
      showTimestamp: true,
      showWatermark: true
    };
    renderPosterControls();
    if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas();
  }

  function openPoster(explicitTopic) {
    if (explicitTopic && POSTER_TOPICS[explicitTopic]) {
      reState.poster.topic = explicitTopic;
    } else if (reState.scope === 'global') {
      reState.poster.topic = 'global_10y';
    } else if (reState.chinaTab === 'foreclosure') {
      reState.poster.topic = 'china_foreclosure';
    } else if (reState.chinaTab === 'land') {
      reState.poster.topic = 'china_land';
    } else if (reState.chinaTab === 'subdistricts') {
      reState.poster.topic = 'yrd_subdistricts';
      reState.poster.focusCity = reState.sdCity || 'shanghai';
    } else {
      reState.poster.topic = 'china_policy_prices';
    }
    ensureBaselineLoaded();
    if (typeof window.openPosterModal === 'function') {
      window.openPosterModal('realestate_full');
    }
  }

  // Composite Poster Hub chapter block renderer (Block #15: real_estate)
  function drawHubBlock(ctx, st, numStr, padX, innerW, y, lineCol, subtleBg, draw, renderChapterHeader) {
    const bh = 296;
    if (!draw) return bh;

    ctx.fillStyle = st.card;
    ctx.fillRect(padX, y, innerW, bh);
    ctx.strokeStyle = lineCol;
    ctx.lineWidth = 1;
    ctx.strokeRect(padX, y, innerW, bh);

    const hh = typeof renderChapterHeader === 'function'
      ? renderChapterHeader(ctx, st, numStr, '全球与中国房地产全景（20国 × 11重点城 × 江浙沪）', 'BIS / FRED / 国家统计局 / 法拍与土拍 (2026 YTD)', padX + 16, innerW - 32, y + 14, lineCol)
      : 28;
    const cy = y + 14 + hh + 6;

    if (!reState.globalBase || !reState.chinaBase) {
      ctx.fillStyle = st.sub;
      ctx.font = '500 12.5px sans-serif';
      ctx.fillText('正在加载全球与中国房地产基准数据...', padX + 18, cy + 28);
      ensureBaselineLoaded().then(() => {
        if (typeof window.renderPosterHubCanvas === 'function') window.renderPosterHubCanvas();
      });
      return bh;
    }

    const countries = getMergedCountries();
    const cnCities = getMergedChinaCities();
    const nat = reState.chinaBase.national;
    const lpr = getLiveLpr5y();
    const avg10y = countries.reduce((s, c) => s + (c.real10y[10] - 100), 0) / Math.max(1, countries.length);
    const fcNat = nat.foreclosure5y;
    const landYtd = nat.landAuction[3];
    const dark = isDarkPalette(st);
    const posCol = dark ? '#34D399' : '#15803D';
    const negCol = dark ? '#F87171' : '#DC2626';

    // 4 compact KPIs
    const kpiW = (innerW - 32 - 30) / 4;
    const kpis = [
      { l: '全球20国10年实际均值', v: fmtSigned(avg10y, 1), c: posCol },
      { l: '中国5年期 LPR', v: `${lpr.value.toFixed(2)}%`, c: st.accent },
      { l: '全国26YTD法拍挂拍', v: `${fmtNum(fcNat.listedSetsWan[5], 1)}万套`, c: negCol },
      { l: '全国26YTD土拍收入', v: `${(landYtd.revenueYi / 10000).toFixed(2)}万亿`, c: st.ink }
    ];
    kpis.forEach((k, i) => {
      const kx = padX + 16 + i * (kpiW + 10);
      ctx.fillStyle = subtleBg;
      ctx.fillRect(kx, cy, kpiW, 48);
      ctx.fillStyle = st.sub;
      ctx.font = '600 10.5px sans-serif';
      ctx.fillText(k.l, kx + 10, cy + 17, kpiW - 18);
      ctx.fillStyle = k.c;
      ctx.font = 'bold 17px monospace';
      ctx.fillText(k.v, kx + 10, cy + 39, kpiW - 18);
    });

    // Bottom split: Left = Global 5 Key Economies 10Y Real; Right = China YRD + Tier-1 Resale & Land
    const splitY = cy + 60;
    const colW = (innerW - 44) / 2;

    ctx.fillStyle = st.sub;
    ctx.font = 'bold 11px sans-serif';
    ctx.fillText('全球核心6国 · 近10年实际涨幅与按揭利率', padX + 16, splitY + 12);
    ctx.fillText('中国一线及江浙沪核心城 · 二手均价 / 回撤 / 土拍', padX + 28 + colW, splitY + 12);

    const gSample = ['US', 'JP', 'SG', 'DE', 'HK', 'CN'].map((cd) => countries.find((x) => x.code === cd)).filter(Boolean);
    gSample.forEach((c, i) => {
      const ry = splitY + 34 + i * 24;
      const r10 = c.real10y[10] - 100;
      ctx.fillStyle = st.ink; ctx.font = 'bold 11.5px sans-serif';
      ctx.fillText(c.zh, padX + 16, ry);
      ctx.fillStyle = r10 >= 0 ? posCol : negCol; ctx.font = 'bold 11.5px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`10Y实际 ${fmtSigned(r10, 1)}`, padX + 16 + colW * 0.56, ry);
      ctx.fillStyle = st.sub; ctx.font = '11px monospace';
      ctx.fillText(`按揭 ${c.financeAndTax.mortgageRatePct.toFixed(2)}% | 利差 ${fmtSigned(c.valuation.yieldSpreadPct, 1)}`, padX + 16 + colW, ry);
      ctx.textAlign = 'left';
    });

    const cnSample = ['shanghai', 'beijing', 'shenzhen', 'hangzhou', 'suzhou', 'chengdu'].map((id) => cnCities.find((x) => x.id === id)).filter(Boolean);
    cnSample.forEach((c, i) => {
      const ry = splitY + 34 + i * 24;
      const rx = padX + 28 + colW;
      ctx.fillStyle = st.ink; ctx.font = 'bold 11.5px sans-serif';
      ctx.fillText(c.zh, rx, ry);
      ctx.fillStyle = st.ink; ctx.font = 'bold 11.5px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(`¥${fmtNum(c.price5y.currentResale)}`, rx + colW * 0.45, ry);
      ctx.fillStyle = negCol; ctx.font = '11px monospace';
      ctx.fillText(`${c.price5y.drawdownPct}%`, rx + colW * 0.67, ry);
      ctx.fillStyle = st.sub;
      ctx.fillText(`土拍${c.landAuction[3].revenueYi}亿`, rx + colW, ry);
      ctx.textAlign = 'left';
    });

    return bh;
  }

  function getPosterFilenameSlug() {
    const cfg = reState.poster;
    return `REAL-ESTATE-${String(cfg.topic || 'overview').toUpperCase()}-${String(cfg.format || 'long_2x').toUpperCase()}`;
  }

  function init() {
    if (!reState.initialized) {
      reState.initialized = true;
      ensureBaselineLoaded();
      refreshLive(false);
    } else {
      render();
    }
  }

  window.FinHubRealEstate = {
    init,
    render,
    setState,
    applyPreset,
    toggleCountry,
    refreshLive,
    openPoster,
    drawPosterCanvas,
    renderPosterControls,
    updatePosterField,
    setCurrencyFromPoster,
    resetPosterConfig,
    drawHubBlock,
    getPosterFilenameSlug,
    getState: () => reState
  };
})();
