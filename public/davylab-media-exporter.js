/**
 * DAVYLAB Universal Media Export Engine (v1.0)
 * Reusable public library for all DAVYLAB web applications.
 *
 * Supported real container & codec pipelines:
 *  - MP4  (Default): WebCodecs H.264 (avc1) + AAC + YUV420P + Fast-Start via Mediabunny,
 *                    with on-demand lazy FFmpeg.wasm fallback (libx264 +faststart).
 *  - WebM:           WebCodecs VP9/VP8 via Mediabunny WebMOutputFormat,
 *                    with MediaRecorder VP9/VP8 fallback.
 *  - GIF:            Dedicated Web Worker (/davylab-gif-worker.js) with Median-Cut 256-color
 *                    palette optimization, light Floyd-Steinberg dithering & NETSCAPE2.0 loop.
 *
 * Public API:
 *   window.DAVYLABMediaExporter.openExportModal(job)
 *   window.DAVYLABMediaExporter.exportMedia(job, config, onProgress, abortSignal)
 *   window.DAVYLABMediaExporter.detectCapabilities()
 */
(function (global) {
  'use strict';

  const MEDIABUNNY_LOCAL_URL = '/vendor/mediabunny.min.mjs';
  const MEDIABUNNY_CDN_URL = 'https://cdn.jsdelivr.net/npm/mediabunny/+esm';
  const FFMPEG_ESM_URL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/ffmpeg@0.12.10/dist/esm/index.js';
  const FFMPEG_CORE_BASE = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';
  const GIF_WORKER_URL = '/davylab-gif-worker.js';

  const QUALITY_SHORT_SIDE = { '720P': 720, '1080P': 1080, '2K': 1440, '4K': 2160 };
  const ASPECT_RATIOS = {
    '9:16': [9, 16],
    '3:4': [3, 4],
    '16:9': [16, 9],
    '1:1': [1, 1],
    'original': null
  };
  const QUALITY_MULT = { standard: 0.65, high: 1.0, ultra: 1.55 };

  let mediabunnyModPromise = null;
  let ffmpegInstancePromise = null;

  function loadMediabunny() {
    if (!mediabunnyModPromise) {
      mediabunnyModPromise = import(MEDIABUNNY_LOCAL_URL).catch(() => import(MEDIABUNNY_CDN_URL)).catch((err) => {
        mediabunnyModPromise = null;
        throw new Error('无法加载 Mediabunny 封装器: ' + (err?.message || err));
      });
    }
    return mediabunnyModPromise;
  }

  async function loadFFmpegWasm(onStatus) {
    if (!ffmpegInstancePromise) {
      ffmpegInstancePromise = (async () => {
        if (onStatus) onStatus('正在按需加载 FFmpeg.wasm 兼容编码引擎...');
        const { FFmpeg } = await import(FFMPEG_ESM_URL);
        const ffmpeg = new FFmpeg();
        await ffmpeg.load({
          coreURL: `${FFMPEG_CORE_BASE}/ffmpeg-core.js`,
          wasmURL: `${FFMPEG_CORE_BASE}/ffmpeg-core.wasm`
        });
        return ffmpeg;
      })().catch((err) => {
        ffmpegInstancePromise = null;
        throw new Error('FFmpeg.wasm 加载失败: ' + (err?.message || err));
      });
    }
    return ffmpegInstancePromise;
  }

  function evenInt(n) {
    const r = Math.max(2, Math.round(n));
    return r % 2 === 0 ? r : r + 1;
  }

  function resolveDimensions(resolutionKey, aspectKey, srcW = 1080, srcH = 1920) {
    const shortSide = QUALITY_SHORT_SIDE[resolutionKey] || 1080;
    const ratio = ASPECT_RATIOS[aspectKey];
    let w, h;
    if (!ratio) {
      // original aspect ratio scaled so short side matches target resolution
      const sW = Math.max(2, Number(srcW) || 1080);
      const sH = Math.max(2, Number(srcH) || 1920);
      if (sW <= sH) {
        w = shortSide;
        h = (shortSide * sH) / sW;
      } else {
        h = shortSide;
        w = (shortSide * sW) / sH;
      }
    } else {
      const [rw, rh] = ratio;
      if (rw <= rh) {
        w = shortSide;
        h = (shortSide * rh) / rw;
      } else {
        h = shortSide;
        w = (shortSide * rw) / rh;
      }
    }
    return { width: evenInt(w), height: evenInt(h) };
  }

  function computeTargetBitrate(width, height, fps, qualityTier, format) {
    const pixels = width * height;
    // Base bits-per-pixel-frame tuned for sharp financial charts & typography
    const bpp = format === 'webm' ? 0.14 : 0.17;
    const mult = QUALITY_MULT[qualityTier] || 1.0;
    const raw = pixels * fps * bpp * mult;
    return Math.round(Math.max(1_500_000, Math.min(48_000_000, raw)));
  }

  function estimateFileSizeMB(config, srcW, srcH) {
    const { width, height } = resolveDimensions(config.resolution, config.aspect, srcW, srcH);
    const dur = Math.max(1, Number(config.durationSec) || 15);
    const fps = Math.max(5, Number(config.fps) || 30);
    if (config.format === 'gif') {
      // GIF empirical compressed bytes/pixel/frame (~0.18-0.32 for chart/diorama scenes)
      const qFactor = config.quality === 'ultra' ? 0.30 : (config.quality === 'high' ? 0.22 : 0.15);
      const bytes = width * height * fps * dur * qFactor;
      return Math.max(0.2, bytes / (1024 * 1024));
    }
    const bitrate = computeTargetBitrate(width, height, fps, config.quality, config.format);
    const audioBps = config.includeAudio ? 128000 : 0;
    const bytes = ((bitrate + audioBps) / 8) * dur * 0.92;
    return Math.max(0.2, bytes / (1024 * 1024));
  }

  function formatOutputFilename(workName, resolutionKey, ext) {
    const safeName = String(workName || 'FinHub动态作品')
      .replace(/[\\/:*?"<>|\s]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 42) || 'FinHub作品';
    const d = new Date();
    const dateStr = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
    return `DAVYLAB_${safeName}_${resolutionKey}_${dateStr}.${ext}`;
  }

  async function detectCapabilities() {
    const hasWebCodecs = typeof VideoEncoder !== 'undefined' && typeof VideoFrame !== 'undefined';
    const hasAudioEncoder = typeof AudioEncoder !== 'undefined' && typeof AudioData !== 'undefined';
    const hasWorker = typeof Worker !== 'undefined';
    const hasMediaRecorder = typeof MediaRecorder !== 'undefined';
    const hasShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function' && typeof navigator.canShare === 'function';

    let h264Supported = false;
    let vp9Supported = false;
    let aacSupported = false;
    if (hasWebCodecs) {
      try {
        const c1 = await VideoEncoder.isConfigSupported({ codec: 'avc1.640028', width: 1080, height: 1920, bitrate: 6_000_000, framerate: 30 });
        h264Supported = !!c1?.supported;
        if (!h264Supported) {
          const c2 = await VideoEncoder.isConfigSupported({ codec: 'avc1.42001f', width: 720, height: 1280, bitrate: 3_000_000, framerate: 30 });
          h264Supported = !!c2?.supported;
        }
      } catch (e) {}
      try {
        const v1 = await VideoEncoder.isConfigSupported({ codec: 'vp09.00.41.08', width: 1080, height: 1920, bitrate: 5_000_000, framerate: 30 });
        vp9Supported = !!v1?.supported;
      } catch (e) {}
    }
    if (hasAudioEncoder) {
      try {
        const a1 = await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: 44100, numberOfChannels: 2, bitrate: 128000 });
        aacSupported = !!a1?.supported;
      } catch (e) {}
    }
    const mrVp9 = hasMediaRecorder && MediaRecorder.isTypeSupported('video/webm;codecs=vp9');
    const mrVp8 = hasMediaRecorder && MediaRecorder.isTypeSupported('video/webm;codecs=vp8');

    return { hasWebCodecs, hasAudioEncoder, h264Supported, vp9Supported, aacSupported, hasWorker, hasMediaRecorder, mrVp9, mrVp8, hasShare };
  }

  /**
   * Composes a crisp target-resolution frame onto outCanvas (W x H) without stretching
   * by rendering the source scene at full target DPI and fitting with matching backdrop + DAVYLAB watermark.
   */
  function renderComposedFrame(outCanvas, job, progress, timeSec, config) {
    const W = outCanvas.width;
    const H = outCanvas.height;
    const ctx = outCanvas.getContext('2d');
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // If the job natively supports arbitrary (W, H) rendering, let it draw directly at target resolution
    if (typeof job.renderNative === 'function') {
      job.renderNative(ctx, W, H, progress, timeSec, config);
      ctx.restore();
      return;
    }

    // Otherwise, re-render the job's vector/canvas scene at high-DPI scale matching target box (zero upscaling blur!)
    const srcW = Math.max(2, Number(job.sourceWidth) || 1080);
    const srcH = Math.max(2, Number(job.sourceHeight) || 1920);
    const scale = Math.min(W / srcW, H / srcH);
    const drawW = srcW * scale;
    const drawH = srcH * scale;
    const offX = (W - drawW) / 2;
    const offY = (H - drawH) / 2;

    // Matching background fill for letterbox/pillarbox margins (never stark black unless dark theme)
    ctx.fillStyle = job.bgColor || '#141720';
    ctx.fillRect(0, 0, W, H);

    // Subtle DAVYLAB header/footer frame if letterboxed
    const hasMarginY = offY > H * 0.04;
    if (hasMarginY) {
      const isDark = job.isDark !== false;
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.72)' : 'rgba(35,33,30,0.72)';
      const titleFs = Math.max(16, Math.round(W * 0.024));
      ctx.font = `700 ${titleFs}px Georgia, "Noto Serif SC", serif`;
      ctx.textAlign = 'center';
      ctx.fillText(job.workName || 'DAVYLAB · FinHub', W / 2, Math.max(titleFs + 12, offY * 0.58));

      const footFs = Math.max(12, Math.round(W * 0.016));
      ctx.fillStyle = isDark ? 'rgba(230,181,102,0.85)' : 'rgba(182,67,54,0.85)';
      ctx.font = `700 ${footFs}px monospace`;
      ctx.fillText('DAVYLAB · finhub.chenzhe223.workers.dev', W / 2, H - Math.max(16, offY * 0.42));
      ctx.textAlign = 'left';
    }

    // Clip and render source scene at true target DPI (ctx.scale(scale, scale))
    ctx.save();
    ctx.translate(offX, offY);
    ctx.scale(scale, scale);
    ctx.beginPath();
    ctx.rect(0, 0, srcW, srcH);
    ctx.clip();
    job.renderFrame(ctx, srcW, srcH, progress, timeSec, config);
    ctx.restore();

    // Always ensure DAVYLAB subtle corner watermark if no letterbox margin
    if (!hasMarginY && job.ensureBrandWatermark !== false) {
      const wmFs = Math.max(11, Math.round(W * 0.015));
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      const tag = 'DAVYLAB';
      ctx.font = `700 ${wmFs}px monospace`;
      const tw = ctx.measureText(tag).width + 16;
      const th = wmFs + 10;
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(W - tw - 14, H - th - 12, tw, th, 4);
      else ctx.rect(W - tw - 14, H - th - 12, tw, th);
      ctx.fill();
      ctx.fillStyle = '#E6B566';
      ctx.fillText(tag, W - tw - 6, H - 18);
    }

    ctx.restore();
  }

  /**
   * Generates a silent stereo AudioBuffer of given duration so MP4 contains a valid AAC audio track
   * (improves compatibility with WeChat Moments, Douyin, and iOS Photos).
   */
  function createSilentAudioBuffer(durationSec, sampleRate = 44100) {
    if (typeof AudioBuffer === 'undefined' && typeof OfflineAudioContext === 'undefined') return null;
    const length = Math.max(sampleRate, Math.ceil(durationSec * sampleRate));
    try {
      if (typeof AudioBuffer === 'function') {
        return new AudioBuffer({ length, numberOfChannels: 2, sampleRate });
      }
    } catch (e) {}
    try {
      const oac = new OfflineAudioContext(2, length, sampleRate);
      return oac.createBuffer(2, length, sampleRate);
    } catch (e) {
      return null;
    }
  }

  /**
   * Pipeline 1A: WebCodecs + Mediabunny (MP4 H.264 FastStart or WebM VP9/VP8)
   */
  async function encodeWithMediabunny(job, config, width, height, onProgress, abortSignal) {
    const mb = await loadMediabunny();
    const { Output, BufferTarget, CanvasSource } = mb;
    const isMp4 = config.format === 'mp4';
    const format = isMp4
      ? new mb.Mp4OutputFormat({ fastStart: 'in-memory' })
      : new mb.WebMOutputFormat();
    const target = new BufferTarget();
    const output = new Output({ format, target });

    const fps = Number(config.fps) || 30;
    const durationSec = Math.max(1, Number(config.durationSec) || 15);
    const speed = Number(config.speed) || 1;
    const totalFrames = Math.max(2, Math.round(durationSec * fps));
    const frameDur = 1 / fps;
    const bitrate = computeTargetBitrate(width, height, fps, config.quality, config.format);

    const offCanvas = document.createElement('canvas');
    offCanvas.width = width;
    offCanvas.height = height;

    const videoCodec = isMp4 ? 'avc' : 'vp9';
    const videoSource = new CanvasSource(offCanvas, {
      codec: videoCodec,
      bitrate,
      keyFrameInterval: 2
    });
    output.addVideoTrack(videoSource, { frameRate: fps });

    // Optional compliant AAC/Opus silent track for universal social platform ingestion
    let audioSource = null;
    let silentBuf = null;
    if (config.includeAudio && typeof mb.AudioBufferSource === 'function') {
      try {
        silentBuf = createSilentAudioBuffer(durationSec, 44100);
        if (silentBuf) {
          audioSource = new mb.AudioBufferSource({ codec: isMp4 ? 'aac' : 'opus', bitrate: 128000 });
          output.addAudioTrack(audioSource);
        }
      } catch (e) {
        audioSource = null;
      }
    }

    await output.start();

    try {
      for (let i = 0; i < totalFrames; i++) {
        if (abortSignal?.aborted) throw new Error('ABORTED');
        const ts = i * frameDur;
        const rawProg = (i / Math.max(1, totalFrames - 1)) * speed;
        const progress = rawProg <= 1 ? rawProg : (rawProg % 1);
        renderComposedFrame(offCanvas, job, progress, ts * speed, config);
        await videoSource.add(ts, frameDur);

        if (i % 3 === 0 || i === totalFrames - 1) {
          const pct = Math.round(((i + 1) / totalFrames) * 90);
          if (onProgress) onProgress({ pct, frame: i + 1, total: totalFrames, stage: `正在硬件编码 ${isMp4 ? 'MP4 (H.264)' : 'WebM (VP9)'}...` });
          // Yield to browser paint loop so UI progress stays smooth
          await new Promise(r => setTimeout(r, 0));
        }
      }

      if (audioSource && silentBuf) {
        if (onProgress) onProgress({ pct: 93, frame: totalFrames, total: totalFrames, stage: '正在写入兼容音轨...' });
        await audioSource.add(silentBuf);
      }

      if (onProgress) onProgress({ pct: 96, frame: totalFrames, total: totalFrames, stage: isMp4 ? '正在执行 MP4 Fast-Start 封装...' : '正在封装 WebM 容器...' });
      await output.finalize();
    } catch (err) {
      try { await output.cancel(); } catch (e) {}
      throw err;
    }

    const buf = target.buffer;
    if (!buf || buf.byteLength < 64) throw new Error('编码输出为空，请重试或切换备用编码器');
    return new Blob([buf], { type: isMp4 ? 'video/mp4' : 'video/webm' });
  }

  /**
   * Pipeline 1B: On-demand FFmpeg.wasm fallback for MP4 (H.264 YUV420P + FastStart + AAC)
   */
  async function encodeMp4WithFFmpegWasm(job, config, width, height, onProgress, abortSignal) {
    const ffmpeg = await loadFFmpegWasm((msg) => onProgress && onProgress({ pct: 5, frame: 0, total: 1, stage: msg }));
    const fps = Number(config.fps) || 30;
    const durationSec = Math.max(1, Number(config.durationSec) || 15);
    const speed = Number(config.speed) || 1;
    const totalFrames = Math.max(2, Math.round(durationSec * fps));

    const offCanvas = document.createElement('canvas');
    offCanvas.width = width;
    offCanvas.height = height;

    const frameFiles = [];
    for (let i = 0; i < totalFrames; i++) {
      if (abortSignal?.aborted) throw new Error('ABORTED');
      const rawProg = (i / Math.max(1, totalFrames - 1)) * speed;
      const progress = rawProg <= 1 ? rawProg : (rawProg % 1);
      renderComposedFrame(offCanvas, job, progress, (i / fps) * speed, config);
      const blob = await new Promise(res => offCanvas.toBlob(res, 'image/jpeg', config.quality === 'ultra' ? 0.96 : 0.91));
      const u8 = new Uint8Array(await blob.arrayBuffer());
      const fname = `f_${String(i).padStart(5, '0')}.jpg`;
      await ffmpeg.writeFile(fname, u8);
      frameFiles.push(fname);
      if (i % 3 === 0 || i === totalFrames - 1) {
        if (onProgress) onProgress({ pct: 8 + Math.round(((i + 1) / totalFrames) * 52), frame: i + 1, total: totalFrames, stage: 'FFmpeg.wasm 正在渲染高清帧序列...' });
      }
    }

    if (abortSignal?.aborted) throw new Error('ABORTED');
    if (onProgress) onProgress({ pct: 65, frame: totalFrames, total: totalFrames, stage: 'FFmpeg.wasm 正在编码 H.264 YUV420P + FastStart...' });
    const crf = config.quality === 'ultra' ? '18' : (config.quality === 'high' ? '22' : '26');
    const args = [
      '-framerate', String(fps),
      '-i', 'f_%05d.jpg',
      ...(config.includeAudio ? ['-f', 'lavfi', '-i', `anullsrc=channel_layout=stereo:sample_rate=44100`, '-t', String(durationSec), '-c:a', 'aac', '-b:a', '128k', '-shortest'] : []),
      '-c:v', 'libx264',
      '-pix_fmt', 'yuv420p',
      '-crf', crf,
      '-movflags', '+faststart',
      '-y', 'out.mp4'
    ];
    await ffmpeg.exec(args);
    const data = await ffmpeg.readFile('out.mp4');
    // Cleanup virtual FS
    for (const fn of frameFiles) { try { await ffmpeg.deleteFile(fn); } catch (e) {} }
    try { await ffmpeg.deleteFile('out.mp4'); } catch (e) {}
    return new Blob([data.buffer], { type: 'video/mp4' });
  }

  /**
   * Pipeline 2B: MediaRecorder fallback for WebM (VP9 / VP8)
   */
  async function encodeWebmWithMediaRecorder(job, config, width, height, onProgress, abortSignal) {
    if (typeof MediaRecorder === 'undefined') throw new Error('当前浏览器不支持 MediaRecorder WebM 录制');
    const fps = Number(config.fps) || 30;
    const durationSec = Math.max(1, Number(config.durationSec) || 15);
    const speed = Number(config.speed) || 1;
    const totalMs = durationSec * 1000;
    const bitrate = computeTargetBitrate(width, height, fps, config.quality, 'webm');

    const offCanvas = document.createElement('canvas');
    offCanvas.width = width;
    offCanvas.height = height;

    const mime = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : (MediaRecorder.isTypeSupported('video/webm;codecs=vp8') ? 'video/webm;codecs=vp8' : 'video/webm');
    const stream = offCanvas.captureStream(fps);
    const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: bitrate });
    const chunks = [];
    rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };

    const done = new Promise((resolve, reject) => {
      rec.onstop = () => resolve(new Blob(chunks, { type: 'video/webm' }));
      rec.onerror = (e) => reject(e.error || new Error('MediaRecorder 编码错误'));
    });

    renderComposedFrame(offCanvas, job, 0, 0, config);
    rec.start(250);
    const t0 = performance.now();
    await new Promise((resolve, reject) => {
      const tick = (now) => {
        if (abortSignal?.aborted) {
          try { rec.stop(); } catch (e) {}
          reject(new Error('ABORTED'));
          return;
        }
        const elapsed = now - t0;
        const frac = Math.min(1, elapsed / totalMs);
        const rawProg = frac * speed;
        const progress = rawProg <= 1 ? rawProg : (rawProg % 1);
        renderComposedFrame(offCanvas, job, progress, (elapsed / 1000) * speed, config);
        if (onProgress) onProgress({ pct: Math.min(98, Math.round(frac * 98)), frame: Math.round(frac * durationSec * fps), total: Math.round(durationSec * fps), stage: '正在录制高清 WebM (VP9/VP8)...' });
        if (elapsed < totalMs) requestAnimationFrame(tick);
        else resolve();
      };
      requestAnimationFrame(tick);
    });
    rec.stop();
    return await done;
  }

  /**
   * Pipeline 3: Dedicated Web Worker GIF89a (Median-Cut 256-color palette + NETSCAPE2.0 loop)
   */
  async function encodeGifWithWorker(job, config, width, height, onProgress, abortSignal) {
    if (typeof Worker === 'undefined') throw new Error('当前环境不支持 Web Worker GIF 编码');
    const fps = Math.max(5, Math.min(24, Number(config.fps) || 12));
    const durationSec = Math.max(1, Number(config.durationSec) || 5);
    const speed = Number(config.speed) || 1;
    const totalFrames = Math.max(2, Math.round(durationSec * fps));

    const offCanvas = document.createElement('canvas');
    offCanvas.width = width;
    offCanvas.height = height;
    const ctx = offCanvas.getContext('2d', { willReadFrequently: true });

    const worker = new Worker(GIF_WORKER_URL);
    return await new Promise((resolve, reject) => {
      const cleanup = () => { try { worker.terminate(); } catch (e) {} };
      if (abortSignal) {
        abortSignal.addEventListener('abort', () => {
          try { worker.postMessage({ type: 'cancel' }); } catch (e) {}
          cleanup();
          reject(new Error('ABORTED'));
        }, { once: true });
      }
      worker.onmessage = (ev) => {
        const m = ev.data || {};
        if (m.type === 'progress') {
          const stage = m.phase === 'palette' ? '正在生成 256 色最优调色板...' : (m.phase === 'encode' ? `Worker 正在 LZW 编码 GIF (${m.frame}/${m.total})...` : `正在渲染帧序列 (${m.frame}/${m.total})...`);
          if (onProgress) onProgress({ pct: m.pct, frame: m.frame, total: m.total, stage });
        } else if (m.type === 'done') {
          cleanup();
          resolve(new Blob([m.buffer], { type: 'image/gif' }));
        } else if (m.type === 'error') {
          cleanup();
          reject(new Error(m.error || 'GIF Worker 编码失败'));
        }
      };
      worker.onerror = (err) => { cleanup(); reject(new Error(err.message || 'GIF Worker 加载失败')); };

      worker.postMessage({ type: 'init', width, height, fps, quality: config.quality, totalFrames });

      (async () => {
        try {
          for (let i = 0; i < totalFrames; i++) {
            if (abortSignal?.aborted) return;
            const rawProg = (i / Math.max(1, totalFrames - 1)) * speed;
            const progress = rawProg <= 1 ? rawProg : (rawProg % 1);
            renderComposedFrame(offCanvas, job, progress, (i / fps) * speed, config);
            const imgData = ctx.getImageData(0, 0, width, height);
            const buf = imgData.data.buffer;
            worker.postMessage({ type: 'frame', rgba: buf }, [buf]);
            if (i % 4 === 0) await new Promise(r => setTimeout(r, 0));
          }
          if (!abortSignal?.aborted) worker.postMessage({ type: 'finish' });
        } catch (err) {
          cleanup();
          reject(err);
        }
      })();
    });
  }

  /**
   * Core Export Dispatcher (programmatic API + used by Modal UI)
   */
  async function exportMedia(job, userConfig, onProgress, abortSignal) {
    const config = {
      format: 'mp4',
      resolution: '1080P',
      aspect: '9:16',
      fps: 30,
      durationSec: 15,
      speed: 1,
      quality: 'high',
      includeAudio: true,
      forceFFmpeg: false,
      ...userConfig
    };
    const { width, height } = resolveDimensions(config.resolution, config.aspect, job.sourceWidth, job.sourceHeight);
    const filename = formatOutputFilename(job.workName, config.resolution, config.format);
    const caps = await detectCapabilities();

    let blob;
    let engineUsed = '';
    if (config.format === 'gif') {
      engineUsed = 'Web Worker GIF89a (256色优化调色板)';
      blob = await encodeGifWithWorker(job, config, width, height, onProgress, abortSignal);
    } else if (config.format === 'webm') {
      if (caps.hasWebCodecs && caps.vp9Supported) {
        try {
          engineUsed = 'WebCodecs VP9 + Mediabunny';
          blob = await encodeWithMediabunny(job, config, width, height, onProgress, abortSignal);
        } catch (err) {
          if (err?.message === 'ABORTED') throw err;
          engineUsed = 'MediaRecorder WebM (VP9/VP8 备用)';
          blob = await encodeWebmWithMediaRecorder(job, config, width, height, onProgress, abortSignal);
        }
      } else {
        engineUsed = 'MediaRecorder WebM (VP9/VP8)';
        blob = await encodeWebmWithMediaRecorder(job, config, width, height, onProgress, abortSignal);
      }
    } else {
      // MP4 (H.264 + AAC + YUV420P + Fast-Start)
      if (!config.forceFFmpeg && caps.hasWebCodecs) {
        // Explicit resolution capability check — NEVER silently downgrade user's chosen resolution!
        const testCodec = (width * height > 1920 * 1080) ? 'avc1.640033' : 'avc1.640028';
        let exactSupported = false;
        try {
          const chk = await VideoEncoder.isConfigSupported({
            codec: testCodec,
            width,
            height,
            bitrate: computeTargetBitrate(width, height, Number(config.fps) || 30, config.quality, 'mp4'),
            framerate: Number(config.fps) || 30
          });
          exactSupported = !!chk?.supported;
        } catch (e) {}

        if (exactSupported) {
          engineUsed = 'WebCodecs H.264 + Mediabunny (Fast-Start)';
          blob = await encodeWithMediabunny(job, config, width, height, onProgress, abortSignal);
        } else {
          // Do NOT silently lower resolution; fall back to FFmpeg.wasm at the EXACT requested resolution
          if (onProgress) onProgress({ pct: 3, frame: 0, total: 1, stage: `当前硬件编码器不支持 ${width}×${height} H.264，自动切换至 FFmpeg.wasm 保持原画质...` });
          engineUsed = 'FFmpeg.wasm libx264 (保持目标分辨率 + FastStart)';
          blob = await encodeMp4WithFFmpegWasm(job, config, width, height, onProgress, abortSignal);
        }
      } else {
        engineUsed = 'FFmpeg.wasm libx264 (YUV420P + FastStart)';
        blob = await encodeMp4WithFFmpegWasm(job, config, width, height, onProgress, abortSignal);
      }
    }

    if (onProgress) onProgress({ pct: 100, frame: 1, total: 1, stage: '导出完成！' });
    return { blob, filename, width, height, format: config.format, engineUsed, sizeBytes: blob.size, config };
  }

  // =========================================================================
  // Export Configuration Modal UI (Desktop & Mobile Responsive)
  // =========================================================================
  function injectStyles() {
    if (document.getElementById('davylab-exporter-css')) return;
    const style = document.createElement('style');
    style.id = 'davylab-exporter-css';
    style.textContent = `
      .dvy-exp-backdrop {
        position: fixed; inset: 0; z-index: 9999;
        background: rgba(15, 18, 26, 0.72); backdrop-filter: blur(5px);
        display: flex; align-items: center; justify-content: center; padding: 14px;
        font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif;
      }
      .dvy-exp-modal {
        width: 100%; max-width: 960px; max-height: 92vh; overflow-y: auto;
        background: #FAF8F3; color: #1A1918; border: 1px solid #D5CEC0;
        border-radius: 10px; box-shadow: 0 24px 64px rgba(0,0,0,0.38);
        display: flex; flex-direction: column;
      }
      .dvy-exp-head {
        display: flex; justify-content: space-between; align-items: center; gap: 10px;
        padding: 13px 18px; border-bottom: 1px solid #E2DCCE; background: #F3EFE5;
        border-radius: 10px 10px 0 0;
      }
      .dvy-exp-body {
        display: grid; grid-template-columns: 1.15fr 1fr; gap: 16px; padding: 16px 18px;
      }
      @media (max-width: 780px) {
        .dvy-exp-body { grid-template-columns: 1fr; padding: 12px; }
      }
      .dvy-exp-group { margin-bottom: 11px; }
      .dvy-exp-label {
        font-size: 11.5px; font-weight: 700; color: #5C5852; margin-bottom: 5px;
        display: flex; justify-content: space-between; align-items: center;
      }
      .dvy-exp-pills { display: flex; flex-wrap: wrap; gap: 6px; }
      .dvy-exp-pill {
        padding: 5px 10px; font-size: 12px; border-radius: 5px; cursor: pointer;
        border: 1px solid #D5CEC0; background: #FFFFFF; color: #2C2621; font-weight: 600;
        transition: all 0.14s ease;
      }
      .dvy-exp-pill:hover { border-color: #24486E; }
      .dvy-exp-pill.active {
        background: #24486E; color: #FFFFFF; border-color: #24486E;
      }
      .dvy-exp-pill.rec.active { background: #B64336; border-color: #B64336; }
      .dvy-exp-preview-box {
        background: #141720; border-radius: 8px; border: 1px solid #2A3042;
        padding: 10px; display: flex; flex-direction: column; align-items: center; justify-content: center;
        min-height: 290px; position: relative;
      }
      .dvy-exp-preview-box canvas, .dvy-exp-preview-box video, .dvy-exp-preview-box img {
        max-width: 100%; max-height: 340px; border-radius: 5px; box-shadow: 0 8px 24px rgba(0,0,0,0.45);
      }
      .dvy-exp-prog-track {
        width: 100%; height: 9px; background: #E4DED0; border-radius: 5px; overflow: hidden; margin: 7px 0 4px;
      }
      .dvy-exp-prog-fill {
        height: 100%; width: 0%; background: linear-gradient(90deg, #B64336, #D4AF37); transition: width 0.12s linear;
      }
      .dvy-exp-btn {
        padding: 8px 14px; font-size: 12.5px; font-weight: 700; border-radius: 6px; cursor: pointer;
        border: 1px solid #C8C0B0; background: #FFFFFF; color: #1A1918;
      }
      .dvy-exp-btn.primary { background: #B64336; color: #FFFFFF; border-color: #B64336; }
      .dvy-exp-btn.secondary { background: #2E6B5E; color: #FFFFFF; border-color: #2E6B5E; }
      .dvy-exp-btn:disabled { opacity: 0.52; cursor: not-allowed; }
      .dvy-exp-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
    `;
    document.head.appendChild(style);
  }

  let activeModalState = null;

  function closeModal() {
    if (activeModalState?.abortCtrl) {
      try { activeModalState.abortCtrl.abort(); } catch (e) {}
    }
    if (activeModalState?.resultUrl) {
      try { URL.revokeObjectURL(activeModalState.resultUrl); } catch (e) {}
    }
    const el = document.getElementById('davylab-exporter-backdrop');
    if (el) el.remove();
    activeModalState = null;
  }

  async function openExportModal(job) {
    injectStyles();
    closeModal();

    const caps = await detectCapabilities();
    const cfg = {
      format: 'mp4',
      resolution: '1080P',
      aspect: job.defaultAspect || '9:16',
      fps: 30,
      durationSec: job.defaultDuration || 15,
      speed: 1,
      quality: 'high',
      includeAudio: true
    };

    const mState = {
      job, cfg, caps,
      exporting: false,
      abortCtrl: null,
      result: null,
      resultUrl: null,
      errorMsg: ''
    };
    activeModalState = mState;

    const backdrop = document.createElement('div');
    backdrop.id = 'davylab-exporter-backdrop';
    backdrop.className = 'dvy-exp-backdrop';
    backdrop.onclick = (e) => { if (e.target === backdrop && !mState.exporting) closeModal(); };
    document.body.appendChild(backdrop);

    function renderModal() {
      const { cfg: c, caps: cp, exporting, result, errorMsg } = mState;
      const isGif = c.format === 'gif';
      const dims = resolveDimensions(c.resolution, c.aspect, job.sourceWidth, job.sourceHeight);
      const estMB = estimateFileSizeMB(c, job.sourceWidth, job.sourceHeight);
      const fname = formatOutputFilename(job.workName, c.resolution, c.format);
      const fpsChoices = isGif ? [10, 12, 15] : [24, 30, 60];
      if (!fpsChoices.includes(c.fps)) c.fps = isGif ? 12 : 30;

      const engineLabel = isGif
        ? 'Web Worker GIF89a (256色调色板优化 · 无限循环)'
        : (c.format === 'mp4'
          ? (cp.h264Supported ? 'WebCodecs H.264 + Mediabunny (YUV420P · Fast-Start)' : 'FFmpeg.wasm libx264 备用编码 (YUV420P · Fast-Start)')
          : (cp.vp9Supported ? 'WebCodecs VP9 + Mediabunny' : 'MediaRecorder VP9/VP8'));

      backdrop.innerHTML = `
        <div class="dvy-exp-modal">
          <div class="dvy-exp-head">
            <div>
              <strong style="font-size:15.5px;">🎬 DAVYLAB 高清动态视频导出引擎</strong>
              <span class="dvy-exp-mono" style="font-size:11px;color:#6E655B;margin-left:8px;">${job.workName || 'FinHub 作品'}</span>
            </div>
            <button class="dvy-exp-btn" style="padding:4px 10px;" id="dvy-exp-close" ${exporting ? 'disabled' : ''}>✕ 关闭</button>
          </div>
          <div class="dvy-exp-body">
            <div>
              <div class="dvy-exp-group">
                <div class="dvy-exp-label"><span>导出格式</span><span class="dvy-exp-mono" style="font-weight:500;color:#B64336;">${c.format === 'mp4' ? '微信 / 朋友圈 / 视频号 / 抖音通用' : (isGif ? '微信动图 / 动态海报' : '浏览器网页播放')}</span></div>
                <div class="dvy-exp-pills">
                  ${[
                    ['mp4', 'MP4 (推荐 · H.264)'],
                    ['webm', 'WebM (VP9/VP8)'],
                    ['gif', 'GIF (优化动图)']
                  ].map(([k, l]) => `<button class="dvy-exp-pill ${k === 'mp4' ? 'rec' : ''} ${c.format === k ? 'active' : ''}" data-k="format" data-v="${k}" ${exporting ? 'disabled' : ''}>${l}</button>`).join('')}
                </div>
              </div>

              <div class="dvy-exp-group">
                <div class="dvy-exp-label"><span>视频画质</span><span class="dvy-exp-mono">${dims.width} × ${dims.height} px</span></div>
                <div class="dvy-exp-pills">
                  ${['720P', '1080P', '2K', '4K'].map(k => `<button class="dvy-exp-pill ${c.resolution === k ? 'active' : ''}" data-k="resolution" data-v="${k}" ${exporting ? 'disabled' : ''}>${k}</button>`).join('')}
                </div>
                ${isGif && (c.resolution === '2K' || c.resolution === '4K') ? `<div style="font-size:11px;color:#B8862D;margin-top:4px;">⚠ GIF 导出 ${c.resolution} 体积较大且耗时较长，微信动图推荐 720P + 12 FPS（系统不会静默降画质）。</div>` : ''}
              </div>

              <div class="dvy-exp-group">
                <div class="dvy-exp-label"><span>画面比例</span><span>防拉伸原生重绘</span></div>
                <div class="dvy-exp-pills">
                  ${[['9:16','9:16 竖屏'],['3:4','3:4 海报'],['16:9','16:9 横屏'],['1:1','1:1 方形'],['original','原始比例']].map(([k, l]) => `<button class="dvy-exp-pill ${c.aspect === k ? 'active' : ''}" data-k="aspect" data-v="${k}" ${exporting ? 'disabled' : ''}>${l}</button>`).join('')}
                </div>
              </div>

              <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div class="dvy-exp-group">
                  <div class="dvy-exp-label"><span>视频帧率</span></div>
                  <div class="dvy-exp-pills">
                    ${fpsChoices.map(f => `<button class="dvy-exp-pill ${c.fps === f ? 'active' : ''}" data-k="fps" data-v="${f}" ${exporting ? 'disabled' : ''}>${f} FPS</button>`).join('')}
                  </div>
                </div>
                <div class="dvy-exp-group">
                  <div class="dvy-exp-label"><span>播放速度</span></div>
                  <div class="dvy-exp-pills">
                    ${[0.5, 1, 1.5, 2].map(s => `<button class="dvy-exp-pill ${c.speed === s ? 'active' : ''}" data-k="speed" data-v="${s}" ${exporting ? 'disabled' : ''}>${s}×</button>`).join('')}
                  </div>
                </div>
              </div>

              <div class="dvy-exp-group">
                <div class="dvy-exp-label"><span>视频时长（秒）</span><span class="dvy-exp-mono">当前 ${c.durationSec}s</span></div>
                <div class="dvy-exp-pills" style="align-items:center;">
                  ${[5, 15, 30, 45, 60].map(d => `<button class="dvy-exp-pill ${c.durationSec === d ? 'active' : ''}" data-k="durationSec" data-v="${d}" ${exporting ? 'disabled' : ''}>${d}秒</button>`).join('')}
                  <input type="number" id="dvy-exp-custom-dur" min="2" max="180" value="${c.durationSec}" ${exporting ? 'disabled' : ''} style="width:62px;padding:4px 6px;border:1px solid #C8C0B0;border-radius:4px;font-size:12px;" class="dvy-exp-mono" title="自定义秒数" />
                </div>
              </div>

              <div class="dvy-exp-group">
                <div class="dvy-exp-label"><span>导出质量</span>${!isGif ? `<label style="font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:4px;"><input type="checkbox" id="dvy-exp-audio" ${c.includeAudio ? 'checked' : ''} ${exporting ? 'disabled' : ''}/> 嵌入 AAC 兼容音轨</label>` : `<span>GIF 体积优化模式</span>`}</div>
                <div class="dvy-exp-pills">
                  ${[['standard','标准'],['high','高清 (推荐)'],['ultra','极致']].map(([k, l]) => `<button class="dvy-exp-pill ${c.quality === k ? 'active' : ''}" data-k="quality" data-v="${k}" ${exporting ? 'disabled' : ''}>${l}</button>`).join('')}
                </div>
              </div>

              <div style="background:#F3EFE5;border:1px solid #E2DCCE;border-radius:6px;padding:8px 10px;font-size:11px;line-height:1.6;color:#5C5852;">
                <div><strong>编码内核：</strong><span class="dvy-exp-mono">${engineLabel}</span></div>
                <div><strong>预计体积：</strong><span class="dvy-exp-mono" style="color:#1A1918;font-weight:700;">约 ${estMB.toFixed(1)} MB</span> · 文件名：<span class="dvy-exp-mono">${fname}</span></div>
              </div>
            </div>

            <div style="display:flex;flex-direction:column;gap:10px;">
              <div class="dvy-exp-preview-box" id="dvy-exp-stage">
                ${result ? (
                  result.format === 'gif'
                    ? `<img src="${mState.resultUrl}" alt="GIF Preview" />`
                    : `<video src="${mState.resultUrl}" controls playsinline loop autoplay muted></video>`
                ) : `<canvas id="dvy-exp-preview-canvas"></canvas>`}
              </div>

              <div id="dvy-exp-prog-wrap" style="display:${exporting || result || errorMsg ? 'block' : 'none'};background:#F3EFE5;border:1px solid #E2DCCE;border-radius:6px;padding:9px 11px;">
                <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:700;">
                  <span id="dvy-exp-status" style="color:${errorMsg ? '#B43B32' : '#1A1918'};">${errorMsg ? `❌ ${errorMsg}` : (result ? `✅ 导出成功 · ${(result.sizeBytes / 1024 / 1024).toFixed(2)} MB (${result.engineUsed})` : '准备导出...')}</span>
                  <span id="dvy-exp-pct" class="dvy-exp-mono">${result ? '100%' : '0%'}</span>
                </div>
                <div class="dvy-exp-prog-track"><div class="dvy-exp-prog-fill" id="dvy-exp-prog-fill" style="width:${result ? '100%' : '0%'};"></div></div>
              </div>

              <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
                ${exporting ? `
                  <button class="dvy-exp-btn" id="dvy-exp-cancel" style="color:#B43B32;border-color:#B43B32;">⏹ 取消导出</button>
                ` : `
                  ${errorMsg ? `<button class="dvy-exp-btn primary" id="dvy-exp-retry">🔄 重试导出</button>` : ''}
                  ${!result ? `<button class="dvy-exp-btn primary" id="dvy-exp-start">🚀 开始导出 (${c.format.toUpperCase()} · ${c.resolution})</button>` : `
                    <button class="dvy-exp-btn" id="dvy-exp-reconfig">⚙ 重新配置导出</button>
                    <button class="dvy-exp-btn secondary" id="dvy-exp-save">⬇ 保存到本地</button>
                    ${cp.hasShare ? `<button class="dvy-exp-btn primary" id="dvy-exp-share">📤 系统分享 / 存相册</button>` : ''}
                  `}
                `}
              </div>
            </div>
          </div>
        </div>
      `;

      // Bind pill buttons
      backdrop.querySelectorAll('.dvy-exp-pill').forEach(btn => {
        btn.onclick = () => {
          const k = btn.getAttribute('data-k');
          let v = btn.getAttribute('data-v');
          if (k === 'fps' || k === 'durationSec' || k === 'speed') v = Number(v);
          mState.cfg[k] = v;
          if (k === 'format') {
            mState.cfg.fps = v === 'gif' ? 12 : 30;
            mState.cfg.includeAudio = v !== 'gif';
            if (v === 'gif' && mState.cfg.durationSec > 15) mState.cfg.durationSec = 5;
          }
          mState.result = null;
          mState.errorMsg = '';
          renderModal();
        };
      });

      const customDur = backdrop.querySelector('#dvy-exp-custom-dur');
      if (customDur) {
        customDur.onchange = () => {
          const v = Math.max(2, Math.min(180, parseInt(customDur.value, 10) || 15));
          mState.cfg.durationSec = v;
          renderModal();
        };
      }
      const audioChk = backdrop.querySelector('#dvy-exp-audio');
      if (audioChk) audioChk.onchange = () => { mState.cfg.includeAudio = audioChk.checked; renderModal(); };

      const closeBtn = backdrop.querySelector('#dvy-exp-close');
      if (closeBtn) closeBtn.onclick = closeModal;

      const startFn = async () => {
        if (mState.exporting) return;
        mState.exporting = true;
        mState.errorMsg = '';
        mState.result = null;
        if (mState.resultUrl) { URL.revokeObjectURL(mState.resultUrl); mState.resultUrl = null; }
        mState.abortCtrl = new AbortController();
        renderModal();
        try {
          const res = await exportMedia(mState.job, mState.cfg, (p) => {
            const stEl = document.getElementById('dvy-exp-status');
            const pctEl = document.getElementById('dvy-exp-pct');
            const fillEl = document.getElementById('dvy-exp-prog-fill');
            if (stEl) stEl.textContent = p.stage || '正在编码...';
            if (pctEl) pctEl.textContent = `${p.pct}%`;
            if (fillEl) fillEl.style.width = `${p.pct}%`;
          }, mState.abortCtrl.signal);
          mState.result = res;
          mState.resultUrl = URL.createObjectURL(res.blob);
        } catch (err) {
          mState.errorMsg = err?.message === 'ABORTED' ? '已取消导出' : (err?.message || '导出失败，请重试');
        } finally {
          mState.exporting = false;
          mState.abortCtrl = null;
          renderModal();
        }
      };

      const startBtn = backdrop.querySelector('#dvy-exp-start');
      if (startBtn) startBtn.onclick = startFn;
      const retryBtn = backdrop.querySelector('#dvy-exp-retry');
      if (retryBtn) retryBtn.onclick = startFn;
      const cancelBtn = backdrop.querySelector('#dvy-exp-cancel');
      if (cancelBtn) cancelBtn.onclick = () => { if (mState.abortCtrl) mState.abortCtrl.abort(); };
      const reconfigBtn = backdrop.querySelector('#dvy-exp-reconfig');
      if (reconfigBtn) reconfigBtn.onclick = () => { mState.result = null; mState.errorMsg = ''; renderModal(); };

      const saveBtn = backdrop.querySelector('#dvy-exp-save');
      if (saveBtn && mState.result) {
        saveBtn.onclick = () => {
          const a = document.createElement('a');
          a.href = mState.resultUrl;
          a.download = mState.result.filename;
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
        };
      }

      const shareBtn = backdrop.querySelector('#dvy-exp-share');
      if (shareBtn && mState.result) {
        shareBtn.onclick = async () => {
          try {
            const file = new File([mState.result.blob], mState.result.filename, { type: mState.result.blob.type });
            if (navigator.canShare && navigator.canShare({ files: [file] })) {
              await navigator.share({ title: mState.job.workName || 'DAVYLAB 动态视频', files: [file] });
            } else {
              saveBtn.click();
            }
          } catch (e) {
            if (e?.name !== 'AbortError') saveBtn.click();
          }
        };
      }

      // Draw live target-aspect preview frame when idle
      const prevCanvas = backdrop.querySelector('#dvy-exp-preview-canvas');
      if (prevCanvas && !result) {
        const previewScale = Math.min(360 / dims.width, 320 / dims.height, 1);
        prevCanvas.width = evenInt(dims.width * previewScale);
        prevCanvas.height = evenInt(dims.height * previewScale);
        renderComposedFrame(prevCanvas, mState.job, 0.45, 2, mState.cfg);
      }
    }

    renderModal();
  }

  global.DAVYLABMediaExporter = {
    version: '1.0.0',
    openExportModal,
    exportMedia,
    detectCapabilities,
    resolveDimensions,
    estimateFileSizeMB,
    formatOutputFilename
  };
})(window);
