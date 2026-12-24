// FinHub Commercialization & Entitlement Engine (Cloudflare Workers + KV)
// Supports dual-channel monetization:
//   - CN: WeChat Pay QR + Admin-issued License Keys
//   - Global: Lemon Squeezy MoR Checkout + Webhook-synced License Keys

const KEY_PREFIX = 'lic:key:';
const LS_ORDER_PREFIX = 'lic:ls_order:';
const LS_SUB_PREFIX = 'lic:ls_sub:';
const INDEX_KEY = 'lic:index';
const MAX_INDEX_ITEMS = 500;
const ADMIN_RL_PREFIX = 'adm:rl:';
const ADMIN_RL_MAX_FAILS = 10;
const ADMIN_RL_WINDOW_SEC = 900;

// Avoid ambiguous characters (0/O, 1/I/L) for smooth manual typing on mobile/desktop
const KEY_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

const PLAN_PRESETS = {
  pro_monthly:  { tier: 'pro',    durationDays: 31,   maxDevices: 3, labelZh: 'Pro 创作月卡',   labelEn: 'Pro Monthly' },
  pro_yearly:   { tier: 'pro',    durationDays: 366,  maxDevices: 3, labelZh: 'Pro 创作年卡',   labelEn: 'Pro Yearly' },
  pro_early:    { tier: 'pro',    durationDays: 366,  maxDevices: 3, labelZh: 'Pro 早鸟年卡',   labelEn: 'Pro Early-Bird Yearly' },
  pro_lifetime: { tier: 'pro',    durationDays: null, maxDevices: 5, labelZh: 'Pro 创始永久版', labelEn: 'Pro Lifetime' },
  studio_yearly:{ tier: 'studio', durationDays: 366,  maxDevices: 10, labelZh: 'Studio 团队年卡', labelEn: 'Studio Team Yearly' }
};

export const TIER_FEATURES = {
  free: {
    hdExport: false,
    videoExport: false,
    gifExport: false,
    removeWatermark: false,
    brandKit: false,
    bundleZip: false,
    allTopics: false,
    maxExportQuality: '720P',
    freeTopicLimit: 2
  },
  pro: {
    hdExport: true,
    videoExport: true,
    gifExport: true,
    removeWatermark: true,
    brandKit: true,
    bundleZip: true,
    allTopics: true,
    maxExportQuality: '4K',
    freeTopicLimit: 999
  },
  studio: {
    hdExport: true,
    videoExport: true,
    gifExport: true,
    removeWatermark: true,
    brandKit: true,
    bundleZip: true,
    allTopics: true,
    multiBrandPresets: true,
    maxExportQuality: '4K',
    freeTopicLimit: 999
  }
};

function corsHeaders(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Admin-Secret, X-Signature',
    'Cache-Control': 'no-store',
    ...extra
  };
}

function jsonResponse(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: corsHeaders({
      'Content-Type': 'application/json; charset=utf-8',
      ...extraHeaders
    })
  });
}

export function normalizeLicenseKey(raw) {
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

export function maskLicenseKey(key) {
  const k = normalizeLicenseKey(key);
  if (k.length <= 8) return k.slice(0, 2) + '****';
  return `${k.slice(0, 6)}****${k.slice(-4)}`;
}

export async function lookupLicenseSummary(env, rawKey) {
  if (!env?.MARKET_KV) return null;
  const key = normalizeLicenseKey(rawKey);
  if (!key) return null;
  const record = await env.MARKET_KV.get(`${KEY_PREFIX}${key}`, { type: 'json' });
  if (!record) return null;
  const expired = Boolean(record.expiresAt && Date.now() > Date.parse(record.expiresAt));
  const revoked = record.status === 'revoked';
  const active = !expired && !revoked && record.status !== 'inactive';
  const tier = active ? (record.tier || 'pro') : 'free';
  return {
    key,
    maskedKey: maskLicenseKey(key),
    active,
    revoked,
    expired,
    tier,
    plan: record.plan || '',
    planLabelZh: record.planLabelZh || (active ? 'Pro 会员' : '已失效'),
    planLabelEn: record.planLabelEn || (active ? 'Pro Member' : 'Inactive'),
    expiresAt: record.expiresAt || null,
    features: TIER_FEATURES[tier] || TIER_FEATURES.free
  };
}

export function generateLicenseKey(prefix = 'FHPRO') {
  const bytes = new Uint8Array(12);
  crypto.getRandomValues(bytes);
  let chars = '';
  for (let i = 0; i < bytes.length; i++) {
    chars += KEY_ALPHABET[bytes[i] % KEY_ALPHABET.length];
  }
  return `${prefix}-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}`;
}

function timingSafeEqualStr(a, b) {
  const enc = new TextEncoder();
  const ab = enc.encode(String(a || ''));
  const bb = enc.encode(String(b || ''));
  const len = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < len; i++) {
    diff |= (ab[i] || 0) ^ (bb[i] || 0);
  }
  return diff === 0;
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
  const pad = '='.repeat((4 - (str.length % 4)) % 4);
  const b64 = (str + pad).replace(/-/g, '+').replace(/_/g, '/');
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function bytesToHex(bytes) {
  return Array.from(bytes).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function hmacSha256Bytes(secret, message) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return new Uint8Array(sig);
}

function getSigningSecret(env) {
  return env?.LICENSE_SIGNING_SECRET || env?.ADMIN_API_SECRET || 'finhub-dev-fallback-signing-key-change-me';
}

async function signSessionToken(payloadObj, env) {
  const enc = new TextEncoder();
  const payloadB64 = bytesToBase64Url(enc.encode(JSON.stringify(payloadObj)));
  const body = `v1.${payloadB64}`;
  const sigBytes = await hmacSha256Bytes(getSigningSecret(env), body);
  return `${body}.${bytesToBase64Url(sigBytes)}`;
}

async function verifySessionToken(token, env) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'v1') return null;
  const body = `${parts[0]}.${parts[1]}`;
  const expectedSig = bytesToBase64Url(await hmacSha256Bytes(getSigningSecret(env), body));
  if (!timingSafeEqualStr(parts[2], expectedSig)) return null;
  try {
    const jsonStr = new TextDecoder().decode(base64UrlToBytes(parts[1]));
    return JSON.parse(jsonStr);
  } catch {
    return null;
  }
}

function extractBearerToken(request) {
  const auth = request.headers.get('Authorization') || '';
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : '';
}

function verifyAdminAuth(request, env) {
  const configured = (env?.ADMIN_API_SECRET || '').trim();
  if (!configured) {
    return { ok: false, status: 503, error: 'ADMIN_API_SECRET is not configured on Worker' };
  }
  const supplied = (request.headers.get('X-Admin-Secret') || extractBearerToken(request) || '').trim();
  if (!supplied || !timingSafeEqualStr(supplied, configured)) {
    return { ok: false, status: 401, error: 'Unauthorized admin request' };
  }
  return { ok: true };
}

function getAdminPasscode(env) {
  return (env?.ADMIN_PASSCODE || env?.ADMIN_API_SECRET || '').trim();
}

async function getAdminPasscodeVersion(passcode) {
  const enc = new TextEncoder();
  const digest = await crypto.subtle.digest('SHA-256', enc.encode(`finhub-admin-pv:${passcode}`));
  return bytesToHex(new Uint8Array(digest)).slice(0, 16);
}

function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  const xff = request.headers.get('X-Forwarded-For');
  const raw = cfIp || (xff ? xff.split(',')[0] : '') || 'unknown';
  return String(raw).trim().slice(0, 64) || 'unknown';
}

function buildAdminEntitlement(activatedAt = null) {
  return {
    active: true,
    tier: 'studio',
    plan: 'admin_master',
    planLabelZh: '管理员全量版',
    planLabelEn: 'Admin Master',
    status: 'active',
    source: 'admin_passcode',
    isAdmin: true,
    maskedKey: 'ADMIN-MASTER',
    activatedAt: activatedAt || Date.now(),
    expiresAt: null,
    isLifetime: true,
    devicesUsed: 1,
    maxDevices: 999,
    features: TIER_FEATURES.studio
  };
}

function buildEntitlement(record) {
  const now = Date.now();
  const isExpired = Boolean(record?.expiresAt && now > record.expiresAt);
  const isActive = Boolean(record && record.status === 'active' && !isExpired);
  const tier = isActive ? (record.tier || 'pro') : 'free';
  const preset = PLAN_PRESETS[record?.plan] || null;
  return {
    active: isActive,
    tier,
    plan: isActive ? (record.plan || 'pro_yearly') : 'free',
    planLabelZh: isActive ? (preset?.labelZh || 'Pro 创作版') : '免费版',
    planLabelEn: isActive ? (preset?.labelEn || 'Pro Creator') : 'Free',
    status: !record ? 'none' : (record.status === 'revoked' ? 'revoked' : (isExpired ? 'expired' : 'active')),
    source: record?.source || null,
    maskedKey: record?.key ? maskLicenseKey(record.key) : null,
    activatedAt: record?.activatedAt || null,
    expiresAt: record?.expiresAt || null,
    isLifetime: Boolean(isActive && !record?.expiresAt),
    devicesUsed: Array.isArray(record?.devices) ? record.devices.length : 0,
    maxDevices: record?.maxDevices || 3,
    features: TIER_FEATURES[tier] || TIER_FEATURES.free
  };
}

async function appendIndexEntry(kv, record) {
  try {
    const list = (await kv.get(INDEX_KEY, { type: 'json' })) || [];
    const entry = {
      key: record.key,
      plan: record.plan,
      tier: record.tier,
      source: record.source,
      status: record.status,
      buyer: record.buyer || '',
      createdAt: record.createdAt,
      expiresAt: record.expiresAt
    };
    const filtered = list.filter(item => item && item.key !== record.key);
    filtered.unshift(entry);
    await kv.put(INDEX_KEY, JSON.stringify(filtered.slice(0, MAX_INDEX_ITEMS)));
  } catch (e) {
    console.error('appendIndexEntry failed:', e?.message);
  }
}

async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

function inferPlanFromVariantName(name = '') {
  const s = String(name).toLowerCase();
  if (s.includes('studio') || s.includes('team')) return 'studio_yearly';
  if (s.includes('lifetime') || s.includes('founder')) return 'pro_lifetime';
  if (s.includes('early')) return 'pro_early';
  if (s.includes('month')) return 'pro_monthly';
  return 'pro_yearly';
}

async function handleBillingConfig(env) {
  const lsMonthly = (env?.LS_CHECKOUT_MONTHLY || '').trim();
  const lsYearly = (env?.LS_CHECKOUT_YEARLY || '').trim();
  const lsEarly = (env?.LS_CHECKOUT_EARLY || '').trim();
  const lsLifetime = (env?.LS_CHECKOUT_LIFETIME || '').trim();
  return jsonResponse({
    ok: true,
    brand: {
      cnChannelName: env?.CN_CHANNEL_NAME || 'DAVYLAB 公众号 / 视频号',
      cnSupportWechat: env?.CN_SUPPORT_WECHAT || 'DAVYLAB',
      wechatPayQrUrl: env?.WECHAT_PAY_QR_URL || '/assets/wechat-pay-qr.png',
      mpQrUrl: env?.DAVYLAB_MP_QR_URL || '/assets/davylab-mp-qr.png',
      globalSupportEmail: env?.GLOBAL_SUPPORT_EMAIL || 'support@davylab.io'
    },
    pricing: {
      cn: {
        currency: 'CNY',
        symbol: '¥',
        monthly: 29,
        yearly: 199,
        earlyYearly: 99,
        lifetime: 399
      },
      global: {
        currency: 'USD',
        symbol: '$',
        monthly: 19,
        yearly: 149,
        earlyYearly: 99,
        lifetime: 249,
        provider: 'Lemon Squeezy',
        checkoutUrls: {
          pro_monthly: lsMonthly,
          pro_yearly: lsYearly,
          pro_early: lsEarly,
          pro_lifetime: lsLifetime
        },
        checkoutReady: Boolean(lsMonthly || lsYearly || lsEarly || lsLifetime)
      }
    }
  });
}

async function handleLicenseActivate(request, env) {
  if (!env?.MARKET_KV) {
    return jsonResponse({ ok: false, code: 'KV_UNAVAILABLE', error: 'Storage binding MARKET_KV unavailable' }, 503);
  }
  const body = await readJsonBody(request);
  const rawKey = body?.key;
  const deviceId = String(body?.deviceId || '').trim().slice(0, 128);
  const deviceLabel = String(body?.deviceLabel || 'Web Browser').trim().slice(0, 80);

  const key = normalizeLicenseKey(rawKey);
  if (!key || key.length < 8) {
    return jsonResponse({ ok: false, code: 'INVALID_KEY_FORMAT', error: 'Invalid license key format' }, 400);
  }
  if (!deviceId || deviceId.length < 6) {
    return jsonResponse({ ok: false, code: 'MISSING_DEVICE_ID', error: 'Missing device identifier' }, 400);
  }

  const record = await env.MARKET_KV.get(`${KEY_PREFIX}${key}`, { type: 'json' });
  if (!record) {
    return jsonResponse({ ok: false, code: 'KEY_NOT_FOUND', error: 'License key not found' }, 404);
  }
  if (record.status === 'revoked') {
    return jsonResponse({ ok: false, code: 'KEY_REVOKED', error: 'This license key has been revoked' }, 403);
  }

  const now = Date.now();
  // Start countdown from first activation when durationDays is set and expiresAt is not fixed
  if (!record.activatedAt) {
    record.activatedAt = now;
    if (!record.expiresAt && Number(record.durationDays) > 0) {
      record.expiresAt = now + Number(record.durationDays) * 86400 * 1000;
    }
  }

  if (record.expiresAt && now > record.expiresAt) {
    record.status = 'expired';
    await env.MARKET_KV.put(`${KEY_PREFIX}${key}`, JSON.stringify(record));
    return jsonResponse({
      ok: false,
      code: 'KEY_EXPIRED',
      error: 'License key has expired',
      entitlement: buildEntitlement(record)
    }, 403);
  }

  if (!Array.isArray(record.devices)) record.devices = [];
  const maxDevices = Number(record.maxDevices) || 3;
  const existing = record.devices.find(d => d.id === deviceId);
  if (existing) {
    existing.lastSeenAt = now;
    existing.label = deviceLabel || existing.label;
  } else {
    if (record.devices.length >= maxDevices) {
      return jsonResponse({
        ok: false,
        code: 'DEVICE_LIMIT_REACHED',
        error: `Device activation limit reached (${record.devices.length}/${maxDevices})`,
        devicesUsed: record.devices.length,
        maxDevices
      }, 409);
    }
    record.devices.push({
      id: deviceId,
      label: deviceLabel,
      activatedAt: now,
      lastSeenAt: now
    });
  }

  await env.MARKET_KV.put(`${KEY_PREFIX}${key}`, JSON.stringify(record));
  await appendIndexEntry(env.MARKET_KV, record);

  const token = await signSessionToken({
    k: key,
    d: deviceId,
    t: record.tier || 'pro',
    iat: now
  }, env);

  return jsonResponse({
    ok: true,
    token,
    entitlement: buildEntitlement(record)
  });
}

async function handleLicenseVerify(request, env, url) {
  const token = extractBearerToken(request) || (url.searchParams.get('token') || '').trim();
  const deviceId = (url.searchParams.get('deviceId') || '').trim();
  if (!token) {
    return jsonResponse({ ok: true, active: false, code: 'NO_TOKEN', entitlement: buildEntitlement(null) });
  }

  const payload = await verifySessionToken(token, env);
  if (!payload || (!payload.k && payload.role !== 'admin')) {
    return jsonResponse({ ok: true, active: false, code: 'INVALID_TOKEN', entitlement: buildEntitlement(null) });
  }
  if (deviceId && payload.d && payload.d !== deviceId) {
    return jsonResponse({ ok: true, active: false, code: 'DEVICE_MISMATCH', entitlement: buildEntitlement(null) });
  }

  if (payload.role === 'admin') {
    const configured = getAdminPasscode(env);
    if (!configured) {
      return jsonResponse({ ok: true, active: false, code: 'ADMIN_NOT_CONFIGURED', entitlement: buildEntitlement(null) });
    }
    const expectedPv = await getAdminPasscodeVersion(configured);
    if (!payload.pv || !timingSafeEqualStr(payload.pv, expectedPv)) {
      return jsonResponse({ ok: true, active: false, code: 'ADMIN_PASSWORD_ROTATED', entitlement: buildEntitlement(null) });
    }
    return jsonResponse({
      ok: true,
      active: true,
      code: 'ACTIVE',
      entitlement: buildAdminEntitlement(payload.iat)
    });
  }

  if (!env?.MARKET_KV) {
    return jsonResponse({ ok: false, code: 'KV_UNAVAILABLE', error: 'Storage unavailable' }, 503);
  }

  const record = await env.MARKET_KV.get(`${KEY_PREFIX}${payload.k}`, { type: 'json' });
  if (!record) {
    return jsonResponse({ ok: true, active: false, code: 'KEY_NOT_FOUND', entitlement: buildEntitlement(null) });
  }

  const stillBound = !payload.d || (Array.isArray(record.devices) && record.devices.some(d => d.id === payload.d));
  if (!stillBound) {
    return jsonResponse({ ok: true, active: false, code: 'DEVICE_DEACTIVATED', entitlement: buildEntitlement(null) });
  }

  const ent = buildEntitlement(record);
  return jsonResponse({
    ok: true,
    active: ent.active,
    code: ent.active ? 'ACTIVE' : (ent.status || 'INACTIVE').toUpperCase(),
    entitlement: ent
  });
}

async function handleAdminUnlock(request, env) {
  const configured = getAdminPasscode(env);
  if (!configured) {
    return jsonResponse({
      ok: false,
      code: 'ADMIN_NOT_CONFIGURED',
      error: 'Admin password is not configured on Worker'
    }, 503);
  }

  const now = Date.now();
  const ip = getClientIp(request);
  const rlKey = `${ADMIN_RL_PREFIX}${ip}`;
  let rlState = null;

  if (env?.MARKET_KV) {
    try {
      rlState = await env.MARKET_KV.get(rlKey, { type: 'json' });
      if (rlState && Number(rlState.fails) >= ADMIN_RL_MAX_FAILS && Number(rlState.resetAt) > now) {
        const retryAfterSec = Math.max(1, Math.ceil((Number(rlState.resetAt) - now) / 1000));
        return jsonResponse({
          ok: false,
          code: 'RATE_LIMITED',
          error: 'Too many failed attempts. Please try again later.',
          retryAfterSec
        }, 429, { 'Retry-After': String(retryAfterSec) });
      }
    } catch {
      // Ignore rate-limit read error
    }
  }

  const body = await readJsonBody(request);
  const supplied = String(body?.password || '').trim();
  const deviceId = String(body?.deviceId || 'admin-web').trim().slice(0, 128) || 'admin-web';

  if (!supplied || !timingSafeEqualStr(supplied, configured)) {
    if (env?.MARKET_KV) {
      try {
        const prevFails = (rlState && Number(rlState.resetAt) > now) ? Number(rlState.fails) || 0 : 0;
        const nextResetAt = (rlState && Number(rlState.resetAt) > now)
          ? Number(rlState.resetAt)
          : (now + ADMIN_RL_WINDOW_SEC * 1000);
        await env.MARKET_KV.put(
          rlKey,
          JSON.stringify({ fails: prevFails + 1, resetAt: nextResetAt }),
          { expirationTtl: ADMIN_RL_WINDOW_SEC }
        );
      } catch {
        // Ignore rate-limit write error
      }
    }
    return jsonResponse({
      ok: false,
      code: 'INVALID_ADMIN_PASSWORD',
      error: 'Invalid admin password'
    }, 401);
  }

  if (env?.MARKET_KV && rlState) {
    try {
      await env.MARKET_KV.delete(rlKey);
    } catch {
      // Ignore
    }
  }

  const pv = await getAdminPasscodeVersion(configured);
  const token = await signSessionToken({
    role: 'admin',
    k: 'ADMIN',
    d: deviceId,
    t: 'studio',
    pv,
    iat: now
  }, env);

  return jsonResponse({
    ok: true,
    token,
    entitlement: buildAdminEntitlement(now)
  });
}

async function handleLicenseDeactivate(request, env) {
  const token = extractBearerToken(request);
  const payload = await verifySessionToken(token, env);
  if (!payload || (!payload.k && payload.role !== 'admin')) {
    return jsonResponse({ ok: false, code: 'UNAUTHORIZED', error: 'Valid session token required' }, 401);
  }
  if (payload.role === 'admin') {
    return jsonResponse({ ok: true, deactivated: true, isAdmin: true });
  }
  if (!env?.MARKET_KV) {
    return jsonResponse({ ok: false, code: 'KV_UNAVAILABLE', error: 'Storage unavailable' }, 503);
  }
  const body = await readJsonBody(request);
  const targetDeviceId = String(body?.deviceId || payload.d || '').trim();
  const record = await env.MARKET_KV.get(`${KEY_PREFIX}${payload.k}`, { type: 'json' });
  if (!record) {
    return jsonResponse({ ok: true, deactivated: true });
  }
  if (Array.isArray(record.devices) && targetDeviceId) {
    record.devices = record.devices.filter(d => d.id !== targetDeviceId);
    await env.MARKET_KV.put(`${KEY_PREFIX}${payload.k}`, JSON.stringify(record));
  }
  return jsonResponse({
    ok: true,
    deactivated: true,
    devicesUsed: Array.isArray(record.devices) ? record.devices.length : 0,
    maxDevices: record.maxDevices || 3
  });
}

async function handleAdminIssue(request, env) {
  const auth = verifyAdminAuth(request, env);
  if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, auth.status);
  if (!env?.MARKET_KV) {
    return jsonResponse({ ok: false, error: 'MARKET_KV binding missing' }, 503);
  }

  const body = (await readJsonBody(request)) || {};
  const plan = PLAN_PRESETS[body.plan] ? body.plan : 'pro_yearly';
  const preset = PLAN_PRESETS[plan];
  const count = Math.min(50, Math.max(1, parseInt(body.count || 1, 10) || 1));
  const durationDays = body.durationDays !== undefined
    ? (body.durationDays === null ? null : Math.max(1, parseInt(body.durationDays, 10)))
    : preset.durationDays;
  const maxDevices = Math.min(50, Math.max(1, parseInt(body.maxDevices || preset.maxDevices, 10) || preset.maxDevices));
  const source = String(body.source || 'wechat').slice(0, 32);
  const buyer = String(body.buyer || '').slice(0, 120);
  const note = String(body.note || '').slice(0, 200);
  const prefix = preset.tier === 'studio' ? 'FHSTU' : 'FHPRO';

  const issued = [];
  const now = Date.now();
  for (let i = 0; i < count; i++) {
    const customKey = count === 1 && body.customKey ? normalizeLicenseKey(body.customKey) : '';
    const key = customKey && customKey.length >= 8 ? customKey : generateLicenseKey(prefix);
    const record = {
      key,
      plan,
      tier: preset.tier,
      source,
      status: 'active',
      buyer,
      note,
      maxDevices,
      devices: [],
      createdAt: now,
      activatedAt: null,
      expiresAt: body.expiresAt ? Number(body.expiresAt) : null,
      durationDays
    };
    await env.MARKET_KV.put(`${KEY_PREFIX}${key}`, JSON.stringify(record));
    await appendIndexEntry(env.MARKET_KV, record);
    issued.push(record);
  }

  return jsonResponse({
    ok: true,
    count: issued.length,
    licenses: issued
  });
}

async function handleAdminRevoke(request, env) {
  const auth = verifyAdminAuth(request, env);
  if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, auth.status);
  if (!env?.MARKET_KV) return jsonResponse({ ok: false, error: 'MARKET_KV binding missing' }, 503);

  const body = (await readJsonBody(request)) || {};
  const key = normalizeLicenseKey(body.key);
  if (!key) return jsonResponse({ ok: false, error: 'key is required' }, 400);

  const record = await env.MARKET_KV.get(`${KEY_PREFIX}${key}`, { type: 'json' });
  if (!record) return jsonResponse({ ok: false, error: 'License key not found' }, 404);

  record.status = 'revoked';
  record.revokedAt = Date.now();
  record.revokeReason = String(body.reason || 'admin_revoked').slice(0, 160);
  await env.MARKET_KV.put(`${KEY_PREFIX}${key}`, JSON.stringify(record));
  await appendIndexEntry(env.MARKET_KV, record);

  return jsonResponse({ ok: true, key, status: 'revoked' });
}

async function handleAdminList(request, env) {
  const auth = verifyAdminAuth(request, env);
  if (!auth.ok) return jsonResponse({ ok: false, error: auth.error }, auth.status);
  if (!env?.MARKET_KV) return jsonResponse({ ok: false, error: 'MARKET_KV binding missing' }, 503);

  const list = (await env.MARKET_KV.get(INDEX_KEY, { type: 'json' })) || [];
  return jsonResponse({ ok: true, total: list.length, items: list });
}

async function handleLemonSqueezyWebhook(request, env) {
  const webhookSecret = (env?.LEMONSQUEEZY_WEBHOOK_SECRET || '').trim();
  if (!webhookSecret) {
    return jsonResponse({ ok: false, error: 'LEMONSQUEEZY_WEBHOOK_SECRET not configured' }, 503);
  }
  if (!env?.MARKET_KV) {
    return jsonResponse({ ok: false, error: 'MARKET_KV binding missing' }, 503);
  }

  const rawBody = await request.text();
  const signature = (request.headers.get('X-Signature') || '').trim().toLowerCase();
  if (!signature) {
    return jsonResponse({ ok: false, error: 'Missing X-Signature header' }, 401);
  }

  const computedHex = bytesToHex(await hmacSha256Bytes(webhookSecret, rawBody));
  if (!timingSafeEqualStr(signature, computedHex)) {
    return jsonResponse({ ok: false, error: 'Invalid webhook signature' }, 401);
  }

  let payload;
  try {
    payload = JSON.parse(rawBody);
  } catch {
    return jsonResponse({ ok: false, error: 'Invalid JSON payload' }, 400);
  }

  const eventName = payload?.meta?.event_name || '';
  const data = payload?.data || {};
  const attrs = data.attributes || {};
  const now = Date.now();

  // Extract identifiers that connect orders, subscriptions, and Lemon Squeezy license keys
  const orderId = String(attrs.order_id || (data.type === 'orders' ? data.id : '') || '').trim();
  const subId = String(attrs.subscription_id || (data.type === 'subscriptions' ? data.id : '') || '').trim();
  const buyerEmail = String(attrs.user_email || attrs.customer_email || '').trim();
  const variantName = String(attrs.variant_name || attrs.product_name || attrs.first_order_item?.variant_name || '');
  const lsProvidedKey = normalizeLicenseKey(attrs.key || '');

  // Helper to resolve an existing KV key via direct LS key, subscription index, or order index
  async function resolveExistingKey() {
    if (lsProvidedKey) {
      const hit = await env.MARKET_KV.get(`${KEY_PREFIX}${lsProvidedKey}`, { type: 'json' });
      if (hit) return hit;
    }
    if (subId) {
      const mapped = await env.MARKET_KV.get(`${LS_SUB_PREFIX}${subId}`);
      if (mapped) {
        const hit = await env.MARKET_KV.get(`${KEY_PREFIX}${mapped}`, { type: 'json' });
        if (hit) return hit;
      }
    }
    if (orderId) {
      const mapped = await env.MARKET_KV.get(`${LS_ORDER_PREFIX}${orderId}`);
      if (mapped) {
        const hit = await env.MARKET_KV.get(`${KEY_PREFIX}${mapped}`, { type: 'json' });
        if (hit) return hit;
      }
    }
    return null;
  }

  // Revocation / refund / expiration events
  if (eventName === 'order_refunded' || eventName === 'subscription_expired') {
    const existing = await resolveExistingKey();
    if (existing) {
      existing.status = eventName === 'order_refunded' ? 'revoked' : 'expired';
      existing.updatedAt = now;
      existing.revokeReason = eventName;
      await env.MARKET_KV.put(`${KEY_PREFIX}${existing.key}`, JSON.stringify(existing));
      await appendIndexEntry(env.MARKET_KV, existing);
      return jsonResponse({ ok: true, event: eventName, key: existing.key, status: existing.status });
    }
    return jsonResponse({ ok: true, event: eventName, ignored: 'no_matching_license' });
  }

  // Subscription cancelled: remains active until ends_at if provided
  if (eventName === 'subscription_cancelled') {
    const existing = await resolveExistingKey();
    if (existing) {
      const endsAtMs = attrs.ends_at ? Date.parse(attrs.ends_at) : NaN;
      if (Number.isFinite(endsAtMs)) {
        existing.expiresAt = endsAtMs;
      } else {
        existing.status = 'expired';
      }
      existing.updatedAt = now;
      await env.MARKET_KV.put(`${KEY_PREFIX}${existing.key}`, JSON.stringify(existing));
      await appendIndexEntry(env.MARKET_KV, existing);
      return jsonResponse({ ok: true, event: eventName, key: existing.key, expiresAt: existing.expiresAt });
    }
    return jsonResponse({ ok: true, event: eventName, ignored: 'no_matching_license' });
  }

  // Provisioning / renewal events
  const provisionEvents = new Set([
    'license_key_created',
    'license_key_updated',
    'order_created',
    'subscription_created',
    'subscription_updated',
    'subscription_payment_success'
  ]);

  if (provisionEvents.has(eventName)) {
    const plan = inferPlanFromVariantName(variantName);
    const preset = PLAN_PRESETS[plan] || PLAN_PRESETS.pro_yearly;
    let record = await resolveExistingKey();

    // Parse remote expiration if Lemon Squeezy provides renews_at / expires_at / ends_at
    const remoteExpStr = attrs.expires_at || attrs.renews_at || attrs.ends_at || '';
    const remoteExpMs = remoteExpStr ? Date.parse(remoteExpStr) : NaN;
    // Add 48h grace period on subscription renews_at to avoid billing-clock gap
    const graceExpiresAt = Number.isFinite(remoteExpMs) ? (remoteExpMs + 48 * 3600 * 1000) : null;

    if (!record) {
      const key = lsProvidedKey || generateLicenseKey(preset.tier === 'studio' ? 'FHSTU' : 'FHPRO');
      record = {
        key,
        plan,
        tier: preset.tier,
        source: 'lemonsqueezy',
        status: attrs.status === 'disabled' || attrs.status === 'expired' ? 'revoked' : 'active',
        buyer: buyerEmail,
        externalOrderId: orderId || null,
        externalSubId: subId || null,
        maxDevices: preset.maxDevices,
        devices: [],
        createdAt: now,
        activatedAt: null,
        expiresAt: graceExpiresAt,
        durationDays: graceExpiresAt ? null : preset.durationDays,
        note: `LS:${eventName}:${variantName}`.slice(0, 180)
      };
    } else {
      if (attrs.status === 'disabled' || attrs.status === 'expired' || attrs.status === 'refunded') {
        record.status = 'revoked';
      } else {
        record.status = 'active';
      }
      if (graceExpiresAt) record.expiresAt = graceExpiresAt;
      if (buyerEmail && !record.buyer) record.buyer = buyerEmail;
      if (orderId) record.externalOrderId = orderId;
      if (subId) record.externalSubId = subId;
      record.updatedAt = now;
    }

    await env.MARKET_KV.put(`${KEY_PREFIX}${record.key}`, JSON.stringify(record));
    if (orderId) await env.MARKET_KV.put(`${LS_ORDER_PREFIX}${orderId}`, record.key);
    if (subId) await env.MARKET_KV.put(`${LS_SUB_PREFIX}${subId}`, record.key);
    await appendIndexEntry(env.MARKET_KV, record);

    return jsonResponse({
      ok: true,
      event: eventName,
      key: record.key,
      status: record.status,
      expiresAt: record.expiresAt
    });
  }

  return jsonResponse({ ok: true, event: eventName, ignored: 'unhandled_event' });
}

export async function verifyAdminSessionToken(request, env) {
  const token = extractBearerToken(request);
  if (!token) {
    return { ok: false, status: 401, code: 'UNAUTHORIZED', error: 'Admin session token required' };
  }
  const payload = await verifySessionToken(token, env);
  if (!payload || payload.role !== 'admin') {
    return { ok: false, status: 401, code: 'UNAUTHORIZED', error: 'Admin privilege required' };
  }
  const configured = getAdminPasscode(env);
  if (!configured) {
    return { ok: false, status: 503, code: 'ADMIN_NOT_CONFIGURED', error: 'Admin password is not configured on Worker' };
  }
  const expectedPv = await getAdminPasscodeVersion(configured);
  if (!payload.pv || !timingSafeEqualStr(payload.pv, expectedPv)) {
    return { ok: false, status: 401, code: 'ADMIN_PASSWORD_ROTATED', error: 'Admin session expired or rotated' };
  }
  return { ok: true, payload };
}

export async function handleBillingRequest(request, env, url) {
  const path = url.pathname;
  const isBillingPath =
    path === '/api/billing/config' ||
    path === '/api/admin/unlock' ||
    path.startsWith('/api/license/') ||
    path.startsWith('/api/admin/license/') ||
    path === '/api/webhook/lemonsqueezy';

  if (!isBillingPath) return null;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (path === '/api/billing/config' && request.method === 'GET') {
    return handleBillingConfig(env);
  }
  if (path === '/api/admin/unlock' && request.method === 'POST') {
    return handleAdminUnlock(request, env);
  }
  if (path === '/api/license/activate' && request.method === 'POST') {
    return handleLicenseActivate(request, env);
  }
  if (path === '/api/license/verify' && request.method === 'GET') {
    return handleLicenseVerify(request, env, url);
  }
  if (path === '/api/license/deactivate' && request.method === 'POST') {
    return handleLicenseDeactivate(request, env);
  }
  if (path === '/api/admin/license/issue' && request.method === 'POST') {
    return handleAdminIssue(request, env);
  }
  if (path === '/api/admin/license/revoke' && request.method === 'POST') {
    return handleAdminRevoke(request, env);
  }
  if (path === '/api/admin/license/list' && request.method === 'GET') {
    return handleAdminList(request, env);
  }
  if (path === '/api/webhook/lemonsqueezy' && request.method === 'POST') {
    return handleLemonSqueezyWebhook(request, env);
  }

  return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
}
