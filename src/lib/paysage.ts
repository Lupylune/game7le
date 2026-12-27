/**
 * Le monde de Game7le, en pixels : neuf lieux que le renard traverse de gauche
 * à droite pendant un run — le lac de l'accueil, sept contrées (une par
 * épreuve), puis le sanctuaire où attend le coffre.
 *
 * Un lieu est une pile de plans transparents (ciel, lointain, milieu, sol), peints
 * une fois au pixel logique ; `lib/voyage.ts` les fait glisser à des vitesses
 * différentes. Les plans débordent de l'écran : leurs reliefs s'affaissent dans
 * cette marge, si bien que deux lieux voisins se raccordent sans couture.
 *
 * L'heure réelle (`lib/heure.ts`) décide du ciel, de l'astre et de la lumière :
 * chaque lieu donne trois ciels (jour, couchant, nuit), et ses teintes passent par
 * un éclairage commun au moment d'être peintes.
 *
 * Aucune image à charger, et tout est seedé : un lieu est le même à chaque visite,
 * à la lumière près.
 */
import type { Moment } from './heure';
import { dit } from './langue';
import { seededRng, type RNG } from './rng';

type Ctx = CanvasRenderingContext2D;
type Teintes = readonly string[];

/** Côté d'un pixel du décor, en pixels CSS. Entier : la grille reste nette. */
export function taillePixel(): number {
  return Math.max(2, Math.floor(Math.min(window.innerWidth / 320, window.innerHeight / 240)));
}

/** Ligne de marche et horizon du lac, en part de la hauteur */
export const SOL = 0.72;
const HORIZON = 0.42;

/** Le phare du lac : son axe et le pied de sa tour, en pixels du décor. */
const posPhare = (L: number, H: number) => ({ x: Math.round(L * 0.8), y: Math.round(H * HORIZON) + Math.round(H * 0.07) });
const HAUT_PHARE = 49;
/** Ce qu'il occupe à l'écran, îlot et fanion compris : c'est un bouton (`Scene`). */
export function cadrePhare(L: number, H: number) {
  const { x, y } = posPhare(L, H);
  return { x: x - 20, y: y - HAUT_PHARE - 18, l: 42, h: HAUT_PHARE + 26 };
}

/* ---------- Outils ---------- */

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
const trame = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

export function toile(l: number, h: number): [HTMLCanvasElement, Ctx] {
  const t = document.createElement('canvas');
  t.width = Math.max(1, Math.round(l));
  t.height = Math.max(1, Math.round(h));
  return [t, t.getContext('2d')!];
}

/** Éclairage en cours : chaque teinte peinte par `px` ou `degrade` y passe */
type Eclairage = (teinte: string) => string;
const TELLE_QUELLE: Eclairage = (t) => t;
let eclaire = TELLE_QUELLE;
function sous(e: Eclairage, peint: () => void) {
  const avant = eclaire;
  eclaire = e;
  try {
    peint();
  } finally {
    eclaire = avant;
  }
}

const px = (c: Ctx, teinte: string, x: number, y: number, l = 1, h = 1) => {
  c.fillStyle = eclaire(teinte);
  c.fillRect(Math.round(x), Math.round(y), Math.round(l), Math.round(h));
};

/** Dégradé vertical tramé (Bayer 4×4) : des aplats reliés par des points. */
function degrade(c: Ctx, l: number, y0: number, y1: number, teintes: Teintes) {
  const h = Math.round(y1 - y0);
  if (h <= 0) return;
  const img = c.createImageData(l, h);
  const t = teintes.map((hex) => parseInt(eclaire(hex).slice(1), 16));
  for (let y = 0; y < h; y++) {
    const p = (y / h) * (t.length - 1);
    const i = Math.floor(p);
    const f = Math.min(1, Math.max(0, (p - i - 0.3) / 0.6));
    for (let x = 0; x < l; x++) {
      const n = t[Math.min(t.length - 1, i + (f > trame(x, y) ? 1 : 0))];
      const o = (y * l + x) * 4;
      img.data[o] = n >> 16;
      img.data[o + 1] = (n >> 8) & 255;
      img.data[o + 2] = n & 255;
      img.data[o + 3] = 255;
    }
  }
  c.putImageData(img, 0, Math.round(y0));
}

function disque(c: Ctx, cx: number, cy: number, r: number, teinte: string, halo?: string) {
  for (const [rr, t] of (halo ? [[r * 1.35, halo], [r, teinte]] : [[r, teinte]]) as [number, string][])
    for (let y = -Math.floor(rr); y <= rr; y++) {
      const d = Math.round(Math.sqrt(rr * rr - y * y));
      if (rr === r) px(c, t, cx - d, cy + y, d * 2 + 1);
      else for (let x = -d; x <= d; x++) if ((x + y) % 2 === 0) px(c, t, cx + x, cy + y);
    }
}

/** Polygone plein, sans lissage */
function poly(c: Ctx, pts: [number, number][], teinte: string) {
  const ys = pts.map((q) => q[1]);
  for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
    const xs: number[] = [];
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const [xi, yi] = pts[i], [xj, yj] = pts[j];
      if (yi > y + 0.5 !== yj > y + 0.5) xs.push(xi + ((y + 0.5 - yi) / (yj - yi)) * (xj - xi));
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) if (xs[i + 1] - xs[i] >= 0.5) px(c, teinte, xs[i], y, xs[i + 1] - xs[i]);
  }
}

function nuages(c: Ctx, l: number, y0: number, y1: number, n: number, [bas, haut]: Teintes, rng: RNG, epais = 5) {
  for (let i = 0; i < n; i++) {
    const x = rng() * l, y = y0 + rng() * (y1 - y0), w = 22 + rng() * 60;
    for (let j = 0; j < epais; j++) {
      const r = w * (j < epais / 2 ? 0.3 + (0.7 * j * 2) / epais : 1 - (j - epais / 2) * 0.12);
      px(c, j < epais * 0.45 ? haut : bas, x - r / 2 + rng() * 8, y + j, r);
    }
  }
}

/** Gros cumulus : des disques posés sur une base plate */
function cumulus(c: Ctx, x: number, y: number, l: number, [ombre, corps, lumiere]: Teintes, rng: RNG) {
  const boules = Array.from({ length: Math.ceil(l / 7) }, (_, i, a = Math.ceil(l / 7)) => {
    const p = (i + 0.5) / a;
    return [x + p * l, y - Math.sin(p * Math.PI) * l * 0.16 - rng() * 3, 4 + Math.sin(p * Math.PI) * l * 0.13 + rng() * 2];
  });
  c.save();
  c.beginPath();
  c.rect(0, 0, c.canvas.width, Math.round(y) + 2);
  c.clip();
  boules.forEach(([a, b, r]) => disque(c, a, b + 1, r, ombre));
  boules.forEach(([a, b, r]) => disque(c, a - 1, b - 1, r * 0.92, corps));
  boules.forEach(([a, b, r]) => disque(c, a - r * 0.25, b - r * 0.35, r * 0.5, lumiere));
  c.restore();
}

/** Les reliefs s'affaissent dans la marge des plans. */
const affaisse = (x: number, W: number, M: number) => Math.min(1, Math.max(0, x / M), Math.max(0, (W - x) / M)) ** 0.7;

/** Chaîne de pics éclairés d'un côté ; `neige` : part du sommet recouverte */
function crete(c: Ctx, W: number, M: number, base: number, haut: number, pas: number, t: Teintes, rng: RNG, neige = 0, raide = 1.05) {
  const pics: [number, number][] = [];
  for (let x = -pas; x < W + pas * 2; x += pas * (0.7 + rng() * 0.6)) pics.push([x, haut * (0.45 + rng() * 0.55)]);
  let brut = 0;
  for (let x = 0; x < W; x++) {
    let y = 0, pente = 0;
    for (const [xp, hp] of pics) {
      const v = hp - Math.abs(x - xp) * (haut / pas) * raide;
      if (v > y) { y = v; pente = x - xp; }
    }
    if (x % 2 === 0) brut = Math.round(rng() * 2);
    const top = Math.round(base - (y + brut) * affaisse(x, W, M));
    px(c, pente < 0 ? t[1] : t[0], x, top, 1, base - top);
    if (neige && y > haut * (1 - neige)) px(c, t[2], x, top, 1, Math.max(1, (y - haut * (1 - neige)) * (pente < 0 ? 0.9 : 0.45) + brut));
  }
}

/** Collines douces */
function collines(c: Ctx, W: number, M: number, base: number, haut: number, onde: number, t: Teintes, rng: RNG) {
  const f = rng() * 9;
  for (let x = 0; x < W; x++) {
    const y = haut * (0.55 + 0.3 * Math.sin(x / onde + f) + 0.15 * Math.sin((x / onde) * 2.3 + f * 2));
    const top = Math.round(base - y * affaisse(x, W, M));
    px(c, t[0], x, top, 1, base - top);
    px(c, t[1], x, top, 1, 2);
    if ((x + top) % 7 === 0) px(c, t[1], x, top + 4 + rng() * 8, 1, 2);
  }
}

function pin(c: Ctx, x: number, bas: number, h: number, [sombre, clair]: Teintes, neige?: string) {
  px(c, sombre, x, bas - 2, 1, 2);
  for (let j = 0; j < h; j++) {
    const demi = Math.floor(((j % 4) + 1) * 0.5 + j * 0.22);
    px(c, sombre, x - demi, bas - 2 - h + j, demi * 2 + 1);
    if (demi > 0) px(c, neige && j % 4 < 2 ? neige : clair, x - demi, bas - 2 - h + j, Math.ceil(demi * (neige ? 1.2 : 0.7)));
  }
}

/** Efface les bords d'un plan en trame, pour qu'il se dissolve au lieu d'être coupé */
function dissout(c: Ctx, bord: number, gaucheSeule = false) {
  const { width: l, height: h } = c.canvas;
  const img = c.getImageData(0, 0, l, h);
  for (let x = 0; x < l; x++) {
    const p = (gaucheSeule ? x : Math.min(x, l - 1 - x)) / bord;
    if (p >= 1) continue;
    for (let y = 0; y < h; y++) if (trame(x, y) >= p) img.data[(y * l + x) * 4 + 3] = 0;
  }
  c.putImageData(img, 0, 0);
}

/* ---------- La lumière du moment ---------- */

type Ciels = Record<'jour' | 'couchant' | 'nuit', Teintes>;

const rvb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const hexa = (v: number[]) => '#' + v.map((n) => Math.round(Math.min(255, Math.max(0, n))).toString(16).padStart(2, '0')).join('');
/** Mélange de `a` vers `b` */
const mele = (a: string, b: string, p: number) => {
  const [u, v] = [rvb(a), rvb(b)];
  return hexa(u.map((n, i) => n + (v[i] - n) * p));
};
/** Mélange des trois lumières, selon leurs parts du moment */
const fondu = (m: Moment, jour: string, couchant: string, nuit: string) => {
  const [a, b, c] = [rvb(jour), rvb(couchant), rvb(nuit)];
  return hexa(a.map((n, i) => n * m.jour + b[i] * m.couchant + c[i] * m.nuit));
};
const cielDe = (l: Lieu, m: Moment): Teintes =>
  l.ciel.jour.map((t, i) => fondu(m, t, m.matin ? mele(l.ciel.couchant[i], '#f4b6cc', 0.25) : l.ciel.couchant[i], l.ciel.nuit[i]));

/** Ce qui luit de soi-même garde sa couleur à toute heure : fenêtres, lanternes, lave, œil du colosse, arbre d'or… */
const LUEURS = new Set(
  '#ffe48a #ffd86a #ffd23f #ffe9a0 #ffe08a #fff0a0 #fff0b0 #fff3c4 #ffb04a #ff9a4a #ff9a3a #ff8a2a #ff7a2a #e88a4a #e2552a #d8502a #c0482a #c0402a #ffe97a #7fe0c8 #c9fff0 #7fe8e0 #eaffff #c98aff #f6e6ff #ff5a4a #f4c84a #ffeaa0 #c98a2a #fff8d8 #e0a030'.split(' '),
);

/** L'éclairage d'un lieu : s'éclaircit le jour, se dore au couchant, bleuit la nuit */
function eclairage(l: Lieu, m: Moment): Eclairage {
  const { jour = 0, couchant = 1, nuit = 1 } = l.lumiere ?? {};
  const [j, s, n] = [jour * m.jour, couchant * m.couchant, nuit * m.nuit];
  if (j + s + n < 0.01) return TELLE_QUELLE;
  const soir = m.matin ? [1, 0.86, 0.9] : [1.02, 0.84, 0.76];
  const memo = new Map<string, string>();
  return (t) => {
    let r = memo.get(t);
    if (r === undefined) {
      const base = t.slice(0, 7);
      r = LUEURS.has(base)
        ? t
        : hexa(rvb(base).map((v, i) => {
            const clair = v + (255 - v) * j * [0.8, 0.78, 0.9][i];
            const dore = clair * (1 + (soir[i] - 1) * s);
            return dore * (1 - n) + (dore * [0.32, 0.37, 0.52][i] + [7, 11, 28][i]) * n;
          })) + t.slice(7);
      memo.set(t, r);
    }
    return r;
  };
}

/** Où est l'astre : il monte à gauche, culmine, puis redescend à droite */
function posAstre(L: number, horizon: number, m: Moment): [number, number] {
  return [Math.round(L * (0.08 + 0.84 * m.course)), Math.round(horizon * (1.02 - 0.84 * Math.max(0, Math.sin(Math.PI * m.course)) ** 0.65))];
}

function etoiles(c: Ctx, L: number, horizon: number, m: Moment, rng: RNG) {
  // elles s'allument une à une à mesure que la nuit tombe
  for (let i = 0; i < L * 0.45; i++) {
    const vive = rng() < 0.27, x = rng() * L, y = rng() ** 1.3 * horizon * 0.8;
    if (rng() < m.nuit * 1.3 - 0.3) px(c, vive ? '#f4f4e4' : '#8ea0cc', x, y);
  }
}

function astre(c: Ctx, L: number, horizon: number, m: Moment, l: Lieu, ciel: Teintes) {
  const [x, y] = posAstre(L, horizon, m);
  const fond = ciel[Math.min(ciel.length - 1, Math.max(0, Math.round((y / horizon) * (ciel.length - 1))))];
  if (m.astre === 'soleil') {
    const teinte = mele(m.matin ? '#ffe2c4' : '#ffd79a', '#fffbe2', m.jour);
    disque(c, x, y, l.astres?.soleil ?? 12, teinte, mele(fond, teinte, 0.55));
    return;
  }
  // dans le ciel encore clair, la lune est pâle
  const r = l.astres?.lune ?? 11;
  disque(c, x, y, r, mele(fond, '#f2f1de', 0.45 + 0.55 * m.nuit), mele(fond, '#c8d4ea', 0.28));
  const mer = mele(fond, '#cfd0c8', 0.4 + 0.6 * m.nuit);
  for (const [a, b, k] of [[-0.32, -0.24, 0.17], [0.27, 0.13, 0.22], [-0.1, 0.44, 0.12], [0.4, -0.38, 0.09]])
    disque(c, Math.round(x + a * r), Math.round(y + b * r), Math.max(1, k * r), mer);
}

/* ---------- Un lieu ---------- */

/** Dimensions communes, en pixels logiques */
export interface Gabarit {
  L: number;
  H: number;
  /** Ligne de marche */
  sol: number;
  /** Marges des plans lointains et du sol, de chaque côté de l'écran */
  M: number;
  MS: number;
}
export function gabarit(L: number, H: number): Gabarit {
  return { L, H, sol: Math.round(H * SOL), M: Math.round(L * 0.25), MS: Math.round(L * 0.6) };
}

export interface Plans {
  ciel: HTMLCanvasElement;
  loin: HTMLCanvasElement;
  milieu: HTMLCanvasElement;
  sol: HTMLCanvasElement;
}

/** Ce qui flotte dans l'air, animé par `dessineAir` */
export type Air = { teintes: Teintes; n: number; vx: number; vy: number; zigzag: number; clignote?: boolean; taille?: number; halo?: string };

export interface Lieu {
  id: string;
  nom: string;
  ciel: Ciels;
  /** Rayons du soleil et de la lune, quand ce lieu les veut plus grands */
  astres?: { soleil?: number; lune?: number };
  /** Force de l'éclairage : 1 par défaut le soir et la nuit, 0 le jour. Un lieu peint
   *  d'emblée au crépuscule ou de nuit s'en passe, et s'éclaircit le jour. */
  lumiere?: { jour?: number; couchant?: number; nuit?: number };
  fond?: (c: Ctx, g: Gabarit, rng: RNG, m: Moment) => void;
  loin: (c: Ctx, W: number, g: Gabarit, rng: RNG) => void;
  milieu: (c: Ctx, W: number, g: Gabarit, rng: RNG) => void;
  /** Sol : [crête claire, herbe, chemin clair, chemin, ombre du chemin, premier plan…] */
  terre: { crete: Teintes; chemin: Teintes; avant: Teintes };
  /** Décor posé au bord du chemin, derrière le renard */
  bord: (c: Ctx, W: number, g: Gabarit, rng: RNG) => void;
  /** Premier plan, au bas de l'écran */
  devant?: (c: Ctx, W: number, g: Gabarit, rng: RNG) => void;
  air: Air;
  /** Détails mobiles, calés sur le plan du milieu (`dx` : son décalage) */
  vivant?: (c: Ctx, g: Gabarit, t: number, dxLoin: number, dxMilieu: number, dxSol: number, m: Moment) => void;
}

/** Répartit des choses le long d'un plan : pas moyen, jamais deux fois le même écart */
function seme(W: number, pas: number, rng: RNG, f: (x: number, i: number) => void) {
  let i = 0;
  for (let x = pas * rng(); x < W; x += pas * (0.6 + rng() * 0.8)) f(Math.round(x), i++);
}

function touffe(c: Ctx, x: number, y: number, t: Teintes, rng: RNG, h = 5) {
  for (let i = 0; i < 5; i++) px(c, t[i % t.length], x + i, y - 1 - rng() * h, 1, h + 1);
}

function champignon(c: Ctx, x: number, bas: number, h: number, l: number, [chap, ombre, points]: Teintes, pied = '#e8dcc0') {
  px(c, pied, x - l * 0.1, bas - h, Math.max(2, l * 0.22), h);
  px(c, '#b3a488', x + l * 0.06, bas - h, Math.max(1, l * 0.08), h);
  const n = Math.round(l * 0.42);
  for (let j = 0; j < n; j++) {
    const d = Math.sqrt(1 - (1 - (j + 1) / n) ** 2) * l * 0.5;
    px(c, chap, x - d, bas - h - n + j, d * 2 + 1);
    px(c, ombre, x + d * 0.35, bas - h - n + j, d * 0.65 + 1);
  }
  px(c, points, x - l * 0.25, bas - h - n * 0.55, Math.max(1, l * 0.14), Math.max(1, l * 0.09));
  px(c, points, x + l * 0.04, bas - h - n * 0.8, Math.max(1, l * 0.1), Math.max(1, l * 0.07));
  px(c, points, x + l * 0.22, bas - h - n * 0.35, Math.max(1, l * 0.1), Math.max(1, l * 0.07));
}

const LAC = {
  jour: { ciel: ['#4a86c4', '#74a8d8', '#a0c8e4', '#c8dfe6', '#eef0d8'], nuage: ['#cfe0ea', '#f8faf4'], loin: ['#6f8fae', '#8fb0c8', '#f4f8f8'], pres: ['#4a7078', '#5f8a88'], eau: ['#bfe0e0', '#6fb4c0', '#3f8fa4', '#2c7088'], reflet: '#f4fbf0', pierre: ['#b0aeb4', '#8a8894', '#646478'], pins: ['#24524a', '#357058'], rive: ['#3a7050', '#549060', '#8cbc68'], crete: ['#9ccc6c', '#5c9c5c', '#3a7050'], chemin: ['#d0ac7c', '#ac865c', '#7c6048'], avant: ['#3a7050', '#2c5648', '#1e3a3c', '#14262e'] },
  couchant: { ciel: ['#50608a', '#8a7391', '#cc8d80', '#efb983', '#f9dfa6'], nuage: ['#e9b08d', '#f6cf9e'], loin: ['#8b7590', '#a88590', '#f3d5b5'], pres: ['#4f5a72', '#66708a'], eau: ['#d9b48d', '#7fa39c', '#3f7f85', '#2c6470'], reflet: '#fbe6b4', pierre: ['#8d8793', '#6c6779', '#4c4a5e'], pins: ['#1f3f3b', '#2b5347'], rive: ['#2f5a4b', '#3f7355', '#6d9a5c'], crete: ['#7fae63', '#4a8058', '#2f5a4b'], chemin: ['#b8956a', '#97744f', '#6d5340'], avant: ['#2f5a4b', '#24443f', '#182c33', '#101c26'] },
  nuit: { ciel: ['#0b1020', '#131c38', '#1f2f55', '#33486e', '#4d6480'], nuage: ['#263a5e', '#34496c'], loin: ['#253453', '#2f4164', '#9fb0c4'], pres: ['#16233a', '#1e2e49'], eau: ['#46607c', '#254560', '#17324a', '#102638'], reflet: '#c9d6dc', pierre: ['#5d6480', '#444b66', '#2e3450'], pins: ['#0b1f26', '#12302f'], rive: ['#12302f', '#1a4039', '#2c5a48'], crete: ['#2c5a48', '#1a4039', '#12302f'], chemin: ['#4a4238', '#3a332f', '#2a2628'], avant: ['#12302f', '#102529', '#0d1a22', '#0b141c'] },
};
type PaletteLac = typeof LAC.jour;
/** Les teintes du lac à ce moment ; il a ses trois palettes et se passe d'éclairage */
function paletteLac(m: Moment): PaletteLac {
  const { jour, couchant, nuit } = LAC;
  const r: Record<string, string | string[]> = {};
  for (const k of Object.keys(jour) as (keyof PaletteLac)[]) {
    const [a, b, c] = [jour[k], couchant[k], nuit[k]];
    r[k] = typeof a === 'string' ? fondu(m, a, b as string, c as string) : a.map((t, i) => fondu(m, t, b[i], c[i]));
  }
  return r as PaletteLac;
}

/** Bivouac de l'accueil, en coordonnées du plan de sol */
export const FEU_X = 0.968;
function motif(c: Ctx, lignes: string[], teintes: Record<string, string>, x: number, y: number) {
  lignes.forEach((ligne, j) => [...ligne].forEach((k, i) => teintes[k] && px(c, teintes[k], x + i, y + j)));
}
const FEU = [
  ['...r....', '..rr..r.', '..ror.r.', '.rooorr.', '.royoor.', 'rroyyoor', 'royyyyor', '.oywwyo.'],
  ['....r...', '.r..rr..', '.r.ror..', '.rroor..', 'rrooyor.', 'royyyorr', 'royywyor', '.oywwyo.'],
  ['..r.....', '..rr....', '.rror.r.', '.rooorr.', 'rrooyor.', 'rooyyoor', 'royywyor', '.oywwyo.'],
];

function lac(m: Moment): Lieu {
  const P = paletteLac(m);
  return {
    id: 'lac',
    nom: dit('Le lac du départ', 'The home lake'),
    ciel: { jour: LAC.jour.ciel, couchant: LAC.couchant.ciel, nuit: LAC.nuit.ciel },
    lumiere: { couchant: 0, nuit: 0 },
    fond: (c, { L, H }, rng) => {
      const hz = H * HORIZON;
      nuages(c, L, hz * 0.1, hz * 0.66, 9, P.nuage, rng, 4);
    },
    loin: (c, W, { H, M }, rng) => {
      const hz = Math.round(H * HORIZON);
      crete(c, W, M, hz, hz * 0.42, 46, P.loin, rng, 0.38);
      crete(c, W, M, hz, hz * 0.2, 30, P.pres, rng);
      // le lac fait partie du lointain : il glisse avec ses montagnes
      const [t, e] = toile(W, H);
      degrade(e, W, hz, H * SOL + 8, P.eau);
      px(e, P.reflet, 0, hz, W);
      for (let i = 0; i < W * 0.7; i++) px(e, P.eau[rng() < 0.5 ? 1 : 2], rng() * W, hz + 2 + rng() ** 1.5 * (H * (SOL - HORIZON) - 4), 2 + rng() * 7);
      dissout(e, M * 0.8);
      c.drawImage(t, 0, 0);
    },
    milieu: (c, _W, { H, L, M }, rng) => {
      const phare = posPhare(L, H);
      const x = M + phare.x;
      const y = phare.y;
      for (let j = 0; j < 7; j++) px(c, P.rive[j < 1 ? 2 : j < 3 ? 1 : 0], x - 17 - j * 2 + (j > 4 ? 6 : 0), y - 1 + j, 35 + j * 4 - (j > 4 ? 12 : 0));
      const ht = HAUT_PHARE;
      px(c, P.pierre[1], x - 6, y - ht, 13, ht);
      px(c, P.pierre[0], x - 6, y - ht, 4, ht);
      px(c, P.pierre[2], x + 5, y - ht, 2, ht);
      for (let k = 0; k < 7; k++) {
        px(c, P.pierre[2], x - 6, y - ht + k * 7 + 6, 13);
        px(c, m.nuit > 0.5 ? '#ffd23f' : '#ffe48a', x + (k % 2 ? 1 : -2), y - ht + k * 7 + 2, 2, 3);
      }
      for (let j = 0; j < 11; j++) {
        px(c, '#7a3a33', x - j * 0.85, y - ht - 11 + j, j * 1.7 + 1);
        px(c, '#b4645a', x - j * 0.85, y - ht - 11 + j, j * 0.85);
      }
      px(c, P.pierre[0], x, y - ht - 17, 1, 7);
      px(c, '#ffd23f', x + 1, y - ht - 17, 5, 2);
      pin(c, x - 14, y + 1, 12, P.pins);
      pin(c, x + 13, y + 1, 16, P.pins);
      for (let j = 0; j < 24; j += 2) px(c, j % 4 ? P.pierre[1] : '#ffe48a', x - 5 + rng() * 3, y + 9 + j, 8 - j / 4);
    },
    terre: { crete: P.crete, chemin: P.chemin, avant: P.avant },
    bord: (c, W, { sol, L, MS }, rng) => {
      seme(W, 15, rng, (x) => {
        // le centre de l'écran reste ouvert sur le lac
        const e = Math.abs((x - MS) / L - 0.5);
        if (e < 0.3) return;
        pin(c, x, sol + 1, 24 + rng() * 34 * Math.min(1.3, e * 2), P.pins);
      });
      seme(W, 22, rng, (x) => touffe(c, x, sol, [P.crete[0], P.crete[1]], rng, 3));
      const xf = MS + Math.round(L * FEU_X);
      px(c, '#4a2c1c', xf - 5, sol, 11, 2);
      px(c, '#7a4a2c', xf - 4, sol - 1, 9);
    },
    air: { teintes: ['#ffe9b8', '#ffd98a'], n: 10, vx: 0.05, vy: -0.05, zigzag: 3, clignote: true },
    vivant: (c, { L, H, sol }, t, dxLoin, _m, dxSol) => {
      const hz = Math.round(H * HORIZON);
      if (dxLoin === 0) {
        // le reflet suit l'astre
        const [xa] = posAstre(L, hz, m);
        for (let y = hz + 1; y < sol - 6; y += 2) {
          const l = 2 + ((y * 7 + (t >> 2) * 5) % 9);
          px(c, P.reflet, xa - l / 2 + ((y * 3 + (t >> 2)) % 5) - 2, y, l);
        }
        for (let i = 0; i < L / 9; i++) if ((i * 13 + (t >> 1)) % 11 < 3) px(c, P.reflet, (i * 53) % L, hz + 3 + ((i * 29) % (sol - hz - 12)), 2);
      }
      const xf = Math.round(L * FEU_X) + dxSol;
      if (xf < -20) return;
      px(c, '#ff8a2a55', xf - 8 - (t % 3), sol + 2, 17 + (t % 3) * 2);
      motif(c, FEU[t % 3], { r: '#e2552a', o: '#ff8a2a', y: '#ffd23f', w: '#fff3c4' }, xf - 4, sol - 8);
      for (let i = 0; i < 9; i++) {
        const a = (t * 0.5 + i * 8.3) % 60;
        if (a < 46 || t % 2) px(c, a < 18 ? '#ffd23f' : a < 38 ? '#ff8a2a' : '#c0482a', xf + Math.sin(a / 6 + i * 2) * (2 + a / 9) + (i % 3) - 1, sol - 9 - a * 1.1);
      }
    },
  };
}

/* ---------- Les sept contrées et le sanctuaire ---------- */

function tronc(c: Ctx, x: number, bas: number, l: number, [sombre, corps, clair]: Teintes, rng: RNG) {
  for (let y = 0; y < bas; y++) {
    const pied = Math.max(0, (y - bas + 22) / 22) ** 2 * l * 0.7;
    const cime = Math.max(0, (26 - y) / 26) ** 2 * l * 0.6;
    const e = l / 2 + pied + cime;
    px(c, corps, x - e, y, e * 2);
    px(c, sombre, x + e * 0.25, y, e * 0.75);
    px(c, clair, x - e, y, Math.max(1, l * 0.12));
  }
  for (let i = 0; i < l * 1.6; i++) px(c, rng() < 0.5 ? sombre : clair, x - l * 0.4 + rng() * l * 0.8, rng() * bas, 1, 4 + rng() * 9);
}

const foret: Lieu = {
  id: 'foret',
  nom: dit('La forêt aux lucioles', 'The firefly forest'),
  ciel: {
    jour: ['#2f6a6a', '#4f9480', '#86bf90', '#c2e0a0', '#eef2c0'],
    couchant: ['#2a3a44', '#5a5a50', '#a87a50', '#e0a860', '#f6d890'],
    nuit: ['#081820', '#0e2a34', '#1a444a', '#2e6460', '#4f8a78'],
  },
  loin: (c, W, { H, sol, M }, rng) => {
    seme(W, 26, rng, (x) => {
      const a = affaisse(x, W, M);
      const l = 5 + rng() * 6;
      px(c, '#3f7f70', x, H * 0.04 + (1 - a) * sol, l, sol);
      px(c, '#5a9a80', x, H * 0.04 + (1 - a) * sol, 1, sol);
    });
    collines(c, W, M, sol, sol * 0.18, 30, ['#2f6a5f', '#4a8a70'], rng);
    seme(W, 14, rng, (x) => disque(c, x, -2 + rng() * 14, 12 + rng() * 12, '#2f6a5f'));
  },
  milieu: (c, W, { sol, M }, rng) => {
    // rais de lumière
    seme(W, 70, rng, (x) => { for (let y = 0; y < sol; y++) for (let i = 0; i < 12; i++) if ((i + y) % 3 === 0 && trame(x + i, y) > y / sol) px(c, '#d9eeb0', x + i - y * 0.35, y); });
    seme(W - 2 * M * 0.4, 62, rng, (x0, i) => {
      const x = x0 + M * 0.4;
      tronc(c, x, sol, 17 + rng() * 14, ['#132e33', '#1f4744', '#2f6654'], rng);
      if (i % 2) for (let k = 0; k < 3; k++) {
        // champignons en étagère, qui luisent
        const y = sol * (0.35 + k * 0.16 + rng() * 0.06);
        px(c, '#7fe0c8', x + 8, y, 11); px(c, '#3fa595', x + 8, y + 1, 9); px(c, '#c9fff0', x + 10, y - 1, 6);
      }
    });
    seme(W, 13, rng, (x) => disque(c, x, -4 + rng() * 9, 10 + rng() * 13, rng() < 0.5 ? '#173a3a' : '#1f4a42'));
    seme(W, 9, rng, (x) => px(c, '#2a5c4c', x, 8 + rng() * 10, 1, 8 + rng() * 26));
  },
  terre: { crete: ['#7fc46a', '#3f8a5a', '#25584a'], chemin: ['#8a7350', '#6b573f', '#4a3f33'], avant: ['#25584a', '#1a3f3b', '#12292e', '#0c1a20'] },
  bord: (c, W, { sol }, rng) => {
    seme(W, 58, rng, (x, i) => {
      const t = i % 3 === 0 ? ['#d9566a', '#9c3350', '#ffe9e0'] : i % 3 === 1 ? ['#5fc8d8', '#2f8299', '#eaffff'] : ['#e8a04a', '#a8622c', '#fff2d0'];
      const h = 14 + rng() * 34;
      champignon(c, x, sol + 1, h, h * 0.95, t);
      champignon(c, x + h * 0.5 + 4, sol + 1, h * 0.35, h * 0.45, t);
      // une porte et une fenêtre : on habite les plus grands
      if (h > 34) { px(c, '#5a3a26', x - 1, sol - 7, 5, 8); px(c, '#ffe48a', x, sol - 17, 3, 3); }
    });
    seme(W, 11, rng, (x) => touffe(c, x, sol, ['#7fc46a', '#3f8a5a', '#25584a'], rng, 5));
  },
  devant: (c, W, { H }, rng) => seme(W, 34, rng, (x) => touffe(c, x, H * 0.93, ['#1a3f3b', '#22504a'], rng, 14)),
  air: { teintes: ['#fff6a0', '#d8ff9a'], n: 34, vx: 0.1, vy: -0.08, zigzag: 7, clignote: true, taille: 2, halo: '#d8ff9a44' },
  vivant: (c, { L, sol }, t, _l, dx) => {
    // des paires d'yeux s'ouvrent entre les troncs, puis se referment
    for (let i = 0; i < 6; i++) {
      const p = (t + i * 37) % 110;
      if (p > 46 || p % 23 === 11) continue;
      const x = ((i * 83 + 40 + Math.floor((t + i * 37) / 110) * 57) % L) + dx, y = sol * (0.55 + ((i * 7) % 5) * 0.07);
      px(c, '#0d2226', x - 2, y - 1, 9, 4);
      px(c, '#ffe97a', x - 1, y, 2, 2);
      px(c, '#ffe97a', x + 4, y, 2, 2);
    }
    // spores qui montent des champignons
    for (let i = 0; i < 12; i++) {
      const a = (t * 0.7 + i * 9) % 60;
      px(c, i % 2 ? '#c9fff0' : '#ffe9e0', ((i * 61) % L) + dx + Math.sin(a / 7 + i) * 3, sol - 14 - a, 1, 1);
    }
  },
};

const AILE = 26;
/** Moulins du plan de milieu : abscisses en part de la largeur, taille */
const MOULINS: [number, number][] = [[0.3, 1], [0.52, 0.7], [0.72, 1.15]];
const moulins: Lieu = {
  id: 'moulins',
  nom: dit('La plaine des moulins', 'The windmill plain'),
  ciel: {
    jour: ['#4a7fc0', '#7fb0dc', '#b8d9e0', '#f2ecc6'],
    couchant: ['#50608a', '#a8748c', '#e8926e', '#fbd090'],
    nuit: ['#0c1430', '#18284e', '#2c4470', '#4a6488'],
  },
  fond: (c, { L, sol }, rng) => {
    cumulus(c, L * 0.06, sol * 0.42, 90, ['#b9cfe0', '#f2f6f4', '#ffffff'], rng);
    cumulus(c, L * 0.58, sol * 0.3, 120, ['#b9cfe0', '#f2f6f4', '#ffffff'], rng);
    cumulus(c, L * 0.36, sol * 0.6, 64, ['#c8d8de', '#f6f4e8', '#ffffff'], rng);
  },
  loin: (c, W, { sol, M }, rng) => {
    crete(c, W, M, sol, sol * 0.3, 60, ['#7f9fb8', '#9ab8c8', '#e6eef0'], rng, 0.2, 0.9);
    collines(c, W, M, sol, sol * 0.2, 44, ['#7fae7a', '#a0c888'], rng);
  },
  milieu: (c, W, { sol, M }, rng) => {
    collines(c, W, M, sol, sol * 0.17, 60, ['#5f9a5c', '#8cc070'], rng);
    MOULINS.forEach(([p, k]) => {
      const x = Math.round(W * p), b = Math.round(sol - sol * 0.09), h = Math.round(56 * k);
      poly(c, [[x - 11 * k, b + 12], [x + 11 * k, b + 12], [x + 7 * k, b - h], [x - 7 * k, b - h]], '#f0e2c4');
      poly(c, [[x + 3 * k, b + 12], [x + 11 * k, b + 12], [x + 7 * k, b - h], [x + 2 * k, b - h]], '#c4ab88');
      poly(c, [[x - 10 * k, b - h + 1], [x + 10 * k, b - h + 1], [x, b - h - 14 * k]], '#c25a48');
      poly(c, [[x, b - h + 1], [x + 10 * k, b - h + 1], [x, b - h - 14 * k]], '#8a3a38');
      px(c, '#6b4a34', x - 3, b + 1, 6, 11); px(c, '#ffe9a0', x - 2, b - h * 0.5, 4, 5); px(c, '#8a6a4a', x - 9 * k, b - h * 0.28, 18 * k, 2);
    });
    // maisonnettes
    seme(W * 0.8, 74, rng, (x0) => {
      const x = x0 + W * 0.1, b = sol - 6;
      px(c, '#f3e6c8', x, b - 10, 16, 16); px(c, '#cdb48c', x + 11, b - 10, 5, 16);
      poly(c, [[x - 3, b - 9], [x + 19, b - 9], [x + 14, b - 20], [x + 2, b - 20]], '#d08a4a');
      px(c, '#6b4a34', x + 6, b, 4, 6); px(c, '#7fb0c8', x + 2, b - 6, 3, 3);
    });
  },
  terre: { crete: ['#f6dc7a', '#d9ac45', '#7a9a4a'], chemin: ['#d8b888', '#b8935f', '#8a6b48'], avant: ['#6f9446', '#4a7040', '#2c4a38', '#182a2c'] },
  bord: (c, W, { sol }, rng) => {
    // blé
    for (let x = 0; x < W; x++) {
      const h = 9 + 5 * Math.sin(x / 37) + rng() * 4;
      px(c, rng() < 0.5 ? '#e2b850' : '#c4923a', x, sol - h, 1, h);
      if (rng() < 0.55) px(c, '#ffe99a', x, sol - h - 1, 1, 3);
    }
    seme(W, 90, rng, (x) => { px(c, '#7a5a3c', x, sol - 12, 2, 13); px(c, '#7a5a3c', x + 16, sol - 12, 2, 13); px(c, '#a07a50', x - 3, sol - 9, 24, 2); px(c, '#a07a50', x - 3, sol - 4, 24, 2); });
    seme(W, 26, rng, (x, i) => { px(c, '#4a7040', x, sol - 5, 1, 6); px(c, ['#e2553f', '#ffffff', '#6f8fe0'][i % 3], x - 1, sol - 7, 3, 3); px(c, '#ffd23f', x, sol - 6); });
  },
  devant: (c, W, { H }, rng) => seme(W, 30, rng, (x, i) => { touffe(c, x, H * 0.92, ['#3a5c3a', '#4a7040'], rng, 10); px(c, ['#c4483a', '#d8d0c0'][i % 2], x + 2, H * 0.92 - 13, 4, 3); }),
  air: { teintes: ['#ffffff', '#ffd8e0', '#fff2b0'], n: 22, vx: 0.5, vy: 0.12, zigzag: 5, taille: 2 },
  vivant: (c, { L, sol, M }, t, _l, dx) => {
    const W = L + 2 * M;
    MOULINS.forEach(([p, k], i) => {
      const x = Math.round(W * p) - M + dx, y = Math.round(sol - sol * 0.09) - Math.round(56 * k) - 3;
      if (x < -40 || x > L + 40) return;
      for (let a = 0; a < 4; a++) {
        const w = t * 0.045 + i + (a * Math.PI) / 2, cx = Math.cos(w), cy = Math.sin(w);
        for (let r = 2; r < AILE * k; r++) {
          px(c, '#5a3f30', x + cx * r, y + cy * r, 2, 2);
          if (r > 6) for (let e = 2; e < 7 * k; e += 1) px(c, (r + e) % 5 ? '#fbf3dc' : '#cdb894', x + cx * r - cy * e, y + cy * r + cx * e);
        }
      }
      px(c, '#3a2a24', x - 1, y - 1, 4, 4);
    });
  },
};

const desert: Lieu = {
  id: 'desert',
  nom: dit('Le désert des colosses', 'The desert of giants'),
  ciel: {
    jour: ['#3f86c0', '#78b4d4', '#b8d8d4', '#f0e4b8', '#fdf0c8'],
    couchant: ['#7a3f68', '#b85a62', '#e88f5c', '#f8c476', '#fdeab0'],
    nuit: ['#120c2c', '#281a48', '#4a2c5c', '#74446a', '#a86a74'],
  },
  astres: { soleil: 24, lune: 14 },
  lumiere: { jour: 0.12, couchant: 0 },
  loin: (c, W, { sol, M }, rng) => {
    seme(W - 2 * M, 95, rng, (x0) => {
      // mesas
      const x = x0 + M * 0.8, l = 30 + rng() * 34, h = sol * (0.2 + rng() * 0.16);
      poly(c, [[x, sol], [x + 6, sol - h], [x + l, sol - h], [x + l + 9, sol]], '#b0605c');
      poly(c, [[x + l * 0.6, sol], [x + l * 0.6, sol - h], [x + l, sol - h], [x + l + 9, sol]], '#8a4658');
      for (let j = 4; j < h; j += 7) px(c, '#c9786a', x + 5, sol - h + j, l * 0.55);
    });
    collines(c, W, M, sol, sol * 0.13, 52, ['#d08858', '#eeb074'], rng);
  },
  milieu: (c, W, { sol, L, M }, rng) => {
    // tête de colosse à demi ensevelie
    const x = Math.round(M + L * 0.66), b = sol, h = Math.round(sol * 0.5);
    poly(c, [[x - 34, b], [x - 32, b - h * 0.72], [x - 22, b - h], [x + 16, b - h * 1.03], [x + 30, b - h * 0.78], [x + 33, b]], '#c98a62');
    poly(c, [[x + 6, b], [x + 8, b - h * 1.02], [x + 16, b - h * 1.03], [x + 30, b - h * 0.78], [x + 33, b]], '#96604e');
    px(c, '#7a4644', x - 24, b - h * 0.66, 17, 5); px(c, '#7a4644', x + 5, b - h * 0.66, 15, 5); // arcades
    px(c, '#4a2c38', x - 22, b - h * 0.58, 13, 6); px(c, '#4a2c38', x + 7, b - h * 0.58, 11, 6);
    px(c, '#7fe8e0', x - 17, b - h * 0.55, 4, 3); // une lueur dort dans l'œil
    poly(c, [[x - 6, b - h * 0.6], [x + 3, b - h * 0.6], [x + 6, b - h * 0.3], [x - 10, b - h * 0.3]], '#dca076');
    px(c, '#7a4644', x - 16, b - h * 0.18, 28, 3);
    px(c, '#e8b888', x - 32, b - h * 0.86, 60, 3); px(c, '#7a4644', x - 32, b - h * 0.8, 62, 1);
    for (let i = 0; i < 26; i++) px(c, rng() < 0.5 ? '#7a4644' : '#e8b888', x - 30 + rng() * 58, b - rng() * h * 0.95, 2 + rng() * 5, 1);
    // main dressée
    const m = Math.round(M + L * 0.17);
    poly(c, [[m - 9, b], [m - 11, b - 30], [m + 12, b - 30], [m + 10, b]], '#c98a62');
    poly(c, [[m + 3, b], [m + 3, b - 30], [m + 12, b - 30], [m + 10, b]], '#96604e');
    [[-11, 22], [-5, 30], [1, 32], [7, 25]].forEach(([d, f]) => { px(c, '#c98a62', m + d, b - 30 - f, 5, f); px(c, '#96604e', m + d + 4, b - 30 - f, 1, f); px(c, '#7a4644', m + d, b - 30 - f * 0.5, 5, 1); });
    poly(c, [[m + 11, b - 16], [m + 20, b - 32], [m + 24, b - 28], [m + 13, b - 8]], '#96604e');
    collines(c, W, M, sol, sol * 0.075, 38, ['#d99a62', '#f6c888'], rng);
  },
  terre: { crete: ['#ffe2a4', '#eebb74', '#d0925a'], chemin: ['#f3cd92', '#dcab70', '#b07c52'], avant: ['#c98a58', '#94604a', '#573a3c', '#2a2028'] },
  bord: (c, W, { sol }, rng) => {
    seme(W, 130, rng, (x, i) => {
      if (i % 2) {
        // cage thoracique d'une bête immense
        for (let k = 0; k < 5; k++) for (let a = 0; a < 26; a++) {
          const w = (a / 26) * 1.7;
          px(c, a > 17 ? '#fff6e0' : '#e6d2b0', x + k * 11 + Math.sin(w) * 9, sol - 1 - (1 - Math.cos(w)) * 20 * (1 - Math.abs(k - 2) * 0.13), 3, 2);
        }
      } else {
        const h = 24 + rng() * 14;
        px(c, '#5a8a5c', x, sol - h, 6, h); px(c, '#3a6650', x + 4, sol - h, 2, h); px(c, '#5a8a5c', x - 7, sol - h * 0.7, 4, h * 0.35); px(c, '#5a8a5c', x - 7, sol - h * 0.4, 8, 4); px(c, '#3a6650', x + 9, sol - h * 0.85, 4, h * 0.4); px(c, '#3a6650', x + 5, sol - h * 0.5, 8, 4); px(c, '#ff8fa0', x + 1, sol - h - 2, 4, 2);
      }
    });
    seme(W, 40, rng, (x) => { px(c, '#b07c52', x, sol - 3, 5 + rng() * 6, 4); px(c, '#eebb74', x, sol - 4, 4, 1); });
  },
  air: { teintes: ['#fff0c8', '#f6c888'], n: 26, vx: 0.9, vy: 0.05, zigzag: 2 },
  vivant: (c, { L, sol }, t, _l, dx, dxSol) => {
    // l'œil du colosse s'éveille lentement
    const x = Math.round(L * 0.66) + dx, h = Math.round(sol * 0.5);
    const v = Math.sin(t / 13);
    if (v > -0.2) px(c, v > 0.6 ? '#eaffff' : '#7fe8e0', x - 17, sol - h * 0.55, 4, 3);
    if (v > 0.5) for (let i = 0; i < 14; i++) if (trame(i, 1) > 0.5) px(c, '#7fe8e0', x - 22 + i, sol - h * 0.55 - 2 + (i % 5), 1, 1);
    // un virevoltant traverse, en rebonds
    const p = (t * 2.2) % (L * 2.4), q = p + dxSol;
    if (p < L + 30) {
      const y = sol - 6 - Math.abs(Math.sin(p / 17)) * 13;
      for (let a = 0; a < 26; a++) px(c, a % 3 ? '#a8713e' : '#d9a05c', q + Math.cos(a * 1.9 + p / 9) * (2 + (a % 5)), y + Math.sin(a * 1.9 + p / 9) * (2 + (a % 5)));
    }
    // voiles de sable au ras du sol
    for (let i = 0; i < 7; i++) px(c, '#ffeec088', ((i * 97 + t * (3 + (i % 3))) % (L + 40)) - 30 + dxSol, sol - 2 - (i % 4) * 3, 14 + (i % 3) * 7);
  },
};

function ile(c: Ctx, x: number, y: number, l: number, rng: RNG, [herbe, clair, roche, ombre]: Teintes) {
  const h = l * 0.55;
  for (let j = 0; j < h; j++) {
    const e = (l / 2) * (1 - (j / h) ** 1.5) + rng() * 2;
    px(c, roche, x - e, y + j, e * 2);
    px(c, ombre, x + e * 0.2, y + j, e * 0.8);
  }
  for (let i = 0; i < l; i++) px(c, herbe, x - l / 2 + i, y - 2, 1, 3 + rng() * 5);
  px(c, clair, x - l / 2, y - 3, l, 2);
}
const PIERRES_ILE = ['#6fae6a', '#b8e08c', '#a88fa8', '#75628c'];
const iles: Lieu = {
  id: 'iles',
  nom: dit('Les îles célestes', 'The sky islands'),
  ciel: {
    jour: ['#4f8ae0', '#84b4f0', '#b8d4f8', '#e4e4fa', '#fff4e8'],
    couchant: ['#5a5aa8', '#a07cc8', '#e09cc0', '#fbc0b0', '#ffe4c0'],
    nuit: ['#10143c', '#20265c', '#3c3c80', '#645a9c', '#9080b4'],
  },
  fond: (c, { L, sol }, rng) => {
    cumulus(c, L * 0.02, sol * 0.55, 110, ['#c8b4e0', '#f6e6f4', '#ffffff'], rng);
    cumulus(c, L * 0.62, sol * 0.72, 150, ['#d8bcdc', '#fbe9f0', '#ffffff'], rng);
  },
  loin: (c, W, { sol, M }, rng) => {
    seme(W - M, 80, rng, (x0) => {
      const x = x0 + M / 2, y = sol * (0.2 + rng() * 0.4), l = 22 + rng() * 26;
      ile(c, x, y, l, rng, ['#8fb8a8', '#b8dcc0', '#b0a4d0', '#8f86bc']);
      px(c, '#f0e8ff', x - 3, y - 10, 6, 8); poly(c, [[x - 6, y - 9], [x + 6, y - 9], [x, y - 17]], '#d89ab8');
    });
    for (let i = 0; i < 9; i++) cumulus(c, W * 0.04 + (W * 0.92 * i) / 9, sol + 2, 80, ['#cdb8e4', '#f3e4f6', '#ffffff'], rng);
  },
  milieu: (c, _W, { sol, M, L }, rng) => {
    const pose = (p: number, py: number, l: number, quoi: number) => {
      const x = Math.round(M + L * p), y = Math.round(sol * py);
      ile(c, x, y, l, rng, PIERRES_ILE);
      if (quoi === 0) {
        // temple à colonnes
        for (let k = 0; k < 5; k++) { px(c, '#fdf8ee', x - 22 + k * 10, y - 29, 5, 27); px(c, '#c8b8d8', x - 19 + k * 10, y - 29, 2, 27); }
        px(c, '#fdf8ee', x - 26, y - 34, 52, 5); poly(c, [[x - 28, y - 33], [x + 28, y - 33], [x, y - 47]], '#f4c84a'); poly(c, [[x, y - 33], [x + 28, y - 33], [x, y - 47]], '#c98a2a');
        disque(c, x, y - 38, 2, '#fff6d0');
      } else {
        // cerisier
        px(c, '#6b4a4a', x - 2, y - 20, 4, 19); px(c, '#6b4a4a', x - 9, y - 22, 9, 3);
        [[-10, -27, 9], [2, -33, 12], [13, -25, 8], [-2, -23, 8]].forEach(([a, b, r]) => { disque(c, x + a + 1, y + b + 1, r, '#d87a9c'); disque(c, x + a, y + b - 1, r * 0.85, '#f6a8c0'); disque(c, x + a - 2, y + b - 3, r * 0.4, '#ffdbe6'); });
      }
      // cascade qui se perd dans le vide
      const xc = x + l * 0.32;
      for (let j = 0; j < sol - y; j++) for (let i = 0; i < 6; i++) if (trame(i, j) > j / (sol - y) - 0.15) px(c, i % 3 ? '#d6f2ff' : '#8fd0ec', xc + i, y - 1 + j);
    };
    pose(0.2, 0.62, 74, 1);
    pose(0.72, 0.5, 96, 0);
    pose(0.47, 0.36, 44, 1);
  },
  terre: { crete: ['#d6f0a0', '#8cc878', '#5a9a78'], chemin: ['#fff4e0', '#e4d2d8', '#b49cc0'], avant: ['#a88fb8', '#7a6aa0', '#4a4474', '#262848'] },
  bord: (c, W, { sol }, rng) => {
    seme(W, 100, rng, (x) => {
      // arche de marbre et lanterne
      px(c, '#fdf8ee', x, sol - 44, 6, 45); px(c, '#c8b8d8', x + 4, sol - 44, 2, 45); px(c, '#fdf8ee', x + 30, sol - 44, 6, 45); px(c, '#c8b8d8', x + 34, sol - 44, 2, 45);
      px(c, '#fdf8ee', x - 4, sol - 50, 44, 6); px(c, '#f4c84a', x - 6, sol - 53, 48, 3); px(c, '#8a6aa0', x + 17, sol - 44, 1, 6); px(c, '#ffe48a', x + 15, sol - 38, 5, 6); px(c, '#c98a2a', x + 14, sol - 39, 7, 1);
    });
    seme(W, 20, rng, (x, i) => { touffe(c, x, sol, ['#b8e08c', '#8cc878'], rng, 4); px(c, ['#ffffff', '#f6a8c0', '#92a8e8'][i % 3], x + 2, sol - 7, 3, 2); });
  },
  devant: (c, W, { H }, rng) => { for (let i = 0; i < 8; i++) cumulus(c, (W * i) / 8 - 10, H * 0.99, 90, ['#4a4474', '#6a5e98', '#8a7cb4'], rng); },
  air: { teintes: ['#ffd0de', '#ffffff', '#f6a8c0'], n: 30, vx: 0.45, vy: 0.22, zigzag: 6, taille: 2 },
  vivant: (c, { L, sol }, t, dxLoin, dx) => {
    // l'eau des cascades file
    for (const [p, py, l] of [[0.2, 0.62, 74], [0.72, 0.5, 96], [0.47, 0.36, 44]]) {
      const x = Math.round(L * p) + l * 0.32 + dx, y = Math.round(sol * py);
      for (let j = (t * 3) % 12; j < (sol - y) * 0.8; j += 12) {
        px(c, '#ffffff', x + 1, y + j, 1, 5);
        px(c, '#ffffff', x + 4, y + ((j + 6) % ((sol - y) * 0.8)), 1, 4);
      }
      for (let i = 0; i < 4; i++) px(c, '#ffffffaa', x - 3 + ((i * 5 + t) % 12), sol - 6 - ((t + i * 3) % 8), 2, 1);
    }
    // un vol d'oiseaux blancs
    const x0 = ((t * 1.1) % (L + 120)) - 60 + dxLoin;
    for (let i = 0; i < 5; i++) {
      const x = x0 - Math.abs(i - 2) * 9, y = sol * 0.24 + (i - 2) * 6 + Math.sin(t / 9 + i) * 2, b = (t + i) % 4 < 2 ? -2 : 1;
      px(c, '#ffffff', x, y, 3);
      px(c, '#ffffff', x - 3, y + b, 3);
      px(c, '#e8dcff', x + 3, y + b, 3);
    }
  },
};

function cristal(c: Ctx, x: number, bas: number, h: number, l: number, [clair, corps, ombre]: Teintes, penche = 0) {
  const p = penche * h;
  poly(c, [[x - l / 2, bas], [x - l / 2 + p * 0.8, bas - h * 0.8], [x + p, bas - h], [x + l / 2 + p * 0.8, bas - h * 0.75], [x + l / 2, bas]], corps);
  poly(c, [[x + l * 0.1, bas], [x + l * 0.1 + p, bas - h * 0.9], [x + p, bas - h], [x + l / 2 + p * 0.8, bas - h * 0.75], [x + l / 2, bas]], ombre);
  poly(c, [[x - l / 2, bas], [x - l / 2 + p * 0.8, bas - h * 0.8], [x - l * 0.2 + p * 0.85, bas - h * 0.86], [x - l * 0.25, bas]], clair);
}
const GLACE = ['#e8ffff', '#8fd8ea', '#4a94bc'];
const givre: Lieu = {
  id: 'givre',
  nom: dit('Les cimes de givre', 'The frost peaks'),
  ciel: {
    jour: ['#3a78b8', '#6aa4d4', '#9cc8e4', '#cce4ee', '#f0f8fa'],
    couchant: ['#3a4a8a', '#7a6aa8', '#c088b0', '#f0b0b0', '#fde0d0'],
    nuit: ['#0e1a40', '#1c3a70', '#356f9c', '#7fbccc', '#d6eef0'],
  },
  lumiere: { couchant: 0.6, nuit: 0.4 },
  fond: (c, { L, sol }, _rng, m) => {
    // aurore : trois rideaux, qui ne se lèvent qu'à la nuit
    if (m.nuit > 0) [['#6ff0c0', 0.12, 0], ['#5fc0f0', 0.2, 2], ['#c08af0', 0.07, 4]].forEach(([t, p, f]) => {
      for (let x = 0; x < L; x++) {
        const y = sol * (+p + 0.06 * Math.sin(x / 34 + +f) + 0.03 * Math.sin(x / 13 + +f)), h = sol * 0.2 + 9 * Math.sin(x / 6);
        for (let j = 0; j < h; j++) if (trame(x, j) > 1.35 - m.nuit + (j / h) * 0.65) px(c, t as string, x, y + j);
      }
    });
  },
  loin: (c, W, { sol, M }, rng) => {
    crete(c, W, M, sol, sol * 0.62, 58, ['#5f8fb8', '#9ccade', '#ffffff'], rng, 0.55, 1.1);
    crete(c, W, M, sol, sol * 0.34, 36, ['#3f6f9c', '#6fa8c8', '#eafaff'], rng, 0.45, 1.05);
  },
  milieu: (c, W, { sol, M }, rng) => {
    seme(W - 2 * M * 0.5, 66, rng, (x0, i) => {
      const x = x0 + M * 0.5, h = sol * (0.24 + rng() * 0.26);
      cristal(c, x + 13, sol, h * 0.55, 13, GLACE, 0.25); cristal(c, x - 12, sol, h * 0.6, 12, GLACE, -0.25); cristal(c, x, sol, h, 17, i % 3 ? GLACE : ['#f6e0ff', '#c0a0ec', '#7a64b8'], 0.02);
    });
    seme(W, 13, rng, (x) => pin(c, x, sol + 1, (16 + rng() * 22) * affaisse(x, W, M), ['#24506a', '#356f84'], '#f4fdff'));
  },
  terre: { crete: ['#ffffff', '#dff4fa', '#a8d4e4'], chemin: ['#f0fbff', '#cce6f0', '#94bcd4'], avant: ['#7fb0cc', '#4f7fa4', '#2c4c70', '#162840'] },
  bord: (c, W, { sol }, rng) => {
    seme(W, 72, rng, (x, i) => {
      if (i % 3 === 1) {
        // bonhomme de neige coiffé d'un seau
        disque(c, x, sol - 6, 8, '#cfe6f0'); disque(c, x - 1, sol - 7, 7, '#ffffff'); disque(c, x, sol - 18, 5, '#ffffff'); px(c, '#1c3a70', x, sol - 20, 1, 2); px(c, '#1c3a70', x + 3, sol - 20, 1, 2); px(c, '#f08a3a', x + 3, sol - 18, 4, 1); px(c, '#c04a4a', x - 5, sol - 14, 11, 2); px(c, '#6f7a94', x - 3, sol - 28, 7, 6);
      } else { cristal(c, x, sol + 1, 16 + rng() * 14, 7, GLACE, 0.15); cristal(c, x - 6, sol + 1, 10, 5, GLACE, -0.3); }
    });
    seme(W, 17, rng, (x) => { px(c, '#ffffff', x, sol - 2, 8 + rng() * 8, 3); px(c, '#ffffff', x + 2, sol - 3, 5, 1); });
  },
  devant: (c, W, { H }, rng) => seme(W, 60, rng, (x) => cristal(c, x, H, 16 + rng() * 16, 10, ['#5f94b8', '#3a668c', '#264a6c'], rng() * 0.4 - 0.2)),
  air: { teintes: ['#ffffff', '#d6f2ff'], n: 60, vx: -0.18, vy: 0.55, zigzag: 4, taille: 2 },
  vivant: (c, { L, sol }, t, dxLoin, dx, _s, m) => {
    // l'aurore ondule : des colonnes claires qui se déplacent
    if (dxLoin === 0 && m.nuit > 0.6) for (let x = 0; x < L; x += 2) {
      const v = Math.sin(x / 21 + t / 11) + Math.sin(x / 9 - t / 17);
      if (v < 0.9) continue;
      const y = sol * (0.14 + 0.06 * Math.sin(x / 34)), h = sol * 0.12 * v;
      for (let j = 0; j < h; j++) if (trame(x, j + (t >> 1)) > 0.55 + (j / h) * 0.4) px(c, v > 1.5 ? '#d8fff0' : '#8ff8d0', x, y + j);
    }
    // éclats sur les cristaux
    for (let i = 0; i < 9; i++) {
      const p = (t + i * 13) % 58;
      if (p > 5) continue;
      const x = ((i * 71 + 23) % L) + dx, y = sol * (0.68 + ((i * 5) % 7) * 0.04), r = p < 3 ? p : 5 - p;
      px(c, '#ffffff', x - r, y, r * 2 + 1);
      px(c, '#ffffff', x, y - r, 1, r * 2 + 1);
    }
  },
};

const braise: Lieu = {
  id: 'braise',
  nom: dit('Les terres de braise', 'The ember lands'),
  ciel: {
    jour: ['#4a2a30', '#7c4240', '#b06048', '#dc8c50', '#f8c070'],
    couchant: ['#180d18', '#3c1424', '#7c2428', '#c84a28', '#f6a048'],
    nuit: ['#0c0710', '#200c1a', '#48141e', '#84281f', '#c4582c'],
  },
  astres: { soleil: 15 },
  lumiere: { jour: 0.16, couchant: 0, nuit: 0.3 },
  fond: (c, { L, sol }, rng) => nuages(c, L, sol * 0.02, sol * 0.4, 14, ['#2a1420', '#4a1c28'], rng, 9),
  loin: (c, W, { sol, M, L }, rng) => {
    // le grand volcan
    const x = Math.round(M + L * 0.7), h = sol * 0.66;
    poly(c, [[x - 120, sol], [x - 52, sol - h * 0.55], [x - 16, sol - h], [x + 16, sol - h], [x + 50, sol - h * 0.5], [x + 125, sol]], '#4a1f2c');
    poly(c, [[x + 4, sol], [x + 6, sol - h], [x + 16, sol - h], [x + 50, sol - h * 0.5], [x + 125, sol]], '#2e1420');
    px(c, '#ffd86a', x - 15, sol - h, 31, 3); px(c, '#ff8a2a', x - 15, sol - h + 3, 31, 2);
    [[-9, 1], [2, -0.4], [9, 0.8]].forEach(([d, v]) => { let q = x + d; for (let j = 0; j < h * 0.75; j++) { q += (rng() - 0.5) * 1.8 + v * 0.35; px(c, j % 5 ? '#ff7a2a' : '#ffd86a', q, sol - h + 4 + j, 3 - j / h); } });
    for (let i = 0; i < 16; i++) disque(c, x - 6 + (rng() - 0.35) * i * 8, sol - h - 6 - i * 5, 5 + i * 1.3, i % 2 ? '#3a1a26' : '#542632');
    crete(c, W, M, sol, sol * 0.24, 30, ['#2e1420', '#54222c'], rng, 0, 1.3);
  },
  milieu: (c, W, { sol, M }, rng) => {
    seme(W - M, 58, rng, (x0, i) => {
      const x = x0 + M / 2, h = sol * (0.24 + rng() * 0.32), l = 20 + rng() * 14;
      poly(c, [[x - l / 2, sol], [x - l * 0.3, sol - h * 0.6], [x - 2, sol - h], [x + 4, sol - h * 0.9], [x + l * 0.3, sol - h * 0.5], [x + l / 2, sol]], '#26141f');
      poly(c, [[x - l / 2, sol], [x - l * 0.3, sol - h * 0.6], [x - 2, sol - h], [x - 3, sol - h * 0.5], [x - l * 0.2, sol]], '#4a2430');
      if (i % 2) for (let j = 0; j < h * 0.62; j++) px(c, j % 6 < 2 ? '#ffd86a' : '#ff7a2a', x + 1 + Math.sin(j / 5) * 1.5, sol - h * 0.62 + j, 4);
    });
    // lac de lave au pied
    for (let x = M * 0.6; x < W - M * 0.6; x++) { px(c, '#ff8a2a', x, sol - 7 + Math.sin(x / 6), 1, 9); if (rng() < 0.4) px(c, '#ffe08a', x, sol - 6 + rng() * 5, 3); if (rng() < 0.2) px(c, '#8a2a20', x, sol - 5 + rng() * 4, 5); }
  },
  terre: { crete: ['#8a4a48', '#4a2830', '#2e1822'], chemin: ['#6a4448', '#4f3038', '#331e28'], avant: ['#2e1822', '#23131c', '#190e16', '#110a12'] },
  bord: (c, W, { sol }, rng) => {
    seme(W, 80, rng, (x, i) => {
      if (i % 2) {
        // arbre calciné
        const h = 34 + rng() * 16;
        for (let j = 0; j < h; j++) px(c, '#1a0f16', x + Math.sin(j / 9) * 2, sol - j, 5 - (j / h) * 3);
        [[0.5, -1], [0.65, 1], [0.8, -1]].forEach(([p, s]) => { for (let k = 0; k < 13; k++) px(c, '#1a0f16', x + 2 + s * k, sol - h * p - k * 0.8, 2, 2); });
        px(c, '#ff7a2a', x + 1, sol - 12, 1, 5);
      } else { px(c, '#331e28', x, sol - 9, 16, 10); px(c, '#5a343c', x, sol - 10, 11, 2); px(c, '#ff7a2a', x + 4, sol - 6, 1, 6); px(c, '#ff7a2a', x + 5, sol - 3, 4, 1); }
    });
  },
  devant: (c, W, { sol, H }, rng) => seme(W, 26, rng, (x) => { let q = x; for (let y = sol + 14 + rng() * 20; y < H * 0.97; y++) { q += Math.round((rng() - 0.5) * 3); if (rng() < 0.75) px(c, rng() < 0.3 ? '#ffb04a' : '#d8502a', q, y, 2); if (rng() < 0.05) break; } }),
  air: { teintes: ['#ffd86a', '#ff8a2a', '#e2552a'], n: 44, vx: 0.16, vy: -0.55, zigzag: 5, clignote: true, taille: 2 },
  vivant: (c, { L, sol }, t, dxLoin, dx) => {
    // le cratère palpite et crache
    const x = Math.round(L * 0.7) + dxLoin, y = Math.round(sol - sol * 0.66);
    px(c, Math.sin(t / 5) > 0 ? '#fff0a0' : '#ff9a3a', x - 15, y, 31, 2);
    for (let i = 0; i < 9; i++) {
      const a = (t * 1.1 + i * 7) % 34, s = i % 2 ? 1 : -1;
      px(c, a < 12 ? '#ffe08a' : a < 22 ? '#ff8a2a' : '#c0402a', x + s * a * (0.4 + (i % 3) * 0.35), y - 30 * Math.sin((a / 34) * Math.PI) + a * 0.7, 2, 2);
    }
    // coulées : des éclats descendent le long du cône
    for (let i = 0; i < 5; i++) { const a = (t * 0.8 + i * 13) % 66; px(c, '#fff0a0', x - 8 + i * 4 + a * 0.12 * (i - 2), y + 5 + a, 2, 3); }
    // bulles au ras du lac de lave
    for (let i = 0; i < 8; i++) {
      const p = (t + i * 11) % 40, q = ((i * 67 + 12) % L) + dx;
      if (p < 12) px(c, '#ffd86a', q - p / 6, sol - 7 - p / 4, 2 + p / 3, 1 + p / 4);
      else if (p < 15) { px(c, '#ffb04a', q - 4, sol - 12, 2, 2); px(c, '#ffb04a', q + 4, sol - 13, 2, 2); }
    }
  },
};

const DRAGON = [
  ['..............k.........', '..........kk.kk.........', '.........kkkkk..........', 'k.......kkkkkkk.........', 'kkk....kkkkkkkkkk.......', '..kkkkkkkkkkkkkkkkk.kk..', '....kkkkkkkkkkkkkkkkkrk.', '.......kkkkkkkk...kkkkkk', '..........kk........kk..'],
  ['........................', 'k.......................', 'kkk...............kk....', '..kkkkkkkkkkkkkkkkkkkrk.', '....kkkkkkkkkkkkkkkkkkkk', '.......kkkkkkkkkk...kk..', '........kkkkkkkk........', '.........kkkk...........', '..........kk............'],
];
const citadelle: Lieu = {
  id: 'citadelle',
  nom: dit('La citadelle du dragon', 'The dragon citadel'),
  ciel: {
    jour: ['#6a64b8', '#9484cc', '#bca4dc', '#e0c4e4', '#f8dce0'],
    couchant: ['#3a2468', '#74388c', '#b8549a', '#ec8490', '#fcc090'],
    nuit: ['#0e0a24', '#231648', '#50287a', '#9a4590', '#e88a9c'],
  },
  astres: { lune: 34 },
  lumiere: { jour: 0.3, couchant: 0, nuit: 0 },
  fond: (c, { L, sol }, rng) => {
    nuages(c, L, sol * 0.3, sol * 0.6, 8, ['#50287a', '#7a3a8c'], rng, 4);
  },
  loin: (c, W, { sol, M }, rng) => crete(c, W, M, sol, sol * 0.4, 34, ['#3a2060', '#54307c'], rng, 0, 1.35),
  milieu: (c, _W, { sol, M, L }, rng) => {
    const x = Math.round(M + L * 0.62), b = sol;
    poly(c, [[x - 125, b], [x - 88, b - 26], [x + 90, b - 30], [x + 130, b]], '#1c1238');
    const tour = (d: number, l: number, h: number, base = 22) => {
      const g = x + d, y = b - base;
      px(c, '#2c1c54', g - l / 2, y - h, l, h); px(c, '#44307a', g - l / 2, y - h, Math.max(2, l * 0.22), h); px(c, '#1c1238', g + l * 0.25, y - h, l * 0.25, h);
      for (let k = 0; k < l + 4; k += 4) px(c, '#2c1c54', g - l / 2 - 2 + k, y - h - 4, 2, 5);
      poly(c, [[g - l / 2 - 3, y - h - 2], [g + l / 2 + 3, y - h - 2], [g, y - h - l * 1.7]], '#7a2f6a'); poly(c, [[g, y - h - 2], [g + l / 2 + 3, y - h - 2], [g, y - h - l * 1.7]], '#4c1c4c');
      px(c, '#f4c84a', g, y - h - l * 1.7 - 7, 1, 7); px(c, '#e2553f', g + 1, y - h - l * 1.7 - 7, 6, 3);
      for (let j = 8; j < h - 4; j += 12) px(c, rng() < 0.75 ? '#ffd86a' : '#e88a4a', g - 1, y - h + j, 3, 5);
    };
    tour(-66, 16, 48); tour(66, 17, 56); tour(-36, 18, 74); tour(38, 17, 82); tour(0, 26, 98, 20);
    px(c, '#2c1c54', x - 74, b - 52, 148, 34); px(c, '#44307a', x - 74, b - 52, 148, 2);
    for (let k = 0; k < 148; k += 7) px(c, '#2c1c54', x - 74 + k, b - 56, 4, 5);
    for (let k = 0; k < 9; k++) if (k !== 4) px(c, '#ffd86a', x - 64 + k * 16, b - 42, 3, 6);
    poly(c, [[x - 12, b - 18], [x - 12, b - 40], [x, b - 50], [x + 12, b - 40], [x + 12, b - 18]], '#0e0a24'); px(c, '#ff9a4a', x - 8, b - 38, 16, 20); for (let k = -8; k < 8; k += 4) px(c, '#0e0a24', x + k, b - 42, 1, 24);
  },
  terre: { crete: ['#8a6ab0', '#54407c', '#382a5c'], chemin: ['#9a8ab8', '#746498', '#4a3f70'], avant: ['#382a5c', '#281e48', '#1a1434', '#100c22'] },
  bord: (c, W, { sol }, rng) => {
    seme(W, 78, rng, (x, i) => {
      if (i % 2) { px(c, '#241a40', x, sol - 38, 3, 39); px(c, '#241a40', x - 4, sol - 39, 11, 2); px(c, '#c98aff', x - 1, sol - 49, 5, 9); px(c, '#f6e6ff', x, sol - 47, 3, 4); px(c, '#241a40', x - 2, sol - 50, 7, 1); for (let a = 0; a < 40; a++) px(c, '#c98aff55', x + 1 + Math.cos(a) * 9, sol - 44 + Math.sin(a) * 9); }
      else { px(c, '#241a40', x, sol - 42, 2, 43); px(c, '#8a2f5a', x + 2, sol - 41, 13, 22); poly(c, [[x + 2, sol - 19], [x + 15, sol - 19], [x + 8, sol - 11]], '#8a2f5a'); px(c, '#f4c84a', x + 6, sol - 34, 5, 5); px(c, '#f4c84a', x + 8, sol - 36, 1, 10); }
    });
    seme(W, 30, rng, (x) => { px(c, '#382a5c', x, sol - 4, 8, 5); px(c, '#6a5494', x, sol - 5, 6, 1); });
  },
  devant: (c, W, { sol, H }) => { for (let y = sol + 16; y < H; y += 12) for (let x = ((y / 12) % 2) * 14; x < W; x += 28) { px(c, '#120e26', x, y, 1, 12); px(c, '#120e26', x, y, 28, 1); } },
  air: { teintes: ['#e0b0ff', '#c98aff'], n: 24, vx: 0.08, vy: -0.2, zigzag: 5, clignote: true, taille: 2 },
  vivant: (c, { L, sol }, t, dx, dxMilieu) => {
    // aux fenêtres de la muraille, les torches vacillent
    for (let k = 0; k < 9; k++) if (k !== 4 && (t + k * 7) % 13 < 5) px(c, (t + k) % 3 ? '#fff0b0' : '#e8a04a', Math.round(L * 0.62) - 64 + k * 16 + dxMilieu, sol - 42, 3, 6);
    const x = ((t * 0.7) % (L + 160)) - 60 + dx;
    motif(c, DRAGON[(t >> 2) % 2], { k: '#170f30', r: '#ff5a4a' }, x, sol * 0.2 + Math.sin(t / 14) * 7);
  },
};

const aube: Lieu = {
  id: 'aube',
  nom: dit("Le sanctuaire de l'aube", 'The dawn shrine'),
  ciel: {
    jour: ['#5a98e0', '#94c0ec', '#c8dcec', '#f6ecc8', '#fff8dc'],
    couchant: ['#6a8fd0', '#a8b8e0', '#f6c8b0', '#ffdf9a', '#fff6d0'],
    nuit: ['#141a44', '#2a2f68', '#564a84', '#90688c', '#d09c88'],
  },
  lumiere: { couchant: 0.3, nuit: 0.8 },
  fond: (c, { L, sol }, rng) => {
    // des rayons partent de l'arbre d'or, à toute heure
    const x = Math.round(L * 0.5), y = Math.round(sol * 0.62);
    for (let a = 0; a < 18; a++) { const w = (a / 18) * Math.PI * 2; for (let r = 30; r < L * 0.6; r++) for (let e = -r * 0.05; e < r * 0.05; e++) if (trame(r, Math.round(e) + 40) > 0.62) px(c, '#fff8dc', x + Math.cos(w) * r - Math.sin(w) * e, y + Math.sin(w) * r + Math.cos(w) * e); }
    cumulus(c, L * 0.03, sol * 0.5, 100, ['#e8b8b0', '#ffe9d8', '#ffffff'], rng); cumulus(c, L * 0.7, sol * 0.42, 110, ['#e8b8b0', '#ffe9d8', '#ffffff'], rng);
  },
  loin: (c, W, { sol, M }, rng) => { crete(c, W, M, sol, sol * 0.3, 52, ['#c89ab0', '#e8b8b8', '#fff4e0'], rng, 0.4, 0.95); collines(c, W, M, sol, sol * 0.12, 40, ['#a8b878', '#d4dc98'], rng); },
  milieu: (c, _W, { sol, M, L }, rng) => {
    // l'arbre d'or
    const x = Math.round(M + L * 0.5), h = sol * 0.4;
    for (let j = 0; j < h; j++) { const e = 6 + (Math.max(0, j - h * 0.6) / h) * 26; px(c, '#a8764a', x - e, sol - h + j, e * 2); px(c, '#7a5038', x + e * 0.2, sol - h + j, e * 0.8); }
    [[-40, 0.52, 20], [38, 0.5, 21], [-20, 0.66, 24], [20, 0.68, 25], [0, 0.56, 26], [0, 0.78, 20]].forEach(([d, p, r]) => { disque(c, x + d + 2, sol * (1 - p) + 2, r, '#c98a2a'); disque(c, x + d, sol * (1 - p) - 1, r * 0.92, '#f4c84a'); disque(c, x + d - r * 0.25, sol * (1 - p) - r * 0.35, r * 0.5, '#ffeaa0'); });
    for (let i = 0; i < 70; i++) px(c, rng() < 0.5 ? '#fff8d8' : '#e0a030', x - 58 + rng() * 116, sol * (0.18 + rng() * 0.38), 2, 1);
    [0.12, 0.26, 0.74, 0.88].forEach((p, i) => { const q = M + L * p, hh = i % 3 ? 62 : 44; px(c, '#fff8ea', q, sol - hh, 9, hh); px(c, '#dcc0a8', q + 6, sol - hh, 3, hh); px(c, '#fff8ea', q - 3, sol - 4, 15, 4); if (i % 3) px(c, '#f4c84a', q - 3, sol - hh - 4, 15, 4); });
  },
  terre: { crete: ['#fff0a0', '#d8cc6a', '#8aa85a'], chemin: ['#fff4dc', '#f0d8b0', '#cda888'], avant: ['#8aa060', '#5f7a50', '#384c40', '#1c2830'] },
  bord: (c, W, { sol }, rng) => seme(W, 14, rng, (x, i) => { touffe(c, x, sol, ['#fff0a0', '#d8cc6a', '#a8b860'], rng, 5); if (i % 2) { px(c, ['#ffffff', '#ff9ab0', '#ffd23f'][i % 3], x + 1, sol - 8, 3, 3); } }),
  air: { teintes: ['#fffbe0', '#ffe48a', '#ffd0de'], n: 46, vx: 0.12, vy: -0.25, zigzag: 6, clignote: true, taille: 2 },
  vivant: (c, { L, sol }, t, dxLoin, dx) => {
    // feuilles d'or qui se détachent de l'arbre
    for (let i = 0; i < 16; i++) {
      const a = (t * 0.9 + i * 11) % 120;
      px(c, i % 3 ? '#f4c84a' : '#fff0a8', L * 0.5 + ((i * 37) % 110) - 55 + a * 0.35 + Math.sin(a / 8 + i) * 6 + dx, sol * 0.4 + (a / 120) * sol * 0.6, (t + i) % 6 < 3 ? 3 : 2, (t + i) % 6 < 3 ? 1 : 2);
    }
    // son halo respire
    if (dxLoin === 0) for (let a = 0; a < 48; a++) {
      const w = (a / 48) * Math.PI * 2, r = 34 + Math.sin(t / 9) * 3 + (a % 2) * 5;
      px(c, '#fffbe0', L * 0.5 + Math.cos(w) * r, sol * 0.62 + Math.sin(w) * r, 1, 1);
    }
  },
};

const CONTREES = [foret, moulins, desert, iles, givre, braise, citadelle, aube];

/** Le sanctuaire, dernier lieu : c'est là qu'est le coffre */
export const SANCTUAIRE = CONTREES.length;
export const NOMS_LIEUX = [dit('Le lac du départ', 'The home lake'), ...CONTREES.map((l) => l.nom)];

const eclaires = new Map<number, { cle: number; l: Lieu; lum: Eclairage }>();
/** Un lieu à la lumière d'un moment ; gardé en mémoire, l'animation le relit à chaque image */
function aLHeure(i: number, m: Moment) {
  // `cle` négative : un moment figé (Rafale), gardé à côté de l'heure présente
  const place = m.cle < 0 ? i - 100 * m.cle : i;
  let e = eclaires.get(place);
  if (e?.cle !== m.cle) {
    const l = i === 0 ? lac(m) : CONTREES[i - 1];
    const lum = eclairage(l, m);
    // ce qui clignote luit ; pétales, sable et neige prennent la lumière du lieu
    const air = l.air.clignote ? l.air : { ...l.air, teintes: l.air.teintes.map(lum) };
    e = { cle: m.cle, l: { ...l, air }, lum };
    eclaires.set(place, e);
  }
  return e;
}

export const airDuLieu = (i: number, m: Moment): Air => aLHeure(i, m).l.air;

export function animeLieu(i: number, m: Moment, c: Ctx, g: Gabarit, t: number, dxLoin: number, dxMilieu: number, dxSol: number) {
  const { l, lum } = aLHeure(i, m);
  sous(lum, () => l.vivant?.(c, g, t, dxLoin, dxMilieu, dxSol, m));
}

export function peintPlans(i: number, g: Gabarit, m: Moment): Plans {
  const { l, lum } = aLHeure(i, m);
  const { L, H, sol, M, MS } = g;
  const rng = (plan: string) => seededRng(`game7le:lieu:${l.id}:${plan}`);
  const [ciel, cc] = toile(L, H);
  const horizon = i === 0 ? H * HORIZON : sol;
  const teintes = cielDe(l, m);
  degrade(cc, L, 0, horizon, teintes);
  etoiles(cc, L, horizon, m, rng('etoiles'));
  astre(cc, L, horizon, m, l, teintes);
  px(cc, i === 0 ? teintes[teintes.length - 1] : lum(l.terre.avant[0]), 0, horizon, L, H);
  sous(lum, () => l.fond?.(cc, g, rng('fond'), m));

  const W = L + 2 * M;
  const [loin, cl] = toile(W, H);
  sous(lum, () => l.loin(cl, W, g, rng('loin')));
  const [milieu, cm] = toile(W, H);
  sous(lum, () => l.milieu(cm, W, g, rng('milieu')));
  dissout(cl, M * 0.5);
  dissout(cm, M * 0.5);

  const WS = L + 2 * MS;
  const [terre, ct] = toile(WS, H);
  const rs = rng('sol');
  const chemin = Math.max(9, Math.round(H * 0.05));
  sous(lum, () => {
    degrade(ct, WS, sol + 3 + chemin, H, l.terre.avant);
    l.bord(ct, WS, g, rs);
    for (let x = 0; x < WS; x++) {
      const { crete: k, chemin: ch } = l.terre;
      px(ct, k[1], x, sol, 1, 4);
      if (rs() < 0.6) px(ct, k[0], x, sol - (rs() < 0.3 ? 1 : 0), 1, 2);
      px(ct, ch[1], x, sol + 3, 1, chemin);
      px(ct, ch[0], x, sol + 3 + (rs() < 0.5 ? 1 : 0), 1, 2);
      if (rs() < 0.09) px(ct, ch[rs() < 0.5 ? 0 : 2], x, sol + 5 + rs() * (chemin - 5), 2 + rs() * 5, 1);
      px(ct, ch[2], x, sol + 1 + chemin, 1, 2);
      px(ct, k[2], x, sol + 3 + chemin - (rs() < 0.3 ? 1 : 0), 1, 3);
      if (rs() < 0.35) px(ct, k[1], x, sol + 3 + chemin - (rs() < 0.5 ? 2 : 1), 1, 2);
    }
    l.devant?.(ct, WS, g, rs);
  });
  // à gauche seulement : le sol suivant fond par-dessus la fin du précédent
  dissout(ct, 26, true);

  return { ciel, loin, milieu, sol: terre };
}

/** Lucioles, pétales, neige, braises : `t` en images de décor */
export function dessineAir(c: Ctx, { L, H }: Gabarit, a: Air, t: number, defile: number) {
  const h = H * 0.92;
  for (let i = 0; i < a.n; i++) {
    const v = 0.6 + ((i * 37) % 10) / 12;
    const x = (((i * 131.7 + t * a.vx * v - defile * (0.5 + v * 0.6)) % (L + 20)) + L + 20) % (L + 20) - 10 + Math.sin(t / 19 + i * 1.7) * a.zigzag;
    const y = (((i * 73.3 + t * a.vy * v) % h) + h) % h;
    if (a.clignote && (t + i * 11) % 34 > 24) continue;
    const s = a.taille && i % 3 === 0 ? a.taille : 1;
    if (a.halo && s > 1) px(c, a.halo, x - 2, y - 2, s + 4, s + 4);
    px(c, a.teintes[i % a.teintes.length], x, y, s, s);
  }
}

const K = '#2a1a1c';
const COFFRE = {
  ferme: ['..KKKKKKKKKKKKKKKK..', '.KnnnnnnyyyynnnnnnK.', 'KnmmmmmmyyyymmmmmmnK', 'KnmmmmmmyyyymmmmmmnK', 'KyyyyyyyyyyyyyyyyyyK', 'KKKKKKKKyKKyKKKKKKKK', 'KnnnnnnnyKKynnnnnnnK', 'KnNNNNNNyyyyNNNNNNnK', 'KnNNNNNNNNNNNNNNNNnK', 'KnNNNNNNNNNNNNNNNNnK', 'KyyyyyyyyyyyyyyyyyyK', 'KKKKKKKKKKKKKKKKKKKK'],
  ouvert: ['.KKKKKKKKKKKKKKKKKK.', 'KnNNNNNNyyyyNNNNNNnK', 'KnNNNNNNNNNNNNNNNNnK', 'KyyyyyyyyyyyyyyyyyyK', 'KKKKKKKKKKKKKKKKKKKK', 'KwyywyrywwyybywyywyK', 'KyywyyyywyyywyyyywyK', 'KyyyyyyyyyyyyyyyyyyK', 'KnnnnnnnyKKynnnnnnnK', 'KnNNNNNNyyyyNNNNNNnK', 'KnNNNNNNNNNNNNNNNNnK', 'KyyyyyyyyyyyyyyyyyyK', 'KKKKKKKKKKKKKKKKKKKK'],
  teintes: { K, n: '#c07a40', m: '#d8935a', N: '#8a4e2c', y: '#f4c84a', w: '#fffbe0', r: '#e2553f', b: '#5fc8d8' },
};
export function dessineCoffre(c: Ctx, x: number, sol: number, ouvert: boolean, t: number) {
  if (ouvert) {
    for (let y = 0; y < sol; y++) for (let i = -10 - y * 0.12; i < 10 + y * 0.12; i++) if (trame(Math.round(i) & 3, y) > 0.55 + (y / sol) * 0.45) px(c, '#fff6c8', x + i, sol - 9 - y);
    for (let i = 0; i < 9; i++) px(c, i % 2 ? '#fffbe0' : '#ffd23f', x - 12 + ((i * 7) % 25), sol - 14 - ((t * 1.3 + i * 9) % 60), 2, 2);
  }
  const d = ouvert ? COFFRE.ouvert : COFFRE.ferme;
  // doublé : un coffre à la taille du renard
  d.forEach((ligne, j) => [...ligne].forEach((k, i) => { const u = COFFRE.teintes[k as keyof typeof COFFRE.teintes]; if (u) px(c, u, x - 20 + i * 2, sol + 3 - (d.length - j) * 2, 2, 2); }));
}
