/* Explosionsansicht: Ein 3D-Druck setzt sich beim Scrollen aus seinen Einzelteilen zusammen.
   Reines WebGL, ohne Bibliothek. Einbinden:
     <div class="explo" data-modell="modelle/lichtschwert"> … </div>
   Geladen werden <modell>.json (Teileliste, Zeiten, Beschriftungen) und <modell>.bin (Geometrie).
   Mit data-karte="#…" fliegt das fertige Modell beim Weiterscrollen in dieses Kästchen und bleibt dort:
   Die Animation läuft einmal pro Seitenaufruf, danach verschwindet die Bühne.
   Ohne Animation, nur das fertige Modell in einer Karte:
     <div class="card__img card__img--modell" data-modell="modelle/padme-blaster"><img …></div>
   Beides erzeugt ein Script wie werkzeuge/modelle/lichtschwert.py. */
(() => {
  const ruhig = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const VERT = `
    attribute vec3 p; attribute vec3 n;
    uniform vec3 weg, basis; uniform float dreh, innen; uniform mat3 R; uniform vec4 cam; // cam: Brennweite x, y, Abstand, –
    varying vec3 vN, vP; varying float vAo, vX;
    void main(){
      vec3 q = p * .01;
      float r = length(q.yz);                            // Innenseiten (Normale zeigt zur Achse) abdunkeln
      vAo = r > .5 ? mix(1. - .78 * innen, 1., smoothstep(-.7, .25, dot(n.yz, q.yz / r))) : 1.;
      q += weg;
      vX = q.x + basis.x;
      float c = cos(dreh), s = sin(dreh); mat3 X = mat3(1.,0.,0., 0.,c,s, 0.,-s,c);
      vP = R * (X * q + basis); vN = R * (X * n);
      float z = cam.z - vP.z;
      gl_Position = vec4(vP.x * cam.x, vP.y * cam.y, z - 200. * (2. - z / cam.z), z);
    }`;
  // Beleuchtung wie im Fotostudio: zwei lange Softboxen, heller Himmel, warmer Boden
  const FRAG = `
    precision highp float;
    uniform vec3 farbe; uniform float metall, rau, abstand; uniform vec2 glanz;   // glanz: Ort des Lichtstreifens (mm), Aufblitzen
    varying vec3 vN, vP; varying float vAo, vX;
    float box(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) * (1. - smoothstep(b - w, b + w, x)); }
    vec3 raum(vec3 d, float w){
      vec3 c = mix(vec3(.10,.085,.07), vec3(.30,.33,.37), smoothstep(-.5 - w, .6 + w, d.y));
      c += vec3(2.3,2.25,2.15) * box(d.y, .52, .80, .05 + w * .5) * smoothstep(-.5, .3, d.z);
      c += vec3(.55,.75,.95) * box(d.y, -.42, -.22, .05 + w * .5) * smoothstep(-.2, .5, d.z);
      c += vec3(.9) * box(d.x, .62, .9, .06 + w * .5);
      return c;
    }
    void main(){
      vec3 v = normalize(vec3(0.,0.,abstand) - vP), n = normalize(vN);
      if (dot(n, v) < 0.) n = -n;
      vec3 f0 = mix(vec3(.04), farbe, metall);
      vec3 f = f0 + (max(vec3(1. - rau), f0) - f0) * pow(1. - max(dot(n, v), 0.), 5.);
      vec3 licht = normalize(vec3(-.35, .8, .6));
      vec3 streu = farbe * (1. - metall) * (vec3(.35,.37,.4) + 1.5 * max(dot(n, licht), 0.) + .25 * max(n.z, 0.));
      vec3 c = (streu + raum(reflect(-v, n), rau) * f) * vAo;
      float s = (vX - glanz.x) / 20.;
      c += vec3(1., .86, .55) * (1.6 * exp(-s * s) + glanz.y * (.35 + pow(1. - max(dot(n, v), 0.), 2.)));
      c = c * (2.51 * c + .03) / (c * (2.43 * c + .59) + .14);
      gl_FragColor = vec4(pow(clamp(c, 0., 1.), vec3(1. / 2.2)), 1.);
    }`;

  const klemm = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const weich = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const mul = (a, b) => a.map((_, i) => { const r = i / 3 | 0, c = i % 3; return a[r * 3] * b[c] + a[r * 3 + 1] * b[c + 3] + a[r * 3 + 2] * b[c + 6]; });
  const rotX = a => [1, 0, 0, 0, Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a)];
  const rotY = a => [Math.cos(a), 0, Math.sin(a), 0, 1, 0, -Math.sin(a), 0, Math.cos(a)];
  const rotZ = a => [Math.cos(a), -Math.sin(a), 0, Math.sin(a), Math.cos(a), 0, 0, 0, 1];

  // Kamera und Drehung. Wertepaare = [auseinander, zusammen]. Ein Modell kann in seiner .json alles überschreiben,
  // unter "hoch" zusätzlich nur fürs Hochformat.
  const ANSICHT = {
    liegend: false,                      // true: bleibt auch auf dem Handy waagrecht
    halb: [285, 178], quer: [105, 48],   // halbe Breite und Höhe in mm, die ins Bild passen müssen
    mitte: [[0, 0, 0], [0, 0, 0]],       // Punkt, auf den die Kamera schaut
    roll: [.35, .62 + Math.PI * 2],      // Drehung um die Längsachse
    gier: [.42, -.38], neig: .2,         // Schwenk um die Hochachse, Blick von oben
    kipp: [-.07, .1],                    // Schräglage im Bild
    weg: [1, 1, 1]                       // Streckung der Abstände in x, y, z
  };

  async function starte(el) {
    const nurKarte = !el.classList.contains('explo');      // steht von Anfang an fertig in seiner Karte
    if (nurKarte) el.append(Object.assign(document.createElement('canvas'), { ariaHidden: 'true' }));
    const canvas = el.querySelector('canvas'), feld = el.querySelector('.explo__labels'), zahl = el.querySelector('.explo__zahl');
    const gl = canvas.getContext('webgl', { antialias: true, alpha: true });
    if (!gl) throw new Error('kein WebGL');
    const laden = async e => { const r = await fetch(el.dataset.modell + e, { cache: 'no-cache' });   /* fragt nach, ob es eine neuere Datei gibt */ if (!r.ok) throw new Error(r.status); return r; };
    const [info, bin] = await Promise.all([laden('.json').then(r => r.json()), laden('.bin').then(r => r.arrayBuffer())]);

    const prog = gl.createProgram();
    for (const [typ, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]]) {
      const s = gl.createShader(typ); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog); gl.useProgram(prog);
    const U = {}; ['weg', 'basis', 'dreh', 'R', 'cam', 'farbe', 'metall', 'rau', 'abstand', 'glanz', 'innen'].forEach(k => U[k] = gl.getUniformLocation(prog, k));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(bin, 0, info.ecken * 12), gl.STATIC_DRAW);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(bin, info.ecken * 12), gl.STATIC_DRAW);
    const aP = gl.getAttribLocation(prog, 'p'), aN = gl.getAttribLocation(prog, 'n');
    gl.enableVertexAttribArray(aP); gl.vertexAttribPointer(aP, 3, gl.SHORT, false, 12, 0);
    gl.enableVertexAttribArray(aN); gl.vertexAttribPointer(aN, 3, gl.BYTE, true, 12, 8);
    gl.enable(gl.DEPTH_TEST);

    const quer = { ...ANSICHT, ...info.ansicht }, hochkant = { ...quer, ...quer.hoch };
    const teile = info.teile, nach = Object.fromEntries(teile.map(t => [t.id, t]));
    teile.forEach(t => {
      if (!t.label || !feld) return;   // Beschriftungen nur, wenn die Seite ein .explo__labels enthält
      t.el = document.createElement('span'); t.el.className = 'explo__label'; t.el.append(Object.assign(document.createElement('b'), { textContent: t.label }));
      feld.append(t.el);
    });

    // ---- "Fertig gebaut": Hüpfer und Lichtstreifen, sobald das letzte Teil sitzt
    const DAUER = 1.4;
    let fertig = null, seit = -1;                         // fertig: null = noch kein Bild gezeichnet
    function feiern() {
      seit = 0;
      if (zahl) { zahl.classList.remove('fertig'); void zahl.offsetWidth; zahl.classList.add('fertig'); }
    }

    let W = 0, H = 0, soll = 0, ist = -1, raf = 0, zuletzt = 0, sichtbar = true;
    function messen() {
      const d = Math.min(devicePixelRatio || 1, 2);
      W = canvas.clientWidth; H = canvas.clientHeight;
      canvas.width = Math.round(W * d); canvas.height = Math.round(H * d);
      gl.viewport(0, 0, canvas.width, canvas.height);
    }
    // 0..1 = zusammenbauen, 1..2 = in die Karte fliegen
    const karte = nurKarte ? el : ruhig || !el.dataset.karte ? null : document.querySelector(el.dataset.karte);
    let gelandet = nurKarte, pause = 0;
    function fortschritt() {
      if (gelandet) return 2;
      if (ruhig) return 0;                                // reduzierte Bewegung: ruhige Explosionsansicht
      const r = el.getBoundingClientRect(), p = klemm(-r.top / (r.height - innerHeight));
      if (p < 1 || !karte || !karte.offsetWidth) return p;   // Karte weggefiltert: Modell bleibt auf der Bühne
      const k = karte.getBoundingClientRect(), vorbei = innerHeight - r.bottom;
      // angekommen, sobald die Mitte des Kästchens auf 64 % der Bildschirmhöhe steht (kurz nachdem es ganz zu sehen ist)
      return 1 + klemm(vorbei / (k.top + k.height / 2 + vorbei - innerHeight * .64));
    }

    // Angekommen: Das Modell zieht in die Karte um. Sobald nicht mehr gescrollt wird, klappt die leere Bühne weg.
    function landen() {
      gelandet = true; ist = soll = 2;
      canvas.style.transform = ''; karte.append(canvas);
      messen(); zeichne(2);
      addEventListener('scroll', aufraeumen, { passive: true }); aufraeumen();
    }
    function aufraeumen() {
      clearTimeout(pause);
      pause = setTimeout(() => {
        removeEventListener('scroll', aufraeumen);
        // Was man gerade sieht, bleibt stehen: Die weggefallene Höhe wird beim Scrollstand abgezogen
        const halt = el.nextElementSibling || karte, html = document.documentElement, vorher = halt.getBoundingClientRect().top;
        html.style.overflowAnchor = 'none';
        el.hidden = true;
        scrollBy({ top: halt.getBoundingClientRect().top - vorher, behavior: 'instant' });
        setTimeout(() => { html.style.overflowAnchor = ''; }, 100);
      }, 180);
    }

    let wach = 0, dreher = -1, nochmal = false;                            // Nachlauf beim Überfahren der Karte, Extradrehung
    function zeichne(stand) {
      const p = Math.min(stand, 1), strecke = klemm(stand - 1), flug = weich(strecke);
      const hochformat = H > W * .9, A = hochformat ? hochkant : quer, paar = (q, t) => mix(q[0], q[1], t);
      const hoch = hochformat && !A.liegend;              // Handy: Modell steht senkrecht
      const e = t => weich(klemm((p - t.zeit[0]) / (t.zeit[1] - t.zeit[0])));
      const zu = weich(klemm((p - .5) / .4));             // wie weit ist alles zusammen (Kamera rückt nach)
      const halb = paar(A.halb, zu), breit = paar(A.quer, zu), mitte = [0, 1, 2].map(i => mix(A.mitte[0][i], A.mitte[1][i], zu));
      const huepf = seit >= 0 ? Math.exp(-4.5 * seit) * Math.sin(seit * 15) : 0;   // federt einmal nach
      let platz = (hoch ? Math.min(H / 2 / halb, W / 2 / breit) : Math.min(W / 2 / halb, H / 2 / breit)); // px je mm
      let dx = 0, dy = 0;
      if (flug > 0 && karte && karte.offsetWidth) {       // Bühne und Karte scrollen gleich mit, deshalb ruckelt nichts
        const k = karte.getBoundingClientRect(), b = canvas.parentElement.getBoundingClientRect();
        dx = (k.left + k.width / 2 - b.left - b.width / 2) * flug; dy = (k.top + k.height / 2 - b.top - b.height / 2) * strecke;   // gleichmäßig: schwebt beim Scrollen auf der Stelle
        platz = mix(platz, Math.min(k.width / 2 / A.halb[1], k.height / 2 / A.quer[1]) * 1.06, flug);
      }
      canvas.style.transform = dx || dy ? `translate(${dx}px,${dy}px)` : '';
      platz *= 1 + .1 * huepf;
      if (A.liegend && dreher >= 0) platz *= 1 - .32 * Math.sin(Math.PI * weich(dreher));   // beim Drehen etwas zurück, sonst stößt der Griff unten an
      const D = 900, fx = platz * D / (W / 2), fy = platz * D / (H / 2);
      const roll = paar(A.roll, weich(klemm(p / .96))) + (A.liegend ? 0 : .16) * huepf, extra = dreher >= 0 ? weich(dreher) * Math.PI * 2 : 0;   // extra: ganze Drehung, liegende Modelle wie auf einem Drehteller
      let R = mul(rotY(paar(A.gier, p) + (A.liegend ? .12 : 0) * huepf + (A.liegend ? extra : 0)), rotX(roll + (A.liegend ? 0 : extra)));
      R = mul(rotX(A.neig), R);
      R = mul(rotZ(hoch ? mix(-Math.PI / 2 + mix(.1, -.12, p), A.kipp[1], flug) : paar(A.kipp, p)), R);

      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix3fv(U.R, false, [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]]);
      gl.uniform4f(U.cam, fx, fy, D, 0); gl.uniform1f(U.abstand, D);
      if (seit >= 0) gl.uniform2f(U.glanz, mix(-210, 260, (seit - .12) / .75), Math.exp(-6 * seit)); else gl.uniform2f(U.glanz, 1e4, 0);
      let fest = 0;
      for (const t of teile) {
        const k = e(t), auf = nach[t.an], traeger = auf || t, kt = e(traeger);
        const weg = auf ? t.weg.map((v, i) => v * A.weg[i] * (1 - k)) : [0, 0, 0], basis = traeger.weg.map((v, i) => v * A.weg[i] * (1 - kt) - mitte[i]);
        const dreh = (traeger.dreh || 0) * (1 - kt) * Math.PI * 2;
        if (k > .98) fest++;
        gl.uniform3fv(U.weg, weg); gl.uniform3fv(U.basis, basis); gl.uniform1f(U.dreh, dreh);
        gl.uniform3fv(U.farbe, t.farbe); gl.uniform1f(U.metall, t.metall); gl.uniform1f(U.rau, t.rau); gl.uniform1f(U.innen, t.innen === false ? 0 : 1);
        gl.drawElements(gl.TRIANGLES, t.anzahl, gl.UNSIGNED_SHORT, t.start * 2);
        if (t.el) {
          const q = t.mitte.map((v, i) => v + weg[i] + (t.anker?.[i] ?? (i || Array.isArray(t.anker) ? 0 : t.anker || 0))), c = Math.cos(dreh), s = Math.sin(dreh);
          const w = [q[0] + basis[0], c * q[1] - s * q[2] + basis[1], s * q[1] + c * q[2] + basis[2]];
          const [x, y, z] = [0, 3, 6].map(i => R[i] * w[0] + R[i + 1] * w[1] + R[i + 2] * w[2]);
          const f = platz * D / (D - z);
          // Teile neben der Achse wandern beim Drehen herum: Beschriftung bleibt immer außen
          const wandert = auf && !A.liegend, m = [0, 3].map(i => R[i] * w[0]), neben = hoch ? x - m[0] : y - m[1];
          const seite = wandert ? Math.sign(neben) || 1 : t.seite, klar = wandert ? klemm((Math.abs(neben) - 22) / 14) : 1;
          t.el.className = `explo__label explo__label--${hoch ? (seite > 0 ? 'rechts' : 'links') : (seite > 0 ? 'oben' : 'unten')}`;
          t.el.style.setProperty('--lang', (hoch ? Math.min(t.lang, W * (auf ? .07 : .16)) : t.lang) + 'px');
          t.el.style.transform = `translate(${W / 2 + x * f}px,${H / 2 - y * f}px)`;
          t.el.style.opacity = (1 - klemm((k - .35) / .4)) * klar;
        }
      }
      const ganz = fest === teile.length;
      if (ganz && fertig === false) feiern();             // nicht, wenn die Seite schon fertig gebaut geladen wird
      if (ganz) fertig = true;
      else if (fertig === null || p < .8) { fertig = false; if (zahl) zahl.classList.remove('fertig'); }   // beim Zurückscrollen wieder scharf
      if (zahl) zahl.textContent = ganz ? 'Fertig gebaut!' : `${String(fest).padStart(2, '0')} / ${teile.length} Teile`;
    }

    function takt(jetzt) {
      raf = 0;
      if (!sichtbar) { seit = -1; ist = soll; }
      const dt = klemm((jetzt - zuletzt) / 1000, 0, .05); zuletzt = jetzt;   // nie negativ: Der Bildtakt kann vor dem Mausereignis begonnen haben
      ist = ist < 0 ? soll : ist + (soll - ist) * (1 - Math.exp(-dt * 10));   // Scrollsprünge glätten
      if (Math.abs(soll - ist) < .0004) ist = soll;
      if (seit >= 0 && (seit += dt) > DAUER) seit = -1;
      if (dreher >= 0 && (dreher += dt / 1.4) >= 1) { dreher = nochmal ? 0 : -1; nochmal = false; }
      wach = Math.max(0, wach - dt);
      zeichne(ist);
      if (ist === 2 && !gelandet) landen();
      if (ist !== soll || seit >= 0 || dreher >= 0 || wach) raf = requestAnimationFrame(takt);
    }
    function anstossen() {
      soll = fortschritt();
      if (sichtbar && !raf) { zuletzt = performance.now(); raf = requestAnimationFrame(takt); }
    }
    new ResizeObserver(() => { messen(); zeichne(ist < 0 ? ist = fortschritt() : ist); anstossen(); }).observe(canvas);
    const zuSehen = new Set(), waechter = new IntersectionObserver(x => {
      x.forEach(i => zuSehen[i.isIntersecting ? 'add' : 'delete'](i.target));
      sichtbar = zuSehen.size > 0; if (sichtbar) anstossen();
    });
    waechter.observe(el);
    if (karte) {
      const ganz = karte.closest('.card') || karte;
      waechter.observe(karte);
      new ResizeObserver(() => { if (!karte.offsetWidth && !gelandet) ist = Math.min(ist, 1); wach = .7; anstossen(); }).observe(karte);   // auch beim Filtern
      ganz.addEventListener('mouseenter', () => { if (!ruhig && ist > 1.9) { if (dreher < 0) dreher = 0; else nochmal = dreher > .4; }   // kurz vor Schluss wieder drauf: danach noch eine Runde
        wach = .7; anstossen(); });
      ganz.addEventListener('mouseleave', () => { wach = .7; anstossen(); });
      karte.classList.add('hat-modell');
    }
    addEventListener('scroll', anstossen, { passive: true });
    canvas.addEventListener('webglcontextlost', () => { el.classList.add('explo--bild'); karte?.classList.remove('hat-modell'); });
    el.classList.add('explo--bereit');
  }

  // Erst laden, wenn man in die Nähe scrollt. Ohne WebGL bleibt das Foto stehen.
  document.querySelectorAll('.explo, .card__img[data-modell]').forEach(el => {
    new IntersectionObserver((x, io) => {
      if (!x.some(i => i.isIntersecting)) return;
      io.disconnect();
      starte(el).catch(f => { console.warn('Explosionsansicht:', f); el.classList.add('explo--bild'); if (!el.classList.contains('explo')) el.querySelector('canvas')?.remove(); });
    }, { rootMargin: '100% 0px' }).observe(el);
  });
})();
