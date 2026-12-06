/* Example pictures for place cards.
   1) A place's own "photo" field (URL or local file like "photos/bund.jpg") wins.
   2) Otherwise the Wikipedia article listed in WIKI (lead image + short intro).
   3) Otherwise a nearby photo from Wikimedia Commons (geotagged within ~250 m).
   Results are cached in this browser. Images are © their authors (see credit link on each card). */
(function () {
  var WIKI = {
    'jingan-temple': ["Jing'an_Temple"],
    'kerry-centre': ['Jing_An_Kerry_Centre'],
    'zhangyuan': ['Zhangyuan', 'Zhang_Garden'],
    'xintiandi': ['Xintiandi'],
    'disneyland': ['Shanghai_Disneyland'],
    'the-bund': ['The_Bund'],
    'rockbund': ['Rockbund_Art_Museum'],
    'union-church': ['Union_Church_(Shanghai)'],
    'waibaidu-bridge': ['Waibaidu_Bridge'],
    'old-millfun': ['1933_Shanghai'],
    'north-bund': ['North_Bund'],
    'lujiazui': ['Lujiazui'],
    'yuyuan-old-street': ['Yuyuan_Tourist_Mart', 'Yu_Garden'],
    'st-ignatius': ['St._Ignatius_Cathedral,_Shanghai', 'Xujiahui_Cathedral'],
    'wukang-mansion': ['Wukang_Mansion'],
    'china-art-museum': ['China_Art_Museum'],
    'expo-museum': ['World_Expo_Museum'],
    'longhua-temple': ['Longhua_Temple'],
    'west-bund-museum': ['West_Bund_Museum'],
    'long-museum': ['Long_Museum'],
    'nanjing-road': ['Nanjing_Road'],
    'natural-history': ['Shanghai_Natural_History_Museum'],
    'pvg': ['Shanghai_Pudong_International_Airport']
  };
  var KEY = 'shanghaiTrip.photos.v1';
  var cache = {};
  try { cache = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  function remember(k, v) { cache[k] = v; try { localStorage.setItem(KEY, JSON.stringify(cache)); } catch (e) {} return v; }

  function getJSON(url) { return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }); }

  function fromWiki(titles) {
    if (!titles || !titles.length) return Promise.resolve(null);
    return getJSON('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(titles[0]))
      .then(function (j) {
        var img = j.thumbnail || j.originalimage;
        if (!img) throw new Error('no image');
        return { src: (j.originalimage && j.originalimage.width <= 1200 ? j.originalimage.source : img.source),
                 extract: j.extract || '', credit: 'Wikipedia', href: j.content_urls && j.content_urls.desktop && j.content_urls.desktop.page };
      })
      .catch(function () { return fromWiki(titles.slice(1)); });
  }

  function fromCommons(lngLat) {
    var url = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*' +
      '&generator=geosearch&ggscoord=' + lngLat[1] + '%7C' + lngLat[0] + '&ggsradius=250&ggsnamespace=6&ggslimit=10' +
      '&prop=imageinfo&iiprop=url%7Cmime&iiurlwidth=800';
    return getJSON(url).then(function (j) {
      var pages = j.query && j.query.pages ? Object.keys(j.query.pages).map(function (k) { return j.query.pages[k]; }) : [];
      pages.sort(function (a, b) { return (a.index || 0) - (b.index || 0); });
      var hit = pages.filter(function (p) { var ii = p.imageinfo && p.imageinfo[0]; return ii && /jpeg|png|webp/.test(ii.mime || ''); })[0];
      if (!hit) return null;
      var ii = hit.imageinfo[0];
      return { src: ii.thumburl || ii.url, extract: '', credit: 'Wikimedia Commons (nearby photo)', href: ii.descriptionurl };
    }).catch(function () { return null; });
  }

  function get(place) {
    if (place.photo) return Promise.resolve({ src: place.photo, extract: '', credit: place.photoCredit || '', href: '' });
    var k = place.id;
    if (cache[k] !== undefined) return Promise.resolve(cache[k]);
    return fromWiki(WIKI[place.id]).then(function (r) { return r || fromCommons(place.lngLat); })
      .then(function (r) { return r ? remember(k, r) : null; });   // don't cache failures (maybe offline)
  }

  window.TripPhotos = { get: get, wiki: WIKI };
})();
