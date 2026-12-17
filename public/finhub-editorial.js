/* ============================================================================
   FinHub Editorial Controller (finhub-editorial.js)
   - Collapsible sidebar edge-rail state & keyboard shortcut ([)
   - Collapsible sidebar nav groups
   - Unified Platform Guide colophon modal (consolidates all platform/workflow/
     sync/AI instructions out of primary reading viewports)
   ============================================================================ */

(function () {
  'use strict';

  const STORAGE_COLLAPSED = 'finhub_sidebar_collapsed_v1';
  const STORAGE_FOLDED = 'finhub_nav_folded_groups_v1';

  function isZh() {
    try {
      if (typeof window.state !== 'undefined' && window.state && window.state.lang) {
        return window.state.lang === 'zh';
      }
      return (document.documentElement.lang || 'zh').toLowerCase().startsWith('zh');
    } catch (_) {
      return true;
    }
  }

  function readCollapsed() {
    try {
      return localStorage.getItem(STORAGE_COLLAPSED) === '1';
    } catch (_) {
      return false;
    }
  }

  function writeCollapsed(val) {
    try {
      localStorage.setItem(STORAGE_COLLAPSED, val ? '1' : '0');
    } catch (_) {}
  }

  function readFoldedGroups() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_FOLDED) || '[]');
      return new Set(Array.isArray(raw) ? raw : []);
    } catch (_) {
      return new Set();
    }
  }

  function writeFoldedGroups(set) {
    try {
      localStorage.setItem(STORAGE_FOLDED, JSON.stringify(Array.from(set)));
    } catch (_) {}
  }

  const foldedGroups = readFoldedGroups();

  function applyCollapsed(collapsed) {
    document.body.classList.toggle('fh-sidebar-collapsed', Boolean(collapsed));
    const btn = document.getElementById('fh-sidebar-collapse-btn');
    if (btn) {
      const zh = isZh();
      const label = collapsed
        ? (zh ? '展开侧栏 ([)' : 'Expand sidebar ([)')
        : (zh ? '收起侧栏 ([)' : 'Collapse sidebar ([)');
      btn.setAttribute('title', label);
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
    }
    writeCollapsed(Boolean(collapsed));
  }

  function toggleSidebarCollapse(forceVal) {
    const next = typeof forceVal === 'boolean'
      ? forceVal
      : !document.body.classList.contains('fh-sidebar-collapsed');
    applyCollapsed(next);
  }

  function toggleNavGroup(groupId) {
    if (!groupId) return;
    if (foldedGroups.has(groupId)) foldedGroups.delete(groupId);
    else foldedGroups.add(groupId);
    writeFoldedGroups(foldedGroups);
    const el = document.querySelector(`.nav-group[data-group-id="${groupId}"]`);
    if (el) el.classList.toggle('is-folded', foldedGroups.has(groupId));
  }

  function isGroupFolded(groupId) {
    return foldedGroups.has(groupId);
  }

  function jumpToGroup(groupId) {
    const firstByGroup = {
      markets: 'sec-metals',
      corp: 'sec-my-stocks',
      macro: 'sec-chart',
      studio: 'sec-poster-hub'
    };
    let targetId = firstByGroup[groupId] || 'sec-metals';
    try {
      if (window.state && Array.isArray(window.state.layout)) {
        const hit = window.state.layout.find((s) => s.group === groupId && s.visible);
        if (hit) targetId = hit.id;
      }
    } catch (_) {}
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    document.querySelectorAll('.fh-rail-btn[data-rail-group]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-rail-group') === groupId);
    });
  }

  function syncDockCounts() {
    const archBadge = document.getElementById('archive-count');
    if (archBadge) {
      const n = parseInt(archBadge.textContent || '0', 10) || 0;
      archBadge.setAttribute('data-zero', n <= 0 ? 'true' : 'false');
    }
    const trashBadge = document.getElementById('fhuc-trash-badge');
    if (trashBadge) {
      const n = parseInt(trashBadge.textContent || '0', 10) || 0;
      trashBadge.setAttribute('data-zero', n <= 0 ? 'true' : 'false');
    }
  }

  function ensureGuideModal() {
    let backdrop = document.getElementById('fh-guide-modal');
    if (backdrop) return backdrop;
    backdrop = document.createElement('div');
    backdrop.id = 'fh-guide-modal';
    backdrop.className = 'fh-guide-backdrop';
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeGuideModal();
    });
    document.body.appendChild(backdrop);
    return backdrop;
  }

  function renderGuideContent() {
    const backdrop = ensureGuideModal();
    const zh = isZh();
    const updatedAt = (window.state && window.state.updatedAt) ? window.state.updatedAt : '';
    const source = (window.state && window.state.source) ? window.state.source : 'Cloudflare Cron (08:30 / 15:00 BJT)';

    backdrop.innerHTML = zh ? `
      <div class="fh-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="fh-guide-title">
        <div class="fh-guide-head">
          <div>
            <h2 id="fh-guide-title">FinHub · 平台说明与阅读指南</h2>
            <p class="fh-guide-lead">
              集全球实时行情、汇率、上市公司年报、世界宏观与全球/中国房地产全景于一体；自动集采财经资讯并提炼 12 大高价值选题，一键编译 Gemini、Claude、ChatGPT、Workbuddy、千问、GLM、Kimi 专属制作指令与全量全媒体素材包。
            </p>
          </div>
          <button type="button" class="btn" id="fh-guide-close">关闭</button>
        </div>

        <div class="fh-guide-grid">
          <div class="fh-guide-block">
            <h3>四大内容板块架构</h3>
            <ul>
              <li><strong>市场行情</strong>：贵金属 5 年走势与金店挂牌价、中美核心股指、A股资金风向标、估值温度计、大事日历与人民币汇率。</li>
              <li><strong>企业与研报</strong>：个人持仓投研、中美 AI 产业链专栏、上市公司年报深度解析中心。</li>
              <li><strong>量化与宏观</strong>：深度走势归一化对比、制造业景气、全球 GDP、世界旅游、全球与中国房地产全景、贸易与储备货币。</li>
              <li><strong>资讯与制片</strong>：全站海报管控中心（15 积木拼装）、外刊雷达、微信全量制片工坊、12 选题池与多 AI 指令编译。</li>
            </ul>
          </div>

          <div class="fh-guide-block">
            <h3>数据同步与历史时光机</h3>
            <ul>
              <li><strong>自动同步</strong>：Cloudflare Cron 每日 08:30 / 15:00 (BJT) 自动刷新并沉淀历史快照，亦可在侧栏顶部点击「刷新」手动拉取。</li>
              <li><strong>时光机回放</strong>：刊头下方工具条支持一键切换「今天 / 昨天 / 历史日期」，支持跨日涨跌对比与手动「归档今日」。</li>
              <li><strong>数据口径</strong>：实时源与权威基准快照自动容灾融合，各板块均标明数据来源与时点。</li>
            </ul>
          </div>

          <div class="fh-guide-block">
            <h3>账号、归档与权益管理</h3>
            <ul>
              <li><strong>账户与云同步</strong>：侧栏底部点击头像进入用户中心，登录后本地自选、归档夹与回收站可一键跨设备云同步。</li>
              <li><strong>PRO / ADMIN 权益</strong>：点击账户条右侧徽章可配置专属 Brand Kit 品牌套件、授权激活码与 4K / MP4 / 批量打包权益。</li>
              <li><strong>归档夹与回收站</strong>：研报摘录与文章归档统一收纳于「归档」；误删记录在「回收站」保留 30 天可随时还原。</li>
            </ul>
          </div>

          <div class="fh-guide-block">
            <h3>高效操作与快捷键</h3>
            <ul>
              <li><span class="fh-guide-kbd">[</span> ：一键收起 / 展开左侧导航栏，切换至 1440px 宽幅杂志阅读画幅。</li>
              <li><span class="fh-guide-kbd">?</span> ：随时唤起本平台说明弹窗；<span class="fh-guide-kbd">Esc</span> 关闭当前弹窗。</li>
              <li><strong>外观与布局</strong>：侧栏底部「设置」支持切换 6 套商业刊物配色（晨报纸媒 / 晚报深色 / 华尔街藏蓝 / 瑞士白 / 翡翠私行 / 黑金尊享）、中英双语、红涨绿跌与板块排序。</li>
            </ul>
          </div>
        </div>

        <div class="fh-guide-foot">
          <span>最近同步：${updatedAt || '实时就绪'} · ${source}</span>
          <span>免责声明：FinHub 仅作数据可视化与内容排版工具，不构成投资建议。</span>
        </div>
      </div>
    ` : `
      <div class="fh-guide-dialog" role="dialog" aria-modal="true" aria-labelledby="fh-guide-title">
        <div class="fh-guide-head">
          <div>
            <h2 id="fh-guide-title">FinHub · Platform Guide</h2>
            <p class="fh-guide-lead">
              Aggregates live metals, US/CN indices, FX, corporate filings, global macro, and real estate intelligence into 12 curated editorial topics, tailored prompts for 7 AI engines, and multi-format visual poster kits.
            </p>
          </div>
          <button type="button" class="btn" id="fh-guide-close">Close</button>
        </div>

        <div class="fh-guide-grid">
          <div class="fh-guide-block">
            <h3>Four Editorial Sections</h3>
            <ul>
              <li><strong>Markets</strong>: Precious metals 5Y trends & retail quotes, US/CN indices, China capital flows, valuation radar, and CNY FX.</li>
              <li><strong>Corporate</strong>: Personal watchlist research, US-China AI chain, and annual report intelligence.</li>
              <li><strong>Macro &amp; Lab</strong>: Normalized chart comparisons, global manufacturing, GDP, travel, Global &amp; China real estate, trade, and reserves.</li>
              <li><strong>Intel &amp; Studio</strong>: Unified Poster Control Hub (15 blocks), global business magazines, WeChat studio, 12 topics, and AI prompts.</li>
            </ul>
          </div>

          <div class="fh-guide-block">
            <h3>Live Sync &amp; Time Machine</h3>
            <ul>
              <li><strong>Automated Sync</strong>: Cloudflare Cron refreshes data at 08:30 / 15:00 BJT daily and archives snapshots automatically.</li>
              <li><strong>Time Machine</strong>: Switch between Live, Yesterday, and archived snapshots right beneath the masthead, or run cross-day comparisons.</li>
            </ul>
          </div>

          <div class="fh-guide-block">
            <h3>Account, Archives &amp; Licensing</h3>
            <ul>
              <li><strong>Cloud Sync</strong>: Click the avatar in the sidebar dock to sign in and sync watchlists, archives, and trash across devices.</li>
              <li><strong>Brand Kit &amp; Pro</strong>: Click the tier badge next to your account to configure custom Brand Kit watermarks, 4K/MP4 exports, and license keys.</li>
              <li><strong>Trash Retention</strong>: Deleted archives and notes are retained for 30 days in Trash for one-click recovery.</li>
            </ul>
          </div>

          <div class="fh-guide-block">
            <h3>Shortcuts &amp; Customization</h3>
            <ul>
              <li><span class="fh-guide-kbd">[</span> : Toggle collapsible sidebar rail for a wider 1440px reading canvas.</li>
              <li><span class="fh-guide-kbd">?</span> : Open this Platform Guide; <span class="fh-guide-kbd">Esc</span> closes active modals.</li>
              <li><strong>Themes &amp; Layout</strong>: Use Settings in the sidebar dock to switch among 6 editorial themes, bilingual mode, and module ordering.</li>
            </ul>
          </div>
        </div>

        <div class="fh-guide-foot">
          <span>Last sync: ${updatedAt || 'Live'} · ${source}</span>
          <span>Disclaimer: Visual intelligence &amp; studio tool only; not investment advice.</span>
        </div>
      </div>
    `;

    const closeBtn = backdrop.querySelector('#fh-guide-close');
    if (closeBtn) closeBtn.onclick = closeGuideModal;
  }

  function openGuideModal() {
    renderGuideContent();
    const backdrop = document.getElementById('fh-guide-modal');
    if (backdrop) backdrop.classList.add('open');
  }

  function closeGuideModal() {
    const backdrop = document.getElementById('fh-guide-modal');
    if (backdrop) backdrop.classList.remove('open');
  }

  function bindGlobalShortcuts() {
    document.addEventListener('keydown', (e) => {
      const tag = (e.target && e.target.tagName) ? e.target.tagName.toUpperCase() : '';
      const isEditing = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target && e.target.isContentEditable);
      if (e.key === 'Escape') {
        const gm = document.getElementById('fh-guide-modal');
        if (gm && gm.classList.contains('open')) {
          closeGuideModal();
          return;
        }
      }
      if (isEditing || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.key === '[') {
        e.preventDefault();
        toggleSidebarCollapse();
      } else if (e.key === '?') {
        e.preventDefault();
        openGuideModal();
      }
    });
  }

  function init() {
    applyCollapsed(readCollapsed());
    syncDockCounts();
    bindGlobalShortcuts();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  window.FinHubEditorial = {
    toggleSidebarCollapse,
    applyCollapsed,
    toggleNavGroup,
    isGroupFolded,
    jumpToGroup,
    openGuideModal,
    closeGuideModal,
    syncDockCounts
  };
})();
