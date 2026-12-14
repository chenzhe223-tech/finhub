import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { archiveDailySnapshot, handleHistoryRequest } from '../history-api.js';
import { handleUserRequest } from '../user-api.js';

function createMockKV() {
  const store = new Map();
  return {
    async get(key, opts) {
      if (!store.has(key)) return null;
      const val = store.get(key);
      if (opts && opts.type === 'json') return JSON.parse(val);
      return val;
    },
    async put(key, val) { store.set(key, String(val)); },
    async delete(key) { store.delete(key); }
  };
}

function createMockStorage() {
  const map = new Map();
  return {
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    setItem(k, v) { map.set(k, String(v)); },
    removeItem(k) { map.delete(k); }
  };
}

function createMockElement(tag = 'div', id = '') {
  const el = {
    tagName: tag.toUpperCase(),
    id,
    className: '',
    innerHTML: '',
    textContent: '',
    style: {},
    children: [],
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    },
    appendChild(child) { this.children.push(child); return child; },
    querySelector() { return createMockElement(); },
    querySelectorAll() { return []; },
    setAttribute() {},
    getAttribute() { return ''; }
  };
  return el;
}

async function run() {
  const env = {
    MARKET_KV: createMockKV(),
    USER_SIGNING_SECRET: 'e2e-user-secret',
    ADMIN_API_SECRET: 'e2e-admin-secret'
  };

  // Seed 2 days of history in mock KV
  await archiveDailySnapshot(env, {
    dateStr: '2026-12-13',
    market: {
      updatedAt: '2026-12-13 15:05 (GMT+8)',
      assets: { gold: { price: 2610, prevClose: 2600 }, sh: { price: 3280, prevClose: 3270 } },
      fx: { USDCNY: { rate: 7.23, prevClose: 7.22 } }
    }
  });
  await archiveDailySnapshot(env, {
    dateStr: '2026-12-14',
    market: {
      updatedAt: '2026-12-14 15:05 (GMT+8)',
      assets: { gold: { price: 2662.2, prevClose: 2610 }, sh: { price: 3312.8, prevClose: 3280 } },
      fx: { USDCNY: { rate: 7.25, prevClose: 7.23 } }
    }
  });

  // Minimal DOM + Bridge environment to exercise client modules against real backend handlers
  const byId = new Map();
  const masthead = createMockElement('header');
  const sideSlot = createMockElement('div', 'fh-user-sidebar-slot');
  byId.set('fh-user-sidebar-slot', sideSlot);

  const pageState = {
    lang: 'zh',
    updatedAt: '2026-12-14 15:05 (GMT+8)',
    source: 'Live',
    archives: [{ id: 'nvda_ar', name: '英伟达', ticker: 'NVDA', summary: 'Q3 数据中心高增', time: '2026-12-14' }],
    excerpts: [{ name: '美联储', text: '维持利率区间不变' }],
    myStocks: [{ ticker: 'NVDA', name: '英伟达', note: '核心算力龙头' }],
    newsFeed: [{ id: 'n1', title: '测试资讯', summary: '摘要' }],
    inclusiveRadar: { data: null, loaded: false },
    magazines: { items: [], updatedAt: '', sourceStatus: {}, loaded: false },
    cnDailyFlow: { data: null, loaded: false, selectedDate: '' }
  };
  const pageAssets = {
    xau: { price: 2662.2, prevClose: 2610 },
    sh: { price: 3312.8, prevClose: 3280 }
  };
  const pageFx = { USDCNY: { rate: 7.25, prevClose: 7.23 } };
  const toasts = [];

  const mockDocument = {
    head: createMockElement('head'),
    body: createMockElement('body'),
    getElementById(id) { return byId.get(id) || null; },
    querySelector(sel) { return sel === 'header.masthead' ? masthead : null; },
    createElement(tag) {
      const el = createMockElement(tag);
      const origSetId = Object.getOwnPropertyDescriptor(el, 'id');
      Object.defineProperty(el, 'id', {
        get() { return origSetId ? origSetId.value : ''; },
        set(v) {
          if (origSetId) origSetId.value = v;
          if (v) byId.set(v, el);
        }
      });
      return el;
    }
  };

  const mockFetch = async (urlStr, init = {}) => {
    const url = new URL(urlStr, 'https://finhub.test');
    const req = new Request(url.toString(), init);
    if (url.pathname.startsWith('/api/history/')) return handleHistoryRequest(req, env, url);
    if (url.pathname.startsWith('/api/user/')) return handleUserRequest(req, env, url);
    return new Response(JSON.stringify({ ok: false }), { status: 404 });
  };

  const sandbox = {
    window: null,
    document: mockDocument,
    localStorage: createMockStorage(),
    navigator: { userAgent: 'Chrome Windows' },
    fetch: mockFetch,
    console,
    setTimeout,
    clearTimeout,
    URL,
    Blob,
    confirm: () => true
  };
  sandbox.window = sandbox;
  sandbox.window.__finhubBridge = {
    getState: () => pageState,
    getAssets: () => pageAssets,
    getAiLeaders: () => [],
    getFxMap: () => pageFx,
    getLang: () => pageState.lang,
    showToast: (m) => toasts.push(m),
    renderAll: () => {},
    renderSidebarAndLayout: () => {},
    renderArchiveBody: () => {},
    renderCnDailyFlow: () => {},
    renderInclusiveRadar: () => {},
    renderMagazinesSection: () => {},
    syncAllData: () => {}
  };

  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync('public/finhub-history.js', 'utf8'), sandbox);
  vm.runInContext(fs.readFileSync('public/finhub-user-center.js', 'utf8'), sandbox);

  // --- E2E Test 1: Time-Machine switch to yesterday and restore live without mutation ---
  sandbox.FinHubHistory.init();
  await sandbox.FinHubHistory.fetchDates(false);
  assert.equal(sandbox.FinHubHistory.getState().datesCount, 2);

  await sandbox.FinHubHistory.switchToDate('2026-12-13');
  assert.equal(sandbox.FinHubHistory.getState().mode, 'history');
  assert.equal(pageAssets.xau.price, 2610, 'Gold price should switch to 2026-12-13 historical snapshot');
  assert.equal(pageAssets.sh.price, 3280);

  sandbox.FinHubHistory.backToLive(false);
  assert.equal(sandbox.FinHubHistory.getState().mode, 'live');
  assert.equal(pageAssets.xau.price, 2662.2, 'Gold price should cleanly restore to live value');
  assert.equal(pageAssets.sh.price, 3312.8);

  // --- E2E Test 2: Soft delete archive & stock -> Recycle Bin -> Restore ---
  sandbox.FinHubUserCenter.init();
  assert.equal(sandbox.FinHubUserCenter.getTrashCount(), 0);

  sandbox.FinHubUserCenter.deleteArchiveAt(0);
  assert.equal(pageState.archives.length, 0);
  assert.equal(sandbox.FinHubUserCenter.getTrashCount(), 1);

  const removedStock = pageState.myStocks.pop();
  sandbox.FinHubUserCenter.onStockRemoved(removedStock);
  assert.equal(pageState.myStocks.length, 0);
  assert.equal(sandbox.FinHubUserCenter.getTrashCount(), 2);

  // Restore both from local trash
  const storedTrash = JSON.parse(sandbox.localStorage.getItem('finhub_local_trash_v1'));
  await sandbox.FinHubUserCenter.restoreTrashItems(storedTrash.map((x) => x.id));
  assert.equal(pageState.archives.length, 1);
  assert.equal(pageState.archives[0].id, 'nvda_ar');
  assert.equal(pageState.myStocks.length, 1);
  assert.equal(pageState.myStocks[0].ticker, 'NVDA');
  assert.equal(sandbox.FinHubUserCenter.getTrashCount(), 0);

  // --- E2E Test 3: clearAllArchives moves items to trash instead of destroying ---
  sandbox.FinHubUserCenter.clearAllArchives();
  assert.equal(pageState.archives.length, 0);
  assert.equal(pageState.excerpts.length, 0);
  assert.equal(sandbox.FinHubUserCenter.getTrashCount(), 2);

  console.log('ALL CLIENT E2E UPGRADE TESTS PASSED (Time-Machine + Soft Delete + Recycle Bin Restore)');
}

run().catch((err) => {
  console.error('E2E TEST FAILED:', err);
  process.exit(1);
});
