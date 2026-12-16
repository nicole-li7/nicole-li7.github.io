// project pages: poker chips on the felt — down both margins, in the gap at the end of a
// row of note cards, and between the previous/next cards
(function(){
  var main = document.querySelector('main.wrap'); if (!main) return;
  var KINDS = [['', '25'], ['black', '100'], ['white', '5'], ['blue', '10'], ['green', '50']];
  var seed = 7; function rnd(){ seed = (seed * 9301 + 49297) % 233280; return seed / 233280; } // same layout every visit
  function pick(){ return KINDS[Math.floor(rnd() * KINDS.length)]; }

  // a casino dice chip seen from above, drawn as an SVG: white inserts with dice pips around the
  // rim, a dashed inner ring and a plain centre with the value
  var COLORS = { '': '#b81f2c', black: '#1c1c1f', white: '#efe9dc', blue: '#1f4fa0', green: '#1d7444' };
  var PIPS = { 1: [[0,0]], 2: [[-1,-1],[1,1]], 3: [[-1,-1],[0,0],[1,1]], 4: [[-1,-1],[1,-1],[-1,1],[1,1]], 5: [[-1,-1],[1,-1],[0,0],[-1,1],[1,1]], 6: [[-1,-1],[1,-1],[-1,0],[1,0],[-1,1],[1,1]] };
  var svgCache = {};
  function chipSVG(kind, label){
    var key = kind + label; if (svgCache[key]) return svgCache[key];
    var base = COLORS[kind], light = kind === 'white', ins = light ? '#b81f2c' : '#f4efe4', pip = light ? '#f4efe4' : '#1c1c1f';
    var out = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-50 -50 100 100">';
    out += '<circle r="49" fill="' + base + '"/>';
    for (var i = 0; i < 8; i++) {
      var a = (i + 0.5) * 45;
      out += '<g transform="rotate(' + a + ') translate(0 -41)"><rect x="-8.5" y="-7.5" width="17" height="15" rx="1.5" fill="' + ins + '"/>';
      PIPS[(i % 6) + 1].forEach(function(p){ out += '<circle cx="' + p[0] * 3.6 + '" cy="' + p[1] * 3.6 + '" r="1.5" fill="' + pip + '"/>'; });
      out += '</g>';
    }
    out += '<circle r="30" fill="none" stroke="' + ins + '" stroke-width="2" stroke-dasharray="5 3.4"/>';
    out += '<circle r="26" fill="' + base + '"/><circle r="26" fill="url(#d)"/>';
    out += '<defs><radialGradient id="d" cx="40%" cy="38%" r="65%"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset="1" stop-color="#000" stop-opacity=".16"/></radialGradient></defs>';
    if (label) out += '<text y="7.5" text-anchor="middle" font-family="Newsreader,Georgia,serif" font-weight="600" font-size="21" fill="' + (light ? '#17120f' : '#f4efe4') + '">' + label + '</text>';
    out += '</svg>';
    return (svgCache[key] = 'url("data:image/svg+xml,' + encodeURIComponent(out) + '")');
  }
  function chip(kind, size, rot, blank){
    var c = document.createElement('div'); c.className = 'chip dice ' + kind[0];
    c.style.backgroundImage = chipSVG(kind[0], blank ? '' : kind[1]);
    c.style.setProperty('--s', size + 'px'); c.style.setProperty('--r', rot + 'deg'); c.style.setProperty('--edge', COLORS[kind[0]]); return c;
  }
  function stack(kind, size, n){
    var s = document.createElement('div'); s.className = 'stack';
    s.style.setProperty('--s', size + 'px'); s.style.setProperty('--h', (n * 5) + 'px');
    for (var i = 0; i < n; i++) { var c = chip(kind, size, i * 37, i < n - 1); c.style.top = ((n - 1 - i) * 5) + 'px'; s.appendChild(c); }
    return s;
  }
  // a loose pile: some single chips, some stacks, scattered in a box
  function pile(box, count, maxTop){
    maxTop = maxTop || 70;
    for (var i = 0; i < count; i++) {
      var k = pick(), size = 46 + Math.round(rnd() * 14);
      var el = rnd() < 0.4 ? stack(k, size, 2 + Math.floor(rnd() * 6)) : chip(k, size, Math.round(rnd() * 360));
      el.style.position = 'absolute';
      el.style.left = Math.round(rnd() * 82) + '%'; el.style.top = Math.round(5 + rnd() * maxTop) + '%';
      box.appendChild(el);
    }
  }

  // 1. the margins, all the way down (wide screens only)
  if (matchMedia('(min-width: 901px)').matches) {
    main.style.position = 'relative';
    var layer = document.createElement('div'); layer.className = 'felt-chips'; layer.setAttribute('aria-hidden', 'true');
    var H = main.scrollHeight, left = true;
    for (var y = 90; y < H - 120; y += 230 + Math.round(rnd() * 160)) {
      var k = pick(), size = 48 + Math.round(rnd() * 12);
      var el = rnd() < 0.45 ? stack(k, size, 2 + Math.floor(rnd() * 6)) : chip(k, size, Math.round(rnd() * 360));
      el.style.left = left ? (-14 + rnd() * 5) + '%' : (101 + rnd() * 5) + '%';
      el.style.top = y + 'px';
      layer.appendChild(el);
      if (rnd() < 0.5) { // a second chip tumbling nearby
        var c2 = chip(pick(), 44, Math.round(rnd() * 360));
        c2.style.left = left ? (-9 + rnd() * 3) + '%' : (106 + rnd() * 3) + '%'; c2.style.top = (y + 30 + rnd() * 30) + 'px';
        layer.appendChild(c2);
      }
      left = !left;
    }
    main.insertBefore(layer, main.firstChild);
  }

  // 2. empty space at the end of a row of note cards
  document.querySelectorAll('.explain').forEach(function(grid){
    var cards = grid.querySelectorAll('.note'); if (!cards.length) return;
    var last = cards[cards.length - 1];
    var free = grid.getBoundingClientRect().right - last.getBoundingClientRect().right;
    if (free < 220) return;
    var box = document.createElement('div'); box.className = 'chip-pile'; box.setAttribute('aria-hidden', 'true');
    box.style.gridColumn = 'span ' + Math.max(1, Math.round(free / (last.offsetWidth + 26)));
    pile(box, Math.min(14, Math.round(free / 45)));
    grid.appendChild(box);
  });

  // 3. between the previous and next cards
  var pn = document.querySelector('.pnext');
  if (pn && pn.children.length === 2) {
    var mid = document.createElement('div'); mid.className = 'chip-pile pn'; mid.setAttribute('aria-hidden', 'true');
    pile(mid, 6, 22); pn.insertBefore(mid, pn.children[1]);
  }
})();
