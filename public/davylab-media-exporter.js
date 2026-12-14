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

      const wmCfg = global.FinHubBilling?.getWatermarkConfig?.();
      const footText = wmCfg
        ? (wmCfg.showWatermark ? (wmCfg.brandName || 'FinHub · DAVYLAB') : '')
        : 'DAVYLAB · FinHub';
      if (footText) {
        const footFs = Math.max(12, Math.round(W * 0.016));
        ctx.fillStyle = isDark ? 'rgba(230,181,102,0.85)' : 'rgba(182,67,54,0.85)';
        ctx.font = `700 ${footFs}px monospace`;
        ctx.fillText(footText, W / 2, H - Math.max(16, offY * 0.42));
      }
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

    // Respect FinHubBilling watermark & Brand Kit rules (Free always shows clean platform badge; Pro can customize or remove)
    const wmCfgCorner = global.FinHubBilling?.getWatermarkConfig?.();
    const shouldShowCornerWm = wmCfgCorner
      ? (wmCfgCorner.showWatermark && Boolean(wmCfgCorner.watermarkText))
      : (job.ensureBrandWatermark !== false);
    if (!hasMarginY && shouldShowCornerWm) {
      const wmFs = Math.max(11, Math.round(W * 0.015));
      ctx.fillStyle = 'rgba(0,0,0,0.34)';
      const tag = wmCfgCorner ? wmCfgCorner.watermarkText : 'DAVYLAB';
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
   * Generates a silent stereo AudioBuffer fallback when audio is enabled with BGM=none & no voiceover.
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
   * Procedural Copyright-Free Stereo BGM Synthesizer (Web Audio OfflineAudioContext)
   * Produces warm, musical, broadcast-ready stereo tracks matched to exact video duration.
   */
  async function synthesizeBgmBuffer(preset, durationSec, sampleRate = 44100) {
    if (!preset || preset === 'none' || typeof OfflineAudioContext === 'undefined') return null;
    const dur = Math.max(1, Number(durationSec) || 15);
    const length = Math.ceil(dur * sampleRate);
    const oac = new OfflineAudioContext(2, length, sampleRate);

    const master = oac.createGain();
    master.gain.setValueAtTime(0.001, 0);
    master.gain.linearRampToValueAtTime(2.6, Math.min(0.6, dur * 0.15));
    const fadeStart = Math.max(0.5, dur - 1.2);
    master.gain.setValueAtTime(2.6, fadeStart);
    master.gain.linearRampToValueAtTime(0.001, dur);
    master.connect(oac.destination);

    // Helper: warm tone with gentle envelope & stereo pan
    const playNote = (freq, start, len, vol, type = 'triangle', panVal = 0, lpFreq = 2400) => {
      if (start >= dur || freq <= 0) return;
      const osc = oac.createOscillator();
      const flt = oac.createBiquadFilter();
      const g = oac.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      flt.type = 'lowpass';
      flt.frequency.setValueAtTime(lpFreq, start);
      const end = Math.min(dur, start + len);
      const atk = Math.min(0.04, len * 0.2);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.linearRampToValueAtTime(vol, start + atk);
      g.gain.exponentialRampToValueAtTime(0.0008, Math.max(start + atk + 0.02, end));
      osc.connect(flt);
      flt.connect(g);
      if (typeof oac.createStereoPanner === 'function') {
        const pan = oac.createStereoPanner();
        pan.pan.setValueAtTime(panVal, start);
        g.connect(pan);
        pan.connect(master);
      } else {
        g.connect(master);
      }
      osc.start(start);
      osc.stop(end + 0.02);
    };

    // Soft filtered noise burst for subtle shaker/pulse
    const noiseBuf = oac.createBuffer(1, Math.floor(sampleRate * 0.06), sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sampleRate * 0.012));
    const playShaker = (start, vol) => {
      if (start >= dur) return;
      const src = oac.createBufferSource();
      src.buffer = noiseBuf;
      const hp = oac.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(5200, start);
      const g = oac.createGain();
      g.gain.setValueAtTime(vol, start);
      src.connect(hp); hp.connect(g); g.connect(master);
      src.start(start);
    };

    if (preset === 'oriental_chill') {
      // 84 BPM Pentatonic Guzheng/Harp Arpeggio + Warm Pad
      const beat = 60 / 84;
      const penta = [261.63, 293.66, 329.63, 392.00, 440.00, 523.25, 587.33, 659.25, 783.99];
      const padChords = [
        [130.81, 196.00, 261.63],
        [110.00, 164.81, 220.00],
        [174.61, 220.00, 261.63],
        [146.83, 196.00, 293.66]
      ];
      let bar = 0;
      for (let t = 0; t < dur; t += beat * 4) {
        const ch = padChords[bar % padChords.length];
        ch.forEach((f, idx) => playNote(f, t, beat * 4.1, 0.09, 'sine', (idx - 1) * 0.25, 900));
        // Plucked pentatonic melody
        const pattern = [0, 2, 3, 5, 4, 3, 2, 1];
        for (let s = 0; s < 8; s++) {
          const noteFreq = penta[(pattern[s] + (bar % 2)) % penta.length];
          playNote(noteFreq, t + s * (beat * 0.5), beat * 1.1, 0.14, 'triangle', ((s % 2) ? 0.28 : -0.28), 3200);
        }
        bar++;
      }
    } else if (preset === 'nocturne_tech') {
      // 92 BPM Atmospheric Minor-9th Synth Pad + Glassy Bell Arps + Sub Pulse
      const beat = 60 / 92;
      const chords = [
        [110.00, 164.81, 196.00, 246.94], // Am9
        [87.31,  130.81, 164.81, 220.00], // Fmaj7
        [146.83, 174.61, 220.00, 261.63], // Dm7
        [82.41,  123.47, 164.81, 196.00]  // Em7
      ];
      let bar = 0;
      for (let t = 0; t < dur; t += beat * 4) {
        const ch = chords[bar % chords.length];
        ch.forEach((f, idx) => playNote(f, t, beat * 4.2, 0.11, 'sine', (idx - 1.5) * 0.22, 1100));
        for (let b = 0; b < 4; b++) {
          playNote(ch[0] * 0.5, t + b * beat, beat * 0.75, 0.18, 'sine', 0, 260);
          playNote(ch[(b + 1) % ch.length] * 2, t + b * beat + beat * 0.5, beat * 0.9, 0.075, 'triangle', (b % 2 ? 0.35 : -0.35), 3600);
          playShaker(t + b * beat + beat * 0.5, 0.04);
        }
        bar++;
      }
    } else {
      // Default: 'finance_pulse' (100 BPM Warm Rhodes Chords + Crisp Pulse)
      const beat = 60 / 100;
      const chords = [
        [130.81, 164.81, 196.00, 246.94, 293.66], // Cmaj9
        [110.00, 164.81, 196.00, 246.94, 261.63], // Am9
        [174.61, 220.00, 261.63, 329.63, 392.00], // Fmaj7
        [196.00, 246.94, 293.66, 329.63, 392.00]  // G6
      ];
      let bar = 0;
      for (let t = 0; t < dur; t += beat * 4) {
        const ch = chords[bar % chords.length];
        // Warm electric piano stab on beat 1 & beat 2.5
        ch.forEach((f, idx) => {
          playNote(f, t, beat * 2.3, 0.085, 'triangle', (idx - 2) * 0.15, 1900);
          playNote(f, t + beat * 2.5, beat * 1.4, 0.065, 'sine', (idx - 2) * 0.15, 1600);
        });
        // Clean rhythmic bass + subtle pulse
        for (let b = 0; b < 4; b++) {
          playNote(ch[0] * 0.5, t + b * beat, beat * 0.55, 0.17, 'sine', 0, 320);
          playShaker(t + b * beat + beat * 0.5, 0.055);
        }
        bar++;
      }
    }

    return await oac.startRendering();
  }

  /**
   * Mixes BGM (synthesized or uploaded) + Voiceover (AI TTS / Mic / Uploaded) into one
   * broadcast-clean 44.1kHz stereo AudioBuffer with automatic vocal ducking & limiter.
   */
  async function buildMixedAudioBuffer(config, durationSec) {
    if (!config.includeAudio || config.format === 'gif') return null;
    const sampleRate = 44100;
    const dur = Math.max(1, Number(durationSec) || 15);
    const length = Math.ceil(dur * sampleRate);

    const bgmPreset = config.bgmPreset || 'finance_pulse';
    const hasCustomBgm = bgmPreset === 'custom' && config.customBgmBuffer;
    const hasVoice = !!config.voiceBuffer;
    if (bgmPreset === 'none' && !hasVoice) {
      return createSilentAudioBuffer(dur, sampleRate);
    }

    if (typeof OfflineAudioContext === 'undefined') {
      return createSilentAudioBuffer(dur, sampleRate);
    }

    let bgmBuf = null;
    if (hasCustomBgm) bgmBuf = config.customBgmBuffer;
    else if (bgmPreset !== 'none') bgmBuf = await synthesizeBgmBuffer(bgmPreset, dur, sampleRate);

    const oac = new OfflineAudioContext(2, length, sampleRate);
    const comp = oac.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-10, 0);
    comp.ratio.setValueAtTime(4, 0);
    comp.connect(oac.destination);

    const bgmVol = Math.max(0, Math.min(1, Number(config.bgmVolume ?? 0.48)));
    if (bgmBuf && bgmVol > 0.005) {
      const src = oac.createBufferSource();
      src.buffer = bgmBuf;
      src.loop = true;
      const g = oac.createGain();
      const baseG = bgmVol;
      // Automatic vocal ducking: lower BGM to 28% while voiceover speaks
      if (hasVoice) {
        const vStart = 0.35;
        const vEnd = Math.min(dur, vStart + config.voiceBuffer.duration);
        g.gain.setValueAtTime(baseG, 0);
        g.gain.linearRampToValueAtTime(baseG * 0.28, Math.min(dur, vStart + 0.25));
        g.gain.setValueAtTime(baseG * 0.28, Math.max(vStart + 0.26, vEnd - 0.1));
        if (vEnd + 0.4 < dur) g.gain.linearRampToValueAtTime(baseG, vEnd + 0.4);
      } else {
        g.gain.setValueAtTime(baseG, 0);
      }
      // Smooth ending fade-out
      const fStart = Math.max(0.4, dur - 1.2);
      g.gain.setValueAtTime(hasVoice ? baseG * 0.28 : baseG, fStart);
      g.gain.linearRampToValueAtTime(0.001, dur);
      src.connect(g);
      g.connect(comp);
      src.start(0);
      src.stop(dur);
    }

    if (hasVoice) {
      const vSrc = oac.createBufferSource();
      vSrc.buffer = config.voiceBuffer;
      const vg = oac.createGain();
      vg.gain.setValueAtTime(1.0, 0);
      vSrc.connect(vg);
      vg.connect(comp);
      vSrc.start(0.35);
    }

    return await oac.startRendering();
  }

  async function decodeAudioFileToBuffer(blobOrArrayBuffer) {
    const ab = blobOrArrayBuffer instanceof ArrayBuffer ? blobOrArrayBuffer : await blobOrArrayBuffer.arrayBuffer();
    const AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) throw new Error('当前浏览器不支持 Web Audio 解码');
    const ac = new AC();
    try {
      return await ac.decodeAudioData(ab.slice(0));
    } finally {
      try { await ac.close(); } catch (e) {}
    }
  }

  function audioBufferToWavBytes(abuf) {
    const numCh = Math.min(2, abuf.numberOfChannels || 2);
    const sr = abuf.sampleRate || 44100;
    const samples = abuf.length;
    const dataLen = samples * numCh * 2;
    const out = new ArrayBuffer(44 + dataLen);
    const dv = new DataView(out);
    const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(off + i, s.charCodeAt(i)); };
    writeStr(0, 'RIFF'); dv.setUint32(4, 36 + dataLen, true);
    writeStr(8, 'WAVE'); writeStr(12, 'fmt ');
    dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, numCh, true);
    dv.setUint32(24, sr, true); dv.setUint32(28, sr * numCh * 2, true);
    dv.setUint16(32, numCh * 2, true); dv.setUint16(34, 16, true);
    writeStr(36, 'data'); dv.setUint32(40, dataLen, true);
    const chs = Array.from({ length: numCh }, (_, c) => abuf.getChannelData(c));
    let pos = 44;
    for (let i = 0; i < samples; i++) {
      for (let c = 0; c < numCh; c++) {
        const v = Math.max(-1, Math.min(1, chs[c][i]));
        dv.setInt16(pos, v < 0 ? v * 0x8000 : v * 0x7FFF, true);
        pos += 2;
      }
    }
    return new Uint8Array(out);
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

    // Optional mixed BGM + Voiceover audio track (AAC for MP4, Opus for WebM)
    let audioSource = null;
    let mixedAudioBuf = null;
    if (config.includeAudio && typeof mb.AudioBufferSource === 'function') {
      try {
        if (onProgress) onProgress({ pct: 2, frame: 0, total: totalFrames, stage: '正在合成 BGM 与旁白多轨音频...' });
        mixedAudioBuf = await buildMixedAudioBuffer(config, durationSec);
        if (mixedAudioBuf) {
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
          const pct = Math.round(((i + 1) / totalFrames) * 88) + 2;
          if (onProgress) onProgress({ pct, frame: i + 1, total: totalFrames, stage: `正在硬件编码 ${isMp4 ? 'MP4 (H.264)' : 'WebM (VP9)'}...` });
          // Yield to browser paint loop so UI progress stays smooth
          await new Promise(r => setTimeout(r, 0));
        }
      }

      if (audioSource && mixedAudioBuf) {
        if (onProgress) onProgress({ pct: 93, frame: totalFrames, total: totalFrames, stage: '正在编码 BGM / 旁白立体声音轨...' });
        await audioSource.add(mixedAudioBuf);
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
    let hasWavFile = false;
    if (config.includeAudio) {
      try {
        const mixed = await buildMixedAudioBuffer(config, durationSec);
        if (mixed) {
          await ffmpeg.writeFile('audio.wav', audioBufferToWavBytes(mixed));
          hasWavFile = true;
        }
      } catch (e) {}
    }
    if (onProgress) onProgress({ pct: 65, frame: totalFrames, total: totalFrames, stage: 'FFmpeg.wasm 正在编码 H.264 + AAC + FastStart...' });
    const crf = config.quality === 'ultra' ? '18' : (config.quality === 'high' ? '22' : '26');
    const args = [
      '-framerate', String(fps),
      '-i', 'f_%05d.jpg',
      ...(hasWavFile ? ['-i', 'audio.wav', '-c:a', 'aac', '-b:a', '128k', '-shortest'] : []),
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
    if (hasWavFile) { try { await ffmpeg.deleteFile('audio.wav'); } catch (e) {} }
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

    // Enforce FinHubBilling entitlement when loaded in production web app
    const billing = global.FinHubBilling;
    if (billing) {
      const fmtUpper = String(config.format || 'mp4').toUpperCase();
      const resUpper = String(config.resolution || '1080P').toUpperCase();
      if (!billing.canExportFormat(fmtUpper)) {
        const err = new Error(`升级 FinHub Pro 后即可导出 ${fmtUpper} 动态内容`);
        err.code = 'PRO_REQUIRED';
        err.featureKey = fmtUpper === 'GIF' ? 'gifExport' : 'videoExport';
        throw err;
      }
      if (!billing.canExportQuality(resUpper)) {
        const err = new Error(`升级 FinHub Pro 后即可导出 ${resUpper} 超清画质`);
        err.code = 'PRO_REQUIRED';
        err.featureKey = 'hdExport';
        throw err;
      }
    }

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
      includeAudio: true,
      bgmPreset: job.defaultBgm || 'finance_pulse',
      bgmVolume: 0.48,
      customBgmBuffer: null,
      customBgmName: '',
      narrationText: job.defaultNarration || `欢迎收看 DAVYLAB 金融与视觉图鉴，本次作品：${job.workName || 'FinHub 精选动态数据'}。`,
      ttsVoice: 'zh-CN-XiaoxiaoNeural',
      voiceBuffer: null,
      voiceLabel: ''
    };

    const mState = {
      job, cfg, caps,
      exporting: false,
      abortCtrl: null,
      result: null,
      resultUrl: null,
      errorMsg: '',
      previewAudioCtx: null,
      previewPlaying: false,
      recordingVoice: false,
      voiceRecorder: null,
      ttsLoading: false,
      audioHint: ''
    };
    activeModalState = mState;

    const stopAudioPreview = () => {
      if (mState.previewAudioCtx) {
        try { mState.previewAudioCtx.close(); } catch (e) {}
        mState.previewAudioCtx = null;
      }
      mState.previewPlaying = false;
    };

    let unsubBilling = null;
    const cleanupModal = () => {
      if (typeof unsubBilling === 'function') {
        try { unsubBilling(); } catch (e) {}
        unsubBilling = null;
      }
      stopAudioPreview();
      closeModal();
    };

    const backdrop = document.createElement('div');
    backdrop.id = 'davylab-exporter-backdrop';
    backdrop.className = 'dvy-exp-backdrop';
    backdrop.onclick = (e) => { if (e.target === backdrop && !mState.exporting) cleanupModal(); };
    document.body.appendChild(backdrop);

    function renderModal() {
      const { cfg: c, caps: cp, exporting, result, errorMsg } = mState;
      const billing = global.FinHubBilling;
      const hasFormatAccess = !billing || billing.canExportFormat(c.format);
      const hasQualityAccess = !billing || billing.canExportQuality(c.resolution);
      const isExportLocked = Boolean(billing && (!hasFormatAccess || !hasQualityAccess));
      const proTagHtml = '<span class="fhb-pro-tag" style="font-size:9px;padding:1px 4px;margin-left:4px;">PRO</span>';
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
          ${billing && !billing.isPro() ? `
            <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:8px 16px;background:#F6EFE0;border-bottom:1px solid #D8C7A0;font-size:12px;color:#5C4312;flex-wrap:wrap;">
              <span>✨ 免费版支持自由预览参数与音频试听；升级 <strong>FinHub Pro</strong> 立即解锁 MP4 / WebM / GIF 与 1080P–4K 无水印导出。</span>
              <button type="button" class="dvy-exp-btn primary" id="dvy-exp-upgrade-banner" style="padding:4px 10px;font-size:11.5px;">升级 Pro 解锁导出</button>
            </div>
          ` : ''}
          <div class="dvy-exp-body">
            <div>
              <div class="dvy-exp-group">
                <div class="dvy-exp-label"><span>导出格式</span><span class="dvy-exp-mono" style="font-weight:500;color:#B64336;">${c.format === 'mp4' ? '微信 / 朋友圈 / 视频号 / 抖音通用' : (isGif ? '微信动图 / 动态海报' : '浏览器网页播放')}</span></div>
                <div class="dvy-exp-pills">
                  ${[
                    ['mp4', 'MP4 (推荐 · H.264)'],
                    ['webm', 'WebM (VP9/VP8)'],
                    ['gif', 'GIF (优化动图)']
                  ].map(([k, l]) => {
                    const locked = billing && !billing.canExportFormat(k);
                    return `<button class="dvy-exp-pill ${k === 'mp4' ? 'rec' : ''} ${c.format === k ? 'active' : ''}" data-k="format" data-v="${k}" ${exporting ? 'disabled' : ''}>${l}${locked ? proTagHtml : ''}</button>`;
                  }).join('')}
                </div>
              </div>

              <div class="dvy-exp-group">
                <div class="dvy-exp-label"><span>视频画质</span><span class="dvy-exp-mono">${dims.width} × ${dims.height} px</span></div>
                <div class="dvy-exp-pills">
                  ${['720P', '1080P', '2K', '4K'].map(k => {
                    const locked = billing && !billing.canExportQuality(k);
                    return `<button class="dvy-exp-pill ${c.resolution === k ? 'active' : ''}" data-k="resolution" data-v="${k}" ${exporting ? 'disabled' : ''}>${k}${locked ? proTagHtml : ''}</button>`;
                  }).join('')}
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
                <div class="dvy-exp-label"><span>导出质量</span>${!isGif ? `<label style="font-weight:500;cursor:pointer;display:inline-flex;align-items:center;gap:4px;"><input type="checkbox" id="dvy-exp-audio" ${c.includeAudio ? 'checked' : ''} ${exporting ? 'disabled' : ''}/> 启用音轨 (BGM / 旁白)</label>` : `<span>GIF 体积优化模式</span>`}</div>
                <div class="dvy-exp-pills">
                  ${[['standard','标准'],['high','高清 (推荐)'],['ultra','极致']].map(([k, l]) => `<button class="dvy-exp-pill ${c.quality === k ? 'active' : ''}" data-k="quality" data-v="${k}" ${exporting ? 'disabled' : ''}>${l}</button>`).join('')}
                </div>
              </div>

              ${!isGif && c.includeAudio ? `
                <div class="dvy-exp-group" style="background:#F7F4EC;border:1px solid #DFD8C8;border-radius:6px;padding:9px 10px;">
                  <div class="dvy-exp-label" style="margin-bottom:6px;">
                    <span>🎵 背景音乐 (BGM)</span>
                    <div style="display:flex;align-items:center;gap:6px;">
                      <label style="font-size:10.5px;font-weight:500;display:inline-flex;align-items:center;gap:4px;">音量
                        <input type="range" id="dvy-exp-bgm-vol" min="0" max="100" value="${Math.round((c.bgmVolume ?? 0.48) * 100)}" ${exporting ? 'disabled' : ''} style="width:66px;accent-color:#B64336;" />
                        <span class="dvy-exp-mono">${Math.round((c.bgmVolume ?? 0.48) * 100)}%</span>
                      </label>
                      <button class="dvy-exp-pill" id="dvy-exp-preview-audio" style="padding:2px 8px;font-size:11px;" ${exporting ? 'disabled' : ''}>${mState.previewPlaying ? '⏹ 停止试听' : '🔊 试听混音'}</button>
                    </div>
                  </div>
                  <div class="dvy-exp-pills" style="margin-bottom:7px;">
                    ${[
                      ['finance_pulse', '🎹 财经理性'],
                      ['oriental_chill', '🎋 东方治愈'],
                      ['nocturne_tech', '🌌 夜曲科技'],
                      ['custom', c.customBgmName ? `📁 ${c.customBgmName.slice(0, 10)}` : '📁 上传音乐'],
                      ['none', '🔇 无BGM']
                    ].map(([k, l]) => `<button class="dvy-exp-pill ${c.bgmPreset === k ? 'active' : ''}" data-bgm="${k}" ${exporting ? 'disabled' : ''}>${l}</button>`).join('')}
                    <input type="file" id="dvy-exp-bgm-file" accept="audio/*" style="display:none;" />
                  </div>

                  <div class="dvy-exp-label" style="margin-bottom:4px;border-top:1px dashed #DFD8C8;padding-top:6px;">
                    <span>🎙 旁白配音（自动压低 BGM 闪避混音）</span>
                    <span class="dvy-exp-mono" style="font-size:10.5px;color:${c.voiceBuffer ? '#2E6B5E' : '#6E655B'};">${c.voiceBuffer ? `已就绪 · ${c.voiceBuffer.duration.toFixed(1)}s (${c.voiceLabel})` : '未添加旁白'}</span>
                  </div>
                  <textarea id="dvy-exp-narr-txt" rows="2" ${exporting ? 'disabled' : ''} placeholder="输入口播旁白文案，点击下方「AI 合成」或「麦克风录音」..." style="width:100%;box-sizing:border-box;font-size:11.5px;padding:5px 7px;border:1px solid #D5CEC0;border-radius:4px;background:#FFF;color:#1A1918;resize:vertical;margin-bottom:6px;">${c.narrationText || ''}</textarea>
                  <div style="display:flex;flex-wrap:wrap;gap:5px;align-items:center;">
                    <select id="dvy-exp-tts-voice" ${exporting || mState.ttsLoading ? 'disabled' : ''} style="padding:4px 6px;font-size:11px;border:1px solid #C8C0B0;border-radius:4px;background:#FFF;">
                      <option value="zh-CN-XiaoxiaoNeural" ${c.ttsVoice === 'zh-CN-XiaoxiaoNeural' ? 'selected' : ''}>女声 · 晓晓</option>
                      <option value="zh-CN-YunxiNeural" ${c.ttsVoice === 'zh-CN-YunxiNeural' ? 'selected' : ''}>男声 · 云希</option>
                    </select>
                    <button class="dvy-exp-pill" id="dvy-exp-tts-gen" style="padding:4px 8px;font-size:11px;background:#24486E;color:#FFF;border-color:#24486E;" ${exporting || mState.ttsLoading ? 'disabled' : ''}>${mState.ttsLoading ? '⏳ 合成中...' : '🤖 AI 生成旁白'}</button>
                    <button class="dvy-exp-pill" id="dvy-exp-mic-rec" style="padding:4px 8px;font-size:11px;${mState.recordingVoice ? 'background:#B43B32;color:#FFF;border-color:#B43B32;' : ''}" ${exporting ? 'disabled' : ''}>${mState.recordingVoice ? '⏹ 停止录音' : '🎙 录旁白'}</button>
                    <button class="dvy-exp-pill" id="dvy-exp-voice-upload" style="padding:4px 8px;font-size:11px;" ${exporting ? 'disabled' : ''}>📁 导入配音</button>
                    <input type="file" id="dvy-exp-voice-file" accept="audio/*" style="display:none;" />
                    ${c.voiceBuffer ? `<button class="dvy-exp-pill" id="dvy-exp-voice-clear" style="padding:4px 7px;font-size:11px;color:#B43B32;" ${exporting ? 'disabled' : ''}>✕ 清除</button>` : ''}
                  </div>
                  ${mState.audioHint ? `<div style="font-size:10.5px;color:#B8862D;margin-top:4px;">${mState.audioHint}</div>` : ''}
                </div>
              ` : ''}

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
                    : `<video src="${mState.resultUrl}" controls playsinline loop autoplay></video>`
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
                  ${!result ? `<button class="dvy-exp-btn primary" id="dvy-exp-start">${isExportLocked ? `🔒 解锁 Pro 并导出 (${c.format.toUpperCase()} · ${c.resolution})` : `🚀 开始导出 (${c.format.toUpperCase()} · ${c.resolution})`}</button>` : `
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
      if (audioChk) audioChk.onchange = () => { stopAudioPreview(); mState.cfg.includeAudio = audioChk.checked; renderModal(); };

      // BGM preset & file upload bindings
      backdrop.querySelectorAll('[data-bgm]').forEach(btn => {
        btn.onclick = () => {
          stopAudioPreview();
          const b = btn.getAttribute('data-bgm');
          if (b === 'custom') {
            const inp = backdrop.querySelector('#dvy-exp-bgm-file');
            if (inp) inp.click();
          } else {
            mState.cfg.bgmPreset = b;
            mState.audioHint = '';
            renderModal();
          }
        };
      });
      const bgmFileInp = backdrop.querySelector('#dvy-exp-bgm-file');
      if (bgmFileInp) {
        bgmFileInp.onchange = async () => {
          const file = bgmFileInp.files?.[0];
          if (!file) return;
          try {
            mState.cfg.customBgmBuffer = await decodeAudioFileToBuffer(file);
            mState.cfg.customBgmName = file.name;
            mState.cfg.bgmPreset = 'custom';
            mState.audioHint = `✅ 已加载本地背景音乐：${file.name} (${mState.cfg.customBgmBuffer.duration.toFixed(1)}s)`;
          } catch (err) {
            mState.audioHint = `❌ 音频解码失败：${err.message}`;
          }
          renderModal();
        };
      }
      const bgmVolInp = backdrop.querySelector('#dvy-exp-bgm-vol');
      if (bgmVolInp) {
        bgmVolInp.onchange = () => { mState.cfg.bgmVolume = Number(bgmVolInp.value) / 100; renderModal(); };
      }
      const prevAudioBtn = backdrop.querySelector('#dvy-exp-preview-audio');
      if (prevAudioBtn) {
        prevAudioBtn.onclick = async () => {
          if (mState.previewPlaying) { stopAudioPreview(); renderModal(); return; }
          try {
            const AC = global.AudioContext || global.webkitAudioContext;
            const ac = new AC();
            const previewDur = Math.min(8, Math.max(4, Number(mState.cfg.durationSec) || 6));
            const buf = await buildMixedAudioBuffer(mState.cfg, previewDur);
            if (!buf) { ac.close(); return; }
            const src = ac.createBufferSource();
            src.buffer = buf;
            src.connect(ac.destination);
            src.onended = () => { stopAudioPreview(); renderModal(); };
            mState.previewAudioCtx = ac;
            mState.previewPlaying = true;
            renderModal();
            src.start(0);
          } catch (err) {
            mState.audioHint = `❌ 试听失败：${err.message}`;
            stopAudioPreview();
            renderModal();
          }
        };
      }

      // Narration script & Voiceover (AI TTS / Mic / Upload)
      const narrTxt = backdrop.querySelector('#dvy-exp-narr-txt');
      if (narrTxt) narrTxt.oninput = () => { mState.cfg.narrationText = narrTxt.value; };
      const ttsSel = backdrop.querySelector('#dvy-exp-tts-voice');
      if (ttsSel) ttsSel.onchange = () => { mState.cfg.ttsVoice = ttsSel.value; };

      const ttsBtn = backdrop.querySelector('#dvy-exp-tts-gen');
      if (ttsBtn) {
        ttsBtn.onclick = async () => {
          const text = (mState.cfg.narrationText || '').trim();
          if (!text) { mState.audioHint = '请先输入口播旁白文案'; renderModal(); return; }
          mState.ttsLoading = true;
          mState.audioHint = '正在调用 AI 语音引擎合成中文旁白...';
          renderModal();
          try {
            const res = await fetch('/api/tts', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ text: text.slice(0, 300), voice: mState.cfg.ttsVoice })
            });
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const ct = res.headers.get('content-type') || '';
            if (!ct.includes('audio')) {
              const errJson = await res.json().catch(() => ({}));
              throw new Error(errJson.error || '当前免费 TTS 节点繁忙，请改用「🎙 录旁白」或「📁 导入配音」');
            }
            const ab = await res.arrayBuffer();
            mState.cfg.voiceBuffer = await decodeAudioFileToBuffer(ab);
            mState.cfg.voiceLabel = mState.cfg.ttsVoice.includes('Yunxi') ? 'AI男声' : 'AI女声';
            mState.audioHint = `✅ AI 旁白合成成功 (${mState.cfg.voiceBuffer.duration.toFixed(1)}s)，导出时将自动压低 BGM 混音！`;
          } catch (err) {
            mState.audioHint = `⚠ ${err.message}`;
          } finally {
            mState.ttsLoading = false;
            renderModal();
          }
        };
      }

      const micBtn = backdrop.querySelector('#dvy-exp-mic-rec');
      if (micBtn) {
        micBtn.onclick = async () => {
          if (mState.recordingVoice && mState.voiceRecorder) {
            try { mState.voiceRecorder.stop(); } catch (e) {}
            return;
          }
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            const rec = new MediaRecorder(stream);
            const chunks = [];
            rec.ondataavailable = (e) => { if (e.data && e.data.size > 0) chunks.push(e.data); };
            rec.onstop = async () => {
              stream.getTracks().forEach(t => t.stop());
              mState.recordingVoice = false;
              mState.voiceRecorder = null;
              try {
                const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
                mState.cfg.voiceBuffer = await decodeAudioFileToBuffer(blob);
                mState.cfg.voiceLabel = '麦克风录音';
                mState.audioHint = `✅ 旁白录制完成 (${mState.cfg.voiceBuffer.duration.toFixed(1)}s)，点击「🔊 试听混音」即可预览！`;
              } catch (e) {
                mState.audioHint = '❌ 录音解码失败，请重试';
              }
              renderModal();
            };
            mState.voiceRecorder = rec;
            mState.recordingVoice = true;
            mState.audioHint = '🔴 正在录音... 请对着麦克风朗读上方文案，完成后点击「停止录音」';
            renderModal();
            rec.start();
          } catch (err) {
            mState.audioHint = '❌ 无法访问麦克风，请检查浏览器权限或改用「导入配音」';
            renderModal();
          }
        };
      }

      const vUpBtn = backdrop.querySelector('#dvy-exp-voice-upload');
      const vFileInp = backdrop.querySelector('#dvy-exp-voice-file');
      if (vUpBtn && vFileInp) {
        vUpBtn.onclick = () => vFileInp.click();
        vFileInp.onchange = async () => {
          const file = vFileInp.files?.[0];
          if (!file) return;
          try {
            mState.cfg.voiceBuffer = await decodeAudioFileToBuffer(file);
            mState.cfg.voiceLabel = file.name.slice(0, 12);
            mState.audioHint = `✅ 已导入配音：${file.name} (${mState.cfg.voiceBuffer.duration.toFixed(1)}s)`;
          } catch (err) {
            mState.audioHint = `❌ 配音解码失败：${err.message}`;
          }
          renderModal();
        };
      }
      const vClearBtn = backdrop.querySelector('#dvy-exp-voice-clear');
      if (vClearBtn) {
        vClearBtn.onclick = () => { mState.cfg.voiceBuffer = null; mState.cfg.voiceLabel = ''; mState.audioHint = ''; renderModal(); };
      }

      const closeBtn = backdrop.querySelector('#dvy-exp-close');
      if (closeBtn) closeBtn.onclick = cleanupModal;

      const upBannerBtn = backdrop.querySelector('#dvy-exp-upgrade-banner');
      if (upBannerBtn && global.FinHubBilling) {
        upBannerBtn.onclick = () => {
          global.FinHubBilling.requirePro('videoExport', 'MP4 / WebM / GIF 与 1080P–4K 无水印动态导出');
        };
      }

      const startFn = async () => {
        if (mState.exporting) return;
        const billing = global.FinHubBilling;
        if (billing) {
          const fmtUpper = String(mState.cfg.format || 'mp4').toUpperCase();
          const resUpper = String(mState.cfg.resolution || '1080P').toUpperCase();
          if (!billing.canExportFormat(fmtUpper)) {
            const featureKey = fmtUpper === 'GIF' ? 'gifExport' : 'videoExport';
            billing.requirePro(featureKey, `${fmtUpper} 动态媒体导出（${resUpper}）`);
            return;
          }
          if (!billing.canExportQuality(resUpper)) {
            billing.requirePro('hdExport', `${resUpper} 超清画质导出`);
            return;
          }
        }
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

    if (global.FinHubBilling && typeof global.FinHubBilling.onChange === 'function') {
      unsubBilling = global.FinHubBilling.onChange(() => {
        if (activeModalState === mState && !mState.exporting) {
          renderModal();
        }
      });
    }

    renderModal();
  }

  global.DAVYLABMediaExporter = {
    version: '1.1.0',
    openExportModal,
    exportMedia,
    detectCapabilities,
    resolveDimensions,
    estimateFileSizeMB,
    formatOutputFilename,
    synthesizeBgmBuffer,
    buildMixedAudioBuffer
  };
})(window);
