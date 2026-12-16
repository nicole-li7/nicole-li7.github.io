// shared by every page: resume viewer, copy-email button, scroll motion
(function(){
  var dlg = document.getElementById('resumeDlg');
  if(dlg && dlg.showModal){
    document.querySelectorAll('.resume-btn').forEach(function(b){
      b.addEventListener('click', function(e){ e.preventDefault(); dlg.showModal(); });
    });
    document.getElementById('resumeClose').addEventListener('click', function(){ dlg.close(); });
    dlg.addEventListener('click', function(e){ if(e.target === dlg) dlg.close(); });
  }

  var copy = document.getElementById('copyEmail');
  if(copy){
    copy.addEventListener('click', function(){
      var addr = copy.getAttribute('data-email');
      function done(){ copy.textContent = 'Copied'; setTimeout(function(){ copy.textContent = 'Copy'; }, 1500); }
      function select(){ var r = document.createRange(); r.selectNodeContents(copy.previousElementSibling); var s = getSelection(); s.removeAllRanges(); s.addRange(r); }
      try{ navigator.clipboard.writeText(addr).then(done, select); }catch(e){ select(); }
    });
  }

  // ---- scroll motion ----
  if(!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var root = document.documentElement;

  // smooth, gliding scroll (home page loads Lenis; mouse wheel and trackpad only, touch stays native)
  var lenis = null;
  if(window.Lenis){
    lenis = new Lenis({lerp:0.14, smoothWheel:true, wheelMultiplier:1});
    (function raf(t){ lenis.raf(t); requestAnimationFrame(raf); })(performance.now());
    document.querySelectorAll('a[href^="#"]').forEach(function(a){
      a.addEventListener('click', function(e){
        var id = a.getAttribute('href'); if(id.length < 2) return;
        var t = document.querySelector(id); if(!t) return;
        e.preventDefault(); lenis.scrollTo(t, {offset: id === '#top' ? -200 : -10, duration:1.3});
        history.replaceState(null, '', id);
      });
    });
    if(dlg){
      dlg.addEventListener('close', function(){ lenis.start(); });
      document.querySelectorAll('.resume-btn').forEach(function(b){ b.addEventListener('click', function(){ lenis.stop(); }); });
    }
  }

  // projects: pin the section and slide the panels sideways while the page scrolls down
  var hw = document.querySelector('.hwork'), track = document.getElementById('htrack');
  var hsOn = false;
  if(hw && track){
    var panels = Array.prototype.slice.call(track.children);
    var bar = document.getElementById('hprog'), count = document.getElementById('hcount'), hint = document.querySelector('.hfoot span');
    var wide = matchMedia('(min-width: 900px) and (min-height: 560px)');
    var dist = 0, SPEED = 1.6;
    function layout(){
      hsOn = wide.matches;
      hw.classList.toggle('hs', hsOn);
      if(!hsOn){ hw.style.height = ''; track.style.transform = ''; panels.forEach(function(p){ p.style.transform = ''; p.style.opacity = ''; }); return; }
      // line the first panel up with the page's content column
      var col = document.querySelector('.hwork .in').getBoundingClientRect();
      var pad = Math.max(20, col.left + 20);
      track.style.setProperty('--hpad', pad + 'px');
      var last = panels[panels.length - 1];
      dist = Math.max(0, last.offsetLeft + last.offsetWidth + pad - innerWidth);
      // panels travel 1.6x faster than the page scrolls, so the gallery doesn't drag
      hw.style.height = (dist / SPEED + innerHeight) + 'px';
      slide();
    }
    function slide(){
      if(!hsOn) return;
      var top = hw.getBoundingClientRect().top;
      var prog = dist ? Math.min(1, Math.max(0, -top * SPEED / dist)) : 0;
      track.style.transform = 'translate3d(' + (-prog * dist).toFixed(1) + 'px,0,0)';
      if(bar) bar.style.width = (prog * 100).toFixed(1) + '%';
      if(hint) hint.style.opacity = prog > 0.97 ? 0 : 1;
      // the resting spot slides from the left column (start) to the right column (end)
      var w = panels[0].offsetWidth, pad = parseFloat(track.style.getPropertyValue('--hpad')) || 20;
      var mid = (pad + w / 2) + prog * (innerWidth - 2 * pad - w), best = 0, bestD = 1e9;
      panels.forEach(function(p, k){
        var c = p.offsetLeft - prog * dist + p.offsetWidth / 2, d = Math.abs(c - mid);
        var f = Math.min(1, d / innerWidth);
        p.style.transform = 'scale(' + (1 - f * 0.08).toFixed(3) + ')';
        p.style.opacity = (1 - f * 0.45).toFixed(3);
        if(d < bestD){ bestD = d; best = k; }
      });
      if(count) count.textContent = String(best + 1).padStart(2, '0') + ' / ' + String(panels.length).padStart(2, '0');
    }
    layout();
    addEventListener('resize', layout);
    addEventListener('load', layout);
    var hTick = false;
    addEventListener('scroll', function(){ if(!hTick){ hTick = true; requestAnimationFrame(function(){ hTick = false; slide(); }); } }, {passive:true});
  }

  // split the home headline into words so they can rise one after another
  var h1 = document.querySelector('.hero h1');
  if(h1){
    var i = 0;
    (function split(node){
      Array.prototype.slice.call(node.childNodes).forEach(function(n){
        if(n.nodeType === 3){
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function(part){
            if(!part) return;
            if(/^\s+$/.test(part)){ frag.appendChild(document.createTextNode(part)); return; }
            var s = document.createElement('span'); s.className = 'w'; s.style.setProperty('--i', i++); s.textContent = part; frag.appendChild(s);
          });
          node.replaceChild(frag, n);
        } else if(n.nodeType === 1){ split(n); }
      });
    })(h1);
  }

  // things that fade up as they scroll into view; siblings in a group are staggered
  var groups = [
    '.hero .eyebrow, .hero .lede, .hero .btns, .hero .label',
    '.phero > *',
    hsOn ? '.hfoot' : '.panel', '.skills > div', '.about > div > p', '.hl li', '.contact', '.demo-card', '.demo-note', '.note', '.pnext'
  ];
  var targets = [];
  groups.forEach(function(sel){
    var els = document.querySelectorAll(sel);
    els.forEach(function(el, k){
      el.classList.add('rv');
      var stagger = el.matches('.hero *, .phero > *') ? 150 + k * 90 : (k % 3) * 80;
      el.style.setProperty('--d', stagger + 'ms');
      targets.push(el);
    });
  });
  document.querySelectorAll('.sh, .title').forEach(function(el){ targets.push(el); });
  if(h1) targets.push(h1);

  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('seen'); io.unobserve(e.target); } });
  }, {rootMargin:'0px 0px -8% 0px', threshold:0.12});
  root.classList.add('motion');
  targets.forEach(function(el){ io.observe(el); });
  // never leave anything hidden if the observer is slow to fire
  setTimeout(function(){ targets.forEach(function(el){ var r = el.getBoundingClientRect(); if(r.top < innerHeight && r.bottom > 0) el.classList.add('seen'); }); }, 1200);

  // parallax: elements with data-speed drift at a different pace from the page
  var movers = Array.prototype.slice.call(document.querySelectorAll('[data-speed]'));
  if(movers.length && matchMedia('(min-width: 761px)').matches){
    var ticking = false;
    function update(){
      ticking = false;
      movers.forEach(function(el){
        var r = el.parentElement.getBoundingClientRect();
        var offset = (r.top + r.height / 2) - innerHeight / 2;
        el.style.transform = 'translate3d(0,' + (offset * parseFloat(el.dataset.speed)).toFixed(1) + 'px,0)';
      });
    }
    addEventListener('scroll', function(){ if(!ticking){ ticking = true; requestAnimationFrame(update); } }, {passive:true});
    addEventListener('resize', update);
    update();
  }
})();
