import fs from 'node:fs';
import assert from 'node:assert/strict';
import vm from 'node:vm';

const indexHtml = fs.readFileSync('public/index.html', 'utf8');

// 1. Verify global __finhubIME helper exists and works in VM
assert.ok(indexHtml.includes('window.__finhubIME ='), 'Missing window.__finhubIME helper');
const m = indexHtml.match(/window\.__finhubIME = \(function \(\) \{[\s\S]*?\}\)\(\);/);
assert.ok(m, 'Failed to extract __finhubIME snippet');

let focusedId = null;
let caretRange = null;
const mockDoc = {
  getElementById(id) {
    return {
      id,
      value: '中国',
      focus() { focusedId = id; },
      setSelectionRange(a, b) { caretRange = [a, b]; }
    };
  }
};
const ctx = vm.createContext({ window: {}, document: mockDoc, Set });
vm.runInContext(m[0], ctx);
const ime = ctx.window.__finhubIME;

let calls = 0;
let lastVal = '';
const apply = (v) => { calls += 1; lastVal = v; };
const fakeEl = { id: 'macro-map-search', value: 'zho', selectionStart: 3 };

// During composition, input must NOT trigger apply
ime.start(fakeEl, 'macro-map-search');
ime.input(fakeEl, { isComposing: true }, 'macro-map-search', apply);
ime.input(fakeEl, { isComposing: false }, 'macro-map-search', apply);
assert.equal(calls, 0, 'IME input during composition must not call applyFn');

// On compositionend, apply MUST run once and restore focus + caret
fakeEl.value = '中国';
fakeEl.selectionStart = 2;
ime.end(fakeEl, 'macro-map-search', apply);
assert.equal(calls, 1, 'compositionend must commit once');
assert.equal(lastVal, '中国');
assert.equal(focusedId, 'macro-map-search');
assert.deepEqual(caretRange, [2, 2]);

// Normal non-composing input MUST apply and restore focus
fakeEl.value = 'US';
fakeEl.selectionStart = 2;
ime.input(fakeEl, { isComposing: false }, 'macro-map-search', apply);
assert.equal(calls, 2);
assert.equal(lastVal, 'US');

// 2. Verify every target search input in index.html has IME composition handlers
const requiredIds = [
  'rep-search',
  'my-stock-search-inp',
  'macro-map-search',
  'macro-gdp-search',
  'macro-ppp-search',
  'china-owner-search',
  'china-city-search',
  'china-map-search',
  'china-table-search',
  'wt-visa-search-inp',
  'magazines-search'
];
for (const id of requiredIds) {
  const re = new RegExp(`id="${id}"[^>]*oncompositionstart=`);
  assert.ok(re.test(indexHtml), `index.html input #${id} missing oncompositionstart`);
  const reEnd = new RegExp(`id="${id}"[^>]*oncompositionend=`);
  assert.ok(reEnd.test(indexHtml), `index.html input #${id} missing oncompositionend`);
}

// 3. Verify JS module files have compositionstart/end & isComposing guards
const moduleChecks = [
  ['public/finhub-global-tax.js', ['compositionstart', 'compositionend', 'e.isComposing']],
  ['public/finhub-global-cities.js', ['onSearchCompStart', 'onSearchCompEnd', 'isSearchComposing', 'evt.isComposing']],
  ['public/finhub-realestate.js', ['onRankSearchCompStart', 'onRankSearchCompEnd', 'isRankSearchComposing', 'evt.isComposing']],
  ['public/finhub-edu-compass.js', ['onFilterCompStart', 'onFilterCompEnd', 'isFilterComposing', 'fhec-major-search', 'fhec-cnuni-search']],
  ['public/finhub-quant-defense.js', ['onScannerCompStart', 'onScannerCompEnd', 'isScannerComposing', 'pendingScannerRender', 'fhqd-scanner-search']],
  ['public/finhub-developed-economies.js', ['onSearchCompStart', 'onSearchCompEnd', 'isSearchComposing', 'evt.isComposing']]
];
for (const [file, tokens] of moduleChecks) {
  const src = fs.readFileSync(file, 'utf8');
  for (const tok of tokens) {
    assert.ok(src.includes(tok), `${file} missing IME guard token: ${tok}`);
  }
}

console.log('verify_search_ime PASS', { indexInputs: requiredIds.length, modulesChecked: moduleChecks.length });
