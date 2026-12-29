#!/usr/bin/env node
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const china = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/realestate-china.json'), 'utf8'));
const maps = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/realestate-city-maps.json'), 'utf8'));
const trendsSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-realestate-dynamic-trends.js'), 'utf8');
const mapPosterSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-realestate-map-poster.js'), 'utf8');
const animPosterSrc = fs.readFileSync(path.join(ROOT, 'public/finhub-realestate-anim-poster.js'), 'utf8');

const panelEl = { innerHTML: '' };
const sandbox = {
  window: {},
  document: {
    getElementById(id) {
      if (id === 'poster-custom-panel') return panelEl;
      return null;
    }
  },
  Path2D: class MockPath2D {
    constructor(d) {
      assert.equal(typeof d, 'string');
      this.d = d;
    }
  },
  requestAnimationFrame: () => 1,
  cancelAnimationFrame: () => {},
  setTimeout: () => 1
};
sandbox.globalThis = sandbox.window;
sandbox.window.FinHubRealEstate = {
  init() {},
  getState: () => ({
    chinaBase: china,
    cityMaps: maps,
    liveData: {
      ok: true,
      updatedAt: '2026-12-29 16:00 CST',
      latestReportPeriod: '2026-12',
      liveFeedCount: 3,
      sourcesStatus: { chinaNbs70: 'live', chinaNbsInvest: 'live', chinaLpr: 'live' }
    },
    loadingLive: false
  })
};

vm.runInNewContext(trendsSrc, sandbox);
vm.runInNewContext(mapPosterSrc, sandbox);
vm.runInNewContext(animPosterSrc, sandbox);

const trends = sandbox.window.FinHubRealEstateTrends;
const anim = sandbox.window.FinHubRealEstateAnimPoster;
assert.ok(trends && anim, 'Trends and AnimPoster modules must attach to window');

function createMockCtx(W, H) {
  const texts = [];
  const textCalls = [];
  const ctx = {
    canvas: { width: W, height: H },
    globalAlpha: 1,
    save() {}, restore() {}, translate() {}, scale() {}, rotate() {},
    setTransform() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {},
    arc() {}, arcTo() {}, rect() {}, fillRect() {}, strokeRect() {},
    setLineDash() {}, drawImage() {}, fill() {}, stroke() {}, strokeText() {},
    fillText(t, x, y) {
      const s = String(t);
      texts.push(s);
      textCalls.push({ text: s, x, y });
    },
    measureText(t) { return { width: String(t).length * 9 }; },
    createLinearGradient() { return { addColorStop() {} }; }
  };
  return { ctx, texts, textCalls };
}

// 1. Verify smooth continuous float interpolation (no discrete year freezing)
const years = china.meta.priceYears;
const f0 = trends.progressToFloatIdx(0, years.length, 0.12);
const f25 = trends.progressToFloatIdx(0.25, years.length, 0.12);
const f50 = trends.progressToFloatIdx(0.50, years.length, 0.12);
const f100 = trends.progressToFloatIdx(1.0, years.length, 0.12);
assert.equal(f0, 0);
assert.ok(f25 > 2.5 && f25 < 3.2, `Expected fractional year index around 2.84, got ${f25}`);
assert.ok(f50 > 5.4 && f50 < 6.0, `Expected fractional year index around 5.68, got ${f50}`);
assert.equal(f100, years.length - 1);

const shCurve = china.cities.find((c) => c.id === 'shanghai').price5y.resalePrice;
const vMid = trends.sampleSeriesAtFloat(shCurve, 2.5);
const expectedMid = (shCurve[2] + shCurve[3]) / 2;
assert.equal(vMid, expectedMid, 'sampleSeriesAtFloat must smoothly interpolate midpoint');

const lblMid = trends.formatFloatYearLabel(years, 2.5);
assert.ok(lblMid.startsWith('2018.'), `Mid-year label should show smooth YYYY.MM, got ${lblMid}`);

// 2. Verify all 5 topics x 3 aspects x 4 progress frames render cleanly with zero NaN/undefined & full compliance
const topics = ['price_race', 'city_map_evo', 'fundamentals_4d', 'land_cycle', 'foreclosure_cycle'];
const aspects = ['poster', 'reel', 'landscape'];
const sampleProgresses = [0, 0.35, 0.72, 1.0];
const lightStyle = { id: 'paper', bg: '#F5F2EB', card: '#FFFFFF', ink: '#151E2B', sub: '#6F6A61', accent: '#B69560', isDark: false };
const darkStyle = { id: 'obsidian', bg: '#11151E', card: '#1A202D', ink: '#F3F4F6', sub: '#9CA3AF', accent: '#E2B86B', isDark: true };

let frameChecks = 0;
for (const topic of topics) {
  anim.updateField('topic', topic, false);
  for (const aspect of aspects) {
    anim.updateField('aspect', aspect, false);
    const { W, H } = anim.getDimensions(aspect);
    const st = aspect === 'landscape' ? darkStyle : lightStyle;
    for (const p of sampleProgresses) {
      const { ctx, texts, textCalls } = createMockCtx(W, H);
      anim.drawAnimPosterFrame(ctx, st, p);
      const joined = texts.join(' | ');
      assert.ok(texts.length >= 12, `${topic}/${aspect}@${p} drew too few texts`);
      assert.ok(!joined.includes('NaN'), `${topic}/${aspect}@${p} contains NaN`);
      assert.ok(!joined.includes('undefined'), `${topic}/${aspect}@${p} contains undefined`);
      assert.ok(!joined.includes('[object Object]'), `${topic}/${aspect}@${p} contains [object Object]`);
      assert.ok(joined.includes('集采来源：'), `${topic}/${aspect}@${p} missing data source provenance`);
      assert.ok(joined.includes('By DAVYLAB'), `${topic}/${aspect}@${p} missing By DAVYLAB attribution`);
      assert.ok(joined.includes('风险提示：市场有风险，投资需谨慎'), `${topic}/${aspect}@${p} missing mandatory risk notice`);
      for (const tc of textCalls) {
        assert.ok(Number.isFinite(tc.x) && Number.isFinite(tc.y), `${topic}/${aspect}@${p} non-finite coord for "${tc.text}"`);
      }
      frameChecks++;
    }
  }
}

// 3. Verify city_map_evo renders all 11 cities cleanly
anim.updateField('topic', 'city_map_evo', false);
anim.updateField('aspect', 'poster', false);
for (const city of china.cities) {
  anim.updateField('focusCity', city.id, false);
  const { W, H } = anim.getDimensions('poster');
  const { ctx, texts } = createMockCtx(W, H);
  anim.drawAnimPosterFrame(ctx, lightStyle, 0.6);
  assert.ok(texts.some((t) => t.includes(`${city.zh}分区域房价地图动态演进`)), `city_map_evo missing title for ${city.zh}`);
}

// 4. Verify controls panel exposes 5 topics, refresh button, and source provenance
anim.renderAnimPosterControls();
assert.ok(panelEl.innerHTML.includes('房产60fps动态视频海报工作台'));
assert.ok(panelEl.innerHTML.includes('刷新实采并重绘'));
assert.ok(panelEl.innerHTML.includes('集采来源：'));

// 5. Verify web 60fps canvas renderers directly
const { ctx: webPriceCtx, texts: webPriceTexts } = createMockCtx(920, 405);
trends.drawPriceDynamicFrame(webPriceCtx, 920, 405, { years, national: china.national, cities: china.cities }, { metric: 'resale', group: 'all', progress: 0.45 });
assert.ok(webPriceTexts.some((t) => t.includes('竞速排位')) && !webPriceTexts.join('|').includes('NaN'));

console.log(`PASS verify_realestate_anim_poster: ${frameChecks} animated video frames (5 topics x 3 aspects x 4 timestamps) + 11-city map evolution + 60fps web canvas verified.`);
