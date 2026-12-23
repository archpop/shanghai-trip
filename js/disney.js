/* Disneyland tab: Shanghai Disneyland park map (outline, lands, attraction pins) and a park-day planner.
   Data: data/disney.js (window.TripData.disney). Park-day plan is kept in this browser (localStorage);
   "Add to trip plan" puts a Disneyland stop into a day of the main Plan tab.
   The tab's map content only shows while the Disneyland tab is open; the city pins are hidden meanwhile. */
(function () {
  var D = (window.TripData || {}).disney;
  if (!D) return;
  var U = window.TripUI;
  var KEY = 'shanghaiTrip.disney.v1';
  var TYPE = { coaster: 'Coaster', ride: 'Ride', dark: 'Dark ride', water: 'Water / boat', spin: 'Spinner', show: 'Show', walk: 'Walk-through', play: 'Play area', meet: 'Meet & exhibit' };
  var RIDES = { coaster: 1, ride: 1, dark: 1, water: 1, spin: 1 };
  var THRILL = ['Show / walk', 'Gentle', 'Mild', 'Moderate', 'Thrilling', 'Intense'];

  var lands = {}; D.lands.forEach(function (l) { lands[l.id] = l; });
  function full(a) { return a.name + (a.zh ? ' (' + a.zh + ')' : ''); }   // English name with the official Chinese name
  var byId = {}; D.attractions.forEach(function (a, i) { a.n = i + 1; byId[a.id] = a; });

  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function load() { try { return JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { return null; } }
  var defaults = { date: '', start: D.hours.open, items: [], f: { lands: [], maxH: '', kind: 'all', dpaOnly: false, sort: 'land' } };
  var S = Object.assign(clone(defaults), load() || {});
  S.f = Object.assign(clone(defaults.f), S.f || {});
  S.items = (S.items || []).filter(function (it) { return byId[it.id]; });
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }

  var map = null, active = false, markers = [], popup = null;
  function $(id) { return document.getElementById(id); }

  // ---------- Schedule ----------
  function distM(a, b) {
    var R = 6371000, toR = Math.PI / 180;
    var x = (b[0] - a[0]) * toR * Math.cos((a[1] + b[1]) / 2 * toR), y = (b[1] - a[1]) * toR;
    return Math.sqrt(x * x + y * y) * R;
  }
  function walkMin(a, b) { return Math.max(1, Math.round(distM(a, b) * D.walkFactor / (D.walkKmh * 1000 / 60))); }
  function waitFor(it) {
    var a = byId[it.id];
    if (it.wait !== '' && it.wait != null && !isNaN(+it.wait)) return +it.wait;
    return it.dpa && a.dpa ? 10 : a.wait;
  }
  function schedule() {
    var t = U.toMin(S.start) != null ? U.toMin(S.start) : U.toMin(D.hours.open);
    var pos = D.entrance, walkTot = 0, rows = [];
    S.items.forEach(function (it) {
      var a = byId[it.id], w = walkMin(pos, a.lngLat), arrive = t + w, wait = waitFor(it), at = U.toMin(it.at);
      var start = arrive + wait, late = false, idle = 0;
      if (at != null) { late = arrive > at; idle = late ? 0 : at - arrive; wait = 0; start = Math.max(arrive, at); }
      var end = start + a.dur;
      rows.push({ it: it, a: a, walk: w, arrive: arrive, wait: wait, start: start, end: end, late: late, idle: idle });
      walkTot += w; t = end; pos = a.lngLat;
    });
    return { rows: rows, end: t, walk: walkTot, back: S.items.length ? walkMin(pos, D.entrance) : 0 };
  }

  // ---------- Filters ----------
  function passes(a) {
    if (S.f.lands.length && S.f.lands.indexOf(a.land) < 0) return false;
    if (S.f.maxH && a.height > +S.f.maxH) return false;
    if (S.f.kind === 'rides' && !RIDES[a.type]) return false;
    if (S.f.kind === 'shows' && RIDES[a.type]) return false;
    if (S.f.dpaOnly && !a.dpa) return false;
    return true;
  }
  function sorted() {
    var list = D.attractions.filter(passes), k = S.f.sort;
    var order = {}; D.lands.forEach(function (l, i) { order[l.id] = i; });
    return list.sort(function (x, y) {
      if (k === 'wait') return y.wait - x.wait;
      if (k === 'thrill') return y.thrill - x.thrill || y.height - x.height;
      if (k === 'name') return x.name.localeCompare(y.name);
      return order[x.land] - order[y.land] || x.n - y.n;
    });
  }
  function inPlan(id) { return S.items.some(function (it) { return it.id === id; }); }

  // ---------- Pane ----------
  function dots(n) { var s = ''; for (var i = 1; i <= 5; i++) s += '<i class="' + (i <= n ? 'on' : '') + '"></i>'; return '<span class="dz-thrill" title="Thrill: ' + THRILL[n] + '">' + s + '</span>'; }
  function meta(a) {
    return '<span>' + TYPE[a.type] + '</span>' +
      (a.height ? '<span class="dz-h" title="Minimum height">≥' + a.height + ' cm</span>' : '<span class="dz-muted">any height</span>') +
      (a.thrill ? dots(a.thrill) : '') +
      (a.wait ? '<span title="Typical standby wait">~' + a.wait + ' min wait</span>' : '') +
      (a.dpa ? '<span class="dz-dpa" title="Disney Premier Access (paid skip-the-line) is sold for this">DPA</span>' : '');
  }

  function render() {
    var pane = $('pane-disney'); if (!pane) return;
    var sc = schedule();
    var dayOpts = (window.Store ? Store.plan().days : []).map(function (d, i) {
      return '<option value="' + d.id + '"' + (S.date && d.date === S.date ? ' selected' : '') + '>Day ' + (i + 1) + (d.date ? ' · ' + U.fmtDate(d.date) : '') + '</option>';
    }).join('');

    var planRows = sc.rows.map(function (r, j) {
      var a = r.a, l = lands[a.land];
      var info = ['walk ' + r.walk + ' min'];
      if (r.late) info.push('<span class="warn">arrives ' + U.fromMin(r.arrive) + ', after the set time</span>');
      else if (r.it.at) info.push(r.idle ? U.fmtDur(r.idle) + ' free before it starts' : 'on time');
      else if (r.wait) info.push('wait ~' + r.wait + ' min' + (r.it.dpa && a.dpa ? ' (DPA)' : ''));
      return '<li draggable="true" data-idx="' + j + '" class="dz-item">' +
        '<span class="dz-grip" title="Drag to reorder">⋮⋮</span>' +
        '<span class="dz-time">' + U.fromMin(r.start) + '<small>' + U.fromMin(r.end) + '</small></span>' +
        '<span class="num" style="background:' + l.color + '">' + (j + 1) + '</span>' +
        '<div class="stop-main"><button class="link" data-act="go" data-id="' + a.id + '">' + U.esc(full(a)) + '</button>' +
        '<div class="stop-meta">' + info.join(' · ') + '</div>' +
        '<div class="dz-opts">' +
          (a.dpa ? '<label title="I will buy Premier Access for this (about 10 min wait)"><input type="checkbox" data-f="dpa"' + (r.it.dpa ? ' checked' : '') + '> DPA</label>' : '') +
          '<label title="Your own wait estimate in minutes">wait <input type="number" min="0" max="240" step="5" data-f="wait" placeholder="' + (r.it.dpa && a.dpa ? 10 : a.wait) + '" value="' + U.esc(r.it.wait == null ? '' : r.it.wait) + '"></label>' +
          '<label title="Fixed start, e.g. a show time">at <input type="time" data-f="at" value="' + U.esc(r.it.at || '') + '"></label>' +
        '</div></div>' +
        '<div class="dz-move"><button class="x" data-act="up" title="Move up">↑</button><button class="x" data-act="down" title="Move down">↓</button><button class="x" data-act="del" title="Remove">×</button></div></li>';
    }).join('');

    var close = U.toMin(D.hours.close), over = sc.end + sc.back > close;
    var nDpa = S.items.filter(function (it) { return it.dpa && byId[it.id].dpa; }).length;
    var summary = S.items.length ?
      '<div class="day__span">' + U.fromMin(U.toMin(S.start)) + '–' + U.fromMin(sc.end) + ' · ' + S.items.length + ' stops · ' + sc.walk + ' min walking' +
      (nDpa ? ' · ' + nDpa + ' DPA' : '') + '</div>' +
      (over ? '<p class="pin-hint warn">Runs past park closing (' + D.hours.close + '). Drop a stop or use DPA.</p>' : '') : '';

    var landChips = D.lands.map(function (l) {
      var on = !S.f.lands.length || S.f.lands.indexOf(l.id) >= 0;
      return '<button data-land="' + l.id + '" class="' + (on ? 'on' : '') + '"><i style="background:' + l.color + '"></i>' + U.esc(l.name) + '</button>';
    }).join('');

    var list = sorted().map(function (a) {
      var l = lands[a.land], planned = inPlan(a.id);
      return '<li data-id="' + a.id + '"><span class="num" style="background:' + l.color + '">' + a.n + '</span>' +
        '<div class="stop-main"><button class="link" data-act="go" data-id="' + a.id + '">' + U.esc(full(a)) + '</button>' +
        '<div class="stop-meta dz-meta">' + meta(a) + '</div></div>' +
        '<button class="pin-btn dz-add' + (planned ? ' in' : '') + '" data-act="toggle" data-id="' + a.id + '" title="' + (planned ? 'Remove from park day' : 'Add to park day') + '">' + (planned ? '✓' : '+') + '</button></li>';
    }).join('');

    pane.innerHTML =
      '<div class="dz-head"><div><b>' + U.esc(D.name) + '</b><span class="pin-hint">Open ' + D.hours.open + '–' + D.hours.close + ' (typical, check the app)</span></div>' +
      '<button class="pin-btn" data-act="fly">Show park</button></div>' +

      '<h2 class="mt">Park day</h2>' +
      '<div class="day dz-day" style="--day:#b4472e">' +
        '<div class="day__head"><input type="date" data-f="date" value="' + U.esc(S.date) + '" title="Park day date">' +
        '<label class="dz-start">arrive <input type="time" data-f="start" value="' + U.esc(S.start) + '"></label></div>' +
        summary +
        '<ol class="stops dz-plan">' + (planRows || '<li class="empty pin-hint">Add attractions with + below, or click a pin on the map.</li>') + '</ol>' +
        (S.items.length ? '<div class="pin-row dz-actions">' +
          '<button class="pin-btn" data-act="optimize" title="Reorder for the least walking, starting from the entrance. Stops with a fixed time keep their slot order.">Shortest walk</button>' +
          (dayOpts ? '<select data-f="tripday" title="Day in the Plan tab">' + dayOpts + '</select><button class="pin-btn" data-act="to-plan" title="Add a Disneyland stop with this time range to that day">Add to trip plan</button>' : '') +
          '<button class="pin-btn" data-act="clear">Clear</button></div>' : '') +
      '</div>' +
      '<p class="pin-hint">Times use typical waits and walking at ' + D.walkKmh + ' km/h. Tick DPA where you will buy Premier Access, type your own wait, or set a show time.</p>' +

      '<h2 class="mt">Attractions</h2>' +
      '<div class="cat-filter dz-lands">' + landChips + '</div>' +
      '<div class="dz-filters">' +
        '<label title="Hide rides your shortest rider can\'t go on">Shortest rider <input type="number" min="60" max="200" step="1" placeholder="cm" data-f="maxH" value="' + U.esc(S.f.maxH) + '"> cm</label>' +
        '<select data-f="kind"><option value="all">All</option><option value="rides">Rides</option><option value="shows">Shows, walks, meets</option></select>' +
        '<select data-f="sort"><option value="land">By land</option><option value="wait">Longest wait</option><option value="thrill">Most thrilling</option><option value="name">A–Z</option></select>' +
        '<label><input type="checkbox" data-f="dpaOnly"' + (S.f.dpaOnly ? ' checked' : '') + '> DPA only</label>' +
      '</div>' +
      '<ul class="pin-list dz-list">' + (list || '<li class="pin-hint">Nothing matches the filters.</li>') + '</ul>' +
      '<p class="pin-hint dz-src">Positions from Amap (OpenStreetMap where Amap has no listing). Heights, DPA list and waits are a guide from public sources (2026); check the official Shanghai Disney Resort app on the day.</p>';

    pane.querySelector('[data-f=kind]').value = S.f.kind;
    pane.querySelector('[data-f=sort]').value = S.f.sort;
    U.twoClick(pane.querySelector('[data-act=clear]'), 'Sure?', function () { S.items = []; changed(); });
  }

  function changed() { save(); render(); drawMap(); }

  function bindPane() {
    var pane = $('pane-disney');
    pane.addEventListener('click', function (e) {
      var land = e.target.closest('[data-land]');
      if (land) {
        var id = land.dataset.land, all = D.lands.map(function (l) { return l.id; });
        var cur = S.f.lands.length ? S.f.lands.slice() : all.slice();
        if (e.altKey || e.shiftKey || (cur.length === all.length)) cur = [id];        // first click: only this land
        else if (cur.indexOf(id) >= 0) cur.splice(cur.indexOf(id), 1); else cur.push(id);
        S.f.lands = cur.length === all.length || !cur.length ? [] : cur;
        changed(); return;
      }
      var btn = e.target.closest('button'); if (!btn) return;
      var li = btn.closest('li'), idx = li && li.dataset.idx != null ? +li.dataset.idx : null;
      switch (btn.dataset.act) {
        case 'fly': flyPark(); break;
        case 'go': focus(btn.dataset.id); break;
        case 'toggle': toggle(btn.dataset.id); break;
        case 'up': move(idx, idx - 1); break;
        case 'down': move(idx, idx + 1); break;
        case 'del': S.items.splice(idx, 1); changed(); break;
        case 'optimize': optimize(); break;
        case 'to-plan': toTripPlan(pane.querySelector('[data-f=tripday]').value, btn); break;
      }
    });
    pane.addEventListener('change', function (e) {
      var f = e.target.dataset.f; if (!f) return;
      var li = e.target.closest('li.dz-item'), it = li && S.items[+li.dataset.idx];
      if (it) {
        if (f === 'dpa') it.dpa = e.target.checked;
        if (f === 'wait') it.wait = e.target.value === '' ? null : Math.max(0, +e.target.value);
        if (f === 'at') it.at = e.target.value;
        return changed();
      }
      if (f === 'date' || f === 'start') S[f] = e.target.value || (f === 'start' ? D.hours.open : '');
      if (f === 'maxH' || f === 'kind' || f === 'sort') S.f[f] = e.target.value;
      if (f === 'dpaOnly') S.f.dpaOnly = e.target.checked;
      if (f !== 'tripday') changed();
    });
    // Drag to reorder the park day
    var dragFrom = null;
    pane.addEventListener('dragstart', function (e) {
      var li = e.target.closest && e.target.closest('li.dz-item'); if (!li) return;
      if (/^(INPUT|SELECT|BUTTON)$/.test(document.activeElement && document.activeElement.tagName) && li.contains(document.activeElement)) { e.preventDefault(); return; }
      dragFrom = +li.dataset.idx; li.classList.add('dragging');
      e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(dragFrom)); } catch (x) {}
    });
    pane.addEventListener('dragover', function (e) {
      var li = e.target.closest && e.target.closest('li.dz-item'); if (dragFrom == null || !li) return;
      e.preventDefault();
      pane.querySelectorAll('li.dz-item').forEach(function (x) { x.classList.remove('drop-before', 'drop-after'); });
      var r = li.getBoundingClientRect(); li.classList.add(e.clientY < r.top + r.height / 2 ? 'drop-before' : 'drop-after');
    });
    pane.addEventListener('drop', function (e) {
      var li = e.target.closest && e.target.closest('li.dz-item'); if (dragFrom == null || !li) return;
      e.preventDefault();
      var to = +li.dataset.idx, r = li.getBoundingClientRect();
      if (e.clientY >= r.top + r.height / 2) to += 1;
      if (to > dragFrom) to -= 1;
      var from = dragFrom; dragFrom = null; move(from, to);
    });
    pane.addEventListener('dragend', function () {
      dragFrom = null;
      pane.querySelectorAll('li.dz-item').forEach(function (x) { x.classList.remove('dragging', 'drop-before', 'drop-after'); });
    });
  }

  function toggle(id) {
    var i = S.items.map(function (it) { return it.id; }).indexOf(id);
    if (i >= 0) S.items.splice(i, 1); else S.items.push({ id: id, dpa: false, wait: null, at: '' });
    changed();
  }
  function move(from, to) {
    if (from == null || to < 0 || to >= S.items.length || from === to) return;
    var it = S.items.splice(from, 1)[0]; S.items.splice(to, 0, it); changed();
  }
  // Nearest-neighbour order from the entrance (fixed-time stops are placed by their time).
  function optimize() {
    var free = S.items.filter(function (it) { return !it.at; }), fixed = S.items.filter(function (it) { return it.at; });
    var out = [], pos = D.entrance;
    while (free.length) {
      var best = 0, bd = Infinity;
      free.forEach(function (it, i) { var d = distM(pos, byId[it.id].lngLat); if (d < bd) { bd = d; best = i; } });
      var nx = free.splice(best, 1)[0]; out.push(nx); pos = byId[nx.id].lngLat;
    }
    fixed.sort(function (a, b) { return a.at < b.at ? -1 : 1; });
    S.items = out;
    // slot each fixed-time stop in before the first stop that would start after it
    fixed.forEach(function (f) {
      S.items.push(f);
      var sc = schedule(), at = U.toMin(f.at), k = 0;
      while (k < sc.rows.length - 1 && sc.rows[k].it !== f && sc.rows[k].end <= at) k++;
      S.items.splice(S.items.indexOf(f), 1); S.items.splice(k, 0, f);
    });
    changed();
  }
  function toTripPlan(dayId, btn) {
    if (!window.Store || !dayId || !S.items.length) return;
    var pin = Store.places().filter(function (p) { return /disney/i.test(p.name); })[0];
    if (!pin) pin = Store.addPlace({ name: 'Disneyland', category: 'attraction', lngLat: [121.66273, 31.14617], address: 'Shanghai Disney Resort, Pudong' });
    var sc = schedule();
    var note = S.items.map(function (it) { return byId[it.id].name.replace(/:.*/, ''); }).join(' → ');
    Store.addStop(dayId, pin.id, U.fromMin(U.toMin(S.start)), U.fromMin(sc.end + sc.back), note.length > 220 ? note.slice(0, 217) + '…' : note);
    btn.textContent = 'Added ✓'; setTimeout(function () { btn.textContent = 'Add to trip plan'; }, 2000);
  }

  // ---------- Map ----------
  function geo() {
    var lab = D.lands.map(function (l) { return { type: 'Feature', properties: { name: l.name, color: l.color }, geometry: { type: 'Point', coordinates: l.label } }; });
    return {
      outline: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [D.outline] } },
      labels: { type: 'FeatureCollection', features: lab }
    };
  }
  function ensureLayers() {
    if (!map || !map.isStyleLoaded || !map.getStyle()) return false;
    try {
      if (!map.getSource('dz-park')) {
        var g = geo();
        map.addSource('dz-park', { type: 'geojson', data: g.outline });
        map.addSource('dz-route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
        map.addLayer({ id: 'dz-park-fill', type: 'fill', source: 'dz-park', layout: { visibility: 'none' }, paint: { 'fill-color': '#fbf8f2', 'fill-opacity': 0.35 } });
        map.addLayer({ id: 'dz-park-line', type: 'line', source: 'dz-park', layout: { visibility: 'none', 'line-join': 'round' }, paint: { 'line-color': '#b4472e', 'line-width': 2, 'line-opacity': 0.7, 'line-dasharray': [3, 2] } });
        map.addLayer({ id: 'dz-route-casing', type: 'line', source: 'dz-route', layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#fbf8f2', 'line-width': 6, 'line-opacity': 0.9 } });
        map.addLayer({ id: 'dz-route', type: 'line', source: 'dz-route', layout: { visibility: 'none', 'line-join': 'round', 'line-cap': 'round' }, paint: { 'line-color': '#2b2320', 'line-width': 3, 'line-dasharray': [2, 1.5] } });
      }
      return true;
    } catch (e) { return false; }
  }
  function setVis(on) {
    ['dz-park-fill', 'dz-park-line', 'dz-route-casing', 'dz-route'].forEach(function (id) { if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none'); });
  }

  function drawMap() {
    if (!map) return;
    markers.forEach(function (m) { m.remove(); }); markers = [];
    $('map').classList.toggle('disney-mode', active);
    var layersOk = ensureLayers();
    if (layersOk) setVis(active);
    if (!active) { if (popup) popup.remove(); return; }

    // land labels
    D.lands.forEach(function (l) {
      var el = document.createElement('div'); el.className = 'dz-land-label'; el.style.color = l.color; el.textContent = l.name;
      markers.push(new maplibregl.Marker({ element: el }).setLngLat(l.label).addTo(map));
    });
    // entrance
    var en = document.createElement('div'); en.className = 'dz-entrance'; en.innerHTML = '<span>Entrance</span>';
    markers.push(new maplibregl.Marker({ element: en }).setLngLat(D.entrance).addTo(map));

    var order = {}; S.items.forEach(function (it, i) { order[it.id] = i + 1; });
    D.attractions.forEach(function (a) {
      var l = lands[a.land], planned = order[a.id], dim = !passes(a) && !planned;
      // MapLibre positions the outer element with a transform, so all styling goes on the inner .dz-pin
      var el = document.createElement('div');
      el.className = 'dz-pin-wrap' + (planned ? ' planned' : '') + (dim ? ' dim' : '');
      el.innerHTML = '<div class="dz-pin' + (planned ? ' planned' : '') + (RIDES[a.type] ? '' : ' minor') + '" style="--c:' + l.color + '"><b>' + (planned || a.n) + '</b></div>' +
        '<span class="place-label">' + U.esc(full(a)) + '</span>';
      el.addEventListener('click', function (e) { e.stopPropagation(); openPopup(a); });
      markers.push(new maplibregl.Marker({ element: el }).setLngLat(a.lngLat).addTo(map));
    });

    if (layersOk) {
      var coords = [D.entrance].concat(S.items.map(function (it) { return byId[it.id].lngLat; }));
      map.getSource('dz-route').setData({ type: 'FeatureCollection', features: coords.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: coords } }] : [] });
    }
  }

  function popupHtml(a) {
    var l = lands[a.land], planned = inPlan(a.id);
    return '<div class="dz-pop"><small style="color:' + l.color + '">' + U.esc(l.name) + '</small><h3>' + U.esc(a.name) + '</h3>' +
      '<p class="dz-zh">' + U.esc(a.zh) + '</p><div class="stop-meta dz-meta">' + meta(a) + '<span>' + a.dur + ' min</span></div>' +
      '<p>' + U.esc(a.note) + '</p>' +
      '<p class="pin-hint">' + (a.locked ? 'Position confirmed on Amap and locked.' : 'Not listed by name on Amap; position from OpenStreetMap.') + '</p>' +
      '<button class="pin-btn pin-btn--primary pin-btn--wide" data-dz-toggle="' + a.id + '">' + (planned ? 'Remove from park day' : '+ Add to park day') + '</button></div>';
  }
  function openPopup(a) {
    if (popup) popup.remove();
    popup = new maplibregl.Popup({ offset: 14, maxWidth: '280px' }).setLngLat(a.lngLat).setHTML(popupHtml(a)).addTo(map);
    var b = popup.getElement().querySelector('[data-dz-toggle]');
    b.addEventListener('click', function () { toggle(a.id); openPopup(a); });
    document.querySelectorAll('.dz-list li').forEach(function (li) { li.classList.toggle('active', li.dataset.id === a.id); });
  }
  function focus(id) {
    var a = byId[id]; if (!a || !map) return;
    if (!active) setActive(true);
    map.flyTo({ center: a.lngLat, zoom: Math.max(map.getZoom(), 17.2), duration: 1200, essential: true });
    openPopup(a);
  }
  function flyPark() {
    if (!map) return;
    var narrow = window.innerWidth < 600;
    var b = new maplibregl.LngLatBounds(D.outline[0], D.outline[0]);
    D.outline.forEach(function (c) { b.extend(c); });
    var pad = U.mapPadding ? U.mapPadding(50) : (narrow ? 30 : { top: 50, bottom: 50, left: 390, right: 70 });
    map.fitBounds(b, { padding: pad, pitch: D.view.pitch, bearing: D.view.bearing, duration: 2000, essential: true });
  }

  function setActive(on) {
    if (on === active) return;
    active = on; drawMap();
    if (on) flyPark();
  }

  TripMap.onMap(function (m) {
    map = m;
    render(); bindPane();
    m.on('style.load', function () { drawMap(); });
    // Follow the panel tabs (app.js switches panes; we only react).
    document.querySelectorAll('.tabs button').forEach(function (t) {
      t.addEventListener('click', function () { setActive(t.dataset.tab === 'disney'); });
    });
    if (window.Store) Store.on(function (what) { if (what === 'plan') render(); });
    var start = function () { setActive(window.Store && Store.ui().tab === 'disney' && !document.getElementById('intro')); };
    if (document.getElementById('intro')) {
      var go = document.getElementById('intro-go');
      if (go) go.addEventListener('click', function () { setTimeout(start, 4400); });
    } else start();
    drawMap();
  });
})();
