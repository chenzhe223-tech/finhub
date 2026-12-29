// FinHub Global Security & Four-Flow AI Radar API
// Endpoints:
//   GET  /api/security-radar          -> Four-flow telemetry + GSRI quantitative score + OSINT snapshot
//   POST /api/security-radar/ai-brief -> Cross-flow AI resonance brief & custom scenario Q&A
// Data Sources (Zero-Key Public / OSINT, strict fallback & transparent provenance):
//   1. Trade Flow:     KV latest_trade_quarterly_v1 + FRED Deep Sea Freight PPI + Yahoo (BOAT/BDRY/BZ=F) + GDELT maritime alerts
//   2. Capital Flow:   Yahoo Finance real-time quotes (GC=F, BZ=F, ^VIX, DX-Y.NYB, ^TNX, ITA, BOAT, JETS, HYG, TLT, EEM, CHF=X)
//   3. Aviation Flow:  OpenSky Network REST API (4 monitored FIR bounding boxes) + GDELT NOTAM/airspace headlines + JETS proxy
//   4. US Naval OSINT: USNI News RSS + GDELT Naval/CSG 14d OSINT articles mapped onto US Navy CSG/ARG baseline catalog

const KV_SNAPSHOT_KEY = 'latest_security_radar_v1';
const KV_AI_BRIEF_PREFIX = 'security_radar_ai_brief_v1:';
const SNAPSHOT_TTL_SEC = 1800; // 30 min
const AI_BRIEF_TTL_SEC = 3600; // 60 min

const CORS_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type'
};

const WEIGHTS = { trade: 0.25, capital: 0.25, aviation: 0.20, naval: 0.30 };

const ALERT_LEVELS = [
  { code: 'L1', min: 0,  max: 24,  label: '平稳运行', labelEn: 'STABLE',   color: '#059669', darkColor: '#34D399' },
  { code: 'L2', min: 25, max: 44,  label: '常态关注', labelEn: 'GUARDED',  color: '#2563EB', darkColor: '#60A5FA' },
  { code: 'L3', min: 45, max: 64,  label: '区域戒备', labelEn: 'ELEVATED', color: '#D97706', darkColor: '#FBBF24' },
  { code: 'L4', min: 65, max: 79,  label: '高度紧张', labelEn: 'HIGH',     color: '#EA580C', darkColor: '#FB923C' },
  { code: 'L5', min: 80, max: 100, label: '危机预警', labelEn: 'CRITICAL', color: '#DC2626', darkColor: '#F87171' }
];

const CHOKEPOINTS = [
  { id: 'bab-el-mandeb', name: '曼德海峡 / 红海航道', theaterId: 'middle-east', lat: 12.6, lon: 43.3, shareLabel: '~12% 全球海运 · ~30% 集装箱', baselineRisk: 66, detourImpact: '绕行好望角增加 10–14 天航程与保费溢价', matchTerms: ['red sea', 'bab el-mandeb', 'bab al-mandab', 'houthi', 'suez', 'aden'] },
  { id: 'hormuz', name: '霍尔木兹海峡', theaterId: 'middle-east', lat: 26.5, lon: 56.3, shareLabel: '~20% 全球石油与 LNG 海运', baselineRisk: 56, detourImpact: '全球原油定价最敏感节点，缺乏等量陆路替代', matchTerms: ['hormuz', 'persian gulf', 'oman gulf', 'iran tanker', 'iran navy'] },
  { id: 'malacca', name: '马六甲海峡', theaterId: 'west-pacific', lat: 2.5, lon: 101.2, shareLabel: '~25% 全球海运 · 东亚能源干线', baselineRisk: 32, detourImpact: '绕行巽他/龙目海峡将显著拉长东亚能源与集装箱周转', matchTerms: ['malacca', 'singapore strait', 'south china sea shipping'] },
  { id: 'taiwan-strait', name: '台湾海峡', theaterId: 'west-pacific', lat: 24.1, lon: 119.5, shareLabel: '~40% 主力集装箱船队高频水道', baselineRisk: 50, detourImpact: '全球先进半导体与电子制造供应链咽喉', matchTerms: ['taiwan strait', 'taiwan', 'east china sea'] },
  { id: 'bosphorus', name: '博斯普鲁斯 / 黑海航道', theaterId: 'eastern-europe', lat: 41.1, lon: 29.1, shareLabel: '黑海粮食与欧亚原油核心出海口', baselineRisk: 60, detourImpact: '水雷/无人艇袭击直接推升黑海粮价与战争险费率', matchTerms: ['black sea', 'bosphorus', 'odessa', 'grain corridor', 'crimea'] },
  { id: 'panama', name: '巴拿马运河', theaterId: 'americas-panama', lat: 9.1, lon: -79.7, shareLabel: '~5% 全球海运 · 美东-亚洲快线', baselineRisk: 34, detourImpact: '通航量/加勒比航运安全波动影响美湾 LNG 与集装箱运价', matchTerms: ['panama canal', 'panama shipping', 'gatun', 'caribbean', 'cuba', 'havana', 'florida strait'] }
];

const AIRSPACE_ZONES = [
  { id: 'mideast-gulf', name: '中东 · 波斯湾与红海空域', theaterId: 'middle-east', bbox: { lamin: 12.0, lomin: 34.0, lamax: 32.0, lomax: 58.0 }, lat: 23.5, lon: 46.0, baselineFlights: 420, notamLevel: 2, notamLabel: 'Level 2 · 高危绕飞区', notamNote: '红海南部、也门、叙利亚与伊拉克部分空域维持绕飞与高度限制' },
  { id: 'easteurope-blacksea', name: '东欧 · 黑海与俄乌空域', theaterId: 'eastern-europe', bbox: { lamin: 41.0, lomin: 24.0, lamax: 53.0, lomax: 42.0 }, lat: 47.0, lon: 33.0, baselineFlights: 260, notamLevel: 1, notamLabel: 'Level 1 · 禁飞核心区', notamNote: '乌克兰及交火边境持续禁飞，欧亚商业航线长期绕道' },
  { id: 'east-med', name: '东地中海 · 黎凡特走廊', theaterId: 'middle-east', bbox: { lamin: 30.5, lomin: 27.0, lamax: 37.5, lomax: 37.5 }, lat: 34.0, lon: 32.5, baselineFlights: 290, notamLevel: 2, notamLabel: 'Level 2 · GNSS 干扰区', notamNote: '黎凡特与塞浦路斯周边常态监测到民航 GPS 导航干扰' },
  { id: 'westpac-taiwan', name: '西太 · 台海与东海走廊', theaterId: 'west-pacific', bbox: { lamin: 18.0, lomin: 115.0, lamax: 31.0, lomax: 129.0 }, lat: 24.5, lon: 122.0, baselineFlights: 540, notamLevel: 3, notamLabel: 'Level 3 · 高频监测区', notamNote: '常规高密度航路，重点观测演训期临时 NOTAM 禁航区偏离' },
  { id: 'caribbean-americas', name: '美洲 · 加勒比与佛罗里达海峡空域', theaterId: 'americas-panama', bbox: { lamin: 17.5, lomin: -86.0, lamax: 26.5, lomax: -72.0 }, lat: 22.8, lon: -80.5, baselineFlights: 360, notamLevel: 3, notamLabel: 'Level 3 · 加勒比监测区', notamNote: '覆盖古巴哈瓦那 FIR、佛罗里达海峡及加勒比主航道，监测军事演训与突发冲突期航班改道' }
];

const CAPITAL_TICKERS = [
  { id: 'gold',         ticker: 'GC=F',     name: 'COMEX 黄金',      category: '避险核心', riskDir: 'up',   unit: '$/oz' },
  { id: 'brent',        ticker: 'BZ=F',     name: '布伦特原油',      category: '能源溢价', riskDir: 'up',   unit: '$/bbl' },
  { id: 'vix',          ticker: '^VIX',     name: 'CBOE 恐慌 VIX',   category: '波动脉冲', riskDir: 'up',   unit: 'pts' },
  { id: 'dxy',          ticker: 'DX-Y.NYB', name: '美元指数 DXY',    category: '美元回流', riskDir: 'up',   unit: 'idx' },
  { id: 'us10y',        ticker: '^TNX',     name: '美债 10Y 收益率', category: '主权避险', riskDir: 'down', unit: '%' },
  { id: 'defense_etf',  ticker: 'ITA',      name: '美国军工 ETF',    category: '军工资金', riskDir: 'up',   unit: '$' },
  { id: 'shipping_etf', ticker: 'BOAT',     name: '全球海运 ETF',    category: '航运溢价', riskDir: 'up',   unit: '$' },
  { id: 'airlines_etf', ticker: 'JETS',     name: '全球航空 ETF',    category: '空域承压', riskDir: 'down', unit: '$' },
  { id: 'hyg',          ticker: 'HYG',      name: '高收益信用债',    category: '信用偏好', riskDir: 'down', unit: '$' },
  { id: 'tlt',          ticker: 'TLT',      name: '20Y+ 长久期美债', category: '久期避险', riskDir: 'up',   unit: '$' },
  { id: 'eem',          ticker: 'EEM',      name: '新兴市场 ETF',    category: '跨境撤离', riskDir: 'down', unit: '$' },
  { id: 'usdchf',       ticker: 'CHF=X',    name: '美元/瑞郎',       category: '传统避险', riskDir: 'down', unit: 'FX' }
];

const US_NAVAL_CATALOG = [
  { hull: 'CVN-73', name: '乔治·华盛顿号', nameEn: 'USS George Washington', type: 'CSG', fleet: '7th', homeport: '日本横须贺', region: '西太平洋 / 东海-菲律宾海', status: '前沿战备巡航', statusLevel: 'deployed', lat: 27.5, lon: 133.5, theaterId: 'west-pacific', keywords: ['george washington', 'cvn-73', 'cvn 73'] },
  { hull: 'CVN-72', name: '亚伯拉罕·林肯号', nameEn: 'USS Abraham Lincoln', type: 'CSG', fleet: '5th', homeport: '美国圣迭戈', region: '阿拉伯海 / 阿曼湾 (CENTCOM)', status: '海外战区部署', statusLevel: 'deployed', lat: 18.8, lon: 60.5, theaterId: 'middle-east', keywords: ['abraham lincoln', 'cvn-72', 'cvn 72'] },
  { hull: 'CVN-75', name: '哈里·杜鲁门号', nameEn: 'USS Harry S. Truman', type: 'CSG', fleet: '6th', homeport: '美国诺福克', region: '东地中海 / 红海机动区', status: '海外战区部署', statusLevel: 'deployed', lat: 34.2, lon: 24.5, theaterId: 'middle-east', keywords: ['harry s. truman', 'uss truman', 'cvn-75', 'cvn 75'] },
  { hull: 'CVN-70', name: '卡尔·文森号', nameEn: 'USS Carl Vinson', type: 'CSG', fleet: '7th', homeport: '美国圣迭戈', region: '南海 / 菲律宾海机动区', status: '印太前沿巡航', statusLevel: 'deployed', lat: 16.5, lon: 124.5, theaterId: 'west-pacific', keywords: ['carl vinson', 'cvn-70', 'cvn 70'] },
  { hull: 'CVN-78', name: '杰拉尔德·福特号', nameEn: 'USS Gerald R. Ford', type: 'CSG', fleet: '2nd', homeport: '美国诺福克', region: '大西洋 / 东海岸战备演训', status: '战备演训 / 机动待命', statusLevel: 'underway', lat: 35.8, lon: -70.5, theaterId: 'eastern-europe', keywords: ['gerald r. ford', 'uss ford', 'cvn-78', 'cvn 78'] },
  { hull: 'CVN-71', name: '西奥多·罗斯福号', nameEn: 'USS Theodore Roosevelt', type: 'CSG', fleet: '3rd', homeport: '美国圣迭戈', region: '东太平洋 / 美西演训海域', status: '轮换休整 / 战备训练', statusLevel: 'underway', lat: 32.0, lon: -121.0, theaterId: 'west-pacific', keywords: ['theodore roosevelt', 'cvn-71', 'cvn 71'] },
  { hull: 'CVN-68', name: '尼米兹号', nameEn: 'USS Nimitz', type: 'CSG', fleet: '3rd', homeport: '美国布雷默顿', region: '美西母港 / 太平洋机动', status: '母港维护 / 战备评估', statusLevel: 'inport', lat: 45.5, lon: -126.5, theaterId: 'west-pacific', keywords: ['uss nimitz', 'cvn-68', 'cvn 68'] },
  { hull: 'CVN-69', name: '艾森豪威尔号', nameEn: 'USS Dwight D. Eisenhower', type: 'CSG', fleet: '2nd', homeport: '美国诺福克', region: '弗吉尼亚母港整修', status: '周期性船厂维护', statusLevel: 'inport', lat: 37.2, lon: -76.0, theaterId: 'americas-panama', keywords: ['eisenhower', 'cvn-69', 'cvn 69'] },
  { hull: 'LHA-6', name: '美利坚号两栖戒备群', nameEn: 'USS America ARG', type: 'ARG', fleet: '7th', homeport: '日本佐世保', region: '东海 / 冲绳周边', status: '前沿两栖巡航', statusLevel: 'deployed', lat: 26.2, lon: 127.8, theaterId: 'west-pacific', keywords: ['uss america', 'lha-6', 'america arg'] },
  { hull: 'LHD-1', name: '黄蜂号两栖戒备群', nameEn: 'USS Wasp ARG', type: 'ARG', fleet: '6th', homeport: '美国诺福克', region: '地中海 / 欧洲前沿', status: '前沿两栖战备', statusLevel: 'deployed', lat: 35.5, lon: 15.0, theaterId: 'eastern-europe', keywords: ['uss wasp', 'lhd-1', 'wasp arg'] }
];

const REGION_HINTS = [
  { regex: /red sea|bab el-mandeb|aden/i, region: '红海 / 曼德海峡前沿', fleet: '5th', theaterId: 'middle-east', lat: 16.5, lon: 41.2, statusLevel: 'deployed' },
  { regex: /persian gulf|arabian sea|strait of hormuz|gulf of oman|centcom/i, region: '阿拉伯海 / 波斯湾 (CENTCOM)', fleet: '5th', theaterId: 'middle-east', lat: 21.0, lon: 59.5, statusLevel: 'deployed' },
  { regex: /mediterranean|eastern med|sixth fleet|6th fleet|adriatic/i, region: '地中海 / 第 6 舰队防区', fleet: '6th', theaterId: 'eastern-europe', lat: 35.2, lon: 22.0, statusLevel: 'deployed' },
  { regex: /south china sea|philippine sea|taiwan strait|western pacific|seventh fleet|7th fleet|yokosuka/i, region: '西太平洋 / 南海-菲律宾海 (7th Fleet)', fleet: '7th', theaterId: 'west-pacific', lat: 20.5, lon: 125.5, statusLevel: 'deployed' },
  { regex: /korean peninsula|sea of japan|busan|yellow sea/i, region: '东北亚 / 朝鲜半岛周边海域', fleet: '7th', theaterId: 'korean-peninsula', lat: 35.2, lon: 130.0, statusLevel: 'deployed' },
  { regex: /indian ocean|bay of bengal/i, region: '印度洋战略航道', fleet: '7th', theaterId: 'south-asia', lat: 11.5, lon: 76.0, statusLevel: 'deployed' },
  { regex: /caribbean|panama|fourth fleet|4th fleet|cuba|havana|florida strait|southcom|guantanamo/i, region: '加勒比海 / 美洲航道 (SOUTHCOM)', fleet: '4th', theaterId: 'americas-panama', lat: 21.5, lon: -79.5, statusLevel: 'deployed' },
  { regex: /norfolk|bremerton|san diego|shipyard|maintenance|in port/i, region: '美国本土母港休整/维护', fleet: '2nd', theaterId: 'americas-panama', lat: 36.8, lon: -76.2, statusLevel: 'inport' }
];

const HOTSPOTS = [
  { id: 'middle-east', name: '中东 · 红海与波斯湾', lat: 24.0, lon: 48.0, baselineRisk: 66, focus: '红海商船安全、霍尔木兹海峡能源通航、第 5 舰队航母威慑与黎凡特空域绕飞', assetsAffected: ['布伦特原油', '集装箱运价', '黄金', '欧亚航线'] },
  { id: 'eastern-europe', name: '东欧 · 黑海与俄乌战区', lat: 48.0, lon: 32.0, baselineRisk: 62, focus: '黑海粮油航道、东欧禁飞空域、北约东翼第 6 舰队部署与欧洲防务溢价', assetsAffected: ['欧洲天然气', '粮食大宗', '瑞郎/黄金', '防务板块'] },
  { id: 'west-pacific', name: '西太 · 台海与南海通道', lat: 21.5, lon: 120.5, baselineRisk: 50, focus: '台湾海峡与马六甲航运、第 7 舰队前沿巡航、演训 NOTAM 空域与芯片供应链', assetsAffected: ['半导体产业链', '跨太平洋航运', '亚太汇率', '科技风险溢价'] },
  { id: 'korean-peninsula', name: '东北亚 · 朝鲜半岛与日本海', lat: 37.5, lon: 128.5, baselineRisk: 45, focus: '半岛导弹动向、美日韩海空联合演训、日韩航运与存储/造船供应链', assetsAffected: ['韩元/日元', '东北亚股市', '避险黄金', '存储芯片'] },
  { id: 'south-asia', name: '南亚 · 印度洋能源走廊', lat: 14.0, lon: 74.0, baselineRisk: 34, focus: '印度洋东西能源航线护航、南亚安全动态与海上补给线', assetsAffected: ['油轮运价', '新兴市场资金', '大宗商品'] },
  { id: 'americas-panama', name: '美洲 · 加勒比与巴拿马运河', lat: 19.5, lon: -79.8, baselineRisk: 32, focus: '古巴与加勒比空海安全、巴拿马运河通航能力、美军南方司令部/第 4 舰队动向与西半球航运', assetsAffected: ['美湾 LNG', '美洲航线与旅游', '拉美主权风险', '美元流动性'] }
];

const BREAKING_RSS_FEEDS = [
  { url: 'https://feeds.bbci.co.uk/news/world/rss.xml', source: 'BBC World' },
  { url: 'https://www.aljazeera.com/xml/rss/all.xml', source: 'Al Jazeera' },
  { url: 'https://www.theguardian.com/world/rss', source: 'The Guardian' },
  { url: 'https://feeds.npr.org/1004/rss.xml', source: 'NPR World' }
];

const BREAKING_THEATER_MATCHERS = [
  { theaterId: 'americas-panama', theaterName: '美洲 · 加勒比与巴拿马运河', regex: /\b(cuba|cuban|havana|caribbean|panama|venezuela|caracas|florida strait|guantanamo|southcom|latin america|mexico|colombia|haiti|ecuador|nicaragua|brazil)\b/i },
  { theaterId: 'middle-east', theaterName: '中东 · 红海与波斯湾', regex: /\b(iran|iranian|tehran|israel|israeli|gaza|lebanon|beirut|syria|damascus|yemen|houthi|red sea|hormuz|iraq|baghdad|saudi|qatar|bahrain|suez|levant)\b/i },
  { theaterId: 'eastern-europe', theaterName: '东欧 · 黑海与俄乌战区', regex: /\b(ukraine|ukrainian|kyiv|russia|russian|moscow|black sea|crimea|odessa|nato|poland|baltic|belarus|donbas|kharkiv|bosphorus)\b/i },
  { theaterId: 'west-pacific', theaterName: '西太 · 台海与南海通道', regex: /\b(taiwan|taipei|south china sea|philippines|manila|japan|tokyo|okinawa|east china sea|malacca|pla navy|indo-pacific)\b/i },
  { theaterId: 'korean-peninsula', theaterName: '东北亚 · 朝鲜半岛与日本海', regex: /\b(north korea|pyongyang|south korea|seoul|korean peninsula|kim jong|icbm|sea of japan)\b/i },
  { theaterId: 'south-asia', theaterName: '南亚 · 印度洋能源走廊', regex: /\b(india|pakistan|kashmir|indian ocean|myanmar|afghanistan|kabul|sri lanka|bangladesh|bay of bengal)\b/i }
];

const BREAKING_GEO_HINTS = [
  { regex: /\b(havana|cuba|cuban)\b/i, label: '古巴 · 哈瓦那', lat: 23.11, lon: -82.37, theaterId: 'americas-panama' },
  { regex: /\b(caribbean|florida strait|guantanamo)\b/i, label: '加勒比海', lat: 20.0, lon: -76.5, theaterId: 'americas-panama' },
  { regex: /\b(venezuela|caracas)\b/i, label: '委内瑞拉', lat: 10.48, lon: -66.9, theaterId: 'americas-panama' },
  { regex: /\b(panama)\b/i, label: '巴拿马运河', lat: 9.1, lon: -79.7, theaterId: 'americas-panama' },
  { regex: /\b(gaza|israel|tel aviv|jerusalem)\b/i, label: '东地中海 · 黎凡特', lat: 31.5, lon: 34.5, theaterId: 'middle-east' },
  { regex: /\b(lebanon|beirut|hezbollah)\b/i, label: '黎巴嫩 · 贝鲁特', lat: 33.89, lon: 35.5, theaterId: 'middle-east' },
  { regex: /\b(iran|tehran|hormuz)\b/i, label: '伊朗 · 波斯湾', lat: 27.2, lon: 56.2, theaterId: 'middle-east' },
  { regex: /\b(yemen|houthi|red sea|aden)\b/i, label: '也门 · 红海', lat: 13.5, lon: 43.8, theaterId: 'middle-east' },
  { regex: /\b(ukraine|kyiv|odessa|kharkiv|crimea|black sea)\b/i, label: '乌克兰 · 黑海', lat: 48.4, lon: 32.0, theaterId: 'eastern-europe' },
  { regex: /\b(taiwan|taipei)\b/i, label: '台湾海峡', lat: 24.1, lon: 119.5, theaterId: 'west-pacific' },
  { regex: /\b(south china sea|philippines|manila)\b/i, label: '南海海域', lat: 14.5, lon: 116.5, theaterId: 'west-pacific' },
  { regex: /\b(north korea|pyongyang|korean peninsula)\b/i, label: '朝鲜半岛', lat: 38.2, lon: 127.0, theaterId: 'korean-peninsula' },
  { regex: /\b(sudan|khartoum)\b/i, label: '苏丹', lat: 15.6, lon: 32.5, theaterId: 'global' },
  { regex: /\b(myanmar)\b/i, label: '缅甸', lat: 19.7, lon: 96.1, theaterId: 'south-asia' }
];

const BREAKING_NOISE_RE = /\b(soccer|football|nfl|nba|mlb|nhl|cricket|tennis|olympics|box office|movie|film festival|concert|album|oscars|grammy|celebrity|fashion week|recipe|horoscope)\b/i;
const BREAKING_CRITICAL_RE = /\b(airstrike|airstrikes|air strike|air strikes|bombed|bombing|bombings|missile strike|missile strikes|ballistic missile|military strike|military strikes|precision-guided|f-35|warplanes|invasion|nuclear strike|declared war|severs? diplomatic ties|cut diplomatic ties|emergency security council|u\.?n\.? security council)\b/i;
const BREAKING_HIGH_RE = /\b(drone strike|drone attack|shelling|artillery|warship|carrier strike|naval blockade|airspace closed|airspace closure|flight disruptions?|flights suspended|shipyard|military facility|naval base|retaliatory|retaliation|evacuation|shootdown|intercepted|houthi|hezbollah|hamas|idf|u\.?s\.? military|pentagon strike|strikes? on|strikes? against|attacked|explosion|explosions)\b/i;
const BREAKING_ELEVATED_RE = /\b(sanctions|embargo|military drill|troops deployed|ceasefire|escalation|border clash|cyberattack|submarine|fighter jet|patrol|geopolitical|conflict|crisis|tensions|military action|diplomats? ordered|expels? diplomats?)\b/i;

function normalizeTitleTokens(title) {
  return String(title || '')
    .toLowerCase()
    .replace(/[^a-z0-9\u4e00-\u9fa5\s]/g, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 3 && !['the', 'and', 'for', 'with', 'from', 'that', 'this', 'after', 'over', 'into', 'amid', 'says', 'say', 'new'].includes(w));
}

function titleJaccard(tokA, tokB) {
  if (!tokA.length || !tokB.length) return 0;
  const setA = new Set(tokA);
  let inter = 0;
  for (const t of tokB) {
    if (setA.has(t)) inter++;
  }
  const union = setA.size + new Set(tokB).size - inter;
  return union > 0 ? inter / union : 0;
}

export function classifyBreakingSecurityItems(rawItems) {
  const candidates = [];
  for (const item of (rawItems || [])) {
    const title = String(item?.title || '').trim();
    if (!title || title.length < 10) continue;
    const snippet = String(item?.snippet || '').trim();
    const hay = `${title} ${snippet}`;
    if (BREAKING_NOISE_RE.test(hay)) continue;

    let rawScore = 0;
    const matchedTags = [];
    if (BREAKING_CRITICAL_RE.test(title)) { rawScore += 48; matchedTags.push('重大军事打击/外交危机'); }
    else if (BREAKING_CRITICAL_RE.test(hay)) { rawScore += 36; matchedTags.push('重大安全事态'); }

    if (BREAKING_HIGH_RE.test(title)) { rawScore += 28; matchedTags.push('武装冲突/空海阻断'); }
    else if (BREAKING_HIGH_RE.test(hay)) { rawScore += 18; }

    if (BREAKING_ELEVATED_RE.test(title)) { rawScore += 14; }
    else if (BREAKING_ELEVATED_RE.test(hay)) { rawScore += 8; }

    let theaterId = 'global';
    let theaterName = '全球突发热点';
    for (const tm of BREAKING_THEATER_MATCHERS) {
      if (tm.regex.test(hay)) {
        theaterId = tm.theaterId;
        theaterName = tm.theaterName;
        break;
      }
    }

    let geoHint = null;
    for (const gh of BREAKING_GEO_HINTS) {
      if (gh.regex.test(hay)) {
        geoHint = gh;
        if (theaterId === 'global' && gh.theaterId) theaterId = gh.theaterId;
        break;
      }
    }

    const minThreshold = theaterId !== 'global' ? 24 : 36;
    if (rawScore < minThreshold) continue;

    const isAirspaceImpact = /\b(airspace|flight|flights|airline|notam|airport|aviation)\b/i.test(hay);
    candidates.push({
      title,
      snippet: snippet.slice(0, 200),
      url: String(item?.url || '').trim(),
      source: String(item?.source || 'OSINT').trim(),
      date: String(item?.date || '').trim(),
      rawScore,
      theaterId,
      theaterName,
      locationLabel: geoHint ? geoHint.label : theaterName,
      lat: geoHint ? geoHint.lat : null,
      lon: geoHint ? geoHint.lon : null,
      isAirspaceImpact,
      tags: matchedTags.length ? matchedTags : ['地缘安全预警'],
      tokens: normalizeTitleTokens(title),
      sources: [String(item?.source || 'OSINT').trim()],
      sourceCount: 1
    });
  }

  // Deduplicate similar headlines across BBC / Al Jazeera / Guardian / NPR / GDELT
  candidates.sort((a, b) => (b.rawScore - a.rawScore) || String(b.date).localeCompare(String(a.date)));
  const merged = [];
  for (const cand of candidates) {
    let dup = null;
    for (const existing of merged) {
      const sameTheater = existing.theaterId === cand.theaterId;
      const sim = titleJaccard(existing.tokens, cand.tokens);
      if (sim >= 0.45 || (sameTheater && sim >= 0.30 && existing.locationLabel === cand.locationLabel)) {
        dup = existing;
        break;
      }
    }
    if (dup) {
      if (!dup.sources.includes(cand.source)) {
        dup.sources.push(cand.source);
        dup.sourceCount = dup.sources.length;
      }
      dup.rawScore = Math.max(dup.rawScore, cand.rawScore) + 6;
      if (cand.isAirspaceImpact) dup.isAirspaceImpact = true;
      if (cand.date && (!dup.date || cand.date > dup.date)) dup.date = cand.date;
    } else {
      merged.push(cand);
    }
  }

  const sevRank = { CRITICAL: 3, HIGH: 2, ELEVATED: 1 };
  const events = merged.map((ev, idx) => {
    const severity = (ev.rawScore >= 46 || (ev.rawScore >= 34 && ev.sourceCount >= 2))
      ? 'CRITICAL'
      : (ev.rawScore >= 28 ? 'HIGH' : 'ELEVATED');
    return {
      id: `brk-${idx + 1}-${ev.theaterId}`,
      title: ev.title,
      snippet: ev.snippet,
      url: ev.url,
      source: ev.source,
      sources: ev.sources,
      sourceCount: ev.sourceCount,
      date: ev.date || getBeijingTime().isoDate,
      severity,
      score: clamp(Math.round(ev.rawScore), 20, 99),
      theaterId: ev.theaterId,
      theaterName: ev.theaterName,
      locationLabel: ev.locationLabel,
      lat: ev.lat,
      lon: ev.lon,
      isAirspaceImpact: ev.isAirspaceImpact,
      tags: ev.tags
    };
  });

  events.sort((a, b) =>
    (sevRank[b.severity] - sevRank[a.severity]) ||
    String(b.date).localeCompare(String(a.date)) ||
    (b.score - a.score)
  );
  return events.slice(0, 14);
}

async function fetchBreakingSecurityEvents() {
  const rssTasks = BREAKING_RSS_FEEDS.map(feed =>
    fetchWithTimeout(feed.url, {
      headers: { 'User-Agent': 'FinHub-SecurityRadar/1.0 (+https://finhub.chenzhe223.workers.dev)' }
    }, 5500).then(async res => {
      if (!res.ok) throw new Error(`${feed.source} HTTP ${res.status}`);
      return parseRssItems(await res.text(), feed.source);
    })
  );

  const gdeltTask = fetchGdeltArticles(
    '(airstrike OR airstrikes OR bombing OR "missile strike" OR "military strike" OR "airspace closed" OR "diplomatic ties" OR "Security Council" OR "naval blockade")',
    '48h',
    30
  );

  const settled = await Promise.allSettled([...rssTasks, gdeltTask]);
  const rawItems = [];
  const activeSources = [];

  for (let i = 0; i < BREAKING_RSS_FEEDS.length; i++) {
    const r = settled[i];
    if (r.status === 'fulfilled' && Array.isArray(r.value) && r.value.length) {
      rawItems.push(...r.value);
      activeSources.push(BREAKING_RSS_FEEDS[i].source);
    }
  }
  const gdeltRes = settled[BREAKING_RSS_FEEDS.length];
  if (gdeltRes.status === 'fulfilled' && Array.isArray(gdeltRes.value) && gdeltRes.value.length) {
    rawItems.push(...gdeltRes.value);
    activeSources.push('GDELT 48h');
  }

  const events = classifyBreakingSecurityItems(rawItems);
  const byTheater = {};
  for (const ev of events) {
    if (!byTheater[ev.theaterId]) byTheater[ev.theaterId] = [];
    byTheater[ev.theaterId].push(ev);
  }

  return {
    sourceState: activeSources.length > 0 ? 'LIVE' : 'UNAVAILABLE',
    sourceLabel: activeSources.length > 0
      ? `全球突发安全多源直连 (${activeSources.join(' / ')})`
      : '全球突发安全源暂不可用',
    activeSources,
    totalScanned: rawItems.length,
    criticalCount: events.filter(e => e.severity === 'CRITICAL').length,
    events,
    byTheater
  };
}

function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

function round1(v) {
  return Number.isFinite(v) ? Number(v.toFixed(1)) : null;
}

function round2(v) {
  return Number.isFinite(v) ? Number(v.toFixed(2)) : null;
}

function jsonResp(payload, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: { ...CORS_HEADERS, ...extraHeaders }
  });
}

function getBeijingTime() {
  const d = new Date(Date.now() + 8 * 3600 * 1000);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  return { isoDate: `${y}-${m}-${day}`, fullStr: `${y}-${m}-${day} ${hh}:${mm} CST` };
}

async function fetchWithTimeout(url, opts = {}, timeoutMs = 6500) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...opts, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

export function getAlertLevel(score) {
  const s = clamp(Math.round(Number(score) || 0), 0, 100);
  return ALERT_LEVELS.find(lv => s >= lv.min && s <= lv.max) || ALERT_LEVELS[1];
}

export function parseRssItems(xmlText, sourceLabel = 'USNI News') {
  if (!xmlText || typeof xmlText !== 'string') return [];
  const items = [];
  const itemMatches = xmlText.match(/<item[\s\S]*?<\/item>/gi) || [];
  for (const raw of itemMatches.slice(0, 25)) {
    const extract = (tag) => {
      const m = raw.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
      if (!m) return '';
      return m[1]
        .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
        .replace(/<[^>]+>/g, ' ')
        .replace(/&amp;/g, '&')
        .replace(/&lt;/g, '<')
        .replace(/&gt;/g, '>')
        .replace(/&quot;/g, '"')
        .replace(/&#39;/g, "'")
        .replace(/\s+/g, ' ')
        .trim();
    };
    const title = extract('title');
    const link = extract('link');
    const pubDate = extract('pubDate');
    const desc = extract('description');
    if (title) {
      let isoDate = '';
      if (pubDate) {
        const parsed = Date.parse(pubDate);
        if (Number.isFinite(parsed)) isoDate = new Date(parsed).toISOString().slice(0, 10);
      }
      items.push({ title, url: link, date: isoDate || pubDate.slice(0, 16), snippet: desc.slice(0, 220), source: sourceLabel });
    }
  }
  return items;
}

async function fetchGdeltArticles(query, timespan = '72h', maxRecords = 20) {
  const url = `https://api.gdeltproject.org/api/v2/doc/doc?query=${encodeURIComponent(query)}&mode=ArtList&maxrecords=${maxRecords}&timespan=${encodeURIComponent(timespan)}&sort=datedesc&format=json`;
  const res = await fetchWithTimeout(url, {
    headers: { 'User-Agent': 'FinHub-SecurityRadar/1.0' }
  }, 5500);
  if (!res.ok) throw new Error(`GDELT HTTP ${res.status}`);
  const data = await res.json();
  const arts = Array.isArray(data?.articles) ? data.articles : [];
  return arts.map(a => {
    const rawDt = String(a.seendate || '');
    const isoDate = /^\d{8}/.test(rawDt)
      ? `${rawDt.slice(0, 4)}-${rawDt.slice(4, 6)}-${rawDt.slice(6, 8)}`
      : '';
    return {
      title: String(a.title || '').trim(),
      url: String(a.url || '').trim(),
      source: String(a.domain || 'GDELT').trim(),
      date: isoDate,
      language: String(a.language || '')
    };
  }).filter(a => a.title);
}

async function fetchYahooSignal(spec) {
  const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(spec.ticker)}?range=5d&interval=1d`;
  const res = await fetchWithTimeout(url, {
    headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
  }, 5500);
  if (!res.ok) throw new Error(`Yahoo ${spec.ticker} HTTP ${res.status}`);
  const json = await res.json();
  const result = json?.chart?.result?.[0];
  if (!result) throw new Error(`Yahoo ${spec.ticker} empty`);
  const meta = result.meta || {};
  const closes = (result.indicators?.quote?.[0]?.close || []).filter(v => typeof v === 'number' && Number.isFinite(v) && v > 0);
  const price = Number.isFinite(meta.regularMarketPrice) ? meta.regularMarketPrice : closes[closes.length - 1];
  const prevClose = Number.isFinite(meta.chartPreviousClose) ? meta.chartPreviousClose : (closes[0] || price);
  const prevDay = closes.length >= 2 ? closes[closes.length - 2] : prevClose;
  const chg1d = (Number.isFinite(price) && Number.isFinite(prevDay) && prevDay > 0) ? ((price - prevDay) / prevDay) * 100 : 0;
  const chg5d = (Number.isFinite(price) && Number.isFinite(prevClose) && prevClose > 0) ? ((price - prevClose) / prevClose) * 100 : chg1d;
  const riskPressure = spec.riskDir === 'up' ? chg5d : -chg5d;
  return {
    ...spec,
    price: round2(price),
    chg1dPct: round2(chg1d),
    chg5dPct: round2(chg5d),
    riskPressure: round2(riskPressure),
    liveState: 'LIVE'
  };
}

async function fetchCapitalFlow() {
  const settled = await Promise.allSettled(CAPITAL_TICKERS.map(fetchYahooSignal));
  const items = [];
  let liveCount = 0;
  for (let i = 0; i < CAPITAL_TICKERS.length; i++) {
    const r = settled[i];
    if (r.status === 'fulfilled') {
      liveCount++;
      items.push(r.value);
    } else {
      items.push({
        ...CAPITAL_TICKERS[i],
        price: null,
        chg1dPct: null,
        chg5dPct: null,
        riskPressure: 0,
        liveState: 'UNAVAILABLE'
      });
    }
  }
  const byId = Object.fromEntries(items.map(it => [it.id, it]));
  // Compute deterministic capital risk-off score (0..100)
  let score = 40;
  const reasons = [];
  const vix = byId.vix?.price;
  if (Number.isFinite(vix)) {
    if (vix >= 30) { score += 24; reasons.push(`VIX 升至 ${vix} 恐慌区间`); }
    else if (vix >= 22) { score += 14; reasons.push(`VIX ${vix} 处于警戒高位`); }
    else if (vix >= 17) { score += 5; reasons.push(`VIX ${vix} 温和抬升`); }
    else { score -= 6; }
  }
  const gold5d = byId.gold?.chg5dPct;
  if (Number.isFinite(gold5d)) {
    score += clamp(gold5d * 2.4, -8, 14);
    if (gold5d >= 1.5) reasons.push(`黄金 5 日上涨 +${gold5d}% 呈避险买盘`);
  }
  const brent5d = byId.brent?.chg5dPct;
  if (Number.isFinite(brent5d)) {
    score += clamp(brent5d * 1.8, -6, 14);
    if (brent5d >= 2.5) reasons.push(`布伦特原油 5 日拉升 +${brent5d}% 计入能源风险溢价`);
  }
  const defense5d = byId.defense_etf?.chg5dPct;
  if (Number.isFinite(defense5d)) {
    score += clamp(defense5d * 1.5, -5, 10);
    if (defense5d >= 1.8) reasons.push(`美国军工 ETF (ITA) 5 日资金流入 +${defense5d}%`);
  }
  const creditSpread = (byId.tlt?.chg5dPct ?? 0) - (byId.hyg?.chg5dPct ?? 0);
  if (Number.isFinite(creditSpread)) {
    score += clamp(creditSpread * 1.8, -6, 10);
    if (creditSpread >= 1.5) reasons.push(`美债显著跑赢高收益债 (+${round1(creditSpread)}pp)，防御轮动增强`);
  }
  const eem5d = byId.eem?.chg5dPct;
  if (Number.isFinite(eem5d) && eem5d <= -2.0) {
    score += clamp(-eem5d * 1.5, 0, 8);
    reasons.push(`新兴市场 ETF (EEM) 5 日回撤 ${eem5d}%`);
  }
  const dxy5d = byId.dxy?.chg5dPct;
  if (Number.isFinite(dxy5d) && dxy5d >= 1.0) {
    score += clamp(dxy5d * 2.0, 0, 6);
    reasons.push(`美元指数 5 日走强 +${dxy5d}%`);
  }

  score = clamp(Math.round(score), 10, 96);
  const regime = score >= 70
    ? { code: 'SAFE_HAVEN_SURGE', label: '强烈避险涌入 (Risk-Off Surge)' }
    : score >= 52
      ? { code: 'DEFENSIVE_ROTATION', label: '防御性资产轮动 (Defensive Tilt)' }
      : score >= 34
        ? { code: 'CAUTIOUS', label: '审慎平衡定价 (Guarded Pricing)' }
        : { code: 'RISK_ON', label: '风险偏好主导 (Risk-On Flow)' };

  return {
    score,
    liveCount,
    totalCount: CAPITAL_TICKERS.length,
    sourceState: liveCount >= 6 ? 'LIVE' : (liveCount > 0 ? 'PARTIAL_LIVE' : 'BASELINE_FALLBACK'),
    sourceLabel: liveCount > 0 ? `Yahoo Finance 实时行情 (${liveCount}/${CAPITAL_TICKERS.length})` : '市场行情暂不可用（基线估算）',
    regime,
    highlights: reasons.length ? reasons : ['避险资产与风险偏好指标处于温和均衡区间'],
    signals: items,
    byId
  };
}

async function fetchTradeFlow(env, capitalFlow) {
  let tradeKv = null;
  if (env?.MARKET_KV) {
    try {
      tradeKv = await env.MARKET_KV.get('latest_trade_quarterly_v1', { type: 'json' });
    } catch (_) {}
  }

  let gdeltArticles = [];
  let gdeltState = 'BASELINE_FALLBACK';
  try {
    gdeltArticles = await fetchGdeltArticles(
      '("Red Sea" OR "Strait of Hormuz" OR "Taiwan Strait" OR "Black Sea" OR "Panama Canal" OR "Malacca Strait" OR "Caribbean" OR "Havana" OR "Cuba") AND (shipping OR tanker OR vessel OR blockade OR freight OR grain OR port OR shipyard)',
      '72h',
      25
    );
    if (gdeltArticles.length) gdeltState = 'LIVE';
  } catch (_) {}

  const boat5d = capitalFlow?.byId?.shipping_etf?.chg5dPct ?? 0;
  const brent5d = capitalFlow?.byId?.brent?.chg5dPct ?? 0;
  const freightPulse = tradeKv?.freightPulse || null;
  const freightYoY = Number(freightPulse?.deepSeaPpiYoY ?? freightPulse?.yoyPct ?? 0);

  const chokepoints = CHOKEPOINTS.map(cp => {
    const matched = gdeltArticles.filter(a => {
      const low = `${a.title} ${a.source}`.toLowerCase();
      return cp.matchTerms.some(term => low.includes(term));
    });
    const newsBoost = Math.min(20, matched.length * 4);
    const marketBoost = cp.id === 'hormuz' || cp.id === 'bab-el-mandeb'
      ? clamp(Math.round((brent5d + boat5d) * 1.1), -5, 12)
      : clamp(Math.round(boat5d * 0.8), -4, 8);
    const riskScore = clamp(Math.round(cp.baselineRisk + newsBoost * 0.65 + marketBoost), 15, 95);
    const status = riskScore >= 75 ? 'critical' : riskScore >= 60 ? 'elevated' : riskScore >= 42 ? 'watch' : 'normal';
    const statusLabel = status === 'critical' ? '高度阻塞' : status === 'elevated' ? '绕行/承压' : status === 'watch' ? '重点警戒' : '通航顺畅';
    return {
      ...cp,
      riskScore,
      status,
      statusLabel,
      recentMentions72h: matched.length,
      latestHeadline: matched[0]?.title || null,
      latestUrl: matched[0]?.url || null,
      latestDate: matched[0]?.date || null,
      sourceState: gdeltState === 'LIVE' ? 'OSINT_LIVE' : 'BASELINE_FALLBACK'
    };
  });

  const avgChokepoint = chokepoints.reduce((s, c) => s + c.riskScore, 0) / chokepoints.length;
  const top2Avg = [...chokepoints].sort((a, b) => b.riskScore - a.riskScore).slice(0, 2).reduce((s, c) => s + c.riskScore, 0) / 2;
  const freightAdj = Number.isFinite(freightYoY) && freightYoY > 5 ? Math.min(8, freightYoY * 0.35) : 0;
  const score = clamp(Math.round(avgChokepoint * 0.55 + top2Avg * 0.45 + freightAdj), 15, 96);

  return {
    score,
    sourceState: (gdeltState === 'LIVE' || capitalFlow?.sourceState === 'LIVE' || !!tradeKv) ? 'LIVE' : 'BASELINE_FALLBACK',
    sourceLabel: gdeltState === 'LIVE'
      ? `GDELT 72h 航运事件 (${gdeltArticles.length}条) + 海运/原油实时行情${tradeKv ? ' + FinHub 贸易 KV' : ''}`
      : `海运/原油实时行情${tradeKv ? ' + FinHub 贸易 KV' : ' + 战略咽喉基线'}`,
    freightSnapshot: {
      shippingEtf5dPct: capitalFlow?.byId?.shipping_etf?.chg5dPct ?? null,
      brentPrice: capitalFlow?.byId?.brent?.price ?? null,
      brent5dPct: capitalFlow?.byId?.brent?.chg5dPct ?? null,
      deepSeaFreightPpi: freightPulse?.deepSeaPpi ?? null,
      tradePeriod: tradeKv?.latestQuarter || tradeKv?.updatedAt || null
    },
    chokepoints,
    recentAlerts: gdeltArticles.slice(0, 8)
  };
}

async function fetchOpenSkyZone(zone) {
  const { lamin, lomin, lamax, lomax } = zone.bbox;
  const url = `https://opensky-network.org/api/states/all?lamin=${lamin}&lomin=${lomin}&lamax=${lamax}&lomax=${lomax}`;
  const res = await fetchWithTimeout(url, {
    headers: { 'User-Agent': 'FinHub-SecurityRadar/1.0' }
  }, 5000);
  if (!res.ok) throw new Error(`OpenSky HTTP ${res.status}`);
  const data = await res.json();
  const states = Array.isArray(data?.states) ? data.states : [];
  // Filter airborne aircraft (index 8 is on_ground boolean)
  const airborne = states.filter(st => Array.isArray(st) && st[8] !== true).length;
  return { airborne, totalReturned: states.length, time: data?.time || Math.floor(Date.now() / 1000) };
}

async function fetchAviationFlow(capitalFlow, breaking) {
  const [zoneSettled, gdeltSettled] = await Promise.all([
    Promise.allSettled(AIRSPACE_ZONES.map(fetchOpenSkyZone)),
    fetchGdeltArticles(
      '("NOTAM" OR "airspace closed" OR "airspace closure" OR "flight reroute" OR "flight disruptions" OR "GPS spoofing" OR "airlines suspend") AND (aviation OR flight OR airline OR airport)',
      '72h',
      15
    ).catch(() => [])
  ]);

  const aviationAlerts = Array.isArray(gdeltSettled) ? gdeltSettled : [];
  const jets5d = capitalFlow?.byId?.airlines_etf?.chg5dPct ?? 0;
  const breakingByTheater = breaking?.byTheater || {};
  let liveZones = 0;

  const zones = AIRSPACE_ZONES.map((z, idx) => {
    const r = zoneSettled[idx];
    const thBreaking = breakingByTheater[z.theaterId] || [];
    const hasCriticalStrike = thBreaking.some(e => e.severity === 'CRITICAL');
    const hasAirImpact = thBreaking.some(e => e.isAirspaceImpact || e.severity === 'CRITICAL');

    let effectiveLevel = z.notamLevel;
    let effectiveLabel = z.notamLabel;
    let effectiveNote = z.notamNote;
    if (hasCriticalStrike && effectiveLevel > 2) {
      effectiveLevel = 2;
      effectiveLabel = 'Level 2 · 突发冲突警戒绕飞';
      effectiveNote = `${z.notamNote}；近48h 监测到突发军事打击/空域受阻快讯（${thBreaking[0].locationLabel}）。`;
    } else if (hasAirImpact && thBreaking.length > 0) {
      effectiveNote = `${z.notamNote}；近48h 关联空域/航线异动（${thBreaking.length}条）。`;
    }

    const notamBase = effectiveLevel === 1 ? 76 : effectiveLevel === 2 ? 56 : 32;
    let liveFlights = null;
    let deviationPct = null;
    let liveState = 'NOTAM_BASELINE';

    if (r.status === 'fulfilled' && Number.isFinite(r.value?.airborne)) {
      liveZones++;
      liveFlights = r.value.airborne;
      deviationPct = round1(((liveFlights - z.baselineFlights) / z.baselineFlights) * 100);
      liveState = 'OPENSKY_LIVE';
    }
    // Sharp drop in airborne traffic vs baseline adds airspace disruption score
    const dropPenalty = (Number.isFinite(deviationPct) && deviationPct < -20)
      ? clamp(Math.round((-deviationPct - 15) * 0.5), 0, 22)
      : 0;
    const jetsAdj = jets5d < -2 ? Math.min(8, Math.round(-jets5d * 1.2)) : 0;
    const breakingAirBoost = hasCriticalStrike ? 14 : (hasAirImpact ? 7 : 0);
    const riskScore = clamp(Math.round(notamBase + dropPenalty + jetsAdj + breakingAirBoost), 15, 96);

    return {
      ...z,
      notamLevel: effectiveLevel,
      notamLabel: effectiveLabel,
      notamNote: effectiveNote,
      liveFlights,
      deviationPct,
      riskScore,
      liveState
    };
  });

  const avgZone = zones.reduce((s, z) => s + z.riskScore, 0) / zones.length;
  const alertBoost = Math.min(10, aviationAlerts.length * 1.5);
  const score = clamp(Math.round(avgZone + alertBoost), 15, 95);

  return {
    score,
    liveZones,
    totalZones: AIRSPACE_ZONES.length,
    sourceState: liveZones > 0 ? 'LIVE' : (aviationAlerts.length > 0 ? 'OSINT_LIVE' : 'NOTAM_BASELINE'),
    sourceLabel: liveZones > 0
      ? `OpenSky ADS-B 实时空域 (${liveZones}/${AIRSPACE_ZONES.length}) + NOTAM 评级 + GDELT`
      : `NOTAM 空域安全分级 + GDELT 航司异动 (${aviationAlerts.length}条) + JETS 板块代理（OpenSky 匿名限流时自动降级）`,
    airlinesEtf5dPct: capitalFlow?.byId?.airlines_etf?.chg5dPct ?? null,
    zones,
    recentAlerts: aviationAlerts.slice(0, 6)
  };
}

async function fetchUsNavalOsintFlow() {
  const [usniSettled, gdeltSettled] = await Promise.allSettled([
    fetchWithTimeout('https://news.usni.org/feed', {
      headers: { 'User-Agent': 'FinHub-SecurityRadar/1.0 (+https://finhub.chenzhe223.workers.dev)' }
    }, 6000).then(async res => {
      if (!res.ok) throw new Error(`USNI RSS HTTP ${res.status}`);
      return parseRssItems(await res.text(), 'USNI News');
    }),
    fetchGdeltArticles(
      '("Carrier Strike Group" OR "USS George Washington" OR "USS Abraham Lincoln" OR "USS Harry S. Truman" OR "USS Carl Vinson" OR "USS Gerald R. Ford" OR "U.S. Navy" OR "Fourth Fleet") AND (deployed OR fleet OR "Red Sea" OR "South China Sea" OR "Taiwan Strait" OR "Mediterranean" OR "Caribbean" OR "Cuba")',
      '14d',
      25
    )
  ]);

  const usniItems = usniSettled.status === 'fulfilled' ? usniSettled.value : [];
  const gdeltItems = gdeltSettled.status === 'fulfilled' ? gdeltSettled.value : [];
  const allOsint = [...usniItems, ...gdeltItems];
  const fleetTrackerItem = usniItems.find(i => /fleet and marine tracker/i.test(i.title)) || null;

  let enrichedCount = 0;
  const vessels = US_NAVAL_CATALOG.map(v => {
    const matched = allOsint.filter(item => {
      const hay = `${item.title} ${item.snippet || ''}`.toLowerCase();
      return v.keywords.some(kw => hay.includes(kw));
    });
    let region = v.region;
    let fleet = v.fleet;
    let theaterId = v.theaterId;
    let lat = v.lat;
    let lon = v.lon;
    let statusLevel = v.statusLevel;
    let status = v.status;
    let latestIntel = null;

    if (matched.length > 0) {
      enrichedCount++;
      const top = matched[0];
      latestIntel = {
        title: top.title,
        source: top.source,
        date: top.date || '近期公开报道',
        url: top.url
      };
      const textBlob = `${top.title} ${top.snippet || ''}`;
      for (const hint of REGION_HINTS) {
        if (hint.regex.test(textBlob)) {
          region = hint.region;
          fleet = hint.fleet;
          theaterId = hint.theaterId;
          lat = hint.lat;
          lon = hint.lon;
          statusLevel = hint.statusLevel;
          status = statusLevel === 'deployed' ? 'OSINT 确认战区部署' : (statusLevel === 'inport' ? 'OSINT 确认母港休整' : 'OSINT 确认演训机动');
          break;
        }
      }
    }

    return {
      hull: v.hull,
      name: v.name,
      nameEn: v.nameEn,
      type: v.type,
      fleet,
      homeport: v.homeport,
      region,
      status,
      statusLevel,
      lat,
      lon,
      theaterId,
      coordPrecision: 'AOR_THEATER_CENTROID',
      osintMentions14d: matched.length,
      sourceState: latestIntel ? 'OSINT_FEED' : 'OSINT_BASELINE',
      latestIntel
    };
  });

  const deployedVessels = vessels.filter(v => v.statusLevel === 'deployed');
  const deployedCarriers = deployedVessels.filter(v => v.type === 'CSG');
  const byTheater = {};
  for (const v of deployedVessels) {
    byTheater[v.theaterId] = (byTheater[v.theaterId] || 0) + 1;
  }
  const maxTheaterConcentration = Math.max(0, ...Object.values(byTheater));
  const osintTempoBoost = Math.min(14, allOsint.length * 0.45);
  const score = clamp(
    Math.round(28 + deployedCarriers.length * 8 + (maxTheaterConcentration >= 2 ? 12 : 0) + osintTempoBoost),
    20,
    95
  );

  return {
    score,
    deployedCarriersCount: deployedCarriers.length,
    deployedTotalCount: deployedVessels.length,
    enrichedCount,
    sourceState: allOsint.length > 0 ? 'OSINT_FEED' : 'OSINT_BASELINE',
    sourceLabel: usniItems.length > 0
      ? `USNI News RSS (${usniItems.length}条) + GDELT 14日防务流 (${gdeltItems.length}条) · 战区级 OSINT`
      : (gdeltItems.length > 0
          ? `GDELT 14日公开防务 OSINT (${gdeltItems.length}条) · 战区级标注`
          : '美海军航母/两栖戒备群公开部署基线（非实时 GPS）'),
    fleetTrackerReport: fleetTrackerItem,
    byTheater,
    vessels,
    recentReports: allOsint.slice(0, 8)
  };
}

export function computeGsriComposite({ trade, capital, aviation, naval, breaking }) {
  const tradeScore = Number(trade?.score ?? 45);
  const capitalScore = Number(capital?.score ?? 40);
  const aviationScore = Number(aviation?.score ?? 45);
  const navalScore = Number(naval?.score ?? 50);
  const breakingEvents = Array.isArray(breaking?.events) ? breaking.events : (Array.isArray(breaking) ? breaking : []);
  const criticalBreakingCount = breakingEvents.filter(e => e.severity === 'CRITICAL').length;
  const breakingPulse = Math.min(10, criticalBreakingCount * 4);

  const composite = clamp(
    Math.round(
      tradeScore * WEIGHTS.trade +
      capitalScore * WEIGHTS.capital +
      aviationScore * WEIGHTS.aviation +
      navalScore * WEIGHTS.naval +
      breakingPulse
    ),
    0,
    100
  );
  const alert = getAlertLevel(composite);

  // Per-theater synthesis (including real-time breaking military/security event shocks)
  const theaters = HOTSPOTS.map(h => {
    const cps = (trade?.chokepoints || []).filter(c => c.theaterId === h.id);
    const cpScore = cps.length ? Math.max(...cps.map(c => c.riskScore)) : h.baselineRisk;
    const airZones = (aviation?.zones || []).filter(z => z.theaterId === h.id);
    const airScore = airZones.length ? Math.max(...airZones.map(z => z.riskScore)) : Math.round(h.baselineRisk * 0.85);
    const deployedHere = (naval?.vessels || []).filter(v => v.theaterId === h.id && v.statusLevel === 'deployed');
    const navalBoost = deployedHere.length >= 2 ? 14 : (deployedHere.length === 1 ? 6 : -4);

    const thBreaking = breakingEvents.filter(e => e.theaterId === h.id);
    let breakingBoost = 0;
    let critSeen = 0;
    for (const ev of thBreaking) {
      if (ev.severity === 'CRITICAL') {
        breakingBoost += critSeen === 0 ? 22 : 7;
        critSeen++;
      } else if (ev.severity === 'HIGH') {
        breakingBoost += 10;
      } else {
        breakingBoost += 4;
      }
    }
    breakingBoost = Math.min(38, breakingBoost);

    const theaterScore = clamp(
      Math.round(cpScore * 0.38 + airScore * 0.24 + capitalScore * 0.18 + (h.baselineRisk + navalBoost) * 0.20 + breakingBoost),
      15,
      98
    );
    const activePillars = [];
    if (thBreaking.length >= 1) activePillars.push(`突发安全冲击(${thBreaking.length}条)`);
    if (cpScore >= 58) activePillars.push('贸易咽喉承压');
    if (airScore >= 55) activePillars.push('空域绕飞/禁飞');
    if (deployedHere.length >= 1) activePillars.push(`美军前沿部署(${deployedHere.length}支)`);
    if (capitalScore >= 58 && theaterScore >= 60) activePillars.push('避险资金共振');

    return {
      ...h,
      riskScore: theaterScore,
      alert: getAlertLevel(theaterScore),
      deployedVessels: deployedHere.map(v => `${v.hull} ${v.name}`),
      activePillars,
      convergenceCount: activePillars.length,
      breakingCount: thBreaking.length,
      breakingEvents: thBreaking.slice(0, 3)
    };
  }).sort((a, b) => b.riskScore - a.riskScore);

  return {
    compositeScore: composite,
    alert,
    pillars: {
      trade: tradeScore,
      capital: capitalScore,
      aviation: aviationScore,
      naval: navalScore
    },
    theaters
  };
}

export function detectCrossFlowResonance(gsri, flows, breaking) {
  const signals = [];
  const { pillars, theaters } = gsri;
  const breakingEvents = Array.isArray(breaking?.events) ? breaking.events : (Array.isArray(breaking) ? breaking : []);

  // 0. Real-time breaking military/security events (top CRITICAL/HIGH shocks surface first!)
  const topBreaking = breakingEvents.filter(e => e.severity === 'CRITICAL' || e.severity === 'HIGH').slice(0, 2);
  for (const ev of topBreaking) {
    signals.push({
      type: 'BREAKING_EVENT',
      severity: ev.severity === 'CRITICAL' ? 'HIGH' : 'ELEVATED',
      theater: ev.theaterName || ev.locationLabel || '全球突发',
      title: `【突发安全快讯 · ${ev.locationLabel}】${ev.title.slice(0, 72)}`,
      detail: `${ev.sources && ev.sources.length > 1 ? `多源印证 (${ev.sources.join(' / ')})` : ev.source} · ${ev.date}｜已自动联动对应战区风险评分与空域警戒等级。`,
      url: ev.url || null,
      source: ev.source,
      date: ev.date
    });
  }

  // 1. Multi-flow theater convergence
  for (const th of theaters) {
    if (th.convergenceCount >= 3) {
      signals.push({
        type: 'CONVERGENCE',
        severity: th.riskScore >= 70 ? 'HIGH' : 'ELEVATED',
        theater: th.name,
        title: `${th.name}出现「${th.convergenceCount}流共振」信号`,
        detail: `同时触发 ${th.activePillars.join(' + ')}，战区综合风险分 ${th.riskScore}/100。`
      });
    }
  }

  // 2. Physical vs Financial Pricing Divergence (classic alpha/warning signal)
  const physicalAvg = (pillars.trade + pillars.aviation + pillars.naval) / 3;
  const gap = Math.round(physicalAvg - pillars.capital);
  if (gap >= 14) {
    signals.push({
      type: 'PRICING_GAP',
      severity: 'ELEVATED',
      theater: '全球跨市场',
      title: `物理流紧张度显著高于金融定价（剪刀差 +${gap}pt）`,
      detail: `贸易/空域/舰队物理风险均值 ${Math.round(physicalAvg)}，而资金避险分仅 ${pillars.capital}，表明金融市场尚未充分计入潜在供应链中断尾部风险。`
    });
  } else if (gap <= -14) {
    signals.push({
      type: 'MARKET_LEAD',
      severity: 'WATCH',
      theater: '全球跨市场',
      title: `资金流率先定价风险（金融领先物理 +${Math.abs(gap)}pt）`,
      detail: `避险资金分 ${pillars.capital} 高于物理流均值 ${Math.round(physicalAvg)}，需密切防范宏观流动性冲击或尚未完全公开的地缘预期。`
    });
  }

  // 3. Naval double-carrier / concentrated deployment check
  const meDeployed = (flows?.naval?.vessels || []).filter(v => v.theaterId === 'middle-east' && v.statusLevel === 'deployed');
  const wpDeployed = (flows?.naval?.vessels || []).filter(v => v.theaterId === 'west-pacific' && v.statusLevel === 'deployed');
  if (meDeployed.length >= 2) {
    signals.push({
      type: 'NAVAL_POSTURE',
      severity: 'HIGH',
      theater: '中东 · 红海与波斯湾',
      title: `中东防区维持高强度前沿海上存在（${meDeployed.length} 支主力编队）`,
      detail: `公开 OSINT 显示 ${meDeployed.map(v => `${v.hull} ${v.name}`).join('、')} 位于中东/东地中海机动防区，与红海-霍尔木兹油运咽喉高度重叠。`
    });
  }
  if (wpDeployed.length >= 2) {
    signals.push({
      type: 'NAVAL_POSTURE',
      severity: 'ELEVATED',
      theater: '西太 · 台海与南海通道',
      title: `西太印太前沿保持多编队巡航态势（${wpDeployed.length} 支主力编队）`,
      detail: `公开 OSINT 显示 ${wpDeployed.map(v => `${v.hull} ${v.name}`).join('、')} 处于第 7 舰队防区，重点叠加观测台海与东海 NOTAM 空域动向。`
    });
  }

  if (!signals.length) {
    signals.push({
      type: 'STABLE',
      severity: 'LOW',
      theater: '全球态势',
      title: '四流暂未出现极端跨维度共振',
      detail: '贸易咽喉、避险资金、民航空域与美军公开部署节奏处于可控分化状态。'
    });
  }
  return signals;
}

export async function refreshSecurityRadarData(env) {
  const bj = getBeijingTime();
  // Capital flow & global breaking security events run in parallel first so aviation & GSRI can integrate both
  const [capital, breaking] = await Promise.all([
    fetchCapitalFlow(),
    fetchBreakingSecurityEvents()
  ]);
  const [trade, aviation, naval] = await Promise.all([
    fetchTradeFlow(env, capital),
    fetchAviationFlow(capital, breaking),
    fetchUsNavalOsintFlow()
  ]);

  const gsri = computeGsriComposite({ trade, capital, aviation, naval, breaking });
  const resonanceSignals = detectCrossFlowResonance(gsri, { trade, capital, aviation, naval }, breaking);

  const payload = {
    ok: true,
    version: '1.1.0',
    fetchedAt: bj.fullStr,
    fetchedAtMs: Date.now(),
    disclaimer: '事实遥测（市场行情/运价/OpenSky 空域/USNI & GDELT & 全球主流通讯社公开 OSINT）与 AI 推演严格分区；美军舰队地图标注为公开战区中心点，非实时 GPS。',
    gsri,
    resonanceSignals,
    breakingEvents: breaking.events || [],
    breakingMeta: {
      sourceState: breaking.sourceState,
      sourceLabel: breaking.sourceLabel,
      activeSources: breaking.activeSources || [],
      totalScanned: breaking.totalScanned || 0,
      criticalCount: breaking.criticalCount || 0
    },
    flows: {
      trade: { ...trade },
      capital: {
        score: capital.score,
        liveCount: capital.liveCount,
        totalCount: capital.totalCount,
        sourceState: capital.sourceState,
        sourceLabel: capital.sourceLabel,
        regime: capital.regime,
        highlights: capital.highlights,
        signals: capital.signals
      },
      aviation,
      naval
    }
  };

  if (env?.MARKET_KV) {
    try {
      await env.MARKET_KV.put(KV_SNAPSHOT_KEY, JSON.stringify(payload), { expirationTtl: SNAPSHOT_TTL_SEC });
    } catch (_) {}
  }
  return payload;
}

export function buildDeterministicAiBrief(snapshot, question = '') {
  const gsri = snapshot?.gsri || { compositeScore: 50, alert: getAlertLevel(50), pillars: {}, theaters: [] };
  const topTheater = gsri.theaters?.[0];
  const secondTheater = gsri.theaters?.[1];
  const signals = snapshot?.resonanceSignals || [];
  const breaking = Array.isArray(snapshot?.breakingEvents) ? snapshot.breakingEvents : [];
  const cap = snapshot?.flows?.capital;
  const nav = snapshot?.flows?.naval;
  const q = String(question || '').trim();

  const breakingNote = breaking.length
    ? `近 48h 全球突发安全流已捕捉 ${breaking.length} 条高关注快讯（头条：${breaking[0].locationLabel} · ${breaking[0].title.slice(0, 60)}）。`
    : '';
  const summary = `当前全球安全综合指数 GSRI 为 ${gsri.compositeScore}/100（${gsri.alert?.code} · ${gsri.alert?.label}）。四流分项分别为：贸易咽喉 ${gsri.pillars?.trade ?? '-'}、资金避险 ${gsri.pillars?.capital ?? '-'}、民航空域 ${gsri.pillars?.aviation ?? '-'}、美军前沿 OSINT ${gsri.pillars?.naval ?? '-'}。核心压力集中于「${topTheater?.name || '中东'}」（${topTheater?.riskScore ?? '-'}分）与「${secondTheater?.name || '东欧'}」（${secondTheater?.riskScore ?? '-'}分）。${breakingNote}`;

  let scenarioAnswer = '';
  if (q) {
    if (/古巴|哈瓦那|加勒比|美洲|巴拿马/.test(q)) {
      const amTh = gsri.theaters?.find(t => t.id === 'americas-panama');
      const amBrk = breaking.filter(e => e.theaterId === 'americas-panama');
      scenarioAnswer = `【基于当前四流与突发快讯的情景推演】美洲/加勒比战区当前风险分 ${amTh?.riskScore ?? 50}/100（已捕捉关联突发快讯 ${amBrk.length} 条）。若加勒比与古巴周边局势持续升级：1）空域流最先承压，哈瓦那 FIR 与佛罗里达海峡民航改道将推升北美-拉美航线成本；2）航运与能源端重点盯防美湾 LNG 出海、巴拿马运河联运与加勒比邮轮/港口保费；3）资金流端关注美元指数、黄金、军工 ETF (ITA) 及拉美主权信用利差波动；4）建议结合安理会外交进展与美军第 4 舰队/南方司令部公开通报做交叉印证。`;
    } else if (/霍尔木兹|原油|中东|红海/.test(q)) {
      scenarioAnswer = `【基于当前四流快照的情景推演】若霍尔木兹海峡或红海发生 7 天以上实质性通航受阻：1）能源与贸易流首当其冲（占全球 ~20% 石油海运），布伦特原油与海运战争险将率先脉冲式重定价；2）资金流端黄金、美元/瑞郎、军工 ETF（ITA）承接避险买盘，高收益信用债与航空板块（JETS）承压；3）空域端中东 FIR 绕飞进一步拉长欧亚航线耗时与燃油成本；4）需重点跟踪第 5 舰队公开 OSINT 增援动态作为冲突升级/降级的先行观测点。`;
    } else if (/台海|西太|芯片|半导体|南海/.test(q)) {
      scenarioAnswer = `【基于当前四流快照的情景推演】当前西太战区风险分 ${gsri.theaters?.find(t => t.id === 'west-pacific')?.riskScore ?? 50}/100，台海与东海民航仍属高频监测区（Level 3）。若发生演训升级或临时 NOTAM 禁航区扩大：1）最快显现异动的将是 OpenSky 台海空域架次偏离与台湾海峡集装箱船速；2）资金流端半导体供应链、亚太汇率与波动率 VIX 将先行重定价；3）建议交叉比对第 7 舰队公开巡航报道与东亚能源/电子运价，避免被单一新闻噪音误导。`;
    } else if (/出境|航班|出行|旅游|资产|配置/.test(q)) {
      scenarioAnswer = `【基于当前四流快照的防御观察】1）出境航线方面，东欧/黑海维持 Level 1 禁飞、红海与东地中海维持 Level 2 绕飞与 GPS 干扰，欧亚跨洲航班建议预留中转缓冲时间并关注航司改道公告；2）资产波动方面，当前资金流状态为「${cap?.regime?.label || '审慎平衡'}」，若物理流紧张度持续高于金融定价，黄金、短久期美债与分散化现金头寸仍具对冲价值（不构成具体投资建议）。`;
    } else {
      scenarioAnswer = `【基于当前四流快照的规则研判】结合实时四流评分（贸易 ${gsri.pillars?.trade} / 资金 ${gsri.pillars?.capital} / 空域 ${gsri.pillars?.aviation} / 军舰 OSINT ${gsri.pillars?.naval}），针对「${q}」的核心观察路径为：先看热点空域 NOTAM 与 OpenSky 流量是否出现 20% 以上骤降，再验证黄金/VIX/布伦特原油是否同步突破，最后用 USNI/GDELT 公开舰队调动交叉印证。配置 DeepSeek/Gemini API Key 后可解锁深度自然语言推演。`;
    }
  }

  return {
    engine: 'deterministic-rules',
    model: 'FinHub 四流确定性交叉引擎（本地零幻觉基线）',
    generatedAt: getBeijingTime().fullStr,
    headline: `${gsri.alert?.code} ${gsri.alert?.label} · ${signals[0]?.title || '全球四流常态监测中'}`,
    executiveSummary: summary,
    resonanceFindings: signals.slice(0, 4).map(s => `[${s.theater}] ${s.title}：${s.detail}`),
    assetWatchlist: [
      { asset: '能源与海运 (原油/BOAT)', stance: (gsri.pillars?.trade ?? 0) >= 58 ? '风险溢价偏高' : '中性观察', driver: '曼德海峡与霍尔木兹航运安全及战争险费率' },
      { asset: '传统避险 (黄金/美债/瑞郎)', stance: (gsri.pillars?.capital ?? 0) >= 52 ? '避险买盘活跃' : '低位对冲窗口', driver: cap?.highlights?.[0] || 'VIX 与跨境信用利差变化' },
      { asset: '民航与跨境出行 (JETS)', stance: (gsri.pillars?.aviation ?? 0) >= 55 ? '绕飞成本承压' : '常规运行', driver: '东欧禁飞与中东/东地中海 GNSS 干扰' },
      { asset: '科技与防务供应链 (ITA/半导体)', stance: (nav?.deployedCarriersCount ?? 0) >= 3 ? '地缘敏感期' : '结构分化', driver: `美军前沿公开部署 ${nav?.deployedCarriersCount ?? 0} 支航母打击群与关键航道稳定度` }
    ],
    scenarioAnswer: scenarioAnswer || null,
    factOpinionNotice: '本简报由量化规则自动聚合公开数据生成，客观数据与风险推演已分区呈现，不构成投资或军事决策依据。'
  };
}

function isAllowedCustomBaseUrl(rawUrl) {
  try {
    const u = new URL(rawUrl);
    if (u.protocol !== 'https:') return false;
    const host = u.hostname.toLowerCase();
    if (
      host === 'localhost' ||
      host.endsWith('.local') ||
      host.endsWith('.internal') ||
      /^(127\.|10\.|192\.168\.|169\.254\.|0\.|\[::1\]|172\.(1[6-9]|2\d|3[0-1])\.)/.test(host)
    ) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function buildAiPrompts(snapshot, question) {
  const compactCtx = {
    fetchedAt: snapshot.fetchedAt,
    compositeScore: snapshot.gsri.compositeScore,
    alert: snapshot.gsri.alert.code + ' ' + snapshot.gsri.alert.label,
    pillars: snapshot.gsri.pillars,
    resonanceSignals: snapshot.resonanceSignals,
    breakingEvents: (snapshot.breakingEvents || []).slice(0, 6).map(e => ({
      severity: e.severity,
      location: e.locationLabel,
      theater: e.theaterName,
      title: e.title,
      source: e.source,
      date: e.date
    })),
    topTheaters: snapshot.gsri.theaters.slice(0, 4).map(t => ({
      name: t.name,
      score: t.riskScore,
      pillars: t.activePillars,
      deployed: t.deployedVessels
    })),
    capitalHighlights: snapshot.flows.capital.highlights,
    capitalRegime: snapshot.flows.capital.regime.label,
    keyMarketMoves: snapshot.flows.capital.signals.slice(0, 8).map(s => ({
      name: s.name,
      price: s.price,
      chg5dPct: s.chg5dPct
    })),
    chokepoints: snapshot.flows.trade.chokepoints.map(c => ({
      name: c.name,
      score: c.riskScore,
      status: c.statusLabel,
      mentions72h: c.recentMentions72h
    })),
    airspaces: snapshot.flows.aviation.zones.map(z => ({
      name: z.name,
      notam: z.notamLabel,
      liveFlights: z.liveFlights,
      deviationPct: z.deviationPct
    })),
    navalOsint: snapshot.flows.naval.vessels.filter(v => v.statusLevel === 'deployed').map(v => ({
      hull: v.hull,
      name: v.name,
      fleet: v.fleet,
      region: v.region,
      source: v.latestIntel ? `${v.latestIntel.source} (${v.latestIntel.date})` : 'OSINT基线'
    }))
  };

  const systemPrompt = `你是 FinHub 首席地缘宏观与开源情报（OSINT）安全分析师。请严格基于提供的「贸易流、资金流、航班流、美军舰队公开 OSINT」结构化快照进行跨维度交叉印证。
核心原则：
1. 事实与观点严格分离：只能引用快照中的真实数值与公开情报状态，严禁编造实时军事坐标、未发生的冲突或虚假行情。
2. 聚焦「四流共振」与「物理流 vs 金融定价剪刀差」，用克制、专业、客观的中文输出。
3. 必须返回纯 JSON 对象，字段结构如下：
{
  "headline": "20字以内态势标题",
  "executiveSummary": "120-180字全局安全研判摘要",
  "resonanceFindings": ["3到4条跨维度交叉印证发现，每条40-70字"],
  "assetWatchlist": [
    {"asset": "资产/行业类别", "stance": "4-8字研判状态", "driver": "核心四流传导逻辑"}
  ],
  "scenarioAnswer": "若用户提出情景问题则给出180-260字客观推演，否则为null"
}`;

  const userPrompt = `当前四流实时快照（JSON）：\n${JSON.stringify(compactCtx)}\n\n${
    question ? `用户情景推演问题：${question}` : '请生成当期全球安全四流交叉印证简报。'
  }`;

  return { systemPrompt, userPrompt };
}

function safeParseJson(text) {
  if (!text) return null;
  const cleaned = String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '');
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try { return JSON.parse(cleaned.slice(start, end + 1)); } catch (_) {}
    }
    return null;
  }
}

async function callLlmProvider({ provider, apiKey, baseUrl, model, systemPrompt, userPrompt }) {
  if (provider === 'gemini') {
    const m = model || 'gemini-2.5-flash';
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`;
    const res = await fetchWithTimeout(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemPrompt }] },
        contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
        generationConfig: { temperature: 0.3, responseMimeType: 'application/json' }
      })
    }, 24000);
    if (!res.ok) throw new Error(`Gemini HTTP ${res.status}`);
    const j = await res.json();
    const txt = j?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return { parsed: safeParseJson(txt), modelName: `Gemini (${m})` };
  }

  // Default: DeepSeek or OpenAI-compatible chat completions
  const endpoint = (provider === 'openai' && baseUrl && isAllowedCustomBaseUrl(baseUrl))
    ? baseUrl.replace(/\/+$/, '') + (baseUrl.endsWith('/chat/completions') ? '' : '/chat/completions')
    : (provider === 'openai' ? 'https://api.openai.com/v1/chat/completions' : 'https://api.deepseek.com/chat/completions');
  const chosenModel = model || (provider === 'openai' ? 'gpt-4o-mini' : 'deepseek-chat');

  const res = await fetchWithTimeout(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: chosenModel,
      temperature: 0.35,
      max_tokens: 1500,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ]
    })
  }, 24000);
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`LLM HTTP ${res.status}: ${errText.slice(0, 100)}`);
  }
  const j = await res.json();
  const txt = j?.choices?.[0]?.message?.content || '';
  return { parsed: safeParseJson(txt), modelName: chosenModel };
}

export async function handleSecurityRadarRequest(request, env, url) {
  if (!url.pathname.startsWith('/api/security-radar')) return null;

  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: CORS_HEADERS });
  }

  if (url.pathname === '/api/security-radar' && request.method === 'GET') {
    const force = url.searchParams.get('force') === '1';
    if (!force && env?.MARKET_KV) {
      try {
        const cached = await env.MARKET_KV.get(KV_SNAPSHOT_KEY, { type: 'json' });
        if (cached && cached.gsri && Array.isArray(cached.breakingEvents)) {
          return jsonResp({ ...cached, cached: true }, 200, { 'Cache-Control': 'public, max-age=60' });
        }
      } catch (_) {}
    }
    const fresh = await refreshSecurityRadarData(env);
    return jsonResp(
      { ...fresh, cached: false },
      200,
      { 'Cache-Control': force ? 'no-store, no-cache, must-revalidate' : 'public, max-age=60' }
    );
  }

  if (url.pathname === '/api/security-radar/ai-brief' && request.method === 'POST') {
    let body = {};
    try {
      body = await request.json();
    } catch {
      return jsonResp({ ok: false, error: 'Invalid JSON body' }, 400);
    }

    const question = String(body.question || '').trim().slice(0, 400);
    const provider = ['deepseek', 'openai', 'gemini'].includes(body.provider) ? body.provider : 'deepseek';
    const customApiKey = String(body.customApiKey || '').trim();
    const customBaseUrl = String(body.customBaseUrl || '').trim();
    const customModel = String(body.customModel || '').trim().slice(0, 80);
    const forceRefresh = Boolean(body.forceRefresh);

    // Load latest snapshot (or refresh if missing)
    let snapshot = null;
    if (env?.MARKET_KV) {
      try {
        snapshot = await env.MARKET_KV.get(KV_SNAPSHOT_KEY, { type: 'json' });
      } catch (_) {}
    }
    if (!snapshot || !snapshot.gsri) {
      snapshot = await refreshSecurityRadarData(env);
    }

    const apiKey = customApiKey || (provider === 'deepseek' && env?.DEEPSEEK_API_KEY ? String(env.DEEPSEEK_API_KEY).trim() : '');
    const topBrkId = snapshot.breakingEvents?.[0]?.title ? snapshot.breakingEvents[0].title.slice(0, 24) : 'none';
    const cacheKey = `${KV_AI_BRIEF_PREFIX}${getBeijingTime().isoDate}:${snapshot.gsri.compositeScore}:${topBrkId}`;

    // Cache hit only for default general brief (no custom question & no custom key)
    if (!question && !customApiKey && !forceRefresh && apiKey && env?.MARKET_KV) {
      try {
        const cachedBrief = await env.MARKET_KV.get(cacheKey, { type: 'json' });
        if (cachedBrief && cachedBrief.executiveSummary) {
          return jsonResp({ ok: true, cached: true, brief: cachedBrief });
        }
      } catch (_) {}
    }

    if (!apiKey) {
      const fallback = buildDeterministicAiBrief(snapshot, question);
      return jsonResp({ ok: true, cached: false, needsApiKey: true, brief: fallback });
    }

    try {
      const { systemPrompt, userPrompt } = buildAiPrompts(snapshot, question);
      const { parsed, modelName } = await callLlmProvider({
        provider,
        apiKey,
        baseUrl: customBaseUrl,
        model: customModel,
        systemPrompt,
        userPrompt
      });
      if (!parsed || !parsed.executiveSummary) {
        throw new Error('AI 响应结构解析失败');
      }
      const brief = {
        engine: provider,
        model: modelName,
        generatedAt: getBeijingTime().fullStr,
        headline: String(parsed.headline || `${snapshot.gsri.alert.code} 全球四流态势简报`).slice(0, 60),
        executiveSummary: String(parsed.executiveSummary).slice(0, 600),
        resonanceFindings: Array.isArray(parsed.resonanceFindings) ? parsed.resonanceFindings.slice(0, 5).map(String) : [],
        assetWatchlist: Array.isArray(parsed.assetWatchlist) ? parsed.assetWatchlist.slice(0, 6) : [],
        scenarioAnswer: question ? String(parsed.scenarioAnswer || parsed.executiveSummary).slice(0, 900) : null,
        factOpinionNotice: '以上推演由 AI 基于当前四流公开遥测交叉生成，观点与客观数据已严格区分，仅供宏观风险研究参考。'
      };
      if (!question && !customApiKey && env?.MARKET_KV) {
        try {
          await env.MARKET_KV.put(cacheKey, JSON.stringify(brief), { expirationTtl: AI_BRIEF_TTL_SEC });
        } catch (_) {}
      }
      return jsonResp({ ok: true, cached: false, brief });
    } catch (err) {
      const fallback = buildDeterministicAiBrief(snapshot, question);
      fallback.fallbackReason = err.message || 'AI 接口超时，已自动降级为四流确定性规则引擎';
      return jsonResp({ ok: true, cached: false, degraded: true, brief: fallback });
    }
  }

  return jsonResp({ ok: false, error: 'Method or endpoint not allowed' }, 405);
}
