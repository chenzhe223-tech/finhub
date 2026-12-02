/**
 * DAVYLAB Universal GIF89a Web Worker Encoder
 * - Runs completely off the main thread to prevent UI jank
 * - Median-Cut 256-color palette quantization (sample-optimized for charts, text & illustrations)
 * - Light Floyd-Steinberg error diffusion dithering (controlled by quality preset)
 * - Standard GIF89a LZW compression with NETSCAPE2.0 infinite loop extension
 */

function quantizeMedianCut(rgbaSamples, maxColors = 256) {
  // Build color histogram quantized to 5-bit per channel (32768 buckets) for speed + fidelity
  const hist = new Uint32Array(32768);
  const totalPixels = rgbaSamples.length >>> 2;
  const step = Math.max(1, Math.floor(totalPixels / 65536));
  for (let p = 0; p < totalPixels; p += step) {
    const idx = p << 2;
    const r = rgbaSamples[idx] >> 3;
    const g = rgbaSamples[idx + 1] >> 3;
    const b = rgbaSamples[idx + 2] >> 3;
    hist[(r << 10) | (g << 5) | b]++;
  }

  const colors = [];
  for (let i = 0; i < 32768; i++) {
    const cnt = hist[i];
    if (cnt > 0) {
      colors.push({
        r: ((i >> 10) & 31) << 3 | 4,
        g: ((i >> 5) & 31) << 3 | 4,
        b: (i & 31) << 3 | 4,
        cnt
      });
    }
  }
  if (!colors.length) {
    const fallback = new Uint8Array(256 * 3);
    return fallback;
  }

  function makeBox(list) {
    let rMin = 255, rMax = 0, gMin = 255, gMax = 0, bMin = 255, bMax = 0, total = 0;
    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      if (c.r < rMin) rMin = c.r;
      if (c.r > rMax) rMax = c.r;
      if (c.g < gMin) gMin = c.g;
      if (c.g > gMax) gMax = c.g;
      if (c.b < bMin) bMin = c.b;
      if (c.b > bMax) bMax = c.b;
      total += c.cnt;
    }
    return { list, rMin, rMax, gMin, gMax, bMin, bMax, total };
  }

  const boxes = [makeBox(colors)];
  while (boxes.length < maxColors) {
    let bestIdx = -1, bestScore = -1;
    for (let i = 0; i < boxes.length; i++) {
      const bx = boxes[i];
      if (bx.list.length < 2) continue;
      const span = Math.max(bx.rMax - bx.rMin, bx.gMax - bx.gMin, bx.bMax - bx.bMin);
      const score = span * Math.sqrt(bx.total);
      if (score > bestScore) { bestScore = score; bestIdx = i; }
    }
    if (bestIdx < 0) break;
    const bx = boxes.splice(bestIdx, 1)[0];
    const rSpan = bx.rMax - bx.rMin, gSpan = bx.gMax - bx.gMin, bSpan = bx.bMax - bx.bMin;
    const ch = (rSpan >= gSpan && rSpan >= bSpan) ? 'r' : (gSpan >= bSpan ? 'g' : 'b');
    bx.list.sort((a, b) => a[ch] - b[ch]);
    const half = bx.total / 2;
    let acc = 0, split = 1;
    for (let i = 0; i < bx.list.length - 1; i++) {
      acc += bx.list[i].cnt;
      if (acc >= half) { split = i + 1; break; }
    }
    boxes.push(makeBox(bx.list.slice(0, split)));
    boxes.push(makeBox(bx.list.slice(split)));
  }

  const palette = new Uint8Array(256 * 3);
  for (let i = 0; i < boxes.length && i < 256; i++) {
    const list = boxes[i].list;
    let rSum = 0, gSum = 0, bSum = 0, wSum = 0;
    for (let j = 0; j < list.length; j++) {
      const c = list[j];
      rSum += c.r * c.cnt;
      gSum += c.g * c.cnt;
      bSum += c.b * c.cnt;
      wSum += c.cnt;
    }
    const base = i * 3;
    palette[base] = Math.min(255, Math.round(rSum / Math.max(1, wSum)));
    palette[base + 1] = Math.min(255, Math.round(gSum / Math.max(1, wSum)));
    palette[base + 2] = Math.min(255, Math.round(bSum / Math.max(1, wSum)));
  }
  return palette;
}

function buildLookupTable(palette) {
  // 5-bit RGB -> nearest palette index cache (32768 entries)
  const lut = new Uint8Array(32768);
  for (let r5 = 0; r5 < 32; r5++) {
    const r = (r5 << 3) | 4;
    for (let g5 = 0; g5 < 32; g5++) {
      const g = (g5 << 3) | 4;
      for (let b5 = 0; b5 < 32; b5++) {
        const b = (b5 << 3) | 4;
        let best = 0, bestD = 1e9;
        for (let i = 0; i < 256; i++) {
          const p = i * 3;
          const dr = r - palette[p];
          const dg = g - palette[p + 1];
          const db = b - palette[p + 2];
          // Perceptual luminance-weighted RGB distance
          const d = dr * dr * 2 + dg * dg * 4 + db * db * 3;
          if (d < bestD) { bestD = d; best = i; if (d === 0) break; }
        }
        lut[(r5 << 10) | (g5 << 5) | b5] = best;
      }
    }
  }
  return lut;
}

function mapFrameToIndices(rgba, width, height, palette, lut, ditherStrength = 0.5) {
  const n = width * height;
  const out = new Uint8Array(n);
  if (ditherStrength <= 0.01) {
    for (let i = 0; i < n; i++) {
      const p = i << 2;
      out[i] = lut[((rgba[p] >> 3) << 10) | ((rgba[p + 1] >> 3) << 5) | (rgba[p + 2] >> 3)];
    }
    return out;
  }
  // Light Floyd-Steinberg dithering with clamped error to preserve crisp chart text
  const errR = new Float32Array(width * 2);
  const errG = new Float32Array(width * 2);
  const errB = new Float32Array(width * 2);
  const k = ditherStrength;
  for (let y = 0; y < height; y++) {
    const curRow = (y & 1) * width;
    const nxtRow = ((y + 1) & 1) * width;
    errR.fill(0, nxtRow, nxtRow + width);
    errG.fill(0, nxtRow, nxtRow + width);
    errB.fill(0, nxtRow, nxtRow + width);
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const p = idx << 2;
      const r = Math.max(0, Math.min(255, rgba[p] + errR[curRow + x]));
      const g = Math.max(0, Math.min(255, rgba[p + 1] + errG[curRow + x]));
      const b = Math.max(0, Math.min(255, rgba[p + 2] + errB[curRow + x]));
      const ci = lut[((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3)];
      out[idx] = ci;
      const dr = (r - palette[ci * 3]) * k;
      const dg = (g - palette[ci * 3 + 1]) * k;
      const db = (b - palette[ci * 3 + 2]) * k;
      if (x + 1 < width) {
        errR[curRow + x + 1] += dr * 0.4375;
        errG[curRow + x + 1] += dg * 0.4375;
        errB[curRow + x + 1] += db * 0.4375;
      }
      if (y + 1 < height) {
        if (x > 0) {
          errR[nxtRow + x - 1] += dr * 0.1875;
          errG[nxtRow + x - 1] += dg * 0.1875;
          errB[nxtRow + x - 1] += db * 0.1875;
        }
        errR[nxtRow + x] += dr * 0.3125;
        errG[nxtRow + x] += dg * 0.3125;
        errB[nxtRow + x] += db * 0.3125;
        if (x + 1 < width) {
          errR[nxtRow + x + 1] += dr * 0.0625;
          errG[nxtRow + x + 1] += dg * 0.0625;
          errB[nxtRow + x + 1] += db * 0.0625;
        }
      }
    }
  }
  return out;
}

class ByteWriter {
  constructor(initialCap = 1024 * 1024) {
    this.buf = new Uint8Array(initialCap);
    this.pos = 0;
  }
  ensure(extra) {
    if (this.pos + extra <= this.buf.length) return;
    let cap = this.buf.length;
    while (cap < this.pos + extra) cap *= 2;
    const next = new Uint8Array(cap);
    next.set(this.buf.subarray(0, this.pos));
    this.buf = next;
  }
  writeByte(b) { this.ensure(1); this.buf[this.pos++] = b & 0xff; }
  writeU16(v) { this.ensure(2); this.buf[this.pos++] = v & 0xff; this.buf[this.pos++] = (v >> 8) & 0xff; }
  writeBytes(arr) { this.ensure(arr.length); this.buf.set(arr, this.pos); this.pos += arr.length; }
  writeStr(s) { this.ensure(s.length); for (let i = 0; i < s.length; i++) this.buf[this.pos++] = s.charCodeAt(i); }
  toUint8Array() { return this.buf.slice(0, this.pos); }
}

function lzwEncode(indices, minCodeSize, writer) {
  const clearCode = 1 << minCodeSize;
  const eoiCode = clearCode + 1;
  writer.writeByte(minCodeSize);

  const subBlock = new Uint8Array(256);
  let subLen = 0;
  let bitBuf = 0, bitCount = 0;

  const flushSub = () => {
    if (subLen > 0) {
      writer.writeByte(subLen);
      writer.writeBytes(subBlock.subarray(0, subLen));
      subLen = 0;
    }
  };
  const emitCode = (code, codeSize) => {
    bitBuf |= (code << bitCount);
    bitCount += codeSize;
    while (bitCount >= 8) {
      subBlock[subLen++] = bitBuf & 0xff;
      if (subLen === 255) flushSub();
      bitBuf >>= 8;
      bitCount -= 8;
    }
  };

  // Fast open-addressed hash table for LZW dictionary (size 8192)
  const TABLE_SIZE = 8192;
  const keys = new Int32Array(TABLE_SIZE);
  const vals = new Int16Array(TABLE_SIZE);
  const resetTable = () => { keys.fill(-1); };

  resetTable();
  let nextCode = eoiCode + 1;
  let codeSize = minCodeSize + 1;
  emitCode(clearCode, codeSize);

  let prefix = indices[0];
  for (let i = 1; i < indices.length; i++) {
    const k = indices[i];
    const key = (prefix << 8) | k;
    let slot = ((key * 2654435761) >>> 19) & (TABLE_SIZE - 1);
    let found = -1;
    while (keys[slot] !== -1) {
      if (keys[slot] === key) { found = vals[slot]; break; }
      slot = (slot + 1) & (TABLE_SIZE - 1);
    }
    if (found !== -1) {
      prefix = found;
    } else {
      emitCode(prefix, codeSize);
      if (nextCode < 4096) {
        keys[slot] = key;
        vals[slot] = nextCode++;
        if (nextCode > (1 << codeSize) && codeSize < 12) codeSize++;
      } else {
        emitCode(clearCode, codeSize);
        resetTable();
        nextCode = eoiCode + 1;
        codeSize = minCodeSize + 1;
      }
      prefix = k;
    }
  }
  emitCode(prefix, codeSize);
  emitCode(eoiCode, codeSize);
  if (bitCount > 0) {
    subBlock[subLen++] = bitBuf & 0xff;
  }
  flushSub();
  writer.writeByte(0); // Block terminator
}

let cancelled = false;
let state = null;

self.onmessage = (ev) => {
  const msg = ev.data || {};
  if (msg.type === 'cancel') {
    cancelled = true;
    state = null;
    return;
  }
  if (msg.type === 'init') {
    cancelled = false;
    state = {
      width: msg.width,
      height: msg.height,
      delayCs: Math.max(2, Math.round(100 / Math.max(1, msg.fps || 12))),
      dither: msg.quality === 'ultra' ? 0.65 : (msg.quality === 'high' ? 0.45 : 0.0),
      totalFrames: msg.totalFrames || 1,
      frames: []
    };
    return;
  }
  if (msg.type === 'frame' && state && !cancelled) {
    state.frames.push(new Uint8Array(msg.rgba));
    self.postMessage({ type: 'progress', phase: 'collect', pct: Math.round((state.frames.length / state.totalFrames) * 35), frame: state.frames.length, total: state.totalFrames });
    return;
  }
  if (msg.type === 'finish' && state && !cancelled) {
    try {
      const { width, height, delayCs, dither, frames } = state;
      if (!frames.length) throw new Error('No frames provided for GIF encoding');

      // Build unified optimized global 256-color palette sampled across beginning, middle, end frames
      const sampleIdxs = new Set([0, Math.floor(frames.length / 3), Math.floor((frames.length * 2) / 3), frames.length - 1]);
      const sampleArr = [];
      let totalBytes = 0;
      for (const idx of sampleIdxs) { sampleArr.push(frames[idx]); totalBytes += frames[idx].length; }
      const merged = new Uint8Array(totalBytes);
      let off = 0;
      for (const f of sampleArr) { merged.set(f, off); off += f.length; }

      const palette = quantizeMedianCut(merged, 256);
      const lut = buildLookupTable(palette);
      self.postMessage({ type: 'progress', phase: 'palette', pct: 45, frame: 0, total: frames.length });

      const w = new ByteWriter(Math.max(262144, width * height * Math.min(8, frames.length)));
      // GIF89a Header
      w.writeStr('GIF89a');
      w.writeU16(width);
      w.writeU16(height);
      w.writeByte(0xF7); // Global color table flag (1) + color res (7) + sort (0) + size (7 => 256 colors)
      w.writeByte(0);    // Background color index
      w.writeByte(0);    // Pixel aspect ratio
      w.writeBytes(palette);

      // NETSCAPE2.0 Infinite Loop Application Extension
      w.writeBytes([0x21, 0xFF, 0x0B]);
      w.writeStr('NETSCAPE2.0');
      w.writeBytes([0x03, 0x01, 0x00, 0x00, 0x00]); // loop forever (0x0000)

      for (let i = 0; i < frames.length; i++) {
        if (cancelled) return;
        const indices = mapFrameToIndices(frames[i], width, height, palette, lut, dither);
        // Graphic Control Extension
        w.writeBytes([0x21, 0xF9, 0x04, 0x04]); // disposal=1 (do not dispose), no transparency
        w.writeU16(delayCs);
        w.writeByte(0x00);
        w.writeByte(0x00);
        // Image Descriptor
        w.writeByte(0x2C);
        w.writeU16(0); w.writeU16(0);
        w.writeU16(width); w.writeU16(height);
        w.writeByte(0x00); // No local color table
        lzwEncode(indices, 8, w);

        const pct = 45 + Math.round(((i + 1) / frames.length) * 55);
        self.postMessage({ type: 'progress', phase: 'encode', pct, frame: i + 1, total: frames.length });
      }
      w.writeByte(0x3B); // GIF Trailer
      const out = w.toUint8Array();
      state = null;
      self.postMessage({ type: 'done', buffer: out.buffer }, [out.buffer]);
    } catch (err) {
      state = null;
      self.postMessage({ type: 'error', error: err.message || String(err) });
    }
  }
};
