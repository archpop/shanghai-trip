/* Minimal pastel basemap, drawn from OpenFreeMap vector tiles (OpenMapTiles schema, free, no key).
   Change the colours in PALETTE to restyle the whole map. */
(function () {
  var PALETTE = {
    land:      '#f3eee3',   // bone white
    park:      '#e2efb4',   // soft acid green
    wood:      '#e8f2c6',
    water:     '#d2dcdb',   // cool bone-grey
    waterLine: '#bfcccb',
    motorway:  '#ebbfae',   // clay tint
    major:     '#ffffff',
    minor:     '#fbf8f2',
    casing:    '#e0d6c5',
    rail:      '#d6cbb9',   // bone shadow
    building:  '#efdcd1',   // pale clay
    building3d:'#e8c3b2',   // soft clay red
    label:     '#86786d',
    labelDark: '#5e524a',
    halo:      '#fbf8f2'
  };
  var NAME = ['coalesce', ['get', 'name:en'], ['get', 'name_en'], ['get', 'name:latin'], ['get', 'name']];
  var FONT = ['Noto Sans Regular'];

  window.PastelStyle = function () {
    var P = PALETTE;
    return {
      version: 8,
      sky: { 'sky-color': '#efe3dc', 'horizon-color': '#f7f3ea', 'fog-color': '#f3eee3',
             'sky-horizon-blend': 0.6, 'horizon-fog-blend': 0.5, 'fog-ground-blend': 0.85, 'atmosphere-blend': 0.4 },
      glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
      sources: { openmaptiles: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' } },
      layers: [
        { id: 'background', type: 'background', paint: { 'background-color': P.land } },
        { id: 'park', type: 'fill', source: 'openmaptiles', 'source-layer': 'park', paint: { 'fill-color': P.park } },
        { id: 'landcover-green', type: 'fill', source: 'openmaptiles', 'source-layer': 'landcover',
          filter: ['in', ['get', 'class'], ['literal', ['grass', 'wood', 'farmland']]], paint: { 'fill-color': P.wood, 'fill-opacity': 0.8 } },
        { id: 'landuse-green', type: 'fill', source: 'openmaptiles', 'source-layer': 'landuse',
          filter: ['in', ['get', 'class'], ['literal', ['cemetery', 'pitch', 'stadium']]], paint: { 'fill-color': P.park, 'fill-opacity': 0.7 } },
        { id: 'water', type: 'fill', source: 'openmaptiles', 'source-layer': 'water', paint: { 'fill-color': P.water } },
        { id: 'waterway', type: 'line', source: 'openmaptiles', 'source-layer': 'waterway',
          paint: { 'line-color': P.waterLine, 'line-width': ['interpolate', ['linear'], ['zoom'], 10, 0.5, 16, 3] } },
        { id: 'building', type: 'fill', source: 'openmaptiles', 'source-layer': 'building', minzoom: 13, maxzoom: 15,
          paint: { 'fill-color': P.building, 'fill-opacity': ['interpolate', ['linear'], ['zoom'], 13, 0, 14, 1] } },

        { id: 'road-major-casing', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation',
          filter: ['in', ['get', 'class'], ['literal', ['motorway', 'trunk', 'primary']]],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': P.casing, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 9, 1, 13, 4, 17, 18] } },
        { id: 'road-minor', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 13,
          filter: ['in', ['get', 'class'], ['literal', ['minor', 'service', 'tertiary', 'secondary']]],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': P.minor, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 13, 1, 17, 10] } },
        { id: 'road-major', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation',
          filter: ['in', ['get', 'class'], ['literal', ['trunk', 'primary']]],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': P.major, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 9, 0.5, 13, 2.5, 17, 14] } },
        { id: 'road-motorway', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation',
          filter: ['==', ['get', 'class'], 'motorway'],
          layout: { 'line-join': 'round', 'line-cap': 'round' },
          paint: { 'line-color': P.motorway, 'line-width': ['interpolate', ['exponential', 1.5], ['zoom'], 9, 0.8, 13, 3, 17, 16] } },
        { id: 'rail', type: 'line', source: 'openmaptiles', 'source-layer': 'transportation', minzoom: 11,
          filter: ['==', ['get', 'class'], 'rail'],
          paint: { 'line-color': P.rail, 'line-width': ['interpolate', ['linear'], ['zoom'], 11, 0.8, 16, 2.5] } },

        { id: 'building-3d', type: 'fill-extrusion', source: 'openmaptiles', 'source-layer': 'building', minzoom: 14,
          paint: {
            'fill-extrusion-color': ['interpolate', ['linear'], ['coalesce', ['get', 'render_height'], 10],
              0, '#fbe6d4', 40, P.building3d, 150, '#f6c39e', 400, '#f2b48a'],
            'fill-extrusion-height': ['coalesce', ['get', 'render_height'], 10],
            'fill-extrusion-base': ['coalesce', ['get', 'render_min_height'], 0],
            'fill-extrusion-opacity': 0.9
          } },

        { id: 'water-name', type: 'symbol', source: 'openmaptiles', 'source-layer': 'water_name', minzoom: 11,
          layout: { 'text-field': NAME, 'text-font': FONT, 'text-size': 12, 'text-letter-spacing': 0.15, 'symbol-placement': 'point' },
          paint: { 'text-color': '#8fb3cc', 'text-halo-color': P.halo, 'text-halo-width': 1 } },
        { id: 'waterway-name', type: 'symbol', source: 'openmaptiles', 'source-layer': 'waterway', minzoom: 13,
          filter: ['==', ['get', 'class'], 'river'],
          layout: { 'text-field': NAME, 'text-font': FONT, 'text-size': 12, 'text-letter-spacing': 0.15, 'symbol-placement': 'line' },
          paint: { 'text-color': '#8fb3cc', 'text-halo-color': P.halo, 'text-halo-width': 1 } },
        { id: 'road-name', type: 'symbol', source: 'openmaptiles', 'source-layer': 'transportation_name', minzoom: 15,
          filter: ['in', ['get', 'class'], ['literal', ['primary', 'secondary', 'trunk']]],
          layout: { 'text-field': NAME, 'text-font': FONT, 'text-size': 10.5, 'symbol-placement': 'line' },
          paint: { 'text-color': P.label, 'text-halo-color': P.halo, 'text-halo-width': 1.2 } },
        { id: 'place-name', type: 'symbol', source: 'openmaptiles', 'source-layer': 'place', minzoom: 10,
          filter: ['in', ['get', 'class'], ['literal', ['suburb', 'quarter', 'neighbourhood']]],
          layout: { 'text-field': NAME, 'text-font': FONT, 'text-transform': 'uppercase', 'text-letter-spacing': 0.12,
                    'text-size': ['interpolate', ['linear'], ['zoom'], 10, 9.5, 15, 12], 'text-max-width': 8 },
          paint: { 'text-color': P.label, 'text-halo-color': P.halo, 'text-halo-width': 1.2 } }
      ]
    };
  };
  window.PastelStyle.palette = PALETTE;
})();
