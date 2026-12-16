// project pages: scatter a few poker chips on the felt around the content
(function(){
  if (matchMedia('(max-width: 900px)').matches) return;
  var main = document.querySelector('main.wrap'); if (!main) return;
  main.style.position = 'relative';
  var layer = document.createElement('div'); layer.className = 'felt-chips'; layer.setAttribute('aria-hidden', 'true');
  // [x as % of width (negative = left margin), y in px, kind, value, rotation, stack height]
  var spots = [
    ['-12%', 110, '', '25', -12, 0], ['-9%', 150, 'black', '100', 20, 0], ['103%', 360, 'blue', '10', 8, 4],
    ['-11%', 860, 'white', '5', -25, 0], ['104%', 1300, '', '25', 15, 6], ['-10%', 1820, 'black', '100', 0, 3],
    ['103%', 2400, 'white', '5', 30, 0], ['105%', 2440, '', '25', -10, 0], ['-11%', 3000, 'blue', '10', 12, 5]
  ];
  var H = main.scrollHeight;
  spots.forEach(function(s){
    if (s[1] > H - 80) return;
    var size = 50 + Math.round(Math.random() * 10);
    var el;
    if (s[5]) {
      el = document.createElement('div'); el.className = 'stack';
      el.style.setProperty('--s', size + 'px'); el.style.setProperty('--h', (s[5] * 5) + 'px');
      for (var i = 0; i < s[5]; i++) {
        var c = document.createElement('div'); c.className = 'chip ' + s[2];
        c.style.setProperty('--s', size + 'px'); c.style.top = ((s[5] - 1 - i) * 5) + 'px'; c.style.setProperty('--r', (i * 37) + 'deg');
        if (i === s[5] - 1) c.textContent = s[3];
        el.appendChild(c);
      }
    } else {
      el = document.createElement('div'); el.className = 'chip ' + s[2]; el.textContent = s[3];
      el.style.setProperty('--s', size + 'px'); el.style.setProperty('--r', s[4] + 'deg');
    }
    el.style.left = s[0]; el.style.top = s[1] + 'px';
    layer.appendChild(el);
  });
  main.insertBefore(layer, main.firstChild);
})();
