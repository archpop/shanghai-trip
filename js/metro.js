/* Metro (subway) for the trip map: station + line layer on the map, a journey planner over the network,
   and the "Transport" tab with a transport plan for every leg of the Plan tab.
   Data: data/metro.js (OpenStreetMap) and data/metro-exits.js (numbered entrances: Amap and OpenStreetMap). No routing service: times are estimates from the network.
   Public API (used by js/plan.js):
     TripMetro.route(fromLngLat, toLngLat) -> { mode: 'walk'|'subway'|'train', total, steps, transfers, fare, km, ... }
     TripMetro.nearest(lngLat, n) -> [{ st, m, min }]
     TripMetro.stepsHtml(route), TripMetro.badge(lineId), TripMetro.legFeatures(route, color) */
(function () {
  var D = window.TripData && window.TripData.metro;
  if (!D) return;
  var U = window.TripUI;

  // ---------- Network ----------
  var ST = D.stations.map(function (s, i) { return { i: i, zh: s[0], en: s[1], lngLat: [s[2], s[3]], lines: [], exits: [] }; });
  // Numbered entrances / exits, by Chinese station name: { "静安寺": [["1", lng, lat], ...] }
  var EX = (window.TripData.metroExits || {}).stations || {};
  ST.forEach(function (s) { s.exits = (EX[s.zh] || []).map(function (e) { return { no: e[0], lngLat: [e[1], e[2]], st: s }; }); });
  function full(s) { return s.en + ' (' + s.zh + ')'; }
  // "Exit 3", or for exits named by direction "Northwest exit (西北口)"
  var DIR = { '东': 'East', '南': 'South', '西': 'West', '北': 'North', '东南': 'Southeast', '东北': 'Northeast', '西南': 'Southwest', '西北': 'Northwest' };
  function exitLabel(e) {
    var m = /^([东南西北]+)(\d*)$/.exec(e.no);
    return m && DIR[m[1]] ? DIR[m[1]] + (m[2] ? ' ' + m[2] : '') + ' exit (' + e.no + '口)' : 'Exit ' + e.no;
  }
  // The entrance of a station closest to a point (null when its entrances are not known).
  function nearestExit(s, ll) {
    var best = null, bd = Infinity;
    s.exits.forEach(function (e) { var d = hav(ll, e.lngLat); if (d < bd) { bd = d; best = e; } });
    return best;
  }
  // Walks start and end at the closest entrance, or at the station centre when none is known.
  function doorOf(s, ll) { var e = nearestExit(s, ll); return e ? e.lngLat : s.lngLat; }
  function doorKm(s, ll) { return hav(ll, doorOf(s, ll)); }
  var LINES = D.lines.map(function (l, k) { return { k: k, id: l.id, name: l.name, short: l.short, colour: l.colour, kind: l.kind, seqs: l.seqs }; });
  var LINE = {}; LINES.forEach(function (l) { LINE[l.id] = l; });
  var adj = ST.map(function () { return []; });     // adj[i] = [{ to, k (line index), min, km }]

  function hav(a, b) {
    var R = 6371, r = Math.PI / 180, dLat = (b[1] - a[1]) * r, dLng = (b[0] - a[0]) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  // in-train minutes between two neighbouring stations (track ~1.15 x straight line)
  function rideMin(l, km) {
    if (l.kind === 'maglev') return 8;                         // Longyang Rd - Pudong Airport, about 8 min
    if (l.kind === 'rail') return km * 1.15 / 100 * 60 + 1;    // Airport Link, about 100 km/h average
    return Math.max(1.6, km * 1.15 / 38 * 60 + 0.6);           // metro ~38 km/h plus dwell
  }
  LINES.forEach(function (l) {
    l.seqs.forEach(function (seq) {
      for (var j = 0; j < seq.length; j++) {
        var s = ST[seq[j]];
        if (s.lines.indexOf(l.id) < 0) s.lines.push(l.id);
        if (j === 0) continue;
        var a = seq[j - 1], b = seq[j];
        if (adj[a].some(function (e) { return e.to === b && e.k === l.k; })) continue;
        var km = hav(ST[a].lngLat, ST[b].lngLat), min = rideMin(l, km);
        adj[a].push({ to: b, k: l.k, min: min, km: km * 1.15 });
        adj[b].push({ to: a, k: l.k, min: min, km: km * 1.15 });
      }
    });
  });

  var LIVE = ST.filter(function (s) { return s.lines.length; });   // stations served by at least one line

  // ---------- Preferences ----------
  // fast: least time. fewer: avoid changing lines. walk: less walking (stations further away count extra).
  var PREFS = {
    fast:  { label: 'Fastest',        transfer: 0,  walkW: 1,   reach: 1.5 },
    fewer: { label: 'Fewer changes',  transfer: 12, walkW: 1,   reach: 1.8 },
    walk:  { label: 'Less walking',   transfer: 0,  walkW: 2.2, reach: 1.2 }
  };
  var WALK_KMH = 4.5, DETOUR = 1.25;
  var WAIT = { metro: 4, rail: 8, maglev: 9 };     // walk in, ticket gate, wait for the train
  var CHANGE = 5, EXIT = 2;                         // change platforms (plus WAIT of the next line); leave the station
  function pref() { var p = (window.Store && Store.ui().metroPref) || 'fast'; return PREFS[p] ? p : 'fast'; }
  function walkMin(km) { return km * DETOUR / WALK_KMH * 60; }

  function nearest(ll, n, maxKm) {
    var list = LIVE.map(function (s) { return { st: s, km: doorKm(s, ll) }; }).sort(function (a, b) { return a.km - b.km; });
    var out = list.filter(function (x, j) { return j < (n || 3) && (maxKm == null || x.km <= maxKm || j === 0); });
    return out.map(function (x) { return { st: x.st, m: Math.round(x.km * DETOUR * 1000), min: Math.max(1, Math.round(walkMin(x.km))) }; });
  }

  // tiny binary heap for Dijkstra
  function Heap() { this.a = []; }
  Heap.prototype.push = function (n) { var a = this.a; a.push(n); var i = a.length - 1; while (i) { var p = (i - 1) >> 1; if (a[p].c <= a[i].c) break; var t = a[p]; a[p] = a[i]; a[i] = t; i = p; } };
  Heap.prototype.pop = function () {
    var a = this.a, top = a[0], last = a.pop();
    if (a.length) { a[0] = last; var i = 0; for (;;) { var l = 2 * i + 1, r = l + 1, m = i; if (l < a.length && a[l].c < a[m].c) m = l; if (r < a.length && a[r].c < a[m].c) m = r; if (m === i) break; var t = a[m]; a[m] = a[i]; a[i] = t; i = m; } }
    return top;
  };

  var cache = {};
  function route(from, to, prefId) {
    prefId = prefId || pref();
    var key = from.join(',') + '|' + to.join(',') + '|' + prefId;
    if (cache[key]) return cache[key];
    var P = PREFS[prefId];
    var direct = hav(from, to), walkOnly = walkMin(direct);
    var res = { km: direct * DETOUR, walkOnly: Math.round(walkOnly) };
    var origins = nearest(from, 4, P.reach), dests = nearest(to, 4, P.reach);
    var destAt = {}; dests.forEach(function (d) { destAt[d.st.i] = d; });

    // state = station * 64 + line (64 = "not on a train yet")
    var NL = 64, best = {}, prev = {}, h = new Heap();
    origins.forEach(function (o) {
      var walk = walkMin(doorKm(o.st, from));
      ST[o.st.i].lines.forEach(function (id) {
        var l = LINE[id], s = o.st.i * NL + l.k, c = walk * P.walkW + WAIT[l.kind];
        if (best[s] == null || c < best[s]) { best[s] = c; prev[s] = { start: o.st.i, walk: walk }; h.push({ s: s, c: c }); }
      });
    });
    var goal = null, goalCost = Infinity;
    while (h.a.length) {
      var n = h.pop(); if (n.c > best[n.s] || n.c >= goalCost) continue;
      var si = Math.floor(n.s / NL), k = n.s % NL;
      var d = destAt[si];
      if (d) { var gc = n.c + walkMin(doorKm(ST[si], to)) * P.walkW + EXIT; if (gc < goalCost) { goalCost = gc; goal = n.s; } }
      adj[si].forEach(function (e) {   // ride on
        if (e.k !== k) return;
        var s2 = e.to * NL + k, c2 = n.c + e.min;
        if (best[s2] == null || c2 < best[s2]) { best[s2] = c2; prev[s2] = { from: n.s, km: e.km }; h.push({ s: s2, c: c2 }); }
      });
      ST[si].lines.forEach(function (id) {   // change line here
        var l = LINE[id]; if (l.k === k) return;
        var s2 = si * NL + l.k, c2 = n.c + CHANGE + WAIT[l.kind] - 1 + P.transfer;
        if (best[s2] == null || c2 < best[s2]) { best[s2] = c2; prev[s2] = { from: n.s, change: true }; h.push({ s: s2, c: c2 }); }
      });
    }

    var steps = [];
    if (goal != null) {
      // walk back the chain into ride segments
      var chain = [], s = goal;
      while (prev[s] && prev[s].from != null) { chain.unshift({ s: s, p: prev[s] }); s = prev[s].from; }
      var startSt = Math.floor(s / NL), walkIn = prev[s].walk;
      steps.push({ type: 'walk', to: ST[startSt], min: walkIn, m: walkIn / 60 * WALK_KMH * 1000, coords: [from, doorOf(ST[startSt], from), ST[startSt].lngLat], door: nearestExit(ST[startSt], from) });
      var seg = null;
      function open(stIdx, k) { seg = { type: 'ride', line: LINES[k], from: ST[stIdx], to: ST[stIdx], stops: 0, min: 0, km: 0, coords: [ST[stIdx].lngLat], path: [stIdx] }; }
      open(startSt, s % NL);
      chain.forEach(function (c) {
        var si = Math.floor(c.s / NL), k = c.s % NL;
        if (c.p.change) { steps.push(seg); steps.push({ type: 'change', at: ST[si], min: CHANGE + WAIT[LINES[k].kind] - 1 }); open(si, k); return; }
        var e = adj[seg.to.i].filter(function (x) { return x.to === si && x.k === k; })[0];
        seg.to = ST[si]; seg.stops++; seg.min += e ? e.min : 2; seg.km += c.p.km; seg.coords.push(ST[si].lngLat); seg.path.push(si);
      });
      steps.push(seg);
      var endSt = Math.floor(goal / NL), walkOut = walkMin(doorKm(ST[endSt], to));
      steps.push({ type: 'walk', from: ST[endSt], min: walkOut, m: walkOut / 60 * WALK_KMH * 1000, coords: [ST[endSt].lngLat, doorOf(ST[endSt], to), to], exit: EXIT, door: nearestExit(ST[endSt], to) });
      // first wait is part of the trip time
      steps.forEach(function (st, j) { if (st.type === 'ride') st.wait = j === 1 ? WAIT[st.line.kind] : 0; });
      steps.forEach(function (st) { if (st.type === 'ride') st.toward = toward(st); });
    }
    var rides = steps.filter(function (x) { return x.type === 'ride'; });
    var total = Math.round(steps.reduce(function (t, x) { return t + x.min + (x.wait || 0) + (x.exit || 0); }, 0));
    var walkKm = steps.filter(function (x) { return x.type === 'walk'; }).reduce(function (t, x) { return t + x.m / 1000; }, 0);
    // walk the whole way when the metro saves little (or nothing was found)
    var walkIt = !rides.length || walkOnly <= 20 || walkOnly <= total + 4 || rides.every(function (r) { return r.stops === 0; });
    if (walkIt) {
      res.mode = 'walk'; res.total = Math.max(1, Math.round(walkOnly));
      res.steps = [{ type: 'walk', min: walkOnly, m: direct * DETOUR * 1000, coords: [from, to], whole: true }];
      res.transfers = 0; res.fare = 0; res.walkKm = direct * DETOUR; res.metroAlt = rides.length ? total : null;
    } else {
      res.mode = rides.some(function (r) { return r.line.kind !== 'metro'; }) ? 'train' : 'subway';
      res.total = total; res.steps = steps; res.transfers = rides.length - 1; res.walkKm = walkKm;
      res.fare = fare(rides); res.lines = rides.map(function (r) { return r.line.id; });
    }
    cache[key] = res;
    return res;
  }

  // Which way the train runs: the terminal in that direction (or the next station on a loop line).
  function toward(seg) {
    var l = seg.line, a = seg.path[0], b = seg.path[1];
    if (b == null) return '';
    for (var q = 0; q < l.seqs.length; q++) {
      var seq = l.seqs[q], ia = seq.indexOf(a), ib = seq.indexOf(b);
      if (ia < 0 || ib < 0) continue;
      var loop = seq[0] === seq[seq.length - 1];
      if (loop) return 'via ' + ST[b].en;
      return ST[ib > ia ? seq[seq.length - 1] : seq[0]].en;
    }
    return '';
  }

  // Shanghai metro fare by distance travelled: 3 yuan to 6 km, 4 yuan to 16 km, then +1 yuan per 10 km.
  // Maglev single 50 yuan (40 with a same-day air ticket). Airport Link has its own fare (not added).
  function fare(rides) {
    var km = 0, extra = 0, unknown = false;
    rides.forEach(function (r) { if (r.line.kind === 'metro') km += r.km; else if (r.line.kind === 'maglev') extra += 50; else unknown = true; });
    var f = km <= 0 ? 0 : km <= 6 ? 3 : km <= 16 ? 4 : 4 + Math.ceil((km - 16) / 10);
    return { yuan: f + extra, partial: unknown };
  }

  // ---------- HTML helpers ----------
  function badge(id, small) {
    var l = LINE[id]; if (!l) return '';
    return '<span class="mline' + (small ? ' mline--s' : '') + (l.short.length > 2 ? ' mline--w' : '') + '" style="--ml:' + l.colour + '" title="' + U.esc(l.name) + '">' + U.esc(l.short) + '</span>';
  }
  function exitChip(e) { return '<span class="mexit">' + U.esc(exitLabel(e)) + '</span>'; }
  function fmtM(m) { return m < 1000 ? Math.max(50, Math.round(m / 50) * 50) + ' m' : (m / 1000).toFixed(1) + ' km'; }
  function mins(x) { return Math.max(1, Math.round(x)) + ' min'; }
  function summaryHtml(r) {
    if (r.mode === 'walk') return '<span class="mwalk">Walk</span>';
    return r.steps.filter(function (x) { return x.type === 'ride'; }).map(function (x) { return badge(x.line.id, true); }).join('<span class="marr">›</span>');
  }
  function stepsHtml(r, toName) {
    if (r.mode === 'walk') return '<ol class="msteps"><li class="ms ms--walk"><b>Walk ' + fmtM(r.steps[0].m) + '</b> · ' + mins(r.steps[0].min) + (toName ? ' to ' + U.esc(toName) : '') +
      (r.metroAlt ? '<div class="ms__sub">Metro would take about ' + mins(r.metroAlt) + ' door to door.</div>' : '') + '</li></ol>';
    return '<ol class="msteps">' + r.steps.map(function (x, j) {
      if (x.type === 'walk' && j === 0) return '<li class="ms ms--walk">Walk ' + fmtM(x.m) + ' · ' + mins(x.min) + ' to <b>' + U.esc(x.to.en) + '</b> <span class="zh">(' + U.esc(x.to.zh) + ')</span> station' + (x.door ? ', enter at ' + exitChip(x.door) : '') + '</li>';
      if (x.type === 'walk') return '<li class="ms ms--walk">' + (x.door ? 'Leave by ' + exitChip(x.door) + ' and walk ' : 'Exit and walk ') + fmtM(x.m) + ' · ' + mins(x.min) + (toName ? ' to ' + U.esc(toName) : '') + '</li>';
      if (x.type === 'change') return '<li class="ms ms--change">Change at ' + U.esc(full(x.at)) + ' · about ' + mins(x.min) + '</li>';
      return '<li class="ms ms--ride" style="--ml:' + x.line.colour + '">' + badge(x.line.id) + ' <b>' + U.esc(x.line.name) + '</b>' + (x.toward ? ' toward ' + U.esc(x.toward) : '') +
        '<div class="ms__sub">' + x.stops + ' stop' + (x.stops === 1 ? '' : 's') + ' · ' + mins(x.min) + (x.wait ? ' + ~' + x.wait + ' min to board' : '') + ' · get off at <b>' + U.esc(x.to.en) + '</b> <span class="zh">(' + U.esc(x.to.zh) + ')</span></div></li>';
    }).join('') + '</ol>';
  }
  function fareText(r) { return r.fare && r.fare.yuan ? '¥' + r.fare.yuan + (r.fare.partial ? '+' : '') : ''; }

  // GeoJSON pieces for drawing a leg along the network (used by plan.js and the leg highlight)
  function legFeatures(r, color) {
    return r.steps.filter(function (x) { return x.coords; }).map(function (x) {
      var mode = x.type === 'walk' ? 'walk' : (x.line.kind === 'metro' ? 'subway' : 'train');
      return { type: 'Feature', properties: { color: color || (x.line ? x.line.colour : '#2b2320'), mode: mode, line: x.line ? x.line.colour : '' }, geometry: { type: 'LineString', coordinates: x.coords } };
    });
  }

  // ---------- Map layer: lines and stations ----------
  var map = null, on = true, hl = null;   // hl = highlighted line id
  function linesGeo() {
    var f = [];
    LINES.forEach(function (l) {
      l.seqs.forEach(function (seq) {
        f.push({ type: 'Feature', properties: { id: l.id, color: l.colour, kind: l.kind }, geometry: { type: 'LineString', coordinates: seq.map(function (i) { return ST[i].lngLat; }) } });
      });
    });
    return { type: 'FeatureCollection', features: f };
  }
  function stationsGeo() {
    return { type: 'FeatureCollection', features: LIVE.map(function (s) {
      return { type: 'Feature', id: s.i, properties: { i: s.i, name: s.en + '\n(' + s.zh + ')', zh: s.zh, n: s.lines.length, color: LINE[s.lines[0]].colour, lines: s.lines.join(',') }, geometry: { type: 'Point', coordinates: s.lngLat } };
    }) };
  }
  function exitsGeo() {
    var f = [];
    LIVE.forEach(function (s) { s.exits.forEach(function (e, j) {
      f.push({ type: 'Feature', properties: { i: s.i, j: j, no: e.no, lines: s.lines.join(',') }, geometry: { type: 'Point', coordinates: e.lngLat } });
    }); });
    return { type: 'FeatureCollection', features: f };
  }
  var CITY = ['metro-lines-casing', 'metro-lines', 'metro-stations', 'metro-labels', 'metro-exits', 'metro-exit-labels'];
  var IDS = ['metro-lines-casing', 'metro-lines', 'metro-stations', 'metro-labels', 'metro-leg-casing', 'metro-leg', 'metro-leg-walk'];
  function addLayers() {
    if (!map || map.getLayer('metro-leg-walk')) return;
    var before = map.getLayer('plan-route-casing') ? 'plan-route-casing' : undefined;
    try {
      // a style switch drops everything; add whatever is missing (safe to call again)
      var addSource = function (id, data) { if (!map.getSource(id)) map.addSource(id, { type: 'geojson', data: data }); };
      var addLayer = function (def, b) { if (!map.getLayer(def.id)) map.addLayer(def, b); };
      addSource('metro-lines', linesGeo());
      addSource('metro-stations', stationsGeo());
      addSource('metro-exits', exitsGeo());
      addSource('metro-leg', { type: 'FeatureCollection', features: [] });
      addLayer({ id: 'metro-lines-casing', type: 'line', source: 'metro-lines', layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#fbf8f2', 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 2.5, 14, 7], 'line-opacity': 0.8 } }, before);
      addLayer({ id: 'metro-lines', type: 'line', source: 'metro-lines', layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': ['get', 'color'], 'line-width': ['interpolate', ['linear'], ['zoom'], 9, 1.2, 14, 3.6], 'line-opacity': 0.72 } }, before);
      addLayer({ id: 'metro-stations', type: 'circle', source: 'metro-stations', minzoom: 10.5,
        paint: { 'circle-color': '#fbf8f2', 'circle-stroke-color': ['case', ['>', ['get', 'n'], 1], '#2b2320', ['get', 'color']],
          'circle-stroke-width': ['interpolate', ['linear'], ['zoom'], 11, 1.2, 15, 2.2],
          'circle-radius': ['interpolate', ['linear'], ['zoom'], 11, ['case', ['>', ['get', 'n'], 1], 3, 2], 15, ['case', ['>', ['get', 'n'], 1], 7, 5]] } }, before);
      addLayer({ id: 'metro-labels', type: 'symbol', source: 'metro-stations', minzoom: 13.2,
        layout: { 'text-field': ['get', 'name'], 'text-font': ['Noto Sans Regular'], 'text-size': 10.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-optional': true, 'text-max-width': 8 },
        paint: { 'text-color': '#2b2320', 'text-halo-color': '#fbf8f2', 'text-halo-width': 1.4 } }, before);
      // numbered entrances, once you are close enough to tell them apart
      addLayer({ id: 'metro-exits', type: 'circle', source: 'metro-exits', minzoom: 14.6,
        paint: { 'circle-color': '#2b2320', 'circle-stroke-color': '#fbf8f2', 'circle-stroke-width': 1.4, 'circle-radius': ['interpolate', ['linear'], ['zoom'], 14.6, 5, 17, 9.5] } }, before);
      addLayer({ id: 'metro-exit-labels', type: 'symbol', source: 'metro-exits', minzoom: 14.9,
        layout: { 'text-field': ['get', 'no'], 'text-font': ['Noto Sans Regular'], 'text-size': ['interpolate', ['linear'], ['zoom'], 15, 8, 17, 11.5], 'text-allow-overlap': true, 'text-ignore-placement': true },
        paint: { 'text-color': '#fbf8f2' } }, before);
      // highlighted leg from the Transport tab (on top of everything)
      addLayer({ id: 'metro-leg-casing', type: 'line', source: 'metro-leg', layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#2b2320', 'line-width': 9, 'line-opacity': 0.85 } });
      addLayer({ id: 'metro-leg', type: 'line', source: 'metro-leg', filter: ['!=', ['get', 'mode'], 'walk'], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': ['get', 'line'], 'line-width': 5 } });
      addLayer({ id: 'metro-leg-walk', type: 'line', source: 'metro-leg', filter: ['==', ['get', 'mode'], 'walk'], layout: { 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#b6f500', 'line-width': 4, 'line-dasharray': [0.1, 1.6] } });
    } catch (e) { if (window.console) console.debug('metro layers not added yet:', e.message); setTimeout(addLayers, 400); return; }
    applyVisibility();
    if (lastLeg) showLeg(lastLeg, true);
  }
  function applyVisibility() {
    if (!map || !map.getLayer('metro-lines')) return;
    CITY.forEach(function (id) { map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); });
    map.setPaintProperty('metro-lines', 'line-opacity', hl ? ['case', ['==', ['get', 'id'], hl], 1, 0.15] : 0.72);
    map.setPaintProperty('metro-lines', 'line-width', hl ? ['case', ['==', ['get', 'id'], hl], ['interpolate', ['linear'], ['zoom'], 9, 3, 14, 6], ['interpolate', ['linear'], ['zoom'], 9, 1.2, 14, 3.6]] : ['interpolate', ['linear'], ['zoom'], 9, 1.2, 14, 3.6]);
    ['metro-stations', 'metro-exits', 'metro-exit-labels'].forEach(function (id) { map.setFilter(id, hl ? ['in', ',' + hl + ',', ['concat', ',', ['get', 'lines'], ',']] : null); });
  }
  function setOn(v) {
    on = v; if (window.Store) Store.setUi({ metroOn: v });
    var cb = document.getElementById('metro-on'); if (cb) cb.checked = v;
    applyVisibility();
  }
  var lastLeg = null;
  function showLeg(r, noFit) {
    lastLeg = r;
    if (!map || !map.getSource('metro-leg')) return;
    map.getSource('metro-leg').setData({ type: 'FeatureCollection', features: r ? legFeatures(r) : [] });
    ['metro-leg-casing', 'metro-leg', 'metro-leg-walk'].forEach(function (id) { if (map.getLayer(id)) map.moveLayer(id); });   // above the plan route
    if (!r || noFit) return;
    var b = new maplibregl.LngLatBounds();
    r.steps.forEach(function (x) { (x.coords || []).forEach(function (c) { b.extend(c); }); });
    if (!b.isEmpty()) map.fitBounds(b, { padding: U.mapPadding(70), maxZoom: 15.5, duration: U.reducedMotion() ? 0 : 1200 });
  }
  function fitLine(id) {
    var l = LINE[id]; if (!l || !map) return;
    var b = new maplibregl.LngLatBounds();
    l.seqs.forEach(function (seq) { seq.forEach(function (i) { b.extend(ST[i].lngLat); }); });
    map.fitBounds(b, { padding: U.mapPadding(50), maxZoom: 14, duration: U.reducedMotion() ? 0 : 1200 });
  }
  // On a phone the panel steps down, and the point sits low enough for its popup to fit above it.
  function popupPadding() {
    if (!U.isNarrow()) return U.mapPadding(40);
    TripMap.setSheet('peek');
    return { top: 300, bottom: 120, left: 20, right: 20 };
  }
  function flyStation(s) {
    if (!map) return;
    if (!on) setOn(true);
    map.flyTo({ center: s.lngLat, zoom: Math.max(map.getZoom(), 15.2), duration: U.reducedMotion() ? 0 : 1200, padding: popupPadding() });
    stationPopup(s);
  }
  var popup = null;
  function stationPopup(s) {
    if (popup) popup.remove();
    var near = (window.Store ? Store.places() : []).map(function (p) { return { p: p, km: doorKm(s, p.lngLat), door: nearestExit(s, p.lngLat) }; })
      .filter(function (x) { return x.km < 0.9; }).sort(function (a, b) { return a.km - b.km; }).slice(0, 3);
    var html = '<h3>' + U.esc(s.en) + ' <span class="zh">(' + U.esc(s.zh) + ')</span></h3><p class="mpop-lines">' + s.lines.map(function (id) { return badge(id); }).join(' ') + '</p>' +
      (s.exits.length ? '<div class="mpop-exits" role="group" aria-label="Entrances and exits"><b>Exits</b>' + s.exits.map(function (e, j) { return '<button type="button" class="mexit" data-exit="' + j + '" title="Show ' + U.esc(exitLabel(e)) + ' on the map">' + U.esc(e.no) + '</button>'; }).join('') + '</div>'
        : '<p class="pin-hint">Exit numbers not available for this station.</p>') +
      (near.length ? '<ul class="mpop-near">' + near.map(function (x) { return '<li>' + U.esc(x.p.name) + ' <span>' + (x.door ? exitLabel(x.door) + ', ' : '') + fmtM(x.km * DETOUR * 1000) + '</span></li>'; }).join('') + '</ul>' : '');
    if (U.isNarrow()) TripMap.setSheet('peek');
    popup = new maplibregl.Popup({ offset: 8, maxWidth: '260px' }).setLngLat(s.lngLat).setHTML(html).addTo(map);
    popup.getElement().addEventListener('click', function (e) { var b = e.target.closest('[data-exit]'); if (b) showExit(s.exits[+b.dataset.exit], true); });
  }

  function showExit(e, fly) {
    if (!map || !e) return;
    if (popup) popup.remove();
    var near = (window.Store ? Store.places() : []).filter(function (p) { return nearestExit(e.st, p.lngLat) === e && hav(p.lngLat, e.lngLat) < 0.9; })
      .sort(function (a, b) { return hav(a.lngLat, e.lngLat) - hav(b.lngLat, e.lngLat); }).slice(0, 3);
    popup = new maplibregl.Popup({ offset: 12, maxWidth: '260px' }).setLngLat(e.lngLat).setHTML('<h3>' + U.esc(exitLabel(e)) + '</h3><p>' + U.esc(full(e.st)) + '</p>' +
      (near.length ? '<p class="pin-hint">Closest exit for ' + near.map(function (p) { return U.esc(p.name) + ' (' + fmtM(hav(p.lngLat, e.lngLat) * DETOUR * 1000) + ')'; }).join(', ') + '</p>' : '') +
      '<button type="button" class="link" data-back>All exits</button>').addTo(map);
    popup.getElement().querySelector('[data-back]').addEventListener('click', function () { flyStation(e.st); });
    if (fly) map.flyTo({ center: e.lngLat, zoom: Math.max(map.getZoom(), 16.8), duration: U.reducedMotion() ? 0 : 900, padding: popupPadding() });
  }

  // ---------- Transport tab ----------
  var openLeg = null;    // 'dayId:j' of the leg shown on the map
  function pane() { return document.getElementById('pane-transport'); }
  function render() {
    var el = pane(); if (!el || !window.Store) return;
    var p = pref(), days = Store.plan().days;
    var prefs = '<div class="seg" role="radiogroup" aria-label="Route preference">' + Object.keys(PREFS).map(function (id) {
      return '<button role="radio" aria-checked="' + (id === p) + '" class="' + (id === p ? 'active' : '') + '" data-pref="' + id + '">' + PREFS[id].label + '</button>';
    }).join('') + '</div>';

    var plan = days.map(function (d, i) {
      var legs = [], tot = 0, yuan = 0, partial = false, walkKm = 0;
      for (var j = 1; j < d.stops.length; j++) {
        var a = Store.place(d.stops[j - 1].placeId), b = Store.place(d.stops[j].placeId);
        if (!a || !b) continue;
        var r = route(a.lngLat, b.lngLat, p), id = d.id + ':' + j;
        tot += r.total; walkKm += r.walkKm || 0;
        if (r.fare) { yuan += r.fare.yuan || 0; partial = partial || r.fare.partial; }
        var depart = U.toMin(d.stops[j - 1].end) != null ? U.toMin(d.stops[j - 1].end) : null, arrive = U.toMin(d.stops[j].time);
        var slack = depart != null && arrive != null ? arrive - depart - r.total : null;
        legs.push('<li class="mleg' + (openLeg === id ? ' open' : '') + '" data-leg="' + id + '">' +
          '<button class="mleg__head" data-act="leg" aria-expanded="' + (openLeg === id) + '">' +
            '<span class="mleg__route">' + U.esc(a.name) + ' <span class="marr">→</span> ' + U.esc(b.name) + '</span>' +
            '<span class="mleg__sum">' + summaryHtml(r) + '<span class="mleg__t">~' + U.fmtDur(r.total) + '</span>' + (fareText(r) ? '<span class="mleg__f">' + fareText(r) + '</span>' : '') +
            (slack != null && slack < 0 ? '<span class="warn">' + U.fmtDur(-slack) + ' short</span>' : '') + '</span></button>' +
          (openLeg === id ? '<div class="mleg__body">' + (depart != null ? '<p class="pin-hint">Leave ' + U.fromMin(depart) + ', arrive about ' + U.fromMin(depart + r.total) + (arrive != null ? ' (next stop starts ' + U.fromMin(arrive) + ')' : '') + '</p>' : '') + stepsHtml(r, b.name) + '</div>' : '') +
          '</li>');
      }
      var color = getDayColor(i);
      return '<div class="mday" style="--day:' + color + '"><div class="mday__head"><b>Day ' + (i + 1) + '</b>' + (d.date ? ' · ' + U.fmtDate(d.date) : '') + (d.title ? ' · ' + U.esc(d.title) : '') + '</div>' +
        (legs.length ? '<ol class="mlegs">' + legs.join('') + '</ol><div class="mday__tot">~' + U.fmtDur(tot) + ' travel · ' + walkKm.toFixed(1) + ' km on foot' + (yuan ? ' · metro ~¥' + yuan + (partial ? '+' : '') : '') + '</div>'
          : '<p class="pin-hint">Add two or more stops to this day in the Plan tab to see how to get between them.</p>') + '</div>';
    }).join('');

    el.innerHTML =
      '<h2>Transport plan</h2>' +
      '<p class="pin-hint">Walking and metro between your Plan stops. It updates when you add, move or reorder stops.</p>' + prefs +
      (plan || '<p class="pin-hint">No days yet. Add days and stops in the Plan tab.</p>') +
      '<h2 class="mt">Metro map</h2>' +
      '<label class="check"><input id="metro-on" type="checkbox"' + (on ? ' checked' : '') + '> Show metro lines, stations and exits</label>' +
      '<div class="mlines">' + LINES.map(function (l) { return '<button data-line="' + l.id + '" class="' + (hl === l.id ? 'active' : '') + '" title="Highlight ' + U.esc(l.name) + '">' + badge(l.id) + '</button>'; }).join('') + '</div>' +
      '<div class="pin-search"><input id="metro-q" type="search" placeholder="Find a station (English or 中文)" aria-label="Find a metro station" autocomplete="off"></div>' +
      '<ul class="mresults" id="metro-results"></ul>' +
      '<p class="pin-hint mt">Times are estimates from the OpenStreetMap network (about 38 km/h in the train, a few minutes to board and to change lines). Trains run about 5:30 to 22:30. Check Amap or Metro Daduhui for live times. Fare is the distance fare for one trip; Maglev is ¥50 one way.</p>';
  }
  function getDayColor(i) { var C = ['#b4472e', '#4a6a0c', '#2c5a5e', '#7a3a5c', '#8a6118', '#3f5e8c', '#2b2320', '#9a4f1c']; return C[i % C.length]; }

  function search(q) {
    var out = document.getElementById('metro-results'); if (!out) return;
    q = q.trim().toLowerCase();
    if (!q) { out.innerHTML = ''; return; }
    var hits = LIVE.filter(function (s) { return s.en.toLowerCase().indexOf(q) >= 0 || s.zh.indexOf(q) >= 0; }).slice(0, 8);
    out.innerHTML = hits.length ? hits.map(function (s) {
      return '<li><button class="link" data-st="' + s.i + '">' + U.esc(s.en) + ' <span class="zh">(' + U.esc(s.zh) + ')</span></button> ' + s.lines.map(function (id) { return badge(id, true); }).join('') + (s.exits.length ? '<small class="mexits-n">' + s.exits.length + ' exits</small>' : '') + '</li>';
    }).join('') : '<li class="pin-hint">No station found</li>';
  }

  function bind() {
    var el = pane(); if (!el) return;
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.pref) { Store.setUi({ metroPref: b.dataset.pref }); cache = {}; render(); if (window.TripPlan) TripPlan.refresh(); if (openLeg) showLeg(currentLeg()); return; }
      if (b.dataset.line) { hl = hl === b.dataset.line ? null : b.dataset.line; if (!on) setOn(true); applyVisibility(); if (hl) fitLine(hl); render(); return; }
      if (b.dataset.st) { flyStation(ST[+b.dataset.st]); return; }
      if (b.dataset.act === 'leg') {
        var id = b.closest('[data-leg]').dataset.leg;
        openLeg = openLeg === id ? null : id; render(); showLeg(openLeg ? currentLeg() : null);
        var f = el.querySelector('[data-leg="' + id + '"] .mleg__head'); if (f) f.focus();
      }
    });
    el.addEventListener('change', function (e) { if (e.target.id === 'metro-on') setOn(e.target.checked); });
    el.addEventListener('input', function (e) { if (e.target.id === 'metro-q') search(e.target.value); });
  }
  function currentLeg() {
    if (!openLeg) return null;
    var parts = openLeg.split(':'), d = Store.day(parts[0]), j = +parts[1];
    if (!d || !d.stops[j]) return null;
    var a = Store.place(d.stops[j - 1].placeId), b = Store.place(d.stops[j].placeId);
    return a && b ? route(a.lngLat, b.lngLat) : null;
  }

  // ---------- Wire up ----------
  window.TripMetro = {
    stations: ST, lines: LINES, line: function (id) { return LINE[id]; },
    route: route, nearest: nearest, nearestExit: nearestExit, showExit: showExit, prefs: PREFS, pref: pref,
    badge: badge, summaryHtml: summaryHtml, stepsHtml: stepsHtml, fareText: fareText, legFeatures: legFeatures,
    show: function (v) { setOn(v !== false); }, flyStation: flyStation, render: render
  };

  if (window.Store) {
    on = Store.ui().metroOn !== false;
    render(); bind();
    Store.on(function (what) {
      if (what === 'places') cache = {};
      render();
      if (openLeg) { var r = currentLeg(); if (!r) { openLeg = null; showLeg(null); } else showLeg(r); }
    });
  }

  TripMap.onMap(function (m) {
    map = m;
    addLayers();
    map.on('style.load', addLayers);
    map.on('click', 'metro-stations', function (e) {
      if (map.getLayer('metro-exits') && map.queryRenderedFeatures(e.point, { layers: ['metro-exits'] }).length) return;   // an exit on top wins
      var f = e.features && e.features[0]; if (f) stationPopup(ST[f.properties.i]);
    });
    map.on('click', 'metro-exits', function (e) { var f = e.features && e.features[0]; if (f) showExit(ST[f.properties.i].exits[f.properties.j]); });
    map.on('mouseenter', 'metro-exits', function () { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'metro-exits', function () { map.getCanvas().style.cursor = ''; });
    map.on('mouseenter', 'metro-stations', function () { map.getCanvas().style.cursor = 'pointer'; });
    map.on('mouseleave', 'metro-stations', function () { map.getCanvas().style.cursor = ''; });
    // the highlighted leg belongs to the Transport tab: hide it on other tabs, bring it back on return
    document.querySelectorAll('.tabs button').forEach(function (t) {
      t.addEventListener('click', function () {
        if (popup) { popup.remove(); popup = null; }
        if (t.dataset.tab === 'transport') { var r = currentLeg(); if (r) showLeg(r, true); }
        else if (map.getSource('metro-leg')) { map.getSource('metro-leg').setData({ type: 'FeatureCollection', features: [] }); }
      });
    });
    // while the Disney tab is open the city layers step aside
    var mapEl = document.getElementById('map');
    new MutationObserver(function () {
      var dz = mapEl.classList.contains('disney-mode');
      if (map.getLayer('metro-lines')) CITY.forEach(function (id) { map.setLayoutProperty(id, 'visibility', on && !dz ? 'visible' : 'none'); });
    }).observe(mapEl, { attributes: true, attributeFilter: ['class'] });
  });

  // Floating menu entries (js/nav.js loads after this file)
  function navEntries() {
    if (!window.TripNav) return;
    TripNav.add('transport', { label: 'Show metro on map', check: true, keepOpen: true, get checked() { return on; }, run: function () { setOn(!on); } });
    TripNav.add('transport', { label: 'Find a station', hint: 'Search by English or Chinese name', run: function () {
      var t = document.querySelector('.tabs button[data-tab="transport"]'); if (t && !t.classList.contains('active')) t.click();
      if (U.isNarrow()) TripMap.setSheet('full');
      setTimeout(function () { var i = document.getElementById('metro-q'); if (i) { i.scrollIntoView({ block: 'center' }); i.focus(); } }, 80);
    } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', navEntries); else setTimeout(navEntries, 0);
})();
