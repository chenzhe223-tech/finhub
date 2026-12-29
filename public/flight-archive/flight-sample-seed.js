/* ==========================================================================
   FinHub Flight Archive — Anonymous Demo Seed (schema: davylab-flight-archive/1.0)
   - Contains strictly 6 anonymous demonstration flights covering Asia, Europe,
     Oceania, North America, and Mainland China (zero personal data in repo).
   - Used on first visit before a user imports their own local archive.
   ========================================================================== */
(function (root) {
  'use strict';

  const SCHEMA_VERSION = 'davylab-flight-archive/1.0';

  const FLIGHT_SAMPLE_SEED = {
    schema: SCHEMA_VERSION,
    exportedAt: '2026-12-01T10:00:00+08:00',
    source: 'DAVYLAB 演示示例数据',
    isDemo: true,
    flights: [
      {
        id: 'demo_2026-09-12_MU551_001',
        status: 'completed',
        incomplete: false,
        date: '2026-09-12',
        year: 2026,
        month: 9,
        airline: '东方航空',
        flightNo: 'MU551',
        depTime: '12:35',
        arrTime: '18:45',
        departure: {
          name: '上海浦东',
          iata: 'PVG',
          city: '上海',
          region: '中国内地',
          country: '中国',
          continent: '亚洲',
          lat: 31.1434,
          lon: 121.8052,
          retired: false
        },
        arrival: {
          name: '伦敦希思罗',
          iata: 'LHR',
          city: '伦敦',
          region: '英国',
          country: '英国',
          continent: '欧洲',
          lat: 51.4700,
          lon: -0.4543,
          retired: false
        },
        distanceKm: 9247,
        scope: 'international_hmt',
        ticketNo: null,
        ticketStatus: '已使用'
      },
      {
        id: 'demo_2026-09-16_IB3167_002',
        status: 'completed',
        incomplete: false,
        date: '2026-09-16',
        year: 2026,
        month: 9,
        airline: '伊比利亚航空',
        flightNo: 'IB3167',
        depTime: '15:20',
        arrTime: '18:50',
        departure: {
          name: '伦敦希思罗',
          iata: 'LHR',
          city: '伦敦',
          region: '英国',
          country: '英国',
          continent: '欧洲',
          lat: 51.4700,
          lon: -0.4543,
          retired: false
        },
        arrival: {
          name: '马德里巴拉哈斯',
          iata: 'MAD',
          city: '马德里',
          region: '西班牙',
          country: '西班牙',
          continent: '欧洲',
          lat: 40.4719,
          lon: -3.5626,
          retired: false
        },
        distanceKm: 1246,
        scope: 'international_hmt',
        ticketNo: null,
        ticketStatus: '已使用'
      },
      {
        id: 'demo_2026-05-03_MU561_003',
        status: 'completed',
        incomplete: false,
        date: '2026-05-03',
        year: 2026,
        month: 5,
        airline: '东方航空',
        flightNo: 'MU561',
        depTime: '20:20',
        arrTime: '09:00',
        departure: {
          name: '上海浦东',
          iata: 'PVG',
          city: '上海',
          region: '中国内地',
          country: '中国',
          continent: '亚洲',
          lat: 31.1434,
          lon: 121.8052,
          retired: false
        },
        arrival: {
          name: '悉尼金斯福德',
          iata: 'SYD',
          city: '悉尼',
          region: '澳大利亚',
          country: '澳大利亚',
          continent: '大洋洲',
          lat: -33.9461,
          lon: 151.1772,
          retired: false
        },
        distanceKm: 7872,
        scope: 'international_hmt',
        ticketNo: null,
        ticketStatus: '已使用'
      },
      {
        id: 'demo_2026-02-14_CZ327_004',
        status: 'completed',
        incomplete: false,
        date: '2026-02-14',
        year: 2026,
        month: 2,
        airline: '南方航空',
        flightNo: 'CZ327',
        depTime: '21:30',
        arrTime: '18:20',
        departure: {
          name: '广州白云',
          iata: 'CAN',
          city: '广州',
          region: '中国内地',
          country: '中国',
          continent: '亚洲',
          lat: 23.3924,
          lon: 113.2988,
          retired: false
        },
        arrival: {
          name: '洛杉矶国际',
          iata: 'LAX',
          city: '洛杉矶',
          region: '美国',
          country: '美国',
          continent: '北美洲',
          lat: 33.9416,
          lon: -118.4085,
          retired: false
        },
        distanceKm: 11631,
        scope: 'international_hmt',
        ticketNo: null,
        ticketStatus: '已使用'
      },
      {
        id: 'demo_2025-11-08_MU5804_005',
        status: 'completed',
        incomplete: false,
        date: '2025-11-08',
        year: 2025,
        month: 11,
        airline: '东方航空',
        flightNo: 'MU5804',
        depTime: '08:40',
        arrTime: '12:15',
        departure: {
          name: '上海虹桥',
          iata: 'SHA',
          city: '上海',
          region: '中国内地',
          country: '中国',
          continent: '亚洲',
          lat: 31.1979,
          lon: 121.3363,
          retired: false
        },
        arrival: {
          name: '昆明长水',
          iata: 'KMG',
          city: '昆明',
          region: '中国内地',
          country: '中国',
          continent: '亚洲',
          lat: 25.1019,
          lon: 102.9292,
          retired: false
        },
        distanceKm: 1923,
        scope: 'domestic',
        ticketNo: null,
        ticketStatus: '已使用'
      },
      {
        id: 'demo_2025-07-19_MU2156_006',
        status: 'completed',
        incomplete: false,
        date: '2025-07-19',
        year: 2025,
        month: 7,
        airline: '东方航空',
        flightNo: 'MU2156',
        depTime: '14:15',
        arrTime: '16:40',
        departure: {
          name: '杭州萧山',
          iata: 'HGH',
          city: '杭州',
          region: '中国内地',
          country: '中国',
          continent: '亚洲',
          lat: 30.2295,
          lon: 120.4344,
          retired: false
        },
        arrival: {
          name: '西安咸阳',
          iata: 'XIY',
          city: '西安',
          region: '中国内地',
          country: '中国',
          continent: '亚洲',
          lat: 34.4471,
          lon: 108.7516,
          retired: false
        },
        distanceKm: 1188,
        scope: 'domestic',
        ticketNo: null,
        ticketStatus: '已使用'
      }
    ]
  };

  function getSampleSeedClone() {
    return JSON.parse(JSON.stringify(FLIGHT_SAMPLE_SEED));
  }

  const api = {
    SCHEMA_VERSION,
    FLIGHT_SAMPLE_SEED,
    getSampleSeedClone
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.FinHubFlightSampleSeed = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
