/* Restaurants tab: every restaurant in data/restaurants.js with its Shanghai branches.
   "All" shows every branch; choosing one restaurant shows only that restaurant's branches, in the list and on the map.
   While this tab is open #map has class food-mode, which hides the trip pins and plan markers.
   A branch becomes a normal trip pin only when it is added to a plan day. */
(function () {
  var D = (window.TripData || {}).restaurants;
  if (!D || !D.length) return;
  var U = window.TripUI;
  var map = null, active = false, popup = null, openBranch = null, markers = {}, tripLimit = null;
  var pick = Store.ui().foodPick || 'all';   // 'all' | restaurant id
  if (pick !== 'all' && !rest(pick)) pick = 'all';

  function $(id) { return document.getElementById(id); }
  function rest(id) { return D.filter(function (r) { return r.id === id; })[0]; }
  function shown() { return pick === 'all' ? D : [rest(pick)]; }
  function count(n) { return n + (n === 1 ? ' branch' : ' branches'); }
  function find(branchId) {
    var hit = null;
    D.forEach(function (r) { r.branches.forEach(function (b, i) { if (b.id === branchId) hit = { r: r, b: b, n: i + 1 }; }); });
    return hit;
  }
  function amapUrl(r, b) {
    if (b.poi) return 'https://www.amap.com/place/' + encodeURIComponent(b.poi);
    return 'https://uri.amap.com/marker?position=' + b.lngLat[0] + ',' + b.lngLat[1] + '&name=' + encodeURIComponent(r.zh + ' ' + b.name) + '&coordinate=wgs84';
  }

  // ---------- Panel ----------
  function render() {
    var total = D.reduce(function (n, r) { return n + r.branches.length; }, 0);
    $('pane-food').innerHTML =
      '<h2 id="food-pick-h">Show</h2>' +
      '<div class="cat-filter food-pick" role="group" aria-labelledby="food-pick-h">' +
        chip('all', 'All restaurants', total, '') +
        D.map(function (r) { return chip(r.id, r.name, r.branches.length, r.color); }).join('') +
      '</div>' +
      shown().map(section).join('') +
      '<p class="pin-hint food-src">From your restaurant list. Hours vary by branch, so check before you go.</p>';
  }
  function chip(id, label, n, color) {
    var on = pick === id;
    return '<button type="button" data-food-pick="' + id + '" aria-pressed="' + on + '" class="' + (on ? 'on' : '') + '">' +
      (color ? '<i class="food-dot" style="--c:' + color + '"></i>' : '') + U.esc(label) + ' <small>' + n + '</small></button>';
  }
  function section(r) {
    return '<section class="food-rest" style="--c:' + r.color + '">' +
      '<h3>' + U.esc(r.name) + ' <span lang="zh">(' + U.esc(r.zh) + ')</span></h3>' +
      '<p class="food-dish">' + U.esc(r.dish) + '</p>' +
      '<p class="pin-hint">' + U.esc(r.hours) + '</p>' +
      '<ul class="pin-list food-list">' + r.branches.map(function (b, i) {
        return '<li data-branch="' + b.id + '" class="' + (openBranch === b.id ? 'active' : '') + '"><b class="food-num" aria-hidden="true">' + (i + 1) + '</b>' +
          '<button type="button" class="link" data-food-go="' + b.id + '">' + U.esc(b.name) + (b.locked ? ' <span class="pin-lock" role="img" aria-label="Position locked" title="Position confirmed on Amap and locked">' + TripPins.lockIcon + '</span>' : '') +
          (b.zh ? '<small lang="zh">' + U.esc(b.zh) + '</small>' : '') + '<small>' + U.esc(b.address) + '</small>' +
          (b.warn ? '<small class="food-warn">' + U.esc(b.warn) + '</small>' : '') + '</button></li>';
      }).join('') + '</ul></section>';
  }

  // ---------- Map ----------
  function clearMarkers() { Object.keys(markers).forEach(function (k) { markers[k].remove(); }); markers = {}; }
  function drawMap() {
    if (!map) return;
    clearMarkers();
    $('map').classList.toggle('food-mode', active);
    if (!active) { closePopup(); return; }
    shown().forEach(function (r) {
      r.branches.forEach(function (b, i) {
        // MapLibre positions the outer element with a transform, so all styling goes on the inner .food-pin
        var el = document.createElement('div');
        el.className = 'food-pin-wrap' + (openBranch === b.id ? ' active' : '');
        el.setAttribute('role', 'button'); el.tabIndex = 0;
        el.setAttribute('aria-label', r.name + ', ' + b.name + '. Open branch details');
        el.innerHTML = '<div class="food-pin" style="--c:' + r.color + '"><b>' + (i + 1) + '</b></div>' +
          '<span class="place-label">' + U.esc((pick === 'all' ? r.name + ' · ' + b.name : b.name) + ' (' + (b.zh || r.zh) + ')') + '</span>';
        el.addEventListener('click', function (e) { e.stopPropagation(); open(b.id); });
        el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(b.id); } });
        markers[b.id] = new maplibregl.Marker({ element: el }).setLngLat(b.lngLat).addTo(map);
      });
    });
  }
  function fit(duration) {
    if (!map) return;
    var pts = [];
    shown().forEach(function (r) { r.branches.forEach(function (b) { pts.push(b.lngLat); }); });
    var box = new maplibregl.LngLatBounds(pts[0], pts[0]);
    pts.forEach(function (p) { box.extend(p); });
    map.fitBounds(box, { padding: U.mapPadding(60), maxZoom: 15, pitch: 0, bearing: 0, duration: duration == null ? 1400 : duration, essential: true });
  }

  function markOpen(id) {
    openBranch = id;
    Object.keys(markers).forEach(function (k) { markers[k].getElement().classList.toggle('active', k === id); });
    document.querySelectorAll('#pane-food li[data-branch]').forEach(function (li) { li.classList.toggle('active', li.dataset.branch === id); });
  }
  function closePopup() { if (popup) { var p = popup; popup = null; p.remove(); } markOpen(null); }
  function popupHtml(h) {
    var days = Store.plan().days;
    return '<div class="food-pop"><small style="color:' + h.r.color + '">' + U.esc(h.r.name) + ' · ' + h.n + ' of ' + h.r.branches.length + '</small>' +
      '<h3>' + U.esc(h.b.name) + '</h3><p lang="zh" class="food-zh">' + U.esc(h.b.zh || h.r.zh) + '</p>' +
      '<p>' + U.esc(h.b.address) + '</p>' +
      (h.b.warn ? '<p class="food-warn">' + U.esc(h.b.warn) + '</p>' : '') +
      '<p class="pin-hint">' + U.esc(h.r.hours) + '</p>' +
      (days.length
        ? '<div class="food-add"><select aria-label="Day">' + days.map(function (d, i) { return '<option value="' + U.esc(d.id) + '">Day ' + (i + 1) + (d.date ? ' · ' + U.esc(U.fmtDate(d.date)) : '') + '</option>'; }).join('') +
          '</select><button type="button" class="pin-btn pin-btn--primary" data-food-add>Add to plan</button></div><p class="food-added pin-hint" role="status"></p>'
        : '<p class="pin-hint">Create a day in the Plan tab to add this branch to it.</p>') +
      '<p class="food-links"><a href="' + U.esc(amapUrl(h.r, h.b)) + '" target="_blank" rel="noopener">Open in Amap ↗</a>' +
      '<a href="https://uri.amap.com/navigation?to=' + h.b.lngLat[0] + ',' + h.b.lngLat[1] + ',' + encodeURIComponent(h.b.zh || h.r.zh) + '&mode=bus&coordinate=wgs84&callnative=1" target="_blank" rel="noopener">Directions ↗</a></p></div>';
  }
  function open(id) {
    var h = find(id); if (!h || !map) return;
    closePopup();
    if (U.isNarrow()) TripMap.setSheet('peek');   // leave room for the details on a phone
    var pop = popup = new maplibregl.Popup({ offset: 16, maxWidth: '280px', focusAfterOpen: false }).setLngLat(h.b.lngLat).setHTML(popupHtml(h)).addTo(map);
    pop.on('close', function () { if (popup === pop) { popup = null; markOpen(null); } });
    markOpen(id);
    // The branch may still be off screen: focus without letting the browser scroll the whole page to it.
    var x = pop.getElement().querySelector('.maplibregl-popup-close-button'); if (x) x.focus({ preventScroll: true });
    var add = pop.getElement().querySelector('[data-food-add]');
    if (add) add.addEventListener('click', function () {
      var sel = pop.getElement().querySelector('select');
      Store.addStop(sel.value, tripPin(h).id);
      pop.getElement().querySelector('.food-added').textContent = 'Added to ' + sel.options[sel.selectedIndex].text + '.';
    });
    map.flyTo({ center: h.b.lngLat, zoom: Math.max(map.getZoom(), 15), duration: 1200, essential: true, padding: { top: 0, bottom: 0, left: 0, right: 0 },
      offset: U.isNarrow() ? [0, 90] : [$('panel').classList.contains('collapsed') ? 0 : 170, 90] });
  }
  // The plan refers to trip pins: reuse the pin for this branch, or make one.
  function tripPin(h) {
    return (h.b.placeId && Store.place(h.b.placeId)) || Store.place(h.b.id) ||
      Store.addPlace(Store.branchPlace(h.r, h.b));
  }

  function choose(id) {
    pick = id === 'all' || rest(id) ? id : 'all';
    Store.setUi({ foodPick: pick });
    closePopup(); render(); drawMap();
    if (active) fit();
    if (window.TripNav && TripNav.refreshOpen) TripNav.refreshOpen();
  }
  // Trip routes would run between hidden pins, so they are hidden with them.
  function showRoutes(on) {
    ['plan-route-casing', 'plan-route', 'plan-route-walk', 'plan-route-train', 'plan-route-train-stripe'].forEach(function (id) {
      if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', on ? 'visible' : 'none');
    });
  }
  function setActive(on) {
    if (on === active) return;
    active = on;
    // The usual camera limit hugs the trip pins; branches near its edge would end up under the panel.
    if (on) { tripLimit = map.getMaxBounds(); map.setMaxBounds(TripMapConfig.maxBounds); }
    else { map.setMaxBounds(tripLimit); }
    showRoutes(!on);
    if (on && document.body.classList.contains('card-open')) TripDetail.close();
    drawMap();
    if (on) fit();
  }

  function bindPane() {
    var pane = $('pane-food');
    pane.addEventListener('click', function (e) {
      var p = e.target.closest('[data-food-pick]');
      if (p) {
        choose(p.dataset.foodPick);
        var again = pane.querySelector('[data-food-pick="' + pick + '"]'); if (again) again.focus();
        return;
      }
      var g = e.target.closest('[data-food-go]'); if (g) open(g.dataset.foodGo);
    });
    function hover(on) {
      return function (e) {
        var li = e.target.closest('li[data-branch]'), m = li && markers[li.dataset.branch];
        if (m) m.getElement().classList.toggle('hl', on);
      };
    }
    pane.addEventListener('mouseover', hover(true)); pane.addEventListener('focusin', hover(true));
    pane.addEventListener('mouseout', hover(false)); pane.addEventListener('focusout', hover(false));
  }

  render(); bindPane();
  TripMap.onMap(function (m) {
    map = m;
    // plan.js adds its route layers again after a map style change
    m.on('styledata', function () { if (active) showRoutes(false); });
    // Follow the panel tabs (app.js switches panes; we only react).
    document.querySelectorAll('.tabs button').forEach(function (t) {
      t.addEventListener('click', function () { setActive(t.dataset.tab === 'food'); });
    });
    var start = function () { if (Store.ui().tab === 'food') setActive(true); };
    var go = $('intro') && $('intro-go');
    if (go) go.addEventListener('click', function () { setTimeout(start, 4400); });   // after the opening fly-in
    else start();
  });

  window.TripFood = { choose: choose, picked: function () { return pick; }, list: function () { return D; }, count: count };
})();
