/* Pins layer + Pins tab: category filters, hover labels, add (click map), remove, drag to move.
   Clicking a pin opens the place card (js/detail.js). */
(function () {
  var CATS = ['sight', 'attraction', 'food', 'shopping', 'hotel', 'transport'];
  var LABEL = { sight: 'Sight', attraction: 'Attraction', food: 'Food', shopping: 'Shopping', hotel: 'Hotel', transport: 'Transport' };
  // Pin symbols: simple line icons (24x24), drawn white on an earth-tone badge.
  var ICONS = {
    sight:      '<path d="M3 21h18M5 21V10M9 21V10M15 21V10M19 21V10M2 10h20L12 3 2 10z"/>',
    attraction: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z"/>',
    food:       '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 005 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 7.5V13H17"/>',
    shopping:   '<path d="M5 8h14l-1 13H6L5 8zM9 8V6a3 3 0 016 0v2"/>',
    hotel:      '<path d="M3 19V6M3 15h18v4M21 15v-3a3 3 0 00-3-3h-7v6M7 12.5a1.5 1.5 0 100-.01"/>',
    transport:  '<path d="M2.5 13.5l19-6.5-3 4-9 3-2 5-1.5.5.5-4.5-4 1.5z"/>'
  };
  var LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>';
  function icon(cat) {
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[cat] || ICONS.sight) + '</svg>';
  }
  var markers = {};          // id -> maplibre Marker
  var map = null, adding = false, draftPopup = null, activeId = null;
  var hidden = Store.ui().hiddenCats || [];
  var query = '';   // Pins tab search text (filters the list only; the map keeps every pin of the shown categories)
  var U = window.TripUI;

  function visiblePlaces() { return Store.places().filter(function (p) { return hidden.indexOf(p.category) < 0; }); }
  function fold(s) { return String(s || '').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, ''); }
  function listedPlaces() {
    var q = fold(query); if (!q) return visiblePlaces();
    return visiblePlaces().filter(function (p) { return fold(p.name).indexOf(q) >= 0 || fold(p.address).indexOf(q) >= 0 || fold(LABEL[p.category]).indexOf(q) >= 0; });
  }
  // List row and marker highlight each other on hover / focus.
  function hl(id, on) {
    var m = markers[id]; if (m) m.getElement().classList.toggle('hl', on);
    var li = document.querySelector('#pin-list li[data-id="' + id + '"]'); if (li) li.classList.toggle('hl', on);
  }

  // ---------- Markers ----------
  function addMarker(p) {
    var el = document.createElement('div');
    el.className = 'place-marker-wrap' + (p.id === activeId ? ' active' : '');
    // a real keyboard target: Tab reaches each pin, Enter opens its card
    el.setAttribute('role', 'button'); el.tabIndex = 0;
    el.setAttribute('aria-label', p.name + ', ' + (LABEL[p.category] || p.category) + (p.locked ? ', position locked' : '') + '. Open place card');
    el.innerHTML = '<div class="place-marker" data-cat="' + p.category + '">' + icon(p.category) + '</div><span class="place-label">' + U.esc(p.name) + '</span>';
    var dragged = false;
    var m = new maplibregl.Marker({ element: el, draggable: !p.locked, anchor: 'bottom', offset: [0, -3] }).setLngLat(p.lngLat).addTo(map);
    m.on('dragstart', function () { dragged = true; });
    m.on('dragend', function () {
      var ll = m.getLngLat(); Store.updatePlace(p.id, { lngLat: [U.round(ll.lng), U.round(ll.lat)], manual: true });
      setTimeout(function () { dragged = false; }, 50);
    });
    el.addEventListener('click', function (e) { e.stopPropagation(); if (!dragged && !adding) TripDetail.open(p.id); });
    el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); TripDetail.open(p.id); } });
    el.addEventListener('mouseenter', function () { hl(p.id, true); });
    el.addEventListener('mouseleave', function () { hl(p.id, false); });
    markers[p.id] = m;
  }

  function render() {
    Object.keys(markers).forEach(function (id) { markers[id].remove(); });
    markers = {};
    if (map && layer.visible) visiblePlaces().forEach(addMarker);
    renderList();
  }

  function setActive(id) {
    activeId = id;
    Object.keys(markers).forEach(function (k) { markers[k].getElement().classList.toggle('active', k === id); });
    document.querySelectorAll('#pin-list li').forEach(function (li) { li.classList.toggle('active', li.dataset.id === id); });
    var cur = id && document.querySelector('#pin-list li[data-id="' + id + '"]');
    if (cur && cur.offsetParent) cur.scrollIntoView({ block: 'nearest' });
  }

  // ---------- Pins tab ----------
  function renderList() {
    var box = document.getElementById('pin-list');
    if (!box) return;
    var shown = listedPlaces();
    document.getElementById('pin-count').textContent = (query ? shown.length + ' found · ' : '') + visiblePlaces().length + ' of ' + Store.places().length + ' pins';
    document.getElementById('cat-filter').innerHTML = CATS.map(function (c) {
      var n = Store.places().filter(function (p) { return p.category === c; }).length;
      if (!n) return '';
      return '<button data-cat-toggle="' + c + '" aria-pressed="' + (hidden.indexOf(c) < 0) + '" title="Show or hide ' + LABEL[c].toLowerCase() + ' pins" class="' + (hidden.indexOf(c) < 0 ? 'on' : '') + '"><i class="ico" data-cat="' + c + '">' + icon(c) + '</i>' + LABEL[c] + ' <small>' + n + '</small></button>';
    }).join('');
    box.innerHTML = shown.map(function (p) {
      return '<li data-id="' + p.id + '" class="' + (p.id === activeId ? 'active' : '') + '"><i class="ico" data-cat="' + p.category + '" aria-hidden="true">' + icon(p.category) + '</i>' +
        '<button class="link" data-act="go" title="Open place card">' + U.esc(p.name) + '</button>' +
        (p.locked ? '<span class="pin-lock" role="img" aria-label="Position locked" title="Position checked and locked">' + LOCK + '</span>' : '') +
        '<button class="x" data-act="del" title="Remove pin" aria-label="Remove ' + U.esc(p.name) + '">×</button></li>';
    }).join('') || '<li class="pin-empty pin-hint">' + (query ? 'No pin matches “' + U.esc(query) + '”.' : 'No pins shown. Turn a category on above.') + '</li>';
  }

  function buildTab() {
    var pane = document.getElementById('pane-pins');
    pane.innerHTML =
      '<div id="cat-filter" class="cat-filter" aria-label="Show categories"></div>' +
      '<div class="pin-search"><input id="pin-q" type="search" placeholder="Find a pin (name, area, type)" aria-label="Find a pin" autocomplete="off"></div>' +
      '<button id="pin-add" class="pin-btn pin-btn--primary pin-btn--wide">+ Add pin</button>' +
      '<div class="pin-row"><span id="pin-count" class="pin-hint"></span>' +
      '<button id="pin-save" class="pin-btn" title="Download places.js; put it in the data folder to make changes permanent">Save file</button>' +
      '<button id="pin-reset" class="pin-btn" title="Go back to the pin list in data/places.js">Reset</button></div>' +
      '<ul id="pin-list" class="pin-list"></ul>';
    document.getElementById('pin-add').addEventListener('click', function () { setAdding(!adding); });
    var qIn = document.getElementById('pin-q');
    qIn.addEventListener('input', function () { query = qIn.value.trim(); renderList(); });
    qIn.addEventListener('keydown', function (e) {   // Enter opens the first match
      if (e.key === 'Enter') { var f = listedPlaces()[0]; if (f) TripDetail.open(f.id); }
      if (e.key === 'Escape') { qIn.value = ''; query = ''; renderList(); }
    });
    var listEl = document.getElementById('pin-list');
    ['mouseover', 'focusin'].forEach(function (ev) { listEl.addEventListener(ev, function (e) { var li = e.target.closest('li[data-id]'); if (li) hl(li.dataset.id, true); }); });
    ['mouseout', 'focusout'].forEach(function (ev) { listEl.addEventListener(ev, function (e) { var li = e.target.closest('li[data-id]'); if (li) hl(li.dataset.id, false); }); });
    document.getElementById('pin-save').addEventListener('click', Store.downloadPlaces);
    U.twoClick(document.getElementById('pin-reset'), 'Sure? Click again', function () { Store.resetPlaces(); });
    document.getElementById('cat-filter').addEventListener('click', function (e) {
      var b = e.target.closest('[data-cat-toggle]'); if (!b) return;
      var c = b.dataset.catToggle, i = hidden.indexOf(c);
      if (i < 0) hidden.push(c); else hidden.splice(i, 1);
      Store.setUi({ hiddenCats: hidden });
      render();
    });
    document.getElementById('pin-list').addEventListener('click', function (e) {
      var btn = e.target.closest('button'); if (!btn) return;
      var id = btn.closest('li').dataset.id;
      hl(id, false);
      if (btn.dataset.act === 'go') TripDetail.open(id);
      if (btn.dataset.act === 'del') {
        if (btn.dataset.armed) Store.removePlace(id);
        else { btn.dataset.armed = '1'; btn.textContent = 'Remove?'; btn.classList.add('armed'); }
      }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && adding) setAdding(false); });
    renderList();
  }

  // ---------- Add mode ----------
  function setAdding(on) {
    adding = on;
    var btn = document.getElementById('pin-add');
    btn.classList.toggle('active', on);
    btn.textContent = on ? 'Click the map… (Esc to cancel)' : '+ Add pin';
    map.getCanvas().style.cursor = on ? 'crosshair' : '';
    if (!on && draftPopup) { draftPopup.remove(); draftPopup = null; }
  }

  function openForm(lngLat) {
    var opts = CATS.map(function (c) { return '<option value="' + c + '">' + LABEL[c] + '</option>'; }).join('');
    var html = '<form class="pin-form"><h3>New pin</h3>' +
      '<input name="name" placeholder="Name" required autocomplete="off">' +
      '<select name="category">' + opts + '</select>' +
      '<input name="address" placeholder="Address or note (optional)" autocomplete="off">' +
      '<div class="pin-actions"><button type="button" class="pin-btn" data-act="cancel">Cancel</button>' +
      '<button type="submit" class="pin-btn pin-btn--primary">Add</button></div></form>';
    draftPopup = new maplibregl.Popup({ offset: 6, closeOnClick: false, maxWidth: '260px' }).setLngLat(lngLat).setHTML(html).addTo(map);
    var form = draftPopup.getElement().querySelector('form');
    form.name.focus();
    form.querySelector('[data-act=cancel]').addEventListener('click', function () { setAdding(false); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var name = form.name.value.trim(); if (!name) return;
      setAdding(false);
      var p = Store.addPlace({ name: name, category: form.category.value, lngLat: [U.round(lngLat.lng), U.round(lngLat.lat)], address: form.address.value.trim(), checked: 'user' });
      if (hidden.indexOf(p.category) >= 0) { hidden.splice(hidden.indexOf(p.category), 1); Store.setUi({ hiddenCats: hidden }); render(); }
      TripDetail.open(p.id);
    });
  }

  var layer = {
    id: 'places', name: 'Show pins', visible: true,
    add: function (m) {
      if (!map) {
        map = m;
        buildTab();
        map.on('click', function (e) { if (adding && !draftPopup) openForm(e.lngLat); });
        Store.on(function (what) { if (what === 'places') render(); });
      }
      layer.visible = true; render();
    },
    remove: function () { layer.visible = false; render(); }
  };

  window.TripPins = { visiblePlaces: visiblePlaces, setActive: setActive, labels: LABEL, icon: icon, lockIcon: LOCK };
  TripMap.registerLayer(layer);
})();
