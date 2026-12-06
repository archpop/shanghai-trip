/* Plan tab (days + timed stops) and the plan overlay on the map (numbered stops + route per day). */
(function () {
  var U = window.TripUI;
  // Day colours: clay red first, then deep tones that hold white text and read on bone white
  var COLORS = ['#b4472e', '#4a6a0c', '#2c5a5e', '#7a3a5c', '#8a6118', '#3f5e8c', '#2b2320', '#9a4f1c'];
  var map = null, markers = [];
  var filter = Store.ui().planFilter || 'all';   // 'off' | 'all' | <dayId>

  function dayColor(i) { return COLORS[i % COLORS.length]; }

  // ---------- Leg estimates between stops ----------
  // Trip travels by walking, metro (subway) and train only. Straight line x 1.3 for the real path.
  //  walk:   4.5 km/h, used while it is 20 min or less.
  //  subway: about 30 km/h door to door in the train, plus 12 min to walk to the station, wait and walk out.
  //  train:  legs to/from the airport (Maglev from Longyang Rd + metro) or over 30 km: about 60 km/h plus 15 min for transfers.
  // Rough guides only (no routing service), shown with "~".
  var MODES = {
    walk:   { label: 'walk',   icon: '<path d="M13 4.5a1.5 1.5 0 1 0 0-.01M10 21l2-6 3 3v3M9 12l2-4 3 1 2 3M11 8l-1 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' },
    subway: { label: 'metro',  icon: '<rect x="5" y="3" width="14" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8 21l2-4M16 21l-2-4M5 11h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>' },
    train:  { label: 'train',  icon: '<path d="M4 15c0-6 4-10 12-10h2l2 4v6zM4 15h16M7 19l-2 2M17 19l2 2M9 10h6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>' }
  };
  function km(a, b) {
    var R = 6371, r = Math.PI / 180, dLat = (b[1] - a[1]) * r, dLng = (b[0] - a[0]) * r;
    var h = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return 2 * R * Math.asin(Math.sqrt(h)) * 1.3;
  }
  function isAirport(p) { var t = p ? (p.name || '') + ' ' + (p.address || '') : ''; return !!p && (p.id === 'pvg' || /\bairport\b/i.test(t) || /\b(PVG|SHA)\b/.test(t)); }
  function leg(pa, pb) {
    var d = km(pa.lngLat, pb.lngLat), walk = Math.round(d / 4.5 * 60);
    var subway = Math.round(d / 30 * 60) + 12, train = Math.round(d / 60 * 60) + 15;
    var air = isAirport(pa) || isAirport(pb);
    var mode = walk <= 20 ? 'walk' : ((air && d > 15) || d > 30 ? 'train' : 'subway');
    var best = Math.min(walk, mode === 'train' ? train : mode === 'subway' ? subway : walk);
    if (best === walk) mode = 'walk';
    var out = { km: d, walk: walk, subway: subway, train: train, air: air, best: best, mode: mode };
    // With the metro network loaded (js/metro.js), plan the leg over real lines and stations instead.
    if (window.TripMetro) {
      var r = TripMetro.route(pa.lngLat, pb.lngLat);
      out.route = r; out.mode = r.mode; out.best = r.total; out.km = r.mode === 'walk' ? r.km : d;
      if (r.mode !== 'walk') out.subway = r.total;
    }
    return out;
  }
  function fmtKm(d) { return d < 1 ? Math.max(50, Math.round(d * 20) * 50) + ' m' : (d < 10 ? d.toFixed(1) : Math.round(d)) + ' km'; }
  function modeName(l) { return l.mode === 'train' && l.air ? 'Maglev + metro' : MODES[l.mode].label; }
  function legText(l) {
    if (l.route && l.mode !== 'walk') return TripMetro.summaryHtml(l.route) + ' <span>~' + U.fmtDur(l.best) + (l.route.transfers ? ' · ' + l.route.transfers + ' change' + (l.route.transfers > 1 ? 's' : '') : '') + (TripMetro.fareText(l.route) ? ' · ' + TripMetro.fareText(l.route) : '') + '</span>';
    return fmtKm(l.km) + ' · ' + modeName(l) + ' ~' + U.fmtDur(l.best);
  }
  function legTitle(l, np) {
    if (l.route) {
      var r = l.route;
      return 'To ' + np.name + '. ' + (r.mode === 'walk' ? 'Walk about ' + U.fmtDur(r.total) + '.' :
        r.steps.map(function (x) { return x.type === 'ride' ? x.line.name + ' ' + x.from.en + ' to ' + x.to.en + ' (' + x.stops + ' stops)' : x.type === 'change' ? 'change' : 'walk ' + Math.round(x.min) + ' min'; }).join(', ') + '.') +
        ' Estimate from the metro network; full steps in the Transport tab.';
    }
    return 'To ' + np.name + '. Rough estimate from straight-line distance (walk ' + U.fmtDur(l.walk) + ', metro ' + U.fmtDur(l.subway) + (l.mode === 'train' ? ', ' + modeName(l) + ' ' + U.fmtDur(l.train) : '') + '). Check Amap for the real route.';
  }
  function legIcon(mode) { return '<svg viewBox="0 0 24 24" width="12" height="12" aria-hidden="true">' + MODES[mode].icon + '</svg>'; }

  // ---------- Plan tab ----------
  function render() {
    var pane = document.getElementById('pane-plan');
    var days = Store.plan().days;
    if (filter !== 'off' && filter !== 'all' && !Store.day(filter)) filter = 'all';

    var chips = '<div class="chips chips--filter">' +
      chip('off', 'Off') + chip('all', 'All days') +
      days.map(function (d, i) { return chip(d.id, 'Day ' + (i + 1) + (d.date ? ' · ' + U.fmtDate(d.date) : ''), dayColor(i)); }).join('') + '</div>';

    var placeOpts = Store.places().slice().sort(function (a, b) { return a.name.localeCompare(b.name); })
      .map(function (p) { return '<option value="' + p.id + '">' + U.esc(p.name) + '</option>'; }).join('');

    var cards = days.map(function (d, i) {
      var stops = d.stops.map(function (s, j) {
        var p = Store.place(s.placeId);
        var st = U.toMin(s.time), en = U.toMin(s.end), next = d.stops[j + 1];
        var meta = [], legRow = '';
        if (st != null && en != null) meta.push(en > st ? '<span class="dur">' + U.fmtDur(en - st) + '</span>' : '<span class="warn">ends before it starts</span>');
        var np = next && Store.place(next.placeId), l = p && np ? leg(p, np) : null;
        if (next && en != null && U.toMin(next.time) != null) {
          var gap = U.toMin(next.time) - en;
          if (gap < 0) meta.push('<span class="warn">overlaps next stop by ' + U.fmtDur(-gap) + '</span>');
          else if (l && l.km > 0.15 && gap < l.best) meta.push('<span class="warn">tight: ' + (gap ? U.fmtDur(gap) : 'no time') + ' to travel ~' + U.fmtDur(l.best) + '</span>');
          else if (gap > 0) meta.push('<span class="gap">' + U.fmtDur(l ? gap - l.best : gap) + ' free' + (l ? ' after travel' : '') + '</span>');
        }
        if (l) legRow = '<div class="leg leg--' + l.mode + '" title="' + U.esc(legTitle(l, np)) + '">' +
          legIcon(l.mode) +
          '<span>' + legText(l) + '</span></div>';
        return '<li data-idx="' + j + '">' + grip('stop', 'Drag to reorder or move to another day') + '<div class="stop-time">' +
          '<input type="time" value="' + U.esc(s.time) + '" data-f="time" title="Start" aria-label="Start time">' +
          '<input type="time" value="' + U.esc(s.end || '') + '" data-f="end" title="End" aria-label="End time"></div>' +
          '<span class="num" style="background:' + dayColor(i) + '">' + (j + 1) + '</span>' +
          '<div class="stop-main"><button class="link" data-act="go">' + U.esc(p ? p.name : '(removed pin)') + '</button>' +
          (meta.length ? '<div class="stop-meta">' + meta.join(' · ') + '</div>' : '') +
          '<input class="note" placeholder="Note" aria-label="Note for ' + U.esc(p ? p.name : 'stop') + '" value="' + U.esc(s.note) + '" data-f="note">' + legRow + '</div>' +
          '<button class="x" data-act="del-stop" title="Remove stop" aria-label="Remove ' + U.esc(p ? p.name : 'stop') + ' from day ' + (i + 1) + '">×</button></li>';
      }).join('');
      return '<div class="day" data-day="' + d.id + '" style="--day:' + dayColor(i) + '">' +
        '<div class="day__head">' + grip('day', 'Drag to reorder days') + '<b>Day ' + (i + 1) + '</b><input type="date" value="' + U.esc(d.date) + '" data-f="date">' +
        '<button class="x" data-act="del-day" title="Delete day">×</button></div>' +
        '<input class="day__title" placeholder="Title (e.g. Bund & Lujiazui)" value="' + U.esc(d.title) + '" data-f="title">' + daySpan(d) +
        '<ol class="stops">' + (stops || '<li class="empty pin-hint">No stops yet</li>') + '</ol>' +
        (placeOpts ? '<div class="add-stop"><select data-f="place">' + placeOpts + '</select>' +
          '<div class="stop-time"><input type="time" data-f="newtime" title="Start"><input type="time" data-f="newend" title="End"></div>' +
          '<button class="pin-btn" data-act="add-stop">Add</button></div>' +
          '<p class="pin-hint add-hint">Start and end are optional: a blank start follows the previous stop, a blank end means 1 hour.</p>' : '') +
        '</div>';
    }).join('');

    pane.innerHTML =
      '<h2>Show on map</h2>' + chips +
      '<h2 class="mt">Schedule</h2>' + (days.length ? '<p class="pin-hint drag-hint">Drag the dotted handles to reorder stops, move a stop to another day, or reorder days.</p>' +
        '<p class="pin-hint route-key"><span class="rk rk--walk"></span>walk <span class="rk rk--subway"></span>metro <span class="rk rk--train"></span>train (Maglev to PVG)' + (window.TripMetro ? ' · <button class="link" data-act="metro-tab">Step-by-step in Transport tab</button>' : '') + '</p>' : '') +
      (cards || '<p class="pin-hint">No days yet. Add your first day, then add stops from your pins.</p>') +
      '<button class="pin-btn pin-btn--primary pin-btn--wide" data-act="add-day">+ Add day</button>' +
      '<div class="pin-row"><span class="pin-hint">' + days.length + ' days</span>' +
      '<button class="pin-btn" data-act="save" title="Download plan.js; put it in the data folder to make the plan permanent">Save file</button>' +
      '<button class="pin-btn" data-act="reset" title="Go back to data/plan.js">Reset</button></div>';
    U.twoClick(pane.querySelector('[data-act=reset]'), 'Sure? Click again', function () { Store.resetPlan(); });
  }

  function grip(kind, title) {
    return '<span class="grip" data-drag="' + kind + '" tabindex="0" role="button" title="' + title + ' (or focus and use ↑ ↓)" aria-label="' + title + '">' +
      '<svg viewBox="0 0 10 16" width="9" height="14" aria-hidden="true"><g fill="currentColor"><circle cx="2.5" cy="3" r="1.4"/><circle cx="7.5" cy="3" r="1.4"/>' +
      '<circle cx="2.5" cy="8" r="1.4"/><circle cx="7.5" cy="8" r="1.4"/><circle cx="2.5" cy="13" r="1.4"/><circle cx="7.5" cy="13" r="1.4"/></g></svg></span>';
  }

  function daySpan(d) {
    var starts = d.stops.map(function (s) { return U.toMin(s.time); }).filter(function (x) { return x != null; });
    var ends = d.stops.map(function (s) { return U.toMin(s.end) != null ? U.toMin(s.end) : U.toMin(s.time); }).filter(function (x) { return x != null; });
    if (!starts.length) return '';
    var travel = 0, dist = 0;
    for (var j = 1; j < d.stops.length; j++) {
      var a = Store.place(d.stops[j - 1].placeId), b = Store.place(d.stops[j].placeId);
      if (a && b) { var l = leg(a, b); travel += l.best; dist += l.km; }
    }
    return '<div class="day__span">' + U.fromMin(Math.min.apply(null, starts)) + '–' + U.fromMin(Math.max.apply(null, ends)) + ' · ' + d.stops.length + ' stops' +
      (travel ? ' · ~' + U.fmtDur(travel) + ' travel (' + fmtKm(dist) + ')' : '') + '</div>';
  }

  function chip(id, label, color) {
    return '<button data-filter="' + id + '" class="' + (filter === id ? 'active' : '') + '">' +
      (color ? '<i style="background:' + color + '"></i>' : '') + U.esc(label) + '</button>';
  }

  function bindPane() {
    var pane = document.getElementById('pane-plan');
    pane.addEventListener('click', function (e) {
      var btn = e.target.closest('button'); if (!btn) return;
      if (btn.dataset.filter) { setFilter(btn.dataset.filter, true); return; }
      var dayEl = btn.closest('.day'), dayId = dayEl && dayEl.dataset.day;
      var li = btn.closest('li'), idx = li && +li.dataset.idx;
      switch (btn.dataset.act) {
        case 'add-day': var d = Store.addDay(); setFilter(d.id, false); break;
        case 'del-day':
          if (btn.dataset.armed) Store.removeDay(dayId);
          else { btn.dataset.armed = '1'; btn.textContent = 'Delete day?'; btn.classList.add('armed'); }
          break;
        case 'add-stop':
          Store.addStop(dayId, dayEl.querySelector('[data-f=place]').value, dayEl.querySelector('[data-f=newtime]').value, dayEl.querySelector('[data-f=newend]').value);
          break;
        case 'del-stop': Store.removeStop(dayId, idx); break;
        case 'go':
          var s = Store.day(dayId).stops[idx], p = s && Store.place(s.placeId);
          if (p) TripDetail.open(p.id);
          break;
        case 'save': Store.downloadPlan(); break;
        case 'metro-tab': var mt = document.querySelector('.tabs button[data-tab="transport"]'); if (mt) mt.click(); break;
      }
    });
    pane.addEventListener('change', function (e) {
      var f = e.target.dataset.f, dayEl = e.target.closest('.day'); if (!dayEl) return;
      var dayId = dayEl.dataset.day, li = e.target.closest('li');
      if (f === 'date' || f === 'title') { var patch = {}; patch[f] = e.target.value; Store.updateDay(dayId, patch); }
      if ((f === 'time' || f === 'end' || f === 'note') && li) { var sp = {}; sp[f] = e.target.value; Store.updateStop(dayId, +li.dataset.idx, sp); }
    });
  }

  function setFilter(f, fit) {
    filter = f; Store.setUi({ planFilter: f });
    render(); drawMap();
    if (fit) fitToFilter();
  }

  // ---------- Drag and drop (mouse, pen and touch via pointer events) ----------
  // Stops: drag within a day or into another day. Days: drag by the handle in the day header.
  // While dragging, the real element moves through the list as a placeholder and a ghost follows the pointer.
  function bindDrag() {
    var pane = document.getElementById('pane-plan');
    var drag = null;

    pane.addEventListener('pointerdown', function (e) {
      var g = e.target.closest('.grip'); if (!g || (e.pointerType === 'mouse' && e.button !== 0)) return;
      e.preventDefault();
      // finish any edit in progress first (it re-renders the tab)
      var a = document.activeElement;
      if (a && a !== g && pane.contains(a) && a.blur) { a.blur(); if (!g.isConnected) return; }
      var kind = g.dataset.drag;
      var el = kind === 'day' ? g.closest('.day') : g.closest('li');
      var dayEl = g.closest('.day');
      drag = {
        kind: kind, el: el, id: e.pointerId, startY: e.clientY, startX: e.clientX, started: false,
        fromDay: dayEl.dataset.day, fromIdx: kind === 'day' ? dayIndex(el) : +el.dataset.idx,
        scroller: scrollParent(pane), lastY: e.clientY, raf: 0
      };
      document.addEventListener('pointermove', onMove, { passive: false });
      document.addEventListener('pointerup', onUp);
      document.addEventListener('pointercancel', onCancel);
    });

    function start() {
      drag.started = true;
      if (drag.kind === 'day') pane.classList.add('dragging-days');   // collapse days to their headers
      var r = drag.el.getBoundingClientRect();
      var ghost = drag.el.cloneNode(true);
      ghost.classList.add('drag-ghost');
      ghost.style.width = r.width + 'px';
      ghost.style.left = r.left + 'px';
      drag.offY = drag.startY - r.top;
      if (drag.kind === 'day') drag.offY = Math.min(drag.offY, 20);
      document.body.appendChild(ghost);
      drag.ghost = ghost;
      drag.el.classList.add('drag-placeholder');
      if (drag.kind === 'day' && drag.scroller) {   // days just collapsed: keep the grabbed one under the pointer
        drag.scroller.scrollTop += drag.el.getBoundingClientRect().top - (drag.startY - drag.offY);
      }
      document.body.classList.add('plan-dragging');
      tick();
    }

    function onMove(e) {
      if (!drag || e.pointerId !== drag.id) return;
      e.preventDefault();
      if (!drag.started) {
        if (Math.abs(e.clientY - drag.startY) + Math.abs(e.clientX - drag.startX) < 4) return;
        start();
      }
      drag.lastY = e.clientY; drag.lastX = e.clientX;
      drag.ghost.style.top = (e.clientY - drag.offY) + 'px';
      place(e.clientX, e.clientY);
    }

    // Move the placeholder to where the pointer is.
    function place(x, y) {
      if (drag.kind === 'day') {
        var days = [].slice.call(pane.querySelectorAll('.day')).filter(function (d) { return d !== drag.el; });
        var before = days.filter(function (d) { var r = d.getBoundingClientRect(); return y < r.top + r.height / 2; })[0];
        var parent = drag.el.parentNode;
        if (before) { if (drag.el.nextElementSibling !== before) parent.insertBefore(drag.el, before); }
        else { var last = days[days.length - 1]; if (last && last.nextElementSibling !== drag.el) parent.insertBefore(drag.el, last.nextElementSibling); }
        renumberDays();
        return;
      }
      // stop: find the day card under the pointer (or the nearest one vertically)
      var dayEls = [].slice.call(pane.querySelectorAll('.day'));
      var target = null, best = Infinity;
      dayEls.forEach(function (d) {
        var r = d.getBoundingClientRect();
        var dist = y < r.top ? r.top - y : y > r.bottom ? y - r.bottom : 0;
        if (dist < best) { best = dist; target = d; }
      });
      if (!target) return;
      var ol = target.querySelector('.stops');
      var items = [].slice.call(ol.children).filter(function (li) { return li !== drag.el && !li.classList.contains('empty'); });
      var before = items.filter(function (li) { var r = li.getBoundingClientRect(); return y < r.top + r.height / 2; })[0];
      if (before) { if (drag.el.nextElementSibling !== before) ol.insertBefore(drag.el, before); }
      else if (ol.lastElementChild !== drag.el) ol.appendChild(drag.el);
      renumberStops();
    }

    function renumberStops() {
      [].slice.call(pane.querySelectorAll('.day')).forEach(function (d) {
        var color = getComputedStyle(d).getPropertyValue('--day');
        var lis = [].slice.call(d.querySelectorAll('.stops > li:not(.empty)'));
        lis.forEach(function (li, j) { var n = li.querySelector('.num'); if (n) { n.textContent = j + 1; n.style.background = color; } });
      });
    }
    function renumberDays() {
      [].slice.call(pane.querySelectorAll('.day')).forEach(function (d, i) { var b = d.querySelector('.day__head b'); if (b) b.textContent = 'Day ' + (i + 1); });
    }

    // Auto-scroll the panel when the pointer is near its top or bottom edge.
    function tick() {
      if (!drag || !drag.started) return;
      var sc = drag.scroller;
      if (sc) {
        var r = sc === document.scrollingElement ? { top: 0, bottom: window.innerHeight } : sc.getBoundingClientRect();
        var edge = 48, dy = 0;
        if (drag.lastY < r.top + edge) dy = -Math.ceil((r.top + edge - drag.lastY) / 4);
        else if (drag.lastY > r.bottom - edge) dy = Math.ceil((drag.lastY - (r.bottom - edge)) / 4);
        if (dy) { sc.scrollTop += dy; place(drag.lastX || 0, drag.lastY); }
      }
      drag.raf = requestAnimationFrame(tick);
    }

    function cleanup() {
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onCancel);
      if (drag && drag.raf) cancelAnimationFrame(drag.raf);
      if (drag && drag.ghost) drag.ghost.remove();
      document.body.classList.remove('plan-dragging');
      pane.classList.remove('dragging-days');
      var d = drag; drag = null; return d;
    }

    function onUp(e) {
      if (!drag || e.pointerId !== drag.id) return;
      var d = cleanup();
      if (!d.started) return;
      if (d.kind === 'day') {
        Store.moveDay(d.fromIdx, dayIndex(d.el));
      } else {
        var toDay = d.el.closest('.day').dataset.day;
        var toIdx = [].slice.call(d.el.parentNode.children).filter(function (li) { return !li.classList.contains('empty'); }).indexOf(d.el);
        Store.moveStop(d.fromDay, d.fromIdx, toDay, toIdx);
      }
      render();   // also restores the DOM if nothing changed
    }
    function onCancel(e) { if (drag && e.pointerId === drag.id) { cleanup(); render(); } }

    // Keyboard: focus a handle and press ↑ / ↓.
    pane.addEventListener('keydown', function (e) {
      var g = e.target.closest('.grip'); if (!g || (e.key !== 'ArrowUp' && e.key !== 'ArrowDown')) return;
      e.preventDefault();
      var up = e.key === 'ArrowUp', days = Store.plan().days;
      var dayEl = g.closest('.day'), di = dayIndex(dayEl);
      if (g.dataset.drag === 'day') {
        var to = di + (up ? -1 : 1); if (to < 0 || to >= days.length) return;
        Store.moveDay(di, to);
        focusGrip(to);
        return;
      }
      var idx = +g.closest('li').dataset.idx, day = days[di], tDay = di, tIdx = idx + (up ? -1 : 1);
      if (tIdx < 0) { if (di === 0) return; tDay = di - 1; tIdx = days[tDay].stops.length; }
      else if (tIdx >= day.stops.length) { if (di === days.length - 1) return; tDay = di + 1; tIdx = 0; }
      Store.moveStop(day.id, idx, days[tDay].id, tIdx);
      var dayNow = pane.querySelectorAll('.day')[tDay];
      var li = dayNow && dayNow.querySelector('li[data-idx="' + tIdx + '"] .grip');
      if (li) li.focus();
    });
    function focusGrip(i) { var d = pane.querySelectorAll('.day')[i]; var g = d && d.querySelector('.day__head .grip'); if (g) g.focus(); }

    function dayIndex(el) { return [].slice.call(pane.querySelectorAll('.day')).indexOf(el); }
    function scrollParent(el) {
      for (var n = el.parentElement; n && n !== document.body; n = n.parentElement) {
        var oy = getComputedStyle(n).overflowY;
        if ((oy === 'auto' || oy === 'scroll') && n.scrollHeight > n.clientHeight) return n;
      }
      return document.scrollingElement;
    }
  }

  // ---------- Map overlay ----------
  function visibleDays() {
    var days = Store.plan().days;
    return days.map(function (d, i) { return { d: d, i: i }; })
      .filter(function (x) { return filter === 'all' || filter === x.d.id; });
  }

  function ensureLayers() {
    if (map.getSource('plan-route')) return true;
    try {
      map.addSource('plan-route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      map.addLayer({ id: 'plan-route-casing', type: 'line', source: 'plan-route', layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': '#fbf8f2', 'line-width': 8, 'line-opacity': 0.95 } });
      // walk = dotted, metro = solid, train = solid with a white centre stripe
      map.addLayer({ id: 'plan-route', type: 'line', source: 'plan-route', filter: ['==', ['get', 'mode'], 'subway'], layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': ['get', 'color'], 'line-width': 4.5 } });
      map.addLayer({ id: 'plan-route-walk', type: 'line', source: 'plan-route', filter: ['==', ['get', 'mode'], 'walk'], layout: { 'line-join': 'round', 'line-cap': 'round' },
        paint: { 'line-color': ['get', 'color'], 'line-width': 4, 'line-dasharray': [0.1, 1.8] } });
      map.addLayer({ id: 'plan-route-train', type: 'line', source: 'plan-route', filter: ['==', ['get', 'mode'], 'train'], layout: { 'line-join': 'round' },
        paint: { 'line-color': ['get', 'color'], 'line-width': 6 } });
      map.addLayer({ id: 'plan-route-train-stripe', type: 'line', source: 'plan-route', filter: ['==', ['get', 'mode'], 'train'], layout: { 'line-join': 'round' },
        paint: { 'line-color': '#fbf8f2', 'line-width': 1.6, 'line-dasharray': [3, 3] } });
      return true;
    } catch (e) { return false; }
  }

  function drawMap() {
    if (!map) return;
    markers.forEach(function (m) { m.remove(); }); markers = [];
    var on = filter !== 'off';
    document.getElementById('map').classList.toggle('plan-active', on && visibleDays().length > 0);
    var features = [];
    if (on) visibleDays().forEach(function (x) {
      var prev = null;
      x.d.stops.forEach(function (s, j) {
        var p = Store.place(s.placeId); if (!p) return;
        if (prev) {
          var lg = leg(prev, p);
          // metro legs follow the stations they ride through; walks stay straight
          if (lg.route && lg.mode !== 'walk') features.push.apply(features, TripMetro.legFeatures(lg.route, dayColor(x.i)));
          else features.push({ type: 'Feature', properties: { color: dayColor(x.i), mode: lg.mode }, geometry: { type: 'LineString', coordinates: [prev.lngLat, p.lngLat] } });
        }
        prev = p;
        var el = document.createElement('div');
        el.className = 'plan-marker'; el.style.background = dayColor(x.i);
        el.textContent = (filter === 'all' ? 'D' + (x.i + 1) + '·' : '') + (j + 1);
        el.setAttribute('role', 'button'); el.tabIndex = 0;
        el.setAttribute('aria-label', 'Day ' + (x.i + 1) + ', stop ' + (j + 1) + ': ' + p.name + (s.time ? ', ' + U.range(s) : ''));
        el.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); el.click(); } });
        var html = '<h3>' + U.esc(p.name) + '</h3><p>Day ' + (x.i + 1) + (x.d.date ? ' · ' + U.fmtDate(x.d.date) : '') +
          (s.time ? ' · ' + U.esc(U.range(s)) : '') + '</p>' + (s.note ? '<p>' + U.esc(s.note) + '</p>' : '');
        markers.push(new maplibregl.Marker({ element: el }).setLngLat(p.lngLat)
          .setPopup(new maplibregl.Popup({ offset: 14 }).setHTML(html)).addTo(map));
      });
    });
    if (ensureLayers()) map.getSource('plan-route').setData({ type: 'FeatureCollection', features: features });
  }

  function fitToFilter() {
    if (filter === 'off') return;
    var pts = [];
    visibleDays().forEach(function (x) { x.d.stops.forEach(function (s) { var p = Store.place(s.placeId); if (p) pts.push(p.lngLat); }); });
    if (!pts.length) return;
    var b = new maplibregl.LngLatBounds(pts[0], pts[0]);
    pts.forEach(function (c) { b.extend(c); });
    map.fitBounds(b, { padding: U.mapPadding(60), maxZoom: 15.5, duration: 1500 });
  }

  // js/metro.js calls this when the route preference changes
  window.TripPlan = { refresh: function () { if (map) { render(); drawMap(); } } };

  TripMap.onMap(function (m) {
    map = m;
    render(); bindPane(); bindDrag();
    map.on('style.load', drawMap);
    drawMap();
    Store.on(function () { render(); drawMap(); });
  });
})();
