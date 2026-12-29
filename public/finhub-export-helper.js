/**
 * FinHub Unified Mobile & Desktop Export Helper (window.FinHubExport)
 * Fixes mobile poster/video download failures across iOS Safari, Android Chrome,
 * WeChat (MicroMessenger), and in-app WebViews by:
 *   1. Replacing multi-MB `<a href="data:...">` with `canvas.toBlob()` + `ObjectURL`.
 *   2. Clamping oversized mobile canvases safely before encoding to avoid iOS OOM/blank PNGs.
 *   3. Opening a fresh-gesture Mobile Save Sheet on mobile / in-app browsers featuring:
 *      - Native long-pressable `<img>` (`-webkit-touch-callout: default`) for WeChat & WebViews
 *      - Fresh-tap Web Share API (`navigator.share({ files })`) for iOS "Save Image" / Android share
 *      - Fresh-tap mounted `<a download>` Blob download fallback
 */
(function (root) {
  'use strict';

  const MODAL_ID = 'fh-mobile-export-sheet';
  const STYLE_ID = 'fh-mobile-export-sheet-style';
  const MAX_MOBILE_PIXELS = 10500000; // ~10.5MP safe under iOS Safari's ~16.7MP canvas cap
  const URL_REVOKE_MS = 60000;

  let activeObjectUrls = [];
  let keydownHandler = null;

  function getUA() {
    return (typeof navigator !== 'undefined' && navigator.userAgent) ? String(navigator.userAgent) : '';
  }

  function isWeChatBrowser(uaOverride) {
    const ua = uaOverride != null ? String(uaOverride) : getUA();
    return /MicroMessenger/i.test(ua);
  }

  function isInAppBrowser(uaOverride) {
    const ua = uaOverride != null ? String(uaOverride) : getUA();
    return /MicroMessenger|QQ\/|Weibo|AlipayClient|DingTalk|ByteLocale|ToutiaoMicroApp|Aweme|xhs|; wv\)/i.test(ua);
  }

  function isIOS(uaOverride) {
    const ua = uaOverride != null ? String(uaOverride) : getUA();
    if (/iP(hone|od|ad)/i.test(ua)) return true;
    if (uaOverride == null && typeof navigator !== 'undefined' && navigator.platform === 'MacIntel' && (navigator.maxTouchPoints || 0) > 1) {
      return true;
    }
    return false;
  }

  function isAndroid(uaOverride) {
    const ua = uaOverride != null ? String(uaOverride) : getUA();
    return /Android/i.test(ua);
  }

  function isMobileEnv(opts) {
    if (opts && typeof opts.forceMobile === 'boolean') return opts.forceMobile;
    if (typeof root !== 'undefined' && typeof root.__FINHUB_FORCE_MOBILE_EXPORT__ === 'boolean') {
      return root.__FINHUB_FORCE_MOBILE_EXPORT__;
    }
    const uaOverride = opts && opts.userAgent != null ? String(opts.userAgent) : undefined;
    const ua = uaOverride != null ? uaOverride : getUA();
    return isIOS(uaOverride) || isAndroid(uaOverride) || isInAppBrowser(uaOverride) || /Mobile|Mobi|Tablet/i.test(ua);
  }

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  function notify(msg, opts) {
    if (!msg) return;
    if (opts && typeof opts.toast === 'function') {
      opts.toast(msg);
      return;
    }
    if (typeof root !== 'undefined') {
      if (typeof root.showToast === 'function') {
        root.showToast(msg);
        return;
      }
      if (root.__finhubBridge && typeof root.__finhubBridge.showToast === 'function') {
        root.__finhubBridge.showToast(msg);
      }
    }
  }

  function dataUrlToBlob(dataUrl, fallbackMime) {
    const str = String(dataUrl || '');
    const commaIdx = str.indexOf(',');
    if (commaIdx === -1) return new Blob([], { type: fallbackMime || 'image/png' });
    const header = str.slice(0, commaIdx);
    const body = str.slice(commaIdx + 1);
    const mimeMatch = header.match(/data:([^;]+)/i);
    const mime = (mimeMatch && mimeMatch[1]) || fallbackMime || 'image/png';
    const isBase64 = /;base64/i.test(header);
    if (!isBase64) {
      return new Blob([decodeURIComponent(body)], { type: mime });
    }
    const bin = typeof atob === 'function'
      ? atob(body)
      : Buffer.from(body, 'base64').toString('binary');
    const len = bin.length;
    const arr = new Uint8Array(len);
    for (let i = 0; i < len; i++) arr[i] = bin.charCodeAt(i);
    return new Blob([arr], { type: mime });
  }

  function blobToDataUrl(blob) {
    return new Promise((resolve, reject) => {
      if (typeof FileReader === 'undefined') {
        resolve('');
        return;
      }
      try {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
        reader.readAsDataURL(blob);
      } catch (err) {
        reject(err);
      }
    });
  }

  function downscaleCanvas(srcCanvas, scaleFactor) {
    const w = Math.max(2, Math.round((srcCanvas.width || 1) * scaleFactor));
    const h = Math.max(2, Math.round((srcCanvas.height || 1) * scaleFactor));
    const dst = document.createElement('canvas');
    dst.width = w;
    dst.height = h;
    const ctx = dst.getContext('2d');
    if (ctx) {
      ctx.imageSmoothingEnabled = true;
      if ('imageSmoothingQuality' in ctx) ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(srcCanvas, 0, 0, w, h);
    }
    return dst;
  }

  function encodeCanvasOnce(canvas, mime, quality) {
    return new Promise((resolve) => {
      if (typeof canvas.toBlob === 'function') {
        try {
          canvas.toBlob((blob) => {
            if (blob && blob.size > 0) {
              resolve(blob);
            } else {
              try {
                const du = canvas.toDataURL(mime, quality);
                const fallback = du && du.length > 32 ? dataUrlToBlob(du, mime) : null;
                resolve(fallback && fallback.size > 0 ? fallback : null);
              } catch (_) {
                resolve(null);
              }
            }
          }, mime, quality);
          return;
        } catch (_) {
          // Fall through to toDataURL fallback
        }
      }
      try {
        const du = canvas.toDataURL(mime, quality);
        const fallback = du && du.length > 32 ? dataUrlToBlob(du, mime) : null;
        resolve(fallback && fallback.size > 0 ? fallback : null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function canvasToBlob(canvas, mime, quality, opts) {
    const targetMime = mime || 'image/png';
    const targetQuality = quality != null ? quality : 0.95;
    if (!canvas) throw new Error('无效的画布对象');

    let workCanvas = canvas;
    const mobile = isMobileEnv(opts);
    const maxPixels = (opts && opts.maxPixels) || (mobile ? MAX_MOBILE_PIXELS : 0);
    const px = (workCanvas.width || 0) * (workCanvas.height || 0);
    if (maxPixels > 0 && px > maxPixels && typeof document !== 'undefined') {
      const ratio = Math.sqrt(maxPixels / px);
      workCanvas = downscaleCanvas(workCanvas, ratio);
    }

    let blob = await encodeCanvasOnce(workCanvas, targetMime, targetQuality);
    if ((!blob || blob.size === 0) && typeof document !== 'undefined') {
      // Recovery path for mobile memory pressure (e.g. iOS Safari)
      const smaller = downscaleCanvas(workCanvas, 0.72);
      workCanvas = smaller;
      blob = await encodeCanvasOnce(smaller, targetMime, targetQuality);
    }
    if (!blob || blob.size === 0) {
      throw new Error('海报编码失败，请稍后重试或切换较低分辨率');
    }
    return {
      blob,
      width: workCanvas.width || canvas.width || 0,
      height: workCanvas.height || canvas.height || 0,
      canvas: workCanvas
    };
  }

  function triggerBlobDownload(blob, filename) {
    if (typeof document === 'undefined' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      return false;
    }
    const safeName = String(filename || 'FinHub-Export.png');
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = safeName;
    a.rel = 'noopener';
    a.style.position = 'fixed';
    a.style.left = '-9999px';
    a.style.top = '-9999px';
    a.style.opacity = '0';
    document.body.appendChild(a);
    try {
      a.click();
    } finally {
      setTimeout(() => {
        if (a.parentNode) a.parentNode.removeChild(a);
      }, 150);
      setTimeout(() => {
        try { URL.revokeObjectURL(url); } catch (_) {}
      }, URL_REVOKE_MS);
    }
    return true;
  }

  function canShareFiles(files) {
    if (typeof navigator === 'undefined' || typeof navigator.share !== 'function') return false;
    if (typeof File === 'undefined' || !files || !files.length) return false;
    if (typeof navigator.canShare === 'function') {
      try {
        return Boolean(navigator.canShare({ files }));
      } catch (_) {
        return false;
      }
    }
    return false;
  }

  function ensureSheetStyles() {
    if (typeof document === 'undefined' || document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = `
      #${MODAL_ID} {
        position: fixed;
        inset: 0;
        z-index: 999999;
        background: rgba(11, 15, 25, 0.78);
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        display: flex;
        align-items: flex-end;
        justify-content: center;
        padding: 12px 10px calc(12px + env(safe-area-inset-bottom, 0px));
        box-sizing: border-box;
        font-family: -apple-system, BlinkMacSystemFont, "PingFang SC", "Helvetica Neue", "Noto Sans SC", sans-serif;
      }
      #${MODAL_ID} .fh-ms-card {
        width: 100%;
        max-width: 520px;
        max-height: 92vh;
        background: #FFFFFF;
        color: #111827;
        border-radius: 18px;
        box-shadow: 0 22px 60px rgba(0, 0, 0, 0.42);
        display: flex;
        flex-direction: column;
        overflow: hidden;
      }
      #${MODAL_ID} .fh-ms-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 14px 16px 12px;
        border-bottom: 1px solid #E5E7EB;
        flex-shrink: 0;
      }
      #${MODAL_ID} .fh-ms-title {
        font-size: 15px;
        font-weight: 700;
        color: #0F172A;
        line-height: 1.3;
      }
      #${MODAL_ID} .fh-ms-sub {
        font-size: 12px;
        color: #64748B;
        margin-top: 2px;
      }
      #${MODAL_ID} .fh-ms-close {
        width: 32px;
        height: 32px;
        border-radius: 999px;
        border: 1px solid #E2E8F0;
        background: #F8FAFC;
        color: #334155;
        font-size: 18px;
        line-height: 1;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        cursor: pointer;
        flex-shrink: 0;
      }
      #${MODAL_ID} .fh-ms-tip {
        margin: 10px 14px 0;
        padding: 10px 12px;
        border-radius: 10px;
        background: #EFF6FF;
        border: 1px solid #BFDBFE;
        color: #1E3A8A;
        font-size: 13px;
        font-weight: 600;
        line-height: 1.45;
        flex-shrink: 0;
      }
      #${MODAL_ID} .fh-ms-tip.is-wechat {
        background: #ECFDF5;
        border-color: #A7F3D0;
        color: #065F46;
      }
      #${MODAL_ID} .fh-ms-body {
        padding: 12px 14px;
        overflow-y: auto;
        -webkit-overflow-scrolling: touch;
        flex: 1 1 auto;
        display: flex;
        flex-direction: column;
        gap: 14px;
        align-items: center;
      }
      #${MODAL_ID} .fh-ms-item {
        width: 100%;
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 8px;
      }
      #${MODAL_ID} .fh-ms-item-label {
        width: 100%;
        display: flex;
        justify-content: space-between;
        align-items: center;
        font-size: 12px;
        color: #475569;
        font-weight: 600;
      }
      #${MODAL_ID} .fh-ms-img {
        display: block;
        width: auto;
        max-width: 100%;
        max-height: 56vh;
        border-radius: 10px;
        border: 1px solid #E2E8F0;
        box-shadow: 0 8px 24px rgba(15, 23, 42, 0.14);
        background: #F8FAFC;
        -webkit-touch-callout: default !important;
        -webkit-user-select: auto !important;
        user-select: auto !important;
        pointer-events: auto !important;
        touch-action: auto !important;
      }
      #${MODAL_ID} .fh-ms-video {
        display: block;
        width: 100%;
        max-height: 52vh;
        border-radius: 10px;
        background: #0B0F19;
      }
      #${MODAL_ID} .fh-ms-actions {
        padding: 12px 14px 14px;
        border-top: 1px solid #E5E7EB;
        background: #F8FAFC;
        display: flex;
        flex-direction: column;
        gap: 8px;
        flex-shrink: 0;
      }
      #${MODAL_ID} .fh-ms-btn {
        width: 100%;
        min-height: 44px;
        border-radius: 11px;
        border: 1px solid #CBD5E1;
        background: #FFFFFF;
        color: #0F172A;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 6px;
        padding: 10px 14px;
        box-sizing: border-box;
      }
      #${MODAL_ID} .fh-ms-btn.primary {
        background: #0F172A;
        border-color: #0F172A;
        color: #FFFFFF;
      }
      #${MODAL_ID} .fh-ms-btn-row {
        display: flex;
        gap: 8px;
        width: 100%;
      }
      #${MODAL_ID} .fh-ms-btn-row .fh-ms-btn {
        flex: 1 1 0;
      }
    `;
    document.head.appendChild(style);
  }

  function closeMobileSaveSheet() {
    if (typeof document === 'undefined') return;
    const existing = document.getElementById(MODAL_ID);
    if (existing && existing.parentNode) existing.parentNode.removeChild(existing);
    if (keydownHandler) {
      document.removeEventListener('keydown', keydownHandler);
      keydownHandler = null;
    }
    if (activeObjectUrls.length) {
      const toRevoke = activeObjectUrls.slice();
      activeObjectUrls = [];
      setTimeout(() => {
        toRevoke.forEach((u) => { try { URL.revokeObjectURL(u); } catch (_) {} });
      }, 1500);
    }
  }

  function openMobileSaveSheet(config) {
    if (typeof document === 'undefined') return null;
    closeMobileSaveSheet();
    ensureSheetStyles();

    const items = Array.isArray(config.items) ? config.items : [];
    const kind = config.kind || 'image'; // 'image' | 'video' | 'file'
    const inWeChat = isWeChatBrowser(config.userAgent);
    const inApp = isInAppBrowser(config.userAgent);
    const files = (typeof File !== 'undefined')
      ? items.map((it) => new File([it.blob], it.filename, { type: it.blob.type || (kind === 'video' ? 'video/mp4' : 'image/png') }))
      : [];
    const shareSupported = !inWeChat && canShareFiles(files);

    const overlay = document.createElement('div');
    overlay.id = MODAL_ID;
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    const card = document.createElement('div');
    card.className = 'fh-ms-card';

    // Header
    const head = document.createElement('div');
    head.className = 'fh-ms-head';
    const titleWrap = document.createElement('div');
    const titleEl = document.createElement('div');
    titleEl.className = 'fh-ms-title';
    titleEl.textContent = config.title || (
      kind === 'video'
        ? '动态视频已生成 · 保存到手机'
        : (items.length > 1 ? `高清套图已生成（共 ${items.length} 张）` : '高清海报已生成 · 保存到手机')
    );
    const subEl = document.createElement('div');
    subEl.className = 'fh-ms-sub';
    const first = items[0];
    const metaParts = [];
    if (first && first.width && first.height) metaParts.push(`${first.width}×${first.height} px`);
    const totalBytes = items.reduce((acc, it) => acc + (it.blob ? it.blob.size : 0), 0);
    if (totalBytes) metaParts.push(formatBytes(totalBytes));
    subEl.textContent = config.subtitle || metaParts.join(' · ') || (first ? first.filename : '');
    titleWrap.appendChild(titleEl);
    titleWrap.appendChild(subEl);

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'fh-ms-close';
    closeBtn.setAttribute('aria-label', '关闭');
    closeBtn.textContent = '×';
    closeBtn.addEventListener('click', closeMobileSaveSheet);

    head.appendChild(titleWrap);
    head.appendChild(closeBtn);
    card.appendChild(head);

    // Guidance tip banner
    const tip = document.createElement('div');
    tip.className = 'fh-ms-tip' + (inWeChat ? ' is-wechat' : '');
    if (kind === 'image') {
      if (inWeChat) {
        tip.textContent = '微信内直接长按下方图片 → 选择「保存图片」到相册或转发好友';
      } else if (shareSupported) {
        tip.textContent = '点击下方「存入相册 / 系统分享」，或直接长按图片保存到手机相册';
      } else {
        tip.textContent = '长按下方图片即可保存到手机相册，或点击下方「直接下载文件」';
      }
    } else if (kind === 'video') {
      tip.textContent = shareSupported
        ? '点击「存入相册 / 系统分享」可保存视频到相册，或点击「下载视频文件」'
        : (inWeChat
          ? '微信内置浏览器限制视频直下，请点右上角「···」选择「在默认浏览器打开」后下载'
          : '点击下方「下载视频文件」保存至手机下载目录');
    } else {
      tip.textContent = '点击下方按钮保存或分享文件';
    }
    card.appendChild(tip);

    // Preview body
    const body = document.createElement('div');
    body.className = 'fh-ms-body';

    items.forEach((it, idx) => {
      const itemWrap = document.createElement('div');
      itemWrap.className = 'fh-ms-item';
      if (items.length > 1 || it.label) {
        const lbl = document.createElement('div');
        lbl.className = 'fh-ms-item-label';
        const leftSpan = document.createElement('span');
        leftSpan.textContent = it.label || `第 ${idx + 1} / ${items.length} 张`;
        const rightSpan = document.createElement('span');
        rightSpan.textContent = [it.width && it.height ? `${it.width}×${it.height}` : '', formatBytes(it.blob ? it.blob.size : 0)].filter(Boolean).join(' · ');
        lbl.appendChild(leftSpan);
        lbl.appendChild(rightSpan);
        itemWrap.appendChild(lbl);
      }

      if (kind === 'image') {
        const img = document.createElement('img');
        img.className = 'fh-ms-img';
        img.alt = it.filename || 'FinHub Poster';
        // Prefer dataUrl on mobile <img> so WeChat iOS & Android WebViews always allow long-press "保存图片"
        if (it.dataUrl) {
          img.src = it.dataUrl;
        } else if (it.blob && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
          const objUrl = URL.createObjectURL(it.blob);
          activeObjectUrls.push(objUrl);
          img.src = objUrl;
        }
        itemWrap.appendChild(img);
      } else if (kind === 'video') {
        const video = document.createElement('video');
        video.className = 'fh-ms-video';
        video.controls = true;
        video.playsInline = true;
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.muted = true;
        video.loop = true;
        if (it.blob && typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function') {
          const objUrl = URL.createObjectURL(it.blob);
          activeObjectUrls.push(objUrl);
          video.src = objUrl;
        }
        itemWrap.appendChild(video);
      }

      body.appendChild(itemWrap);
    });
    card.appendChild(body);

    // Actions footer (fresh click gesture on every button!)
    const actions = document.createElement('div');
    actions.className = 'fh-ms-actions';

    if (shareSupported) {
      const shareBtn = document.createElement('button');
      shareBtn.type = 'button';
      shareBtn.className = 'fh-ms-btn primary';
      shareBtn.id = 'fh-ms-btn-share';
      shareBtn.textContent = kind === 'video'
        ? '📤 存入相册 / 系统分享视频'
        : (items.length > 1 ? `📤 存入相册 / 分享全部 ${items.length} 张` : '📤 存入相册 / 系统分享');
      shareBtn.addEventListener('click', async () => {
        try {
          await navigator.share({
            title: config.shareTitle || 'FinHub · DAVYLAB',
            files
          });
          notify('已调起系统分享 / 存相册面板', config);
        } catch (err) {
          if (err && err.name === 'AbortError') return;
          // Graceful fallback to direct Blob download if share throws
          if (items[0] && items[0].blob) {
            triggerBlobDownload(items[0].blob, items[0].filename);
            notify('已尝试直接下载；如未弹出，请长按上方图片保存', config);
          }
        }
      });
      actions.appendChild(shareBtn);
    }

    const row = document.createElement('div');
    row.className = 'fh-ms-btn-row';

    const dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.className = shareSupported ? 'fh-ms-btn' : 'fh-ms-btn primary';
    dlBtn.id = 'fh-ms-btn-download';
    dlBtn.textContent = inWeChat && kind === 'image'
      ? '⬇ 尝试直接下载（推荐长按图保存）'
      : (items.length > 1 ? `⬇ 依次下载全部 (${items.length})` : (kind === 'video' ? '⬇ 下载视频文件' : '⬇ 浏览器直接下载'));
    dlBtn.addEventListener('click', () => {
      if (inWeChat && kind === 'image') {
        notify('微信内请直接长按上方海报图片 → 选择「保存图片」', config);
      }
      items.forEach((it, idx) => {
        if (!it.blob) return;
        if (idx === 0) {
          triggerBlobDownload(it.blob, it.filename);
        } else {
          setTimeout(() => triggerBlobDownload(it.blob, it.filename), idx * 350);
        }
      });
      if (!inWeChat) {
        notify(
          kind === 'video'
            ? '已开始下载视频，若未弹出请检查浏览器下载列表'
            : (inApp ? '已触发下载；如内置浏览器拦截，请直接长按上方图片保存' : '已触发下载；也可直接长按上方图片存入相册'),
          config
        );
      }
    });
    row.appendChild(dlBtn);

    const dismissBtn = document.createElement('button');
    dismissBtn.type = 'button';
    dismissBtn.className = 'fh-ms-btn';
    dismissBtn.style.flex = '0 0 auto';
    dismissBtn.style.minWidth = '78px';
    dismissBtn.textContent = '关闭';
    dismissBtn.addEventListener('click', closeMobileSaveSheet);
    row.appendChild(dismissBtn);

    actions.appendChild(row);
    card.appendChild(actions);
    overlay.appendChild(card);

    overlay.addEventListener('click', (ev) => {
      if (ev.target === overlay) closeMobileSaveSheet();
    });
    keydownHandler = (ev) => {
      if (ev.key === 'Escape') closeMobileSaveSheet();
    };
    document.addEventListener('keydown', keydownHandler);
    document.body.appendChild(overlay);
    return overlay;
  }

  async function saveCanvasPng(canvas, filename, opts) {
    const options = opts || {};
    const safeName = String(filename || 'FinHub-Poster.png');
    const encoded = await canvasToBlob(canvas, options.mime || 'image/png', options.quality != null ? options.quality : 0.95, options);
    const mobile = isMobileEnv(options);

    if (mobile && !options.skipMobileSheet && typeof document !== 'undefined') {
      let dataUrl = '';
      try {
        dataUrl = await blobToDataUrl(encoded.blob);
      } catch (_) {
        try { dataUrl = encoded.canvas.toDataURL('image/png'); } catch (_e) {}
      }
      openMobileSaveSheet({
        kind: 'image',
        title: options.title,
        subtitle: options.subtitle,
        shareTitle: options.shareTitle || safeName.replace(/\.png$/i, ''),
        toast: options.toast,
        userAgent: options.userAgent,
        items: [{
          blob: encoded.blob,
          dataUrl,
          filename: safeName,
          width: encoded.width,
          height: encoded.height
        }]
      });
      if (options.mobileToast) notify(options.mobileToast, options);
      return {
        mode: 'mobile_sheet',
        filename: safeName,
        width: encoded.width,
        height: encoded.height,
        bytes: encoded.blob.size,
        blob: encoded.blob
      };
    }

    triggerBlobDownload(encoded.blob, safeName);
    if (options.successMessage) notify(options.successMessage, options);
    return {
      mode: 'desktop_download',
      filename: safeName,
      width: encoded.width,
      height: encoded.height,
      bytes: encoded.blob.size,
      blob: encoded.blob
    };
  }

  async function saveMultipleCanvasPngs(entries, opts) {
    const options = opts || {};
    const list = Array.isArray(entries) ? entries.filter((e) => e && e.canvas) : [];
    if (!list.length) return { mode: 'empty', count: 0 };

    const mobile = isMobileEnv(options);
    const encodedItems = [];
    for (let i = 0; i < list.length; i++) {
      const entry = list[i];
      const safeName = String(entry.filename || `FinHub-Poster-P${i + 1}.png`);
      const enc = await canvasToBlob(entry.canvas, options.mime || 'image/png', options.quality != null ? options.quality : 0.95, options);
      let dataUrl = '';
      if (mobile && !options.skipMobileSheet) {
        try { dataUrl = await blobToDataUrl(enc.blob); } catch (_) {}
      }
      encodedItems.push({
        blob: enc.blob,
        dataUrl,
        filename: safeName,
        label: entry.label || `第 ${i + 1} / ${list.length} 张`,
        width: enc.width,
        height: enc.height
      });
    }

    if (mobile && !options.skipMobileSheet && typeof document !== 'undefined') {
      openMobileSaveSheet({
        kind: 'image',
        title: options.title || `高清套图已生成（共 ${encodedItems.length} 张）`,
        shareTitle: options.shareTitle || 'FinHub 套图导出',
        toast: options.toast,
        userAgent: options.userAgent,
        items: encodedItems
      });
      return { mode: 'mobile_sheet', count: encodedItems.length, items: encodedItems };
    }

    encodedItems.forEach((it, idx) => {
      if (idx === 0) triggerBlobDownload(it.blob, it.filename);
      else setTimeout(() => triggerBlobDownload(it.blob, it.filename), idx * 280);
    });
    if (options.successMessage) notify(options.successMessage, options);
    return { mode: 'desktop_download', count: encodedItems.length, items: encodedItems };
  }

  async function saveBlob(blob, filename, opts) {
    const options = opts || {};
    if (!blob) throw new Error('无效的导出数据');
    const safeName = String(filename || 'FinHub-Export');
    const type = String(blob.type || options.mime || '');
    const kind = options.kind || (type.startsWith('video/') ? 'video' : (type.startsWith('image/') ? 'image' : 'file'));
    const mobile = isMobileEnv(options);

    if (mobile && !options.skipMobileSheet && (kind === 'image' || kind === 'video') && typeof document !== 'undefined') {
      let dataUrl = '';
      if (kind === 'image') {
        try { dataUrl = await blobToDataUrl(blob); } catch (_) {}
      }
      openMobileSaveSheet({
        kind,
        title: options.title,
        subtitle: options.subtitle,
        shareTitle: options.shareTitle || safeName,
        toast: options.toast,
        userAgent: options.userAgent,
        items: [{ blob, dataUrl, filename: safeName }]
      });
      return { mode: 'mobile_sheet', filename: safeName, bytes: blob.size, blob };
    }

    triggerBlobDownload(blob, safeName);
    if (options.successMessage) notify(options.successMessage, options);
    return { mode: 'desktop_download', filename: safeName, bytes: blob.size, blob };
  }

  const api = {
    isWeChatBrowser,
    isInAppBrowser,
    isIOS,
    isAndroid,
    isMobileEnv,
    canvasToBlob,
    dataUrlToBlob,
    blobToDataUrl,
    triggerBlobDownload,
    canShareFiles,
    openMobileSaveSheet,
    closeMobileSaveSheet,
    saveCanvasPng,
    saveMultipleCanvasPngs,
    saveBlob,
    MAX_MOBILE_PIXELS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FinHubExport = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
