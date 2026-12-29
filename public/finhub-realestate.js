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
    usBase: null,
    cityMaps: null,
    liveData: null,
    scope: 'global',           // 'global' | 'us' | 'china'
    currency: 'CNY',           // 'CNY' | 'USD'
    globalTab: 'trend10y',     // 'trend10y' | 'structure' | 'cities'
    usTab: 'model',            // 'model' | 'cn_us_stage' | 'cities_outlook'
    usStageMode: 'nominal',    // 'nominal' | 'real' | 'peak_clearing'
    usSelectedMetros: ['la', 'miami', 'sf', 'seattle', 'nyc', 'austin', 'chicago', 'detroit'],
    globalMetric: 'real',      // 'real' | 'nominal'
    globalPreset: 'major',
    selectedCountries: ['US', 'CN', 'JP', 'GB', 'DE', 'FR'],
    citySort: 'corePriceUsdSqm',
    chinaTab: 'policy',        // 'policy' | 'fundamentals' | 'jpcompare' | 'prices' | 'subdistricts' | 'rankings' | 'foreclosure' | 'land'
    policyRegion: 'all',       // 'all' | 'tier1' | 'yrd' | 'other'
    fundScope: 'national',     // 'national' | 'yrd' | 'compare' | cityId
    fundMetric: 'indexed',     // 'indexed' | 'newStarts' | 'reInvestment' | 'salesValue' | 'salesArea'
    fundCompareCities: ['shanghai', 'beijing', 'hangzhou', 'chengdu', 'shenzhen', 'guangzhou'],
    fundSort: 'salesValue',    // 'salesValue' | 'salesArea' | 'reInvestment' | 'newStarts' | 'startsToSales'
    jpChartMode: 'aligned',    // 'aligned' | 'history'
    rankCity: 'shanghai',      // 'national' | cityId (32 cities)
    rankView: 'both',          // 'both' | 'projects' | 'developers'
    rankProjSort: 'salesYi',   // 'salesYi' | 'areaWanSqm' | 'avgPriceYuan'
    rankRegion: 'all',         // 'all' | 'tier1' | 'yrd' | 'gba' | 'central_sw' | 'north_nw' | 'coastal_hn'
    rankSearch: '',            // instant search query for 32-city champions table
    priceFocus: 'yrd',         // 'yrd' | 'national' | cityId
    priceMode: 'absolute',     // 'absolute' | 'index2016'
    sdMode: 'city',            // 'city' | 'cross'
    sdCity: 'shanghai',
    sdTag: 'all',
    mapCity: 'suzhou',
    mapColorMode: 'price',     // 'price' | 'yoy'
    mapSelectedAdcode: '',
    foreclosureFocus: 'national', // 'national' | 'yrd' | cityId
    landFocus: 'national',        // 'national' | 'yrd' | cityId
    landMetric: 'revenueYi',      // 'revenueYi' | 'gfaWanSqm' | 'parcels'
    poster: {
      topic: 'overview',          // 'overview' | 'china_city_price_map' | 'global_10y' | 'china_policy_prices' | 'yrd_subdistricts' | 'china_foreclosure' | 'china_land'
      format: 'long_2x',          // 'long_2x' | 'wechat_34' | 'square_11'
      focusCity: 'suzhou',
      mapColorMode: 'price',
      showQr: false,
      customTitle: '',
      customSubtitle: '',
      footerNote: '',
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

  function getDynamicTimeline(baseYears) {
    const liveDate = reState.liveData?.latestReportPeriod
      || reState.liveData?.chinaLive?.nbsInvest?.reportDate
      || reState.liveData?.chinaLive?.nbs70City?.latestMonth
      || null;
    if (window.FinHubRealEstateTrends && typeof window.FinHubRealEstateTrends.resolveDynamicTimeline === 'function') {
      return window.FinHubRealEstateTrends.resolveDynamicTimeline(baseYears, liveDate);
    }
    const yrs = Array.isArray(baseYears) && baseYears.length
      ? baseYears.slice()
      : ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
    return {
      startYear: 2016,
      endYear: 2026,
      latestLabel: yrs[yrs.length - 1],
      latestPeriodStr: liveDate || yrs[yrs.length - 1],
      years: yrs,
      isAutoExtended: false
    };
  }

  function alignSeriesDynamic(values, years, liveByYear = null) {
    if (window.FinHubRealEstateTrends && typeof window.FinHubRealEstateTrends.alignSeriesToTimeline === 'function') {
      return window.FinHubRealEstateTrends.alignSeriesToTimeline(values, years, liveByYear);
    }
    return Array.isArray(values) ? values.slice() : [];
  }

  function getPosterSourceProvenance(zh = true) {
    const live = reState.liveData;
    const isLive = Boolean(live && live.liveFeedCount > 0);
    const updatedAt = live?.updatedAt || reState.chinaBase?.meta?.updatedAt || '2026-12';
    const liveTags = [];
    if (live?.sourcesStatus?.chinaNbs70 === 'live') liveTags.push('统计局70城(LIVE)');
    if (live?.sourcesStatus?.chinaNbsInvest === 'live') liveTags.push('统计局开发/销售(LIVE)');
    if (live?.sourcesStatus?.chinaLpr === 'live') liveTags.push('央行LPR(LIVE)');
    if (live?.sourcesStatus?.bisFred === 'live') liveTags.push('BIS/FRED(LIVE)');
    if (zh) {
      const livePart = liveTags.length ? `LIVE：${liveTags.join('/')}` : '官方实采+基准';
      return {
        isLive,
        updatedAt,
        summary: `${livePart} · 统计局/央行/财政部/自然资源部/BIS/FRED/阿里法拍/CRIC（2016起→自动更新）`
      };
    }
    return {
      isLive,
      updatedAt,
      summary: `${isLive ? 'Live API (/api/real-estate) + ' : ''}NBS 70-City / MOF / MNR / BIS / FRED / CRIC (2016 Fixed Base → Rolling Current)`
    };
  }

  function getMergedChinaCities() {
    const base = reState.chinaBase?.cities || [];
    const live70 = reState.liveData?.chinaLive?.nbs70City?.cities || {};
    const tl = getDynamicTimeline(reState.chinaBase?.meta?.priceYears);
    return base.map((city) => {
      const l = live70[city.id];
      const price5y = {
        ...city.price5y,
        years: tl.years,
        newPrice: alignSeriesDynamic(city.price5y?.newPrice, tl.years),
        resalePrice: alignSeriesDynamic(city.price5y?.resalePrice, tl.years)
      };
      let isLiveNbs = false;
      let nbsMonth = null;
      if (l) {
        if (l.newYoyPct != null) price5y.nbs70NewYoyPct = l.newYoyPct;
        if (l.resaleYoyPct != null) price5y.nbs70ResaleYoyPct = l.resaleYoyPct;
        if (tl.isAutoExtended && price5y.resalePrice.length >= 2) {
          const last = price5y.resalePrice.length - 1;
          if (l.resaleYoyPct != null) {
            price5y.resalePrice[last] = Math.round(price5y.resalePrice[last - 1] * (1 + l.resaleYoyPct / 100));
            price5y.currentResale = price5y.resalePrice[last];
          }
          if (l.newYoyPct != null) {
            price5y.newPrice[last] = Math.round(price5y.newPrice[last - 1] * (1 + l.newYoyPct / 100));
            price5y.currentNew = price5y.newPrice[last];
          }
        }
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
    const tl = getDynamicTimeline(reState.chinaBase?.meta?.foreclosureYears);
    const years = tl.years;
    const listedSets = years.map((_, i) => yrd.reduce((s, c) => {
      const arr = alignSeriesDynamic(c.foreclosure5y?.listedSets, years);
      return s + (arr[i] || 0);
    }, 0));
    const soldSets = years.map((_, i) => yrd.reduce((s, c) => {
      const arr = alignSeriesDynamic(c.foreclosure5y?.soldSets, years);
      return s + (arr[i] || 0);
    }, 0));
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

  function getLatestLand(landList) {
    if (!Array.isArray(landList) || !landList.length) return {};
    return landList[landList.length - 1] || {};
  }

  function aggregateYrdLandAuction(cities) {
    const yrd = cities.filter((c) => c.inYrd);
    const periods = reState.chinaBase?.meta?.landPeriods || ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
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

  function getMergedNationalFundamentals() {
    const base = reState.chinaBase?.national?.fundamentals10y;
    if (!base) return null;
    const tl = getDynamicTimeline(base.years || reState.chinaBase?.meta?.fundamentalsYears);
    const live = reState.liveData?.chinaLive?.nbsInvest;
    const byYr = (field) => {
      if (!live?.annualByYear) return null;
      const map = {};
      for (const [yr, row] of Object.entries(live.annualByYear)) {
        if (Number.isFinite(row?.[field])) map[Number(yr)] = row[field];
      }
      return map;
    };
    const out = {
      years: tl.years.slice(),
      newStartsYiSqm: alignSeriesDynamic(base.newStartsYiSqm, tl.years, byYr('newStartsYiSqm')),
      reInvestmentWanYi: alignSeriesDynamic(base.reInvestmentWanYi, tl.years, byYr('reInvestmentWanYi')),
      salesValueWanYi: alignSeriesDynamic(base.salesValueWanYi, tl.years, byYr('salesValueWanYi')),
      salesAreaYiSqm: alignSeriesDynamic(base.salesAreaYiSqm, tl.years, byYr('salesAreaYiSqm')),
      ytdYoyPct: { ...(base.ytdYoyPct || {}) },
      isLive: false,
      liveMonth: null,
      timelineMeta: tl
    };
    if (live) {
      const lastIdx = out.years.length - 1;
      if (lastIdx >= 0) {
        if (Number.isFinite(live.newStartsYiSqm)) out.newStartsYiSqm[lastIdx] = live.newStartsYiSqm;
        if (Number.isFinite(live.reInvestmentWanYi)) out.reInvestmentWanYi[lastIdx] = live.reInvestmentWanYi;
        if (Number.isFinite(live.salesValueWanYi)) out.salesValueWanYi[lastIdx] = live.salesValueWanYi;
        if (Number.isFinite(live.salesAreaYiSqm)) out.salesAreaYiSqm[lastIdx] = live.salesAreaYiSqm;
      }
      if (Number.isFinite(live.newStartsYoyPct)) out.ytdYoyPct.newStarts = live.newStartsYoyPct;
      if (Number.isFinite(live.reInvestmentYoyPct)) out.ytdYoyPct.reInvestment = live.reInvestmentYoyPct;
      if (Number.isFinite(live.salesValueYoyPct)) out.ytdYoyPct.salesValue = live.salesValueYoyPct;
      if (Number.isFinite(live.salesAreaYoyPct)) out.ytdYoyPct.salesArea = live.salesAreaYoyPct;
      out.isLive = true;
      out.liveMonth = live.reportDate || null;
    }
    return out;
  }

  function getMergedNationalTop10Developers() {
    const baseList = (reState.chinaBase?.national?.top10Developers || []).map((d) => ({
      ...d,
      sourceType: 'benchmark'
    }));
    const natFund = getMergedNationalFundamentals();
    const lastIdx = (natFund?.salesValueWanYi?.length || 1) - 1;
    const natSalesYiFromFund = Math.round((Number(natFund?.salesValueWanYi?.[lastIdx]) || 8.02) * 10000);
    const liveOverlay = reState.liveData?.chinaLive?.top10Developers || null;
    const nationalSalesYi = Number(liveOverlay?.nationalSalesYi) > 0
      ? Math.round(Number(liveOverlay.nationalSalesYi))
      : natSalesYiFromFund;

    const byNameBase = new Map(baseList.map((d) => [d.name, d]));
    let merged = [];
    let mode = 'benchmark';
    let liveFilingCount = 0;

    if (liveOverlay && liveOverlay.mode === 'override' && Array.isArray(liveOverlay.items) && liveOverlay.items.length) {
      mode = 'override';
      merged = liveOverlay.items.map((ov) => {
        const b = byNameBase.get(ov.name) || {};
        const salesYi = Number(ov.salesYi) || Number(b.salesYi) || 0;
        const share = Number.isFinite(Number(ov.marketSharePct))
          ? Number(ov.marketSharePct)
          : Number(((salesYi / Math.max(1, nationalSalesYi)) * 100).toFixed(2));
        return {
          ...b,
          ...ov,
          salesYi,
          equitySalesYi: Number(ov.equitySalesYi) || Number(b.equitySalesYi) || Math.round(salesYi * 0.72),
          areaWanSqm: ov.areaWanSqm != null ? Number(ov.areaWanSqm) : (b.areaWanSqm ?? null),
          marketSharePct: share,
          repProjects: ov.repProjects || b.repProjects || '—',
          sourceType: 'kv_override'
        };
      });
      liveFilingCount = merged.length;
    } else if (liveOverlay && Array.isArray(liveOverlay.items) && liveOverlay.items.length) {
      const liveByName = new Map(liveOverlay.items.map((x) => [x.name, x]));
      merged = baseList.map((b) => {
        const lv = liveByName.get(b.name);
        if (!lv) {
          const share = (natFund?.isLive || liveOverlay.nationalSalesYi)
            ? Number(((Number(b.salesYi || 0) / Math.max(1, nationalSalesYi)) * 100).toFixed(2))
            : Number(b.marketSharePct || 0);
          return { ...b, marketSharePct: share, sourceType: 'benchmark' };
        }
        liveFilingCount++;
        const salesYi = Number(lv.salesYi) || Number(b.salesYi) || 0;
        const share = Number.isFinite(Number(lv.marketSharePct))
          ? Number(lv.marketSharePct)
          : Number(((salesYi / Math.max(1, nationalSalesYi)) * 100).toFixed(2));
        return {
          ...b,
          salesYi,
          equitySalesYi: Number(lv.equitySalesYi) || Number(b.equitySalesYi) || Math.round(salesYi * 0.72),
          equityEstimated: !!lv.equityEstimated,
          areaWanSqm: lv.areaWanSqm != null ? Number(lv.areaWanSqm) : b.areaWanSqm,
          marketSharePct: share,
          sourceType: 'live_filing',
          noticeDate: lv.noticeDate || null,
          noticeTitle: lv.noticeTitle || null,
          periodLabel: lv.periodLabel || null,
          scopeNote: lv.scopeNote || null
        };
      });
      mode = liveFilingCount >= 6 ? 'live' : 'partial';
    } else {
      merged = baseList.map((b) => {
        const share = natFund?.isLive
          ? Number(((Number(b.salesYi || 0) / Math.max(1, nationalSalesYi)) * 100).toFixed(2))
          : Number(b.marketSharePct || 0);
        return { ...b, marketSharePct: share, sourceType: 'benchmark' };
      });
      mode = natFund?.isLive ? 'nbs_calibrated' : 'benchmark';
    }

    merged.sort((a, b) => (Number(b.salesYi) || 0) - (Number(a.salesYi) || 0));
    const items = merged.slice(0, 10).map((d, idx) => ({ ...d, rank: idx + 1 }));

    const periodLabel = liveOverlay?.periodLabel
      || (natFund?.liveMonth ? `2026 YTD (联动统计局 ${natFund.liveMonth})` : '2026年1–11月');
    const updatedAt = liveOverlay?.updatedAt || reState.liveData?.updatedAt || reState.chinaBase?.meta?.updatedAt || '2026-11';
    const sourceLabel = liveOverlay?.sourceLabel
      || (mode === 'nbs_calibrated'
        ? '国家统计局全国总盘实时联动市占率 · CRIC/中指基准快照'
        : '克而瑞 CRIC / 中指研究院 2026 YTD 全口径与权益基准');

    return {
      items,
      mode,
      periodLabel,
      updatedAt,
      sourceLabel,
      liveFilingCount,
      totalTracked: items.length,
      nationalSalesYi,
      isLive: mode === 'live' || mode === 'partial' || mode === 'override' || mode === 'nbs_calibrated'
    };
  }

  function csvCell(v) {
    const s = String(v == null ? '' : v).replace(/\r?\n/g, ' ');
    return /[",]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  }

  function triggerCsvDownload(filename, rows) {
    const csv = '\uFEFF' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportDataCsv(scope = 'national') {
    if (!reState.chinaBase) {
      ensureBaselineLoaded();
      return;
    }
    const cities = getMergedChinaCities();
    const nat = reState.chinaBase?.national || {};
    const allRankCities = getAllRankingCities(cities);
    const dateTag = new Date().toISOString().slice(0, 10);

    if (scope === 'national') {
      const natDevsMeta = getMergedNationalTop10Developers();
      const natFund = getMergedNationalFundamentals();
      const fcNat = nat.foreclosure5y || {};
      const landList = nat.landAuction || [];
      const rows = [
        ['FinHub 中国房地产全国全景数据导出', `导出日期: ${dateTag}`, `房企统计期: ${natDevsMeta.periodLabel}`, `更新时间: ${natDevsMeta.updatedAt}`, `数据口径: ${natDevsMeta.sourceLabel}`],
        [],
        ['【一、全国房企商品房销售 Top 10（全口径/权益基准）】'],
        ['排名', '开发商', '英文名', '企业属性', '全口径销售(亿元)', '权益销售(亿元)', '销售面积(万㎡)', '全国市占率(%)', '数据来源口径', '公告日期', '代表热销项目']
      ];
      for (const d of natDevsMeta.items) {
        const srcText = d.sourceType === 'live_filing'
          ? (d.scopeNote ? `公告实采(${d.scopeNote})` : '公告实采')
          : (d.sourceType === 'kv_override' ? 'KV最新校正' : '基准快照');
        rows.push([
          d.rank, d.name, d.en || '', d.ownership, d.salesYi, d.equitySalesYi,
          d.areaWanSqm ?? '', Number(d.marketSharePct || 0).toFixed(2),
          srcText, d.noticeDate || '', d.repProjects || ''
        ]);
      }

      rows.push([], [`【二、全国 ${allRankCities.length} 重点城市 2026 YTD 单盘销售状元巡礼】`], [
        '城市', '区域板块', '城市能级', '状元项目', '定位标签', '所在板块', '操盘开发商', '销售额(亿元)', '销售面积(万㎡)', '成交均价(元/㎡)'
      ]);
      for (const c of allRankCities) {
        const p1 = (c.top10Projects || [])[0];
        if (!p1) continue;
        rows.push([c.zh, c.cluster || c.region, c.tier || '', p1.name, p1.tierTag, p1.district, p1.developer, p1.salesYi, p1.areaWanSqm, p1.avgPriceYuan]);
      }

      rows.push([], ['【三、全国房地产近 10 年核心基本面（2016–2026 YTD）】'], [
        '年份/周期', '全国新开工面积(亿㎡)', '全国开发投资额(万亿)', '全国商品房销售额(万亿)', '全国商品房销售面积(亿㎡)', '全国土拍收入(亿元)', '全国土拍溢价率(%)'
      ]);
      const years = natFund?.years || [];
      for (let i = 0; i < years.length; i++) {
        const landRow = landList[i] || {};
        rows.push([
          years[i],
          natFund?.newStartsYiSqm?.[i] ?? '',
          natFund?.reInvestmentWanYi?.[i] ?? '',
          natFund?.salesValueWanYi?.[i] ?? '',
          natFund?.salesAreaYiSqm?.[i] ?? '',
          landRow.revenueYi ?? '',
          landRow.premiumRatePct ?? ''
        ]);
      }

      if (Array.isArray(fcNat.years) && fcNat.years.length) {
        rows.push([], ['【四、全国法拍房近 5 年走势（2021–2026 YTD）】'], ['年份/周期', '挂拍量(万套)', '成交量(万套)', '挂拍同比(%)']);
        for (let i = 0; i < fcNat.years.length; i++) {
          rows.push([fcNat.years[i], fcNat.listedSetsWan?.[i] ?? '', fcNat.soldSetsWan?.[i] ?? '', fcNat.yoyListedPct?.[i] ?? '']);
        }
      }

      triggerCsvDownload(`finhub-china-national-realestate-${dateTag}.csv`, rows);
      if (window.__finhubBridge?.showToast) {
        window.__finhubBridge.showToast(isZh() ? `已导出中国房地产全国全景数据（含${allRankCities.length}城状元盘 CSV）` : `Exported China national real estate CSV (${allRankCities.length} cities)`);
      }
      return;
    }

    const cityObj = allRankCities.find((c) => c.id === scope) || allRankCities[0];
    if (!cityObj) return;
    const rows = [
      [`FinHub ${cityObj.zh}房地产双Top10与基本面数据导出`, `导出日期: ${dateTag}`, `区域: ${cityObj.cluster || cityObj.region}`],
      [],
      [`【一、${cityObj.zh} 2026 YTD 热销项目 Top 10】`],
      ['排名', '项目案名', '定位标签', '板块', '开发商', '销售额(亿元)', '面积(万㎡)', '均价(元/㎡)']
    ];
    for (const p of (cityObj.top10Projects || [])) {
      rows.push([p.rank, p.name, p.tierTag, p.district, p.developer, p.salesYi, p.areaWanSqm, p.avgPriceYuan]);
    }
    rows.push([], [`【二、${cityObj.zh} 2026 YTD 房企销售 Top 10】`], [
      '排名', '开发商', '属性', '全口径销售(亿元)', '权益销售(亿元)', '面积(万㎡)', '市占率(%)', '代表项目'
    ]);
    for (const d of (cityObj.top10Developers || [])) {
      rows.push([d.rank, d.name, d.ownership, d.salesYi, d.equitySalesYi, d.areaWanSqm, d.marketSharePct, d.repProjects || '']);
    }
    triggerCsvDownload(`finhub-china-${cityObj.id}-realestate-${dateTag}.csv`, rows);
    if (window.__finhubBridge?.showToast) {
      window.__finhubBridge.showToast(isZh() ? `已导出${cityObj.zh}房地产榜单数据（CSV）` : `Exported ${cityObj.en} real estate CSV`);
    }
  }

  const RANK_REGION_FILTERS = [
    { id: 'all',        zh: '全部',        en: 'All' },
    { id: 'tier1',      zh: '一线',        en: 'Tier-1' },
    { id: 'yrd',        zh: '长三角',      en: 'YRD' },
    { id: 'gba',        zh: '大湾区',      en: 'GBA' },
    { id: 'central_sw', zh: '华中/成渝',   en: 'Central/SW' },
    { id: 'north_nw',   zh: '京津/山东/东北/西北', en: 'North/NE/NW' },
    { id: 'coastal_hn', zh: '海西/海南',   en: 'Fujian/Hainan' }
  ];

  function classifyRankBucket(c) {
    if (['beijing', 'shanghai', 'guangzhou', 'shenzhen'].includes(c.id)) return 'tier1';
    if (c.inYrd || c.region === '江浙沪' || c.cluster === '长三角') return 'yrd';
    if (c.region === '大湾区' || c.cluster === '粤港澳大湾区') return 'gba';
    if (['wuhan', 'changsha', 'zhengzhou', 'chengdu', 'chongqing', 'kunming'].includes(c.id)) return 'central_sw';
    if (['xiamen', 'fuzhou', 'haikou', 'sanya'].includes(c.id)) return 'coastal_hn';
    return 'north_nw';
  }

  function matchesRankRegionFilter(c, filterId) {
    if (!filterId || filterId === 'all') return true;
    if (filterId === 'tier1') return ['beijing', 'shanghai', 'guangzhou', 'shenzhen'].includes(c.id);
    if (filterId === 'yrd') return !!(c.inYrd || c.region === '江浙沪' || c.cluster === '长三角');
    if (filterId === 'gba') return c.region === '大湾区' || c.cluster === '粤港澳大湾区';
    if (filterId === 'central_sw') return ['wuhan', 'changsha', 'zhengzhou', 'chengdu', 'chongqing', 'kunming'].includes(c.id);
    if (filterId === 'coastal_hn') return ['xiamen', 'fuzhou', 'haikou', 'sanya'].includes(c.id);
    if (filterId === 'north_nw') return ['beijing', 'tianjin', 'qingdao', 'jinan', 'shenyang', 'dalian', 'xian'].includes(c.id);
    return true;
  }

  function getAllRankingCities(mergedCities) {
    const base11 = (mergedCities || getMergedChinaCities()).map((c) => {
      const f = c.fundamentals10y || {};
      const lastIdx = Math.max(0, (f.salesValueYi?.length || 1) - 1);
      const cluster = ['beijing', 'shanghai', 'guangzhou', 'shenzhen'].includes(c.id)
        ? (c.inYrd ? '长三角' : (c.region === '大湾区' ? '粤港澳大湾区' : '京津冀'))
        : (c.inYrd ? '长三角' : (c.region === '成渝' ? '成渝/西南' : (c.region === '胶东' ? '山东半岛' : c.region)));
      return {
        ...c,
        cluster,
        tier: ['beijing', 'shanghai', 'guangzhou', 'shenzhen'].includes(c.id) ? '一线' : '新一线',
        salesValueYi: Number(f.salesValueYi?.[lastIdx]) || 1,
        salesAreaWanSqm: Number(f.salesAreaWanSqm?.[lastIdx]) || 0,
        salesYoyPct: f.ytdYoyPct?.salesValue ?? 0,
        isFullCity: true
      };
    });
    const extra21 = (reState.chinaBase?.national?.extraRankingCities || []).map((c) => ({
      ...c,
      isFullCity: false
    }));
    return [...base11, ...extra21];
  }

  let isRankSearchComposing = false;

  function onRankSearchCompStart() {
    isRankSearchComposing = true;
  }

  function onRankSearchCompEnd(val) {
    isRankSearchComposing = false;
    setRankSearch(val, null, true);
  }

  function setRankSearch(val, evt, force) {
    if (!force && (isRankSearchComposing || (evt && evt.isComposing))) return;
    const prev = document.getElementById('fhre-rank-search');
    const pos = prev && typeof prev.selectionStart === 'number' ? prev.selectionStart : null;
    reState.rankSearch = String(val || '');
    render();
    try {
      const inp = document.getElementById('fhre-rank-search');
      if (inp) {
        try { inp.focus({ preventScroll: true }); } catch (_) { inp.focus(); }
        const len = inp.value.length;
        const p = pos !== null ? Math.min(pos, len) : len;
        if (typeof inp.setSelectionRange === 'function') inp.setSelectionRange(p, p);
      }
    } catch (_) {}
  }

  function aggregateYrdFundamentals(cities) {
    const yrd = cities.filter((c) => c.inYrd && c.fundamentals10y);
    const years = reState.chinaBase?.meta?.fundamentalsYears || ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
    const sumArr = (field) => years.map((_, i) => Number(yrd.reduce((s, c) => s + (Number(c.fundamentals10y?.[field]?.[i]) || 0), 0).toFixed(1)));
    const newStartsWanSqm = sumArr('newStartsWanSqm');
    const reInvestmentYi = sumArr('reInvestmentYi');
    const salesValueYi = sumArr('salesValueYi');
    const salesAreaWanSqm = sumArr('salesAreaWanSqm');
    const lastIdx = years.length - 1;
    const weightedYoy = (yoyKey, weightField) => {
      let wSum = 0;
      let vSum = 0;
      for (const c of yrd) {
        const w = Number(c.fundamentals10y?.[weightField]?.[lastIdx]) || 0;
        const yv = Number(c.fundamentals10y?.ytdYoyPct?.[yoyKey]);
        if (w > 0 && Number.isFinite(yv)) {
          wSum += w;
          vSum += w * yv;
        }
      }
      return wSum > 0 ? Number((vSum / wSum).toFixed(1)) : 0;
    };
    return {
      years,
      newStartsWanSqm,
      reInvestmentYi,
      salesValueYi,
      salesAreaWanSqm,
      ytdYoyPct: {
        newStarts: weightedYoy('newStarts', 'newStartsWanSqm'),
        reInvestment: weightedYoy('reInvestment', 'reInvestmentYi'),
        salesValue: weightedYoy('salesValue', 'salesValueYi'),
        salesArea: weightedYoy('salesArea', 'salesAreaWanSqm')
      }
    };
  }

  function calcPeakStats(arr, years) {
    if (!Array.isArray(arr) || !arr.length) return { latest: 0, peak: 0, peakYear: '—', vsPeakPct: 0 };
    let peak = -Infinity;
    let peakIdx = 0;
    arr.forEach((v, i) => {
      const n = Number(v);
      if (Number.isFinite(n) && n > peak) {
        peak = n;
        peakIdx = i;
      }
    });
    const latest = Number(arr[arr.length - 1]) || 0;
    const safePeak = peak > 0 ? peak : 1;
    return {
      latest,
      peak: Number.isFinite(peak) ? peak : 0,
      peakYear: (years && years[peakIdx]) || '—',
      vsPeakPct: Number((((latest - safePeak) / safePeak) * 100).toFixed(1))
    };
  }

  function calcOwnershipMix(devs) {
    const list = Array.isArray(devs) ? devs : [];
    const totals = { soe: 0, local: 0, mixed: 0, private: 0 };
    const counts = { soe: 0, local: 0, mixed: 0, private: 0 };
    let totalYi = 0;
    let cr10Pct = 0;
    for (const d of list) {
      const val = Number(d.salesYi) || 0;
      totalYi += val;
      cr10Pct += Number(d.marketSharePct) || 0;
      const o = String(d.ownership || '');
      if (o.includes('央企')) { totals.soe += val; counts.soe++; }
      else if (o.includes('国企')) { totals.local += val; counts.local++; }
      else if (o.includes('混合')) { totals.mixed += val; counts.mixed++; }
      else { totals.private += val; counts.private++; }
    }
    const denom = Math.max(1, totalYi);
    return {
      totalYi: Number(totalYi.toFixed(1)),
      cr10Pct: Number(cr10Pct.toFixed(1)),
      counts,
      soePct: Number(((totals.soe / denom) * 100).toFixed(1)),
      localPct: Number(((totals.local / denom) * 100).toFixed(1)),
      mixedPct: Number(((totals.mixed / denom) * 100).toFixed(1)),
      privatePct: Number(((totals.private / denom) * 100).toFixed(1))
    };
  }

  function ownershipBadgeClass(ownership) {
    const s = String(ownership || '');
    if (s.includes('央企')) return 'soe';
    if (s.includes('国企')) return 'local';
    if (s.includes('混合')) return 'mixed';
    return 'private';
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
    const xStep = labels.length > 16 ? 2 : 1;
    labels.forEach((lbl, i) => {
      if (xStep > 1 && i % xStep === 1 && i !== labels.length - 1) return;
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
    const minLblY = pad.top + 8;
    const maxLblY = H - pad.bottom - 4;
    for (let i = 1; i < endLabels.length; i++) {
      if (endLabels[i].y - endLabels[i - 1].y < 12) {
        endLabels[i].y = endLabels[i - 1].y + 12;
      }
    }
    if (endLabels.length && endLabels[endLabels.length - 1].y > maxLblY) {
      endLabels[endLabels.length - 1].y = maxLblY;
      for (let i = endLabels.length - 2; i >= 0; i--) {
        if (endLabels[i + 1].y - endLabels[i].y < 12) {
          endLabels[i].y = Math.max(minLblY, endLabels[i + 1].y - 12);
        }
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
    const minY = -3.2, maxY = 4.2;  // Yield Spread %

    const xOf = (v) => pad.left + ((Math.max(minX, Math.min(maxX, v)) - minX) / (maxX - minX)) * plotW;
    const yOf = (v) => pad.top + ((maxY - Math.max(minY, Math.min(maxY, v))) / (maxY - minY)) * plotH;

    const zeroY = yOf(0);
    const midX = xOf(11);

    const qColors = {
      overheated:        '#DC2626',
      bubble_warning:    '#DC2626',
      rate_pressure:     '#D97706',
      stabilizing:       '#2563EB',
      value_yield:       '#059669',
      cashflow_positive: '#059669'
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
    for (let yVal = -3; yVal <= 4; yVal += 1) {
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
    const barW = Math.min(64, slotW * (landList.length > 6 ? 0.56 : 0.45));
    const dense = landList.length > 6;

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
      const totVal = Math.round(totals[idx]);
      const topLbl = dense && totVal >= 10000 ? `${(totVal / 10000).toFixed(1)}w` : fmtNum(totVal);
      const periodLbl = dense && row.period === '2026YTD' ? '26YTD' : row.period;
      svg += `<text x="${cx.toFixed(1)}" y="${(topY - 5).toFixed(1)}" text-anchor="middle" font-size="${dense ? '9.2' : '10.5'}" font-weight="800" fill="currentColor" font-family="var(--font-mono, monospace)">${topLbl}</text>`;
      svg += `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle" font-size="${dense ? '9.5' : '10.5'}" font-weight="700" fill="currentColor" opacity="0.75" font-family="var(--font-mono, monospace)">${esc(periodLbl)}</text>`;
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
        <button class="fhre-subtab ${reState.globalTab === 'cities' ? 'active' : ''}" onclick="FinHubRealEstate.setState({globalTab:'cities'})">🌆 ${zh ? `全球${cities.length}城房价与估值雷达` : `${cities.length} Global Cities & Valuation`}</button>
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
              <div class="fhre-panel-sub" style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:3px;">
                <span>${zh ? '产权条：' : 'Tenure:'}</span>
                <span><i class="fhre-own-dot" style="background:#1D4ED8;"></i>${zh ? '自有' : 'Own'}</span>
                <span><i class="fhre-own-dot" style="background:#D97706;"></i>${zh ? '市场租' : 'Private'}</span>
                <span><i class="fhre-own-dot" style="background:#059669;"></i>${zh ? '保障房' : 'Social'}</span>
                <span style="margin-left:6px;">${zh ? '形态条：' : 'Dwelling:'}</span>
                <span><i class="fhre-own-dot" style="background:#0891B2;"></i>${zh ? '独栋' : 'Detached'}</span>
                <span><i class="fhre-own-dot" style="background:#7C3AED;"></i>${zh ? '联排' : 'Townhouse'}</span>
                <span><i class="fhre-own-dot" style="background:#B42318;"></i>${zh ? '公寓' : 'Apt'}</span>
              </div>
            </div>
            <button class="btn-mini" onclick="FinHubRealEstate.openPoster('global_structure_tax')">🖼 ${zh ? '导出房产结构与金融税制海报' : 'Export Structure & Tax Poster'}</button>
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
        if (q === 'value_yield' || q === 'cashflow_positive') return `<span class="fhre-tag green">${zh ? '正利差价值' : 'Positive Carry'}</span>`;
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
              <div class="fhre-panel-title">${zh ? `全球 ${cities.length} 标杆城市估值与租售利差象限雷达` : `${cities.length} Global Gateway Cities: Valuation vs. Carry Radar`}</div>
              <div class="fhre-panel-sub">${zh ? '横轴=房价收入比（越左越负担得起），纵轴=租金回报率减房贷利率（越上现金流越安全），气泡大小代表核心区单价' : 'X=Price-to-Income, Y=Rental Yield minus Mortgage Rate, Bubble Size=Core Price/㎡'}</div>
            </div>
            <button class="btn-mini" onclick="FinHubRealEstate.openPoster('global_cities_cashflow')">🖼 ${zh ? `导出全球${cities.length}城房价与现金流海报` : `Export ${cities.length}-City Poster`}</button>
          </div>
          <div class="fhre-svg-wrap">${buildValuationScatterSvg(cities, zh)}</div>
        </div>

        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div class="fhre-panel-title">${zh ? `全球 ${cities.length} 大核心城市绝对房价与现金流回报对比表` : `${cities.length} Global Cities Price & Cash-Flow Table`}</div>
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
    const fcLastIdx = Math.max(0, (fcNat.listedSetsWan?.length || 1) - 1);
    const fcLastLbl = fcNat.years?.[fcLastIdx] || '2026YTD';
    const landYtd = getLatestLand(nat.landAuction);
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
          <div class="fhre-kpi-label"><span>${zh ? `全国法拍房 (${fcLastLbl})` : `Foreclosures (${fcLastLbl})`}</span></div>
          <div class="fhre-kpi-val">${fmtNum(fcNat.listedSetsWan?.[fcLastIdx], 1)}${zh ? '万套' : '0k'}</div>
          <div class="fhre-kpi-sub">${zh ? `较2016增长 +${(((fcNat.listedSetsWan?.[fcLastIdx] || 79.2) / Math.max(0.1, fcNat.listedSetsWan?.[0] || 9.2) - 1) * 100).toFixed(0)}% · 均折 ${((fcNat.discountRatePct?.[fcLastIdx] || 71.8) / 10).toFixed(2)}折` : `Clearance ${fcNat.clearanceRatePct?.[fcLastIdx]}% · Discount ${fcNat.discountRatePct?.[fcLastIdx]}%`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? `全国土拍收入 (${landYtd.period || '2026YTD'})` : `Land Revenue (${landYtd.period || '2026YTD'})`}</span></div>
          <div class="fhre-kpi-val">${(Number(landYtd.revenueYi || 0) / 10000).toFixed(2)}${zh ? '万亿' : 'T'}</div>
          <div class="fhre-kpi-sub">${zh ? `同比 ${fmtSigned(landYtd.revenueYoyPct, 1)} · 溢价率 ${landYtd.premiumRatePct}%` : `YoY ${fmtSigned(landYtd.revenueYoyPct, 1)} · Prem ${landYtd.premiumRatePct}%`}</div>
        </div>
      </div>
    `;

    const subtabs = `
      <div class="fhre-subtabs">
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'policy' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'policy'})">📜 ${zh ? '国家与各地政策库' : 'Policies'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'fundamentals' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'fundamentals'})">📈 ${zh ? '近10年基本面(2016起)' : '10Y Fundamentals'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'jpcompare' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'jpcompare'})">🇯🇵🇨🇳 ${zh ? '中日30年周期对照组' : 'CN vs JP 30Y Cycle'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'prices' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'prices'})">📊 ${zh ? '11城+江浙沪 10年均价(2016起)' : '10Y City Prices (2016+)'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'citymap' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'citymap'})">🗺 ${zh ? '11城房价地图(分区域)' : 'City Price Maps (11)'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'subdistricts' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'subdistricts'})">🧭 ${zh ? '城市细分板块(2016起)' : 'Sub-Districts (66)'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'rankings' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'rankings'})">🏆 ${zh ? '热销项目 & 开发商Top10' : 'Top 10 Projects & Devs'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'foreclosure' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'foreclosure'})">⚖ ${zh ? '全国及城市法拍房(2016起)' : 'Foreclosures (2016+)'}</button>
        <button class="fhre-subtab is-cn ${reState.chinaTab === 'land' ? 'active' : ''}" onclick="FinHubRealEstate.setState({chinaTab:'land'})">🏗 ${zh ? '土拍10年周期·用地(2016起)' : 'Land Auctions (2016+)'}</button>
      </div>
    `;

    let body = '';
    if (reState.chinaTab === 'policy') {
      body = renderChinaPolicyTab(cities, nat, zh);
    } else if (reState.chinaTab === 'fundamentals') {
      body = renderChinaFundamentalsTab(cities, nat, zh);
    } else if (reState.chinaTab === 'jpcompare') {
      body = renderChinaJapanCompareTab(cities, nat, zh);
    } else if (reState.chinaTab === 'prices') {
      body = renderChinaPricesTab(cities, nat, zh);
    } else if (reState.chinaTab === 'citymap') {
      body = renderChinaCityMapTab(cities, zh);
    } else if (reState.chinaTab === 'subdistricts') {
      body = renderChinaSubDistrictsTab(cities, zh);
    } else if (reState.chinaTab === 'rankings') {
      body = renderChinaRankingsTab(cities, nat, zh);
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
    const years = reState.chinaBase?.meta?.priceYears || ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
    const yrdCities = cities.filter((c) => c.inYrd);
    const shResale = cities.find((c) => c.id === 'shanghai')?.price5y?.currentResale || 54900;
    const isIdx = reState.priceMode === 'index2016';
    const rebase2016 = (arr) => {
      const b = Number(arr?.[0]) || 1;
      return (arr || []).map((v) => Number(((Number(v) / b) * 100).toFixed(1)));
    };

    const focusChips = `
      <button class="fhre-chip yrd-accent ${reState.priceFocus === 'yrd' ? 'active' : ''}" onclick="FinHubRealEstate.setState({priceFocus:'yrd'})">🌐 ${zh ? '江浙沪 5 城联比' : 'YRD 5-City'}</button>
      <button class="fhre-chip ${reState.priceFocus === 'national' ? 'active' : ''}" onclick="FinHubRealEstate.setState({priceFocus:'national'})">🇨🇳 ${zh ? '全国总盘' : 'National'}</button>
      ${cities.map((c) => `<button class="fhre-chip ${reState.priceFocus === c.id ? 'active' : ''}" onclick="FinHubRealEstate.setState({priceFocus:'${c.id}'})">${esc(zh ? c.zh : c.en)}</button>`).join('')}
    `;
    const modeSwitch = `
      <div class="fhre-controls">
        <button class="fhre-chip ${!isIdx ? 'active' : ''}" onclick="FinHubRealEstate.setState({priceMode:'absolute'})">${zh ? '绝对均价(元/㎡)' : 'Absolute Price'}</button>
        <button class="fhre-chip ${isIdx ? 'active' : ''}" onclick="FinHubRealEstate.setState({priceMode:'index2016'})">${zh ? '2016=100 周期指数' : '2016=100 Index'}</button>
      </div>
    `;

    let chartPanel = '';
    if (reState.priceFocus === 'yrd') {
      const series = yrdCities.map((c, idx) => {
        const vals = isIdx ? rebase2016(c.price5y.resalePrice) : c.price5y.resalePrice;
        const lastV = vals[vals.length - 1];
        return {
          label: `${zh ? c.zh : c.en} (${zh ? '二手' : 'Resale'})`,
          shortLabel: isIdx ? `${zh ? c.zh : c.en} ${fmtNum(lastV, 0)}` : `${zh ? c.zh : c.en} ${(c.price5y.currentResale / 10000).toFixed(1)}w`,
          color: PALETTE[idx % PALETTE.length],
          values: vals
        };
      });

      const gradientCards = yrdCities.map((c) => {
        const ratio = (c.price5y.currentResale / shResale).toFixed(2);
        return `<div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${esc(zh ? c.zh : c.en)}</span><span class="fhre-tag red">${ratio}x ${zh ? '上海' : 'SH'}</span></div>
          <div class="fhre-kpi-val">${fmtCnPrice(c.price5y.currentResale)}</div>
          <div class="fhre-kpi-sub">${zh ? `较2016 ${fmtSigned(c.price5y.vs2016ResalePct, 1)} · 距峰值 ${c.price5y.drawdownPct}%` : `vs 2016 ${fmtSigned(c.price5y.vs2016ResalePct, 1)} · ${c.price5y.drawdownPct}% pk`}</div>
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
              <div class="fhre-panel-title">${zh ? `江浙沪 5 城近 10 年二手住宅均价走势（2016固定起点 · ${isIdx ? '2016=100' : '元/㎡'}）` : 'YRD 5-City 10Y Resale Price Trajectory (2016 Base)'}</div>
              <div class="fhre-panel-sub">${zh ? '以 2016 年为固定周期起点，完整呈现 2016–2021 上行与 2022–2026 出清分化' : 'Fixed 2016 baseline capturing the full 10Y upcycle and clearing'}</div>
            </div>
            ${modeSwitch}
          </div>
          <div class="fhre-svg-wrap">${buildMultiLineSvg(years, series, isIdx ? { baseline: 100, yFormat: (v) => v.toFixed(0) } : { yFormat: (v) => `${(v / 10000).toFixed(1)}w` })}</div>
        </div>
      `;
    } else if (reState.priceFocus === 'national') {
      const hp = nat.housingPrice5y || {};
      const newArr = hp.newAvgYuanSqm || [];
      const resIdx = hp.resaleIndexBase2016 || hp.resaleIndexBase2021 || [];
      chartPanel = `
        <div class="fhre-grid-2">
          <div class="fhre-panel">
            <div class="fhre-panel-head">
              <div class="fhre-panel-title">${zh ? '全国商品房新房均价（2016–2026 YTD）' : 'National New Housing Avg Price (2016–2026)'}</div>
              <span class="fhre-panel-sub">${zh ? '元/㎡（以 2016 年 7,476 元/㎡ 为起点）' : 'CNY/㎡ (2016 base: 7,476)'}</span>
            </div>
            <div class="fhre-svg-wrap">${buildMultiLineSvg(years, [{ label: zh ? '全国新房均价' : 'National New', shortLabel: `${fmtNum(newArr[newArr.length - 1])}`, color: '#B42318', values: newArr }], { height: 225, yFormat: (v) => fmtNum(Math.round(v)) })}</div>
          </div>
          <div class="fhre-panel">
            <div class="fhre-panel-head">
              <div class="fhre-panel-title">${zh ? '全国 70 城二手住宅综合指数（2016 = 100）' : 'NBS 70-City Resale Composite Index (2016=100)'}</div>
              <span class="fhre-panel-sub">${zh ? '2021 峰值 131.2 → 2026YTD 回落至 100.0（基本回归 2016 起点）' : 'Peaked at 131.2 in 2021; back near 2016 base (100.0)'}</span>
            </div>
            <div class="fhre-svg-wrap">${buildMultiLineSvg(years, [{ label: zh ? '70城二手指数' : '70-City Resale', shortLabel: `${resIdx[resIdx.length - 1]}`, color: '#1D4ED8', values: resIdx }], { height: 225, baseline: 100, yFormat: (v) => v.toFixed(0) })}</div>
          </div>
        </div>
      `;
    } else {
      const city = cities.find((c) => c.id === reState.priceFocus) || cities[0];
      const p5 = city.price5y;
      const newVals = isIdx ? rebase2016(p5.newPrice) : p5.newPrice;
      const resVals = isIdx ? rebase2016(p5.resalePrice) : p5.resalePrice;
      chartPanel = `
        <div class="fhre-panel">
          <div class="fhre-panel-head">
            <div>
              <div class="fhre-panel-title">${esc(zh ? city.zh : city.en)} · ${zh ? `近 10 年新房 vs 二手房走势（2016–2026 YTD · ${isIdx ? '2016=100' : '元/㎡'}）` : '10Y New vs. Resale Trajectory (2016 Base)'}</div>
              <div class="fhre-panel-sub">${zh ? `新房 ${fmtCnPrice(p5.currentNew)}（较2016 ${fmtSigned(p5.vs2016NewPct, 1)}） vs 二手 ${fmtCnPrice(p5.currentResale)}（较2016 ${fmtSigned(p5.vs2016ResalePct, 1)} · 距峰值 ${p5.drawdownPct}%）` : `New ${fmtCnPrice(p5.currentNew)} vs Resale ${fmtCnPrice(p5.currentResale)} (${p5.drawdownPct}% off peak)`}</div>
            </div>
            <div class="fhre-controls">
              ${modeSwitch}
              <span class="fhre-tag blue">${zh ? `租售比 ${p5.rentalYieldPct}%` : `Yield ${p5.rentalYieldPct}%`}</span>
              <span class="fhre-tag amber">${zh ? `去化 ${p5.inventoryMonths}月` : `Inv ${p5.inventoryMonths}m`}</span>
            </div>
          </div>
          <div class="fhre-svg-wrap">${buildMultiLineSvg(years, [
            { label: zh ? '新建商品住宅' : 'New Housing', shortLabel: isIdx ? `${zh ? '新房' : 'New'} ${fmtNum(newVals[newVals.length - 1], 0)}` : `${zh ? '新房' : 'New'} ${(p5.currentNew / 10000).toFixed(2)}w`, color: '#B42318', values: newVals },
            { label: zh ? '二手住宅' : 'Resale', shortLabel: isIdx ? `${zh ? '二手' : 'Resale'} ${fmtNum(resVals[resVals.length - 1], 0)}` : `${zh ? '二手' : 'Resale'} ${(p5.currentResale / 10000).toFixed(2)}w`, color: '#1D4ED8', values: resVals, dashed: false }
          ], isIdx ? { baseline: 100, yFormat: (v) => v.toFixed(0) } : { yFormat: (v) => `${(v / 10000).toFixed(1)}w` })}</div>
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
        <td class="num ${deltaClass(p5.vs2016ResalePct)}">${fmtSigned(p5.vs2016ResalePct, 1)}</td>
        <td class="num ${deltaClass(spread)}">${fmtSigned((spread / Math.max(1, p5.currentResale)) * 100, 1)}</td>
        <td class="num fhre-neg">${fmtSigned(p5.drawdownPct, 1)}</td>
        <td class="num ${deltaClass(p5.nbs70NewYoyPct)}">${fmtSigned(p5.nbs70NewYoyPct, 1)}</td>
        <td class="num ${deltaClass(p5.nbs70ResaleYoyPct)}">${fmtSigned(p5.nbs70ResaleYoyPct, 1)}</td>
        <td class="num">${p5.rentalYieldPct.toFixed(2)}%</td>
        <td class="num">${p5.inventoryMonths}${zh ? '月' : 'm'}</td>
        <td class="num">${buildSparklineSvg(p5.resalePrice, '#1D4ED8')}</td>
      </tr>`;
    }).join('');

    const tl = getDynamicTimeline(reState.chinaBase?.meta?.priceYears);
    const dynamicPriceHtml = window.FinHubRealEstateTrends
      ? window.FinHubRealEstateTrends.renderPriceDynamicSection({
          id: 'fhdt-prices-tab-player',
          years: tl.years,
          national: nat,
          cities,
          zh,
          timelineMeta: tl
        })
      : '';

    return `
      <div class="fhre-controls">${focusChips}</div>
      ${dynamicPriceHtml}
      ${chartPanel}
      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div class="fhre-panel-title">${zh ? '11 重点城市 10 年房价（2016 固定起点）、峰值回撤与去化周期全景表' : '11 Focus Cities 10Y Housing Prices (2016 Base) & Inventory'}</div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th>${zh ? '城市' : 'City'}</th>
                <th class="num">${zh ? '新房均价' : 'New Avg'}</th>
                <th class="num">${zh ? '二手均价' : 'Resale Avg'}</th>
                <th class="num">${zh ? '二手较2016' : 'vs 2016'}</th>
                <th class="num">${zh ? '新房溢价%' : 'New Prem'}</th>
                <th class="num">${zh ? '二手距峰值' : 'Peak DD'}</th>
                <th class="num">${zh ? '70城新房同比' : 'NBS New YoY'}</th>
                <th class="num">${zh ? '70城二手同比' : 'NBS Res YoY'}</th>
                <th class="num">${zh ? '租金回报' : 'Yield'}</th>
                <th class="num">${zh ? '去化周期' : 'Inv(m)'}</th>
                <th class="num">${zh ? '10年二手轨迹' : '10Y Spark'}</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderChinaCityMapTab(cities, zh) {
    const city = cities.find((c) => c.id === reState.mapCity) || cities.find((c) => c.id === 'suzhou') || cities[0];
    const cityMap = reState.cityMaps?.cities?.[city?.id];
    if (!window.FinHubCityPriceMap || !cityMap) {
      return `<div class="fhre-panel" style="padding:36px;text-align:center;color:var(--ink-muted);">${zh ? '正在加载 11 城行政区划房价地图矢量底图...' : 'Loading city housing price maps...'}</div>`;
    }
    const prov = getPosterSourceProvenance(zh);
    const tl = getDynamicTimeline(reState.chinaBase?.meta?.priceYears);
    const mapHtml = window.FinHubCityPriceMap.renderCityPriceMapSection(city, cityMap, {
      zh,
      cities,
      colorMode: reState.mapColorMode,
      selectedAdcode: reState.mapSelectedAdcode,
      sourceNote: prov.summary,
      updatedAt: prov.updatedAt,
      loadingLive: reState.loadingLive
    });
    const dynamicTrendHtml = window.FinHubRealEstateTrends
      ? window.FinHubRealEstateTrends.renderPriceDynamicSection({
          id: 'fhdt-citymap-price-player',
          years: tl.years,
          national: reState.chinaBase?.national || {},
          cities,
          zh,
          timelineMeta: tl
        })
      : '';
    return `${mapHtml}${dynamicTrendHtml}`;
  }

  function selectMapDistrict(adcode) {
    reState.mapSelectedAdcode = String(adcode || '');
    render();
  }

  function hoverMapDistrict(_adcode) {
    // Visual hover state handled smoothly via CSS; click locks inspector card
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
      const years = reState.chinaBase?.meta?.priceYears || ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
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
            <span style="font-size:10.5px;color:var(--ink-muted);font-family:var(--font-mono,monospace);">2016: ${fmtCnPrice(sd.trend5y[0])} → 2026: ${fmtCnPrice(sd.currentPrice)} (${fmtSigned(sd.vs2016Pct, 1)})</span>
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
              <div class="fhre-panel-title">${esc(zh ? city.zh : city.en)} · ${zh ? '代表板块近 10 年均价走势叠线（2016固定起点 – 2026 YTD）' : 'Sub-District 10Y Price Trends (2016 Base)'}</div>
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
    const tl = getDynamicTimeline(reState.chinaBase?.meta?.foreclosureYears);
    const fcYears = tl.years;
    const fcLastIdx = Math.max(0, fcYears.length - 1);
    const fcLastLbl = fcYears[fcLastIdx];
    const focusChips = `
      <button class="fhre-chip ${reState.foreclosureFocus === 'national' ? 'active' : ''}" onclick="FinHubRealEstate.setState({foreclosureFocus:'national'})">🇨🇳 ${zh ? '全国总盘' : 'National'}</button>
      <button class="fhre-chip yrd-accent ${reState.foreclosureFocus === 'yrd' ? 'active' : ''}" onclick="FinHubRealEstate.setState({foreclosureFocus:'yrd'})">🌊 ${zh ? '江浙沪 5 城汇总' : 'YRD Core 5'}</button>
      ${cities.map((c) => `<button class="fhre-chip ${reState.foreclosureFocus === c.id ? 'active' : ''}" onclick="FinHubRealEstate.setState({foreclosureFocus:'${c.id}'})">${esc(zh ? c.zh : c.en)}</button>`).join('')}
    `;

    let activeTitle, fcObj, unitLbl, listedArr, soldArr, clearance, discount, prem, resPct, comPct, indPct, clearArr;
    if (reState.foreclosureFocus === 'national') {
      const f = nat.foreclosure5y;
      activeTitle = zh ? `全国法拍房全周期挂拍、成交与增速走势（2016–${fcLastLbl}）` : `China National Foreclosure Trend (2016–${fcLastLbl})`;
      listedArr = alignSeriesDynamic(f.listedSetsWan, fcYears);
      soldArr = alignSeriesDynamic(f.soldSetsWan, fcYears);
      clearArr = alignSeriesDynamic(f.clearanceRatePct, fcYears);
      fcObj = { ...f, years: fcYears, listedSetsWan: listedArr, soldSetsWan: soldArr, yoyListedPct: alignSeriesDynamic(f.yoyListedPct, fcYears) };
      unitLbl = zh ? '万套' : '10k sets';
      clearance = clearArr[fcLastIdx];
      discount = alignSeriesDynamic(f.discountRatePct, fcYears)[fcLastIdx];
      prem = alignSeriesDynamic(f.avgPremiumPct, fcYears)[fcLastIdx];
      resPct = f.byType.residentialPct;
      comPct = f.byType.commercialPct;
      indPct = f.byType.industrialPct;
    } else if (reState.foreclosureFocus === 'yrd') {
      activeTitle = zh ? `江浙沪 5 城（沪杭苏锡宁）法拍房全周期趋势汇总（2016–${fcLastLbl}）` : `YRD 5-City Foreclosure Aggregate (2016–${fcLastLbl})`;
      fcObj = yrdFc;
      unitLbl = zh ? '套' : 'sets';
      listedArr = yrdFc.listedSets;
      soldArr = yrdFc.soldSets;
      clearArr = listedArr.map((l, i) => Number((((soldArr[i] || 0) / Math.max(1, l)) * 100).toFixed(1)));
      clearance = yrdFc.clearanceRatePct;
      discount = yrdFc.discountRatePct;
      prem = yrdFc.avgPremiumPct;
      resPct = yrdFc.residentialSharePct;
      comPct = yrdFc.commercialSharePct;
      indPct = yrdFc.industrialSharePct;
    } else {
      const c = cities.find((x) => x.id === reState.foreclosureFocus) || cities[0];
      const f = c.foreclosure5y;
      activeTitle = `${zh ? c.zh : c.en} · ${zh ? `法拍房全周期挂拍与成交趋势（2016–${fcLastLbl}）` : `Foreclosure Trend (2016–${fcLastLbl})`}`;
      listedArr = alignSeriesDynamic(f.listedSets, fcYears);
      soldArr = alignSeriesDynamic(f.soldSets, fcYears);
      clearArr = listedArr.map((l, i) => Number((((soldArr[i] || 0) / Math.max(1, l)) * 100).toFixed(1)));
      fcObj = { ...f, years: fcYears, listedSets: listedArr, soldSets: soldArr };
      unitLbl = zh ? '套' : 'sets';
      clearance = f.clearanceRatePct;
      discount = f.discountRatePct;
      prem = f.avgPremiumPct;
      resPct = f.residentialSharePct;
      comPct = f.commercialSharePct;
      indPct = f.industrialSharePct;
    }

    const growthFrom2016 = ((listedArr[fcLastIdx] / Math.max(0.1, listedArr[0]) - 1) * 100);
    const cityRows = cities.map((c) => {
      const f = c.foreclosure5y;
      const cListed = alignSeriesDynamic(f.listedSets, fcYears);
      const cSold = alignSeriesDynamic(f.soldSets, fcYears);
      const gAll = ((cListed[fcLastIdx] / Math.max(1, cListed[0]) - 1) * 100);
      const riskCls = f.riskLevel === '低' ? 'green' : (f.riskLevel === '中低' ? 'blue' : (f.riskLevel === '中' ? 'amber' : 'red'));
      return `<tr style="cursor:pointer;" onclick="FinHubRealEstate.setState({foreclosureFocus:'${c.id}'})">
        <td><strong>${esc(zh ? c.zh : c.en)}</strong> ${c.inYrd ? '<span class="fhre-tag red">江浙沪</span>' : ''}</td>
        <td class="num">${fmtNum(cListed[0])}</td>
        <td class="num"><strong>${fmtNum(cListed[fcLastIdx])}</strong></td>
        <td class="num">${fmtNum(cSold[fcLastIdx])}</td>
        <td class="num fhre-neg">${fmtSigned(gAll, 0)}</td>
        <td class="num">${f.clearanceRatePct.toFixed(1)}%</td>
        <td class="num">${(f.discountRatePct / 10).toFixed(2)}${zh ? '折' : 'x'}</td>
        <td class="num">${f.residentialSharePct}% / ${f.commercialSharePct}%</td>
        <td><span class="fhre-tag ${riskCls}">${esc(f.riskLevel)}</span></td>
        <td class="num">${buildSparklineSvg(cListed, '#DC2626')}</td>
      </tr>`;
    }).join('');

    const dynamicFcHtml = window.FinHubRealEstateTrends
      ? window.FinHubRealEstateTrends.renderIndicatorDynamicPlayer({
          id: 'fhdt-foreclosure-player',
          years: fcYears,
          title: `${activeTitle} · 动态演进`,
          subtitle: zh ? `起点固定 2016 年至 ${fcLastLbl}（后续按实际自动更新） · 播放查看挂拍量、成交量与清仓率演进` : `Fixed 2016 to ${fcLastLbl} dynamic playback`,
          zh,
          timelineMeta: tl,
          series: [
            { label: zh ? '法拍挂拍量' : 'Listed', type: 'bar', color: '#DC2626', unit: unitLbl, values: listedArr, digits: listedArr[fcLastIdx] < 100 ? 1 : 0 },
            { label: zh ? '法拍成交量' : 'Sold', type: 'bar', color: '#1D4ED8', unit: unitLbl, values: soldArr, digits: soldArr[fcLastIdx] < 100 ? 1 : 0 },
            { label: zh ? '法拍清仓率' : 'Clearance%', type: 'line', axis: 'right', color: '#D97706', unit: '%', values: clearArr, digits: 1 }
          ]
        })
      : '';

    return `
      <div class="fhre-controls">${focusChips}</div>
      <div class="fhre-kpi-grid">
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? `${fcLastLbl} 挂拍规模` : `${fcLastLbl} Listed`}</span></div>
          <div class="fhre-kpi-val">${fmtNum(listedArr[fcLastIdx], listedArr[fcLastIdx] < 100 ? 1 : 0)} ${esc(unitLbl)}</div>
          <div class="fhre-kpi-sub">${zh ? `较 2016 年累计增长 ${fmtSigned(growthFrom2016, 0)}` : `${fmtSigned(growthFrom2016, 0)} vs 2016`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? `${fcLastLbl} 成交量与清仓率` : 'Sold & Clearance Rate'}</span></div>
          <div class="fhre-kpi-val">${fmtNum(soldArr[fcLastIdx], soldArr[fcLastIdx] < 100 ? 1 : 0)} (${clearance}%)</div>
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

      ${dynamicFcHtml}

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${esc(activeTitle)}</div>
            <div class="fhre-panel-sub">${zh ? '红柱=挂拍量，蓝柱=成交量，橙线=挂拍同比增速（2016固定起点→自动滚动至当前）' : 'Red=Listed, Blue=Sold, Amber Line=Listed YoY Growth %'}</div>
          </div>
        </div>
        <div class="fhre-svg-wrap">${buildForeclosureComboSvg(fcObj, unitLbl, zh)}</div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div class="fhre-panel-title">${zh ? `11 重点城市法拍房 2016–${fcLastLbl} 增长、折价与风险排行（点击行切换图表）` : `11 Focus Cities Foreclosure Comparison (2016–${fcLastLbl})`}</div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th>${zh ? '城市' : 'City'}</th>
                <th class="num">2016${zh ? '挂拍' : ''}</th>
                <th class="num">${esc(fcLastLbl)}${zh ? '挂拍' : ''}</th>
                <th class="num">${esc(fcLastLbl)}${zh ? '成交' : ''}</th>
                <th class="num">${zh ? '较2016增幅' : 'vs 2016'}</th>
                <th class="num">${zh ? '成交率' : 'Clear%'}</th>
                <th class="num">${zh ? '均折价' : 'Discount'}</th>
                <th class="num">${zh ? '住宅/商业%' : 'Res/Com%'}</th>
                <th>${zh ? '断供风险' : 'Risk'}</th>
                <th class="num">${zh ? '2016起曲线' : '2016+ Curve'}</th>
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

    const latest = getLatestLand(landSeries);
    const base2016Land = landSeries[0] || {};
    const revVs2016 = base2016Land.revenueYi > 0 ? Number((((latest.revenueYi - base2016Land.revenueYi) / base2016Land.revenueYi) * 100).toFixed(1)) : 0;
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

    const cityCompareRows = cities.slice().sort((a, b) => (getLatestLand(b.landAuction).revenueYi || 0) - (getLatestLand(a.landAuction).revenueYi || 0)).map((c) => {
      const ytd = getLatestLand(c.landAuction);
      const b16 = (c.landAuction || [])[0] || {};
      const vs16 = b16.revenueYi > 0 ? Number((((ytd.revenueYi - b16.revenueYi) / b16.revenueYi) * 100).toFixed(1)) : 0;
      const u = ytd.byUseType;
      const totR = Math.max(1, ytd.revenueYi);
      return `<tr style="cursor:pointer;" onclick="FinHubRealEstate.setState({landFocus:'${c.id}'})">
        <td><strong>${esc(zh ? c.zh : c.en)}</strong> ${c.inYrd ? '<span class="fhre-tag red">江浙沪</span>' : ''}</td>
        <td class="num"><strong>${fmtNum(ytd.revenueYi)}</strong></td>
        <td class="num ${deltaClass(ytd.revenueYoyPct)}">${fmtSigned(ytd.revenueYoyPct, 1)}</td>
        <td class="num ${deltaClass(vs16)}">${fmtSigned(vs16, 1)}</td>
        <td class="num">${fmtNum(ytd.plannedGfaWanSqm)}</td>
        <td class="num">${fmtNum(ytd.floorPriceYuan)}</td>
        <td class="num ${ytd.premiumRatePct >= 12 ? 'fhre-pos' : ''}">${ytd.premiumRatePct.toFixed(1)}%</td>
        <td class="num">${((u.residential.revenueYi / totR) * 100).toFixed(0)}%</td>
        <td class="num">${(((u.commercial.revenueYi + u.office.revenueYi) / totR) * 100).toFixed(0)}%</td>
        <td class="num">${((u.industrial.revenueYi / totR) * 100).toFixed(0)}%</td>
        <td class="num">${ytd.buyerMix.privatePct}% / ${ytd.buyerMix.lgfvPct}%</td>
      </tr>`;
    }).join('');

    const landTl = getDynamicTimeline(landSeries.map((r) => r.period));
    const dynamicLandHtml = window.FinHubRealEstateTrends
      ? window.FinHubRealEstateTrends.renderIndicatorDynamicPlayer({
          id: 'fhdt-land-player',
          years: landTl.years,
          title: `${titlePrefix} · 2016–${landTl.latestLabel} 动态演进`,
          subtitle: zh ? '起点固定 2016 年至当前（后续按实际自动更新） · 播放查看土地出让金、规划建面与溢价率变化' : `Fixed 2016–${landTl.latestLabel} land auction dynamic evolution`,
          zh,
          timelineMeta: landTl,
          series: [
            { label: zh ? '土拍出让金' : 'Revenue', type: 'bar', color: '#B42318', unit: zh ? '亿元' : '100M', values: alignSeriesDynamic(landSeries.map((r) => r.revenueYi), landTl.years), digits: 0 },
            { label: zh ? '成交规划建面' : 'Planned GFA', type: 'bar', color: '#1D4ED8', unit: zh ? '万㎡' : '10k㎡', values: alignSeriesDynamic(landSeries.map((r) => r.plannedGfaWanSqm), landTl.years), digits: 0 },
            { label: zh ? '平均溢价率' : 'Premium%', type: 'line', axis: 'right', color: '#D97706', unit: '%', values: alignSeriesDynamic(landSeries.map((r) => r.premiumRatePct), landTl.years), digits: 1 }
          ]
        })
      : '';

    return `
      <div class="fhre-controls">${focusChips}</div>
      <div class="fhre-kpi-grid">
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? `${latest.period || '2026YTD'} 土拍出让金` : `${latest.period || '2026YTD'} Land Revenue`}</span></div>
          <div class="fhre-kpi-val">${fmtNum(latest.revenueYi)}${zh ? '亿' : '00M'}</div>
          <div class="fhre-kpi-sub">${zh ? `同比 ${fmtSigned(latest.revenueYoyPct, 1)} · 较2016 ${fmtSigned(revVs2016, 1)} · 住宅占 ${resRevPct}%` : `YoY ${fmtSigned(latest.revenueYoyPct, 1)} · vs 2016 ${fmtSigned(revVs2016, 1)}`}</div>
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

      ${dynamicLandHtml}

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${esc(titlePrefix)} · ${zh ? `近 10 年（2016固定起点 – ${landTl.latestLabel}）分用地类型结构` : `10Y (2016 Base – ${landTl.latestLabel}) Breakdown by Land Use Type`}</div>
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
                <th class="num">${zh ? '较2016%' : 'vs 2016'}</th>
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

  function renderChinaJapanCompareTab(cities, nat, zh) {
    const jp = nat.japanBenchmark;
    if (!jp) {
      return `<div class="fhre-panel">${zh ? '暂无中日 30 年周期对照数据。' : 'No Japan-China 30Y control group data available.'}</div>`;
    }
    const mode = reState.jpChartMode || 'aligned';
    const pos = jp.currentPosition || {};

    let chartSvg = '';
    let chartLegend = '';
    let chartTitle = '';
    let chartSub = '';
    if (mode === 'aligned') {
      const as = jp.alignedSeries || {};
      const series = [
        { label: zh ? '日本·东京23区 (1991=100)' : 'Tokyo 23-Ward (1991=100)', shortLabel: zh ? '东京23区 102' : 'Tokyo 102', color: '#1D4ED8', values: as.tokyoMetro || [] },
        { label: zh ? '日本·大阪核心 (1991=100)' : 'Osaka Core (1991=100)', shortLabel: zh ? '大阪核心 67' : 'Osaka 67', color: '#0891B2', values: as.osakaMetro || [] },
        { label: zh ? '日本全国住宅 (1991=100)' : 'Japan National (1991=100)', shortLabel: zh ? '日本全国 56' : 'JP Nat 56', color: '#64748B', dashed: true, values: as.jpNational || [] },
        { label: zh ? '中国·一线均值 (2021=100)' : 'CN Tier-1 Avg (2021=100)', shortLabel: `${zh ? '中国一线' : 'CN T1'} ${as.cnTier1Avg?.[5] ?? ''}`, color: '#B42318', width: 3.0, values: as.cnTier1Avg || [] },
        { label: zh ? '中国·全国70城二手 (2021=100)' : 'CN National Resale (2021=100)', shortLabel: `${zh ? '中国全国' : 'CN Nat'} ${as.cnNationalResale?.[5] ?? ''}`, color: '#D97706', width: 2.8, values: as.cnNationalResale || [] },
        { label: zh ? '中国·重点二线均值 (2021=100)' : 'CN Tier-2 Avg (2021=100)', shortLabel: `${zh ? '中国二线' : 'CN T2'} ${as.cnTier2Avg?.[5] ?? ''}`, color: '#7C3AED', width: 2.6, values: as.cnTier2Avg || [] }
      ];
      chartSvg = buildMultiLineSvg(jp.alignedOffsets || [], series, { width: 840, height: 295, baseline: 100, yFormat: (v) => v.toFixed(0) });
      chartLegend = series.map((s) => `<span class="fhre-legend-item"><i class="fhre-legend-swatch" style="background:${s.color}"></i>${esc(s.label)}</span>`).join('');
      chartTitle = zh ? '峰值对齐对照组（T0 = 100）：日本 1991–2026（35年） vs 中国 2021–2026 YTD（T+5）' : 'Peak-Aligned Control Group (T0 = 100): Japan 1991–2026 vs China 2021–2026 YTD';
      chartSub = zh ? '粗实线为中国当前（截止 T+5 = 2026 YTD）轨迹；可直观看到中国位于日本 T+4 ~ T+5（1995–1996）区间，回调斜率较缓但核心城尚未触及现金流正利差底' : 'Bold curves mark China through T+5 (2026 YTD) overlaid on Japan 35Y post-peak trajectory';
    } else {
      const hs = jp.historySeries || {};
      const series = [
        { label: zh ? '东京23区/首都圈 (1991=100)' : 'Tokyo 23-Ward', shortLabel: zh ? '东京 102.4' : 'Tokyo 102.4', color: '#1D4ED8', width: 2.8, values: hs.tokyoMetro || [] },
        { label: zh ? '大阪/近畿圈 (1991=100)' : 'Osaka Metro', shortLabel: zh ? '大阪 66.8' : 'Osaka 66.8', color: '#0891B2', width: 2.4, values: hs.osakaMetro || [] },
        { label: zh ? '日本全国住宅指数 (1991=100)' : 'Japan National', shortLabel: zh ? '全国 56.2' : 'JP Nat 56.2', color: '#64748B', dashed: true, values: hs.jpNational || [] }
      ];
      chartSvg = buildMultiLineSvg(jp.historyYears || [], series, { width: 840, height: 295, baseline: 100, yFormat: (v) => v.toFixed(0) });
      chartLegend = series.map((s) => `<span class="fhre-legend-item"><i class="fhre-legend-swatch" style="background:${s.color}"></i>${esc(s.label)}</span>`).join('');
      chartTitle = zh ? '日本过去 35 年（1991–2026）房价完整周期：东京独牛 · 大阪修复 · 全国分化' : 'Japan 35-Year Real Estate Cycle (1991–2026): Tokyo vs Osaka vs National';
      chartSub = zh ? '1991 泡沫触顶 → 2002–2004 东京/大阪相继见大底 → 2013 安倍宽松启动 → 2026 东京重回 102.4 创泡沫后新高' : 'Full post-bubble clearing and Tokyo/Osaka metropolitan divergence';
    }

    const dimCards = (pos.dimensions || []).map((d) => `
      <div class="fhre-kpi-card">
        <div class="fhre-kpi-label"><span>${esc(d.dimZh)}</span><span class="fhre-tag blue">${esc(d.japanAnalogZh.slice(0, 14))}</span></div>
        <div class="fhre-kpi-val" style="font-size:15px;">${esc(d.chinaValZh)}</div>
        <div class="fhre-kpi-sub" style="line-height:1.45;">${esc(d.insightZh)}</div>
      </div>
    `).join('');

    const msCards = (jp.milestones || []).map((m) => `
      <div class="fhre-jp-ms-card">
        <div style="font-size:11px;font-weight:800;color:#1d4ed8;font-family:var(--font-mono,monospace);">${esc(m.year)} · ${esc(m.stageZh)}</div>
        <div style="font-size:11px;color:var(--ink-secondary);line-height:1.45;margin-top:3px;">${esc(m.descZh)}</div>
      </div>
    `).join('');

    const metroRows = (jp.metroComparison || []).map((m) => {
      const isJp = m.cityZh.includes('(JP)');
      return `<tr>
        <td><strong>${esc(m.cityZh)}</strong> ${isJp ? '<span class="fhre-tag blue">日本样本</span>' : '<span class="fhre-tag red">中国样本</span>'}</td>
        <td class="num">${esc(m.peakYear)}</td>
        <td class="num fhre-neg">${fmtSigned(m.troughOrNowVsPeakPct, 1)}</td>
        <td class="num ${deltaClass(m.nowVsPeakPct)}"><strong>${fmtSigned(m.nowVsPeakPct, 1)}</strong></td>
        <td class="num">${esc(m.yearsToBottom)}</td>
        <td class="num">${m.rentalYieldPct.toFixed(2)}%</td>
        <td class="num">${m.mortgageRatePct.toFixed(2)}%</td>
        <td class="num ${deltaClass(m.spreadPct)}"><strong>${fmtSigned(m.spreadPct, 2)}</strong></td>
        <td style="font-size:11.5px;color:var(--ink-secondary);">${esc(m.stageZh)}</td>
      </tr>`;
    }).join('');

    return `
      <div class="fhre-jp-banner">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
          <div>
            <span class="fhre-jp-zone-badge">📍 ${zh ? '中国当前区间定位：' : 'China Current Zone: '}${esc(zh ? pos.zoneLabelZh : pos.zoneLabelEn)}</span>
            <div class="fhre-panel-title" style="margin-bottom:5px;">${esc(zh ? jp.titleZh : jp.titleEn)}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn-mini" onclick="FinHubRealEstate.setState({scope:'us',usTab:'cn_us_stage'})">🇺🇸 ${zh ? '切换中美同阶段对照 →' : 'Switch to US-CN Stage →'}</button>
            <button class="btn-mini" onclick="FinHubRealEstate.openPoster('cn_jp_cycle')">🖼 ${zh ? '导出中日30年周期对照海报' : 'Export CN vs JP Poster'}</button>
          </div>
        </div>
        <div style="font-size:12px;color:var(--ink-secondary);line-height:1.58;">${esc(zh ? pos.summaryZh : pos.summaryEn)}</div>
      </div>

      <div class="fhre-kpi-grid">${dimCards}</div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${esc(chartTitle)}</div>
            <div class="fhre-panel-sub">${esc(chartSub)}</div>
          </div>
          <div class="fhre-controls">
            <button class="fhre-chip ${mode === 'aligned' ? 'active' : ''}" onclick="FinHubRealEstate.setState({jpChartMode:'aligned'})">🎯 ${zh ? '峰值对齐叠加 (T0→T+35)' : 'Peak-Aligned (T0→T+35)'}</button>
            <button class="fhre-chip ${mode === 'history' ? 'active' : ''}" onclick="FinHubRealEstate.setState({jpChartMode:'history'})">📅 ${zh ? '日本35年完整历程 (1991–2026)' : 'Japan 35Y History'}</button>
          </div>
        </div>
        <div class="fhre-svg-box">${chartSvg}</div>
        <div class="fhre-legend">${chartLegend}</div>
        <div class="fhre-jp-milestones">${msCards}</div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${zh ? '中日核心都市圈（东京·大阪 vs 京沪深杭）周期坐标与现金流底对照表' : 'Tokyo & Osaka vs China Tier-1/2 Cycle & Cashflow Comparison'}</div>
            <div class="fhre-panel-sub">${zh ? '核心规律：当租金回报率反超按揭利率（净利差翻正）+ 人口净流入持续，核心都市圈将显著早于全国筑底反弹' : 'Positive yield spread + net migration triggers metropolitan bottoming years ahead of national average'}</div>
          </div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th>${zh ? '都市圈 / 经济体' : 'Metro / Region'}</th>
                <th class="num">${zh ? '峰值年份' : 'Peak Yr'}</th>
                <th class="num">${zh ? '最大回撤' : 'Max DD'}</th>
                <th class="num">${zh ? '当下较峰值' : 'Now vs Pk'}</th>
                <th class="num">${zh ? '筑底周期' : 'Bottoming'}</th>
                <th class="num">${zh ? '毛租金回报' : 'Yield'}</th>
                <th class="num">${zh ? '按揭利率' : 'Mortgage'}</th>
                <th class="num">${zh ? '租售净利差' : 'Spread'}</th>
                <th>${zh ? '周期阶段与核心启示' : 'Cycle Stage & Insight'}</th>
              </tr>
            </thead>
            <tbody>${metroRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderChinaFundamentalsTab(cities, nat, zh) {
    const natFund = getMergedNationalFundamentals();
    if (!natFund) {
      return `<div class="fhre-panel">${zh ? '暂无近 10 年房地产基本面数据。' : 'No 10-year fundamentals dataset available.'}</div>`;
    }
    const years = natFund.years || ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
    const yrdFund = aggregateYrdFundamentals(cities);
    const scope = reState.fundScope || 'national';
    const isCompare = scope === 'compare';
    const isNational = scope === 'national';
    const isYrd = scope === 'yrd';
    const activeCity = !isNational && !isYrd && !isCompare ? (cities.find((c) => c.id === scope) || cities[0]) : null;

    // Resolve active series bundle for single-entity KPIs & chart
    let activeTitle = zh ? '全国房地产大盘' : 'China National';
    let isUnitNational = true;
    let curData = null;
    if (isNational || isCompare) {
      curData = {
        newStarts: natFund.newStartsYiSqm,
        reInvestment: natFund.reInvestmentWanYi,
        salesValue: natFund.salesValueWanYi,
        salesArea: natFund.salesAreaYiSqm,
        ytdYoyPct: natFund.ytdYoyPct
      };
      activeTitle = isCompare ? (zh ? '全国大盘摘要 · 下方多城近10年横向对比' : 'National Summary · Multi-City 10Y Compare') : (zh ? '全国房地产开发与销售大盘' : 'China National Real Estate');
    } else if (isYrd) {
      isUnitNational = false;
      curData = {
        newStarts: yrdFund.newStartsWanSqm,
        reInvestment: yrdFund.reInvestmentYi,
        salesValue: yrdFund.salesValueYi,
        salesArea: yrdFund.salesAreaWanSqm,
        ytdYoyPct: yrdFund.ytdYoyPct
      };
      activeTitle = zh ? '江浙沪 5 城汇总（沪·杭·苏·宁·锡）' : 'YRD 5-City Aggregate';
    } else if (activeCity?.fundamentals10y) {
      isUnitNational = false;
      const cf = activeCity.fundamentals10y;
      curData = {
        newStarts: cf.newStartsWanSqm,
        reInvestment: cf.reInvestmentYi,
        salesValue: cf.salesValueYi,
        salesArea: cf.salesAreaWanSqm,
        ytdYoyPct: cf.ytdYoyPct
      };
      activeTitle = zh ? `${activeCity.zh}（${activeCity.region}·${activeCity.tier}）` : `${activeCity.en}`;
    }

    const uArea = isUnitNational ? (zh ? '亿㎡' : '100M㎡') : (zh ? '万㎡' : '10k㎡');
    const uMoney = isUnitNational ? (zh ? '万亿' : 'T RMB') : (zh ? '亿元' : '100M RMB');
    const dec = isUnitNational ? 2 : 0;

    const stStarts = calcPeakStats(curData.newStarts, years);
    const stInv = calcPeakStats(curData.reInvestment, years);
    const stVal = calcPeakStats(curData.salesValue, years);
    const stArea = calcPeakStats(curData.salesArea, years);
    const startsToSales = stArea.latest > 0 ? (stStarts.latest / stArea.latest).toFixed(2) : '—';

    const kpiCards = [
      {
        label: zh ? '新开工面积 (2026YTD)' : 'New Starts (2026YTD)',
        val: `${fmtNum(stStarts.latest, dec)} ${uArea}`,
        yoy: curData.ytdYoyPct?.newStarts,
        peak: `${zh ? `较${stStarts.peakYear}峰值` : `vs ${stStarts.peakYear} pk`} ${fmtSigned(stStarts.vsPeakPct, 1)}`
      },
      {
        label: zh ? '开发投资额 (2026YTD)' : 'RE Investment (2026YTD)',
        val: `${fmtNum(stInv.latest, dec)} ${uMoney}`,
        yoy: curData.ytdYoyPct?.reInvestment,
        peak: `${zh ? `较${stInv.peakYear}峰值` : `vs ${stInv.peakYear} pk`} ${fmtSigned(stInv.vsPeakPct, 1)}`
      },
      {
        label: zh ? '商品房销售额 (2026YTD)' : 'Sales Value (2026YTD)',
        val: `${fmtNum(stVal.latest, dec)} ${uMoney}`,
        yoy: curData.ytdYoyPct?.salesValue,
        peak: `${zh ? `较${stVal.peakYear}峰值` : `vs ${stVal.peakYear} pk`} ${fmtSigned(stVal.vsPeakPct, 1)}`
      },
      {
        label: zh ? '商品房销售面积 (2026YTD)' : 'Sales Area (2026YTD)',
        val: `${fmtNum(stArea.latest, dec)} ${uArea}`,
        yoy: curData.ytdYoyPct?.salesArea,
        peak: `${zh ? `开售比 ${startsToSales}× · 较${stArea.peakYear}峰` : `Starts/Sales ${startsToSales}x · vs ${stArea.peakYear}`} ${fmtSigned(stArea.vsPeakPct, 1)}`
      }
    ].map((k) => `
      <div class="fhre-kpi-card">
        <div class="fhre-kpi-label">
          <span>${esc(k.label)}</span>
          ${isNational ? `<span class="fhre-pill ${natFund.isLive ? 'live' : 'benchmark'}">${natFund.isLive ? 'LIVE' : 'BENCHMARK'}</span>` : ''}
        </div>
        <div class="fhre-kpi-val">${esc(k.val)}</div>
        <div class="fhre-kpi-sub">
          <span class="${deltaClass(k.yoy)}">${zh ? '同比' : 'YoY'} ${fmtSigned(k.yoy, 1)}</span>
          · ${esc(k.peak)}
        </div>
      </div>
    `).join('');

    // Build chart series
    const metricMeta = {
      newStarts:    { zh: '新开工面积', en: 'New Starts',    field: 'newStartsWanSqm', color: '#DC2626', unit: uArea },
      reInvestment: { zh: '开发投资额', en: 'RE Investment', field: 'reInvestmentYi',  color: '#D97706', unit: uMoney },
      salesValue:   { zh: '商品房销售额', en: 'Sales Value', field: 'salesValueYi',    color: '#1D4ED8', unit: uMoney },
      salesArea:    { zh: '商品房销售面积', en: 'Sales Area', field: 'salesAreaWanSqm', color: '#059669', unit: uArea }
    };

    let chartSvg = '';
    let chartLegend = '';
    let chartControls = '';
    let chartNote = '';

    if (isCompare) {
      const cmpMetric = reState.fundMetric === 'indexed' ? 'salesValue' : (reState.fundMetric || 'salesValue');
      const mInfo = metricMeta[cmpMetric] || metricMeta.salesValue;
      const cmpUnit = (cmpMetric === 'salesValue' || cmpMetric === 'reInvestment') ? (zh ? '亿元' : '100M') : (zh ? '万㎡' : '10k㎡');
      const selected = (reState.fundCompareCities || []).map((id) => cities.find((c) => c.id === id)).filter(Boolean);
      const series = selected.map((c, idx) => ({
        label: zh ? c.zh : c.en,
        shortLabel: zh ? c.zh : c.en.slice(0, 3),
        color: PALETTE[idx % PALETTE.length],
        values: (c.fundamentals10y?.[mInfo.field] || []).map(Number)
      }));
      chartSvg = buildMultiLineSvg(years, series, {
        width: 820,
        height: 270,
        yFormat: (v) => `${Math.round(v)}`
      });
      chartLegend = series.map((s) => `<span class="fhre-legend-item"><i class="fhre-legend-swatch" style="background:${s.color}"></i>${esc(s.label)}</span>`).join('');
      const metricBtns = ['salesValue', 'newStarts', 'reInvestment', 'salesArea'].map((mk) => `
        <button class="fhre-chip ${cmpMetric === mk ? 'active' : ''}" onclick="FinHubRealEstate.setState({fundMetric:'${mk}'})">${esc(zh ? metricMeta[mk].zh : metricMeta[mk].en)}</button>
      `).join('');
      const cityToggleChips = cities.map((c) => {
        const on = (reState.fundCompareCities || []).includes(c.id);
        return `<button class="fhre-chip ${on ? 'active' : ''}" onclick="FinHubRealEstate.toggleFundCity('${c.id}')">${esc(zh ? c.zh : c.en)}</button>`;
      }).join('');
      chartControls = `
        <div class="fhre-chip-row" style="margin-bottom:6px;">${metricBtns}</div>
        <div class="fhre-chip-row">${cityToggleChips}</div>
      `;
      chartNote = zh
        ? `当前对比指标：${mInfo.zh}（单位：${cmpUnit}）· 最多同时叠加 8 个重点城市，直观呈现城市能级分化与周期韧性。`
        : `Comparing ${mInfo.en} (${cmpUnit}) across up to 8 selected Chinese cities (2016–2026 YTD).`;
    } else {
      const mKey = reState.fundMetric || 'indexed';
      const rebase = (arr) => {
        const base = Number(arr?.[0]) || 1;
        return (arr || []).map((v) => Number(((Number(v) / base) * 100).toFixed(1)));
      };
      let series = [];
      let yFmt = (v) => fmtNum(v, dec);
      let baseline = null;
      if (mKey === 'indexed') {
        series = [
          { label: zh ? '新开工面积' : 'New Starts',    shortLabel: zh ? '新开工' : 'Starts', color: '#DC2626', values: rebase(curData.newStarts) },
          { label: zh ? '开发投资额' : 'RE Investment', shortLabel: zh ? '投资额' : 'Invest', color: '#D97706', values: rebase(curData.reInvestment) },
          { label: zh ? '商品房销售额' : 'Sales Value', shortLabel: zh ? '销售额' : 'Sales¥', color: '#1D4ED8', values: rebase(curData.salesValue) },
          { label: zh ? '商品房销售面积' : 'Sales Area', shortLabel: zh ? '销售面积' : 'Sales㎡', color: '#059669', values: rebase(curData.salesArea) }
        ];
        yFmt = (v) => `${Math.round(v)}`;
        baseline = 100;
      } else {
        const mInfo = metricMeta[mKey] || metricMeta.salesValue;
        series = [{
          label: zh ? `${mInfo.zh} (${mInfo.unit})` : `${mInfo.en} (${mInfo.unit})`,
          shortLabel: `${fmtNum(curData[mKey]?.[years.length - 1], dec)}${mInfo.unit}`,
          color: mInfo.color,
          width: 2.8,
          values: (curData[mKey] || []).map(Number)
        }];
      }
      chartSvg = buildMultiLineSvg(years, series, {
        width: 820,
        height: 270,
        baseline,
        yFormat: yFmt
      });
      chartLegend = series.map((s) => `<span class="fhre-legend-item"><i class="fhre-legend-swatch" style="background:${s.color}"></i>${esc(s.label)}</span>`).join('');
      const modeBtns = [
        { k: 'indexed', zh: '四指标归一化 (2016=100)', en: '4-Metric Indexed (2016=100)' },
        { k: 'newStarts', zh: '新开工面积', en: 'New Starts' },
        { k: 'reInvestment', zh: '开发投资额', en: 'RE Investment' },
        { k: 'salesValue', zh: '商品房销售额', en: 'Sales Value' },
        { k: 'salesArea', zh: '商品房销售面积', en: 'Sales Area' }
      ].map((b) => `<button class="fhre-chip ${mKey === b.k ? 'active' : ''}" onclick="FinHubRealEstate.setState({fundMetric:'${b.k}'})">${esc(zh ? b.zh : b.en)}</button>`).join('');
      chartControls = `<div class="fhre-chip-row">${modeBtns}</div>`;
      chartNote = mKey === 'indexed'
        ? (zh
            ? `以 2016 年为 100 基准：当前开售比（新开工/销售面积）为 ${startsToSales}×；新开工深度收缩于销售端，意味着未来 2–3 年核心城市增量供给显著收窄。`
            : `Rebased to 2016 = 100. Current Starts-to-Sales ratio: ${startsToSales}x, signaling steep supply contraction ahead.`)
        : (zh
            ? `展示 ${activeTitle} 近 10 年（2016–2026 YTD）绝对规模演变轨迹，鼠标悬停节点可查看各年精确数值。`
            : `Absolute 10-year trajectory (2016–2026 YTD) for ${activeTitle}.`);
    }

    // Build 11-City Comparison Table
    const sortKey = reState.fundSort || 'salesValue';
    const cityStats = cities.map((c) => {
      const f = c.fundamentals10y;
      const lastIdx = (f?.years?.length || 11) - 1;
      const starts = Number(f?.newStartsWanSqm?.[lastIdx]) || 0;
      const inv = Number(f?.reInvestmentYi?.[lastIdx]) || 0;
      const val = Number(f?.salesValueYi?.[lastIdx]) || 0;
      const area = Number(f?.salesAreaWanSqm?.[lastIdx]) || 0;
      const ratio = area > 0 ? starts / area : 0;
      const impliedPrice = area > 0 ? Math.round((val * 10000) / area) : 0;
      const pkVal = calcPeakStats(f?.salesValueYi || [], f?.years || years);
      return { city: c, f, starts, inv, val, area, ratio, impliedPrice, pkVal };
    }).sort((a, b) => {
      if (sortKey === 'salesArea') return b.area - a.area;
      if (sortKey === 'reInvestment') return b.inv - a.inv;
      if (sortKey === 'newStarts') return b.starts - a.starts;
      if (sortKey === 'startsToSales') return b.ratio - a.ratio;
      return b.val - a.val;
    });

    const tableRows = cityStats.map((r) => {
      const c = r.city;
      const yoy = r.f?.ytdYoyPct || {};
      const activeRow = scope === c.id ? 'style="background:rgba(180,35,24,0.06);"' : '';
      return `
        <tr ${activeRow} style="cursor:pointer;" onclick="FinHubRealEstate.setState({fundScope:'${c.id}'})">
          <td><strong>${esc(zh ? c.zh : c.en)}</strong> <span style="font-size:10.5px;color:var(--ink-muted);">${esc(c.tier)}</span></td>
          <td class="num"><strong>${fmtNum(r.starts, 0)}</strong> <span class="${deltaClass(yoy.newStarts)}" style="font-size:10.5px;">${fmtSigned(yoy.newStarts, 1)}</span></td>
          <td class="num"><strong>${fmtNum(r.inv, 0)}</strong> <span class="${deltaClass(yoy.reInvestment)}" style="font-size:10.5px;">${fmtSigned(yoy.reInvestment, 1)}</span></td>
          <td class="num"><strong>${fmtNum(r.val, 0)}</strong> <span class="${deltaClass(yoy.salesValue)}" style="font-size:10.5px;">${fmtSigned(yoy.salesValue, 1)}</span></td>
          <td class="num"><strong>${fmtNum(r.area, 0)}</strong> <span class="${deltaClass(yoy.salesArea)}" style="font-size:10.5px;">${fmtSigned(yoy.salesArea, 1)}</span></td>
          <td class="num">${r.ratio.toFixed(2)}×</td>
          <td class="num">¥${fmtNum(r.impliedPrice, 0)}</td>
          <td class="num ${deltaClass(r.pkVal.vsPeakPct)}">${fmtSigned(r.pkVal.vsPeakPct, 1)} <span style="font-size:10px;color:var(--ink-muted);">(${esc(r.pkVal.peakYear)})</span></td>
        </tr>
      `;
    }).join('');

    const scopeBtns = [
      { id: 'national', lbl: zh ? '全国大盘' : 'National' },
      { id: 'yrd',      lbl: zh ? '江浙沪5城汇总' : 'YRD 5-City' },
      { id: 'compare',  lbl: zh ? '多城10年对比' : 'Multi-City Compare' },
      ...cities.map((c) => ({ id: c.id, lbl: zh ? c.zh : c.en }))
    ].map((b) => `
      <button class="fhre-chip ${scope === b.id ? 'active' : ''}" onclick="FinHubRealEstate.setState({fundScope:'${b.id}'})">${esc(b.lbl)}</button>
    `).join('');

    const sortBtns = [
      { k: 'salesValue',    zh: '按销售额', en: 'Sales Value' },
      { k: 'reInvestment',  zh: '按投资额', en: 'Investment' },
      { k: 'salesArea',     zh: '按销售面积', en: 'Sales Area' },
      { k: 'newStarts',     zh: '按新开工', en: 'New Starts' },
      { k: 'startsToSales', zh: '按开售比', en: 'Starts/Sales' }
    ].map((b) => `
      <button class="fhre-chip ${sortKey === b.k ? 'active' : ''}" onclick="FinHubRealEstate.setState({fundSort:'${b.k}'})">${esc(zh ? b.zh : b.en)}</button>
    `).join('');

    const dynamicFundHtml = window.FinHubRealEstateTrends
      ? window.FinHubRealEstateTrends.renderIndicatorDynamicPlayer({
          id: 'fhdt-fundamentals-player',
          years,
          title: `${activeTitle} · 开工/投资/销售面积/销售额动态演进（${years[0]}–${years[years.length - 1]}）`,
          subtitle: zh ? '四大基本面核心指标统一自 2016 起至当前，支持播放/倍速/拖拽任意年份并随实采自动滚动' : `Starts, Investment, Sales Area & Sales Value (${years[0]}–${years[years.length - 1]})`,
          zh,
          timelineMeta: natFund.timelineMeta,
          series: [
            { label: zh ? '新开工面积' : 'New Starts', type: 'bar', color: '#DC2626', unit: uArea, values: alignSeriesDynamic(curData.newStarts, years), digits: dec },
            { label: zh ? '商品房销售面积' : 'Sales Area', type: 'bar', color: '#059669', unit: uArea, values: alignSeriesDynamic(curData.salesArea, years), digits: dec },
            { label: zh ? '开发投资额' : 'RE Investment', type: 'line', color: '#D97706', unit: uMoney, values: alignSeriesDynamic(curData.reInvestment, years), digits: dec },
            { label: zh ? '商品房销售额' : 'Sales Value', type: 'line', color: '#1D4ED8', unit: uMoney, values: alignSeriesDynamic(curData.salesValue, years), digits: dec }
          ]
        })
      : '';

    return `
      <div class="fhre-chip-row" style="margin-bottom:8px;">${scopeBtns}</div>
      <div class="fhre-kpi-grid">${kpiCards}</div>
      ${dynamicFundHtml}

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${esc(activeTitle)} · ${zh ? `近 10 年（${years[0]}–${years[years.length - 1]}）开工·投资·销售走势` : `10-Year Fundamentals Trajectory (${years[0]}–${years[years.length - 1]})`}</div>
            <div class="fhre-panel-sub">${esc(chartNote)}</div>
          </div>
        </div>
        ${chartControls}
        <div class="fhre-svg-box">${chartSvg}</div>
        <div class="fhre-legend">${chartLegend}</div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${zh ? '11 重点城市 2026 YTD 核心基本面全景对照（点击城市行下钻近10年曲线）' : '11 Focus Cities 2026 YTD Fundamentals Comparison'}</div>
            <div class="fhre-panel-sub">${zh ? '单位：面积为万㎡、金额为亿元；开售比 = 新开工面积 / 销售面积（<1.0× 代表处于去库存通道）' : 'Area in 10k sqm, Value in 100M RMB; Starts/Sales < 1.0x indicates destocking'}</div>
          </div>
          <div class="fhre-chip-row">${sortBtns}</div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th>${zh ? '城市' : 'City'}</th>
                <th class="num">${zh ? '新开工(万㎡/同比)' : 'Starts'}</th>
                <th class="num">${zh ? '开发投资(亿/同比)' : 'Invest'}</th>
                <th class="num">${zh ? '销售额(亿/同比)' : 'Sales ¥'}</th>
                <th class="num">${zh ? '销售面积(万㎡/同比)' : 'Sales ㎡'}</th>
                <th class="num">${zh ? '开售比' : 'S/S'}</th>
                <th class="num">${zh ? '推算均价' : 'Avg Px'}</th>
                <th class="num">${zh ? '销售额较10年峰值' : 'vs 10Y Peak'}</th>
              </tr>
            </thead>
            <tbody>${tableRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderChinaRankingsTab(cities, nat, zh) {
    const allRankCities = getAllRankingCities(cities);
    const totalRankCityCount = allRankCities.length;
    const rankCity = reState.rankCity || 'shanghai';
    const isNational = rankCity === 'national';
    const cityObj = isNational ? null : (allRankCities.find((c) => c.id === rankCity) || allRankCities[0]);
    const viewMode = reState.rankView || 'both';
    const projSort = reState.rankProjSort || 'salesYi';
    const rankRegion = reState.rankRegion || 'all';
    const rankQuery = String(reState.rankSearch || '').trim();

    const hotIds = ['shanghai', 'beijing', 'shenzhen', 'guangzhou', 'hangzhou', 'suzhou', 'chengdu', 'wuhan', 'chongqing', 'xiamen', 'zhuhai', 'sanya'];
    const hotCities = hotIds.map((id) => allRankCities.find((c) => c.id === id)).filter(Boolean);
    if (cityObj && !hotCities.some((c) => c.id === cityObj.id)) {
      hotCities.push(cityObj);
    }

    const cityGroups = [
      { lbl: zh ? '一线 4 城' : 'Tier-1 (4)', list: allRankCities.filter((c) => classifyRankBucket(c) === 'tier1') },
      { lbl: zh ? '长三角重点城' : 'Yangtze Delta', list: allRankCities.filter((c) => classifyRankBucket(c) === 'yrd') },
      { lbl: zh ? '粤港澳大湾区' : 'Greater Bay', list: allRankCities.filter((c) => classifyRankBucket(c) === 'gba') },
      { lbl: zh ? '华中 / 成渝 / 西南' : 'Central & SW', list: allRankCities.filter((c) => classifyRankBucket(c) === 'central_sw') },
      { lbl: zh ? '京津 / 山东 / 东北 / 西北' : 'North & NW', list: allRankCities.filter((c) => classifyRankBucket(c) === 'north_nw') },
      { lbl: zh ? '海西 / 海南自贸港' : 'Fujian & Hainan', list: allRankCities.filter((c) => classifyRankBucket(c) === 'coastal_hn') }
    ];
    const citySelectOpts = [
      `<option value="national" ${isNational ? 'selected' : ''}>🇨🇳 ${zh ? `全国房企Top10 & ${totalRankCityCount}城状元盘` : `National Top 10 & ${totalRankCityCount} Cities`}</option>`,
      ...cityGroups.map((g) => `<optgroup label="${esc(g.lbl)}">${g.list.map((c) => `<option value="${c.id}" ${rankCity === c.id ? 'selected' : ''}>${esc(zh ? `${c.zh} (${c.cluster || c.region})` : `${c.en} (${c.region})`)}</option>`).join('')}</optgroup>`)
    ].join('');

    const citySelector = `
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;width:100%;">
        <button class="fhre-chip ${isNational ? 'active' : ''}" onclick="FinHubRealEstate.setState({rankCity:'national'})">🇨🇳 ${zh ? `全国房企Top10 & ${totalRankCityCount}城状元盘` : `National Top 10 & ${totalRankCityCount} Cities`}</button>
        <select class="inp" style="width:auto;min-width:190px;padding:4px 8px;font-size:12px;height:28px;" onchange="FinHubRealEstate.setState({rankCity:this.value})">${citySelectOpts}</select>
        ${hotCities.map((c) => `<button class="fhre-chip ${rankCity === c.id ? 'active' : ''}" onclick="FinHubRealEstate.setState({rankCity:'${c.id}'})">${esc(zh ? c.zh : c.en)}</button>`).join('')}
      </div>
    `;

    const natDevsMeta = getMergedNationalTop10Developers();
    const devs = isNational ? natDevsMeta.items : (cityObj?.top10Developers || []);
    const mix = calcOwnershipMix(devs);
    const maxDevSales = Math.max(1, ...devs.map((d) => Number(d.salesYi) || 0));

    const ownStackHtml = `
      <div class="fhre-own-stack" title="${zh ? 'Top10房企销售额所有制占比' : 'Top 10 Developers Ownership Share'}">
        <div style="width:${mix.soePct}%;background:#1d4ed8;"></div>
        <div style="width:${mix.localPct}%;background:#0891b2;"></div>
        <div style="width:${mix.mixedPct}%;background:#7c3aed;"></div>
        <div style="width:${mix.privatePct}%;background:#d97706;"></div>
      </div>
      <div class="fhre-own-legend">
        <span><i class="fhre-own-dot" style="background:#1d4ed8;"></i>${zh ? '央企' : 'Central SOE'} ${mix.soePct}% (${mix.counts.soe}${zh ? '家' : ''})</span>
        <span><i class="fhre-own-dot" style="background:#0891b2;"></i>${zh ? '地方国企' : 'Local SOE'} ${mix.localPct}% (${mix.counts.local}${zh ? '家' : ''})</span>
        <span><i class="fhre-own-dot" style="background:#7c3aed;"></i>${zh ? '混合所有制' : 'Mixed'} ${mix.mixedPct}% (${mix.counts.mixed}${zh ? '家' : ''})</span>
        <span><i class="fhre-own-dot" style="background:#d97706;"></i>${zh ? '民企' : 'Private'} ${mix.privatePct}% (${mix.counts.private}${zh ? '家' : ''})</span>
      </div>
    `;

    const devRows = devs.map((d) => {
      const rCls = d.rank <= 3 ? `r${d.rank}` : '';
      const pctW = Math.max(8, Math.round(((Number(d.salesYi) || 0) / maxDevSales) * 100));
      let srcTagHtml = '';
      if (isNational) {
        if (d.sourceType === 'live_filing') {
          const tip = esc(`${d.noticeDate || ''} ${d.noticeTitle || '上市公告月度销售实采'}`.trim());
          srcTagHtml = ` <span class="fhre-tag green" title="${tip}">${zh ? '公告实采' : 'Live Filing'}</span>`;
        } else if (d.sourceType === 'kv_override') {
          const tip = esc(`管理员校正 · ${d.noticeDate || natDevsMeta.updatedAt}`);
          srcTagHtml = ` <span class="fhre-tag blue" title="${tip}">${zh ? '最新校正' : 'Updated'}</span>`;
        } else {
          srcTagHtml = ` <span class="fhre-tag" style="opacity:.72;" title="${zh ? '基准快照，等待最新月度公告披露' : 'Benchmark snapshot'}">${zh ? '基准' : 'Base'}</span>`;
        }
      }
      return `
        <tr>
          <td class="fhre-col-rank"><span class="fhre-rank-badge ${rCls}">${d.rank}</span></td>
          <td class="fhre-col-dev"><span class="fhre-dev-cell"><strong>${esc(zh ? d.name : (d.en || d.name))}</strong>${srcTagHtml}</span></td>
          <td class="fhre-col-own"><span class="fhre-own-pill ${ownershipBadgeClass(d.ownership)}">${esc(d.ownership)}</span></td>
          <td class="num">
            <div class="fhre-inline-bar-wrap">
              <div class="fhre-inline-bar"><div class="fhre-inline-bar-fill is-dev" style="width:${pctW}%"></div></div>
              <strong>${fmtNum(d.salesYi, 0)}</strong>
            </div>
          </td>
          <td class="num">${fmtNum(d.equitySalesYi, 0)}</td>
          <td class="num">${d.areaWanSqm != null ? fmtNum(d.areaWanSqm, 1) : '—'}</td>
          <td class="num"><strong>${Number(d.marketSharePct || 0).toFixed(2)}%</strong></td>
          <td class="fhre-col-rep">${esc(d.repProjects || '—')}</td>
        </tr>
      `;
    }).join('');

    if (isNational) {
      const natSalesYi = natDevsMeta.nationalSalesYi;
      const modePillHtml = natDevsMeta.mode === 'override'
        ? `<span class="fhre-pill live"><span class="fhre-dot-live"></span>${zh ? `最新月度榜已同步 (${natDevsMeta.periodLabel})` : `Synced (${natDevsMeta.periodLabel})`}</span>`
        : (natDevsMeta.liveFilingCount > 0
          ? `<span class="fhre-pill live"><span class="fhre-dot-live"></span>${zh ? `上市公告实采 ${natDevsMeta.liveFilingCount}/10 家 · ${natDevsMeta.periodLabel}` : `Live Filings ${natDevsMeta.liveFilingCount}/10`}</span>`
          : (natDevsMeta.mode === 'nbs_calibrated'
            ? `<span class="fhre-pill live"><span class="fhre-dot-live"></span>${zh ? `统计局全国总盘实时联动市占率` : `NBS Live Calibrated`}</span>`
            : `<span class="fhre-pill benchmark">${zh ? `基准快照 · ${natDevsMeta.periodLabel}` : `Benchmark · ${natDevsMeta.periodLabel}`}</span>`));

      const qLower = rankQuery.toLowerCase();
      const filteredChampCities = allRankCities.filter((c) => {
        if (!matchesRankRegionFilter(c, rankRegion)) return false;
        if (!qLower) return true;
        const p1 = (c.top10Projects || [])[0] || {};
        const hay = `${c.zh} ${c.en} ${c.region} ${c.cluster || ''} ${p1.name || ''} ${p1.district || ''} ${p1.developer || ''} ${p1.tierTag || ''}`.toLowerCase();
        return hay.includes(qLower);
      });

      const regionFilterChips = RANK_REGION_FILTERS.map((rf) => {
        const cnt = allRankCities.filter((c) => matchesRankRegionFilter(c, rf.id)).length;
        return `<button class="fhre-chip ${rankRegion === rf.id ? 'active' : ''}" onclick="FinHubRealEstate.setState({rankRegion:'${rf.id}'})">${esc(zh ? rf.zh : rf.en)} (${cnt})</button>`;
      }).join('');

      const cityChamps = filteredChampCities.length
        ? filteredChampCities.map((c, idx) => {
          const p1 = (c.top10Projects || [])[0];
          if (!p1) return '';
          return `
            <tr style="cursor:pointer;" onclick="FinHubRealEstate.setState({rankCity:'${c.id}'})">
              <td class="fhre-col-rank" style="color:var(--ink-secondary);">${idx + 1}</td>
              <td class="fhre-col-city"><strong>${esc(zh ? c.zh : c.en)}</strong> <span class="fhre-tag" style="font-size:10px;">${esc(c.cluster || c.region)}</span></td>
              <td class="fhre-col-proj"><strong>${esc(p1.name)}</strong> <span class="fhre-tier-pill">${esc(p1.tierTag)}</span></td>
              <td class="fhre-col-district">${esc(p1.district)}</td>
              <td class="fhre-col-dev">${esc(p1.developer)}</td>
              <td class="num"><strong>${fmtNum(p1.salesYi, 1)}</strong></td>
              <td class="num">${fmtNum(p1.areaWanSqm, 1)}</td>
              <td class="num">¥${fmtNum(p1.avgPriceYuan, 0)}</td>
            </tr>
          `;
        }).join('')
        : `<tr><td colspan="8" style="text-align:center;color:var(--ink-secondary);padding:18px;">${zh ? '未匹配到符合条件的城市或状元盘，请更换筛选条件' : 'No matching cities or flagship projects'}</td></tr>`;

      return `
        <div class="fhre-chip-row" style="margin-bottom:8px;">${citySelector}</div>
        <div class="fhre-kpi-grid">
          <div class="fhre-kpi-card">
            <div class="fhre-kpi-label"><span>${zh ? '全国Top10房企合计销售' : 'National Top 10 Sales'}</span></div>
            <div class="fhre-kpi-val">${fmtNum(mix.totalYi, 0)} ${zh ? '亿元' : '100M'}</div>
            <div class="fhre-kpi-sub">${zh ? `占全国商品房总盘 ${fmtNum(natSalesYi, 0)} 亿的 ${mix.cr10Pct}%` : `CR10 Share ${mix.cr10Pct}%`}</div>
          </div>
          <div class="fhre-kpi-card">
            <div class="fhre-kpi-label"><span>${zh ? '央国企金额占比 (Top10)' : 'SOE Share in Top 10'}</span></div>
            <div class="fhre-kpi-val">${(mix.soePct + mix.localPct).toFixed(1)}%</div>
            <div class="fhre-kpi-sub">${zh ? `央企 ${mix.counts.soe} 家 + 地方国企 ${mix.counts.local} 家` : `${mix.counts.soe} Central + ${mix.counts.local} Local SOEs`}</div>
          </div>
          <div class="fhre-kpi-card">
            <div class="fhre-kpi-label"><span>${zh ? `行业榜首 (${natDevsMeta.periodLabel})` : '#1 Developer'}</span></div>
            <div class="fhre-kpi-val">${esc(devs[0]?.name || '—')}</div>
            <div class="fhre-kpi-sub">${zh ? `全口径 ${fmtNum(devs[0]?.salesYi, 0)} 亿 · 权益 ${fmtNum(devs[0]?.equitySalesYi, 0)} 亿` : `${fmtNum(devs[0]?.salesYi, 0)} (100M RMB)`}</div>
          </div>
          <div class="fhre-kpi-card">
            <div class="fhre-kpi-label"><span>${zh ? '民企独苗/韧性标杆' : 'Top Private Builder'}</span></div>
            <div class="fhre-kpi-val">${esc((devs.find((d) => d.ownership === '民企') || {}).name || '滨江集团')}</div>
            <div class="fhre-kpi-sub">${zh ? '深耕杭州核心改善 · 现金流稳健' : 'Focused on Hangzhou core upgrader segment'}</div>
          </div>
        </div>

        <div class="fhre-panel">
          <div class="fhre-panel-head" style="align-items:flex-start;gap:10px;flex-wrap:wrap;">
            <div>
              <div class="fhre-panel-title" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <span>${zh ? `全国房企商品房销售 Top 10（${natDevsMeta.periodLabel} · 全口径/权益基准）` : `China National Top 10 Developers (${natDevsMeta.periodLabel})`}</span>
                ${modePillHtml}
              </div>
              <div class="fhre-panel-sub">${esc(zh ? `口径：${natDevsMeta.sourceLabel} · 最近同步：${natDevsMeta.updatedAt}（每日 08:30 / 15:00 Cron 自动巡检上市月度销售简报）` : `${natDevsMeta.sourceLabel} · Updated ${natDevsMeta.updatedAt}`)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <button class="btn-mini" onclick="FinHubRealEstate.refreshLive(true)" ${reState.loadingLive ? 'disabled' : ''}>${reState.loadingLive ? '⏳' : '🔄'} ${zh ? '刷新全国房企榜' : 'Sync Top 10'}</button>
              <button class="btn-mini" onclick="FinHubRealEstate.openPoster('china_city_top10','national')">🖼 ${zh ? '导出全国双榜海报' : 'Export National Poster'}</button>
              <button class="btn-mini" onclick="FinHubRealEstate.exportDataCsv('national')">⬇ ${zh ? '导出全国数据 (CSV)' : 'Export National CSV'}</button>
            </div>
          </div>
          ${ownStackHtml}
          <div class="fhre-table-wrap" style="margin-top:8px;">
            <table class="fhre-table">
              <thead>
                <tr>
                  <th class="fhre-col-rank">#</th>
                  <th class="fhre-col-dev">${zh ? '开发商 / 口径' : 'Developer'}</th>
                  <th class="fhre-col-own">${zh ? '属性' : 'Type'}</th>
                  <th class="num">${zh ? '全口径销售(亿)' : 'Full Sales'}</th>
                  <th class="num">${zh ? '权益销售(亿)' : 'Equity'}</th>
                  <th class="num">${zh ? '面积(万㎡)' : 'Area'}</th>
                  <th class="num">${zh ? '全国市占率' : 'Share'}</th>
                  <th>${zh ? '代表热销项目' : 'Flagship Projects'}</th>
                </tr>
              </thead>
              <tbody>${devRows}</tbody>
            </table>
          </div>
        </div>

        <div class="fhre-panel">
          <div class="fhre-panel-head" style="align-items:flex-start;gap:10px;flex-wrap:wrap;">
            <div>
              <div class="fhre-panel-title">${zh ? `全国 ${totalRankCityCount} 重点城市 2026 YTD 单盘销售状元巡礼（点击任意城市下钻该城完整双 Top 10）` : `${totalRankCityCount} Focus Cities #1 Best-Selling Projects`}</div>
              <div class="fhre-panel-sub">${zh ? `全覆盖一线 4 城 + 15 新一线 + 强二线及珠海/三亚特色楼市，共 ${totalRankCityCount} 城 × 双 Top 10（${totalRankCityCount * 10} 个热销盘）` : `Covers ${totalRankCityCount} benchmark cities with full dual Top 10 drill-down`}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <input id="fhre-rank-search" type="text" class="inp" style="width:205px;height:28px;font-size:12px;padding:3px 9px;" placeholder="${zh ? '🔍 搜城市 / 状元盘 / 板块 / 房企...' : 'Search city / project / dev...'}" value="${esc(rankQuery)}" oncompositionstart="FinHubRealEstate.onRankSearchCompStart()" oncompositionend="FinHubRealEstate.onRankSearchCompEnd(this.value)" oninput="FinHubRealEstate.setRankSearch(this.value, event)" />
              <button class="btn-mini" onclick="FinHubRealEstate.openPoster('china_city_top10','national')">🖼 ${zh ? `导出全国${totalRankCityCount}城双榜海报` : 'Export National Poster'}</button>
            </div>
          </div>
          <div class="fhre-chip-row" style="margin-bottom:8px;">${regionFilterChips}</div>
          <div class="fhre-table-wrap">
            <table class="fhre-table">
              <thead>
                <tr>
                  <th class="fhre-col-rank">#</th>
                  <th class="fhre-col-city">${zh ? '城市 / 区域' : 'City'}</th>
                  <th>${zh ? '状元项目' : '#1 Project'}</th>
                  <th>${zh ? '所在板块' : 'District'}</th>
                  <th class="fhre-col-dev">${zh ? '开发商' : 'Developer'}</th>
                  <th class="num">${zh ? '销售额(亿)' : 'Sales(100M)'}</th>
                  <th class="num">${zh ? '面积(万㎡)' : 'Area(10k㎡)'}</th>
                  <th class="num">${zh ? '均价(元/㎡)' : 'Avg Price'}</th>
                </tr>
              </thead>
              <tbody>${cityChamps}</tbody>
            </table>
          </div>
        </div>
      `;
    }

    // Individual City Dual Top 10 View
    const projectsRaw = (cityObj?.top10Projects || []).slice();
    const projects = projectsRaw.sort((a, b) => {
      if (projSort === 'areaWanSqm') return (b.areaWanSqm || 0) - (a.areaWanSqm || 0);
      if (projSort === 'avgPriceYuan') return (b.avgPriceYuan || 0) - (a.avgPriceYuan || 0);
      return (b.salesYi || 0) - (a.salesYi || 0);
    });
    const maxProjSales = Math.max(1, ...projects.map((p) => Number(p.salesYi) || 0));
    const top10ProjSum = projects.reduce((s, p) => s + (Number(p.salesYi) || 0), 0);
    const citySalesTotal = Number(cityObj?.salesValueYi ?? cityObj?.fundamentals10y?.salesValueYi?.[10]) || 1;
    const cityAreaTotal = Number(cityObj?.salesAreaWanSqm ?? cityObj?.fundamentals10y?.salesAreaWanSqm?.[10]) || 0;
    const citySalesYoy = cityObj?.salesYoyPct ?? cityObj?.fundamentals10y?.ytdYoyPct?.salesValue;
    const top10ProjShare = ((top10ProjSum / citySalesTotal) * 100).toFixed(1);

    const projRows = projects.map((p, idx) => {
      const displayRank = projSort === 'salesYi' ? p.rank : (idx + 1);
      const rCls = displayRank <= 3 ? `r${displayRank}` : '';
      const pctW = Math.max(8, Math.round(((Number(p.salesYi) || 0) / maxProjSales) * 100));
      return `
        <tr>
          <td class="fhre-col-rank"><span class="fhre-rank-badge ${rCls}">${displayRank}</span></td>
          <td class="fhre-col-proj"><strong>${esc(p.name)}</strong> <span class="fhre-tier-pill">${esc(p.tierTag)}</span></td>
          <td class="fhre-col-district">${esc(p.district)}</td>
          <td class="fhre-col-dev">${esc(p.developer)}</td>
          <td class="num">
            <div class="fhre-inline-bar-wrap">
              <div class="fhre-inline-bar"><div class="fhre-inline-bar-fill" style="width:${pctW}%"></div></div>
              <strong>${fmtNum(p.salesYi, 1)}</strong>
            </div>
          </td>
          <td class="num">${fmtNum(p.areaWanSqm, 1)}</td>
          <td class="num">¥${fmtNum(p.avgPriceYuan, 0)}</td>
        </tr>
      `;
    }).join('');

    const viewBtns = [
      { id: 'both',       zh: '双榜全景', en: 'Both Lists' },
      { id: 'projects',   zh: '仅看热销项目Top10', en: 'Projects Only' },
      { id: 'developers', zh: '仅看开发商Top10', en: 'Developers Only' }
    ].map((b) => `<button class="fhre-chip ${viewMode === b.id ? 'active' : ''}" onclick="FinHubRealEstate.setState({rankView:'${b.id}'})">${esc(zh ? b.zh : b.en)}</button>`).join('');

    const projSortBtns = [
      { k: 'salesYi',      zh: '按销售额', en: 'Sales ¥' },
      { k: 'areaWanSqm',   zh: '按面积', en: 'Area' },
      { k: 'avgPriceYuan', zh: '按均价', en: 'Avg Price' }
    ].map((b) => `<button class="fhre-chip ${projSort === b.k ? 'active' : ''}" onclick="FinHubRealEstate.setState({rankProjSort:'${b.k}'})">${esc(zh ? b.zh : b.en)}</button>`).join('');

    const projectsPanel = `
      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">🏅 ${esc(zh ? `${cityObj.zh} 2026 YTD 地产销售项目 Top 10` : `${cityObj.en} Top 10 Projects (2026 YTD)`)}</div>
            <div class="fhre-panel-sub">${zh ? `Top10 合计 ${fmtNum(top10ProjSum, 1)} 亿，占全市商品房销售额 ${top10ProjShare}%` : `Top 10 total ${fmtNum(top10ProjSum, 1)} (100M RMB), ${top10ProjShare}% of city sales`}</div>
          </div>
          <div class="fhre-chip-row">${projSortBtns}</div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th class="fhre-col-rank">#</th>
                <th>${zh ? '项目案名' : 'Project'}</th>
                <th>${zh ? '板块' : 'District'}</th>
                <th class="fhre-col-dev">${zh ? '开发商' : 'Developer'}</th>
                <th class="num">${zh ? '销售额(亿)' : 'Sales(100M)'}</th>
                <th class="num">${zh ? '面积(万㎡)' : 'Area(10k㎡)'}</th>
                <th class="num">${zh ? '均价(元/㎡)' : 'Avg Px'}</th>
              </tr>
            </thead>
            <tbody>${projRows}</tbody>
          </table>
        </div>
      </div>
    `;

    const developersPanel = `
      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">🏢 ${esc(zh ? `${cityObj.zh} 2026 YTD 房企销售 Top 10` : `${cityObj.en} Top 10 Developers (2026 YTD)`)}</div>
            <div class="fhre-panel-sub">${zh ? `Top10 合计 ${fmtNum(mix.totalYi, 0)} 亿 · 城市集中度 CR10 = ${mix.cr10Pct}%` : `Top 10 total ${fmtNum(mix.totalYi, 0)} (100M RMB) · CR10 ${mix.cr10Pct}%`}</div>
          </div>
        </div>
        ${ownStackHtml}
        <div class="fhre-table-wrap" style="margin-top:8px;">
          <table class="fhre-table">
            <thead>
              <tr>
                <th class="fhre-col-rank">#</th>
                <th class="fhre-col-dev">${zh ? '开发商' : 'Developer'}</th>
                <th class="fhre-col-own">${zh ? '属性' : 'Type'}</th>
                <th class="num">${zh ? '全口径(亿)' : 'Full'}</th>
                <th class="num">${zh ? '权益(亿)' : 'Equity'}</th>
                <th class="num">${zh ? '面积(万㎡)' : 'Area'}</th>
                <th class="num">${zh ? '市占率' : 'Share'}</th>
                <th>${zh ? '代表项目' : 'Flagship'}</th>
              </tr>
            </thead>
            <tbody>${devRows}</tbody>
          </table>
        </div>
      </div>
    `;

    return `
      <div class="fhre-chip-row" style="margin-bottom:8px;">${citySelector}</div>
      <div class="fhre-kpi-grid">
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${esc(zh ? `${cityObj.zh} 全市销售额 (2026YTD)` : `${cityObj.en} City Sales`)}</span></div>
          <div class="fhre-kpi-val">${fmtNum(citySalesTotal, 0)} ${zh ? '亿元' : '100M'}</div>
          <div class="fhre-kpi-sub">${zh ? `同比 ${fmtSigned(citySalesYoy, 1)} · 销售面积 ${fmtNum(cityAreaTotal, 0)} 万㎡` : `YoY ${fmtSigned(citySalesYoy, 1)}`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '单盘销冠 (Top 1)' : '#1 Project'}</span></div>
          <div class="fhre-kpi-val">${esc(cityObj.top10Projects?.[0]?.name || '—')}</div>
          <div class="fhre-kpi-sub">${zh ? `${fmtNum(cityObj.top10Projects?.[0]?.salesYi, 1)} 亿 · ¥${fmtNum(cityObj.top10Projects?.[0]?.avgPriceYuan, 0)}/㎡` : `${fmtNum(cityObj.top10Projects?.[0]?.salesYi, 1)} (100M)`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '房企榜首 / CR10 集中度' : '#1 Dev / CR10'}</span></div>
          <div class="fhre-kpi-val">${esc(devs[0]?.name || '—')} · ${mix.cr10Pct}%</div>
          <div class="fhre-kpi-sub">${zh ? `榜首全口径 ${fmtNum(devs[0]?.salesYi, 0)} 亿 · 占全市 ${Number(devs[0]?.marketSharePct || 0).toFixed(1)}%` : `${fmtNum(devs[0]?.salesYi, 0)} (100M)`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '央国企 vs 民企格局' : 'SOE vs Private Mix'}</span></div>
          <div class="fhre-kpi-val">${(mix.soePct + mix.localPct).toFixed(0)}% / ${mix.privatePct.toFixed(0)}%</div>
          <div class="fhre-kpi-sub">${zh ? `央国企 ${mix.counts.soe + mix.counts.local} 家 · 混合 ${mix.counts.mixed} 家 · 民企 ${mix.counts.private} 家` : `SOE ${mix.counts.soe + mix.counts.local} · Mixed ${mix.counts.mixed} · Priv ${mix.counts.private}`}</div>
        </div>
      </div>

      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:8px;">
        <div class="fhre-chip-row">${viewBtns}</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-mini" onclick="FinHubRealEstate.openPoster('china_city_top10','${cityObj.id}')">🖼 ${zh ? `导出${cityObj.zh}双Top10海报` : `Export ${cityObj.en} Poster`}</button>
          <button class="btn-mini" onclick="FinHubRealEstate.openPoster('china_city_top10','national')">🇨🇳 ${zh ? '导出全国双榜海报' : 'Export National Poster'}</button>
          <button class="btn-mini" onclick="FinHubRealEstate.exportDataCsv('${cityObj.id}')">⬇ ${zh ? `导出${cityObj.zh}数据 (CSV)` : `${cityObj.en} CSV`}</button>
          <button class="btn-mini" onclick="FinHubRealEstate.exportDataCsv('national')">⬇ ${zh ? '导出全国数据 (CSV)' : 'National CSV'}</button>
        </div>
      </div>

      ${viewMode === 'projects' ? projectsPanel : (viewMode === 'developers' ? developersPanel : `<div class="fhre-rank-stack">${projectsPanel}${developersPanel}</div>`)}
    `;
  }

  function getMergedUsData() {
    const base = reState.usBase;
    if (!base) return null;
    const kpis = { ...(base.overviewKpis || {}) };
    const usPulse = reState.liveData?.globalLive?.usPulse || {};
    let liveCount = 0;
    if (Number.isFinite(usPulse?.mortgage30y?.value)) {
      kpis.marketMortgage30yPct = usPulse.mortgage30y.value;
      kpis.lockInSpreadPct = Number((kpis.marketMortgage30yPct - (kpis.avgEffectiveMortgagePct || 4.15)).toFixed(2));
      liveCount++;
    }
    if (Number.isFinite(usPulse?.medianPrice?.value)) {
      kpis.medianHomePriceUsd = Math.round(usPulse.medianPrice.value);
      liveCount++;
    }
    if (Number.isFinite(usPulse?.housingStarts?.value)) {
      kpis.housingStartsK = Math.round(usPulse.housingStarts.value);
      liveCount++;
    }
    return { ...base, overviewKpis: kpis, livePulseCount: liveCount };
  }

  function renderUsModelTab(us, zh) {
    const om = us.operatingModel || {};
    const triCards = (om.ironTriangle || []).map((t) => `
      <div class="fhre-us-tri-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span class="fhre-us-badge" style="margin-bottom:0;">${esc(t.step)}</span>
          <span class="fhre-pill">${esc(t.metric)}</span>
        </div>
        <div style="font-size:13.5px;font-weight:800;color:var(--ink-primary);">${esc(t.titleZh)}</div>
        <div style="font-size:12px;color:var(--ink-secondary);line-height:1.58;">${esc(t.summaryZh)}</div>
      </div>
    `).join('');

    const pillarCards = (om.pillars || []).map((p) => `
      <div class="fhre-us-pillar-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:4px;">
          <span class="fhre-tier-pill" style="background:rgba(29,78,216,0.11);color:#1d4ed8;">${esc(p.tag)}</span>
          <span class="mono" style="font-size:11px;font-weight:700;color:var(--ink-secondary);">${esc(p.metricBadge)}</span>
        </div>
        <div style="font-size:13.5px;font-weight:800;color:var(--ink-primary);">${esc(p.titleZh)}</div>
        <ul class="fhre-us-pillar-list">
          ${(p.highlights || []).map((h) => `<li>${esc(h)}</li>`).join('')}
        </ul>
      </div>
    `).join('');

    const matrixRows = (om.cnUsComparisonMatrix || []).map((m) => `
      <tr>
        <td><strong>${esc(m.dimension)}</strong></td>
        <td style="font-size:11.8px;line-height:1.48;">${esc(m.usModel)}</td>
        <td style="font-size:11.8px;line-height:1.48;color:var(--ink-secondary);">${esc(m.cnModel)}</td>
        <td style="font-size:11.8px;line-height:1.48;color:#1d4ed8;font-weight:600;">${esc(m.cnEvolutionTrend)}</td>
      </tr>
    `).join('');

    return `
      <div class="fhre-us-banner">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
          <div>
            <span class="fhre-us-badge">🇺🇸 ${zh ? '美国房地产专题深度研报 · 结构与运行机制' : 'US Real Estate Deep Dive · Structure & Operating Model'}</span>
            <div class="fhre-panel-title" style="margin-bottom:4px;">${zh ? '全球最成熟的“存量二手 + MBS 证券化 + 地方房产税”三支柱闭环体系' : 'Stock-Dominated + MBS Securitized + Property-Tax Closed-Loop System'}</div>
          </div>
          <button class="btn-mini" onclick="FinHubRealEstate.openPoster('us_model_report')">🖼 ${zh ? '导出美国地产运行模式海报' : 'Export US Model Poster'}</button>
        </div>
        <div style="font-size:12px;color:var(--ink-secondary);line-height:1.58;">${zh ? '与传统“卖地—预售—高杠杆开发”的增量模式不同，美国 51.8 万亿美元住宅市场以 84% 存量二手为核心，通过两房 30 年固息 MBS 隔离银行风险、以地方房产税构建学区永续财政、以轻资产建商与 1.48 万亿美元公开 REITs 承接开发与长租运营。' : 'Backed by $51.8T housing equity, 84% existing-home turnover, 30Y fixed GSE MBS, local property taxes (72% of local tax revenue), asset-light builders, and $1.48T public REITs.'}</div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${zh ? '一、美国房地产运行机制“铁三角”闭环' : '1. US Real Estate Operating Model Iron Triangle'}</div>
            <div class="fhre-panel-sub">${zh ? '金融证券化 × 财税供给约束 × 存量与机构化流通，决定了美国高利率下“缩量不崩价”的独特韧性' : 'Securitized 30Y fixed finance, property-tax/zoning constraints, and stock-driven liquidity'}</div>
          </div>
        </div>
        <div class="fhre-us-triangle">${triCards}</div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${zh ? '二、四大底层支柱深度拆解（市场 · 金融 · 房企/REITs · 税制）' : '2. Four Structural Pillars Deep Dive'}</div>
            <div class="fhre-panel-sub">${zh ? '从 MLS 透明交易、次贷后 765+ FICO 风控到轻资产期权拿地与跨州税收人口迁移' : 'MLS transparency, post-GFC underwriting, asset-light optioned land, and interstate tax migration'}</div>
          </div>
        </div>
        <div class="fhre-us-pillars">${pillarCards}</div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${zh ? '三、中美房地产运行模式 8 维核心对比矩阵' : '3. US vs China Real Estate 8-Dimension Model Comparison'}</div>
            <div class="fhre-panel-sub">${zh ? '对比制度底层差异，看清中国从增量开发时代迈向存量运营时代的演进方向' : 'Structural divergence and China evolution path from new-build to stock-led equilibrium'}</div>
          </div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th style="min-width:110px;">${zh ? '核心维度' : 'Dimension'}</th>
                <th>${zh ? '美国成熟运行模式' : 'US Mature Model'}</th>
                <th>${zh ? '中国现行/历史模式' : 'China Historical / Current'}</th>
                <th>${zh ? '中国中长期演进方向' : 'China Evolution Trend'}</th>
              </tr>
            </thead>
            <tbody>${matrixRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderUsChinaStageTab(us, zh) {
    const sc = us.stageComparison || {};
    const s = sc.series || {};
    const pk = sc.peakAligned || {};
    const mode = reState.usStageMode || 'nominal';

    let chartTitle = '';
    let chartSub = '';
    let chartSvg = '';
    let chartLegend = '';

    if (mode === 'peak_clearing') {
      chartTitle = zh ? '中美楼市见顶出清路径对照（美国 2006=100 vs 中国 2021=100，T-4 → T+10）' : 'US 2006 vs China 2021 Peak-Aligned Clearing Path (T0=100)';
      chartSub = zh ? '美国次贷周期在 T+5（2011–2012）触及 -26.8% 大底后开启 14 年长牛；中国当前行至 T+5（2026），正步入底部磨合区' : 'US hit -26.8% trough at T+5 before rebounding; China is now at T+5 (2026)';
      const series = [
        { label: zh ? '美国全国 (2006=100)' : 'US National (2006=100)', shortLabel: 'US全国', values: pk.usSubprimeNational || [], color: '#1D4ED8', width: 2.5 },
        { label: zh ? '美国核心都市 (2006=100)' : 'US Core Metros', shortLabel: 'US核心', values: pk.usSubprimeCore || [], color: '#0891B2', width: 2.0, dashed: true },
        { label: zh ? '中国全国 (2021=100)' : 'CN National (2021=100)', shortLabel: '中国全国', values: pk.chinaNational || [], color: '#B42318', width: 2.8 },
        { label: zh ? '中国一线 (2021=100)' : 'CN Tier-1 (2021=100)', shortLabel: '中国一线', values: pk.chinaTier1 || [], color: '#D97706', width: 2.2 },
        { label: zh ? '中国强二线 (2021=100)' : 'CN Tier-2 (2021=100)', shortLabel: '中国二线', values: pk.chinaTier2 || [], color: '#7C3AED', width: 1.9, dashed: true }
      ];
      chartSvg = buildMultiLineSvg(pk.offsets || [], series, { height: 270, baseline: 100, yFormat: (v) => v.toFixed(0) });
      chartLegend = series.map((it) => `<span class="fhre-legend-item"><span class="fhre-swatch" style="background:${it.color};"></span>${esc(it.label)}</span>`).join('');
    } else {
      const isReal = mode === 'real';
      chartTitle = zh
        ? `中美同发展阶段 30 年走势对照（${isReal ? '实际房价指数 · 扣除CPI' : '名义房价指数'}，起点 Y0=100）`
        : `US vs China 30-Year Development-Stage Comparison (${isReal ? 'Real' : 'Nominal'}, Y0=100)`;
      chartSub = zh
        ? '中国基准：1998商品房开启→2026（Y0–Y28）｜美国主锚：1950–1980 工业化城镇化跃升30年｜美国副锚：1996–2026 金融化与次贷出清30年'
        : 'China 1998-2026 (Y0-Y28) vs US Growth Stage (1950-1980) & Financialized Cycle (1996-2026)';
      const labels = (sc.offsetLabels || []).map((o, i) => `${o}/${(sc.chinaYears?.[i] || '').slice(-2)}`);
      const series = isReal ? [
        { label: zh ? '中国一线实际 (1998–2026)' : 'CN Tier-1 Real (98-26)', shortLabel: '中国一线', values: s.chinaTier1Real || [], color: '#D97706', width: 2.5 },
        { label: zh ? '中国全国实际 (1998–2026)' : 'CN National Real (98-26)', shortLabel: '中国全国', values: s.chinaNationalReal || [], color: '#B42318', width: 2.8 },
        { label: zh ? '美国增长期实际 (1950–1980 主锚)' : 'US 1950-1980 Real', shortLabel: '美50-80', values: s.us1950Real || [], color: '#1D4ED8', width: 2.4 },
        { label: zh ? '美国金融期实际 (1996–2026 副锚)' : 'US 1996-2026 Real', shortLabel: '美96-26', values: s.us1996Real || [], color: '#059669', width: 2.0, dashed: true }
      ] : [
        { label: zh ? '美国增长期名义 (1950–1980 主锚)' : 'US 1950-1980 Nominal', shortLabel: '美50-80', values: s.us1950Nominal || [], color: '#1D4ED8', width: 2.5 },
        { label: zh ? '中国全国名义 (1998–2026 商品房)' : 'CN 1998-2026 Nominal', shortLabel: '中国全国', values: s.chinaNationalNominal || [], color: '#B42318', width: 2.8 },
        { label: zh ? '美国金融期名义 (1996–2026 副锚)' : 'US 1996-2026 Nominal', shortLabel: '美96-26', values: s.us1996Nominal || [], color: '#059669', width: 2.1, dashed: true }
      ];
      chartSvg = buildMultiLineSvg(labels, series, { height: 270, baseline: 100, yFormat: (v) => v.toFixed(0) });
      chartLegend = series.map((it) => `<span class="fhre-legend-item"><span class="fhre-swatch" style="background:${it.color};"></span>${esc(it.label)}</span>`).join('');
    }

    const diagCards = (sc.stageDiagnosis || []).map((d) => `
      <div class="fhre-driver-card" style="border-left:3px solid #1d4ed8;">
        <div class="fhre-driver-title">${esc(d.titleZh)}</div>
        <div class="fhre-driver-body">${esc(d.bodyZh)}</div>
      </div>
    `).join('');

    const coordRows = (sc.stageCoordinates || []).map((c) => `
      <tr>
        <td><strong>${esc(c.metric)}</strong></td>
        <td class="num">${esc(c.us1950)}</td>
        <td class="num">${esc(c.us1980)}</td>
        <td class="num">${esc(c.us2006)}</td>
        <td class="num">${esc(c.us2026)}</td>
        <td class="num" style="color:var(--accent-cn);font-weight:800;">${esc(c.cn2026)}</td>
        <td style="font-size:11.6px;color:var(--ink-secondary);">${esc(c.locateZh)}</td>
      </tr>
    `).join('');

    return `
      <div class="fhre-us-banner">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;flex-wrap:wrap;">
          <div>
            <span class="fhre-us-badge">🧭 ${zh ? '中国 2026（商品房第 28 年）阶段坐标：美国 1978–1982 存量拐点 × 2010–2012 出清下半场' : 'China 2026 Coordinate: US 1978-82 Stock Pivot × 2010-12 Clearing Phase'}</span>
            <div class="fhre-panel-title" style="margin-bottom:4px;">${zh ? '中美楼市同发展阶段 30 年走势双锚对照（中国 1998–2026 vs 美国 1950–1980 & 1996–2026）' : 'US vs China 30-Year Development-Stage Dual-Anchor Comparison'}</div>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button class="btn-mini" onclick="FinHubRealEstate.setState({scope:'china',chinaTab:'jpcompare'})">🇯🇵 ${zh ? '对比中日30年' : 'Compare CN-JP'}</button>
            <button class="btn-mini" onclick="FinHubRealEstate.openPoster('cn_us_cycle_outlook')">🖼 ${zh ? '导出中美对照与预判海报' : 'Export US-CN Outlook Poster'}</button>
          </div>
        </div>
        <div style="font-size:12px;color:var(--ink-secondary);line-height:1.56;">${esc(pk.noteZh || '')}</div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${esc(chartTitle)}</div>
            <div class="fhre-panel-sub">${esc(chartSub)}</div>
          </div>
          <div class="fhre-controls">
            <button class="fhre-chip ${mode === 'nominal' ? 'active' : ''}" onclick="FinHubRealEstate.setState({usStageMode:'nominal'})">📈 ${zh ? '同阶段名义30年' : 'Stage Nominal 30Y'}</button>
            <button class="fhre-chip ${mode === 'real' ? 'active' : ''}" onclick="FinHubRealEstate.setState({usStageMode:'real'})">🧮 ${zh ? '同阶段实际30年(扣CPI)' : 'Stage Real 30Y'}</button>
            <button class="fhre-chip ${mode === 'peak_clearing' ? 'active' : ''}" onclick="FinHubRealEstate.setState({usStageMode:'peak_clearing'})">🎯 ${zh ? '见顶出清对齐 (T0→T+10)' : 'Peak Clearing (T0→T+10)'}</button>
          </div>
        </div>
        <div class="fhre-svg-box">${chartSvg}</div>
        <div class="fhre-legend">${chartLegend}</div>
      </div>

      <div class="fhre-drivers-grid">${diagCards}</div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${zh ? '中美发展阶段 6 大硬指标坐标定位表（美国 1950→2026 vs 中国 2026）' : '6-Metric Macro Stage Coordinate Table (US 1950-2026 vs China 2026)'}</div>
            <div class="fhre-panel-sub">${zh ? '横跨城镇化率、存量二手占比、人均面积、居民杠杆、千人新开工与租售利差，精准锚定中国当前所处历史区间' : 'Locating China 2026 against US historical milestones across 6 structural anchors'}</div>
          </div>
        </div>
        <div class="fhre-table-wrap">
          <table class="fhre-table">
            <thead>
              <tr>
                <th>${zh ? '结构性指标' : 'Metric'}</th>
                <th class="num">US 1950</th>
                <th class="num">US 1980</th>
                <th class="num">US 2006</th>
                <th class="num">US 2026</th>
                <th class="num">${zh ? '中国 2026' : 'China 2026'}</th>
                <th>${zh ? '阶段定位与核心含义' : 'Stage Diagnosis'}</th>
              </tr>
            </thead>
            <tbody>${coordRows}</tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderUsCitiesOutlookTab(us, zh) {
    const cm = us.coreMetros || {};
    const metros = cm.metros || [];
    const out = us.chinaOutlook || {};
    const selected = reState.usSelectedMetros && reState.usSelectedMetros.length ? reState.usSelectedMetros : metros.map((m) => m.id);
    const activeMetros = metros.filter((m) => selected.includes(m.id));

    const chartSeries = [
      ...activeMetros.map((m) => ({
        label: `${m.zh} (${m.index1996[m.index1996.length - 1]})`,
        shortLabel: m.zh.replace('都市圈', ''),
        values: m.index1996,
        color: m.color,
        width: 2.3
      })),
      {
        label: zh ? '全美均值 (参考线)' : 'US National Avg',
        shortLabel: '全美均值',
        values: cm.usNationalRef || [],
        color: '#111827',
        width: 1.8,
        dashed: true
      }
    ];
    const metroSvg = buildMultiLineSvg(cm.yearLabels || [], chartSeries, { height: 280, baseline: 100, yFormat: (v) => v.toFixed(0) });
    const metroChips = metros.map((m) => {
      const on = selected.includes(m.id);
      return `<button class="fhre-chip ${on ? 'active' : ''}" style="${on ? `border-color:${m.color};background:${m.color};color:#fff;` : ''}" onclick="FinHubRealEstate.toggleUsMetro('${m.id}')">${esc(m.zh)}</button>`;
    }).join('');

    const metroRows = metros.map((m) => {
      const endIdx = m.index1996[m.index1996.length - 1];
      return `<tr>
        <td><strong style="color:${m.color};">${esc(m.zh)}</strong><div style="font-size:10.5px;color:var(--ink-muted);">${esc(m.archetypeZh)}</div></td>
        <td class="num"><strong>${endIdx}</strong></td>
        <td class="num ${deltaClass(m.cagr30yPct)}"><strong>+${m.cagr30yPct.toFixed(1)}%</strong></td>
        <td class="num fhre-neg">${m.gfcDrawdownPct.toFixed(1)}%</td>
        <td class="num ${deltaClass(m.post2022ChangePct)}">${fmtSigned(m.post2022ChangePct, 1)}</td>
        <td class="num">${fmtGlobalPrice(m.corePriceUsdSqm)}</td>
        <td class="num">${m.grossRentalYieldPct.toFixed(1)}%</td>
        <td style="font-size:11.5px;">${esc(m.supplyElasticity)}</td>
        <td><span class="fhre-tier-pill">${esc(m.cnMirror)}</span></td>
      </tr>`;
    }).join('');

    const signalCards = (out.bottomSignals || []).map((sig) => `
      <div class="fhre-signal-card">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="font-size:12.5px;color:var(--ink-primary);">${esc(sig.signalZh)}</strong>
          <span class="fhre-pill live">${esc(sig.statusZh)}</span>
        </div>
        <div class="mono" style="font-size:11.5px;margin-top:5px;color:var(--ink-primary);font-weight:700;">${zh ? '现状：' : 'Now: '}${esc(sig.current)}</div>
        <div style="font-size:11px;color:var(--ink-muted);">${zh ? '企稳阈值：' : 'Target: '}${esc(sig.threshold)}</div>
        <div class="fhre-progress-track"><div class="fhre-progress-fill" style="width:${sig.progressPct}%;"></div></div>
        <div style="font-size:11.5px;color:var(--ink-secondary);line-height:1.48;">${esc(sig.detailZh)}</div>
      </div>
    `).join('');

    const mappingCards = (out.archetypeMappings || []).map((mp) => `
      <div class="fhre-outlook-card" style="border-left-color:${mp.color};">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;">
          <span style="font-size:11px;font-weight:800;color:${mp.color};">${esc(mp.tierZh)}</span>
          <span class="fhre-pill">${esc(mp.horizonTag)}</span>
        </div>
        <div style="font-size:15px;font-weight:800;color:var(--ink-primary);">${esc(mp.cnCities)}</div>
        <div style="font-size:11.5px;font-weight:700;color:var(--ink-secondary);">${esc(mp.usMirror)}</div>
        <div style="font-size:12px;font-weight:700;color:${mp.color};background:rgba(128,128,128,0.06);padding:6px 8px;border-radius:4px;">${zh ? '5–10年走势预判：' : '5-10Y Outlook: '}${esc(mp.outlook5to10y)}</div>
        <div style="font-size:11.8px;color:var(--ink-secondary);line-height:1.52;">${esc(mp.logicZh)}</div>
      </div>
    `).join('');

    const shiftCards = (out.structuralShifts || []).map((sh) => `
      <div class="fhre-driver-card">
        <div class="fhre-driver-title">${esc(sh.titleZh)}</div>
        <div class="fhre-driver-body">${esc(sh.descZh)}</div>
      </div>
    `).join('');

    return `
      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${zh ? '一、美国 8 大代表性核心都市圈 30 年分化轨迹（1996–2026，1996=100）' : '1. 8 Representative US Core Metros 30-Year Divergence (1996=100)'}</div>
            <div class="fhre-panel-sub">${zh ? '同样处于美国同一宏观与货币框架，30 年后洛杉矶/迈阿密涨超 5 倍、纽约低波创新高、奥斯汀受高供给压回、芝加哥/底特律长期跑输' : 'Massive 30Y divergence across 8 US metros reveals supply elasticity, industry vitality, and tax migration laws'}</div>
          </div>
          <button class="btn-mini" onclick="FinHubRealEstate.openPoster('cn_us_cycle_outlook')">🖼 ${zh ? '导出中美对照与预判海报' : 'Export US-CN Outlook Poster'}</button>
        </div>
        <div class="fhre-controls" style="margin-bottom:8px;">${metroChips}</div>
        <div class="fhre-svg-box">${metroSvg}</div>
        <div class="fhre-table-wrap" style="margin-top:10px;">
          <table class="fhre-table">
            <thead>
              <tr>
                <th>${zh ? '美国都市圈 · 原型' : 'US Metro · Archetype'}</th>
                <th class="num">${zh ? '30年指数' : '30Y Idx'}</th>
                <th class="num">30Y CAGR</th>
                <th class="num">${zh ? '08次贷回撤' : '08 GFC DD'}</th>
                <th class="num">${zh ? '22年后涨跌' : 'Post-22'}</th>
                <th class="num">${zh ? '核心均价' : 'Core Price'}</th>
                <th class="num">${zh ? '毛租金' : 'Yield'}</th>
                <th>${zh ? '土地供给弹性' : 'Supply Elasticity'}</th>
                <th>${zh ? '中国映射城市' : 'China Mirror'}</th>
              </tr>
            </thead>
            <tbody>${metroRows}</tbody>
          </table>
        </div>
      </div>

      <div class="fhre-us-banner">
        <span class="fhre-us-badge">🔮 ${zh ? '以美为镜 · 中国楼市未来 5–10 年走势预判体系' : 'US-to-China 5-10Y Strategic Forecast'}</span>
        <div class="fhre-panel-title" style="margin-bottom:8px;">${esc(out.headlineZh || '')}</div>
        <div class="fhre-signal-grid">${signalCards}</div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${zh ? '二、美国都市原型 → 中国 4 类城市未来 5–10 年分层预判' : '2. US Metro Archetypes → China 4-Tier 5-10Y Outlook'}</div>
            <div class="fhre-panel-sub">${zh ? '决定未来 10 年房价分化的三把标尺：土地供给稀缺度 × 高薪产业造血能力 × 净人口/资本流入方向' : 'Supply scarcity × high-income industry vitality × net migration determine 10Y divergence'}</div>
          </div>
        </div>
        <div class="fhre-outlook-grid">${mappingCards}</div>
      </div>

      <div class="fhre-panel">
        <div class="fhre-panel-head">
          <div>
            <div class="fhre-panel-title">${zh ? '三、行业运行模式 4 大结构性演进预判' : '3. Four Structural Industry Model Shifts Ahead'}</div>
            <div class="fhre-panel-sub">${zh ? '从美国 1980s 后 40 年演进规律推演中国地产下一个十年的商业模式重构' : 'From new-build leverage to stock turnover, asset-light builders, public REITs, and cashflow pricing'}</div>
          </div>
        </div>
        <div class="fhre-drivers-grid">${shiftCards}</div>
      </div>
    `;
  }

  function renderUsScope(zh) {
    const us = getMergedUsData();
    if (!us) {
      return `<div style="padding:24px;text-align:center;color:var(--ink-secondary);">⏳ ${zh ? '正在加载美国房地产专题数据...' : 'Loading US Real Estate Deep Dive...'}</div>`;
    }
    const k = us.overviewKpis || {};
    const kpis = `
      <div class="fhre-kpi-grid">
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '美国住宅总市值 / 综合LTV' : 'US Housing Value / LTV'}</span><span class="fhre-pill">STOCK</span></div>
          <div class="fhre-kpi-val">$${Number(k.totalHousingValueUsdTn || 51.8).toFixed(1)}T</div>
          <div class="fhre-kpi-sub">${zh ? `按揭余额 $${k.mortgageDebtUsdTn}T · 综合LTV仅 ${k.aggregateLtvPct}%` : `Debt $${k.mortgageDebtUsdTn}T · Agg LTV ${k.aggregateLtvPct}%`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '30年固定按揭利率' : '30Y Fixed Mortgage'}</span><span class="fhre-pill ${us.livePulseCount > 0 ? 'live' : 'benchmark'}">${us.livePulseCount > 0 ? 'FRED LIVE' : 'BENCHMARK'}</span></div>
          <div class="fhre-kpi-val">${Number(k.marketMortgage30yPct || 6.25).toFixed(2)}%</div>
          <div class="fhre-kpi-sub">${zh ? `存量有效利率 ${k.avgEffectiveMortgagePct}% · 锁死利差 +${k.lockInSpreadPct}%` : `Effective ${k.avgEffectiveMortgagePct}% · Lock-in +${k.lockInSpreadPct}%`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '二手成交占比 / 固息占比' : 'Resale / Fixed-Rate Share'}</span></div>
          <div class="fhre-kpi-val">${k.resaleSharePct}% / ${k.fixed30ySharePct}%</div>
          <div class="fhre-kpi-sub">${zh ? `独栋 ${k.detachedSharePct}% · 公募REITs市值 $${k.reitsMarketCapUsdTn}T` : `Detached ${k.detachedSharePct}% · REITs $${k.reitsMarketCapUsdTn}T`}</div>
        </div>
        <div class="fhre-kpi-card">
          <div class="fhre-kpi-label"><span>${zh ? '全美中位房价 / 年化新开工' : 'Median Price / Starts'}</span><span class="fhre-pill ${us.livePulseCount > 0 ? 'live' : 'benchmark'}">${us.livePulseCount > 0 ? 'FRED LIVE' : 'BENCHMARK'}</span></div>
          <div class="fhre-kpi-val">$${fmtNum(Math.round((k.medianHomePriceUsd || 422000) / 1000))}K</div>
          <div class="fhre-kpi-sub">${zh ? `年化开工 ${fmtNum(k.housingStartsK)} 千套 · 房产税占地方税 ${k.propertyTaxShareLocalRevPct}%` : `Starts ${fmtNum(k.housingStartsK)}k SAAR · Prop Tax ${k.propertyTaxShareLocalRevPct}%`}</div>
        </div>
      </div>
    `;

    const subtabs = `
      <div class="fhre-subtabs">
        <button class="fhre-subtab is-us ${reState.usTab === 'model' ? 'active' : ''}" onclick="FinHubRealEstate.setState({usTab:'model'})">🏛 ${zh ? '美国地产结构与运行模式研报' : 'US Structure & Model Report'}</button>
        <button class="fhre-subtab is-us ${reState.usTab === 'cn_us_stage' ? 'active' : ''}" onclick="FinHubRealEstate.setState({usTab:'cn_us_stage'})">🇺🇸🇨🇳 ${zh ? '中美同发展阶段30年对照(1998起)' : 'US-CN 30Y Stage Comparison'}</button>
        <button class="fhre-subtab is-us ${reState.usTab === 'cities_outlook' ? 'active' : ''}" onclick="FinHubRealEstate.setState({usTab:'cities_outlook'})">🌆 ${zh ? '美国8大核心都市圈 & 中国走向预判' : 'US 8 Metros & China Outlook'}</button>
      </div>
    `;

    let body = '';
    if (reState.usTab === 'model') {
      body = renderUsModelTab(us, zh);
    } else if (reState.usTab === 'cn_us_stage') {
      body = renderUsChinaStageTab(us, zh);
    } else {
      body = renderUsCitiesOutlookTab(us, zh);
    }

    return `${kpis}${subtabs}${body}<div class="fhre-footnote">📌 ${esc(zh ? us.meta?.sourceZh : us.meta?.sourceEn)}<br/>📐 ${esc(us.meta?.methodologyZh || '')}</div>`;
  }

  // ==================== MAIN RENDER & LIFECYCLE ====================

  function render() {
    const root = document.getElementById('realestate-module-root');
    if (!root) return;
    const zh = isZh();

    if (!reState.globalBase || !reState.chinaBase || !reState.usBase) {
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
          <button class="fhre-scope-btn ${reState.scope === 'global' ? 'active' : ''}" onclick="FinHubRealEstate.setState({scope:'global'})">🌍 ${zh ? `全球房地产全景 (20国 · ${(reState.globalBase?.cities || []).length}城)` : `Global Panorama (20 Nations · ${(reState.globalBase?.cities || []).length} Cities)`}</button>
          <button class="fhre-scope-btn is-us ${reState.scope === 'us' ? 'active' : ''}" onclick="FinHubRealEstate.setState({scope:'us'})">🇺🇸 ${zh ? '美国地产专题 & 中美30年对照' : 'US Deep Dive & US-CN 30Y'}</button>
          <button class="fhre-scope-btn is-cn ${reState.scope === 'china' ? 'active' : ''}" onclick="FinHubRealEstate.setState({scope:'china'})">🇨🇳 ${zh ? '中国房地产深度 (全国 · 11城 · 江浙沪)' : 'China Deep Dive (11 Cities + YRD)'}</button>
        </div>
        <div class="fhre-status-bar">
          ${livePill}
          <div style="display:inline-flex;border:1px solid var(--border-hairline);border-radius:4px;overflow:hidden;">
            <button class="btn-mini" style="border:none;border-radius:0;${reState.currency === 'CNY' ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstate.setState({currency:'CNY'})">¥ RMB</button>
            <button class="btn-mini" style="border:none;border-radius:0;${reState.currency === 'USD' ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstate.setState({currency:'USD'})">$ USD</button>
          </div>
          <button class="btn-mini" style="background:linear-gradient(135deg,#b8862d,#9a6c1c);color:#fff;border-color:#b8862d;font-weight:700;" onclick="FinHubRealEstate.openAnimPoster()">🎬 ${zh ? '动态视频海报' : 'Video Poster'}</button>
          <button class="btn-mini" onclick="FinHubRealEstate.refreshLive(true)" ${reState.loadingLive ? 'disabled' : ''}>${reState.loadingLive ? '⏳' : '🔄'} ${zh ? '刷新官方接口' : 'Refresh Live'}</button>
        </div>
      </div>
    `;

    const content = reState.scope === 'global'
      ? renderGlobalScope(zh)
      : (reState.scope === 'us' ? renderUsScope(zh) : renderChinaScope(zh));
    root.innerHTML = `<div class="fhre-root">${topbar}${content}</div>`;
    if (window.FinHubRealEstateTrends && typeof window.FinHubRealEstateTrends.mountAllCanvases === 'function') {
      window.FinHubRealEstateTrends.mountAllCanvases();
    }
  }

  async function ensureBaselineLoaded() {
    if (reState.globalBase && reState.chinaBase && reState.usBase && reState.cityMaps) return;
    if (reState.loadingBase) return;
    reState.loadingBase = true;
    try {
      const [gRes, cRes, uRes, mRes] = await Promise.all([
        fetch('/data/realestate-global.json'),
        fetch('/data/realestate-china.json'),
        fetch('/data/realestate-us.json'),
        fetch('/data/realestate-city-maps.json')
      ]);
      if (gRes.ok) reState.globalBase = await gRes.json();
      if (cRes.ok) reState.chinaBase = await cRes.json();
      if (uRes.ok) reState.usBase = await uRes.json();
      if (mRes.ok) reState.cityMaps = await mRes.json();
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

  function toggleFundCity(cityId) {
    const list = reState.fundCompareCities || [];
    const idx = list.indexOf(cityId);
    if (idx >= 0) {
      if (list.length > 1) list.splice(idx, 1);
    } else {
      if (list.length >= 8) list.shift();
      list.push(cityId);
    }
    reState.fundCompareCities = list;
    render();
  }

  function toggleUsMetro(metroId) {
    const list = (reState.usSelectedMetros || []).slice();
    const idx = list.indexOf(metroId);
    if (idx >= 0) {
      if (list.length > 1) list.splice(idx, 1);
    } else {
      list.push(metroId);
    }
    reState.usSelectedMetros = list;
    render();
  }

  // ==================== CANVAS POSTER STUDIO & HUB ENGINE ====================

  const POSTER_TOPICS = {
    overview: {
      zh: '全球×中国全景总览',
      en: 'Global × China Overview',
      titleZh: '全球与中国房地产全景研报（2016–2026）',
      subZh: '20国近10年房价轨迹 · 全国开工/投资/销售基本面 · 中国11重点城与江浙沪格局'
    },
    china_fundamentals: {
      zh: '10年基本面(开工·投资·销售)',
      en: '10Y Fundamentals',
      titleZh: '中国房地产近10年基本面全景（2016–2026 YTD）',
      subZh: '全国及11重点城新开工面积 · 开发投资额 · 商品房销售额与销售面积十年周期透视'
    },
    cn_jp_cycle: {
      zh: '中日30年周期对照组',
      en: 'CN vs JP 30Y Cycle',
      titleZh: '中日楼市 30 年周期对照组（东京·大阪 vs 中国当前区间）',
      subZh: '峰值对齐（T0=100）定位中国当前所处区间 · 日本1991–2026出清与都市圈分化规律'
    },
    us_model_report: {
      zh: '美国地产结构与运行模式',
      en: 'US Structure & Operating Model',
      titleZh: '美国房地产结构、金融证券化与运行模式深度研报',
      subZh: '存量二手 84% × 30年固息 MBS 锁死机制 × 地方房产税闭环 × 中美运行模式 8 维矩阵'
    },
    cn_us_cycle_outlook: {
      zh: '中美同阶段30年对照与预判',
      en: 'US-CN 30Y Stage & Outlook',
      titleZh: '中美楼市同发展阶段 30 年对照与核心城市走向预判',
      subZh: '中国1998–2026 vs 美国1950–1980/1996–2026双锚对照 · 美国8大都市圈分化映射中国5–10年分层预判'
    },
    china_city_price_map: {
      zh: '🗺 城市房价地图图鉴(11城)',
      en: 'City Housing Price Map (11)',
      titleZh: '中国重点城市分区域房价地图图鉴',
      subZh: '按城市导出行政区划渐变热力地图 + 双列房价排行 + 近1年涨跌幅全景'
    },
    china_city_top10: {
      zh: '全国/32城热销×房企Top10',
      en: 'National / 32-City Top 10',
      titleZh: '中国全国及 32 重点城市房企销售 Top 10 与状元盘',
      subZh: '支持切换全国总榜(32城状元盘)与32城单城双榜 · 全口径/权益/市占率与央国企民企结构'
    },
    global_10y: {
      zh: '全球10年走势与估值',
      en: 'Global 10Y & Valuation',
      titleZh: '全球房地产10年走势、房产结构与估值雷达',
      subZh: 'BIS 国际清算银行实际房价指数 · 全球23大核心城市房价收入比与租售利差象限'
    },
    global_structure_tax: {
      zh: '房产结构与金融税制',
      en: 'Structure & Finance/Tax',
      titleZh: '全球 20 国房产结构、按揭金融与持有税制全景对照',
      subZh: '自有/租赁/保障房产权结构 · 独栋/公寓形态 · 按揭利率/固息占比/LTV与房产税制度矩阵'
    },
    global_cities_cashflow: {
      zh: '全球23城房价与现金流回报',
      en: '23 Global Cities & Cashflow',
      titleZh: '全球 23 大核心城市绝对房价与现金流回报对比表',
      subZh: '核心/非核心均价 · 10年涨幅 · 房价收入比 · 毛租金回报率 · 按揭利率与净租售利差象限'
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
      zh: '法拍房全周期趋势(2016起)',
      en: 'Foreclosures (2016+)',
      titleZh: '中国全国及11重点城市法拍房全周期趋势监测（2016起）',
      subZh: '2016固定起点→自动滚动至当前 · 挂拍与成交量 · 累计增幅 · 清仓率、折价深度与风险排行'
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

    const pad = { top: opts.legendItems ? 32 : 20, right: 92, bottom: 28, left: 52 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    if (opts.legendItems && opts.legendItems.length) {
      drawCanvasLegendItems(ctx, st, x + pad.left, y + 18, opts.legendItems);
    }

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
    const xTickStep = labels.length > 14 ? 2 : (labels.length > 8 ? 2 : 1);
    labels.forEach((lbl, i) => {
      if (xTickStep > 1 && i % xTickStep === 1 && i !== labels.length - 1) return;
      ctx.fillText(lbl, xOf(i), y + h - 9);
    });

    const endLabels = [];
    seriesList.forEach((s, idx) => {
      const col = s.color || PALETTE[idx % PALETTE.length];
      ctx.save();
      ctx.strokeStyle = col;
      ctx.lineWidth = s.width || 2.4;
      if (s.dashed) ctx.setLineDash([6, 4]);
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
      ctx.restore();
      if (lastPt) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(lastPt.px, lastPt.py, 3.5, 0, Math.PI * 2);
        ctx.fill();
        endLabels.push({ y: lastPt.py, col, text: s.shortLabel || s.label });
      }
    });

    const minEndY = y + pad.top + 8;
    const maxEndY = y + h - pad.bottom - 4;
    endLabels.sort((a, b) => a.y - b.y);
    for (let i = 0; i < endLabels.length; i++) {
      if (endLabels[i].y < minEndY) endLabels[i].y = minEndY;
      if (i > 0 && endLabels[i].y - endLabels[i - 1].y < 14) {
        endLabels[i].y = endLabels[i - 1].y + 14;
      }
    }
    if (endLabels.length && endLabels[endLabels.length - 1].y > maxEndY) {
      endLabels[endLabels.length - 1].y = maxEndY;
      for (let i = endLabels.length - 2; i >= 0; i--) {
        if (endLabels[i + 1].y - endLabels[i].y < 14) {
          endLabels[i].y = Math.max(minEndY, endLabels[i + 1].y - 14);
        }
      }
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
    drawCanvasLegendItems(ctx, st, x + pad.left, y + 16, [
      { label: '挂拍量', color: '#DC2626', shape: 'rect' },
      { label: '成交量', color: '#2563EB', shape: 'rect' },
      { label: '同比增速%', color: '#D97706', shape: 'circle' }
    ]);
    return y + h + 14;
  }

  function drawCanvasLegendItems(ctx, st, startX, baselineY, items, prefix = '') {
    let cx = startX;
    ctx.textAlign = 'left';
    ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    if (prefix) {
      ctx.fillStyle = st.sub;
      ctx.fillText(prefix, cx, baselineY);
      cx += (ctx.measureText ? ctx.measureText(prefix).width : prefix.length * 11) + 6;
    }
    items.forEach((it) => {
      ctx.fillStyle = it.color;
      if (it.shape === 'circle') {
        ctx.beginPath();
        ctx.arc(cx + 4.5, baselineY - 3.5, 4, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(cx, baselineY - 8.5, 9, 9);
      }
      cx += 13;
      ctx.fillStyle = st.ink;
      ctx.font = '600 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(it.label, cx, baselineY);
      cx += (ctx.measureText ? ctx.measureText(it.label).width : it.label.length * 11) + 14;
    });
    return cx;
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
    const dense = landList.length > 6;
    const barW = Math.min(dense ? 46 : 76, slotW * (dense ? 0.56 : 0.44));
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
      const totVal = Math.round(totals[idx]);
      const topLbl = dense && totVal >= 10000 ? `${(totVal / 10000).toFixed(1)}万` : `${fmtNum(totVal)}${dense ? '' : '亿'}`;
      const periodLbl = dense && r.period === '2026YTD' ? '26YTD' : r.period;
      ctx.fillStyle = st.ink;
      ctx.textAlign = 'center';
      ctx.font = `bold ${dense ? '9.5' : '11.5'}px ui-monospace, monospace`;
      ctx.fillText(topLbl, cx, topY - 6);
      ctx.fillStyle = st.sub;
      ctx.font = `bold ${dense ? '10' : '11'}px ui-monospace, monospace`;
      ctx.fillText(periodLbl, cx, y + h - 9);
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

  function drawCanvasValuationScatter(ctx, st, x, y, w, h, cities) {
    const dark = isDarkPalette(st);
    const borderCol = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
    cRoundRect(ctx, x, y, w, h, 6);
    ctx.fillStyle = st.card;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    const pad = { top: 26, right: 26, bottom: 34, left: 52 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;
    const minX = 4, maxX = 20;
    const minY = -3.2, maxY = 4.2;
    const xOf = (v) => x + pad.left + ((Math.max(minX, Math.min(maxX, v)) - minX) / (maxX - minX)) * pw;
    const yOf = (v) => y + pad.top + ((maxY - Math.max(minY, Math.min(maxY, v))) / (maxY - minY)) * ph;

    const zeroY = yOf(0);
    const midX = xOf(11);

    // Quadrant fills
    ctx.fillStyle = 'rgba(5,150,105,0.06)';
    ctx.fillRect(x + pad.left, y + pad.top, midX - (x + pad.left), zeroY - (y + pad.top));
    ctx.fillStyle = 'rgba(37,99,235,0.05)';
    ctx.fillRect(midX, y + pad.top, x + w - pad.right - midX, zeroY - (y + pad.top));
    ctx.fillStyle = 'rgba(217,119,6,0.05)';
    ctx.fillRect(x + pad.left, zeroY, midX - (x + pad.left), y + h - pad.bottom - zeroY);
    ctx.fillStyle = 'rgba(220,38,38,0.06)';
    ctx.fillRect(midX, zeroY, x + w - pad.right - midX, y + h - pad.bottom - zeroY);

    ctx.save();
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.32)' : 'rgba(0,0,0,0.30)';
    ctx.beginPath(); ctx.moveTo(x + pad.left, zeroY); ctx.lineTo(x + w - pad.right, zeroY); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(midX, y + pad.top); ctx.lineTo(midX, y + h - pad.bottom); ctx.stroke();
    ctx.restore();

    ctx.font = 'bold 10px -apple-system, sans-serif';
    ctx.fillStyle = '#059669'; ctx.textAlign = 'left';
    ctx.fillText('正现金流 · 低估值安全区', x + pad.left + 8, y + pad.top + 14);
    ctx.fillStyle = '#2563EB'; ctx.textAlign = 'right';
    ctx.fillText('正利差 · 高估值门户', x + w - pad.right - 8, y + pad.top + 14);
    ctx.fillStyle = '#B45309'; ctx.textAlign = 'left';
    ctx.fillText('负利差 · 高息承压区', x + pad.left + 8, y + h - pad.bottom - 8);
    ctx.fillStyle = '#DC2626'; ctx.textAlign = 'right';
    ctx.fillText('负利差 + 高房价收入比 · 回调敏感区', x + w - pad.right - 8, y + h - pad.bottom - 8);

    ctx.font = '10px ui-monospace, monospace';
    ctx.fillStyle = st.sub;
    ctx.textAlign = 'center';
    for (let xv = 6; xv <= 18; xv += 3) {
      ctx.fillText(`${xv}x`, xOf(xv), y + h - 16);
    }
    ctx.fillText('房价收入比 (PIR, 倍)', x + pad.left + pw / 2, y + h - 4);
    ctx.textAlign = 'right';
    for (let yv = -3; yv <= 4; yv += 1) {
      ctx.fillText(`${yv > 0 ? '+' : ''}${yv}%`, x + pad.left - 7, yOf(yv) + 3.5);
    }

    const qCols = {
      overheated: '#DC2626',
      bubble_warning: '#DC2626',
      rate_pressure: '#D97706',
      stabilizing: '#2563EB',
      value_yield: '#059669',
      cashflow_positive: '#059669'
    };
    ctx.textAlign = 'left';
    for (const c of cities) {
      const cx = xOf(c.priceToIncome);
      const cy = yOf(c.yieldSpreadPct);
      const r = Math.max(4.5, Math.min(9.5, 4 + (c.corePriceUsdSqm / 4200)));
      ctx.fillStyle = qCols[c.quadrant] || '#475569';
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = st.card; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = st.ink;
      ctx.font = 'bold 9.5px -apple-system, sans-serif';
      const lbl = c.zh.replace(/\(.*\)/, '');
      ctx.fillText(lbl, cx + r + 3, cy + 3);
    }
    return y + h + 14;
  }

  function drawCanvasStructureTable(ctx, st, x, y, w, countries, rowH = 40) {
    const dark = isDarkPalette(st);
    const borderCol = dark ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.11)';
    const zebraCol = dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.024)';
    const headBg = dark ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.045)';
    const legendH = 30;
    const headH = 32;
    const totalH = legendH + headH + countries.length * rowH + 6;

    cRoundRect(ctx, x, y, w, totalH, 6);
    ctx.fillStyle = st.card;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Real colored swatches legend row
    const afterTenure = drawCanvasLegendItems(ctx, st, x + 14, y + 20, [
      { label: '自有', color: '#1D4ED8' },
      { label: '市场租', color: '#D97706' },
      { label: '保障房', color: '#059669' }
    ], '产权结构：');
    drawCanvasLegendItems(ctx, st, Math.max(afterTenure + 16, x + 310), y + 20, [
      { label: '独栋', color: '#0891B2' },
      { label: '联排', color: '#7C3AED' },
      { label: '公寓', color: '#B42318' }
    ], '住宅形态：');

    const hy = y + legendH;
    ctx.fillStyle = headBg;
    ctx.fillRect(x + 1, hy, w - 2, headH);

    const cols = [
      { label: '经济体',       x: 12,  w: 80,  align: 'left' },
      { label: '居住产权结构', x: 96,  w: 142, align: 'left' },
      { label: '住宅形态结构', x: 250, w: 142, align: 'left' },
      { label: '二手占比',     x: 400, w: 56,  align: 'right' },
      { label: '财富比',       x: 460, w: 54,  align: 'right' },
      { label: '固息%',        x: 518, w: 48,  align: 'right' },
      { label: '居民债/GDP',   x: 570, w: 72,  align: 'right' },
      { label: '房产税/交易税', x: 646, w: 94, align: 'right' },
      { label: '空置率',       x: 744, w: 54,  align: 'right' },
      { label: '产权制度特征', x: 808, w: w - 820, align: 'left' }
    ];

    ctx.fillStyle = st.sub;
    ctx.font = 'bold 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    cols.forEach((col) => {
      ctx.textAlign = col.align || 'left';
      const tx = col.align === 'right' ? (x + col.x + col.w) : (x + col.x);
      ctx.fillText(col.label, tx, hy + 20, col.w);
    });

    const drawMiniStack = (bx, by, bw, bh, segs) => {
      let cx = bx;
      segs.forEach((sg) => {
        const sw = (bw * Math.max(0, Number(sg.pct) || 0)) / 100;
        if (sw > 0.4) {
          ctx.fillStyle = sg.col;
          ctx.fillRect(cx, by, sw, bh);
          cx += sw;
        }
      });
    };

    countries.forEach((c, rIdx) => {
      const ry = hy + headH + rIdx * rowH;
      if (rIdx % 2 === 1) {
        ctx.fillStyle = zebraCol;
        ctx.fillRect(x + 1, ry, w - 2, rowH);
      }
      if (rIdx > 0) {
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
        ctx.beginPath(); ctx.moveTo(x + 8, ry); ctx.lineTo(x + w - 8, ry); ctx.stroke();
      }

      const s = c.structure;
      const f = c.financeAndTax;
      const midTextY = ry + rowH * 0.58;

      // Col 0: Country name
      ctx.textAlign = 'left';
      ctx.fillStyle = st.ink;
      ctx.font = 'bold 11.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(c.zh, x + cols[0].x, midTextY, cols[0].w);

      // Col 1: Tenure Split embedded bar
      const tX = x + cols[1].x;
      const tW = cols[1].w;
      ctx.textAlign = 'left';
      ctx.fillStyle = st.ink;
      ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(`自有 ${s.homeownershipPct}%`, tX, ry + 15, tW * 0.62);
      ctx.textAlign = 'right';
      ctx.fillStyle = st.sub;
      ctx.font = '500 9.5px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(`租 ${(s.privateRentPct + s.socialHousingPct).toFixed(0)}%`, tX + tW, ry + 15, tW * 0.42);
      drawMiniStack(tX, ry + 22, tW, 8, [
        { pct: s.homeownershipPct, col: '#1D4ED8' },
        { pct: s.privateRentPct, col: '#D97706' },
        { pct: s.socialHousingPct, col: '#059669' }
      ]);

      // Col 2: Dwelling Split embedded bar
      const dX = x + cols[2].x;
      const dW = cols[2].w;
      ctx.textAlign = 'left';
      ctx.fillStyle = st.ink;
      ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(`独栋 ${s.detachedPct}%`, dX, ry + 15, dW * 0.55);
      ctx.textAlign = 'right';
      ctx.fillStyle = st.sub;
      ctx.font = '500 9.5px ui-monospace, SFMono-Regular, monospace';
      ctx.fillText(`公寓 ${s.apartmentPct}%`, dX + dW, ry + 15, dW * 0.48);
      drawMiniStack(dX, ry + 22, dW, 8, [
        { pct: s.detachedPct, col: '#0891B2' },
        { pct: s.townhousePct, col: '#7C3AED' },
        { pct: s.apartmentPct, col: '#B42318' }
      ]);

      // Numeric columns 3..8
      const nums = [
        `${s.resaleSharePct}%`,
        `${s.housingWealthSharePct}%`,
        `${f.fixedRateSharePct}%`,
        `${f.householdDebtGdpPct}%`,
        `${f.propertyTaxPct}% / ${f.stampDutyPct}%`,
        `${f.vacancyRatePct}%`
      ];
      ctx.fillStyle = st.ink;
      ctx.font = '500 10.5px ui-monospace, SFMono-Regular, monospace';
      nums.forEach((val, ni) => {
        const col = cols[3 + ni];
        ctx.textAlign = 'right';
        ctx.fillText(val, x + col.x + col.w, midTextY, col.w);
      });

      // Col 9: Tenure regime feature
      ctx.textAlign = 'left';
      ctx.fillStyle = st.sub;
      ctx.font = '500 10px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(f.tenureZh || '', x + cols[9].x, midTextY, cols[9].w);
    });

    ctx.textAlign = 'left';
    return y + totalH + 14;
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

  function wrapCanvasText(ctx, text, maxW, maxLines = 3, fontPx = 11) {
    const raw = String(text == null ? '' : text).trim();
    if (!raw) return [''];
    const measure = (s) => {
      if (ctx && typeof ctx.measureText === 'function') {
        const m = ctx.measureText(s);
        if (m && Number.isFinite(m.width) && m.width > 0) return m.width;
      }
      let est = 0;
      for (let i = 0; i < s.length; i++) {
        est += s.charCodeAt(i) > 255 ? fontPx * 1.02 : fontPx * 0.58;
      }
      return est;
    };
    const lines = [];
    let cur = '';
    for (let i = 0; i < raw.length; i++) {
      const ch = raw[i];
      if (ch === '\n') {
        lines.push(cur);
        cur = '';
        if (lines.length >= maxLines) break;
        continue;
      }
      const next = cur + ch;
      if (measure(next) > maxW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
        if (lines.length >= maxLines) break;
      } else {
        cur = next;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    if (lines.length === maxLines) {
      const consumedLen = lines.join('').length;
      if (consumedLen < raw.replace(/\n/g, '').length) {
        let last = lines[maxLines - 1];
        while (last.length > 1 && measure(last + '…') > maxW) {
          last = last.slice(0, -1);
        }
        lines[maxLines - 1] = last + '…';
      }
    }
    return lines.length ? lines : [''];
  }

  function drawCanvasWrappedTable(ctx, st, x, y, w, columns, rows, opts = {}, dryRun = false) {
    const dark = isDarkPalette(st);
    const borderCol = dark ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.11)';
    const zebraCol = dark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.024)';
    const headerH = 30;
    const lineH = opts.lineH || 15;
    const padV = opts.padV || 9;
    const maxLines = opts.maxLines || 2;
    const fontPx = opts.fontPx || 10.8;

    const prepared = rows.map((r) => {
      const cells = columns.map((col, ci) => {
        const cell = r[ci];
        const isObj = cell && typeof cell === 'object';
        const txt = isObj ? cell.text : String(cell ?? '—');
        const bold = (isObj && cell.bold) || ci === 0;
        const color = (isObj && cell.color) ? cell.color : st.ink;
        if (ctx) {
          ctx.font = bold
            ? `bold ${fontPx + 0.4}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`
            : `500 ${fontPx}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
        }
        const lines = col.wrap === false ? [txt] : wrapCanvasText(ctx, txt, col.w - 4, col.maxLines || maxLines, fontPx);
        return { lines, bold, color };
      });
      const maxL = Math.max(1, ...cells.map((c) => c.lines.length));
      const rh = Math.max(28, padV * 2 + maxL * lineH);
      return { cells, rh };
    });

    const totalH = headerH + prepared.reduce((s, r) => s + r.rh, 0) + 6;
    if (dryRun) return y + totalH + 14;

    cRoundRect(ctx, x, y, w, totalH, 6);
    ctx.fillStyle = st.card;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = dark ? 'rgba(255,255,255,0.065)' : 'rgba(0,0,0,0.045)';
    ctx.fillRect(x + 1, y + 1, w - 2, headerH);
    ctx.font = 'bold 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
    ctx.fillStyle = st.sub;
    columns.forEach((col) => {
      ctx.textAlign = col.align || 'left';
      const tx = col.align === 'right' ? (x + col.x + col.w) : (x + col.x);
      ctx.fillText(col.label, tx, y + 19, col.w);
    });

    let cy = y + headerH;
    prepared.forEach((rowObj, ri) => {
      const rh = rowObj.rh;
      if (ri % 2 === 1) {
        ctx.fillStyle = zebraCol;
        ctx.fillRect(x + 1, cy, w - 2, rh);
      }
      if (ri > 0) {
        ctx.strokeStyle = dark ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.06)';
        ctx.beginPath(); ctx.moveTo(x + 8, cy); ctx.lineTo(x + w - 8, cy); ctx.stroke();
      }
      rowObj.cells.forEach((cObj, ci) => {
        const col = columns[ci];
        ctx.fillStyle = cObj.color;
        ctx.font = cObj.bold
          ? `bold ${fontPx + 0.4}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`
          : `500 ${fontPx}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
        ctx.textAlign = col.align || 'left';
        const tx = col.align === 'right' ? (x + col.x + col.w) : (x + col.x);
        const blockH = cObj.lines.length * lineH;
        const startY = cy + (rh - blockH) / 2 + fontPx;
        cObj.lines.forEach((ln, li) => {
          ctx.fillText(ln, tx, startY + li * lineH, col.w);
        });
      });
      cy += rh;
    });

    ctx.textAlign = 'left';
    return y + totalH + 14;
  }

  function drawCanvasCardGrid(ctx, st, x, y, w, cards, colsCount = 3, opts = {}, dryRun = false) {
    const dark = isDarkPalette(st);
    const borderCol = dark ? 'rgba(255,255,255,0.13)' : 'rgba(0,0,0,0.11)';
    const gap = 12;
    const cardW = (w - gap * (colsCount - 1)) / colsCount;
    const bodyFontPx = opts.bodyFontPx || 10.8;
    const lineH = opts.lineH || 15.5;
    const maxBodyLines = opts.maxBodyLines || 4;
    let curY = y;

    const measureStr = (s, px) => {
      if (ctx && typeof ctx.measureText === 'function') {
        const m = ctx.measureText(s);
        if (m && Number.isFinite(m.width) && m.width > 0) return m.width;
      }
      let est = 0;
      const str = String(s || '');
      for (let i = 0; i < str.length; i++) est += str.charCodeAt(i) > 255 ? px : px * 0.58;
      return est;
    };

    for (let r = 0; r < cards.length; r += colsCount) {
      const slice = cards.slice(r, r + colsCount);
      const measured = slice.map((c) => {
        const innerCardW = cardW - 26;
        if (ctx) ctx.font = 'bold 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        const tagW = measureStr(c.tag || '', 10.5);
        if (ctx) ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
        const badgeW = c.badge ? measureStr(c.badge, 10) : 0;
        const badgeInline = Boolean(c.badge) && (tagW + badgeW + 10 <= innerCardW);

        if (ctx) ctx.font = 'bold 12.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        const titleLines = wrapCanvasText(ctx, c.title || '', innerCardW, 2, 12.5);
        if (ctx) ctx.font = 'bold 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
        const subLines = c.sub ? wrapCanvasText(ctx, c.sub, innerCardW, 2, 10.5) : [];
        if (ctx) ctx.font = `500 ${bodyFontPx}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
        const bodyLines = wrapCanvasText(ctx, c.body || '', innerCardW, maxBodyLines, bodyFontPx);

        const badgeRowH = (c.badge && !badgeInline) ? 15 : 0;
        const titleH = titleLines.length * 16.5;
        const subH = subLines.length ? (subLines.length * 15 + 3) : 0;
        const h = 26 + badgeRowH + titleH + subH + bodyLines.length * lineH + 14;
        return { c, badgeInline, titleLines, subLines, bodyLines, h };
      });
      const rowH = Math.max(...measured.map((m) => m.h), opts.minCardH || 104);

      if (!dryRun) {
        measured.forEach((m, idx) => {
          const cx = x + idx * (cardW + gap);
          const innerCardW = cardW - 26;
          const accent = m.c.color || st.accent;
          cRoundRect(ctx, cx, curY, cardW, rowH, 6);
          ctx.fillStyle = st.card;
          ctx.fill();
          ctx.strokeStyle = borderCol;
          ctx.lineWidth = 1;
          ctx.stroke();

          // Left accent bar
          ctx.fillStyle = accent;
          ctx.fillRect(cx + 1, curY + 6, 3.5, rowH - 12);

          // Tag & Badge
          ctx.textAlign = 'left';
          ctx.fillStyle = accent;
          ctx.font = 'bold 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          ctx.fillText(m.c.tag || '', cx + 14, curY + 20, innerCardW);

          let by = curY + 20;
          if (m.c.badge) {
            ctx.fillStyle = st.sub;
            ctx.font = 'bold 10px ui-monospace, SFMono-Regular, monospace';
            if (m.badgeInline) {
              ctx.textAlign = 'right';
              ctx.fillText(m.c.badge, cx + cardW - 12, curY + 20, innerCardW);
              ctx.textAlign = 'left';
            } else {
              by += 15;
              ctx.fillText(m.c.badge, cx + 14, by, innerCardW);
            }
          }

          // Title
          by += 18;
          ctx.fillStyle = st.ink;
          ctx.font = 'bold 12.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
          m.titleLines.forEach((ln, li) => {
            ctx.fillText(ln, cx + 14, by + li * 16.5, innerCardW);
          });
          by += m.titleLines.length * 16.5;

          if (m.subLines.length) {
            ctx.fillStyle = accent;
            ctx.font = 'bold 10.5px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
            m.subLines.forEach((ln, li) => {
              ctx.fillText(ln, cx + 14, by + li * 15, innerCardW);
            });
            by += m.subLines.length * 15 + 3;
          }

          ctx.fillStyle = st.sub;
          ctx.font = `500 ${bodyFontPx}px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif`;
          m.bodyLines.forEach((ln, li) => {
            ctx.fillText(ln, cx + 14, by + li * lineH, innerCardW);
          });
        });
      }
      curY += rowH + 12;
    }
    return curY + 2;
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
    const allRankCities = getAllRankingCities(cnCities);
    const isNationalTop10 = cfg.topic === 'china_city_top10' && cfg.focusCity === 'national';
    const natDevsMeta = getMergedNationalTop10Developers();
    const focusCityObj = isNationalTop10
      ? null
      : (cfg.topic === 'china_city_top10'
        ? (allRankCities.find((c) => c.id === cfg.focusCity) || allRankCities[1] || allRankCities[0])
        : (cnCities.find((c) => c.id === cfg.focusCity) || cnCities[1] || cnCities[0]));
    const autoTitle = isNationalTop10
      ? `中国全国房企商品房销售 Top 10 与 ${allRankCities.length} 城状元盘（${natDevsMeta.periodLabel || '2026 YTD'}）`
      : (cfg.topic === 'china_city_top10' && focusCityObj
        ? `${focusCityObj.zh}房地产热销项目 Top 10 与房企销售榜（2026 YTD）`
        : topicMeta.titleZh);
    const autoSubtitle = isNationalTop10
      ? `口径：${natDevsMeta.sourceLabel} · 全国总盘 ${fmtNum(natDevsMeta.nationalSalesYi, 0)} 亿 · 同步 ${natDevsMeta.updatedAt}`
      : topicMeta.subZh;
    const title = (cfg.customTitle || '').trim() || autoTitle;
    const subtitle = (cfg.customSubtitle || '').trim() || autoSubtitle;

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
    const landYtd = getLatestLand(nat.landAuction);
    const natFund = getMergedNationalFundamentals();
    const fullOpenCnt = cnCities.filter((c) => c.policy.purchaseLimitStatus.includes('全面取消')).length;
    const compact = cfg.format === 'square_11';

    if (cfg.topic === 'overview') {
      const natSalesVal = natFund?.salesValueWanYi?.[10] ?? 8.02;
      const natStarts = natFund?.newStartsYiSqm?.[10] ?? 5.12;
      const natInv = natFund?.reInvestmentWanYi?.[10] ?? 8.24;
      const kpis = [
        { label: '全球20国10年实际均涨', value: fmtSigned(avg10yReal, 1), sub: '2016–2026 扣除CPI', color: posCol },
        { label: '全国26YTD商品房销售额', value: `${fmtNum(natSalesVal, 2)}万亿`, sub: `开发投资 ${fmtNum(natInv, 2)}万亿 · 5Y LPR ${lprInfo.value.toFixed(2)}%` },
        { label: '全国26YTD新开工 / 法拍', value: `${fmtNum(natStarts, 2)}亿㎡`, sub: `新开工同比 ${fmtSigned(natFund?.ytdYoyPct?.newStarts, 1)} · 法拍 ${fmtNum(fcNat.listedSetsWan?.[5], 1)}万套`, color: negCol },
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

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '02 中国 11 重点城市 + 江浙沪核心指标快照', '房价 · 销售额 · 销冠盘 · 土拍');
      else y += 28;
      const showCities = compact ? cnCities.slice(0, 6) : cnCities;
      const cols = [
        { label: '城市', x: 14, w: 115, align: 'left' },
        { label: '二手均价', x: 135, w: 98, align: 'right' },
        { label: '二手回撤', x: 242, w: 82, align: 'right' },
        { label: '26YTD销售额', x: 334, w: 105, align: 'right' },
        { label: '26YTD新开工', x: 448, w: 105, align: 'right' },
        { label: '26YTD土拍(亿)', x: 562, w: 100, align: 'right' },
        { label: '单盘销冠(Top1)', x: 676, w: 185, align: 'left' },
        { label: '房企榜首', x: 870, w: innerW - 882, align: 'right' }
      ];
      const rows = showCities.map((c) => {
        const ytdLand = getLatestLand(c.landAuction);
        const f = c.fundamentals10y;
        const p1 = c.top10Projects?.[0];
        const d1 = c.top10Developers?.[0];
        return [
          c.inYrd ? `${c.zh} · 沪杭圈` : c.zh,
          { text: fmtCnPrice(c.price5y.currentResale), bold: true },
          { text: fmtSigned(c.price5y.drawdownPct, 1), color: negCol },
          `${fmtNum(f?.salesValueYi?.[10], 0)}亿`,
          `${fmtNum(f?.newStartsWanSqm?.[10], 0)}万㎡`,
          fmtNum(ytdLand.revenueYi),
          p1 ? `${p1.name}(${fmtNum(p1.salesYi, 0)}亿)` : '—',
          { text: d1 ? d1.name : '—', bold: true }
        ];
      });
      y = dryRun ? y + 36 + rows.length * 30 + 14 : drawCanvasTable(ctx, st, padX, y, innerW, cols, rows, 30);
    } else if (cfg.topic === 'china_fundamentals') {
      const years = natFund?.years || ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
      const stStarts = calcPeakStats(natFund?.newStartsYiSqm || [], years);
      const stInv = calcPeakStats(natFund?.reInvestmentWanYi || [], years);
      const stVal = calcPeakStats(natFund?.salesValueWanYi || [], years);
      const stArea = calcPeakStats(natFund?.salesAreaYiSqm || [], years);
      const startsToSales = stArea.latest > 0 ? (stStarts.latest / stArea.latest).toFixed(2) : '—';
      const kpis = [
        { label: '全国新开工面积 (2026YTD)', value: `${fmtNum(stStarts.latest, 2)}亿㎡`, sub: `同比 ${fmtSigned(natFund?.ytdYoyPct?.newStarts, 1)} · 较${stStarts.peakYear}峰 ${fmtSigned(stStarts.vsPeakPct, 1)}`, color: negCol },
        { label: '全国开发投资额 (2026YTD)', value: `${fmtNum(stInv.latest, 2)}万亿`, sub: `同比 ${fmtSigned(natFund?.ytdYoyPct?.reInvestment, 1)} · 较${stInv.peakYear}峰 ${fmtSigned(stInv.vsPeakPct, 1)}` },
        { label: '全国商品房销售额 (2026YTD)', value: `${fmtNum(stVal.latest, 2)}万亿`, sub: `同比 ${fmtSigned(natFund?.ytdYoyPct?.salesValue, 1)} · 较${stVal.peakYear}峰 ${fmtSigned(stVal.vsPeakPct, 1)}`, color: st.accent },
        { label: '全国销售面积 / 开售比', value: `${fmtNum(stArea.latest, 2)}亿㎡`, sub: `同比 ${fmtSigned(natFund?.ytdYoyPct?.salesArea, 1)} · 开售比 ${startsToSales}×` }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 全国近 10 年（2016–2026 YTD）四大核心指标归一化走势', '2016 = 100 · 开工收缩 vs 销售筑底');
      else y += 28;
      const rebase = (arr) => {
        const base = Number(arr?.[0]) || 1;
        return (arr || []).map((v) => Number(((Number(v) / base) * 100).toFixed(1)));
      };
      const chH = compact ? 185 : 230;
      if (!dryRun) {
        y = drawCanvasLineChart(ctx, st, padX, y, innerW, chH, years, [
          { label: '新开工面积', shortLabel: `新开工 ${Math.round(rebase(natFund?.newStartsYiSqm)[10] || 0)}`, color: '#DC2626', values: rebase(natFund?.newStartsYiSqm) },
          { label: '开发投资额', shortLabel: `投资额 ${Math.round(rebase(natFund?.reInvestmentWanYi)[10] || 0)}`, color: '#D97706', values: rebase(natFund?.reInvestmentWanYi) },
          { label: '商品房销售额', shortLabel: `销售额 ${Math.round(rebase(natFund?.salesValueWanYi)[10] || 0)}`, color: '#1D4ED8', values: rebase(natFund?.salesValueWanYi) },
          { label: '商品房销售面积', shortLabel: `销售面积 ${Math.round(rebase(natFund?.salesAreaYiSqm)[10] || 0)}`, color: '#059669', values: rebase(natFund?.salesAreaYiSqm) }
        ], { baseline: 100, yFormat: (v) => v.toFixed(0) });
      } else y += chH + 14;

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '02 11 重点城市 2026 YTD 开工·投资·销售基本面全景榜', '按销售额降序 · 面积万㎡ / 金额亿元');
      else y += 28;
      const sortedF = cnCities.slice().sort((a, b) => (b.fundamentals10y?.salesValueYi?.[10] || 0) - (a.fundamentals10y?.salesValueYi?.[10] || 0));
      const showCities = compact ? sortedF.slice(0, 7) : sortedF;
      const cols = [
        { label: '城市', x: 14, w: 112, align: 'left' },
        { label: '新开工(万㎡)', x: 132, w: 105, align: 'right' },
        { label: '开工同比', x: 245, w: 78, align: 'right' },
        { label: '开发投资(亿)', x: 332, w: 105, align: 'right' },
        { label: '销售额(亿)', x: 445, w: 105, align: 'right' },
        { label: '销售同比', x: 558, w: 78, align: 'right' },
        { label: '销售面积(万㎡)', x: 646, w: 108, align: 'right' },
        { label: '开售比', x: 764, w: 72, align: 'right' },
        { label: '销售额较峰值', x: 846, w: innerW - 860, align: 'right' }
      ];
      const rows = showCities.map((c) => {
        const f = c.fundamentals10y || {};
        const starts = Number(f.newStartsWanSqm?.[10]) || 0;
        const inv = Number(f.reInvestmentYi?.[10]) || 0;
        const val = Number(f.salesValueYi?.[10]) || 0;
        const area = Number(f.salesAreaWanSqm?.[10]) || 0;
        const ratio = area > 0 ? (starts / area).toFixed(2) : '—';
        const pk = calcPeakStats(f.salesValueYi || [], years);
        const yoy = f.ytdYoyPct || {};
        return [
          c.inYrd ? `${c.zh} · 江浙沪` : c.zh,
          fmtNum(starts, 0),
          { text: fmtSigned(yoy.newStarts, 1), color: (yoy.newStarts || 0) >= 0 ? posCol : negCol },
          fmtNum(inv, 0),
          { text: fmtNum(val, 0), bold: true },
          { text: fmtSigned(yoy.salesValue, 1), color: (yoy.salesValue || 0) >= 0 ? posCol : negCol },
          fmtNum(area, 0),
          `${ratio}×`,
          { text: `${fmtSigned(pk.vsPeakPct, 1)} (${pk.peakYear})`, color: negCol }
        ];
      });
      y = dryRun ? y + 36 + rows.length * 29 + 14 : drawCanvasTable(ctx, st, padX, y, innerW, cols, rows, 29);
    } else if (cfg.topic === 'cn_jp_cycle') {
      const jp = nat.japanBenchmark || {};
      const pos = jp.currentPosition || {};
      const as = jp.alignedSeries || {};
      const kpis = [
        { label: '中国当前时间坐标', value: 'T+5 ≈ 日本1996', sub: '2021峰值→2026YTD (泡沫后第5年)', color: st.accent },
        { label: '累计回撤对比 (T+5)', value: '中-23.8% / 日-26.0%', sub: '东京T+5为-38.2% · 中国政策托底更早', color: negCol },
        { label: '核心城现金流利差', value: '中国 -1.0% vs 东京 +3.0%', sub: '东京2002年利差翻正后筑底反弹' },
        { label: '日本30年分化启示', value: '东京102.4 / 全国56.2', sub: '大阪66.8 · 核心都市圈显著跑赢地方', color: posCol }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 峰值对齐对照组（T0 = 100）：日本 1991–2026 vs 中国 2021–2026 YTD', pos.zoneLabelZh || '中国处于日本 1995–1997 区间');
      else y += 28;
      const chH = compact ? 190 : 240;
      if (!dryRun) {
        y = drawCanvasLineChart(ctx, st, padX, y, innerW, chH, jp.alignedOffsets || [], [
          { label: '东京23区', shortLabel: '东京 102', color: '#1D4ED8', values: as.tokyoMetro || [] },
          { label: '大阪核心', shortLabel: '大阪 67', color: '#0891B2', values: as.osakaMetro || [] },
          { label: '日本全国', shortLabel: '日全国 56', color: '#64748B', values: as.jpNational || [] },
          { label: '中国一线', shortLabel: `中一线 ${as.cnTier1Avg?.[5] ?? ''}`, color: '#B42318', values: as.cnTier1Avg || [] },
          { label: '中国全国', shortLabel: `中全国 ${as.cnNationalResale?.[5] ?? ''}`, color: '#D97706', values: as.cnNationalResale || [] },
          { label: '中国二线', shortLabel: `中二线 ${as.cnTier2Avg?.[5] ?? ''}`, color: '#7C3AED', values: as.cnTier2Avg || [] }
        ], { baseline: 100, yFormat: (v) => v.toFixed(0) });
      } else y += chH + 14;

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '02 中日核心都市圈（东京·大阪 vs 京沪深杭）周期坐标与现金流底对照', '租金回报率 vs 按揭利率');
      else y += 28;
      const mList = jp.metroComparison || [];
      const mCols = [
        { label: '都市圈 / 经济体', x: 14, w: 142, align: 'left' },
        { label: '峰值年', x: 162, w: 62, align: 'right' },
        { label: '最大回撤', x: 230, w: 82, align: 'right' },
        { label: '当下较峰', x: 320, w: 82, align: 'right' },
        { label: '筑底耗时', x: 412, w: 92, align: 'right' },
        { label: '租金回报', x: 512, w: 72, align: 'right' },
        { label: '按揭利率', x: 592, w: 72, align: 'right' },
        { label: '净利差', x: 672, w: 74, align: 'right' },
        { label: '周期阶段与启示', x: 758, w: innerW - 772, align: 'left' }
      ];
      const mRows = mList.map((m) => [
        { text: m.cityZh, bold: true },
        m.peakYear,
        { text: fmtSigned(m.troughOrNowVsPeakPct, 1), color: negCol },
        { text: fmtSigned(m.nowVsPeakPct, 1), color: m.nowVsPeakPct >= 0 ? posCol : negCol, bold: true },
        m.yearsToBottom,
        `${m.rentalYieldPct.toFixed(2)}%`,
        `${m.mortgageRatePct.toFixed(2)}%`,
        { text: fmtSigned(m.spreadPct, 2), color: m.spreadPct >= 0 ? posCol : negCol, bold: true },
        m.stageZh
      ]);
      y = dryRun ? y + 36 + mRows.length * 31 + 14 : drawCanvasTable(ctx, st, padX, y, innerW, mCols, mRows, 31);
    } else if (cfg.topic === 'china_city_top10' && isNationalTop10) {
      const devs = natDevsMeta.items || [];
      const mix = calcOwnershipMix(devs);
      const d1 = devs[0] || {};
      const privTop = devs.find((d) => d.ownership === '民企') || devs[devs.length - 1] || {};
      const rowH = compact ? 27 : 29;
      const ownColor = (o) => {
        const s = String(o || '');
        if (s.includes('央企')) return '#1D4ED8';
        if (s.includes('国企')) return '#0891B2';
        if (s.includes('混合')) return '#7C3AED';
        return '#D97706';
      };

      const kpis = [
        {
          label: '全国 Top10 房企合计',
          value: `${fmtNum(mix.totalYi, 0)}亿`,
          sub: `占全国总盘 ${fmtNum(natDevsMeta.nationalSalesYi, 0)}亿 的 ${mix.cr10Pct}%`,
          color: st.accent
        },
        {
          label: '央国企金额占比 (Top10)',
          value: `${(mix.soePct + mix.localPct).toFixed(1)}%`,
          sub: `央企 ${mix.counts.soe} 家 · 地方国企 ${mix.counts.local} 家 · 混合 ${mix.counts.mixed} · 民企 ${mix.counts.private}`
        },
        {
          label: `行业榜首 (${natDevsMeta.periodLabel || '2026YTD'})`,
          value: d1.name || '—',
          sub: `全口径 ${fmtNum(d1.salesYi, 0)}亿 · 权益 ${fmtNum(d1.equitySalesYi, 0)}亿 · 市占 ${Number(d1.marketSharePct || 0).toFixed(2)}%`,
          color: posCol
        },
        {
          label: '民企韧性标杆 / 实采状态',
          value: privTop.name || '滨江集团',
          sub: natDevsMeta.liveFilingCount > 0
            ? `公告实采 ${natDevsMeta.liveFilingCount}/${devs.length} 家 · ${natDevsMeta.updatedAt}`
            : `全口径 ${fmtNum(privTop.salesYi, 0)}亿 · 统计局总盘联动`
        }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      const showDevs = compact ? devs.slice(0, 7) : devs;
      if (!dryRun) {
        y = drawCanvasSectionTitle(
          ctx, st, padX, y, innerW,
          `01 全国房企商品房销售 Top ${showDevs.length}（全口径 / 权益 / 市占率与所有制结构）`,
          `央企 ${mix.soePct}% · 地方国企 ${mix.localPct}% · 混合 ${mix.mixedPct}% · 民企 ${mix.privatePct}%`
        );
        const barH = 12;
        const segs = [
          { pct: mix.soePct, col: '#1D4ED8' },
          { pct: mix.localPct, col: '#0891B2' },
          { pct: mix.mixedPct, col: '#7C3AED' },
          { pct: mix.privatePct, col: '#D97706' }
        ];
        let bx = padX;
        segs.forEach((sg) => {
          const sw = (innerW * sg.pct) / 100;
          if (sw > 0.5) {
            ctx.fillStyle = sg.col;
            ctx.fillRect(bx, y, sw, barH);
            bx += sw;
          }
        });
      } else {
        y += 28;
      }
      y += 20;

      const dCols = [
        { label: '#', x: 14, w: 32, align: 'center' },
        { label: '开发商名称', x: 52, w: 122, align: 'left' },
        { label: '属性', x: 180, w: 74, align: 'left' },
        { label: '全口径(亿)', x: 262, w: 94, align: 'right' },
        { label: '权益(亿)', x: 364, w: 84, align: 'right' },
        { label: '面积(万㎡)', x: 456, w: 86, align: 'right' },
        { label: '全国市占', x: 550, w: 76, align: 'right' },
        { label: '口径', x: 634, w: 66, align: 'center' },
        { label: '代表热销项目', x: 708, w: innerW - 722, align: 'left' }
      ];
      const dRows = showDevs.map((d) => {
        const srcTag = d.sourceType === 'live_filing' ? '公告实采' : (d.sourceType === 'kv_override' ? '最新校正' : '基准');
        const srcCol = d.sourceType === 'live_filing' ? posCol : (d.sourceType === 'kv_override' ? st.accent : st.sub);
        return [
          { text: String(d.rank), bold: true, color: d.rank <= 3 ? st.accent : st.sub },
          { text: d.name, bold: true },
          { text: d.ownership, color: ownColor(d.ownership), bold: true },
          { text: fmtNum(d.salesYi, 0), bold: true, color: st.accent },
          fmtNum(d.equitySalesYi, 0),
          d.areaWanSqm != null ? fmtNum(d.areaWanSqm, 1) : '—',
          { text: `${Number(d.marketSharePct || 0).toFixed(2)}%`, bold: true, color: posCol },
          { text: srcTag, color: srcCol, bold: d.sourceType !== 'benchmark' },
          d.repProjects || '—'
        ];
      });
      y = dryRun ? y + 36 + dRows.length * rowH + 14 : drawCanvasTable(ctx, st, padX, y, innerW, dCols, dRows, rowH);

      const champCities = compact
        ? allRankCities.slice().sort((a, b) => ((b.top10Projects?.[0]?.salesYi || 0) - (a.top10Projects?.[0]?.salesYi || 0))).slice(0, 10)
        : allRankCities;
      const champRowH = compact ? 26 : 25;
      if (!dryRun) {
        y = drawCanvasSectionTitle(
          ctx, st, padX, y, innerW,
          `02 全国 ${allRankCities.length} 重点城市 2026 YTD 单盘销售状元巡礼${compact ? '（节选 Top 10）' : ''}`,
          compact ? '切换 2×长图 / 3:4 导出全部 32 城状元盘' : '覆盖一线/新一线/强二线及珠海·三亚 · 各城销冠盘与均价'
        );
      } else {
        y += 28;
      }
      const cCols = [
        { label: '城市', x: 14, w: 102, align: 'left' },
        { label: '单盘销冠 (Top 1)', x: 122, w: 192, align: 'left' },
        { label: '定位', x: 320, w: 92, align: 'left' },
        { label: '所在板块', x: 418, w: 132, align: 'left' },
        { label: '操盘开发商', x: 558, w: 112, align: 'left' },
        { label: '销售额(亿)', x: 678, w: 94, align: 'right' },
        { label: '面积(万㎡)', x: 780, w: 86, align: 'right' },
        { label: '成交均价', x: 874, w: innerW - 888, align: 'right' }
      ];
      const cRows = champCities.map((c) => {
        const p1 = (c.top10Projects || [])[0] || {};
        return [
          { text: `${c.zh}·${String(c.region || '').slice(0, 3)}`, bold: true },
          { text: p1.name || '—', bold: true },
          p1.tierTag || '—',
          p1.district || '—',
          p1.developer || '—',
          { text: fmtNum(p1.salesYi, 1), bold: true, color: st.accent },
          fmtNum(p1.areaWanSqm, 1),
          `¥${fmtNum(p1.avgPriceYuan, 0)}`
        ];
      });
      y = dryRun ? y + 36 + cRows.length * champRowH + 14 : drawCanvasTable(ctx, st, padX, y, innerW, cCols, cRows, champRowH);
    } else if (cfg.topic === 'china_city_top10') {
      const focusC = focusCityObj || allRankCities[1] || allRankCities[0];
      const projects = focusC?.top10Projects || [];
      const devs = focusC?.top10Developers || [];
      const mix = calcOwnershipMix(devs);
      const citySalesTotal = Number(focusC?.salesValueYi ?? focusC?.fundamentals10y?.salesValueYi?.[10]) || 1;
      const cityAreaTotal = Number(focusC?.salesAreaWanSqm ?? focusC?.fundamentals10y?.salesAreaWanSqm?.[10]) || 0;
      const citySalesYoy = focusC?.salesYoyPct ?? focusC?.fundamentals10y?.ytdYoyPct?.salesValue;
      const p1 = projects[0] || {};
      const d1 = devs[0] || {};
      const top10ProjSum = projects.reduce((s, p) => s + (Number(p.salesYi) || 0), 0);
      const kpis = [
        { label: `${focusC.zh} 26YTD 销售额`, value: `${fmtNum(citySalesTotal, 0)}亿`, sub: `同比 ${fmtSigned(citySalesYoy, 1)} · 面积 ${fmtNum(cityAreaTotal, 0)}万㎡`, color: st.accent },
        { label: '单盘销售状元 (Top 1)', value: p1.name || '—', sub: `${fmtNum(p1.salesYi, 1)}亿 · ¥${fmtNum(p1.avgPriceYuan, 0)}/㎡ · ${p1.developer || ''}` },
        { label: '房企榜首 / CR10集中度', value: `${d1.name || '—'} · ${mix.cr10Pct}%`, sub: `榜首 ${fmtNum(d1.salesYi, 0)}亿 · Top10合计 ${fmtNum(mix.totalYi, 0)}亿` },
        { label: '央国企 vs 民企结构', value: `国央${(mix.soePct + mix.localPct).toFixed(0)}% / 民${mix.privatePct.toFixed(0)}%`, sub: `央${mix.counts.soe} · 地国${mix.counts.local} · 混${mix.counts.mixed} · 民${mix.counts.private} (共10家)`, color: posCol }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      const showProj = compact ? projects.slice(0, 6) : projects;
      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, `01 ${focusC.zh} 2026 YTD 地产销售项目 Top ${showProj.length}`, `Top10合计 ${fmtNum(top10ProjSum, 1)}亿 (占全市 ${((top10ProjSum / citySalesTotal) * 100).toFixed(1)}%)`);
      else y += 28;
      const pCols = [
        { label: '#', x: 14, w: 34, align: 'center' },
        { label: '项目案名', x: 56, w: 185, align: 'left' },
        { label: '所在板块', x: 248, w: 135, align: 'left' },
        { label: '定位标签', x: 390, w: 92, align: 'left' },
        { label: '操盘开发商', x: 490, w: 120, align: 'left' },
        { label: '销售额(亿)', x: 620, w: 105, align: 'right' },
        { label: '面积(万㎡)', x: 735, w: 100, align: 'right' },
        { label: '成交均价(元/㎡)', x: 845, w: innerW - 860, align: 'right' }
      ];
      const pRows = showProj.map((p) => [
        { text: String(p.rank), bold: true, color: p.rank <= 3 ? st.accent : st.sub },
        { text: p.name, bold: true },
        p.district,
        p.tierTag,
        p.developer,
        { text: fmtNum(p.salesYi, 1), bold: true, color: st.accent },
        fmtNum(p.areaWanSqm, 1),
        `¥${fmtNum(p.avgPriceYuan, 0)}`
      ]);
      const rowH = compact ? 27 : 28;
      y = dryRun ? y + 36 + pRows.length * rowH + 14 : drawCanvasTable(ctx, st, padX, y, innerW, pCols, pRows, rowH);

      const showDevs = compact ? devs.slice(0, 6) : devs;
      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, `02 ${focusC.zh} 2026 YTD 房企销售 Top ${showDevs.length} 与所有制格局`, `央企 ${mix.soePct}% · 地方国企 ${mix.localPct}% · 混合 ${mix.mixedPct}% · 民企 ${mix.privatePct}%`);
      else y += 28;

      // Ownership stacked bar on canvas
      if (!dryRun) {
        const barH = 12;
        const segs = [
          { pct: mix.soePct, col: '#1D4ED8' },
          { pct: mix.localPct, col: '#0891B2' },
          { pct: mix.mixedPct, col: '#7C3AED' },
          { pct: mix.privatePct, col: '#D97706' }
        ];
        let bx = padX;
        segs.forEach((sg) => {
          const sw = (innerW * sg.pct) / 100;
          if (sw > 0.5) {
            ctx.fillStyle = sg.col;
            ctx.fillRect(bx, y, sw, barH);
            bx += sw;
          }
        });
      }
      y += 20;

      const dCols = [
        { label: '#', x: 14, w: 34, align: 'center' },
        { label: '开发商名称', x: 56, w: 130, align: 'left' },
        { label: '属性', x: 192, w: 78, align: 'left' },
        { label: '全口径(亿)', x: 278, w: 96, align: 'right' },
        { label: '权益(亿)', x: 382, w: 88, align: 'right' },
        { label: '面积(万㎡)', x: 478, w: 92, align: 'right' },
        { label: '市占率', x: 578, w: 78, align: 'right' },
        { label: '代表热销项目', x: 668, w: innerW - 682, align: 'left' }
      ];
      const ownColor = (o) => {
        const s = String(o || '');
        if (s.includes('央企')) return '#1D4ED8';
        if (s.includes('国企')) return '#0891B2';
        if (s.includes('混合')) return '#7C3AED';
        return '#D97706';
      };
      const dRows = showDevs.map((d) => [
        { text: String(d.rank), bold: true, color: d.rank <= 3 ? st.accent : st.sub },
        { text: d.name, bold: true },
        { text: d.ownership, color: ownColor(d.ownership), bold: true },
        { text: fmtNum(d.salesYi, 0), bold: true },
        fmtNum(d.equitySalesYi, 0),
        fmtNum(d.areaWanSqm, 1),
        { text: `${Number(d.marketSharePct || 0).toFixed(1)}%`, bold: true, color: posCol },
        d.repProjects || '—'
      ]);
      y = dryRun ? y + 36 + dRows.length * rowH + 14 : drawCanvasTable(ctx, st, padX, y, innerW, dCols, dRows, rowH);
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
    } else if (cfg.topic === 'global_structure_tax') {
      const avgOwn = countries.reduce((s, c) => s + (c.structure?.homeownershipPct || 0), 0) / Math.max(1, countries.length);
      const minRateC = countries.slice().sort((a, b) => a.financeAndTax.mortgageRatePct - b.financeAndTax.mortgageRatePct)[0];
      const maxRateC = countries.slice().sort((a, b) => b.financeAndTax.mortgageRatePct - a.financeAndTax.mortgageRatePct)[0];
      const avgTax = countries.reduce((s, c) => s + (c.financeAndTax?.propertyTaxPct || 0), 0) / Math.max(1, countries.length);
      const freeholdCnt = countries.filter((c) => String(c.financeAndTax?.tenureType || '').includes('Freehold')).length;
      const kpis = [
        { label: '20国平均住房自有率', value: `${avgOwn.toFixed(1)}%`, sub: '中国/新加坡高自有 vs 瑞士/德国租住为主' },
        { label: '按揭利率极差 (低→高)', value: `${minRateC?.financeAndTax?.mortgageRatePct.toFixed(2)}% – ${maxRateC?.financeAndTax?.mortgageRatePct.toFixed(1)}%`, sub: `${minRateC?.zh} 最低 vs ${maxRateC?.zh} 最高`, color: st.accent },
        { label: '年化房产税中枢', value: `${avgTax.toFixed(2)}% / 年`, sub: '美/加/日高持有税 vs 东亚重交易税' },
        { label: '永久产权制度占比', value: `${freeholdCnt} / ${countries.length} 国`, sub: '其余为土地批租(70年/99年)混合制', color: posCol }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      const showCountries = compact ? countries.slice(0, 10) : countries;
      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, `01 全球 ${showCountries.length} 国房产结构、杠杆与持有税制全景对照`, '与网页视图 1:1 同步 · 嵌入式双色结构条 + 金融税制');
      else y += 28;
      const rH = compact ? 38 : 40;
      const tableH = 30 + 32 + showCountries.length * rH + 6 + 14;
      y = dryRun ? y + tableH : drawCanvasStructureTable(ctx, st, padX, y, innerW, showCountries, rH);
    } else if (cfg.topic === 'global_cities_cashflow') {
      const sortedGC = gCities.slice().sort((a, b) => (b.corePriceUsdSqm || 0) - (a.corePriceUsdSqm || 0));
      const posCarryCnt = gCities.filter((c) => c.yieldSpreadPct > 0).length;
      const topCarry = gCities.slice().sort((a, b) => b.yieldSpreadPct - a.yieldSpreadPct)[0];
      const topPx = sortedGC[0];
      const avgSpread = gCities.reduce((s, c) => s + (c.yieldSpreadPct || 0), 0) / Math.max(1, gCities.length);
      const kpis = [
        { label: '全球最高核心区单价', value: fmtGlobalPrice(topPx?.corePriceUsdSqm), sub: `${topPx?.zh} · 币种 ${reState.currency}`, color: st.accent },
        { label: '正净利差现金流城市', value: `${posCarryCnt} / ${gCities.length} 城`, sub: '租金回报 > 按揭利率（正向现金流）', color: posCol },
        { label: '现金流利差冠军', value: `${topCarry?.zh} ${fmtSigned(topCarry?.yieldSpreadPct, 2)}`, sub: `毛租金 ${topCarry?.grossRentalYieldPct.toFixed(2)}% vs 按揭 ${topCarry?.mortgageRatePct.toFixed(2)}%`, color: posCol },
        { label: `${gCities.length}城平均净利差`, value: fmtSigned(avgSpread, 2), sub: '区分“现金流驱动”与“高息承压”市场', color: avgSpread >= 0 ? posCol : negCol }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, `01 全球 ${gCities.length} 大核心城市估值与租售利差象限雷达`, '横轴=房价收入比 · 纵轴=租售净利差');
      else y += 28;
      const scH = compact ? 220 : 285;
      if (!dryRun) y = drawCanvasValuationScatter(ctx, st, padX, y, innerW, scH, gCities);
      else y += scH + 14;

      const showCities = compact ? sortedGC.slice(0, 10) : sortedGC;
      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, `02 全球 ${showCities.length} 大核心城市绝对房价与现金流回报对比表`, `当前币种: ${reState.currency} · 按核心区均价降序`);
      else y += 28;
      const cCols = [
        { label: '城市', x: 14, w: 132, align: 'left' },
        { label: '核心区均价', x: 150, w: 105, align: 'right' },
        { label: '非核心均价', x: 262, w: 105, align: 'right' },
        { label: '近1年', x: 374, w: 66, align: 'right' },
        { label: '近10年', x: 448, w: 72, align: 'right' },
        { label: '房价收入比', x: 528, w: 76, align: 'right' },
        { label: '毛租金', x: 612, w: 66, align: 'right' },
        { label: '按揭利率', x: 686, w: 70, align: 'right' },
        { label: '净利差', x: 764, w: 72, align: 'right' },
        { label: '现金流象限', x: 846, w: innerW - 860, align: 'right' }
      ];
      const qLabel = (q) => {
        if (q === 'value_yield' || q === 'cashflow_positive') return { text: '正利差价值', color: posCol, bold: true };
        if (q === 'stabilizing') return { text: '筑底修复', color: '#2563EB', bold: true };
        if (q === 'rate_pressure') return { text: '高息承压', color: '#D97706' };
        return { text: '高估/敏感', color: negCol };
      };
      const cRows = showCities.map((c) => [
        { text: c.zh, bold: true },
        { text: fmtGlobalPrice(c.corePriceUsdSqm), bold: true },
        fmtGlobalPrice(c.nonCorePriceUsdSqm),
        { text: fmtSigned(c.yoyPct, 1), color: c.yoyPct >= 0 ? posCol : negCol },
        { text: fmtSigned(c.tenYearPct, 1), color: c.tenYearPct >= 0 ? posCol : negCol },
        `${c.priceToIncome}x`,
        `${c.grossRentalYieldPct.toFixed(2)}%`,
        `${c.mortgageRatePct.toFixed(2)}%`,
        { text: fmtSigned(c.yieldSpreadPct, 2), color: c.yieldSpreadPct >= 0 ? posCol : negCol, bold: true },
        qLabel(c.quadrant)
      ]);
      const rH = compact ? 26 : 26;
      y = dryRun ? y + 36 + cRows.length * rH + 14 : drawCanvasTable(ctx, st, padX, y, innerW, cCols, cRows, rH);
    } else if (cfg.topic === 'china_policy_prices') {
      const avgDd = cnCities.reduce((s, c) => s + c.price5y.drawdownPct, 0) / Math.max(1, cnCities.length);
      const kpis = [
        { label: '5年期以上 LPR', value: `${lprInfo.value.toFixed(2)}%`, sub: '较2021累计下调 125bp', color: st.accent },
        { label: '11城限购全面取消', value: `${fullOpenCnt} / ${cnCities.length}`, sub: '首付统一下限 15%' },
        { label: '11城二手平均回撤', value: fmtSigned(avgDd, 1), sub: '较2021–2022峰值均值', color: negCol },
        { label: '首套商贷主流利率', value: '2.95%–3.05%', sub: '取消利率下限与普宅标准' }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 5 年期基准/LPR 利率 10 年下行轨迹（2016–2026 YTD）', '2016 固定起点 · 累计下行 150bp');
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

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 江浙沪 5 城（沪·杭·苏·宁·锡）近 10 年二手均价走势', '2016 固定起点 – 2026 YTD 元/㎡');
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

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, `02 ${focusC.zh} 6 大代表细分板块均价、10年涨幅与抗跌评级`, '2016 起点 vs 2026 YTD');
      else y += 28;
      const cols = [
        { label: '板块名称', x: 14, w: 195, align: 'left' },
        { label: '板块定位', x: 215, w: 95, align: 'left' },
        { label: '2016起点价', x: 320, w: 100, align: 'right' },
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
      const fcLast = Math.max(0, (fcNat.listedSetsWan?.length || 1) - 1);
      const fcLbl = fcNat.years?.[fcLast] || '2026YTD';
      const gAll = ((fcNat.listedSetsWan?.[fcLast] / Math.max(0.1, fcNat.listedSetsWan?.[0]) - 1) * 100);
      const kpis = [
        { label: `全国${fcLbl}挂拍`, value: `${fmtNum(fcNat.listedSetsWan?.[fcLast], 1)}万套`, sub: `较2016增长 ${fmtSigned(gAll, 0)}`, color: negCol },
        { label: `${fcLbl}成交与清仓率`, value: `${fmtNum(fcNat.soldSetsWan?.[fcLast], 1)}万套`, sub: `清仓率 ${fcNat.clearanceRatePct?.[fcLast]}%` },
        { label: '平均成交折价率', value: `${((fcNat.discountRatePct?.[fcLast] || 71.8) / 10).toFixed(2)}折`, sub: `平均溢价 +${fcNat.avgPremiumPct?.[fcLast]}%`, color: st.accent },
        { label: '标的资产结构', value: `住${fcNat.byType?.residentialPct}% / 商${fcNat.byType?.commercialPct}%`, sub: `工业 ${fcNat.byType?.industrialPct}% · 其他 ${fcNat.byType?.otherPct}%` }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 全国法拍房全周期挂拍、成交与同比增速走势（万套）', `2016–${fcLbl}`);
      else y += 28;
      const chH = compact ? 185 : 225;
      if (!dryRun) y = drawCanvasForeclosureChart(ctx, st, padX, y, innerW, chH, fcNat);
      else y += chH + 14;

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, `02 11 重点城市法拍房 2016–${fcLbl} 增长、折价与风险排行`, '单位：套');
      else y += 28;
      const showCities = compact ? cnCities.slice(0, 7) : cnCities;
      const cols = [
        { label: '城市', x: 14, w: 120, align: 'left' },
        { label: '2016挂拍', x: 140, w: 95, align: 'right' },
        { label: `${fcLbl}挂拍`, x: 245, w: 100, align: 'right' },
        { label: `${fcLbl}成交`, x: 355, w: 95, align: 'right' },
        { label: '较2016增幅', x: 460, w: 95, align: 'right' },
        { label: '清仓率', x: 565, w: 85, align: 'right' },
        { label: '均折价', x: 660, w: 85, align: 'right' },
        { label: '住宅占比', x: 755, w: 95, align: 'right' },
        { label: '风险评级', x: 860, w: innerW - 875, align: 'right' }
      ];
      const rows = showCities.map((c) => {
        const f = c.foreclosure5y;
        const cLast = Math.max(0, (f.listedSets?.length || 1) - 1);
        const cgAll = ((f.listedSets[cLast] / Math.max(1, f.listedSets[0]) - 1) * 100);
        return [
          c.inYrd ? `${c.zh} · 江浙沪` : c.zh,
          fmtNum(f.listedSets[0]),
          { text: fmtNum(f.listedSets[cLast]), bold: true },
          fmtNum(f.soldSets[cLast]),
          { text: fmtSigned(cgAll, 0), color: negCol },
          `${f.clearanceRatePct.toFixed(1)}%`,
          `${(f.discountRatePct / 10).toFixed(2)}折`,
          `${f.residentialSharePct}%`,
          { text: f.riskLevel, color: f.riskLevel === '低' ? posCol : (f.riskLevel === '中高' ? negCol : st.accent), bold: true }
        ];
      });
      y = dryRun ? y + 36 + rows.length * 29 + 14 : drawCanvasTable(ctx, st, padX, y, innerW, cols, rows, 29);
    } else if (cfg.topic === 'china_land') {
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

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 全国近 10 年（2016固定起点 – 2026 YTD）分用地类型土拍收入', '亿元 · 住宅 / 商业 / 办公 / 工业 / 其他');
      else y += 28;
      const chH = compact ? 190 : 235;
      if (!dryRun) y = drawCanvasLandStacked(ctx, st, padX, y, innerW, chH, nat.landAuction || []);
      else y += chH + 14;

      if (!dryRun) y = drawCanvasSectionTitle(ctx, st, padX, y, innerW, '02 11 重点城市 2026 YTD 土拍规模、收入与用地拆解榜', '按出让金降序 · 2016 起点参照');
      else y += 28;
      const sortedLand = cnCities.slice().sort((a, b) => (getLatestLand(b.landAuction).revenueYi || 0) - (getLatestLand(a.landAuction).revenueYi || 0));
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
        const ytd = getLatestLand(c.landAuction);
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

    } else if (cfg.topic === 'us_model_report') {
      const us = getMergedUsData() || reState.usBase || {};
      const k = us.overviewKpis || {};
      const om = us.operatingModel || {};

      const kpis = [
        { label: '美国住宅总市值 / 综合LTV', value: `$${Number(k.totalHousingValueUsdTn || 51.8).toFixed(1)}T`, sub: `按揭余额 $${k.mortgageDebtUsdTn}T · 综合LTV ${k.aggregateLtvPct}%`, color: '#1D4ED8' },
        { label: '30年固定按揭利率', value: `${Number(k.marketMortgage30yPct || 6.25).toFixed(2)}%`, sub: `存量有效 ${k.avgEffectiveMortgagePct}% · 锁死利差 +${k.lockInSpreadPct}%`, color: '#B42318' },
        { label: '存量二手 / 30Y固息占比', value: `${k.resaleSharePct}% / ${k.fixed30ySharePct}%`, sub: `独栋 ${k.detachedSharePct}% · 公募REITs $${k.reitsMarketCapUsdTn}T`, color: '#059669' },
        { label: '地方房产税占比 / 中位房价', value: `${k.propertyTaxShareLocalRevPct}%`, sub: `全美中位价 $${fmtNum(Math.round((k.medianHomePriceUsd || 422000) / 1000))}K · 均税率 1.1%`, color: st.accent }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      // Section 01: Iron Triangle 3-card closed loop
      y = dryRun ? y + 28 : drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 美国房地产运行机制“铁三角”闭环', '金融证券化 × 财税约束 × 存量机构化');
      const triCards = (om.ironTriangle || []).map((t, i) => ({
        tag: t.step,
        badge: t.metric,
        title: t.titleZh,
        body: t.summaryZh,
        color: ['#1D4ED8', '#0891B2', '#059669'][i % 3]
      }));
      y = drawCanvasCardGrid(ctx, st, padX, y, innerW, triCards, 3, { maxBodyLines: compact ? 4 : 5, minCardH: 126 }, dryRun);

      // Section 02: 4 Pillars (skip in compact square_11 to maintain clean aspect ratio)
      if (!compact) {
        y = dryRun ? y + 28 : drawCanvasSectionTitle(ctx, st, padX, y, innerW, '02 四大底层支柱核心机制（市场 · 金融 · 建商/REITs · 税制）', 'MLS透明交易 · 次贷后风控 · 轻资产期权拿地');
        const pilCards = (om.pillars || []).map((p, i) => ({
          tag: p.tag,
          badge: p.metricBadge,
          title: p.titleZh,
          body: (p.highlights || []).join(' '),
          color: ['#1D4ED8', '#7C3AED', '#059669', '#D97706'][i % 4]
        }));
        y = drawCanvasCardGrid(ctx, st, padX, y, innerW, pilCards, 2, { maxBodyLines: 4, minCardH: 112 }, dryRun);
      }

      // Section 03: 8-dimension US vs China Operating Model Comparison Matrix
      y = dryRun ? y + 28 : drawCanvasSectionTitle(ctx, st, padX, y, innerW, `${compact ? '02' : '03'} 中美房地产运行模式 8 维核心对比矩阵`, '制度底层差异与演进方向');
      const matrixAll = om.cnUsComparisonMatrix || [];
      const showMatrix = compact ? matrixAll.slice(0, 6) : matrixAll;
      const cols = [
        { label: '核心维度', x: 12, w: 108, align: 'left', maxLines: 2 },
        { label: '美国成熟运行模式', x: 128, w: 300, align: 'left', maxLines: 2 },
        { label: '中国现行/历史模式', x: 438, w: 288, align: 'left', maxLines: 2 },
        { label: '中国中长期演进方向', x: 736, w: innerW - 748, align: 'left', maxLines: 2 }
      ];
      const rows = showMatrix.map((m) => [
        { text: m.dimension, bold: true },
        m.usModel,
        { text: m.cnModel, color: st.sub },
        { text: m.cnEvolutionTrend, bold: true, color: '#1D4ED8' }
      ]);
      y = drawCanvasWrappedTable(ctx, st, padX, y, innerW, cols, rows, { lineH: 15, padV: 8, maxLines: 2, fontPx: 10.6 }, dryRun);

    } else if (cfg.topic === 'cn_us_cycle_outlook') {
      const us = getMergedUsData() || reState.usBase || {};
      const sc = us.stageComparison || {};
      const s = sc.series || {};
      const cm = us.coreMetros || {};
      const out = us.chinaOutlook || {};
      const metros = cm.metros || [];

      const kpis = [
        { label: '中国当前复合阶段坐标', value: '美78-82 × 10-12', sub: '存量切换拐点 + 信用出清下半场', color: '#B42318' },
        { label: '中国商品房28年名义指数', value: '511 (98=100)', sub: '2021峰值561 · 较峰回调 -8.9%', color: '#D97706' },
        { label: '美国06–12次贷出清基准', value: '-26.8% / 5年', sub: 'T+5触底 · 核心城T+10重返前高', color: '#1D4ED8' },
        { label: '中国千人新开工套数', value: '4.4 套/千人', sub: '已贴近美国成熟稳态 4.0 套', color: '#059669' }
      ];
      y = dryRun ? y + 98 : drawCanvasKpiRow(ctx, st, padX, y, innerW, kpis);

      // Section 01: US vs China 30Y Development-Stage Dual-Anchor Line Chart
      y = dryRun ? y + 28 : drawCanvasSectionTitle(ctx, st, padX, y, innerW, '01 中美同发展阶段 30 年走势双锚对照（起点 Y0=100）', '中国1998–2026 vs 美国1950–1980(主锚) & 1996–2026(副锚)');
      const stageLabels = (sc.offsetLabels || []).map((o, i) => `${o}/${(sc.chinaYears?.[i] || '').slice(-2)}`);
      const stageSeries = [
        { label: '美国增长期 1950–1980', shortLabel: '美50-80', values: s.us1950Nominal || [], color: '#1D4ED8', width: 2.5 },
        { label: '中国商品房 1998–2026', shortLabel: '中国98-26', values: s.chinaNationalNominal || [], color: '#B42318', width: 2.8 },
        { label: '美国金融期 1996–2026', shortLabel: '美96-26', values: s.us1996Nominal || [], color: '#059669', width: 2.1, dashed: true }
      ];
      const stageH = compact ? 210 : 242;
      y = dryRun ? y + stageH + 14 : drawCanvasLineChart(ctx, st, padX, y, innerW, stageH, stageLabels, stageSeries, {
        baseline: 100,
        yFormat: (v) => v.toFixed(0),
        legendItems: [
          { label: '美国 1950–1980(增长主锚)', color: '#1D4ED8' },
          { label: '中国 1998–2026(商品房28年)', color: '#B42318' },
          { label: '美国 1996–2026(金融次贷副锚)', color: '#059669' }
        ]
      });

      // Section 02: US 8 Core Metros 30Y Divergence Chart & Table
      y = dryRun ? y + 28 : drawCanvasSectionTitle(ctx, st, padX, y, innerW, '02 美国 8 大代表性核心都市圈 30 年分化走势（1996–2026）', '1996=100 · 供给弹性 × 产业造血 × 税收迁移');
      const metroSeries = [
        ...metros.map((m) => ({
          label: m.zh,
          shortLabel: `${m.zh.replace('都市圈', '')} ${m.index1996[m.index1996.length - 1]}`,
          values: m.index1996,
          color: m.color,
          width: 2.2
        })),
        { label: '全美均值', shortLabel: '全美415', values: cm.usNationalRef || [], color: dark ? '#E2E8F0' : '#111827', width: 1.7, dashed: true }
      ];
      const metroChartH = compact ? 200 : 238;
      y = dryRun ? y + metroChartH + 14 : drawCanvasLineChart(ctx, st, padX, y, innerW, metroChartH, cm.yearLabels || [], metroSeries, {
        baseline: 100,
        yFormat: (v) => v.toFixed(0)
      });

      if (!compact) {
        const mCols = [
          { label: '美国都市圈 · 原型', x: 12, w: 196, align: 'left', wrap: false },
          { label: '30年指数', x: 214, w: 66, align: 'right', wrap: false },
          { label: '30Y CAGR', x: 286, w: 72, align: 'right', wrap: false },
          { label: '08次贷回撤', x: 364, w: 76, align: 'right', wrap: false },
          { label: '22年后涨跌', x: 446, w: 76, align: 'right', wrap: false },
          { label: '核心均价', x: 528, w: 86, align: 'right', wrap: false },
          { label: '供给弹性', x: 624, w: 158, align: 'left', maxLines: 1 },
          { label: '中国映射城市', x: 790, w: innerW - 802, align: 'left', maxLines: 1 }
        ];
        const mRows = metros.map((m) => [
          { text: `${m.zh} · ${m.archetypeZh}`, bold: true, color: m.color },
          { text: String(m.index1996[m.index1996.length - 1]), bold: true },
          { text: `+${m.cagr30yPct.toFixed(1)}%`, bold: true, color: posCol },
          { text: `${m.gfcDrawdownPct.toFixed(1)}%`, color: negCol },
          { text: fmtSigned(m.post2022ChangePct, 1), color: m.post2022ChangePct >= 0 ? posCol : negCol },
          fmtGlobalPrice(m.corePriceUsdSqm),
          { text: m.supplyElasticity, color: st.sub },
          { text: m.cnMirror, bold: true }
        ]);
        y = drawCanvasWrappedTable(ctx, st, padX, y, innerW, mCols, mRows, { lineH: 14, padV: 7, maxLines: 1, fontPx: 10.5 }, dryRun);
      }

      // Section 03: China 5-10Y Tiered Outlook (4 Archetype Mapping Cards + 3 Bottom Signals)
      y = dryRun ? y + 28 : drawCanvasSectionTitle(ctx, st, padX, y, innerW, '03 以美为镜：中国楼市未来 5–10 年分层走势预判', '核心资产化 · 科创高弹性 · 供给定上限 · 租金定价');
      const outlookCards = (out.archetypeMappings || []).map((mp) => ({
        tag: mp.tierZh,
        badge: mp.horizonTag,
        title: `${mp.cnCities}  ←  ${mp.usMirror.replace('对标：', '').replace('警示对标：', '')}`,
        sub: `预判：${mp.outlook5to10y}`,
        body: mp.logicZh,
        color: mp.color
      }));
      y = drawCanvasCardGrid(ctx, st, padX, y, innerW, outlookCards, 2, { maxBodyLines: compact ? 3 : 4, minCardH: compact ? 116 : 126 }, dryRun);

      if (!compact) {
        const sigCards = (out.bottomSignals || []).map((sig) => ({
          tag: sig.signalZh,
          badge: `${sig.statusZh} · ${sig.progressPct}%`,
          title: sig.current,
          sub: `企稳阈值：${sig.threshold}`,
          body: sig.detailZh,
          color: '#059669'
        }));
        y = drawCanvasCardGrid(ctx, st, padX, y, innerW, sigCards, 3, { maxBodyLines: 3, minCardH: 112 }, dryRun);
      }
    }

    // Footer provenance
    if (!dryRun) {
      const prov = getPosterSourceProvenance(true);
      ctx.strokeStyle = dark ? 'rgba(255,255,255,0.14)' : 'rgba(0,0,0,0.12)';
      ctx.beginPath(); ctx.moveTo(padX, y + 6); ctx.lineTo(padX + innerW, y + 6); ctx.stroke();
      ctx.fillStyle = st.sub;
      ctx.font = '500 11px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.textAlign = 'left';
      ctx.fillText(cfg.footerNote || 'DAVYLAB · FinHub 全球与中国房地产全景投研（仅供参考，不构成投资建议）', padX, y + 24, innerW - 180);
      ctx.font = '500 10px -apple-system, BlinkMacSystemFont, "PingFang SC", sans-serif';
      ctx.fillText(`集采来源：${prov.summary} · 同步 ${prov.updatedAt}`, padX, y + 42, innerW);
      if (cfg.showWatermark) {
        ctx.textAlign = 'right';
        ctx.fillStyle = st.accent;
        ctx.font = 'bold 11.5px ui-monospace, SFMono-Regular, monospace';
        ctx.fillText('FINHUB · REAL ESTATE LAB', padX + innerW, y + 26);
        ctx.textAlign = 'left';
      }
    }
    return y + 58;
  }

  function drawPosterCanvas(canvas, st) {
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const cfg = reState.poster;
    const dpr = 2;

    if (!reState.globalBase || !reState.chinaBase || !reState.usBase || (cfg.topic === 'china_city_price_map' && !reState.cityMaps)) {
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

    if (cfg.topic === 'china_city_price_map' && window.FinHubCityPriceMap) {
      const cnCities = getMergedChinaCities();
      const focusC = cnCities.find((c) => c.id === cfg.focusCity) || cnCities.find((c) => c.id === 'suzhou') || cnCities[0];
      const cityMap = reState.cityMaps?.cities?.[focusC?.id];
      const prov = getPosterSourceProvenance(true);
      if (focusC && cityMap) {
        if (cfg.showQr && typeof window.FinHubCityPriceMap.loadQrImage === 'function') {
          window.FinHubCityPriceMap.loadQrImage().then((img) => {
            if (img && document.getElementById('poster-modal')?.classList?.contains('open') && reState.poster.topic === 'china_city_price_map') {
              window.FinHubCityPriceMap.renderCityPriceMapPoster(canvas, focusC, cityMap, {
                format: cfg.format,
                colorMode: cfg.mapColorMode || 'price',
                showWatermark: cfg.showWatermark,
                showQr: Boolean(cfg.showQr),
                customTitle: cfg.customTitle,
                customSubtitle: cfg.customSubtitle,
                footerNote: cfg.footerNote,
                sourceNote: prov.summary,
                updatedAt: prov.updatedAt
              });
            }
          });
        }
        window.FinHubCityPriceMap.renderCityPriceMapPoster(canvas, focusC, cityMap, {
          format: cfg.format,
          colorMode: cfg.mapColorMode || 'price',
          showWatermark: cfg.showWatermark,
          showQr: Boolean(cfg.showQr),
          customTitle: cfg.customTitle,
          customSubtitle: cfg.customSubtitle,
          footerNote: cfg.footerNote,
          sourceNote: prov.summary,
          updatedAt: prov.updatedAt
        });
        return;
      }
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
    const allRankCities = getAllRankingCities();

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
    const rankGroups = [
      { lbl: zh ? '一线 4 城' : 'Tier-1', list: allRankCities.filter((c) => classifyRankBucket(c) === 'tier1') },
      { lbl: zh ? '长三角' : 'YRD', list: allRankCities.filter((c) => classifyRankBucket(c) === 'yrd') },
      { lbl: zh ? '大湾区（含珠海）' : 'GBA', list: allRankCities.filter((c) => classifyRankBucket(c) === 'gba') },
      { lbl: zh ? '华中 / 成渝 / 西南' : 'Central & SW', list: allRankCities.filter((c) => classifyRankBucket(c) === 'central_sw') },
      { lbl: zh ? '京津 / 山东 / 东北 / 西北' : 'North & NW', list: allRankCities.filter((c) => classifyRankBucket(c) === 'north_nw') },
      { lbl: zh ? '海西 / 海南（含三亚）' : 'Fujian & Hainan', list: allRankCities.filter((c) => classifyRankBucket(c) === 'coastal_hn') }
    ];
    const top10ScopeOpts = `<option value="national" ${cfg.focusCity === 'national' ? 'selected' : ''}>🇨🇳 ${zh ? `全国总榜（全国房企Top10 + ${allRankCities.length}城状元盘）` : `China National (Top 10 Devs + ${allRankCities.length} City #1s)`}</option>`
      + rankGroups.map((g) => `<optgroup label="${esc(g.lbl)}">${g.list.map((c) => `<option value="${c.id}" ${cfg.focusCity === c.id ? 'selected' : ''}>${esc(zh ? `${c.zh} (${c.cluster || c.region})` : `${c.en} (${c.region})`)}</option>`).join('')}</optgroup>`).join('');

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
        <strong style="font-size:13px;">🏠 ${zh ? '房地产专题海报配置' : 'Real Estate Poster Studio'}</strong>
        <button class="btn-mini" onclick="FinHubRealEstate.resetPosterConfig()">${zh ? '恢复默认' : 'Reset'}</button>
      </div>

      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>${zh ? '1. 专题版式模板（14选1）' : '1. Topic Template (14)'}</span></div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">${topicBtns}</div>
      </div>

      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>${zh ? '2. 输出画幅尺寸' : '2. Output Format'}</span></div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">${fmtBtns}</div>
      </div>

      ${(cfg.topic === 'china_city_price_map' || cfg.topic === 'yrd_subdistricts' || cfg.topic === 'china_city_top10') ? `
        <div class="poster-cfg-group">
          <div class="poster-cfg-title"><span>${zh ? (cfg.topic === 'china_city_price_map' ? '3. 选择导出城市（11城真实行政区划图鉴）' : (cfg.topic === 'china_city_top10' ? `3. Top10 榜单范围（支持全国 / ${allRankCities.length}城）` : '3. 细分板块焦点城市')) : '3. Focus Scope'}</span></div>
          <select class="inp poster-field-inp" onchange="FinHubRealEstate.updatePosterField('focusCity', this.value, true)">${cfg.topic === 'china_city_top10' ? top10ScopeOpts : cityOpts}</select>
          ${cfg.topic === 'china_city_price_map' ? `
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">
              <button class="btn-mini" style="${(cfg.mapColorMode || 'price') === 'price' ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstate.updatePosterField('mapColorMode','price',true)">${zh ? '按均价蓝阶着色' : 'Color by Price'}</button>
              <button class="btn-mini" style="${cfg.mapColorMode === 'yoy' ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstate.updatePosterField('mapColorMode','yoy',true)">${zh ? '按近1年涨跌着色' : 'Color by 1Y YoY'}</button>
            </div>
            <div class="poster-chk-grid" style="margin-top:6px;">
              <label class="poster-chk-pill ${cfg.showQr ? 'checked' : ''}">
                <input type="checkbox" ${cfg.showQr ? 'checked' : ''} onchange="FinHubRealEstate.updatePosterField('showQr', this.checked, true)" />
                <span>${zh ? '底部附 DAVYLAB 官方二维码' : 'Include Official QR'}</span>
              </label>
            </div>
          ` : ''}
          ${cfg.topic === 'china_city_top10' ? `
            <div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap;">
              <button class="btn-mini" onclick="FinHubRealEstate.exportDataCsv('${esc(cfg.focusCity === 'national' ? 'national' : (cfg.focusCity || 'shanghai'))}')">⬇ ${zh ? (cfg.focusCity === 'national' ? '导出全国数据 (CSV)' : '导出当前城市数据 (CSV)') : 'Export Scope CSV'}</button>
              ${cfg.focusCity !== 'national' ? `<button class="btn-mini" onclick="FinHubRealEstate.exportDataCsv('national')">⬇ ${zh ? '导出全国数据 (CSV)' : 'Export National CSV'}</button>` : ''}
            </div>
          ` : ''}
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
        <div class="poster-cfg-title" style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span>${zh ? '标题、备注与数据集采来源（留空自动匹配）' : 'Title, Remarks & Data Provenance'}</span>
          <button class="btn-mini" onclick="FinHubRealEstate.refreshAndRedrawPoster()" ${reState.loadingLive ? 'disabled' : ''}>${reState.loadingLive ? '⏳ 刷新中...' : (zh ? '🔄 刷新实采并重绘' : '🔄 Refresh Live')}</button>
        </div>
        <div style="font-size:10.5px;line-height:1.45;color:var(--ink-secondary,#555);background:var(--bg-subtle,rgba(0,0,0,0.03));padding:6px 8px;border-radius:6px;margin-bottom:6px;">
          <strong>${zh ? '集采来源：' : 'Sources: '}</strong>${esc(getPosterSourceProvenance(zh).summary)}<br/>
          <span>${zh ? '最近同步：' : 'Synced: '}${esc(getPosterSourceProvenance(zh).updatedAt)}</span>
        </div>
        <input type="text" class="inp poster-field-inp" placeholder="${esc(POSTER_TOPICS[cfg.topic]?.titleZh || '')}" value="${esc(cfg.customTitle)}" oninput="FinHubRealEstate.updatePosterField('customTitle', this.value, false)" />
        <input type="text" class="inp poster-field-inp" placeholder="${esc(POSTER_TOPICS[cfg.topic]?.subZh || '')}" value="${esc(cfg.customSubtitle)}" oninput="FinHubRealEstate.updatePosterField('customSubtitle', this.value, false)" />
        <input type="text" class="inp poster-field-inp" placeholder="${zh ? '底部署名/备注（默认自动含数据集采来源与风险提示）' : 'Footer Note (includes source provenance)'}" value="${esc(cfg.footerNote)}" oninput="FinHubRealEstate.updatePosterField('footerNote', this.value, false)" />
      </div>
    `;
  }

  async function refreshAndRedrawPoster() {
    renderPosterControls();
    await refreshLive(true);
    renderPosterControls();
    if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas();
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
      focusCity: 'suzhou',
      mapColorMode: 'price',
      showQr: false,
      customTitle: '',
      customSubtitle: '',
      footerNote: '',
      showTimestamp: true,
      showWatermark: true
    };
    renderPosterControls();
    if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas();
  }

  function openAnimPoster(explicitTopic, explicitFocusCity) {
    ensureBaselineLoaded();
    let topic = explicitTopic;
    let city = explicitFocusCity;
    if (!topic) {
      if (reState.chinaTab === 'citymap') {
        topic = 'city_map_evo';
        city = city || reState.mapCity || 'suzhou';
      } else if (reState.chinaTab === 'fundamentals') {
        topic = 'fundamentals_4d';
        city = city || (reState.fundScope && reState.fundScope !== 'yrd' && reState.fundScope !== 'compare' ? reState.fundScope : 'national');
      } else if (reState.chinaTab === 'land') {
        topic = 'land_cycle';
        city = city || (reState.landFocus && reState.landFocus !== 'yrd' ? reState.landFocus : 'national');
      } else if (reState.chinaTab === 'foreclosure') {
        topic = 'foreclosure_cycle';
        city = city || (reState.foreclosureFocus && reState.foreclosureFocus !== 'yrd' ? reState.foreclosureFocus : 'national');
      } else {
        topic = 'price_race';
      }
    }
    if (window.FinHubRealEstateAnimPoster) {
      window.FinHubRealEstateAnimPoster.openAnimPoster(topic, city);
    }
  }

  function openPoster(explicitTopic, explicitFocusCity) {
    if (explicitTopic && POSTER_TOPICS[explicitTopic]) {
      reState.poster.topic = explicitTopic;
      if (explicitTopic === 'china_city_price_map') {
        reState.poster.focusCity = explicitFocusCity || reState.mapCity || 'suzhou';
        reState.poster.mapColorMode = reState.mapColorMode || 'price';
      } else if (explicitFocusCity) {
        reState.poster.focusCity = explicitFocusCity;
      } else if (explicitTopic === 'china_city_top10' && reState.rankCity) {
        reState.poster.focusCity = reState.rankCity;
      }
    } else if (reState.scope === 'global') {
      if (reState.globalTab === 'structure') reState.poster.topic = 'global_structure_tax';
      else if (reState.globalTab === 'cities') reState.poster.topic = 'global_cities_cashflow';
      else reState.poster.topic = 'global_10y';
    } else if (reState.scope === 'us') {
      reState.poster.topic = reState.usTab === 'model' ? 'us_model_report' : 'cn_us_cycle_outlook';
    } else if (reState.chinaTab === 'fundamentals') {
      reState.poster.topic = 'china_fundamentals';
    } else if (reState.chinaTab === 'jpcompare') {
      reState.poster.topic = 'cn_jp_cycle';
    } else if (reState.chinaTab === 'rankings') {
      reState.poster.topic = 'china_city_top10';
      if (reState.rankCity) {
        reState.poster.focusCity = reState.rankCity;
      }
    } else if (reState.chinaTab === 'foreclosure') {
      reState.poster.topic = 'china_foreclosure';
    } else if (reState.chinaTab === 'land') {
      reState.poster.topic = 'china_land';
    } else if (reState.chinaTab === 'citymap') {
      reState.poster.topic = 'china_city_price_map';
      reState.poster.focusCity = reState.mapCity || 'suzhou';
      reState.poster.mapColorMode = reState.mapColorMode || 'price';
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
      ? renderChapterHeader(ctx, st, numStr, '全球与中国房地产全景（20国 × 11重点城 × Top10）', 'BIS / 国家统计局(开工·投资·销售) / 热销项目与房企 / 土拍法拍', padX + 16, innerW - 32, y + 14, lineCol)
      : 28;
    const cy = y + 14 + hh + 6;

    if (!reState.globalBase || !reState.chinaBase || !reState.usBase) {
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
    const natFund = getMergedNationalFundamentals();
    const lpr = getLiveLpr5y();
    const avg10y = countries.reduce((s, c) => s + (c.real10y[10] - 100), 0) / Math.max(1, countries.length);
    const dark = isDarkPalette(st);
    const posCol = dark ? '#34D399' : '#15803D';
    const negCol = dark ? '#F87171' : '#DC2626';

    // 4 compact KPIs
    const kpiW = (innerW - 32 - 30) / 4;
    const kpis = [
      { l: '全球20国10年实际均值', v: fmtSigned(avg10y, 1), c: posCol },
      { l: '中国5年期 LPR', v: `${lpr.value.toFixed(2)}%`, c: st.accent },
      { l: '全国26YTD销售/投资', v: `${fmtNum(natFund?.salesValueWanYi?.[10], 2)}/${fmtNum(natFund?.reInvestmentWanYi?.[10], 2)}万亿`, c: st.ink },
      { l: '全国26YTD新开工面积', v: `${fmtNum(natFund?.newStartsYiSqm?.[10], 2)}亿㎡`, c: negCol }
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
    ctx.fillText('中国一线及核心城 · 均价 / 26YTD销售额 / 房企榜首', padX + 28 + colW, splitY + 12);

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
      ctx.fillText(`¥${fmtNum(c.price5y.currentResale)}`, rx + colW * 0.42, ry);
      ctx.fillStyle = st.accent; ctx.font = '11px monospace';
      ctx.fillText(`销${fmtNum(c.fundamentals10y?.salesValueYi?.[10], 0)}亿`, rx + colW * 0.72, ry);
      ctx.fillStyle = st.sub; ctx.font = '11px sans-serif';
      ctx.fillText(c.top10Developers?.[0]?.name || '—', rx + colW, ry);
      ctx.textAlign = 'left';
    });

    return bh;
  }

  function getPosterFilenameSlug() {
    const cfg = reState.poster;
    const scopePart = ((cfg.topic === 'china_city_top10' || cfg.topic === 'china_city_price_map' || cfg.topic === 'yrd_subdistricts') && cfg.focusCity)
      ? `-${String(cfg.focusCity).toUpperCase()}`
      : '';
    return `REAL-ESTATE-${String(cfg.topic || 'overview').toUpperCase()}${scopePart}-${String(cfg.format || 'long_2x').toUpperCase()}`;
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
    selectMapDistrict,
    hoverMapDistrict,
    applyPreset,
    toggleCountry,
    toggleFundCity,
    toggleUsMetro,
    refreshLive,
    openPoster,
    openAnimPoster,
    exportDataCsv,
    setRankSearch,
    onRankSearchCompStart,
    onRankSearchCompEnd,
    drawPosterCanvas,
    renderPosterControls,
    refreshAndRedrawPoster,
    updatePosterField,
    setCurrencyFromPoster,
    resetPosterConfig,
    drawHubBlock,
    getPosterFilenameSlug,
    getState: () => reState
  };
})();
