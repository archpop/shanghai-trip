/* Shared trip data store: places + plan.
   Edits are kept in this browser (localStorage); "Save file" downloads data files to make them permanent. */
(function () {
  var KEYS = { placesVersion: 'shanghaiTrip.placesVersion', places: 'shanghaiTrip.places.v1', plan: 'shanghaiTrip.plan.v1', ui: 'shanghaiTrip.ui.v1' };
  function clone(x) { return JSON.parse(JSON.stringify(x)); }
  function load(k) { try { var s = localStorage.getItem(k); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function uid(prefix) { return prefix + Math.random().toString(36).slice(2, 8); }

  var TD = window.TripData = window.TripData || {};
  var origPlaces = clone(TD.places || []);
  var origPlan = clone(TD.plan || { days: [] });
  ensureIds(origPlaces, true);

  var places = load(KEYS.places);
  var plan = load(KEYS.plan) || clone(origPlan);
  if (!plan.days) plan.days = [];
  var fileVersion = TD.placesVersion || '';
  var savedVersion = load(KEYS.placesVersion) || '';
  if (places && savedVersion !== fileVersion) {
    // data/places.js was replaced since this browser saved its pins: use the new list,
    // and keep plan stops whose place is still in it (matched by name).
    // Pins are matched by id first (names can change), then by name.
    var oldById = {}; places.forEach(function (p) { oldById[p.id] = p; });
    var fresh = clone(origPlaces);
    var inFresh = function (o) { return fresh.filter(function (p) { return p.id === o.id; })[0] || matchByName(o.name, fresh); };
    // Pins you added yourself (+ Add pin, or a restaurant branch put in the plan) stay.
    places.forEach(function (o) { if ((/^p[a-z0-9]{6}$/.test(o.id) || /^food-/.test(o.id)) && !inFresh(o)) fresh.push(o); });
    plan.days.forEach(function (d) {
      d.stops = d.stops.map(function (s) {
        var old = oldById[s.placeId], m = old && inFresh(old);
        return m ? Object.assign(s, { placeId: m.id }) : null;
      }).filter(Boolean);
    });
    // Pins you dragged yourself (manual) keep your position, unless the new list has a confirmed (locked) one.
    places.forEach(function (o) {
      var m = o.manual && inFresh(o);
      if (m && m !== o && !m.locked) Object.assign(m, { lngLat: o.lngLat, manual: true });
    });
    places = fresh;
    put(KEYS.places, places); put(KEYS.plan, plan);
  }
  if (!places) places = clone(origPlaces);
  put(KEYS.placesVersion, fileVersion);
  ensureIds(places);
  upgrade(places);

  // Pins saved before positions were confirmed and locked (an online trip keeps its own copy of the pins):
  // take the confirmed name, position and address. Unlocking sets locked: false, so an unlocked pin is left alone.
  function confirmed() {
    var out = {};
    origPlaces.forEach(function (p) { if (p.locked) out[p.id] = p; });
    (TD.restaurants || []).forEach(function (r) { r.branches.forEach(function (b) { if (b.locked) out[b.id] = branchPlace(r, b); }); });
    return out;
  }
  function branchPlace(r, b) {
    return { id: b.id, name: r.name + ' (' + (b.zh || r.zh) + ')', zh: b.zh || r.zh, category: 'food', lngLat: b.lngLat.slice(), checked: b.locked ? 'amap' : 'address', locked: !!b.locked, address: b.address };
  }
  function upgrade(list) {
    var ok = confirmed();
    list.forEach(function (p) {
      var c = ok[p.id]; if (!c || p.locked != null) return;
      Object.assign(p, { name: c.name, zh: c.zh, lngLat: c.lngLat.slice(), address: c.address, checked: c.checked, locked: true });
      delete p.manual;
    });
    return list;
  }

  function norm(s) { return String(s || '').toLowerCase().replace(/\(.*?\)/g, '').replace(/[^a-z0-9]/g, ''); }
  function matchByName(name, list) {
    var n = norm(name); if (!n) return null;
    return list.filter(function (p) { return norm(p.name) === n; })[0] ||
      list.filter(function (p) { var q = norm(p.name); return q.length > 4 && (n.indexOf(q) >= 0 || q.indexOf(n) >= 0); })[0] || null;
  }

  function ensureIds(list, deterministic) {
    list.forEach(function (p, i) { if (!p.id) p.id = deterministic ? 'p' + (i + 1) : uid('p'); });
    // places saved by an older version have no id: match them to the originals by name
    if (!deterministic) list.forEach(function (p) {
      if (p.id.length === 7) {
        var o = origPlaces.filter(function (q) { return q.name === p.name; })[0];
        if (o && !list.some(function (q) { return q.id === o.id; })) p.id = o.id;
      }
    });
  }

  var listeners = [];
  function emit(what) { listeners.forEach(function (fn) { fn(what); }); }
  // Online trips (js/cloud.js) attach a "sink": while attached, places and plan come from the trip
  // and every edit is handed to sink.savePlaces / sink.savePlan instead of this browser's storage.
  var sink = null;
  function savePlaces() { if (sink) sink.savePlaces(places); else put(KEYS.places, places); TD.places = places; emit('places'); }
  function savePlan() { if (sink) sink.savePlan(plan); else put(KEYS.plan, plan); TD.plan = plan; emit('plan'); }
  function loadLocal() {
    places = load(KEYS.places) || clone(origPlaces); ensureIds(places); upgrade(places);
    plan = load(KEYS.plan) || clone(origPlan); if (!plan.days) plan.days = [];
  }
  TD.places = places; TD.plan = plan;

  function byTime(a, b) { return (a.time || '99:99') < (b.time || '99:99') ? -1 : (a.time || '99:99') > (b.time || '99:99') ? 1 : 0; }

  function download(filename, varName, data, comment, versionKey) {
    var body = '/* ' + comment + ' Saved from the map on ' + new Date().toISOString().slice(0, 10) + '. */\n' +
      'window.TripData = window.TripData || {};\n' +
      (versionKey ? 'window.TripData.' + versionKey + ' = ' + JSON.stringify(TD[versionKey + '_saved'] || ('saved-' + Date.now())) + ';\n' : '') +
      'window.TripData.' + varName + ' = ' + JSON.stringify(data, null, 2) + ';\n';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([body], { type: 'text/javascript' }));
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
  }

  window.Store = {
    on: function (fn) { listeners.push(fn); },
    places: function () { return places; },
    place: function (id) { return places.filter(function (p) { return p.id === id; })[0]; },
    addPlace: function (p) { p.id = p.id || uid('p'); places.push(p); savePlaces(); return p; },
    updatePlace: function (id, patch) {
      var p = this.place(id); if (!p) return;
      if (p.locked && patch.locked !== false && patch.lngLat) { patch = Object.assign({}, patch); delete patch.lngLat; delete patch.manual; }   // a locked pin does not move
      Object.assign(p, patch); savePlaces();
    },
    setLocked: function (id, on) { this.updatePlace(id, { locked: !!on }); },
    branchPlace: branchPlace, upgradePlaces: function (list) { return upgrade(clone(list)); },
    removePlace: function (id) {
      places = places.filter(function (p) { return p.id !== id; });
      var touched = false;
      plan.days.forEach(function (d) { var n = d.stops.length; d.stops = d.stops.filter(function (s) { return s.placeId !== id; }); touched = touched || n !== d.stops.length; });
      savePlaces(); if (touched) savePlan();
    },
    resetPlaces: function () { if (!sink) del(KEYS.places); places = clone(origPlaces); savePlaces(); if (!sink) del(KEYS.places); },
    downloadPlaces: function () { download('places.js', 'places', places, 'Trip places. category: sight | attraction | food | shopping | hotel | transport.', 'placesVersion'); },

    plan: function () { return plan; },
    day: function (id) { return plan.days.filter(function (d) { return d.id === id; })[0]; },
    addDay: function () {
      var last = plan.days[plan.days.length - 1];
      var date = last && last.date ? nextDate(last.date) : new Date().toISOString().slice(0, 10);
      var d = { id: uid('d'), date: date, title: '', stops: [] };
      plan.days.push(d); savePlan(); return d;
    },
    updateDay: function (id, patch) { var d = this.day(id); if (d) { Object.assign(d, patch); sortDays(); savePlan(); } },
    removeDay: function (id) { plan.days = plan.days.filter(function (d) { return d.id !== id; }); savePlan(); },
    addStop: function (dayId, placeId, time, end, note) {
      var d = this.day(dayId); if (!d) return;
      var U = window.TripUI;
      if (!time) {   // no start: begin when the previous stop ends
        var last = d.stops[d.stops.length - 1];
        if (last && (last.end || last.time)) time = last.end || U.fromMin(U.toMin(last.time) + 60);
      }
      if (time && !end) end = U.fromMin(U.toMin(time) + 60);   // default 1 hour
      d.stops.push({ placeId: placeId, time: time || '', end: end || '', note: note || '' }); d.stops.sort(byTime); savePlan();
    },
    updateStop: function (dayId, idx, patch) { var d = this.day(dayId); if (d && d.stops[idx]) { Object.assign(d.stops[idx], patch); d.stops.sort(byTime); savePlan(); } },
    removeStop: function (dayId, idx) { var d = this.day(dayId); if (d) { d.stops.splice(idx, 1); savePlan(); } },
    // Drag-and-drop: move a stop to another position (same or another day).
    // The day's start times stay as "slots" in order, each stop keeps its duration,
    // and a stop never starts before the previous one ends.
    moveStop: function (fromDayId, fromIdx, toDayId, toIdx) {
      var a = this.day(fromDayId), b = this.day(toDayId); if (!a || !b || !a.stops[fromIdx]) return;
      if (a === b && fromIdx === toIdx) return;
      var U = window.TripUI;
      var s = a.stops.splice(fromIdx, 1)[0];
      toIdx = Math.max(0, Math.min(toIdx, b.stops.length));
      // the target day's start times are the slots; a stop coming from another day gets a new slot
      var slots = b.stops.map(function (x) { return U.toMin(x.time); }).filter(function (x) { return x != null; }).sort(function (x, y) { return x - y; });
      if (a !== b) slots.splice(Math.min(toIdx, slots.length), 0, null);
      else slots = slots.concat(U.toMin(s.time) != null ? [U.toMin(s.time)] : []).sort(function (x, y) { return x - y; });
      b.stops.splice(toIdx, 0, s);
      reflow(b, slots); savePlan();
    },
    // Drag-and-drop: move a day. Its stops move to the date of the slot it lands on
    // (the dates stay in calendar order, the contents swap places).
    moveDay: function (fromIdx, toIdx) {
      var days = plan.days; if (!days[fromIdx] || fromIdx === toIdx) return;
      var dates = days.map(function (d) { return d.date || ''; }).sort();
      var d = days.splice(fromIdx, 1)[0];
      days.splice(Math.max(0, Math.min(toIdx, days.length)), 0, d);
      days.forEach(function (x, i) { x.date = dates[i]; });
      savePlan();
    },
    resetPlan: function () { if (!sink) del(KEYS.plan); plan = clone(origPlan); savePlan(); if (!sink) del(KEYS.plan); },
    downloadPlan: function () { download('plan.js', 'plan', plan, 'Travel plan.'); },

    // ---------- online trips (js/cloud.js) ----------
    // attach({ label, places (null = built-in list), plan, savePlaces(list), savePlan(plan) })
    attach: function (src) {
      sink = src;
      places = src.places ? clone(src.places) : clone(origPlaces); ensureIds(places); upgrade(places);
      plan = src.plan ? clone(src.plan) : { days: [] }; if (!plan.days) plan.days = [];
      TD.places = places; TD.plan = plan; emit('places'); emit('plan'); emit('source');
    },
    // back to this device's own pins and plan
    detach: function () {
      if (!sink) return;
      sink = null; loadLocal(); TD.places = places; TD.plan = plan; emit('places'); emit('plan'); emit('source');
    },
    // a co-traveller changed the trip: show it without sending it back
    setRemote: function (what, data) {
      if (!sink) return;
      if (what === 'plan') { plan = clone(data || { days: [] }); if (!plan.days) plan.days = []; TD.plan = plan; emit('plan'); }
      if (what === 'places') { places = data ? clone(data) : clone(origPlaces); ensureIds(places); upgrade(places); TD.places = places; emit('places'); }
    },
    source: function () { return sink ? sink.label || 'online' : null; },
    localPlan: function () { return load(KEYS.plan) || clone(origPlan); },
    localPlaces: function () { return load(KEYS.places) || clone(origPlaces); },

    ui: function () { return load(KEYS.ui) || {}; },
    setUi: function (patch) { put(KEYS.ui, Object.assign(this.ui(), patch)); }
  };

  // Give the stops of a day times that follow their order: stop i takes slot i (a start time),
  // keeps its own duration, and never starts before the previous stop ends.
  function reflow(d, slots) {
    var U = window.TripUI, prevEnd = null;
    d.stops.forEach(function (s, i) {
      var st = U.toMin(s.time), en = U.toMin(s.end);
      var slot = i < slots.length ? slots[i] : undefined;
      if (st == null && slot == null && prevEnd == null) return;   // untimed: leave as is
      var dur = st != null && en != null && en > st ? en - st : 60;
      var start = slot;
      if (start == null) {
        if (prevEnd != null) start = prevEnd;
        else {   // first stop of the day with no slot: end before the next one starts
          var next = slots.slice(i + 1).filter(function (x) { return x != null; })[0];
          start = next != null ? (st != null ? Math.min(st, next - dur) : next - dur) : st;
          if (start == null) return;
          start = Math.max(0, start);
        }
      }
      if (prevEnd != null && start < prevEnd) start = prevEnd;
      s.time = U.fromMin(start);
      s.end = st != null && en == null ? '' : U.fromMin(start + dur);
      prevEnd = start + dur;
    });
  }
  function sortDays() { plan.days.sort(function (a, b) { return (a.date || '') < (b.date || '') ? -1 : 1; }); }
  function nextDate(s) { var d = new Date(s + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); }
})();
