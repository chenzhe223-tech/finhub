import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import assert from 'node:assert/strict';

import {
  getAlertLevel,
  parseRssItems,
  classifyBreakingSecurityItems,
  computeGsriComposite,
  detectCrossFlowResonance,
  buildDeterministicAiBrief,
  handleSecurityRadarRequest
} from '../security-radar-api.js';

const ROOT = process.cwd();

// 1. Validate baseline dataset
const baselinePath = path.join(ROOT, 'public/data/global-security-baseline.json');
const baseline = JSON.parse(fs.readFileSync(baselinePath, 'utf8'));
assert.equal(baseline.chokepoints.length, 6, 'Expected 6 maritime chokepoints');
assert.equal(baseline.airspaceZones.length, 4, 'Expected 4 monitored airspace zones');
assert.equal(baseline.capitalSignals.length, 12, 'Expected 12 capital flow signals');
assert.equal(baseline.usNavalFleetCatalog.length, 17, 'Expected 17 US naval CSG/ARG baseline units (all 11 carriers + 6 amphibs incl. maintenance/inport)');
assert.equal(baseline.hotspots.length, 6, 'Expected 6 global security theaters');
const weightSum = Object.values(baseline.methodology.weights).reduce((a, b) => a + b, 0);
assert.ok(Math.abs(weightSum - 1.0) < 1e-6, `Weights must sum to 1.0, got ${weightSum}`);
assert.ok(baseline.methodology.disclaimer.includes('非实时'), 'Disclaimer must disclose non-live GPS naval OSINT');

// 2. Validate RSS parser
const sampleRss = `<?xml version="1.0" encoding="UTF-8"?>
<rss><channel>
  <item>
    <title><![CDATA[USNI News Fleet and Marine Tracker: USS George Washington in Western Pacific]]></title>
    <link>https://news.usni.org/2026/12/20/fleet-tracker</link>
    <pubDate>Sun, 20 Dec 2026 12:00:00 +0000</pubDate>
    <description>Carrier Strike Group 5 operating in the Philippine Sea.</description>
  </item>
</channel></rss>`;
const parsedRss = parseRssItems(sampleRss, 'USNI News');
assert.equal(parsedRss.length, 1, 'RSS parser must extract 1 item');
assert.equal(parsedRss[0].date, '2026-12-20');
assert.ok(parsedRss[0].title.includes('George Washington'));

// 3. Validate GSRI composite & resonance detection
const mockFlows = {
  trade: {
    score: 72,
    sourceState: 'LIVE',
    sourceLabel: 'Test Trade',
    chokepoints: baseline.chokepoints.map((c, idx) => ({
      ...c,
      riskScore: idx === 0 ? 78 : idx === 1 ? 70 : 45,
      status: idx < 2 ? 'elevated' : 'watch',
      statusLabel: idx < 2 ? '绕行/承压' : '重点警戒',
      recentMentions72h: idx < 2 ? 6 : 1
    })),
    recentAlerts: []
  },
  capital: {
    score: 48,
    liveCount: 12,
    totalCount: 12,
    sourceState: 'LIVE',
    sourceLabel: 'Test Capital',
    regime: { code: 'CAUTIOUS', label: '审慎平衡定价' },
    highlights: ['黄金 5 日温和走高'],
    signals: baseline.capitalSignals.map(s => ({ ...s, price: 100, chg1dPct: 0.5, chg5dPct: 1.8, liveState: 'LIVE' }))
  },
  aviation: {
    score: 64,
    liveZones: 4,
    totalZones: 4,
    sourceState: 'LIVE',
    sourceLabel: 'Test Aviation',
    zones: baseline.airspaceZones.map(z => ({ ...z, liveFlights: 210, deviationPct: -28.5, riskScore: z.notamLevel <= 2 ? 70 : 40, liveState: 'OPENSKY_LIVE' })),
    recentAlerts: []
  },
  naval: {
    score: 74,
    deployedCarriersCount: 4,
    deployedTotalCount: 6,
    sourceState: 'OSINT_FEED',
    sourceLabel: 'Test Naval OSINT',
    vessels: baseline.usNavalFleetCatalog.map(v => ({
      hull: v.hull,
      name: v.name,
      nameEn: v.nameEn,
      type: v.type.includes('ARG') ? 'ARG' : 'CSG',
      fleet: v.defaultFleet,
      homeport: v.homeport,
      region: v.defaultRegion,
      status: v.defaultStatus,
      statusLevel: v.statusLevel,
      lat: v.lat,
      lon: v.lon,
      theaterId: v.theaterId,
      coordPrecision: 'AOR_THEATER_CENTROID',
      osintMentions14d: 2,
      latestIntel: null
    })),
    recentReports: []
  }
};

const gsri = computeGsriComposite(mockFlows);
assert.ok(gsri.compositeScore >= 0 && gsri.compositeScore <= 100, 'GSRI composite must be 0..100');
assert.equal(gsri.theaters.length, 6, 'Expected 6 scored theaters');
assert.equal(gsri.theaters[0].id, 'middle-east', 'Middle East should rank #1 under mock stress');
assert.equal(getAlertLevel(85).code, 'L5');
assert.equal(getAlertLevel(15).code, 'L1');

const resonance = detectCrossFlowResonance(gsri, mockFlows);
assert.ok(resonance.some(r => r.type === 'CONVERGENCE'), 'Should detect multi-flow convergence');
assert.ok(resonance.some(r => r.type === 'PRICING_GAP'), 'Should detect physical vs financial pricing gap');

const mockSnapshot = {
  ok: true,
  fetchedAt: '2026-12-28 14:00 CST',
  disclaimer: baseline.methodology.disclaimer,
  gsri,
  resonanceSignals: resonance,
  breakingEvents: [],
  flows: mockFlows
};

// 4. Validate deterministic AI brief & Worker endpoint contract (via mock KV, zero network)
const detBrief = buildDeterministicAiBrief(mockSnapshot, '如果霍尔木兹海峡封锁 7 天会怎样？');
assert.ok(detBrief.executiveSummary.includes('GSRI'));
assert.ok(detBrief.scenarioAnswer && detBrief.scenarioAnswer.includes('霍尔木兹'));
assert.ok(detBrief.assetWatchlist.length >= 4);

const mockEnv = {
  MARKET_KV: {
    get: async (key) => (key === 'latest_security_radar_v1' ? mockSnapshot : null),
    put: async () => {}
  }
};

const nonMatch = await handleSecurityRadarRequest(new Request('https://finhub.test/api/other'), mockEnv, new URL('https://finhub.test/api/other'));
assert.equal(nonMatch, null, 'Non-matching path must return null');

const optResp = await handleSecurityRadarRequest(new Request('https://finhub.test/api/security-radar', { method: 'OPTIONS' }), mockEnv, new URL('https://finhub.test/api/security-radar'));
assert.equal(optResp.status, 204);

const getResp = await handleSecurityRadarRequest(new Request('https://finhub.test/api/security-radar', { method: 'GET' }), mockEnv, new URL('https://finhub.test/api/security-radar'));
assert.equal(getResp.status, 200);
const getJson = await getResp.json();
assert.equal(getJson.cached, true);
assert.equal(getJson.gsri.compositeScore, gsri.compositeScore);

const postResp = await handleSecurityRadarRequest(
  new Request('https://finhub.test/api/security-radar/ai-brief', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ question: '台海演训对芯片与空域的影响？' })
  }),
  mockEnv,
  new URL('https://finhub.test/api/security-radar/ai-brief')
);
assert.equal(postResp.status, 200);
const postJson = await postResp.json();
assert.equal(postJson.ok, true);
assert.equal(postJson.needsApiKey, true);
assert.ok(postJson.brief.scenarioAnswer.includes('西太'));

// 5. Strict Zero-Beige & Zero-Internal-Jargon CSS & JS audit
const cssSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-global-security.css'), 'utf8');
const jsSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-global-security.js'), 'utf8');
const geoSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-world-geo.js'), 'utf8');
const navalAssetsSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-naval-assets.js'), 'utf8');
const worldMapJson = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/world-map.json'), 'utf8'));
const forbiddenBeige = ['#F7F4EC', '#EFEAE0', '#FDF6E3', '#DDD5C5', '#B8862D'];
for (const hex of forbiddenBeige) {
  assert.ok(!cssSrc.toUpperCase().includes(hex), `Beige token ${hex} found in CSS`);
  assert.ok(!jsSrc.toUpperCase().includes(hex), `Beige token ${hex} found in JS`);
}
for (const badTerm of ['3D纸雕', '6层立体纸雕', '纸雕柱', '纸雕']) {
  assert.ok(!jsSrc.includes(badTerm), `Forbidden internal term "${badTerm}" found in finhub-global-security.js`);
}

// 6. Frontend DOM, Real-Geo 2D Map, USN+PLAN Dossier & IME sandbox simulation
const rootEl = { id: 'global-security-module-root', innerHTML: '' };
const sandbox = {
  window: {},
  document: {
    activeElement: null,
    getElementById: (id) => (id === 'global-security-module-root' ? rootEl : null)
  },
  localStorage: {
    _m: {},
    getItem(k) { return this._m[k] || null; },
    setItem(k, v) { this._m[k] = String(v); }
  },
  fetch: async (url) => {
    if (String(url).includes('world-map.json')) return { ok: true, json: async () => worldMapJson };
    if (String(url).includes('global-security-baseline.json')) return { ok: true, json: async () => baseline };
    if (String(url).includes('/api/security-radar/ai-brief')) return { ok: true, json: async () => ({ ok: true, needsApiKey: true, brief: detBrief }) };
    if (String(url).includes('/api/security-radar')) return { ok: true, json: async () => mockSnapshot };
    return { ok: false, json: async () => ({}) };
  },
  console
};
sandbox.window = sandbox;
vm.runInNewContext(geoSrc, sandbox, { filename: 'finhub-world-geo.js' });
vm.runInNewContext(navalAssetsSrc, sandbox, { filename: 'finhub-naval-assets.js' });
sandbox.window.FinHubWorldGeo.setMapData(worldMapJson);
vm.runInNewContext(jsSrc, sandbox, { filename: 'finhub-global-security.js' });

const api = sandbox.window.FinHubGlobalSecurity;
assert.ok(api, 'window.FinHubGlobalSecurity must be registered');
await api.init();
assert.ok(rootEl.innerHTML.includes('全球安全态势四流交叉监测台'), 'Main title must render');
assert.ok(rootEl.innerHTML.includes('fh-sec-3d-canvas'), 'Default 3D tactical sandbox canvas must render');
assert.ok(rootEl.innerHTML.includes('fh-sec-legend-bar'), 'Fixed 5-item visual legend bar must render');
assert.ok(!rootEl.innerHTML.includes('纸雕'), 'Rendered UI must contain zero internal papercraft wording');

api.setMapViewMode('2d');
assert.ok(rootEl.innerHTML.includes('<svg viewBox="0 0 960 470"'), 'Real-geography 2D Robinson SVG map must render when toggled');
assert.ok(rootEl.innerHTML.includes('data-layer="land"') && rootEl.innerHTML.includes('fh-hatch-l1'), '2D map must use Natural Earth 110m countries & hatched airspaces');
api.setMapViewMode('3d');
assert.ok(rootEl.innerHTML.includes('AI 四流交叉印证与情景推演舱'), 'AI cockpit must render');

// Verify all 5 tabs & A/B dual theme
for (const t of ['theaters', 'trade', 'capital', 'aviation', 'naval']) {
  api.setTab(t);
  assert.ok(rootEl.innerHTML.length > 1000, `Tab ${t} rendered empty`);
}
api.setTheme('dark');
assert.ok(rootEl.innerHTML.includes('data-theme="dark"'), 'Theme A (dark) toggle failed');
api.setTheme('light');
assert.ok(rootEl.innerHTML.includes('data-theme="light"'), 'Theme B (light) toggle failed');

// Verify USN + PLAN dual sections, ALL 6 US Navy fleets (incl. 4th fleet & maintenance/inport ships), and clickable Fleet Dossier Modal
api.setTab('naval');
assert.ok(rootEl.innerHTML.includes('美军舰队全球动向分布'), 'Restored US Navy Global Deployment Distribution AOR module must render');
for (const fleetName of ['第 7 舰队', '第 5 舰队', '第 6 舰队', '第 2 舰队', '第 3 舰队', '第 4 舰队']) {
  assert.ok(rootEl.innerHTML.includes(fleetName), `Missing ${fleetName} in global distribution panel`);
}
assert.ok(rootEl.innerHTML.includes('CVN-74') && rootEl.innerHTML.includes('CVN-76') && rootEl.innerHTML.includes('CVN-77'), 'Maintenance/inport carriers (Stennis/Reagan/Bush) must be displayed');
assert.ok(rootEl.innerHTML.includes('船厂维修/大修') && rootEl.innerHTML.includes('母港休整'), 'Maintenance and inport statuses must be explicitly shown');
assert.ok(rootEl.innerHTML.includes('USN · 美军主力航母与两栖编队'), 'USN section banner must render');

assert.ok(rootEl.innerHTML.includes('导出美国整体舰队海报（PNG）'), 'Global US fleets poster export button must render');
// Verify clicking any fleet opens its full Fleet Dossier Modal with single-fleet export button and switching/closing works
api.openFleetDossier('2nd', 'CVN-74');
assert.ok(rootEl.innerHTML.includes('fh-sec-modal-backdrop'), 'Clicking fleet card must open Fleet Dossier Modal');
assert.ok(rootEl.innerHTML.includes('导出本舰队档案海报（PNG）'), 'Single fleet dossier modal must expose direct poster export button');
assert.ok(rootEl.innerHTML.includes('美海军第 2 舰队') && rootEl.innerHTML.includes('纽波特纽斯造船厂') && rootEl.innerHTML.includes('CVN-74'), '2nd Fleet dossier must render HQ, bases and maintenance ship CVN-74');
api.openFleetDossier('4th');
assert.ok(rootEl.innerHTML.includes('美海军第 4 舰队') && rootEl.innerHTML.includes('佛罗里达州梅波特'), 'Switching to 4th Fleet dossier inside modal must work');
api.closeFleetDossier();
assert.ok(!rootEl.innerHTML.includes('fh-sec-modal-backdrop'), 'Closing Fleet Dossier Modal must dismiss overlay');
assert.ok(rootEl.innerHTML.includes('PLAN · 中国海军航母与大型两栖编队'), 'PLAN section banner must render');
assert.ok(rootEl.innerHTML.includes('CV-18 福建舰') && rootEl.innerHTML.includes('LHD-51 四川舰') && rootEl.innerHTML.includes('LHD-31 海南舰'), 'PLAN capital fleet & Type 075 must render');
assert.ok(rootEl.innerHTML.includes('fh-sec-spec-grid'), '6-cell technical spec grid must render');

const beforeHtml = rootEl.innerHTML;
api.onImeStart('naval');
api.onSearchInput('naval', { value: 'huasheng' }, { isComposing: true });
assert.equal(rootEl.innerHTML, beforeHtml, 'IME composition must NOT trigger re-render mid-pinyin');
api.onImeEnd('naval', { value: '华盛顿' });
const tabBodyHtml = rootEl.innerHTML.split('fh-sec-faction-banner')[1] || '';
assert.ok(tabBodyHtml.includes('CVN-73'), 'IME commit should filter to USS George Washington (CVN-73)');
assert.ok(!tabBodyHtml.includes('CVN-78'), 'IME commit should exclude non-matching carriers from naval list');
api.onImeEnd('naval', { value: '福建' });
const planBodyHtml = rootEl.innerHTML.split('fh-sec-faction-banner')[1] || '';
assert.ok(planBodyHtml.includes('CV-18'), 'IME search for 福建 should match CNS Fujian (CV-18)');

// 7. Integration anchors check in index.html & worker.js
const indexHtml = fs.readFileSync(path.join(ROOT, 'public/index.html'), 'utf8');
assert.ok(indexHtml.includes('/finhub-world-geo.js'), 'Missing finhub-world-geo.js script in index.html');
assert.ok(indexHtml.includes('/finhub-naval-assets.js'), 'Missing finhub-naval-assets.js script in index.html');
assert.ok(indexHtml.includes('/finhub-global-security.css'), 'Missing CSS link in index.html');
assert.ok(indexHtml.includes('/finhub-global-security.js'), 'Missing JS script in index.html');
assert.ok(indexHtml.includes('sec-macro-global-security'), 'Missing section ID in index.html');
assert.ok(indexHtml.includes('global-security-module-root'), 'Missing mount container in index.html');
assert.ok(indexHtml.includes('window.FinHubGlobalSecurity.render()'), 'Missing render hook in index.html');
assert.ok(indexHtml.includes('window.FinHubGlobalSecurity.init()'), 'Missing init hook in index.html');

const workerSrc = fs.readFileSync(path.join(ROOT, 'worker.js'), 'utf8');
assert.ok(workerSrc.includes('handleSecurityRadarRequest'), 'Missing route handler in worker.js');
assert.ok(workerSrc.includes('refreshSecurityRadarData'), 'Missing cron refresher in worker.js');

// 8. Breaking Security Events Regression (Cuba/Havana airstrike & multi-source dedupe + Americas boost + force=1 no-store)
const classifiedBreaking = classifyBreakingSecurityItems([
  {
    title: 'US military launches predawn airstrikes on Havana naval shipyard in Cuba',
    snippet: 'F-35 fighter jets struck military warehouse facilities in the Port of Havana; flights disrupted across the Caribbean.',
    url: 'https://www.bbc.com/news/world-latin-america-cuba-strike',
    source: 'BBC World',
    date: '2026-12-29'
  },
  {
    title: 'US launches airstrikes on Havana military facility in Cuba, diplomatic ties severed',
    snippet: 'Emergency UN Security Council session called after US airstrikes hit Havana shipyard.',
    url: 'https://www.aljazeera.com/news/2026/12/29/us-strikes-havana-cuba',
    source: 'Al Jazeera',
    date: '2026-12-29'
  },
  {
    title: 'Champions League soccer finals draw record box office crowd in Madrid',
    snippet: 'Football fans celebrate tournament win.',
    url: 'https://example.com/sports',
    source: 'BBC World',
    date: '2026-12-29'
  }
]);
assert.equal(classifiedBreaking.length, 1, 'Duplicate Havana/Cuba headlines should merge into 1 event and sports noise must be filtered out');
assert.equal(classifiedBreaking[0].severity, 'CRITICAL', 'Airstrike on Havana must be classified CRITICAL');
assert.equal(classifiedBreaking[0].theaterId, 'americas-panama', 'Cuba strike must map to americas-panama theater');
assert.equal(classifiedBreaking[0].locationLabel, '古巴 · 哈瓦那', 'Havana geo hint must resolve accurately');
assert.equal(classifiedBreaking[0].sourceCount, 2, 'Cross-source BBC + Al Jazeera coverage must merge sourceCount=2');
assert.equal(classifiedBreaking[0].isAirspaceImpact, true, 'Flight disruption must flag isAirspaceImpact');

const gsriWithCuba = computeGsriComposite({ ...mockFlows, breaking: { events: classifiedBreaking } });
const amBefore = gsri.theaters.find(t => t.id === 'americas-panama');
const amAfter = gsriWithCuba.theaters.find(t => t.id === 'americas-panama');
assert.ok(amAfter.riskScore >= amBefore.riskScore + 18, `Americas theater must surge on CRITICAL Cuba strike (${amBefore.riskScore} -> ${amAfter.riskScore})`);
assert.equal(amAfter.breakingCount, 1);

const resWithCuba = detectCrossFlowResonance(gsriWithCuba, mockFlows, { events: classifiedBreaking });
assert.equal(resWithCuba[0].type, 'BREAKING_EVENT', 'Top resonance alert must surface CRITICAL breaking event first');
assert.ok(resWithCuba[0].title.includes('古巴 · 哈瓦那'));

const cubaAiBrief = buildDeterministicAiBrief({ gsri: gsriWithCuba, resonanceSignals: resWithCuba, breakingEvents: classifiedBreaking, flows: mockFlows }, '古巴轰炸对加勒比航线有什么影响？');
assert.ok(cubaAiBrief.scenarioAnswer.includes('哈瓦那') && cubaAiBrief.scenarioAnswer.includes('美洲/加勒比'));

// Verify frontend renders breaking news panel & map breaking pin when breakingEvents are populated
const liveSnap = api.getSnapshot();
liveSnap.breakingEvents = classifiedBreaking;
liveSnap.breakingMeta = { sourceLabel: 'BBC World / Al Jazeera' };
liveSnap.gsri.theaters = gsriWithCuba.theaters;
api.setMapViewMode('2d');
assert.ok(rootEl.innerHTML.includes('fh-sec-breaking-panel'), 'Frontend must render 48h Breaking OSINT panel');
assert.ok(rootEl.innerHTML.includes('古巴 · 哈瓦那'), 'Frontend breaking panel & map pin must show Havana/Cuba');
assert.ok(rootEl.innerHTML.includes('data-layer="breaking"'), '2D map must render breaking event pulse pin layer');

const apiSrc = fs.readFileSync(path.join(ROOT, 'security-radar-api.js'), 'utf8');
assert.ok(apiSrc.includes("no-store, no-cache, must-revalidate"), 'force=1 must return no-store Cache-Control');
assert.ok(apiSrc.includes('caribbean-americas'), 'Backend must include caribbean-americas airspace zone');

console.log(JSON.stringify({
  status: 'verify_global_security PASS',
  compositeScore: gsri.compositeScore,
  alert: gsri.alert.code,
  theaters: gsri.theaters.length,
  chokepoints: baseline.chokepoints.length,
  airspaceZones: baseline.airspaceZones.length,
  capitalSignals: baseline.capitalSignals.length,
  navalUnits: baseline.usNavalFleetCatalog.length,
  resonanceSignals: resonance.length,
  breakingCubaBoost: `${amBefore.riskScore}->${amAfter.riskScore}`,
  zeroBeige: true,
  imeSafe: true
}, null, 2));
