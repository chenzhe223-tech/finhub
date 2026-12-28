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
      defaultFleetCode: '2nd',
      defaultStatusLevel: 'underway',
      defaultStatus: '战备演训 / 机动待命',
      defaultHomeport: '美国诺福克',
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
      defaultFleetCode: '7th',
      defaultStatusLevel: 'deployed',
      defaultStatus: '前沿战备巡航',
      defaultHomeport: '日本横须贺',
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
      defaultFleetCode: '6th',
      defaultStatusLevel: 'deployed',
      defaultStatus: '海外战区部署',
      defaultHomeport: '美国诺福克',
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
      defaultFleetCode: '5th',
      defaultStatusLevel: 'deployed',
      defaultStatus: '海外战区部署',
      defaultHomeport: '美国圣迭戈',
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
      defaultFleetCode: '7th',
      defaultStatusLevel: 'deployed',
      defaultStatus: '印太前沿巡航',
      defaultHomeport: '美国圣迭戈',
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
      defaultFleetCode: '3rd',
      defaultStatusLevel: 'underway',
      defaultStatus: '轮换休整 / 战备训练',
      defaultHomeport: '美国圣迭戈',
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
      defaultFleetCode: '3rd',
      defaultStatusLevel: 'inport',
      defaultStatus: '母港休整 / 延寿评估',
      defaultHomeport: '美国布雷默顿',
      defaultTheaterNote: '美西布雷默顿母港休整 / 延寿期评估'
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
      defaultFleetCode: '2nd',
      defaultStatusLevel: 'maintenance',
      defaultStatus: '船厂周期维护 (PIA)',
      defaultHomeport: '美国诺福克',
      defaultTheaterNote: '诺福克海军船厂周期性增量维护'
    },
    'CVN-74': {
      hull: 'CVN-74',
      faction: 'USN',
      name: '约翰·斯坦尼斯号',
      shortName: '斯坦尼斯号',
      nameEn: 'USS John C. Stennis',
      shipClass: '尼米兹级 · 核动力航母',
      silhouette: 'nimitz-class',
      displacement: '9.7万吨',
      dimensions: '332.8m × 76.8m',
      speed: '30+节',
      commissioned: '1995年',
      cost: '约 $45亿',
      costShort: '约 $45亿',
      propulsion: '2×A4W核反应堆 · 4×蒸汽弹射',
      propulsionShort: '核动力 · 蒸汽弹射',
      airWing: '70+架 (RCOH大修期未搭载)',
      defaultFleetLabel: '第2舰队',
      defaultFleetCode: '2nd',
      defaultStatusLevel: 'maintenance',
      defaultStatus: '中期换料大修 (RCOH)',
      defaultHomeport: '美国纽波特纽斯船厂',
      defaultTheaterNote: '弗吉尼亚纽波特纽斯船厂核燃料换料与全舰大修'
    },
    'CVN-76': {
      hull: 'CVN-76',
      faction: 'USN',
      name: '罗纳德·里根号',
      shortName: '里根号',
      nameEn: 'USS Ronald Reagan',
      shipClass: '尼米兹级 · 核动力航母',
      silhouette: 'nimitz-class',
      displacement: '9.7万吨',
      dimensions: '332.8m × 76.8m',
      speed: '30+节',
      commissioned: '2003年',
      cost: '约 $45亿',
      costShort: '约 $45亿',
      propulsion: '2×A4W核反应堆 · 4×蒸汽弹射',
      propulsionShort: '核动力 · 蒸汽弹射',
      airWing: '70+架 (船厂维护期)',
      defaultFleetLabel: '第3舰队',
      defaultFleetCode: '3rd',
      defaultStatusLevel: 'maintenance',
      defaultStatus: '船厂干坞维护 (DPIA)',
      defaultHomeport: '美国布雷默顿',
      defaultTheaterNote: '普吉特湾海军船厂干坞增量维护 (横须贺轮换返美)'
    },
    'CVN-77': {
      hull: 'CVN-77',
      faction: 'USN',
      name: '乔治·H·W·布什号',
      shortName: '布什号',
      nameEn: 'USS George H.W. Bush',
      shipClass: '尼米兹级末舰 · 核动力航母',
      silhouette: 'nimitz-class',
      displacement: '9.7万吨',
      dimensions: '332.8m × 76.8m',
      speed: '30+节',
      commissioned: '2009年',
      cost: '约 $62亿',
      costShort: '约 $62亿',
      propulsion: '2×A4W核反应堆 · 4×蒸汽弹射',
      propulsionShort: '核动力 · 蒸汽弹射',
      airWing: '70+架 (F/A-18E/F 联队)',
      defaultFleetLabel: '第2舰队',
      defaultFleetCode: '2nd',
      defaultStatusLevel: 'inport',
      defaultStatus: '母港休整 / 战备复训',
      defaultHomeport: '美国诺福克',
      defaultTheaterNote: '诺福克母港休整与大西洋近海复训'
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
      defaultFleetCode: '7th',
      defaultStatusLevel: 'deployed',
      defaultStatus: '前沿两栖巡航',
      defaultHomeport: '日本佐世保',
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
      defaultFleetLabel: '第6舰队',
      defaultFleetCode: '6th',
      defaultStatusLevel: 'deployed',
      defaultStatus: '前沿两栖战备',
      defaultHomeport: '美国诺福克',
      defaultTheaterNote: '地中海 / 大西洋两栖战备巡逻'
    },
    'LHA-7': {
      hull: 'LHA-7',
      faction: 'USN',
      name: '的黎波里号',
      shortName: '的黎波里号',
      nameEn: 'USS Tripoli',
      shipClass: '美国级两栖攻击舰',
      silhouette: 'lha-lhd-us',
      displacement: '4.57万吨',
      dimensions: '257m × 32m',
      speed: '20+节',
      commissioned: '2020年',
      cost: '约 $36亿',
      costShort: '约 $36亿',
      propulsion: '燃气轮机混动 · 航空强化甲板',
      propulsionShort: '燃气轮机混动 · 航空甲板',
      airWing: 'F-35B 闪电航母构型 / MV-22B',
      defaultFleetLabel: '第3舰队',
      defaultFleetCode: '3rd',
      defaultStatusLevel: 'underway',
      defaultStatus: '战备演训 / 轮换待命',
      defaultHomeport: '美国圣迭戈',
      defaultTheaterNote: '东太平洋 / 加州外海两栖演训'
    },
    'LHD-7': {
      hull: 'LHD-7',
      faction: 'USN',
      name: '硫磺岛号',
      shortName: '硫磺岛号',
      nameEn: 'USS Iwo Jima',
      shipClass: '黄蜂级两栖攻击舰',
      silhouette: 'lha-lhd-us',
      displacement: '4.12万吨',
      dimensions: '257m × 31.8m',
      speed: '22节',
      commissioned: '2001年',
      cost: '约 $22亿',
      costShort: '约 $22亿',
      propulsion: '蒸汽轮机 · 坞舱+垂直起降甲板',
      propulsionShort: '蒸汽轮机 · 坞舱+VTOL',
      airWing: 'AV-8B/F-35B · MV-22B · LCAC',
      defaultFleetLabel: '第4舰队',
      defaultFleetCode: '4th',
      defaultStatusLevel: 'underway',
      defaultStatus: '战区联合演训机动',
      defaultHomeport: '美国诺福克',
      defaultTheaterNote: '加勒比海 / 西大西洋美南司令部联演机动'
    },
    'LHD-4': {
      hull: 'LHD-4',
      faction: 'USN',
      name: '拳师号',
      shortName: '拳师号',
      nameEn: 'USS Boxer',
      shipClass: '黄蜂级两栖攻击舰',
      silhouette: 'lha-lhd-us',
      displacement: '4.12万吨',
      dimensions: '257m × 31.8m',
      speed: '22节',
      commissioned: '1995年',
      cost: '约 $22亿',
      costShort: '约 $22亿',
      propulsion: '蒸汽轮机 · 坞舱+垂直起降甲板',
      propulsionShort: '蒸汽轮机 · 坞舱+VTOL',
      airWing: 'MV-22B / 直升机 / LCAC',
      defaultFleetLabel: '第3舰队',
      defaultFleetCode: '3rd',
      defaultStatusLevel: 'inport',
      defaultStatus: '母港休整 / 装备整备',
      defaultHomeport: '美国圣迭戈',
      defaultTheaterNote: '圣迭戈海军基地母港休整与装备维护'
    },
    'LHD-3': {
      hull: 'LHD-3',
      faction: 'USN',
      name: '基萨奇山号',
      shortName: '基萨奇山号',
      nameEn: 'USS Kearsarge',
      shipClass: '黄蜂级两栖攻击舰',
      silhouette: 'lha-lhd-us',
      displacement: '4.12万吨',
      dimensions: '257m × 31.8m',
      speed: '22节',
      commissioned: '1993年',
      cost: '约 $22亿',
      costShort: '约 $22亿',
      propulsion: '蒸汽轮机 · 坞舱+垂直起降甲板',
      propulsionShort: '蒸汽轮机 · 坞舱+VTOL',
      airWing: '维护期未搭载舰载联队',
      defaultFleetLabel: '第2舰队',
      defaultFleetCode: '2nd',
      defaultStatusLevel: 'maintenance',
      defaultStatus: '船厂维护升级 (SRA)',
      defaultHomeport: '美国诺福克',
      defaultTheaterNote: '诺福克船厂精选限制性维护升级 (SRA)'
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

  // ==================== Authoritative US Navy 6 Numbered Operational Fleet Dossiers ====================
  const USN_FLEET_DOSSIERS = [
    {
      code: '7th',
      num: '7TH',
      title: '美海军第 7 舰队',
      shortTitle: '第 7 舰队 · 西太平洋 / 印太前沿',
      nameEn: 'United States Seventh Fleet',
      established: '1943年03月',
      hq: '日本横须贺海军基地 (Yokosuka)',
      flagship: 'LCC-19 蓝岭号指挥舰 (USS Blue Ridge)',
      combatantCommand: '美国印太司令部 (USINDOPACOM)',
      aorAreaShort: '1.24 亿 km² · 日期变更线以西至印巴边界',
      aorArea: '约 1.24 亿平方公里，覆盖国际日期变更线以西至印巴边界、千岛群岛至南极的整个西太平洋与东印度洋',
      zoneShort: '东海 · 台海 · 南海 · 菲律宾海 · 马六甲',
      aorBounds: [92, 162, -12, 48],
      hqCoord: [139.67, 35.29],
      baseCoords: [
        { name: '横须贺 HQ', lon: 139.67, lat: 35.29, hq: true },
        { name: '佐世保', lon: 129.72, lat: 33.16 },
        { name: '冲绳', lon: 127.90, lat: 26.30 },
        { name: '关岛', lon: 144.66, lat: 13.44 },
        { name: '新加坡樟宜', lon: 104.00, lat: 1.32 }
      ],
      chokepointCoords: [
        { name: '台湾海峡', lon: 119.5, lat: 24.1 },
        { name: '马六甲海峡', lon: 101.2, lat: 2.5 },
        { name: '宫古海峡', lon: 125.8, lat: 25.3 }
      ],
      fleetScale: '常备 50–70 艘舰艇 · ~150 架战机 · 2.7 万人',
      taskForces: [
        { code: 'CTF-70', desc: '航母打击群与前沿水面主力（常驻 CSG-5 + 巡洋/驱逐舰中队）' },
        { code: 'CTF-71', desc: '前沿驱逐舰防空反导中队 (DESRON 15，驻横须贺)' },
        { code: 'CTF-74', desc: '西太核潜艇部队（攻击核潜艇 SSN，驻关岛与轮换）' },
        { code: 'CTF-76', desc: '远征打击两栖戒备群（驻佐世保，搭载第 31 海军陆战远征队）' }
      ],
      escortProfile: '常驻横须贺第 15 驱逐舰中队（9+ 艘阿利·伯克级宙斯盾驱逐舰）、提康德罗加级巡洋舰、关岛基地洛杉矶/弗吉尼亚级核潜艇及 P-8A 反潜巡逻机中队。',
      keyChokepoints: ['台湾海峡', '马六甲海峡', '宫古海峡', '巴士海峡', '巽他/龙目海峡'],
      keyBases: ['日本横须贺 (航母前沿母港)', '日本佐世保 (两栖前沿母港)', '日本冲绳白滩', '关岛阿普拉港', '新加坡樟宜补给站', '韩国釜山/镇海'],
      forceStructure: '美军规模最大的前沿部署编号舰队，常态保持约 50–70 艘水面舰艇与潜艇、约 150 架战机及 2.7 万余名官兵；核心为 1 支常驻前沿航母打击群 (CSG-5) + 1 支前沿两栖戒备群 + 轮换增援 CSG。',
      coreMission: '维持西太与印太海上前沿威慑、盟国联演（美日韩/美菲/美澳）、关键海运咽喉自由航行与危机快速响应。',
      colorLight: '#1D4ED8',
      colorDark: '#38BDF8'
    },
    {
      code: '5th',
      num: '5TH',
      title: '美海军第 5 舰队',
      shortTitle: '第 5 舰队 · 中东 / 波斯湾 / 红海',
      nameEn: 'United States Fifth Fleet',
      established: '1944年04月 (1995年重建)',
      hq: '巴林麦纳麦海军支援设施 (NSA Bahrain)',
      flagship: '岸基联合海上指挥中心 (NAVCENT / CMF)',
      combatantCommand: '美国中央司令部 (USCENTCOM)',
      aorAreaShort: '650 万 km² · 波斯湾 / 红海 / 阿拉伯海',
      aorArea: '约 650 万平方公里，涵盖波斯湾、红海、阿曼湾、亚丁湾、阿拉伯海及部分印度洋海域，直接拱卫全球核心油气通道',
      zoneShort: '红海 · 曼德海峡 · 霍尔木兹 · 阿拉伯海',
      aorBounds: [30, 74, 4, 34],
      hqCoord: [50.60, 26.21],
      baseCoords: [
        { name: '巴林麦纳麦 HQ', lon: 50.60, lat: 26.21, hq: true },
        { name: '杰贝阿里', lon: 55.06, lat: 25.01 },
        { name: '阿曼杜库姆', lon: 57.70, lat: 19.66 },
        { name: '吉布提', lon: 43.15, lat: 11.58 }
      ],
      chokepointCoords: [
        { name: '霍尔木兹海峡', lon: 56.3, lat: 26.5 },
        { name: '曼德海峡', lon: 43.3, lat: 12.6 },
        { name: '苏伊士南口', lon: 32.6, lat: 29.9 }
      ],
      fleetScale: '轮换 1–2 支 CSG/ARG · 20–35 艘护航/扫雷舰 · 第 59 无人集群',
      taskForces: [
        { code: 'CTF-50', desc: '中东航母打击与远程海空威慑特遣队（轮换核航母 + 宙斯盾护航）' },
        { code: 'CTF-51', desc: '中东两栖戒备与快速危机响应特遣队（ARG / MEU）' },
        { code: 'CTF-52', desc: '波斯湾与红海水雷对抗/通道清扫特遣队（复仇者级扫雷舰 + MH-53E）' },
        { code: 'CTF-59', desc: '美海军首支人工智能与无人水面艇/无人机海上感知特遣集群' }
      ],
      escortProfile: '由大西洋/太平洋舰队轮换派驻宙斯盾驱逐舰承担红海防空反导（标-2/标-6 拦截无人机与反舰弹道导弹），常驻巴林扫雷与快速巡逻编队并统筹 40+ 国联合海上力量 (CMF)。',
      keyChokepoints: ['霍尔木兹海峡', '曼德海峡', '苏伊士运河南口'],
      keyBases: ['巴林麦纳麦 (舰队司令部)', '阿联酋杰贝阿里港 (最大海外靠泊港)', '阿曼杜库姆深水港', '吉布提莱蒙尼尔营外港', '卡塔尔乌代德协同设施'],
      forceStructure: '由大西洋/太平洋舰队轮换派驻 1–2 支航母打击群或两栖戒备群，配属驱逐舰防空反导护航编队、扫雷舰、海岸警卫队巡逻艇及第 59 特遣队（无人水面艇/无人机集群）。',
      coreMission: '维护全球核心能源咽喉（霍尔木兹与曼德海峡）通航安全、红海防空反导护航、打击海上非对称威胁及联合多国海上特遣队 (CMF) 行动。',
      colorLight: '#D97706',
      colorDark: '#F59E0B'
    },
    {
      code: '6th',
      num: '6TH',
      title: '美海军第 6 舰队',
      shortTitle: '第 6 舰队 · 地中海 / 欧非周边',
      nameEn: 'United States Sixth Fleet',
      established: '1950年02月',
      hq: '意大利那不勒斯海军支援设施 (NSA Naples)',
      flagship: 'LCC-20 惠特尼山号指挥舰 (驻加埃塔)',
      combatantCommand: '美欧洲司令部 (USEUCOM) & 非洲司令部',
      aorAreaShort: '跨欧非两大战区 · 地中海 / 黑海周边 / 东大西洋',
      aorArea: '覆盖东大西洋、整个地中海、黑海周边、波罗的海、北海及非洲东西两岸海域（同时支援欧洲与非洲两大司令部）',
      zoneShort: '东地中海 · 黎凡特 · 黑海外围 · 东大西洋',
      aorBounds: [-16, 44, 24, 62],
      hqCoord: [14.27, 40.85],
      baseCoords: [
        { name: '那不勒斯 HQ', lon: 14.27, lat: 40.85, hq: true },
        { name: '西班牙罗塔', lon: -6.35, lat: 36.62 },
        { name: '希腊苏达湾', lon: 24.15, lat: 35.49 },
        { name: '西戈内拉', lon: 14.92, lat: 37.40 }
      ],
      chokepointCoords: [
        { name: '直布罗陀海峡', lon: -5.6, lat: 36.0 },
        { name: '博斯普鲁斯', lon: 29.1, lat: 41.1 },
        { name: '苏伊士北口', lon: 32.3, lat: 31.3 }
      ],
      fleetScale: '常驻指挥舰 + 罗塔宙斯盾反导中队 + 轮换 CSG/ARG',
      taskForces: [
        { code: 'CTF-60', desc: '欧洲与地中海航母打击/水面作战特遣队' },
        { code: 'CTF-64', desc: '北约欧洲海基弹道导弹防御 (BMD) 宙斯盾驱逐舰特遣队' },
        { code: 'CTF-67', desc: '西戈内拉 P-8A 岸基海上反潜巡逻与侦察航空联队' },
        { code: 'CTF-69', desc: '地中海与北大西洋攻击/巡航导弹核潜艇特遣队' }
      ],
      escortProfile: '常驻西班牙罗塔 4–6 艘宙斯盾驱逐舰 (FDNF-E) 执行欧洲反导值班，配属希腊苏达湾深水航母/潜艇补给节点，与北约常备海上力量 (SNMG) 高频联演。',
      keyChokepoints: ['直布罗陀海峡', '博斯普鲁斯海峡外围', '苏伊士运河北口', '丹麦海峡'],
      keyBases: ['意大利那不勒斯 & 加埃塔 (旗舰驻地)', '西班牙罗塔 (宙斯盾反导母港)', '希腊苏达湾 (克里特岛深水港)', '意大利西戈内拉 (P-8A 反潜航空基地)'],
      forceStructure: '常驻前沿指挥舰 + 西班牙罗塔前沿驱逐舰中队 (FDNF-E，承担欧洲弹道导弹防御 BMD) + 轮换航母/两栖打击群 + 核潜艇与 P-8A 反潜中队。',
      coreMission: '支撑北约东翼与地中海集体防务、执行欧洲海基反导任务、对东地中海与黎凡特/红海北向方向提供快速海空机动支援。',
      colorLight: '#EA580C',
      colorDark: '#F97316'
    },
    {
      code: '2nd',
      num: '2ND',
      title: '美海军第 2 舰队',
      shortTitle: '第 2 舰队 · 北大西洋 / 美东与船厂',
      nameEn: 'United States Second Fleet',
      established: '1950年02月 (2018年重建)',
      hq: '美国弗吉尼亚州诺福克海军基地 (NS Norfolk)',
      flagship: '诺福克大西洋舰队联合作战指挥中心',
      combatantCommand: '美北方司令部 (USNORTHCOM) / 美舰队司令部',
      aorAreaShort: '美东海岸 · 北大西洋 · 北极航道与大西洋造船体系',
      aorArea: '覆盖美国东海岸、北大西洋至北极圈及巴伦支海方向航道，是美军大西洋方向战备生成、核航母建造大修与跨洋投送核心枢纽',
      zoneShort: '北大西洋 · 美东 · 诺福克 & 纽波特纽斯船厂',
      aorBounds: [-94, -14, 16, 62],
      hqCoord: [-76.30, 36.95],
      baseCoords: [
        { name: '诺福克 HQ', lon: -76.30, lat: 36.95, hq: true },
        { name: '纽波特纽斯船厂', lon: -76.45, lat: 37.05 },
        { name: '金斯湾核潜艇港', lon: -81.55, lat: 30.80 },
        { name: '新伦敦潜艇港', lon: -72.09, lat: 41.39 }
      ],
      chokepointCoords: [
        { name: 'GIUK 缺口', lon: -24.0, lat: 62.5 },
        { name: '佛罗里达海峡', lon: -80.2, lat: 24.5 }
      ],
      fleetScale: '美东全部大西洋核航母/两栖母港池 + RCOH/PIA 船厂维护体系',
      taskForces: [
        { code: 'CTF-20', desc: '北大西洋水面作战、航母战备认证 (COMPTUEX) 与远征投送' },
        { code: 'CSG-12 / CSG-8', desc: '福特号/杜鲁门号/艾森豪威尔号等大西洋航母打击群编成管理' },
        { code: 'RCOH / PIA', desc: '纽波特纽斯与诺福克船厂核燃料中期换料大修及周期增量维护' },
        { code: 'JFC Norfolk', desc: '与北约大西洋联合部队司令部协同监控 GIUK 反潜走廊' }
      ],
      escortProfile: '诺福克基地常驻美军约半数现役航母打击群、大西洋两栖戒备群及战略/攻击核潜艇部队，承担向第 6 / 第 5 舰队持续轮换输出战备兵力的后方枢纽职能。',
      keyChokepoints: ['GIUK 缺口 (格陵兰-冰岛-英国)', '佛罗里达海峡', '圣劳伦斯入海口'],
      keyBases: ['弗吉尼亚诺福克 (全球最大海军基地)', '纽波特纽斯造船厂 (全美唯一核航母建造/RCOH大修厂)', '诺福克海军船厂 (PIA维护)', '佐治亚金斯湾 (战略核潜艇基地)'],
      forceStructure: '负责美东全部大西洋航母打击群、两栖群的维护（RCOH/PIA/SRA）、战备认证、训练与跨大西洋向第 6 / 第 5 舰队的兵力投送。',
      coreMission: '捍卫北美东翼与北大西洋海上交通线 (SLOC)、监控 GIUK 缺口反潜态势，并承担美东核航母与两栖舰全生命周期大修与战备生成。',
      colorLight: '#6D4AFF',
      colorDark: '#A855F7'
    },
    {
      code: '3rd',
      num: '3RD',
      title: '美海军第 3 舰队',
      shortTitle: '第 3 舰队 · 东太平洋 / 美西与船厂',
      nameEn: 'United States Third Fleet',
      established: '1943年03月 (1973年重组)',
      hq: '美国加州圣迭戈洛马角海军基地 (San Diego)',
      flagship: '圣迭戈东太平洋指挥中心',
      combatantCommand: '美国印太司令部 (USINDOPACOM) · 太平洋舰队',
      aorAreaShort: '1.29 亿 km² · 美西海岸至日期变更线与夏威夷',
      aorArea: '约 1.29 亿平方公里，覆盖美国西海岸至国际日期变更线的整个东太平洋、夏威夷、阿拉斯加与白令海方向',
      zoneShort: '东太平洋 · 圣迭戈 · 布雷默顿船厂 · 夏威夷',
      aorBounds: [-176, -108, 8, 62],
      hqCoord: [-117.24, 32.68],
      baseCoords: [
        { name: '圣迭戈 HQ', lon: -117.24, lat: 32.68, hq: true },
        { name: '布雷默顿 DPIA船厂', lon: -122.64, lat: 47.56 },
        { name: '珍珠港', lon: -157.95, lat: 21.35 },
        { name: '埃弗雷特', lon: -122.22, lat: 47.99 }
      ],
      chokepointCoords: [
        { name: '夏威夷中太航道', lon: -157.8, lat: 21.3 },
        { name: '阿留申水道', lon: -168.0, lat: 53.5 }
      ],
      fleetScale: '美西庞大航母/两栖兵力池 · RIMPAC 环太军演主办方',
      taskForces: [
        { code: 'CSG-1 / 3 / 9 / 11', desc: '文森号、林肯号、罗斯福号、尼米兹号太平洋航母打击群本土母港与轮换' },
        { code: 'DPIA 布雷默顿', desc: '普吉特湾海军船厂承担核航母干坞增量维护（含里根号 DPIA）' },
        { code: 'CTF-31 / RIMPAC', desc: '主办全球最大规模“环太平洋 (RIMPAC)”多国联合海上演习' },
        { code: '3rd Fleet Forward', desc: '战时或危机期可越过日期变更线与第 7 舰队并行前推指挥' }
      ],
      escortProfile: '圣迭戈与珍珠港集结太平洋舰队主力宙斯盾巡驱舰、无人水面舰发展中队 (USVDIV-1) 与核潜艇编队，向西太第 7 舰队与中东第 5 舰队源源不断输送轮换航母与两栖力量。',
      keyChokepoints: ['白令海峡', '阿留申群岛水道', '夏威夷中太航道'],
      keyBases: ['加州圣迭戈 (美西核心航母/两栖母港)', '华盛顿州布雷默顿 / 普吉特湾船厂 (DPIA干坞)', '华盛顿州埃弗雷特', '夏威夷珍珠港 (太平洋舰队总部)'],
      forceStructure: '拥有美军最庞大的航母打击群与两栖戒备群本土兵力池，同时承担“环太平洋 (RIMPAC)”多国军演主办与向第 7 舰队的前推指挥协同。',
      coreMission: '保障美西与中东太平洋海空安全、负责太平洋舰队主力舰艇干坞维护（DPIA）与战备训练，并在必要时越过日期变更线执行“第 3 舰队前沿行动”。',
      colorLight: '#059669',
      colorDark: '#34D399'
    },
    {
      code: '4th',
      num: '4TH',
      title: '美海军第 4 舰队',
      shortTitle: '第 4 舰队 · 加勒比海 / 中南美',
      nameEn: 'United States Fourth Fleet',
      established: '1943年03月 (2008年重建)',
      hq: '美国佛罗里达州梅波特海军基地 (NS Mayport)',
      flagship: '梅波特美军南方海军司令部 (USNAVSO)',
      combatantCommand: '美国南方司令部 (USSOUTHCOM)',
      aorAreaShort: '加勒比海 · 巴拿马运河 · 中南美洲双洋海域',
      aorArea: '覆盖加勒比海、中美洲与南美洲周边大西洋及东太平洋水域（不含墨西哥近海），紧邻巴拿马运河战略通道',
      zoneShort: '加勒比海 · 巴拿马运河周边 · 南美海域',
      aorBounds: [-102, -32, -42, 34],
      hqCoord: [-81.40, 30.39],
      baseCoords: [
        { name: '梅波特 HQ', lon: -81.40, lat: 30.39, hq: true },
        { name: '基韦斯特', lon: -81.78, lat: 24.55 },
        { name: '关塔那摩湾', lon: -75.15, lat: 19.90 },
        { name: '波多黎各', lon: -66.10, lat: 18.46 }
      ],
      chokepointCoords: [
        { name: '巴拿马运河', lon: -79.7, lat: 9.1 },
        { name: '尤卡坦海峡', lon: -85.8, lat: 21.5 },
        { name: '向风海峡', lon: -73.8, lat: 20.0 }
      ],
      fleetScale: '濒海战斗舰 (LCS) · 驱逐舰 · 远征快船 (EPF) · 轮换两栖编队',
      taskForces: [
        { code: 'DESRON 40', desc: '梅波特驱逐舰与濒海战斗舰 (LCS) 前沿水面巡逻中队' },
        { code: 'JIATF South', desc: '基韦斯特南方联合跨部门特遣队（加勒比海上拦截与态势感知）' },
        { code: 'UNITAS', desc: '主导全球历史最悠久的“南方海域”拉美多国海军年度联演' },
        { code: 'USNS Comfort', desc: '协调医疗船“舒适号”与远征快船执行拉美医疗人道与灾备响应' }
      ],
      escortProfile: '不常驻固定航母打击群，而是灵活调用梅波特濒海战斗舰 (LCS)、伯克级驱逐舰、海岸警卫队巡逻舰及大西洋轮换两栖戒备群（如硫磺岛号）保障西半球航道安全。',
      keyChokepoints: ['巴拿马运河', '尤卡坦海峡', '向风海峡', '麦哲伦海峡'],
      keyBases: ['佛罗里达梅波特 (舰队司令部与驱逐舰/LCS母港)', '古巴关塔那摩湾基地', '佛罗里达基韦斯特联合特遣基地', '波多黎各前沿补给点'],
      forceStructure: '以濒海战斗舰 (LCS)、驱逐舰、远征快速运输船 (EPF)、医院船及轮换两栖戒备群为主，协同美国海岸警卫队与拉美多国海军开展联合行动。',
      coreMission: '维护巴拿马运河与加勒比海上通道安全、海上禁毒与反跨国非法活动、人道主义救援以及“南方海域 (UNITAS)”拉美多国联合演训。',
      colorLight: '#0284C7',
      colorDark: '#22D3EE'
    }
  ];

  // Merge live OSINT theater status with authoritative static technical specs (all 17 USN capital ships)
  function mergeUsnWithOsint(osintList) {
    const byHull = {};
    (osintList || []).forEach((s) => {
      if (s && s.hull) byHull[s.hull] = s;
    });
    const order = [
      'CVN-78', 'CVN-73', 'CVN-75', 'CVN-72', 'CVN-70', 'CVN-71',
      'CVN-68', 'CVN-69', 'CVN-74', 'CVN-76', 'CVN-77',
      'LHA-6', 'LHD-1', 'LHA-7', 'LHD-7', 'LHD-4', 'LHD-3'
    ];
    return order.map((hull) => {
      const spec = USN_SPECS[hull];
      const live = byHull[hull] || {};
      const statusLevel = live.statusLevel || spec.defaultStatusLevel || 'deployed';
      const statusBadge = live.status || spec.defaultStatus || (
        statusLevel === 'deployed' ? '海外前沿部署'
          : statusLevel === 'underway' ? '战备演训机动'
          : statusLevel === 'maintenance' ? '船厂维修大修'
          : '母港休整待命'
      );
      const fleetCode = live.fleet || spec.defaultFleetCode || (spec.defaultFleetLabel && spec.defaultFleetLabel.includes('7') ? '7th' : spec.defaultFleetLabel && spec.defaultFleetLabel.includes('5') ? '5th' : spec.defaultFleetLabel && spec.defaultFleetLabel.includes('6') ? '6th' : spec.defaultFleetLabel && spec.defaultFleetLabel.includes('4') ? '4th' : spec.defaultFleetLabel && spec.defaultFleetLabel.includes('3') ? '3rd' : '2nd');
      const fleetLabel = fleetCode ? `美海军第${fleetCode.replace(/[^\d]/g, '') || fleetCode}舰队` : spec.defaultFleetLabel;
      return Object.assign({}, spec, {
        fleet: fleetCode,
        fleetLabel,
        region: live.region || spec.defaultTheaterNote,
        homeport: live.homeport || spec.defaultHomeport || '',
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
    USN_FLEET_DOSSIERS,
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
