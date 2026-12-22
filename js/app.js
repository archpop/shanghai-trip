/* Shanghai Trip Map: app core.
   Extend it by registering layers:  TripMap.registerLayer({ id, name, visible, add(map), remove(map) })
   Registered layers get a checkbox in the panel. */
(function () {
  // Small helpers shared by the tabs.
  window.TripUI = {
    esc: function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); },
    round: function (n) { return Math.round(n * 1e5) / 1e5; },
    fmtDate: function (iso) {
      var d = new Date(iso + 'T00:00:00');
      return isNaN(d) ? iso : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
    },
    // time helpers ('HH:MM')
    toMin: function (t) { if (!t) return null; var m = /^(\d{1,2}):(\d{2})/.exec(t); return m ? +m[1] * 60 + +m[2] : null; },
    fromMin: function (n) { n = ((n % 1440) + 1440) % 1440; return ('0' + Math.floor(n / 60)).slice(-2) + ':' + ('0' + n % 60).slice(-2); },
    fmtDur: function (min) { if (min == null || min <= 0) return ''; var h = Math.floor(min / 60), m = min % 60; return (h ? h + 'h' : '') + (h && m ? ' ' : '') + (m ? m + 'm' : ''); },
    range: function (s) { return s.time ? s.time + (s.end ? '–' + s.end : '') : ''; },
    // true when the OS asks for less motion: camera moves jump instead of flying
    reducedMotion: function () { return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches); },
    // phone layout: the panel is a bottom sheet; returns map padding that keeps pins clear of the panel / sheet
    isNarrow: function () { return window.innerWidth < 600; },
    mapPadding: function (extra) {
      extra = extra || 40;
      var panel = document.getElementById('panel');
      if (window.innerWidth < 600) {
        var h = panel && !panel.hidden ? panel.getBoundingClientRect().height : 0;
        if (document.body.classList.contains('card-open')) h = Math.max(h, window.innerHeight * 0.48);
        return { top: extra, left: 24, right: 24, bottom: Math.min(h, window.innerHeight * 0.7) + 16 };
      }
      var collapsed = panel && panel.classList.contains('collapsed');
      return { top: extra, bottom: extra, left: collapsed ? extra : 400, right: extra };
    },
    twoClick: function (btn, armedText, fn) {
      if (!btn) return;
      var orig = btn.textContent;
      btn.addEventListener('click', function () {
        if (btn.dataset.armed) { fn(); return; }
        btn.dataset.armed = '1'; btn.textContent = armedText; btn.classList.add('armed');
        setTimeout(function () { delete btn.dataset.armed; btn.textContent = orig; btn.classList.remove('armed'); }, 3000);
      });
    }
  };

  var C = window.TripMapConfig;
  var map;
  var layers = [];
  var state = { buildings: true };

  function $(id) { return document.getElementById(id); }
  function status(msg) { $('status').textContent = msg || ''; }

  // ---------- Pinned-area scope ----------
  var placeBounds = null;   // [[w,s],[e,n]] of all pins + padding
  function computePlaceBounds() {
    var pts = (window.Store ? Store.places() : ((window.TripData || {}).places || [])).map(function (p) { return p.lngLat; });
    if (!C.fitToPlaces || !pts.length) return null;
    var w = 180, s = 90, e = -180, n = -90;
    pts.forEach(function (c) { w = Math.min(w, c[0]); e = Math.max(e, c[0]); s = Math.min(s, c[1]); n = Math.max(n, c[1]); });
    var pad = C.boundsPadding || 0;
    return [[w - pad, s - pad], [e + pad, n + pad]];
  }
  function padBounds(b, d) { return [[b[0][0] - d, b[0][1] - d], [b[1][0] + d, b[1][1] + d]]; }
  // The camera limit also has to reach restaurant branches outside the pinned area (Restaurants tab).
  function withRestaurants(b) {
    var w = b[0][0], s = b[0][1], e = b[1][0], n = b[1][1];
    ((window.TripData || {}).restaurants || []).forEach(function (r) {
      r.branches.forEach(function (x) { w = Math.min(w, x.lngLat[0]); e = Math.max(e, x.lngLat[0]); s = Math.min(s, x.lngLat[1]); n = Math.max(n, x.lngLat[1]); });
    });
    return [[w, s], [e, n]];
  }
  function fitPins(duration) {
    if (!placeBounds) return;
    map.fitBounds(placeBounds, { padding: TripUI.mapPadding(40), pitch: C.tour.pitch, bearing: C.tour.bearing, duration: duration || 0, essential: true });
  }
  function addMask() {
    if (!placeBounds || !C.maskOutside || map.getSource('scope-mask')) return;
    var b = placeBounds;
    var hole = [[b[0][0], b[0][1]], [b[0][0], b[1][1]], [b[1][0], b[1][1]], [b[1][0], b[0][1]], [b[0][0], b[0][1]]];
    var world = [[100, 10], [140, 10], [140, 50], [100, 50], [100, 10]];
    map.addSource('scope-mask', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [world, hole] } } });
    map.addLayer({ id: 'scope-mask', type: 'fill', source: 'scope-mask', paint: { 'fill-color': '#ffffff', 'fill-opacity': 0.6 } });
    map.addLayer({ id: 'scope-outline', type: 'line', source: 'scope-mask', paint: { 'line-color': '#b4472e', 'line-width': 1.2, 'line-dasharray': [3, 3] } });
  }

  // ---------- Map ----------
  function applyBuildings() {
    (map.getStyle().layers || []).forEach(function (l) {
      if (l.type === 'fill-extrusion') map.setLayoutProperty(l.id, 'visibility', state.buildings ? 'visible' : 'none');
    });
  }

  function styleFor(name) { return name === 'pastel' || !window.ClayStyle ? window.PastelStyle() : window.ClayStyle(); }
  function setMapStyle(name) {
    state.mapStyle = name; if (window.Store) Store.setUi({ mapStyle: name });
    $('map').dataset.style = name;
    map.setStyle(styleFor(name), { diff: false });
  }

  function createMap() {
    state.mapStyle = (window.Store && Store.ui().mapStyle) || 'clay';
    $('map').dataset.style = state.mapStyle;
    map = new maplibregl.Map({
      container: 'map', style: styleFor(state.mapStyle),
      center: C.view.center, zoom: C.view.zoom, pitch: C.view.pitch, bearing: C.view.bearing,
      maxPitch: 70, maxBounds: placeBounds ? padBounds(withRestaurants(placeBounds), 0.08) : C.maxBounds,
      attributionControl: { compact: true, customAttribution: '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> &copy; <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>' }
    });
    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');
    // "Where am I": browser GPS is WGS84, the same system as this basemap, so the blue dot lines up with the streets.
    if (navigator.geolocation) {
      var geo = new maplibregl.GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: true, showAccuracyCircle: true });
      geo.on('error', function (e) { status(e && e.code === 1 ? 'Location is off. Allow location for this page to see where you are.' : 'Could not find your location right now.'); });
      geo.on('outofmaxbounds', function () { status('You are outside the trip area, so the map stays on Shanghai.'); });
      map.addControl(geo, 'top-right');
    }
    map.addControl(new maplibregl.ScaleControl({ unit: 'metric' }), 'bottom-left');
    map.addControl(new maplibregl.FullscreenControl(), 'top-right');
    map.on('error', function (e) { if (e && e.error && /fetch|load/i.test(e.error.message || '')) status('Some map tiles could not load (offline?).'); });
    map.on('style.load', function () { addMask(); applyBuildings(); });
    map.on('zoom', zoomClasses); zoomClasses();
    makeMotionSafe(map);
    $('map').setAttribute('role', 'region');
    $('map').setAttribute('aria-label', 'Map of Shanghai with your trip pins. The same places are listed in the panel.');
    setupOrbit();
    if (!showIntro()) fitPins(0);
    window.TripMap.map = map;
    // HTML-marker layers don't need the style, so add them straight away (works even if tiles fail).
    readyQueue.splice(0).forEach(function (fn) { fn(map); });
  }

  // prefers-reduced-motion: every camera move jumps instead of flying, and the idle orbit stays off.
  function makeMotionSafe(m) {
    ['flyTo', 'easeTo'].forEach(function (fn) {
      var orig = m[fn].bind(m);
      m[fn] = function (o, ev) { if (TripUI.reducedMotion()) o = Object.assign({}, o, { duration: 0, animate: false }); return orig(o, ev); };
    });
    var fit = m.fitBounds.bind(m);
    m.fitBounds = function (b, o, ev) { if (TripUI.reducedMotion()) o = Object.assign({}, o, { duration: 0, animate: false }); return fit(b, o, ev); };
  }

  function zoomClasses() { $('map').classList.toggle('labels-on', map.getZoom() >= 14.2); }

  // ---------- Intro screen ----------
  function showIntro() {
    var ui = window.Store ? Store.ui() : {};
    var el = $('intro');
    if (ui.intro === false) { el.remove(); return false; }
    var n = window.Store ? Store.places().length : 0, d = window.Store ? Store.plan().days.length : 0;
    $('intro-meta').textContent = n + ' places' + (d ? ' · ' + d + ' days planned' : '');
    $('intro-go').addEventListener('click', function () {
      el.classList.add('leaving');
      setTimeout(function () { el.remove(); }, 900);
      fitPins(4200);
    });
    return true;
  }

  // ---------- Slow orbit when idle ----------
  var lastTouch = Date.now();
  function setupOrbit() {
    ['mousedown', 'touchstart', 'wheel', 'keydown'].forEach(function (ev) {
      map.getContainer().addEventListener(ev, function () { lastTouch = Date.now(); }, { passive: true });
    });
    (function tick() {
      if (state.orbit && !TripUI.reducedMotion() && Date.now() - lastTouch > 6000 && !map.isMoving() && !document.getElementById('intro')) {
        map.setBearing(map.getBearing() + 0.04);
      }
      requestAnimationFrame(tick);
    })();
  }

  // ---------- Content layer registry ----------
  var readyQueue = [];
  function whenReady(fn) { if (map) fn(map); else readyQueue.push(fn); }

  function registerLayer(L) {
    L.visible = L.visible !== false;
    layers.push(L);
    var row = document.createElement('label');
    row.className = 'check';
    row.innerHTML = '<input type="checkbox"' + (L.visible ? ' checked' : '') + '> ' + L.name;
    row.querySelector('input').addEventListener('change', function (e) {
      L.visible = e.target.checked;
      if (L.visible) { L.add && L.add(map); } else { L.remove && L.remove(map); }
    });
    $('layer-list').appendChild(row);
    whenReady(function () { if (L.visible && L.add) L.add(map); });
  }

  // ---------- UI ----------
  function buildTabs() {
    var tabs = document.querySelectorAll('.tabs button');
    var list = document.querySelector('.tabs');
    list.setAttribute('role', 'tablist'); list.setAttribute('aria-label', 'Panel sections');
    tabs.forEach(function (t) {
      t.setAttribute('role', 'tab'); t.id = 'tab-' + t.dataset.tab; t.setAttribute('aria-controls', 'pane-' + t.dataset.tab);
      var pane = $('pane-' + t.dataset.tab); if (pane) { pane.setAttribute('role', 'tabpanel'); pane.setAttribute('aria-labelledby', t.id); }
    });
    // arrow keys move between tabs (ARIA tabs pattern)
    list.addEventListener('keydown', function (e) {
      var arr = [].slice.call(tabs), i = arr.indexOf(document.activeElement); if (i < 0) return;
      var to = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? arr.length - 1 : null;
      if (to == null) return;
      e.preventDefault(); to = (to + arr.length) % arr.length; arr[to].focus(); arr[to].click();
    });
    function show(name) {
      tabs.forEach(function (t) {
        var on = t.dataset.tab === name;
        t.classList.toggle('active', on); t.setAttribute('aria-selected', on ? 'true' : 'false'); t.tabIndex = on ? 0 : -1;
      });
      document.querySelectorAll('.tab-pane').forEach(function (p) { p.hidden = p.id !== 'pane-' + name; });
      if (window.Store) Store.setUi({ tab: name });
      $('panel').classList.remove('collapsed');
      if (TripUI.isNarrow()) setSheet(sheet === 'peek' ? 'half' : sheet);
    }
    tabs.forEach(function (t) { t.addEventListener('click', function () { show(t.dataset.tab); }); });
    show((window.Store && Store.ui().tab) || 'pins');
  }

  function buildUI() {
    buildTabs();
    $('tog-buildings').addEventListener('change', function (e) { state.buildings = e.target.checked; applyBuildings(); });
    var ui = window.Store ? Store.ui() : {};
    state.orbit = !!ui.orbit; $('tog-orbit').checked = state.orbit;
    $('tog-orbit').addEventListener('change', function (e) { state.orbit = e.target.checked; Store.setUi({ orbit: state.orbit }); });
    $('map-style').value = ui.mapStyle || 'clay';
    $('map-style').addEventListener('change', function (e) { setMapStyle(e.target.value); });
    $('tog-intro').checked = ui.intro !== false;
    $('tog-intro').addEventListener('change', function (e) { Store.setUi({ intro: e.target.checked }); });
    C.views.forEach(function (v) {
      var b = document.createElement('button'); b.textContent = v.name;
      b.addEventListener('click', function () {
        if (v.fit) return fitPins(2200);
        map.flyTo({ center: v.center, zoom: v.zoom, pitch: v.pitch, bearing: v.bearing, duration: 2200, essential: true });
      });
      $('views').appendChild(b);
    });
    $('panel-toggle').addEventListener('click', function () {
      if (TripUI.isNarrow()) { setSheet(sheet === 'peek' ? 'half' : 'peek'); return; }
      var c = $('panel').classList.toggle('collapsed');
      syncToggle(c);
    });
    buildSheet();
  }

  function syncToggle(collapsed) {
    var b = $('panel-toggle'), t = collapsed ? 'Show panel' : 'Hide panel';
    b.title = t; b.setAttribute('aria-label', t); b.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
  }

  // ---------- Phone: the panel is a bottom sheet (peek / half / full) ----------
  // Tap the grab bar to step through the sizes, or drag it. The map stays usable above the sheet.
  var sheet = 'half';
  function setSheet(s) {
    sheet = s;
    var p = $('panel');
    p.classList.remove('sheet-peek', 'sheet-half', 'sheet-full');
    if (TripUI.isNarrow()) p.classList.add('sheet-' + s);
    p.classList.toggle('collapsed', TripUI.isNarrow() && s === 'peek');
    var h = $('sheet-handle');
    if (h) { h.setAttribute('aria-label', { peek: 'Panel minimised. Tap to open', half: 'Panel half open. Tap to open fully', full: 'Panel open. Tap to minimise' }[s]); }
    syncToggle(s === 'peek');
    requestAnimationFrame(sheetVar);
  }
  function sheetVar() {
    var p = $('panel'), h = TripUI.isNarrow() && !document.body.classList.contains('card-open') ? p.getBoundingClientRect().height : 0;
    document.documentElement.style.setProperty('--sheet-h', Math.round(h) + 'px');
  }
  function buildSheet() {
    var p = $('panel');
    var h = document.createElement('button');
    h.id = 'sheet-handle'; h.className = 'sheet-handle'; h.type = 'button';
    p.insertBefore(h, p.firstChild);
    var next = { peek: 'half', half: 'full', full: 'peek' };
    var y0 = null, moved = false;
    h.addEventListener('pointerdown', function (e) { y0 = e.clientY; moved = false; h.setPointerCapture(e.pointerId); });
    h.addEventListener('pointermove', function (e) { if (y0 != null && Math.abs(e.clientY - y0) > 12) moved = true; });
    h.addEventListener('pointerup', function (e) {
      if (y0 == null) return;
      var dy = e.clientY - y0; y0 = null;
      if (!moved) { setSheet(next[sheet]); return; }
      if (dy < 0) setSheet(sheet === 'peek' ? 'half' : 'full'); else setSheet(sheet === 'full' ? 'half' : 'peek');
    });
    h.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowUp') { e.preventDefault(); setSheet(sheet === 'peek' ? 'half' : 'full'); }
      if (e.key === 'ArrowDown') { e.preventDefault(); setSheet(sheet === 'full' ? 'half' : 'peek'); }
    });
    if (window.ResizeObserver) new ResizeObserver(sheetVar).observe(p);
    window.addEventListener('resize', function () { setSheet(sheet); });
    setSheet(sheet);
  }

  function start() {
    placeBounds = computePlaceBounds();
    buildUI();
    createMap();
  }

  window.TripMap = { setSheet: function (s) { setSheet(s); }, sheetVar: function () { sheetVar(); }, start: start, registerLayer: registerLayer, onMap: whenReady, fitPins: function (d) { fitPins(d); }, state: state, map: null };
})();
