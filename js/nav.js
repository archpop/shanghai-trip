/* Floating main menu (2026-12-06): a centred bar over the map with a dropdown per section.
   - Main items come from the panel's tab buttons (.tabs button[data-tab]); a new tab added there shows up here by itself.
   - Clicking a main item opens that section in the panel and shows its dropdown; hovering (mouse) just shows the dropdown.
   - Other features add dropdown entries with:
       TripNav.add('transport', { label: 'Metro stations', hint: 'optional small text', run: function () { ... } })
     and can add a whole menu with TripNav.addMenu({ id, label, icon, tab, after }).
   The in-panel tab strip is hidden by css/nav.css; app.js still owns tab switching (we click its tab buttons). */
(function () {
  var U = window.TripUI;
  function $(id) { return document.getElementById(id); }
  function q(sel, root) { return (root || document).querySelector(sel); }

  var ICON = {
    pins: '<path d="M12 21s-6-5.4-6-10a6 6 0 1 1 12 0c0 4.6-6 10-6 10z"/><circle cx="12" cy="11" r="2.2"/>',
    food: '<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 7.5V13H17"/>',
    plan: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 9.5h16M9 3v4M15 3v4"/>',
    transport: '<rect x="6" y="3.5" width="12" height="13" rx="3"/><path d="M6 10h12M9 20l1.5-3.5M15 20l-1.5-3.5"/><circle cx="9.5" cy="13.3" r=".6"/><circle cx="14.5" cy="13.3" r=".6"/>',
    disney: '<path d="M4 20h16M6 20v-7l3-3 3 3 3-3 3 3v7M12 4v6M10 6h4"/>',
    view: '<path d="M12 4 3 8.5l9 4.5 9-4.5z"/><path d="m3 13 9 4.5 9-4.5"/>',
    trip: '<circle cx="9" cy="8.5" r="3"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="16.5" cy="9.5" r="2.4"/><path d="M15.5 14.2c2.6-.3 4.6 1.3 5 4.3"/>',
    menu: '<path d="M5 8h14M5 12h14M5 16h14"/>'
  };
  var CARET = '<svg class="tn-caret" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 4.5 6 7.5 9 4.5"/></svg>';
  function svg(name) { return '<svg class="tn-ico" viewBox="0 0 24 24" aria-hidden="true">' + (ICON[name] || ICON.menu) + '</svg>'; }

  var menus = [];          // [{id, label, icon, tab, items: fn -> [entry], extra: []}]
  var openId = null, current = null, bar, hoverTimer;

  // ---------- helpers that drive the existing panel ----------
  function tabBtn(id) { return q('.tabs button[data-tab="' + id + '"]'); }
  function showTab(id) {
    var b = tabBtn(id); if (!b) return;
    if (!b.classList.contains('active')) b.click();
    var p = $('panel');
    if (U.isNarrow()) { if (p.classList.contains('sheet-peek')) TripMap.setSheet('half'); }
    else if (p.classList.contains('collapsed')) { p.classList.remove('collapsed'); }
    mark();
  }
  function reveal(el, sheet) {
    if (!el) return;
    if (sheet && U.isNarrow()) TripMap.setSheet(sheet);
    setTimeout(function () { el.scrollIntoView({ block: 'start', behavior: U.reducedMotion() ? 'auto' : 'smooth' }); }, 60);
  }
  function clickIn(tab, sel) { showTab(tab); var el = q('#pane-' + tab + ' ' + sel) || q(sel); if (el) el.click(); return el; }
  function toggleInput(id) { var el = $(id); if (!el) return; el.checked = !el.checked; el.dispatchEvent(new Event('change', { bubbles: true })); }

  // ---------- built-in menus ----------
  var builtIn = {
    pins: { label: 'Pins', icon: 'pins', items: function () {
      return [
        { label: 'Pin list', hint: 'Filter by type, open a place', run: function () { showTab('pins'); } },
        { label: 'Find a pin…', run: function () { showTab('pins'); var i = $('pin-q'); if (i) { if (U.isNarrow()) TripMap.setSheet('full'); setTimeout(function () { i.focus(); }, 80); } } },
        { label: 'Add a pin', hint: 'Then click the map', run: function () { clickIn('pins', '#pin-add'); if (U.isNarrow()) TripMap.setSheet('peek'); } },
        { label: 'Show all pins', run: function () { if (U.isNarrow()) TripMap.setSheet('peek'); TripMap.fitPins(2200); } },
        { sep: true },
        { label: 'Save pins file', hint: 'Download places.js', run: function () { clickIn('pins', '#pin-save'); } }
      ];
    } },
    // Restaurants and their branches (js/food.js)
    food: { label: 'Restaurants', icon: 'food', items: function () {
      if (!window.TripFood) return [{ label: 'Restaurants', run: function () { showTab('food'); } }];
      function go(id) { return function () { showTab('food'); TripFood.choose(id); }; }
      return [{ label: 'All restaurants', radio: true, checked: TripFood.picked() === 'all', run: go('all') }, { head: 'One restaurant' }].concat(TripFood.list().map(function (r) {
        return { label: r.name, hint: TripFood.count(r.branches.length), radio: true, checked: TripFood.picked() === r.id, run: go(r.id) };
      }));
    } },
    plan: { label: 'Plan', icon: 'plan', items: function () {
      var days = window.Store ? Store.plan().days : [];
      var list = [{ label: 'Day plan', hint: days.length ? days.length + (days.length === 1 ? ' day' : ' days') + ', stops and times' : 'Add days and stops', run: function () { showTab('plan'); } }];
      if (days.length) {
        list.push({ head: 'Show on map' });
        list.push({ label: 'All days', checked: (Store.ui().planFilter || 'all') === 'all', radio: true, run: function () { clickIn('plan', '[data-filter="all"]'); } });
        days.forEach(function (d, i) {
          list.push({ label: 'Day ' + (i + 1) + (d.date ? ' · ' + U.fmtDate(d.date) : ''), hint: d.title || (d.stops.length + ' stops'), radio: true,
            checked: Store.ui().planFilter === d.id, run: function () { clickIn('plan', '[data-filter="' + d.id + '"]'); var el = q('#pane-plan .day[data-day="' + d.id + '"]'); reveal(el); } });
        });
        list.push({ label: 'Hide plan on map', radio: true, checked: Store.ui().planFilter === 'off', run: function () { clickIn('plan', '[data-filter="off"]'); } });
      }
      list.push({ sep: true });
      list.push({ label: '+ Add a day', run: function () { clickIn('plan', '[data-act="add-day"]'); var all = document.querySelectorAll('#pane-plan .day'); reveal(all[all.length - 1], 'full'); } });
      list.push({ label: 'Save plan file', hint: 'Download plan.js', run: function () { clickIn('plan', '[data-act="save"]'); } });
      return list;
    } },
    // Slot for the metro / transport plan work. Used as a real tab when the panel has a "transport" tab,
    // otherwise it points into the Plan tab, where each stop shows how to get to the next one.
    transport: { label: 'Transport', icon: 'transport', after: 'plan', tab: function () { return tabBtn('transport') ? 'transport' : 'plan'; }, items: function () {
      if (tabBtn('transport')) return [{ label: 'Transport plan', run: function () { showTab('transport'); } }];
      return [
        { label: 'Travel between stops', hint: 'Walk, metro or train time for each leg', run: function () { showTab('plan'); reveal(q('#pane-plan .route-key') || q('#pane-plan .day')); } }
      ];
    } },
    disney: { label: 'Disney', icon: 'disney', items: function () {
      return [
        { label: 'Park map', hint: 'Fly to Shanghai Disneyland', run: function () { showTab('disney'); } },
        { label: 'Park day planner', hint: 'Your ride order and times', run: function () { showTab('disney'); reveal(q('#pane-disney .dz-day'), 'full'); } },
        { label: 'Rides and shows', hint: 'Filter by land, height, wait', run: function () { showTab('disney'); var h = [].slice.call(document.querySelectorAll('#pane-disney h2')).filter(function (x) { return /attractions/i.test(x.textContent); })[0]; reveal(h, 'full'); } }
      ];
    } },
    // Sign-in, shared trips and plan modes (js/cloud.js)
    trip: { label: 'Trip', icon: 'trip', items: function () {
      return window.TripCloud ? TripCloud.menuItems() : [{ label: 'Plan together', run: function () { showTab('trip'); } }];
    } },
    view: { label: 'View', icon: 'view', items: function () {
      var list = [{ label: 'View settings', run: function () { showTab('view'); } }, { head: 'Map style' }];
      var sel = $('map-style');
      if (sel) [].forEach.call(sel.options, function (o) {
        list.push({ label: o.textContent, radio: true, checked: sel.value === o.value, run: function () { sel.value = o.value; sel.dispatchEvent(new Event('change', { bubbles: true })); } });
      });
      list.push({ head: 'Show' });
      [].forEach.call(document.querySelectorAll('#layer-list label, #pane-view > label.check'), function (lab) {
        var inp = lab.querySelector('input'); if (!inp) return;
        if (!inp.id) inp.id = 'tn-in-' + Math.random().toString(36).slice(2, 8);
        list.push({ label: lab.textContent.trim(), checked: inp.checked, check: true, keepOpen: true, run: function () { toggleInput(inp.id); } });
      });
      var views = document.querySelectorAll('#views button');
      if (views.length) {
        list.push({ head: 'Go to' });
        [].forEach.call(views, function (b) { list.push({ label: b.textContent, run: function () { if (U.isNarrow()) TripMap.setSheet('peek'); b.click(); } }); });
      }
      if ($('geo-recheck')) { list.push({ sep: true }); list.push({ label: 'Re-check pin positions', run: function () { showTab('view'); $('geo-recheck').click(); } }); }
      return list;
    } }
  };

  function collect() {
    menus = [];
    [].forEach.call(document.querySelectorAll('.tabs button[data-tab]'), function (b) {
      var id = b.dataset.tab, d = builtIn[id] || {};
      menus.push({ id: id, label: d.label || b.textContent.trim(), icon: d.icon || id, tab: id, items: d.items || function () { return [{ label: 'Open ' + b.textContent.trim(), run: function () { showTab(id); } }]; }, extra: [] });
    });
    if (!menus.some(function (m) { return m.id === 'transport'; })) {
      var t = builtIn.transport;
      insertMenu({ id: 'transport', label: t.label, icon: t.icon, tab: t.tab, items: t.items, extra: [] }, t.after);
    }
  }
  function insertMenu(m, after) {
    var i = menus.map(function (x) { return x.id; }).indexOf(after);
    if (i < 0) menus.push(m); else menus.splice(i + 1, 0, m);
  }
  function tabOf(m) { return typeof m.tab === 'function' ? m.tab() : m.tab; }
  function find(id) { return menus.filter(function (m) { return m.id === id; })[0]; }

  // ---------- render ----------
  function build() {
    bar.innerHTML = '<ul class="tn-list" role="menubar" aria-label="Main menu">' + menus.map(function (m) {
      return '<li class="tn-item" data-menu="' + m.id + '">' +
        '<button type="button" class="tn-btn" role="menuitem" aria-haspopup="menu" aria-expanded="false" id="tn-' + m.id + '">' +
        svg(m.icon) + '<span class="tn-label">' + U.esc(m.label) + '</span>' + CARET + '</button>' +
        '<div class="tn-drop" role="menu" aria-labelledby="tn-' + m.id + '" hidden></div></li>';
    }).join('') + '</ul>';
    mark();
  }

  function entries(m) { return (m.items() || []).concat(m.extra.length ? [{ sep: true }].concat(m.extra) : []); }

  function fill(m) {
    var drop = q('[data-menu="' + m.id + '"] .tn-drop', bar), list = entries(m);
    drop._entries = list;
    drop.innerHTML = list.map(function (e, i) {
      if (e.sep) return '<div class="tn-sep" role="separator"></div>';
      if (e.head) return '<div class="tn-head" role="presentation">' + U.esc(e.head) + '</div>';
      var role = e.radio ? 'menuitemradio' : e.check ? 'menuitemcheckbox' : 'menuitem';
      var state = (e.radio || e.check) ? ' aria-checked="' + (e.checked ? 'true' : 'false') + '"' : '';
      var mark = e.radio ? '<i class="tn-mark tn-mark--radio" aria-hidden="true"></i>' : e.check ? '<i class="tn-mark tn-mark--check" aria-hidden="true"></i>' : '';
      return '<button type="button" class="tn-entry' + (e.checked ? ' on' : '') + '" role="' + role + '"' + state + ' tabindex="-1" data-i="' + i + '">' + mark +
        '<span class="tn-text"><span>' + U.esc(e.label) + '</span>' + (e.hint ? '<small>' + U.esc(e.hint) + '</small>' : '') + '</span></button>';
    }).join('');
  }

  function mark() {
    if (!bar) return;
    var active = q('.tabs button.active'); current = active ? active.dataset.tab : null;
    [].forEach.call(bar.querySelectorAll('.tn-item'), function (li) {
      var m = find(li.dataset.menu), on = m && m.tab === current && typeof m.tab !== 'function';
      // the transport slot lights up only when it has its own tab
      if (m && typeof m.tab === 'function') on = tabOf(m) === 'transport' && current === 'transport';
      li.classList.toggle('active', !!on);
      var b = li.querySelector('.tn-btn'); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    });
    var sec = $('panel-section'), m = find(current);
    if (sec) sec.textContent = m ? m.label : '';
  }

  // ---------- open / close ----------
  function open(id, focusFirst) {
    if (openId && openId !== id) close();
    var m = find(id); if (!m) return;
    var li = q('[data-menu="' + id + '"]', bar), drop = li.querySelector('.tn-drop');
    fill(m);
    drop.hidden = false; li.classList.add('open');
    li.querySelector('.tn-btn').setAttribute('aria-expanded', 'true');
    openId = id;
    placeDrop(drop);
    if (focusFirst) { var f = drop.querySelector('.tn-entry'); if (f) f.focus(); }
  }
  function close(refocus) {
    if (!openId) return;
    var li = q('[data-menu="' + openId + '"]', bar);
    if (li) {
      li.classList.remove('open'); li.querySelector('.tn-drop').hidden = true;
      li.querySelector('.tn-btn').setAttribute('aria-expanded', 'false');
      if (refocus) li.querySelector('.tn-btn').focus();
    }
    openId = null;
  }
  // keep a desktop dropdown inside the window (it is centred under its button)
  function placeDrop(drop) {
    drop.style.marginLeft = '';
    if (U.isNarrow()) return;
    var r = drop.getBoundingClientRect(), pad = 10;
    if (r.left < pad) drop.style.marginLeft = (pad - r.left) + 'px';
    else if (r.right > window.innerWidth - pad) drop.style.marginLeft = (window.innerWidth - pad - r.right) + 'px';
  }

  function run(drop, i) {
    var e = drop._entries && drop._entries[i]; if (!e || !e.run) return;
    var id = openId;
    if (!e.keepOpen) close(false);
    e.run();
    if (e.keepOpen && id) { fill(find(id)); var b = q('[data-menu="' + id + '"] .tn-entry[data-i="' + i + '"]', bar); if (b) b.focus(); }
    mark();
  }

  // ---------- events ----------
  function bind() {
    var canHover = window.matchMedia && matchMedia('(hover: hover) and (pointer: fine)').matches;
    bar.addEventListener('click', function (e) {
      var entry = e.target.closest('.tn-entry');
      if (entry) { run(entry.closest('.tn-drop'), +entry.dataset.i); return; }
      var btn = e.target.closest('.tn-btn'); if (!btn) return;
      var id = btn.parentNode.dataset.menu, m = find(id), tab = tabOf(m), was = current;
      if (tab) showTab(tab);
      // a click opens the section and its menu; on touch, a second tap on the section you are in closes it
      // (with a mouse the menu closes when the pointer leaves, a click outside, or Esc)
      if (openId === id && tab === was && !canHover) close(); else open(id);
    });
    if (canHover) {
      bar.addEventListener('mouseover', function (e) {
        var li = e.target.closest('.tn-item'); if (!li) return;
        clearTimeout(hoverTimer);
        if (openId !== li.dataset.menu) open(li.dataset.menu);
      });
      bar.addEventListener('mouseleave', function () { clearTimeout(hoverTimer); hoverTimer = setTimeout(function () { var a = document.activeElement; if (!(a && a.classList.contains('tn-entry') && bar.contains(a))) close(); }, 260); });
      bar.addEventListener('mouseenter', function () { clearTimeout(hoverTimer); });
    }
    bar.addEventListener('keydown', function (e) {
      var btns = [].slice.call(bar.querySelectorAll('.tn-btn'));
      var entry = e.target.closest('.tn-entry');
      if (entry) {
        var items = [].slice.call(entry.parentNode.querySelectorAll('.tn-entry')), i = items.indexOf(entry);
        var bi = btns.indexOf(q('[data-menu="' + openId + '"] .tn-btn', bar));
        if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
        else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
        else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
        else if (e.key === 'Escape') { e.preventDefault(); close(true); }
        else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
          e.preventDefault(); var to = btns[(bi + (e.key === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length];
          open(to.parentNode.dataset.menu, true);
        }
        else if (e.key === 'Tab') close(false);
        return;
      }
      var btn = e.target.closest('.tn-btn'); if (!btn) return;
      var k = btns.indexOf(btn);
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); var n = btns[(k + (e.key === 'ArrowRight' ? 1 : -1) + btns.length) % btns.length]; n.focus(); if (openId) open(n.parentNode.dataset.menu); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); open(btn.parentNode.dataset.menu, true); }
      else if (e.key === 'Escape') close(true);
    });
    document.addEventListener('pointerdown', function (e) { if (openId && !bar.contains(e.target)) close(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && openId) close(true); });
    window.addEventListener('resize', function () { if (openId) placeDrop(q('[data-menu="' + openId + '"] .tn-drop', bar)); });
    // stay in step when something else switches the panel tab
    [].forEach.call(document.querySelectorAll('.tabs button'), function (t) { t.addEventListener('click', function () { setTimeout(mark, 0); }); });
  }

  // ---------- map padding: keep fitted pins clear of the bar too ----------
  function patchPadding() {
    var orig = U.mapPadding;
    U.mapPadding = function (extra) {
      var p = orig(extra);
      var r = bar && bar.getBoundingClientRect();
      if (r && r.height) p.top = Math.max(p.top, Math.round(r.bottom) + 16);
      if (!U.isNarrow()) {
        var panel = $('panel'), pr = panel && panel.getBoundingClientRect();
        if (panel && !panel.classList.contains('collapsed') && pr.width) p.left = Math.round(pr.right) + 26;
      }
      return p;
    };
  }

  // ---------- phone / portrait: the pinned-area limit was too tight ----------
  // app.js keeps the camera inside the pins' box. On a tall, narrow screen that box can't show its full width,
  // so every pin ended up off screen. In portrait we give the limit extra room above and below.
  function fitLimitToScreen(m, refit) {
    if (!m.__baseBounds) { var b0 = m.getMaxBounds(); if (!b0) return; m.__baseBounds = b0.toArray(); }
    var a = m.__baseBounds, aspect = window.innerHeight / Math.max(1, window.innerWidth);
    var grow = aspect > 1.05 ? Math.min(0.6, 0.25 * aspect) : 0;
    if (grow === m.__grow) return;
    m.__grow = grow;
    m.setMaxBounds([[a[0][0] - grow * 0.3, a[0][1] - grow], [a[1][0] + grow * 0.3, a[1][1] + grow]]);
    if (refit && !document.getElementById('intro')) TripMap.fitPins(0);
  }

  function init() {
    if (bar) return;
    bar = document.createElement('nav');
    bar.id = 'topnav'; bar.className = 'topnav'; bar.setAttribute('aria-label', 'Main');
    var panel = $('panel');
    panel.parentNode.insertBefore(bar, panel);
    // panel head shows which section is open (the tab strip is hidden)
    var h1 = q('.panel__head h1');
    if (h1 && !$('panel-section')) { var s = document.createElement('span'); s.id = 'panel-section'; s.className = 'panel__section'; h1.parentNode.insertBefore(s, h1.nextSibling); }
    document.body.classList.add('has-topnav');
    collect(); build(); bind(); patchPadding();
    if (window.Store && Store.on) Store.on(function () { if (openId) fill(find(openId)); });
    TripMap.onMap(function (m) {
      fitLimitToScreen(m, true);
      window.addEventListener('resize', function () { fitLimitToScreen(m, false); });
    });
  }

  window.TripNav = {
    // add an entry to a menu: { label, hint, run, checked, radio, check, keepOpen }
    add: function (menuId, entry) {
      if (!bar) init();
      var m = find(menuId); if (!m) return false;
      m.extra.push(entry); if (openId === menuId) fill(m); return true;
    },
    // add a whole menu: { id, label, icon (svg path markup or a built-in name), tab, after, items: fn -> [entry] }
    addMenu: function (def) {
      if (!bar) init();
      if (def.icon && /</.test(def.icon)) { ICON[def.id] = def.icon; def.icon = def.id; }
      var m = find(def.id);
      if (m) { Object.keys(def).forEach(function (k) { if (k !== 'extra') m[k] = def[k]; }); }
      else insertMenu({ id: def.id, label: def.label, icon: def.icon || def.id, tab: def.tab || null, items: def.items || function () { return []; }, extra: [] }, def.after);
      build(); return true;
    },
    open: open, close: close, showTab: showTab, refresh: function () { collect(); build(); },
    refreshOpen: function () { if (bar && openId) fill(find(openId)); }
  };

  // Build the bar before the map is created, so the first "fit to pins" already leaves room for it;
  // app.js marks the open tab during start(), so light up the bar after it.
  var start = TripMap.start;
  TripMap.start = function () { init(); start.apply(this, arguments); mark(); };
})();
