import assert from 'node:assert/strict';
import { handleBillingRequest } from '../billing-api.js';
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
    async put(key, val) {
      store.set(key, String(val));
    },
    async delete(key) {
      store.delete(key);
    }
  };
}

const env = {
  MARKET_KV: createMockKV(),
  ADMIN_API_SECRET: 'test-admin-secret-001',
  LICENSE_SIGNING_SECRET: 'test-sign-secret-002',
  USER_SIGNING_SECRET: 'test-user-secret-003'
};

async function callApi(handler, path, { method = 'GET', headers = {}, body = null } = {}) {
  const url = new URL(`https://finhub.test${path}`);
  const init = { method, headers: { ...headers } };
  if (body !== null) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
    if (!init.headers['Content-Type']) init.headers['Content-Type'] = 'application/json';
  }
  const request = new Request(url.toString(), init);
  const res = await handler(request, env, url);
  const json = res.status === 204 ? null : await res.json();
  return { status: res.status, json };
}

async function run() {
  // 1. Register user
  const reg = await callApi(handleUserRequest, '/api/user/register', {
    method: 'POST',
    body: { email: 'Alice@Example.com', password: 'Password123!', nickname: 'Alice' }
  });
  assert.equal(reg.status, 201);
  assert.equal(reg.json.ok, true);
  assert.equal(reg.json.user.email, 'alice@example.com');
  assert.ok(reg.json.token);
  let token = reg.json.token;

  // Duplicate email rejected
  const dup = await callApi(handleUserRequest, '/api/user/register', {
    method: 'POST',
    body: { email: 'alice@example.com', password: 'Password123!' }
  });
  assert.equal(dup.status, 409);

  // 2. Login failure & success
  const badLogin = await callApi(handleUserRequest, '/api/user/login', {
    method: 'POST',
    body: { email: 'alice@example.com', password: 'wrong-password' }
  });
  assert.equal(badLogin.status, 401);

  const login = await callApi(handleUserRequest, '/api/user/login', {
    method: 'POST',
    body: { email: 'alice@example.com', password: 'Password123!', deviceName: 'Desktop Chrome' }
  });
  assert.equal(login.status, 200);
  assert.equal(login.json.user.sessions.length, 2);
  token = login.json.token;

  const authHeader = () => ({ Authorization: `Bearer ${token}` });

  // 3. Issue a Pro License via billing-api and bind to user account
  const issued = await callApi(handleBillingRequest, '/api/admin/license/issue', {
    method: 'POST',
    headers: { 'X-Admin-Secret': env.ADMIN_API_SECRET },
    body: { plan: 'pro_yearly', note: 'test-user-bind' }
  });
  assert.equal(issued.status, 200);
  const licKey = issued.json.licenses[0].key;

  const bindRes = await callApi(handleUserRequest, '/api/user/bind-license', {
    method: 'POST',
    headers: authHeader(),
    body: { licenseKey: licKey }
  });
  assert.equal(bindRes.status, 200);
  assert.equal(bindRes.json.boundLicense.active, true);
  assert.equal(bindRes.json.boundLicense.tier, 'pro');

  // 4. Workspace save & merge deduplication
  const putWs1 = await callApi(handleUserRequest, '/api/user/workspace', {
    method: 'PUT',
    headers: authHeader(),
    body: {
      mode: 'replace',
      workspace: {
        archives: [{ id: 'a1', title: '黄金周报', time: '2026-12-13' }],
        excerpts: [{ id: 'e1', text: '美联储维持利率不变' }],
        myStocks: [{ ticker: 'NVDA', name: '英伟达' }],
        preTradeHistory: { '2026-12-13': { trend: true } },
        theme: 'ft'
      }
    }
  });
  assert.equal(putWs1.status, 200);
  assert.equal(putWs1.json.workspace.archives.length, 1);

  const mergeWs = await callApi(handleUserRequest, '/api/user/workspace', {
    method: 'PUT',
    headers: authHeader(),
    body: {
      mode: 'merge',
      workspace: {
        archives: [
          { id: 'a1', title: '黄金周报', time: '2026-12-13' },
          { id: 'a2', title: 'AI 算力季报', time: '2026-12-14' }
        ],
        myStocks: [{ ticker: 'NVDA', name: '英伟达' }, { ticker: 'AAPL', name: '苹果' }],
        preTradeHistory: { '2026-12-14': { risk: true } }
      }
    }
  });
  assert.equal(mergeWs.status, 200);
  assert.equal(mergeWs.json.workspace.archives.length, 2);
  assert.equal(mergeWs.json.workspace.myStocks.length, 2);
  assert.ok(mergeWs.json.workspace.preTradeHistory['2026-12-13']);
  assert.ok(mergeWs.json.workspace.preTradeHistory['2026-12-14']);

  // 5. Recycle Bin: push -> list -> restore -> delete
  const pushTrash = await callApi(handleUserRequest, '/api/user/trash', {
    method: 'POST',
    headers: authHeader(),
    body: {
      items: [
        { type: 'archive', title: '误删的深度研报', payload: { id: 'a_del', title: '误删的深度研报' } },
        { type: 'stock', title: 'TSLA 特斯拉', payload: { ticker: 'TSLA', name: '特斯拉' } }
      ]
    }
  });
  assert.equal(pushTrash.status, 201);
  assert.equal(pushTrash.json.total, 2);
  const trashId1 = pushTrash.json.added[0].id;
  const trashId2 = pushTrash.json.added[1].id;

  const listTrash = await callApi(handleUserRequest, '/api/user/trash?type=archive', {
    headers: authHeader()
  });
  assert.equal(listTrash.status, 200);
  assert.equal(listTrash.json.items.length, 1);
  assert.equal(listTrash.json.items[0].daysLeft, 30);

  // Restore archive item back into cloud workspace
  const restoreRes = await callApi(handleUserRequest, '/api/user/trash/restore', {
    method: 'POST',
    headers: authHeader(),
    body: { id: trashId1 }
  });
  assert.equal(restoreRes.status, 200);
  assert.equal(restoreRes.json.restoredCount, 1);
  assert.equal(restoreRes.json.trashTotal, 1);
  assert.ok(restoreRes.json.workspace.archives.some((a) => a.id === 'a_del'));

  // Permanently delete remaining trash item
  const delRes = await callApi(handleUserRequest, `/api/user/trash?id=${encodeURIComponent(trashId2)}`, {
    method: 'DELETE',
    headers: authHeader()
  });
  assert.equal(delRes.status, 200);
  assert.equal(delRes.json.total, 0);

  // 6. Profile update + password change invalidates old token & issues new token
  const oldToken = token;
  const patchRes = await callApi(handleUserRequest, '/api/user/profile', {
    method: 'PATCH',
    headers: authHeader(),
    body: { nickname: 'Alice Pro', currentPassword: 'Password123!', newPassword: 'NewPassword456!' }
  });
  assert.equal(patchRes.status, 200);
  assert.equal(patchRes.json.user.nickname, 'Alice Pro');
  assert.ok(patchRes.json.token);
  token = patchRes.json.token;

  const oldMe = await callApi(handleUserRequest, '/api/user/me', {
    headers: { Authorization: `Bearer ${oldToken}` }
  });
  assert.equal(oldMe.status, 401);

  const newMe = await callApi(handleUserRequest, '/api/user/me', {
    headers: authHeader()
  });
  assert.equal(newMe.status, 200);
  assert.equal(newMe.json.user.boundLicense.active, true);
  assert.equal(newMe.json.stats.archivesCount, 3);

  // 7. Logout revokes session
  const logoutRes = await callApi(handleUserRequest, '/api/user/logout', {
    method: 'POST',
    headers: authHeader(),
    body: {}
  });
  assert.equal(logoutRes.status, 200);

  const afterLogout = await callApi(handleUserRequest, '/api/user/me', {
    headers: authHeader()
  });
  assert.equal(afterLogout.status, 401);

  console.log('ALL USER CENTER & RECYCLE BIN API TESTS PASSED (7 suites verified)');
}

run().catch((err) => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
