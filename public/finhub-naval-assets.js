/* FinHub Naval Fleet Assets Registry — USN & PLAN Capital Fleet Specifications & Blueprint Silhouettes
 * Authoritative technical data dictionary (as of Dec 2026) + 6 architectural blueprint SVG side-profiles.
 * Zero external requests, zero CORS blanking: renders identically to inline SVG (DOM) and Canvas 2D (PNG/Video).
 */
(function (root) {
  'use strict';

  // Normalized 220 x 56 blueprint side-profile geometry for 6 naval vessel classes
  // Each shape entry: { kind: 'poly'|'rect'|'line', pts/x/y/w/h, role: 'hull'|'deck'|'island'|'detail'|'mast' }
  const SILHOUETTES = {
    'ford-class': {
      name: '福特级核动力航母',
      shapes: [
        // Hull (flared bow left, transom stern right)
        { kind: 'poly', role: 'hull', pts: [[18, 35], [202, 35], [198, 46], [30, 46], [23, 41]] },
        // Waterline shadow stripe
        { kind: 'rect', role: 'waterline', x: 28, y: 44, w: 171, h: 3 },
        // Flight deck overhang
        { kind: 'poly', role: 'deck', pts: [[10, 32], [208, 32], [206, 35.5], [14, 35.5]] },
        // Far-aft compact angular Ford island
        { kind: 'poly', role: 'island', pts: [[154, 32], [157, 17], [174, 17], [177, 23], [178, 32]] },
        // Bridge windows & SPY-3/DBR phased array panels
        { kind: 'rect', role: 'detail', x: 158, y: 20, w: 12, h: 2.5 },
        { kind: 'rect', role: 'detail', x: 162, y: 24, w: 8, h: 4 },
        // Top integrated mast & radar dome
        { kind: 'poly', role: 'mast', pts: [[163, 17], [166, 6], [169, 17]] },
        { kind: 'line', role: 'mast', x1: 166, y1: 6, x2: 166, y2: 2 },
        { kind: 'line', role: 'mast', x1: 161, y1: 11, x2: 171, y2: 11 },
        // Aircraft silhouettes on deck (F-35C / E-2D cues)
        { kind: 'poly', role: 'detail', pts: [[48, 32], [54, 29], [60, 32]] },
        { kind: 'poly', role: 'detail', pts: [[82, 32], [88, 29], [94, 32]] },
        { kind: 'poly', role: 'detail', pts: [[114, 32], [120, 29], [126, 32]] },
        // Hull lift / hangar door detail
        { kind: 'rect', role: 'detail', x: 64, y: 37, w: 16, h: 5 },
        { kind: 'rect', role: 'detail', x: 118, y: 37, w: 16, h: 5 }
      ]
    },
    'nimitz-class': {
      name: '尼米兹级核动力航母',
      shapes: [
        { kind: 'poly', role: 'hull', pts: [[16, 35], [202, 35], [198, 46], [28, 46], [21, 41]] },
        { kind: 'rect', role: 'waterline', x: 26, y: 44, w: 173, h: 3 },
        { kind: 'poly', role: 'deck', pts: [[10, 32], [208, 32], [206, 35.5], [14, 35.5]] },
        // Classic mid-aft Nimitz island (broader than Ford, slightly further forward)
        { kind: 'poly', role: 'island', pts: [[126, 32], [128, 15], [146, 15], [150, 21], [153, 32]] },
        { kind: 'rect', role: 'detail', x: 130, y: 18, w: 13, h: 2.5 },
        // Dual classic masts (forward main mast + aft SPS-49 radar mast)
        { kind: 'line', role: 'mast', x1: 135, y1: 15, x2: 135, y2: 3 },
        { kind: 'line', role: 'mast', x1: 129, y1: 8, x2: 141, y2: 8 },
        { kind: 'line', role: 'mast', x1: 146, y1: 18, x2: 146, y2: 7 },
        { kind: 'rect', role: 'mast', x: 143, y: 9, w: 6, h: 3.5 },
        // Deck aircraft & hangar bays
        { kind: 'poly', role: 'detail', pts: [[42, 32], [48, 29], [54, 32]] },
        { kind: 'poly', role: 'detail', pts: [[76, 32], [82, 29], [88, 32]] },
        { kind: 'rect', role: 'detail', x: 58, y: 37, w: 15, h: 5 },
        { kind: 'rect', role: 'detail', x: 100, y: 37, w: 15, h: 5 },
        { kind: 'rect', role: 'detail', x: 162, y: 37, w: 14, h: 5 }
      ]
    },
    'lha-lhd-us': {
      name: '美军两栖攻击舰 (美国级/黄蜂级)',
      shapes: [
        // High-freeboard boxy amphib hull
        { kind: 'poly', role: 'hull', pts: [[24, 32], [198, 32], [196, 46], [32, 46], [26, 40]] },
        { kind: 'rect', role: 'waterline', x: 30, y: 44, w: 167, h: 3 },
        // Straight flight deck
        { kind: 'rect', role: 'deck', x: 22, y: 29.5, w: 178, h: 3 },
        // Long wide island with twin exhaust funnels & masts
        { kind: 'poly', role: 'island', pts: [[92, 29.5], [95, 15], [148, 15], [152, 20], [154, 29.5]] },
        { kind: 'rect', role: 'island', x: 108, y: 11, w: 8, h: 4.5 },
        { kind: 'rect', role: 'island', x: 132, y: 11, w: 8, h: 4.5 },
        { kind: 'line', role: 'mast', x1: 101, y1: 15, x2: 101, y2: 3 },
        { kind: 'line', role: 'mast', x1: 96, y1: 8, x2: 106, y2: 8 },
        { kind: 'line', role: 'mast', x1: 143, y1: 15, x2: 143, y2: 5 },
        { kind: 'rect', role: 'detail', x: 97, y: 18, w: 14, h: 2.5 },
        // Stern well-deck gate & side boat bays
        { kind: 'rect', role: 'detail', x: 184, y: 36, w: 11, h: 7 },
        { kind: 'rect', role: 'detail', x: 64, y: 35, w: 18, h: 5 },
        // MV-22 / F-35B silhouettes
        { kind: 'poly', role: 'detail', pts: [[44, 29.5], [50, 26], [56, 29.5]] },
        { kind: 'poly', role: 'detail', pts: [[164, 29.5], [170, 26], [176, 29.5]] }
      ]
    },
    'type-003-fujian': {
      name: '003型电磁弹射平直甲板航母 (福建舰)',
      shapes: [
        // Sleek modern flared bow + deep hull
        { kind: 'poly', role: 'hull', pts: [[18, 35], [202, 35], [198, 46], [30, 46], [22, 40]] },
        { kind: 'rect', role: 'waterline', x: 28, y: 44, w: 171, h: 3 },
        // Flat catapult flight deck
        { kind: 'poly', role: 'deck', pts: [[11, 32], [208, 32], [206, 35.5], [14, 35.5]] },
        // Compact stealth integrated island (sloped sides, single integrated RF mast)
        { kind: 'poly', role: 'island', pts: [[134, 32], [138, 16], [156, 16], [161, 22], [163, 32]] },
        // Integrated stealth pyramid mast
        { kind: 'poly', role: 'mast', pts: [[142, 16], [146, 5], [151, 16]] },
        { kind: 'line', role: 'mast', x1: 146, y1: 5, x2: 146, y2: 2 },
        // Large dual-band AESA radar panels on island
        { kind: 'rect', role: 'detail', x: 139, y: 19, w: 7, h: 4 },
        { kind: 'rect', role: 'detail', x: 148, y: 19, w: 7, h: 4 },
        // J-35 / KJ-600 silhouettes + deck elevators
        { kind: 'poly', role: 'detail', pts: [[44, 32], [51, 29], [57, 32]] },
        { kind: 'poly', role: 'detail', pts: [[86, 32], [93, 29], [99, 32]] },
        { kind: 'rect', role: 'detail', x: 68, y: 37, w: 16, h: 5 },
        { kind: 'rect', role: 'detail', x: 168, y: 37, w: 14, h: 5 }
      ]
    },
    'type-001-002-skijump': {
      name: '001/002型滑跃起飞航母 (辽宁舰/山东舰)',
      shapes: [
        // Hull with signature raised ski-jump bow ramp on left
        { kind: 'poly', role: 'hull', pts: [[14, 28], [46, 35], [202, 35], [198, 46], [28, 46], [18, 37]] },
        { kind: 'rect', role: 'waterline', x: 26, y: 44, w: 173, h: 3 },
        // Flight deck sweeping upward into 12-14 deg ski-jump
        { kind: 'poly', role: 'deck', pts: [[12, 26], [30, 30.5], [48, 32], [207, 32], [206, 35.5], [46, 35.5], [14, 29]] },
        // Mid-aft conventional island with funnel + sloped radar bridge
        { kind: 'poly', role: 'island', pts: [[116, 32], [120, 14], [144, 14], [149, 20], [151, 32]] },
        // Tall primary mast & Type 346 AESA panels
        { kind: 'poly', role: 'mast', pts: [[126, 14], [129, 4], [133, 14]] },
        { kind: 'line', role: 'mast', x1: 129, y1: 4, x2: 129, y2: 1.5 },
        { kind: 'line', role: 'mast', x1: 124, y1: 9, x2: 135, y2: 9 },
        { kind: 'rect', role: 'detail', x: 121, y: 18, w: 8, h: 4 },
        { kind: 'rect', role: 'detail', x: 136, y: 17, w: 7, h: 5 },
        // J-15 deck cue
        { kind: 'poly', role: 'detail', pts: [[64, 32], [71, 29], [78, 32]] },
        { kind: 'rect', role: 'detail', x: 84, y: 37, w: 15, h: 5 },
        { kind: 'rect', role: 'detail', x: 158, y: 37, w: 14, h: 5 }
      ]
    },
    'type-076-075-lhd': {
      name: '076/075型两栖攻击舰 (四川舰/075编队)',
      shapes: [
        // Straight high-freeboard hull
        { kind: 'poly', role: 'hull', pts: [[22, 32], [198, 32], [196, 46], [30, 46], [24, 39]] },
        { kind: 'rect', role: 'waterline', x: 28, y: 44, w: 169, h: 3 },
        // Full-length straight flight deck
        { kind: 'rect', role: 'deck', x: 20, y: 29.5, w: 180, h: 3 },
        // Iconic 076 twin-island superstructure (forward navigation island + aft aviation/exhaust island)
        { kind: 'poly', role: 'island', pts: [[84, 29.5], [87, 16], [104, 16], [107, 29.5]] },
        { kind: 'poly', role: 'island', pts: [[126, 29.5], [129, 15], [150, 15], [154, 29.5]] },
        { kind: 'poly', role: 'mast', pts: [[92, 16], [95, 6], [98, 16]] },
        { kind: 'poly', role: 'mast', pts: [[136, 15], [139, 5], [142, 15]] },
        { kind: 'rect', role: 'detail', x: 88, y: 19, w: 10, h: 2.5 },
        { kind: 'rect', role: 'detail', x: 131, y: 19, w: 12, h: 2.5 },
        // UAV / Helicopter silhouettes & stern well deck
        { kind: 'poly', role: 'detail', pts: [[44, 29.5], [52, 26.5], [58, 29.5]] },
        { kind: 'rect', role: 'detail', x: 182, y: 36, w: 12, h: 7 },
        { kind: 'rect', role: 'detail', x: 64, y: 35, w: 16, h: 5 }
      ]
    }
  };

  function resolvePalette(isDark, faction) {
    if (isDark) {
      if (faction === 'PLAN') {
        return {
          hullFill: 'rgba(249,115,22,0.22)',
          hullStroke: '#FB923C',
          deckFill: 'rgba(253,186,116,0.42)',
          islandFill: 'rgba(249,115,22,0.34)',
          detail: 'rgba(254,215,170,0.68)',
          mast: '#FDBA74',
          waterline: 'rgba(239,68,68,0.48)'
        };
      }
      return {
        hullFill: 'rgba(56,189,248,0.20)',
        hullStroke: '#38BDF8',
        deckFill: 'rgba(125,211,252,0.42)',
        islandFill: 'rgba(56,189,248,0.34)',
        detail: 'rgba(224,242,254,0.68)',
        mast: '#7DD3FC',
        waterline: 'rgba(56,189,248,0.48)'
      };
    }
    if (faction === 'PLAN') {
      return {
        hullFill: '#CBD5E1',
        hullStroke: '#334155',
        deckFill: '#64748B',
        islandFill: '#94A3B8',
        detail: '#475569',
        mast: '#334155',
        waterline: '#991B1B'
      };
    }
    return {
      hullFill: '#CBD5E1',
      hullStroke: '#1E3A5F',
      deckFill: '#475569',
      islandFill: '#94A3B8',
      detail: '#334155',
      mast: '#1E3A5F',
      waterline: '#1D4ED8'
    };
  }

  function renderSilhouetteSvg(key, opts) {
    const o = opts || {};
    const spec = SILHOUETTES[key] || SILHOUETTES['nimitz-class'];
    const p = resolvePalette(Boolean(o.isDark), o.faction || 'USN');
    const w = o.width || 118;
    const h = o.height || 32;
    const elems = spec.shapes.map((s) => {
      if (s.kind === 'poly') {
        const ptsStr = s.pts.map((pt) => `${pt[0]},${pt[1]}`).join(' ');
        const fill = s.role === 'deck' ? p.deckFill
          : s.role === 'island' ? p.islandFill
          : s.role === 'mast' ? p.mast
          : s.role === 'detail' ? p.detail
          : p.hullFill;
        const stroke = (s.role === 'hull' || s.role === 'island') ? p.hullStroke : 'none';
        return `<polygon points="${ptsStr}" fill="${fill}" stroke="${stroke}" stroke-width="${stroke === 'none' ? 0 : 1.15}" stroke-linejoin="round" />`;
      }
      if (s.kind === 'rect') {
        const fill = s.role === 'waterline' ? p.waterline
          : s.role === 'deck' ? p.deckFill
          : s.role === 'island' ? p.islandFill
          : s.role === 'mast' ? p.mast
          : p.detail;
        return `<rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" fill="${fill}" rx="0.6" />`;
      }
      if (s.kind === 'line') {
        return `<line x1="${s.x1}" y1="${s.y1}" x2="${s.x2}" y2="${s.y2}" stroke="${p.mast}" stroke-width="1.35" stroke-linecap="round" />`;
      }
      return '';
    }).join('');
    return `<svg viewBox="0 0 220 52" width="${w}" height="${h}" aria-label="${spec.name}" style="display:block;flex-shrink:0;">${elems}</svg>`;
  }

  function drawSilhouetteCanvas(ctx, key, x, y, w, h, opts) {
    const o = opts || {};
    const spec = SILHOUETTES[key] || SILHOUETTES['nimitz-class'];
    const p = resolvePalette(Boolean(o.isDark), o.faction || 'USN');
    const sx = w / 220;
    const sy = h / 52;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(sx, sy);
    for (let i = 0; i < spec.shapes.length; i++) {
      const s = spec.shapes[i];
      if (s.kind === 'poly') {
        ctx.beginPath();
        ctx.moveTo(s.pts[0][0], s.pts[0][1]);
        for (let k = 1; k < s.pts.length; k++) ctx.lineTo(s.pts[k][0], s.pts[k][1]);
        ctx.closePath();
        ctx.fillStyle = s.role === 'deck' ? p.deckFill
          : s.role === 'island' ? p.islandFill
          : s.role === 'mast' ? p.mast
          : s.role === 'detail' ? p.detail
          : p.hullFill;
        ctx.fill();
        if (s.role === 'hull' || s.role === 'island') {
          ctx.strokeStyle = p.hullStroke;
          ctx.lineWidth = 1.2;
          ctx.lineJoin = 'round';
          ctx.stroke();
        }
      } else if (s.kind === 'rect') {
        ctx.fillStyle = s.role === 'waterline' ? p.waterline
          : s.role === 'deck' ? p.deckFill
          : s.role === 'island' ? p.islandFill
          : s.role === 'mast' ? p.mast
          : p.detail;
        ctx.fillRect(s.x, s.y, s.w, s.h);
      } else if (s.kind === 'line') {
        ctx.beginPath();
        ctx.moveTo(s.x1, s.y1);
        ctx.lineTo(s.x2, s.y2);
        ctx.strokeStyle = p.mast;
        ctx.lineWidth = 1.4;
        ctx.lineCap = 'round';
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // ==================== Authoritative USN Technical Specs (as of Dec 2026) ====================
  const USN_SPECS = {
    'CVN-78': {
      hull: 'CVN-78',
      faction: 'USN',
      name: '杰拉尔德·福特号',
      shortName: '福特号',
      nameEn: 'USS Gerald R. Ford',
      shipClass: '福特级首舰 · 核动力航母',
      silhouette: 'ford-class',
      displacement: '10.0万吨',
      dimensions: '337m × 78m',
      speed: '30+节',
      commissioned: '2017年',
      cost: '约 $133亿',
      propulsion: '2×A1B核反应堆 · 4×电磁弹射(EMALS)',
      propulsionShort: '核动力 · EMALS弹射',
      airWing: '75+架 (F-35C/F/A-18E/F)',
      defaultFleetLabel: '第2/第6舰队',
      defaultTheaterNote: '大西洋/东地中海常态化战备机动'
    },
    'CVN-73': {
      hull: 'CVN-73',
      faction: 'USN',
      name: '乔治·华盛顿号',
      shortName: '华盛顿号',
      nameEn: 'USS George Washington',
      shipClass: '尼米兹级 · 核动力航母',
      silhouette: 'nimitz-class',
      displacement: '9.7万吨',
      dimensions: '332.8m × 76.8m',
      speed: '30+节',
      commissioned: '1992年',
      cost: '约 $45亿 (历史口径)',
      costShort: '约 $45亿',
      propulsion: '2×A4W核反应堆 · 4×蒸汽弹射',
      propulsionShort: '核动力 · 蒸汽弹射',
      airWing: '70+架 (F-35C/F/A-18E/F)',
      defaultFleetLabel: '第7舰队 · 日本横须贺',
      defaultTheaterNote: '西太平洋 / 东海-菲律宾海前沿巡航'
    },
    'CVN-75': {
      hull: 'CVN-75',
      faction: 'USN',
      name: '哈里·杜鲁门号',
      shortName: '杜鲁门号',
      nameEn: 'USS Harry S. Truman',
      shipClass: '尼米兹级 · 核动力航母',
      silhouette: 'nimitz-class',
      displacement: '9.7万吨',
      dimensions: '332.8m × 76.8m',
      speed: '30+节',
      commissioned: '1998年',
      cost: '约 $45亿',
      costShort: '约 $45亿',
      propulsion: '2×A4W核反应堆 · 4×蒸汽弹射',
      propulsionShort: '核动力 · 蒸汽弹射',
      airWing: '70+架 (F/A-18E/F 联队)',
      defaultFleetLabel: '第5/第6舰队',
      defaultTheaterNote: '东地中海 / 红海应急机动部署'
    },
    'CVN-72': {
      hull: 'CVN-72',
      faction: 'USN',
      name: '亚伯拉罕·林肯号',
      shortName: '林肯号',
      nameEn: 'USS Abraham Lincoln',
      shipClass: '尼米兹级 · 核动力航母',
      silhouette: 'nimitz-class',
      displacement: '9.7万吨',
      dimensions: '332.8m × 76.8m',
      speed: '30+节',
      commissioned: '1989年',
      cost: '约 $45亿',
      costShort: '约 $45亿',
      propulsion: '2×A4W核反应堆 · 4×蒸汽弹射',
      propulsionShort: '核动力 · 蒸汽弹射',
      airWing: '70+架 (F-35C/F/A-18E/F)',
      defaultFleetLabel: '第5/第7舰队',
      defaultTheaterNote: '阿拉伯海 / 印太前沿巡航与演训'
    },
    'CVN-70': {
      hull: 'CVN-70',
      faction: 'USN',
      name: '卡尔·文森号',
      shortName: '文森号',
      nameEn: 'USS Carl Vinson',
      shipClass: '尼米兹级 · 核动力航母',
      silhouette: 'nimitz-class',
      displacement: '9.7万吨',
      dimensions: '332.8m × 76.8m',
      speed: '30+节',
      commissioned: '1982年',
      cost: '约 $45亿',
      costShort: '约 $45亿',
      propulsion: '2×A4W核反应堆 · 4×蒸汽弹射',
      propulsionShort: '核动力 · 蒸汽弹射',
      airWing: '70+架 (F-35C/CMV-22B)',
      defaultFleetLabel: '第7舰队',
      defaultTheaterNote: '南海 / 菲律宾海印太巡航'
    },
    'CVN-71': {
      hull: 'CVN-71',
      faction: 'USN',
      name: '西奥多·罗斯福号',
      shortName: '罗斯福号',
      nameEn: 'USS Theodore Roosevelt',
      shipClass: '尼米兹级 · 核动力航母',
      silhouette: 'nimitz-class',
      displacement: '9.7万吨',
      dimensions: '332.8m × 76.8m',
      speed: '30+节',
      commissioned: '1986年',
      cost: '约 $45亿',
      costShort: '约 $45亿',
      propulsion: '2×A4W核反应堆 · 4×蒸汽弹射',
      propulsionShort: '核动力 · 蒸汽弹射',
      airWing: '70+架',
      defaultFleetLabel: '第3舰队',
      defaultTheaterNote: '东太平洋 / 美西轮换战备训练'
    },
    'CVN-68': {
      hull: 'CVN-68',
      faction: 'USN',
      name: '尼米兹号',
      shortName: '尼米兹号',
      nameEn: 'USS Nimitz',
      shipClass: '尼米兹级首舰 · 核动力航母',
      silhouette: 'nimitz-class',
      displacement: '9.7万吨',
      dimensions: '332.8m × 76.8m',
      speed: '30+节',
      commissioned: '1975年 (延寿至2027.03)',
      cost: '约 $45亿',
      costShort: '约 $45亿',
      propulsion: '2×A4W核反应堆 · 4×蒸汽弹射',
      propulsionShort: '核动力 · 蒸汽弹射',
      airWing: '70+架',
      defaultFleetLabel: '第3舰队',
      defaultTheaterNote: '美西母港 / 太平洋机动战备'
    },
    'CVN-69': {
      hull: 'CVN-69',
      faction: 'USN',
      name: '艾森豪威尔号',
      shortName: '艾森豪威尔号',
      nameEn: 'USS Dwight D. Eisenhower',
      shipClass: '尼米兹级 · 核动力航母',
      silhouette: 'nimitz-class',
      displacement: '9.7万吨',
      dimensions: '332.8m × 76.8m',
      speed: '30+节',
      commissioned: '1977年',
      cost: '约 $45亿',
      costShort: '约 $45亿',
      propulsion: '2×A4W核反应堆 · 4×蒸汽弹射',
      propulsionShort: '核动力 · 蒸汽弹射',
      airWing: '70+架',
      defaultFleetLabel: '第2舰队',
      defaultTheaterNote: '美东诺福克母港整修 / 大西洋战备'
    },
    'LHA-6': {
      hull: 'LHA-6',
      faction: 'USN',
      name: '美利坚号',
      shortName: '美利坚号',
      nameEn: 'USS America',
      shipClass: '美国级两栖攻击舰首舰',
      silhouette: 'lha-lhd-us',
      displacement: '4.57万吨',
      dimensions: '257m × 32m',
      speed: '20+节',
      commissioned: '2014年',
      cost: '约 $34亿',
      costShort: '约 $34亿',
      propulsion: '燃气轮机混动 · 航空强化甲板',
      propulsionShort: '燃气轮机混动 · 航空甲板',
      airWing: 'F-35B / MV-22B 编队',
      defaultFleetLabel: '第7舰队 · 日本佐世保',
      defaultTheaterNote: '东海 / 西太两栖戒备群 (ARG) 旗舰'
    },
    'LHD-1': {
      hull: 'LHD-1',
      faction: 'USN',
      name: '黄蜂号',
      shortName: '黄蜂号',
      nameEn: 'USS Wasp',
      shipClass: '黄蜂级两栖攻击舰首舰',
      silhouette: 'lha-lhd-us',
      displacement: '4.12万吨',
      dimensions: '257m × 31.8m',
      speed: '22节',
      commissioned: '1989年',
      cost: '约 $22.8亿',
      costShort: '约 $22.8亿',
      propulsion: '蒸汽轮机 · 坞舱+垂直起降甲板',
      propulsionShort: '蒸汽轮机 · 坞舱+VTOL',
      airWing: 'F-35B / 直升机 / LCAC',
      defaultFleetLabel: '第2/第6舰队',
      defaultTheaterNote: '地中海 / 大西洋两栖战备巡逻'
    }
  };

  // ==================== Authoritative PLAN Technical Specs (as of Dec 2026) ====================
  const PLAN_FLEET = [
    {
      hull: 'CV-18',
      faction: 'PLAN',
      name: '福建舰',
      shortName: '福建舰',
      nameEn: 'CNS Fujian',
      shipClass: '003型平直甲板电磁弹射航母',
      silhouette: 'type-003-fujian',
      displacement: '8万余吨',
      dimensions: '约 316m × 76m',
      speed: '30+节',
      commissioned: '2025年11月',
      cost: '国产自主 · 未公开',
      costShort: '国产自主',
      propulsion: '常规动力综合电力 · 3×电磁弹射',
      propulsionShort: '综合电力 · 3×电磁弹射',
      airWing: '50–60+架 (歼-35/歼-15T/空警-600)',
      fleetLabel: '人民海军主力航母体系',
      region: '东海 / 西太远海体系化战备训练',
      status: '已入列服役 · 远海体系化战备训练',
      statusBadge: '已入列服役 · 远海战备',
      statusLevel: 'deployed',
      posterFeatured: true
    },
    {
      hull: 'CV-17',
      faction: 'PLAN',
      name: '山东舰',
      shortName: '山东舰',
      nameEn: 'CNS Shandong',
      shipClass: '002型常规动力滑跃航母',
      silhouette: 'type-001-002-skijump',
      displacement: '约 6.5–7.0万吨',
      dimensions: '约 305m × 75m',
      speed: '30–31节',
      commissioned: '2019年12月',
      cost: '国产自主 · 未公开',
      costShort: '国产自主',
      propulsion: '常规蒸汽轮机 · 滑跃起飞',
      propulsionShort: '蒸汽轮机 · 滑跃起飞',
      airWing: '40+架 (歼-15系列/直-18)',
      fleetLabel: '南部战区海军',
      region: '南海与西太常态化巡航',
      status: '南部战区 · 南海与西太常态化巡航',
      statusBadge: '南部战区 · 常态化巡航',
      statusLevel: 'deployed',
      posterFeatured: true
    },
    {
      hull: 'CV-16',
      faction: 'PLAN',
      name: '辽宁舰',
      shortName: '辽宁舰',
      nameEn: 'CNS Liaoning',
      shipClass: '001型常规动力滑跃航母',
      silhouette: 'type-001-002-skijump',
      displacement: '约 6.0万吨',
      dimensions: '约 304.5m × 75m',
      speed: '29–30节',
      commissioned: '2012年09月 (2024升级)',
      cost: '改建升级 · 未公开',
      costShort: '改建升级',
      propulsion: '常规蒸汽轮机 · 滑跃起飞',
      propulsionShort: '蒸汽轮机 · 滑跃起飞',
      airWing: '36–40架 (歼-15系列)',
      fleetLabel: '北部战区海军',
      region: '黄海 / 跨海区远海实战化演训',
      status: '北部战区 · 跨海区远海实战化演训',
      statusBadge: '北部战区 · 跨海区演训',
      statusLevel: 'deployed',
      posterFeatured: true
    },
    {
      hull: 'LHD-51',
      faction: 'PLAN',
      name: '四川舰',
      shortName: '四川舰',
      nameEn: 'CNS Sichuan',
      shipClass: '076型电磁弹射两栖攻击舰首舰',
      silhouette: 'type-076-075-lhd',
      displacement: '4万余吨 (外媒估约5万吨)',
      displacementShort: '4万余吨 (估~5万)',
      dimensions: '约 260m级',
      speed: '25+节 (估)',
      commissioned: '2024.12下水 · 海试推进中',
      commissionedShort: '2024.12下水 · 海试',
      cost: '国产自主 · 未公开',
      costShort: '国产自主',
      propulsion: '综合电力 · 电磁弹射与阻拦装置',
      propulsionShort: '综合电力 · 电磁弹射',
      airWing: '隐身无人机/直升机/两栖编队',
      fleetLabel: '076型新型两栖编队',
      region: '海试与舰载无人机起降验证',
      status: '2024.12下水 · 海试与无人机验证',
      statusBadge: '海试推进 · 电磁弹射',
      statusLevel: 'underway',
      posterFeatured: true
    },
    {
      hull: 'LHD-31',
      faction: 'PLAN',
      name: '海南舰',
      shortName: '海南舰',
      nameEn: 'CNS Hainan',
      shipClass: '075型两栖攻击舰首舰',
      silhouette: 'type-076-075-lhd',
      displacement: '约 3.6–4.0万吨',
      dimensions: '约 232–237m',
      speed: '22–23节',
      commissioned: '2021年04月',
      cost: '国产自主 · 未公开',
      costShort: '国产自主',
      propulsion: '柴油机 · 直通甲板+坞舱',
      propulsionShort: '柴油机 · 直通甲板+坞舱',
      airWing: '28–30架直升机 + 726型气垫艇',
      fleetLabel: '南部战区海军',
      region: '南海战区常态化两栖战备',
      status: '南海战区常态化两栖战备',
      statusBadge: '南部战区 · 两栖战备',
      statusLevel: 'deployed',
      posterFeatured: false
    },
    {
      hull: 'LHD-32',
      faction: 'PLAN',
      name: '广西舰',
      shortName: '广西舰',
      nameEn: 'CNS Guangxi',
      shipClass: '075型两栖攻击舰',
      silhouette: 'type-076-075-lhd',
      displacement: '约 3.6–4.0万吨',
      dimensions: '约 232–237m',
      speed: '22–23节',
      commissioned: '2021年12月',
      cost: '国产自主 · 未公开',
      costShort: '国产自主',
      propulsion: '柴油机 · 直通甲板+坞舱',
      propulsionShort: '柴油机 · 直通甲板+坞舱',
      airWing: '28–30架直升机 + 726型气垫艇',
      fleetLabel: '东部战区海军',
      region: '东海战区常态化两栖战备',
      status: '东海战区常态化两栖战备',
      statusBadge: '东部战区 · 两栖战备',
      statusLevel: 'deployed',
      posterFeatured: false
    },
    {
      hull: 'LHD-33',
      faction: 'PLAN',
      name: '安徽舰',
      shortName: '安徽舰',
      nameEn: 'CNS Anhui',
      shipClass: '075型两栖攻击舰',
      silhouette: 'type-076-075-lhd',
      displacement: '约 3.6–4.0万吨',
      dimensions: '约 232–237m',
      speed: '22–23节',
      commissioned: '2022年11月',
      cost: '国产自主 · 未公开',
      costShort: '国产自主',
      propulsion: '柴油机 · 直通甲板+坞舱',
      propulsionShort: '柴油机 · 直通甲板+坞舱',
      airWing: '28–30架直升机 + 726型气垫艇',
      fleetLabel: '东部战区海军',
      region: '东海 / 台海周边立体登陆演训',
      status: '东海战区常态化两栖战备',
      statusBadge: '东部战区 · 两栖战备',
      statusLevel: 'deployed',
      posterFeatured: false
    },
    {
      hull: 'LHD-34',
      faction: 'PLAN',
      name: '湖北舰',
      shortName: '湖北舰',
      nameEn: 'CNS Hubei',
      shipClass: '075型两栖攻击舰',
      silhouette: 'type-076-075-lhd',
      displacement: '约 3.6–4.0万吨',
      dimensions: '约 232–237m',
      speed: '22–23节',
      commissioned: '2025年入列',
      cost: '国产自主 · 未公开',
      costShort: '国产自主',
      propulsion: '柴油机 · 直通甲板+坞舱',
      propulsionShort: '柴油机 · 直通甲板+坞舱',
      airWing: '28–30架直升机 + 726型气垫艇',
      fleetLabel: '南部战区海军',
      region: '南海战区远海两栖编队战备',
      status: '南海战区常态化两栖战备',
      statusBadge: '南部战区 · 两栖战备',
      statusLevel: 'deployed',
      posterFeatured: false
    }
  ];

  const USN_POSTER_HULLS = ['CVN-78', 'CVN-73', 'CVN-75', 'CVN-72', 'LHA-6', 'LHD-1'];
  const PLAN_POSTER_HULLS = ['CV-18', 'CV-17', 'CV-16', 'LHD-51'];

  // Merge live OSINT theater status with authoritative static technical specs
  function mergeUsnWithOsint(osintList) {
    const byHull = {};
    (osintList || []).forEach((s) => {
      if (s && s.hull) byHull[s.hull] = s;
    });
    const order = ['CVN-78', 'CVN-73', 'CVN-75', 'CVN-72', 'CVN-70', 'CVN-71', 'CVN-68', 'CVN-69', 'LHA-6', 'LHD-1'];
    return order.map((hull) => {
      const spec = USN_SPECS[hull];
      const live = byHull[hull] || {};
      const statusLevel = live.statusLevel || 'deployed';
      const statusBadge = live.status || (statusLevel === 'deployed' ? '海外前沿部署' : statusLevel === 'underway' ? '战备演训待命' : '母港整修待命');
      const fleetCode = live.fleet || '';
      const fleetLabel = fleetCode ? `美海军第${fleetCode.replace(/[^\d]/g, '') || fleetCode}舰队` : spec.defaultFleetLabel;
      return Object.assign({}, spec, {
        fleet: fleetCode,
        fleetLabel,
        region: live.region || spec.defaultTheaterNote,
        homeport: live.homeport || '',
        status: statusBadge,
        statusBadge,
        statusLevel,
        osintMentions14d: Number(live.osintMentions14d ?? live.osintHits ?? 0),
        osintHits: Number(live.osintMentions14d ?? live.osintHits ?? 0),
        latestIntel: live.latestIntel || null,
        latestHeadline: (live.latestIntel && live.latestIntel.title) || live.latestHeadline || '',
        latestUrl: (live.latestIntel && live.latestIntel.url) || live.latestUrl || '',
        lat: live.lat,
        lon: live.lon
      });
    });
  }

  function getPosterShips(osintList) {
    const mergedUsn = mergeUsnWithOsint(osintList);
    const usnByHull = {};
    mergedUsn.forEach((s) => { usnByHull[s.hull] = s; });
    const usn6 = USN_POSTER_HULLS.map((h) => usnByHull[h]).filter(Boolean);
    const plan4 = PLAN_POSTER_HULLS.map((h) => PLAN_FLEET.find((s) => s.hull === h)).filter(Boolean);
    return { usn: usn6, plan: plan4, usnAll: mergedUsn, planAll: PLAN_FLEET.slice() };
  }

  const api = {
    SILHOUETTES,
    USN_SPECS,
    PLAN_FLEET,
    USN_POSTER_HULLS,
    PLAN_POSTER_HULLS,
    renderSilhouetteSvg,
    drawSilhouetteCanvas,
    mergeUsnWithOsint,
    getPosterShips
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FinHubNavalAssets = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
