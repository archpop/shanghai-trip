/* Central settings for the Shanghai Trip Map. Change values here, not in the code.
   Map colours live in js/pastel-style.js (PALETTE). */
window.TripMapConfig = {
  // Map is scoped to the pinned places: it opens fitted to them and can't pan far outside.
  fitToPlaces: true,
  boundsPadding: 0.025,          // degrees of margin (~2.5 km) around the outermost pins
  maskOutside: false,            // true = fade everything outside the pinned area (with a dashed border)
  view: { center: [121.55, 31.19], zoom: 9.6, pitch: 0, bearing: 0 },  // opening (wide, top-down) view behind the intro screen
  tour: { pitch: 55, bearing: -18 },   // camera angle for "All pins" and the intro fly-in
  placeZoom: 16.2,                     // how close the camera flies when you open a place
  maxBounds: [[120.3, 30.3], [122.6, 32.2]],

  // Quick camera presets shown under "Go to".
  views: [
    { name: 'All pins',         fit: true },
    { name: "Jing'an",          center: [121.4560, 31.2290], zoom: 14.8, pitch: 45, bearing: -15 },
    { name: 'The Bund',         center: [121.4920, 31.2420], zoom: 15,   pitch: 50, bearing: 20 },
    { name: 'West Bund & Expo', center: [121.4720, 31.1840], zoom: 13.8, pitch: 30, bearing: -20 },
    { name: 'Hongqiao',         center: [121.4010, 31.2040], zoom: 15,   pitch: 40, bearing: 0 },
    { name: 'Disney & Zoo',     center: [121.6950, 31.1000], zoom: 12,   pitch: 0,  bearing: 0 }
  ]
};
