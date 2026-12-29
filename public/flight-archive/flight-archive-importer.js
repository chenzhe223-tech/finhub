/* ==========================================================================
   FinHub Flight Archive — Multi-Source Smart Importer & Mandatory Review Gate
   4 Channels:
     1. Standard JSON (davylab-flight-archive/1.0) one-click import
     2. Table Import (CSV / TSV / Excel .xlsx) with UTF-8/BOM/GB18030/GBK
        auto-decoding, visual column mapping, Haversine backfill & dedup
     3. Image / PDF Itinerary Extraction:
        - Track A: BYOK multimodal vision API (reuses FinHub API Key)
        - Track B: Key-Free copy standardized prompt + paste JSON parser
     4. Manual Fast Entry with fuzzy airport lookup
   Every import passes through the Mandatory Review Gate (Green / Yellow / Red)
   before writing to local IndexedDB/localStorage.
   ========================================================================== */
(function (root) {
  'use strict';

  function getStore() {
    if (typeof module !== 'undefined' && module.exports) {
      return require('./flight-archive-store.js');
    }
    return root.FinHubFlightArchiveStore;
  }

  const STANDARD_FIELDS = [
    { key: 'date', label: '起飞日期' },
    { key: 'flightNo', label: '航班号' },
    { key: 'airline', label: '航空公司' },
    { key: 'departure', label: '出发机场' },
    { key: 'arrival', label: '到达机场' },
    { key: 'depTime', label: '起飞时刻' },
    { key: 'arrTime', label: '到达时刻' },
    { key: 'distanceKm', label: '飞行里程(km)' },
    { key: 'status', label: '行程状态' },
    { key: 'ticketNo', label: '客票号' }
  ];

  // Header auto-matching patterns for 航旅纵横 / 飞常准 / 携程 / TripIt / Generic
  const HEADER_PATTERNS = {
    date: [/^(起飞日期|日期|航班日期|乘机日期|出发日期|date|flight\s*date|dep.*date)$/i, /(日期|date)/i],
    flightNo: [/^(航班号|航班|flight\s*no|flight\s*number|flight)$/i, /(航班号|flight)/i],
    airline: [/^(航空公司|航司|承运人|airline|carrier)$/i, /(航司|航空|airline|carrier)/i],
    departure: [/^(出发机场|起飞机场|出发地|始发机场|始发|出发|departure|from|origin|dep.*airport)$/i, /(出发|起飞|始发|origin|from|dep)/i],
    arrival: [/^(到达机场|降落机场|目的地|到达地|到达|arrival|to|dest|arr.*airport)$/i, /(到达|降落|目的|dest|arr)/i],
    depTime: [/^(起飞时刻|计划起飞|实际起飞|起飞时间|出发时间|dep.*time)$/i, /(起飞时间|出发时间|dep.*time)/i],
    arrTime: [/^(到达时刻|计划到达|实际到达|到达时间|降落时间|arr.*time)$/i, /(到达时间|降落时间|arr.*time)/i],
    distanceKm: [/^(飞行里程|里程|航程|距离|distance|km|miles)$/i, /(里程|距离|distance|km)/i],
    status: [/^(状态|行程状态|客票状态|status|ticket\s*status)$/i, /(状态|status)/i],
    ticketNo: [/^(客票号|票号|电子客票号|ticket\s*no|ticket)$/i, /(票号|ticket)/i]
  };

  function normalizeDate(raw) {
    if (!raw && raw !== 0) return '';
    // Excel serial date number
    if (typeof raw === 'number' && raw > 25000 && raw < 75000) {
      const utcDays = Math.floor(raw - 25569);
      const d = new Date(utcDays * 86400 * 1000);
      return d.toISOString().slice(0, 10);
    }
    const s = String(raw).trim();
    const m = s.match(/(\d{4})[\/\-.年](\d{1,2})[\/\-.月](\d{1,2})/);
    if (m) {
      return `${m[1]}-${String(m[2]).padStart(2, '0')}-${String(m[3]).padStart(2, '0')}`;
    }
    const compact = s.match(/^(\d{4})(\d{2})(\d{2})$/);
    if (compact) return `${compact[1]}-${compact[2]}-${compact[3]}`;
    return '';
  }

  function normalizeTime(raw) {
    if (!raw) return null;
    const m = String(raw).trim().match(/(\d{1,2}):(\d{2})/);
    if (!m) return null;
    return `${String(m[1]).padStart(2, '0')}:${m[2]}`;
  }

  function inferStatus(rawStatus, dateStr) {
    const s = String(rawStatus || '').trim().toLowerCase();
    if (s === 'upcoming' || s.includes('未使用') || s.includes('待出行') || s.includes('未飞') || s.includes('计划')) {
      return 'upcoming';
    }
    if (s === 'completed' || s.includes('已使用') || s.includes('已结束') || s.includes('已完成')) {
      return 'completed';
    }
    if (dateStr) {
      const today = new Date().toISOString().slice(0, 10);
      if (dateStr > today) return 'upcoming';
    }
    return 'completed';
  }

  function inferAirlineFromFlightNo(flightNo) {
    const code = String(flightNo || '').trim().toUpperCase().slice(0, 2);
    const map = {
      CA: '中国国航', MU: '东方航空', CZ: '南方航空', HU: '海南航空',
      ZH: '深圳航空', MF: '厦门航空', '3U': '四川航空', FM: '上海航空',
      HO: '吉祥航空', '9C': '春秋航空', SC: '山东航空', GS: '天津航空',
      JD: '首都航空', PN: '西部航空', KN: '中国联航', EU: '成都航空',
      G5: '华夏航空', GJ: '长龙航空', TV: '西藏航空', NS: '河北航空',
      CX: '国泰航空', HX: '香港航空', NX: '澳门航空', CI: '中华航空',
      BR: '长荣航空', SQ: '新加坡航空', NH: '全日空', JL: '日本航空',
      KE: '大韩航空', OZ: '韩亚航空', TG: '泰国国际航空', MH: '马来西亚航空',
      EK: '阿联酋航空', QR: '卡塔尔航空', EY: '阿提哈德航空', TK: '土耳其航空',
      LH: '汉莎航空', AF: '法国航空', KL: '荷兰皇家航空', BA: '英国航空',
      IB: '伊比利亚航空', LX: '瑞士国际航空', AY: '芬兰航空', SK: '北欧航空',
      QF: '澳洲航空', NZ: '新西兰航空', UA: '美国联合航空', DL: '达美航空',
      AA: '美国航空', AC: '加拿大航空'
    };
    return map[code] || '';
  }

  // ---------- Mandatory Review Gate Evaluation ----------
  function evaluateRecord(rawRec, idx, existingKeySet) {
    const store = getStore();
    const warnings = [];
    const errors = [];

    const dateStr = normalizeDate(rawRec.date);
    if (!dateStr) errors.push('缺失有效起飞日期');

    const year = dateStr ? parseInt(dateStr.slice(0, 4), 10) : (Number(rawRec.year) || null);
    const month = dateStr ? parseInt(dateStr.slice(5, 7), 10) : (Number(rawRec.month) || null);
    const flightNo = String(rawRec.flightNo || '').trim().toUpperCase();
    const airline = String(rawRec.airline || '').trim() || inferAirlineFromFlightNo(flightNo) || '未知航司';

    const depRes = store.resolveAirport(rawRec.departure, dateStr);
    const arrRes = store.resolveAirport(rawRec.arrival, dateStr);

    if (!depRes.airport) errors.push(`缺失或无法识别出发机场${typeof rawRec.departure === 'string' && rawRec.departure ? `（${rawRec.departure}）` : ''}`);
    if (!arrRes.airport) errors.push(`缺失或无法识别到达机场${typeof rawRec.arrival === 'string' && rawRec.arrival ? `（${rawRec.arrival}）` : ''}`);

    if (depRes.matchType === 'fuzzy') warnings.push(`出发机场经模糊匹配：${rawRec.departure} → ${depRes.airport.name}(${depRes.airport.iata})`);
    if (arrRes.matchType === 'fuzzy') warnings.push(`到达机场经模糊匹配：${rawRec.arrival} → ${arrRes.airport.name}(${arrRes.airport.iata})`);

    let distanceKm = rawRec.distanceKm != null && rawRec.distanceKm !== '' ? Math.round(Number(rawRec.distanceKm)) : null;
    if ((!Number.isFinite(distanceKm) || distanceKm <= 0) && depRes.airport && arrRes.airport) {
      distanceKm = store.haversineKm(depRes.airport.lat, depRes.airport.lon, arrRes.airport.lat, arrRes.airport.lon);
      warnings.push(`里程由大圆公式自动补算（${distanceKm.toLocaleString()} km）`);
    } else if (!Number.isFinite(distanceKm)) {
      distanceKm = null;
    }

    const scope = rawRec.scope || store.inferScope(depRes.airport, arrRes.airport);
    const status = inferStatus(rawRec.status || rawRec.ticketStatus, dateStr);
    const incomplete = Boolean(rawRec.incomplete || errors.length > 0 || !depRes.airport || !arrRes.airport || !dateStr);

    const record = {
      id: rawRec.id || `flt_${dateStr || 'nodate'}_${flightNo || 'NOFLT'}_${String(idx + 1).padStart(3, '0')}`,
      status,
      incomplete,
      date: dateStr || rawRec.date || '',
      year,
      month,
      airline,
      flightNo,
      depTime: normalizeTime(rawRec.depTime),
      arrTime: normalizeTime(rawRec.arrTime),
      departure: depRes.airport,
      arrival: arrRes.airport,
      distanceKm,
      scope,
      ticketNo: rawRec.ticketNo || null,
      ticketStatus: rawRec.ticketStatus || (status === 'upcoming' ? '未使用' : '已使用')
    };

    const dedupKey = store.makeDedupKey(record);
    const isDuplicate = Boolean(existingKeySet && dedupKey && existingKeySet.has(dedupKey));
    if (isDuplicate) {
      warnings.push('与本地已有行程重复（可跳过或覆盖）');
    }

    let level = 'green';
    if (errors.length > 0 || incomplete) level = 'red';
    else if (warnings.length > 0) level = 'yellow';

    return {
      reviewId: `rev_${idx}_${Math.random().toString(36).slice(2, 7)}`,
      level,
      errors,
      warnings,
      isDuplicate,
      dedupKey,
      included: !isDuplicate, // Duplicates skipped by default; incomplete rows included so user can fix or uncheck
      rawDeparture: typeof rawRec.departure === 'string' ? rawRec.departure : (rawRec.departure && rawRec.departure.name) || '',
      rawArrival: typeof rawRec.arrival === 'string' ? rawRec.arrival : (rawRec.arrival && rawRec.arrival.name) || '',
      record
    };
  }

  function buildReviewBatch(rawRecords, existingFlights, sourceLabel) {
    const store = getStore();
    const existingKeys = new Set((existingFlights || []).map((f) => store.makeDedupKey(f)));
    const batchSeen = new Set();
    const items = [];

    for (let i = 0; i < (rawRecords || []).length; i++) {
      const ev = evaluateRecord(rawRecords[i], i, existingKeys);
      if (!ev.isDuplicate && ev.dedupKey && batchSeen.has(ev.dedupKey)) {
        ev.isDuplicate = true;
        ev.warnings.push('与本次导入批次内其他记录重复');
        if (ev.level === 'green') ev.level = 'yellow';
        ev.included = false;
      }
      if (ev.dedupKey) batchSeen.add(ev.dedupKey);
      items.push(ev);
    }

    return summarizeReviewBatch(items, sourceLabel);
  }

  function summarizeReviewBatch(items, sourceLabel) {
    let green = 0, yellow = 0, red = 0, duplicates = 0, includedCount = 0;
    for (let i = 0; i < items.length; i++) {
      if (items[i].level === 'green') green += 1;
      else if (items[i].level === 'yellow') yellow += 1;
      else red += 1;
      if (items[i].isDuplicate) duplicates += 1;
      if (items[i].included) includedCount += 1;
    }
    return {
      source: sourceLabel || '导入批次',
      total: items.length,
      green,
      yellow,
      red,
      duplicates,
      includedCount,
      items
    };
  }

  function patchReviewItemAirport(item, side, airportEntry) {
    const store = getStore();
    const resolved = store.resolveAirport(airportEntry, item.record.date).airport;
    if (!resolved) return item;
    if (side === 'departure') item.record.departure = resolved;
    else item.record.arrival = resolved;

    if (item.record.departure && item.record.arrival) {
      if (!item.record.distanceKm || item.record.distanceKm <= 0) {
        item.record.distanceKm = store.haversineKm(
          item.record.departure.lat, item.record.departure.lon,
          item.record.arrival.lat, item.record.arrival.lon
        );
      }
      item.record.scope = store.inferScope(item.record.departure, item.record.arrival);
    }
    // Re-evaluate flags
    const errs = [];
    if (!item.record.date) errs.push('缺失有效起飞日期');
    if (!item.record.departure) errs.push('缺失出发机场');
    if (!item.record.arrival) errs.push('缺失到达机场');
    item.errors = errs;
    item.record.incomplete = errs.length > 0;
    item.level = errs.length > 0 ? 'red' : (item.warnings.length > 0 ? 'yellow' : 'green');
    item.included = true;
    return item;
  }

  function commitReviewBatch(existingFlights, reviewBatch, options) {
    const opts = options || {};
    const mode = opts.mode || 'merge'; // 'replace' | 'merge'
    const dedupPolicy = opts.dedupPolicy || 'skip'; // 'skip' | 'overwrite'
    const store = getStore();

    const selected = (reviewBatch.items || []).filter((it) => it.included).map((it) => it.record);
    if (mode === 'replace') {
      return selected;
    }

    const base = Array.isArray(existingFlights) ? existingFlights.slice() : [];
    const indexByKey = new Map();
    base.forEach((f, idx) => indexByKey.set(store.makeDedupKey(f), idx));

    for (let i = 0; i < selected.length; i++) {
      const rec = selected[i];
      const key = store.makeDedupKey(rec);
      if (indexByKey.has(key)) {
        if (dedupPolicy === 'overwrite') {
          base[indexByKey.get(key)] = rec;
        }
      } else {
        indexByKey.set(key, base.length);
        base.push(rec);
      }
    }
    return base;
  }

  // ---------- Channel 1: Standard JSON Parser ----------
  function parseJsonText(text, existingFlights, sourceLabel) {
    const cleaned = String(text || '')
      .trim()
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    if (!cleaned) throw new Error('JSON 内容为空');

    let parsed;
    try {
      parsed = JSON.parse(cleaned);
    } catch (e) {
      // Try extracting first JSON object/array from pasted AI response
      const m = cleaned.match(/(\{[\s\S]*\}|\[[\s\S]*\])/);
      if (!m) throw new Error('无法解析 JSON 格式，请检查括号与引号是否完整');
      parsed = JSON.parse(m[1]);
    }

    const flights = Array.isArray(parsed)
      ? parsed
      : (parsed && Array.isArray(parsed.flights) ? parsed.flights : null);
    if (!flights) throw new Error('JSON 中未找到 flights 数组（需符合 davylab-flight-archive/1.0 格式）');

    const src = (parsed && parsed.source) || sourceLabel || '标准 JSON 导入';
    const batch = buildReviewBatch(flights, existingFlights, src);
    batch.isStandardSchema = Boolean(parsed && parsed.schema === 'davylab-flight-archive/1.0');
    return batch;
  }

  // ---------- Channel 2: Multi-Encoding CSV / TSV & Native XLSX Parser ----------
  function decodeTextBuffer(arrayBuffer) {
    const bytes = new Uint8Array(arrayBuffer);
    if (bytes.length >= 3 && bytes[0] === 0xEF && bytes[1] === 0xBB && bytes[2] === 0xBF) {
      return { text: new TextDecoder('utf-8').decode(bytes.subarray(3)), encoding: 'UTF-8 BOM' };
    }
    try {
      const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      return { text, encoding: 'UTF-8' };
    } catch (_) {
      for (const enc of ['gb18030', 'gbk', 'utf-16le']) {
        try {
          const text = new TextDecoder(enc).decode(bytes);
          return { text, encoding: enc.toUpperCase() };
        } catch (__) {}
      }
      return { text: new TextDecoder('utf-8').decode(bytes), encoding: 'UTF-8 (fallback)' };
    }
  }

  function parseCsvRows(text) {
    const cleaned = String(text || '').replace(/^\uFEFF/, '');
    const firstLine = cleaned.split(/\r?\n/)[0] || '';
    const delimiter = (firstLine.split('\t').length > firstLine.split(',').length) ? '\t' : ',';
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < cleaned.length; i++) {
      const ch = cleaned[i];
      if (inQuotes) {
        if (ch === '"' && cleaned[i + 1] === '"') {
          field += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === delimiter) {
          row.push(field.trim());
          field = '';
        } else if (ch === '\n' || ch === '\r') {
          if (ch === '\r' && cleaned[i + 1] === '\n') i += 1;
          row.push(field.trim());
          if (row.some((cell) => cell !== '')) rows.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }
    row.push(field.trim());
    if (row.some((cell) => cell !== '')) rows.push(row);
    return rows;
  }

  async function unzipXlsxEntries(arrayBuffer) {
    const view = new DataView(arrayBuffer);
    const bytes = new Uint8Array(arrayBuffer);
    const entries = {};

    // Locate End of Central Directory (0x06054b50)
    let eocd = -1;
    for (let i = bytes.length - 22; i >= Math.max(0, bytes.length - 65557); i--) {
      if (view.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error('无效的 .xlsx 压缩包结构');

    const cdSize = view.getUint32(eocd + 12, true);
    const cdOffset = view.getUint32(eocd + 16, true);
    let pos = cdOffset;
    const dec = new TextDecoder('utf-8');

    while (pos < cdOffset + cdSize) {
      if (view.getUint32(pos, true) !== 0x02014b50) break;
      const method = view.getUint16(pos + 10, true);
      const compSize = view.getUint32(pos + 20, true);
      const nameLen = view.getUint16(pos + 28, true);
      const extraLen = view.getUint16(pos + 30, true);
      const commentLen = view.getUint16(pos + 32, true);
      const localOffset = view.getUint32(pos + 42, true);
      const name = dec.decode(bytes.subarray(pos + 46, pos + 46 + nameLen));

      if (name === 'xl/sharedStrings.xml' || name === 'xl/worksheets/sheet1.xml') {
        const lhNameLen = view.getUint16(localOffset + 26, true);
        const lhExtraLen = view.getUint16(localOffset + 28, true);
        const dataStart = localOffset + 30 + lhNameLen + lhExtraLen;
        const slice = bytes.subarray(dataStart, dataStart + compSize);
        if (method === 0) {
          entries[name] = dec.decode(slice);
        } else if (method === 8 && typeof DecompressionStream !== 'undefined') {
          const ds = new DecompressionStream('deflate-raw');
          const stream = new Response(new Blob([slice]).stream().pipeThrough(ds));
          entries[name] = await stream.text();
        }
      }
      pos += 46 + nameLen + extraLen + commentLen;
    }
    return entries;
  }

  function decodeXmlEntities(s) {
    return String(s || '')
      .replace(/&amp;/g, '&')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>')
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'");
  }

  function colLettersToIndex(letters) {
    let n = 0;
    for (let i = 0; i < letters.length; i++) {
      n = n * 26 + (letters.charCodeAt(i) - 64);
    }
    return n - 1;
  }

  async function parseXlsxRows(arrayBuffer) {
    const entries = await unzipXlsxEntries(arrayBuffer);
    const shared = [];
    if (entries['xl/sharedStrings.xml']) {
      const siRe = /<si\b[^>]*>([\s\S]*?)<\/si>/g;
      let m;
      while ((m = siRe.exec(entries['xl/sharedStrings.xml'])) !== null) {
        const parts = [];
        const tRe = /<t\b[^>]*>([\s\S]*?)<\/t>/g;
        let tm;
        while ((tm = tRe.exec(m[1])) !== null) parts.push(decodeXmlEntities(tm[1]));
        shared.push(parts.join(''));
      }
    }
    const sheetXml = entries['xl/worksheets/sheet1.xml'];
    if (!sheetXml) throw new Error('Excel 文件中未找到 sheet1.xml');

    const rows = [];
    const rowRe = /<row\b[^>]*>([\s\S]*?)<\/row>/g;
    let rm;
    while ((rm = rowRe.exec(sheetXml)) !== null) {
      const rowArr = [];
      const cellRe = /<c\b([^>]*)>([\s\S]*?)<\/c>/g;
      let cm;
      while ((cm = cellRe.exec(rm[1])) !== null) {
        const attrs = cm[1];
        const body = cm[2];
        const refM = attrs.match(/r="([A-Z]+)\d+"/);
        const colIdx = refM ? colLettersToIndex(refM[1]) : rowArr.length;
        const typeM = attrs.match(/t="([^"]+)"/);
        const cellType = typeM ? typeM[1] : '';
        let val = '';
        if (cellType === 'inlineStr') {
          const it = body.match(/<t\b[^>]*>([\s\S]*?)<\/t>/);
          val = it ? decodeXmlEntities(it[1]) : '';
        } else {
          const vm = body.match(/<v>([\s\S]*?)<\/v>/);
          if (vm) {
            if (cellType === 's') val = shared[parseInt(vm[1], 10)] || '';
            else val = decodeXmlEntities(vm[1]);
          }
        }
        rowArr[colIdx] = val;
      }
      if (rowArr.some((v) => v !== undefined && String(v).trim() !== '')) {
        rows.push(rowArr.map((v) => (v === undefined ? '' : String(v).trim())));
      }
    }
    return rows;
  }

  function autoDetectColumnMapping(headers) {
    const mapping = {};
    const usedCols = new Set();
    Object.keys(HEADER_PATTERNS).forEach((field) => {
      const patterns = HEADER_PATTERNS[field];
      for (let p = 0; p < patterns.length; p++) {
        let hit = -1;
        for (let c = 0; c < headers.length; c++) {
          if (usedCols.has(c)) continue;
          if (patterns[p].test(String(headers[c] || '').trim())) {
            hit = c;
            break;
          }
        }
        if (hit >= 0) {
          mapping[field] = hit;
          usedCols.add(hit);
          break;
        }
      }
    });
    return mapping;
  }

  function mapRowsToReviewBatch(headers, dataRows, mapping, existingFlights, sourceLabel) {
    const rawRecords = [];
    for (let i = 0; i < dataRows.length; i++) {
      const r = dataRows[i];
      if (!r || !r.some((v) => String(v || '').trim() !== '')) continue;
      const get = (field) => {
        const idx = mapping[field];
        return (idx !== undefined && idx !== null && idx >= 0 && idx < r.length) ? r[idx] : '';
      };
      const distRaw = String(get('distanceKm') || '').replace(/[^\d.]/g, '');
      rawRecords.push({
        date: get('date'),
        flightNo: get('flightNo'),
        airline: get('airline'),
        departure: get('departure'),
        arrival: get('arrival'),
        depTime: get('depTime'),
        arrTime: get('arrTime'),
        distanceKm: distRaw ? Number(distRaw) : null,
        status: get('status'),
        ticketNo: get('ticketNo') || null
      });
    }
    return buildReviewBatch(rawRecords, existingFlights, sourceLabel);
  }

  async function inspectTableBuffer(arrayBuffer, fileName) {
    const lower = String(fileName || '').toLowerCase();
    let rows;
    let encoding = 'XLSX';
    if (lower.endsWith('.xlsx')) {
      rows = await parseXlsxRows(arrayBuffer);
    } else {
      const dec = decodeTextBuffer(arrayBuffer);
      encoding = dec.encoding;
      rows = parseCsvRows(dec.text);
    }
    if (!rows || rows.length < 2) {
      throw new Error('表格内容不足（至少需要 1 行表头 + 1 行数据）');
    }
    const headers = rows[0];
    const dataRows = rows.slice(1);
    const mapping = autoDetectColumnMapping(headers);
    return {
      fileName: fileName || 'table.csv',
      encoding,
      headers,
      dataRows,
      sampleRows: dataRows.slice(0, 3),
      mapping
    };
  }

  // ---------- Channel 3: Image / PDF Dual-Track Extraction ----------
  function getStandardExtractionPrompt() {
    return [
      '请仔细识别我上传的飞行行程截图 / 登机牌 / 电子客票 PDF，提取所有航班记录，并严格只输出如下 JSON 格式（不要输出额外解释文字）：',
      '{',
      '  "schema": "davylab-flight-archive/1.0",',
      '  "source": "AI 行程单识别导入",',
      '  "flights": [',
      '    {',
      '      "date": "YYYY-MM-DD",',
      '      "airline": "航空公司中文名（如东方航空）",',
      '      "flightNo": "航班号（如MU551）",',
      '      "depTime": "HH:MM 或 null",',
      '      "arrTime": "HH:MM 或 null",',
      '      "departure": "出发机场中文名或IATA三字码（如上海浦东 或 PVG）",',
      '      "arrival": "到达机场中文名或IATA三字码（如伦敦希思罗 或 LHR）",',
      '      "distanceKm": 9247,',
      '      "status": "completed 或 upcoming"',
      '    }',
      '  ]',
      '}',
      '规则：1) 若截图无里程，distanceKm 填 null（系统会自动按大圆公式补算）；2) 若某字段看不清或缺失，填 null，切勿编造；3) 按时间顺序完整列出所有航段。'
    ].join('\n');
  }

  function detectExistingFinHubByokKey() {
    // Reuse any existing FinHub session/local API key without storing secrets in repo
    try {
      if (root.FinHubGlobalSecurity && typeof root.FinHubGlobalSecurity.getState === 'function') {
        const s = root.FinHubGlobalSecurity.getState();
        if (s && s.customApiKey) return { provider: s.aiProvider || 'gemini', apiKey: s.customApiKey };
      }
    } catch (_) {}
    try {
      if (typeof localStorage !== 'undefined') {
        const gKey = localStorage.getItem('finhub_byok_api_key') || localStorage.getItem('gfi_gemini_key') || localStorage.getItem('gfi_openai_key');
        const gProv = localStorage.getItem('finhub_byok_provider') || 'gemini';
        if (gKey) return { provider: gProv, apiKey: gKey };
      }
    } catch (_) {}
    return { provider: 'gemini', apiKey: '' };
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const res = String(reader.result || '');
        const idx = res.indexOf(',');
        resolve({
          mimeType: file.type || 'image/jpeg',
          base64: idx >= 0 ? res.slice(idx + 1) : res
        });
      };
      reader.onerror = () => reject(new Error('文件读取失败'));
      reader.readAsDataURL(file);
    });
  }

  async function extractFlightsWithByok(files, config, existingFlights) {
    const provider = (config && config.provider) || 'gemini';
    const apiKey = String((config && config.apiKey) || '').trim();
    if (!apiKey) throw new Error('请先输入 API Key，或使用下方「免 Key 兜底模式」复制 Prompt 后粘贴 JSON');

    const prompt = getStandardExtractionPrompt();
    const encodedFiles = [];
    for (let i = 0; i < files.length; i++) {
      encodedFiles.push(await fileToBase64(files[i]));
    }

    let rawText = '';
    if (provider === 'gemini') {
      const model = (config && config.model) || 'gemini-2.5-flash';
      const parts = [{ text: prompt }];
      encodedFiles.forEach((f) => {
        parts.push({ inline_data: { mime_type: f.mimeType, data: f.base64 } });
      });
      const resp = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [{ parts }],
            generationConfig: { responseMimeType: 'application/json', temperature: 0.1 }
          })
        }
      );
      if (!resp.ok) throw new Error(`Gemini 接口返回 HTTP ${resp.status}`);
      const json = await resp.json();
      rawText = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    } else {
      const baseUrl = ((config && config.baseUrl) || 'https://api.openai.com/v1').replace(/\/$/, '');
      const model = (config && config.model) || 'gpt-4o-mini';
      const content = [{ type: 'text', text: prompt }];
      encodedFiles.forEach((f) => {
        content.push({ type: 'image_url', image_url: { url: `data:${f.mimeType};base64,${f.base64}` } });
      });
      const resp = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
        body: JSON.stringify({ model, temperature: 0.1, messages: [{ role: 'user', content }] })
      });
      if (!resp.ok) throw new Error(`视觉模型接口返回 HTTP ${resp.status}`);
      const json = await resp.json();
      rawText = json?.choices?.[0]?.message?.content || '';
    }

    if (!rawText) throw new Error('模型未返回有效文本');
    return parseJsonText(rawText, existingFlights, `AI 多模态识别（${files.length} 个文件）`);
  }

  // ---------- Channel 4: Manual Fast Entry ----------
  function createManualReviewBatch(formInput, existingFlights) {
    return buildReviewBatch([formInput], existingFlights, '手动极速补录');
  }

  const api = {
    STANDARD_FIELDS,
    normalizeDate,
    normalizeTime,
    evaluateRecord,
    buildReviewBatch,
    summarizeReviewBatch,
    patchReviewItemAirport,
    commitReviewBatch,
    parseJsonText,
    decodeTextBuffer,
    parseCsvRows,
    inspectTableBuffer,
    autoDetectColumnMapping,
    mapRowsToReviewBatch,
    getStandardExtractionPrompt,
    detectExistingFinHubByokKey,
    extractFlightsWithByok,
    createManualReviewBatch
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.FinHubFlightArchiveImporter = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
