# Shanghai Trip Map

Minimal map of Shanghai showing the trip's pinned places, with optional 3D buildings.

Colours: clay red (#b4472e, buttons and brand), bone white (#f3eee3 / #fbf8f2, surfaces and map ground) and acid green (#b6f500, the open tab and "on" states, always with dark ink text). They are CSS variables at the top of `css/style.css`; the map styles use the same tones in `PALETTE` / `CLAY`.

## Open it
Double-click `index.html` (Chrome or Edge). No install or server needed; an internet connection is needed for map tiles.

## Controls
- **Main menu:** the floating bar at the top (Pins, Restaurants, Plan, Transport, Disney, View, Trip). Click a section to open it in the panel and see its menu; hover with a mouse to peek. Keyboard: Tab to the bar, ← → between sections, ↓ into the menu, Esc closes. On a phone the bar spans the top and menus open full width.
- Right-drag (or Ctrl + drag) to tilt and rotate. Scroll to zoom.
- **Opening screen** then a slow camera fly-in to the tilted 3D city (turn off under View).
- **Place card:** click any pin to fly in and open its card (type, address, add to plan, links, remove). Use Prev/Next or the ← → keys to tour through places; Esc closes.
- **Pins tab:** + Add pin (then click the map), remove a pin (× in the list or Remove in its popup), drag a pin to move it. Names show the official Chinese name in ( ).
- **Locked pins:** a pin whose position is confirmed on Amap has a lock icon and can't be dragged. Open its card and choose Unlock to move it, and Lock position when it is right.
- **Restaurants tab:** the restaurants from the "Eating" sheet of the trip list, with dish, hours and branches. Choose one restaurant (in the panel or the menu) to see only its branches, in the list and on the map. Click a branch for its details, Amap links and "Add to plan", which makes it a normal trip pin. Trip pins and plan routes are hidden while this tab is open.
- **Plan tab:** add days, then add stops with times from your pins (or from a pin's popup). "Show on map" shows the plan for one day or all days, with numbered stops and a route line. Drag the dotted handle on a stop to reorder it or move it to another day (times shift to follow the new order, each stop keeps its length); drag the handle on a day to reorder days (the stops move to that date). Works with mouse and touch; or focus a handle and press ↑/↓.
- **Transport tab:** how to get between the stops of each day by walking and metro, updated whenever you add, move or reorder stops. Click a leg for step-by-step directions (station to walk to, line and direction, stops, where to change, where to get off, Chinese station names) and to see it on the map. Choose Fastest, Fewer changes or Less walking. Below that: show or hide metro lines and stations, highlight one line, or find a station by English or Chinese name. **Exit numbers:** zoom in to see each station's numbered entrances; click a station for its list of exits and the nearest exit for your pins. Directions say which exit to enter and leave by. The Plan tab's travel line under each stop uses the same routes.
- **Disney tab:** Shanghai Disneyland park map with numbered pins for 35 rides, shows and walk-throughs (land, ride type, minimum height, thrill level, typical wait, Premier Access). Filter by land, your shortest rider's height, rides or shows. Build a park day with + (or from a pin): times are worked out from walking and typical waits; tick DPA, type your own wait, or set a show time; drag or use the arrows to reorder; "Shortest walk" reorders for the least walking; "Add to trip plan" puts the Disneyland visit into a Plan day. City pins are hidden while this tab is open.
- **Trip tab (plan together):** sign in with a username and password, make a trip, and invite co-travellers with a link, a code, or their username. Three ways to plan: **Co-Plan** (one plan everyone edits, changes show up for the others live), **My plan** (your own plan on the same trip; others can see it but only you edit it) and **Compare** (plans side by side by date, showing stops that match, stops only one plan has, and "→ Co-Plan" / "→ My plan" to copy a day across). Pins are shared by the whole trip. A bar above the Plan tab shows which plan you are editing. Needs a free Supabase project: see SETUP-ONLINE.md. Without it, or with "This device only", everything stays on this device as before.
- **Find a pin:** type in the search box on the Pins tab (Enter opens the first match). Hovering a list row highlights its pin.
- **Travel between stops:** each Plan stop shows the rough distance, the travel mode and its time to the next stop (straight line x 1.3, so a guide only). The trip uses walking (up to ~20 min), the metro, and train (Maglev + metro to and from PVG, or legs over 30 km); no taxis. On the map, walk legs are dotted, metro legs solid, train legs double-lined, the day header adds total travel, and a stop turns red ("tight") when the gap is shorter than the trip. The place card has a **Directions** button that opens Amap.
- **Where am I:** the target button on the map shows your position (allow location when asked).
- **Phone:** the panel is a bottom sheet. Tap or drag its grab bar for small / half / full; it steps aside while a place card is open.
- **Keyboard:** Tab reaches every pin and stop marker (Enter opens it), ← → switch panel tabs, Esc closes the card. With "reduce motion" set in Windows, camera moves jump instead of flying.
- **View tab:** show/hide pins and 3D buildings, quick "Go to" views.
- Edits are kept in your browser. Use "Save file" (Pins or Plan tab) to download `places.js` / `plan.js`, and put them in `data/` to make them permanent.

## Structure
```
index.html            page + script order
css/style.css         look and feel
js/config.js          camera, pinned-area scope, preset views  <- edit settings here
js/pastel-style.js    the pastel basemap (colours in PALETTE)
js/app.js             map setup, tabs, layer registry (TripMap.registerLayer)
js/store.js           shared data store for pins + plan (localStorage, Save file)
js/layers/places.js   pins on the map + Pins tab
js/photos.js          example photos for place cards (Wikipedia / Wikimedia Commons; add "photo": "photos/x.jpg" to a place to use your own)
js/detail.js          place card (fly-in, prev/next tour)
js/plan.js            Plan tab + plan overlay (numbered stops, route per day)
js/metro.js           metro lines + stations on the map, journey planner, Transport tab (css/metro.css); TripMetro.route(a, b)
js/nav.js             floating main menu (css/nav.css): sections come from the panel tabs; TripNav.add(menu, {label, run}) adds entries
js/food.js            Restaurants tab: choose a restaurant, branch pins, add a branch to the plan (css/food.css)
js/disney.js          Disneyland tab: park map, attraction pins, park-day planner (css/disney.css)
js/cloud.js           Trip tab: sign-in, trips, invites, Co-Plan / My plan / Compare (css/cloud.css); attaches trips to Store
js/cloud-config.js    Supabase project URL + publishable key (public values only) and the login e-mail domain
supabase/setup.sql    database tables, row-level security, invite functions; run once in Supabase's SQL Editor
vendor/supabase/      supabase-js 2.120.0 (MIT), bundled so the app needs no CDN
data/places.js        trip places data
data/plan.js          travel plan data
data/metro-exits.js   Numbered station entrances (Amap near the trip's places, OpenStreetMap elsewhere, WGS84, Dec 2026)
data/metro.js         Shanghai Metro lines and 417 stations incl. Maglev and Airport Link (OpenStreetMap, WGS84, Dec 2026)
data/restaurants.js   restaurants and branches (AMAP positions converted to WGS84, Dec 2026)
data/disney.js        Shanghai Disneyland outline, lands, attractions (OpenStreetMap positions, WGS84)
vendor/maplibre-gl/   MapLibre GL JS 5.24.1 (bundled)
```

## Adding trip content
1. Put data in `data/<name>.js` (e.g. `window.TripData.hotels = [...]`).
2. Copy `js/layers/places.js` to `js/layers/<name>.js` and adapt it.
3. Add both `<script>` tags to `index.html` before `TripMap.start()`.

Each registered layer gets a checkbox in the panel.

## Data sources
Basemap: OpenFreeMap vector tiles, OpenStreetMap contributors. Library: MapLibre GL JS (BSD-3).
