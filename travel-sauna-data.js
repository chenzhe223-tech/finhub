/**
 * FinHub · 全球同志桑拿 / 三温暖档案库（仅限服务端鉴权后下发，严禁放入 public/）
 *
 * 分区规范：
 *   - region: 'world'  -> 海外世界版（按大洲与 ISO3 国家分布，不含中国大陆/港澳台）
 *   - region: 'china'  -> 中国版（严格区分 subRegion: 'hmt' 港澳台 vs 'mainland' 中国大陆）
 *
 * 诚实性边界：
 *   - 场馆营业状态、名称、价格与营业时间随时间动态变动，不提供实时门牌号或虚构实时营业承诺。
 *   - status 取值：
 *       'classic'          -> 国际知名经典地标 / 长期代表性品牌（仍建议行前核实官网与当日活动）
 *       'active_known'     -> 常见活跃代表场馆 / 热门区域业态（行前建议查当日开放时间与主题夜）
 *       'verify_before_go' -> 变更频率较高或以街区/私域指引为主，出发前务必二次核实
 */

export const SAUNA_ATLAS_META = {
  version: '2026.12',
  updatedAt: '2026-12-24',
  title: '全球同志桑拿 / 三温暖地图',
  disclaimer:
    '本档案仅面向管理员个人旅行研究使用。场馆营业状态、入场规则、年龄/证件要求与更迭情况可能随时变化；中国大陆场馆更迭较快且多采用低调运营或社群预约制，页面以商圈分布、业态特征与核实提示为主，不虚构门牌号或实时营业状态。出行前请务必通过官方渠道或当地可靠社群二次核实，并注意人身与健康安全。',
  typeLabels: {
    sauna: { label: '桑拿', color: '#B64336' },
    bathhouse: { label: '三温暖', color: '#24486E' },
    onsen: { label: '温泉/汤屋', color: '#0F766E' },
    cruise: { label: '暗房/发展', color: '#7C3AED' },
    bear: { label: '熊系/壮硕', color: '#92400E' },
    spa: { label: '综合水疗', color: '#1D4ED8' },
    hub: { label: '商圈指引', color: '#475569' }
  },
  statusLabels: {
    classic: { label: '经典地标', color: '#15803D' },
    active_known: { label: '知名活跃', color: '#0369A1' },
    verify_before_go: { label: '行前核实', color: '#B45309' }
  }
};

function v(id, name, localName, district, type, status, crowd, priceTier, peakHours, highlights, tips) {
  return {
    id,
    name,
    localName: localName || name,
    district,
    type,
    status,
    crowd,
    priceTier,
    peakHours,
    highlights: Array.isArray(highlights) ? highlights : [],
    tips: tips || ''
  };
}

export const WORLD_SAUNA_COUNTRIES = [
  // ========================= 东亚与东南亚 =========================
  {
    iso3: 'JPN', countryZh: '日本', countryEn: 'Japan', continent: '亚洲',
    friendlyScore: 76, legalNote: '同性行为合法，大城市高度安全与友善，注意部分传统钱汤谢绝大面积纹身。',
    cities: [
      {
        id: 'jp-tokyo', cityZh: '东京', cityEn: 'Tokyo', lon: 139.69, lat: 35.69,
        hub: '新宿二丁目 / 上野 / 新桥 / 池袋', peakTip: '周五至周日 19:00–02:00；部分店铺 24 小时或通宵营业',
        safetyNote: '治安极佳；日本发展场/桑拿规则细分明显（年龄、体型、纹身、礼仪要求严格），入场前务必看清门牌英文/日文限制。',
        cultureTip: '日本多称为「発展場 / ハッテン場」或「ゲイサウナ」，普遍重视清洁、安静与礼貌拒绝。',
        venues: [
          v('jp-tyo-24kaikan', '24会馆（新宿）', '24会館 新宿店', '新宿二丁目/五丁目', 'bathhouse', 'classic', '全年龄多元化、国际游客较多', '$$', '晚间及周末全天', ['多楼层桑拿与暗房', '有独立休息区', '对外国游客相对友好'], '需遵循馆内静音与毛巾礼仪；大面积纹身通常需遮盖或提前确认。'),
          v('jp-tyo-ueno24', '24会馆（上野）', '24会館 上野店', '上野', 'bathhouse', 'classic', '熟龄/本地上班族及游客', '$$', '下班后及周末下午', ['靠近上野交通枢纽', '设施齐全的老牌店', '浴池与干蒸配置完善'], '上野区域另有较多熊系/熟龄细分店铺，建议先查营业时段。'),
          v('jp-tyo-shinjuku-hub', '新宿二丁目细分馆群', '新宿二丁目エリア', '新宿二丁目', 'hub', 'active_known', '年轻/肌肉/熊系/全龄细分', '$$', '周五六晚 20:00 后', ['全球最密集多元街区之一', '不同主题店铺步行可达', '酒吧与汤屋组合体验'], '部分小众店铺仅限日语或特定体型/年龄段（如 U35 / 熊系），行前核对入场条件。')
        ]
      },
      {
        id: 'jp-osaka', cityZh: '大阪', cityEn: 'Osaka', lon: 135.50, lat: 34.69,
        hub: '堂山町（梅田） / 新世界', peakTip: '周末下午 15:00 起及晚间 21:00–02:00',
        safetyNote: '整体安全友善，堂山町是关西核心 LGBT 社交街区。',
        cultureTip: '关西氛围比东京更外向直接，堂山町酒吧与浴场步行串联便捷。',
        venues: [
          v('jp-osa-doyama', '大一会馆 / 堂山桑拿群', '堂山町サウナ・発展場', '堂山町（梅田）', 'bathhouse', 'active_known', '本地青年与观光客', '$$', '周末下午至深夜', ['紧邻梅田商圈', '干湿蒸与大浴池', '夜间社交转场便利'], '部分馆实行“毛巾/短裤”特定着装日，入场前留意当日活动主题。'),
          v('jp-osa-hokuo', '北欧会馆（参考地标）', '北欧館', '新世界/浪速区', 'bathhouse', 'classic', '熟龄/熊系/游客', '$$', '周末午后', ['关西老牌发展型三温暖', '复古空间布局'], '营业时间与入场规则可能调整，出行前建议核实最新日文公告。')
        ]
      },
      {
        id: 'jp-fukuoka', cityZh: '福冈', cityEn: 'Fukuoka', lon: 130.40, lat: 33.59,
        hub: '住吉 / 中洲 / 天神', peakTip: '周五六晚及周日下午',
        safetyNote: '城市紧凑安全，九州最大同志夜生活中心。',
        cultureTip: '与韩国、上海飞行时间极短，周末客流常见国际游客。',
        venues: [
          v('jp-fuk-hub', '住吉・中洲主题汤屋与发展场', '福岡住吉エリア', '住吉/中洲', 'hub', 'verify_before_go', '本地客群为主，友善度高', '$$', '19:00–24:00', ['九州核心社交圈', '邻近博多站'], '店铺规模较小且偶有迁址/更名，行前务必确认当日营业表。')
        ]
      },
      {
        id: 'jp-sapporo', cityZh: '札幌', cityEn: 'Sapporo', lon: 141.35, lat: 43.06,
        hub: '薄野（Susukino）', peakTip: '周末及雪季晚间',
        safetyNote: '治安良好，冬季路面结冰注意防滑。',
        cultureTip: '薄野聚集了北海道主要同志酒吧与少量汤屋空间。',
        venues: [
          v('jp-spk-hub', '薄野核心汤屋指引', 'すすきのエリア', '薄野', 'hub', 'verify_before_go', '本地客群与冬季雪客', '$$', '18:00–23:00', ['冬季暖身社交', '邻近地铁薄野站'], '数量有限，建议与薄野酒吧夜游配合并提前核实营业信息。')
        ]
      },
      {
        id: 'jp-kyoto', cityZh: '京都', cityEn: 'Kyoto', lon: 135.77, lat: 35.01,
        hub: '四条木屋町 / 河原町', peakTip: '周末傍晚至深夜',
        safetyNote: '游客密集，文明静谧。',
        cultureTip: '专门同志桑拿选择较少，多数旅行者会搭 JR 前往大阪堂山町体验。',
        venues: [
          v('jp-kyo-hub', '木屋町社交圈与邻城联动', '木屋町エリア', '木屋町/河原町', 'hub', 'verify_before_go', '游客与关西本地人', '$$', '晚间', ['文化氛围浓厚', 'JR 30分钟直达大阪梅田'], '如专程体验大型三温暖，推荐优先安排大阪堂山町。')
        ]
      },
      {
        id: 'jp-nagoya', cityZh: '名古屋', cityEn: 'Nagoya', lon: 136.91, lat: 35.18,
        hub: '荣（Sakae） / 女子大小路', peakTip: '周五六晚间',
        safetyNote: '商业中心安全有序。',
        cultureTip: '荣区拥有中部地区最集中的多元酒吧与若干会员/发展型空间。',
        venues: [
          v('jp-ngo-hub', '荣区主题发展场群', '栄・女子大小路', '荣/新荣', 'hub', 'verify_before_go', '本地上班族为主', '$$', '周末晚间', ['交通便利', '酒吧与汤屋相邻'], '部分店铺门面低调且有年龄/体型主题限制，行前查日文官网。')
        ]
      },
      {
        id: 'jp-naha', cityZh: '那霸（冲绳）', cityEn: 'Naha', lon: 127.68, lat: 26.21,
        hub: '松山 / 樱坂', peakTip: '周五六晚及旅游旺季',
        safetyNote: '岛屿度假氛围轻松，整体安全。',
        cultureTip: '冲绳夜生活节奏较晚，樱坂与松山片区多为特色小酒吧与小型空间。',
        venues: [
          v('jp-oka-hub', '松山/樱坂海岛社交圈', '松山・桜坂エリア', '松山', 'hub', 'verify_before_go', '游客与本地人', '$$', '21:00 后', ['度假感轻松氛围', '邻近国际通'], '冲绳大型桑拿极少，行前核实是否有临时休业或活动专场。')
        ]
      }
    ]
  },
  {
    iso3: 'KOR', countryZh: '韩国', countryEn: 'South Korea', continent: '亚洲',
    friendlyScore: 62, legalNote: '同性行为合法，首尔钟路与梨泰院夜生活活跃；公共场合整体保持低调更舒适。',
    cities: [
      {
        id: 'kr-seoul', cityZh: '首尔', cityEn: 'Seoul', lon: 126.98, lat: 37.57,
        hub: '钟路三街（Jongno） / 梨泰院（Itaewon）', peakTip: '周五六晚 22:00–04:00 及周日下午',
        safetyNote: '治安良好，注意梨泰院坡道与周末人流；部分店需出示护照核验成年。',
        cultureTip: '韩国称为「찜질방(汗蒸)/게이사우나」，钟路偏本地熟龄与多元，梨泰院更国际化。',
        venues: [
          v('kr-sel-jongno', '钟路三街传统桑拿圈', '종로3가 게이사우나', '钟路三街', 'bathhouse', 'active_known', '韩国本地及熟龄/熊系/全龄', '$$', '周末晚间及周日下午', ['韩国历史最悠久同志商圈', '价格相对亲民', '湿蒸与休息仓配置成熟'], '部分老店入口隐蔽且以韩语为主，携带护照或韩文地址备查。'),
          v('kr-sel-itaewon', '梨泰院国际向水疗与俱乐部', '이태원 사우나·라운지', '梨泰院/汉南', 'spa', 'active_known', '国际游客、年轻及健身客群', '$$', '周五六深夜', ['英语沟通更顺畅', '周边俱乐部酒吧密集'], '韩国场馆偶有更名搬迁，出发前查最新本地社群口碑。')
        ]
      },
      {
        id: 'kr-busan', cityZh: '釜山', cityEn: 'Busan', lon: 129.08, lat: 35.18,
        hub: '西面（Seomyeon） / 南浦洞 / 海云台', peakTip: '周五六晚间及夏季海滩季',
        safetyNote: '安全友善，夏季游客增多。',
        cultureTip: '釜山圈子集中于西面一带，部分旅行者会兼顾海云台高端公共汗蒸房体验。',
        venues: [
          v('kr-pus-hub', '西面同志桑拿与社交圈', '서면エリア', '西面', 'hub', 'verify_before_go', '釜山本地与韩国游客', '$$', '周末晚间', ['靠近交通枢纽', '夏季氛围活跃'], '专门同志桑拿数量不多，建议出发前核实当前营业店铺。')
        ]
      }
    ]
  },
  {
    iso3: 'THA', countryZh: '泰国', countryEn: 'Thailand', continent: '亚洲',
    friendlyScore: 90, legalNote: '亚洲最友好目的地之一（2025起已生效同性婚姻法），社群文化高度开放与成熟。',
    cities: [
      {
        id: 'th-bangkok', cityZh: '曼谷', cityEn: 'Bangkok', lon: 100.50, lat: 13.76,
        hub: '是隆（Silom） / 素坤逸（Sukhumvit） / 拉玛九（Rama 9）', peakTip: '周五至周日 18:00–23:00；泼水节（4月）及跨年为超高热度档期',
        safetyNote: '整体安全友善；打车建议用 Grab/Bolt，场馆内贵重物品请妥善锁入储物柜。',
        cultureTip: '曼谷是亚洲同志桑拿之都，空间规模大、设计感强，常含泳池/天台/泡泡派对。',
        venues: [
          v('th-bkk-r3', 'R3 Sauna', 'R3 Sauna Bangkok', '拉玛九/沙吞周边', 'sauna', 'classic', '年轻肌肉、泰本地与亚洲游客', '$$', '17:00–22:00', ['东南亚极具知名度的现代型桑拿', '动线宽敞、灯光氛围强', '节假日主题活动丰富'], '旺季/周末可能需要排队；建议轻装携带拖鞋与少量现金。'),
          v('th-bkk-krub', 'Krubb / 现代社交桑拿系', 'Krubb Bangkok', '素坤逸/是隆片区', 'spa', 'active_known', '国际游客与时尚客群', '$$', '18:00–23:00', ['偏精品度假设计感', '常含屋顶/露台社交空间', '饮品与休闲区完善'], '泰国热门桑拿常更新主题夜与着装要求，行前查阅官方 IG/网站。'),
          v('th-bkk-babylon', 'Babylon（历史经典地标参考）', 'Babylon Bangkok', '沙吞（Sathorn）', 'sauna', 'verify_before_go', '国际化经典客群', '$$', '—', ['曾为曼谷标志性园林泳池桑拿', '记录其历史文化意义'], '疫情后原址经历歇业与变动，务必核实最新官方状态勿直接盲跑。'),
          v('th-bkk-mania', 'Mania / 素坤逸及是隆夜生活群', 'Silom Soi 2/4', '是隆', 'hub', 'active_known', '全球游客与本地人', '$$', '20:00 后', ['与 GoGo 酒吧及俱乐部无缝衔接', 'BTS 莎拉当站直达'], '泼水节期间门票与客流飙升，提前规划动线。')
        ]
      },
      {
        id: 'th-chiangmai', cityZh: '清迈', cityEn: 'Chiang Mai', lon: 98.99, lat: 18.79,
        hub: '宁曼路 / 昌康夜市周边', peakTip: '周五六傍晚至 22:00',
        safetyNote: '清迈节奏舒缓安全；3–4月烧山季空气较差，体感上影响户外活动。',
        cultureTip: '偏向放松型园林桑拿与友好旅居社群。',
        venues: [
          v('th-cnx-hub', '清迈花园系桑拿与按摩街区', 'Chiang Mai Gay Sauna Hub', '古城外围/昌康', 'sauna', 'verify_before_go', '旅居欧美人、本地与游客', '$', '17:00–21:00', ['花园氛围松弛', '性价比高'], '部分老牌馆有淡旺季或翻新调整，建议当日电话或社媒确认。')
        ]
      },
      {
        id: 'th-pattaya', cityZh: '芭提雅', cityEn: 'Pattaya', lon: 100.88, lat: 12.93,
        hub: '中天海滩（Jomtien） / 博伊斯敦（BoyzTown）', peakTip: '午后 15:00–21:00 及冬季旺季',
        safetyNote: '注意夜间酒后财物安全；海滩度假区往返用 Bolt 更透明。',
        cultureTip: '中天海滩聚集了大型泳池度假式桑拿与多元海滨客群。',
        venues: [
          v('th-pya-sand', 'Sand Castle / 中天海滨桑拿群', 'Jomtien Beach Sauna', '中天海滩', 'spa', 'active_known', '欧美旅居者、熟龄及多元游客', '$$', '15:00–20:00', ['泳池与阳光露台', '靠近海滩与餐饮街区'], '热带强日照注意防晒补水，入场前确认周内主题日。')
        ]
      },
      {
        id: 'th-phuket', cityZh: '普吉岛', cityEn: 'Phuket', lon: 98.39, lat: 7.88,
        hub: '芭东海滩（天堂复合体 Paradise Complex）', peakTip: '11月–4月干季晚间',
        safetyNote: '海岛交通较贵，提前谈价或使用打车软件。',
        cultureTip: '芭东天堂广场是普吉历史悠久的 LGBT 社交中心。',
        venues: [
          v('th-hkt-paradise', '天堂复合体桑拿与海岛社交圈', 'Paradise Complex', '芭东海滩', 'hub', 'verify_before_go', '全球度假游客', '$$', '18:00–23:00', ['夜生活与海滩步行可达', '旺季派对氛围浓'], '雨季部分商家营业时间缩短，行前确认开放情况。')
        ]
      }
    ]
  },
  {
    iso3: 'SGP', countryZh: '新加坡', countryEn: 'Singapore', continent: '亚洲',
    friendlyScore: 68, legalNote: '已废除377A条文，治安全球顶尖；严禁任何违禁品，公共场合需保持体面。',
    cities: [
      {
        id: 'sg-singapore', cityZh: '新加坡', cityEn: 'Singapore', lon: 103.82, lat: 1.35,
        hub: '牛车水（Chinatown） / 丹戎巴葛（Tanjong Pagar）', peakTip: '周五六晚间及周日下午',
        safetyNote: '法律严格但城市极度安全整洁；严禁携带电子烟与任何管制物品入境。',
        cultureTip: '以精品水疗桑拿为主，注重私密与干净度。',
        venues: [
          v('sg-sin-ten', 'Ten Men\'s Club / 牛车水精品桑拿群', 'Chinatown / Tanjong Pagar', '牛车水/丹戎巴葛', 'sauna', 'active_known', '狮城本地职场与亚太商旅', '$$$', '周末下午至晚间', ['地处核心地铁沿线', '设施整洁现代化', '英文/华语无缝沟通'], '新加坡部分老牌馆（如早期地标）已调整或迁址，建议出行前查最新营业清单。')
        ]
      }
    ]
  },
  {
    iso3: 'VNM', countryZh: '越南', countryEn: 'Vietnam', continent: '亚洲',
    friendlyScore: 70, legalNote: '社会对多元群体整体宽容度上升，大城市氛围友好，无明显排斥。',
    cities: [
      {
        id: 'vn-hcmc', cityZh: '胡志明市', cityEn: 'Ho Chi Minh City', lon: 106.70, lat: 10.78,
        hub: '第一郡 / 第三郡 / 富润郡', peakTip: '周五至周日下午及晚间',
        safetyNote: '注意街头飞车抢手机，使用 Grab 打车。',
        cultureTip: '年轻化活力强，近年来出现不少现代装修的桑拿与综合 Spa。',
        venues: [
          v('vn-sgn-hub', '第一/三郡现代桑拿与水疗群', 'Saigon Gay Sauna / Spa', '第一郡/第三郡', 'sauna', 'active_known', '越南青年与亚太游客', '$', '17:00–22:00', ['性价比极高', '常见桑拿+按摩组合'], '场馆命名变化较快，建议行前查本地社媒确认营业点。')
        ]
      },
      {
        id: 'vn-hanoi', cityZh: '河内', cityEn: 'Hanoi', lon: 105.85, lat: 21.03,
        hub: '还剑郡 / 巴亭郡 / 纸桥郡', peakTip: '周末傍晚',
        safetyNote: '相对胡志明市更为传统内敛，整体治安良好。',
        cultureTip: '多以小型隐秘水疗或社群推荐空间为主。',
        venues: [
          v('vn-han-hub', '河内综合 Spa 与桑拿指引', 'Hanoi Wellness Hub', '还剑/纸桥', 'hub', 'verify_before_go', '本地客群为主', '$', '17:00–21:00', ['老城周边交通便利', '消费实惠'], '专门同志桑拿选择较少，行前务必确认口碑与营业状态。')
        ]
      }
    ]
  },
  {
    iso3: 'MYS', countryZh: '马来西亚', countryEn: 'Malaysia', continent: '亚洲',
    friendlyScore: 34, legalNote: '法律环境保守，务必高度低调谨慎，不建议公开亲密行为或无核实盲探场所。',
    cities: [
      {
        id: 'my-kl', cityZh: '吉隆坡', cityEn: 'Kuala Lumpur', lon: 101.69, lat: 3.14,
        hub: '武吉免登（Bukit Bintang） / 蕉赖周边', peakTip: '周末下午及晚间（视营业状态而定）',
        safetyNote: '风险提醒：当地法规保守，偶有执法检查新闻，务必备好护照并保持极度低调。',
        cultureTip: '以私人水疗及低调场馆为主，安全优先于打卡。',
        venues: [
          v('my-kul-hub', '吉隆坡低调水疗与安全提示', 'Kuala Lumpur Advisory', '武吉免登周边', 'hub', 'verify_before_go', '本地与地区商旅', '$$', '不定', ['华语/英语普及'], '行前务必核实当地近期安全态势与场馆是否正常营业。')
        ]
      }
    ]
  },
  {
    iso3: 'IDN', countryZh: '印度尼西亚', countryEn: 'Indonesia', continent: '亚洲',
    friendlyScore: 42, legalNote: '巴厘岛国际度假氛围明显比雅加达更宽松；全国层面需尊重宗教习俗并注意低调。',
    cities: [
      {
        id: 'id-bali', cityZh: '巴厘岛', cityEn: 'Bali', lon: 115.17, lat: -8.69,
        hub: '水明漾（Seminyak） / 仓古 / 乌布', peakTip: '干季（5–10月）日落派对与晚间',
        safetyNote: '巴厘岛对游客相对友善，远离违禁品，注意摩托车交通安全。',
        cultureTip: '巴厘岛更以海滩酒吧、泳池派对与同志友好精品 Villa 闻名，而非大型传统桑拿。',
        venues: [
          v('id-dps-hub', '水明漾多元海滩与精品 Spa 圈', 'Seminyak / Camplung Tanduk', '水明漾', 'spa', 'active_known', '全球度假客', '$$', '17:00–23:00', ['东南亚知名彩虹海滩社交带', '精品水疗体验出色'], '专门同志桑拿选择较少，更多以社交酒吧与友好酒店 Spa 为核心。')
        ]
      },
      {
        id: 'id-jakarta', cityZh: '雅加达', cityEn: 'Jakarta', lon: 106.85, lat: -6.21,
        hub: '南雅加达 / 中雅加达', peakTip: '—',
        safetyNote: '安全提醒：当地保守监管较严，不建议盲目寻访地下桑拿。',
        cultureTip: '仅作地理与风险对照记录。',
        venues: [
          v('id-jkt-hub', '雅加达风险与行前提示', 'Jakarta Advisory', '南雅加达', 'hub', 'verify_before_go', '本地社群私域', '$$', '不定', ['仅记录城市背景'], '监管与安全风险偏高，出发前务必评估风险。')
        ]
      }
    ]
  },
  {
    iso3: 'PHL', countryZh: '菲律宾', countryEn: 'Philippines', continent: '亚洲',
    friendlyScore: 66, legalNote: '社会文化整体包容热情，英语普及度高；大马尼拉部分区域注意夜间治安。',
    cities: [
      {
        id: 'ph-manila', cityZh: '马尼拉', cityEn: 'Manila', lon: 120.98, lat: 14.60,
        hub: '马卡蒂（Makati） / 帕赛（Pasay） / 奎松市', peakTip: '周五至周日晚间',
        safetyNote: '尽量选择 Grab 打车往返，避开偏僻暗巷；保管好随身财物。',
        cultureTip: '马尼拉是菲律宾同志夜生活与桑拿最丰富的城市。',
        venues: [
          v('ph-mnl-hub', '马卡蒂 / 帕赛活跃桑拿群', 'Makati & Pasay Sauna Scene', '马卡蒂/帕赛', 'sauna', 'active_known', '菲律宾青年、熟龄及国际游客', '$', '18:00–23:00', ['性价比突出', '英语沟通无障碍', '社交热情度高'], '部分场馆设施偏朴素且常有迁址，出发前查最新社媒评分。')
        ]
      },
      {
        id: 'ph-cebu', cityZh: '宿务', cityEn: 'Cebu', lon: 123.89, lat: 10.32,
        hub: '宿务市区 / IT Park', peakTip: '周末晚间',
        safetyNote: '游客区安全尚可，打车建议用 Grab。',
        cultureTip: '规模远小于马尼拉，常与海岛潜水行程结合。',
        venues: [
          v('ph-ceb-hub', '宿务市区社交与 Spa 指引', 'Cebu City Hub', '宿务市中心', 'hub', 'verify_before_go', '本地与海岛游客', '$', '19:00 后', ['结合薄荷/宿务海岛行程'], '专门场馆数量很少，出发前核实。')
        ]
      }
    ]
  },

  // ========================= 大洋洲 =========================
  {
    iso3: 'AUS', countryZh: '澳大利亚', countryEn: 'Australia', continent: '大洋洲',
    friendlyScore: 92, legalNote: '同性婚姻合法、反歧视法律完善，全球顶流友好目的地之一。',
    cities: [
      {
        id: 'au-sydney', cityZh: '悉尼', cityEn: 'Sydney', lon: 151.21, lat: -33.87,
        hub: '达令赫斯特（Darlinghurst） / 萨里山（Surry Hills）', peakTip: '2–3月 Mardi Gras 骄傲节为全年峰值；平时周五六晚',
        safetyNote: '治安良好，入场通常需出示护照或带照片 ID 核验成年。',
        cultureTip: '牛津街（Oxford St）是南半球最具标志性的彩虹街区。',
        venues: [
          v('au-syd-citysteam', 'City Steam（经典地标）', 'City Steam Sydney', 'CBD / 达令赫斯特', 'sauna', 'classic', '多元化、本地职场与全球游客', '$$$', '周内傍晚及周末', ['悉尼历史悠久的代表性桑拿', '交通核心位置'], '大型节庆期客流爆满，部分店铺支持线上购买套票/会员时段。'),
          v('au-syd-357', '357 Sydney', '357 Sydney Sauna', '萨里山 / CBD', 'sauna', 'classic', '年轻、健身、国际游客', '$$$', '周五六晚及周末下午', ['现代设计感强', '桑拿、蒸汽房与休息室配置成熟'], '澳洲消费偏高，建议留意 Happy Hour 或特定年龄段优惠日。')
        ]
      },
      {
        id: 'au-melbourne', cityZh: '墨尔本', cityEn: 'Melbourne', lon: 144.96, lat: -37.81,
        hub: '科林伍德（Collingwood） / 南雅拉（South Yarra） / 普拉兰', peakTip: '周五六晚及 1–2月 Midsumma 节',
        safetyNote: '高度安全且包容，公共交通便利。',
        cultureTip: '文化与艺术氛围极浓，科林伍德聚集了最具代表性的场所。',
        venues: [
          v('au-mel-wet', 'Wet on Wellington', 'Wet on Wellington', '科林伍德', 'sauna', 'classic', '多元开放、社区感强', '$$$', '周末下午及晚间', ['墨尔本知名老牌地标', '设施保养良好、主题活动丰富'], '入场常有学生/年轻时段折扣，记得携带有效证件。')
        ]
      },
      {
        id: 'au-brisbane', cityZh: '布里斯班', cityEn: 'Brisbane', lon: 153.03, lat: -27.47,
        hub: '堡垒谷（Fortitude Valley）', peakTip: '周五六晚',
        safetyNote: '气候温暖、友好安全。',
        cultureTip: '昆士兰最主要的同志社交枢纽。',
        venues: [
          v('au-bne-wet', 'Wet Spa & Sauna', 'Wet Spa & Sauna Brisbane', '堡垒谷周边', 'sauna', 'active_known', '本地多元客群与游客', '$$$', '周末及主题夜', ['邻近昆士兰夜生活核心'], '行前查看官方日历确认当日派对主题。')
        ]
      },
      {
        id: 'au-perth', cityZh: '珀斯', cityEn: 'Perth', lon: 115.86, lat: -31.95,
        hub: '北桥（Northbridge）', peakTip: '周末下午及晚间',
        safetyNote: '西澳核心城市，友好安全。',
        cultureTip: '辐射西澳整个地区的核心社交点。',
        venues: [
          v('au-per-hub', '北桥多元社交与桑拿指引', 'Northbridge Sauna Hub', '北桥', 'hub', 'verify_before_go', '本地多元客群', '$$$', '周末', ['西澳代表性社交中心'], '出发前核实 Steamworks 等具体门店当前营业时间。')
        ]
      }
    ]
  },
  {
    iso3: 'NZL', countryZh: '新西兰', countryEn: 'New Zealand', continent: '大洋洲',
    friendlyScore: 91, legalNote: '同性婚姻合法、社会高度包容友善。',
    cities: [
      {
        id: 'nz-auckland', cityZh: '奥克兰', cityEn: 'Auckland', lon: 174.76, lat: -36.85,
        hub: 'K Road（Karangahape Road）', peakTip: '周五六晚及周末下午',
        safetyNote: '整体安全，K Road 夜间保持常规城市警惕即可。',
        cultureTip: 'K Road 是新西兰最知名的多元文化与酷儿街区。',
        venues: [
          v('nz-akl-centurion', 'Centurion Sauna（参考）', 'Centurion Sauna Auckland', 'K Road / 市中心', 'sauna', 'active_known', '新西兰本地与游客', '$$$', '周末', ['南半球老牌社交桑拿', '步行可达 K Road 酒吧'], '出发前查最新官网营业时段与活动日。')
        ]
      },
      {
        id: 'nz-wellington', cityZh: '惠灵顿', cityEn: 'Wellington', lon: 174.78, lat: -41.29,
        hub: '古巴街（Cuba Street）', peakTip: '周末',
        safetyNote: '文艺、极度友好安全。',
        cultureTip: '体量小而精，与咖啡和艺术氛围结合紧密。',
        venues: [
          v('nz-wlg-hub', '古巴街友好社交圈', 'Cuba Street Hub', '古巴街', 'hub', 'verify_before_go', '年轻文艺客群', '$$', '周五六晚', ['人文氛围佳'], '大型桑拿选择有限，多为社区型社交。')
        ]
      }
    ]
  },

  // ========================= 欧洲 =========================
  {
    iso3: 'DEU', countryZh: '德国', countryEn: 'Germany', continent: '欧洲',
    friendlyScore: 95, legalNote: '欧洲同志桑拿文化最成熟的国家之一，隐私保护强、规则清晰。',
    cities: [
      {
        id: 'de-berlin', cityZh: '柏林', cityEn: 'Berlin', lon: 13.40, lat: 52.52,
        hub: '舍讷贝格（Schöneberg） / 克罗伊茨贝格', peakTip: '周五至周日下午；Folsom / Pride 周全城爆满',
        safetyNote: '高度友好开放；德国桑拿严格禁止手机拍照，隐私与卫生文化极强。',
        cultureTip: '柏林桑拿以建筑质感、暗房动线与多元包容闻名全球。',
        venues: [
          v('de-ber-boiler', 'Der Boiler Berlin', 'Der Boiler', '克罗伊茨贝格', 'sauna', 'classic', '年轻、肌肉、国际游客、高度多元', '$$$', '周末下午及周三/五主题夜', ['欧洲顶级设计感桑拿之一', '工业风多楼层+水疗泳池', '口碑极稳'], '热门时段可能需要短暂排队；严禁使用手机拍照。'),
          v('de-ber-apollo', 'Apollo City Sauna（舍讷贝格）', 'Apollo City Sauna', '舍讷贝格', 'sauna', 'classic', '熟龄/全龄多元化', '$$', '周末下午', ['地处传统同志区核心', '休闲氛围放松'], '可顺道漫步 Nollendorfplatz 周边书店与酒吧。')
        ]
      },
      {
        id: 'de-cologne', cityZh: '科隆', cityEn: 'Cologne', lon: 6.96, lat: 50.94,
        hub: '鲁道夫广场（Rudolfplatz） / 内城', peakTip: '周五六晚及科隆 CSD 骄傲周',
        safetyNote: '莱茵河畔极度友善的城市，节庆氛围热情。',
        cultureTip: '德国两大同志文化重镇之一，桑拿传统深厚。',
        venues: [
          v('de-cgn-phoenix', 'Phoenix Sauna Köln', 'Phoenix Sauna', '科隆内城', 'sauna', 'classic', '多元化、欧洲游客密集', '$$', '周末全天', ['德国知名老牌大型桑拿', '动线丰富、设施齐全'], '狂欢节与 CSD 期间客流极大。')
        ]
      },
      {
        id: 'de-munich', cityZh: '慕尼黑', cityEn: 'Munich', lon: 11.58, lat: 48.14,
        hub: '格洛肯巴赫区（Glockenbachviertel）', peakTip: '周末及十月啤酒节期间',
        safetyNote: '巴伐利亚首府治安极佳。',
        cultureTip: '经典且整洁的高水准德式桑拿文化。',
        venues: [
          v('de-muc-deutsche', 'Deutsche Eiche（德国橡树）', 'Deutsche Eiche Sauna', '格洛肯巴赫区', 'sauna', 'classic', '全龄多元、高端商旅', '$$$', '下午及晚间', ['慕尼黑传奇地标', '屋顶露台与高品质浴场', '与传统酒店餐厅一体'], '德式口碑天花板之一，啤酒节期间建议错峰。')
        ]
      },
      {
        id: 'de-hamburg', cityZh: '汉堡', cityEn: 'Hamburg', lon: 9.99, lat: 53.55,
        hub: '圣格奥尔格（St. Georg）', peakTip: '周末下午及晚间',
        safetyNote: '火车站附近常规留意财物，区内非常多元友好。',
        cultureTip: '北德最重要的彩虹港城。',
        venues: [
          v('de-ham-dragon', 'Dragon Sauna / 圣格奥尔格馆群', 'Dragon Sauna Hamburg', '圣格奥尔格', 'sauna', 'classic', '北德本地与游客', '$$', '周末', ['紧邻汉堡主火车站', '历史悠久的老牌空间'], '出行前确认周内折扣日与主题夜。')
        ]
      },
      {
        id: 'de-frankfurt', cityZh: '法兰克福', cityEn: 'Frankfurt', lon: 8.68, lat: 50.11,
        hub: '内城 / Konstablerwache 周边', peakTip: '周五六晚及商展周',
        safetyNote: '注意避开中央火车站周边的夜间混乱街区，核心商业区安全。',
        cultureTip: '欧洲航空枢纽，适合转机或商旅顺访。',
        venues: [
          v('de-fra-metropol', 'Metropol Sauna（参考）', 'Metropol Sauna Frankfurt', '内城', 'sauna', 'active_known', '商旅客、多元本地人', '$$', '傍晚至晚间', ['交通枢纽方便转机顺访', '设施经典齐全'], '行前确认当前营业时间与票价。')
        ]
      },
      {
        id: 'de-stuttgart', cityZh: '斯图加特', cityEn: 'Stuttgart', lon: 9.18, lat: 48.78,
        hub: '市中心 / 火车站周边', peakTip: '周末',
        safetyNote: '治安良好。',
        cultureTip: '德国西南部代表性友好城市。',
        venues: [
          v('de-str-hub', '斯图加特桑拿指引', 'Stuttgart Sauna Scene', '市中心', 'sauna', 'verify_before_go', '本地与商旅', '$$', '周末下午', ['德南工业与文化重镇'], '建议行前查最新德语营业信息。')
        ]
      },
      {
        id: 'de-dusseldorf', cityZh: '杜塞尔多夫', cityEn: 'Düsseldorf', lon: 6.77, lat: 51.23,
        hub: '市中心 / 火车站东侧', peakTip: '周末',
        safetyNote: '治安良好，常与科隆联动行程。',
        cultureTip: '距科隆仅约 30 分钟车程。',
        venues: [
          v('de-dus-hub', '杜塞尔多夫德式桑拿圈', 'Phoenix Düsseldorf / Hub', '市中心', 'sauna', 'active_known', '本地及莱茵区游客', '$$', '周末', ['与科隆形成双城联动'], '具体门店更迭较快，行前核对开放时间。')
        ]
      }
    ]
  },
  {
    iso3: 'ESP', countryZh: '西班牙', countryEn: 'Spain', continent: '欧洲',
    friendlyScore: 98, legalNote: '全球最顶级的 LGBTQ+ 友好国家之一，社会氛围极其热情自然。',
    cities: [
      {
        id: 'es-madrid', cityZh: '马德里', cityEn: 'Madrid', lon: -3.70, lat: 40.42,
        hub: '丘埃卡（Chueca） / 格兰大道', peakTip: '晚 19:00 后至深夜；7月初 Pride 周堪称全球盛会',
        safetyNote: '极度友好；繁华区注意防扒手。',
        cultureTip: '丘埃卡全天活力十足，桑拿与晚间派对无缝衔接。',
        venues: [
          v('es-mad-paraiso', 'Sauna Paraíso', 'Sauna Paraíso Madrid', '丘埃卡/市中心', 'sauna', 'classic', '多元化、本地与国际游客', '$$', '晚间及周末', ['马德里知名大型地标桑拿', '泳池/按摩浴缸与主题区齐全'], '西班牙作息偏晚，高峰通常在 19:00–23:00。'),
          v('es-mad-octopus', 'Sauna Octopus / Center', 'Sauna Octopus', '丘埃卡周边', 'sauna', 'active_known', '青年、壮硕、游客', '$$', '周五六晚', ['靠近地铁站', '氛围热烈'], 'Pride 期间客流倍增，备好现金与拖鞋。')
        ]
      },
      {
        id: 'es-barcelona', cityZh: '巴塞罗那', cityEn: 'Barcelona', lon: 2.17, lat: 41.39,
        hub: '拓展区（Eixample / Gayxample）', peakTip: '周五六晚 18:00–24:00；8月 Circuit 音乐节期间峰值',
        safetyNote: '友好开放，务必严防地铁与景区扒手。',
        cultureTip: 'Gayxample 是南欧最具设计感与活力的同志社区。',
        venues: [
          v('es-bcn-casanova', 'Sauna Casanova', 'Sauna Casanova', 'Gayxample', 'sauna', 'classic', '年轻肌肉、全球游客', '$$', '18:00–23:00', ['欧洲网红级高人气桑拿', '泳池、干湿蒸与现代氛围'], '旺季常需排队，建议避开正晚高峰或关注周中时段。'),
          v('es-bcn-condal', 'Sauna Condal', 'Sauna Condal', '老城/拉瓦尔边缘', 'sauna', 'classic', '熟龄及多元本地人', '$$', '下午至傍晚', ['复古宽敞的经典场馆', '价格相对亲民'], '夜间在拉瓦尔边缘区域步行注意随身物品。')
        ]
      },
      {
        id: 'es-sitges', cityZh: '锡切斯', cityEn: 'Sitges', lon: 1.81, lat: 41.24,
        hub: '海滨老城（Bassa Rodona 海滩周边）', peakTip: '5–9月夏季及 9月熊周（Bears Week）',
        safetyNote: '海滨小镇极度友好安全，巴塞罗那乘火车 40 分钟直达。',
        cultureTip: '全球知名彩虹海滨小镇，夏季熊系与多元派对氛围无敌。',
        venues: [
          v('es-sit-hub', '锡切斯海滨社交与暗房酒吧', 'Sitges Cruise & Sauna', '老城海滨', 'cruise', 'active_known', '全球度假游客、熊系、多元', '$$', '夏季 22:00 后', ['与海滩度假完美融合', '熊周人气爆棚'], '冬季淡季部分场所休业，行前确认季节性营业时间。')
        ]
      },
      {
        id: 'es-grancanaria', cityZh: '大加那利岛', cityEn: 'Gran Canaria', lon: -15.58, lat: 27.76,
        hub: '马斯帕洛马斯 / Yumbo 中心', peakTip: '全年温暖，冬季（11–3月）及 5月 Pride 为巅峰',
        safetyNote: '欧洲冬季避寒天堂，几乎整座 Yumbo 中心都是同志商业区。',
        cultureTip: '海滨沙丘 + 阳光池畔 + 夜间发展酒吧与桑拿的完美组合。',
        venues: [
          v('es-lpa-yumbo', 'Yumbo 商业中心桑拿与派对群', 'Yumbo Centrum', '马斯帕洛马斯', 'hub', 'classic', '全年龄多元化、欧洲越冬客', '$$', '傍晚至凌晨', ['全球罕见的整座彩虹商业综合体', '四季如春'], '海滨沙丘区注意防晒补水与保护自然保护区。')
        ]
      },
      {
        id: 'es-torremolinos', cityZh: '托雷莫利诺斯', cityEn: 'Torremolinos', lon: -4.50, lat: 36.62,
        hub: 'La Nogalera 广场', peakTip: '5–10月夏季及 9月熊节',
        safetyNote: '阳光海岸极度友好，马拉加近郊。',
        cultureTip: '西班牙南部核心度假胜地。',
        venues: [
          v('es-tor-hub', 'La Nogalera 桑拿与海滨圈', 'La Nogalera / Torremolinos', '市中心', 'sauna', 'active_known', '欧美阳光度假客、熊系', '$$', '夏季晚间', ['安达卢西亚海滨氛围', '消费低于巴塞罗那'], '出发前查季节性开放时间。')
        ]
      },
      {
        id: 'es-valencia', cityZh: '瓦伦西亚', cityEn: 'Valencia', lon: -0.38, lat: 39.47,
        hub: '鲁萨法区（Ruzafa） / 市中心', peakTip: '周五六晚',
        safetyNote: '宜居友好，治安优于旅游超载城市。',
        cultureTip: '西班牙第三大城市，节奏舒适。',
        venues: [
          v('es-vlc-hub', '鲁萨法与内城桑拿群', 'Valencia Gay Sauna Hub', '鲁萨法/内城', 'sauna', 'active_known', '本地青年与南欧游客', '$$', '傍晚至晚间', ['性价比高', '海滩与文化兼具'], '行前确认当前周内活动表。')
        ]
      }
    ]
  },
  {
    iso3: 'FRA', countryZh: '法国', countryEn: 'France', continent: '欧洲',
    friendlyScore: 90, legalNote: '同性婚姻合法，玛黑区是欧洲历史最悠久的彩虹社区之一。',
    cities: [
      {
        id: 'fr-paris', cityZh: '巴黎', cityEn: 'Paris', lon: 2.35, lat: 48.86,
        hub: '玛黑区（Le Marais） / 博布尔', peakTip: '周五至周日下午及晚间',
        safetyNote: '玛黑区整体安全友好；地铁及景点注意防扒手。',
        cultureTip: '法式桑拿讲究空间美学与多主题房间，部分店设年轻日折扣。',
        venues: [
          v('fr-par-idm', 'IDM Sauna', 'IDM Sauna Paris', '皮加勒/第9区', 'sauna', 'classic', '全龄多元、游客较多', '$$$', '周末下午及晚间', ['巴黎最具人气的经典桑拿之一', '多楼层设施完整'], '靠近蒙马特/皮加勒，夜间返回注意常规安全。'),
          v('fr-par-sun', 'Sun City', 'Sun City Paris', '第10区/共和国广场周边', 'sauna', 'classic', '年轻、健身、国际游客', '$$$', '17:00–22:00', ['现代大型空间', '游泳池与蒸汽房人气高'], '通常设有 U25/U30 优惠时段，携带年龄证件。'),
          v('fr-par-univers', 'Univers Gym / 玛黑周边馆群', 'Le Marais Sauna Hub', '玛黑区', 'hub', 'active_known', '时尚都市与全球游客', '$$$', '下午至晚间', ['步行串联咖啡馆与买手店'], '巴黎各馆主题夜丰富，行前查官方日历。')
        ]
      },
      {
        id: 'fr-lyon', cityZh: '里昂', cityEn: 'Lyon', lon: 4.83, lat: 45.76,
        hub: '红十字坡（Croix-Rousse） / 半岛区', peakTip: '周五六晚',
        safetyNote: '美食之都，友好舒适。',
        cultureTip: '法国除巴黎外规模最大且最有活力的桑拿城市之一。',
        venues: [
          v('fr-lys-oasis', 'Sauna L\'Oasis / 里昂核心馆', 'Lyon Sauna Scene', '市中心/半岛', 'sauna', 'active_known', '法国本地与多元游客', '$$', '周末下午', ['性价比优于巴黎', '美食之行顺访方便'], '核实当日营业时间与年龄主题日。')
        ]
      },
      {
        id: 'fr-nice', cityZh: '尼斯', cityEn: 'Nice', lon: 7.26, lat: 43.71,
        hub: '马塞纳广场 / 港口区（Port）', peakTip: '夏季及 2月狂欢节',
        safetyNote: '蔚蓝海岸度假友好，注意旺季防窃。',
        cultureTip: '被称为法国的小玛黑区，港湾区彩虹酒吧集中。',
        venues: [
          v('fr-nce-hub', '尼斯港口区桑拿与海滨社交', 'Port Lympia / Nice Hub', '港口区/市中心', 'sauna', 'active_known', '欧美海滨度假客', '$$', '傍晚至晚间', ['可联动摩纳哥与埃兹'], '淡旺季营业时间有调整，行前核实。')
        ]
      },
      {
        id: 'fr-marseille', cityZh: '马赛', cityEn: 'Marseille', lon: 5.37, lat: 43.30,
        hub: '老港（Vieux-Port）周边', peakTip: '周末',
        safetyNote: '注意选住安全街区，避开偏远夜间街巷。',
        cultureTip: '地中海港城，氛围粗犷多元。',
        venues: [
          v('fr-mrs-hub', '老港周边桑拿指引', 'Marseille Sauna Scene', '老港周边', 'sauna', 'verify_before_go', '本地多元客群', '$$', '下午至晚间', ['南法特色港口氛围'], '出发前查最新路线与安全评价。')
        ]
      }
    ]
  },
  {
    iso3: 'GBR', countryZh: '英国', countryEn: 'United Kingdom', continent: '欧洲',
    friendlyScore: 91, legalNote: '高度成熟友善的多元社会，大城市历史与现代酷儿文化底蕴深厚。',
    cities: [
      {
        id: 'gb-london', cityZh: '伦敦', cityEn: 'London', lon: -0.13, lat: 51.51,
        hub: '苏豪（Soho） / 沃克斯霍尔（Vauxhall）', peakTip: '周五至周日下午；6–7月 Pride 与周日午后尤为热闹',
        safetyNote: '治安良好，入场需带照片证件；夜间地铁或 Uber 往返便利。',
        cultureTip: '伦敦拥有欧洲最知名的通宵及 24 小时大型桑拿之一。',
        venues: [
          v('gb-lon-pleasuredrome', 'Pleasuredrome（滑铁卢）', 'Pleasuredrome London', '滑铁卢（Waterloo）', 'sauna', 'classic', '全年龄多元化、国际商旅与游客', '$$$', '24小时营业（周末晚间高峰）', ['伦敦最具代表性的 24 小时桑拿', '交通极便利、泳池设施成熟', '极佳的红眼航班中转体验'], '高峰期储物柜可能紧张，建议自带拖鞋或馆内购买。'),
          v('gb-lon-chariots', 'Chariots（沃克斯霍尔周边）', 'Chariots Vauxhall', '沃克斯霍尔', 'sauna', 'classic', '年轻肌肉、派对客群', '$$$', '周五六深夜及周日下午', ['紧邻伦敦著名酷儿夜店区', '规模大、蒸汽与活动区齐全'], '伦敦热门桑拿价格较高，留意线上折扣码或年轻时段。')
        ]
      },
      {
        id: 'gb-manchester', cityZh: '曼彻斯特', cityEn: 'Manchester', lon: -2.24, lat: 53.48,
        hub: '运河街（Canal Street / Gay Village）', peakTip: '周五六晚及 8月 Pride',
        safetyNote: '高度友好热情，运河街氛围亲切。',
        cultureTip: '英国北部最具传奇色彩的彩虹村。',
        venues: [
          v('gb-man-basement', 'The Basement Sauna（运河街）', 'The Basement Sauna', '运河街', 'sauna', 'classic', '多元本地客与北英游客', '$$', '下午至深夜', ['地处运河街核心位置', '社区氛围极友好'], '可顺道体验运河街沿线老牌酒吧。')
        ]
      },
      {
        id: 'gb-brighton', cityZh: '布莱顿', cityEn: 'Brighton', lon: -0.14, lat: 50.82,
        hub: '肯普敦（Kemptown）', peakTip: '夏季及 8月 Brighton Pride',
        safetyNote: '被称为“英国彩虹之都”，全城极其包容。',
        cultureTip: '海滨度假与酷儿文化完美交融。',
        venues: [
          v('gb-bsh-hub', '肯普敦海岸桑拿与社交圈', 'Brighton Sauna / Kemptown', '肯普敦', 'sauna', 'active_known', '全年龄多元度假客', '$$', '周末下午', ['英格兰海滨代表地标', '距伦敦火车约 1 小时'], '行前确认最新营业时间与主题夜。')
        ]
      },
      {
        id: 'gb-edinburgh', cityZh: '爱丁堡', cityEn: 'Edinburgh', lon: -3.19, lat: 55.95,
        hub: '粉红三角区（Pink Triangle / Broughton）', peakTip: '8月艺术节与周末',
        safetyNote: '安全友善，古堡文化城市。',
        cultureTip: '苏格兰重要的多元社交节点。',
        venues: [
          v('gb-edi-hub', '粉红三角区老牌桑拿', 'Edinburgh Sauna Hub', 'Broughton / 新城', 'sauna', 'active_known', '苏格兰本地与艺术节游客', '$$', '周末', ['与古堡/威士忌之旅结合'], '营业时段相对有限，提前查阅。')
        ]
      }
    ]
  },
  {
    iso3: 'NLD', countryZh: '荷兰', countryEn: 'Netherlands', continent: '欧洲',
    friendlyScore: 93, legalNote: '全球首个同性婚姻合法化国家，氛围松弛开放。',
    cities: [
      {
        id: 'nl-amsterdam', cityZh: '阿姆斯特丹', cityEn: 'Amsterdam', lon: 4.90, lat: 52.37,
        hub: '雷古利尔斯德瓦尔街 / Warmoesstraat', peakTip: '周五六晚及 8月运河 Pride',
        safetyNote: '极度友好，留意自行车道与旅游区扒手。',
        cultureTip: '皮革/巡游酒吧与经典运河桑拿并存。',
        venues: [
          v('nl-ams-nieuwezijds', 'Sauna Nieuwezijds', 'Sauna Nieuwezijds', '市中心/水坝广场旁', 'sauna', 'classic', '多元化、欧洲游客密集', '$$$', '周末下午至晚间', ['阿姆斯特丹最知名的老牌桑拿', '步行可达中央车站'], '运河骄傲节期间建议提前规划入住与错峰。')
        ]
      },
      {
        id: 'nl-rotterdam', cityZh: '鹿特丹', cityEn: 'Rotterdam', lon: 4.48, lat: 51.92,
        hub: '内城 / 火车站周边', peakTip: '周末',
        safetyNote: '现代建筑之都，治安良好。',
        cultureTip: '相对阿姆斯特丹游客更少、更本地化。',
        venues: [
          v('nl-rtm-hub', '鹿特丹现代桑拿指引', 'Rotterdam Sauna Scene', '市中心', 'sauna', 'verify_before_go', '本地客群', '$$', '周末下午', ['现代都市氛围'], '行前确认最新开放日。')
        ]
      }
    ]
  },
  {
    iso3: 'BEL', countryZh: '比利时', countryEn: 'Belgium', continent: '欧洲',
    friendlyScore: 92, legalNote: '全球最早合法化同性婚姻的国家之一，文化精致友善。',
    cities: [
      {
        id: 'be-brussels', cityZh: '布鲁塞尔', cityEn: 'Brussels', lon: 4.35, lat: 50.85,
        hub: '圣雅克区（Quartier Saint-Jacques / 撒尿小童旁）', peakTip: '周五六晚及周日下午',
        safetyNote: '大广场及圣雅克区核心友善，夜间留意远离偏僻火车站街区。',
        cultureTip: '融合法语区精致与欧盟国际多元人群。',
        venues: [
          v('be-bru-oasis', 'Sauna L\'Oasis / Macho', 'Brussels Sauna Hub', '圣雅克/市中心', 'sauna', 'classic', '国际公务/商旅、多元本地人', '$$', '周末下午及晚间', ['欧洲核心交通枢纽', '知名 Bear/全龄派对文化'], '行前确认各馆当周活动日历。')
        ]
      },
      {
        id: 'be-antwerp', cityZh: '安特卫普', cityEn: 'Antwerp', lon: 4.40, lat: 51.22,
        hub: '中央车站 / Van Schoonhovenstraat', peakTip: '周末',
        safetyNote: '时尚设计之都，安全友好。',
        cultureTip: '拥有欧洲颇具声誉的皮装与周末派对生态。',
        venues: [
          v('be-anr-hub', '安特卫普桑拿与周末社交圈', 'Antwerp Sauna Scene', '车站商圈', 'sauna', 'active_known', '比荷本地与欧洲游客', '$$', '周末', ['紧邻安特卫普中央车站'], '出发前查核当日开放时段。')
        ]
      }
    ]
  },
  {
    iso3: 'CHE', countryZh: '瑞士', countryEn: 'Switzerland', continent: '欧洲',
    friendlyScore: 90, legalNote: '高度富裕、安全、秩序井然的友好国家。',
    cities: [
      {
        id: 'ch-zurich', cityZh: '苏黎世', cityEn: 'Zurich', lon: 8.54, lat: 47.37,
        hub: '朗格街（Langstrasse） / 第4区', peakTip: '周五六晚及 8月 Street Parade',
        safetyNote: '全球顶级安全度与清洁度，消费偏高。',
        cultureTip: '瑞士桑拿以洁净卫生和高端水疗配置著称。',
        venues: [
          v('ch-zrh-mannersauna', 'Männersauna Zürich', 'Männersauna', '朗格街/市中心', 'sauna', 'classic', '高端职场、国际游客', '$$$', '周末下午及傍晚', ['瑞士代表性高品质男仕桑拿', '卫生标准极高'], '瑞郎计价消费较高，提前了解入场价与年轻票。')
        ]
      },
      {
        id: 'ch-geneva', cityZh: '日内瓦', cityEn: 'Geneva', lon: 6.14, lat: 46.20,
        hub: 'Paquis 区', peakTip: '周中傍晚及周末',
        safetyNote: '安全整洁，国际组织云集。',
        cultureTip: '法语区风格，客群国际化。',
        venues: [
          v('ch-gva-hub', 'Paquis 桑拿指引', 'Bains / Geneva Sauna', 'Paquis', 'sauna', 'verify_before_go', '国际商旅', '$$$', '傍晚至晚间', ['紧邻莱芒湖畔与车站'], '行前确认当前营业状态。')
        ]
      }
    ]
  },
  {
    iso3: 'AUT', countryZh: '奥地利', countryEn: 'Austria', continent: '欧洲',
    friendlyScore: 89, legalNote: '维也纳优雅且极其友好，文化艺术氛围一流。',
    cities: [
      {
        id: 'at-vienna', cityZh: '维也纳', cityEn: 'Vienna', lon: 16.37, lat: 48.21,
        hub: '纳什市场（Naschmarkt） / 第6区', peakTip: '周五六晚及周日下午',
        safetyNote: '全球宜居城市，安全系数极高。',
        cultureTip: '古典优雅与德语区传统桑拿文化并存。',
        venues: [
          v('at-vie-kaiserbründl', 'Kaiserbründl（皇帝浴场）', 'Kaiserbründl Herren-Sauna', '第1区内城', 'bathhouse', 'classic', '全年龄多元、建筑美学控、游客', '$$$', '全天（周末下午至晚间巅峰）', ['全球最富传奇色彩的历史宫殿式同志浴场之一', '奥匈帝国时期装饰风格', '不可错过的文化打卡'], '注意馆内保护文物礼仪与静音规定，周末极受欢迎。')
        ]
      }
    ]
  },
  {
    iso3: 'ITA', countryZh: '意大利', countryEn: 'Italy', continent: '欧洲',
    friendlyScore: 78, legalNote: '社会对游客热情包容，大城市同志桑拿历史悠久且极具人气。',
    cities: [
      {
        id: 'it-milan', cityZh: '米兰', cityEn: 'Milan', lon: 9.19, lat: 45.46,
        hub: '威尼斯门（Porta Venezia）', peakTip: '周五六晚及设计周/时装周期间',
        safetyNote: '威尼斯门是米兰时尚彩虹中心，整体友好；火车站注意防扒。',
        cultureTip: '意大利最时尚、最高人气的男仕水疗聚集地。',
        venues: [
          v('it-mil-metro', 'Sauna Metro / Royal', 'Milan Porta Venezia Sauna', '威尼斯门/内城', 'sauna', 'classic', '意大利本地、时尚设计界与全球游客', '$$$', '周末下午至晚间', ['靠近 Porta Venezia 社交街', '设施经典现代兼备'], '部分意大利场馆实行俱乐部会员卡制度（如 ANDDOS/Arcigay），首次入场带护照。')
        ]
      },
      {
        id: 'it-rome', cityZh: '罗马', cityEn: 'Rome', lon: 12.50, lat: 41.90,
        hub: '特米尼车站 / 圣若望（San Giovanni） / 斗兽场周边', peakTip: '周末下午及晚间',
        safetyNote: '景区与地铁极需防扒手。',
        cultureTip: '多采用会员卡准入制度，入场前准备护照。',
        venues: [
          v('it-rom-europa', 'Europa Multiclub（参考）', 'Europa Multiclub Roma', '罗马', 'sauna', 'classic', '多元本地人及游客', '$$', '周末下午至晚间', ['罗马知名度最高的大型桑拿之一'], '留意是否需现场办理年度/临时会员卡，携带有效身份证件。')
        ]
      },
      {
        id: 'it-bologna', cityZh: '博洛尼亚', cityEn: 'Bologna', lon: 11.34, lat: 44.49,
        hub: '大学城 / 火车站周边', peakTip: '周末',
        safetyNote: '左翼大学城氛围，被称为意大利最包容的城市之一。',
        cultureTip: '年轻活力、学术与酷儿友好气质突出。',
        venues: [
          v('it-blq-hub', '博洛尼亚桑拿与多元社交圈', 'Bologna Gay Club/Sauna', '市中心', 'sauna', 'active_known', '年轻学者与本地客群', '$$', '周末', ['意大利最友善城市之一'], '多为会员制场所，行前确认证件要求。')
        ]
      },
      {
        id: 'it-florence', cityZh: '佛罗伦萨', cityEn: 'Florence', lon: 11.25, lat: 43.77,
        hub: '圣克罗齐 / 市中心', peakTip: '周末傍晚',
        safetyNote: '游客密集，注意防扒。',
        cultureTip: '文艺复兴古城中的经典社交去处。',
        venues: [
          v('it-flr-hub', '佛罗伦萨桑拿指引', 'Florence Sauna Scene', '市中心', 'sauna', 'verify_before_go', '游客与本地人', '$$', '周末', ['结合艺术之旅顺访'], '规模不大且常需会员卡，行前核实。')
        ]
      }
    ]
  },
  {
    iso3: 'PRT', countryZh: '葡萄牙', countryEn: 'Portugal', continent: '欧洲',
    friendlyScore: 95, legalNote: '欧洲友好度顶流国家之一，阳光、物价与治安平衡极佳。',
    cities: [
      {
        id: 'pt-lisbon', cityZh: '里斯本', cityEn: 'Lisbon', lon: -9.14, lat: 38.72,
        hub: '普林西比雷亚尔（Príncipe Real） / 上城区（Bairro Alto）', peakTip: '周五六晚及 6月里斯本节',
        safetyNote: '友好安全，坡道与老电车注意防滑及防扒。',
        cultureTip: '南欧性价比与质感兼备的目的地。',
        venues: [
          v('pt-lis-trombeta', 'Trombeta Bath', 'Trombeta Bath Lisbon', '上城区（Bairro Alto）', 'bathhouse', 'classic', '年轻肌肉、全球游客与葡本地', '$$', '17:00–22:00', ['里斯本网红级现代设计浴场', '地处核心夜生活区'], '周边酒吧林立，适合傍晚浴场+夜间微醺串联。')
        ]
      },
      {
        id: 'pt-porto', cityZh: '波尔图', cityEn: 'Porto', lon: -8.61, lat: 41.16,
        hub: '市中心 / 圣本托周边', peakTip: '周末',
        safetyNote: '友好安静，氛围松弛。',
        cultureTip: '酒庄河谷之外的小巧多元社交圈。',
        venues: [
          v('pt-opo-hub', '波尔图桑拿指引', 'Porto Sauna Scene', '市中心', 'sauna', 'active_known', '本地与南欧游客', '$$', '周末下午', ['高性价比海滨酒城'], '出行前查当日营业时段。')
        ]
      }
    ]
  },
  {
    iso3: 'GRC', countryZh: '希腊', countryEn: 'Greece', continent: '欧洲',
    friendlyScore: 86, legalNote: '2024起同性婚姻合法化，米科诺斯与雅典对国际多元游客极为欢迎。',
    cities: [
      {
        id: 'gr-athens', cityZh: '雅典', cityEn: 'Athens', lon: 23.73, lat: 37.98,
        hub: '加齐区（Gazi）', peakTip: '周五六晚及夏季',
        safetyNote: '加齐区夜生活热闹友好，远离部分偏僻老区。',
        cultureTip: '古迹与现代地中海酷儿夜生活并存。',
        venues: [
          v('gr-ath-alex', 'Alexander Sauna / 加齐馆群', 'Athens Sauna Scene', '加齐/市中心', 'sauna', 'classic', '多元本地人与全球游客', '$$', '晚间及周末', ['雅典知名老牌代表', '邻近地铁 Kerameikos'], '夏季很多客流会转战米科诺斯等海岛。')
        ]
      },
      {
        id: 'gr-mykonos', cityZh: '米科诺斯', cityEn: 'Mykonos', lon: 25.33, lat: 37.45,
        hub: '米科诺斯镇 / Super Paradise / Elia 海滩', peakTip: '6–9月夏季及 8月 XLsior 节',
        safetyNote: '全球传奇彩虹海岛，消费极高。',
        cultureTip: '核心体验为海滩俱乐部、泳池日间派对与夜间酒吧，而非室内桑拿。',
        venues: [
          v('gr-jmk-hub', 'Elia / Super Paradise 彩虹海滩社交', 'Mykonos Beach Scene', '南岸海滩', 'hub', 'classic', '全球精英与肌肉/派对客群', '$$$', '夏季全天', ['全球顶级夏季度假地标'], '旺季酒店与消费极高，务必提前半年预订。')
        ]
      }
    ]
  },
  {
    iso3: 'CZE', countryZh: '捷克', countryEn: 'Czechia', continent: '欧洲',
    friendlyScore: 83, legalNote: '中东欧最开放友好的首都之一，性价比出众。',
    cities: [
      {
        id: 'cz-prague', cityZh: '布拉格', cityEn: 'Prague', lon: 14.44, lat: 50.08,
        hub: '维诺赫拉迪（Vinohrady）', peakTip: '周五六晚及周日下午',
        safetyNote: '整体安全，注意老城景区换汇陷阱。',
        cultureTip: '捷克桑拿性价比高且氛围开放直接。',
        venues: [
          v('cz-prg-babylonia', 'Sauna Babylonia（老城旁）', 'Sauna Babylonia Prague', '新城区', 'sauna', 'classic', '全年龄多元、中欧游客', '$$', '晚间及周末', ['布拉格历史最知名的老牌桑拿之一', '设施宽敞、价格友好'], '行前查看最新周内折扣与派对时段。'),
          v('cz-prg-david', 'Sauna David', 'Sauna David Prague', '卡林区/火车站周边', 'sauna', 'active_known', '年轻、本地与游客', '$$', '傍晚至深夜', ['环境整洁、年轻客群活跃'], '可与维诺赫拉迪区酒吧夜游组合。')
        ]
      }
    ]
  },
  {
    iso3: 'HUN', countryZh: '匈牙利', countryEn: 'Hungary', continent: '欧洲',
    friendlyScore: 68, legalNote: '布达佩斯作为欧洲温泉之都氛围相对多元，但宏观政策趋于保守，保持常规低调。',
    cities: [
      {
        id: 'hu-budapest', cityZh: '布达佩斯', cityEn: 'Budapest', lon: 19.04, lat: 47.50,
        hub: '佩斯内城（第5/6/7区）', peakTip: '周五六晚及周末下午',
        safetyNote: '城市友好安全，注意景区防扒与夜店账单透明。',
        cultureTip: '温泉文化深厚，历史公共浴场（如盖勒特/鲁达什男浴日）与专门桑拿交织。',
        venues: [
          v('hu-bud-magnum', 'Magnum Sauna', 'Magnum Sauna Budapest', '佩斯内城', 'sauna', 'classic', '本地及欧洲游客', '$$', '周末下午至晚间', ['布达佩斯代表性同志桑拿', '消费亲民'], '亦可体验匈牙利著名的历史古温泉文化。')
        ]
      }
    ]
  },
  {
    iso3: 'POL', countryZh: '波兰', countryEn: 'Poland', continent: '欧洲',
    friendlyScore: 64, legalNote: '大城市（华沙、克拉科夫）年轻社群活跃友善，公共场合建议适度低调。',
    cities: [
      {
        id: 'pl-warsaw', cityZh: '华沙', cityEn: 'Warsaw', lon: 21.01, lat: 52.23,
        hub: '市中心（Śródmieście）', peakTip: '周五六晚',
        safetyNote: '大城市治安良好，年轻一代英语普及度高。',
        cultureTip: '中东欧成长最快的多元社交城市之一。',
        venues: [
          v('pl-waw-hub', '华沙核心桑拿（Heaven/Aquarius 系参考）', 'Warsaw Sauna Hub', '市中心', 'sauna', 'verify_before_go', '波兰青年与邻国游客', '$$', '周末晚间', ['中东欧性价比出色'], '出发前核实当月营业门店与活动。')
        ]
      },
      {
        id: 'pl-krakow', cityZh: '克拉科夫', cityEn: 'Kraków', lon: 19.95, lat: 50.06,
        hub: '老城 / 卡齐米日（Kazimierz）', peakTip: '周末',
        safetyNote: '古城安全舒适。',
        cultureTip: '小巧友善，与历史建筑旅行结合佳。',
        venues: [
          v('pl-krk-hub', '克拉科夫多元社交圈', 'Kraków Sauna Scene', '卡齐米日/老城', 'hub', 'verify_before_go', '大学生与游客', '$', '周末', ['古城文艺氛围'], '专门大型桑拿选择有限，行前确认。')
        ]
      }
    ]
  },
  {
    iso3: 'SWE', countryZh: '瑞典', countryEn: 'Sweden', continent: '欧洲',
    friendlyScore: 93, legalNote: '北欧极度平等包容的社会，注意瑞典法律对部分蒸汽场所管制较严。',
    cities: [
      {
        id: 'se-stockholm', cityZh: '斯德哥尔摩', cityEn: 'Stockholm', lon: 18.07, lat: 59.33,
        hub: '南岛（Södermalm）', peakTip: '8月 Stockholm Pride 及周末',
        safetyNote: '全球顶尖安全友善度。',
        cultureTip: '因早期法规限制，瑞典传统意义上的大型商业同志桑拿极少，更多为酷儿文化club/温泉社交。',
        venues: [
          v('se-sto-hub', '南岛多元社群与北欧公共桑拿', 'Södermalm / Nordic Sauna', '南岛', 'onsen', 'verify_before_go', '北欧本地与全球游客', '$$$', '周末', ['可体验顶级北欧湖海公共桑拿', 'Pride 周活动丰富'], '切勿期待德/泰式大型同志桑拿，以社交酒吧与北欧汤屋文化为主。')
        ]
      }
    ]
  },
  {
    iso3: 'DNK', countryZh: '丹麦', countryEn: 'Denmark', continent: '欧洲',
    friendlyScore: 95, legalNote: '全球先锋平权国家，氛围极其松弛友好。',
    cities: [
      {
        id: 'dk-copenhagen', cityZh: '哥本哈根', cityEn: 'Copenhagen', lon: 12.57, lat: 55.68,
        hub: '拉丁区（StudieStræde）', peakTip: '周五六晚及 8月 Pride',
        safetyNote: '北欧童话之城，高度安全。',
        cultureTip: '拥有北欧最具代表性的精品同志桑拿。',
        venues: [
          v('dk-cph-amigo', 'Amigo Sauna', 'Amigo Sauna Copenhagen', '拉丁区/市中心', 'sauna', 'classic', '北欧本地及欧洲游客', '$$$', '周末下午至晚间', ['丹麦及北欧标志性经典桑拿', '紧邻 Studiestræde 彩虹街'], '消费较高，建议配合北欧港口桑拿文化一起体验。')
        ]
      }
    ]
  },
  {
    iso3: 'FIN', countryZh: '芬兰', countryEn: 'Finland', continent: '欧洲',
    friendlyScore: 92, legalNote: '桑拿国度+极高平权度，安全整洁。',
    cities: [
      {
        id: 'fi-helsinki', cityZh: '赫尔辛基', cityEn: 'Helsinki', lon: 24.94, lat: 60.17,
        hub: 'Punavuori / Kallio', peakTip: '周五六晚及 6月 Pride',
        safetyNote: '极度安全。',
        cultureTip: '芬兰人极爱公共海滨桑拿，同志专属桑拿体量精巧。',
        venues: [
          v('fi-hel-hub', '赫尔辛基多元社交与正宗芬兰浴', 'Helsinki Sauna Culture', 'Kallio / 海滨', 'onsen', 'active_known', '北欧本地与设计控游客', '$$$', '傍晚至晚间', ['体验正宗木柴海滨桑拿跳波罗的海', 'Kallio 多元氛围佳'], '专门同志桑拿选择较少，行前查最新活动。')
        ]
      }
    ]
  },
  {
    iso3: 'NOR', countryZh: '挪威', countryEn: 'Norway', continent: '欧洲',
    friendlyScore: 94, legalNote: '极度友好安全，社会包容度全球顶尖。',
    cities: [
      {
        id: 'no-oslo', cityZh: '奥斯陆', cityEn: 'Oslo', lon: 10.75, lat: 59.91,
        hub: '市中心 / Grünerløkka', peakTip: '周末及 6月 Oslo Pride',
        safetyNote: '极高安全度，消费极高。',
        cultureTip: '峡湾浮水桑拿是绝对王牌体验。',
        venues: [
          v('no-osl-hub', '奥斯陆峡湾桑拿与酷儿社交圈', 'Oslo Fjord Sauna Hub', '港湾/Grünerløkka', 'onsen', 'verify_before_go', '本地与全球游客', '$$$', '周末', ['无与伦比的峡湾风景'], '同志专属商业桑拿稀少，重点体验峡湾公共桑拿与友好酒吧。')
        ]
      }
    ]
  },
  {
    iso3: 'ISL', countryZh: '冰岛', countryEn: 'Iceland', continent: '欧洲',
    friendlyScore: 96, legalNote: '全球安全与平权天花板国家之一。',
    cities: [
      {
        id: 'is-reykjavik', cityZh: '雷克雅未克', cityEn: 'Reykjavík', lon: -21.94, lat: 64.15,
        hub: 'Laugavegur 商业街', peakTip: '8月 Pride 与极光季',
        safetyNote: '近乎零犯罪率。',
        cultureTip: '无专门同志桑拿，但地热露天温泉（Sky Lagoon / 本地社区池）极其友好包容。',
        venues: [
          v('is-rek-hub', '冰岛地热温泉与彩虹主街', 'Reykjavík Thermal Pools', 'Laugavegur / 海滨', 'onsen', 'classic', '全球多元自然旅行者', '$$$', '全天', ['世界顶级天然地热温泉文化', '彩虹斑马线地标'], '温泉前需按冰岛礼仪彻底裸体淋浴后入池。')
        ]
      }
    ]
  },
  {
    iso3: 'IRL', countryZh: '爱尔兰', countryEn: 'Ireland', continent: '欧洲',
    friendlyScore: 91, legalNote: '全民公投通过同性婚姻的国家，当地人极度热情健谈。',
    cities: [
      {
        id: 'ie-dublin', cityZh: '都柏林', cityEn: 'Dublin', lon: -6.26, lat: 53.35,
        hub: '乔治街（George\'s Street）', peakTip: '周五六晚及 6月 Pride',
        safetyNote: '中心区友好，夜间留意常规治安。',
        cultureTip: '以酒吧社交和紧凑型桑拿为主。',
        venues: [
          v('ie-dub-hub', 'The Boilerhouse（经典参考）', 'The Boilerhouse Dublin', '圣殿酒吧旁/市中心', 'sauna', 'active_known', '本地多元客群与游客', '$$', '周末下午至晚间', ['紧邻市中心热门酒吧街'], '出发前核实当月开放时段。')
        ]
      }
    ]
  },
  {
    iso3: 'TUR', countryZh: '土耳其', countryEn: 'Turkey', continent: '欧洲',
    friendlyScore: 40, legalNote: '传统土耳其浴（Hamam）文化世界闻名，但社会与政策保守，务必保持尊重与低调。',
    cities: [
      {
        id: 'tr-istanbul', cityZh: '伊斯坦布尔', cityEn: 'Istanbul', lon: 28.98, lat: 41.01,
        hub: '贝伊奥卢（Beyoğlu） / 塔克西姆', peakTip: '傍晚时段',
        safetyNote: '历史老浴场请认准正规高口碑老店，避免黑店宰客与不当冲突。',
        cultureTip: '重点在于千年历史的土耳其浴建筑与大理石搓澡体验，非西式开放桑拿。',
        venues: [
          v('tr-ist-hamam', '贝伊奥卢传统 Hamam（土耳其浴）', 'Historic Istanbul Hamam', '贝伊奥卢/塔克西姆', 'bathhouse', 'verify_before_go', '国际游客与本地男士', '$$', '16:00–21:00', ['极具历史震撼力的大理石穹顶浴场', '传统搓澡泡沫体验'], '请严格遵守传统风俗与公共礼仪，仅把正规 Hamam 当文化体验。')
        ]
      }
    ]
  },

  // ========================= 北美洲 =========================
  {
    iso3: 'USA', countryZh: '美国', countryEn: 'United States', continent: '北美洲',
    friendlyScore: 84, legalNote: '沿海与大都会极其多元发达，但各州氛围差异明显；场馆普遍严格核验年龄（21+）。',
    cities: [
      {
        id: 'us-nyc', cityZh: '纽约', cityEn: 'New York', lon: -74.01, lat: 40.71,
        hub: '地狱厨房（Hell\'s Kitchen） / 切尔西 / 布鲁克林', peakTip: '周五六晚及 6月 NYC Pride',
        safetyNote: '曼哈顿核心区活跃安全，深夜留意地铁与街头环境；务必带护照（ID）。',
        cultureTip: '因早期法规限制，纽约市区内传统大型“Bathhouse”数量少于旧金山/芝加哥，更流行精品私人俱乐部/韩式汗蒸及派对文化。',
        venues: [
          v('us-nyc-eastside', 'East Side Club / 曼哈顿经典参考', 'East Side Club NYC', '中城东', 'sauna', 'classic', '全龄多元化、商旅及游客', '$$$', '晚间及周末', ['纽约稀有的现存经典男仕社交俱乐部'], '入场需核验身份证件并按私密俱乐部礼仪消费；纽约另以布鲁克林深夜派对闻名。')
        ]
      },
      {
        id: 'us-sf', cityZh: '旧金山', cityEn: 'San Francisco', lon: -122.42, lat: 37.77,
        hub: '卡斯特罗（Castro） / SoMa', peakTip: '周五六晚及 6月 Pride / 9月 Folsom 街节',
        safetyNote: '警惕车内留包砸窗风险，避开 Tenderloin 夜间乱区；卡斯特罗氛围极佳。',
        cultureTip: '全球酷儿平权圣地；多联动东湾伯克利 Steamworks 等大型场馆。',
        venues: [
          v('us-sfo-steamworks', 'Steamworks（伯克利/湾区）', 'Steamworks Berkeley', '东湾伯克利', 'bathhouse', 'classic', '湾区多元、肌肉/熊系/全龄', '$$$', '周末下午至深夜', ['北美顶级连锁 Steamworks 代表店', '室内外空间完备'], '旧金山城区出发可乘 BART 转短驳，行前确认周末活动。')
        ]
      },
      {
        id: 'us-la', cityZh: '洛杉矶', cityEn: 'Los Angeles', lon: -118.24, lat: 34.05,
        hub: '西好莱坞（WeHo） / 银湖（Silver Lake）', peakTip: '周五六晚',
        safetyNote: '出行以打车/自驾为主，西好莱坞步行氛围极佳。',
        cultureTip: '阳光、健身房文化与高颜值社交场馆并存。',
        venues: [
          v('us-lax-flex', 'Flex Spas / 洛杉矶经典浴场群', 'LA Bathhouse Scene', '梅尔罗斯/好莱坞周边', 'bathhouse', 'classic', '年轻健身、多元本地与游客', '$$$', '晚间及周末', ['经典加州男仕水疗与桑拿体验'], '洛杉矶各区距离遥远，合理安排行程并随身携带护照。')
        ]
      },
      {
        id: 'us-chicago', cityZh: '芝加哥', cityEn: 'Chicago', lon: -87.63, lat: 41.88,
        hub: '博伊斯敦（Boystown / Northalsted）', peakTip: '周五六晚、6月 Pride 及 8月 Market Days',
        safetyNote: 'Northalsted 非常繁荣友善，深夜建议打车返回市中心。',
        cultureTip: '美国中西部最大的同志社交中心。',
        venues: [
          v('us-chi-steamworks', 'Steamworks Chicago', 'Steamworks Chicago', 'Northalsted（博伊斯敦）', 'bathhouse', 'classic', '全年龄多元、健身、北美游客', '$$$', '周五六晚及周末', ['美国口碑最稳、规模最大级连锁浴场之一', '设施极度现代化'], '大型节庆如 Market Days 务必避开最拥挤窗口或早点入场。')
        ]
      },
      {
        id: 'us-seattle', cityZh: '西雅图', cityEn: 'Seattle', lon: -122.33, lat: 47.61,
        hub: '国会山（Capitol Hill）', peakTip: '周五六晚及 6月 Pride',
        safetyNote: '国会山氛围极度友善进步。',
        cultureTip: '科技高薪群体、文艺青年与大型现代浴场和谐共存。',
        venues: [
          v('us-sea-steamworks', 'Steamworks Seattle', 'Steamworks Seattle', '国会山', 'bathhouse', 'classic', '科技职场、年轻多元与游客', '$$$', '周末下午及晚间', ['紧邻轻轨站与核心酒吧带', '洁净度口碑出众'], '入场严格核验 21+ 证件（外国游客用护照）。')
        ]
      },
      {
        id: 'us-ftlauderdale', cityZh: '劳德代尔堡', cityEn: 'Fort Lauderdale', lon: -80.14, lat: 26.12,
        hub: '威尔顿马诺斯（Wilton Manors）', peakTip: '冬季（11–4月）避寒旺季',
        safetyNote: '全球知名高端彩虹社区，治安与海滨氛围一流。',
        cultureTip: '与迈阿密联动，以阳光泳池度假型浴场和俱乐部闻名。',
        venues: [
          v('us-fll-clubft', 'Club Fort Lauderdale', 'Club Fort Lauderdale', '威尔顿马诺斯周边', 'spa', 'classic', '全年龄多元、避寒游客', '$$$', '下午泳池及晚间', ['泳池日光浴与大型水疗兼备', '阳光海岸标志性去处'], '注意南佛罗里达防晒及飓风季（夏秋）出行提醒。')
        ]
      },
      {
        id: 'us-miami', cityZh: '迈阿密', cityEn: 'Miami', lon: -80.19, lat: 25.76,
        hub: '南海滩（South Beach） / Wynwood', peakTip: '冬季及 3月 Winter Party',
        safetyNote: '国际派对城市，海滩和酒店区注意财物。',
        cultureTip: '拉美风情与高颜值海滩派对重镇，大浴场常联动劳德代尔堡。',
        venues: [
          v('us-mia-hub', '迈阿密海滩派对与北上联动', 'Miami Beach Scene', '南海滩', 'hub', 'active_known', '全球派对客与拉美游客', '$$$', '冬季周末', ['与劳德代尔堡车程约 40 分钟'], '如专程体验大型池畔桑拿，建议一并安排威尔顿马诺斯。')
        ]
      },
      {
        id: 'us-palmsprings', cityZh: '棕榈泉', cityEn: 'Palm Springs', lon: -116.55, lat: 33.83,
        hub: 'Arenas Road', peakTip: '10–5月凉季及 11月 Pride',
        safetyNote: '沙漠度假天堂，高度友善安全。',
        cultureTip: '全美最密集的男士全裸/服饰可选（Clothing-Optional）阳光度假酒店胜地。',
        venues: [
          v('us-psp-resorts', '棕榈泉阳光度假酒店与水疗群', 'Clothing-Optional Resorts', '棕榈泉', 'spa', 'classic', '欧美度假客、熟龄与高端客群', '$$$', '秋春全天', ['独一无二的沙漠泳池度假体验', '隐私与设计感极佳'], '夏季沙漠气温可超 45°C，优选 10月–次年 4月前往。')
        ]
      },
      {
        id: 'us-lasvegas', cityZh: '拉斯维加斯', cityEn: 'Las Vegas', lon: -115.14, lat: 36.17,
        hub: '东商业区（Fruit Loop）', peakTip: '周五六晚及大型展会期',
        safetyNote: '远离大道偏僻路段建议直接打车。',
        cultureTip: '结合娱乐秀、沙漠与经典男仕俱乐部。',
        venues: [
          v('us-las-entourage', 'Entourage Spa / 维加斯俱乐部', 'Las Vegas Men\'s Spa', '大道外围', 'spa', 'active_known', '游客与商展客群', '$$$', '晚间', ['紧邻热闹的维加斯夜生活'], '出行前查最新开放时段。')
        ]
      },
      {
        id: 'us-atlanta', cityZh: '亚特兰大', cityEn: 'Atlanta', lon: -84.39, lat: 33.75,
        hub: '中城（Midtown）', peakTip: '周五六晚及 10月 Pride',
        safetyNote: '中城社区极度友好充满活力。',
        cultureTip: '美国东南部首屈一指的酷儿文化之都。',
        venues: [
          v('us-atl-flex', 'Flex Spa Atlanta', 'Flex Spa', '中城周边', 'bathhouse', 'classic', '多元化、南方本土及游客', '$$', '周末晚间', ['东南部老牌代表'], '深夜往返建议直接叫 Uber/Lyft。')
        ]
      },
      {
        id: 'us-dallas', cityZh: '达拉斯', cityEn: 'Dallas', lon: -96.80, lat: 32.78,
        hub: 'Cedar Springs（Oak Lawn）', peakTip: '周五六晚',
        safetyNote: '德州最具活力的彩虹商业带，安全度良好。',
        cultureTip: '中部南方重镇。',
        venues: [
          v('us-dal-club', 'Club Dallas', 'Club Dallas', 'Oak Lawn', 'bathhouse', 'classic', '多元客群、熊系与商务客', '$$', '周末晚间', ['靠近全美知名牛仔/酷儿酒吧街'], '打车出行最方便。')
        ]
      },
      {
        id: 'us-dc', cityZh: '华盛顿特区', cityEn: 'Washington D.C.', lon: -77.04, lat: 38.91,
        hub: '杜邦圆环（Dupont Circle） / Logan Circle', peakTip: '周末及 6月 Pride',
        safetyNote: '核心区安全优雅。',
        cultureTip: '精英职场云集，多以精品社交酒吧与少量俱乐部为主。',
        venues: [
          v('us-dc-hub', 'DC 多元社交与水疗指引', 'Dupont / Logan Hub', '杜邦圆环', 'hub', 'active_known', '高学历职场与外交/商旅', '$$$', '周末', ['与博物馆群无缝串联'], 'DC 市区大型浴场少，多以社交俱乐部与派对为主。')
        ]
      }
    ]
  },
  {
    iso3: 'CAN', countryZh: '加拿大', countryEn: 'Canada', continent: '北美洲',
    friendlyScore: 97, legalNote: '全球平权标杆国家，三座核心大城均拥有世界级同志村与 Steamworks 旗舰。',
    cities: [
      {
        id: 'ca-montreal', cityZh: '蒙特利尔', cityEn: 'Montreal', lon: -73.57, lat: 45.50,
        hub: '同志村（Le Village / Ste-Catherine E.）', peakTip: '5–9月夏季步行街封闭季与 8月 Fierté Pride',
        safetyNote: '极其友好热情；注意冬季严寒冰冻。',
        cultureTip: '北美最具欧洲风情与艺术感的彩虹之都。',
        venues: [
          v('ca-ymq-gijoe', 'Sauna GI Joe / Oasis', 'Montreal Village Saunas', 'Le Village', 'sauna', 'classic', '年轻肌肉、法语本地人与北美游客', '$$', '周末下午至深夜', ['加拿大桑拿文化巅峰城市', '多楼层设计成熟、氛围炽热'], '夏季 Ste-Catherine 东段化身为全球最大彩虹步行街。')
        ]
      },
      {
        id: 'ca-toronto', cityZh: '多伦多', cityEn: 'Toronto', lon: -79.38, lat: 43.65,
        hub: '丘奇-韦尔斯利（Church & Wellesley）', peakTip: '周五六晚及 6月 Pride',
        safetyNote: '治安良好，多元移民城市极度友善。',
        cultureTip: '全球最具代表性的 Steamworks 旗舰店之一所在地。',
        venues: [
          v('ca-yyz-steamworks', 'Steamworks Toronto', 'Steamworks Toronto', '丘奇街（Church St）', 'bathhouse', 'classic', '多元国际化、各年龄层均活跃', '$$$', '周末及主题夜', ['设施整洁度在北美名列前茅', '紧邻多伦多同志村核心'], '需带带照片证件，周末夜间客流旺盛。')
        ]
      },
      {
        id: 'ca-vancouver', cityZh: '温哥华', cityEn: 'Vancouver', lon: -123.12, lat: 49.28,
        hub: '西端（West End / Davie Village）', peakTip: '周五六晚及 8月 Pride',
        safetyNote: '极度安全自然，紧邻斯坦利公园与海湾。',
        cultureTip: '华人游客比例高，中文环境极为友善。',
        venues: [
          v('ca-yvr-steamworks', 'Steamworks Vancouver', 'Steamworks Vancouver', '耶鲁镇/市中心边缘', 'bathhouse', 'classic', '北美西岸多元、年轻与健身客群', '$$$', '周末下午至晚间', ['紧邻天铁与海湾', '管理规范干净'], '可顺访 Davie Street 彩虹斑马线与海滨步道。')
        ]
      }
    ]
  },
  {
    iso3: 'MEX', countryZh: '墨西哥', countryEn: 'Mexico', continent: '北美洲',
    friendlyScore: 86, legalNote: '同性婚姻全国合法，墨西哥城与巴亚尔塔港是拉美顶尖友好目的地。',
    cities: [
      {
        id: 'mx-cdmx', cityZh: '墨西哥城', cityEn: 'Mexico City', lon: -99.13, lat: 19.43,
        hub: '粉红区（Zona Rosa） / 罗马区 / 康德萨', peakTip: '周五六晚及 6月 Pride',
        safetyNote: '使用 Uber 往返，保管好手机；核心街区夜间热闹友好。',
        cultureTip: '拉美文化与设计之都，传统蒸汽浴场与现代空间共存。',
        venues: [
          v('mx-mex-sodome', 'Sodome / Zona Rosa 经典浴场', 'CDMX Bathhouse Scene', '粉红区/市中心', 'bathhouse', 'active_known', '拉美青年、本地职场与国际游客', '$', '周末下午至晚间', ['消费性价比极高', '周边酒吧俱乐部密度大'], '西班牙语沟通为主，使用 Google 翻译即可顺畅互动。')
        ]
      },
      {
        id: 'mx-pv', cityZh: '巴亚尔塔港', cityEn: 'Puerto Vallarta', lon: -105.23, lat: 20.62,
        hub: '浪漫区（Zona Romántica）', peakTip: '11–4月干季避寒巅峰、跨年与 5月 Pride',
        safetyNote: '墨西哥最安全的海滨彩虹度假镇之一。',
        cultureTip: '被誉为“北美彩虹里维埃拉”，海滩、屋顶泳池与桑拿极度成熟。',
        venues: [
          v('mx-pvr-spartacus', 'Spartacus Sauna（浪漫区）', 'Spartacus Sauna PV', '浪漫区（Zona Romántica）', 'sauna', 'classic', '北美避寒客、肌肉/熊系与全球游客', '$$', '下午至深夜', ['拉美顶级口碑桑拿之一', '设施现代化、干净度高', '屋顶泳池社交体验极赞'], '干季高峰期建议提前预订周边酒店。')
        ]
      },
      {
        id: 'mx-gdl', cityZh: '瓜达拉哈拉', cityEn: 'Guadalajara', lon: -103.35, lat: 20.66,
        hub: '查普特佩克（Chapultepec） / 美国区', peakTip: '周五六晚',
        safetyNote: '核心文艺区安全，建议全程 Uber。',
        cultureTip: '墨西哥第二大城市，年轻与设计气息浓。',
        venues: [
          v('mx-gdl-hub', '瓜达拉哈拉多元社交圈', 'Guadalajara Sauna Hub', '市中心/美国区', 'sauna', 'verify_before_go', '本地青年', '$', '周末', ['文化与夜生活兼具'], '行前核实具体场馆营业时间。')
        ]
      }
    ]
  },

  // ========================= 拉丁美洲 =========================
  {
    iso3: 'BRA', countryZh: '巴西', countryEn: 'Brazil', continent: '南美洲',
    friendlyScore: 87, legalNote: '同性婚姻合法，圣保罗 Pride 是全球规模最大游行之一；出行务必重视城市防盗安全。',
    cities: [
      {
        id: 'br-saopaulo', cityZh: '圣保罗', cityEn: 'São Paulo', lon: -46.63, lat: -23.55,
        hub: '孔索拉桑（Consolação） / 自由区 / Jardins', peakTip: '周五六晚及 6月圣保罗骄傲周',
        safetyNote: '绝对避免在街头边走边看手机，全程使用 Uber 门到门。',
        cultureTip: '巴西桑拿规模庞大且设计炫酷，极具社交感染力。',
        venues: [
          v('br-gru-chilli', 'Chilli Pepper Single Hotel & Sauna', 'Chilli Pepper São Paulo', '中心/圣塞西莉亚周边', 'spa', 'classic', '年轻、健身、南美与国际游客', '$$', '周末全天及深夜', ['南美标志性的 24 小时桑拿+单身胶囊酒店综合体', '泳池/屋顶与活动丰富'], '切勿街头步行往返偏僻街区，门到门叫车。')
        ]
      },
      {
        id: 'br-rio', cityZh: '里约热内卢', cityEn: 'Rio de Janeiro', lon: -43.17, lat: -22.91,
        hub: '伊帕内玛（Ipanema / Farme de Amoedo） / 科帕卡巴纳', peakTip: '夏季（12–3月）与狂欢节（Carnaval）',
        safetyNote: '极度重视财物安全，海滩不带贵重物品，夜晚打 Uber。',
        cultureTip: '热力四射的拉美海滩文化，伊帕内玛 Farme 街是南美彩虹名片。',
        venues: [
          v('br-gig-rio', '伊帕内玛/科帕卡巴纳精品桑拿群', 'Rio Gay Sauna Scene', '南区（Zona Sul）', 'sauna', 'active_known', '高颜值健身、巴西本土及全球游客', '$$', '18:00–23:00', ['与伊帕内玛海滩社交无缝衔接'], '巴西语为主，狂欢节期间客流与价格飙升。')
        ]
      }
    ]
  },
  {
    iso3: 'ARG', countryZh: '阿根廷', countryEn: 'Argentina', continent: '南美洲',
    friendlyScore: 91, legalNote: '拉美首个同性婚姻合法化国家，布宜诺斯艾利斯被称为南美巴黎。',
    cities: [
      {
        id: 'ar-ba', cityZh: '布宜诺斯艾利斯', cityEn: 'Buenos Aires', lon: -58.38, lat: -34.60,
        hub: '巴勒莫（Palermo） / 雷科莱塔 / 圣特尔莫', peakTip: '周末下午及 11月 Pride',
        safetyNote: '总体相对拉美其他大城安全，仍需防范手机扒窃并尽量使用叫车软件。',
        cultureTip: '南美气质最优雅多元的城市，桑拿与深夜探戈/电音共存。',
        venues: [
          v('ar-eze-hub', 'A Full / 巴勒莫核心桑拿指引', 'Buenos Aires Sauna Scene', '市中心/巴勒莫', 'sauna', 'active_known', '阿根廷本地与欧美游客', '$', '傍晚至晚间', ['南美极高文化体验感', '餐饮红酒性价比出色'], '出发前查核最新营业地址与汇率支付方式。')
        ]
      }
    ]
  },
  {
    iso3: 'COL', countryZh: '哥伦比亚', countryEn: 'Colombia', continent: '南美洲',
    friendlyScore: 84, legalNote: '同性婚姻合法，波哥大与麦德林拥有南美最具爆炸力的夜生活。',
    cities: [
      {
        id: 'co-bogota', cityZh: '波哥大', cityEn: 'Bogotá', lon: -74.07, lat: 4.71,
        hub: '查皮内罗（Chapinero / Theatron 商圈）', peakTip: '周五六晚',
        safetyNote: '严格遵守 "no dar papaya" 原则，不露富不夜间乱走，全程打 Uber。',
        cultureTip: '查皮内罗拥有南美最大型多层酷儿俱乐部群。',
        venues: [
          v('co-bog-hub', '查皮内罗桑拿与多层夜店生态', 'Chapinero Scene', '查皮内罗', 'sauna', 'verify_before_go', '本地年轻客群', '$', '周末晚间', ['海拔 2600m 凉爽夜生活', 'Theatron 为周边超级地标'], '行前务必核实场馆口碑与安全动线。')
        ]
      },
      {
        id: 'co-medellin', cityZh: '麦德林', cityEn: 'Medellín', lon: -75.56, lat: 6.25,
        hub: '埃尔波夫拉多（El Poblado）', peakTip: '周末',
        safetyNote: '切勿轻易带陌生人回酒店，严防约会迷药/抢劫风险，安全第一。',
        cultureTip: '四季如春的网红数字游民城市。',
        venues: [
          v('co-mde-hub', '埃尔波夫拉多安全与桑拿提示', 'Medellín Advisory', '埃尔波夫拉多', 'hub', 'verify_before_go', '数字游民与拉美游客', '$', '周末', ['气候宜人'], '务必优先关注个人安全与正规口碑场所。')
        ]
      }
    ]
  },
  {
    iso3: 'CHL', countryZh: '智利', countryEn: 'Chile', continent: '南美洲',
    friendlyScore: 86, legalNote: '同性婚姻合法，南美治安与发展度领先的国家。',
    cities: [
      {
        id: 'cl-santiago', cityZh: '圣地亚哥', cityEn: 'Santiago', lon: -70.65, lat: -33.45,
        hub: '贝拉维斯塔（Bellavista） / 普罗维登西亚', peakTip: '周五六晚',
        safetyNote: '避开夜间偏僻老城街道，选择普罗维登西亚或贝拉维斯塔核心区。',
        cultureTip: '南美精致有序，葡萄酒与雪山背景加持。',
        venues: [
          v('cl-scl-hub', '圣地亚哥核心桑拿指引', 'Santiago Sauna Scene', '普罗维登西亚/贝拉维斯塔', 'sauna', 'active_known', '智利本地人', '$$', '傍晚至晚间', ['南美安全度较高的大都市'], '行前确认当前营业时段。')
        ]
      }
    ]
  },
  {
    iso3: 'PER', countryZh: '秘鲁', countryEn: 'Peru', continent: '南美洲',
    friendlyScore: 60, legalNote: '利马米拉弗洛雷斯区对国际游客友善，社会整体仍偏传统。',
    cities: [
      {
        id: 'pe-lima', cityZh: '利马', cityEn: 'Lima', lon: -77.04, lat: -12.05,
        hub: '米拉弗洛雷斯（Miraflores） / 巴兰科', peakTip: '周末',
        safetyNote: '尽量限定在米拉弗洛雷斯与巴兰科安全街区活动，用 Uber。',
        cultureTip: '多作为马丘比丘美食之行前的短暂停留节点。',
        venues: [
          v('pe-lim-hub', '利马安全区桑拿指引', 'Lima Advisory', '米拉弗洛雷斯', 'hub', 'verify_before_go', '本地客群', '$', '周末', ['世界级美食之都'], '出发前核实当月营业状态与口碑。')
        ]
      }
    ]
  },

  // ========================= 中东与非洲 =========================
  {
    iso3: 'ISR', countryZh: '以色列', countryEn: 'Israel', continent: '亚洲',
    friendlyScore: 86, legalNote: '特拉维夫曾被称为中东彩虹之都，但出发前务必密切关注地缘安全与旅行警告！',
    cities: [
      {
        id: 'il-telaviv', cityZh: '特拉维夫', cityEn: 'Tel Aviv', lon: 34.78, lat: 32.09,
        hub: '希尔顿海滩（Hilton Beach） / Florentin', peakTip: '6月 Pride 周及地中海夏季（视地区安全局势而定）',
        safetyNote: '⚠️ 重要提示：受地区冲突局势影响，务必查阅外交部最新安全提醒再决定是否出行。',
        cultureTip: '地中海阳光海滩与自由奔放的酷儿派对文化极其知名。',
        venues: [
          v('il-tlv-hub', '希尔顿彩虹海滩与城市桑拿指引', 'Tel Aviv Sauna / Beach', '海滨/市中心', 'sauna', 'verify_before_go', '本地与国际游客', '$$$', '夏季（依安全态势）', ['中东罕见的开放海滩文化'], '出行前优先评估实时安全与航班通航情况。')
        ]
      }
    ]
  },
  {
    iso3: 'ZAF', countryZh: '南非', countryEn: 'South Africa', continent: '非洲',
    friendlyScore: 84, legalNote: '非洲唯一同性婚姻合法化国家，开普敦是非洲最顶级的彩虹天堂。',
    cities: [
      {
        id: 'za-capetown', cityZh: '开普敦', cityEn: 'Cape Town', lon: 18.42, lat: -33.92,
        hub: '德瓦特坎特（De Waterkant） / 海角点（Sea Point）', peakTip: '12–3月南半球夏季及 2–3月 Pride',
        safetyNote: '务必使用 Uber 门到门，夜间切勿独自在偏僻街道步行，选择安全高口碑住宿。',
        cultureTip: '德瓦特坎特被称为“非洲的卡斯特罗”，桌山海湾与精致精品酒店氛围一流。',
        venues: [
          v('za-cpt-hot', 'Hot House / 开普敦精品桑拿群', 'De Waterkant Sauna', '德瓦特坎特/市中心', 'sauna', 'active_known', '南非本地与欧美越冬游客', '$$', '下午至傍晚', ['非洲最具代表性的桑拿与酷儿社区', '性价比高'], '始终保持南非旅行基础安全意识，避免夜间街头徒步。')
        ]
      },
      {
        id: 'za-joburg', cityZh: '约翰内斯堡', cityEn: 'Johannesburg', lon: 28.05, lat: -26.20,
        hub: '桑顿（Sandton） / 罗斯班克（Rosebank）', peakTip: '周末',
        safetyNote: '高警戒城市，仅限高档安全片区并全程 Uber，避免进入 CBD 老区。',
        cultureTip: '非洲商业枢纽，活动分散在高安全社区。',
        venues: [
          v('za-jnb-hub', '约堡北区安全指引', 'Joburg North Advisory', '桑顿/罗斯班克', 'hub', 'verify_before_go', '本地高收入与商旅', '$$', '周末', ['仅作非洲门户参考'], '严格遵守当地安全提示。')
        ]
      }
    ]
  }
];

// ========================= 中国版（严格区分 港澳台 hmt vs 中国大陆 mainland） =========================
export const CHINA_SAUNA_CITIES = [
  // ---------- 港澳台专区 (subRegion: 'hmt') ----------
  {
    id: 'tw-taipei', cityZh: '台北', cityEn: 'Taipei', region: 'china', subRegion: 'hmt',
    provCode: '710000', provZh: '台湾', tier: 'core', lon: 121.56, lat: 25.03,
    hub: '西门町（红楼） / 中山 / 大安 / 万华', peakTip: '周五至周日下午及晚间；10月最后一个周末台湾同志游行为全年巅峰',
    safetyNote: '亚洲最友好与安全的城市之一，捷运四通八达，繁中沟通无障碍。',
    cultureTip: '台湾「三温暖」文化极度成熟细分（经典全龄/年轻健身/熟龄熊系/主题派对），性价比与清洁度广受好评。',
    venues: [
      { id: 'tw-tpe-hansi', name: '汉士三温暖（经典地标）', localName: '漢士三溫暖', district: '西门/万华', type: 'bathhouse', status: 'classic', crowd: '全年龄多元、台湾本地与观光客', priceTier: '$$', peakHours: '周末下午至晚间', highlights: ['台北最具历史的传奇三温暖之一', '设施齐全、老字号口碑', '靠近西门町商圈'], tips: '不同日期/时段客群有变化，行前可核对最新营业公告与优惠券。' },
      { id: 'tw-tpe-aniki', name: 'Aniki Club / 年轻潮流系', localName: 'Aniki Club', district: '台北大安/市中心', type: 'bathhouse', status: 'classic', crowd: '年轻、健美、国际游客', priceTier: '$$', peakHours: '周五六晚及周末', highlights: ['设计感现代、卫生维护到位', '节假日主题活动丰富'], tips: '10月 Pride 期间建议错峰或早到；备好现金。' },
      { id: 'tw-tpe-soii', name: 'SOI / 熊系及多元细分馆群', localName: 'SOI / 西門紅樓圈', district: '西门红楼/中山', type: 'hub', status: 'active_known', crowd: '年轻/熊系/全龄细分', priceTier: '$$', peakHours: '晚间 19:00 后', highlights: ['红楼户外广场为东亚标志性社交地标', '酒吧与三温暖可步行串联'], tips: '入场前留意各馆年龄/着装或主题夜限制。' }
    ]
  },
  {
    id: 'tw-newtaipei', cityZh: '新北', cityEn: 'New Taipei', region: 'china', subRegion: 'hmt',
    provCode: '710000', provZh: '台湾', tier: 'major', lon: 121.46, lat: 25.01,
    hub: '永和 / 板桥 / 三重', peakTip: '周末下午及傍晚',
    safetyNote: '与台北捷运无缝衔接，生活气息浓厚且安全。',
    cultureTip: '以服务双北本地居民为主，价格相对市区亲民。',
    venues: [
      { id: 'tw-ntpc-hub', name: '双北捷运沿线三温暖指引', localName: '永和・板橋三溫暖圈', district: '永和/板桥', type: 'bathhouse', status: 'verify_before_go', crowd: '双北本地与熟龄客群', priceTier: '$', peakHours: '周末下午', highlights: ['捷运可达台北核心', '消费实惠'], tips: '部分店更迭或整修，行前查阅台湾本地评价。' }
    ]
  },
  {
    id: 'tw-taichung', cityZh: '台中', cityEn: 'Taichung', region: 'china', subRegion: 'hmt',
    provCode: '710000', provZh: '台湾', tier: 'major', lon: 120.67, lat: 24.15,
    hub: '中区 / 北区 / 一中商圈', peakTip: '周五六晚及周末下午',
    safetyNote: '城市舒缓友好，适合高铁中转漫游。',
    cultureTip: '中部最大多元社交重镇，风格轻松热情。',
    venues: [
      { id: 'tw-txg-hub', name: '台中核心老牌三温暖圈', localName: '台中中區/北區', district: '中区/北区', type: 'bathhouse', status: 'active_known', crowd: '台湾中部本地青年与熟龄', priceTier: '$', peakHours: '周末下午至晚间', highlights: ['消费低于台北', '辐射中部地区客流'], tips: '出发前确认当日开放时间及年龄优惠方案。' }
    ]
  },
  {
    id: 'tw-tainan', cityZh: '台南', cityEn: 'Tainan', region: 'china', subRegion: 'hmt',
    provCode: '710000', provZh: '台湾', tier: 'secondary', lon: 120.23, lat: 22.99,
    hub: '中西区', peakTip: '周末傍晚',
    safetyNote: '人文美食古城，居民极为友善。',
    cultureTip: '规模精巧，多与高雄、台中联动。',
    venues: [
      { id: 'tw-tnn-hub', name: '台南小巧三温暖与美食社交圈', localName: '台南中西區', district: '中西区', type: 'hub', status: 'verify_before_go', crowd: '本地客群与游客', priceTier: '$', peakHours: '周末', highlights: ['结合台南古迹与小吃之旅'], tips: '数量较少，出发前核实当期营业状态。' }
    ]
  },
  {
    id: 'tw-kaohsiung', cityZh: '高雄', cityEn: 'Kaohsiung', region: 'china', subRegion: 'hmt',
    provCode: '710000', provZh: '台湾', tier: 'major', lon: 120.30, lat: 22.63,
    hub: '新兴区 / 前金区 / 美丽岛商圈', peakTip: '周五六晚及南台湾 Pride 期间',
    safetyNote: '港都治安良好、气候温暖，捷运方便。',
    cultureTip: '南台湾最大三温暖中心，氛围热情直爽。',
    venues: [
      { id: 'tw-khh-hub', name: '美丽岛・新兴老牌三温暖群', localName: '高雄新興區三溫暖', district: '新兴/前金', type: 'bathhouse', status: 'active_known', crowd: '南台湾本地及观光客', priceTier: '$', peakHours: '周末下午及晚间', highlights: ['紧邻美丽岛捷运站与夜市', '价格亲民且氛围轻松'], tips: '行前确认最新店名、活动主题与营业时间。' }
    ]
  },
  {
    id: 'hk-hongkong', cityZh: '香港', cityEn: 'Hong Kong', region: 'china', subRegion: 'hmt',
    provCode: '810000', provZh: '香港', tier: 'core', lon: 114.17, lat: 22.32,
    hub: '油尖旺（佐敦/尖沙咀/旺角） / 铜锣湾 / 中环 / 北角', peakTip: '周五至周日 17:00–23:00',
    safetyNote: '全球顶尖治安与公共交通效率；消费偏高，多用现金/八达通/港币。',
    cultureTip: '香港寸土寸金，桑拿多位于写字楼或商业大厦楼上，入口低调但内有干坤。',
    venues: [
      { id: 'hk-hkg-huayuan', name: '铜锣湾 / 尖沙咀经典港式桑拿', localName: 'Causeway Bay / TST Sauna', district: '铜锣湾/尖沙咀', type: 'sauna', status: 'classic', crowd: '香港职场、国际商旅与访港游客', priceTier: '$$$', peakHours: '傍晚及周末下午', highlights: ['交通极度便利、港铁直达', '常见蒸汽/干蒸/休息区配置'], tips: '港式桑拿租金高，近年部分经典老字号（如早期中环/尖沙咀旧店）迁址或歇业，出发前务必核实当日营业状况。' },
      { id: 'hk-hkg-jordan', name: '佐敦 / 旺角 / 油麻地大厦馆群', localName: 'Yau Tsim Mong Sauna Hub', district: '佐敦/旺角/油麻地', type: 'bathhouse', status: 'active_known', crowd: '本地居民、熟龄及内地/亚太游客', priceTier: '$$', peakHours: '周末下午', highlights: ['价格略优于港岛核心区', '靠近港式茶餐厅与夜宵'], tips: '入口通常在旧式商厦门铃处，备好零钱现金与基本礼仪。' },
      { id: 'hk-hkg-central', name: '中环 / 苏豪同志社交圈', localName: 'Central / SoHo / Petticoat Lane', district: '中环', type: 'hub', status: 'active_known', crowd: '国际金融从业者与全球游客', priceTier: '$$$', peakHours: '21:00 后', highlights: ['香港历史最久的彩虹酒吧文化带'], tips: '可与九龙或铜锣湾桑拿行程结合。' }
    ]
  },
  {
    id: 'mo-macau', cityZh: '澳门', cityEn: 'Macau', region: 'china', subRegion: 'hmt',
    provCode: '820000', provZh: '澳门', tier: 'major', lon: 113.54, lat: 22.19,
    hub: '新口岸 / 半岛老城', peakTip: '周末及假期',
    safetyNote: '治安极佳，注意区分普通奢华休闲水疗与专门同志桑拿。',
    cultureTip: '澳门专门面向同志的独立桑拿极少，多数旅行者会在港珠澳行程中把重心放在香港或珠海。',
    venues: [
      { id: 'mo-mfm-hub', name: '澳门半岛休闲水疗与港珠澳联动', localName: 'Macau Advisory', district: '新口岸/半岛', type: 'hub', status: 'verify_before_go', crowd: '游客与大湾区客群', priceTier: '$$$', peakHours: '周末', highlights: ['适合顺路体验酒店级公共水疗'], tips: '切勿轻信街头揽客信息，保持正规消费渠道。' }
    ]
  },

  // ---------- 中国大陆专区 (subRegion: 'mainland') ----------
  // 说明：大陆场馆更迭快且多为低调运营/社群预约制，统一以城市核心商圈、业态特征与行前核实提醒呈现，不虚构门牌号。
  {
    id: 'cn-beijing', cityZh: '北京', cityEn: 'Beijing', region: 'china', subRegion: 'mainland',
    provCode: '110000', provZh: '北京', tier: 'core', lon: 116.41, lat: 39.90,
    hub: '朝阳（三里屯/工体/国贸/大望路） / 西城 / 丰台', peakTip: '周五至周日晚间及周末下午',
    safetyNote: '首都治安极佳；切忌盲信网络黑中介或无资质小作坊，核实安全与卫生。',
    cultureTip: '历史文化沉淀深，常见高端洗浴中心、私人男仕会所及圈内低调聚集点。',
    venues: [
      { id: 'cn-bj-chaoyang', name: '朝阳（三里屯/大望路/工体）男仕水疗圈', district: '朝阳区', type: 'spa', status: 'verify_before_go', crowd: '年轻职场、本地多元及来京商旅', priceTier: '$$$', peakHours: '周五六晚', highlights: ['全国社交资源最集中区域之一', '精品健身/私域水疗与夜生活丰富'], tips: '具体门面更迭频繁，出发前通过可靠熟人或圈内实时信息二次核实。' },
      { id: 'cn-bj-bath', name: '全城高端综合汤泉/洗浴体验（大众向）', district: '朝阳/海淀/石景山', type: 'onsen', status: 'active_known', crowd: '大众及年轻客群', priceTier: '$$', peakHours: '周末全天', highlights: ['北方顶级汤泉综合体文化', '水果自助、汗蒸与过夜休息区极成熟'], tips: '作为正规汤泉休闲体验极其舒适，尊重公共秩序与隐私。' }
    ]
  },
  {
    id: 'cn-shanghai', cityZh: '上海', cityEn: 'Shanghai', region: 'china', subRegion: 'mainland',
    provCode: '310000', provZh: '上海', tier: 'core', lon: 121.47, lat: 31.23,
    hub: '静安 / 徐汇 / 黄浦 / 长宁 / 浦东', peakTip: '周五六晚及周末下午',
    safetyNote: '国际化程度全国最高，治安极佳，保持常规消费警惕。',
    cultureTip: '国内最时尚、业态最精致的城市之一，偏重私密高端 Spa、酒吧社交与大型汤泉。',
    venues: [
      { id: 'cn-sh-hub', name: '静安/黄浦/长宁私密水疗与社交圈', district: '静安/徐汇/长宁', type: 'spa', status: 'verify_before_go', crowd: '高线城市职场、艺术设计圈与国际游客', priceTier: '$$$', peakHours: '周末下午至晚间', highlights: ['氛围细腻包容', '周边咖啡馆与多元酒吧丰富'], tips: '多采用预约制或会员制，出发前核实当月营业状态与收费透明性。' }
    ]
  },
  {
    id: 'cn-guangzhou', cityZh: '广州', cityEn: 'Guangzhou', region: 'china', subRegion: 'mainland',
    provCode: '440000', provZh: '广州', tier: 'core', lon: 113.26, lat: 23.13,
    hub: '天河 / 越秀 / 海珠 / 白云', peakTip: '周五六晚及周末下午',
    safetyNote: '大湾区交通核心，治安良好；警惕低价拉客陷阱。',
    cultureTip: '岭南老牌多元中心，传统桑拿/沐足与现代休闲水疗共存，与港深联动紧密。',
    venues: [
      { id: 'cn-gz-hub', name: '天河/越秀/海珠商圈桑拿与水疗指引', district: '天河/越秀/海珠', type: 'bathhouse', status: 'verify_before_go', crowd: '珠三角本地及港澳访客', priceTier: '$$', peakHours: '17:00–23:00', highlights: ['广深港一小时圈客流活跃', '粤式宵夜配套极佳'], tips: '具体店名和地址变动较快，出行前务必核实并保护个人财物。' }
    ]
  },
  {
    id: 'cn-shenzhen', cityZh: '深圳', cityEn: 'Shenzhen', region: 'china', subRegion: 'mainland',
    provCode: '440000', provZh: '深圳', tier: 'core', lon: 114.06, lat: 22.54,
    hub: '福田 / 罗湖 / 南山', peakTip: '周五六晚及港客北上周末',
    safetyNote: '城市现代整洁，治安良好。',
    cultureTip: '紧邻香港，周末跨城客流旺盛，大型正规高端水疗（如汤崎/浅深类）极为普及。',
    venues: [
      { id: 'cn-sz-hub', name: '福田/罗湖口岸水疗与男仕会所圈', district: '福田/罗湖/南山', type: 'spa', status: 'verify_before_go', crowd: '科技青年、深港双城客群', priceTier: '$$$', peakHours: '周五至周日', highlights: ['口岸直达极方便', '大型正规水疗品质全国领先'], tips: '注意甄别正规消费与私域预约，行前核实实时营业状态。' }
    ]
  },
  {
    id: 'cn-chengdu', cityZh: '成都', cityEn: 'Chengdu', region: 'china', subRegion: 'mainland',
    provCode: '510000', provZh: '四川', tier: 'core', lon: 104.07, lat: 30.57,
    hub: '锦江（九眼桥/太古里/春熙路） / 武侯 / 成华', peakTip: '周五至周日晚间及小长假',
    safetyNote: '整体氛围极其松弛友好；切记注意夜间饮酒与个人财物安全。',
    cultureTip: '全国知名度最高的年轻多元文化与夜生活之都，熊系、潮流、健身与舒缓茶饮氛围并存。',
    venues: [
      { id: 'cn-cd-hub', name: '锦江/九眼桥/武侯核心社交与汤泉圈', district: '锦江/武侯/成华', type: 'hub', status: 'verify_before_go', crowd: '全国年轻游客、本地多元社群', priceTier: '$$', peakHours: '20:00 后至深夜', highlights: ['包容度国内第一梯队', '火锅/夜宵/酒吧/水疗一站式体验'], tips: '大陆场馆变动快，出行前通过可信社群核实当日营业情况。' }
    ]
  },
  {
    id: 'cn-chongqing', cityZh: '重庆', cityEn: 'Chongqing', region: 'china', subRegion: 'mainland',
    provCode: '500000', provZh: '重庆', tier: 'core', lon: 106.55, lat: 29.56,
    hub: '渝中（解放碑/较场口） / 江北（观音桥/九街） / 南岸', peakTip: '周五六晚及节假日',
    safetyNote: '8D 山城地形复杂，打车导航留意楼层出口，治安总体良好。',
    cultureTip: '热度仅次于成都的西南多元重镇，九街夜生活极其火爆。',
    venues: [
      { id: 'cn-cq-hub', name: '观音桥九街 / 解放碑社交与汤泉圈', district: '江北/渝中', type: 'hub', status: 'verify_before_go', crowd: '年轻潮流、西南本地与游客', priceTier: '$$', peakHours: '21:00 后', highlights: ['不夜城氛围浓厚', '山城夜景与江边酒馆极具特色'], tips: '多通过本地社群确认低调门店或私域 Spa 是否仍在营业。' }
    ]
  },
  {
    id: 'cn-hangzhou', cityZh: '杭州', cityEn: 'Hangzhou', region: 'china', subRegion: 'mainland',
    provCode: '330000', provZh: '浙江', tier: 'core', lon: 120.15, lat: 30.27,
    hub: '上城（西湖/湖滨） / 拱墅 / 滨江', peakTip: '周五六晚',
    safetyNote: '城市治理极佳，安全系数极高。',
    cultureTip: '江南精致氛围，以私域水疗与精品汤泉休闲为主。',
    venues: [
      { id: 'cn-hz-hub', name: '上城/拱墅/滨江商圈指引', district: '上城/拱墅/滨江', type: 'spa', status: 'verify_before_go', crowd: '互联网职场与江浙沪游客', priceTier: '$$$', peakHours: '周末下午至晚间', highlights: ['精致干净、邻近西湖与运河'], tips: '出发前二次核实营业点与收费标准。' }
    ]
  },
  {
    id: 'cn-nanjing', cityZh: '南京', cityEn: 'Nanjing', region: 'china', subRegion: 'mainland',
    provCode: '320000', provZh: '江苏', tier: 'major', lon: 118.80, lat: 32.06,
    hub: '鼓楼 / 新街口 / 秦淮 / 玄武', peakTip: '周五六晚',
    safetyNote: '治安极佳，大学城密集。',
    cultureTip: '华东人文与青年社交节点，汤山温泉亦颇具口碑。',
    venues: [
      { id: 'cn-nj-hub', name: '新街口/鼓楼核心指引', district: '鼓楼/秦淮', type: 'hub', status: 'verify_before_go', crowd: '高校青年与本地职场', priceTier: '$$', peakHours: '晚间', highlights: ['可兼顾汤山天然温泉旅行'], tips: '行前核实具体场所实时状态。' }
    ]
  },
  {
    id: 'cn-suzhou', cityZh: '苏州', cityEn: 'Suzhou', region: 'china', subRegion: 'mainland',
    provCode: '320000', provZh: '江苏', tier: 'major', lon: 120.58, lat: 31.30,
    hub: '工业园区 / 姑苏区', peakTip: '周末',
    safetyNote: '治安极佳，环境整洁。',
    cultureTip: '紧邻上海，高端汤泉发展成熟。',
    venues: [
      { id: 'cn-szu-hub', name: '园区/姑苏水疗与上海联动', district: '工业园区/姑苏', type: 'onsen', status: 'verify_before_go', crowd: '本地与沪苏通勤客', priceTier: '$$', peakHours: '周末', highlights: ['邻近高铁上海站 30 分钟'], tips: '以正规大型水疗与社群信息核实为主。' }
    ]
  },
  {
    id: 'cn-wuhan', cityZh: '武汉', cityEn: 'Wuhan', region: 'china', subRegion: 'mainland',
    provCode: '420000', provZh: '湖北', tier: 'major', lon: 114.31, lat: 30.59,
    hub: '江汉 / 江岸（汉口） / 武昌 / 洪山', peakTip: '周五六晚',
    safetyNote: '三镇跨江距离大，注意交通耗时。',
    cultureTip: '华中高校密度全国前列，年轻社群极其活跃。',
    venues: [
      { id: 'cn-wh-hub', name: '汉口江汉/武昌商圈指引', district: '江汉/武昌', type: 'hub', status: 'verify_before_go', crowd: '华中青年与高校群体', priceTier: '$', peakHours: '周末晚间', highlights: ['夜宵与过早文化无敌'], tips: '行前务必核实场地变更与安全口碑。' }
    ]
  },
  {
    id: 'cn-changsha', cityZh: '长沙', cityEn: 'Changsha', region: 'china', subRegion: 'mainland',
    provCode: '430000', provZh: '湖南', tier: 'major', lon: 112.94, lat: 28.23,
    hub: '五一广场 / 解放西 / 芙蓉 / 岳麓', peakTip: '周五六凌晨及节假日',
    safetyNote: '人流密集，常规留意随身物品。',
    cultureTip: '全国闻名的娱乐不夜城与足疗水疗之都（金色印象等大众高端足疗体验极佳）。',
    venues: [
      { id: 'cn-cs-hub', name: '五一广场 / 解放西夜生活与水疗圈', district: '天心/芙蓉/开福', type: 'hub', status: 'verify_before_go', crowd: '全国年轻游客与本地人', priceTier: '$$', peakHours: '21:00–03:00', highlights: ['正规足浴影院/水疗全国标杆', '夜经济活力顶尖'], tips: '私域门店以行前二次核实为准。' }
    ]
  },
  {
    id: 'cn-xian', cityZh: '西安', cityEn: 'Xi\'an', region: 'china', subRegion: 'mainland',
    provCode: '610000', provZh: '陕西', tier: 'major', lon: 108.94, lat: 34.34,
    hub: '碑林 / 莲湖 / 雁塔（小寨/大雁塔）', peakTip: '周五六晚',
    safetyNote: '核心旅游区安全便捷。',
    cultureTip: '西北最大多元社交重镇，古都氛围厚重。',
    venues: [
      { id: 'cn-xa-hub', name: '碑林/雁塔核心商圈指引', district: '碑林/雁塔', type: 'hub', status: 'verify_before_go', crowd: '西北本地青年与游客', priceTier: '$', peakHours: '周末晚间', highlights: ['西北门户社交中心'], tips: '出发前二次核实营业点。' }
    ]
  },
  {
    id: 'cn-zhengzhou', cityZh: '郑州', cityEn: 'Zhengzhou', region: 'china', subRegion: 'mainland',
    provCode: '410000', provZh: '河南', tier: 'major', lon: 113.62, lat: 34.75,
    hub: '金水 / 二七', peakTip: '周末',
    safetyNote: '交通枢纽中心，常规出行注意安全。',
    cultureTip: '中原人口腹地重要社交节点，大型平价洗浴文化普及。',
    venues: [
      { id: 'cn-zz-hub', name: '金水/二七洗浴与商圈指引', district: '金水/二七', type: 'hub', status: 'verify_before_go', crowd: '中原本地客群', priceTier: '$', peakHours: '周末下午及晚间', highlights: ['交通枢纽辐射广'], tips: '行前核实具体营业信息。' }
    ]
  },
  {
    id: 'cn-tianjin', cityZh: '天津', cityEn: 'Tianjin', region: 'china', subRegion: 'mainland',
    provCode: '120000', provZh: '天津', tier: 'major', lon: 117.20, lat: 39.08,
    hub: '和平 / 南开 / 河西', peakTip: '周末',
    safetyNote: '治安良好，紧邻北京。',
    cultureTip: '北方传统澡堂与大型汤泉文化非常地道。',
    venues: [
      { id: 'cn-tj-hub', name: '和平/南开汤泉与社交圈', district: '和平/南开', type: 'onsen', status: 'verify_before_go', crowd: '津京双城客群', priceTier: '$', peakHours: '周末全天', highlights: ['高铁北京 30 分钟可达', '正规澡堂/搓澡体验正宗'], tips: '涉及特定圈内场馆务必行前核实。' }
    ]
  },
  {
    id: 'cn-shenyang', cityZh: '沈阳', cityEn: 'Shenyang', region: 'china', subRegion: 'mainland',
    provCode: '210000', provZh: '辽宁', tier: 'major', lon: 123.43, lat: 41.80,
    hub: '和平 / 沈河 / 铁西', peakTip: '周末及冬季',
    safetyNote: '治安良好，冬季注意保暖防滑。',
    cultureTip: '公认的中国洗浴文化“宇宙中心”（大众正规水疗规模与性价比世界级）。',
    venues: [
      { id: 'cn-sy-bath', name: '沈阳顶级大众洗浴汤泉体验（全城）', district: '和平/沈河/浑南', type: 'onsen', status: 'classic', crowd: '全年龄游客与本地居民', priceTier: '$', peakHours: '周末及冬季全天', highlights: ['洗浴综合体规格与搓澡工艺全国天花板', '过夜自助体验极致'], tips: '沈阳特色为大众高端汤泉文化；特定私域场馆需单独行前核实。' }
    ]
  },
  {
    id: 'cn-dalian', cityZh: '大连', cityEn: 'Dalian', region: 'china', subRegion: 'mainland',
    provCode: '210000', provZh: '辽宁', tier: 'secondary', lon: 121.61, lat: 38.91,
    hub: '中山 / 西岗 / 沙河口', peakTip: '夏季及周末',
    safetyNote: '海滨城市环境整洁安全。',
    cultureTip: '东北最具海洋与日式建筑风情的城市。',
    venues: [
      { id: 'cn-dl-hub', name: '中山/西岗海滨商圈指引', district: '中山/西岗', type: 'hub', status: 'verify_before_go', crowd: '东北及海滨游客', priceTier: '$', peakHours: '周末', highlights: ['夏季气候凉爽宜人'], tips: '行前确认当前营业状态。' }
    ]
  },
  {
    id: 'cn-harbin', cityZh: '哈尔滨', cityEn: 'Harbin', region: 'china', subRegion: 'mainland',
    provCode: '230000', provZh: '黑龙江', tier: 'secondary', lon: 126.53, lat: 45.80,
    hub: '南岗 / 道里', peakTip: '冬季冰雪季与周末',
    safetyNote: '极寒冬季务必注意防滑防冻。',
    cultureTip: '东北传统洗浴文化发达。',
    venues: [
      { id: 'cn-hrb-hub', name: '南岗/道里冬季暖浴与社交指引', district: '南岗/道里', type: 'onsen', status: 'verify_before_go', crowd: '本地及冰雪季游客', priceTier: '$', peakHours: '冬季全天', highlights: ['逛完冰雪大世界后泡汤搓澡极治愈'], tips: '私域信息需出发前二次核实。' }
    ]
  },
  {
    id: 'cn-qingdao', cityZh: '青岛', cityEn: 'Qingdao', region: 'china', subRegion: 'mainland',
    provCode: '370000', provZh: '山东', tier: 'secondary', lon: 120.38, lat: 36.07,
    hub: '市南 / 市北 / 崂山', peakTip: '夏季啤酒节及周末',
    safetyNote: '滨海城市干净友好。',
    cultureTip: '山东半岛重要滨海休闲节点。',
    venues: [
      { id: 'cn-qd-hub', name: '市南/市北滨海商圈指引', district: '市南/市北', type: 'hub', status: 'verify_before_go', crowd: '本地及夏季游客', priceTier: '$$', peakHours: '周末', highlights: ['海滨风光与精酿啤酒配套佳'], tips: '行前核实实时营业状态。' }
    ]
  },
  {
    id: 'cn-jinan', cityZh: '济南', cityEn: 'Jinan', region: 'china', subRegion: 'mainland',
    provCode: '370000', provZh: '山东', tier: 'secondary', lon: 117.12, lat: 36.65,
    hub: '历下 / 市中', peakTip: '周末',
    safetyNote: '治安良好。',
    cultureTip: '泉城内敛稳重，以本地社群与常规汤泉为主。',
    venues: [
      { id: 'cn-jn-hub', name: '历下/市中商圈指引', district: '历下/市中', type: 'hub', status: 'verify_before_go', crowd: '本地客群', priceTier: '$', peakHours: '周末', highlights: ['泉城人文底蕴'], tips: '行前核实最新营业点。' }
    ]
  },
  {
    id: 'cn-xiamen', cityZh: '厦门', cityEn: 'Xiamen', region: 'china', subRegion: 'mainland',
    provCode: '350000', provZh: '福建', tier: 'secondary', lon: 118.09, lat: 24.48,
    hub: '思明 / 湖里', peakTip: '周五六晚及秋冬避寒季',
    safetyNote: '岛内文艺整洁，治安极佳。',
    cultureTip: '东南沿海最松弛文艺的海岛城市之一。',
    venues: [
      { id: 'cn-xm-hub', name: '思明核心海岛社交圈指引', district: '思明区', type: 'hub', status: 'verify_before_go', crowd: '年轻文艺游客与本地人', priceTier: '$$', peakHours: '周末晚间', highlights: ['冬季气候宜人', '隔海相望金门与台湾文化圈'], tips: '行前核实营业信息。' }
    ]
  },
  {
    id: 'cn-fuzhou', cityZh: '福州', cityEn: 'Fuzhou', region: 'china', subRegion: 'mainland',
    provCode: '350000', provZh: '福建', tier: 'secondary', lon: 119.30, lat: 26.08,
    hub: '鼓楼 / 台江', peakTip: '周末',
    safetyNote: '治安良好。',
    cultureTip: '中国著名“温泉之都”，天然地热公共汤池历史悠久。',
    venues: [
      { id: 'cn-fz-hub', name: '鼓楼/台江天然地热汤池文化', district: '鼓楼/台江', type: 'onsen', status: 'verify_before_go', crowd: '福建本地及熟龄客', priceTier: '$', peakHours: '傍晚及周末', highlights: ['市内即可泡到天然地热温泉'], tips: '老式公共澡堂注重礼仪，私域场馆需单独核实。' }
    ]
  },
  {
    id: 'cn-kunming', cityZh: '昆明', cityEn: 'Kunming', region: 'china', subRegion: 'mainland',
    provCode: '530000', provZh: '云南', tier: 'secondary', lon: 102.83, lat: 24.88,
    hub: '五华 / 盘龙 / 官渡', peakTip: '四季皆宜及避暑/避寒季',
    safetyNote: '气候舒爽，治安良好。',
    cultureTip: '云南旅居与西南旅行中转核心，轻松包容。',
    venues: [
      { id: 'cn-km-hub', name: '五华/盘龙春城商圈指引', district: '五华/盘龙', type: 'hub', status: 'verify_before_go', crowd: '旅居客与本地青年', priceTier: '$', peakHours: '周末', highlights: ['高原天然温泉与美食极佳'], tips: '出发前二次核实。' }
    ]
  },
  {
    id: 'cn-guiyang', cityZh: '贵阳', cityEn: 'Guiyang', region: 'china', subRegion: 'mainland',
    provCode: '520000', provZh: '贵州', tier: 'secondary', lon: 106.63, lat: 26.65,
    hub: '南明 / 云岩', peakTip: '夏季避暑季及周末',
    safetyNote: '夏季爽朗，常规安全。',
    cultureTip: '夜宵与酒吧活力近年上升明显。',
    venues: [
      { id: 'cn-gy-hub', name: '南明/云岩商圈指引', district: '南明/云岩', type: 'hub', status: 'verify_before_go', crowd: '年轻本地人及避暑客', priceTier: '$', peakHours: '周末晚间', highlights: ['夏季避暑首选之一'], tips: '出发前核实。' }
    ]
  },
  {
    id: 'cn-nanning', cityZh: '南宁', cityEn: 'Nanning', region: 'china', subRegion: 'mainland',
    provCode: '450000', provZh: '广西', tier: 'secondary', lon: 108.37, lat: 22.82,
    hub: '青秀 / 兴宁', peakTip: '周末及冬季',
    safetyNote: '城市绿意盎然，夜宵街热闹。',
    cultureTip: '辐射广西与东盟往来客群。',
    venues: [
      { id: 'cn-nn-hub', name: '青秀核心商圈指引', district: '青秀/兴宁', type: 'hub', status: 'verify_before_go', crowd: '本地青年与游客', priceTier: '$', peakHours: '晚间', highlights: ['冬季温暖宜人'], tips: '出发前核实营业点。' }
    ]
  },
  {
    id: 'cn-hefei', cityZh: '合肥', cityEn: 'Hefei', region: 'china', subRegion: 'mainland',
    provCode: '340000', provZh: '安徽', tier: 'secondary', lon: 117.23, lat: 31.82,
    hub: '庐阳 / 蜀山 / 包河', peakTip: '周末',
    safetyNote: '安全整洁。',
    cultureTip: '科教新城，年轻群体占比高。',
    venues: [
      { id: 'cn-hf-hub', name: '庐阳/蜀山商圈指引', district: '庐阳/蜀山', type: 'hub', status: 'verify_before_go', crowd: '高校与科技职场', priceTier: '$', peakHours: '周末', highlights: ['长三角西翼门户'], tips: '出发前核实。' }
    ]
  },
  {
    id: 'cn-nanchang', cityZh: '南昌', cityEn: 'Nanchang', region: 'china', subRegion: 'mainland',
    provCode: '360000', provZh: '江西', tier: 'secondary', lon: 115.86, lat: 28.68,
    hub: '东湖 / 西湖 / 红谷滩', peakTip: '周末',
    safetyNote: '治安良好。',
    cultureTip: '江西省会核心节点。',
    venues: [
      { id: 'cn-nc-hub', name: '红谷滩/西湖商圈指引', district: '红谷滩/西湖', type: 'hub', status: 'verify_before_go', crowd: '本地青年', priceTier: '$', peakHours: '周末', highlights: ['江景夜景出色'], tips: '出发前核实。' }
    ]
  },
  {
    id: 'cn-ningbo', cityZh: '宁波', cityEn: 'Ningbo', region: 'china', subRegion: 'mainland',
    provCode: '330000', provZh: '浙江', tier: 'secondary', lon: 121.55, lat: 29.87,
    hub: '海曙 / 鄞州', peakTip: '周末',
    safetyNote: '安全富裕，水疗整洁。',
    cultureTip: '浙东商业港城，常与杭州/上海联动。',
    venues: [
      { id: 'cn-nb-hub', name: '海曙/鄞州水疗指引', district: '海曙/鄞州', type: 'hub', status: 'verify_before_go', crowd: '浙东职场', priceTier: '$$', peakHours: '周末', highlights: ['高品质常规汤泉选择多'], tips: '出发前核实。' }
    ]
  },
  {
    id: 'cn-wuxi', cityZh: '无锡', cityEn: 'Wuxi', region: 'china', subRegion: 'mainland',
    provCode: '320000', provZh: '江苏', tier: 'secondary', lon: 120.31, lat: 31.49,
    hub: '梁溪 / 滨湖', peakTip: '周末',
    safetyNote: '治安良好。',
    cultureTip: '苏南宜居城市。',
    venues: [
      { id: 'cn-wx-hub', name: '梁溪/滨湖商圈指引', district: '梁溪/滨湖', type: 'hub', status: 'verify_before_go', crowd: '本地及苏南客群', priceTier: '$$', peakHours: '周末', highlights: ['靠近太湖与苏州'], tips: '出发前核实。' }
    ]
  },
  {
    id: 'cn-haikou', cityZh: '海口', cityEn: 'Haikou', region: 'china', subRegion: 'mainland',
    provCode: '460000', provZh: '海南', tier: 'secondary', lon: 110.20, lat: 20.04,
    hub: '龙华 / 美兰', peakTip: '冬季避寒季',
    safetyNote: '海岛松弛友好。',
    cultureTip: '海南自贸港核心，冬季候鸟客流大。',
    venues: [
      { id: 'cn-hak-hub', name: '龙华/美兰海岛指引', district: '龙华/美兰', type: 'hub', status: 'verify_before_go', crowd: '本地与冬季避寒游客', priceTier: '$', peakHours: '冬季晚间', highlights: ['冬季温暖'], tips: '出发前核实。' }
    ]
  },
  {
    id: 'cn-sanya', cityZh: '三亚', cityEn: 'Sanya', region: 'china', subRegion: 'mainland',
    provCode: '460000', provZh: '海南', tier: 'secondary', lon: 109.51, lat: 18.25,
    hub: '大东海 / 吉阳 / 三亚湾', peakTip: '11–3月冬季巅峰',
    safetyNote: '度假氛围浓，注意海滩防晒与消费透明。',
    cultureTip: '以度假酒店泳池、海滩社交与高端 Spa 为核心，非传统城市桑拿。',
    venues: [
      { id: 'cn-syx-hub', name: '大东海/三亚湾海滨避寒圈', district: '大东海/吉阳', type: 'spa', status: 'verify_before_go', crowd: '全国避寒度假客', priceTier: '$$$', peakHours: '冬季全天', highlights: ['国内冬季热带海滩核心'], tips: '旺季酒店溢价明显，提前预订。' }
    ]
  },
  {
    id: 'cn-urumqi', cityZh: '乌鲁木齐', cityEn: 'Ürümqi', region: 'china', subRegion: 'mainland',
    provCode: '650000', provZh: '新疆', tier: 'secondary', lon: 87.62, lat: 43.83,
    hub: '天山 / 沙依巴克', peakTip: '夏季旅游季',
    safetyNote: '公共场合保持尊重与低调，注意作息时差（日落极晚）。',
    cultureTip: '西北广袤旅行的集散地。',
    venues: [
      { id: 'cn-urc-hub', name: '天山/沙依巴克常规汤泉与指引', district: '天山/沙依巴克', type: 'hub', status: 'verify_before_go', crowd: '西北本地与游客', priceTier: '$', peakHours: '20:00 后（当地时差）', highlights: ['新疆北南疆旅行枢纽'], tips: '严格尊重当地民俗并提前核实。' }
    ]
  },
  {
    id: 'cn-shijiazhuang', cityZh: '石家庄', cityEn: 'Shijiazhuang', region: 'china', subRegion: 'mainland',
    provCode: '130000', provZh: '河北', tier: 'secondary', lon: 114.51, lat: 38.04,
    hub: '长安 / 裕华', peakTip: '周末',
    safetyNote: '治安良好。',
    cultureTip: '华北平价洗浴文化发达，紧邻京津。',
    venues: [
      { id: 'cn-sjz-hub', name: '长安/裕华常规洗浴指引', district: '长安/裕华', type: 'hub', status: 'verify_before_go', crowd: '本地客群', priceTier: '$', peakHours: '周末', highlights: ['高性价比大众汤泉'], tips: '出发前核实。' }
    ]
  },
  {
    id: 'cn-taiyuan', cityZh: '太原', cityEn: 'Taiyuan', region: 'china', subRegion: 'mainland',
    provCode: '140000', provZh: '山西', tier: 'secondary', lon: 112.55, lat: 37.87,
    hub: '小店 / 迎泽', peakTip: '周末',
    safetyNote: '治安良好。',
    cultureTip: '晋商古建旅游集散城市。',
    venues: [
      { id: 'cn-tyn-hub', name: '小店/迎泽指引', district: '小店/迎泽', type: 'hub', status: 'verify_before_go', crowd: '本地客群', priceTier: '$', peakHours: '周末', highlights: ['邻近平遥/五台山线路'], tips: '出发前核实。' }
    ]
  },
  {
    id: 'cn-changchun', cityZh: '长春', cityEn: 'Changchun', region: 'china', subRegion: 'mainland',
    provCode: '220000', provZh: '吉林', tier: 'secondary', lon: 125.32, lat: 43.82,
    hub: '朝阳 / 南关', peakTip: '冬季及周末',
    safetyNote: '冬季严寒注意防滑。',
    cultureTip: '东北大型洗浴文化成熟。',
    venues: [
      { id: 'cn-cgq-hub', name: '朝阳/南关汤泉指引', district: '朝阳/南关', type: 'onsen', status: 'verify_before_go', crowd: '本地与吉林粉雪客', priceTier: '$', peakHours: '冬季全天', highlights: ['与北大湖/松花湖滑雪联动'], tips: '出发前核实。' }
    ]
  },
  {
    id: 'cn-lanzhou', cityZh: '兰州', cityEn: 'Lanzhou', region: 'china', subRegion: 'mainland',
    provCode: '620000', provZh: '甘肃', tier: 'secondary', lon: 103.83, lat: 36.06,
    hub: '城关 / 七里河', peakTip: '夏秋季旅游窗口',
    safetyNote: '常规城市安全，尊重多元民族习俗。',
    cultureTip: '甘青大环线重要门户。',
    venues: [
      { id: 'cn-lhw-hub', name: '城关商圈与常规休闲指引', district: '城关区', type: 'hub', status: 'verify_before_go', crowd: '本地与西北游客', priceTier: '$', peakHours: '傍晚', highlights: ['黄河之滨及西北美食'], tips: '出发前核实。' }
    ]
  },
  {
    id: 'cn-zhuhai', cityZh: '珠海', cityEn: 'Zhuhai', region: 'china', subRegion: 'mainland',
    provCode: '440000', provZh: '广东', tier: 'secondary', lon: 113.58, lat: 22.27,
    hub: '香洲 / 拱北', peakTip: '周末及澳门口岸客流',
    safetyNote: '海滨宜居城市，安全度极高。',
    cultureTip: '紧邻澳门，周末水疗与餐饮性价比高。',
    venues: [
      { id: 'cn-zuh-hub', name: '拱北/香洲澳珠联动指引', district: '香洲/拱北', type: 'spa', status: 'verify_before_go', crowd: '珠澳双城客群', priceTier: '$$', peakHours: '周末', highlights: ['口岸直连澳门，性价比高于澳门'], tips: '出发前核实实时营业情况。' }
    ]
  },
  {
    id: 'cn-foshan', cityZh: '佛山', cityEn: 'Foshan', region: 'china', subRegion: 'mainland',
    provCode: '440000', provZh: '广东', tier: 'secondary', lon: 113.12, lat: 23.02,
    hub: '禅城 / 南海 / 顺德', peakTip: '周末',
    safetyNote: '广佛地铁直连，安全度高。',
    cultureTip: '与广州无缝融合，顺德美食与水疗并重。',
    venues: [
      { id: 'cn-fuo-hub', name: '禅城/南海/顺德广佛联动圈', district: '禅城/南海/顺德', type: 'hub', status: 'verify_before_go', crowd: '广佛本地客群', priceTier: '$', peakHours: '周末', highlights: ['顺德美食之行顺访方便'], tips: '出发前核实。' }
    ]
  },
  {
    id: 'cn-dongguan', cityZh: '东莞', cityEn: 'Dongguan', region: 'china', subRegion: 'mainland',
    provCode: '440000', provZh: '广东', tier: 'secondary', lon: 113.75, lat: 23.02,
    hub: '南城 / 东城 / 莞城', peakTip: '周末',
    safetyNote: '规范正规消费，切勿轻信不明拉客信息。',
    cultureTip: '广深之间核心节点。',
    venues: [
      { id: 'cn-dgm-hub', name: '南城/东城广深走廊指引', district: '南城/东城', type: 'hub', status: 'verify_before_go', crowd: '珠三角本地客群', priceTier: '$', peakHours: '周末', highlights: ['紧邻广州深圳'], tips: '务必核实正规经营状态。' }
    ]
  }
];

// ========================= 仅管理员可见：全球同志友好 Top 12 & 2027 骄傲月日历 =========================
export const LGBTQ_FRIENDLY_TOP12 = [
  { rank: 1, code: 'CA', zh: '加拿大', score: 96, legal: '同性婚姻合法 (2005) · 全面反歧视法', safety: '极高', hub: '多伦多 Church-Wellesley / 蒙特利尔 Village', note: '全球平权立法最完善，多元包容氛围深入日常' },
  { rank: 2, code: 'ES', zh: '西班牙', score: 95, legal: '同性婚姻合法 (2005) · 欧盟友好标杆', safety: '极高', hub: '马德里 Chueca / 巴塞罗那 Sitges / 大加那利岛', note: '欧洲最具活力的酷儿海滩与艺术社交圣地' },
  { rank: 3, code: 'PT', zh: '葡萄牙', score: 94, legal: '同性婚姻合法 (2010) · 宪法反歧视', safety: '极高', hub: '里斯本 Príncipe Real / 波尔图', note: '温和松弛的南欧氛围，安全感与性价比兼得' },
  { rank: 4, code: 'DE', zh: '德国', score: 93, legal: '同性婚姻合法 (2017) · 性别自决法', safety: '极高', hub: '柏林 Schöneberg / 科隆', note: '柏林拥有百年酷儿历史与世界级先锋夜文化' },
  { rank: 5, code: 'NL', zh: '荷兰', score: 93, legal: '全球首个同性婚姻合法国 (2001)', safety: '极高', hub: '阿姆斯特丹 Reguliersdwarsstraat', note: '全球平权先驱，8月运河大游行独一无二' },
  { rank: 6, code: 'IS', zh: '冰岛', score: 94, legal: '同性婚姻合法 (2010) · 极高社会接纳', safety: '极高', hub: '雷克雅未克彩虹街 Skólavörðustígur', note: '城市主干道永久涂刷彩虹路面，全球最安全国度之一' },
  { rank: 7, code: 'AU', zh: '澳大利亚', score: 92, legal: '同性婚姻合法 (2017) · 全面平权保护', safety: '极高', hub: '悉尼 Oxford Street / 墨尔本 Fitzroy', note: '南半球最具影响力的悉尼 Mardi Gras 嘉年华' },
  { rank: 8, code: 'NZ', zh: '新西兰', score: 92, legal: '同性婚姻合法 (2013) · 亚太先驱', safety: '极高', hub: '奥克兰 K Road / 皇后镇冬季骄傲周', note: '自然户外与友善社区结合，皇后镇冬季 Pride 特色十足' },
  { rank: 9, code: 'TW', zh: '中国台湾', score: 91, legal: '亚洲首个婚姻平权地区 (2019)', safety: '极高', hub: '台北西门红楼 · 东区 · 凯达格兰大道', note: '每年10月举办亚洲规模最大同志大游行，中文无障碍' },
  { rank: 10, code: 'TH', zh: '泰国', score: 89, legal: '东南亚首个婚姻平权国 (2025正式生效)', safety: '高', hub: '曼谷 Silom 是隆路 / 普吉芭东 / 芭提雅', note: '免签直飞+极高包容度，亚洲多元友好旅行性价比之王' },
  { rank: 11, code: 'SE', zh: '瑞典', score: 93, legal: '同性婚姻合法 (2009) · 北欧典范', safety: '极高', hub: '斯德哥尔摩 Södermalm', note: '北欧设计与平权文化典范，夏季斯德哥尔摩骄傲周极美' },
  { rank: 12, code: 'JP', zh: '日本', score: 82, legal: '多地推行同性伴侣制度 · 治安极佳', safety: '极高', hub: '东京新宿二丁目 / 大阪堂山町', note: '新宿二丁目汇聚数百家主题小酒馆，安全有序礼貌克制' }
];

export const PRIDE_CALENDAR_CLASSIC = [
  { month: '2–3月', city: '悉尼', event: 'Sydney Gay & Lesbian Mardi Gras', scale: '约 30 万人', highlight: '南半球盛夏夜间花车大游行，视觉华丽度全球前三' },
  { month: '6月初', city: '曼谷', event: 'Bangkok Pride Festival', scale: '约 20 万人', highlight: '拉玛一世路巨幅彩虹旗巡游，东南亚最热烈的平权庆典' },
  { month: '6月中', city: '旧金山', event: 'San Francisco Pride', scale: '超 100 万人', highlight: '彩虹旗诞生地与卡斯特罗街区，历史底蕴最深厚' },
  { month: '6月底', city: '纽约', event: 'NYC Pride March (石墙纪念)', scale: '超 200 万人', highlight: '现代骄傲月发源地，第五大道至石墙酒吧盛大巡游' },
  { month: '6月底', city: '马德里', event: 'MADO Madrid Orgullo', scale: '超 150 万人', highlight: '欧洲规模最大骄傲周，高跟鞋赛跑与全城露天音乐会' },
  { month: '6月底', city: '伦敦', event: 'Pride in London', scale: '约 150 万人', highlight: '海德公园至特拉法加广场，Soho 区全天街头嘉年华' },
  { month: '7月底', city: '柏林', event: 'Berlin CSD (Christopher Street Day)', scale: '约 50 万人', highlight: '电音花车穿过勃兰登堡门与胜利纪念柱，极具先锋感' },
  { month: '8月初', city: '阿姆斯特丹', event: 'Amsterdam Canal Parade (运河游行)', scale: '约 50 万人', highlight: '全球唯一水上船队大游行，80 艘主题游船穿行百年运河' },
  { month: '10月底', city: '台北', event: '台湾同志大游行 (Taiwan Pride)', scale: '约 18 万人', highlight: '亚洲最大规模平权游行，秋高气爽、美食夜市一站体验' }
];

export const PRIDE_2027_PACK = {
  title: '2027全球骄傲游行日历，收藏这一套！',
  subtitle: '6 张 3:4 微信贴图标准版（1080×1440 · Plan B V4.1 官方徽标 + 尾页二维码）',
  hashtags: '#2027旅行计划 #骄傲月 #Pride2027 #全球旅行日历 #悉尼MardiGras #阿姆斯特丹运河游行 #台北同志游行 #DAVYLAB',
  posters: [
    { slug: 'P1_PRIDE',    page: 1, title: '封面 · PRIDE 2027',              caption: '2027 全球骄傲游行日历 · WORLD CALENDAR' },
    { slug: 'P2_SYDNEY',   page: 2, title: 'Q1 · 悉尼 SYDNEY',               caption: '3.6 悉尼：南半球最燃夜游（已确认）' },
    { slug: 'P3_JUNE',     page: 3, title: 'Q2 · 5-6月 PRIDE MONTH',         caption: '圣保罗 · 东京 · 都灵 · 旧金山 · 纽约' },
    { slug: 'P4_CANAL',    page: 4, title: 'Q3 · 7-8月 EUROPEAN SUMMER',     caption: '伦敦 · 马德里 · 柏林 · 阿姆斯特丹运河游行' },
    { slug: 'P5_AUTUMN',   page: 5, title: 'Q4 · 10-11月 AUTUMN FINALE',     caption: '台北 10.30 · 布宜诺斯艾利斯 11.06' },
    { slug: 'P6_CALENDAR', page: 6, title: '尾页 · 全年日历清单 + 官方二维码', caption: '收藏 · 转发 · 关注 DAVYLAB（SAVE FOR 2027）' }
  ],
  schedule: [
    { quarter: 'Q1', city: '悉尼 Sydney',             date: '2027-03-06',    status: 'confirmed', note: 'Sydney Gay & Lesbian Mardi Gras' },
    { quarter: 'Q2', city: '圣保罗 São Paulo',        date: '2027-05-30',    status: 'estimated', note: '按圣体节周末惯例预计' },
    { quarter: 'Q2', city: '东京 Tokyo',              date: '2027-06-06',    status: 'confirmed', note: 'Tokyo Pride / Rainbow Pride' },
    { quarter: 'Q2', city: '都灵 Torino',             date: '2027-06-26',    status: 'confirmed', note: 'Torino Pride' },
    { quarter: 'Q2', city: '旧金山 San Francisco',    date: '2027-06-26~27', status: 'confirmed', note: 'San Francisco Pride' },
    { quarter: 'Q2', city: '纽约 New York',           date: '2027-06-27',    status: 'estimated', note: '按六月最后周日惯例预计' },
    { quarter: 'Q3', city: '伦敦 London',             date: '2027-07-03',    status: 'confirmed', note: 'Pride in London' },
    { quarter: 'Q3', city: '马德里 Madrid',           date: '2027-07-03',    status: 'estimated', note: '按七月初周六惯例预计' },
    { quarter: 'Q3', city: '柏林 Berlin',             date: '2027-07-24',    status: 'estimated', note: '按七月下旬周六 CSD 惯例预计' },
    { quarter: 'Q3', city: '阿姆斯特丹 Amsterdam',    date: '2027-08-07',    status: 'estimated', note: '按八月首个周六运河游行预计' },
    { quarter: 'Q4', city: '台北 Taipei',             date: '2027-10-30',    status: 'estimated', note: '按十月最后周六惯例预计' },
    { quarter: 'Q4', city: '布宜诺斯艾利斯 Buenos Aires', date: '2027-11-06', status: 'estimated', note: '按十一月初周六惯例预计' }
  ]
};

