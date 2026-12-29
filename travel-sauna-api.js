/**
 * FinHub · 管理员专属全球同志桑拿 / 三温暖地图 API
 *
 * 所有端点均强制通过 verifyAdminSessionToken(request, env) 校验：
 *   - GET    /api/travel/sauna-atlas          -> 返回世界版 + 中国版完整数据集与管理员 KV 覆盖
 *   - PUT    /api/travel/sauna-overrides      -> 更新某场馆的已打卡/收藏/状态覆盖/私人笔记
 *   - POST   /api/travel/sauna-custom-venue   -> 在指定城市新增自定义场馆
 *   - DELETE /api/travel/sauna-custom-venue   -> 删除自定义场馆
 */

import { verifyAdminSessionToken } from './billing-api.js';
import {
  SAUNA_ATLAS_META,
  WORLD_SAUNA_COUNTRIES,
  CHINA_SAUNA_CITIES,
  LGBTQ_FRIENDLY_TOP12,
  PRIDE_CALENDAR_CLASSIC,
  PRIDE_2027_PACK
} from './travel-sauna-data.js';

const KV_OVERRIDES_KEY = 'admin:sauna_overrides_v1';
const KV_CUSTOM_KEY = 'admin:sauna_custom_venues_v1';
const KV_PRIDE_POSTER_PREFIX = 'admin:pride2027:';
const VALID_PRIDE_SLUGS = new Set(PRIDE_2027_PACK.posters.map((p) => p.slug));
const VALID_TYPES = new Set(['sauna', 'bathhouse', 'onsen', 'cruise', 'bear', 'spa', 'hub']);
const VALID_STATUS_OVERRIDES = new Set(['', 'classic', 'active_known', 'verify_before_go', 'closed']);
const MAX_NOTE_LEN = 600;
const MAX_CUSTOM_VENUES = 200;

function corsHeaders(extra = {}) {
  return {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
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

async function readJsonBody(request) {
  try {
    return await request.json();
  } catch {
    return null;
  }
}

async function loadKvState(env) {
  if (!env?.MARKET_KV) {
    return { overrides: {}, customVenues: [] };
  }
  const [overridesRaw, customRaw] = await Promise.all([
    env.MARKET_KV.get(KV_OVERRIDES_KEY, { type: 'json' }).catch(() => null),
    env.MARKET_KV.get(KV_CUSTOM_KEY, { type: 'json' }).catch(() => null)
  ]);
  return {
    overrides: (overridesRaw && typeof overridesRaw === 'object' && !Array.isArray(overridesRaw)) ? overridesRaw : {},
    customVenues: Array.isArray(customRaw) ? customRaw : []
  };
}

function computeStats(worldCountries, chinaCities, customVenues) {
  let worldCities = 0;
  let worldVenues = 0;
  for (const c of worldCountries) {
    worldCities += (c.cities || []).length;
    for (const ct of c.cities || []) {
      worldVenues += (ct.venues || []).length;
    }
  }
  const hmtCities = chinaCities.filter((c) => c.subRegion === 'hmt');
  const mainlandCities = chinaCities.filter((c) => c.subRegion === 'mainland');
  const hmtVenues = hmtCities.reduce((s, c) => s + (c.venues || []).length, 0);
  const mainlandVenues = mainlandCities.reduce((s, c) => s + (c.venues || []).length, 0);
  return {
    worldCountries: worldCountries.length,
    worldCities,
    worldVenues,
    chinaTotalCities: chinaCities.length,
    chinaHmtCities: hmtCities.length,
    chinaMainlandCities: mainlandCities.length,
    chinaHmtVenues: hmtVenues,
    chinaMainlandVenues: mainlandVenues,
    customVenues: (customVenues || []).length
  };
}

function findValidCityId(cityId) {
  for (const c of WORLD_SAUNA_COUNTRIES) {
    if ((c.cities || []).some((ct) => ct.id === cityId)) return true;
  }
  return CHINA_SAUNA_CITIES.some((ct) => ct.id === cityId);
}

function cleanStr(val, maxLen = 120) {
  return String(val ?? '').trim().slice(0, maxLen);
}

export async function handleTravelSaunaRequest(request, env, url) {
  const path = url.pathname;
  const isPosterRoute = path.startsWith('/api/travel/pride-poster/');
  const isTarget =
    path === '/api/travel/sauna-atlas' ||
    path === '/api/travel/sauna-overrides' ||
    path === '/api/travel/sauna-custom-venue' ||
    isPosterRoute;

  if (!isTarget) return null;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders() });
  }

  const auth = await verifyAdminSessionToken(request, env);
  if (!auth.ok) {
    return jsonResponse({ ok: false, code: auth.code, error: auth.error }, auth.status);
  }

  if (isPosterRoute && request.method === 'GET') {
    const slug = path.replace('/api/travel/pride-poster/', '').trim();
    if (!VALID_PRIDE_SLUGS.has(slug)) {
      return jsonResponse({ ok: false, code: 'NOT_FOUND', error: 'Unknown poster slug' }, 404);
    }
    if (!env?.MARKET_KV) {
      return jsonResponse({ ok: false, code: 'KV_UNAVAILABLE', error: 'MARKET_KV binding missing' }, 503);
    }
    const bytes = await env.MARKET_KV.get(`${KV_PRIDE_POSTER_PREFIX}${slug}`, { type: 'arrayBuffer' });
    if (!bytes) {
      return jsonResponse({ ok: false, code: 'POSTER_NOT_UPLOADED', error: 'Poster image not found in KV' }, 404);
    }
    return new Response(bytes, {
      status: 200,
      headers: corsHeaders({
        'Content-Type': 'image/webp',
        'Cache-Control': 'private, no-store'
      })
    });
  }

  if (path === '/api/travel/sauna-atlas' && request.method === 'GET') {
    const { overrides, customVenues } = await loadKvState(env);
    return jsonResponse({
      ok: true,
      meta: SAUNA_ATLAS_META,
      worldCountries: WORLD_SAUNA_COUNTRIES,
      chinaCities: CHINA_SAUNA_CITIES,
      lgbtqFriendly: LGBTQ_FRIENDLY_TOP12,
      prideCalendar: PRIDE_CALENDAR_CLASSIC,
      pride2027Pack: PRIDE_2027_PACK,
      overrides,
      customVenues,
      kvAvailable: Boolean(env?.MARKET_KV),
      stats: computeStats(WORLD_SAUNA_COUNTRIES, CHINA_SAUNA_CITIES, customVenues)
    });
  }

  if (path === '/api/travel/sauna-overrides' && request.method === 'PUT') {
    if (!env?.MARKET_KV) {
      return jsonResponse({ ok: false, code: 'KV_UNAVAILABLE', error: 'MARKET_KV binding missing' }, 503);
    }
    const body = await readJsonBody(request);
    const venueId = cleanStr(body?.venueId, 80);
    if (!venueId) {
      return jsonResponse({ ok: false, code: 'INVALID_VENUE_ID', error: 'venueId is required' }, 400);
    }

    const { overrides } = await loadKvState(env);
    const prev = overrides[venueId] && typeof overrides[venueId] === 'object' ? overrides[venueId] : {};
    const statusOverride = cleanStr(body?.statusOverride ?? prev.statusOverride ?? '', 32);
    if (!VALID_STATUS_OVERRIDES.has(statusOverride)) {
      return jsonResponse({ ok: false, code: 'INVALID_STATUS', error: 'Invalid statusOverride' }, 400);
    }

    const nextEntry = {
      visited: body?.visited !== undefined ? Boolean(body.visited) : Boolean(prev.visited),
      bookmarked: body?.bookmarked !== undefined ? Boolean(body.bookmarked) : Boolean(prev.bookmarked),
      statusOverride,
      note: body?.note !== undefined ? cleanStr(body.note, MAX_NOTE_LEN) : cleanStr(prev.note, MAX_NOTE_LEN),
      updatedAt: new Date().toISOString()
    };

    if (!nextEntry.visited && !nextEntry.bookmarked && !nextEntry.statusOverride && !nextEntry.note) {
      delete overrides[venueId];
    } else {
      overrides[venueId] = nextEntry;
    }

    await env.MARKET_KV.put(KV_OVERRIDES_KEY, JSON.stringify(overrides));
    return jsonResponse({ ok: true, venueId, override: overrides[venueId] || null, overrides });
  }

  if (path === '/api/travel/sauna-custom-venue' && request.method === 'POST') {
    if (!env?.MARKET_KV) {
      return jsonResponse({ ok: false, code: 'KV_UNAVAILABLE', error: 'MARKET_KV binding missing' }, 503);
    }
    const body = await readJsonBody(request);
    const cityId = cleanStr(body?.cityId, 60);
    const name = cleanStr(body?.name, 80);
    if (!cityId || !findValidCityId(cityId)) {
      return jsonResponse({ ok: false, code: 'INVALID_CITY_ID', error: 'Valid cityId is required' }, 400);
    }
    if (!name) {
      return jsonResponse({ ok: false, code: 'INVALID_NAME', error: 'Venue name is required' }, 400);
    }

    const { customVenues } = await loadKvState(env);
    if (customVenues.length >= MAX_CUSTOM_VENUES) {
      return jsonResponse({ ok: false, code: 'LIMIT_REACHED', error: 'Custom venue limit reached' }, 400);
    }

    const rawType = cleanStr(body?.type, 24);
    const type = VALID_TYPES.has(rawType) ? rawType : 'sauna';
    const rawStatus = cleanStr(body?.status, 24);
    const status = ['classic', 'active_known', 'verify_before_go'].includes(rawStatus) ? rawStatus : 'active_known';
    const priceTier = ['$', '$$', '$$$'].includes(body?.priceTier) ? body.priceTier : '$$';

    const venue = {
      id: `custom-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      cityId,
      name,
      localName: cleanStr(body?.localName, 80) || name,
      district: cleanStr(body?.district, 60) || '市中心',
      type,
      status,
      crowd: cleanStr(body?.crowd, 80) || '多元',
      priceTier,
      peakHours: cleanStr(body?.peakHours, 60) || '周末',
      highlights: cleanStr(body?.highlights, 200)
        .split(/[、,，;；\n]+/)
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6),
      tips: cleanStr(body?.tips, 300),
      isCustom: true,
      createdAt: new Date().toISOString()
    };

    customVenues.push(venue);
    await env.MARKET_KV.put(KV_CUSTOM_KEY, JSON.stringify(customVenues));
    return jsonResponse({ ok: true, venue, customVenues }, 201);
  }

  if (path === '/api/travel/sauna-custom-venue' && request.method === 'DELETE') {
    if (!env?.MARKET_KV) {
      return jsonResponse({ ok: false, code: 'KV_UNAVAILABLE', error: 'MARKET_KV binding missing' }, 503);
    }
    const body = await readJsonBody(request);
    const venueId = cleanStr(url.searchParams.get('id') || body?.id || body?.venueId, 80);
    if (!venueId) {
      return jsonResponse({ ok: false, code: 'INVALID_VENUE_ID', error: 'Venue id is required' }, 400);
    }

    const { customVenues, overrides } = await loadKvState(env);
    const next = customVenues.filter((x) => x.id !== venueId);
    if (next.length === customVenues.length) {
      return jsonResponse({ ok: false, code: 'NOT_FOUND', error: 'Custom venue not found' }, 404);
    }
    await env.MARKET_KV.put(KV_CUSTOM_KEY, JSON.stringify(next));
    if (overrides[venueId]) {
      delete overrides[venueId];
      await env.MARKET_KV.put(KV_OVERRIDES_KEY, JSON.stringify(overrides));
    }
    return jsonResponse({ ok: true, deletedId: venueId, customVenues: next });
  }

  return jsonResponse({ ok: false, error: 'Method not allowed' }, 405);
}
