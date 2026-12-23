/* Trip tab (2026-12-06): username + password sign-in, shared trips, invites, and three ways to plan:
     Co-Plan        one plan per trip that every traveller edits (changes show up for the others live)
     My plan        each traveller's own plan on the same trip (others can see it, only you edit it)
     Compare        plans side by side, by date, with "copy this day" between them
   Backend: Supabase (js/cloud-config.js + supabase/setup.sql). Without it, or offline, the app keeps
   working as before with the pins and plan stored on this device (Store's own localStorage).
   While a trip is open, Store.attach() points the Pins and Plan tabs at the trip's data. */
(function () {
  var U = window.TripUI, C = window.TripCloudConfig || {};
  var PREF_KEY = 'shanghaiTrip.cloud.v1';
  var USER_RE = /^[a-z0-9][a-z0-9_.-]{2,23}$/;
  function $(id) { return document.getElementById(id); }
  function esc(s) { return U.esc(s); }
  function clone(x) { return x == null ? x : JSON.parse(JSON.stringify(x)); }
  function prefs() { try { return JSON.parse(localStorage.getItem(PREF_KEY)) || {}; } catch (e) { return {}; } }
  function setPrefs(p) { try { localStorage.setItem(PREF_KEY, JSON.stringify(Object.assign(prefs(), p))); } catch (e) {} }

  var sb = null;            // Supabase client
  var S = {
    state: 'off',           // off (not set up) | loading | out (signed out) | in
    user: null, me: null,   // auth user, my profile
    trips: [],
    trip: null,             // open trip row
    members: [],            // [{user_id, role, username, display_name}]
    plans: [],              // plan rows of the open trip
    editing: null,          // 'co' | 'mine' | null (= this device)
    section: 'co',          // what the Trip tab shows: co | mine | compare
    authTab: 'in',          // in | up
    msg: null,              // {text, kind: ok|err}
    sync: '',               // saving | saved | error text
    lastRemote: null,       // {who, at}
    cmpIds: null            // plan ids picked for comparison
  };
  var channel = null;
  var pendingJoin = readJoinParam();

  // ---------- small helpers ----------
  function nameOf(uid) {
    var m = S.members.filter(function (x) { return x.user_id === uid; })[0];
    if (!m) return uid === (S.me && S.me.id) ? (S.me.display_name || S.me.username) : 'someone';
    return m.display_name || m.username;
  }
  function sharedPlan() { return S.plans.filter(function (p) { return p.kind === 'shared'; })[0]; }
  function myPlan() { return S.plans.filter(function (p) { return p.kind === 'personal' && S.user && p.owner_id === S.user.id; })[0]; }
  function planLabel(p) { return p.kind === 'shared' ? 'Co-Plan' : (S.user && p.owner_id === S.user.id ? 'My plan' : nameOf(p.owner_id) + '’s plan'); }
  function isOwner() { return S.trip && S.user && S.trip.owner_id === S.user.id; }
  function emailFor(u) { return u + '@' + (C.emailDomain || 'travellers.shanghai-trip.app'); }
  function inviteLink() {
    var base = C.appUrl || (location.protocol.indexOf('http') === 0 ? location.origin + location.pathname : '');
    return S.trip ? base + (base.indexOf('?') < 0 ? '?' : '&') + 'join=' + encodeURIComponent(S.trip.invite_code) : '';
  }
  function readJoinParam() {
    var m = /[?&]join=([A-Za-z0-9_-]{4,40})/.exec(location.search);
    if (m) { try { sessionStorage.setItem('shanghaiTrip.join', m[1]); } catch (e) {} }
    try { return sessionStorage.getItem('shanghaiTrip.join'); } catch (e) { return m && m[1]; }
  }
  function clearJoin() {
    pendingJoin = null;
    try { sessionStorage.removeItem('shanghaiTrip.join'); } catch (e) {}
    if (/[?&]join=/.test(location.search) && history.replaceState) history.replaceState(null, '', location.pathname + location.hash);
  }
  function say(text, kind) { S.msg = text ? { text: text, kind: kind || 'ok' } : null; render(); }
  function errText(e) {
    var m = (e && (e.message || e.error_description || e.msg)) || String(e || 'Something went wrong');
    if (/Invalid login credentials/i.test(m)) return 'Wrong username or password.';
    if (/already registered|already exists/i.test(m)) return 'That username is taken. Pick another one, or sign in.';
    if (/Email not confirmed/i.test(m)) return 'This account is waiting for an e-mail confirmation. In Supabase, turn off “Confirm email” (see SETUP-ONLINE.md, step 4).';
    if (/email.*invalid|invalid.*email/i.test(m)) return 'Supabase rejected the login name. Ask the trip owner to check emailDomain in js/cloud-config.js.';
    if (/Failed to fetch|NetworkError|Load failed/i.test(m)) return 'Can’t reach the server. Check your connection; your plan on this device still works.';
    if (/Password should be/i.test(m)) return m;
    return m;
  }

  // ---------- start ----------
  function boot() {
    if (!C.url || !C.key || !window.supabase || !window.supabase.createClient) { S.state = 'off'; render(); banner(); return; }
    try {
      sb = window.supabase.createClient(C.url, C.key, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'shanghaiTrip.auth' } });
    } catch (e) { S.state = 'off'; render(); return; }
    S.state = 'loading'; render(); banner();
    sb.auth.getSession().then(function (r) {
      var sess = r.data && r.data.session;
      if (sess) { if (!(S.user && S.user.id === sess.user.id)) signedIn(sess.user); }   // the auth event may have got there first
      else if (!S.user) { S.state = 'out'; render(); banner(); }
    }, function () { S.state = 'out'; render(); banner(); });
    sb.auth.onAuthStateChange(function (event, sess) {
      if (event === 'SIGNED_OUT') signedOut();
      else if (event === 'SIGNED_IN' && sess && (!S.user || S.user.id !== sess.user.id)) signedIn(sess.user);
    });
  }

  function signedIn(user) {
    S.user = user; S.state = 'in'; render();
    return sb.from('profiles').select('id, username, display_name').eq('id', user.id).maybeSingle().then(function (r) {
      S.me = r.data || { id: user.id, username: (user.user_metadata || {}).username || '?' };
      return loadTrips();
    }).then(function () {
      if (pendingJoin) return joinTrip(pendingJoin);
      var p = prefs(), t = p.tripId && S.trips.filter(function (x) { return x.id === p.tripId; })[0];
      if (t) return openTrip(t.id, p.edit || 'co');
    }).catch(function (e) { say(errText(e), 'err'); });
  }

  function signedOut() {
    closeTrip(true);
    S.user = null; S.me = null; S.trips = []; S.state = sb ? 'out' : 'off';
    render(); banner();
  }

  // ---------- account ----------
  function signUp(form) {
    var u = form.username.value.trim().toLowerCase(), pw = form.password.value, dn = form.display.value.trim();
    if (!USER_RE.test(u)) return say('Username: 3 to 24 characters, lowercase letters, numbers, dot, dash or underscore, starting with a letter or number.', 'err');
    if (pw.length < 8) return say('Use a password of at least 8 characters.', 'err');
    if (pw !== form.password2.value) return say('The two passwords are different.', 'err');
    busy(form, true);
    sb.auth.signUp({ email: emailFor(u), password: pw, options: { data: { username: u, display_name: dn } } }).then(function (r) {
      busy(form, false);
      if (r.error) return say(errText(r.error), 'err');
      if (!r.data.session) return say('Account made, but Supabase wants an e-mail confirmation first. Turn off “Confirm email” in Supabase (SETUP-ONLINE.md, step 4), then sign in.', 'err');
      say('Welcome, ' + (dn || u) + '! Make a trip, or join one with an invite code.');
    }, function (e) { busy(form, false); say(errText(e), 'err'); });
  }
  function signIn(form) {
    var u = form.username.value.trim().toLowerCase(), pw = form.password.value;
    if (!u || !pw) return say('Type your username and password.', 'err');
    busy(form, true);
    sb.auth.signInWithPassword({ email: emailFor(u), password: pw }).then(function (r) {
      busy(form, false);
      if (r.error) return say(errText(r.error), 'err');
      S.msg = null;
    }, function (e) { busy(form, false); say(errText(e), 'err'); });
  }
  function signOut() { if (sb) sb.auth.signOut().then(function () { signedOut(); }); }
  function changePassword(form) {
    var pw = form.newpw.value;
    if (pw.length < 8) return say('Use a password of at least 8 characters.', 'err');
    busy(form, true);
    sb.auth.updateUser({ password: pw }).then(function (r) { busy(form, false); say(r.error ? errText(r.error) : 'Password changed.', r.error ? 'err' : 'ok'); });
  }
  function busy(form, on) { [].forEach.call(form.querySelectorAll('button, input'), function (el) { el.disabled = on; }); }

  // ---------- trips ----------
  function loadTrips() {
    return sb.from('trips').select('id, name, owner_id, invite_code, created_at').order('created_at').then(function (r) {
      if (r.error) throw r.error;
      S.trips = r.data || [];
      render();
    });
  }
  function createTrip(form) {
    var name = form.tripname.value.trim(), seed = form.seed.checked;
    if (!name) return say('Give the trip a name.', 'err');
    busy(form, true);
    var row = { name: name, places: seed ? clone(Store.places()) : null };
    sb.from('trips').insert(row).select('id').single().then(function (r) {
      if (r.error) throw r.error;
      var id = r.data.id;
      if (!seed) return id;
      // the Co-Plan starts as the plan you see now
      return sb.from('plans').update({ data: clone(Store.plan()) }).eq('trip_id', id).eq('kind', 'shared').then(function (u) { if (u.error) throw u.error; return id; });
    }).then(function (id) {
      busy(form, false);
      return loadTrips().then(function () { return openTrip(id, 'co'); }).then(function () { say('Trip “' + name + '” is ready. Invite your co-travellers below.'); });
    }).catch(function (e) { busy(form, false); say(errText(e), 'err'); });
  }
  function joinTrip(code) {
    code = String(code || '').trim();
    var m = /join=([A-Za-z0-9_-]+)/.exec(code); if (m) code = m[1];   // a pasted invite link works too
    if (!code) return say('Paste the invite code or link.', 'err');
    return sb.rpc('join_trip', { code: code }).then(function (r) {
      clearJoin();
      if (r.error) throw r.error;
      return loadTrips().then(function () { return openTrip(r.data, 'co'); }).then(function () { say('You joined “' + (S.trip ? S.trip.name : 'the trip') + '”.'); showTripTab(); });
    }).catch(function (e) { clearJoin(); say(errText(e), 'err'); });
  }

  var openSeq = 0;
  function openTrip(id, edit) {
    closeTrip(false);
    S.cmpIds = null;
    var seq = ++openSeq;   // if another trip is opened meanwhile, this one stops
    return Promise.all([
      sb.from('trips').select('*').eq('id', id).single(),
      sb.from('trip_members').select('user_id, role, joined_at').eq('trip_id', id).order('joined_at'),
      sb.from('plans').select('*').eq('trip_id', id)
    ]).then(function (rs) {
      rs.forEach(function (r) { if (r.error) throw r.error; });
      if (seq !== openSeq) return 'stale';
      S.trip = rs[0].data; S.plans = rs[2].data || [];
      return loadMembers(rs[1].data || []);
    }).then(function (r) {
      if (r === 'stale' || seq !== openSeq) return;
      setPrefs({ tripId: id });
      subscribe(id);
      if (edit === 'mine' && myPlan()) usePlan('mine'); else usePlan('co');
      S.section = S.editing;
      render();
    }).catch(function (e) { if (seq !== openSeq) return; closeTrip(true); say(errText(e), 'err'); });
  }
  function loadMembers(rows) {
    var ids = rows.map(function (m) { return m.user_id; });
    return sb.from('profiles').select('id, username, display_name').in('id', ids).then(function (r) {
      var by = {}; (r.data || []).forEach(function (p) { by[p.id] = p; });
      S.members = rows.map(function (m) { var p = by[m.user_id] || {}; return { user_id: m.user_id, role: m.role, username: p.username || '?', display_name: p.display_name }; });
    });
  }
  function reloadMembers() {
    if (!S.trip) return;
    var id = S.trip.id;
    sb.from('trip_members').select('user_id, role, joined_at').eq('trip_id', id).order('joined_at').then(function (r) {
      if (!S.trip || S.trip.id !== id) return;
      if (!r.data || !r.data.some(function (m) { return m.user_id === S.user.id; })) {   // I was removed
        closeTrip(true); loadTrips(); say('You are no longer on that trip.', 'err'); return;
      }
      loadMembers(r.data).then(render);
    });
  }
  function closeTrip(detach) {
    flushSaves();
    if (channel && sb) { sb.removeChannel(channel); channel = null; }
    S.trip = null; S.plans = []; S.members = []; S.editing = null; S.lastRemote = null; S.sync = '';
    if (detach) { Store.detach(); setPrefs({ tripId: null }); }
    closeCompare();
  }
  function deviceOnly() { closeTrip(true); render(); banner(); }

  // ---------- live updates ----------
  function subscribe(id) {
    channel = sb.channel('trip-' + id + '-' + Math.random().toString(36).slice(2, 8))
      .on('postgres_changes', { event: '*', schema: 'public', table: 'plans', filter: 'trip_id=eq.' + id }, onPlanChange)
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'trips', filter: 'id=eq.' + id }, onTripChange)
      .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'trips', filter: 'id=eq.' + id }, function () { closeTrip(true); loadTrips(); say('The trip was deleted by its owner.', 'err'); })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'trip_members', filter: 'trip_id=eq.' + id }, reloadMembers)
      .subscribe(function (status) { if (status === 'SUBSCRIBED') catchUp(id); });
  }
  // Live updates only start once the channel is joined (and again after a dropped connection):
  // fetch the trip once more then, so changes made in between are not missed.
  function catchUp(id) {
    Promise.all([sb.from('trips').select('*').eq('id', id).single(), sb.from('plans').select('*').eq('trip_id', id)]).then(function (rs) {
      if (!S.trip || S.trip.id !== id) return;
      if (rs[0].data) onTripChange({ new: rs[0].data });
      (rs[1].data || []).forEach(function (row) {
        var old = S.plans.filter(function (p) { return p.id === row.id; })[0];
        if (!old || old.updated_at !== row.updated_at) onPlanChange({ eventType: 'UPDATE', new: row });
      });
    });
  }
  function onPlanChange(ev) {
    if (!S.trip) return;
    if (ev.eventType === 'DELETE') {
      var gone = ev.old && ev.old.id;
      S.plans = S.plans.filter(function (p) { return p.id !== gone; });
      render(); renderCompare(); return;
    }
    var row = ev.new; if (!row || row.trip_id !== S.trip.id) return;
    var i = S.plans.map(function (p) { return p.id; }).indexOf(row.id);
    var mine = saver.plan && saver.plan.rowId === row.id;
    if (mine && (saver.plan.timer || JSON.stringify(row.data) === saver.plan.sent)) {   // my own echo, or I am mid-edit (last write wins)
      if (i >= 0) S.plans[i].updated_at = row.updated_at;
      return;
    }
    if (i >= 0) S.plans[i] = row; else S.plans.push(row);
    if (mine) {
      S.lastRemote = { who: row.updated_by, at: Date.now() };
      applyWhenIdle(function () { Store.setRemote('plan', row.data); });
    }
    render(); renderCompare(); banner();
  }
  function onTripChange(ev) {
    var row = ev.new; if (!row || !S.trip) return;
    var placesChanged = JSON.stringify(row.places) !== JSON.stringify(S.trip.places);
    Object.assign(S.trip, row);
    if (placesChanged && !(saver.places && (saver.places.timer || JSON.stringify(row.places) === saver.places.sent))) {
      S.lastRemote = { who: row.updated_by, at: Date.now() };
      applyWhenIdle(function () { Store.setRemote('places', row.places); });
    }
    render(); banner();
  }
  // Don't redraw the Plan / Pins tabs under someone who is typing: wait until they leave the field.
  function applyWhenIdle(fn) {
    var a = document.activeElement;
    if (a && /INPUT|SELECT|TEXTAREA/.test(a.tagName) && a.closest('#panel') && !a.closest('#pane-trip')) {
      a.addEventListener('blur', function once() { a.removeEventListener('blur', once); setTimeout(fn, 0); });
    } else fn();
  }

  // ---------- saving (debounced, last write wins) ----------
  var saver = { plan: null, places: null };
  function queue(kind, value) {
    var s = saver[kind]; if (!s) return;
    s.value = clone(value);
    clearTimeout(s.timer);
    S.sync = 'saving'; banner();
    s.timer = setTimeout(function () { send(kind); }, 700);
  }
  function send(kind) {
    var s = saver[kind]; if (!s) return;
    s.timer = null;
    var body = kind === 'plan' ? { data: s.value } : { places: s.value };
    s.sent = JSON.stringify(s.value);
    var req = kind === 'plan' ? sb.from('plans').update(body).eq('id', s.rowId) : sb.from('trips').update(body).eq('id', s.rowId);
    req.then(function (r) {
      if (r.error) throw r.error;
      if (kind === 'plan') { var row = S.plans.filter(function (p) { return p.id === s.rowId; })[0]; if (row) row.data = clone(s.value); }
      else if (S.trip) S.trip.places = clone(s.value);
      S.sync = 'saved'; banner(); renderCompare();
    }).catch(function (e) {
      S.sync = 'Not saved: ' + errText(e) + ' Trying again…'; banner();
      if (saver[kind] === s && !s.timer) s.timer = setTimeout(function () { send(kind); }, 5000);
    });
  }
  function flushSaves() {
    ['plan', 'places'].forEach(function (k) { var s = saver[k]; if (s && s.timer) { clearTimeout(s.timer); send(k); } saver[k] = null; });
  }
  window.addEventListener('beforeunload', function () { ['plan', 'places'].forEach(function (k) { var s = saver[k]; if (s && s.timer) { clearTimeout(s.timer); send(k); } }); });

  // Point the Plan (and Pins) tabs at the Co-Plan or at my own plan.
  function usePlan(which) {
    var row = which === 'mine' ? myPlan() : sharedPlan();
    if (!row || !S.trip) return;
    ['plan', 'places'].forEach(function (k) { var s = saver[k]; if (s && s.timer) { clearTimeout(s.timer); send(k); } });
    saver.plan = { rowId: row.id };
    saver.places = { rowId: S.trip.id };
    S.editing = which; S.lastRemote = null; S.sync = '';
    setPrefs({ edit: which });
    Store.attach({
      label: (which === 'mine' ? 'My plan' : 'Co-Plan') + ' · ' + S.trip.name,
      places: S.trip.places, plan: row.data,
      savePlan: function (plan) { queue('plan', plan); },
      savePlaces: function (list) { queue('places', list); }
    });
    banner(); render();
  }
  function startMyPlan(from) {
    var data = from === 'co' ? clone((sharedPlan() || {}).data || { days: [] }) : from === 'device' ? clone(Store.localPlan()) : { days: [] };
    sb.from('plans').insert({ trip_id: S.trip.id, kind: 'personal', owner_id: S.user.id, data: data }).select('*').single().then(function (r) {
      if (r.error) throw r.error;
      S.plans.push(r.data); usePlan('mine'); S.section = 'mine'; render();
      say('Your own plan is ready. The Plan tab now edits it; your co-travellers can see it in Compare.');
    }).catch(function (e) { say(errText(e), 'err'); });
  }
  function deleteMyPlan() {
    var row = myPlan(); if (!row) return;
    if (S.editing === 'mine') usePlan('co');
    sb.from('plans').delete().eq('id', row.id).then(function (r) {
      if (r.error) return say(errText(r.error), 'err');
      S.plans = S.plans.filter(function (p) { return p.id !== row.id; }); S.section = 'mine'; render();
    });
  }

  // ---------- members / invites ----------
  function addByUsername(form) {
    var u = form.who.value.trim().toLowerCase().replace(/^@/, '');
    if (!u) return;
    busy(form, true);
    sb.rpc('add_trip_member', { trip: S.trip.id, uname: u }).then(function (r) {
      busy(form, false);
      if (r.error) return say(/No traveller/i.test(r.error.message) ? 'No account called “' + u + '” yet. Send them the invite link instead: they make an account and land on this trip.' : errText(r.error), 'err');
      form.who.value = ''; reloadMembers(); say('@' + u + ' is now on the trip.');
    });
  }
  function removeMember(uid) {
    sb.from('trip_members').delete().eq('trip_id', S.trip.id).eq('user_id', uid).then(function (r) {
      if (r.error) return say(errText(r.error), 'err');
      if (uid === S.user.id) { closeTrip(true); loadTrips(); say('You left the trip.'); return; }
      reloadMembers();
    });
  }
  function newCode() {
    sb.rpc('new_invite_code', { trip: S.trip.id }).then(function (r) {
      if (r.error) return say(errText(r.error), 'err');
      S.trip.invite_code = r.data; say('New invite code made. The old link no longer works.');
    });
  }
  function deleteTrip() {
    var id = S.trip.id, name = S.trip.name;
    sb.from('trips').delete().eq('id', id).then(function (r) {
      if (r.error) return say(errText(r.error), 'err');
      closeTrip(true); loadTrips(); say('Trip “' + name + '” deleted.');
    });
  }
  function renameTrip(name) {
    name = name.trim(); if (!name || !S.trip || name === S.trip.name) return;
    sb.from('trips').update({ name: name }).eq('id', S.trip.id).then(function (r) {
      if (r.error) return say(errText(r.error), 'err');
      S.trip.name = name; var t = S.trips.filter(function (x) { return x.id === S.trip.id; })[0]; if (t) t.name = name; render(); banner();
    });
  }
  function copyText(text, btn) {
    var done = function () { var t = btn.textContent; btn.textContent = 'Copied'; setTimeout(function () { btn.textContent = t; }, 1400); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
    function fallback() { var i = document.createElement('textarea'); i.value = text; document.body.appendChild(i); i.select(); try { document.execCommand('copy'); done(); } catch (e) {} i.remove(); }
  }

  // ---------- Trip tab ----------
  function seg(name, items, current) {
    return '<div class="seg" role="radiogroup" aria-label="' + name + '">' + items.map(function (it) {
      return '<button type="button" role="radio" aria-checked="' + (it[0] === current) + '" class="' + (it[0] === current ? 'on' : '') + '" data-' + name + '="' + it[0] + '">' + it[1] + '</button>';
    }).join('') + '</div>';
  }
  function msgHtml() { return S.msg ? '<p class="cl-msg cl-msg--' + S.msg.kind + '" role="status">' + esc(S.msg.text) + '</p>' : ''; }

  function render() {
    var pane = $('pane-trip'); if (!pane) return;
    var h = '';
    if (S.state === 'off') {
      h = '<h2>Plan together</h2>' +
        '<p class="cl-lead">Sign in with a username and password, share one trip with your co-travellers, and plan it together or side by side.</p>' +
        '<div class="cl-box"><b>Not switched on yet.</b> Online trips need a free Supabase project. ' +
        'Follow <i>SETUP-ONLINE.md</i> (about 5 minutes), then paste the two public keys into <i>js/cloud-config.js</i>.</div>' +
        '<p class="pin-hint">Until then everything works as before: your pins and plan are kept on this device.</p>';
    } else if (S.state === 'loading') {
      h = '<h2>Plan together</h2><p class="pin-hint">Connecting…</p>';
    } else if (S.state === 'out') {
      var up = S.authTab === 'up';
      h = '<h2>Plan together</h2>' +
        (pendingJoin ? '<div class="cl-box cl-box--acid">You have an invite to a trip. Sign in, or make an account, to join it.</div>' : '<p class="cl-lead">Sign in to share a trip with co-travellers. Without an account, your plan stays on this device.</p>') +
        seg('auth', [['in', 'Sign in'], ['up', 'Create account']], S.authTab) +
        '<form class="cl-form" data-form="' + (up ? 'signup' : 'signin') + '" autocomplete="on">' +
        '<label>Username<input name="username" autocomplete="username" autocapitalize="none" spellcheck="false" required ' + (up ? 'pattern="[a-zA-Z0-9][a-zA-Z0-9_.\\-]{2,23}" title="3–24 letters, numbers, dot, dash or underscore"' : '') + '></label>' +
        (up ? '<label>Your name <span class="pin-hint">(shown to co-travellers, optional)</span><input name="display" autocomplete="nickname" maxlength="40"></label>' : '') +
        '<label>Password<input name="password" type="password" autocomplete="' + (up ? 'new-password' : 'current-password') + '" required ' + (up ? 'minlength="8"' : '') + '></label>' +
        (up ? '<label>Password again<input name="password2" type="password" autocomplete="new-password" required minlength="8"></label>' : '') +
        '<button class="pin-btn pin-btn--primary active pin-btn--wide" type="submit">' + (up ? 'Create account' : 'Sign in') + '</button>' +
        (up ? '<p class="pin-hint">Usernames are lowercase. There is no e-mail recovery, so keep your password somewhere safe.</p>' : '') +
        '</form>' + msgHtml();
    } else {
      var me = S.me || {};
      h = '<div class="cl-me"><span class="cl-avatar" aria-hidden="true">' + esc((me.display_name || me.username || '?').charAt(0).toUpperCase()) + '</span>' +
        '<span class="cl-me__name"><b>' + esc(me.display_name || me.username || '') + '</b><span>@' + esc(me.username || '') + '</span></span>' +
        '<details class="cl-acct"><summary class="pin-btn">Account</summary><form class="cl-form" data-form="password">' +
        '<label>New password<input name="newpw" type="password" autocomplete="new-password" minlength="8" required></label>' +
        '<button class="pin-btn" type="submit">Change password</button></form>' +
        '<button class="pin-btn pin-btn--wide" data-act="signout">Sign out</button></details></div>' + msgHtml();

      h += '<h2 class="mt">Trip</h2><div class="cl-trips" role="radiogroup" aria-label="Trip">' +
        '<button type="button" role="radio" aria-checked="' + !S.trip + '" class="cl-trip' + (!S.trip ? ' on' : '') + '" data-trip=""><b>This device only</b><span>Your own pins and plan, not shared</span></button>' +
        S.trips.map(function (t) {
          var on = S.trip && S.trip.id === t.id;
          return '<button type="button" role="radio" aria-checked="' + !!on + '" class="cl-trip' + (on ? ' on' : '') + '" data-trip="' + t.id + '"><b>' + esc(t.name) + '</b><span>' +
            (t.owner_id === S.user.id ? 'Your trip' : 'Shared with you') + (on ? ' · ' + S.members.length + ' traveller' + (S.members.length === 1 ? '' : 's') : '') + '</span></button>';
        }).join('') + '</div>' +
        '<details class="cl-more"' + (S.trips.length ? '' : ' open') + '><summary>+ New trip or join one</summary>' +
        '<form class="cl-form" data-form="newtrip"><label>New trip name<input name="tripname" maxlength="80" placeholder="Shanghai, spring 2027" required></label>' +
        '<label class="check"><input type="checkbox" name="seed" checked> Start with the pins and plan shown now</label>' +
        '<button class="pin-btn pin-btn--primary" type="submit">Create trip</button></form>' +
        '<form class="cl-form cl-inline" data-form="join"><label>Join with an invite code or link<input name="code" placeholder="e.g. 3f9a1c07b2" autocapitalize="none" spellcheck="false" required></label>' +
        '<button class="pin-btn" type="submit">Join</button></form></details>';

      if (S.trip) h += tripHtml();
    }
    // keep what was typed when the pane redraws (e.g. after a wrong password)
    var kept = {};
    [].forEach.call(pane.querySelectorAll('form input[name]'), function (i) { if (i.type !== 'checkbox' && i.value) kept[i.closest('form').dataset.form + '.' + i.name] = i.value; });
    var focus = document.activeElement && pane.contains(document.activeElement) && document.activeElement.name;
    pane.innerHTML = h;
    [].forEach.call(pane.querySelectorAll('form input[name]'), function (i) { var k = i.closest('form').dataset.form + '.' + i.name; if (kept[k] != null) i.value = kept[k]; });
    if (focus) { var fe = pane.querySelector('[name="' + focus + '"]'); if (fe) fe.focus(); }
    pane.querySelectorAll('[data-act=del-trip], [data-act=del-mine], [data-act=leave]').forEach(function (b) {
      U.twoClick(b, 'Sure? Click again', function () {
        if (b.dataset.act === 'del-trip') deleteTrip(); else if (b.dataset.act === 'del-mine') deleteMyPlan(); else removeMember(S.user.id);
      });
    });
    if (window.TripNav && TripNav.refreshOpen) TripNav.refreshOpen();
  }

  function tripHtml() {
    var mine = myPlan(), co = sharedPlan(), h = '';
    h += '<h2 class="mt">How to plan</h2>' + seg('section', [['co', 'Co-Plan'], ['mine', 'My plan'], ['compare', 'Compare']], S.section);
    if (S.section === 'co') {
      h += '<div class="cl-mode"><p><b>One plan for everyone.</b> Every traveller edits the same days and stops; changes show up for the others within a second.</p>' +
        (S.editing === 'co' ? '<p class="cl-now">The Plan tab is editing the Co-Plan.</p>' : '<button class="pin-btn pin-btn--primary" data-act="use-co">Edit the Co-Plan</button>') +
        ' <button class="pin-btn" data-act="open-plan">Open Plan tab</button>' + planStats(co) + '</div>';
    } else if (S.section === 'mine') {
      h += '<div class="cl-mode"><p><b>Your own plan for this trip.</b> Only you edit it; your co-travellers can see it to compare. Pins are still shared.</p>';
      if (!mine) {
        h += '<p class="pin-hint">You haven’t started one. Start from:</p><div class="pin-row cl-wrap">' +
          '<button class="pin-btn pin-btn--primary" data-act="start-mine" data-from="co">A copy of the Co-Plan</button>' +
          '<button class="pin-btn" data-act="start-mine" data-from="device">My plan on this device</button>' +
          '<button class="pin-btn" data-act="start-mine" data-from="empty">Empty</button></div>';
      } else {
        h += (S.editing === 'mine' ? '<p class="cl-now">The Plan tab is editing your plan.</p>' : '<button class="pin-btn pin-btn--primary" data-act="use-mine">Edit my plan</button>') +
          ' <button class="pin-btn" data-act="open-plan">Open Plan tab</button>' + planStats(mine) +
          '<div class="pin-row"><span class="pin-hint"></span><button class="pin-btn pin-btn--danger" data-act="del-mine">Delete my plan</button></div>';
      }
      h += '</div>';
    } else {
      var picked = cmpPicked();
      h += '<div class="cl-mode"><p><b>Plans side by side, by date.</b> See where plans agree, what only one person wants, and copy a day across.</p>' +
        '<div class="cl-pick">' + S.plans.slice().sort(planOrder).map(function (p) {
          return '<label class="check"><input type="checkbox" data-cmp="' + p.id + '"' + (picked.indexOf(p.id) >= 0 ? ' checked' : '') + '> ' + esc(planLabel(p)) +
            ' <span class="pin-hint">' + plural(countStops(p.data), 'stop') + '</span></label>';
        }).join('') + '</div>' +
        (S.plans.length < 2 ? '<p class="pin-hint">Only the Co-Plan so far. When someone starts their own plan (My plan), it shows up here.</p>' : '') +
        '<button class="pin-btn pin-btn--primary active pin-btn--wide" data-act="compare"' + (picked.length < 1 ? ' disabled' : '') + '>Compare ' + picked.length + ' plan' + (picked.length === 1 ? '' : 's') + '</button></div>';
    }

    h += '<h2 class="mt">Travellers <span class="cl-count">' + S.members.length + '</span></h2><ul class="cl-people">' + S.members.map(function (m) {
      var me = m.user_id === S.user.id, has = S.plans.some(function (p) { return p.owner_id === m.user_id; });
      return '<li><span class="cl-avatar" aria-hidden="true">' + esc((m.display_name || m.username).charAt(0).toUpperCase()) + '</span><span class="cl-me__name"><b>' + esc(m.display_name || m.username) + (me ? ' (you)' : '') + '</b><span>@' + esc(m.username) + (m.role === 'owner' ? ' · owner' : '') + (has ? ' · has own plan' : '') + '</span></span>' +
        (me && m.role !== 'owner' ? '<button class="pin-btn" data-act="leave">Leave</button>' : '') +
        (!me && isOwner() ? '<button class="x" data-act="remove" data-uid="' + m.user_id + '" title="Remove from trip" aria-label="Remove ' + esc(m.username) + ' from the trip">×</button>' : '') + '</li>';
    }).join('') + '</ul>';

    h += '<h2 class="mt">Invite co-travellers</h2>' +
      '<p class="pin-hint">Send the link. They sign in or make an account, and join this trip.</p>' +
      '<div class="cl-inline"><input class="cl-link" readonly value="' + esc(inviteLink()) + '" aria-label="Invite link"><button class="pin-btn pin-btn--primary" data-act="copy-link">Copy link</button></div>' +
      '<p class="pin-hint">Code: <b class="cl-code">' + esc(S.trip.invite_code) + '</b>' + (isOwner() ? ' · <button class="link cl-linkbtn" data-act="new-code">Make a new code</button>' : '') + '</p>' +
      '<form class="cl-form cl-inline" data-form="adduser"><label>Or add someone who has an account<input name="who" placeholder="username" autocapitalize="none" spellcheck="false" required></label><button class="pin-btn" type="submit">Add</button></form>';

    h += '<details class="cl-more mt"><summary>Trip settings</summary>' +
      '<label class="cl-form">Trip name<input data-f="tripname" maxlength="80" value="' + esc(S.trip.name) + '"></label>' +
      (isOwner() ? '<button class="pin-btn pin-btn--danger" data-act="del-trip">Delete trip for everyone</button>' : '') + '</details>';
    return h;
  }
  function planOrder(a, b) { return (a.kind === 'shared' ? 0 : a.owner_id === S.user.id ? 1 : 2) - (b.kind === 'shared' ? 0 : b.owner_id === S.user.id ? 1 : 2); }
  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function countStops(d) { return ((d && d.days) || []).reduce(function (n, x) { return n + (x.stops || []).length; }, 0); }
  function planStats(row) {
    if (!row) return '';
    var d = row.data || { days: [] };
    return '<p class="pin-hint cl-stats">' + plural(d.days.length, 'day') + ' · ' + plural(countStops(d), 'stop') +
      (row.updated_by ? ' · last change by ' + esc(row.updated_by === S.user.id ? 'you' : nameOf(row.updated_by)) + ' ' + ago(row.updated_at) : '') + '</p>';
  }
  function ago(iso) {
    var s = (Date.now() - new Date(iso).getTime()) / 1000;
    if (!(s >= 0) || s < 60) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    return U.fmtDate(String(iso).slice(0, 10));
  }

  function bindPane() {
    var pane = $('pane-trip');
    pane.addEventListener('submit', function (e) {
      var f = e.target; e.preventDefault();
      ({ signin: signIn, signup: signUp, password: changePassword, newtrip: createTrip, adduser: addByUsername,
         join: function (form) { joinTrip(form.code.value); } }[f.dataset.form] || function () {})(f);
    });
    pane.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.auth) { S.authTab = b.dataset.auth; S.msg = null; render(); var i = pane.querySelector('input'); if (i) i.focus(); return; }
      if (b.dataset.section) { S.section = b.dataset.section; S.msg = null; render(); return; }
      if (b.dataset.trip != null) {
        S.msg = null;
        if (!b.dataset.trip) deviceOnly(); else if (!S.trip || S.trip.id !== b.dataset.trip) openTrip(b.dataset.trip, prefs().edit);
        return;
      }
      switch (b.dataset.act) {
        case 'signout': signOut(); break;
        case 'use-co': usePlan('co'); break;
        case 'use-mine': usePlan('mine'); break;
        case 'open-plan': if (window.TripNav) TripNav.showTab('plan'); break;
        case 'start-mine': startMyPlan(b.dataset.from); break;
        case 'compare': openCompare(); break;
        case 'copy-link': copyText(inviteLink(), b); break;
        case 'new-code': newCode(); break;
        case 'remove': removeMember(b.dataset.uid); break;
      }
    });
    pane.addEventListener('change', function (e) {
      var t = e.target;
      if (t.dataset.cmp) {
        var ids = cmpPicked().filter(function (x) { return x !== t.dataset.cmp; });
        if (t.checked) ids.push(t.dataset.cmp);
        S.cmpIds = ids; render();
      }
      if (t.dataset.f === 'tripname') renameTrip(t.value);
    });
  }
  function showTripTab() { if (window.TripNav) TripNav.showTab('trip'); }

  // ---------- banner above the Plan tab ----------
  function banner() {
    var el = $('plan-source'); if (!el) return;
    if (S.state === 'off') { el.hidden = true; return; }
    el.hidden = false;
    if (!S.trip) {
      el.className = 'plan-source';
      el.innerHTML = '<span class="ps-dot" aria-hidden="true"></span><span class="ps-text"><b>This device only</b>' +
        (S.state === 'in' ? 'Pick a trip to plan together' : 'Sign in to plan with co-travellers') + '</span>' +
        '<button class="pin-btn" data-ps="trip">' + (S.state === 'in' ? 'Trips' : 'Sign in') + '</button>';
      return;
    }
    var st = S.sync === 'saving' ? 'Saving…' : S.sync === 'saved' ? 'Saved' : S.sync ? S.sync : 'Up to date';
    if (S.lastRemote && Date.now() - S.lastRemote.at < 15000) st = 'Updated by ' + nameOf(S.lastRemote.who);
    el.className = 'plan-source plan-source--on' + (/^Not saved/.test(S.sync) ? ' plan-source--err' : '');
    el.innerHTML = '<span class="ps-dot" aria-hidden="true"></span><span class="ps-text"><b>' + esc(S.trip.name) + '</b><span aria-live="polite">' + esc(st) + '</span></span>' +
      seg('ps', [['co', 'Co-Plan'], ['mine', 'My plan']], S.editing) +
      '<button class="pin-btn" data-ps="compare" title="Compare plans side by side">Compare</button>';
  }
  function bindBanner() {
    var el = $('plan-source');
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      var v = b.dataset.ps;
      if (v === 'trip') showTripTab();
      else if (v === 'compare') { if (S.plans.length) openCompare(); }
      else if (v === 'co') usePlan('co');
      else if (v === 'mine') { if (myPlan()) usePlan('mine'); else { S.section = 'mine'; render(); showTripTab(); } }
    });
  }
  setInterval(function () { if (S.lastRemote) banner(); }, 15000);

  // ---------- Compare ----------
  function cmpPicked() {
    var ids = S.plans.map(function (p) { return p.id; });
    if (!S.cmpIds) return S.plans.slice().sort(planOrder).slice(0, 4).map(function (p) { return p.id; });
    return S.cmpIds.filter(function (id) { return ids.indexOf(id) >= 0; });
  }
  function openCompare() {
    if (!S.trip) return;
    var el = $('compare');
    if (!el) { el = document.createElement('section'); el.id = 'compare'; el.className = 'compare'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'Compare plans'); document.body.appendChild(el); bindCompare(el); }
    el.hidden = false; document.body.classList.add('compare-open');
    renderCompare();
    var c = el.querySelector('[data-cmpact=close]'); if (c) c.focus();
  }
  function closeCompare() { var el = $('compare'); if (el) el.hidden = true; document.body.classList.remove('compare-open'); }

  function renderCompare() {
    var el = $('compare'); if (!el || el.hidden || !S.trip) return;
    var plans = S.plans.slice().sort(planOrder).filter(function (p) { return cmpPicked().indexOf(p.id) >= 0; });
    // rows = dates across all picked plans (undated days go by their position)
    var keys = [], byKey = {};
    plans.forEach(function (p, pi) {
      ((p.data || {}).days || []).forEach(function (d, di) {
        var k = d.date || ('#' + (di + 1));
        if (!byKey[k]) { byKey[k] = {}; keys.push(k); }
        byKey[k][pi] = d;
      });
    });
    keys.sort(function (a, b) { var A = a.charAt(0) === '#', B = b.charAt(0) === '#'; return A !== B ? (A ? 1 : -1) : (A ? +a.slice(1) - +b.slice(1) : a < b ? -1 : 1); });
    // which places are in every plan, per plan overall
    var setOf = plans.map(function (p) { var s = {}; ((p.data || {}).days || []).forEach(function (d) { (d.stops || []).forEach(function (x) { s[x.placeId] = 1; }); }); return s; });
    var everywhere = {}; if (plans.length > 1) Object.keys(setOf[0] || {}).forEach(function (id) { if (setOf.every(function (s) { return s[id]; })) everywhere[id] = 1; });

    var head = '<div class="cmp-row cmp-head" style="--cols:' + plans.length + '"><div class="cmp-date"></div>' + plans.map(function (p, i) {
      var only = Object.keys(setOf[i]).filter(function (id) { return !setOf.some(function (s, j) { return j !== i && s[id]; }); }).length;
      return '<div class="cmp-col"><b>' + esc(planLabel(p)) + '</b><span>' + plural(((p.data || {}).days || []).length, 'day') + ' · ' + plural(countStops(p.data), 'stop') +
        (plans.length > 1 ? ' · ' + only + ' only here' : '') + '</span></div>';
    }).join('') + '</div>';

    var rows = keys.map(function (k) {
      var dated = k.charAt(0) !== '#';
      return '<div class="cmp-row" style="--cols:' + plans.length + '"><div class="cmp-date">' + (dated ? '<b>' + esc(U.fmtDate(k)) + '</b>' : '<b>Day ' + k.slice(1) + '</b><span>no date</span>') + '</div>' +
        plans.map(function (p, i) {
          var d = byKey[k][i];
          if (!d) return '<div class="cmp-col cmp-empty">—</div>';
          var here = {}; plans.forEach(function (q, j) { var dd = byKey[k][j]; if (dd && j !== i) (dd.stops || []).forEach(function (x) { here[x.placeId] = (here[x.placeId] || 0) + 1; }); });
          var stops = (d.stops || []).map(function (s) {
            var pl = placeById(s.placeId), cls = plans.length > 1 && here[s.placeId] === plans.length - 1 ? 'same' : plans.length > 1 && !here[s.placeId] ? (everywhere[s.placeId] ? 'other-day' : 'only') : '';
            return '<li class="' + cls + '"><span class="cmp-t">' + esc(s.time || '') + '</span>' + esc(pl ? pl.name : 'Removed pin') + '</li>';
          }).join('');
          return '<div class="cmp-col">' + (d.title ? '<i>' + esc(d.title) + '</i>' : '') + '<ol>' + (stops || '<li class="cmp-none">No stops</li>') + '</ol>' + copyBtns(p, d) + '</div>';
        }).join('') + '</div>';
    }).join('');

    el.innerHTML = '<header class="cmp-bar"><div><h2>Compare plans</h2><p class="pin-hint">' + esc(S.trip.name) + ' · by date</p></div>' +
      '<p class="cmp-key"><span class="k same"></span>same day in every plan <span class="k other-day"></span>in every plan, another day <span class="k only"></span>only in this plan</p>' +
      '<button class="icon-btn" data-cmpact="close" aria-label="Close comparison" title="Close (Esc)">×</button></header>' +
      '<div class="cmp-grid">' + head + (rows || '<p class="pin-hint cmp-nothing">These plans have no days yet.</p>') + '</div>';
  }
  function placeById(id) { var list = (S.trip && S.trip.places) || window.TripData.places || [], p = list.filter(function (x) { return x.id === id; })[0]; return p ? Store.upgradePlaces([p])[0] : Store.place(id); }
  function copyBtns(p, d) {
    var out = [], co = sharedPlan(), mine = myPlan();
    if (!(d.stops || []).length) return '';
    if (co && p.id !== co.id) out.push('<button class="pin-btn" data-cmpact="copy" data-to="' + co.id + '" data-from="' + p.id + '" data-day="' + d.id + '" title="Put this day into the Co-Plan (replaces that date there)">→ Co-Plan</button>');
    if (mine && p.id !== mine.id) out.push('<button class="pin-btn" data-cmpact="copy" data-to="' + mine.id + '" data-from="' + p.id + '" data-day="' + d.id + '" title="Put this day into your plan (replaces that date there)">→ My plan</button>');
    return out.length ? '<div class="cmp-copy">' + out.join('') + '</div>' : '';
  }
  function copyDay(fromId, dayId, toId) {
    var from = S.plans.filter(function (p) { return p.id === fromId; })[0], to = S.plans.filter(function (p) { return p.id === toId; })[0];
    if (!from || !to) return;
    var day = clone(((from.data || {}).days || []).filter(function (d) { return d.id === dayId; })[0]); if (!day) return;
    // the live copy if the Plan tab is editing it, so nothing typed there is lost
    var editingTo = saver.plan && saver.plan.rowId === to.id;
    var data = clone(editingTo ? Store.plan() : to.data) || { days: [] };
    var fromIdx = from.data.days.indexOf(from.data.days.filter(function (d) { return d.id === dayId; })[0]);
    var i = -1;
    data.days.forEach(function (d, j) { if (day.date ? d.date === day.date : j === fromIdx) i = j; });
    day.id = 'd' + Math.random().toString(36).slice(2, 8);
    if (i >= 0) data.days[i] = day; else { data.days.push(day); data.days.sort(function (a, b) { return (a.date || '') < (b.date || '') ? -1 : 1; }); }
    if (editingTo) { Store.setRemote('plan', data); queue('plan', data); to.data = clone(data); renderCompare(); return; }
    sb.from('plans').update({ data: data }).eq('id', to.id).then(function (r) {
      if (r.error) return alertCmp(errText(r.error));
      to.data = data; renderCompare(); render();
    });
  }
  function alertCmp(text) { var el = $('compare'); var p = el && el.querySelector('.cmp-bar .pin-hint'); if (p) p.textContent = text; }
  function bindCompare(el) {
    el.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.cmpact === 'close') closeCompare();
      if (b.dataset.cmpact === 'copy') {
        if (!b.dataset.armed) { b.dataset.armed = '1'; b.dataset.label = b.textContent; b.textContent = 'Replace? Click again'; b.classList.add('armed');
          setTimeout(function () { if (b.isConnected && b.dataset.armed) { delete b.dataset.armed; b.textContent = b.dataset.label; b.classList.remove('armed'); } }, 3000); return; }
        copyDay(b.dataset.from, b.dataset.day, b.dataset.to);
      }
    });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !el.hidden) closeCompare(); });
  }

  // ---------- floating menu ----------
  function menuItems() {
    var show = function () { showTripTab(); };
    if (S.state === 'off') return [{ label: 'Plan together', hint: 'Not switched on yet', run: show }];
    if (S.state !== 'in') return [
      { label: 'Sign in', run: function () { S.authTab = 'in'; render(); show(); } },
      { label: 'Create account', run: function () { S.authTab = 'up'; render(); show(); } }
    ];
    var list = [{ label: '@' + (S.me ? S.me.username : ''), hint: 'Account and trips', run: show }, { head: 'Trip' },
      { label: 'This device only', radio: true, checked: !S.trip, run: function () { deviceOnly(); } }];
    S.trips.forEach(function (t) { list.push({ label: t.name, radio: true, checked: !!(S.trip && S.trip.id === t.id), run: function () { openTrip(t.id, prefs().edit); show(); } }); });
    if (S.trip) {
      list.push({ head: 'Plan' });
      list.push({ label: 'Co-Plan', hint: 'Everyone edits one plan', radio: true, checked: S.editing === 'co', run: function () { usePlan('co'); S.section = 'co'; if (window.TripNav) TripNav.showTab('plan'); } });
      list.push({ label: 'My plan', hint: myPlan() ? 'Only you edit it' : 'Start your own', radio: true, checked: S.editing === 'mine', run: function () { if (myPlan()) { usePlan('mine'); S.section = 'mine'; TripNav.showTab('plan'); } else { S.section = 'mine'; render(); show(); } } });
      list.push({ label: 'Compare plans', hint: S.plans.length + ' plan' + (S.plans.length === 1 ? '' : 's'), run: function () { S.section = 'compare'; render(); show(); openCompare(); } });
      list.push({ sep: true });
      list.push({ label: 'Invite co-travellers', run: function () { show(); setTimeout(function () { var i = document.querySelector('#pane-trip .cl-link'); if (i) i.scrollIntoView({ block: 'center' }); }, 80); } });
    } else list.push({ label: '+ New trip', run: function () { show(); var d = document.querySelector('#pane-trip details.cl-more'); if (d) { d.open = true; var i = d.querySelector('input'); if (i) i.focus(); } } });
    list.push({ sep: true }, { label: 'Sign out', run: signOut });
    return list;
  }

  window.TripCloud = { menuItems: menuItems, state: function () { return S; }, openCompare: openCompare };

  // build once the DOM is ready (scripts sit at the end of <body>)
  if (!$('plan-source')) {
    var b = document.createElement('div'); b.id = 'plan-source'; b.className = 'plan-source'; b.hidden = true;
    var pp = $('pane-plan'); pp.parentNode.insertBefore(b, pp);
  }
  bindPane(); bindBanner();
  boot();
})();
