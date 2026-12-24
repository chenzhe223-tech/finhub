/* ==========================================================================
   FinHub Global Tax Burden & Cross-Border Wealth Compass Module
   Mounted into #global-tax-module-root
   Zero external chart dependencies: pure responsive Robinson SVG + 6-axis Radar
   ========================================================================== */
(function () {
  'use strict';

  const COMPARE_COLORS = ['#B42318', '#0F766E', '#1D4ED8', '#B45309'];

  const METRICS = [
    { key: 'burdenIndex', zh: '综合税负指数', en: 'Burden Index' },
    { key: 'regime',      zh: '征税模式',     en: 'Tax Regime' },
    { key: 'pitTop',      zh: '个税最高档',   en: 'Top PIT %' },
    { key: 'cgtRate',     zh: '资本利得税',   en: 'Equity CGT %' },
    { key: 'dividendRate',zh: '股息红利税',   en: 'Dividend %' },
    { key: 'citRate',     zh: '企业所得税',   en: 'CIT %' },
    { key: 'estateTaxTop',zh: '遗产税上限',   en: 'Estate Tax %' },
    { key: 'exitTax',     zh: '离境税与CRS',  en: 'Exit Tax / CRS' }
  ];

  const COMPARE_PRESETS = [
    { id: 'cn_us_hk_sg', zh: '中 · 美 · 港 · 新', codes: ['CN', 'US', 'HK', 'SG'] },
    { id: 'eu_special',  zh: '英 · 德 · 瑞 · 塞', codes: ['GB', 'DE', 'CH', 'CY'] },
    { id: 'apac_hubs',   zh: '日 · 新 · 马 · 迪拜', codes: ['JP', 'SG', 'MY', 'AE'] },
    { id: 'offshore',    zh: '中 · 开曼 · BVI · 泽西', codes: ['CN', 'KY', 'VG', 'JE'] }
  ];

  const gtState = {
    initialized: false,
    loading: false,
    loadError: null,
    data: null,
    worldMap: null,
    tab: 'map',               // 'map' | 'compare' | 'calc' | 'radar' | 'quiz'
    mapMetric: 'burdenIndex',
    regionFilter: 'all',
    searchQuery: '',
    compareCodes: ['CN', 'US', 'HK', 'SG'],
    calcTemplate: 'founder',
    calcCurrency: 'USD',      // 'USD' | 'CNY'
    calcBase: 'CN',
    calcTargets: ['HK', 'SG', 'US'],
    calcInputs: {
      salary: 120000,
      dividend: 80000,
      cgt: 2000000,
      rental: 0
    },
    openTopics: { residency: true, indirect: true },
    quizAnswers: {
      domicile: 'cn',
      income_type: 'equity',
      relocate: 'maybe',
      estate: 'family'
    },
    detailCode: null
  };

  function isZh() {
    try {
      const lang = window.__finhubBridge?.getLang?.();
      return !lang || lang === 'zh';
    } catch (_) {
      return true;
    }
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtPct(v) {
    if (v == null || isNaN(v)) return '—';
    const num = Number(v);
    if (num === 0) return '0%';
    return (Number.isInteger(num) ? num : num.toFixed(1)) + '%';
  }

  function fmtMoney(usd, cur) {
    const fx = (gtState.data?.meta?.defaultUsdCny) || 7.2;
    const isCny = cur === 'CNY';
    const val = isCny ? usd * fx : usd;
    const sym = isCny ? '¥' : '$';
    const abs = Math.abs(val);
    if (abs >= 1e6) return (val < 0 ? '-' : '') + sym + (abs / 1e6).toFixed(2) + (isCny ? '百万' : 'M');
    if (abs >= 1e4 && isCny) return (val < 0 ? '-' : '') + sym + (abs / 1e4).toFixed(1) + '万';
    return (val < 0 ? '-' : '') + sym + Math.round(abs).toLocaleString('en-US');
  }

  function getJurisdiction(code) {
    return gtState.data?.jurisdictions?.find((j) => j.code === code) || null;
  }

  function getProgressiveTax(income, brackets) {
    if (!income || income <= 0) return 0;
    let prev = 0;
    let tax = 0;
    for (let i = 0; i < brackets.length; i++) {
      const cap = brackets[i][0];
      const rate = brackets[i][1];
      if (income > prev) {
        const taxable = Math.min(income, cap) - prev;
        tax += taxable * rate;
        prev = cap;
      } else {
        break;
      }
    }
    return tax;
  }

  /* Pure calculation engine (USD normalized) */
  function computeTaxScenario(j, inputs) {
    const salary = Math.max(0, Number(inputs.salary) || 0);
    const dividend = Math.max(0, Number(inputs.dividend) || 0);
    const cgt = Math.max(0, Number(inputs.cgt) || 0);
    const rental = Math.max(0, Number(inputs.rental) || 0);
    const gross = salary + dividend + cgt + rental;

    if (!j || gross <= 0) {
      return { gross: 0, incomeTax: 0, socialTax: 0, dividendTax: 0, cgtTax: 0, rentalTax: 0, totalTax: 0, net: 0, etr: 0 };
    }

    const pm = j.pitModel || { brackets: [[999999999, j.pitTop / 100]], socialRate: 0, socialCapUsd: 0 };
    let incomeTax = getProgressiveTax(salary, pm.brackets || [[999999999, j.pitTop / 100]]);
    if (pm.stateProxy && salary > 0) {
      incomeTax += salary * pm.stateProxy;
    }

    let socialTax = 0;
    if (pm.socialRate > 0 && salary > 0) {
      socialTax = salary * pm.socialRate;
      if (pm.socialCapUsd > 0) socialTax = Math.min(socialTax, pm.socialCapUsd);
    }

    const dividendTax = dividend * ((Number(j.dividendRate) || 0) / 100);
    // Note: VN/ID 0.1% listed turnover rate approximated directly as 0.1% of CGT input here, with disclaimer note
    const cgtTax = cgt * ((Number(j.cgtRate) || 0) / 100);
    const rentalTax = rental * ((Number(j.rentalRate) || 0) / 100);

    const totalTax = incomeTax + socialTax + dividendTax + cgtTax + rentalTax;
    const net = Math.max(0, gross - totalTax);
    const etr = (totalTax / gross) * 100;

    return { gross, incomeTax, socialTax, dividendTax, cgtTax, rentalTax, totalTax, net, etr };
  }

  function colorForMetric(j, metric) {
    if (!j) return '#E5E1D8';
    if (metric === 'regime') {
      return gtState.data?.regimeMeta?.[j.regime]?.color || '#64748B';
    }
    if (metric === 'exitTax') {
      if (j.exitTax) return '#B42318';
      if (j.cfcLookthroughRisk === 'high') return '#D97706';
      if (j.crs) return '#0F766E';
      return '#64748B';
    }
    const val = Number(j[metric] || 0);
    let maxVal = 55;
    if (metric === 'burdenIndex') maxVal = 90;
    else if (metric === 'cgtRate') maxVal = 35;
    else if (metric === 'dividendRate') maxVal = 50;
    else if (metric === 'citRate') maxVal = 35;
    else if (metric === 'estateTaxTop') maxVal = 55;

    const ratio = Math.max(0, Math.min(1, val / maxVal));
    if (ratio === 0) return '#0F766E';
    if (ratio < 0.25) return '#2A9D8F';
    if (ratio < 0.45) return '#E9C46A';
    if (ratio < 0.65) return '#E76F51';
    if (ratio < 0.85) return '#C2410C';
    return '#991B1B';
  }

  function renderLegend(metric) {
    if (metric === 'regime') {
      const rm = gtState.data?.regimeMeta || {};
      return Object.keys(rm).map((k) => {
        const item = rm[k];
        return `<span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:${item.color}"></i>${esc(isZh() ? item.zh : item.en)}</span>`;
      }).join('');
    }
    if (metric === 'exitTax') {
      return [
        { c: '#B42318', t: isZh() ? '设个人离境税' : 'Exit Tax' },
        { c: '#D97706', t: isZh() ? '高 CFC/穿透风险' : 'High CFC Risk' },
        { c: '#0F766E', t: isZh() ? '无离境税 · 参与 CRS' : 'No Exit Tax · CRS' },
        { c: '#64748B', t: isZh() ? '未实施 CRS' : 'Non-CRS' }
      ].map((x) => `<span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:${x.c}"></i>${esc(x.t)}</span>`).join('');
    }
    return [
      { c: '#0F766E', t: isZh() ? '极低 / 0%' : '0% / Minimal' },
      { c: '#2A9D8F', t: isZh() ? '低' : 'Low' },
      { c: '#E9C46A', t: isZh() ? '中低' : 'Low-Mid' },
      { c: '#E76F51', t: isZh() ? '中高' : 'Mid-High' },
      { c: '#C2410C', t: isZh() ? '高' : 'High' },
      { c: '#991B1B', t: isZh() ? '极高' : 'Very High' }
    ].map((x) => `<span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:${x.c}"></i>${esc(x.t)}</span>`).join('');
  }

  function renderWorldMapSvg() {
    if (!gtState.worldMap || !Array.isArray(gtState.worldMap.countries)) {
      return `<div class="fhgt-loading">${isZh() ? '地图底图加载中…' : 'Loading map basemap…'}</div>`;
    }
    const vb = gtState.worldMap.viewBox || [0, 0, 960, 470];
    const byIso3 = {};
    (gtState.data?.jurisdictions || []).forEach((j) => {
      if (j.iso3) byIso3[j.iso3] = j;
    });

    const paths = gtState.worldMap.countries.map((c) => {
      // Match strictly by ISO3 (avoids CA/CAF iso2 collision in world-map.json)
      const j = byIso3[c.iso3];
      const fill = j ? colorForMetric(j, gtState.mapMetric) : '#E2DDD2';
      const cls = j ? 'fhgt-country-path interactive' : 'fhgt-country-path';
      const attrs = j ? ` data-gt-code="${esc(j.code)}"` : '';
      return `<path d="${c.d}" fill="${fill}" class="${cls}"${attrs}></path>`;
    }).join('');

    const pins = (gtState.data?.jurisdictions || [])
      .filter((j) => Array.isArray(j.pin) && j.pin.length === 2)
      .map((j) => {
        const fill = colorForMetric(j, gtState.mapMetric);
        const [x, y] = j.pin;
        const shortLabel = j.code === 'VG' ? 'BVI' : j.code;
        return `<g class="fhgt-pin-group" data-gt-code="${esc(j.code)}">
          <circle cx="${x}" cy="${y}" r="4.6" fill="${fill}" class="fhgt-pin-dot"></circle>
          <text x="${x}" y="${y - 6.5}" text-anchor="middle" class="fhgt-pin-label">${esc(shortLabel)}</text>
        </g>`;
      }).join('');

    return `<svg viewBox="${vb.join(' ')}" role="img" aria-label="${isZh() ? '全球税负全景地图' : 'Global Tax Burden Map'}">
      <rect x="${vb[0]}" y="${vb[1]}" width="${vb[2]}" height="${vb[3]}" fill="transparent"></rect>
      ${paths}
      ${pins}
    </svg>`;
  }

  function renderMapTab() {
    const zh = isZh();
    const list = gtState.data.jurisdictions;
    const worldwideCount = list.filter((j) => j.regime === 'worldwide' || j.regime === 'citizenship').length;
    const zeroCgtCount = list.filter((j) => Number(j.cgtRate) === 0).length;
    const exitTaxCount = list.filter((j) => j.exitTax).length;
    const crsCount = list.filter((j) => j.crs).length;

    const regions = gtState.data.regionMeta || {};
    const q = gtState.searchQuery.trim().toLowerCase();
    const filtered = list.filter((j) => {
      if (gtState.regionFilter !== 'all' && j.region !== gtState.regionFilter) return false;
      if (!q) return true;
      return (j.zh + ' ' + j.en + ' ' + j.code + ' ' + j.taglineZh + ' ' + j.regimeLabelZh).toLowerCase().includes(q);
    }).sort((a, b) => a.burdenIndex - b.burdenIndex);

    const activeMetricObj = METRICS.find((m) => m.key === gtState.mapMetric) || METRICS[0];

    return `
      <div class="fhgt-thesis">
        <div class="fhgt-thesis-item">
          <strong>${zh ? '1. 征税模式 > 名义税率' : '1. Regime > Headline Rate'}</strong>
          <span>${zh ? '全球征税 / 公民征税 / 属地 / 汇入制决定了境外资产是否暴露在母国税网中。' : 'Worldwide, CBT, Territorial & Remittance determine foreign income exposure.'}</span>
        </div>
        <div class="fhgt-thesis-item">
          <strong>${zh ? '2. 全生命周期 > 单一个税' : '2. Lifecycle > PIT Alone'}</strong>
          <span>${zh ? '赚、投、持、企、退、传六关叠加：低个税国可能高房产印花税或无免税额。' : 'Stack income, capital gains, holding, corporate, exit, and estate taxes.'}</span>
        </div>
        <div class="fhgt-thesis-item">
          <strong>${zh ? '3. CRS 透明 > 隐匿避税' : '3. Transparency > Secrecy'}</strong>
          <span>${zh ? '120+ 管辖区自动交换金融账户，叠加 CFC / 间接转让穿透，合规结构才是护城河。' : 'CRS auto-exchange and CFC/look-through rules end secrecy-based planning.'}</span>
        </div>
      </div>

      <div class="fhgt-kpi-row">
        <div class="fhgt-kpi">
          <div class="fhgt-kpi-label">${zh ? '精选司法管辖区' : 'Jurisdictions'}</div>
          <div class="fhgt-kpi-val">${list.length}</div>
          <div class="fhgt-kpi-sub">${zh ? '主流经济体 + 枢纽 + 离岸' : 'Major + Hubs + Offshore'}</div>
        </div>
        <div class="fhgt-kpi">
          <div class="fhgt-kpi-label">${zh ? '全球 / 公民征税' : 'Worldwide / CBT'}</div>
          <div class="fhgt-kpi-val">${worldwideCount}</div>
          <div class="fhgt-kpi-sub">${zh ? '境外所得原则需申报' : 'Global income reportable'}</div>
        </div>
        <div class="fhgt-kpi">
          <div class="fhgt-kpi-label">${zh ? '个人股票 CGT 为 0%' : '0% Equity CGT'}</div>
          <div class="fhgt-kpi-val">${zeroCgtCount}</div>
          <div class="fhgt-kpi-sub">${zh ? '含条件免税如瑞/卢/塞/新' : 'Incl. conditional hubs'}</div>
        </div>
        <div class="fhgt-kpi">
          <div class="fhgt-kpi-label">${zh ? '明确设离境税' : 'Exit Tax Regimes'}</div>
          <div class="fhgt-kpi-val">${exitTaxCount}</div>
          <div class="fhgt-kpi-sub">${zh ? '美/加/德/法/日/韩/西/澳/荷' : 'US/CA/DE/FR/JP/KR/ES/AU/NL'}</div>
        </div>
        <div class="fhgt-kpi">
          <div class="fhgt-kpi-label">${zh ? '参与 OECD CRS' : 'CRS Participants'}</div>
          <div class="fhgt-kpi-val">${crsCount} / ${list.length}</div>
          <div class="fhgt-kpi-sub">${zh ? '美行 FATCA 独立交换' : 'US uses FATCA'}</div>
        </div>
      </div>

      <div class="fhgt-controls">
        <div class="fhgt-pills">
          ${METRICS.map((m) => `<button type="button" class="fhgt-pill ${gtState.mapMetric === m.key ? 'active' : ''}" data-gt-metric="${m.key}">${esc(zh ? m.zh : m.en)}</button>`).join('')}
        </div>
      </div>

      <div class="fhgt-map-card">
        <div class="fhgt-map-head">
          <div class="fhgt-map-title">${zh ? `当前图层：${activeMetricObj.zh}（点击国家或锚点查看全量档案与隐形雷区）` : `Layer: ${activeMetricObj.en} (Click country or pin for details)`}</div>
          <div class="fhgt-legend">${renderLegend(gtState.mapMetric)}</div>
        </div>
        <div class="fhgt-map-svg-wrap" id="fhgt-map-wrap">
          ${renderWorldMapSvg()}
        </div>
      </div>

      <div class="fhgt-dir-bar">
        <div class="fhgt-pills">
          <button type="button" class="fhgt-pill ${gtState.regionFilter === 'all' ? 'active' : ''}" data-gt-region="all">${zh ? `全部 (${list.length})` : `All (${list.length})`}</button>
          ${Object.keys(regions).map((rk) => {
            const cnt = list.filter((j) => j.region === rk).length;
            return `<button type="button" class="fhgt-pill ${gtState.regionFilter === rk ? 'active' : ''}" data-gt-region="${rk}">${esc(zh ? regions[rk].zh : regions[rk].en)} (${cnt})</button>`;
          }).join('')}
        </div>
        <input type="search" class="fhgt-search" id="fhgt-search-input" value="${esc(gtState.searchQuery)}" placeholder="${zh ? '搜索国家 / 地区 / 税制特征…' : 'Search jurisdiction or regime…'}" />
      </div>

      <div class="fhgt-grid">
        ${filtered.map((j) => {
          const rColor = gtState.data.regimeMeta?.[j.regime]?.color || '#64748B';
          return `<div class="fhgt-jcard" data-gt-open="${esc(j.code)}">
            <div class="fhgt-jcard-top">
              <div>
                <div class="fhgt-jcard-name">${esc(zh ? j.zh : j.en)}</div>
                <div class="fhgt-jcard-en">${esc(zh ? j.en : j.code)} · ${esc(zh ? '综合指数' : 'Index')} ${j.burdenIndex}</div>
              </div>
              <span class="fhgt-badge" style="background:${rColor}">${esc(zh ? gtState.data.regimeMeta[j.regime].zh : gtState.data.regimeMeta[j.regime].en)}</span>
            </div>
            <div class="fhgt-jcard-stats">
              <div><span>${zh ? '个税顶' : 'PIT'}</span><b>${fmtPct(j.pitTop)}</b></div>
              <div><span>${zh ? '利得' : 'CGT'}</span><b>${fmtPct(j.cgtRate)}</b></div>
              <div><span>${zh ? '股息' : 'Div'}</span><b>${fmtPct(j.dividendRate)}</b></div>
              <div><span>${zh ? '遗产' : 'Estate'}</span><b>${fmtPct(j.estateTaxTop)}</b></div>
            </div>
            <div class="fhgt-jcard-tag">${esc(zh ? j.taglineZh : j.taglineEn)}</div>
            <div class="fhgt-jcard-foot">
              <div class="fhgt-jcard-flags">
                ${j.exitTax ? `<span class="fhgt-badge warn">${zh ? '离境税' : 'Exit Tax'}</span>` : ''}
                ${j.wealthTax ? `<span class="fhgt-badge warn">${zh ? '财富税' : 'Wealth Tax'}</span>` : ''}
                ${j.crs ? `<span class="fhgt-badge soft">CRS</span>` : `<span class="fhgt-badge soft">${j.code === 'US' ? 'FATCA' : 'Non-CRS'}</span>`}
                ${j.cnDta ? `<span class="fhgt-badge ok">${zh ? '中协定' : 'CN DTA'}</span>` : ''}
              </div>
            </div>
          </div>`;
        }).join('')}
      </div>
    `;
  }

  function renderRadarSvg(items) {
    const zh = isZh();
    const dims = [
      { key: 'income', zh: '工薪税负', en: 'Income' },
      { key: 'capital', zh: '投资税负', en: 'Capital' },
      { key: 'corporate', zh: '企业税负', en: 'Corporate' },
      { key: 'exit', zh: '离境壁垒', en: 'Exit Tax' },
      { key: 'estate', zh: '遗产传承', en: 'Estate' },
      { key: 'compliance', zh: '穿透监管', en: 'Oversight' }
    ];
    const cx = 150, cy = 135, rMax = 92;
    const rings = [0.25, 0.5, 0.75, 1];

    const pointAt = (i, ratio) => {
      const ang = (Math.PI * 2 * i) / dims.length - Math.PI / 2;
      return [cx + Math.cos(ang) * rMax * ratio, cy + Math.sin(ang) * rMax * ratio];
    };

    const gridSvg = rings.map((r) => {
      const pts = dims.map((_, i) => pointAt(i, r).join(',')).join(' ');
      return `<polygon points="${pts}" fill="none" stroke="rgba(120,115,105,0.22)" stroke-width="0.9"></polygon>`;
    }).join('');

    const axesSvg = dims.map((d, i) => {
      const [x2, y2] = pointAt(i, 1);
      const [lx, ly] = pointAt(i, 1.24);
      return `<line x1="${cx}" y1="${cy}" x2="${x2}" y2="${y2}" stroke="rgba(120,115,105,0.22)" stroke-width="0.9"></line>
        <text x="${lx}" y="${ly + 3}" text-anchor="middle" font-size="10.5" font-weight="600" fill="currentColor">${esc(zh ? d.zh : d.en)}</text>`;
    }).join('');

    const polys = items.map((j, idx) => {
      const col = COMPARE_COLORS[idx % COMPARE_COLORS.length];
      const pts = dims.map((d, i) => pointAt(i, Math.max(0.03, (j.radar?.[d.key] || 0) / 100)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="${col}" fill-opacity="0.14" stroke="${col}" stroke-width="2"></polygon>`;
    }).join('');

    return `<svg viewBox="0 0 300 270" style="width:100%;max-width:300px;display:block;margin:0 auto;">
      ${gridSvg}${axesSvg}${polys}
    </svg>`;
  }

  function renderCompareTab() {
    const zh = isZh();
    const all = gtState.data.jurisdictions;
    const selected = gtState.compareCodes.map((c) => getJurisdiction(c)).filter(Boolean);

    const rows = [
      { label: zh ? '征税模式' : 'Regime', fn: (j) => esc(zh ? j.regimeLabelZh : j.regimeLabelEn) },
      { label: zh ? '税务居民规则' : 'Residency Rule', fn: (j) => esc(zh ? j.residencyRuleZh : j.residencyRuleEn) },
      { label: zh ? '综合税负指数' : 'Burden Index', fn: (j) => `<b>${j.burdenIndex}</b> / 100` },
      { label: zh ? '个税最高边际' : 'Top PIT', fn: (j) => `<b>${fmtPct(j.pitTop)}</b>` },
      { label: zh ? '股票资本利得' : 'Equity CGT', fn: (j) => `<b>${fmtPct(j.cgtRate)}</b><br><span style="font-size:10.5px;color:var(--ink-secondary)">${esc(j.cgtNoteZh)}</span>` },
      { label: zh ? '股息红利税' : 'Dividend Tax', fn: (j) => `<b>${fmtPct(j.dividendRate)}</b>` },
      { label: zh ? '企业所得税 / 股息预提' : 'CIT / WHT Div', fn: (j) => `${fmtPct(j.citRate)} / ${fmtPct(j.whtDividend)}` },
      { label: zh ? '遗产税 / 赠与税' : 'Estate / Gift', fn: (j) => `${fmtPct(j.estateTaxTop)} / ${fmtPct(j.giftTaxTop)}` },
      { label: zh ? '年度净财富税' : 'Wealth Tax', fn: (j) => j.wealthTax ? `<span class="fhgt-badge warn">${zh ? '有' : 'Yes'}</span>` : (zh ? '无' : 'No') },
      { label: zh ? '个人离境税 (Exit Tax)' : 'Exit Tax', fn: (j) => j.exitTax ? `<span class="fhgt-badge warn">${zh ? '有' : 'Yes'}</span> <span style="font-size:10.5px">${esc(j.exitTaxNoteZh)}</span>` : `<span class="fhgt-badge ok">${zh ? '无' : 'No'}</span>` },
      { label: zh ? 'CRS / 与中国协定' : 'CRS / CN DTA', fn: (j) => `${j.crs ? 'CRS ✓' : (j.code === 'US' ? 'FATCA' : 'Non-CRS')} · ${j.cnDta ? (zh ? '中协定 ✓' : 'DTA ✓') : (zh ? '无协定' : 'No DTA')}` },
      { label: zh ? '经济实质 / CFC 穿透' : 'ES / CFC Risk', fn: (j) => `${j.economicSubstance ? (zh ? '强经济实质 · ' : 'ES Req · ') : ''}${zh ? '穿透风险：' : 'Risk: '}<b>${j.cfcLookthroughRisk.toUpperCase()}</b>` },
      { label: zh ? '最大隐形坑' : 'Hidden Pitfall', fn: (j) => `<div class="fhgt-pitfall-cell">${esc(zh ? j.pitfallZh : j.pitfallEn)}</div>` },
      { label: zh ? '来源 / 年份' : 'Source / Year', fn: (j) => `<span style="font-size:11px;color:var(--ink-secondary)">${esc(j.source)}<br>${esc(j.taxYear)}</span>` }
    ];

    return `
      <div class="fhgt-controls">
        <div class="fhgt-pills">
          ${COMPARE_PRESETS.map((p) => `<button type="button" class="fhgt-pill" data-gt-preset="${p.id}">${esc(p.zh)}</button>`).join('')}
        </div>
        <div class="fhgt-select-row">
          ${[0, 1, 2, 3].map((idx) => `
            <select class="fhgt-select" data-gt-cmp-slot="${idx}">
              ${all.map((j) => `<option value="${esc(j.code)}" ${gtState.compareCodes[idx] === j.code ? 'selected' : ''}>${esc(zh ? j.zh : j.en)}</option>`).join('')}
            </select>
          `).join('')}
        </div>
      </div>

      <div class="fhgt-compare-layout">
        <div class="fhgt-panel">
          <div class="fhgt-panel-title">
            <span>${zh ? '六维税负与穿透雷达' : '6-Axis Tax & Oversight Radar'}</span>
            <span style="font-size:10.5px;font-weight:400;color:var(--ink-secondary)">${zh ? '外扩=更重/更严' : 'Outer = heavier'}</span>
          </div>
          ${renderRadarSvg(selected)}
          <div class="fhgt-radar-legend">
            ${selected.map((j, idx) => `<span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:${COMPARE_COLORS[idx % COMPARE_COLORS.length]}"></i>${esc(zh ? j.zh : j.en)}</span>`).join('')}
          </div>
          <div style="margin-top:10px;font-size:11px;line-height:1.5;color:var(--ink-secondary);">
            ${zh ? '提示：雷达图衡量的是当地法定税负与监管穿透强度；离岸区虽“直接税”近零，但“穿透监管”轴极高，实际仍受母国 CFC 与 CRS 约束。' : 'Note: Offshore hubs score near 0 on local direct taxes yet high on oversight/look-through risk.'}
          </div>
        </div>

        <div class="fhgt-table-wrap">
          <table class="fhgt-table">
            <thead>
              <tr>
                <th>${zh ? '对比维度' : 'Dimension'}</th>
                ${selected.map((j, idx) => `<th style="border-top:3px solid ${COMPARE_COLORS[idx % COMPARE_COLORS.length]};min-width:170px;">
                  <a href="javascript:void(0)" data-gt-open="${esc(j.code)}" style="color:inherit;text-decoration:none;">${esc(zh ? j.zh : j.en)}</a>
                </th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows.map((r) => `<tr><td class="dim">${esc(r.label)}</td>${selected.map((j) => `<td>${r.fn(j)}</td>`).join('')}</tr>`).join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderCalcTab() {
    const zh = isZh();
    const all = gtState.data.jurisdictions;
    const fx = gtState.data.meta.defaultUsdCny || 7.2;
    const isCny = gtState.calcCurrency === 'CNY';
    const baseJ = getJurisdiction(gtState.calcBase);
    const baseRes = computeTaxScenario(baseJ, gtState.calcInputs);

    const compareList = [gtState.calcBase, ...gtState.calcTargets]
      .filter((v, i, arr) => v && arr.indexOf(v) === i)
      .map((code) => ({ j: getJurisdiction(code), res: computeTaxScenario(getJurisdiction(code), gtState.calcInputs) }))
      .filter((x) => x.j);

    const warnings = [];
    if (baseJ?.exitTax && gtState.calcInputs.cgt >= 100000) {
      warnings.push(zh
        ? `⚠️ 离境税警示：你的当前税务居民地为「${baseJ.zh}」，大额浮盈资产迁出时极可能触发 Exit Tax 视同出售清算（${baseJ.exitTaxNoteZh}）。`
        : `⚠️ Exit Tax Alert: Relocating from ${baseJ.en} with unrealized gains may trigger deemed disposition.`);
    }
    if (gtState.calcBase === 'CN' && compareList.some((x) => ['HK', 'SG', 'AE', 'KY', 'VG', 'MC'].includes(x.j.code))) {
      warnings.push(zh
        ? '⚠️ 中国税务居民警示：保留境内户籍、配偶子女或主要经济利益中心时，仅切换海外账户或买低税区居留卡无法免除境外所得申报义务；股权架构退出还须评估 7 号公告与 CFC 风险。'
        : '⚠️ China Domicile Alert: Keeping hukou, family, or economic center may retain worldwide tax residency.');
    }
    if (compareList.some((x) => x.j.code === 'VN' || x.j.code === 'ID')) {
      warnings.push(zh
        ? 'ℹ️ 口径备注：越南/印尼上市股票按成交额 0.1% 征收，非按净利得；此处试算为简化参考口径。'
        : 'ℹ️ Method note: VN/ID levy 0.1% on gross equity proceeds rather than net gain.');
    }

    const displayInput = (usdVal) => Math.round(isCny ? usdVal * fx : usdVal);
    const maxInput = isCny ? 20000000 : 3000000;

    return `
      <div class="fhgt-controls">
        <div class="fhgt-pills">
          ${gtState.data.templates.map((t) => `<button type="button" class="fhgt-pill ${gtState.calcTemplate === t.id ? 'active' : ''}" data-gt-tpl="${t.id}">${esc(zh ? t.zh : t.en)}</button>`).join('')}
        </div>
        <div class="fhgt-select-row">
          <button type="button" class="fhgt-btn sm ${!isCny ? 'primary' : ''}" data-gt-cur="USD">USD ($)</button>
          <button type="button" class="fhgt-btn sm ${isCny ? 'primary' : ''}" data-gt-cur="CNY">CNY (¥)</button>
        </div>
      </div>

      <div class="fhgt-calc-grid">
        <div class="fhgt-panel">
          <div class="fhgt-panel-title">${zh ? '年度收入与资产结构（模拟）' : 'Annual Income Mix (Simulated)'}</div>
          <div class="fhgt-field">
            <label><span>${zh ? '工资 / 奖金 / 期权' : 'Salary / Bonus'}</span><span>${fmtMoney(gtState.calcInputs.salary, gtState.calcCurrency)}</span></label>
            <input type="number" data-gt-inp="salary" value="${displayInput(gtState.calcInputs.salary)}" min="0" step="10000" />
            <input type="range" data-gt-rng="salary" min="0" max="${isCny ? 8000000 : 1200000}" step="${isCny ? 50000 : 10000}" value="${Math.min(displayInput(gtState.calcInputs.salary), isCny ? 8000000 : 1200000)}" />
          </div>
          <div class="fhgt-field">
            <label><span>${zh ? '股息 / 红利分红' : 'Dividends'}</span><span>${fmtMoney(gtState.calcInputs.dividend, gtState.calcCurrency)}</span></label>
            <input type="number" data-gt-inp="dividend" value="${displayInput(gtState.calcInputs.dividend)}" min="0" step="5000" />
            <input type="range" data-gt-rng="dividend" min="0" max="${isCny ? 4000000 : 600000}" step="${isCny ? 20000 : 5000}" value="${Math.min(displayInput(gtState.calcInputs.dividend), isCny ? 4000000 : 600000)}" />
          </div>
          <div class="fhgt-field">
            <label><span>${zh ? '股票 / 股权已实现资本利得' : 'Realized Capital Gains'}</span><span>${fmtMoney(gtState.calcInputs.cgt, gtState.calcCurrency)}</span></label>
            <input type="number" data-gt-inp="cgt" value="${displayInput(gtState.calcInputs.cgt)}" min="0" step="50000" />
            <input type="range" data-gt-rng="cgt" min="0" max="${maxInput}" step="${isCny ? 100000 : 25000}" value="${Math.min(displayInput(gtState.calcInputs.cgt), maxInput)}" />
          </div>
          <div class="fhgt-field">
            <label><span>${zh ? '净租金收入' : 'Net Rental Income'}</span><span>${fmtMoney(gtState.calcInputs.rental, gtState.calcCurrency)}</span></label>
            <input type="number" data-gt-inp="rental" value="${displayInput(gtState.calcInputs.rental)}" min="0" step="5000" />
          </div>

          <div class="fhgt-field" style="margin-top:14px;">
            <label><span>${zh ? '现税务居民基准地' : 'Current Base'}</span></label>
            <select class="fhgt-select" style="width:100%" id="fhgt-calc-base">
              ${all.map((j) => `<option value="${esc(j.code)}" ${gtState.calcBase === j.code ? 'selected' : ''}>${esc(zh ? j.zh : j.en)}</option>`).join('')}
            </select>
          </div>
          <div class="fhgt-field">
            <label><span>${zh ? '对比目标管辖区（最多 3 个）' : 'Compare Targets (up to 3)'}</span></label>
            <div style="display:grid;grid-template-columns:1fr;gap:6px;">
              ${[0, 1, 2].map((idx) => `
                <select class="fhgt-select" data-gt-tgt-slot="${idx}">
                  ${all.map((j) => `<option value="${esc(j.code)}" ${gtState.calcTargets[idx] === j.code ? 'selected' : ''}>${esc(zh ? j.zh : j.en)}</option>`).join('')}
                </select>
              `).join('')}
            </div>
          </div>
        </div>

        <div>
          <div class="fhgt-calc-bars">
            ${compareList.map(({ j, res }) => {
              const isBase = j.code === gtState.calcBase;
              const diff = res.net - baseRes.net;
              const pInc = res.gross > 0 ? (res.incomeTax / res.gross) * 100 : 0;
              const pSoc = res.gross > 0 ? (res.socialTax / res.gross) * 100 : 0;
              const pDiv = res.gross > 0 ? (res.dividendTax / res.gross) * 100 : 0;
              const pCgt = res.gross > 0 ? (res.cgtTax / res.gross) * 100 : 0;
              const pRnt = res.gross > 0 ? (res.rentalTax / res.gross) * 100 : 0;
              const pNet = Math.max(0, 100 - pInc - pSoc - pDiv - pCgt - pRnt);
              return `<div class="fhgt-cbar-card">
                <div class="fhgt-cbar-head">
                  <div>
                    <span class="fhgt-cbar-name"><a href="javascript:void(0)" data-gt-open="${esc(j.code)}" style="color:inherit;text-decoration:none;">${esc(zh ? j.zh : j.en)}</a></span>
                    ${isBase ? `<span class="fhgt-badge soft" style="margin-left:6px">${zh ? '基准' : 'Base'}</span>` : ''}
                    ${j.region === 'offshore_hub' ? `<span class="fhgt-badge warn" style="margin-left:6px">${zh ? '须防母国穿透' : 'Look-through Risk'}</span>` : ''}
                  </div>
                  <div class="fhgt-cbar-etr">${zh ? '综合有效税率' : 'ETR'}: ${res.etr.toFixed(1)}% · ${zh ? '到手' : 'Net'} ${fmtMoney(res.net, gtState.calcCurrency)}</div>
                </div>
                <div class="fhgt-cbar-track">
                  <div class="fhgt-cbar-seg" style="width:${pInc.toFixed(2)}%;background:#B42318;" title="${zh ? '工薪个税' : 'Income Tax'}"></div>
                  <div class="fhgt-cbar-seg" style="width:${pSoc.toFixed(2)}%;background:#DC6803;" title="${zh ? '社保' : 'Social'}"></div>
                  <div class="fhgt-cbar-seg" style="width:${pDiv.toFixed(2)}%;background:#D97706;" title="${zh ? '股息税' : 'Dividend Tax'}"></div>
                  <div class="fhgt-cbar-seg" style="width:${pCgt.toFixed(2)}%;background:#7C3AED;" title="${zh ? '资本利得税' : 'CGT'}"></div>
                  <div class="fhgt-cbar-seg" style="width:${pRnt.toFixed(2)}%;background:#2563EB;" title="${zh ? '租金税' : 'Rental Tax'}"></div>
                  <div class="fhgt-cbar-seg" style="width:${pNet.toFixed(2)}%;background:#0F766E;" title="${zh ? '税后留存' : 'Net Retained'}"></div>
                </div>
                <div class="fhgt-cbar-detail">
                  <span>${zh ? '总税费' : 'Total Tax'}: <b>${fmtMoney(res.totalTax, gtState.calcCurrency)}</b></span>
                  <span>${zh ? '工薪+社保' : 'PIT+Soc'}: <b>${fmtMoney(res.incomeTax + res.socialTax, gtState.calcCurrency)}</b></span>
                  <span>${zh ? '股息' : 'Div'}: <b>${fmtMoney(res.dividendTax, gtState.calcCurrency)}</b></span>
                  <span>${zh ? '利得' : 'CGT'}: <b>${fmtMoney(res.cgtTax, gtState.calcCurrency)}</b></span>
                  ${!isBase ? `<span>${zh ? '较基准净差额' : 'vs Base'}: <b style="color:${diff >= 0 ? '#0F766E' : '#B42318'}">${diff >= 0 ? '+' : ''}${fmtMoney(diff, gtState.calcCurrency)}</b></span>` : ''}
                </div>
              </div>`;
            }).join('')}
          </div>

          <div class="fhgt-legend" style="margin-top:10px;">
            <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#B42318"></i>${zh ? '工薪个税' : 'PIT'}</span>
            <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#DC6803"></i>${zh ? '社保' : 'Social'}</span>
            <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#D97706"></i>${zh ? '股息税' : 'Dividend'}</span>
            <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#7C3AED"></i>${zh ? '资本利得税' : 'CGT'}</span>
            <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#2563EB"></i>${zh ? '租金税' : 'Rental'}</span>
            <span class="fhgt-legend-item"><i class="fhgt-swatch" style="background:#0F766E"></i>${zh ? '税后留存' : 'Net'}</span>
          </div>

          ${warnings.length ? `<div class="fhgt-alert-box">${warnings.join('<br>')}</div>` : ''}
          <div style="margin-top:8px;font-size:11px;color:var(--ink-secondary);line-height:1.5;">
            ${esc(zh ? gtState.data.meta.fxNoteZh : gtState.data.meta.fxNoteEn)}
          </div>
        </div>
      </div>
    `;
  }

  function renderRadarTab() {
    const zh = isZh();
    return `
      <div style="font-size:12.5px;color:var(--ink-secondary);line-height:1.6;">
        ${zh ? '以下 5 个机制是近年高净值人群、出海创业者与跨境投资者最频繁触碰的合规引爆点。仅引用公开成文法与 OECD 规则逻辑，不采信未经核实的个案传闻。' : 'Five core mechanisms behind modern cross-border tax enforcement based on statutory rules and OECD standards.'}
      </div>
      <div class="fhgt-topic-list">
        ${gtState.data.riskTopics.map((t) => {
          const open = Boolean(gtState.openTopics[t.id]);
          return `<div class="fhgt-topic-card">
            <div class="fhgt-topic-head" data-gt-topic="${esc(t.id)}">
              <div>
                <div class="fhgt-topic-tag">${esc(t.tag)}</div>
                <div class="fhgt-topic-title">${esc(t.titleZh)}</div>
                <div class="fhgt-topic-summary">${esc(t.summaryZh)}</div>
              </div>
              <span class="fhgt-btn sm">${open ? (zh ? '收起' : 'Hide') : (zh ? '展开决策链' : 'Expand')}</span>
            </div>
            ${open ? `<div class="fhgt-topic-body">
              <div class="fhgt-steps">
                ${t.steps.map((s, i) => `<div class="fhgt-step">
                  <div class="fhgt-step-q">Step ${i + 1} · ${esc(s.q)}</div>
                  <div class="fhgt-step-a">${esc(s.a)}</div>
                </div>`).join('')}
              </div>
              <div class="fhgt-alert-box" style="margin-top:0;"><b>${zh ? '常见认知误区：' : 'Common Misconception: '}</b>${esc(t.redFlagZh)}</div>
              <div class="fhgt-auth">${esc(t.authorityZh)}</div>
            </div>` : ''}
          </div>`;
        }).join('')}
      </div>
    `;
  }

  function renderQuizTab() {
    const zh = isZh();
    const a = gtState.quizAnswers;

    const risks = [];
    const actions = [];
    let recCodes = ['HK', 'SG', 'MY', 'CH'];

    if (a.domicile === 'cn' && a.relocate === 'no') {
      risks.push(zh ? '中国户籍与家庭/经济中心保留境内：原则上仍具全球所得申报义务，不能单靠开境外账户或设立 BVI 豁免。' : 'Retained China domicile preserves worldwide tax obligations.');
      actions.push(zh ? '重点梳理境外券商股息/资本利得年度台账，依法办理双边税收协定（DTA）抵免。' : 'Maintain foreign brokerage statements and claim DTA credits.');
      recCodes = ['CN', 'HK', 'SG'];
    } else if (a.domicile === 'high_tax') {
      risks.push(zh ? '美/加/德/法/日/西/澳等国存在严厉的离境税（Exit Tax）或公民全球税/高额遗产税。' : 'High-tax countries impose Exit Taxes or worldwide estate taxes.');
      actions.push(zh ? '任何迁徙前先测算未实现股权/股票浮盈的“视同出售”成本，避免现金流错配。' : 'Model deemed-disposition Exit Tax before moving abroad.');
      recCodes = ['CH', 'CY', 'AE', 'SG'];
    } else if (a.domicile === 'hub') {
      risks.push(zh ? '已身处低税枢纽但须确保实质居住证明（TRC）完备，并防母国长期居住回流触发“加比规则”。' : 'Maintain physical TRC records and monitor tie-breaker days.');
      actions.push(zh ? '定期核查境外控股公司的经济实质（FSIE/ES），避免空壳被动收入被征税。' : 'Verify economic substance (FSIE/ES) for holding entities.');
      recCodes = ['SG', 'HK', 'AE', 'MC'];
    }

    if (a.income_type === 'equity') {
      risks.push(zh ? '大额股权/股票退出最易触及资本利得税、间接转让穿透（如 7 号公告）与 CFC 规则。' : 'Equity exits trigger CGT, indirect-transfer look-through, and CFC rules.');
      actions.push(zh ? '在估值爆发前完成税务身份与持有架构评估；交易签约前 30 日内完成专业税务论证。' : 'Review tax structure well prior to equity events or signings.');
      recCodes = ['SG', 'HK', 'CH', 'CY'];
    } else if (a.income_type === 'passive') {
      risks.push(zh ? '股息与租金受来源国预提税（WHT）及部分国家汇入制收紧（如泰国 2024 新规）影响。' : 'Passive income faces WHT and tightened remittance rules.');
      actions.push(zh ? '优先对比 0% 股息/无财富税及与中国签有双边协定（DTA）的管辖区。' : 'Prioritize low-WHT, no-wealth-tax treaty jurisdictions.');
      recCodes = ['SG', 'MY', 'GR', 'MT'];
    }

    if (a.estate === 'family') {
      risks.push(zh ? '若子女取得美国/英国/日本等高遗产税国长期身份，家族资产或离岸信托可能暴露于 40%–55% 继承税或追溯税。' : 'Overseas heirs in US/UK/JP expose trusts and estates to 40–55% inheritance tax.');
      actions.push(zh ? '提前隔离“婚前/信托装入时点”，由熟悉中+目的国双法域的持牌税务律师审阅信托契约。' : 'Engage dual-jurisdiction counsel before funding offshore trusts.');
    }

    return `
      <div class="fhgt-quiz-grid">
        ${gtState.data.quizQuestions.map((q) => `
          <div class="fhgt-quiz-card">
            <div class="fhgt-quiz-q">${esc(q.zh)}</div>
            <div class="fhgt-quiz-opts">
              ${q.options.map((o) => `<button type="button" class="fhgt-quiz-opt ${a[q.id] === o.v ? 'active' : ''}" data-gt-q="${esc(q.id)}" data-gt-v="${esc(o.v)}">${esc(zh ? o.zh : o.en)}</button>`).join('')}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="fhgt-result-card">
        <div class="fhgt-panel-title">
          <span>${zh ? '个性化风险清单与合规研究路径' : 'Personalized Risk Checklist & Path'}</span>
          <span class="fhgt-badge soft">${zh ? '仅供参考 · 非税务意见' : 'Educational Only'}</span>
        </div>
        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:14px;">
          <div>
            <div style="font-size:12px;font-weight:800;color:#B42318;margin-bottom:6px;">${zh ? '核心关注风险' : 'Key Risks'}</div>
            <ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.65;">
              ${risks.map((r) => `<li>${esc(r)}</li>`).join('')}
            </ul>
          </div>
          <div>
            <div style="font-size:12px;font-weight:800;color:#0F766E;margin-bottom:6px;">${zh ? '建议合规研究动作' : 'Recommended Next Steps'}</div>
            <ul style="margin:0;padding-left:18px;font-size:12px;line-height:1.65;">
              ${actions.map((x) => `<li>${esc(x)}</li>`).join('')}
            </ul>
          </div>
        </div>

        <div style="margin-top:12px;">
          <div style="font-size:12px;font-weight:800;margin-bottom:7px;">${zh ? '建议重点对比研究的管辖区（点击查看档案）：' : 'Suggested Jurisdictions to Study:'}</div>
          <div class="fhgt-pills">
            ${recCodes.map((c) => {
              const j = getJurisdiction(c);
              return j ? `<button type="button" class="fhgt-btn sm" data-gt-open="${esc(c)}">${esc(zh ? j.zh : j.en)} · ${zh ? '指数' : 'Idx'} ${j.burdenIndex}</button>` : '';
            }).join('')}
          </div>
        </div>

        <div class="fhgt-cross-links">
          <a href="#sec-macro-global-cities" class="fhgt-cross-link">
            <strong>${zh ? '🏙 联动 · 全球 50 城对标' : '🏙 Global 50 Cities'}</strong>
            <span>${zh ? '叠加当地生活成本，计算真实税后购买力' : 'Pair taxes with living costs for real purchasing power'}</span>
          </a>
          <a href="#sec-macro-realestate" class="fhgt-cross-link">
            <strong>${zh ? '🏠 联动 · 全球与中国房产全景' : '🏠 Real Estate Panorama'}</strong>
            <span>${zh ? '核对海外购房印花税、持有税与租金回报' : 'Check property stamp duty, holding tax & yields'}</span>
          </a>
          <a href="#sec-studio-edu-compass" class="fhgt-cross-link">
            <strong>${zh ? '🎓 联动 · AI 升学罗盘' : '🎓 AI Edu Compass'}</strong>
            <span>${zh ? '子女海外留学陪读警惕家长 183 天税务居民触发' : 'Watch parental 183-day residency during study abroad'}</span>
          </a>
        </div>
      </div>
    `;
  }

  function renderDetailModal() {
    if (!gtState.detailCode) return '';
    const j = getJurisdiction(gtState.detailCode);
    if (!j) return '';
    const zh = isZh();
    const rm = gtState.data.regimeMeta?.[j.regime];

    return `<div class="fhgt-modal-backdrop" id="fhgt-modal-backdrop">
      <div class="fhgt-modal" role="dialog" aria-modal="true">
        <div class="fhgt-modal-head">
          <div>
            <span class="fhgt-badge" style="background:${rm?.color || '#64748B'};margin-bottom:6px;">${esc(zh ? j.regimeLabelZh : j.regimeLabelEn)}</span>
            <div class="fhgt-modal-title">${esc(zh ? j.zh : j.en)} <span style="font-size:13px;font-weight:500;color:var(--ink-secondary)">${esc(j.en)} · ${esc(j.code)}</span></div>
            <div style="font-size:12.5px;color:var(--ink-secondary);margin-top:3px;">${esc(zh ? j.taglineZh : j.taglineEn)}</div>
          </div>
          <button type="button" class="fhgt-btn sm" id="fhgt-modal-close">✕</button>
        </div>

        <div class="fhgt-detail-grid">
          <div class="fhgt-detail-box"><span>${zh ? '综合税负指数' : 'Burden Index'}</span><b>${j.burdenIndex} / 100</b></div>
          <div class="fhgt-detail-box"><span>${zh ? '个税最高档' : 'Top PIT'}</span><b>${fmtPct(j.pitTop)}</b></div>
          <div class="fhgt-detail-box"><span>${zh ? '股票资本利得' : 'Equity CGT'}</span><b>${fmtPct(j.cgtRate)}</b></div>
          <div class="fhgt-detail-box"><span>${zh ? '股息红利税' : 'Dividend'}</span><b>${fmtPct(j.dividendRate)}</b></div>
          <div class="fhgt-detail-box"><span>${zh ? '企业所得税' : 'CIT'}</span><b>${fmtPct(j.citRate)}</b></div>
          <div class="fhgt-detail-box"><span>${zh ? '股息预提 WHT' : 'WHT Div'}</span><b>${fmtPct(j.whtDividend)}</b></div>
          <div class="fhgt-detail-box"><span>${zh ? '遗产 / 赠与上限' : 'Estate / Gift'}</span><b>${fmtPct(j.estateTaxTop)} / ${fmtPct(j.giftTaxTop)}</b></div>
          <div class="fhgt-detail-box"><span>${zh ? 'CRS / 离境税' : 'CRS / Exit Tax'}</span><b>${j.crs ? '✓' : '×'} / ${j.exitTax ? (zh ? '有' : 'Yes') : (zh ? '无' : 'No')}</b></div>
        </div>

        <div class="fhgt-detail-list">
          <div><b>${zh ? '税务居民判定：' : 'Residency Rule: '}</b>${esc(zh ? j.residencyRuleZh : j.residencyRuleEn)}</div>
          <div><b>${zh ? '资本利得细节：' : 'CGT Notes: '}</b>${esc(j.cgtNoteZh)}</div>
          <div><b>${zh ? '股息与分红：' : 'Dividends: '}</b>${esc(j.dividendNoteZh)}</div>
          <div><b>${zh ? '房产与持有税：' : 'Property / Wealth: '}</b>${esc(j.propertyTaxNoteZh)}${j.wealthTax ? (zh ? '（另有年度净财富税）' : ' (Annual net wealth tax applies)') : ''}</div>
          <div><b>${zh ? '离境税政策：' : 'Exit Tax: '}</b>${esc(j.exitTaxNoteZh)}</div>
          <div><b>${zh ? '社保与附加说明：' : 'Social / Surcharges: '}</b>${esc(j.pitModel?.socialNoteZh || '—')}</div>
          <div><b>${zh ? '最适合画像：' : 'Best Suited For: '}</b>${(j.bestForZh || []).map((x) => `<span class="fhgt-badge soft" style="margin-right:4px">${esc(x)}</span>`).join('')}</div>
        </div>

        <div class="fhgt-alert-box" style="margin-bottom:14px;">
          <b>${zh ? '⚠ 最大隐形坑 / 常见误区：' : '⚠ Key Pitfall: '}</b>${esc(zh ? j.pitfallZh : j.pitfallEn)}
        </div>

        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;">
          <div style="font-size:11px;color:var(--ink-secondary);">
            ${zh ? '数据年度' : 'Tax Year'}: ${esc(j.taxYear)} · ${zh ? '参考来源' : 'Source'}: ${esc(j.source)}<br>${esc(j.notesZh)}
          </div>
          <div style="display:flex;gap:8px;">
            <button type="button" class="fhgt-btn sm" data-gt-add-cmp="${esc(j.code)}">${zh ? '＋ 加入多国对比' : '+ Compare'}</button>
            <button type="button" class="fhgt-btn sm primary" data-gt-send-calc="${esc(j.code)}">${zh ? '设为试算目标 →' : 'Try in Calc →'}</button>
          </div>
        </div>
      </div>
    </div>`;
  }

  function bindEvents(root) {
    // Tabs
    root.querySelectorAll('[data-gt-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        gtState.tab = btn.getAttribute('data-gt-tab');
        render();
      });
    });

    // Map metrics
    root.querySelectorAll('[data-gt-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        gtState.mapMetric = btn.getAttribute('data-gt-metric');
        render();
      });
    });

    // Region filters
    root.querySelectorAll('[data-gt-region]').forEach((btn) => {
      btn.addEventListener('click', () => {
        gtState.regionFilter = btn.getAttribute('data-gt-region');
        render();
      });
    });

    // Search input (preserve focus)
    const search = root.querySelector('#fhgt-search-input');
    if (search) {
      search.addEventListener('input', (e) => {
        const pos = e.target.selectionStart;
        gtState.searchQuery = e.target.value;
        render();
        const next = root.querySelector('#fhgt-search-input');
        if (next) {
          next.focus();
          try { next.setSelectionRange(pos, pos); } catch (_) {}
        }
      });
    }

    // Open detail modal
    root.querySelectorAll('[data-gt-open]').forEach((el) => {
      el.addEventListener('click', () => {
        gtState.detailCode = el.getAttribute('data-gt-open');
        render();
      });
    });

    // Map polygon/pin click & hover tooltip
    const tooltip = document.getElementById('fhgt-tooltip') || (() => {
      const div = document.createElement('div');
      div.id = 'fhgt-tooltip';
      div.className = 'fhgt-map-tooltip';
      document.body.appendChild(div);
      return div;
    })();

    root.querySelectorAll('[data-gt-code]').forEach((el) => {
      const code = el.getAttribute('data-gt-code');
      const j = getJurisdiction(code);
      if (!j) return;
      el.addEventListener('click', () => {
        tooltip.classList.remove('show');
        gtState.detailCode = code;
        render();
      });
      el.addEventListener('mousemove', (e) => {
        const zh = isZh();
        tooltip.innerHTML = `<strong>${esc(zh ? j.zh : j.en)} · ${esc(zh ? j.regimeLabelZh : j.regimeLabelEn)}</strong>
          <div>${zh ? '个税顶' : 'PIT'} ${fmtPct(j.pitTop)} · ${zh ? '利得' : 'CGT'} ${fmtPct(j.cgtRate)} · ${zh ? '股息' : 'Div'} ${fmtPct(j.dividendRate)}</div>
          <div>${zh ? '遗产' : 'Estate'} ${fmtPct(j.estateTaxTop)} · ${zh ? '离境税' : 'Exit'} ${j.exitTax ? (zh ? '有' : 'Yes') : (zh ? '无' : 'No')} · ${zh ? '综合指数' : 'Idx'} ${j.burdenIndex}</div>`;
        tooltip.classList.add('show');
        tooltip.style.left = Math.min(window.innerWidth - 270, e.clientX + 14) + 'px';
        tooltip.style.top = Math.min(window.innerHeight - 95, e.clientY + 14) + 'px';
      });
      el.addEventListener('mouseleave', () => tooltip.classList.remove('show'));
    });

    // Compare presets & selects
    root.querySelectorAll('[data-gt-preset]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const p = COMPARE_PRESETS.find((x) => x.id === btn.getAttribute('data-gt-preset'));
        if (p) {
          gtState.compareCodes = p.codes.slice();
          render();
        }
      });
    });

    root.querySelectorAll('[data-gt-cmp-slot]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const idx = Number(sel.getAttribute('data-gt-cmp-slot'));
        gtState.compareCodes[idx] = sel.value;
        render();
      });
    });

    // Calculator templates, currency, inputs, selects
    root.querySelectorAll('[data-gt-tpl]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tpl = gtState.data.templates.find((t) => t.id === btn.getAttribute('data-gt-tpl'));
        if (tpl) {
          gtState.calcTemplate = tpl.id;
          gtState.calcInputs = { salary: tpl.salary, dividend: tpl.dividend, cgt: tpl.cgt, rental: tpl.rental };
          render();
        }
      });
    });

    root.querySelectorAll('[data-gt-cur]').forEach((btn) => {
      btn.addEventListener('click', () => {
        gtState.calcCurrency = btn.getAttribute('data-gt-cur');
        render();
      });
    });

    const fx = gtState.data.meta.defaultUsdCny || 7.2;
    const toUsd = (raw) => (gtState.calcCurrency === 'CNY' ? Number(raw) / fx : Number(raw)) || 0;

    root.querySelectorAll('[data-gt-inp]').forEach((inp) => {
      inp.addEventListener('change', () => {
        const k = inp.getAttribute('data-gt-inp');
        gtState.calcInputs[k] = Math.max(0, toUsd(inp.value));
        gtState.calcTemplate = 'custom';
        render();
      });
    });

    root.querySelectorAll('[data-gt-rng]').forEach((rng) => {
      rng.addEventListener('change', () => {
        const k = rng.getAttribute('data-gt-rng');
        gtState.calcInputs[k] = Math.max(0, toUsd(rng.value));
        gtState.calcTemplate = 'custom';
        render();
      });
    });

    const calcBase = root.querySelector('#fhgt-calc-base');
    if (calcBase) {
      calcBase.addEventListener('change', () => {
        gtState.calcBase = calcBase.value;
        render();
      });
    }

    root.querySelectorAll('[data-gt-tgt-slot]').forEach((sel) => {
      sel.addEventListener('change', () => {
        const idx = Number(sel.getAttribute('data-gt-tgt-slot'));
        gtState.calcTargets[idx] = sel.value;
        render();
      });
    });

    // Risk topics expand/collapse
    root.querySelectorAll('[data-gt-topic]').forEach((head) => {
      head.addEventListener('click', () => {
        const id = head.getAttribute('data-gt-topic');
        gtState.openTopics[id] = !gtState.openTopics[id];
        render();
      });
    });

    // Quiz options
    root.querySelectorAll('[data-gt-q]').forEach((btn) => {
      btn.addEventListener('click', () => {
        gtState.quizAnswers[btn.getAttribute('data-gt-q')] = btn.getAttribute('data-gt-v');
        render();
      });
    });

    // Modal controls
    const closeBtn = root.querySelector('#fhgt-modal-close');
    const backdrop = root.querySelector('#fhgt-modal-backdrop');
    if (closeBtn) closeBtn.addEventListener('click', () => { gtState.detailCode = null; render(); });
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) { gtState.detailCode = null; render(); }
      });
    }

    root.querySelectorAll('[data-gt-add-cmp]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.getAttribute('data-gt-add-cmp');
        if (!gtState.compareCodes.includes(code)) {
          gtState.compareCodes = [...gtState.compareCodes.slice(0, 3), code];
        }
        gtState.detailCode = null;
        gtState.tab = 'compare';
        render();
      });
    });

    root.querySelectorAll('[data-gt-send-calc]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const code = btn.getAttribute('data-gt-send-calc');
        if (code !== gtState.calcBase && !gtState.calcTargets.includes(code)) {
          gtState.calcTargets = [code, ...gtState.calcTargets.slice(0, 2)];
        }
        gtState.detailCode = null;
        gtState.tab = 'calc';
        render();
      });
    });
  }

  function render() {
    const root = document.getElementById('global-tax-module-root');
    if (!root) return;
    const zh = isZh();

    if (gtState.loading && !gtState.data) {
      root.innerHTML = `<div class="fhgt-root"><div class="fhgt-loading">${zh ? '正在加载全球 37 国税制与跨境规划档案…' : 'Loading global tax dataset…'}</div></div>`;
      return;
    }

    if (gtState.loadError) {
      root.innerHTML = `<div class="fhgt-root"><div class="fhgt-alert-box">${zh ? '全球税负数据加载失败：' : 'Failed to load data: '}${esc(gtState.loadError)}</div></div>`;
      return;
    }

    if (!gtState.data) {
      root.innerHTML = `<div class="fhgt-root"><div class="fhgt-loading">${zh ? '初始化中…' : 'Initializing…'}</div></div>`;
      return;
    }

    const tabs = [
      { id: 'map',     zh: '🌍 全景地图与档案', en: '🌍 Map & Directory' },
      { id: 'compare', zh: '⚖️ 多国矩阵对比',   en: '⚖️ Compare' },
      { id: 'calc',    zh: '🧮 真实税负试算',   en: '🧮 Calculator' },
      { id: 'radar',   zh: '🚨 跨境新规雷达',   en: '🚨 Risk Radar' },
      { id: 'quiz',    zh: '🧭 财富规划体检',   en: '🧭 Self-Check' }
    ];

    let bodyHtml = '';
    if (gtState.tab === 'map') bodyHtml = renderMapTab();
    else if (gtState.tab === 'compare') bodyHtml = renderCompareTab();
    else if (gtState.tab === 'calc') bodyHtml = renderCalcTab();
    else if (gtState.tab === 'radar') bodyHtml = renderRadarTab();
    else if (gtState.tab === 'quiz') bodyHtml = renderQuizTab();

    root.innerHTML = `
      <div class="fhgt-root">
        <div class="fhgt-topbar">
          <div class="fhgt-tabs">
            ${tabs.map((t) => `<button type="button" class="fhgt-tab ${gtState.tab === t.id ? 'active' : ''}" data-gt-tab="${t.id}">${esc(zh ? t.zh : t.en)}</button>`).join('')}
          </div>
          <div class="fhgt-actions">
            <span class="fhgt-meta-pill">${esc(gtState.data.meta.taxYear)} · ${gtState.data.jurisdictions.length} ${zh ? '司法区' : 'Jurisdictions'}</span>
          </div>
        </div>
        ${bodyHtml}
        <div class="fhgt-disclaimer">
          <b>${zh ? '合规与免责声明：' : 'Disclaimer: '}</b>${esc(zh ? gtState.data.meta.disclaimerZh : gtState.data.meta.disclaimerEn)}
          <div style="margin-top:4px;opacity:0.85;">${zh ? '主要参考口径：' : 'Sources: '}${esc((gtState.data.meta.sources || []).join(' · '))}</div>
        </div>
        ${renderDetailModal()}
      </div>
    `;

    bindEvents(root);
  }

  async function init() {
    if (gtState.initialized) {
      render();
      return;
    }
    gtState.initialized = true;
    gtState.loading = true;
    render();
    try {
      const [taxRes, mapRes] = await Promise.all([
        fetch('/data/global-tax.json'),
        fetch('/data/world-map.json')
      ]);
      if (!taxRes.ok) throw new Error('HTTP ' + taxRes.status + ' loading global-tax.json');
      gtState.data = await taxRes.json();
      if (mapRes.ok) {
        gtState.worldMap = await mapRes.json();
      }
      gtState.loadError = null;
    } catch (err) {
      gtState.loadError = err?.message || String(err);
    } finally {
      gtState.loading = false;
      render();
    }
  }

  window.FinHubGlobalTax = {
    init,
    render,
    setTab: (tab) => { gtState.tab = tab; render(); },
    openCountry: (code) => { gtState.detailCode = code; render(); },
    computeTaxScenario,
    getState: () => gtState
  };
})();
