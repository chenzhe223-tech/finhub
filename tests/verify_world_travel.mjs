import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const ROOT = path.resolve(process.cwd());

function readUtf8(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

// 1. Validate travel_destinations.json completeness & global coverage
const destData = JSON.parse(readUtf8("public/data/travel_destinations.json"));
const list = destData.destinations;
assert.ok(Array.isArray(list), "destinations must be an array");

const list2026 = list.filter((d) => d.listGroup === "2026");
const list2027 = list.filter((d) => d.listGroup === "2027");
const listGw = list.filter((d) => d.listGroup === "gateway");

assert.equal(list2026.length, 20, "2026 Best Destinations must have exactly 20 cities");
assert.equal(list2027.length, 20, "2027 Recommended Destinations must have exactly 20 cities");
assert.equal(listGw.length, 12, "Gateway city archive must have 12 cities");
assert.equal(list.length, 52, "Total archived cities must be 52");

// Check ranks 1..20 for both 2026 and 2027
assert.deepEqual(list2026.map((d) => d.rank).sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i + 1));
assert.deepEqual(list2027.map((d) => d.rank).sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i + 1));

// Check global multi-continent coverage (at least 5 continents each year)
const cont2026 = new Set(list2026.map((d) => d.continent));
const cont2027 = new Set(list2027.map((d) => d.continent));
assert.ok(cont2026.size >= 5, `2026 must cover >=5 continents, got ${cont2026.size}`);
assert.ok(cont2027.size >= 5, `2027 must cover >=5 continents, got ${cont2027.size}`);

// Validate every city has 7 dimensions + 3 independent travel tiers
const seenIds = new Set();
for (const d of list) {
  assert.ok(d.id && !seenIds.has(d.id), `Unique id required: ${d.id}`);
  seenIds.add(d.id);
  assert.ok(d.city && d.enCity && d.country && d.continent && d.bestMonths && d.budgetMid, `Core fields missing for ${d.id}`);

  const p = d.profile;
  assert.ok(p && p.safety && p.safety.grade && p.safety.tips && p.safety.emergency, `Safety incomplete: ${d.id}`);
  assert.ok(p.environment && p.environment.climate && p.environment.vibe, `Environment incomplete: ${d.id}`);
  assert.ok(p.spending && p.spending.currency && p.spending.payment && p.spending.dining && p.spending.shopping, `Spending incomplete: ${d.id}`);
  assert.ok(p.language && p.language.official && p.language.english && p.language.tools, `Language incomplete: ${d.id}`);
  assert.ok(p.transit && p.transit.airport && p.transit.public && p.transit.rideHailing && p.transit.driving, `Transit incomplete: ${d.id}`);
  assert.ok(p.highlights && p.highlights.mustDo?.length >= 3 && p.highlights.culture && p.highlights.food?.length >= 3 && p.highlights.souvenirs?.length >= 3, `Highlights incomplete: ${d.id}`);
  assert.ok(Array.isArray(p.reviews) && p.reviews.length >= 2, `Authoritative reviews incomplete: ${d.id}`);

  for (const tier of ["compact", "comfort", "unlimited"]) {
    const g = d.guides?.[tier];
    assert.ok(g && g.label && g.budget && g.daily && g.stay && g.transport && g.dining && g.itinerary && g.tip, `Guide tier ${tier} incomplete: ${d.id}`);
  }
}

// 2. Validate world_travel.json backward compatibility
const wtData = JSON.parse(readUtf8("public/data/world_travel.json"));
for (const k of ["meta", "top10Inbound", "worldRecords", "unescoTop10", "top10Hotels", "visaGuide", "europeCircles", "chinaBidirectional"]) {
  assert.ok(wtData[k], `world_travel.json missing key: ${k}`);
}

// 3. Validate index.html wiring & optimized naming
const indexHtml = readUtf8("public/index.html");
assert.ok(indexHtml.includes('href="/finhub-world-travel.css"'), "index.html must include finhub-world-travel.css");
assert.ok(indexHtml.includes('src="/finhub-world-travel.js"'), "index.html must include finhub-world-travel.js");
assert.ok(indexHtml.includes('src="/finhub-world-travel-studio.js"'), "index.html must include finhub-world-travel-studio.js");
assert.ok(indexHtml.includes("全球旅行档案与指南"), "index.html must use optimized section title");
assert.ok(indexHtml.includes('"全球旅行档案"'), "index.html sidebar must use concise label");
assert.ok(indexHtml.includes("window.FinHubWorldTravel.init()"), "index.html onload must init FinHubWorldTravel");

// 4. Functional sandbox test for finhub-world-travel.js + finhub-world-travel-studio.js
const rootEl = { innerHTML: "" };
const mockCtx = {
  save() {}, restore() {}, fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
  moveTo() {}, lineTo() {}, bezierCurveTo() {}, arc() {}, roundRect() {}, fill() {}, stroke() {},
  fillText() {}, clearRect() {}, setTransform() {}, setLineDash() {},
  createLinearGradient() { return { addColorStop() {} }; },
  measureText(s) { return { width: String(s || "").length * 12 }; }
};

const sandboxWindow = {
  state: {
    worldTravel: {
      data: wtData,
      loaded: true,
      loading: false,
      tab: "best2026",
      stageSkin: "paper",
      stageCollapsed: true,
      visaFilter: "all",
      visaRegion: "all",
      visaQuery: "",
      hotelSort: "rooms",
      unescoFilter: "all",
      euZoneFilter: "all"
    }
  },
  __finhubBridge: {
    getState() { return sandboxWindow.state; },
    showToast() {}
  },
  fetch: async (url) => ({
    ok: true,
    json: async () => (url.includes("travel_destinations") ? destData : wtData)
  })
};
sandboxWindow.window = sandboxWindow;

const sandbox = {
  window: sandboxWindow,
  document: {
    activeElement: null,
    getElementById(id) { return id === "world-travel-root" ? rootEl : null; }
  },
  fetch: sandboxWindow.fetch,
  setTimeout: () => 0,
  console
};

vm.runInNewContext(readUtf8("public/finhub-world-travel.js"), sandbox);
vm.runInNewContext(readUtf8("public/finhub-world-travel-studio.js"), sandbox);

await sandboxWindow.FinHubWorldTravel.init();
assert.equal(sandboxWindow.FinHubWorldTravel.getDestinations().length, 52, "Runtime loaded 52 cities");
assert.ok(rootEl.innerHTML.includes("2026 全球最佳目的地 (20城)"), "Rendered 2026 20-city tab");
assert.ok(rootEl.innerHTML.includes("2027 全球推荐目的地 (20城)"), "Rendered 2027 20-city tab");

// Search by country name & English city name
sandboxWindow.FinHubWorldTravel.onSearchInput("日本");
assert.ok(rootEl.innerHTML.includes("金泽与北陆") && rootEl.innerHTML.includes("濑户内海") && rootEl.innerHTML.includes("东京"), "Country search '日本' matches 2026+2027+gateway cities");

sandboxWindow.FinHubWorldTravel.onSearchInput("Zurich");
assert.ok(rootEl.innerHTML.includes("苏黎世与卢塞恩"), "English search 'Zurich' matches city");

// Open city dossier and verify 7 dims + 3 tiers render
sandboxWindow.FinHubWorldTravel.selectCity("jp-kanazawa");
assert.ok(rootEl.innerHTML.includes("🛡️ 01 安全评估"), "Dossier renders Safety dimension");
assert.ok(rootEl.innerHTML.includes("🚇 05 交通出行"), "Dossier renders Transit dimension");
assert.ok(rootEl.innerHTML.includes("自由行三档预算攻略"), "Dossier renders 3-tier guides");
assert.ok(rootEl.innerHTML.includes("紧凑档") && rootEl.innerHTML.includes("宽松档") && rootEl.innerHTML.includes("不设限档"), "All 3 budget tiers rendered");

// Switch to Entry / Rankings / Hotels domains cleanly
sandboxWindow.FinHubWorldTravel.setDomain("entry");
assert.ok(rootEl.innerHTML.includes("中国护照出境签证政策全景"), "Entry domain renders visa guide");
sandboxWindow.FinHubWorldTravel.setDomain("rankings");
assert.ok(rootEl.innerHTML.includes("接待国际游客"), "Rankings domain renders inbound top10");
sandboxWindow.FinHubWorldTravel.setDomain("hotels");
assert.ok(rootEl.innerHTML.includes("世界十大酒店集团商业全景"), "Hotels domain renders hotel groups");

// Studio Canvas smoke tests across all creator modes + pack pagination
const studio = sandboxWindow.FinHubTravelStudio;
assert.ok(studio && typeof studio.renderCurrentFrame === "function", "Studio module mounted");
for (const mode of ["city_dossier", "city_guides", "ranking_top20", "city_pk", "carousel"]) {
  studio.setStateForTest({ mode, pageIndex: 0 });
  const pages = studio.getPackPages();
  assert.ok(pages.length >= 1, `Mode ${mode} must produce >=1 page`);
  studio.renderCurrentFrame(mockCtx, 1080, 1440, 1, 0);
  studio.renderCurrentFrame(mockCtx, 1600, 900, 1, 0);
}
studio.setStateForTest({ mode: "city_dossier" });
const copy = studio.buildBloggerCopy();
assert.ok(copy.includes("预算参考") && copy.includes("#"), "Blogger copy generator produces structured social text + hashtags");

// 5. Verify DeepSeek Seasonal Travel API guardrail (Tengchong on Dec 21 MUST reject 银杏村!)
const { evaluateSeasonalWarnings, handleTravelAiRequest } = await import("../travel-ai-api.js");
const decWarns = evaluateSeasonalWarnings("cn-tengchong-dali", { year: 2026, month: 12, day: 21, monthPhase: "12月下旬" });
assert.ok(decWarns.some((w) => w.avoid.includes("银杏")), "Dec 21 Tengchong MUST warn that Ginkgo Village is out of season");

const mockReq = new Request("https://finhub.local/api/travel/ai-plan", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    destinationId: "cn-tengchong-dali",
    city: "云南腾冲与大理",
    country: "中国",
    planDate: "2026-12-21",
    days: 5,
    budgetTier: "comfort",
    destinationContext: list.find((x) => x.id === "cn-tengchong-dali")
  })
});
const aiResp = await handleTravelAiRequest(mockReq, {}, new URL("https://finhub.local/api/travel/ai-plan"));
const aiJson = await aiResp.json();
assert.equal(aiJson.ok, true, "AI travel plan endpoint returns ok");
assert.equal(aiJson.data.dailyPlan.length, 5, "AI travel plan returns 5 days");
assert.ok(aiJson.data.seasonalWarnings.length >= 1, "AI travel plan includes seasonal warnings");
const joinedPlanText = aiJson.data.dailyPlan.map((x) => `${x.morning}${x.afternoon}`).join(" ");
assert.ok(!joinedPlanText.includes("银杏村"), "Dec 21 Tengchong daily itinerary must NOT recommend out-of-season 银杏村");

// Verify AI plan multi-page pack renders cleanly in Studio
studio.setStateForTest({ mode: "ai_plan", cityId: "cn-tengchong-dali", aiPlan: aiJson.data, planDate: "2026-12-21" });
const aiPages = studio.getPackPages();
assert.ok(aiPages.length >= 2, "5-day AI plan auto-paginates into multi-page delivery pack");
aiPages.forEach((_, idx) => studio.renderCurrentFrame(mockCtx, 1080, 1440, 1, idx));

// 6. Verify Quant Defense Top 10 & Batch Scan API
const { buildQuantTop10Rankings } = await import("../quant-defense-api.js");
const t10 = await buildQuantTop10Rankings({}, false);
assert.equal(t10.hotTop10.length, 10, "Quant hotTop10 has 10 stocks");
assert.equal(t10.calmTop10.length, 10, "Quant calmTop10 has 10 stocks");
assert.ok(t10.hotTop10[0].activityScore > 30 && t10.hotTop10[0].quantScore > 20, "Quant Top 10 scores must be real non-zero values");
assert.ok(t10.calmTop10[0].quantScore > 0 && t10.calmTop10[0].levelZh, "Calm Top 10 scores & labels must be populated");

console.log("✅ verify_world_travel.mjs PASSED (52 cities + DeepSeek seasonal guardrails + Creator Studio pagination + Quant Top 10 verified)");
