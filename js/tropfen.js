/* Doku der Tropfen-Navbar: spielt die fünf Anläufe nach. Maße und Zeiten wie in menue.js */
(() => {
  const $ = id => document.getElementById(id), BREIT = 340, MITTE = BREIT / 2, klemme = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const weich = x => x * x * (3 - 2 * x), z = v => v.toFixed(1);
  const TEXTE = [
    'Die erste Idee: Ein Tropfen fällt aus der Leiste und wird unten zum Untermenü. Nur riss er dabei ab und hing dann einfach in der Luft.',
    'Jetzt bleibt der Tropfen über einen dünnen Hals mit der Leiste verbunden.',
    'Das war mir noch nicht flüssig genug. Es sollte herausschießen wie ein Farbspritzer. Die ersten Spritzer hat man gar nicht gesehen: Sie waren so klein, dass der Filter sie verschluckt hat.',
    'Farbe, die in den Tropfen fließt, fehlt in der Leiste. Deshalb wird sie daneben schmaler und federt kurz nach.',
    'Der Kasten war mir zu eckig und zu sauber. Jetzt ist das Untermenü ein Klecks, der nie ganz stillhält. So ist es geblieben.',
  ];

  // Zwischenwert aus Stützpunkten [Zeit, Wert, Wert, …]
  function verlauf(t, punkte) {
    if (t <= punkte[0][0]) return punkte[0].slice(1);
    for (let i = 1; i < punkte.length; i++) if (t < punkte[i][0]) {
      const a = punkte[i - 1], b = punkte[i], q = weich((t - a[0]) / (b[0] - a[0]));
      return a.slice(1).map((v, k) => v + (b[k + 1] - v) * q);
    }
    return punkte.at(-1).slice(1);
  }

  function leiste(sog) {
    let oben = '', unten = '';
    for (let x = 0; x <= BREIT; x += 2) {
      const e = x < 28 ? 28 - x : x > BREIT - 28 ? x - BREIT + 28 : 0, h = Math.sqrt(Math.max(0, 784 - e * e)), u = x - MITTE;
      const t = sog * 1.4 * Math.exp(-u * u / 2500) * (1 - Math.exp(-u * u / 256));
      let a = 48 - h + .35 * t, b = 48 + h - t;
      if (a > b) a = b = (a + b) / 2;
      oben += (x ? 'L' : 'M') + x + ' ' + z(a); unten = 'L' + x + ' ' + z(b) + unten;
    }
    return oben + unten + 'Z';
  }

  function klecks(t) {
    const B = 85, N = 96, pts = [], haenger = [[-48, 20 + 12 * Math.sin(t * 1.3)], [30, 28 + 16 * Math.sin(t * .9 + 2)], [-8, 12 + 8 * Math.sin(t * 1.7 + 4)]];
    for (let k = 0; k < N; k++) {
      const th = k / N * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), w = 3.5 * Math.sin(3 * th + t * 1.4) + 2.5 * Math.sin(5 * th - t * 1.1) + 1.5 * Math.sin(2 * th + t * .7);
      const x = 110 * Math.sign(c) * Math.abs(c) ** (2 / 2.3) + c * w;
      let y = B * Math.sign(s) * Math.abs(s) ** (2 / 2.3) + s * w;
      if (s > 0) for (const [dx, l] of haenger) y += l * Math.exp(-(((x - dx) / 11) ** 2)) * s;
      pts.push([x, y + B]);
    }
    const m = (a, b) => z((a[0] + b[0]) / 2) + ' ' + z((a[1] + b[1]) / 2);
    return 'M' + m(pts[N - 1], pts[0]) + pts.map((p, k) => 'Q' + z(p[0]) + ' ' + z(p[1]) + ' ' + m(p, pts[(k + 1) % N])).join('') + 'Z';
  }
  const KASTEN = 'M-82 0H82A28 28 0 0 1 110 28V142A28 28 0 0 1 82 170H-82A28 28 0 0 1 -110 142V28A28 28 0 0 1 -82 0Z';

  function anlegen(svg, text) {
    svg.setAttribute('viewBox', `-30 0 ${BREIT + 60} 350`);
    svg.innerHTML = `<g class="fl" filter="url(#zaeh)"><path data-t="leiste"/><rect data-t="hals" x="${MITTE - 12}" y="60" width="24" rx="12"/><circle data-t="tropfen" r="24"/><path data-t="flaeche"/><g data-t="spritzer">${'<circle/>'.repeat(8)}</g></g>`
      + (text ? `<text class="leiste-text" x="${MITTE}" y="54">Klick mich</text><g class="eintraege" data-t="eintraege">${['3D-Druck', 'Webdesign', 'Studium'].map((w, i) => `<text x="${MITTE}" y="${170 + i * 37}">${w}</text>`).join('')}</g><rect data-t="ziel" y="20" width="${BREIT}" height="56" rx="28" fill="none"/>` : '');
    const t = Object.fromEntries([...svg.querySelectorAll('[data-t]')].map(e => [e.dataset.t, e]));
    t.punkte = [...t.spritzer.children];
    return t;
  }
  const wuerfeln = zufall => Array.from({ length: 8 }, (_, k) => ({ a: (-30 + k * 34 + zufall() * 20) * Math.PI / 180, weit: 130 + zufall() * 60, r: 16 + zufall() * 7, dauer: 650 + zufall() * 250 }));

  // Ein Bild: Anlauf v (1 bis 5), Zeit t in ms seit dem Klick, auf = öffnet oder schließt, vor = Hover-Tropfen von 0 bis 1
  function male(teil, v, t, auf, sog, wabern, tropfen, vor = 0) {
    let y, sx = 1, sy = 1, hals, px, py;
    if (auf && v < 3) {
      y = verlauf(t, [[0, 0], [620, 88]])[0]; hals = v === 2 ? klemme(y / 70) : 0;
      px = py = verlauf(t, [[480, 0], [900, 1]])[0];
    } else if (auf) {
      [y, sx, sy] = verlauf(t, [[0, 0, 1, 1], [176, 55, .75, 1.4], [256, 98, 1.6, .55], [320, 88, 1, 1]]); hals = klemme(t / 220) ** 2;
      [px, py] = t < 230 ? [0, 0] : verlauf(t - 230, [[0, .2, .08], [224, 1.18, .78], [392, .94, 1.07], [560, 1, 1]]);
    } else {
      [px, py] = verlauf(t, [[0, 1, 1], [72, 1.05, .9], [240, 0, 0]]);
      y = verlauf(t, [[140, 88], [590, 0]])[0]; hals = v === 1 ? 0 : verlauf(t, [[140, 1], [520, 0]])[0];
    }
    y = Math.max(y, 22 * vor); hals = Math.max(hals, .32 * vor);   // Tropfen quillt beim Überfahren schon etwas heraus
    teil.leiste.setAttribute('d', leiste(v < 4 ? 0 : sog));
    teil.hals.setAttribute('height', z(70 * hals));
    teil.tropfen.setAttribute('transform', `translate(${MITTE} ${z(48 + y)}) scale(${sx.toFixed(3)} ${sy.toFixed(3)})`);
    teil.flaeche.setAttribute('d', v === 5 ? klecks(wabern) : KASTEN);
    teil.flaeche.setAttribute('transform', `translate(${MITTE} 118) scale(${px.toFixed(3)} ${py.toFixed(3)})`);
    teil.punkte.forEach((p, i) => {
      const s = tropfen[i], q = auf && v > 2 ? (t - 230) / s.dauer : -1;
      if (q <= 0 || q >= 1) return p.setAttribute('r', 0);
      const f = 1 - (1 - q) ** 3, w = s.weit * 1.15 * f;
      p.setAttribute('cx', z(MITTE + Math.cos(s.a) * w)); p.setAttribute('cy', z(138 + Math.sin(s.a) * w));
      p.setAttribute('r', z(s.r * (q < .55 ? .6 + .4 * q / .55 : 1 - .6 * (q - .55) / .45)));
    });
  }

  /* Start: eingefrorener Moment */
  male(anlegen($('standbild')), 5, 640, true, 13, 1, wuerfeln(() => .8));

  /* Fünf Anläufe */
  const buehne = $('buehne'), teil = anlegen(buehne.firstElementChild, true), wahl = [...$('anlauf').children];
  let v = 5, offen = false, start = -1e6, sog = 0, tempo = 0, tropfen = wuerfeln(Math.random), zuletzt = 0, laeuft = 0, drueber = false, vor = 0;
  function bild(jetzt) {
    const t = jetzt - start, dt = Math.min(.032, (jetzt - zuletzt) / 1000), wartet = drueber && v > 2 && !offen, ziel = offen || t < 140 && start > 0 ? 13 : wartet ? 7 : 0, k = offen ? 200 : wartet ? 40 : 170;
    zuletzt = jetzt;
    if (!offen && sog > 0 && t >= 140 && !bild.stoss) { tempo -= 110; bild.stoss = true; }
    tempo += (k * (ziel - sog) - .9 * Math.sqrt(k) * tempo) * dt; sog += tempo * dt;
    vor = klemme(vor + (drueber && v > 2 ? dt / .9 : -dt / .45));
    male(teil, v, t, offen, sog, jetzt / 1000, tropfen, weich(vor));
    // Läuft nur, solange sich nach einem Klick etwas bewegt. Der offene Klecks wabert weiter, wie im echten Menü
    laeuft = t < 1400 || Math.abs(tempo) > .05 || vor > 0 && vor < 1 || offen && v === 5 ? requestAnimationFrame(bild) : 0;
  }
  function schalte(auf) {
    offen = auf; buehne.setAttribute('aria-expanded', auf);
    clearTimeout(schalte.uhr);
    if (reduce) { sog = auf ? 13 : 0; teil.eintraege.classList.toggle('da', auf); return male(teil, v, 1e6, auf, sog, 0, tropfen); }
    start = performance.now(); bild.stoss = false;
    if (auf) { tropfen = wuerfeln(Math.random); tempo = 110; schalte.uhr = setTimeout(() => teil.eintraege.classList.add('da'), v < 3 ? 800 : 400); }
    else teil.eintraege.classList.remove('da');
    los();
  }
  function los() { if (!laeuft) { zuletzt = performance.now(); laeuft = requestAnimationFrame(bild); } }
  function ueberfahren(an) {   // gibt es seit Anlauf 3, nur mit der Maus
    if (reduce) return;
    drueber = an; if (!an && !offen && v > 2) tempo -= 30;
    los();
  }
  teil.ziel.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') ueberfahren(true); });
  teil.ziel.addEventListener('pointerleave', () => { if (drueber) ueberfahren(false); });
  function waehle(n) {
    v = n; $('anlauf-text').textContent = TEXTE[n - 1];
    wahl.forEach((b, i) => b.setAttribute('aria-pressed', i === n - 1));
  }
  buehne.addEventListener('click', () => schalte(!offen));
  wahl.forEach((b, i) => b.addEventListener('click', () => { waehle(i + 1); teil.eintraege.classList.remove('da'); sog = 0; schalte(true); }));
  waehle(5); male(teil, 5, 1e6, false, 0, 0, tropfen);

  /* Der Trick: dieselben zwei Formen, nur der Filter ist anders */
  document.querySelectorAll('#trick svg').forEach(s => {
    s.setAttribute('viewBox', '0 0 240 200');
    s.innerHTML = `<g class="fl"${s.dataset.filter ? ` filter="url(#${s.dataset.filter})"` : ''}><rect x="10" y="20" width="220" height="56" rx="28"/><circle cx="120" cy="124" r="36"/></g>`;
  });

  /* Handy: Klecks fast bildschirmfüllend, wie in menue.js geformt */
  const N = 72, ecke = (w, e) => Math.sign(w) * Math.abs(w) ** e, rand = Array.from({ length: N }, (_, i) => {
    const th = i / N * Math.PI * 2, c = Math.cos(th), s = Math.sin(th), x = 84 * ecke(c, 2 / 4.2), y = 182 * ecke(s, 2 / 4.2), l = Math.hypot(x, y);
    const w = 5 * (Math.sin(2 * th + .7) * .6 + Math.sin(7 * th + 2.3) * .5 + Math.sin(11 * th + .4) * .25) - 3;
    return [100 + x * (1 + w / l), 200 + y * (1 + w / l)];
  }), mitte = (a, b) => z((a[0] + b[0]) / 2) + ' ' + z((a[1] + b[1]) / 2);
  const form = 'M' + mitte(rand[N - 1], rand[0]) + rand.map((p, i) => 'Q' + z(p[0]) + ' ' + z(p[1]) + ' ' + mitte(p, rand[(i + 1) % N])).join('') + 'Z';
  const chips = (y, n) => Array.from({ length: n }, (_, k) => `<rect class="auf2" x="${38 + k * 41}" y="${y + 20}" width="37" height="11" rx="5.5"/>`).join('');
  const menue = [[92, 94, 3], [62, 154, 2], [100, 214, 0], [84, 254, 0]].map(([b, y, n]) => `<rect class="auf" x="38" y="${y}" width="${b}" height="13" rx="3"/>${chips(y, n)}`).join('');
  $('handy-bild').innerHTML = `<rect class="schirm" x="1" y="1" width="198" height="398" rx="26"/><g class="zeile"><rect x="8" y="40" width="184" height="12" rx="6"/><rect x="8" y="170" width="184" height="70" rx="10"/><rect x="8" y="300" width="184" height="12" rx="6"/></g><g class="fl"><path d="${form}"/><circle cx="190" cy="92" r="3"/><circle cx="10" cy="268" r="3.5"/><circle cx="60" cy="10" r="3"/></g>${menue}<circle class="knopf" cx="168" cy="368" r="17"/><path class="kreuz" d="M162 362l12 12M174 362l-12 12"/>`;
})();
