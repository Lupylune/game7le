/**
 * Résout une Rafale par essais : pour chaque micro-jeu, des gestes `[geste, x, y, t]`
 * (repère de la scène) qui le gagnent, ou null. `gen()` doit rendre un tirage neuf.
 */
const T = (x, y, t) => [['bas', x, y, t], ['haut', x, y, t + 30]];
function trait(pts, t, pas = 36) {
  const g = [['bas', ...pts[0], t]];
  let [a, b] = pts[0];
  for (const [x, y] of pts.slice(1)) {
    const n = Math.max(1, Math.ceil(Math.hypot(x - a, y - b) / 22));
    for (let k = 1; k <= n; k++) g.push(['bouge', a + ((x - a) * k) / n, b + ((y - b) * k) / n, (t += pas)]);
    [a, b] = [x, y];
  }
  return [...g, ['haut', a, b, t + 10]];
}

export function joue(gen, i, gestes) {
  const { micro, d } = gen()[i];
  for (const [g, x, y, t] of gestes) {
    if (t >= d) break;
    const v = micro.pas?.(t)?.[0] ?? micro.geste?.(g, x, y, t);
    if (v) return [v, t];
  }
  return micro.pas?.(d) ?? [micro.fin, d];
}

export function resout(gen, i, t0 = 350) {
  const { d } = gen()[i];
  const bon = (g) => joue(gen, i, g)[0] === 'gagne' && g;
  const grille = [];
  for (let y = 12; y < 108; y += 8) for (let x = 6; x < 158; x += 8) grille.push([x, y]);
  // ne rien faire, taper une fois, glisser, frotter, marteler
  if (bon([])) return [];
  const guide = gen()[i].micro.guide?.();
  if (guide) {
    const g = trait(guide, t0);
    return bon(g) || null;
  }
  // le milieu de la première fenêtre qui marche : une souris n'est pas à la milliseconde
  const instants = [];
  for (let t = t0; t < d; t += 20) {
    if (bon(T(80, 55, t))) instants.push(t);
    else if (instants.length) break;
  }
  if (instants.length) return T(80, 55, instants[instants.length >> 1]);
  // au milieu des places qui marchent, pas sur leur bord
  const places = grille.filter((p) => bon(T(...p, t0)));
  if (places.length) {
    const [mx, my] = [0, 1].map((k) => places.reduce((s, p) => s + p[k], 0) / places.length);
    places.sort((a, b) => Math.hypot(a[0] - mx, a[1] - my) - Math.hypot(b[0] - mx, b[1] - my));
    return T(...places[0], t0);
  }
  for (const a of [[25, 0], [-25, 0], [0, 25], [0, -25]]) {
    const un = trait([[80, 55], [80 + a[0], 55 + a[1]]], t0);
    if (bon(un)) return un;
    for (const b of [[25, 0], [-25, 0], [0, 25], [0, -25]]) {
      const deux = [...un, ...trait([[80, 55], [80 + b[0], 55 + b[1]]], t0 + 330)];
      if (bon(deux)) return deux;
    }
  }
  const coupe = trait([[30, 28], [130, 40]], t0);
  if (bon(coupe)) return coupe;
  for (let y = 14; y < 100; y += 6) for (let z = 20; z < 90; z += 6) {
    const g = trait([[34, z], [112, y]], t0);
    if (bon(g)) return g;
  }
  const balaie = trait([[8, 34], [152, 34], [152, 56], [8, 56], [8, 78], [152, 78]], t0, 30);
  if (bon(balaie)) return balaie;
  const frotte = trait([[10, 16], [150, 16], [150, 52], [10, 52], [10, 90], [150, 90]], t0, 30);
  if (bon(frotte)) return frotte;
  const martele = Array.from({ length: 9 }, (_, k) => T(80, 55, t0 + k * 150)).flat();
  if (bon(martele)) return martele;
  // deux instants, deux places
  for (let a = 60; a < d; a += 60) for (let b = a + 640; b < d; b += 60) if (bon([...T(80, 55, a), ...T(80, 55, b)])) return [...T(80, 55, a), ...T(80, 55, b)];
  for (const x of [27, 80, 133]) for (const z of [27, 80, 133]) {
    const g = [...T(x, 90, t0), ...T(z, 90, d * 0.7)];
    if (bon(g)) return g;
  }
  // tenir l'appui, tourner, tirer vers le bas, attendre qu'une cible se montre
  for (let t = t0 + 150; t < d; t += 25) {
    const g = [['bas', 80, 55, t0], ['haut', 80, 55, t]];
    if (bon(g)) {
      let f = t;
      while (f < d && bon([g[0], ['haut', 80, 55, f + 20]])) f += 20;
      return [g[0], ['haut', 80, 55, (t + f) / 2]];
    }
  }
  for (const s of [1, -1]) {
    const cercle = trait(Array.from({ length: 26 }, (_, k) => [80 + Math.cos(k * 0.42) * 28, 55 + s * Math.sin(k * 0.42) * 28]), t0, 34);
    if (bon(cercle)) return cercle;
    const tire = trait(s > 0 ? [[80, 20], [80, 104]] : [[80, 98], [80, 6]], t0);
    if (bon(tire)) return tire;
  }
  for (let t = t0; t < d; t += 60) {
    const la = grille.filter((p) => bon(T(...p, t)) && bon(T(...p, t + 60)));
    if (la.length) return T(...la[la.length >> 1], t + 30);
  }
  // une suite de touches, d'étape en étape
  const { etape } = gen()[i].micro;
  if (etape) for (const depart of [t0, d * 0.5]) {
    const g = parEtapes(gen, i, grille, depart, depart === t0 ? 260 : d * 0.14);
    if (g) return g;
  }
  // tenir, lâcher, tenir encore : on passe une porte, puis la suivante
  const tenir = (a, b) => [['bas', 80, 55, a], ['haut', 80, 55, b]];
  for (const pas of [90, 45])
    for (let a = 30; a < d * 0.6; a += pas)
      for (let b = a + 60; b < d * 0.7; b += pas) {
        const [, fin] = joue(gen, i, tenir(a, b));
        if (fin < d * 0.6) continue;
        if (bon(tenir(a, b))) return tenir(a, b);
        for (let e = b + 60; e < d * 0.9; e += pas) for (let f = e + 60; f < d; f += pas) if (bon([...tenir(a, b), ...tenir(e, f)])) return [...tenir(a, b), ...tenir(e, f)];
      }
  return null;
}
function parEtapes(gen, i, grille, t0, pas) {
  const bon = (g) => joue(gen, i, g)[0] === 'gagne' && g;
  const g = [];
  for (let n = 0; n < 8; n++) {
    const t = t0 + n * pas;
    const p = grille.filter((q) => {
      const { micro } = gen()[i];
      let v;
      for (const [k, x, y, a] of [...g, ...T(...q, t)]) v = micro.geste(k, x, y, a) ?? v;
      return v !== 'perdu' && micro.etape() > n;
    });
    if (!p.length) return null;
    g.push(...T(...p[p.length >> 1], t));
    if (bon(g)) return g;
  }
  return null;
}
