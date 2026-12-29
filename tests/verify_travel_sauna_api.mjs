import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { handleBillingRequest } from '../billing-api.js';
import { handleTravelSaunaRequest } from '../travel-sauna-api.js';

function createMockKV() {
  const store = new Map();
  return {
    async get(key, opts) {
      if (!store.has(key)) return null;
      const val = store.get(key);
      return opts && opts.type === 'json' ? JSON.parse(val) : val;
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
  ADMIN_PASSCODE: 'test-passcode-123',
  LICENSE_SIGNING_SECRET: 'test-signing-secret-888'
};

async function call(handler, reqPath, { method = 'GET', headers = {}, body = null, customEnv = env } = {}) {
  const url = new URL(`https://finhub.test${reqPath}`);
  const init = { method, headers: { ...headers } };
  if (body !== null) {
    init.body = typeof body === 'string' ? body : JSON.stringify(body);
    if (!init.headers['Content-Type']) init.headers['Content-Type'] = 'application/json';
  }
  const request = new Request(url.toString(), init);
  const res = await handler(request, customEnv, url);
  const json = res && res.status !== 204 ? await res.json() : null;
  return { status: res?.status ?? 0, json, headers: res?.headers };
}

async function run() {
  // 0. Ensure sauna dataset is NOT exposed under public/data/
  const pubDataFiles = fs.readdirSync(path.resolve('public/data'));
  assert.ok(!pubDataFiles.some((f) => /sauna|bathhouse|lgbt|pride/i.test(f)), 'Sauna/pride data must NOT reside in public/data/');
  const wtJson = JSON.parse(fs.readFileSync(path.resolve('public/data/world_travel.json'), 'utf8'));
  assert.equal(wtJson.lgbtqFriendly, undefined, 'lgbtqFriendly must be removed from public world_travel.json');
  assert.equal(wtJson.prideCalendar, undefined, 'prideCalendar must be removed from public world_travel.json');

  // 1. Unauthenticated requests rejected with 401
  const rUnauth = await call(handleTravelSaunaRequest, '/api/travel/sauna-atlas');
  assert.equal(rUnauth.status, 401);

  const rUnauthPut = await call(handleTravelSaunaRequest, '/api/travel/sauna-overrides', {
    method: 'PUT',
    body: { venueId: 'jp-tyo-24kaikan', visited: true }
  });
  assert.equal(rUnauthPut.status, 401);

  const rUnauthPost = await call(handleTravelSaunaRequest, '/api/travel/sauna-custom-venue', {
    method: 'POST',
    body: { cityId: 'jp-tokyo', name: 'Test' }
  });
  assert.equal(rUnauthPost.status, 401);

  // 2. Tampered token rejected
  const rBadToken = await call(handleTravelSaunaRequest, '/api/travel/sauna-atlas', {
    headers: { Authorization: 'Bearer v1.fake.invalid' }
  });
  assert.equal(rBadToken.status, 401);

  // 3. Regular Pro license token (non-admin) MUST be rejected with 401
  const rIssue = await call(handleBillingRequest, '/api/admin/license/issue', {
    method: 'POST',
    headers: { 'X-Admin-Secret': env.ADMIN_API_SECRET },
    body: { plan: 'yearly', maxDevices: 2 }
  });
  assert.equal(rIssue.status, 200);
  const issuedKey = rIssue.json.licenses?.[0]?.key || rIssue.json.key;
  const rAct = await call(handleBillingRequest, '/api/license/activate', {
    method: 'POST',
    body: { key: issuedKey, deviceId: 'dev_001_test', deviceLabel: 'Test' }
  });
  assert.equal(rAct.status, 200);
  const rProAttempt = await call(handleTravelSaunaRequest, '/api/travel/sauna-atlas', {
    headers: { Authorization: `Bearer ${rAct.json.token}` }
  });
  assert.equal(rProAttempt.status, 401, 'Non-admin Pro user must not access sauna atlas');

  // 4. Admin unlock succeeds and grants access
  const rUnlock = await call(handleBillingRequest, '/api/admin/unlock', {
    method: 'POST',
    body: { password: env.ADMIN_PASSCODE, deviceId: 'adm-1' }
  });
  assert.equal(rUnlock.status, 200);
  const adminToken = rUnlock.json.token;
  const authHeader = { Authorization: `Bearer ${adminToken}` };

  const rAtlas = await call(handleTravelSaunaRequest, '/api/travel/sauna-atlas', { headers: authHeader });
  assert.equal(rAtlas.status, 200);
  assert.equal(rAtlas.headers.get('Cache-Control'), 'no-store');
  assert.ok(rAtlas.json.ok);

  const { worldCountries, chinaCities, stats } = rAtlas.json;
  assert.ok(worldCountries.length >= 25, `Expected >=25 world countries, got ${worldCountries.length}`);
  assert.ok(stats.worldCities >= 55, `Expected >=55 world cities, got ${stats.worldCities}`);
  assert.ok(stats.chinaHmtCities >= 5, `Expected >=5 HMT cities, got ${stats.chinaHmtCities}`);
  assert.ok(stats.chinaMainlandCities >= 25, `Expected >=25 mainland cities, got ${stats.chinaMainlandCities}`);

  // 5. Cross-check World ISO3 & China provCodes against map JSONs + uniqueness + bounds
  const worldMap = JSON.parse(fs.readFileSync(path.resolve('public/data/world-map.json'), 'utf8'));
  const chinaMap = JSON.parse(fs.readFileSync(path.resolve('public/data/china-map.json'), 'utf8'));
  const validIso3 = new Set(worldMap.countries.map((c) => c.iso3));
  const validProv = new Set(chinaMap.provinces.map((p) => p.code));
  const seenCityIds = new Set();
  const seenVenueIds = new Set();

  for (const c of worldCountries) {
    assert.ok(!['CHN', 'TWN', 'HKG', 'MAC'].includes(c.iso3), `China region ${c.iso3} must not appear in worldCountries`);
    assert.ok(validIso3.has(c.iso3), `Unknown ISO3: ${c.iso3}`);
    for (const ct of c.cities) {
      assert.ok(!seenCityIds.has(ct.id), `Duplicate city id: ${ct.id}`);
      seenCityIds.add(ct.id);
      assert.ok(ct.lon >= -180 && ct.lon <= 180 && ct.lat >= -60 && ct.lat <= 85, `Invalid coords for ${ct.id}`);
      assert.ok(Array.isArray(ct.venues) && ct.venues.length > 0, `Empty venues for ${ct.id}`);
      for (const v of ct.venues) {
        assert.ok(!seenVenueIds.has(v.id), `Duplicate venue id: ${v.id}`);
        seenVenueIds.add(v.id);
      }
    }
  }

  for (const ct of chinaCities) {
    assert.equal(ct.region, 'china');
    assert.ok(['hmt', 'mainland'].includes(ct.subRegion), `Invalid subRegion for ${ct.id}`);
    assert.ok(validProv.has(ct.provCode), `Unknown provCode ${ct.provCode} for ${ct.id}`);
    assert.ok(!seenCityIds.has(ct.id), `Duplicate city id: ${ct.id}`);
    seenCityIds.add(ct.id);
    assert.ok(ct.lon >= 73 && ct.lon <= 136 && ct.lat >= 18 && ct.lat <= 54, `Invalid China coords for ${ct.id}`);
    for (const v of ct.venues) {
      assert.ok(!seenVenueIds.has(v.id), `Duplicate venue id: ${v.id}`);
      seenVenueIds.add(v.id);
    }
  }

  // 6. KV Override persistence (visited / bookmarked / statusOverride / note)
  const rOv = await call(handleTravelSaunaRequest, '/api/travel/sauna-overrides', {
    method: 'PUT',
    headers: authHeader,
    body: {
      venueId: 'jp-tyo-24kaikan',
      visited: true,
      bookmarked: true,
      statusOverride: 'classic',
      note: '工作日傍晚人少'
    }
  });
  assert.equal(rOv.status, 200);
  assert.equal(rOv.json.override.visited, true);
  assert.equal(rOv.json.override.note, '工作日傍晚人少');

  const rAtlas2 = await call(handleTravelSaunaRequest, '/api/travel/sauna-atlas', { headers: authHeader });
  assert.equal(rAtlas2.json.overrides['jp-tyo-24kaikan'].bookmarked, true);

  // 7. Custom venue CRUD & validation
  const rBadCity = await call(handleTravelSaunaRequest, '/api/travel/sauna-custom-venue', {
    method: 'POST',
    headers: authHeader,
    body: { cityId: 'nonexistent-city', name: 'Bad' }
  });
  assert.equal(rBadCity.status, 400);

  const rAdd = await call(handleTravelSaunaRequest, '/api/travel/sauna-custom-venue', {
    method: 'POST',
    headers: authHeader,
    body: {
      cityId: 'tw-taipei',
      name: '测试私藏三温暖',
      district: '中山区',
      type: 'bathhouse',
      priceTier: '$$',
      highlights: '干净、环境好'
    }
  });
  assert.equal(rAdd.status, 201);
  const customId = rAdd.json.venue.id;
  assert.ok(customId.startsWith('custom-'));

  await call(handleTravelSaunaRequest, '/api/travel/sauna-overrides', {
    method: 'PUT',
    headers: authHeader,
    body: { venueId: customId, visited: true }
  });

  const rDel = await call(handleTravelSaunaRequest, `/api/travel/sauna-custom-venue?id=${encodeURIComponent(customId)}`, {
    method: 'DELETE',
    headers: authHeader
  });
  assert.equal(rDel.status, 200);
  const rAtlas3 = await call(handleTravelSaunaRequest, '/api/travel/sauna-atlas', { headers: authHeader });
  assert.equal(rAtlas3.json.customVenues.length, 0);
  assert.equal(rAtlas3.json.overrides[customId], undefined, 'Deleting custom venue should clean up its override');

  // 8. Admin password rotation invalidates existing token
  const rotatedEnv = { ...env, ADMIN_PASSCODE: 'rotated-passcode-456' };
  const rRotated = await call(handleTravelSaunaRequest, '/api/travel/sauna-atlas', {
    headers: authHeader,
    customEnv: rotatedEnv
  });
  assert.equal(rRotated.status, 401);
  assert.equal(rRotated.json.code, 'ADMIN_PASSWORD_ROTATED');

  // 9. Frontend module smoke test (locked state for non-admin)
  const saunaClientSrc = fs.readFileSync(path.resolve('public/finhub-world-travel-sauna.js'), 'utf8');
  const mockWin = {
    FinHubBilling: { isAdmin: () => false, getToken: () => '' },
    FinHubWorldTravel: { render: () => {} }
  };
  mockWin.window = mockWin;
  vm.runInNewContext(saunaClientSrc, {
    window: mockWin,
    document: { getElementById: () => null },
    console,
    Math,
    JSON,
    Set,
    Array,
    Object,
    String,
    Promise,
    encodeURIComponent,
    FormData: class {}
  });
  const lockedHtml = mockWin.FinHubTravelSauna.render();
  assert.ok(lockedHtml.includes('仅限管理员权限访问'), 'Non-admin render must show locked message');

  // 10. Verify Chinese IME guard & poster export methods exist and do not throw
  assert.equal(typeof mockWin.FinHubTravelSauna.onSearchCompStart, 'function');
  assert.equal(typeof mockWin.FinHubTravelSauna.onSearchCompEnd, 'function');
  assert.equal(typeof mockWin.FinHubTravelSauna.clearSearch, 'function');
  assert.equal(typeof mockWin.FinHubTravelSauna.openPoster, 'function');
  assert.equal(typeof mockWin.FinHubTravelSauna.closePoster, 'function');
  assert.equal(typeof mockWin.FinHubTravelSauna.setPosterOpt, 'function');
  assert.equal(typeof mockWin.FinHubTravelSauna.downloadPosterPng, 'function');

  // Verify IME composition suppresses partial DOM re-renders
  let renderCalls = 0;
  mockWin.FinHubWorldTravel.render = () => { renderCalls++; };
  mockWin.FinHubTravelSauna.onSearchCompStart();
  mockWin.FinHubTravelSauna.onSearch('dongj', { isComposing: true });
  mockWin.FinHubTravelSauna.onSearch('东京', { isComposing: true });
  assert.equal(renderCalls, 0, 'IME composition must NOT trigger full parent render');
  mockWin.FinHubTravelSauna.onSearchCompEnd('东京');
  assert.equal(renderCalls, 0, 'Search updates must use targeted partial DOM updates, never destroying input');

  // Check exported poster functions reference SVG export cleanly
  assert.ok(saunaClientSrc.includes('oncompositionstart'), 'Input must bind compositionstart');
  assert.ok(saunaClientSrc.includes('oncompositionend'), 'Input must bind compositionend');
  assert.ok(saunaClientSrc.includes('forExport'), 'Map SVG builders must support static export mode');
  assert.ok(saunaClientSrc.includes('drawGlobalPoster') && saunaClientSrc.includes('drawCityPoster'), 'Must support both global and single-city posters');

  // 11. Verify admin-only Pride 2027 poster endpoint & migrated LGBTQ+ datasets
  assert.equal(rAtlas.json.lgbtqFriendly.length, 12, 'Expected 12 LGBTQ+ friendly entries in admin API');
  assert.equal(rAtlas.json.prideCalendar.length, 9, 'Expected 9 classic Pride calendar entries in admin API');
  assert.equal(rAtlas.json.pride2027Pack.posters.length, 6, 'Expected 6 posters in 2027 Pride pack');
  assert.equal(rAtlas.json.pride2027Pack.schedule.length, 12, 'Expected 12 schedule rows in 2027 Pride pack');

  const rPosterUnauth = await call(handleTravelSaunaRequest, '/api/travel/pride-poster/P1_PRIDE');
  assert.equal(rPosterUnauth.status, 401, 'Unauthenticated poster request must return 401');

  const rPosterPro = await call(handleTravelSaunaRequest, '/api/travel/pride-poster/P1_PRIDE', {
    headers: { Authorization: `Bearer ${rAct.json.token}` }
  });
  assert.equal(rPosterPro.status, 401, 'Non-admin Pro user must not access Pride poster');

  // Put binary mock into KV and fetch as admin
  const fakeBytes = new Uint8Array([82, 73, 70, 70, 1, 2, 3, 4]).buffer;
  const origGet = env.MARKET_KV.get.bind(env.MARKET_KV);
  env.MARKET_KV.get = async (k, opts) => {
    if (k === 'admin:pride2027:P1_PRIDE' && opts?.type === 'arrayBuffer') return fakeBytes;
    return origGet(k, opts);
  };
  const posterUrl = new URL('https://finhub.test/api/travel/pride-poster/P1_PRIDE');
  const posterRes = await handleTravelSaunaRequest(
    new Request(posterUrl.toString(), { headers: authHeader }),
    env,
    posterUrl
  );
  assert.equal(posterRes.status, 200);
  assert.equal(posterRes.headers.get('Content-Type'), 'image/webp');
  assert.equal(posterRes.headers.get('Cache-Control'), 'private, no-store');
  env.MARKET_KV.get = origGet;

  console.log(
    `[OK] verify_travel_sauna_api passed: ${stats.worldCountries} world countries, ${stats.worldCities} world cities, ${stats.chinaHmtCities} HMT cities, ${stats.chinaMainlandCities} mainland cities, auth/KV CRUD/isolation verified.`
  );
}

run().catch((err) => {
  console.error('[FAIL] verify_travel_sauna_api:', err);
  process.exit(1);
});
