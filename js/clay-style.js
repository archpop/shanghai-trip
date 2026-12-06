/* Soft clay 3D basemap (OpenFreeMap vector tiles, OpenMapTiles schema).
   Everything is one family of matte, warm clay tones; parks and buildings are raised
   blocks lit by a soft low sun, water sits flat like a smooth glaze.
   Change CLAY to restyle. */
(function () {
  var CLAY = {
    land:       '#ebe5d8',   // bone white
    landLight:  '#f3eee3',
    park:       '#d6e6a0',   // acid-green clay
    parkSide:   '#c6d98a',
    water:      '#c9d4d2',   // grey glaze
    waterEdge:  '#b6c3c0',
    road:       '#f6f2ea',
    roadMajor:  '#fbf8f2',
    roadEdge:   '#d8cbb8',
    rail:       '#d3c5b2',
    bLow:       '#f0e6db',   // building clay, bone → clay red as they rise
    bMid:       '#e9cbbb',
    bHigh:      '#dba892',
    bTop:       '#c97f66',
    label:      '#86786d',
    halo:       '#f3eee3'
  };
  var NAME = ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];
  var FONT = ['Noto Sans Regular'];
  var H = ['coalesce', ['get', 'render_height'], 10];

  window.ClayStyle = function () {
    var P = CLAY;
    return {
      version: 8,
      light: { anchor: 'map', position: [1.4, 210, 40], color: '#fff4e8', intensity: 0.42 },
      sky: { 'sky-color': '#ece2da', 'horizon-color': '#f4efe6', 'fog-color': '#ebe5d8',
             'sky-horizon-blend': 0.8, 'horizon-fog-blend': 0.7, 'fog-ground-blend': 0.6, 'atmosphere-blend': 0.2 },
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources: { openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
      layers: [
        { id: 'background', type: 'background', paint: { 'background-color': P.land } },
        { id: 'landuse-soft', type: 'fill', source: 'openmaptiles', 'source-layer': 'landuse',
          filter: ['in', ['get', 'class'], ['literal', ['residential', 'commercial', 'retail', 'school', 'university', 'hospital']]],
          paint: { 'fill-color': P.landLight, 'fill-opacity': 0.7 } },
        { id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water',
          paint: { 'fill-color': P.water, 'fill-outline-color': P.waterEdge } },
        { id: 'water-edge', type: 'line', source: 'openmaptiles', 'source-layer': 'water',
          paint: { 'line-color': P.waterEdge, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.5, 16, 2.5], 'line-blur': 1.5 } },
        { id: 'waterway', type: 'line', source: 'openmaptiles', 'source-layer': 'waterway',
          paint: { 'line-color': P.water, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.5, 16, 3] } },

        // Roads: soft light grooves with a blurred darker edge
        { id: 'road-edge', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 11,
          filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary', 'secondary', 'tertiary', 'minor']]],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': P.roadEdge, 'line-blur': 1.5, 'line-opacity': 0.8,
                   'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 11, 1.5, 14, 5, 17, 22] } },
        { id: 'road', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 12,
          filter: ['in', ['get', 'class'], ['literal', ['secondary', 'tertiary', 'minor', 'service']]],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': P.road, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 12, 0.8, 17, 12] } },
        { id: 'road-major', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation',
          filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': P.roadMajor, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 9, 0.8, 13, 3, 17, 16] } },
        { id: 'rail', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 12,
          filter: ['==', ['get', 'class'], 'rail'],
          paint: { 'line-color': P.rail, 'line-width': 1.2, 'line-dasharray': [3, 2] } },

        // Raised clay: parks as low plinths, buildings as rounded-looking blocks (vertical gradient = soft shading)
        { id: 'park-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'park', minzoom: 11,
          paint: { 'fill-extrusion-color': P.park, 'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 11, 0, 13, 6],
                   'fill-extrusion-opacity': 0.95, 'fill-extrusion-vertical-gradient': true } },
        { id: 'green-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'landcover', minzoom: 12,
          filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood']]],
          paint: { 'fill-extrusion-color': P.parkSide, 'fill-extrusion-height': 4, 'fill-extrusion-opacity': 0.9 } },
        { id: 'building-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13,
          paint: {
            'fill-extrusion-color': ['interpolate', ['linear'], H, 0, P.bLow, 30, P.bMid, 120, P.bHigh, 350, P.bTop],
            'fill-extrusion-height': ['interpolate', ['linear'], ['zoom'], 13, 0, 14.5, H],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': 1,
            'fill-extrusion-vertical-gradient': true
          } },

        { id: 'water-name', type: 'symbol', source: 'openmaptiles', 'source-layer': 'water_name', minzoom: 11,
          layout: { 'text-field': NAME, 'text-font': FONT, 'text-size': 12, 'text-letter-spacing': 0.2 },
          paint: { 'text-color': '#8ea3a6', 'text-halo-color': P.halo, 'text-halo-width': 1 } },
        { id: 'waterway-name', type: 'symbol', source: 'openmaptiles', 'source-layer': 'waterway', minzoom: 13,
          filter: ['==', ['get', 'class'], 'river'],
          layout: { 'text-field': NAME, 'text-font': FONT, 'text-size': 12, 'text-letter-spacing': 0.2, 'symbol-placement': 'line' },
          paint: { 'text-color': '#8ea3a6', 'text-halo-color': P.halo, 'text-halo-width': 1 } },
        { id: 'place-name', type: 'symbol', source: 'openmaptiles', 'source-layer': 'place', minzoom: 10, maxzoom: 15,
          filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood']]],
          layout: { 'text-field': NAME, 'text-font': FONT, 'text-transform': 'uppercase', 'text-letter-spacing': 0.15,
                    'text-size': ['interpolate', ['linear'], ['zoom'], 10, 9.5, 15, 11.5], 'text-max-width': 8 },
          paint: { 'text-color': P.label, 'text-halo-color': P.halo, 'text-halo-width': 1.2 } }
      ]
    };
  };
  window.ClayStyle.palette = CLAY;
})();
