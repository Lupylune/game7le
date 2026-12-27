/**
 * La façon de bouger de chaque compagnon. Tous partagent le squelette de `renard.ts` ;
 * ici, chacun dit comment il court, pile, attend, s'amuse et fête la victoire : le
 * lapin bondit, le dragonneau vole, l'ours se balance debout… Comme il ne s'agit que de
 * nombres, coiffes et tenues suivent partout et tout s'enchaîne sans à-coup.
 *
 * Les allures viennent des vraies : demi-bond du lapin, bond à quatre pattes raides du
 * faon, galop à deux envols des félins, amble chaloupé de l'ours.
 */
import type { Look } from './accessoires';
import { ARRET, BATTEMENT, DERAPE, FOULEE, SOL, type Pose, type Pt, type Regard } from './grille';
import { assoit, combine, derape, ebroue, entre, flotte, galop, pend, plie, ramasse, repos, tronc, TOUR, type Squelette } from './renard';

type Compagnon = Look['compagnon'];
type Repos = Parameters<typeof repos>[0];

interface Allure {
  /** Vitesse de la foulée, rapportée à celle du renard */
  cadence: number;
  /** Ce qu'il laisse derrière lui : il dérape sur ses quatre pattes, ou se pose */
  aerien?: boolean;
  court(f: number, a: number): Squelette;
  derape(f: number): Squelette;
  repos(r: Repos): Squelette;
  /** La fête : `n` temps, `u` de 0 à 1. Le renard, lui, court après sa queue. */
  fete?: { n: number; pose(u: number): Squelette; regard(u: number): Regard };
  /** Sa manie, de temps à autre au repos ; `u` de 0 à 1 */
  manie: { pose(u: number, base: Squelette): Squelette; regard(u: number): Regard };
}

/* ---------- Temps forts ---------- */

/** Un temps fort, coté au sol : hanche, épaule, tête (depuis l'épaule), pieds (x,
 *  hauteur) de près et du fond, queue (depuis la hanche), écharpe (depuis l'épaule) */
interface Cle {
  h: Pt;
  e: Pt;
  t: Pt;
  ar: Pt;
  af: Pt;
  av: Pt;
  vf: Pt;
  q: [number, number, number, number];
  l: Pt;
  vent: number;
  dos: number;
  haut: number;
  roulis: number;
}
type Brouillon = Partial<Cle> & Pick<Cle, 'h' | 'e' | 'ar' | 'av'>;
const cle = (o: Brouillon): Cle => ({
  t: [10, -15.4],
  af: [o.ar[0] + 4, o.ar[1]],
  vf: [o.av[0] + 3, o.av[1]],
  q: [-13, -3, -24, -4],
  l: [-22, -8],
  vent: 4,
  dos: 0,
  haut: 0,
  roulis: 0,
  ...o,
});

/** Passe par tous les temps forts sans à-coup (Hermite) ; `boucle` : le dernier est le
 *  premier du tour suivant */
function joue<T>(cles: [number, T][], t: number, boucle = false): T {
  const n = cles.length;
  let i = 0;
  while (i < n - 2 && cles[i + 1][0] <= t) i++;
  const [a, b] = [cles[i], cles[i + 1]];
  const p = i ? cles[i - 1] : boucle ? ([cles[n - 2][0] - 1, cles[n - 2][1]] as [number, T]) : null;
  const q = i < n - 2 ? cles[i + 2] : boucle ? ([cles[1][0] + 1, cles[1][1]] as [number, T]) : null;
  const e = b[0] - a[0], u = Math.min(1, Math.max(0, (t - a[0]) / e));
  const [h1, h2, h3, h4] = [2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, -2 * u ** 3 + 3 * u * u, u ** 3 - u * u];
  const mele = (x: T, y: T, kx: number, ky: number) => combine(x, y, (v, w) => v * kx + w * ky);
  let r = mele(a[1], b[1], h1, h3);
  if (p) r = mele(r, mele(b[1], p[1], e / (b[0] - p[0]), -e / (b[0] - p[0])), 1, h2);
  if (q) r = mele(r, mele(q[1], a[1], e / (q[0] - a[0]), -e / (q[0] - a[0])), 1, h4);
  return r;
}
/** Un temps fort habillé d'os */
function monte(k: Cle, w: number): Squelette {
  const { h, e } = k;
  const pied = ([x, haut]: Pt): Pt => [x, SOL - 2.4 - Math.max(0, haut)];
  const x0 = e[0] - 1, y0 = e[1] - 6;
  const vole = Math.min(1, Math.hypot(k.l[0], k.l[1] + 6) / 18);
  const laine = (dx: number, dy: number, dw: number): Pt[] =>
    [0, 1, 2, 3].map((i) => [x0 + ((k.l[0] + dx) * i) / 3, y0 + ((k.l[1] + 6 + dy) * i) / 3 + Math.sin(-w * 2 + i * 1.53 + dw) * 1.1 * i * vole]);
  return {
    ...galop(0, 0),
    ...tronc(h, e, k.dos),
    arriere: plie([h[0] + 1, h[1] + 3], pied(k.ar), -1, 5),
    arriereFond: plie([h[0] + 3, h[1] + 3], pied(k.af), -1, 5),
    avant: plie([e[0] - 1, e[1] + 4], pied(k.av), 1, 3.4),
    avantFond: plie([e[0] + 1, e[1] + 4], pied(k.vf), 1, 3.4),
    queue: [[h[0] - 3.6, h[1] - 2], [h[0] + k.q[0], h[1] + k.q[1]], [h[0] + k.q[2], h[1] + k.q[3]]],
    tete: [e[0] + k.t[0], e[1] + k.t[1]],
    vent: k.vent,
    cou: [e[0] + 2.4, e[1] - 6],
    pan: laine(0, 0, 0),
    panFond: laine(3, 4, 1.4),
    larg: 2.5,
    haut: Math.max(0, k.haut),
    roulis: k.roulis,
  };
}
const DEBOUT = galop(0, 0);
/** Une foulée en temps forts ; à `a` = 0, il est debout */
const foulees = (cles: [number, Cle][]) => (f: number, a: number) => entre(DEBOUT, monte(joue(cles, f / FOULEE, true), (f / FOULEE) * TOUR), a);

const borne = (u: number, a = 0, b = 1) => Math.min(1, Math.max(0, (u - a) / (b - a)));
const lisse = (u: number, a = 0, b = 1) => borne(u, a, b) ** 2 * (3 - 2 * borne(u, a, b));
/** Monte de `a` à `b`, redescend de `c` à `d` */
const palier = (u: number, a: number, b: number, c: number, d: number) => lisse(u, a, b) * (1 - lisse(u, c, d));
/** Une cloche entre `a` et `b` */
const cloche = (u: number, a: number, b: number) => 4 * borne(u, a, b) * (1 - borne(u, a, b));
const vers = (p: Pt, q: Pt, u: number): Pt => [p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u];
const plus = (p: Pt, x: number, y: number): Pt => [p[0] + x, p[1] + y];

/** Tourne tout le corps autour de son milieu. Tête en bas, il lui faut de la place : il
 *  est dessiné plus haut dans sa case, et rendu à sa vraie hauteur par `haut`. */
function culbute(q: Squelette, angle: number): Squelette {
  if (!angle) return q;
  const [c, s] = [Math.cos(angle), Math.sin(angle)], k = (1 - c) / 2;
  const [cx, cy, monte, large] = [42, 41, 22 * k + 3 * Math.abs(s), 9 * k];
  const T = ([x, y]: Pt): Pt => [cx + large + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c - monte];
  const os = <P extends Squelette['avant']>(p: P): P => ({ ...p, os: p.os.map(T) });
  return {
    ...q,
    tronc: q.tronc.map(T), plastron: q.plastron.map(T), queue: q.queue.map(T), pan: q.pan.map(T), panFond: q.panFond.map(T),
    arriere: os(q.arriere), arriereFond: os(q.arriereFond), avant: os(q.avant), avantFond: os(q.avantFond),
    tete: T(q.tete), cou: T(q.cou), haut: q.haut - monte, cote: q.cote - large, jeu: [q.jeu[0] + large, q.jeu[1] - monte],
    // l'angle le plus court : un tour complet retombe sur zéro
    bascule: Math.atan2(s, c),
  };
}

/** Le même, déplacé dans sa case sans bouger à l'écran */
function cale(q: Squelette, dx: number, dy = 0): Squelette {
  const T = ([x, y]: Pt): Pt => [x + dx, y + dy];
  const os = <P extends Squelette['avant']>(p: P): P => ({ ...p, os: p.os.map(T) });
  return {
    ...q,
    tronc: q.tronc.map(T), plastron: q.plastron.map(T), queue: q.queue.map(T), pan: q.pan.map(T), panFond: q.panFond.map(T),
    arriere: os(q.arriere), arriereFond: os(q.arriereFond), avant: os(q.avant), avantFond: os(q.avantFond),
    tete: T(q.tete), cou: T(q.cou), cote: q.cote - dx, haut: q.haut + dy, jeu: [q.jeu[0] + dx, q.jeu[1] + dy],
  };
}

/** Assis, le buste levé, les pattes de devant libres : [main de près, main du fond] */
function mains(q: Squelette, pres: Pt, fond: Pt): Squelette {
  return { ...q, bras: 1, avant: { ...plie(q.avant.os[0], pres, 1, 3.4), semelle: [0.4, 0, 2.6, 2.2] }, avantFond: { ...plie(q.avantFond.os[0], fond, 1, 3), semelle: [0.4, 0, 2.4, 2] } };
}

/** Dressé sur ses pattes arrière. `p` : de quel côté il penche ; `leve` : quel pied
 *  quitte le sol (> 0 : celui de près) ; `pres` et `fond` : où sont ses mains */
function dresse(p: number, leve: number, pres: Pt, fond: Pt, plis = 0): Squelette {
  const X = (y: number) => (p * (59 - y)) / 38;
  const P = ([x, y]: Pt): Pt => [x + X(y), y + plis * ((59 - y) / 38)];
  const pieds = (hanche: Pt, x: number, haut: number, r: number): Squelette['avant'] => ({
    os: [P(hanche), [x + 1.6, 54 - haut * 0.8], [x - 0.6, 57.6 - haut], [x + 2.4, 59 - haut]],
    r: [r, 4.2, 2.6, 2],
    semelle: [1.5, -0.1, 3.4, 1.9],
  });
  const t: Pt[] = [[29.6, 50], [28.8, 42], [31, 33.4], [34.6, 25.6], [40, 20], [47.6, 20.6], [51, 27], [52.6, 36], [52, 45], [47, 52], [40, 54.4], [33, 54]];
  const v: Pt[] = [[45, 22], [51, 22], [55, 29], [56, 40], [54, 49], [46, 51.6], [43, 45], [42, 36], [43, 28]];
  return {
    ...repos({ tete: 2, queue: 6, souffle: 0 }),
    tronc: t.map(P), plastron: v.map(P),
    arriere: pieds([36.6, 48.6], 37, Math.max(0, leve) * 5, 6.6),
    arriereFond: pieds([45, 49], 46, Math.max(0, -leve) * 5, 5.6),
    avant: { ...plie(P([41.6, 28.6]), P(pres), 1, 3.8), semelle: [0.3, 0, 2.8, 2.5] },
    avantFond: { ...plie(P([49, 28]), P(fond), 1, 3.2), semelle: [0.3, 0, 2.6, 2.3] },
    queue: [P([31, 50]), [22, 56], [15, 46]],
    tete: P([47, 12]),
    cou: P([45.4, 21.4]),
    pan: pend(P([42, 21])[0], P([42, 21])[1] + 2, 12, -4 - p),
    panFond: pend(P([42, 21])[0] + 1, P([42, 21])[1] + 2, 11, -2 - p),
  };
}

/** Assis, tel qu'il attend */
const assis = (o: Partial<Repos> = {}, de: Allure['repos'] = repos) => de({ tete: 2, queue: 6, souffle: 0, ...o });
/** La queue ramenée autour des pattes, à la manière des chats ; `bat` agite le bout */
function enroulee(q: Squelette, h: number, bat: number, haute = 0): Squelette {
  const w = (bat / BATTEMENT) * TOUR, u = lisse(h, 0, 1);
  const tip = Math.max(0, Math.sin(w)) * 3 + haute;
  const assise: Pt[] = [[25, 56.4], [33, 61.4], [48 + Math.sin(w - 0.9) * 1.6, 58 - tip]];
  return { ...q, queue: q.queue.map((p, i) => vers(p, assise[i], u)), devant: 1 };
}

/* ---------- Le lapin ---------- */

/** De longs pieds derrière, partout */
const longsPieds = (q: Squelette): Squelette => ({
  ...q,
  arriere: { ...q.arriere, semelle: [q.arriere.semelle[0] + 1, q.arriere.semelle[1], q.arriere.semelle[2] + 1.5, q.arriere.semelle[3]] },
  arriereFond: { ...q.arriereFond, semelle: [q.arriereFond.semelle[0] + 1, q.arriereFond.semelle[1], q.arriereFond.semelle[2] + 1.4, q.arriereFond.semelle[3]] },
});
/** Il se détend, vole pattes au vent, se reçoit devant ; l'arrière passe alors devant
 *  l'avant, et tout repart. Les oreilles suivent avec un temps de retard. */
const BOND: [number, Cle][] = (() => {
  const c: [number, Brouillon][] = [
    [0, { h: [35, 41.6], e: [52.6, 35], ar: [24, 0], av: [59, 8], t: [9, -14], vent: 3, dos: -1, l: [-15, 2], roulis: -0.14 }],
    [0.12, { h: [34, 39], e: [54, 34], ar: [16, 3], av: [66, 11], t: [10, -14], vent: 8, dos: -2, haut: 8, l: [-22, 1], roulis: -0.16 }],
    [0.3, { h: [34, 37], e: [54.6, 36.6], ar: [17, 10], av: [69, 10], t: [10.6, -15], vent: 5, dos: -1, haut: 15, l: [-23, -9], roulis: -0.04 }],
    [0.46, { h: [34.6, 34.6], e: [54, 40], ar: [24, 15], av: [67, 3], t: [10.6, -16], vent: 0.6, dos: 1, haut: 8, l: [-19, -18], roulis: 0.1 }],
    [0.58, { h: [36.4, 34], e: [53, 43], ar: [35, 14], av: [61, 0], t: [10, -15.4], vent: -1.6, dos: 3.4, haut: 0, l: [-14, -14], roulis: 0.14 }],
    [0.74, { h: [38, 40], e: [52, 41.6], ar: [51, 5], av: [49, 0], t: [9, -15.6], vent: 0, dos: 5, l: [-12, 0] }],
    [0.86, { h: [36, 46], e: [51.4, 42], ar: [47, 0], av: [48, 3], t: [8.4, -14.6], vent: 2.6, dos: 5, l: [-9, 6], roulis: -0.06 }],
  ];
  const k = c.map(([u, b]): [number, Cle] => [u, cle(b)]);
  return [...k, [1, k[0][1]]];
})();
const LAPIN: Allure = {
  cadence: 0.94,
  court: (f, a) => longsPieds(foulees(BOND)(f, a)),
  // deux petits bonds de plus en plus courts, et il se redresse
  derape(f) {
    const t = f / (DERAPE - 1);
    const bond = (a: number, b: number) => cloche(t, a, b);
    const ecrase = cloche(t, 0.26, 0.44) + cloche(t, 0.6, 0.76) * 0.6;
    const q = monte(joue<Cle>([
      [0, cle({ h: [34, 36], e: [54, 38], ar: [22, 12], av: [68, 6], vent: 6, dos: 0, l: [-22, -8] })],
      [0.14, cle({ h: [34, 45], e: [48, 38.4], ar: [45, 4], av: [62, 7], t: [7, -15], vent: -2, dos: 2, l: [12, -4], roulis: -0.12 })],
      [0.28, cle({ h: [33, 48.4], e: [48, 41], ar: [43, 0], av: [60, 2], t: [7.6, -14.4], vent: -3, dos: 3, l: [17, -1], roulis: 0.08 })],
      [0.48, cle({ h: [33.6, 38], e: [51, 39.6], ar: [34, 6], av: [59, 4], t: [8.4, -16], vent: 2, dos: 1, l: [2, 5] })],
      [0.66, cle({ h: [33, 44.6], e: [51.4, 41.4], ar: [38, 0], av: [54, 0], t: [7.6, -15], vent: -1, dos: 2.4, l: [5, 6] })],
      [0.84, cle({ h: [32.6, 41], e: [52.4, 39.4], ar: [32.6, 0], av: [51.6, 0], t: [7, -17.4], vent: 0.6, dos: 0.4, l: [-4, 8] })],
      [1, cle({ h: [32.6, 40], e: [52.4, 39], ar: [32.5, 0], af: [37.5, 0], av: [51.5, 0], vf: [55.5, 0], t: [7, -17.5], vent: 0, l: [-3, 8] })],
    ], t), 0);
    q.haut = bond(0, 0.02) + 15 * (1 - lisse(t, 0, 0.14)) + bond(0.36, 0.62) * 7;
    q.tete[1] += ecrase * 1.6;
    return longsPieds(entre(q, DEBOUT, lisse(t, 0.86, 1)));
  },
  repos: (r) => longsPieds(repos(r)),
  // deux grands bonds de joie : en l'air il se tord, l'arrière part d'un côté, la tête
  // de l'autre
  fete: {
    n: 48,
    pose(u) {
      const tour = u * 2, i = Math.min(1, Math.floor(tour)), v = tour - i, sens = i ? -1 : 1;
      const air = borne(v, 0.24, 0.8);
      const k = joue<Cle>([
        [0, cle({ h: [33, 42], e: [51, 41], ar: [35, 0], av: [53, 0], t: [8, -16], vent: 0, l: [-3, 8] })],
        [0.17, cle({ h: [32.6, 49], e: [50, 45], ar: [39, 0], av: [54, 0], t: [8, -13], vent: 4, dos: 4, l: [-5, 6] })],
        [0.27, cle({ h: [35, 40], e: [49, 32], ar: [32, 0], av: [59, 14], t: [9, -14], vent: 6, dos: -1, l: [-10, 12], roulis: -0.3 })],
        [0.46, cle({ h: [33, 34], e: [51, 36], ar: [16, 16 + sens * 3], af: [18, 9 - sens * 3], av: [64, 16], vf: [68, 11], t: [10, -14.6], vent: -1, dos: -3, l: [-17, -8], roulis: 0.34 * sens })],
        [0.62, cle({ h: [33, 32], e: [51, 38], ar: [18, 22 - sens * 3], af: [21, 15 + sens * 3], av: [62, 10], vf: [66, 7], t: [10, -15], vent: -4, dos: -1, l: [-16, -17], roulis: -0.24 * sens })],
        [0.8, cle({ h: [34, 40], e: [52, 41.6], ar: [38, 2], av: [57, 0], t: [9, -15], vent: -3, dos: 2, l: [-8, -8] })],
        [0.9, cle({ h: [33, 46], e: [51, 43.6], ar: [38, 0], av: [54, 0], t: [8, -14], vent: 3, dos: 3, l: [-4, 6] })],
        [1, cle({ h: [33, 42], e: [51, 41], ar: [35, 0], av: [53, 0], t: [8, -16], vent: 0, l: [-3, 8] })],
      ], v);
      const q = monte(k, v * TOUR);
      q.haut = 4 * air * (1 - air) * (i ? 22 : 27);
      q.tic = palier(v, 0.35, 0.5, 0.6, 0.75) * 0.8;
      // d'un bond à l'autre, un pas de côté
      q.cote = 5 * sens * lisse(v, 0.24, 0.8) - (i ? -5 : 0);
      return longsPieds(cale(culbute(q, cloche(v, 0.44, 0.84) * 0.46 - cloche(v, 0.22, 0.54) * 0.34), -6 * air * (1 - air) * 4));
    },
    regard: () => 'rit',
  },
  // il se débarbouille, des deux pattes, puis agite une oreille
  manie: {
    pose(u, base) {
      const p = palier(u, 0, 0.2, 0.68, 0.86), w = u * TOUR * 6;
      const q = mains(base, [61 + Math.sin(w) * 1.4, 31 + Math.cos(w) * 3], [66 + Math.sin(w + 0.6) * 1.2, 31.6 + Math.cos(w + 0.6) * 3]);
      const r = entre(base, q, p);
      r.tete = plus(r.tete, 0, p * 2.6 + Math.sin(w) * 0.8 * p);
      r.roulis = p * (0.16 + Math.sin(w) * 0.06);
      r.tic = cloche(u, 0.84, 1);
      return r;
    },
    regard: (u) => (u > 0.14 && u < 0.76 ? 'ferme' : 'ouvert'),
  },
};

/* ---------- Le dragonneau ---------- */

/** En vol : le corps allongé monte quand l'aile s'abat, les pattes traînent, la queue
 *  ondule */
function vol(w: number, haut: number, cabre = 0): Squelette {
  const b = Math.cos(w), h: Pt = [33 + cabre * 2, 41 + Math.sin(w) * 0.8 + cabre * 6], e: Pt = [53.6 - cabre * 4, 39.4 + Math.sin(w - 0.3) * 0.8 - cabre * 5];
  const s = Math.sin(w);
  return {
    ...DEBOUT,
    ...tronc(h, e, -1 - b * 0.6),
    arriere: plie([h[0] + 1, h[1] + 3], [h[0] - 9 + cabre * 14, h[1] + 13 + s * 1.4], -1, 5),
    arriereFond: plie([h[0] + 3, h[1] + 3], [h[0] - 4 + cabre * 14, h[1] + 14.4 + Math.sin(w - 0.5) * 1.4], -1, 5),
    avant: plie([e[0] - 1, e[1] + 4], [e[0] + 3 + cabre * 5, e[1] + 14.4 - cabre * 2 + s * 0.8], 1, 3.4),
    avantFond: plie([e[0] + 1, e[1] + 4], [e[0] + 8 + cabre * 5, e[1] + 13 - cabre * 2 + Math.sin(w - 0.5)], 1, 3.4),
    queue: [[h[0] - 3.6, h[1] - 1], [h[0] - 13, h[1] + 3 + Math.sin(w - 1) * 3 + cabre * 5], [h[0] - 23, h[1] + Math.sin(w - 2.1) * 6 + cabre * 9]],
    tete: [e[0] + 10.4 - cabre * 2, e[1] - 15 + Math.sin(w + 0.5) * 0.9],
    vent: 6 - cabre * 4,
    cou: [e[0] + 2.4, e[1] - 6],
    pan: flotte(e[0] - 1, e[1] - 7, 23, -3 + cabre * 9, -w),
    panFond: flotte(e[0] - 2, e[1] - 5, 19, 1 + cabre * 9, -w + 1.4),
    larg: 2.4,
    aile: 0.8,
    vol: 1,
    battue: b,
    bout: Math.cos(w - 0.75),
    // le coup d'aile le hisse, avec un quart de tour de retard
    haut: haut + Math.sin(w) * 2.6,
  };
}
/** L'aile qui s'abat passe sous le ventre : en l'air, il est dessiné plus haut */
const deploie = (q: Squelette) => cale(q, 0, -Math.min(14, q.haut) * q.vol);
const DRAGON: Allure = {
  cadence: 0.86,
  aerien: true,
  court: (f, a) => {
    const q = entre(DEBOUT, vol((f / FOULEE) * TOUR, 19), Math.min(1, a * 1.3));
    q.haut = Math.max(0, q.haut * lisse(a, 0.1, 0.9));
    q.vol = lisse(a, 0, 0.3);
    return deploie(q);
  },
  // il se cabre, freine à grands coups d'aile, touche de l'arrière, puis de l'avant
  derape(f) {
    const t = f / (DERAPE - 1);
    const q = entre(vol(t * TOUR * 3.4, 0, lisse(t, 0, 0.2)), DEBOUT, lisse(t, 0.5, 0.86));
    q.haut = 19 * (1 - lisse(t, 0.04, 0.54)) + cloche(t, 0, 0.3) * 3;
    // l'arrière cherche le sol
    const pose = palier(t, 0.34, 0.54, 0.7, 0.86);
    q.arriere = combine(q.arriere, plie([q.tronc[1][0] + 4, q.tronc[1][1] + 10], [40, SOL - 2.4], -1, 5), (x, y) => x + (y - x) * pose);
    q.arriereFond = combine(q.arriereFond, plie([q.tronc[1][0] + 6, q.tronc[1][1] + 10], [44, SOL - 2.4], -1, 5), (x, y) => x + (y - x) * pose);
    // il plie en se recevant
    const k = cloche(t, 0.56, 0.8) * 2;
    q.tete = plus(q.tete, 0, k);
    q.vol = 1 - lisse(t, 0.7, 0.98);
    q.aile = 0.9 - lisse(t, 0.74, 1) * 0.75;
    return deploie(q);
  },
  repos(r) {
    const q = repos(r);
    // penaud, il laisse ses ailes traîner par terre
    const p = (r.penaud ?? 0) * (1 - borne(r.tete, 0.4, 1.8));
    return { ...q, vol: p * 0.75, battue: -0.28 * p, bout: -0.4 * p, aile: q.aile + (r.tete < 1 ? 0.1 * (1 - r.tete) : 0) };
  },
  // il décolle, fait un looping, et crache sa plus belle flamme avant de se poser
  fete: {
    n: 60,
    pose(u) {
      const monte = lisse(u, 0.06, 0.24), pose = lisse(u, 0.86, 1);
      const w = u * TOUR * 6.5;
      const boucle = lisse(u, 0.22, 0.56), crache = palier(u, 0.62, 0.68, 0.84, 0.89);
      let q = vol(w, 0, 0.35 * lisse(u, 0.54, 0.62));
      // le looping : il monte en tournant, dans le sens de la marche
      const angle = -TOUR * boucle;
      q = culbute(q, boucle > 0 && boucle < 1 ? angle : 0);
      q.haut += 15 * monte + (1 - Math.cos(angle)) * 9;
      q.cote += -Math.sin(angle) * 11;
      // gueule vers le ciel ; il recule dans sa case pour loger la flamme
      const f = palier(u, 0.56, 0.64, 0.86, 0.93);
      q.roulis = -0.42 * f;
      q = cale(q, -17 * f, 0);
      q.tete = plus(q.tete, -crache * 1.4, -f * 2);
      q.flamme = crache * (0.92 + Math.sin(u * 190) * 0.08);
      q.phase = u * 60;
      const sol = 1 - lisse(u, 0, 0.12) + pose;
      const appui = assis({}, DRAGON.repos);
      q = entre(q, u < 0.5 ? { ...DEBOUT, vol: 1, battue: 1, bout: 1, aile: 0.8 } : { ...appui, vol: 0.4 }, Math.min(1, sol));
      q.haut = Math.max(0, q.haut);
      return Math.abs(q.bascule) > 0.01 ? q : deploie(q);
    },
    regard: (u) => (u > 0.6 && u < 0.88 ? 'rugit' : 'rit'),
  },
  // il s'étire les ailes, et un petit rond de feu lui échappe
  manie: {
    pose(u, base) {
      const p = palier(u, 0, 0.2, 0.5, 0.72);
      const hoquet = cloche(u, 0.72, 0.9);
      return { ...base, vol: p, battue: 0.75 * p + Math.sin(u * 38) * 0.16 * p, bout: 0.7 * p + Math.sin(u * 38 - 0.8) * 0.2 * p, roulis: -0.1 * p + hoquet * 0.1, tete: plus(base.tete, 0, -p * 1.6 + hoquet), flamme: hoquet * 0.36, phase: u * 24 };
    },
    regard: (u) => (u > 0.12 && u < 0.6 ? 'ferme' : u > 0.7 && u < 0.92 ? 'serre' : 'ouvert'),
  },
};

/* ---------- Le faon ---------- */

/** Il part et retombe des quatre pattes à la fois, raides, la queue en drapeau : il
 *  passe les deux tiers de sa foulée en l'air */
const RESSORT: [number, Cle][] = (() => {
  const drapeau: Cle['q'] = [-6, -9, -9, -15];
  const c: [number, Brouillon][] = [
    [0, { h: [34, 43], e: [53, 41.6], ar: [38, 0], av: [59, 0], t: [8.4, -15], vent: 1, dos: 1.6, l: [-8, 6] }],
    [0.1, { h: [34, 44.6], e: [53, 43], ar: [33, 0], av: [53, 0], t: [8.4, -14], vent: 3, dos: 2, l: [-11, 6] }],
    [0.2, { h: [34, 39], e: [53.6, 36.6], ar: [26, 0], av: [47, 0], t: [9, -15.6], vent: 5, dos: -0.6, haut: 0, l: [-15, 7], roulis: -0.06 }],
    [0.34, { h: [34, 38], e: [54, 36], ar: [27, 3], av: [49, 3], t: [9, -16.4], vent: 5, dos: -1.4, haut: 11, l: [-18, 3], roulis: -0.06 }],
    [0.56, { h: [34, 38.4], e: [54, 37.4], ar: [34, 4], av: [56, 5], t: [9, -16.4], vent: 2, dos: -1, haut: 17, l: [-19, -8] }],
    [0.78, { h: [34, 38.6], e: [54, 38.6], ar: [39, 2], av: [61, 2], t: [9, -16.6], vent: -0.6, dos: 0, haut: 10, l: [-16, -16], roulis: 0.05 }],
  ];
  const k = c.map(([u, b]): [number, Cle] => [u, cle({ q: drapeau, ...b })]);
  return [...k, [1, k[0][1]]];
})();
/** Au repos il reste debout ; pour se coucher, il s'agenouille devant puis plie
 *  l'arrière */
function faonRepos(r: Repos): Squelette {
  const { tete: h, souffle: b } = r;
  if (h <= 1) return repos(r);
  const couche = repos({ ...r, tete: 1 }), w = (r.queue / BATTEMENT) * TOUR;
  const droit: Squelette = { ...galop(0, 0), tic: couche.tic, penaud: couche.penaud };
  // il respire du flanc, la tête un rien plus haute que les autres
  droit.tronc = droit.tronc.map(([x, y], i) => [x, y + (i > 7 && i < 11 ? b * 0.7 : -b * 0.5)]);
  droit.tete = plus(droit.tete, 0.4, -1.6 + b * 0.8);
  droit.cou = plus(droit.cou, 0, -b * 0.4);
  droit.queue = [droit.queue[0], [24, 33], [21 + Math.sin(w) * 3, 29]];
  const d = 2 - h, avant = lisse(d, 0, 0.62), arriere = lisse(d, 0.34, 1);
  const q = entre(droit, couche, (avant + arriere) / 2);
  const m = (i: number) => (i >= 3 && i <= 8 ? avant : i === 2 || i === 9 ? (avant + arriere) / 2 : arriere);
  q.tronc = droit.tronc.map((p, i) => vers(p, couche.tronc[i], m(i)));
  q.plastron = droit.plastron.map((p, i) => vers(p, couche.plastron[i], i > 4 && i < 8 ? (avant + arriere) / 2 : avant));
  const os = (k: 'avant' | 'avantFond' | 'arriere' | 'arriereFond', u: number) => combine(droit[k], couche[k], (x, y) => x + (y - x) * u);
  Object.assign(q, { avant: os('avant', avant), avantFond: os('avantFond', avant), arriere: os('arriere', arriere), arriereFond: os('arriereFond', arriere) });
  q.tete = vers(droit.tete, couche.tete, avant);
  q.cou = vers(droit.cou, couche.cou, avant);
  q.pan = droit.pan.map((p, i) => vers(p, couche.pan[i], avant));
  q.panFond = droit.panFond.map((p, i) => vers(p, couche.panFond[i], avant));
  return q;
}
const FAON: Allure = {
  cadence: 0.86,
  court: foulees(RESSORT),
  derape(f) {
    // raide comme un piquet, il rebondit encore deux fois, de moins en moins haut
    const t = f / (DERAPE - 1);
    const q = derape(f);
    const p = 1 - lisse(t, 0.6, 0.9);
    q.queue = [q.queue[0], vers(q.queue[1], plus(q.queue[0], -4, -8), p), vers(q.queue[2], plus(q.queue[0], -7, -14), p)];
    q.haut = 10 * (1 - lisse(t, 0, 0.1)) + cloche(t, 0.12, 0.34) * 5 + cloche(t, 0.36, 0.52) * 2;
    return q;
  },
  repos: faonRepos,
  // trois bonds sur place, pattes raides, de plus en plus hauts
  fete: {
    n: 51,
    pose(u) {
      const tour = u * 3, i = Math.min(2, Math.floor(tour)), v = tour - i;
      const air = borne(v, 0.22, 0.86), haut = [13, 19, 26][i], cote = i % 2 ? -1 : 1;
      const k = joue<Cle>([
        [0, cle({ h: [33, 42], e: [52.6, 41], ar: [33, 0], af: [38, 0], av: [52, 0], vf: [56, 0], t: [7.4, -16.6], vent: 0, l: [-3, 8] })],
        [0.14, cle({ h: [33, 45.6], e: [52, 44.4], ar: [33, 0], af: [38, 0], av: [52, 0], vf: [56, 0], t: [7.6, -14], vent: 2, dos: 2.4, l: [-5, 6] })],
        [0.24, cle({ h: [33, 38.4], e: [52.6, 36.6], ar: [31, 0], af: [36, 0], av: [51, 0], vf: [55, 0], t: [7.6, -17], vent: 4, l: [-5, 12] })],
        [0.54, cle({ h: [33, 38 - cote], e: [52.6, 37 + cote], ar: [28, 3], af: [36, 1], av: [51, 1], vf: [59, 3], t: [8, -17], vent: -1, dos: 2, l: [-12, -10], roulis: 0.2 * cote })],
        [0.86, cle({ h: [33, 39], e: [52.6, 38], ar: [32, 0], af: [37, 0], av: [52, 0], vf: [56, 0], t: [7.6, -17], vent: -3, l: [-7, -13] })],
        [1, cle({ h: [33, 42], e: [52.6, 41], ar: [33, 0], af: [38, 0], av: [52, 0], vf: [56, 0], t: [7.4, -16.6], vent: 0, l: [-3, 8] })],
      ].map(([a, b]) => [a, { ...(b as Cle), q: [-7, -8, -10 + Math.sin(u * 60) * 2, -13] }]) as [number, Cle][], v);
      const q = monte(k, v * TOUR);
      q.haut = 4 * air * (1 - air) * haut;
      return q;
    },
    regard: () => 'rit',
  },
  // il broute, relève la tête, mâchonne
  manie: {
    pose(u, base) {
      const p = palier(u, 0, 0.24, 0.66, 0.86), m = Math.sin(u * TOUR * 7) * p;
      const q = { ...base };
      const tire = (pts: Pt[], idx: number[], dx: number, dy: number) => pts.map((a, i) => (idx.includes(i) ? plus(a, dx * p, dy * p) : a));
      q.tronc = tire(base.tronc, [4, 5], 3, 8).map((a, i) => (i === 3 ? plus(a, 1.4 * p, 2.6 * p) : i === 6 ? plus(a, 1.4 * p, 2 * p) : a));
      q.plastron = tire(base.plastron, [0, 1], 2, 6);
      q.tete = plus(base.tete, 6 * p, 22 * p + m * 0.9);
      q.roulis = 0.5 * p + m * 0.04;
      q.cou = plus(base.cou, 2.4 * p, 6 * p);
      q.pan = base.pan.map((a, i) => plus(a, p * (2 - i), p * (6 - i)));
      q.panFond = base.panFond.map((a, i) => plus(a, p * (2 - i), p * (6 - i)));
      q.avantFond = combine(base.avantFond, plie(base.avantFond.os[0], [63, SOL - 2.4], 1, 3.4), (x, y) => x + (y - x) * p);
      return q;
    },
    regard: (u) => (u > 0.2 && u < 0.7 ? 'ferme' : 'ouvert'),
  },
};

/* ---------- L'ours ---------- */

/** Un ventre d'ours, dans toutes les postures */
const trapu = (q: Squelette): Squelette => ({
  ...q,
  tronc: q.tronc.map((a, i) => plus(a, 0, i === 2 || i === 1 ? -1.4 : i === 9 ? 2.4 : i === 8 || i === 10 ? 1.4 : 0)),
  plastron: q.plastron.map((a, i) => plus(a, 0, i === 5 ? 2.4 : i === 4 ? 1.4 : 0)),
});
const OURS: Allure = {
  cadence: 0.78,
  // lourd : il ne décolle guère, roule des épaules, et les pattes d'un même côté vont
  // presque ensemble
  court(f, a) {
    const w = (f / FOULEE) * TOUR;
    const q = galop(f, a, { envol: 0.45, tangage: 1.7, echine: 0.8, voute: 1.6, appui: 0.4, epaule: 1.6, ample: 0.94, tete: [-0.6, 5] });
    // la bosse des épaules roule, la tête dodeline
    q.tronc[3] = plus(q.tronc[3], 0, -(1.4 + Math.sin(w + 0.6) * 1.6) * a);
    q.tete = plus(q.tete, Math.cos(w) * 1.2 * a, Math.sin(w + 0.9) * 1.8 * a);
    q.roulis = (0.06 + Math.sin(w + 0.4) * 0.09) * a;
    return trapu(q);
  },
  derape(f) {
    // emporté par son poids, il finit sur le derrière
    const t = f / (DERAPE - 1), q = derape(f), p = palier(t, 0.1, 0.3, 0.62, 0.84);
    q.tronc = q.tronc.map((a, i) => (i < 2 || i > 9 ? plus(a, 0, p * 3) : a));
    q.queue = q.queue.map((a) => plus(a, 0, p * 3));
    q.roulis = -0.1 * p;
    return trapu(q);
  },
  repos: (r) => trapu(repos(r)),
  // dressé, il se dandine, un pied après l'autre, les pattes en l'air
  fete: {
    n: 56,
    pose(u) {
      const w = u * TOUR * 3, s = Math.sin(w), haut = palier(u, 0.02, 0.18, 0.84, 1);
      const rebond = Math.abs(Math.cos(w)) * 1.8;
      const debout = dresse(s * 4.6, s, [30, 17 - s * 6], [66, 18 + s * 6], rebond);
      debout.bras = 1;
      debout.roulis = s * 0.2;
      debout.vent = 0;
      debout.queue = [debout.queue[0], plus(debout.queue[1], -s * 2, 0), debout.queue[2]];
      const q = entre(trapu(assis()), debout, haut);
      return q;
    },
    regard: () => 'rit',
  },
  // il se gratte le ventre, l'air béat
  manie: {
    pose(u, base) {
      const p = palier(u, 0, 0.16, 0.8, 1), w = u * TOUR * 7;
      const q = entre(base, mains(base, [54.6 + Math.cos(w) * 1.6, 45 + Math.sin(w) * 2.6], base.avantFond.os[3]), p);
      q.avantFond = base.avantFond;
      q.roulis = -0.12 * p + Math.sin(w * 0.5) * 0.02 * p;
      q.tete = plus(base.tete, -p, -p * 1.4 + Math.sin(w) * 0.4 * p);
      return q;
    },
    regard: (u) => (u > 0.12 && u < 0.88 ? 'rit' : 'ouvert'),
  },
};

/* ---------- Le raton ---------- */

const RATON: Allure = {
  cadence: 1.14,
  // le dos rond, la tête basse, l'arrière plus haut que l'avant : il trottine
  court(f, a) {
    const w = (f / FOULEE) * TOUR;
    const q = galop(f, a, { envol: 0.7, tangage: 0.7, echine: 0.7, voute: 4.4, croupe: -2, epaule: 3, ample: 0.78, tete: [0.6, 5.4], appui: 0.3 });
    q.queue = [q.queue[0], vers(q.queue[1], [q.queue[0][0] - 10, q.queue[0][1] - 5], a), vers(q.queue[2], [q.queue[0][0] - 20, q.queue[0][1] + 2 + Math.sin(w * 2 - 1.2) * 4], a)];
    q.tete = plus(q.tete, 0, Math.sin(w * 2) * 0.8 * a);
    q.roulis = 0.08 * a;
    return q;
  },
  derape(f) {
    const t = f / (DERAPE - 1), q = derape(f), p = palier(t, 0.06, 0.24, 0.6, 0.84);
    // il se roule en boule, la queue hérissée
    q.tronc[2] = plus(q.tronc[2], 0, -3 * p);
    q.queue = [q.queue[0], vers(q.queue[1], plus(q.queue[0], -11, -8), p), vers(q.queue[2], plus(q.queue[0], -9, -24), p)];
    return q;
  },
  repos,
  // debout, il se frotte les mains, l'air de préparer un coup, puis lève les bras
  fete: {
    n: 52,
    pose(u) {
      const haut = palier(u, 0, 0.14, 0.86, 1), hourra = palier(u, 0.56, 0.66, 0.84, 0.94);
      const w = u * TOUR * 9, s = Math.sin(w), saute = hourra * Math.abs(Math.sin((u - 0.6) * TOUR * 4));
      const frotte: [Pt, Pt] = [[56 + s * 1.8, 31 - s * 1.6], [58.6 - s * 1.8, 31.6 + s * 1.6]];
      const bras: [Pt, Pt] = [[32, 13], [66, 15]];
      const q = dresse(1.6 - hourra * 1.6 + s * 0.3, 0, vers(frotte[0], bras[0], hourra), vers(frotte[1], bras[1], hourra), (1 - hourra) * 2.6 + Math.abs(s) * 0.5);
      q.roulis = 0.16 * (1 - hourra) - 0.14 * hourra;
      q.queue = [q.queue[0], [20, 57], [11 + Math.sin(w * 0.33) * 3, 43]];
      const r = entre(assis(), q, haut);
      r.bras = haut > 0.5 ? 1 : 0;
      r.haut = saute * 7;
      return r;
    },
    regard: (u) => (u > 0.56 ? 'rit' : 'ouvert'),
  },
  // il fait mine de laver quelque chose entre ses pattes
  manie: {
    pose(u, base) {
      const p = palier(u, 0, 0.2, 0.8, 1), s = Math.sin(u * TOUR * 8);
      const q = entre(base, mains(base, [60 + s * 1.7, 42 - s], [62.6 - s * 1.7, 42.6 + s]), p);
      q.tete = plus(base.tete, 0.8 * p, 2.4 * p);
      q.roulis = 0.2 * p;
      return q;
    },
    regard: () => 'ouvert',
  },
};

/* ---------- Les félins ---------- */

const CHAT: Allure = {
  cadence: 1.08,
  // l'échine se ploie et se détend comme un ressort, la queue fait balancier
  court(f, a) {
    const w = (f / FOULEE) * TOUR;
    const q = galop(f, a, { echine: 2.2, envol: 1.1, tangage: 0.8, ample: 1.12, tete: [1, 4] });
    const b = q.queue[0];
    q.queue = [b, vers(q.queue[1], [b[0] - 11, b[1] + 1 + Math.sin(w) * 2], a), vers(q.queue[2], [b[0] - 17, b[1] - 14 - Math.sin(w - 1) * 6], a)];
    return q;
  },
  // dos rond, queue dressée : le chat qui a eu peur
  derape(f) {
    const t = f / (DERAPE - 1), q = derape(f), p = palier(t, 0.1, 0.26, 0.58, 0.8);
    q.tronc[1] = plus(q.tronc[1], 1, -7 * p);
    q.tronc[2] = plus(q.tronc[2], 0, -13 * p);
    q.tronc[3] = plus(q.tronc[3], 0, -3 * p);
    q.tronc[9] = plus(q.tronc[9], 0, -6 * p);
    const b = plus(q.queue[0], 0, -2 * p);
    q.queue = [b, vers(q.queue[1], [b[0] - 7, b[1] - 8], p), vers(q.queue[2], [b[0] - 3 + (f % 2) * p, b[1] - 26], p)];
    q.vent += 4 * p;
    return q;
  },
  repos: (r) => enroulee(repos(r), r.tete, r.queue),
  // il se tapit, dandine du derrière, bondit attraper un confetti au vol
  fete: {
    n: 52,
    pose(u) {
      const w = u * TOUR * 11, tapi = palier(u, 0, 0.12, 0.36, 0.42);
      const k = joue<Cle>([
        [0, cle({ h: [33, 43], e: [51.4, 41], ar: [35, 0], av: [53, 0], t: [8, -16], vent: 0, l: [-3, 8], q: [-10, 1, -16, 8] })],
        [0.12, cle({ h: [31, 44], e: [51, 49.6], ar: [36, 0], av: [62, 0], t: [9, -11], vent: 3, dos: -1, l: [-4, 4], q: [-10, -6, -12, -20] })],
        [0.36, cle({ h: [31, 43.4], e: [50.4, 50], ar: [36, 0], av: [62, 0], t: [9, -11], vent: 5, dos: -1, l: [-4, 4], q: [-10, -6, -9, -21] })],
        [0.44, cle({ h: [36, 43], e: [46, 27.6], ar: [32, 0], av: [59, 30], vf: [65, 33], t: [7, -12], vent: 5, l: [-4, 14], q: [-11, 5, -18, 5], roulis: -0.36 })],
        [0.56, cle({ h: [36, 44], e: [46.6, 28], ar: [31, 3], af: [38, 5], av: [62, 41], vf: [66, 38], t: [6, -11.4], vent: 0, l: [-7, 8], q: [-10, 4, -20, 2], roulis: -0.4 })],
        [0.66, cle({ h: [35.4, 42], e: [48.4, 31], ar: [33, 3], af: [39, 5], av: [65, 27], vf: [66, 33], t: [8, -12.6], vent: -3, l: [-9, -4], q: [-12, -4, -20, -12], roulis: -0.2 })],
        [0.76, cle({ h: [34, 44], e: [51, 42.6], ar: [36, 0], av: [58, 0], t: [9, -14], vent: 2, dos: 2.4, l: [-5, 0], q: [-12, -8, -17, -18] })],
        [0.88, cle({ h: [33, 42], e: [51.4, 40.6], ar: [35, 0], av: [54, 0], t: [8, -16], vent: 0, l: [-3, 8], q: [-10, -8, -8, -22] })],
        [1, cle({ h: [33, 42.4], e: [51.4, 41], ar: [35, 0], av: [53, 0], t: [8, -16], vent: 0, l: [-3, 8], q: [-10, -4, -12, -10] })],
      ], u);
      const q = monte(k, u * TOUR);
      // le derrière se dandine, la queue fouette
      const d = Math.sin(w) * 1.5 * tapi;
      q.tronc = q.tronc.map((p, i) => (i < 3 || i > 9 ? plus(p, d * 0.7, Math.abs(d) * -0.6) : p));
      q.queue = [plus(q.queue[0], d * 0.7, 0), plus(q.queue[1], d, 0), plus(q.queue[2], Math.sin(w * 0.5) * 5 * tapi, 0)];
      const air = borne(u, 0.42, 0.74);
      q.bras = air > 0 && air < 0.95 ? 1 : 0;
      q.haut = 4 * air * (1 - air) * 21;
      return q;
    },
    regard: (u) => (u < 0.7 ? 'ouvert' : 'rit'),
  },
  // il lèche sa patte et se la passe derrière l'oreille
  manie: {
    pose(u, base) {
      const p = palier(u, 0, 0.2, 0.8, 1), w = u * TOUR * 5, passe = palier(u, 0.4, 0.5, 0.7, 0.78);
      const q = entre(base, mains(base, vers([64, 34 + Math.sin(w) * 1.2], [61 - Math.sin(w) * 2.4, 24 + Math.sin(w) * 3], passe), base.avantFond.os[3]), p);
      q.avantFond = base.avantFond;
      q.tete = plus(base.tete, 0, p * (2 + Math.sin(w) * 0.8));
      q.roulis = p * (0.2 + passe * 0.12);
      q.tic = passe * 0.7;
      return q;
    },
    regard: (u) => (u > 0.14 && u < 0.86 ? 'ferme' : 'ouvert'),
  },
};

/** De grands bonds allongés, la queue en balancier */
const ELANCE: [number, Cle][] = (() => {
  const c: [number, Brouillon][] = [
    [0, { h: [34.6, 41.4], e: [54, 35.4], ar: [24, 0], af: [29, 0], av: [64, 9], vf: [68, 11], t: [11, -11.6], vent: 5, dos: -1, l: [-19, 0], q: [-14, 9, -21, -2], roulis: -0.1 }],
    [0.16, { h: [33, 38.6], e: [56, 36], ar: [13, 6], af: [16, 9], av: [74, 11], vf: [77, 8], t: [11.4, -11], vent: 7, dos: -3, haut: 9, l: [-23, -2], q: [-15, 6, -23, 3], roulis: -0.06 }],
    [0.32, { h: [33, 38], e: [56, 38], ar: [13, 9], af: [17, 12], av: [74, 8], vf: [77, 5], t: [11.4, -11.4], vent: 5, dos: -3, haut: 12, l: [-23, -9], q: [-14, 0, -23, -6] }],
    [0.48, { h: [34, 36.6], e: [55, 41], ar: [21, 14], af: [26, 15], av: [69, 1], vf: [73, 2], t: [11.4, -12.4], vent: 1, dos: 0, haut: 4, l: [-20, -16], q: [-15, -3, -20, -15], roulis: 0.08 }],
    [0.58, { h: [36, 36], e: [54, 43], ar: [33, 14], af: [38, 13], av: [62, 0], vf: [66, 0], t: [11, -13], vent: 0, dos: 4, l: [-16, -12], q: [-14, -4, -16, -20], roulis: 0.1 }],
    [0.74, { h: [38.6, 39], e: [52, 41], ar: [51, 4], af: [56, 4], av: [48, 0], vf: [53, 0], t: [11, -13.6], vent: 2, dos: 8, l: [-15, 0], q: [-16, 0, -20, -16] }],
    [0.86, { h: [37, 44.6], e: [52, 41], ar: [48, 0], af: [52, 0], av: [47, 4], vf: [53, 5], t: [11, -12.6], vent: 4, dos: 6, l: [-15, 5], q: [-16, 6, -23, -9], roulis: -0.05 }],
  ];
  const k = c.map(([u, b]): [number, Cle] => [u, cle(b)]);
  return [...k, [1, k[0][1]]];
})();
/** La panthère : la queue si longue qu'elle s'en fait une écharpe pour dormir */
const PANTHERE: Allure = {
  cadence: 0.8,
  court: foulees(ELANCE),
  derape(f) {
    const t = f / (DERAPE - 1), q = derape(f);
    // elle se ramasse très bas, la queue fouette pour l'équilibre
    const p = palier(t, 0.08, 0.26, 0.6, 0.84), b = q.queue[0];
    q.queue = [b, vers(q.queue[1], [b[0] - 14, b[1] - 6], p), vers(q.queue[2], [b[0] - 22, b[1] - 18 + Math.sin(f * 0.7) * 5], p)];
    q.haut = 7 * (1 - lisse(t, 0, 0.09));
    return q;
  },
  repos(r) {
    const q = enroulee(repos(r), r.tete, r.queue);
    // endormie, le bout lui revient sur le museau
    const d = 1 - borne(r.tete, 0, 1);
    q.queue = [q.queue[0], vers(q.queue[1], [22, 67], d), vers(q.queue[2], [58, 59], d)];
    return q;
  },
  // un bond énorme, un saut périlleux arrière, et elle retombe sur ses pattes
  fete: {
    n: 44,
    pose(u) {
      const k = joue<Cle>([
        [0, cle({ h: [33, 43], e: [51.4, 41], ar: [35, 0], av: [53, 0], t: [8, -16], vent: 0, l: [-3, 8], q: [-14, 2, -19, -9] })],
        [0.2, cle({ h: [32, 49], e: [50, 47], ar: [39, 0], av: [56, 0], t: [9, -12], vent: 4, dos: 4, l: [-6, 5], q: [-15, -2, -20, -13] })],
        [0.3, cle({ h: [35, 41], e: [48, 31], ar: [33, 0], av: [60, 14], t: [9, -13], vent: 5, dos: -2, l: [-9, 14], q: [-13, 2, -20, -6], roulis: -0.2 })],
        [0.5, cle({ h: [35, 40], e: [51, 38], ar: [40, 6], av: [58, 9], t: [9.4, -13], vent: 4, dos: 5, l: [-19, 2], q: [-14, 4, -20, -8], roulis: -0.1 })],
        [0.68, cle({ h: [34, 38], e: [52, 39], ar: [31, 3], av: [56, 2], t: [9, -15], vent: 1, dos: 1, l: [-17, -8], q: [-15, -2, -20, -14] })],
        [0.8, cle({ h: [33, 47], e: [51, 45], ar: [37, 0], av: [56, 0], t: [9, -13], vent: 0, dos: 4, l: [-8, 0], q: [-13, -4, -16, -20] })],
        [1, cle({ h: [33, 42.4], e: [51.4, 41], ar: [35, 0], av: [53, 0], t: [8, -16], vent: 0, l: [-3, 8], q: [-14, 1, -18, -12] })],
      ], u);
      const q = monte(k, u * TOUR), air = borne(u, 0.28, 0.76);
      const tour = lisse(u, 0.32, 0.68);
      q.haut = 4 * air * (1 - air) * 31;
      const r = culbute(q, tour > 0 && tour < 1 ? -TOUR * tour : 0);
      r.haut = Math.max(0, r.haut);
      return r;
    },
    regard: (u) => (u > 0.76 ? 'rit' : 'ouvert'),
  },
  // sa queue lui chatouille le museau ; elle la suit des yeux et la gobe
  manie: {
    pose(u, base) {
      const p = palier(u, 0, 0.24, 0.78, 1), s = Math.sin(u * TOUR * 4), mord = palier(u, 0.44, 0.5, 0.72, 0.8);
      return { ...base, devant: 1, queue: [vers(base.queue[0], [43, 59], p), vers(base.queue[1], [66, 67], p), vers(base.queue[2], [66 + s * 2.4 * (1 - mord), 36], p)], roulis: p * 0.26 + mord * 0.1 + s * 0.05 * p, tete: plus(base.tete, p, p * 2 + mord * 2 + mord * s * 0.8) };
    },
    regard: (u) => (u > 0.46 && u < 0.76 ? 'rit' : 'ouvert'),
  },
};

const TIGRE: Allure = {
  cadence: 0.9,
  // puissant : les épaules roulent, la tête reste basse et fixe, il fonce
  court(f, a) {
    const w = (f / FOULEE) * TOUR;
    const q = galop(f, a, { echine: 1.6, envol: 0.95, tangage: 1.25, voute: -0.6, epaule: 1, ample: 1.14, tete: [1.6, 6.4] });
    q.tronc[3] = plus(q.tronc[3], 0, -(1 + Math.sin(w + 0.8) * 1.6) * a);
    const b = q.queue[0];
    q.queue = [b, vers(q.queue[1], [b[0] - 12, b[1] + 5], a), vers(q.queue[2], [b[0] - 24, b[1] - 1 - Math.sin(w - 1.2) * 6], a)];
    return q;
  },
  derape(f) {
    const t = f / (DERAPE - 1), q = derape(f), p = palier(t, 0.08, 0.26, 0.6, 0.84), b = q.queue[0];
    // toutes griffes dehors, le poitrail au ras du sol
    q.tronc = q.tronc.map((a, i) => (i > 2 && i < 9 ? plus(a, 0, 1.8 * p) : a));
    q.tete = plus(q.tete, 1.4 * p, 2.4 * p);
    q.queue = [b, vers(q.queue[1], [b[0] - 12, b[1] - 2], p), vers(q.queue[2], [b[0] - 17, b[1] - 17 + Math.sin(f * 0.8) * 4], p)];
    return q;
  },
  repos: (r) => enroulee(repos(r), r.tete, r.queue),
  // il prend son souffle, se campe sur ses pattes, et rugit
  fete: {
    n: 54,
    pose(u) {
      const cri = palier(u, 0.36, 0.42, 0.8, 0.88), s = Math.sin(u * 160) * cri;
      const k = joue<Cle>([
        [0, cle({ h: [33, 43], e: [51.4, 41], ar: [34, 0], av: [53, 0], t: [8, -16], vent: 0, l: [-3, 8], q: [-10, 4, -18, 10] })],
        [0.3, cle({ h: [31, 44], e: [48, 36.6], ar: [33, 0], af: [38, 0], av: [52, 0], vf: [55, 0], t: [4.6, -17], vent: 3, dos: 1, l: [-6, 9], q: [-13, 2, -20, -7], roulis: -0.3 })],
        [0.42, cle({ h: [31, 40], e: [53, 43], ar: [28, 0], af: [35, 0], av: [58, 0], vf: [63, 0], t: [9.6, -14], vent: 6, dos: 1, l: [-13, 4], q: [-12, -8, -20, -18], roulis: 0.02 })],
        [0.8, cle({ h: [31, 40], e: [53, 43], ar: [28, 0], af: [35, 0], av: [58, 0], vf: [63, 0], t: [9.6, -14.6], vent: 6, dos: 1, l: [-12, 5], q: [-12, -8, -15, -21], roulis: -0.1 })],
        [1, cle({ h: [33, 42.4], e: [51.4, 41], ar: [34, 0], av: [53, 0], t: [8, -16], vent: 0, l: [-3, 8], q: [-10, 2, -17, 4] })],
      ], u);
      const q = cale(monte(k, u * TOUR), -16 * palier(u, 0.1, 0.36, 0.84, 1));
      q.tete = plus(q.tete, s * 0.6, 0);
      q.vent += s * 0.8;
      q.cri = cri;
      q.phase = u * 54;
      return q;
    },
    regard: (u) => (u > 0.35 && u < 0.86 ? 'rugit' : u >= 0.86 ? 'rit' : 'ouvert'),
  },
  // un bâillement à se décrocher la mâchoire
  manie: {
    pose(u, base) {
      const p = palier(u, 0.06, 0.4, 0.6, 0.86);
      return { ...base, roulis: -0.34 * p, vent: 3 * p, tete: plus(base.tete, -2 * p, -1.6 * p), tronc: base.tronc.map((a, i) => (i > 3 && i < 8 ? plus(a, p * 0.8, -p * 0.8) : a)) };
    },
    regard: (u) => (u > 0.16 && u < 0.74 ? 'baille' : u < 0.9 && u > 0.7 ? 'ferme' : 'ouvert'),
  },
};

/* ---------- Les cousins du renard ---------- */

const LOUP: Allure = {
  cadence: 0.94,
  // le galop du renard en plus long et plus bas, le museau en avant
  court(f, a) {
    const q = galop(f, a, { ample: 1.14, echine: 1.2, tangage: 0.9, epaule: 0.6, tete: [1.8, 5] });
    q.queue[1] = plus(q.queue[1], 0, 4 * a);
    q.queue[2] = plus(q.queue[2], 0, 3 * a);
    return q;
  },
  derape,
  repos,
  // assis, il lève le museau et hurle, deux fois
  fete: {
    n: 56,
    pose(u) {
      const leve = palier(u, 0.04, 0.2, 0.9, 1), creux = cloche(u, 0.5, 0.62);
      const cri = palier(u, 0.18, 0.24, 0.48, 0.54) + palier(u, 0.6, 0.66, 0.86, 0.92);
      const base = assis({ queue: 6, souffle: Math.min(1, cri) });
      const v = leve * (1 - creux * 0.3) + cri * 0.06;
      const q = cale(base, -6 * leve);
      q.tete = plus(q.tete, -3.4 * v, -1.4 * v + Math.sin(u * 90) * 0.3 * cri);
      q.roulis = -0.92 * v;
      q.vent = 5 * leve;
      // le cou s'allonge vers le ciel
      q.tronc = q.tronc.map((a, i) => (i === 4 ? plus(a, -1.6 * v, 1 * v) : i === 5 ? plus(a, 1.4 * v, -1.4 * v) : a));
      q.cri = Math.min(1, cri);
      q.phase = u * 40;
      return q;
    },
    regard: (u) => ((u > 0.18 && u < 0.53) || (u > 0.6 && u < 0.91) ? 'hurle' : u >= 0.91 ? 'rit' : 'ferme'),
  },
  // le nez au vent, il flaire
  manie: {
    pose(u, base) {
      const p = palier(u, 0, 0.2, 0.78, 1), s = Math.sin(u * TOUR * 7) * p;
      return { ...base, roulis: -0.36 * p + s * 0.04, tete: plus(base.tete, -p, -p * 1.2 + s * 0.5), tic: cloche(u, 0.4, 0.55), vent: p };
    },
    regard: (u) => (u > 0.2 && u < 0.74 ? 'ferme' : 'ouvert'),
  },
};

/** Le renard à trois queues : le même galop, mais il court sur l'air, au milieu de ses
 *  feux follets */
/** Ses queues ne traînent jamais : de la racine elles filent vers l'arrière, puis se
 *  redressent en longues flammes. `file` : la vitesse les couche. */
const panaches = (q: Squelette, w: number, file: number): Squelette => {
  const a: Pt = q.queue[0], s = Math.sin(w), t = Math.sin(w - 1.1);
  // à pleine vitesse, le vent les étire droit derrière elle ; quand le corps monte, la
  // racine suit d'abord, la pointe ensuite
  const pose: Pt[] = [a, plus(a, -19, 7), plus(a, -13, -38)], vent: Pt[] = [a, plus(a, -21, -1 + s * 2.4), plus(a, -44, -4 - t * 5)];
  return { ...q, queue: pose.map((p, i) => vers(p, vent[i], file)), onde: [5.4 * file, w] };
};
const KITSUNE: Allure = {
  cadence: 0.92,
  aerien: true,
  court(f, a) {
    const w = (f / FOULEE) * TOUR;
    const q = galop(f, a, { envol: 0.8, tangage: 0.7, ample: 0.92, tete: [0, 1] });
    q.haut = (8 + Math.sin(w) * 1.6) * a;
    q.follets = 0.72 * a;
    q.phase = (f / FOULEE) * (TOUR / 5 / 0.26);
    return panaches(q, w, a);
  },
  derape(f) {
    const t = f / (DERAPE - 1), q = derape(f);
    q.haut = 8 * (1 - lisse(t, 0, 0.42));
    q.follets = 0.72 * (1 - lisse(t, 0.3, 0.7));
    q.phase = t * 14;
    // quand elle pile, l'élan les emporte par-dessus son dos ; elles reviennent, se balancent
    const p = palier(t, 0.05, 0.22, 0.5, 0.74), r = panaches(q, t * TOUR * 3, 1 - lisse(t, 0, 0.2));
    const retour = cloche(t, 0.68, 0.96);
    r.queue = [r.queue[0], plus(r.queue[1], 5 * p - 2 * retour, -2 * p), plus(r.queue[2], 14 * p - 12 * retour, -2 * p + 5 * retour)];
    r.onde = [Math.max(r.onde[0], 2.2 * palier(t, 0.1, 0.3, 0.6, 1)), r.onde[1]];
    return r;
  },
  repos(r) {
    const q = repos(r), h = r.tete, w = (r.queue / BATTEMENT) * TOUR, u = lisse(h, 0, 1), a = q.queue[0];
    const s = Math.sin(w), t = Math.sin(w - 0.9), triste = (r.penaud ?? 0) * 12;
    // couché, elles l'enveloppent jusqu'au museau ; éveillé, elles se dressent derrière
    const dodo: Pt[] = [[4, 60], [54, 56 + t * 0.7]], dresse: Pt[] = [[a[0] - 22, a[1] - 1 + s], [a[0] - 12 + t * 3, a[1] - 41 + Math.abs(t) * 1.4 + triste]];
    q.queue = [a, vers(dodo[0], dresse[0], u), vers(dodo[1], dresse[1], u)];
    return q;
  },
  // elle s'élève, assise dans les airs, les queues en éventail
  fete: {
    n: 60,
    pose(u) {
      const p = palier(u, 0.04, 0.3, 0.8, 1), w = u * TOUR * 2;
      const base = assis({ souffle: 0.5 + Math.sin(w) * 0.5 }, KITSUNE.repos);
      const q = { ...base };
      // en tailleur : les pattes pendent un peu, les queues se déploient derrière
      q.queue = [base.queue[0], vers(base.queue[1], [3, 51], p), vers(base.queue[2], [9 + Math.sin(w * 1.5) * 2, 14 + Math.cos(w * 1.5) * 1.4], p)];
      q.avant = combine(base.avant, plie(base.avant.os[0], [55, 53.6], 1, 3.2), (x, y) => x + (y - x) * p);
      q.avantFond = combine(base.avantFond, plie(base.avantFond.os[0], [60, 52.6], 1, 3), (x, y) => x + (y - x) * p);
      q.haut = p * (17 + Math.sin(w) * 2.4);
      q.pan = base.pan.map((a, i) => plus(a, -Math.sin(w - i * 0.6) * i * p, -i * 0.8 * p));
      q.vent = 1.4 * p * Math.sin(w);
      q.follets = p;
      q.phase = u * 44;
      return q;
    },
    regard: (u) => (u > 0.16 && u < 0.62 ? 'ferme' : 'rit'),
  },
  // une ronde de feux follets s'allume autour d'elle
  manie: {
    pose: (u, base) => ({ ...base, follets: 0.85 * palier(u, 0, 0.24, 0.76, 1), phase: u * 26, tete: plus(base.tete, 0, -palier(u, 0, 0.3, 0.7, 1)), roulis: Math.sin(u * TOUR) * 0.1 }),
    regard: (u) => (u > 0.2 && u < 0.7 ? 'ferme' : 'ouvert'),
  },
};

const RENARD: Allure = {
  cadence: 1,
  court: galop,
  derape,
  repos,
  // intrigué, il penche la tête d'un côté, puis de l'autre
  manie: {
    pose(u, base) {
      const r = palier(u, 0.04, 0.2, 0.42, 0.54) * 0.3 - palier(u, 0.5, 0.62, 0.84, 0.98) * 0.26;
      return { ...base, roulis: r, tete: plus(base.tete, r * 5, Math.abs(r) * 3), tic: cloche(u, 0.4, 0.56) * 0.6 };
    },
    regard: () => 'ouvert',
  },
};

const ALLURES: Record<Compagnon, Allure> = { renard: RENARD, chat: CHAT, lapin: LAPIN, loup: LOUP, kitsune: KITSUNE, dragon: DRAGON, ours: OURS, raton: RATON, faon: FAON, panthere: PANTHERE, tigre: TIGRE };

/** Nombre de temps d'une manie */
export const MANIE = 24;
export const cadence = (c: Compagnon) => ALLURES[c].cadence;
/** Il ne touche pas le sol quand il court : ni traces ni poussière sous ses pattes */
export const aerien = (c: Compagnon) => !!ALLURES[c].aerien;
/** Nombre de temps de sa fête ; 0 pour le renard, qui court après sa queue */
export const dureeFete = (c: Compagnon) => ALLURES[c].fete?.n ?? 0;

/** Les nombres derrière une pose. La toupie, vue de tous côtés, est la seule à n'en
 *  pas avoir. */
export function squelette(p: Pose, c: Compagnon): Squelette | null {
  const A = ALLURES[c];
  switch (p.type) {
    case 'court':
      return A.court(p.f, p.a);
    case 'pose':
      return A.repos({ ...p, penaud: p.regard === 'pleure' ? 1 : 0, tic: p.oreille ? 1 : 0 });
    case 'derape':
      return A.derape(p.f);
    case 'assoit':
      return assoit(p.f, A.court(0, 0), A.repos);
    case 'ramasse':
      return ramasse();
    case 'ebroue':
      return ebroue(p.f, A.repos({ tete: 1.75, queue: 6, souffle: 0 }));
    case 'fete':
      return A.fete ? A.fete.pose(p.f / (A.fete.n - 1)) : ramasse();
    case 'manie':
      return A.manie.pose(p.f / (MANIE - 1), A.repos({ tete: 2, queue: 6, souffle: 0 }));
    case 'toupie':
      return null;
  }
}

export function regardDe(p: Pose, c: Compagnon): Regard {
  const A = ALLURES[c];
  switch (p.type) {
    case 'pose':
    case 'assoit':
      return p.regard;
    case 'derape':
      return p.f < DERAPE * 0.86 && !(A.aerien && p.f < ARRET * 0.5) ? 'serre' : 'ouvert';
    case 'ebroue':
      return 'ferme';
    case 'fete':
      return A.fete?.regard(p.f / (A.fete.n - 1)) ?? 'rit';
    case 'manie':
      return A.manie.regard(p.f / (MANIE - 1));
    case 'ramasse':
    case 'toupie':
      return 'rit';
    case 'court':
      return 'ouvert';
  }
}
