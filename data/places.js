/* Trip places, from "Provided Informaation/Shanghai Trip List.xlsx" (sheet "Pin List").
   The Excel list has names only, so coordinates were placed by hand and are approximate.
   2026-11-24: all pins converted from GCJ-02 (China/AMAP system, ~450 m shift) to WGS84, the map's system.
   2026-12-10: synced with ARCHP's AMAP favourites (收藏夹): 13 pins moved to the AMAP position, 12 new pins added.
   checked: 'amap-fav' = position from the saved AMAP favourite (GCJ-02 converted to WGS84); 'amap' = matched to the AMAP search result; 'gcj-fix' = hand position converted to WGS84.
   Drag a pin in the app to fix it, then use "Save file" to update this file.
   category: "sight" | "attraction" | "food" | "shopping" | "hotel" | "transport".
   placesVersion: bump this when the list is replaced, so browsers drop their older saved pins. */
window.TripData = window.TripData || {};
window.TripData.placesVersion = 'amap-fav-2026-12-10';
window.TripData.places = [
  { id: 'metropolo-ymca',   name: 'Metropolo YMCA',                  category: 'hotel',      lngLat: [121.47514, 31.22934], checked: 'amap-fav', address: "Xizang South Road, People's Square" },
  { id: 'matcha-wang',      name: 'Matcha Wang',                     category: 'food',       lngLat: [121.46386, 31.22285], checked: 'amap-fav', address: 'HAI550, Huaihai Middle Road 550' },
  { id: 'jingan-temple',    name: "Jing'an Temple",                  category: 'attraction', lngLat: [121.44071, 31.22536], checked: 'amap-fav', address: '1686 Nanjing West Road' },
  { id: 'kerry-centre',     name: 'Jing An Kerry Centre',            category: 'shopping',   lngLat: [121.44510, 31.22738], checked: 'gcj-fix', address: '1515 Nanjing West Road' },
  { id: 'zhangyuan',        name: 'Zhangyuan',                       category: 'shopping',   lngLat: [121.45592, 31.23160], checked: 'gcj-fix', address: 'Weihai Road 590 (Shikumen lanes)' },
  { id: 'xintiandi',        name: 'Xintiandi (Christmas Market)',    category: 'attraction', lngLat: [121.47017, 31.22154], checked: 'gcj-fix', address: 'Taicang Road / Madang Road' },
  { id: 'disneyland',       name: 'Disneyland',                      category: 'attraction', lngLat: [121.66274, 31.14362], checked: 'amap-fav', address: 'Shanghai Disney Resort, Pudong' },
  { id: 'the-bund',         name: 'The Bund',                        category: 'sight',      lngLat: [121.48591, 31.24096], checked: 'amap-fav', address: 'Zhongshan East 1st Road' },
  { id: 'rockbund',         name: 'Rockbund',                        category: 'sight',      lngLat: [121.48220, 31.24516], checked: 'gcj-fix', address: 'Yuanmingyuan Road' },
  { id: 'union-church',     name: 'Union Church',                    category: 'sight',      lngLat: [121.48361, 31.24656], checked: 'gcj-fix', address: 'Suzhou Creek, by Waibaidu Bridge' },
  { id: 'waibaidu-bridge',  name: 'Waibaidu Bridge',                 category: 'sight',      lngLat: [121.48572, 31.24543], checked: 'amap-fav', address: 'Garden Bridge, Suzhou Creek' },
  { id: 'zhapu-road',       name: 'Zha Pu Lu',                       category: 'food',       lngLat: [121.48371, 31.25046], checked: 'gcj-fix', address: 'Zhapu Road food street, Hongkou' },
  { id: 'old-millfun',      name: '1933 Old Millfun',                category: 'sight',      lngLat: [121.49354, 31.26398], checked: 'gcj-fix', address: '10 Shajing Road, Hongkou' },
  { id: 'lushun-road',      name: 'Lv Shun Lu',                      category: 'food',       lngLat: [121.49404, 31.25799], checked: 'gcj-fix', address: 'Lushun Road, Hongkou' },
  { id: 'north-bund',       name: 'North Bund',                      category: 'attraction', lngLat: [121.49631, 31.24972], checked: 'amap-fav', address: 'North Bund riverside, Hongkou' },
  { id: 'lujiazui',         name: 'Lujiazui',                        category: 'sight',      lngLat: [121.49756, 31.24171], checked: 'gcj-fix', address: 'Pudong skyline' },
  { id: 'nanbinjiang',      name: 'Nanbinjiang',                     category: 'attraction', lngLat: [121.50057, 31.22502], checked: 'gcj-fix', address: 'Pudong south riverside (approximate)' },
  { id: 'yuyuan-old-street', name: 'Yuyuan Old Street',              category: 'shopping',   lngLat: [121.48552, 31.22848], checked: 'gcj-fix', address: 'Old Town, by Yu Garden' },
  { id: 'st-ignatius',      name: 'St. Ignatius Cathedral',          category: 'sight',      lngLat: [121.42927, 31.19227], checked: 'gcj-fix', address: 'Xujiahui' },
  { id: 'wukang-mansion',   name: 'Wukang Mansion',                  category: 'sight',      lngLat: [121.43197, 31.20667], checked: 'gcj-fix', address: 'Wukang Road / Huaihai Middle Road' },
  { id: 'anfu-road',        name: 'An Fu Lu',                        category: 'shopping',   lngLat: [121.43738, 31.21937], checked: 'gcj-fix', address: 'Anfu Road, Former French Concession' },
  { id: 'china-art-museum', name: 'China Art Museum',                category: 'sight',      lngLat: [121.49028, 31.18635], checked: 'amap-fav', address: 'Shangnan Road, Pudong' },
  { id: 'expo-museum',      name: 'World Expo Museum',               category: 'sight',      lngLat: [121.47765, 31.19636], checked: 'amap-fav', address: 'Mengzi Road 818' },
  { id: 'longhua-temple',   name: 'Longhua Temple',                  category: 'attraction', lngLat: [121.44725, 31.17707], checked: 'amap-fav', address: '2853 Longhua Road' },
  { id: 'west-bund-museum', name: 'West Bund Museum',                category: 'sight',      lngLat: [121.45944, 31.18293], checked: 'gcj-fix', address: 'Longteng Avenue, West Bund' },
  { id: 'long-museum',      name: 'Long Museum',                     category: 'sight',      lngLat: [121.46020, 31.18588], checked: 'amap-fav', address: 'Longteng Avenue 3398, West Bund' },
  { id: 'nanjing-road',     name: 'Nanjing Rd.',                     category: 'shopping',   lngLat: [121.47348, 31.23694], checked: 'gcj-fix', address: 'Nanjing Road pedestrian street' },
  { id: 'natural-history',  name: 'Shanghai Natural History Museum', category: 'sight',      lngLat: [121.45810, 31.23692], checked: 'amap-fav', address: 'Beijing West Road 510' },
  { id: 'xiesanbao',        name: 'Xiesanbao',                       category: 'food',       lngLat: [121.45226, 31.23206], checked: 'amap-fav', address: 'Nanhui Road 72 Long' },
  { id: 'pvg',              name: 'PVG',                             category: 'transport',  lngLat: [121.80100, 31.14640], checked: 'gcj-fix', address: 'Pudong International Airport' },
  { id: 'haus-nowhere',     name: 'HAUS NOWHERE',                     category: 'shopping',   lngLat: [121.45809, 31.22039], checked: 'amap-fav', address: "Huaihai Middle Road 798-812" },
  { id: 'huxilao-noodles',  name: 'Huxilao Longtang Noodle House',    category: 'food',       lngLat: [121.47748, 31.23467], checked: 'amap-fav', address: "Guangdong Road 500, World Trade Tower F1" },
  { id: 'plaza-818',        name: '818 Plaza',                        category: 'shopping',   lngLat: [121.45634, 31.23304], checked: 'amap-fav', address: "Nanjing West Road 818" },
  { id: 'grand-opera',      name: 'Shanghai Grand Opera House',       category: 'sight',      lngLat: [121.46638, 31.18065], checked: 'amap-fav', address: "Yongzhan Road 1, West Bund" },
  { id: 'harmay-wukang',    name: 'HARMAY (Wukang Road)',             category: 'shopping',   lngLat: [121.43583, 31.21500], checked: 'amap-fav', address: "Wukang Road 55" },
  { id: 'harmay-xintiandi', name: 'HARMAY (Xintiandi)',               category: 'shopping',   lngLat: [121.47106, 31.22130], checked: 'amap-fav', address: "Huangpi South Road 380, Xintiandi" },
  { id: 'miniso-land',      name: 'MINISO LAND (CP Jing\'an)',        category: 'shopping',   lngLat: [121.44192, 31.22695], checked: 'amap-fav', address: "Yuyuan Road 78, by Jing'an Temple" },
  { id: 'starbucks-roastery', name: 'Starbucks Reserve Roastery',       category: 'food',       lngLat: [121.45786, 31.23233], checked: 'amap-fav', address: "Nanjing West Road 789" },
  { id: 'wild-animal-park', name: 'Shanghai Wild Animal Park',        category: 'attraction', lngLat: [121.71744, 31.05746], checked: 'amap-fav', address: "South 6th Highway 178, Pudong" },
  { id: 'west-bund-art-center', name: 'West Bund Art Center',             category: 'sight',      lngLat: [121.45745, 31.17247], checked: 'amap-fav', address: "Longteng Avenue 2763, West Bund" },
  { id: 'zuilu',            name: 'Zuilu (Maxdo Mall)',               category: 'food',       lngLat: [121.40049, 31.20702], checked: 'amap-fav', address: "Xingyi Road 8, Maxdo Shopping Mall F2" },
  { id: 'millennium-hongqiao', name: 'Millennium Hongqiao Hotel',        category: 'hotel',      lngLat: [121.38960, 31.19942], checked: 'amap-fav', address: "Yan'an West Road / Shuicheng South Road" }
];
