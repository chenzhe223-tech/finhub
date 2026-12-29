/* ==========================================================================
   FinHub Personal Flight Data Importer & Multi-Platform AI Prompt Engine
   - Zero-CDN import: CSV / TSV / JSON / TXT / native XLSX (DecompressionStream)
   - Multi-format image preview (PNG/JPG/WEBP/HEIC) + Dual-track AI OCR prompt
   - Extra 60+ Chinese & travel airport dictionary merged with main 63 hubs
   - Full analytics (All Years / Specific Year): km, Earth laps, hours, CO2, persona
   - Multi-platform AI Video & Image Prompt Generator:
       ChatGPT (GPT Image/Sora) | Gemini (Imagen/Veo) | Claude | Google Flow | Universal
   - 8 curated social-share visual styles
   ========================================================================== */
(function (root) {
  'use strict';

  const STORAGE_KEY = 'finhub_user_flights_v1';

  // Extra Chinese domestic & popular travel airports (code -> [zh, cityZh, country, lat, lon])
  const EXTRA_AIRPORTS = {
    CKG: ['重庆江北国际机场', '重庆', '中国', 29.7192, 106.6417],
    XIY: ['西安咸阳国际机场', '西安', '中国', 34.4471, 108.7516],
    KMG: ['昆明长水国际机场', '昆明', '中国', 25.1019, 102.9292],
    HGH: ['杭州萧山国际机场', '杭州', '中国', 30.2295, 120.4344],
    NKG: ['南京禄口国际机场', '南京', '中国', 31.7420, 118.8620],
    XMN: ['厦门高崎国际机场', '厦门', '中国', 24.5440, 118.1277],
    EHU: ['鄂州花湖国际机场', '鄂州', '中国', 30.3352, 115.0398],
    HAK: ['海口美兰国际机场', '海口', '中国', 19.9349, 110.4590],
    SYX: ['三亚凤凰国际机场', '三亚', '中国', 18.3029, 109.4123],
    TSN: ['天津滨海国际机场', '天津', '中国', 39.1244, 117.3462],
    TAO: ['青岛胶东国际机场', '青岛', '中国', 36.3647, 120.0972],
    WUH: ['武汉天河国际机场', '武汉', '中国', 30.7838, 114.2081],
    CSX: ['长沙黄花国际机场', '长沙', '中国', 28.1892, 113.2196],
    DLC: ['大连周水子国际机场', '大连', '中国', 38.9657, 121.5386],
    HRB: ['哈尔滨太平国际机场', '哈尔滨', '中国', 45.6234, 126.2503],
    URC: ['乌鲁木齐天山国际机场', '乌鲁木齐', '中国', 43.9071, 87.4742],
    SHE: ['沈阳桃仙国际机场', '沈阳', '中国', 41.6398, 123.4834],
    CGO: ['郑州新郑国际机场', '郑州', '中国', 34.5197, 113.8409],
    FOC: ['福州长乐国际机场', '福州', '中国', 25.9351, 119.6633],
    NGB: ['宁波栎社国际机场', '宁波', '中国', 29.8267, 121.4619],
    TNA: ['济南遥墙国际机场', '济南', '中国', 36.8572, 117.2160],
    TYN: ['太原武宿国际机场', '太原', '中国', 37.7469, 112.6284],
    KWE: ['贵阳龙洞堡国际机场', '贵阳', '中国', 26.5385, 106.8007],
    NNG: ['南宁吴圩国际机场', '南宁', '中国', 22.6083, 108.1724],
    LHW: ['兰州中川国际机场', '兰州', '中国', 36.5152, 103.6205],
    HET: ['呼和浩特白塔国际机场', '呼和浩特', '中国', 40.8514, 111.8241],
    LXA: ['拉萨贡嘎国际机场', '拉萨', '中国', 29.2978, 90.9119],
    ZUH: ['珠海金湾机场', '珠海', '中国', 22.0064, 113.3761],
    WUX: ['无锡硕放机场', '无锡', '中国', 31.4944, 120.4294],
    CGQ: ['长春龙嘉国际机场', '长春', '中国', 43.9962, 125.6849],
    SJW: ['石家庄正定国际机场', '石家庄', '中国', 38.2807, 114.6973],
    KHN: ['南昌昌北国际机场', '南昌', '中国', 28.8650, 115.9000],
    HFE: ['合肥新桥国际机场', '合肥', '中国', 31.9877, 116.9760],
    MFM: ['澳门国际机场', '澳门', '中国澳门', 22.1496, 113.5915],
    TFU: ['成都天府国际机场', '成都', '中国', 30.3125, 104.4413],
    TSA: ['台北松山机场', '台北', '中国台湾', 25.0694, 121.5525],
    RMQ: ['台中清泉岗机场', '台中', '中国台湾', 24.2647, 120.6210],
    KHH: ['高雄国际机场', '高雄', '中国台湾', 22.5771, 120.3500],
    CJU: ['济州国际机场', '济州', '韩国', 33.5113, 126.4930],
    GMP: ['首尔金浦国际机场', '首尔', '韩国', 37.5583, 126.7906],
    PUS: ['釜山金海国际机场', '釜山', '韩国', 35.1795, 128.9382],
    CTS: ['新千岁机场', '札幌', '日本', 42.7752, 141.6923],
    FUK: ['福冈机场', '福冈', '日本', 33.5859, 130.4510],
    OKA: ['那霸机场', '冲绳', '日本', 26.1958, 127.6459],
    NGO: ['中部国际机场', '名古屋', '日本', 34.8584, 136.8054],
    DMK: ['曼谷廊曼机场', '曼谷', '泰国', 13.9126, 100.6068],
    CNX: ['清迈国际机场', '清迈', '泰国', 18.7668, 98.9626],
    HKT: ['普吉国际机场', '普吉', '泰国', 8.1132, 98.3169],
    DPS: ['巴厘岛伍拉·赖机场', '巴厘岛', '印度尼西亚', -8.7482, 115.1672],
    HAN: ['河内内排国际机场', '河内', '越南', 21.2212, 105.8072],
    DAD: ['岘港国际机场', '岘港', '越南', 16.0439, 108.1994],
    PNH: ['金边国际机场', '金边', '柬埔寨', 11.5466, 104.8441],
    MLE: ['马累维拉纳国际机场', '马累', '马尔代夫', 4.1918, 73.5291],
    VIE: ['维也纳国际机场', '维也纳', '奥地利', 48.1103, 16.5697],
    PRG: ['布拉格瓦茨拉夫机场', '布拉格', '捷克', 50.1008, 14.2600],
    MXP: ['米兰马尔彭萨机场', '米兰', '意大利', 45.6306, 8.7281],
    ATH: ['雅典国际机场', '雅典', '希腊', 37.9364, 23.9445],
    KEF: ['雷克雅未克凯夫拉维克机场', '雷克雅未克', '冰岛', 63.9850, -22.6056],
    YVR: ['温哥华国际机场', '温哥华', '加拿大', 49.1967, -123.1815],
    LAS: ['拉斯维加斯麦卡伦机场', '拉斯维加斯', '美国', 36.0840, -115.1537],
    BOS: ['波士顿洛根国际机场', '波士顿', '美国', 42.3656, -71.0096],
    HNL: ['檀香山丹尼尔机场', '檀香山', '美国', 21.3187, -157.9225],
    BNE: ['布里斯班机场', '布里斯班', '澳大利亚', -27.3842, 153.1175],
    CAI: ['开罗国际机场', '开罗', '埃及', 30.1219, 31.4056]
  };

  const DEMO_FLIGHTS = [
    { date: '2026-01-14', from: 'PVG', to: 'HND', flightNo: 'MU537', airline: 'MU', cabin: 'economy' },
    { date: '2026-01-19', from: 'HND', to: 'PVG', flightNo: 'MU538', airline: 'MU', cabin: 'economy' },
    { date: '2026-02-08', from: 'SHA', to: 'PEK', flightNo: 'CA1502', airline: 'CA', cabin: 'business' },
    { date: '2026-02-11', from: 'PEK', to: 'SHA', flightNo: 'MU5108', airline: 'MU', cabin: 'economy' },
    { date: '2026-03-22', from: 'PVG', to: 'SIN', flightNo: 'SQ831', airline: 'SQ', cabin: 'business' },
    { date: '2026-03-27', from: 'SIN', to: 'PVG', flightNo: 'SQ836', airline: 'SQ', cabin: 'business' },
    { date: '2026-05-01', from: 'PVG', to: 'LAX', flightNo: 'MU583', airline: 'MU', cabin: 'premium' },
    { date: '2026-05-12', from: 'SFO', to: 'PVG', flightNo: 'UA857', airline: 'UA', cabin: 'economy' },
    { date: '2026-07-18', from: 'SHA', to: 'CTU', flightNo: '3U8962', airline: '3U', cabin: 'economy' },
    { date: '2026-07-24', from: 'CTU', to: 'SHA', flightNo: '3U8961', airline: '3U', cabin: 'economy' },
    { date: '2026-09-29', from: 'PVG', to: 'CDG', flightNo: 'AF111', airline: 'AF', cabin: 'business' },
    { date: '2026-10-07', from: 'FCO', to: 'PVG', flightNo: 'MU788', airline: 'MU', cabin: 'economy' },
    { date: '2025-04-12', from: 'SHA', to: 'SZX', flightNo: 'ZH9504', airline: 'ZH', cabin: 'economy' },
    { date: '2025-04-15', from: 'HKG', to: 'PVG', flightNo: 'CX364', airline: 'CX', cabin: 'economy' },
    { date: '2025-10-02', from: 'PVG', to: 'DXB', flightNo: 'EK303', airline: 'EK', cabin: 'business' },
    { date: '2025-10-08', from: 'DXB', to: 'PVG', flightNo: 'EK302', airline: 'EK', cabin: 'economy' }
  ];

  const AI_PLATFORMS = [
    { id: 'chatgpt', zh: 'ChatGPT (GPT Image / Sora)', hint: '适合直接出图、排版封面及 Sora 分镜短视频' },
    { id: 'gemini',  zh: 'Gemini (Imagen / Veo)',      hint: '适合高清地球航迹图与 Veo 流畅飞行运镜' },
    { id: 'claude',  zh: 'Claude (动效脚本 / SVG)',    hint: '适合生成可交互 SVG / HTML 飞行回放卡片' },
    { id: 'flow',    zh: 'Google Flow (Veo 时间轴)',   hint: '适合多镜头连续航迹大片剪辑与景别衔接' },
    { id: 'general', zh: '通用 (MJ / 可灵 / 即梦)',    hint: '精简高密度关键词，适配主流国内/海外平台' }
  ];

  const AI_STYLES = [
    { id: 'gold_trail',   zh: '电影级航迹流金',   en: 'cinematic dark globe with glowing golden flight arcs and luminous city lights, ultra-detailed space atmosphere, subtle lens bloom, IMAX documentary quality' },
    { id: 'paper_relief', zh: '浮雕纸艺画册风',   en: 'museum-grade layered white paper-cut relief atlas, sculpted cardstock continents stacked with crisp shadows, delicate metallic gold flight threads, soft overhead gallery lighting' },
    { id: 'obsidian_ops', zh: '黑曜石战术指挥室', en: 'sleek obsidian dark aerospace control room visual, crisp monospaced telemetry, electric cyan and amber great-circle arcs over matte charcoal topography, ultra-clean UI minimalism' },
    { id: 'editorial_mag',zh: '航旅年刊杂志风',   en: 'luxury travel monograph magazine cover, warm ivory archival paper texture, high-contrast serif typography layout, terracotta and navy minimalist route topology map, generous whitespace' },
    { id: 'retro_ticket', zh: '复古登机牌拼贴',   en: 'nostalgic vintage boarding pass and passport stamp flat-lay collage, tactile kraft paper grain, airline luggage tags, hand-drawn vermilion route lines, editorial analog film warmth' },
    { id: 'cyber_neon',   zh: '赛博霓虹光轨',     en: 'high-energy futuristic night map, pulsing magenta and cyan laser flight ribbons sweeping across China-centered Earth, crisp reflections, dynamic motion blur trails' },
    { id: 'ink_shanshui', zh: '水墨山河航迹',     en: 'contemporary Chinese ink-wash landscape atlas, celadon and mineral blue mountain contours merged with world map centered on China, fine vermilion and brushed gold silk flight curves' },
    { id: 'minimal_key',  zh: '极简发布会风',     en: 'ultra-minimalist keynote presentation aesthetic, pure matte graphite background, single bold crisp silver-white arc trail, massive tabular numbers with balanced breathing room' }
  ];

  let airportIndexCache = null;

  function getAirportIndex() {
    const map = {};
    const main = root.FinHubGlobalAviation && root.FinHubGlobalAviation.getData
      ? (root.FinHubGlobalAviation.getData().airports || [])
      : [];
    for (const a of main) {
      map[a.code] = { code: a.code, zh: a.zh, cityZh: a.cityZh, country: a.country, lat: a.lat, lon: a.lon };
    }
    for (const [code, arr] of Object.entries(EXTRA_AIRPORTS)) {
      if (!map[code]) {
        map[code] = { code, zh: arr[0], cityZh: arr[1], country: arr[2], lat: arr[3], lon: arr[4] };
      }
    }
    airportIndexCache = map;
    return map;
  }

  function resolveAirport(token) {
    if (!token) return null;
    const raw = String(token).trim();
    if (!raw) return null;
    const map = airportIndexCache || getAirportIndex();
    const upper = raw.toUpperCase();
    // 1. Direct 3-letter IATA code or code inside text e.g. "上海浦东(PVG)"
    if (map[upper]) return map[upper];
    const codeMatch = upper.match(/\b([A-Z]{3})\b/);
    if (codeMatch && map[codeMatch[1]]) return map[codeMatch[1]];
    // 2. Match Chinese city or airport name
    for (const ap of Object.values(map)) {
      if (raw.includes(ap.cityZh) || raw.includes(ap.zh.replace(/国际机场|机场/g, ''))) {
        return ap;
      }
    }
    return null;
  }

  function loadStoredFlights() {
    try {
      const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch (_) {}
    return [];
  }

  function saveStoredFlights(list) {
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list || []));
      }
    } catch (_) {}
  }

  // ===== Delimited Text (CSV / TSV / JSON) Parser =====
  function splitDelimitedLine(line, delim) {
    const out = [];
    let cur = '';
    let inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQ && line[i + 1] === '"') { cur += '"'; i++; }
        else inQ = !inQ;
      } else if (ch === delim && !inQ) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  }

  function detectHeaderMap(headers) {
    const find = (patterns) => headers.findIndex((h) => patterns.some((p) => p.test(String(h || '').toLowerCase().trim())));
    return {
      date: find([/date/, /日期/, /时间/, /出发日/, /dep.?time/]),
      from: find([/^from$/, /origin/, /dep/, /起点/, /出发/, /始发/, /起飞/]),
      to: find([/^to$/, /dest/, /arr/, /终点/, /到达/, /目的/, /降落/]),
      flightNo: find([/flight/, /航班号/, /航班/]),
      airline: find([/airline/, /carrier/, /航司/, /航空/]),
      cabin: find([/cabin/, /class/, /舱位/, /座舱/]),
      distance: find([/dist/, /km/, /里程/, /距离/])
    };
  }

  function normalizeRow(obj) {
    const fromAp = resolveAirport(obj.from);
    const toAp = resolveAirport(obj.to);
    if (!fromAp || !toAp || fromAp.code === toAp.code) return null;
    const rawDate = String(obj.date || '').trim().replace(/\//g, '-').slice(0, 10);
    const date = /^\d{4}-\d{1,2}-\d{1,2}$/.test(rawDate)
      ? rawDate.split('-').map((p, i) => (i === 0 ? p : p.padStart(2, '0'))).join('-')
      : '';
    const fn = String(obj.flightNo || '').trim().toUpperCase();
    let al = String(obj.airline || '').trim().toUpperCase();
    if (!al && fn.length >= 2) al = fn.slice(0, 2);
    const cabRaw = String(obj.cabin || '').toLowerCase();
    const cabin = /first|头等/.test(cabRaw) ? 'first'
      : /bus|商务|公务/.test(cabRaw) ? 'business'
      : /prem|超经|超级经济/.test(cabRaw) ? 'premium'
      : 'economy';
    return { date, from: fromAp.code, to: toAp.code, flightNo: fn, airline: al, cabin };
  }

  function parseFlightsFromText(text) {
    const raw = String(text || '').replace(/^\uFEFF/, '').trim();
    if (!raw) return { flights: [], warnings: ['输入内容为空'] };
    const warnings = [];

    // 1. JSON array or object with flights[]
    if (raw.startsWith('[') || raw.startsWith('{')) {
      try {
        const parsed = JSON.parse(raw);
        const arr = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.flights) ? parsed.flights : []);
        const flights = [];
        arr.forEach((it, idx) => {
          const norm = normalizeRow({
            date: it.date || it.出发日期 || it.日期,
            from: it.from || it.origin || it.dep || it.出发机场 || it.出发地 || it.起点,
            to: it.to || it.dest || it.arr || it.到达机场 || it.目的地 || it.终点,
            flightNo: it.flightNo || it.flight || it.航班号,
            airline: it.airline || it.carrier || it.航司,
            cabin: it.cabin || it.class || it.舱位
          });
          if (norm) flights.push(norm);
          else warnings.push(`第 ${idx + 1} 条记录未能识别有效起终点`);
        });
        return { flights, warnings };
      } catch (err) {
        warnings.push('JSON 解析失败，尝试按表格/文本行解析');
      }
    }

    // 2. CSV / TSV / semicolon table
    const lines = raw.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return { flights: [], warnings: ['未找到有效数据行'] };
    const sample = lines[0];
    const delim = sample.includes('\t') ? '\t' : (sample.includes(',') ? ',' : (sample.includes(';') ? ';' : null));
    const flights = [];

    if (delim) {
      const firstCells = splitDelimitedLine(sample, delim);
      const hMap = detectHeaderMap(firstCells);
      const hasHeader = hMap.from >= 0 && hMap.to >= 0;
      const startIdx = hasHeader ? 1 : 0;

      for (let i = startIdx; i < lines.length; i++) {
        const cells = splitDelimitedLine(lines[i], delim);
        const row = hasHeader ? {
          date: hMap.date >= 0 ? cells[hMap.date] : '',
          from: cells[hMap.from],
          to: cells[hMap.to],
          flightNo: hMap.flightNo >= 0 ? cells[hMap.flightNo] : '',
          airline: hMap.airline >= 0 ? cells[hMap.airline] : '',
          cabin: hMap.cabin >= 0 ? cells[hMap.cabin] : ''
        } : (cells.length >= 3 && /^\d{4}[-/]/.test(cells[0])
          ? { date: cells[0], from: cells[1], to: cells[2], flightNo: cells[3] || '', airline: cells[4] || '', cabin: cells[5] || '' }
          : { date: '', from: cells[0], to: cells[1], flightNo: cells[2] || '', airline: cells[3] || '', cabin: cells[4] || '' });
        const norm = normalizeRow(row);
        if (norm) flights.push(norm);
        else warnings.push(`第 ${i + 1} 行未识别：${lines[i].slice(0, 36)}`);
      }
      return { flights, warnings };
    }

    // 3. Free text pairs like "PVG-LAX" or "上海 → 东京"
    lines.forEach((ln, idx) => {
      const m = ln.match(/([A-Za-z]{3}|[\u4e00-\u9fa5]{2,8})\s*(?:->|→|—|-|~|至|到)\s*([A-Za-z]{3}|[\u4e00-\u9fa5]{2,8})/);
      if (m) {
        const dateM = ln.match(/(\d{4}[-/.]\d{1,2}[-/.]\d{1,2})/);
        const fnM = ln.match(/\b([A-Z0-9]{2}\d{3,4})\b/i);
        const norm = normalizeRow({ date: dateM ? dateM[1].replace(/\./g, '-') : '', from: m[1], to: m[2], flightNo: fnM ? fnM[1] : '' });
        if (norm) flights.push(norm);
        else warnings.push(`第 ${idx + 1} 行机场代码未收录：${ln.slice(0, 30)}`);
      }
    });
    return { flights, warnings };
  }

  // ===== Zero-CDN Native XLSX (OOXML ZIP + DeflateRaw) Parser =====
  async function unzipEntries(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    const bytes = new Uint8Array(arrayBuffer);
    const decoder = new TextDecoder('utf-8');
    // Find End of Central Directory (0x06054b50)
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65558); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('无效的 XLSX/ZIP 文件结构');
    const totalEntries = view.getUint16(eocd + 10, true);
    let offset = view.getUint32(eocd + 16, true);
    const entries = {};

    for (let i = 0; i < totalEntries; i++) {
      if (view.getUint32(offset, true) !== 0x02014b50) break;
      const compMethod = view.getUint16(offset + 10, true);
      const compSize = view.getUint32(offset + 20, true);
      const nameLen = view.getUint16(offset + 28, true);
      const extraLen = view.getUint16(offset + 30, true);
      const commentLen = view.getUint16(offset + 32, true);
      const localHdrOff = view.getUint32(offset + 42, true);
      const name = decoder.decode(bytes.subarray(offset + 46, offset + 46 + nameLen));
      offset += 46 + nameLen + extraLen + commentLen;

      if (name === 'xl/sharedStrings.xml' || name === 'xl/worksheets/sheet1.xml') {
        const lNameLen = view.getUint16(localHdrOff + 26, true);
        const lExtraLen = view.getUint16(localHdrOff + 28, true);
        const dataStart = localHdrOff + 30 + lNameLen + lExtraLen;
        const slice = bytes.subarray(dataStart, dataStart + compSize);
        if (compMethod === 0) {
          entries[name] = decoder.decode(slice);
        } else if (compMethod === 8 && typeof DecompressionStream !== 'undefined') {
          const ds = new DecompressionStream('deflate-raw');
          const writer = ds.writable.getWriter();
          writer.write(slice);
          writer.close();
          const buf = await new Response(ds.readable).arrayBuffer();
          entries[name] = decoder.decode(buf);
        } else {
          throw new Error('当前环境不支持原生解压该 XLSX 压缩方式，请另存为 CSV 后导入');
        }
      }
    }
    return entries;
  }

  function colLettersToIndex(ref) {
    const letters = String(ref || '').replace(/\d+/g, '');
    let idx = 0;
    for (let i = 0; i < letters.length; i++) {
      idx = idx * 26 + (letters.charCodeAt(i) - 64);
    }
    return Math.max(0, idx - 1);
  }

  async function parseXlsxFile(file) {
    const buf = await file.arrayBuffer();
    const entries = await unzipEntries(buf);
    const sheetXml = entries['xl/worksheets/sheet1.xml'];
    if (!sheetXml) throw new Error('未在 Excel 中找到第一张工作表 (sheet1.xml)');

    const shared = [];
    if (entries['xl/sharedStrings.xml']) {
      const siMatches = entries['xl/sharedStrings.xml'].match(/<si[\s\S]*?<\/si>/g) || [];
      for (const si of siMatches) {
        const texts = (si.match(/<t[^>]*>([\s\S]*?)<\/t>/g) || []).map((t) =>
          t.replace(/<[^>]+>/g, '')
            .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
        );
        shared.push(texts.join(''));
      }
    }

    const rowMatches = sheetXml.match(/<row[\s\S]*?<\/row>/g) || [];
    const csvLines = [];
    for (const rowXml of rowMatches) {
      const cells = [];
      const cellMatches = rowXml.match(/<c\b[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || [];
      for (const cXml of cellMatches) {
        const rMatch = cXml.match(/\br="([A-Z]+\d+)"/);
        const tMatch = cXml.match(/\bt="([^"]+)"/);
        const vMatch = cXml.match(/<v>([\s\S]*?)<\/v>/);
        const isMatch = cXml.match(/<t[^>]*>([\s\S]*?)<\/t>/);
        const colIdx = rMatch ? colLettersToIndex(rMatch[1]) : cells.length;
        let val = '';
        if (tMatch && tMatch[1] === 's' && vMatch) {
          val = shared[parseInt(vMatch[1], 10)] || '';
        } else if (tMatch && tMatch[1] === 'inlineStr' && isMatch) {
          val = isMatch[1].replace(/<[^>]+>/g, '');
        } else if (vMatch) {
          val = vMatch[1];
          // Convert Excel serial date (roughly 40000..50000) to YYYY-MM-DD when in column A
          const num = Number(val);
          if (colIdx === 0 && Number.isFinite(num) && num >= 36526 && num <= 55000) {
            const dt = new Date(Math.round((num - 25569) * 86400 * 1000));
            if (!Number.isNaN(dt.getTime())) val = dt.toISOString().slice(0, 10);
          }
        }
        cells[colIdx] = String(val).replace(/,/g, ' ');
      }
      csvLines.push(cells.join(','));
    }
    return parseFlightsFromText(csvLines.join('\n'));
  }

  async function importTableFile(file) {
    const name = (file.name || '').toLowerCase();
    if (name.endsWith('.xlsx')) {
      return parseXlsxFile(file);
    }
    if (name.endsWith('.xls')) {
      return { flights: [], warnings: ['旧版二进制 .xls 暂不支持纯浏览器直读，请在 Excel/WPS 另存为 .xlsx 或 .csv 后重试'] };
    }
    const text = await file.text();
    return parseFlightsFromText(text);
  }

  // ===== Flight Analytics Engine =====
  function computeFlightStats(flights, yearFilter) {
    const geo = root.FinHubWorldGeo;
    const apMap = getAirportIndex();
    const yearsSet = new Set();
    for (const f of flights) {
      if (f.date && /^\d{4}/.test(f.date)) yearsSet.add(f.date.slice(0, 4));
    }
    const availableYears = Array.from(yearsSet).sort().reverse();

    const filtered = yearFilter && yearFilter !== 'all'
      ? flights.filter((f) => String(f.date || '').startsWith(String(yearFilter)))
      : flights.slice();

    const resolved = [];
    const airportsVisited = new Set();
    const citiesVisited = new Set();
    const countriesVisited = new Set();
    const routeFreq = {};
    const airlineFreq = {};
    let totalKm = 0;
    let totalHr = 0;
    let totalCo2 = 0;
    let longest = null;
    let shortest = null;
    let north = null, south = null, east = null, west = null;

    for (const f of filtered) {
      const a = apMap[f.from];
      const b = apMap[f.to];
      if (!a || !b) continue;
      const m = geo
        ? geo.estimateFlightMetrics(a.lon, a.lat, b.lon, b.lat, { cabin: f.cabin || 'economy' })
        : { greatCircleKm: 0, outboundHr: 0, co2Kg: 0 };
      const item = { ...f, fromAp: a, toAp: b, km: m.greatCircleKm, hr: m.outboundHr, co2Kg: m.co2Kg };
      resolved.push(item);

      totalKm += m.greatCircleKm;
      totalHr += m.outboundHr;
      totalCo2 += m.co2Kg;

      [a, b].forEach((ap) => {
        airportsVisited.add(ap.code);
        citiesVisited.add(ap.cityZh);
        countriesVisited.add(ap.country);
        if (!north || ap.lat > north.lat) north = ap;
        if (!south || ap.lat < south.lat) south = ap;
        if (!east || ap.lon > east.lon) east = ap;
        if (!west || ap.lon < west.lon) west = ap;
      });

      const pairKey = [a.code, b.code].sort().join(' ↔ ');
      routeFreq[pairKey] = (routeFreq[pairKey] || 0) + 1;
      const al = f.airline || (f.flightNo ? f.flightNo.slice(0, 2) : 'OTHER');
      airlineFreq[al] = (airlineFreq[al] || 0) + 1;

      if (!longest || item.km > longest.km) longest = item;
      if (!shortest || item.km < shortest.km) shortest = item;
    }

    // Sort chronologically for dynamic timeline animation
    resolved.sort((x, y) => (x.date || '9999').localeCompare(y.date || '9999'));

    const topRouteEntry = Object.entries(routeFreq).sort((a, b) => b[1] - a[1])[0] || null;
    const topAirlineEntry = Object.entries(airlineFreq).sort((a, b) => b[1] - a[1])[0] || null;
    const earthLaps = totalKm / 40075;

    let persona = '启航探索者';
    if (totalKm >= 100000) persona = '星际领航官';
    else if (totalKm >= 50000) persona = '洲际穿梭者';
    else if (countriesVisited.size >= 6) persona = '跨国漫游家';
    else if (topRouteEntry && topRouteEntry[1] >= 4) persona = '黄金走廊通勤王';
    else if (resolved.length >= 10) persona = '高频云端行者';

    return {
      yearLabel: !yearFilter || yearFilter === 'all' ? '全部飞行足迹' : `${yearFilter} 年度飞行足迹`,
      availableYears,
      count: resolved.length,
      flights: resolved,
      airportsCount: airportsVisited.size,
      citiesCount: citiesVisited.size,
      countriesCount: countriesVisited.size,
      totalKm: Math.round(totalKm),
      earthLaps: Number(earthLaps.toFixed(2)),
      totalHr: Number(totalHr.toFixed(1)),
      totalCo2Kg: Math.round(totalCo2),
      topRoute: topRouteEntry ? { pair: topRouteEntry[0], count: topRouteEntry[1] } : null,
      topAirline: topAirlineEntry ? { code: topAirlineEntry[0], count: topAirlineEntry[1] } : null,
      longest,
      shortest,
      extremes: { north, south, east, west },
      persona
    };
  }

  // ===== Dual-Track Image Extraction Prompt (for ChatGPT / Gemini / Claude) =====
  function buildImageOcrPrompt() {
    return [
      '请仔细识别我上传的所有飞行截图（航旅纵横/飞常准/携程/登机牌/年度飞行总结），提取每一段航班信息。',
      '请严格只输出以下 CSV 格式代码块（不要多余解释；无法识别的日期或航班号可留空，机场尽量转换为标准 3 位 IATA 代码）：',
      '```csv',
      'date,from,to,flightNo,airline,cabin',
      '2026-01-14,PVG,HND,MU537,MU,economy',
      '```',
      '若图片仅展示年度汇总（无逐段记录），也请先列出你能确认的航线对（from,to）。'
    ].join('\n');
  }

  // ===== Multi-Platform AI Video & Image Prompt Generator =====
  function buildAiProductionPrompts(stats, platformId, styleId) {
    const style = AI_STYLES.find((s) => s.id === styleId) || AI_STYLES[0];
    const plat = AI_PLATFORMS.find((p) => p.id === platformId) || AI_PLATFORMS[0];
    const isYear = stats.yearLabel && !stats.yearLabel.includes('全部');
    const periodZh = isYear ? stats.yearLabel.slice(0, 4) + '年度' : '全部';
    const topCities = Array.from(new Set(stats.flights.flatMap((f) => [f.fromAp.cityZh, f.toAp.cityZh]))).slice(0, 8).join(' / ');
    const keyRoutes = stats.flights.slice(0, 6).map((f) => `${f.from}-${f.to}`).join(', ');
    const longestTxt = stats.longest ? `${stats.longest.fromAp.cityZh}(${stats.longest.from}) → ${stats.longest.toAp.cityZh}(${stats.longest.to}) ${stats.longest.km.toLocaleString('en-US')} km` : '—';
    const coverTitle = isYear
      ? `${stats.yearLabel.slice(0, 4)}年飞了${stats.totalKm >= 10000 ? (stats.totalKm / 10000).toFixed(1) + '万' : stats.totalKm}公里`
      : `飞过${stats.countriesCount}国${stats.airportsCount}座机场`;
    const safeTitle = Array.from(coverTitle).slice(0, 20).join('');

    const imagePrompt = [
      `【${plat.zh} · 海报生图指令 | 风格：${style.zh}】`,
      `画面主题：以中国（东经 105°E）为视觉正中心的世界航线地图海报，画幅 3:4 竖版（1080×1440），适配朋友圈与小绿书分享。`,
      `视觉风格：${style.en}。`,
      `核心数据文案（简洁清晰、留白充足、严禁遮挡航线）：`,
      `- 主标题：${safeTitle}`,
      `- 数据角标：${stats.count} 段航程 · ${stats.totalKm.toLocaleString('en-US')} km（绕地球 ${stats.earthLaps} 圈） · ${stats.totalHr} 小时`,
      `- 打卡节点：${stats.airportsCount} 座机场 / ${stats.citiesCount} 座城市 / ${stats.countriesCount} 个国家（${topCities || '待补充'}）`,
      `- 最远单程：${longestTxt}`,
      `- 航线弧线高亮：${keyRoutes || '以实际数据为准'}`,
      `构图约束：中国位于中央黄金位置，欧亚大陆在左、太平洋与北美完整在右；柔和球面大圆弧光带连接起终点，零杂乱文字重叠。`
    ].join('\n');

    const videoStoryboard = [
      `【${plat.zh} · 12 秒飞行短视频指令 | 风格：${style.zh}】`,
      `Aspect Ratio: 9:16 (1080×1920), 30fps, seamless loop-friendly cinema pacing.`,
      `Global Style: ${style.en}. China-centered world map (105°E centered).`,
      `[00–03s 镜头1 开场锚定] 从太空缓慢推进至以中国为中心的地球弧面，城市群暖光微闪，浮现极简标题：「${periodZh}飞行报告 · ${stats.count} 段航程」。`,
      `[03–07s 镜头2 航迹点亮] 沿真实飞行时间顺序（${keyRoutes || '示例航段'}），一道道发光球面大圆弧线自起点高速飞出并留下渐隐拖尾，途经最远航线 ${longestTxt} 时略作微慢镜特写。`,
      `[07–10s 镜头3 视野拉升] 镜头轻微环绕拉远俯瞰完整航网，右侧柔和浮现清晰数字面板：${stats.totalKm.toLocaleString('en-US')} km / 绕地球 ${stats.earthLaps} 圈 / ${stats.airportsCount} 机场。`,
      `[10–12s 镜头4 优雅定格] 航网呼吸发光收尾，留出充足暗角展示「${stats.persona} · By DAVYLAB」。`,
      `声音建议：低频氛围合成器渐起 + 轻柔客机起飞音/雷达微脉冲音效（无吵杂旁白）。`
    ].join('\n');

    const platformExtra = platformId === 'claude'
      ? `\n\n【Claude 专属增强】请直接生成一个单文件可运行的 HTML + SVG 交互式飞行回放卡片，支持播放/暂停时间轴并导出 1080×1440 静态图。`
      : platformId === 'flow'
        ? `\n\n【Google Flow 专属提示】将上述 4 个镜头拆为 4 段 3s Clip（保持相同 Seed 与暗夜地球材质描述），Clip 间用 Smooth Zoom / Whip Pan 衔接以保证航迹光色一致。`
        : platformId === 'general'
          ? `\n\n【MJ / 可灵 / 即梦精简词】China-centered world map, glowing great-circle flight arcs, ${style.en}, 3:4 vertical editorial poster, clean layout, 8k --ar 3:4`
          : '';

    const socialCopy = [
      `【朋友圈 / 小红书 / 小绿书配文参考】`,
      `标题（≤20字）：${safeTitle}`,
      `正文：`,
      `复盘了我的${periodZh}飞行轨迹 ✈️`,
      `一共飞了 ${stats.count} 段，累计 ${stats.totalKm.toLocaleString('en-US')} 公里，约等于绕地球 ${stats.earthLaps} 圈，累计在空 ${stats.totalHr} 小时。`,
      `打卡 ${stats.countriesCount} 国 ${stats.citiesCount} 城（${topCities || '多城'}），最远单程是 ${longestTxt}。`,
      `年度飞行关键词：${stats.persona}。你今年飞了多少公里？评论区报个坐标！`,
      `#年度飞行报告 #航线图 #旅行足迹 #航空迷`
    ].join('\n');

    return {
      title: safeTitle,
      imagePrompt: imagePrompt + platformExtra,
      videoStoryboard: videoStoryboard + platformExtra,
      socialCopy
    };
  }

  function downloadCsvTemplate() {
    const csv = [
      'date,from,to,flightNo,airline,cabin',
      '2026-01-14,PVG,HND,MU537,MU,economy',
      '2026-03-22,PVG,SIN,SQ831,SQ,business',
      '2026-05-01,PVG,LAX,MU583,MU,premium',
      '2026-09-29,PVG,CDG,AF111,AF,business'
    ].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'finhub-flight-template.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 3000);
  }

  root.FinHubFlightImport = {
    EXTRA_AIRPORTS,
    DEMO_FLIGHTS,
    AI_PLATFORMS,
    AI_STYLES,
    getAirportIndex,
    resolveAirport,
    loadStoredFlights,
    saveStoredFlights,
    parseFlightsFromText,
    importTableFile,
    computeFlightStats,
    buildImageOcrPrompt,
    buildAiProductionPrompts,
    downloadCsvTemplate
  };
})(typeof window !== 'undefined' ? window : globalThis);
