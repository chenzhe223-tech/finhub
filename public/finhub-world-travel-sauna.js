/* =========================================================================
   FinHub · 管理员专属 · 全球同志桑拿 / 三温暖地图 (World & China Dual Atlas)
   - 前后端双重鉴权：仅当 FinHubBilling.isAdmin() 为真且服务端令牌校验通过时加载数据
   - 离线矢量 SVG 双地图：复用 /data/world-map.json (Robinson) 与 /data/china-map.json (Albers)
   - 中国与世界严格区分展示；中国版内再次以双色系区分「港澳台」与「中国大陆」
   - 支持管理员在线打卡 / 收藏 / 状态覆盖 / 私人笔记 / 新增与删除自定义场馆（Cloudflare KV）
   ========================================================================= */
(function () {
  "use strict";

  const DEG = Math.PI / 180;
  const ROB_X = [1.0000, 0.9986, 0.9954, 0.9900, 0.9822, 0.9730, 0.9600, 0.9427, 0.9216, 0.8962, 0.8679, 0.8350, 0.7986, 0.7597, 0.7186, 0.6732, 0.6213, 0.5722, 0.5322];
  const ROB_Y = [0.0000, 0.0620, 0.1240, 0.1860, 0.2480, 0.3100, 0.3720, 0.4340, 0.4958, 0.5571, 0.6176, 0.6769, 0.7346, 0.7903, 0.8435, 0.8936, 0.9394, 0.9761, 1.0000];

  function projectWorld(lon, lat) {
    const s = lat < 0 ? -1 : 1;
    const alat = Math.min(90, Math.abs(lat));
    const i = Math.min(17, Math.floor(alat / 5));
    const f = alat / 5 - i;
    const rx = ROB_X[i] + (ROB_X[i + 1] - ROB_X[i]) * f;
    const ry = ROB_Y[i] + (ROB_Y[i + 1] - ROB_Y[i]) * f;
    const rawX = 0.8487 * lon * DEG * rx;
    const rawY = 1.3523 * ry * s;
    return [173.7892 * rawX + 478.6126, -191.2132 * rawY + 265.7043];
  }

  const ALB_P1 = 25 * DEG;
  const ALB_P2 = 47 * DEG;
  const ALB_L0 = 105 * DEG;
  const ALB_N = 0.5 * (Math.sin(ALB_P1) + Math.sin(ALB_P2));
  const ALB_C = Math.cos(ALB_P1) * Math.cos(ALB_P1) + 2 * ALB_N * Math.sin(ALB_P1);
  const ALB_RHO0 = Math.sqrt(ALB_C) / ALB_N;

  function projectChina(lon, lat) {
    const rho = Math.sqrt(ALB_C - 2 * ALB_N * Math.sin(lat * DEG)) / ALB_N;
    const th = ALB_N * (lon * DEG - ALB_L0);
    const rawX = rho * Math.sin(th);
    const rawY = ALB_RHO0 - rho * Math.cos(th);
    return [863.9745 * rawX + 498.1569, -857.9575 * rawY + 896.6079];
  }

  const WORLD_ZOOMS = {
    all: { label: "全球全景", vb: "0 0 960 470" },
    europe: { label: "欧洲聚焦", vb: "420 20 185 170" },
    asia: { label: "东亚/东南亚", vb: "680 110 210 190" },
    na: { label: "北美聚焦", vb: "100 50 250 185" },
    latam: { label: "拉美聚焦", vb: "220 205 205 245" },
    oceania: { label: "澳新聚焦", vb: "730 280 200 165" }
  };

  const CHINA_ZOOMS = {
    all: { label: "全国全景", vb: "0 0 960 700" },
    hmt_south: { label: "华南与港澳台", vb: "510 475 265 185" },
    east: { label: "华东长三角", vb: "610 355 170 155" },
    north: { label: "华北与东北", vb: "545 110 285 265" },
    west: { label: "西南与西北", vb: "260 220 340 315" }
  };

  const saunaState = {
    loading: false,
    loaded: false,
    error: "",
    data: null,
    worldMap: null,
    chinaMap: null,
    viewTab: "map",        // "map" | "pride"
    region: "world",       // "world" | "china"
    chinaSub: "all",       // "all" | "hmt" | "mainland"
    continent: "all",
    venueType: "all",
    personalFilter: "all", // "all" | "visited" | "bookmarked" | "classic" | "verify_before_go" | "closed"
    query: "",
    worldZoom: "all",
    chinaZoom: "all",
    selectedCityId: "",
    addFormOpen: false,
    editingNoteVenueId: "",
    saving: false,
    prideBlobUrls: {},     // slug -> objectURL (admin-only authenticated fetch)
    prideLoading: {},      // slug -> boolean
    prideErrors: {},       // slug -> string
    lightboxSlug: ""
  };

  let isSearchComposing = false;

  const POSTER_THEMES = {
    ivory: { id: "ivory", label: "杂志米白", bg: "#F7F4EC", card: "#FFFFFF", alt: "#EFEAE0", ink: "#191816", sub: "#555049", muted: "#78716C", line: "#DFD7C8", sea: "#EAEFF5", land: "#DCE1E7", hmt: "#6D28D9", mainland: "#0F766E", accent: "#B64336", gold: "#B8862D", dark: false },
    navy:  { id: "navy",  label: "深海鎏金", bg: "#0B1628", card: "#13233C", alt: "#1B2F4D", ink: "#F8FAFC", sub: "#CBD5E1", muted: "#94A3B8", line: "#263B59", sea: "#0E1D34", land: "#24354E", hmt: "#A78BFA", mainland: "#2DD4BF", accent: "#F2C97D", gold: "#F2C97D", dark: true  },
    mist:  { id: "mist",  label: "水墨青紫", bg: "#F2F5F7", card: "#FFFFFF", alt: "#E8EEF2", ink: "#0F172A", sub: "#475569", muted: "#64748B", line: "#CBD5E1", sea: "#E7EEF5", land: "#D8E0E8", hmt: "#6D28D9", mainland: "#0F766E", accent: "#24486E", gold: "#B45309", dark: false }
  };

  const posterState = {
    open: false,
    mode: "global",       // "global" | "city"
    region: "world",      // "world" | "china"
    cityId: "",
    themeId: "ivory",
    aspect: "3:4",        // "3:4" | "16:9"
    includePrivate: false,
    rendering: false,
    renderSeq: 0
  };

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function toast(msg) {
    if (window.__finhubBridge && typeof window.__finhubBridge.showToast === "function") {
      window.__finhubBridge.showToast(msg);
    } else if (typeof window.showToast === "function") {
      window.showToast(msg);
    }
  }

  function isAdminActive() {
    return Boolean(window.FinHubBilling && typeof window.FinHubBilling.isAdmin === "function" && window.FinHubBilling.isAdmin());
  }

  function getAuthToken() {
    if (window.FinHubBilling && typeof window.FinHubBilling.getToken === "function") {
      return window.FinHubBilling.getToken() || "";
    }
    return "";
  }

  function clearCache() {
    if (typeof URL !== "undefined" && typeof URL.revokeObjectURL === "function") {
      Object.values(saunaState.prideBlobUrls || {}).forEach((u) => {
        try { URL.revokeObjectURL(u); } catch {}
      });
    }
    saunaState.prideBlobUrls = {};
    saunaState.prideLoading = {};
    saunaState.prideErrors = {};
    saunaState.lightboxSlug = "";
    saunaState.data = null;
    saunaState.loaded = false;
    saunaState.loading = false;
    saunaState.error = "";
    saunaState.selectedCityId = "";
    saunaState.addFormOpen = false;
    saunaState.editingNoteVenueId = "";
    posterState.open = false;
    renderPosterModalDom();
    renderLightboxDom();
  }

  function triggerParentRender() {
    if (window.FinHubWorldTravel && typeof window.FinHubWorldTravel.render === "function") {
      window.FinHubWorldTravel.render();
    }
  }

  async function ensureLoaded() {
    if (!isAdminActive()) {
      clearCache();
      return false;
    }
    if (saunaState.loaded || saunaState.loading) return saunaState.loaded;
    saunaState.loading = true;
    saunaState.error = "";

    const token = getAuthToken();
    try {
      const [atlasRes, wMapRes, cMapRes] = await Promise.all([
        fetch("/api/travel/sauna-atlas", {
          headers: { Authorization: `Bearer ${token}` },
          cache: "no-store"
        }),
        saunaState.worldMap ? Promise.resolve(null) : fetch("/data/world-map.json"),
        saunaState.chinaMap ? Promise.resolve(null) : fetch("/data/china-map.json")
      ]);

      if (atlasRes.status === 401) {
        clearCache();
        saunaState.error = "管理员会话已失效或密码已更新，请重新解锁管理员模式。";
        return false;
      }
      const atlasJson = await atlasRes.json();
      if (!atlasRes.ok || !atlasJson?.ok) {
        saunaState.error = atlasJson?.error || `加载失败（HTTP ${atlasRes.status}）`;
        return false;
      }

      if (wMapRes && wMapRes.ok) saunaState.worldMap = await wMapRes.json();
      if (cMapRes && cMapRes.ok) saunaState.chinaMap = await cMapRes.json();

      saunaState.data = atlasJson;
      saunaState.loaded = true;
      return true;
    } catch (e) {
      saunaState.error = e?.message || "网络异常，无法读取管理员地图数据";
      return false;
    } finally {
      saunaState.loading = false;
      triggerParentRender();
    }
  }

  function getMergedVenuesForCity(city) {
    const base = Array.isArray(city?.venues) ? city.venues : [];
    const custom = (saunaState.data?.customVenues || []).filter((cv) => cv.cityId === city.id);
    const overrides = saunaState.data?.overrides || {};
    return [...base, ...custom].map((v) => {
      const ov = overrides[v.id] || {};
      const effectiveStatus = ov.statusOverride || v.status || "verify_before_go";
      return {
        ...v,
        _override: ov,
        _status: effectiveStatus,
        _visited: Boolean(ov.visited),
        _bookmarked: Boolean(ov.bookmarked),
        _note: ov.note || ""
      };
    });
  }

  function getWorldCitiesFlat() {
    const countries = saunaState.data?.worldCountries || [];
    const list = [];
    for (const c of countries) {
      for (const ct of c.cities || []) {
        list.push({
          ...ct,
          region: "world",
          subRegion: "overseas",
          iso3: c.iso3,
          countryZh: c.countryZh,
          countryEn: c.countryEn,
          continent: c.continent,
          friendlyScore: c.friendlyScore,
          legalNote: c.legalNote
        });
      }
    }
    return list;
  }

  function getChinaCities() {
    return (saunaState.data?.chinaCities || []).map((ct) => ({
      ...ct,
      countryZh: ct.subRegion === "hmt" ? "港澳台" : "中国大陆",
      continent: "中国"
    }));
  }

  function matchesFilters(city) {
    if (saunaState.region === "world" && saunaState.continent !== "all" && city.continent !== saunaState.continent) {
      return false;
    }
    if (saunaState.region === "china" && saunaState.chinaSub !== "all" && city.subRegion !== saunaState.chinaSub) {
      return false;
    }

    const venues = getMergedVenuesForCity(city);
    const q = saunaState.query.trim().toLowerCase();

    if (saunaState.venueType !== "all") {
      if (!venues.some((v) => v.type === saunaState.venueType)) return false;
    }
    if (saunaState.personalFilter === "visited") {
      if (!venues.some((v) => v._visited)) return false;
    } else if (saunaState.personalFilter === "bookmarked") {
      if (!venues.some((v) => v._bookmarked)) return false;
    } else if (saunaState.personalFilter === "classic") {
      if (!venues.some((v) => v._status === "classic")) return false;
    } else if (saunaState.personalFilter === "verify_before_go") {
      if (!venues.some((v) => v._status === "verify_before_go")) return false;
    } else if (saunaState.personalFilter === "closed") {
      if (!venues.some((v) => v._status === "closed")) return false;
    }

    if (q) {
      const hay = [
        city.cityZh, city.cityEn, city.countryZh, city.countryEn, city.provZh, city.hub,
        city.cultureTip, city.safetyNote,
        ...venues.flatMap((v) => [v.name, v.localName, v.district, v.crowd, v.tips, v._note, ...(v.highlights || [])])
      ].filter(Boolean).join(" ").toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  }

  function getScoreColor(score) {
    if (score >= 88) return "#0F766E";
    if (score >= 70) return "#2563EB";
    if (score >= 55) return "#7C3AED";
    return "#B45309";
  }

  function getCityById(cityId) {
    if (!cityId) return null;
    const all = [...getWorldCitiesFlat(), ...getChinaCities()];
    return all.find((c) => c.id === cityId) || null;
  }

  function renderWorldMapSvg(filteredCities, opts = {}) {
    const wm = saunaState.worldMap;
    if (!wm || !Array.isArray(wm.countries)) {
      return `<div class="wt-sauna-map-empty">正在加载世界矢量底图...</div>`;
    }
    const forExport = Boolean(opts.forExport);
    const zCfg = forExport ? WORLD_ZOOMS.all : (WORLD_ZOOMS[saunaState.worldZoom] || WORLD_ZOOMS.all);
    const seaFill = opts.seaFill || "var(--wt-map-sea, #F1F5F9)";
    const baseLand = opts.landFill || "#E5E7EB";
    const borderStroke = opts.strokeColor || "#FFFFFF";
    const chinaLand = opts.chinaLandFill || "#D1D5DB";
    const includePrivate = forExport ? Boolean(opts.includePrivate) : true;
    const countryMeta = {};
    for (const c of saunaState.data?.worldCountries || []) {
      countryMeta[c.iso3] = c;
    }
    const activeCountryCounts = {};
    for (const ct of filteredCities) {
      activeCountryCounts[ct.iso3] = (activeCountryCounts[ct.iso3] || 0) + 1;
    }

    const countryPaths = wm.countries.map((geo) => {
      const iso3 = geo.iso3;
      const meta = countryMeta[iso3];
      const cnt = activeCountryCounts[iso3] || 0;
      const isChinaGeo = iso3 === "CHN" || iso3 === "TWN" || iso3 === "HKG" || iso3 === "MAC";
      let fill = baseLand;
      let stroke = borderStroke;
      let cls = "wt-sm-land";
      let title = geo.zh || geo.en || iso3;

      if (isChinaGeo) {
        fill = chinaLand;
        title = `${geo.zh || iso3}（已独立至「中国版」展示）`;
      } else if (meta && cnt > 0) {
        const base = getScoreColor(meta.friendlyScore);
        fill = base;
        cls += " active";
        title = `${meta.countryZh} · ${cnt}城 · 友好度 ${meta.friendlyScore}`;
      } else if (meta) {
        fill = "rgba(100,116,139,0.28)";
        title = `${meta.countryZh}（当前筛选下无匹配）`;
      }

      const firstCityId = meta?.cities?.[0]?.id || "";
      const clickAttr = (!forExport && !isChinaGeo && firstCityId)
        ? `onclick="window.FinHubTravelSauna.selectCity('${esc(firstCityId)}')"`
        : (!forExport && isChinaGeo ? `onclick="window.FinHubTravelSauna.setRegion('china')"` : "");

      return `<path d="${geo.d}" class="${cls}" fill="${fill}" fill-opacity="${meta && cnt > 0 ? "0.32" : "1"}" stroke="${stroke}" stroke-width="${meta && cnt > 0 ? "0.65" : "0.45"}" ${clickAttr}>${forExport ? "" : `<title>${esc(title)}</title>`}</path>`;
    }).join("");

    const markers = filteredCities.map((ct) => {
      const [x, y] = projectWorld(ct.lon, ct.lat);
      const venues = getMergedVenuesForCity(ct);
      const isSelected = !forExport && saunaState.selectedCityId === ct.id;
      const hasVisited = includePrivate && venues.some((v) => v._visited);
      const r = isSelected ? 6.2 : Math.min(5.2, 2.7 + venues.length * 0.7);
      const col = getScoreColor(ct.friendlyScore);
      const scaleFix = (forExport || saunaState.worldZoom === "all") ? 1 : 0.62;
      return `
        <g class="wt-sm-pin ${isSelected ? "selected" : ""}" ${forExport ? "" : `onclick="window.FinHubTravelSauna.selectCity('${esc(ct.id)}')"`}>
          ${isSelected ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 2.1 * scaleFix).toFixed(1)}" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="${(0.8 * scaleFix).toFixed(2)}" />` : ""}
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * scaleFix).toFixed(1)}" fill="${hasVisited ? "#16A34A" : col}" stroke="#FFFFFF" stroke-width="${(1.1 * scaleFix).toFixed(2)}" />
          ${forExport ? "" : `<title>${esc(`${ct.countryZh} · ${ct.cityZh} (${venues.length} 条档案)${hasVisited ? " · 已打卡" : ""}`)}</title>`}
        </g>
      `;
    }).join("");

    const extraAttrs = forExport ? `xmlns="http://www.w3.org/2000/svg" width="1920" height="940"` : `class="wt-sauna-svg" role="img" aria-label="全球同志桑拿与三温暖地图（海外版）"`;
    return `
      <svg ${extraAttrs} viewBox="${zCfg.vb}">
        <rect x="0" y="0" width="960" height="470" fill="${seaFill}" rx="6" />
        <g>${countryPaths}</g>
        <g>${markers}</g>
      </svg>
    `;
  }

  function renderChinaMapSvg(filteredCities, opts = {}) {
    const cm = saunaState.chinaMap;
    if (!cm || !Array.isArray(cm.provinces)) {
      return `<div class="wt-sauna-map-empty">正在加载中国矢量底图...</div>`;
    }
    const forExport = Boolean(opts.forExport);
    const zCfg = forExport ? CHINA_ZOOMS.all : (CHINA_ZOOMS[saunaState.chinaZoom] || CHINA_ZOOMS.all);
    const seaFill = opts.seaFill || "var(--wt-map-sea, #F1F5F9)";
    const baseLand = opts.landFill || "#E2E8F0";
    const hmtCol = opts.hmtColor || "#6D28D9";
    const mlCol = opts.mainlandColor || "#0F766E";
    const labelCol = opts.labelColor || "#0F172A";
    const labelStroke = opts.labelStroke || "rgba(255,255,255,0.88)";
    const borderStroke = opts.strokeColor || "#FFFFFF";
    const includePrivate = forExport ? Boolean(opts.includePrivate) : true;
    const hmtCodes = new Set(["710000", "810000", "820000"]);
    const provCounts = {};
    for (const ct of filteredCities) {
      provCounts[ct.provCode] = (provCounts[ct.provCode] || 0) + 1;
    }

    const provPaths = cm.provinces.map((p) => {
      const isHmt = hmtCodes.has(p.code);
      const cnt = provCounts[p.code] || 0;
      let fill = baseLand;
      let op = "0.78";
      if (isHmt) {
        fill = cnt > 0 ? hmtCol : "#C4B5FD";
        op = cnt > 0 ? "0.38" : "0.42";
      } else if (cnt > 0) {
        fill = mlCol;
        op = cnt >= 3 ? "0.36" : (cnt === 2 ? "0.28" : "0.2");
      }
      const firstCity = filteredCities.find((c) => c.provCode === p.code);
      const clickAttr = (!forExport && firstCity) ? `onclick="window.FinHubTravelSauna.selectCity('${esc(firstCity.id)}')"` : "";
      const tag = isHmt ? "港澳台专区" : "中国大陆";
      return `<path d="${p.d}" class="wt-sm-land ${cnt > 0 ? "active" : ""}" fill="${fill}" fill-opacity="${op}" stroke="${borderStroke}" stroke-width="0.9" ${clickAttr}>${forExport ? "" : `<title>${esc(`${p.zh}（${tag}）· ${cnt} 城`)}</title>`}</path>`;
    }).join("");

    const inset = Array.isArray(cm.insetBox) ? cm.insetBox : [778, 492, 160, 190];
    const markers = filteredCities.map((ct) => {
      const [x, y] = projectChina(ct.lon, ct.lat);
      const venues = getMergedVenuesForCity(ct);
      const isHmt = ct.subRegion === "hmt";
      const isSelected = !forExport && saunaState.selectedCityId === ct.id;
      const hasVisited = includePrivate && venues.some((v) => v._visited);
      const col = hasVisited ? "#16A34A" : (isHmt ? hmtCol : mlCol);
      const r = isSelected ? 7.5 : (ct.tier === "core" ? 5.8 : 4.4);
      const scaleFix = (forExport || saunaState.chinaZoom === "all") ? 1 : 0.65;
      const showLabel = ct.tier === "core" || isHmt || isSelected || (!forExport && saunaState.chinaZoom !== "all");
      const labelFill = isHmt ? (opts.dark ? "#DDD6FE" : "#4C1D95") : labelCol;
      const labelStyle = forExport
        ? `font-family="'PingFang SC','Microsoft YaHei',sans-serif" paint-order="stroke" stroke="${labelStroke}" stroke-width="2.4" stroke-linejoin="round"`
        : `class="wt-sm-label"`;
      return `
        <g class="wt-sm-pin ${isSelected ? "selected" : ""}" ${forExport ? "" : `onclick="window.FinHubTravelSauna.selectCity('${esc(ct.id)}')"`}>
          ${isSelected ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 2.1 * scaleFix).toFixed(1)}" fill="${col}" fill-opacity="0.2" stroke="${col}" stroke-width="${(1.1 * scaleFix).toFixed(2)}" />` : ""}
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * scaleFix).toFixed(1)}" fill="${col}" stroke="#FFFFFF" stroke-width="${(1.4 * scaleFix).toFixed(2)}" />
          ${showLabel ? `<text x="${(x + (r + 2.5) * scaleFix).toFixed(1)}" y="${(y + 3 * scaleFix).toFixed(1)}" font-size="${(10.8 * scaleFix).toFixed(1)}" font-weight="${isHmt || isSelected ? "800" : "700"}" fill="${labelFill}" ${labelStyle}>${esc(ct.cityZh)}</text>` : ""}
          ${forExport ? "" : `<title>${esc(`${ct.cityZh}（${isHmt ? "港澳台" : "大陆"} · ${venues.length} 条）${hasVisited ? " · 已打卡" : ""}`)}</title>`}
        </g>
      `;
    }).join("");

    const extraAttrs = forExport ? `xmlns="http://www.w3.org/2000/svg" width="1920" height="1400"` : `class="wt-sauna-svg" role="img" aria-label="中国同志桑拿与三温暖地图（港澳台与大陆分区）"`;
    return `
      <svg ${extraAttrs} viewBox="${zCfg.vb}">
        <rect x="0" y="0" width="960" height="700" fill="${seaFill}" rx="6" />
        <g>${provPaths}</g>
        ${cm.scsLand ? `<g><rect x="${inset[0]}" y="${inset[1]}" width="${inset[2]}" height="${inset[3]}" fill="${seaFill}" stroke="${opts.dark ? "#334155" : "#CBD5E1"}" stroke-width="1" rx="3" /><path d="${cm.scsLand}" fill="${opts.dark ? "#475569" : "#CBD5E1"}" stroke="${borderStroke}" stroke-width="0.4" />${cm.scsDash ? `<path d="${cm.scsDash}" fill="none" stroke="${opts.dark ? "#94A3B8" : "#64748B"}" stroke-width="0.9" stroke-dasharray="3,2" />` : ""}</g>` : ""}
        <g>${markers}</g>
      </svg>
    `;
  }

  function renderCityDrawer() {
    const city = getCityById(saunaState.selectedCityId);
    if (!city) {
      return `
        <div class="wt-sauna-drawer-empty">
          <strong>🗺 点击地图点位或下方城市卡片</strong>
          <span>即可查看街区、三温暖/桑拿档案、安全与礼仪提醒，并支持在线打卡、写私人笔记与新增场馆（Cloudflare KV 持久化）。</span>
        </div>
      `;
    }
    const meta = saunaState.data?.meta || {};
    const typeLabels = meta.typeLabels || {};
    const statusLabels = meta.statusLabels || {};
    const venues = getMergedVenuesForCity(city);
    const isHmt = city.subRegion === "hmt";
    const isChina = city.region === "china";

    return `
      <div class="wt-sauna-drawer">
        <div class="wt-sauna-drawer-head">
          <div>
            <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
              <strong style="font-size:17px;">${esc(city.cityZh)}</strong>
              <span class="mono" style="font-size:11px;color:var(--ink-muted);">${esc(city.cityEn)}</span>
              ${isChina
                ? `<span class="wt-sauna-region-pill ${isHmt ? "hmt" : "mainland"}">${isHmt ? "港澳台专区" : "中国大陆"}</span>`
                : `<span class="wt-sauna-region-pill world">${esc(city.countryZh)} · 友好 ${city.friendlyScore}分</span>`}
            </div>
            <div style="font-size:11.5px;color:var(--ink-secondary);margin-top:4px;">📍 核心街区：<strong>${esc(city.hub || "—")}</strong></div>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;">
            <button class="btn-mini" style="background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" onclick="window.FinHubTravelSauna.openPoster('city','${esc(city.id)}')">🖼 导出城市海报</button>
            <button class="btn-mini" style="background:#0F766E;color:#fff;border-color:#0F766E;font-weight:700;" onclick="window.FinHubTravelSauna.toggleAddForm()">${saunaState.addFormOpen ? "收起表单" : "＋ 新增场馆"}</button>
            <button class="btn-mini" onclick="window.FinHubTravelSauna.closeCity()">✕</button>
          </div>
        </div>

        <div class="wt-sauna-city-notes">
          ${city.peakTip ? `<div><strong>⏰ 高峰时段：</strong>${esc(city.peakTip)}</div>` : ""}
          ${city.cultureTip ? `<div><strong>♨ 文化特征：</strong>${esc(city.cultureTip)}</div>` : ""}
          ${city.safetyNote ? `<div class="wt-sauna-safety"><strong>🛡 安全/礼仪：</strong>${esc(city.safetyNote)}</div>` : ""}
          ${city.legalNote ? `<div><strong>⚖ 地区环境：</strong>${esc(city.legalNote)}</div>` : ""}
        </div>

        ${saunaState.addFormOpen ? `
          <form class="wt-sauna-add-form" onsubmit="window.FinHubTravelSauna.submitCustomVenue(event, '${esc(city.id)}')">
            <div style="font-size:12px;font-weight:700;margin-bottom:6px;">➕ 在「${esc(city.cityZh)}」新增管理员自定义场馆（存至 KV）</div>
            <div class="wt-sauna-form-grid">
              <input name="name" required placeholder="场馆名称 *" class="wt-sauna-inp" />
              <input name="localName" placeholder="当地名称（选填）" class="wt-sauna-inp" />
              <input name="district" placeholder="商圈/街区" class="wt-sauna-inp" />
              <select name="type" class="wt-sauna-inp">
                ${Object.entries(typeLabels).map(([k, info]) => `<option value="${k}">${esc(info.label)}</option>`).join("")}
              </select>
              <select name="status" class="wt-sauna-inp">
                <option value="active_known">知名活跃</option>
                <option value="classic">经典地标</option>
                <option value="verify_before_go">行前核实</option>
              </select>
              <select name="priceTier" class="wt-sauna-inp">
                <option value="$">$（平价）</option>
                <option value="$$" selected>$$（主流）</option>
                <option value="$$$">$$$（高端）</option>
              </select>
              <input name="crowd" placeholder="客群特征" class="wt-sauna-inp" />
              <input name="peakHours" placeholder="高峰时段" class="wt-sauna-inp" />
            </div>
            <input name="highlights" placeholder="亮点标签（用逗号或顿号分隔）" class="wt-sauna-inp" style="margin-top:6px;width:100%;" />
            <input name="tips" placeholder="入场礼仪 / 注意事项" class="wt-sauna-inp" style="margin-top:6px;width:100%;" />
            <div style="display:flex;justify-content:flex-end;gap:6px;margin-top:8px;">
              <button type="button" class="btn-mini" onclick="window.FinHubTravelSauna.toggleAddForm()">取消</button>
              <button type="submit" class="btn-mini" style="background:#B64336;color:#fff;border-color:#B64336;font-weight:700;" ${saunaState.saving ? "disabled" : ""}>保存到云端 KV</button>
            </div>
          </form>
        ` : ""}

        <div class="wt-sauna-venue-list">
          ${venues.map((v) => {
            const tInfo = typeLabels[v.type] || { label: v.type, color: "#475569" };
            const sInfo = v._status === "closed"
              ? { label: "已歇业", color: "#DC2626" }
              : (statusLabels[v._status] || { label: v._status, color: "#64748B" });
            const isEditingNote = saunaState.editingNoteVenueId === v.id;
            return `
              <div class="wt-sauna-venue-card ${v._visited ? "visited" : ""} ${v._status === "closed" ? "closed" : ""}">
                <div class="wt-sauna-venue-top">
                  <div>
                    <strong style="font-size:13.5px;">${esc(v.name)}</strong>
                    ${v.localName && v.localName !== v.name ? `<span class="mono" style="font-size:10.5px;color:var(--ink-muted);margin-left:5px;">${esc(v.localName)}</span>` : ""}
                    ${v.isCustom ? `<span class="wt-sauna-badge" style="background:#0F766E;">自定义</span>` : ""}
                  </div>
                  <div style="display:flex;gap:4px;flex-wrap:wrap;">
                    <span class="wt-sauna-badge" style="background:${tInfo.color};">${esc(tInfo.label)}</span>
                    <span class="wt-sauna-badge" style="background:${sInfo.color};">${esc(sInfo.label)}</span>
                    <span class="mono" style="font-size:10.5px;font-weight:700;padding:1px 5px;border-radius:3px;border:1px solid var(--border-hairline);">${esc(v.priceTier || "$$")}</span>
                  </div>
                </div>
                <div class="wt-sauna-venue-meta">
                  <span>📍 ${esc(v.district || "—")}</span>
                  <span>👥 ${esc(v.crowd || "多元")}</span>
                  <span>⏰ ${esc(v.peakHours || "—")}</span>
                </div>
                ${(v.highlights || []).length ? `<div class="wt-sauna-tags">${v.highlights.map((h) => `<span>${esc(h)}</span>`).join("")}</div>` : ""}
                ${v.tips ? `<div class="wt-sauna-tip">💡 ${esc(v.tips)}</div>` : ""}
                ${v._note && !isEditingNote ? `<div class="wt-sauna-priv-note">📝 管理员笔记：${esc(v._note)}</div>` : ""}
                <div class="wt-sauna-actions">
                  <button class="btn-mini ${v._visited ? "wt-sauna-btn-on" : ""}" onclick="window.FinHubTravelSauna.toggleFlag('${esc(v.id)}','visited')">${v._visited ? "✓ 已打卡" : "○ 打卡"}</button>
                  <button class="btn-mini ${v._bookmarked ? "wt-sauna-btn-star" : ""}" onclick="window.FinHubTravelSauna.toggleFlag('${esc(v.id)}','bookmarked')">${v._bookmarked ? "★ 已收藏" : "☆ 收藏"}</button>
                  <select class="wt-filter-select" style="padding:2px 6px;font-size:11px;" aria-label="覆盖营业状态" onchange="window.FinHubTravelSauna.setStatusOverride('${esc(v.id)}', this.value)">
                    <option value="" ${!v._override?.statusOverride ? "selected" : ""}>状态：默认</option>
                    <option value="classic" ${v._override?.statusOverride === "classic" ? "selected" : ""}>标记：经典地标</option>
                    <option value="active_known" ${v._override?.statusOverride === "active_known" ? "selected" : ""}>标记：知名活跃</option>
                    <option value="verify_before_go" ${v._override?.statusOverride === "verify_before_go" ? "selected" : ""}>标记：行前核实</option>
                    <option value="closed" ${v._override?.statusOverride === "closed" ? "selected" : ""}>标记：已歇业</option>
                  </select>
                  <button class="btn-mini" onclick="window.FinHubTravelSauna.openNoteEditor('${esc(v.id)}')">📝 ${v._note ? "改笔记" : "写笔记"}</button>
                  ${v.isCustom ? `<button class="btn-mini" style="color:#DC2626;" onclick="window.FinHubTravelSauna.deleteCustomVenue('${esc(v.id)}')">🗑 删除</button>` : ""}
                </div>
                ${isEditingNote ? `
                  <div class="wt-sauna-note-editor">
                    <textarea id="wt-sauna-note-ta-${esc(v.id)}" rows="2" placeholder="记录私人体验、真实收费、更新地址或避坑点..." class="wt-sauna-inp" style="width:100%;">${esc(v._note)}</textarea>
                    <div style="display:flex;justify-content:flex-end;gap:5px;margin-top:5px;">
                      <button class="btn-mini" onclick="window.FinHubTravelSauna.openNoteEditor('')">取消</button>
                      <button class="btn-mini" style="background:#24486E;color:#fff;border-color:#24486E;font-weight:700;" onclick="window.FinHubTravelSauna.saveNote('${esc(v.id)}')">保存笔记</button>
                    </div>
                  </div>
                ` : ""}
              </div>
            `;
          }).join("")}
        </div>
      </div>
    `;
  }

  function renderCityGridCard(city) {
    const venues = getMergedVenuesForCity(city);
    const isHmt = city.subRegion === "hmt";
    const isChina = city.region === "china";
    const isSelected = saunaState.selectedCityId === city.id;
    const visitedCnt = venues.filter((v) => v._visited).length;
    const bookmarkedCnt = venues.filter((v) => v._bookmarked).length;
    const accent = isChina ? (isHmt ? "#6D28D9" : "#0F766E") : getScoreColor(city.friendlyScore);
    return `
      <button class="wt-sauna-city-card ${isSelected ? "active" : ""}" style="border-left-color:${accent};" onclick="window.FinHubTravelSauna.selectCity('${esc(city.id)}')">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
          <strong style="font-size:13.5px;color:var(--ink-primary);">${esc(city.cityZh)}</strong>
          <span class="mono" style="font-size:10.5px;font-weight:700;color:${accent};">${isChina ? (isHmt ? "港澳台" : "大陆") : `友好 ${city.friendlyScore}`}</span>
        </div>
        <div style="font-size:10.5px;color:var(--ink-muted);margin-top:2px;">${esc(isChina ? (city.provZh || "") : (city.countryZh || ""))} · ${esc(city.cityEn)}</div>
        <div style="font-size:11px;color:var(--ink-secondary);margin-top:4px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">📍 ${esc(city.hub)}</div>
        <div class="mono" style="font-size:10px;color:var(--ink-muted);margin-top:4px;display:flex;gap:8px;flex-wrap:wrap;">
          <span>${venues.length} 条档案</span>
          ${visitedCnt ? `<span style="color:#15803D;font-weight:700;">✓ ${visitedCnt}</span>` : ""}
          ${bookmarkedCnt ? `<span style="color:#B45309;font-weight:700;">★ ${bookmarkedCnt}</span>` : ""}
        </div>
      </button>
    `;
  }

  function renderKpiBarHtml(stats, filteredCities, totalVisited) {
    return saunaState.region === "world" ? `
      <div class="wt-sauna-kpi"><span>海外覆盖国家</span><strong class="mono">${stats.worldCountries || 0}</strong></div>
      <div class="wt-sauna-kpi"><span>海外城市节点</span><strong class="mono">${stats.worldCities || 0}</strong></div>
      <div class="wt-sauna-kpi"><span>当前筛选命中</span><strong class="mono">${filteredCities.length} 城</strong></div>
      <div class="wt-sauna-kpi"><span>已打卡 / 自定义</span><strong class="mono">${totalVisited} / ${stats.customVenues || 0}</strong></div>
    ` : `
      <div class="wt-sauna-kpi" style="border-left:3px solid #6D28D9;"><span>港澳台专区</span><strong class="mono" style="color:#6D28D9;">${stats.chinaHmtCities || 0} 城 / ${stats.chinaHmtVenues || 0} 条</strong></div>
      <div class="wt-sauna-kpi" style="border-left:3px solid #0F766E;"><span>中国大陆专区</span><strong class="mono" style="color:#0F766E;">${stats.chinaMainlandCities || 0} 城 / ${stats.chinaMainlandVenues || 0} 条</strong></div>
      <div class="wt-sauna-kpi"><span>当前筛选命中</span><strong class="mono">${filteredCities.length} 城</strong></div>
      <div class="wt-sauna-kpi"><span>已打卡 / 自定义</span><strong class="mono">${totalVisited} / ${stats.customVenues || 0}</strong></div>
    `;
  }

  function renderGroupWrapHtml(filteredCities, hmtFiltered, mlFiltered) {
    if (saunaState.region === "china") {
      return `
        ${hmtFiltered.length ? `
          <div class="wt-sauna-group-title" style="color:#6D28D9;border-bottom-color:rgba(109,40,217,0.28);">
            🟣 港澳台专区（${hmtFiltered.length} 城）— 三温暖 / 港式大厦桑拿文化成熟
          </div>
          <div class="wt-sauna-city-grid">${hmtFiltered.map(renderCityGridCard).join("")}</div>
        ` : ""}
        ${mlFiltered.length ? `
          <div class="wt-sauna-group-title" style="color:#0F766E;border-bottom-color:rgba(15,118,110,0.28);margin-top:12px;">
            🟢 中国大陆专区（${mlFiltered.length} 城）— 商圈分布、大众汤泉与行前核实指引
          </div>
          <div class="wt-sauna-city-grid">${mlFiltered.map(renderCityGridCard).join("")}</div>
        ` : ""}
        ${!hmtFiltered.length && !mlFiltered.length ? `<div class="wt-sauna-map-empty">当前筛选无匹配城市</div>` : ""}
      `;
    }
    return `
      <div class="wt-sauna-group-title">🌐 海外城市档案索引（${filteredCities.length} 城）</div>
      ${filteredCities.length
        ? `<div class="wt-sauna-city-grid">${filteredCities.slice().sort((a, b) => (b.friendlyScore || 0) - (a.friendlyScore || 0)).map(renderCityGridCard).join("")}</div>`
        : `<div class="wt-sauna-map-empty">当前筛选无匹配城市</div>`}
    `;
  }

  function updateSearchResultsOnly() {
    if (typeof document === "undefined" || !saunaState.data) return;
    const stats = saunaState.data.stats || {};
    const allRegionCities = saunaState.region === "world" ? getWorldCitiesFlat() : getChinaCities();
    const filteredCities = allRegionCities.filter(matchesFilters);
    const hmtFiltered = saunaState.region === "china" ? filteredCities.filter((c) => c.subRegion === "hmt") : [];
    const mlFiltered = saunaState.region === "china" ? filteredCities.filter((c) => c.subRegion === "mainland") : [];
    const totalVisited = [...getWorldCitiesFlat(), ...getChinaCities()]
      .flatMap(getMergedVenuesForCity)
      .filter((v) => v._visited).length;

    const kpiEl = document.getElementById("wt-sauna-kpi-bar");
    if (kpiEl) kpiEl.innerHTML = renderKpiBarHtml(stats, filteredCities, totalVisited);

    const mapEl = document.getElementById("wt-sauna-map-inner");
    if (mapEl) mapEl.innerHTML = saunaState.region === "world" ? renderWorldMapSvg(filteredCities) : renderChinaMapSvg(filteredCities);

    const grpEl = document.getElementById("wt-sauna-group-wrap");
    if (grpEl) grpEl.innerHTML = renderGroupWrapHtml(filteredCities, hmtFiltered, mlFiltered);

    const clearBtn = document.getElementById("wt-sauna-clear-btn");
    if (clearBtn) clearBtn.style.display = saunaState.query.trim() ? "inline-flex" : "none";
  }

  async function fetchPridePostersIfNeeded() {
    if (!isAdminActive() || !saunaState.data?.pride2027Pack) return;
    const token = getAuthToken();
    const list = saunaState.data.pride2027Pack.posters || [];
    for (const p of list) {
      if (saunaState.prideBlobUrls[p.slug] || saunaState.prideLoading[p.slug] || saunaState.prideErrors[p.slug]) continue;
      saunaState.prideLoading[p.slug] = true;
      fetch(`/api/travel/pride-poster/${encodeURIComponent(p.slug)}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: "no-store"
      })
        .then(async (res) => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const blob = await res.blob();
          if (!isAdminActive()) return;
          saunaState.prideBlobUrls[p.slug] = URL.createObjectURL(blob);
        })
        .catch((err) => {
          saunaState.prideErrors[p.slug] = err?.message || "加载失败";
        })
        .finally(() => {
          saunaState.prideLoading[p.slug] = false;
          triggerParentRender();
        });
    }
  }

  function renderLightboxDom() {
    if (typeof document === "undefined") return;
    let lb = document.getElementById("wt-pride-lightbox");
    const slug = saunaState.lightboxSlug;
    if (!slug || !isAdminActive()) {
      if (lb) lb.remove();
      return;
    }
    const pack = saunaState.data?.pride2027Pack;
    const item = (pack?.posters || []).find((x) => x.slug === slug);
    const url = saunaState.prideBlobUrls[slug];
    if (!item || !url) {
      if (lb) lb.remove();
      return;
    }
    if (!lb) {
      lb = document.createElement("div");
      lb.id = "wt-pride-lightbox";
      lb.className = "wt-sauna-modal-backdrop";
      document.body.appendChild(lb);
    }
    lb.innerHTML = `
      <div class="wt-sauna-modal-box" style="max-width:760px;">
        <div class="wt-sauna-modal-head">
          <div>
            <strong>${esc(item.title)}</strong>
            <span class="mono" style="font-size:11px;color:var(--ink-muted);margin-left:8px;">P${item.page}/6 · 3:4 微信贴图标准版</span>
          </div>
          <div style="display:flex;gap:6px;">
            <a class="btn-mini" style="background:#B64336;color:#fff;border-color:#B64336;font-weight:700;text-decoration:none;" href="${esc(url)}" download="${esc(item.slug)}.webp">⬇ 下载图片</a>
            <button class="btn-mini" onclick="window.FinHubTravelSauna.closeLightbox()">✕ 关闭</button>
          </div>
        </div>
        <div style="padding:14px;display:flex;justify-content:center;background:var(--bg-canvas);">
          <img src="${esc(url)}" alt="${esc(item.title)}" style="max-height:74vh;width:auto;border-radius:8px;box-shadow:0 10px 28px rgba(0,0,0,0.22);" />
        </div>
      </div>
    `;
  }

  function renderAdminSubtabsHtml() {
    return `
      <div class="wt-subtabs" style="margin-bottom:2px;">
        <button class="wt-subtab-btn ${saunaState.viewTab === "map" ? "active" : ""}" style="${saunaState.viewTab === "map" ? "background:#6D28D9;color:#fff;border-color:#6D28D9;" : ""}" onclick="window.FinHubTravelSauna.setViewTab('map')">🗺 全球与中国三温暖地图</button>
        <button class="wt-subtab-btn ${saunaState.viewTab === "pride" ? "active" : ""}" style="${saunaState.viewTab === "pride" ? "background:#B64336;color:#fff;border-color:#B64336;" : ""}" onclick="window.FinHubTravelSauna.setViewTab('pride')">🏳️‍🌈 友好国家 Top 12 & 2027 骄傲月日历（6张组图）</button>
      </div>
    `;
  }

  function renderPrideAndFriendlyTab() {
    fetchPridePostersIfNeeded();
    const pack = saunaState.data?.pride2027Pack || { posters: [], schedule: [] };
    const friendly = saunaState.data?.lgbtqFriendly || [];
    const classic = saunaState.data?.prideCalendar || [];

    return `
      <div class="wt-sauna-wrap">
        <div class="wt-sauna-head" style="border-left-color:#B64336;">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:15.5px;">🏳️‍🌈 《2027 全年全球骄傲月大游行日历》& 全球友好国家 Top 12</strong>
              <span class="wt-sauna-admin-pill">ADMIN ONLY</span>
            </div>
            <div style="font-size:11px;color:var(--ink-secondary);margin-top:3px;">${esc(pack.subtitle || "已全部迁移至服务端鉴权下发，普通访客与 Pro 会员不可见。")}</div>
          </div>
          <button class="btn-mini" style="background:#24486E;color:#fff;border-color:#24486E;font-weight:700;" onclick="window.FinHubTravelSauna.copyPrideCaption()">📋 复制发布标题与标签</button>
        </div>

        ${renderAdminSubtabsHtml()}

        <div class="wt-pride-gallery-grid">
          ${(pack.posters || []).map((p) => {
            const url = saunaState.prideBlobUrls[p.slug];
            const err = saunaState.prideErrors[p.slug];
            return `
              <div class="wt-pride-card">
                <div class="wt-pride-img-wrap" ${url ? `onclick="window.FinHubTravelSauna.openLightbox('${esc(p.slug)}')"` : ""}>
                  ${url
                    ? `<img src="${esc(url)}" alt="${esc(p.title)}" class="wt-pride-img" />`
                    : (err
                      ? `<div class="wt-pride-placeholder">⚠️ 图片未加载（${esc(err)}）</div>`
                      : `<div class="wt-pride-placeholder">⏳ 鉴权读取中...</div>`)}
                  <span class="wt-pride-page-badge">P${p.page} / 6</span>
                </div>
                <div class="wt-pride-meta">
                  <strong>${esc(p.title)}</strong>
                  <span>${esc(p.caption)}</span>
                  ${url ? `<div style="display:flex;gap:5px;margin-top:4px;"><button class="btn-mini" onclick="window.FinHubTravelSauna.openLightbox('${esc(p.slug)}')">🔍 放大</button><a class="btn-mini" style="text-decoration:none;" href="${esc(url)}" download="${esc(p.slug)}.webp">⬇ 下载</a></div>` : ""}
                </div>
              </div>
            `;
          }).join("")}
        </div>

        <div class="wt-sauna-group-wrap">
          <div class="wt-sauna-group-title" style="color:#B64336;border-bottom-color:rgba(182,67,54,0.28);">
            📅 2027 全年全球骄傲月大游行日程核验表（区分已确认与按传统惯例预计）
          </div>
          <div class="wt-table-wrap">
            <table class="wt-table">
              <thead>
                <tr><th>季度</th><th>城市</th><th>日期</th><th>状态</th><th>说明</th></tr>
              </thead>
              <tbody>
                ${(pack.schedule || []).map((row) => `
                  <tr>
                    <td class="mono"><strong>${esc(row.quarter)}</strong></td>
                    <td><strong>${esc(row.city)}</strong></td>
                    <td class="mono">${esc(row.date)}</td>
                    <td><span class="wt-sauna-badge" style="background:${row.status === "confirmed" ? "#15803D" : "#B45309"};">${row.status === "confirmed" ? "已确认" : "惯例预计"}</span></td>
                    <td>${esc(row.note)}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="wt-sauna-group-wrap">
          <div class="wt-sauna-group-title" style="color:#6D28D9;border-bottom-color:rgba(109,40,217,0.28);">
            🌍 全球同志友好国家 / 地区 Top 12（仅管理员可见）
          </div>
          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:8px;">
            ${friendly.map((g) => `
              <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-left:3px solid #6D28D9;border-radius:5px;padding:9px 11px;">
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <strong style="font-size:14px;">#${g.rank} ${esc(g.zh)}</strong>
                  <span class="mono" style="font-size:11px;font-weight:700;padding:1px 6px;border-radius:3px;background:rgba(46,107,94,0.12);color:#2E6B5E;">友好 ${g.score}分 · 安全:${esc(g.safety)}</span>
                </div>
                <div style="font-size:11px;color:#24486E;font-weight:600;margin-top:4px;">⚖ ${esc(g.legal)}</div>
                <div style="font-size:11px;color:var(--ink-secondary);margin-top:3px;">📍 地标街区：${esc(g.hub)}</div>
                <div style="font-size:11px;color:var(--ink-muted);margin-top:3px;">${esc(g.note)}</div>
              </div>
            `).join("")}
          </div>
        </div>

        ${classic.length ? `
          <div class="wt-sauna-group-wrap">
            <div class="wt-sauna-group-title">🎉 经典骄傲月游行亮点速览</div>
            <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px;">
              ${classic.map((p) => `
                <div style="background:var(--bg-canvas);border:1px solid var(--border-hairline);border-radius:5px;padding:9px 11px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:3px;">
                    <span class="mono" style="background:#B64336;color:#fff;font-size:10.5px;font-weight:700;padding:1px 7px;border-radius:3px;">${esc(p.month)} · ${esc(p.city)}</span>
                    <span class="mono" style="font-size:10.5px;color:var(--ink-muted);">${esc(p.scale)}</span>
                  </div>
                  <strong style="font-size:12.5px;">${esc(p.event)}</strong>
                  <div style="font-size:11px;color:var(--ink-secondary);margin-top:3px;line-height:1.45;">${esc(p.highlight)}</div>
                </div>
              `).join("")}
            </div>
          </div>
        ` : ""}
      </div>
    `;
  }

  function render() {
    if (!isAdminActive()) {
      clearCache();
      return `<div class="wt-sauna-locked">🔒 仅限管理员权限访问。请先在右上角或账户中心解锁管理员模式。</div>`;
    }
    if (!saunaState.loaded && !saunaState.error) {
      ensureLoaded();
      return `<div class="wt-sauna-locked">⏳ 正在通过管理员令牌校验并加载全球多元旅行档案...</div>`;
    }
    if (saunaState.error) {
      return `
        <div class="wt-sauna-locked" style="border-color:#DC2626;color:#991B1B;">
          <div>⚠️ ${esc(saunaState.error)}</div>
          <button class="btn-mini" style="margin-top:8px;" onclick="window.FinHubTravelSauna.reload()">重新加载</button>
        </div>
      `;
    }
    if (saunaState.viewTab === "pride") {
      return renderPrideAndFriendlyTab();
    }

    const stats = saunaState.data?.stats || {};
    const meta = saunaState.data?.meta || {};
    const allRegionCities = saunaState.region === "world" ? getWorldCitiesFlat() : getChinaCities();
    const filteredCities = allRegionCities.filter(matchesFilters);
    const continents = ["all", ...new Set(getWorldCitiesFlat().map((c) => c.continent))];
    const zoomDict = saunaState.region === "world" ? WORLD_ZOOMS : CHINA_ZOOMS;
    const activeZoom = saunaState.region === "world" ? saunaState.worldZoom : saunaState.chinaZoom;

    const hmtFiltered = saunaState.region === "china" ? filteredCities.filter((c) => c.subRegion === "hmt") : [];
    const mlFiltered = saunaState.region === "china" ? filteredCities.filter((c) => c.subRegion === "mainland") : [];

    const totalVisited = [...getWorldCitiesFlat(), ...getChinaCities()]
      .flatMap(getMergedVenuesForCity)
      .filter((v) => v._visited).length;

    return `
      <div class="wt-sauna-wrap">
        <div class="wt-sauna-head">
          <div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <strong style="font-size:15.5px;">🔒 全球同志桑拿 / 三温暖地图</strong>
              <span class="wt-sauna-admin-pill">ADMIN ONLY</span>
              <span class="mono" style="font-size:10.5px;color:var(--ink-muted);">v${esc(meta.version || "2026.12")}</span>
            </div>
            <div style="font-size:11px;color:var(--ink-secondary);margin-top:3px;">服务端鉴权下发（数据不落地静态目录），支持世界/中国严格区分与 KV 在线打卡笔记。</div>
          </div>
          <div class="wt-sauna-region-switch">
            <button class="wt-sauna-rbtn ${saunaState.region === "world" ? "active" : ""}" onclick="window.FinHubTravelSauna.setRegion('world')">
              🌍 世界版（海外 ${stats.worldCountries || 0}国 / ${stats.worldCities || 0}城）
            </button>
            <button class="wt-sauna-rbtn china ${saunaState.region === "china" ? "active" : ""}" onclick="window.FinHubTravelSauna.setRegion('china')">
              🇨🇳 中国版（港澳台 ${stats.chinaHmtCities || 0}城 · 大陆 ${stats.chinaMainlandCities || 0}城）
            </button>
            <button class="wt-sauna-rbtn wt-sauna-export-btn" onclick="window.FinHubTravelSauna.openPoster('global')">
              🖼 导出全局海报
            </button>
          </div>
        </div>

        ${renderAdminSubtabsHtml()}

        <div id="wt-sauna-kpi-bar" class="wt-sauna-kpi-bar">
          ${renderKpiBarHtml(stats, filteredCities, totalVisited)}
        </div>

        <div class="wt-sauna-toolbar">
          <div class="wt-sauna-search-wrap">
            <input id="wt-sauna-search-inp" class="wt-sauna-search" type="text" autocomplete="off"
              placeholder="🔍 搜城市、国家、街区、场馆名或备注（支持中文输入）..."
              value="${esc(saunaState.query)}"
              oncompositionstart="window.FinHubTravelSauna.onSearchCompStart()"
              oncompositionend="window.FinHubTravelSauna.onSearchCompEnd(this.value)"
              oninput="window.FinHubTravelSauna.onSearch(this.value, event)" />
            <button id="wt-sauna-clear-btn" class="wt-sauna-search-clear" type="button" title="清空搜索"
              style="display:${saunaState.query.trim() ? "inline-flex" : "none"};"
              onclick="window.FinHubTravelSauna.clearSearch()">✕</button>
          </div>
          ${saunaState.region === "world" ? `
            <select class="wt-filter-select" onchange="window.FinHubTravelSauna.setFilter('continent', this.value)">
              ${continents.map((c) => `<option value="${esc(c)}" ${saunaState.continent === c ? "selected" : ""}>${c === "all" ? "全部大洲" : esc(c)}</option>`).join("")}
            </select>
          ` : `
            <div class="wt-subtabs">
              <button class="wt-subtab-btn ${saunaState.chinaSub === "all" ? "active" : ""}" onclick="window.FinHubTravelSauna.setFilter('chinaSub','all')">全部中国</button>
              <button class="wt-subtab-btn ${saunaState.chinaSub === "hmt" ? "active" : ""}" style="${saunaState.chinaSub === "hmt" ? "background:#6D28D9;color:#fff;border-color:#6D28D9;" : ""}" onclick="window.FinHubTravelSauna.setFilter('chinaSub','hmt')">港澳台 (${stats.chinaHmtCities || 0})</button>
              <button class="wt-subtab-btn ${saunaState.chinaSub === "mainland" ? "active" : ""}" style="${saunaState.chinaSub === "mainland" ? "background:#0F766E;color:#fff;border-color:#0F766E;" : ""}" onclick="window.FinHubTravelSauna.setFilter('chinaSub','mainland')">中国大陆 (${stats.chinaMainlandCities || 0})</button>
            </div>
          `}
          <select class="wt-filter-select" onchange="window.FinHubTravelSauna.setFilter('venueType', this.value)">
            <option value="all" ${saunaState.venueType === "all" ? "selected" : ""}>全部业态</option>
            ${Object.entries(meta.typeLabels || {}).map(([k, info]) => `<option value="${k}" ${saunaState.venueType === k ? "selected" : ""}>${esc(info.label)}</option>`).join("")}
          </select>
          <select class="wt-filter-select" onchange="window.FinHubTravelSauna.setFilter('personalFilter', this.value)">
            <option value="all" ${saunaState.personalFilter === "all" ? "selected" : ""}>全部状态</option>
            <option value="classic" ${saunaState.personalFilter === "classic" ? "selected" : ""}>经典地标</option>
            <option value="verify_before_go" ${saunaState.personalFilter === "verify_before_go" ? "selected" : ""}>行前核实</option>
            <option value="visited" ${saunaState.personalFilter === "visited" ? "selected" : ""}>✓ 已打卡</option>
            <option value="bookmarked" ${saunaState.personalFilter === "bookmarked" ? "selected" : ""}>★ 已收藏</option>
            <option value="closed" ${saunaState.personalFilter === "closed" ? "selected" : ""}>已歇业</option>
          </select>
          ${saunaState.query || saunaState.venueType !== "all" || saunaState.personalFilter !== "all" || saunaState.continent !== "all" || saunaState.chinaSub !== "all"
            ? `<button class="btn-mini" onclick="window.FinHubTravelSauna.resetFilters()">重置筛选</button>` : ""}
        </div>

        <div class="wt-sauna-stage">
          <div class="wt-sauna-map-box">
            <div class="wt-sauna-zoom-bar">
              ${Object.entries(zoomDict).map(([k, z]) => `
                <button class="wt-chip ${activeZoom === k ? "active" : ""}" onclick="window.FinHubTravelSauna.setZoom('${k}')">${esc(z.label)}</button>
              `).join("")}
              <span class="wt-sauna-legend">
                ${saunaState.region === "world"
                  ? `<i style="background:#0F766E"></i>极友好(≥88) <i style="background:#2563EB"></i>友好(70–87) <i style="background:#B45309"></i>注意低调(&lt;55) <i style="background:#16A34A"></i>已打卡`
                  : `<i style="background:#6D28D9"></i>港澳台专区 <i style="background:#0F766E"></i>中国大陆专区 <i style="background:#16A34A"></i>已打卡`}
              </span>
            </div>
            <div id="wt-sauna-map-inner">
              ${saunaState.region === "world" ? renderWorldMapSvg(filteredCities) : renderChinaMapSvg(filteredCities)}
            </div>
          </div>
          <div class="wt-sauna-drawer-wrap">
            ${renderCityDrawer()}
          </div>
        </div>

        <div id="wt-sauna-group-wrap" class="wt-sauna-group-wrap">
          ${renderGroupWrapHtml(filteredCities, hmtFiltered, mlFiltered)}
        </div>

        <div class="wt-sauna-disclaimer">
          <strong>ℹ️ 事实性与安全提示：</strong>${esc(meta.disclaimer || "")}
          ${saunaState.data?.kvAvailable === false ? `<span style="color:#B45309;font-weight:700;">（当前环境未绑定 MARKET_KV，打卡/笔记暂不可云端持久化）</span>` : ""}
        </div>
      </div>
    `;
  }

  async function putOverride(venueId, patch) {
    if (!isAdminActive()) return;
    saunaState.saving = true;
    try {
      const res = await fetch("/api/travel/sauna-overrides", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify({ venueId, ...patch })
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        toast(`保存失败：${json?.error || res.status}`);
        return;
      }
      if (saunaState.data) saunaState.data.overrides = json.overrides || {};
      toast("已同步至云端 KV");
    } catch (e) {
      toast(`保存异常：${e?.message || "网络错误"}`);
    } finally {
      saunaState.saving = false;
      triggerParentRender();
    }
  }

  function toggleFlag(venueId, field) {
    const prev = saunaState.data?.overrides?.[venueId] || {};
    putOverride(venueId, { [field]: !prev[field] });
  }

  function setStatusOverride(venueId, val) {
    putOverride(venueId, { statusOverride: val || "" });
  }

  function openNoteEditor(venueId) {
    saunaState.editingNoteVenueId = venueId || "";
    triggerParentRender();
  }

  function saveNote(venueId) {
    const el = document.getElementById(`wt-sauna-note-ta-${venueId}`);
    const note = el ? el.value : "";
    saunaState.editingNoteVenueId = "";
    putOverride(venueId, { note });
  }

  async function submitCustomVenue(evt, cityId) {
    evt.preventDefault();
    if (!isAdminActive()) return;
    const form = evt.target;
    const fd = new FormData(form);
    const payload = {
      cityId,
      name: fd.get("name"),
      localName: fd.get("localName"),
      district: fd.get("district"),
      type: fd.get("type"),
      status: fd.get("status"),
      priceTier: fd.get("priceTier"),
      crowd: fd.get("crowd"),
      peakHours: fd.get("peakHours"),
      highlights: fd.get("highlights"),
      tips: fd.get("tips")
    };
    saunaState.saving = true;
    try {
      const res = await fetch("/api/travel/sauna-custom-venue", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify(payload)
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        toast(`新增失败：${json?.error || res.status}`);
        return;
      }
      if (saunaState.data) {
        saunaState.data.customVenues = json.customVenues || [];
        if (saunaState.data.stats) saunaState.data.stats.customVenues = saunaState.data.customVenues.length;
      }
      saunaState.addFormOpen = false;
      toast(`已新增自定义场馆：${payload.name}`);
    } catch (e) {
      toast(`新增异常：${e?.message || "网络错误"}`);
    } finally {
      saunaState.saving = false;
      triggerParentRender();
    }
  }

  async function deleteCustomVenue(venueId) {
    if (!isAdminActive()) return;
    if (typeof window.confirm === "function" && !window.confirm("确定删除该自定义场馆？")) return;
    saunaState.saving = true;
    try {
      const res = await fetch(`/api/travel/sauna-custom-venue?id=${encodeURIComponent(venueId)}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${getAuthToken()}` }
      });
      const json = await res.json();
      if (!res.ok || !json?.ok) {
        toast(`删除失败：${json?.error || res.status}`);
        return;
      }
      if (saunaState.data) {
        saunaState.data.customVenues = json.customVenues || [];
        if (saunaState.data.stats) saunaState.data.stats.customVenues = saunaState.data.customVenues.length;
      }
      toast("已删除自定义场馆");
    } catch (e) {
      toast(`删除异常：${e?.message || "网络错误"}`);
    } finally {
      saunaState.saving = false;
      triggerParentRender();
    }
  }

  // ======================== 高清海报导出（全局 + 单城） ========================
  const POSTER_FONT = "'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', 'Noto Sans SC', system-ui, sans-serif";

  function roundRect(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function fitLine(ctx, text, maxW) {
    const s = String(text || "");
    if (ctx.measureText(s).width <= maxW) return s;
    let lo = 0, hi = s.length;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (ctx.measureText(s.slice(0, mid) + "…").width <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return s.slice(0, Math.max(1, lo)) + "…";
  }

  function wrapLines(ctx, text, maxW, maxLines = 2) {
    const chars = Array.from(String(text || ""));
    const lines = [];
    let cur = "";
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      if (ch === "\n") {
        lines.push(cur);
        cur = "";
        if (lines.length === maxLines) break;
        continue;
      }
      const next = cur + ch;
      if (ctx.measureText(next).width > maxW && cur) {
        lines.push(cur);
        cur = ch;
        if (lines.length === maxLines - 1) {
          const rest = cur + chars.slice(i + 1).join("");
          lines.push(fitLine(ctx, rest, maxW));
          return lines;
        }
      } else {
        cur = next;
      }
    }
    if (cur && lines.length < maxLines) lines.push(cur);
    return lines;
  }

  function loadSvgAsImage(svgMarkup) {
    return new Promise((resolve) => {
      try {
        const blob = new Blob([svgMarkup], { type: "image/svg+xml;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const img = new Image();
        img.onload = () => {
          URL.revokeObjectURL(url);
          resolve(img);
        };
        img.onerror = () => {
          URL.revokeObjectURL(url);
          resolve(null);
        };
        img.src = url;
      } catch {
        resolve(null);
      }
    });
  }

  function getPosterDims() {
    return posterState.aspect === "16:9" ? { w: 1600, h: 900 } : { w: 1080, h: 1440 };
  }

  function drawPosterHeader(ctx, t, W, pad, kicker, title, sub, badgeText, badgeCol) {
    // Top accent bar
    ctx.fillStyle = t.hmt;
    ctx.fillRect(0, 0, W * 0.5, 8);
    ctx.fillStyle = t.mainland;
    ctx.fillRect(W * 0.5, 0, W * 0.5, 8);

    ctx.fillStyle = t.muted;
    ctx.font = `700 18px ${POSTER_FONT}`;
    ctx.fillText(kicker, pad, 56);

    // Badge on right
    if (badgeText) {
      ctx.font = `800 16px ${POSTER_FONT}`;
      const bw = ctx.measureText(badgeText).width + 24;
      roundRect(ctx, W - pad - bw, 36, bw, 30, 6);
      ctx.fillStyle = badgeCol;
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(badgeText, W - pad - bw + 12, 57);
    }

    ctx.fillStyle = t.ink;
    ctx.font = `900 ${posterState.aspect === "16:9" ? 40 : 48}px ${POSTER_FONT}`;
    ctx.fillText(fitLine(ctx, title, W - pad * 2), pad, posterState.aspect === "16:9" ? 106 : 118);

    ctx.fillStyle = t.sub;
    ctx.font = `500 ${posterState.aspect === "16:9" ? 19 : 21}px ${POSTER_FONT}`;
    ctx.fillText(fitLine(ctx, sub, W - pad * 2), pad, posterState.aspect === "16:9" ? 138 : 154);

    // Divider
    ctx.strokeStyle = t.line;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pad, posterState.aspect === "16:9" ? 156 : 176);
    ctx.lineTo(W - pad, posterState.aspect === "16:9" ? 156 : 176);
    ctx.stroke();

    return posterState.aspect === "16:9" ? 174 : 198;
  }

  function drawPosterFooter(ctx, t, W, H, pad, disclaimer) {
    const fy = H - 72;
    ctx.strokeStyle = t.line;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad, fy - 12);
    ctx.lineTo(W - pad, fy - 12);
    ctx.stroke();

    ctx.fillStyle = t.muted;
    ctx.font = `500 13.5px ${POSTER_FONT}`;
    const dLines = wrapLines(ctx, disclaimer, W - pad * 2 - 220, 2);
    dLines.forEach((ln, idx) => ctx.fillText(ln, pad, fy + 12 + idx * 19));

    ctx.textAlign = "right";
    ctx.fillStyle = t.ink;
    ctx.font = `800 16px ${POSTER_FONT}`;
    ctx.fillText("By DAVYLAB", W - pad, fy + 14);
    ctx.fillStyle = t.muted;
    ctx.font = `600 12px ${POSTER_FONT}`;
    ctx.fillText(`ADMIN ARCHIVE · v${saunaState.data?.meta?.version || "2026.12"}`, W - pad, fy + 33);
    ctx.textAlign = "left";
  }

  async function drawGlobalPoster(ctx, t, W, H, scale) {
    const pad = posterState.aspect === "16:9" ? 44 : 52;
    const isChina = posterState.region === "china";
    const stats = saunaState.data?.stats || {};
    const cities = isChina ? getChinaCities() : getWorldCitiesFlat();

    const kicker = isChina
      ? "CHINA BATHHOUSE & SAUNA ATLAS · 分区图谱"
      : "GLOBAL GAY SAUNA & BATHHOUSE ATLAS · 海外全景";
    const title = isChina
      ? "中国同志桑拿 / 三温暖地图"
      : "全球同志桑拿 / 三温暖地图（海外版）";
    const sub = isChina
      ? `港澳台（${stats.chinaHmtCities || 0}城）与中国大陆（${stats.chinaMainlandCities || 0}城）严格分色展示 · 不虚构门牌号`
      : `覆盖 ${stats.worldCountries || 0} 个同志友好国家/地区、${stats.worldCities || 0} 座核心城市（中国已独立分篇）`;

    let y = drawPosterHeader(ctx, t, W, pad, kicker, title, sub, isChina ? "中国双区版" : "全球海外版", isChina ? t.hmt : t.mainland);

    const kpiItems = isChina
      ? [
          ["港澳台城市", `${stats.chinaHmtCities || 0} 城`, t.hmt],
          ["港澳台档案", `${stats.chinaHmtVenues || 0} 条`, t.hmt],
          ["中国大陆城市", `${stats.chinaMainlandCities || 0} 城`, t.mainland],
          ["中国大陆档案", `${stats.chinaMainlandVenues || 0} 条`, t.mainland]
        ]
      : [
          ["海外国家/地区", `${stats.worldCountries || 0}`, t.mainland],
          ["海外城市节点", `${stats.worldCities || 0}`, t.mainland],
          ["精选场馆档案", `${stats.worldVenues || 0}+`, t.accent],
          ["高友好度(≥88)", `${(saunaState.data?.worldCountries || []).filter((c) => c.friendlyScore >= 88).length} 国`, t.gold]
        ];

    const svgOpts = {
      forExport: true,
      dark: t.dark,
      seaFill: t.sea,
      landFill: t.land,
      chinaLandFill: t.dark ? "#1E293B" : "#CBD5E1",
      strokeColor: t.dark ? "#0B1628" : "#FFFFFF",
      hmtColor: t.hmt,
      mainlandColor: t.mainland,
      labelColor: t.ink,
      labelStroke: t.dark ? "rgba(11,22,40,0.88)" : "rgba(255,255,255,0.92)",
      includePrivate: posterState.includePrivate
    };
    const svgStr = isChina ? renderChinaMapSvg(cities, svgOpts) : renderWorldMapSvg(cities, svgOpts);
    const mapImg = await loadSvgAsImage(svgStr);

    if (posterState.aspect === "16:9") {
      // Split layout: left map, right KPI + city directory
      const mapW = 920;
      const mapH = H - y - 102;
      roundRect(ctx, pad, y, mapW, mapH, 14);
      ctx.fillStyle = t.card;
      ctx.fill();
      ctx.strokeStyle = t.line;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (mapImg) {
        const aspect = isChina ? 960 / 700 : 960 / 470;
        let dw = mapW - 24;
        let dh = dw / aspect;
        if (dh > mapH - 54) {
          dh = mapH - 54;
          dw = dh * aspect;
        }
        ctx.drawImage(mapImg, pad + (mapW - dw) / 2, y + 14 + (mapH - 54 - dh) / 2, dw, dh);
      }
      // Map legend strip
      ctx.font = `600 13.5px ${POSTER_FONT}`;
      const legText = isChina
        ? "🟣 港澳台专区（三温暖 / 港式大厦桑拿）   🟢 中国大陆专区（商圈与行前核实指引）"
        : "🟢 极友好 (≥88)   🔵 友好 (70–87)   🟣 适中 (55–69)   🟠 需低调 (<55)";
      ctx.fillStyle = t.sub;
      ctx.fillText(legText, pad + 20, y + mapH - 16);

      // Right column: KPI 2x2 + top cities
      const rx = pad + mapW + 24;
      const rw = W - pad - rx;
      const kw = (rw - 12) / 2;
      kpiItems.forEach(([lbl, val, col], idx) => {
        const cx = rx + (idx % 2) * (kw + 12);
        const cy = y + Math.floor(idx / 2) * 86;
        roundRect(ctx, cx, cy, kw, 76, 10);
        ctx.fillStyle = t.card;
        ctx.fill();
        ctx.fillStyle = col;
        ctx.fillRect(cx, cy + 12, 4, 52);
        ctx.fillStyle = t.muted;
        ctx.font = `600 13px ${POSTER_FONT}`;
        ctx.fillText(lbl, cx + 16, cy + 28);
        ctx.fillStyle = col;
        ctx.font = `900 28px ${POSTER_FONT}`;
        ctx.fillText(val, cx + 16, cy + 60);
      });

      const listY = y + 186;
      const listH = H - listY - 102;
      roundRect(ctx, rx, listY, rw, listH, 12);
      ctx.fillStyle = t.card;
      ctx.fill();
      ctx.strokeStyle = t.line;
      ctx.stroke();

      if (isChina) {
        ctx.fillStyle = t.hmt;
        ctx.font = `800 16px ${POSTER_FONT}`;
        ctx.fillText("港澳台代表城市", rx + 18, listY + 30);
        const hmtTxt = cities.filter((c) => c.subRegion === "hmt").map((c) => c.cityZh).join(" · ");
        ctx.fillStyle = t.ink;
        ctx.font = `600 15px ${POSTER_FONT}`;
        wrapLines(ctx, hmtTxt, rw - 36, 2).forEach((ln, i) => ctx.fillText(ln, rx + 18, listY + 56 + i * 24));

        ctx.fillStyle = t.mainland;
        ctx.font = `800 16px ${POSTER_FONT}`;
        ctx.fillText(`中国大陆覆盖（${stats.chinaMainlandCities || 0}城）`, rx + 18, listY + 126);
        const mlTxt = cities.filter((c) => c.subRegion === "mainland").map((c) => c.cityZh).join(" · ");
        ctx.fillStyle = t.sub;
        ctx.font = `500 14.5px ${POSTER_FONT}`;
        wrapLines(ctx, mlTxt, rw - 36, 9).forEach((ln, i) => ctx.fillText(ln, rx + 18, listY + 154 + i * 24));
      } else {
        const groups = ["亚洲", "欧洲", "北美洲", "南美洲", "大洋洲", "非洲"];
        let cy = listY + 30;
        for (const cont of groups) {
          const list = cities.filter((c) => c.continent === cont).sort((a, b) => (b.friendlyScore || 0) - (a.friendlyScore || 0));
          if (!list.length) continue;
          ctx.fillStyle = t.mainland;
          ctx.font = `800 14.5px ${POSTER_FONT}`;
          ctx.fillText(`${cont}（${list.length}城）`, rx + 16, cy);
          ctx.fillStyle = t.sub;
          ctx.font = `500 13.5px ${POSTER_FONT}`;
          const sample = list.slice(0, 12).map((c) => c.cityZh).join(" · ") + (list.length > 12 ? " …" : "");
          const lines = wrapLines(ctx, sample, rw - 32, 2);
          lines.forEach((ln, i) => ctx.fillText(ln, rx + 16, cy + 20 + i * 19));
          cy += 24 + lines.length * 19 + 8;
          if (cy > listY + listH - 28) break;
        }
      }
    } else {
      // 3:4 Portrait layout
      const kw = (W - pad * 2 - 36) / 4;
      kpiItems.forEach(([lbl, val, col], idx) => {
        const cx = pad + idx * (kw + 12);
        roundRect(ctx, cx, y, kw, 84, 12);
        ctx.fillStyle = t.card;
        ctx.fill();
        ctx.fillStyle = col;
        ctx.fillRect(cx + 14, y, kw - 28, 4);
        ctx.fillStyle = t.muted;
        ctx.font = `600 14px ${POSTER_FONT}`;
        ctx.fillText(lbl, cx + 16, y + 32);
        ctx.fillStyle = col;
        ctx.font = `900 28px ${POSTER_FONT}`;
        ctx.fillText(val, cx + 16, y + 66);
      });
      y += 106;

      // Map card
      const mapH = isChina ? 560 : 480;
      roundRect(ctx, pad, y, W - pad * 2, mapH, 16);
      ctx.fillStyle = t.card;
      ctx.fill();
      ctx.strokeStyle = t.line;
      ctx.lineWidth = 1.2;
      ctx.stroke();

      if (mapImg) {
        const aspect = isChina ? 960 / 700 : 960 / 470;
        let dw = W - pad * 2 - 32;
        let dh = dw / aspect;
        if (dh > mapH - 64) {
          dh = mapH - 64;
          dw = dh * aspect;
        }
        ctx.drawImage(mapImg, pad + (W - pad * 2 - dw) / 2, y + 16 + (mapH - 64 - dh) / 2, dw, dh);
      }
      ctx.fillStyle = t.sub;
      ctx.font = `600 15px ${POSTER_FONT}`;
      const legText = isChina
        ? "🟣 港澳台专区（三温暖 / 港式大厦桑拿）    🟢 中国大陆专区（商圈分布与行前核实指引）"
        : "🟢 极友好(≥88)    🔵 友好(70–87)    🟣 适中(55–69)    🟠 需低调(<55)    · 中国区独立成篇";
      ctx.fillText(legText, pad + 24, y + mapH - 20);
      y += mapH + 22;

      // City directory card
      const dirH = H - y - 102;
      roundRect(ctx, pad, y, W - pad * 2, dirH, 14);
      ctx.fillStyle = t.card;
      ctx.fill();
      ctx.strokeStyle = t.line;
      ctx.stroke();

      if (isChina) {
        ctx.fillStyle = t.hmt;
        ctx.font = `800 20px ${POSTER_FONT}`;
        ctx.fillText(`🟣 港澳台专区（${stats.chinaHmtCities || 0}城）`, pad + 26, y + 40);
        const hmtList = cities.filter((c) => c.subRegion === "hmt");
        ctx.fillStyle = t.ink;
        ctx.font = `700 17px ${POSTER_FONT}`;
        ctx.fillText(hmtList.map((c) => `${c.cityZh}`).join("  ·  "), pad + 26, y + 72);

        ctx.strokeStyle = t.line;
        ctx.beginPath();
        ctx.moveTo(pad + 26, y + 96);
        ctx.lineTo(W - pad - 26, y + 96);
        ctx.stroke();

        ctx.fillStyle = t.mainland;
        ctx.font = `800 20px ${POSTER_FONT}`;
        ctx.fillText(`🟢 中国大陆专区（${stats.chinaMainlandCities || 0}城 · 商圈与行前核实指引）`, pad + 26, y + 132);
        const mlList = cities.filter((c) => c.subRegion === "mainland");
        const cols = 4;
        const colW = (W - pad * 2 - 52) / cols;
        ctx.font = `600 16px ${POSTER_FONT}`;
        mlList.slice(0, 40).forEach((ct, idx) => {
          const cx = pad + 26 + (idx % cols) * colW;
          const cy = y + 168 + Math.floor(idx / cols) * 32;
          if (cy > y + dirH - 22) return;
          ctx.fillStyle = ct.tier === "core" ? t.mainland : t.ink;
          ctx.fillText(`${ct.tier === "core" ? "★ " : "· "}${ct.cityZh}`, cx, cy);
        });
      } else {
        const groups = ["亚洲", "欧洲", "北美洲", "南美洲", "大洋洲", "非洲"];
        let cy = y + 42;
        ctx.fillStyle = t.ink;
        ctx.font = `800 20px ${POSTER_FONT}`;
        ctx.fillText("全球各大洲核心友好城市覆盖一览", pad + 26, cy);
        cy += 36;
        for (const cont of groups) {
          const list = cities.filter((c) => c.continent === cont).sort((a, b) => (b.friendlyScore || 0) - (a.friendlyScore || 0));
          if (!list.length) continue;
          ctx.fillStyle = t.mainland;
          ctx.font = `800 16.5px ${POSTER_FONT}`;
          ctx.fillText(`${cont}（${list.length}城）`, pad + 26, cy);
          ctx.fillStyle = t.sub;
          ctx.font = `500 15.5px ${POSTER_FONT}`;
          const text = list.map((c) => c.cityZh).join(" · ");
          const lines = wrapLines(ctx, text, W - pad * 2 - 190, 3);
          lines.forEach((ln, i) => ctx.fillText(ln, pad + 165, cy + i * 24));
          cy += Math.max(30, lines.length * 24 + 14);
          if (cy > y + dirH - 20) break;
        }
      }
    }

    drawPosterFooter(
      ctx, t, W, H, pad,
      "仅供管理员个人旅行研究参考。场馆营业状态、地址与规则随时间变动，出行前请务必通过官方渠道二次核实。"
    );
    void scale;
  }

  function drawCityPoster(ctx, t, W, H) {
    const pad = posterState.aspect === "16:9" ? 44 : 52;
    const city = getCityById(posterState.cityId) || getChinaCities()[0] || getWorldCitiesFlat()[0];
    if (!city) return;
    const meta = saunaState.data?.meta || {};
    const typeLabels = meta.typeLabels || {};
    const statusLabels = meta.statusLabels || {};
    const venues = getMergedVenuesForCity(city);
    const isChina = city.region === "china";
    const isHmt = city.subRegion === "hmt";
    const accentCol = isChina ? (isHmt ? t.hmt : t.mainland) : getScoreColor(city.friendlyScore);

    const kicker = isChina
      ? `CHINA · ${isHmt ? "港澳台专区" : "中国大陆专区"} · CITY BATHHOUSE DOSSIER`
      : `${city.continent} · ${city.countryEn.toUpperCase()} · CITY SAUNA DOSSIER`;
    const badge = isChina ? (isHmt ? "港澳台" : "中国大陆") : `友好 ${city.friendlyScore}分`;

    let y = drawPosterHeader(
      ctx, t, W, pad, kicker,
      `${city.cityZh} · ${city.cityEn}`,
      `📍 核心街区：${city.hub || "—"}   |   共 ${venues.length} 条档案`,
      badge, accentCol
    );

    // Info strip
    const infoItems = [
      ["⏰ 高峰时段", city.peakTip || "周五至周日及节假日"],
      ["♨ 文化特征", city.cultureTip || "多元社交与休闲水疗"],
      ["🛡 安全与礼仪", city.safetyNote || "注意个人财物与健康安全"]
    ];
    if (posterState.aspect === "16:9") {
      // Left column: info + mini disclaimer; Right column: venues
      const lw = 480;
      let ly = y;
      infoItems.forEach(([label, txt]) => {
        ctx.font = `500 15.5px ${POSTER_FONT}`;
        const lines = wrapLines(ctx, txt, lw - 36, 4);
        const boxH = 44 + lines.length * 23;
        roundRect(ctx, pad, ly, lw, boxH, 12);
        ctx.fillStyle = t.card;
        ctx.fill();
        ctx.fillStyle = label.includes("安全") ? "#B45309" : accentCol;
        ctx.fillRect(pad, ly + 12, 4, boxH - 24);
        ctx.font = `800 15.5px ${POSTER_FONT}`;
        ctx.fillText(label, pad + 18, ly + 28);
        ctx.fillStyle = t.sub;
        ctx.font = `500 15.5px ${POSTER_FONT}`;
        lines.forEach((ln, i) => ctx.fillText(ln, pad + 18, ly + 52 + i * 23));
        ly += boxH + 14;
      });

      const rx = pad + lw + 26;
      const rw = W - pad - rx;
      let vy = y;
      const maxCards = 4;
      venues.slice(0, maxCards).forEach((v) => {
        const tInfo = typeLabels[v.type] || { label: v.type, color: "#475569" };
        const sInfo = v._status === "closed" ? { label: "已歇业", color: "#DC2626" } : (statusLabels[v._status] || { label: v._status, color: "#64748B" });
        const availH = H - 104 - vy;
        const cardH = Math.min(148, Math.max(106, Math.floor(availH / Math.max(1, Math.min(venues.length, maxCards)))));
        roundRect(ctx, rx, vy, rw, cardH, 12);
        ctx.fillStyle = t.card;
        ctx.fill();
        ctx.strokeStyle = t.line;
        ctx.stroke();

        ctx.fillStyle = t.ink;
        ctx.font = `800 19px ${POSTER_FONT}`;
        const mark = posterState.includePrivate && v._visited ? "✓ " : "";
        ctx.fillText(fitLine(ctx, `${mark}${v.name}`, rw - 240), rx + 20, vy + 32);

        // Pills
        let px = rx + rw - 18;
        ctx.font = `700 12.5px ${POSTER_FONT}`;
        for (const [txt, bg] of [[v.priceTier || "$$", t.alt], [sInfo.label, sInfo.color], [tInfo.label, tInfo.color]]) {
          const pw = ctx.measureText(txt).width + 16;
          px -= pw;
          roundRect(ctx, px, vy + 14, pw, 23, 5);
          ctx.fillStyle = bg;
          ctx.fill();
          ctx.fillStyle = bg === t.alt ? t.ink : "#FFFFFF";
          ctx.fillText(txt, px + 8, vy + 30);
          px -= 6;
        }

        ctx.fillStyle = t.muted;
        ctx.font = `500 13.5px ${POSTER_FONT}`;
        ctx.fillText(fitLine(ctx, `📍 ${v.district || "—"}   |   👥 ${v.crowd || "多元"}   |   ⏰ ${v.peakHours || "—"}`, rw - 40), rx + 20, vy + 58);

        if (v.tips) {
          ctx.fillStyle = t.sub;
          ctx.font = `500 13.5px ${POSTER_FONT}`;
          wrapLines(ctx, `💡 ${v.tips}`, rw - 40, 2).forEach((ln, i) => ctx.fillText(ln, rx + 20, vy + 82 + i * 19));
        }
        if (posterState.includePrivate && v._note) {
          ctx.fillStyle = t.gold;
          ctx.font = `600 12.5px ${POSTER_FONT}`;
          ctx.fillText(fitLine(ctx, `📝 笔记：${v._note}`, rw - 40), rx + 20, vy + cardH - 12);
        }
        vy += cardH + 12;
      });
    } else {
      // 3:4 Portrait layout
      const infoW = W - pad * 2;
      roundRect(ctx, pad, y, infoW, 186, 14);
      ctx.fillStyle = t.card;
      ctx.fill();
      ctx.fillStyle = accentCol;
      ctx.fillRect(pad, y + 16, 5, 154);

      let iy = y + 36;
      infoItems.forEach(([label, txt]) => {
        ctx.fillStyle = label.includes("安全") ? "#B45309" : accentCol;
        ctx.font = `800 16px ${POSTER_FONT}`;
        ctx.fillText(label, pad + 22, iy);
        ctx.fillStyle = t.sub;
        ctx.font = `500 16px ${POSTER_FONT}`;
        const lines = wrapLines(ctx, txt, infoW - 180, 2);
        lines.forEach((ln, i) => ctx.fillText(ln, pad + 150, iy + i * 24));
        iy += Math.max(38, lines.length * 24 + 18);
      });
      y += 208;

      ctx.fillStyle = t.ink;
      ctx.font = `800 21px ${POSTER_FONT}`;
      ctx.fillText(`场馆与商圈档案（${venues.length} 条）`, pad, y + 20);
      y += 38;

      const maxCards = 5;
      const shown = venues.slice(0, maxCards);
      const availH = H - 102 - y;
      const gap = 14;
      const cardH = Math.min(205, Math.floor((availH - gap * (Math.max(1, shown.length) - 1)) / Math.max(1, shown.length)));

      shown.forEach((v) => {
        const tInfo = typeLabels[v.type] || { label: v.type, color: "#475569" };
        const sInfo = v._status === "closed" ? { label: "已歇业", color: "#DC2626" } : (statusLabels[v._status] || { label: v._status, color: "#64748B" });
        roundRect(ctx, pad, y, infoW, cardH, 14);
        ctx.fillStyle = t.card;
        ctx.fill();
        ctx.strokeStyle = t.line;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        ctx.fillStyle = t.ink;
        ctx.font = `900 23px ${POSTER_FONT}`;
        const mark = posterState.includePrivate && v._visited ? "✓ " : "";
        ctx.fillText(fitLine(ctx, `${mark}${v.name}`, infoW - 290), pad + 24, y + 40);

        let px = pad + infoW - 22;
        ctx.font = `700 14px ${POSTER_FONT}`;
        for (const [txt, bg] of [[v.priceTier || "$$", t.alt], [sInfo.label, sInfo.color], [tInfo.label, tInfo.color]]) {
          const pw = ctx.measureText(txt).width + 20;
          px -= pw;
          roundRect(ctx, px, y + 18, pw, 28, 6);
          ctx.fillStyle = bg;
          ctx.fill();
          ctx.fillStyle = bg === t.alt ? t.ink : "#FFFFFF";
          ctx.fillText(txt, px + 10, y + 37);
          px -= 8;
        }

        ctx.fillStyle = t.muted;
        ctx.font = `600 15.5px ${POSTER_FONT}`;
        ctx.fillText(fitLine(ctx, `📍 ${v.district || "—"}   |   👥 ${v.crowd || "多元"}   |   ⏰ ${v.peakHours || "—"}`, infoW - 48), pad + 24, y + 74);

        let ty = y + 104;
        if ((v.highlights || []).length) {
          let hx = pad + 24;
          ctx.font = `600 13.5px ${POSTER_FONT}`;
          for (const h of v.highlights.slice(0, 4)) {
            const hw = ctx.measureText(h).width + 18;
            if (hx + hw > pad + infoW - 24) break;
            roundRect(ctx, hx, ty - 16, hw, 24, 5);
            ctx.fillStyle = t.alt;
            ctx.fill();
            ctx.fillStyle = t.sub;
            ctx.fillText(h, hx + 9, ty);
            hx += hw + 8;
          }
          ty += 26;
        }

        if (v.tips && ty < y + cardH - 18) {
          ctx.fillStyle = t.sub;
          ctx.font = `500 15px ${POSTER_FONT}`;
          wrapLines(ctx, `💡 ${v.tips}`, infoW - 48, 2).forEach((ln, i) => ctx.fillText(ln, pad + 24, ty + 6 + i * 21));
        }

        if (posterState.includePrivate && v._note && cardH >= 150) {
          ctx.fillStyle = t.gold;
          ctx.font = `700 14px ${POSTER_FONT}`;
          ctx.fillText(fitLine(ctx, `📝 管理员笔记：${v._note}`, infoW - 48), pad + 24, y + cardH - 14);
        }
        y += cardH + gap;
      });
    }

    drawPosterFooter(
      ctx, t, W, H, pad,
      isChina && !isHmt
        ? "大陆场馆更迭较快且多采用低调预约制，本页仅记录核心商圈与核实提示，不虚构门牌号。"
        : "场馆营业时间、价格与规则可能动态变动，出行前请务必通过官方渠道二次核实并注意安全。"
    );
  }

  async function renderPosterCanvas() {
    const canvas = document.getElementById("wt-sauna-poster-canvas");
    if (!canvas || !saunaState.data) return;
    const seq = ++posterState.renderSeq;
    const { w, h } = getPosterDims();
    const scale = 2;
    canvas.width = w * scale;
    canvas.height = h * scale;
    const ctx = canvas.getContext("2d");
    ctx.save();
    ctx.scale(scale, scale);

    const t = POSTER_THEMES[posterState.themeId] || POSTER_THEMES.ivory;
    ctx.fillStyle = t.bg;
    ctx.fillRect(0, 0, w, h);

    if (posterState.mode === "city") {
      drawCityPoster(ctx, t, w, h);
    } else {
      await drawGlobalPoster(ctx, t, w, h, scale);
    }
    ctx.restore();
    if (seq !== posterState.renderSeq) return;
  }

  function renderPosterModalDom() {
    if (typeof document === "undefined") return;
    let modal = document.getElementById("wt-sauna-poster-modal");
    if (!posterState.open) {
      if (modal) modal.remove();
      return;
    }
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "wt-sauna-poster-modal";
      modal.className = "wt-sauna-modal-backdrop";
      document.body.appendChild(modal);
    }
    const allCities = [...getChinaCities(), ...getWorldCitiesFlat()];
    const activeCity = getCityById(posterState.cityId) || allCities[0];
    if (activeCity && !posterState.cityId) posterState.cityId = activeCity.id;

    modal.innerHTML = `
      <div class="wt-sauna-modal-box">
        <div class="wt-sauna-modal-head">
          <div>
            <strong>🖼 导出管理员三温暖地图海报（2× 超清 PNG）</strong>
            <span class="mono" style="font-size:11px;color:var(--ink-muted);margin-left:8px;">${posterState.aspect === "16:9" ? "3200×1800" : "2160×2880"}</span>
          </div>
          <button class="btn-mini" onclick="window.FinHubTravelSauna.closePoster()">✕ 关闭</button>
        </div>
        <div class="wt-sauna-modal-body">
          <div class="wt-sauna-modal-controls">
            <div class="wt-sauna-ctrl-group">
              <label>海报类型</label>
              <div class="wt-subtabs">
                <button class="wt-subtab-btn ${posterState.mode === "global" ? "active" : ""}" onclick="window.FinHubTravelSauna.setPosterOpt('mode','global')">🗺 全局地图海报</button>
                <button class="wt-subtab-btn ${posterState.mode === "city" ? "active" : ""}" onclick="window.FinHubTravelSauna.setPosterOpt('mode','city')">🏙 单个城市海报</button>
              </div>
            </div>
            ${posterState.mode === "global" ? `
              <div class="wt-sauna-ctrl-group">
                <label>地图范围</label>
                <div class="wt-subtabs">
                  <button class="wt-subtab-btn ${posterState.region === "world" ? "active" : ""}" onclick="window.FinHubTravelSauna.setPosterOpt('region','world')">🌍 世界版（海外）</button>
                  <button class="wt-subtab-btn ${posterState.region === "china" ? "active" : ""}" onclick="window.FinHubTravelSauna.setPosterOpt('region','china')">🇨🇳 中国版（双区）</button>
                </div>
              </div>
            ` : `
              <div class="wt-sauna-ctrl-group">
                <label>选择城市</label>
                <select class="wt-filter-select" style="width:100%;" onchange="window.FinHubTravelSauna.setPosterOpt('cityId', this.value)">
                  <optgroup label="港澳台专区">
                    ${getChinaCities().filter((c) => c.subRegion === "hmt").map((c) => `<option value="${esc(c.id)}" ${posterState.cityId === c.id ? "selected" : ""}>${esc(c.cityZh)} (${esc(c.cityEn)})</option>`).join("")}
                  </optgroup>
                  <optgroup label="中国大陆专区">
                    ${getChinaCities().filter((c) => c.subRegion === "mainland").map((c) => `<option value="${esc(c.id)}" ${posterState.cityId === c.id ? "selected" : ""}>${esc(c.cityZh)} (${esc(c.provZh)})</option>`).join("")}
                  </optgroup>
                  <optgroup label="海外友好城市">
                    ${getWorldCitiesFlat().map((c) => `<option value="${esc(c.id)}" ${posterState.cityId === c.id ? "selected" : ""}>${esc(c.countryZh)} · ${esc(c.cityZh)}</option>`).join("")}
                  </optgroup>
                </select>
              </div>
            `}
            <div class="wt-sauna-ctrl-group">
              <label>版式比例</label>
              <div class="wt-subtabs">
                <button class="wt-subtab-btn ${posterState.aspect === "3:4" ? "active" : ""}" onclick="window.FinHubTravelSauna.setPosterOpt('aspect','3:4')">3:4 竖版图卡</button>
                <button class="wt-subtab-btn ${posterState.aspect === "16:9" ? "active" : ""}" onclick="window.FinHubTravelSauna.setPosterOpt('aspect','16:9')">16:9 横版大图</button>
              </div>
            </div>
            <div class="wt-sauna-ctrl-group">
              <label>视觉主题</label>
              <div class="wt-subtabs">
                ${Object.values(POSTER_THEMES).map((th) => `
                  <button class="wt-subtab-btn ${posterState.themeId === th.id ? "active" : ""}" onclick="window.FinHubTravelSauna.setPosterOpt('themeId','${th.id}')">${esc(th.label)}</button>
                `).join("")}
              </div>
            </div>
            <label class="wt-sauna-priv-check">
              <input type="checkbox" ${posterState.includePrivate ? "checked" : ""} onchange="window.FinHubTravelSauna.setPosterOpt('includePrivate', this.checked)" />
              包含管理员私人打卡标记与笔记（默认关闭防误泄）
            </label>
            <button class="btn-mini" style="width:100%;padding:9px 12px;background:#B64336;color:#fff;border-color:#B64336;font-weight:800;font-size:13px;" onclick="window.FinHubTravelSauna.downloadPosterPng()">
              ⬇ 下载超清 PNG 海报
            </button>
          </div>
          <div class="wt-sauna-modal-preview">
            <canvas id="wt-sauna-poster-canvas" class="wt-sauna-poster-canvas"></canvas>
          </div>
        </div>
      </div>
    `;
    renderPosterCanvas();
  }

  function openPoster(mode = "global", cityId = "") {
    if (!isAdminActive() || !saunaState.data) {
      toast("请先在管理员模式下加载地图数据");
      return;
    }
    posterState.open = true;
    posterState.mode = mode === "city" ? "city" : "global";
    posterState.region = saunaState.region;
    posterState.cityId = cityId || saunaState.selectedCityId || getChinaCities()[0]?.id || getWorldCitiesFlat()[0]?.id || "";
    renderPosterModalDom();
  }

  function closePoster() {
    posterState.open = false;
    renderPosterModalDom();
  }

  function setPosterOpt(key, val) {
    posterState[key] = val;
    renderPosterModalDom();
  }

  function downloadPosterPng() {
    const canvas = document.getElementById("wt-sauna-poster-canvas");
    if (!canvas) return;
    const city = posterState.mode === "city" ? getCityById(posterState.cityId) : null;
    const namePart = posterState.mode === "city"
      ? `${city?.cityZh || "city"}`
      : (posterState.region === "china" ? "中国双区" : "全球海外");
    const fileName = `DAVYLAB-三温暖地图-${namePart}-${posterState.aspect.replace(":", "x")}.png`;

    if (typeof window !== "undefined" && window.FinHubExport) {
      window.FinHubExport.saveCanvasPng(canvas, fileName, { successMessage: `已导出：${fileName}`, toast });
      return;
    }

    const finishDownload = (url, revoke) => {
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      if (revoke) setTimeout(() => URL.revokeObjectURL(url), 60000);
      toast(`已导出：${fileName}`);
    };

    if (typeof canvas.toBlob === "function") {
      canvas.toBlob((blob) => {
        if (!blob) return;
        finishDownload(URL.createObjectURL(blob), true);
      }, "image/png");
    } else {
      finishDownload(canvas.toDataURL("image/png"), false);
    }
  }

  window.FinHubTravelSauna = {
    render,
    ensureLoaded,
    clearCache,
    isAdminActive,
    reload: () => {
      clearCache();
      ensureLoaded();
      triggerParentRender();
    },
    setRegion: (r) => {
      saunaState.region = r === "china" ? "china" : "world";
      saunaState.selectedCityId = "";
      saunaState.addFormOpen = false;
      triggerParentRender();
    },
    setZoom: (z) => {
      if (saunaState.region === "world") saunaState.worldZoom = WORLD_ZOOMS[z] ? z : "all";
      else saunaState.chinaZoom = CHINA_ZOOMS[z] ? z : "all";
      triggerParentRender();
    },
    setFilter: (k, v) => {
      saunaState[k] = v;
      triggerParentRender();
    },
    onSearchCompStart: () => {
      isSearchComposing = true;
    },
    onSearchCompEnd: (v) => {
      isSearchComposing = false;
      saunaState.query = String(v || "");
      updateSearchResultsOnly();
    },
    onSearch: (v, evt) => {
      saunaState.query = String(v || "");
      if (isSearchComposing || (evt && evt.isComposing)) return;
      updateSearchResultsOnly();
    },
    clearSearch: () => {
      isSearchComposing = false;
      saunaState.query = "";
      const inp = document.getElementById("wt-sauna-search-inp");
      if (inp) {
        inp.value = "";
        inp.focus();
      }
      updateSearchResultsOnly();
    },
    resetFilters: () => {
      isSearchComposing = false;
      saunaState.continent = "all";
      saunaState.chinaSub = "all";
      saunaState.venueType = "all";
      saunaState.personalFilter = "all";
      saunaState.query = "";
      triggerParentRender();
    },
    selectCity: (id) => {
      saunaState.selectedCityId = id || "";
      saunaState.addFormOpen = false;
      saunaState.editingNoteVenueId = "";
      triggerParentRender();
    },
    closeCity: () => {
      saunaState.selectedCityId = "";
      saunaState.addFormOpen = false;
      triggerParentRender();
    },
    toggleAddForm: () => {
      saunaState.addFormOpen = !saunaState.addFormOpen;
      triggerParentRender();
    },
    openPoster,
    closePoster,
    setPosterOpt,
    downloadPosterPng,
    setViewTab: (tab) => {
      saunaState.viewTab = tab === "pride" ? "pride" : "map";
      triggerParentRender();
    },
    openLightbox: (slug) => {
      saunaState.lightboxSlug = slug || "";
      renderLightboxDom();
    },
    closeLightbox: () => {
      saunaState.lightboxSlug = "";
      renderLightboxDom();
    },
    copyPrideCaption: () => {
      const pack = saunaState.data?.pride2027Pack;
      if (!pack) return;
      const txt = `${pack.title}\n\n${pack.hashtags || ""}`;
      if (navigator?.clipboard?.writeText) {
        navigator.clipboard.writeText(txt).then(() => toast("已复制 18 字标题与标签")).catch(() => toast("复制失败，请手动复制"));
      } else {
        toast("当前环境不支持一键复制");
      }
    },
    toggleFlag,
    setStatusOverride,
    openNoteEditor,
    saveNote,
    submitCustomVenue,
    deleteCustomVenue
  };
})();
