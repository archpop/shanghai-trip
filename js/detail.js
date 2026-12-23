/* Place card: opens when a pin is clicked. Flies the camera in, shows the place,
   lets you add it to a day of the plan, remove it, or step to the previous / next place. */
(function () {
  var U = window.TripUI, C = window.TripMapConfig;
  var el, map, currentId = null;

  function list() { return TripPins.visiblePlaces(); }

  function open(id, opts) {
    var p = Store.place(id); if (!p || !map) return;
    currentId = id;
    TripPins.setActive(id);
    render();
    el.classList.add('open');
    document.body.classList.add('card-open');
    if (window.TripMap && TripMap.sheetVar) TripMap.sheetVar();
    if (!(opts && opts.noFly)) {
      var narrow = window.innerWidth < 700;
      map.flyTo({
        center: p.lngLat, zoom: Math.max(C.placeZoom, Math.min(map.getZoom(), 17)), pitch: 60,
        bearing: map.getBearing() + 25, duration: 2400, essential: true,
        padding: narrow ? { bottom: window.innerHeight * 0.45 } : { right: 380, left: 0 }
      });
    }
  }

  function close() {
    el.classList.remove('open'); currentId = null; TripPins.setActive(null);
    document.body.classList.remove('card-open');
    if (window.TripMap && TripMap.sheetVar) TripMap.sheetVar();
    map.easeTo({ padding: { right: 0, left: 0, bottom: 0 }, duration: 600 });
  }

  function step(dir) {
    var l = list(); if (!l.length) return;
    var i = l.findIndex(function (p) { return p.id === currentId; });
    open(l[(i + dir + l.length) % l.length].id);
  }

  function render() {
    var p = Store.place(currentId); if (!p) { close(); return; }
    var l = list(), i = l.findIndex(function (q) { return q.id === p.id; });
    var days = Store.plan().days;
    var inPlan = [];
    days.forEach(function (d, di) { d.stops.forEach(function (s) { if (s.placeId === p.id) inPlan.push('Day ' + (di + 1) + (s.time ? ' · ' + U.range(s) : '')); }); });

    el.innerHTML =
      '<figure class="card__photo" data-cat="' + p.category + '"><img alt="" hidden><figcaption hidden></figcaption></figure>' +
      '<button class="card__close" data-act="close" title="Close (Esc)" aria-label="Close place card">×</button>' +
      '<div class="card__body">' +
        '<div class="card__meta"><span class="tag" data-cat="' + p.category + '">' + TripPins.icon(p.category) + (TripPins.labels[p.category] || p.category) + '</span>' +
        '<span class="card__index">' + (i >= 0 ? pad(i + 1) + ' / ' + pad(l.length) : '') + '</span></div>' +
        '<h2 class="card__title">' + U.esc(p.name) + '</h2>' +
        (p.address ? '<p class="card__addr">' + U.esc(p.address) + '</p>' : '') +
        '<p class="card__extract" hidden></p>' +
        (inPlan.length ? '<p class="card__inplan">In your plan: ' + inPlan.map(U.esc).join(', ') + '</p>' : '') +
        '<div class="card__section"><h3>Add to plan</h3><p class="card__added" role="status"></p>' +
          (days.length
            ? '<div class="card__plan"><select data-f="day">' + days.map(function (d, di) { return '<option value="' + d.id + '">Day ' + (di + 1) + (d.date ? ' · ' + U.fmtDate(d.date) : '') + '</option>'; }).join('') +
              '</select></div><div class="card__plan card__plan--times"><label>Start <input type="time" data-f="time"></label><label>End <input type="time" data-f="end"></label>' +
              '<button class="pin-btn pin-btn--primary" data-act="plan">Add</button></div>'
            : '<p class="pin-hint">Create a day in the Plan tab first.</p>') +
        '</div>' +
        '<div class="card__links">' +
          '<a href="https://www.google.com/search?q=' + encodeURIComponent(p.name + ' Shanghai') + '" target="_blank" rel="noopener">Search the web ↗</a>' +
          '<a class="card__dir" href="https://uri.amap.com/navigation?to=' + p.lngLat[0] + ',' + p.lngLat[1] + ',' + encodeURIComponent(p.zh || p.name) + '&mode=bus&coordinate=wgs84&callnative=1" target="_blank" rel="noopener" title="Route from where you are, in Amap (opens the app on a phone)">Directions</a>' +
          '<a href="https://uri.amap.com/marker?position=' + p.lngLat[0] + ',' + p.lngLat[1] + '&name=' + encodeURIComponent(p.zh || p.name) + '&coordinate=wgs84" target="_blank" rel="noopener">Open in Amap ↗</a>' +
        '</div>' +
        '<div class="card__lock">' + (p.locked
          ? '<span class="card__lockmsg">' + TripPins.lockIcon + (/^amap/.test(p.checked || '') ? 'Position confirmed on Amap and locked' : 'Position locked') + '</span>'
          : '<span class="card__lockmsg">Not locked. Drag the pin on the map to move it.</span>') +
          '<button class="pin-btn" data-act="lock">' + (p.locked ? 'Unlock' : 'Lock position') + '</button></div>' +
      '</div>' +
      '<div class="card__nav">' +
        '<button class="nav-btn" data-act="prev" title="Previous (←)" aria-label="Previous place">← Prev</button>' +
        '<button class="pin-btn pin-btn--danger" data-act="remove">Remove pin</button>' +
        '<button class="nav-btn" data-act="next" title="Next (→)" aria-label="Next place">Next →</button>' +
      '</div>';
    U.twoClick(el.querySelector('[data-act=remove]'), 'Click again to remove', function () { Store.removePlace(p.id); close(); });
    loadPhoto(p);
  }

  function loadPhoto(p) {
    var fig = el.querySelector('.card__photo'), img = fig.querySelector('img'), cap = fig.querySelector('figcaption');
    var ex = el.querySelector('.card__extract');
    fig.classList.add('loading');
    TripPhotos.get(p).then(function (r) {
      if (currentId !== p.id) return;
      fig.classList.remove('loading');
      if (!r) { fig.classList.add('empty'); return; }
      img.onload = function () { img.hidden = false; requestAnimationFrame(function () { img.classList.add('in'); }); };
      img.onerror = function () { fig.classList.add('empty'); };
      img.src = r.src;
      if (r.credit) {
        cap.hidden = false;
        cap.innerHTML = r.href ? '<a href="' + U.esc(r.href) + '" target="_blank" rel="noopener">Photo: ' + U.esc(r.credit) + '</a>' : 'Photo: ' + U.esc(r.credit);
      }
      if (r.extract) { ex.hidden = false; ex.textContent = r.extract.length > 260 ? r.extract.slice(0, 257).replace(/\s+\S*$/, '') + '…' : r.extract; }
    });
  }

  function pad(n) { return n < 10 ? '0' + n : '' + n; }

  TripMap.onMap(function (m) {
    map = m;
    el = document.getElementById('detail');
    el.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]'); if (!b) return;
      var a = b.dataset.act;
      if (a === 'close') close();
      if (a === 'prev') step(-1);
      if (a === 'next') step(1);
      if (a === 'lock') {
        var lp = Store.place(currentId); if (!lp) return;
        Store.setLocked(currentId, !lp.locked);   // the card is drawn again by the store listener
        var lb = el.querySelector('[data-act=lock]'); if (lb) lb.focus();
      }
      if (a === 'plan') {
        var sel = el.querySelector('[data-f=day]'), dayLabel = sel.options[sel.selectedIndex].text;
        Store.addStop(sel.value, currentId, el.querySelector('[data-f=time]').value, el.querySelector('[data-f=end]').value);
        var msg = el.querySelector('.card__added'); if (msg) msg.textContent = 'Added to ' + dayLabel + '.';
      }
    });
    document.addEventListener('keydown', function (e) {
      if (!currentId || /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    });
    Store.on(function () { if (currentId) render(); });
  });

  window.TripDetail = { open: open, close: close };
})();
