#!/usr/bin/env node
/**
 * DAVYLAB Universal Media Export Engine — Real Harness + Eval Script
 * Launches real Google Chrome via CDP, loads FinHub + davylab-media-exporter.js,
 * actually generates MP4 (1080P 9:16 30fps), WebM (720P 16:9 30fps), and GIF (720P 1:1 12fps),
 * writes the real binary files to tests/artifacts/, and validates binary headers/codecs/dimensions.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(process.cwd(), 'public');
const ARTIFACTS_DIR = path.resolve(process.cwd(), 'tests', 'artifacts');
fs.mkdirSync(ARTIFACTS_DIR, { recursive: true });

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const urlPath = (req.url || '/').split('?')[0];
      const filePath = path.join(ROOT, urlPath === '/' ? 'index.html' : urlPath);
      if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        res.writeHead(404); res.end('Not Found'); return;
      }
      const ext = path.extname(filePath);
      res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
      fs.createReadStream(filePath).pipe(res);
    });
    server.listen(0, '127.0.0.1', () => {
      const { port } = server.address();
      resolve({ server, port });
    });
  });
}

function findChrome() {
  const candidates = [
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
  ];
  return candidates.find(p => fs.existsSync(p));
}

async function waitForCdp(port, timeoutMs = 12000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/list`);
      if (r.ok) {
        const list = await r.json();
        const page = list.find(x => x.type === 'page' && x.webSocketDebuggerUrl);
        if (page) return page.webSocketDebuggerUrl;
      }
    } catch {}
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error('Timed out waiting for Chrome DevTools Protocol');
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.id = 0;
    this.pending = new Map();
    this.ws.onmessage = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    };
  }
  ready() {
    return new Promise((resolve, reject) => {
      this.ws.onopen = resolve;
      this.ws.onerror = reject;
    });
  }
  send(method, params = {}) {
    const id = ++this.id;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }
  async eval(expression) {
    const res = await this.send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.exceptionDetails) {
      throw new Error(res.exceptionDetails.exception?.description || res.exceptionDetails.text || 'JS Eval Error');
    }
    return res.result?.value;
  }
  close() { try { this.ws.close(); } catch {} }
}

// =========================================================================
// Binary Container Evaluators
// =========================================================================
function evalMp4(buf, expectedW, expectedH) {
  const ftyp = buf.subarray(4, 8).toString('ascii');
  // Scan top-level MP4 boxes to confirm moov appears BEFORE mdat (Fast-Start!)
  let pos = 0, moovPos = -1, mdatPos = -1;
  while (pos + 8 <= buf.length) {
    let size = buf.readUInt32BE(pos);
    const type = buf.subarray(pos + 4, pos + 8).toString('ascii');
    if (type === 'moov' && moovPos < 0) moovPos = pos;
    if (type === 'mdat' && mdatPos < 0) mdatPos = pos;
    if (size === 0) break;
    if (size === 1 && pos + 16 <= buf.length) size = Number(buf.readBigUInt64BE(pos + 8));
    if (size < 8) break;
    pos += size;
  }
  const hasAvc1 = buf.includes(Buffer.from('avc1'));
  const hasMp4a = buf.includes(Buffer.from('mp4a'));
  // Search for avc1 VisualSampleEntry strictly inside moov (not inside ftyp brand list!)
  let encW = null, encH = null;
  const avcIdx = moovPos >= 0 ? buf.indexOf(Buffer.from('avc1'), moovPos) : -1;
  if (avcIdx >= 0 && avcIdx + 32 <= buf.length) {
    encW = buf.readUInt16BE(avcIdx + 28);
    encH = buf.readUInt16BE(avcIdx + 30);
  }
  const fastStart = moovPos > 0 && mdatPos > 0 && moovPos < mdatPos;
  const dimsOk = encW === expectedW && encH === expectedH;
  const ok = ftyp === 'ftyp' && fastStart && hasAvc1 && hasMp4a && dimsOk;
  return { ok, ftyp, fastStart, moovPos, mdatPos, hasAvc1, hasMp4a, encW, encH, expectedW, expectedH, bytes: buf.length };
}

function evalWebm(buf) {
  const ebmlMagic = buf[0] === 0x1A && buf[1] === 0x45 && buf[2] === 0xDF && buf[3] === 0xA3;
  const hasWebm = buf.includes(Buffer.from('webm'));
  const hasVp9 = buf.includes(Buffer.from('V_VP9'));
  const hasVp8 = buf.includes(Buffer.from('V_VP8'));
  const ok = ebmlMagic && hasWebm && (hasVp9 || hasVp8) && buf.length > 2000;
  return { ok, ebmlMagic, hasWebm, codec: hasVp9 ? 'V_VP9' : (hasVp8 ? 'V_VP8' : 'unknown'), bytes: buf.length };
}

function evalGif(buf, expectedW, expectedH) {
  const sig = buf.subarray(0, 6).toString('ascii');
  const w = buf.readUInt16LE(6);
  const h = buf.readUInt16LE(8);
  const hasNetscape = buf.includes(Buffer.from('NETSCAPE2.0'));
  // Count Graphic Control Extension blocks (0x21 0xF9 0x04) = exact frame count
  let frames = 0;
  for (let i = 0; i < buf.length - 3; i++) {
    if (buf[i] === 0x21 && buf[i + 1] === 0xF9 && buf[i + 2] === 0x04) frames++;
  }
  const trailer = buf[buf.length - 1] === 0x3B;
  const ok = sig === 'GIF89a' && w === expectedW && h === expectedH && hasNetscape && frames >= 12 && trailer;
  return { ok, sig, w, h, expectedW, expectedH, hasNetscape, frames, trailer, bytes: buf.length };
}

async function main() {
  const chromePath = findChrome();
  if (!chromePath) throw new Error('Chrome/Edge executable not found');
  const { server, port } = await startStaticServer();
  const cdpPort = 9229;
  const userDataDir = path.resolve(process.cwd(), 'tests', '.chrome_profile');
  fs.mkdirSync(userDataDir, { recursive: true });

  const chrome = spawn(chromePath, [
    '--headless=new',
    `--remote-debugging-port=${cdpPort}`,
    `--user-data-dir=${userDataDir}`,
    '--no-first-run',
    '--no-default-browser-check',
    '--autoplay-policy=no-user-gesture-required',
    '--window-size=1280,860',
    `http://127.0.0.1:${port}/`
  ], { stdio: 'ignore' });

  let cdp;
  try {
    const wsUrl = await waitForCdp(cdpPort);
    cdp = new CdpClient(wsUrl);
    await cdp.ready();
    await cdp.send('Runtime.enable');
    // Wait for DAVYLABMediaExporter to load
    await cdp.eval(`new Promise((res, rej) => {
      let n = 0;
      const t = setInterval(() => {
        if (window.DAVYLABMediaExporter) { clearInterval(t); res(true); }
        else if (++n > 60) { clearInterval(t); rej(new Error('DAVYLABMediaExporter not loaded')); }
      }, 150);
    })`);

    const caps = await cdp.eval(`window.DAVYLABMediaExporter.detectCapabilities()`);
    console.log('Browser Capabilities:', JSON.stringify(caps));

    // Check UI Modal open & close on Desktop
    const modalCheck = await cdp.eval(`(() => {
      window.DAVYLABMediaExporter.openExportModal({
        workName: 'HarnessUI',
        sourceWidth: 760, sourceHeight: 460,
        renderFrame: (ctx, w, h) => { ctx.fillStyle='#171923'; ctx.fillRect(0,0,w,h); }
      });
      return new Promise(r => setTimeout(() => {
        const el = document.getElementById('davylab-exporter-backdrop');
        const txt = el ? el.textContent : '';
        const ok = !!el && txt.includes('MP4 (推荐') && txt.includes('WebM') && txt.includes('GIF') && txt.includes('1080P') && txt.includes('4K');
        if (el) el.remove();
        r({ ok });
      }, 250));
    })()`);
    console.log('UI Modal Check:', JSON.stringify(modalCheck));
    if (!modalCheck.ok) throw new Error('Export modal UI check failed');

    // Verify procedural BGM synthesis produces real audible non-silent stereo audio (RMS > 0.01, peak <= 1.0)
    const audioEval = await cdp.eval(`(async () => {
      const results = {};
      for (const preset of ['finance_pulse', 'oriental_chill', 'nocturne_tech']) {
        const buf = await window.DAVYLABMediaExporter.buildMixedAudioBuffer({ includeAudio: true, format: 'mp4', bgmPreset: preset, bgmVolume: 0.55 }, 3);
        const ch0 = buf.getChannelData(0);
        let sumSq = 0, peak = 0;
        for (let i = 0; i < ch0.length; i++) { const v = Math.abs(ch0[i]); sumSq += v * v; if (v > peak) peak = v; }
        const rms = Math.sqrt(sumSq / ch0.length);
        results[preset] = { rms: Number(rms.toFixed(4)), peak: Number(peak.toFixed(4)), audible: rms > 0.01 && peak <= 1.0 };
      }
      return results;
    })()`);
    console.log('BGM Audio Energy Eval:', JSON.stringify(audioEval));
    if (!Object.values(audioEval).every(x => x.audible)) throw new Error('BGM synthesis failed audibility check');

    // Run real export for all 3 formats
    const runExportInBrowser = async (cfg) => {
      const expr = `(async () => {
        const job = {
          workName: 'HarnessVerify',
          sourceWidth: 1080,
          sourceHeight: 1920,
          bgColor: '#171923',
          isDark: true,
          renderNative: (ctx, W, H, progress) => {
            ctx.fillStyle = '#171923'; ctx.fillRect(0, 0, W, H);
            ctx.fillStyle = '#222638'; ctx.fillRect(W*0.08, H*0.12, W*0.84, H*0.76);
            ctx.fillStyle = '#E6B566'; ctx.fillRect(W*0.08, H*0.12, W*0.84*Math.max(0.05, progress), H*0.015);
            ctx.fillStyle = '#F2EFE9'; ctx.font = 'bold ' + Math.round(Math.min(W,H)*0.055) + 'px Georgia, serif';
            ctx.fillText('DAVYLAB HD Export', W*0.13, H*0.32);
            ctx.fillStyle = '#52B788'; ctx.font = 'bold ' + Math.round(Math.min(W,H)*0.08) + 'px monospace';
            ctx.fillText(Math.round(progress * 100) + '%', W*0.13, H*0.52);
            ctx.fillStyle = '#B64336';
            ctx.beginPath(); ctx.arc(W*0.2 + W*0.6*progress, H*0.68, Math.min(W,H)*0.04, 0, Math.PI*2); ctx.fill();
          }
        };
        const res = await window.DAVYLABMediaExporter.exportMedia(job, ${JSON.stringify(cfg)});
        const u8 = new Uint8Array(await res.blob.arrayBuffer());
        let b64 = '';
        const chunk = 0x8000;
        for (let i = 0; i < u8.length; i += chunk) {
          b64 += String.fromCharCode.apply(null, u8.subarray(i, i + chunk));
        }
        return { filename: res.filename, width: res.width, height: res.height, engineUsed: res.engineUsed, sizeBytes: res.sizeBytes, b64: btoa(b64) };
      })()`;
      const out = await cdp.eval(expr);
      const buf = Buffer.from(out.b64, 'base64');
      const savePath = path.join(ARTIFACTS_DIR, out.filename);
      fs.writeFileSync(savePath, buf);
      return { ...out, savePath, buf };
    };

    console.log('\n--- Exporting & Evaluating MP4 (1080P · 9:16 · 30 FPS · 3s) ---');
    const mp4 = await runExportInBrowser({ format: 'mp4', resolution: '1080P', aspect: '9:16', fps: 30, durationSec: 3, speed: 1, quality: 'high', includeAudio: true });
    const mp4Eval = evalMp4(mp4.buf, 1080, 1920);
    console.log('MP4 Engine:', mp4.engineUsed, '| File:', mp4.savePath);
    console.log('MP4 Eval:', JSON.stringify(mp4Eval));

    console.log('\n--- Exporting & Evaluating WebM (720P · 16:9 · 30 FPS · 3s) ---');
    const webm = await runExportInBrowser({ format: 'webm', resolution: '720P', aspect: '16:9', fps: 30, durationSec: 3, speed: 1, quality: 'high', includeAudio: false });
    const webmEval = evalWebm(webm.buf);
    console.log('WebM Engine:', webm.engineUsed, '| File:', webm.savePath);
    console.log('WebM Eval:', JSON.stringify(webmEval));

    console.log('\n--- Exporting & Evaluating GIF (720P · 1:1 · 12 FPS · 2s) ---');
    const gif = await runExportInBrowser({ format: 'gif', resolution: '720P', aspect: '1:1', fps: 12, durationSec: 2, speed: 1, quality: 'high', includeAudio: false });
    const gifEval = evalGif(gif.buf, 720, 720);
    console.log('GIF Engine:', gif.engineUsed, '| File:', gif.savePath);
    console.log('GIF Eval:', JSON.stringify(gifEval));

    const allOk = mp4Eval.ok && webmEval.ok && gifEval.ok;
    console.log('\n=========================================');
    console.log('HARNESS + EVAL SUMMARY:', allOk ? 'ALL 3 FORMATS PASSED ✅' : 'FAILED ❌');
    console.log('=========================================');
    if (!allOk) process.exitCode = 1;
  } finally {
    if (cdp) cdp.close();
    try { chrome.kill(); } catch {}
    server.close();
  }
}

main().catch((err) => {
  console.error('HARNESS FAILED:', err);
  process.exit(1);
});
