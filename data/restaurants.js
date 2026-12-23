/* Restaurants and their Shanghai branches, from "Provided Information/Shanghai Trip List.xlsx" (sheet "Eating", 2026-12-22).
   Positions: looked up on AMAP on 2026-12-22 (building entrance where AMAP gives one) and converted from GCJ-02 to WGS84, the map's system.
   Checked against AMAP again on 2026-12-23. zh: official Chinese branch name on AMAP. locked: true = position confirmed on AMAP.
   poi: AMAP place id ('' = AMAP does not list this branch, the pin is at its street address).
   warn: shown with the branch. placeId: an existing trip pin for the same branch, reused when it is added to the plan. */
window.TripData = window.TripData || {};
window.TripData.restaurants = [
  {
    id: "huxilao", name: "Huxilao Longtang Noodle House", zh: "沪西老弄堂面馆", color: '#7e2418',
    dish: "Pork liver noodle",
    hours: "Daily 10:00–14:30, 15:30–20:30 (break mid-afternoon)",
    branches: [
      { id: 'food-huxilao-dingxi', name: "Dingxi Rd (original)", zh: "沪西老弄堂面馆", address: "685 Dingxi Rd, Changning", lngLat: [121.41876, 31.20883], poi: 'B0FFI91H6A', locked: true },
      { id: 'food-huxilao-jingan', name: "Jing'an Temple", zh: "沪西老弄堂面馆 静安寺店", address: "1738 Beijing W Rd", lngLat: [121.43843, 31.22696], poi: 'B0I3KZ95RQ', locked: true },
      { id: 'food-huxilao-guangdong', name: "Guangdong Rd", zh: "沪西老弄堂面馆 广东路店", address: "500 Guangdong Rd (World Trade Tower F1), Huangpu", lngLat: [121.47766, 31.23475], poi: 'B0FFKXLHMM', locked: true, placeId: 'huxilao-noodles' }
    ]
  },
  {
    id: "longtimeago", name: "Long Time Ago", zh: "很久以前羊肉串", color: '#b4472e',
    dish: "Lamb BBQ",
    hours: "Dinner to late night, approx. 17:00–02:00 (varies by branch; Nanjing Rd branch also opens for lunch)",
    branches: [
      { id: 'food-longtimeago-yunnan', name: "Yunnan S Rd (first Shanghai store)", zh: "很久以前羊肉串", address: "180 Yunnan S Rd", lngLat: [121.477, 31.22854], poi: '', locked: false, warn: "Not listed on Amap when checked on 22 Dec 2026, so it may have closed. Pin is at the street address." },
      { id: 'food-longtimeago-no1', name: "No.1 Dept Store", zh: "很久以前羊肉串 南京路第一百货店", address: "No.1 Dept Store Bldg B 6F, Nanjing Rd", lngLat: [121.46956, 31.23783], poi: 'B0FFLFPZV5', locked: true },
      { id: 'food-longtimeago-dapu', name: "Dapu Rd", zh: "很久以前羊肉串 打浦桥日月光店", address: "618 Xujiahui Rd 1F (SML Center, Dapuqiao)", lngLat: [121.46485, 31.20839], poi: 'B0LUJSA132', locked: true, warn: "Your list says 403 Dapu Rd. Amap shows the branch here, in the SML Center." },
      { id: 'food-longtimeago-jinqiao', name: "Jinqiao", zh: "很久以前羊肉串 金桥路店", address: "Jinqiao Rd / Zhangyang Rd, Jiujin Plaza 1F", lngLat: [121.57619, 31.25762], poi: 'B0GDSURVJ7', locked: true },
      { id: 'food-longtimeago-sanlin', name: "Sanlin", zh: "很久以前羊肉串 三林环宇城店", address: "1138 Yongtai Rd, Lane 8-21, 1F", lngLat: [121.52218, 31.14506], poi: 'B0G0X51RXA', locked: true }
    ]
  },
  {
    id: "xiesanbao", name: "Xie San Bao", zh: "蟹三宝", color: '#a8580c',
    dish: "Golden crab roe noodles / rice (蟹黄金捞)",
    hours: "Mon–Fri 11:00–22:00; Sat–Sun 10:00–22:00",
    branches: [
      { id: 'food-xiesanbao-nanhui', name: "Nanjing W Rd", zh: "蟹叁寳 上海南京西路店", address: "74 Nanhui Rd, Jing'an", lngLat: [121.45218, 31.23202], poi: 'B0H0XU48QP', locked: true, placeId: 'xiesanbao' },
      { id: 'food-xiesanbao-xintiandi', name: "Xintiandi", zh: "蟹叁寳·蟹家宴·蟹黄捞饭 上海新天地店", address: "SOHO Fuxing Plaza Bldg D, 388 Madang Rd", lngLat: [121.46989, 31.21707], poi: 'B0KAR59LVU', locked: true },
      { id: 'food-xiesanbao-peoples', name: "People's Square", zh: "蟹叁宝 上海人民广场店", address: "513 Tianjin Rd", lngLat: [121.47299, 31.23811], poi: 'B0J1JMQN51', locked: true }
    ]
  },
  {
    id: "newsukiyaki", name: "New Sukiyaki", zh: "牛New寿喜烧", color: '#2c5a5e',
    dish: "Sukiyaki",
    hours: "Typically 11:00–14:30, 16:30–22:00 (lunch & dinner sessions; varies by branch)",
    branches: [
      { id: 'food-newsukiyaki-peoples', name: "People's Square", zh: "牛New寿喜烧 人民广场店", address: "No.1 Dept Store Bldg B 6F", lngLat: [121.47008, 31.23798], poi: 'B0H1ULY2PB', locked: true },
      { id: 'food-newsukiyaki-huaihai', name: "Huaihai 755", zh: "牛New寿喜烧 淮海中路店", address: "Huaihai 755 mall 3F, 755 Huaihai M Rd", lngLat: [121.45989, 31.22082], poi: 'B0FFH962ZD', locked: true },
      { id: 'food-newsukiyaki-xujiahui', name: "Xujiahui", zh: "牛New寿喜烧 徐汇百联店", address: "Bailian Xuhui Plaza 3F, 2038 Huashan Rd", lngLat: [121.43297, 31.19849], poi: 'B0H3MS9WNK', locked: true, warn: "Your list says Yongxin Fang, Tianyaoqiao Rd, which Amap does not list. This is the Xujiahui branch your link opens." },
      { id: 'food-newsukiyaki-wuning', name: "Wuning Rd", zh: "牛New寿喜烧", address: "Woge Plaza 5F, 101 Wuning Rd", lngLat: [121.41953, 31.23929], poi: '', locked: false, warn: "Not listed on Amap when checked on 22 Dec 2026, so it may have closed. Pin is at the street address." }
    ]
  },
  {
    id: "dushe", name: "Du She Noodle House", zh: "毒蛇面馆", color: '#4a6a0c',
    dish: "Shredded eel noodles, pork liver noodle",
    hours: "Approx. daily 10:00–21:00 (hours reported differently across sources – check Dianping before going)",
    branches: [
      { id: 'food-dushe-xibaoxing', name: "Xibaoxing Rd (original)", zh: "毒蛇面馆 西宝兴路店", address: "933-2 Xibaoxing Rd, Hongkou", lngLat: [121.46391, 31.27116], poi: 'B0G04A7TZ0', locked: true },
      { id: 'food-dushe-linping', name: "Linping Rd (Hongzhen Old Street)", zh: "毒蛇面馆", address: "8 Linping Rd", lngLat: [121.49489, 31.26196], poi: '', locked: false, warn: "Not listed on Amap when checked on 22 Dec 2026, so it may have closed. Pin is at the street address." },
      { id: 'food-dushe-peoples', name: "People's Square", zh: "毒蛇面馆 人民广场店", address: "235 Guangxi N Rd", lngLat: [121.47303, 31.23494], poi: 'B0IKHDDD53', locked: true }
    ]
  },
  {
    id: "banzhuo", name: "Banzhuo Shaokao Bistro", zh: "半酌烧烤小酒馆", color: '#5b3a6b',
    dish: "Late-night Chinese shaokao (mala skewer) bistro, izakaya-style",
    hours: "Late night: 17:00–03:30 (Nanjing E Rd); Jiangning Rd flagship reported open until 06:00",
    branches: [
      { id: 'food-banzhuo-nanjinge', name: "Nanjing E Rd", zh: "半酌烧烤小酒馆 南京东路店", address: "278 Shanxi S Rd", lngLat: [121.47716, 31.2406], poi: 'B0JDNC678D', locked: true },
      { id: 'food-banzhuo-peoples', name: "People's Square", zh: "半酌烧烤小酒馆 人民广场店", address: "500 Xizang M Rd", lngLat: [121.46976, 31.23836], poi: 'B0J2RUVQC1', locked: true },
      { id: 'food-banzhuo-jiangning', name: "Jiangning Rd (Jing'an flagship)", zh: "半酌烧烤小酒馆 静安江宁路店", address: "495 Jiangning Rd", lngLat: [121.44683, 31.23722], poi: 'B0KAFCJBLX', locked: true },
      { id: 'food-banzhuo-changshou', name: "Changshou Rd", zh: "半酌烧烤小酒馆 长寿路店", address: "Yaxin Plaza, 393 Changshou Rd, Putuo", lngLat: [121.43223, 31.24147], poi: 'B0KRJY4BUD', locked: true }
    ]
  },
  {
    id: "jiajia", name: "Jia Jia Tang Bao", zh: "佳家汤包", color: '#8a6118',
    dish: "Shanghai soup dumpling",
    hours: "Daily approx. 07:30–20:00 (go early – fillings can sell out; long queues at lunch)",
    branches: [
      { id: 'food-jiajia-huanghe', name: "Huanghe Rd, People's Square (original)", zh: "佳家汤包 黄河路店", address: "127 Huanghe Rd", lngLat: [121.46575, 31.23711], poi: 'B0GRUR6E73', locked: true, warn: "Your list gives 90 or 127 Huanghe Rd. Amap lists it at 127." },
      { id: 'food-jiajia-mixc', name: "Minhang MixC", zh: "佳家汤包 万象城店", address: "MixC mall B1, 1799 Wuzhong Rd", lngLat: [121.3609, 31.17101], poi: 'B0KARCENQO', locked: true },
      { id: 'food-jiajia-xuhui', name: "Xuhui", zh: "佳家汤包 光启城店", address: "Guangqi City B2, 455 Yishan Rd", lngLat: [121.42318, 31.18546], poi: 'B0FFGI6H9N', locked: true },
      { id: 'food-jiajia-baoshan', name: "Baoshan", zh: "佳家汤包", address: "Baoyang Powerlong Plaza", lngLat: [121.47625, 31.39649], poi: '', locked: false, warn: "Not listed on Amap when checked on 22 Dec 2026, so it may have closed. Pin is at the street address." }
    ]
  }
];
