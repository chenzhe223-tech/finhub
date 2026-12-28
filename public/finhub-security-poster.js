/* FinHub Global Security & Four-Flow AI Radar — 6-Layout Poster Engine
 * Layouts:
 *   1. radar_overview     — 全球四流安全态势图总览 (GSRI + 4流 + 叠加地图 + 共振警报)
 *   2. theaters_6         — 6 大热点战区评估矩阵
 *   3. trade_chokepoints  — 贸易流与 6 大海运咽喉
 *   4. capital_safe_haven — 资金流与避险脉冲 (12 项实时行情)
 *   5. aviation_airspace  — 航班流与 4 大敏感空域 (OpenSky / NOTAM)
 *   6. naval_osint        — 美军舰队 OSINT 公开档案 (10 支 CSG/ARG · 非实时 GPS)
 * Strict Zero-Beige themes, 5 formats (default 3:4 1080x1440 Xiaolvshu/XHS),
 * real-time geometric layout auditor (0 overflow / 0 footer overlap / 0 text collision).
 */
(function () {
  'use strict';

  const QR_URL = '/assets/wechat-official-qr.webp';
  let qrImg = null;
  let qrLoaded = false;

  const FORMATS = [
    { id: 'xhs_34',    zh: '小绿书 / 小红书 3:4 (1080×1440)', w: 1080, h: 1440 },
    { id: 'ig_45',     zh: '图文竖版 4:5 (1080×1350)',        w: 1080, h: 1350 },
    { id: 'reel_916',  zh: '抖音 / 视频号 9:16 (1080×1920)',  w: 1080, h: 1920 },
    { id: 'sq_11',     zh: '方形信息图 1:1 (1080×1080)',      w: 1080, h: 1080 },
    { id: 'slide_169', zh: '横版大屏 / PPT 16:9 (1920×1080)', w: 1920, h: 1080 }
  ];

  const LAYOUTS = [
    {
      id: 'diorama_3d',
      zh: '🏔 3D纸雕动态态势图',
      defaultTitle: '全球安全四流3D纸雕图',
      defaultSub: '6层立体纸雕 · 贸易咽喉 · 避险资金 · 敏感空域 · 美军舰队 OSINT'
    },
    {
      id: 'radar_overview',
      zh: '🌐 全球四流安全态势图',
      defaultTitle: '全球安全四流态势全景图',
      defaultSub: '贸易咽喉 · 避险资金 · 敏感空域 · 美军舰队 OSINT 交叉研判'
    },
    {
      id: 'theaters_6',
      zh: '🎯 6 大热点战区评估',
      defaultTitle: '全球六大热点战区风险榜',
      defaultSub: '中东 · 东欧 · 西太 · 东北亚 · 南亚 · 美洲多流共振评估'
    },
    {
      id: 'trade_chokepoints',
      zh: '🚢 贸易流与6大咽喉',
      defaultTitle: '全球六大海运咽喉风险图',
      defaultSub: '曼德 · 霍尔木兹 · 黑海 · 台海 · 马六甲 · 巴拿马通航监测'
    },
    {
      id: 'capital_safe_haven',
      zh: '💹 资金流与避险脉冲',
      defaultTitle: '全球避险资金流实时脉冲',
      defaultSub: '黄金 · 原油 · VIX · 美元 · 美债 · 军工与信用利差 12 维雷达'
    },
    {
      id: 'aviation_airspace',
      zh: '✈ 航班流与敏感空域',
      defaultTitle: '全球四大敏感空域监测图',
      defaultSub: 'OpenSky 实时在飞偏离 · NOTAM 禁飞绕飞与 GNSS 干扰预警'
    },
    {
      id: 'naval_osint',
      zh: '⚓ 美军舰队 OSINT 档案',
      defaultTitle: '美军航母与舰队公开态势',
      defaultSub: 'USNI / GDELT 公开防务 OSINT 汇总 · 战区级标注（非实时 GPS）'
    }
  ];

  // Strict Zero-Beige palettes (Gallery White + 3 tactical dark themes)
  const THEMES = {
    gallery_white: {
      id: 'gallery_white',
      zh: '画廊极简白',
      isDark: false,
      bg: '#F8F9FA',
      card: '#FFFFFF',
      soft: '#F1F5F9',
      ink: '#111827',
      sub: '#4B5563',
      muted: '#6B7280',
      border: '#E5E7EB',
      accent: '#1D4ED8',
      track: '#E2E8F0',
      mapOcean: '#EDF2F7',
      mapLand: '#D8E2EE',
      mapStroke: '#BAC8DA',
      mapGrid: 'rgba(100,116,139,0.16)',
      up: '#DC2626',
      down: '#059669'
    },
    obsidian_dark: {
      id: 'obsidian_dark',
      zh: '战术黑曜石',
      isDark: true,
      bg: '#0B0D12',
      card: '#141821',
      soft: '#1B2130',
      ink: '#F9FAFB',
      sub: '#D1D5DB',
      muted: '#9CA3AF',
      border: '#262C3A',
      accent: '#60A5FA',
      track: '#232A3A',
      mapOcean: '#0E131F',
      mapLand: '#1E2738',
      mapStroke: '#31405A',
      mapGrid: 'rgba(148,163,184,0.12)',
      up: '#F87171',
      down: '#34D399'
    },
    wallstreet_navy: {
      id: 'wallstreet_navy',
      zh: '华尔街深蓝',
      isDark: true,
      bg: '#0D1624',
      card: '#152236',
      soft: '#1C2D46',
      ink: '#EFF6FF',
      sub: '#CBD5E1',
      muted: '#94A3B8',
      border: '#283C5C',
      accent: '#38BDF8',
      track: '#223452',
      mapOcean: '#0B1320',
      mapLand: '#1E314E',
      mapStroke: '#355078',
      mapGrid: 'rgba(148,163,184,0.14)',
      up: '#FB7185',
      down: '#34D399'
    },
    emerald_tactical: {
      id: 'emerald_tactical',
      zh: '翡翠战略黑',
      isDark: true,
      bg: '#0C1A15',
      card: '#132620',
      soft: '#19322A',
      ink: '#ECFDF5',
      sub: '#A7F3D0',
      muted: '#6EE7B7',
      border: '#23453A',
      accent: '#34D399',
      track: '#1E3A30',
      mapOcean: '#0A1511',
      mapLand: '#1A362C',
      mapStroke: '#2D5949',
      mapGrid: 'rgba(110,231,183,0.12)',
      up: '#F87171',
      down: '#34D399'
    }
  };

  // Stylized world continent polygons matching finhub-global-security.js
  const WORLD_CONTINENTS = [
    [[-168, 66], [-140, 70], [-115, 68], [-82, 62], [-64, 46], [-70, 41], [-81, 25], [-97, 25], [-90, 15], [-79, 9], [-85, 10], [-105, 20], [-117, 32], [-125, 49], [-145, 60]],
    [[-52, 60], [-42, 60], [-20, 72], [-25, 81], [-55, 79], [-58, 68]],
    [[-79, 9], [-62, 10], [-50, 0], [-35, -8], [-40, -22], [-53, -34], [-67, -55], [-74, -50], [-71, -18], [-81, -5]],
    [[-9, 36], [-9, 43], [-2, 48], [2, 51], [8, 54], [12, 58], [22, 69], [42, 68], [58, 62], [44, 48], [38, 45], [29, 41], [23, 37], [15, 38], [12, 44], [5, 43], [-5, 36]],
    [[-6, 50], [1, 51], [-1, 58], [-6, 57]],
    [[-17, 15], [-6, 35], [10, 37], [32, 31], [43, 12], [51, 12], [41, -3], [40, -15], [33, -26], [20, -35], [14, -22], [10, -2], [-5, 5], [-16, 11]],
    [[27, 41], [42, 42], [52, 47], [60, 62], [85, 72], [125, 72], [168, 66], [162, 55], [140, 52], [130, 41], [122, 39], [121, 31], [114, 22], [108, 16], [104, 2], [99, 8], [92, 22], [80, 8], [72, 20], [66, 25], [56, 26], [48, 30], [59, 22], [44, 13], [35, 29], [36, 37]],
    [[130, 31], [136, 34], [141, 38], [145, 44], [140, 42], [134, 35]],
    [[96, 5], [105, -6], [115, -8], [125, -8], [118, 2], [109, 1]],
    [[114, -22], [129, -14], [142, -11], [153, -26], [149, -38], [135, -35], [115, -34]]
  ];

  const TRADE_ROUTES = [
    { id: 'asia-eu', chokepointId: 'bab-el-mandeb', points: [[121.5, 31.2], [114.2, 22.3], [101.2, 2.5], [72.0, 12.0], [43.3, 12.6], [32.3, 30.8], [4.5, 51.9]] },
    { id: 'gulf-asia', chokepointId: 'hormuz', points: [[56.3, 26.5], [68.0, 18.0], [80.0, 6.0], [101.2, 2.5], [119.5, 24.1], [139.7, 35.6]] },
    { id: 'transpacific', chokepointId: 'taiwan-strait', points: [[121.5, 31.2], [139.7, 35.6], [175.0, 38.0], [-145.0, 36.0], [-118.2, 33.7]] },
    { id: 'panama-us', chokepointId: 'panama', points: [[-95.0, 29.0], [-79.7, 9.1], [-105.0, 14.0], [-135.0, 24.0]] },
    { id: 'blacksea-med', chokepointId: 'bosphorus', points: [[33.0, 44.5], [29.1, 41.1], [23.5, 36.0], [14.0, 36.5], [-5.5, 36.0]] }
  ];

  const CAPITAL_ARCS = [
    { from: [105.0, 15.0], to: [-74.0, 40.7] },
    { from: [13.4, 52.5],  to: [8.5, 47.4] },
    { from: [55.3, 25.2],  to: [-0.1, 51.5] },
    { from: [127.0, 37.5], to: [139.7, 35.6] }
  ];

  const spState = {
    layout: 'diorama_3d',
    format: 'xhs_34',
    theme: 'gallery_white',
    dioramaMaterial: 'paper_white', // paper_white | obsidian_relief
    scale: 2,
    customTitle: '',
    customSubtitle: '',
    showTradeLayer: true,
    showAviationLayer: true,
    showNavalLayer: true,
    showCapitalLayer: true,
    isPlaying: true,
    dragPitch: 0,
    dragYaw: 0,
    isRecording: false,
    recordProgress: 0,
    lastAudit: null
  };

  let rafId = null;
  let loopStartMs = 0;
  let boundCanvas = null;

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function unicodeLen(str) { return Array.from(String(str || '')).length; }
  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function ensureQrImage() {
    if (qrImg || typeof Image === 'undefined') return;
    qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.onload = () => {
      qrLoaded = true;
      redrawActiveCanvas();
    };
    qrImg.src = QR_URL;
  }

  function redrawActiveCanvas() {
    if (typeof window === 'undefined') return;
    const stObj = window.state || (window.__finhubBridge && typeof window.__finhubBridge.getState === 'function' ? window.__finhubBridge.getState() : null);
    const mode = stObj && stObj.posterMode;
    if (typeof window.drawPosterCanvas === 'function' && (!mode || mode === 'global_security_full')) {
      window.drawPosterCanvas();
      return;
    }
    const c = typeof document !== 'undefined' ? document.getElementById('poster-canvas') : null;
    if (c) drawPosterCanvas(c, null);
  }

  function getFormatMeta(id) { return FORMATS.find(f => f.id === id) || FORMATS[0]; }
  function getLayoutMeta(id) { return LAYOUTS.find(l => l.id === id) || LAYOUTS[0]; }
  function getThemeMeta(id) { return THEMES[id] || THEMES.gallery_white; }

  function riskColor(score, isDark) {
    const s = Number(score) || 0;
    if (s >= 80) return isDark ? '#F87171' : '#DC2626';
    if (s >= 65) return isDark ? '#FB923C' : '#EA580C';
    if (s >= 45) return isDark ? '#FBBF24' : '#D97706';
    if (s >= 25) return isDark ? '#60A5FA' : '#2563EB';
    return isDark ? '#34D399' : '#059669';
  }

  function rRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r || 0, Math.max(0, w / 2), Math.max(0, h / 2));
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function measureW(ctx, str) {
    const s = String(str == null ? '' : str);
    const m = ctx.measureText(s);
    if (m && typeof m.width === 'number' && Number.isFinite(m.width) && m.width > 0) return m.width;
    const fm = /(\d+(?:\.\d+)?)px/.exec(ctx.font || '');
    const px = fm ? parseFloat(fm[1]) : 14;
    let w = 0;
    for (const ch of s) w += ch.charCodeAt(0) > 127 ? px * 1.0 : px * 0.56;
    return w;
  }

  function fontPx(ctx) {
    const m = /(\d+(?:\.\d+)?)px/.exec(ctx.font || '');
    return m ? parseFloat(m[1]) : 14;
  }

  function fitTxt(ctx, text, maxW) {
    const s = String(text == null ? '' : text);
    if (maxW <= 4) return '';
    if (measureW(ctx, s) <= maxW) return s;
    const chars = Array.from(s);
    while (chars.length > 1 && measureW(ctx, chars.join('') + '…') > maxW) chars.pop();
    return chars.join('') + '…';
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const s = String(text == null ? '' : text).trim();
    if (!s || maxW <= 8 || maxLines <= 0) return [];
    const lines = [];
    let cur = '';
    for (const ch of Array.from(s)) {
      if (ch === '\n') {
        lines.push(cur);
        cur = '';
        if (lines.length >= maxLines) break;
        continue;
      }
      if (measureW(ctx, cur + ch) > maxW && cur.length > 0) {
        if (lines.length === maxLines - 1) {
          lines.push(fitTxt(ctx, cur + ch, maxW));
          cur = '';
          break;
        }
        lines.push(cur);
        cur = ch;
      } else {
        cur += ch;
      }
    }
    if (cur && lines.length < maxLines) lines.push(fitTxt(ctx, cur, maxW));
    return lines;
  }

  // ==================== Strict Geometric Quality Auditor ====================
  function createAuditor(W, H, padX, contentBottom) {
    const boxes = [];
    const hOverflows = [];
    const footerOverlaps = [];
    const textCollisions = [];

    function addTextBox(ctx, text, x, baselineY, opts = {}) {
      const s = String(text == null ? '' : text);
      if (!s) return;
      const align = opts.align || ctx.textAlign || 'left';
      const w = measureW(ctx, s);
      const h = fontPx(ctx) * 1.08;
      let bx = x;
      if (align === 'right') bx = x - w;
      else if (align === 'center') bx = x - w / 2;
      const by = baselineY - h * 0.82;
      const group = opts.group || `g_${boxes.length}`;
      const maxX = typeof opts.maxX === 'number' ? opts.maxX : (W - padX + 2);
      const minX = typeof opts.minX === 'number' ? opts.minX : (padX - 2);

      if (bx < minX - 1 || bx + w > maxX + 1) {
        hOverflows.push({ label: s.slice(0, 28), bx: Math.round(bx), right: Math.round(bx + w), minX: Math.round(minX), maxX: Math.round(maxX), group });
      }
      if (!opts.inFooter && by + h > contentBottom + 2) {
        footerOverlaps.push({ label: s.slice(0, 28), bottom: Math.round(by + h), limit: Math.round(contentBottom), group });
      }
      boxes.push({ x: bx, y: by, w, h, group, label: s.slice(0, 24), inFooter: Boolean(opts.inFooter) });
    }

    function drawTrackedText(ctx, text, x, y, maxW, opts = {}) {
      const align = opts.align || 'left';
      const prevAlign = ctx.textAlign;
      ctx.textAlign = align;
      const out = typeof maxW === 'number' ? fitTxt(ctx, text, maxW) : String(text == null ? '' : text);
      ctx.fillText(out, x, y);
      const minX = typeof opts.minX === 'number' ? opts.minX : (align === 'right' && typeof maxW === 'number' ? x - maxW : (align === 'center' && typeof maxW === 'number' ? x - maxW / 2 : x));
      const maxX = typeof opts.maxX === 'number' ? opts.maxX : (align === 'right' ? x : (align === 'center' && typeof maxW === 'number' ? x + maxW / 2 : (typeof maxW === 'number' ? x + maxW : W - padX)));
      addTextBox(ctx, out, x, y, { align, group: opts.group, inFooter: opts.inFooter, minX: minX - 2, maxX: maxX + 2 });
      ctx.textAlign = prevAlign;
      return out;
    }

    function drawTrackedParagraph(ctx, text, x, startY, maxW, lineH, maxLines, opts = {}) {
      const lines = wrapLines(ctx, text, maxW, maxLines);
      let y = startY;
      lines.forEach((ln, idx) => {
        drawTrackedText(ctx, ln, x, y, maxW, {
          group: `${opts.group || 'para'}_L${idx}`,
          inFooter: opts.inFooter,
          minX: x - 2,
          maxX: x + maxW + 2
        });
        y += lineH;
      });
      return { linesCount: lines.length, endY: y };
    }

    function summarize(title) {
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i], b = boxes[j];
          if (a.group === b.group) continue;
          const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
          const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
          if (ox > 2.5 && oy > 2.5) {
            textCollisions.push({ a: a.label, b: b.label, ox: Math.round(ox), oy: Math.round(oy) });
          }
        }
      }
      return {
        ok: hOverflows.length === 0 && footerOverlaps.length === 0 && textCollisions.length === 0,
        width: W,
        height: H,
        boxCount: boxes.length,
        titleChars: unicodeLen(title),
        hOverflows,
        footerOverlaps,
        textCollisions
      };
    }

    return { addTextBox, drawTrackedText, drawTrackedParagraph, summarize };
  }

  // ==================== Data Resolution ====================
  function getSnapshot(overrideSnap) {
    if (overrideSnap && overrideSnap.gsri) return overrideSnap;
    if (typeof window !== 'undefined' && window.FinHubGlobalSecurity && typeof window.FinHubGlobalSecurity.getState === 'function') {
      const st = window.FinHubGlobalSecurity.getState();
      if (st && st.snapshot && st.snapshot.gsri) return st.snapshot;
    }
    return {
      fetchedAt: '实时基线快照',
      gsri: {
        compositeScore: 54,
        alert: { code: 'L3', label: '区域戒备', labelEn: 'ELEVATED' },
        pillars: { trade: 56, capital: 46, aviation: 55, naval: 58 },
        theaters: [
          { id: 'middle-east', name: '中东 · 红海与波斯湾', riskScore: 68, alert: { code: 'L4', label: '高度紧张' }, convergenceCount: 3, activePillars: ['贸易咽喉承压', '空域绕飞/禁飞', '美军前沿部署(2支)'], deployedVessels: ['CVN-72 亚伯拉罕·林肯号', 'CVN-75 哈里·杜鲁门号'], focus: '红海商船安全、霍尔木兹油运与第5/6舰队部署', assetsAffected: ['布伦特原油', '集装箱运价', '黄金'] },
          { id: 'eastern-europe', name: '东欧 · 黑海与俄乌战区', riskScore: 64, alert: { code: 'L3', label: '区域戒备' }, convergenceCount: 2, activePillars: ['贸易咽喉承压', '空域绕飞/禁飞'], deployedVessels: ['LHD-1 黄蜂号两栖戒备群'], focus: '黑海粮油航道、东欧禁飞空域与欧洲防务溢价', assetsAffected: ['欧洲天然气', '粮食大宗', '防务板块'] },
          { id: 'west-pacific', name: '西太 · 台海与南海通道', riskScore: 52, alert: { code: 'L3', label: '区域戒备' }, convergenceCount: 2, activePillars: ['美军前沿部署(3支)', '高频航道监测'], deployedVessels: ['CVN-73 乔治·华盛顿号', 'CVN-70 卡尔·文森号'], focus: '台湾海峡与马六甲航运、第7舰队巡航与芯片供应链', assetsAffected: ['半导体供应链', '跨太平洋航运'] },
          { id: 'korean-peninsula', name: '东北亚 · 朝鲜半岛与日本海', riskScore: 46, alert: { code: 'L3', label: '区域戒备' }, convergenceCount: 1, activePillars: ['联合海空演训'], deployedVessels: [], focus: '半岛导弹动态、美日韩联合演训与东北亚航运', assetsAffected: ['韩元/日元', '存储芯片'] },
          { id: 'south-asia', name: '南亚 · 印度洋能源走廊', riskScore: 35, alert: { code: 'L2', label: '常态关注' }, convergenceCount: 0, activePillars: ['能源航道护航'], deployedVessels: [], focus: '印度洋东西能源补给线与南亚安全动态', assetsAffected: ['油轮运价', '大宗商品'] },
          { id: 'americas-panama', name: '美洲 · 巴拿马运河与加勒比', riskScore: 32, alert: { code: 'L2', label: '常态关注' }, convergenceCount: 0, activePillars: ['运河通航监测'], deployedVessels: [], focus: '巴拿马运河通航能力与西半球贸易航线', assetsAffected: ['美湾 LNG', '北美集装箱'] }
        ]
      },
      resonanceSignals: [
        { severity: 'HIGH', theater: '中东 · 红海与波斯湾', title: '中东防区呈现 3 流共振监测态', detail: '红海航运绕行、中东空域绕飞与第 5/6 舰队前沿存在形成叠加。' }
      ],
      flows: {
        trade: {
          score: 56,
          sourceLabel: '战略咽喉基线 + 海运实时行情',
          chokepoints: [
            { id: 'bab-el-mandeb', name: '曼德海峡 / 红海航道', lat: 12.6, lon: 43.3, riskScore: 68, statusLabel: '绕行/承压', shareLabel: '~12% 全球海运 · ~30% 集装箱', detourImpact: '绕行好望角增加 10–14 天航程与战争险溢价', recentMentions72h: 5 },
            { id: 'bosphorus', name: '博斯普鲁斯 / 黑海航道', lat: 41.1, lon: 29.1, riskScore: 62, statusLabel: '绕行/承压', shareLabel: '黑海粮食与欧亚原油核心出海口', detourImpact: '黑海水雷与无人艇袭击推升粮食与油轮战争险', recentMentions72h: 4 },
            { id: 'hormuz', name: '霍尔木兹海峡', lat: 26.5, lon: 56.3, riskScore: 58, statusLabel: '重点警戒', shareLabel: '~20% 全球石油与 LNG 海运', detourImpact: '全球原油定价最敏感节点，几乎无等量陆路替代', recentMentions72h: 3 },
            { id: 'taiwan-strait', name: '台湾海峡', lat: 24.1, lon: 119.5, riskScore: 52, statusLabel: '重点警戒', shareLabel: '~40% 主力集装箱船队高频水道', detourImpact: '全球先进半导体与消费电子供应链咽喉', recentMentions72h: 2 },
            { id: 'panama', name: '巴拿马运河', lat: 9.1, lon: -79.7, riskScore: 34, statusLabel: '通航顺畅', shareLabel: '~5% 全球海运 · 美东-亚洲快线', detourImpact: '水位与政策波动影响美湾 LNG 与集装箱运价', recentMentions72h: 1 },
            { id: 'malacca', name: '马六甲海峡', lat: 2.5, lon: 101.2, riskScore: 32, statusLabel: '通航顺畅', shareLabel: '~25% 全球海运 · 东亚能源干线', detourImpact: '东亚原油与工业制成品最核心海上大动脉', recentMentions72h: 1 }
          ]
        },
        capital: {
          score: 46,
          liveCount: 12,
          totalCount: 12,
          regime: { code: 'CAUTIOUS', label: '审慎平衡定价 (Guarded Pricing)' },
          highlights: ['避险资产与风险偏好指标处于温和均衡区间'],
          signals: [
            { id: 'gold', ticker: 'GC=F', name: 'COMEX 黄金', category: '避险核心', riskDir: 'up', unit: '$/oz', price: 2640, chg1dPct: 0.42, chg5dPct: 1.35 },
            { id: 'brent', ticker: 'BZ=F', name: '布伦特原油', category: '能源溢价', riskDir: 'up', unit: '$/bbl', price: 74.2, chg1dPct: 0.65, chg5dPct: 2.1 },
            { id: 'vix', ticker: '^VIX', name: 'CBOE 恐慌 VIX', category: '波动脉冲', riskDir: 'up', unit: 'pts', price: 16.8, chg1dPct: -1.2, chg5dPct: 3.4 },
            { id: 'dxy', ticker: 'DX-Y.NYB', name: '美元指数 DXY', category: '美元回流', riskDir: 'up', unit: 'idx', price: 106.5, chg1dPct: 0.15, chg5dPct: 0.7 },
            { id: 'us10y', ticker: '^TNX', name: '美债 10Y 收益率', category: '主权避险', riskDir: 'down', unit: '%', price: 4.38, chg1dPct: -0.4, chg5dPct: -1.1 },
            { id: 'defense_etf', ticker: 'ITA', name: '美国军工 ETF', category: '军工资金', riskDir: 'up', unit: '$', price: 156.4, chg1dPct: 0.85, chg5dPct: 2.3 },
            { id: 'shipping_etf', ticker: 'BOAT', name: '全球海运 ETF', category: '航运溢价', riskDir: 'up', unit: '$', price: 29.8, chg1dPct: 0.5, chg5dPct: 1.6 },
            { id: 'airlines_etf', ticker: 'JETS', name: '全球航空 ETF', category: '空域承压', riskDir: 'down', unit: '$', price: 23.1, chg1dPct: -0.6, chg5dPct: -1.8 },
            { id: 'hyg', ticker: 'HYG', name: '高收益信用债', category: '信用偏好', riskDir: 'down', unit: '$', price: 79.2, chg1dPct: -0.1, chg5dPct: -0.4 },
            { id: 'tlt', ticker: 'TLT', name: '20Y+ 长久期美债', category: '久期避险', riskDir: 'up', unit: '$', price: 91.5, chg1dPct: 0.35, chg5dPct: 0.9 },
            { id: 'eem', ticker: 'EEM', name: '新兴市场 ETF', category: '跨境撤离', riskDir: 'down', unit: '$', price: 43.4, chg1dPct: -0.3, chg5dPct: -0.9 },
            { id: 'usdchf', ticker: 'CHF=X', name: '美元/瑞郎', category: '传统避险', riskDir: 'down', unit: 'FX', price: 0.886, chg1dPct: -0.12, chg5dPct: -0.5 }
          ]
        },
        aviation: {
          score: 55,
          liveZones: 0,
          totalZones: 4,
          sourceLabel: 'OpenSky ADS-B + NOTAM 安全分级',
          zones: [
            { id: 'easteurope-blacksea', name: '东欧 · 黑海与俄乌空域', bbox: { lamin: 41, lomin: 24, lamax: 53, lomax: 42 }, baselineFlights: 260, liveFlights: null, deviationPct: null, notamLevel: 1, notamLabel: 'Level 1 · 禁飞核心区', riskScore: 76, notamNote: '乌克兰及交火边境持续禁飞，欧亚航线长期绕道黑海西南缘与高加索走廊' },
            { id: 'mideast-gulf', name: '中东 · 波斯湾与红海空域', bbox: { lamin: 12, lomin: 34, lamax: 32, lomax: 58 }, baselineFlights: 420, liveFlights: null, deviationPct: null, notamLevel: 2, notamLabel: 'Level 2 · 高危绕飞区', riskScore: 58, notamNote: '也门、叙利亚、伊拉克及红海南部维持绕飞与巡航高度限制' },
            { id: 'east-med', name: '东地中海 · 黎凡特走廊', bbox: { lamin: 30.5, lomin: 27, lamax: 37.5, lomax: 37.5 }, baselineFlights: 290, liveFlights: null, deviationPct: null, notamLevel: 2, notamLabel: 'Level 2 · GNSS 干扰区', riskScore: 56, notamNote: '塞浦路斯至黎凡特沿海常态监测到 GPS 导航欺骗干扰' },
            { id: 'westpac-taiwan', name: '西太 · 台海与东海走廊', bbox: { lamin: 18, lomin: 115, lamax: 31, lomax: 129 }, baselineFlights: 540, liveFlights: null, deviationPct: null, notamLevel: 3, notamLabel: 'Level 3 · 高频监测区', riskScore: 34, notamNote: '全球最繁忙商路之一，重点观测演训期间临时 NOTAM 禁航区偏离' }
          ],
          recentAlerts: []
        },
        naval: {
          score: 58,
          deployedCarriersCount: 4,
          deployedTotalCount: 6,
          sourceLabel: 'USNI News RSS + GDELT 公开防务 OSINT（战区级）',
          vessels: [
            { hull: 'CVN-73', name: '乔治·华盛顿号', nameEn: 'USS George Washington', type: 'CSG', fleet: '7th', homeport: '日本横须贺', region: '西太平洋 / 东海-菲律宾海', status: '前沿战备巡航', statusLevel: 'deployed', lat: 27.5, lon: 133.5 },
            { hull: 'CVN-72', name: '亚伯拉罕·林肯号', nameEn: 'USS Abraham Lincoln', type: 'CSG', fleet: '5th', homeport: '美国圣迭戈', region: '阿拉伯海 / 阿曼湾 (CENTCOM)', status: '海外战区部署', statusLevel: 'deployed', lat: 18.8, lon: 60.5 },
            { hull: 'CVN-75', name: '哈里·杜鲁门号', nameEn: 'USS Harry S. Truman', type: 'CSG', fleet: '6th', homeport: '美国诺福克', region: '东地中海 / 红海机动区', status: '海外战区部署', statusLevel: 'deployed', lat: 34.2, lon: 24.5 },
            { hull: 'CVN-70', name: '卡尔·文森号', nameEn: 'USS Carl Vinson', type: 'CSG', fleet: '7th', homeport: '美国圣迭戈', region: '南海 / 菲律宾海机动区', status: '印太前沿巡航', statusLevel: 'deployed', lat: 16.5, lon: 124.5 },
            { hull: 'CVN-78', name: '杰拉尔德·福特号', nameEn: 'USS Gerald R. Ford', type: 'CSG', fleet: '2nd', homeport: '美国诺福克', region: '大西洋 / 东海岸战备演训', status: '战备演训 / 机动待命', statusLevel: 'underway', lat: 35.8, lon: -70.5 },
            { hull: 'CVN-71', name: '西奥多·罗斯福号', nameEn: 'USS Theodore Roosevelt', type: 'CSG', fleet: '3rd', homeport: '美国圣迭戈', region: '东太平洋 / 美西演训海域', status: '轮换休整 / 战备训练', statusLevel: 'underway', lat: 32.0, lon: -121.0 },
            { hull: 'CVN-68', name: '尼米兹号', nameEn: 'USS Nimitz', type: 'CSG', fleet: '3rd', homeport: '美国布雷默顿', region: '美西母港 / 太平洋机动', status: '母港维护 / 战备评估', statusLevel: 'inport', lat: 45.5, lon: -126.5 },
            { hull: 'CVN-69', name: '艾森豪威尔号', nameEn: 'USS Dwight D. Eisenhower', type: 'CSG', fleet: '2nd', homeport: '美国诺福克', region: '弗吉尼亚母港整修', status: '周期性船厂维护', statusLevel: 'inport', lat: 37.2, lon: -76.0 },
            { hull: 'LHA-6', name: '美利坚号两栖戒备群', nameEn: 'USS America ARG', type: 'ARG', fleet: '7th', homeport: '日本佐世保', region: '东海 / 冲绳周边', status: '前沿两栖巡航', statusLevel: 'deployed', lat: 26.2, lon: 127.8 },
            { hull: 'LHD-1', name: '黄蜂号两栖戒备群', nameEn: 'USS Wasp ARG', type: 'ARG', fleet: '6th', homeport: '美国诺福克', region: '地中海 / 欧洲前沿', status: '前沿两栖战备', statusLevel: 'deployed', lat: 35.5, lon: 15.0 }
          ]
        }
      }
    };
  }

  // ==================== Header & DAVYLAB Compliant Footer ====================
  function drawHeaderAndFooter(ctx, pal, W, H, padX, title, subtitle, snap, auditor) {
    // Background fill + subtle tactical grid for dark themes
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    if (pal.isDark) {
      ctx.strokeStyle = 'rgba(255,255,255,0.025)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 32) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 0; gy < H; gy += 32) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
    }

    const innerW = W - padX * 2;
    const isWide = W > H;
    const isCompact = H <= 1120;

    // Top accent bar
    ctx.fillStyle = pal.accent;
    ctx.fillRect(padX, 24, 92, 4);
    ctx.fillStyle = pal.border;
    ctx.fillRect(padX + 100, 25, innerW - 100, 1.5);

    // Kicker row
    const kickerY = 48;
    ctx.fillStyle = pal.accent;
    ctx.font = '700 13px "Inter", "PingFang SC", sans-serif';
    auditor.drawTrackedText(ctx, 'FINHUB · GLOBAL SECURITY & FOUR-FLOW AI RADAR', padX, kickerY, innerW * 0.62, { group: 'hdr_kicker' });

    ctx.fillStyle = pal.muted;
    ctx.font = '600 12.5px "Inter", "PingFang SC", sans-serif';
    const tsLabel = `GSRI ${snap.gsri?.compositeScore ?? 54}/100 · ${snap.gsri?.alert?.code || 'L3'} · ${(snap.fetchedAt || '').slice(0, 16)}`;
    auditor.drawTrackedText(ctx, tsLabel, padX + innerW, kickerY, innerW * 0.36, { align: 'right', group: 'hdr_ts' });

    // Main title
    const titlePx = isWide ? 40 : (isCompact ? 34 : 42);
    const titleY = kickerY + (isCompact ? 42 : 48);
    ctx.fillStyle = pal.ink;
    ctx.font = `800 ${titlePx}px "PingFang SC", "Microsoft YaHei", "Inter", sans-serif`;
    auditor.drawTrackedText(ctx, title, padX, titleY, innerW, { group: 'hdr_title' });

    // Subtitle
    const subY = titleY + (isCompact ? 26 : 30);
    ctx.fillStyle = pal.sub;
    ctx.font = `500 ${isCompact ? 15 : 16.5}px "PingFang SC", "Microsoft YaHei", "Inter", sans-serif`;
    auditor.drawTrackedText(ctx, subtitle, padX, subY, innerW, { group: 'hdr_sub' });

    const bodyTop = subY + (isCompact ? 18 : 24);

    // Footer (DAVYLAB 5 elements + QR quiet zone)
    const footerH = isCompact ? 104 : 118;
    const footerTop = H - footerH;
    const bodyBottom = footerTop - 16;

    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, footerTop);
    ctx.lineTo(padX + innerW, footerTop);
    ctx.stroke();

    const qrBox = isCompact ? 76 : 86;
    const qrX = padX + innerW - qrBox;
    const qrY = footerTop + Math.round((footerH - qrBox) / 2);

    // Pure white quiet-zone container for QR
    ctx.fillStyle = '#FFFFFF';
    rRect(ctx, qrX, qrY, qrBox, qrBox, 10);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    const qPad = 6;
    if (qrImg && qrLoaded) {
      ctx.drawImage(qrImg, qrX + qPad, qrY + qPad, qrBox - qPad * 2, qrBox - qPad * 2);
    } else {
      ctx.fillStyle = '#111827';
      ctx.font = '700 10px monospace';
      ctx.textAlign = 'center';
      ctx.fillText('DAVYLAB', qrX + qrBox / 2, qrY + qrBox / 2 - 2);
      ctx.fillText('公众号 QR', qrX + qrBox / 2, qrY + qrBox / 2 + 12);
      ctx.textAlign = 'left';
    }

    const leftMaxW = innerW - qrBox - 20;
    ctx.fillStyle = pal.ink;
    ctx.font = `700 ${isCompact ? 13 : 14}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    auditor.drawTrackedText(ctx, '收藏 · 转发 · 关注 DAVYLAB 公众号获取四流安全与宏观工具', padX, qrY + (isCompact ? 22 : 26), leftMaxW, { group: 'ftr_cta', inFooter: true });

    ctx.fillStyle = pal.muted;
    ctx.font = `500 ${isCompact ? 11.5 : 12.5}px "PingFang SC", "Microsoft YaHei", sans-serif`;
    auditor.drawTrackedText(ctx, '口径：Yahoo 实时行情 / OpenSky 空域 / USNI & GDELT 公开 OSINT（舰队标注为战区中心，非实时 GPS）', padX, qrY + (isCompact ? 44 : 50), leftMaxW, { group: 'ftr_src', inFooter: true });

    ctx.fillStyle = pal.sub;
    ctx.font = `700 ${isCompact ? 12 : 13}px "Inter", "PingFang SC", sans-serif`;
    auditor.drawTrackedText(ctx, 'FinHub · Global Security AI Radar · By DAVYLAB', padX, qrY + (isCompact ? 66 : 74), leftMaxW, { group: 'ftr_brand', inFooter: true });

    return { bodyTop, bodyBottom, innerW };
  }

  // ==================== Map Helper with Greedy Label Collision Avoidance ====================
  function drawTacticalWorldMap(ctx, pal, x, y, w, h, snap, auditor) {
    ctx.fillStyle = pal.mapOcean;
    rRect(ctx, x, y, w, h, 14);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.2;
    ctx.stroke();

    ctx.save();
    rRect(ctx, x, y, w, h, 14);
    ctx.clip();

    const mapPad = 14;
    const mx0 = x + mapPad;
    const my0 = y + mapPad;
    const mw = w - mapPad * 2;
    const mh = h - mapPad * 2 - 22; // reserve bottom legend bar inside map frame

    const proj = (lon, lat) => {
      const px = mx0 + ((lon + 180) / 360) * mw;
      const py = my0 + ((78 - clamp(lat, -58, 78)) / 136) * mh;
      return [px, py];
    };

    // Grid lines
    ctx.strokeStyle = pal.mapGrid;
    ctx.lineWidth = 0.8;
    for (let lon = -150; lon <= 150; lon += 30) {
      const [gx] = proj(lon, 0);
      ctx.beginPath(); ctx.moveTo(gx, my0); ctx.lineTo(gx, my0 + mh); ctx.stroke();
    }
    for (let lat = -30; lat <= 60; lat += 30) {
      const [, gy] = proj(0, lat);
      ctx.beginPath(); ctx.moveTo(mx0, gy); ctx.lineTo(mx0 + mw, gy); ctx.stroke();
    }

    // Continents
    ctx.fillStyle = pal.mapLand;
    ctx.strokeStyle = pal.mapStroke;
    ctx.lineWidth = 1;
    for (const poly of WORLD_CONTINENTS) {
      ctx.beginPath();
      poly.forEach((pt, idx) => {
        const [px, py] = proj(pt[0], pt[1]);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Layer: Airspace boxes
    const zones = snap.flows?.aviation?.zones || [];
    if (spState.showAviationLayer) {
      for (const z of zones) {
        if (!z.bbox) continue;
        const [x1, y1] = proj(z.bbox.lomin, z.bbox.lamax);
        const [x2, y2] = proj(z.bbox.lomax, z.bbox.lamin);
        const col = z.notamLevel === 1 ? '#DC2626' : z.notamLevel === 2 ? '#D97706' : '#0284C7';
        ctx.fillStyle = col + '22';
        ctx.strokeStyle = col;
        ctx.lineWidth = 1.3;
        ctx.setLineDash([4, 3]);
        rRect(ctx, x1, y1, Math.max(12, x2 - x1), Math.max(12, y2 - y1), 4);
        ctx.fill();
        ctx.stroke();
        ctx.setLineDash([]);
      }
    }

    // Layer: Capital risk-off arcs
    if (spState.showCapitalLayer) {
      const capCol = pal.isDark ? '#A78BFA' : '#7C3AED';
      ctx.strokeStyle = capCol;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      for (const arc of CAPITAL_ARCS) {
        const [x1, y1] = proj(arc.from[0], arc.from[1]);
        const [x2, y2] = proj(arc.to[0], arc.to[1]);
        const cx = (x1 + x2) / 2;
        const cy = Math.min(y1, y2) - Math.min(48, Math.hypot(x2 - x1, y2 - y1) * 0.2);
        ctx.beginPath(); ctx.moveTo(x1, y1); ctx.quadraticCurveTo(cx, cy, x2, y2); ctx.stroke();
        ctx.fillStyle = capCol;
        ctx.beginPath(); ctx.arc(x2, y2, 3.5, 0, Math.PI * 2); ctx.fill();
      }
      ctx.setLineDash([]);
    }

    // Layer: Trade routes & Chokepoints
    const cps = snap.flows?.trade?.chokepoints || [];
    if (spState.showTradeLayer) {
      for (const r of TRADE_ROUTES) {
        const cp = cps.find(c => c.id === r.chokepointId);
        const col = riskColor(cp?.riskScore ?? 50, pal.isDark);
        ctx.strokeStyle = col;
        ctx.globalAlpha = 0.55;
        ctx.lineWidth = 1.7;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        r.points.forEach((pt, idx) => {
          const [px, py] = proj(pt[0], pt[1]);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
      }
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
    }

    // Collect markers + greedy non-overlapping label placement
    const placedLabels = [];
    const labelFontSize = w >= 1200 ? 12.5 : 11;
    ctx.font = `700 ${labelFontSize}px "PingFang SC", "Inter", sans-serif`;

    function placeTag(anchorX, anchorY, text, fgCol, bgCol, preferredDirs, groupName) {
      const tw = measureW(ctx, text);
      const pw = tw + 10;
      const ph = labelFontSize + 7;
      let chosen = null;

      for (const [dx, dy] of preferredDirs) {
        const lx = clamp(anchorX + dx, mx0 + 2, mx0 + mw - pw - 2);
        const ly = clamp(anchorY + dy, my0 + 2, my0 + mh - ph - 2);
        const clash = placedLabels.some(p =>
          lx < p.x + p.w + 4 && lx + pw + 4 > p.x && ly < p.y + p.h + 3 && ly + ph + 3 > p.y
        );
        if (!clash) {
          chosen = { x: lx, y: ly, w: pw, h: ph };
          break;
        }
      }
      if (!chosen) return; // Skip extra label rather than ever causing an overlap!

      placedLabels.push(chosen);
      ctx.fillStyle = bgCol;
      rRect(ctx, chosen.x, chosen.y, chosen.w, chosen.h, 4);
      ctx.fill();
      ctx.strokeStyle = fgCol + '66';
      ctx.lineWidth = 0.9;
      ctx.stroke();

      ctx.fillStyle = fgCol;
      const baseY = chosen.y + labelFontSize + 1.5;
      auditor.drawTrackedText(ctx, text, chosen.x + 5, baseY, tw + 2, {
        group: groupName,
        minX: chosen.x,
        maxX: chosen.x + chosen.w
      });
    }

    // Draw chokepoint dots & smart labels
    const cpDirHints = {
      'bab-el-mandeb': [[-68, 12], [-74, -22], [12, 12]],
      'hormuz':        [[12, -20], [12, 10], [-70, -20]],
      'bosphorus':     [[-80, -22], [12, -22], [-80, 10]],
      'taiwan-strait': [[-78, -20], [-78, 10], [14, -22]],
      'malacca':       [[-76, 12], [12, 12], [-76, -22]],
      'panama':        [[12, -8], [-74, -8], [12, 12]]
    };

    if (spState.showTradeLayer) {
      for (const cp of cps) {
        const [px, py] = proj(cp.lon, cp.lat);
        const col = riskColor(cp.riskScore, pal.isDark);
        ctx.fillStyle = col + '33';
        ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = col;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.arc(px, py, 5.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();

        const shortName = cp.name.split('/')[0].replace('海峡', '').trim();
        const dirs = cpDirHints[cp.id] || [[10, -10], [-70, -10], [10, 10], [-70, 10]];
        placeTag(px, py, `${shortName} ${cp.riskScore}`, pal.ink, pal.card + 'E8', dirs, `map_cp_${cp.id}`);
      }
    }

    // Draw deployed US Naval OSINT diamonds & non-colliding hull tags
    const vessels = (snap.flows?.naval?.vessels || []).filter(v => v.statusLevel === 'deployed');
    if (spState.showNavalLayer) {
      const navCol = pal.isDark ? '#60A5FA' : '#1D4ED8';
      for (const v of vessels) {
        const [px, py] = proj(v.lon, v.lat);
        ctx.fillStyle = navCol;
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.moveTo(px, py - 6.5);
        ctx.lineTo(px + 6.5, py);
        ctx.lineTo(px, py + 6.5);
        ctx.lineTo(px - 6.5, py);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        placeTag(px, py, v.hull, navCol, pal.card + 'EE', [[10, -22], [10, 8], [-58, -22], [-58, 8], [12, -38], [-58, 22]], `map_nav_${v.hull}`);
      }
    }

    // Bottom legend inside map box
    const legY = y + h - 8;
    ctx.fillStyle = pal.muted;
    ctx.font = '600 11px "PingFang SC", "Inter", sans-serif';
    auditor.drawTrackedText(ctx, '● 海运咽喉(风险分)   ▢ 敏感空域(NOTAM)   ◆ 美军舰队(战区OSINT·非实时GPS)   ┄ 避险资金流向', x + 14, legY, w - 28, {
      group: 'map_legend',
      minX: x + 12,
      maxX: x + w - 12
    });

    ctx.restore();
  }

  // ==================== Layout 1: Radar Overview (态势图总览) ====================
  function drawRadarOverview(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const availH = bodyBottom - bodyTop;
    const isWide = W > H;
    const isCompact = H <= 1120;
    const gsri = snap.gsri || {};
    const score = gsri.compositeScore ?? 54;
    const alert = gsri.alert || { code: 'L3', label: '区域戒备' };
    const pillars = gsri.pillars || {};
    const scoreCol = riskColor(score, pal.isDark);

    // Top row: GSRI Hero + 4 Pillars
    const topRowH = isCompact ? 128 : (isWide ? 142 : 156);
    const heroW = isWide ? 340 : 250;
    const gap = 12;

    // GSRI Hero Card
    ctx.fillStyle = pal.card;
    rRect(ctx, padX, bodyTop, heroW, topRowH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = pal.muted;
    ctx.font = '700 11.5px "Inter", "PingFang SC", sans-serif';
    auditor.drawTrackedText(ctx, 'GSRI 全球安全指数', padX + 16, bodyTop + 26, heroW - 32, { group: 'ov_gsri_k' });

    ctx.fillStyle = scoreCol;
    ctx.font = `800 ${isCompact ? 46 : 54}px "Inter", monospace`;
    auditor.drawTrackedText(ctx, String(score), padX + 16, bodyTop + (isCompact ? 78 : 88), 110, { group: 'ov_gsri_v' });

    // Alert badge right of score
    const badgeX = padX + 120;
    const badgeW = heroW - 134;
    ctx.fillStyle = scoreCol + '22';
    rRect(ctx, badgeX, bodyTop + (isCompact ? 44 : 50), badgeW, 30, 8);
    ctx.fill();
    ctx.fillStyle = scoreCol;
    ctx.font = '800 13px "PingFang SC", "Inter", sans-serif';
    auditor.drawTrackedText(ctx, `${alert.code} · ${alert.label}`, badgeX + 8, bodyTop + (isCompact ? 64 : 70), badgeW - 16, { group: 'ov_gsri_badge' });

    ctx.fillStyle = pal.sub;
    ctx.font = '600 11.5px "PingFang SC", sans-serif';
    auditor.drawTrackedText(ctx, '0–100 四流加权综合评分', padX + 16, bodyTop + topRowH - 16, heroW - 32, { group: 'ov_gsri_sub' });

    // 4 Pillar Cards
    const pStartX = padX + heroW + gap;
    const pTotalW = innerW - heroW - gap;
    const pCardW = (pTotalW - gap * 3) / 4;
    const pSpecs = [
      { key: 'trade',    label: '贸易流 25%',   val: pillars.trade ?? 56,    sub: '6大海运咽喉' },
      { key: 'capital',  label: '资金流 25%',   val: pillars.capital ?? 46,  sub: snap.flows?.capital?.regime?.code || 'GUARDED' },
      { key: 'aviation', label: '航班流 20%',   val: pillars.aviation ?? 55, sub: '4大敏感空域' },
      { key: 'naval',    label: '美军舰队 30%', val: pillars.naval ?? 58,    sub: `${snap.flows?.naval?.deployedCarriersCount ?? 4}支航母前沿` }
    ];

    pSpecs.forEach((ps, i) => {
      const px = pStartX + i * (pCardW + gap);
      const col = riskColor(ps.val, pal.isDark);
      ctx.fillStyle = pal.card;
      rRect(ctx, px, bodyTop, pCardW, topRowH, 12);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      ctx.fillStyle = pal.muted;
      ctx.font = '700 11.5px "PingFang SC", "Inter", sans-serif';
      auditor.drawTrackedText(ctx, ps.label, px + 12, bodyTop + 26, pCardW - 24, { group: `ov_p_k_${i}` });

      ctx.fillStyle = col;
      ctx.font = `800 ${isCompact ? 32 : 36}px "Inter", monospace`;
      auditor.drawTrackedText(ctx, String(ps.val), px + 12, bodyTop + (isCompact ? 68 : 74), pCardW - 24, { group: `ov_p_v_${i}` });

      // Progress track
      const barY = bodyTop + (isCompact ? 82 : 90);
      ctx.fillStyle = pal.track;
      rRect(ctx, px + 12, barY, pCardW - 24, 7, 4);
      ctx.fill();
      ctx.fillStyle = col;
      rRect(ctx, px + 12, barY, Math.max(10, (pCardW - 24) * (ps.val / 100)), 7, 4);
      ctx.fill();

      ctx.fillStyle = pal.sub;
      ctx.font = '600 11px "PingFang SC", "Inter", sans-serif';
      auditor.drawTrackedText(ctx, ps.sub, px + 12, bodyTop + topRowH - 16, pCardW - 24, { group: `ov_p_s_${i}` });
    });

    // Bottom Resonance + Top Theaters strip height
    const resStripH = isCompact ? 116 : (H >= 1700 ? 250 : 178);
    const mapY = bodyTop + topRowH + 14;
    const mapH = Math.max(240, availH - topRowH - resStripH - 28);

    drawTacticalWorldMap(ctx, pal, padX, mapY, innerW, mapH, snap, auditor);

    // Resonance Signals & Top 3 Theaters below Map
    const botY = mapY + mapH + 14;
    const botH = Math.max(92, bodyBottom - botY);
    const leftW = Math.round(innerW * 0.56);
    const rightW = innerW - leftW - 12;

    // Left: Resonance Findings card
    ctx.fillStyle = pal.card;
    rRect(ctx, padX, botY, leftW, botH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.accent;
    ctx.font = '800 13px "PingFang SC", "Inter", sans-serif';
    auditor.drawTrackedText(ctx, '⚡ AI 四流交叉共振信号', padX + 16, botY + 26, leftW - 32, { group: 'ov_res_hdr' });

    const sigs = (snap.resonanceSignals || []).slice(0, isCompact ? 1 : 2);
    let sy = botY + 50;
    const sigSlotH = Math.floor((botH - 52) / Math.max(1, sigs.length));
    sigs.forEach((sg, idx) => {
      const sc = sg.severity === 'HIGH' ? pal.up : '#D97706';
      ctx.fillStyle = sc;
      ctx.fillRect(padX + 16, sy - 11, 3.5, Math.max(16, sigSlotH - 12));
      ctx.fillStyle = pal.ink;
      ctx.font = '700 13px "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, sg.title, padX + 28, sy, leftW - 44, { group: `ov_sig_t_${idx}` });
      if (sigSlotH >= 46) {
        ctx.fillStyle = pal.sub;
        ctx.font = '500 11.5px "PingFang SC", sans-serif';
        auditor.drawTrackedParagraph(ctx, sg.detail, padX + 28, sy + 19, leftW - 44, 16, sigSlotH >= 74 ? 2 : 1, { group: `ov_sig_d_${idx}` });
      }
      sy += sigSlotH;
    });

    // Right: Top 3 Hotspots mini-ranking
    const rx = padX + leftW + 12;
    ctx.fillStyle = pal.card;
    rRect(ctx, rx, botY, rightW, botH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '800 13px "PingFang SC", "Inter", sans-serif';
    auditor.drawTrackedText(ctx, '热点战区风险 Top 3', rx + 16, botY + 26, rightW - 32, { group: 'ov_th_hdr' });

    const top3 = (gsri.theaters || []).slice(0, 3);
    const thRowH = Math.floor((botH - 38) / 3);
    top3.forEach((th, idx) => {
      const ty = botY + 46 + idx * thRowH;
      const col = riskColor(th.riskScore, pal.isDark);
      ctx.fillStyle = pal.ink;
      ctx.font = '700 12.5px "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, `${idx + 1}. ${th.name}`, rx + 16, ty, rightW - 96, { group: `ov_th_n_${idx}` });
      ctx.fillStyle = col;
      ctx.font = '800 13px "Inter", monospace';
      auditor.drawTrackedText(ctx, `${th.riskScore}/100`, rx + rightW - 16, ty, 68, { align: 'right', group: `ov_th_s_${idx}` });
      if (thRowH >= 34) {
        ctx.fillStyle = pal.track;
        rRect(ctx, rx + 16, ty + 7, rightW - 32, 5, 3);
        ctx.fill();
        ctx.fillStyle = col;
        rRect(ctx, rx + 16, ty + 7, Math.max(8, (rightW - 32) * (th.riskScore / 100)), 5, 3);
        ctx.fill();
      }
    });
  }

  // ==================== Layout 2: 6 Hotspots Theaters (6 大热点战区) ====================
  function drawTheaters6(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const theaters = (snap.gsri?.theaters || []).slice(0, 6);
    const isWide = W > H;
    const cols = isWide ? 3 : 2;
    const rows = Math.ceil(theaters.length / cols);
    const gap = 14;
    const availH = bodyBottom - bodyTop;
    const cardW = (innerW - gap * (cols - 1)) / cols;
    const cardH = (availH - gap * (rows - 1)) / rows;

    theaters.forEach((th, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const cx = padX + c * (cardW + gap);
      const cy = bodyTop + r * (cardH + gap);
      const col = riskColor(th.riskScore, pal.isDark);

      ctx.fillStyle = pal.card;
      rRect(ctx, cx, cy, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Left risk strip
      ctx.fillStyle = col;
      rRect(ctx, cx, cy + 12, 4, cardH - 24, 2);
      ctx.fill();

      // Header row
      const pad = 18;
      const iw = cardW - pad * 2;
      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${cardH >= 280 ? 18 : 16}px "PingFang SC", "Inter", sans-serif`;
      auditor.drawTrackedText(ctx, `${String(idx + 1).padStart(2, '0')}  ${th.name}`, cx + pad, cy + 32, iw - 92, { group: `th_t_${idx}` });

      // Score pill
      const pillW = 82;
      ctx.fillStyle = col + '22';
      rRect(ctx, cx + cardW - pad - pillW, cy + 14, pillW, 26, 8);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.font = '800 13.5px "Inter", monospace';
      auditor.drawTrackedText(ctx, `${th.riskScore} · ${th.alert?.code || 'L3'}`, cx + cardW - pad - pillW / 2, cy + 31.5, pillW - 8, { align: 'center', group: `th_s_${idx}` });

      // Progress bar
      const barY = cy + 48;
      ctx.fillStyle = pal.track;
      rRect(ctx, cx + pad, barY, iw, 7, 4);
      ctx.fill();
      ctx.fillStyle = col;
      rRect(ctx, cx + pad, barY, Math.max(12, iw * (th.riskScore / 100)), 7, 4);
      ctx.fill();

      // Focus summary
      const focusY = barY + 26;
      ctx.fillStyle = pal.sub;
      ctx.font = `500 ${cardH >= 280 ? 13.5 : 12.5}px "PingFang SC", sans-serif`;
      const maxFocusLines = cardH >= 320 ? 3 : 2;
      const res = auditor.drawTrackedParagraph(ctx, th.focus || '', cx + pad, focusY, iw, cardH >= 280 ? 20 : 18, maxFocusLines, { group: `th_f_${idx}` });

      // Active pillar chips (single clean row, strict overflow check)
      const chipsY = Math.min(cy + cardH - (cardH >= 250 ? 68 : 48), res.endY + 6);
      let bx = cx + pad;
      ctx.font = '600 11.5px "PingFang SC", sans-serif';
      (th.activePillars || []).slice(0, 3).forEach((p, pi) => {
        const tw = measureW(ctx, p);
        const bw = tw + 14;
        if (bx + bw > cx + cardW - pad) return;
        ctx.fillStyle = pal.soft;
        rRect(ctx, bx, chipsY, bw, 23, 6);
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.fillStyle = pal.ink;
        auditor.drawTrackedText(ctx, p, bx + 7, chipsY + 15.5, tw + 2, { group: `th_p_${idx}_${pi}` });
        bx += bw + 6;
      });

      // Bottom line: Naval or Assets affected
      const footY = cy + cardH - 16;
      const assetsStr = `敏感资产：${(th.assetsAffected || []).join(' · ')}`;
      ctx.fillStyle = pal.muted;
      ctx.font = '600 11.5px "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, assetsStr, cx + pad, footY, iw, { group: `th_a_${idx}` });

      if (cardH >= 260 && th.deployedVessels?.length) {
        ctx.fillStyle = pal.accent;
        ctx.font = '600 11.5px "PingFang SC", sans-serif';
        auditor.drawTrackedText(ctx, `OSINT 舰队：${th.deployedVessels.join('、')}`, cx + pad, footY - 22, iw, { group: `th_v_${idx}` });
      }
    });
  }

  // ==================== Layout 3: Trade Chokepoints (贸易流与6大咽喉) ====================
  function drawTradeChokepoints(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const tr = snap.flows?.trade || {};
    const cps = (tr.chokepoints || []).slice(0, 6);
    const isWide = W > H;
    const isCompact = H <= 1120;

    // Top summary banner
    const banH = isCompact ? 68 : 78;
    ctx.fillStyle = pal.card;
    rRect(ctx, padX, bodyTop, innerW, banH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    const trCol = riskColor(tr.score ?? 56, pal.isDark);
    ctx.fillStyle = pal.muted;
    ctx.font = '700 11.5px "PingFang SC", sans-serif';
    auditor.drawTrackedText(ctx, '全球贸易流与海运咽喉综合风险分', padX + 18, bodyTop + 26, innerW * 0.55, { group: 'tr_ban_k' });

    ctx.fillStyle = pal.ink;
    ctx.font = '600 13px "PingFang SC", sans-serif';
    auditor.drawTrackedText(ctx, tr.sourceLabel || '6大战略海运咽喉监测', padX + 18, bodyTop + banH - 16, innerW * 0.72, { group: 'tr_ban_s' });

    ctx.fillStyle = trCol;
    ctx.font = `800 ${isCompact ? 34 : 40}px "Inter", monospace`;
    auditor.drawTrackedText(ctx, `${tr.score ?? 56}/100`, padX + innerW - 18, bodyTop + (isCompact ? 48 : 54), 180, { align: 'right', group: 'tr_ban_v' });

    // 6 Chokepoint cards
    const gridY = bodyTop + banH + 14;
    const gridH = bodyBottom - gridY;
    const cols = isWide ? 3 : 2;
    const rows = Math.ceil(cps.length / cols);
    const gap = 14;
    const cardW = (innerW - gap * (cols - 1)) / cols;
    const cardH = (gridH - gap * (rows - 1)) / rows;

    cps.forEach((cp, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const cx = padX + c * (cardW + gap);
      const cy = gridY + r * (cardH + gap);
      const col = riskColor(cp.riskScore, pal.isDark);
      const pad = 16;
      const iw = cardW - pad * 2;

      ctx.fillStyle = pal.card;
      rRect(ctx, cx, cy, cardW, cardH, 12);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${cardH >= 240 ? 17 : 15.5}px "PingFang SC", sans-serif`;
      auditor.drawTrackedText(ctx, cp.name, cx + pad, cy + 30, iw - 102, { group: `cp_n_${idx}` });

      const badgeW = 94;
      ctx.fillStyle = col + '22';
      rRect(ctx, cx + cardW - pad - badgeW, cy + 13, badgeW, 24, 7);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.font = '800 12px "PingFang SC", "Inter", sans-serif';
      auditor.drawTrackedText(ctx, `${cp.riskScore} · ${cp.statusLabel || ''}`, cx + cardW - pad - badgeW / 2, cy + 29, badgeW - 6, { align: 'center', group: `cp_b_${idx}` });

      // Share label
      ctx.fillStyle = pal.accent;
      ctx.font = '700 12px "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, `战略权重：${cp.shareLabel || ''}`, cx + pad, cy + 54, iw, { group: `cp_sh_${idx}` });

      // Risk progress bar
      const barY = cy + 66;
      ctx.fillStyle = pal.track;
      rRect(ctx, cx + pad, barY, iw, 7, 4);
      ctx.fill();
      ctx.fillStyle = col;
      rRect(ctx, cx + pad, barY, Math.max(10, iw * (cp.riskScore / 100)), 7, 4);
      ctx.fill();

      // Detour impact paragraph
      ctx.fillStyle = pal.sub;
      ctx.font = `500 ${cardH >= 240 ? 13 : 12}px "PingFang SC", sans-serif`;
      const maxL = cardH >= 260 ? 3 : 2;
      auditor.drawTrackedParagraph(ctx, `中断影响：${cp.detourImpact || ''}`, cx + pad, barY + 26, iw, 19, maxL, { group: `cp_imp_${idx}` });

      // Bottom metrics line
      ctx.fillStyle = pal.muted;
      ctx.font = '600 11.5px "PingFang SC", "Inter", sans-serif';
      auditor.drawTrackedText(ctx, `近72h 公开航运事件提及：${cp.recentMentions72h ?? 0} 条`, cx + pad, cy + cardH - 16, iw, { group: `cp_cnt_${idx}` });
    });
  }

  // ==================== Layout 4: Capital Safe-Haven (资金流与避险脉冲) ====================
  function drawCapitalSafeHaven(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const cap = snap.flows?.capital || {};
    const signals = (cap.signals || []).slice(0, 12);
    const isWide = W > H;
    const isCompact = H <= 1120;

    // Regime Banner
    const banH = isCompact ? 76 : 90;
    ctx.fillStyle = pal.card;
    rRect(ctx, padX, bodyTop, innerW, banH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    const capCol = riskColor(cap.score ?? 46, pal.isDark);
    ctx.fillStyle = pal.ink;
    ctx.font = `800 ${isCompact ? 16 : 18}px "PingFang SC", "Inter", sans-serif`;
    auditor.drawTrackedText(ctx, `资金流状态：${cap.regime?.label || '审慎平衡定价'}`, padX + 18, bodyTop + 30, innerW - 180, { group: 'cap_reg_t' });

    ctx.fillStyle = pal.sub;
    ctx.font = '500 12.5px "PingFang SC", sans-serif';
    auditor.drawTrackedText(ctx, (cap.highlights || []).join('；'), padX + 18, bodyTop + banH - 18, innerW - 180, { group: 'cap_reg_h' });

    ctx.fillStyle = capCol;
    ctx.font = `800 ${isCompact ? 34 : 42}px "Inter", monospace`;
    auditor.drawTrackedText(ctx, `${cap.score ?? 46}/100`, padX + innerW - 18, bodyTop + (isCompact ? 50 : 58), 156, { align: 'right', group: 'cap_reg_v' });

    // 12 Signal Cards Grid
    const gridY = bodyTop + banH + 14;
    const gridH = bodyBottom - gridY;
    const cols = isWide ? 4 : 3;
    const rows = Math.ceil(signals.length / cols);
    const gap = 12;
    const cardW = (innerW - gap * (cols - 1)) / cols;
    const cardH = (gridH - gap * (rows - 1)) / rows;

    signals.forEach((s, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const cx = padX + c * (cardW + gap);
      const cy = gridY + r * (cardH + gap);
      const pad = 14;
      const iw = cardW - pad * 2;

      ctx.fillStyle = pal.card;
      rRect(ctx, cx, cy, cardW, cardH, 12);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      // Name + Risk direction tag
      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${cardH >= 175 ? 15 : 13.5}px "PingFang SC", sans-serif`;
      auditor.drawTrackedText(ctx, s.name, cx + pad, cy + 26, iw - 62, { group: `cap_n_${idx}` });

      const tagW = 54;
      ctx.fillStyle = pal.soft;
      rRect(ctx, cx + cardW - pad - tagW, cy + 11, tagW, 20, 5);
      ctx.fill();
      ctx.fillStyle = pal.muted;
      ctx.font = '700 10px "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, s.riskDir === 'up' ? '升=避险' : '降=避险', cx + cardW - pad - tagW / 2, cy + 24.5, tagW - 4, { align: 'center', group: `cap_d_${idx}` });

      // Ticker & category
      ctx.fillStyle = pal.muted;
      ctx.font = '600 11px "Inter", "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, `${s.ticker} · ${s.category}`, cx + pad, cy + 46, iw, { group: `cap_k_${idx}` });

      // Big price
      const pStr = Number.isFinite(s.price) ? `${s.price}` : '—';
      const priceY = cy + Math.round(cardH * 0.64);
      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${cardH >= 175 ? 26 : 22}px "Inter", monospace`;
      auditor.drawTrackedText(ctx, `${pStr} ${s.unit || ''}`, cx + pad, priceY, iw, { group: `cap_p_${idx}` });

      // 1D & 5D changes
      const c1 = Number.isFinite(s.chg1dPct) ? `${s.chg1dPct > 0 ? '+' : ''}${s.chg1dPct}%` : '—';
      const c5 = Number.isFinite(s.chg5dPct) ? `${s.chg5dPct > 0 ? '+' : ''}${s.chg5dPct}%` : '—';
      const c5Col = !Number.isFinite(s.chg5dPct) ? pal.muted : (s.chg5dPct >= 0 ? pal.up : pal.down);
      ctx.fillStyle = pal.sub;
      ctx.font = '600 11.5px "Inter", monospace';
      auditor.drawTrackedText(ctx, `1D ${c1}`, cx + pad, cy + cardH - 14, iw * 0.48, { group: `cap_1d_${idx}` });
      ctx.fillStyle = c5Col;
      ctx.font = '800 12px "Inter", monospace';
      auditor.drawTrackedText(ctx, `5D ${c5}`, cx + cardW - pad, cy + cardH - 14, iw * 0.48, { align: 'right', group: `cap_5d_${idx}` });
    });
  }

  // ==================== Layout 5: Aviation & Airspace (航班流与敏感空域) ====================
  function drawAviationAirspace(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const av = snap.flows?.aviation || {};
    const zones = (av.zones || []).slice(0, 4);
    const isWide = W > H;
    const isCompact = H <= 1120;

    const banH = isCompact ? 72 : 84;
    ctx.fillStyle = pal.card;
    rRect(ctx, padX, bodyTop, innerW, banH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    const avCol = riskColor(av.score ?? 55, pal.isDark);
    ctx.fillStyle = pal.ink;
    ctx.font = `800 ${isCompact ? 16 : 18}px "PingFang SC", sans-serif`;
    auditor.drawTrackedText(ctx, '全球四大敏感空域 FIR 实时与 NOTAM 分级监控', padX + 18, bodyTop + 30, innerW - 180, { group: 'av_ban_t' });

    ctx.fillStyle = pal.sub;
    ctx.font = '500 12px "PingFang SC", sans-serif';
    auditor.drawTrackedText(ctx, av.sourceLabel || 'OpenSky ADS-B + NOTAM 分级', padX + 18, bodyTop + banH - 16, innerW - 180, { group: 'av_ban_s' });

    ctx.fillStyle = avCol;
    ctx.font = `800 ${isCompact ? 34 : 40}px "Inter", monospace`;
    auditor.drawTrackedText(ctx, `${av.score ?? 55}/100`, padX + innerW - 18, bodyTop + (isCompact ? 48 : 54), 156, { align: 'right', group: 'av_ban_v' });

    // 4 Airspace Cards (2x2 grid)
    const gridY = bodyTop + banH + 14;
    const gridH = bodyBottom - gridY;
    const cols = 2;
    const rows = 2;
    const gap = 14;
    const cardW = (innerW - gap) / cols;
    const cardH = (gridH - gap) / rows;

    zones.forEach((z, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const cx = padX + c * (cardW + gap);
      const cy = gridY + r * (cardH + gap);
      const col = riskColor(z.riskScore, pal.isDark);
      const pad = 18;
      const iw = cardW - pad * 2;

      ctx.fillStyle = pal.card;
      rRect(ctx, cx, cy, cardW, cardH, 14);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      // Top accent line
      ctx.fillStyle = col;
      rRect(ctx, cx + pad, cy + 12, 48, 3.5, 2);
      ctx.fill();

      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${isWide ? 20 : 17}px "PingFang SC", sans-serif`;
      auditor.drawTrackedText(ctx, z.name, cx + pad, cy + 40, iw - 86, { group: `av_n_${idx}` });

      const badgeW = 76;
      ctx.fillStyle = col + '22';
      rRect(ctx, cx + cardW - pad - badgeW, cy + 20, badgeW, 26, 8);
      ctx.fill();
      ctx.fillStyle = col;
      ctx.font = '800 13.5px "Inter", monospace';
      auditor.drawTrackedText(ctx, `${z.riskScore}/100`, cx + cardW - pad - badgeW / 2, cy + 37.5, badgeW - 6, { align: 'center', group: `av_s_${idx}` });

      // NOTAM badge
      ctx.fillStyle = col;
      ctx.font = '700 13px "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, z.notamLabel || `Level ${z.notamLevel}`, cx + pad, cy + 66, iw, { group: `av_nt_${idx}` });

      // 2 KPI mini-boxes inside card
      const kvY = cy + 80;
      const kvH = cardH >= 320 ? 74 : 62;
      const kvW = (iw - 10) / 2;

      ctx.fillStyle = pal.soft;
      rRect(ctx, cx + pad, kvY, kvW, kvH, 9);
      ctx.fill();
      ctx.fillStyle = pal.muted;
      ctx.font = '600 11px "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, 'OpenSky 实时在飞', cx + pad + 10, kvY + 20, kvW - 20, { group: `av_k1_${idx}` });
      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${cardH >= 320 ? 18 : 15}px "Inter", "PingFang SC", sans-serif`;
      auditor.drawTrackedText(ctx, Number.isFinite(z.liveFlights) ? `${z.liveFlights} 架` : 'NOTAM 评级模式', cx + pad + 10, kvY + kvH - 14, kvW - 20, { group: `av_v1_${idx}` });

      const kv2X = cx + pad + kvW + 10;
      ctx.fillStyle = pal.soft;
      rRect(ctx, kv2X, kvY, kvW, kvH, 9);
      ctx.fill();
      ctx.fillStyle = pal.muted;
      ctx.font = '600 11px "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, `常规基线 (${z.baselineFlights}架)`, kv2X + 10, kvY + 20, kvW - 20, { group: `av_k2_${idx}` });
      ctx.fillStyle = Number.isFinite(z.deviationPct) && z.deviationPct < -15 ? pal.up : pal.ink;
      ctx.font = `800 ${cardH >= 320 ? 18 : 15}px "Inter", "PingFang SC", sans-serif`;
      auditor.drawTrackedText(ctx, Number.isFinite(z.deviationPct) ? `${z.deviationPct > 0 ? '+' : ''}${z.deviationPct}%` : `Level ${z.notamLevel} 管制`, kv2X + 10, kvY + kvH - 14, kvW - 20, { group: `av_v2_${idx}` });

      // Airspace note paragraph
      const noteY = kvY + kvH + 24;
      const availNoteH = (cy + cardH - 34) - noteY;
      const lineH = cardH >= 340 ? 22 : 19;
      const maxL = Math.max(1, Math.min(4, Math.floor((availNoteH + lineH) / lineH)));
      ctx.fillStyle = pal.sub;
      ctx.font = `500 ${cardH >= 340 ? 14 : 12.5}px "PingFang SC", sans-serif`;
      auditor.drawTrackedParagraph(ctx, z.notamNote || '', cx + pad, noteY, iw, lineH, maxL, { group: `av_note_${idx}` });

      // Bounding box coordinates footer inside card
      if (z.bbox) {
        ctx.fillStyle = pal.muted;
        ctx.font = '600 11px "Inter", monospace';
        auditor.drawTrackedText(ctx, `FIR BBOX: Lat ${z.bbox.lamin}°–${z.bbox.lamax}° / Lon ${z.bbox.lomin}°–${z.bbox.lomax}°`, cx + pad, cy + cardH - 14, iw, { group: `av_bb_${idx}` });
      }
    });
  }

  // ==================== Layout 6: US Naval OSINT (美军舰队 OSINT 公开档案) ====================
  function drawNavalOsint(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const nav = snap.flows?.naval || {};
    const vessels = (nav.vessels || []).slice(0, 10);
    const isWide = W > H;
    const isCompact = H <= 1120;

    // Summary header card
    const banH = isCompact ? 68 : 78;
    ctx.fillStyle = pal.card;
    rRect(ctx, padX, bodyTop, innerW, banH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    const navCol = riskColor(nav.score ?? 58, pal.isDark);
    ctx.fillStyle = pal.ink;
    ctx.font = `800 ${isCompact ? 15.5 : 17.5}px "PingFang SC", sans-serif`;
    auditor.drawTrackedText(ctx, `前沿公开部署：${nav.deployedCarriersCount ?? 4} 支航母打击群 · ${nav.deployedTotalCount ?? 6} 支主力编队`, padX + 18, bodyTop + 28, innerW - 165, { group: 'nv_ban_t' });

    ctx.fillStyle = pal.muted;
    ctx.font = '600 11.5px "PingFang SC", sans-serif';
    auditor.drawTrackedText(ctx, '口径说明：聚合 USNI News 与公开防务 OSINT 战区动态（作战舰艇战备期关闭民用 AIS，非实时 GPS）', padX + 18, bodyTop + banH - 16, innerW - 165, { group: 'nv_ban_s' });

    ctx.fillStyle = navCol;
    ctx.font = `800 ${isCompact ? 32 : 38}px "Inter", monospace`;
    auditor.drawTrackedText(ctx, `${nav.score ?? 58}/100`, padX + innerW - 18, bodyTop + (isCompact ? 46 : 52), 145, { align: 'right', group: 'nv_ban_v' });

    // 10 Vessel Cards (2 cols x 5 rows)
    const gridY = bodyTop + banH + 12;
    const gridH = bodyBottom - gridY;
    const cols = 2;
    const rows = Math.ceil(vessels.length / cols);
    const gap = isCompact ? 8 : 11;
    const cardW = (innerW - gap) / cols;
    const cardH = (gridH - gap * (rows - 1)) / rows;

    vessels.forEach((v, idx) => {
      const r = Math.floor(idx / cols);
      const c = idx % cols;
      const cx = padX + c * (cardW + gap);
      const cy = gridY + r * (cardH + gap);
      const stCol = v.statusLevel === 'deployed' ? '#EA580C' : v.statusLevel === 'underway' ? '#2563EB' : '#6B7280';
      const pad = 14;
      const iw = cardW - pad * 2;

      ctx.fillStyle = pal.card;
      rRect(ctx, cx, cy, cardW, cardH, 11);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      // Left status accent strip
      ctx.fillStyle = stCol;
      rRect(ctx, cx, cy + 10, 4, cardH - 20, 2);
      ctx.fill();

      // Hull & Name
      ctx.fillStyle = pal.ink;
      ctx.font = `800 ${cardH >= 150 ? 15.5 : 13.5}px "Inter", "PingFang SC", sans-serif`;
      auditor.drawTrackedText(ctx, `${v.hull}  ${v.name}`, cx + pad, cy + (cardH >= 140 ? 28 : 23), iw - 106, { group: `nv_n_${idx}` });

      // Status pill
      const pillW = 98;
      ctx.fillStyle = stCol + '22';
      rRect(ctx, cx + cardW - pad - pillW, cy + (cardH >= 140 ? 12 : 9), pillW, 22, 6);
      ctx.fill();
      ctx.fillStyle = stCol;
      ctx.font = '700 10.5px "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, v.status || '', cx + cardW - pad - pillW / 2, cy + (cardH >= 140 ? 27 : 24), pillW - 6, { align: 'center', group: `nv_st_${idx}` });

      // Fleet & Homeport
      const line2Y = cy + (cardH >= 140 ? 52 : 44);
      ctx.fillStyle = pal.accent;
      ctx.font = '700 11.5px "PingFang SC", "Inter", sans-serif';
      auditor.drawTrackedText(ctx, `第 ${v.fleet} 舰队 · ${v.type === 'ARG' ? '两栖戒备群' : '核动力航母群'} · 母港 ${v.homeport}`, cx + pad, line2Y, iw, { group: `nv_f_${idx}` });

      // Region
      const line3Y = cy + (cardH >= 140 ? 76 : 65);
      ctx.fillStyle = pal.sub;
      ctx.font = `600 ${cardH >= 140 ? 12.5 : 11.5}px "PingFang SC", sans-serif`;
      auditor.drawTrackedText(ctx, `公开战区：${v.region}`, cx + pad, line3Y, iw, { group: `nv_r_${idx}` });

      // Optional extra intel line when tall enough
      if (cardH >= 122) {
        const intelTxt = v.latestIntel
          ? `OSINT: ${v.latestIntel.title} (${v.latestIntel.source})`
          : `英文舷名：${v.nameEn || v.hull} · 战区级公开 OSINT`;
        ctx.fillStyle = pal.muted;
        ctx.font = '500 11px "PingFang SC", "Inter", sans-serif';
        auditor.drawTrackedText(ctx, intelTxt, cx + pad, cy + cardH - 13, iw, { group: `nv_i_${idx}` });
      }
    });
  }

  // ==================== Layout 0: 3D Paper-Cut Diorama (3D 纸雕动态态势图) ====================
  function drawDiorama3D(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor, opts) {
    const availH = bodyBottom - bodyTop;
    const isWide = W > H;
    const isCompact = H <= 1120;
    const gsri = snap.gsri || {};
    const score = gsri.compositeScore ?? 54;
    const alert = gsri.alert || { code: 'L3', label: '区域戒备' };
    const pillars = gsri.pillars || {};
    const scoreCol = riskColor(score, pal.isDark);

    // Compact top telemetry bar (GSRI + 4 flows)
    const topRowH = isCompact ? 112 : (isWide ? 124 : 134);
    const heroW = isWide ? 330 : 246;
    const gap = 12;

    ctx.fillStyle = pal.card;
    rRect(ctx, padX, bodyTop, heroW, topRowH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.fillStyle = pal.muted;
    ctx.font = '700 11px "Inter", "PingFang SC", sans-serif';
    auditor.drawTrackedText(ctx, 'GSRI 全球安全指数', padX + 14, bodyTop + 24, heroW - 28, { group: 'd3_gsri_k' });

    ctx.fillStyle = scoreCol;
    ctx.font = `800 ${isCompact ? 42 : 48}px "Inter", monospace`;
    auditor.drawTrackedText(ctx, String(score), padX + 14, bodyTop + (isCompact ? 70 : 78), 106, { group: 'd3_gsri_v' });

    const badgeX = padX + 116;
    const badgeW = heroW - 130;
    ctx.fillStyle = scoreCol + '22';
    rRect(ctx, badgeX, bodyTop + (isCompact ? 38 : 44), badgeW, 28, 8);
    ctx.fill();
    ctx.fillStyle = scoreCol;
    ctx.font = '800 12.5px "PingFang SC", "Inter", sans-serif';
    auditor.drawTrackedText(ctx, `${alert.code} · ${alert.label}`, badgeX + 8, bodyTop + (isCompact ? 56.5 : 62.5), badgeW - 16, { group: 'd3_gsri_b' });

    ctx.fillStyle = pal.sub;
    ctx.font = '600 11px "PingFang SC", sans-serif';
    auditor.drawTrackedText(ctx, '6层建筑纸雕 · 四流交叉模型', padX + 14, bodyTop + topRowH - 14, heroW - 28, { group: 'd3_gsri_s' });

    const pStartX = padX + heroW + gap;
    const pTotalW = innerW - heroW - gap;
    const pCardW = (pTotalW - gap * 3) / 4;
    const pSpecs = [
      { label: '贸易流 25%', val: pillars.trade ?? 56, sub: '6大咽喉纸雕柱' },
      { label: '资金流 25%', val: pillars.capital ?? 46, sub: '高空3D避险弧' },
      { label: '航班流 20%', val: pillars.aviation ?? 55, sub: '悬浮空域薄片' },
      { label: '美军舰队 30%', val: pillars.naval ?? 58, sub: '战区OSINT信标' }
    ];
    pSpecs.forEach((ps, i) => {
      const px = pStartX + i * (pCardW + gap);
      const col = riskColor(ps.val, pal.isDark);
      ctx.fillStyle = pal.card;
      rRect(ctx, px, bodyTop, pCardW, topRowH, 12);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      ctx.fillStyle = pal.muted;
      ctx.font = '700 11px "PingFang SC", "Inter", sans-serif';
      auditor.drawTrackedText(ctx, ps.label, px + 11, bodyTop + 24, pCardW - 22, { group: `d3_pk_${i}` });

      ctx.fillStyle = col;
      ctx.font = `800 ${isCompact ? 28 : 32}px "Inter", monospace`;
      auditor.drawTrackedText(ctx, String(ps.val), px + 11, bodyTop + (isCompact ? 60 : 66), pCardW - 22, { group: `d3_pv_${i}` });

      const barY = bodyTop + (isCompact ? 72 : 80);
      ctx.fillStyle = pal.track;
      rRect(ctx, px + 11, barY, pCardW - 22, 6, 3);
      ctx.fill();
      ctx.fillStyle = col;
      rRect(ctx, px + 11, barY, Math.max(8, (pCardW - 22) * (ps.val / 100)), 6, 3);
      ctx.fill();

      ctx.fillStyle = pal.sub;
      ctx.font = '600 10.5px "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, ps.sub, px + 11, bodyTop + topRowH - 13, pCardW - 22, { group: `d3_ps_${i}` });
    });

    // Main 3D Paper-Cut Diorama Stage
    const resStripH = isCompact ? 104 : (H >= 1700 ? 220 : 156);
    const stageY = bodyTop + topRowH + 14;
    const stageH = Math.max(250, availH - topRowH - resStripH - 28);

    const eng = typeof window !== 'undefined' ? window.FinHubSecurity3DDiorama : null;
    if (eng && typeof eng.renderDioramaStage === 'function') {
      eng.renderDioramaStage(ctx, { x: padX, y: stageY, w: innerW, h: stageH }, snap, {
        material: spState.dioramaMaterial,
        layers: {
          trade: spState.showTradeLayer,
          aviation: spState.showAviationLayer,
          naval: spState.showNavalLayer,
          capital: spState.showCapitalLayer
        },
        timeSec: opts?.timeSec,
        staticSnapshot: opts?.staticSnapshot,
        dragPitch: spState.dragPitch,
        dragYaw: spState.dragYaw,
        auditor
      });
    } else {
      drawTacticalWorldMap(ctx, pal, padX, stageY, innerW, stageH, snap, auditor);
    }

    // Bottom Resonance + Top 3 Theaters strip
    const botY = stageY + stageH + 14;
    const botH = Math.max(86, bodyBottom - botY);
    const leftW = Math.round(innerW * 0.56);
    const rightW = innerW - leftW - 12;

    ctx.fillStyle = pal.card;
    rRect(ctx, padX, botY, leftW, botH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.accent;
    ctx.font = '800 12.5px "PingFang SC", "Inter", sans-serif';
    auditor.drawTrackedText(ctx, '⚡ AI 四流共振实时预警', padX + 16, botY + 24, leftW - 32, { group: 'd3_res_h' });

    const sig = (snap.resonanceSignals || [])[0] || { title: '四流保持常态监测', detail: '暂无极端跨维度共振', severity: 'LOW' };
    ctx.fillStyle = sig.severity === 'HIGH' ? pal.up : '#D97706';
    ctx.fillRect(padX + 16, botY + 36, 3.5, Math.max(20, botH - 50));
    ctx.fillStyle = pal.ink;
    ctx.font = '700 13px "PingFang SC", sans-serif';
    auditor.drawTrackedText(ctx, sig.title, padX + 28, botY + 48, leftW - 44, { group: 'd3_sig_t' });
    if (botH >= 94) {
      ctx.fillStyle = pal.sub;
      ctx.font = '500 11.5px "PingFang SC", sans-serif';
      auditor.drawTrackedParagraph(ctx, sig.detail, padX + 28, botY + 67, leftW - 44, 16, botH >= 130 ? 3 : 1, { group: 'd3_sig_d' });
    }

    const rx = padX + leftW + 12;
    ctx.fillStyle = pal.card;
    rRect(ctx, rx, botY, rightW, botH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    ctx.fillStyle = pal.ink;
    ctx.font = '800 12.5px "PingFang SC", "Inter", sans-serif';
    auditor.drawTrackedText(ctx, '焦点战区风险 Top 3', rx + 16, botY + 24, rightW - 32, { group: 'd3_th_h' });

    const top3 = (gsri.theaters || []).slice(0, 3);
    const rowH = Math.floor((botH - 34) / 3);
    top3.forEach((th, idx) => {
      const ty = botY + 44 + idx * rowH;
      const col = riskColor(th.riskScore, pal.isDark);
      ctx.fillStyle = pal.ink;
      ctx.font = '700 12px "PingFang SC", sans-serif';
      auditor.drawTrackedText(ctx, `${idx + 1}. ${th.name}`, rx + 16, ty, rightW - 92, { group: `d3_thn_${idx}` });
      ctx.fillStyle = col;
      ctx.font = '800 12.5px "Inter", monospace';
      auditor.drawTrackedText(ctx, `${th.riskScore}/100`, rx + rightW - 16, ty, 66, { align: 'right', group: `d3_ths_${idx}` });
    });
  }

  function bindCanvasParallax(canvas) {
    if (!canvas || boundCanvas === canvas || typeof canvas.addEventListener !== 'function') return;
    boundCanvas = canvas;
    let dragging = false, lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      if (spState.layout !== 'diorama_3d') return;
      dragging = true; lastX = e.clientX; lastY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging || spState.layout !== 'diorama_3d') return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      spState.dragYaw = clamp(spState.dragYaw + dx * 0.14, -14, 14);
      spState.dragPitch = clamp(spState.dragPitch - dy * 0.12, -10, 12);
    });
    window.addEventListener('pointerup', () => { dragging = false; });
  }

  function startDioramaLoop(canvas) {
    if (rafId || typeof requestAnimationFrame !== 'function') return;
    if (!loopStartMs) loopStartMs = Date.now();
    const tick = () => {
      if (spState.layout !== 'diorama_3d' || !spState.isPlaying || (window.state && window.state.posterMode !== 'global_security_full')) {
        rafId = null;
        return;
      }
      if (!spState.isRecording) {
        drawPosterCanvas(canvas, null, { noLoopStart: true });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function stopDioramaLoop() {
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
  }

  // ==================== Unified Canvas Entry ====================
  function drawPosterCanvas(canvas, st, opts) {
    if (!canvas) return null;
    ensureQrImage();
    const o = opts || {};
    const fmt = getFormatMeta(spState.format);
    const lay = getLayoutMeta(spState.layout);
    const is3D = spState.layout === 'diorama_3d';
    const pal = is3D
      ? getThemeMeta(spState.dioramaMaterial === 'obsidian_relief' ? 'obsidian_dark' : 'gallery_white')
      : getThemeMeta(spState.theme);
    const W = fmt.w;
    const H = fmt.h;
    const dpr = o.forceScale || (is3D && !o.staticSnapshot ? 1 : (spState.scale === 3 ? 3 : 2));

    if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
      canvas.width = W * dpr;
      canvas.height = H * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const padX = W >= 1600 ? 60 : 44;
    const title = (spState.customTitle || '').trim() || lay.defaultTitle;
    const subtitle = (spState.customSubtitle || '').trim() || lay.defaultSub;
    const snap = getSnapshot(o.snapshotOverride);

    const isCompact = H <= 1120;
    const footerH = isCompact ? 104 : 118;
    const auditor = createAuditor(W, H, padX, H - footerH - 16);

    const { bodyTop, bodyBottom, innerW } = drawHeaderAndFooter(ctx, pal, W, H, padX, title, subtitle, snap, auditor);

    if (is3D) {
      bindCanvasParallax(canvas);
      const tSec = typeof o.timeSec === 'number' ? o.timeSec : ((Date.now() - (loopStartMs || Date.now())) / 1000);
      drawDiorama3D(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor, { timeSec: tSec, staticSnapshot: o.staticSnapshot });
      if (spState.isPlaying && !o.staticSnapshot && !o.noLoopStart) startDioramaLoop(canvas);
    } else {
      stopDioramaLoop();
      if (spState.layout === 'theaters_6') {
        drawTheaters6(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else if (spState.layout === 'trade_chokepoints') {
        drawTradeChokepoints(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else if (spState.layout === 'capital_safe_haven') {
        drawCapitalSafeHaven(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else if (spState.layout === 'aviation_airspace') {
        drawAviationAirspace(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else if (spState.layout === 'naval_osint') {
        drawNavalOsint(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else {
        drawRadarOverview(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      }
    }

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const report = auditor.summarize(title);
    spState.lastAudit = report;

    if (typeof document !== 'undefined') {
      const badge = document.getElementById('fhsp-audit-badge');
      if (badge) {
        badge.innerHTML = report.ok
          ? `<span style="color:#059669;font-weight:700;">✓ 排版自检通过</span>（${report.width}×${report.height} · ${report.boxCount} 元素 · 0 溢出 / 0 遮盖）`
          : `<span style="color:#DC2626;font-weight:700;">⚠ 检测到异常</span>（越界:${report.hOverflows.length} 压脚:${report.footerOverlaps.length} 重叠:${report.textCollisions.length}）`;
      }
      const cntEl = document.getElementById('fhsp-title-count');
      if (cntEl) {
        const tl = unicodeLen(title);
        cntEl.textContent = `${tl}/20 字`;
        cntEl.style.color = tl <= 20 ? '#059669' : '#DC2626';
      }
    }
    return report;
  }

  // ==================== Left Control Panel in Poster Studio ====================
  function renderPosterControls() {
    const panel = typeof document !== 'undefined' ? document.getElementById('poster-custom-panel') : null;
    if (!panel) return;
    const lay = getLayoutMeta(spState.layout);
    const effTitle = (spState.customTitle || '').trim() || lay.defaultTitle;
    const tLen = unicodeLen(effTitle);
    const audit = spState.lastAudit;

    const is3D = spState.layout === 'diorama_3d';
    panel.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:11px;">
        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:5px;">1. 选择安全专题版式（含 3D 纸雕动态版 + 6 静态版）</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
            ${LAYOUTS.map(l => `
              <button type="button" class="btn-mini" style="text-align:left;padding:6px 8px;${l.id === 'diorama_3d' ? 'grid-column:1 / -1;' : ''}${spState.layout === l.id ? 'background:#1D4ED8;color:#fff;border-color:#1D4ED8;font-weight:700;' : ''}"
                onclick="FinHubSecurityPoster.updateField('layout','${l.id}')">${esc(l.zh)}</button>
            `).join('')}
          </div>
        </div>

        ${is3D ? `
          <div style="padding:9px 10px;border:1px solid var(--border-hairline);border-radius:8px;display:flex;flex-direction:column;gap:7px;">
            <div style="font-size:11.5px;font-weight:800;">2. 3D 纸雕材质与运镜控制</div>
            <div style="display:flex;gap:5px;">
              <button type="button" class="btn-mini" style="flex:1;${spState.dioramaMaterial === 'paper_white' ? 'background:#111827;color:#fff;font-weight:700;' : ''}" onclick="FinHubSecurityPoster.updateField('dioramaMaterial','paper_white')">美术馆纯白纸雕</button>
              <button type="button" class="btn-mini" style="flex:1;${spState.dioramaMaterial === 'obsidian_relief' ? 'background:#111827;color:#fff;font-weight:700;' : ''}" onclick="FinHubSecurityPoster.updateField('dioramaMaterial','obsidian_relief')">黑曜石立体纸雕</button>
            </div>
            <div style="display:flex;gap:5px;">
              <button type="button" class="btn-mini" style="flex:1;" onclick="FinHubSecurityPoster.resetDioramaView()">↺ 重置视角</button>
              <button type="button" class="btn-mini" style="flex:1;" onclick="FinHubSecurityPoster.toggleDioramaPlay()">${spState.isPlaying ? '⏸ 暂停运镜' : '▶ 继续运镜'}</button>
            </div>
            <div style="font-size:10.5px;color:#6B7280;">在右侧 3D 纸雕图上按住鼠标拖拽可实时调节俯仰/偏航视差。</div>
          </div>
        ` : `
          <div>
            <div style="font-size:12px;font-weight:800;margin-bottom:5px;">2. 视觉主题（零米黄 · 即切即绘）</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
              ${Object.values(THEMES).map(th => `
                <button type="button" class="btn-mini" style="text-align:left;padding:6px 8px;${spState.theme === th.id ? 'background:#111827;color:#fff;border-color:#111827;font-weight:700;' : ''}"
                  onclick="FinHubSecurityPoster.updateField('theme','${th.id}')">${esc(th.zh)}</button>
              `).join('')}
            </div>
          </div>
        `}

        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:5px;">3. 社媒与大屏画幅</div>
          <select class="inp" style="width:100%;" onchange="FinHubSecurityPoster.updateField('format', this.value)">
            ${FORMATS.map(f => `<option value="${esc(f.id)}" ${spState.format === f.id ? 'selected' : ''}>${esc(f.zh)}</option>`).join('')}
          </select>
        </div>

        ${(spState.layout === 'radar_overview' || is3D) ? `
          <div style="padding:8px 10px;border:1px solid var(--border-hairline);border-radius:8px;display:flex;flex-direction:column;gap:5px;">
            <div style="font-size:11.5px;font-weight:700;">态势图叠加图层开关</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:11.5px;">
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" ${spState.showTradeLayer ? 'checked' : ''} onchange="FinHubSecurityPoster.updateField('showTradeLayer', this.checked)" />贸易咽喉</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" ${spState.showAviationLayer ? 'checked' : ''} onchange="FinHubSecurityPoster.updateField('showAviationLayer', this.checked)" />航班空域</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" ${spState.showNavalLayer ? 'checked' : ''} onchange="FinHubSecurityPoster.updateField('showNavalLayer', this.checked)" />美军舰队</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" ${spState.showCapitalLayer ? 'checked' : ''} onchange="FinHubSecurityPoster.updateField('showCapitalLayer', this.checked)" />避险资金</label>
            </div>
          </div>
        ` : ''}

        <div>
          <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;margin-bottom:5px;">
            <span>4. 导出清晰度与标题（小绿书 ≤20 字）</span>
            <span id="fhsp-title-count" class="mono" style="color:${tLen <= 20 ? '#059669' : '#DC2626'};">${tLen}/20 字</span>
          </div>
          <div style="display:flex;gap:5px;margin-bottom:6px;">
            <button type="button" class="btn-mini" style="flex:1;${spState.scale === 2 ? 'background:#111827;color:#fff;font-weight:700;' : ''}" onclick="FinHubSecurityPoster.updateField('scale',2)">PNG 2× 超清</button>
            <button type="button" class="btn-mini" style="flex:1;${spState.scale === 3 ? 'background:#111827;color:#fff;font-weight:700;' : ''}" onclick="FinHubSecurityPoster.updateField('scale',3)">PNG 3× 印刷级</button>
          </div>
          <input class="inp" style="width:100%;box-sizing:border-box;margin-bottom:5px;" value="${esc(spState.customTitle)}"
            placeholder="留空默认：${esc(lay.defaultTitle)}"
            oninput="FinHubSecurityPoster.updateField('customTitle', this.value, true)" />
          <input class="inp" style="width:100%;box-sizing:border-box;" value="${esc(spState.customSubtitle)}"
            placeholder="留空默认：${esc(lay.defaultSub)}"
            oninput="FinHubSecurityPoster.updateField('customSubtitle', this.value, true)" />
        </div>

        <div style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-hairline);font-size:11px;line-height:1.5;background:var(--bg-soft,rgba(0,0,0,0.02));">
          <strong>几何质量自检：</strong>
          <span id="fhsp-audit-badge">${audit ? (audit.ok
            ? `<span style="color:#059669;font-weight:700;">✓ 排版自检通过</span>（${audit.width}×${audit.height} · ${audit.boxCount} 元素 · 0 溢出 / 0 遮盖）`
            : `<span style="color:#DC2626;font-weight:700;">⚠ 检测到异常</span>（越界:${audit.hOverflows.length} 压脚:${audit.footerOverlaps.length} 重叠:${audit.textCollisions.length}）`)
            : '渲染后自动校验边界与防重叠'}</span>
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;">
          <button type="button" class="btn primary" style="width:100%;justify-content:center;" onclick="FinHubSecurityPoster.exportPng()">
            🖼 导出高清静态图 (PNG ${spState.scale}×)
          </button>
          ${is3D ? `
            <button type="button" class="btn" style="width:100%;justify-content:center;background:#1D4ED8;color:#FFFFFF;border-color:#1D4ED8;font-weight:700;" ${spState.isRecording ? 'disabled' : ''} onclick="FinHubSecurityPoster.exportVideo6s()">
              <span id="fhsp-rec-prog">${spState.isRecording ? `录制中 ${spState.recordProgress}% (60fps)...` : '🎬 导出 3D 动态视频（6秒 60fps WebM/MP4）'}</span>
            </button>
          ` : ''}
          <button type="button" class="btn" style="width:100%;justify-content:center;" onclick="FinHubSecurityPoster.copyShareText()">
            📋 一键复制社媒分享文案
          </button>
        </div>
      </div>
    `;
  }

  function exportPng() {
    const off = document.createElement('canvas');
    drawPosterCanvas(off, null, { staticSnapshot: true, forceScale: spState.scale === 3 ? 3 : 2, noLoopStart: true });
    const a = document.createElement('a');
    a.download = `FinHub-${getPosterFilenameSlug()}.png`;
    a.href = off.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  async function exportVideo6s() {
    const eng = typeof window !== 'undefined' ? window.FinHubSecurity3DDiorama : null;
    if (!eng || spState.isRecording) return;
    const fmt = getFormatMeta(spState.format);
    spState.isRecording = true;
    spState.recordProgress = 0;
    renderPosterControls();
    try {
      await eng.recordVideo6s(
        (recCanvas, tSec) => {
          drawPosterCanvas(recCanvas, null, { timeSec: tSec, forceScale: 1, noLoopStart: true });
        },
        {
          width: fmt.w,
          height: fmt.h,
          fps: 60,
          durationMs: 6000,
          filename: `FinHub-${getPosterFilenameSlug()}-6S`,
          onProgress: (pct) => {
            spState.recordProgress = pct;
            const el = document.getElementById('fhsp-rec-prog');
            if (el) el.textContent = `录制中 ${pct}% (60fps)...`;
          }
        }
      );
      if (window.__finhubBridge && typeof window.__finhubBridge.showToast === 'function') {
        window.__finhubBridge.showToast('已导出 6 秒 60fps 3D 纸雕动态海报视频');
      }
    } catch (err) {
      if (window.__finhubBridge && typeof window.__finhubBridge.showToast === 'function') {
        window.__finhubBridge.showToast(err.message || '当前浏览器不支持视频录制，请改用 PNG 导出');
      }
    } finally {
      spState.isRecording = false;
      spState.recordProgress = 0;
      renderPosterControls();
    }
  }

  function copyShareText() {
    const eng = typeof window !== 'undefined' ? window.FinHubSecurity3DDiorama : null;
    const txt = eng ? eng.buildShareCopy(getSnapshot()) : '全球安全四流态势监测 · FinHub By DAVYLAB';
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).catch(() => {});
    }
    if (window.__finhubBridge && typeof window.__finhubBridge.showToast === 'function') {
      window.__finhubBridge.showToast('已复制全球安全四流社媒分享文案');
    }
    return txt;
  }

  function getPosterFilenameSlug() {
    if (spState.layout === 'diorama_3d') {
      return `GLOBAL-SECURITY-3D-PAPERCRAFT-${spState.dioramaMaterial.toUpperCase()}-${spState.format.toUpperCase()}-${spState.scale}X`;
    }
    return `GLOBAL-SECURITY-${spState.layout.toUpperCase()}-${spState.format.toUpperCase()}-${spState.theme.toUpperCase()}-${spState.scale}X`;
  }

  function syncFromGlobalStyle(st) {
    if (!st) return;
    const dark = Boolean(st.isDark) || /^#0|^#1|^#2/i.test(String(st.bg || ''));
    spState.dioramaMaterial = dark ? 'obsidian_relief' : 'paper_white';
    if (st.id === 'wallstreet') spState.theme = 'wallstreet_navy';
    else if (st.id === 'emerald') spState.theme = 'emerald_tactical';
    else if (dark) spState.theme = 'obsidian_dark';
    else spState.theme = 'gallery_white';
  }

  window.FinHubSecurityPoster = {
    FORMATS,
    LAYOUTS,
    THEMES,
    openPoster(layoutId, formatId) {
      if (layoutId && LAYOUTS.some(l => l.id === layoutId)) spState.layout = layoutId;
      if (formatId && FORMATS.some(f => f.id === formatId)) spState.format = formatId;
      if (spState.layout === 'diorama_3d') {
        loopStartMs = Date.now();
        spState.isPlaying = true;
      }
      // Sync module dark/light preference on open
      if (typeof window !== 'undefined' && window.FinHubGlobalSecurity && typeof window.FinHubGlobalSecurity.getState === 'function') {
        const ms = window.FinHubGlobalSecurity.getState();
        if (ms && ms.theme === 'dark') {
          if (spState.theme === 'gallery_white') spState.theme = 'obsidian_dark';
          spState.dioramaMaterial = 'obsidian_relief';
        }
        if (ms && ms.theme === 'light') {
          if (spState.theme === 'obsidian_dark') spState.theme = 'gallery_white';
          spState.dioramaMaterial = 'paper_white';
        }
      }
      if (typeof window.openPosterModal === 'function') window.openPosterModal('global_security_full');
    },
    updateField(key, val, quietPanel) {
      spState[key] = val;
      if (key === 'layout' && val === 'diorama_3d') {
        loopStartMs = Date.now();
        spState.isPlaying = true;
      }
      redrawActiveCanvas();
      if (!quietPanel) renderPosterControls();
    },
    resetDioramaView() {
      spState.dragPitch = 0;
      spState.dragYaw = 0;
      loopStartMs = Date.now();
      redrawActiveCanvas();
    },
    toggleDioramaPlay() {
      spState.isPlaying = !spState.isPlaying;
      if (spState.isPlaying) loopStartMs = Date.now() - 1600;
      redrawActiveCanvas();
      renderPosterControls();
    },
    syncFromGlobalStyle,
    stopDioramaLoop,
    renderPosterControls,
    drawPosterCanvas,
    exportPng,
    exportVideo6s,
    copyShareText,
    getPosterFilenameSlug,
    getState: () => spState
  };
})();
