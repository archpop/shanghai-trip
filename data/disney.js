/* Shanghai Disneyland: park outline, lands and attractions for the Disneyland tab (js/disney.js).
   Positions: AMAP listing of each attraction, 2026-12-23, converted to WGS84 (locked: true). Those AMAP does not list by name keep their
   OpenStreetMap position of 2026-11-24 (locked: false). Not Disney artwork or official data.
   height: minimum rider height in cm (0 = none). thrill: 0 show/walk, 1 gentle ... 5 big coaster.
   wait: typical standby wait in minutes on a normal day (rough guide, check the official app on the day).
   dur: minutes for the experience itself (ride + preshow / show length).
   dpa: true = sold as Disney Premier Access (paid skip-the-line). Heights and DPA list checked against
   shanghaidisneyresort.com, bykido.com and trip.com guides (2026). Things change: check the official app.
   type: coaster | ride | dark | water | spin | show | walk | play | meet */
window.TripData = window.TripData || {};
window.TripData.disney = {
  name: 'Shanghai Disneyland',
  entrance: [121.65790, 31.14300],
  view: { center: [121.65590, 31.14640], zoom: 16.3, pitch: 40, bearing: -20 },
  hours: { open: '08:30', close: '20:30' },
  walkKmh: 3.5,      // walking speed in the park (crowds, strollers)
  walkFactor: 1.4,   // paths are not straight lines
  lands: [
    { id: 'mickey',   name: 'Mickey Avenue',          color: '#b4553a', label: [121.65880, 31.14370] },
    { id: 'gardens',  name: 'Gardens of Imagination', color: '#6f8a3a', label: [121.65610, 31.14395] },
    { id: 'fantasy',  name: 'Fantasyland',            color: '#8c5a9e', label: [121.65380, 31.14690] },
    { id: 'zootopia', name: 'Zootopia',               color: '#3f7f8c', label: [121.65440, 31.14935] },
    { id: 'treasure', name: 'Treasure Cove',          color: '#2f5f8f', label: [121.65850, 31.14890] },
    { id: 'adventure',name: 'Adventure Isle',         color: '#4d7a45', label: [121.66050, 31.14470] },
    { id: 'toystory', name: 'Toy Story Land',         color: '#c47d1e', label: [121.65160, 31.14540] },
    { id: 'tomorrow', name: 'Tomorrowland',           color: '#4a5f9c', label: [121.65270, 31.14355] }
  ],
  attractions: [
    // Tomorrowland
    { id: 'tron',        name: 'TRON Lightcycle Power Run',        zh: '创极速光轮',       land: 'tomorrow', type: 'coaster', lngLat: [121.65235, 31.14402], locked: true, height: 122, thrill: 5, wait: 70, dur: 3,  dpa: true,  note: 'Fastest coaster in the park; you ride leaning forward on a lightcycle. Single rider line often available.' },
    { id: 'jet-packs',   name: 'Jet Packs',                         zh: '喷气背包飞行器',   land: 'tomorrow', type: 'spin',    lngLat: [121.65443, 31.14367], locked: true, height: 112, thrill: 3, wait: 30, dur: 3,  dpa: false, note: 'Spinner you steer up and down; feet dangle.' },
    { id: 'buzz',        name: 'Buzz Lightyear Planet Rescue',      zh: '巴斯光年星际营救', land: 'tomorrow', type: 'dark',    lngLat: [121.65336, 31.14314], locked: true, height: 0,   thrill: 1, wait: 30, dur: 5,  dpa: true,  note: 'Shooting dark ride with handheld blasters. Good for all ages.' },
    { id: 'stitch',      name: 'Stitch Encounter',                  zh: '太空幸会史迪奇',   land: 'tomorrow', type: 'show',    lngLat: [121.65410, 31.14338], locked: true, height: 0,   thrill: 0, wait: 15, dur: 15, dpa: false, note: 'Live chat with Stitch (Mandarin). Indoor, a good rest stop.' },
    { id: 'launch-bay',  name: 'Star Wars Launch Bay',              zh: '星球大战远征基地', land: 'tomorrow', type: 'meet',    lngLat: [121.65241, 31.14266], locked: false, height: 0,   thrill: 0, wait: 10, dur: 20, dpa: false, note: 'Exhibits and character meets. Check the app: opening varies.' },
    // Gardens of Imagination
    { id: 'dumbo',       name: 'Dumbo the Flying Elephant',         zh: '小飞象',           land: 'gardens',  type: 'spin',    lngLat: [121.65550, 31.14478], locked: true, height: 0,   thrill: 1, wait: 25, dur: 2,  dpa: true,  note: 'Classic flying spinner. Lines are long for a short ride.' },
    { id: 'carousel',    name: 'Fantasia Carousel',                 zh: '幻想曲旋转木马',   land: 'gardens',  type: 'ride',    lngLat: [121.65702, 31.14474], locked: true, height: 0,   thrill: 1, wait: 10, dur: 3,  dpa: false, note: 'Gentle carousel; usually a short wait.' },
    { id: 'twelve',      name: 'Garden of the Twelve Friends',      zh: '十二朋友园',       land: 'gardens',  type: 'walk',    lngLat: [121.65670, 31.14515], locked: true, height: 0,   thrill: 0, wait: 0,  dur: 15, dpa: false, note: 'Mosaics of the Chinese zodiac as Disney/Pixar characters. Free walk.' },
    { id: 'marvel',      name: 'Marvel Universe',                   zh: '漫威英雄总部',     land: 'gardens',  type: 'meet',    lngLat: [121.65443, 31.14464], locked: true, height: 0,   thrill: 0, wait: 15, dur: 20, dpa: false, note: 'Marvel exhibits and hero meets, indoors.' },
    { id: 'castle-walk', name: '"Once Upon a Time" Adventure',      zh: '漫游童话时光',     land: 'fantasy',  type: 'walk',    lngLat: [121.65519, 31.14579], locked: true, height: 0,   thrill: 0, wait: 15, dur: 15, dpa: false, note: 'Walk-through inside the castle.' },
    // Fantasyland
    { id: 'mine-train',  name: 'Seven Dwarfs Mine Train',           zh: '七个小矮人矿山车', land: 'fantasy',  type: 'coaster', lngLat: [121.65548, 31.14729], locked: true, height: 97,  thrill: 3, wait: 60, dur: 3,  dpa: true,  note: 'Family coaster with swinging cars. Good first coaster.' },
    { id: 'peter-pan',   name: "Peter Pan's Flight",                zh: '小飞侠天空奇遇',   land: 'fantasy',  type: 'dark',    lngLat: [121.65366, 31.14538], locked: true, height: 81,  thrill: 1, wait: 60, dur: 3,  dpa: true,  note: 'Flying ship dark ride over London. Long lines all day: go early or buy DPA.' },
    { id: 'pooh',        name: 'The Many Adventures of Winnie the Pooh', zh: '小熊维尼历险记', land: 'fantasy', type: 'dark', lngLat: [121.65440, 31.14779], locked: true, height: 0,   thrill: 1, wait: 30, dur: 4,  dpa: true,  note: 'Gentle hunny-pot dark ride.' },
    { id: 'hunny-spin',  name: 'Hunny Pot Spin',                    zh: '旋转疯蜜罐',       land: 'fantasy',  type: 'spin',    lngLat: [121.65444, 31.14750], locked: true, height: 0,   thrill: 2, wait: 20, dur: 2,  dpa: false, note: 'Teacup-style spinner: you control how fast you spin.' },
    { id: 'crystal',     name: 'Voyage to the Crystal Grotto',      zh: '晶彩奇航',         land: 'fantasy',  type: 'water',   lngLat: [121.65423, 31.14591], locked: true, height: 0,   thrill: 1, wait: 30, dur: 10, dpa: true,  note: 'Boat ride under the castle past fountain scenes.' },
    { id: 'alice',       name: 'Alice in Wonderland Maze',          zh: '爱丽丝梦游仙境迷宫', land: 'fantasy', type: 'walk',   lngLat: [121.65575, 31.14644], locked: true, height: 0,   thrill: 0, wait: 10, dur: 20, dpa: false, note: 'Hedge maze; Mad Hatter\'s Tea Party spinner is inside.' },
    { id: 'frozen',      name: 'Frozen: A Sing-Along Celebration',  zh: '冰雪奇缘：欢唱盛会', land: 'fantasy', type: 'show',  lngLat: [121.65328, 31.14676], locked: true, height: 0,   thrill: 0, wait: 20, dur: 30, dpa: true,  note: 'Indoor show at the Evergreen Playhouse. Set show times: check the app.' },
    // Zootopia
    { id: 'zootopia',    name: 'Zootopia: Hot Pursuit',             zh: '疯狂动物城：热力追踪', land: 'zootopia', type: 'dark', lngLat: [121.65526, 31.14886], locked: false, height: 81,  thrill: 2, wait: 80, dur: 6,  dpa: true,  note: 'Newest big ride (2023), trackless chase through the city. Usually the longest wait: do it first or buy DPA.' },
    { id: 'zoo-live',    name: 'Zootopia Come Alive',               zh: '迪士尼疯狂动物城生活秀', land: 'zootopia', type: 'show', lngLat: [121.65533, 31.14825], locked: false, height: 0, thrill: 0, wait: 0,  dur: 20, dpa: false, note: 'Street show and character meets around the land.' },
    // Treasure Cove
    { id: 'pirates',     name: 'Pirates of the Caribbean: Battle for the Sunken Treasure', zh: '加勒比海盗：沉落宝藏之战', land: 'treasure', type: 'water', lngLat: [121.65744, 31.14770], locked: true, height: 81, thrill: 2, wait: 35, dur: 10, dpa: true, note: 'Boat ride with huge screens and effects. Rated one of the best rides in any Disney park.' },
    { id: 'eye-storm',   name: "Eye of the Storm: Captain Jack's Stunt Spectacular", zh: '风暴来临：杰克船长之惊天特技大冒险', land: 'treasure', type: 'show', lngLat: [121.65951, 31.14770], locked: false, height: 0, thrill: 0, wait: 20, dur: 30, dpa: true, note: 'Indoor stunt show at the Fandango Theater. Set show times.' },
    { id: 'canoes',      name: 'Explorer Canoes',                   zh: '探险家独木舟',     land: 'treasure', type: 'water',   lngLat: [121.65790, 31.14599], locked: true, height: 0,   thrill: 1, wait: 20, dur: 15, dpa: false, note: 'You paddle yourself around the lake. Daytime only, closes in bad weather.' },
    { id: 'sirens',      name: "Siren's Revenge",                   zh: '探秘海妖复仇号',   land: 'treasure', type: 'play',    lngLat: [121.65862, 31.14711], locked: false, height: 0,   thrill: 0, wait: 0,  dur: 15, dpa: false, note: 'Pirate ship to explore, with water cannons.' },
    { id: 'shipwreck',   name: 'Shipwreck Shore',                   zh: '船奇戏水滩',       land: 'treasure', type: 'play',    lngLat: [121.65759, 31.14715], locked: true, height: 0,   thrill: 0, wait: 0,  dur: 20, dpa: false, note: 'Kids splash play area (bring a change of clothes).' },
    // Adventure Isle
    { id: 'rapids',      name: 'Roaring Rapids',                    zh: '雷鸣山漂流',       land: 'adventure',type: 'water',   lngLat: [121.65887, 31.14502], locked: true, height: 107, thrill: 3, wait: 50, dur: 8,  dpa: true,  note: 'River raft with a big drop. You WILL get wet: ponchos sold nearby.' },
    { id: 'soaring',     name: 'Soaring Over the Horizon',          zh: '翱翔·飞越地平线',  land: 'adventure',type: 'ride',    lngLat: [121.66113, 31.14559], locked: true, height: 102, thrill: 2, wait: 60, dur: 10, dpa: true,  note: 'Hang-glider flight over world landmarks on a giant dome screen.' },
    { id: 'camp',        name: 'Challenge Trails at Camp Discovery',zh: '古迹探索营 绳索挑战道', land: 'adventure', type: 'play', lngLat: [121.65954, 31.14594], locked: true, height: 122, thrill: 3, wait: 30, dur: 25, dpa: true,  note: 'Rope course on cliffs with a harness. Closed shoes needed.' },
    { id: 'tarzan',      name: 'Tarzan: Call of the Jungle',        zh: '人猿泰山：丛林的呼唤', land: 'adventure', type: 'show', lngLat: [121.66084, 31.14660], locked: false, height: 0, thrill: 0, wait: 15, dur: 30, dpa: false, note: 'Acrobatics show. Set show times.' },
    // Toy Story Land
    { id: 'rex',         name: "Rex's Racer",                       zh: '抱抱龙冲天赛车',   land: 'toystory', type: 'coaster', lngLat: [121.65218, 31.14555], locked: true, height: 120, thrill: 4, wait: 45, dur: 2,  dpa: true,  note: 'Half-pipe shuttle coaster: back and forth up a tall U-shaped track.' },
    { id: 'slinky',      name: 'Slinky Dog Spin',                   zh: '弹簧狗团团转',     land: 'toystory', type: 'spin',    lngLat: [121.65283, 31.14562], locked: true, height: 0,   thrill: 1, wait: 30, dur: 2,  dpa: false, note: 'Gentle spinning ride for small kids.' },
    { id: 'woody',       name: "Woody's Roundup",                   zh: '胡迪牛仔嘉年华',   land: 'toystory', type: 'spin',    lngLat: [121.65307, 31.14624], locked: true, height: 81,  thrill: 2, wait: 25, dur: 2,  dpa: true,  note: 'Whip-style ride pulled by toy horses.' },
    // Mickey Avenue & castle shows
    { id: 'minnie',      name: 'Meet Minnie Mouse',                 zh: '认识米妮',         land: 'mickey',   type: 'meet',    lngLat: [121.65774, 31.14400], locked: false, height: 0,   thrill: 0, wait: 30, dur: 5,  dpa: false, note: 'Character meet and photo.' },
    { id: 'parade',      name: "Mickey's Storybook Express",        zh: '米奇童话专列',     land: 'mickey',   type: 'show',    lngLat: [121.65637, 31.14483], locked: true, height: 0,   thrill: 0, wait: 20, dur: 25, dpa: true,  note: 'Daytime parade. Find a spot 20 to 30 minutes early. Times in the app.' },
    { id: 'fanfare',     name: 'Golden Fairytale Fanfare',          zh: '金色童话盛典',     land: 'gardens',  type: 'show',    lngLat: [121.65563, 31.14546], locked: false, height: 0,   thrill: 0, wait: 10, dur: 25, dpa: false, note: 'Stage show in front of the castle.' },
    { id: 'illuminate',  name: 'ILLUMINATE! A Nighttime Celebration', zh: '点亮奇梦：夜光幻影秀', land: 'gardens', type: 'show', lngLat: [121.65554, 31.14557], locked: false, height: 0, thrill: 0, wait: 45, dur: 20, dpa: true, note: 'Castle projections and fireworks at closing. Watch from the hub in front of the castle; arrive 45 min early.' }
  ],
  // Park outline (OpenStreetMap way 494725605), simplified.
  outline: [[121.65652,31.14354],[121.65591,31.14358],[121.65543,31.14315],[121.65575,31.14281],[121.65541,31.14259],[121.65521,31.14272],[121.65529,31.14298],[121.65519,31.1432],[121.65498,31.14332],[121.65470,31.1433],[121.65444,31.14308],[121.65404,31.14273],[121.65366,31.14249],[121.65249,31.14192],[121.65198,31.14241],[121.65159,31.14289],[121.65131,31.14333],[121.65108,31.14381],[121.65083,31.14449],[121.65102,31.14467],[121.65070,31.14492],[121.65051,31.14513],[121.65007,31.1463],[121.64987,31.14664],[121.64973,31.14699],[121.64974,31.14744],[121.64983,31.14788],[121.64999,31.14829],[121.65018,31.14863],[121.65046,31.14899],[121.6509,31.14939],[121.65128,31.14964],[121.65182,31.1499],[121.65226,31.15004],[121.65273,31.15012],[121.65413,31.15032],[121.6556,31.15053],[121.65577,31.1504],[121.65723,31.15059],[121.65742,31.15049],[121.65771,31.15027],[121.65812,31.15036],[121.65819,31.15003],[121.65967,31.15024],[121.66116,31.15046],[121.66144,31.15015],[121.66171,31.14982],[121.66185,31.14946],[121.66199,31.14872],[121.66218,31.14775],[121.66234,31.14697],[121.66249,31.1462],[121.66261,31.14556],[121.66246,31.1454],[121.66232,31.14531],[121.66202,31.14527],[121.66191,31.14509],[121.66105,31.14508],[121.65923,31.144],[121.65925,31.14348],[121.65908,31.14364],[121.65883,31.14353],[121.65838,31.14308],[121.65799,31.14276],[121.6578,31.14261],[121.6576,31.14267],[121.65734,31.14256],[121.65726,31.14259],[121.65749,31.14278],[121.6573,31.14296],[121.65717,31.14315],[121.65698,31.14323],[121.6568,31.14344],[121.65653,31.14328],[121.65643,31.14338],[121.65652,31.14354]]
};
