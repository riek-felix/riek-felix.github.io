/* Zeichnet die Schrift Kante live aus ihrem Gerüst: dieselbe Geometrie wie werkzeuge/schrift/build_font.py, nur im Browser.
   Maße in Schrift-Einheiten (1000 = eine Schriftgröße), y zeigt nach oben. */
const Kante = daten => {
  const { luft, punkt, strich, stammfase, xHoehe, versalhoehe, abstand, messschritt, zeichen } = daten;
  const standard = { dicke: daten.dicke, fase: daten.fase, breite: daten.breite };
  const hoehe = y => y <= 0 ? y * 100 : y <= 5 ? y * xHoehe / 5 : y <= 7 ? xHoehe + (y - 5) * (versalhoehe - xHoehe) / 2 : versalhoehe + (y - 7) * 100;
  const richtung = (a, b) => { const x = b[0] - a[0], y = b[1] - a[1], n = Math.hypot(x, y); return [x / n, y / n]; };
  const weit = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const flaeche = p => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

  // Versetzte Kontur an einem Knick: innen spitz, außen bei rechten Winkeln abgeschrägt
  function knick(p, d1, d2, seite, h, fase, l1, l2) {
    const n1 = [-d1[1] * seite, d1[0] * seite], n2 = [-d2[1] * seite, d2[0] * seite];
    const kreuz = d1[0] * d2[1] - d1[1] * d2[0], dreh = Math.acos(Math.max(-1, Math.min(1, d1[0] * d2[0] + d1[1] * d2[1]))) * 180 / Math.PI;
    if (dreh < 1) return [[p[0] + n1[0] * h, p[1] + n1[1] * h]];
    const k = dreh < 179 ? h / (1 + n1[0] * n2[0] + n1[1] * n2[1]) : 0, m = [p[0] + (n1[0] + n2[0]) * k, p[1] + (n1[1] + n2[1]) * k];
    if (kreuz * seite >= 0) return [m];
    if (dreh > 100) { const e = h * .45; return [[p[0] + n1[0] * h + d1[0] * e, p[1] + n1[1] * h + d1[1] * e], [p[0] + n2[0] * h - d2[0] * e, p[1] + n2[1] * h - d2[1] * e]]; }
    if (dreh >= 60 && fase > 0) { const c = Math.min(fase, l1 * .45, l2 * .45); return [[m[0] - d1[0] * c, m[1] - d1[1] * c], [m[0] + d2[0] * c, m[1] + d2[1] * c]]; }
    return [m];
  }

  // Aus einem Linienzug wird ein Strich mit fester Dicke
  function strichzug(pts, h, fase) {
    const zu = pts.length > 2 && weit(pts[0], pts.at(-1)) === 0;
    if (zu) pts = pts.slice(0, -1);
    const n = pts.length, links = [], rechts = [];
    pts.forEach((p, i) => {
      const vor = zu || i > 0, nach = zu || i < n - 1, a = pts[(i - 1 + n) % n], b = pts[(i + 1) % n];
      for (const [s, ziel] of [[1, links], [-1, rechts]]) {
        if (vor && nach) { ziel.push(...knick(p, richtung(a, p), richtung(p, b), s, h, fase, weit(a, p), weit(p, b))); continue; }
        const d = nach ? richtung(p, b) : richtung(a, p), o = nach ? [-d[0], -d[1]] : d;
        let q = [p[0] - d[1] * s * h, p[1] + d[0] * s * h];
        if (Math.abs(o[1]) >= .5) { const t = (p[1] + Math.sign(o[1]) * h - q[1]) / o[1]; q = [q[0] + o[0] * t, q[1] + o[1] * t]; }   // Enden waagerecht abschneiden
        ziel.push(q);
      }
    });
    if (!zu) { const p = [...links, ...rechts.reverse()]; return [flaeche(p) > 0 ? p.reverse() : p]; }
    const [aussen, innen] = [links, rechts].sort((x, y) => Math.abs(flaeche(y)) - Math.abs(flaeche(x)));
    return [flaeche(aussen) > 0 ? aussen.reverse() : aussen, flaeche(innen) < 0 ? innen.reverse() : innen];
  }

  // Ein Zeichen: { konturen, linien, punkte, vor }. ch ist ein Zeichen oder ein eigener Eintrag [Breite, Teile]
  const lager = new Map();
  function zeichne(ch, wie) {
    const o = { ...standard, ...wie }, schluessel = typeof ch === 'string' && [ch, o.dicke, o.fase, o.breite].join();
    if (schluessel && lager.has(schluessel)) return lager.get(schluessel);
    const [breite, teile] = typeof ch === 'string' ? zeichen[ch] : ch, ux = 100 * o.breite, h = o.dicke / 2, x0 = luft + h;
    const konturen = [], linien = [], punkte = [];
    const rund = (cx, cy, r, von, n) => Array.from({ length: n }, (_, k) => { const a = von - k * Math.PI * 2 / 48; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
    for (const t of teile) {
      if (t[0] === 'bar') {
        const r = o.dicke * strich / 2, y = hoehe(t[3]) + o.dicke * punkt / 2, a = t[1] * ux + x0, b = t[2] * ux + x0;
        konturen.push([...rund(b, y, r, Math.PI / 2, 25), ...rund(a, y, r, -Math.PI / 2, 25)]); linien.push([[a, y], [b, y]]); punkte.push([a, y], [b, y]);
      } else if (t[0] === 'dot') {
        const r = o.dicke * punkt / 2, x = t[1] * ux + x0, y = hoehe(t[2]) + r;
        konturen.push(rund(x, y, r, 0, 48)); punkte.push([x, y]);
      } else if (t[0] === 'stem') {
        const x = t[1] * ux + x0, u = hoehe(t[2]) - h, v = hoehe(t[3]) + h, c = Math.min(stammfase, o.fase);
        konturen.push([[x - h, u + c], [x - h, v - c], [x - h + c, v], [x + h - c, v], [x + h, v - c], [x + h, u + c], [x + h - c, u], [x - h + c, u]]);
        linien.push([[x, u + h], [x, v - h]]); punkte.push([x, u + h], [x, v - h]);
      } else {
        const pts = t.map(([x, y]) => [x * ux + x0, hoehe(y)]);
        konturen.push(...strichzug(pts, h, o.fase)); linien.push(pts); punkte.push(...pts);
      }
    }
    // Seitliche Luft auf das Maß begrenzen, auch an offenen Strichenden
    const xs = konturen.flat().map(p => p[0]), links = Math.min(...xs), weg = Math.max(0, links - luft);
    const alle = [...new Set([...konturen.flat(), ...linien.flat(), ...punkte])]; alle.forEach(p => { p[0] -= weg; });
    const rechts = Math.max(...xs) - weg, vor = Math.min(breite * ux + o.dicke + 2 * luft - weg, rechts + luft);
    const bild = { konturen, linien, punkte, vor };
    if (schluessel) { if (lager.size > 600) lager.clear(); lager.set(schluessel, bild); }
    return bild;
  }

  // Linke und rechte Kante je Höhe, zum Messen der Abstände
  function profil(bild) {
    if (bild.profil) return bild.profil;
    const p = new Map();
    for (let y = -300 + Math.floor(messschritt / 2); y < 1000; y += messschritt) {
      let l = Infinity, r = -Infinity;
      for (const k of bild.konturen) for (let i = 0; i < k.length; i++) {
        const [x1, y1] = k[i], [x2, y2] = k[(i + 1) % k.length];
        if ((y1 <= y && y < y2) || (y2 <= y && y < y1)) { const x = x1 + (y - y1) * (x2 - x1) / (y2 - y1); l = Math.min(l, x); r = Math.max(r, x); }
      }
      if (l < Infinity) p.set(y, [l, r]);
    }
    return bild.profil = p;
  }

  // Automatisches Kerning: Am engsten Punkt liegen zwei Buchstaben immer gleich weit auseinander
  const reichweite = Math.floor(abstand / messschritt) * messschritt;
  function kerning(a, b) {
    let k = -Infinity;
    for (const [y, [, r]] of profil(a)) for (let dy = -reichweite; dy <= reichweite; dy += messschritt) {
      const z = profil(b).get(y + dy);
      if (z) k = Math.max(k, Math.sqrt(abstand * abstand - dy * dy) - (a.vor + z[0] - r));
    }
    return k === -Infinity || Math.abs(Math.round(k)) < 2 ? 0 : Math.round(k);
  }

  // Engste Stelle zwischen zwei Zeichen, b steht um x verschoben
  function engste(a, b, x) {
    let best = { weite: Infinity };
    for (const [y, [, r]] of profil(a)) for (const [v, [l]] of profil(b)) {
      const w = Math.hypot(l + x - r, v - y);
      if (w < best.weite - 1e-6) best = { weite: w, von: [r, y], bis: [l + x, v] };
    }
    return best;
  }

  // Ganzes Wort setzen: [{ ch, bild, x }], dazu die Gesamtbreite
  function setze(wort, wie, ausgleich = true) {
    let x = 0, vorher = null;
    const teile = [];
    for (const ch of wort) {
      if (ch === ' ') { x += 250 * (wie?.breite || standard.breite); vorher = null; continue; }
      if (!zeichen[ch]) continue;
      const bild = zeichne(ch, wie);
      if (vorher && ausgleich && daten.paare.includes(ch) && daten.paare.includes(vorher.ch)) x += kerning(vorher.bild, bild);
      teile.push(vorher = { ch, bild, x }); x += bild.vor;
    }
    return { teile, breite: x };
  }

  const zahl = v => +v.toFixed(1), pfad = (pts, x = 0) => pts.map(p => zahl(p[0] + x) + ' ' + zahl(-p[1])).join('L');
  return { standard, zeichne, setze, engste, kerning,
    flaeche: (b, x) => b.konturen.map(k => 'M' + pfad(k, x) + 'Z').join(''),
    geruest: (b, x) => b.linien.map(l => 'M' + pfad(l, x)).join('') };
};
if (typeof module !== 'undefined') module.exports = Kante;
