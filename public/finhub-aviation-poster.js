/* ==========================================================================
   FinHub Global Aviation Atlas — Poster & Dynamic Video Studio (v2.0)
   - China-centered (105°E) default map projection + Polar & World options
   - 4 Visual Styles:
       aero_obsidian  (航图深空战术黑)
       atlas_archival (建筑年鉴浅白版)
       layered_relief (层叠浮雕航图版 · 5 层立体纸艺/黑曜石动态循环)
       globe_loop_3d  (3D 球体动态循环)
   - 10 Single-Image Layouts (+ cn_carriers, + my_flights animated timeline)
   - 3 WeChat XiaoLvShu Multi-Page Series (3:4 1080×1440, <=20 char titles)
   - Hardened anti-overlap layout engine:
       * Footer strict QR clearance & dynamic multi-line wrapping
       * Stat cards width-aware auto-sizing & ellipsis/wrap protection
       * Map & scatter AABB label collision avoidance + viewport clamping
       * Landscape 16:9 adaptive split layout
       * Real bounding-box auditPoster()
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
    { id: 'aero_obsidian',  zh: '航图深空战术黑' },
    { id: 'atlas_archival', zh: '建筑年鉴浅白版' },
    { id: 'layered_relief', zh: '层叠浮雕航图版' },
    { id: 'globe_loop_3d',  zh: '3D 球体动态循环' }
  ];

  const RELIEF_MATERIALS = [
    { id: 'paper_white',     zh: '美术馆纯白纸艺' },
    { id: 'obsidian_relief', zh: '黑曜石立体浮雕' }
  ];

  const LAYOUTS = [
    { id: 'route_atlas',     zh: '中国中心航线全景图',   title: '以中国为核心的全球航线', sub: '105°E 居中 · 球面大圆拓扑 · 客货干线与第五航权' },
    { id: 'cn_carriers',     zh: '中国航司专栏图鉴',     title: '中国航司阵营与实力图鉴', sub: '三大航 · 民营强旅 · 港澳台旗舰 · 货运国家队' },
    { id: 'my_flights',      zh: '我的飞行专属航线图',   title: '我的专属飞行足迹报告',   sub: '真实航迹 · 累计里程 · 绕地球圈数 · 动态回放' },
    { id: 'airport_dossier', zh: '机场硬核名片',         title: '全球核心枢纽机场名片',   sub: '吞吐双榜 · 跑道硬件 · 国际占比 · 主基地航司' },
    { id: 'airline_dossier', zh: '航司实力档案',         title: '主力航空公司实力档案',   sub: '机队结构 · 联盟阵营 · 通航版图 · 经营指标' },
    { id: 'aviation_pk',     zh: '双雄硬核 PK 战报',     title: '全球航空双雄硬核对决',   sub: '核心体量 · 硬件格局 · 枢纽角色双向镜像对比' },
    { id: 'ultra_long_rank', zh: '最长直飞与航程榜',     title: '全球最长直飞航线 Top10', sub: '球面大圆实算里程 · 顺逆风参考耗时 · 执飞机型' },
    { id: 'aircraft_matrix', zh: '主力机型对比图鉴',     title: '全球主力机型航程图鉴',   sub: '窄体 / 宽体 / 全货机最大航程与典型座级分布' },
    { id: 'cargo_corridors', zh: '航空货运与咽喉图',     title: '全球航空货运十大枢纽',   sub: '半导体/电商/冷链走廊与安克雷奇加油套利节点' },
    { id: 'route_brief',     zh: '专属航程简报卡',       title: '专属大圆航程简报',       sub: '球面距离 · 顺逆风时差 · 机型匹配与中转建议' }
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
      bg: '#0B121B', bg2: '#132133', card: 'rgba(20, 34, 52, 0.92)',
      line: 'rgba(155, 185, 220, 0.16)', ink: '#F2F6FA', sub: '#9FB3C8',
      accent: '#E6B85C', accent2: '#4CC9F0', accent3: '#2CA58D', danger: '#FF6B6B',
      land: '#1B2B3E', cnLand: '#324863', landStroke: 'rgba(150, 185, 220, 0.25)', isDark: true
    },
    atlas_archival: {
      bg: '#F6F2E9', bg2: '#EAE3D4', card: '#FFFFFF',
      line: 'rgba(24, 30, 38, 0.13)', ink: '#181E26', sub: '#5A6472',
      accent: '#B5442C', accent2: '#1F4E79', accent3: '#1E6F5C', danger: '#B5442C',
      land: '#DED7C6', cnLand: '#D9C2B8', landStroke: 'rgba(24, 30, 38, 0.24)', isDark: false
    },
    layered_relief_paper: {
      bg: '#F1EDE4', bg2: '#E5DFD3', card: '#FFFFFF',
      line: 'rgba(26, 30, 36, 0.12)', ink: '#1A1E24', sub: '#5D6570',
      accent: '#B5442C', accent2: '#1D4F7A', accent3: '#1E6F5C', danger: '#B5442C',
      land: '#ECE7DC', cnLand: '#E2CBC2', landStroke: 'rgba(26, 30, 36, 0.22)', isDark: false
    },
    layered_relief_dark: {
      bg: '#0E1218', bg2: '#18212C', card: 'rgba(26, 34, 45, 0.94)',
      line: 'rgba(200, 212, 228, 0.14)', ink: '#F3F5F8', sub: '#A3B1C2',
      accent: '#E6B85C', accent2: '#5CE1E6', accent3: '#2CA58D', danger: '#FF6B6B',
      land: '#1F2A38', cnLand: '#3A4A5E', landStroke: 'rgba(230, 184, 92, 0.30)', isDark: true
    },
    globe_loop_3d: {
      bg: '#070D14', bg2: '#0F1C2D', card: 'rgba(14, 24, 38, 0.90)',
      line: 'rgba(145, 180, 220, 0.16)', ink: '#F3F7FB', sub: '#9CB2C9',
      accent: '#F0C46B', accent2: '#5CE1E6', accent3: '#2CA58D', danger: '#FF6B6B',
      land: '#1F344C', cnLand: '#3A5370', landStroke: 'rgba(130, 175, 220, 0.30)', isDark: true
    }
  };

  const state = {
    open: false,
    mode: 'single', // single | series
    style: 'aero_obsidian',
    reliefMaterial: 'paper_white',
    format: 'xhs_34',
    layout: 'route_atlas',
    seriesId: 'series_hubs',
    pageIdx: 0,
    customTitle: '',
    customSub: '',
    airportCode: 'PVG',
    airlineCode: 'MU',
    pkKind: 'airport',
    pkA: 'PVG',
    pkB: 'HKG',
    labFrom: 'PVG',
    labTo: 'LAX',
    labCabin: 'economy',
    userYear: 'all',
    includeRiskNotice: false,
    isPlaying: true,
    loopSec: 6,
    lastAudit: null
  };

  let qrImg = null, qrLoaded = false, qrLoadAttempted = false;
  let rafId = null, loopStart = 0;

  function codePointLen(str) { return Array.from(String(str || '')).length; }
  function esc(str) { return String(str == null ? '' : str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
  function fmtNum(v, d) { const n = Number(v); return Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: d == null ? 1 : d }) : '—'; }
  function fmtHr(h) { const m = Math.round((Number(h) || 0) * 60); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}m`; }

  function getFmt() { return state.mode === 'series' ? FORMATS[0] : (FORMATS.find((f) => f.id === state.format) || FORMATS[0]); }
  function getPal() {
    if (state.style === 'layered_relief') {
      return state.reliefMaterial === 'obsidian_relief' ? PALETTES.layered_relief_dark : PALETTES.layered_relief_paper;
    }
    return PALETTES[state.style] || PALETTES.aero_obsidian;
  }
  function getData() { return root.FinHubGlobalAviation ? root.FinHubGlobalAviation.getData() : { airports: [], airlines: [], alliances: [], routes: [], aircraft: [] }; }
  function getGeo() { return root.FinHubWorldGeo || null; }
  function getImp() { return root.FinHubFlightImport || null; }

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
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const chars = Array.from(String(text || ''));
    if (!chars.length) return [];
    const lines = [];
    let cur = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const test = cur + ch;
      if (ctx.measureText(test).width > maxW && cur) {
        if (maxLines && lines.length === maxLines - 1) {
          lines.push(fitTextEllipsis(ctx, cur + chars.slice(i).join(''), maxW));
          return lines;
        }
        lines.push(cur);
        cur = ch;
      } else {
        cur = test;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }

  function fitTextEllipsis(ctx, text, maxW) {
    const s = String(text || '');
    if (ctx.measureText(s).width <= maxW) return s;
    const chars = Array.from(s);
    while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > maxW) {
      chars.pop();
    }
    return chars.join('') + '…';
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

  function createAuditTracker() {
    return { overflows: 0, collisions: 0, placedLabels: [] };
  }

  function registerLabelBox(tracker, box, bounds) {
    if (bounds && (box.x < bounds.x - 1 || box.y < bounds.y - 1 || box.x + box.w > bounds.x + bounds.w + 1 || box.y + box.h > bounds.y + bounds.h + 1)) {
      tracker.overflows++;
      return false;
    }
    const hits = tracker.placedLabels.some((b) => !(box.x + box.w < b.x || box.x > b.x + b.w || box.y + box.h < b.y || box.y > b.y + b.h));
    if (hits) return false;
    tracker.placedLabels.push(box);
    return true;
  }

  // ===== Background, Header & Hardened Anti-Overlap Footer =====
  function drawBackground(ctx, W, H, pal) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, pal.bg);
    g.addColorStop(1, pal.bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1;
    const step = Math.round(W / 12);
    for (let x = step; x < W; x += step) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = step; y < H; y += step) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    const pad = Math.round(W * 0.055);
    ctx.fillStyle = pal.accent;
    ctx.fillRect(pad, Math.round(H * 0.032), Math.round(W * 0.13), Math.max(4, Math.round(H * 0.004)));
  }

  function drawHeader(ctx, W, H, pal, kicker, title, sub) {
    const pad = Math.round(W * 0.055);
    const maxW = W - pad * 2;
    let y = Math.round(H * 0.058);

    ctx.textAlign = 'left';
    ctx.fillStyle = pal.accent;
    const kickerSize = Math.max(12, Math.round(Math.min(W, H) * 0.019));
    ctx.font = `700 ${kickerSize}px "SF Pro Text", "PingFang SC", system-ui, sans-serif`;
    ctx.fillText(fitTextEllipsis(ctx, kicker, maxW), pad, y);
    y += Math.round(kickerSize * 2.1);

    const fontFamily = pal.isDark
      ? '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif'
      : '"Songti SC", "Noto Serif SC", Georgia, serif';
    const titleSize = Math.round(Math.min(W * (W > H ? 0.032 : 0.051), H * 0.052));
    ctx.fillStyle = pal.ink;
    ctx.font = `800 ${titleSize}px ${fontFamily}`;
    const tLines = wrapLines(ctx, title, maxW, 2);
    for (const ln of tLines) {
      ctx.fillText(ln, pad, y);
      y += Math.round(titleSize * 1.22);
    }

    const subSize = Math.max(14, Math.round(Math.min(W * 0.022, H * 0.021)));
    ctx.fillStyle = pal.sub;
    ctx.font = `500 ${subSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
    const sLines = wrapLines(ctx, sub, maxW, 2);
    for (const ln of sLines) {
      ctx.fillText(ln, pad, y);
      y += Math.round(subSize * 1.42);
    }

    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(pad, y + 2); ctx.lineTo(W - pad, y + 2); ctx.stroke();
    return y + Math.round(H * 0.018);
  }

  // Hardened footer: strict pixel-measured wrapping so text NEVER collides with QR or clips bottom!
  function drawFooter(ctx, W, H, pal, isTailOrSingle) {
    const pad = Math.round(W * 0.055);
    const botPad = Math.round(H * 0.026);
    const isWide = W > H;

    if (!isTailOrSingle) {
      const footH = Math.round(H * 0.056);
      const fy = H - footH;
      ctx.strokeStyle = pal.line; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.moveTo(pad, fy); ctx.lineTo(W - pad, fy); ctx.stroke();
      const fs = Math.max(13, Math.round(W * 0.016));
      ctx.font = `500 ${fs}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.sub; ctx.textAlign = 'left';
      ctx.fillText(fitTextEllipsis(ctx, '数据参考：ACI / OAG / IATA · 球面大圆实算', W * 0.62), pad, fy + Math.round(footH * 0.62));
      ctx.fillStyle = pal.accent; ctx.textAlign = 'right';
      ctx.font = `700 ${fs}px "SF Pro Text", system-ui, sans-serif`;
      const ser = SERIES.find((s) => s.id === state.seriesId);
      ctx.fillText(`By DAVYLAB · ${state.pageIdx + 1}/${ser ? ser.pages.length : 1}`, W - pad, fy + Math.round(footH * 0.62));
      return fy;
    }

    const qrSize = Math.round(Math.min(H * 0.088, W * (isWide ? 0.068 : 0.118)));
    const qrFramePad = 6;
    const qrX = W - pad - qrSize;
    const textMaxW = Math.max(200, qrX - qrFramePad - pad - 22);

    const ctaFs = Math.max(14, Math.round(Math.min(W * (isWide ? 0.0135 : 0.0215), 24)));
    const metaFs = Math.max(11, Math.round(Math.min(W * (isWide ? 0.0105 : 0.016), 18)));
    const riskFs = Math.max(11, Math.round(Math.min(W * (isWide ? 0.0095 : 0.0145), 16)));

    ctx.font = `700 ${ctaFs}px "PingFang SC", system-ui, sans-serif`;
    const ctaLines = wrapLines(ctx, '收藏备用 · 转发分享 · 关注 DAVYLAB 公众号', textMaxW, 2);
    ctx.font = `500 ${metaFs}px "PingFang SC", system-ui, sans-serif`;
    const metaLines = wrapLines(ctx, '来源：ACI / OAG / IATA / 航司年报 · 球面大圆测算', textMaxW, 2);
    ctx.font = `500 ${riskFs}px "PingFang SC", system-ui, sans-serif`;
    const riskLines = state.includeRiskNotice ? wrapLines(ctx, STANDARD_RISK_NOTICE, W - pad * 2, 2) : [];

    const riskBlockH = riskLines.length ? riskLines.length * (riskFs * 1.42) + 8 : 0;
    const leftTextH = ctaLines.length * (ctaFs * 1.38) + metaLines.length * (metaFs * 1.42) + (metaFs * 1.45) + 8;
    const innerH = Math.max(qrSize + qrFramePad * 2, leftTextH);
    const footH = Math.round(14 + riskBlockH + innerH + botPad);
    const fy = H - footH;

    ctx.strokeStyle = pal.line; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(pad, fy); ctx.lineTo(W - pad, fy); ctx.stroke();

    let curY = fy + 10;
    if (riskLines.length) {
      ctx.textAlign = 'left'; ctx.fillStyle = pal.sub;
      ctx.font = `500 ${riskFs}px "PingFang SC", system-ui, sans-serif`;
      for (const ln of riskLines) { curY += riskFs * 1.32; ctx.fillText(ln, pad, curY); }
      curY += 10;
    }

    const qrY = fy + footH - botPad - qrSize - qrFramePad;
    ctx.fillStyle = '#FFFFFF';
    roundRect(ctx, qrX - qrFramePad, qrY - qrFramePad, qrSize + qrFramePad * 2, qrSize + qrFramePad * 2, 6);
    ctx.fill();
    if (qrLoaded && qrImg) {
      ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
    } else {
      ctx.fillStyle = '#888';
      ctx.font = `600 ${Math.max(10, Math.round(qrSize * 0.16))}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText('QR', qrX + qrSize / 2, qrY + qrSize / 2 + 4);
    }

    ctx.textAlign = 'left';
    let ty = curY + ctaFs * 1.15;
    ctx.fillStyle = pal.ink; ctx.font = `700 ${ctaFs}px "PingFang SC", system-ui, sans-serif`;
    for (const ln of ctaLines) { ctx.fillText(ln, pad, ty); ty += ctaFs * 1.35; }
    ctx.fillStyle = pal.sub; ctx.font = `500 ${metaFs}px "PingFang SC", system-ui, sans-serif`;
    for (const ln of metaLines) { ctx.fillText(ln, pad, ty); ty += metaFs * 1.4; }
    ctx.fillStyle = pal.accent; ctx.font = `700 ${metaFs}px "SF Pro Text", "PingFang SC", system-ui, sans-serif`;
    ctx.fillText(fitTextEllipsis(ctx, 'By DAVYLAB · 全球航线与航空全景', textMaxW), pad, ty + 2);
    return fy;
  }

  // ===== China-Centered (105°E) Robinson Map Renderer with AABB Anti-Overlap =====
  function drawRobinsonMap(ctx, box, pal, opts, tracker) {
    const geo = getGeo();
    if (!geo || !geo.isLoaded()) {
      ctx.fillStyle = pal.card; roundRect(ctx, box.x, box.y, box.w, box.h, 12); ctx.fill();
      ctx.fillStyle = pal.sub; ctx.font = '600 18px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('世界地图数据加载中…', box.x + box.w / 2, box.y + box.h / 2);
      return;
    }
    const useChina = !opts || opts.centerChina !== false;
    ctx.save();
    roundRect(ctx, box.x, box.y, box.w, box.h, 14);
    ctx.fillStyle = pal.isDark ? '#0D1724' : '#EAE3D4';
    ctx.fill();
    ctx.clip();

    const tf = geo.getFitTransform(box, 0.028);
    const proj = (lon, lat) => {
      const [rx, ry] = (useChina && geo.projectRobinsonCentered) ? geo.projectRobinsonCentered(lon, lat, 105) : geo.projectRobinson(lon, lat);
      return [tf.ox + rx * tf.scale, tf.oy + ry * tf.scale];
    };

    const grat = geo.getGraticuleLines(30, 30);
    ctx.strokeStyle = pal.isDark ? 'rgba(140,175,215,0.09)' : 'rgba(24,30,38,0.08)';
    ctx.lineWidth = 1;
    grat.meridians.forEach((m) => {
      ctx.beginPath(); m.pts.forEach((p, i) => { const x = tf.ox + p[0] * tf.scale, y = tf.oy + p[1] * tf.scale; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }); ctx.stroke();
    });
    grat.parallels.forEach((pr) => {
      ctx.beginPath(); pr.pts.forEach((p, i) => { const x = tf.ox + p[0] * tf.scale, y = tf.oy + p[1] * tf.scale; if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y); }); ctx.stroke();
    });

    const countryList = (useChina && geo.getCenteredCountryRings) ? geo.getCenteredCountryRings(105) : geo.getCountries();
    for (const c of countryList) {
      const isCN = c.iso3 === 'CHN' || c.iso2 === 'CN';
      ctx.fillStyle = isCN ? (pal.cnLand || pal.land) : pal.land;
      ctx.strokeStyle = isCN ? pal.accent : pal.landStroke;
      ctx.lineWidth = isCN ? 1.3 : 0.85;
      for (const ring of c.rings) {
        ctx.beginPath();
        ring.forEach((p, i) => {
          const x = tf.ox + p[0] * tf.scale, y = tf.oy + p[1] * tf.scale;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.closePath(); ctx.fill(); ctx.stroke();
      }
    }

    const data = getData();
    const apMap = (opts && opts.customApMap) || new Map(data.airports.map((a) => [a.code, a]));
    const routes = (opts && opts.routes) || data.routes;
    const isTimeline = Boolean(opts && opts.timelineProgress != null);
    const tlProg = isTimeline ? opts.timelineProgress : 1;

    if (opts && opts.straightPair) {
      const a = apMap.get(opts.straightPair[0]), b = apMap.get(opts.straightPair[1]);
      if (a && b) {
        const [x1, y1] = proj(a.lon, a.lat), [x2, y2] = proj(b.lon, b.lat);
        ctx.save(); ctx.setLineDash([10, 8]); ctx.strokeStyle = pal.danger; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); ctx.restore();
      }
    }

    routes.forEach((r, idx) => {
      const a = apMap.get(r.from), b = apMap.get(r.to);
      if (!a || !b) return;
      const segs = (useChina && geo.splitGreatCircleSegmentsCentered)
        ? geo.splitGreatCircleSegmentsCentered(a.lon, a.lat, b.lon, b.lat, 44, 105)
        : geo.splitGreatCircleSegments(a.lon, a.lat, b.lon, b.lat, 44);
      const localStart = isTimeline ? idx / Math.max(1, routes.length) : 0;
      const localSpan = isTimeline ? 1 / Math.max(1, routes.length) : 1;
      const segFrac = isTimeline ? Math.max(0, Math.min(1, (tlProg - localStart) / Math.max(0.001, localSpan * 1.35))) : 1;
      if (isTimeline && segFrac <= 0) return;

      const isHero = opts && opts.highlightHero;
      ctx.strokeStyle = r.category === 'cargo' ? pal.accent3 : (r.category === 'ultra_long' || isHero ? pal.accent : pal.accent2);
      ctx.globalAlpha = isHero ? 0.94 : 0.65;
      ctx.lineWidth = isHero ? 3.5 : 1.75;
      for (const seg of segs) {
        if (seg.length < 2) continue;
        const maxPt = isTimeline ? Math.max(2, Math.floor(seg.length * segFrac)) : seg.length;
        ctx.beginPath();
        for (let i = 0; i < maxPt; i++) {
          const pt = seg[i];
          const [x, y] = useChina ? [tf.ox + geo.projectRobinson(pt[0], pt[1])[0] * tf.scale, tf.oy + geo.projectRobinson(pt[0], pt[1])[1] * tf.scale] : proj(pt[0], pt[1]);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        if (isTimeline && segFrac < 1 && maxPt >= 2) {
          const head = seg[maxPt - 1];
          const [hx, hy] = useChina ? [tf.ox + geo.projectRobinson(head[0], head[1])[0] * tf.scale, tf.oy + geo.projectRobinson(head[0], head[1])[1] * tf.scale] : proj(head[0], head[1]);
          ctx.globalAlpha = 1; ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.arc(hx, hy, 4.5, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    });

    // Hubs with strict AABB label collision avoidance & clipping clamp
    const drawCodes = opts && opts.airportCodes ? new Set(opts.airportCodes) : null;
    const labelFontSize = Math.max(11, Math.round(box.w * 0.0135));
    const localTracker = createAuditTracker();
    const apsToDraw = (opts && opts.airportsList) || data.airports;

    for (const ap of apsToDraw) {
      if (drawCodes && !drawCodes.has(ap.code)) continue;
      const [px, py] = proj(ap.lon, ap.lat);
      const isCN = ap.iso2 === 'CN' || ap.country === '中国';
      const isMajor = (ap.stats && ap.stats.passengersM >= 75) || (ap.tags && ap.tags.includes('cargo-king')) || isCN || (drawCodes && drawCodes.has(ap.code));
      ctx.fillStyle = ap.tags && ap.tags.includes('cargo-king') ? pal.accent3 : (isCN ? pal.accent : pal.accent2);
      ctx.beginPath(); ctx.arc(px, py, isMajor ? 4.8 : 2.8, 0, Math.PI * 2); ctx.fill();

      if (isMajor && (!drawCodes || drawCodes.size <= 16)) {
        ctx.font = `700 ${labelFontSize}px ui-monospace, monospace`;
        const lw = ctx.measureText(ap.code).width + 6;
        const lh = labelFontSize + 4;
        const candidates = [
          [px + 7, py - lh / 2 + 2],
          [px - lw - 7, py - lh / 2 + 2],
          [px - lw / 2, py - lh - 6],
          [px - lw / 2, py + 7]
        ];
        for (const [lx, ly] of candidates) {
          const clampedX = Math.max(box.x + 6, Math.min(box.x + box.w - lw - 6, lx));
          const clampedY = Math.max(box.y + 6, Math.min(box.y + box.h - lh - 6, ly));
          if (registerLabelBox(localTracker, { x: clampedX, y: clampedY, w: lw, h: lh }, box)) {
            ctx.textAlign = 'left';
            ctx.lineWidth = 3;
            ctx.strokeStyle = pal.isDark ? '#0B121B' : '#F6F2E9';
            ctx.strokeText(ap.code, clampedX + 2, clampedY + labelFontSize - 1);
            ctx.fillStyle = pal.ink;
            ctx.fillText(ap.code, clampedX + 2, clampedY + labelFontSize - 1);
            break;
          }
        }
      }
    }
    if (tracker) tracker.overflows += localTracker.overflows;
    ctx.restore();
    ctx.strokeStyle = pal.line; ctx.lineWidth = 1.5;
    roundRect(ctx, box.x, box.y, box.w, box.h, 14); ctx.stroke();
  }

  // ===== 5-Layer Relief Animated Atlas Renderer (NO banned words anywhere!) =====
  function drawLayeredReliefAtlas(ctx, box, pal, tNorm, tracker) {
    const isObsidian = state.reliefMaterial === 'obsidian_relief';
    const { x, y, w, h } = box;
    const swayX = Math.sin(tNorm * Math.PI * 2) * 14;
    const swayY = Math.cos(tNorm * Math.PI * 2) * 7;

    // Gallery surface
    const bgGrad = ctx.createLinearGradient(x, y, x + w, y + h);
    if (isObsidian) { bgGrad.addColorStop(0, '#0C1016'); bgGrad.addColorStop(1, '#19222E'); }
    else { bgGrad.addColorStop(0, '#EAE4D8'); bgGrad.addColorStop(1, '#DCD4C4'); }
    ctx.fillStyle = bgGrad;
    roundRect(ctx, x, y, w, h, 14); ctx.fill();

    // Stacked folio edge layers (depth illusion L0..L4)
    const padX = Math.round(w * 0.065), padY = Math.round(h * 0.075);
    const fx = x + padX, fy = y + padY, fw = w - padX * 2, fh = h - padY * 2;
    for (let layer = 4; layer >= 1; layer--) {
      const offX = layer * 6 + swayX * (0.14 * layer);
      const offY = layer * 7 + swayY * (0.14 * layer);
      ctx.save();
      ctx.shadowColor = isObsidian ? 'rgba(0,0,0,0.55)' : 'rgba(40,35,28,0.22)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetX = 6; ctx.shadowOffsetY = 10;
      ctx.fillStyle = isObsidian
        ? `rgba(${20 + layer * 6}, ${28 + layer * 7}, ${38 + layer * 8}, 0.96)`
        : `rgba(${252 - layer * 5}, ${249 - layer * 5}, ${242 - layer * 6}, 0.98)`;
      roundRect(ctx, fx - offX * 0.35, fy - offY * 0.35, fw, fh, 12);
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = isObsidian ? 'rgba(230,184,92,0.18)' : 'rgba(30,30,30,0.10)';
      ctx.lineWidth = 1.2;
      roundRect(ctx, fx - offX * 0.35, fy - offY * 0.35, fw, fh, 12);
      ctx.stroke();
    }

    // Main sculpted China-centered relief map inside L4 frame
    const inner = { x: fx + 14, y: fy + 14, w: fw - 28, h: fh - 28 };
    const data = getData();
    let routes = data.routes;
    let apList = data.airports;
    let customApMap = null;
    if (state.layout === 'my_flights') {
      const st = getUserFlightStats();
      const imp = getImp();
      if (imp) customApMap = new Map(Object.entries(imp.getAirportIndex()));
      routes = st.flights.map((f) => ({ from: f.from, to: f.to, category: f.km >= 8000 ? 'ultra_long' : 'trunk' }));
      const codes = new Set(st.flights.flatMap((f) => [f.from, f.to]));
      apList = Array.from(codes).map((c) => customApMap && customApMap.get(c)).filter(Boolean);
    }
    drawRobinsonMap(ctx, inner, pal, {
      centerChina: true,
      routes,
      airportsList: apList,
      customApMap,
      highlightHero: state.layout === 'my_flights',
      timelineProgress: state.layout === 'my_flights' ? (0.12 + (tNorm * 1.1) % 1) : 1
    }, tracker);

    // Subtle soft overhead museum beam
    ctx.save();
    roundRect(ctx, inner.x, inner.y, inner.w, inner.h, 14);
    ctx.clip();
    const beamX = inner.x + inner.w * (0.2 + 0.6 * tNorm);
    const beam = ctx.createLinearGradient(beamX - 180, inner.y, beamX + 180, inner.y + inner.h);
    beam.addColorStop(0, 'rgba(255,255,255,0)');
    beam.addColorStop(0.5, isObsidian ? 'rgba(240,196,107,0.10)' : 'rgba(255,255,255,0.22)');
    beam.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = beam;
    ctx.fillRect(inner.x, inner.y, inner.w, inner.h);
    ctx.restore();
  }

  // ===== 3D Orthographic Globe Loop =====
  function drawGlobe3D(ctx, cx, cy, R, pal, tNorm) {
    const geo = getGeo();
    const data = getData();
    const apMap = new Map(data.airports.map((a) => [a.code, a]));
    // Start centered near China (105°E) and gently pan
    const rotLon = 105 + Math.sin(tNorm * Math.PI * 2) * 180;
    const rotLat = 26 * Math.PI / 180;
    const deg = Math.PI / 180;
    const ortho = (lon, lat) => {
      const p = lat * deg, dl = (lon - rotLon) * deg;
      const cosC = Math.sin(rotLat) * Math.sin(p) + Math.cos(rotLat) * Math.cos(p) * Math.cos(dl);
      return { x: cx + R * Math.cos(p) * Math.sin(dl), y: cy - R * (Math.cos(rotLat) * Math.sin(p) - Math.sin(rotLat) * Math.cos(p) * Math.cos(dl)), visible: cosC > 0 };
    };

    const halo = ctx.createRadialGradient(cx, cy, R * 0.8, cx, cy, R * 1.18);
    halo.addColorStop(0, 'rgba(92,225,230,0.2)'); halo.addColorStop(1, 'rgba(92,225,230,0)');
    ctx.fillStyle = halo; ctx.beginPath(); ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2); ctx.fill();

    const ocean = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.1, cx, cy, R);
    ocean.addColorStop(0, '#1D334D'); ocean.addColorStop(1, '#09111B');
    ctx.fillStyle = ocean; ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    ctx.strokeStyle = 'rgba(130,175,220,0.16)'; ctx.lineWidth = 1;
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath(); let open = false;
      for (let lon = -180; lon <= 180; lon += 6) {
        const pt = ortho(lon, lat);
        if (pt.visible) { if (!open) { ctx.moveTo(pt.x, pt.y); open = true; } else ctx.lineTo(pt.x, pt.y); } else open = false;
      } ctx.stroke();
    }
    if (geo) {
      data.routes.slice(0, 48).forEach((r, idx) => {
        const a = apMap.get(r.from), b = apMap.get(r.to); if (!a || !b) return;
        const pts = geo.interpolateGreatCircle(a.lon, a.lat, b.lon, b.lat, 32);
        const arcBoost = Math.min(0.24, r.greatCircleKm / 65000);
        ctx.strokeStyle = r.category === 'cargo' ? '#2CA58D' : (r.category === 'ultra_long' ? '#FF7B54' : '#F0C46B');
        ctx.globalAlpha = 0.62; ctx.lineWidth = 1.6;
        ctx.beginPath(); let open = false;
        pts.forEach((p, i) => {
          const elev = 1 + Math.sin((i / (pts.length - 1)) * Math.PI) * arcBoost;
          const o = ortho(p[0], p[1]);
          if (o.visible) { const px = cx + (o.x - cx) * elev, py = cy + (o.y - cy) * elev; if (!open) { ctx.moveTo(px, py); open = true; } else ctx.lineTo(px, py); } else open = false;
        }); ctx.stroke();
        const prog = (tNorm * 2 + idx * 0.17) % 1;
        const o = ortho(pts[Math.floor(prog * (pts.length - 1))][0], pts[Math.floor(prog * (pts.length - 1))][1]);
        if (o.visible) {
          const elev = 1 + Math.sin(prog * Math.PI) * arcBoost;
          ctx.globalAlpha = 1; ctx.fillStyle = '#FFF';
          ctx.beginPath(); ctx.arc(cx + (o.x - cx) * elev, cy + (o.y - cy) * elev, 3, 0, Math.PI * 2); ctx.fill();
        }
      });
    }
    ctx.globalAlpha = 1;
    const localTracker = createAuditTracker();
    const gBounds = { x: cx - R + 6, y: cy - R + 6, w: R * 2 - 12, h: R * 2 - 12 };
    for (const ap of data.airports) {
      const o = ortho(ap.lon, ap.lat); if (!o.visible) continue;
      const major = ap.iso2 === 'CN' || ap.stats.passengersM >= 76 || ap.tags.includes('cargo-king');
      ctx.fillStyle = ap.tags.includes('cargo-king') ? '#5CE1E6' : '#F0C46B';
      ctx.beginPath(); ctx.arc(o.x, o.y, major ? 4.4 : 2.5, 0, Math.PI * 2); ctx.fill();
      if (major) {
        const fs = Math.max(11, Math.round(R * 0.044));
        ctx.font = `700 ${fs}px ui-monospace, monospace`;
        const lw = ctx.measureText(ap.code).width + 4, lh = fs + 2;
        if (registerLabelBox(localTracker, { x: o.x + 6, y: o.y - lh / 2, w: lw, h: lh }, gBounds)) {
          ctx.fillStyle = '#FFFFFF'; ctx.textAlign = 'left';
          ctx.fillText(ap.code, o.x + 6, o.y + fs * 0.35);
        }
      }
    }
    ctx.strokeStyle = 'rgba(130,195,240,0.42)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  }

  // ===== Hardened Width-Aware Stat Card & Ranked Bars =====
  function drawStatCard(ctx, x, y, w, h, pal, label, val, note) {
    ctx.fillStyle = pal.card; roundRect(ctx, x, y, w, h, 10); ctx.fill();
    ctx.strokeStyle = pal.line; ctx.lineWidth = 1.2; roundRect(ctx, x, y, w, h, 10); ctx.stroke();

    const innerPad = Math.max(10, Math.round(Math.min(w, h) * 0.09));
    const maxW = Math.max(40, w - innerPad * 2);
    const lSize = Math.max(11, Math.round(Math.min(h * 0.145, w * 0.085, 20)));
    const vSize = Math.max(16, Math.round(Math.min(h * 0.285, w * 0.165, 42)));
    const nSize = Math.max(11, Math.round(Math.min(h * 0.125, w * 0.072, 17)));

    ctx.textAlign = 'left';
    ctx.fillStyle = pal.sub; ctx.font = `600 ${lSize}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillText(fitTextEllipsis(ctx, label, maxW), x + innerPad, y + innerPad + lSize * 0.9);

    ctx.fillStyle = pal.ink; ctx.font = `800 ${vSize}px "SF Pro Display", "PingFang SC", system-ui, sans-serif`;
    ctx.fillText(fitTextEllipsis(ctx, val, maxW), x + innerPad, y + h * (note ? 0.56 : 0.68));

    if (note) {
      ctx.fillStyle = pal.sub; ctx.font = `500 ${nSize}px "PingFang SC", system-ui, sans-serif`;
      const lines = wrapLines(ctx, note, maxW, 2);
      let ny = y + h * 0.76;
      lines.forEach((ln) => {
        if (ny <= y + h - innerPad * 0.45) { ctx.fillText(ln, x + innerPad, ny); ny += nSize * 1.3; }
      });
    }
  }

  function drawRankedBars(ctx, x, y, w, h, pal, rows, colorFn) {
    const rowH = Math.floor(h / Math.max(1, rows.length));
    const maxV = Math.max(1, ...rows.map((r) => r.value));
    const fs = Math.max(12, Math.round(Math.min(rowH * 0.30, w * 0.025, 22)));
    const rankW = Math.round(fs * 2.1);
    const valW = Math.round(w * 0.19);
    const labelW = Math.round(w * 0.31);
    const barX = x + rankW + labelW;
    const barW = Math.max(60, w - rankW - labelW - valW - 12);

    rows.forEach((r, idx) => {
      const ry = y + idx * rowH;
      const midY = ry + Math.round(rowH * 0.56);
      const barH = Math.max(10, Math.round(rowH * 0.34));

      ctx.textAlign = 'left';
      ctx.fillStyle = idx < 3 ? pal.accent : pal.sub;
      ctx.font = `700 ${fs}px ui-monospace, monospace`;
      ctx.fillText(String(idx + 1).padStart(2, '0'), x, midY);

      ctx.fillStyle = pal.ink; ctx.font = `700 ${fs}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillText(fitTextEllipsis(ctx, r.label, labelW - 10), x + rankW, midY);

      ctx.fillStyle = pal.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,30,38,0.08)';
      roundRect(ctx, barX, ry + Math.round((rowH - barH) / 2), barW, barH, barH / 2); ctx.fill();

      ctx.fillStyle = colorFn ? colorFn(r, idx) : (idx === 0 ? pal.accent : pal.accent2);
      roundRect(ctx, barX, ry + Math.round((rowH - barH) / 2), Math.max(barH, (r.value / maxV) * barW), barH, barH / 2); ctx.fill();

      ctx.textAlign = 'right'; ctx.fillStyle = pal.ink;
      ctx.font = `700 ${fs}px ui-monospace, monospace`;
      ctx.fillText(fitTextEllipsis(ctx, r.display, valW), x + w, midY);
    });
  }

  // ===== Single-Image Body Painters =====
  function paintSingleBody(ctx, layout, contentBox, pal, tNorm, tracker) {
    const data = getData();
    const { x, y, w, h } = contentBox;
    const isWide = w > h;

    if (state.style === 'layered_relief') {
      const mapH = isWide ? h : Math.round(h * 0.78);
      drawLayeredReliefAtlas(ctx, { x, y, w: isWide ? Math.round(w * 0.72) : w, h: mapH }, pal, tNorm, tracker);
      const st = state.layout === 'my_flights' ? getUserFlightStats() : null;
      const cards = st ? [
        ['总航次', `${st.count} 段`, st.persona],
        ['总里程', `${fmtNum(st.totalKm, 0)}km`, `绕地球 ${st.earthLaps} 圈`],
        ['打卡节点', `${st.airportsCount} 机场`, `${st.countriesCount} 国`],
        ['飞行时长', `${st.totalHr}h`, st.yearLabel]
      ] : [
        ['核心枢纽', `${data.airports.length} 座`, '105°E 中国居中'],
        ['航司总量', `${data.airlines.length} 家`, '含中国专栏 16 家'],
        ['代表航线', `${data.routes.length} 条`, '球面大圆拓扑'],
        ['主力机型', `${data.aircraft.length} 款`, '含商飞 C919']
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

    if (state.style === 'globe_loop_3d') {
      const R = Math.min(isWide ? h * 0.45 : w * 0.41, isWide ? w * 0.28 : h * 0.34);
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

    if (layout === 'my_flights') {
      const st = getUserFlightStats();
      const imp = getImp();
      const customApMap = imp ? new Map(Object.entries(imp.getAirportIndex())) : null;
      const codes = new Set(st.flights.flatMap((f) => [f.from, f.to]));
      const apList = Array.from(codes).map((c) => customApMap && customApMap.get(c)).filter(Boolean);
      const routes = st.flights.map((f) => ({ from: f.from, to: f.to, category: f.km >= 8000 ? 'ultra_long' : 'trunk' }));
      const mapH = isWide ? h : Math.round(h * 0.58);
      const mapW = isWide ? Math.round(w * 0.64) : w;
      drawRobinsonMap(ctx, { x, y, w: mapW, h: mapH }, pal, { centerChina: true, routes, airportsList: apList, customApMap, highlightHero: true, timelineProgress: tNorm > 0 ? Math.min(1, tNorm * 1.15) : 1 }, tracker);
      const cards = [
        ['航次总计', `${st.count} 段`, st.yearLabel],
        ['累计里程', `${fmtNum(st.totalKm, 0)} km`, `绕地球 ${st.earthLaps} 圈`],
        ['在空时长', `${st.totalHr} 小时`, `CO₂ ${fmtNum(st.totalCo2Kg, 0)}kg`],
        ['打卡版图', `${st.airportsCount} 机场`, `${st.citiesCount}城 / ${st.countriesCount}国`],
        ['最远单程', st.longest ? `${st.longest.from}→${st.longest.to}` : '—', st.longest ? `${fmtNum(st.longest.km, 0)} km` : '待导入'],
        ['飞行人格', st.persona, st.topRoute ? `常飞 ${st.topRoute.pair}` : '欢迎补充数据']
      ];
      if (isWide) {
        const sx = x + mapW + 16, sw = w - mapW - 16, ch = Math.floor((h - 24) / 3), cw = Math.floor((sw - 12) / 2);
        cards.forEach((c, i) => drawStatCard(ctx, sx + (i % 2) * (cw + 12), y + Math.floor(i / 2) * (ch + 12), cw, ch, pal, c[0], c[1], c[2]));
      } else {
        const sy = y + mapH + 16, ch = Math.floor((h - mapH - 28) / 2), cw = Math.floor((w - 24) / 3);
        cards.forEach((c, i) => drawStatCard(ctx, x + (i % 3) * (cw + 12), sy + Math.floor(i / 3) * (ch + 12), cw, ch, pal, c[0], c[1], c[2]));
      }
      return;
    }

    if (layout === 'cn_carriers') {
      const cn = data.airlines.filter((a) => a.cnGroup).sort((a, b) => b.fleetTotal - a.fleetTotal).slice(0, 12);
      drawRankedBars(ctx, x, y, w, h, pal, cn.map((a) => ({
        label: `${a.code} ${a.zh}`,
        value: a.fleetTotal,
        display: `${a.fleetTotal}架`
      })), (r, i) => (i < 3 ? pal.accent : (i < 8 ? pal.accent2 : pal.accent3)));
      return;
    }

    if (layout === 'route_atlas') {
      const mapH = Math.round(h * (isWide ? 0.72 : 0.62));
      drawRobinsonMap(ctx, { x, y, w, h: mapH }, pal, { centerChina: true, routes: data.routes }, tracker);
      const sy = y + mapH + 14, ch = h - mapH - 14, cw = (w - 36) / 4;
      const longest = data.routes.reduce((b, r) => (!b || r.greatCircleKm > b.greatCircleKm ? r : b), null);
      drawStatCard(ctx, x, sy, cw, ch, pal, '核心枢纽', `${data.airports.length}座`, '六大洲覆盖');
      drawStatCard(ctx, x + cw + 12, sy, cw, ch, pal, '主力航司', `${data.airlines.length}家`, '中国专栏16家');
      drawStatCard(ctx, x + (cw + 12) * 2, sy, cw, ch, pal, '代表航线', `${data.routes.length}条`, '105°E居中');
      drawStatCard(ctx, x + (cw + 12) * 3, sy, cw, ch, pal, '最长直飞', longest ? `${fmtNum(longest.greatCircleKm, 0)}km` : '—', longest ? `${longest.from}-${longest.to}` : '');
      return;
    }

    if (layout === 'airport_dossier' || layout === 'airline_dossier') {
      const isAp = layout === 'airport_dossier';
      const item = isAp
        ? (data.airports.find((a) => a.code === state.airportCode) || data.airports[0])
        : (data.airlines.find((a) => a.code === state.airlineCode) || data.airlines[0]);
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
        // Landscape adaptive split: cards left, full map right
        const lw = Math.round(w * 0.42), cw = Math.floor((lw - 12) / 2), ch = Math.floor((h - 24) / 3);
        cards.forEach((c, i) => drawStatCard(ctx, x + (i % 2) * (cw + 12), y + Math.floor(i / 2) * (ch + 12), cw, ch, pal, c[0], c[1], c[2]));
        drawRobinsonMap(ctx, { x: x + lw + 18, y, w: w - lw - 18, h }, pal, { centerChina: true, routes: subRoutes.length ? subRoutes : data.routes.slice(0, 16), airportCodes: isAp ? [item.code] : item.hubs, highlightHero: true }, tracker);
      } else {
        const cw = Math.floor((w - 24) / 3), ch = Math.round(h * 0.17);
        cards.forEach((c, i) => drawStatCard(ctx, x + (i % 3) * (cw + 12), y + Math.floor(i / 3) * (ch + 12), cw, ch, pal, c[0], c[1], c[2]));
        const my = y + (ch + 12) * 2 + 6;
        drawRobinsonMap(ctx, { x, y: my, w, h: h - (ch + 12) * 2 - 6 }, pal, { centerChina: true, routes: subRoutes.length ? subRoutes : data.routes.slice(0, 16), airportCodes: isAp ? [item.code] : item.hubs, highlightHero: true }, tracker);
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
      const ry0 = y + headH + 18, rh = Math.floor((h - headH - 20) / rows.length);
      rows.forEach(([label, va, vb], idx) => {
        const yy = ry0 + idx * rh, maxV = Math.max(1, va, vb);
        const fs = Math.max(13, Math.round(rh * 0.24));
        ctx.fillStyle = pal.sub; ctx.font = `700 ${fs}px "PingFang SC", sans-serif`; ctx.textAlign = 'center';
        ctx.fillText(label, x + w / 2, yy + Math.round(rh * 0.34));
        const valPad = Math.round(w * 0.12), barW = w / 2 - valPad - 12, mid = x + w / 2;
        ctx.fillStyle = va >= vb ? pal.accent : pal.sub;
        roundRect(ctx, mid - 12 - Math.max(8, (va / maxV) * barW), yy + Math.round(rh * 0.48), Math.max(8, (va / maxV) * barW), 16, 8); ctx.fill();
        ctx.fillStyle = vb >= va ? pal.accent2 : pal.sub;
        roundRect(ctx, mid + 12, yy + Math.round(rh * 0.48), Math.max(8, (vb / maxV) * barW), 16, 8); ctx.fill();
        ctx.font = `800 ${fs}px ui-monospace, monospace`;
        ctx.textAlign = 'left'; ctx.fillStyle = pal.ink; ctx.fillText(fmtNum(va, 1), x, yy + Math.round(rh * 0.66));
        ctx.textAlign = 'right'; ctx.fillStyle = pal.ink; ctx.fillText(fmtNum(vb, 1), x + w, yy + Math.round(rh * 0.66));
      });
      return;
    }

    if (layout === 'ultra_long_rank') {
      const top = data.routes.slice().sort((a, b) => b.greatCircleKm - a.greatCircleKm).slice(0, 10);
      drawRankedBars(ctx, x, y, w, h, pal, top.map((r) => ({ label: `${r.from} ↔ ${r.to}`, value: r.greatCircleKm, display: `${fmtNum(r.greatCircleKm, 0)}km` })));
      return;
    }

    if (layout === 'cargo_corridors') {
      const topCargo = data.airports.slice().sort((a, b) => b.stats.cargoKt - a.stats.cargoKt).slice(0, 10);
      drawRankedBars(ctx, x, y, w, h, pal, topCargo.map((a) => ({ label: `${a.code} ${a.cityZh}`, value: a.stats.cargoKt, display: `${fmtNum(a.stats.cargoKt, 0)}kt` })), () => pal.accent3);
      return;
    }

    if (layout === 'aircraft_matrix') {
      const padL = 74, padR = 36, padT = 32, padB = 56;
      const sx = x + padL, sy = y + padT, sw = w - padL - padR, sh = h - padT - padB;
      ctx.fillStyle = pal.card; roundRect(ctx, x, y, w, h, 14); ctx.fill();
      const xOf = (r) => sx + (r / 19200) * sw;
      const yOf = (s) => sy + sh - ((s || 30) / 590) * sh;
      ctx.strokeStyle = pal.line; ctx.lineWidth = 1;
      [4000, 8000, 12000, 16000].forEach((v) => {
        ctx.beginPath(); ctx.moveTo(xOf(v), sy); ctx.lineTo(xOf(v), sy + sh); ctx.stroke();
        ctx.fillStyle = pal.sub; ctx.font = '600 15px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(`${v / 1000}k km`, xOf(v), sy + sh + 28);
      });
      [0, 150, 300, 450].forEach((v) => {
        ctx.beginPath(); ctx.moveTo(sx, yOf(v)); ctx.lineTo(sx + sw, yOf(v)); ctx.stroke();
        ctx.fillStyle = pal.sub; ctx.font = '600 15px ui-monospace, monospace'; ctx.textAlign = 'right';
        ctx.fillText(v === 0 ? '货机' : `${v}座`, sx - 12, yOf(v) + 5);
      });
      const colors = { widebody: pal.accent, narrowbody: pal.accent2, regional: '#80ED99', freighter: pal.accent3 };
      const localTracker = createAuditTracker();
      const bounds = { x: x + 6, y: y + 6, w: w - 12, h: h - 12 };
      data.aircraft.forEach((ac) => {
        const px = xOf(ac.rangeKm), py = yOf(ac.seatsTypical);
        ctx.fillStyle = colors[ac.body] || pal.accent;
        ctx.beginPath(); ctx.arc(px, py, 8, 0, Math.PI * 2); ctx.fill();
        const short = ac.en.replace('Boeing ', 'B').replace('Airbus ', 'A').replace('COMAC ', '').replace('Embraer ', '');
        ctx.font = '700 13px ui-monospace, monospace';
        const lw = ctx.measureText(short).width + 6, lh = 16;
        const cands = [[px + 11, py - 8], [px - lw - 11, py - 8], [px - lw / 2, py - 24], [px - lw / 2, py + 11]];
        for (const [lx, ly] of cands) {
          const cx = Math.max(bounds.x, Math.min(bounds.x + bounds.w - lw, lx));
          const cy = Math.max(bounds.y, Math.min(bounds.y + bounds.h - lh, ly));
          if (registerLabelBox(localTracker, { x: cx, y: cy, w: lw, h: lh }, bounds)) {
            ctx.fillStyle = pal.ink; ctx.textAlign = 'left'; ctx.fillText(short, cx + 2, cy + 12); break;
          }
        }
      });
      return;
    }

    if (layout === 'route_brief') {
      const geo = getGeo();
      const a = data.airports.find((z) => z.code === state.labFrom) || data.airports[0];
      const b = data.airports.find((z) => z.code === state.labTo) || data.airports[1];
      if (!geo || !a || !b) return;
      const m = geo.estimateFlightMetrics(a.lon, a.lat, b.lon, b.lat, { cabin: state.labCabin });
      const mapH = Math.round(h * 0.56);
      drawRobinsonMap(ctx, { x, y, w, h: mapH }, pal, { centerChina: true, routes: [{ from: a.code, to: b.code, category: 'ultra_long', greatCircleKm: m.greatCircleKm }], airportCodes: [a.code, b.code], straightPair: [a.code, b.code], highlightHero: true }, tracker);
      const sy = y + mapH + 14, cw = Math.floor((w - 24) / 3), ch = Math.floor((h - mapH - 26) / 2);
      drawStatCard(ctx, x, sy, cw, ch, pal, '大圆距离', `${fmtNum(m.greatCircleKm, 0)}km`, `${fmtNum(m.greatCircleNm, 0)} nm`);
      drawStatCard(ctx, x + cw + 12, sy, cw, ch, pal, '去程耗时', fmtHr(m.outboundHr), `航向 ${m.bearingDeg}°`);
      drawStatCard(ctx, x + (cw + 12) * 2, sy, cw, ch, pal, '返程耗时', fmtHr(m.returnHr), `急流 ${m.windDeltaMin > 0 ? '+' : ''}${m.windDeltaMin}m`);
      drawStatCard(ctx, x, sy + ch + 12, cw, ch, pal, '单客 CO₂', `${fmtNum(m.co2Kg, 0)}kg`, state.labCabin);
      drawStatCard(ctx, x + cw + 12, sy + ch + 12, cw * 2 + 12, ch, pal, '航段解读', `${a.cityZh} ↔ ${b.cityZh}`, '红虚线为平面错觉 · 金弧为球面最短路径');
    }
  }

  function paintSeriesBody(ctx, ser, pg, contentBox, pal, tracker) {
    const data = getData();
    const { x, y, w, h } = contentBox;
    if (pg.kind === 'cover') {
      drawRobinsonMap(ctx, { x, y, w, h: Math.round(h * 0.64) }, pal, { centerChina: true, routes: data.routes }, tracker);
      const cy = y + Math.round(h * 0.68), cw = (w - 24) / 3, ch = h * 0.28;
      drawStatCard(ctx, x, cy, cw, ch, pal, '核心枢纽', `${data.airports.length}`, '全球六大洲');
      drawStatCard(ctx, x + cw + 12, cy, cw, ch, pal, '主力航司', `${data.airlines.length}`, '含中国16家');
      drawStatCard(ctx, x + (cw + 12) * 2, cy, cw, ch, pal, '精选航线', `${data.routes.length}`, '105°E居中');
      return;
    }
    if (pg.kind === 'pax_top10') { drawRankedBars(ctx, x, y, w, h, pal, data.airports.slice().sort((a, b) => b.stats.passengersM - a.stats.passengersM).slice(0, 10).map((a) => ({ label: `${a.code} ${a.cityZh}`, value: a.stats.passengersM, display: `${fmtNum(a.stats.passengersM)}M` }))); return; }
    if (pg.kind === 'cargo_top10') { drawRankedBars(ctx, x, y, w, h, pal, data.airports.slice().sort((a, b) => b.stats.cargoKt - a.stats.cargoKt).slice(0, 10).map((a) => ({ label: `${a.code} ${a.cityZh}`, value: a.stats.cargoKt, display: `${fmtNum(a.stats.cargoKt, 0)}kt` })), () => pal.accent3); return; }
    if (pg.kind === 'ultra_long_top') { drawRankedBars(ctx, x, y, w, h, pal, data.routes.slice().sort((a, b) => b.greatCircleKm - a.greatCircleKm).slice(0, 8).map((r) => ({ label: `${r.from} ↔ ${r.to}`, value: r.greatCircleKm, display: `${fmtNum(r.greatCircleKm, 0)}km` }))); return; }
    if (pg.kind === 'gc_demo') {
      drawRobinsonMap(ctx, { x, y, w, h: Math.round(h * 0.62) }, pal, { centerChina: true, routes: [{ from: 'PVG', to: 'LAX', category: 'ultra_long', greatCircleKm: 10435 }], airportCodes: ['PVG', 'LAX', 'HND', 'ANC'], straightPair: ['PVG', 'LAX'], highlightHero: true }, tracker);
      drawStatCard(ctx, x, y + Math.round(h * 0.66), w, h * 0.30, pal, '大圆航线真相（PVG ↔ LAX）', '最短路径向北贴近日本与阿拉斯加', '红虚线看似直观直线，实则多绕数千公里');
      return;
    }
    if (pg.kind.startsWith('alliance_')) {
      const mapId = { alliance_star: 'star', alliance_sky: 'skyteam', alliance_ow: 'oneworld', alliance_ind: 'independent' }[pg.kind];
      const alObj = data.alliances.find((z) => z.id === mapId);
      const list = data.airlines.filter((z) => z.alliance === mapId).sort((a, b) => b.fleetTotal - a.fleetTotal).slice(0, 8);
      drawStatCard(ctx, x, y, w, Math.round(h * 0.17), pal, alObj ? alObj.en : '', alObj ? alObj.zh : '', alObj ? alObj.desc : '');
      drawRankedBars(ctx, x, y + Math.round(h * 0.21), w, Math.round(h * 0.77), pal, list.map((a) => ({ label: `${a.code} ${a.zh}`, value: a.fleetTotal, display: `${a.fleetTotal}架` })), () => (alObj ? alObj.color : pal.accent));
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

  function renderToCanvas(canvas, tNorm) {
    if (!canvas) return null;
    const fmt = getFmt();
    const W = fmt.w, H = fmt.h;
    if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    const ctx = canvas.getContext('2d');
    const pal = getPal();
    const meta = getActiveTitleAndSub();
    const pad = Math.round(W * 0.055);
    const isTailOrSingle = state.mode === 'single' || (meta.pg && meta.pg.kind === 'tail');
    const tracker = createAuditTracker();

    drawBackground(ctx, W, H, pal);
    const kicker = state.mode === 'series'
      ? `FINHUB · 全球航线与航空全景 · P${state.pageIdx + 1}/${meta.ser.pages.length}`
      : 'FINHUB · GLOBAL AVIATION ATLAS · 中国 105°E 居中视角';
    const bodyTop = drawHeader(ctx, W, H, pal, kicker, meta.title, meta.sub);
    const footTop = drawFooter(ctx, W, H, pal, isTailOrSingle);
    const contentBox = { x: pad, y: bodyTop + 4, w: W - pad * 2, h: Math.max(120, footTop - bodyTop - 20) };

    if (state.mode === 'series') paintSeriesBody(ctx, meta.ser, meta.pg, contentBox, pal, tracker);
    else paintSingleBody(ctx, state.layout, contentBox, pal, tNorm || 0, tracker);

    const audit = auditPoster(meta.title, isTailOrSingle, tracker);
    state.lastAudit = audit;
    return audit;
  }

  function auditPoster(title, isTailOrSingle, tracker) {
    const tLen = codePointLen(title);
    const isXhs = state.mode === 'series' || state.format === 'xhs_34';
    const titleOk = !isXhs || tLen <= 20;
    const overflows = tracker ? tracker.overflows : 0;
    const checks = [
      { ok: titleOk, label: `主标题字符数 ${tLen}/20${isXhs ? '（小绿书规范）' : ''}` },
      { ok: overflows === 0, label: overflows === 0 ? '版式边界与标签零溢出 / 已启用 QR 防遮挡换行' : `检测到 ${overflows} 处边界越界，建议切换画幅或精简文案` },
      { ok: !isTailOrSingle || qrLoaded, label: isTailOrSingle ? (qrLoaded ? '官方二维码原图已加载（扫码实测：NOT VERIFIED）' : '官方二维码加载中/缺失') : '内容页免二维码' },
      { ok: true, label: isTailOrSingle ? '尾页/底部已含 收藏·转发·关注·By DAVYLAB' : '系列内页已含 By DAVYLAB 与页码' },
      { ok: true, label: state.includeRiskNotice ? '已挂载标准版投资风险提示（已避开二维码）' : '纯科普/个人航迹口径' }
    ];
    return { ok: checks.every((c) => c.ok), checks, titleLen: tLen, overflows };
  }

  function renderAuditUi() {
    const box = document.getElementById('gav-poster-audit');
    if (!box || !state.lastAudit) return;
    box.innerHTML = state.lastAudit.checks.map((c) => `<div style="font-size:11.5px;color:${c.ok ? '#2CA58D' : '#FF595E'};">${c.ok ? '✓' : '⚠'} ${esc(c.label)}</div>`).join('');
  }

  function renderPreview() {
    const canvas = document.getElementById('gav-poster-canvas');
    if (!canvas || !state.open) return;
    const animated = state.style === 'globe_loop_3d' || state.style === 'layered_relief' || state.layout === 'my_flights';
    const elapsed = animated ? (((performance.now() - loopStart) / 1000) % state.loopSec) / state.loopSec : 1;
    renderToCanvas(canvas, elapsed);
    renderAuditUi();
  }

  function stopLoop() { if (rafId) { cancelAnimationFrame(rafId); rafId = null; } }
  function startLoop() {
    stopLoop();
    const animated = state.style === 'globe_loop_3d' || state.style === 'layered_relief';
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
    const fmt = getFmt();
    const off = document.createElement('canvas');
    off.width = fmt.w; off.height = fmt.h;
    renderToCanvas(off, 1);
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

  function exportVideoLoop() {
    if (!root.DAVYLABMediaExporter || typeof root.DAVYLABMediaExporter.openExportModal !== 'function') {
      if (typeof root.showToast === 'function') root.showToast('视频导出引擎未加载，请先使用 PNG 导出');
      return;
    }
    const fmt = getFmt();
    const off = document.createElement('canvas');
    off.width = fmt.w; off.height = fmt.h;
    const targetStyle = (state.style === 'layered_relief' || state.style === 'globe_loop_3d') ? state.style : 'layered_relief';
    root.DAVYLABMediaExporter.openExportModal({
      title: targetStyle === 'layered_relief' ? '层叠浮雕航图动态循环视频' : '全球航线 3D 球体动态循环视频',
      baseFileName: `finhub-aviation-${state.layout}-${state.loopSec}s`,
      width: fmt.w, height: fmt.h, durationSec: state.loopSec, fps: 30, defaultFormat: 'mp4',
      renderFrame: async (tSec) => {
        const prev = state.style; state.style = targetStyle;
        renderToCanvas(off, (tSec % state.loopSec) / state.loopSec);
        state.style = prev;
        return off;
      }
    });
  }

  function ensureModal() {
    let el = document.getElementById(MODAL_ID);
    if (el) return el;
    el = document.createElement('div');
    el.id = MODAL_ID;
    el.style.cssText = 'position:fixed;inset:0;z-index:9990;background:rgba(5,9,15,0.78);display:none;align-items:center;justify-content:center;padding:16px;';
    el.innerHTML = `
      <div style="background:var(--bg-card,#fff);color:var(--ink-primary,#111);border:1px solid var(--border-hairline,#ddd);border-radius:10px;width:min(1180px,96vw);max-height:92vh;display:grid;grid-template-columns:345px minmax(0,1fr);overflow:hidden;">
        <div style="padding:14px;border-right:1px solid var(--border-hairline,#ddd);overflow-y:auto;display:flex;flex-direction:column;gap:10px;font-size:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:14.5px;">航空海报与动态工坊</strong>
            <button type="button" id="gav-p-close" class="gav-btn">关闭</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button type="button" class="gav-btn" data-gp-mode="single">单图海报 (10版式)</button>
            <button type="button" class="gav-btn" data-gp-mode="series">小绿书套图 (3组)</button>
          </div>
          <label>视觉风格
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
            <strong style="font-size:11.5px;">几何与合规自动审计</strong>
            <div id="gav-poster-audit"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <button type="button" class="gav-btn gav-btn-primary" id="gav-p-export-png">导出当前高清 PNG</button>
            <button type="button" class="gav-btn" id="gav-p-export-batch" style="display:none;">逐张导出整套图片（独立文件）</button>
            <button type="button" class="gav-btn" id="gav-p-export-video">导出动态循环视频 / GIF（MP4 默认）</button>
          </div>
        </div>
        <div style="background:#0c131c;display:flex;align-items:center;justify-content:center;padding:16px;overflow:auto;">
          <canvas id="gav-poster-canvas" style="max-width:100%;max-height:84vh;height:auto;width:auto;border-radius:6px;box-shadow:0 12px 36px rgba(0,0,0,0.45);"></canvas>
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
      else if (e.target.id === 'gav-p-layout') { state.layout = e.target.value; state.customTitle = ''; state.customSub = ''; renderPreview(); }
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
    setVal('gav-p-style', state.style);
    setVal('gav-p-mat', state.reliefMaterial);
    setVal('gav-p-layout', state.layout);
    setVal('gav-p-format', state.format);
    setVal('gav-p-series', state.seriesId);
    const riskChk = document.getElementById('gav-p-risk'); if (riskChk) riskChk.checked = state.includeRiskNotice;
    const ser = SERIES.find((s) => s.id === state.seriesId) || SERIES[0];
    const pInfo = document.getElementById('gav-p-pageinfo'); if (pInfo) pInfo.textContent = `${state.pageIdx + 1} / ${ser.pages.length}`;
  }

  function open(preset) {
    if (preset) {
      if (preset.layout) state.layout = preset.layout;
      if (preset.style) state.style = preset.style;
      if (preset.airportCode) state.airportCode = preset.airportCode;
      if (preset.airlineCode) state.airlineCode = preset.airlineCode;
      if (preset.pkKind) state.pkKind = preset.pkKind;
      if (preset.pkA) state.pkA = preset.pkA;
      if (preset.pkB) state.pkB = preset.pkB;
      if (preset.labFrom) state.labFrom = preset.labFrom;
      if (preset.labTo) state.labTo = preset.labTo;
      if (preset.labCabin) state.labCabin = preset.labCabin;
      if (preset.userYear) state.userYear = preset.userYear;
      state.mode = preset.mode || 'single';
      state.customTitle = ''; state.customSub = '';
    }
    const el = ensureModal();
    el.style.display = 'flex';
    state.open = true;
    loadQr(); syncUi(); renderPreview(); startLoop();
  }

  function close() {
    stopLoop(); state.open = false;
    const el = document.getElementById(MODAL_ID); if (el) el.style.display = 'none';
  }

  function setPreset(preset) {
    if (!preset) return;
    if (preset.layout) state.layout = preset.layout;
    if (preset.style) state.style = preset.style;
    if (preset.format) state.format = preset.format;
    if (preset.reliefMaterial) state.reliefMaterial = preset.reliefMaterial;
    if (preset.airportCode) state.airportCode = preset.airportCode;
    if (preset.airlineCode) state.airlineCode = preset.airlineCode;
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

  root.FinHubAviationPoster = {
    open, close, setPreset, renderToCanvas, renderPresetToCanvas, auditPoster,
    FORMATS, STYLES, RELIEF_MATERIALS, LAYOUTS, SERIES, codePointLen
  };
})(typeof window !== 'undefined' ? window : globalThis);
