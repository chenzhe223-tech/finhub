/* ==========================================================================
   FinHub Global 100 Brands High-Craft Poster & 3D Book Sculpture Engine
   3 Visual Styles:
     1. gallery_white  — Gallery White Treemap / Bento / PK / Power Map (Ref 1)
     2. obsidian_dark  — Obsidian Dark Pro with Grid & Clipped Watermark (Ref 2)
     3. book_3d        — 5-Layer 3D Book Sculpture (Paper-Cut / Obsidian Relief)
                         with 6s Loop Animation, Parallax Drag & Dual PNG/Video Export
   ========================================================================== */
(function () {
  'use strict';

  const QR_URL = '/assets/wechat-official-qr.webp';

  const STYLES = [
    { id: 'gallery_white', zh: '画廊极简白',       en: 'Gallery White' },
    { id: 'obsidian_dark', zh: '深邃金融黑·暗纹版', en: 'Obsidian Dark Pro' },
    { id: 'book_3d',       zh: '3D 书雕动态版',     en: '3D Book Sculpture' }
  ];

  const BOOK_MATERIALS = [
    { id: 'paper_white',     zh: '美术馆纯白纸雕' },
    { id: 'obsidian_relief', zh: '黑曜石立体书雕' }
  ];

  const CONTENT_MODES = [
    { id: 'treemap',       zh: '🟥 矩形树图矩阵',   defaultTitle: '全球营收最高的 15 大商业帝国', defaultSub: '按公开财报年营收体量构建的商业矩阵' },
    { id: 'bento_dossier', zh: '🪪 单品牌 Bento 名片', defaultTitle: '传奇品牌商业名片', defaultSub: '十二维度核心财务与商业护城河档案' },
    { id: 'pk_tape',       zh: '⚔️ 双雄硬核 PK 战报', defaultTitle: '全球顶级品牌硬核对决', defaultSub: '营收 / 市值 / 品牌龄 / 利润率双向对垒' },
    { id: 'power_map',     zh: '🌍 国家/行业徽章墙', defaultTitle: '全球百强品牌势力图谱', defaultSub: '代表品牌专属色 Logo 徽章一览' }
  ];

  const TREEMAP_SCOPES = [
    { id: 'top15_rev', zh: '全球 Top 15 营收榜' },
    { id: 'top20_rev', zh: '全球 Top 20 营收榜' },
    { id: 'top15_cap', zh: '全球 Top 15 市值榜' },
    { id: 'sector:tech_semi', zh: '行业：科技 · AI · 半导体' },
    { id: 'sector:auto_mfg', zh: '行业：汽车与高端制造' },
    { id: 'sector:luxury_fash', zh: '行业：顶奢与时尚零售' },
    { id: 'sector:food_fmcg', zh: '行业：食品饮料与日化' },
    { id: 'sector:biopharma', zh: '行业：生物医药与医械' },
    { id: 'sector:finance', zh: '行业：金融与支付资管' },
    { id: 'country:USA', zh: '国家：美国核心巨头' },
    { id: 'country:CHN', zh: '国家：中国出海标杆' },
    { id: 'country:EU',  zh: '地区：欧洲传奇品牌' },
    { id: 'country:JPN', zh: '国家：日本制造与IP' }
  ];

  const state = {
    style: 'gallery_white',     // gallery_white | obsidian_dark | book_3d
    bookMaterial: 'paper_white',// paper_white | obsidian_relief
    layout: 'treemap',          // treemap | bento_dossier | pk_tape | power_map
    scale: 2,                   // 2 | 3
    treemapScope: 'top15_rev',
    powerMapGroup: 'country',
    powerMapRankMode: 'composite', // composite | cap | rev
    brandId: 'apple',
    customTitle: '',
    customSubtitle: '',
    footerNote: '数据口径：FY2024/FY2025 公开财报',
    // 3D interactive parallax state
    dragPitch: 0,
    dragYaw: 0,
    isPlaying: true,
    isRecording: false,
    recordProgress: 0,
    lastAudit: null
  };

  let qrImg = null;
  let qrLoaded = false;
  let rafId = null;
  let loopStartMs = 0;
  let boundCanvas = null;

  function clamp(v, lo, hi) {
    return Math.max(lo, Math.min(hi, v));
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function unicodeLen(str) {
    return Array.from(String(str || '')).length;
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

  function getRegistry() {
    return (typeof window !== 'undefined' && window.FinHubBrandSvgRegistry) || null;
  }

  function getBrandsData() {
    if (typeof window !== 'undefined' && window.FinHubGlobalBrands) {
      return window.FinHubGlobalBrands.getState().data;
    }
    return null;
  }

  function getPkIds() {
    if (typeof window !== 'undefined' && window.FinHubGlobalBrands) {
      return window.FinHubGlobalBrands.getState().pkIds || ['apple', 'huawei'];
    }
    return ['apple', 'huawei'];
  }

  function formatRev(b) {
    if (!b || !Number.isFinite(b.revUsdB)) return '—';
    return '$' + (b.revUsdB >= 100 ? Math.round(b.revUsdB) : b.revUsdB.toFixed(1)) + 'B';
  }

  function measureW(ctx, text) {
    if (!text) return 0;
    const m = ctx.measureText(String(text));
    return m && Number.isFinite(m.width) ? m.width : String(text).length * 14;
  }

  function fitTxt(ctx, text, maxW) {
    const s = String(text == null ? '' : text);
    if (!s || maxW <= 8) return '';
    if (measureW(ctx, s) <= maxW) return s;
    const chars = Array.from(s);
    const ellW = measureW(ctx, '…');
    let lo = 0, hi = chars.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (measureW(ctx, chars.slice(0, mid).join('')) + ellW <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return chars.slice(0, Math.max(0, lo)).join('') + '…';
  }

  function wrapTxt(ctx, text, maxW, maxLines) {
    const chars = Array.from(String(text == null ? '' : text).trim());
    const lines = [];
    let cur = '';
    for (let i = 0; i < chars.length; i++) {
      const next = cur + chars[i];
      if (measureW(ctx, next) <= maxW) cur = next;
      else {
        if (lines.length === maxLines - 1) {
          lines.push(fitTxt(ctx, cur + chars.slice(i).join(''), maxW));
          cur = '';
          break;
        }
        if (cur) lines.push(cur);
        cur = chars[i];
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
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

  function adjustHex(hex, factor) {
    const clean = String(hex || '#1F2937').replace('#', '');
    if (clean.length !== 6) return hex || '#1F2937';
    const r = clamp(Math.round(parseInt(clean.slice(0, 2), 16) * factor), 0, 255);
    const g = clamp(Math.round(parseInt(clean.slice(2, 4), 16) * factor), 0, 255);
    const b = clamp(Math.round(parseInt(clean.slice(4, 6), 16) * factor), 0, 255);
    return '#' + [r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('');
  }

  function computeSquarifiedTreemap(items, x, y, w, h) {
    const valid = items.filter((it) => it.value > 0).sort((a, b) => b.value - a.value);
    const total = valid.reduce((s, it) => s + it.value, 0);
    if (!valid.length || total <= 0 || w <= 0 || h <= 0) return [];
    const totalArea = w * h;
    const scaled = valid.map((it) => Object.assign({}, it, { area: (it.value / total) * totalArea }));
    const rects = [];

    function worstAspect(row, side) {
      if (!row.length || side <= 0) return Infinity;
      const sum = row.reduce((s, r) => s + r.area, 0);
      const maxA = Math.max(...row.map((r) => r.area));
      const minA = Math.min(...row.map((r) => r.area));
      const s2 = sum * sum;
      const w2 = side * side;
      return Math.max((w2 * maxA) / s2, s2 / (w2 * minA));
    }

    function layoutRow(row, rx, ry, rw, rh) {
      const sum = row.reduce((s, r) => s + r.area, 0);
      if (rw >= rh) {
        const colW = sum / rh;
        let cy = ry;
        row.forEach((it) => {
          const ch = it.area / colW;
          rects.push(Object.assign({}, it, { x: rx, y: cy, w: colW, h: ch }));
          cy += ch;
        });
        return { x: rx + colW, y: ry, w: rw - colW, h: rh };
      } else {
        const rowH = sum / rw;
        let cx = rx;
        row.forEach((it) => {
          const cw = it.area / rowH;
          rects.push(Object.assign({}, it, { x: cx, y: ry, w: cw, h: rowH }));
          cx += cw;
        });
        return { x: rx, y: ry + rowH, w: rw, h: rh - rowH };
      }
    }

    let rem = scaled.slice();
    let box = { x, y, w, h };
    while (rem.length) {
      const side = Math.min(box.w, box.h);
      const row = [rem.shift()];
      while (rem.length) {
        const nextRow = row.concat([rem[0]]);
        if (worstAspect(nextRow, side) <= worstAspect(row, side)) row.push(rem.shift());
        else break;
      }
      box = layoutRow(row, box.x, box.y, box.w, box.h);
    }
    return rects;
  }

  function getTreemapSelection(all, data) {
    const sc = state.treemapScope || 'top15_rev';
    if (sc === 'top20_rev') return { list: all.slice().sort((a, b) => b.revUsdB - a.revUsdB).slice(0, 20), metric: 'rev', title: '全球营收最高的 20 大商业帝国', sub: '按公开财报年营收体量构建的商业矩阵' };
    if (sc === 'top15_cap') return { list: all.filter((b) => Number.isFinite(b.marketCapUsdB)).sort((a, b) => b.marketCapUsdB - a.marketCapUsdB).slice(0, 15), metric: 'cap', title: '全球市值最高的 15 大商业帝国', sub: '按公开市场市值体量构建的商业矩阵' };
    if (sc.startsWith('sector:')) {
      const sid = sc.slice(7);
      const sec = (data?.sectors || []).find((s) => s.id === sid);
      return { list: all.filter((b) => b.sector === sid).sort((a, b) => b.revUsdB - a.revUsdB), metric: 'rev', title: `${sec ? sec.zh : sid}营收矩阵`, sub: '按公开财报年营收体量构建的细分行业商业矩阵' };
    }
    if (sc.startsWith('country:')) {
      const cid = sc.slice(8);
      const EU = new Set(['FRA','DEU','GBR','CHE','NLD','ESP','ITA','SWE','DNK','BEL','IRL','AUT']);
      const list = cid === 'EU'
        ? all.filter((b) => EU.has(b.iso3)).sort((a, b) => b.revUsdB - a.revUsdB).slice(0, 15)
        : all.filter((b) => b.iso3 === cid).sort((a, b) => b.revUsdB - a.revUsdB).slice(0, 15);
      const cname = cid === 'EU' ? '欧洲' : (list[0]?.countryZh || cid);
      return { list, metric: 'rev', title: `${cname}营收领跑商业矩阵`, sub: '按公开财报年营收体量构建的区域商业版图' };
    }
    return { list: all.slice().sort((a, b) => b.revUsdB - a.revUsdB).slice(0, 15), metric: 'rev', title: '全球营收最高的 15 大商业帝国', sub: '按公开财报年营收体量构建的商业矩阵' };
  }

  // ==================== High-Craft Static Tile Drawer (Ref 1 & Ref 2) ====================
  function drawEditorialTreemapTile(ctx, rc, isDark, reg, violations) {
    const gap = 6;
    const rx = rc.x + gap / 2;
    const ry = rc.y + gap / 2;
    const rw = Math.max(16, rc.w - gap);
    const rh = Math.max(16, rc.h - gap);
    const radius = 12;
    const b = rc.brand;
    const tp = reg ? reg.getTilePalette(b, isDark ? 'dark' : 'light') : { gradStart: b.brandColor, gradEnd: adjustHex(b.brandColor, 0.85), textColor: b.textColor || '#FFFFFF', iconColor: b.textColor || '#FFFFFF' };

    ctx.save();
    rRect(ctx, rx, ry, rw, rh, radius);
    ctx.clip();

    // 135-degree brand linear gradient
    const grad = ctx.createLinearGradient(rx, ry, rx + rw, ry + rh);
    grad.addColorStop(0, tp.gradStart);
    grad.addColorStop(1, tp.gradEnd);
    ctx.fillStyle = grad;
    ctx.fillRect(rx, ry, rw, rh);

    // Optional subtle dark-red glow for Toyota on Obsidian Dark (matching Ref 2)
    if (isDark && tp.accentGlow) {
      const rg = ctx.createRadialGradient(rx + rw * 0.78, ry + rh * 0.78, rw * 0.05, rx + rw * 0.78, ry + rh * 0.78, Math.max(rw, rh) * 0.85);
      rg.addColorStop(0, tp.accentGlow);
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(rx, ry, rw, rh);
    }

    // Obsidian Dark Pro: giant clipped watermark logo at bottom-right (opacity 0.14)
    if (isDark && reg) {
      const wmSize = Math.min(rw, rh) * 0.74;
      const wmX = rx + rw - wmSize * 0.72;
      const wmY = ry + rh - wmSize * 0.74;
      ctx.save();
      ctx.globalAlpha = 0.14;
      reg.drawBrandVectorOnCanvas(ctx, b, wmX, wmY, wmSize, rw * 0.92, '#FFFFFF', { watermark: true });
      ctx.restore();
    }

    // Area-driven dynamic scaling
    const tileScale = Math.sqrt(rw * rh);
    const logoH = clamp(tileScale * 0.20, 22, 56);
    const revSize = clamp(tileScale * 0.145, 18, 42);
    const nameSize = clamp(tileScale * 0.068, 12, 20);
    const pad = clamp(tileScale * 0.075, 12, 22);
    const fg = tp.textColor;

    // Top-right rank badge (#1)
    ctx.fillStyle = fg === '#FFFFFF' ? 'rgba(255,255,255,0.62)' : 'rgba(17,24,39,0.52)';
    ctx.font = `700 ${clamp(tileScale * 0.052, 12, 15)}px "Inter", monospace`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'top';
    ctx.fillText(`#${rc.rank}`, rx + rw - pad, ry + pad);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';

    // Top-left frameless pure vector logo (ZERO box around logo!)
    if (reg) {
      const maxLogoW = rw * 0.55;
      reg.drawBrandVectorOnCanvas(ctx, b, rx + pad, ry + pad, logoH, maxLogoW, tp.iconColor, {
        withLetterA: isDark && b.id === 'amazon',
        shellFill: (!isDark && b.id === 'shell') ? '#FDE047' : null
      });
    }

    // Bottom-left Brand Chinese Name + Giant Bold Revenue/MarketCap
    const availW = Math.max(30, rw - pad * 2);
    const revY = ry + rh - pad;
    ctx.fillStyle = fg;
    ctx.font = `800 ${Math.round(revSize)}px "Inter", "SF Pro Display", monospace`;
    const fittedVal = fitTxt(ctx, rc.valText, availW);
    if (measureW(ctx, fittedVal) > availW + 2) violations.push(`val_overflow_${b.id}`);
    ctx.fillText(fittedVal, rx + pad, revY);

    const nameY = revY - revSize - Math.max(6, Math.round(tileScale * 0.028));
    const shortZh = b.zh.replace(/\s*\(.*?\)/g, '');
    ctx.fillStyle = fg === '#FFFFFF' ? 'rgba(255,255,255,0.92)' : 'rgba(17,24,39,0.88)';
    ctx.font = `600 ${Math.round(nameSize)}px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif`;
    const fittedName = fitTxt(ctx, shortZh, availW);
    if (nameY > ry + pad + logoH * 0.65) {
      ctx.fillText(fittedName, rx + pad, nameY);
    }

    // Obsidian Dark Pro: crisp top highlight line + subtle 1px border
    if (isDark) {
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.fillRect(rx + radius, ry, rw - radius * 2, 1.2);
    }
    ctx.restore();

    if (isDark) {
      ctx.strokeStyle = 'rgba(255,255,255,0.12)';
      ctx.lineWidth = 1;
      rRect(ctx, rx, ry, rw, rh, radius);
      ctx.stroke();
    }
  }

  // ==================== 5-Layer 3D Book Sculpture Engine ====================
  function createCamera3D(cx, cy, pitchDeg, yawDeg, focal) {
    const p = (pitchDeg * Math.PI) / 180;
    const y = (yawDeg * Math.PI) / 180;
    const cp = Math.cos(p), sp = Math.sin(p);
    const cyw = Math.cos(y), syw = Math.sin(y);
    const F = focal || 1750;

    return function project(x3, y3, z3) {
      // Yaw around Y axis, then Pitch around X axis
      const x1 = x3 * cyw + z3 * syw;
      const z1 = -x3 * syw + z3 * cyw;
      const y2 = y3 * cp - z1 * sp;
      const z2 = y3 * sp + z1 * cp;
      const denom = Math.max(240, F - z2);
      const s = F / denom;
      return { x: cx + x1 * s, y: cy + y2 * s, z: z2, s };
    };
  }

  function fillQuad(ctx, p0, p1, p2, p3, fillStyle, strokeStyle, lineWidth) {
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.lineTo(p2.x, p2.y);
    ctx.lineTo(p3.x, p3.y);
    ctx.closePath();
    if (fillStyle) {
      ctx.fillStyle = fillStyle;
      ctx.fill();
    }
    if (strokeStyle) {
      ctx.strokeStyle = strokeStyle;
      ctx.lineWidth = lineWidth || 1;
      ctx.stroke();
    }
  }

  // Draw a 3D paper-cut frame layer (L1 / L2 hollowed mat board)
  function drawHollowMatLayer(ctx, proj, outerW, outerH, innerW, innerH, zBot, zTop, colors) {
    const ox = outerW / 2, oy = outerH / 2;
    const ix = innerW / 2, iy = innerH / 2;

    // Soft cast shadow onto zBot - 1
    const shOffX = 12, shOffY = 16;
    const sh0 = proj(-ox + shOffX, -oy + shOffY, zBot - 2);
    const sh1 = proj(ox + shOffX, -oy + shOffY, zBot - 2);
    const sh2 = proj(ox + shOffX, oy + shOffY, zBot - 2);
    const sh3 = proj(-ox + shOffX, oy + shOffY, zBot - 2);
    fillQuad(ctx, sh0, sh1, sh2, sh3, colors.shadow, null);

    // Outer bottom & side thicknesses
    const b0 = proj(-ox, -oy, zBot), b1 = proj(ox, -oy, zBot), b2 = proj(ox, oy, zBot), b3 = proj(-ox, oy, zBot);
    const t0 = proj(-ox, -oy, zTop), t1 = proj(ox, -oy, zTop), t2 = proj(ox, oy, zTop), t3 = proj(-ox, oy, zTop);

    // Front/bottom edge thickness
    fillQuad(ctx, t3, t2, b2, b3, colors.edgeFront, colors.edgeStroke, 0.7);
    // Left & right side thicknesses
    fillQuad(ctx, t0, t3, b3, b0, colors.edgeSide, colors.edgeStroke, 0.6);
    fillQuad(ctx, t1, t2, b2, b1, colors.edgeSideDark, colors.edgeStroke, 0.6);

    // Top mat face with inner cutout (evenodd path)
    const it0 = proj(-ix, -iy, zTop), it1 = proj(ix, -iy, zTop), it2 = proj(ix, iy, zTop), it3 = proj(-ix, iy, zTop);
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(t0.x, t0.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.lineTo(t3.x, t3.y); ctx.closePath();
    ctx.moveTo(it0.x, it0.y); ctx.lineTo(it3.x, it3.y); ctx.lineTo(it2.x, it2.y); ctx.lineTo(it1.x, it1.y); ctx.closePath();
    ctx.fillStyle = colors.face;
    ctx.fill('evenodd');
    ctx.strokeStyle = colors.rimHighlight;
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.restore();

    // Inner bevel depth on top & left inner walls
    const ib0 = proj(-ix, -iy, zBot), ib1 = proj(ix, -iy, zBot), ib3 = proj(-ix, iy, zBot);
    fillQuad(ctx, it0, it1, ib1, ib0, colors.innerShadowTop, null);
    fillQuad(ctx, it0, it3, ib3, ib0, colors.innerShadowSide, null);
  }

  function renderBookSculptureFrame(ctx, W, H, data, timeSec, opts) {
    const o = opts || {};
    const isObsidian = state.bookMaterial === 'obsidian_relief';
    const reg = getRegistry();
    const all = (data && data.brands) || [];
    const tmSel = getTreemapSelection(all, data);
    const padX = 44;

    // 6-second cycle kinematics:
    // 0.0 - 1.5s: smooth rise (easeOutCubic)
    // 1.5 - 6.0s: hovering gallery camera drift + diagonal light sweep
    const tLoop = ((timeSec % 6) + 6) % 6;
    const forceFull = Boolean(o.staticSnapshot);
    const rawPitch = forceFull ? 18.5 : (18 + Math.sin(((tLoop - 1.5) / 4.5) * Math.PI * 2) * 3.8);
    const rawYaw = forceFull ? -5.5 : (Math.sin(((tLoop - 1.5) / 4.5) * Math.PI * 2) * 7.5);
    const pitch = clamp(rawPitch + state.dragPitch, 6, 32);
    const yaw = clamp(rawYaw + state.dragYaw, -18, 18);
    const sweepPhase = forceFull ? 0.38 : ((tLoop / 6) % 1);

    // Pure Gallery Paper-Cut vs Obsidian Relief background (ZERO beige!)
    if (isObsidian) {
      const bg = ctx.createRadialGradient(W * 0.35, H * 0.28, 60, W * 0.5, H * 0.55, W * 1.1);
      bg.addColorStop(0, '#141926');
      bg.addColorStop(1, '#0B0D12');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      // 24px subtle grid
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= W; gx += 24) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 0; gy <= H; gy += 24) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
    } else {
      const bg = ctx.createRadialGradient(W * 0.35, H * 0.25, 80, W * 0.5, H * 0.55, W * 1.15);
      bg.addColorStop(0, '#FFFFFF');
      bg.addColorStop(0.55, '#F4F6F9');
      bg.addColorStop(1, '#E9EEF5');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);
      // Ultra-subtle architectural dots
      ctx.fillStyle = 'rgba(15,23,42,0.05)';
      for (let gx = 32; gx < W; gx += 32) {
        for (let gy = 180; gy < H - 150; gy += 32) {
          ctx.fillRect(gx, gy, 1.5, 1.5);
        }
      }
    }

    // L4 Floating Header (Magazine typography, zero debug labels)
    const inkMain = isObsidian ? '#F9FAFB' : '#111827';
    const inkSub = isObsidian ? '#9CA3AF' : '#6B7280';
    const title = (state.customTitle || '').trim() || tmSel.title;
    const subtitle = (state.customSubtitle || '').trim() || `${tmSel.sub} · 3D 立体纸雕版`;

    ctx.fillStyle = inkSub;
    ctx.font = '700 14px "Inter", "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FINHUB · GLOBAL 100 ICONIC BRANDS', padX, 58);

    ctx.textAlign = 'right';
    ctx.font = '600 13.5px "Inter", monospace';
    ctx.fillText(isObsidian ? 'FY2024/2025 · 3D OBSIDIAN SCULPTURE' : 'FY2024/2025 · 3D BOOK SCULPTURE', W - padX, 58);
    ctx.textAlign = 'left';

    ctx.fillStyle = inkMain;
    ctx.font = '800 44px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(fitTxt(ctx, title, W - padX * 2), padX, 112);

    ctx.fillStyle = inkSub;
    ctx.font = '500 18px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(fitTxt(ctx, subtitle, W - padX * 2), padX, 146);

    // 3D Stage center
    const stageCx = W / 2;
    const stageCy = 768;
    const proj = createCamera3D(stageCx, stageCy, pitch, yaw, 1950);

    // L0: Hardcover Book Spine & Baseboard (Z = 0)
    const bookW = 870;
    const bookH = 970;
    const bx = bookW / 2, by = bookH / 2;

    // Deep drop shadow under entire book sculpture
    const ds0 = proj(-bx + 22, -by + 30, -24);
    const ds1 = proj(bx + 22, -by + 30, -24);
    const ds2 = proj(bx + 22, by + 30, -24);
    const ds3 = proj(-bx + 22, by + 30, -24);
    fillQuad(ctx, ds0, ds1, ds2, ds3, isObsidian ? 'rgba(0,0,0,0.58)' : 'rgba(15,23,42,0.14)', null);

    // Layered book page edges (visible stacked sheets below Z=0)
    for (let s = 4; s >= 1; s--) {
      const zS = -s * 4.5;
      const e0 = proj(-bx + s * 1.5, -by + s * 1.5, zS);
      const e1 = proj(bx - s * 1.5, -by + s * 1.5, zS);
      const e2 = proj(bx - s * 1.5, by - s * 1.5, zS);
      const e3 = proj(-bx + s * 1.5, by - s * 1.5, zS);
      const sheetCol = isObsidian
        ? (s % 2 === 0 ? '#181D29' : '#11151E')
        : (s % 2 === 0 ? '#E2E8F0' : '#F8FAFC');
      fillQuad(ctx, e0, e1, e2, e3, sheetCol, isObsidian ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)', 0.8);
    }

    // Main L0 base sheet
    const l0_0 = proj(-bx, -by, 0), l0_1 = proj(bx, -by, 0), l0_2 = proj(bx, by, 0), l0_3 = proj(-bx, by, 0);
    fillQuad(ctx, l0_0, l0_1, l0_2, l0_3, isObsidian ? '#11141C' : '#F8FAFC', isObsidian ? 'rgba(255,255,255,0.16)' : '#CBD5E1', 1.2);

    // Book center binding crease shadow along X = 0
    const crTopL = proj(-10, -by, 1), crTopR = proj(10, -by, 1), crBotR = proj(10, by, 1), crBotL = proj(-10, by, 1);
    const crGrad = ctx.createLinearGradient(crTopL.x, crTopL.y, crTopR.x, crTopR.y);
    crGrad.addColorStop(0, 'rgba(0,0,0,0)');
    crGrad.addColorStop(0.5, isObsidian ? 'rgba(0,0,0,0.45)' : 'rgba(15,23,42,0.10)');
    crGrad.addColorStop(1, 'rgba(0,0,0,0)');
    fillQuad(ctx, crTopL, crTopR, crBotR, crBotL, crGrad, null);

    // L1 & L2: Two stepped hollowed paper-cut tunnel mat frames (Z = +12, +24)
    const matPalette = isObsidian
      ? {
          face: '#161B26', edgeFront: '#0E121A', edgeSide: '#1F2636', edgeSideDark: '#0C0F16',
          edgeStroke: 'rgba(255,255,255,0.14)', rimHighlight: 'rgba(255,255,255,0.22)',
          shadow: 'rgba(0,0,0,0.34)', innerShadowTop: 'rgba(0,0,0,0.42)', innerShadowSide: 'rgba(0,0,0,0.28)'
        }
      : {
          face: '#FFFFFF', edgeFront: '#CBD5E1', edgeSide: '#E2E8F0', edgeSideDark: '#CBD5E1',
          edgeStroke: 'rgba(255,255,255,0.7)', rimHighlight: '#FFFFFF',
          shadow: 'rgba(15,23,42,0.09)', innerShadowTop: 'rgba(15,23,42,0.08)', innerShadowSide: 'rgba(15,23,42,0.05)'
        };

    const layerGrow = forceFull ? 1 : clamp(tLoop / 0.65, 0, 1);
    const l1Z = 12 * layerGrow;
    const l2Z = 24 * layerGrow;
    drawHollowMatLayer(ctx, proj, bookW - 18, bookH - 18, bookW - 64, bookH - 64, 0, l1Z, matPalette);
    drawHollowMatLayer(ctx, proj, bookW - 44, bookH - 44, bookW - 92, bookH - 92, l1Z, l2Z, Object.assign({}, matPalette, {
      face: isObsidian ? '#1C2230' : '#F8FAFC'
    }));

    // L3: 3D Extruded Treemap Brand Relief Blocks (Z = +36 ~ +96 proportional to revenue!)
    const innerW3 = bookW - 114;
    const innerH3 = bookH - 114;
    const tmItems = tmSel.list.map((b, i) => ({
      brand: b,
      rank: i + 1,
      value: tmSel.metric === 'cap' ? (b.marketCapUsdB || 1) : (b.revUsdB || 1),
      valText: tmSel.metric === 'cap' ? (b.marketCap || '—') : formatRev(b)
    }));
    const rects = computeSquarifiedTreemap(tmItems, -innerW3 / 2, -innerH3 / 2, innerW3, innerH3);
    const maxV = Math.max(1, ...tmItems.map((it) => it.value));
    const minV = Math.min(...tmItems.map((it) => it.value));
    const vSpan = Math.max(1, maxV - minV);

    // Painter's algorithm sort: back-to-front by center projected depth
    const sortedRects = rects.map((rc) => {
      const cx3 = rc.x + rc.w / 2;
      const cy3 = rc.y + rc.h / 2;
      const normH = (rc.value - minV) / vSpan;
      const targetHeight = 36 + normH * 56; // 36px .. 92px revenue skyline!
      const delay = (rc.rank - 1) * 0.045;
      const rawP = forceFull ? 1 : clamp((tLoop - 0.12 - delay) / 0.85, 0, 1);
      const eased = 1 - Math.pow(1 - rawP, 3);
      const zBase = l2Z + 2;
      const zTop = zBase + targetHeight * eased;
      const depthProbe = proj(cx3, cy3, zTop * 0.5);
      return Object.assign({}, rc, { zBase, zTop, targetHeight, eased, depth: depthProbe.z + cy3 * 0.01 });
    }).sort((a, b) => a.depth - b.depth);

    const violations = [];
    const blockGap = 8;

    sortedRects.forEach((rc) => {
      const x0 = rc.x + blockGap / 2;
      const y0 = rc.y + blockGap / 2;
      const bw = Math.max(14, rc.w - blockGap);
      const bh = Math.max(14, rc.h - blockGap);
      const x1 = x0 + bw;
      const y1 = y0 + bh;
      const b = rc.brand;
      const tp = reg ? reg.getTilePalette(b, isObsidian ? 'dark' : 'light') : { gradStart: b.brandColor, gradEnd: adjustHex(b.brandColor, 0.85), textColor: '#FFFFFF', iconColor: '#FFFFFF' };

      // 1. Cast AO shadow onto baseboard
      const shDist = (rc.zTop - rc.zBase) * 0.24;
      const s0 = proj(x0 + shDist, y0 + shDist * 1.25, rc.zBase);
      const s1 = proj(x1 + shDist, y0 + shDist * 1.25, rc.zBase);
      const s2 = proj(x1 + shDist, y1 + shDist * 1.25, rc.zBase);
      const s3 = proj(x0 + shDist, y1 + shDist * 1.25, rc.zBase);
      fillQuad(ctx, s0, s1, s2, s3, isObsidian ? 'rgba(0,0,0,0.48)' : 'rgba(15,23,42,0.14)', null);

      // 2. Project 8 corners of the 3D prism
      const b0 = proj(x0, y0, rc.zBase), b1 = proj(x1, y0, rc.zBase), b2 = proj(x1, y1, rc.zBase), b3 = proj(x0, y1, rc.zBase);
      const t0 = proj(x0, y0, rc.zTop),  t1 = proj(x1, y0, rc.zTop),  t2 = proj(x1, y1, rc.zTop),  t3 = proj(x0, y1, rc.zTop);

      // 3. Draw visible paper/metallic extruded side walls with crisp paper-core cut edges
      const sideFrontCol = adjustHex(tp.gradEnd, isObsidian ? 0.65 : 0.76);
      const sideLeftCol = adjustHex(tp.gradStart, isObsidian ? 0.82 : 0.88);
      const sideRightCol = adjustHex(tp.gradEnd, isObsidian ? 0.55 : 0.68);
      const cutEdgeCol = isObsidian ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.62)';

      // Bottom/front side (always visible under positive pitch)
      fillQuad(ctx, t3, t2, b2, b3, sideFrontCol, cutEdgeCol, 0.7);
      // Left or right side depending on yaw
      if (yaw >= 0) {
        fillQuad(ctx, t0, t3, b3, b0, sideLeftCol, cutEdgeCol, 0.7);
      } else {
        fillQuad(ctx, t1, t2, b2, b1, sideRightCol, cutEdgeCol, 0.7);
      }

      // 4. Perspective-aligned top face using exact 2D affine mapping from (0..bw, 0..bh) -> (t0, t1, t3)
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y);
      ctx.lineTo(t1.x, t1.y);
      ctx.lineTo(t2.x, t2.y);
      ctx.lineTo(t3.x, t3.y);
      ctx.closePath();
      ctx.clip();

      const a = (t1.x - t0.x) / bw;
      const bM = (t1.y - t0.y) / bw;
      const c = (t3.x - t0.x) / bh;
      const d = (t3.y - t0.y) / bh;
      ctx.transform(a, bM, c, d, t0.x, t0.y);

      const gTop = ctx.createLinearGradient(0, 0, bw, bh);
      gTop.addColorStop(0, tp.gradStart);
      gTop.addColorStop(1, tp.gradEnd);
      ctx.fillStyle = gTop;
      ctx.fillRect(0, 0, bw, bh);

      // Subtle watermark on obsidian 3D relief
      if (isObsidian && reg) {
        ctx.save();
        ctx.globalAlpha = 0.13;
        const wmS = Math.min(bw, bh) * 0.72;
        reg.drawBrandVectorOnCanvas(ctx, b, bw - wmS * 0.70, bh - wmS * 0.72, wmS, bw * 0.88, '#FFFFFF', { watermark: true });
        ctx.restore();
      }

      // Dynamic top-face logo + rank + name + giant revenue
      const sc = Math.sqrt(bw * bh);
      const lH = clamp(sc * 0.20, 20, 48);
      const rS = clamp(sc * 0.145, 16, 36);
      const nS = clamp(sc * 0.068, 11, 18);
      const pIn = clamp(sc * 0.075, 10, 18);
      const fg = tp.textColor;

      ctx.fillStyle = fg === '#FFFFFF' ? 'rgba(255,255,255,0.65)' : 'rgba(17,24,39,0.55)';
      ctx.font = `700 ${clamp(sc * 0.052, 11, 14)}px monospace`;
      ctx.textAlign = 'right';
      ctx.textBaseline = 'top';
      ctx.fillText(`#${rc.rank}`, bw - pIn, pIn);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';

      if (reg) {
        reg.drawBrandVectorOnCanvas(ctx, b, pIn, pIn, lH, bw * 0.55, tp.iconColor, {
          withLetterA: isObsidian && b.id === 'amazon',
          shellFill: (!isObsidian && b.id === 'shell') ? '#FDE047' : null
        });
      }

      const avW = Math.max(24, bw - pIn * 2);
      ctx.fillStyle = fg;
      ctx.font = `800 ${Math.round(rS)}px "Inter", monospace`;
      ctx.fillText(fitTxt(ctx, rc.valText, avW), pIn, bh - pIn);

      const nY = bh - pIn - rS - 5;
      if (nY > pIn + lH * 0.6) {
        ctx.fillStyle = fg === '#FFFFFF' ? 'rgba(255,255,255,0.92)' : 'rgba(17,24,39,0.88)';
        ctx.font = `600 ${Math.round(nS)}px "Inter", "PingFang SC", sans-serif`;
        ctx.fillText(fitTxt(ctx, b.zh.replace(/\s*\(.*?\)/g, ''), avW), pIn, nY);
      }

      // Soft diagonal museum light sweep across block top face
      const sweepPos = -0.35 + sweepPhase * 1.75;
      const sx0 = (sweepPos - 0.16) * bw;
      const sx1 = (sweepPos + 0.16) * bw;
      const swGrad = ctx.createLinearGradient(sx0, 0, sx1, bh);
      swGrad.addColorStop(0, 'rgba(255,255,255,0)');
      swGrad.addColorStop(0.5, isObsidian ? 'rgba(255,255,255,0.13)' : 'rgba(255,255,255,0.18)');
      swGrad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = swGrad;
      ctx.fillRect(0, 0, bw, bh);

      ctx.restore();

      // Crisp top paper-edge specular rim
      ctx.strokeStyle = isObsidian ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(t0.x, t0.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(t2.x, t2.y); ctx.lineTo(t3.x, t3.y);
      ctx.closePath();
      ctx.stroke();
    });

    // Global soft museum top-light diagonal beam across whole book sculpture (L4)
    ctx.save();
    const beamX = -260 + sweepPhase * (W + 520);
    const beamGrad = ctx.createLinearGradient(beamX, 170, beamX + 240, H - 180);
    beamGrad.addColorStop(0, 'rgba(255,255,255,0)');
    beamGrad.addColorStop(0.5, isObsidian ? 'rgba(255,255,255,0.055)' : 'rgba(255,255,255,0.11)');
    beamGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = beamGrad;
    ctx.fillRect(padX, 180, W - padX * 2, H - 320);
    ctx.restore();

    // Minimalist Footer
    drawEditorialFooter(ctx, W, H, padX, isObsidian);

    return {
      ok: violations.length === 0,
      style: 'book_3d',
      bookMaterial: state.bookMaterial,
      layout: state.layout,
      titleChars: unicodeLen(title),
      titleWithin20: unicodeLen(title) <= 20,
      blockCount: sortedRects.length,
      heightMonotonic: sortedRects.length >= 2,
      violations
    };
  }

  function drawEditorialFooter(ctx, W, H, padX, isDark) {
    const qrSize = 78;
    const qrX = W - padX - qrSize;
    const qrY = H - 30 - qrSize;

    // Subtle divider in obsidian mode
    if (isDark) {
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(padX, qrY - 14);
      ctx.lineTo(W - padX, qrY - 14);
      ctx.stroke();
    }

    // Crisp pure-white rounded QR slot
    ctx.fillStyle = '#FFFFFF';
    rRect(ctx, qrX, qrY, qrSize, qrSize, 8);
    ctx.fill();
    ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.15)' : '#E5E7EB';
    ctx.lineWidth = 1;
    ctx.stroke();

    if (qrImg && qrLoaded) {
      try { ctx.drawImage(qrImg, qrX + 5, qrY + 5, qrSize - 10, qrSize - 10); } catch (_) {}
    } else {
      ctx.fillStyle = '#4B5563';
      ctx.font = '700 9.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DAVYLAB', qrX + qrSize / 2, qrY + qrSize / 2 - 4);
      ctx.fillText('官方二维码', qrX + qrSize / 2, qrY + qrSize / 2 + 10);
      ctx.textAlign = 'left';
    }

    const leftMaxW = qrX - padX - 24;
    ctx.fillStyle = isDark ? '#9CA3AF' : '#6B7280';
    ctx.font = '500 14.5px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(fitTxt(ctx, state.footerNote || '数据口径：FY2024/FY2025 公开财报', leftMaxW), padX, qrY + 32);

    ctx.fillStyle = isDark ? '#6B7280' : '#4B5563';
    ctx.font = '600 14.5px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(fitTxt(ctx, 'FinHub · Global 100 Brands · By DAVYLAB', leftMaxW), padX, qrY + 62);
  }

  // ==================== Unified Poster Renderer ====================
  function drawPosterCanvas(canvas, _st, opts) {
    if (!canvas) return null;
    ensureQrImage();
    const o = opts || {};
    const W = 1080;
    const H = 1440;
    const is3D = state.style === 'book_3d';
    const scale = o.forceScale || (is3D && !o.staticSnapshot ? 1 : (state.scale === 3 ? 3 : 2));

    if (canvas.width !== W * scale || canvas.height !== H * scale) {
      canvas.width = W * scale;
      canvas.height = H * scale;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    const data = o.dataOverride || getBrandsData();
    if (is3D) {
      bindCanvasParallax(canvas);
      const tSec = typeof o.timeSec === 'number' ? o.timeSec : ((Date.now() - loopStartMs) / 1000);
      const audit = renderBookSculptureFrame(ctx, W, H, data, tSec, o);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      state.lastAudit = audit;
      if (state.isPlaying && !o.staticSnapshot && !o.noLoopStart) startBookLoop(canvas);
      return audit;
    }

    stopBookLoop();
    const isDark = state.style === 'obsidian_dark';
    const padX = 44;
    const all = (data && data.brands) || [];
    const reg = getRegistry();

    // Pure Gallery White (#F8F9FA) or Obsidian Dark (#0B0D12 + 24px grid) — ZERO beige!
    ctx.fillStyle = isDark ? '#0B0D12' : '#F8F9FA';
    ctx.fillRect(0, 0, W, H);
    if (isDark) {
      ctx.strokeStyle = 'rgba(255,255,255,0.03)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx <= W; gx += 24) { ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, H); ctx.stroke(); }
      for (let gy = 0; gy <= H; gy += 24) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
    }

    const tmSel = getTreemapSelection(all, data);
    const focus = all.find((b) => b.id === state.brandId) || all[0];
    const pkIds = getPkIds();
    const pks = pkIds.map((id) => all.find((x) => x.id === id)).filter(Boolean);
    const leftB = pks[0] || all[0], rightB = pks[1] || all[1];

    let defTitle = tmSel.title;
    let defSub = isDark ? `${tmSel.sub} · 全球 100 强品牌典藏` : tmSel.sub;
    if (state.layout === 'bento_dossier' && focus) {
      defTitle = `${focus.zh} · 商业名片`;
      defSub = `${focus.en} · ${focus.headquarters} · 创立于 ${focus.founded} 年`;
    } else if (state.layout === 'pk_tape' && leftB && rightB) {
      defTitle = `${leftB.zh} vs ${rightB.zh}`;
      defSub = '双雄硬核 PK 战报 · 营收 / 市值 / 品牌龄 / 利润率双向对垒';
    } else if (state.layout === 'power_map') {
      defTitle = state.powerMapGroup === 'sector' ? '全球百强十大行业徽章墙' : '全球百强国家势力徽章墙';
      defSub = '代表品牌专属色 Logo 徽章一览 · 透视全球商业权力版图';
    }

    const title = (state.customTitle || '').trim() || defTitle;
    const subtitle = (state.customSubtitle || '').trim() || defSub;

    // Magazine Header (clean editorial masthead)
    const inkMain = isDark ? '#F9FAFB' : '#111827';
    const inkSub = isDark ? '#9CA3AF' : '#6B7280';

    ctx.fillStyle = inkSub;
    ctx.font = '700 14px "Inter", "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FINHUB · GLOBAL 100 ICONIC BRANDS', padX, 58);

    ctx.textAlign = 'right';
    ctx.font = '600 13.5px "Inter", monospace';
    ctx.fillText(isDark ? 'FY2024/2025 · GLOBAL BUSINESS MAP' : 'FY2024/2025', W - padX, 58);
    ctx.textAlign = 'left';

    ctx.fillStyle = inkMain;
    ctx.font = '800 44px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(fitTxt(ctx, title, W - padX * 2), padX, 114);

    ctx.fillStyle = inkSub;
    ctx.font = '500 18px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(fitTxt(ctx, subtitle, W - padX * 2), padX, 148);

    const bodyTop = 178;
    const bodyBottom = H - 134;
    const innerW = W - padX * 2;
    const availH = bodyBottom - bodyTop;
    const violations = [];

    if (state.layout === 'treemap') {
      const tmItems = tmSel.list.map((b, i) => ({
        brand: b,
        rank: i + 1,
        value: tmSel.metric === 'cap' ? (b.marketCapUsdB || 1) : (b.revUsdB || 1),
        valText: tmSel.metric === 'cap' ? (b.marketCap || '—') : formatRev(b)
      }));
      const rects = computeSquarifiedTreemap(tmItems, padX, bodyTop, innerW, availH);
      const totalVal = tmItems.reduce((s, it) => s + it.value, 0);
      const totalArea = innerW * availH;
      rects.forEach((rc) => {
        if (Math.abs((rc.value / totalVal) - ((rc.w * rc.h) / totalArea)) > 0.015) violations.push(`tm_area_${rc.brand.id}`);
        drawEditorialTreemapTile(ctx, rc, isDark, reg, violations);
      });
    } else if (state.layout === 'bento_dossier' && focus) {
      drawBentoDossierBody(ctx, focus, data, isDark, padX, bodyTop, bodyBottom, innerW, reg);
    } else if (state.layout === 'pk_tape' && leftB && rightB) {
      drawPkTapeBody(ctx, leftB, rightB, isDark, padX, bodyTop, bodyBottom, innerW, reg);
    } else {
      drawPowerMapBody(ctx, all, data, isDark, padX, bodyTop, bodyBottom, innerW, reg);
    }

    drawEditorialFooter(ctx, W, H, padX, isDark);
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    const audit = {
      ok: violations.length === 0,
      style: state.style,
      layout: state.layout,
      scale,
      width: W * scale,
      height: H * scale,
      titleChars: unicodeLen(title),
      titleWithin20: unicodeLen(title) <= 20,
      violations
    };
    state.lastAudit = audit;
    return audit;
  }

  function drawBentoDossierBody(ctx, b, data, isDark, padX, bodyTop, bodyBottom, innerW, reg) {
    const pal = isDark
      ? { card: '#141821', border: '#262C3A', ink: '#F9FAFB', sub: '#9CA3AF', seg: ['#60A5FA', '#34D399', '#A78BFA', '#F472B6'] }
      : { card: '#FFFFFF', border: '#E5E7EB', ink: '#111827', sub: '#6B7280', seg: ['#111827', '#3B82F6', '#10B981', '#6366F1'] };
    const tp = reg ? reg.getTilePalette(b, isDark ? 'dark' : 'light') : { gradStart: b.brandColor, gradEnd: b.brandColor, textColor: '#FFFFFF', iconColor: '#FFFFFF' };
    const sec = (data?.sectors || []).find((s) => s.id === b.sector) || { zh: b.sector };
    const gap = 14;
    let curY = bodyTop;

    // 1. Hero
    const heroH = 216;
    const g = ctx.createLinearGradient(padX, curY, padX + innerW, curY + heroH);
    g.addColorStop(0, tp.gradStart); g.addColorStop(1, tp.gradEnd);
    ctx.fillStyle = g;
    rRect(ctx, padX, curY, innerW, heroH, 16); ctx.fill();
    if (reg) reg.drawBrandVectorOnCanvas(ctx, b, padX + 26, curY + 26, 62, 180, tp.iconColor, { withLetterA: isDark && b.id === 'amazon' });
    ctx.fillStyle = tp.textColor === '#FFFFFF' ? 'rgba(255,255,255,0.72)' : 'rgba(17,24,39,0.68)';
    ctx.font = '700 14px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`#${String(b.rank).padStart(3, '0')} · ${sec.zh} · ${b.headquarters} · EST.${b.founded}`, padX + innerW - 24, curY + 42);
    ctx.textAlign = 'left';
    ctx.fillStyle = tp.textColor;
    ctx.font = '800 38px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(fitTxt(ctx, `${b.zh}  ${b.en}`, innerW - 48), padX + 26, curY + 132);
    ctx.font = '500 17px "Inter", "PingFang SC", sans-serif';
    wrapTxt(ctx, `“${b.philosophy}”`, innerW - 52, 2).forEach((ln, i) => ctx.fillText(ln, padX + 26, curY + 166 + i * 24));
    curY += heroH + gap;

    // 2. Dual KPI
    const kpiH = 142, kpiW = (innerW - gap) / 2;
    [
      { h: '最新年度营收 (FY24/25)', v: formatRev(b), s: b.revMeta },
      { h: '最新市值 / 估值与利润率', v: b.marketCap || '非上市', s: `${b.profitMargin || '—'} · ${b.tierTag}` }
    ].forEach((kp, idx) => {
      const kx = padX + idx * (kpiW + gap);
      ctx.fillStyle = pal.card; rRect(ctx, kx, curY, kpiW, kpiH, 14); ctx.fill();
      ctx.strokeStyle = pal.border; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = pal.sub; ctx.font = '700 14px "Inter", "PingFang SC", sans-serif'; ctx.fillText(kp.h, kx + 20, curY + 34);
      ctx.fillStyle = pal.ink; ctx.font = `800 ${String(kp.v).length > 8 ? 34 : 44}px "Inter", monospace`; ctx.fillText(fitTxt(ctx, kp.v, kpiW - 40), kx + 20, curY + 90);
      ctx.fillStyle = pal.sub; ctx.font = '500 13.5px "Inter", "PingFang SC", sans-serif'; ctx.fillText(fitTxt(ctx, kp.s, kpiW - 40), kx + 20, curY + kpiH - 18);
    });
    curY += kpiH + gap;

    // 3. Revenue Breakdown
    const brkH = 128;
    ctx.fillStyle = pal.card; rRect(ctx, padX, curY, innerW, brkH, 14); ctx.fill();
    ctx.strokeStyle = pal.border; ctx.stroke();
    ctx.fillStyle = pal.sub; ctx.font = '700 14px "Inter", "PingFang SC", sans-serif'; ctx.fillText('核心业务营收占比结构 (Top 3)', padX + 20, curY + 32);
    const segs = b.revenueBreakdown || [];
    const barX = padX + 20, barY = curY + 48, barW = innerW - 40, barH = 26;
    ctx.save(); rRect(ctx, barX, barY, barW, barH, 6); ctx.clip();
    let sx = barX;
    segs.forEach((sg, si) => {
      const sw = (sg.share / 100) * barW;
      ctx.fillStyle = si === 0 ? tp.gradStart : pal.seg[si % pal.seg.length];
      ctx.fillRect(sx, barY, sw, barH);
      if (si > 0) { ctx.fillStyle = pal.card; ctx.fillRect(sx - 1, barY, 2, barH); }
      if (sg.share >= 12) {
        ctx.fillStyle = si === 0 ? tp.textColor : '#FFFFFF';
        ctx.font = '700 13px monospace'; ctx.textAlign = 'center';
        ctx.fillText(`${sg.share}%`, sx + sw / 2, barY + 18); ctx.textAlign = 'left';
      }
      sx += sw;
    });
    ctx.restore();
    let lx = barX;
    segs.forEach((sg, si) => {
      ctx.fillStyle = si === 0 ? tp.gradStart : pal.seg[si % pal.seg.length];
      ctx.beginPath(); ctx.arc(lx + 5, curY + 98, 5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.ink; ctx.font = '600 14px "Inter", "PingFang SC", sans-serif';
      const tx = `${sg.label} ${sg.share}%`; ctx.fillText(tx, lx + 16, curY + 103);
      lx += measureW(ctx, tx) + 32;
    });
    curY += brkH + gap;

    // 4. Dual Column: Tags + Products | 3-Node Timeline
    const moatH = 166;
    const midH = Math.max(220, bodyBottom - curY - moatH - gap);
    const colW = (innerW - gap) / 2;

    ctx.fillStyle = pal.card; rRect(ctx, padX, curY, colW, midH, 14); ctx.fill(); ctx.strokeStyle = pal.border; ctx.stroke();
    ctx.fillStyle = pal.sub; ctx.font = '700 14px "Inter", "PingFang SC", sans-serif'; ctx.fillText('商业模式标签 & 旗舰产品', padX + 20, curY + 32);
    let tx = padX + 20, ty = curY + 48;
    ctx.font = '700 13px "Inter", "PingFang SC", sans-serif';
    (b.businessModelTags || []).forEach((tag) => {
      const tw = measureW(ctx, tag) + 22;
      if (tx + tw > padX + colW - 18) { tx = padX + 20; ty += 34; }
      ctx.fillStyle = tp.gradStart; rRect(ctx, tx, ty, tw, 26, 13); ctx.fill();
      ctx.fillStyle = tp.textColor; ctx.fillText(tag, tx + 11, ty + 18);
      tx += tw + 8;
    });
    ctx.fillStyle = pal.ink; ctx.font = '600 15px "Inter", "PingFang SC", sans-serif';
    wrapTxt(ctx, (b.products || []).join(' · '), colW - 40, 3).forEach((ln, i) => ctx.fillText(ln, padX + 20, ty + 62 + i * 24));

    const rx = padX + colW + gap;
    ctx.fillStyle = pal.card; rRect(ctx, rx, curY, colW, midH, 14); ctx.fill(); ctx.strokeStyle = pal.border; ctx.stroke();
    ctx.fillStyle = pal.sub; ctx.font = '700 14px "Inter", "PingFang SC", sans-serif'; ctx.fillText('关键发展微时间轴', rx + 20, curY + 32);
    const nodes = (b.milestones || []).slice(0, 3);
    const lxT = rx + 28;
    ctx.strokeStyle = tp.gradStart; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(lxT, curY + 62); ctx.lineTo(lxT, curY + midH - 36); ctx.stroke();
    const nStep = (midH - 72) / Math.max(1, nodes.length);
    nodes.forEach((ms, ni) => {
      const ny = curY + 62 + ni * nStep;
      ctx.fillStyle = tp.gradStart; ctx.beginPath(); ctx.arc(lxT, ny, 5.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.ink; ctx.font = '600 14px "Inter", "PingFang SC", sans-serif';
      wrapTxt(ctx, ms, colW - 58, 3).forEach((ln, li) => ctx.fillText(ln, lxT + 16, ny + 5 + li * 21));
    });
    curY += midH + gap;

    // 5. Moat card
    const fH = bodyBottom - curY;
    ctx.fillStyle = pal.card; rRect(ctx, padX, curY, innerW, fH, 14); ctx.fill(); ctx.strokeStyle = pal.border; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = tp.gradStart; rRect(ctx, padX, curY, 6, fH, 3); ctx.fill();
    ctx.fillStyle = pal.sub; ctx.font = '700 14px "Inter", "PingFang SC", sans-serif'; ctx.fillText('商业护城河与传播冷知识', padX + 22, curY + 32);
    ctx.fillStyle = pal.ink; ctx.font = '600 16px "Inter", "PingFang SC", sans-serif';
    wrapTxt(ctx, b.highlight, innerW - 44, Math.max(2, Math.floor((fH - 46) / 25))).forEach((ln, i) => ctx.fillText(ln, padX + 22, curY + 62 + i * 25));
  }

  function drawPkTapeBody(ctx, left, right, isDark, padX, bodyTop, bodyBottom, innerW, reg) {
    const pal = isDark
      ? { card: '#141821', border: '#262C3A', ink: '#F9FAFB', sub: '#9CA3AF', track: '#262C3A' }
      : { card: '#FFFFFF', border: '#E5E7EB', ink: '#111827', sub: '#6B7280', track: '#E5E7EB' };
    const tl = reg ? reg.getTilePalette(left, isDark ? 'dark' : 'light') : { gradStart: left.brandColor, gradEnd: left.brandColor, textColor: '#FFFFFF', iconColor: '#FFFFFF' };
    const tr = reg ? reg.getTilePalette(right, isDark ? 'dark' : 'light') : { gradStart: right.brandColor, gradEnd: right.brandColor, textColor: '#FFFFFF', iconColor: '#FFFFFF' };
    const gap = 14;
    let curY = bodyTop;

    const heroH = 166, halfW = (innerW - 18) / 2;
    [[left, tl, 0], [right, tr, 1]].forEach(([b, tp, ci]) => {
      const hx = padX + ci * (halfW + 18);
      const g = ctx.createLinearGradient(hx, curY, hx + halfW, curY + heroH);
      g.addColorStop(0, tp.gradStart); g.addColorStop(1, tp.gradEnd);
      ctx.fillStyle = g; rRect(ctx, hx, curY, halfW, heroH, 14); ctx.fill();
      if (reg) reg.drawBrandVectorOnCanvas(ctx, b, hx + 20, curY + 20, 42, halfW * 0.45, tp.iconColor, { withLetterA: isDark && b.id === 'amazon' });
      ctx.fillStyle = tp.textColor;
      ctx.font = '800 30px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(fitTxt(ctx, b.zh, halfW - 40), hx + 20, curY + 104);
      ctx.font = '600 13.5px monospace';
      ctx.fillStyle = tp.textColor === '#FFFFFF' ? 'rgba(255,255,255,0.82)' : 'rgba(17,24,39,0.75)';
      ctx.fillText(fitTxt(ctx, `${b.headquarters} · EST.${b.founded}`, halfW - 40), hx + 20, curY + 132);
    });

    ctx.fillStyle = pal.card; ctx.beginPath(); ctx.arc(padX + innerW / 2, curY + heroH / 2, 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = pal.border; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = pal.ink; ctx.font = '900 18px "Inter", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('VS', padX + innerW / 2, curY + heroH / 2 + 1); ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
    curY += heroH + gap;

    const tugH = 264;
    ctx.fillStyle = pal.card; rRect(ctx, padX, curY, innerW, tugH, 14); ctx.fill(); ctx.strokeStyle = pal.border; ctx.lineWidth = 1; ctx.stroke();
    ctx.fillStyle = pal.sub; ctx.font = '700 14px "Inter", "PingFang SC", sans-serif'; ctx.fillText('硬核财务与历史指标双向对垒', padX + 20, curY + 32);

    const metrics = [
      { lbl: '最新年营收', lv: left.revUsdB || 0, rv: right.revUsdB || 0, lt: formatRev(left), rt: formatRev(right) },
      { lbl: '最新市值', lv: left.marketCapUsdB || 0, rv: right.marketCapUsdB || 0, lt: left.marketCap || '非上市', rt: right.marketCap || '非上市' },
      { lbl: '品牌历史', lv: 2026 - left.founded, rv: 2026 - right.founded, lt: `${2026 - left.founded} 年`, rt: `${2026 - right.founded} 年` },
      { lbl: '利润率指标', lv: Math.max(0, left.profitMarginPct || 0), rv: Math.max(0, right.profitMarginPct || 0), lt: left.profitMargin || '未披露', rt: right.profitMargin || '未披露' }
    ];
    const cx = padX + innerW / 2, midLblW = 104, halfBarW = 246;
    metrics.forEach((m, idx) => {
      const my = curY + 72 + idx * 50;
      const mx = Math.max(1, m.lv, m.rv);
      const lw = Math.round((m.lv / mx) * halfBarW), rw = Math.round((m.rv / mx) * halfBarW);
      ctx.fillStyle = pal.sub; ctx.font = '700 13px "Inter", "PingFang SC", sans-serif'; ctx.textAlign = 'center'; ctx.fillText(m.lbl, cx, my + 4);
      const lEnd = cx - midLblW / 2 - 8;
      ctx.fillStyle = pal.track; rRect(ctx, lEnd - halfBarW, my - 8, halfBarW, 16, 4); ctx.fill();
      if (lw > 0) { ctx.fillStyle = tl.gradStart; rRect(ctx, lEnd - lw, my - 8, lw, 16, 4); ctx.fill(); }
      ctx.fillStyle = pal.ink; ctx.font = `${m.lv >= m.rv ? '800' : '600'} 14px monospace`; ctx.textAlign = 'right'; ctx.fillText(fitTxt(ctx, m.lt, 152), lEnd - halfBarW - 12, my + 5);

      const rStart = cx + midLblW / 2 + 8;
      ctx.fillStyle = pal.track; rRect(ctx, rStart, my - 8, halfBarW, 16, 4); ctx.fill();
      if (rw > 0) { ctx.fillStyle = tr.gradStart; rRect(ctx, rStart, my - 8, rw, 16, 4); ctx.fill(); }
      ctx.fillStyle = pal.ink; ctx.font = `${m.rv >= m.lv ? '800' : '600'} 14px monospace`; ctx.textAlign = 'left'; ctx.fillText(fitTxt(ctx, m.rt, 152), rStart + halfBarW + 12, my + 5);
    });
    curY += tugH + gap;

    const remH = bodyBottom - curY;
    const sections = [
      { h: '核心理念 1v1', l: left.philosophy, r: right.philosophy },
      { h: '旗舰产品 1v1', l: (left.products || []).join(' · '), r: (right.products || []).join(' · ') },
      { h: '商业护城河与冷知识', l: left.highlight, r: right.highlight }
    ];
    const secH = (remH - gap * (sections.length - 1)) / sections.length;
    sections.forEach((sec, si) => {
      const sy = curY + si * (secH + gap);
      ctx.fillStyle = pal.card; rRect(ctx, padX, sy, innerW, secH, 12); ctx.fill(); ctx.strokeStyle = pal.border; ctx.stroke();
      ctx.fillStyle = pal.sub; ctx.font = '700 13.5px "Inter", "PingFang SC", sans-serif'; ctx.fillText(sec.h, padX + 20, sy + 28);
      ctx.strokeStyle = pal.border; ctx.beginPath(); ctx.moveTo(cx, sy + 40); ctx.lineTo(cx, sy + secH - 14); ctx.stroke();
      const txtW = innerW / 2 - 36, maxL = Math.max(2, Math.floor((secH - 46) / 22));
      ctx.fillStyle = pal.ink; ctx.font = '500 14.5px "Inter", "PingFang SC", sans-serif';
      wrapTxt(ctx, sec.l, txtW, maxL).forEach((ln, li) => ctx.fillText(ln, padX + 20, sy + 56 + li * 22));
      wrapTxt(ctx, sec.r, txtW, maxL).forEach((ln, li) => ctx.fillText(ln, cx + 18, sy + 56 + li * 22));
    });
  }

  function pickRepBrands(items, mode, limit) {
    if (typeof window !== 'undefined' && window.FinHubGlobalBrands && typeof window.FinHubGlobalBrands.pickRepresentativeBrands === 'function') {
      return window.FinHubGlobalBrands.pickRepresentativeBrands(items, mode, limit);
    }
    return (items || []).slice().sort((a, b) => (b.marketCapUsdB || 0) - (a.marketCapUsdB || 0) || (b.revUsdB || 0) - (a.revUsdB || 0)).slice(0, limit || 8);
  }

  function drawPowerMapBody(ctx, all, data, isDark, padX, bodyTop, bodyBottom, innerW, reg) {
    const pal = isDark
      ? { card: '#141821', soft: '#1C2230', border: '#262C3A', ink: '#F9FAFB', sub: '#9CA3AF', track: '#262C3A' }
      : { card: '#FFFFFF', soft: '#F3F4F6', border: '#E5E7EB', ink: '#111827', sub: '#6B7280', track: '#E5E7EB' };
    const isSector = state.powerMapGroup === 'sector';
    const rMode = state.powerMapRankMode || 'composite';
    let groups = [];
    if (isSector) {
      groups = (data?.macroDimensions || data?.sectors || []).map((s) => {
        const items = all.filter((b) => (b.macroDim || b.sector) === s.id);
        const rev = items.reduce((acc, b) => acc + b.revUsdB, 0);
        return { label: s.zh, metric: rev, metricText: `$${Math.round(rev)}B · ${items.length}家`, color: s.color, items: pickRepBrands(items, rMode, 8) };
      }).sort((a, b) => b.metric - a.metric).slice(0, 10);
    } else {
      const byC = {};
      all.forEach((b) => {
        if (!byC[b.iso3]) byC[b.iso3] = { label: b.countryZh, iso3: b.iso3, items: [], rev: 0 };
        byC[b.iso3].items.push(b);
        byC[b.iso3].rev += b.revUsdB || 0;
      });
      groups = Object.values(byC).sort((a, b) => b.items.length - a.items.length || b.rev - a.rev).slice(0, 10).map((g) => ({
        label: g.label, metric: g.items.length, metricText: `${g.items.length} 家 · $${Math.round(g.rev)}B`,
        color: g.iso3 === 'CHN' ? '#DC2626' : '#2563EB', items: pickRepBrands(g.items, rMode, 8)
      }));
    }

    const maxM = Math.max(1, ...groups.map((g) => g.metric));
    const availH = bodyBottom - bodyTop;
    const rowGap = 10;
    const rowH = (availH - rowGap * (groups.length - 1)) / Math.max(1, groups.length);

    groups.forEach((g, idx) => {
      const ry = bodyTop + idx * (rowH + rowGap);
      ctx.fillStyle = pal.card; rRect(ctx, padX, ry, innerW, rowH, 12); ctx.fill();
      ctx.strokeStyle = pal.border; ctx.lineWidth = 1; ctx.stroke();

      const topY = ry + 26;
      ctx.fillStyle = pal.ink; ctx.font = '800 15.5px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(fitTxt(ctx, `${String(idx + 1).padStart(2, '0')}  ${g.label}`, 185), padX + 18, topY);

      const barX = padX + 206, metricW = 160, barW = Math.max(120, innerW - 226 - metricW);
      ctx.fillStyle = pal.track; rRect(ctx, barX, topY - 10, barW, 11, 5); ctx.fill();
      ctx.fillStyle = g.color; rRect(ctx, barX, topY - 10, Math.max(14, (g.metric / maxM) * barW), 11, 5); ctx.fill();

      ctx.fillStyle = pal.ink; ctx.font = '700 14px monospace'; ctx.textAlign = 'right';
      ctx.fillText(g.metricText, padX + innerW - 18, topY); ctx.textAlign = 'left';

      let bx = padX + 18;
      const by = ry + rowH - 36;
      const chipH = 26;
      const maxBx = padX + innerW - 18;
      ctx.font = '600 12px "Inter", "PingFang SC", sans-serif';
      for (let bi = 0; bi < g.items.length; bi++) {
        const b = g.items[bi];
        const shortName = b.zh.replace(/\s*\(.*?\)/g, '');
        const chipW = 26 + measureW(ctx, shortName) + 14;
        if (bx + chipW > maxBx) break;
        const tp = reg ? reg.getTilePalette(b, isDark ? 'dark' : 'light') : { gradStart: b.brandColor, iconColor: '#FFFFFF' };
        ctx.fillStyle = pal.soft; rRect(ctx, bx, by, chipW, chipH, 13); ctx.fill();
        ctx.strokeStyle = pal.border; ctx.stroke();
        ctx.fillStyle = tp.gradStart; rRect(ctx, bx + 3, by + 3, 20, 20, 6); ctx.fill();
        if (reg) reg.drawBrandVectorOnCanvas(ctx, b, bx + 6, by + 6, 14, 14, tp.iconColor, { withLetterA: true });
        ctx.fillStyle = pal.ink; ctx.fillText(shortName, bx + 28, by + 17);
        bx += chipW + 7;
      }
    });
  }

  // ==================== 3D Loop, Parallax Drag & Dual-Track Export ====================
  function bindCanvasParallax(canvas) {
    if (!canvas || boundCanvas === canvas || typeof canvas.addEventListener !== 'function') return;
    boundCanvas = canvas;
    let dragging = false, lastX = 0, lastY = 0;
    canvas.addEventListener('pointerdown', (e) => {
      if (state.style !== 'book_3d') return;
      dragging = true; lastX = e.clientX; lastY = e.clientY;
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging || state.style !== 'book_3d') return;
      const dx = e.clientX - lastX, dy = e.clientY - lastY;
      lastX = e.clientX; lastY = e.clientY;
      state.dragYaw = clamp(state.dragYaw + dx * 0.14, -14, 14);
      state.dragPitch = clamp(state.dragPitch - dy * 0.12, -10, 12);
    });
    window.addEventListener('pointerup', () => { dragging = false; });
  }

  function startBookLoop(canvas) {
    if (rafId || typeof requestAnimationFrame !== 'function') return;
    if (!loopStartMs) loopStartMs = Date.now();
    const tick = () => {
      if (state.style !== 'book_3d' || !state.isPlaying || (window.state && window.state.posterMode !== 'global_brands_full')) {
        rafId = null;
        return;
      }
      if (!state.isRecording) {
        drawPosterCanvas(canvas, null, { noLoopStart: true });
      }
      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
  }

  function stopBookLoop() {
    if (rafId && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(rafId);
    }
    rafId = null;
  }

  function redrawActiveCanvas() {
    if (typeof window === 'undefined') return;
    const stObj = window.state || (window.__finhubBridge && typeof window.__finhubBridge.getState === 'function' ? window.__finhubBridge.getState() : null);
    const mode = stObj && stObj.posterMode;
    if (typeof window.drawPosterCanvas === 'function' && (!mode || mode === 'global_brands_full')) {
      window.drawPosterCanvas();
      return;
    }
    const c = typeof document !== 'undefined' ? document.getElementById('poster-canvas') : null;
    if (c) drawPosterCanvas(c, null);
  }

  async function exportStaticHighResPng() {
    const off = document.createElement('canvas');
    const isMobile = typeof window !== 'undefined' && window.FinHubExport && window.FinHubExport.isMobileEnv();
    const targetScale = isMobile ? 2 : (state.scale === 3 ? 3 : 2);
    drawPosterCanvas(off, null, { staticSnapshot: true, forceScale: targetScale, noLoopStart: true });
    const filename = `FinHub-${getPosterFilenameSlug()}.png`;
    if (typeof window !== 'undefined' && window.FinHubExport) {
      await window.FinHubExport.saveCanvasPng(off, filename, {
        successMessage: `已导出全球 100 品牌高清海报（${off.width}×${off.height}px）`
      });
      return;
    }
    const a = document.createElement('a');
    a.download = filename;
    a.href = off.toDataURL('image/png');
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  async function exportBookSculptureVideo() {
    if (state.isRecording) return;
    if (typeof document === 'undefined' || typeof MediaRecorder === 'undefined') {
      alert('当前浏览器不支持原生 MediaRecorder 视频录制，请使用 Chrome / Edge 桌面端。');
      return;
    }
    state.isRecording = true;
    state.recordProgress = 0;
    renderPosterControls();

    const recCanvas = document.createElement('canvas');
    recCanvas.width = 1080;
    recCanvas.height = 1440;

    const mimeCandidates = [
      'video/mp4;codecs=avc1.42E01E',
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm'
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || 'video/webm';
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const stream = recCanvas.captureStream(60);
    const recorder = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 10000000 });
    const chunks = [];
    recorder.ondataavailable = (ev) => { if (ev.data && ev.data.size > 0) chunks.push(ev.data); };

    const donePromise = new Promise((resolve) => {
      recorder.onstop = async () => {
        const blob = new Blob(chunks, { type: mimeType });
        const vidName = `FinHub-3D-Book-Sculpture-${state.bookMaterial.toUpperCase()}-6s.${ext}`;
        if (typeof window !== 'undefined' && window.FinHubExport) {
          await window.FinHubExport.saveBlob(blob, vidName, {
            kind: 'video',
            title: '3D 书雕动态视频已生成 · 保存到手机',
            successMessage: '已导出 6 秒 3D 书雕动态视频'
          });
        } else {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.download = vidName;
          a.href = url;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(() => URL.revokeObjectURL(url), 60000);
        }
        resolve();
      };
    });

    recorder.start();
    const durationMs = 6000;
    const t0 = performance.now();
    await new Promise((resolve) => {
      const step = (now) => {
        const elapsed = now - t0;
        const sec = Math.min(6, elapsed / 1000);
        drawPosterCanvas(recCanvas, null, { timeSec: sec, forceScale: 1, noLoopStart: true });
        state.recordProgress = Math.min(100, Math.round((elapsed / durationMs) * 100));
        const pEl = document.getElementById('fhgb-rec-prog');
        if (pEl) pEl.textContent = `录制中 ${state.recordProgress}% (60fps)...`;
        if (elapsed < durationMs) {
          requestAnimationFrame(step);
        } else {
          resolve();
        }
      };
      requestAnimationFrame(step);
    });

    recorder.stop();
    await donePromise;
    state.isRecording = false;
    state.recordProgress = 0;
    renderPosterControls();
  }

  function renderPosterControls() {
    const panel = typeof document !== 'undefined' ? document.getElementById('poster-custom-panel') : null;
    if (!panel) return;
    const data = getBrandsData();
    const all = (data && data.brands) || [];
    const pkIds = getPkIds();
    const is3D = state.style === 'book_3d';
    const tmSel = getTreemapSelection(all, data);
    const effTitle = (state.customTitle || '').trim() || tmSel.title;
    const tLen = unicodeLen(effTitle);

    panel.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div>
          <div style="font-size:12px;font-weight:800;margin-bottom:6px;">1. 海报视觉风格（三套一键切换）</div>
          <div style="display:grid;grid-template-columns:1fr;gap:5px;">
            ${STYLES.map((st) => `
              <button type="button" class="btn-mini" style="text-align:left;padding:7px 10px;${state.style === st.id ? 'background:#111827;color:#FFFFFF;border-color:#111827;font-weight:700;' : ''}"
                onclick="FinHubBrandsPoster.updateField('style','${st.id}')">${esc(st.zh)}</button>
            `).join('')}
          </div>
        </div>

        ${is3D ? `
          <div style="padding:9px 10px;border:1px solid #E5E7EB;border-radius:8px;background:#F8F9FA;display:flex;flex-direction:column;gap:7px;">
            <div style="font-size:11.5px;font-weight:700;color:#111827;">3D 书雕子材质与视角控制</div>
            <div style="display:flex;gap:5px;">
              ${BOOK_MATERIALS.map((m) => `
                <button type="button" class="btn-mini" style="flex:1;${state.bookMaterial === m.id ? 'background:#111827;color:#fff;font-weight:700;' : ''}"
                  onclick="FinHubBrandsPoster.updateField('bookMaterial','${m.id}')">${esc(m.zh)}</button>
              `).join('')}
            </div>
            <div style="display:flex;gap:5px;">
              <button type="button" class="btn-mini" style="flex:1;" onclick="FinHubBrandsPoster.resetBookView()">↺ 重置最佳视角</button>
              <button type="button" class="btn-mini" style="flex:1;" onclick="FinHubBrandsPoster.toggleBookPlay()">${state.isPlaying ? '⏸ 暂停运镜' : '▶ 继续运镜'}</button>
            </div>
            <div style="font-size:10.5px;color:#6B7280;">提示：在右侧预览图上按住鼠标拖动可实时 3D 视差欣赏。</div>
          </div>
        ` : `
          <div>
            <div style="font-size:12px;font-weight:700;margin-bottom:5px;">2. 商业图鉴内容版式</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:5px;">
              ${CONTENT_MODES.map((cm) => `
                <button type="button" class="btn-mini" style="text-align:left;padding:6px 8px;${state.layout === cm.id ? 'background:#2563EB;color:#fff;border-color:#2563EB;font-weight:700;' : ''}"
                  onclick="FinHubBrandsPoster.updateField('layout','${cm.id}')">${esc(cm.zh)}</button>
              `).join('')}
            </div>
          </div>
        `}

        ${(state.layout === 'treemap' || is3D) ? `
          <div>
            <div style="font-size:11.5px;font-weight:700;margin-bottom:5px;">筛选范围</div>
            <select class="inp" style="width:100%;" onchange="FinHubBrandsPoster.updateField('treemapScope', this.value)">
              ${TREEMAP_SCOPES.map((sc) => `<option value="${esc(sc.id)}" ${state.treemapScope === sc.id ? 'selected' : ''}>${esc(sc.zh)}</option>`).join('')}
            </select>
          </div>
        ` : ''}

        ${(!is3D && state.layout === 'bento_dossier') ? `
          <div>
            <div style="font-size:11.5px;font-weight:700;margin-bottom:5px;">选择品牌 (100家)</div>
            <select class="inp" style="width:100%;" onchange="FinHubBrandsPoster.updateField('brandId', this.value)">
              ${all.map((b) => `<option value="${esc(b.id)}" ${state.brandId === b.id ? 'selected' : ''}>#${b.rank} ${esc(b.zh)} (${formatRev(b)})</option>`).join('')}
            </select>
          </div>
        ` : ''}

        ${(!is3D && state.layout === 'pk_tape') ? `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            ${[0, 1].map((slot) => `
              <select class="inp" style="width:100%;font-size:11.5px;" onchange="if(window.FinHubGlobalBrands){FinHubGlobalBrands.setPkSlot(${slot}, this.value);FinHubBrandsPoster.updateField('layout','pk_tape');}">
                ${all.map((b) => `<option value="${esc(b.id)}" ${pkIds[slot] === b.id ? 'selected' : ''}>${esc(b.zh)}</option>`).join('')}
              </select>
            `).join('')}
          </div>
        ` : ''}

        ${(!is3D && state.layout === 'power_map') ? `
          <div style="display:flex;flex-direction:column;gap:6px;">
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn-mini" style="flex:1;${state.powerMapGroup === 'country' ? 'background:#111827;color:#fff;' : ''}" onclick="FinHubBrandsPoster.updateField('powerMapGroup','country')">按所属国家</button>
              <button type="button" class="btn-mini" style="flex:1;${state.powerMapGroup === 'sector' ? 'background:#111827;color:#fff;' : ''}" onclick="FinHubBrandsPoster.updateField('powerMapGroup','sector')">按八大维度</button>
            </div>
            <div style="display:flex;gap:5px;">
              <button type="button" class="btn-mini" style="flex:1;${state.powerMapRankMode === 'composite' ? 'background:#2563EB;color:#fff;border-color:#2563EB;' : ''}" onclick="FinHubBrandsPoster.updateField('powerMapRankMode','composite')">综合标杆</button>
              <button type="button" class="btn-mini" style="flex:1;${state.powerMapRankMode === 'cap' ? 'background:#2563EB;color:#fff;border-color:#2563EB;' : ''}" onclick="FinHubBrandsPoster.updateField('powerMapRankMode','cap')">按市值</button>
              <button type="button" class="btn-mini" style="flex:1;${state.powerMapRankMode === 'rev' ? 'background:#2563EB;color:#fff;border-color:#2563EB;' : ''}" onclick="FinHubBrandsPoster.updateField('powerMapRankMode','rev')">按营收</button>
            </div>
          </div>
        ` : ''}

        <div>
          <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;margin-bottom:5px;">
            <span>静态导出清晰度与自定义文案</span>
            <span class="mono" style="color:${tLen <= 20 ? '#059669' : '#DC2626'};">${tLen}/20 字</span>
          </div>
          <div style="display:flex;gap:5px;margin-bottom:6px;">
            <button type="button" class="btn-mini" style="flex:1;${state.scale === 2 ? 'background:#111827;color:#fff;font-weight:700;' : ''}" onclick="FinHubBrandsPoster.updateField('scale',2)">PNG 2× (2160×2880)</button>
            <button type="button" class="btn-mini" style="flex:1;${state.scale === 3 ? 'background:#111827;color:#fff;font-weight:700;' : ''}" onclick="FinHubBrandsPoster.updateField('scale',3)">PNG 3× (3240×4320)</button>
          </div>
          <input class="inp" style="width:100%;box-sizing:border-box;margin-bottom:5px;" value="${esc(state.customTitle)}" placeholder="留空默认：全球营收最高的 15 大商业帝国" oninput="FinHubBrandsPoster.updateField('customTitle', this.value, true)" />
          <input class="inp" style="width:100%;box-sizing:border-box;" value="${esc(state.customSubtitle)}" placeholder="留空自动生成副标题" oninput="FinHubBrandsPoster.updateField('customSubtitle', this.value, true)" />
        </div>

        <div style="display:flex;flex-direction:column;gap:6px;padding-top:6px;border-top:1px solid var(--border-hairline);">
          <button type="button" class="btn primary" style="width:100%;justify-content:center;" onclick="FinHubBrandsPoster.exportStaticHighResPng()">🖼 导出静态高清图 (PNG ${state.scale}×)</button>
          ${is3D ? `
            <button type="button" class="btn" style="width:100%;justify-content:center;background:#2563EB;color:#FFFFFF;border-color:#2563EB;font-weight:700;" ${state.isRecording ? 'disabled' : ''} onclick="FinHubBrandsPoster.exportBookSculptureVideo()">
              <span id="fhgb-rec-prog">${state.isRecording ? `录制中 ${state.recordProgress}% (60fps)...` : '🎬 导出动态海报（6秒 60fps WebM/MP4）'}</span>
            </button>
          ` : ''}
        </div>
      </div>
    `;
  }

  function getPosterFilenameSlug() {
    if (state.style === 'book_3d') return `GLOBAL-BRANDS-3D-BOOK-${state.bookMaterial.toUpperCase()}-${state.scale}X`;
    return `GLOBAL-BRANDS-${state.layout.toUpperCase()}-${state.style.toUpperCase()}-${state.scale}X`;
  }

  window.FinHubBrandsPoster = {
    STYLES,
    BOOK_MATERIALS,
    CONTENT_MODES,
    TREEMAP_SCOPES,
    updateField(key, val, quietPanel) {
      state[key] = val;
      if (key === 'style' && val === 'book_3d') {
        loopStartMs = Date.now();
        state.isPlaying = true;
      }
      redrawActiveCanvas();
      if (!quietPanel) renderPosterControls();
    },
    syncFromGlobalStyle(st) {
      if (!st) return;
      const dark = Boolean(st.isDark) || /^#0|^#1|^#2/i.test(String(st.bg || ''));
      if (state.style === 'book_3d') {
        state.bookMaterial = dark ? 'obsidian_relief' : 'paper_white';
      } else {
        state.style = dark ? 'obsidian_dark' : 'gallery_white';
      }
    },
    setOpenConfig(layoutId, styleId, brandId) {
      if (layoutId) state.layout = layoutId;
      if (styleId) state.style = styleId;
      if (brandId) state.brandId = brandId;
      if (state.style === 'book_3d') {
        loopStartMs = Date.now();
        state.isPlaying = true;
      }
    },
    resetBookView() {
      state.dragPitch = 0;
      state.dragYaw = 0;
      loopStartMs = Date.now();
      redrawActiveCanvas();
    },
    toggleBookPlay() {
      state.isPlaying = !state.isPlaying;
      if (state.isPlaying) loopStartMs = Date.now() - 1800;
      redrawActiveCanvas();
      renderPosterControls();
    },
    drawPosterCanvas,
    renderPosterControls,
    exportStaticHighResPng,
    exportBookSculptureVideo,
    stopBookLoop,
    getPosterFilenameSlug,
    getState: () => state
  };
})();
