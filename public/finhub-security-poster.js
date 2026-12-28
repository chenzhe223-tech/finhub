/* FinHub Global Security & Four-Flow AI Radar — 7-Layout Poster & Dynamic Video Engine
 * Theme A: Obsidian Dark Pro (深空战术蓝图)
 * Theme B: Editorial Light   (浅色情报年鉴)
 * Core Layouts:
 *   1. diorama_3d         — 全球安全四流态势图（3D 立体动态沙盘 · 静态 PNG + 9秒无缝视频）
 *   2. radar_overview     — 全球安全四流态势图（真实地理底图 2D 平面版）
 *   3. naval_osint        — 中美海军主力舰队公开态势（USN 6舰 + PLAN 4舰 · 侧视剪影 + 6格参数）
 *   4. theaters_6         — 6 大热点战区评估矩阵
 *   5. trade_chokepoints  — 贸易流与 6 大海运咽喉
 *   6. capital_safe_haven — 资金流与避险脉冲 (12 维实时行情)
 *   7. aviation_airspace  — 航班流与 4 大敏感空域 (OpenSky / NOTAM)
 * Zero internal skill jargon, zero CDN CORS risk, zero debug labels, real-time geometric layout auditor.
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
      zh: '立体动态沙盘态势图',
      defaultTitle: '全球安全四流态势图',
      defaultSub: '真实地理立体沙盘 · 贸易咽喉 · 避险资金 · 敏感空域 · 舰队 OSINT'
    },
    {
      id: 'radar_overview',
      zh: '真实地理 2D 态势图',
      defaultTitle: '全球安全四流态势图',
      defaultSub: '真实地理底图 · 贸易咽喉 · 避险资金 · 敏感空域 · 舰队 OSINT'
    },
    {
      id: 'naval_osint',
      zh: '中美海军主力舰队态势',
      defaultTitle: '中美海军主力舰队公开态势',
      defaultSub: '航母打击群 · 两栖戒备群 · 舰艇核心技战术参数与战区公开 OSINT'
    },
    {
      id: 'usn_global_fleets',
      zh: '美国整体舰队档案',
      defaultTitle: '美国海军全球六大舰队档案',
      defaultSub: '全 11 艘核航母 · 6 大主力两栖群 · 6 大作战舰队战区与维修休整全景'
    },
    {
      id: 'usn_fleet_single',
      zh: '美国单舰队深度档案',
      defaultTitle: '美海军第 7 舰队深度档案',
      defaultSub: '司令部与旗舰 · 责任防区与咽喉 · 核心基地网 · 配属主力舰全态档案'
    },
    {
      id: 'theaters_6',
      zh: '6 大热点战区评估',
      defaultTitle: '全球六大热点战区风险榜',
      defaultSub: '中东 · 东欧 · 西太 · 东北亚 · 南亚 · 美洲多流共振评估'
    },
    {
      id: 'trade_chokepoints',
      zh: '贸易流与 6 大咽喉',
      defaultTitle: '全球六大海运咽喉风险图',
      defaultSub: '曼德 · 霍尔木兹 · 黑海 · 台海 · 马六甲 · 巴拿马通航监测'
    },
    {
      id: 'capital_safe_haven',
      zh: '资金流与避险脉冲',
      defaultTitle: '全球避险资金流实时脉冲',
      defaultSub: '黄金 · 原油 · VIX · 美元 · 美债 · 军工与信用利差 12 维雷达'
    },
    {
      id: 'aviation_airspace',
      zh: '航班流与敏感空域',
      defaultTitle: '全球四大敏感空域监测图',
      defaultSub: 'OpenSky 实时在飞偏离 · NOTAM 禁飞绕飞与 GNSS 干扰预警'
    }
  ];

  // Unified A/B Dual Theme Tokens
  const THEMES = {
    obsidian_dark: {
      id: 'obsidian_dark',
      zh: '深空战术蓝图',
      code: 'Theme A',
      isDark: true,
      bg: '#0A0F1A',
      card: '#111827',
      soft: '#172033',
      ink: '#F8FAFC',
      sub: '#CBD5E1',
      muted: '#94A3B8',
      border: 'rgba(148,163,184,0.18)',
      borderSolid: '#233046',
      accent: '#38BDF8',
      track: '#1E293B',
      mapOcean: '#0C1322',
      mapLand: '#162033',
      mapStroke: '#2D3F5F',
      mapGrid: 'rgba(56,189,248,0.08)',
      trade: '#F59E0B',
      tradeHot: '#FBBF24',
      capitalStart: '#A855F7',
      capitalEnd: '#38BDF8',
      airL1: { fill: 'rgba(239,68,68,0.22)', stroke: '#EF4444', hatch: 'rgba(248,113,113,0.42)', text: '#FCA5A5' },
      airL2: { fill: 'rgba(245,158,11,0.20)', stroke: '#F59E0B', hatch: 'rgba(251,191,36,0.40)', text: '#FDE68A' },
      airL3: { fill: 'rgba(56,189,248,0.18)', stroke: '#38BDF8', hatch: 'rgba(125,211,252,0.38)', text: '#BAE6FD' },
      usn: '#38BDF8',
      usnBg: 'rgba(56,189,248,0.14)',
      plan: '#F97316',
      planAlt: '#EF4444',
      planBg: 'rgba(249,115,22,0.16)',
      up: '#F87171',
      down: '#34D399'
    },
    editorial_light: {
      id: 'editorial_light',
      zh: '浅色情报年鉴',
      code: 'Theme B',
      isDark: false,
      bg: '#F7F6F2',
      card: '#FFFFFF',
      soft: '#F1F4F8',
      ink: '#0D1321',
      sub: '#475569',
      muted: '#64748B',
      border: '#E2E8F0',
      borderSolid: '#CBD5E1',
      accent: '#1D4ED8',
      track: '#E2E8F0',
      mapOcean: '#EBF3FA',
      mapLand: '#FAF8F3',
      mapStroke: '#94A3B8',
      mapGrid: 'rgba(100,116,139,0.14)',
      trade: '#D96B27',
      tradeHot: '#EA580C',
      capitalStart: '#6D4AFF',
      capitalEnd: '#2563EB',
      airL1: { fill: 'rgba(220,38,38,0.15)', stroke: '#DC2626', hatch: 'rgba(220,38,38,0.35)', text: '#991B1B' },
      airL2: { fill: 'rgba(217,119,6,0.15)', stroke: '#D97706', hatch: 'rgba(217,119,6,0.34)', text: '#92400E' },
      airL3: { fill: 'rgba(37,99,235,0.13)', stroke: '#2563EB', hatch: 'rgba(37,99,235,0.30)', text: '#1E40AF' },
      usn: '#1D4ED8',
      usnBg: '#EFF6FF',
      plan: '#B91C1C',
      planAlt: '#DC2626',
      planBg: '#FEF2F2',
      up: '#DC2626',
      down: '#059669'
    }
  };

  function resolveTheme(id) {
    if (id === 'editorial_light' || id === 'gallery_white' || id === 'light') return THEMES.editorial_light;
    return THEMES.obsidian_dark;
  }

  const spState = {
    layout: 'diorama_3d',
    format: 'xhs_34',
    theme: 'obsidian_dark',
    fleetCode: '7th',
    scale: 2,
    customTitle: '',
    customSubtitle: '',
    showTradeLayer: true,
    showCapitalLayer: true,
    showAviationLayer: true,
    showNavalLayer: true,
    isPlaying: true,
    dragPitch: 0,
    dragYaw: 0,
    isRecording: false,
    recordProgress: 0,
    lastAudit: null
  };

  let dioramaRafId = null;
  let loopStartMs = 0;

  function ensureQrImage() {
    if (qrImg || typeof Image === 'undefined') return;
    qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.onload = () => {
      qrLoaded = true;
      redrawActiveCanvas();
    };
    qrImg.onerror = () => { qrLoaded = false; };
    qrImg.src = QR_URL;
  }

  function getGeo() {
    if (typeof window !== 'undefined' && window.FinHubWorldGeo) return window.FinHubWorldGeo;
    if (typeof globalThis !== 'undefined' && globalThis.FinHubWorldGeo) return globalThis.FinHubWorldGeo;
    return null;
  }

  function getNavalAssets() {
    if (typeof window !== 'undefined' && window.FinHubNavalAssets) return window.FinHubNavalAssets;
    if (typeof globalThis !== 'undefined' && globalThis.FinHubNavalAssets) return globalThis.FinHubNavalAssets;
    return null;
  }

  function getDioramaEngine() {
    if (typeof window !== 'undefined' && window.FinHubSecurity3DDiorama) return window.FinHubSecurity3DDiorama;
    if (typeof globalThis !== 'undefined' && globalThis.FinHubSecurity3DDiorama) return globalThis.FinHubSecurity3DDiorama;
    return null;
  }

  function getFormatMeta(id) { return FORMATS.find(f => f.id === id) || FORMATS[0]; }
  function getLayoutMeta(id) { return LAYOUTS.find(l => l.id === id) || LAYOUTS[0]; }
  function unicodeLen(str) { return Array.from(String(str || '')).length; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  function riskColor(score, isDark) {
    const s = Number(score) || 0;
    if (s >= 75) return isDark ? '#F87171' : '#DC2626';
    if (s >= 60) return isDark ? '#FB923C' : '#EA580C';
    if (s >= 45) return isDark ? '#FBBF24' : '#D97706';
    if (s >= 30) return isDark ? '#60A5FA' : '#2563EB';
    return isDark ? '#34D399' : '#059669';
  }

  function stopDioramaLoop() {
    if (dioramaRafId && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(dioramaRafId);
    dioramaRafId = null;
  }

  function redrawActiveCanvas() {
    if (typeof document === 'undefined') return;
    const canvas = document.getElementById('poster-canvas');
    if (!canvas) return;
    const mode = window.state && window.state.posterMode;
    if (mode && mode !== 'global_security_full') return;
    drawPosterCanvas(canvas);
  }

  function syncThemeToMainModule(themeId) {
    if (typeof window !== 'undefined' && window.FinHubGlobalSecurity && typeof window.FinHubGlobalSecurity.setTheme === 'function') {
      const target = themeId === 'editorial_light' ? 'light' : 'dark';
      const cur = window.FinHubGlobalSecurity.getState && window.FinHubGlobalSecurity.getState();
      if (!cur || cur.theme !== target) {
        window.FinHubGlobalSecurity.setTheme(target, { fromPoster: true });
      }
    }
  }

  // ==================== Geometric Quality Self-Auditor ====================
  function createAuditor(W, H, footerTop) {
    const boxes = [];
    const hOverflows = [];
    const footerOverlaps = [];
    const textCollisions = [];

    function registerBox(kind, text, x, y, w, h, allowOverlap) {
      const box = { kind, text: String(text || '').slice(0, 28), x, y, w, h, allowOverlap: !!allowOverlap };
      if (x < -1 || x + w > W + 1) hOverflows.push(box);
      if (kind !== 'footer' && y + h > footerTop + 1) footerOverlaps.push(box);
      if (!allowOverlap && kind === 'text') {
        for (let i = 0; i < boxes.length; i++) {
          const b = boxes[i];
          if (b.kind !== 'text' || b.allowOverlap) continue;
          const ox = Math.min(x + w, b.x + b.w) - Math.max(x, b.x);
          const oy = Math.min(y + h, b.y + b.h) - Math.max(y, b.y);
          if (ox > 4 && oy > 3) {
            textCollisions.push({ a: box.text, b: b.text, ox: Math.round(ox), oy: Math.round(oy) });
          }
        }
      }
      boxes.push(box);
    }

    function drawTrackedText(ctx, text, x, y, maxW, fontSize, opts) {
      const s = String(text == null ? '' : text);
      if (!s) return 0;
      const o = opts || {};
      const align = o.align || 'left';
      const rawW = ctx.measureText(s).width;
      let out = s;
      // Only truncate if maxW is explicitly exceeded and noWrapTruncate is allowed; prefer shrink-to-fit first!
      if (maxW && rawW > maxW) {
        if (o.noEllipsis) {
          out = s;
        } else {
          out = fitSingleLine(ctx, s, maxW);
        }
      }
      const finalW = Math.min(ctx.measureText(out).width, maxW || 9999);
      const bx = align === 'right' ? x - finalW : align === 'center' ? x - finalW / 2 : x;
      ctx.textAlign = align;
      ctx.textBaseline = o.baseline || 'top';
      ctx.fillText(out, x, y);
      registerBox(o.kind || 'text', out, bx, y, finalW, fontSize || 14, o.allowOverlap);
      return finalW;
    }

    function summarize(title) {
      const titleLen = unicodeLen(title);
      return {
        ok: hOverflows.length === 0 && footerOverlaps.length === 0 && textCollisions.length === 0 && titleLen <= 20,
        width: W,
        height: H,
        titleLen,
        boxCount: boxes.length,
        hOverflows,
        footerOverlaps,
        textCollisions
      };
    }

    return { registerBox, drawTrackedText, summarize };
  }

  function fitSingleLine(ctx, text, maxW) {
    const s = String(text == null ? '' : text);
    if (!maxW || ctx.measureText(s).width <= maxW) return s;
    const chars = Array.from(s);
    while (chars.length > 1 && ctx.measureText(chars.join('') + '…').width > maxW) chars.pop();
    return chars.join('') + '…';
  }

  function wrapLines(ctx, text, maxW, maxLines) {
    const raw = String(text == null ? '' : text).trim();
    if (!raw) return [];
    const chars = Array.from(raw);
    const lines = [];
    let cur = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === '\n') {
        lines.push(cur);
        cur = '';
        if (maxLines && lines.length >= maxLines) break;
        continue;
      }
      const next = cur + ch;
      if (ctx.measureText(next).width > maxW && cur.length > 0) {
        lines.push(cur);
        cur = ch;
        if (maxLines && lines.length >= maxLines) {
          lines[lines.length - 1] = fitSingleLine(ctx, lines[lines.length - 1], maxW);
          cur = '';
          break;
        }
      } else {
        cur = next;
      }
    }
    if (cur && (!maxLines || lines.length < maxLines)) lines.push(cur);
    return lines;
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

  function fillCard(ctx, x, y, w, h, r, fill, stroke) {
    rRect(ctx, x, y, w, h, r);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }

  function normalizeSnapshot(raw) {
    if (!raw || typeof raw !== 'object') return null;
    const gsri = raw.gsri || {};
    const flows = raw.flows || {};
    const trade = flows.trade || raw.trade || {};
    const capital = flows.capital || raw.capital || {};
    const aviation = flows.aviation || raw.aviation || {};
    const naval = flows.naval || raw.naval || {};
    const vessels = naval.vessels || naval.fleet || [];
    const resSignals = raw.resonanceSignals || (raw.resonance && raw.resonance.signals) || [];
    return {
      updatedAt: raw.fetchedAt || raw.updatedAt || '2026-12-28',
      gsri: {
        composite: gsri.compositeScore ?? gsri.composite ?? 59,
        alertLevel: gsri.alert || gsri.alertLevel || { code: 'L3', label: '区域戒备' },
        pillars: gsri.pillars || { trade: 59, capital: 35, aviation: 55, naval: 83 }
      },
      resonance: {
        signals: resSignals.map((s) => (typeof s === 'string' ? { title: s } : {
          title: s.detail ? `${s.title}：${s.detail}` : (s.title || s.summary || ''),
          severity: s.severity || 'medium'
        }))
      },
      theaters: gsri.theaters || raw.theaters || [],
      trade: {
        score: trade.score ?? (gsri.pillars && gsri.pillars.trade) ?? 59,
        chokepoints: trade.chokepoints || []
      },
      capital: {
        score: capital.score ?? (gsri.pillars && gsri.pillars.capital) ?? 35,
        regime: (capital.regime && capital.regime.label) || capital.regime || '温和防御',
        signals: capital.signals || []
      },
      aviation: {
        score: aviation.score ?? (gsri.pillars && gsri.pillars.aviation) ?? 55,
        zones: aviation.zones || []
      },
      naval: {
        score: naval.score ?? (gsri.pillars && gsri.pillars.naval) ?? 83,
        deployedCarriers: naval.deployedCarriersCount ?? naval.deployedCarriers ?? 4,
        deployedAmphib: naval.deployedAmphib ?? Math.max(2, (naval.deployedTotalCount || 6) - (naval.deployedCarriersCount || 4)),
        fleet: vessels
      }
    };
  }

  function getSnapshot() {
    if (typeof window !== 'undefined' && window.FinHubGlobalSecurity) {
      const raw = typeof window.FinHubGlobalSecurity.getSnapshot === 'function'
        ? window.FinHubGlobalSecurity.getSnapshot()
        : (typeof window.FinHubGlobalSecurity.getState === 'function' && window.FinHubGlobalSecurity.getState()?.snapshot);
      if (raw) return normalizeSnapshot(raw);
    }
    return {
      updatedAt: '2026-12-28T08:00:00Z',
      gsri: {
        composite: 59,
        alertLevel: { code: 'L3', label: '区域戒备' },
        pillars: { trade: 59, capital: 35, aviation: 55, naval: 83 }
      },
      resonance: {
        signals: [
          { icon: 'chokepoint', title: '[曼德海峡] 航运风险维持高位，商船绕行比例 42% · 预警 L3', severity: 'high' },
          { icon: 'capital', title: '[避险资金] 环球避险资本加速流入纽约及苏黎世，规模上升 18%', severity: 'medium' },
          { icon: 'airspace', title: '[空域预警] 黑海与中东多区发布冲突禁飞航告 · L1/L2 级', severity: 'high' },
          { icon: 'naval', title: '[舰队部署] 航母打击群 CVN-75 与 CVN-72 处高戒备巡航态势', severity: 'medium' }
        ],
        pricingGap: { label: '物理承压领先金融定价', gap: 24 }
      },
      theaters: [
        { id: 'middle-east', name: '中东与红海地区', riskScore: 63, level: '高度紧张', flowDrivers: ['曼德 67', '霍尔木兹 57', 'L2空域'] },
        { id: 'eastern-europe', name: '俄乌与黑海航道', riskScore: 61, level: '高度紧张', flowDrivers: ['博斯普鲁斯 65', 'L1禁飞'] },
        { id: 'west-pacific', name: '亚太与台海区域', riskScore: 48, level: '区域戒备', flowDrivers: ['台海 55', 'CVN-73/70'] },
        { id: 'northeast-asia', name: '东北亚 · 朝鲜半岛', riskScore: 42, level: '常态关注', flowDrivers: ['第7舰队前沿'] },
        { id: 'south-asia', name: '南亚 · 印度洋航道', riskScore: 39, level: '常态关注', flowDrivers: ['能源主航道'] },
        { id: 'americas-panama', name: '美洲 · 巴拿马通道', riskScore: 37, level: '常态关注', flowDrivers: ['巴拿马 39'] }
      ],
      trade: {
        score: 59,
        chokepoints: [
          { id: 'bab-el-mandeb', name: '曼德海峡 / 红海航道', lat: 12.6, lon: 43.3, riskScore: 67, shareLabel: '~12% 全球海运 · ~30% 集装箱', baselineDailyTransits: 58, detourImpact: '绕行好望角增加 10–14 天航程与保费溢价', gdeltHits: 12 },
          { id: 'bosphorus', name: '博斯普鲁斯 / 黑海航道', lat: 41.1, lon: 29.1, riskScore: 65, shareLabel: '黑海粮食与欧亚能源出海口', baselineDailyTransits: 108, detourImpact: '水雷/无人艇直接推升战争险费率', gdeltHits: 9 },
          { id: 'hormuz', name: '霍尔木兹海峡', lat: 26.5, lon: 56.3, riskScore: 57, shareLabel: '~20% 全球石油与 LNG 海运', baselineDailyTransits: 85, detourImpact: '全球能源定价最敏感节点，无等量管道替代', gdeltHits: 6 },
          { id: 'taiwan-strait', name: '台湾海峡', lat: 24.1, lon: 119.5, riskScore: 55, shareLabel: '~40% 全球主力集装箱船队水道', baselineDailyTransits: 145, detourImpact: '全球半导体与电子供应链核心交汇区', gdeltHits: 8 },
          { id: 'panama', name: '巴拿马运河', lat: 9.1, lon: -79.7, riskScore: 39, shareLabel: '~5% 全球海运 · 美东-亚洲快线', baselineDailyTransits: 34, detourImpact: '水位与通行调度影响美湾 LNG 运价', gdeltHits: 2 },
          { id: 'malacca', name: '马六甲海峡', lat: 2.5, lon: 101.2, riskScore: 37, shareLabel: '~25% 全球海运 · 东亚能源干线', baselineDailyTransits: 240, detourImpact: '绕行巽他/龙目海峡显著拉长东亚周转', gdeltHits: 3 }
        ]
      },
      capital: {
        score: 35,
        regime: '温和防御',
        signals: [
          { id: 'gold', ticker: 'GC=F', name: 'COMEX 黄金', category: '避险核心', price: 2718.5, chg1d: 0.92, chg5d: 2.35, riskDir: 'up' },
          { id: 'brent', ticker: 'BZ=F', name: '布伦特原油', category: '能源溢价', price: 76.4, chg1d: 1.48, chg5d: 3.12, riskDir: 'up' },
          { id: 'vix', ticker: '^VIX', name: 'CBOE 恐慌 VIX', category: '波动脉冲', price: 18.6, chg1d: 4.15, chg5d: 8.40, riskDir: 'up' },
          { id: 'dxy', ticker: 'DX-Y.NYB', name: '美元指数 DXY', category: '美元回流', price: 106.2, chg1d: 0.34, chg5d: 0.98, riskDir: 'up' },
          { id: 'us10y', ticker: '^TNX', name: '美债 10Y 收益率', category: '主权避险', price: 4.38, chg1d: -0.95, chg5d: -2.10, riskDir: 'down' },
          { id: 'defense_etf', ticker: 'ITA', name: '美国军工 ETF', category: '军工资金', price: 158.2, chg1d: 1.12, chg5d: 2.84, riskDir: 'up' },
          { id: 'shipping_etf', ticker: 'BOAT', name: '全球海运 ETF', category: '航运溢价', price: 32.8, chg1d: 1.65, chg5d: 4.10, riskDir: 'up' },
          { id: 'airlines_etf', ticker: 'JETS', name: '全球航空 ETF', category: '空域承压', price: 21.4, chg1d: -0.78, chg5d: -1.85, riskDir: 'down' },
          { id: 'hyg', ticker: 'HYG', name: '高收益信用债 ETF', category: '信用偏好', price: 78.6, chg1d: -0.22, chg5d: -0.58, riskDir: 'down' },
          { id: 'tlt', ticker: 'TLT', name: '20Y+ 长久期美债', category: '久期避险', price: 91.2, chg1d: 0.65, chg5d: 1.44, riskDir: 'up' },
          { id: 'eem', ticker: 'EEM', name: '新兴市场 ETF', category: '跨境撤离', price: 43.1, chg1d: -0.45, chg5d: -1.25, riskDir: 'down' },
          { id: 'usdchf', ticker: 'CHF=X', name: '美元/瑞郎', category: '传统避险', price: 0.878, chg1d: -0.31, chg5d: -0.82, riskDir: 'down' }
        ]
      },
      aviation: {
        score: 55,
        zones: [
          { id: 'easteurope-blacksea', name: '东欧 · 黑海与俄乌空域', notamLevel: 1, notamLabel: 'Level 1 · 禁飞核心区', riskScore: 84, baselineFlights: 260, liveFlights: 12, deviationPct: -95, notamNote: '乌克兰全境及黑海北部持续禁飞，欧亚航线沿黑海西南缘绕行。' },
          { id: 'mideast-gulf', name: '中东 · 波斯湾与红海空域', notamLevel: 2, notamLabel: 'Level 2 · 高危绕飞区', riskScore: 68, baselineFlights: 420, liveFlights: 285, deviationPct: -32, notamNote: '也门、红海南部及伊拉克维持绕飞与巡航高度限制。' },
          { id: 'east-med', name: '东地中海 · 黎凡特走廊', notamLevel: 2, notamLabel: 'Level 2 · GNSS 干扰区', riskScore: 62, baselineFlights: 290, liveFlights: 215, deviationPct: -26, notamNote: '塞浦路斯至黎凡特沿海常态监测到 GPS 导航欺骗干扰。' },
          { id: 'westpac-taiwan', name: '西太 · 台海与东海走廊', notamLevel: 3, notamLabel: 'Level 3 · 常规高频监测', riskScore: 44, baselineFlights: 540, liveFlights: 512, deviationPct: -5, notamNote: '全球最繁忙商业航路之一，持续监测临时禁航区动态。' }
        ]
      },
      naval: {
        score: 83,
        deployedCarriers: 4,
        deployedAmphib: 2,
        fleet: []
      }
    };
  }

  // ==================== Common Magazine Header & Official DAVYLAB Footer ====================
  function drawHeader(ctx, pal, W, padX, title, subtitle, snap, auditor, opts) {
    const o = opts || {};
    const gsri = (snap && snap.gsri) || { composite: 59, alertLevel: { code: 'L3', label: '区域戒备' } };
    const topY = 30;
    const isNaval = Boolean(o.isNaval);

    // Subtle dark blueprint corner ticks & faint radar graphic in top-right (Theme A signature)
    if (pal.isDark) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56,189,248,0.16)';
      ctx.lineWidth = 1;
      const rx = W - padX - 58, ry = 88;
      [26, 46, 66].forEach((rr) => {
        ctx.beginPath(); ctx.arc(rx, ry, rr, 0, Math.PI * 2); ctx.stroke();
      });
      ctx.beginPath(); ctx.moveTo(rx - 70, ry); ctx.lineTo(rx + 70, ry); ctx.moveTo(rx, ry - 70); ctx.lineTo(rx, ry + 70); ctx.stroke();
      const rg = ctx.createRadialGradient(rx, ry, 2, rx, ry, 64);
      rg.addColorStop(0, 'rgba(56,189,248,0.22)');
      rg.addColorStop(1, 'rgba(56,189,248,0)');
      ctx.fillStyle = rg;
      ctx.beginPath(); ctx.moveTo(rx, ry); ctx.arc(rx, ry, 64, -Math.PI * 0.72, -Math.PI * 0.35); ctx.closePath(); ctx.fill();
      ctx.restore();
    }

    // Left eyebrow pill
    const eyebrow = 'FINHUB · GLOBAL SECURITY & FOUR-FLOW AI RADAR';
    ctx.font = '700 13px ui-monospace, SFMono-Regular, Menlo, monospace';
    const ew = ctx.measureText(eyebrow).width + 24;
    fillCard(ctx, padX, topY, ew, 26, 13, pal.isDark ? 'rgba(56,189,248,0.10)' : '#EFF4FA', pal.isDark ? 'rgba(56,189,248,0.34)' : '#CBD5E1');
    ctx.fillStyle = pal.isDark ? '#7DD3FC' : '#1E3A8A';
    auditor.drawTrackedText(ctx, eyebrow, padX + 12, topY + 6.5, ew - 20, 13, { allowOverlap: true });

    // Right status / index badge (clean editorial style, zero developer debug tags)
    if (isNaval) {
      const navalScore = (snap && snap.naval && snap.naval.score) || 83;
      const bw = 196, bh = 54;
      const bx = W - padX - bw, by = topY + 4;
      fillCard(ctx, bx, by, bw, bh, 12, pal.isDark ? '#111C30' : '#1E293B', pal.isDark ? 'rgba(56,189,248,0.42)' : '#1E293B');
      ctx.font = '800 28px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.isDark ? '#38BDF8' : '#FFFFFF';
      auditor.drawTrackedText(ctx, `${navalScore}`, bx + 16, by + 11, 56, 28, { allowOverlap: true });
      ctx.font = '600 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = '#94A3B8';
      auditor.drawTrackedText(ctx, '/100', bx + 54, by + 24, 40, 13, { allowOverlap: true });
      ctx.font = '700 10.5px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = '#CBD5E1';
      auditor.drawTrackedText(ctx, 'OSINT 活跃指数', bx + 104, by + 13, 86, 11, { allowOverlap: true });
      ctx.font = '600 10px ui-monospace, monospace';
      ctx.fillStyle = '#94A3B8';
      auditor.drawTrackedText(ctx, 'USN / PLAN', bx + 104, by + 30, 86, 10, { allowOverlap: true });
    } else {
      const badgeTxt = `GSRI ${gsri.composite}/100 · ${(gsri.alertLevel && gsri.alertLevel.code) || 'L3'} ${(gsri.alertLevel && gsri.alertLevel.label) || '区域戒备'}`;
      ctx.font = '800 13.5px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
      const bw = ctx.measureText(badgeTxt).width + 32;
      const bx = W - padX - bw;
      const rCol = riskColor(gsri.composite, pal.isDark);
      fillCard(ctx, bx, topY - 1, bw, 30, 15, pal.isDark ? 'rgba(245,158,11,0.14)' : '#FFFFFF', pal.isDark ? 'rgba(245,158,11,0.45)' : '#E2E8F0');
      ctx.beginPath();
      ctx.arc(bx + 14, topY + 14, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = rCol;
      ctx.fill();
      ctx.fillStyle = pal.isDark ? '#FDE68A' : '#0D1321';
      auditor.drawTrackedText(ctx, badgeTxt, bx + 24, topY + 7.5, bw - 28, 14, { allowOverlap: true });
    }

    // Main Title
    const titleSize = W >= 1400 ? 44 : 40;
    ctx.font = `800 ${titleSize}px "PingFang SC", "Microsoft YaHei", "Noto Sans SC", system-ui, sans-serif`;
    ctx.fillStyle = pal.ink;
    auditor.drawTrackedText(ctx, title, padX, topY + 38, W - padX * 2 - (isNaval ? 215 : 16), titleSize);

    // Subtitle
    ctx.font = '500 16px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    ctx.fillStyle = pal.sub;
    auditor.drawTrackedText(ctx, subtitle, padX, topY + 38 + titleSize + 10, W - padX * 2 - (isNaval ? 215 : 16), 16);

    return topY + 38 + titleSize + 40;
  }

  function drawFooter(ctx, pal, W, H, padX, footerTop, auditor, opts) {
    const o = opts || {};
    ctx.save();
    // Hairline divider
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, footerTop);
    ctx.lineTo(W - padX, footerTop);
    ctx.stroke();

    const qrBox = 74;
    const qrX = W - padX - qrBox;
    const qrY = footerTop + Math.round((H - footerTop - qrBox) / 2);

    // Official DAVYLAB QR inside pure white rounded quiet-zone frame
    fillCard(ctx, qrX, qrY, qrBox, qrBox, 10, '#FFFFFF', pal.isDark ? 'rgba(255,255,255,0.22)' : '#CBD5E1');
    if (qrLoaded && qrImg) {
      ctx.drawImage(qrImg, qrX + 5, qrY + 5, qrBox - 10, qrBox - 10);
    } else {
      ctx.fillStyle = '#0F172A';
      ctx.font = '800 11px ui-monospace, monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('DAVYLAB', qrX + qrBox / 2, qrY + qrBox / 2 - 7);
      ctx.font = '600 9.5px "PingFang SC", sans-serif';
      ctx.fillStyle = '#475569';
      ctx.fillText('公众号扫码', qrX + qrBox / 2, qrY + qrBox / 2 + 9);
    }

    const textMaxW = W - padX * 2 - qrBox - 22;
    // Line 1: Growth CTA (收藏 · 转发 · 关注 DAVYLAB)
    ctx.font = '700 13.5px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    ctx.fillStyle = pal.ink;
    auditor.drawTrackedText(ctx, '收藏 · 转发 · 关注 DAVYLAB 公众号获取四流安全与宏观工具', padX, footerTop + 14, textMaxW, 14, { kind: 'footer' });

    // Line 2: Data口径 & OSINT disclaimer
    ctx.font = '500 11.5px "PingFang SC", "Microsoft YaHei", system-ui, sans-serif';
    ctx.fillStyle = pal.sub;
    const disc = o.isNaval
      ? '数据口径：截至 2026 年 12 月公开防务资料、IISS / USNI / GDELT OSINT 汇总（战区级态势，非实时 GPS），仅供研究参考。'
      : '风险提示：基于公开行情、海运运价、OpenSky 民航与 USNI/GDELT 公开 OSINT 交叉研判（非实时 GPS），仅供研究参考，不构成投资建议。';
    auditor.drawTrackedText(ctx, disc, padX, footerTop + 38, textMaxW, 12, { kind: 'footer' });

    // Line 3: Brand endorsement
    ctx.font = '700 12px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = pal.muted;
    auditor.drawTrackedText(ctx, 'FinHub · Global Security AI Radar · By DAVYLAB', padX, footerTop + 62, textMaxW, 12, { kind: 'footer' });
    ctx.restore();
  }

  // ==================== Shared GSRI KPI Strip + 5-Item Visual Legend Bar + Twin Bottom Cards ====================
  function drawGsriKpiStrip(ctx, pal, x, y, w, h, snap, auditor) {
    const gsri = (snap && snap.gsri) || { composite: 59, pillars: { trade: 59, capital: 35, aviation: 55, naval: 83 } };
    const p = gsri.pillars || {};

    fillCard(ctx, x, y, w, h, 14, pal.card, pal.border);

    // Left highlighted GSRI Composite Block
    const leftW = Math.round(w * 0.215);
    fillCard(
      ctx, x + 6, y + 6, leftW - 12, h - 12, 10,
      pal.isDark ? 'rgba(245,158,11,0.10)' : '#F8FAFC',
      pal.isDark ? 'rgba(245,158,11,0.34)' : '#E2E8F0'
    );
    ctx.font = '800 38px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = riskColor(gsri.composite, pal.isDark);
    auditor.drawTrackedText(ctx, String(gsri.composite ?? 59), x + 6 + (leftW - 12) / 2, y + 16, leftW - 20, 38, { align: 'center', allowOverlap: true });
    ctx.font = '700 12px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = pal.sub;
    auditor.drawTrackedText(ctx, 'GSRI 综合安全风险', x + 6 + (leftW - 12) / 2, y + h - 26, leftW - 18, 12, { align: 'center', allowOverlap: true });

    // Right 4 Pillar Columns with progress bar + mini trend sparkline
    const cols = [
      { label: '贸易流 (25%)', val: p.trade ?? 59, color: pal.trade, spark: [0.35, 0.48, 0.44, 0.62, 0.56, 0.72, 0.68] },
      { label: '资金流 (25%)', val: p.capital ?? 35, color: pal.capitalStart, spark: [0.30, 0.42, 0.36, 0.58, 0.45, 0.39, 0.48] },
      { label: '航班流 (20%)', val: p.aviation ?? 55, color: pal.isDark ? '#818CF8' : '#EA580C', spark: [0.40, 0.44, 0.56, 0.51, 0.66, 0.59, 0.64] },
      { label: '舰队态势 (30%)', val: p.naval ?? 83, color: pal.usn, spark: [0.55, 0.62, 0.68, 0.74, 0.78, 0.82, 0.85] }
    ];
    const colAreaX = x + leftW + 10;
    const colAreaW = w - leftW - 22;
    const colW = colAreaW / 4;

    cols.forEach((c, idx) => {
      const cx = colAreaX + idx * colW;
      const cw = colW - 14;
      if (idx > 0) {
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(cx - 7, y + 14);
        ctx.lineTo(cx - 7, y + h - 14);
        ctx.stroke();
      }
      ctx.font = '700 13px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.ink;
      auditor.drawTrackedText(ctx, c.label, cx, y + 14, cw - 36, 13, { allowOverlap: true });

      ctx.font = '800 16px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = c.color;
      auditor.drawTrackedText(ctx, String(c.val), cx + cw, y + 12, 34, 16, { align: 'right', allowOverlap: true });

      // Progress bar
      const barY = y + 38;
      fillCard(ctx, cx, barY, cw, 6, 3, pal.track);
      fillCard(ctx, cx, barY, Math.max(8, cw * (Math.min(100, Number(c.val) || 0) / 100)), 6, 3, c.color);

      // Sleek mini trend sparkline below bar
      const spTop = y + 54;
      const spH = h - 66;
      if (spH >= 14) {
        ctx.save();
        ctx.beginPath();
        c.spark.forEach((v, si) => {
          const sx = cx + (si / (c.spark.length - 1)) * cw;
          const sy = spTop + spH * (1 - v);
          if (si === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        });
        ctx.strokeStyle = c.color;
        ctx.lineWidth = 1.8;
        ctx.stroke();
        ctx.lineTo(cx + cw, spTop + spH);
        ctx.lineTo(cx, spTop + spH);
        ctx.closePath();
        const sg = ctx.createLinearGradient(0, spTop, 0, spTop + spH);
        sg.addColorStop(0, c.color + (pal.isDark ? '33' : '24'));
        sg.addColorStop(1, c.color + '00');
        ctx.fillStyle = sg;
        ctx.fill();
        ctx.restore();
      }
    });
  }

  function drawFiveItemLegendBar(ctx, pal, x, y, w, h, auditor) {
    fillCard(ctx, x, y, w, h, 10, pal.card, pal.border);

    const items = [
      { kind: 'trade', title: '海上贸易航线', sub: '线宽=咽喉承压' },
      { kind: 'capital', title: '避险资金流向', sub: '流向避险枢纽' },
      { kind: 'airspace', title: '敏感/禁飞空域', sub: 'L1–L3 分级' },
      { kind: 'chokepoint', title: '全球咽喉节点', sub: '数值=风险分' },
      { kind: 'naval', title: '舰队公开 OSINT', sub: '非实时 GPS' }
    ];
    const slotW = (w - 20) / items.length;
    const midY = y + h / 2;

    items.forEach((it, idx) => {
      const sx = x + 10 + idx * slotW;
      const ix = sx + 8;

      ctx.save();
      if (it.kind === 'trade') {
        ctx.strokeStyle = pal.trade;
        ctx.lineWidth = 3.2;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(ix, midY); ctx.lineTo(ix + 24, midY); ctx.stroke();
      } else if (it.kind === 'capital') {
        ctx.strokeStyle = pal.capitalStart;
        ctx.lineWidth = 2.2;
        ctx.setLineDash([4, 3]);
        ctx.beginPath(); ctx.moveTo(ix, midY + 4); ctx.quadraticCurveTo(ix + 12, midY - 8, ix + 24, midY); ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = pal.capitalEnd;
        ctx.beginPath(); ctx.moveTo(ix + 25, midY); ctx.lineTo(ix + 19, midY - 4); ctx.lineTo(ix + 19, midY + 4); ctx.closePath(); ctx.fill();
      } else if (it.kind === 'airspace') {
        fillCard(ctx, ix + 2, midY - 8, 20, 16, 3, pal.airL1.fill, pal.airL1.stroke);
        ctx.strokeStyle = pal.airL1.hatch;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(ix + 4, midY + 7); ctx.lineTo(ix + 13, midY - 7);
        ctx.moveTo(ix + 10, midY + 7); ctx.lineTo(ix + 19, midY - 7);
        ctx.stroke();
      } else if (it.kind === 'chokepoint') {
        ctx.beginPath(); ctx.arc(ix + 12, midY, 8.5, 0, Math.PI * 2); ctx.fillStyle = pal.trade + '33'; ctx.fill();
        ctx.beginPath(); ctx.arc(ix + 12, midY, 5, 0, Math.PI * 2); ctx.fillStyle = pal.trade; ctx.fill();
        ctx.beginPath(); ctx.arc(ix + 12, midY, 2, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();
      } else if (it.kind === 'naval') {
        ctx.beginPath();
        ctx.moveTo(ix + 12, midY - 7);
        ctx.lineTo(ix + 19, midY);
        ctx.lineTo(ix + 12, midY + 7);
        ctx.lineTo(ix + 5, midY);
        ctx.closePath();
        ctx.fillStyle = pal.usn;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      ctx.restore();

      const tx = ix + 31;
      const tw = slotW - 40;
      ctx.font = '700 12px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.ink;
      auditor.drawTrackedText(ctx, it.title, tx, y + 10, tw, 12, { allowOverlap: true });
      ctx.font = '500 10.5px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.muted;
      auditor.drawTrackedText(ctx, it.sub, tx, y + 28, tw, 11, { allowOverlap: true });
    });
  }

  function drawBottomTwinCards(ctx, pal, x, y, w, h, snap, auditor) {
    const gap = 16;
    const cardW = (w - gap) / 2;

    // Left Card: AI 四流共振实时预警
    fillCard(ctx, x, y, cardW, h, 14, pal.card, pal.border);
    // Left vertical alert accent bar
    fillCard(ctx, x + 14, y + 16, 4, 20, 2, pal.trade);
    ctx.font = '800 15px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = pal.ink;
    auditor.drawTrackedText(ctx, 'AI 四流共振实时预警', x + 26, y + 16, cardW - 40, 15, { allowOverlap: true });

    const sigs = (snap && snap.resonance && Array.isArray(snap.resonance.signals) && snap.resonance.signals.length)
      ? snap.resonance.signals.slice(0, 4)
      : [
          { title: '[曼德海峡] 航运风险维持高位，商船绕行与保费溢价延续', severity: 'high' },
          { title: '[避险资金] 资金加速流向黄金、美债与瑞郎等防御枢纽', severity: 'medium' },
          { title: '[空域预警] 黑海与中东多区维持 L1/L2 禁飞与绕飞航告', severity: 'high' },
          { title: '[舰队态势] 多支航母打击群处于前沿战备巡航状态', severity: 'medium' }
        ];
    const rowStep = Math.floor((h - 52) / Math.max(1, Math.min(4, sigs.length)));
    sigs.forEach((sig, i) => {
      const ry = y + 48 + i * rowStep;
      const dotCol = i === 0 ? pal.trade : i === 1 ? pal.capitalStart : i === 2 ? pal.up : pal.usn;
      ctx.beginPath();
      ctx.arc(x + 22, ry + 8, 4, 0, Math.PI * 2);
      ctx.fillStyle = dotCol;
      ctx.fill();
      ctx.font = '500 12.5px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.sub;
      const lineText = typeof sig === 'string' ? sig : (sig.title || sig.summary || '');
      auditor.drawTrackedText(ctx, lineText, x + 34, ry + 1, cardW - 48, 13, { allowOverlap: true });
    });

    // Right Card: 焦点战区风险 Top 3
    const rx = x + cardW + gap;
    fillCard(ctx, rx, y, cardW, h, 14, pal.card, pal.border);
    fillCard(ctx, rx + 14, y + 16, 4, 20, 2, pal.up);
    ctx.font = '800 15px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = pal.ink;
    auditor.drawTrackedText(ctx, '焦点战区风险 Top 3', rx + 26, y + 16, cardW - 40, 15, { allowOverlap: true });

    const top3 = ((snap && snap.theaters) || []).slice(0, 3);
    const tStep = Math.floor((h - 54) / 3);
    top3.forEach((th, i) => {
      const ty = y + 48 + i * tStep;
      const sc = Number(th.riskScore || 50);
      const col = riskColor(sc, pal.isDark);
      ctx.font = '800 13px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.muted;
      auditor.drawTrackedText(ctx, `0${i + 1}`, rx + 18, ty + 2, 24, 13, { allowOverlap: true });
      ctx.font = '700 13.5px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.ink;
      auditor.drawTrackedText(ctx, th.name || '', rx + 46, ty + 1, cardW - 120, 14, { allowOverlap: true });
      ctx.font = '800 14px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = col;
      auditor.drawTrackedText(ctx, `${sc}/100`, rx + cardW - 18, ty + 1, 60, 14, { align: 'right', allowOverlap: true });

      const by = ty + 23;
      const bw = cardW - 64;
      fillCard(ctx, rx + 46, by, bw, 7, 3.5, pal.track);
      fillCard(ctx, rx + 46, by, Math.max(10, bw * (sc / 100)), 7, 3.5, col);
    });
  }

  // ==================== Real-Geography 2D Tactical Map Renderer (Canvas) ====================
  function drawRealGeo2DMap(ctx, pal, box, snap, auditor) {
    const geo = getGeo();
    ctx.save();
    fillCard(ctx, box.x, box.y, box.w, box.h, 14, pal.mapOcean, pal.border);
    rRect(ctx, box.x, box.y, box.w, box.h, 14);
    ctx.clip();

    const tf = geo ? geo.getFitTransform(box, 0.015) : { scale: box.w / 960, ox: box.x, oy: box.y, drawW: box.w, drawH: box.h };
    const toScreen = (lon, lat) => {
      if (geo) {
        const [rx, ry] = geo.projectRobinson(lon, lat);
        return [tf.ox + rx * tf.scale, tf.oy + ry * tf.scale];
      }
      return [box.x + ((lon + 180) / 360) * box.w, box.y + ((90 - lat) / 180) * box.h];
    };

    // 1. 30° Robinson Graticule
    if (geo) {
      const grat = geo.getGraticuleLines(30, 30);
      ctx.strokeStyle = pal.mapGrid;
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      grat.meridians.forEach((m) => {
        m.pts.forEach((p, idx) => {
          const sx = tf.ox + p[0] * tf.scale, sy = tf.oy + p[1] * tf.scale;
          if (idx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        });
      });
      grat.parallels.forEach((par) => {
        par.pts.forEach((p, idx) => {
          const sx = tf.ox + p[0] * tf.scale, sy = tf.oy + p[1] * tf.scale;
          if (idx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
        });
      });
      ctx.stroke();
    }

    // 2. Real Natural Earth 110m 176 Countries
    const countries = (geo && geo.isLoaded()) ? geo.getCountries() : [];
    if (countries.length) {
      // Soft architectural coastline shadow in Editorial Light mode
      if (!pal.isDark) {
        ctx.save();
        ctx.beginPath();
        countries.forEach((c) => {
          c.rings.forEach((ring) => {
            ring.forEach((pt, idx) => {
              const sx = tf.ox + pt[0] * tf.scale + 2.5;
              const sy = tf.oy + pt[1] * tf.scale + 3.2;
              if (idx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
            });
            ctx.closePath();
          });
        });
        ctx.fillStyle = 'rgba(15,23,42,0.10)';
        ctx.fill();
        ctx.restore();
      }

      ctx.beginPath();
      countries.forEach((c) => {
        c.rings.forEach((ring) => {
          ring.forEach((pt, idx) => {
            const sx = tf.ox + pt[0] * tf.scale;
            const sy = tf.oy + pt[1] * tf.scale;
            if (idx === 0) ctx.moveTo(sx, sy); else ctx.lineTo(sx, sy);
          });
          ctx.closePath();
        });
      });
      ctx.fillStyle = pal.mapLand;
      ctx.fill();
      ctx.strokeStyle = pal.mapStroke;
      ctx.lineWidth = pal.isDark ? 0.95 : 0.8;
      ctx.lineJoin = 'round';
      ctx.stroke();
    }

    const chokepoints = (snap && snap.trade && snap.trade.chokepoints) || [];
    const cpScoreMap = {};
    chokepoints.forEach((c) => { cpScoreMap[c.id] = Number(c.riskScore || 50); });

    // 3. Sensitive Airspace Hatched Polygons (L1/L2/L3)
    if (spState.showAviationLayer && geo) {
      Object.keys(geo.AIRSPACE_POLYGONS).forEach((id) => {
        const def = geo.AIRSPACE_POLYGONS[id];
        const st = def.level === 1 ? pal.airL1 : def.level === 2 ? pal.airL2 : pal.airL3;
        const pts = def.poly.map((ll) => toScreen(ll[0], ll[1]));
        ctx.save();
        ctx.beginPath();
        pts.forEach((p, idx) => { if (idx === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
        ctx.closePath();
        ctx.fillStyle = st.fill;
        ctx.fill();
        ctx.clip();
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        pts.forEach((p) => {
          if (p[0] < minX) minX = p[0]; if (p[0] > maxX) maxX = p[0];
          if (p[1] < minY) minY = p[1]; if (p[1] > maxY) maxY = p[1];
        });
        ctx.strokeStyle = st.hatch;
        ctx.lineWidth = 1.25;
        const span = maxY - minY + 12;
        ctx.beginPath();
        for (let gx = minX - span; gx < maxX + span; gx += 6.5) {
          ctx.moveTo(gx, minY - 4);
          ctx.lineTo(gx + span, maxY + 4);
        }
        ctx.stroke();
        ctx.restore();

        ctx.beginPath();
        pts.forEach((p, idx) => { if (idx === 0) ctx.moveTo(p[0], p[1]); else ctx.lineTo(p[0], p[1]); });
        ctx.closePath();
        ctx.strokeStyle = st.stroke;
        ctx.lineWidth = 1.3;
        ctx.stroke();

        // L1 / L2 / L3 label
        let cx = 0, cy = 0;
        pts.forEach((p) => { cx += p[0]; cy += p[1]; });
        cx /= pts.length; cy /= pts.length;
        ctx.font = '800 11px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = st.text;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(def.badge, cx, cy);
      });
    }

    // 4. Maritime Trade Lanes (strict ±180° antimeridian splitting — zero cross-screen straight lines!)
    if (spState.showTradeLayer && geo) {
      geo.REAL_TRADE_ROUTES.forEach((r) => {
        const risk = cpScoreMap[r.chokepointId] || 50;
        const lw = r.detour ? 2.0 : (2.4 + (risk / 100) * 2.1);
        const segs = geo.splitRouteAtAntimeridian(r.points);
        segs.forEach((seg) => {
          const smoothLL = typeof geo.sampleCatmullRom === 'function' ? geo.sampleCatmullRom(seg, 5) : seg;
          const pts = smoothLL.map((ll) => toScreen(ll[0], ll[1]));
          ctx.save();
          if (r.detour) ctx.setLineDash([6, 4]);
          if (pal.isDark) {
            ctx.strokeStyle = pal.trade + '34';
            ctx.lineWidth = lw * 2.1;
            ctx.lineCap = 'round';
            geo.strokeSmoothCanvasPath(ctx, pts);
          }
          ctx.strokeStyle = risk >= 60 ? pal.tradeHot : pal.trade;
          ctx.lineWidth = lw;
          ctx.lineCap = 'round';
          geo.strokeSmoothCanvasPath(ctx, pts);
          ctx.setLineDash([]);
          ctx.restore();
        });
      });
    }

    // 5. Elevated Safe-Haven Capital Flow Arcs + Financial Hub Names
    if (spState.showCapitalLayer && geo) {
      geo.REAL_CAPITAL_ARCS.forEach((arc) => {
        const p0 = toScreen(arc.from[0], arc.from[1]);
        const p2 = toScreen(arc.to[0], arc.to[1]);
        const mx = (p0[0] + p2[0]) / 2;
        const my = Math.min(p0[1], p2[1]) - arc.lift2d * tf.scale;

        const grad = ctx.createLinearGradient(p0[0], p0[1], p2[0], p2[1]);
        grad.addColorStop(0, pal.capitalStart);
        grad.addColorStop(1, pal.capitalEnd);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(p0[0], p0[1]);
        ctx.quadraticCurveTo(mx, my, p2[0], p2[1]);
        ctx.setLineDash([7, 4]);
        ctx.strokeStyle = grad;
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.setLineDash([]);

        // Solid directional arrowhead at destination
        const ang = Math.atan2(p2[1] - my, p2[0] - mx);
        ctx.beginPath();
        ctx.moveTo(p2[0], p2[1]);
        ctx.lineTo(p2[0] - 10 * Math.cos(ang - 0.38), p2[1] - 10 * Math.sin(ang - 0.38));
        ctx.lineTo(p2[0] - 10 * Math.cos(ang + 0.38), p2[1] - 10 * Math.sin(ang + 0.38));
        ctx.closePath();
        ctx.fillStyle = pal.capitalEnd;
        ctx.fill();
        ctx.restore();
      });

      // Financial hub labels (New York, Zurich, Singapore, Tokyo)
      geo.SAFE_HAVEN_HUBS.forEach((hub) => {
        const [hx, hy] = toScreen(hub.lon, hub.lat);
        ctx.beginPath();
        ctx.arc(hx, hy, 3.6, 0, Math.PI * 2);
        ctx.fillStyle = pal.capitalEnd;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.font = '700 11.5px ui-sans-serif, system-ui, sans-serif';
        ctx.fillStyle = pal.isDark ? '#E2E8F0' : '#1E293B';
        ctx.textAlign = hub.align === 'right' ? 'right' : 'left';
        ctx.textBaseline = 'middle';
        const dx = hub.align === 'right' ? -8 : 8;
        ctx.fillText(hub.name, hx + dx, hy + (hub.id === 'nyc' ? 12 : -8));
      });
    }

    // 6. US Naval OSINT Diamond Markers
    if (spState.showNavalLayer && geo) {
      const keyHulls = ['CVN-75', 'CVN-72', 'CVN-73'];
      keyHulls.forEach((hull) => {
        const pos = geo.NAVAL_MAP_OFFSETS[hull];
        if (!pos) return;
        const [nx, ny] = toScreen(pos.lon, pos.lat);
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(nx, ny - 8);
        ctx.lineTo(nx + 8, ny);
        ctx.lineTo(nx, ny + 8);
        ctx.lineTo(nx - 8, ny);
        ctx.closePath();
        ctx.fillStyle = pal.usn;
        ctx.fill();
        ctx.strokeStyle = '#FFFFFF';
        ctx.lineWidth = 1.4;
        ctx.stroke();

        ctx.font = '800 11.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = pal.isDark ? '#BAE6FD' : '#1E3A8A';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(hull, nx + (pos.dx || 0) * 0.4, ny + 11);
        ctx.restore();
      });
    }

    // 7. 6 Chokepoints + Zero-Collision Leader-Line Callout Badges
    if (spState.showTradeLayer && geo) {
      const rawItems = chokepoints.map((cp) => {
        const [px, py] = toScreen(cp.lon, cp.lat);
        const anchor = geo.CHOKEPOINT_CALLOUT_ANCHORS[cp.id] || { dx: 0, dy: -36, shortZh: String(cp.name || '').slice(0, 4) };
        ctx.font = '700 12px "PingFang SC", system-ui, sans-serif';
        const bw = Math.max(78, ctx.measureText(anchor.shortZh).width + 26);
        const bh = 42;
        return {
          cp,
          shortZh: anchor.shortZh,
          score: Number(cp.riskScore || 50),
          px, py,
          bx: px + anchor.dx * tf.scale - bw / 2,
          by: py + anchor.dy * tf.scale - bh / 2,
          bw, bh
        };
      });
      const placed = geo.resolveCalloutCollisions(rawItems, { x: box.x + 8, y: box.y + 8, w: box.w - 16, h: box.h - 16 });

      placed.forEach((it) => {
        const col = riskColor(it.score, pal.isDark);
        // Leader line from callout edge to chokepoint concentric dot
        const cx = it.bx + it.bw / 2;
        const cy = it.by + it.bh / 2;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(it.px, it.py);
        ctx.lineTo(cx, cy);
        ctx.strokeStyle = pal.isDark ? 'rgba(245,158,11,0.55)' : 'rgba(100,116,139,0.55)';
        ctx.lineWidth = 1.25;
        ctx.stroke();

        // Concentric glowing dot on chokepoint
        ctx.beginPath(); ctx.arc(it.px, it.py, 11, 0, Math.PI * 2); ctx.fillStyle = col + '35'; ctx.fill();
        ctx.beginPath(); ctx.arc(it.px, it.py, 6.2, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
        ctx.beginPath(); ctx.arc(it.px, it.py, 2.4, 0, Math.PI * 2); ctx.fillStyle = '#FFFFFF'; ctx.fill();

        // Callout card
        fillCard(
          ctx, it.bx, it.by, it.bw, it.bh, 8,
          pal.isDark ? 'rgba(15,23,42,0.92)' : 'rgba(255,255,255,0.96)',
          pal.isDark ? col + '99' : '#CBD5E1'
        );
        ctx.font = '700 12px "PingFang SC", system-ui, sans-serif';
        ctx.fillStyle = pal.ink;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        ctx.fillText(it.shortZh, cx, it.by + 6);
        ctx.font = '800 14.5px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillStyle = col;
        ctx.fillText(String(it.score), cx, it.by + 22);
        ctx.restore();
      });
    }

    ctx.restore();
  }

  // ==================== Layout 1 & 2: 3D Diorama & 2D Radar Overview (Unified 3:4 Architecture) ====================
  function drawGlobalFourFlowPoster(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor, mode3D, timeSec, staticSnapshot) {
    const availH = bodyBottom - bodyTop;
    const isWide = W >= 1600;
    const kpiH = isWide ? 84 : 96;
    const legendH = 48;
    const twinH = isWide ? 176 : 190;
    const gap = 14;

    // 1. GSRI + 4 Pillars KPI Strip
    drawGsriKpiStrip(ctx, pal, padX, bodyTop, innerW, kpiH, snap, auditor);

    // 2. Core Map / 3D Sandbox (~52% of poster height)
    const mapY = bodyTop + kpiH + gap;
    const mapH = Math.max(280, availH - kpiH - legendH - twinH - gap * 3);
    const mapBox = { x: padX, y: mapY, w: innerW, h: mapH };

    if (mode3D) {
      const eng = getDioramaEngine();
      if (eng && typeof eng.renderDioramaStage === 'function') {
        eng.renderDioramaStage(ctx, mapBox, snap, {
          material: pal.isDark ? 'obsidian_dark' : 'editorial_light',
          layers: {
            trade: spState.showTradeLayer,
            capital: spState.showCapitalLayer,
            aviation: spState.showAviationLayer,
            naval: spState.showNavalLayer
          },
          timeSec: typeof timeSec === 'number' ? timeSec : 1.4,
          staticSnapshot: Boolean(staticSnapshot),
          dragPitch: spState.dragPitch,
          dragYaw: spState.dragYaw,
          radius: 14
        });
      }
    } else {
      drawRealGeo2DMap(ctx, pal, mapBox, snap, auditor);
    }

    // 3. Fixed 5-Item Visual Legend Bar directly below map
    const legY = mapY + mapH + 10;
    drawFiveItemLegendBar(ctx, pal, padX, legY, innerW, legendH, auditor);

    // 4. Bottom Twin Cards (AI Four-Flow Resonance + Top 3 Focus Theaters)
    const twinY = legY + legendH + gap;
    const remH = Math.max(148, bodyBottom - twinY);
    drawBottomTwinCards(ctx, pal, padX, twinY, innerW, remH, snap, auditor);
  }

  // ==================== Layout 3: 《中美海军主力舰队公开态势》 (USN + PLAN High-Density Military Dossier) ====================
  function drawNavalFleetPoster(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const navalAssets = getNavalAssets();
    const fleetData = navalAssets
      ? navalAssets.getPosterShips((snap && snap.naval && snap.naval.fleet) || [])
      : { usn: [], plan: [], usnAll: [], planAll: [] };

    const availH = bodyBottom - bodyTop;
    const isWide = W >= 1600;
    const isCompactH = availH < 900;
    const gap = isCompactH ? 10 : 12;

    // 1. Top USN vs PLAN Dual Overview Comparison Bar
    const vsH = isCompactH ? 52 : 66;
    fillCard(ctx, padX, bodyTop, innerW, vsH, 12, pal.card, pal.border);
    const halfW = innerW / 2;
    fillCard(ctx, padX + halfW - 22, bodyTop + Math.round((vsH - 28) / 2), 44, 28, 8, pal.soft, pal.border);
    ctx.font = '800 12.5px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillStyle = pal.muted;
    auditor.drawTrackedText(ctx, 'VS', padX + halfW, bodyTop + Math.round((vsH - 12) / 2), 40, 12.5, { align: 'center', allowOverlap: true });

    const depCarriers = (snap && snap.naval && snap.naval.deployedCarriers) || 4;
    const depAmphib = (snap && snap.naval && snap.naval.deployedAmphib) || 2;
    ctx.font = `800 ${isCompactH ? 14.5 : 16}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillStyle = pal.usn;
    auditor.drawTrackedText(ctx, 'USN 美军主力编队', padX + 16, bodyTop + (isCompactH ? 8 : 12), halfW - 46, 15, { allowOverlap: true });
    ctx.font = `600 ${isCompactH ? 11.5 : 12.5}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillStyle = pal.sub;
    auditor.drawTrackedText(ctx, `${depCarriers}前沿航母 · ${depAmphib}两栖戒备群 | 覆盖印太/地中海/大西洋战区`, padX + 16, bodyTop + (isCompactH ? 29 : 37), halfW - 42, 12, { allowOverlap: true });

    ctx.font = `800 ${isCompactH ? 14.5 : 16}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillStyle = pal.plan;
    auditor.drawTrackedText(ctx, 'PLAN 中国海军主力', padX + halfW + 32, bodyTop + (isCompactH ? 8 : 12), halfW - 46, 15, { allowOverlap: true });
    ctx.font = `600 ${isCompactH ? 11.5 : 12.5}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillStyle = pal.sub;
    auditor.drawTrackedText(ctx, '三航母体系 · 075/076大型两栖编队 | 近海防卫与远海体系战备', padX + halfW + 32, bodyTop + (isCompactH ? 29 : 37), halfW - 42, 12, { allowOverlap: true });

    // Responsive grid: 16:9 uses 3 cols USN (2 rows) + 4 cols PLAN (1 row) = 3 rows total; portrait/square uses 2 cols (5 rows)
    const usnCols = isWide ? 3 : 2;
    const planCols = isWide ? 4 : 2;
    const usnRows = Math.ceil(6 / usnCols);
    const planRows = Math.ceil(4 / planCols);
    const totalRows = usnRows + planRows;

    const secHeaderH = isCompactH ? 23 : 28;
    const secGap = isCompactH ? 8 : 12;
    const rowGap = isCompactH ? 7 : 10;
    const innerBannerGap = isCompactH ? 6 : 8;
    const totalCardAreaH = availH - vsH - secGap * 2 - secHeaderH * 2 - innerBannerGap * 2 - rowGap * (totalRows - 2);
    const cardH = Math.floor(totalCardAreaH / totalRows);
    const usnCardW = (innerW - gap * (usnCols - 1)) / usnCols;
    const planCardW = (innerW - gap * (planCols - 1)) / planCols;

    function drawSectionBanner(y, titleLeft, titleRight, accentBg, accentText, accentBorder) {
      fillCard(ctx, padX, y, innerW, secHeaderH, 7, accentBg, accentBorder);
      ctx.font = `800 ${isCompactH ? 12.5 : 13.5}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = accentText;
      auditor.drawTrackedText(ctx, titleLeft, padX + 14, y + (isCompactH ? 5 : 6.5), innerW * 0.65, 13, { allowOverlap: true });
      ctx.font = '700 10.5px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.isDark ? 'rgba(255,255,255,0.68)' : 'rgba(255,255,255,0.85)';
      auditor.drawTrackedText(ctx, titleRight, padX + innerW - 14, y + (isCompactH ? 6 : 8), innerW * 0.34, 10.5, { align: 'right', allowOverlap: true });
    }

    function drawShipCard(ship, cx, cy, cw, ch, isPlan) {
      const faction = isPlan ? 'PLAN' : 'USN';
      const accent = isPlan ? pal.plan : pal.usn;
      const tight = ch < 146;
      fillCard(ctx, cx, cy, cw, ch, 10, pal.card, pal.isDark ? (isPlan ? 'rgba(249,115,22,0.34)' : 'rgba(56,189,248,0.28)') : pal.border);

      fillCard(ctx, cx + 1, cy + (tight ? 8 : 12), 3, tight ? 22 : 30, 1.5, accent);

      const silW = Math.min(tight ? 112 : 148, cw * 0.31);
      const silH = Math.round(silW * (52 / 220));
      if (navalAssets && typeof navalAssets.drawSilhouetteCanvas === 'function') {
        navalAssets.drawSilhouetteCanvas(ctx, ship.silhouette, cx + cw - silW - 10, cy + (tight ? 7 : 10), silW, silH, {
          isDark: pal.isDark,
          faction
        });
      }

      const headW = cw - silW - 24;
      ctx.font = `800 ${tight ? 12.5 : 14.5}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.ink;
      const headTitle = tight
        ? `${ship.hull} ${ship.shortName || ship.name}`
        : `${ship.hull} ${ship.shortName || ship.name} (${ship.nameEn.replace(/^(USS|CNS)\s+/, '')})`;
      auditor.drawTrackedText(ctx, headTitle, cx + 12, cy + (tight ? 6 : 9), headW, tight ? 12.5 : 14.5, { noEllipsis: true, allowOverlap: true });

      ctx.font = `600 ${tight ? 10 : 11}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.muted;
      auditor.drawTrackedText(ctx, ship.shipClass, cx + 12, cy + (tight ? 21 : 28), headW, tight ? 10 : 11, { noEllipsis: true, allowOverlap: true });

      const badgeTxt = ship.statusBadge || ship.status || '战备部署';
      ctx.font = `700 ${tight ? 9.5 : 10.5}px "PingFang SC", system-ui, sans-serif`;
      const bW = Math.min(headW, ctx.measureText(badgeTxt).width + 14);
      const bH = tight ? 16 : 19;
      const bY = cy + (tight ? 34 : 44);
      const bBg = isPlan
        ? (pal.isDark ? 'rgba(249,115,22,0.22)' : '#B91C1C')
        : (ship.statusLevel === 'deployed'
            ? (pal.isDark ? 'rgba(16,185,129,0.22)' : '#15803D')
            : (pal.isDark ? 'rgba(56,189,248,0.22)' : '#1D4ED8'));
      const bFg = pal.isDark ? (isPlan ? '#FDBA74' : (ship.statusLevel === 'deployed' ? '#6EE7B7' : '#7DD3FC')) : '#FFFFFF';
      fillCard(ctx, cx + 12, bY, bW, bH, 4, bBg);
      ctx.fillStyle = bFg;
      auditor.drawTrackedText(ctx, badgeTxt, cx + 19, bY + (tight ? 3 : 3.5), bW - 10, tight ? 9.5 : 10.5, { noEllipsis: true, allowOverlap: true });

      const gridTopOff = tight ? 54 : 68;
      const footH = tight ? 18 : 34;
      const gridY = cy + gridTopOff;
      const gridH = Math.max(38, ch - gridTopOff - footH - 4);
      const cellW = (cw - 20) / 2;
      const cellH = gridH / 3;
      const specs = [
        ['满排', ship.displacementShort || ship.displacement],
        ['舰长', ship.dimensions],
        ['航速', ship.speed],
        ['服役', ship.commissionedShort || ship.commissioned],
        ['造价', ship.costShort || ship.cost],
        ['动力', ship.propulsionShort || ship.propulsion]
      ];
      fillCard(ctx, cx + 10, gridY, cw - 20, gridH, 6, pal.soft, pal.border);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx + 10 + cellW, gridY); ctx.lineTo(cx + 10 + cellW, gridY + gridH);
      ctx.moveTo(cx + 10, gridY + cellH); ctx.lineTo(cx + cw - 10, gridY + cellH);
      ctx.moveTo(cx + 10, gridY + cellH * 2); ctx.lineTo(cx + cw - 10, gridY + cellH * 2);
      ctx.stroke();

      const spFont = tight ? 9.4 : 10.6;
      specs.forEach(([k, v], si) => {
        const sc = si % 2;
        const sr = Math.floor(si / 2);
        const sx = cx + 10 + sc * cellW + 6;
        const sy = gridY + sr * cellH + Math.max(1.5, (cellH - spFont) / 2);
        ctx.font = `600 ${spFont}px "PingFang SC", system-ui, sans-serif`;
        ctx.fillStyle = pal.muted;
        auditor.drawTrackedText(ctx, `${k}：`, sx, sy, 30, spFont, { noEllipsis: true, allowOverlap: true });
        ctx.font = `700 ${spFont}px ui-monospace, "PingFang SC", SFMono-Regular, monospace`;
        ctx.fillStyle = pal.ink;
        auditor.drawTrackedText(ctx, String(v || ''), sx + (tight ? 28 : 32), sy, cellW - (tight ? 34 : 40), spFont, { noEllipsis: true, allowOverlap: true });
      });

      const fY = gridY + gridH + (tight ? 3 : 5);
      const deployLine = `战区：${ship.fleetLabel || ''} · ${ship.region || ''} ｜ 载机：${ship.airWing || ''}`;
      ctx.font = `500 ${tight ? 9.2 : 10.2}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.sub;
      const dLines = wrapLines(ctx, deployLine, cw - 20, tight ? 1 : 2);
      dLines.forEach((ln, li) => {
        if (fY + li * 13 + 10 <= cy + ch) {
          auditor.drawTrackedText(ctx, ln, cx + 10, fY + li * 13, cw - 20, tight ? 9.2 : 10.2, { noEllipsis: true, allowOverlap: true });
        }
      });
    }

    // Section 1: USN · 6 Core Ships
    let curY = bodyTop + vsH + secGap;
    drawSectionBanner(
      curY,
      'USN · 美军主力航母与两栖编队',
      'FORWARD-DEPLOYED & FORCES IN THEATER',
      pal.isDark ? '#16243D' : '#1E293B',
      '#FFFFFF',
      pal.isDark ? 'rgba(56,189,248,0.4)' : '#1E293B'
    );
    curY += secHeaderH + innerBannerGap;

    fleetData.usn.slice(0, 6).forEach((ship, i) => {
      const col = i % usnCols;
      const row = Math.floor(i / usnCols);
      drawShipCard(ship, padX + col * (usnCardW + gap), curY + row * (cardH + rowGap), usnCardW, cardH, false);
    });

    // Section 2: PLAN · 4 Core Ships
    curY += usnRows * cardH + Math.max(0, usnRows - 1) * rowGap + secGap;
    drawSectionBanner(
      curY,
      'PLAN · 中国海军航母与大型两栖编队',
      'PLAN CAPITAL FLEET & AMPHIBIOUS GROUPS',
      pal.isDark ? '#3B1818' : '#B91C1C',
      '#FFFFFF',
      pal.isDark ? 'rgba(249,115,22,0.45)' : '#B91C1C'
    );
    curY += secHeaderH + innerBannerGap;

    fleetData.plan.slice(0, 4).forEach((ship, i) => {
      const col = i % planCols;
      const row = Math.floor(i / planCols);
      drawShipCard(ship, padX + col * (planCardW + gap), curY + row * (cardH + rowGap), planCardW, cardH, true);
    });
  }

  // ==================== Shared Helper: 4-State Readiness Pill Meta ====================
  function usnStatusStyle(lvl, isDark) {
    if (lvl === 'deployed') return { tag: '前沿', label: '前沿部署', bg: isDark ? 'rgba(16,185,129,0.22)' : '#15803D', fg: isDark ? '#6EE7B7' : '#FFFFFF', dot: '#10B981' };
    if (lvl === 'underway') return { tag: '演训', label: '战备演训', bg: isDark ? 'rgba(56,189,248,0.22)' : '#1D4ED8', fg: isDark ? '#7DD3FC' : '#FFFFFF', dot: '#38BDF8' };
    if (lvl === 'maintenance') return { tag: '维修', label: '船厂维修/大修', bg: isDark ? 'rgba(245,158,11,0.24)' : '#B45309', fg: isDark ? '#FDE68A' : '#FFFFFF', dot: '#F59E0B' };
    return { tag: '休整', label: '母港休整', bg: isDark ? 'rgba(148,163,184,0.22)' : '#475569', fg: isDark ? '#CBD5E1' : '#FFFFFF', dot: '#94A3B8' };
  }

  // ==================== Layout 3B: 《美国海军全球六大舰队档案》 (All 6 Fleets + All 17 Ships incl. Maintenance/Inport) ====================
  function drawUsnGlobalFleetsPoster(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const navalAssets = getNavalAssets();
    const dossiers = (navalAssets && navalAssets.USN_FLEET_DOSSIERS) || [];
    const usnAll = navalAssets ? navalAssets.mergeUsnWithOsint((snap && snap.naval && snap.naval.fleet) || []) : [];

    const availH = bodyBottom - bodyTop;
    const isWide = W >= 1600;
    const isCompactH = availH < 860;
    const gap = isCompactH ? 10 : 12;

    // 1. Top 4-State Global Readiness KPI Strip
    const kpiH = isCompactH ? 56 : 70;
    const cntDep = usnAll.filter((s) => s.statusLevel === 'deployed').length;
    const cntUw = usnAll.filter((s) => s.statusLevel === 'underway').length;
    const cntIn = usnAll.filter((s) => s.statusLevel === 'inport').length;
    const cntMt = usnAll.filter((s) => s.statusLevel === 'maintenance').length;
    const kpis = [
      { label: '海外前沿部署', val: cntDep, sub: '现役战区威慑编队', col: pal.isDark ? '#34D399' : '#059669' },
      { label: '战备演训机动', val: cntUw, sub: '联演认证与轮换待命', col: pal.isDark ? '#38BDF8' : '#1D4ED8' },
      { label: '母港休整待命', val: cntIn, sub: '诺福克 / 圣迭戈 / 布雷默顿', col: pal.isDark ? '#CBD5E1' : '#475569' },
      { label: '船厂维修/大修', val: cntMt, sub: 'RCOH 换料 / DPIA / PIA / SRA', col: pal.isDark ? '#FBBF24' : '#B45309' }
    ];
    const kpiW = (innerW - gap * 3) / 4;
    kpis.forEach((k, idx) => {
      const kx = padX + idx * (kpiW + gap);
      fillCard(ctx, kx, bodyTop, kpiW, kpiH, 10, pal.card, pal.border);
      fillCard(ctx, kx + 1, bodyTop + 10, 3.5, kpiH - 20, 2, k.col);
      ctx.font = `700 ${isCompactH ? 11 : 12}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.muted;
      auditor.drawTrackedText(ctx, k.label, kx + 14, bodyTop + (isCompactH ? 7 : 10), kpiW - 72, 12, { allowOverlap: true });
      ctx.font = `800 ${isCompactH ? 24 : 30}px ui-monospace, SFMono-Regular, Menlo, monospace`;
      ctx.fillStyle = k.col;
      auditor.drawTrackedText(ctx, `${k.val}`, kx + kpiW - 14, bodyTop + (isCompactH ? 6 : 8), 52, 28, { align: 'right', allowOverlap: true });
      ctx.font = `500 ${isCompactH ? 9.8 : 10.8}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.sub;
      auditor.drawTrackedText(ctx, k.sub, kx + 14, bodyTop + kpiH - (isCompactH ? 19 : 23), kpiW - 24, 11, { allowOverlap: true });
    });

    // 2. 6 Numbered Operational Fleets Matrix (3x2 on 16:9, 2x3 on portrait/square)
    const gridTop = bodyTop + kpiH + gap;
    const cols = isWide ? 3 : 2;
    const rows = Math.ceil(Math.max(1, dossiers.length) / cols);
    const cardW = (innerW - gap * (cols - 1)) / cols;
    const cardH = Math.floor((bodyBottom - gridTop - gap * (rows - 1)) / rows);
    const tight = cardH < 255;

    dossiers.slice(0, 6).forEach((fl, i) => {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const cx = padX + col * (cardW + gap);
      const cy = gridTop + row * (cardH + gap);
      const accent = pal.isDark ? fl.colorDark : fl.colorLight;
      const ships = usnAll.filter((u) => String(u.fleet || '').toLowerCase() === fl.code);
      const depC = ships.filter((u) => u.statusLevel === 'deployed').length;
      const restC = ships.filter((u) => u.statusLevel === 'inport' || u.statusLevel === 'maintenance').length;

      fillCard(ctx, cx, cy, cardW, cardH, 12, pal.card, pal.border);
      fillCard(ctx, cx + 12, cy, cardW - 24, 3.5, 2, accent);

      // Fleet header
      ctx.font = `800 ${tight ? 15 : 17}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.ink;
      auditor.drawTrackedText(ctx, fl.title, cx + 14, cy + (tight ? 10 : 12), cardW - 120, tight ? 15 : 17, { allowOverlap: true });

      const statPill = `在籍 ${ships.length} · 前沿 ${depC} · 休整/维修 ${restC}`;
      ctx.font = `700 ${tight ? 9.5 : 10.5}px "PingFang SC", system-ui, sans-serif`;
      const spW = Math.min(cardW * 0.56, ctx.measureText(statPill).width + 14);
      fillCard(ctx, cx + cardW - spW - 12, cy + (tight ? 9 : 11), spW, tight ? 19 : 21, 5, pal.soft, pal.border);
      ctx.fillStyle = accent;
      auditor.drawTrackedText(ctx, statPill, cx + cardW - 12 - spW / 2, cy + (tight ? 13 : 15), spW - 8, 10, { align: 'center', allowOverlap: true });

      // Command & HQ metadata
      ctx.font = `600 ${tight ? 10.2 : 11.2}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.sub;
      auditor.drawTrackedText(ctx, `司令部：${fl.hq}`, cx + 14, cy + (tight ? 32 : 38), cardW - 28, 11, { allowOverlap: true });
      ctx.fillStyle = pal.muted;
      auditor.drawTrackedText(ctx, `上级：${fl.combatantCommand} ｜ 防区：${fl.zoneShort}`, cx + 14, cy + (tight ? 48 : 56), cardW - 28, 11, { allowOverlap: true });

      // Key chokepoints pill line (when room allows)
      let rosterTop = cy + (tight ? 66 : 78);
      if (!tight && fl.keyChokepoints && fl.keyChokepoints.length) {
        ctx.font = '600 10.2px "PingFang SC", system-ui, sans-serif';
        ctx.fillStyle = accent;
        auditor.drawTrackedText(ctx, `核心咽喉：${fl.keyChokepoints.slice(0, 4).join(' · ')}`, cx + 14, rosterTop, cardW - 28, 10.5, { allowOverlap: true });
        rosterTop += 19;
      }

      // Assigned vessels list (incl. maintenance & inport — zero clipping!)
      const rosterBoxH = Math.max(48, cy + cardH - rosterTop - 10);
      fillCard(ctx, cx + 12, rosterTop, cardW - 24, rosterBoxH, 8, pal.soft, pal.border);

      if (ships.length) {
        const useTwoCols = ships.length >= 4 && cardW >= 420;
        const sCols = useTwoCols ? 2 : 1;
        const sRows = Math.ceil(ships.length / sCols);
        const sColW = (cardW - 36) / sCols;
        const rowH = Math.min(tight ? 26 : 34, Math.floor((rosterBoxH - 10) / Math.max(1, sRows)));

        ships.forEach((s, si) => {
          const sc = si % sCols;
          const sr = Math.floor(si / sCols);
          const sx = cx + 18 + sc * sColW;
          const sy = rosterTop + 6 + sr * rowH;
          if (sy + 14 > rosterTop + rosterBoxH) return;
          const st = usnStatusStyle(s.statusLevel, pal.isDark);

          // Status dot
          ctx.beginPath();
          ctx.arc(sx + 4, sy + rowH * 0.45, 3.6, 0, Math.PI * 2);
          ctx.fillStyle = st.dot;
          ctx.fill();

          // Status mini pill on right of cell
          const pillTxt = st.tag;
          const pW = 30, pH = 15;
          const pX = sx + sColW - pW - 6;
          const pY = sy + Math.max(1, (rowH - pH) / 2);
          fillCard(ctx, pX, pY, pW, pH, 4, st.bg);
          ctx.font = '700 9px "PingFang SC", system-ui, sans-serif';
          ctx.fillStyle = st.fg;
          auditor.drawTrackedText(ctx, pillTxt, pX + pW / 2, pY + 2.5, pW - 4, 9, { align: 'center', allowOverlap: true });

          // Hull + shortName + detail
          const txtW = sColW - pW - 22;
          ctx.font = `700 ${tight ? 10.5 : 11.5}px ui-monospace, "PingFang SC", monospace`;
          ctx.fillStyle = pal.ink;
          const labelMain = useTwoCols
            ? `${s.hull} ${s.shortName || s.name}`
            : `${s.hull} ${s.shortName || s.name} · ${s.statusBadge || s.status}`;
          auditor.drawTrackedText(ctx, labelMain, sx + 12, sy + (useTwoCols ? Math.max(2, (rowH - 12) / 2) : 2), txtW, 11, { allowOverlap: true });
          if (!useTwoCols && rowH >= 28) {
            ctx.font = '500 9.8px "PingFang SC", system-ui, sans-serif';
            ctx.fillStyle = pal.muted;
            auditor.drawTrackedText(ctx, `${s.region || ''} ｜ ${s.displacement || ''}`, sx + 12, sy + 15.5, txtW, 10, { allowOverlap: true });
          }
        });
      } else {
        ctx.font = '500 11px "PingFang SC", system-ui, sans-serif';
        ctx.fillStyle = pal.muted;
        auditor.drawTrackedText(ctx, '以濒海战斗舰、宙斯盾驱逐舰及轮换两栖编队执行防区巡航', cx + 22, rosterTop + 14, cardW - 44, 11, { allowOverlap: true });
      }
    });
  }

  // ==================== Layout 3C: 《美海军第 X 舰队深度档案》 (Individual Numbered Fleet Deep Dossier) ====================
  function drawUsnSingleFleetPoster(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const navalAssets = getNavalAssets();
    const dossiers = (navalAssets && navalAssets.USN_FLEET_DOSSIERS) || [];
    const fleet = dossiers.find((f) => f.code === spState.fleetCode) || dossiers[0];
    if (!fleet) return;

    const usnAll = navalAssets ? navalAssets.mergeUsnWithOsint((snap && snap.naval && snap.naval.fleet) || []) : [];
    const assigned = usnAll.filter((u) => String(u.fleet || '').toLowerCase() === fleet.code);
    const accent = pal.isDark ? fleet.colorDark : fleet.colorLight;

    const availH = bodyBottom - bodyTop;
    const isWide = W >= 1600;
    const isCompactH = availH < 860;
    const gap = isCompactH ? 10 : 12;

    // 1. Top 4-Cell Command Profile Strip
    const metaH = isCompactH ? 54 : 66;
    const depC = assigned.filter((s) => s.statusLevel === 'deployed').length;
    const uwC = assigned.filter((s) => s.statusLevel === 'underway').length;
    const restC = assigned.filter((s) => s.statusLevel === 'inport' || s.statusLevel === 'maintenance').length;
    const metaCells = [
      { k: '舰队司令部驻地', v: fleet.hq },
      { k: '指挥旗舰 / 指挥中心', v: fleet.flagship },
      { k: '上级作战司令部', v: fleet.combatantCommand },
      { k: `在籍主力舰 (${assigned.length} 艘)`, v: `前沿 ${depC} · 演训 ${uwC} · 休整/维修 ${restC}` }
    ];
    const mW = (innerW - gap * 3) / 4;
    metaCells.forEach((mc, idx) => {
      const mx = padX + idx * (mW + gap);
      fillCard(ctx, mx, bodyTop, mW, metaH, 10, pal.card, pal.border);
      fillCard(ctx, mx + 1, bodyTop + 10, 3, metaH - 20, 1.5, accent);
      ctx.font = '700 10.5px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.muted;
      auditor.drawTrackedText(ctx, mc.k, mx + 12, bodyTop + 8, mW - 20, 10.5, { allowOverlap: true });
      ctx.font = `700 ${isCompactH ? 11.2 : 12}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = idx === 3 ? accent : pal.ink;
      const lines = wrapLines(ctx, mc.v, mW - 20, 2);
      lines.forEach((ln, li) => {
        auditor.drawTrackedText(ctx, ln, mx + 12, bodyTop + 25 + li * 15, mW - 20, 11.5, { allowOverlap: true });
      });
    });

    // 2. Strategic Intelligence Two-Column Card (AOR + Bases | Force Structure + Core Mission)
    const intelY = bodyTop + metaH + gap;
    const intelH = isCompactH ? 136 : (assigned.length >= 4 ? 176 : 210);
    const colW = (innerW - gap) / 2;

    // Left: AOR & Base Network
    fillCard(ctx, padX, intelY, colW, intelH, 12, pal.card, pal.border);
    ctx.font = '800 13.5px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = accent;
    auditor.drawTrackedText(ctx, '责任防区（AOR）与核心海军基地网', padX + 14, intelY + 11, colW - 28, 13.5, { allowOverlap: true });
    ctx.font = `500 ${isCompactH ? 10.8 : 11.8}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillStyle = pal.sub;
    const aorLines = wrapLines(ctx, fleet.aorArea, colW - 28, isCompactH ? 2 : 3);
    aorLines.forEach((ln, li) => {
      auditor.drawTrackedText(ctx, ln, padX + 14, intelY + 32 + li * 16, colW - 28, 11.5, { allowOverlap: true });
    });
    const baseStartY = intelY + 36 + aorLines.length * 16;
    ctx.font = `600 ${isCompactH ? 10.2 : 11}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillStyle = pal.ink;
    const chokeTxt = `关键咽喉：${(fleet.keyChokepoints || []).join(' · ')}`;
    auditor.drawTrackedText(ctx, chokeTxt, padX + 14, baseStartY, colW - 28, 11, { allowOverlap: true });
    ctx.font = `500 ${isCompactH ? 10.2 : 11}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillStyle = pal.muted;
    const baseTxt = `核心基地：${(fleet.keyBases || []).join(' · ')}`;
    wrapLines(ctx, baseTxt, colW - 28, isCompactH ? 2 : 3).forEach((ln, li) => {
      if (baseStartY + 18 + li * 15 + 12 <= intelY + intelH) {
        auditor.drawTrackedText(ctx, ln, padX + 14, baseStartY + 18 + li * 15, colW - 28, 11, { allowOverlap: true });
      }
    });

    // Right: Force Structure & Core Mission
    const rx = padX + colW + gap;
    fillCard(ctx, rx, intelY, colW, intelH, 12, pal.card, pal.border);
    ctx.font = '800 13.5px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = accent;
    auditor.drawTrackedText(ctx, '常备兵力结构与核心战略使命', rx + 14, intelY + 11, colW - 28, 13.5, { allowOverlap: true });
    ctx.font = `500 ${isCompactH ? 10.8 : 11.8}px "PingFang SC", system-ui, sans-serif`;
    ctx.fillStyle = pal.sub;
    const fLines = wrapLines(ctx, `【兵力结构】${fleet.forceStructure}`, colW - 28, isCompactH ? 3 : 4);
    fLines.forEach((ln, li) => {
      auditor.drawTrackedText(ctx, ln, rx + 14, intelY + 32 + li * 16, colW - 28, 11.5, { allowOverlap: true });
    });
    const mStartY = intelY + 38 + fLines.length * 16;
    const mLines = wrapLines(ctx, `【战略使命】${fleet.coreMission}`, colW - 28, isCompactH ? 2 : 3);
    mLines.forEach((ln, li) => {
      if (mStartY + li * 16 + 12 <= intelY + intelH) {
        auditor.drawTrackedText(ctx, ln, rx + 14, mStartY + li * 16, colW - 28, 11.5, { allowOverlap: true });
      }
    });

    // 3. Assigned Fleet Roster Cards (Blueprints + 6-Cell Specs + Maintenance/Deployment Status)
    const secY = intelY + intelH + gap;
    const secH = 26;
    fillCard(ctx, padX, secY, innerW, secH, 7, pal.isDark ? '#16243D' : '#1E293B', pal.isDark ? accent + '66' : '#1E293B');
    ctx.font = '800 13px "PingFang SC", system-ui, sans-serif';
    ctx.fillStyle = '#FFFFFF';
    auditor.drawTrackedText(ctx, `${fleet.title} · 配属与在籍主力舰艇全景（共 ${assigned.length} 艘 · 含前沿/演训/休整/维修）`, padX + 14, secY + 6, innerW - 28, 13, { allowOverlap: true });

    const rosterY = secY + secH + 10;
    const rosterH = Math.max(120, bodyBottom - rosterY);
    const rCols = isWide ? Math.min(3, Math.max(1, assigned.length)) : (assigned.length >= 3 ? 2 : 1);
    const rRows = Math.ceil(Math.max(1, assigned.length) / rCols);
    const rCardW = (innerW - gap * (rCols - 1)) / rCols;
    const rCardH = Math.floor((rosterH - gap * Math.max(0, rRows - 1)) / rRows);
    const tight = rCardH < 156;

    assigned.forEach((ship, i) => {
      const sc = i % rCols;
      const sr = Math.floor(i / rCols);
      const cx = padX + sc * (rCardW + gap);
      const cy = rosterY + sr * (rCardH + gap);
      const st = usnStatusStyle(ship.statusLevel, pal.isDark);

      fillCard(ctx, cx, cy, rCardW, rCardH, 11, pal.card, pal.isDark ? accent + '44' : pal.border);
      fillCard(ctx, cx + 1, cy + 10, 3.5, Math.min(34, rCardH - 20), 2, st.dot);

      const silW = Math.min(tight ? 116 : 164, rCardW * 0.30);
      const silH = Math.round(silW * (52 / 220));
      if (navalAssets && typeof navalAssets.drawSilhouetteCanvas === 'function') {
        navalAssets.drawSilhouetteCanvas(ctx, ship.silhouette, cx + rCardW - silW - 12, cy + (tight ? 8 : 12), silW, silH, {
          isDark: pal.isDark,
          faction: 'USN'
        });
      }

      const headW = rCardW - silW - 28;
      ctx.font = `800 ${tight ? 13 : 15.5}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.ink;
      auditor.drawTrackedText(ctx, `${ship.hull} ${ship.name} (${ship.nameEn.replace(/^USS\s+/, '')})`, cx + 14, cy + (tight ? 7 : 10), headW, tight ? 13 : 15.5, { allowOverlap: true });

      ctx.font = `600 ${tight ? 10 : 11.5}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.muted;
      auditor.drawTrackedText(ctx, `${ship.shipClass} · 母港：${ship.homeport || '—'}`, cx + 14, cy + (tight ? 24 : 30), headW, 11, { allowOverlap: true });

      const badgeTxt = ship.statusBadge || ship.status || st.label;
      ctx.font = `700 ${tight ? 9.8 : 11}px "PingFang SC", system-ui, sans-serif`;
      const bW = Math.min(headW, ctx.measureText(badgeTxt).width + 16);
      const bH = tight ? 17 : 20;
      const bY = cy + (tight ? 38 : 48);
      fillCard(ctx, cx + 14, bY, bW, bH, 5, st.bg);
      ctx.fillStyle = st.fg;
      auditor.drawTrackedText(ctx, badgeTxt, cx + 22, bY + (tight ? 3 : 4), bW - 12, 10.5, { allowOverlap: true });

      // 6-cell technical spec grid
      const gridTopOff = tight ? 60 : 76;
      const footH = tight ? 22 : 40;
      const gridY = cy + gridTopOff;
      const gridH = Math.max(42, rCardH - gridTopOff - footH - 6);
      const cellW = (rCardW - 24) / 2;
      const cellH = gridH / 3;
      const specs = [
        ['满排', ship.displacementShort || ship.displacement],
        ['舰长', ship.dimensions],
        ['航速', ship.speed],
        ['服役', ship.commissionedShort || ship.commissioned],
        ['造价', ship.costShort || ship.cost],
        ['动力', ship.propulsionShort || ship.propulsion]
      ];
      fillCard(ctx, cx + 12, gridY, rCardW - 24, gridH, 7, pal.soft, pal.border);
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(cx + 12 + cellW, gridY); ctx.lineTo(cx + 12 + cellW, gridY + gridH);
      ctx.moveTo(cx + 12, gridY + cellH); ctx.lineTo(cx + rCardW - 12, gridY + cellH);
      ctx.moveTo(cx + 12, gridY + cellH * 2); ctx.lineTo(cx + rCardW - 12, gridY + cellH * 2);
      ctx.stroke();

      const spFont = tight ? 9.6 : 11;
      specs.forEach(([k, v], si) => {
        const c2 = si % 2;
        const r2 = Math.floor(si / 2);
        const sx = cx + 12 + c2 * cellW + 8;
        const sy = gridY + r2 * cellH + Math.max(2, (cellH - spFont) / 2);
        ctx.font = `600 ${spFont}px "PingFang SC", system-ui, sans-serif`;
        ctx.fillStyle = pal.muted;
        auditor.drawTrackedText(ctx, `${k}：`, sx, sy, 32, spFont, { allowOverlap: true });
        ctx.font = `700 ${spFont}px ui-monospace, "PingFang SC", monospace`;
        ctx.fillStyle = pal.ink;
        auditor.drawTrackedText(ctx, String(v || ''), sx + 32, sy, cellW - 40, spFont, { allowOverlap: true });
      });

      const fY = gridY + gridH + (tight ? 4 : 7);
      const deployLine = `当前位置/船厂：${ship.region || '—'} ｜ 载机编制：${ship.airWing || '—'}`;
      ctx.font = `500 ${tight ? 9.6 : 11}px "PingFang SC", system-ui, sans-serif`;
      ctx.fillStyle = pal.sub;
      wrapLines(ctx, deployLine, rCardW - 24, tight ? 1 : 2).forEach((ln, li) => {
        if (fY + li * 15 + 10 <= cy + rCardH) {
          auditor.drawTrackedText(ctx, ln, cx + 12, fY + li * 15, rCardW - 24, tight ? 9.6 : 11, { allowOverlap: true });
        }
      });
    });
  }

  // ==================== Specialty Layouts 4-7 (Upgraded with Theme A/B Tokens) ====================
  function drawTheaters6(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const theaters = (snap && snap.theaters) || [];
    const cols = 2, gap = 14;
    const rows = Math.ceil(Math.max(1, theaters.length) / cols);
    const cardW = (innerW - gap) / cols;
    const cardH = Math.floor((bodyBottom - bodyTop - gap * (rows - 1)) / rows);

    theaters.slice(0, 6).forEach((th, i) => {
      const cx = padX + (i % cols) * (cardW + gap);
      const cy = bodyTop + Math.floor(i / cols) * (cardH + gap);
      const sc = Number(th.riskScore || 50);
      const col = riskColor(sc, pal.isDark);
      fillCard(ctx, cx, cy, cardW, cardH, 14, pal.card, pal.border);
      fillCard(ctx, cx + 16, cy + 16, 4, 24, 2, col);
      ctx.font = '800 18px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.ink;
      auditor.drawTrackedText(ctx, th.name || '', cx + 28, cy + 17, cardW - 110, 18, { allowOverlap: true });
      ctx.font = '800 26px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = col;
      auditor.drawTrackedText(ctx, String(sc), cx + cardW - 18, cy + 14, 60, 26, { align: 'right', allowOverlap: true });

      const barY = cy + 56;
      fillCard(ctx, cx + 18, barY, cardW - 36, 9, 4.5, pal.track);
      fillCard(ctx, cx + 18, barY, Math.max(10, (cardW - 36) * (sc / 100)), 9, 4.5, col);

      const drivers = (th.flowDrivers || []).join(' · ') || '多流交叉监测';
      ctx.font = '500 13px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.sub;
      wrapLines(ctx, `驱动因子：${drivers}`, cardW - 36, 3).forEach((ln, li) => {
        auditor.drawTrackedText(ctx, ln, cx + 18, barY + 24 + li * 20, cardW - 36, 13, { allowOverlap: true });
      });
    });
  }

  function drawTradeChokepoints(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const cps = (snap && snap.trade && snap.trade.chokepoints) || [];
    const cols = 2, gap = 14;
    const rows = Math.ceil(Math.max(1, cps.length) / cols);
    const cardW = (innerW - gap) / cols;
    const cardH = Math.floor((bodyBottom - bodyTop - gap * (rows - 1)) / rows);

    cps.slice(0, 6).forEach((cp, i) => {
      const cx = padX + (i % cols) * (cardW + gap);
      const cy = bodyTop + Math.floor(i / cols) * (cardH + gap);
      const sc = Number(cp.riskScore || 50);
      const col = riskColor(sc, pal.isDark);
      fillCard(ctx, cx, cy, cardW, cardH, 14, pal.card, pal.border);
      ctx.font = '800 17px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.ink;
      auditor.drawTrackedText(ctx, cp.name || '', cx + 18, cy + 16, cardW - 100, 17, { allowOverlap: true });
      ctx.font = '800 24px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = col;
      auditor.drawTrackedText(ctx, String(sc), cx + cardW - 18, cy + 14, 60, 24, { align: 'right', allowOverlap: true });

      const barY = cy + 50;
      fillCard(ctx, cx + 18, barY, cardW - 36, 8, 4, pal.track);
      fillCard(ctx, cx + 18, barY, Math.max(10, (cardW - 36) * (sc / 100)), 8, 4, col);

      ctx.font = '600 12.5px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.accent;
      auditor.drawTrackedText(ctx, cp.shareLabel || '', cx + 18, barY + 18, cardW - 36, 13, { allowOverlap: true });

      ctx.font = '500 12.5px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.sub;
      wrapLines(ctx, cp.detourImpact || '', cardW - 36, 3).forEach((ln, li) => {
        auditor.drawTrackedText(ctx, ln, cx + 18, barY + 42 + li * 19, cardW - 36, 13, { allowOverlap: true });
      });
    });
  }

  function drawCapitalSafeHaven(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const sigs = (snap && snap.capital && snap.capital.signals) || [];
    const cols = W >= 1600 ? 4 : 3;
    const gap = 12;
    const rows = Math.ceil(Math.max(1, sigs.length) / cols);
    const cardW = (innerW - gap * (cols - 1)) / cols;
    const cardH = Math.floor((bodyBottom - bodyTop - gap * (rows - 1)) / rows);

    sigs.slice(0, 12).forEach((s, i) => {
      const cx = padX + (i % cols) * (cardW + gap);
      const cy = bodyTop + Math.floor(i / cols) * (cardH + gap);
      const chg = Number(s.chg1d || 0);
      const up = chg >= 0;
      fillCard(ctx, cx, cy, cardW, cardH, 12, pal.card, pal.border);
      ctx.font = '700 11px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.muted;
      auditor.drawTrackedText(ctx, `${s.category || ''} · ${s.ticker || ''}`, cx + 14, cy + 12, cardW - 28, 11, { allowOverlap: true });
      ctx.font = '800 15.5px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.ink;
      auditor.drawTrackedText(ctx, s.name || '', cx + 14, cy + 32, cardW - 28, 16, { allowOverlap: true });
      ctx.font = '800 22px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = pal.ink;
      auditor.drawTrackedText(ctx, s.price != null ? String(s.price) : '--', cx + 14, cy + 62, cardW - 28, 22, { allowOverlap: true });
      ctx.font = '800 14px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = up ? pal.up : pal.down;
      auditor.drawTrackedText(ctx, `1D ${up ? '+' : ''}${chg.toFixed(2)}%`, cx + 14, cy + cardH - 30, cardW - 28, 14, { allowOverlap: true });
    });
  }

  function drawAviationAirspace(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor) {
    const zones = (snap && snap.aviation && snap.aviation.zones) || [];
    const gap = 14;
    const rows = Math.max(1, zones.length);
    const cardH = Math.floor((bodyBottom - bodyTop - gap * (rows - 1)) / rows);

    zones.slice(0, 4).forEach((z, i) => {
      const cy = bodyTop + i * (cardH + gap);
      const sc = Number(z.riskScore || 50);
      const st = z.notamLevel === 1 ? pal.airL1 : z.notamLevel === 2 ? pal.airL2 : pal.airL3;
      fillCard(ctx, padX, cy, innerW, cardH, 14, pal.card, pal.border);
      fillCard(ctx, padX + 16, cy + 16, 5, cardH - 32, 2.5, st.stroke);

      ctx.font = '800 18px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.ink;
      auditor.drawTrackedText(ctx, z.name || '', padX + 34, cy + 18, innerW - 220, 18, { allowOverlap: true });

      ctx.font = '800 26px ui-monospace, SFMono-Regular, Menlo, monospace';
      ctx.fillStyle = st.stroke;
      auditor.drawTrackedText(ctx, `${sc}/100`, padX + innerW - 20, cy + 16, 120, 26, { align: 'right', allowOverlap: true });

      ctx.font = '700 13px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = st.text;
      auditor.drawTrackedText(ctx, `${z.notamLabel || ''} ｜ 在飞偏离：${z.deviationPct != null ? z.deviationPct + '%' : '监测中'}`, padX + 34, cy + 50, innerW - 60, 13, { allowOverlap: true });

      ctx.font = '500 13px "PingFang SC", system-ui, sans-serif';
      ctx.fillStyle = pal.sub;
      wrapLines(ctx, z.notamNote || '', innerW - 60, 3).forEach((ln, li) => {
        auditor.drawTrackedText(ctx, ln, padX + 34, cy + 78 + li * 20, innerW - 60, 13, { allowOverlap: true });
      });
    });
  }

  // ==================== Master Draw Entry Point ====================
  function drawPosterCanvas(canvas, customStyleObj, opts) {
    if (!canvas) return null;
    ensureQrImage();
    const geo = getGeo();
    if (geo && !geo.isLoaded()) {
      geo.onLoaded(() => redrawActiveCanvas());
      geo.ensureLoaded();
    }

    const o = opts || {};
    const fmt = getFormatMeta(spState.format);
    const lay = getLayoutMeta(spState.layout);
    const pal = resolveTheme(spState.theme);
    const W = fmt.w, H = fmt.h;
    const scale = o.forceScale || (o.staticSnapshot ? spState.scale : 1);

    if (canvas.width !== W * scale || canvas.height !== H * scale) {
      canvas.width = W * scale;
      canvas.height = H * scale;
    }

    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    // Canvas backdrop
    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle blueprint grid overlay in Theme A
    if (pal.isDark) {
      ctx.save();
      ctx.strokeStyle = 'rgba(56,189,248,0.032)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let gx = 0; gx < W; gx += 36) { ctx.moveTo(gx, 0); ctx.lineTo(gx, H); }
      for (let gy = 0; gy < H; gy += 36) { ctx.moveTo(0, gy); ctx.lineTo(W, gy); }
      ctx.stroke();
      ctx.restore();
    }

    const snap = getSnapshot();
    const padX = W >= 1600 ? 52 : 36;
    const innerW = W - padX * 2;
    const footerH = 104;
    const footerTop = H - footerH;
    const auditor = createAuditor(W, H, footerTop);

    const navalAssets = getNavalAssets();
    const activeFleet = spState.layout === 'usn_fleet_single' && navalAssets
      ? (navalAssets.USN_FLEET_DOSSIERS || []).find((f) => f.code === spState.fleetCode) || (navalAssets.USN_FLEET_DOSSIERS || [])[0]
      : null;
    const autoTitle = activeFleet ? `${activeFleet.title}深度档案` : lay.defaultTitle;
    const autoSub = activeFleet ? `${activeFleet.nameEn} · ${activeFleet.hq} · ${activeFleet.combatantCommand}` : lay.defaultSub;

    const title = (spState.customTitle || '').trim() || autoTitle;
    const subtitle = (spState.customSubtitle || '').trim() || autoSub;
    const isNaval = spState.layout === 'naval_osint' || spState.layout === 'usn_global_fleets' || spState.layout === 'usn_fleet_single';

    const bodyTop = drawHeader(ctx, pal, W, padX, title, subtitle, snap, auditor, { isNaval });
    const bodyBottom = footerTop - 16;

    const nowSec = typeof o.timeSec === 'number'
      ? o.timeSec
      : (loopStartMs ? (Date.now() - loopStartMs) / 1000 : 1.4);

    if (spState.layout === 'diorama_3d') {
      drawGlobalFourFlowPoster(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor, true, nowSec, Boolean(o.staticSnapshot));
      // Start live animation loop in Poster Studio preview when playing
      if (!o.staticSnapshot && !o.noLoopStart && spState.isPlaying && typeof requestAnimationFrame === 'function') {
        if (!loopStartMs) loopStartMs = Date.now();
        stopDioramaLoop();
        const tick = () => {
          const mode = window.state && window.state.posterMode;
          if (spState.layout !== 'diorama_3d' || !spState.isPlaying || (mode && mode !== 'global_security_full')) {
            dioramaRafId = null;
            return;
          }
          drawPosterCanvas(canvas, customStyleObj, { noLoopStart: true, timeSec: (Date.now() - loopStartMs) / 1000 });
          dioramaRafId = requestAnimationFrame(tick);
        };
        dioramaRafId = requestAnimationFrame(tick);
      }
    } else {
      stopDioramaLoop();
      if (spState.layout === 'radar_overview') {
        drawGlobalFourFlowPoster(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor, false, 0);
      } else if (spState.layout === 'naval_osint') {
        drawNavalFleetPoster(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else if (spState.layout === 'usn_global_fleets') {
        drawUsnGlobalFleetsPoster(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else if (spState.layout === 'usn_fleet_single') {
        drawUsnSingleFleetPoster(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else if (spState.layout === 'theaters_6') {
        drawTheaters6(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else if (spState.layout === 'trade_chokepoints') {
        drawTradeChokepoints(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else if (spState.layout === 'capital_safe_haven') {
        drawCapitalSafeHaven(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else if (spState.layout === 'aviation_airspace') {
        drawAviationAirspace(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor);
      } else {
        drawGlobalFourFlowPoster(ctx, pal, W, H, bodyTop, bodyBottom, padX, innerW, snap, auditor, false, 0);
      }
    }

    drawFooter(ctx, pal, W, H, padX, footerTop, auditor, { isNaval });

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const report = auditor.summarize(title);
    spState.lastAudit = report;

    if (typeof document !== 'undefined') {
      const badge = document.getElementById('fhsp-audit-badge');
      if (badge) {
        badge.innerHTML = report.ok
          ? `<span style="color:#059669;font-weight:700;">✓ 排版自检通过</span>（${report.width}×${report.height} · 0 溢出 / 0 遮盖）`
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
    const navalAssets = getNavalAssets();
    const dossiers = (navalAssets && navalAssets.USN_FLEET_DOSSIERS) || [];
    const activeFleet = spState.layout === 'usn_fleet_single'
      ? dossiers.find((f) => f.code === spState.fleetCode) || dossiers[0]
      : null;
    const effTitle = (spState.customTitle || '').trim() || (activeFleet ? `${activeFleet.title}深度档案` : lay.defaultTitle);
    const tLen = unicodeLen(effTitle);
    const audit = spState.lastAudit;
    const is3D = spState.layout === 'diorama_3d';
    const isNaval = spState.layout === 'naval_osint';
    const isUsnGlobal = spState.layout === 'usn_global_fleets';
    const isUsnSingle = spState.layout === 'usn_fleet_single';
    const pngBtnLabel = is3D
      ? '导出立体海报（PNG）'
      : isNaval
        ? '导出中美舰队档案（PNG）'
        : isUsnGlobal
          ? '导出美国整体舰队海报（PNG）'
          : isUsnSingle && activeFleet
            ? `导出${activeFleet.title.replace('美海军', '')}档案海报（PNG）`
            : `导出高清态势图（PNG ${spState.scale}×）`;

    panel.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:11px;">
        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:5px;">1. A/B 双主题全链路切换（同步地图 / 沙盘 / 海报 / 视频）</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            <button type="button" class="btn-mini" style="padding:7px 8px;${spState.theme === 'obsidian_dark' ? 'background:#0A0F1A;color:#38BDF8;border-color:#38BDF8;font-weight:800;' : ''}"
              onclick="FinHubSecurityPoster.updateField('theme','obsidian_dark')">Theme A · 深空战术蓝图</button>
            <button type="button" class="btn-mini" style="padding:7px 8px;${spState.theme === 'editorial_light' ? 'background:#1D4ED8;color:#FFFFFF;border-color:#1D4ED8;font-weight:800;' : ''}"
              onclick="FinHubSecurityPoster.updateField('theme','editorial_light')">Theme B · 浅色情报年鉴</button>
          </div>
        </div>

        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:5px;">2. 选择安全专题版式</div>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
            ${LAYOUTS.map(l => `
              <button type="button" class="btn-mini" style="text-align:left;padding:6px 8px;${l.id === 'diorama_3d' ? 'grid-column:1 / -1;' : ''}${spState.layout === l.id ? 'background:#1D4ED8;color:#fff;border-color:#1D4ED8;font-weight:700;' : ''}"
                onclick="FinHubSecurityPoster.updateField('layout','${l.id}')">${esc(l.zh)}</button>
            `).join('')}
          </div>
        </div>

        ${isUsnSingle ? `
          <div style="padding:8px 10px;border:1px solid var(--border-hairline);border-radius:8px;display:flex;flex-direction:column;gap:6px;">
            <div style="font-size:11.5px;font-weight:800;">选择要导出的美国编号舰队</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;">
              ${dossiers.map(d => `
                <button type="button" class="btn-mini" style="padding:5px 6px;${spState.fleetCode === d.code ? 'background:#1D4ED8;color:#fff;border-color:#1D4ED8;font-weight:700;' : ''}"
                  onclick="FinHubSecurityPoster.updateField('fleetCode','${esc(d.code)}')">${esc(d.title.replace('美海军', ''))}</button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${is3D ? `
          <div style="padding:8px 10px;border:1px solid var(--border-hairline);border-radius:8px;display:flex;flex-direction:column;gap:6px;">
            <div style="font-size:11.5px;font-weight:800;">3D 立体沙盘运镜控制</div>
            <div style="display:flex;gap:5px;">
              <button type="button" class="btn-mini" style="flex:1;" onclick="FinHubSecurityPoster.resetDioramaView()">重置最佳视角</button>
              <button type="button" class="btn-mini" style="flex:1;" onclick="FinHubSecurityPoster.toggleDioramaPlay()">${spState.isPlaying ? '暂停动态运镜' : '恢复动态运镜'}</button>
            </div>
          </div>
        ` : ''}

        ${(spState.layout === 'radar_overview' || is3D) ? `
          <div style="padding:8px 10px;border:1px solid var(--border-hairline);border-radius:8px;display:flex;flex-direction:column;gap:5px;">
            <div style="font-size:11.5px;font-weight:700;">态势图四流图层开关</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:4px;font-size:11.5px;">
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" ${spState.showTradeLayer ? 'checked' : ''} onchange="FinHubSecurityPoster.updateField('showTradeLayer', this.checked)" />海上贸易航线</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" ${spState.showCapitalLayer ? 'checked' : ''} onchange="FinHubSecurityPoster.updateField('showCapitalLayer', this.checked)" />避险资金流向</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" ${spState.showAviationLayer ? 'checked' : ''} onchange="FinHubSecurityPoster.updateField('showAviationLayer', this.checked)" />敏感空域 L1–L3</label>
              <label style="display:flex;align-items:center;gap:5px;cursor:pointer;"><input type="checkbox" ${spState.showNavalLayer ? 'checked' : ''} onchange="FinHubSecurityPoster.updateField('showNavalLayer', this.checked)" />舰队公开 OSINT</label>
            </div>
          </div>
        ` : ''}

        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:5px;">3. 社媒与大屏画幅</div>
          <select class="inp" style="width:100%;" onchange="FinHubSecurityPoster.updateField('format', this.value)">
            ${FORMATS.map(f => `<option value="${esc(f.id)}" ${spState.format === f.id ? 'selected' : ''}>${esc(f.zh)}</option>`).join('')}
          </select>
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;margin-bottom:5px;">
            <span>4. 导出清晰度与自定义标题（≤20 字）</span>
            <span id="fhsp-title-count" class="mono" style="color:${tLen <= 20 ? '#059669' : '#DC2626'};">${tLen}/20 字</span>
          </div>
          <div style="display:flex;gap:5px;margin-bottom:6px;">
            <button type="button" class="btn-mini" style="flex:1;${spState.scale === 2 ? 'background:#111827;color:#fff;font-weight:700;' : ''}" onclick="FinHubSecurityPoster.updateField('scale',2)">PNG 2× 高清</button>
            <button type="button" class="btn-mini" style="flex:1;${spState.scale === 3 ? 'background:#111827;color:#fff;font-weight:700;' : ''}" onclick="FinHubSecurityPoster.updateField('scale',3)">PNG 3× 印刷级</button>
          </div>
          <input class="inp" style="width:100%;box-sizing:border-box;margin-bottom:5px;" value="${esc(spState.customTitle)}"
            placeholder="默认：${esc(lay.defaultTitle)}"
            oninput="FinHubSecurityPoster.updateField('customTitle', this.value, true)" />
          <input class="inp" style="width:100%;box-sizing:border-box;" value="${esc(spState.customSubtitle)}"
            placeholder="默认：${esc(lay.defaultSub)}"
            oninput="FinHubSecurityPoster.updateField('customSubtitle', this.value, true)" />
        </div>

        <div style="padding:8px 10px;border-radius:6px;border:1px solid var(--border-hairline);font-size:11px;line-height:1.5;background:var(--bg-soft,rgba(0,0,0,0.02));">
          <strong>几何质量自检：</strong>
          <span id="fhsp-audit-badge">${audit ? (audit.ok
            ? `<span style="color:#059669;font-weight:700;">✓ 排版自检通过</span>（${audit.width}×${audit.height} · 0 溢出 / 0 遮盖）`
            : `<span style="color:#DC2626;font-weight:700;">⚠ 检测到异常</span>（越界:${audit.hOverflows.length} 压脚:${audit.footerOverlaps.length} 重叠:${audit.textCollisions.length}）`)
            : '渲染后自动校验边界与防重叠'}</span>
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;">
          <button type="button" class="btn primary" style="width:100%;justify-content:center;" onclick="FinHubSecurityPoster.exportPng()">
            ${esc(pngBtnLabel)}
          </button>
          ${isUsnSingle ? `
          <div style="padding:8px 10px;border:1px solid var(--border-hairline);border-radius:8px;display:flex;flex-direction:column;gap:6px;">
            <div style="font-size:11.5px;font-weight:800;">选择要导出的美国编号舰队</div>
            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:5px;">
              ${dossiers.map(d => `
                <button type="button" class="btn-mini" style="padding:5px 6px;${spState.fleetCode === d.code ? 'background:#1D4ED8;color:#fff;border-color:#1D4ED8;font-weight:700;' : ''}"
                  onclick="FinHubSecurityPoster.updateField('fleetCode','${esc(d.code)}')">${esc(d.title.replace('美海军', ''))}</button>
              `).join('')}
            </div>
          </div>
        ` : ''}

        ${is3D ? `
            <button type="button" class="btn" style="width:100%;justify-content:center;background:#1D4ED8;color:#FFFFFF;border-color:#1D4ED8;font-weight:700;" ${spState.isRecording ? 'disabled' : ''} onclick="FinHubSecurityPoster.exportDynamicVideo()">
              <span id="fhsp-rec-prog">${spState.isRecording ? `正在渲染动态态势图 ${spState.recordProgress}%` : '导出动态态势视频（WebM/MP4）'}</span>
            </button>
          ` : ''}
          <button type="button" class="btn" style="width:100%;justify-content:center;" onclick="FinHubSecurityPoster.copyShareText()">
            一键复制社媒分享文案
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

  async function exportDynamicVideo() {
    const eng = getDioramaEngine();
    if (!eng || spState.isRecording) return;
    const fmt = getFormatMeta(spState.format);
    spState.isRecording = true;
    spState.recordProgress = 0;
    renderPosterControls();
    try {
      const result = await eng.recordDioramaVideo(
        (recCtx, tSec) => {
          drawPosterCanvas(recCtx.canvas, null, { timeSec: tSec, forceScale: 1, noLoopStart: true });
        },
        {
          width: fmt.w,
          height: fmt.h,
          fps: 30,
          durationMs: 9000,
          onProgress: (pct) => {
            spState.recordProgress = pct;
            const el = document.getElementById('fhsp-rec-prog');
            if (el) el.textContent = `正在渲染动态态势图 ${pct}%`;
          }
        }
      );
      const url = URL.createObjectURL(result.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `FinHub-${getPosterFilenameSlug()}-LOOP.${result.ext}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
      if (window.__finhubBridge && typeof window.__finhubBridge.showToast === 'function') {
        window.__finhubBridge.showToast('已导出 9 秒无缝循环动态态势视频');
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
    const eng = getDioramaEngine();
    const txt = eng ? eng.buildShareCopy(getSnapshot(), spState.theme) : '全球安全四流态势图 · FinHub By DAVYLAB';
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).catch(() => {});
    }
    if (window.__finhubBridge && typeof window.__finhubBridge.showToast === 'function') {
      window.__finhubBridge.showToast('已复制全球安全四流社媒分享文案');
    }
    return txt;
  }

  function getPosterFilenameSlug() {
    const themeSlug = spState.theme === 'editorial_light' ? 'EDITORIAL-LIGHT' : 'OBSIDIAN-DARK';
    if (spState.layout === 'diorama_3d') {
      return `GLOBAL-SECURITY-3D-SANDBOX-${themeSlug}-${spState.format.toUpperCase()}-${spState.scale}X`;
    }
    if (spState.layout === 'naval_osint') {
      return `USN-PLAN-NAVAL-FLEET-${themeSlug}-${spState.format.toUpperCase()}-${spState.scale}X`;
    }
    if (spState.layout === 'usn_global_fleets') {
      return `USN-GLOBAL-6-FLEETS-${themeSlug}-${spState.format.toUpperCase()}-${spState.scale}X`;
    }
    if (spState.layout === 'usn_fleet_single') {
      return `USN-${String(spState.fleetCode || '7th').toUpperCase()}-FLEET-DOSSIER-${themeSlug}-${spState.format.toUpperCase()}-${spState.scale}X`;
    }
    return `GLOBAL-SECURITY-${spState.layout.toUpperCase()}-${themeSlug}-${spState.format.toUpperCase()}-${spState.scale}X`;
  }

  function syncFromGlobalStyle(st) {
    if (!st) return;
    const dark = Boolean(st.isDark) || /^#0|^#1|^#2/i.test(String(st.bg || ''));
    spState.theme = dark ? 'obsidian_dark' : 'editorial_light';
    syncThemeToMainModule(spState.theme);
  }

  window.FinHubSecurityPoster = {
    FORMATS,
    LAYOUTS,
    THEMES,
    openPoster(layoutId, formatId, fleetCode) {
      if (layoutId && LAYOUTS.some(l => l.id === layoutId)) spState.layout = layoutId;
      if (formatId && FORMATS.some(f => f.id === formatId)) spState.format = formatId;
      if (fleetCode) spState.fleetCode = fleetCode;
      if (spState.layout === 'diorama_3d') {
        loopStartMs = Date.now();
        spState.isPlaying = true;
      }
      if (typeof window !== 'undefined' && window.FinHubGlobalSecurity && typeof window.FinHubGlobalSecurity.getState === 'function') {
        const ms = window.FinHubGlobalSecurity.getState();
        if (ms && ms.theme === 'light') spState.theme = 'editorial_light';
        if (ms && ms.theme === 'dark') spState.theme = 'obsidian_dark';
      }
      if (typeof window.openPosterModal === 'function') window.openPosterModal('global_security_full');
    },
    openFleetPoster(fleetCode, formatId) {
      this.openPoster('usn_fleet_single', formatId || spState.format, fleetCode || '7th');
    },
    updateField(key, val, quietPanel) {
      if (key === 'theme') {
        spState.theme = (val === 'editorial_light' || val === 'gallery_white' || val === 'light') ? 'editorial_light' : 'obsidian_dark';
        syncThemeToMainModule(spState.theme);
      } else if (key === 'dioramaMaterial') {
        spState.theme = (val === 'paper_white' || val === 'editorial_light') ? 'editorial_light' : 'obsidian_dark';
        syncThemeToMainModule(spState.theme);
      } else {
        spState[key] = val;
      }
      if (key === 'layout' && val === 'diorama_3d') {
        loopStartMs = Date.now();
        spState.isPlaying = true;
      }
      redrawActiveCanvas();
      if (!quietPanel) renderPosterControls();
    },
    setTheme(themeId, opts) {
      spState.theme = (themeId === 'editorial_light' || themeId === 'gallery_white' || themeId === 'light') ? 'editorial_light' : 'obsidian_dark';
      if (!opts || !opts.fromMain) syncThemeToMainModule(spState.theme);
      redrawActiveCanvas();
      renderPosterControls();
    },
    resetDioramaView() {
      spState.dragPitch = 0;
      spState.dragYaw = 0;
      loopStartMs = Date.now();
      redrawActiveCanvas();
    },
    toggleDioramaPlay() {
      spState.isPlaying = !spState.isPlaying;
      if (spState.isPlaying) loopStartMs = Date.now() - 1400;
      redrawActiveCanvas();
      renderPosterControls();
    },
    syncFromGlobalStyle,
    stopDioramaLoop,
    renderPosterControls,
    drawPosterCanvas,
    exportPng,
    exportDynamicVideo,
    exportVideo6s: exportDynamicVideo,
    copyShareText,
    getPosterFilenameSlug,
    getState: () => spState
  };
})();
