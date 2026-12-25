/* ==========================================================================
   FinHub Developed Economies: Industry Structure, Global Brands & Moats
   Mounted inside World Economy Macro Panorama -> Tab 5 ('developed_industry')
   Data: /data/developed-economies.json (IMF 41 Advanced Economies + CN baseline)
   ========================================================================== */
(function () {
  'use strict';

  const STYLE_ID = 'fhde-scoped-styles';
  const SEARCH_ID = 'fhde-search-input';
  const DATA_URL = '/data/developed-economies.json';

  const CLUSTER_LABELS = {
    g7: { zh: 'G7', en: 'G7', color: '#24486E' },
    euro_core: { zh: '欧洲成熟', en: 'W. Europe', color: '#4B3F72' },
    nordic: { zh: '北欧创新', en: 'Nordics', color: '#2A7B76' },
    apac: { zh: '亚太/以', en: 'APAC/IL', color: '#A63A3A' },
    euro_new: { zh: '欧盟新锐', en: 'New EU', color: '#6C7D47' },
    hub_micro: { zh: '枢纽/微型', en: 'Hub/Micro', color: '#9A6B2F' },
    benchmark: { zh: '对照基线', en: 'Benchmark', color: '#B45309' }
  };

  const SORT_OPTIONS = [
    { key: 'gdp_desc', zh: 'GDP 总量：高 → 低', en: 'GDP: High → Low' },
    { key: 'pc_desc', zh: '人均 GDP：高 → 低', en: 'GDP/Cap: High → Low' },
    { key: 'mfg_desc', zh: '制造业占比：高 → 低', en: 'Mfg Share: High → Low' },
    { key: 'svc_desc', zh: '服务业占比：高 → 低', en: 'Services Share: High → Low' },
    { key: 'ind_desc', zh: '工业占比：高 → 低', en: 'Industry Share: High → Low' },
    { key: 'name_zh', zh: '按中文名称', en: 'By Name' }
  ];

  const deState = {
    loaded: false,
    loading: false,
    error: null,
    data: null,
    containerId: 'macro-tab-content',
    searchQuery: '',
    clusterFilter: 'all',
    sectorFilter: 'all',
    sortKey: 'gdp_desc',
    showChinaBenchmark: true,
    showFullStack: false,
    expandedIso3: {}
  };

  let isSearchComposing = false;

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function isZh() {
    if (typeof window !== 'undefined' && window.state && window.state.lang === 'en') return false;
    return true;
  }

  function injectStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      .fhde-wrap { display: flex; flex-direction: column; gap: 14px; }
      .fhde-note { padding: 10px 12px; border: 1px solid var(--border-hairline); border-left: 3px solid var(--accent-gold, #B8862D); border-radius: 6px; background: var(--bg-soft, rgba(184,134,45,0.05)); font-size: 11.5px; color: var(--ink-secondary); line-height: 1.55; }
      .fhde-kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; }
      .fhde-kpi { border: 1px solid var(--border-hairline); border-radius: 8px; padding: 10px 12px; background: var(--bg-card); }
      .fhde-kpi-label { font-size: 11px; color: var(--ink-muted); }
      .fhde-kpi-val { font-size: 20px; font-weight: 800; color: var(--ink-primary); margin-top: 2px; font-family: var(--font-mono, monospace); }
      .fhde-kpi-sub { font-size: 10.5px; color: var(--ink-secondary); margin-top: 2px; }
      .fhde-panel { border: 1px solid var(--border-hairline); border-radius: 10px; padding: 12px 14px; background: var(--bg-card); }
      .fhde-panel-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; margin-bottom: 10px; }
      .fhde-panel-title { font-size: 13.5px; font-weight: 800; color: var(--ink-primary); }
      .fhde-panel-sub { font-size: 11px; color: var(--ink-muted); }
      .fhde-sector-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 8px; }
      .fhde-sector-card { text-align: left; border: 1px solid var(--border-hairline); border-radius: 8px; padding: 9px 10px; background: var(--bg-card); cursor: pointer; transition: border-color .15s, transform .15s, background .15s; }
      .fhde-sector-card:hover { transform: translateY(-1px); border-color: var(--ink-secondary); }
      .fhde-sector-card.active { border-width: 1.5px; border-color: var(--accent-gold, #B8862D); background: rgba(184,134,45,0.08); }
      .fhde-sector-top { display: flex; justify-content: space-between; align-items: center; gap: 6px; margin-bottom: 4px; }
      .fhde-sector-dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 5px; vertical-align: middle; }
      .fhde-sector-name { font-size: 12px; font-weight: 700; color: var(--ink-primary); }
      .fhde-sector-cnt { font-size: 10.5px; font-family: var(--font-mono, monospace); color: var(--ink-muted); }
      .fhde-sector-desc { font-size: 10.5px; color: var(--ink-secondary); line-height: 1.4; margin-bottom: 5px; }
      .fhde-sector-chips { font-size: 10px; color: var(--ink-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .fhde-toolbar { display: flex; flex-direction: column; gap: 9px; padding: 11px 13px; border: 1px solid var(--border-hairline); border-radius: 10px; background: var(--bg-card); }
      .fhde-toolbar-row { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; justify-content: space-between; }
      .fhde-chip-group { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
      .fhde-chip { border: 1px solid var(--border-hairline); background: var(--bg-card); color: var(--ink-secondary); padding: 4px 10px; border-radius: 999px; font-size: 11.5px; cursor: pointer; }
      .fhde-chip.active { background: var(--border-strong, #22252A); color: var(--bg-card, #fff); border-color: var(--border-strong, #22252A); font-weight: 700; }
      .fhde-search { min-width: 240px; flex: 1; max-width: 390px; padding: 5px 10px; font-size: 12px; border: 1px solid var(--border-hairline); border-radius: 6px; background: var(--bg-card); color: var(--ink-primary); }
      .fhde-legend { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; font-size: 11.5px; color: var(--ink-secondary); }
      .fhde-lg-item { display: inline-flex; align-items: center; gap: 6px; white-space: nowrap; }
      .fhde-lg-dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; flex-shrink: 0; }
      .fhde-lg-dot-mfg { background: repeating-linear-gradient(-45deg, #C85A3F, #C85A3F 2.5px, #E39179 2.5px, #E39179 4.5px); }
      .fhde-sort-pills { display: inline-flex; gap: 4px; align-items: center; flex-wrap: wrap; }
      .fhde-sort-pill { border: 1px solid var(--border-hairline); background: var(--bg-card); color: var(--ink-secondary); padding: 3px 9px; border-radius: 999px; font-size: 11px; cursor: pointer; white-space: nowrap; transition: all .15s; }
      .fhde-sort-pill:hover { border-color: var(--ink-secondary); color: var(--ink-primary); }
      .fhde-sort-pill.active { background: #2B4C7E; color: #fff; border-color: #2B4C7E; font-weight: 700; }
      .fhde-stack-wrap { overflow-x: auto; padding-bottom: 4px; }
      .fhde-stack-table { min-width: 660px; display: flex; flex-direction: column; }
      .fhde-stack-row { display: grid; grid-template-columns: 116px minmax(260px, 1fr) 246px; column-gap: 14px; align-items: center; padding: 6px 10px 6px 12px; border-radius: 6px; border-left: 3px solid transparent; }
      .fhde-stack-row + .fhde-stack-row { margin-top: 2px; }
      .fhde-stack-row.is-head { padding: 4px 10px 8px 12px; border-bottom: 1px solid var(--border-hairline); border-radius: 0; margin-bottom: 6px; font-size: 11px; color: var(--ink-muted); }
      .fhde-stack-row.is-head + .fhde-stack-row { margin-top: 0; }
      .fhde-stack-row.is-bm { background: #FDF6E3; border-left: 3px solid #D4AF37; margin-bottom: 6px; }
      .fhde-stack-row:not(.is-head):not(.is-bm):hover { background: rgba(43, 76, 126, 0.035); }
      .fhde-stack-name { font-size: 12px; font-weight: 600; color: var(--ink-primary); text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .fhde-stack-row.is-bm .fhde-stack-name { font-weight: 800; color: #7C5819; }
      .fhde-stack-axis { position: relative; height: 14px; font-size: 10px; font-family: var(--font-mono, monospace); font-variant-numeric: tabular-nums; color: var(--ink-muted); }
      .fhde-stack-axis span { position: absolute; top: 0; transform: translateX(-50%); }
      .fhde-stack-axis span:first-child { transform: translateX(0); }
      .fhde-stack-axis span:last-child { transform: translateX(-100%); }
      .fhde-stack-track-wrap { position: relative; display: flex; align-items: center; height: 24px; }
      .fhde-stack-gridlines { position: absolute; inset: -6px 0; pointer-events: none; z-index: 0; }
      .fhde-stack-gridlines i { position: absolute; top: 0; bottom: 0; width: 0; border-left: 1px dashed rgba(100, 116, 139, 0.24); }
      .fhde-stack-bar { position: relative; z-index: 1; display: flex; width: 100%; height: 18px; border-radius: 4px; overflow: hidden; background: rgba(148, 163, 184, 0.12); box-shadow: inset 0 0 0 1px rgba(15, 23, 42, 0.04); }
      .fhde-seg { position: relative; display: flex; align-items: center; justify-content: center; height: 100%; box-sizing: border-box; font-size: 10px; font-weight: 700; font-family: var(--font-mono, monospace); font-variant-numeric: tabular-nums; color: #FFFFFF; line-height: 1; text-shadow: 0 1px 1px rgba(0, 0, 0, 0.18); white-space: nowrap; }
      .fhde-seg + .fhde-seg { border-left: 1.5px solid #FFFFFF; }
      .fhde-seg-agri { background: #6B9E78; }
      .fhde-seg-ind { background: #E07A5F; overflow: hidden; }
      .fhde-seg-ind-mfg { position: absolute; left: 0; top: 0; bottom: 0; background: repeating-linear-gradient(-45deg, #C85A3F, #C85A3F 4px, rgba(255, 255, 255, 0.16) 4px, rgba(255, 255, 255, 0.16) 7px); pointer-events: none; }
      .fhde-seg-ind > .fhde-seg-lbl { position: relative; z-index: 1; }
      .fhde-seg-svc { background: #2B4C7E; }
      .fhde-stack-nums { display: grid; grid-template-columns: 74px 86px 74px; column-gap: 6px; align-items: center; min-width: 246px; font-family: var(--font-mono, monospace); font-variant-numeric: tabular-nums; font-size: 11.5px; }
      .fhde-stack-nums > span { text-align: right; white-space: nowrap; }
      .fhde-stack-row.is-head .fhde-stack-nums { font-family: inherit; font-size: 11px; font-weight: 700; color: var(--ink-secondary); }
      .fhde-stack-row.is-bm .fhde-stack-nums > span { font-weight: 800; color: #7C5819; }
      .fhde-num-ind { color: #B85239; font-weight: 600; }
      .fhde-num-mfg { color: #8F3E2A; font-weight: 600; }
      .fhde-num-svc { color: #2B4C7E; font-weight: 600; }
      .fhde-list { display: flex; flex-direction: column; gap: 8px; }
      .fhde-card { border: 1px solid var(--border-hairline); border-radius: 9px; background: var(--bg-card); overflow: hidden; }
      .fhde-card.is-benchmark { border-color: #D4AF37; border-width: 1.5px; background: rgba(212,175,55,0.04); }
      .fhde-card-head { width: 100%; text-align: left; background: transparent; border: 0; padding: 10px 13px; cursor: pointer; display: grid; grid-template-columns: minmax(175px, 1.25fr) minmax(130px, 0.9fr) minmax(150px, 1.15fr) minmax(160px, 1.4fr) auto; gap: 10px; align-items: center; color: var(--ink-primary); }
      .fhde-card-head:hover { background: rgba(0,0,0,0.025); }
      .fhde-iso { display: inline-block; font-size: 10px; font-family: var(--font-mono, monospace); font-weight: 700; padding: 1px 5px; border-radius: 3px; background: var(--border-strong, #22252A); color: var(--bg-card, #fff); margin-right: 5px; }
      .fhde-badge { display: inline-block; font-size: 10px; padding: 1px 6px; border-radius: 999px; color: #fff; font-weight: 600; margin-left: 5px; }
      .fhde-mini-bar { display: flex; width: 100%; height: 9px; border-radius: 999px; overflow: hidden; background: var(--border-hairline); }
      .fhde-brand-pills { display: flex; flex-wrap: wrap; gap: 4px; }
      .fhde-brand-pill { font-size: 10.5px; padding: 2px 6px; border-radius: 4px; border: 1px solid var(--border-hairline); background: var(--bg-soft, rgba(0,0,0,0.025)); color: var(--ink-primary); }
      .fhde-card-body { border-top: 1px dashed var(--border-hairline); padding: 12px 14px; display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 12px; background: var(--bg-soft, rgba(0,0,0,0.015)); }
      .fhde-sec-h { font-size: 11px; font-weight: 700; color: var(--ink-muted); letter-spacing: 0.03em; margin-bottom: 5px; text-transform: uppercase; }
      .fhde-ul { margin: 0; padding-left: 16px; font-size: 12px; color: var(--ink-primary); line-height: 1.55; }
      .fhde-brand-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(145px, 1fr)); gap: 6px; }
      .fhde-brand-box { border: 1px solid var(--border-hairline); border-radius: 6px; padding: 6px 8px; background: var(--bg-card); }
      .fhde-brand-box strong { font-size: 12px; color: var(--ink-primary); display: block; }
      .fhde-brand-box span { font-size: 10.5px; color: var(--ink-secondary); display: block; margin-top: 1px; }
      .fhde-actions { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 8px; }
      .fhde-data-note { margin-top: 6px; font-size: 11px; color: #9A6B2F; background: rgba(184,134,45,0.08); padding: 5px 8px; border-radius: 5px; line-height: 1.45; }
      @media (max-width: 860px) {
        .fhde-card-head { grid-template-columns: 1fr auto; gap: 6px; }
        .fhde-col-hide-sm { display: none; }
      }
    `;
    document.head.appendChild(style);
  }

  function formatGdpT(val) {
    if (!Number.isFinite(val)) return '—';
    if (val >= 1) return '$' + val.toFixed(2) + 'T';
    if (val >= 0.01) return '$' + (val * 1000).toFixed(0) + 'B';
    return '$' + (val * 1000).toFixed(1) + 'B';
  }

  function formatUsd(val) {
    if (!Number.isFinite(val)) return '—';
    return '$' + Math.round(val).toLocaleString('en-US');
  }

  function getFilteredEconomies() {
    if (!deState.data || !Array.isArray(deState.data.economies)) return [];
    const q = (deState.searchQuery || '').trim().toLowerCase();
    const list = deState.data.economies.filter((e) => {
      if (deState.clusterFilter !== 'all' && e.cluster !== deState.clusterFilter) return false;
      if (deState.sectorFilter !== 'all' && (!Array.isArray(e.sectors) || !e.sectors.includes(deState.sectorFilter))) return false;
      if (!q) return true;
      const hay = [
        e.iso3, e.iso2, e.zh, e.en, e.entityType, e.exportDrivers, e.challenges,
        ...(e.advantages || []),
        ...(e.brands || []).flatMap((b) => [b.name, b.en, b.sector, b.note])
      ].join(' ').toLowerCase();
      return hay.includes(q);
    });

    const sorted = list.slice();
    sorted.sort((a, b) => {
      switch (deState.sortKey) {
        case 'pc_desc': return (b.gdpPerCapita || 0) - (a.gdpPerCapita || 0);
        case 'mfg_desc': return (b.industrySplit?.mfg || 0) - (a.industrySplit?.mfg || 0);
        case 'svc_desc': return (b.industrySplit?.svc || 0) - (a.industrySplit?.svc || 0);
        case 'ind_desc': return (b.industrySplit?.ind || 0) - (a.industrySplit?.ind || 0);
        case 'name_zh': return String(a.zh).localeCompare(String(b.zh), 'zh-CN');
        case 'gdp_desc':
        default: return (b.gdpT || 0) - (a.gdpT || 0);
      }
    });
    return sorted;
  }

  function renderStackedBarChart(rows, zh) {
    const chartRows = rows.slice();
    if (deState.showChinaBenchmark && deState.data && deState.data.chinaBenchmark) {
      const cn = deState.data.chinaBenchmark;
      if (!chartRows.some((r) => r.iso3 === cn.iso3)) {
        chartRows.unshift(Object.assign({ isBenchmark: true }, cn));
      }
    }
    const maxVisible = deState.showFullStack ? chartRows.length : Math.min(18, chartRows.length);
    const drawRows = chartRows.slice(0, maxVisible);

    const headHtml = `
      <div class="fhde-stack-row is-head">
        <div class="fhde-stack-name" style="color:var(--ink-muted);font-weight:700;">${zh ? '经济体' : 'Economy'}</div>
        <div class="fhde-stack-axis">
          <span style="left:0%;">0%</span>
          <span style="left:25%;">25%</span>
          <span style="left:50%;">50%</span>
          <span style="left:75%;">75%</span>
          <span style="left:100%;">100%</span>
        </div>
        <div class="fhde-stack-nums">
          <span>${zh ? '工业' : 'Industry'}</span>
          <span>${zh ? '含制造业' : 'Incl. Mfg'}</span>
          <span>${zh ? '服务业' : 'Services'}</span>
        </div>
      </div>
    `;

    const bodyHtml = drawRows.map((e) => {
      const agri = Number(e.industrySplit?.agri || 0);
      const ind = Number(e.industrySplit?.ind || 0);
      const svc = Number(e.industrySplit?.svc || 0);
      const mfg = Number(e.industrySplit?.mfg || 0);
      const mfgShareOfInd = ind > 0 ? Math.min(100, Math.max(0, (mfg / ind) * 100)) : 0;
      const isBm = Boolean(e.isBenchmark);
      const nameTxt = isBm ? (zh ? '中国内地（对照）' : 'China (Benchmark)') : (zh ? e.zh : e.en);

      const agriLbl = agri >= 5 ? `${agri.toFixed(1)}%` : '';
      const indLbl = ind >= 5 ? `${ind.toFixed(1)}%` : '';
      const svcLbl = svc >= 5 ? `${svc.toFixed(1)}%` : '';

      const tipAgri = `${nameTxt} · ${zh ? '农业' : 'Agriculture'} ${agri.toFixed(1)}%`;
      const tipInd = `${nameTxt} · ${zh ? '工业' : 'Industry'} ${ind.toFixed(1)}%（${zh ? '其中制造业' : 'Mfg'} ${mfg.toFixed(1)}%，${zh ? '占工业比重' : 'share of ind.'} ${mfgShareOfInd.toFixed(0)}%）`;
      const tipSvc = `${nameTxt} · ${zh ? '服务业' : 'Services'} ${svc.toFixed(1)}%`;

      return `
        <div class="fhde-stack-row ${isBm ? 'is-bm' : ''}">
          <div class="fhde-stack-name" title="${esc(nameTxt)}">${esc(nameTxt)}</div>
          <div class="fhde-stack-track-wrap">
            <div class="fhde-stack-gridlines" aria-hidden="true">
              <i style="left:0%;"></i>
              <i style="left:25%;"></i>
              <i style="left:50%;"></i>
              <i style="left:75%;"></i>
              <i style="left:100%;"></i>
            </div>
            <div class="fhde-stack-bar">
              ${agri > 0 ? `<div class="fhde-seg fhde-seg-agri" style="width:${agri.toFixed(2)}%;" title="${esc(tipAgri)}">${agriLbl ? `<span class="fhde-seg-lbl">${agriLbl}</span>` : ''}</div>` : ''}
              ${ind > 0 ? `<div class="fhde-seg fhde-seg-ind" style="width:${ind.toFixed(2)}%;" title="${esc(tipInd)}">${mfg > 0 ? `<span class="fhde-seg-ind-mfg" style="width:${mfgShareOfInd.toFixed(1)}%;" aria-hidden="true"></span>` : ''}${indLbl ? `<span class="fhde-seg-lbl">${indLbl}</span>` : ''}</div>` : ''}
              ${svc > 0 ? `<div class="fhde-seg fhde-seg-svc" style="width:${svc.toFixed(2)}%;" title="${esc(tipSvc)}">${svcLbl ? `<span class="fhde-seg-lbl">${svcLbl}</span>` : ''}</div>` : ''}
            </div>
          </div>
          <div class="fhde-stack-nums">
            <span class="fhde-num-ind">${ind.toFixed(1)}%</span>
            <span class="fhde-num-mfg">${mfg.toFixed(1)}%</span>
            <span class="fhde-num-svc">${svc.toFixed(1)}%</span>
          </div>
        </div>
      `;
    }).join('');

    return `<div class="fhde-stack-table" role="table" aria-label="${zh ? '三大产业结构 100% 堆叠对比图' : '3-Sector Industry Composition'}">${headHtml}${bodyHtml}</div>`;
  }

  function renderEconomyCard(e, sectorMap, zh, isBenchmark) {
    const exp = Boolean(deState.expandedIso3[e.iso3]);
    const cl = CLUSTER_LABELS[e.cluster] || { zh: e.cluster, en: e.cluster, color: '#64748B' };
    const sp = e.industrySplit || { agri: 0, ind: 0, mfg: 0, svc: 0 };
    const brands = Array.isArray(e.brands) ? e.brands : [];
    const topBrands = brands.slice(0, 3);
    const secBadges = (e.sectors || []).map((sid) => {
      const s = sectorMap[sid];
      if (!s) return '';
      return `<span class="fhde-brand-pill" style="border-color:${s.color};color:${s.color};font-weight:600;">${esc(zh ? s.zh : s.en)}</span>`;
    }).join('');

    return `
      <div class="fhde-card ${isBenchmark ? 'is-benchmark' : ''}" data-de-iso3="${esc(e.iso3)}">
        <button type="button" class="fhde-card-head" onclick="FinHubDevelopedEconomies.toggleExpand('${esc(e.iso3)}')">
          <div>
            <div>
              <span class="fhde-iso">${esc(e.iso3)}</span>
              <strong style="font-size:13.5px;">${isBenchmark ? '★ ' : ''}${esc(zh ? e.zh : e.en)}</strong>
              <span class="fhde-badge" style="background:${cl.color};">${esc(zh ? cl.zh : cl.en)}</span>
            </div>
            <div style="font-size:10.5px;color:var(--ink-muted);margin-top:2px;">${esc(e.en)} · ${esc(e.entityType || '')}</div>
          </div>

          <div class="fhde-col-hide-sm">
            <div class="mono" style="font-size:12px;font-weight:700;">${formatGdpT(e.gdpT)}</div>
            <div class="mono" style="font-size:10.5px;color:var(--ink-muted);">${zh ? '人均' : 'PC'} ${formatUsd(e.gdpPerCapita)}</div>
          </div>

          <div class="fhde-col-hide-sm">
            <div class="fhde-mini-bar" title="${zh ? `农 ${sp.agri}% / 工 ${sp.ind}% (制 ${sp.mfg}%) / 服 ${sp.svc}%` : `Agri ${sp.agri}% / Ind ${sp.ind}% / Svc ${sp.svc}%`}">
              <span style="width:${sp.agri}%;background:#6B9E78;"></span>
              <span style="width:${sp.ind}%;background:#E07A5F;"></span>
              <span style="width:${sp.svc}%;background:#2B4C7E;"></span>
            </div>
            <div class="mono" style="font-size:10px;color:var(--ink-secondary);margin-top:3px;">${zh ? `农${sp.agri}% · 工${sp.ind}%(制${sp.mfg}%) · 服${sp.svc}%` : `A${sp.agri} I${sp.ind}(M${sp.mfg}) S${sp.svc}`}</div>
          </div>

          <div class="fhde-brand-pills fhde-col-hide-sm">
            ${topBrands.map((b) => `<span class="fhde-brand-pill">${esc(zh ? b.name : b.en)}</span>`).join('')}
            ${brands.length > 3 ? `<span class="fhde-brand-pill" style="color:var(--ink-muted);">+${brands.length - 3}</span>` : ''}
          </div>

          <div class="mono" style="font-size:12px;color:var(--ink-muted);white-space:nowrap;">${exp ? (zh ? '收起 ▴' : 'Hide ▴') : (zh ? '详情 ▾' : 'More ▾')}</div>
        </button>

        ${exp ? `
          <div class="fhde-card-body">
            <div>
              <div class="fhde-sec-h">${zh ? '三大产业结构与核心护城河' : 'Industry Split & Moats'} (${esc(e.dataYear || '')})</div>
              <div class="mono" style="font-size:11.5px;margin-bottom:6px;color:var(--ink-primary);">
                ${zh ? `农业 <strong>${sp.agri}%</strong> · 工业 <strong>${sp.ind}%</strong>（其中制造业 <strong>${sp.mfg}%</strong>）· 服务业 <strong>${sp.svc}%</strong>` : `Agri <strong>${sp.agri}%</strong> · Industry <strong>${sp.ind}%</strong> (Mfg <strong>${sp.mfg}%</strong>) · Services <strong>${sp.svc}%</strong>`}
              </div>
              <div class="fhde-brand-pills" style="margin-bottom:8px;">${secBadges}</div>
              <ul class="fhde-ul">
                ${(e.advantages || []).map((a) => `<li>${esc(a)}</li>`).join('')}
              </ul>
              ${e.dataNote ? `<div class="fhde-data-note">⚠ ${esc(e.dataNote)}</div>` : ''}
            </div>

            <div>
              <div class="fhde-sec-h">${zh ? '代表性全球品牌与跨国龙头' : 'Global Champion Brands'} (${brands.length})</div>
              <div class="fhde-brand-grid">
                ${brands.map((b) => `
                  <div class="fhde-brand-box">
                    <strong>${esc(zh ? b.name : b.en)}</strong>
                    <span>${esc(b.en)} · ${esc(b.sector)}</span>
                    <span style="color:var(--ink-muted);font-size:10px;">${esc(b.note || '')}</span>
                  </div>
                `).join('')}
              </div>
            </div>

            <div>
              <div class="fhde-sec-h">${zh ? '出口引擎、结构挑战与站内联动' : 'Exports, Risks & Cross-Links'}</div>
              <p style="margin:0 0 6px;font-size:12px;line-height:1.5;"><strong>${zh ? '出口与增长驱动：' : 'Exports: '}</strong>${esc(e.exportDrivers || '—')}</p>
              <p style="margin:0 0 6px;font-size:12px;line-height:1.5;color:var(--ink-secondary);"><strong>${zh ? '结构性挑战：' : 'Challenges: '}</strong>${esc(e.challenges || '—')}</p>
              <div class="fhde-actions">
                ${!isBenchmark ? `<button type="button" class="btn-mini" onclick="FinHubDevelopedEconomies.locateOnMacroMap('${esc(e.iso3)}')">🗺 ${zh ? '在动态热力图定位' : 'Locate on Map'}</button>` : ''}
                ${e.taxCode ? `<button type="button" class="btn-mini" onclick="FinHubDevelopedEconomies.openTaxDetail('${esc(e.taxCode)}')">🏛 ${zh ? '查看该地税负档案' : 'View Tax Profile'}</button>` : ''}
              </div>
            </div>
          </div>
        ` : ''}
      </div>
    `;
  }

  function render(targetId) {
    injectStyles();
    if (targetId) deState.containerId = targetId;
    const box = typeof document !== 'undefined' ? document.getElementById(deState.containerId) : null;
    if (!box) return;
    const zh = isZh();

    if (deState.loading) {
      box.innerHTML = `<div style="padding:28px;text-align:center;color:var(--ink-muted);">${zh ? '正在加载 IMF 41 个发达经济体产业结构与全球品牌图谱...' : 'Loading 41 advanced economies...'}</div>`;
      return;
    }
    if (deState.error) {
      box.innerHTML = `<div style="padding:22px;border:1px solid #C84B4B;border-radius:8px;color:#A63A3A;">${zh ? '数据加载失败：' : 'Failed to load: '}${esc(deState.error)} <button type="button" class="btn-mini" onclick="FinHubDevelopedEconomies.reload()">${zh ? '重试' : 'Retry'}</button></div>`;
      return;
    }
    if (!deState.data) {
      ensureLoaded();
      box.innerHTML = `<div style="padding:28px;text-align:center;color:var(--ink-muted);">${zh ? '正在准备发达经济体数据...' : 'Preparing data...'}</div>`;
      return;
    }

    const data = deState.data;
    const allEcon = data.economies || [];
    const sectors = data.sectors || [];
    const sectorMap = Object.fromEntries(sectors.map((s) => [s.id, s]));
    const filtered = getFilteredEconomies();

    const avgSvc = allEcon.length ? (allEcon.reduce((s, e) => s + Number(e.industrySplit?.svc || 0), 0) / allEcon.length) : 0;
    const avgMfg = allEcon.length ? (allEcon.reduce((s, e) => s + Number(e.industrySplit?.mfg || 0), 0) / allEcon.length) : 0;
    const totalBrands = allEcon.reduce((s, e) => s + (Array.isArray(e.brands) ? e.brands.length : 0), 0);
    const cnBm = data.chinaBenchmark;

    const sectorCardsHtml = sectors.map((sec) => {
      const members = allEcon.filter((e) => Array.isArray(e.sectors) && e.sectors.includes(sec.id));
      const active = deState.sectorFilter === sec.id;
      const sampleNames = members.slice(0, 5).map((e) => zh ? e.zh : e.iso3).join(' · ');
      return `
        <button type="button" class="fhde-sector-card ${active ? 'active' : ''}" onclick="FinHubDevelopedEconomies.setSector('${esc(sec.id)}')">
          <div class="fhde-sector-top">
            <span class="fhde-sector-name"><span class="fhde-sector-dot" style="background:${sec.color};"></span>${esc(zh ? sec.zh : sec.en)}</span>
            <span class="fhde-sector-cnt">${members.length} ${zh ? '体' : ''}</span>
          </div>
          <div class="fhde-sector-desc">${esc(sec.desc)}</div>
          <div class="fhde-sector-chips">${esc(sampleNames)}${members.length > 5 ? ' …' : ''}</div>
        </button>
      `;
    }).join('');

    const cardsHtml = filtered.length
      ? filtered.map((e) => renderEconomyCard(e, sectorMap, zh, false)).join('')
      : `<div style="padding:24px;text-align:center;color:var(--ink-muted);border:1px dashed var(--border-hairline);border-radius:8px;">${zh ? '没有匹配的经济体或品牌，请尝试更换关键词（如 ASML / 台积电 / 奢品 / 半导体）。' : 'No matching economies or brands.'}</div>`;

    box.innerHTML = `
      <div class="fhde-wrap">
        <div class="fhde-note">
          <strong>${esc(data.methodology?.title || '')}</strong><br/>
          ${esc(data.methodology?.sourceNote || '')}
          <div style="margin-top:4px;color:var(--ink-muted);">${esc(data.methodology?.disclaimer || '')}</div>
        </div>

        <div class="fhde-kpi-grid">
          <div class="fhde-kpi">
            <div class="fhde-kpi-label">${zh ? '覆盖 IMF 发达经济体' : 'IMF Advanced Economies'}</div>
            <div class="fhde-kpi-val">${allEcon.length}</div>
            <div class="fhde-kpi-sub">${zh ? '补齐热力图此前缺席的 14 个经济体' : 'Full IMF WEO coverage'}</div>
          </div>
          <div class="fhde-kpi">
            <div class="fhde-kpi-label">${zh ? '发达体平均服务业占比' : 'Avg Services Share'}</div>
            <div class="fhde-kpi-val">${avgSvc.toFixed(1)}%</div>
            <div class="fhde-kpi-sub">${cnBm ? (zh ? `中国内地对照：${cnBm.industrySplit.svc}%` : `CN: ${cnBm.industrySplit.svc}%`) : ''}</div>
          </div>
          <div class="fhde-kpi">
            <div class="fhde-kpi-label">${zh ? '发达体平均制造业占比' : 'Avg Mfg Share'}</div>
            <div class="fhde-kpi-val">${avgMfg.toFixed(1)}%</div>
            <div class="fhde-kpi-sub">${cnBm ? (zh ? `中国内地对照：${cnBm.industrySplit.mfg}%` : `CN: ${cnBm.industrySplit.mfg}%`) : ''}</div>
          </div>
          <div class="fhde-kpi">
            <div class="fhde-kpi-label">${zh ? '收录全球代表品牌/龙头' : 'Global Brands Tracked'}</div>
            <div class="fhde-kpi-val">${totalBrands}</div>
            <div class="fhde-kpi-sub">${zh ? `横跨 ${sectors.length} 大高附加值赛道` : `${sectors.length} key sectors`}</div>
          </div>
        </div>

        <div class="fhde-panel">
          <div class="fhde-panel-head">
            <div>
              <div class="fhde-panel-title">${zh ? '🧭 全球核心优势产业图谱矩阵（点击赛道反查经济体）' : 'Global Competitive Sector Matrix'}</div>
              <div class="fhde-panel-sub">${deState.sectorFilter === 'all' ? (zh ? '点击任意赛道卡片，筛选拥有该护城河的全部经济体与代表品牌' : 'Click any sector to filter') : (zh ? `当前已筛赛道：${sectorMap[deState.sectorFilter]?.zh || ''}（再次点击取消）` : 'Active filter (click to reset)')}</div>
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              ${deState.sectorFilter !== 'all' ? `<button type="button" class="btn-mini" onclick="FinHubDevelopedEconomies.setSector('all')">${zh ? '✕ 清除赛道筛选' : 'Clear sector'}</button>` : ''}
              <button type="button" class="btn-mini" onclick="if(window.FinHubMacroPoster) FinHubMacroPoster.openPoster('global_brands_matrix','xhs_34')">🖼 ${zh ? '导出品牌矩阵海报' : 'Export Brands Poster'}</button>
            </div>
          </div>
          <div class="fhde-sector-grid">${sectorCardsHtml}</div>
        </div>

        <div class="fhde-toolbar">
          <div class="fhde-toolbar-row">
            <input id="${SEARCH_ID}" class="fhde-search" type="search" value="${esc(deState.searchQuery)}"
              placeholder="${zh ? '搜国家/地区、品牌(台积电/ASML/LVMH)或产业(光刻机/创新药/航运)...' : 'Search economy, brand, or advantage...'}"
              oncompositionstart="FinHubDevelopedEconomies.onSearchCompStart()"
              oncompositionend="FinHubDevelopedEconomies.onSearchCompEnd(this.value)"
              oninput="FinHubDevelopedEconomies.setSearch(this.value, event)" />
            <div class="fhde-chip-group">
              <select class="inp" style="padding:4px 8px;font-size:12px;" onchange="FinHubDevelopedEconomies.setSort(this.value)">
                ${SORT_OPTIONS.map((o) => `<option value="${o.key}" ${deState.sortKey === o.key ? 'selected' : ''}>${esc(zh ? o.zh : o.en)}</option>`).join('')}
              </select>
              <button type="button" class="btn-mini" onclick="FinHubDevelopedEconomies.expandAll()">${zh ? '全部展开' : 'Expand All'}</button>
              <button type="button" class="btn-mini" onclick="FinHubDevelopedEconomies.collapseAll()">${zh ? '全部收起' : 'Collapse All'}</button>
            </div>
          </div>
          <div class="fhde-toolbar-row">
            <div class="fhde-chip-group">
              ${(data.clusters || []).map((cl) => `
                <button type="button" class="fhde-chip ${deState.clusterFilter === cl.id ? 'active' : ''}" onclick="FinHubDevelopedEconomies.setCluster('${esc(cl.id)}')">${esc(zh ? cl.zh : cl.en)}</button>
              `).join('')}
            </div>
            <label style="display:inline-flex;align-items:center;gap:5px;font-size:11.5px;color:var(--ink-secondary);cursor:pointer;">
              <input type="checkbox" ${deState.showChinaBenchmark ? 'checked' : ''} onchange="FinHubDevelopedEconomies.toggleChinaBenchmark(this.checked)" />
              ${zh ? '叠加「★ 中国内地」对照基线' : 'Show China benchmark'}
            </label>
          </div>
        </div>

        <div class="fhde-panel">
          <div class="fhde-panel-head" style="align-items:flex-start;">
            <div>
              <div class="fhde-panel-title">${zh ? '📊 三大产业结构 100% 堆叠对比图' : '3-Sector Industry Composition (100% Stacked)'}</div>
              <div class="fhde-panel-sub">${zh ? `当前展示 ${Math.min(deState.showFullStack ? 99 : 18, filtered.length + (deState.showChinaBenchmark ? 1 : 0))} 个经济体 · 色块 <5% 时自动隐藏内部文字（悬停查看明细）` : 'Hover bars for details (<5% labels auto-hidden)'}</div>
            </div>
            <div style="display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:flex-end;">
              <div class="fhde-legend">
                <span class="fhde-lg-item"><span class="fhde-lg-dot" style="background:#6B9E78;"></span>${zh ? '农业' : 'Agri'}</span>
                <span class="fhde-lg-item"><span class="fhde-lg-dot" style="background:#E07A5F;"></span>${zh ? '工业(含制造)' : 'Industry'}</span>
                <span class="fhde-lg-item"><span class="fhde-lg-dot fhde-lg-dot-mfg"></span>${zh ? '制造业占比斜纹' : 'Mfg sub-layer'}</span>
                <span class="fhde-lg-item"><span class="fhde-lg-dot" style="background:#2B4C7E;"></span>${zh ? '服务业' : 'Services'}</span>
              </div>
            </div>
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
            <div class="fhde-sort-pills">
              <span style="font-size:11px;color:var(--ink-muted);margin-right:2px;">${zh ? '快速排序：' : 'Sort by:'}</span>
              <button type="button" class="fhde-sort-pill ${deState.sortKey === 'ind_desc' ? 'active' : ''}" onclick="FinHubDevelopedEconomies.setSort('ind_desc')">${zh ? '按工业占比' : 'Industry %'}</button>
              <button type="button" class="fhde-sort-pill ${deState.sortKey === 'mfg_desc' ? 'active' : ''}" onclick="FinHubDevelopedEconomies.setSort('mfg_desc')">${zh ? '按制造业占比' : 'Mfg %'}</button>
              <button type="button" class="fhde-sort-pill ${deState.sortKey === 'svc_desc' ? 'active' : ''}" onclick="FinHubDevelopedEconomies.setSort('svc_desc')">${zh ? '按服务业占比' : 'Services %'}</button>
              <button type="button" class="fhde-sort-pill ${deState.sortKey === 'gdp_desc' ? 'active' : ''}" onclick="FinHubDevelopedEconomies.setSort('gdp_desc')">${zh ? '按 GDP 总量' : 'GDP'}</button>
            </div>
            <div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;">
              ${filtered.length > 18 ? `<button type="button" class="btn-mini" onclick="FinHubDevelopedEconomies.toggleFullStack()">${deState.showFullStack ? (zh ? '仅看前 18 个' : 'Show Top 18') : (zh ? `展开全部 ${filtered.length} 个` : `Show All ${filtered.length}`)}</button>` : ''}
              <button type="button" class="btn-mini" onclick="if(window.FinHubMacroPoster) FinHubMacroPoster.openPoster('developed_industry','xhs_34')">🖼 ${zh ? '导出产业结构海报' : 'Export Industry Poster'}</button>
            </div>
          </div>
          <div class="fhde-stack-wrap">${renderStackedBarChart(filtered, zh)}</div>
        </div>

        <div style="font-size:11.5px;color:var(--ink-secondary);display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
          <span>${zh ? `当前匹配 <strong>${filtered.length}</strong> / ${allEcon.length} 个 IMF 发达经济体（默认折叠，点击任意卡片展开 7 维度档案）` : `Showing <strong>${filtered.length}</strong> / ${allEcon.length} economies`}</span>
        </div>

        <div class="fhde-list">
          ${deState.showChinaBenchmark && cnBm ? renderEconomyCard(cnBm, sectorMap, zh, true) : ''}
          ${cardsHtml}
        </div>
      </div>
    `;
  }

  async function ensureLoaded() {
    if (deState.loaded || deState.loading) return deState.data;
    deState.loading = true;
    deState.error = null;
    try {
      const res = await fetch(DATA_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      deState.data = json;
      deState.loaded = true;
    } catch (err) {
      deState.error = err && err.message ? err.message : String(err);
    } finally {
      deState.loading = false;
      render();
    }
    return deState.data;
  }

  function restoreSearchFocus(pos) {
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

  window.FinHubDevelopedEconomies = {
    init(dataOverride) {
      if (dataOverride) {
        deState.data = dataOverride;
        deState.loaded = true;
        deState.loading = false;
        deState.error = null;
      }
      return deState.data;
    },
    render,
    ensureLoaded,
    reload() {
      deState.loaded = false;
      deState.loading = false;
      deState.error = null;
      return ensureLoaded();
    },
    onSearchCompStart() {
      isSearchComposing = true;
    },
    onSearchCompEnd(val) {
      isSearchComposing = false;
      this.setSearch(val, null, true);
    },
    setSearch(val, evt, force) {
      if (!force && (isSearchComposing || (evt && evt.isComposing))) return;
      const prev = typeof document !== 'undefined' ? document.getElementById(SEARCH_ID) : null;
      const pos = prev && typeof prev.selectionStart === 'number' ? prev.selectionStart : null;
      deState.searchQuery = String(val || '');
      render();
      restoreSearchFocus(pos);
    },
    setCluster(id) {
      deState.clusterFilter = id || 'all';
      render();
    },
    setSector(id) {
      deState.sectorFilter = deState.sectorFilter === id ? 'all' : (id || 'all');
      render();
    },
    setSort(key) {
      deState.sortKey = key || 'gdp_desc';
      render();
    },
    toggleChinaBenchmark(flag) {
      deState.showChinaBenchmark = Boolean(flag);
      render();
    },
    toggleFullStack() {
      deState.showFullStack = !deState.showFullStack;
      render();
    },
    toggleExpand(iso3) {
      deState.expandedIso3[iso3] = !deState.expandedIso3[iso3];
      render();
    },
    expandAll() {
      if (!deState.data) return;
      (deState.data.economies || []).forEach((e) => { deState.expandedIso3[e.iso3] = true; });
      if (deState.data.chinaBenchmark) deState.expandedIso3[deState.data.chinaBenchmark.iso3] = true;
      render();
    },
    collapseAll() {
      deState.expandedIso3 = {};
      render();
    },
    locateOnMacroMap(iso3) {
      if (typeof window.state !== 'undefined') window.state.macroTab = 'map';
      if (typeof window.renderWorldMacro === 'function') window.renderWorldMacro();
      if (typeof window.selectMacroMapCountry === 'function') window.selectMacroMapCountry(iso3);
      const sec = document.getElementById('sec-macro-econ');
      if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    },
    openTaxDetail(taxCode) {
      const sec = document.getElementById('sec-macro-global-tax');
      if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (window.FinHubGlobalTax && typeof window.FinHubGlobalTax.openCountry === 'function') {
        window.FinHubGlobalTax.openCountry(taxCode);
      }
    },
    getFilteredEconomies,
    getState: () => deState
  };
})();
