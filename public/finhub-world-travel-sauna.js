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
    saving: false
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
    saunaState.data = null;
    saunaState.loaded = false;
    saunaState.loading = false;
    saunaState.error = "";
    saunaState.selectedCityId = "";
    saunaState.addFormOpen = false;
    saunaState.editingNoteVenueId = "";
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

  function renderWorldMapSvg(filteredCities) {
    const wm = saunaState.worldMap;
    if (!wm || !Array.isArray(wm.countries)) {
      return `<div class="wt-sauna-map-empty">正在加载世界矢量底图...</div>`;
    }
    const zCfg = WORLD_ZOOMS[saunaState.worldZoom] || WORLD_ZOOMS.all;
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
      let fill = "#E5E7EB";
      let stroke = "#FFFFFF";
      let cls = "wt-sm-land";
      let title = geo.zh || geo.en || iso3;

      if (isChinaGeo) {
        fill = "#D1D5DB";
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
      const clickAttr = (!isChinaGeo && firstCityId)
        ? `onclick="window.FinHubTravelSauna.selectCity('${esc(firstCityId)}')"`
        : (isChinaGeo ? `onclick="window.FinHubTravelSauna.setRegion('china')"` : "");

      return `<path d="${geo.d}" class="${cls}" fill="${fill}" fill-opacity="${meta && cnt > 0 ? "0.26" : "1"}" stroke="${stroke}" stroke-width="${meta && cnt > 0 ? "0.65" : "0.45"}" ${clickAttr}><title>${esc(title)}</title></path>`;
    }).join("");

    const markers = filteredCities.map((ct) => {
      const [x, y] = projectWorld(ct.lon, ct.lat);
      const venues = getMergedVenuesForCity(ct);
      const isSelected = saunaState.selectedCityId === ct.id;
      const hasVisited = venues.some((v) => v._visited);
      const r = isSelected ? 6.2 : Math.min(5.2, 2.7 + venues.length * 0.7);
      const col = getScoreColor(ct.friendlyScore);
      const scaleFix = saunaState.worldZoom === "all" ? 1 : 0.62;
      return `
        <g class="wt-sm-pin ${isSelected ? "selected" : ""}" onclick="window.FinHubTravelSauna.selectCity('${esc(ct.id)}')">
          ${isSelected ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 2.1 * scaleFix).toFixed(1)}" fill="${col}" fill-opacity="0.22" stroke="${col}" stroke-width="${(0.8 * scaleFix).toFixed(2)}" />` : ""}
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * scaleFix).toFixed(1)}" fill="${hasVisited ? "#16A34A" : col}" stroke="#FFFFFF" stroke-width="${(1.1 * scaleFix).toFixed(2)}" />
          <title>${esc(`${ct.countryZh} · ${ct.cityZh} (${venues.length} 条档案)${hasVisited ? " · 已打卡" : ""}`)}</title>
        </g>
      `;
    }).join("");

    return `
      <svg class="wt-sauna-svg" viewBox="${zCfg.vb}" role="img" aria-label="全球同志桑拿与三温暖地图（海外版）">
        <rect x="0" y="0" width="960" height="470" fill="var(--wt-map-sea, #F1F5F9)" rx="6" />
        <g>${countryPaths}</g>
        <g>${markers}</g>
      </svg>
    `;
  }

  function renderChinaMapSvg(filteredCities) {
    const cm = saunaState.chinaMap;
    if (!cm || !Array.isArray(cm.provinces)) {
      return `<div class="wt-sauna-map-empty">正在加载中国矢量底图...</div>`;
    }
    const zCfg = CHINA_ZOOMS[saunaState.chinaZoom] || CHINA_ZOOMS.all;
    const hmtCodes = new Set(["710000", "810000", "820000"]);
    const provCounts = {};
    for (const ct of filteredCities) {
      provCounts[ct.provCode] = (provCounts[ct.provCode] || 0) + 1;
    }

    const provPaths = cm.provinces.map((p) => {
      const isHmt = hmtCodes.has(p.code);
      const cnt = provCounts[p.code] || 0;
      let fill = "#E2E8F0";
      let op = "0.75";
      if (isHmt) {
        fill = cnt > 0 ? "#6D28D9" : "#C4B5FD";
        op = cnt > 0 ? "0.34" : "0.4";
      } else if (cnt > 0) {
        fill = "#0F766E";
        op = cnt >= 3 ? "0.34" : (cnt === 2 ? "0.26" : "0.18");
      }
      const firstCity = filteredCities.find((c) => c.provCode === p.code);
      const clickAttr = firstCity ? `onclick="window.FinHubTravelSauna.selectCity('${esc(firstCity.id)}')"` : "";
      const tag = isHmt ? "港澳台专区" : "中国大陆";
      return `<path d="${p.d}" class="wt-sm-land ${cnt > 0 ? "active" : ""}" fill="${fill}" fill-opacity="${op}" stroke="#FFFFFF" stroke-width="0.9" ${clickAttr}><title>${esc(`${p.zh}（${tag}）· ${cnt} 城`)}</title></path>`;
    }).join("");

    const inset = Array.isArray(cm.insetBox) ? cm.insetBox : [778, 492, 160, 190];
    const markers = filteredCities.map((ct) => {
      const [x, y] = projectChina(ct.lon, ct.lat);
      const venues = getMergedVenuesForCity(ct);
      const isHmt = ct.subRegion === "hmt";
      const isSelected = saunaState.selectedCityId === ct.id;
      const hasVisited = venues.some((v) => v._visited);
      const col = hasVisited ? "#16A34A" : (isHmt ? "#6D28D9" : "#0F766E");
      const r = isSelected ? 7.5 : (ct.tier === "core" ? 5.8 : 4.4);
      const scaleFix = saunaState.chinaZoom === "all" ? 1 : 0.65;
      const showLabel = ct.tier === "core" || isHmt || isSelected || saunaState.chinaZoom !== "all";
      return `
        <g class="wt-sm-pin ${isSelected ? "selected" : ""}" onclick="window.FinHubTravelSauna.selectCity('${esc(ct.id)}')">
          ${isSelected ? `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * 2.1 * scaleFix).toFixed(1)}" fill="${col}" fill-opacity="0.2" stroke="${col}" stroke-width="${(1.1 * scaleFix).toFixed(2)}" />` : ""}
          <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(r * scaleFix).toFixed(1)}" fill="${col}" stroke="#FFFFFF" stroke-width="${(1.4 * scaleFix).toFixed(2)}" />
          ${showLabel ? `<text x="${(x + (r + 2.5) * scaleFix).toFixed(1)}" y="${(y + 3 * scaleFix).toFixed(1)}" font-size="${(10.5 * scaleFix).toFixed(1)}" font-weight="${isHmt || isSelected ? "800" : "600"}" fill="${isHmt ? "#4C1D95" : "#0F172A"}" class="wt-sm-label">${esc(ct.cityZh)}</text>` : ""}
          <title>${esc(`${ct.cityZh}（${isHmt ? "港澳台" : "大陆"} · ${venues.length} 条）${hasVisited ? " · 已打卡" : ""}`)}</title>
        </g>
      `;
    }).join("");

    return `
      <svg class="wt-sauna-svg" viewBox="${zCfg.vb}" role="img" aria-label="中国同志桑拿与三温暖地图（港澳台与大陆分区）">
        <rect x="0" y="0" width="960" height="700" fill="var(--wt-map-sea, #F1F5F9)" rx="6" />
        <g>${provPaths}</g>
        ${cm.scsLand ? `<g><rect x="${inset[0]}" y="${inset[1]}" width="${inset[2]}" height="${inset[3]}" fill="#F8FAFC" stroke="#CBD5E1" stroke-width="1" rx="3" /><path d="${cm.scsLand}" fill="#CBD5E1" stroke="#FFFFFF" stroke-width="0.4" />${cm.scsDash ? `<path d="${cm.scsDash}" fill="none" stroke="#64748B" stroke-width="0.9" stroke-dasharray="3,2" />` : ""}</g>` : ""}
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

  function render() {
    if (!isAdminActive()) {
      clearCache();
      return `<div class="wt-sauna-locked">🔒 仅限管理员权限访问。请先在右上角或账户中心解锁管理员模式。</div>`;
    }
    if (!saunaState.loaded && !saunaState.error) {
      ensureLoaded();
      return `<div class="wt-sauna-locked">⏳ 正在通过管理员令牌校验并加载全球三温暖档案...</div>`;
    }
    if (saunaState.error) {
      return `
        <div class="wt-sauna-locked" style="border-color:#DC2626;color:#991B1B;">
          <div>⚠️ ${esc(saunaState.error)}</div>
          <button class="btn-mini" style="margin-top:8px;" onclick="window.FinHubTravelSauna.reload()">重新加载</button>
        </div>
      `;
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
          </div>
        </div>

        <div class="wt-sauna-kpi-bar">
          ${saunaState.region === "world" ? `
            <div class="wt-sauna-kpi"><span>海外覆盖国家</span><strong class="mono">${stats.worldCountries || 0}</strong></div>
            <div class="wt-sauna-kpi"><span>海外城市节点</span><strong class="mono">${stats.worldCities || 0}</strong></div>
            <div class="wt-sauna-kpi"><span>当前筛选命中</span><strong class="mono">${filteredCities.length} 城</strong></div>
            <div class="wt-sauna-kpi"><span>已打卡 / 自定义</span><strong class="mono">${totalVisited} / ${stats.customVenues || 0}</strong></div>
          ` : `
            <div class="wt-sauna-kpi" style="border-left:3px solid #6D28D9;"><span>港澳台专区</span><strong class="mono" style="color:#6D28D9;">${stats.chinaHmtCities || 0} 城 / ${stats.chinaHmtVenues || 0} 条</strong></div>
            <div class="wt-sauna-kpi" style="border-left:3px solid #0F766E;"><span>中国大陆专区</span><strong class="mono" style="color:#0F766E;">${stats.chinaMainlandCities || 0} 城 / ${stats.chinaMainlandVenues || 0} 条</strong></div>
            <div class="wt-sauna-kpi"><span>当前筛选命中</span><strong class="mono">${filteredCities.length} 城</strong></div>
            <div class="wt-sauna-kpi"><span>已打卡 / 自定义</span><strong class="mono">${totalVisited} / ${stats.customVenues || 0}</strong></div>
          `}
        </div>

        <div class="wt-sauna-toolbar">
          <input id="wt-sauna-search-inp" class="wt-sauna-search" type="text" placeholder="🔍 搜城市、国家、街区、场馆名或备注..." value="${esc(saunaState.query)}" oninput="window.FinHubTravelSauna.onSearch(this.value)" />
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
            ${saunaState.region === "world" ? renderWorldMapSvg(filteredCities) : renderChinaMapSvg(filteredCities)}
          </div>
          <div class="wt-sauna-drawer-wrap">
            ${renderCityDrawer()}
          </div>
        </div>

        ${saunaState.region === "china" ? `
          <div class="wt-sauna-group-wrap">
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
          </div>
        ` : `
          <div class="wt-sauna-group-wrap">
            <div class="wt-sauna-group-title">🌐 海外城市档案索引（${filteredCities.length} 城）</div>
            ${filteredCities.length
              ? `<div class="wt-sauna-city-grid">${filteredCities.slice().sort((a, b) => (b.friendlyScore || 0) - (a.friendlyScore || 0)).map(renderCityGridCard).join("")}</div>`
              : `<div class="wt-sauna-map-empty">当前筛选无匹配城市</div>`}
          </div>
        `}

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
    onSearch: (v) => {
      saunaState.query = String(v || "");
      triggerParentRender();
      const inp = document.getElementById("wt-sauna-search-inp");
      if (inp) {
        inp.focus();
        const len = inp.value.length;
        inp.setSelectionRange(len, len);
      }
    },
    resetFilters: () => {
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
    toggleFlag,
    setStatusOverride,
    openNoteEditor,
    saveNote,
    submitCustomVenue,
    deleteCustomVenue
  };
})();
