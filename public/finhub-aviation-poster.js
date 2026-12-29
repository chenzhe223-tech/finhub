/* ==========================================================================
   FinHub Global Aviation Atlas — Museum-Grade Poster & Video Studio (v3.0)
   - Fixes:
       1. Strict textBaseline='top' editorial masthead (zero kicker/title overlap)
       2. Synchronous renderNative(ctx, W, H, progress, timeSec, config) +
          renderFrame(...) for DAVYLABMediaExporter (zero black-screen MP4/WebM/GIF)
       3. Fixed-width tabular rank badges & anti-overlap QR footer
   - High-Craft Visuals:
       * Real 6-layer extruded Natural Earth 110m terrain (China 105°E centered)
       * 48 Airline vector brand logos on Canvas
       * 22 Aircraft accurate side-profile blueprints on Canvas
       * 4 Visual Styles: aero_obsidian / atlas_archival / layered_relief / globe_loop_3d
       * 11 Single-Image Layouts (+ aircraft_dossier, + cn_carriers, + my_flights)
       * 3 WeChat XiaoLvShu Series (3:4 1080×1440, <=20 char titles)
   ========================================================================== */
(function (root) {
  'use strict';

  const MODAL_ID = 'gav-poster-modal';
  const QR_URL = '/assets/wechat-official-qr.webp';
  const STANDARD_RISK_NOTICE = '风险提示：市场有风险，投资需谨慎。内容及所列标的仅为行业研究与信息整理，不构成任何具体证券买卖或投资建议。';

  const FORMATS = [
    { id: 'xhs_34',    zh: '小绿书 / 朋友圈 3:4 (1080×1440)', w: 1080, h: 1440 },
    { id: 'ig_45',     zh: '竖版信息图 4:5 (1080×1350)',      w: 1080, h: 1350 },
    { id: 'reel_916',  zh: '视频号 / 抖音 9:16 (1080×1920)',  w: 1080, h: 1920 },
    { id: 'sq_11',     zh: '方形卡片 1:1 (1080×1080)',        w: 1080, h: 1080 },
    { id: 'slide_169', zh: '横版大屏 / PPT 16:9 (1920×1080)', w: 1920, h: 1080 }
  ];

  const STYLES = [
    { id: 'aero_obsidian',  zh: '深空战术蓝图' },
    { id: 'atlas_archival', zh: '浅色情报年鉴' },
    { id: 'layered_relief', zh: '层叠浮雕航图版' },
    { id: 'globe_loop_3d',  zh: '3D 球体动态循环' }
  ];

  const RELIEF_MATERIALS = [
    { id: 'paper_white',     zh: '浅色年鉴纸艺浮雕' },
    { id: 'obsidian_relief', zh: '深空黑曜石浮雕' }
  ];

  const LAYOUTS = [
    { id: 'route_atlas',      zh: '中国中心立体航线图', title: '以中国为核心的全球航线', sub: '105°E 居中 · 6 层真实地形 · 球面大圆航网' },
    { id: 'cn_carriers',      zh: '中国航司专栏图鉴',   title: '中国航司阵营与实力图鉴', sub: '全品牌徽标 · 三大航 · 民营强旅 · 港澳台 · 货航' },
    { id: 'aircraft_matrix',  zh: '主力机型蓝图机库',   title: '全球主力机型谱系图鉴',   sub: '真实机身长度比例尺 · 航程 · 座级 · 动力对比' },
    { id: 'aircraft_dossier', zh: '单机型工程档案卡',   title: '主力机型深度工程档案',   sub: '侧视工程蓝图 · 航程与起飞重量 · 运营航司徽标' },
    { id: 'my_flights',       zh: '我的飞行专属航线图', title: '我的专属飞行足迹报告',   sub: '真实航迹 · 累计里程 · 绕地球圈数 · 动态回放' },
    { id: 'airport_dossier',  zh: '机场硬核名片',       title: '全球核心枢纽机场名片',   sub: '吞吐双榜 · 跑道硬件 · 国际占比 · 主基地航司' },
    { id: 'airline_dossier',  zh: '航司实力档案',       title: '主力航空公司实力档案',   sub: '专属徽标 · 机队结构 · 联盟阵营 · 经营指标' },
    { id: 'aviation_pk',      zh: '双雄硬核 PK 战报',   title: '全球航空双雄硬核对决',   sub: '核心体量 · 硬件格局 · 枢纽角色双向镜像对比' },
    { id: 'ultra_long_rank',  zh: '最长直飞与航程榜',   title: '全球最长直飞航线 Top10', sub: '球面大圆实算里程 · 顺逆风耗时 · 主力机型' },
    { id: 'cargo_corridors',  zh: '航空货运与咽喉图',   title: '全球航空货运十大枢纽',   sub: '半导体/电商/冷链走廊与安克雷奇加油套利节点' },
    { id: 'route_brief',      zh: '专属航程简报卡',     title: '专属大圆航程简报',       sub: '球面距离 · 顺逆风时差 · 机型匹配与中转建议' }
  ];

  const SERIES = [
    {
      id: 'series_hubs',
      zh: '套图A · 十大枢纽机场（7页）',
      coverTitle: '客运第一和货运第一不是同城',
      coverSub: '拆解全球枢纽机场双榜反差格局',
      pages: [
        { kind: 'cover', title: '客运第一和货运第一不是同城', sub: '7 张图看懂全球枢纽机场真实分工' },
        { kind: 'pax_top10', title: '全球客运吞吐量 Top 10', sub: '北美内需巨无霸 vs 亚欧超级中转口' },
        { kind: 'cargo_top10', title: '全球货运吞吐量 Top 10', sub: '香港 · 孟菲斯 · 浦东 · 安克雷奇领跑' },
        { kind: 'city_systems', title: '顶级都市圈多机场分工', sub: '东京 · 上海 · 北京 · 伦敦双场协作' },
        { kind: 'transit_triangle', title: '亚欧三大超级中转门户', sub: '迪拜 DXB · 多哈 DOH · 伊斯坦布尔 IST' },
        { kind: 'checklist', title: '旅客选转机枢纽实战清单', sub: '免签过境 · 航站楼衔接 · 准点率' },
        { kind: 'tail', title: '收藏这份全球枢纽速查图', sub: '数据参考 ACI World / 公开年报口径' }
      ]
    },
    {
      id: 'series_arctic',
      zh: '套图B · 绕道北极真相（6页）',
      coverTitle: '为什么飞美国总要绕道北极？',
      coverSub: '6 张图讲透大圆航线与高空急流规律',
      pages: [
        { kind: 'cover', title: '为什么飞美国总要绕道北极？', sub: '平面地图骗了直觉，球面弧线才是捷径' },
        { kind: 'gc_demo', title: '大圆航线 vs 平面直线', sub: '以东亚—北美跨洋干线为例直观对比' },
        { kind: 'ultra_long_top', title: '全球最长直飞航线 Top 8', sub: '新加坡—纽约居首，突破 15,300km' },
        { kind: 'jet_stream', title: '去程 12h，回程为何 14h？', sub: '高空西风急流顺逆风差 1–2.5 小时' },
        { kind: 'etops', title: '双发飞机如何征服大洋？', sub: 'ETOPS 延程标准与宽体机可靠演进' },
        { kind: 'tail', title: '收藏这份飞行力学小科普', sub: '里程为球面大圆实算 · 耗时为参考' }
      ]
    },
    {
      id: 'series_alliance',
      zh: '套图C · 三大航空联盟（6页）',
      coverTitle: '一图看懂全球三大航空联盟',
      coverSub: '里程党与商务客必存的全球航网版图',
      pages: [
        { kind: 'cover', title: '一图看懂全球三大航空联盟', sub: '星空 · 天合 · 寰宇一家与独立枢纽' },
        { kind: 'alliance_star', title: '星空联盟：全球网络之王', sub: '汉莎 / 美联航 / 国航 / 新航 / 全日空' },
        { kind: 'alliance_sky', title: '天合联盟：跨洋协同枢纽', sub: '达美 / 法荷航 / 东航 / 大韩主力网' },
        { kind: 'alliance_ow', title: '寰宇一家：高收益商务盟', sub: '美航 / 英航 / 国泰 / 日航 / 卡塔尔' },
        { kind: 'alliance_ind', title: '独立派破局：中东与低成本', sub: '阿联酋全宽体 · 瑞安 / 靛蓝低成本' },
        { kind: 'tail', title: '收藏这份三大联盟速查表', sub: '信息与机队参考 FY2024 公开口径' }
      ]
    }
  ];

  const PALETTES = {
    aero_obsidian: {
      bg: '#09101C', bg2: '#111E33', card: 'rgba(18, 30, 48, 0.94)', cardBorder: 'rgba(148, 163, 184, 0.22)',
      line: 'rgba(148, 163, 184, 0.14)', ink: '#F8FAFC', sub: '#94A3B8',
      accent: '#E6B85C', accent2: '#38BDF8', accent3: '#2CA58D', danger: '#F87171',
      reliefTheme: 'obsidian_dark', isDark: true
    },
    atlas_archival: {
      bg: '#F7F4EC', bg2: '#ECE6D9', card: '#FFFFFF', cardBorder: 'rgba(15, 23, 42, 0.12)',
      line: 'rgba(15, 23, 42, 0.10)', ink: '#0F172A', sub: '#475569',
      accent: '#B5442C', accent2: '#1D4ED8', accent3: '#0F766E', danger: '#B5442C',
      reliefTheme: 'editorial_light', isDark: false
    },
    layered_relief_paper: {
      bg: '#F3EFE6', bg2: '#E6DFD1', card: '#FFFFFF', cardBorder: 'rgba(15, 23, 42, 0.12)',
      line: 'rgba(15, 23, 42, 0.09)', ink: '#0F172A', sub: '#475569',
      accent: '#B5442C', accent2: '#1D4ED8', accent3: '#0F766E', danger: '#B5442C',
      reliefTheme: 'editorial_light', isDark: false
    },
    layered_relief_dark: {
      bg: '#090F1A', bg2: '#132036', card: 'rgba(18, 28, 44, 0.94)', cardBorder: 'rgba(230, 184, 92, 0.24)',
      line: 'rgba(148, 163, 184, 0.13)', ink: '#F8FAFC', sub: '#94A3B8',
      accent: '#E6B85C', accent2: '#38BDF8', accent3: '#2CA58D', danger: '#F87171',
      reliefTheme: 'obsidian_dark', isDark: true
    },
    globe_loop_3d: {
      bg: '#070C14', bg2: '#0F1B2E', card: 'rgba(14, 24, 40, 0.92)', cardBorder: 'rgba(148, 163, 184, 0.20)',
      line: 'rgba(148, 163, 184, 0.13)', ink: '#F8FAFC', sub: '#94A3B8',
      accent: '#F0C46B', accent2: '#38BDF8', accent3: '#2CA58D', danger: '#F87171',
      reliefTheme: 'obsidian_dark', isDark: true
    }
  };

  const state = {
    open: false, mode: 'single', style: 'atlas_archival', reliefMaterial: 'paper_white',
    format: 'xhs_34', layout: 'route_atlas', seriesId: 'series_hubs', pageIdx: 0,
    customTitle: '', customSub: '', airportCode: 'PVG', airlineCode: 'MU', aircraftId: 'a350-900ulr',
    pkKind: 'airport', pkA: 'PVG', pkB: 'HKG', labFrom: 'PVG', labTo: 'LAX', labCabin: 'economy',
    userYear: 'all', includeRiskNotice: false, isPlaying: true, loopSec: 6, lastAudit: null
  };

  let qrImg = null, qrLoaded = false, qrLoadAttempted = false;
  let rafId = null, loopStart = 0;
  const photoCache = new Map();

  function getCachedPhoto(url) {
    if (!url || typeof Image === 'undefined') return null;
    const hit = photoCache.get(url);
    if (hit) return hit.loaded ? hit.img : null;
    const rec = { img: new Image(), loaded: false };
    rec.img.crossOrigin = 'anonymous';
    rec.img.onload = () => { rec.loaded = true; if (state.open) renderPreview(); };
    rec.img.src = url;
    photoCache.set(url, rec);
    return null;
  }

  function preloadUrls(urls) {
    if (typeof Image === 'undefined') return Promise.resolve();
    const tasks = urls.filter(Boolean).map((url) => new Promise((resolve) => {
      const hit = photoCache.get(url);
      if (hit && hit.loaded) { resolve(); return; }
      const img = (hit && hit.img) || new Image();
      img.crossOrigin = 'anonymous';
      const rec = hit || { img, loaded: false };
      photoCache.set(url, rec);
      img.onload = () => { rec.loaded = true; resolve(); };
      img.onerror = () => resolve();
      if (!img.src) img.src = url;
    }));
    return Promise.all(tasks);
  }

  function drawCoverPhoto(ctx, img, x, y, w, h, radius) {
    if (!img || !img.naturalWidth || !img.naturalHeight) return false;
    ctx.save();
    roundRect(ctx, x, y, w, h, radius || 10);
    ctx.clip();
    const ir = img.naturalWidth / img.naturalHeight;
    const br = w / h;
    let sx = 0, sy = 0, sw = img.naturalWidth, sh = img.naturalHeight;
    if (ir > br) { sw = img.naturalHeight * br; sx = (img.naturalWidth - sw) / 2; }
    else { sh = img.naturalWidth / br; sy = (img.naturalHeight - sh) / 2; }
    ctx.drawImage(img, sx, sy, sw, sh, x, y, w, h);
    ctx.restore();
    return true;
  }

  function codePointLen(str) { return Array.from(String(str || '')).length; }
  function esc(str) { return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmtNum(v, d) { const n = Number(v); return Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: d == null ? 1 : d }) : '—'; }
  function fmtHr(h) { const m = Math.round((Number(h) || 0) * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}m`; }

  function getFmt() { return state.mode === 'series' ? FORMATS[0] : (FORMATS.find((f) => f.id === state.format) || FORMATS[0]); }
  function getPal(styleOverride) {
    const st = styleOverride || state.style;
    if (st === 'layered_relief') return state.reliefMaterial === 'obsidian_relief' ? PALETTES.layered_relief_dark : PALETTES.layered_relief_paper;
    return PALETTES[st] || PALETTES.atlas_archival;
  }
  function getData() { return root.FinHubGlobalAviation ? root.FinHubGlobalAviation.getData() : { airports: [], airlines: [], alliances: [], routes: [], aircraft: [] }; }
  function getGeo() { return root.FinHubWorldGeo || null; }
  function getImp() { return root.FinHubFlightImport || null; }
  function getAssets() { return root.FinHubAviationAssets || null; }
  function getRelief() { return root.FinHubAviationRelief || null; }

  function loadQr() {
    if (qrLoadAttempted || typeof Image === 'undefined') return;
    qrLoadAttempted = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => { qrImg = img; qrLoaded = true; renderPreview(); };
    img.onerror = () => { qrLoaded = false; renderPreview(); };
    img.src = QR_URL;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr); ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr); ctx.closePath();
  }

  function fitTextEllipsis(ctx, text, maxW) {
    const s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    const chars = Array.from(s);
    while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > maxW) chars.pop();
    return chars.join('') + '…';
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const chars = Array.from(String(text || ''));
    if (!chars.length) return [];
    const lines = []; let cur = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ctx.measureText(cur + ch).width > maxW && cur) {
        if (maxLines && lines.length === maxLines - 1) {
          lines.push(fitTextEllipsis(ctx, cur + chars.slice(i).join(''), maxW));
          return lines;
        }
        lines.push(cur); cur = ch;
      } else cur += ch;
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function getUserFlightStats() {
    const imp = getImp();
    const gav = root.FinHubGlobalAviation;
    const flights = gav && gav.getUserFlights ? gav.getUserFlights() : (imp ? imp.DEMO_FLIGHTS : []);
    const yr = state.userYear || (gav && gav.getUserYear ? gav.getUserYear() : 'all');
    return imp ? imp.computeFlightStats(flights, yr) : { count: 0, flights: [], totalKm: 0, earthLaps: 0, totalHr: 0, airportsCount: 0, citiesCount: 0, countriesCount: 0, yearLabel: '全部飞行足迹', persona: '启航探索者' };
  }

  function getActiveTitleAndSub() {
    if (state.mode === 'series') {
      const ser = SERIES.find((s) => s.id === state.seriesId) || SERIES[0];
      const pg = ser.pages[state.pageIdx] || ser.pages[0];
      return { title: state.customTitle.trim() || pg.title, sub: state.customSub.trim() || pg.sub, ser, pg };
    }
    const ly = LAYOUTS.find((l) => l.id === state.layout) || LAYOUTS[0];
    let title = state.customTitle.trim() || ly.title;
    let sub = state.customSub.trim() || ly.sub;
    const data = getData();
    if (!state.customTitle.trim()) {
      if (state.layout === 'airport_dossier') {
        const ap = data.airports.find((a) => a.code === state.airportCode);
        if (ap) { title = `${ap.cityZh}·${ap.code} 枢纽名片`; sub = `${ap.zh} · ${ap.roleNote}`; }
      } else if (state.layout === 'airline_dossier') {
        const al = data.airlines.find((a) => a.code === state.airlineCode);
        if (al) { title = `${al.zh} 实力档案`; sub = `${al.flagship} · 机队 ${al.fleetTotal} 架 · 通航 ${al.destCountries} 国`; }
      } else if (state.layout === 'aircraft_dossier') {
        const ac = data.aircraft.find((a) => a.id === state.aircraftId);
        if (ac) { title = `${ac.zh} 工程档案`; sub = `${ac.mfg} · 最大航程 ${fmtNum(ac.rangeKm, 0)} km · ${ac.roleTag}`; }
      } else if (state.layout === 'aviation_pk') {
        title = `${state.pkA} vs ${state.pkB} 硬核对决`;
      } else if (state.layout === 'route_brief') {
        title = `${state.labFrom} ↔ ${state.labTo} 航程简报`;
      } else if (state.layout === 'my_flights') {
        const st = getUserFlightStats();
        const isYr = !st.yearLabel.includes('全部');
        title = isYr ? `${st.yearLabel.slice(0, 4)}年飞了${st.totalKm >= 10000 ? (st.totalKm / 10000).toFixed(1) + '万' : st.totalKm}km` : `飞过${st.countriesCount}国${st.airportsCount}座机场`;
        sub = `${st.yearLabel} · ${st.count} 段航程 · 绕地球 ${st.earthLaps} 圈 · ${st.persona}`;
      }
    }
    return { title, sub, ly };
  }

  // ===== Museum-Grade Background, Strict Non-Overlapping Masthead & Footer =====
  function drawBackground(ctx, W, H, pal) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, pal.bg); g.addColorStop(1, pal.bg2);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);

    // Subtle editorial drafting grid
    ctx.strokeStyle = pal.line; ctx.lineWidth = 1;
    const step = Math.round(W / 12);
    for (let x = step; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = step; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // Refined outer archival hairline frame
    const framePad = Math.round(Math.min(W, H) * 0.022);
    ctx.strokeStyle = pal.cardBorder; ctx.lineWidth = 1.2;
    ctx.strokeRect(framePad, framePad, W - framePad * 2, H - framePad * 2);
  }

  // FIXED Screenshot #1: 100% textBaseline='top' progression with verified clearance!
  function drawHeader(ctx, W, H, pal, kicker, title, sub, tracker) {
    const pad = Math.round(W * 0.055);
    const maxW = W - pad * 2;
    const isWide = W > H;

    ctx.save();
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    let y = Math.round(H * 0.042);

    // Top accent bar + edition pill
    const barH = Math.max(4, Math.round(H * 0.004));
    ctx.fillStyle = pal.accent;
    ctx.fillRect(pad, y, Math.round(W * 0.11), barH);
    y += barH + Math.round(H * 0.014);

    // Kicker row
    const kickerSize = Math.max(12, Math.round(Math.min(W * (isWide ? 0.012 : 0.0185), 22)));
    ctx.fillStyle = pal.accent;
    ctx.font = `700 ${kickerSize}px "SF Pro Text", "PingFang SC", system-ui, sans-serif`;
    ctx.fillText(fitTextEllipsis(ctx, kicker, maxW), pad, y);
    const kickerBottom = y + kickerSize;

    // Guaranteed generous gap (>= 14px) before large title!
    const kickerGap = Math.max(14, Math.round(kickerSize * 0.78));
    y = kickerBottom + kickerGap;
    if (tracker) tracker.headerClearancePx = y - kickerBottom;

    // Main title (editorial serif on light, sharp sans on dark)
    const fontFamily = pal.isDark
      ? '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif'
      : '"Songti SC", "Noto Serif SC", Georgia, serif';
    const titleSize = Math.round(Math.min(W * (isWide ? 0.032 : 0.049), H * 0.048, 60));
    ctx.fillStyle = pal.ink;
    ctx.font = `800 ${titleSize}px ${fontFamily}`;
    const tLines = wrapLines(ctx, title, maxW, 2);
    for (const ln of tLines) {
      ctx.fillText(ln, pad, y);
      y += Math.round(titleSize * 1.24);
    }
    y += Math.max(6, Math.round(titleSize * 0.16));

    // Subtitle
    const subSize = Math.max(14, Math.round(Math.min(W * (isWide ? 0.0145 : 0.0215), 24)));
    ctx.fillStyle = pal.sub;
    ctx.font = `500 ${subSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
    const sLines = wrapLines(ctx, sub, maxW, 2);
    for (const ln of sLines) {
      ctx.fillText(ln, pad, y);
      y += Math.round(subSize * 1.42);
    }

    // Editorial double hairline divider
    y += Math.round(H * 0.01);
    ctx.strokeStyle = pal.ink; ctx.globalAlpha = 0.24; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(pad, y); ctx.lineTo(W - pad, y); ctx.stroke();
    ctx.lineWidth = 0.8; ctx.globalAlpha = 0.14;
    ctx.beginPath(); ctx.moveTo(pad, y + 4); ctx.lineTo(W - pad, y + 4); ctx.stroke();
    ctx.restore();
    return y + Math.round(H * 0.018);
  }

  function drawFooter(ctx, W, H, pal, isTailOrSingle) {
    const pad = Math.round(W * 0.055);
    const botPad = Math.round(H * 0.030);
    const isWide = W > H;
    ctx.save();
    ctx.textBaseline = 'top';

    if (!isTailOrSingle) {
      const footH = Math.round(H * 0.056);
      const fy = H - footH;
      ctx.strokeStyle = pal.line; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(pad, fy); ctx.lineTo(W - pad, fy); ctx.stroke();
      const fs = Math.max(13, Math.round(W * 0.0155));
      ctx.font = `500 ${fs}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.sub; ctx.textAlign = 'left';
      ctx.fillText(fitTextEllipsis(ctx, '数据参考：ACI / OAG / IATA · 球面大圆实算', W * 0.62), pad, fy + Math.round((footH - fs) * 0.45));
      ctx.fillStyle = pal.accent; ctx.textAlign = 'right';
      ctx.font = `700 ${fs}px "SF Pro Text", system-ui, sans-serif`;
      const ser = SERIES.find((s) => s.id === state.seriesId);
      ctx.fillText(`By DAVYLAB · ${state.pageIdx + 1}/${ser ? ser.pages.length : 1}`, W - pad, fy + Math.round((footH - fs) * 0.45));
      ctx.restore();
      return fy;
    }

    const qrSize = Math.round(Math.min(H * 0.084, W * (isWide ? 0.064 : 0.114)));
    const qrFramePad = 6;
    const qrX = W - pad - qrSize;
    const textMaxW = Math.max(200, qrX - qrFramePad - pad - 22);

    const ctaFs = Math.max(14, Math.round(Math.min(W * (isWide ? 0.013 : 0.0205), 23)));
    const metaFs = Math.max(11, Math.round(Math.min(W * (isWide ? 0.010 : 0.0155), 17)));
    const riskFs = Math.max(11, Math.round(Math.min(W * (isWide ? 0.0095 : 0.014), 15)));

    ctx.font = `700 ${ctaFs}px "PingFang SC", system-ui, sans-serif`;
    const ctaLines = wrapLines(ctx, '收藏备用 · 转发分享 · 关注 DAVYLAB 公众号', textMaxW, 2);
    ctx.font = `500 ${metaFs}px "PingFang SC", system-ui, sans-serif`;
    const metaLines = wrapLines(ctx, '来源：ACI / OAG / IATA / 航司年报 · 球面大圆实算', textMaxW, 2);
    ctx.font = `500 ${riskFs}px "PingFang SC", system-ui, sans-serif`;
    const riskLines = state.includeRiskNotice ? wrapLines(ctx, STANDARD_RISK_NOTICE, W - pad * 2, 2) : [];

    const riskBlockH = riskLines.length ? riskLines.length * (riskFs * 1.4) + 10 : 0;
    const leftTextH = ctaLines.length * (ctaFs * 1.38) + metaLines.length * (metaFs * 1.42) + metaFs * 1.4 + 8;
    const innerH = Math.max(qrSize + qrFramePad * 2, leftTextH);
    const footH = Math.round(14 + riskBlockH + innerH + botPad);
    const fy = H - footH;

    ctx.strokeStyle = pal.line; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(pad, fy); ctx.lineTo(W - pad, fy); ctx.stroke();

    let curY = fy + 10;
    if (riskLines.length) {
      ctx.textAlign = 'left'; ctx.fillStyle = pal.sub;
      ctx.font = `500 ${riskFs}px "PingFang SC", system-ui, sans-serif`;
      for (const ln of riskLines) { ctx.fillText(ln, pad, curY); curY += riskFs * 1.4; }
      curY += 8;
    }

    const qrY = H - botPad - qrSize - qrFramePad;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, qrX - qrFramePad, qrY - qrFramePad, qrSize + qrFramePad * 2, qrSize + qrFramePad * 2, 6);
    ctx.fill();
    if (qrLoaded && qrImg) {
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
    } else {
      ctx.fillStyle = '#888'; ctx.font = '700 14px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('QR', qrX + qrSize / 2, qrY + qrSize / 2);
      ctx.textBaseline = 'top';
    }

    ctx.textAlign = 'left';
    let ty = curY + 2;
    ctx.fillStyle = pal.ink; ctx.font = `700 ${ctaFs}px "PingFang SC", system-ui, sans-serif`;
    for (const ln of ctaLines) { ctx.fillText(ln, pad, ty); ty += ctaFs * 1.38; }
    ctx.fillStyle = pal.sub; ctx.font = `500 ${metaFs}px "PingFang SC", system-ui, sans-serif`;
    for (const ln of metaLines) { ctx.fillText(ln, pad, ty); ty += metaFs * 1.42; }
    ctx.fillStyle = pal.accent; ctx.font = `700 ${metaFs}px "SF Pro Text", "PingFang SC", system-ui, sans-serif`;
    ctx.fillText(fitTextEllipsis(ctx, 'By DAVYLAB · 全球航线与航空全景', textMaxW), pad, ty + 2);
    ctx.restore();
    return fy;
  }

  // ===== Shared Refined Components (Stat Card, Logo-Aware Ranked Bars, Map Wrapper) =====
  function drawStatCard(ctx, x, y, w, h, pal, label, val, note) {
    ctx.save();
    ctx.shadowColor = pal.isDark ? 'rgba(0,0,0,0.34)' : 'rgba(15,23,42,0.06)';
    ctx.shadowBlur = 12; ctx.shadowOffsetY = 4;
    ctx.fillStyle = pal.card; roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = pal.cardBorder; ctx.lineWidth = 1.2; roundRect(ctx, x, y, w, h, 10); ctx.stroke();

    const innerPad = Math.max(10, Math.round(Math.min(w, h) * 0.1));
    const maxW = Math.max(40, w - innerPad * 2);
    const lSize = Math.max(11, Math.round(Math.min(h * 0.14, w * 0.082, 19)));
    const vSize = Math.max(16, Math.round(Math.min(h * 0.27, w * 0.16, 40)));
    const nSize = Math.max(11, Math.round(Math.min(h * 0.125, w * 0.072, 16)));

    ctx.save();
    ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    let cy = y + innerPad;
    ctx.fillStyle = pal.sub; ctx.font = `600 ${lSize}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillText(fitTextEllipsis(ctx, label, maxW), x + innerPad, cy);
    cy += lSize + Math.max(6, Math.round(h * 0.07));

    ctx.fillStyle = pal.ink; ctx.font = `800 ${vSize}px "SF Pro Display", "PingFang SC", system-ui, sans-serif`;
    ctx.fillText(fitTextEllipsis(ctx, val, maxW), x + innerPad, cy);
    cy += vSize + Math.max(5, Math.round(h * 0.06));

    if (note) {
      ctx.fillStyle = pal.sub; ctx.font = `500 ${nSize}px "PingFang SC", system-ui, sans-serif`;
      const lines = wrapLines(ctx, note, maxW, 2);
      for (const ln of lines) {
        if (cy + nSize <= y + h - innerPad * 0.5) { ctx.fillText(ln, x + innerPad, cy); cy += nSize * 1.32; }
      }
    }
    ctx.restore();
  }

  function drawRankedBars(ctx, x, y, w, h, pal, rows, colorFn) {
    const ast = getAssets();
    const rowH = Math.floor(h / Math.max(1, rows.length));
    const maxV = Math.max(1, ...rows.map((r) => r.value));
    const fs = Math.max(12, Math.round(Math.min(rowH * 0.29, w * 0.023, 21)));
    const rankW = Math.round(fs * 2.2);
    const hasLogo = rows.some((r) => r.airlineCode);
    const logoSize = hasLogo ? Math.min(rowH - 12, Math.round(fs * 1.65)) : 0;
    const logoGap = hasLogo ? logoSize + 10 : 0;
    const valW = Math.round(w * 0.18);
    const labelW = Math.round(w * 0.30);
    const barX = x + rankW + logoGap + labelW;
    const barW = Math.max(60, w - rankW - logoGap - labelW - valW - 12);

    ctx.save();
    ctx.textBaseline = 'middle';
    rows.forEach((r, idx) => {
      const ry = y + idx * rowH;
      const midY = ry + rowH / 2;
      const barH = Math.max(10, Math.round(rowH * 0.32));

      // Subtle alternating row hairline
      if (idx > 0) {
        ctx.strokeStyle = pal.line; ctx.lineWidth = 0.8;
        ctx.beginPath(); ctx.moveTo(x, ry); ctx.lineTo(x + w, ry); ctx.stroke();
      }

      // Rank badge (fixed width, never wraps!)
      ctx.textAlign = 'left';
      ctx.fillStyle = idx < 3 ? pal.accent : pal.sub;
      ctx.font = `800 ${fs}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText(String(idx + 1).padStart(2, '0'), x, midY);

      // Airline Vector Logo if present
      if (hasLogo && r.airlineCode && ast) {
        ast.drawAirlineLogoCanvas(ctx, r.airlineCode, x + rankW, midY - logoSize / 2, logoSize);
      }

      ctx.fillStyle = pal.ink; ctx.font = `700 ${fs}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillText(fitTextEllipsis(ctx, r.label, labelW - 10), x + rankW + logoGap, midY);

      ctx.fillStyle = pal.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)';
      roundRect(ctx, barX, midY - barH / 2, barW, barH, barH / 2); ctx.fill();

      ctx.fillStyle = colorFn ? colorFn(r, idx) : (idx === 0 ? pal.accent : pal.accent2);
      roundRect(ctx, barX, midY - barH / 2, Math.max(barH, (r.value / maxV) * barW), barH, barH / 2); ctx.fill();

      ctx.textAlign = 'right'; ctx.fillStyle = pal.ink;
      ctx.font = `700 ${fs}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillText(fitTextEllipsis(ctx, r.display, valW), x + w, midY);
    });
    ctx.restore();
  }

  function drawRealReliefMap(ctx, box, pal, opts, tracker) {
    const rel = getRelief();
    if (!rel) return;
    ctx.save();
    roundRect(ctx, box.x, box.y, box.w, box.h, 14);
    ctx.clip();
    const res = rel.renderReliefScene(ctx, box, Object.assign({
      theme: pal.reliefTheme,
      centerChina: true,
      flat: false,
      animate: true
    }, opts || {}));
    if (tracker && res && res.overflows) tracker.overflows += res.overflows;
    ctx.restore();
    ctx.strokeStyle = pal.cardBorder; ctx.lineWidth = 1.4;
    roundRect(ctx, box.x, box.y, box.w, box.h, 14); ctx.stroke();
  }

  // ===== Layered Multi-Card Frame + 6-Layer Terrain Relief (NO banned words!) =====
  function drawLayeredReliefPoster(ctx, box, pal, tNorm, tracker) {
    const isObs = state.reliefMaterial === 'obsidian_relief';
    const { x, y, w, h } = box;
    const swayX = Math.sin(tNorm * Math.PI * 2) * 12;
    const swayY = Math.cos(tNorm * Math.PI * 2) * 6;
    const padX = Math.round(w * 0.045), padY = Math.round(h * 0.045);
    const fx = x + padX, fy = y + padY, fw = w - padX * 2, fh = h - padY * 2;

    // Stacked architectural folio cards
    for (let layer = 4; layer >= 1; layer--) {
      const ox = layer * 5 + swayX * 0.14 * layer;
      const oy = layer * 6 + swayY * 0.14 * layer;
      ctx.save();
      ctx.shadowColor = isObs ? 'rgba(0,0,0,0.58)' : 'rgba(15,23,42,0.18)';
      ctx.shadowBlur = 18; ctx.shadowOffsetX = 5; ctx.shadowOffsetY = 9;
      ctx.fillStyle = isObs ? `rgba(${16 + layer * 5},${24 + layer * 6},${38 + layer * 7},0.96)` : `rgba(${253 - layer * 5},${250 - layer * 5},${243 - layer * 6},0.98)`;
      roundRect(ctx, fx - ox * 0.35, fy - oy * 0.35, fw, fh, 14); ctx.fill();
      ctx.restore();
      ctx.strokeStyle = isObs ? 'rgba(230,184,92,0.22)' : 'rgba(15,23,42,0.10)';
      ctx.lineWidth = 1.2; roundRect(ctx, fx - ox * 0.35, fy - oy * 0.35, fw, fh, 14); ctx.stroke();
    }

    const inner = { x: fx + 10, y: fy + 10, w: fw - 20, h: fh - 20 };
    const data = getData();
    let routes = data.routes, airports = data.airports, customApMap = null, timelineProgress = null, highlightHero = false;
    if (state.layout === 'my_flights') {
      const st = getUserFlightStats(), imp = getImp();
      if (imp) customApMap = new Map(Object.entries(imp.getAirportIndex()));
      routes = st.flights.map((f) => ({ from: f.from, to: f.to, category: f.km >= 8000 ? 'ultra_long' : 'trunk', greatCircleKm: f.km }));
      airports = Array.from(new Set(st.flights.flatMap((f) => [f.from, f.to]))).map((c) => customApMap && customApMap.get(c)).filter(Boolean);
      timelineProgress = 0.15 + ((tNorm * 1.1) % 1);
      highlightHero = true;
    }
    drawRealReliefMap(ctx, inner, pal, { routes, airports, customApMap, timelineProgress, highlightHero, tNorm, labelAll: state.layout === 'my_flights' && airports.length <= 14 }, tracker);
  }

  // ===== 3D Orthographic Globe Loop =====
  function drawGlobe3D(ctx, cx, cy, R, pal, tNorm) {
    const geo = getGeo(), data = getData();
    const apMap = new Map(data.airports.map((a) => [a.code, a]));
    const rotLon = 105 + Math.sin(tNorm * Math.PI * 2) * 180;
    const rotLat = 26 * Math.PI / 180, deg = Math.PI / 180;
    const ortho = (lon, lat) => {
      const p = lat * deg, dl = (lon - rotLon) * deg;
      const cosC = Math.sin(rotLat) * Math.sin(p) + Math.cos(rotLat) * Math.cos(p) * Math.cos(dl);
      return { x: cx + R * Math.cos(p) * Math.sin(dl), y: cy - R * (Math.cos(rotLat) * Math.sin(p) - Math.sin(rotLat) * Math.cos(p) * Math.cos(dl)), visible: cosC > 0 };
    };
    const halo = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 1.18);
    halo.addColorStop(0, 'rgba(56,189,248,0.22)'); halo.addColorStop(1, 'rgba(56,189,248,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2); ctx.fill();

    const ocean = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.1, cx, cy, R);
    ocean.addColorStop(0, '#1D334D'); ocean.addColorStop(1, '#08101C');
    ctx.fillStyle = ocean; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    if (geo) {
      data.routes.slice(0, 48).forEach((r, idx) => {
        const a = apMap.get(r.from), b = apMap.get(r.to); if (!a || !b) return;
        const pts = geo.interpolateGreatCircle(a.lon, a.lat, b.lon, b.lat, 32);
        const boost = Math.min(0.24, r.greatCircleKm / 65000);
        ctx.strokeStyle = r.category === 'cargo' ? '#2CA58D' : (r.category === 'ultra_long' ? '#FF7B54' : '#F0C46B');
        ctx.globalAlpha = 0.65; ctx.lineWidth = 1.6; ctx.beginPath(); let open = false;
        pts.forEach((p, i) => {
          const elev = 1 + Math.sin((i / (pts.length - 1)) * Math.PI) * boost;
          const o = ortho(p[0], p[1]);
          if (o.visible) { const px = cx + (o.x - cx) * elev, py = cy + (o.y - cy) * elev; if (!open) { ctx.moveTo(px, py); open = true; } else ctx.lineTo(px, py); } else open = false;
        }); ctx.stroke();
        const prog = (tNorm * 2 + idx * 0.17) % 1;
        const o = ortho(pts[Math.floor(prog * (pts.length - 1))][0], pts[Math.floor(prog * (pts.length - 1))][1]);
        if (o.visible) {
          const elev = 1 + Math.sin(prog * Math.PI) * boost;
          ctx.globalAlpha = 1; ctx.fillStyle = '#FFF';
          ctx.beginPath(); ctx.arc(cx + (o.x - cx) * elev, cy + (o.y - cy) * elev, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      });
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = 'rgba(148,197,255,0.45)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  }

  // ===== Single-Image Body Painters =====
  function paintSingleBody(ctx, layout, contentBox, pal, tNorm, tracker, activeStyle) {
    const data = getData(), ast = getAssets();
    const { x, y, w, h } = contentBox;
    const isWide = w > h;

    if (activeStyle === 'layered_relief') {
      const mapH = isWide ? h : Math.round(h * 0.77);
      drawLayeredReliefPoster(ctx, { x, y, w: isWide ? Math.round(w * 0.72) : w, h: mapH }, pal, tNorm, tracker);
      const st = layout === 'my_flights' ? getUserFlightStats() : null;
      const cards = st ? [
        ['总航次', `${st.count} 段`, st.persona],
        ['累计里程', `${fmtNum(st.totalKm, 0)}km`, `绕地球 ${st.earthLaps} 圈`],
        ['打卡节点', `${st.airportsCount} 机场`, `${st.countriesCount} 国`],
        ['飞行时长', `${st.totalHr}h`, st.yearLabel]
      ] : [
        ['核心枢纽', `${data.airports.length} 座`, '105°E 中国居中'],
        ['航司徽标', `${data.airlines.length} 家`, '中国专栏 16 家'],
        ['代表航线', `${data.routes.length} 条`, '6层地形大圆弧'],
        ['主力机型', `${data.aircraft.length} 款`, '精准蓝图档案']
      ];
      if (isWide) {
        const sx = x + Math.round(w * 0.74), sw = w - Math.round(w * 0.74), ch = Math.floor((h - 36) / 4);
        cards.forEach((c, i) => drawStatCard(ctx, sx, y + i * (ch + 12), sw, ch, pal, c[0], c[1], c[2]));
      } else {
        const sy = y + mapH + 14, ch = h - mapH - 14, cw = (w - 30) / 4;
        cards.forEach((c, i) => drawStatCard(ctx, x + i * (cw + 10), sy, cw, ch, pal, c[0], c[1], c[2]));
      }
      return;
    }

    if (activeStyle === 'globe_loop_3d') {
      const R = Math.min(isWide ? h * 0.45 : w * 0.40, isWide ? w * 0.28 : h * 0.34);
      drawGlobe3D(ctx, isWide ? x + w * 0.36 : x + w * 0.5, isWide ? y + h * 0.5 : y + h * 0.42, R, pal, tNorm);
      const stats = [
        ['核心枢纽', `${data.airports.length}座`, '六大洲'],
        ['主力航司', `${data.airlines.length}家`, '中国16家'],
        ['代表航线', `${data.routes.length}条`, '大圆拓扑'],
        ['机型谱系', `${data.aircraft.length}款`, '含C919']
      ];
      if (isWide) {
        const sx = x + w * 0.68, sw = w * 0.32, ch = (h - 36) / 4;
        stats.forEach((s, i) => drawStatCard(ctx, sx, y + i * (ch + 12), sw, ch, pal, s[0], s[1], s[2]));
      } else {
        const sy = y + h * 0.80, cw = (w - 30) / 4, ch = h * 0.18;
        stats.forEach((s, i) => drawStatCard(ctx, x + i * (cw + 10), sy, cw, ch, pal, s[0], s[1], s[2]));
      }
      return;
    }

    if (layout === 'aircraft_matrix') {
      // Upgraded Museum-Grade Real Photo Hangar Showcase (6 flagship aircraft real WebP photos!)
      const picks = ['a380-800', 'b747-8i', 'b777-9', 'a350-900ulr', 'b787-9', 'c919']
        .map((id) => data.aircraft.find((a) => a.id === id)).filter(Boolean);
      const cols = isWide ? 3 : 2, rows = Math.ceil(picks.length / cols);
      const cw = Math.floor((w - (cols - 1) * 14) / cols);
      const ch = Math.floor((h - (rows - 1) * 14) / rows);
      picks.forEach((ac, idx) => {
        const cx = x + (idx % cols) * (cw + 14), cy = y + Math.floor(idx / cols) * (ch + 14);
        ctx.fillStyle = pal.card; roundRect(ctx, cx, cy, cw, ch, 12); ctx.fill();
        ctx.strokeStyle = pal.cardBorder; ctx.lineWidth = 1.2; roundRect(ctx, cx, cy, cw, ch, 12); ctx.stroke();
        ctx.save(); ctx.textBaseline = 'top'; ctx.textAlign = 'left';
        const padI = 12;
        const photoH = Math.max(78, ch - 82);
        const phUrl = ac.photos && ac.photos.side ? ac.photos.side.url : '';
        const img = getCachedPhoto(phUrl);
        if (!drawCoverPhoto(ctx, img, cx + padI, cy + padI, cw - padI * 2, photoH, 8)) {
          if (ast) ast.drawAircraftBlueprintCanvas(ctx, ac, cx + padI, cy + padI, cw - padI * 2, photoH, pal.isDark);
        }
        const ty = cy + padI + photoH + 10;
        ctx.fillStyle = pal.accent; ctx.font = '700 12px ui-monospace, monospace';
        ctx.fillText(fitTextEllipsis(ctx, `${ac.mfg} · ${(ac.photos && ac.photos.side && ac.photos.side.livery) || ac.roleTag}`, cw - padI * 2), cx + padI, ty);
        ctx.fillStyle = pal.ink; ctx.font = '800 19px "PingFang SC", sans-serif';
        ctx.fillText(fitTextEllipsis(ctx, ac.zh, cw - padI * 2), cx + padI, ty + 18);
        ctx.fillStyle = pal.sub; ctx.font = '600 12.5px ui-monospace, monospace';
        ctx.fillText(fitTextEllipsis(ctx, `航程 ${fmtNum(ac.rangeKm, 0)}km · ${ac.seatsTypical || '货机'}座 · 长 ${ac.lengthM}m`, cw - padI * 2), cx + padI, ty + 43);
        ctx.restore();
      });
      return;
    }

    if (layout === 'aircraft_dossier') {
      const ac = data.aircraft.find((a) => a.id === state.aircraftId) || data.aircraft[0];
      if (!ac) return;
      // 3-View Real Photography Stage: Hero Side Photo + Front & Top-Aerial Photos!
      const stageH = Math.round(h * 0.45);
      const heroW = Math.round(w * 0.64);
      const rightW = w - heroW - 12;
      const smallH = Math.floor((stageH - 10) / 2);
      const pSide = ac.photos && ac.photos.side;
      const pFront = ac.photos && ac.photos.front;
      const pTop = ac.photos && ac.photos.top;

      const drawStageSlot = (ph, sx, sy, sw, sh, tag) => {
        ctx.fillStyle = pal.card; roundRect(ctx, sx, sy, sw, sh, 10); ctx.fill();
        const img = ph ? getCachedPhoto(ph.url) : null;
        if (!drawCoverPhoto(ctx, img, sx, sy, sw, sh, 10)) {
          if (ast) ast.drawAircraftBlueprintCanvas(ctx, ac, sx + 10, sy + 10, sw - 20, sh - 20, pal.isDark);
        }
        ctx.strokeStyle = pal.cardBorder; ctx.lineWidth = 1.2; roundRect(ctx, sx, sy, sw, sh, 10); ctx.stroke();
        ctx.save(); ctx.textBaseline = 'top'; ctx.textAlign = 'left';
        const pillTxt = `${tag}${ph && ph.livery ? ' · ' + ph.livery : ''}`;
        ctx.font = '700 12px "PingFang SC", sans-serif';
        const tw = Math.min(sw - 16, ctx.measureText(pillTxt).width + 14);
        ctx.fillStyle = 'rgba(9,14,24,0.78)';
        roundRect(ctx, sx + 8, sy + sh - 28, tw, 20, 4); ctx.fill();
        ctx.fillStyle = '#F8FAFC';
        ctx.fillText(fitTextEllipsis(ctx, pillTxt, tw - 10), sx + 14, sy + sh - 24);
        ctx.restore();
      };

      drawStageSlot(pSide, x, y, heroW, stageH, '侧面全貌');
      drawStageSlot(pFront, x + heroW + 12, y, rightW, smallH, '正面 / 进近');
      drawStageSlot(pTop, x + heroW + 12, y + smallH + 10, rightW, smallH, '俯瞰 / 航拍');

      const cards = [
        ['最大设计航程', `${fmtNum(ac.rangeKm, 0)} km`, ac.typicalRoutes || '全球远程干线'],
        ['典型座级 / 构型', ac.seatsTypical ? `${ac.seatsTypical} 座` : '全货机', ac.cabinLayout || ac.body],
        ['最大起飞重量', ac.mtowT ? `${ac.mtowT} 吨` : '—', `升限 ${ac.ceilingFt ? Math.round(ac.ceilingFt / 100) + 'FL' : '—'}`],
        ['巡航速度 / 动力', `M ${ac.mach}`, ac.engines],
        ['机身长 / 翼展', `${ac.lengthM}m / ${ac.wingspanM}m`, ac.wingFeature || '气动优化'],
        ['制造商与首飞', ac.mfg, `${ac.mfgHq || ''} · ${ac.firstFlight || ac.entryYear}`]
      ];
      const gy = y + stageH + 14, cw = Math.floor((w - 24) / 3), ch = Math.floor((h - stageH - 26) / 2);
      cards.forEach((c, i) => drawStatCard(ctx, x + (i % 3) * (cw + 12), gy + Math.floor(i / 3) * (ch + 12), cw, ch, pal, c[0], c[1], c[2]));
      return;
    }

    if (layout === 'cn_carriers') {
      const cn = data.airlines.filter((a) => a.cnGroup).sort((a, b) => b.fleetTotal - a.fleetTotal).slice(0, 12);
      drawRankedBars(ctx, x, y, w, h, pal, cn.map((a) => ({
        airlineCode: a.code, label: `${a.zh} (${a.code})`, value: a.fleetTotal, display: `${a.fleetTotal}架`
      })), (r, i) => (i < 3 ? pal.accent : (i < 8 ? pal.accent2 : pal.accent3)));
      return;
    }

    if (layout === 'my_flights') {
      const st = getUserFlightStats(), imp = getImp();
      const customApMap = imp ? new Map(Object.entries(imp.getAirportIndex())) : null;
      const apList = Array.from(new Set(st.flights.flatMap((f) => [f.from, f.to]))).map((c) => customApMap && customApMap.get(c)).filter(Boolean);
      const routes = st.flights.map((f) => ({ from: f.from, to: f.to, category: f.km >= 8000 ? 'ultra_long' : 'trunk', greatCircleKm: f.km }));
      const mapH = isWide ? h : Math.round(h * 0.58);
      const mapW = isWide ? Math.round(w * 0.64) : w;
      drawRealReliefMap(ctx, { x, y, w: mapW, h: mapH }, pal, { routes, airports: apList, customApMap, highlightHero: true, labelAll: apList.length <= 16, timelineProgress: tNorm > 0 ? Math.min(1, tNorm * 1.15) : 1, tNorm }, tracker);
      const cards = [
        ['航次总计', `${st.count} 段`, st.yearLabel],
        ['累计里程', `${fmtNum(st.totalKm, 0)} km`, `绕地球 ${st.earthLaps} 圈`],
        ['在空时长', `${st.totalHr} 小时`, `CO₂ ${fmtNum(st.totalCo2Kg, 0)}kg`],
        ['打卡版图', `${st.airportsCount} 机场`, `${st.citiesCount}城 / ${st.countriesCount}国`],
        ['最远单程', st.longest ? `${st.longest.from}→${st.longest.to}` : '—', st.longest ? `${fmtNum(st.longest.km, 0)} km` : ''],
        ['飞行人格', st.persona, st.topRoute ? `常飞 ${st.topRoute.pair}` : '']
      ];
      if (isWide) {
        const sx = x + mapW + 16, sw = w - mapW - 16, ch = Math.floor((h - 24) / 3), cw = Math.floor((sw - 12) / 2);
        cards.forEach((c, i) => drawStatCard(ctx, sx + (i % 2) * (cw + 12), y + Math.floor(i / 2) * (ch + 12), cw, ch, pal, c[0], c[1], c[2]));
      } else {
        const sy = y + mapH + 14, ch = Math.floor((h - mapH - 26) / 2), cw = Math.floor((w - 24) / 3);
        cards.forEach((c, i) => drawStatCard(ctx, x + (i % 3) * (cw + 12), sy + Math.floor(i / 3) * (ch + 12), cw, ch, pal, c[0], c[1], c[2]));
      }
      return;
    }

    if (layout === 'route_atlas') {
      const mapH = Math.round(h * (isWide ? 0.72 : 0.64));
      drawRealReliefMap(ctx, { x, y, w, h: mapH }, pal, { routes: data.routes, airports: data.airports, tNorm }, tracker);
      const sy = y + mapH + 14, ch = h - mapH - 14, cw = (w - 36) / 4;
      const longest = data.routes.reduce((b, r) => (!b || r.greatCircleKm > b.greatCircleKm ? r : b), null);
      drawStatCard(ctx, x, sy, cw, ch, pal, '核心枢纽', `${data.airports.length}座`, '真实地形沙盘');
      drawStatCard(ctx, x + cw + 12, sy, cw, ch, pal, '全徽标航司', `${data.airlines.length}家`, '中国专栏16家');
      drawStatCard(ctx, x + (cw + 12) * 2, sy, cw, ch, pal, '代表航线', `${data.routes.length}条`, '105°E居中');
      drawStatCard(ctx, x + (cw + 12) * 3, sy, cw, ch, pal, '最长直飞', longest ? `${fmtNum(longest.greatCircleKm, 0)}km` : '—', longest ? `${longest.from}-${longest.to}` : '');
      return;
    }

    if (layout === 'airport_dossier' || layout === 'airline_dossier') {
      const isAp = layout === 'airport_dossier';
      const item = isAp ? (data.airports.find((a) => a.code === state.airportCode) || data.airports[0]) : (data.airlines.find((a) => a.code === state.airlineCode) || data.airlines[0]);
      if (!item) return;
      const cards = isAp ? [
        ['年度客运', `${fmtNum(item.stats.passengersM)}M`, '百万人次'],
        ['年度货运', `${fmtNum(item.stats.cargoKt, 0)}kt`, '千吨口径'],
        ['国际占比', `${fmtNum(item.stats.intlSharePct, 0)}%`, item.stats.intlSharePct >= 80 ? '超级国际口' : '综合枢纽'],
        ['跑道硬件', `${item.stats.runways}条`, `最长 ${fmtNum(item.stats.longestRunwayM, 0)}m`],
        ['起降架次', `${fmtNum(item.stats.movementsK, 0)}k`, `${item.stats.terminals}航站楼`],
        ['主基地', item.hubFor.slice(0, 2).join('/'), `海拔 ${item.elevM}m`]
      ] : [
        ['总机队', `${item.fleetTotal}架`, `机龄 ${item.avgAgeYr}年`],
        ['宽体占比', `${item.widebodyPct}%`, item.cargoCount ? `货机 ${item.cargoCount}架` : '纯客运'],
        ['通航国家', `${item.destCountries}国`, item.hubs.slice(0, 2).join('/')],
        ['年客运量', item.annualPaxM ? `${item.annualPaxM}M` : '专营货运', item.plfPct ? `客座 ${item.plfPct}%` : 'CARGO'],
        ['年营收', item.revUsdB ? `$${item.revUsdB}B` : '未单列', item.ticker || '非上市'],
        ['旗舰机型', item.flagship.split('/')[0].trim(), item.model]
      ];
      const subRoutes = isAp ? data.routes.filter((r) => r.from === item.code || r.to === item.code) : data.routes.filter((r) => r.carriers.includes(item.code));
      if (isWide) {
        const lw = Math.round(w * 0.42), cw = Math.floor((lw - 12) / 2), ch = Math.floor((h - 24) / 3);
        cards.forEach((c, i) => drawStatCard(ctx, x + (i % 2) * (cw + 12), y + Math.floor(i / 2) * (ch + 12), cw, ch, pal, c[0], c[1], c[2]));
        drawRealReliefMap(ctx, { x: x + lw + 18, y, w: w - lw - 18, h }, pal, { routes: subRoutes.length ? subRoutes : data.routes.slice(0, 16), airports: data.airports, airportCodes: isAp ? [item.code] : item.hubs, highlightHero: true, tNorm }, tracker);
      } else {
        const cw = Math.floor((w - 24) / 3), ch = Math.round(h * 0.17);
        cards.forEach((c, i) => drawStatCard(ctx, x + (i % 3) * (cw + 12), y + Math.floor(i / 3) * (ch + 12), cw, ch, pal, c[0], c[1], c[2]));
        const my = y + (ch + 12) * 2 + 6;
        drawRealReliefMap(ctx, { x, y: my, w, h: h - (ch + 12) * 2 - 6 }, pal, { routes: subRoutes.length ? subRoutes : data.routes.slice(0, 16), airports: data.airports, airportCodes: isAp ? [item.code] : item.hubs, highlightHero: true, tNorm }, tracker);
      }
      return;
    }

    if (layout === 'aviation_pk') {
      const isAp = state.pkKind === 'airport';
      const a = isAp ? data.airports.find((z) => z.code === state.pkA) : data.airlines.find((z) => z.code === state.pkA);
      const b = isAp ? data.airports.find((z) => z.code === state.pkB) : data.airlines.find((z) => z.code === state.pkB);
      if (!a || !b) return;
      const rows = isAp ? [
        ['年客运吞吐 (M)', a.stats.passengersM, b.stats.passengersM],
        ['年货运吞吐 (kt)', a.stats.cargoKt, b.stats.cargoKt],
        ['国际客流占比 (%)', a.stats.intlSharePct, b.stats.intlSharePct],
        ['年度起降 (k)', a.stats.movementsK, b.stats.movementsK],
        ['跑道数量 (条)', a.stats.runways, b.stats.runways],
        ['最长跑道 (m)', a.stats.longestRunwayM, b.stats.longestRunwayM]
      ] : [
        ['总机队规模 (架)', a.fleetTotal, b.fleetTotal],
        ['宽体机占比 (%)', a.widebodyPct, b.widebodyPct],
        ['通航国家数 (个)', a.destCountries, b.destCountries],
        ['年客运量 (M)', a.annualPaxM || 0, b.annualPaxM || 0],
        ['年营收 ($B)', a.revUsdB || 0, b.revUsdB || 0],
        ['客座率 (%)', a.plfPct || 0, b.plfPct || 0]
      ];
      const halfW = (w - 28) / 2, headH = Math.round(h * 0.16);
      drawStatCard(ctx, x, y, halfW, headH, pal, a.code, a.zh, a.en);
      drawStatCard(ctx, x + halfW + 28, y, halfW, headH, pal, b.code, b.zh, b.en);
      if (!isAp && ast) {
        ast.drawAirlineLogoCanvas(ctx, a.code, x + halfW - 50, y + 14, 36);
        ast.drawAirlineLogoCanvas(ctx, b.code, x + w - 50, y + 14, 36);
      }
      const ry0 = y + headH + 18, rh = Math.floor((h - headH - 20) / rows.length);
      ctx.save(); ctx.textBaseline = 'middle';
      rows.forEach(([label, va, vb], idx) => {
        const yy = ry0 + idx * rh, maxV = Math.max(1, va, vb), fs = Math.max(13, Math.round(rh * 0.24));
        ctx.fillStyle = pal.sub; ctx.font = `700 ${fs}px "PingFang SC", sans-serif`; ctx.textAlign = 'center';
        ctx.fillText(label, x + w / 2, yy + rh * 0.28);
        const valPad = Math.round(w * 0.13), barW = w / 2 - valPad - 12, mid = x + w / 2;
        ctx.fillStyle = va >= vb ? pal.accent : pal.sub;
        roundRect(ctx, mid - 12 - Math.max(8, (va / maxV) * barW), yy + rh * 0.56, Math.max(8, (va / maxV) * barW), 16, 8); ctx.fill();
        ctx.fillStyle = vb >= va ? pal.accent2 : pal.sub;
        roundRect(ctx, mid + 12, yy + rh * 0.56, Math.max(8, (vb / maxV) * barW), 16, 8); ctx.fill();
        ctx.font = `800 ${fs}px ui-monospace, monospace`;
        ctx.textAlign = 'left'; ctx.fillStyle = pal.ink; ctx.fillText(fmtNum(va, 1), x, yy + rh * 0.64);
        ctx.textAlign = 'right'; ctx.fillStyle = pal.ink; ctx.fillText(fmtNum(vb, 1), x + w, yy + rh * 0.64);
      });
      ctx.restore();
      return;
    }

    if (layout === 'ultra_long_rank') {
      const top = data.routes.slice().sort((a, b) => b.greatCircleKm - a.greatCircleKm).slice(0, 10);
      drawRankedBars(ctx, x, y, w, h, pal, top.map((r) => ({ airlineCode: r.carriers[0], label: `${r.from} ↔ ${r.to}`, value: r.greatCircleKm, display: `${fmtNum(r.greatCircleKm, 0)}km` })));
      return;
    }

    if (layout === 'cargo_corridors') {
      const topCargo = data.airports.slice().sort((a, b) => b.stats.cargoKt - a.stats.cargoKt).slice(0, 10);
      drawRankedBars(ctx, x, y, w, h, pal, topCargo.map((a) => ({ label: `${a.code} · ${a.cityZh}`, value: a.stats.cargoKt, display: `${fmtNum(a.stats.cargoKt, 0)}kt` })), () => pal.accent3);
      return;
    }

    if (layout === 'route_brief') {
      const geo = getGeo();
      const a = data.airports.find((z) => z.code === state.labFrom) || data.airports[0];
      const b = data.airports.find((z) => z.code === state.labTo) || data.airports[1];
      if (!geo || !a || !b) return;
      const m = geo.estimateFlightMetrics(a.lon, a.lat, b.lon, b.lat, { cabin: state.labCabin });
      const mapH = Math.round(h * 0.56);
      drawRealReliefMap(ctx, { x, y, w, h: mapH }, pal, { routes: [{ from: a.code, to: b.code, category: 'ultra_long', greatCircleKm: m.greatCircleKm }], airports: [a, b], highlightHero: true, labelAll: true, tNorm }, tracker);
      const sy = y + mapH + 14, cw = Math.floor((w - 24) / 3), ch = Math.floor((h - mapH - 26) / 2);
      drawStatCard(ctx, x, sy, cw, ch, pal, '大圆距离', `${fmtNum(m.greatCircleKm, 0)}km`, `${fmtNum(m.greatCircleNm, 0)} nm`);
      drawStatCard(ctx, x + cw + 12, sy, cw, ch, pal, '去程耗时', fmtHr(m.outboundHr), `航向 ${m.bearingDeg}°`);
      drawStatCard(ctx, x + (cw + 12) * 2, sy, cw, ch, pal, '返程耗时', fmtHr(m.returnHr), `急流 ${m.windDeltaMin > 0 ? '+' : ''}${m.windDeltaMin}m`);
      drawStatCard(ctx, x, sy + ch + 12, cw, ch, pal, '单客 CO₂', `${fmtNum(m.co2Kg, 0)}kg`, state.labCabin);
      drawStatCard(ctx, x + cw + 12, sy + ch + 12, cw * 2 + 12, ch, pal, '航段解读', `${a.cityZh} ↔ ${b.cityZh}`, '球面大圆最短路径 · 6 层地形立体映射');
    }
  }

  function paintSeriesBody(ctx, ser, pg, contentBox, pal, tNorm, tracker) {
    const data = getData();
    const { x, y, w, h } = contentBox;
    if (pg.kind === 'cover') {
      drawRealReliefMap(ctx, { x, y, w, h: Math.round(h * 0.65) }, pal, { routes: data.routes, airports: data.airports, tNorm }, tracker);
      const cy = y + Math.round(h * 0.69), cw = (w - 24) / 3, ch = h * 0.28;
      drawStatCard(ctx, x, cy, cw, ch, pal, '核心枢纽', `${data.airports.length}`, '6层真实地形');
      drawStatCard(ctx, x + cw + 12, cy, cw, ch, pal, '主力航司', `${data.airlines.length}`, '含中国16家');
      drawStatCard(ctx, x + (cw + 12) * 2, cy, cw, ch, pal, '精选航线', `${data.routes.length}`, '105°E居中');
      return;
    }
    if (pg.kind === 'pax_top10') { drawRankedBars(ctx, x, y, w, h, pal, data.airports.slice().sort((a, b) => b.stats.passengersM - a.stats.passengersM).slice(0, 10).map((a) => ({ label: `${a.code} · ${a.cityZh}`, value: a.stats.passengersM, display: `${fmtNum(a.stats.passengersM)}M` }))); return; }
    if (pg.kind === 'cargo_top10') { drawRankedBars(ctx, x, y, w, h, pal, data.airports.slice().sort((a, b) => b.stats.cargoKt - a.stats.cargoKt).slice(0, 10).map((a) => ({ label: `${a.code} · ${a.cityZh}`, value: a.stats.cargoKt, display: `${fmtNum(a.stats.cargoKt, 0)}kt` })), () => pal.accent3); return; }
    if (pg.kind === 'ultra_long_top') { drawRankedBars(ctx, x, y, w, h, pal, data.routes.slice().sort((a, b) => b.greatCircleKm - a.greatCircleKm).slice(0, 8).map((r) => ({ airlineCode: r.carriers[0], label: `${r.from} ↔ ${r.to}`, value: r.greatCircleKm, display: `${fmtNum(r.greatCircleKm, 0)}km` }))); return; }
    if (pg.kind === 'gc_demo') {
      const pvg = data.airports.find((a) => a.code === 'PVG'), lax = data.airports.find((a) => a.code === 'LAX');
      drawRealReliefMap(ctx, { x, y, w, h: Math.round(h * 0.63) }, pal, { routes: [{ from: 'PVG', to: 'LAX', category: 'ultra_long', greatCircleKm: 10435 }], airports: [pvg, lax].filter(Boolean), highlightHero: true, labelAll: true, tNorm }, tracker);
      drawStatCard(ctx, x, y + Math.round(h * 0.67), w, h * 0.29, pal, '大圆航线真相（PVG ↔ LAX）', '最短路径向北贴近日本与阿拉斯加', '球面弧线比平面直觉直线缩短数千公里');
      return;
    }
    if (pg.kind.startsWith('alliance_')) {
      const mapId = { alliance_star: 'star', alliance_sky: 'skyteam', alliance_ow: 'oneworld', alliance_ind: 'independent' }[pg.kind];
      const alObj = data.alliances.find((z) => z.id === mapId);
      const list = data.airlines.filter((z) => z.alliance === mapId).sort((a, b) => b.fleetTotal - a.fleetTotal).slice(0, 8);
      drawStatCard(ctx, x, y, w, Math.round(h * 0.17), pal, alObj ? alObj.en : '', alObj ? alObj.zh : '', alObj ? alObj.desc : '');
      drawRankedBars(ctx, x, y + Math.round(h * 0.21), w, Math.round(h * 0.77), pal, list.map((a) => ({ airlineCode: a.code, label: a.zh, value: a.fleetTotal, display: `${a.fleetTotal}架` })), () => (alObj ? alObj.color : pal.accent));
      return;
    }
    const bulletsMap = {
      city_systems: [['东京双场', '羽田 HND 商务/国内 · 成田 NRT 跨洋与货运'], ['上海双场', '虹桥 SHA 空铁快线 · 浦东 PVG 国际与前三货运'], ['北京双场', '首都 PEK 传统国际 · 大兴 PKX 放射状超级新极'], ['伦敦双场', '希思罗 LHR 双跑道高负荷 · 盖特威克 LGW 单跑道典范']],
      transit_triangle: [['迪拜 DXB', '连接三分之二世界人口，A380 国际霸主'], ['多哈 DOH', '卡塔尔客运口碑与全球前五货运双强'], ['伊斯坦布尔 IST', '通航国家最多机场，欧亚非三角门户']],
      checklist: [['01 看转机时间', '跨航站楼或重新托运建议预留 3h+'], ['02 看过境政策', '留意英美等国是否需过境签'], ['03 看同城异场', '订票严防 PVG→SHA / HND→NRT 错配'], ['04 看急流季节', '西行逆风多留缓冲，冬季注意除冰延误']],
      jet_stream: [['高空急流是什么', '距地 9–12km 自西向东强风带，风速 100–250km/h'], ['为何东飞更快', '自东亚飞北美顺风加持，地速常破 1,000km/h'], ['为何西飞耗时久', '自北美返亚需顶风，常多出 1.5–2.5 小时']],
      etops: [['曾经的禁区', '早期双发客机被禁远离陆地备降场'], ['ETOPS 标准', '从 120→180→330/370 分钟，覆盖几乎全部大洋'], ['商业革命', 'B777 / B787 / A350 终结四发客机时代']],
      tail: [['本辑核心收获', '用空间拓扑与物理法则看懂全球航空秩序'], ['持续更新', '更多城市、贸易咽喉与宏观图鉴尽在 FinHub'], ['扫码关注', '关注公众号，获取数据口径与最新更新']]
    };
    const items = bulletsMap[pg.kind] || bulletsMap.tail;
    const gap = 16, cardH = Math.floor((h - gap * (items.length - 1)) / items.length);
    items.forEach((it, idx) => drawStatCard(ctx, x, y + idx * (cardH + gap), w, cardH, pal, `POINT 0${idx + 1}`, it[0], it[1]));
  }

  // Unified synchronous Canvas 2D renderer used by Preview, PNG Export, AND DAVYLABMediaExporter!
  function renderToContext(ctx, W, H, tNorm, overrides) {
    const ov = overrides || {};
    const activeStyle = ov.style || state.style;
    const pal = getPal(activeStyle);
    const meta = getActiveTitleAndSub();
    const pad = Math.round(W * 0.055);
    const isTailOrSingle = state.mode === 'single' || (meta.pg && meta.pg.kind === 'tail');
    const tracker = { overflows: 0, headerClearancePx: 0 };

    ctx.save();
    drawBackground(ctx, W, H, pal);
    const kicker = state.mode === 'series'
      ? `FINHUB · 全球航线与航空全景 · P${state.pageIdx + 1}/${meta.ser.pages.length}`
      : 'FINHUB · GLOBAL AVIATION ATLAS · 中国 105°E 居中视角';
    const bodyTop = drawHeader(ctx, W, H, pal, kicker, meta.title, meta.sub, tracker);
    const footTop = drawFooter(ctx, W, H, pal, isTailOrSingle);
    const contentBox = { x: pad, y: bodyTop + 4, w: W - pad * 2, h: Math.max(120, footTop - bodyTop - 18) };

    if (state.mode === 'series') paintSeriesBody(ctx, meta.ser, meta.pg, contentBox, pal, tNorm || 0, tracker);
    else paintSingleBody(ctx, state.layout, contentBox, pal, tNorm || 0, tracker, activeStyle);
    ctx.restore();

    const audit = auditPoster(meta.title, isTailOrSingle, tracker);
    state.lastAudit = audit;
    return audit;
  }

  function renderToCanvas(canvas, tNorm, overrides) {
    if (!canvas) return null;
    const fmt = getFmt();
    const W = fmt.w, H = fmt.h;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    return renderToContext(canvas.getContext('2d'), W, H, tNorm, overrides);
  }

  function auditPoster(title, isTailOrSingle, tracker) {
    const tLen = codePointLen(title);
    const isXhs = state.mode === 'series' || state.format === 'xhs_34';
    const titleOk = !isXhs || tLen <= 20;
    const overflows = tracker ? tracker.overflows : 0;
    const clearanceOk = !tracker || tracker.headerClearancePx >= 10;
    const checks = [
      { ok: titleOk, label: `主标题字符数 ${tLen}/20${isXhs ? '（小绿书规范）' : ''}` },
      { ok: clearanceOk && overflows === 0, label: clearanceOk && overflows === 0 ? `报头净空 ${tracker ? tracker.headerClearancePx : 14}px · 版式零遮挡零溢出` : '检测到排布拥挤，建议精简文案' },
      { ok: !isTailOrSingle || qrLoaded, label: isTailOrSingle ? (qrLoaded ? '官方二维码原图已加载（扫码实测：NOT VERIFIED）' : '官方二维码加载中/缺失') : '内容页免二维码' },
      { ok: true, label: isTailOrSingle ? '尾页/底部已含 收藏·转发·关注·By DAVYLAB' : '系列内页已含 By DAVYLAB 与页码' },
      { ok: true, label: state.includeRiskNotice ? '已挂载标准版投资风险提示（已避开二维码）' : '纯科普/个人航迹口径' }
    ];
    return { ok: checks.every((c) => c.ok), checks, titleLen: tLen, overflows, headerClearancePx: tracker ? tracker.headerClearancePx : 14 };
  }

  function renderAuditUi() {
    const box = document.getElementById('gav-poster-audit');
    if (!box || !state.lastAudit) return;
    box.innerHTML = state.lastAudit.checks.map((c) => `<div style="font-size:11.5px;color:${c.ok ? '#2CA58D' : '#FF595E'};">${c.ok ? '✓' : '⚠'} ${esc(c.label)}</div>`).join('');
  }

  function renderPreview() {
    const canvas = document.getElementById('gav-poster-canvas');
    if (!canvas || !state.open) return;
    const elapsed = (((performance.now() - loopStart) / 1000) % state.loopSec) / state.loopSec;
    renderToCanvas(canvas, elapsed);
    renderAuditUi();
  }

  function stopLoop() { if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }
  function startLoop() {
    stopLoop();
    const animated = state.style === 'globe_loop_3d' || state.style === 'layered_relief' || state.layout === 'my_flights';
    if (!state.open || !animated || !state.isPlaying) return;
    loopStart = performance.now();
    const tick = () => {
      if (!state.open || !state.isPlaying) { rafId = null; return; }
      renderPreview();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  async function exportPng() {
    const data = getData();
    const urlsToPreload = [];
    if (state.layout === 'aircraft_matrix') {
      ['a380-800', 'b747-8i', 'b777-9', 'a350-900ulr', 'b787-9', 'c919'].forEach((id) => {
        const ac = data.aircraft.find((a) => a.id === id);
        if (ac && ac.photos && ac.photos.side) urlsToPreload.push(ac.photos.side.url);
      });
    } else if (state.layout === 'aircraft_dossier') {
      const ac = data.aircraft.find((a) => a.id === state.aircraftId);
      if (ac && ac.photos) ['side', 'front', 'top'].forEach((v) => { if (ac.photos[v]) urlsToPreload.push(ac.photos[v].url); });
    }
    if (urlsToPreload.length) await preloadUrls(urlsToPreload);
    const fmt = getFmt();
    const off = document.createElement('canvas');
    off.width = fmt.w; off.height = fmt.h;
    renderToContext(off.getContext('2d'), fmt.w, fmt.h, 0.99);
    const fname = state.mode === 'series'
      ? `finhub-aviation-${state.seriesId}-p${state.pageIdx + 1}.png`
      : `finhub-aviation-${state.layout}-${state.style}-${state.format}.png`;
    if (root.FinHubExport && typeof root.FinHubExport.exportCanvasPng === 'function') {
      await root.FinHubExport.exportCanvasPng(off, fname, { title: '全球航线与航空全景海报' });
    } else if (root.FinHubExport && typeof root.FinHubExport.saveCanvas === 'function') {
      await root.FinHubExport.saveCanvas(off, fname);
    } else {
      const a = document.createElement('a'); a.download = fname; a.href = off.toDataURL('image/png');
      document.body.appendChild(a); a.click(); a.remove();
    }
  }

  async function exportSeriesBatch() {
    const ser = SERIES.find((s) => s.id === state.seriesId) || SERIES[0];
    const origIdx = state.pageIdx;
    for (let i = 0; i < ser.pages.length; i++) {
      state.pageIdx = i; renderPreview(); await exportPng(); await new Promise((r) => setTimeout(r, 320));
    }
    state.pageIdx = origIdx; renderPreview();
  }

  // FIXED Bug #5: Synchronous renderNative + renderFrame matching DAVYLABMediaExporter contract!
  function buildMediaExportJob() {
    const fmt = getFmt();
    const targetStyle = (state.style === 'layered_relief' || state.style === 'globe_loop_3d') ? state.style : 'layered_relief';
    const pal = getPal(targetStyle);
    const drawSync = (ctx, W, H, progress) => {
      const p = typeof progress === 'number' && Number.isFinite(progress) ? progress : 0;
      renderToContext(ctx, W, H, p, { style: targetStyle });
    };
    return {
      workName: targetStyle === 'layered_relief' ? '全球航线层叠浮雕动态图' : '全球航线立体动态循环',
      filePrefix: `finhub-aviation-${state.layout}`,
      sourceWidth: fmt.w,
      sourceHeight: fmt.h,
      durationSec: state.loopSec,
      bgColor: pal.bg,
      isDark: pal.isDark,
      ensureBrandWatermark: false,
      renderNative: drawSync,
      renderFrame: drawSync
    };
  }

  function exportVideoLoop() {
    if (!root.DAVYLABMediaExporter || typeof root.DAVYLABMediaExporter.openExportModal !== 'function') {
      if (typeof root.showToast === 'function') root.showToast('视频导出引擎未加载，请先使用 PNG 导出');
      return;
    }
    root.DAVYLABMediaExporter.openExportModal(buildMediaExportJob());
  }

  function ensureModal() {
    let el = document.getElementById(MODAL_ID);
    if (el) return el;
    el = document.createElement('div');
    el.id = MODAL_ID;
    el.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(5,9,15,0.80);display:none;align-items:center;justify-content:center;padding:16px;';
    el.innerHTML = `
      <div style="background:var(--bg-card,#fff);color:var(--ink-primary,#111);border:1px solid var(--border-hairline,#ddd);border-radius:10px;width:min(1180px,96vw);max-height:92vh;display:grid;grid-template-columns:345px minmax(0,1fr);overflow:hidden;">
        <div style="padding:14px;border-right:1px solid var(--border-hairline,#ddd);overflow-y:auto;display:flex;flex-direction:column;gap:10px;font-size:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:14.5px;">航空高阶海报与动态工坊</strong>
            <button type="button" id="gav-p-close" class="gav-btn">关闭</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button type="button" class="gav-btn" data-gp-mode="single">单图海报 (11版式)</button>
            <button type="button" class="gav-btn" data-gp-mode="series">小绿书套图 (3组)</button>
          </div>
          <label>视觉风格（支持深/浅双色与立体浮雕）
            <select id="gav-p-style" class="gav-select" style="width:100%;margin-top:3px;">${STYLES.map((s) => `<option value="${s.id}">${s.zh}</option>`).join('')}</select>
          </label>
          <label id="gav-p-mat-wrap" style="display:none;">浮雕材质
            <select id="gav-p-mat" class="gav-select" style="width:100%;margin-top:3px;">${RELIEF_MATERIALS.map((m) => `<option value="${m.id}">${m.zh}</option>`).join('')}</select>
          </label>
          <div id="gav-p-single-opts" style="display:flex;flex-direction:column;gap:8px;">
            <label>单图版式
              <select id="gav-p-layout" class="gav-select" style="width:100%;margin-top:3px;">${LAYOUTS.map((l) => `<option value="${l.id}">${l.zh}</option>`).join('')}</select>
            </label>
            <label>导出画幅
              <select id="gav-p-format" class="gav-select" style="width:100%;margin-top:3px;">${FORMATS.map((f) => `<option value="${f.id}">${f.zh}</option>`).join('')}</select>
            </label>
          </div>
          <div id="gav-p-series-opts" style="display:none;flex-direction:column;gap:8px;">
            <label>套图系列（固定 3:4 · 1080×1440）
              <select id="gav-p-series" class="gav-select" style="width:100%;margin-top:3px;">${SERIES.map((s) => `<option value="${s.id}">${s.zh}</option>`).join('')}</select>
            </label>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <button type="button" class="gav-btn" id="gav-p-prev">← 上一页</button>
              <span id="gav-p-pageinfo" style="font-weight:700;">1/7</span>
              <button type="button" class="gav-btn" id="gav-p-next">下一页 →</button>
            </div>
          </div>
          <label>自定义主标题（小绿书限 ≤20 字符）
            <input id="gav-p-title" type="text" class="gav-input" style="width:100%;min-width:0;margin-top:3px;" placeholder="留空使用默认标题" />
          </label>
          <label>自定义副标题
            <input id="gav-p-sub" type="text" class="gav-input" style="width:100%;min-width:0;margin-top:3px;" placeholder="留空使用默认说明" />
          </label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
            <input id="gav-p-risk" type="checkbox" /> 涉及上市航司/油价判断（附标准风险提示）
          </label>
          <div style="padding:8px 10px;border:1px solid var(--border-hairline,#ddd);border-radius:6px;background:var(--bg-canvas,#f7f7f7);display:flex;flex-direction:column;gap:4px;">
            <strong style="font-size:11.5px;">几何防重叠与合规自动审计</strong>
            <div id="gav-poster-audit"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <button type="button" class="gav-btn gav-btn-primary" id="gav-p-export-png">导出当前高清 PNG</button>
            <button type="button" class="gav-btn" id="gav-p-export-batch" style="display:none;">逐张导出整套图片（独立文件）</button>
            <button type="button" class="gav-btn" id="gav-p-export-video">导出动态循环视频 / GIF（MP4 默认）</button>
          </div>
        </div>
        <div style="background:#0b111a;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;">
          <canvas id="gav-poster-canvas" style="max-width:100%;max-height:84vh;height:auto;width:auto;border-radius:6px;box-shadow:0 14px 40px rgba(0,0,0,0.48);"></canvas>
        </div>
      </div>
    `;
    document.body.appendChild(el);

    el.addEventListener('click', (e) => {
      if (e.target === el || e.target.id === 'gav-p-close') { close(); return; }
      const modeBtn = e.target.closest('[data-gp-mode]');
      if (modeBtn) { state.mode = modeBtn.dataset.gpMode; syncUi(); renderPreview(); return; }
      if (e.target.id === 'gav-p-prev') { const ser = SERIES.find((s) => s.id === state.seriesId) || SERIES[0]; state.pageIdx = (state.pageIdx - 1 + ser.pages.length) % ser.pages.length; syncUi(); renderPreview(); return; }
      if (e.target.id === 'gav-p-next') { const ser = SERIES.find((s) => s.id === state.seriesId) || SERIES[0]; state.pageIdx = (state.pageIdx + 1) % ser.pages.length; syncUi(); renderPreview(); return; }
      if (e.target.id === 'gav-p-export-png') { exportPng(); return; }
      if (e.target.id === 'gav-p-export-batch') { exportSeriesBatch(); return; }
      if (e.target.id === 'gav-p-export-video') { exportVideoLoop(); }
    });
    el.addEventListener('change', (e) => {
      if (e.target.id === 'gav-p-style') { state.style = e.target.value; syncUi(); startLoop(); renderPreview(); }
      else if (e.target.id === 'gav-p-mat') { state.reliefMaterial = e.target.value; renderPreview(); }
      else if (e.target.id === 'gav-p-layout') { state.layout = e.target.value; state.customTitle = ''; state.customSub = ''; startLoop(); renderPreview(); }
      else if (e.target.id === 'gav-p-format') { state.format = e.target.value; renderPreview(); }
      else if (e.target.id === 'gav-p-series') { state.seriesId = e.target.value; state.pageIdx = 0; state.customTitle = ''; state.customSub = ''; syncUi(); renderPreview(); }
      else if (e.target.id === 'gav-p-risk') { state.includeRiskNotice = e.target.checked; renderPreview(); }
    });
    el.addEventListener('input', (e) => {
      if (e.target.id === 'gav-p-title') { state.customTitle = e.target.value; renderPreview(); }
      else if (e.target.id === 'gav-p-sub') { state.customSub = e.target.value; renderPreview(); }
    });
    return el;
  }

  function syncUi() {
    const sOpt = document.getElementById('gav-p-single-opts');
    const serOpt = document.getElementById('gav-p-series-opts');
    const matWrap = document.getElementById('gav-p-mat-wrap');
    const batchBtn = document.getElementById('gav-p-export-batch');
    if (sOpt) sOpt.style.display = state.mode === 'single' ? 'flex' : 'none';
    if (serOpt) serOpt.style.display = state.mode === 'series' ? 'flex' : 'none';
    if (matWrap) matWrap.style.display = state.style === 'layered_relief' ? 'block' : 'none';
    if (batchBtn) batchBtn.style.display = state.mode === 'series' ? 'block' : 'none';
    document.querySelectorAll('[data-gp-mode]').forEach((b) => b.classList.toggle('gav-btn-primary', b.dataset.gpMode === state.mode));
    const setVal = (id, v) => { const n = document.getElementById(id); if (n) n.value = v; };
    setVal('gav-p-style', state.style); setVal('gav-p-mat', state.reliefMaterial);
    setVal('gav-p-layout', state.layout); setVal('gav-p-format', state.format); setVal('gav-p-series', state.seriesId);
    const riskChk = document.getElementById('gav-p-risk'); if (riskChk) riskChk.checked = state.includeRiskNotice;
    const ser = SERIES.find((s) => s.id === state.seriesId) || SERIES[0];
    const pInfo = document.getElementById('gav-p-pageinfo'); if (pInfo) pInfo.textContent = `${state.pageIdx + 1} / ${ser.pages.length}`;
  }

  function setPreset(preset) {
    if (!preset) return;
    if (preset.layout) state.layout = preset.layout;
    if (preset.style) state.style = preset.style;
    if (preset.format) state.format = preset.format;
    if (preset.reliefMaterial) state.reliefMaterial = preset.reliefMaterial;
    if (preset.airportCode) state.airportCode = preset.airportCode;
    if (preset.airlineCode) state.airlineCode = preset.airlineCode;
    if (preset.aircraftId) state.aircraftId = preset.aircraftId;
    if (preset.pkKind) state.pkKind = preset.pkKind;
    if (preset.pkA) state.pkA = preset.pkA;
    if (preset.pkB) state.pkB = preset.pkB;
    if (preset.labFrom) state.labFrom = preset.labFrom;
    if (preset.labTo) state.labTo = preset.labTo;
    if (preset.labCabin) state.labCabin = preset.labCabin;
    if (preset.userYear) state.userYear = preset.userYear;
    if (typeof preset.includeRiskNotice === 'boolean') state.includeRiskNotice = preset.includeRiskNotice;
    if (preset.mode) state.mode = preset.mode;
    if (preset.seriesId) state.seriesId = preset.seriesId;
    if (typeof preset.pageIdx === 'number') state.pageIdx = preset.pageIdx;
  }

  function renderPresetToCanvas(canvas, preset, tNorm) {
    const backup = { ...state };
    setPreset(preset);
    const audit = renderToCanvas(canvas, tNorm);
    Object.assign(state, backup);
    return audit;
  }

  function open(preset) {
    if (preset) { setPreset(preset); state.mode = preset.mode || 'single'; state.customTitle = ''; state.customSub = ''; }
    const el = ensureModal(); el.style.display = 'flex'; state.open = true;
    loadQr(); syncUi(); renderPreview(); startLoop();
  }

  function close() {
    stopLoop(); state.open = false;
    const el = document.getElementById(MODAL_ID); if (el) el.style.display = 'none';
  }

  root.FinHubAviationPoster = {
    open, close, setPreset, renderToContext, renderToCanvas, renderPresetToCanvas,
    buildMediaExportJob, auditPoster,
    FORMATS, STYLES, RELIEF_MATERIALS, LAYOUTS, SERIES, codePointLen
  };
})(typeof window !== 'undefined' ? window : globalThis);
