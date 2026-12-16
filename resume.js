// Resume viewer, shared by every page: any link to the resume PDF opens the resume on the table
// as a sheet of paper, with download / open-in-new-tab buttons. Without JavaScript the links
// still open the PDF directly.
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('a[href$="Nicole_Li_Resume.pdf"]'));
  if (!links.length || !window.HTMLDialogElement) return;
  var pdf = links[0].getAttribute('href');
  var base = pdf.slice(0, pdf.lastIndexOf('/') + 1); // "" on the home page, "../" on project pages

  var css = document.createElement('style');
  css.textContent = [
    '.rv{border:0; padding:0; background:transparent; color:#f3ede2; width:min(94vw,900px); max-width:none; max-height:94vh; overflow:visible}',
    '.rv::backdrop{background:radial-gradient(120% 90% at 50% 30%, rgba(21,81,54,.82), rgba(8,26,18,.92)); backdrop-filter:blur(5px)}',
    '.rv[open]{display:flex; flex-direction:column; animation:rv-in .35s cubic-bezier(.2,.8,.2,1)}',
    '@keyframes rv-in{from{opacity:0; transform:translateY(24px) rotate(-1.5deg)}to{opacity:1; transform:none}}',
    '.rv-bar{display:flex; align-items:center; gap:10px; flex-wrap:wrap; padding:12px 14px; margin-bottom:14px; border-radius:14px;',
    '  background:linear-gradient(#3a2519,#24160f); box-shadow:0 1px 0 rgba(226,192,99,.45) inset, 0 14px 30px -14px rgba(0,0,0,.7)}',
    '.rv-title{flex:1; min-width:160px; font:400 22px "Newsreader",Georgia,serif; letter-spacing:-.01em}',
    '.rv-title small{display:block; font:500 11px "JetBrains Mono",monospace; letter-spacing:.08em; text-transform:uppercase; color:#e2c063}',
    '.rv-btn{display:inline-flex; align-items:center; gap:6px; font:500 13px "Inter Tight",system-ui,sans-serif; padding:8px 15px; border-radius:999px; text-decoration:none; cursor:pointer;',
    '  color:#fff; background:#1c1c1f; border:2px dashed rgba(255,255,255,.55); box-shadow:0 0 0 3px #1c1c1f, 0 4px 0 2px #000; margin:3px}',
    '.rv-btn.red{background:#b3202c; box-shadow:0 0 0 3px #b3202c, 0 4px 0 2px #6d1119}',
    '.rv-btn:hover{filter:brightness(1.12)} .rv-btn:active{transform:translateY(2px)}',
    '.rv-btn:focus-visible{outline:2px solid #e2c063; outline-offset:4px}',
    '.rv-x{width:38px; height:38px; justify-content:center; padding:0; font-size:18px}',
    '.rv-paper{overflow:auto; border-radius:6px; background:#fff; box-shadow:0 2px 0 #e9e1d2, 0 4px 0 #ddd3c2, 0 40px 80px -20px rgba(0,0,0,.75); max-height:calc(94vh - 90px)}',
    '.rv-paper img{display:block; width:100%; height:auto}',
    '.rv-hint{text-align:center; font:500 12px "Inter Tight",sans-serif; color:rgba(243,237,226,.7); margin-top:10px}',
    '@media (max-width:600px){ .rv{width:100vw; max-height:100vh} .rv-bar{border-radius:0; margin-bottom:8px} .rv-title{font-size:18px} .rv-paper{max-height:calc(100vh - 150px); border-radius:0} }'
  ].join('\n');
  document.head.appendChild(css);

  var d = document.createElement('dialog'); d.className = 'rv'; d.setAttribute('aria-label', 'Resume');
  d.innerHTML =
    '<div class="rv-bar">' +
      '<div class="rv-title"><small>UBC Computer Science · Class of 2028</small>Nicole Li · Resume</div>' +
      '<a class="rv-btn red" href="' + pdf + '" download="Nicole_Li_Resume.pdf">Download PDF</a>' +
      '<a class="rv-btn" href="' + pdf + '" target="_blank" rel="noopener">Open in new tab ↗</a>' +
      '<button class="rv-btn rv-x" type="button" aria-label="Close resume">✕</button>' +
    '</div>' +
    '<div class="rv-paper"><img src="' + base + 'resume.jpg?v=2" alt="Nicole Li\'s resume: education at UBC, projects, skills and activities"></div>' +
    '<p class="rv-hint">Press Esc or click outside to close</p>';
  document.body.appendChild(d);
  d.querySelector('.rv-x').addEventListener('click', function () { d.close(); });
  d.addEventListener('click', function (e) { if (e.target === d) d.close(); });

  links.forEach(function (a) {
    a.addEventListener('click', function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey) return; // let cmd-click open the PDF in a tab
      e.preventDefault(); d.showModal(); d.querySelector('.rv-paper').scrollTop = 0;
    });
  });
})();
