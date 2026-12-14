/**
 * FinHub User Center, Cloud Workspace Sync & Global Recycle Bin API
 *
 * KV Namespace (MARKET_KV) schema:
 *   - usr:email:{email}       -> { userId }
 *   - usr:profile:{userId}    -> user profile, PBKDF2 hash, bound license, active sessions
 *   - usr:workspace:{userId}  -> synced personal workspace (archives, excerpts, myStocks, newsFeed, prefs, preTradeHistory, etc.)
 *   - usr:trash:{userId}      -> soft-deleted items with 30-day retention & restore payloads
 *   - usr:rl:{ip}             -> login rate-limit counter
 *
 * Endpoints:
 *   POST   /api/user/register
 *   POST   /api/user/login
 *   POST   /api/user/logout
 *   GET    /api/user/me
 *   PATCH  /api/user/profile
 *   POST   /api/user/bind-license
 *   GET    /api/user/workspace
 *   PUT    /api/user/workspace
 *   GET    /api/user/trash
 *   POST   /api/user/trash
 *   POST   /api/user/trash/restore
 *   DELETE /api/user/trash
 */

import { lookupLicenseSummary, normalizeLicenseKey } from './billing-api.js';

const EMAIL_PREFIX = 'usr:email:';
const PROFILE_PREFIX = 'usr:profile:';
const WORKSPACE_PREFIX = 'usr:workspace:';
const TRASH_PREFIX = 'usr:trash:';
const LOGIN_RL_PREFIX = 'usr:rl:';

const SESSION_TTL_MS = 30 * 24 * 3600 * 1000; // 30 days
const MAX_SESSIONS_PER_USER = 8;
const TRASH_RETENTION_DAYS = 30;
const TRASH_RETENTION_MS = TRASH_RETENTION_DAYS * 24 * 3600 * 1000;
const MAX_TRASH_ITEMS = 200;
const MAX_WORKSPACE_BYTES = 1500 * 1024; // 1.5 MB guard
const LOGIN_RL_MAX_FAILS = 15;
const LOGIN_RL_WINDOW_SEC = 900;

const VALID_TRASH_TYPES = new Set(['archive', 'excerpt', 'stock', 'news', 'poster', 'checklist', 'other']);
const AVATAR_PALETTE = ['#b45309', '#1d4ed8', '#047857', '#7c3aed', '#be123c', '#0f766e', '#334155'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function corsHeaders(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    ...extra
  };
}

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: corsHeaders({
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    })
  });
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

function randomId(prefix, byteLen = 10) {
  const bytes = new Uint8Array(byteLen);
  crypto.getRandomValues(bytes);
  return `${prefix}_${bytesToBase64Url(bytes)}`;
}

function getSigningSecret(env) {
  return env?.USER_SIGNING_SECRET || env?.LICENSE_SIGNING_SECRET || env?.ADMIN_API_SECRET || 'finhub-dev-user-signing-secret-change-me';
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

async function hashPassword(password, saltB64 = null) {
  const enc = new TextEncoder();
  const saltBytes = saltB64 ? base64UrlToBytes(saltB64) : crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    enc.encode(String(password)),
    { name: 'PBKDF2' },
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return {
    salt: bytesToBase64Url(saltBytes),
    hash: bytesToBase64Url(new Uint8Array(derived))
  };
}

async function signUserToken(payload, env) {
  const enc = new TextEncoder();
  const payloadB64 = bytesToBase64Url(enc.encode(JSON.stringify(payload)));
  const body = `u1.${payloadB64}`;
  const sig = bytesToBase64Url(await hmacSha256Bytes(getSigningSecret(env), body));
  return `${body}.${sig}`;
}

async function verifyUserToken(token, env) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3 || parts[0] !== 'u1') return null;
  const body = `${parts[0]}.${parts[1]}`;
  const expected = bytesToBase64Url(await hmacSha256Bytes(getSigningSecret(env), body));
  if (!timingSafeEqualStr(parts[2], expected)) return null;
  try {
    const payload = JSON.parse(new TextDecoder().decode(base64UrlToBytes(parts[1])));
    if (!payload?.uid || !payload?.sid) return null;
    if (payload.exp && Date.now() > payload.exp) return null;
    return payload;
  } catch {
    return null;
  }
}

function extractBearerToken(request) {
  const auth = request.headers.get('Authorization') || '';
  const m = auth.match(/^Bearer\s+(.+)$/i);
  return m ? m[1].trim() : '';
}

function normalizeEmail(raw) {
  return String(raw || '').trim().toLowerCase();
}

function getClientIp(request) {
  const cfIp = request.headers.get('CF-Connecting-IP');
  const xff = request.headers.get('X-Forwarded-For');
  const raw = cfIp || (xff ? xff.split(',')[0] : '') || 'unknown';
  return String(raw).trim().slice(0, 64) || 'unknown';
}

function sanitizeUserPublic(profile, licenseSummary = null) {
  return {
    userId: profile.userId,
    email: profile.email,
    nickname: profile.nickname,
    avatarColor: profile.avatarColor || AVATAR_PALETTE[0],
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
    boundLicense: licenseSummary,
    sessions: Array.isArray(profile.sessions)
      ? profile.sessions.map((s) => ({
          sid: s.sid,
          deviceName: s.deviceName || 'Web Browser',
          createdAt: s.createdAt,
          lastSeenAt: s.lastSeenAt
        }))
      : []
  };
}

function createEmptyWorkspace() {
  return {
    version: 1,
    updatedAt: new Date().toISOString(),
    updatedAtMs: Date.now(),
    archives: [],
    excerpts: [],
    myStocks: [],
    newsFeed: [],
    traderPrefs: null,
    preTradeHistory: {},
    tradePoster: null,
    brandKit: null,
    layout: null,
    theme: null,
    lang: null
  };
}

function sanitizeWorkspaceInput(raw) {
  const src = raw && typeof raw === 'object' ? raw : {};
  const out = {};
  if (Array.isArray(src.archives)) out.archives = src.archives.slice(0, 300);
  if (Array.isArray(src.excerpts)) out.excerpts = src.excerpts.slice(0, 300);
  if (Array.isArray(src.myStocks)) out.myStocks = src.myStocks.slice(0, 120);
  if (Array.isArray(src.newsFeed)) out.newsFeed = src.newsFeed.slice(0, 120);
  if (src.traderPrefs && typeof src.traderPrefs === 'object') out.traderPrefs = src.traderPrefs;
  if (src.preTradeHistory && typeof src.preTradeHistory === 'object') out.preTradeHistory = src.preTradeHistory;
  if (src.tradePoster && typeof src.tradePoster === 'object') out.tradePoster = src.tradePoster;
  if (src.brandKit && typeof src.brandKit === 'object') out.brandKit = src.brandKit;
  if (src.layout && typeof src.layout === 'object') out.layout = src.layout;
  if (typeof src.theme === 'string') out.theme = src.theme.slice(0, 32);
  if (typeof src.lang === 'string') out.lang = src.lang.slice(0, 12);
  return out;
}

function dedupeArrayByKey(primaryArr, secondaryArr, keyFn, maxLen = 300) {
  const seen = new Set();
  const merged = [];
  for (const list of [primaryArr, secondaryArr]) {
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (item === null || item === undefined) continue;
      const k = keyFn(item);
      if (k && seen.has(k)) continue;
      if (k) seen.add(k);
      merged.push(item);
      if (merged.length >= maxLen) return merged;
    }
  }
  return merged;
}

function mergeWorkspaces(existing, incoming) {
  const base = existing || createEmptyWorkspace();
  const inc = sanitizeWorkspaceInput(incoming);
  const merged = { ...base };

  if (inc.archives) {
    merged.archives = dedupeArrayByKey(
      inc.archives,
      base.archives,
      (x) => (typeof x === 'string' ? x : (x.id || `${x.title || ''}|${x.time || x.date || ''}`)),
      300
    );
  }
  if (inc.excerpts) {
    merged.excerpts = dedupeArrayByKey(
      inc.excerpts,
      base.excerpts,
      (x) => (typeof x === 'string' ? x : (x.id || `${x.text || x.title || ''}`.slice(0, 120))),
      300
    );
  }
  if (inc.myStocks) {
    merged.myStocks = dedupeArrayByKey(
      inc.myStocks,
      base.myStocks,
      (x) => (typeof x === 'string' ? x.toUpperCase() : String(x.ticker || x.symbol || x.code || '').toUpperCase()),
      120
    );
  }
  if (inc.newsFeed) {
    merged.newsFeed = dedupeArrayByKey(
      inc.newsFeed,
      base.newsFeed,
      (x) => (x.id || `${x.title || ''}|${x.source || ''}`),
      120
    );
  }
  if (inc.preTradeHistory) {
    merged.preTradeHistory = { ...(base.preTradeHistory || {}), ...inc.preTradeHistory };
  }
  if (inc.traderPrefs) merged.traderPrefs = { ...(base.traderPrefs || {}), ...inc.traderPrefs };
  if (inc.tradePoster) merged.tradePoster = inc.tradePoster;
  if (inc.brandKit) merged.brandKit = inc.brandKit;
  if (inc.layout) merged.layout = inc.layout;
  if (inc.theme) merged.theme = inc.theme;
  if (inc.lang) merged.lang = inc.lang;

  merged.version = (base.version || 0) + 1;
  merged.updatedAt = new Date().toISOString();
  merged.updatedAtMs = Date.now();
  return merged;
}

function pruneExpiredTrash(list, nowMs = Date.now()) {
  if (!Array.isArray(list)) return { items: [], pruned: false };
  const valid = list.filter((item) => item && item.id && (!item.expireAtMs || item.expireAtMs > nowMs));
  return { items: valid, pruned: valid.length !== list.length };
}

function decorateTrashItem(item, nowMs = Date.now()) {
  const remainMs = Math.max(0, (item.expireAtMs || (nowMs + TRASH_RETENTION_MS)) - nowMs);
  const daysLeft = Math.max(1, Math.ceil(remainMs / (24 * 3600 * 1000)));
  return { ...item, daysLeft };
}

function normalizeTrashInput(raw, nowMs = Date.now()) {
  if (!raw || typeof raw !== 'object') return null;
  const type = VALID_TRASH_TYPES.has(raw.type) ? raw.type : 'other';
  const title = String(raw.title || raw.name || '未命名条目').trim().slice(0, 180);
  const summary = String(raw.summary || '').trim().slice(0, 320);
  const payload = raw.payload !== undefined ? raw.payload : null;
  const deletedAtMs = Number.isFinite(raw.deletedAtMs) ? raw.deletedAtMs : nowMs;
  const expireAtMs = deletedAtMs + TRASH_RETENTION_MS;
  return {
    id: typeof raw.id === 'string' && raw.id.startsWith('tr_') ? raw.id.slice(0, 64) : randomId('tr', 8),
    type,
    title,
    summary,
    payload,
    deletedAt: new Date(deletedAtMs).toISOString(),
    deletedAtMs,
    expireAt: new Date(expireAtMs).toISOString(),
    expireAtMs
  };
}

function applyRestoredItemsToWorkspace(workspace, restoredItems) {
  const ws = workspace ? { ...workspace } : createEmptyWorkspace();
  ws.archives = Array.isArray(ws.archives) ? [...ws.archives] : [];
  ws.excerpts = Array.isArray(ws.excerpts) ? [...ws.excerpts] : [];
  ws.myStocks = Array.isArray(ws.myStocks) ? [...ws.myStocks] : [];
  ws.newsFeed = Array.isArray(ws.newsFeed) ? [...ws.newsFeed] : [];
  ws.preTradeHistory = ws.preTradeHistory && typeof ws.preTradeHistory === 'object' ? { ...ws.preTradeHistory } : {};

  for (const item of restoredItems) {
    if (!item || item.payload === null || item.payload === undefined) continue;
    if (item.type === 'archive') {
      ws.archives.unshift(item.payload);
    } else if (item.type === 'excerpt') {
      ws.excerpts.unshift(item.payload);
    } else if (item.type === 'stock') {
      const tk = typeof item.payload === 'string' ? item.payload : (item.payload.ticker || item.payload.symbol);
      const exists = tk && ws.myStocks.some((s) => (typeof s === 'string' ? s : (s.ticker || s.symbol)) === tk);
      if (!exists) ws.myStocks.unshift(item.payload);
    } else if (item.type === 'news') {
      ws.newsFeed.unshift(item.payload);
    } else if (item.type === 'poster') {
      ws.tradePoster = item.payload;
    } else if (item.type === 'checklist' && item.payload && typeof item.payload === 'object') {
      const k = item.payload.date || item.title || 'restored';
      ws.preTradeHistory[k] = item.payload.checks !== undefined ? item.payload.checks : item.payload;
    }
  }

  ws.version = (ws.version || 0) + 1;
  ws.updatedAt = new Date().toISOString();
  ws.updatedAtMs = Date.now();
  return ws;
}

async function authenticateRequest(request, env) {
  const token = extractBearerToken(request);
  if (!token) return { ok: false, status: 401, error: '未登录或缺少认证令牌' };
  const payload = await verifyUserToken(token, env);
  if (!payload) return { ok: false, status: 401, error: '登录态无效或已过期，请重新登录' };

  const profile = await env.MARKET_KV.get(`${PROFILE_PREFIX}${payload.uid}`, { type: 'json' });
  if (!profile) return { ok: false, status: 401, error: '用户账号不存在' };
  if ((profile.passwordVersion || 1) !== (payload.pv || 1)) {
    return { ok: false, status: 401, error: '密码已变更，请重新登录' };
  }
  const hasSession = Array.isArray(profile.sessions) && profile.sessions.some((s) => s.sid === payload.sid);
  if (!hasSession) {
    return { ok: false, status: 401, error: '当前设备会话已登出，请重新登录' };
  }
  return { ok: true, profile, sessionId: payload.sid };
}

async function readJsonBody(request, maxBytes = MAX_WORKSPACE_BYTES) {
  const text = await request.text();
  if (text.length > maxBytes) {
    return { ok: false, status: 413, error: '请求数据过大，超出单次同步限制' };
  }
  if (!text) return { ok: true, data: {} };
  try {
    return { ok: true, data: JSON.parse(text) };
  } catch {
    return { ok: false, status: 400, error: '请求体 JSON 格式错误' };
  }
}

export async function handleUserRequest(request, env, url) {
  const path = url.pathname;
  if (!path.startsWith('/api/user/')) return null;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  if (!env?.MARKET_KV) {
    return jsonResponse({ ok: false, error: 'MARKET_KV unavailable' }, 503);
  }

  // POST /api/user/register
  if (path === '/api/user/register' && request.method === 'POST') {
    const parsed = await readJsonBody(request, 32 * 1024);
    if (!parsed.ok) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

    const email = normalizeEmail(parsed.data.email);
    const password = String(parsed.data.password || '');
    const nickname = String(parsed.data.nickname || '').trim().slice(0, 32) || email.split('@')[0].slice(0, 24);
    const deviceName = String(parsed.data.deviceName || 'Web Browser').trim().slice(0, 64);

    if (!EMAIL_RE.test(email)) {
      return jsonResponse({ ok: false, error: '请输入有效的邮箱地址' }, 400);
    }
    if (password.length < 6 || password.length > 128) {
      return jsonResponse({ ok: false, error: '密码长度需在 6 ~ 128 位之间' }, 400);
    }

    const existingMap = await env.MARKET_KV.get(`${EMAIL_PREFIX}${email}`, { type: 'json' });
    if (existingMap?.userId) {
      return jsonResponse({ ok: false, error: '该邮箱已注册，请直接登录' }, 409);
    }

    const userId = randomId('u', 10);
    const sid = randomId('s', 8);
    const nowIso = new Date().toISOString();
    const { salt, hash } = await hashPassword(password);
    const avatarColor = AVATAR_PALETTE[Math.floor(Math.random() * AVATAR_PALETTE.length)];

    const profile = {
      userId,
      email,
      nickname,
      avatarColor,
      passwordSalt: salt,
      passwordHash: hash,
      passwordVersion: 1,
      boundLicenseKey: null,
      createdAt: nowIso,
      updatedAt: nowIso,
      sessions: [{ sid, deviceName, createdAt: nowIso, lastSeenAt: nowIso }]
    };

    const workspace = createEmptyWorkspace();

    await Promise.all([
      env.MARKET_KV.put(`${EMAIL_PREFIX}${email}`, JSON.stringify({ userId })),
      env.MARKET_KV.put(`${PROFILE_PREFIX}${userId}`, JSON.stringify(profile)),
      env.MARKET_KV.put(`${WORKSPACE_PREFIX}${userId}`, JSON.stringify(workspace)),
      env.MARKET_KV.put(`${TRASH_PREFIX}${userId}`, JSON.stringify([]))
    ]);

    const nowMs = Date.now();
    const token = await signUserToken({ uid: userId, sid, pv: 1, iat: nowMs, exp: nowMs + SESSION_TTL_MS }, env);

    return jsonResponse({
      ok: true,
      token,
      expiresAt: new Date(nowMs + SESSION_TTL_MS).toISOString(),
      user: sanitizeUserPublic(profile, null),
      workspace,
      trashCount: 0
    }, 201);
  }

  // POST /api/user/login
  if (path === '/api/user/login' && request.method === 'POST') {
    const ip = getClientIp(request);
    const rlKey = `${LOGIN_RL_PREFIX}${ip}`;
    const rlState = (await env.MARKET_KV.get(rlKey, { type: 'json' }).catch(() => null)) || { fails: 0 };
    if (rlState.fails >= LOGIN_RL_MAX_FAILS) {
      return jsonResponse({ ok: false, error: '尝试次数过多，请 15 分钟后再试' }, 429);
    }

    const parsed = await readJsonBody(request, 32 * 1024);
    if (!parsed.ok) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

    const email = normalizeEmail(parsed.data.email);
    const password = String(parsed.data.password || '');
    const deviceName = String(parsed.data.deviceName || 'Web Browser').trim().slice(0, 64);

    if (!EMAIL_RE.test(email) || !password) {
      return jsonResponse({ ok: false, error: '请输入邮箱和密码' }, 400);
    }

    const mapped = await env.MARKET_KV.get(`${EMAIL_PREFIX}${email}`, { type: 'json' });
    const profile = mapped?.userId
      ? await env.MARKET_KV.get(`${PROFILE_PREFIX}${mapped.userId}`, { type: 'json' })
      : null;

    let valid = false;
    if (profile?.passwordSalt && profile?.passwordHash) {
      const check = await hashPassword(password, profile.passwordSalt);
      valid = timingSafeEqualStr(check.hash, profile.passwordHash);
    }

    if (!valid || !profile) {
      await env.MARKET_KV.put(rlKey, JSON.stringify({ fails: (rlState.fails || 0) + 1 }), { expirationTtl: LOGIN_RL_WINDOW_SEC });
      return jsonResponse({ ok: false, error: '邮箱或密码不正确' }, 401);
    }

    await env.MARKET_KV.delete(rlKey).catch(() => {});

    const sid = randomId('s', 8);
    const nowIso = new Date().toISOString();
    const sessions = Array.isArray(profile.sessions) ? [...profile.sessions] : [];
    sessions.unshift({ sid, deviceName, createdAt: nowIso, lastSeenAt: nowIso });
    profile.sessions = sessions.slice(0, MAX_SESSIONS_PER_USER);
    profile.updatedAt = nowIso;

    await env.MARKET_KV.put(`${PROFILE_PREFIX}${profile.userId}`, JSON.stringify(profile));

    const [licenseSummary, workspace, rawTrash] = await Promise.all([
      profile.boundLicenseKey ? lookupLicenseSummary(env, profile.boundLicenseKey) : null,
      env.MARKET_KV.get(`${WORKSPACE_PREFIX}${profile.userId}`, { type: 'json' }).catch(() => null),
      env.MARKET_KV.get(`${TRASH_PREFIX}${profile.userId}`, { type: 'json' }).catch(() => null)
    ]);

    const { items: validTrash } = pruneExpiredTrash(rawTrash || []);
    const nowMs = Date.now();
    const token = await signUserToken(
      { uid: profile.userId, sid, pv: profile.passwordVersion || 1, iat: nowMs, exp: nowMs + SESSION_TTL_MS },
      env
    );

    return jsonResponse({
      ok: true,
      token,
      expiresAt: new Date(nowMs + SESSION_TTL_MS).toISOString(),
      user: sanitizeUserPublic(profile, licenseSummary),
      workspace: workspace || createEmptyWorkspace(),
      trashCount: validTrash.length
    });
  }

  // Protected routes below
  const auth = await authenticateRequest(request, env);
  if (!auth.ok) {
    return jsonResponse({ ok: false, error: auth.error }, auth.status);
  }
  const { profile, sessionId } = auth;
  const userId = profile.userId;

  // POST /api/user/logout
  if (path === '/api/user/logout' && request.method === 'POST') {
    const parsed = await readJsonBody(request, 8 * 1024);
    const targetSid = parsed.ok && parsed.data.sid ? String(parsed.data.sid) : sessionId;
    profile.sessions = (profile.sessions || []).filter((s) => s.sid !== targetSid);
    profile.updatedAt = new Date().toISOString();
    await env.MARKET_KV.put(`${PROFILE_PREFIX}${userId}`, JSON.stringify(profile));
    return jsonResponse({ ok: true, revokedSid: targetSid });
  }

  // GET /api/user/me
  if (path === '/api/user/me' && request.method === 'GET') {
    const [licenseSummary, workspace, rawTrash] = await Promise.all([
      profile.boundLicenseKey ? lookupLicenseSummary(env, profile.boundLicenseKey) : null,
      env.MARKET_KV.get(`${WORKSPACE_PREFIX}${userId}`, { type: 'json' }).catch(() => null),
      env.MARKET_KV.get(`${TRASH_PREFIX}${userId}`, { type: 'json' }).catch(() => null)
    ]);
    const ws = workspace || createEmptyWorkspace();
    const { items: validTrash, pruned } = pruneExpiredTrash(rawTrash || []);
    if (pruned) {
      await env.MARKET_KV.put(`${TRASH_PREFIX}${userId}`, JSON.stringify(validTrash));
    }
    return jsonResponse({
      ok: true,
      currentSid: sessionId,
      user: sanitizeUserPublic(profile, licenseSummary),
      stats: {
        archivesCount: Array.isArray(ws.archives) ? ws.archives.length : 0,
        excerptsCount: Array.isArray(ws.excerpts) ? ws.excerpts.length : 0,
        myStocksCount: Array.isArray(ws.myStocks) ? ws.myStocks.length : 0,
        newsCount: Array.isArray(ws.newsFeed) ? ws.newsFeed.length : 0,
        checklistDays: ws.preTradeHistory ? Object.keys(ws.preTradeHistory).length : 0,
        trashCount: validTrash.length,
        workspaceUpdatedAt: ws.updatedAt || null
      }
    });
  }

  // PATCH /api/user/profile
  if (path === '/api/user/profile' && request.method === 'PATCH') {
    const parsed = await readJsonBody(request, 16 * 1024);
    if (!parsed.ok) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

    let newToken = null;
    if (typeof parsed.data.nickname === 'string') {
      const nick = parsed.data.nickname.trim().slice(0, 32);
      if (nick.length < 1) return jsonResponse({ ok: false, error: '昵称不能为空' }, 400);
      profile.nickname = nick;
    }
    if (typeof parsed.data.avatarColor === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.data.avatarColor)) {
      profile.avatarColor = parsed.data.avatarColor;
    }
    if (parsed.data.newPassword) {
      const curPwd = String(parsed.data.currentPassword || '');
      const nextPwd = String(parsed.data.newPassword || '');
      if (nextPwd.length < 6 || nextPwd.length > 128) {
        return jsonResponse({ ok: false, error: '新密码长度需在 6 ~ 128 位之间' }, 400);
      }
      const check = await hashPassword(curPwd, profile.passwordSalt);
      if (!timingSafeEqualStr(check.hash, profile.passwordHash)) {
        return jsonResponse({ ok: false, error: '当前密码验证失败' }, 401);
      }
      const hashed = await hashPassword(nextPwd);
      profile.passwordSalt = hashed.salt;
      profile.passwordHash = hashed.hash;
      profile.passwordVersion = (profile.passwordVersion || 1) + 1;
      // Keep only current session active after password change
      profile.sessions = (profile.sessions || []).filter((s) => s.sid === sessionId);
      const nowMs = Date.now();
      newToken = await signUserToken(
        { uid: userId, sid: sessionId, pv: profile.passwordVersion, iat: nowMs, exp: nowMs + SESSION_TTL_MS },
        env
      );
    }

    profile.updatedAt = new Date().toISOString();
    await env.MARKET_KV.put(`${PROFILE_PREFIX}${userId}`, JSON.stringify(profile));
    const licenseSummary = profile.boundLicenseKey ? await lookupLicenseSummary(env, profile.boundLicenseKey) : null;

    return jsonResponse({
      ok: true,
      token: newToken,
      user: sanitizeUserPublic(profile, licenseSummary)
    });
  }

  // POST /api/user/bind-license
  if (path === '/api/user/bind-license' && request.method === 'POST') {
    const parsed = await readJsonBody(request, 8 * 1024);
    if (!parsed.ok) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

    if (parsed.data.unbind === true) {
      profile.boundLicenseKey = null;
      profile.updatedAt = new Date().toISOString();
      await env.MARKET_KV.put(`${PROFILE_PREFIX}${userId}`, JSON.stringify(profile));
      return jsonResponse({ ok: true, user: sanitizeUserPublic(profile, null) });
    }

    const key = normalizeLicenseKey(parsed.data.licenseKey);
    if (!key) return jsonResponse({ ok: false, error: '请输入有效的 Pro 激活码' }, 400);

    const summary = await lookupLicenseSummary(env, key);
    if (!summary) return jsonResponse({ ok: false, error: '未找到该激活码，请检查输入是否正确' }, 404);
    if (!summary.active) {
      return jsonResponse({
        ok: false,
        error: summary.revoked ? '该激活码已被吊销' : '该激活码已过期'
      }, 400);
    }

    profile.boundLicenseKey = key;
    profile.updatedAt = new Date().toISOString();
    await env.MARKET_KV.put(`${PROFILE_PREFIX}${userId}`, JSON.stringify(profile));
    return jsonResponse({ ok: true, user: sanitizeUserPublic(profile, summary), boundLicense: summary });
  }

  // GET /api/user/workspace
  if (path === '/api/user/workspace' && request.method === 'GET') {
    const ws = (await env.MARKET_KV.get(`${WORKSPACE_PREFIX}${userId}`, { type: 'json' }).catch(() => null)) || createEmptyWorkspace();
    return jsonResponse({ ok: true, workspace: ws });
  }

  // PUT /api/user/workspace
  if (path === '/api/user/workspace' && request.method === 'PUT') {
    const parsed = await readJsonBody(request, MAX_WORKSPACE_BYTES);
    if (!parsed.ok) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

    const mode = parsed.data.mode === 'merge' ? 'merge' : 'replace';
    const incomingData = parsed.data.workspace && typeof parsed.data.workspace === 'object'
      ? parsed.data.workspace
      : parsed.data;

    const existing = (await env.MARKET_KV.get(`${WORKSPACE_PREFIX}${userId}`, { type: 'json' }).catch(() => null)) || createEmptyWorkspace();

    let nextWs;
    if (mode === 'merge') {
      nextWs = mergeWorkspaces(existing, incomingData);
    } else {
      const sanitized = sanitizeWorkspaceInput(incomingData);
      nextWs = {
        ...existing,
        ...sanitized,
        version: (existing.version || 0) + 1,
        updatedAt: new Date().toISOString(),
        updatedAtMs: Date.now()
      };
    }

    await env.MARKET_KV.put(`${WORKSPACE_PREFIX}${userId}`, JSON.stringify(nextWs));
    return jsonResponse({ ok: true, mode, workspace: nextWs });
  }

  // GET /api/user/trash
  if (path === '/api/user/trash' && request.method === 'GET') {
    const typeFilter = (url.searchParams.get('type') || '').trim();
    const rawTrash = (await env.MARKET_KV.get(`${TRASH_PREFIX}${userId}`, { type: 'json' }).catch(() => null)) || [];
    const nowMs = Date.now();
    const { items: valid, pruned } = pruneExpiredTrash(rawTrash, nowMs);
    if (pruned) {
      await env.MARKET_KV.put(`${TRASH_PREFIX}${userId}`, JSON.stringify(valid));
    }
    const filtered = typeFilter && typeFilter !== 'all'
      ? valid.filter((x) => x.type === typeFilter)
      : valid;

    return jsonResponse({
      ok: true,
      retentionDays: TRASH_RETENTION_DAYS,
      total: valid.length,
      items: filtered.map((x) => decorateTrashItem(x, nowMs))
    });
  }

  // POST /api/user/trash (soft-delete one or many items)
  if (path === '/api/user/trash' && request.method === 'POST') {
    const parsed = await readJsonBody(request, 512 * 1024);
    if (!parsed.ok) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

    const nowMs = Date.now();
    const incomingList = Array.isArray(parsed.data.items)
      ? parsed.data.items
      : (parsed.data.item ? [parsed.data.item] : [parsed.data]);

    const normalized = incomingList.map((x) => normalizeTrashInput(x, nowMs)).filter(Boolean);
    if (!normalized.length) {
      return jsonResponse({ ok: false, error: '缺少有效的回收站条目' }, 400);
    }

    const rawTrash = (await env.MARKET_KV.get(`${TRASH_PREFIX}${userId}`, { type: 'json' }).catch(() => null)) || [];
    const { items: valid } = pruneExpiredTrash(rawTrash, nowMs);
    const existingIds = new Set(valid.map((x) => x.id));
    const fresh = normalized.filter((x) => !existingIds.has(x.id));
    const nextTrash = [...fresh, ...valid].slice(0, MAX_TRASH_ITEMS);

    await env.MARKET_KV.put(`${TRASH_PREFIX}${userId}`, JSON.stringify(nextTrash));
    return jsonResponse({
      ok: true,
      added: fresh.map((x) => decorateTrashItem(x, nowMs)),
      total: nextTrash.length
    }, 201);
  }

  // POST /api/user/trash/restore
  if (path === '/api/user/trash/restore' && request.method === 'POST') {
    const parsed = await readJsonBody(request, 32 * 1024);
    if (!parsed.ok) return jsonResponse({ ok: false, error: parsed.error }, parsed.status);

    const ids = Array.isArray(parsed.data.ids)
      ? parsed.data.ids.map(String)
      : (parsed.data.id ? [String(parsed.data.id)] : []);
    if (!ids.length) {
      return jsonResponse({ ok: false, error: '请提供要还原的条目 ID' }, 400);
    }

    const nowMs = Date.now();
    const rawTrash = (await env.MARKET_KV.get(`${TRASH_PREFIX}${userId}`, { type: 'json' }).catch(() => null)) || [];
    const { items: valid } = pruneExpiredTrash(rawTrash, nowMs);
    const idSet = new Set(ids);

    const toRestore = valid.filter((x) => idSet.has(x.id));
    if (!toRestore.length) {
      return jsonResponse({ ok: false, error: '回收站中未找到对应条目或已过期' }, 404);
    }
    const remaining = valid.filter((x) => !idSet.has(x.id));

    const existingWs = (await env.MARKET_KV.get(`${WORKSPACE_PREFIX}${userId}`, { type: 'json' }).catch(() => null)) || createEmptyWorkspace();
    const nextWs = applyRestoredItemsToWorkspace(existingWs, toRestore);

    await Promise.all([
      env.MARKET_KV.put(`${TRASH_PREFIX}${userId}`, JSON.stringify(remaining)),
      env.MARKET_KV.put(`${WORKSPACE_PREFIX}${userId}`, JSON.stringify(nextWs))
    ]);

    return jsonResponse({
      ok: true,
      restoredCount: toRestore.length,
      restoredItems: toRestore,
      workspace: nextWs,
      trashTotal: remaining.length
    });
  }

  // DELETE /api/user/trash?id=... or ?all=1
  if (path === '/api/user/trash' && request.method === 'DELETE') {
    const clearAll = url.searchParams.get('all') === '1';
    const targetId = (url.searchParams.get('id') || '').trim();

    if (clearAll) {
      await env.MARKET_KV.put(`${TRASH_PREFIX}${userId}`, JSON.stringify([]));
      return jsonResponse({ ok: true, clearedAll: true, total: 0 });
    }
    if (!targetId) {
      return jsonResponse({ ok: false, error: '请指定要彻底删除的条目 id 或传 all=1' }, 400);
    }

    const rawTrash = (await env.MARKET_KV.get(`${TRASH_PREFIX}${userId}`, { type: 'json' }).catch(() => null)) || [];
    const nextTrash = rawTrash.filter((x) => x && x.id !== targetId);
    await env.MARKET_KV.put(`${TRASH_PREFIX}${userId}`, JSON.stringify(nextTrash));
    return jsonResponse({ ok: true, deletedId: targetId, total: nextTrash.length });
  }

  return jsonResponse({ ok: false, error: 'Not found or method not allowed' }, 405);
}
