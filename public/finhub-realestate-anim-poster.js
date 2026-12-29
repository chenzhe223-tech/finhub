/**
 * FinHub Real Estate 60fps Smooth Animated Video Poster Engine (realestate_anim)
 * Exposes window.FinHubRealEstateAnimPoster
 *
 * Integrates seamlessly with FinHub's unified poster modal & DAVYLABMediaExporter (MP4 / WebM / GIF):
 *  - 5 animated topics (all fixed 2016 start -> auto-rolling current):
 *      1. price_race        : National + 11-City Housing Price 10Y Racing Bar + Progressive Curves
 *      2. city_map_evo      : Per-City District Choropleth Map Smooth Evolution (11 cities)
 *      3. fundamentals_4d   : New Starts / Sales Area / RE Investment / Sales Value 4D Evolution
 *      4. land_cycle        : Land Auction Revenue / Planned GFA / Premium Rate & Buyer Mix Evolution
 *      5. foreclosure_cycle : Foreclosure Listed / Sold / Clearance Rate Evolution (2016+)
 *  - 3 video aspects: poster (750x1160), reel (720x1280, 9:16), landscape (1280x720, 16:9)
 *  - Compliant footer: data provenance + sync timestamp + FinHub · By DAVYLAB + mandatory risk notice
 */
(function (root) {
  'use strict';

  const RISK_NOTICE_ZH = '风险提示：市场有风险，投资需谨慎。内容及所列标的仅为行业研究与信息整理，不构成任何具体证券买卖或投资建议。';

  const TOPICS = {
    price_race: {
      zh: '🏙 全国+11城房价竞速',
      en: 'Price Racing (12)',
      titleZh: '中国核心城市房价十年演进竞速',
      subZh: '全国均值 × 11重点城市 · 2016固定起点→自动滚动至当前'
    },
    city_map_evo: {
      zh: '🗺 单城分区域房价地图演进',
      en: 'City Map Evolution',
      titleZh: '城市分区域房价地图动态演进',
      subZh: '真实行政区划矢量底图逐帧变色 × 区县价格梯度实时滚动'
    },
    fundamentals_4d: {
      zh: '📊 开工·投资·销售四维动态',
      en: '4D Fundamentals',
      titleZh: '中国房地产开工·投资·销售全周期演进',
      subZh: '新开工面积 / 销售面积 / 开发投资额 / 销售额（2016固定起点→当前）'
    },
    land_cycle: {
      zh: '🏗 土拍周期与主体动态',
      en: 'Land Auction Cycle',
      titleZh: '中国土地拍卖出让金、建面与溢价率演进',
      subZh: '财政部与自然资源部口径 · 央国企/民企/城投拿地结构动态变迁（2016起）'
    },
    foreclosure_cycle: {
      zh: '⚖ 法拍房全周期动态',
      en: 'Foreclosure Cycle',
      titleZh: '中国法拍房挂拍、成交与清仓率演进',
      subZh: '2016固定起点→自动滚动至当前 · 挂拍量/成交量/清仓率与折价深度'
    }
  };

  const animConfig = {
    topic: 'price_race',        // 'price_race' | 'city_map_evo' | 'fundamentals_4d' | 'land_cycle' | 'foreclosure_cycle'
    focusCity: 'suzhou',        // cityId for city_map_evo; 'national' or cityId for fundamentals/land/foreclosure
    scopeEntity: 'national',    // 'national' | cityId (for fundamentals/land/foreclosure)
    priceMetric: 'resale',      // 'resale' | 'new' | 'index2016'
    aspect: 'poster',           // 'poster' (750x1160) | 'reel' (720x1280) | 'landscape' (1280x720)
    durationSec: 12,
    startIdx: 0,
    endIdx: 10,
    showWatermark: true,
    customTitle: '',
    customSubtitle: '',
    footerNote: ''
  };

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtNum(n, digits = 0) {
    const v = Number(n);
    if (!Number.isFinite(v)) return '--';
    return v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits });
  }

  function fmtSigned(n, digits = 1) {
    const v = Number(n);
    if (!Number.isFinite(v)) return '0.0%';
    return `${v >= 0 ? '+' : ''}${v.toFixed(digits)}%`;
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

  function getDimensions(aspect) {
    if (aspect === 'reel') return { W: 720, H: 1280 };
    if (aspect === 'landscape') return { W: 1280, H: 720 };
    return { W: 750, H: 1160 };
  }

  function isDarkStyle(st) {
    if (st && typeof st.isDark === 'boolean') return st.isDark;
    const bg = String(st?.bg || '#F5F2EB').replace('#', '');
    if (bg.length !== 6) return false;
    const r = parseInt(bg.slice(0, 2), 16);
    const g = parseInt(bg.slice(2, 4), 16);
    const b = parseInt(bg.slice(4, 6), 16);
    return (0.299 * r + 0.587 * g + 0.114 * b) < 128;
  }

  function getTimelineYears() {
    const reState = root.FinHubRealEstate?.getState?.();
    const baseYears = reState?.chinaBase?.meta?.priceYears || ['2016', '2017', '2018', '2019', '2020', '2021', '2022', '2023', '2024', '2025', '2026YTD'];
    const liveDate = reState?.liveData?.latestReportPeriod
      || reState?.liveData?.chinaLive?.nbsInvest?.reportDate
      || reState?.liveData?.chinaLive?.nbs70City?.latestMonth
      || null;
    if (root.FinHubRealEstateTrends?.resolveDynamicTimeline) {
      return root.FinHubRealEstateTrends.resolveDynamicTimeline(baseYears, liveDate);
    }
    return { startYear: 2016, endYear: 2026, latestLabel: baseYears[baseYears.length - 1], latestPeriodStr: '2026', years: baseYears, isAutoExtended: false };
  }

  function getDataContext() {
    const reState = root.FinHubRealEstate?.getState?.();
    const china = reState?.chinaBase || null;
    const cityMaps = reState?.cityMaps || null;
    const live = reState?.liveData || null;
    const tl = getTimelineYears();
    animConfig.startIdx = 0;
    animConfig.endIdx = Math.max(1, tl.years.length - 1);

    const liveTags = [];
    if (live?.sourcesStatus?.chinaNbs70 === 'live') liveTags.push('统计局70城(LIVE)');
    if (live?.sourcesStatus?.chinaNbsInvest === 'live') liveTags.push('统计局开发/销售(LIVE)');
    if (live?.sourcesStatus?.chinaLpr === 'live') liveTags.push('央行LPR(LIVE)');
    const livePart = liveTags.length ? `LIVE：${liveTags.join('/')}` : '官方实采+基准';
    const updatedAt = live?.updatedAt || china?.meta?.updatedAt || '2026-12';
    const sourceLine = `${livePart} · 统计局/财政部/自然资源部/阿里法拍/CRIC（2016起→自动滚动） · 同步 ${updatedAt}`;

    return { reState, china, cityMaps, live, tl, sourceLine, updatedAt };
  }

  function getWorkName() {
    const { china } = getDataContext();
    const city = china?.cities?.find((c) => c.id === animConfig.focusCity);
    const scopeCity = china?.cities?.find((c) => c.id === animConfig.scopeEntity);
    if (animConfig.topic === 'city_map_evo') return `${city?.zh || '苏州'}房价地图演进`;
    if (animConfig.topic === 'fundamentals_4d') return `${scopeCity ? scopeCity.zh : '全国'}房产基本面演进`;
    if (animConfig.topic === 'land_cycle') return `${scopeCity ? scopeCity.zh : '全国'}土拍周期演进`;
    if (animConfig.topic === 'foreclosure_cycle') return `${scopeCity ? scopeCity.zh : '全国'}法拍房演进`;
    return '中国核心城市房价十年竞速';
  }

  function getFilenameSlug() {
    const part = animConfig.topic === 'city_map_evo'
      ? animConfig.focusCity
      : (animConfig.topic === 'price_race' ? animConfig.priceMetric : animConfig.scopeEntity);
    return `REAL-ESTATE-ANIM-${String(animConfig.topic).toUpperCase()}-${String(part || 'CN').toUpperCase()}-${String(animConfig.aspect).toUpperCase()}`;
  }

  // ==================== SHARED CHROME: MASTHEAD + PROGRESS + COMPLIANT FOOTER ====================

  function drawFrameChrome(ctx, W, H, st, opts) {
    const dark = isDarkStyle(st);
    const paperBg = dark ? (st?.bg || '#11151E') : '#F5F2EB';
    const ink = dark ? '#F3F4F6' : '#131C2B';
    const sub = dark ? '#9CA3AF' : '#6F6A61';
    const accent = dark ? '#E2B86B' : '#B69560';
    const navy = dark ? '#1C2E4A' : '#142F52';
    const isWide = W > H;
    const padX = isWide ? 34 : 26;
    const innerW = W - padX * 2;

    // Background fill
    ctx.fillStyle = paperBg;
    ctx.fillRect(0, 0, W, H);

    // Subtle archival sheen
    const topG = ctx.createLinearGradient(0, 0, 0, 200);
    topG.addColorStop(0, dark ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.45)');
    topG.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = topG;
    ctx.fillRect(0, 0, W, 200);

    // Masthead
    const topY = isWide ? 18 : 24;
    cRoundRect(ctx, padX, topY, 152, 24, 12);
    ctx.fillStyle = navy;
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 11.5px "PingFang SC", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FinHub 房产动态图鉴', padX + 76, topY + 12.5);

    // Live animated year pill at top-right
    const yrPillW = isWide ? 148 : 138;
    cRoundRect(ctx, padX + innerW - yrPillW, topY - 2, yrPillW, 34, 8);
    ctx.fillStyle = dark ? '#B8862D' : '#142F52';
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '900 19px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(opts.liveYearText, padX + innerW - yrPillW / 2, topY + 15.5);

    // Title + Subtitle
    const titleY = topY + (isWide ? 44 : 52);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = ink;
    ctx.font = `900 ${isWide ? 28 : 30}px "Songti SC", "Noto Serif SC", "PingFang SC", Georgia, serif`;
    ctx.fillText(opts.title, padX, titleY, innerW - yrPillW - 14);

    const subY = titleY + (isWide ? 24 : 26);
    ctx.fillStyle = accent;
    ctx.fillRect(padX, subY - 1, 22, 2.5);
    ctx.fillStyle = sub;
    ctx.font = '600 12px "PingFang SC", sans-serif';
    ctx.fillText(opts.subtitle, padX + 30, subY, innerW - 30);

    // Footer + smooth progress timeline bar
    const footerH = isWide ? 64 : 74;
    const footerTop = H - footerH;

    // Animated timeline progress bar right above footer
    const progBarY = footerTop - 12;
    const barW = innerW - 110;
    const barX = padX + 42;
    ctx.textAlign = 'left';
    ctx.fillStyle = sub;
    ctx.font = '700 10px ui-monospace, monospace';
    ctx.fillText('2016', padX, progBarY);
    ctx.textAlign = 'right';
    ctx.fillText(opts.endYearLabel, padX + innerW, progBarY);

    cRoundRect(ctx, barX, progBarY - 3, barW, 6, 3);
    ctx.fillStyle = dark ? 'rgba(255,255,255,0.12)' : 'rgba(20,47,82,0.12)';
    ctx.fill();
    const fillW = Math.max(6, barW * Math.max(0, Math.min(1, opts.normProgress)));
    const pGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
    pGrad.addColorStop(0, '#16355A');
    pGrad.addColorStop(1, '#B69560');
    cRoundRect(ctx, barX, progBarY - 3, fillW, 6, 3);
    ctx.fillStyle = pGrad;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(barX + fillW, progBarY, 5, 0, Math.PI * 2);
    ctx.fillStyle = '#B42318';
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Divider
    ctx.strokeStyle = dark ? 'rgba(255,255,255,0.12)' : '#DFD8C8';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, footerTop + 2);
    ctx.lineTo(padX + innerW, footerTop + 2);
    ctx.stroke();

    // Line 1: Custom note / Source provenance + By DAVYLAB
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = sub;
    ctx.font = '500 10.5px "PingFang SC", sans-serif';
    const noteLine = animConfig.footerNote
      ? `${animConfig.footerNote} · ${opts.sourceLine}`
      : `集采来源：${opts.sourceLine}`;
    ctx.fillText(noteLine, padX, footerTop + 20, innerW - 155);

    if (animConfig.showWatermark) {
      ctx.textAlign = 'right';
      ctx.fillStyle = dark ? '#E2B86B' : '#16355A';
      ctx.font = '700 11px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText('FinHub · By DAVYLAB', padX + innerW, footerTop + 20);
    }

    // Line 2: Mandatory compliance risk notice
    ctx.textAlign = 'left';
    ctx.fillStyle = dark ? 'rgba(156,163,175,0.85)' : '#746D61';
    ctx.font = '500 10px "PingFang SC", sans-serif';
    ctx.fillText(RISK_NOTICE_ZH, padX, footerTop + 42, innerW);

    return {
      padX,
      innerW,
      contentTop: subY + (isWide ? 18 : 22),
      contentBottom: progBarY - 16,
      dark,
      ink,
      sub,
      accent,
      navy,
      cardBg: dark ? '#1A202D' : '#FFFFFF',
      borderCol: dark ? 'rgba(255,255,255,0.10)' : '#E5DFD2'
    };
  }

  // ==================== TOPIC 1: NATIONAL + 11-CITY PRICE RACING ====================

  function drawPriceRaceTopic(ctx, W, H, st, dataCtx, floatIdx, normProgress) {
    const trends = root.FinHubRealEstateTrends;
    const { china, tl, sourceLine } = dataCtx;
    const years = tl.years;
    const liveYearText = trends.formatFloatYearLabel(years, floatIdx);
    const metric = animConfig.priceMetric || 'resale';
    const isIndex = metric === 'index2016';
    const metricTitle = metric === 'new' ? '新房均价' : (isIndex ? '2016=100 周期指数' : '二手住宅均价');

    const layout = drawFrameChrome(ctx, W, H, st, {
      liveYearText,
      endYearLabel: years[years.length - 1],
      normProgress,
      sourceLine,
      title: animConfig.customTitle || `全国与11城${metricTitle}演进`,
      subtitle: animConfig.customSubtitle || `2016固定起点 → ${years[years.length - 1]} · 60fps 丝滑竞速排位与曲线轨迹`
    });

    const { padX, innerW, contentTop, contentBottom, dark, ink, sub, cardBg, borderCol } = layout;
    const availH = contentBottom - contentTop;
    const isWide = W > H;

    const payload = { years, national: china.national, cities: china.cities };
    const seriesList = trends.buildPriceSeriesList(payload, metric, 'all');
    const entries = trends.computeSmoothRankEntries(seriesList, floatIdx);
    const sortedNow = [...entries].sort((a, b) => b.cur - a.cur);
    const natEntry = entries.find((e) => e.isNational) || sortedNow[0];
    const topCity = sortedNow.find((e) => !e.isNational) || sortedNow[0];
    const lowCity = [...sortedNow].reverse().find((e) => !e.isNational) || sortedNow[sortedNow.length - 1];

    // Dark navy 4-KPI banner
    const kpiH = isWide ? 66 : 78;
    cRoundRect(ctx, padX, contentTop, innerW, kpiH, 12);
    const kGrad = ctx.createLinearGradient(padX, 0, padX + innerW, 0);
    kGrad.addColorStop(0, '#132D4E');
    kGrad.addColorStop(0.55, '#1B3D68');
    kGrad.addColorStop(1, '#122947');
    ctx.fillStyle = kGrad;
    ctx.fill();

    const kpis = [
      { l: isIndex ? '全国综合指数' : '全国参考均价', v: isIndex ? natEntry.cur.toFixed(1) : `¥${fmtNum(Math.round(natEntry.cur))}`, s: `较2016 ${fmtSigned(natEntry.vs2016, 1)}`, c: '#FFFFFF' },
      { l: '当前最高城市', v: `${topCity.name} ${isIndex ? topCity.cur.toFixed(1) : `¥${fmtNum(Math.round(topCity.cur))}`}`, s: `较2016 ${fmtSigned(topCity.vs2016, 1)}`, c: '#FFA69E' },
      { l: '当前低位城市', v: `${lowCity.name} ${isIndex ? lowCity.cur.toFixed(1) : `¥${fmtNum(Math.round(lowCity.cur))}`}`, s: `较2016 ${fmtSigned(lowCity.vs2016, 1)}`, c: '#7EE2B8' },
      { l: '高/低价极差比', v: `${(topCity.cur / Math.max(1, lowCity.cur)).toFixed(2)}×`, s: `演进时刻 ${liveYearText}`, c: '#F8D488' }
    ];
    const kColW = innerW / 4;
    kpis.forEach((k, i) => {
      const kx = padX + i * kColW + 14;
      if (i > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath(); ctx.moveTo(padX + i * kColW, contentTop + 14); ctx.lineTo(padX + i * kColW, contentTop + kpiH - 14); ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(216,229,245,0.74)';
      ctx.font = '500 10.5px "PingFang SC", sans-serif';
      ctx.fillText(k.l, kx, contentTop + 17);
      ctx.fillStyle = k.c;
      ctx.font = `800 ${isWide ? 19 : 17.5}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText(k.v, kx, contentTop + (isWide ? 40 : 44), kColW - 22);
      ctx.fillStyle = 'rgba(202,218,238,0.72)';
      ctx.font = '500 10px ui-monospace, monospace';
      ctx.fillText(k.s, kx, contentTop + kpiH - 13, kColW - 22);
    });

    const bodyTop = contentTop + kpiH + 14;
    const bodyH = availH - kpiH - 14;

    if (isWide) {
      // 16:9 side-by-side: Left = Smooth Racing Bars, Right = Progressive Curves
      const gap = 16;
      const leftW = Math.round((innerW - gap) * 0.52);
      const rightW = innerW - gap - leftW;
      drawRacingBarCard(ctx, padX, bodyTop, leftW, bodyH, entries, liveYearText, isIndex, { dark, ink, sub, cardBg, borderCol });
      drawProgressiveCurveCard(ctx, padX + leftW + gap, bodyTop, rightW, bodyH, years, entries, floatIdx, liveYearText, isIndex, { dark, ink, sub, cardBg, borderCol });
    } else {
      // Vertical poster / 9:16 reel: Top = Smooth Racing Bars (hero!), Bottom = Progressive Curves
      const gap = 14;
      const raceH = Math.round(bodyH * 0.61);
      const curveH = bodyH - raceH - gap;
      drawRacingBarCard(ctx, padX, bodyTop, innerW, raceH, entries, liveYearText, isIndex, { dark, ink, sub, cardBg, borderCol });
      drawProgressiveCurveCard(ctx, padX, bodyTop + raceH + gap, innerW, curveH, years, entries, floatIdx, liveYearText, isIndex, { dark, ink, sub, cardBg, borderCol });
    }
  }

  function drawRacingBarCard(ctx, x, y, w, h, entries, liveYearText, isIndex, th) {
    cRoundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = th.cardBg;
    ctx.fill();
    ctx.strokeStyle = th.borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    cRoundRect(ctx, x + 16, y + 14, 4, 15, 2);
    ctx.fillStyle = '#B69560';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = th.ink;
    ctx.font = '700 14px "PingFang SC", sans-serif';
    ctx.fillText(`全国与 11 城动态竞速排位`, x + 26, y + 21.5);
    ctx.textAlign = 'right';
    ctx.fillStyle = th.sub;
    ctx.font = '600 11px ui-monospace, monospace';
    ctx.fillText(isIndex ? '2016=100 · 较2016' : '元/㎡ · 较2016', x + w - 16, y + 21.5);

    // Big subtle year watermark inside card bottom-right
    ctx.save();
    ctx.fillStyle = th.dark ? 'rgba(255,255,255,0.045)' : 'rgba(20,47,82,0.05)';
    ctx.font = '900 72px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'bottom';
    ctx.fillText(liveYearText, x + w - 18, y + h - 8);
    ctx.restore();

    const listTop = y + 40;
    const listH = h - 50;
    const slotH = listH / Math.max(1, entries.length);
    const maxVal = Math.max(...entries.map((e) => e.cur), 1) * 1.05;
    const barH = Math.min(18, Math.max(10, slotH * 0.52));
    const nameW = 72;
    const valW = 72;
    const diffW = 58;
    const barX = x + 16 + 26 + nameW;
    const barMaxW = Math.max(80, w - 32 - 26 - nameW - valW - diffW - 18);

    const ordered = [...entries].sort((a, b) => a.smoothRank - b.smoothRank);
    for (const e of ordered) {
      const ry = listTop + e.smoothRank * slotH;
      const midY = ry + slotH / 2;

      if (e.isNational) {
        cRoundRect(ctx, x + 10, ry + 1, w - 20, slotH - 2, 6);
        ctx.fillStyle = th.dark ? 'rgba(180,35,24,0.18)' : 'rgba(180,35,24,0.07)';
        ctx.fill();
      }

      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = e.isNational ? '#B42318' : '#A68346';
      ctx.font = '800 11.5px ui-monospace, monospace';
      ctx.fillText(e.isNational ? '国' : String(Math.round(e.smoothRank) + 1).padStart(2, '0'), x + 16, midY);

      ctx.fillStyle = th.ink;
      ctx.font = `${e.isNational ? '800' : '700'} 13px "PingFang SC", sans-serif`;
      ctx.fillText(e.name, x + 42, midY, nameW - 4);

      cRoundRect(ctx, barX, midY - barH / 2, barMaxW, barH, barH / 2);
      ctx.fillStyle = th.dark ? 'rgba(255,255,255,0.08)' : '#EEF1F5';
      ctx.fill();

      const fillW = Math.max(8, (e.cur / maxVal) * barMaxW);
      const bGrad = ctx.createLinearGradient(barX, 0, barX + fillW, 0);
      bGrad.addColorStop(0, e.color);
      bGrad.addColorStop(1, e.isNational ? '#E05347' : '#5889BD');
      cRoundRect(ctx, barX, midY - barH / 2, fillW, barH, barH / 2);
      ctx.fillStyle = bGrad;
      ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = th.ink;
      ctx.font = '800 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(isIndex ? e.cur.toFixed(1) : `¥${fmtNum(Math.round(e.cur))}`, x + w - diffW - 22, midY);

      const px = x + w - diffW - 14;
      const py = midY - 9.5;
      const isUp = e.vs2016 > 0.05;
      const isDown = e.vs2016 < -0.05;
      cRoundRect(ctx, px, py, diffW, 19, 5);
      ctx.fillStyle = isUp ? '#FBEAE8' : (isDown ? '#E6F4EC' : '#EEF1F4');
      ctx.fill();
      ctx.textAlign = 'center';
      ctx.fillStyle = isUp ? '#C43A2F' : (isDown ? '#1F7A54' : '#5B6472');
      ctx.font = '700 10.5px ui-monospace, monospace';
      ctx.fillText(fmtSigned(e.vs2016, 1), px + diffW / 2, midY + 0.5);
    }
  }

  function drawProgressiveCurveCard(ctx, x, y, w, h, years, entries, floatIdx, liveYearText, isIndex, th) {
    cRoundRect(ctx, x, y, w, h, 14);
    ctx.fillStyle = th.cardBg;
    ctx.fill();
    ctx.strokeStyle = th.borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    cRoundRect(ctx, x + 16, y + 14, 4, 15, 2);
    ctx.fillStyle = '#B69560';
    ctx.fill();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = th.ink;
    ctx.font = '700 14px "PingFang SC", sans-serif';
    ctx.fillText(`2016 → ${liveYearText} 渐进走势轨迹`, x + 26, y + 21.5);

    const cp = { left: x + 52, right: x + w - 82, top: y + 40, bottom: y + h - 28 };
    const cw = cp.right - cp.left;
    const ch = cp.bottom - cp.top;

    const allVals = entries.flatMap((e) => e.values).filter(Number.isFinite);
    let minV = Math.min(...allVals);
    let maxV = Math.max(...allVals);
    if (isIndex) { minV = Math.min(minV, 95); maxV = Math.max(maxV, 110); }
    const span = Math.max(1, maxV - minV);
    minV = Math.max(0, minV - span * 0.06);
    maxV = maxV + span * 0.08;

    const xOf = (f) => cp.left + (f / Math.max(1, years.length - 1)) * cw;
    const yOf = (v) => cp.bottom - ((v - minV) / Math.max(1e-6, maxV - minV)) * ch;

    for (let g = 0; g <= 3; g++) {
      const val = minV + ((maxV - minV) * g) / 3;
      const gy = yOf(val);
      ctx.strokeStyle = th.dark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
      ctx.setLineDash([3, 3]);
      ctx.beginPath(); ctx.moveTo(cp.left, gy); ctx.lineTo(cp.right, gy); ctx.stroke();
      ctx.setLineDash([]);
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = th.sub;
      ctx.font = '500 9.5px ui-monospace, monospace';
      ctx.fillText(isIndex ? val.toFixed(0) : (val >= 10000 ? `${(val / 10000).toFixed(1)}w` : fmtNum(Math.round(val))), cp.left - 6, gy);
    }

    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    years.forEach((yr, i) => {
      if (years.length > 12 && i % 2 !== 0 && i !== years.length - 1) return;
      ctx.fillStyle = Math.abs(i - floatIdx) < 0.5 ? '#B42318' : th.sub;
      ctx.font = `${Math.abs(i - floatIdx) < 0.5 ? '800' : '500'} 9.5px ui-monospace, monospace`;
      ctx.fillText(String(yr).replace('YTD', '*'), xOf(i), cp.bottom + 7);
    });

    const curX = xOf(floatIdx);
    const floorIdx = Math.floor(floatIdx);
    ctx.strokeStyle = 'rgba(22,53,90,0.3)';
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(curX, cp.top); ctx.lineTo(curX, cp.bottom); ctx.stroke();
    ctx.setLineDash([]);

    const tips = [];
    for (const e of entries) {
      ctx.save();
      ctx.strokeStyle = e.color;
      ctx.globalAlpha = 0.14;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      e.values.forEach((v, i) => {
        if (i === 0) ctx.moveTo(xOf(i), yOf(v));
        else ctx.lineTo(xOf(i), yOf(v));
      });
      ctx.stroke();
      ctx.restore();

      ctx.save();
      ctx.strokeStyle = e.color;
      ctx.lineWidth = e.isNational ? 2.8 : 1.9;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      if (e.isNational) ctx.setLineDash([5, 3]);
      ctx.beginPath();
      for (let i = 0; i <= floorIdx; i++) {
        if (i === 0) ctx.moveTo(xOf(i), yOf(e.values[i]));
        else ctx.lineTo(xOf(i), yOf(e.values[i]));
      }
      const endY = yOf(e.cur);
      ctx.lineTo(curX, endY);
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.beginPath();
      ctx.arc(curX, endY, e.isNational ? 4 : 3, 0, Math.PI * 2);
      ctx.fillStyle = e.color;
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.restore();
      tips.push({ name: e.name, color: e.color, y: endY, val: e.cur, isNational: e.isNational });
    }

    tips.sort((a, b) => a.y - b.y);
    const showTips = [tips[0], tips[1], ...tips.filter((t) => t.isNational), tips[Math.floor(tips.length * 0.55)], tips[tips.length - 1]]
      .filter((v, idx, arr) => v && arr.indexOf(v) === idx)
      .sort((a, b) => a.y - b.y);
    let lastY = cp.top - 4;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    for (const t of showTips) {
      const ly = Math.max(t.y, lastY + 14);
      lastY = ly;
      ctx.fillStyle = t.color;
      ctx.font = `${t.isNational ? '800' : '600'} 10px "PingFang SC", sans-serif`;
      const vt = isIndex ? t.val.toFixed(0) : (t.val >= 10000 ? `${(t.val / 10000).toFixed(1)}w` : fmtNum(Math.round(t.val)));
      ctx.fillText(`${t.name} ${vt}`, cp.right + 6, Math.min(cp.bottom, ly));
    }
  }

  // ==================== TOPIC 2: PER-CITY DISTRICT CHOROPLETH MAP EVOLUTION ====================

  function drawCityMapEvoTopic(ctx, W, H, st, dataCtx, floatIdx, normProgress) {
    const trends = root.FinHubRealEstateTrends;
    const mapApi = root.FinHubCityPriceMap;
    const { china, cityMaps, tl, sourceLine } = dataCtx;
    const years = tl.years;
    const city = china.cities.find((c) => c.id === animConfig.focusCity) || china.cities.find((c) => c.id === 'suzhou') || china.cities[0];
    const cityMap = cityMaps?.cities?.[city?.id];
    const liveYearText = trends.formatFloatYearLabel(years, floatIdx);

    const layout = drawFrameChrome(ctx, W, H, st, {
      liveYearText,
      endYearLabel: years[years.length - 1],
      normProgress,
      sourceLine,
      title: animConfig.customTitle || `${city.zh}分区域房价地图动态演进`,
      subtitle: animConfig.customSubtitle || `${(city.districtPrices || []).length}区域 2016固定起点 → ${years[years.length - 1]} · 行政区划热力连续演进`
    });
    if (!cityMap || !mapApi) return;

    const { padX, innerW, contentTop, contentBottom, dark, ink, sub, cardBg, borderCol } = layout;
    const availH = contentBottom - contentTop;
    const isWide = W > H;

    // Derive smooth historical district prices anchored on city's 2016->current resale curve
    const cityCurve = trends.alignSeriesToTimeline(city.price5y?.resalePrice, years);
    const curCityVal = Math.max(1, trends.sampleSeriesAtFloat(cityCurve, floatIdx));
    const finalCityVal = Math.max(1, cityCurve[cityCurve.length - 1] || 1);
    const baseCityVal = Math.max(1, cityCurve[0] || 1);
    const ratioNow = curCityVal / finalCityVal;
    const progFrac = floatIdx / Math.max(1, years.length - 1);

    // Compute dynamic price per district at exact floatIdx
    const dynDistricts = (city.districtPrices || []).map((d) => {
      // Mild core-outperformance tilt over time so core vs outer divergence animates realistically
      const tilt = ((Number(d.yoyPct) || 0) / 100) * (1 - progFrac) * -1.4;
      const priceNow = Math.max(3000, Math.round(d.price * ratioNow * (1 + tilt)));
      const price2016 = Math.max(3000, Math.round(d.price * (baseCityVal / finalCityVal) * (1 - ((Number(d.yoyPct) || 0) / 100) * 1.4)));
      const vs2016Pct = Number((((priceNow / Math.max(1, price2016)) - 1) * 100).toFixed(1));
      return { ...d, priceNow, price2016, vs2016Pct };
    });

    const sorted = [...dynDistricts].sort((a, b) => b.priceNow - a.priceNow);
    const maxItem = sorted[0];
    const minItem = sorted[sorted.length - 1];
    // Use fixed global city min/max across all years so map color actually deepens & lightens as prices move!
    const allPeakRatio = Math.max(...cityCurve) / finalCityVal;
    const allLowRatio = Math.min(...cityCurve) / finalCityVal;
    const globalMinP = Math.round(Math.min(...(city.districtPrices || []).map((d) => d.price)) * allLowRatio * 0.92);
    const globalMaxP = Math.round(Math.max(...(city.districtPrices || []).map((d) => d.price)) * allPeakRatio * 1.04);

    // 4-KPI navy banner
    const kpiH = isWide ? 64 : 76;
    cRoundRect(ctx, padX, contentTop, innerW, kpiH, 12);
    ctx.fillStyle = '#142F52';
    ctx.fill();
    const kpis = [
      { l: '当前最高区县', v: `¥${fmtNum(maxItem?.priceNow)}`, s: `${maxItem?.name || '--'} · 元/㎡`, c: '#FFFFFF' },
      { l: '当前最低区县', v: `¥${fmtNum(minItem?.priceNow)}`, s: `${minItem?.name || '--'} · 元/㎡`, c: '#FFFFFF' },
      { l: `${city.zh}全市均价`, v: `¥${fmtNum(Math.round(curCityVal))}`, s: `较2016 ${fmtSigned((curCityVal / baseCityVal - 1) * 100, 1)}`, c: '#F8D488' },
      { l: '高低区价比', v: `${(maxItem.priceNow / Math.max(1, minItem.priceNow)).toFixed(2)}×`, s: `时刻 ${liveYearText}`, c: '#86E6BE' }
    ];
    const kColW = innerW / 4;
    kpis.forEach((k, i) => {
      const kx = padX + i * kColW + 14;
      if (i > 0) {
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath(); ctx.moveTo(padX + i * kColW, contentTop + 14); ctx.lineTo(padX + i * kColW, contentTop + kpiH - 14); ctx.stroke();
      }
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(216,229,245,0.74)';
      ctx.font = '500 10.5px "PingFang SC", sans-serif';
      ctx.fillText(k.l, kx, contentTop + 17);
      ctx.fillStyle = k.c;
      ctx.font = '800 18.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillText(k.v, kx, contentTop + (isWide ? 39 : 43), kColW - 22);
      ctx.fillStyle = 'rgba(202,218,238,0.72)';
      ctx.font = '500 10px "PingFang SC", sans-serif';
      ctx.fillText(k.s, kx, contentTop + kpiH - 13, kColW - 22);
    });

    const bodyTop = contentTop + kpiH + 14;
    const bodyH = availH - kpiH - 14;
    const gap = 14;
    const mapBox = isWide
      ? { x: padX, y: bodyTop, w: Math.round((innerW - gap) * 0.58), h: bodyH }
      : { x: padX, y: bodyTop, w: innerW, h: Math.round(bodyH * 0.58) };
    const rankBox = isWide
      ? { x: padX + mapBox.w + gap, y: bodyTop, w: innerW - mapBox.w - gap, h: bodyH }
      : { x: padX, y: bodyTop + mapBox.h + gap, w: innerW, h: bodyH - mapBox.h - gap };

    // Map card
    cRoundRect(ctx, mapBox.x, mapBox.y, mapBox.w, mapBox.h, 14);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    // Draw vector map polygons with continuous dynamic colors!
    const byAdcode = new Map(dynDistricts.map((d) => [String(d.adcode), d]));
    const [vx, vy, vw, vh] = cityMap.viewBox || [0, 0, 860, 580];
    const mPad = 12;
    const mScale = Math.min((mapBox.w - mPad * 2) / vw, (mapBox.h - 36) / vh);
    const ox = mapBox.x + (mapBox.w - vw * mScale) / 2;
    const oy = mapBox.y + 26 + ((mapBox.h - 34) - vh * mScale) / 2;

    // Header inside map card
    cRoundRect(ctx, mapBox.x + 14, mapBox.y + 12, 4, 14, 2);
    ctx.fillStyle = '#B69560'; ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = ink; ctx.font = '700 13px "PingFang SC", sans-serif';
    ctx.fillText(`${city.zh}各区实时热力 (${liveYearText})`, mapBox.x + 24, mapBox.y + 19);

    ctx.save();
    ctx.translate(ox, oy);
    ctx.scale(mScale, mScale);
    for (const g of (cityMap.districts || [])) {
      const d = byAdcode.get(String(g.adcode));
      const fill = d ? mapApi.priceToColor(d.priceNow, globalMinP, globalMaxP) : { css: '#DCE4EE', luma: 220 };
      if (typeof Path2D === 'function') {
        const p = new Path2D(g.path);
        ctx.fillStyle = fill.css;
        ctx.fill(p);
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.lineJoin = 'round';
        ctx.stroke(p);
      }
    }
    // Inline labels + callouts
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const g of (cityMap.districts || [])) {
      const d = byAdcode.get(String(g.adcode));
      if (!d || g.callout) continue;
      const fill = mapApi.priceToColor(d.priceNow, globalMinP, globalMaxP);
      const darkBg = fill.luma < 142;
      const halo = darkBg ? 'rgba(18,38,66,0.58)' : 'rgba(255,255,255,0.8)';
      const drawT = (txt, tx, ty, font, col) => {
        ctx.font = font;
        ctx.strokeStyle = halo; ctx.lineWidth = 3; ctx.lineJoin = 'round';
        ctx.strokeText(txt, tx, ty);
        ctx.fillStyle = col; ctx.fillText(txt, tx, ty);
      };
      drawT(g.shortName, g.labelX, g.labelY - 7, '700 13.5px "PingFang SC", sans-serif', darkBg ? '#FFFFFF' : '#151E2B');
      drawT(fmtNum(d.priceNow), g.labelX, g.labelY + 9, '800 11.5px ui-monospace, monospace', darkBg ? '#F8FAFC' : '#1E3554');
    }
    const callouts = [...(cityMap.districts || []).filter((g) => g.callout), ...(cityMap.functionalZones || []).filter((z) => z.callout)];
    for (const item of callouts) {
      const d = byAdcode.get(String(item.adcode));
      if (!d) continue;
      const co = item.callout;
      const fill = mapApi.priceToColor(d.priceNow, globalMinP, globalMaxP);
      const ax = co.side === 'left' ? co.boxX + co.boxW : (co.side === 'bottom' ? co.boxX + co.boxW / 2 : co.boxX);
      const ay = co.side === 'bottom' ? co.boxY : co.boxY + co.boxH / 2;
      ctx.beginPath(); ctx.moveTo(co.pinX, co.pinY); ctx.lineTo(ax, ay);
      ctx.strokeStyle = '#738092'; ctx.lineWidth = 1.2; ctx.setLineDash([3, 2]); ctx.stroke(); ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(co.pinX, co.pinY, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = '#16355A'; ctx.fill(); ctx.strokeStyle = '#FFFFFF'; ctx.lineWidth = 1.4; ctx.stroke();
      cRoundRect(ctx, co.boxX, co.boxY, co.boxW, co.boxH, 6);
      ctx.fillStyle = '#FFFFFF'; ctx.fill(); ctx.strokeStyle = '#D9D2C4'; ctx.lineWidth = 1.1; ctx.stroke();
      cRoundRect(ctx, co.boxX, co.boxY + 5, 3.6, co.boxH - 10, 1.5);
      ctx.fillStyle = fill.css; ctx.fill();
      ctx.textAlign = 'left'; ctx.fillStyle = '#151E2B'; ctx.font = '700 11px "PingFang SC", sans-serif';
      ctx.fillText(item.shortName, co.boxX + 8, co.boxY + 14);
      ctx.textAlign = 'right'; ctx.fillStyle = '#16355A'; ctx.font = '800 11px ui-monospace, monospace';
      ctx.fillText(fmtNum(d.priceNow), co.boxX + co.boxW - 7, co.boxY + 14);
      ctx.textAlign = 'left'; ctx.fillStyle = d.vs2016Pct >= 0 ? '#C43A2F' : '#1F7A54'; ctx.font = '700 9.5px ui-monospace, monospace';
      ctx.fillText(`较16 ${fmtSigned(d.vs2016Pct, 0)}`, co.boxX + 8, co.boxY + 28);
    }
    ctx.restore();

    // Ranking card (shows top 10 districts with smooth bars!)
    cRoundRect(ctx, rankBox.x, rankBox.y, rankBox.w, rankBox.h, 14);
    ctx.fillStyle = cardBg;
    ctx.fill();
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 1;
    ctx.stroke();

    cRoundRect(ctx, rankBox.x + 14, rankBox.y + 12, 4, 14, 2);
    ctx.fillStyle = '#B69560'; ctx.fill();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = ink; ctx.font = '700 13px "PingFang SC", sans-serif';
    ctx.fillText(`${city.zh}区县均价排行 (${liveYearText})`, rankBox.x + 24, rankBox.y + 19);

    const maxShow = isWide ? Math.min(12, sorted.length) : Math.min(10, sorted.length);
    const shown = sorted.slice(0, maxShow);
    const twoCol = !isWide && shown.length > 5;
    const half = twoCol ? Math.ceil(shown.length / 2) : shown.length;
    const rowsTop = rankBox.y + 36;
    const rowH = (rankBox.h - 46) / Math.max(1, half);
    const colGap = 20;
    const cW = twoCol ? (rankBox.w - 28 - colGap) / 2 : (rankBox.w - 28);

    shown.forEach((d, idx) => {
      const isR = twoCol && idx >= half;
      const ri = isR ? idx - half : idx;
      const cx = rankBox.x + 14 + (isR ? cW + colGap : 0);
      const midY = rowsTop + ri * rowH + rowH / 2;

      ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
      ctx.fillStyle = idx < 3 ? '#B69560' : sub;
      ctx.font = '800 11px ui-monospace, monospace';
      ctx.fillText(String(idx + 1).padStart(2, '0'), cx, midY);

      ctx.fillStyle = ink;
      ctx.font = '700 12px "PingFang SC", sans-serif';
      ctx.fillText(d.shortName, cx + 22, midY, 64);

      const bx = cx + 88;
      const bw = Math.max(46, cW - 160);
      const bh = 7;
      cRoundRect(ctx, bx, midY - bh / 2, bw, bh, 3.5);
      ctx.fillStyle = dark ? 'rgba(255,255,255,0.08)' : '#EEF1F5';
      ctx.fill();
      const fw = Math.max(8, (d.priceNow / Math.max(1, maxItem.priceNow)) * bw);
      cRoundRect(ctx, bx, midY - bh / 2, fw, bh, 3.5);
      ctx.fillStyle = mapApi.priceToColor(d.priceNow, globalMinP, globalMaxP).css;
      ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = ink;
      ctx.font = '800 12px ui-monospace, monospace';
      ctx.fillText(fmtNum(d.priceNow), cx + cW, midY);
    });
  }

  // ==================== TOPICS 3/4/5: FUNDAMENTALS / LAND / FORECLOSURE ====================

  function drawIndicatorTopic(ctx, W, H, st, dataCtx, floatIdx, normProgress) {
    const trends = root.FinHubRealEstateTrends;
    const { china, tl, sourceLine } = dataCtx;
    const years = tl.years;
    const liveYearText = trends.formatFloatYearLabel(years, floatIdx);
    const scopeCity = animConfig.scopeEntity !== 'national'
      ? china.cities.find((c) => c.id === animConfig.scopeEntity)
      : null;
    const entityName = scopeCity ? scopeCity.zh : '全国';

    let series = [];
    let defaultTitle = '';
    let defaultSub = '';

    if (animConfig.topic === 'fundamentals_4d') {
      defaultTitle = `${entityName}房产开工·投资·销售四维演进`;
      defaultSub = `新开工面积 / 销售面积 / 开发投资额 / 销售额（2016固定起点 → ${years[years.length - 1]}）`;
      if (scopeCity?.fundamentals10y) {
        const cf = scopeCity.fundamentals10y;
        series = [
          { label: '新开工面积', type: 'bar', color: '#DC2626', unit: '万㎡', values: trends.alignSeriesToTimeline(cf.newStartsWanSqm, years), digits: 0 },
          { label: '销售面积', type: 'bar', color: '#059669', unit: '万㎡', values: trends.alignSeriesToTimeline(cf.salesAreaWanSqm, years), digits: 0 },
          { label: '开发投资额', type: 'line', color: '#D97706', unit: '亿元', values: trends.alignSeriesToTimeline(cf.reInvestmentYi, years), digits: 0 },
          { label: '商品房销售额', type: 'line', color: '#1D4ED8', unit: '亿元', values: trends.alignSeriesToTimeline(cf.salesValueYi, years), digits: 0 }
        ];
      } else {
        const nf = china.national.fundamentals10y;
        series = [
          { label: '新开工面积', type: 'bar', color: '#DC2626', unit: '亿㎡', values: trends.alignSeriesToTimeline(nf.newStartsYiSqm, years), digits: 2 },
          { label: '销售面积', type: 'bar', color: '#059669', unit: '亿㎡', values: trends.alignSeriesToTimeline(nf.salesAreaYiSqm, years), digits: 2 },
          { label: '开发投资额', type: 'line', color: '#D97706', unit: '万亿', values: trends.alignSeriesToTimeline(nf.reInvestmentWanYi, years), digits: 2 },
          { label: '商品房销售额', type: 'line', color: '#1D4ED8', unit: '万亿', values: trends.alignSeriesToTimeline(nf.salesValueWanYi, years), digits: 2 }
        ];
      }
    } else if (animConfig.topic === 'land_cycle') {
      defaultTitle = `${entityName}土地拍卖全周期演进`;
      defaultSub = `土拍出让金 / 规划建面 / 平均溢价率（2016固定起点 → ${years[years.length - 1]}）`;
      const landArr = scopeCity ? (scopeCity.landAuction || []) : (china.national.landAuction || []);
      series = [
        { label: '土拍出让金', type: 'bar', color: '#B42318', unit: '亿元', values: trends.alignSeriesToTimeline(landArr.map((r) => r.revenueYi), years), digits: 0 },
        { label: '成交规划建面', type: 'bar', color: '#1D4ED8', unit: '万㎡', values: trends.alignSeriesToTimeline(landArr.map((r) => r.plannedGfaWanSqm), years), digits: 0 },
        { label: '平均溢价率', type: 'line', axis: 'right', color: '#D97706', unit: '%', values: trends.alignSeriesToTimeline(landArr.map((r) => r.premiumRatePct), years), digits: 1 }
      ];
    } else {
      defaultTitle = `${entityName}法拍房全周期动态演进`;
      defaultSub = `挂拍量 / 成交量 / 清仓率（2016固定起点 → ${years[years.length - 1]}）`;
      if (scopeCity?.foreclosure5y) {
        const cf = scopeCity.foreclosure5y;
        const lArr = trends.alignSeriesToTimeline(cf.listedSets, years);
        const sArr = trends.alignSeriesToTimeline(cf.soldSets, years);
        const cArr = lArr.map((l, i) => Number((((sArr[i] || 0) / Math.max(1, l)) * 100).toFixed(1)));
        series = [
          { label: '法拍挂拍量', type: 'bar', color: '#DC2626', unit: '套', values: lArr, digits: 0 },
          { label: '法拍成交量', type: 'bar', color: '#1D4ED8', unit: '套', values: sArr, digits: 0 },
          { label: '法拍清仓率', type: 'line', axis: 'right', color: '#D97706', unit: '%', values: cArr, digits: 1 }
        ];
      } else {
        const nf = china.national.foreclosure5y;
        series = [
          { label: '全国挂拍量', type: 'bar', color: '#DC2626', unit: '万套', values: trends.alignSeriesToTimeline(nf.listedSetsWan, years), digits: 1 },
          { label: '全国成交量', type: 'bar', color: '#1D4ED8', unit: '万套', values: trends.alignSeriesToTimeline(nf.soldSetsWan, years), digits: 1 },
          { label: '全国清仓率', type: 'line', axis: 'right', color: '#D97706', unit: '%', values: trends.alignSeriesToTimeline(nf.clearanceRatePct, years), digits: 1 }
        ];
      }
    }

    const layout = drawFrameChrome(ctx, W, H, st, {
      liveYearText,
      endYearLabel: years[years.length - 1],
      normProgress,
      sourceLine,
      title: animConfig.customTitle || defaultTitle,
      subtitle: animConfig.customSubtitle || defaultSub
    });

    const { padX, innerW, contentTop, contentBottom, dark, cardBg } = layout;
    const availH = contentBottom - contentTop;

    ctx.save();
    ctx.translate(padX, contentTop);
    trends.drawIndicatorDynamicFrame(ctx, innerW, availH, { years, series }, {
      floatIdx,
      isDark: dark,
      bg: dark ? '#11151E' : '#F5F2EB',
      cardBg
    });
    ctx.restore();
  }

  // ==================== MAIN FRAME ENTRY POINT ====================

  function drawAnimPosterFrame(ctx, st, pOverride = null) {
    if (!ctx) return;
    const { W, H } = getDimensions(animConfig.aspect);
    const dataCtx = getDataContext();
    const { china, tl } = dataCtx;

    if (!china || !root.FinHubRealEstateTrends) {
      ctx.fillStyle = st?.bg || '#F5F2EB';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = st?.ink || '#151E2B';
      ctx.font = 'bold 18px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('正在加载房产动态海报数据...', W / 2, H / 2);
      ctx.textAlign = 'left';
      if (root.FinHubRealEstate?.init) root.FinHubRealEstate.init();
      return;
    }

    const pRaw = pOverride != null
      ? Number(pOverride)
      : (typeof root.state !== 'undefined' && root.state?.animPoster ? Number(root.state.animPoster.progress) : 1);
    const progress = Math.max(0, Math.min(1, Number.isFinite(pRaw) ? pRaw : 1));
    const floatIdx = root.FinHubRealEstateTrends.progressToFloatIdx(progress, tl.years.length, 0.12);
    const normProgress = floatIdx / Math.max(1, tl.years.length - 1);

    if (animConfig.topic === 'city_map_evo') {
      drawCityMapEvoTopic(ctx, W, H, st, dataCtx, floatIdx, normProgress);
    } else if (animConfig.topic === 'price_race') {
      drawPriceRaceTopic(ctx, W, H, st, dataCtx, floatIdx, normProgress);
    } else {
      drawIndicatorTopic(ctx, W, H, st, dataCtx, floatIdx, normProgress);
    }
  }

  // ==================== CONTROLS PANEL & MODAL LAUNCHER ====================

  function renderAnimPosterControls() {
    if (typeof document === 'undefined') return;
    const panel = document.getElementById('poster-custom-panel');
    if (!panel) return;
    const { china, sourceLine, updatedAt, reState } = getDataContext();
    const cities = china?.cities || [];
    const loadingLive = Boolean(reState?.loadingLive);

    const topicBtns = Object.entries(TOPICS).map(([k, m]) => `
      <button class="btn-mini" style="${animConfig.topic === k ? 'background:var(--accent-cn,#B42318);color:#fff;font-weight:700;border-color:var(--accent-cn,#B42318);' : ''}" onclick="FinHubRealEstateAnimPoster.updateField('topic','${k}',true)">${esc(m.zh)}</button>
    `).join('');

    const aspectBtns = [
      { id: 'poster',    lbl: '3:4 竖版图鉴' },
      { id: 'reel',      lbl: '9:16 短视频' },
      { id: 'landscape', lbl: '16:9 横屏' }
    ].map((a) => `
      <button class="btn-mini" style="${animConfig.aspect === a.id ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstateAnimPoster.updateField('aspect','${a.id}',true)">${a.lbl}</button>
    `).join('');

    const durBtns = [8, 12, 15, 20].map((d) => `
      <button class="btn-mini" style="${animConfig.durationSec === d ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstateAnimPoster.updateField('durationSec',${d},true)">${d}秒</button>
    `).join('');

    const cityOpts = cities.map((c) => `<option value="${c.id}" ${animConfig.focusCity === c.id ? 'selected' : ''}>${esc(c.zh)} (${esc(c.region)})</option>`).join('');
    const scopeOpts = `<option value="national" ${animConfig.scopeEntity === 'national' ? 'selected' : ''}>🇨🇳 全国总盘</option>`
      + cities.map((c) => `<option value="${c.id}" ${animConfig.scopeEntity === c.id ? 'selected' : ''}>${esc(c.zh)} (${esc(c.region)})</option>`).join('');

    panel.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:8px;flex-wrap:wrap;">
        <strong style="font-size:13px;">🎬 房产60fps动态视频海报工作台</strong>
        <button class="btn-mini" onclick="FinHubRealEstateAnimPoster.resetConfig()">恢复默认</button>
      </div>

      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>1. 动态视频专题（5选1 · 2016固定起点→自动滚动）</span></div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">${topicBtns}</div>
      </div>

      ${animConfig.topic === 'price_race' ? `
        <div class="poster-cfg-group">
          <div class="poster-cfg-title"><span>2. 房价竞速口径</span></div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            ${[
              { id: 'resale', lbl: '二手均价(元/㎡)' },
              { id: 'new', lbl: '新房均价(元/㎡)' },
              { id: 'index2016', lbl: '相对2016指数' }
            ].map((m) => `<button class="btn-mini" style="${animConfig.priceMetric === m.id ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}" onclick="FinHubRealEstateAnimPoster.updateField('priceMetric','${m.id}',true)">${m.lbl}</button>`).join('')}
          </div>
        </div>
      ` : ''}

      ${animConfig.topic === 'city_map_evo' ? `
        <div class="poster-cfg-group">
          <div class="poster-cfg-title"><span>2. 选择演进城市（11城真实行政区划热力地图）</span></div>
          <select class="inp poster-field-inp" onchange="FinHubRealEstateAnimPoster.updateField('focusCity', this.value, true)">${cityOpts}</select>
        </div>
      ` : ''}

      ${['fundamentals_4d', 'land_cycle', 'foreclosure_cycle'].includes(animConfig.topic) ? `
        <div class="poster-cfg-group">
          <div class="poster-cfg-title"><span>2. 统计范围（全国 / 11重点城）</span></div>
          <select class="inp poster-field-inp" onchange="FinHubRealEstateAnimPoster.updateField('scopeEntity', this.value, true)">${scopeOpts}</select>
        </div>
      ` : ''}

      <div class="poster-cfg-group">
        <div class="poster-cfg-title"><span>3. 视频画幅与播放时长</span></div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;margin-bottom:6px;">${aspectBtns}</div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">${durBtns}</div>
      </div>

      <div class="poster-cfg-group">
        <div class="poster-cfg-title" style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <span>4. 标题、备注与数据集采来源</span>
          <button class="btn-mini" onclick="FinHubRealEstateAnimPoster.refreshAndRedraw()" ${loadingLive ? 'disabled' : ''}>${loadingLive ? '⏳ 刷新中...' : '🔄 刷新实采并重绘'}</button>
        </div>
        <div style="font-size:10.5px;line-height:1.45;color:var(--ink-secondary,#555);background:var(--bg-subtle,rgba(0,0,0,0.03));padding:6px 8px;border-radius:6px;margin-bottom:6px;">
          <strong>集采来源：</strong>${esc(sourceLine)}<br/>
          <span>最近同步：${esc(updatedAt)}</span>
        </div>
        <input type="text" class="inp poster-field-inp" placeholder="${esc(TOPICS[animConfig.topic]?.titleZh || '')}" value="${esc(animConfig.customTitle)}" oninput="FinHubRealEstateAnimPoster.updateField('customTitle', this.value, false)" />
        <input type="text" class="inp poster-field-inp" placeholder="${esc(TOPICS[animConfig.topic]?.subZh || '')}" value="${esc(animConfig.customSubtitle)}" oninput="FinHubRealEstateAnimPoster.updateField('customSubtitle', this.value, false)" />
        <input type="text" class="inp poster-field-inp" placeholder="底部补充备注（默认已含集采来源与风险提示）" value="${esc(animConfig.footerNote)}" oninput="FinHubRealEstateAnimPoster.updateField('footerNote', this.value, false)" />
      </div>
    `;
  }

  function updateField(key, val, refreshControls) {
    animConfig[key] = val;
    if (refreshControls) renderAnimPosterControls();
    if (typeof root.renderAnimPreviewBar === 'function') root.renderAnimPreviewBar();
    if (typeof root.drawPosterCanvas === 'function') root.drawPosterCanvas();
  }

  async function refreshAndRedraw() {
    renderAnimPosterControls();
    if (root.FinHubRealEstate?.refreshLive) {
      await root.FinHubRealEstate.refreshLive(true);
    }
    renderAnimPosterControls();
    if (typeof root.renderAnimPreviewBar === 'function') root.renderAnimPreviewBar();
    if (typeof root.drawPosterCanvas === 'function') root.drawPosterCanvas();
  }

  function resetConfig() {
    animConfig.topic = 'price_race';
    animConfig.focusCity = 'suzhou';
    animConfig.scopeEntity = 'national';
    animConfig.priceMetric = 'resale';
    animConfig.aspect = 'poster';
    animConfig.durationSec = 12;
    animConfig.customTitle = '';
    animConfig.customSubtitle = '';
    animConfig.footerNote = '';
    renderAnimPosterControls();
    if (typeof root.renderAnimPreviewBar === 'function') root.renderAnimPreviewBar();
    if (typeof root.drawPosterCanvas === 'function') root.drawPosterCanvas();
  }

  function openAnimPoster(topic, focusCity) {
    if (topic && TOPICS[topic]) animConfig.topic = topic;
    if (focusCity) {
      if (animConfig.topic === 'city_map_evo') animConfig.focusCity = focusCity;
      else animConfig.scopeEntity = focusCity;
    }
    if (root.FinHubRealEstate?.init) root.FinHubRealEstate.init();
    if (typeof root.openPosterModal === 'function') {
      root.openPosterModal('realestate_anim');
      if (typeof root.state !== 'undefined' && root.state?.animPoster) {
        root.state.animPoster.progress = 0;
        if (typeof root.togglePosterAnimPlay === 'function' && !root.state.animPoster.playing) {
          root.togglePosterAnimPlay();
        }
      }
    }
  }

  root.FinHubRealEstateAnimPoster = {
    TOPICS,
    getConfig: () => animConfig,
    getDimensions,
    getTimelineYears,
    getWorkName,
    getFilenameSlug,
    drawAnimPosterFrame,
    renderAnimPosterControls,
    updateField,
    refreshAndRedraw,
    resetConfig,
    openAnimPoster
  };
})(typeof window !== 'undefined' ? window : globalThis);
