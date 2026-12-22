/* Restaurants and their Shanghai branches, from "Provided Information/Shanghai Trip List.xlsx" (sheet "Eating", 2026-12-22).
   Positions: looked up on AMAP on 2026-12-22 (building entrance where AMAP gives one) and converted from GCJ-02 to WGS84, the map's system.
   poi: AMAP place id ('' = AMAP does not list this branch, the pin is at its street address).
   warn: shown with the branch. placeId: an existing trip pin for the same branch, reused when it is added to the plan. */
window.TripData = window.TripData || {};
window.TripData.restaurants = [
  {
    id: "huxilao", name: "Huxilao Longtang Noodle House", zh: "沪西老弄堂面馆", color: '#7e2418',
    dish: "Pork liver noodle",
    hours: "Daily 10:00–14:30, 15:30–20:30 (break mid-afternoon)",
    branches: [
      { id: 'food-huxilao-dingxi', name: "Dingxi Rd (original)", address: "685 Dingxi Rd, Changning", lngLat: [121.41876, 31.20883], poi: 'B0FFI91H6A' },
      { id: 'food-huxilao-jingan', name: "Jing'an Temple", address: "1738 Beijing W Rd", lngLat: [121.43843, 31.22696], poi: 'B0I3KZ95RQ' },
      { id: 'food-huxilao-guangdong', name: "Guangdong Rd", address: "500 Guangdong Rd (World Trade Tower F1), Huangpu", lngLat: [121.47766, 31.23475], poi: 'B0FFKXLHMM', placeId: 'huxilao-noodles' }
    ]
  },
  {
    id: "longtimeago", name: "Long Time Ago", zh: "很久以前羊肉串", color: '#b4472e',
    dish: "Lamb BBQ",
    hours: "Dinner to late night, approx. 17:00–02:00 (varies by branch; Nanjing Rd branch also opens for lunch)",
    branches: [
      { id: 'food-longtimeago-yunnan', name: "Yunnan S Rd (first Shanghai store)", address: "180 Yunnan S Rd", lngLat: [121.477, 31.22854], poi: '', warn: "Not listed on Amap when checked on 22 Dec 2026, so it may have closed. Pin is at the street address." },
      { id: 'food-longtimeago-no1', name: "No.1 Dept Store", address: "No.1 Dept Store Bldg B 6F, Nanjing Rd", lngLat: [121.46956, 31.23783], poi: 'B0FFLFPZV5' },
      { id: 'food-longtimeago-dapu', name: "Dapu Rd", address: "618 Xujiahui Rd 1F (SML Center, Dapuqiao)", lngLat: [121.46485, 31.20839], poi: 'B0LUJSA132', warn: "Your list says 403 Dapu Rd. Amap shows the branch here, in the SML Center." },
      { id: 'food-longtimeago-jinqiao', name: "Jinqiao", address: "Jinqiao Rd / Zhangyang Rd, Jiujin Plaza 1F", lngLat: [121.57619, 31.25762], poi: 'B0GDSURVJ7' },
      { id: 'food-longtimeago-sanlin', name: "Sanlin", address: "1138 Yongtai Rd, Lane 8-21, 1F", lngLat: [121.52218, 31.14506], poi: 'B0G0X51RXA' }
    ]
  },
  {
    id: "xiesanbao", name: "Xie San Bao", zh: "蟹三宝", color: '#a8580c',
    dish: "Golden crab roe noodles / rice (蟹黄金捞)",
    hours: "Mon–Fri 11:00–22:00; Sat–Sun 10:00–22:00",
    branches: [
      { id: 'food-xiesanbao-nanhui', name: "Nanjing W Rd", address: "74 Nanhui Rd, Jing'an", lngLat: [121.45218, 31.23202], poi: 'B0H0XU48QP', placeId: 'xiesanbao' },
      { id: 'food-xiesanbao-xintiandi', name: "Xintiandi", address: "SOHO Fuxing Plaza Bldg D, 388 Madang Rd", lngLat: [121.46989, 31.21707], poi: 'B0KAR59LVU' },
      { id: 'food-xiesanbao-peoples', name: "People's Square", address: "513 Tianjin Rd", lngLat: [121.47299, 31.23811], poi: 'B0J1JMQN51' }
    ]
  },
  {
    id: "newsukiyaki", name: "New Sukiyaki", zh: "牛New寿喜烧", color: '#2c5a5e',
    dish: "Sukiyaki",
    hours: "Typically 11:00–14:30, 16:30–22:00 (lunch & dinner sessions; varies by branch)",
    branches: [
      { id: 'food-newsukiyaki-peoples', name: "People's Square", address: "No.1 Dept Store Bldg B 6F", lngLat: [121.47008, 31.23798], poi: 'B0H1ULY2PB' },
      { id: 'food-newsukiyaki-huaihai', name: "Huaihai 755", address: "Huaihai 755 mall 3F, 755 Huaihai M Rd", lngLat: [121.45989, 31.22082], poi: 'B0FFH962ZD' },
      { id: 'food-newsukiyaki-xujiahui', name: "Xujiahui", address: "Bailian Xuhui Plaza 3F, 2038 Huashan Rd", lngLat: [121.43297, 31.19849], poi: 'B0H3MS9WNK', warn: "Your list says Yongxin Fang, Tianyaoqiao Rd, which Amap does not list. This is the Xujiahui branch your link opens." },
      { id: 'food-newsukiyaki-wuning', name: "Wuning Rd", address: "Woge Plaza 5F, 101 Wuning Rd", lngLat: [121.41953, 31.23929], poi: '', warn: "Not listed on Amap when checked on 22 Dec 2026, so it may have closed. Pin is at the street address." }
    ]
  },
  {
    id: "dushe", name: "Du She Noodle House", zh: "毒蛇面馆", color: '#4a6a0c',
    dish: "Shredded eel noodles, pork liver noodle",
    hours: "Approx. daily 10:00–21:00 (hours reported differently across sources – check Dianping before going)",
    branches: [
      { id: 'food-dushe-xibaoxing', name: "Xibaoxing Rd (original)", address: "933-2 Xibaoxing Rd, Hongkou", lngLat: [121.46391, 31.27116], poi: 'B0G04A7TZ0' },
      { id: 'food-dushe-linping', name: "Linping Rd (Hongzhen Old Street)", address: "8 Linping Rd", lngLat: [121.49489, 31.26196], poi: '', warn: "Not listed on Amap when checked on 22 Dec 2026, so it may have closed. Pin is at the street address." },
      { id: 'food-dushe-peoples', name: "People's Square", address: "235 Guangxi N Rd", lngLat: [121.47303, 31.23494], poi: 'B0IKHDDD53' }
    ]
  },
  {
    id: "banzhuo", name: "Banzhuo Shaokao Bistro", zh: "半酌烧烤小酒馆", color: '#5b3a6b',
    dish: "Late-night Chinese shaokao (mala skewer) bistro, izakaya-style",
    hours: "Late night: 17:00–03:30 (Nanjing E Rd); Jiangning Rd flagship reported open until 06:00",
    branches: [
      { id: 'food-banzhuo-nanjinge', name: "Nanjing E Rd", address: "278 Shanxi S Rd", lngLat: [121.47716, 31.2406], poi: 'B0JDNC678D' },
      { id: 'food-banzhuo-peoples', name: "People's Square", address: "500 Xizang M Rd", lngLat: [121.46976, 31.23836], poi: 'B0J2RUVQC1' },
      { id: 'food-banzhuo-jiangning', name: "Jiangning Rd (Jing'an flagship)", address: "495 Jiangning Rd", lngLat: [121.44683, 31.23722], poi: 'B0KAFCJBLX' },
      { id: 'food-banzhuo-changshou', name: "Changshou Rd", address: "Yaxin Plaza, 393 Changshou Rd, Putuo", lngLat: [121.43223, 31.24147], poi: 'B0KRJY4BUD' }
    ]
  },
  {
    id: "jiajia", name: "Jia Jia Tang Bao", zh: "佳家汤包", color: '#8a6118',
    dish: "Shanghai soup dumpling",
    hours: "Daily approx. 07:30–20:00 (go early – fillings can sell out; long queues at lunch)",
    branches: [
      { id: 'food-jiajia-huanghe', name: "Huanghe Rd, People's Square (original)", address: "127 Huanghe Rd", lngLat: [121.46575, 31.23711], poi: 'B0GRUR6E73', warn: "Your list gives 90 or 127 Huanghe Rd. Amap lists it at 127." },
      { id: 'food-jiajia-mixc', name: "Minhang MixC", address: "MixC mall B1, 1799 Wuzhong Rd", lngLat: [121.3609, 31.17101], poi: 'B0KARCENQO' },
      { id: 'food-jiajia-xuhui', name: "Xuhui", address: "Guangqi City B2, 455 Yishan Rd", lngLat: [121.42318, 31.18546], poi: 'B0FFGI6H9N' },
      { id: 'food-jiajia-baoshan', name: "Baoshan", address: "Baoyang Powerlong Plaza", lngLat: [121.47625, 31.39649], poi: '', warn: "Not listed on Amap when checked on 22 Dec 2026, so it may have closed. Pin is at the street address." }
    ]
  }
];
