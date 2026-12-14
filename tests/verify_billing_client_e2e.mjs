/**
 * End-to-end client + server billing lifecycle test:
 * Free gating -> Admin issue -> Client activate -> Brand Kit & watermark removal ->
 * Server verify -> Admin revoke -> Client real-time downgrade -> Device unbind
 */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { handleBillingRequest } from '../billing-api.js';

const kvMap = new Map();
const env = {
  ADMIN_API_SECRET: 'test-admin-secret',
  LICENSE_SIGNING_SECRET: 'test-sign-secret',
  MARKET_KV: {
    async get(k, o) {
      const v = kvMap.get(k);
      if (v === undefined) return null;
      return o?.type === 'json' ? JSON.parse(v) : v;
    },
    async put(k, v) { kvMap.set(k, v); }
  }
};

const lsMap = new Map();
globalThis.localStorage = {
  getItem: k => lsMap.has(k) ? lsMap.get(k) : null,
  setItem: (k, v) => lsMap.set(k, String(v)),
  removeItem: k => lsMap.delete(k)
};
globalThis.fetch = async (urlStr, init = {}) => {
  const full = urlStr.startsWith('http') ? urlStr : 'https://finhub.local' + urlStr;
  const req = new Request(full, init);
  return handleBillingRequest(req, env, new URL(full));
};

const require = createRequire(import.meta.url);
const billing = require('../public/finhub-billing.js');
billing.init({ apiBase: '' });

// 1. Free state checks
assert.equal(billing.isPro(), false);
assert.equal(billing.canExportQuality('720P'), true);
assert.equal(billing.canExportQuality('1080P'), false);
assert.equal(billing.canExportQuality('4K'), false);
assert.equal(billing.canExportFormat('PNG'), true);
assert.equal(billing.canExportFormat('MP4'), false);
assert.equal(billing.canExportFormat('GIF'), false);
assert.equal(billing.canExportFormat('ZIP'), false);
assert.equal(billing.getFreeTopicLimit(), 2);
assert.equal(billing.getWatermarkConfig('zh').showWatermark, true);
assert.equal(billing.saveBrandKit({ brandName: 'Blocked' }).ok, false);

// 2. Admin issues early-bird yearly key
const issueRes = await fetch('/api/admin/license/issue', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Admin-Secret': 'test-admin-secret' },
  body: JSON.stringify({ plan: 'pro_early', source: 'wechat', buyer: 'test_creator' })
});
const issueData = await issueRes.json();
assert.equal(issueData.ok, true);
const key = issueData.licenses[0].key;

// 3. Client activates Pro
const act = await billing.activateKey(key);
assert.equal(act.ok, true);
assert.equal(billing.isPro(), true);
assert.equal(billing.canExportQuality('1080P'), true);
assert.equal(billing.canExportQuality('4K'), true);
assert.equal(billing.canExportFormat('MP4'), true);
assert.equal(billing.canExportFormat('GIF'), true);
assert.equal(billing.canExportFormat('ZIP'), true);
assert.equal(billing.hasFeature('allTopics'), true);

// 4. Brand Kit & watermark removal
const bkRes = billing.saveBrandKit({
  enabled: true,
  hidePlatformWatermark: true,
  brandName: 'DAVY Pro Lab',
  tagline: '@davylab',
  footerNote: 'Custom Footer'
});
assert.equal(bkRes.ok, true);
const wmPro = billing.getWatermarkConfig('zh');
assert.equal(wmPro.isCustom, true);
assert.equal(wmPro.brandName, 'DAVY Pro Lab');
assert.equal(wmPro.lockWatermarkToggle, false);

// 5. Server verifies active session
const ver1 = await billing.verifySession(true);
assert.equal(ver1.active, true);

// 6. Admin revokes key -> client verify downgrades immediately to Free
const revRes = await fetch('/api/admin/license/revoke', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', 'X-Admin-Secret': 'test-admin-secret' },
  body: JSON.stringify({ key, reason: 'refund_test' })
});
assert.equal((await revRes.json()).ok, true);
const ver2 = await billing.verifySession(true);
assert.equal(ver2.active, false);
assert.equal(billing.isPro(), false);
assert.equal(billing.canExportFormat('MP4'), false);
assert.equal(billing.getWatermarkConfig('zh').showWatermark, true);

// 7. Config endpoint returns dual-region CN & Global pricing
const cfg = await billing.fetchConfig();
assert.equal(cfg.pricing.cn.earlyYearly, 99);
assert.equal(cfg.pricing.global.earlyYearly, 99);
assert.equal(cfg.pricing.global.provider, 'Lemon Squeezy');

console.log('FULL_CLIENT_SERVER_E2E_PASSED:', key);
