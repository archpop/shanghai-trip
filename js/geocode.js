/* Pin position check: looks up each pin's real WGS84 position (same system as the map)
   1) OpenStreetMap search (Nominatim, WGS84), limited to Shanghai, max 1 request per second
   2) Wikipedia article coordinates as a fallback. For places in China these usually come from
      Chinese maps in GCJ-02 (about 450 m off), so they are converted to WGS84 first.
   Runs once automatically for pins that have never been checked, and again from View > "Re-check pin positions".
   Pins you have dragged yourself and locked pins are never moved. Moved pins are saved like any edit ("Save file" to keep). */
(function () {
  var QUERIES = {   // search text for OpenStreetMap when there's no Wikipedia article (or it has no coordinates)
    'metropolo-ymca': ['YMCA Hotel, Xizang South Road, Shanghai', 'Metropolo YMCA Shanghai'],
    'matcha-wang': ['HAI550, Huaihai Middle Road, Shanghai', '550 Huaihai Middle Road, Shanghai'],
    'zhangyuan': ['Zhangyuan, Weihai Road, Shanghai', 'Zhang Garden, Jing an, Shanghai'],
    'zhapu-road': ['Zhapu Road, Hongkou, Shanghai'],
    'lushun-road': ['Lushun Road, Hongkou, Shanghai'],
    'nanbinjiang': ['Pudong South Riverside, Shanghai', 'Nanbinjiang, Pudong, Shanghai'],
    'anfu-road': ['Anfu Road, Xuhui, Shanghai'],
    'xiesanbao': ['Nanhui Road, Jing an, Shanghai'],
    'kerry-centre': ['Jing An Kerry Centre, Shanghai'],
    'north-bund': ['Shanghai Port International Cruise Terminal', 'North Bund, Hongkou, Shanghai'],
    'yuyuan-old-street': ['Yuyuan Old Street, Shanghai', 'Yu Garden, Shanghai'],
    'west-bund-museum': ['West Bund Museum, Shanghai'],
    'long-museum': ['Long Museum West Bund, Shanghai'],
    'xintiandi': ['Xintiandi, Shanghai']
  };
  var VIEWBOX = '120.85,31.88,122.2,30.67';
  var MAX_MOVE_KM = 12;     // ignore results this far from the current pin (probably a different place)
  var running = false;

  function getJSON(url) { return fetch(url, { headers: { 'Accept': 'application/json' } }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function km(a, b) {
    var R = 6371, dLat = (b[1] - a[1]) * Math.PI / 180, dLon = (b[0] - a[0]) * Math.PI / 180;
    var x = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[1] * Math.PI / 180) * Math.cos(b[1] * Math.PI / 180) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    return 2 * R * Math.asin(Math.sqrt(x));
  }

  // GCJ-02 (China map system, used by AMAP/Gaode) -> WGS84, iterative inverse of the standard offset.
  function gcjOffset(lng, lat) {
    var a = 6378245.0, ee = 0.00669342162296594323, PI = Math.PI, x = lng - 105, y = lat - 35;
    var dLat = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    dLat += (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3;
    dLat += (20 * Math.sin(y * PI) + 40 * Math.sin(y / 3 * PI)) * 2 / 3;
    dLat += (160 * Math.sin(y / 12 * PI) + 320 * Math.sin(y * PI / 30)) * 2 / 3;
    var dLng = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    dLng += (20 * Math.sin(6 * x * PI) + 20 * Math.sin(2 * x * PI)) * 2 / 3;
    dLng += (20 * Math.sin(x * PI) + 40 * Math.sin(x / 3 * PI)) * 2 / 3;
    dLng += (150 * Math.sin(x / 12 * PI) + 300 * Math.sin(x / 30 * PI)) * 2 / 3;
    var r = lat / 180 * PI, m = 1 - ee * Math.sin(r) * Math.sin(r), s = Math.sqrt(m);
    return [dLng * 180 / (a / s * Math.cos(r) * PI), dLat * 180 / ((a * (1 - ee)) / (m * s) * PI)];
  }
  function gcjToWgs(ll) {
    var w = [ll[0], ll[1]];
    for (var k = 0; k < 5; k++) { var d = gcjOffset(w[0], w[1]); w = [ll[0] - d[0], ll[1] - d[1]]; }
    return w;
  }

  function fromWiki(titles) {
    if (!titles || !titles.length) return Promise.resolve(null);
    return getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(titles[0]))
      .then(function (j) { return j.coordinates ? { lngLat: gcjToWgs([j.coordinates.lon, j.coordinates.lat]), src: 'wiki' } : fromWiki(titles.slice(1)); })
      .catch(function () { return fromWiki(titles.slice(1)); });
  }

  var lastOsm = 0;
  function fromOsm(queries) {
    if (!queries.length) return Promise.resolve(null);
    var wait = Math.max(0, lastOsm + 1100 - Date.now());
    return sleep(wait).then(function () {
      lastOsm = Date.now();
      return getJSON('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&accept-language=en&bounded=1&viewbox=' + VIEWBOX + '&q=' + encodeURIComponent(queries[0]));
    }).then(function (j) {
      return j && j[0] ? { lngLat: [+j[0].lon, +j[0].lat], src: 'osm' } : fromOsm(queries.slice(1));
    }).catch(function () { return fromOsm(queries.slice(1)); });
  }

  function locate(p) {
    var wiki = (window.TripPhotos && TripPhotos.wiki[p.id]) || [];
    var queries = (QUERIES[p.id] || []).concat([p.name + ', Shanghai']);
    return fromOsm(queries).then(function (r) { return r || fromWiki(wiki); });
  }

  function run(force) {
    if (running) return;
    running = true;
    var todo = Store.places().filter(function (p) { return !p.manual && !p.locked && (force || !p.checked); });
    var moved = 0, same = 0, missed = [], i = 0;
    var status = document.getElementById('status');
    function say(t) { if (status) status.textContent = t; }
    (function next() {
      if (i >= todo.length) {
        running = false;
        say(todo.length ? 'Pin positions checked: ' + moved + ' corrected' + (same ? ', ' + same + ' already right' : '') +
          (missed.length ? '. Not found (kept as is): ' + missed.join(', ') + '.' : '.') : '');
        Store.setUi({ geoChecked: true });
        return;
      }
      var p = todo[i++];
      say('Checking pin positions… ' + i + ' / ' + todo.length);
      locate(p).then(function (r) {
        if (r && km(p.lngLat, r.lngLat) <= MAX_MOVE_KM) {
          var ll = [Math.round(r.lngLat[0] * 1e5) / 1e5, Math.round(r.lngLat[1] * 1e5) / 1e5];
          if (km(p.lngLat, ll) > 0.02) moved++; else same++;
          Store.updatePlace(p.id, { lngLat: ll, checked: r.src });
        } else {
          missed.push(p.name);
          Store.updatePlace(p.id, { checked: 'not-found' });
        }
        next();
      });
    })();
  }

  TripMap.onMap(function () {
    var btn = document.getElementById('geo-recheck');
    if (btn) btn.addEventListener('click', function () { run(true); });
    if (Store.places().some(function (p) { return !p.manual && !p.locked && !p.checked; })) setTimeout(function () { run(false); }, 1500);
  });

  window.TripGeocode = { run: run, gcjToWgs: gcjToWgs };
})();
