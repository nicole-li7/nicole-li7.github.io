// project pages: poker chips on the felt — down both margins, in the gap at the end of a
// row of note cards, and between the previous/next cards
(function(){
  var main = document.querySelector('main.wrap'); if (!main) return;
  var KINDS = [['', '25'], ['black', '100'], ['white', '5'], ['blue', '10'], ['green', '50']];
  var seed = 7; function rnd(){ seed = (seed * 9301 + 49297) % 233280; return seed / 233280; } // same layout every visit
  function pick(){ return KINDS[Math.floor(rnd() * KINDS.length)]; }

  function chip(kind, size, rot){
    var c = document.createElement('div'); c.className = 'chip ' + kind[0]; c.textContent = kind[1];
    c.style.setProperty('--s', size + 'px'); c.style.setProperty('--r', rot + 'deg'); return c;
  }
  function stack(kind, size, n){
    var s = document.createElement('div'); s.className = 'stack';
    s.style.setProperty('--s', size + 'px'); s.style.setProperty('--h', (n * 5) + 'px');
    for (var i = 0; i < n; i++) { var c = chip(kind, size, i * 37); c.style.top = ((n - 1 - i) * 5) + 'px'; if (i < n - 1) c.textContent = ''; s.appendChild(c); }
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
