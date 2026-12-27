/**
 * Les compagnons à quatre pattes : le renard qui mène le voyage, et les animaux du
 * vestiaire (`especes.ts`). Pixel art d'esprit manga : grosse tête, grands yeux à
 * reflets. Rien n'est saisi pixel à pixel, tout est *construit* : une posture est un
 * `Squelette`, un simple jeu de nombres, qu'une seule fonction (`peint`) habille de
 * silhouettes rastérisées (`grille.ts`), d'un pelage et d'une tenue
 * (`accessoires.ts`). Ce fichier ne connaît que des poses ; leur enchaînement est
 * réglé dans voyage.ts.
 */
import { colRond, tenueCou, tenueDos, tenueRonde, tenueTronc, type Look } from './accessoires';
import { E, mat, mele, PATTE_FOND, POIL_FOND, revet, type Espece } from './especes';
import { follets, souffles } from './souffles';
import { ARRET, ASSISE, BATTEMENT, biais, DERAPE, EBROUE, Forme, FOULEE, Grille, LARGEUR, matiere, RECUL, SEMELLE, SOL, TOUPIE, type Pt, type Regard } from './grille';
import { robe, tete, teteFace } from './tete';

export { ESPECES } from './especes';

/* ---------- Queue ---------- */

/** Mesures du panache, communes à toutes les poses : c'est ce qui garde à chacun le
 *  même corps et la même queue, qu'il coure, dorme ou tournoie. */
const QUEUE = { long: 28, gros: 6.4, bout: 10.5 };

/** La panthère des neiges en a une plus longue, le kitsune plus encore */
const longueur = () => QUEUE.long * (E.queue === 'epaisse' ? 1.14 : E.queue === 'triple' ? 1.72 : 1);

/** La queue posée sur un chemin donné par la distance à sa base, selon l'espèce */
function fouet(g: Grille, en: (d: number) => Pt, onde: Pt = [0, 0]) {
  const { poil, ventre, patte } = E;
  if (E.queue === 'pompon') {
    const [x, y] = en(0), [x2, y2] = en(6), l = Math.hypot(x2 - x, y2 - y) || 1;
    const [a, b] = [x + ((x2 - x) / l) * 2.6, y + ((y2 - y) / l) * 2.6 - 1.6], r = E.oreilles === 'lapin' ? 5.4 : 4;
    const f = new Forme().ellipse(a, b, r, r * 0.94).ellipse(a - r * 0.4, b - r * 0.5, r * 0.6, r * 0.6);
    // seul le lapin et le faon l'ont blanche
    return g.objet(f, E.oreilles === 'ronde' ? poil : ventre, 2);
  }
  if (E.queue === 'triple') return plume(g, en, onde);
  if (E.queue === 'panache' || E.queue === 'annelee') return panache(g, en);
  const dragon = E.queue === 'dragon', epaisse = E.queue === 'epaisse';
  const long = dragon ? 23 : longueur(), n = long * 2;
  const rayon = (u: number) => (dragon ? 4.6 * (1 - u) + 1.3 : epaisse ? 3 + Math.sin(Math.min(1, u * 1.1) * 1.9) * 1.6 : 2.2 + (u > 0.86 ? 0.3 : 0));
  const f = new Forme(), bague = new Forme(), bout = new Forme();
  for (let i = 0; i <= n; i++) {
    const u = i / n, d = u * long, [x, y] = en(d), l = rayon(u);
    f.ellipse(x, y, l, l);
    if (u > (E.robe ? 0.9 : 0.82)) bout.ellipse(x, y, l, l);
    else if (d % 7 < 0.5 && d > 3) bague.ellipse(x, y, epaisse ? 1.6 : 1.1, epaisse ? l * 0.7 : l);
  }
  if (dragon) {
    // crête et dard
    const m = E.ailes!, [x, y] = en(long), [xa, ya] = en(long - 4), l = Math.hypot(x - xa, y - ya) || 1, [ux, uy] = [(x - xa) / l, (y - ya) / l];
    for (const d of [4, 9, 14, 19]) {
      const [a, b] = en(d), [a2, b2] = en(d + 1), q = rayon(d / long), k = b2 - b || 0, h = a2 - a || 0;
      // les pointes sortent du côté du dos
      const s = h <= 0 ? 1 : -1;
      g.objet(new Forme().poly([[a - h * 2, b - k * 2], [a + k * s * -(q + 3.6), b + h * s * (q + 3.6)], [a + h * 2, b + k * 2]]), m, 1);
    }
    g.objet(new Forme().poly([[x - ux, y - uy], [x - uy * 4.4, y + ux * 4.4], [x + ux * 6, y + uy * 6], [x + uy * 4.4, y - ux * 4.4]]), m, 1);
  }
  g.volume(f, poil, epaisse ? 3 : 2);
  if (E.robe) {
    g.aplat(bague.dans(f), E.robe[1]);
    g.aplat(bout.dans(f), E.robe[1]);
  } else if (!dragon) g.volume(bout.dans(f), patte, 1);
  g.cerne(f, poil.trait);
}

/** Une queue de kitsune : fine à la racine, ample, puis effilée en une longue pointe de
 *  pinceau trempée dans le rouge */
function plume(g: Grille, chemin: (d: number) => Pt, [ampleur, phase]: Pt) {
  const long = longueur(), n = Math.round(long * 2.5);
  // la pointe repart en arrière : chaque queue dessine un S
  const en = (d: number): Pt => {
    const p = chemin(d), q = chemin(Math.max(0, d - 1)), e = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, u = d / long;
    // au vent, une onde part de la racine et gagne la pointe, de plus en plus ample
    const v = 25 * Math.max(0, u - 0.55) ** 1.7 * Math.max(0, 1 - ampleur / 4) + ampleur * u ** 1.3 * Math.sin(phase - u * 5.4);
    return [p[0] + ((p[1] - q[1]) / e) * v, p[1] - ((p[0] - q[0]) / e) * v];
  };
  const rayon = (u: number) => (u < 0.48 ? 1.9 + 4.3 * Math.sin((u / 0.48) * (Math.PI / 2)) ** 1.2 : 0.5 + 5.7 * (1 - ((u - 0.48) / 0.52) ** 1.25));
  const f = new Forme(), rose = new Forme(), rouge = new Forme();
  // les mèches d'une teinte mordent sur la précédente, en langues de feu
  const meches = (t: Forme, d0: number, l: number, [x, y]: Pt, [nx, ny]: Pt, [tx, ty]: Pt, h: number) => {
    if (Math.abs(d0) > 0.5) return;
    for (const [k, q] of [[-0.62, 1], [0.06, 1.5], [0.68, 0.8]]) t.fuseau([x + nx * l * k, y + ny * l * k], [x + nx * l * k - tx * h * q, y + ny * l * k - ty * h * q], l * 0.34, 0.5);
  };
  for (let i = 0; i <= n; i++) {
    const u = i / n, d = u * long, p = en(d), q = en(Math.max(0, d - 1)), l = rayon(u);
    f.ellipse(p[0], p[1], l, l);
    const e = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1, t: Pt = [(p[0] - q[0]) / e, (p[1] - q[1]) / e], m: Pt = [-t[1], t[0]];
    if (u > 0.5) rose.fuseau([p[0] - m[0] * l, p[1] - m[1] * l], [p[0] + m[0] * l, p[1] + m[1] * l], 0.8, 0.8);
    if (u > 0.74) rouge.fuseau([p[0] - m[0] * l, p[1] - m[1] * l], [p[0] + m[0] * l, p[1] + m[1] * l], 0.8, 0.8);
    meches(rose, d - long * 0.5, l, p, m, t, 3.4);
    meches(rouge, d - long * 0.74, l, p, m, t, 3.6);
  }
  g.volume(f, E.poil, 3);
  for (const [z, m] of [[rose, E.ventre], [rouge, E.patte]] as const) {
    z.dans(f).chaque((_x, _y, i) => (g.t[i] = g.t[i] === E.poil.ombre || g.t[i] === E.ventre.ombre ? m.ombre : g.t[i] === E.poil.clair && z === rouge ? m.clair : m.base));
  }
  g.cerne(f, E.poil.trait);
}

/** Panache posé sur un chemin donné par la distance à sa base ; bout crème en dents
 *  de pinceau */
function panache(g: Grille, en: (d: number) => Pt) {
  const { long, gros, bout } = QUEUE;
  const n = long * 2;
  const rayon = (u: number) => (u < 0.62 ? 2.4 + (gros - 2.4) * Math.sin((u / 0.62) * (Math.PI / 2)) : 0.8 + (gros - 0.8) * Math.sqrt(1 - ((u - 0.62) / 0.38) ** 2));
  const f = new Forme(), blanc = new Forme(), dents = new Forme();
  for (let i = 0; i <= n; i++) {
    const u = i / n, d = u * long, [x, y] = en(d), l = rayon(u);
    f.ellipse(x, y, l, l);
    if (d < long - bout) continue;
    // le crème s'arrête net sur une coupe, trois mèches mordent sur le roux
    const [x2, y2] = en(Math.max(0, d - 1));
    const e = Math.hypot(x2 - x, y2 - y) || 1, nx = -(y2 - y) / e, ny = (x2 - x) / e;
    blanc.fuseau([x - nx * l, y - ny * l], [x + nx * l, y + ny * l], 0.8, 0.8);
    if (d < long - bout + 1) for (const k of [-0.66, 0, 0.66]) dents.fuseau([x + nx * l * k, y + ny * l * k], [x + nx * l * k + ((x2 - x) / e) * 2.4, y + ny * l * k + ((y2 - y) / e) * 2.4], 1.2, 0.6);
  }
  g.volume(f, E.poil, 3);
  if (E.queue === 'annelee') {
    // anneaux sombres, bout noir
    const sombre = new Forme();
    for (let i = 0; i <= n; i++) {
      const d = (i / n) * long, [x, y] = en(d), l = rayon(i / n);
      if (d > long - 5 || (d > 3 && d % 6.4 < 2.6)) sombre.ellipse(x, y, d > long - 5 ? l : 1.2, l);
    }
    sombre.dans(f).chaque((_x, _y, i) => (g.t[i] = g.t[i] === E.poil.ombre ? E.patte.ombre : E.patte.base));
  } else blanc.joint(dents).dans(f).chaque((_x, _y, i) => (g.t[i] = g.t[i] === E.poil.ombre ? E.ventre.ombre : E.ventre.base));
  g.cerne(f, E.poil.trait);
}

/** La queue le long d'une courbe de Bézier, ramenée à sa vraie longueur depuis la base */
function queue(g: Grille, [a, b, c]: [Pt, Pt, Pt], ouvre: number, onde: Pt) {
  if (E.queue === 'triple') {
    // les deux queues du fond s'écartent en éventail, vers le haut
    for (const k of [2, 1]) {
      const T = ([x, y]: Pt, w: number): Pt => [a[0] + (x - a[0]) * Math.cos(w) - (y - a[1]) * Math.sin(w), a[1] + (x - a[0]) * Math.sin(w) + (y - a[1]) * Math.cos(w)];
      const w = ouvre * k;
      // chacune ondule à son tour
      brin(g, [a, T(b, w * 0.7), T(c, w)], [onde[0], onde[1] - k * 0.8]);
    }
  }
  brin(g, [a, b, c], onde);
}
function brin(g: Grille, [a, b, c]: [Pt, Pt, Pt], onde: Pt) {
  const pts: Pt[] = [], cumul = [0];
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    pts.push([0, 1].map((k) => (1 - u) ** 2 * a[k] + 2 * u * (1 - u) * b[k] + u * u * c[k]) as Pt);
    if (i) cumul.push(cumul[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  }
  const k = longueur() / cumul[60];
  fouet(g, (d) => {
    const v = d / k;
    let i = 1;
    while (i < 60 && cumul[i] < v) i++;
    const t = (v - cumul[i - 1]) / (cumul[i] - cumul[i - 1] || 1);
    return [0, 1].map((q) => a[q] + (pts[i - 1][q] + (pts[i][q] - pts[i - 1][q]) * t - a[q]) * k) as Pt;
  }, onde);
}

/* ---------- Squelette ---------- */

/** Une patte : attache, articulation, cheville, pied ; ses rayons à chacun ; et la
 *  semelle (décalage, rayons). Au-delà de la cheville, c'est la chaussette. */
type Patte = { os: Pt[]; r: number[]; semelle: number[] };

/** Tout ce qui bouge, en nombres. Chaque posture n'est qu'un jeu de valeurs pour ce
 *  même squelette : entre deux postures, quelles qu'elles soient, il existe donc
 *  toujours un chemin continu, et rien ne change jamais de forme d'un coup. */
export type Squelette = {
  tronc: Pt[];
  plastron: Pt[];
  arriere: Patte;
  arriereFond: Patte;
  avant: Patte;
  avantFond: Patte;
  queue: Pt[];
  /** > 0,5 : la queue passe devant lui */
  devant: number;
  tete: Pt;
  vent: number;
  tic: number;
  penaud: number;
  cou: Pt;
  pan: Pt[];
  panFond: Pt[];
  larg: number;
  /** Voilure du dragonneau : 0 repliée, 1 levée */
  aile: number;
  /** En vol, de 0 à 1 : l'aile s'étend et bat, de -1 (en bas) à 1 (en haut) ; `bout`,
   *  la pointe, suit avec un temps de retard */
  vol: number;
  battue: number;
  bout: number;
  /** > 0,5 : la patte de devant passe devant la tête */
  bras: number;
  /** Ce que le vent fait d'une longue queue : l'ampleur de l'onde, et où elle en est */
  onde: Pt;
  /** Tout ce qui l'éloigne de sa place : hauteur au-dessus du sol, et pas de côté */
  haut: number;
  cote: number;
  /** Décalage du dessin dans sa case, pour loger une aile ou une flamme ; `haut` et
   *  `cote` le compensent */
  jeu: Pt;
  /** Tête penchée (< 0 : museau au ciel), et corps basculé, en radians */
  roulis: number;
  bascule: number;
  /** Ce qui sort de sa gueule : flamme, cri ; feux follets autour de lui ; de 0 à 1.
   *  `phase` les anime. */
  flamme: number;
  cri: number;
  follets: number;
  phase: number;
};
/** Rien de tout cela : les quatre pattes au sol, la tête droite */
const CALME = { bras: 0, onde: [0, 0] as Pt, vol: 0, battue: 0, bout: 0, haut: 0, cote: 0, jeu: [0, 0] as Pt, roulis: 0, bascule: 0, flamme: 0, cri: 0, follets: 0, phase: 0 };

/** Combine deux squelettes nombre à nombre */
export function combine<T>(a: T, b: T, f: (x: number, y: number) => number): T {
  if (typeof a === 'number') return f(a, b as number) as T;
  if (Array.isArray(a)) return a.map((v, i) => combine(v, (b as unknown[])[i], f)) as T;
  const o = {} as Record<string, unknown>;
  for (const k in a) o[k] = combine(a[k], b[k], f);
  return o as T;
}
export const entre = (a: Squelette, b: Squelette, u: number) => combine(a, b, (x, y) => x + (y - x) * u);

/** Patte à deux segments : l'articulation se déduit de l'attache et du pied. */
export function plie(de: Pt, pied: Pt, sens: number, r: number): Patte {
  const [l1, l2] = [8.6, 10];
  let dx = pied[0] - de[0], dy = pied[1] - de[1];
  let d = Math.hypot(dx, dy) || 1;
  const max = l1 + l2 - 0.4;
  if (d > max) [dx, dy, d] = [(dx * max) / d, (dy * max) / d, max];
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a)) * sens;
  const genou: Pt = [de[0] + (dx * a + dy * h) / d, de[1] + (dy * a - dx * h) / d];
  return { os: [de, genou, genou, [de[0] + dx, de[1] + dy]], r: [r, 2.7, 2.3, 1.7], semelle: [1.2, -0.2, 2.9, 1.7] };
}

function patte(g: Grille, { os: [h, a, c, p], r, semelle }: Patte, fond: boolean, tronc: Forme | null) {
  const [m, s] = fond ? [POIL_FOND, PATTE_FOND] : [E.poil, E.patte];
  const haut = new Forme().fuseau(h, a, r[0], r[1]).fuseau(a, c, r[1], r[2]);
  const bas = new Forme().fuseau(c, p, r[2], r[3]).ellipse(p[0] + semelle[0], p[1] + semelle[1], semelle[2], semelle[3]);
  const chaussette = bas.part((_x, _y, i) => !haut.m[i]);
  // d'un seul tenant, pour que la chaussette n'ait pas de trait de coupe
  const tout = new Forme().joint(haut).joint(bas);
  g.volume(tout, m, 2);
  if (!fond) robe(g, haut, h[0], h[1]);
  g.volume(chaussette, s, 1);
  const trait = fond ? s.trait : m.trait;
  if (!tronc) return g.cerne(tout, trait);
  // sur le corps, la cuisse se devine d'une ombre ; la chaussette, elle, se détache
  tout.bord((i) => {
    const pres = chaussette.m[i - 1] || chaussette.m[i + 1] || chaussette.m[i - LARGEUR] || chaussette.m[i + LARGEUR];
    g.t[i] = tronc.m[i] && !pres ? (g.t[i] === E.ventre.base || g.t[i] === E.ventre.ombre ? E.ventre.ombre : E.poil.ombre) : trait;
  });
}

/** Aile de dragonneau : trois doigts et leur toile, de l'épaule vers l'arrière */
function aile(g: Grille, epaule: Pt, q: Squelette, leve: number, fond: boolean) {
  biais(epaule, q.bascule, () => voile(g, epaule, q, leve, fond));
}
function voile(g: Grille, [x, y]: Pt, q: Squelette, leve: number, fond: boolean) {
  const m = E.ailes!, t = fond ? matiere(m.ombre, mele(m.ombre, m.trait, 0.6), m.ombre, m.trait) : m;
  // en vol, elle se tend et balaie de haut en bas ; à mi-course on la voit par la tranche
  const [b, p] = [q.battue, q.bout];
  const en = (plie: Pt, ouvert: Pt, tendu: Pt): Pt => {
    const [i, j] = [plie[0] + (ouvert[0] - plie[0]) * leve, plie[1] + (ouvert[1] - plie[1]) * leve];
    return [x + i + (tendu[0] - i) * q.vol, y + j + (tendu[1] - j) * q.vol];
  };
  // repliée, elle repose sur le flanc ; ouverte, elle se dresse
  const poignet = en([-3, -8], [-3, -17], [1 - Math.abs(b) * 3, -20 * b - 2]);
  const bouts = [en([-14, -7], [-16, -23], [-10 - 8 * (1 - Math.abs(p)), -37 * p - 1]), en([-18, -1], [-23, -12], [-24, -28 * p + 2]), en([-15, 5], [-19, -1], [-28, -12 * p + 4])];
  const pts: Pt[] = [[x + 2, y + 2], poignet];
  bouts.forEach((b, i) => {
    pts.push(b);
    // la toile se creuse entre deux doigts
    const n: Pt = bouts[i + 1] ?? [x - 5, y + 6];
    const c: Pt = [(b[0] + n[0]) / 2, (b[1] + n[1]) / 2];
    pts.push([c[0] + (poignet[0] - c[0]) * 0.24, c[1] + (poignet[1] - c[1]) * 0.24]);
  });
  pts.push([x - 5, y + 6]);
  const f = new Forme().poly(pts);
  g.objet(f, t, 2);
  for (const b of bouts) g.aplat(new Forme().fuseau(poignet, b, 0.7, 0.5).dans(f), mele(t.ombre, t.trait, 0.8));
  g.objet(new Forme().fuseau([x, y + 2], poignet, 2, 1.3), fond ? POIL_FOND : E.poil, 1);
  g.p(poignet[0], poignet[1] - 2, E.conque[0]);
}

/** Le seul endroit où un compagnon se dessine, quelle que soit sa posture. */
export function peint(q: Squelette, regard: Regard, espece: Espece, look: Look): Grille {
  revet(espece);
  const { poil, ventre } = E;
  const g = new Grille();
  const [a, b, c] = q.queue;
  // le vent rabat l'éventail
  const ouvre = 0.34 + q.follets * 0.06 - q.onde[0] * 0.022;
  follets(g, q, false);
  if (q.devant <= 0.5) queue(g, [a, b, c], ouvre, q.onde);
  const epaule: Pt = [q.tronc[3][0] * 0.55 + q.tronc[2][0] * 0.45 + 1, q.tronc[3][1] * 0.55 + q.tronc[2][1] * 0.45 + 3];
  if (E.ailes) aile(g, [epaule[0] + 5, epaule[1] - 1], q, q.aile * 0.9 + 0.1, true);
  patte(g, q.avantFond, true, null);
  patte(g, q.arriereFond, true, null);
  const t = new Forme().galbe(q.tronc);
  g.volume(t, poil, 3);
  robe(g, t, q.tronc[2][0], q.tronc[2][1] + 7);
  g.volume(new Forme().galbe(q.plastron).dans(t), mat(ventre), 2);
  g.cerne(t, poil.trait);
  patte(g, q.arriere, false, t);
  tenueTronc(g, look.tenue, q, t);
  const devant = () => patte(g, q.avant, false, t);
  if (q.bras <= 0.5) devant();
  // l'épaule se fond dans le poitrail
  const [e, k] = q.avant.os;
  const haut = Math.min(1, Math.max(0, (k[1] - e[1]) / 6));
  if (haut > 0.3 && look.tenue !== 'armure') g.aplat(new Forme().ellipse(e[0] - 0.4, e[1] - 0.8, 3 * haut, 3.4 * haut).dans(t), poil.base);
  if (q.devant > 0.5) queue(g, [a, b, c], -0.16, q.onde);
  if (E.ailes && !look.tenue.startsWith('cape')) aile(g, epaule, q, q.aile, false);
  tenueDos(g, look.tenue, q, t);
  if (E.ailes && look.tenue.startsWith('cape')) aile(g, epaule, q, q.aile, false);
  tenueCou(g, look.tenue, q);
  const penche = q.bascule + q.roulis;
  const laTete = (h: Grille) => tete(h, q.tete[0], q.tete[1], regard, q.vent, q.tic, q.penaud, look.chapeau);
  if (Math.abs(penche) < 0.72) biais(q.tete, Math.abs(penche) < 0.02 ? 0 : penche, () => laTete(g));
  else {
    // très penchée, ce sont ses pixels qui tournent, yeux compris
    const h = new Grille();
    laTete(h);
    g.tourne(h, q.tete[0], q.tete[1], penche);
  }
  // une main levée passe devant le visage
  if (q.bras > 0.5) devant();
  sousSol(g);
  follets(g, q, true);
  souffles(g, q, E);
  return g;
}

/** Une tenue seule, comme sur un mannequin assis */
export function mannequin(tenue: Look['tenue']): Grille {
  const g = new Grille(), q = repos({ tete: 2, queue: 0, souffle: 0 });
  const t = new Forme().galbe(q.tronc);
  tenueTronc(g, tenue, q, t);
  if (tenue !== 'armure') tenueDos(g, tenue, q, t);
  tenueCou(g, tenue, q);
  return g;
}

/* ---------- Poses ---------- */

export const TOUR = Math.PI * 2;
/** Où est un pied dans sa foulée : [avance, hauteur]. Il se pose à `pose`, recule au
 *  sol pendant `appui`, puis revient devant en l'air. */
function foulee(phase: number, pose: number, appui: number, ar: number, av: number, haut: number): Pt {
  const u = (((phase - pose) % 1) + 1) % 1;
  if (u < appui) return [av + (ar - av) * (u / appui), 0];
  const v = (u - appui) / (1 - appui);
  return [ar + (av - ar) * (v * v * (3 - 2 * v)), Math.sin(Math.PI * v ** 0.8) * haut];
}

/** Debout sur ses quatre pattes, de la hanche `h` à l'épaule `e` ; `dos` > 0 : il
 *  s'arrondit */
export function tronc([hx, hy]: Pt, [ex, ey]: Pt, dos: number): Pick<Squelette, 'tronc' | 'plastron'> {
  // croupe, rein qui ploie, encolure, poitrail bombé, ventre
  const mx = (hx + ex) / 2, my = (hy + ey) / 2;
  return {
    tronc: [[hx - 8, hy - 1], [hx - 3, hy - 7], [mx - 1, my - 7 - dos], [ex - 3, ey - 8.6], [ex + 3, ey - 13], [ex + 9, ey - 9], [ex + 8.6, ey - 1], [ex + 4, ey + 6.4], [ex - 4, ey + 7.6], [mx, my + 4.6 - dos * 0.8], [hx + 3, hy + 6], [hx - 5, hy + 5.6]],
    plastron: [[ex + 2, ey - 9], [ex + 11, ey - 9], [ex + 11, ey + 3], [ex + 3, ey + 9], [ex - 6, ey + 9], [mx - 1, my + 7 - dos * 0.8], [mx, my + 2.6 - dos * 0.8], [ex - 5, ey + 4], [ex + 1, ey + 2]],
  };
}

/** L'écharpe au vent : quatre points sur une ondulation */
export const flotte = (x: number, y: number, long: number, chute: number, w: number): Pt[] => [0, 1, 2, 3].map((k) => [x - (long * k) / 3, y + (chute * k) / 3 + Math.sin(w + k * 1.53) * 1.07 * k]);
/** L'écharpe qui pend, `dx` : son bout balancé */
export const pend = (x: number, y: number, long: number, dx: number): Pt[] => [0, 1, 2, 3].map((k) => [x + (dx * k * k) / 9, y + (long * k) / 3]);

/** Ce qui distingue deux galops : l'ampleur de la foulée, la hauteur des envols, le
 *  tangage, le jeu de l'échine, son arrondi, la part de la foulée passée au sol, et de
 *  combien descendent croupe, épaules et tête */
export interface Maniere {
  ample: number;
  envol: number;
  tangage: number;
  echine: number;
  voute: number;
  appui: number;
  croupe: number;
  epaule: number;
  tete: Pt;
}
const MANIERE: Maniere = { ample: 1, envol: 1, tangage: 1, echine: 1, voute: 0, appui: 0.27, croupe: 0, epaule: 0, tete: [0, 0] };

/** Plus l'allure baisse, plus la foulée raccourcit, rase le sol et se redresse : à 0,
 *  il est debout, immobile, prêt à s'asseoir. */
export function galop(f: number, a: number, m0: Partial<Maniere> = {}): Squelette {
  const M = { ...MANIERE, ...m0 };
  const u = f / FOULEE, w = u * TOUR;
  const lent = 1 - a;
  // +1 : bondissant, tout allongé ; -1 : ramassé, pattes croisées sous lui
  const s = Math.cos(w) * a;
  // deux envols par foulée : en extension, puis ramassé
  const vol = (1.2 + 2.6 * (1 + Math.cos(2 * w))) * a * M.envol;
  // il pique du nez quand l'avant reçoit, se cabre quand l'arrière pousse
  const tangage = Math.sin(w) * 2.2 * a * M.tangage;
  const hx = 34.6 - lent * 2 - s * 1.7 * M.echine, hy = 42 - lent * 2 - vol - tangage + M.croupe * a;
  const ex = 54.4 - lent * 2 + s * 1.7 * M.echine, ey = 41 - lent * 2 - vol + tangage + M.epaule * a;
  const dos = -s * 2.6 * M.echine + M.voute * a;
  const m = (vite: number, arret: number) => vite * a + arret * lent;

  const jambe = (avant: boolean, fond: boolean) => {
    const de: Pt = avant ? [ex - 1 + (fond ? 2 : 0), ey + 4] : [hx + 1 + (fond ? 2 : 0), hy + 3];
    const [dx, haut] = avant ? foulee(u, fond ? 0.08 : 0.17, M.appui, -15, 18, 9) : foulee(u, fond ? 0.56 : 0.65, M.appui, -19, 13, 8);
    const x0 = (avant ? 53.5 : 34.5) - lent * 2 + (fond ? lent * (avant ? 4 : 5) : 0);
    return plie(de, [x0 + dx * a * M.ample, SOL - 2.4 - haut * a], avant ? 1 : -1, avant ? 3.4 : 5);
  };
  const laine = (vent: Pt[]): Pt[] => pend(ex - 2, ey - 3, 11, -1).map((p, i) => [m(vent[i][0], p[0]), m(vent[i][1], p[1])]);
  return {
    ...tronc([hx, hy], [ex, ey], dos),
    arriere: jambe(false, false),
    arriereFond: jambe(false, true),
    avant: jambe(true, false),
    avantFond: jambe(true, true),
    // au galop elle flotte derrière lui, au pas elle pend
    queue: [[hx - 3.6, hy - 2 + lent], [hx - 13, m(hy - 7 + Math.sin(w - 0.6) * 4, hy + 3)], [m(11 - s, 11), m(hy - 2 - Math.sin(w - 1.7) * 6, 56)]],
    devant: 0,
    // la tête reste presque immobile : elle vise l'horizon, le corps travaille dessous
    tete: [ex + 10 - lent * 3 + M.tete[0] * a, 24 - lent * 2.5 - vol * 0.7 + tangage * 0.5 + M.tete[1] * a],
    vent: (6 + Math.sin(w - 0.8) * 1.6) * a,
    tic: 0,
    penaud: 0,
    cou: [ex + 3 - lent * 1.6, ey - 6],
    pan: laine(flotte(ex - 1, ey - 7, 23, -5 + tangage * 0.5, -w * 2)),
    panFond: laine(flotte(ex - 2, ey - 5, 19, -1 - s, -w * 2 + 1.4)),
    larg: m(2.3, 2.7),
    aile: m(0.6 + Math.sin(w * 2 - 0.6) * 0.4, 0.15),
    ...CALME,
  };
}

/** Au repos : la même anatomie va de couché, museau sur les pattes, à assis, en
 *  passant par couché tête haute. */
export function repos({ tete: h, queue: bat, souffle: b, penaud = 0, tic = 0 }: { tete: number; queue: number; souffle: number; penaud?: number; tic?: number }): Squelette {
  const w = (bat / BATTEMENT) * TOUR;
  // d'une posture à l'autre : endormi, couché tête haute, assis
  const m = (d: number, c: number, a: number) => (h < 1 ? d + (c - d) * h : c + (a - c) * (h - 1));
  const M = (d: Pt, c: Pt, a: Pt): Pt => [m(d[0], c[0], a[0]), m(d[1], c[1], a[1])];
  // il respire du flanc quand il est couché, du poitrail quand il est assis
  const s = b * m(1.6, 1.2, 0.8), p = b * m(0.2, 0.6, 1);
  // le bout de la queue traîne sur sa base : elle fouette au lieu de basculer
  const base = Math.sin(w), bout = Math.sin(w - 0.9);
  const fixe = (os: Pt[], r: number[], semelle: number[]): Patte => ({ os, r, semelle });
  const y = m(42, 40.6, 34.6) - p * 0.5;
  const laine = pend(m(47.6, 49, 49.4), y + 2, m(4, 10, 11), m(-2, 0, -0.4) + base * 0.5);
  return {
    // croupe, dos, garrot qui monte vers la nuque, poitrail, ventre
    tronc: [
      M([18.8, 48 - s], [20.6, 49.4 - s], [24.4, 50]), M([25, 44 - s], [26.6, 46.2 - s], [29, 44.6 - s]), M([34, 44.4 - s], [35, 46.6 - s], [35.6, 38.6 - s]),
      M([42, 44], [42, 42.6], [41.6, 32 - s]), M([47, 43], [47, 31], [46.8, 25]), M([55, 43], [55, 31], [55, 26]), M([57.6, 48], [57.6, 42.6], [58.6 + p * 0.6, 33.4]),
      M([57, 54.6], [57, 54.6], [56.4 + p * 0.6, 41.6]), M([52, 60.4], [52, 60.4], [49, 50.4]), M([33, 60.6], [33, 60.6], [39, 60.6]), M([22, 60.4], [22, 60.4], [27, 60.4]), M([17.4, 55], [19, 55], [24, 56.4]),
    ],
    plastron: [
      M([51, 40], [51, 29], [51, 27]), M([60, 40], [60, 29], [61, 27]), M([61, 52], [61, 46], [62, 38]), M([57, 60], [57, 60], [57, 50]), M([48, 62], [48, 62], [51, 54]),
      M([45.6, 57], [45.6, 57], [48.6, 49]), M([46, 54], [46, 53], [47.4, 44]), M([48, 51], [48, 48.6], [48.4, 40]), M([50, 47], [50, 42], [50, 35]),
    ],
    // la cuisse repliée, le jarret au sol, le pied à plat
    arriere: fixe([M([27.6, 53 - b * 0.3], [28.4, 53 - b * 0.3], [31.6, 51.4]), M([31, 53.4], [32.2, 53.4], [34.4, 52.6]), M([31.6, 58.8], [32.4, 58.8], [35.6, 58.9]), M([38.4, 59], [39.4, 59], [43, 59.1])], [m(7, 6.2, 7.6), m(4.8, 4.6, 5.4), 1.9, 1.9], [0.6, 0, 2.2, 1.9]),
    arriereFond: fixe([M([28, 54], [28.6, 54], [32, 52.4]), M([32, 55], [33, 55], [36, 54]), M([31, 58], [31, 58], [34.6, 58]), M([36.6, 58.4], [37, 58.4], [40.4, 58.6])], [6, 4.8, 2, 1.8], [0.4, 0, 2, 1.7]),
    avant: fixe([M([44, 56], [44, 56], [48.6, 43.4]), M([54, 57.6], [54, 57.6], [49.6, 51.4]), M([54, 57.6], [54, 57.6], [49.6, 51.4]), M([61.6, 58], [61.6, 58], [50.4, 58.4])], [3.2, 2.6, 2.5, 2.2], [m(0.6, 0.6, 1.5), 0.1, m(2.6, 2.6, 3.2), m(2.4, 2.4, 2)]),
    avantFond: fixe([M([46, 56], [46, 56], [54.6, 42]), M([55, 57], [55, 57], [55.8, 50.6]), M([55, 57], [55, 57], [55.8, 50.6]), M([64, 57.6], [64, 57.6], [56.6, 58.4])], [2.6, 2.4, 2.3, 2], [m(0.4, 0.4, 1.4), 0.1, m(2.2, 2.2, 3), 1.9]),
    // éveillé, la queue balaie bout relevé ; endormi, elle revient lui tenir chaud
    queue: [M([18.4, 53], [22.6, 55], [26.4, 56]), M([3, 59], [12, 61 + base], [9.4 + base, 63]), M([41, 55 + bout * 0.8], [17.4 + bout * 3.6, 38 + Math.cos(w - 0.9) * 2], [16.4 + bout * 4.4, 35 - Math.abs(bout) * 1.6])],
    // la queue passe devant lui dès qu'il se couche, tant qu'elle est encore à côté
    devant: h < 0.97 ? 1 : 0,
    tete: [m(59, 55, 54.4), m(47, 30, 23) + p * 0.9 + (h < 1 ? b * (1 - h) * 0.7 : 0)],
    vent: Math.max(0, 1 - h) * 4,
    tic,
    penaud,
    cou: [m(51.4, 51.4, 51.8), y],
    pan: laine,
    panFond: laine.map(([a, c]): Pt => [a + 0.6, c - 0.6]),
    larg: 2.7,
    aile: 0.12 + b * 0.05,
    ...CALME,
  };
}

/** Il s'ébroue : la secousse part du museau et descend jusqu'au bout de la queue. */
export function ebroue(f: number, q = repos({ tete: 1.75, queue: 6, souffle: 0 })): Squelette {
  const w = (f / EBROUE) * TOUR;
  const onde = (retard: number, force: number) => Math.sin(w - retard) * force;
  const pousse = (p: Pt[], retard: number, force: number) => p.map(([x, y]): Pt => [x + onde(retard, force), y]);
  q.tete[0] += onde(0, 2.6);
  q.vent = 2 + onde(-0.6, 4);
  q.tic = Math.max(0, onde(1.6, 1));
  q.cou[0] += onde(0.7, 1.6);
  // nuque et poitrail d'abord, croupe ensuite
  q.tronc = q.tronc.map(([x, y], i) => [x + (i >= 3 && i <= 7 ? onde(1, 1.3) : onde(2.2, 0.9)), y]);
  q.plastron = pousse(q.plastron, 1, 1.3);
  q.pan = q.pan.map(([x, y], k) => [x + onde(1.4 + k * 0.5, 0.8 + k * 1.6), y - k * 0.6]);
  q.panFond = q.panFond.map(([x, y], k) => [x + onde(1.9 + k * 0.5, 0.8 + k * 1.8), y - k * 0.8]);
  q.queue = q.queue.map(([x, y], k) => [x + onde(2.6 + k * 0.7, k * 2.6), y]);
  return q;
}

/** Il court après sa queue. Son corps suit un cercle posé au sol, vu d'un peu haut :
 *  chaque morceau se place d'après son retard sur la tête, et le plus lointain se
 *  dessine d'abord. */
export function toupie(f: number, espece: Espece, look: Look): Grille {
  revet(espece);
  const { poil, ventre } = E;
  const g = new Grille();
  // il passe devant nous vers la droite, s'éloigne, revient par la gauche
  const phi = (0.25 - f / TOUPIE) * TOUR;
  const angle = (a: number, rayon = 1): [number, number, number] => [45 + Math.cos(a) * 15.5 * rayon, 54.4 + Math.sin(a) * 6 * rayon, Math.sin(a)];
  // un point se repère à sa distance derrière la tête, comptée à l'écran : vu de
  // profil ou de bout, le corps garde ainsi la même taille
  const lieu = (d: number, rayon = 1): [number, number, number] => {
    let a = phi, reste = Math.abs(d);
    while (reste > 0) {
      a += 0.02 * Math.sign(d);
      reste -= 0.02 * Math.hypot(Math.sin(a) * 15.5, Math.cos(a) * 6);
    }
    return angle(a, rayon);
  };
  const saut = Math.abs(Math.sin((f / TOUPIE) * TOUR * 2)) * 2;

  const CORPS = 26;
  const dessineQueue = () =>
    // elle prolonge la croupe, et son bout nargue le museau
    fouet(g, (d) => {
      const [x, y] = lieu(CORPS + 1 + d * 0.92, 1.14);
      return [x, y - 15 - saut - Math.sin((d / QUEUE.long) * Math.PI) * 3];
    });
  const dessineCorps = () => {
    // les pattes tricotent, deux par deux ; les plus lointaines d'abord
    const pattes = ([[4, 0.76, 0], [5, 1.18, 0.5], [21, 0.76, 0.5], [22, 1.18, 0]] as const)
      .map(([ret, ray, dec]) => {
        const w = (f / TOUPIE) * TOUR * 3 + dec * TOUR;
        const [x, y] = lieu(ret, ray), [px, py] = lieu(ret - Math.cos(w) * 4, ray);
        return { de: [x, y - 12 - saut] as Pt, pied: [px, py - 1.6 - Math.max(0, Math.sin(w)) * 4] as Pt };
      })
      .sort((a, b) => a.pied[1] - b.pied[1]);
    pattes.forEach(({ de, pied }, i) => {
      const cuisse = new Forme().fuseau(de, [(de[0] + pied[0]) / 2, (de[1] + pied[1]) / 2], 3.6, 2.6);
      const p = new Forme().fuseau([(de[0] + pied[0]) / 2, (de[1] + pied[1]) / 2], pied, 2.5, 2.1);
      const t = new Forme().joint(cuisse).joint(p);
      g.volume(t, i < 2 ? POIL_FOND : poil, 1);
      g.volume(p.part((_x, _y, k) => !cuisse.m[k]), i < 2 ? PATTE_FOND : E.patte, 1);
      g.cerne(t, i < 2 ? POIL_FOND.trait : poil.trait);
    });
    const c = new Forme();
    for (let i = 0; i <= 20; i++) {
      const u = i / 20, [x, y] = lieu(2 + u * (CORPS - 2));
      // poitrail, taille un peu fine, croupe
      const l = 7.8 - Math.sin(u * Math.PI) * 0.6 + u * 0.4;
      c.ellipse(x, y - 16 - saut, l, l);
    }
    g.volume(c, poil, 3);
    const [rx, ry] = lieu(14);
    robe(g, c, rx, ry - 14 - saut);
    // quand il vient vers nous, on voit son poitrail
    const [px, py] = lieu(2);
    const vers = -Math.cos(phi);
    if (vers > 0.4) g.volume(new Forme().ellipse(px - vers * 1.5, py - 14 - saut, 5, 7).dans(c), mat(ventre), 2);
    g.cerne(c, poil.trait);
    corps = c;
  };
  let corps = new Forme();
  const long = (d: number, h: number): Pt => {
    const [a, b] = lieu(d, 1.04);
    return [a, b - 16 - saut - h];
  };
  const dessineTete = () => {
    const [x, y] = lieu(-1, 0.96);
    const [nx, ny] = lieu(3, 0.98);
    const cy = y - 28.4 - saut;
    const dos = f === TOUPIE / 4, face = f === (TOUPIE * 3) / 4;
    // vu de dos, l'écharpe passe derrière la nuque, donc devant nous
    tenueRonde(g, look.tenue, long, [nx, ny - 19.6 - saut], corps, dos);
    if (E.ailes && !face) aile(g, long(8, 5), repos({ tete: 2, queue: 0, souffle: 0 }), 0.35, false);
    if (dos || face) teteFace(g, x, cy, dos, look.chapeau);
    else {
      const gauche = f > TOUPIE / 4 && f < (TOUPIE * 3) / 4;
      const t = new Grille();
      tete(t, gauche ? LARGEUR - 1 - 2 * RECUL - x : x, cy, 'rit', 5, 0, 0, look.chapeau);
      g.pose(t, gauche);
    }
    if (dos) colRond(g, look.tenue, [x, cy + 8]);
  };
  const plans: [number, () => void][] = [
    [lieu(CORPS + QUEUE.long / 2)[2], dessineQueue],
    [lieu(CORPS / 2)[2], dessineCorps],
  ];
  plans.sort((a, b) => a[0] - b[0]).forEach(([, d]) => d());
  // la tête domine le corps ; seule la queue, si elle passe devant, peut la masquer
  dessineTete();
  return g;
}

/** Valeur de chaque colonne à l'instant `t`, sans à-coup d'un temps fort au suivant */
export function entreTemps(table: number[][], t: number): number[] {
  const n = table.length;
  let i = 0;
  while (i < n - 2 && table[i + 1][0] <= t) i++;
  const [p, a, b, q] = [table[Math.max(0, i - 1)], table[i], table[i + 1], table[Math.min(n - 1, i + 2)]];
  const e = b[0] - a[0], u = (t - a[0]) / e;
  // Hermite : la vitesse en un temps fort se lit sur ses voisins
  const [h1, h2, h3, h4] = [2 * u ** 3 - 3 * u * u + 1, u ** 3 - 2 * u * u + u, -2 * u ** 3 + 3 * u * u, u ** 3 - u * u];
  return a.map((v, k) => {
    const va = i === 0 ? 0 : ((b[k] - p[k]) / (b[0] - p[0])) * e;
    const vb = i === n - 2 ? 0 : ((q[k] - v) / (q[0] - a[0])) * e;
    return h1 * v + h2 * va + h3 * b[k] + h4 * vb;
  });
}

/** Le coup de frein : [instant, hanche, épaule, tête, arrière de près, du fond, avant de
 *  près, du fond (x, hauteur), queue (milieu, bout), oreilles, bout de l'écharpe (depuis
 *  l'épaule), dos]. Le dernier temps est exactement `galop` à l'allure 0. */
const VERS_ARRET: number[][] = [
  // pris de court en pleine extension
  [0, 34, 38, 55, 40, 65.5, 25, 30, 3, 35, 4, 67, 2, 71, 3, 20, 32, 11, 27, 6, -21, -9, 0],
  // il plante tout devant lui
  [0.08, 32.4, 43.6, 52, 43, 61, 26, 40, 0, 44, 0, 64.6, 0, 67.6, 0, 22, 32, 15, 18, 1, -12, -9, 1],
  // le poids part en arrière, la croupe rase le sol ; queue, oreilles et écharpe filent devant
  [0.2, 30.8, 48.4, 47.8, 41.8, 55.4, 23.6, 42, 0, 46, 0, 61.2, 0, 64.2, 0, 24, 36, 27, 16, -5, 21, -1, 2],
  [0.38, 31.2, 49, 48.4, 42.4, 56.2, 25, 42.6, 0, 46.6, 0, 61, 0, 64, 0, 22, 36, 26, 18, -4, 22, 1, 2],
  [0.54, 31.6, 48, 48.8, 42, 57, 24.6, 42, 0, 46, 0, 60.6, 0, 63.6, 0, 22, 38, 25, 19, -3, 18, 4, 2],
  // plus rien ne glisse : l'élan le fait basculer sur les pattes avant
  [0.68, 37, 35, 54.6, 42, 64.4, 28.6, 35, 8, 39, 6.6, 60, 0, 63, 0, 28, 20, 22, 6, -2.6, 13, 10, 0.6],
  // il retombe, un peu trop loin en arrière ; l'écharpe revient et le dépasse
  [0.82, 33, 42.4, 52.4, 38.6, 59.6, 20.6, 33, 0, 38, 0, 59, 0, 60.6, 1.6, 21, 36, 9, 29, 2, -7, 9, 0.4],
  [0.92, 32.8, 40.4, 52.3, 39.2, 59.2, 22.2, 32.5, 0, 37.5, 0, 54.6, 2.2, 56, 0, 19, 43, 6.5, 46, -0.6, -1.4, 10.4, 0],
  [1, 32.6, 40, 52.4, 39, 59.4, 21.5, 32.5, 0, 37.5, 0, 51.5, 0, 55.5, 0, 19.6, 43, 11, 56, 0, -3, 8, 0],
];

export function derape(f: number): Squelette {
  // le temps `ARRET` tombe sur l'instant où il cesse de glisser
  const t = f <= ARRET ? (f / ARRET) * 0.54 : 0.54 + ((f - ARRET) / (DERAPE - 1 - ARRET)) * 0.46;
  const [, hx, hy, ex, ey, tx, ty, px, ph, fx, fh, nx, nh, ax, ah, q1x, q1y, q2x, q2y, vent, lx, ly, dos] = entreTemps(VERS_ARRET, t);
  // il vibre tant qu'il glisse
  const v = t > 0.14 && t < 0.54 ? (f % 2 ? 0.5 : -0.5) : 0;
  const pied = (x: number, haut: number): Pt => [x, SOL - 2.4 - Math.max(0, haut)];
  // l'attache glisse sous le menton quand le pan passe devant
  const avant = Math.min(1, Math.max(0, (lx + 3) / 16));
  const x0 = ex - 2 + avant * 8, y0 = ey - 3 - avant;
  const claque = Math.min(1, Math.abs(lx + 3) / 12);
  const laine = (dx: number, dy: number, w: number): Pt[] =>
    [0, 1, 2, 3].map((k) => [x0 + ((ex - 2 + lx + dx - x0) * k) / 3, y0 + ((ey + ly + dy - y0) * k) / 3 + Math.sin(f * 0.9 + k * 1.5 + w) * 0.9 * k * claque]);
  return {
    ...tronc([hx, hy], [ex, ey], dos),
    arriere: plie([hx + 1, hy + 3], pied(px, ph), -1, 5),
    arriereFond: plie([hx + 3, hy + 3], pied(fx, fh), -1, 5),
    avant: plie([ex - 1, ey + 4], pied(nx, nh), 1, 3.4),
    avantFond: plie([ex + 1, ey + 4], pied(ax, ah), 1, 3.4),
    queue: [[hx - 3.6, hy - 1], [q1x, q1y], [q2x + v * 2, q2y]],
    devant: 0,
    tete: [tx, ty + v],
    vent,
    tic: 0,
    penaud: 0,
    cou: [ex + 1.4 + claque * 1.6, ey - 6],
    pan: laine(0, 0, 0),
    panFond: laine(-3 * claque, 2 * claque, 1.2),
    larg: 2.7 - claque * 0.4,
    // il déploie tout pour freiner
    aile: 0.15 + claque * 0.85,
    ...CALME,
  };
}

/** Il s'assied : la croupe descend pendant que l'arrière rejoint les pattes avant, un
 *  pied après l'autre, puis elle s'enfonce un peu trop et remonte. */
export function assoit(f: number, debout = galop(0, 0), coucher = repos): Squelette {
  const t = f / (ASSISE - 1);
  const lisse = (a: number, b: number) => {
    const u = Math.min(1, Math.max(0, (t - a) / (b - a)));
    return u * u * (3 - 2 * u);
  };
  // au bout, il est dans la pose de repos, au nombre près
  const bas = coucher({ tete: 2 - 0.22 * Math.sin(lisse(0.55, 1) * Math.PI), queue: 6, souffle: 0 });
  const q = entre(debout, bas, lisse(0, 0.72));
  // chaque pied fait son pas à son tour, levé en chemin
  const pas = (cle: 'arriere' | 'arriereFond', a: number, b: number) => {
    const u = lisse(a, b), p = entre(debout, bas, u)[cle];
    q[cle] = { ...p, os: [q[cle].os[0], q[cle].os[1], p.os[2], [p.os[3][0], p.os[3][1] - Math.sin(u * Math.PI) * 2.2]] };
  };
  pas('arriere', 0.06, 0.42);
  pas('arriereFond', 0.3, 0.66);
  // la tête suit avec un temps de retard, la queue et l'écharpe avec deux
  const tard = entre(debout, bas, lisse(0.06, 0.82)), traine = entre(debout, bas, lisse(0.12, 0.95));
  q.tete = tard.tete;
  q.queue = [q.queue[0], entre(debout, bas, lisse(0, 0.4)).queue[1], traine.queue[2]];
  const ballant = Math.sin(lisse(0.1, 1) * Math.PI * 2) * 1.6;
  q.pan = q.pan.map(([x, y], k): Pt => [x + (ballant * k * k) / 9, y]);
  return q;
}

/** Ramassé, l'arrière déjà chargé, l'œil sur sa queue */
export function ramasse(): Squelette {
  const [h, e]: [Pt, Pt] = [[32, 46.4], [49.6, 45.4]];
  return {
    ...galop(0, 0),
    ...tronc(h, e, 1),
    arriere: plie([h[0] + 1, h[1] + 3], [34, SOL - 2.4], -1, 5.4),
    arriereFond: plie([h[0] + 3, h[1] + 3], [38, SOL - 2.4], -1, 5),
    avant: plie([e[0] - 1, e[1] + 4], [52, SOL - 2.4], 1, 3.4),
    avantFond: plie([e[0] + 1, e[1] + 4], [56, SOL - 2.4], 1, 3.4),
    // la queue déjà rabattue sur le dos : c'est elle qu'il va poursuivre
    queue: [[h[0] - 4, h[1] - 2], [10, 25], [38, 33]],
    tete: [57.4, 29.4],
    vent: 5,
    cou: [51.6, 40],
    pan: pend(48, 42, 10, -3),
    panFond: pend(48.6, 41.4, 9, -2),
    aile: 0.5,
  };
}

/** Rien ne passe sous le sol, et le trait du bas y est continu. */
function sousSol(g: Grille) {
  g.t.fill(null, (SEMELLE + 1) * LARGEUR);
  for (let i = SEMELLE * LARGEUR; i < (SEMELLE + 1) * LARGEUR; i++) if (g.t[i]) g.t[i] = E.poil.trait;
}
