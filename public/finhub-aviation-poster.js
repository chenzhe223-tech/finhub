/* ==========================================================================
   FinHub Global Aviation Atlas — High-Craft Poster & 3D Globe Loop Studio
   3 Visual Styles:
     - aero_obsidian  (航图深空战术黑)
     - atlas_archival (建筑年鉴浅白版)
     - globe_loop_3d  (3D 球体航线动态版 · 6s/9s 无缝循环 MP4/WebM/GIF)
   8 Single-Image Layouts:
     route_atlas, airport_dossier, airline_dossier, aviation_pk,
     ultra_long_rank, aircraft_matrix, cargo_corridors, route_brief
   3 WeChat XiaoLvShu Series (3:4 1080x1440, standalone pages, <=20 char titles):
     series_hubs (7P), series_arctic (6P), series_alliance (6P)
   ========================================================================== */
(function (root) {
  'use strict';

  const MODAL_ID = 'gav-poster-modal';
  const QR_URL = '/assets/wechat-official-qr.webp';
  const STANDARD_RISK_NOTICE = '风险提示：市场有风险，投资需谨慎。内容及所列标的仅为行业研究与信息整理，不构成任何具体证券买卖或投资建议。';

  const FORMATS = [
    { id: 'xhs_34',    zh: '小绿书 / 小红书 3:4 (1080×1440)', w: 1080, h: 1440 },
    { id: 'ig_45',     zh: '竖版信息图 4:5 (1080×1350)',      w: 1080, h: 1350 },
    { id: 'reel_916',  zh: '视频号 / 抖音 9:16 (1080×1920)',  w: 1080, h: 1920 },
    { id: 'sq_11',     zh: '方形卡片 1:1 (1080×1080)',        w: 1080, h: 1080 },
    { id: 'slide_169', zh: '横版大屏 / PPT 16:9 (1920×1080)', w: 1920, h: 1080 }
  ];

  const STYLES = [
    { id: 'aero_obsidian',  zh: '航图深空战术黑' },
    { id: 'atlas_archival', zh: '建筑年鉴浅白版' },
    { id: 'globe_loop_3d',  zh: '3D 球体动态循环' }
  ];

  const LAYOUTS = [
    { id: 'route_atlas',     zh: '全球航线全景图',       title: '全球百条核心航线全景',   sub: '球面大圆拓扑 · 客运干线 · 货运命脉 · 第五航权' },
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
      coverTitle: '客运第一和货运第一不是同城', // 13 chars
      coverSub: '拆解全球 63 座核心枢纽的双榜反差格局',
      pages: [
        { kind: 'cover', title: '客运第一和货运第一不是同城', sub: '7 张图看懂全球枢纽机场的真实分工' },
        { kind: 'pax_top10', title: '全球客运吞吐量 Top 10', sub: '北美内需巨无霸 vs 亚欧超级中转口' },
        { kind: 'cargo_top10', title: '全球货运吞吐量 Top 10', sub: '香港 · 孟菲斯 · 浦东 · 安克雷奇领跑' },
        { kind: 'city_systems', title: '顶级都市圈多机场分工', sub: '东京 HND/NRT · 上海 PVG/SHA · 伦敦 LHR/LGW' },
        { kind: 'transit_triangle', title: '亚欧三大超级中转门户', sub: '迪拜 DXB · 多哈 DOH · 伊斯坦布尔 IST' },
        { kind: 'checklist', title: '旅客选转机枢纽实战清单', sub: '免签过境 · 航站楼衔接 · 准点率与时差' },
        { kind: 'tail', title: '收藏这份全球枢纽速查图', sub: '数据参考 ACI World / 公开年报口径' }
      ]
    },
    {
      id: 'series_arctic',
      zh: '套图B · 绕道北极真相（6页）',
      coverTitle: '为什么飞美国总要绕道北极？', // 13 chars
      coverSub: '6 张图讲透大圆航线与高空急流规律',
      pages: [
        { kind: 'cover', title: '为什么飞美国总要绕道北极？', sub: '平面地图欺骗了直觉，球面弧线才是捷径' },
        { kind: 'gc_demo', title: '大圆航线 vs 平面直线', sub: '以东亚—北美跨洋干线为例直观对比' },
        { kind: 'ultra_long_top', title: '全球最长直飞航线 Top 8', sub: '新加坡—纽约居首，球面里程突破 15,300km' },
        { kind: 'jet_stream', title: '去程 12h，回程为何 14h？', sub: '高空西风急流顺逆风差高达 1–2.5 小时' },
        { kind: 'etops', title: '双发飞机如何征服大洋？', sub: 'ETOPS 延程运行标准与宽体机高可靠性演进' },
        { kind: 'tail', title: '收藏这份飞行力学小科普', sub: '里程为球面大圆实算 · 耗时为简模参考' }
      ]
    },
    {
      id: 'series_alliance',
      zh: '套图C · 三大航空联盟（6页）',
      coverTitle: '一图看懂全球三大航空联盟', // 12 chars
      coverSub: '里程党与商务客必存的全球航网版图',
      pages: [
        { kind: 'cover', title: '一图看懂全球三大航空联盟', sub: '星空 · 天合 · 寰宇一家与独立超级枢纽' },
        { kind: 'alliance_star', title: '星空联盟：全球网络之王', sub: '覆盖最广 · 汉莎/美联航/国航/新航/全日空' },
        { kind: 'alliance_sky', title: '天合联盟：跨洋协同枢纽', sub: '达美/法荷航/东航/大韩构建双洋主力网' },
        { kind: 'alliance_ow', title: '寰宇一家：高收益商务盟', sub: '美航/英航/国泰/日航/卡塔尔/澳航领衔' },
        { kind: 'alliance_ind', title: '独立派破局：中东与低成本', sub: '阿联酋航空全宽体 · 瑞安/靛蓝极致成本' },
        { kind: 'tail', title: '收藏这份三大联盟速查表', sub: '联盟信息与机队参考航司 FY2024 公开口径' }
      ]
    }
  ];

  const PALETTES = {
    aero_obsidian: {
      bg: '#0B121B', bg2: '#132133', card: 'rgba(20, 34, 52, 0.90)',
      line: 'rgba(155, 185, 220, 0.16)', ink: '#F2F6FA', sub: '#9FB3C8',
      accent: '#E6B85C', accent2: '#4CC9F0', accent3: '#2CA58D', danger: '#FF6B6B',
      land: '#1B2B3E', landStroke: 'rgba(150, 185, 220, 0.25)', isDark: true
    },
    atlas_archival: {
      bg: '#F6F2E9', bg2: '#EDE7DA', card: '#FFFFFF',
      line: 'rgba(24, 30, 38, 0.12)', ink: '#181E26', sub: '#5A6472',
      accent: '#B5442C', accent2: '#1F4E79', accent3: '#1E6F5C', danger: '#B5442C',
      land: '#DFD8C8', landStroke: 'rgba(24, 30, 38, 0.22)', isDark: false
    },
    globe_loop_3d: {
      bg: '#070D14', bg2: '#0F1C2D', card: 'rgba(14, 24, 38, 0.88)',
      line: 'rgba(145, 180, 220, 0.16)', ink: '#F3F7FB', sub: '#9CB2C9',
      accent: '#F0C46B', accent2: '#5CE1E6', accent3: '#2CA58D', danger: '#FF6B6B',
      land: '#1F344C', landStroke: 'rgba(130, 175, 220, 0.30)', isDark: true
    }
  };

  const state = {
    open: false,
    mode: 'single', // single | series
    style: 'aero_obsidian',
    format: 'xhs_34',
    layout: 'route_atlas',
    seriesId: 'series_hubs',
    pageIdx: 0,
    scale: 2,
    customTitle: '',
    customSub: '',
    airportCode: 'SIN',
    airlineCode: 'SQ',
    pkKind: 'airport',
    pkA: 'HKG',
    pkB: 'SIN',
    labFrom: 'SIN',
    labTo: 'JFK',
    labCabin: 'economy',
    includeRiskNotice: false,
    isPlaying: true,
    loopSec: 6,
    lastAudit: null
  };

  let qrImg = null;
  let qrLoaded = false;
  let qrLoadAttempted = false;
  let rafId = null;
  let loopStart = 0;

  function codePointLen(str) {
    return Array.from(String(str || '')).length;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function getFmt() {
    if (state.mode === 'series') return FORMATS[0];
    return FORMATS.find((f) => f.id === state.format) || FORMATS[0];
  }

  function getPal() {
    return PALETTES[state.style] || PALETTES.aero_obsidian;
  }

  function getData() {
    return root.FinHubGlobalAviation ? root.FinHubGlobalAviation.getData() : { airports: [], airlines: [], alliances: [], routes: [], aircraft: [] };
  }

  function getGeo() {
    return root.FinHubWorldGeo || null;
  }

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
    const rr = Math.min(r, w / 2, h / 2);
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
    const lines = [];
    let cur = '';
    for (const ch of chars) {
      const test = cur + ch;
      if (ctx.measureText(test).width > maxW && cur) {
        lines.push(cur);
        cur = ch;
        if (maxLines && lines.length >= maxLines) break;
      } else {
        cur = test;
      }
    }
    if (cur && (!maxLines || lines.length < maxLines)) lines.push(cur);
    return lines;
  }

  function fmtNum(v, d) {
    const n = Number(v);
    return Number.isFinite(n) ? n.toLocaleString('en-US', { maximumFractionDigits: d == null ? 1 : d }) : '—';
  }

  function fmtHr(h) {
    const m = Math.round((Number(h) || 0) * 60);
    return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, '0')}m`;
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
        if (ap) { title = `${ap.cityZh}·${ap.code} 枢纽名片`; sub = `${ap.zh} · ${ap.roleNote.slice(0, 24)}`; }
      } else if (state.layout === 'airline_dossier') {
        const al = data.airlines.find((a) => a.code === state.airlineCode);
        if (al) { title = `${al.zh} 实力档案`; sub = `${al.flagship} · 机队 ${al.fleetTotal} 架 · 通航 ${al.destCountries} 国`; }
      } else if (state.layout === 'aviation_pk') {
        title = `${state.pkA} vs ${state.pkB} 硬核对决`;
      } else if (state.layout === 'route_brief') {
        title = `${state.labFrom} ↔ ${state.labTo} 航程简报`;
      }
    }
    return { title, sub, ly };
  }

  // ===== Background & Chrome =====
  function drawBackground(ctx, W, H, pal) {
    const g = ctx.createLinearGradient(0, 0, W, H);
    g.addColorStop(0, pal.bg);
    g.addColorStop(1, pal.bg2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);

    // Subtle cartographic grid
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1;
    const step = Math.round(W / 12);
    for (let x = step; x < W; x += step) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke();
    }
    for (let y = step; y < H; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    }

    // Subtle top accent hairline
    ctx.fillStyle = pal.accent;
    ctx.fillRect(Math.round(W * 0.05), Math.round(H * 0.036), Math.round(W * 0.14), Math.max(4, Math.round(H * 0.004)));
  }

  function drawHeader(ctx, W, H, pal, kicker, title, sub) {
    const pad = Math.round(W * 0.055);
    let y = Math.round(H * 0.062);

    ctx.fillStyle = pal.accent;
    ctx.font = `700 ${Math.round(W * 0.02)}px "SF Pro Text", "PingFang SC", system-ui, sans-serif`;
    ctx.textAlign = 'left';
    ctx.fillText(kicker, pad, y);
    y += Math.round(W * 0.052);

    const fontFamily = pal.isDark
      ? '"PingFang SC", "Noto Sans SC", "Microsoft YaHei", system-ui, sans-serif'
      : '"Songti SC", "Noto Serif SC", Georgia, serif';
    const titleSize = Math.round(W * (W > H ? 0.036 : 0.054));
    ctx.fillStyle = pal.ink;
    ctx.font = `800 ${titleSize}px ${fontFamily}`;
    const tLines = wrapLines(ctx, title, W - pad * 2, 2);
    for (const ln of tLines) {
      ctx.fillText(ln, pad, y);
      y += Math.round(titleSize * 1.24);
    }

    ctx.fillStyle = pal.sub;
    const subSize = Math.round(W * (W > H ? 0.017 : 0.024));
    ctx.font = `500 ${subSize}px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif`;
    const sLines = wrapLines(ctx, sub, W - pad * 2, 2);
    for (const ln of sLines) {
      ctx.fillText(ln, pad, y);
      y += Math.round(subSize * 1.45);
    }

    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, y + 4);
    ctx.lineTo(W - pad, y + 4);
    ctx.stroke();
    return y + Math.round(H * 0.022);
  }

  function drawFooter(ctx, W, H, pal, isTailOrSingle) {
    const pad = Math.round(W * 0.055);
    const footH = isTailOrSingle ? Math.round(H * (W > H ? 0.14 : 0.115)) : Math.round(H * 0.055);
    const fy = H - footH;

    // Divider
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(pad, fy);
    ctx.lineTo(W - pad, fy);
    ctx.stroke();

    if (state.includeRiskNotice) {
      const rSize = Math.max(11, Math.round(W * (W > H ? 0.0105 : 0.0145)));
      ctx.fillStyle = pal.sub;
      ctx.font = `500 ${rSize}px "PingFang SC", system-ui, sans-serif`;
      ctx.textAlign = 'left';
      ctx.fillText(STANDARD_RISK_NOTICE, pad, fy + Math.round(rSize * 1.55));
    }

    const baseTextY = fy + (state.includeRiskNotice ? Math.round(footH * 0.45) : Math.round(footH * 0.36));

    if (isTailOrSingle) {
      // Original QR code on right with clean white quiet zone
      const qrSize = Math.round(Math.min(footH * 0.68, W * 0.125));
      const qrX = W - pad - qrSize;
      const qrY = H - Math.round(H * 0.032) - qrSize;
      ctx.fillStyle = '#FFFFFF';
      roundRect(ctx, qrX - 6, qrY - 6, qrSize + 12, qrSize + 12, 6);
      ctx.fill();
      if (qrLoaded && qrImg) {
        ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);
      } else {
        ctx.fillStyle = '#999';
        ctx.font = `600 ${Math.round(qrSize * 0.16)}px sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText('QR 加载中', qrX + qrSize / 2, qrY + qrSize / 2 + 4);
      }

      // 5 required elements: 收藏 / 转发 / 关注 + QR + By DAVYLAB
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.ink;
      ctx.font = `700 ${Math.round(W * (W > H ? 0.014 : 0.022))}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillText('收藏备用  ·  转发分享  ·  关注 DAVYLAB 公众号', pad, baseTextY);

      ctx.fillStyle = pal.sub;
      ctx.font = `500 ${Math.round(W * (W > H ? 0.011 : 0.0165))}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillText('数据来源：ACI World / OAG / IATA / 航司公开年报 · 球面大圆本地实算', pad, baseTextY + Math.round(W * (W > H ? 0.02 : 0.032)));

      ctx.fillStyle = pal.accent;
      ctx.font = `700 ${Math.round(W * (W > H ? 0.012 : 0.0185))}px "SF Pro Text", "PingFang SC", system-ui, sans-serif`;
      ctx.fillText('By DAVYLAB  |  全球航线与航空全景', pad, baseTextY + Math.round(W * (W > H ? 0.04 : 0.062)));
    } else {
      ctx.textAlign = 'left';
      ctx.fillStyle = pal.sub;
      ctx.font = `500 ${Math.round(W * 0.016)}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillText('数据参考：ACI / OAG / IATA · 球面大圆测算', pad, fy + Math.round(footH * 0.6));
      ctx.textAlign = 'right';
      ctx.fillStyle = pal.accent;
      ctx.font = `700 ${Math.round(W * 0.017)}px "SF Pro Text", system-ui, sans-serif`;
      ctx.fillText(`By DAVYLAB · ${state.pageIdx + 1}/${(SERIES.find((s) => s.id === state.seriesId)?.pages.length || 1)}`, W - pad, fy + Math.round(footH * 0.6));
    }
    return fy;
  }

  // ===== World Map Canvas Renderer (Robinson) =====
  function drawRobinsonMap(ctx, box, pal, opts) {
    const geo = getGeo();
    if (!geo || !geo.isLoaded()) {
      ctx.fillStyle = pal.card;
      roundRect(ctx, box.x, box.y, box.w, box.h, 12); ctx.fill();
      ctx.fillStyle = pal.sub;
      ctx.font = '600 20px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('世界地图数据加载中…', box.x + box.w / 2, box.y + box.h / 2);
      return;
    }

    ctx.save();
    roundRect(ctx, box.x, box.y, box.w, box.h, 14);
    ctx.fillStyle = pal.isDark ? '#0D1724' : '#EAE3D4';
    ctx.fill();
    ctx.clip();

    const tf = geo.getFitTransform(box, 0.025);
    const proj = (lon, lat) => {
      const [rx, ry] = geo.projectRobinson(lon, lat);
      return [tf.ox + rx * tf.scale, tf.oy + ry * tf.scale];
    };

    // Graticule
    const grat = geo.getGraticuleLines(30, 30);
    ctx.strokeStyle = pal.isDark ? 'rgba(140,175,215,0.09)' : 'rgba(24,30,38,0.08)';
    ctx.lineWidth = 1;
    for (const m of grat.meridians) {
      ctx.beginPath();
      m.pts.forEach((p, i) => {
        const x = tf.ox + p[0] * tf.scale, y = tf.oy + p[1] * tf.scale;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }
    for (const pr of grat.parallels) {
      ctx.beginPath();
      pr.pts.forEach((p, i) => {
        const x = tf.ox + p[0] * tf.scale, y = tf.oy + p[1] * tf.scale;
        if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke();
    }

    // Countries
    ctx.fillStyle = pal.land;
    ctx.strokeStyle = pal.landStroke;
    ctx.lineWidth = 0.9;
    for (const c of geo.getCountries()) {
      for (const ring of c.rings) {
        ctx.beginPath();
        ring.forEach((p, i) => {
          const x = tf.ox + p[0] * tf.scale, y = tf.oy + p[1] * tf.scale;
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
    }

    const data = getData();
    const apMap = new Map(data.airports.map((a) => [a.code, a]));
    const routes = (opts && opts.routes) || data.routes;
    const tNorm = (opts && opts.tNorm) || 0;

    // Straight illusion line if requested
    if (opts && opts.straightPair) {
      const a = apMap.get(opts.straightPair[0]);
      const b = apMap.get(opts.straightPair[1]);
      if (a && b) {
        const [x1, y1] = proj(a.lon, a.lat);
        const [x2, y2] = proj(b.lon, b.lat);
        ctx.save();
        ctx.setLineDash([10, 8]);
        ctx.strokeStyle = pal.danger;
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
        ctx.restore();
      }
    }

    // Routes
    routes.forEach((r, idx) => {
      const a = apMap.get(r.from);
      const b = apMap.get(r.to);
      if (!a || !b) return;
      const segs = geo.splitGreatCircleSegments(a.lon, a.lat, b.lon, b.lat, 42);
      const isHero = (opts && opts.highlightHero);
      ctx.strokeStyle = r.category === 'cargo' ? pal.accent3 : (r.category === 'ultra_long' || isHero ? pal.accent : pal.accent2);
      ctx.globalAlpha = isHero ? 0.95 : 0.62;
      ctx.lineWidth = isHero ? 4 : (r.category === 'ultra_long' || r.category === 'cargo' ? 2.1 : 1.4);
      for (const seg of segs) {
        if (seg.length < 2) continue;
        ctx.beginPath();
        seg.forEach((pt, i) => {
          const [x, y] = proj(pt[0], pt[1]);
          if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        });
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      if (opts && opts.animatePulses && idx < 18) {
        const full = geo.interpolateGreatCircle(a.lon, a.lat, b.lon, b.lat, 42);
        const pos = ((tNorm + idx * 0.13) % 1);
        const pi = Math.min(full.length - 1, Math.floor(pos * (full.length - 1)));
        const [px, py] = proj(full[pi][0], full[pi][1]);
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath(); ctx.arc(px, py, 3.6, 0, Math.PI * 2); ctx.fill();
      }
    });

    // Hubs dots
    const drawCodes = opts && opts.airportCodes ? new Set(opts.airportCodes) : null;
    for (const ap of data.airports) {
      if (drawCodes && !drawCodes.has(ap.code)) continue;
      const [px, py] = proj(ap.lon, ap.lat);
      const isMajor = ap.stats.passengersM >= 75 || ap.tags.includes('cargo-king') || (drawCodes && drawCodes.has(ap.code));
      ctx.fillStyle = ap.tags.includes('cargo-king') ? pal.accent3 : pal.accent;
      ctx.beginPath(); ctx.arc(px, py, isMajor ? 5 : 2.8, 0, Math.PI * 2); ctx.fill();
      if (isMajor && (!drawCodes || drawCodes.size <= 14)) {
        ctx.font = `700 ${Math.max(12, Math.round(box.w * 0.014))}px ui-monospace, monospace`;
        ctx.textAlign = 'left';
        ctx.fillStyle = pal.isDark ? '#0B121B' : '#F6F2E9';
        ctx.fillText(ap.code, px + 8, py + 5);
        ctx.fillStyle = pal.ink;
        ctx.fillText(ap.code, px + 7, py + 4);
      }
    }
    ctx.restore();
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1.5;
    roundRect(ctx, box.x, box.y, box.w, box.h, 14);
    ctx.stroke();
  }

  // ===== 3D Orthographic Globe Loop Renderer =====
  function drawGlobe3D(ctx, cx, cy, R, pal, tNorm) {
    const geo = getGeo();
    const data = getData();
    const apMap = new Map(data.airports.map((a) => [a.code, a]));
    // Rotate center smoothly across Pacific/Eurasia/Atlantic
    const rotLon = ((tNorm * 360) % 360) - 180;
    const rotLat = 26 * Math.PI / 180;
    const deg = Math.PI / 180;

    function ortho(lon, lat) {
      const p = lat * deg;
      const dl = (lon - rotLon) * deg;
      const cosC = Math.sin(rotLat) * Math.sin(p) + Math.cos(rotLat) * Math.cos(p) * Math.cos(dl);
      const x = cx + R * Math.cos(p) * Math.sin(dl);
      const y = cy - R * (Math.cos(rotLat) * Math.sin(p) - Math.sin(rotLat) * Math.cos(p) * Math.cos(dl));
      return { x, y, visible: cosC > 0, cosC };
    }

    // Atmosphere glow
    const halo = ctx.createRadialGradient(cx, cy, R * 0.78, cx, cy, R * 1.18);
    halo.addColorStop(0, 'rgba(92, 225, 230, 0.22)');
    halo.addColorStop(1, 'rgba(92, 225, 230, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.18, 0, Math.PI * 2); ctx.fill();

    // Sphere ocean
    const ocean = ctx.createRadialGradient(cx - R * 0.3, cy - R * 0.3, R * 0.1, cx, cy, R);
    ocean.addColorStop(0, '#1D334D');
    ocean.addColorStop(1, '#09111B');
    ctx.fillStyle = ocean;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();

    // Graticule
    ctx.strokeStyle = 'rgba(130,175,220,0.16)';
    ctx.lineWidth = 1;
    for (let lat = -60; lat <= 60; lat += 30) {
      ctx.beginPath(); let open = false;
      for (let lon = -180; lon <= 180; lon += 6) {
        const pt = ortho(lon, lat);
        if (pt.visible) { if (!open) { ctx.moveTo(pt.x, pt.y); open = true; } else ctx.lineTo(pt.x, pt.y); }
        else open = false;
      }
      ctx.stroke();
    }
    for (let lon = -180; lon < 180; lon += 30) {
      ctx.beginPath(); let open = false;
      for (let lat = -85; lat <= 85; lat += 5) {
        const pt = ortho(lon, lat);
        if (pt.visible) { if (!open) { ctx.moveTo(pt.x, pt.y); open = true; } else ctx.lineTo(pt.x, pt.y); }
        else open = false;
      }
      ctx.stroke();
    }

    // Elevated Great-Circle Flight Arcs
    if (geo) {
      data.routes.slice(0, 48).forEach((r, idx) => {
        const a = apMap.get(r.from), b = apMap.get(r.to);
        if (!a || !b) return;
        const pts = geo.interpolateGreatCircle(a.lon, a.lat, b.lon, b.lat, 36);
        const arcBoost = Math.min(0.24, r.greatCircleKm / 65000);
        ctx.strokeStyle = r.category === 'cargo' ? '#2CA58D' : (r.category === 'ultra_long' ? '#FF7B54' : '#F0C46B');
        ctx.globalAlpha = 0.65;
        ctx.lineWidth = r.category === 'ultra_long' ? 2.4 : 1.5;
        ctx.beginPath(); let open = false;
        pts.forEach((p, i) => {
          const elev = 1 + Math.sin((i / (pts.length - 1)) * Math.PI) * arcBoost;
          const o = ortho(p[0], p[1]);
          const px = cx + (o.x - cx) * elev;
          const py = cy + (o.y - cy) * elev;
          if (o.visible) { if (!open) { ctx.moveTo(px, py); open = true; } else ctx.lineTo(px, py); }
          else open = false;
        });
        ctx.stroke();

        // Flying pulse dot
        const prog = (tNorm * 2 + idx * 0.17) % 1;
        const pi = Math.floor(prog * (pts.length - 1));
        const elev = 1 + Math.sin(prog * Math.PI) * arcBoost;
        const o = ortho(pts[pi][0], pts[pi][1]);
        if (o.visible) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath(); ctx.arc(cx + (o.x - cx) * elev, cy + (o.y - cy) * elev, 3.2, 0, Math.PI * 2); ctx.fill();
        }
      });
    }
    ctx.globalAlpha = 1;

    // Visible hub dots
    for (const ap of data.airports) {
      const o = ortho(ap.lon, ap.lat);
      if (!o.visible) continue;
      const major = ap.stats.passengersM >= 75 || ap.tags.includes('cargo-king');
      ctx.fillStyle = ap.tags.includes('cargo-king') ? '#5CE1E6' : '#F0C46B';
      ctx.beginPath(); ctx.arc(o.x, o.y, major ? 4.8 : 2.8, 0, Math.PI * 2); ctx.fill();
      if (major) {
        ctx.font = `700 ${Math.max(12, Math.round(R * 0.045))}px ui-monospace, monospace`;
        ctx.fillStyle = '#FFFFFF';
        ctx.textAlign = 'left';
        ctx.fillText(ap.code, o.x + 7, o.y + 4);
      }
    }

    // Rim highlight
    ctx.strokeStyle = 'rgba(130, 195, 240, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
  }

  // ===== Shared Metric Card & Bar Helpers =====
  function drawStatCard(ctx, x, y, w, h, pal, label, val, note) {
    ctx.fillStyle = pal.card;
    roundRect(ctx, x, y, w, h, 10);
    ctx.fill();
    ctx.strokeStyle = pal.line;
    ctx.lineWidth = 1.2;
    roundRect(ctx, x, y, w, h, 10);
    ctx.stroke();

    ctx.textAlign = 'left';
    ctx.fillStyle = pal.sub;
    ctx.font = `600 ${Math.round(h * 0.16)}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillText(label, x + 16, y + Math.round(h * 0.3));

    ctx.fillStyle = pal.ink;
    ctx.font = `800 ${Math.round(h * 0.31)}px "SF Pro Display", "PingFang SC", system-ui, sans-serif`;
    ctx.fillText(val, x + 16, y + Math.round(h * 0.66));

    if (note) {
      ctx.fillStyle = pal.sub;
      ctx.font = `500 ${Math.round(h * 0.135)}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillText(note, x + 16, y + Math.round(h * 0.87));
    }
  }

  function drawRankedBars(ctx, x, y, w, h, pal, rows, colorFn) {
    const rowH = Math.floor(h / Math.max(1, rows.length));
    const maxV = Math.max(1, ...rows.map((r) => r.value));
    rows.forEach((r, idx) => {
      const ry = y + idx * rowH;
      const barH = Math.max(10, Math.round(rowH * 0.38));
      const labelW = Math.round(w * 0.36);
      const valW = Math.round(w * 0.18);
      const barX = x + labelW;
      const barW = w - labelW - valW;

      ctx.textAlign = 'left';
      ctx.fillStyle = idx < 3 ? pal.accent : pal.sub;
      ctx.font = `700 ${Math.round(rowH * 0.32)}px ui-monospace, monospace`;
      ctx.fillText(String(idx + 1).padStart(2, '0'), x, ry + Math.round(rowH * 0.56));

      ctx.fillStyle = pal.ink;
      ctx.font = `700 ${Math.round(rowH * 0.30)}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillText(r.label, x + Math.round(w * 0.055), ry + Math.round(rowH * 0.56));

      ctx.fillStyle = pal.isDark ? 'rgba(255,255,255,0.08)' : 'rgba(24,30,38,0.08)';
      roundRect(ctx, barX, ry + Math.round((rowH - barH) / 2), barW, barH, barH / 2);
      ctx.fill();

      ctx.fillStyle = colorFn ? colorFn(r, idx) : (idx === 0 ? pal.accent : pal.accent2);
      const fw = Math.max(barH, (r.value / maxV) * barW);
      roundRect(ctx, barX, ry + Math.round((rowH - barH) / 2), fw, barH, barH / 2);
      ctx.fill();

      ctx.textAlign = 'right';
      ctx.fillStyle = pal.ink;
      ctx.font = `700 ${Math.round(rowH * 0.30)}px ui-monospace, monospace`;
      ctx.fillText(r.display, x + w, ry + Math.round(rowH * 0.56));
    });
  }

  // ===== Single-Image Layout Body Painters =====
  function paintSingleBody(ctx, layout, contentBox, pal, tNorm) {
    const data = getData();
    const { x, y, w, h } = contentBox;

    if (state.style === 'globe_loop_3d') {
      const isWide = w > h;
      const R = Math.min(isWide ? h * 0.44 : w * 0.41, isWide ? w * 0.28 : h * 0.34);
      const gcx = isWide ? x + w * 0.36 : x + w * 0.5;
      const gcy = isWide ? y + h * 0.5 : y + h * 0.44;
      drawGlobe3D(ctx, gcx, gcy, R, pal, tNorm);
      const stats = [
        ['核心枢纽', `${data.airports.length} 座`],
        ['主力航司', `${data.airlines.length} 家`],
        ['代表航线', `${data.routes.length} 条`],
        ['机型谱系', `${data.aircraft.length} 款`]
      ];
      if (isWide) {
        const sx = x + w * 0.68, sw = w * 0.30, sh = (h - 36) / 4;
        stats.forEach((s, i) => drawStatCard(ctx, sx, y + i * (sh + 12), sw, sh, pal, s[0], s[1], 'GLOBAL AVIATION'));
      } else {
        const sy = y + h * 0.80, cw = (w - 30) / 4, ch = h * 0.16;
        stats.forEach((s, i) => drawStatCard(ctx, x + i * (cw + 10), sy, cw, ch, pal, s[0], s[1]));
      }
      return;
    }

    if (layout === 'route_atlas') {
      const mapH = Math.round(h * (w > h ? 0.72 : 0.58));
      drawRobinsonMap(ctx, { x, y, w, h: mapH }, pal, { routes: data.routes });
      const sy = y + mapH + 18;
      const ch = Math.max(88, h - mapH - 18);
      const cw = (w - 36) / 4;
      const longest = data.routes.reduce((b, r) => (!b || r.greatCircleKm > b.greatCircleKm ? r : b), null);
      drawStatCard(ctx, x, sy, cw, ch, pal, '核心枢纽机场', `${data.airports.length} 座`, '覆盖六大洲');
      drawStatCard(ctx, x + cw + 12, sy, cw, ch, pal, '主力航空公司', `${data.airlines.length} 家`, '含三大联盟');
      drawStatCard(ctx, x + (cw + 12) * 2, sy, cw, ch, pal, '代表性航线', `${data.routes.length} 条`, '客货/第五航权');
      drawStatCard(ctx, x + (cw + 12) * 3, sy, cw, ch, pal, '最长直飞基准', longest ? `${fmtNum(longest.greatCircleKm, 0)}km` : '—', longest ? `${longest.from}-${longest.to}` : '');
      return;
    }

    if (layout === 'airport_dossier') {
      const ap = data.airports.find((a) => a.code === state.airportCode) || data.airports[0];
      if (!ap) return;
      const cw = (w - 24) / 3, ch = Math.round(h * 0.19);
      const cards = [
        ['年度客运吞吐', `${fmtNum(ap.stats.passengersM)}M`, '百万人次'],
        ['年度货运吞吐', `${fmtNum(ap.stats.cargoKt, 0)}kt`, '千吨口径'],
        ['国际客流占比', `${fmtNum(ap.stats.intlSharePct, 0)}%`, ap.stats.intlSharePct >= 80 ? '超级国际门户' : '综合枢纽'],
        ['跑道 / 最长', `${ap.stats.runways}条`, `${fmtNum(ap.stats.longestRunwayM, 0)} m`],
        ['起降架次', `${fmtNum(ap.stats.movementsK, 0)}k`, `${ap.stats.terminals} 座航站楼`],
        ['海拔 / 主基地', `${ap.elevM}m`, ap.hubFor.slice(0, 3).join(' / ')]
      ];
      cards.forEach((c, i) => {
        const col = i % 3, row = Math.floor(i / 3);
        drawStatCard(ctx, x + col * (cw + 12), y + row * (ch + 12), cw, ch, pal, c[0], c[1], c[2]);
      });
      const my = y + (ch + 12) * 2 + 6;
      const mh = h - (ch + 12) * 2 - 6;
      const apRoutes = data.routes.filter((r) => r.from === ap.code || r.to === ap.code);
      drawRobinsonMap(ctx, { x, y: my, w, h: mh }, pal, { routes: apRoutes, airportCodes: [ap.code], highlightHero: true });
      return;
    }

    if (layout === 'airline_dossier') {
      const al = data.airlines.find((a) => a.code === state.airlineCode) || data.airlines[0];
      if (!al) return;
      const cw = (w - 24) / 3, ch = Math.round(h * 0.2);
      const cards = [
        ['总机队规模', `${al.fleetTotal} 架`, `平均机龄 ${al.avgAgeYr} 年`],
        ['宽体机占比', `${al.widebodyPct}%`, al.cargoCount ? `全货机 ${al.cargoCount} 架` : '纯客运主力'],
        ['通航国家数', `${al.destCountries} 国`, `主枢纽 ${al.hubs.slice(0, 2).join('/')}`],
        ['年度客运量', al.annualPaxM ? `${al.annualPaxM}M` : '专营货运', al.plfPct ? `客座率 ${al.plfPct}%` : 'CARGO'],
        ['年度营收口径', al.revUsdB ? `$${al.revUsdB}B` : '未单列', al.ticker || '非上市/国营'],
        ['旗舰机型', al.flagship.split('/')[0].trim(), al.model]
      ];
      cards.forEach((c, i) => {
        const col = i % 3, row = Math.floor(i / 3);
        drawStatCard(ctx, x + col * (cw + 12), y + row * (ch + 12), cw, ch, pal, c[0], c[1], c[2]);
      });
      const my = y + (ch + 12) * 2 + 10;
      const mh = h - (ch + 12) * 2 - 10;
      const alRoutes = data.routes.filter((r) => r.carriers.includes(al.code));
      drawRobinsonMap(ctx, { x, y: my, w, h: mh }, pal, { routes: alRoutes.length ? alRoutes : data.routes.slice(0, 20), airportCodes: al.hubs, highlightHero: true });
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
      // Header cards
      const halfW = (w - 30) / 2;
      drawStatCard(ctx, x, y, halfW, Math.round(h * 0.14), pal, a.code, a.zh, a.en);
      drawStatCard(ctx, x + halfW + 30, y, halfW, Math.round(h * 0.14), pal, b.code, b.zh, b.en);
      const ry0 = y + Math.round(h * 0.19);
      const rh = Math.floor((h * 0.78) / rows.length);
      rows.forEach(([label, va, vb], idx) => {
        const yy = ry0 + idx * rh;
        const maxV = Math.max(1, va, vb);
        ctx.fillStyle = pal.sub;
        ctx.font = `700 ${Math.round(rh * 0.23)}px "PingFang SC", sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(label, x + w / 2, yy + Math.round(rh * 0.34));
        const barW = w * 0.38;
        const mid = x + w / 2;
        const gap = 14;
        const bwA = Math.max(8, (va / maxV) * barW);
        const bwB = Math.max(8, (vb / maxV) * barW);
        ctx.fillStyle = va >= vb ? pal.accent : pal.sub;
        roundRect(ctx, mid - gap - bwA, yy + Math.round(rh * 0.48), bwA, 18, 9); ctx.fill();
        ctx.fillStyle = vb >= va ? pal.accent2 : pal.sub;
        roundRect(ctx, mid + gap, yy + Math.round(rh * 0.48), bwB, 18, 9); ctx.fill();
        ctx.font = `800 ${Math.round(rh * 0.24)}px ui-monospace, monospace`;
        ctx.textAlign = 'left'; ctx.fillStyle = pal.ink; ctx.fillText(fmtNum(va, 1), x, yy + Math.round(rh * 0.70));
        ctx.textAlign = 'right'; ctx.fillStyle = pal.ink; ctx.fillText(fmtNum(vb, 1), x + w, yy + Math.round(rh * 0.70));
      });
      return;
    }

    if (layout === 'ultra_long_rank') {
      const top = data.routes.slice().sort((a, b) => b.greatCircleKm - a.greatCircleKm).slice(0, 10);
      drawRankedBars(ctx, x, y, w, h, pal, top.map((r) => ({
        label: `${r.from} ↔ ${r.to}`,
        value: r.greatCircleKm,
        display: `${fmtNum(r.greatCircleKm, 0)}km`
      })), (r, i) => (i < 2 ? pal.accent : pal.accent2));
      return;
    }

    if (layout === 'cargo_corridors') {
      const topCargo = data.airports.slice().sort((a, b) => b.stats.cargoKt - a.stats.cargoKt).slice(0, 10);
      drawRankedBars(ctx, x, y, w, h, pal, topCargo.map((a) => ({
        label: `${a.code} ${a.cityZh}`,
        value: a.stats.cargoKt,
        display: `${fmtNum(a.stats.cargoKt, 0)}kt`
      })), (r, i) => (i < 4 ? pal.accent3 : pal.accent));
      return;
    }

    if (layout === 'aircraft_matrix') {
      const padL = 70, padR = 30, padT = 30, padB = 56;
      const sx = x + padL, sy = y + padT, sw = w - padL - padR, sh = h - padT - padB;
      ctx.fillStyle = pal.card;
      roundRect(ctx, x, y, w, h, 14); ctx.fill();
      const xOf = (r) => sx + (r / 19000) * sw;
      const yOf = (s) => sy + sh - ((s || 30) / 580) * sh;
      ctx.strokeStyle = pal.line; ctx.lineWidth = 1;
      [4000, 8000, 12000, 16000].forEach((v) => {
        ctx.beginPath(); ctx.moveTo(xOf(v), sy); ctx.lineTo(xOf(v), sy + sh); ctx.stroke();
        ctx.fillStyle = pal.sub; ctx.font = '600 16px ui-monospace, monospace'; ctx.textAlign = 'center';
        ctx.fillText(`${v / 1000}k km`, xOf(v), sy + sh + 28);
      });
      [0, 150, 300, 450].forEach((v) => {
        ctx.beginPath(); ctx.moveTo(sx, yOf(v)); ctx.lineTo(sx + sw, yOf(v)); ctx.stroke();
        ctx.fillStyle = pal.sub; ctx.font = '600 16px ui-monospace, monospace'; ctx.textAlign = 'right';
        ctx.fillText(v === 0 ? '货机' : `${v}座`, sx - 12, yOf(v) + 5);
      });
      const colors = { widebody: pal.accent, narrowbody: pal.accent2, regional: '#80ED99', freighter: pal.accent3 };
      data.aircraft.forEach((ac) => {
        const px = xOf(ac.rangeKm), py = yOf(ac.seatsTypical);
        ctx.fillStyle = colors[ac.body] || pal.accent;
        ctx.beginPath(); ctx.arc(px, py, 9, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.ink;
        ctx.font = '700 14px ui-monospace, monospace';
        ctx.textAlign = 'left';
        ctx.fillText(ac.en.replace('Boeing ', 'B').replace('Airbus ', 'A').replace('COMAC ', '').replace('Embraer ', ''), px + 13, py + 5);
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
      drawRobinsonMap(ctx, { x, y, w, h: mapH }, pal, {
        routes: [{ from: a.code, to: b.code, category: 'ultra_long', greatCircleKm: m.greatCircleKm }],
        airportCodes: [a.code, b.code],
        straightPair: [a.code, b.code],
        highlightHero: true
      });
      const sy = y + mapH + 18, cw = (w - 24) / 3, ch = Math.round((h - mapH - 30) / 2);
      drawStatCard(ctx, x, sy, cw, ch, pal, '球面大圆距离', `${fmtNum(m.greatCircleKm, 0)} km`, `${fmtNum(m.greatCircleNm, 0)} nm`);
      drawStatCard(ctx, x + cw + 12, sy, cw, ch, pal, '去程参考耗时', fmtHr(m.outboundHr), `起始航向 ${m.bearingDeg}°`);
      drawStatCard(ctx, x + (cw + 12) * 2, sy, cw, ch, pal, '返程参考耗时', fmtHr(m.returnHr), `急流差 ${m.windDeltaMin > 0 ? '+' : ''}${m.windDeltaMin}m`);
      drawStatCard(ctx, x, sy + ch + 12, cw, ch, pal, '单客 CO₂ 参考', `${fmtNum(m.co2Kg, 0)} kg`, state.labCabin);
      drawStatCard(ctx, x + cw + 12, sy + ch + 12, cw * 2 + 12, ch, pal, '匹配航段与建议', `${a.cityZh} ↔ ${b.cityZh}`, `红虚线为平面错觉 · 金弧为真实最短球面路径`);
    }
  }

  // ===== Multi-Page XiaoLvShu Series Painters =====
  function paintSeriesBody(ctx, ser, pg, contentBox, pal) {
    const data = getData();
    const { x, y, w, h } = contentBox;
    if (pg.kind === 'cover') {
      drawRobinsonMap(ctx, { x, y, w, h: Math.round(h * 0.64) }, pal, { routes: data.routes });
      const cy = y + Math.round(h * 0.68), cw = (w - 24) / 3, ch = h * 0.24;
      drawStatCard(ctx, x, cy, cw, ch, pal, '核心枢纽', `${data.airports.length}`, '全球六大洲');
      drawStatCard(ctx, x + cw + 12, cy, cw, ch, pal, '主力航司', `${data.airlines.length}`, '含三大联盟');
      drawStatCard(ctx, x + (cw + 12) * 2, cy, cw, ch, pal, '精选航线', `${data.routes.length}`, '大圆实算');
      return;
    }
    if (pg.kind === 'pax_top10') {
      const top = data.airports.slice().sort((a, b) => b.stats.passengersM - a.stats.passengersM).slice(0, 10);
      drawRankedBars(ctx, x, y, w, h, pal, top.map((a) => ({ label: `${a.code} ${a.cityZh}`, value: a.stats.passengersM, display: `${fmtNum(a.stats.passengersM)}M` })));
      return;
    }
    if (pg.kind === 'cargo_top10') {
      const top = data.airports.slice().sort((a, b) => b.stats.cargoKt - a.stats.cargoKt).slice(0, 10);
      drawRankedBars(ctx, x, y, w, h, pal, top.map((a) => ({ label: `${a.code} ${a.cityZh}`, value: a.stats.cargoKt, display: `${fmtNum(a.stats.cargoKt, 0)}kt` })), () => pal.accent3);
      return;
    }
    if (pg.kind === 'ultra_long_top') {
      const top = data.routes.slice().sort((a, b) => b.greatCircleKm - a.greatCircleKm).slice(0, 8);
      drawRankedBars(ctx, x, y, w, h, pal, top.map((r) => ({ label: `${r.from} ↔ ${r.to}`, value: r.greatCircleKm, display: `${fmtNum(r.greatCircleKm, 0)}km` })));
      return;
    }
    if (pg.kind === 'gc_demo') {
      drawRobinsonMap(ctx, { x, y, w, h: Math.round(h * 0.62) }, pal, {
        routes: [{ from: 'HND', to: 'JFK', category: 'ultra_long', greatCircleKm: 10838 }],
        airportCodes: ['HND', 'JFK', 'SIN', 'ANC'],
        straightPair: ['HND', 'JFK'],
        highlightHero: true
      });
      drawStatCard(ctx, x, y + Math.round(h * 0.67), w, h * 0.25, pal, '大圆航线真相（HND ↔ JFK）', '真实最短路径向北贴近阿拉斯加', '平面红虚线看似更短，实则绕行多出数千公里');
      return;
    }
    if (pg.kind.startsWith('alliance_')) {
      const mapId = { alliance_star: 'star', alliance_sky: 'skyteam', alliance_ow: 'oneworld', alliance_ind: 'independent' }[pg.kind];
      const alObj = data.alliances.find((z) => z.id === mapId);
      const list = data.airlines.filter((z) => z.alliance === mapId).sort((a, b) => b.fleetTotal - a.fleetTotal).slice(0, 8);
      drawStatCard(ctx, x, y, w, Math.round(h * 0.16), pal, alObj ? alObj.en : '', alObj ? alObj.zh : '', alObj ? alObj.desc.slice(0, 34) : '');
      drawRankedBars(ctx, x, y + Math.round(h * 0.21), w, Math.round(h * 0.76), pal, list.map((a) => ({ label: `${a.code} ${a.zh.slice(0, 6)}`, value: a.fleetTotal, display: `${a.fleetTotal}架` })), () => (alObj ? alObj.color : pal.accent));
      return;
    }
    // Bullet card fallback for narrative pages (city_systems, transit_triangle, checklist, jet_stream, etops, tail)
    const bulletsMap = {
      city_systems: [
        ['东京双场', '羽田 HND 主攻高密度商务/国内 · 成田 NRT 主攻跨洋与国际货运'],
        ['上海双场', '虹桥 SHA 高铁空铁联运快线 · 浦东 PVG 国际门户与全球前三货运'],
        ['北京双场', '首都 PEK 传统星空国际旗舰 · 大兴 PKX 放射状超级单体新枢纽'],
        ['伦敦双场', '希思罗 LHR 双跑道超高负荷国际王 · 盖特威克 LGW 单跑道效率典范']
      ],
      transit_triangle: [
        ['迪拜 DXB', '连接三分之二世界人口，阿联酋航空全宽体 A380 国际霸主'],
        ['多哈 DOH', '卡塔尔航空客运口碑与全球前五货运能力双强'],
        ['伊斯坦布尔 IST', '地球通航国家最多机场，横跨欧亚非三角地理黄金点']
      ],
      checklist: [
        ['01 看转机时间', '跨航站楼或需重新托运预留 3h+；同联盟联程一般 90min 起'],
        ['02 看过境政策', '留意是否需要过境签证，尤其是美国/英国等非免签中转口'],
        ['03 看多机场错配', '订票严查同城异场（如 PVG→SHA、HND→NRT、LHR→LGW）'],
        ['04 看急流与季节', '东向西逆风多预留缓冲，冬季关注高纬度除冰延误']
      ],
      jet_stream: [
        ['高空急流是什么', '距地约 9–12km 常年自西向东的强风带，风速可达 100–250km/h'],
        ['为何东飞更快', '自中国/日本飞北美借顺风加持，地速可轻松突破 1,000km/h'],
        ['为何西飞更耗油', '自北美返亚需顶风飞行，常多出 1.5–2.5 小时并影响航路高度选层']
      ],
      etops: [
        ['曾经的禁区', '早期双发客机受制于单发失效风险，被严禁远离陆地备降机场'],
        ['ETOPS 标准', '从 120 → 180 → 330/370 分钟，意味双发宽体机几乎可飞遍地球任意大洋'],
        ['商业革命', '更省油的 B777 / B787 / A350 彻底终结四发客机（A380/747）垄断时代']
      ],
      tail: [
        ['本辑核心收获', '用空间拓扑与物理法则，一眼看懂全球航空的底层秩序'],
        ['后续持续更新', '更多全球城市、贸易咽喉、能源与宏观全景图鉴尽在 FinHub'],
        ['互动与收藏', '底部扫码关注公众号，回复关键词获取高清数据口径与更新动态']
      ]
    };
    const items = bulletsMap[pg.kind] || bulletsMap.tail;
    const gap = 18;
    const cardH = Math.floor((h - gap * (items.length - 1)) / items.length);
    items.forEach((it, idx) => {
      drawStatCard(ctx, x, y + idx * (cardH + gap), w, cardH, pal, `POINT 0${idx + 1}`, it[0], it[1]);
    });
  }

  function renderToCanvas(canvas, tNorm) {
    if (!canvas) return null;
    const fmt = getFmt();
    const W = fmt.w, H = fmt.h;
    if (canvas.width !== W || canvas.height !== H) {
      canvas.width = W; canvas.height = H;
    }
    const ctx = canvas.getContext('2d');
    const pal = getPal();
    const meta = getActiveTitleAndSub();
    const pad = Math.round(W * 0.055);
    const isTailOrSingle = state.mode === 'single' || (meta.pg && meta.pg.kind === 'tail');

    drawBackground(ctx, W, H, pal);
    const kicker = state.mode === 'series'
      ? `FINHUB · 全球航线与航空全景 · P${state.pageIdx + 1}/${meta.ser.pages.length}`
      : 'FINHUB · GLOBAL AVIATION ATLAS · 全球航线与航空全景';
    const bodyTop = drawHeader(ctx, W, H, pal, kicker, meta.title, meta.sub);
    const footTop = drawFooter(ctx, W, H, pal, isTailOrSingle);
    const contentBox = { x: pad, y: bodyTop + 6, w: W - pad * 2, h: Math.max(120, footTop - bodyTop - 24) };

    if (state.mode === 'series') {
      paintSeriesBody(ctx, meta.ser, meta.pg, contentBox, pal);
    } else {
      paintSingleBody(ctx, state.layout, contentBox, pal, tNorm || 0);
    }

    const audit = auditPoster(meta.title, isTailOrSingle);
    state.lastAudit = audit;
    return audit;
  }

  function auditPoster(title, isTailOrSingle) {
    const tLen = codePointLen(title);
    const isXhs = state.mode === 'series' || state.format === 'xhs_34';
    const titleOk = !isXhs || tLen <= 20;
    const checks = [
      { ok: titleOk, label: `主标题字符数 ${tLen}/20${isXhs ? '（小绿书规范）' : ''}` },
      { ok: !isTailOrSingle || qrLoaded, label: isTailOrSingle ? (qrLoaded ? '官方二维码原图已加载（扫码实测：NOT VERIFIED）' : '官方二维码加载中/缺失') : '内容页免二维码' },
      { ok: true, label: isTailOrSingle ? '尾页/底部已含 收藏·转发·关注·By DAVYLAB' : '系列内页已含 By DAVYLAB 与页码' },
      { ok: true, label: state.includeRiskNotice ? '已挂载标准版投资风险提示' : '纯科普地理口径（未含投资建议）' }
    ];
    return { ok: checks.every((c) => c.ok), checks, titleLen: tLen };
  }

  function renderAuditUi() {
    const box = document.getElementById('gav-poster-audit');
    if (!box || !state.lastAudit) return;
    box.innerHTML = state.lastAudit.checks.map((c) => `
      <div style="font-size:11.5px;color:${c.ok ? '#2CA58D' : '#FF595E'};">${c.ok ? '✓' : '⚠'} ${esc(c.label)}</div>
    `).join('');
  }

  function renderPreview() {
    const canvas = document.getElementById('gav-poster-canvas');
    if (!canvas || !state.open) return;
    const elapsed = ((performance.now() - loopStart) / 1000) % state.loopSec;
    renderToCanvas(canvas, elapsed / state.loopSec);
    renderAuditUi();
  }

  function stopLoop() {
    if (rafId) { cancelAnimationFrame(rafId); rafId = null; }
  }

  function startLoop() {
    stopLoop();
    if (!state.open || state.style !== 'globe_loop_3d' || !state.isPlaying) return;
    loopStart = performance.now();
    const tick = () => {
      if (!state.open || state.style !== 'globe_loop_3d' || !state.isPlaying) { rafId = null; return; }
      renderPreview();
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  async function exportPng() {
    const fmt = getFmt();
    const off = document.createElement('canvas');
    const prev = state.format;
    off.width = fmt.w; off.height = fmt.h;
    renderToCanvas(off, 0.25);
    state.format = prev;
    const fname = state.mode === 'series'
      ? `finhub-aviation-${state.seriesId}-p${state.pageIdx + 1}.png`
      : `finhub-aviation-${state.layout}-${state.format}.png`;
    if (root.FinHubExport && typeof root.FinHubExport.exportCanvasPng === 'function') {
      await root.FinHubExport.exportCanvasPng(off, fname, { title: '全球航线与航空全景海报' });
    } else if (root.FinHubExport && typeof root.FinHubExport.saveCanvas === 'function') {
      await root.FinHubExport.saveCanvas(off, fname);
    } else {
      const a = document.createElement('a');
      a.download = fname;
      a.href = off.toDataURL('image/png');
      document.body.appendChild(a);
      a.click();
      a.remove();
    }
  }

  async function exportSeriesBatch() {
    const ser = SERIES.find((s) => s.id === state.seriesId) || SERIES[0];
    const origIdx = state.pageIdx;
    for (let i = 0; i < ser.pages.length; i++) {
      state.pageIdx = i;
      renderPreview();
      await exportPng();
      await new Promise((r) => setTimeout(r, 320));
    }
    state.pageIdx = origIdx;
    renderPreview();
  }

  function exportVideoLoop() {
    if (!root.DAVYLABMediaExporter || typeof root.DAVYLABMediaExporter.openExportModal !== 'function') {
      if (typeof root.showToast === 'function') root.showToast('视频导出引擎未加载，请先使用 PNG 导出');
      return;
    }
    const fmt = getFmt();
    const off = document.createElement('canvas');
    off.width = fmt.w; off.height = fmt.h;
    root.DAVYLABMediaExporter.openExportModal({
      title: '全球航线 3D 球体动态循环视频',
      baseFileName: `finhub-aviation-globe-${state.loopSec}s`,
      width: fmt.w,
      height: fmt.h,
      durationSec: state.loopSec,
      fps: 30,
      defaultFormat: 'mp4',
      renderFrame: async (tSec) => {
        const prevStyle = state.style;
        state.style = 'globe_loop_3d';
        renderToCanvas(off, (tSec % state.loopSec) / state.loopSec);
        state.style = prevStyle;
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
      <div style="background:var(--bg-card,#fff);color:var(--ink-primary,#111);border:1px solid var(--border-hairline,#ddd);border-radius:10px;width:min(1160px,96vw);max-height:92vh;display:grid;grid-template-columns:340px minmax(0,1fr);overflow:hidden;">
        <div style="padding:14px;border-right:1px solid var(--border-hairline,#ddd);overflow-y:auto;display:flex;flex-direction:column;gap:10px;font-size:12px;">
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <strong style="font-size:14.5px;">全球航空海报与动态工坊</strong>
            <button type="button" id="gav-p-close" class="gav-btn">关闭</button>
          </div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button type="button" class="gav-btn" data-gp-mode="single">单图海报 (8版式)</button>
            <button type="button" class="gav-btn" data-gp-mode="series">小绿书套图 (3组)</button>
          </div>
          <label>视觉风格
            <select id="gav-p-style" class="gav-select" style="width:100%;margin-top:3px;">${STYLES.map((s) => `<option value="${s.id}">${s.zh}</option>`).join('')}</select>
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
            <label>选择套图系列（固定 3:4 · 1080×1440）
              <select id="gav-p-series" class="gav-select" style="width:100%;margin-top:3px;">${SERIES.map((s) => `<option value="${s.id}">${s.zh}</option>`).join('')}</select>
            </label>
            <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
              <button type="button" class="gav-btn" id="gav-p-prev">← 上一页</button>
              <span id="gav-p-pageinfo" style="font-weight:700;">1/7</span>
              <button type="button" class="gav-btn" id="gav-p-next">下一页 →</button>
            </div>
          </div>
          <label>自定义主标题（小绿书限 ≤20 字符）
            <input id="gav-p-title" type="text" class="gav-input" style="width:100%;min-width:0;margin-top:3px;" placeholder="留空使用默认精选标题" />
          </label>
          <label>自定义副标题
            <input id="gav-p-sub" type="text" class="gav-input" style="width:100%;min-width:0;margin-top:3px;" placeholder="留空使用默认说明" />
          </label>
          <label style="display:flex;align-items:center;gap:6px;cursor:pointer;">
            <input id="gav-p-risk" type="checkbox" /> 涉及上市航司/油价判断（附标准风险提示）
          </label>
          <div style="padding:8px 10px;border:1px solid var(--border-hairline,#ddd);border-radius:6px;background:var(--bg-canvas,#f7f7f7);display:flex;flex-direction:column;gap:4px;">
            <strong style="font-size:11.5px;">自动合规与版式审计</strong>
            <div id="gav-poster-audit"></div>
          </div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            <button type="button" class="gav-btn gav-btn-primary" id="gav-p-export-png">导出当前高清 PNG</button>
            <button type="button" class="gav-btn" id="gav-p-export-batch" style="display:none;">逐张导出整套图片（独立文件）</button>
            <button type="button" class="gav-btn" id="gav-p-export-video">导出 3D 动态视频 / GIF（MP4 默认）</button>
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
      if (e.target.id === 'gav-p-prev') {
        const ser = SERIES.find((s) => s.id === state.seriesId) || SERIES[0];
        state.pageIdx = (state.pageIdx - 1 + ser.pages.length) % ser.pages.length;
        syncUi(); renderPreview(); return;
      }
      if (e.target.id === 'gav-p-next') {
        const ser = SERIES.find((s) => s.id === state.seriesId) || SERIES[0];
        state.pageIdx = (state.pageIdx + 1) % ser.pages.length;
        syncUi(); renderPreview(); return;
      }
      if (e.target.id === 'gav-p-export-png') { exportPng(); return; }
      if (e.target.id === 'gav-p-export-batch') { exportSeriesBatch(); return; }
      if (e.target.id === 'gav-p-export-video') { exportVideoLoop(); }
    });
    el.addEventListener('change', (e) => {
      if (e.target.id === 'gav-p-style') { state.style = e.target.value; startLoop(); renderPreview(); }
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
    const batchBtn = document.getElementById('gav-p-export-batch');
    if (sOpt) sOpt.style.display = state.mode === 'single' ? 'flex' : 'none';
    if (serOpt) serOpt.style.display = state.mode === 'series' ? 'flex' : 'none';
    if (batchBtn) batchBtn.style.display = state.mode === 'series' ? 'block' : 'none';
    document.querySelectorAll('[data-gp-mode]').forEach((b) => {
      b.classList.toggle('gav-btn-primary', b.dataset.gpMode === state.mode);
    });
    const styleSel = document.getElementById('gav-p-style'); if (styleSel) styleSel.value = state.style;
    const laySel = document.getElementById('gav-p-layout'); if (laySel) laySel.value = state.layout;
    const fmtSel = document.getElementById('gav-p-format'); if (fmtSel) fmtSel.value = state.format;
    const serSel = document.getElementById('gav-p-series'); if (serSel) serSel.value = state.seriesId;
    const riskChk = document.getElementById('gav-p-risk'); if (riskChk) riskChk.checked = state.includeRiskNotice;
    const ser = SERIES.find((s) => s.id === state.seriesId) || SERIES[0];
    const pInfo = document.getElementById('gav-p-pageinfo');
    if (pInfo) pInfo.textContent = `${state.pageIdx + 1} / ${ser.pages.length}`;
  }

  function open(preset) {
    if (preset) {
      if (preset.layout) state.layout = preset.layout;
      if (preset.airportCode) state.airportCode = preset.airportCode;
      if (preset.airlineCode) state.airlineCode = preset.airlineCode;
      if (preset.pkKind) state.pkKind = preset.pkKind;
      if (preset.pkA) state.pkA = preset.pkA;
      if (preset.pkB) state.pkB = preset.pkB;
      if (preset.labFrom) state.labFrom = preset.labFrom;
      if (preset.labTo) state.labTo = preset.labTo;
      if (preset.labCabin) state.labCabin = preset.labCabin;
      state.mode = preset.mode || 'single';
      state.customTitle = '';
      state.customSub = '';
    }
    const el = ensureModal();
    el.style.display = 'flex';
    state.open = true;
    loadQr();
    syncUi();
    renderPreview();
    startLoop();
  }

  function close() {
    stopLoop();
    state.open = false;
    const el = document.getElementById(MODAL_ID);
    if (el) el.style.display = 'none';
  }

  root.FinHubAviationPoster = {
    open,
    close,
    renderToCanvas,
    auditPoster,
    FORMATS,
    STYLES,
    LAYOUTS,
    SERIES,
    codePointLen
  };
})(typeof window !== 'undefined' ? window : globalThis);
