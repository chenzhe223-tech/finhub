/**
 * FinHub History & Time-Machine Frontend Module
 *
 * Connects to:
 *   GET  /api/history/dates
 *   GET  /api/history/snapshot?date=YYYY-MM-DD
 *   GET  /api/history/compare?from=YYYY-MM-DD&to=YYYY-MM-DD|live
 *   POST /api/history/capture
 *
 * Mounts cleanly into header.masthead without bloating index.html.
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FinHubHistory = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const ASSET_NAME_MAP = {
    gold: '现货黄金',
    silver: '现货白银',
    sh: '上证指数',
    sz: '深证成指',
    hsi: '恒生指数',
    spx: '标普 500',
    ixic: '纳斯达克',
    dji: '道琼斯',
    nvda: '英伟达 NVDA',
    avgo: '博通 AVGO',
    amd: 'AMD',
    tsm: '台积电 TSM',
    msft: '微软 MSFT',
    googl: '谷歌 GOOGL',
    aapl: '苹果 AAPL',
    meta: 'Meta',
    tsla: '特斯拉 TSLA',
    amzn: '亚马逊 AMZN',
    baba: '阿里 BABA',
    tcehy: '腾讯 0700',
    xiaomi: '小米 1810',
    smic: '中芯 0981',
    cambricon: '寒武纪',
    hygon: '海光信息',
    innolight: '中际旭创',
    fii: '工业富联'
  };

  const MARKET_KEY_TO_LOCAL = {
    gold: 'xau',
    silver: 'xag',
    sh: 'sh',
    sz: 'sz',
    hsi: 'hsi',
    spx: 'spx',
    ixic: 'ndx',
    dji: 'dji'
  };

  const state = {
    initialized: false,
    loadingDates: false,
    datesPromise: null,
    loadingSnap: false,
    mode: 'live', // 'live' | 'history'
    activeDate: '',
    today: '',
    previousDate: '',
    dates: [],
    activeSnapshot: null,
    liveBackup: null,
    compareData: null,
    compareFrom: '',
    compareTo: 'live'
  };

  function getBridge() {
    return typeof window !== 'undefined' ? window.__finhubBridge : null;
  }

  function isZh() {
    const b = getBridge();
    return !b || b.getLang() !== 'en';
  }

  function toast(msg) {
    const b = getBridge();
    if (b && typeof b.showToast === 'function') b.showToast(msg);
  }

  function deepClone(obj) {
    try {
      return JSON.parse(JSON.stringify(obj));
    } catch (e) {
      return null;
    }
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtPct(v) {
    if (v === null || v === undefined || !Number.isFinite(Number(v))) return '--';
    const n = Number(v);
    return `${n >= 0 ? '+' : ''}${n.toFixed(2)}%`;
  }

  function fmtNum(v, digits = 2) {
    if (v === null || v === undefined || !Number.isFinite(Number(v))) return '--';
    return Number(v).toLocaleString('en-US', {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits
    });
  }

  function assetLabel(id) {
    return ASSET_NAME_MAP[id] || String(id || '').toUpperCase();
  }

  function captureLiveBackup() {
    const b = getBridge();
    if (!b || state.liveBackup) return;
    const st = b.getState();
    state.liveBackup = {
      assets: deepClone(b.getAssets()),
      aiLeaders: deepClone(b.getAiLeaders()),
      fxMap: deepClone(b.getFxMap()),
      updatedAt: st.updatedAt,
      source: st.source,
      inclusiveRadarData: deepClone(st.inclusiveRadar?.data || null),
      magazines: deepClone({
        items: st.magazines?.items || [],
        updatedAt: st.magazines?.updatedAt || '',
        sourceStatus: st.magazines?.sourceStatus || {}
      }),
      cnDailyFlowData: deepClone(st.cnDailyFlow?.data || null),
      cnDailyFlowDate: st.cnDailyFlow?.selectedDate || ''
    };
  }

  function applySnapshotToPage(snap) {
    const b = getBridge();
    if (!b || !snap) return;
    const st = b.getState();
    const assets = b.getAssets();
    const aiLeaders = b.getAiLeaders();
    const fxMap = b.getFxMap();

    if (snap.market && (snap.market.assets || snap.market.fx)) {
      Object.entries(MARKET_KEY_TO_LOCAL).forEach(([rk, lk]) => {
        if (snap.market.assets?.[rk]?.price && assets[lk]) {
          assets[lk] = { ...assets[lk], ...snap.market.assets[rk] };
        }
      });
      if (Array.isArray(aiLeaders)) {
        aiLeaders.forEach((c) => {
          const item = snap.market.assets?.[c.id];
          if (item?.price) {
            c.price = item.price;
            c.prevClose = item.prevClose || c.prevClose;
            if (Array.isArray(item.series) && item.series.length) c.series = item.series;
          }
        });
      }
      if (fxMap && snap.market.fx) {
        Object.keys(fxMap).forEach((code) => {
          if (snap.market.fx?.[code]?.rate) {
            fxMap[code] = { ...fxMap[code], ...snap.market.fx[code] };
          }
        });
      }
    }

    if (snap.valuation && st.inclusiveRadar) {
      st.inclusiveRadar.data = snap.valuation;
      st.inclusiveRadar.loaded = true;
    }

    if (snap.magazines && Array.isArray(snap.magazines.items) && st.magazines) {
      st.magazines.items = snap.magazines.items;
      st.magazines.updatedAt = snap.magazines.updatedAt || snap.updatedAt || snap.date;
      st.magazines.sourceStatus = snap.magazines.sourceStatus || {};
      st.magazines.loaded = true;
    }

    if (snap.cnFlow && st.cnDailyFlow) {
      st.cnDailyFlow.data = snap.cnFlow;
      st.cnDailyFlow.loaded = true;
      st.cnDailyFlow.selectedDate = snap.cnFlow.tradeDate || snap.date;
    }

    st.updatedAt = `${snap.updatedAt || snap.date} · 历史快照`;
    st.source = `FinHub 历史归档 (${snap.date})`;

    b.renderAll();
    if (typeof b.renderCnDailyFlow === 'function') b.renderCnDailyFlow();
    if (typeof b.renderInclusiveRadar === 'function') b.renderInclusiveRadar();
    if (typeof b.renderMagazinesSection === 'function') b.renderMagazinesSection();
  }

  function restoreLiveFromBackup() {
    const b = getBridge();
    if (!b || !state.liveBackup) return;
    const st = b.getState();
    const assets = b.getAssets();
    const aiLeaders = b.getAiLeaders();
    const fxMap = b.getFxMap();
    const bk = state.liveBackup;

    if (bk.assets) {
      Object.keys(bk.assets).forEach((k) => { assets[k] = deepClone(bk.assets[k]); });
    }
    if (Array.isArray(bk.aiLeaders) && Array.isArray(aiLeaders)) {
      bk.aiLeaders.forEach((saved, idx) => {
        if (aiLeaders[idx]) Object.assign(aiLeaders[idx], deepClone(saved));
      });
    }
    if (bk.fxMap && fxMap) {
      Object.keys(bk.fxMap).forEach((code) => { fxMap[code] = deepClone(bk.fxMap[code]); });
    }

    st.updatedAt = bk.updatedAt;
    st.source = bk.source;
    if (st.inclusiveRadar) st.inclusiveRadar.data = deepClone(bk.inclusiveRadarData);
    if (st.magazines && bk.magazines) {
      st.magazines.items = deepClone(bk.magazines.items);
      st.magazines.updatedAt = bk.magazines.updatedAt;
      st.magazines.sourceStatus = deepClone(bk.magazines.sourceStatus);
    }
    if (st.cnDailyFlow) {
      st.cnDailyFlow.data = deepClone(bk.cnDailyFlowData);
      st.cnDailyFlow.selectedDate = bk.cnDailyFlowDate;
    }

    state.liveBackup = null;
    b.renderAll();
    if (typeof b.renderCnDailyFlow === 'function') b.renderCnDailyFlow();
    if (typeof b.renderInclusiveRadar === 'function') b.renderInclusiveRadar();
    if (typeof b.renderMagazinesSection === 'function') b.renderMagazinesSection();
  }

  async function fetchDates(autoSeedIfEmpty = true) {
    if (state.datesPromise) return state.datesPromise;
    state.loadingDates = true;
    renderBar();
    state.datesPromise = (async () => {
      try {
        const res = await fetch('/api/history/dates?limit=120', { cache: 'no-store' });
        if (res.ok) {
          const json = await res.json();
          if (json?.ok) {
            state.today = json.today || '';
            state.previousDate = json.previousDate || '';
            state.dates = Array.isArray(json.dates) ? json.dates : [];
            if (autoSeedIfEmpty && state.dates.length === 0) {
              state.datesPromise = null;
              await captureTodaySnapshot(true);
            }
          }
        }
      } catch (e) {
        // Offline or local static preview mode
      } finally {
        state.loadingDates = false;
        state.datesPromise = null;
        renderBar();
      }
      return state.dates;
    })();
    return state.datesPromise;
  }

  async function captureTodaySnapshot(silent = false) {
    try {
      const res = await fetch('/api/history/capture', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: '{}'
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.ok) {
          if (!silent) {
            toast(
              json.debounced
                ? `今日（${json.date}）快照已在 ${json.updatedAt} 归档完毕`
                : `已立即沉淀今日（${json.date}）全站快照（含 ${(json.modules || []).length} 个模块）`
            );
          }
          await fetchDates(false);
          return json;
        }
      }
    } catch (e) {
      if (!silent) toast('归档接口暂不可达，请稍后再试');
    }
    return null;
  }

  async function switchToDate(dateStr) {
    if (!dateStr || dateStr === 'live') {
      return backToLive();
    }
    if (state.loadingSnap) return;
    state.loadingSnap = true;
    renderBar();
    try {
      const res = await fetch(`/api/history/snapshot?date=${encodeURIComponent(dateStr)}`, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        toast(json?.error || `暂无 ${dateStr} 的历史归档快照`);
        return;
      }
      if (state.mode === 'live') {
        captureLiveBackup();
      }
      state.mode = 'history';
      state.activeDate = dateStr;
      state.activeSnapshot = json;
      applySnapshotToPage(json);
      toast(`已切换至 ${dateStr} 历史快照（共 ${(json.modules || []).length} 个模块）`);
    } catch (e) {
      toast('历史快照加载失败，请检查网络连接');
    } finally {
      state.loadingSnap = false;
      renderBar();
    }
  }

  function backToLive(refreshRemote = false) {
    if (state.mode === 'history') {
      state.mode = 'live';
      state.activeDate = '';
      state.activeSnapshot = null;
      restoreLiveFromBackup();
      toast('已退出历史回放，恢复实时行情');
      if (refreshRemote) {
        const b = getBridge();
        if (b && typeof b.syncAllData === 'function') b.syncAllData(false);
      }
    }
    renderBar();
  }

  async function openCompareModal(fromDate, toDate = 'live') {
    const targetFrom = fromDate || state.activeDate || state.previousDate || (state.dates[0]?.date || '');
    if (!targetFrom) {
      toast('尚无已沉淀的历史日期可供对比，请先点击「归档今日」或等待定时任务完成');
      return;
    }
    state.compareFrom = targetFrom;
    state.compareTo = toDate || 'live';
    ensureCompareModal();
    const modal = document.getElementById('fh-history-compare-modal');
    const body = document.getElementById('fh-history-compare-body');
    if (modal) modal.classList.add('open');
    if (body) body.innerHTML = '<div style="padding:32px;text-align:center;color:var(--ink-muted);">正在拉取跨日对比数据...</div>';

    try {
      const url = `/api/history/compare?from=${encodeURIComponent(state.compareFrom)}&to=${encodeURIComponent(state.compareTo)}`;
      const res = await fetch(url, { cache: 'no-store' });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        if (body) body.innerHTML = `<div style="padding:28px;text-align:center;color:var(--ink-muted);">${escapeHtml(json?.error || '暂无对比数据')}</div>`;
        return;
      }
      state.compareData = json;
      renderCompareBody();
    } catch (e) {
      if (body) body.innerHTML = '<div style="padding:28px;text-align:center;color:var(--ink-muted);">对比接口加载失败，请稍后重试</div>';
    }
  }

  function closeCompareModal() {
    const modal = document.getElementById('fh-history-compare-modal');
    if (modal) modal.classList.remove('open');
  }

  function renderCompareBody() {
    const body = document.getElementById('fh-history-compare-body');
    const d = state.compareData;
    if (!body || !d) return;

    const dateOptionsFrom = state.dates.map((item) =>
      `<option value="${escapeHtml(item.date)}" ${item.date === state.compareFrom ? 'selected' : ''}>${escapeHtml(item.date)}</option>`
    ).join('');
    const dateOptionsTo = `<option value="live" ${state.compareTo === 'live' ? 'selected' : ''}>当前实时 (Live)</option>` +
      state.dates.map((item) =>
        `<option value="${escapeHtml(item.date)}" ${item.date === state.compareTo ? 'selected' : ''}>${escapeHtml(item.date)}</option>`
      ).join('');

    const coreIds = ['gold', 'silver', 'sh', 'sz', 'hsi', 'spx', 'ixic', 'dji', 'nvda', 'aapl', 'tsla'];
    const coreRows = coreIds
      .filter((id) => d.assets && d.assets[id] && (d.assets[id].fromPrice !== null || d.assets[id].toPrice !== null))
      .map((id) => {
        const row = d.assets[id];
        const cls = row.deltaPct > 0 ? 'up' : (row.deltaPct < 0 ? 'down' : '');
        return `
          <tr>
            <td><strong>${escapeHtml(assetLabel(id))}</strong></td>
            <td class="num">${fmtNum(row.fromPrice)}</td>
            <td class="num">${fmtNum(row.toPrice)}</td>
            <td class="num"><span class="badge-pct ${cls}">${fmtPct(row.deltaPct)}</span></td>
          </tr>
        `;
      }).join('');

    const fxRows = Object.entries(d.fx || {}).slice(0, 6).map(([code, row]) => {
      const cls = row.delta > 0 ? 'up' : (row.delta < 0 ? 'down' : '');
      return `
        <tr>
          <td class="mono"><strong>${escapeHtml(code)}</strong></td>
          <td class="num">${fmtNum(row.fromRate, 4)}</td>
          <td class="num">${fmtNum(row.toRate, 4)}</td>
          <td class="num"><span class="badge-pct ${cls}">${row.deltaBps !== null ? `${row.deltaBps >= 0 ? '+' : ''}${row.deltaBps} bps` : '--'}</span></td>
        </tr>
      `;
    }).join('');

    const risers = (d.highlights?.topRisers || []).map((x) =>
      `<span class="fh-hist-chip up">${escapeHtml(assetLabel(x.id))} ${fmtPct(x.deltaPct)}</span>`
    ).join('');
    const fallers = (d.highlights?.topFallers || []).map((x) =>
      `<span class="fh-hist-chip down">${escapeHtml(assetLabel(x.id))} ${fmtPct(x.deltaPct)}</span>`
    ).join('');

    const valHtml = d.valuation
      ? `<div class="fh-hist-val-bar">
          <span>中债 10Y: <strong>${d.valuation.cn10yDeltaBps >= 0 ? '+' : ''}${d.valuation.cn10yDeltaBps} bps</strong></span>
          <span>美债 10Y: <strong>${d.valuation.us10yDeltaBps >= 0 ? '+' : ''}${d.valuation.us10yDeltaBps} bps</strong></span>
          <span>中国宽基温度: <strong>${d.valuation.avgCnTempDelta >= 0 ? '+' : ''}${d.valuation.avgCnTempDelta}°</strong></span>
          <span>美股宽基温度: <strong>${d.valuation.avgUsTempDelta >= 0 ? '+' : ''}${d.valuation.avgUsTempDelta}°</strong></span>
        </div>`
      : '';

    const newHeads = (d.highlights?.newHeadlines || []).map((h) =>
      `<li style="margin:4px 0;font-size:12.5px;"><span class="mono" style="color:var(--accent-gold-text);margin-right:6px;">[${escapeHtml(h.source || '资讯')}]</span>${escapeHtml(h.title)}</li>`
    ).join('');

    body.innerHTML = `
      <div class="fh-hist-cmp-controls">
        <label>基准日
          <select id="fh-cmp-from-sel">${dateOptionsFrom}</select>
        </label>
        <span style="color:var(--ink-muted);font-weight:700;">→</span>
        <label>对比日
          <select id="fh-cmp-to-sel">${dateOptionsTo}</select>
        </label>
        <button class="btn primary" id="fh-cmp-run-btn" style="padding:5px 12px;font-size:12px;">刷新对比</button>
      </div>
      ${valHtml}
      <div class="fh-hist-movers">
        <div><span class="fh-hist-lbl">区间领涨</span> ${risers || '<span style="color:var(--ink-muted)">暂无</span>'}</div>
        <div><span class="fh-hist-lbl">区间领跌</span> ${fallers || '<span style="color:var(--ink-muted)">暂无</span>'}</div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;margin-top:12px;">
        <div>
          <div style="font-weight:700;font-size:13px;margin-bottom:6px;">核心资产变化</div>
          <table class="data-table">
            <thead><tr><th>资产</th><th class="num">${escapeHtml(d.from.date)}</th><th class="num">${d.to.isLive ? '实时' : escapeHtml(d.to.date)}</th><th class="num">区间涨跌</th></tr></thead>
            <tbody>${coreRows || '<tr><td colspan="4" style="text-align:center;color:var(--ink-muted);">暂无可比资产</td></tr>'}</tbody>
          </table>
        </div>
        <div>
          <div style="font-weight:700;font-size:13px;margin-bottom:6px;">主要汇率变化</div>
          <table class="data-table">
            <thead><tr><th>币对</th><th class="num">${escapeHtml(d.from.date)}</th><th class="num">${d.to.isLive ? '实时' : escapeHtml(d.to.date)}</th><th class="num">变动</th></tr></thead>
            <tbody>${fxRows || '<tr><td colspan="4" style="text-align:center;color:var(--ink-muted);">暂无汇率数据</td></tr>'}</tbody>
          </table>
        </div>
      </div>
      ${newHeads ? `<div style="margin-top:14px;"><div style="font-weight:700;font-size:13px;margin-bottom:6px;">新增重点资讯（${d.highlights.newHeadlineCount} 条）</div><ul style="padding-left:18px;margin:0;">${newHeads}</ul></div>` : ''}
    `;

    const runBtn = document.getElementById('fh-cmp-run-btn');
    if (runBtn) {
      runBtn.onclick = () => {
        const f = document.getElementById('fh-cmp-from-sel')?.value;
        const t = document.getElementById('fh-cmp-to-sel')?.value;
        openCompareModal(f, t);
      };
    }
  }

  function ensureCompareModal() {
    if (document.getElementById('fh-history-compare-modal')) return;
    const wrap = document.createElement('div');
    wrap.id = 'fh-history-compare-modal';
    wrap.className = 'modal-backdrop';
    wrap.onclick = (e) => { if (e.target === wrap) closeCompareModal(); };
    wrap.innerHTML = `
      <div class="modal" style="max-width:860px;max-height:88vh;overflow-y:auto;">
        <div class="modal-head" style="display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid var(--border);">
          <strong class="serif" style="font-size:18px;">⚖️ 跨日行情与热点对比</strong>
          <button class="btn-mini" onclick="FinHubHistory.closeCompareModal()">✕ 关闭</button>
        </div>
        <div id="fh-history-compare-body" style="margin-top:12px;"></div>
      </div>
    `;
    document.body.appendChild(wrap);
  }

  function injectStyles() {
    if (document.getElementById('fh-history-style')) return;
    const style = document.createElement('style');
    style.id = 'fh-history-style';
    style.textContent = `
      .fh-tm-bar {
        margin-top: 12px;
        padding: 10px 14px;
        border: 1px solid var(--border, #d8d2c5);
        border-radius: 10px;
        background: var(--surface, rgba(255,255,255,0.75));
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        font-size: 12.5px;
      }
      .fh-tm-bar.is-history {
        border-color: #d97706;
        background: linear-gradient(90deg, rgba(245, 158, 11, 0.14), rgba(217, 119, 6, 0.06));
      }
      .fh-tm-left, .fh-tm-right {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 8px;
      }
      .fh-tm-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        padding: 3px 10px;
        border-radius: 999px;
        font-weight: 700;
        font-size: 12px;
        background: rgba(16, 185, 129, 0.12);
        color: #059669;
      }
      .fh-tm-bar.is-history .fh-tm-pill {
        background: rgba(217, 119, 6, 0.2);
        color: #b45309;
      }
      .fh-tm-select {
        padding: 4px 10px;
        border-radius: 6px;
        border: 1px solid var(--border, #ccc);
        background: var(--bg, #fff);
        color: var(--ink, #111);
        font-family: var(--font-mono, monospace);
        font-size: 12px;
        cursor: pointer;
      }
      .fh-tm-btn {
        padding: 4px 10px;
        border-radius: 6px;
        border: 1px solid var(--border, #ccc);
        background: transparent;
        color: var(--ink, #111);
        font-size: 12px;
        cursor: pointer;
        transition: all 0.15s;
      }
      .fh-tm-btn:hover {
        border-color: var(--accent-gold, #b45309);
        color: var(--accent-gold-text, #92400e);
      }
      .fh-tm-btn.active {
        background: var(--ink, #111);
        color: var(--bg, #fff);
        border-color: var(--ink, #111);
      }
      .fh-tm-btn.accent {
        border-color: #d97706;
        color: #b45309;
        font-weight: 600;
      }
      .fh-tm-meta {
        font-size: 11.5px;
        color: var(--ink-muted, #666);
      }
      .fh-hist-cmp-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
        padding-bottom: 10px;
        border-bottom: 1px dashed var(--border, #ddd);
      }
      .fh-hist-cmp-controls select {
        margin-left: 6px;
        padding: 4px 8px;
        border-radius: 6px;
        border: 1px solid var(--border, #ccc);
        background: var(--bg, #fff);
        color: var(--ink, #111);
        font-family: var(--font-mono, monospace);
      }
      .fh-hist-val-bar {
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
        margin-top: 10px;
        padding: 8px 12px;
        border-radius: 8px;
        background: var(--surface-alt, rgba(0,0,0,0.03));
        font-size: 12px;
      }
      .fh-hist-movers {
        display: flex;
        flex-direction: column;
        gap: 6px;
        margin-top: 10px;
        font-size: 12px;
      }
      .fh-hist-lbl {
        display: inline-block;
        min-width: 58px;
        font-weight: 700;
        color: var(--ink-muted, #666);
      }
      .fh-hist-chip {
        display: inline-block;
        padding: 2px 8px;
        margin: 2px 4px 2px 0;
        border-radius: 4px;
        font-family: var(--font-mono, monospace);
        font-size: 11.5px;
      }
      .fh-hist-chip.up { background: rgba(16,185,129,0.12); color: #059669; }
      .fh-hist-chip.down { background: rgba(239,68,68,0.12); color: #dc2626; }
    `;
    document.head.appendChild(style);
  }

  function ensureBarContainer() {
    let el = document.getElementById('fh-time-machine-bar');
    if (el) return el;
    const masthead = document.querySelector('header.masthead');
    if (!masthead) return null;
    el = document.createElement('div');
    el.id = 'fh-time-machine-bar';
    masthead.appendChild(el);
    return el;
  }

  function renderBar() {
    const bar = ensureBarContainer();
    if (!bar) return;
    const zh = isZh();
    const isHist = state.mode === 'history';
    bar.className = `fh-tm-bar ${isHist ? 'is-history' : ''}`;

    const snapCountHint = state.dates.length
      ? (zh ? `实时 (${state.dates.length}天快照)` : `Live (${state.dates.length}d)`)
      : (zh ? '实时行情' : 'Live Market');
    const options = [
      `<option value="live" ${!isHist ? 'selected' : ''}>${escapeHtml(snapCountHint)}</option>`
    ];
    state.dates.forEach((d) => {
      const s = d.summary || {};
      const hintParts = [];
      if (s.gold?.price) hintParts.push(`金$${Math.round(s.gold.price)}`);
      if (s.sh?.price) hintParts.push(`沪${Math.round(s.sh.price)}`);
      if (s.spx?.price) hintParts.push(`标普${Math.round(s.spx.price)}`);
      const hint = hintParts.length ? ` · ${hintParts.join(' / ')}` : '';
      options.push(
        `<option value="${escapeHtml(d.date)}" ${isHist && state.activeDate === d.date ? 'selected' : ''}>${escapeHtml(d.date)}${escapeHtml(hint)}</option>`
      );
    });

    const prevDate = state.previousDate;
    const dayBeforeDate = state.dates.find((x) => x.date < (prevDate || state.today))?.date || '';

    bar.innerHTML = `
      <div class="fh-tm-left">
        ${isHist ? `<span class="fh-tm-hist-tag">${zh ? `历史回放 · ${escapeHtml(state.activeDate)}` : `Replay · ${escapeHtml(state.activeDate)}`}</span>` : ''}
        <div class="fh-tm-seg" role="group" aria-label="${zh ? '行情时点切换' : 'Market snapshot switch'}">
          <button type="button" class="fh-tm-btn ${!isHist ? 'active' : ''}" data-fh-act="live">${zh ? '实时' : 'Live'}</button>
          ${prevDate ? `<button type="button" class="fh-tm-btn ${isHist && state.activeDate === prevDate ? 'active' : ''}" data-fh-act="date" data-date="${escapeHtml(prevDate)}">${zh ? `昨日 ${prevDate.slice(5)}` : prevDate.slice(5)}</button>` : ''}
          ${dayBeforeDate ? `<button type="button" class="fh-tm-btn ${isHist && state.activeDate === dayBeforeDate ? 'active' : ''}" data-fh-act="date" data-date="${escapeHtml(dayBeforeDate)}">${escapeHtml(dayBeforeDate.slice(5))}</button>` : ''}
        </div>
        <select class="fh-tm-select" id="fh-tm-date-select" title="${zh ? `切换历史日期（已沉淀 ${state.dates.length} 天快照）` : `Select snapshot date (${state.dates.length} archived)`}">${options.join('')}</select>
        ${state.loadingSnap ? `<span class="fh-tm-meta">${zh ? '加载中...' : 'Loading...'}</span>` : ''}
      </div>
      <div class="fh-tm-right">
        ${isHist
          ? `<button type="button" class="fh-tm-btn accent" data-fh-act="compare">${zh ? '与今日对比' : 'Compare'}</button>
             <button type="button" class="fh-tm-btn active" data-fh-act="live">${zh ? '返回实时' : 'Live'}</button>`
          : `${state.dates.length ? `<button type="button" class="fh-tm-btn" data-fh-act="compare">${zh ? '跨日对比' : 'Compare'}</button>` : ''}
             <button type="button" class="fh-tm-btn" data-fh-act="capture" title="${zh ? '立即保存今日历史快照' : 'Archive today snapshot'}">${zh ? '归档今日' : 'Archive'}</button>`
        }
      </div>
    `;

    const sel = bar.querySelector('#fh-tm-date-select');
    if (sel) {
      sel.onchange = () => switchToDate(sel.value);
    }
    bar.querySelectorAll('[data-fh-act]').forEach((btn) => {
      btn.onclick = () => {
        const act = btn.getAttribute('data-fh-act');
        if (act === 'live') backToLive(false);
        else if (act === 'date') switchToDate(btn.getAttribute('data-date'));
        else if (act === 'compare') openCompareModal(state.activeDate || state.previousDate || state.dates[0]?.date, 'live');
        else if (act === 'capture') captureTodaySnapshot(false);
      };
    });
  }

  function init() {
    if (state.initialized) return;
    state.initialized = true;
    injectStyles();
    renderBar();
    fetchDates(true);
  }

  return {
    init,
    fetchDates,
    switchToDate,
    backToLive,
    captureTodaySnapshot,
    openCompareModal,
    closeCompareModal,
    getState: () => ({
      mode: state.mode,
      activeDate: state.activeDate,
      today: state.today,
      previousDate: state.previousDate,
      datesCount: state.dates.length
    })
  };
});
