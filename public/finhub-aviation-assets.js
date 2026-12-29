/* ==========================================================================
   FinHub Aviation Vector Assets Registry (Zero-CDN, Zero-CORS)
   1. 48 Global & Chinese Airline Brand Logos (DOM inline SVG + Canvas 2D)
   2. 22 Commercial & Freighter Aircraft Accurate Side-Profile Blueprints
      (DOM inline SVG + Canvas 2D, true length scale proportions 37.6m–76.7m)
   ========================================================================== */
(function (root) {
  'use strict';

  // ===== 48 Airline Brand Identity Registry =====
  // [primaryColor, secondaryColor, accentColor, emblemKind, textColor]
  const AIRLINE_BRANDS = {
    // China Big 3 + Domestic + HK/TW + Cargo (16)
    CA: ['#C8102E', '#8F0B20', '#F5C451', 'phoenix',  '#FFFFFF'], // 国航凤凰红
    MU: ['#1B365D', '#0F223D', '#E31837', 'swallow',  '#FFFFFF'], // 东航红蓝燕
    CZ: ['#0072CE', '#004E96', '#E4002B', 'kapok',    '#FFFFFF'], // 南航木棉蓝
    HU: ['#B81C22', '#7E1015', '#E8B84B', 'sunwing',  '#FFFFFF'], // 海航金鹏红
    MF: ['#0068B7', '#004882', '#7DD3FC', 'egret',    '#FFFFFF'], // 厦航白鹭蓝
    ZH: ['#D41324', '#940B18', '#F4C430', 'roc',      '#FFFFFF'], // 深航大鹏红
    '3U': ['#C41230', '#850A1E', '#F5B841', 'swift',  '#FFFFFF'], // 川航金雁红
    '9C': ['#008A4B', '#005E33', '#A7F3D0', 'tripleS','#FFFFFF'], // 春秋绿三S
    HO: ['#8B1538', '#5E0C25', '#E9B949', 'goldbird', '#FFFFFF'], // 吉祥酒红金凤
    CX: ['#006564', '#004443', '#D9272E', 'brushwing','#FFFFFF'], // 国泰翡翠翘首振翅
    BR: ['#00843D', '#005A29', '#FF6A13', 'compass',  '#FFFFFF'], // 长荣绿橙指南针
    CI: ['#1E3A8A', '#132459', '#F472B6', 'plum',     '#FFFFFF'], // 华航蓝红梅花
    JX: ['#3B2E2A', '#1E1715', '#D4AF37', 'northstar','#F8E7B9'], // 星宇曜石金星
    O3: ['#1C1D21', '#0B0C0E', '#DC2626', 'sfwing',   '#FFFFFF'], // 顺丰黑红翼
    CK: ['#10356B', '#081F44', '#E11D48', 'cargobox', '#FFFFFF'], // 中货航蓝红
    CF: ['#007A3D', '#004F27', '#FACC15', 'postwing', '#FFFFFF'], // 中国邮政绿金

    // Asia-Pacific & Oceania (10)
    SQ: ['#1D3557', '#0F1F38', '#F2A900', 'goldbird', '#FFFFFF'], // 新航深蓝金鸟
    NH: ['#13448F', '#0B2A5C', '#38BDF8', 'slash',    '#FFFFFF'], // 全日空双蓝斜纹
    JL: ['#CC0000', '#8E0000', '#FFFFFF', 'crane',    '#FFFFFF'], // 日航红白鹤丸
    KE: ['#0064A5', '#00416E', '#E31837', 'taegeuk',  '#FFFFFF'], // 大韩天蓝太极
    QF: ['#E40000', '#9E0000', '#FFFFFF', 'roo',      '#FFFFFF'], // 澳航跃动袋鼠
    '6E': ['#1B2A7A', '#0F184A', '#60A5FA', 'dots',   '#FFFFFF'], // 靛蓝航空点阵
    AK: ['#E31837', '#A10E25', '#FFFFFF', 'wave',     '#FFFFFF'], // 亚航疾风红
    TG: ['#4F1D7A', '#31104F', '#E91E8C', 'orchid',   '#FFFFFF'], // 泰航兰花紫金

    // Middle East & Africa (5)
    EK: ['#D71921', '#990E14', '#F5C451', 'callig',   '#FFFFFF'], // 阿联酋红金
    QR: ['#5C0632', '#3B0320', '#E5D3B3', 'oryx',     '#FFFFFF'], // 卡塔尔勃艮第羚羊
    EY: ['#8D6E3F', '#5C4524', '#F5E1B8', 'facets',   '#FFFFFF'], // 阿提哈德沙漠金面
    SV: ['#006C35', '#004522', '#D4AF37', 'palm',     '#FFFFFF'], // 沙特棕榈绿金
    ET: ['#007A33', '#004F21', '#FCD116', 'tricolor', '#FFFFFF'], // 埃塞俄比亚绿黄红

    // Europe (10)
    LH: ['#05164D', '#020B2B', '#FFB400', 'crane',    '#FFFFFF'], // 汉莎深蓝仙鹤
    AF: ['#002157', '#001336', '#EF1923', 'hippocamp','#FFFFFF'], // 法航蓝红斜带
    KL: ['#00A1DE', '#0073A3', '#FFFFFF', 'crown',    '#FFFFFF'], // 荷航天蓝皇冠
    BA: ['#075AAA', '#04386E', '#EB2226', 'speedbird','#FFFFFF'], // 英航蓝红彩带
    TK: ['#C70A0C', '#8A0607', '#FFFFFF', 'swift',    '#FFFFFF'], // 土航白鹅红底
    IB: ['#D7192D', '#960E1D', '#FDB913', 'iberia',   '#FFFFFF'], // 伊比利亚红黄冠
    FR: ['#073590', '#042059', '#F1C933', 'harp',     '#FFFFFF'], // 瑞安蓝金竖琴
    U2: ['#FF6600', '#CC4E00', '#FFFFFF', 'wave',     '#FFFFFF'], // 易捷橙
    AY: ['#0B1560', '#060B38', '#93C5FD', 'finwing',  '#FFFFFF'], // 芬兰航空深蓝F翼
    CV: ['#004A8F', '#002E5C', '#E11D48', 'cargobox', '#FFFFFF'], // 卢森堡货航

    // Americas (9)
    DL: ['#003366', '#001D3D', '#E01933', 'widget',   '#FFFFFF'], // 达美深蓝红三角
    AA: ['#0078D2', '#004D8C', '#C8102E', 'eagle',    '#FFFFFF'], // 美航红蓝飞鹰
    UA: ['#002244', '#001226', '#38BDF8', 'globe',    '#FFFFFF'], // 美联航蓝地球
    WN: ['#304CB2', '#1C3078', '#FFBF27', 'heart',    '#FFFFFF'], // 西南三色心
    AC: ['#D80621', '#940316', '#FFFFFF', 'maple',    '#FFFFFF'], // 加航枫叶红
    FX: ['#4D148C', '#2E0A57', '#FF6600', 'cargobox', '#FFFFFF'], // FedEx 紫橙
    '5X': ['#351C15', '#1E0F0B', '#FFB500', 'shield', '#FFB500'], // UPS 棕金盾
    LA: ['#1B0088', '#0F0052', '#E8114B', 'southern', '#FFFFFF'], // LATAM 靛红南十字
    CM: ['#0060A9', '#003E6E', '#FDB913', 'globe',    '#FFFFFF']  // 巴拿马蓝金地球
  };

  function getAirlineBrand(code) {
    const b = AIRLINE_BRANDS[code];
    if (b) return { c1: b[0], c2: b[1], accent: b[2], kind: b[3], fg: b[4] };
    return { c1: '#1E293B', c2: '#0F172A', accent: '#E6B85C', kind: 'wing', fg: '#FFFFFF' };
  }

  function getEmblemSvgBody(kind, accent) {
    switch (kind) {
      case 'phoenix':
      case 'goldbird':
      case 'sunwing':
        return `<path d="M10 38 C16 20, 32 14, 48 16 C38 22, 32 28, 44 30 C32 34, 22 36, 16 44 Z" fill="${accent}"/><circle cx="38" cy="21" r="2.2" fill="#FFF"/>`;
      case 'swallow':
        return `<path d="M10 26 L30 22 L48 14 L36 30 L48 36 L26 32 L14 42 L22 29 Z" fill="${accent}"/>`;
      case 'kapok':
        return `<path d="M28 12 C34 18, 34 26, 28 32 C22 26, 22 18, 28 12 Z M14 26 C22 24, 27 28, 28 34 C20 36, 15 32, 14 26 Z M42 26 C41 32, 36 36, 28 34 C29 28, 34 24, 42 26 Z" fill="${accent}"/>`;
      case 'egret':
      case 'crane':
      case 'swift':
        return `<circle cx="28" cy="28" r="15" fill="none" stroke="${accent}" stroke-width="2.4"/><path d="M15 31 C22 22, 31 18, 42 18 C34 24, 30 29, 36 35 C28 33, 21 34, 15 31 Z" fill="${accent}"/>`;
      case 'brushwing':
      case 'speedbird':
        return `<path d="M10 35 C20 33, 30 22, 46 15 C38 26, 30 33, 18 41 C15 39, 12 37, 10 35 Z" fill="${accent}"/><path d="M24 38 C32 34, 40 28, 47 23 C42 32, 35 38, 24 38 Z" fill="#FFFFFF" opacity="0.82"/>`;
      case 'compass':
      case 'northstar':
        return `<polygon points="28,9 32,24 47,28 32,32 28,47 24,32 9,28 24,24" fill="${accent}"/><circle cx="28" cy="28" r="3.5" fill="#FFF"/>`;
      case 'plum':
        return `<circle cx="28" cy="18" r="6" fill="${accent}"/><circle cx="37" cy="25" r="6" fill="${accent}"/><circle cx="33" cy="36" r="6" fill="${accent}"/><circle cx="23" cy="36" r="6" fill="${accent}"/><circle cx="19" cy="25" r="6" fill="${accent}"/><circle cx="28" cy="28" r="4" fill="#FFF"/>`;
      case 'taegeuk':
        return `<circle cx="28" cy="28" r="14" fill="${accent}"/><path d="M14 28 A14 14 0 0 0 42 28 A7 7 0 0 1 28 28 A7 7 0 0 0 14 28 Z" fill="#38BDF8"/>`;
      case 'widget':
        return `<polygon points="28,11 45,42 28,35 11,42" fill="${accent}"/><polygon points="28,11 45,42 28,35" fill="#FFFFFF" opacity="0.28"/>`;
      case 'globe':
        return `<circle cx="28" cy="28" r="14" fill="none" stroke="${accent}" stroke-width="2.4"/><ellipse cx="28" cy="28" rx="7" ry="14" fill="none" stroke="${accent}" stroke-width="1.8"/><line x1="14" y1="28" x2="42" y2="28" stroke="${accent}" stroke-width="1.8"/><line x1="17" y1="21" x2="39" y2="21" stroke="${accent}" stroke-width="1.4"/><line x1="17" y1="35" x2="39" y2="35" stroke="${accent}" stroke-width="1.4"/>`;
      case 'crown':
        return `<path d="M13 36 L15 21 L22 27 L28 17 L34 27 L41 21 L43 36 Z" fill="${accent}"/><rect x="13" y="38" width="30" height="3.5" rx="1.5" fill="${accent}"/>`;
      case 'maple':
        return `<polygon points="28,11 31,20 39,17 36,26 44,28 35,33 36,38 29,36 29,44 27,44 27,36 20,38 21,33 12,28 20,26 17,17 25,20" fill="${accent}"/>`;
      case 'shield':
        return `<path d="M16 14 H40 V29 C40 37 33 42 28 44 C23 42 16 37 16 29 Z" fill="none" stroke="${accent}" stroke-width="3"/><path d="M22 26 H34 M28 20 V35" stroke="${accent}" stroke-width="2.6"/>`;
      case 'cargobox':
        return `<polygon points="28,12 43,20 43,36 28,44 13,36 13,20" fill="none" stroke="${accent}" stroke-width="2.6"/><polyline points="13,20 28,28 43,20" fill="none" stroke="${accent}" stroke-width="2.2"/><line x1="28" y1="28" x2="28" y2="44" stroke="${accent}" stroke-width="2.2"/>`;
      case 'oryx':
      case 'roo':
        return `<path d="M13 38 C17 26, 26 22, 34 22 L42 13 L39 24 L45 28 L35 30 C30 35, 22 39, 13 38 Z" fill="${accent}"/>`;
      case 'facets':
      case 'tricolor':
        return `<polygon points="12,38 24,16 36,38" fill="${accent}"/><polygon points="24,38 35,19 46,38" fill="#FFFFFF" opacity="0.72"/>`;
      case 'slash':
      case 'hippocamp':
        return `<polygon points="14,39 27,15 35,15 22,39" fill="${accent}"/><polygon points="25,39 38,15 44,15 31,39" fill="#FFFFFF" opacity="0.82"/>`;
      case 'heart':
        return `<path d="M28 41 C16 33, 12 25, 16 19 C19 14, 25 15, 28 20 C31 15, 37 14, 40 19 C44 25, 40 33, 28 41 Z" fill="${accent}"/>`;
      case 'dots':
        return `<circle cx="19" cy="22" r="3" fill="${accent}"/><circle cx="28" cy="18" r="3.4" fill="${accent}"/><circle cx="37" cy="22" r="3" fill="${accent}"/><circle cx="23" cy="31" r="3.4" fill="#FFF"/><circle cx="33" cy="31" r="3.4" fill="#FFF"/><circle cx="28" cy="39" r="3" fill="${accent}"/>`;
      default:
        return `<path d="M11 33 L44 17 L34 32 L44 37 L26 35 L16 42 Z" fill="${accent}"/>`;
    }
  }

  function renderAirlineLogoSvg(code, size) {
    const s = size || 28;
    const b = getAirlineBrand(code);
    const uid = `al_${String(code || 'XX').replace(/[^a-zA-Z0-9]/g, '')}_${s}`;
    return `<svg width="${s}" height="${s}" viewBox="0 0 56 56" xmlns="http://www.w3.org/2000/svg" style="display:inline-block;vertical-align:middle;flex-shrink:0;border-radius:6px;" aria-label="${code} logo"><defs><linearGradient id="${uid}" x1="0%" y1="0%" x2="100%" y2="100%"><stop offset="0%" stop-color="${b.c1}"/><stop offset="100%" stop-color="${b.c2}"/></linearGradient></defs><rect width="56" height="56" rx="11" fill="url(#${uid})"/>${getEmblemSvgBody(b.kind, b.accent)}<rect x="0.75" y="0.75" width="54.5" height="54.5" rx="10.5" fill="none" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/></svg>`;
  }

  function drawAirlineLogoCanvas(ctx, code, x, y, size) {
    const b = getAirlineBrand(code);
    ctx.save();
    const r = Math.max(4, size * 0.2);
    const g = ctx.createLinearGradient(x, y, x + size, y + size);
    g.addColorStop(0, b.c1); g.addColorStop(1, b.c2);
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + size, y, x + size, y + size, r);
    ctx.arcTo(x + size, y + size, x, y + size, r); ctx.arcTo(x, y + size, x, y, r);
    ctx.arcTo(x, y, x + size, y, r); ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 1; ctx.stroke();

    // Crisp scaled geometric emblem + IATA monogram
    const cx = x + size / 2, cy = y + size / 2;
    ctx.fillStyle = b.accent;
    ctx.beginPath();
    if (b.kind === 'widget') {
      ctx.moveTo(cx, y + size * 0.18); ctx.lineTo(x + size * 0.80, y + size * 0.78);
      ctx.lineTo(cx, y + size * 0.64); ctx.lineTo(x + size * 0.20, y + size * 0.78);
    } else if (b.kind === 'compass' || b.kind === 'northstar') {
      ctx.moveTo(cx, y + size * 0.14); ctx.lineTo(cx + size * 0.09, cy - size * 0.09);
      ctx.lineTo(x + size * 0.86, cy); ctx.lineTo(cx + size * 0.09, cy + size * 0.09);
      ctx.lineTo(cx, y + size * 0.86); ctx.lineTo(cx - size * 0.09, cy + size * 0.09);
      ctx.lineTo(x + size * 0.14, cy); ctx.lineTo(cx - size * 0.09, cy - size * 0.09);
    } else if (b.kind === 'globe' || b.kind === 'taegeuk' || b.kind === 'crane') {
      ctx.arc(cx, cy, size * 0.28, 0, Math.PI * 2);
    } else {
      ctx.moveTo(x + size * 0.18, y + size * 0.66);
      ctx.quadraticCurveTo(cx, y + size * 0.24, x + size * 0.84, y + size * 0.24);
      ctx.quadraticCurveTo(x + size * 0.58, y + size * 0.56, x + size * 0.26, y + size * 0.78);
    }
    ctx.closePath();
    ctx.globalAlpha = 0.28; ctx.fill(); ctx.globalAlpha = 1;

    ctx.fillStyle = b.fg;
    ctx.font = `800 ${Math.round(size * 0.44)}px ui-monospace, SFMono-Regular, Menlo, monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(code || '').slice(0, 2), cx, cy + 0.5);
    ctx.restore();
  }

  // ===== 22 Aircraft Accurate Side-Profile Blueprint Engine =====
  // Distinguishes: double-deck (A380), upper-deck hump (B747-8i/8F), 4-engine vs twin,
  // A350 sunglasses mask + curved sharklet, B787 chevron nacelle + sleek nose,
  // B777-9 ultra-long folding wingtip, freighter solid fuselage + cargo door, COMAC C919 accent.
  function getAircraftProfileSpec(ac) {
    const id = (ac && ac.id) || 'a350-900';
    const len = (ac && ac.lengthM) || 60;
    const isFreighter = (ac && ac.body === 'freighter') || /f$/i.test(id);
    const isFourEng = id === 'a380-800' || id.startsWith('b747');
    const isA380 = id === 'a380-800';
    const is747 = id.startsWith('b747');
    const isA350 = id.startsWith('a350');
    const is787 = id.startsWith('b787');
    const is777 = id.startsWith('b777');
    const isC919 = id === 'c919';
    const isWide = (ac && ac.body === 'widebody') || isA380 || is747 || isA350 || is787 || is777 || id.startsWith('a330') || isFreighter;
    const scaleX = Math.max(0.56, Math.min(1.0, len / 76.7));
    return { id, len, isFreighter, isFourEng, isA380, is747, isA350, is787, is777, isC919, isWide, scaleX };
  }

  function renderAircraftBlueprintSvg(ac, opts) {
    const o = opts || {};
    const W = o.width || 300;
    const H = o.height || 92;
    const isDark = o.isDark !== false;
    const spec = getAircraftProfileSpec(ac);
    const trueScale = Boolean(o.trueScale);

    // Coordinate system normalized inside [0..260, 0..84]
    const bodyLen = trueScale ? (105 + spec.scaleX * 118) : 206;
    const xEnd = 242;
    const xStart = xEnd - bodyLen;
    const baseY = 54;
    const fuseH = spec.isA380 ? 22 : (spec.isWide ? 16 : 12.5);
    const topY = baseY - fuseH;
    const tailX = xEnd - 30;
    const tailTipY = spec.isA380 ? 6 : (spec.isWide ? 11 : 16);

    const fuseFill = isDark ? '#E2E8F0' : '#1E293B';
    const fuseShade = isDark ? '#94A3B8' : '#475569';
    const wingCol = isDark ? '#CBD5E1' : '#334155';
    const accent = spec.isC919 ? '#D93829' : (spec.isFreighter ? '#2CA58D' : (ac.mfg === 'Airbus' ? '#38BDF8' : (ac.mfg === 'Boeing' ? '#E6B85C' : '#80ED99')));
    const winCol = isDark ? '#0F172A' : '#F8FAFC';

    const p = [];
    p.push(`<svg viewBox="0 0 260 84" width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${ac.zh || spec.id}">`);

    // Subtle engineering grid & scale baseline
    p.push(`<line x1="12" y1="${baseY + 11}" x2="248" y2="${baseY + 11}" stroke="${isDark ? 'rgba(148,163,184,0.22)' : 'rgba(30,41,59,0.18)'}" stroke-width="0.9" stroke-dasharray="3,3"/>`);
    p.push(`<line x1="${xStart.toFixed(1)}" y1="${baseY + 8}" x2="${xStart.toFixed(1)}" y2="${baseY + 14}" stroke="${accent}" stroke-width="1.2"/>`);
    p.push(`<line x1="${xEnd}" y1="${baseY + 8}" x2="${xEnd}" y2="${baseY + 14}" stroke="${accent}" stroke-width="1.2"/>`);
    p.push(`<text x="${((xStart + xEnd) / 2).toFixed(1)}" y="78" text-anchor="middle" font-size="8.5" font-family="ui-monospace,monospace" fill="${isDark ? '#94A3B8' : '#64748B'}">${spec.len}m · 翼展 ${(ac && ac.wingspanM) || '—'}m</text>`);

    // Vertical tail fin (manufacturer tail geometry)
    p.push(`<path d="M${(tailX - 6).toFixed(1)} ${topY + 3} L${(xEnd - 10).toFixed(1)} ${tailTipY} L${(xEnd - 2).toFixed(1)} ${tailTipY + 1} L${(xEnd - 6).toFixed(1)} ${topY + 6} Z" fill="${accent}"/>`);
    // Horizontal stabilizer
    p.push(`<path d="M${(xEnd - 24).toFixed(1)} ${topY + 7} L${(xEnd + 2).toFixed(1)} ${topY + 4} L${(xEnd - 4).toFixed(1)} ${topY + 10} Z" fill="${fuseShade}"/>`);

    // Fuselage contour (747 hump vs A380 double-deck vs sleek nose)
    if (spec.is747) {
      const humpEnd = xStart + bodyLen * (spec.isFreighter ? 0.31 : 0.44);
      p.push(`<path d="M${xStart.toFixed(1)} ${baseY - 4} Q${(xStart + 7).toFixed(1)} ${topY - 3} ${(xStart + 24).toFixed(1)} ${topY - 5.5} L${humpEnd.toFixed(1)} ${topY - 5.5} Q${(humpEnd + 11).toFixed(1)} ${topY - 4} ${(humpEnd + 16).toFixed(1)} ${topY + 1} L${(xEnd - 22).toFixed(1)} ${topY + 1} L${xEnd} ${topY + 7} L${(xEnd - 28).toFixed(1)} ${baseY} L${(xStart + 14).toFixed(1)} ${baseY} Q${xStart.toFixed(1)} ${baseY} ${xStart.toFixed(1)} ${baseY - 4} Z" fill="${fuseFill}"/>`);
    } else if (spec.isA380) {
      p.push(`<path d="M${xStart.toFixed(1)} ${baseY - 6} Q${(xStart + 6).toFixed(1)} ${topY} ${(xStart + 24).toFixed(1)} ${topY} L${(xEnd - 26).toFixed(1)} ${topY} L${xEnd} ${topY + 10} L${(xEnd - 24).toFixed(1)} ${baseY} L${(xStart + 16).toFixed(1)} ${baseY} Q${xStart.toFixed(1)} ${baseY} ${xStart.toFixed(1)} ${baseY - 6} Z" fill="${fuseFill}"/>`);
    } else {
      const noseX = spec.is787 || spec.isA350 ? xStart + 19 : xStart + 15;
      p.push(`<path d="M${xStart.toFixed(1)} ${baseY - 3.5} Q${(xStart + 4).toFixed(1)} ${topY} ${noseX.toFixed(1)} ${topY} L${(xEnd - 26).toFixed(1)} ${topY} L${xEnd} ${topY + fuseH * 0.46} L${(xEnd - 28).toFixed(1)} ${baseY} L${(xStart + 14).toFixed(1)} ${baseY} Q${xStart.toFixed(1)} ${baseY} ${xStart.toFixed(1)} ${baseY - 3.5} Z" fill="${fuseFill}"/>`);
    }

    // Belly shading stripe
    p.push(`<path d="M${(xStart + 14).toFixed(1)} ${baseY - 3.2} L${(xEnd - 30).toFixed(1)} ${baseY - 3.2} L${(xEnd - 28).toFixed(1)} ${baseY} L${(xStart + 14).toFixed(1)} ${baseY} Z" fill="${fuseShade}" opacity="0.5"/>`);

    // Cockpit visor (A350 signature Zorro mask vs standard)
    const cockY = spec.is747 ? topY - 2.5 : (spec.isA380 ? topY + 9 : topY + 3.2);
    p.push(`<path d="M${(xStart + 7).toFixed(1)} ${cockY} L${(xStart + 16).toFixed(1)} ${cockY} L${(xStart + 14).toFixed(1)} ${cockY + 3.4} L${(xStart + 5).toFixed(1)} ${cockY + 3.4} Z" fill="${spec.isA350 ? '#020617' : winCol}" stroke="${spec.isA350 ? accent : 'none'}" stroke-width="0.6"/>`);

    // Windows or Freighter main-deck cargo doors
    if (spec.isFreighter) {
      const doorX = xStart + bodyLen * 0.28;
      p.push(`<rect x="${doorX.toFixed(1)}" y="${topY + 3}" width="18" height="${(fuseH - 6).toFixed(1)}" rx="1" fill="none" stroke="${accent}" stroke-width="1.3" stroke-dasharray="2,1"/>`);
      if (spec.is747) {
        p.push(`<line x1="${(xStart + 19).toFixed(1)}" y1="${topY + 1}" x2="${(xStart + 19).toFixed(1)}" y2="${baseY - 1}" stroke="${accent}" stroke-width="1.2"/>`);
      }
      p.push(`<text x="${(xStart + bodyLen * 0.56).toFixed(1)}" y="${topY + fuseH * 0.62}" font-size="7" font-weight="800" fill="${accent}" font-family="ui-monospace,monospace">CARGO FREIGHTER</text>`);
    } else {
      const wStart = xStart + 22, wEnd = xEnd - 36;
      const winY1 = spec.isA380 ? topY + 4.5 : topY + fuseH * 0.34;
      p.push(`<line x1="${wStart.toFixed(1)}" y1="${winY1.toFixed(1)}" x2="${wEnd.toFixed(1)}" y2="${winY1.toFixed(1)}" stroke="${winCol}" stroke-width="2" stroke-dasharray="2.1,2.2"/>`);
      if (spec.isA380) {
        p.push(`<line x1="${(wStart - 2).toFixed(1)}" y1="${(topY + 12).toFixed(1)}" x2="${(wEnd + 4).toFixed(1)}" y2="${(topY + 12).toFixed(1)}" stroke="${winCol}" stroke-width="2" stroke-dasharray="2.1,2.2"/>`);
      } else if (spec.is747) {
        p.push(`<line x1="${(xStart + 21).toFixed(1)}" y1="${(topY - 2.3).toFixed(1)}" x2="${(xStart + bodyLen * 0.41).toFixed(1)}" y2="${(topY - 2.3).toFixed(1)}" stroke="${winCol}" stroke-width="1.8" stroke-dasharray="2,2"/>`);
      }
    }

    // Main wing root & engine nacelles
    const wingX = xStart + bodyLen * 0.44;
    p.push(`<path d="M${(wingX - 16).toFixed(1)} ${baseY - 2} L${(wingX + 26).toFixed(1)} ${baseY - 1} L${(wingX + 34).toFixed(1)} ${baseY + 3.5} L${(wingX - 10).toFixed(1)} ${baseY + 3.5} Z" fill="${wingCol}"/>`);
    // Primary engine pod
    const engW = spec.is777 || spec.isA350 ? 18 : 13.5;
    const engH = spec.is777 || spec.isA350 ? 7.8 : 6.2;
    p.push(`<rect x="${(wingX - 9).toFixed(1)}" y="${baseY - 1}" width="${engW}" height="${engH}" rx="3" fill="${fuseShade}" stroke="${isDark ? '#0B121B' : '#FFF'}" stroke-width="0.9"/>`);
    p.push(`<line x1="${(wingX - 6).toFixed(1)}" y1="${baseY + engH * 0.5 - 1}" x2="${(wingX - 9 + engW - 3).toFixed(1)}" y2="${baseY + engH * 0.5 - 1}" stroke="${accent}" stroke-width="1.1"/>`);
    if (spec.isFourEng) {
      p.push(`<rect x="${(wingX + 10).toFixed(1)}" y="${baseY + 0.5}" width="11.5" height="5.5" rx="2.5" fill="${fuseShade}" opacity="0.88"/>`);
    }

    // Landing gear subtle dots
    p.push(`<circle cx="${(xStart + 18).toFixed(1)}" cy="${baseY + 4.5}" r="2.1" fill="${fuseShade}"/>`);
    p.push(`<circle cx="${(wingX + 8).toFixed(1)}" cy="${baseY + 5.5}" r="2.4" fill="${fuseShade}"/>`);
    p.push(`<circle cx="${(wingX + 14).toFixed(1)}" cy="${baseY + 5.5}" r="2.4" fill="${fuseShade}"/>`);

    p.push('</svg>');
    return p.join('');
  }

  function drawAircraftBlueprintCanvas(ctx, ac, x, y, w, h, isDark) {
    const spec = getAircraftProfileSpec(ac);
    ctx.save();
    const scale = Math.min(w / 260, h / 84);
    ctx.translate(x + (w - 260 * scale) / 2, y + (h - 84 * scale) / 2);
    ctx.scale(scale, scale);

    const bodyLen = 105 + spec.scaleX * 118;
    const xEnd = 242, xStart = xEnd - bodyLen, baseY = 54;
    const fuseH = spec.isA380 ? 22 : (spec.isWide ? 16 : 12.5);
    const topY = baseY - fuseH;
    const tailX = xEnd - 30;
    const tailTipY = spec.isA380 ? 6 : (spec.isWide ? 11 : 16);
    const fuseFill = isDark ? '#E2E8F0' : '#1E293B';
    const fuseShade = isDark ? '#94A3B8' : '#475569';
    const accent = spec.isC919 ? '#D93829' : (spec.isFreighter ? '#2CA58D' : (ac.mfg === 'Airbus' ? '#38BDF8' : '#E6B85C'));

    // Scale line
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.28)' : 'rgba(30,41,59,0.22)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 3]);
    ctx.beginPath(); ctx.moveTo(12, baseY + 11); ctx.lineTo(248, baseY + 11); ctx.stroke();
    ctx.setLineDash([]);

    // Tail fin
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.moveTo(tailX - 6, topY + 3); ctx.lineTo(xEnd - 10, tailTipY);
    ctx.lineTo(xEnd - 2, tailTipY + 1); ctx.lineTo(xEnd - 6, topY + 6);
    ctx.closePath(); ctx.fill();

    // Fuselage
    ctx.fillStyle = fuseFill;
    ctx.beginPath();
    ctx.moveTo(xStart, baseY - 4);
    if (spec.is747) {
      const humpEnd = xStart + bodyLen * (spec.isFreighter ? 0.31 : 0.44);
      ctx.quadraticCurveTo(xStart + 7, topY - 3, xStart + 24, topY - 5.5);
      ctx.lineTo(humpEnd, topY - 5.5);
      ctx.lineTo(humpEnd + 16, topY + 1);
    } else {
      ctx.quadraticCurveTo(xStart + 5, topY, xStart + 19, topY);
    }
    ctx.lineTo(xEnd - 26, topY);
    ctx.lineTo(xEnd, topY + fuseH * 0.46);
    ctx.lineTo(xEnd - 28, baseY);
    ctx.lineTo(xStart + 14, baseY);
    ctx.quadraticCurveTo(xStart, baseY, xStart, baseY - 4);
    ctx.closePath(); ctx.fill();

    // Wing + engine pod
    const wingX = xStart + bodyLen * 0.44;
    ctx.fillStyle = fuseShade;
    ctx.fillRect(wingX - 9, baseY - 1, spec.is777 || spec.isA350 ? 18 : 13.5, spec.is777 || spec.isA350 ? 7.5 : 6);
    if (spec.isFourEng) ctx.fillRect(wingX + 10, baseY + 0.5, 11.5, 5.5);

    ctx.restore();
  }

  root.FinHubAviationAssets = {
    AIRLINE_BRANDS,
    getAirlineBrand,
    renderAirlineLogoSvg,
    drawAirlineLogoCanvas,
    renderAircraftBlueprintSvg,
    drawAircraftBlueprintCanvas,
    getAircraftProfileSpec
  };
})(typeof window !== 'undefined' ? window : globalThis);
