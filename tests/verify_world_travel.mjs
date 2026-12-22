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
const listExp = list.filter((d) => d.listGroup === "explore");
const africaList = list.filter((d) => d.continent === "非洲");

assert.equal(list2026.length, 20, "2026 Best Destinations must have exactly 20 cities");
assert.equal(list2027.length, 20, "2027 Recommended Destinations must have exactly 20 cities");
assert.equal(listGw.length, 12, "Gateway city archive must have 12 cities");
assert.equal(listExp.length, 48, "Global explore archive must have 48 cities");
assert.equal(list.length, 100, "Total archived cities must be 100");
assert.ok(africaList.length >= 18, `Africa coverage must be >= 18 cities, got ${africaList.length}`);
for (const mustId of ["mx-cancun-tulum", "mx-oaxaca-cdmx", "tz-dar-es-salaam", "tz-serengeti"]) {
  assert.ok(list.some((d) => d.id === mustId), `Must include requested destination: ${mustId}`);
}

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
assert.equal(sandboxWindow.FinHubWorldTravel.getDestinations().length, 100, "Runtime loaded 100 cities");
assert.ok(rootEl.innerHTML.includes("2026 全球最佳目的地 (20城)"), "Rendered 2026 20-city tab");
assert.ok(rootEl.innerHTML.includes("2027 全球推荐目的地 (20城)"), "Rendered 2027 20-city tab");
assert.ok(rootEl.innerHTML.includes("全部目的地档案库 (100城)"), "Rendered 100-city archive tab");
assert.equal(sandboxWindow.FinHubWorldTravel.getState().destListCollapsed, true, "Destination list must be collapsed by default");
assert.ok(rootEl.innerHTML.includes("wt-dest-fold-banner"), "Default view renders collapsed banner instead of flooding 100 cards");

// Verify IME composition guard (during pinyin composition, oninput must NOT overwrite query or break input)
sandboxWindow.FinHubWorldTravel.onSearchComposition(true);
sandboxWindow.FinHubWorldTravel.onSearchInput("k");
assert.equal(sandboxWindow.FinHubWorldTravel.getState().query, "", "IME composition must defer query update until compositionend");
sandboxWindow.FinHubWorldTravel.onSearchComposition(false, "坎昆");
assert.equal(sandboxWindow.FinHubWorldTravel.getState().query, "坎昆", "IME compositionend commits Chinese query cleanly");
assert.ok(rootEl.innerHTML.includes("坎昆与图卢姆"), "Chinese search '坎昆' auto-expands and matches Cancun");

// Search newly added African & global destinations
sandboxWindow.FinHubWorldTravel.onSearchInput("塞伦盖蒂");
assert.ok(rootEl.innerHTML.includes("塞伦盖蒂国家公园"), "Search '塞伦盖蒂' matches Serengeti");

sandboxWindow.FinHubWorldTravel.onSearchInput("达累斯萨拉姆");
assert.ok(rootEl.innerHTML.includes("达累斯萨拉姆"), "Search '达累斯萨拉姆' matches Dar es Salaam");

// Search by country name & English city name
sandboxWindow.FinHubWorldTravel.onSearchInput("日本");
assert.ok(rootEl.innerHTML.includes("金泽与北陆") && rootEl.innerHTML.includes("濑户内海") && rootEl.innerHTML.includes("东京"), "Country search '日本' matches 2026+2027+gateway cities");

sandboxWindow.FinHubWorldTravel.onSearchInput("Zurich");
assert.ok(rootEl.innerHTML.includes("苏黎世与卢塞恩"), "English search 'Zurich' matches city");

// Verify reset re-collapses cleanly
sandboxWindow.FinHubWorldTravel.resetFilters();
assert.equal(sandboxWindow.FinHubWorldTravel.getState().destListCollapsed, true, "Reset filters re-collapses destination list");
assert.ok(rootEl.innerHTML.includes("wt-dest-fold-banner"), "Reset shows collapsed banner");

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
  studio.setStateForTest({ mode, cityId: "tz-serengeti", pageIndex: 0 });
  const pages = studio.getPackPages();
  assert.ok(pages.length >= 1, `Mode ${mode} must produce >=1 page`);
  studio.renderCurrentFrame(mockCtx, 1080, 1440, 1, 0);
  studio.renderCurrentFrame(mockCtx, 1600, 900, 1, 0);
}
studio.setStateForTest({ mode: "city_dossier", cityId: "mx-cancun-tulum" });
const copy = studio.buildBloggerCopy();
assert.ok(copy.includes("预算参考") && copy.includes("#"), "Blogger copy generator produces structured social text + hashtags");

// Verify new Serengeti & Cancun seasonal rules + FULL 100-city consistency & bestMonths QA
const {
  evaluateSeasonalWarnings,
  handleTravelAiRequest,
  isDateInBestMonths,
  extractMentionedNightsSum,
  buildFallbackSeasonalPlan
} = await import("../travel-ai-api.js");

// Regression #1: Cancun on 2027-02-13 ("11月下旬–4月") MUST be recognized as peak best season (NOT out-of-season!)
assert.equal(isDateInBestMonths("11月下旬–4月（干爽无飓风无马尾藻）", 2, 13), true, "Feb 13 MUST be inside Cancun bestMonths (11月下旬–4月)");
assert.equal(isDateInBestMonths("11月下旬–4月（干爽无飓风无马尾藻）", 8, 15), false, "Aug 15 must be outside Cancun bestMonths");
assert.equal(isDateInBestMonths("3月底–4月初（樱花） / 11月中–12月初（红叶）", 4, 2), true, "Apr 2 inside Kyoto cherry blossom");
assert.equal(isDateInBestMonths("9月下旬–10月中旬（世界级枫叶季） / 6–8月", 10, 5), true, "Oct 5 inside Quebec foliage");

// Regression #2: Cancun 2027-02-13, 3 days comfort MUST have 0 seasonal warnings, 2 nights (NOT 3+2=5 nights), and 3-day budget (NOT /6天)!
const cancunCtx = list.find((x) => x.id === "mx-cancun-tulum");
const cancunReq = new Request("https://finhub.local/api/travel/ai-plan", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    destinationId: "mx-cancun-tulum",
    city: cancunCtx.city,
    country: cancunCtx.country,
    planDate: "2027-02-13",
    days: 3,
    budgetTier: "comfort",
    destinationContext: cancunCtx
  })
});
const cancunResp = await (await handleTravelAiRequest(cancunReq, {}, new URL("https://finhub.local/api/travel/ai-plan"))).json();
assert.equal(cancunResp.ok, true);
assert.equal(cancunResp.data.days, 3, "Cancun 3-day plan must have days=3");
assert.equal(cancunResp.data.nights, 2, "Cancun 3-day plan must have nights=2");
assert.equal(cancunResp.data.seasonalWarnings.length, 0, "Cancun Feb 13 MUST have 0 out-of-season warnings");
assert.equal(extractMentionedNightsSum(cancunResp.data.budgetBreakdown.hotel), 2, `Cancun 3-day hotel must allocate exactly 2 nights, got: ${cancunResp.data.budgetBreakdown.hotel}`);
assert.ok(!cancunResp.data.budgetBreakdown.hotel.includes("3晚坎昆"), "Cancun 3-day hotel must NOT keep static 3晚+2晚=5晚");
assert.ok(cancunResp.data.budgetBreakdown.total.includes("3天2晚") && !cancunResp.data.budgetBreakdown.total.includes("/ 6天"), `Cancun 3-day total budget must match 3天2晚, got: ${cancunResp.data.budgetBreakdown.total}`);
assert.notEqual(cancunResp.data.dailyPlan[0].afternoon, cancunResp.data.dailyPlan[1].morning, "D1 afternoon and D2 morning must not duplicate the same activity");

// Full 100-city x [1, 3, 5, 7] days x 3 tiers consistency audit (1,200 combinations!)
for (const d of list) {
  let hasAnyBestMonth = false;
  for (let m = 1; m <= 12; m++) {
    if (isDateInBestMonths(d.bestMonths, m, 20)) hasAnyBestMonth = true;
  }
  assert.ok(hasAnyBestMonth, `bestMonths parser failed to match any month for ${d.id}: ${d.bestMonths}`);

  for (const days of [1, 3, 5, 7]) {
    const nights = Math.max(0, days - 1);
    for (const tier of ["compact", "comfort", "unlimited"]) {
      const plan = buildFallbackSeasonalPlan({
        destId: d.id,
        city: d.city,
        country: d.country,
        dateInfo: { iso: "2027-02-13", year: 2027, month: 2, day: 13, weekday: "周六", seasonZh: "冬季", monthPhase: "2月中旬" },
        days,
        budgetTier: tier,
        party: "好友结伴",
        interests: "",
        destCtx: d
      });
      assert.equal(plan.dailyPlan.length, days, `${d.id} ${days}d ${tier}: dailyPlan length mismatch`);
      assert.equal(plan.nights, nights, `${d.id} ${days}d ${tier}: nights mismatch`);
      const hNights = extractMentionedNightsSum(plan.budgetBreakdown.hotel);
      if (nights === 0) {
        assert.equal(hNights, 0, `${d.id} 1d ${tier}: 1-day trip hotel must be 0 nights, got "${plan.budgetBreakdown.hotel}"`);
      } else {
        assert.equal(hNights, nights, `${d.id} ${days}d ${tier}: hotel nights (${hNights}) !== ${nights}, got "${plan.budgetBreakdown.hotel}"`);
      }
      const d1Nights = extractMentionedNightsSum(plan.dailyPlan[0].morning);
      assert.ok(d1Nights <= nights, `${d.id} ${days}d ${tier}: D1 morning mentions ${d1Nights} nights > ${nights}`);
      const bDayM = String(plan.budgetBreakdown.total || "").match(/\/\s*(\d+)\s*天/);
      if (bDayM) {
        assert.equal(Number(bDayM[1]), days, `${d.id} ${days}d ${tier}: budget days mismatch in "${plan.budgetBreakdown.total}"`);
      }
    }
  }
}

// Full 100-city Canvas text collision & right/bottom overflow audit!
function createCollisionProbeCtx(W, H) {
  const boxes = [];
  const stateStack = [];
  let curFont = "16px sans-serif";
  let curAlign = "left";
  const measureWidth = (s) => {
    const m = curFont.match(/(\d+(?:\.\d+)?)px/);
    const px = m ? Number(m[1]) : 16;
    let w = 0;
    for (const ch of String(s || "")) {
      w += ch.charCodeAt(0) > 255 ? px * 1.0 : px * 0.56;
    }
    return w;
  };
  return {
    boxes,
    get font() { return curFont; },
    set font(v) { curFont = String(v || "16px sans-serif"); },
    get textAlign() { return curAlign; },
    set textAlign(v) { curAlign = String(v || "left"); },
    save() { stateStack.push({ curFont, curAlign }); },
    restore() { const s = stateStack.pop(); if (s) { curFont = s.curFont; curAlign = s.curAlign; } },
    fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {},
    moveTo() {}, lineTo() {}, bezierCurveTo() {}, arc() {}, roundRect() {}, fill() {}, stroke() {},
    clearRect() {}, setTransform() {}, setLineDash() {},
    createLinearGradient() { return { addColorStop() {} }; },
    measureText(s) { return { width: measureWidth(s) }; },
    fillText(text, x, y) {
      const txt = String(text || "").trim();
      if (!txt) return;
      const w = measureWidth(txt);
      const x0 = curAlign === "right" ? x - w : (curAlign === "center" ? x - w / 2 : x);
      const x1 = x0 + w;
      boxes.push({ txt, x0, x1, y, align: curAlign, font: curFont });
    }
  };
}

function assertNoTextCollisions(boxes, W, H, label) {
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    assert.ok(a.x0 >= -2, `${label}: text left overflow (${a.x0.toFixed(1)}) "${a.txt}"`);
    assert.ok(a.x1 <= W + 4, `${label}: text right overflow (${a.x1.toFixed(1)} > ${W}) "${a.txt}"`);
    assert.ok(a.y <= H + 2, `${label}: text bottom overflow (${a.y.toFixed(1)} > ${H}) "${a.txt}"`);
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (Math.abs(a.y - b.y) < 10) {
        const overlap = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
        assert.ok(overlap <= 2, `${label}: text collision (${overlap.toFixed(1)}px) on y=${a.y}: "${a.txt}" [${a.x0.toFixed(0)}..${a.x1.toFixed(0)}] vs "${b.txt}" [${b.x0.toFixed(0)}..${b.x1.toFixed(0)}]`);
      }
    }
  }
}

for (const d of list) {
  for (const [aspect, W, H] of [["3:4", 1080, 1440], ["16:9", 1600, 900]]) {
    studio.setStateForTest({ mode: "city_guides", cityId: d.id, guideTier: "all", aspect, pageIndex: 0 });
    const probe = createCollisionProbeCtx(W, H);
    studio.renderCurrentFrame(probe, W, H, 1, 0);
    assertNoTextCollisions(probe.boxes, W, H, `city_guides(${d.id},${aspect})`);
  }
}
// Verify Cancun 3-day AI plan poster renders all pages with 0 collisions and matches 3天2晚 (no 5晚 leak!)
studio.setStateForTest({ mode: "ai_plan", cityId: "mx-cancun-tulum", aiPlan: cancunResp.data, planDate: "2027-02-13", planDays: 3, planTier: "comfort", aspect: "3:4", pageIndex: 0 });
const cancunAiPages = studio.getPackPages();
assert.equal(cancunAiPages.length, 2, "3-day Cancun AI plan packs cleanly into 2 pages (P1 Overview + P2 D1–D3)");
let cancunPosterJoined = "";
cancunAiPages.forEach((_, idx) => {
  const probe = createCollisionProbeCtx(1080, 1440);
  studio.renderCurrentFrame(probe, 1080, 1440, 1, idx);
  assertNoTextCollisions(probe.boxes, 1080, 1440, `ai_plan(mx-cancun-tulum,P${idx + 1})`);
  cancunPosterJoined += " " + probe.boxes.map((b) => b.txt).join(" ");
});
assert.ok(cancunPosterJoined.includes("3天2晚") && cancunPosterJoined.includes("2晚") && !cancunPosterJoined.includes("3晚坎昆"), "Cancun AI poster MUST stay strictly consistent with 3天2晚");

// Verify new Serengeti & Cancun seasonal rules in travel-ai-api.js
const serWarnsFeb = evaluateSeasonalWarnings("tz-serengeti", { year: 2026, month: 2, day: 15, monthPhase: "2月中旬" });
assert.ok(serWarnsFeb.some((w) => w.replacement.includes("Ndutu")), "Feb Serengeti should direct users to Ndutu calving season");
const canWarnsSep = evaluateSeasonalWarnings("mx-cancun-tulum", { year: 2026, month: 9, day: 10, monthPhase: "9月上旬" });
assert.ok(canWarnsSep.some((w) => w.reason.includes("飓风") || w.reason.includes("马尾藻")), "Sep Cancun should warn about sargassum/hurricane season");

// 5. Verify DeepSeek Seasonal Travel API guardrail (Tengchong on Dec 21 MUST reject 银杏村!)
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

console.log("✅ verify_world_travel.mjs PASSED (100 cities x 1,200 day/tier consistency + 200 Canvas collision audits + IME/fold + Quant Top 10 verified)");
