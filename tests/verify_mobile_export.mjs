import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')), '..');
const helperPath = path.join(ROOT, 'public', 'finhub-export-helper.js');
const helperCode = fs.readFileSync(helperPath, 'utf8');

function createMockDOM({ userAgent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0', platform = 'Win32', maxTouchPoints = 0, shareSupported = false } = {}) {
  const createdAnchors = [];
  const revokedUrls = [];
  const shareCalls = [];
  const toastCalls = [];
  let blobCounter = 0;

  class MockElement {
    constructor(tag) {
      this.tagName = String(tag || 'div').toUpperCase();
      this.id = '';
      this.className = '';
      this.textContent = '';
      this.src = '';
      this.href = '';
      this.download = '';
      this.rel = '';
      this.alt = '';
      this.type = '';
      this.style = {};
      this.attrs = {};
      this.children = [];
      this.parentNode = null;
      this.listeners = {};
      this.clicked = false;
      this.wasMountedOnClick = false;
      this.width = 0;
      this.height = 0;
    }
    setAttribute(k, v) { this.attrs[k] = String(v); }
    getAttribute(k) { return this.attrs[k]; }
    appendChild(child) {
      child.parentNode = this;
      this.children.push(child);
      return child;
    }
    removeChild(child) {
      const i = this.children.indexOf(child);
      if (i >= 0) this.children.splice(i, 1);
      child.parentNode = null;
      return child;
    }
    remove() {
      if (this.parentNode) this.parentNode.removeChild(this);
    }
    addEventListener(evt, fn) {
      if (!this.listeners[evt]) this.listeners[evt] = [];
      this.listeners[evt].push(fn);
    }
    click() {
      this.clicked = true;
      this.wasMountedOnClick = Boolean(this.parentNode);
      (this.listeners.click || []).forEach((fn) => fn({ target: this }));
    }
    queryById(id) {
      if (this.id === id) return this;
      for (const c of this.children) {
        const hit = c.queryById(id);
        if (hit) return hit;
      }
      return null;
    }
    queryByTag(tag) {
      const out = [];
      const t = tag.toUpperCase();
      if (this.tagName === t) out.push(this);
      for (const c of this.children) out.push(...c.queryByTag(t));
      return out;
    }
    getContext() {
      return {
        imageSmoothingEnabled: true,
        imageSmoothingQuality: 'high',
        drawImage() {}
      };
    }
    toBlob(cb, mime = 'image/png') {
      const payload = Buffer.from(`MOCKPNG:${this.width}x${this.height}`);
      cb(new Blob([payload], { type: mime }));
    }
    toDataURL(mime = 'image/png') {
      const payload = Buffer.from(`MOCKPNG:${this.width}x${this.height}`).toString('base64');
      return `data:${mime};base64,${payload}`;
    }
  }

  const head = new MockElement('head');
  const body = new MockElement('body');
  const docListeners = {};

  const document = {
    head,
    body,
    createElement(tag) {
      const el = new MockElement(tag);
      if (String(tag).toLowerCase() === 'a') createdAnchors.push(el);
      return el;
    },
    getElementById(id) {
      return head.queryById(id) || body.queryById(id);
    },
    addEventListener(evt, fn) {
      if (!docListeners[evt]) docListeners[evt] = [];
      docListeners[evt].push(fn);
    },
    removeEventListener(evt, fn) {
      if (!docListeners[evt]) return;
      docListeners[evt] = docListeners[evt].filter((f) => f !== fn);
    }
  };

  class MockFileReader {
    readAsDataURL(blob) {
      blob.arrayBuffer().then((buf) => {
        const b64 = Buffer.from(buf).toString('base64');
        this.result = `data:${blob.type || 'image/png'};base64,${b64}`;
        if (typeof this.onload === 'function') this.onload();
      });
    }
  }

  const navigator = {
    userAgent,
    platform,
    maxTouchPoints,
    ...(shareSupported ? {
      canShare: ({ files }) => Array.isArray(files) && files.length > 0,
      share: async (payload) => { shareCalls.push(payload); }
    } : {})
  };

  const sandbox = {
    window: null,
    document,
    navigator,
    Blob,
    File: typeof File !== 'undefined' ? File : class MockFile extends Blob {
      constructor(parts, name, opts) { super(parts, opts); this.name = name; }
    },
    FileReader: MockFileReader,
    Uint8Array,
    Buffer,
    atob,
    URL: {
      createObjectURL(blob) { return `blob:https://finhub.test/${++blobCounter}:${blob.size}`; },
      revokeObjectURL(url) { revokedUrls.push(url); }
    },
    setTimeout,
    clearTimeout,
    showToast(msg) { toastCalls.push(msg); },
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;

  vm.runInNewContext(helperCode, sandbox, { filename: 'finhub-export-helper.js' });
  return { sandbox, FinHubExport: sandbox.FinHubExport, document, createdAnchors, revokedUrls, shareCalls, toastCalls };
}

async function run() {
  // 1. Desktop Chrome: uses Blob ObjectURL (never data:), mounts <a> to DOM before click
  {
    const env = createMockDOM({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36'
    });
    assert.equal(env.FinHubExport.isMobileEnv(), false, 'Desktop Chrome should not be mobile');
    const c = env.document.createElement('canvas');
    c.width = 2160; c.height = 2880;
    const res = await env.FinHubExport.saveCanvasPng(c, 'FinHub-Test-Desktop.png', { successMessage: 'OK' });
    assert.equal(res.mode, 'desktop_download');
    assert.equal(res.width, 2160);
    assert.equal(res.height, 2880);
    assert.equal(env.createdAnchors.length, 1);
    const a = env.createdAnchors[0];
    assert.equal(a.clicked, true);
    assert.equal(a.wasMountedOnClick, true, '<a> must be appended to document.body before click()');
    assert.ok(a.href.startsWith('blob:'), `Desktop download must use blob: URL, got ${a.href}`);
    assert.ok(!a.href.startsWith('data:'), 'Must never place data: URL in <a href>');
    assert.equal(a.download, 'FinHub-Test-Desktop.png');
    assert.equal(env.toastCalls[0], 'OK');
  }

  // 2. iOS Safari with Web Share API: clamps oversized 3x canvas, opens Mobile Save Sheet with share + img + download
  {
    const env = createMockDOM({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1',
      shareSupported: true
    });
    assert.equal(env.FinHubExport.isIOS(), true);
    assert.equal(env.FinHubExport.isMobileEnv(), true);
    const c = env.document.createElement('canvas');
    c.width = 3240; c.height = 4320; // 14MP > 10.5MP mobile safety cap
    const res = await env.FinHubExport.saveCanvasPng(c, 'FinHub-iOS-3x.png');
    assert.equal(res.mode, 'mobile_sheet');
    assert.ok(res.width * res.height <= env.FinHubExport.MAX_MOBILE_PIXELS + 50000, `Oversized 3x canvas should be clamped on mobile, got ${res.width}x${res.height}`);
    const modal = env.document.getElementById('fh-mobile-export-sheet');
    assert.ok(modal, 'Mobile Save Sheet modal must be mounted');
    const imgs = modal.queryByTag('img');
    assert.equal(imgs.length, 1);
    assert.ok(imgs[0].src.startsWith('data:image/png;base64,'), 'Mobile preview <img> should use dataURL for reliable long-press save');
    const styleEl = env.document.getElementById('fh-mobile-export-sheet-style');
    assert.ok(styleEl && styleEl.textContent.includes('-webkit-touch-callout: default'), 'Must enable -webkit-touch-callout: default on preview image');

    // Fresh tap on Share button invokes navigator.share({ files })
    const shareBtn = env.document.getElementById('fh-ms-btn-share');
    assert.ok(shareBtn, 'iOS Safari should display native Share/Save button');
    shareBtn.click();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(env.shareCalls.length, 1);
    assert.equal(env.shareCalls[0].files.length, 1);
    assert.equal(env.shareCalls[0].files[0].name, 'FinHub-iOS-3x.png');

    // Fresh tap on Download button triggers mounted blob download
    const dlBtn = env.document.getElementById('fh-ms-btn-download');
    assert.ok(dlBtn);
    dlBtn.click();
    assert.equal(env.createdAnchors.length, 1);
    assert.equal(env.createdAnchors[0].wasMountedOnClick, true);
    assert.ok(env.createdAnchors[0].href.startsWith('blob:'));

    env.FinHubExport.closeMobileSaveSheet();
    assert.equal(env.document.getElementById('fh-mobile-export-sheet'), null);
  }

  // 3. WeChat Built-in Browser (MicroMessenger): guides long-press save, does not rely on navigator.share
  {
    const env = createMockDOM({
      userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 MicroMessenger/8.0.50 NetType/WIFI Language/zh_CN',
      shareSupported: true
    });
    assert.equal(env.FinHubExport.isWeChatBrowser(), true);
    assert.equal(env.FinHubExport.isInAppBrowser(), true);
    assert.equal(env.FinHubExport.isMobileEnv(), true);
    const c = env.document.createElement('canvas');
    c.width = 1080; c.height = 1440;
    const res = await env.FinHubExport.saveCanvasPng(c, 'FinHub-WeChat.png');
    assert.equal(res.mode, 'mobile_sheet');
    const modal = env.document.getElementById('fh-mobile-export-sheet');
    assert.ok(modal);
    assert.equal(env.document.getElementById('fh-ms-btn-share'), null, 'WeChat should not depend on broken navigator.share');
    const imgs = modal.queryByTag('img');
    assert.equal(imgs.length, 1);
    assert.ok(imgs[0].src.startsWith('data:image/png;base64,'));
  }

  // 4. Android Chrome Multi-slide pack & Video Blob export
  {
    const env = createMockDOM({
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
      shareSupported: true
    });
    assert.equal(env.FinHubExport.isAndroid(), true);
    assert.equal(env.FinHubExport.isMobileEnv(), true);
    const slides = [1, 2, 3, 4].map((n) => {
      const c = env.document.createElement('canvas');
      c.width = 1080; c.height = 1440;
      return { canvas: c, filename: `Slide-P${n}.png`, label: `第 ${n} / 4 张` };
    });
    const packRes = await env.FinHubExport.saveMultipleCanvasPngs(slides);
    assert.equal(packRes.mode, 'mobile_sheet');
    assert.equal(packRes.count, 4);
    const modal = env.document.getElementById('fh-mobile-export-sheet');
    assert.equal(modal.queryByTag('img').length, 4, 'All 4 slides should render in Mobile Save Sheet');

    // Video blob on mobile opens video sheet with <video>
    const vBlob = new Blob([Buffer.from('MOCKMP4VIDEO')], { type: 'video/mp4' });
    const vRes = await env.FinHubExport.saveBlob(vBlob, 'FinHub-3D-LOOP.mp4', { kind: 'video' });
    assert.equal(vRes.mode, 'mobile_sheet');
    const vModal = env.document.getElementById('fh-mobile-export-sheet');
    const videos = vModal.queryByTag('video');
    assert.equal(videos.length, 1);
    assert.ok(videos[0].src.startsWith('blob:'));
  }

  // 5. iPadOS desktop-UA touch detection
  {
    const env = createMockDOM({
      userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15',
      platform: 'MacIntel',
      maxTouchPoints: 5
    });
    assert.equal(env.FinHubExport.isIOS(), true, 'iPadOS touch must be detected as iOS');
    assert.equal(env.FinHubExport.isMobileEnv(), true);
  }

  // 6. Static wiring guard across all poster modules & index.html
  const indexHtml = fs.readFileSync(path.join(ROOT, 'public', 'index.html'), 'utf8');
  const helperIdx = indexHtml.indexOf('<script src="/finhub-export-helper.js"></script>');
  const secPosterIdx = indexHtml.indexOf('<script src="/finhub-security-poster.js"></script>');
  assert.ok(helperIdx > 0 && helperIdx < secPosterIdx, 'index.html must load finhub-export-helper.js before poster modules');
  assert.ok(indexHtml.includes('window.FinHubExport.saveCanvasPng'), 'index.html must wire FinHubExport.saveCanvasPng');

  const wiredModules = [
    'public/finhub-security-poster.js',
    'public/finhub-brands-poster.js',
    'public/finhub-finsec-poster.js',
    'public/finhub-quant-defense.js',
    'public/finhub-world-travel-studio.js',
    'public/finhub-world-travel-sauna.js'
  ];
  for (const rel of wiredModules) {
    const src = fs.readFileSync(path.join(ROOT, rel), 'utf8');
    assert.ok(src.includes('FinHubExport'), `${rel} must integrate FinHubExport`);
  }

  console.log('verify_mobile_export PASS', JSON.stringify({
    desktopBlobDownload: true,
    iosShareAndClamp: true,
    wechatLongPress: true,
    androidMultiSlideAndVideo: true,
    ipadTouchDetection: true,
    wiredModules: wiredModules.length + 1
  }));
}

run().catch((err) => {
  console.error('verify_mobile_export FAIL:', err);
  process.exit(1);
});
