/* Menü und Farbschema: gemeinsam für index.html, schrift.html und tropfen.html */
/* ------------------------------------------------------------
   Menü-Inhalt: hier pflegen, Desktop und Handy nutzen beide das
   ------------------------------------------------------------ */
// Mit items öffnet der Punkt ein Untermenü (Tropfen), ohne items führt er direkt zum ziel
const MENU = [
  { label: 'Projekte', ziel: '#projekte', items: [['Alle', '#projektliste', 'alle'], ['3D-Druck', '#projektliste', '3d'], ['Webdesign', '#projektliste', 'web']] },
  { label: 'Doku', ziel: 'schrift.html', items: [['Schrift', 'schrift.html'], ['Farben', 'farben.html'], ['Tropfen-Navbar', 'tropfen.html']] },
  { label: 'Über mich', ziel: '#ueber' },
];
// Anker gehören zur Startseite. Von einer anderen Seite aus führt der Weg über index.html, das Thema steht dann in der Adresse
if (!document.getElementById('projekte')) MENU.forEach(m => {
  const hin = (h, thema) => h[0] === '#' ? 'index.html' + (thema ? '?thema=' + thema : '') + h : h;
  m.ziel = hin(m.ziel);
  m.items?.forEach(i => { i[1] = hin(i[1], i[2]); });
});
const hier = h => h === location.pathname.split('/').pop() ? ' aria-current="page"' : '';   // markiert die Seite, auf der man gerade ist
const filtern = f => { if (f && typeof setFilter === 'function') setFilter(f); };
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------- Farbschema ---------------- */
const root = document.documentElement;
function applyTheme(t) { if (t) root.dataset.theme = t; else root.removeAttribute('data-theme'); }
try { applyTheme(localStorage.getItem('theme-site')); } catch (e) {}
document.getElementById('theme-btn').addEventListener('click', () => {
  const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const next = dark ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem('theme-site', next); } catch (e) {}
});

/* ---------------- Navbar Desktop ---------------- */
(() => {
  const layer = document.getElementById('nav-goo'), panel = document.getElementById('nav-panel');
  const sub = document.getElementById('nav-sub'), itemsBox = document.getElementById('nav-items');
  const bp = document.getElementById('nav-bar-path'), pp = document.getElementById('nav-panel-path');
  const N_ITEMS = MENU.length, cx = i => i * (520 / N_ITEMS) + 520 / N_ITEMS / 2;

  const btns = MENU.map((m, i) => {
    const b = document.createElement(m.items ? 'button' : 'a');
    b.textContent = m.label;
    if (m.items) { b.setAttribute('aria-expanded', 'false'); b.setAttribute('aria-controls', 'nav-sub'); }
    else b.href = m.ziel;
    itemsBox.appendChild(b);
    return b;
  });
  const drips = btns.map((b, i) => {
    if (!MENU[i].items) return null;   // sonst schaut der ruhende Tropfen heraus, wenn sich die Leiste zusammenzieht
    const neck = document.createElement('div'), blob = document.createElement('div');
    neck.className = 'nav-fill nav-neck'; neck.style.left = (cx(i) - 12) + 'px';
    blob.className = 'nav-fill nav-blob'; blob.style.left = (cx(i) - 24) + 'px';
    layer.insertBefore(neck, panel); layer.insertBefore(blob, panel);
    return { neck, blob };
  });

  function go(el, frames, opts) {
    const cur = getComputedStyle(el).transform;
    if (el._a) el._a.cancel();
    el.style.transform = frames[frames.length - 1].transform;
    el._a = el.animate([{ transform: cur === 'none' ? 'none' : cur }, ...frames], reduce ? { duration: 1 } : opts);
  }

  function splash(x, y) {
    if (reduce) return;
    for (let k = 0; k < 8; k++) {
      const d = document.createElement('div'), s = 32 + Math.random() * 14;
      d.className = 'nav-fill nav-drop';
      Object.assign(d.style, { width: s + 'px', height: s + 'px', left: (x - s / 2) + 'px', top: (y - s / 2) + 'px' });
      layer.appendChild(d);
      const a = (-30 + k * 34 + Math.random() * 20) * Math.PI / 180, r = 130 + Math.random() * 60;
      d.animate([
        { transform: 'translate(0,0) scale(.6)' },
        { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r}px) scale(1)`, offset: .55 },
        { transform: `translate(${Math.cos(a) * r * 1.15}px,${Math.sin(a) * r * 1.15}px) scale(.4)` }
      ], { duration: 650 + Math.random() * 250, easing: 'cubic-bezier(.15,.8,.3,1)' }).onfinish = () => d.remove();
    }
  }

  /* Leiste mit Federphysik: wird neben dem Tropfen schmaler, bei einem direkten Link zieht sie sich von oben und unten gleich weit zusammen */
  const tgt = MENU.map(() => 0), val = MENU.map(() => 0), vel = MENU.map(() => 0), stiff = MENU.map(() => 170);
  const pull = (i, t, k, kick) => { tgt[i] = t; stiff[i] = k; vel[i] += reduce ? 0 : (kick || 0); };
  function drawBar() {
    let top = '', bot = [];
    for (let x = 0; x <= 520; x += 2) {
      const e = x < 28 ? 28 - x : x > 492 ? x - 492 : 0, h = Math.sqrt(Math.max(0, 784 - e * e));
      let t = 0, g = 0;
      for (let i = 0; i < N_ITEMS; i++) { const u = x - cx(i); if (!MENU[i].items) g += val[i] * Math.exp(-u * u / 3200) * h / 28; else t += val[i] * 1.4 * Math.exp(-u * u / 2500) * (1 - Math.exp(-u * u / 256)); }
      let y1 = 48 - h + .35 * t - g, y2 = 48 + h - t + g;
      if (y1 > y2) y1 = y2 = (y1 + y2) / 2;
      top += (x ? 'L' : 'M') + x + ' ' + y1.toFixed(1);
      bot.push('L' + x + ' ' + y2.toFixed(1));
    }
    bp.setAttribute('d', top + bot.reverse().join('') + 'Z');
  }

  /* Untermenü als wabernder Klecks */
  let panelLive = false, PH = 150;
  function drawPanel(t) {
    if (reduce) t = 0;
    const W = 110, B = PH / 2, ox = 130, oy = 10 + B, n = 2.3, N = 96, pts = [];
    const hang = [[-48, 20 + 12 * Math.sin(t * 1.3)], [30, 28 + 16 * Math.sin(t * .9 + 2)], [-8, 12 + 8 * Math.sin(t * 1.7 + 4)]];
    for (let k = 0; k < N; k++) {
      const th = k / N * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      let x = W * Math.sign(c) * Math.pow(Math.abs(c), 2 / n), y = B * Math.sign(s) * Math.pow(Math.abs(s), 2 / n);
      const w = 3.5 * Math.sin(3 * th + t * 1.4) + 2.5 * Math.sin(5 * th - t * 1.1) + 1.5 * Math.sin(2 * th + t * .7);
      x += c * w; y += s * w;
      if (s > 0) for (const [dx, L] of hang) y += L * Math.exp(-(((x - dx) / 11) ** 2)) * s;
      pts.push([x + ox, y + oy]);
    }
    const m = (a, b) => ((a[0] + b[0]) / 2).toFixed(1) + ' ' + ((a[1] + b[1]) / 2).toFixed(1);
    let d = 'M' + m(pts[N - 1], pts[0]);
    for (let k = 0; k < N; k++) { const p = pts[k], q = pts[(k + 1) % N]; d += 'Q' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ' ' + m(p, q); }
    pp.setAttribute('d', d + 'Z');
  }

  let last = performance.now();
  function tick(now) {
    const dt = Math.min(.032, (now - last) / 1000); last = now;
    let moving = false;
    for (let i = 0; i < N_ITEMS; i++) {
      const k = stiff[i], a = k * (tgt[i] - val[i]) - 2 * .45 * Math.sqrt(k) * vel[i];
      vel[i] += a * dt; val[i] += vel[i] * dt;
      if (Math.abs(vel[i]) > .02 || Math.abs(tgt[i] - val[i]) > .02) moving = true;
    }
    if (moving) drawBar();
    if (panelLive) drawPanel(now / 1000);
    requestAnimationFrame(tick);
  }
  drawBar(); requestAnimationFrame(tick);

  let open = -1, busy = false, hover = -1;
  function rest(i, kick) {
    const h = hover === i;
    pull(i, h ? 7 : 0, 170, kick || -30);
    go(drips[i].blob, [{ transform: `translateY(${h ? 22 : 0}px) scale(1)` }], { duration: 450, easing: 'cubic-bezier(.3,1.6,.5,1)' });
    go(drips[i].neck, [{ transform: `scaleY(${h ? .32 : 0})` }], { duration: 380, easing: 'cubic-bezier(.4,0,.2,1)' });
  }
  function close(cb) {
    const i = open; open = -1;
    sub.classList.remove('on'); btns[i].setAttribute('aria-expanded', 'false');
    go(panel, [{ transform: 'scale(1.05,.9)', offset: .3 }, { transform: 'scale(0)' }], { duration: 240, easing: 'ease-in' });
    setTimeout(() => rest(i, -110), 140);
    setTimeout(() => { if (open < 0) panelLive = false; }, 260);
    setTimeout(cb || (() => {}), 480);
  }
  function show(i) {
    open = i; const x = cx(i), { blob, neck } = drips[i];
    btns[i].setAttribute('aria-expanded', 'true');
    pull(i, 13, 200, 110);
    go(neck, [{ transform: 'scaleY(1)' }], { duration: 220, easing: 'cubic-bezier(.7,0,.9,.6)' });
    go(blob, [{ transform: 'translateY(55px) scale(.75,1.4)', offset: .55 }, { transform: 'translateY(98px) scale(1.6,.55)', offset: .8 }, { transform: 'translateY(88px) scale(1)' }], { duration: 320, easing: 'cubic-bezier(.6,0,.8,.8)' });
    panel.style.left = (x - 130) + 'px'; sub.style.left = (x - 110) + 'px';
    PH = MENU[i].items.length * 38 + 56; panelLive = true; drawPanel(performance.now() / 1000);
    sub.innerHTML = '';
    MENU[i].items.forEach(([label, href, filter]) => {
      const a = document.createElement('a');
      a.textContent = label; a.href = href;
      if (hier(href)) a.setAttribute('aria-current', 'page');
      a.addEventListener('click', () => { filtern(filter); toggle(open); });
      sub.appendChild(a);
    });
    setTimeout(() => {
      splash(x, 138);
      go(panel, [{ transform: 'scale(.2,.08)', offset: 0 }, { transform: 'scale(1.18,.78)', offset: .4 }, { transform: 'scale(.94,1.07)', offset: .7 }, { transform: 'scale(1)' }], { duration: 560, easing: 'cubic-bezier(.2,.9,.3,1)' });
    }, reduce ? 0 : 230);
    setTimeout(() => sub.classList.add('on'), reduce ? 0 : 400);
    setTimeout(() => busy = false, reduce ? 0 : 480);
  }
  function toggle(i) {
    if (busy || i < 0) return; busy = true;
    if (open === i) close(() => busy = false);
    else if (open >= 0) close(() => show(i));
    else show(i);
  }

  /* Position der Leiste beobachten: unten -> Tropfen nach oben, oben klebend -> nach unten */
  const dock = document.querySelector('.nav-dock');
  function updateDock() {
    const r = dock.getBoundingClientRect();
    dock.classList.toggle('stuck', r.top <= 1);
    const up = r.top + r.height / 2 > innerHeight * 0.6;
    if (up !== dock.classList.contains('up')) {
      if (open >= 0 && !busy) toggle(open);
      dock.classList.toggle('up', up);
    }
  }
  addEventListener('scroll', updateDock, { passive: true });
  addEventListener('resize', updateDock);
  updateDock();

  btns.forEach((b, i) => {
    if (!MENU[i].items) {   // direkter Link: kein Tropfen, die Leiste zieht sich zusammen. Ein Klick schließt nur ein offenes Untermenü
      b.addEventListener('mouseenter', () => pull(i, -9, 120));
      b.addEventListener('mouseleave', () => pull(i, 0, 120));
      b.addEventListener('click', () => toggle(open));
      return;
    }
    b.addEventListener('mouseenter', () => {
      hover = i;
      if (open !== i) {
        pull(i, 7, 40);
        go(drips[i].blob, [{ transform: 'translateY(22px) scale(1)' }], { duration: 900, easing: 'cubic-bezier(.3,.6,.4,1)' });
        go(drips[i].neck, [{ transform: 'scaleY(.32)' }], { duration: 900, easing: 'cubic-bezier(.3,.6,.4,1)' });
      }
    });
    b.addEventListener('mouseleave', () => { hover = -1; if (open !== i) rest(i); });
    b.addEventListener('click', () => toggle(i));
  });
  document.addEventListener('click', e => { if (open >= 0 && !e.target.closest('.nav-items, .nav-sub')) toggle(open); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && open >= 0) { const i = open; toggle(i); btns[i].focus(); } });
})();

/* ---------------- Navbar Handy: Klecks ----------------
   Bewusst ohne Filter, Schatten und Hintergrund-Unschärfe: Über den ganzen Bildschirm kostet das am Handy zu viel und ruckelt */
(() => {
  const btn = document.getElementById('mnav-btn'), menu = document.getElementById('mnav'), list = document.getElementById('mnav-list');
  const path = document.getElementById('mnav-path'), sats = document.getElementById('mnav-sats');
  list.innerHTML = MENU.map(m =>
    `<div><h2><a href="${m.ziel}">${m.label}</a></h2>${m.items ? `<div class="subs">${m.items.map(([l, h, f]) => `<a href="${h}"${f ? ` data-filter="${f}"` : ''}${hier(h)}>${l}</a>`).join('')}</div>` : ''}</div>`
  ).join('');

  // kleine Spritzer rund um den Klecks: Winkel, Abstand, Radius
  const SAT = [[-2.6, 1.07, 7], [-2.1, 1.05, 4], [-1.2, 1.06, 9], [-0.5, 1.08, 5], [0.35, 1.05, 6], [1.3, 1.07, 8], [2.0, 1.05, 4], [2.75, 1.08, 6]];
  sats.innerHTML = SAT.map(() => '<circle r="0"/>').join('');
  const dots = [...sats.children];
  const glob = document.getElementById('mnav-glob'), dropBox = document.getElementById('mnav-drops');

  const N = 72, MARGIN = 16, EXP = 4.2, FLY = 230, SPLAT = 680;
  let p = 0, ox = 0, oy = 0, r0 = 26, splash = 0, pull = 0, phi = [0, 0], drops = [];
  const CLOSE = 620;
  let phase = 'idle', t0 = 0, from = 0, raf = 0, isOpen = false;
  const easeOutBack = x => 1 + 2.2 * (x - 1) ** 3 + 1.2 * (x - 1) ** 2;
  const easeOut = x => 1 - (1 - x) ** 3;
  const easeIn = x => x * x * (2.4 * x - 1.4);
  const sgnPow = (v, e) => Math.sign(v) * Math.abs(v) ** e;
  let knopf = [0, 0, 26], zuletzt = 0;                             // Mitte und Radius des Knopfs, einmal gemessen statt in jedem Bild
  const messen = () => { const b = btn.getBoundingClientRect(); knopf = [b.left + b.width / 2, b.top + b.height / 2, btn.offsetWidth / 2]; };
  addEventListener('resize', () => { if (phase !== 'idle') messen(); });

  function shape(time) {
    const W = innerWidth, H = innerHeight, e = Math.max(p, 0), k = Math.min(e, 1);
    const cx = ox + (W / 2 - ox) * k, cy = oy + (H / 2 - oy) * k;
    const A = r0 + (W / 2 - MARGIN - r0) * e, B = r0 + (H / 2 - MARGIN - r0) * e;
    const ex = 2 / (2 + (EXP - 2) * k);                           // Kreis -> abgerundetes Rechteck
    const amp = reduce ? 0 : 7 + 18 * Math.sin(Math.PI * k) * (1 - k * 0.6);
    const lump = 14 * k, spike = reduce ? 0 : 70 * splash;        // feste Beulen + Spritzzacken beim Aufklatschen
    const pts = [];
    const [bx, by] = knopf, dl = Math.hypot(bx - cx, by - cy) || 1, dx = (bx - cx) / dl, dy = (by - cy) / dl;
    for (let i = 0; i < N; i++) {
      const th = i / N * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
      const w = amp * (0.55 * Math.sin(3 * th + 1.3 * time) + 0.3 * Math.sin(5 * th - 0.9 * time + 1) + 0.15 * Math.sin(9 * th + 2.1 * time))
        + lump * (Math.sin(2 * th + 0.7) * 0.6 + Math.sin(7 * th + 2.3) * 0.5 + Math.sin(11 * th + 0.4) * 0.25) - lump * 0.6
        + spike * (Math.max(0, Math.sin(9 * th + phi[0])) ** 4 + 0.6 * Math.max(0, Math.sin(14 * th + phi[1])) ** 6);
      const x = A * sgnPow(c, ex), y = B * sgnPow(s, ex), len = Math.hypot(x, y) || 1;
      const al = Math.max(0, (x * dx + y * dy) / len), tongue = pull * dl * 0.55 * al ** 3;   // Zunge Richtung Knopf
      pts.push([cx + x * (1 + w / len) + dx * tongue, cy + y * (1 + w / len) + dy * tongue]);
    }
    let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
    for (let i = 0; i < N; i++) {           // Catmull-Rom -> Bezier, ergibt eine weiche Kante
      const p0 = pts[(i - 1 + N) % N], p1 = pts[i], p2 = pts[(i + 1) % N], p3 = pts[(i + 2) % N];
      d += `C${(p1[0] + (p2[0] - p0[0]) / 6).toFixed(1)},${(p1[1] + (p2[1] - p0[1]) / 6).toFixed(1)} ${(p2[0] - (p3[0] - p1[0]) / 6).toFixed(1)},${(p2[1] - (p3[1] - p1[1]) / 6).toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
    }
    path.setAttribute('d', d);
    const sp = Math.max(0, Math.min(1, (e - 0.7) / 0.3));
    dots.forEach((dot, j) => {
      const [th, f, r] = SAT[j], c = Math.cos(th), s = Math.sin(th);
      const wob = reduce ? 0 : Math.sin(time * 1.7 + j) * 2;
      dot.setAttribute('cx', (cx + A * sgnPow(c, ex) * f + c * (MARGIN * 0.2 + wob)).toFixed(1));
      dot.setAttribute('cy', (cy + B * sgnPow(s, ex) * f + s * (MARGIN * 0.2 + wob)).toFixed(1));
      dot.setAttribute('r', (r * sp).toFixed(1));
    });
    return [A, B];
  }

  // Tropfen, die beim Aufklatschen nach außen fliegen
  function spawnDrops() {
    const W = innerWidth, H = innerHeight, A = W / 2 - MARGIN, B = H / 2 - MARGIN;
    dropBox.innerHTML = '';
    drops = Array.from({ length: 14 }, (_, i) => {
      const a = i / 14 * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
      const edge = Math.hypot(A * Math.cos(a), B * Math.sin(a));
      const el = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dropBox.appendChild(el);
      return { el, a, dist: edge * (0.75 + Math.random() * 0.5), r: 11 + Math.random() * 9, dur: 380 + Math.random() * 260 };
    });
  }

  function frame(now) {
    if (phase === 'open' && now - zuletzt < 30) { raf = requestAnimationFrame(frame); return; }   // offen wabert er nur langsam, da reichen 30 Bilder
    zuletzt = now;
    const W = innerWidth, H = innerHeight, t = now - t0;
    if (phase === 'opening') {
      if (t < FLY) {                         // Klumpen schießt aus dem Knopf zur Mitte
        const q = t / FLY, m = q * q * (3 - 2 * q);
        const [bx, by, br] = knopf;
        ox = bx; oy = by; r0 = br; p = 0; splash = 0;
        const gx = bx + (W / 2 - bx) * m, gy = by + (H / 2 - by) * m, gr = br + 24 * q, st = Math.sin(Math.PI * q);
        const ang = Math.atan2(H / 2 - by, W / 2 - bx) * 180 / Math.PI;
        glob.setAttribute('cx', gx.toFixed(1)); glob.setAttribute('cy', gy.toFixed(1));
        glob.setAttribute('rx', (gr * (1 + 0.7 * st)).toFixed(1)); glob.setAttribute('ry', (gr * (1 - 0.3 * st)).toFixed(1));
        glob.setAttribute('transform', `rotate(${ang.toFixed(1)} ${gx.toFixed(1)} ${gy.toFixed(1)})`);
      } else {                               // Platsch: Klecks spritzt in der Mitte auseinander
        if (!drops.length) { ox = W / 2; oy = H / 2; r0 = 50; spawnDrops(); glob.setAttribute('rx', 0); glob.setAttribute('ry', 0); }
        const s = (t - FLY) / SPLAT;
        p = easeOutBack(Math.min(s, 1));
        splash = Math.max(0, 1 - s * 1.5) ** 1.5;
        drops.forEach(d => {
          const q = Math.min(1, (t - FLY) / d.dur), m = easeOut(q);
          d.el.setAttribute('cx', (W / 2 + Math.cos(d.a) * (40 + d.dist * m)).toFixed(1));
          d.el.setAttribute('cy', (H / 2 + Math.sin(d.a) * (40 + d.dist * m)).toFixed(1));
          d.el.setAttribute('r', (d.r * (1 - q * q)).toFixed(1));
        });
        if (s >= 1) { phase = 'open'; dropBox.innerHTML = ''; drops = []; p = 1; splash = 0; }
      }
    } else if (phase === 'closing') {        // fließt in den Knopf zurück
      const x = Math.min(1, t / CLOSE), [bx, by, br] = knopf;
      const m = x * x * (3 - 2 * x);
      p = from * (1 - m) ** 1.4;
      pull = reduce ? 0 : Math.sin(Math.PI * Math.min(1, x * 1.15)) * (1 - x * 0.3);
      drops.forEach((d, i) => {               // Nachzügler werden hinterhergezogen
        const q = Math.max(0, Math.min(1, (x - d.lag) / (1 - d.lag))), e2 = q * q;
        d.el.setAttribute('cx', (d.x + (bx - d.x) * e2).toFixed(1));
        d.el.setAttribute('cy', (d.y + (by - d.y) * e2).toFixed(1));
        d.el.setAttribute('r', (q >= 1 ? 0 : d.r * (1 - 0.5 * q)).toFixed(1));
      });
      if (x >= 1) {
        p = 0; pull = 0; shape(now / 1000);
        dropBox.innerHTML = ''; drops = [];
        menu.classList.remove('live'); phase = 'idle'; raf = 0;
        if (!reduce) btn.animate([{ scale: 1 }, { scale: 1.18, offset: 0.35 }, { scale: 0.94, offset: 0.7 }, { scale: 1 }], { duration: 380, easing: 'ease-out' });
        return;
      }
    }
    shape(now / 1000);
    raf = requestAnimationFrame(frame);
  }

  function set(open) {
    if (open === isOpen) return;
    isOpen = open;
    menu.classList.add('live');
    menu.classList.toggle('open', open);
    btn.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
    t0 = performance.now(); messen();
    if (open) {
      if (reduce) { phase = 'open'; ox = innerWidth / 2; oy = innerHeight / 2; p = 1; }
      else {
        phase = 'opening'; p = 0; pull = 0; drops = []; dropBox.innerHTML = '';
        phi = [Math.random() * 6.28, Math.random() * 6.28];
        btn.animate([{ scale: 1 }, { scale: 0.78, offset: 0.3 }, { scale: 1.12, offset: 0.65 }, { scale: 1 }], { duration: 420, easing: 'ease-out' });
      }
    } else {
      dropBox.innerHTML = ''; drops = []; glob.setAttribute('rx', 0); glob.setAttribute('ry', 0); splash = 0;
      const [bx, by, br] = knopf, W = innerWidth, H = innerHeight;
      ox = bx; oy = by; r0 = br;             // zieht sich zurück in den Knopf
      from = Math.max(Math.min(p, 1), 0.001); phase = 'closing';
      if (reduce) t0 -= CLOSE * 2;
      else {
        drops = [[-0.55, -0.35], [0.3, -0.5], [-0.35, 0.25], [0.45, 0.15], [-0.1, -0.7]].map(([fx, fy], i) => {
          const el = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
          dropBox.appendChild(el);
          return { el, x: W / 2 + fx * W * 0.42, y: H / 2 + fy * H * 0.42, r: 12 + (i % 3) * 4, lag: 0.15 + i * 0.1 };
        });
      }
    }
    if (!raf) raf = requestAnimationFrame(frame);
  }

  btn.addEventListener('click', () => set(!isOpen));
  document.getElementById('mnav-veil').addEventListener('click', () => set(false));
  document.getElementById('mnav-theme').addEventListener('click', () => document.getElementById('theme-btn').click());
  list.addEventListener('click', e => {
    const a = e.target.closest('a'); if (!a) return;
    filtern(a.dataset.filter);
    set(false);
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
})();
