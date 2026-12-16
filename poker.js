// Low-poly poker table. Scrolling moves the camera from stop to stop around the table;
// each project is a card at its own seat that flips face up as you arrive, and at the
// end the five cards slide to the middle as a royal flush.
import * as THREE from 'three';

const root = document.documentElement;
const stops = Array.prototype.slice.call(document.querySelectorAll('.stop'));
const N = stops.length;

// copy-email works in every mode
const copy = document.getElementById('copyEmail');
if (copy) copy.addEventListener('click', () => {
  const addr = copy.dataset.email;
  const sel = () => { const r = document.createRange(); r.selectNodeContents(copy.previousElementSibling); const s = getSelection(); s.removeAllRanges(); s.addRange(r); };
  try { navigator.clipboard.writeText(addr).then(() => { copy.textContent = 'Copied'; setTimeout(() => copy.textContent = 'Copy', 1500); }, sel); } catch (e) { sel(); }
});

// photo viewer for the About photos (and for Bean on the table)
const lb = document.getElementById('lightbox');
function openPhoto(src, cap) {
  if (!lb || !lb.showModal) { window.open(src, '_blank'); return; }
  lb.querySelector('img').src = src; lb.querySelector('img').alt = cap; lb.querySelector('p').textContent = cap; lb.showModal();
}
if (lb) {
  document.getElementById('lbClose').addEventListener('click', () => lb.close());
  lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
}
document.querySelectorAll('.fan .ph').forEach(b => b.addEventListener('click', () => openPhoto(b.dataset.full, b.dataset.cap)));

function webglOK() {
  try { const c = document.createElement('canvas'); return !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl'))); } catch (e) { return false; }
}
if (!webglOK() || matchMedia('(prefers-reduced-motion: reduce)').matches) {
  // plain stacked page: nothing more to do
} else {
  start();
}

async function start() {
  const loading = document.getElementById('loading');
  loading.hidden = false;
  root.classList.add('three');
  const canvas = document.getElementById('table');
  canvas.hidden = false;

  // card faces use the page fonts, so wait for them
  try { await Promise.all([document.fonts.load('600 80px Newsreader'), document.fonts.load('500 20px "Inter Tight"'), document.fonts.load('500 20px "JetBrains Mono"')]); } catch (e) {}

  const mobile = matchMedia('(max-width: 760px)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const BG = 0x3a3d42;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 14, 30);

  const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 80);

  // ---------- lights: a soft studio ----------
  scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2c30, 1.15));
  const key = new THREE.DirectionalLight(0xfff4e6, 2.1);
  key.position.set(4, 9, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 1, far: 30 });
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.55);
  fill.position.set(-6, 4, -4);
  scene.add(fill);

  // ---------- helpers ----------
  const flat = (color, opts = {}) => new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.85, metalness: 0, flatShading: true }, opts));
  const shadow = (m, cast = true, recv = true) => { m.castShadow = cast; m.receiveShadow = recv; return m; };
  const canvasTex = (w, h, draw) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  };

  // a stadium (two half circles joined by straight sides), the classic poker table shape
  const HALF = 2.3, R = 2.05;          // felt: straight half-length and end radius
  const ARC = 9;                       // segments per end: low enough to look faceted
  function stadium(off, segs = ARC) {
    const r = R + off, pts = [];
    for (let i = 0; i <= segs; i++) { const a = -Math.PI / 2 + Math.PI * i / segs; pts.push(new THREE.Vector2(HALF + Math.cos(a) * r, Math.sin(a) * r)); }
    for (let i = 0; i <= segs; i++) { const a = Math.PI / 2 + Math.PI * i / segs; pts.push(new THREE.Vector2(-HALF + Math.cos(a) * r, Math.sin(a) * r)); }
    return pts;
  }
  // point on the table outline at fraction s of the way round (0 = back middle, by the dealer), pushed out by `off`
  function around(s, off) {
    const r = R + off, L = 2 * HALF, P = 2 * L + 2 * Math.PI * r;
    let d = ((s % 1) + 1) % 1 * P;
    // walk: back straight from x=0 to +HALF, right arc, front straight, left arc, back straight to x=0
    const segs = [
      ['line', HALF, (t) => [t, -r], [0, -1]],
      ['arc', Math.PI * r, (t) => { const a = -Math.PI / 2 + t / r; return [HALF + Math.cos(a) * r, Math.sin(a) * r]; }],
      ['line', L, (t) => [HALF - t, r], [0, 1]],
      ['arc', Math.PI * r, (t) => { const a = Math.PI / 2 + t / r; return [-HALF + Math.cos(a) * r, Math.sin(a) * r]; }],
      ['line', HALF, (t) => [-HALF + t, -r], [0, -1]],
    ];
    for (const [kind, len, f] of segs) {
      if (d <= len) { const [x, z] = f(d); const cx = Math.max(-HALF, Math.min(HALF, x)); const n = new THREE.Vector2(x - cx, z).normalize(); return { x, z, nx: n.x, nz: n.y }; }
      d -= len;
    }
    return { x: 0, z: -r, nx: 0, nz: -1 };
  }

  const table = new THREE.Group();
  scene.add(table);

  // ---------- felt with printed lines ----------
  const FW = 2 * (HALF + R), FD = 2 * R;
  const feltTex = canvasTex(2048, Math.round(2048 * FD / FW), (g, w, h) => {
    const sx = w / FW, sz = h / FD, cx = w / 2, cz = h / 2;
    g.fillStyle = '#1e7a55'; g.fillRect(0, 0, w, h);
    // soft wear toward the middle
    const rg = g.createRadialGradient(cx, cz, 10, cx, cz, w * 0.55); rg.addColorStop(0, 'rgba(255,255,255,.07)'); rg.addColorStop(1, 'rgba(0,0,0,.16)');
    g.fillStyle = rg; g.fillRect(0, 0, w, h);
    // fine fibre noise
    for (let i = 0; i < 26000; i++) { g.fillStyle = Math.random() < .5 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,0,.05)'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
    const path = (off) => { const p = stadium(off, 40); g.beginPath(); p.forEach((v, i) => { const X = cx + v.x * sx, Z = cz + v.y * sz; i ? g.lineTo(X, Z) : g.moveTo(X, Z); }); g.closePath(); };
    g.strokeStyle = '#e9c84a'; g.lineWidth = 7; path(-0.95); g.stroke();             // betting racetrack
    g.lineWidth = 5;
    for (let k = 1; k <= 6; k++) { // seat dividers between racetrack and rail
      const s = (k - 0.5) / 6 + (1 / 12);
      const a = around(s, -0.95), b = around(s, -0.02);
      g.beginPath(); g.moveTo(cx + a.x * sx, cz + a.z * sz); g.lineTo(cx + b.x * sx, cz + b.z * sz); g.stroke();
    }
    // the house name printed on the felt
    g.fillStyle = 'rgba(233,200,74,.55)'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `italic 500 ${Math.round(h * 0.09)}px Newsreader`; g.fillText('Nicole Li', cx, cz - h * 0.2);
    g.font = `500 ${Math.round(h * 0.028)}px "JetBrains Mono"`; g.fillText('NO LIMIT · UBC COMPUTER SCIENCE', cx, cz - h * 0.12);
  });
  const feltShape = new THREE.Shape(stadium(0));
  const feltGeo = new THREE.ShapeGeometry(feltShape);
  { // map uv from the shape's own coordinates
    const pos = feltGeo.attributes.position, uv = feltGeo.attributes.uv;
    for (let i = 0; i < pos.count; i++) uv.setXY(i, (pos.getX(i) + FW / 2) / FW, (pos.getY(i) + FD / 2) / FD);
  }
  feltGeo.rotateX(-Math.PI / 2); // lie flat, facing up; shape y becomes world -z, which matches the canvas (top = back of the table)
  const felt = shadow(new THREE.Mesh(feltGeo, new THREE.MeshStandardMaterial({ map: feltTex, roughness: 1 })), false, true);
  table.add(felt);

  // ---------- rail: padded leather ring on a wooden apron ----------
  function ring(inner, outer, depth, bevel, mat, y) {
    const s = new THREE.Shape(stadium(outer)); s.holes.push(new THREE.Path(stadium(inner).reverse()));
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 1, curveSegments: 1 });
    g.rotateX(-Math.PI / 2); // extrude upward (the stadium is symmetric, so the mirror in z doesn't matter)
    const m = shadow(new THREE.Mesh(g, mat)); m.position.y = y; return m;
  }
  const leather = flat(0x2a211c, { roughness: 0.6 });
  const wood = flat(0x4a3022, { roughness: 0.7 });
  const woodDark = flat(0x2d1d15, { roughness: 0.75 });
  table.add(ring(0.0, 0.16, 0.05, 0.0, wood, -0.03));            // thin wooden lip around the felt
  table.add(ring(0.18, 0.78, 0.1, 0.06, leather, 0.02));         // the padded rail
  table.add(ring(0.12, 0.86, 0.32, 0.03, woodDark, -0.34));      // apron under the rail
  // body under the felt
  const body = shadow(new THREE.Mesh(new THREE.ExtrudeGeometry(new THREE.Shape(stadium(0.1)), { depth: 0.3, bevelEnabled: false, curveSegments: 1 }).rotateX(Math.PI / 2), woodDark));
  body.position.y = -0.02; table.add(body);

  // cup holders sunk into the rail at each seat
  const cupMat = flat(0x0d0d0f, { roughness: 0.4, metalness: 0.6 });
  // ---------- seats ----------
  const SEATS = 5;
  const seatS = (k) => (k + 1) / (SEATS + 1); // dealer sits at s = 0 (back middle)
  // pedestal
  const pedMat = flat(0x1c1512, { roughness: 0.6 });
  for (const x of [-HALF * 0.75, HALF * 0.75]) {
    const col = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.36, 1.15, 8), pedMat)); col.position.set(x, -0.95, 0); table.add(col);
    for (let k = 0; k < 4; k++) { const foot = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.12, 0.22), pedMat)); foot.position.set(x, -1.5, 0); foot.rotation.y = k * Math.PI / 4 + Math.PI / 8; table.add(foot); }
  }
  // floor
  const floor = shadow(new THREE.Mesh(new THREE.CircleGeometry(30, 48), new THREE.MeshStandardMaterial({ color: 0x45484e, roughness: 1 })), false, true);
  floor.rotation.x = -Math.PI / 2; floor.position.y = -1.56; scene.add(floor);

  // chairs: low-poly leather buckets on chrome stools
  const chairLeather = flat(0x3a2620, { roughness: 0.55 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd8dde3, metalness: 1, roughness: 0.22, flatShading: true });
  function chair() {
    const c = new THREE.Group();
    const seat = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.38, 0.16, 8), chairLeather)); seat.position.y = -0.35; c.add(seat);
    const back = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.42, 0.62, 8, 1, true, Math.PI * 0.42, Math.PI * 1.16), chairLeather));
    back.material = chairLeather.clone(); back.material.side = THREE.DoubleSide; back.position.y = -0.02; c.add(back);
    const pole = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.95, 6), chrome)); pole.position.y = -0.9; c.add(pole);
    const footRing = shadow(new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.025, 4, 10), chrome)); footRing.rotation.x = Math.PI / 2; footRing.position.y = -1.05; c.add(footRing);
    const base = shadow(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.05, 10), chrome)); base.position.y = -1.53; c.add(base);
    return c;
  }

  // ---------- chips ----------
  // Casino "dice" chips: smooth, with eight white inserts around the edge that carry dice pips,
  // a dashed inner ring and a plain centre. The edge and top textures line up insert for insert.
  const CHIP_R = 0.135, CHIP_H = 0.034;
  const chipGeo = new THREE.CylinderGeometry(CHIP_R, CHIP_R, CHIP_H, 40);
  const chipColors = { red: 0xb81f2c, black: 0x1c1c1f, white: 0xefe9dc, green: 0x1d7444 };
  const hex = (col) => '#' + new THREE.Color(col).getHexString();
  const insertCol = (col) => col === chipColors.white ? '#b81f2c' : '#f4efe4';
  const pipCol = (col) => col === chipColors.white ? '#f4efe4' : '#1c1c1f';
  const INSERTS = 8;
  function pips(g, n, size) { // dice face n, centred on the origin
    const d = size * 0.27, r = size * 0.1, at = {
      1: [[0, 0]], 2: [[-d, -d], [d, d]], 3: [[-d, -d], [0, 0], [d, d]], 4: [[-d, -d], [d, -d], [-d, d], [d, d]],
      5: [[-d, -d], [d, -d], [0, 0], [-d, d], [d, d]], 6: [[-d, -d], [d, -d], [-d, 0], [d, 0], [-d, d], [d, d]] }[n];
    for (const [x, y] of at) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
  }
  const chipEdge = {};
  function edgeTex(col) {
    if (chipEdge[col]) return chipEdge[col];
    chipEdge[col] = canvasTex(512, 48, (g, w, h) => {
      g.fillStyle = hex(col); g.fillRect(0, 0, w, h);
      g.fillStyle = insertCol(col);
      for (let i = 0; i < INSERTS; i++) { const cx = (i + 0.5) / INSERTS * w, bw = w / INSERTS * 0.42; g.fillRect(cx - bw / 2, 0, bw, h); }
      const sh = g.createLinearGradient(0, 0, 0, h); // rounded-edge shading
      sh.addColorStop(0, 'rgba(0,0,0,.28)'); sh.addColorStop(.18, 'rgba(0,0,0,0)'); sh.addColorStop(.5, 'rgba(255,255,255,.08)'); sh.addColorStop(.82, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.32)');
      g.fillStyle = sh; g.fillRect(0, 0, w, h);
    });
    return chipEdge[col];
  }
  function chipFace(col, label) {
    return canvasTex(512, 512, (g, w) => {
      const c = w / 2, R = w / 2;
      g.fillStyle = hex(col); g.fillRect(0, 0, w, w);
      // white inserts on the rim, each a dice face
      for (let i = 0; i < INSERTS; i++) {
        const th = (i + 0.5) / INSERTS * Math.PI * 2;
        g.save(); g.translate(c + Math.cos(th) * R * 0.84, c - Math.sin(th) * R * 0.84); g.rotate(-th + Math.PI / 2);
        g.fillStyle = insertCol(col); const bw = R * 0.33, bh = R * 0.3; g.fillRect(-bw / 2, -bh / 2, bw, bh);
        g.fillStyle = pipCol(col); pips(g, (i % 6) + 1, R * 0.24);
        g.restore();
      }
      // dashed inner ring
      g.strokeStyle = insertCol(col); g.lineWidth = R * 0.035; g.setLineDash([R * 0.1, R * 0.07]);
      g.beginPath(); g.arc(c, c, R * 0.62, 0, Math.PI * 2); g.stroke(); g.setLineDash([]);
      // plain centre, slightly domed
      const gr = g.createRadialGradient(c - R * 0.15, c - R * 0.15, R * 0.05, c, c, R * 0.56);
      gr.addColorStop(0, 'rgba(255,255,255,.16)'); gr.addColorStop(1, 'rgba(0,0,0,.14)');
      g.fillStyle = gr; g.beginPath(); g.arc(c, c, R * 0.55, 0, Math.PI * 2); g.fill();
      if (label) {
        g.fillStyle = col === chipColors.white ? '#17120f' : '#f4efe4'; g.textAlign = 'center'; g.textBaseline = 'middle';
        let fs = 92; g.font = `600 ${fs}px "Inter Tight"`;
        while (g.measureText(label).width > R * 0.95 && fs > 34) { fs -= 3; g.font = `600 ${fs}px "Inter Tight"`; }
        g.fillText(label, c, c + 4);
      }
    });
  }
  function chipMats(col, topTex) {
    const side = new THREE.MeshStandardMaterial({ map: edgeTex(col), roughness: 0.42 });
    const top = new THREE.MeshStandardMaterial({ map: topTex || chipFace(col), roughness: 0.42 });
    return [side, top, top];
  }
  const plainChipMats = {}; for (const k in chipColors) plainChipMats[k] = chipMats(chipColors[k]);
  function stack(n, colorName, x, z, y0 = 0.005, topTex = null) {
    const g = new THREE.Group();
    for (let i = 0; i < n; i++) {
      const mats = (i === n - 1 && topTex) ? chipMats(chipColors[colorName], topTex) : plainChipMats[colorName];
      const c = shadow(new THREE.Mesh(chipGeo, mats));
      c.position.set((Math.random() - .5) * 0.012, y0 + CHIP_H / 2 + i * CHIP_H, (Math.random() - .5) * 0.012);
      c.rotation.y = topTex && i === n - 1 ? 0 : Math.random() * Math.PI;
      g.add(c);
    }
    g.position.set(x, 0, z); return g;
  }
  function chipTop(label, col) { return chipFace(col, label); }

  // ---------- cards ----------
  const CW = 0.44, CD = 0.62, CT = 0.009;
  const cardGeo = new THREE.BoxGeometry(CW, CT, CD);
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  const backTex = canvasTex(512, 720, (g, w, h) => {
    g.clearRect(0, 0, w, h); roundRect(g, 0, 0, w, h, 40); g.fillStyle = '#f6f0e4'; g.fill();
    roundRect(g, 22, 22, w - 44, h - 44, 26); g.fillStyle = '#b3202c'; g.fill();
    g.save(); roundRect(g, 22, 22, w - 44, h - 44, 26); g.clip();
    g.strokeStyle = 'rgba(246,240,228,.22)'; g.lineWidth = 3;
    for (let i = -h; i < w + h; i += 26) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i + h, h); g.stroke(); g.beginPath(); g.moveTo(i + h, 0); g.lineTo(i, h); g.stroke(); }
    g.restore();
    g.beginPath(); g.ellipse(w / 2, h / 2, 92, 120, 0, 0, Math.PI * 2); g.fillStyle = '#f6f0e4'; g.fill();
    g.fillStyle = '#b3202c'; g.font = 'italic 600 130px Newsreader'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('N', w / 2, h / 2 + 6);
  });
  function faceTex(rank, title, sub, suit = '♥', color = '#b3243f') {
    return canvasTex(512, 720, (g, w, h) => {
      g.clearRect(0, 0, w, h); roundRect(g, 0, 0, w, h, 40); g.fillStyle = '#f8f3ea'; g.fill();
      roundRect(g, 18, 18, w - 36, h - 36, 28); g.strokeStyle = 'rgba(179,36,63,.25)'; g.lineWidth = 3; g.stroke();
      g.fillStyle = color; g.textAlign = 'center'; g.textBaseline = 'middle';
      const corner = (x, y, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = '600 72px Newsreader'; g.fillText(rank, 0, 0); g.font = '76px serif'; g.fillText(suit, 0, 70); g.restore(); };
      corner(64, 70, 0); corner(w - 64, h - 70, Math.PI);
      g.font = '230px serif'; g.fillText(suit, w / 2, h / 2 - 70);
      g.fillStyle = '#17120f'; let fs = 58; g.font = `500 ${fs}px Newsreader`;
      while (g.measureText(title).width > w - 120 && fs > 30) { fs -= 2; g.font = `500 ${fs}px Newsreader`; }
      g.fillText(title, w / 2, h / 2 + 110);
      g.fillStyle = 'rgba(23,18,15,.6)'; g.font = '500 24px "JetBrains Mono"'; g.fillText(sub, w / 2, h / 2 + 168);
    });
  }
  function demoTex(rank, img) { return picTex({ rank, img, title: 'Demo', sub: 'CLICK TO PLAY →' }); }
  function picTex({ rank, img, title, sub, suit = '♦', color = '#b3243f', tall = false }) {
    return canvasTex(512, 720, (g, w, h) => {
      g.clearRect(0, 0, w, h); roundRect(g, 0, 0, w, h, 40); g.fillStyle = '#f8f3ea'; g.fill();
      roundRect(g, 18, 18, w - 36, h - 36, 28); g.strokeStyle = 'rgba(179,36,63,.25)'; g.lineWidth = 3; g.stroke();
      g.fillStyle = '#b3243f'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = color;
      const corner = (x, y, rot) => { g.save(); g.translate(x, y); g.rotate(rot); g.font = '600 72px Newsreader'; g.fillText(rank, 0, 0); g.font = '76px serif'; g.fillText(suit, 0, 70); g.restore(); };
      corner(64, 70, 0); corner(w - 64, h - 70, Math.PI);
      // the picture, cropped to fill a frame in the middle of the card
      const fx = 112, fw = w - 224, fy = tall ? 150 : 205, fh = tall ? 360 : Math.round(fw / 1.6);
      g.save(); roundRect(g, fx, fy, fw, fh, 16); g.clip();
      g.fillStyle = '#efe7d8'; g.fillRect(fx, fy, fw, fh);
      if (img && img.width) {
        const sc = Math.max(fw / img.width, fh / img.height), dw = img.width * sc, dh = img.height * sc;
        g.drawImage(img, fx + (fw - dw) / 2, fy + (fh - dh) / 2, dw, dh);
      } else {
        g.fillStyle = 'rgba(23,18,15,.45)'; g.font = '500 22px "JetBrains Mono"'; g.fillText('PHOTO COMING SOON', w / 2, fy + fh / 2);
      }
      g.restore();
      roundRect(g, fx, fy, fw, fh, 16); g.strokeStyle = 'rgba(23,18,15,.18)'; g.lineWidth = 2; g.stroke();
      g.fillStyle = '#17120f'; g.font = '500 50px Newsreader'; g.fillText(title, w / 2, tall ? 572 : 540);
      if (sub) { g.fillStyle = color; g.font = '500 24px "JetBrains Mono"'; g.fillText(sub, w / 2, tall ? 622 : 595); }
    });
  }
  const shots = await Promise.all(['lifetracker', 'internscout', 'search', 'cycle', 'robots'].map(n => new Promise(res => {
    const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = 'images/' + n + '.png?v=2';
  })));
  const photos = await Promise.all(['matcha.jpg', 'images/bean-sit.jpg', 'arena.jpg'].map(src => new Promise(res => {
    const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src;
  })));
  const pages = ['lifetracker', 'internscout', 'search', 'cycle', 'robots'].map(n => 'projects/' + n + '.html');

  const backMat = new THREE.MeshStandardMaterial({ map: backTex, roughness: 0.5, transparent: true, alphaTest: 0.5 });
  const edgeMat = flat(0xf3ece0, { roughness: 0.6 });
  function card(front) {
    const fm = new THREE.MeshStandardMaterial({ map: front, roughness: 0.5, transparent: true, alphaTest: 0.5 });
    // box faces: +x, -x, +y (top: back of card), -y (bottom: face), +z, -z
    const m = shadow(new THREE.Mesh(cardGeo, [edgeMat, edgeMat, backMat, fm, edgeMat, edgeMat]));
    const pivot = new THREE.Group(); pivot.add(m); return pivot;
  }

  const projects = [
    ['A', 'LifeTracker', 'SWIFT · MACOS'],
    ['K', 'InternScout', 'C++17 · IMGUI'],
    ['Q', 'Search Explorer', 'C++ · A* · MINIMAX'],
    ['J', 'Cycle', 'C++20 · OFFLINE'],
    ['10', 'Robot Router', 'PYTHON · HACKATHON'],
  ];
  const seatCards = [], demoCards = [], allIns = [];
  const seatChipColors = [['red', 'black', 'green'], ['black', 'white', 'red'], ['green', 'red', 'white'], ['white', 'black', 'green'], ['red', 'green', 'black']];
  for (let k = 0; k < SEATS; k++) {
    const s = seatS(k);
    const cardAt = around(s, -0.62), chairAt = around(s, 1.25), cup = around(s + 0.035, 0.48);
    const face = card(faceTex(...projects[k]));
    const yaw = Math.atan2(-cardAt.nx, -cardAt.nz); // face the seat's player
    face.userData = { seat: new THREE.Vector3(cardAt.x, 0.02, cardAt.z), yaw, href: pages[k] };
    face.position.copy(face.userData.seat); face.rotation.y = yaw;
    table.add(face); seatCards.push(face);
    // the second hole card: the demo (same rank, diamonds), flips just after the first
    const demo = card(demoTex(projects[k][0], shots[k]));
    const side = new THREE.Vector3(-cardAt.nz, 0, cardAt.nx).multiplyScalar(0.5);
    demo.userData = { seat: new THREE.Vector3(cardAt.x + side.x, 0.012, cardAt.z + side.z), yaw: yaw + 0.1, href: pages[k] };
    demo.position.copy(demo.userData.seat); demo.rotation.y = demo.userData.yaw; table.add(demo); demoCards.push(demo);
    // all in: the player's whole stack, shoved toward the pot as you arrive at the seat
    const allIn = new THREE.Group();
    const cols = seatChipColors[k];
    [[-0.15, 0, 11], [0.15, 0, 9], [0, 0.26, 13], [-0.3, 0.26, 7], [0.3, 0.26, 8], [0.0, -0.26, 6]].forEach(([dx, dz, n], i) => {
      allIn.add(stack(n + (k % 3), cols[i % 3], dx, dz));
    });
    const from = around(s - 0.075, -0.32), to = around(s - 0.03, -1.3);
    allIn.userData = { from: new THREE.Vector3(from.x, 0, from.z), to: new THREE.Vector3(to.x, 0, to.z) };
    allIn.rotation.y = yaw; allIn.position.copy(allIn.userData.from); table.add(allIn); allIns.push(allIn);
    // chair and cup holder
    const c = chair(); c.position.set(chairAt.x, 0, chairAt.z); c.rotation.y = Math.atan2(-chairAt.nx, -chairAt.nz); scene.add(c); // local +z faces the table
    const cp = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.02, 8), cupMat); cp.position.set(cup.x, 0.135, cup.z); table.add(cp);
  }

  // dealer: chip tray, deck, dealer button
  const tray = new THREE.Group();
  const trayBox = shadow(new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.5), woodDark)); tray.add(trayBox);
  // rolls of real chips lying on their sides, one roll per slot
  const PER_ROLL = 11, lying = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1);
  ['red', 'black', 'white', 'green', 'red', 'black'].forEach((c, i) => {
    const roll = new THREE.InstancedMesh(chipGeo, plainChipMats[c], PER_ROLL);
    roll.castShadow = true; roll.receiveShadow = true;
    for (let k = 0; k < PER_ROLL; k++) {
      q.setFromEuler(new THREE.Euler(Math.PI / 2, k * 0.7, 0));
      lying.compose(new THREE.Vector3(-0.7 + i * 0.28, 0.04 + CHIP_R * 0.92, -0.17 + k * (CHIP_H + 0.001)), q, one);
      roll.setMatrixAt(k, lying);
    }
    tray.add(roll);
  });
  tray.position.set(0, 0.03, -R + 0.45); table.add(tray);
  for (let i = 0; i < 14; i++) { const d = card(backTex); d.position.set(-1.25, 0.008 + i * CT, -R + 0.62); d.rotation.y = 0.2; table.add(d); }
  // dealer button: a glossy acrylic puck with a rounded rim, printed like a casino button
  const dbTex = canvasTex(1024, 1024, (g, w) => {
    const c = w / 2, R = w / 2;
    g.fillStyle = '#f7f3ea'; g.fillRect(0, 0, w, w);
    const sheen = g.createRadialGradient(c - R * .3, c - R * .35, R * .05, c, c, R);
    sheen.addColorStop(0, '#ffffff'); sheen.addColorStop(1, '#ebe4d6');
    g.fillStyle = sheen; g.beginPath(); g.arc(c, c, R, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#b3202c'; g.lineWidth = R * .045; g.beginPath(); g.arc(c, c, R * .9, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = '#17120f'; g.lineWidth = R * .012; g.beginPath(); g.arc(c, c, R * .84, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(c, c, R * .5, 0, Math.PI * 2); g.stroke();
    // DEALER around the top, DEALER around the bottom (reading the right way up)
    const arcText = (txt, mid, radius, bottom) => {
      g.save(); g.translate(c, c); g.font = `600 ${Math.round(R * .15)}px "Inter Tight"`; g.fillStyle = '#17120f';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const spacing = R * .12, n = txt.length;
      for (let k = 0; k < n; k++) {
        const a = mid + (bottom ? -1 : 1) * (k - (n - 1) / 2) * spacing / radius;
        g.save(); g.rotate(a); g.translate(0, bottom ? radius : -radius);
        g.fillText(txt[k], 0, 0); g.restore();
      }
      g.restore();
    };
    arcText('DEALER', 0, R * .67, false); arcText('DEALER', 0, R * .67, true);
    // the four suits at the sides
    g.font = `${Math.round(R * .14)}px serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    [['♠', -1, '#17120f'], ['♥', 1, '#b3202c']].forEach(([sym, side, col]) => { g.fillStyle = col; g.fillText(sym, c + side * R * .67, c - R * .07); });
    [['♦', -1, '#b3202c'], ['♣', 1, '#17120f']].forEach(([sym, side, col]) => { g.fillStyle = col; g.fillText(sym, c + side * R * .67, c + R * .1); });
    g.fillStyle = '#17120f'; g.font = `italic 600 ${Math.round(R * .62)}px Newsreader`; g.fillText('N', c, c + R * .05);
  });
  const acrylic = new THREE.MeshStandardMaterial({ color: 0xf4efe4, roughness: 0.22, metalness: 0 });
  const BR = 0.22, BH = 0.05;
  const button = new THREE.Group();
  const puck = shadow(new THREE.Mesh(new THREE.CylinderGeometry(BR, BR, BH, 64), [acrylic, new THREE.MeshStandardMaterial({ map: dbTex, roughness: 0.22 }), acrylic]));
  const rimTop = shadow(new THREE.Mesh(new THREE.TorusGeometry(BR - 0.006, 0.012, 10, 64), acrylic)); rimTop.rotation.x = Math.PI / 2; rimTop.position.y = BH / 2 - 0.006;
  const rimBottom = rimTop.clone(); rimBottom.position.y = -BH / 2 + 0.006;
  button.add(puck, rimTop, rimBottom);
  button.position.set(-1.95, 0.03, -0.95); table.add(button);
  const dealerChair = chair(); const dc = around(0, 1.25); dealerChair.position.set(dc.x, 0, dc.z); dealerChair.rotation.y = 0; scene.add(dealerChair);

  // the pot: skill chips, each top chip printed with a skill
  const skills = [
    ['C++', 'red'], ['Swift', 'red'], ['Python', 'red'], ['Java', 'red'], ['JavaScript', 'red'], ['HTML/CSS', 'red'],
    ['SwiftUI', 'black'], ['SDL2', 'black'], ['CMake', 'black'], ['Git', 'black'], ['Xcode', 'black'],
    ['Data structs', 'white'], ['OOP', 'white'], ['A*', 'white'], ['Minimax', 'white'], ['APIs', 'white'],
  ];
  const pot = new THREE.Group();
  skills.forEach(([name, col], i) => {
    const row = i < 8 ? 0 : 1, idx = i % 8;
    const x = -1.05 + idx * 0.3 + row * 0.15, z = -0.12 + row * 0.32;
    pot.add(stack(2 + ((i * 7) % 5), col, x, z, 0.005, chipTop(name, chipColors[col])));
  });
  table.add(pot);

  // ---------- camera stops ----------
  // each stop: camera position, the point it looks at, and how far to slide the view sideways for the text panel
  const look = (k, lift = 0.05) => { const c = seatCards[k].userData.seat; return new THREE.Vector3(c.x * 0.92, lift, c.z * 0.92); };
  function seatCam(k) {
    const a = around(seatS(k), 1.45);
    return new THREE.Vector3(a.x, 1.75, a.z);
  }
  const BOARD_Z = -0.8;
  const RED = '#b3243f', BLACK = '#17120f';
  const boardTex = [
    picTex({ rank: '3', suit: '♦', color: RED, img: photos[0], title: 'Cowdog!', tall: true }),
    picTex({ rank: 'A', suit: '♣', color: BLACK, img: photos[1], title: 'Bean', tall: true }),
    picTex({ rank: '9', suit: '♥', color: RED, img: photos[2], title: 'Concert night', tall: true }),
    faceTex('7', 'Skills', 'C++ · SWIFT · PYTHON · JAVA', '♠', BLACK),
    faceTex('A', 'Get in touch', 'NICOLE.LI.2025@GMAIL.COM', '♠', BLACK),
  ];
  const deckAt = new THREE.Vector3(-1.25, 0.14, -R + 0.62);
  const board = boardTex.map((tex, i) => {
    const c = card(tex);
    c.userData = { slot: new THREE.Vector3(-1.0 + i * 0.5, 0.012, BOARD_Z), dealAt: i < 3 ? 6 : i === 3 ? 7 : 8, order: i < 3 ? i : 0 };
    c.visible = false; table.add(c); return c;
  });

  function makeBean() {
    const g = new THREE.Group();
    const fur = flat(0xe39a55, { roughness: 0.9 }), furLight = flat(0xf0b77a, { roughness: 0.9 });
    const white = flat(0xf5eee4, { roughness: 0.9 }), pink = flat(0xe97fa3, { roughness: 0.5 }), dark = flat(0x1b140f, { roughness: 0.3 });
    const ball = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => { const m = shadow(new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat)); m.position.set(x, y, z); m.scale.set(sx, sy, sz); g.add(m); return m; };
    ball(0.3, fur, 0, 0.3, 0, 1.0, 1.15, 1.05);              // body, sitting
    ball(0.17, white, 0, 0.38, 0.22, 1, 1.25, 0.6);         // white chest
    ball(0.11, fur, -0.13, 0.08, 0.2, 1, 0.7, 1.3); ball(0.11, fur, 0.13, 0.08, 0.2, 1, 0.7, 1.3); // front paws
    ball(0.075, white, -0.13, 0.05, 0.3, 1, 0.7, 1); ball(0.075, white, 0.13, 0.05, 0.3, 1, 0.7, 1);
    const head = ball(0.22, fur, 0, 0.78, 0.07, 1.1, 0.95, 1);
    ball(0.1, furLight, 0, 0.72, 0.24, 1.3, 0.8, 0.7);      // muzzle
    ball(0.025, pink, 0, 0.76, 0.3);                        // nose
    ball(0.035, dark, -0.085, 0.83, 0.24); ball(0.035, dark, 0.085, 0.83, 0.24);  // eyes
    for (const x of [-0.13, 0.13]) {                        // ears
      const ear = shadow(new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.15, 4), fur)); ear.position.set(x, 1.0, 0.04); ear.rotation.z = -x * 1.6; g.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 4), pink); inner.position.set(x * 0.97, 0.99, 0.08); inner.rotation.z = -x * 1.6; g.add(inner);
    }
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.028, 4, 12), pink); collar.position.set(0, 0.6, 0.06); collar.rotation.x = Math.PI / 2 + 0.25; g.add(collar);
    const tag = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.01, 8), flat(0xd6b46a, { metalness: .6, roughness: .3 })); tag.position.set(0, 0.52, 0.22); tag.rotation.x = Math.PI / 2; g.add(tag);
    const tailCurve = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.08, -0.25), new THREE.Vector3(0.25, 0.04, -0.18), new THREE.Vector3(0.36, 0.05, 0.08), new THREE.Vector3(0.3, 0.08, 0.26)]);
    g.add(shadow(new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 8, 0.05, 5), fur)));
    g.userData = { photo: 'images/bean-sit.jpg', cap: 'Bean' };
    return g;
  }
  const bean = makeBean();
  bean.position.set(1.17, 0, -1.4); bean.rotation.y = -0.3; bean.scale.setScalar(0.62);
  table.add(bean);

  const STOPS = [
    { pos: new THREE.Vector3(4.9, 6.6, 8.0), at: new THREE.Vector3(0.2, -0.6, 0), shift: 0.24 },
    ...[0, 1, 2, 3, 4].map(k => ({ pos: seatCam(k), at: look(k), shift: stops[k + 1].dataset.side === 'right' ? -0.25 : 0.25 })),
    { pos: new THREE.Vector3(0.25, 3.0, 2.25), at: new THREE.Vector3(0.1, -0.1, BOARD_Z - 0.1), shift: 0.16 },  // the flop, with Bean
    { pos: new THREE.Vector3(1.4, 2.5, 2.2), at: new THREE.Vector3(0.25, -0.05, -0.35), shift: -0.24 },     // the turn, over the pot
    { pos: new THREE.Vector3(0.2, 3.6, 2.2), at: new THREE.Vector3(0, -0.15, BOARD_Z + 0.15), shift: 0.2 }, // the river: the whole board
  ];
  // interpolate around the table (by angle) so the camera circles instead of cutting through it
  const cyl = (v) => ({ a: Math.atan2(v.z, v.x), r: Math.hypot(v.x, v.z), y: v.y });
  const camPos = new THREE.Vector3(), camAt = new THREE.Vector3();
  const ease = (t) => t * t * (3 - 2 * t);
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  let shift = 0;
  function cameraAt(p) {
    const i = Math.min(N - 2, Math.floor(p)), t = p - i;
    const e = ease(clamp((t - 0.22) / 0.56)); // rest at each stop while its panel is solid
    const A = STOPS[i], B = STOPS[i + 1];
    const ca = cyl(A.pos), cb = cyl(B.pos);
    let da = cb.a - ca.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    const ang = ca.a + da * e, rad = ca.r + (cb.r - ca.r) * e;
    const hop = Math.sin(e * Math.PI) * 0.9; // rise a little while moving between seats
    camPos.set(Math.cos(ang) * rad, A.pos.y + (B.pos.y - A.pos.y) * e + hop, Math.sin(ang) * rad);
    camAt.lerpVectors(A.at, B.at, e);
    shift = A.shift + (B.shift - A.shift) * e;
  }

  // ---------- page wiring ----------
  const scroller = document.getElementById('scroller');
  const rail = document.getElementById('rail');
  stops.forEach((st, i) => {
    const b = document.createElement('button'); b.type = 'button';
    b.innerHTML = '<span>' + st.dataset.name + '</span><i></i>'; b.setAttribute('aria-label', 'Go to ' + st.dataset.name);
    b.addEventListener('click', () => goTo(i)); rail.appendChild(b);
  });
  const railBtns = Array.prototype.slice.call(rail.children);
  function stopTop(i) { return i * innerHeight; }
  function goTo(i) { scrollTo({ top: stopTop(i), behavior: 'smooth' }); }
  document.querySelectorAll('[data-stop]').forEach(a => a.addEventListener('click', (e) => { e.preventDefault(); goTo(+a.dataset.stop); }));
  if (location.hash) { const idx = stops.findIndex(s => '#' + s.id === location.hash); if (idx > 0) requestAnimationFrame(() => scrollTo(0, stopTop(idx))); }

  function size() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h; camera.fov = w / h < 0.8 ? 58 : 38; camera.updateProjectionMatrix();
    scroller.style.height = ((N - 1) * h + h) + 'px';

  }
  size(); addEventListener('resize', size);

  // settle: when scrolling stops close to a stop, glide the rest of the way so its panel is fully shown
  let settleTimer = 0, settling = false;
  addEventListener('scroll', () => {
    if (settling) return;
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      const p = scrollY / innerHeight, near = Math.round(p), d = Math.abs(p - near);
      if (d > 0.01 && d < 0.28) {
        settling = true; scrollTo({ top: near * innerHeight, behavior: 'smooth' });
        setTimeout(() => { settling = false; }, 700);
      }
    }, 160);
  }, { passive: true });

  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  // ---------- easter eggs ----------
  // Click the dealer button and it flips like a coin. Five flips in a row (or the Konami code) rains chips.
  button.userData = { egg: 'button' };
  let flip = null, taps = 0, tapTimer = 0;
  function flipButton() {
    flip = { t0: performance.now(), dur: 950, turns: 3 + Math.floor(Math.random() * 2) };
    taps++; clearTimeout(tapTimer); tapTimer = setTimeout(() => { taps = 0; }, 1800);
    if (taps >= 5) { taps = 0; jackpot(); }
  }
  const rain = [], rainKinds = ['red', 'black', 'white', 'green'];
  const onFelt = (x, z) => Math.abs(x) <= HALF ? Math.abs(z) < R - 0.12 : Math.hypot(Math.abs(x) - HALF, z) < R - 0.12;
  function jackpot() {
    const now = performance.now();
    for (let i = 0; i < 90; i++) {
      const c = shadow(new THREE.Mesh(chipGeo, plainChipMats[rainKinds[i % 4]]));
      c.position.set((Math.random() - 0.5) * 2 * (HALF + R * 0.8), 2.5 + Math.random() * 4.5, (Math.random() - 0.5) * 2 * R * 0.85);
      c.rotation.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
      const land = onFelt(c.position.x, c.position.z) ? 0.02 + CHIP_H / 2 + Math.random() * 0.004 : -1.53;
      c.userData = { vy: 0, land, spin: new THREE.Vector3((Math.random() - .5) * 9, (Math.random() - .5) * 9, (Math.random() - .5) * 9), landed: false, born: now };
      table.add(c); rain.push(c);
    }
    toast('Jackpot ♠');
  }
  function toast(text) {
    const t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); t.textContent = text; document.body.appendChild(t);
    setTimeout(() => t.classList.add('out'), 1900); setTimeout(() => t.remove(), 2500);
  }
  const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
  let kpos = 0;
  addEventListener('keydown', (e) => {
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    kpos = k === KONAMI[kpos] ? kpos + 1 : (k === KONAMI[0] ? 1 : 0);
    if (kpos === KONAMI.length) { kpos = 0; jackpot(); }
  });
  function eggs(now, dt) {
    if (flip) {
      const t = (now - flip.t0) / flip.dur;
      if (t >= 1) { button.rotation.x = 0; button.position.y = 0.03; flip = null; }
      else { button.rotation.x = ease(t) * flip.turns * Math.PI * 2; button.position.y = 0.03 + Math.sin(t * Math.PI) * 0.55; }
    }
    for (let i = rain.length - 1; i >= 0; i--) {
      const c = rain[i], u = c.userData, age = (now - u.born) / 1000;
      if (!u.landed) {
        u.vy -= 9.8 * dt; c.position.y += u.vy * dt;
        c.rotation.x += u.spin.x * dt; c.rotation.y += u.spin.y * dt; c.rotation.z += u.spin.z * dt;
        if (c.position.y <= u.land) { c.position.y = u.land; c.rotation.x = 0; c.rotation.z = 0; u.landed = true; }
      }
      if (age > 6) { const k = Math.max(0, 1 - (age - 6) / 0.6); c.scale.setScalar(k); if (k === 0) { table.remove(c); rain.splice(i, 1); } }
    }
  }

  const clickable = seatCards.concat(demoCards, [bean, button]);
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const h = ray.intersectObjects(clickable, true)[0];
    let o = h && h.object; while (o && !(o.userData && (o.userData.href || o.userData.photo || o.userData.egg))) o = o.parent;
    return o;
  }
  canvas.addEventListener('pointermove', (e) => { canvas.classList.toggle('hot', !!hit(e)); });
  canvas.addEventListener('click', (e) => { const o = hit(e); if (!o) return; if (o.userData.egg) flipButton(); else if (o.userData.photo) openPhoto(o.userData.photo, o.userData.cap); else location.href = o.userData.href; });

  let target = 0, cur = scrollY / innerHeight, last = performance.now(), current = -1;
  const footer = document.querySelector('footer.foot');
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    target = clamp(scrollY / innerHeight, 0, N - 1);
    cur += (target - cur) * (1 - Math.pow(1 - 0.12, dt * 60));
    if (Math.abs(target - cur) < 0.0005) cur = target;

    cameraAt(cur);
    const narrow = innerWidth < 761;
    // keep the camera far enough back on tall phone screens
    if (narrow) camPos.sub(camAt).multiplyScalar(1.25).add(camAt);
    camera.position.copy(camPos); camera.lookAt(camAt);
    const w = innerWidth, h = innerHeight;
    if (narrow) camera.setViewOffset(w, h, 0, h * 0.16, w, h); else camera.setViewOffset(w, h, -w * shift, 0, w, h);

    bean.rotation.y = -0.3 + Math.sin(now / 1400) * 0.06;
    eggs(now, dt);
    // seat cards flip face up as you arrive
    seatCards.forEach((c, k) => {
      const t = clamp((cur - (k + 1) + 0.75) / 0.55);
      c.position.copy(c.userData.seat); c.position.y += Math.sin(t * Math.PI) * 0.3;
      c.rotation.z = Math.PI * ease(t);
    });
    // the board: each card slides off the deck to its slot, then turns over
    board.forEach((c) => {
      const u = c.userData, t0 = u.dealAt - 1.0 + u.order * 0.1;   // finished by ~0.2 before the stop
      const slide = ease(clamp((cur - t0) / 0.35)), turn = ease(clamp((cur - t0 - 0.3) / 0.3));
      c.visible = cur > t0;
      c.position.lerpVectors(deckAt, u.slot, slide); c.position.y += Math.sin(slide * Math.PI) * 0.25 + Math.sin(turn * Math.PI) * 0.18;
      c.rotation.y = 0.2 * (1 - slide) + Math.PI * slide;
      c.rotation.z = Math.PI * turn;
    });
    demoCards.forEach((c, k) => {
      const stop = k + 1, t = clamp((cur - stop + 0.6) / 0.55);
      c.rotation.z = Math.PI * ease(t);
      c.position.copy(c.userData.seat); c.position.y += Math.sin(t * Math.PI) * 0.3;
    });
    allIns.forEach((g, k) => {
      const t = ease(clamp((cur - (k + 1) + 0.95) / 0.6));
      g.position.lerpVectors(g.userData.from, g.userData.to, t);
      g.position.y = Math.sin(t * Math.PI) * 0.04; // a little skid
    });

    // panels
    const near = Math.round(cur);
    stops.forEach((st, i) => {
      const a = clamp((0.42 - Math.abs(cur - i)) / 0.17); // solid within a quarter screen of the stop
      st.style.opacity = a.toFixed(3); st.style.setProperty('--a', a.toFixed(3));
      st.classList.toggle('on', a > 0.01); st.classList.toggle('live', a > 0.6);
    });
    if (near !== current) { current = near; railBtns.forEach((b, i) => b.setAttribute('aria-current', i === near ? 'true' : 'false')); }
    footer.style.setProperty('--fa', clamp((cur - (N - 1.3)) / 0.3).toFixed(2));

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame((t) => { last = t; frame(t); loading.classList.add('done'); setTimeout(() => loading.hidden = true, 700); });
}
