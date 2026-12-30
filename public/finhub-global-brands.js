/* ==========================================================================
   FinHub Global 100 Iconic Brands Compendium V2.0
   Bloomberg Businessweek / Apple Keynote Aesthetic (Zero Beige / Dual Theme)
   - Gallery White (#F8F9FA / #FFFFFF / #E5E7EB) & Obsidian Dark (#0B0D12 / #141821)
   - CORS-Safe Multi-Fallback BrandLogo (Simple Icons -> Favicon -> Vector Monogram)
   - 12-Dimension Commercial Dossier + Squarified Treemap + Bento + PK Tape + Power Map
   - 3:4 Social Poster Engine (2x / 3x Retina PNG Export + Built-in Geometric Auditor)
   ========================================================================== */
(function () {
  'use strict';

  const ROOT_ID = 'global-brands-module-root';
  const STYLE_ID = 'fhgb-scoped-styles-v2';
  const SEARCH_ID = 'fhgb-search-input';
  const THEME_KEY = 'finhub_gb_theme_v2';
  const DATA_URL = '/data/global-brands-100.json';
  const F500_URL = '/data/fortune-global-500.json';
  const F500_SEARCH_ID = 'fhgb-f500-search';
  const QR_URL = '/assets/wechat-official-qr.webp';

  const THEMES = {
    light: {
      id: 'light', zh: '画廊极简白', en: 'Gallery White',
      canvas: '#F8F9FA', card: '#FFFFFF', soft: '#F3F4F6', border: '#E5E7EB',
      ink: '#111827', sub: '#6B7280', muted: '#9CA3AF', track: '#E5E7EB',
      accent: '#111827', chipBg: '#F3F4F6', chipInk: '#374151',
      segColors: ['#111827', '#3B82F6', '#10B981', '#6366F1']
    },
    dark: {
      id: 'dark', zh: '深邃金融黑', en: 'Obsidian Dark',
      canvas: '#0B0D12', card: '#141821', soft: '#1C2230', border: '#262C3A',
      ink: '#F9FAFB', sub: '#9CA3AF', muted: '#6B7280', track: '#262C3A',
      accent: '#F9FAFB', chipBg: '#1C2230', chipInk: '#D1D5DB',
      segColors: ['#60A5FA', '#34D399', '#A78BFA', '#F472B6']
    }
  };

  const ERA_BUCKETS = [
    { id: 'all',    zh: '全部年代',           min: 0,    max: 9999 },
    { id: 'c19',    zh: '1900 以前 (百年世家)', min: 0,    max: 1899 },
    { id: 'e1949',  zh: '1900–1949 (工业黄金)', min: 1900, max: 1949 },
    { id: 'e1989',  zh: '1950–1989 (全球消费)', min: 1950, max: 1989 },
    { id: 'modern', zh: '1990 至今 (数字/AI)', min: 1990, max: 2030 }
  ];

  const POSTER_LAYOUTS = [
    { id: 'treemap',       zh: '🟥 模式 A：矩形树图矩阵', defaultTitle: '全球百强品牌营收版图' },
    { id: 'bento_dossier', zh: '🪪 模式 B：单品牌 Bento 名片', defaultTitle: '传奇品牌商业名片' },
    { id: 'pk_tape',       zh: '⚔️ 模式 C：双雄硬核 PK 战报', defaultTitle: '全球顶级品牌硬核对决' },
    { id: 'power_map',     zh: '🌍 模式 D：国家/行业徽章墙', defaultTitle: '全球百强品牌势力图谱' }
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

  const POSTER_FORMATS = [
    { id: 'xhs_34', zh: '3:4 小绿书 / 小红书 (1080×1440)', w: 1080, h: 1440 }
  ];

  function loadInitialTheme() {
    if (typeof window !== 'undefined' && window.FinHubPerf && typeof window.FinHubPerf.isDarkTheme === 'function') {
      return window.FinHubPerf.isDarkTheme() ? 'dark' : 'light';
    }
    const b = typeof document !== 'undefined' ? document.body : null;
    const host = b && b.getAttribute('data-theme');
    if (host === 'evening' || host === 'wallstreet' || host === 'obsidian') return 'dark';
    return 'light';
  }

  const gbState = {
    initialized: false,
    loaded: false,
    loading: false,
    error: null,
    data: null,
    theme: loadInitialTheme(), // 'light' (Gallery White) | 'dark' (Obsidian Dark)
    tab: 'gallery',            // gallery | matrix | timeline | pk
    searchQuery: '',
    sectorFilter: 'all',
    macroDimFilter: 'all',
    countryFilter: 'all',
    eraFilter: 'all',
    sortKey: 'rank_asc',       // rank_asc | rev_desc | cap_desc | founded_asc | name_zh
    badgeSortMode: 'composite',// composite | cap | rev
    detailId: null,
    pkIds: ['apple', 'huawei'],
    // Fortune Global 500 collapsible benchmark (collapsed by default!)
    f500Expanded: false,
    f500Loaded: false,
    f500Loading: false,
    f500Error: null,
    f500Data: null,
    f500Query: '',
    f500Country: 'all',
    f500Dim: 'all',
    f500Sort: 'rank_asc',
    poster: {
      layout: 'treemap',       // treemap | bento_dossier | pk_tape | power_map
      format: 'xhs_34',
      theme: 'light',          // light | dark
      scale: 2,                // 2 (2x) | 3 (3x)
      treemapScope: 'top15_rev',
      powerMapGroup: 'country', // country | sector
      brandId: 'apple',
      customTitle: '',
      customSubtitle: '',
      footerNote: '数据口径：FY2024/FY2025 公开财报（非上市按官方披露/估算）',
      lastAudit: null
    }
  };

  let isSearchComposing = false;
  let isF500Composing = false;
  let qrImg = null;
  let qrLoaded = false;
  const logoCache = new Map(); // key: `${slug}:${hex}` -> { status: 'loading'|'ok'|'fail', img: Image|null }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function unicodeLen(str) {
    return Array.from(String(str || '')).length;
  }

  function brandMonogram(b) {
    const en = String((b && b.en) || '').replace(/\(.*?\)/g, '').trim();
    const parts = en.split(/[\s&-]+/).filter(Boolean);
    if (parts.length >= 2 && parts[0].length >= 1 && parts[1].length >= 1) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    if (en.length >= 2) return en.slice(0, 2).toUpperCase();
    return String((b && b.zh) || 'B').slice(0, 1);
  }

  function ensureQrImage() {
    if (qrImg || typeof Image === 'undefined') return;
    qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.onload = () => {
      qrLoaded = true;
      triggerPosterRedraw();
    };
    qrImg.src = QR_URL;
  }

  function triggerPosterRedraw() {
    if (typeof window !== 'undefined' && window.state && window.state.posterMode === 'global_brands_full' && typeof window.drawPosterCanvas === 'function') {
      window.drawPosterCanvas();
    }
  }

  // CORS-safe logo prefetcher for Canvas export: fetches Simple Icons SVG text & converts to inline Base64 DataURL
  function prefetchLogoForCanvas(b, iconHex) {
    if (!b || !b.logoSlug || typeof fetch !== 'function' || typeof Image === 'undefined') return null;
    const cleanHex = String(iconHex || '#FFFFFF').replace('#', '').toLowerCase();
    const key = `${b.logoSlug}:${cleanHex}`;
    const cached = logoCache.get(key);
    if (cached) return cached.status === 'ok' ? cached.img : null;

    logoCache.set(key, { status: 'loading', img: null });
    const url = `https://cdn.simpleicons.org/${encodeURIComponent(b.logoSlug)}/${cleanHex}`;
    fetch(url, { mode: 'cors' })
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error('HTTP ' + res.status))))
      .then((svgText) => {
        if (!svgText || !svgText.includes('<svg')) throw new Error('Not SVG');
        const b64 = typeof btoa === 'function'
          ? btoa(unescape(encodeURIComponent(svgText)))
          : Buffer.from(svgText, 'utf8').toString('base64');
        const dataUrl = `data:image/svg+xml;base64,${b64}`;
        const img = new Image();
        img.onload = () => {
          logoCache.set(key, { status: 'ok', img });
          triggerPosterRedraw();
        };
        img.onerror = () => {
          logoCache.set(key, { status: 'fail', img: null });
        };
        img.src = dataUrl;
      })
      .catch(() => {
        logoCache.set(key, { status: 'fail', img: null });
      });
    return null;
  }

  // Universal DOM <BrandLogo /> component with inline SVG priority + 3-tier fallback (Inline SVG -> Simple Icons -> Favicon -> Monogram)
  function renderBrandLogoHtml(b, size, opts) {
    const o = opts || {};
    const sz = size || 36;
    const radius = o.radius != null ? o.radius : Math.max(6, Math.round(sz * 0.24));
    const bg = o.transparent ? 'transparent' : (b.brandColor || '#111827');
    const fg = o.iconColor || b.textColor || '#FFFFFF';
    const fgHex = fg.replace('#', '');
    const mono = brandMonogram(b);
    const fontSize = Math.max(10, Math.round(sz * 0.36));
    const iconPad = Math.max(4, Math.round(sz * 0.2));
    const iconSize = Math.max(12, sz - iconPad * 2);
    const borderStyle = o.transparent ? '' : 'box-shadow:inset 0 0 0 1px rgba(255,255,255,0.14);';

    // Priority 0: Built-in Zero-CORS inline vector SVG registry (Top 50 brands)
    const reg = typeof window !== 'undefined' ? window.FinHubBrandSvgRegistry : null;
    if (reg && reg.hasInlineMark(b.id)) {
      const svgMarkup = reg.getSvgMarkup(b.id, iconSize, iconSize);
      if (svgMarkup) {
        return `<span class="fhgb-logo-badge" style="width:${sz}px;height:${sz}px;border-radius:${radius}px;background:${bg};color:${fg};${borderStyle}" title="${esc(b.zh)} (${esc(b.en)})">${svgMarkup}</span>`;
      }
    }

    const primaryUrl = b.logoSlug ? `https://cdn.simpleicons.org/${encodeURIComponent(b.logoSlug)}/${fgHex}` : '';
    const fallbackUrl = b.domain ? `https://www.google.com/s2/favicons?domain=${encodeURIComponent(b.domain)}&sz=128` : '';

    let imgTag = '';
    if (primaryUrl) {
      const onErr = fallbackUrl
        ? `if(!this.dataset.fb){this.dataset.fb='1';this.src='${esc(fallbackUrl)}';this.style.borderRadius='4px';}else{this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';}`
        : `this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';`;
      imgTag = `<img src="${esc(primaryUrl)}" alt="${esc(b.zh)}" width="${iconSize}" height="${iconSize}" loading="lazy" crossorigin="anonymous" style="width:${iconSize}px;height:${iconSize}px;object-fit:contain;display:block;" onerror="${onErr}" />`;
    } else if (fallbackUrl) {
      const onErr = `this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='flex';`;
      imgTag = `<img src="${esc(fallbackUrl)}" alt="${esc(b.zh)}" width="${iconSize}" height="${iconSize}" loading="lazy" crossorigin="anonymous" style="width:${iconSize}px;height:${iconSize}px;object-fit:contain;border-radius:4px;background:rgba(255,255,255,0.92);padding:2px;box-sizing:border-box;display:block;" onerror="${onErr}" />`;
    }

    const monoDisplay = imgTag ? 'none' : 'flex';
    return `<span class="fhgb-logo-badge" style="width:${sz}px;height:${sz}px;border-radius:${radius}px;background:${bg};color:${fg};${borderStyle}" title="${esc(b.zh)} (${esc(b.en)})">${imgTag}<span class="fhgb-logo-mono" style="display:${monoDisplay};font-size:${fontSize}px;color:${fg};">${esc(mono)}</span></span>`;
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .fhgb-shell {
        --gb-canvas: var(--bg-canvas, #F8F9FA);
        --gb-card: var(--bg-card, #FFFFFF);
        --gb-soft: var(--bg-subtle, #F3F4F6);
        --gb-border: var(--border-hairline, #E5E7EB);
        --gb-ink: var(--ink-primary, #111827);
        --gb-sub: var(--ink-secondary, #6B7280);
        --gb-muted: var(--ink-muted, #9CA3AF);
        --gb-accent: var(--accent-macro, #111827);
        background: var(--gb-canvas);
        color: var(--gb-ink);
        border: 1px solid var(--gb-border);
        border-radius: 14px;
        padding: 18px;
        display: flex;
        flex-direction: column;
        gap: 16px;
        font-family: var(--font-sans, "Inter", "SF Pro Display", "PingFang SC", "Microsoft YaHei", -apple-system, sans-serif);
      }
      /* Manual dark override inside light global themes */
      .fhgb-shell[data-theme="dark"] {
        --gb-canvas: #121417;
        --gb-card: #1B1F26;
        --gb-soft: #242933;
        --gb-border: #2D323D;
        --gb-ink: #ECEAE4;
        --gb-sub: #A9A49B;
        --gb-muted: #767169;
        --gb-accent: #C98A5B;
      }
      /* When site itself is on a dark palette, inherit exact site tokens */
      body[data-theme="evening"] .fhgb-shell[data-theme="dark"],
      body[data-theme="wallstreet"] .fhgb-shell[data-theme="dark"],
      body[data-theme="obsidian"] .fhgb-shell[data-theme="dark"] {
        --gb-canvas: var(--bg-canvas);
        --gb-card: var(--bg-card);
        --gb-soft: var(--bg-subtle);
        --gb-border: var(--border-hairline);
        --gb-ink: var(--ink-primary);
        --gb-sub: var(--ink-secondary);
        --gb-muted: var(--ink-muted);
        --gb-accent: var(--accent-macro);
      }
      .fhgb-num { font-variant-numeric: tabular-nums; font-feature-settings: "tnum" 1; }
      .fhgb-logo-badge { display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; overflow: hidden; user-select: none; }
      .fhgb-logo-mono { width: 100%; height: 100%; align-items: center; justify-content: center; font-weight: 800; letter-spacing: -0.03em; line-height: 1; }
      .fhgb-top-bar { display: flex; justify-content: space-between; align-items: center; gap: 12px; flex-wrap: wrap; padding-bottom: 12px; border-bottom: 1px solid var(--gb-border); }
      .fhgb-editorial-kicker { font-size: 11px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--gb-sub); }
      .fhgb-editorial-title { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; color: var(--gb-ink); margin: 2px 0 0; }
      .fhgb-theme-toggle { display: inline-flex; background: var(--gb-soft); border: 1px solid var(--gb-border); border-radius: 999px; padding: 3px; gap: 2px; }
      .fhgb-theme-btn { border: 0; background: transparent; color: var(--gb-sub); font-size: 11.5px; font-weight: 600; padding: 5px 11px; border-radius: 999px; cursor: pointer; transition: all .15s; }
      .fhgb-theme-btn.active { background: var(--gb-card); color: var(--gb-ink); box-shadow: 0 1px 3px rgba(0,0,0,0.12); }
      .fhgb-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(170px, 1fr)); gap: 12px; }
      .fhgb-kpi { background: var(--gb-card); border: 1px solid var(--gb-border); border-radius: 12px; padding: 14px 16px; }
      .fhgb-kpi-l { font-size: 11.5px; font-weight: 600; color: var(--gb-sub); }
      .fhgb-kpi-v { font-size: 28px; font-weight: 800; letter-spacing: -0.03em; color: var(--gb-ink); margin-top: 4px; line-height: 1.1; }
      .fhgb-kpi-s { font-size: 11px; color: var(--gb-muted); margin-top: 5px; }
      .fhgb-tabs { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; }
      .fhgb-tab-group { display: flex; flex-wrap: wrap; gap: 6px; }
      .fhgb-tab { border: 1px solid var(--gb-border); background: var(--gb-card); color: var(--gb-sub); padding: 7px 14px; border-radius: 999px; font-size: 12.5px; font-weight: 600; cursor: pointer; transition: all .15s; }
      .fhgb-tab:hover { border-color: var(--gb-ink); color: var(--gb-ink); }
      .fhgb-tab.active { background: var(--gb-ink); color: var(--gb-canvas); border-color: var(--gb-ink); }
      .fhgb-btn { border: 1px solid var(--gb-border); background: var(--gb-card); color: var(--gb-ink); padding: 6px 12px; border-radius: 8px; font-size: 12px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 5px; }
      .fhgb-btn:hover { border-color: var(--gb-ink); }
      .fhgb-btn.primary { background: var(--gb-accent); color: #FFFFFF; border-color: var(--gb-accent); }
      .fhgb-shell[data-theme="dark"] .fhgb-btn.primary { background: var(--gb-accent); color: #111315; border-color: var(--gb-accent); }
      .fhgb-toolbar { background: var(--gb-card); border: 1px solid var(--gb-border); border-radius: 12px; padding: 13px 15px; display: flex; flex-direction: column; gap: 10px; }
      .fhgb-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; }
      .fhgb-search { flex: 1; min-width: 240px; max-width: 440px; padding: 7px 12px; font-size: 12.5px; border: 1px solid var(--gb-border); border-radius: 8px; background: var(--gb-canvas); color: var(--gb-ink); outline: none; }
      .fhgb-search:focus { border-color: var(--gb-ink); }
      .fhgb-select { padding: 6px 10px; font-size: 12px; border: 1px solid var(--gb-border); border-radius: 8px; background: var(--gb-canvas); color: var(--gb-ink); }
      .fhgb-chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .fhgb-chip { border: 1px solid var(--gb-border); background: var(--gb-canvas); color: var(--gb-sub); padding: 4px 11px; border-radius: 999px; font-size: 11.5px; font-weight: 600; cursor: pointer; }
      .fhgb-chip.active { background: var(--gb-ink); color: var(--gb-canvas); border-color: var(--gb-ink); }
      .fhgb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 14px; }
      .fhgb-card { position: relative; background: var(--gb-card); border: 1px solid var(--gb-border); border-radius: 12px; padding: 15px 15px 14px; display: flex; flex-direction: column; gap: 10px; cursor: pointer; overflow: hidden; transition: transform .16s ease, border-color .16s ease, box-shadow .16s ease; }
      .fhgb-card:hover { transform: translateY(-2px); border-color: var(--gb-ink); box-shadow: 0 10px 24px rgba(15, 23, 42, 0.08); }
      .fhgb-card-accent { position: absolute; top: 0; left: 0; right: 0; height: 3px; }
      .fhgb-card-head { display: flex; align-items: center; gap: 11px; }
      .fhgb-card-title-wrap { min-width: 0; flex: 1; }
      .fhgb-name { font-size: 15.5px; font-weight: 800; color: var(--gb-ink); letter-spacing: -0.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .fhgb-en { font-size: 11.5px; color: var(--gb-sub); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .fhgb-rank-pill { font-size: 11px; font-weight: 700; color: var(--gb-sub); background: var(--gb-soft); border: 1px solid var(--gb-border); padding: 2px 7px; border-radius: 6px; flex-shrink: 0; }
      .fhgb-metric-strip { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; padding: 9px 10px; border-radius: 9px; background: var(--gb-soft); }
      .fhgb-metric-cell span { display: block; font-size: 10px; color: var(--gb-sub); }
      .fhgb-metric-cell strong { display: block; font-size: 13.5px; font-weight: 800; color: var(--gb-ink); margin-top: 2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .fhgb-rev-bar { display: flex; height: 6px; border-radius: 999px; overflow: hidden; gap: 1.5px; background: var(--gb-soft); }
      .fhgb-tag-row { display: flex; flex-wrap: wrap; gap: 5px; }
      .fhgb-tag { font-size: 10.5px; font-weight: 600; padding: 2px 8px; border-radius: 999px; background: var(--gb-soft); color: var(--gb-sub); border: 1px solid var(--gb-border); }
      .fhgb-phil { font-size: 12px; color: var(--gb-sub); line-height: 1.5; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .fhgb-panel { background: var(--gb-card); border: 1px solid var(--gb-border); border-radius: 12px; padding: 16px; }
      .fhgb-matrix-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(340px, 1fr)); gap: 14px; }
      .fhgb-power-row { display: flex; flex-direction: column; gap: 6px; padding: 9px 10px; border-radius: 9px; border: 1px solid var(--gb-border); background: var(--gb-canvas); cursor: pointer; transition: border-color .15s; }
      .fhgb-power-row:hover { border-color: var(--gb-ink); }
      .fhgb-power-top { display: grid; grid-template-columns: 112px 1fr 84px; gap: 10px; align-items: center; }
      .fhgb-bar-track { height: 10px; border-radius: 999px; background: var(--gb-border); overflow: hidden; }
      .fhgb-bar-fill { height: 100%; border-radius: 999px; }
      .fhgb-mini-logos { display: flex; flex-wrap: wrap; gap: 5px; align-items: center; }
      .fhgb-mini-chip { display: inline-flex; align-items: center; gap: 5px; padding: 2px 7px 2px 3px; border-radius: 999px; background: var(--gb-card); border: 1px solid var(--gb-border); font-size: 10.5px; font-weight: 600; color: var(--gb-ink); }
      .fhgb-era-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(265px, 1fr)); gap: 12px; }
      .fhgb-era-box { background: var(--gb-card); border: 1px solid var(--gb-border); border-radius: 12px; padding: 13px; }
      .fhgb-era-item { width: 100%; text-align: left; display: flex; align-items: flex-start; gap: 9px; border: 1px solid var(--gb-border); border-radius: 9px; padding: 8px 9px; background: var(--gb-canvas); cursor: pointer; transition: border-color .15s; }
      .fhgb-era-item:hover { border-color: var(--gb-ink); }
      .fhgb-pk-versus { display: grid; grid-template-columns: 1fr auto 1fr; gap: 12px; align-items: stretch; margin-bottom: 14px; }
      .fhgb-pk-hero { border-radius: 12px; padding: 15px; display: flex; align-items: center; gap: 12px; }
      .fhgb-pk-tug { display: flex; flex-direction: column; gap: 10px; margin-bottom: 14px; padding: 14px; border-radius: 12px; border: 1px solid var(--gb-border); background: var(--gb-canvas); }
      .fhgb-tug-row { display: grid; grid-template-columns: 96px 1fr 84px 1fr 96px; gap: 8px; align-items: center; font-size: 12px; }
      .fhgb-tug-bar-l { display: flex; justify-content: flex-end; height: 12px; background: var(--gb-border); border-radius: 999px 0 0 999px; overflow: hidden; }
      .fhgb-tug-bar-r { display: flex; justify-content: flex-start; height: 12px; background: var(--gb-border); border-radius: 0 999px 999px 0; overflow: hidden; }
      .fhgb-pk-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      .fhgb-pk-table th, .fhgb-pk-table td { border: 1px solid var(--gb-border); padding: 10px 11px; vertical-align: top; text-align: left; }
      .fhgb-pk-table th { background: var(--gb-soft); font-weight: 700; width: 120px; color: var(--gb-sub); }
      .fhgb-modal-mask { position: fixed; inset: 0; background: rgba(11, 13, 18, 0.68); backdrop-filter: blur(6px); z-index: 9800; display: flex; align-items: center; justify-content: center; padding: 16px; }
      .fhgb-modal { width: 100%; max-width: 860px; max-height: 92vh; overflow-y: auto; border-radius: 16px; background: var(--gb-canvas); color: var(--gb-ink); border: 1px solid var(--gb-border); padding: 20px; box-shadow: 0 24px 64px rgba(0,0,0,0.35); }
      .fhgb-bento-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 12px; }
      .fhgb-bento-card { background: var(--gb-card); border: 1px solid var(--gb-border); border-radius: 12px; padding: 14px; }
      .fhgb-bento-card.span2 { grid-column: 1 / -1; }
      .fhgb-bento-h { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--gb-sub); margin-bottom: 8px; }
      @media (max-width: 720px) {
        .fhgb-bento-grid { grid-template-columns: 1fr; }
        .fhgb-pk-versus { grid-template-columns: 1fr; }
        .fhgb-tug-row { grid-template-columns: 64px 1fr 70px 1fr 64px; font-size: 11px; }
      }
    `;
    document.head.appendChild(style);
  }

  function getSectorMap() {
    const secs = (gbState.data && gbState.data.sectors) || [];
    return Object.fromEntries(secs.map((s) => [s.id, s]));
  }

  function formatRev(b) {
    if (!b || !Number.isFinite(b.revUsdB)) return '—';
    return '$' + (b.revUsdB >= 100 ? Math.round(b.revUsdB) : b.revUsdB.toFixed(1)) + 'B';
  }

  // Multi-dimensional representative brand picker for Power Map / Country Badges
  // Ensures high-market-cap tech titans (like NVIDIA $3.3T) are NEVER cut off by pure revenue sorting
  function pickRepresentativeBrands(items, mode, limit) {
    const arr = Array.isArray(items) ? items.slice() : [];
    const maxN = limit || 7;
    if (!arr.length) return [];
    if (mode === 'rev') return arr.sort((a, b) => (b.revUsdB || 0) - (a.revUsdB || 0)).slice(0, maxN);
    if (mode === 'cap') return arr.sort((a, b) => (b.marketCapUsdB || -1) - (a.marketCapUsdB || -1) || (b.revUsdB || 0) - (a.revUsdB || 0)).slice(0, maxN);

    const maxRev = Math.max(1, ...arr.map((b) => b.revUsdB || 0));
    const maxCap = Math.max(1, ...arr.map((b) => b.marketCapUsdB || 0));
    const scored = arr.map((b) => {
      const nRev = (b.revUsdB || 0) / maxRev;
      const nCap = (b.marketCapUsdB || 0) / maxCap;
      const score = nCap * 0.50 + nRev * 0.45 + (b.fortune500Rank && b.fortune500Rank <= 20 ? 0.05 : 0);
      return { b, score };
    }).sort((x, y) => y.score - x.score);

    // Pass 1: Always lock top 2 by composite score + top 2 by market cap (so $3T+ global titans like NVIDIA/Apple/Microsoft are NEVER dropped)
    const chosen = [];
    const seenIds = new Set();
    const seenDims = new Set();
    const addBrand = (b) => {
      if (!b || seenIds.has(b.id) || chosen.length >= maxN) return;
      chosen.push(b);
      seenIds.add(b.id);
      if (b.macroDim) seenDims.add(b.macroDim);
    };
    const byCap = arr.slice().sort((a, b) => (b.marketCapUsdB || -1) - (a.marketCapUsdB || -1));
    for (let i = 0; i < Math.min(2, scored.length); i++) addBrand(scored[i].b);
    for (let i = 0; i < Math.min(2, byCap.length); i++) {
      if ((byCap[i].marketCapUsdB || 0) >= 200) addBrand(byCap[i]);
    }
    // Pass 2: Fill remaining slots with top representatives from uncovered macro dimensions
    for (const item of scored) {
      if (chosen.length >= maxN) break;
      if (seenIds.has(item.b.id)) continue;
      if (item.b.macroDim && !seenDims.has(item.b.macroDim)) addBrand(item.b);
    }
    // Pass 3: Fill any remaining slots by composite score
    for (const item of scored) {
      if (chosen.length >= maxN) break;
      addBrand(item.b);
    }
    return chosen;
  }

  function getFilteredBrands() {
    const all = (gbState.data && gbState.data.brands) || [];
    const q = (gbState.searchQuery || '').trim().toLowerCase();
    const era = ERA_BUCKETS.find((e) => e.id === gbState.eraFilter) || ERA_BUCKETS[0];

    const list = all.filter((b) => {
      if (gbState.sectorFilter !== 'all' && b.sector !== gbState.sectorFilter) return false;
      if (gbState.macroDimFilter !== 'all' && b.macroDim !== gbState.macroDimFilter) return false;
      if (gbState.countryFilter !== 'all' && b.iso3 !== gbState.countryFilter) return false;
      if (b.founded < era.min || b.founded > era.max) return false;
      if (!q) return true;
      const hay = [
        b.zh, b.en, b.countryZh, b.iso3, b.hqCity, b.headquarters, b.founder || b.founders,
        b.originStory, b.philosophy, b.tierTag, b.highlight, b.marketCap, b.profitMargin,
        ...(b.products || []), ...(b.businessModelTags || []), ...(b.milestones || [])
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });

    const sorted = list.slice();
    sorted.sort((a, b) => {
      if (gbState.sortKey === 'rev_desc') return (b.revUsdB || 0) - (a.revUsdB || 0);
      if (gbState.sortKey === 'cap_desc') return (b.marketCapUsdB || -1) - (a.marketCapUsdB || -1);
      if (gbState.sortKey === 'founded_asc') return (a.founded || 9999) - (b.founded || 9999);
      if (gbState.sortKey === 'name_zh') return String(a.zh).localeCompare(String(b.zh), 'zh-CN');
      return (a.rank || 0) - (b.rank || 0);
    });
    return sorted;
  }

  function renderGalleryTab(filtered, all, secMap) {
    const countryCounts = {};
    all.forEach((b) => { countryCounts[b.iso3] = { iso3: b.iso3, zh: b.countryZh, n: (countryCounts[b.iso3]?.n || 0) + 1 }; });
    const countries = Object.values(countryCounts).sort((a, b) => b.n - a.n);
    const themeObj = THEMES[gbState.theme] || THEMES.light;

    return `
      <div class="fhgb-toolbar">
        <div class="fhgb-row">
          <input id="${SEARCH_ID}" class="fhgb-search" type="search" value="${esc(gbState.searchQuery)}"
            placeholder="搜品牌、国家、创始人、商业模式或冷知识（如 爱马仕 / 英伟达 / 生态闭环 / 瑞士）..."
            oncompositionstart="FinHubGlobalBrands.onSearchCompStart()"
            oncompositionend="FinHubGlobalBrands.onSearchCompEnd(this.value)"
            oninput="FinHubGlobalBrands.setSearch(this.value, event)" />
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <select class="fhgb-select" onchange="FinHubGlobalBrands.setCountry(this.value)">
              <option value="all">所属国家：全部 (${countries.length})</option>
              ${countries.map((c) => `<option value="${esc(c.iso3)}" ${gbState.countryFilter === c.iso3 ? 'selected' : ''}>${esc(c.zh)} (${c.n})</option>`).join('')}
            </select>
            <select class="fhgb-select" onchange="FinHubGlobalBrands.setEra(this.value)">
              ${ERA_BUCKETS.map((er) => `<option value="${er.id}" ${gbState.eraFilter === er.id ? 'selected' : ''}>${esc(er.zh)}</option>`).join('')}
            </select>
            <select class="fhgb-select" onchange="FinHubGlobalBrands.setSort(this.value)">
              <option value="rank_asc" ${gbState.sortKey === 'rank_asc' ? 'selected' : ''}>排序：大赏编序</option>
              <option value="rev_desc" ${gbState.sortKey === 'rev_desc' ? 'selected' : ''}>排序：年营收高→低</option>
              <option value="cap_desc" ${gbState.sortKey === 'cap_desc' ? 'selected' : ''}>排序：市值高→低</option>
              <option value="founded_asc" ${gbState.sortKey === 'founded_asc' ? 'selected' : ''}>排序：创立最悠久</option>
              <option value="name_zh" ${gbState.sortKey === 'name_zh' ? 'selected' : ''}>排序：中文名称</option>
            </select>
          </div>
        </div>
        <div class="fhgb-chips">
          <button type="button" class="fhgb-chip ${gbState.macroDimFilter === 'all' ? 'active' : ''}" onclick="FinHubGlobalBrands.setMacroDim('all')">全部 8 大产业维度 (${all.length})</button>
          ${(gbState.data.macroDimensions || []).map((d) => {
            const cnt = all.filter((b) => b.macroDim === d.id).length;
            return `<button type="button" class="fhgb-chip ${gbState.macroDimFilter === d.id ? 'active' : ''}" onclick="FinHubGlobalBrands.setMacroDim('${esc(d.id)}')">${esc(d.zh)} (${cnt})</button>`;
          }).join('')}
        </div>
        <div class="fhgb-chips">
          <button type="button" class="fhgb-chip ${gbState.sectorFilter === 'all' ? 'active' : ''}" onclick="FinHubGlobalBrands.setSector('all')">全部细分赛道</button>
          ${(gbState.data.sectors || []).map((s) => {
            const cnt = all.filter((b) => b.sector === s.id).length;
            return `<button type="button" class="fhgb-chip ${gbState.sectorFilter === s.id ? 'active' : ''}" onclick="FinHubGlobalBrands.setSector('${esc(s.id)}')">${esc(s.zh)} (${cnt})</button>`;
          }).join('')}
        </div>
      </div>

      <div style="font-size:12px;color:var(--gb-sub);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <span>命中 <strong class="fhgb-num" style="color:var(--gb-ink);">${filtered.length}</strong> / ${all.length} 家全球标杆品牌 · 点击任意卡片展开 12 维 Apple Bento 商业档案</span>
        ${(gbState.searchQuery || gbState.sectorFilter !== 'all' || gbState.macroDimFilter !== 'all' || gbState.countryFilter !== 'all' || gbState.eraFilter !== 'all')
          ? `<button type="button" class="fhgb-btn" onclick="FinHubGlobalBrands.resetFilters()">✕ 重置筛选</button>` : ''}
      </div>

      <div class="fhgb-grid">
        ${filtered.length ? filtered.map((b) => {
          const sec = secMap[b.sector] || { zh: b.sector };
          const segs = Array.isArray(b.revenueBreakdown) ? b.revenueBreakdown : [];
          return `
            <div class="fhgb-card" data-gb-id="${esc(b.id)}" onclick="FinHubGlobalBrands.openDetail('${esc(b.id)}')">
              <div class="fhgb-card-accent" style="background:${esc(b.brandColor || '#111827')};"></div>
              <div class="fhgb-card-head">
                ${renderBrandLogoHtml(b, 42)}
                <div class="fhgb-card-title-wrap">
                  <div class="fhgb-name">${esc(b.zh)}</div>
                  <div class="fhgb-en">${esc(b.en)} · ${esc(b.headquarters || b.countryZh)} · ${b.founded}</div>
                </div>
                <span class="fhgb-rank-pill fhgb-num">#${String(b.rank).padStart(3, '0')}</span>
              </div>

              <div class="fhgb-metric-strip fhgb-num">
                <div class="fhgb-metric-cell">
                  <span>最新年营收</span>
                  <strong>${formatRev(b)}</strong>
                </div>
                <div class="fhgb-metric-cell">
                  <span>最新市值/估值</span>
                  <strong title="${esc(b.marketCap || '—')}">${esc(b.marketCap || '—')}</strong>
                </div>
                <div class="fhgb-metric-cell">
                  <span>利润率表现</span>
                  <strong title="${esc(b.profitMargin || '—')}">${esc(String(b.profitMargin || '—').replace(/^(营业利润率|核心营业利润率|经调整EBITA率)\s*/, ''))}</strong>
                </div>
              </div>

              ${segs.length ? `
                <div>
                  <div class="fhgb-rev-bar" title="${esc(segs.map((x) => `${x.label} ${x.share}%`).join(' / '))}">
                    ${segs.map((seg, si) => `<span style="width:${seg.share}%;background:${si === 0 ? (b.brandColor || themeObj.segColors[0]) : themeObj.segColors[si % themeObj.segColors.length]};opacity:${si === 0 ? 1 : (0.85 - si * 0.14)};"></span>`).join('')}
                  </div>
                  <div class="fhgb-num" style="font-size:10.5px;color:var(--gb-sub);margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">
                    ${segs.map((x) => `${esc(x.label)} ${x.share}%`).join(' · ')}
                  </div>
                </div>
              ` : ''}

              <div class="fhgb-tag-row">
                <span class="fhgb-tag" style="color:${esc(b.brandColor || 'var(--gb-ink)')};border-color:${esc(b.brandColor || 'var(--gb-border)')};">${esc(sec.zh)}</span>
                ${(b.businessModelTags || []).slice(0, 3).map((t) => `<span class="fhgb-tag">${esc(t)}</span>`).join('')}
              </div>

              <div class="fhgb-phil">${esc(b.philosophy)}</div>
            </div>
          `;
        }).join('') : `<div style="grid-column:1/-1;padding:30px;text-align:center;color:var(--gb-sub);border:1px dashed var(--gb-border);border-radius:12px;">未匹配到品牌，请尝试更换关键词（如 爱马仕 / 英伟达 / 生态闭环 / 瑞士）。</div>`}
      </div>
    `;
  }

  function renderMatrixTab(all) {
    const byCountry = {};
    all.forEach((b) => {
      if (!byCountry[b.iso3]) byCountry[b.iso3] = { iso3: b.iso3, zh: b.countryZh, items: [], rev: 0 };
      byCountry[b.iso3].items.push(b);
      byCountry[b.iso3].rev += b.revUsdB || 0;
    });
    const cList = Object.values(byCountry).sort((a, b) => b.items.length - a.items.length || b.rev - a.rev);
    const maxC = cList[0]?.items.length || 1;

    const dims = gbState.data.macroDimensions || [];
    const byDim = dims.map((d) => {
      const items = all.filter((b) => b.macroDim === d.id);
      const rev = items.reduce((acc, b) => acc + (b.revUsdB || 0), 0);
      return Object.assign({}, d, { items, rev });
    }).sort((a, b) => b.rev - a.rev);
    const maxRev = byDim[0]?.rev || 1;
    const bMode = gbState.badgeSortMode || 'composite';

    return `
      <div class="fhgb-panel" style="padding:11px 14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
        <div style="font-size:12px;color:var(--gb-sub);">
          <strong style="color:var(--gb-ink);">徽章推选规则：</strong>默认按「综合标杆（市值50% + 营收45% + 跨行业覆盖）」推选各国多维代表（避免纯营收截断英伟达等高市值科技巨头）。
        </div>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <button type="button" class="fhgb-chip ${bMode === 'composite' ? 'active' : ''}" onclick="FinHubGlobalBrands.setBadgeSortMode('composite')">⭐ 综合标杆（推荐）</button>
          <button type="button" class="fhgb-chip ${bMode === 'cap' ? 'active' : ''}" onclick="FinHubGlobalBrands.setBadgeSortMode('cap')">📈 按市值领跑</button>
          <button type="button" class="fhgb-chip ${bMode === 'rev' ? 'active' : ''}" onclick="FinHubGlobalBrands.setBadgeSortMode('rev')">💰 按营收领跑</button>
        </div>
      </div>

      <div class="fhgb-matrix-grid">
        <div class="fhgb-panel">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:10px;">
            <div>
              <div style="font-size:14.5px;font-weight:800;">🌍 全球百强国家势力徽章墙</div>
              <div style="font-size:11.5px;color:var(--gb-sub);">点击任意国家筛选全部成员 · 直观呈现各国跨行业标杆</div>
            </div>
            <button type="button" class="fhgb-btn" onclick="FinHubGlobalBrands.openPoster('power_map')">🖼 导出徽章墙海报</button>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${cList.slice(0, 12).map((c) => {
              const rep = pickRepresentativeBrands(c.items, bMode, 7);
              return `
              <div class="fhgb-power-row" data-country-iso3="${esc(c.iso3)}" onclick="FinHubGlobalBrands.jumpCountryFilter('${esc(c.iso3)}')">
                <div class="fhgb-power-top">
                  <div style="font-size:12.5px;font-weight:700;">${esc(c.zh)}</div>
                  <div class="fhgb-bar-track"><div class="fhgb-bar-fill" style="width:${(c.items.length / maxC * 100).toFixed(1)}%;background:${c.iso3 === 'CHN' ? '#DC2626' : '#2563EB'};"></div></div>
                  <div class="fhgb-num" style="font-size:12px;font-weight:800;text-align:right;">${c.items.length} 家</div>
                </div>
                <div class="fhgb-mini-logos">
                  ${rep.map((b) => `<span class="fhgb-mini-chip" data-badge-brand="${esc(b.id)}">${renderBrandLogoHtml(b, 18, { radius: 5 })}${esc(b.zh.replace(/\s*\(.*?\)/g, ''))}</span>`).join('')}
                  ${c.items.length > rep.length ? `<span style="font-size:10.5px;color:var(--gb-sub);">+${c.items.length - rep.length}</span>` : ''}
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>

        <div class="fhgb-panel">
          <div style="margin-bottom:10px;">
            <div style="font-size:14.5px;font-weight:800;">🏭 八大国民经济与商业维度标杆墙</div>
            <div style="font-size:11.5px;color:var(--gb-sub);">覆盖制造/硬件/软件/服务/金融/基建通信/电力电网/能源 · 点击筛选</div>
          </div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${byDim.map((d) => {
              const rep = pickRepresentativeBrands(d.items, bMode, 6);
              return `
              <div class="fhgb-power-row" onclick="FinHubGlobalBrands.jumpMacroDimFilter('${esc(d.id)}')">
                <div class="fhgb-power-top" style="grid-template-columns:132px 1fr 94px;">
                  <div style="font-size:12px;font-weight:700;">${esc(d.zh)}</div>
                  <div class="fhgb-bar-track"><div class="fhgb-bar-fill" style="width:${(d.rev / maxRev * 100).toFixed(1)}%;background:${esc(d.color)};"></div></div>
                  <div class="fhgb-num" style="font-size:11.5px;font-weight:800;text-align:right;">${d.items.length}家 · $${Math.round(d.rev)}B</div>
                </div>
                <div class="fhgb-mini-logos">
                  ${rep.map((b) => `<span class="fhgb-mini-chip">${renderBrandLogoHtml(b, 18, { radius: 5 })}${esc(b.zh.replace(/\s*\(.*?\)/g, ''))}</span>`).join('')}
                </div>
              </div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderTimelineTab(all) {
    const eras = ERA_BUCKETS.slice(1);
    return `
      <div class="fhgb-era-grid">
        ${eras.map((er) => {
          const items = all.filter((b) => b.founded >= er.min && b.founded <= er.max).sort((a, b) => a.founded - b.founded);
          return `
            <div class="fhgb-era-box">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid var(--gb-border);">
                <strong style="font-size:13.5px;">⏳ ${esc(er.zh)}</strong>
                <span class="fhgb-num" style="font-size:11.5px;font-weight:800;color:var(--gb-sub);">${items.length} 家</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:7px;max-height:500px;overflow-y:auto;">
                ${items.map((b) => `
                  <button type="button" class="fhgb-era-item" onclick="FinHubGlobalBrands.openDetail('${esc(b.id)}')">
                    ${renderBrandLogoHtml(b, 28, { radius: 7 })}
                    <div style="min-width:0;flex:1;">
                      <div style="display:flex;justify-content:space-between;gap:6px;align-items:center;">
                        <strong style="font-size:12.5px;color:var(--gb-ink);">${b.founded} · ${esc(b.zh)}</strong>
                        <span class="fhgb-num" style="font-size:11px;font-weight:700;color:var(--gb-sub);">${formatRev(b)}</span>
                      </div>
                      <div style="font-size:11px;color:var(--gb-sub);margin-top:2px;line-height:1.4;">${esc(b.originStory)}</div>
                    </div>
                  </button>
                `).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
  }

  function renderPkTab(all, secMap) {
    const byId = Object.fromEntries(all.map((b) => [b.id, b]));
    const picked = gbState.pkIds.map((id) => byId[id]).filter(Boolean);
    const presets = (gbState.data && gbState.data.pkPresets) || [];
    const left = picked[0] || all[0];
    const right = picked[1] || all[1];

    const tugMetrics = [
      { label: '最新年营收', lv: left.revUsdB || 0, rv: right.revUsdB || 0, lTxt: formatRev(left), rTxt: formatRev(right) },
      { label: '最新市值', lv: left.marketCapUsdB || 0, rv: right.marketCapUsdB || 0, lTxt: left.marketCap || '非上市', rTxt: right.marketCap || '非上市' },
      { label: '品牌龄(年)', lv: 2026 - left.founded, rv: 2026 - right.founded, lTxt: `${2026 - left.founded}年`, rTxt: `${2026 - right.founded}年` },
      { label: '利润率指标', lv: Math.max(0, left.profitMarginPct || 0), rv: Math.max(0, right.profitMarginPct || 0), lTxt: left.profitMargin || '未披露', rTxt: right.profitMargin || '未披露' }
    ];

    return `
      <div class="fhgb-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          <div>
            <strong style="font-size:15px;">⚔️ 双雄硬核 PK 战报（Tale of the Tape）</strong>
            <div style="font-size:11.5px;color:var(--gb-sub);">双向数据拉条对垒 + 商业模式、旗舰产品与护城河 1v1 拆解</div>
          </div>
          <button type="button" class="fhgb-btn primary" onclick="FinHubGlobalBrands.openPoster('pk_tape')">🖼 导出双雄 PK 战报海报</button>
        </div>

        <div class="fhgb-chips" style="margin-bottom:10px;">
          ${presets.map((pr) => `
            <button type="button" class="fhgb-chip ${JSON.stringify(gbState.pkIds) === JSON.stringify(pr.ids) ? 'active' : ''}"
              onclick="FinHubGlobalBrands.applyPkPreset('${esc(pr.id)}')">${esc(pr.zh)}</button>
          `).join('')}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
          ${[0, 1].map((slot) => `
            <select class="fhgb-select" style="min-width:210px;" onchange="FinHubGlobalBrands.setPkSlot(${slot}, this.value)">
              ${all.map((b) => `<option value="${esc(b.id)}" ${gbState.pkIds[slot] === b.id ? 'selected' : ''}>#${b.rank} ${esc(b.zh)} (${esc(b.countryZh)} · ${formatRev(b)})</option>`).join('')}
            </select>
          `).join('')}
        </div>

        <div class="fhgb-pk-versus">
          <div class="fhgb-pk-hero" style="background:${esc(left.brandColor)};color:${esc(left.textColor)};">
            ${renderBrandLogoHtml(left, 52, { transparent: true, iconColor: left.textColor })}
            <div>
              <div style="font-size:18px;font-weight:800;">${esc(left.zh)}</div>
              <div style="font-size:11.5px;opacity:0.85;">${esc(left.en)} · ${esc(left.headquarters)} · ${left.founded}</div>
            </div>
          </div>
          <div style="display:flex;align-items:center;justify-content:center;font-weight:900;font-size:16px;color:var(--gb-sub);padding:0 6px;">VS</div>
          <div class="fhgb-pk-hero" style="background:${esc(right.brandColor)};color:${esc(right.textColor)};">
            ${renderBrandLogoHtml(right, 52, { transparent: true, iconColor: right.textColor })}
            <div>
              <div style="font-size:18px;font-weight:800;">${esc(right.zh)}</div>
              <div style="font-size:11.5px;opacity:0.85;">${esc(right.en)} · ${esc(right.headquarters)} · ${right.founded}</div>
            </div>
          </div>
        </div>

        <div class="fhgb-pk-tug fhgb-num">
          ${tugMetrics.map((m) => {
            const mx = Math.max(1, m.lv, m.rv);
            const lw = Math.round((m.lv / mx) * 100);
            const rw = Math.round((m.rv / mx) * 100);
            return `
              <div class="fhgb-tug-row">
                <div style="text-align:right;font-weight:${m.lv >= m.rv ? 800 : 600};color:var(--gb-ink);">${esc(m.lTxt)}</div>
                <div class="fhgb-tug-bar-l"><div style="width:${lw}%;background:${esc(left.brandColor)};"></div></div>
                <div style="text-align:center;font-size:11px;font-weight:700;color:var(--gb-sub);">${esc(m.label)}</div>
                <div class="fhgb-tug-bar-r"><div style="width:${rw}%;background:${esc(right.brandColor)};"></div></div>
                <div style="text-align:left;font-weight:${m.rv >= m.lv ? 800 : 600};color:var(--gb-ink);">${esc(m.rTxt)}</div>
              </div>
            `;
          }).join('')}
        </div>

        <div style="overflow-x:auto;">
          <table class="fhgb-pk-table">
            <tbody>
              <tr><th>商业模式标签</th><td>${(left.businessModelTags || []).map((t) => `<span class="fhgb-tag" style="margin:2px 4px 2px 0;display:inline-block;">${esc(t)}</span>`).join('')}</td><td>${(right.businessModelTags || []).map((t) => `<span class="fhgb-tag" style="margin:2px 4px 2px 0;display:inline-block;">${esc(t)}</span>`).join('')}</td></tr>
              <tr><th>核心理念</th><td>${esc(left.philosophy)}</td><td>${esc(right.philosophy)}</td></tr>
              <tr><th>旗舰产品 1v1</th><td>${(left.products || []).join(' · ')}</td><td>${(right.products || []).join(' · ')}</td></tr>
              <tr><th>商业护城河</th><td>${esc(left.highlight)}</td><td>${esc(right.highlight)}</td></tr>
              <tr><th>起源与创始人</th><td><strong>${left.founded} · ${esc(left.founder)}</strong><br/>${esc(left.originStory)}</td><td><strong>${right.founded} · ${esc(right.founder)}</strong><br/>${esc(right.originStory)}</td></tr>
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderDetailModal(all, secMap) {
    if (!gbState.detailId) return '';
    const b = all.find((x) => x.id === gbState.detailId);
    if (!b) return '';
    const sec = secMap[b.sector] || { zh: b.sector };
    const themeObj = THEMES[gbState.theme] || THEMES.light;
    const segs = Array.isArray(b.revenueBreakdown) ? b.revenueBreakdown : [];

    return `
      <div class="fhgb-modal-mask" onclick="if(event.target===this) FinHubGlobalBrands.closeDetail()">
        <div class="fhgb-modal" role="dialog" aria-label="${esc(b.zh)} 12 维 Bento 商业名片">
          <div style="border-radius:14px;padding:18px 20px;background:${esc(b.brandColor)};color:${esc(b.textColor)};display:flex;justify-content:space-between;align-items:flex-start;gap:14px;flex-wrap:wrap;">
            <div style="display:flex;gap:14px;align-items:center;min-width:240px;flex:1;">
              ${renderBrandLogoHtml(b, 58, { transparent: true, iconColor: b.textColor })}
              <div>
                <div style="font-size:11px;font-weight:700;opacity:0.82;letter-spacing:0.05em;">#${String(b.rank).padStart(3, '0')} · ${esc(sec.zh)} · ${esc(b.headquarters)} · 创于 ${b.founded}</div>
                <div style="font-size:24px;font-weight:800;letter-spacing:-0.02em;margin-top:2px;">${esc(b.zh)} <span style="font-size:14px;font-weight:500;opacity:0.85;">${esc(b.en)}</span></div>
                <div style="font-size:12.5px;opacity:0.92;margin-top:4px;line-height:1.45;">“${esc(b.philosophy)}”</div>
              </div>
            </div>
            <button type="button" onclick="FinHubGlobalBrands.closeDetail()" style="border:1px solid rgba(255,255,255,0.35);background:rgba(0,0,0,0.18);color:${esc(b.textColor)};padding:5px 11px;border-radius:8px;font-size:12px;font-weight:700;cursor:pointer;">✕ 关闭</button>
          </div>

          <div class="fhgb-bento-grid">
            <div class="fhgb-bento-card fhgb-num">
              <div class="fhgb-bento-h">01 · 最新年营收（公开财报/披露）</div>
              <div style="font-size:30px;font-weight:800;letter-spacing:-0.03em;">${formatRev(b)}</div>
              <div style="font-size:11.5px;color:var(--gb-sub);margin-top:4px;">${esc(b.revMeta)}</div>
            </div>

            <div class="fhgb-bento-card fhgb-num">
              <div class="fhgb-bento-h">02 · 市值 / 估值与利润率</div>
              <div style="font-size:26px;font-weight:800;letter-spacing:-0.02em;">${esc(b.marketCap || '—')}</div>
              <div style="font-size:12px;color:var(--gb-sub);margin-top:4px;">${esc(b.profitMargin || '—')} · ${esc(b.tierTag)}</div>
            </div>

            <div class="fhgb-bento-card span2">
              <div class="fhgb-bento-h">03 · 核心业务营收占比结构 (Top 3)</div>
              <div style="display:flex;height:20px;border-radius:6px;overflow:hidden;gap:2px;margin-bottom:8px;">
                ${segs.map((seg, si) => `<div style="width:${seg.share}%;background:${si === 0 ? b.brandColor : themeObj.segColors[si % themeObj.segColors.length]};color:#fff;font-size:11px;font-weight:700;display:flex;align-items:center;justify-content:center;" class="fhgb-num">${seg.share >= 12 ? `${seg.share}%` : ''}</div>`).join('')}
              </div>
              <div style="display:flex;flex-wrap:wrap;gap:12px;font-size:12px;" class="fhgb-num">
                ${segs.map((seg, si) => `<span style="display:inline-flex;align-items:center;gap:6px;"><i style="width:9px;height:9px;border-radius:50%;background:${si === 0 ? b.brandColor : themeObj.segColors[si % themeObj.segColors.length]};display:inline-block;"></i><strong>${esc(seg.label)}</strong> <span style="color:var(--gb-sub);">${seg.share}%</span></span>`).join('')}
              </div>
            </div>

            <div class="fhgb-bento-card">
              <div class="fhgb-bento-h">04 · 商业模式标签 & 旗舰产品</div>
              <div class="fhgb-tag-row" style="margin-bottom:10px;">
                ${(b.businessModelTags || []).map((t) => `<span class="fhgb-tag" style="color:${esc(b.brandColor)};border-color:${esc(b.brandColor)};">${esc(t)}</span>`).join('')}
              </div>
              <div style="font-size:12px;color:var(--gb-ink);line-height:1.6;"><strong>代表产品：</strong>${(b.products || []).join(' · ')}</div>
              <div style="font-size:12px;color:var(--gb-sub);margin-top:8px;line-height:1.55;"><strong>起源与创始人：</strong>${esc(b.founder)}（${b.founded}）· ${esc(b.originStory)}</div>
            </div>

            <div class="fhgb-bento-card">
              <div class="fhgb-bento-h">05 · 关键发展微时间轴</div>
              <div style="display:flex;flex-direction:column;gap:8px;border-left:2px solid ${esc(b.brandColor)};padding-left:12px;">
                ${(b.milestones || []).map((m) => `<div style="font-size:12px;line-height:1.5;color:var(--gb-ink);">${esc(m)}</div>`).join('')}
              </div>
            </div>

            <div class="fhgb-bento-card span2">
              <div class="fhgb-bento-h">06 · 商业护城河与传播冷知识</div>
              <div style="font-size:13px;line-height:1.65;color:var(--gb-ink);">${esc(b.highlight)}</div>
            </div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid var(--gb-border);">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="fhgb-btn" onclick="FinHubGlobalBrands.locateCountryOnMap('${esc(b.iso3)}')">🗺 在宏观热力图查看${esc(b.countryZh)}</button>
              <button type="button" class="fhgb-btn" onclick="FinHubGlobalBrands.addToPk('${esc(b.id)}')">⚔️ 加入双雄 PK 战报</button>
            </div>
            <button type="button" class="fhgb-btn primary" onclick="FinHubGlobalBrands.openBrandPoster('${esc(b.id)}')">🪪 导出该品牌 Bento 商业名片海报</button>
          </div>
        </div>
      </div>
    `;
  }

  function renderFortune500Panel() {
    const exp = Boolean(gbState.f500Expanded);
    const fd = gbState.f500Data;
    const dimMap = Object.fromEntries(((gbState.data && gbState.data.macroDimensions) || []).map((d) => [d.id, d]));

    let expandedBody = '';
    if (exp) {
      if (gbState.f500Loading) {
        expandedBody = '<div style="padding:20px;text-align:center;color:var(--gb-sub);font-size:12.5px;">正在加载《财富》世界 500 强榜单数据...</div>';
      } else if (gbState.f500Error) {
        expandedBody = `<div style="padding:16px;color:#DC2626;font-size:12px;">加载失败：${esc(gbState.f500Error)} <button type="button" class="fhgb-btn" onclick="FinHubGlobalBrands.ensureFortune500Loaded(true)">重试</button></div>`;
      } else if (fd) {
        const q = (gbState.f500Query || '').trim().toLowerCase();
        const rows = (fd.top50 || []).filter((r) => {
          if (gbState.f500Country !== 'all' && r.iso3 !== gbState.f500Country) return false;
          if (gbState.f500Dim !== 'all' && r.macroDim !== gbState.f500Dim) return false;
          if (!q) return true;
          return [r.zh, r.en, r.countryZh, r.tag, dimMap[r.macroDim]?.zh || ''].join(' ').toLowerCase().includes(q);
        }).slice().sort((a, b) => {
          if (gbState.f500Sort === 'rev_desc') return (b.revB || 0) - (a.revB || 0);
          if (gbState.f500Sort === 'profit_desc') return (b.profitB || 0) - (a.profitB || 0);
          return (a.rank || 0) - (b.rank || 0);
        });

        const maxCnt = Math.max(1, ...(fd.countryCounts || []).map((c) => c.count));
        expandedBody = `
          <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--gb-border);display:flex;flex-direction:column;gap:12px;">
            <div style="font-size:12px;color:var(--gb-sub);line-height:1.55;">${esc(fd.summary?.note || '')}</div>

            <div class="fhgb-matrix-grid">
              <div style="border:1px solid var(--gb-border);border-radius:10px;padding:12px;background:var(--gb-canvas);">
                <div style="font-size:12.5px;font-weight:800;margin-bottom:8px;">世界 500 强主要国家上榜家数（全榜 500 家口径）</div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  ${(fd.countryCounts || []).slice(0, 8).map((c) => `
                    <div style="display:grid;grid-template-columns:112px 1fr 78px;gap:8px;align-items:center;font-size:11.5px;">
                      <span style="font-weight:700;">${esc(c.zh)}</span>
                      <div class="fhgb-bar-track"><div class="fhgb-bar-fill" style="width:${(c.count / maxCnt * 100).toFixed(1)}%;background:${c.iso3 === 'CHN' ? '#DC2626' : '#2563EB'};"></div></div>
                      <span class="fhgb-num" style="text-align:right;font-weight:700;">${c.count}家 (${c.sharePct}%)</span>
                    </div>
                  `).join('')}
                </div>
              </div>

              <div style="border:1px solid var(--gb-border);border-radius:10px;padding:12px;background:var(--gb-canvas);">
                <div style="font-size:12.5px;font-weight:800;margin-bottom:8px;">世界 500 强 8 大实体与商业维度份额</div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  ${(fd.dimensionBreakdown || []).map((d) => `
                    <div style="display:grid;grid-template-columns:116px 1fr 56px;gap:8px;align-items:center;font-size:11.5px;">
                      <span style="font-weight:700;">${esc(d.zh)}</span>
                      <div class="fhgb-bar-track"><div class="fhgb-bar-fill" style="width:${Math.min(100, d.sharePct * 3.8).toFixed(1)}%;background:${esc(dimMap[d.id]?.color || '#475569')};"></div></div>
                      <span class="fhgb-num" style="text-align:right;font-weight:700;">${d.sharePct}%</span>
                    </div>
                  `).join('')}
                </div>
              </div>
            </div>

            <div class="fhgb-row">
              <input id="${F500_SEARCH_ID}" class="fhgb-search" type="search" value="${esc(gbState.f500Query)}"
                placeholder="搜 500 强企业、国家或行业（如 国家电网 / 沃尔玛 / 英伟达 / 能源）..."
                oncompositionstart="FinHubGlobalBrands.onF500CompStart()"
                oncompositionend="FinHubGlobalBrands.onF500CompEnd(this.value)"
                oninput="FinHubGlobalBrands.setF500Query(this.value, event)" />
              <div style="display:flex;gap:6px;flex-wrap:wrap;">
                <select class="fhgb-select" onchange="FinHubGlobalBrands.setF500Filter('f500Country', this.value)">
                  <option value="all">全部国家 (Top 50)</option>
                  <option value="USA" ${gbState.f500Country === 'USA' ? 'selected' : ''}>美国</option>
                  <option value="CHN" ${gbState.f500Country === 'CHN' ? 'selected' : ''}>中国</option>
                  <option value="DEU" ${gbState.f500Country === 'DEU' ? 'selected' : ''}>德国</option>
                  <option value="JPN" ${gbState.f500Country === 'JPN' ? 'selected' : ''}>日本</option>
                  <option value="GBR" ${gbState.f500Country === 'GBR' ? 'selected' : ''}>英国</option>
                  <option value="FRA" ${gbState.f500Country === 'FRA' ? 'selected' : ''}>法国</option>
                </select>
                <select class="fhgb-select" onchange="FinHubGlobalBrands.setF500Filter('f500Dim', this.value)">
                  <option value="all">全部 8 大维度</option>
                  ${(gbState.data.macroDimensions || []).map((d) => `<option value="${esc(d.id)}" ${gbState.f500Dim === d.id ? 'selected' : ''}>${esc(d.zh)}</option>`).join('')}
                </select>
                <select class="fhgb-select" onchange="FinHubGlobalBrands.setF500Filter('f500Sort', this.value)">
                  <option value="rank_asc" ${gbState.f500Sort === 'rank_asc' ? 'selected' : ''}>按 500 强排名</option>
                  <option value="rev_desc" ${gbState.f500Sort === 'rev_desc' ? 'selected' : ''}>按营收高→低</option>
                  <option value="profit_desc" ${gbState.f500Sort === 'profit_desc' ? 'selected' : ''}>按净利润高→低</option>
                </select>
              </div>
            </div>

            <div style="overflow-x:auto;">
              <table class="fhgb-pk-table fhgb-num">
                <thead>
                  <tr>
                    <th style="width:64px;">排名</th>
                    <th style="width:auto;">企业名称</th>
                    <th style="width:92px;">国家/地区</th>
                    <th style="width:128px;">产业维度</th>
                    <th style="width:104px;text-align:right;">年营收 ($B)</th>
                    <th style="width:104px;text-align:right;">净利润 ($B)</th>
                    <th style="width:118px;">深度档案</th>
                  </tr>
                </thead>
                <tbody>
                  ${rows.map((r) => `
                    <tr>
                      <td><strong>#${r.rank}</strong></td>
                      <td><strong>${esc(r.zh)}</strong> <span style="font-size:11px;color:var(--gb-sub);">${esc(r.en)}</span><div style="font-size:11px;color:var(--gb-sub);">${esc(r.tag)}</div></td>
                      <td>${esc(r.countryZh)}</td>
                      <td><span class="fhgb-tag">${esc(dimMap[r.macroDim]?.zh || r.macroDim)}</span></td>
                      <td style="text-align:right;font-weight:800;">$${Number(r.revB).toFixed(1)}B</td>
                      <td style="text-align:right;color:${r.profitB >= 0 ? '#059669' : '#DC2626'};font-weight:700;">$${Number(r.profitB).toFixed(1)}B</td>
                      <td>${r.brandId ? `<button type="button" class="fhgb-btn" style="padding:3px 8px;font-size:11px;" onclick="FinHubGlobalBrands.openDetail('${esc(r.brandId)}')">12维档案 →</button>` : '<span style="font-size:11px;color:var(--gb-muted);">500强标尺</span>'}</td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </div>
        `;
      }
    }

    return `
      <div class="fhgb-panel" id="fhgb-f500-section" data-f500-expanded="${exp ? 'true' : 'false'}">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
          <div>
            <div style="font-size:14.5px;font-weight:800;color:var(--gb-ink);">🏛 《财富》世界 500 强标尺榜单（Fortune Global 500 · 默认折叠）</div>
            <div class="fhgb-num" style="font-size:11.5px;color:var(--gb-sub);margin-top:3px;">
              全球 500 强合计营收 <strong>$41.0T</strong> · 门槛 <strong>$32.1B</strong> · 美国 <strong>139</strong> 家 / 中国(含港澳台) <strong>133</strong> 家 / 日本 <strong>40</strong> 家 / 德国 <strong>29</strong> 家 / 法国 <strong>24</strong> 家
            </div>
          </div>
          <button type="button" class="fhgb-btn ${exp ? '' : 'primary'}" onclick="FinHubGlobalBrands.toggleFortune500()">
            ${exp ? '▴ 收起世界 500 强榜单' : '▾ 展开世界 500 强榜单 (Top 50 & 国别结构)'}
          </button>
        </div>
        ${expandedBody}
      </div>
    `;
  }

  function render() {
    injectStyles();
    const root = typeof document !== 'undefined' ? document.getElementById(ROOT_ID) : null;
    if (!root) return;

    if (gbState.loading) {
      root.innerHTML = `<div class="fhgb-shell" data-theme="${esc(gbState.theme)}"><div style="padding:28px;text-align:center;color:var(--gb-sub);">正在加载全球 100 知名品牌 12 维商业图鉴...</div></div>`;
      return;
    }
    if (gbState.error) {
      root.innerHTML = `<div class="fhgb-shell" data-theme="${esc(gbState.theme)}"><div style="padding:20px;color:#DC2626;">数据加载失败：${esc(gbState.error)} <button type="button" class="fhgb-btn" onclick="FinHubGlobalBrands.reload()">重试</button></div></div>`;
      return;
    }
    if (!gbState.data) {
      ensureLoaded();
      root.innerHTML = `<div class="fhgb-shell" data-theme="${esc(gbState.theme)}"><div style="padding:28px;text-align:center;color:var(--gb-sub);">正在初始化品牌图鉴...</div></div>`;
      return;
    }

    const all = gbState.data.brands || [];
    const secMap = getSectorMap();
    const filtered = getFilteredBrands();
    const totalRev = all.reduce((s, b) => s + (b.revUsdB || 0), 0);
    const totalCap = all.reduce((s, b) => s + (b.marketCapUsdB || 0), 0);
    const centuryCount = all.filter((b) => 2026 - b.founded >= 100).length;
    const countryCount = new Set(all.map((b) => b.iso3)).size;

    let tabBody = '';
    if (gbState.tab === 'matrix') tabBody = renderMatrixTab(all);
    else if (gbState.tab === 'timeline') tabBody = renderTimelineTab(all);
    else if (gbState.tab === 'pk') tabBody = renderPkTab(all, secMap);
    else tabBody = renderGalleryTab(filtered, all, secMap);

    root.innerHTML = `
      <div class="fhgb-shell" data-theme="${esc(gbState.theme)}">
        <div class="fhgb-top-bar">
          <div>
            <div class="fhgb-editorial-kicker">BLOOMBERG-GRADE COMMERCIAL ATLAS · 12 DIMENSIONS · 100 ICONIC BRANDS</div>
            <div class="fhgb-editorial-title">${esc(gbState.data.methodology?.title || '全球 100 个知名品牌大赏')}</div>
          </div>
          <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
            <div class="fhgb-theme-toggle" role="group" aria-label="双主题切换">
              <button type="button" class="fhgb-theme-btn ${gbState.theme === 'light' ? 'active' : ''}" onclick="FinHubGlobalBrands.setTheme('light')">☀ 画廊极简白</button>
              <button type="button" class="fhgb-theme-btn ${gbState.theme === 'dark' ? 'active' : ''}" onclick="FinHubGlobalBrands.setTheme('dark')">🌙 深邃金融黑</button>
            </div>
            <button type="button" class="fhgb-btn" onclick="FinHubGlobalBrands.openPoster('treemap','book_3d')">📚 3D 书雕动态海报</button>
            <button type="button" class="fhgb-btn primary" onclick="FinHubGlobalBrands.openPoster('treemap')">🟥 高定海报 (白/黑/3D)</button>
          </div>
        </div>

        <div class="fhgb-kpi-grid fhgb-num">
          <div class="fhgb-kpi">
            <div class="fhgb-kpi-l">典藏全球品牌</div>
            <div class="fhgb-kpi-v">${all.length}</div>
            <div class="fhgb-kpi-s">横跨 10 大行业 · ${countryCount} 国/经济体</div>
          </div>
          <div class="fhgb-kpi">
            <div class="fhgb-kpi-l">百强合计年营收</div>
            <div class="fhgb-kpi-v">$${(totalRev / 1000).toFixed(2)}T</div>
            <div class="fhgb-kpi-s">FY2024/2025 公开财报及官方披露</div>
          </div>
          <div class="fhgb-kpi">
            <div class="fhgb-kpi-l">上市样本合计市值</div>
            <div class="fhgb-kpi-v">$${(totalCap / 1000).toFixed(1)}T</div>
            <div class="fhgb-kpi-s">非上市/基金会企业单独标注口径</div>
          </div>
          <div class="fhgb-kpi">
            <div class="fhgb-kpi-l">百年老店 (≥100年)</div>
            <div class="fhgb-kpi-v">${centuryCount} 家</div>
            <div class="fhgb-kpi-s">穿越周期的品牌复利样本</div>
          </div>
        </div>

        <div class="fhgb-tabs">
          <div class="fhgb-tab-group">
            <button type="button" class="fhgb-tab ${gbState.tab === 'gallery' ? 'active' : ''}" onclick="FinHubGlobalBrands.setTab('gallery')">📚 100 品牌典藏馆</button>
            <button type="button" class="fhgb-tab ${gbState.tab === 'matrix' ? 'active' : ''}" onclick="FinHubGlobalBrands.setTab('matrix')">🌍 国家/行业徽章墙</button>
            <button type="button" class="fhgb-tab ${gbState.tab === 'timeline' ? 'active' : ''}" onclick="FinHubGlobalBrands.setTab('timeline')">⏳ 百年品牌时间轴</button>
            <button type="button" class="fhgb-tab ${gbState.tab === 'pk' ? 'active' : ''}" onclick="FinHubGlobalBrands.setTab('pk')">⚔️ 双雄硬核 PK 台</button>
          </div>
          <div style="display:flex;gap:6px;flex-wrap:wrap;">
            <button type="button" class="fhgb-btn" onclick="FinHubGlobalBrands.openPoster('treemap')">🟥 树图海报</button>
            <button type="button" class="fhgb-btn" onclick="FinHubGlobalBrands.openPoster('bento_dossier')">🪪 Bento名片</button>
            <button type="button" class="fhgb-btn" onclick="FinHubGlobalBrands.openPoster('pk_tape')">⚔️ PK战报</button>
            <button type="button" class="fhgb-btn" onclick="FinHubGlobalBrands.openPoster('power_map')">🌍 徽章墙海报</button>
          </div>
        </div>

        ${tabBody}
        ${renderFortune500Panel()}
        <div style="font-size:11.5px;color:var(--gb-sub);line-height:1.6;padding-top:8px;border-top:1px solid var(--gb-border);">
          <div><strong style="color:var(--gb-ink);">选品规则：</strong>${esc(gbState.data.methodology?.selectionRule || '')}</div>
          <div style="margin-top:3px;">${esc(gbState.data.methodology?.sourceNote || '')}</div>
        </div>
        ${renderDetailModal(all, secMap)}
      </div>
    `;
  }

  // ==================== Squarified Treemap Algorithm ====================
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
        if (worstAspect(nextRow, side) <= worstAspect(row, side)) {
          row.push(rem.shift());
        } else {
          break;
        }
      }
      box = layoutRow(row, box.x, box.y, box.w, box.h);
    }
    return rects;
  }

  // ==================== 4-Mode 3:4 Social Poster Engine ====================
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

  // CORS-safe Canvas Logo drawer (DataURL SVG -> Vector Monogram Badge, zero taint / zero broken box)
  function drawCanvasBrandLogo(ctx, b, x, y, size, opts) {
    const o = opts || {};
    const onColor = Boolean(o.onColor);
    const fg = o.iconColor || b.textColor || '#FFFFFF';
    const radius = o.radius != null ? o.radius : Math.max(5, Math.round(size * 0.24));

    if (!onColor) {
      ctx.fillStyle = b.brandColor || '#111827';
      rRect(ctx, x, y, size, size, radius);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.16)';
      ctx.lineWidth = 1;
      ctx.stroke();
    } else if (o.badgePlate) {
      ctx.fillStyle = fg === '#FFFFFF' ? 'rgba(255,255,255,0.16)' : 'rgba(17,24,39,0.12)';
      rRect(ctx, x, y, size, size, radius);
      ctx.fill();
    }

    const svgImg = prefetchLogoForCanvas(b, fg);
    const pad = Math.max(4, Math.round(size * 0.2));
    if (svgImg) {
      try {
        ctx.drawImage(svgImg, x + pad, y + pad, size - pad * 2, size - pad * 2);
        return;
      } catch (_) {}
    }

    // Crisp vector monogram fallback
    const mono = brandMonogram(b);
    ctx.fillStyle = fg;
    ctx.font = `800 ${Math.max(10, Math.round(size * 0.42))}px "Inter", "SF Pro Display", "PingFang SC", sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mono, x + size / 2, y + size / 2 + 1);
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
  }

  function getTreemapSelection(all) {
    const sc = gbState.poster.treemapScope || 'top15_rev';
    if (sc === 'top20_rev') return { list: all.slice().sort((a, b) => b.revUsdB - a.revUsdB).slice(0, 20), metric: 'rev', sub: '全球 Top 20 品牌年营收矩形树图（面积按营收比例分配）' };
    if (sc === 'top15_cap') return { list: all.filter((b) => Number.isFinite(b.marketCapUsdB)).sort((a, b) => b.marketCapUsdB - a.marketCapUsdB).slice(0, 15), metric: 'cap', sub: '全球 Top 15 品牌最新市值矩形树图（面积按市值比例分配）' };
    if (sc.startsWith('sector:')) {
      const sid = sc.slice(7);
      const sec = (gbState.data?.sectors || []).find((s) => s.id === sid);
      return { list: all.filter((b) => b.sector === sid).sort((a, b) => b.revUsdB - a.revUsdB), metric: 'rev', sub: `${sec ? sec.zh : sid} · 品牌营收体量矩形树图` };
    }
    if (sc.startsWith('country:')) {
      const cid = sc.slice(8);
      const EU = new Set(['FRA','DEU','GBR','CHE','NLD','ESP','ITA','SWE','DNK','BEL','IRL','AUT']);
      const list = cid === 'EU'
        ? all.filter((b) => EU.has(b.iso3)).sort((a, b) => b.revUsdB - a.revUsdB).slice(0, 18)
        : all.filter((b) => b.iso3 === cid).sort((a, b) => b.revUsdB - a.revUsdB).slice(0, 18);
      return { list, metric: 'rev', sub: `${cid === 'EU' ? '欧洲核心' : (list[0]?.countryZh || cid)}代表品牌年营收矩形树图` };
    }
    return { list: all.slice().sort((a, b) => b.revUsdB - a.revUsdB).slice(0, 15), metric: 'rev', sub: '全球 Top 15 品牌年营收矩形树图（面积按营收比例分配）' };
  }

  function drawPosterCanvas(canvas) {
    if (!canvas) return null;
    ensureQrImage();
    const cfg = gbState.poster;
    const W = 1080;
    const H = 1440;
    const scale = cfg.scale === 3 ? 3 : 2;
    const padX = 44;
    const pal = THEMES[cfg.theme] || THEMES.light;

    canvas.width = W * scale;
    canvas.height = H * scale;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    const all = (gbState.data && gbState.data.brands) || [];
    const secMap = getSectorMap();
    const focus = all.find((b) => b.id === cfg.brandId) || all[0];

    // Resolve default title/subtitle
    let defaultTitle = '全球百强品牌营收版图';
    let defaultSub = 'Bloomberg / Keynote 商业视觉图鉴 · 12 维度实证数据';
    const tmSel = getTreemapSelection(all);
    if (cfg.layout === 'treemap') {
      defaultTitle = tmSel.metric === 'cap' ? '全球品牌市值矩形树图' : '全球品牌营收矩形树图';
      defaultSub = tmSel.sub;
    } else if (cfg.layout === 'bento_dossier' && focus) {
      defaultTitle = `${focus.zh} · 商业名片`;
      defaultSub = `${focus.en} · ${focus.headquarters} · 创立于 ${focus.founded} 年`;
    } else if (cfg.layout === 'pk_tape') {
      const pks = gbState.pkIds.map((id) => all.find((x) => x.id === id)).filter(Boolean);
      const a = pks[0] || all[0], b = pks[1] || all[1];
      defaultTitle = `${a.zh} vs ${b.zh}`;
      defaultSub = '双雄硬核 PK 战报 · 营收 / 市值 / 品牌龄 / 利润率同台对垒';
    } else if (cfg.layout === 'power_map') {
      defaultTitle = cfg.powerMapGroup === 'sector' ? '全球百强十大行业徽章墙' : '全球百强国家势力徽章墙';
      defaultSub = '代表品牌专属色 Logo 徽章一览 · 透视全球商业权力版图';
    }

    const title = (cfg.customTitle || '').trim() || defaultTitle;
    const subtitle = (cfg.customSubtitle || '').trim() || defaultSub;

    // Gallery White / Obsidian Dark pure background (ZERO beige!)
    ctx.fillStyle = pal.canvas;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.5;
    rRect(ctx, 18, 18, W - 36, H - 36, 16);
    ctx.stroke();

    // Header
    ctx.fillStyle = pal.sub;
    ctx.font = '700 13px "Inter", "SF Pro Display", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FINHUB  ·  GLOBAL 100 ICONIC BRANDS  ·  COMMERCIAL ATLAS', padX, 54);

    ctx.textAlign = 'right';
    ctx.fillStyle = pal.muted;
    ctx.font = '600 13px monospace';
    ctx.fillText(`3:4 · ${scale}× RETINA`, W - padX, 54);
    ctx.textAlign = 'left';

    ctx.fillStyle = pal.ink;
    ctx.font = '800 42px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillText(fitTxt(ctx, title, W - padX * 2), padX, 108);

    ctx.fillStyle = pal.sub;
    ctx.font = '500 17px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(fitTxt(ctx, subtitle, W - padX * 2), padX, 140);

    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(padX, 160);
    ctx.lineTo(W - padX, 160);
    ctx.stroke();

    // Layout geometry
    const footerH = 116;
    const footerTop = H - footerH - 28;
    const bodyTop = 178;
    const bodyBottom = footerTop - 16;
    const innerW = W - padX * 2;
    const availH = bodyBottom - bodyTop;
    const violations = [];

    if (cfg.layout === 'treemap') {
      const tmItems = tmSel.list.map((b, i) => ({
        brand: b,
        rank: i + 1,
        value: tmSel.metric === 'cap' ? (b.marketCapUsdB || 1) : (b.revUsdB || 1),
        valText: tmSel.metric === 'cap' ? (b.marketCap || '—') : formatRev(b)
      }));
      const rects = computeSquarifiedTreemap(tmItems, padX, bodyTop, innerW, availH);
      const gap = 5;

      // Verify proportional area accuracy
      const totalVal = tmItems.reduce((s, it) => s + it.value, 0);
      const totalArea = innerW * availH;
      rects.forEach((rc) => {
        const expected = rc.value / totalVal;
        const actual = (rc.w * rc.h) / totalArea;
        if (Math.abs(expected - actual) > 0.015) violations.push(`treemap_area_${rc.brand.id}`);

        const rx = rc.x + gap / 2;
        const ry = rc.y + gap / 2;
        const rw = Math.max(12, rc.w - gap);
        const rh = Math.max(12, rc.h - gap);
        const b = rc.brand;

        ctx.fillStyle = b.brandColor || '#111827';
        rRect(ctx, rx, ry, rw, rh, 10);
        ctx.fill();

        // Subtle inner highlight border
        ctx.strokeStyle = b.textColor === '#FFFFFF' ? 'rgba(255,255,255,0.14)' : 'rgba(17,24,39,0.12)';
        ctx.lineWidth = 1;
        ctx.stroke();

        const pad = rw < 130 || rh < 105 ? 10 : 14;
        const fg = b.textColor || '#FFFFFF';

        // Top-right rank badge
        if (rw >= 90 && rh >= 64) {
          ctx.fillStyle = fg === '#FFFFFF' ? 'rgba(255,255,255,0.78)' : 'rgba(17,24,39,0.72)';
          ctx.font = `700 ${rw < 135 ? 12 : 14}px monospace`;
          ctx.textAlign = 'right';
          ctx.fillText(`#${rc.rank}`, rx + rw - pad, ry + pad + 13);
          ctx.textAlign = 'left';
        }

        // Top-left high-contrast logo
        const logoSz = Math.min(44, Math.max(22, Math.floor(Math.min(rw, rh) * 0.24)));
        if (rw >= 84 && rh >= 84) {
          drawCanvasBrandLogo(ctx, b, rx + pad, ry + pad, logoSz, { onColor: true, badgePlate: true, iconColor: fg });
        }

        // Bottom-left brand name + bold metric (auto-scaled so ZERO overflow)
        const availTextW = Math.max(24, rw - pad * 2);
        const valSize = rw >= 260 && rh >= 180 ? 34 : (rw >= 170 && rh >= 120 ? 24 : (rw >= 110 && rh >= 84 ? 17 : 13));
        const nameSize = rw >= 260 && rh >= 180 ? 20 : (rw >= 170 && rh >= 120 ? 16 : (rw >= 110 && rh >= 84 ? 13 : 11));

        ctx.fillStyle = fg;
        ctx.font = `800 ${valSize}px "Inter", monospace`;
        const valY = ry + rh - pad;
        const fittedVal = fitTxt(ctx, rc.valText, availTextW);
        if (measureW(ctx, fittedVal) > availTextW + 2) violations.push(`tm_val_overflow_${b.id}`);
        ctx.fillText(fittedVal, rx + pad, valY);

        if (rh >= 68) {
          ctx.font = `700 ${nameSize}px "Inter", "PingFang SC", sans-serif`;
          const nameY = valY - valSize - 5;
          const shortZh = b.zh.replace(/\s*\(.*?\)/g, '');
          const fittedName = fitTxt(ctx, shortZh, availTextW);
          if (nameY > ry + pad + (rh >= 84 ? logoSz : 0) + 4) {
            ctx.fillText(fittedName, rx + pad, nameY);
          }
        }
      });
    } else if (cfg.layout === 'bento_dossier' && focus) {
      const b = focus;
      const sec = secMap[b.sector] || { zh: b.sector };
      const gap = 14;
      let curY = bodyTop;

      // 1. Top Full-Color Hero Card
      const heroH = 212;
      ctx.fillStyle = b.brandColor || '#111827';
      rRect(ctx, padX, curY, innerW, heroH, 16);
      ctx.fill();

      const fg = b.textColor || '#FFFFFF';
      drawCanvasBrandLogo(ctx, b, padX + 24, curY + 26, 78, { onColor: true, badgePlate: true, iconColor: fg, radius: 18 });

      ctx.fillStyle = fg === '#FFFFFF' ? 'rgba(255,255,255,0.78)' : 'rgba(17,24,39,0.72)';
      ctx.font = '700 14px monospace';
      ctx.fillText(`#${String(b.rank).padStart(3, '0')} / 100  ·  ${sec.zh}  ·  ${b.headquarters}  ·  EST. ${b.founded}`, padX + 120, curY + 46);

      ctx.fillStyle = fg;
      ctx.font = '800 38px "Inter", "PingFang SC", sans-serif';
      ctx.fillText(fitTxt(ctx, `${b.zh}  ${b.en}`, innerW - 144), padX + 120, curY + 96);

      ctx.fillStyle = fg === '#FFFFFF' ? 'rgba(255,255,255,0.92)' : 'rgba(17,24,39,0.88)';
      ctx.font = '600 17px "Inter", "PingFang SC", sans-serif';
      const sloganLines = wrapTxt(ctx, `“${b.philosophy}”`, innerW - 48, 2);
      sloganLines.forEach((ln, i) => ctx.fillText(ln, padX + 24, curY + 148 + i * 25));
      curY += heroH + gap;

      // 2. Dual-Core KPI Cards
      const kpiH = 144;
      const kpiW = (innerW - gap) / 2;
      [
        { h: '最新年度营收 (FY24/25)', v: formatRev(b), s: b.revMeta },
        { h: '最新市值 / 估值 & 利润率', v: b.marketCap || '非上市', s: `${b.profitMargin || '—'} · ${b.tierTag}` }
      ].forEach((kp, idx) => {
        const kx = padX + idx * (kpiW + gap);
        ctx.fillStyle = pal.card;
        rRect(ctx, kx, curY, kpiW, kpiH, 14);
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.stroke();

        ctx.fillStyle = pal.sub;
        ctx.font = '700 14px "Inter", "PingFang SC", sans-serif';
        ctx.fillText(kp.h, kx + 20, curY + 34);

        ctx.fillStyle = pal.ink;
        ctx.font = `800 ${String(kp.v).length > 8 ? 34 : 44}px "Inter", monospace`;
        ctx.fillText(fitTxt(ctx, kp.v, kpiW - 40), kx + 20, curY + 92);

        ctx.fillStyle = pal.sub;
        ctx.font = '500 13.5px "Inter", "PingFang SC", sans-serif';
        ctx.fillText(fitTxt(ctx, kp.s, kpiW - 40), kx + 20, curY + kpiH - 18);
      });
      curY += kpiH + gap;

      // 3. Revenue Breakdown Stacked Progress Bar Card
      const brkH = 132;
      ctx.fillStyle = pal.card;
      rRect(ctx, padX, curY, innerW, brkH, 14);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      ctx.fillStyle = pal.sub;
      ctx.font = '700 14px "Inter", "PingFang SC", sans-serif';
      ctx.fillText('核心业务营收占比结构（Top 3 Revenue Breakdown）', padX + 20, curY + 32);

      const segs = Array.isArray(b.revenueBreakdown) ? b.revenueBreakdown : [];
      const barX = padX + 20, barY = curY + 48, barW = innerW - 40, barH = 28;
      ctx.save();
      rRect(ctx, barX, barY, barW, barH, 6);
      ctx.clip();
      let sx = barX;
      segs.forEach((seg, si) => {
        const sw = (seg.share / 100) * barW;
        const col = si === 0 ? b.brandColor : pal.segColors[si % pal.segColors.length];
        ctx.fillStyle = col;
        ctx.fillRect(sx, barY, sw, barH);
        if (si > 0) { ctx.fillStyle = pal.card; ctx.fillRect(sx - 1, barY, 2, barH); }
        if (seg.share >= 12) {
          ctx.fillStyle = si === 0 ? fg : '#FFFFFF';
          ctx.font = '700 13px monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${seg.share}%`, sx + sw / 2, barY + 19);
          ctx.textAlign = 'left';
        }
        sx += sw;
      });
      ctx.restore();

      // Legend line below bar
      let lgX = barX;
      segs.forEach((seg, si) => {
        const col = si === 0 ? b.brandColor : pal.segColors[si % pal.segColors.length];
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(lgX + 5, curY + 102, 5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.ink;
        ctx.font = '600 14px "Inter", "PingFang SC", sans-serif';
        const txt = `${seg.label} ${seg.share}%`;
        ctx.fillText(txt, lgX + 16, curY + 107);
        lgX += measureW(ctx, txt) + 34;
      });
      curY += brkH + gap;

      // 4. Dual-Column Info Card (Left: Business Model Tags + Products | Right: 3-Node Timeline)
      const moatH = 166;
      const midH = Math.max(240, bodyBottom - curY - moatH - gap);
      const colW = (innerW - gap) / 2;

      // Left col
      ctx.fillStyle = pal.card;
      rRect(ctx, padX, curY, colW, midH, 14);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      ctx.fillStyle = pal.sub;
      ctx.font = '700 14px "Inter", "PingFang SC", sans-serif';
      ctx.fillText('商业模式标签 & 旗舰产品', padX + 20, curY + 32);

      let tx = padX + 20, ty = curY + 48;
      ctx.font = '700 13px "Inter", "PingFang SC", sans-serif';
      (b.businessModelTags || []).forEach((tag) => {
        const tw = measureW(ctx, tag) + 22;
        if (tx + tw > padX + colW - 18) { tx = padX + 20; ty += 34; }
        ctx.fillStyle = b.brandColor;
        rRect(ctx, tx, ty, tw, 26, 13);
        ctx.fill();
        ctx.fillStyle = fg;
        ctx.fillText(tag, tx + 11, ty + 18);
        tx += tw + 8;
      });

      const prodY = ty + 50;
      ctx.fillStyle = pal.sub;
      ctx.font = '700 13px "Inter", "PingFang SC", sans-serif';
      ctx.fillText('代表产品矩阵', padX + 20, prodY);
      ctx.fillStyle = pal.ink;
      ctx.font = '600 15px "Inter", "PingFang SC", sans-serif';
      wrapTxt(ctx, (b.products || []).join('  ·  '), colW - 40, 3).forEach((ln, i) => {
        ctx.fillText(ln, padX + 20, prodY + 26 + i * 24);
      });

      const orgY = prodY + 106;
      if (orgY + 40 < curY + midH) {
        ctx.fillStyle = pal.sub;
        ctx.font = '600 13px "Inter", "PingFang SC", sans-serif';
        wrapTxt(ctx, `创始人：${b.founder} · ${b.originStory}`, colW - 40, 2).forEach((ln, i) => {
          ctx.fillText(ln, padX + 20, orgY + i * 21);
        });
      }

      // Right col: 3-Node Micro Timeline
      const rx = padX + colW + gap;
      ctx.fillStyle = pal.card;
      rRect(ctx, rx, curY, colW, midH, 14);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      ctx.fillStyle = pal.sub;
      ctx.font = '700 14px "Inter", "PingFang SC", sans-serif';
      ctx.fillText('关键发展微时间轴', rx + 20, curY + 32);

      const nodes = (b.milestones || []).slice(0, 3);
      const lineX = rx + 28;
      ctx.strokeStyle = b.brandColor;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(lineX, curY + 62);
      ctx.lineTo(lineX, curY + midH - 36);
      ctx.stroke();

      const nodeStep = (midH - 72) / Math.max(1, nodes.length);
      nodes.forEach((ms, ni) => {
        const ny = curY + 62 + ni * nodeStep;
        ctx.fillStyle = b.brandColor;
        ctx.beginPath(); ctx.arc(lineX, ny, 5.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = pal.ink;
        ctx.font = '600 14px "Inter", "PingFang SC", sans-serif';
        wrapTxt(ctx, ms, colW - 58, 3).forEach((ln, li) => {
          ctx.fillText(ln, lineX + 16, ny + 5 + li * 21);
        });
      });
      curY += midH + gap;

      // 5. Bottom Moat / Commercial Trivia Card
      const finalMoatH = bodyBottom - curY;
      ctx.fillStyle = pal.card;
      rRect(ctx, padX, curY, innerW, finalMoatH, 14);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.fillStyle = b.brandColor;
      rRect(ctx, padX, curY, 6, finalMoatH, 3);
      ctx.fill();

      ctx.fillStyle = pal.sub;
      ctx.font = '700 14px "Inter", "PingFang SC", sans-serif';
      ctx.fillText('商业护城河与传播冷知识（Moat & Insight）', padX + 22, curY + 32);
      ctx.fillStyle = pal.ink;
      ctx.font = '600 16.5px "Inter", "PingFang SC", sans-serif';
      const maxL = Math.max(2, Math.floor((finalMoatH - 48) / 26));
      wrapTxt(ctx, b.highlight, innerW - 44, maxL).forEach((ln, i) => {
        ctx.fillText(ln, padX + 22, curY + 64 + i * 26);
      });
    } else if (cfg.layout === 'pk_tape') {
      const pks = gbState.pkIds.map((id) => all.find((x) => x.id === id)).filter(Boolean);
      const left = pks[0] || all[0];
      const right = pks[1] || all[1];
      const gap = 14;
      let curY = bodyTop;

      // 1. Dual BrandColor Top Hero
      const heroH = 160;
      const halfW = (innerW - 18) / 2;
      [left, right].forEach((b, ci) => {
        const hx = padX + ci * (halfW + 18);
        ctx.fillStyle = b.brandColor;
        rRect(ctx, hx, curY, halfW, heroH, 14);
        ctx.fill();
        drawCanvasBrandLogo(ctx, b, hx + 20, curY + 22, 60, { onColor: true, badgePlate: true, iconColor: b.textColor });
        ctx.fillStyle = b.textColor;
        ctx.font = '800 30px "Inter", "PingFang SC", sans-serif';
        ctx.fillText(fitTxt(ctx, b.zh, halfW - 108), hx + 94, curY + 56);
        ctx.font = '600 14px monospace';
        ctx.fillStyle = b.textColor === '#FFFFFF' ? 'rgba(255,255,255,0.82)' : 'rgba(17,24,39,0.75)';
        ctx.fillText(fitTxt(ctx, `${b.headquarters} · EST.${b.founded}`, halfW - 108), hx + 94, curY + 82);
        ctx.fillStyle = b.textColor;
        ctx.font = '600 13.5px "Inter", "PingFang SC", sans-serif';
        ctx.fillText(fitTxt(ctx, (b.businessModelTags || []).join(' · '), halfW - 40), hx + 20, curY + heroH - 22);
      });
      // Center VS pill
      ctx.fillStyle = pal.card;
      ctx.beginPath(); ctx.arc(padX + innerW / 2, curY + heroH / 2, 26, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = pal.ink;
      ctx.font = '900 18px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('VS', padX + innerW / 2, curY + heroH / 2 + 1);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
      curY += heroH + gap;

      // 2. Bidirectional Visual Data Comparison Bars (Tale of the Tape)
      const tugH = 264;
      ctx.fillStyle = pal.card;
      rRect(ctx, padX, curY, innerW, tugH, 14);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.lineWidth = 1;
      ctx.stroke();

      ctx.fillStyle = pal.sub;
      ctx.font = '700 14px "Inter", "PingFang SC", sans-serif';
      ctx.fillText('硬核财务与历史指标双向对垒', padX + 20, curY + 32);

      const metrics = [
        { lbl: '最新年营收', lv: left.revUsdB || 0, rv: right.revUsdB || 0, lt: formatRev(left), rt: formatRev(right) },
        { lbl: '最新市值', lv: left.marketCapUsdB || 0, rv: right.marketCapUsdB || 0, lt: left.marketCap || '非上市', rt: right.marketCap || '非上市' },
        { lbl: '品牌历史', lv: 2026 - left.founded, rv: 2026 - right.founded, lt: `${2026 - left.founded} 年`, rt: `${2026 - right.founded} 年` },
        { lbl: '利润率指标', lv: Math.max(0, left.profitMarginPct || 0), rv: Math.max(0, right.profitMarginPct || 0), lt: left.profitMargin || '未披露', rt: right.profitMargin || '未披露' }
      ];
      const cx = padX + innerW / 2;
      const midLblW = 104;
      const halfBarW = 248;
      metrics.forEach((m, idx) => {
        const my = curY + 72 + idx * 50;
        const mx = Math.max(1, m.lv, m.rv);
        const lw = Math.round((m.lv / mx) * halfBarW);
        const rw = Math.round((m.rv / mx) * halfBarW);

        // Center label
        ctx.fillStyle = pal.sub;
        ctx.font = '700 13px "Inter", "PingFang SC", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(m.lbl, cx, my + 4);

        // Left bar
        const lEnd = cx - midLblW / 2 - 8;
        ctx.fillStyle = pal.track;
        rRect(ctx, lEnd - halfBarW, my - 8, halfBarW, 16, 4); ctx.fill();
        if (lw > 0) { ctx.fillStyle = left.brandColor; rRect(ctx, lEnd - lw, my - 8, lw, 16, 4); ctx.fill(); }
        ctx.fillStyle = pal.ink;
        ctx.font = `${m.lv >= m.rv ? '800' : '600'} 14px monospace`;
        ctx.textAlign = 'right';
        ctx.fillText(fitTxt(ctx, m.lt, 152), lEnd - halfBarW - 12, my + 5);

        // Right bar
        const rStart = cx + midLblW / 2 + 8;
        ctx.fillStyle = pal.track;
        rRect(ctx, rStart, my - 8, halfBarW, 16, 4); ctx.fill();
        if (rw > 0) { ctx.fillStyle = right.brandColor; rRect(ctx, rStart, my - 8, rw, 16, 4); ctx.fill(); }
        ctx.fillStyle = pal.ink;
        ctx.font = `${m.rv >= m.lv ? '800' : '600'} 14px monospace`;
        ctx.textAlign = 'left';
        ctx.fillText(fitTxt(ctx, m.rt, 152), rStart + halfBarW + 12, my + 5);
      });
      curY += tugH + gap;

      // 3. Compact 1v1 Comparison Cards filling remaining height cleanly
      const remH = bodyBottom - curY;
      const sections = [
        { h: '核心理念 1v1', l: left.philosophy, r: right.philosophy },
        { h: '旗舰产品 1v1', l: (left.products || []).join(' · '), r: (right.products || []).join(' · ') },
        { h: '商业护城河与冷知识', l: left.highlight, r: right.highlight }
      ];
      const secH = (remH - gap * (sections.length - 1)) / sections.length;
      sections.forEach((sec, si) => {
        const sy = curY + si * (secH + gap);
        ctx.fillStyle = pal.card;
        rRect(ctx, padX, sy, innerW, secH, 12);
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.stroke();

        ctx.fillStyle = pal.sub;
        ctx.font = '700 13.5px "Inter", "PingFang SC", sans-serif';
        ctx.fillText(sec.h, padX + 20, sy + 28);

        // Middle vertical divider
        ctx.strokeStyle = pal.border;
        ctx.beginPath();
        ctx.moveTo(cx, sy + 40);
        ctx.lineTo(cx, sy + secH - 14);
        ctx.stroke();

        const txtW = innerW / 2 - 36;
        const maxL = Math.max(2, Math.floor((secH - 46) / 22));
        ctx.fillStyle = pal.ink;
        ctx.font = '500 14.5px "Inter", "PingFang SC", sans-serif';
        wrapTxt(ctx, sec.l, txtW, maxL).forEach((ln, li) => ctx.fillText(ln, padX + 20, sy + 56 + li * 22));
        wrapTxt(ctx, sec.r, txtW, maxL).forEach((ln, li) => ctx.fillText(ln, cx + 18, sy + 56 + li * 22));
      });
    } else {
      // Mode D: Power Map (Country or Sector Ranking + Brand Color Logo Badges)
      const isSector = cfg.powerMapGroup === 'sector';
      let groups = [];
      if (isSector) {
        groups = (gbState.data?.sectors || []).map((s) => {
          const items = all.filter((b) => b.sector === s.id).sort((a, b) => b.revUsdB - a.revUsdB);
          const rev = items.reduce((acc, b) => acc + b.revUsdB, 0);
          return { label: s.zh, metric: rev, metricText: `$${Math.round(rev)}B · ${items.length}家`, color: s.color, items };
        }).sort((a, b) => b.metric - a.metric).slice(0, 10);
      } else {
        const byC = {};
        all.forEach((b) => {
          if (!byC[b.iso3]) byC[b.iso3] = { label: b.countryZh, iso3: b.iso3, items: [], rev: 0 };
          byC[b.iso3].items.push(b);
          byC[b.iso3].rev += b.revUsdB || 0;
        });
        groups = Object.values(byC)
          .sort((a, b) => b.items.length - a.items.length || b.rev - a.rev)
          .slice(0, 10)
          .map((g) => ({
            label: g.label,
            metric: g.items.length,
            metricText: `${g.items.length} 家 · $${Math.round(g.rev)}B`,
            color: g.iso3 === 'CHN' ? '#E60012' : '#2563EB',
            items: g.items.sort((a, b) => b.revUsdB - a.revUsdB)
          }));
      }

      const maxM = Math.max(1, ...groups.map((g) => g.metric));
      const rowGap = 10;
      const rowH = (availH - rowGap * (groups.length - 1)) / Math.max(1, groups.length);

      groups.forEach((g, idx) => {
        const ry = bodyTop + idx * (rowH + rowGap);
        ctx.fillStyle = pal.card;
        rRect(ctx, padX, ry, innerW, rowH, 12);
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.lineWidth = 1;
        ctx.stroke();

        // Top line: Rank + Name + Progress Bar + Metric
        const topY = ry + 26;
        ctx.fillStyle = pal.ink;
        ctx.font = '800 15.5px "Inter", "PingFang SC", sans-serif';
        ctx.fillText(fitTxt(ctx, `${String(idx + 1).padStart(2, '0')}  ${g.label}`, 185), padX + 18, topY);

        const barX = padX + 206;
        const metricW = 160;
        const barW = Math.max(120, innerW - 226 - metricW);
        ctx.fillStyle = pal.track;
        rRect(ctx, barX, topY - 10, barW, 11, 5); ctx.fill();
        ctx.fillStyle = g.color;
        rRect(ctx, barX, topY - 10, Math.max(14, (g.metric / maxM) * barW), 11, 5); ctx.fill();

        ctx.fillStyle = pal.ink;
        ctx.font = '700 14px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(g.metricText, W - padX - 18, topY);
        ctx.textAlign = 'left';

        // Bottom line: Tiled BrandLogo badges with brand short name
        let bx = padX + 18;
        const by = ry + rowH - 36;
        const chipH = 26;
        const maxBx = W - padX - 18;
        ctx.font = '600 12px "Inter", "PingFang SC", sans-serif';
        for (let bi = 0; bi < g.items.length; bi++) {
          const b = g.items[bi];
          const shortName = b.zh.replace(/\s*\(.*?\)/g, '');
          const chipW = 24 + measureW(ctx, shortName) + 14;
          if (bx + chipW > maxBx) break;
          ctx.fillStyle = pal.soft;
          rRect(ctx, bx, by, chipW, chipH, 13);
          ctx.fill();
          ctx.strokeStyle = pal.border;
          ctx.stroke();
          drawCanvasBrandLogo(ctx, b, bx + 3, by + 3, 20, { radius: 10 });
          ctx.fillStyle = pal.ink;
          ctx.fillText(shortName, bx + 28, by + 17);
          bx += chipW + 7;
        }
      });
    }

    // Minimalist Unified Footer (Gallery White / Obsidian Dark, zero beige!)
    ctx.fillStyle = pal.card;
    rRect(ctx, padX, footerTop, innerW, footerH, 14);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1;
    ctx.stroke();

    const qrSize = footerH - 20;
    const qrX = W - padX - qrSize - 12;
    const qrY = footerTop + 10;
    ctx.fillStyle = '#FFFFFF';
    rRect(ctx, qrX, qrY, qrSize, qrSize, 8);
    ctx.fill();
    ctx.strokeStyle = '#E5E7EB';
    ctx.stroke();

    if (qrImg && qrLoaded) {
      try { ctx.drawImage(qrImg, qrX + 7, qrY + 7, qrSize - 14, qrSize - 14); } catch (_) {}
    } else {
      ctx.fillStyle = '#4B5563';
      ctx.font = '700 10.5px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DAVYLAB', qrX + qrSize / 2, qrY + qrSize / 2 - 4);
      ctx.fillText('官方二维码', qrX + qrSize / 2, qrY + qrSize / 2 + 12);
      ctx.textAlign = 'left';
    }

    const leftMaxW = qrX - padX - 28;
    ctx.fillStyle = pal.ink;
    ctx.font = '700 16px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(fitTxt(ctx, '收藏 · 转发 · 关注「DAVYLAB」公众号获取完整交互图鉴', leftMaxW), padX + 18, footerTop + 36);

    ctx.fillStyle = pal.sub;
    ctx.font = '500 13px "Inter", "PingFang SC", sans-serif';
    ctx.fillText(fitTxt(ctx, cfg.footerNote || '', leftMaxW), padX + 18, footerTop + 64);

    ctx.fillStyle = pal.ink;
    ctx.font = '700 13.5px monospace';
    ctx.fillText(fitTxt(ctx, 'FinHub · Global 100 Brands · By DAVYLAB', leftMaxW), padX + 18, footerTop + footerH - 18);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const audit = {
      ok: violations.length === 0,
      layout: cfg.layout,
      theme: cfg.theme,
      scale,
      width: W * scale,
      height: H * scale,
      titleChars: unicodeLen(title),
      titleWithin20: unicodeLen(title) <= 20,
      violations
    };
    cfg.lastAudit = audit;
    if (typeof document !== 'undefined') {
      const cnt = document.getElementById('fhgb-title-cnt');
      if (cnt) {
        cnt.textContent = `${audit.titleChars}/20 字`;
        cnt.style.color = audit.titleWithin20 ? '#059669' : '#DC2626';
      }
    }
    return audit;
  }

  function renderPosterControls() {
    const panel = typeof document !== 'undefined' ? document.getElementById('poster-custom-panel') : null;
    if (!panel) return;
    const cfg = gbState.poster;
    const all = (gbState.data && gbState.data.brands) || [];
    const lay = POSTER_LAYOUTS.find((l) => l.id === cfg.layout) || POSTER_LAYOUTS[0];
    const effTitle = (cfg.customTitle || '').trim() || lay.defaultTitle;
    const tLen = unicodeLen(effTitle);

    panel.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div>
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;">1. 选择社媒海报模式（3:4 竖屏）</div>
          <div style="display:flex;flex-direction:column;gap:5px;">
            ${POSTER_LAYOUTS.map((l) => `
              <button type="button" class="btn-mini" style="text-align:left;padding:7px 9px;${cfg.layout === l.id ? 'background:#111827;color:#FFFFFF;border-color:#111827;font-weight:700;' : ''}"
                onclick="FinHubGlobalBrands.updatePosterField('layout','${l.id}')">${esc(l.zh)}</button>
            `).join('')}
          </div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <div style="flex:1;min-width:130px;">
            <div style="font-size:11.5px;font-weight:700;margin-bottom:5px;">2. 视觉主题（无米黄）</div>
            <div style="display:flex;gap:5px;">
              <button type="button" class="btn-mini" style="flex:1;${cfg.theme === 'light' ? 'background:#111827;color:#fff;font-weight:700;' : ''}" onclick="FinHubGlobalBrands.updatePosterField('theme','light')">☀ 画廊白</button>
              <button type="button" class="btn-mini" style="flex:1;${cfg.theme === 'dark' ? 'background:#111827;color:#fff;font-weight:700;' : ''}" onclick="FinHubGlobalBrands.updatePosterField('theme','dark')">🌙 金融黑</button>
            </div>
          </div>
          <div style="flex:1;min-width:120px;">
            <div style="font-size:11.5px;font-weight:700;margin-bottom:5px;">导出清晰度</div>
            <div style="display:flex;gap:5px;">
              <button type="button" class="btn-mini" style="flex:1;${cfg.scale === 2 ? 'background:#2563EB;color:#fff;border-color:#2563EB;font-weight:700;' : ''}" onclick="FinHubGlobalBrands.updatePosterField('scale',2)">2× 超清</button>
              <button type="button" class="btn-mini" style="flex:1;${cfg.scale === 3 ? 'background:#2563EB;color:#fff;border-color:#2563EB;font-weight:700;' : ''}" onclick="FinHubGlobalBrands.updatePosterField('scale',3)">3× 印刷</button>
            </div>
          </div>
        </div>

        ${cfg.layout === 'treemap' ? `
          <div>
            <div style="font-size:11.5px;font-weight:700;margin-bottom:5px;">矩形树图筛选范围</div>
            <select class="inp" style="width:100%;" onchange="FinHubGlobalBrands.updatePosterField('treemapScope', this.value)">
              ${TREEMAP_SCOPES.map((sc) => `<option value="${esc(sc.id)}" ${cfg.treemapScope === sc.id ? 'selected' : ''}>${esc(sc.zh)}</option>`).join('')}
            </select>
          </div>
        ` : ''}

        ${cfg.layout === 'bento_dossier' ? `
          <div>
            <div style="font-size:11.5px;font-weight:700;margin-bottom:5px;">选择展示品牌 (100家)</div>
            <select class="inp" style="width:100%;" onchange="FinHubGlobalBrands.updatePosterField('brandId', this.value)">
              ${all.map((b) => `<option value="${esc(b.id)}" ${cfg.brandId === b.id ? 'selected' : ''}>#${b.rank} ${esc(b.zh)} (${esc(b.countryZh)} · ${formatRev(b)})</option>`).join('')}
            </select>
          </div>
        ` : ''}

        ${cfg.layout === 'pk_tape' ? `
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;">
            ${[0, 1].map((slot) => `
              <select class="inp" style="width:100%;font-size:11.5px;" onchange="FinHubGlobalBrands.setPkSlot(${slot}, this.value);FinHubGlobalBrands.updatePosterField('layout','pk_tape')">
                ${all.map((b) => `<option value="${esc(b.id)}" ${gbState.pkIds[slot] === b.id ? 'selected' : ''}>${esc(b.zh)}</option>`).join('')}
              </select>
            `).join('')}
          </div>
        ` : ''}

        ${cfg.layout === 'power_map' ? `
          <div style="display:flex;gap:6px;">
            <button type="button" class="btn-mini" style="flex:1;${cfg.powerMapGroup === 'country' ? 'background:#111827;color:#fff;' : ''}" onclick="FinHubGlobalBrands.updatePosterField('powerMapGroup','country')">按所属国家</button>
            <button type="button" class="btn-mini" style="flex:1;${cfg.powerMapGroup === 'sector' ? 'background:#111827;color:#fff;' : ''}" onclick="FinHubGlobalBrands.updatePosterField('powerMapGroup','sector')">按十大行业</button>
          </div>
        ` : ''}

        <div>
          <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;margin-bottom:5px;">
            <span>3. 自定义标题（小绿书 ≤20 字）</span>
            <span id="fhgb-title-cnt" class="mono" style="color:${tLen <= 20 ? '#059669' : '#DC2626'};">${tLen}/20 字</span>
          </div>
          <input class="inp" style="width:100%;box-sizing:border-box;margin-bottom:6px;" value="${esc(cfg.customTitle)}" placeholder="留空自动生成短标题" oninput="FinHubGlobalBrands.updatePosterField('customTitle', this.value, true)" />
          <input class="inp" style="width:100%;box-sizing:border-box;" value="${esc(cfg.customSubtitle)}" placeholder="留空自动生成副标题" oninput="FinHubGlobalBrands.updatePosterField('customSubtitle', this.value, true)" />
        </div>
      </div>
    `;
  }

  async function ensureLoaded() {
    if (gbState.loaded || gbState.loading) return gbState.data;
    gbState.loading = true;
    gbState.error = null;
    try {
      const res = await fetch(DATA_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      gbState.data = await res.json();
      gbState.loaded = true;
    } catch (err) {
      gbState.error = err && err.message ? err.message : String(err);
    } finally {
      gbState.loading = false;
      render();
    }
    return gbState.data;
  }

  async function ensureFortune500Loaded(forceReload) {
    if (!forceReload && (gbState.f500Loaded || gbState.f500Loading)) return gbState.f500Data;
    gbState.f500Loading = true;
    gbState.f500Error = null;
    render();
    try {
      const res = await fetch(F500_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      gbState.f500Data = await res.json();
      gbState.f500Loaded = true;
    } catch (err) {
      gbState.f500Error = err && err.message ? err.message : String(err);
    } finally {
      gbState.f500Loading = false;
      render();
    }
    return gbState.f500Data;
  }

  function restoreFocusById(id, pos) {
    if (typeof document === 'undefined') return;
    const next = document.getElementById(id);
    if (!next) return;
    try { next.focus({ preventScroll: true }); } catch (_) { try { next.focus(); } catch (__) {} }
    if (typeof next.setSelectionRange === 'function') {
      const len = String(next.value || '').length;
      const p = (typeof pos === 'number' && pos >= 0) ? Math.min(pos, len) : len;
      try { next.setSelectionRange(p, p); } catch (_) {}
    }
  }

  function restoreFocus(pos) {
    restoreFocusById(SEARCH_ID, pos);
  }

  function normalizeLayoutId(id) {
    if (id === 'brand_dossier') return 'bento_dossier';
    if (id === 'brand_pk') return 'pk_tape';
    if (id === 'country_ranking') return 'power_map';
    return POSTER_LAYOUTS.some((l) => l.id === id) ? id : 'treemap';
  }

  window.FinHubGlobalBrands = {
    THEMES,
    POSTER_LAYOUTS,
    POSTER_FORMATS,
    TREEMAP_SCOPES,
    computeSquarifiedTreemap,
    renderBrandLogoHtml,
    init(dataOverride) {
      gbState.initialized = true;
      gbState.theme = loadInitialTheme();
      gbState.poster.theme = gbState.theme;
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function' && !window.__fhgbThemeBound) {
        window.__fhgbThemeBound = true;
        window.addEventListener('finhub:themechange', (e) => {
          const next = e && e.detail && e.detail.isDark ? 'dark' : 'light';
          if (gbState.theme !== next) {
            gbState.theme = next;
            gbState.poster.theme = next;
            render();
          }
        });
      }
      if (dataOverride) {
        gbState.data = dataOverride;
        gbState.loaded = true;
        gbState.loading = false;
        gbState.error = null;
        render();
        return Promise.resolve(gbState.data);
      }
      render();
      return ensureLoaded();
    },
    reload() {
      gbState.loaded = false;
      gbState.loading = false;
      gbState.error = null;
      return ensureLoaded();
    },
    render,
    setTheme(t) {
      gbState.theme = t === 'dark' ? 'dark' : 'light';
      gbState.poster.theme = gbState.theme;
      try { if (typeof localStorage !== 'undefined') localStorage.setItem(THEME_KEY, gbState.theme); } catch (_) {}
      render();
    },
    setTab(t) { gbState.tab = t; render(); },
    onSearchCompStart() { isSearchComposing = true; },
    onSearchCompEnd(val) { isSearchComposing = false; this.setSearch(val, null, true); },
    setSearch(val, evt, force) {
      if (!force && (isSearchComposing || (evt && evt.isComposing))) return;
      const prev = typeof document !== 'undefined' ? document.getElementById(SEARCH_ID) : null;
      const pos = prev && typeof prev.selectionStart === 'number' ? prev.selectionStart : null;
      gbState.searchQuery = String(val || '');
      render();
      restoreFocus(pos);
    },
    setSector(id) { gbState.sectorFilter = id || 'all'; render(); },
    setMacroDim(id) { gbState.macroDimFilter = id || 'all'; render(); },
    setBadgeSortMode(m) { gbState.badgeSortMode = m || 'composite'; render(); },
    setCountry(iso3) { gbState.countryFilter = iso3 || 'all'; render(); },
    setEra(id) { gbState.eraFilter = id || 'all'; render(); },
    setSort(k) { gbState.sortKey = k || 'rank_asc'; render(); },
    resetFilters() {
      gbState.searchQuery = '';
      gbState.sectorFilter = 'all';
      gbState.macroDimFilter = 'all';
      gbState.countryFilter = 'all';
      gbState.eraFilter = 'all';
      render();
    },
    jumpCountryFilter(iso3) { gbState.countryFilter = iso3; gbState.sectorFilter = 'all'; gbState.macroDimFilter = 'all'; gbState.tab = 'gallery'; render(); },
    jumpSectorFilter(sec) { gbState.sectorFilter = sec; gbState.countryFilter = 'all'; gbState.macroDimFilter = 'all'; gbState.tab = 'gallery'; render(); },
    jumpMacroDimFilter(dim) { gbState.macroDimFilter = dim; gbState.sectorFilter = 'all'; gbState.countryFilter = 'all'; gbState.tab = 'gallery'; render(); },
    toggleFortune500(dataOverride) {
      gbState.f500Expanded = !gbState.f500Expanded;
      if (dataOverride) {
        gbState.f500Data = dataOverride;
        gbState.f500Loaded = true;
        gbState.f500Loading = false;
      } else if (gbState.f500Expanded && !gbState.f500Loaded) {
        ensureFortune500Loaded(false);
        return;
      }
      render();
    },
    ensureFortune500Loaded,
    onF500CompStart() { isF500Composing = true; },
    onF500CompEnd(val) { isF500Composing = false; this.setF500Query(val, null, true); },
    setF500Query(val, evt, force) {
      if (!force && (isF500Composing || (evt && evt.isComposing))) return;
      const prev = typeof document !== 'undefined' ? document.getElementById(F500_SEARCH_ID) : null;
      const pos = prev && typeof prev.selectionStart === 'number' ? prev.selectionStart : null;
      gbState.f500Query = String(val || '');
      render();
      restoreFocusById(F500_SEARCH_ID, pos);
    },
    setF500Filter(key, val) { gbState[key] = val; render(); },
    pickRepresentativeBrands,
    openDetail(id) { gbState.detailId = id; render(); },
    closeDetail() { gbState.detailId = null; render(); },
    applyPkPreset(presetId) {
      const p = ((gbState.data && gbState.data.pkPresets) || []).find((x) => x.id === presetId);
      if (p) { gbState.pkIds = p.ids.slice(0, 2); render(); }
    },
    setPkSlot(idx, brandId) {
      const next = gbState.pkIds.slice();
      next[idx] = brandId;
      gbState.pkIds = next.filter(Boolean).slice(0, 2);
      render();
    },
    addToPk(brandId) {
      if (!gbState.pkIds.includes(brandId)) {
        gbState.pkIds = [brandId, gbState.pkIds[0] || 'apple'];
      }
      gbState.detailId = null;
      gbState.tab = 'pk';
      render();
    },
    locateCountryOnMap(iso3) {
      gbState.detailId = null;
      render();
      if (typeof window.state !== 'undefined') window.state.macroTab = 'map';
      if (typeof window.renderWorldMacro === 'function') window.renderWorldMacro();
      if (typeof window.selectMacroMapCountry === 'function') window.selectMacroMapCountry(iso3);
      const sec = document.getElementById('sec-macro-econ');
      if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    openPoster(layoutId, styleId) {
      const normLay = normalizeLayoutId(layoutId);
      const effStyle = styleId || (gbState.theme === 'dark' ? 'obsidian_dark' : 'gallery_white');
      gbState.poster.layout = normLay;
      gbState.poster.theme = gbState.theme;
      if (typeof window !== 'undefined' && window.FinHubBrandsPoster) {
        window.FinHubBrandsPoster.setOpenConfig(normLay, effStyle, gbState.poster.brandId);
      }
      if (!gbState.loaded) ensureLoaded();
      if (typeof window.openPosterModal === 'function') window.openPosterModal('global_brands_full');
    },
    openBrandPoster(brandId) {
      gbState.detailId = null;
      render();
      gbState.poster.brandId = brandId;
      this.openPoster('bento_dossier');
    },
    updatePosterField(key, val, quietPanel) {
      gbState.poster[key] = val;
      if (typeof window !== 'undefined' && window.FinHubBrandsPoster) {
        if (key === 'theme') window.FinHubBrandsPoster.updateField('style', val === 'dark' ? 'obsidian_dark' : 'gallery_white', quietPanel);
        else window.FinHubBrandsPoster.updateField(key, val, quietPanel);
        return;
      }
      triggerPosterRedraw();
      if (!quietPanel) renderPosterControls();
    },
    renderPosterControls() {
      if (typeof window !== 'undefined' && window.FinHubBrandsPoster) return window.FinHubBrandsPoster.renderPosterControls();
      return renderPosterControls();
    },
    drawPosterCanvas(canvas, st, opts) {
      if (typeof window !== 'undefined' && window.FinHubBrandsPoster) return window.FinHubBrandsPoster.drawPosterCanvas(canvas, st, opts);
      return drawPosterCanvas(canvas);
    },
    getPosterFilenameSlug() {
      if (typeof window !== 'undefined' && window.FinHubBrandsPoster) return window.FinHubBrandsPoster.getPosterFilenameSlug();
      const cfg = gbState.poster;
      return `GLOBAL-BRANDS-${cfg.layout.toUpperCase()}-${cfg.theme.toUpperCase()}-${cfg.scale}X`;
    },
    getFilteredBrands,
    getState: () => gbState
  };
})();
