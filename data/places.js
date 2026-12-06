/* Trip places, from "Provided Informaation/Shanghai Trip List.xlsx" (sheet "Pin List").
   The Excel list has names only, so coordinates were placed by hand and are approximate.
   2026-11-24: all pins converted from GCJ-02 (China/AMAP system, ~450 m shift) to WGS84, the map's system.
   checked: 'amap' = matched to the AMAP search result; 'gcj-fix' = hand position converted to WGS84.
   Drag a pin in the app to fix it, then use "Save file" to update this file.
   category: "sight" | "attraction" | "food" | "shopping" | "hotel" | "transport".
   placesVersion: bump this when the list is replaced, so browsers drop their older saved pins. */
window.TripData = window.TripData || {};
window.TripData.placesVersion = 'excel-2026-11-24-wgs84';
window.TripData.places = [
  { id: 'metropolo-ymca',   name: 'Metropolo YMCA',                  category: 'hotel',      lngLat: [121.47570, 31.22983], checked: 'amap', address: "Xizang South Road, People's Square" },
  { id: 'matcha-wang',      name: 'Matcha Wang',                     category: 'food',       lngLat: [121.46946, 31.22293], checked: 'gcj-fix', address: 'HAI550, Huaihai Middle Road 550' },
  { id: 'jingan-temple',    name: "Jing'an Temple",                  category: 'attraction', lngLat: [121.44142, 31.22442], checked: 'amap', address: '1686 Nanjing West Road' },
  { id: 'kerry-centre',     name: 'Jing An Kerry Centre',            category: 'shopping',   lngLat: [121.44510, 31.22738], checked: 'gcj-fix', address: '1515 Nanjing West Road' },
  { id: 'zhangyuan',        name: 'Zhangyuan',                       category: 'shopping',   lngLat: [121.45592, 31.23160], checked: 'gcj-fix', address: 'Weihai Road 590 (Shikumen lanes)' },
  { id: 'xintiandi',        name: 'Xintiandi (Christmas Market)',    category: 'attraction', lngLat: [121.47017, 31.22154], checked: 'gcj-fix', address: 'Taicang Road / Madang Road' },
  { id: 'disneyland',       name: 'Disneyland',                      category: 'attraction', lngLat: [121.66273, 31.14617], checked: 'gcj-fix', address: 'Shanghai Disney Resort, Pudong' },
  { id: 'the-bund',         name: 'The Bund',                        category: 'sight',      lngLat: [121.48529, 31.24005], checked: 'amap', address: 'Zhongshan East 1st Road' },
  { id: 'rockbund',         name: 'Rockbund',                        category: 'sight',      lngLat: [121.48220, 31.24516], checked: 'gcj-fix', address: 'Yuanmingyuan Road' },
  { id: 'union-church',     name: 'Union Church',                    category: 'sight',      lngLat: [121.48361, 31.24656], checked: 'gcj-fix', address: 'Suzhou Creek, by Waibaidu Bridge' },
  { id: 'waibaidu-bridge',  name: 'Waibaidu Bridge',                 category: 'sight',      lngLat: [121.48531, 31.24727], checked: 'gcj-fix', address: 'Garden Bridge, Suzhou Creek' },
  { id: 'zhapu-road',       name: 'Zha Pu Lu',                       category: 'food',       lngLat: [121.48371, 31.25046], checked: 'gcj-fix', address: 'Zhapu Road food street, Hongkou' },
  { id: 'old-millfun',      name: '1933 Old Millfun',                category: 'sight',      lngLat: [121.49354, 31.26398], checked: 'gcj-fix', address: '10 Shajing Road, Hongkou' },
  { id: 'lushun-road',      name: 'Lv Shun Lu',                      category: 'food',       lngLat: [121.49404, 31.25799], checked: 'gcj-fix', address: 'Lushun Road, Hongkou' },
  { id: 'north-bund',       name: 'North Bund',                      category: 'attraction', lngLat: [121.49455, 31.25199], checked: 'gcj-fix', address: 'North Bund riverside, Hongkou' },
  { id: 'lujiazui',         name: 'Lujiazui',                        category: 'sight',      lngLat: [121.49756, 31.24171], checked: 'gcj-fix', address: 'Pudong skyline' },
  { id: 'nanbinjiang',      name: 'Nanbinjiang',                     category: 'attraction', lngLat: [121.50057, 31.22502], checked: 'gcj-fix', address: 'Pudong south riverside (approximate)' },
  { id: 'yuyuan-old-street', name: 'Yuyuan Old Street',              category: 'shopping',   lngLat: [121.48552, 31.22848], checked: 'gcj-fix', address: 'Old Town, by Yu Garden' },
  { id: 'st-ignatius',      name: 'St. Ignatius Cathedral',          category: 'sight',      lngLat: [121.42927, 31.19227], checked: 'gcj-fix', address: 'Xujiahui' },
  { id: 'wukang-mansion',   name: 'Wukang Mansion',                  category: 'sight',      lngLat: [121.43197, 31.20667], checked: 'gcj-fix', address: 'Wukang Road / Huaihai Middle Road' },
  { id: 'anfu-road',        name: 'An Fu Lu',                        category: 'shopping',   lngLat: [121.43738, 31.21937], checked: 'gcj-fix', address: 'Anfu Road, Former French Concession' },
  { id: 'china-art-museum', name: 'China Art Museum',                category: 'sight',      lngLat: [121.48903, 31.18801], checked: 'gcj-fix', address: 'Shangnan Road, Pudong' },
  { id: 'expo-museum',      name: 'World Expo Museum',               category: 'sight',      lngLat: [121.48351, 31.19699], checked: 'gcj-fix', address: 'Mengzi Road 818' },
  { id: 'longhua-temple',   name: 'Longhua Temple',                  category: 'attraction', lngLat: [121.44520, 31.17920], checked: 'gcj-fix', address: '2853 Longhua Road' },
  { id: 'west-bund-museum', name: 'West Bund Museum',                category: 'sight',      lngLat: [121.45944, 31.18293], checked: 'gcj-fix', address: 'Longteng Avenue, West Bund' },
  { id: 'long-museum',      name: 'Long Museum',                     category: 'sight',      lngLat: [121.45473, 31.17592], checked: 'gcj-fix', address: 'Longteng Avenue 3398, West Bund' },
  { id: 'nanjing-road',     name: 'Nanjing Rd.',                     category: 'shopping',   lngLat: [121.47348, 31.23694], checked: 'gcj-fix', address: 'Nanjing Road pedestrian street' },
  { id: 'natural-history',  name: 'Shanghai Natural History Museum', category: 'sight',      lngLat: [121.45542, 31.23839], checked: 'gcj-fix', address: 'Beijing West Road 510' },
  { id: 'xiesanbao',        name: 'Xiesanbao',                       category: 'food',       lngLat: [121.45743, 31.23390], checked: 'gcj-fix', address: 'Nanhui Road 72 Long' },
  { id: 'pvg',              name: 'PVG',                             category: 'transport',  lngLat: [121.80100, 31.14640], checked: 'gcj-fix', address: 'Pudong International Airport' }
];
