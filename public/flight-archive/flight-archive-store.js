/* ==========================================================================
   FinHub Flight Archive — Privacy-Isolated Local Store, Airport Dictionary
   Resolver & Six-Dimension Analytics Engine
   - Schema: davylab-flight-archive/1.0
   - Zero server upload: personal archives stay strictly in IndexedDB / localStorage
   - Default mode: 6 anonymous demo flights (FinHubFlightSampleSeed)
   ========================================================================== */
(function (root) {
  'use strict';

  const SCHEMA_VERSION = 'davylab-flight-archive/1.0';
  const IDB_NAME = 'finhub_flight_archive_idb_v1';
  const IDB_STORE = 'archives';
  const IDB_KEY = 'personal_archive';
  const LS_KEY = 'finhub_flight_archive_personal_v1';
  const LS_MODE_KEY = 'finhub_flight_archive_mode_v1';
  const DICT_URL = '/data/flight-airport-dict.json';
  const EARTH_CIRCUMFERENCE_KM = 40075;
  const EARTH_MOON_KM = 384400;

  let dictEntries = [];
  let dictByIata = new Map();
  let dictByName = new Map();
  let dictLoaded = false;
  let dictLoadPromise = null;

  function toRad(d) { return (d * Math.PI) / 180; }

  function haversineKm(lat1, lon1, lat2, lon2) {
    if (![lat1, lon1, lat2, lon2].every((v) => Number.isFinite(Number(v)))) return 0;
    const R = 6371;
    const dLat = toRad(Number(lat2) - Number(lat1));
    const dLon = toRad(Number(lon2) - Number(lon1));
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRad(Number(lat1))) * Math.cos(toRad(Number(lat2))) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return Math.round(R * c);
  }

  function normalizeAirportText(str) {
    if (!str) return '';
    return String(str)
      .trim()
      .replace(/[（(][^）)]*[）)]/g, '')
      .replace(/T[1-5]\b/gi, '')
      .replace(/(国际机场|机场|航站楼|International Airport|Intl Airport|Airport)/gi, '')
      .replace(/\s+/g, '')
      .toLowerCase();
  }

  function unpackDictRecord(raw) {
    if (!raw) return null;
    if (raw.iata && raw.name) {
      return {
        iata: String(raw.iata).toUpperCase(),
        name: raw.name,
        enName: raw.enName || raw.en || raw.name,
        city: raw.city || raw.name,
        region: raw.region || raw.country || '其他',
        country: raw.country || raw.region || '其他',
        continent: raw.continent || '亚洲',
        lat: Number(raw.lat),
        lon: Number(raw.lon),
        retired: Boolean(raw.retired),
        closedYear: raw.closedYear || null,
        aliases: Array.isArray(raw.aliases) ? raw.aliases : []
      };
    }
    return {
      iata: String(raw.i || '').toUpperCase(),
      name: raw.n || '',
      enName: raw.e || raw.n || '',
      city: raw.c || raw.n || '',
      region: raw.r || raw.co || '其他',
      country: raw.co || raw.r || '其他',
      continent: raw.ct || '亚洲',
      lat: Number(raw.la),
      lon: Number(raw.lo),
      retired: Boolean(raw.ret),
      closedYear: raw.cy || null,
      aliases: Array.isArray(raw.a) ? raw.a : []
    };
  }

  function loadDictionaryData(json) {
    const list = Array.isArray(json) ? json : (json && Array.isArray(json.airports) ? json.airports : []);
    dictEntries = [];
    dictByIata = new Map();
    dictByName = new Map();

    for (let i = 0; i < list.length; i++) {
      const rec = unpackDictRecord(list[i]);
      if (!rec || !rec.iata) continue;
      dictEntries.push(rec);

      if (!dictByIata.has(rec.iata)) dictByIata.set(rec.iata, []);
      dictByIata.get(rec.iata).push(rec);

      const keys = new Set();
      keys.add(rec.name.toLowerCase());
      keys.add(normalizeAirportText(rec.name));
      keys.add(rec.enName.toLowerCase());
      keys.add(normalizeAirportText(rec.enName));
      if (rec.city) keys.add(rec.city.toLowerCase());
      (rec.aliases || []).forEach((al) => {
        if (!al) return;
        keys.add(String(al).toLowerCase());
        keys.add(normalizeAirportText(al));
      });
      keys.forEach((k) => {
        if (!k) return;
        if (!dictByName.has(k)) dictByName.set(k, []);
        dictByName.get(k).push(rec);
      });
    }
    dictLoaded = dictEntries.length > 0;
    return dictEntries;
  }

  function ensureDictionaryLoaded() {
    if (dictLoaded) return Promise.resolve(dictEntries);
    if (dictLoadPromise) return dictLoadPromise;
    if (typeof fetch !== 'function') return Promise.resolve(dictEntries);
    dictLoadPromise = fetch(DICT_URL)
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => (j ? loadDictionaryData(j) : dictEntries))
      .catch(() => dictEntries);
    return dictLoadPromise;
  }

  function pickBestCandidate(candidates, flightDate) {
    if (!candidates || !candidates.length) return null;
    if (candidates.length === 1) return candidates[0];
    // Date-aware disambiguation for reused IATA codes (e.g. TAO Liuting closed 2021-08-12 -> Jiaodong)
    const yr = flightDate ? parseInt(String(flightDate).slice(0, 4), 10) : NaN;
    if (Number.isFinite(yr)) {
      const retiredCand = candidates.find((c) => c.retired && c.closedYear);
      const activeCand = candidates.find((c) => !c.retired);
      if (retiredCand && activeCand) {
        if (retiredCand.iata === 'TAO' && String(flightDate) < '2021-08-12') return retiredCand;
        if (yr < retiredCand.closedYear) return retiredCand;
        return activeCand;
      }
    }
    return candidates.find((c) => !c.retired) || candidates[0];
  }

  function toAirportObject(entry) {
    if (!entry) return null;
    return {
      name: entry.name,
      iata: entry.iata,
      city: entry.city,
      region: entry.region,
      country: entry.country,
      continent: entry.continent,
      lat: entry.lat,
      lon: entry.lon,
      retired: Boolean(entry.retired)
    };
  }

  function resolveAirport(input, flightDate) {
    if (!input) return { airport: null, matchType: 'none', score: 0 };

    // Already structured airport object with coordinates
    if (typeof input === 'object') {
      const hasCoords = Number.isFinite(Number(input.lat)) && Number.isFinite(Number(input.lon));
      if (input.iata && hasCoords) {
        // Enrich retired/region/continent if missing
        const iataU = String(input.iata).trim().toUpperCase();
        const nameStr = String(input.name || '').trim();
        const dictHit = resolveAirport(nameStr || iataU, flightDate).airport;
        return {
          airport: {
            name: nameStr || (dictHit ? dictHit.name : iataU),
            iata: iataU,
            city: input.city || (dictHit ? dictHit.city : nameStr || iataU),
            region: input.region || (dictHit ? dictHit.region : '其他'),
            country: input.country || (dictHit ? dictHit.country : '其他'),
            continent: input.continent || (dictHit ? dictHit.continent : '亚洲'),
            lat: Number(input.lat),
            lon: Number(input.lon),
            retired: typeof input.retired === 'boolean' ? input.retired : Boolean(dictHit && dictHit.retired)
          },
          matchType: 'exact',
          score: 1
        };
      }
      const probe = input.name || input.iata || input.city || '';
      return resolveAirport(probe, flightDate);
    }

    const raw = String(input).trim();
    if (!raw) return { airport: null, matchType: 'none', score: 0 };

    // 1. Check explicit 3-letter IATA token inside string (e.g. "上海浦东 (PVG)" or "PVG")
    const upper = raw.toUpperCase();
    if (/^[A-Z]{3}$/.test(upper) && dictByIata.has(upper)) {
      const picked = pickBestCandidate(dictByIata.get(upper), flightDate);
      return { airport: toAirportObject(picked), matchType: 'exact', score: 1 };
    }

    // 2. Exact lower / normalized name or alias match BEFORE generic IATA extraction
    // (Important so "青岛流亭 (TAO)" matches retired Liuting rather than Jiaodong!)
    const low = raw.toLowerCase();
    const norm = normalizeAirportText(raw);
    if (dictByName.has(low)) {
      const picked = pickBestCandidate(dictByName.get(low), flightDate);
      return { airport: toAirportObject(picked), matchType: 'exact', score: 1 };
    }
    if (norm && dictByName.has(norm)) {
      const picked = pickBestCandidate(dictByName.get(norm), flightDate);
      return { airport: toAirportObject(picked), matchType: 'alias', score: 0.95 };
    }

    // 3. Extract embedded IATA code like "上海浦东(PVG)" or "LHR London"
    const iataMatch = upper.match(/(?:^|[^A-Z])([A-Z]{3})(?:$|[^A-Z])/);
    if (iataMatch && dictByIata.has(iataMatch[1])) {
      const cands = dictByIata.get(iataMatch[1]);
      // Prefer candidate whose Chinese name appears inside raw
      const nameHit = cands.find((c) => raw.includes(c.name) || (c.aliases || []).some((a) => a && raw.includes(a)));
      const picked = nameHit || pickBestCandidate(cands, flightDate);
      return { airport: toAirportObject(picked), matchType: 'alias', score: 0.92 };
    }

    // 4. Fuzzy substring search across dictionary
    if (norm.length >= 2) {
      let best = null;
      let bestScore = 0;
      for (let i = 0; i < dictEntries.length; i++) {
        const e = dictEntries[i];
        const enNorm = normalizeAirportText(e.enName);
        const zhNorm = normalizeAirportText(e.name);
        const cityNorm = normalizeAirportText(e.city);
        let sc = 0;
        if (zhNorm && (zhNorm.includes(norm) || norm.includes(zhNorm))) {
          sc = Math.min(zhNorm.length, norm.length) / Math.max(zhNorm.length, norm.length) * 0.88;
        } else if (cityNorm && cityNorm.length >= 2 && norm.includes(cityNorm)) {
          sc = 0.72;
        } else if (enNorm && enNorm.length >= 3 && (enNorm.includes(norm) || norm.includes(enNorm))) {
          sc = 0.70;
        } else if (e.aliases && e.aliases.some((al) => {
          const an = normalizeAirportText(al);
          return an && (an.includes(norm) || norm.includes(an));
        })) {
          sc = 0.82;
        }
        if (sc > bestScore) {
          bestScore = sc;
          best = e;
        }
      }
      if (best && bestScore >= 0.55) {
        return { airport: toAirportObject(best), matchType: 'fuzzy', score: bestScore };
      }
    }

    return { airport: null, matchType: 'none', score: 0 };
  }

  function searchAirports(query, limit) {
    const max = limit || 12;
    const q = String(query || '').trim().toLowerCase();
    if (!q) return dictEntries.slice(0, max);
    const qNorm = normalizeAirportText(q);
    const scored = [];
    for (let i = 0; i < dictEntries.length; i++) {
      const e = dictEntries[i];
      let sc = 0;
      if (e.iata.toLowerCase() === q) sc = 100;
      else if (e.iata.toLowerCase().startsWith(q)) sc = 85;
      else if (e.name.toLowerCase() === q || normalizeAirportText(e.name) === qNorm) sc = 95;
      else if (e.name.toLowerCase().includes(q) || (qNorm && normalizeAirportText(e.name).includes(qNorm))) sc = 78;
      else if (e.city && e.city.toLowerCase().includes(q)) sc = 72;
      else if ((e.aliases || []).some((a) => String(a).toLowerCase().includes(q))) sc = 70;
      else if (e.enName.toLowerCase().includes(q)) sc = 55;
      else if (e.region.toLowerCase().includes(q) || e.country.toLowerCase().includes(q)) sc = 40;
      if (sc > 0) scored.push({ entry: e, sc });
    }
    scored.sort((a, b) => b.sc - a.sc || (a.entry.retired ? 1 : 0) - (b.entry.retired ? 1 : 0));
    return scored.slice(0, max).map((x) => x.entry);
  }

  function inferScope(dep, arr) {
    if (!dep || !arr) return null;
    if (dep.region === '中国内地' && arr.region === '中国内地') return 'domestic';
    return 'international_hmt';
  }

  function airportUniqueKey(ap) {
    if (!ap) return '';
    const iata = String(ap.iata || '').toUpperCase();
    // Preserve distinct physical airports that reused the same IATA (e.g. TAO Liuting retired vs TAO Jiaodong active)
    if (ap.retired) return `${iata}::RETIRED::${ap.name || ''}`;
    return iata || `NAME::${ap.name || ''}`;
  }

  function makeDedupKey(flt) {
    const d = String(flt.date || '').slice(0, 10);
    const fn = String(flt.flightNo || '').trim().toUpperCase().replace(/\s+/g, '');
    const dep = flt.departure && flt.departure.iata ? String(flt.departure.iata).toUpperCase() : '';
    return `${d}|${fn}|${dep}`;
  }

  // ---------- IndexedDB + localStorage Privacy Persistence ----------
  function openIdb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') {
        reject(new Error('IndexedDB unavailable'));
        return;
      }
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
    });
  }

  async function savePersonalArchive(archiveObj) {
    const payload = {
      schema: SCHEMA_VERSION,
      exportedAt: archiveObj.exportedAt || new Date().toISOString(),
      source: archiveObj.source || '用户本地导入',
      flights: Array.isArray(archiveObj.flights) ? archiveObj.flights : []
    };
    try {
      const db = await openIdb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(payload, IDB_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (_) {
      // Fallback handled below
    }
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LS_KEY, JSON.stringify(payload));
      }
    } catch (_) {
      // IndexedDB holds large datasets when localStorage quota is full
    }
    return payload;
  }

  async function loadPersonalArchive() {
    try {
      const db = await openIdb();
      const val = await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(IDB_KEY);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
      db.close();
      if (val && Array.isArray(val.flights) && val.flights.length) return val;
    } catch (_) {}

    try {
      if (typeof localStorage !== 'undefined') {
        const raw = localStorage.getItem(LS_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && Array.isArray(parsed.flights) && parsed.flights.length) return parsed;
        }
      }
    } catch (_) {}
    return null;
  }

  async function clearPersonalArchive() {
    try {
      const db = await openIdb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).delete(IDB_KEY);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      db.close();
    } catch (_) {}
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.removeItem(LS_KEY);
        localStorage.setItem(LS_MODE_KEY, 'demo');
      }
    } catch (_) {}
  }

  function getSavedMode() {
    try {
      if (typeof localStorage !== 'undefined') {
        return localStorage.getItem(LS_MODE_KEY) || 'demo';
      }
    } catch (_) {}
    return 'demo';
  }

  function setSavedMode(mode) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(LS_MODE_KEY, mode === 'personal' ? 'personal' : 'demo');
      }
    } catch (_) {}
  }

  function buildStandardExportJson(flights, sourceLabel) {
    const list = Array.isArray(flights) ? flights : [];
    const comp = list.filter((f) => f.status !== 'upcoming');
    const up = list.filter((f) => f.status === 'upcoming');
    const inc = list.filter((f) => f.incomplete);
    const years = Array.from(new Set(list.map((f) => Number(f.year)).filter(Number.isFinite))).sort((a, b) => a - b);
    return {
      schema: SCHEMA_VERSION,
      exportedAt: new Date().toISOString(),
      source: sourceLabel || 'FinHub Flight Archive Export',
      summary: {
        totalRecords: list.length,
        completedCount: comp.length,
        upcomingCount: up.length,
        incompleteCount: inc.length,
        completedDistanceKm: comp.reduce((s, f) => s + (Number(f.distanceKm) || 0), 0),
        totalDistanceKm: list.reduce((s, f) => s + (Number(f.distanceKm) || 0), 0),
        years
      },
      flights: list
    };
  }

  // ---------- Global Filtering ----------
  function applyFilters(allFlights, filters, options) {
    const opts = options || {};
    const f = filters || {};
    const list = Array.isArray(allFlights) ? allFlights : [];
    const includeUpcoming = Boolean(f.includeUpcoming);
    const scope = f.scope || 'all';
    const years = Array.isArray(f.years) ? f.years.map(Number).filter(Number.isFinite) : [];

    return list.filter((rec) => {
      if (!includeUpcoming && rec.status === 'upcoming') return false;
      if (!opts.ignoreYears && years.length > 0 && !years.includes(Number(rec.year))) return false;
      if (scope === 'domestic' && rec.scope !== 'domestic') return false;
      if (scope === 'international_hmt' && rec.scope !== 'international_hmt') return false;
      return true;
    });
  }

  function getAvailableYears(allFlights, includeUpcoming) {
    const list = Array.isArray(allFlights) ? allFlights : [];
    const set = new Set();
    for (let i = 0; i < list.length; i++) {
      if (!includeUpcoming && list[i].status === 'upcoming') continue;
      const y = Number(list[i].year);
      if (Number.isFinite(y) && y >= 1970 && y <= 2100) set.add(y);
    }
    return Array.from(set).sort((a, b) => b - a);
  }

  function classifyTimeBucket(depTime) {
    if (!depTime || typeof depTime !== 'string') return 'unknown';
    const m = depTime.match(/^(\d{1,2}):(\d{2})/);
    if (!m) return 'unknown';
    const h = parseInt(m[1], 10);
    if (h >= 6 && h < 12) return 'morning';
    if (h >= 12 && h < 18) return 'afternoon';
    if (h >= 18 && h < 23) return 'evening';
    return 'redeye';
  }

  // ---------- Six-Dimension Analytics Engine ----------
  function computeAnalytics(allFlights, filters) {
    const f = filters || { years: [], includeUpcoming: false, scope: 'all' };
    const filtered = applyFilters(allFlights, f);
    const yearAxisSource = applyFilters(allFlights, f, { ignoreYears: true });

    let totalDistanceKm = 0;
    let domesticCount = 0;
    let intlCount = 0;
    let domesticKm = 0;
    let intlKm = 0;
    let incompleteCount = 0;
    let upcomingCount = 0;
    let validRouteCount = 0;

    const continents = new Set();
    const regions = new Set();
    const cities = new Set();
    const airportsMap = new Map();
    const airlinesMap = new Map();
    const routesMap = new Map();
    const monthBuckets = Array.from({ length: 12 }, (_, idx) => ({ month: idx + 1, count: 0, distanceKm: 0 }));
    const timeBuckets = { morning: 0, afternoon: 0, evening: 0, redeye: 0, unknown: 0 };
    const yearMonthMap = new Map();

    let longestFlight = null;
    let shortestFlight = null;
    let northernmost = null;
    let southernmost = null;
    let firstFlight = null;
    let latestFlight = null;

    function recordAirportVisit(ap, kind, dateStr) {
      if (!ap || (!ap.iata && !ap.name)) return;
      if (ap.continent) continents.add(ap.continent);
      if (ap.region) regions.add(ap.region);
      if (ap.city) cities.add(`${ap.region || ''}:${ap.city}`);

      const key = airportUniqueKey(ap);
      if (!airportsMap.has(key)) {
        airportsMap.set(key, {
          key,
          iata: ap.iata || '???',
          name: ap.name || ap.iata,
          city: ap.city || ap.name || '',
          region: ap.region || ap.country || '其他',
          country: ap.country || ap.region || '其他',
          continent: ap.continent || '亚洲',
          lat: Number(ap.lat),
          lon: Number(ap.lon),
          retired: Boolean(ap.retired),
          departures: 0,
          arrivals: 0,
          total: 0,
          firstVisit: dateStr || '',
          lastVisit: dateStr || ''
        });
      }
      const item = airportsMap.get(key);
      if (kind === 'dep') item.departures += 1;
      else item.arrivals += 1;
      item.total += 1;
      if (dateStr) {
        if (!item.firstVisit || dateStr < item.firstVisit) item.firstVisit = dateStr;
        if (!item.lastVisit || dateStr > item.lastVisit) item.lastVisit = dateStr;
      }

      if (Number.isFinite(item.lat)) {
        if (!northernmost || item.lat > northernmost.lat) northernmost = item;
        if (!southernmost || item.lat < southernmost.lat) southernmost = item;
      }
    }

    for (let i = 0; i < filtered.length; i++) {
      const flt = filtered[i];
      const dist = Number(flt.distanceKm) || 0;
      totalDistanceKm += dist;

      if (flt.incomplete) incompleteCount += 1;
      if (flt.status === 'upcoming') upcomingCount += 1;

      if (flt.scope === 'domestic') {
        domesticCount += 1;
        domesticKm += dist;
      } else if (flt.scope === 'international_hmt') {
        intlCount += 1;
        intlKm += dist;
      }

      const dateStr = flt.date || '';
      if (dateStr) {
        if (!firstFlight || dateStr < firstFlight.date) firstFlight = flt;
        if (!latestFlight || dateStr > latestFlight.date) latestFlight = flt;
      }

      // Month & Year-Month
      const m = Number(flt.month) || (dateStr ? parseInt(dateStr.slice(5, 7), 10) : 0);
      if (m >= 1 && m <= 12) {
        monthBuckets[m - 1].count += 1;
        monthBuckets[m - 1].distanceKm += dist;
      }
      if (dateStr && dateStr.length >= 7) {
        const ym = dateStr.slice(0, 7);
        if (!yearMonthMap.has(ym)) yearMonthMap.set(ym, { ym, count: 0, distanceKm: 0 });
        const ymEntry = yearMonthMap.get(ym);
        ymEntry.count += 1;
        ymEntry.distanceKm += dist;
      }

      // Time of day
      timeBuckets[classifyTimeBucket(flt.depTime)] += 1;

      // Airline
      if (flt.airline) {
        if (!airlinesMap.has(flt.airline)) {
          airlinesMap.set(flt.airline, { airline: flt.airline, count: 0, distanceKm: 0, routes: new Set() });
        }
        const al = airlinesMap.get(flt.airline);
        al.count += 1;
        al.distanceKm += dist;
        if (flt.departure && flt.arrival) {
          al.routes.add(`${flt.departure.iata}-${flt.arrival.iata}`);
        }
      }

      // Airports
      if (flt.departure) recordAirportVisit(flt.departure, 'dep', dateStr);
      if (flt.arrival) recordAirportVisit(flt.arrival, 'arr', dateStr);

      // Routes & Extremes
      if (flt.departure && flt.arrival && Number.isFinite(Number(flt.departure.lat)) && Number.isFinite(Number(flt.arrival.lat))) {
        validRouteCount += 1;
        const kA = airportUniqueKey(flt.departure);
        const kB = airportUniqueKey(flt.arrival);
        const pair = kA <= kB ? [flt.departure, flt.arrival, `${kA}__${kB}`] : [flt.arrival, flt.departure, `${kB}__${kA}`];
        const rKey = pair[2];
        if (!routesMap.has(rKey)) {
          routesMap.set(rKey, {
            key: rKey,
            a: pair[0],
            b: pair[1],
            scope: flt.scope || inferScope(flt.departure, flt.arrival),
            count: 0,
            totalKm: 0,
            distanceKm: dist || haversineKm(pair[0].lat, pair[0].lon, pair[1].lat, pair[1].lon),
            airlines: new Set(),
            hasUpcoming: false,
            flights: []
          });
        }
        const rObj = routesMap.get(rKey);
        rObj.count += 1;
        rObj.totalKm += dist;
        if (flt.airline) rObj.airlines.add(flt.airline);
        if (flt.status === 'upcoming') rObj.hasUpcoming = true;
        rObj.flights.push(flt);

        if (dist > 0) {
          if (!longestFlight || dist > Number(longestFlight.distanceKm)) longestFlight = flt;
          if (!shortestFlight || dist < Number(shortestFlight.distanceKm)) shortestFlight = flt;
        }
      }
    }

    // Dimension 2: Annual evolution (built from yearAxisSource so year pills & bar clicks remain responsive)
    const annualMap = new Map();
    for (let i = 0; i < yearAxisSource.length; i++) {
      const flt = yearAxisSource[i];
      const y = Number(flt.year);
      if (!Number.isFinite(y)) continue;
      if (!annualMap.has(y)) {
        annualMap.set(y, { year: y, count: 0, distanceKm: 0, domesticCount: 0, intlCount: 0, upcomingCount: 0 });
      }
      const row = annualMap.get(y);
      row.count += 1;
      row.distanceKm += Number(flt.distanceKm) || 0;
      if (flt.scope === 'domestic') row.domesticCount += 1;
      else if (flt.scope === 'international_hmt') row.intlCount += 1;
      if (flt.status === 'upcoming') row.upcomingCount += 1;
    }
    const annualSeries = Array.from(annualMap.values()).sort((a, b) => a.year - b.year);

    // Dimension 3: Airlines
    const airlines = Array.from(airlinesMap.values()).map((a) => ({
      airline: a.airline,
      count: a.count,
      distanceKm: a.distanceKm,
      routeCount: a.routes.size,
      shareCountPct: filtered.length ? (a.count / filtered.length) * 100 : 0,
      shareKmPct: totalDistanceKm ? (a.distanceKm / totalDistanceKm) * 100 : 0
    }));

    // Dimension 4: Airports, Routes, Retired
    const allAirports = Array.from(airportsMap.values()).sort((a, b) => b.total - a.total || a.iata.localeCompare(b.iata));
    const allRoutes = Array.from(routesMap.values())
      .map((r) => ({ ...r, airlines: Array.from(r.airlines) }))
      .sort((a, b) => b.count - a.count || b.totalKm - a.totalKm);
    const retiredAirports = allAirports.filter((a) => a.retired);

    // Dimension 5: 4-level Geo Drilldown (Continent -> Region -> City -> Airport)
    const geoMap = new Map();
    for (let i = 0; i < allAirports.length; i++) {
      const ap = allAirports[i];
      if (!geoMap.has(ap.continent)) {
        geoMap.set(ap.continent, { name: ap.continent, total: 0, regionMap: new Map() });
      }
      const cNode = geoMap.get(ap.continent);
      cNode.total += ap.total;

      if (!cNode.regionMap.has(ap.region)) {
        cNode.regionMap.set(ap.region, { name: ap.region, total: 0, cityMap: new Map() });
      }
      const rNode = cNode.regionMap.get(ap.region);
      rNode.total += ap.total;

      const cityName = ap.city || ap.name;
      if (!rNode.cityMap.has(cityName)) {
        rNode.cityMap.set(cityName, { name: cityName, total: 0, airports: [] });
      }
      const ctNode = rNode.cityMap.get(cityName);
      ctNode.total += ap.total;
      ctNode.airports.push(ap);
    }

    const geoTree = Array.from(geoMap.values())
      .sort((a, b) => b.total - a.total)
      .map((c) => ({
        name: c.name,
        total: c.total,
        regions: Array.from(c.regionMap.values())
          .sort((a, b) => b.total - a.total)
          .map((r) => ({
            name: r.name,
            total: r.total,
            cities: Array.from(r.cityMap.values())
              .sort((a, b) => b.total - a.total)
              .map((ct) => ({
                name: ct.name,
                total: ct.total,
                airports: ct.airports.sort((a, b) => b.total - a.total)
              }))
          }))
      }));

    // Dimension 6: Busiest month
    let busiestMonth = null;
    yearMonthMap.forEach((entry) => {
      if (!busiestMonth || entry.count > busiestMonth.count || (entry.count === busiestMonth.count && entry.distanceKm > busiestMonth.distanceKm)) {
        busiestMonth = entry;
      }
    });

    const scopeTotal = domesticCount + intlCount;
    const yearsInView = Array.from(new Set(filtered.map((x) => Number(x.year)).filter(Number.isFinite))).sort((a, b) => a - b);

    return {
      filteredFlights: filtered,
      kpi: {
        flightCount: filtered.length,
        validRouteCount,
        incompleteCount,
        upcomingCount,
        totalDistanceKm,
        earthLaps: totalDistanceKm / EARTH_CIRCUMFERENCE_KM,
        moonRatioPct: (totalDistanceKm / EARTH_MOON_KM) * 100,
        continentCount: continents.size,
        continents: Array.from(continents),
        regionCount: regions.size,
        cityCount: cities.size,
        airportCount: allAirports.length,
        airlineCount: airlines.length,
        domesticCount,
        intlCount,
        domesticKm,
        intlKm,
        domesticPct: scopeTotal ? (domesticCount / scopeTotal) * 100 : 0,
        intlPct: scopeTotal ? (intlCount / scopeTotal) * 100 : 0,
        minYear: yearsInView.length ? yearsInView[0] : null,
        maxYear: yearsInView.length ? yearsInView[yearsInView.length - 1] : null,
        yearSpanCount: yearsInView.length ? (yearsInView[yearsInView.length - 1] - yearsInView[0] + 1) : 0,
        yearsInView
      },
      annualSeries,
      airlines,
      airports: allAirports,
      routes: allRoutes,
      topRoutes: allRoutes.slice(0, 10),
      retiredAirports,
      geoTree,
      habits: {
        monthly: monthBuckets,
        timeOfDay: timeBuckets,
        extremes: {
          longestFlight,
          shortestFlight,
          northernmost,
          southernmost,
          busiestMonth,
          firstFlight,
          latestFlight
        }
      }
    };
  }

  function getFlightsForAirport(flights, airportKey) {
    return (flights || []).filter((f) => {
      const dk = f.departure ? airportUniqueKey(f.departure) : '';
      const ak = f.arrival ? airportUniqueKey(f.arrival) : '';
      return dk === airportKey || ak === airportKey;
    }).sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }

  const api = {
    SCHEMA_VERSION,
    EARTH_CIRCUMFERENCE_KM,
    EARTH_MOON_KM,
    haversineKm,
    inferScope,
    airportUniqueKey,
    makeDedupKey,
    loadDictionaryData,
    ensureDictionaryLoaded,
    getDictionaryCount: () => dictEntries.length,
    getRetiredDictionaryCount: () => dictEntries.filter((x) => x.retired).length,
    resolveAirport,
    searchAirports,
    savePersonalArchive,
    loadPersonalArchive,
    clearPersonalArchive,
    getSavedMode,
    setSavedMode,
    buildStandardExportJson,
    applyFilters,
    getAvailableYears,
    computeAnalytics,
    getFlightsForAirport
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.FinHubFlightArchiveStore = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
