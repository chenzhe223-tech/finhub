/* ==========================================================================
   FinHub Global 100 Iconic Brands Compendium (全球 100 个知名品牌大赏)
   4 Views: 100-Brand Gallery | Country & Sector Matrix | Century Timeline | PK Arena
   8 Dimensions per Brand + Social Poster Studio (Xiaolvshu/XHS 3:4 & Multi-Ratio)
   ========================================================================== */
(function () {
  'use strict';

  const ROOT_ID = 'global-brands-module-root';
  const STYLE_ID = 'fhgb-scoped-styles';
  const SEARCH_ID = 'fhgb-search-input';
  const DATA_URL = '/data/global-brands-100.json';
  const QR_URL = '/assets/wechat-official-qr.webp';

  const ERA_BUCKETS = [
    { id: 'all',    zh: '全部年代',           min: 0,    max: 9999 },
    { id: 'c19',    zh: '1900 以前 (百年世家)', min: 0,    max: 1899 },
    { id: 'e1949',  zh: '1900–1949 (工业黄金)', min: 1900, max: 1949 },
    { id: 'e1989',  zh: '1950–1989 (全球消费)', min: 1950, max: 1989 },
    { id: 'modern', zh: '1990 至今 (数字/AI)', min: 1990, max: 2030 }
  ];

  const POSTER_LAYOUTS = [
    { id: 'brand_dossier',   zh: '🏛 单品牌八维百科卡', defaultTitle: '全球传奇品牌深度档案' },
    { id: 'brand_pk',        zh: '⚔️ 品牌双雄对决 PK',  defaultTitle: '全球顶级品牌双雄对决' },
    { id: 'country_ranking', zh: '🌍 百强国家与行业榜', defaultTitle: '全球百强品牌国家版图' }
  ];

  const POSTER_FORMATS = [
    { id: 'xhs_34',    zh: '3:4 小绿书 / 小红书', w: 1080, h: 1440 },
    { id: 'short_916', zh: '9:16 抖音 / 视频号',  w: 1080, h: 1920 },
    { id: 'sq_11',     zh: '1:1 方形图文',        w: 1080, h: 1080 },
    { id: 'wide_169',  zh: '16:9 横版头图',       w: 1920, h: 1080 }
  ];

  const gbState = {
    initialized: false,
    loaded: false,
    loading: false,
    error: null,
    data: null,
    tab: 'gallery', // gallery | matrix | timeline | pk
    searchQuery: '',
    sectorFilter: 'all',
    countryFilter: 'all',
    eraFilter: 'all',
    sortKey: 'rank_asc', // rank_asc | rev_desc | founded_asc | name_zh
    detailId: null,
    pkIds: ['apple', 'huawei'],
    poster: {
      layout: 'brand_dossier',
      format: 'xhs_34',
      brandId: 'apple',
      customTitle: '',
      customSubtitle: '',
      footerNote: '数据口径：企业公开年报 / 官方披露 / 商业史文献 · 仅供参考',
      lastAudit: null
    }
  };

  let isSearchComposing = false;
  let qrImg = null;
  let qrLoaded = false;

  function ensureQrImage() {
    if (qrImg || typeof Image === 'undefined') return;
    qrImg = new Image();
    qrImg.crossOrigin = 'anonymous';
    qrImg.onload = () => {
      qrLoaded = true;
      if (typeof window !== 'undefined' && window.state && window.state.posterMode === 'global_brands_full' && typeof window.drawPosterCanvas === 'function') {
        window.drawPosterCanvas();
      }
    };
    qrImg.src = QR_URL;
  }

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

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .fhgb-wrap { display: flex; flex-direction: column; gap: 14px; }
      .fhgb-tabs { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; justify-content: space-between; }
      .fhgb-tab-group { display: flex; flex-wrap: wrap; gap: 6px; }
      .fhgb-tab { border: 1px solid var(--border-hairline); background: var(--bg-card); color: var(--ink-secondary); padding: 6px 13px; border-radius: 999px; font-size: 12.5px; font-weight: 600; cursor: pointer; }
      .fhgb-tab.active { background: var(--border-strong, #22252A); color: var(--bg-card, #fff); border-color: var(--border-strong, #22252A); }
      .fhgb-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
      .fhgb-kpi { border: 1px solid var(--border-hairline); border-radius: 9px; padding: 10px 12px; background: var(--bg-card); }
      .fhgb-kpi-l { font-size: 11px; color: var(--ink-muted); }
      .fhgb-kpi-v { font-size: 20px; font-weight: 800; font-family: var(--font-mono, monospace); color: var(--ink-primary); margin-top: 2px; }
      .fhgb-kpi-s { font-size: 10.5px; color: var(--ink-secondary); margin-top: 2px; }
      .fhgb-toolbar { border: 1px solid var(--border-hairline); border-radius: 10px; padding: 11px 13px; background: var(--bg-card); display: flex; flex-direction: column; gap: 9px; }
      .fhgb-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; justify-content: space-between; }
      .fhgb-search { flex: 1; min-width: 240px; max-width: 420px; padding: 6px 11px; font-size: 12.5px; border: 1px solid var(--border-hairline); border-radius: 7px; background: var(--bg-card); color: var(--ink-primary); }
      .fhgb-chips { display: flex; flex-wrap: wrap; gap: 6px; }
      .fhgb-chip { border: 1px solid var(--border-hairline); background: var(--bg-card); color: var(--ink-secondary); padding: 4px 10px; border-radius: 999px; font-size: 11.5px; cursor: pointer; }
      .fhgb-chip.active { background: var(--accent-gold, #B8862D); color: #fff; border-color: var(--accent-gold, #B8862D); font-weight: 700; }
      .fhgb-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(290px, 1fr)); gap: 11px; }
      .fhgb-card { border: 1px solid var(--border-hairline); border-radius: 10px; padding: 12px 13px; background: var(--bg-card); display: flex; flex-direction: column; gap: 8px; cursor: pointer; transition: border-color .15s, transform .15s, box-shadow .15s; }
      .fhgb-card:hover { border-color: var(--accent-gold, #B8862D); transform: translateY(-1px); box-shadow: 0 6px 18px rgba(0,0,0,0.05); }
      .fhgb-card-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
      .fhgb-rank { font-size: 10.5px; font-family: var(--font-mono, monospace); font-weight: 800; padding: 2px 6px; border-radius: 4px; background: var(--bg-soft, rgba(0,0,0,0.05)); color: var(--ink-secondary); }
      .fhgb-sec-tag { font-size: 10px; font-weight: 700; padding: 2px 7px; border-radius: 999px; color: #fff; white-space: nowrap; }
      .fhgb-name { font-size: 15px; font-weight: 800; color: var(--ink-primary); }
      .fhgb-en { font-size: 11px; color: var(--ink-muted); }
      .fhgb-meta { display: flex; flex-wrap: wrap; gap: 6px; font-size: 11px; color: var(--ink-secondary); font-family: var(--font-mono, monospace); }
      .fhgb-phil { font-size: 12px; color: var(--ink-primary); line-height: 1.5; border-left: 2.5px solid var(--accent-gold, #B8862D); padding-left: 8px; }
      .fhgb-prods { display: flex; flex-wrap: wrap; gap: 4px; }
      .fhgb-prod { font-size: 10.5px; padding: 2px 6px; border-radius: 4px; border: 1px solid var(--border-hairline); background: var(--bg-soft, rgba(0,0,0,0.025)); color: var(--ink-secondary); }
      .fhgb-hl { font-size: 11px; color: var(--ink-secondary); line-height: 1.45; background: rgba(184,134,45,0.06); padding: 6px 8px; border-radius: 6px; }
      .fhgb-panel { border: 1px solid var(--border-hairline); border-radius: 10px; padding: 13px 15px; background: var(--bg-card); }
      .fhgb-matrix-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 14px; }
      .fhgb-bar-row { display: grid; grid-template-columns: 116px 1fr 78px; gap: 10px; align-items: center; padding: 5px 4px; cursor: pointer; border-radius: 5px; }
      .fhgb-bar-row:hover { background: rgba(0,0,0,0.03); }
      .fhgb-bar-track { height: 14px; border-radius: 4px; background: var(--bg-soft, rgba(0,0,0,0.05)); overflow: hidden; }
      .fhgb-bar-fill { height: 100%; border-radius: 4px; }
      .fhgb-era-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(260px, 1fr)); gap: 12px; }
      .fhgb-era-box { border: 1px solid var(--border-hairline); border-radius: 10px; padding: 12px 13px; background: var(--bg-card); }
      .fhgb-pk-table { width: 100%; border-collapse: collapse; font-size: 12.5px; }
      .fhgb-pk-table th, .fhgb-pk-table td { border: 1px solid var(--border-hairline); padding: 9px 10px; vertical-align: top; text-align: left; }
      .fhgb-pk-table th { background: var(--bg-soft, rgba(0,0,0,0.03)); font-weight: 700; width: 116px; color: var(--ink-secondary); }
      .fhgb-modal-mask { position: fixed; inset: 0; background: rgba(15, 23, 42, 0.56); backdrop-filter: blur(4px); z-index: 9800; display: flex; align-items: center; justify-content: center; padding: 16px; }
      .fhgb-modal { width: 100%; max-width: 820px; max-height: 90vh; overflow-y: auto; border-radius: 14px; background: var(--bg-card, #fff); color: var(--ink-primary); border: 1px solid var(--border-hairline); padding: 20px 22px; box-shadow: 0 24px 60px rgba(0,0,0,0.28); }
      .fhgb-dim-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; margin-top: 12px; }
      .fhgb-dim-box { border: 1px solid var(--border-hairline); border-radius: 9px; padding: 11px 12px; background: var(--bg-soft, rgba(0,0,0,0.02)); }
      .fhgb-dim-h { font-size: 11px; font-weight: 800; color: var(--accent-gold, #B8862D); letter-spacing: 0.04em; margin-bottom: 5px; }
    `;
    document.head.appendChild(style);
  }

  function getSectorMap() {
    const secs = (gbState.data && gbState.data.sectors) || [];
    return Object.fromEntries(secs.map((s) => [s.id, s]));
  }

  function getFilteredBrands() {
    const all = (gbState.data && gbState.data.brands) || [];
    const q = (gbState.searchQuery || '').trim().toLowerCase();
    const era = ERA_BUCKETS.find((e) => e.id === gbState.eraFilter) || ERA_BUCKETS[0];

    const list = all.filter((b) => {
      if (gbState.sectorFilter !== 'all' && b.sector !== gbState.sectorFilter) return false;
      if (gbState.countryFilter !== 'all' && b.iso3 !== gbState.countryFilter) return false;
      if (b.founded < era.min || b.founded > era.max) return false;
      if (!q) return true;
      const hay = [
        b.zh, b.en, b.countryZh, b.iso3, b.hqCity, b.founders, b.originStory,
        b.philosophy, b.tierTag, b.highlight, ...(b.products || []), ...(b.milestones || [])
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });

    const sorted = list.slice();
    sorted.sort((a, b) => {
      if (gbState.sortKey === 'rev_desc') return (b.revUsdB || 0) - (a.revUsdB || 0);
      if (gbState.sortKey === 'founded_asc') return (a.founded || 9999) - (b.founded || 9999);
      if (gbState.sortKey === 'name_zh') return String(a.zh).localeCompare(String(b.zh), 'zh-CN');
      return (a.rank || 0) - (b.rank || 0);
    });
    return sorted;
  }

  function formatRev(b) {
    if (!Number.isFinite(b.revUsdB)) return '—';
    return '$' + (b.revUsdB >= 100 ? Math.round(b.revUsdB) : b.revUsdB.toFixed(1)) + 'B';
  }

  function renderGalleryTab(filtered, all, secMap) {
    const countryCounts = {};
    all.forEach((b) => { countryCounts[b.iso3] = { iso3: b.iso3, zh: b.countryZh, n: (countryCounts[b.iso3]?.n || 0) + 1 }; });
    const countries = Object.values(countryCounts).sort((a, b) => b.n - a.n);

    return `
      <div class="fhgb-toolbar">
        <div class="fhgb-row">
          <input id="${SEARCH_ID}" class="fhgb-search" type="search" value="${esc(gbState.searchQuery)}"
            placeholder="搜品牌、国家、创始人、产品或冷知识（如 劳力士 / 乔布斯 / 光刻机 / 瑞士）..."
            oncompositionstart="FinHubGlobalBrands.onSearchCompStart()"
            oncompositionend="FinHubGlobalBrands.onSearchCompEnd(this.value)"
            oninput="FinHubGlobalBrands.setSearch(this.value, event)" />
          <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;">
            <select class="inp" style="padding:5px 8px;font-size:12px;" onchange="FinHubGlobalBrands.setCountry(this.value)">
              <option value="all">所属国家：全部 (${countries.length}国/地)</option>
              ${countries.map((c) => `<option value="${esc(c.iso3)}" ${gbState.countryFilter === c.iso3 ? 'selected' : ''}>${esc(c.zh)} (${c.n})</option>`).join('')}
            </select>
            <select class="inp" style="padding:5px 8px;font-size:12px;" onchange="FinHubGlobalBrands.setEra(this.value)">
              ${ERA_BUCKETS.map((er) => `<option value="${er.id}" ${gbState.eraFilter === er.id ? 'selected' : ''}>${esc(er.zh)}</option>`).join('')}
            </select>
            <select class="inp" style="padding:5px 8px;font-size:12px;" onchange="FinHubGlobalBrands.setSort(this.value)">
              <option value="rank_asc" ${gbState.sortKey === 'rank_asc' ? 'selected' : ''}>排序：大赏编序</option>
              <option value="rev_desc" ${gbState.sortKey === 'rev_desc' ? 'selected' : ''}>排序：年营收高→低</option>
              <option value="founded_asc" ${gbState.sortKey === 'founded_asc' ? 'selected' : ''}>排序：创立最悠久</option>
              <option value="name_zh" ${gbState.sortKey === 'name_zh' ? 'selected' : ''}>排序：中文名称</option>
            </select>
          </div>
        </div>
        <div class="fhgb-chips">
          <button type="button" class="fhgb-chip ${gbState.sectorFilter === 'all' ? 'active' : ''}" onclick="FinHubGlobalBrands.setSector('all')">全部行业 (${all.length})</button>
          ${(gbState.data.sectors || []).map((s) => {
            const cnt = all.filter((b) => b.sector === s.id).length;
            return `<button type="button" class="fhgb-chip ${gbState.sectorFilter === s.id ? 'active' : ''}" onclick="FinHubGlobalBrands.setSector('${esc(s.id)}')">${esc(s.zh)} (${cnt})</button>`;
          }).join('')}
        </div>
      </div>

      <div style="font-size:11.5px;color:var(--ink-secondary);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
        <span>当前命中 <strong>${filtered.length}</strong> / ${all.length} 家全球知名品牌（点击任意品牌卡片查看 8 维度完整百科档案与一键海报）</span>
        ${(gbState.searchQuery || gbState.sectorFilter !== 'all' || gbState.countryFilter !== 'all' || gbState.eraFilter !== 'all')
          ? `<button type="button" class="btn-mini" onclick="FinHubGlobalBrands.resetFilters()">✕ 重置筛选</button>` : ''}
      </div>

      <div class="fhgb-grid">
        ${filtered.length ? filtered.map((b) => {
          const sec = secMap[b.sector] || { zh: b.sector, color: '#475569' };
          return `
            <div class="fhgb-card" data-gb-id="${esc(b.id)}" onclick="FinHubGlobalBrands.openDetail('${esc(b.id)}')">
              <div class="fhgb-card-top">
                <div>
                  <span class="fhgb-rank">#${String(b.rank).padStart(3, '0')}</span>
                  <span style="font-size:11px;color:var(--ink-muted);margin-left:5px;">${esc(b.countryZh)} · ${esc(b.hqCity)}</span>
                </div>
                <span class="fhgb-sec-tag" style="background:${sec.color};">${esc(sec.zh)}</span>
              </div>
              <div>
                <div class="fhgb-name">${esc(b.zh)} <span class="fhgb-en">${esc(b.en)}</span></div>
              </div>
              <div class="fhgb-meta">
                <span>创于 ${b.founded}</span>
                <span>·</span>
                <span>营收 ${formatRev(b)}</span>
                <span>·</span>
                <span style="color:var(--accent-gold,#B8862D);font-weight:700;">${esc(b.tierTag)}</span>
              </div>
              <div class="fhgb-phil">${esc(b.philosophy)}</div>
              <div class="fhgb-prods">
                ${(b.products || []).slice(0, 4).map((p) => `<span class="fhgb-prod">${esc(p)}</span>`).join('')}
              </div>
              <div class="fhgb-hl">💡 ${esc(b.highlight)}</div>
            </div>
          `;
        }).join('') : `<div style="grid-column:1/-1;padding:28px;text-align:center;color:var(--ink-muted);border:1px dashed var(--border-hairline);border-radius:10px;">未匹配到品牌，请换个关键词（如 苹果 / 爱马仕 / 瑞士 / 制药）。</div>`}
      </div>
    `;
  }

  function renderMatrixTab(all, secMap) {
    const byCountry = {};
    all.forEach((b) => {
      if (!byCountry[b.iso3]) byCountry[b.iso3] = { iso3: b.iso3, zh: b.countryZh, count: 0, rev: 0, sample: [] };
      byCountry[b.iso3].count += 1;
      byCountry[b.iso3].rev += b.revUsdB || 0;
      if (byCountry[b.iso3].sample.length < 3) byCountry[b.iso3].sample.push(b.zh);
    });
    const cList = Object.values(byCountry).sort((a, b) => b.count - a.count || b.rev - a.rev);
    const maxC = cList[0]?.count || 1;

    const bySector = (gbState.data.sectors || []).map((s) => {
      const mem = all.filter((b) => b.sector === s.id);
      const rev = mem.reduce((acc, b) => acc + (b.revUsdB || 0), 0);
      const avgAge = mem.length ? Math.round(mem.reduce((acc, b) => acc + (2026 - b.founded), 0) / mem.length) : 0;
      return Object.assign({}, s, { count: mem.length, rev, avgAge });
    }).sort((a, b) => b.rev - a.rev);
    const maxRev = bySector[0]?.rev || 1;

    return `
      <div class="fhgb-matrix-grid">
        <div class="fhgb-panel">
          <div style="font-size:13.5px;font-weight:800;margin-bottom:4px;">🌍 全球百强品牌所属国家/地区分布（点击直达筛选）</div>
          <div style="font-size:11px;color:var(--ink-muted);margin-bottom:10px;">共覆盖 ${cList.length} 个国家/经济体 · 美、欧、中、日、瑞呈现清晰产业分工</div>
          ${cList.slice(0, 14).map((c) => `
            <div class="fhgb-bar-row" onclick="FinHubGlobalBrands.jumpCountryFilter('${esc(c.iso3)}')">
              <div style="font-size:12px;font-weight:700;text-align:right;">${esc(c.zh)}</div>
              <div class="fhgb-bar-track"><div class="fhgb-bar-fill" style="width:${(c.count / maxC * 100).toFixed(1)}%;background:${c.iso3 === 'CHN' ? '#C2593F' : '#2B4C7E'};"></div></div>
              <div class="mono" style="font-size:11.5px;font-weight:700;text-align:right;">${c.count} 家</div>
            </div>
          `).join('')}
        </div>

        <div class="fhgb-panel">
          <div style="font-size:13.5px;font-weight:800;margin-bottom:4px;">🏭 十大行业累计年营收体量与品牌平均年龄</div>
          <div style="font-size:11px;color:var(--ink-muted);margin-bottom:10px;">点击任意行业切回典藏馆浏览该赛道全部龙头品牌</div>
          ${bySector.map((s) => `
            <div class="fhgb-bar-row" style="grid-template-columns:132px 1fr 122px;" onclick="FinHubGlobalBrands.jumpSectorFilter('${esc(s.id)}')">
              <div style="font-size:12px;font-weight:700;text-align:right;">${esc(s.zh)}</div>
              <div class="fhgb-bar-track"><div class="fhgb-bar-fill" style="width:${(s.rev / maxRev * 100).toFixed(1)}%;background:${s.color};"></div></div>
              <div class="mono" style="font-size:11px;text-align:right;color:var(--ink-secondary);">$${Math.round(s.rev)}B · 均${s.avgAge}年</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderTimelineTab(all, secMap) {
    const eras = ERA_BUCKETS.slice(1);
    return `
      <div class="fhgb-era-grid">
        ${eras.map((er) => {
          const items = all.filter((b) => b.founded >= er.min && b.founded <= er.max).sort((a, b) => a.founded - b.founded);
          return `
            <div class="fhgb-era-box">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid var(--border-hairline);">
                <strong style="font-size:13.5px;">⏳ ${esc(er.zh)}</strong>
                <span class="mono" style="font-size:11px;color:var(--accent-gold,#B8862D);font-weight:700;">${items.length} 家</span>
              </div>
              <div style="display:flex;flex-direction:column;gap:6px;max-height:460px;overflow-y:auto;">
                ${items.map((b) => {
                  const sec = secMap[b.sector] || { color: '#64748B' };
                  return `
                    <button type="button" onclick="FinHubGlobalBrands.openDetail('${esc(b.id)}')"
                      style="text-align:left;border:1px solid var(--border-hairline);border-left:3px solid ${sec.color};border-radius:6px;padding:7px 9px;background:var(--bg-card);cursor:pointer;">
                      <div style="display:flex;justify-content:space-between;gap:6px;">
                        <strong style="font-size:12.5px;color:var(--ink-primary);">${b.founded} · ${esc(b.zh)}</strong>
                        <span class="mono" style="font-size:11px;color:var(--ink-muted);">${esc(b.countryZh)} · ${formatRev(b)}</span>
                      </div>
                      <div style="font-size:11px;color:var(--ink-secondary);margin-top:2px;">${esc(b.originStory)}</div>
                    </button>
                  `;
                }).join('')}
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

    return `
      <div class="fhgb-panel">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
          <div>
            <strong style="font-size:14px;">⚔️ 全球传奇品牌双雄/三强 PK 台</strong>
            <div style="font-size:11px;color:var(--ink-muted);">横向拆解起源、核心理念、旗舰产品、营收体量、发展节点与传播护城河</div>
          </div>
          <button type="button" class="btn primary" onclick="FinHubGlobalBrands.openPoster('brand_pk')">🖼 导出当前 PK 社媒海报</button>
        </div>

        <div class="fhgb-chips" style="margin-bottom:10px;">
          ${presets.map((pr) => `
            <button type="button" class="fhgb-chip ${JSON.stringify(gbState.pkIds) === JSON.stringify(pr.ids) ? 'active' : ''}"
              onclick="FinHubGlobalBrands.applyPkPreset('${esc(pr.id)}')">${esc(pr.zh)}</button>
          `).join('')}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
          ${[0, 1, 2].map((slot) => `
            <select class="inp" style="padding:5px 8px;font-size:12px;min-width:170px;" onchange="FinHubGlobalBrands.setPkSlot(${slot}, this.value)">
              ${slot === 2 ? '<option value="">（可选：加入第 3 家对比）</option>' : ''}
              ${all.map((b) => `<option value="${esc(b.id)}" ${gbState.pkIds[slot] === b.id ? 'selected' : ''}>#${b.rank} ${esc(b.zh)} (${esc(b.countryZh)})</option>`).join('')}
            </select>
          `).join('')}
        </div>

        <div style="overflow-x:auto;">
          <table class="fhgb-pk-table">
            <thead>
              <tr>
                <th>对比维度</th>
                ${picked.map((b) => `<th style="width:auto;color:var(--ink-primary);font-size:14px;">${esc(b.zh)} <span style="font-weight:500;font-size:11px;color:var(--ink-muted);">${esc(b.en)}</span></th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr><th>所属国家与总部</th>${picked.map((b) => `<td><strong>${esc(b.countryZh)}</strong> · ${esc(b.hqCity)}<br/><span style="font-size:11px;color:var(--ink-muted);">${esc(secMap[b.sector]?.zh || b.sector)} · ${esc(b.tierTag)}</span></td>`).join('')}</tr>
              <tr><th>起源与创始人</th>${picked.map((b) => `<td><strong>${b.founded} 年</strong>（${2026 - b.founded} 岁）· ${esc(b.founders)}<br/><span style="color:var(--ink-secondary);">${esc(b.originStory)}</span></td>`).join('')}</tr>
              <tr><th>核心理念与壁垒</th>${picked.map((b) => `<td>${esc(b.philosophy)}</td>`).join('')}</tr>
              <tr><th>最新营收规模</th>${picked.map((b) => `<td class="mono"><strong style="font-size:15px;">${formatRev(b)}</strong><br/><span style="font-size:11px;color:var(--ink-muted);">${esc(b.revMeta)}</span></td>`).join('')}</tr>
              <tr><th>旗舰产品矩阵</th>${picked.map((b) => `<td>${(b.products || []).map((p) => `<span class="fhgb-prod" style="display:inline-block;margin:2px 4px 2px 0;">${esc(p)}</span>`).join('')}</td>`).join('')}</tr>
              <tr><th>关键发展里程碑</th>${picked.map((b) => `<td><ul style="margin:0;padding-left:15px;line-height:1.55;">${(b.milestones || []).map((m) => `<li>${esc(m)}</li>`).join('')}</ul></td>`).join('')}</tr>
              <tr><th>传播亮点 / 冷知识</th>${picked.map((b) => `<td style="background:rgba(184,134,45,0.05);">💡 ${esc(b.highlight)}</td>`).join('')}</tr>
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
    const sec = secMap[b.sector] || { zh: b.sector, color: '#24486E' };

    return `
      <div class="fhgb-modal-mask" onclick="if(event.target===this) FinHubGlobalBrands.closeDetail()">
        <div class="fhgb-modal" role="dialog" aria-label="${esc(b.zh)} 品牌百科档案">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;border-bottom:1px solid var(--border-hairline);padding-bottom:12px;">
            <div>
              <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;margin-bottom:4px;">
                <span class="fhgb-rank">#${String(b.rank).padStart(3, '0')} / 100</span>
                <span class="fhgb-sec-tag" style="background:${sec.color};">${esc(sec.zh)}</span>
                <span style="font-size:11.5px;color:var(--accent-gold,#B8862D);font-weight:700;">${esc(b.tierTag)}</span>
              </div>
              <h3 style="margin:0;font-size:22px;">${esc(b.zh)} <span style="font-size:14px;font-weight:500;color:var(--ink-muted);">${esc(b.en)}</span></h3>
              <div class="mono" style="font-size:12px;color:var(--ink-secondary);margin-top:4px;">所属国家/地区：${esc(b.countryZh)} (${esc(b.iso3)}) · 总部 ${esc(b.hqCity)} · 创立于 ${b.founded} 年（品牌龄 ${2026 - b.founded} 年）</div>
            </div>
            <button type="button" class="btn-mini" onclick="FinHubGlobalBrands.closeDetail()">✕ 关闭</button>
          </div>

          <div class="fhgb-dim-grid">
            <div class="fhgb-dim-box">
              <div class="fhgb-dim-h">01 · 品牌起源与创始人</div>
              <div style="font-size:12.5px;line-height:1.55;"><strong>创始人：</strong>${esc(b.founders)}<br/>${esc(b.originStory)}</div>
            </div>
            <div class="fhgb-dim-box">
              <div class="fhgb-dim-h">02 · 核心理念与护城河</div>
              <div style="font-size:12.5px;line-height:1.55;">${esc(b.philosophy)}</div>
            </div>
            <div class="fhgb-dim-box">
              <div class="fhgb-dim-h">03 · 营收规模与财务口径</div>
              <div class="mono" style="font-size:22px;font-weight:800;color:var(--ink-primary);">${formatRev(b)}</div>
              <div style="font-size:11.5px;color:var(--ink-secondary);margin-top:3px;">${esc(b.revMeta)}</div>
            </div>
            <div class="fhgb-dim-box">
              <div class="fhgb-dim-h">04 · 旗舰产品与业务矩阵</div>
              <div class="fhgb-prods">${(b.products || []).map((p) => `<span class="fhgb-prod" style="font-size:11.5px;padding:3px 8px;">${esc(p)}</span>`).join('')}</div>
            </div>
          </div>

          <div class="fhgb-dim-box" style="margin-top:12px;">
            <div class="fhgb-dim-h">05 · 关键发展里程碑</div>
            <ul style="margin:0;padding-left:18px;font-size:12.5px;line-height:1.65;">
              ${(b.milestones || []).map((m) => `<li>${esc(m)}</li>`).join('')}
            </ul>
          </div>

          <div class="fhgb-dim-box" style="margin-top:12px;background:rgba(184,134,45,0.08);border-color:rgba(184,134,45,0.4);">
            <div class="fhgb-dim-h">06 · 传播亮点 / 商业冷知识</div>
            <div style="font-size:13px;line-height:1.6;color:var(--ink-primary);">💡 ${esc(b.highlight)}</div>
          </div>

          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:space-between;align-items:center;margin-top:14px;padding-top:12px;border-top:1px solid var(--border-hairline);">
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              <button type="button" class="btn-mini" onclick="FinHubGlobalBrands.locateCountryOnMap('${esc(b.iso3)}')">🗺 在世界宏观热力图查看${esc(b.countryZh)}</button>
              <button type="button" class="btn-mini" onclick="FinHubGlobalBrands.addToPk('${esc(b.id)}')">⚔️ 加入双雄 PK 对比</button>
            </div>
            <button type="button" class="btn primary" onclick="FinHubGlobalBrands.openBrandPoster('${esc(b.id)}')">🖼 一键生成该品牌小绿书百科海报</button>
          </div>
        </div>
      </div>
    `;
  }

  function render() {
    injectStyles();
    const root = typeof document !== 'undefined' ? document.getElementById(ROOT_ID) : null;
    if (!root) return;

    if (gbState.loading) {
      root.innerHTML = '<div style="padding:28px;text-align:center;color:var(--ink-muted);">正在加载全球 100 个知名品牌典藏数据...</div>';
      return;
    }
    if (gbState.error) {
      root.innerHTML = `<div style="padding:22px;border:1px solid #C84B4B;border-radius:8px;color:#A63A3A;">数据加载失败：${esc(gbState.error)} <button type="button" class="btn-mini" onclick="FinHubGlobalBrands.reload()">重试</button></div>`;
      return;
    }
    if (!gbState.data) {
      ensureLoaded();
      root.innerHTML = '<div style="padding:28px;text-align:center;color:var(--ink-muted);">正在准备全球 100 品牌大赏...</div>';
      return;
    }

    const all = gbState.data.brands || [];
    const secMap = getSectorMap();
    const filtered = getFilteredBrands();
    const totalRev = all.reduce((s, b) => s + (b.revUsdB || 0), 0);
    const centuryCount = all.filter((b) => 2026 - b.founded >= 100).length;
    const countryCount = new Set(all.map((b) => b.iso3)).size;

    let tabBody = '';
    if (gbState.tab === 'matrix') tabBody = renderMatrixTab(all, secMap);
    else if (gbState.tab === 'timeline') tabBody = renderTimelineTab(all, secMap);
    else if (gbState.tab === 'pk') tabBody = renderPkTab(all, secMap);
    else tabBody = renderGalleryTab(filtered, all, secMap);

    root.innerHTML = `
      <div class="fhgb-wrap">
        <div style="padding:10px 12px;border:1px solid var(--border-hairline);border-left:3px solid var(--accent-gold,#B8862D);border-radius:7px;background:var(--bg-soft,rgba(184,134,45,0.05));font-size:11.5px;color:var(--ink-secondary);line-height:1.55;">
          <strong>${esc(gbState.data.methodology?.title || '')}</strong> · ${esc(gbState.data.methodology?.sourceNote || '')}
        </div>

        <div class="fhgb-kpi-grid">
          <div class="fhgb-kpi">
            <div class="fhgb-kpi-l">典藏全球知名品牌</div>
            <div class="fhgb-kpi-v">${all.length} 家</div>
            <div class="fhgb-kpi-s">横跨 10 大行业 · 8 维度档案</div>
          </div>
          <div class="fhgb-kpi">
            <div class="fhgb-kpi-l">所属国家与经济体</div>
            <div class="fhgb-kpi-v">${countryCount}</div>
            <div class="fhgb-kpi-s">美欧中日韩瑞全球代表矩阵</div>
          </div>
          <div class="fhgb-kpi">
            <div class="fhgb-kpi-l">百强合计年营收</div>
            <div class="fhgb-kpi-v">$${(totalRev / 1000).toFixed(2)}T</div>
            <div class="fhgb-kpi-s">公开财报及官方披露口径汇总</div>
          </div>
          <div class="fhgb-kpi">
            <div class="fhgb-kpi-l">百年老店 (≥100年)</div>
            <div class="fhgb-kpi-v">${centuryCount} 家</div>
            <div class="fhgb-kpi-s">穿越周期的品牌长期主义样本</div>
          </div>
        </div>

        <div class="fhgb-tabs">
          <div class="fhgb-tab-group">
            <button type="button" class="fhgb-tab ${gbState.tab === 'gallery' ? 'active' : ''}" onclick="FinHubGlobalBrands.setTab('gallery')">📚 100 品牌典藏馆</button>
            <button type="button" class="fhgb-tab ${gbState.tab === 'matrix' ? 'active' : ''}" onclick="FinHubGlobalBrands.setTab('matrix')">🌍 国家与行业矩阵</button>
            <button type="button" class="fhgb-tab ${gbState.tab === 'timeline' ? 'active' : ''}" onclick="FinHubGlobalBrands.setTab('timeline')">⏳ 百年品牌时间轴</button>
            <button type="button" class="fhgb-tab ${gbState.tab === 'pk' ? 'active' : ''}" onclick="FinHubGlobalBrands.setTab('pk')">⚔️ 品牌双雄 PK 台</button>
          </div>
          <button type="button" class="btn primary" onclick="FinHubGlobalBrands.openPoster('country_ranking')">🖼 导出品牌典藏社媒海报</button>
        </div>

        ${tabBody}
        ${renderDetailModal(all, secMap)}
      </div>
    `;
  }

  // ==================== Brand Social Poster Engine ====================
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
    const rr = Math.min(r || 0, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function drawPosterCanvas(canvas, st) {
    if (!canvas) return null;
    ensureQrImage();
    const cfg = gbState.poster;
    const fmt = POSTER_FORMATS.find((f) => f.id === cfg.format) || POSTER_FORMATS[0];
    const lay = POSTER_LAYOUTS.find((l) => l.id === cfg.layout) || POSTER_LAYOUTS[0];
    const W = fmt.w, H = fmt.h, dpr = 2;
    const isWide = W > H;
    const padX = isWide ? 60 : 46;

    canvas.width = W * dpr;
    canvas.height = H * dpr;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const dark = st && st.bg && /^#0|^#1|^#2/i.test(st.bg);
    const pal = dark
      ? { bg: '#13171F', card: '#1C222D', soft: '#252C39', ink: '#F3F5F8', sub: '#B8C1CE', muted: '#8B95A5', border: '#2E3746', accent: '#E0B45A', blue: '#5A89C7', coral: '#E88B72' }
      : { bg: '#F7F4EC', card: '#FFFFFF', soft: '#EFEAE0', ink: '#1E242B', sub: '#56606C', muted: '#7A838E', border: '#DDD5C5', accent: '#B8862D', blue: '#2B4C7E', coral: '#C85A3F' };

    const all = (gbState.data && gbState.data.brands) || [];
    const secMap = getSectorMap();
    const focusBrand = all.find((b) => b.id === cfg.brandId) || all[0];

    let defaultTitle = lay.defaultTitle;
    let defaultSub = '全球 100 知名品牌大赏 · 八维度商业典藏';
    if (cfg.layout === 'brand_dossier' && focusBrand) {
      defaultTitle = `${focusBrand.zh}：传奇品牌档案`;
      defaultSub = `${focusBrand.en} · ${focusBrand.countryZh} · 创于 ${focusBrand.founded} 年 · 年营收 ${formatRev(focusBrand)}`;
    } else if (cfg.layout === 'brand_pk') {
      const pks = gbState.pkIds.map((id) => all.find((x) => x.id === id)).filter(Boolean).slice(0, 2);
      if (pks.length === 2) {
        defaultTitle = `${pks[0].zh} vs ${pks[1].zh}`;
        defaultSub = '全球顶级品牌起源、理念、产品与营收跨维对决';
      }
    }

    const title = (cfg.customTitle || '').trim() || defaultTitle;
    const subtitle = (cfg.customSubtitle || '').trim() || defaultSub;

    ctx.fillStyle = pal.bg;
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 2;
    rRect(ctx, 20, 20, W - 40, H - 40, 14);
    ctx.stroke();

    // Header
    ctx.fillStyle = pal.accent;
    ctx.fillRect(padX, 42, 54, 5);
    ctx.font = '700 15px "Segoe UI", "PingFang SC", sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('FINHUB · GLOBAL 100 ICONIC BRANDS', padX + 66, 49);

    ctx.fillStyle = pal.ink;
    ctx.font = `800 ${isWide ? 44 : 42}px "Georgia", "PingFang SC", serif`;
    ctx.fillText(fitTxt(ctx, title, W - padX * 2), padX, 108);

    ctx.fillStyle = pal.sub;
    ctx.font = '500 18px "Segoe UI", "PingFang SC", sans-serif';
    ctx.fillText(fitTxt(ctx, subtitle, W - padX * 2), padX, 142);

    ctx.strokeStyle = pal.border;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(padX, 162);
    ctx.lineTo(W - padX, 162);
    ctx.stroke();

    const footerH = isWide ? 124 : (H <= 1120 ? 118 : 134);
    const footerTop = H - footerH - 28;
    const bodyTop = 182;
    const bodyBottom = footerTop - 16;
    const innerW = W - padX * 2;
    const availH = bodyBottom - bodyTop;
    const violations = [];

    if (cfg.layout === 'brand_dossier' && focusBrand) {
      const b = focusBrand;
      const sec = secMap[b.sector] || { zh: b.sector, color: pal.blue };
      const heroH = Math.min(168, availH * 0.22);
      ctx.fillStyle = sec.color || pal.blue;
      rRect(ctx, padX, bodyTop, innerW, heroH, 12);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.82)';
      ctx.font = '700 15px monospace';
      ctx.fillText(`#${String(b.rank).padStart(3, '0')} · ${sec.zh} · ${b.countryZh} ${b.hqCity} · ${b.tierTag}`, padX + 22, bodyTop + 36);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 34px "Georgia", "PingFang SC", serif';
      ctx.fillText(fitTxt(ctx, `${b.zh} (${b.en})`, innerW - 220), padX + 22, bodyTop + 88);

      ctx.textAlign = 'right';
      ctx.font = '800 34px monospace';
      ctx.fillText(formatRev(b), W - padX - 22, bodyTop + 88);
      ctx.font = '600 13px "Segoe UI", "PingFang SC", sans-serif';
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.fillText(fitTxt(ctx, b.revMeta, 240), W - padX - 22, bodyTop + 114);
      ctx.textAlign = 'left';

      ctx.fillStyle = 'rgba(255,255,255,0.94)';
      ctx.font = '600 16px "Segoe UI", "PingFang SC", sans-serif';
      ctx.fillText(fitTxt(ctx, `“${b.philosophy}”`, innerW - 44), padX + 22, bodyTop + heroH - 22);

      // 4 dimension cards
      const gTop = bodyTop + heroH + 14;
      const cols = isWide ? 4 : 2;
      const gap = 14;
      const cw = (innerW - gap * (cols - 1)) / cols;
      const dims = [
        { t: '01 · 品牌起源', body: `创立于 ${b.founded} 年（${b.founders}）。${b.originStory}` },
        { t: '02 · 旗舰产品矩阵', body: (b.products || []).join(' · ') },
        { t: '03 · 关键发展节点', body: (b.milestones || []).slice(0, 3).join('；') },
        { t: '04 · 商业冷知识 / 护城河', body: b.highlight }
      ];
      const rowsN = Math.ceil(dims.length / cols);
      const ch = (bodyBottom - gTop - gap * (rowsN - 1)) / rowsN;
      if (ch < 110) violations.push('dossier_card_too_short');

      dims.forEach((dm, idx) => {
        const x = padX + (idx % cols) * (cw + gap);
        const y = gTop + Math.floor(idx / cols) * (ch + gap);
        ctx.fillStyle = pal.card;
        rRect(ctx, x, y, cw, ch, 12);
        ctx.fill();
        ctx.strokeStyle = pal.border;
        ctx.stroke();

        ctx.fillStyle = pal.accent;
        ctx.font = '800 15px "Segoe UI", "PingFang SC", sans-serif';
        ctx.fillText(dm.t, x + 18, y + 32);

        ctx.fillStyle = pal.ink;
        ctx.font = '500 15px "Segoe UI", "PingFang SC", sans-serif';
        const maxLines = Math.max(3, Math.floor((ch - 52) / 24));
        wrapTxt(ctx, dm.body, cw - 36, maxLines).forEach((ln, li) => {
          ctx.fillText(ln, x + 18, y + 62 + li * 24);
        });
      });
    } else if (cfg.layout === 'brand_pk') {
      const pks = gbState.pkIds.map((id) => all.find((x) => x.id === id)).filter(Boolean).slice(0, 2);
      const pair = pks.length === 2 ? pks : all.slice(0, 2);
      const colGap = 16;
      const colW = (innerW - colGap) / 2;

      pair.forEach((b, ci) => {
        const x = padX + ci * (colW + colGap);
        ctx.fillStyle = pal.card;
        rRect(ctx, x, bodyTop, colW, availH, 12);
        ctx.fill();
        ctx.strokeStyle = ci === 0 ? pal.blue : pal.coral;
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.lineWidth = 1;

        ctx.fillStyle = ci === 0 ? pal.blue : pal.coral;
        rRect(ctx, x, bodyTop, colW, 74, 12);
        ctx.fill();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = '800 24px "Georgia", "PingFang SC", serif';
        ctx.fillText(fitTxt(ctx, b.zh, colW - 32), x + 16, bodyTop + 36);
        ctx.font = '600 13px monospace';
        ctx.fillText(fitTxt(ctx, `${b.countryZh} · ${b.founded}年 · 营收 ${formatRev(b)}`, colW - 32), x + 16, bodyTop + 60);

        const rows = [
          ['核心理念', b.philosophy],
          ['品牌起源', `${b.founders} · ${b.originStory}`],
          ['旗舰产品', (b.products || []).join(' / ')],
          ['传播亮点', b.highlight]
        ];
        const slotH = (availH - 92) / rows.length;
        rows.forEach(([lbl, txt], ri) => {
          const ry = bodyTop + 88 + ri * slotH;
          ctx.fillStyle = pal.accent;
          ctx.font = '800 13.5px "Segoe UI", "PingFang SC", sans-serif';
          ctx.fillText(lbl, x + 16, ry + 14);
          ctx.fillStyle = pal.ink;
          ctx.font = '500 14px "Segoe UI", "PingFang SC", sans-serif';
          const ml = Math.max(2, Math.floor((slotH - 26) / 21));
          wrapTxt(ctx, txt, colW - 32, ml).forEach((ln, li) => {
            ctx.fillText(ln, x + 16, ry + 38 + li * 21);
          });
        });
      });
    } else {
      // Country & Sector Power Map
      const byC = {};
      all.forEach((b) => {
        if (!byC[b.iso3]) byC[b.iso3] = { zh: b.countryZh, iso3: b.iso3, n: 0, rev: 0, top: [] };
        byC[b.iso3].n += 1;
        byC[b.iso3].rev += b.revUsdB || 0;
        if (byC[b.iso3].top.length < 3) byC[b.iso3].top.push(b.zh);
      });
      const cRows = Object.values(byC).sort((a, b) => b.n - a.n || b.rev - a.rev).slice(0, Math.min(12, Math.floor((availH - 54) / 48)));
      const maxN = cRows[0]?.n || 1;

      ctx.fillStyle = pal.card;
      rRect(ctx, padX, bodyTop, innerW, availH, 12);
      ctx.fill();
      ctx.strokeStyle = pal.border;
      ctx.stroke();

      ctx.fillStyle = pal.ink;
      ctx.font = '700 17px "Segoe UI", "PingFang SC", sans-serif';
      ctx.fillText('全球 100 知名品牌所属国家/地区势力分布（品牌数 · 代表龙头）', padX + 20, bodyTop + 34);

      const step = (availH - 56) / Math.max(1, cRows.length);
      cRows.forEach((c, idx) => {
        const midY = bodyTop + 50 + idx * step + step / 2;
        const nameW = 128;
        const rightW = 240;
        const barX = padX + 20 + nameW;
        const barW = Math.max(120, innerW - 40 - nameW - rightW);

        ctx.fillStyle = c.iso3 === 'CHN' ? pal.coral : pal.ink;
        ctx.font = '700 14.5px "Segoe UI", "PingFang SC", sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText(fitTxt(ctx, `${String(idx + 1).padStart(2, '0')} ${c.zh}`, nameW - 10), padX + 20, midY + 5);

        ctx.fillStyle = pal.soft;
        rRect(ctx, barX, midY - 9, barW, 18, 4); ctx.fill();
        ctx.fillStyle = c.iso3 === 'CHN' ? pal.coral : pal.blue;
        rRect(ctx, barX, midY - 9, Math.max(12, (c.n / maxN) * barW), 18, 4); ctx.fill();

        ctx.fillStyle = pal.sub;
        ctx.font = '600 13px "Segoe UI", "PingFang SC", monospace';
        ctx.textAlign = 'right';
        ctx.fillText(fitTxt(ctx, `${c.n}家 · ${c.top.join('/')}`, rightW - 8), W - padX - 20, midY + 5);
        ctx.textAlign = 'left';
      });
    }

    // Footer (DAVYLAB 5 elements + original official QR)
    ctx.fillStyle = pal.soft;
    rRect(ctx, padX, footerTop, innerW, footerH, 12);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();

    const qrSize = footerH - 22;
    const qrX = W - padX - qrSize - 12;
    const qrY = footerTop + 11;
    ctx.fillStyle = '#FFFFFF';
    rRect(ctx, qrX, qrY, qrSize, qrSize, 8);
    ctx.fill();
    ctx.strokeStyle = pal.border;
    ctx.stroke();
    if (qrImg && qrLoaded) {
      try { ctx.drawImage(qrImg, qrX + 7, qrY + 7, qrSize - 14, qrSize - 14); } catch (_) {}
    } else {
      ctx.fillStyle = '#64748B';
      ctx.font = '700 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('DAVYLAB', qrX + qrSize / 2, qrY + qrSize / 2 - 4);
      ctx.fillText('官方二维码', qrX + qrSize / 2, qrY + qrSize / 2 + 12);
      ctx.textAlign = 'left';
    }

    const fMaxW = qrX - padX - 26;
    ctx.fillStyle = pal.ink;
    ctx.font = '700 17px "Segoe UI", "PingFang SC", sans-serif';
    ctx.fillText(fitTxt(ctx, '★ 欢迎 收藏 · 转发 · 关注「DAVYLAB」公众号', fMaxW), padX + 18, footerTop + 38);
    ctx.fillStyle = pal.sub;
    ctx.font = '500 13.5px "Segoe UI", "PingFang SC", sans-serif';
    ctx.fillText(fitTxt(ctx, cfg.footerNote || '', fMaxW), padX + 18, footerTop + 68);
    ctx.fillStyle = pal.accent;
    ctx.font = '700 14px monospace';
    ctx.fillText(fitTxt(ctx, 'FinHub · Global 100 Brands · By DAVYLAB', fMaxW), padX + 18, footerTop + footerH - 22);

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    const audit = { ok: violations.length === 0, width: W, height: H, titleChars: unicodeLen(title), titleWithin20: unicodeLen(title) <= 20, violations };
    cfg.lastAudit = audit;
    return audit;
  }

  function renderPosterControls() {
    const panel = typeof document !== 'undefined' ? document.getElementById('poster-custom-panel') : null;
    if (!panel) return;
    const cfg = gbState.poster;
    const all = (gbState.data && gbState.data.brands) || [];
    const lay = POSTER_LAYOUTS.find((l) => l.id === cfg.layout) || POSTER_LAYOUTS[0];
    const focus = all.find((b) => b.id === cfg.brandId) || all[0];
    const effTitle = (cfg.customTitle || '').trim() || (cfg.layout === 'brand_dossier' && focus ? `${focus.zh}：传奇品牌档案` : lay.defaultTitle);
    const tLen = unicodeLen(effTitle);

    panel.innerHTML = `
      <div style="display:flex;flex-direction:column;gap:12px;">
        <div>
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;">1. 选择品牌典藏版式</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${POSTER_LAYOUTS.map((l) => `
              <button type="button" class="btn-mini" style="text-align:left;padding:6px 9px;${cfg.layout === l.id ? 'background:var(--border-strong);color:var(--bg-card);font-weight:700;' : ''}"
                onclick="FinHubGlobalBrands.updatePosterField('layout','${l.id}')">${esc(l.zh)}</button>
            `).join('')}
          </div>
        </div>

        ${cfg.layout === 'brand_dossier' ? `
          <div>
            <div style="font-size:12px;font-weight:700;margin-bottom:5px;">选择展示品牌 (100家)</div>
            <select class="inp" style="width:100%;" onchange="FinHubGlobalBrands.updatePosterField('brandId', this.value)">
              ${all.map((b) => `<option value="${esc(b.id)}" ${cfg.brandId === b.id ? 'selected' : ''}>#${b.rank} ${esc(b.zh)} (${esc(b.countryZh)} · ${formatRev(b)})</option>`).join('')}
            </select>
          </div>
        ` : ''}

        <div>
          <div style="font-size:12px;font-weight:700;margin-bottom:6px;">2. 画幅尺寸（适配小绿书 / 小红书）</div>
          <div style="display:flex;flex-wrap:wrap;gap:6px;">
            ${POSTER_FORMATS.map((f) => `
              <button type="button" class="btn-mini" style="${cfg.format === f.id ? 'background:var(--accent-gold);color:#fff;border-color:var(--accent-gold);font-weight:700;' : ''}"
                onclick="FinHubGlobalBrands.updatePosterField('format','${f.id}')">${esc(f.zh)}</button>
            `).join('')}
          </div>
        </div>

        <div>
          <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;margin-bottom:5px;">
            <span>3. 自定义标题（建议 ≤20 字）</span>
            <span class="mono" style="color:${tLen <= 20 ? '#2A7B76' : '#C84B4B'};">${tLen}/20 字</span>
          </div>
          <input class="inp" style="width:100%;box-sizing:border-box;margin-bottom:6px;" value="${esc(cfg.customTitle)}" placeholder="留空使用默认短标题" oninput="FinHubGlobalBrands.updatePosterField('customTitle', this.value, true)" />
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

  function restoreFocus(pos) {
    if (typeof document === 'undefined') return;
    const next = document.getElementById(SEARCH_ID);
    if (!next) return;
    try { next.focus({ preventScroll: true }); } catch (_) { try { next.focus(); } catch (__) {} }
    if (typeof next.setSelectionRange === 'function') {
      const len = String(next.value || '').length;
      const p = (typeof pos === 'number' && pos >= 0) ? Math.min(pos, len) : len;
      try { next.setSelectionRange(p, p); } catch (_) {}
    }
  }

  window.FinHubGlobalBrands = {
    POSTER_LAYOUTS,
    POSTER_FORMATS,
    init(dataOverride) {
      gbState.initialized = true;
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
    setCountry(iso3) { gbState.countryFilter = iso3 || 'all'; render(); },
    setEra(id) { gbState.eraFilter = id || 'all'; render(); },
    setSort(k) { gbState.sortKey = k || 'rank_asc'; render(); },
    resetFilters() {
      gbState.searchQuery = '';
      gbState.sectorFilter = 'all';
      gbState.countryFilter = 'all';
      gbState.eraFilter = 'all';
      render();
    },
    jumpCountryFilter(iso3) { gbState.countryFilter = iso3; gbState.sectorFilter = 'all'; gbState.tab = 'gallery'; render(); },
    jumpSectorFilter(sec) { gbState.sectorFilter = sec; gbState.countryFilter = 'all'; gbState.tab = 'gallery'; render(); },
    openDetail(id) { gbState.detailId = id; render(); },
    closeDetail() { gbState.detailId = null; render(); },
    applyPkPreset(presetId) {
      const p = ((gbState.data && gbState.data.pkPresets) || []).find((x) => x.id === presetId);
      if (p) { gbState.pkIds = p.ids.slice(); render(); }
    },
    setPkSlot(idx, brandId) {
      const next = gbState.pkIds.slice();
      if (!brandId && idx === 2) next.splice(2, 1);
      else next[idx] = brandId;
      gbState.pkIds = next.filter(Boolean);
      render();
    },
    addToPk(brandId) {
      if (!gbState.pkIds.includes(brandId)) {
        gbState.pkIds = [brandId, gbState.pkIds[0] || 'apple'].slice(0, 3);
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
    openPoster(layoutId, formatId) {
      if (layoutId) gbState.poster.layout = layoutId;
      if (formatId) gbState.poster.format = formatId;
      if (!gbState.loaded) ensureLoaded();
      if (typeof window.openPosterModal === 'function') window.openPosterModal('global_brands_full');
    },
    openBrandPoster(brandId) {
      gbState.detailId = null;
      render();
      gbState.poster.brandId = brandId;
      this.openPoster('brand_dossier', 'xhs_34');
    },
    updatePosterField(key, val, quietPanel) {
      gbState.poster[key] = val;
      if (typeof window.drawPosterCanvas === 'function') window.drawPosterCanvas();
      if (!quietPanel) renderPosterControls();
    },
    renderPosterControls,
    drawPosterCanvas,
    getPosterFilenameSlug() {
      const cfg = gbState.poster;
      return `GLOBAL-BRANDS-${cfg.layout.toUpperCase()}-${cfg.format.toUpperCase()}`;
    },
    getFilteredBrands,
    getState: () => gbState
  };
})();
