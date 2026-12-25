/**
 * Les compagnons à quatre pattes : le renard qui mène le voyage, et les animaux du
 * vestiaire. Pixel art d'esprit manga : grosse tête, grands yeux à reflets. Rien
 * n'est saisi pixel à pixel, tout est *construit* : une pose empile des formes
 * (polygones, ellipses) sur une petite grille (`grille.ts`), et une `Espece` donne
 * les teintes, les oreilles, la queue et le museau. Ce fichier ne connaît que des
 * poses ; leur enchaînement est réglé dans voyage.ts.
 */
import { coiffe, tenueDevant, type Look } from './accessoires';
import { bouche, Grille, HAUTEUR, LARGEUR, SEMELLE, SOL, sousSol, TRAIT, yeux, type Yeux, type Pose, type Pt, type Regard } from './grille';

export interface Espece {
  /** Pelage : teinte de base, ombre, lumière */
  poil: [string, string, string];
  /** Ventre, joues et bout de la queue : base, ombre */
  ventre: [string, string];
  /** Chaussettes : patte de devant, patte du fond */
  patte: [string, string];
  conque: string;
  yeux: Yeux;
  truffe: string;
  oreilles: 'pointe' | 'chat' | 'lapin' | 'cornes' | 'ronde' | 'bois';
  queue: 'panache' | 'triple' | 'annelee' | 'fine' | 'epaisse' | 'pompon' | 'dragon';
  museau: 'long' | 'court';
  /** Joues en touffes, ou rondes */
  touffes: boolean;
  /** Robe : rayures, rosettes ou mouchetures, et leur teinte */
  robe?: ['rayures' | 'rosettes' | 'points', string];
  /** Marque sur le front */
  marque?: string;
  /** Teintes de la voilure */
  ailes?: [string, string];
}

export const ESPECES = {
  renard: {
    poil: ['#ee8434', '#b9501f', '#ffb765'], ventre: ['#fff3dc', '#e6c9a4'], patte: ['#5a2e2c', '#3c1c22'],
    conque: '#ffc9b0', yeux: { forme: 'vif', iris: ['#7a3f12', '#e8a83a'] }, truffe: TRAIT, oreilles: 'pointe', queue: 'panache', museau: 'long', touffes: true,
  },
  chat: {
    poil: ['#4a4560', '#2e2a42', '#77709a'], ventre: ['#6a6488', '#4a4560'], patte: ['#f0ecf6', '#b8b0cc'],
    conque: '#e8a0b4', yeux: { forme: 'fendu', iris: ['#5a9a2e', '#d4f060'] }, truffe: '#e88aa0', oreilles: 'chat', queue: 'fine', museau: 'court', touffes: false,
  },
  lapin: {
    poil: ['#f4ead8', '#c9b496', '#ffffff'], ventre: ['#ffffff', '#e2d6c4'], patte: ['#fff8ec', '#cdbb9f'],
    conque: '#f6a8b0', yeux: { forme: 'bille', iris: ['#3a1626', '#c04a6a'] }, truffe: '#e87a90', oreilles: 'lapin', queue: 'pompon', museau: 'court', touffes: false,
  },
  loup: {
    poil: ['#8494ae', '#54627e', '#b8c6da'], ventre: ['#f0f4fa', '#c2cddd'], patte: ['#3c465c', '#282f42'],
    conque: '#c8b4c4', yeux: { forme: 'percant', iris: ['#54627e', '#3fb4ec'], fard: '#2c3650' }, truffe: TRAIT, oreilles: 'pointe', queue: 'panache', museau: 'long', touffes: true,
  },
  kitsune: {
    poil: ['#fbf4f0', '#cbbdd0', '#ffffff'], ventre: ['#ffd9d2', '#eab0b4'], patte: ['#d8443e', '#9a2834'],
    conque: '#f0808a', yeux: { forme: 'ruse', iris: ['#7a2a10', '#ffc83a'], fard: '#d8443e' }, truffe: '#9a2834', oreilles: 'pointe', queue: 'triple', museau: 'long', touffes: true, marque: '#d8443e',
  },
  dragon: {
    poil: ['#3fa87a', '#1f6a58', '#8fe0a0'], ventre: ['#fbe6a0', '#d8b464'], patte: ['#2a7a64', '#184e48'],
    conque: '#e8d49a', yeux: { forme: 'reptile', iris: ['#e2763a', '#ffd84a'], fard: '#1f6a58' }, truffe: '#184e48', oreilles: 'cornes', queue: 'dragon', museau: 'long', touffes: false, ailes: ['#e2763a', '#a8442a'],
  },
  ours: {
    poil: ['#8a5a38', '#5c3824', '#b98a58'], ventre: ['#d8b088', '#b08860'], patte: ['#5c3824', '#3c2418'],
    conque: '#d8a888', yeux: { forme: 'bouton', iris: ['#2a1410', '#6a4028'], fard: '#5c3824' }, truffe: '#2a1410', oreilles: 'ronde', queue: 'pompon', museau: 'court', touffes: false,
  },
  raton: {
    poil: ['#8e8c98', '#5e5c6c', '#c0bec8'], ventre: ['#f0eef2', '#c4c0cc'], patte: ['#3a3846', '#26242f'],
    conque: '#e0c4c4', yeux: { forme: 'masque', iris: ['#2c2a38', '#f0c860'], fard: '#54505f' }, truffe: TRAIT, oreilles: 'ronde', queue: 'annelee', museau: 'long', touffes: true,
  },
  faon: {
    poil: ['#c8844a', '#945a30', '#e8b078'], ventre: ['#fff0dc', '#e0c4a0'], patte: ['#7a4a2c', '#54301e'],
    conque: '#f4c0a8', yeux: { forme: 'reveur', iris: ['#4a2814', '#c07840'], fard: '#e8a888' }, truffe: TRAIT, oreilles: 'bois', queue: 'pompon', museau: 'long', touffes: false, robe: ['points', '#fff0dc'],
  },
  panthere: {
    poil: ['#dfe4ee', '#a4adc2', '#ffffff'], ventre: ['#ffffff', '#ccd4e4'], patte: ['#c4ccdc', '#8c96ae'],
    conque: '#e8b8c8', yeux: { forme: 'glacial', iris: ['#2c6a9a', '#5ad8f8'], fard: '#5c6a88' }, truffe: '#c87890', oreilles: 'ronde', queue: 'epaisse', museau: 'court', touffes: false, robe: ['rosettes', '#6c7894'],
  },
  tigre: {
    poil: ['#f09030', '#b85c1c', '#ffbc60'], ventre: ['#fff6e6', '#e8ceaa'], patte: ['#fff6e6', '#d4b490'],
    conque: '#ffd0b8', yeux: { forme: 'felin', iris: ['#a87010', '#ffe04a'] }, truffe: '#d86070', oreilles: 'ronde', queue: 'fine', museau: 'court', touffes: false, robe: ['rayures', '#3a1c1c'],
  },
} satisfies Record<string, Espece>;

/** Ce qu'on est en train de dessiner */
let E: Espece = ESPECES.renard;
let look: Look;

/** Peint la robe sur le pelage nu déjà posé dans `c` ; (ox, oy) suit le corps, pour que
 *  les taches bougent avec lui */
function robe(c: Grille, ox: number, oy: number, bas = 99) {
  const r = (E as Espece).robe;
  if (!r) return;
  const [genre, teinte] = r;
  const mod = (a: number, n: number) => ((Math.round(a) % n) + n) % n;
  for (let y = 0; y < HAUTEUR; y++)
    for (let x = 0; x < LARGEUR; x++) {
      const i = y * LARGEUR + x;
      if (c.t[i] !== E.poil[0]) continue;
      const dx = Math.round(x - ox), dy = Math.round(y - (SEMELLE - SOL) - c.dy - oy);
      if (dy > bas) continue;
      const rang = Math.floor(dy / 6), u = mod(dx + (mod(rang, 2) ? 4 : 0), 8), v = mod(dy, 6);
      if (genre === 'rayures') {
        // elles partent du dos et s'effilent vers le ventre
        if (mod(dx + Math.round(Math.sin(dy * 0.5) * 1.4), 8) < (dy < -1 ? 2 : 1) && dy < 5 && dy !== 1) c.t[i] = teinte;
      } else if (genre === 'rosettes') {
        if ((v === 0 || v === 3) ? u === 1 || u === 2 : v < 3 && (u === 0 || (u === 3 && v === 2))) c.t[i] = teinte;
      } else if (dy < 3 && u < 2 && v < 1 + (mod(rang, 2) ? 1 : 0)) c.t[i] = teinte;
    }
}

/** La queue suit une courbe ; `gros` : son épaisseur quand elle est touffue. */
function queue(g: Grille, pts: Pt[], gros: number) {
  if (E.queue === 'pompon') {
    const [x, y] = [pts[0][0] - 3, pts[0][1] - 1];
    g.e(x, y, 5, 5, E.ventre[1]);
    g.e(x, y - 0.6, 4, 4, E.ventre[0]);
    return;
  }
  if (E.queue === 'triple') {
    // les deux queues du fond s'écartent en éventail
    for (const [dx, dy] of g.dy ? [[7, -11], [2, -5]] : [[13, -8], [6, -5]]) {
      const f = new Grille();
      f.dy = g.dy;
      panache(f, [pts[0], [pts[1][0] + dx, pts[1][1] + dy], [pts[2][0] + dx * 1.3, pts[2][1] + dy * 1.4]], gros * 0.86);
      f.cerne();
      g.pose(f);
    }
  }
  if (E.queue === 'panache' || E.queue === 'triple' || E.queue === 'annelee') return panache(g, pts, gros);
  const n = 30;
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, y] = courbe(pts, u);
    const r = E.queue === 'fine' ? 2.1 : E.queue === 'epaisse' ? 3.2 + u * 0.8 : 4.6 * (1 - u) + 1.3;
    const bague = (E as Espece).robe && i % 8 > 4 ? (E as Espece).robe![1] : null;
    g.e(x, y, r, r, bague ?? (u > 0.8 && E.queue === 'fine' ? E.poil[2] : E.poil[0]));
    if (E.queue === 'dragon' && i % 7 === 3) g.g([[x - 2, y - r + 1], [x, y - r - 3], [x + 2, y - r + 1]], E.ailes![0]);
  }
  if (E.queue === 'dragon') {
    const [x, y] = pts[2];
    g.g([[x + 3, y], [x, y - 5], [x - 6, y - 1], [x, y + 4]], E.ailes![0]);
  }
}

/** Point d'une Bézier quadratique */
function courbe([a, b, c]: Pt[], u: number): Pt {
  return [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * b[0] + u * u * c[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * b[1] + u * u * c[1]];
}

/** Panache : une suite de disques le long de la courbe, clair au bout. */
function panache(g: Grille, pts: Pt[], gros: number) {
  const n = 26;
  const en = (u: number) => courbe(pts, u);
  const rayon = (u: number) => 1.8 + Math.sin(Math.min(1, u * 1.12) * Math.PI * 0.86) * gros;
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, y] = en(u), r = rayon(u);
    g.e(x, y, r, r, u > 0.7 ? E.ventre[1] : E.poil[1]);
  }
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, y] = en(u), r = rayon(u);
    g.e(x, y - r * 0.2, r * 0.8, r * 0.76, u > 0.7 ? E.ventre[0] : E.poil[0]);
  }
  if (E.queue === 'annelee') {
    // anneaux sombres, bout noir
    for (let i = 0; i <= n; i++) {
      const u = i / n, [x, y] = en(u), r = rayon(u);
      g.e(x, y, r * 0.96, r * 0.96, u > 0.86 || i % 7 > 3 ? E.patte[0] : i % 7 === 0 ? E.poil[1] : E.poil[2]);
    }
    return;
  }
  for (let i = 5; i <= n * 0.62; i++) {
    const [x, y] = en(i / n);
    if (i % 5 < 3) g.p(x, y - rayon(i / n) * 0.62, E.poil[2]);
  }
}

/** Longue oreille de lapin, de la racine à la pointe */
function longue(g: Grille, x0: number, y0: number, x1: number, y1: number, teinte: string) {
  for (let i = 0; i <= 14; i++) {
    const u = i / 14;
    const r = 2 + Math.sin(u * Math.PI * 0.86 + 0.3) * 1.7;
    g.e(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, r, r, teinte);
  }
}

/** Tête de trois quarts ; `vent` couche les oreilles vers l'arrière */
function tete(cx: number, cy: number, regard: Regard, vent: number, tic = false): Grille {
  const g = new Grille();
  // oreille du fond
  const bas = regard === 'pleure' ? 9 : 0;
  if (E.oreilles === 'pointe') {
    g.g([[cx + 1, cy - 6], [cx + 5 - vent * 0.8, cy - 19 + bas], [cx + 11, cy - 4]], E.poil[1]);
    g.g([[cx + 4, cy - 7], [cx + 6 - vent * 0.7, cy - 14 + bas], [cx + 9, cy - 5]], E.patte[0]);
  } else if (E.oreilles === 'chat') {
    g.g([[cx + 1, cy - 6], [cx + 7 - vent * 0.6, cy - 16 + bas * 0.6], [cx + 11, cy - 4]], E.poil[1]);
    g.g([[cx + 4, cy - 7], [cx + 7 - vent * 0.5, cy - 12 + bas * 0.6], [cx + 9, cy - 5]], E.conque);
  } else if (E.oreilles === 'lapin') {
    longue(g, cx + 4, cy - 7, cx + 6 - vent * 1.5, cy - 24 + vent * 1.1 + bas * 1.6, E.poil[1]);
  } else if (E.oreilles === 'ronde') {
    g.e(cx + 7 - vent * 0.3, cy - 8.5 + bas * 0.35, 3.8, 3.8, E.poil[1]);
    g.e(cx + 7.4 - vent * 0.3, cy - 8 + bas * 0.35, 1.9, 1.9, E.conque);
  } else if (E.oreilles === 'bois') {
    ramure(g, cx + 4, cy - 8, 1, vent);
    g.g([[cx + 6, cy - 7], [cx + 13 - vent * 0.6, cy - 12 + bas], [cx + 11, cy - 4]], E.poil[1]);
  } else {
    g.g([[cx + 3, cy - 7], [cx + 4 - vent * 0.6, cy - 16], [cx + 9, cy - 6]], E.conque);
  }
  g.cerne();
  const t = new Grille();
  // crâne, joues touffues, museau
  t.e(cx, cy, 12, 10, E.poil[0]);
  const court = E.museau === 'court';
  if (E.touffes) {
    t.g([[cx - 11, cy + 1], [cx - 15, cy + 6], [cx - 10, cy + 6], [cx - 11, cy + 11], [cx - 4, cy + 9], [cx + 6, cy + 10], [cx + 10, cy + 5]], E.poil[0]);
    t.g([[cx - 11, cy + 3], [cx - 15, cy + 6], [cx - 10, cy + 6], [cx - 11, cy + 11], [cx - 4, cy + 9], [cx + 5, cy + 10.5], [cx + 16, cy + 8], [cx + 19, cy + 4.5], [cx + 14, cy + 2], [cx + 7, cy + 4], [cx - 4, cy + 3]], E.ventre[0]);
    t.g([[cx - 11, cy + 8], [cx - 4, cy + 7], [cx + 5, cy + 9], [cx + 15, cy + 7.5], [cx + 5, cy + 11], [cx - 4, cy + 9.6], [cx - 11, cy + 11]], E.ventre[1]);
  } else {
    t.e(cx - 2, cy + 3, 10.5, 7, E.poil[0]);
    if (!court) {
      t.g([[cx - 7, cy + 7], [cx + 2, cy + 3], [cx + 14, cy + 2], [cx + 19, cy + 4.5], [cx + 16, cy + 8], [cx + 5, cy + 10.5], [cx - 4, cy + 10]], E.ventre[0]);
      t.g([[cx - 5, cy + 9], [cx + 5, cy + 9], [cx + 15, cy + 7.5], [cx + 5, cy + 11], [cx - 4, cy + 10.6]], E.ventre[1]);
    }
  }
  // le visage de la panthère reste net : ses taches s'arrêtent au front
  robe(t, cx + 1, cy - 4, E.queue === 'epaisse' ? -2 : 99);
  if (court) {
    // bajoues rondes et petit nez
    t.e(cx + 7, cy + 5.5, 7, 4.8, E.ventre[0]);
    t.r(cx + 3, cy + 9, 7, 1, E.ventre[1]);
    t.r(cx + 10, cy + 3, 3, 2, E.truffe);
  } else {
    t.g([[cx + 6, cy - 2], [cx + 12, cy - 1], [cx + 18, cy + 4], [cx + 12, cy + 3.4], [cx + 7, cy + 4.4]], E.poil[0]);
    t.r(cx + 16, cy + 2, 4, 3, E.truffe);
    t.p(cx + 17, cy + 2, '#8a5a66');
  }
  if (E.marque) {
    t.r(cx + 4, cy - 9, 2, 4, E.marque);
    t.r(cx + 1, cy - 8, 2, 2, E.marque);
    t.r(cx + 7, cy - 8, 2, 2, E.marque);
  }
  // reflet du crâne
  t.l(cx - 5, cy - 7, cx + 1, cy - 8, 2, E.poil[2]);
  // le masque du raton reste, quoi que fassent ses yeux
  if (E.yeux.forme === 'masque') {
    t.g([[cx - 8, cy - 1], [cx - 3, cy - 4], [cx + 3, cy - 3], [cx + 4, cy + 1], [cx - 2, cy + 3], [cx - 7, cy + 3]], E.yeux.fard!);
    t.g([[cx + 6, cy - 3], [cx + 11, cy - 4], [cx + 13, cy], [cx + 11, cy + 2], [cx + 6, cy + 1]], E.yeux.fard!);
  }
  // yeux
  yeux(t, cx, cy, regard, E.yeux);
  t.r(cx - 7, cy + 4, 3, 1, '#ff9d80');
  t.r(cx + 9, cy + 5, 2, 1, '#ff9d80');
  bouche(t, cx, cy, regard, court ? -3 : 0);
  t.cerne();
  g.pose(t);
  // moustaches
  if (E.oreilles === 'chat' || E.queue === 'fine' || E.queue === 'epaisse') for (const dy of [4, 7]) g.l(cx - 14, cy + dy, cx - 9, cy + dy - 0.6, 1, '#f0ecf6');
  // la coiffe passe devant l'oreille du fond et derrière celle de devant
  coiffe(g, look.chapeau, cx, cy - (look.chapeau === 'lunettes' || look.chapeau === 'bandeau' ? 0 : 2), vent);
  oreille(g, cx, cy, vent, bas, tic);
  return g;
}

/** Petits bois de velours, à deux andouillers */
function ramure(g: Grille, x: number, y: number, sens: -1 | 1, vent: number) {
  const [b, c] = ['#8a6848', '#c8a478'], v = vent * 0.5;
  g.l(x, y, x + sens * 2 - v, y - 6, 2, b);
  g.l(x + sens * 2 - v, y - 6, x + sens - v * 1.6, y - 11, 2, c);
  g.l(x + sens * 2 - v, y - 5, x + sens * 6 - v, y - 9, 2, c);
}

function oreille(g: Grille, cx: number, cy: number, vent: number, bas: number, tic: boolean) {
  const o = new Grille();
  if (E.oreilles === 'lapin') {
    const [x, y] = [cx - 7 - vent * 1.7 + (tic ? -4 : 0), cy - 26 + vent * 1.2 + bas * 2 + (tic ? 4 : 0)];
    longue(o, cx - 5, cy - 7, x, y, E.poil[0]);
    o.l(cx - 5, cy - 11, x + (cx - 5 - x) * 0.2, y + 3, 2, E.conque);
    o.cerne();
    o.g([[cx - 8, cy - 4], [cx - 7, cy - 8], [cx - 3, cy - 8], [cx - 1, cy - 5]], E.poil[0]);
    return g.pose(o);
  }
  if (E.oreilles === 'ronde') {
    const [x, y] = [cx - 8 - vent * 0.4 + (tic ? -1 : 0), cy - 8 + bas * 0.35 + (tic ? 2 : 0)];
    o.e(x, y, 4.8, 4.8, E.poil[0]);
    o.e(x + 0.6, y + 0.6, 2.6, 2.6, E.conque);
    o.cerne();
    o.g([[cx - 10, cy - 3], [cx - 9, cy - 6], [cx - 4, cy - 8], [cx - 2, cy - 5]], E.poil[0]);
    return g.pose(o);
  }
  if (E.oreilles === 'bois') {
    ramure(o, cx - 3, cy - 8, -1, vent);
    const [x, y] = [cx - 19 - vent * 0.3, cy - 9 + vent * 0.4 + bas + (tic ? 3 : 0)];
    o.g([[cx - 9, cy - 1], [x + 3, y + 5], [x, y], [x + 7, y - 1], [cx - 5, cy - 7]], E.poil[0]);
    o.g([[cx - 10, cy - 3], [x + 4, y + 3.4], [x + 2, y + 1], [cx - 8, cy - 5]], E.conque);
    o.cerne();
    o.g([[cx - 9, cy - 1], [cx - 9, cy - 4], [cx - 4, cy - 7], [cx - 3, cy - 3]], E.poil[0]);
    return g.pose(o);
  }
  if (E.oreilles === 'cornes') {
    // corne annelée, et une nageoire sur la joue
    o.g([[cx - 8, cy - 5], [cx - 9 - vent * 0.6, cy - 12], [cx - 14 - vent * 0.6, cy - 18], [cx - 4, cy - 13], [cx - 1, cy - 7]], E.conque);
    o.l(cx - 8, cy - 9, cx - 3, cy - 11, 1, '#b89a5a');
    o.g([[cx - 9, cy + 1], [cx - 18, cy - 3], [cx - 16, cy + 2], [cx - 18, cy + 6], [cx - 9, cy + 6]], E.ailes![0]);
    o.cerne();
    return g.pose(o);
  }
  if (E.oreilles === 'chat') {
    const [x, y] = [cx - 9 - vent * 0.8 + (tic ? -2 : 0), cy - 17 + bas * 0.7 + (tic ? 2 : 0) + vent * 0.3];
    o.g([[cx - 11, cy - 3], [x, y], [cx + 1, cy - 8]], E.poil[0]);
    o.g([[cx - 8, cy - 5], [x + 1.4, y + 5], [cx - 2, cy - 7]], E.conque);
    o.cerne();
    o.g([[cx - 9, cy - 2], [cx - 9, cy - 5], [cx - 1, cy - 8], [cx + 1, cy - 5]], E.poil[0]);
    return g.pose(o);
  }
  const px = cx - 9 - vent + (tic ? -3 : 0), py = cy - 20 + bas + (tic ? 3 : 0) + vent * 0.35;
  o.g([[cx - 11, cy - 3], [px, py], [cx + 1, cy - 8]], E.poil[0]);
  o.g([[cx - 8, cy - 5], [px + 1.4, py + 5], [cx - 2, cy - 7]], E.conque);
  o.g([[px - 1.6, py + 5], [px, py], [px + 3, py + 5]], E.patte[0]);
  o.cerne();
  // la base de l'oreille se fond dans le crâne
  o.g([[cx - 9, cy - 2], [cx - 9, cy - 5], [cx - 1, cy - 8], [cx + 1, cy - 5]], E.poil[0]);
  g.pose(o);
}

/** Une patte en deux segments, de l'épaule ou de la hanche jusqu'au sol */
function patte(g: Grille, x0: number, y0: number, genou: Pt, pied: Pt, sombre: boolean, cuisse: number) {
  const [o, p] = sombre ? [E.poil[1], E.patte[1]] : [E.poil[0], E.patte[0]];
  g.l(x0, y0, genou[0], genou[1], cuisse, o);
  g.l(genou[0], genou[1], pied[0], pied[1], 4, p);
  g.r(pied[0] - 1, pied[1] - 1, 5, 3, p);
}

/** Aile de dragonneau, de l'épaule vers l'arrière ; `leve` : hauteur de la pointe */
function aile(g: Grille, x: number, y: number, leve: number) {
  const a = new Grille();
  a.dy = g.dy;
  a.g([[x + 2, y + 3], [x - 4, y - leve], [x - 11, y - leve * 0.5], [x - 21, y - leve * 0.72], [x - 16, y - leve * 0.05], [x - 21, y + 5], [x - 10, y + 3], [x - 6, y + 8]], E.ailes![0]);
  a.l(x, y + 1, x - 4, y - leve + 2, 2, E.ailes![1]);
  a.l(x - 1, y + 2, x - 19, y - leve * 0.62, 1, E.ailes![1]);
  a.cerne();
  g.pose(a);
}

function galop(f: number): Grille {
  const w = (f / 8) * Math.PI * 2;
  // +1 : bondissant, tout allongé ; -1 : ramassé, pattes croisées sous lui
  const s = Math.sin(w);
  const g = new Grille();
  g.dy = -Math.abs(s) * 5 - 1;
  const tangage = Math.cos(w) * 2.2;
  const hx = 30 - s * 2.5, hy = 41 + tangage;
  const ex = 53 + s * 2.5, ey = 40 - tangage;
  queue(g, [[hx - 5, hy - 2], [hx - 17, hy - 6 - tangage * 1.6], [hx - 27, hy - 1 + Math.cos(w - 1) * 5]], 5.6);
  g.cerne();

  const membre = (dec: number, avant: boolean, sombre: boolean, c: Grille) => {
    const a = Math.sin(w + dec) * (avant ? 1.05 : -1.0);
    const repli = Math.max(0, Math.cos(w + dec) * (avant ? 1 : -1));
    const [x0, y0] = avant ? [ex - 1, ey + 5] : [hx + 1, hy + 4];
    const lg = 17 - repli * 6;
    const pied: Pt = [x0 + Math.sin(a) * lg * 1.12, y0 + Math.cos(a) * lg];
    const pli = avant ? 3 + repli * 3 : -4 - repli * 2;
    patte(c, x0, y0, [x0 + Math.sin(a) * lg * 0.5 + pli * 0.6, y0 + Math.cos(a) * lg * 0.5], pied, sombre, avant ? 5 : 7);
  };
  const fond = new Grille();
  fond.dy = g.dy;
  membre(0.75, true, true, fond);
  membre(0.7, false, true, fond);
  fond.cerne();
  g.pose(fond);

  const c = new Grille();
  c.dy = g.dy;
  membre(0, false, false, c);
  membre(0, true, false, c);
  // tronc : croupe, rein, poitrail
  c.e(hx + 1, hy, 9, 8, E.poil[0]);
  c.e(ex - 2, ey, 9.5, 9, E.poil[0]);
  c.g([[hx, hy - 8], [ex - 2, ey - 9], [ex, ey + 8], [hx + 2, hy + 6.4]], E.poil[0]);
  c.g([[hx + 6, hy + 4], [ex - 6, ey + 5], [ex + 4, ey + 3], [ex + 1, ey + 9], [ex - 8, ey + 8.6], [hx + 7, hy + 6.6]], E.ventre[0]);
  c.g([[ex + 1, ey - 5], [ex + 8, ey - 2], [ex + 6, ey + 5], [ex, ey + 6]], E.ventre[0]);
  c.l(hx + 1, hy - 6, ex - 5, ey - 7, 1, E.poil[2]);
  c.e(hx - 1, hy + 2, 5, 4, E.poil[0]);
  robe(c, hx + 2, hy - 1);
  c.cerne();
  g.pose(c);
  if (E.ailes) aile(g, ex - 5, ey - 6, 15 + s * 9);
  const e = new Grille();
  e.dy = g.dy;
  tenueDevant(e, look.tenue, ex + 3, ey - 9, w + 7);
  g.pose(e);
  const h = tete(ex + 10, ey - 17 + g.dy + tangage * 0.4, 'ouvert', 7 + s);
  g.pose(h);
  return g;
}

/** Au repos : allongé, pattes devant, la tête haute ou posée dessus. */
function couche(p: { tete: number; regard: Regard; queue: number; souffle: number; oreille?: boolean }): Grille {
  const g = new Grille();
  const w = (p.queue / 12) * Math.PI * 2;
  const b = p.souffle;
  // la queue balaie paresseusement, bout relevé
  queue(g, [[18, 56], [7, 60], [9 + Math.sin(w) * 4, 42 + Math.cos(w) * 2]], 5.6);
  g.cerne();
  const hx = 60 - p.tete * 5;
  const hy = 49 - p.tete * 19 + (p.tete > 0.5 ? b : b * 0.6);
  const fond = new Grille();
  fond.l(46, 55, 58, 57, 5, E.poil[1]);
  fond.l(56, 57, 64, 57, 4, E.patte[1]);
  fond.cerne();
  g.pose(fond);
  const c = new Grille();
  // croupe, dos, poitrail qui monte vers la nuque
  c.e(24, 53 - b * 0.5, 11, 8 + b * 0.5, E.poil[0]);
  c.g([[20, 46 - b], [34, 45 - b], [44, 42 - p.tete * 6], [54, 42 - p.tete * 6], [57, 52], [54, 61], [20, 61]], E.poil[0]);
  c.g([[50, 43 - p.tete * 5], [56, 45 - p.tete * 5], [58, 53], [54, 60], [46, 59], [48, 50]], E.ventre[0]);
  c.g([[47, 55], [57, 54], [54, 60], [46, 60]], E.ventre[1]);
  c.l(20, 47 - b, 38, 45 - b, 1, E.poil[2]);
  c.e(25, 54, 8, 6.4, E.poil[2]);
  c.e(25.6, 54.6, 7.4, 5.8, E.poil[0]);
  c.r(24, 58, 13, 3, E.patte[0]);
  robe(c, 26, 52);
  c.cerne();
  g.pose(c);
  // pattes avant allongées devant lui
  const av = new Grille();
  av.l(42, 57, 54, 58, 5, E.poil[0]);
  av.l(53, 58.5, 63, 58.5, 4, E.patte[0]);
  av.cerne();
  g.pose(av);
  if (E.ailes) aile(g, 38, 46 - p.tete * 3, 5 + b);
  const e = new Grille();
  tenueDevant(e, look.tenue, 50, 42 - p.tete * 6, 0);
  g.pose(e);
  g.pose(tete(hx, hy, p.regard, 0, p.oreille));
  return g;
}

function aplati(f: number): Grille {
  const g = new Grille();
  queue(g, [[17, 57], [9, 57], [5, 56]], 3.6);
  g.cerne();
  const c = new Grille();
  // les quatre pattes en étoile, le ventre par terre
  c.l(20, 58, 9, 59.5, 4, E.patte[1]);
  c.l(44, 58, 58, 59.5, 4, E.patte[0]);
  c.e(33, 56 - f * 0.6, 18, 5.6 + f * 0.6, E.poil[0]);
  c.e(22, 55, 8, 6, E.poil[0]);
  c.l(18, 50, 38, 50 - f, 1, E.poil[2]);
  c.r(20, 58, 12, 3, E.patte[0]);
  robe(c, 28, 55);
  c.cerne();
  g.pose(c);
  if (E.ailes) aile(g, 36, 52, 1);
  const e = new Grille();
  tenueDevant(e, look.tenue, 46, 51, 0);
  g.pose(e);
  g.pose(tete(57, 50 + f, 'pleure', 3));
  sousSol(g);
  return g;
}

export function quadrupede(espece: Espece, p: Pose, l: Look): Grille {
  E = espece;
  look = l;
  switch (p.type) {
    case 'court':
      return galop(p.f);
    case 'couche':
      return couche(p);
    case 'aplati':
      return aplati(p.f);
  }
}
