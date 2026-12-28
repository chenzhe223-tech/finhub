/* ==========================================================================
   FinHub Financial Cyber Upgrade Radar (A-Share Mainline + Global Bellwethers)
   Tabs: Overview & Dual-Market Spread | A-Share 4-Layer Supply Chain
         Global Bellwethers & Policy/OSINT | 4-Filter Screener & Playbook
   ========================================================================== */
(function () {
  'use strict';

  const state = {
    activeTab: 'overview',
    data: null,
    loading: false,
    error: null,
    evalInput: {
      name: '三未信安 (688489)',
      finRevPct: 45,
      hasHardwareOrSubMoat: true,
      contractLiabilityUp: true,
      hasBankPilot: true,
      recent3dGainPct: 2.1,
      turnoverPct: 2.4
    },
    evalResult: null,
    evaluating: false
  };

  function getLang() {
    try {
      if (window.__finhubBridge && typeof window.__finhubBridge.getLang === 'function') {
        return window.__finhubBridge.getLang() || 'zh';
      }
    } catch (_) {}
    return 'zh';
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function fmtPct(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return '--';
    return `${n > 0 ? '+' : ''}${n.toFixed(2)}%`;
  }

  function pctClass(v) {
    const n = Number(v);
    if (!Number.isFinite(n) || n === 0) return 'fhfs-flat';
    return n > 0 ? 'fhfs-up' : 'fhfs-down';
  }

  function localFallbackEval(inp) {
    const finRevPct = Number(inp.finRevPct || 0);
    const recent3d = Number(inp.recent3dGainPct || 0);
    const turnover = Number(inp.turnoverPct || 0);
    let score = 0;
    const checks = [];
    if (finRevPct >= 25) {
      score += 25;
      checks.push({ pass: true, zh: `金融营收占比 ${finRevPct.toFixed(1)}%（达标 ≥25%）`, en: `Finance rev ${finRevPct.toFixed(1)}% (Pass)` });
    } else {
      score += Math.round(Math.max(0, Math.min(24, finRevPct)) * 0.6);
      checks.push({ pass: false, zh: `金融营收占比仅 ${finRevPct.toFixed(1)}%（偏低，警惕泛概念）`, en: `Low finance rev ${finRevPct.toFixed(1)}%` });
    }
    if (inp.hasHardwareOrSubMoat) {
      score += 25;
      checks.push({ pass: true, zh: '具备芯片/HSM/牌照或高续费订阅壁垒', en: 'Verified hardware/subscription moat' });
    } else {
      checks.push({ pass: false, zh: '缺少硬壁垒，易陷入低价集成内卷', en: 'Weak moat' });
    }
    if (inp.contractLiabilityUp && inp.hasBankPilot) {
      score += 25;
      checks.push({ pass: true, zh: '合同负债改善 + 大行试点/中标已验证', en: 'Contract liabilities & pilot verified' });
    } else if (inp.contractLiabilityUp || inp.hasBankPilot) {
      score += 14;
      checks.push({ pass: false, zh: '仅满足单侧订单/财务指标，需待下季交叉确认', en: 'Partial order/financial proof' });
    } else {
      checks.push({ pass: false, zh: '尚无合同负债改善或大行试点实证', en: 'No order/financial proof yet' });
    }
    const isChasing = recent3d >= 10 || turnover >= 10;
    if (!isChasing && recent3d <= 6 && turnover <= 6) {
      score += 25;
      checks.push({ pass: true, zh: `近 3 日涨幅 ${recent3d.toFixed(1)}% / 换手 ${turnover.toFixed(1)}%，非脉冲追高区`, en: 'Calm entry tape' });
    } else if (!isChasing) {
      score += 14;
      checks.push({ pass: false, zh: `短线已有一定活跃度（3日 ${recent3d.toFixed(1)}%），宜回踩介入`, en: 'Wait for pullback' });
    } else {
      checks.push({ pass: false, zh: `短线脉冲过热（3日 ${recent3d.toFixed(1)}% / 换手 ${turnover.toFixed(1)}%），严禁追高`, en: 'Spike overheat — do not chase' });
    }
    score = Math.max(0, Math.min(100, score));
    let verdict;
    if (score >= 75 && !isChasing) {
      verdict = { level: 'safe', labelZh: '通过 4 滤网 · 可纳入卫星观察/分批配置', labelEn: 'Pass · Eligible for Satellite', capZh: '建议单票上限 ≤ 10%，配合核心 ETF 底仓执行。', capEn: 'Cap single stock ≤10% with core ETFs.' };
    } else if (isChasing) {
      verdict = { level: 'danger', labelZh: '情绪脉冲熔断 · 暂缓追高', labelEn: 'Spike Alert · Hold Off', capZh: '请等待 3–5 个交易日换手回落再观察。', capEn: 'Wait 3–5 sessions for turnover to cool.' };
    } else if (score >= 50) {
      verdict = { level: 'warn', labelZh: '部分达标 · 列入季度跟踪清单', labelEn: 'Watchlist Only', capZh: '待合同负债或大行集采中标兑现后再考虑切入。', capEn: 'Wait for contract liabilities or tenders.' };
    } else {
      verdict = { level: 'danger', labelZh: '高危伪概念 · 建议剔除', labelEn: 'Reject · Concept Trap', capZh: '金融纯度、壁垒与订单均未跑通，避免接盘。', capEn: 'Avoid weak concept plays.' };
    }
    return { name: inp.name, score, isChasing, checks, verdict };
  }

  async function fetchRadar(force = false) {
    state.loading = true;
    state.error = null;
    render();
    try {
      const res = await fetch(`/api/finsec-radar${force ? '?force=1' : ''}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (!json || !json.supplyChainLayers) throw new Error('Malformed radar payload');
      state.data = json;
      if (!state.evalResult) state.evalResult = localFallbackEval(state.evalInput);
    } catch (err) {
      try {
        const fb = await fetch('/data/finsec-radar.json');
        if (fb.ok) {
          const base = await fb.json();
          state.data = buildClientFallbackPayload(base);
          if (!state.evalResult) state.evalResult = localFallbackEval(state.evalInput);
        } else {
          state.error = String(err?.message || err);
        }
      } catch (_) {
        state.error = String(err?.message || err);
      }
    } finally {
      state.loading = false;
      render();
    }
  }

  function buildClientFallbackPayload(base) {
    const cnEtfs = (base.cnEtfs || []).map((e) => ({ ...e, ...e.fallback, live: false }));
    const supplyChainLayers = (base.supplyChainLayers || []).map((l) => {
      const stocks = (l.stocks || []).map((s) => ({ ...s, ...s.fallback, live: false }));
      const avgPct = stocks.length ? stocks.reduce((a, b) => a + b.pct, 0) / stocks.length : 0;
      const avgTurnover = stocks.length ? stocks.reduce((a, b) => a + (b.turnover || 0), 0) / stocks.length : 0;
      const leader = [...stocks].sort((a, b) => b.pct - a.pct)[0] || null;
      return { ...l, stocks, stats: { avgPct: Number(avgPct.toFixed(2)), avgTurnover: Number(avgTurnover.toFixed(2)), leader } };
    });
    const globalBellwethers = (base.globalBellwethers || []).map((g) => ({ ...g, ...g.fallback, fiveDayPct: g.fallback.pct, live: false }));
    return {
      ok: true,
      fetchedAt: base.meta?.updatedAt || '2026-12-28',
      provenance: { cnMarket: 'baseline', cnLiveCount: 0, globalMarket: 'baseline', globalLiveCount: 0, osint: 'baseline' },
      meta: base.meta,
      triggerCase: base.triggerCase,
      kpis: base.kpis,
      metrics: {
        cnPulseTemp: 44,
        cnPulseZone: {
          code: 'COOL_ACCUMULATE',
          level: 'safe',
          labelZh: '低温潜伏 · 左侧定投窗',
          labelEn: 'Cool Base · Accumulation Window',
          actionZh: '当前为静态基准视图，点击「刷新实时」拉取 A 股与美股最新行情。',
          actionEn: 'Baseline snapshot loaded; click Refresh Live for live quotes.'
        },
        cnStockAvgPct: 0.78,
        cnEtfAvgPct: 0.61,
        cnStockAvgTurnover: 2.45,
        cnStockAvgAmp: 3.2,
        csi300Pct: 0.2,
        cnExcessPct: 0.58,
        globalMomentum: 58,
        globalEtfAvgPct: 0.84,
        globalStockAvgPct: 1.08,
        ixicPct: 0.4,
        globalExcessPct: 0.44,
        crossSpread: 0.23,
        resonance: {
          code: 'DUAL_RESONANCE',
          labelZh: '中美共振走强 · 景气验证',
          labelEn: 'US-China Dual Resonance',
          noteZh: '全球网安预算主线与国内金融信创/密改同步活跃，重点跟踪量能持续性与季报验证。',
          noteEn: 'Global cyber CapEx and domestic Xinchuang/PQC advance together.'
        }
      },
      cnEtfs,
      supplyChainLayers,
      globalBellwethers,
      policyTimeline: base.policyTimeline,
      osintFeed: base.fallbackOsint || [],
      screeningRules: base.screeningRules,
      allocationPlaybook: base.allocationPlaybook
    };
  }

  async function runEvaluate() {
    state.evaluating = true;
    render();
    try {
      const res = await fetch('/api/finsec-radar/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(state.evalInput)
      });
      if (res.ok) {
        const json = await res.json();
        if (json?.ok && json.result) {
          state.evalResult = json.result;
        } else {
          state.evalResult = localFallbackEval(state.evalInput);
        }
      } else {
        state.evalResult = localFallbackEval(state.evalInput);
      }
    } catch (_) {
      state.evalResult = localFallbackEval(state.evalInput);
    } finally {
      state.evaluating = false;
      render();
    }
  }

  function loadStockToScreener(code) {
    if (!state.data) return;
    let found = null;
    for (const layer of state.data.supplyChainLayers || []) {
      for (const st of layer.stocks || []) {
        if (st.code === code) {
          found = { st, layerId: layer.id };
          break;
        }
      }
      if (found) break;
    }
    if (!found) return;
    const { st, layerId } = found;
    state.evalInput = {
      name: `${st.name} (${st.code})`,
      finRevPct: layerId === 'midstream_fin_xinchuang' ? 85 : (layerId === 'upstream_crypto_hw' ? 45 : 35),
      hasHardwareOrSubMoat: layerId !== 'midstream_fin_xinchuang' || st.code === '688692' || st.code === '600570',
      contractLiabilityUp: true,
      hasBankPilot: true,
      recent3dGainPct: Number((Number(st.pct || 0) * 1.8).toFixed(1)),
      turnoverPct: Number((st.turnover ?? 2.5).toFixed(1))
    };
    state.activeTab = 'screener';
    runEvaluate();
  }

  function renderOverview(d, isZh) {
    const m = d.metrics;
    const tc = d.triggerCase;
    const cat = d.liveCatalyst || {
      tier: 'fresh_event',
      badgeZh: `标杆案例 · ${tc.date}`,
      badgeEn: `Catalyst Case · ${tc.date}`,
      titleZh: tc.titleZh,
      titleEn: tc.titleEn,
      summaryZh: tc.summaryZh,
      summaryEn: tc.summaryEn
    };
    const bm = d.historicalBenchmark;
    const takeaways = isZh ? (tc?.takeawaysZh || []) : (tc?.takeawaysEn || []);
    return `
      <div class="fhfs-banner">
        <div class="fhfs-banner-head">
          <div class="fhfs-banner-title">⚡ ${esc(isZh ? cat.titleZh : cat.titleEn)}</div>
          <span class="fhfs-pill ${cat.tier === 'market_signal' ? 'warn' : 'danger'}">${esc(isZh ? cat.badgeZh : cat.badgeEn)}</span>
        </div>
        <div class="fhfs-banner-text">${esc(isZh ? cat.summaryZh : cat.summaryEn)}</div>
        ${bm && cat.tier === 'market_signal' ? `
          <div style="font-size:11.3px;color:var(--ink-secondary);padding-top:4px;border-top:1px dashed var(--border-hairline);">
            📌 <strong>${esc(isZh ? bm.badgeZh : bm.badgeEn)}：</strong>${esc(isZh ? bm.titleZh : bm.titleEn)}
          </div>
        ` : ''}
        <div class="fhfs-takeaways">
          ${takeaways.map((t, idx) => `<div class="fhfs-takeaway-item"><strong>0${idx + 1}.</strong> ${esc(t)}</div>`).join('')}
        </div>
      </div>

      <div class="fhfs-kpi-grid">
        ${(d.kpis || []).map((k) => `
          <div class="fhfs-kpi-card">
            <div class="fhfs-kpi-val">${esc(k.value)}</div>
            <div class="fhfs-kpi-label">${esc(isZh ? k.labelZh : k.labelEn)}</div>
            <div class="fhfs-kpi-note">${esc(isZh ? k.noteZh : k.noteEn)}</div>
          </div>
        `).join('')}
      </div>

      <div class="fhfs-dual-grid">
        <div class="fhfs-panel">
          <div class="fhfs-panel-head">
            <div class="fhfs-panel-title">🇨🇳 ${isZh ? 'A 股金融安全情绪温度（防脉冲追高）' : 'A-Share FinSec Pulse Temperature'}</div>
            <span class="fhfs-pill ${esc(m.cnPulseZone.level)}">${esc(isZh ? m.cnPulseZone.labelZh : m.cnPulseZone.labelEn)}</span>
          </div>
          <div class="fhfs-gauge-row">
            <div class="fhfs-gauge-num">${m.cnPulseTemp}<span style="font-size:13px;font-weight:600;margin-left:3px;">/ 100</span></div>
            <span style="font-size:12px;color:var(--ink-secondary);">${isZh ? '≥72 脉冲过热 · <48 潜伏舒适区' : '≥72 Spike Warn · <48 Cool Base'}</span>
          </div>
          <div class="fhfs-bar-track">
            <div class="fhfs-bar-fill ${esc(m.cnPulseZone.level)}" style="width:${Math.max(4, Math.min(100, m.cnPulseTemp))}%;"></div>
          </div>
          <div class="fhfs-mini-stats">
            <div class="fhfs-mini-stat">
              <div class="fhfs-mini-k">${isZh ? '链条均涨 / 超额沪深300' : 'Chain Avg / vs CSI300'}</div>
              <div class="fhfs-mini-v ${pctClass(m.cnStockAvgPct)}">${fmtPct(m.cnStockAvgPct)} <span style="font-size:11px;font-weight:600;">(${fmtPct(m.cnExcessPct)})</span></div>
            </div>
            <div class="fhfs-mini-stat">
              <div class="fhfs-mini-k">${isZh ? '平均换手率' : 'Avg Turnover'}</div>
              <div class="fhfs-mini-v">${Number(m.cnStockAvgTurnover).toFixed(2)}%</div>
            </div>
            <div class="fhfs-mini-stat">
              <div class="fhfs-mini-k">${isZh ? '平均振幅' : 'Avg Amplitude'}</div>
              <div class="fhfs-mini-v">${Number(m.cnStockAvgAmp).toFixed(2)}%</div>
            </div>
          </div>
          <div class="fhfs-note-box">${esc(isZh ? m.cnPulseZone.actionZh : m.cnPulseZone.actionEn)}</div>
        </div>

        <div class="fhfs-panel">
          <div class="fhfs-panel-head">
            <div class="fhfs-panel-title">🌐 ${isZh ? '全球网安先行风向标 & 跨市场温差' : 'Global Cyber Bellwether & Spread'}</div>
            <span class="fhfs-pill ${m.resonance.code === 'CN_OVERHEAT' ? 'danger' : (m.resonance.code === 'GLOBAL_LEAD' ? 'safe' : 'warn')}">${esc(isZh ? m.resonance.labelZh : m.resonance.labelEn)}</span>
          </div>
          <div class="fhfs-gauge-row">
            <div class="fhfs-gauge-num">${m.globalMomentum}<span style="font-size:13px;font-weight:600;margin-left:3px;">/ 100</span></div>
            <span style="font-size:12px;color:var(--ink-secondary);">${isZh ? '海外ETF - A股ETF 温差：' : 'Global - CN ETF Spread: '}<strong class="${pctClass(m.crossSpread)}">${fmtPct(m.crossSpread)}</strong></span>
          </div>
          <div class="fhfs-bar-track">
            <div class="fhfs-bar-fill ${m.globalMomentum >= 60 ? 'safe' : 'warn'}" style="width:${Math.max(4, Math.min(100, m.globalMomentum))}%;"></div>
          </div>
          <div class="fhfs-mini-stats">
            <div class="fhfs-mini-stat">
              <div class="fhfs-mini-k">${isZh ? '美股网安 ETF 均涨' : 'US Cyber ETFs Avg'}</div>
              <div class="fhfs-mini-v ${pctClass(m.globalEtfAvgPct)}">${fmtPct(m.globalEtfAvgPct)}</div>
            </div>
            <div class="fhfs-mini-stat">
              <div class="fhfs-mini-k">${isZh ? '海外平台龙头均涨' : 'Global Leaders Avg'}</div>
              <div class="fhfs-mini-v ${pctClass(m.globalStockAvgPct)}">${fmtPct(m.globalStockAvgPct)}</div>
            </div>
            <div class="fhfs-mini-stat">
              <div class="fhfs-mini-k">${isZh ? 'A 股主题 ETF 均涨' : 'A-Share ETFs Avg'}</div>
              <div class="fhfs-mini-v ${pctClass(m.cnEtfAvgPct)}">${fmtPct(m.cnEtfAvgPct)}</div>
            </div>
          </div>
          <div class="fhfs-note-box">${esc(isZh ? m.resonance.noteZh : m.resonance.noteEn)}</div>
        </div>
      </div>

      <div class="fhfs-panel">
        <div class="fhfs-panel-head">
          <div class="fhfs-panel-title">🛡 ${isZh ? 'A 股普通人核心底仓工具（主题 ETF 实时跟踪）' : 'A-Share Core Anchor ETFs'}</div>
          <span style="font-size:11.5px;color:var(--ink-secondary);">${isZh ? '避免单票踩雷，低温区定投、脉冲区降波' : 'Avoid single-stock risk; DCA in cool zones'}</span>
        </div>
        <div class="fhfs-etf-grid">
          ${(d.cnEtfs || []).map((e) => `
            <div class="fhfs-etf-card">
              <div class="fhfs-etf-top">
                <span class="fhfs-etf-name">${esc(isZh ? e.name : e.nameEn)}</span>
                <span class="fhfs-etf-code">${esc(e.code)}</span>
              </div>
              <div class="fhfs-etf-price-row">
                <span class="fhfs-etf-price">¥${Number(e.price).toFixed(3)}</span>
                <span class="fhfs-etf-pct ${pctClass(e.pct)}">${fmtPct(e.pct)}</span>
              </div>
              <div style="font-size:11px;color:var(--ink-secondary);">${isZh ? '换手' : 'Turn'} ${e.turnover !== null ? Number(e.turnover).toFixed(2) + '%' : '--'} · ${isZh ? '振幅' : 'Amp'} ${e.amp !== null ? Number(e.amp).toFixed(2) + '%' : '--'}</div>
              <div style="font-size:11.2px;line-height:1.45;color:var(--ink-secondary);">${esc(isZh ? e.roleZh : e.roleEn)}</div>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  function renderSupplyChain(d, isZh) {
    return `
      <div class="fhfs-supply-actionbar">
        <div style="font-size:12.2px;line-height:1.5;max-width:680px;">
          <strong>${isZh ? '供应链认知纠偏：' : 'Supply Chain Correction: '}</strong>
          ${isZh
            ? '金融安全大升级不会拉动铜/硅料等大宗原材料价格，真正的“上游数字原材料”是 <strong>L1 密码芯片与抗量子硬件加速（HSM）</strong>、<strong>L2 AI 反欺诈与身份/CBOM 底座</strong> 及 <strong>L3 金融核心信创与国产数据库</strong>。'
            : 'Banking security upgrades do not lift bulk commodities. Real upstream bottlenecks sit in L1 Crypto Silicon/HSM, L2 AI Anti-Fraud/Identity & CBOM, and L3 Core Banking Xinchuang.'}
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn" data-fhfs-poster="social_34">🖼 ${isZh ? '3:4 四页小绿书套图' : '3:4 4-Slide Pack'}</button>
          <button class="btn primary" data-fhfs-poster="single_long">📜 ${isZh ? '一图读懂四层供应链' : 'Single Long Poster'}</button>
        </div>
      </div>
      ${(d.supplyChainLayers || []).map((layer) => `
        <div class="fhfs-layer-card">
          <div class="fhfs-layer-top">
            <div>
              <div class="fhfs-layer-code">${esc(isZh ? layer.tierCode : layer.tierCodeEn)} · ${esc(isZh ? layer.windowZh : layer.windowEn)}</div>
              <div class="fhfs-layer-title">${esc(isZh ? layer.nameZh : layer.nameEn)}</div>
            </div>
            <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
              <span class="fhfs-pill">${esc(isZh ? layer.priority : layer.priorityEn)}</span>
              <span class="fhfs-pill ${layer.stats.avgPct >= 0 ? 'safe' : 'danger'}">${isZh ? '层均' : 'Avg'} ${fmtPct(layer.stats.avgPct)}</span>
              <span class="fhfs-pill">${isZh ? '均换手' : 'Turn'} ${Number(layer.stats.avgTurnover).toFixed(2)}%</span>
            </div>
          </div>
          <div class="fhfs-layer-thesis">${esc(isZh ? layer.thesisZh : layer.thesisEn)}</div>
          <div style="font-size:11.2px;color:var(--ink-secondary);">
            🌐 ${isZh ? '海外对标风向标：' : 'Global Benchmarks: '}<strong>${esc((layer.globalBenchmarks || []).join(' / '))}</strong>
          </div>
          <div class="fhfs-table-wrap">
            <table class="fhfs-table">
              <thead>
                <tr>
                  <th>${isZh ? '标的 / 代码' : 'Ticker'}</th>
                  <th>${isZh ? '卡位角色与催化' : 'Role & Catalyst'}</th>
                  <th>${isZh ? '金融纯度' : 'Fin Exposure'}</th>
                  <th>${isZh ? '最新价' : 'Price'}</th>
                  <th>${isZh ? '涨跌幅' : 'Chg%'}</th>
                  <th>${isZh ? '换手率' : 'Turn%'}</th>
                  <th>${isZh ? '操作' : 'Action'}</th>
                </tr>
              </thead>
              <tbody>
                ${(layer.stocks || []).map((st) => `
                  <tr>
                    <td>
                      <strong>${esc(isZh ? st.name : st.nameEn)}</strong>
                      <div style="font-size:11px;color:var(--ink-secondary);font-family:var(--font-mono,monospace);">${esc(st.code)}</div>
                    </td>
                    <td>
                      <div>${esc(isZh ? st.roleZh : st.roleEn)}</div>
                      <div style="font-size:11px;color:var(--ink-secondary);margin-top:2px;">${esc(st.catalystZh)}</div>
                    </td>
                    <td style="font-size:11.5px;">${esc(st.finExposure)}</td>
                    <td style="font-weight:700;">¥${Number(st.price).toFixed(2)}</td>
                    <td class="${pctClass(st.pct)}" style="font-weight:700;">${fmtPct(st.pct)}</td>
                    <td>${st.turnover !== null ? Number(st.turnover).toFixed(2) + '%' : '--'}</td>
                    <td>
                      <button class="fhfs-btn-xs" data-fhfs-screen="${esc(st.code)}">${isZh ? '送入排雷 →' : 'Screen →'}</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `).join('')}
    `;
  }

  function renderGlobalPolicy(d, isZh) {
    return `
      <div class="fhfs-panel">
        <div class="fhfs-panel-head">
          <div class="fhfs-panel-title">🌎 ${isZh ? '全球网安 ETF 与平台龙头风向标（领先 A 股 1–2 季）' : 'Global Cybersecurity ETFs & Platform Leaders'}</div>
          <span class="fhfs-pill ${d.provenance.globalMarket === 'live' ? 'live' : ''}">${d.provenance.globalMarket === 'live' ? (isZh ? 'Yahoo 实时行情' : 'Yahoo Live') : (isZh ? '基准快照' : 'Baseline')}</span>
        </div>
        <div class="fhfs-table-wrap">
          <table class="fhfs-table">
            <thead>
              <tr>
                <th>${isZh ? '代码 / 名称' : 'Symbol'}</th>
                <th>${isZh ? '类型' : 'Type'}</th>
                <th>${isZh ? '最新价 (USD)' : 'Price'}</th>
                <th>${isZh ? '日涨跌' : '1D%'}</th>
                <th>${isZh ? '近 5 日' : '5D%'}</th>
                <th>${isZh ? '全球景气观察要点' : 'Key Leading Indicator'}</th>
              </tr>
            </thead>
            <tbody>
              ${(d.globalBellwethers || []).map((g) => `
                <tr>
                  <td>
                    <strong>${esc(g.ticker)}</strong>
                    <div style="font-size:11px;color:var(--ink-secondary);">${esc(isZh ? g.name : g.nameEn)}</div>
                  </td>
                  <td><span class="fhfs-pill">${esc(g.type)}</span></td>
                  <td style="font-weight:700;">$${Number(g.price).toFixed(2)}</td>
                  <td class="${pctClass(g.pct)}" style="font-weight:700;">${fmtPct(g.pct)}</td>
                  <td class="${pctClass(g.fiveDayPct)}" style="font-weight:600;">${fmtPct(g.fiveDayPct)}</td>
                  <td style="font-size:11.8px;color:var(--ink-secondary);">${esc(isZh ? g.pillarZh : g.pillarEn)}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>

      <div class="fhfs-dual-grid">
        <div class="fhfs-panel">
          <div class="fhfs-panel-head">
            <div class="fhfs-panel-title">📅 ${isZh ? '2025–2030 中外政策与 PQC/信创硬节点' : '2025–2030 Policy & PQC Timeline'}</div>
          </div>
          <div class="fhfs-timeline">
            ${(d.policyTimeline || []).map((tl) => `
              <div class="fhfs-tl-item">
                <div>
                  <div class="fhfs-tl-period">${esc(tl.period)}</div>
                  <span class="fhfs-pill ${tl.status === 'catalyst' ? 'danger' : (tl.status === 'active' ? 'warn' : '')}" style="margin-top:4px;">${esc(tl.regionLabelZh)}</span>
                </div>
                <div>
                  <div style="font-size:12.8px;font-weight:700;">${esc(isZh ? tl.titleZh : tl.titleEn)}</div>
                  <div style="font-size:11.8px;line-height:1.5;color:var(--ink-secondary);margin-top:3px;">${esc(isZh ? tl.impactZh : tl.impactEn)}</div>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="fhfs-panel">
          <div class="fhfs-panel-head">
            <div class="fhfs-panel-title">📡 ${isZh ? '全球金融网安事件与监管动态（OSINT）' : 'Global Financial Cyber OSINT Feed'}</div>
            <span class="fhfs-pill ${d.provenance.osint === 'live' ? 'live' : ''}">${d.provenance.osint === 'live' ? 'GDELT Live' : 'Curated'}</span>
          </div>
          <div class="fhfs-osint-list">
            ${(d.osintFeed || []).map((item) => `
              <div class="fhfs-osint-item">
                <div class="fhfs-osint-top">
                  <span class="fhfs-pill">${esc(item.tag)}</span>
                  <span>${esc(item.date)}</span>
                  <span>· ${esc(item.source)}</span>
                </div>
                ${item.url
                  ? `<a class="fhfs-osint-title" href="${esc(item.url)}" target="_blank" rel="noopener noreferrer">${esc(item.title)}</a>`
                  : `<div class="fhfs-osint-title">${esc(item.title)}</div>`}
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;
  }

  function renderScreener(d, isZh) {
    const inp = state.evalInput;
    const res = state.evalResult || localFallbackEval(inp);
    return `
      <div class="fhfs-dual-grid">
        <div class="fhfs-panel">
          <div class="fhfs-panel-head">
            <div class="fhfs-panel-title">🔍 ${isZh ? 'A 股金融安全标的「4 滤网」排雷打分器' : 'A-Share 4-Filter Anti-Trap Screener'}</div>
            <span style="font-size:11.5px;color:var(--ink-secondary);">${isZh ? '≥75 分且非脉冲才考虑卫星仓' : '≥75 & non-spike for satellite'}</span>
          </div>
          <div class="fhfs-form-grid">
            <div class="fhfs-field">
              <label>${isZh ? '标的简称 / 代码' : 'Candidate Name'}</label>
              <input class="fhfs-input" id="fhfs-inp-name" type="text" value="${esc(inp.name)}" />
            </div>
            <div class="fhfs-field">
              <label>${isZh ? '金融行业营收占比 (%)' : 'Finance Rev Share (%)'}</label>
              <input class="fhfs-input" id="fhfs-inp-finrev" type="number" min="0" max="100" step="1" value="${esc(inp.finRevPct)}" />
            </div>
            <div class="fhfs-field">
              <label>${isZh ? '近 3 日累计涨幅 (%)' : '3-Day Gain (%)'}</label>
              <input class="fhfs-input" id="fhfs-inp-gain3d" type="number" min="-30" max="60" step="0.5" value="${esc(inp.recent3dGainPct)}" />
            </div>
            <div class="fhfs-field">
              <label>${isZh ? '当前日换手率 (%)' : 'Daily Turnover (%)'}</label>
              <input class="fhfs-input" id="fhfs-inp-turn" type="number" min="0" max="50" step="0.2" value="${esc(inp.turnoverPct)}" />
            </div>
          </div>
          <div class="fhfs-check-row">
            <label class="fhfs-check-item">
              <input type="checkbox" id="fhfs-chk-moat" ${inp.hasHardwareOrSubMoat ? 'checked' : ''} />
              <span>${isZh ? '具备芯片/HSM/订阅硬壁垒' : 'Hardware/Sub Moat'}</span>
            </label>
            <label class="fhfs-check-item">
              <input type="checkbox" id="fhfs-chk-cl" ${inp.contractLiabilityUp ? 'checked' : ''} />
              <span>${isZh ? '合同负债(预收款)改善' : 'Contract Liab Up'}</span>
            </label>
            <label class="fhfs-check-item">
              <input type="checkbox" id="fhfs-chk-pilot" ${inp.hasBankPilot ? 'checked' : ''} />
              <span>${isZh ? '大行试点/中标已验证' : 'Bank Pilot Verified'}</span>
            </label>
          </div>
          <div>
            <button class="btn primary" id="fhfs-run-eval" ${state.evaluating ? 'disabled' : ''}>
              ${state.evaluating ? (isZh ? '测算中...' : 'Evaluating...') : (isZh ? '⚡ 执行 4 滤网体检' : '⚡ Run 4-Filter Check')}
            </button>
          </div>
        </div>

        <div class="fhfs-panel">
          <div class="fhfs-panel-head">
            <div class="fhfs-panel-title">📋 ${isZh ? '体检结论：' : 'Verdict: '}${esc(res.name)}</div>
            <span class="fhfs-pill ${esc(res.verdict.level)}">${esc(isZh ? res.verdict.labelZh : res.verdict.labelEn)}</span>
          </div>
          <div class="fhfs-gauge-row">
            <div class="fhfs-gauge-num">${res.score}<span style="font-size:13px;font-weight:600;margin-left:3px;">/ 100</span></div>
            <span style="font-size:12px;color:var(--ink-secondary);">${res.isChasing ? (isZh ? '⚠️ 触发脉冲防追高熔断' : '⚠️ Spike Breaker Triggered') : (isZh ? '✓ 未触发追高熔断' : '✓ Tape Calm')}</span>
          </div>
          <div class="fhfs-bar-track">
            <div class="fhfs-bar-fill ${esc(res.verdict.level)}" style="width:${Math.max(4, Math.min(100, res.score))}%;"></div>
          </div>
          <div class="fhfs-eval-box">
            ${(res.checks || []).map((c) => `
              <div style="font-size:12px;line-height:1.5;color:${c.pass ? 'var(--ink-primary)' : '#B91C1C'};">
                ${c.pass ? '✅' : '⚠️'} ${esc(isZh ? c.zh : c.en)}
              </div>
            `).join('')}
            <div style="font-size:12px;font-weight:700;padding-top:6px;border-top:1px solid var(--border-hairline);">
              ${esc(isZh ? res.verdict.capZh : res.verdict.capEn)}
            </div>
          </div>
        </div>
      </div>

      <div class="fhfs-playbook-grid">
        ${(d.allocationPlaybook || []).map((p) => `
          <div class="fhfs-playbook-card">
            <div style="font-size:13.5px;font-weight:800;">${esc(isZh ? p.bucketZh : p.bucketEn)}</div>
            <div style="font-size:12px;font-weight:600;color:var(--accent, #B4822A);">${esc(isZh ? p.targetZh : p.targetEn)}</div>
            <div style="font-size:12px;line-height:1.55;color:var(--ink-secondary);">${esc(isZh ? p.disciplineZh : p.disciplineEn)}</div>
          </div>
        `).join('')}
      </div>
    `;
  }

  function bindEvents(root) {
    root.querySelectorAll('[data-fhfs-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.activeTab = btn.getAttribute('data-fhfs-tab') || 'overview';
        render();
      });
    });

    root.querySelectorAll('[data-fhfs-screen]').forEach((btn) => {
      btn.addEventListener('click', () => {
        loadStockToScreener(btn.getAttribute('data-fhfs-screen'));
      });
    });

    root.querySelectorAll('[data-fhfs-poster]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fmt = btn.getAttribute('data-fhfs-poster') || 'social_34';
        if (window.FinHubFinSecPoster) window.FinHubFinSecPoster.open(fmt);
      });
    });

    const evalBtn = root.querySelector('#fhfs-run-eval');
    if (evalBtn) {
      evalBtn.addEventListener('click', () => {
        state.evalInput = {
          name: root.querySelector('#fhfs-inp-name')?.value || '自定义标的',
          finRevPct: Number(root.querySelector('#fhfs-inp-finrev')?.value || 0),
          recent3dGainPct: Number(root.querySelector('#fhfs-inp-gain3d')?.value || 0),
          turnoverPct: Number(root.querySelector('#fhfs-inp-turn')?.value || 0),
          hasHardwareOrSubMoat: Boolean(root.querySelector('#fhfs-chk-moat')?.checked),
          contractLiabilityUp: Boolean(root.querySelector('#fhfs-chk-cl')?.checked),
          hasBankPilot: Boolean(root.querySelector('#fhfs-chk-pilot')?.checked)
        };
        runEvaluate();
      });
    }
  }

  function render() {
    const root = document.getElementById('finsec-radar-root');
    if (!root) return;
    const isZh = getLang() !== 'en';

    if (state.loading && !state.data) {
      root.innerHTML = `<div class="fhfs-root"><div class="fhfs-note-box">${isZh ? '正在拉取 A 股金融安全链与全球网安风向标实时行情...' : 'Loading A-Share FinSec & Global Cyber Radar...'}</div></div>`;
      return;
    }

    if (state.error && !state.data) {
      root.innerHTML = `<div class="fhfs-root"><div class="fhfs-note-box">${isZh ? '数据加载失败：' : 'Failed to load: '}${esc(state.error)}</div></div>`;
      return;
    }

    const d = state.data;
    if (!d) return;

    const tabs = [
      { id: 'overview',      zh: '全景与温差',     en: 'Overview & Spread' },
      { id: 'supply_chain',  zh: 'A 股四层供应链', en: 'A-Share Supply Chain' },
      { id: 'global_policy', zh: '全球风向与政策', en: 'Global & Policy' },
      { id: 'screener',      zh: '4 滤网排雷器',   en: '4-Filter Screener' }
    ];

    let bodyHtml = '';
    if (state.activeTab === 'overview') bodyHtml = renderOverview(d, isZh);
    else if (state.activeTab === 'supply_chain') bodyHtml = renderSupplyChain(d, isZh);
    else if (state.activeTab === 'global_policy') bodyHtml = renderGlobalPolicy(d, isZh);
    else bodyHtml = renderScreener(d, isZh);

    root.innerHTML = `
      <div class="fhfs-root">
        <div class="fhfs-topbar">
          <div class="fhfs-tabs">
            ${tabs.map((t) => `<button class="fhfs-tab ${state.activeTab === t.id ? 'active' : ''}" data-fhfs-tab="${t.id}">${esc(isZh ? t.zh : t.en)}</button>`).join('')}
          </div>
          <div class="fhfs-meta-bar">
            <span class="fhfs-pill ${d.provenance.cnMarket === 'live' ? 'live' : ''}">A股: ${d.provenance.cnMarket === 'live' ? 'Live ' + d.provenance.cnLiveCount : 'Baseline'}</span>
            <span class="fhfs-pill ${d.provenance.globalMarket === 'live' ? 'live' : ''}">全球: ${d.provenance.globalMarket === 'live' ? 'Live ' + d.provenance.globalLiveCount : 'Baseline'}</span>
            <span>${esc(d.fetchedAt || '')}</span>
          </div>
        </div>
        ${bodyHtml}
        <div class="fhfs-disclaimer">
          ${isZh
            ? '说明：本模块用于金融网络安全升级产业链研究、跨市场先行指标跟踪与情绪脉冲风控，所列标的仅为行业链条代表样本，不构成任何具体证券买卖建议。'
            : 'Note: Research & cross-market tracking tool for financial cybersecurity upgrades. Representative tickers are for industry tracking only, not investment advice.'}
        </div>
      </div>
    `;

    bindEvents(root);
  }

  window.FinHubFinSecRadar = {
    init() {
      if (!state.data && !state.loading) fetchRadar(false);
    },
    render,
    refreshLive() {
      fetchRadar(true);
    },
    setTab(tab) {
      state.activeTab = tab;
      render();
    },
    getData() {
      return state.data;
    }
  };
})();
