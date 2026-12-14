import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { handleBillingRequest } from '../billing-api.js';

// In-memory mock of Cloudflare KVNamespace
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
  ADMIN_API_SECRET: 'test-admin-secret-999',
  LICENSE_SIGNING_SECRET: 'test-signing-secret-888',
  LEMONSQUEEZY_WEBHOOK_SECRET: 'test-ls-webhook-secret-777',
  LS_CHECKOUT_YEARLY: 'https://finhub.lemonsqueezy.com/checkout/buy/demo-yearly'
};

async function req(path, { method = 'GET', headers = {}, body = null } = {}) {
  const url = new URL(`https://finhub.test${path}`);
  const init = { method, headers: { ...headers } };
  if (body !== null) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
    if (!init.headers['Content-Type']) init.headers['Content-Type'] = 'application/json';
  }
  const request = new Request(url.toString(), init);
  const res = await handleBillingRequest(request, env, url);
  const json = res.status === 204 ? null : await res.json();
  return { status: res.status, json };
}

async function run() {
  // 1. Public billing config
  const cfg = await req('/api/billing/config');
  assert.equal(cfg.status, 200);
  assert.equal(cfg.json.ok, true);
  assert.equal(cfg.json.pricing.global.checkoutReady, true);

  // 2. Admin auth rejection
  const unauth = await req('/api/admin/license/issue', {
    method: 'POST',
    headers: { 'X-Admin-Secret': 'wrong' },
    body: { plan: 'pro_yearly' }
  });
  assert.equal(unauth.status, 401);

  // 3. Issue a WeChat Pro Early-Bird license (maxDevices=2 for testing)
  const issued = await req('/api/admin/license/issue', {
    method: 'POST',
    headers: { 'X-Admin-Secret': env.ADMIN_API_SECRET },
    body: { plan: 'pro_early', maxDevices: 2, buyer: 'wx:alice' }
  });
  assert.equal(issued.status, 200);
  const key = issued.json.licenses[0].key;
  assert.match(key, /^FHPRO-[2-9A-Z]{4}-[2-9A-Z]{4}-[2-9A-Z]{4}$/);
  assert.equal(issued.json.licenses[0].expiresAt, null, 'expiresAt starts counting on first activation');

  // 4. First activation starts duration countdown & issues signed token
  const act1 = await req('/api/license/activate', {
    method: 'POST',
    body: { key: key.toLowerCase(), deviceId: 'dev_001_chrome', deviceLabel: 'Chrome/Win' }
  });
  assert.equal(act1.status, 200);
  assert.equal(act1.json.entitlement.active, true);
  assert.equal(act1.json.entitlement.tier, 'pro');
  assert.ok(act1.json.entitlement.expiresAt > Date.now() + 360 * 86400000);
  const token1 = act1.json.token;

  // 5. Verify valid token and reject tampered token
  const ver1 = await req('/api/license/verify?deviceId=dev_001_chrome', {
    headers: { Authorization: `Bearer ${token1}` }
  });
  assert.equal(ver1.json.active, true);
  const tampered = await req('/api/license/verify', {
    headers: { Authorization: `Bearer ${token1}x` }
  });
  assert.equal(tampered.json.active, false);
  assert.equal(tampered.json.code, 'INVALID_TOKEN');

  // 6. Device limit enforcement & self-deactivation
  const act2 = await req('/api/license/activate', {
    method: 'POST',
    body: { key, deviceId: 'dev_002_mac', deviceLabel: 'Safari/Mac' }
  });
  assert.equal(act2.status, 200);
  const act3 = await req('/api/license/activate', {
    method: 'POST',
    body: { key, deviceId: 'dev_003_ipad', deviceLabel: 'iPad' }
  });
  assert.equal(act3.status, 409);
  assert.equal(act3.json.code, 'DEVICE_LIMIT_REACHED');

  const deact = await req('/api/license/deactivate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token1}` },
    body: { deviceId: 'dev_001_chrome' }
  });
  assert.equal(deact.status, 200);
  assert.equal(deact.json.devicesUsed, 1);

  const act3Retry = await req('/api/license/activate', {
    method: 'POST',
    body: { key, deviceId: 'dev_003_ipad', deviceLabel: 'iPad' }
  });
  assert.equal(act3Retry.status, 200);

  // 7. Admin revoke immediately invalidates active session token on verify
  const rev = await req('/api/admin/license/revoke', {
    method: 'POST',
    headers: { 'X-Admin-Secret': env.ADMIN_API_SECRET },
    body: { key, reason: 'test_revoke' }
  });
  assert.equal(rev.status, 200);
  const verAfterRevoke = await req('/api/license/verify', {
    headers: { Authorization: `Bearer ${act2.json.token}` }
  });
  assert.equal(verAfterRevoke.json.active, false);
  assert.equal(verAfterRevoke.json.code, 'REVOKED');

  // 8. Lemon Squeezy Webhook: reject invalid signature
  const lsPayloadObj = {
    meta: { event_name: 'license_key_created' },
    data: {
      id: '9001',
      type: 'license-keys',
      attributes: {
        key: 'LSKEY-ABCD-EFGH-1234',
        order_id: 55501,
        user_email: 'global@example.com',
        variant_name: 'FinHub Pro Yearly',
        status: 'active'
      }
    }
  };
  const lsRaw = JSON.stringify(lsPayloadObj);
  const badSig = await req('/api/webhook/lemonsqueezy', {
    method: 'POST',
    headers: { 'X-Signature': 'deadbeef' },
    body: lsRaw
  });
  assert.equal(badSig.status, 401);

  // 9. Lemon Squeezy Webhook: valid signature provisions key & user activates it
  const goodSigHex = crypto.createHmac('sha256', env.LEMONSQUEEZY_WEBHOOK_SECRET).update(lsRaw).digest('hex');
  const lsOk = await req('/api/webhook/lemonsqueezy', {
    method: 'POST',
    headers: { 'X-Signature': goodSigHex },
    body: lsRaw
  });
  assert.equal(lsOk.status, 200);
  assert.equal(lsOk.json.key, 'LSKEY-ABCD-EFGH-1234');

  const actLs = await req('/api/license/activate', {
    method: 'POST',
    body: { key: 'LSKEY-ABCD-EFGH-1234', deviceId: 'dev_global_1' }
  });
  assert.equal(actLs.status, 200);
  assert.equal(actLs.json.entitlement.source, 'lemonsqueezy');

  // 10. Lemon Squeezy order_refunded revokes the synced license key
  const refundRaw = JSON.stringify({
    meta: { event_name: 'order_refunded' },
    data: { id: '55501', type: 'orders', attributes: { order_id: 55501 } }
  });
  const refundSig = crypto.createHmac('sha256', env.LEMONSQUEEZY_WEBHOOK_SECRET).update(refundRaw).digest('hex');
  const lsRefund = await req('/api/webhook/lemonsqueezy', {
    method: 'POST',
    headers: { 'X-Signature': refundSig },
    body: refundRaw
  });
  assert.equal(lsRefund.status, 200);
  assert.equal(lsRefund.json.status, 'revoked');

  const verLsAfterRefund = await req('/api/license/verify', {
    headers: { Authorization: `Bearer ${actLs.json.token}` }
  });
  assert.equal(verLsAfterRefund.json.active, false);

  // 11. Admin password unlock (fallback to ADMIN_API_SECRET) + verify
  const badAdminUnlock = await req('/api/admin/unlock', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '203.0.113.10' },
    body: { password: 'wrong-password', deviceId: 'dev_admin_1' }
  });
  assert.equal(badAdminUnlock.status, 401);
  assert.equal(badAdminUnlock.json.code, 'INVALID_ADMIN_PASSWORD');

  const okAdminUnlock = await req('/api/admin/unlock', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '203.0.113.10' },
    body: { password: env.ADMIN_API_SECRET, deviceId: 'dev_admin_1' }
  });
  assert.equal(okAdminUnlock.status, 200);
  assert.equal(okAdminUnlock.json.ok, true);
  assert.equal(okAdminUnlock.json.entitlement.isAdmin, true);
  assert.equal(okAdminUnlock.json.entitlement.tier, 'studio');
  assert.equal(okAdminUnlock.json.entitlement.features.allTopics, true);
  assert.equal(okAdminUnlock.json.entitlement.features.hdExport, true);
  assert.equal(okAdminUnlock.json.entitlement.features.brandKit, true);

  const verAdmin = await req('/api/license/verify?deviceId=dev_admin_1', {
    headers: { Authorization: `Bearer ${okAdminUnlock.json.token}` }
  });
  assert.equal(verAdmin.status, 200);
  assert.equal(verAdmin.json.active, true);
  assert.equal(verAdmin.json.entitlement.isAdmin, true);

  // 12. Setting/rotating dedicated ADMIN_PASSCODE invalidates previous admin session token
  env.ADMIN_PASSCODE = 'dedicated-owner-pass-2026';
  const verAdminRotated = await req('/api/license/verify?deviceId=dev_admin_1', {
    headers: { Authorization: `Bearer ${okAdminUnlock.json.token}` }
  });
  assert.equal(verAdminRotated.json.active, false);
  assert.equal(verAdminRotated.json.code, 'ADMIN_PASSWORD_ROTATED');

  const okAdminNewPass = await req('/api/admin/unlock', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '203.0.113.10' },
    body: { password: env.ADMIN_PASSCODE, deviceId: 'dev_admin_1' }
  });
  assert.equal(okAdminNewPass.status, 200);
  assert.equal(okAdminNewPass.json.entitlement.isAdmin, true);

  // 13. Admin sign-out via /api/license/deactivate
  const adminSignOut = await req('/api/license/deactivate', {
    method: 'POST',
    headers: { Authorization: `Bearer ${okAdminNewPass.json.token}` },
    body: { deviceId: 'dev_admin_1' }
  });
  assert.equal(adminSignOut.status, 200);
  assert.equal(adminSignOut.json.deactivated, true);
  assert.equal(adminSignOut.json.isAdmin, true);

  // 14. Admin unlock rate limiting after 10 consecutive failed attempts from same IP
  for (let i = 0; i < 10; i++) {
    const attempt = await req('/api/admin/unlock', {
      method: 'POST',
      headers: { 'CF-Connecting-IP': '198.51.100.77' },
      body: { password: `wrong-${i}`, deviceId: 'dev_attacker' }
    });
    assert.equal(attempt.status, 401);
  }
  const blockedAttempt = await req('/api/admin/unlock', {
    method: 'POST',
    headers: { 'CF-Connecting-IP': '198.51.100.77' },
    body: { password: env.ADMIN_PASSCODE, deviceId: 'dev_attacker' }
  });
  assert.equal(blockedAttempt.status, 429);
  assert.equal(blockedAttempt.json.code, 'RATE_LIMITED');

  console.log('ALL 14 BILLING API TESTS PASSED.');
}

run().catch(err => {
  console.error('TEST FAILED:', err);
  process.exit(1);
});
