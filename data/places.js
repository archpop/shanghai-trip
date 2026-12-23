/* Trip places, from "Provided Information/Shanghai Trip List.xlsx" (sheet "Pin List") and ARCHP's AMAP favourites.
   2026-12-23: every pin checked against its AMAP listing. Position = where AMAP puts the place, converted from GCJ-02 to WGS84,
   the map's system. The name is the English name with the official Chinese name in ( ); zh is the Chinese name on its own (used for Amap links).
   Exceptions: the airport pin sits midway between the two terminals (AMAP's own point is about 900 m south of them).
   locked: true = position confirmed, the pin can't be dragged until it is unlocked on its card. false = still to be confirmed.
   checked: 'amap' = position from AMAP.
   category: "sight" | "attraction" | "food" | "shopping" | "hotel" | "transport".
   placesVersion: bump this when the list is replaced, so browsers drop their older saved pins. */
window.TripData = window.TripData || {};
window.TripData.placesVersion = 'amap-locked-2026-12-23';
window.TripData.places = [
  { id: 'metropolo-ymca', name: 'Jinjiang Metropolo YMCA Hotel (锦江都城青年会宾馆)', zh: '锦江都城青年会宾馆', category: 'hotel', lngLat: [121.47514, 31.22934], checked: 'amap', locked: true, address: '123 Xizang South Road' },
  { id: 'matcha-wang', name: 'Matcha Wang (Matcha Wang HAI550店)', zh: 'Matcha Wang HAI550店', category: 'food', lngLat: [121.46386, 31.22285], checked: 'amap', locked: true, address: 'HAI550, Huaihai Middle Road 550' },
  { id: 'jingan-temple', name: 'Jing\'an Temple (静安寺)', zh: '静安寺', category: 'attraction', lngLat: [121.44071, 31.22536], checked: 'amap', locked: true, address: '1686 Nanjing West Road' },
  { id: 'kerry-centre', name: 'Jing An Kerry Centre (静安嘉里中心)', zh: '静安嘉里中心', category: 'shopping', lngLat: [121.44515, 31.22544], checked: 'amap', locked: true, address: '1515 Nanjing West Road' },
  { id: 'zhangyuan', name: 'Zhangyuan (张园)', zh: '张园', category: 'shopping', lngLat: [121.45549, 31.22987], checked: 'amap', locked: true, address: 'Maoming North Road 258 (Shikumen lanes)' },
  { id: 'xintiandi', name: 'Xintiandi (上海新天地)', zh: '上海新天地', category: 'attraction', lngLat: [121.46996, 31.22229], checked: 'amap', locked: true, address: 'Taicang Road 181 Lane · Christmas Market' },
  { id: 'disneyland', name: 'Shanghai Disney Resort (上海迪士尼度假区)', zh: '上海迪士尼度假区', category: 'attraction', lngLat: [121.66274, 31.14362], checked: 'amap', locked: true, address: 'Shanghai Disney Resort, Pudong' },
  { id: 'the-bund', name: 'The Bund, Chen Yi Square (外滩·陈毅广场)', zh: '外滩·陈毅广场', category: 'sight', lngLat: [121.48591, 31.24096], checked: 'amap', locked: true, address: 'Zhongshan East 1st Road' },
  { id: 'rockbund', name: 'Rockbund (洛克·外滩源)', zh: '洛克·外滩源', category: 'sight', lngLat: [121.48328, 31.24398], checked: 'amap', locked: true, address: 'Huqiu Road 146 / Yuanmingyuan Road' },
  { id: 'union-church', name: 'Union Church (新天安堂)', zh: '新天安堂', category: 'sight', lngLat: [121.48389, 31.24530], checked: 'amap', locked: true, address: 'Suzhou Creek, by Waibaidu Bridge' },
  { id: 'waibaidu-bridge', name: 'Waibaidu Bridge (外白渡桥)', zh: '外白渡桥', category: 'sight', lngLat: [121.48572, 31.24543], checked: 'amap', locked: true, address: 'Garden Bridge, Suzhou Creek' },
  { id: 'zhapu-road', name: 'Zhapu Road (乍浦路)', zh: '乍浦路', category: 'food', lngLat: [121.48263, 31.25104], checked: 'amap', locked: true, address: 'Zhapu Road food street, Hongkou' },
  { id: 'old-millfun', name: '1933 Old Millfun (1933老场坊)', zh: '1933老场坊', category: 'sight', lngLat: [121.48741, 31.25653], checked: 'amap', locked: true, address: '10 Shajing Road, Hongkou' },
  { id: 'lushun-road', name: 'Lushun Road (旅顺路)', zh: '旅顺路', category: 'food', lngLat: [121.49102, 31.25149], checked: 'amap', locked: true, address: 'Lushun Road, Hongkou' },
  { id: 'north-bund', name: 'North Bund (北外滩)', zh: '北外滩', category: 'attraction', lngLat: [121.49631, 31.24972], checked: 'amap', locked: true, address: 'North Bund riverside, Hongkou' },
  { id: 'lujiazui', name: 'Lujiazui (陆家嘴)', zh: '陆家嘴', category: 'sight', lngLat: [121.49806, 31.23902], checked: 'amap', locked: true, address: 'Pudong skyline' },
  { id: 'nanbinjiang', name: 'Nanbinjiang (南滨江)', zh: '南滨江', category: 'attraction', lngLat: [121.49200, 31.23776], checked: 'amap', locked: false, address: 'Binjiang Avenue, by Lujiazui West Road 2967' },
  { id: 'yuyuan-old-street', name: 'Yuyuan Old Street (豫园老街)', zh: '豫园老街', category: 'shopping', lngLat: [121.48691, 31.22937], checked: 'amap', locked: true, address: 'Old Town, by Yu Garden' },
  { id: 'st-ignatius', name: 'St. Ignatius Cathedral (徐家汇圣依纳爵主教座堂)', zh: '徐家汇圣依纳爵主教座堂', category: 'sight', lngLat: [121.43147, 31.19304], checked: 'amap', locked: true, address: 'Puxi Road 158, Xujiahui' },
  { id: 'wukang-mansion', name: 'Wukang Mansion (武康大楼)', zh: '武康大楼', category: 'sight', lngLat: [121.43366, 31.20630], checked: 'amap', locked: true, address: 'Huaihai Middle Road 1850' },
  { id: 'anfu-road', name: 'Anfu Road (安福路)', zh: '安福路', category: 'shopping', lngLat: [121.43950, 31.21599], checked: 'amap', locked: true, address: 'Former French Concession' },
  { id: 'china-art-museum', name: 'China Art Museum (中华艺术宫)', zh: '中华艺术宫', category: 'sight', lngLat: [121.49028, 31.18635], checked: 'amap', locked: true, address: 'Shangnan Road 153, Pudong' },
  { id: 'expo-museum', name: 'World Expo Museum (上海世博会博物馆)', zh: '上海世博会博物馆', category: 'sight', lngLat: [121.47765, 31.19636], checked: 'amap', locked: true, address: 'Mengzi Road 818' },
  { id: 'longhua-temple', name: 'Longhua Temple (龙华寺)', zh: '龙华寺', category: 'attraction', lngLat: [121.44725, 31.17707], checked: 'amap', locked: true, address: '2853 Longhua Road' },
  { id: 'west-bund-museum', name: 'West Bund Museum (西岸美术馆)', zh: '西岸美术馆', category: 'sight', lngLat: [121.45928, 31.16962], checked: 'amap', locked: true, address: 'Longteng Avenue 2600, West Bund' },
  { id: 'long-museum', name: 'Long Museum West Bund (龙美术馆西岸馆)', zh: '龙美术馆西岸馆', category: 'sight', lngLat: [121.46020, 31.18588], checked: 'amap', locked: true, address: 'Longteng Avenue 3398, West Bund' },
  { id: 'nanjing-road', name: 'Nanjing Road Pedestrian Street (南京路步行街)', zh: '南京路步行街', category: 'shopping', lngLat: [121.47497, 31.23793], checked: 'amap', locked: true, address: 'Nanjing East Road 558' },
  { id: 'natural-history', name: 'Shanghai Natural History Museum (上海自然博物馆)', zh: '上海自然博物馆', category: 'sight', lngLat: [121.45810, 31.23692], checked: 'amap', locked: true, address: 'Beijing West Road 510' },
  { id: 'xiesanbao', name: 'Xie San Bao (蟹叁寳 上海南京西路店)', zh: '蟹叁寳 上海南京西路店', category: 'food', lngLat: [121.45226, 31.23206], checked: 'amap', locked: true, address: 'Nanhui Road 72 Long' },
  { id: 'pvg', name: 'Shanghai Pudong International Airport, PVG (上海浦东国际机场)', zh: '上海浦东国际机场', category: 'transport', lngLat: [121.80156, 31.15229], checked: 'amap', locked: true, address: 'Between Terminal 1 and Terminal 2' },
  { id: 'haus-nowhere', name: 'HAUS NOWHERE (HAUS NOWHERE 上海店)', zh: 'HAUS NOWHERE 上海店', category: 'shopping', lngLat: [121.45809, 31.22039], checked: 'amap', locked: true, address: 'Huaihai Middle Road 798-812' },
  { id: 'huxilao-noodles', name: 'Huxilao Longtang Noodle House (沪西老弄堂面馆 广东路店)', zh: '沪西老弄堂面馆 广东路店', category: 'food', lngLat: [121.47748, 31.23467], checked: 'amap', locked: true, address: 'Guangdong Road 500, World Trade Tower F1' },
  { id: 'plaza-818', name: '818 Plaza (818广场)', zh: '818广场', category: 'shopping', lngLat: [121.45634, 31.23304], checked: 'amap', locked: true, address: 'Nanjing West Road 818' },
  { id: 'grand-opera', name: 'Shanghai Grand Opera House (上海大歌剧院)', zh: '上海大歌剧院', category: 'sight', lngLat: [121.46638, 31.18065], checked: 'amap', locked: true, address: 'Yongzhan Road 1, West Bund' },
  { id: 'harmay-wukang', name: 'HARMAY Wukang Road (话梅 上海武康路店)', zh: '话梅 上海武康路店', category: 'shopping', lngLat: [121.43583, 31.21500], checked: 'amap', locked: true, address: 'Wukang Road 55' },
  { id: 'harmay-xintiandi', name: 'HARMAY Xintiandi (话梅 上海新天地南北里店)', zh: '话梅 上海新天地南北里店', category: 'shopping', lngLat: [121.47106, 31.22130], checked: 'amap', locked: true, address: 'Huangpi South Road 380, Xintiandi' },
  { id: 'miniso-land', name: 'MINISO LAND CP Jing\'an (miniso land CP静安店)', zh: 'miniso land CP静安店', category: 'shopping', lngLat: [121.44192, 31.22695], checked: 'amap', locked: true, address: 'Yuyuan Road 78, by Jing\'an Temple' },
  { id: 'starbucks-roastery', name: 'Starbucks Reserve Roastery (星巴克臻选上海烘焙工坊)', zh: '星巴克臻选上海烘焙工坊', category: 'food', lngLat: [121.45786, 31.23233], checked: 'amap', locked: true, address: 'Nanjing West Road 789' },
  { id: 'wild-animal-park', name: 'Shanghai Wild Animal Park (上海野生动物园)', zh: '上海野生动物园', category: 'attraction', lngLat: [121.71744, 31.05746], checked: 'amap', locked: true, address: 'South 6th Highway 178, Pudong' },
  { id: 'west-bund-art-center', name: 'West Bund Art Center Hall N (西岸艺术中心N馆)', zh: '西岸艺术中心N馆', category: 'sight', lngLat: [121.45745, 31.17247], checked: 'amap', locked: true, address: 'Longteng Avenue 2763, West Bund' },
  { id: 'zuilu', name: 'Zuilu, Maxdo Mall (醉庐 万都商城店)', zh: '醉庐 万都商城店', category: 'food', lngLat: [121.40049, 31.20702], checked: 'amap', locked: true, address: 'Xingyi Road 8, Maxdo Shopping Mall F2' },
  { id: 'millennium-hongqiao', name: 'Millennium Hongqiao Hotel (上海千禧海鸥大酒店)', zh: '上海千禧海鸥大酒店', category: 'hotel', lngLat: [121.39085, 31.19889], checked: 'amap', locked: true, address: 'Yan\'an West Road 2588' }
];
