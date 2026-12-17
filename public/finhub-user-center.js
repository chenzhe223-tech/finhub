/**
 * FinHub User Center, Cloud Workspace Sync & Global Recycle Bin Frontend Module
 *
 * Works seamlessly in both modes:
 *   - Guest mode: localStorage persistence + local 30-day Recycle Bin + Undo Toast + JSON export/import
 *   - Signed-in mode: Cloud sync via /api/user/* + auto-merge local data + Pro License binding + cross-device sessions
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FinHubUserCenter = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const STORAGE_KEYS = {
    SESSION: 'finhub_user_session_v1',
    LOCAL_TRASH: 'finhub_local_trash_v1',
    PRETRADE_HIST: 'finhub_pretrade_hist_v1'
  };

  const TRASH_RETENTION_DAYS = 30;
  const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * 24 * 3600 * 1000;
  const MAX_LOCAL_TRASH = 200;

  const TYPE_LABELS = {
    all: '全部',
    archive: '年报归档',
    excerpt: '摘录笔记',
    stock: '自选股',
    news: '资讯情报',
    poster: '海报配置',
    checklist: '盘前清单',
    other: '其他'
  };

  const ucState = {
    initialized: false,
    token: '',
    user: null,
    currentSid: '',
    stats: null,
    activeTab: 'account', // 'account' | 'assets' | 'trash' | 'history'
    authMode: 'login',    // 'login' | 'register'
    trashItems: [],
    trashFilter: 'all',
    trashQuery: '',
    assetQuery: '',
    syncing: false,
    lastSyncAt: '',
    lastDeletedIds: [],
    undoTimer: null,
    syncDebounceTimer: null
  };

  function getBridge() {
    return typeof window !== 'undefined' ? window.__finhubBridge : null;
  }

  function toast(msg) {
    const b = getBridge();
    if (b && typeof b.showToast === 'function') b.showToast(msg);
  }

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function readJsonLS(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function writeJsonLS(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {}
  }

  function genTrashId() {
    return `tr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  function getDeviceLabel() {
    const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
    const os = /Windows/i.test(ua) ? 'Windows' : /Mac/i.test(ua) ? 'macOS' : /Android/i.test(ua) ? 'Android' : /iPhone|iPad/i.test(ua) ? 'iOS' : 'Web';
    const browser = /Edg\//i.test(ua) ? 'Edge' : /Chrome\//i.test(ua) ? 'Chrome' : /Firefox\//i.test(ua) ? 'Firefox' : /Safari\//i.test(ua) ? 'Safari' : 'Browser';
    return `${browser} on ${os}`;
  }

  function formatShortTime(iso) {
    if (!iso) return '--';
    try {
      const d = new Date(Date.parse(iso) + 8 * 3600 * 1000);
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
    } catch {
      return String(iso).slice(0, 16);
    }
  }

  function loadStoredSession() {
    const saved = readJsonLS(STORAGE_KEYS.SESSION, null);
    if (saved && saved.token) {
      ucState.token = saved.token;
      ucState.user = saved.user || null;
    }
  }

  function saveStoredSession() {
    if (ucState.token) {
      writeJsonLS(STORAGE_KEYS.SESSION, { token: ucState.token, user: ucState.user });
    } else {
      try { localStorage.removeItem(STORAGE_KEYS.SESSION); } catch {}
    }
  }

  function loadLocalTrash() {
    const raw = readJsonLS(STORAGE_KEYS.LOCAL_TRASH, []);
    const now = Date.now();
    const valid = Array.isArray(raw)
      ? raw.filter((x) => x && x.id && (!x.expireAtMs || x.expireAtMs > now))
      : [];
    if (valid.length !== (Array.isArray(raw) ? raw.length : 0)) {
      writeJsonLS(STORAGE_KEYS.LOCAL_TRASH, valid);
    }
    return valid.map((item) => {
      const remainMs = Math.max(0, (item.expireAtMs || (now + TRASH_RETENTION_MS)) - now);
      return { ...item, daysLeft: Math.max(1, Math.ceil(remainMs / (24 * 3600 * 1000))) };
    });
  }

  function saveLocalTrash(items) {
    const trimmed = (items || []).slice(0, MAX_LOCAL_TRASH);
    writeJsonLS(STORAGE_KEYS.LOCAL_TRASH, trimmed);
    ucState.trashItems = loadLocalTrash();
    renderSidebarSlot();
  }

  async function apiFetch(path, { method = 'GET', body = null } = {}) {
    const headers = {};
    if (ucState.token) headers.Authorization = `Bearer ${ucState.token}`;
    const init = { method, headers };
    if (body !== null) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    const res = await fetch(path, init);
    const json = await res.json().catch(() => ({ ok: false, error: '响应解析失败' }));
    if (res.status === 401 && ucState.token) {
      ucState.token = '';
      ucState.user = null;
      saveStoredSession();
      renderSidebarSlot();
    }
    return { status: res.status, ok: res.ok && json?.ok, data: json };
  }

  // Collect all local workspace slices into one unified object
  function collectLocalWorkspace() {
    const b = getBridge();
    const st = b ? b.getState() : null;
    const todayBjt = (() => {
      const d = new Date(Date.now() + 8 * 3600 * 1000);
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    })();

    const preTradeHist = readJsonLS(STORAGE_KEYS.PRETRADE_HIST, {});
    const curPreTrade = st?.preTradeChecks || readJsonLS('finhub_pretrade_chk_v1', null);
    if (curPreTrade && Object.keys(curPreTrade).length) {
      preTradeHist[todayBjt] = curPreTrade;
      writeJsonLS(STORAGE_KEYS.PRETRADE_HIST, preTradeHist);
    }

    return {
      archives: st ? st.archives : readJsonLS('gfi_archives', []),
      excerpts: st ? st.excerpts : readJsonLS('gfi_excerpts', []),
      myStocks: st ? st.myStocks : readJsonLS('gfi_my_stocks_v1', []),
      newsFeed: st ? st.newsFeed : readJsonLS('gfi_news_feed', []),
      traderPrefs: readJsonLS('finhub_trader_prefs_v1', null),
      preTradeHistory: preTradeHist,
      tradePoster: st ? st.tradePoster : readJsonLS('gfi_trade_poster_v1', null),
      brandKit: readJsonLS('finhub_brand_kit_v1', null),
      layout: st ? st.layout : readJsonLS('gfi_layout_v11', null),
      theme: st ? st.theme : (localStorage.getItem('gfi_theme') || 'paper'),
      lang: st ? st.lang : (localStorage.getItem('gfi_lang') || 'zh')
    };
  }

  // Apply cloud workspace back into live page state & localStorage
  function applyWorkspaceToLocal(ws) {
    if (!ws || typeof ws !== 'object') return;
    const b = getBridge();
    const st = b ? b.getState() : null;

    if (Array.isArray(ws.archives)) {
      writeJsonLS('gfi_archives', ws.archives);
      if (st) st.archives = ws.archives;
    }
    if (Array.isArray(ws.excerpts)) {
      writeJsonLS('gfi_excerpts', ws.excerpts);
      if (st) st.excerpts = ws.excerpts;
    }
    if (Array.isArray(ws.myStocks)) {
      writeJsonLS('gfi_my_stocks_v1', ws.myStocks);
      if (st) st.myStocks = ws.myStocks;
    }
    if (Array.isArray(ws.newsFeed) && ws.newsFeed.length) {
      writeJsonLS('gfi_news_feed', ws.newsFeed);
      if (st) st.newsFeed = ws.newsFeed;
    }
    if (ws.traderPrefs && typeof ws.traderPrefs === 'object') {
      writeJsonLS('finhub_trader_prefs_v1', ws.traderPrefs);
    }
    if (ws.preTradeHistory && typeof ws.preTradeHistory === 'object') {
      writeJsonLS(STORAGE_KEYS.PRETRADE_HIST, ws.preTradeHistory);
      const dates = Object.keys(ws.preTradeHistory).sort();
      const latestKey = dates[dates.length - 1];
      if (latestKey && ws.preTradeHistory[latestKey]) {
        writeJsonLS('finhub_pretrade_chk_v1', ws.preTradeHistory[latestKey]);
        if (st) st.preTradeChecks = ws.preTradeHistory[latestKey];
      }
    }
    if (ws.tradePoster && typeof ws.tradePoster === 'object') {
      writeJsonLS('gfi_trade_poster_v1', ws.tradePoster);
      if (st) st.tradePoster = ws.tradePoster;
    }
    if (ws.brandKit && typeof ws.brandKit === 'object') {
      writeJsonLS('finhub_brand_kit_v1', ws.brandKit);
    }
    if (ws.layout && typeof ws.layout === 'object') {
      writeJsonLS('gfi_layout_v11', ws.layout);
      if (st) st.layout = ws.layout;
    }
    if (typeof ws.theme === 'string' && ws.theme) {
      try { localStorage.setItem('gfi_theme', ws.theme); } catch {}
      if (st) st.theme = ws.theme;
    }
    if (typeof ws.lang === 'string' && ws.lang) {
      try { localStorage.setItem('gfi_lang', ws.lang); } catch {}
      if (st) st.lang = ws.lang;
    }

    if (b) {
      b.renderAll();
      b.renderArchiveBody();
    }
  }

  async function syncWorkspace(mode = 'replace', silent = false) {
    if (!ucState.token || ucState.syncing) return false;
    ucState.syncing = true;
    try {
      const localWs = collectLocalWorkspace();
      const res = await apiFetch('/api/user/workspace', {
        method: 'PUT',
        body: { mode, workspace: localWs }
      });
      if (res.ok && res.data.workspace) {
        if (mode === 'merge') {
          applyWorkspaceToLocal(res.data.workspace);
        }
        ucState.lastSyncAt = res.data.workspace.updatedAt || new Date().toISOString();
        if (!silent) toast(mode === 'merge' ? '已将本地数据与云端工作区智能合并同步' : '已同步最新个人工作区至云端');
        renderSidebarSlot();
        if (isModalOpen()) renderModalBody();
        return true;
      }
      if (!silent) toast(res.data?.error || '云端同步失败');
    } finally {
      ucState.syncing = false;
    }
    return false;
  }

  function scheduleCloudSync() {
    if (!ucState.token) return;
    if (ucState.syncDebounceTimer) clearTimeout(ucState.syncDebounceTimer);
    ucState.syncDebounceTimer = setTimeout(() => {
      syncWorkspace('replace', true);
    }, 1500);
  }

  async function pullCloudWorkspace() {
    if (!ucState.token) return;
    const res = await apiFetch('/api/user/workspace');
    if (res.ok && res.data.workspace) {
      applyWorkspaceToLocal(res.data.workspace);
      ucState.lastSyncAt = res.data.workspace.updatedAt || new Date().toISOString();
      toast('已从云端拉取最新个人工作区');
      if (isModalOpen()) renderModalBody();
    } else {
      toast(res.data?.error || '拉取云端工作区失败');
    }
  }

  async function refreshCloudTrash() {
    if (!ucState.token) {
      ucState.trashItems = loadLocalTrash();
      renderSidebarSlot();
      return ucState.trashItems;
    }
    const res = await apiFetch('/api/user/trash');
    if (res.ok && Array.isArray(res.data.items)) {
      ucState.trashItems = res.data.items;
      writeJsonLS(STORAGE_KEYS.LOCAL_TRASH, res.data.items);
      renderSidebarSlot();
      if (isModalOpen() && ucState.activeTab === 'trash') renderModalBody();
    }
    return ucState.trashItems;
  }

  async function refreshMe() {
    if (!ucState.token) return;
    const res = await apiFetch('/api/user/me');
    if (res.ok && res.data.user) {
      ucState.user = res.data.user;
      ucState.currentSid = res.data.currentSid || '';
      ucState.stats = res.data.stats || null;
      ucState.lastSyncAt = res.data.stats?.workspaceUpdatedAt || ucState.lastSyncAt;
      saveStoredSession();
      renderSidebarSlot();
      if (isModalOpen()) renderModalBody();
    }
  }

  // ==================== Soft Delete & Recycle Bin ====================

  function buildTrashRecord(raw) {
    const now = Date.now();
    return {
      id: raw.id || genTrashId(),
      type: raw.type || 'other',
      title: String(raw.title || '未命名条目').slice(0, 180),
      summary: String(raw.summary || '').slice(0, 320),
      payload: raw.payload !== undefined ? raw.payload : null,
      deletedAt: new Date(now).toISOString(),
      deletedAtMs: now,
      expireAt: new Date(now + TRASH_RETENTION_MS).toISOString(),
      expireAtMs: now + TRASH_RETENTION_MS
    };
  }

  async function moveToTrash(itemOrItems, { showUndo = true } = {}) {
    const arr = Array.isArray(itemOrItems) ? itemOrItems : [itemOrItems];
    const records = arr.filter(Boolean).map(buildTrashRecord);
    if (!records.length) return [];

    // Always write locally immediately so UX is instantaneous & resilient offline
    const curLocal = loadLocalTrash();
    saveLocalTrash([...records, ...curLocal]);
    ucState.lastDeletedIds = records.map((r) => r.id);

    if (showUndo) {
      showUndoToast(
        records.length === 1
          ? `已将「${records[0].title.slice(0, 26)}」移入回收站（保留 30 天）`
          : `已将 ${records.length} 条记录移入回收站（保留 30 天）`
      );
    }

    if (ucState.token) {
      apiFetch('/api/user/trash', { method: 'POST', body: { items: records } }).then(() => {
        refreshCloudTrash();
      });
      scheduleCloudSync();
    }
    return records;
  }

  function restoreRecordLocally(record) {
    const b = getBridge();
    const st = b ? b.getState() : null;
    if (!record || record.payload === null || record.payload === undefined) return;

    if (record.type === 'archive') {
      const list = st ? st.archives : readJsonLS('gfi_archives', []);
      list.unshift(record.payload);
      writeJsonLS('gfi_archives', list);
    } else if (record.type === 'excerpt') {
      const list = st ? st.excerpts : readJsonLS('gfi_excerpts', []);
      list.unshift(record.payload);
      writeJsonLS('gfi_excerpts', list);
    } else if (record.type === 'stock') {
      const list = st ? st.myStocks : readJsonLS('gfi_my_stocks_v1', []);
      const tk = typeof record.payload === 'string' ? record.payload : record.payload.ticker;
      if (!tk || !list.some((s) => (typeof s === 'string' ? s : s.ticker) === tk)) {
        list.unshift(record.payload);
      }
      writeJsonLS('gfi_my_stocks_v1', list);
    } else if (record.type === 'news') {
      const list = st ? st.newsFeed : readJsonLS('gfi_news_feed', []);
      list.unshift(record.payload);
      writeJsonLS('gfi_news_feed', list);
    } else if (record.type === 'poster') {
      writeJsonLS('gfi_trade_poster_v1', record.payload);
      if (st) st.tradePoster = record.payload;
    }

    if (b) {
      b.renderAll();
      b.renderArchiveBody();
    }
  }

  async function restoreTrashItems(ids) {
    const targetIds = Array.isArray(ids) ? ids : [ids];
    if (!targetIds.length) return;
    const idSet = new Set(targetIds);

    const current = ucState.trashItems.length ? ucState.trashItems : loadLocalTrash();
    const matched = current.filter((x) => idSet.has(x.id));
    if (!matched.length) {
      toast('未找到可还原的条目');
      return;
    }

    // Optimistic local restore
    matched.forEach(restoreRecordLocally);
    saveLocalTrash(current.filter((x) => !idSet.has(x.id)));
    hideUndoToast();

    if (ucState.token) {
      const res = await apiFetch('/api/user/trash/restore', {
        method: 'POST',
        body: { ids: targetIds }
      });
      if (res.ok && res.data.workspace) {
        applyWorkspaceToLocal(res.data.workspace);
      }
      await refreshCloudTrash();
    }

    toast(matched.length === 1 ? `已还原「${matched[0].title.slice(0, 26)}」` : `已批量还原 ${matched.length} 条内容`);
    if (isModalOpen()) renderModalBody();
  }

  async function permanentDeleteTrash(id) {
    const current = ucState.trashItems.length ? ucState.trashItems : loadLocalTrash();
    saveLocalTrash(current.filter((x) => x.id !== id));
    if (ucState.token) {
      await apiFetch(`/api/user/trash?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      await refreshCloudTrash();
    }
    toast('已从回收站彻底删除');
    if (isModalOpen()) renderModalBody();
  }

  async function emptyTrash() {
    if (!ucState.trashItems.length) return;
    if (typeof confirm === 'function' && !confirm(`确认彻底清空回收站中的 ${ucState.trashItems.length} 条记录？清空后无法恢复。`)) {
      return;
    }
    saveLocalTrash([]);
    if (ucState.token) {
      await apiFetch('/api/user/trash?all=1', { method: 'DELETE' });
    }
    toast('已清空回收站');
    if (isModalOpen()) renderModalBody();
  }

  // Convenience hooks called by index.html existing delete buttons
  function deleteArchiveAt(idx) {
    const b = getBridge();
    const st = b?.getState();
    if (!st || !Array.isArray(st.archives) || !st.archives[idx]) return;
    const [removed] = st.archives.splice(idx, 1);
    writeJsonLS('gfi_archives', st.archives);
    b.renderArchiveBody();
    b.renderSidebarAndLayout();
    moveToTrash({
      type: 'archive',
      title: `${removed.name || '年报归档'} (${removed.ticker || ''})`.trim(),
      summary: removed.summary || '',
      payload: removed
    });
  }

  function deleteExcerptAt(idx) {
    const b = getBridge();
    const st = b?.getState();
    if (!st || !Array.isArray(st.excerpts) || !st.excerpts[idx]) return;
    const [removed] = st.excerpts.splice(idx, 1);
    writeJsonLS('gfi_excerpts', st.excerpts);
    b.renderArchiveBody();
    b.renderSidebarAndLayout();
    moveToTrash({
      type: 'excerpt',
      title: `[${removed.name || '摘录'}] ${(removed.text || '').slice(0, 40)}`,
      summary: removed.text || '',
      payload: removed
    });
  }

  function clearAllArchives() {
    const b = getBridge();
    const st = b?.getState();
    if (!st) return;
    const items = [];
    (st.archives || []).forEach((a) => {
      items.push({
        type: 'archive',
        title: `${a.name || '年报归档'} (${a.ticker || ''})`.trim(),
        summary: a.summary || '',
        payload: a
      });
    });
    (st.excerpts || []).forEach((e) => {
      items.push({
        type: 'excerpt',
        title: `[${e.name || '摘录'}] ${(e.text || '').slice(0, 40)}`,
        summary: e.text || '',
        payload: e
      });
    });
    if (!items.length) return;
    st.archives = [];
    st.excerpts = [];
    writeJsonLS('gfi_archives', []);
    writeJsonLS('gfi_excerpts', []);
    b.renderArchiveBody();
    b.renderSidebarAndLayout();
    moveToTrash(items);
  }

  function onStockRemoved(stockObj) {
    if (!stockObj) return;
    moveToTrash({
      type: 'stock',
      title: `${stockObj.name || stockObj.ticker} (${stockObj.ticker || ''})`.trim(),
      summary: stockObj.note || `自选股 · ${stockObj.market || ''}`,
      payload: stockObj
    });
  }

  function deleteNewsAt(idx) {
    const b = getBridge();
    const st = b?.getState();
    if (!st || !Array.isArray(st.newsFeed) || !st.newsFeed[idx]) return;
    const [removed] = st.newsFeed.splice(idx, 1);
    writeJsonLS('gfi_news_feed', st.newsFeed);
    b.renderAll();
    moveToTrash({
      type: 'news',
      title: removed.title || '自采资讯',
      summary: removed.summary || '',
      payload: removed
    });
    if (isModalOpen()) renderModalBody();
  }

  // ==================== Undo Toast ====================

  function ensureUndoToast() {
    let el = document.getElementById('fhuc-undo-toast');
    if (el) return el;
    el = document.createElement('div');
    el.id = 'fhuc-undo-toast';
    el.className = 'fhuc-undo-toast';
    el.innerHTML = `
      <span id="fhuc-undo-msg">已移入回收站</span>
      <button class="fhuc-undo-btn" id="fhuc-undo-action">↩ 撤销</button>
      <button class="fhuc-undo-link" id="fhuc-undo-open-trash">回收站</button>
    `;
    document.body.appendChild(el);
    el.querySelector('#fhuc-undo-action').onclick = () => {
      if (ucState.lastDeletedIds.length) {
        restoreTrashItems([...ucState.lastDeletedIds]);
        ucState.lastDeletedIds = [];
      }
    };
    el.querySelector('#fhuc-undo-open-trash').onclick = () => {
      hideUndoToast();
      openModal('trash');
    };
    return el;
  }

  function showUndoToast(msg) {
    const el = ensureUndoToast();
    const msgEl = el.querySelector('#fhuc-undo-msg');
    if (msgEl) msgEl.textContent = msg;
    el.classList.add('show');
    if (ucState.undoTimer) clearTimeout(ucState.undoTimer);
    ucState.undoTimer = setTimeout(() => hideUndoToast(), 6000);
  }

  function hideUndoToast() {
    const el = document.getElementById('fhuc-undo-toast');
    if (el) el.classList.remove('show');
    if (ucState.undoTimer) {
      clearTimeout(ucState.undoTimer);
      ucState.undoTimer = null;
    }
  }

  // ==================== Auth & Account Actions ====================

  async function handleAuthSubmit(ev) {
    ev.preventDefault();
    const email = (document.getElementById('fhuc-email')?.value || '').trim();
    const password = document.getElementById('fhuc-password')?.value || '';
    const nickname = (document.getElementById('fhuc-nickname')?.value || '').trim();
    const errEl = document.getElementById('fhuc-auth-err');
    if (errEl) errEl.textContent = '';

    const endpoint = ucState.authMode === 'register' ? '/api/user/register' : '/api/user/login';
    const payload = { email, password, deviceName: getDeviceLabel() };
    if (ucState.authMode === 'register' && nickname) payload.nickname = nickname;

    const res = await apiFetch(endpoint, { method: 'POST', body: payload });
    if (!res.ok) {
      if (errEl) errEl.textContent = res.data?.error || '操作失败，请检查输入';
      return;
    }

    ucState.token = res.data.token;
    ucState.user = res.data.user;
    saveStoredSession();

    // Auto-merge local workspace & push local trash items to cloud on sign-in
    const localTrash = loadLocalTrash();
    if (localTrash.length) {
      await apiFetch('/api/user/trash', { method: 'POST', body: { items: localTrash } });
    }
    await syncWorkspace('merge', true);
    await refreshCloudTrash();
    await refreshMe();

    toast(ucState.authMode === 'register' ? '注册成功，已自动将本地资产合并同步至云端！' : `欢迎回来，${ucState.user.nickname}！云端数据已同步`);
    renderSidebarSlot();
    renderModalBody();
  }

  async function handleLogout(targetSid = '') {
    if (!ucState.token) return;
    await apiFetch('/api/user/logout', { method: 'POST', body: targetSid ? { sid: targetSid } : {} });
    if (!targetSid || targetSid === ucState.currentSid) {
      ucState.token = '';
      ucState.user = null;
      ucState.currentSid = '';
      ucState.stats = null;
      saveStoredSession();
      toast('已退出账号登录（本地缓存数据保留）');
    } else {
      await refreshMe();
      toast('已下线该设备会话');
    }
    renderSidebarSlot();
    renderModalBody();
  }

  async function handleUpdateProfile(ev) {
    ev.preventDefault();
    const nickname = (document.getElementById('fhuc-edit-nick')?.value || '').trim();
    const currentPassword = document.getElementById('fhuc-cur-pwd')?.value || '';
    const newPassword = document.getElementById('fhuc-new-pwd')?.value || '';
    const body = {};
    if (nickname) body.nickname = nickname;
    if (newPassword) {
      body.currentPassword = currentPassword;
      body.newPassword = newPassword;
    }
    const res = await apiFetch('/api/user/profile', { method: 'PATCH', body });
    if (!res.ok) {
      toast(res.data?.error || '更新资料失败');
      return;
    }
    ucState.user = res.data.user;
    if (res.data.token) ucState.token = res.data.token;
    saveStoredSession();
    toast(newPassword ? '密码与资料已更新（其他设备已自动下线）' : '个人资料已更新');
    renderSidebarSlot();
    renderModalBody();
  }

  async function handleBindLicense(unbind = false) {
    if (unbind) {
      const res = await apiFetch('/api/user/bind-license', { method: 'POST', body: { unbind: true } });
      if (res.ok) {
        ucState.user = res.data.user;
        saveStoredSession();
        toast('已解绑 Pro 激活码');
        renderModalBody();
      }
      return;
    }
    const key = (document.getElementById('fhuc-license-input')?.value || '').trim();
    if (!key) {
      toast('请输入 Pro 激活码');
      return;
    }
    const res = await apiFetch('/api/user/bind-license', { method: 'POST', body: { licenseKey: key } });
    if (!res.ok) {
      toast(res.data?.error || '激活码绑定失败');
      return;
    }
    ucState.user = res.data.user;
    saveStoredSession();
    toast(`已绑定 ${res.data.boundLicense?.planLabelZh || 'Pro 会员'} 至当前账号`);
    renderModalBody();
  }

  function exportPersonalBackup() {
    const data = {
      exportedAt: new Date().toISOString(),
      app: 'FinHub',
      version: 1,
      workspace: collectLocalWorkspace(),
      trash: ucState.trashItems.length ? ucState.trashItems : loadLocalTrash()
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `finhub-personal-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    toast('已导出个人全量工作区与回收站 JSON 备份');
  }

  function importPersonalBackup(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        const ws = parsed.workspace || parsed;
        applyWorkspaceToLocal(ws);
        if (Array.isArray(parsed.trash)) {
          saveLocalTrash(parsed.trash);
        }
        if (ucState.token) {
          await syncWorkspace('merge', true);
        }
        toast('已成功导入个人备份并刷新页面数据');
        renderModalBody();
      } catch {
        toast('备份文件格式不正确，导入失败');
      }
    };
    reader.readAsText(file);
  }

  // ==================== Modal & Sidebar UI ====================

  function isModalOpen() {
    return Boolean(document.getElementById('fhuc-modal')?.classList.contains('open'));
  }

  function ensureModal() {
    let wrap = document.getElementById('fhuc-modal');
    if (wrap) return wrap;
    wrap = document.createElement('div');
    wrap.id = 'fhuc-modal';
    wrap.className = 'modal-backdrop';
    wrap.onclick = (e) => { if (e.target === wrap) closeModal(); };
    wrap.innerHTML = `
      <div class="modal fhuc-modal-box">
        <div class="modal-head" style="display:flex;justify-content:space-between;align-items:center;padding-bottom:10px;border-bottom:1px solid var(--border);">
          <div style="display:flex;align-items:center;gap:10px;">
            <strong class="serif" style="font-size:18px;">👤 FinHub 用户中心与数据沉淀</strong>
            <span id="fhuc-header-sync-badge"></span>
          </div>
          <button class="btn-mini" onclick="FinHubUserCenter.closeModal()">✕ 关闭</button>
        </div>
        <div class="fhuc-tabs" id="fhuc-tabs"></div>
        <div class="fhuc-body" id="fhuc-body"></div>
      </div>
    `;
    document.body.appendChild(wrap);
    return wrap;
  }

  function openModal(tab = 'account') {
    ucState.activeTab = tab;
    const modal = ensureModal();
    modal.classList.add('open');
    ucState.trashItems = loadLocalTrash();
    renderModalBody();
    if (ucState.token) {
      refreshMe();
      refreshCloudTrash();
    }
  }

  function closeModal() {
    const modal = document.getElementById('fhuc-modal');
    if (modal) modal.classList.remove('open');
  }

  function renderTabs() {
    const tabsEl = document.getElementById('fhuc-tabs');
    const badgeEl = document.getElementById('fhuc-header-sync-badge');
    if (badgeEl) {
      badgeEl.innerHTML = ucState.token
        ? `<span class="fhuc-badge-sync">☁ 云同步已开启${ucState.lastSyncAt ? ` · ${formatShortTime(ucState.lastSyncAt).slice(5)}` : ''}</span>`
        : `<span class="fhuc-badge-local">💻 游客本地模式</span>`;
    }
    if (!tabsEl) return;
    const trashCount = ucState.trashItems.length;
    const defs = [
      { id: 'account', label: ucState.user ? `👤 账号 (${ucState.user.nickname})` : '👤 登录 / 注册' },
      { id: 'assets', label: '📦 我的沉淀资产' },
      { id: 'trash', label: `🗑 回收站${trashCount ? ` (${trashCount})` : ''}` },
      { id: 'history', label: '🕰 历史快照日历' }
    ];
    tabsEl.innerHTML = defs.map((t) =>
      `<button class="fhuc-tab-btn ${ucState.activeTab === t.id ? 'active' : ''}" data-uc-tab="${t.id}">${escapeHtml(t.label)}</button>`
    ).join('');
    tabsEl.querySelectorAll('[data-uc-tab]').forEach((btn) => {
      btn.onclick = () => {
        ucState.activeTab = btn.getAttribute('data-uc-tab');
        renderModalBody();
      };
    });
  }

  function renderAccountTab(body) {
    const ws = collectLocalWorkspace();
    const trashCnt = ucState.trashItems.length;

    if (!ucState.token || !ucState.user) {
      const isReg = ucState.authMode === 'register';
      body.innerHTML = `
        <div class="fhuc-card">
          <div class="fhuc-card-title">
            <span>${isReg ? '创建 FinHub 个人账号' : '登录 FinHub 个人账号'}</span>
            <div>
              <button class="fhuc-pill ${!isReg ? 'active' : ''}" id="fhuc-sw-login">登录</button>
              <button class="fhuc-pill ${isReg ? 'active' : ''}" id="fhuc-sw-reg">注册新账号</button>
            </div>
          </div>
          <p style="font-size:12.5px;color:var(--ink-muted);margin:0 0 12px;">
            登录后将自动把当前浏览器的 <strong>${ws.archives.length} 份年报归档、${ws.excerpts.length} 条摘录、${ws.myStocks.length} 只自选股、${trashCnt} 条回收站记录</strong> 无损合并同步至云端，支持跨设备随时回溯与 Pro 会员绑定。
          </p>
          <form id="fhuc-auth-form">
            <div class="fhuc-form-row">
              <input class="fhuc-input" id="fhuc-email" type="email" required placeholder="邮箱地址 (例如 name@example.com)" />
              <input class="fhuc-input" id="fhuc-password" type="password" required minlength="6" placeholder="密码（至少 6 位）" />
              ${isReg ? '<input class="fhuc-input" id="fhuc-nickname" type="text" maxlength="32" placeholder="昵称（可选）" />' : ''}
            </div>
            <div id="fhuc-auth-err" style="color:#dc2626;font-size:12px;min-height:16px;margin-bottom:8px;"></div>
            <button class="btn primary" type="submit" style="padding:8px 18px;">${isReg ? '注册并同步本地数据' : '立即登录并同步'}</button>
          </form>
        </div>

        <div class="fhuc-grid-4">
          <div class="fhuc-stat-card"><div class="fhuc-stat-num">${ws.archives.length}</div><div class="fhuc-stat-lbl">本地年报归档</div></div>
          <div class="fhuc-stat-card"><div class="fhuc-stat-num">${ws.excerpts.length}</div><div class="fhuc-stat-lbl">本地摘录笔记</div></div>
          <div class="fhuc-stat-card"><div class="fhuc-stat-num">${ws.myStocks.length}</div><div class="fhuc-stat-lbl">本地自选股</div></div>
          <div class="fhuc-stat-card"><div class="fhuc-stat-num">${trashCnt}</div><div class="fhuc-stat-lbl">回收站 (30天保留)</div></div>
        </div>
      `;
      body.querySelector('#fhuc-sw-login').onclick = () => { ucState.authMode = 'login'; renderModalBody(); };
      body.querySelector('#fhuc-sw-reg').onclick = () => { ucState.authMode = 'register'; renderModalBody(); };
      body.querySelector('#fhuc-auth-form').onsubmit = handleAuthSubmit;
      return;
    }

    const u = ucState.user;
    const lic = u.boundLicense;
    const initial = (u.nickname || u.email || 'U').slice(0, 1).toUpperCase();
    const sessionsHtml = (u.sessions || []).map((s) => `
      <div class="fhuc-list-item" style="padding:8px 10px;">
        <div>
          <strong style="font-size:12.5px;">${escapeHtml(s.deviceName || 'Web Browser')}</strong>
          ${s.sid === ucState.currentSid ? '<span class="fhuc-badge-sync" style="margin-left:6px;">当前设备</span>' : ''}
          <div class="fhuc-item-meta">登录于 ${formatShortTime(s.createdAt)}</div>
        </div>
        <button class="btn-mini" data-revoke-sid="${escapeHtml(s.sid)}">${s.sid === ucState.currentSid ? '退出登录' : '下线'}</button>
      </div>
    `).join('');

    body.innerHTML = `
      <div class="fhuc-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
        <div style="display:flex;align-items:center;gap:12px;">
          <div class="fhuc-avatar lg" style="background:${escapeHtml(u.avatarColor || '#b45309')};">${escapeHtml(initial)}</div>
          <div>
            <div style="font-weight:700;font-size:16px;">${escapeHtml(u.nickname)}</div>
            <div class="mono" style="font-size:12px;color:var(--ink-muted);">${escapeHtml(u.email)}</div>
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn primary" id="fhuc-btn-sync-now" style="padding:6px 12px;font-size:12px;">☁ 立即云同步</button>
          <button class="btn" id="fhuc-btn-logout" style="padding:6px 12px;font-size:12px;">退出登录</button>
        </div>
      </div>

      <div class="fhuc-grid-4">
        <div class="fhuc-stat-card"><div class="fhuc-stat-num">${ws.archives.length}</div><div class="fhuc-stat-lbl">云端年报归档</div></div>
        <div class="fhuc-stat-card"><div class="fhuc-stat-num">${ws.excerpts.length}</div><div class="fhuc-stat-lbl">云端摘录笔记</div></div>
        <div class="fhuc-stat-card"><div class="fhuc-stat-num">${ws.myStocks.length}</div><div class="fhuc-stat-lbl">云端自选股</div></div>
        <div class="fhuc-stat-card"><div class="fhuc-stat-num">${trashCnt}</div><div class="fhuc-stat-lbl">回收站条目</div></div>
      </div>

      <div class="fhuc-card">
        <div class="fhuc-card-title"><span>✦ Pro 会员与激活码绑定</span></div>
        ${lic
          ? `<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
              <div>
                <span class="fhuc-badge-sync">${escapeHtml(lic.planLabelZh || 'Pro 会员')}</span>
                <span class="mono" style="margin-left:8px;font-size:12px;">${escapeHtml(lic.maskedKey)}</span>
                <div class="fhuc-item-meta">${lic.expiresAt ? `有效期至：${formatShortTime(lic.expiresAt)}` : '永久有效'}</div>
              </div>
              <button class="btn-mini" id="fhuc-unbind-lic">解除绑定</button>
            </div>`
          : `<div class="fhuc-form-row" style="margin-bottom:0;">
              <input class="fhuc-input mono" id="fhuc-license-input" placeholder="输入已有 Pro 激活码（如 FHPRO-XXXX-XXXX-XXXX）" />
              <button class="btn gold" id="fhuc-bind-lic-btn" style="padding:7px 14px;">绑定到账号</button>
            </div>`
        }
      </div>

      <div class="fhuc-card">
        <div class="fhuc-card-title"><span>⚙ 修改昵称与密码</span></div>
        <form id="fhuc-profile-form">
          <div class="fhuc-form-row">
            <input class="fhuc-input" id="fhuc-edit-nick" value="${escapeHtml(u.nickname)}" placeholder="新昵称" />
            <input class="fhuc-input" id="fhuc-cur-pwd" type="password" placeholder="当前密码（改密时填写）" />
            <input class="fhuc-input" id="fhuc-new-pwd" type="password" minlength="6" placeholder="新密码（留空则不修改）" />
          </div>
          <button class="btn" type="submit" style="padding:6px 14px;font-size:12px;">保存修改</button>
        </form>
      </div>

      <div class="fhuc-card">
        <div class="fhuc-card-title"><span>💻 活跃设备会话 (${(u.sessions || []).length})</span></div>
        ${sessionsHtml || '<div style="color:var(--ink-muted);font-size:12px;">暂无活跃会话</div>'}
      </div>
    `;

    body.querySelector('#fhuc-btn-sync-now').onclick = () => syncWorkspace('replace', false);
    body.querySelector('#fhuc-btn-logout').onclick = () => handleLogout();
    body.querySelector('#fhuc-profile-form').onsubmit = handleUpdateProfile;
    const bindBtn = body.querySelector('#fhuc-bind-lic-btn');
    if (bindBtn) bindBtn.onclick = () => handleBindLicense(false);
    const unbindBtn = body.querySelector('#fhuc-unbind-lic');
    if (unbindBtn) unbindBtn.onclick = () => handleBindLicense(true);
    body.querySelectorAll('[data-revoke-sid]').forEach((btn) => {
      btn.onclick = () => handleLogout(btn.getAttribute('data-revoke-sid'));
    });
  }

  function renderAssetsTab(body) {
    const ws = collectLocalWorkspace();
    const q = (ucState.assetQuery || '').trim().toLowerCase();
    const match = (s) => !q || String(s || '').toLowerCase().includes(q);

    const archivesHtml = (ws.archives || [])
      .map((a, idx) => ({ a, idx }))
      .filter(({ a }) => match(`${a.name} ${a.ticker} ${a.summary}`))
      .map(({ a, idx }) => `
        <div class="fhuc-list-item">
          <div>
            <span class="fhuc-type-tag">年报归档</span>
            <strong>${escapeHtml(a.name || '')} (${escapeHtml(a.ticker || '')})</strong>
            <div class="fhuc-item-meta">${escapeHtml(a.time || '')} · ${escapeHtml((a.summary || '').slice(0, 90))}</div>
          </div>
          <button class="btn-mini" data-del-archive="${idx}">移入回收站</button>
        </div>
      `).join('');

    const excerptsHtml = (ws.excerpts || [])
      .map((e, idx) => ({ e, idx }))
      .filter(({ e }) => match(`${e.name} ${e.text}`))
      .map(({ e, idx }) => `
        <div class="fhuc-list-item">
          <div>
            <span class="fhuc-type-tag">摘录</span>
            <strong>${escapeHtml(e.name || '要点')}</strong>
            <div class="fhuc-item-meta">${escapeHtml((e.text || '').slice(0, 120))}</div>
          </div>
          <button class="btn-mini" data-del-excerpt="${idx}">移入回收站</button>
        </div>
      `).join('');

    const stocksHtml = (ws.myStocks || [])
      .filter((s) => match(`${s.ticker} ${s.name} ${s.note}`))
      .map((s) => `
        <div class="fhuc-list-item">
          <div>
            <span class="fhuc-type-tag">自选股</span>
            <strong>${escapeHtml(s.name || s.ticker)}</strong> <span class="mono">${escapeHtml(s.ticker)}</span>
            <div class="fhuc-item-meta">${escapeHtml(s.note || '暂无交易笔记')}</div>
          </div>
          <button class="btn-mini" data-del-stock="${escapeHtml(s.ticker)}">移除进回收站</button>
        </div>
      `).join('');

    const customNewsHtml = (ws.newsFeed || [])
      .map((n, idx) => ({ n, idx }))
      .filter(({ n }) => match(`${n.title} ${n.summary} ${n.source}`))
      .slice(0, 15)
      .map(({ n, idx }) => `
        <div class="fhuc-list-item">
          <div>
            <span class="fhuc-type-tag">资讯</span>
            <strong>${escapeHtml(n.title || '')}</strong>
            <div class="fhuc-item-meta">${escapeHtml(n.source || '')} · ${escapeHtml(n.time || '')}</div>
          </div>
          <button class="btn-mini" data-del-news="${idx}">移入回收站</button>
        </div>
      `).join('');

    body.innerHTML = `
      <div class="fhuc-form-row" style="align-items:center;">
        <input class="fhuc-input" id="fhuc-asset-search" value="${escapeHtml(ucState.assetQuery)}" placeholder="搜索我的归档、摘录、自选股或自采资讯..." />
        ${ucState.token ? '<button class="btn primary" id="fhuc-ws-push" style="padding:7px 12px;font-size:12px;">⬆ 同步到云端</button>' : ''}
        ${ucState.token ? '<button class="btn" id="fhuc-ws-pull" style="padding:7px 12px;font-size:12px;">⬇ 从云端拉取</button>' : ''}
        <button class="btn" id="fhuc-export-json" style="padding:7px 12px;font-size:12px;">📤 导出备份</button>
        <label class="btn" style="padding:7px 12px;font-size:12px;cursor:pointer;margin:0;">
          📥 导入备份
          <input type="file" id="fhuc-import-json" accept="application/json" style="display:none;" />
        </label>
      </div>
      ${archivesHtml || excerptsHtml || stocksHtml || customNewsHtml
        ? `${archivesHtml}${excerptsHtml}${stocksHtml}${customNewsHtml}`
        : '<div style="padding:28px;text-align:center;color:var(--ink-muted);">暂无匹配的个人沉淀资产</div>'
      }
    `;

    const searchEl = body.querySelector('#fhuc-asset-search');
    if (searchEl) {
      searchEl.oninput = () => {
        ucState.assetQuery = searchEl.value;
        renderAssetsTab(body);
      };
    }
    const pushBtn = body.querySelector('#fhuc-ws-push');
    if (pushBtn) pushBtn.onclick = () => syncWorkspace('replace', false);
    const pullBtn = body.querySelector('#fhuc-ws-pull');
    if (pullBtn) pullBtn.onclick = () => pullCloudWorkspace();
    body.querySelector('#fhuc-export-json').onclick = exportPersonalBackup;
    body.querySelector('#fhuc-import-json').onchange = (e) => importPersonalBackup(e.target.files?.[0]);

    body.querySelectorAll('[data-del-archive]').forEach((btn) => {
      btn.onclick = () => { deleteArchiveAt(Number(btn.getAttribute('data-del-archive'))); renderModalBody(); };
    });
    body.querySelectorAll('[data-del-excerpt]').forEach((btn) => {
      btn.onclick = () => { deleteExcerptAt(Number(btn.getAttribute('data-del-excerpt'))); renderModalBody(); };
    });
    body.querySelectorAll('[data-del-stock]').forEach((btn) => {
      btn.onclick = () => {
        const tk = btn.getAttribute('data-del-stock');
        if (typeof window.removeMyStock === 'function') window.removeMyStock(tk);
        renderModalBody();
      };
    });
    body.querySelectorAll('[data-del-news]').forEach((btn) => {
      btn.onclick = () => deleteNewsAt(Number(btn.getAttribute('data-del-news')));
    });
  }

  function renderTrashTab(body) {
    const items = ucState.trashItems;
    const q = (ucState.trashQuery || '').trim().toLowerCase();
    const filtered = items.filter((item) => {
      if (ucState.trashFilter !== 'all' && item.type !== ucState.trashFilter) return false;
      if (q && !`${item.title} ${item.summary}`.toLowerCase().includes(q)) return false;
      return true;
    });

    const filterBtns = ['all', 'archive', 'excerpt', 'stock', 'news', 'poster', 'checklist'].map((t) => {
      const cnt = t === 'all' ? items.length : items.filter((x) => x.type === t).length;
      return `<button class="fhuc-pill ${ucState.trashFilter === t ? 'active' : ''}" data-tr-filter="${t}">${TYPE_LABELS[t]} (${cnt})</button>`;
    }).join('');

    const rowsHtml = filtered.map((item) => `
      <div class="fhuc-list-item">
        <div style="min-width:0;flex:1;">
          <div>
            <span class="fhuc-type-tag">${escapeHtml(TYPE_LABELS[item.type] || '其他')}</span>
            <strong>${escapeHtml(item.title)}</strong>
          </div>
          ${item.summary ? `<div class="fhuc-item-meta">${escapeHtml(item.summary.slice(0, 120))}</div>` : ''}
          <div class="fhuc-item-meta">删除于 ${formatShortTime(item.deletedAt)} · <span style="color:#d97706;">剩余保留 ${item.daysLeft || TRASH_RETENTION_DAYS} 天</span></div>
        </div>
        <div class="fhuc-item-actions">
          <button class="btn primary" style="padding:4px 10px;font-size:12px;" data-tr-restore="${escapeHtml(item.id)}">↩ 还原</button>
          <button class="btn-mini" style="color:#dc2626;" data-tr-del="${escapeHtml(item.id)}">彻底删除</button>
        </div>
      </div>
    `).join('');

    body.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div class="fhuc-item-meta" style="margin:0;">所有删除的归档、摘录、自选股与自采资讯均在回收站保留 <strong>30 天</strong>，支持一键还原。</div>
        <div style="display:flex;gap:6px;">
          ${filtered.length ? '<button class="btn primary" id="fhuc-tr-restore-all" style="padding:5px 10px;font-size:12px;">↩ 批量还原当前列表</button>' : ''}
          ${items.length ? '<button class="btn-mini" id="fhuc-tr-empty" style="color:#dc2626;">清空回收站</button>' : ''}
        </div>
      </div>
      <div class="fhuc-pill-row">${filterBtns}</div>
      <div class="fhuc-form-row">
        <input class="fhuc-input" id="fhuc-tr-search" value="${escapeHtml(ucState.trashQuery)}" placeholder="搜索回收站内容..." />
      </div>
      ${rowsHtml || '<div style="padding:36px;text-align:center;color:var(--ink-muted);">🗑 回收站当前为空，误删数据将自动保护在这里</div>'}
    `;

    body.querySelectorAll('[data-tr-filter]').forEach((btn) => {
      btn.onclick = () => {
        ucState.trashFilter = btn.getAttribute('data-tr-filter');
        renderTrashTab(body);
      };
    });
    const searchEl = body.querySelector('#fhuc-tr-search');
    if (searchEl) {
      searchEl.oninput = () => {
        ucState.trashQuery = searchEl.value;
        renderTrashTab(body);
      };
    }
    const restoreAllBtn = body.querySelector('#fhuc-tr-restore-all');
    if (restoreAllBtn) {
      restoreAllBtn.onclick = () => restoreTrashItems(filtered.map((x) => x.id));
    }
    const emptyBtn = body.querySelector('#fhuc-tr-empty');
    if (emptyBtn) emptyBtn.onclick = emptyTrash;

    body.querySelectorAll('[data-tr-restore]').forEach((btn) => {
      btn.onclick = () => restoreTrashItems([btn.getAttribute('data-tr-restore')]);
    });
    body.querySelectorAll('[data-tr-del]').forEach((btn) => {
      btn.onclick = () => permanentDeleteTrash(btn.getAttribute('data-tr-del'));
    });
  }

  async function renderHistoryTab(body) {
    body.innerHTML = '<div style="padding:28px;text-align:center;color:var(--ink-muted);">正在加载平台已沉淀的历史日期列表...</div>';
    try {
      const res = await fetch('/api/history/dates?limit=90', { cache: 'no-store' });
      const json = await res.json();
      const list = Array.isArray(json?.dates) ? json.dates : [];
      if (!list.length) {
        body.innerHTML = `
          <div style="padding:32px;text-align:center;color:var(--ink-muted);">
            <p>当前尚未沉淀历史日期快照。</p>
            <button class="btn primary" id="fhuc-hist-cap-now">📸 立即沉淀今日快照</button>
          </div>
        `;
        body.querySelector('#fhuc-hist-cap-now').onclick = async () => {
          if (window.FinHubHistory) await window.FinHubHistory.captureTodaySnapshot(false);
          renderHistoryTab(body);
        };
        return;
      }

      const rows = list.map((d) => {
        const s = d.summary || {};
        const badges = (d.modules || []).map((m) => `<span class="fhuc-type-tag">${escapeHtml(m)}</span>`).join('');
        const stats = [
          s.gold?.price ? `黄金 $${s.gold.price}` : '',
          s.sh?.price ? `上证 ${s.sh.price}` : '',
          s.spx?.price ? `标普 ${s.spx.price}` : '',
          s.usdcny?.rate ? `USD/CNY ${s.usdcny.rate}` : ''
        ].filter(Boolean).join(' · ');

        return `
          <div class="fhuc-list-item">
            <div>
              <strong class="mono" style="font-size:14px;">${escapeHtml(d.date)}</strong>
              <span class="fhuc-item-meta" style="margin-left:8px;">更新于 ${escapeHtml(d.updatedAt || d.date)}</span>
              <div style="margin-top:4px;">${badges}</div>
              ${stats ? `<div class="fhuc-item-meta">${escapeHtml(stats)}</div>` : ''}
            </div>
            <div class="fhuc-item-actions">
              <button class="btn primary" style="padding:4px 10px;font-size:12px;" data-jump-date="${escapeHtml(d.date)}">🕰 回看当日</button>
              <button class="btn-mini" data-cmp-date="${escapeHtml(d.date)}">⚖️ 对比今日</button>
            </div>
          </div>
        `;
      }).join('');

      body.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
          <div class="fhuc-item-meta" style="margin:0;">系统按北京时间每日自动归档全站核心行情、估值温度、资讯与资金流（保留 ${json.retentionDays || 180} 天）。</div>
          <button class="btn" id="fhuc-hist-cap-btn" style="padding:5px 10px;font-size:12px;">📸 归档今日最新快照</button>
        </div>
        ${rows}
      `;
      body.querySelector('#fhuc-hist-cap-btn').onclick = async () => {
        if (window.FinHubHistory) await window.FinHubHistory.captureTodaySnapshot(false);
        renderHistoryTab(body);
      };
      body.querySelectorAll('[data-jump-date]').forEach((btn) => {
        btn.onclick = () => {
          closeModal();
          if (window.FinHubHistory) window.FinHubHistory.switchToDate(btn.getAttribute('data-jump-date'));
        };
      });
      body.querySelectorAll('[data-cmp-date]').forEach((btn) => {
        btn.onclick = () => {
          closeModal();
          if (window.FinHubHistory) window.FinHubHistory.openCompareModal(btn.getAttribute('data-cmp-date'), 'live');
        };
      });
    } catch {
      body.innerHTML = '<div style="padding:28px;text-align:center;color:var(--ink-muted);">历史快照接口暂不可达</div>';
    }
  }

  function renderModalBody() {
    renderTabs();
    const body = document.getElementById('fhuc-body');
    if (!body) return;
    if (ucState.activeTab === 'account') renderAccountTab(body);
    else if (ucState.activeTab === 'assets') renderAssetsTab(body);
    else if (ucState.activeTab === 'trash') renderTrashTab(body);
    else if (ucState.activeTab === 'history') renderHistoryTab(body);
  }

  function renderSidebarSlot() {
    const slot = document.getElementById('fh-user-sidebar-slot');
    const trashCount = ucState.trashItems.length;
    const u = ucState.user;
    const initial = u ? (u.nickname || u.email || 'U').slice(0, 1).toUpperCase() : 'U';
    const zh = !(document.documentElement.lang || 'zh').toLowerCase().startsWith('en');

    if (slot) {
      const label = u ? u.nickname : (zh ? '用户中心' : 'Account');
      const tip = u
        ? (zh ? `${u.nickname} · 已开启跨设备云同步` : `${u.nickname} · Cloud sync active`)
        : (zh ? '登录同步 · 本地数据可一键上云' : 'Sign in to sync data across devices');
      slot.innerHTML = `
        <button type="button" class="fhuc-compact-btn" id="fhuc-open-account" title="${escapeHtml(tip)}">
          <span class="fhuc-avatar" style="background:${u ? escapeHtml(u.avatarColor || '#9A6B21') : '#6B655E'};">${escapeHtml(initial)}</span>
          <span class="fhuc-compact-name">${escapeHtml(label)}</span>
        </button>
      `;
      const accBtn = slot.querySelector('#fhuc-open-account');
      if (accBtn) accBtn.onclick = () => openModal('account');
    }

    const trashBadge = document.getElementById('fhuc-trash-badge');
    if (trashBadge) {
      trashBadge.textContent = trashCount > 0 ? String(trashCount) : '';
      trashBadge.setAttribute('data-zero', trashCount <= 0 ? 'true' : 'false');
    }
    if (window.FinHubEditorial && typeof window.FinHubEditorial.syncDockCounts === 'function') {
      window.FinHubEditorial.syncDockCounts();
    }
  }

  function init() {
    if (ucState.initialized) return;
    ucState.initialized = true;
    loadStoredSession();
    ucState.trashItems = loadLocalTrash();
    renderSidebarSlot();
    if (ucState.token) {
      refreshMe();
      refreshCloudTrash();
    }
  }

  return {
    init,
    openModal,
    closeModal,
    moveToTrash,
    restoreTrashItems,
    deleteArchiveAt,
    deleteExcerptAt,
    clearAllArchives,
    onStockRemoved,
    deleteNewsAt,
    syncWorkspace,
    scheduleCloudSync,
    exportPersonalBackup,
    renderSidebarSlot,
    getTrashCount: () => ucState.trashItems.length
  };
});
