/**
 * FinHub Billing, Entitlement & Brand Kit Client Module
 * Dual-track monetization:
 *   - CN Creator SaaS: WeChat Pay QR + License Key Activation + DAVYLAB 公众号/视频号
 *   - Global Visual Studio SaaS: Lemon Squeezy MoR Checkout + License Key Activation
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.FinHubBilling = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';

  const STORAGE_KEYS = {
    DEVICE_ID: 'finhub_billing_device_id_v1',
    SESSION: 'finhub_billing_session_v1',
    BRAND_KIT: 'finhub_brand_kit_v1'
  };

  const OFFLINE_GRACE_MS = 7 * 24 * 60 * 60 * 1000; // 7 days offline grace for valid verified sessions

  const DEFAULT_FEATURES_FREE = {
    hdExport: false,
    videoExport: false,
    gifExport: false,
    removeWatermark: false,
    brandKit: false,
    bundleZip: false,
    allTopics: false,
    maxExportQuality: '720P',
    freeTopicLimit: 2
  };

  const DEFAULT_FEATURES_PRO = {
    hdExport: true,
    videoExport: true,
    gifExport: true,
    removeWatermark: true,
    brandKit: true,
    bundleZip: true,
    allTopics: true,
    maxExportQuality: '4K',
    freeTopicLimit: 999
  };

  const DEFAULT_CONFIG = {
    brand: {
      cnChannelName: 'DAVYLAB 公众号 / 视频号',
      cnSupportWechat: 'DAVYLAB',
      wechatPayQrUrl: '/assets/wechat-pay-qr.png',
      mpQrUrl: '/assets/davylab-mp-qr.png',
      globalSupportEmail: 'support@davylab.io'
    },
    pricing: {
      cn: {
        currency: 'CNY',
        symbol: '¥',
        monthly: 29,
        yearly: 199,
        earlyYearly: 99,
        lifetime: 399
      },
      global: {
        currency: 'USD',
        symbol: '$',
        monthly: 19,
        yearly: 149,
        earlyYearly: 99,
        lifetime: 249,
        provider: 'Lemon Squeezy',
        checkoutUrls: {
          pro_monthly: '',
          pro_yearly: '',
          pro_early: '',
          pro_lifetime: ''
        },
        checkoutReady: false
      }
    }
  };

  const DEFAULT_BRAND_KIT = {
    enabled: false,
    brandName: '',
    tagline: '',
    footerNote: '',
    hidePlatformWatermark: false,
    qrDataUrl: ''
  };

  const FEATURE_LABELS = {
    hdExport: { zh: '1080P / 2K / 4K 超清画质导出', en: '1080P / 2K / 4K HD Export' },
    videoExport: { zh: 'MP4 / WebM 动态视频与环球漫游导出', en: 'MP4 / WebM Motion Video Export' },
    gifExport: { zh: '高清动图 GIF 导出', en: 'Animated GIF Export' },
    removeWatermark: { zh: '去除平台水印', en: 'Remove Platform Watermark' },
    brandKit: { zh: '专属品牌套件 Brand Kit（自定义署名/二维码）', en: 'Custom Brand Kit (Header, Footer & QR)' },
    bundleZip: { zh: '整套素材包 ZIP / 公众号专栏 / MD·HTML 打包导出', en: 'Batch ZIP / Column Bundle / MD & HTML Export' },
    allTopics: { zh: '解锁全部 12 大全球宏观/资产选题库', en: 'Unlock All 12 Global Macro & Asset Topics' }
  };

  const ERROR_MESSAGES = {
    INVALID_KEY_FORMAT: {
      zh: '激活码格式不正确，请核对后重新输入（如 FHPRO-XXXX-XXXX-XXXX）。',
      en: 'Invalid license key format. Please check and try again.'
    },
    KEY_NOT_FOUND: {
      zh: '未找到该激活码，请确认是否输入有误或联系 DAVYLAB 客服核对。',
      en: 'License key not found. Please double-check your key or contact support.'
    },
    KEY_REVOKED: {
      zh: '该激活码已被停用或退款吊销。',
      en: 'This license key has been revoked.'
    },
    KEY_EXPIRED: {
      zh: '该激活码已过期，欢迎续费获取新授权。',
      en: 'This license key has expired. Please renew to continue Pro access.'
    },
    DEVICE_LIMIT_REACHED: {
      zh: '该激活码已达到最大绑定设备数，请先在旧设备上解绑，或联系客服重置。',
      en: 'Maximum device limit reached. Deactivate an old device first or contact support.'
    },
    KV_UNAVAILABLE: {
      zh: '授权服务暂不可用（KV 存储未绑定），请稍后重试。',
      en: 'License service temporarily unavailable. Please try again shortly.'
    },
    INVALID_ADMIN_PASSWORD: {
      zh: '管理员密码不正确，请核对后重试。',
      en: 'Invalid admin password. Please check and try again.'
    },
    ADMIN_NOT_CONFIGURED: {
      zh: '服务端尚未配置管理员密码（ADMIN_PASSCODE 或 ADMIN_API_SECRET）。',
      en: 'Admin password is not configured on the server.'
    },
    RATE_LIMITED: {
      zh: '密码错误次数过多，已暂时锁定，请 15 分钟后再试。',
      en: 'Too many failed attempts. Please try again in 15 minutes.'
    }
  };

  const state = {
    initialized: false,
    apiBase: '',
    langGetter: null,
    deviceId: '',
    token: '',
    entitlement: createFreeEntitlement(),
    verifiedAt: 0,
    config: clone(DEFAULT_CONFIG),
    brandKit: clone(DEFAULT_BRAND_KIT),
    listeners: new Set(),
    badgeContainers: new Set(),
    modal: {
      open: false,
      tab: 'pricing', // 'pricing' | 'license' | 'brand'
      region: 'cn',   // 'cn' | 'global'
      selectedPlan: 'pro_early',
      contextFeature: '',
      contextLabel: '',
      busy: false,
      message: '',
      messageType: '', // 'error' | 'success'
      adminOpen: false,
      adminMessage: '',
      adminMessageType: ''
    }
  };

  let backdropEl = null;
  let toastEl = null;
  let toastTimer = null;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function hasDOM() {
    return typeof document !== 'undefined' && typeof window !== 'undefined';
  }

  function safeStorageGet(key) {
    try {
      if (typeof localStorage === 'undefined') return null;
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function safeStorageSet(key, val) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.setItem(key, val);
    } catch {
      // Ignore quota or privacy mode errors
    }
  }

  function safeStorageRemove(key) {
    try {
      if (typeof localStorage === 'undefined') return;
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  }

  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function createFreeEntitlement() {
    return {
      active: false,
      tier: 'free',
      plan: 'free',
      planLabelZh: '免费版',
      planLabelEn: 'Free',
      status: 'none',
      source: null,
      maskedKey: null,
      activatedAt: null,
      expiresAt: null,
      isLifetime: false,
      devicesUsed: 0,
      maxDevices: 3,
      features: clone(DEFAULT_FEATURES_FREE)
    };
  }

  function getOrCreateDeviceId() {
    if (state.deviceId) return state.deviceId;
    let id = safeStorageGet(STORAGE_KEYS.DEVICE_ID);
    if (!id || id.length < 8) {
      let rand = '';
      if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
        const bytes = new Uint8Array(12);
        crypto.getRandomValues(bytes);
        rand = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
      } else {
        rand = Math.random().toString(36).slice(2) + Date.now().toString(36);
      }
      id = 'fhdev_' + rand.slice(0, 24);
      safeStorageSet(STORAGE_KEYS.DEVICE_ID, id);
    }
    state.deviceId = id;
    return id;
  }

  function detectDeviceLabel() {
    if (typeof navigator === 'undefined') return 'Web Browser';
    const ua = navigator.userAgent || '';
    const os = /Windows/i.test(ua) ? 'Windows'
      : /Mac OS X|Macintosh/i.test(ua) ? 'macOS'
      : /iPhone|iPad|iOS/i.test(ua) ? 'iOS'
      : /Android/i.test(ua) ? 'Android'
      : /Linux/i.test(ua) ? 'Linux' : 'Web';
    const browser = /Edg\//i.test(ua) ? 'Edge'
      : /Chrome\//i.test(ua) ? 'Chrome'
      : /Safari\//i.test(ua) && !/Chrome\//i.test(ua) ? 'Safari'
      : /Firefox\//i.test(ua) ? 'Firefox' : 'Browser';
    return `${os} · ${browser}`;
  }

  function getLang() {
    try {
      if (typeof state.langGetter === 'function') {
        const v = state.langGetter();
        if (v === 'en' || v === 'zh') return v;
      }
      if (typeof window !== 'undefined' && window.state && (window.state.lang === 'en' || window.state.lang === 'zh')) {
        return window.state.lang;
      }
      if (typeof location !== 'undefined') {
        const p = new URLSearchParams(location.search).get('lang');
        if (p === 'en' || p === 'zh') return p;
      }
      if (typeof document !== 'undefined' && document.documentElement.lang) {
        if (document.documentElement.lang.toLowerCase().startsWith('en')) return 'en';
      }
    } catch {
      // Fallback
    }
    return 'zh';
  }

  function setLangGetter(fn) {
    state.langGetter = typeof fn === 'function' ? fn : null;
  }

  function loadSessionFromStorage() {
    const raw = safeStorageGet(STORAGE_KEYS.SESSION);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed.token === 'string' && parsed.token) {
        state.token = parsed.token;
        state.verifiedAt = Number(parsed.verifiedAt) || 0;
        if (parsed.entitlement && parsed.entitlement.active) {
          const exp = parsed.entitlement.expiresAt;
          const stillValid = !exp || Date.now() <= Number(exp);
          const withinGrace = !state.verifiedAt || (Date.now() - state.verifiedAt) <= OFFLINE_GRACE_MS;
          if (stillValid && withinGrace) {
            state.entitlement = normalizeEntitlement(parsed.entitlement);
          } else {
            state.entitlement = createFreeEntitlement();
          }
        }
      }
    } catch {
      // Ignore corrupt storage
    }
  }

  function persistSession() {
    if (!state.token) {
      safeStorageRemove(STORAGE_KEYS.SESSION);
      return;
    }
    safeStorageSet(STORAGE_KEYS.SESSION, JSON.stringify({
      token: state.token,
      entitlement: state.entitlement,
      verifiedAt: state.verifiedAt
    }));
  }

  function loadBrandKitFromStorage() {
    const raw = safeStorageGet(STORAGE_KEYS.BRAND_KIT);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw);
      if (parsed && typeof parsed === 'object') {
        state.brandKit = {
          ...clone(DEFAULT_BRAND_KIT),
          enabled: Boolean(parsed.enabled),
          brandName: String(parsed.brandName || '').slice(0, 60),
          tagline: String(parsed.tagline || '').slice(0, 120),
          footerNote: String(parsed.footerNote || '').slice(0, 180),
          hidePlatformWatermark: Boolean(parsed.hidePlatformWatermark),
          qrDataUrl: typeof parsed.qrDataUrl === 'string' && parsed.qrDataUrl.startsWith('data:image/')
            ? parsed.qrDataUrl
            : ''
        };
      }
    } catch {
      // Ignore
    }
  }

  function normalizeEntitlement(ent) {
    if (!ent || !ent.active) return createFreeEntitlement();
    const isProTier = ent.tier === 'pro' || ent.tier === 'studio';
    const baseFeatures = isProTier ? DEFAULT_FEATURES_PRO : DEFAULT_FEATURES_FREE;
    return {
      ...createFreeEntitlement(),
      ...ent,
      active: Boolean(ent.active),
      tier: ent.tier || (ent.active ? 'pro' : 'free'),
      features: {
        ...baseFeatures,
        ...(ent.features || {})
      }
    };
  }

  function notifyListeners(reason = 'state') {
    refreshRegisteredBadges();
    const snapshot = {
      reason,
      isPro: isPro(),
      tier: getTier(),
      entitlement: getEntitlement(),
      brandKit: getBrandKit()
    };
    state.listeners.forEach(fn => {
      try { fn(snapshot); } catch (e) { console.error('[FinHubBilling] listener error:', e); }
    });
    if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
      try {
        window.dispatchEvent(new CustomEvent('finhub:billing-change', { detail: snapshot }));
      } catch {
        // Ignore
      }
    }
  }

  function onChange(fn) {
    if (typeof fn !== 'function') return function () {};
    state.listeners.add(fn);
    return function () { state.listeners.delete(fn); };
  }

  function isPro() {
    const ent = state.entitlement;
    if (!ent || !ent.active) return false;
    if (ent.expiresAt && Date.now() > Number(ent.expiresAt)) return false;
    return ent.tier === 'pro' || ent.tier === 'studio';
  }

  function isAdmin() {
    return Boolean(isPro() && state.entitlement.isAdmin);
  }

  function getTier() {
    return isPro() ? (state.entitlement.tier || 'pro') : 'free';
  }

  function getEntitlement() {
    return clone(isPro() ? state.entitlement : createFreeEntitlement());
  }

  function hasFeature(featureKey) {
    if (!featureKey) return true;
    const ent = isPro() ? state.entitlement : createFreeEntitlement();
    return Boolean(ent.features && ent.features[featureKey]);
  }

  function canExportQuality(quality) {
    const q = String(quality || '720P').toUpperCase();
    if (q === '720P') return true;
    return hasFeature('hdExport');
  }

  function canExportFormat(format) {
    const f = String(format || 'PNG').toUpperCase();
    if (f === 'PNG' || f === 'JPG' || f === 'JPEG' || f === 'WEBP') return true;
    if (f === 'GIF') return hasFeature('gifExport');
    if (f === 'MP4' || f === 'WEBM' || f === 'VIDEO') return hasFeature('videoExport');
    if (f === 'ZIP' || f === 'MD' || f === 'HTML' || f === 'BUNDLE') return hasFeature('bundleZip');
    return isPro();
  }

  function getFreeTopicLimit() {
    const ent = isPro() ? state.entitlement : createFreeEntitlement();
    return Number(ent.features?.freeTopicLimit) || (isPro() ? 999 : 2);
  }

  function requirePro(featureKey, contextLabel) {
    if (!featureKey ? isPro() : hasFeature(featureKey)) {
      return true;
    }
    const lang = getLang();
    const fallbackLabel = FEATURE_LABELS[featureKey]
      ? FEATURE_LABELS[featureKey][lang === 'en' ? 'en' : 'zh']
      : (lang === 'en' ? 'FinHub Pro Creator Feature' : 'FinHub Pro 专业版权益');
    openPricingModal({
      tab: 'pricing',
      featureKey: featureKey || '',
      contextLabel: contextLabel || fallbackLabel
    });
    return false;
  }

  function getBrandKit() {
    return clone(state.brandKit);
  }

  function saveBrandKit(patch) {
    if (!isPro()) {
      return { ok: false, error: 'PRO_REQUIRED' };
    }
    state.brandKit = {
      ...state.brandKit,
      ...(patch || {}),
      brandName: String((patch && patch.brandName !== undefined ? patch.brandName : state.brandKit.brandName) || '').trim().slice(0, 60),
      tagline: String((patch && patch.tagline !== undefined ? patch.tagline : state.brandKit.tagline) || '').trim().slice(0, 120),
      footerNote: String((patch && patch.footerNote !== undefined ? patch.footerNote : state.brandKit.footerNote) || '').trim().slice(0, 180)
    };
    safeStorageSet(STORAGE_KEYS.BRAND_KIT, JSON.stringify(state.brandKit));
    notifyListeners('brandKit');
    return { ok: true, brandKit: getBrandKit() };
  }

  function resetBrandKit() {
    state.brandKit = clone(DEFAULT_BRAND_KIT);
    safeStorageRemove(STORAGE_KEYS.BRAND_KIT);
    notifyListeners('brandKit');
    return getBrandKit();
  }

  function getWatermarkConfig(langOverride) {
    const lang = langOverride === 'en' || langOverride === 'zh' ? langOverride : getLang();
    const isEn = lang === 'en';
    const defaultBrand = isEn ? 'FinHub · DAVYLAB' : 'FinHub · DAVYLAB';
    const defaultFooter = isEn
      ? 'Made with FinHub · DAVYLAB Visual Studio — Data for visualization only, not financial advice.'
      : '由 FinHub · DAVYLAB 制作 · 关注「DAVYLAB」公众号/视频号获取同款工具（仅供数据展示，不构成投资建议）';
    const defaultBadgeText = isEn
      ? 'FinHub · DAVYLAB'
      : 'FinHub · DAVYLAB 公众号/视频号';

    if (!isPro()) {
      return {
        isPro: false,
        isCustom: false,
        showWatermark: true,
        lockWatermarkToggle: true,
        brandName: defaultBrand,
        tagline: isEn ? 'Global Financial Visual Studio' : '全球金融财经视觉中枢',
        watermarkText: defaultBadgeText,
        footerNote: defaultFooter,
        qrDataUrl: ''
      };
    }

    const bk = state.brandKit;
    const useCustom = Boolean(bk.enabled);
    const hidePlatform = Boolean(bk.hidePlatformWatermark);
    const customBrand = useCustom && bk.brandName ? bk.brandName : '';
    const customFooter = useCustom && bk.footerNote ? bk.footerNote : '';

    return {
      isPro: true,
      isCustom: useCustom,
      showWatermark: hidePlatform ? Boolean(customBrand) : true,
      lockWatermarkToggle: false,
      brandName: customBrand || (hidePlatform ? '' : defaultBrand),
      tagline: useCustom && bk.tagline ? bk.tagline : '',
      watermarkText: customBrand || (hidePlatform ? '' : defaultBadgeText),
      footerNote: customFooter || (hidePlatform ? (isEn ? 'Data for reference only, not financial advice.' : '数据仅供参考，不构成投资建议') : defaultFooter),
      qrDataUrl: useCustom && bk.qrDataUrl ? bk.qrDataUrl : ''
    };
  }

  async function fetchConfig() {
    if (typeof fetch !== 'function') return state.config;
    try {
      const res = await fetch(`${state.apiBase}/api/billing/config`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' }
      });
      if (!res.ok) return state.config;
      const data = await res.json();
      if (data && data.ok) {
        state.config = {
          brand: { ...DEFAULT_CONFIG.brand, ...(data.brand || {}) },
          pricing: {
            cn: { ...DEFAULT_CONFIG.pricing.cn, ...(data.pricing?.cn || {}) },
            global: {
              ...DEFAULT_CONFIG.pricing.global,
              ...(data.pricing?.global || {}),
              checkoutUrls: {
                ...DEFAULT_CONFIG.pricing.global.checkoutUrls,
                ...(data.pricing?.global?.checkoutUrls || {})
              }
            }
          }
        };
        if (state.modal.open) renderModalContent();
      }
    } catch {
      // Keep default config
    }
    return state.config;
  }

  async function verifySession(force = false) {
    if (!state.token || typeof fetch !== 'function') {
      return getEntitlement();
    }
    if (!force && state.verifiedAt && (Date.now() - state.verifiedAt) < 60 * 1000) {
      return getEntitlement();
    }
    const deviceId = getOrCreateDeviceId();
    try {
      const qs = new URLSearchParams({ deviceId }).toString();
      const res = await fetch(`${state.apiBase}/api/license/verify?${qs}`, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'Authorization': `Bearer ${state.token}`
        }
      });
      if (!res.ok) {
        return getEntitlement();
      }
      const data = await res.json();
      if (data && data.ok) {
        if (data.active && data.entitlement) {
          state.entitlement = normalizeEntitlement(data.entitlement);
          state.verifiedAt = Date.now();
          persistSession();
        } else {
          state.entitlement = createFreeEntitlement();
          if (
            data.code === 'INVALID_TOKEN' ||
            data.code === 'KEY_NOT_FOUND' ||
            data.code === 'DEVICE_DEACTIVATED' ||
            data.code === 'REVOKED' ||
            data.code === 'EXPIRED' ||
            data.code === 'ADMIN_PASSWORD_ROTATED' ||
            data.code === 'ADMIN_NOT_CONFIGURED'
          ) {
            state.token = '';
            state.verifiedAt = 0;
          }
          persistSession();
        }
        notifyListeners('verify');
        if (state.modal.open) renderModalContent();
      }
    } catch {
      // Network error: retain cached entitlement within grace window
    }
    return getEntitlement();
  }

  async function activateKey(rawKey) {
    const key = String(rawKey || '').trim().toUpperCase().replace(/\s+/g, '');
    const lang = getLang();
    if (!key || key.length < 8) {
      return {
        ok: false,
        code: 'INVALID_KEY_FORMAT',
        message: ERROR_MESSAGES.INVALID_KEY_FORMAT[lang === 'en' ? 'en' : 'zh']
      };
    }
    const deviceId = getOrCreateDeviceId();
    const deviceLabel = detectDeviceLabel();
    try {
      const res = await fetch(`${state.apiBase}/api/license/activate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ key, deviceId, deviceLabel })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        const code = data.code || 'ACTIVATE_FAILED';
        const msg = (ERROR_MESSAGES[code] && ERROR_MESSAGES[code][lang === 'en' ? 'en' : 'zh'])
          || data.error
          || (lang === 'en' ? 'Activation failed. Please try again.' : '激活失败，请稍后重试。');
        return { ok: false, code, message: msg, data };
      }
      state.token = data.token || '';
      state.entitlement = normalizeEntitlement(data.entitlement);
      state.verifiedAt = Date.now();
      persistSession();
      notifyListeners('activate');
      return {
        ok: true,
        entitlement: getEntitlement(),
        message: lang === 'en'
          ? 'Pro license activated! All studio features are now unlocked.'
          : '激活成功！已解锁全部 FinHub Pro 创作与高清导出权益。'
      };
    } catch (err) {
      return {
        ok: false,
        code: 'NETWORK_ERROR',
        message: lang === 'en'
          ? `Network error: ${err?.message || 'unable to reach server'}`
          : `网络异常，无法连接授权服务器（${err?.message || '请稍后重试'}）`
      };
    }
  }

  async function unlockAdmin(rawPassword) {
    const password = String(rawPassword || '').trim();
    const lang = getLang();
    if (!password) {
      return {
        ok: false,
        code: 'INVALID_ADMIN_PASSWORD',
        message: lang === 'en' ? 'Please enter the admin password.' : '请输入管理员密码。'
      };
    }
    const deviceId = getOrCreateDeviceId();
    try {
      const res = await fetch(`${state.apiBase}/api/admin/unlock`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ password, deviceId })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        const code = data.code || 'INVALID_ADMIN_PASSWORD';
        const msg = (ERROR_MESSAGES[code] && ERROR_MESSAGES[code][lang === 'en' ? 'en' : 'zh'])
          || data.error
          || (lang === 'en' ? 'Admin login failed.' : '管理员验证失败，请重试。');
        return { ok: false, code, message: msg, data };
      }
      state.token = data.token || '';
      state.entitlement = normalizeEntitlement(data.entitlement);
      state.verifiedAt = Date.now();
      persistSession();
      notifyListeners('admin_unlock');
      return {
        ok: true,
        entitlement: getEntitlement(),
        message: lang === 'en'
          ? 'Admin mode unlocked! Full studio access is now active.'
          : '管理员验证通过！已解锁全量内容与所有专业导出权益。'
      };
    } catch (err) {
      return {
        ok: false,
        code: 'NETWORK_ERROR',
        message: lang === 'en'
          ? `Network error: ${err?.message || 'unable to reach server'}`
          : `网络异常，无法连接服务器（${err?.message || '请稍后重试'}）`
      };
    }
  }

  async function deactivateCurrentDevice() {
    const lang = getLang();
    const wasAdmin = isAdmin();
    const deviceId = getOrCreateDeviceId();
    if (state.token && typeof fetch === 'function') {
      try {
        await fetch(`${state.apiBase}/api/license/deactivate`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${state.token}`
          },
          body: JSON.stringify({ deviceId })
        });
      } catch {
        // Still clear local state even if offline
      }
    }
    state.token = '';
    state.verifiedAt = 0;
    state.entitlement = createFreeEntitlement();
    persistSession();
    notifyListeners('deactivate');
    toast(
      wasAdmin
        ? (lang === 'en' ? 'Signed out of Admin mode.' : '已退出管理员模式，当前恢复为免费版视角。')
        : (lang === 'en' ? 'Current device unbound.' : '当前设备已解绑，名额已释放。')
    );
    if (state.modal.open) renderModalContent();
    return { ok: true };
  }

  function formatDate(ts, lang) {
    if (!ts) return lang === 'en' ? 'Lifetime' : '永久有效';
    try {
      const d = new Date(Number(ts));
      return d.toLocaleDateString(lang === 'en' ? 'en-US' : 'zh-CN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    } catch {
      return String(ts);
    }
  }

  function toast(message, durationMs = 3200) {
    if (!hasDOM()) return;
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'fhb-toast';
      document.body.appendChild(toastEl);
    }
    toastEl.textContent = String(message || '');
    toastEl.classList.add('is-show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      if (toastEl) toastEl.classList.remove('is-show');
    }, durationMs);
  }

  function compressImageToDataUrl(file, maxSize = 320) {
    return new Promise((resolve, reject) => {
      if (!file || !file.type || !file.type.startsWith('image/')) {
        reject(new Error('Invalid image file'));
        return;
      }
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('Failed to read image'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('Failed to decode image'));
        img.onload = () => {
          const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
          const w = Math.max(1, Math.round(img.width * scale));
          const h = Math.max(1, Math.round(img.height * scale));
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          try {
            resolve(canvas.toDataURL('image/png'));
          } catch (e) {
            reject(e);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  /* ==========================================================================
     Modal UI Rendering & Interactions
     ========================================================================== */

  function ensureModalDOM() {
    if (!hasDOM()) return null;
    if (backdropEl) return backdropEl;

    backdropEl = document.createElement('div');
    backdropEl.className = 'fhb-backdrop';
    backdropEl.setAttribute('role', 'dialog');
    backdropEl.setAttribute('aria-modal', 'true');
    backdropEl.innerHTML = '<div class="fhb-modal" data-fhb-modal></div>';

    backdropEl.addEventListener('click', (e) => {
      if (e.target === backdropEl) closeModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && state.modal.open) closeModal();
    });

    document.body.appendChild(backdropEl);
    return backdropEl;
  }

  function openPricingModal(options = {}) {
    if (!hasDOM()) return;
    const lang = getLang();
    state.modal.open = true;
    state.modal.tab = options.tab || 'pricing';
    state.modal.region = options.region || (lang === 'en' ? 'global' : 'cn');
    state.modal.contextFeature = options.featureKey || '';
    state.modal.contextLabel = options.contextLabel || '';
    state.modal.message = '';
    state.modal.messageType = '';
    ensureModalDOM();
    renderModalContent();
    requestAnimationFrame(() => {
      if (backdropEl) backdropEl.classList.add('is-open');
    });
  }

  function openBrandKitModal() {
    openPricingModal({ tab: 'brand' });
  }

  function closeModal() {
    state.modal.open = false;
    if (backdropEl) backdropEl.classList.remove('is-open');
  }

  function getPlansForRegion(region) {
    const p = region === 'global' ? state.config.pricing.global : state.config.pricing.cn;
    const isGlobal = region === 'global';
    return [
      {
        id: 'pro_monthly',
        name: isGlobal ? 'Pro Monthly' : 'Pro 创作月卡',
        symbol: p.symbol,
        amount: p.monthly,
        unit: isGlobal ? '/ mo' : '/ 月',
        strike: '',
        badge: '',
        desc: isGlobal ? 'Flexible monthly billing · 3 devices' : '轻量尝鲜 · 3 台设备可用'
      },
      {
        id: 'pro_early',
        name: isGlobal ? 'Early-Bird Yearly' : '早鸟特惠年卡',
        symbol: p.symbol,
        amount: p.earlyYearly,
        unit: isGlobal ? '/ yr' : '/ 年',
        strike: `${p.symbol}${p.yearly}`,
        badge: isGlobal ? 'SAVE 33%' : '限时 5 折',
        desc: isGlobal ? 'Limited launch offer · Best value' : '首发早鸟名额 · 最划算首选'
      },
      {
        id: 'pro_yearly',
        name: isGlobal ? 'Pro Yearly' : 'Pro 创作年卡',
        symbol: p.symbol,
        amount: p.yearly,
        unit: isGlobal ? '/ yr' : '/ 年',
        strike: '',
        badge: '',
        desc: isGlobal ? 'Standard annual · Priority updates' : '标准年度授权 · 全年持续更新'
      },
      {
        id: 'pro_lifetime',
        name: isGlobal ? 'Founder Lifetime' : '创始永久版',
        symbol: p.symbol,
        amount: p.lifetime,
        unit: isGlobal ? 'one-time' : '一次性',
        strike: '',
        badge: isGlobal ? '5 DEVICES' : '一次买断',
        desc: isGlobal ? 'Pay once, own forever · 5 devices' : '永久解锁 · 5 台设备 + 优先新模板'
      }
    ];
  }

  function renderPricingTab(isEn) {
    const region = state.modal.region;
    const isGlobal = region === 'global';
    const plans = getPlansForRegion(region);
    const activePlan = plans.find(p => p.id === state.modal.selectedPlan) || plans[1];
    const brand = state.config.brand;
    const checkoutUrl = state.config.pricing.global.checkoutUrls?.[activePlan.id] || '';
    const ent = getEntitlement();

    const contextBanner = state.modal.contextLabel
      ? `<div class="fhb-context-banner">
           <div><strong>${isEn ? 'Pro Feature:' : '升级 Pro 解锁：'}</strong> ${escapeHtml(state.modal.contextLabel)}</div>
           <span class="fhb-pro-tag">PRO</span>
         </div>`
      : '';

    const activeStatusBanner = ent.active
      ? `<div class="fhb-status-card is-pro">
           <div class="fhb-status-meta">
             <div class="fhb-status-title">
               <span>${isEn ? 'Active License:' : '当前已是尊享会员：'} ${escapeHtml(isEn ? ent.planLabelEn : ent.planLabelZh)}</span>
               <span class="fhb-pro-tag">${escapeHtml(ent.tier.toUpperCase())}</span>
             </div>
             <div class="fhb-status-sub">
               ${escapeHtml(ent.maskedKey || '')} · ${isEn ? 'Expires:' : '有效期：'} ${escapeHtml(formatDate(ent.expiresAt, isEn ? 'en' : 'zh'))} · ${isEn ? 'Devices' : '设备'} ${ent.devicesUsed}/${ent.maxDevices}
             </div>
           </div>
           <button type="button" class="fhb-btn fhb-btn--gold fhb-btn--sm" data-fhb-tab="brand">${isEn ? 'Open Brand Kit' : '配置品牌套件'}</button>
         </div>`
      : '';

    const planCardsHtml = plans.map(plan => `
      <button type="button" class="fhb-plan-card ${plan.id === activePlan.id ? 'is-selected' : ''}" data-fhb-plan="${plan.id}">
        ${plan.badge ? `<span class="fhb-plan-badge">${escapeHtml(plan.badge)}</span>` : ''}
        <div class="fhb-plan-name">${escapeHtml(plan.name)}</div>
        <div class="fhb-plan-price">
          <span class="fhb-plan-currency">${escapeHtml(plan.symbol)}</span>
          <span class="fhb-plan-amount">${escapeHtml(plan.amount)}</span>
          <span class="fhb-plan-unit">${escapeHtml(plan.unit)}</span>
          ${plan.strike ? `<span class="fhb-plan-strike">${escapeHtml(plan.strike)}</span>` : ''}
        </div>
        <div class="fhb-plan-desc">${escapeHtml(plan.desc)}</div>
      </button>
    `).join('');

    const paymentLeftHtml = !isGlobal
      ? `<div class="fhb-panel">
           <h4 class="fhb-panel-title">
             <span>微信扫码开通 · ${escapeHtml(activePlan.name)} (${escapeHtml(activePlan.symbol + activePlan.amount)})</span>
             <span class="fhb-pro-tag fhb-pro-tag--muted">国内极速通道</span>
           </h4>
           <div class="fhb-qr-row">
             <div class="fhb-qr-box">
               <div class="fhb-qr-frame" data-fhb-qr-frame>
                 <img src="${escapeHtml(brand.wechatPayQrUrl)}" alt="微信收款码" data-fhb-qr-img />
                 <div class="fhb-qr-fallback">
                   <strong>微信收款码待配置</strong>
                   <span>请放置图片至<br/><code>public/assets/wechat-pay-qr.png</code></span>
                 </div>
               </div>
               <div class="fhb-qr-label">1. 微信扫码支付 ${escapeHtml(activePlan.symbol + activePlan.amount)}</div>
               <div class="fhb-qr-sub">支付备注您的微信号或邮箱</div>
             </div>
             <div class="fhb-qr-box">
               <div class="fhb-qr-frame" data-fhb-qr-frame>
                 <img src="${escapeHtml(brand.mpQrUrl)}" alt="${escapeHtml(brand.cnChannelName)}" data-fhb-qr-img />
                 <div class="fhb-qr-fallback">
                   <strong>${escapeHtml(brand.cnChannelName)}</strong>
                   <span>请放置二维码至<br/><code>public/assets/davylab-mp-qr.png</code></span>
                 </div>
               </div>
               <div class="fhb-qr-label">2. 关注 ${escapeHtml(brand.cnChannelName)}</div>
               <div class="fhb-qr-sub">后台私信「截图」秒发 Pro 激活码</div>
             </div>
           </div>
           <ol class="fhb-steps-list">
             <li>扫描左侧微信收款码，按所选方案支付对应金额（支持微信零钱/信用卡）。</li>
             <li>关注右侧 <strong>${escapeHtml(brand.cnChannelName)}</strong>，发送付款截图，即可获得专属 <code>FHPRO-xxxx</code> 激活码。</li>
             <li>在右侧输入框粘贴激活码，立即解锁 4K / MP4 / 去水印 / 品牌套件（单码支持 3 台设备）。</li>
           </ol>
         </div>`
      : `<div class="fhb-panel">
           <h4 class="fhb-panel-title">
             <span>Global Checkout · ${escapeHtml(activePlan.name)} (${escapeHtml(activePlan.symbol + activePlan.amount)})</span>
             <span class="fhb-pro-tag fhb-pro-tag--muted">${escapeHtml(state.config.pricing.global.provider || 'Lemon Squeezy')}</span>
           </h4>
           <p style="margin:0;font-size:12.5px;line-height:1.55;color:var(--ink-secondary)">
             Instant worldwide checkout with Credit/Debit Card, Apple Pay &amp; PayPal via Lemon Squeezy (Merchant of Record, VAT/Sales Tax handled automatically). Your License Key is delivered immediately to your email.
           </p>
           <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-top:4px;">
             ${checkoutUrl
               ? `<a class="fhb-btn fhb-btn--gold" href="${escapeHtml(checkoutUrl)}" target="_blank" rel="noopener noreferrer">
                    Continue to Checkout (${escapeHtml(activePlan.symbol + activePlan.amount)}) →
                  </a>`
               : `<a class="fhb-btn fhb-btn--gold" href="mailto:${escapeHtml(brand.globalSupportEmail)}?subject=${encodeURIComponent('FinHub Pro Global Early-Bird Access (' + activePlan.name + ')')}">
                    Request Instant Checkout Link (${escapeHtml(brand.globalSupportEmail)})
                  </a>`
             }
           </div>
           ${!checkoutUrl
             ? `<div style="font-size:11.5px;color:var(--ink-muted);line-height:1.45;">
                  Lemon Squeezy checkout URL is not bound yet. Configure <code>LS_CHECKOUT_*</code> Worker vars to enable one-click global checkout.
                </div>`
             : ''
           }
           <ol class="fhb-steps-list">
             <li>Complete payment on Lemon Squeezy and copy the <code>License Key</code> from your receipt email.</li>
             <li>Paste the key in the activation box on the right — synced automatically via webhook.</li>
             <li>Use across up to ${activePlan.id === 'pro_lifetime' ? '5' : '3'} browsers/devices with instant cloud verification.</li>
           </ol>
         </div>`;

    const activationRightHtml = `
      <div class="fhb-panel fhb-panel--light">
        <h4 class="fhb-panel-title">
          <span>${isEn ? 'Already have a License Key?' : '已有激活码？立即激活'}</span>
        </h4>
        <div style="font-size:12px;color:var(--ink-secondary);line-height:1.5;">
          ${isEn
            ? 'Paste your FinHub or Lemon Squeezy license key below to unlock Pro immediately on this browser.'
            : '输入从 DAVYLAB 公众号/客服获取的激活码，即刻升级并同步本机权益。'}
        </div>
        <form class="fhb-key-form" data-fhb-activate-form>
          <input type="text" class="fhb-input fhb-input--mono" data-fhb-key-input placeholder="FHPRO-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" />
          <button type="submit" class="fhb-btn fhb-btn--gold" ${state.modal.busy ? 'disabled' : ''}>
            ${state.modal.busy ? (isEn ? 'Activating...' : '激活中...') : (isEn ? 'Activate' : '立即激活')}
          </button>
        </form>
        <div class="fhb-msg ${state.modal.message ? 'is-visible ' + (state.modal.messageType === 'success' ? 'is-success' : 'is-error') : ''}" data-fhb-msg>
          ${escapeHtml(state.modal.message)}
        </div>
        <div style="margin-top:auto;padding-top:8px;border-top:1px dashed var(--border-hairline);font-size:11.5px;color:var(--ink-muted);line-height:1.5;">
          ${isEn
            ? 'Zero server rendering queue: all 4K posters, MP4 videos &amp; GIFs encode locally in your browser with full privacy.'
            : '本地隐私渲染：所有 4K 海报、MP4 视频与 GIF 均在浏览器本地极速合成，无需排队、不上传私密数据。'}
        </div>
      </div>
    `;

    const compareRows = [
      [isEn ? 'Real-time Global Markets & AI Briefings' : '全球实时行情总览与双语简报', '✓', '✓'],
      [isEn ? 'Poster & 3D Diorama Static Export' : '财经海报 & 3D 沙盘静态图导出', '720P PNG', '1080P / 2K / 4K'],
      [isEn ? 'Motion Video (MP4/WebM) & Animated GIF' : '动态视频 (MP4/WebM) 与高清 GIF 导出', '—', '✓'],
      [isEn ? 'Watermark Control & Custom Brand Kit' : '去除平台水印 & 专属 Brand Kit 品牌套件', isEn ? 'FinHub Watermark' : '含平台水印', isEn ? 'Clean / Custom Brand' : '纯净无水印 / 自定义品牌'],
      [isEn ? 'Batch ZIP / WeChat Column / MD·HTML Pack' : '多图打包 ZIP / 公众号专栏包 / MD·HTML', '—', '✓'],
      [isEn ? 'Global Macro & Asset Topic Templates' : '全球宏观/黄金/原油/科技 12 大选题库', isEn ? '2 Free Topics' : '免费 2 组', isEn ? 'All 12 Topics' : '全部 12 组']
    ];

    const compareTableHtml = `
      <table class="fhb-compare">
        <thead>
          <tr>
            <th>${isEn ? 'Capability' : '核心能力对比'}</th>
            <th>${isEn ? 'Free' : '免费版'}</th>
            <th>FinHub Pro</th>
          </tr>
        </thead>
        <tbody>
          ${compareRows.map(([name, freeVal, proVal]) => `
            <tr>
              <td>${escapeHtml(name)}</td>
              <td class="${freeVal === '—' ? 'fhb-lock' : ''}">${escapeHtml(freeVal)}</td>
              <td class="fhb-check">${escapeHtml(proVal)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    return `
      ${contextBanner}
      ${activeStatusBanner}
      <div class="fhb-plans">${planCardsHtml}</div>
      <div class="fhb-checkout-grid">
        ${paymentLeftHtml}
        ${activationRightHtml}
      </div>
      ${compareTableHtml}
    `;
  }

  function renderLicenseTab(isEn) {
    const ent = getEntitlement();
    const deviceId = getOrCreateDeviceId();
    const adminMode = Boolean(ent.active && ent.isAdmin);
    const badgeLabel = adminMode ? 'ADMIN' : ent.tier.toUpperCase();
    const statusSub = ent.active
      ? (adminMode
        ? (isEn ? 'Admin Master · Unlimited full access · No subscription required' : '管理员密码直通 · 享有全量内容与所有导出权限 · 无需订阅')
        : `${escapeHtml(ent.maskedKey || '')} · ${isEn ? 'Expires' : '到期'}: ${escapeHtml(formatDate(ent.expiresAt, isEn ? 'en' : 'zh'))} · ${isEn ? 'Devices' : '已绑设备'}: ${ent.devicesUsed}/${ent.maxDevices}`)
      : (isEn ? 'No active Pro license on this browser.' : '当前浏览器尚未激活 Pro 授权。');

    return `
      <div class="fhb-status-card ${ent.active ? 'is-pro' : ''}">
        <div class="fhb-status-meta">
          <div class="fhb-status-title">
            <span>${escapeHtml(isEn ? ent.planLabelEn : ent.planLabelZh)}</span>
            <span class="fhb-pro-tag ${ent.active ? '' : 'fhb-pro-tag--muted'}">${escapeHtml(badgeLabel)}</span>
          </div>
          <div class="fhb-status-sub">
            ${statusSub}
          </div>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${ent.active
            ? `<button type="button" class="fhb-btn fhb-btn--ghost fhb-btn--sm" data-fhb-refresh>${isEn ? 'Re-verify' : '刷新状态'}</button>
               <button type="button" class="fhb-btn fhb-btn--danger fhb-btn--sm" data-fhb-deactivate>${adminMode ? (isEn ? 'Sign Out Admin' : '退出管理员') : (isEn ? 'Unbind Device' : '解绑本机')}</button>`
            : `<button type="button" class="fhb-btn fhb-btn--gold fhb-btn--sm" data-fhb-tab="pricing">${isEn ? 'Upgrade to Pro' : '去升级 Pro'}</button>`}
        </div>
      </div>

      <div class="fhb-panel fhb-panel--light">
        <h4 class="fhb-panel-title">${isEn ? 'Activate or Switch License Key' : '激活或更换授权码'}</h4>
        <form class="fhb-key-form" data-fhb-activate-form>
          <input type="text" class="fhb-input fhb-input--mono" data-fhb-key-input placeholder="FHPRO-XXXX-XXXX-XXXX" autocomplete="off" spellcheck="false" />
          <button type="submit" class="fhb-btn fhb-btn--gold" ${state.modal.busy ? 'disabled' : ''}>
            ${state.modal.busy ? (isEn ? 'Activating...' : '激活中...') : (isEn ? 'Activate' : '验证并激活')}
          </button>
        </form>
        <div class="fhb-msg ${state.modal.message ? 'is-visible ' + (state.modal.messageType === 'success' ? 'is-success' : 'is-error') : ''}" data-fhb-msg>
          ${escapeHtml(state.modal.message)}
        </div>
        <div style="font-size:11.5px;color:var(--ink-muted);font-family:var(--font-mono);">
          ${isEn ? 'Device ID:' : '本机设备指纹：'} ${escapeHtml(deviceId)}
        </div>
      </div>

      <details class="fhb-admin-details" data-fhb-admin-details ${(state.modal.adminOpen || state.modal.adminMessage) ? 'open' : ''}>
        <summary class="fhb-admin-summary">
          <span>${isEn ? 'Admin Password Access' : '管理员密码直通'}</span>
          <span class="fhb-admin-caret">${isEn ? 'Owner Only' : '仅站长可用'}</span>
        </summary>
        <div class="fhb-admin-body">
          <form class="fhb-key-form" data-fhb-admin-form>
            <input type="password" class="fhb-input" data-fhb-admin-input placeholder="${isEn ? 'Enter admin password' : '输入管理员密码（无需订阅）'}" autocomplete="current-password" />
            <button type="submit" class="fhb-btn fhb-btn--gold" ${state.modal.busy ? 'disabled' : ''}>
              ${state.modal.busy ? (isEn ? 'Verifying...' : '验证中...') : (isEn ? 'Unlock Full Access' : '密码解锁全量')}
            </button>
          </form>
          <div class="fhb-msg ${state.modal.adminMessage ? 'is-visible ' + (state.modal.adminMessageType === 'success' ? 'is-success' : 'is-error') : ''}" data-fhb-admin-msg>
            ${escapeHtml(state.modal.adminMessage)}
          </div>
          <div class="fhb-admin-hint">
            ${isEn
              ? 'Verified directly against Cloudflare Worker secret (ADMIN_PASSCODE or ADMIN_API_SECRET). Passwords are never stored in browser storage.'
              : '直连 Cloudflare Worker 密钥校验（支持 ADMIN_PASSCODE 或已配置的 ADMIN_API_SECRET），本地不存明文密码；更换密钥后旧会话自动失效。'}
          </div>
        </div>
      </details>
    `;
  }

  function renderBrandKitTab(isEn) {
    const pro = isPro();
    const bk = state.brandKit;
    const previewName = bk.brandName || (isEn ? 'Your Studio / Analyst Name' : '你的财经专栏 / 工作室名称');
    const previewSub = bk.footerNote || bk.tagline || (isEn ? 'Custom footer attribution & disclaimer on every exported poster.' : '自动印制在每张高清海报与视频底部的专属署名与合规提示');

    return `
      ${!pro
        ? `<div class="fhb-context-banner">
             <div><strong>${isEn ? 'Pro Exclusive:' : 'Pro 专属能力：'}</strong> ${isEn ? 'Preview your custom Brand Kit below. Upgrade to Pro to remove FinHub watermark and apply your own branding to exports.' : '可先预览自定义品牌效果；升级 Pro 后即可去除平台水印并在所有海报/视频中自动应用你的专属署名与二维码。'}</div>
             <button type="button" class="fhb-btn fhb-btn--gold fhb-btn--sm" data-fhb-tab="pricing">${isEn ? 'Unlock Pro' : '解锁 Pro'}</button>
           </div>`
        : ''}

      <div class="fhb-brand-preview">
        <div class="fhb-brand-preview-text">
          <div style="font-size:10px;font-family:var(--font-mono);color:var(--accent-gold-text);letter-spacing:0.08em;text-transform:uppercase;">
            ${isEn ? 'Export Footer Live Preview' : '导出底部品牌条实时预览'}
          </div>
          <div class="fhb-brand-preview-name" data-fhb-preview-name>${escapeHtml(previewName)}</div>
          <div class="fhb-brand-preview-sub" data-fhb-preview-sub>${escapeHtml(previewSub)}</div>
        </div>
        <div class="fhb-brand-preview-qr" data-fhb-preview-qr>
          ${bk.qrDataUrl ? `<img src="${escapeHtml(bk.qrDataUrl)}" alt="Brand QR" />` : 'QR'}
        </div>
      </div>

      <form data-fhb-brand-form style="display:flex;flex-direction:column;gap:12px;">
        <label class="fhb-switch-row">
          <span><strong>${isEn ? 'Enable Custom Brand Kit' : '启用自定义品牌套件'}</strong></span>
          <input type="checkbox" name="enabled" ${bk.enabled ? 'checked' : ''} ${!pro ? 'disabled' : ''} />
        </label>

        <label class="fhb-switch-row">
          <span>
            <strong>${isEn ? 'Hide Platform Watermark (FinHub · DAVYLAB)' : '隐藏平台默认水印（FinHub · DAVYLAB）'}</strong>
          </span>
          <input type="checkbox" name="hidePlatformWatermark" ${bk.hidePlatformWatermark ? 'checked' : ''} ${!pro ? 'disabled' : ''} />
        </label>

        <div class="fhb-form-grid">
          <div class="fhb-field">
            <label class="fhb-label">${isEn ? 'Brand / Channel Name' : '个人/机构品牌名（如：某某投研社）'}</label>
            <input type="text" class="fhb-input" name="brandName" maxlength="60" value="${escapeHtml(bk.brandName)}" placeholder="${isEn ? 'e.g. Apex Macro Studio' : '如：老王财经观察'}" />
          </div>
          <div class="fhb-field">
            <label class="fhb-label">${isEn ? 'Tagline / Handle' : '副标题 / 公众号或小红书号'}</label>
            <input type="text" class="fhb-input" name="tagline" maxlength="120" value="${escapeHtml(bk.tagline)}" placeholder="${isEn ? 'e.g. @apexmacro · Daily Charts' : '如：公众号搜索「老王财经」'}" />
          </div>
          <div class="fhb-field fhb-field--full">
            <label class="fhb-label">${isEn ? 'Custom Footer Note / Disclaimer' : '自定义海报页脚与免责提示'}</label>
            <input type="text" class="fhb-input" name="footerNote" maxlength="180" value="${escapeHtml(bk.footerNote)}" placeholder="${isEn ? 'For informational & visualization purposes only. Not investment advice.' : '数据来源于公开市场，仅供视觉分析展示，不构成投资建议。'}" />
          </div>
          <div class="fhb-field fhb-field--full">
            <label class="fhb-label">${isEn ? 'Brand QR Code / Logo (Stored locally in browser)' : '专属二维码 / Logo（仅存本地浏览器，自动压缩）'}</label>
            <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
              <input type="file" accept="image/*" data-fhb-qr-upload ${!pro ? 'disabled' : ''} style="font-size:12px;" />
              ${bk.qrDataUrl ? `<button type="button" class="fhb-btn fhb-btn--ghost fhb-btn--sm" data-fhb-clear-qr ${!pro ? 'disabled' : ''}>${isEn ? 'Remove QR' : '清除二维码'}</button>` : ''}
            </div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
          <button type="button" class="fhb-btn fhb-btn--ghost fhb-btn--sm" data-fhb-brand-reset ${!pro ? 'disabled' : ''}>
            ${isEn ? 'Reset Defaults' : '恢复默认'}
          </button>
          ${pro
            ? `<button type="submit" class="fhb-btn fhb-btn--gold">${isEn ? 'Save Brand Kit' : '保存并立即生效'}</button>`
            : `<button type="button" class="fhb-btn fhb-btn--gold" data-fhb-tab="pricing">${isEn ? 'Upgrade to Pro to Save' : '升级 Pro 后保存生效'}</button>`}
        </div>
      </form>
    `;
  }

  function renderModalContent() {
    if (!backdropEl) return;
    const modalEl = backdropEl.querySelector('[data-fhb-modal]');
    if (!modalEl) return;

    const lang = getLang();
    const isEn = state.modal.tab === 'pricing'
      ? state.modal.region === 'global'
      : lang === 'en';

    const titleMap = {
      pricing: isEn ? 'FinHub Pro · Visual Financial Studio' : 'FinHub Pro · 财经自媒体与投研视觉工作台',
      license: isEn ? 'License & Device Management' : '授权码与设备管理',
      brand: isEn ? 'Custom Brand Kit' : '专属品牌套件 Brand Kit'
    };

    modalEl.classList.toggle('fhb-modal--compact', state.modal.tab !== 'pricing');

    let bodyHtml = '';
    if (state.modal.tab === 'license') bodyHtml = renderLicenseTab(isEn);
    else if (state.modal.tab === 'brand') bodyHtml = renderBrandKitTab(isEn);
    else bodyHtml = renderPricingTab(isEn);

    modalEl.innerHTML = `
      <div class="fhb-header">
        <div class="fhb-header-left">
          <div class="fhb-kicker">FINHUB · DAVYLAB COMMERCIAL EDITION</div>
          <h3 class="fhb-title">${escapeHtml(titleMap[state.modal.tab] || titleMap.pricing)}</h3>
        </div>
        <div class="fhb-header-actions">
          ${state.modal.tab === 'pricing'
            ? `<div class="fhb-region-switch" role="group" aria-label="Currency">
                 <button type="button" class="fhb-region-btn ${state.modal.region === 'cn' ? 'is-active' : ''}" data-fhb-region="cn">国内 ¥</button>
                 <button type="button" class="fhb-region-btn ${state.modal.region === 'global' ? 'is-active' : ''}" data-fhb-region="global">Global $</button>
               </div>`
            : ''}
          <button type="button" class="fhb-close" data-fhb-close aria-label="Close">×</button>
        </div>
      </div>
      <div class="fhb-tabs">
        <button type="button" class="fhb-tab ${state.modal.tab === 'pricing' ? 'is-active' : ''}" data-fhb-tab="pricing">
          ${isEn ? 'Plans & Upgrade' : '方案与开通'}
        </button>
        <button type="button" class="fhb-tab ${state.modal.tab === 'license' ? 'is-active' : ''}" data-fhb-tab="license">
          ${isEn ? 'License & Devices' : '激活码与设备'}
        </button>
        <button type="button" class="fhb-tab ${state.modal.tab === 'brand' ? 'is-active' : ''}" data-fhb-tab="brand">
          ${isEn ? 'Brand Kit' : '品牌套件 Brand Kit'}
        </button>
      </div>
      <div class="fhb-body">
        ${bodyHtml}
        <div class="fhb-disclaimer">
          ${isEn
            ? 'Compliance Notice: FinHub Pro is a data visualization and editorial content creation software tool. Market figures are aggregated from public data sources for visual storytelling only and do not constitute investment, financial, or trading advice.'
            : '合规声明：FinHub Pro 定位为财经数据可视化与内容制作效率工具，所有市场指标均聚合自公开数据源，仅用于资讯排版与视觉演示，不构成任何投资建议或荐股服务。'}
        </div>
      </div>
    `;

    bindModalEvents(modalEl);
  }

  function bindModalEvents(modalEl) {
    const closeBtn = modalEl.querySelector('[data-fhb-close]');
    if (closeBtn) closeBtn.addEventListener('click', closeModal);

    modalEl.querySelectorAll('[data-fhb-region]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.modal.region = btn.getAttribute('data-fhb-region') || 'cn';
        renderModalContent();
      });
    });

    modalEl.querySelectorAll('[data-fhb-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.modal.tab = btn.getAttribute('data-fhb-tab') || 'pricing';
        state.modal.message = '';
        state.modal.adminMessage = '';
        renderModalContent();
      });
    });

    modalEl.querySelectorAll('[data-fhb-plan]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.modal.selectedPlan = btn.getAttribute('data-fhb-plan') || 'pro_early';
        renderModalContent();
      });
    });

    // Graceful fallback for missing QR images
    modalEl.querySelectorAll('[data-fhb-qr-img]').forEach(img => {
      const frame = img.closest('[data-fhb-qr-frame]');
      const markMissing = () => { if (frame) frame.classList.add('is-missing'); };
      img.addEventListener('error', markMissing);
      if (img.complete && img.naturalWidth === 0) markMissing();
    });

    const activateForm = modalEl.querySelector('[data-fhb-activate-form]');
    if (activateForm) {
      activateForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (state.modal.busy) return;
        const input = activateForm.querySelector('[data-fhb-key-input]');
        const raw = input ? input.value : '';
        state.modal.busy = true;
        state.modal.message = '';
        renderModalContent();
        const result = await activateKey(raw);
        state.modal.busy = false;
        state.modal.message = result.message;
        state.modal.messageType = result.ok ? 'success' : 'error';
        renderModalContent();
        if (result.ok) {
          toast(result.message);
        }
      });
    }

    const adminDetails = modalEl.querySelector('[data-fhb-admin-details]');
    if (adminDetails) {
      adminDetails.addEventListener('toggle', () => {
        state.modal.adminOpen = adminDetails.open;
      });
    }

    const adminForm = modalEl.querySelector('[data-fhb-admin-form]');
    if (adminForm) {
      adminForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (state.modal.busy) return;
        const input = adminForm.querySelector('[data-fhb-admin-input]');
        const pwd = input ? input.value : '';
        state.modal.busy = true;
        state.modal.adminOpen = true;
        state.modal.adminMessage = '';
        renderModalContent();
        const result = await unlockAdmin(pwd);
        state.modal.busy = false;
        state.modal.adminMessage = result.message;
        state.modal.adminMessageType = result.ok ? 'success' : 'error';
        if (result.ok) {
          state.modal.adminOpen = false;
        }
        renderModalContent();
        if (result.ok) {
          toast(result.message);
        }
      });
    }

    const refreshBtn = modalEl.querySelector('[data-fhb-refresh]');
    if (refreshBtn) {
      refreshBtn.addEventListener('click', async () => {
        await verifySession(true);
        toast(getLang() === 'en' ? 'License status refreshed.' : '授权状态已刷新。');
      });
    }

    const deactivateBtn = modalEl.querySelector('[data-fhb-deactivate]');
    if (deactivateBtn) {
      deactivateBtn.addEventListener('click', async () => {
        const msg = isAdmin()
          ? (getLang() === 'en'
            ? 'Sign out of Admin mode and switch back to the Free user view?'
            : '确认退出管理员模式？退出后可随时再次输入密码解锁，当前将切回免费版视角。')
          : (getLang() === 'en'
            ? 'Unbind this browser from your license key to free up a device slot?'
            : '确认解绑当前浏览器？解绑后将释放 1 个设备名额，本机恢复为免费版。');
        if (typeof window.confirm === 'function' && !window.confirm(msg)) return;
        await deactivateCurrentDevice();
      });
    }

    const brandForm = modalEl.querySelector('[data-fhb-brand-form]');
    if (brandForm) {
      const nameInput = brandForm.querySelector('input[name="brandName"]');
      const taglineInput = brandForm.querySelector('input[name="tagline"]');
      const footerInput = brandForm.querySelector('input[name="footerNote"]');
      const previewName = modalEl.querySelector('[data-fhb-preview-name]');
      const previewSub = modalEl.querySelector('[data-fhb-preview-sub]');

      const syncPreview = () => {
        const isEn = getLang() === 'en';
        if (previewName) {
          previewName.textContent = (nameInput?.value || '').trim() || (isEn ? 'Your Studio / Analyst Name' : '你的财经专栏 / 工作室名称');
        }
        if (previewSub) {
          previewSub.textContent = (footerInput?.value || '').trim() || (taglineInput?.value || '').trim() || (isEn ? 'Custom footer attribution & disclaimer' : '自定义海报页脚与免责提示');
        }
      };

      [nameInput, taglineInput, footerInput].forEach(el => {
        if (el) el.addEventListener('input', syncPreview);
      });

      const qrInput = brandForm.querySelector('[data-fhb-qr-upload]');
      if (qrInput) {
        qrInput.addEventListener('change', async () => {
          const file = qrInput.files && qrInput.files[0];
          if (!file) return;
          try {
            const dataUrl = await compressImageToDataUrl(file, 320);
            saveBrandKit({ qrDataUrl: dataUrl, enabled: true });
            renderModalContent();
            toast(getLang() === 'en' ? 'Brand QR uploaded.' : '专属二维码已上传。');
          } catch {
            toast(getLang() === 'en' ? 'Failed to process image.' : '图片处理失败，请更换 PNG/JPG。');
          }
        });
      }

      const clearQrBtn = brandForm.querySelector('[data-fhb-clear-qr]');
      if (clearQrBtn) {
        clearQrBtn.addEventListener('click', () => {
          saveBrandKit({ qrDataUrl: '' });
          renderModalContent();
        });
      }

      const resetBtn = brandForm.querySelector('[data-fhb-brand-reset]');
      if (resetBtn) {
        resetBtn.addEventListener('click', () => {
          resetBrandKit();
          renderModalContent();
          toast(getLang() === 'en' ? 'Brand Kit reset.' : '品牌套件已恢复默认。');
        });
      }

      brandForm.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!isPro()) {
          state.modal.tab = 'pricing';
          renderModalContent();
          return;
        }
        const fd = new FormData(brandForm);
        saveBrandKit({
          enabled: brandForm.querySelector('input[name="enabled"]')?.checked || false,
          hidePlatformWatermark: brandForm.querySelector('input[name="hidePlatformWatermark"]')?.checked || false,
          brandName: String(fd.get('brandName') || ''),
          tagline: String(fd.get('tagline') || ''),
          footerNote: String(fd.get('footerNote') || '')
        });
        toast(getLang() === 'en' ? 'Brand Kit saved!' : '品牌套件已保存，导出海报将自动应用。');
        renderModalContent();
      });
    }
  }

  /* ==========================================================================
     Sidebar / Header Status Card Renderer
     ========================================================================== */

  function renderStatusBadge(containerEl) {
    if (!containerEl) return;
    state.badgeContainers.add(containerEl);
    updateBadgeElement(containerEl);
  }

  function refreshRegisteredBadges() {
    state.badgeContainers.forEach(el => {
      if (!el || (hasDOM() && !document.body.contains(el))) {
        state.badgeContainers.delete(el);
        return;
      }
      updateBadgeElement(el);
    });
  }

  function updateBadgeElement(el) {
    const lang = getLang();
    const isEn = lang === 'en';
    const ent = getEntitlement();
    const pro = ent.active;
    const adminMode = Boolean(pro && ent.isAdmin);

    if (el.id === 'fhb-sidebar-slot' || el.dataset.compact === '1') {
      const badgeText = adminMode
        ? 'ADMIN'
        : (pro ? escapeHtml((ent.tier || 'PRO').toUpperCase()) : (isEn ? 'Pro' : '升级'));
      const tip = adminMode
        ? (isEn ? 'Admin Master · Brand Kit & License' : '管理员全量版 · 点击管理品牌套件与授权')
        : (pro
          ? (isEn ? `Valid until ${formatDate(ent.expiresAt, 'en')} · Brand Kit & License` : `有效期 ${formatDate(ent.expiresAt, 'zh')} · 点击管理品牌套件与授权`)
          : (isEn ? 'Upgrade Pro or enter license key' : '升级 Pro 或输入激活码'));
      el.innerHTML = `
        <button type="button" class="fhb-compact-pill ${pro ? 'is-pro' : ''}" data-fhb-compact-trigger title="${escapeHtml(tip)}">
          ${badgeText}
        </button>
      `;
      const trig = el.querySelector('[data-fhb-compact-trigger]');
      if (trig) {
        trig.addEventListener('click', () => {
          if (pro) openPricingModal({ tab: 'brand' });
          else openPricingModal({ tab: 'pricing' });
        });
      }
      return;
    }

    el.innerHTML = `
      <div class="fhb-nav-card ${pro ? 'is-pro' : ''}">
        <div class="fhb-nav-card-head">
          <span>${pro ? escapeHtml(isEn ? ent.planLabelEn : ent.planLabelZh) : (isEn ? 'FinHub Free' : 'FinHub 免费版')}</span>
          <span class="fhb-pro-tag ${pro ? '' : 'fhb-pro-tag--muted'}">${adminMode ? 'ADMIN' : (pro ? escapeHtml(ent.tier.toUpperCase()) : 'FREE')}</span>
        </div>
        <div class="fhb-nav-card-desc">
          ${adminMode
            ? (isEn
              ? 'Admin Master · Full content & 4K/MP4 unlocked'
              : '管理员全量版 · 全部选题、4K/MP4 与品牌套件已解锁')
            : (pro
              ? (isEn
                ? `Valid until ${escapeHtml(formatDate(ent.expiresAt, 'en'))} · Brand Kit ready`
                : `有效期：${escapeHtml(formatDate(ent.expiresAt, 'zh'))} · 4K/无水印已解锁`)
              : (isEn
                ? 'Unlock 4K, MP4/GIF, Batch ZIP & Custom Brand Kit'
                : '解锁 4K 超清、MP4/GIF、专栏打包与去水印品牌套件'))}
        </div>
        <div class="fhb-nav-card-actions">
          ${pro
            ? `<button type="button" class="fhb-btn fhb-btn--gold fhb-btn--sm" data-fhb-open-brand>${isEn ? 'Brand Kit' : '品牌套件'}</button>
               <button type="button" class="fhb-btn fhb-btn--ghost fhb-btn--sm" data-fhb-open-license>${isEn ? 'License' : '授权'}</button>`
            : `<button type="button" class="fhb-btn fhb-btn--gold fhb-btn--sm" data-fhb-open-pricing>${isEn ? 'Upgrade Pro' : '升级 Pro'}</button>
               <button type="button" class="fhb-btn fhb-btn--ghost fhb-btn--sm" data-fhb-open-license>${isEn ? 'Key' : '激活码'}</button>`}
        </div>
      </div>
    `;

    const pricingBtn = el.querySelector('[data-fhb-open-pricing]');
    if (pricingBtn) pricingBtn.addEventListener('click', () => openPricingModal({ tab: 'pricing' }));
    const licenseBtn = el.querySelector('[data-fhb-open-license]');
    if (licenseBtn) licenseBtn.addEventListener('click', () => openPricingModal({ tab: 'license' }));
    const brandBtn = el.querySelector('[data-fhb-open-brand]');
    if (brandBtn) brandBtn.addEventListener('click', () => openBrandKitModal());
  }

  function init(options = {}) {
    if (options.apiBase !== undefined) state.apiBase = String(options.apiBase || '').replace(/\/$/, '');
    if (options.langGetter) setLangGetter(options.langGetter);

    getOrCreateDeviceId();
    loadSessionFromStorage();
    loadBrandKitFromStorage();

    if (!state.initialized) {
      state.initialized = true;
      fetchConfig();
      if (state.token) {
        verifySession(true);
      }
    }
    notifyListeners('init');
    return api;
  }

  const api = {
    init,
    setLangGetter,
    getLang,
    isPro,
    isAdmin,
    getToken: () => state.token || '',
    getTier,
    getEntitlement,
    hasFeature,
    canExportQuality,
    canExportFormat,
    getFreeTopicLimit,
    requirePro,
    activateKey,
    unlockAdmin,
    verifySession,
    deactivateCurrentDevice,
    fetchConfig,
    getConfig: () => clone(state.config),
    getBrandKit,
    saveBrandKit,
    resetBrandKit,
    getWatermarkConfig,
    openPricingModal,
    openBrandKitModal,
    closeModal,
    renderStatusBadge,
    refreshUI: refreshRegisteredBadges,
    onChange,
    toast,
    FEATURE_LABELS
  };

  // Auto-init safely in browser environments
  if (hasDOM()) {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => init());
    } else {
      init();
    }
  }

  return api;
});
