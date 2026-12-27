/**
 * Un lieu du voyage, prêt à défiler. Il est fait de feuilles empilées dans cinq plans
 * (ciel, lointain, milieu, sol, air), chacune d'un genre :
 * - `fixe` : peinte une fois ;
 * - `boucle` : `n` images qui tournent en `s` secondes, chacune peinte à la première
 *   demande puis gardée — la première boucle coûte, les suivantes sont gratuites ;
 * - `vif` : quelques points redessinés à chaque image (lucioles, neige…).
 *
 * Les lieux (`lieux/*.ts`) les déclarent en coordonnées de leur maquette Aseprite :
 * 480 px de large, le sol à `SOL`. Le `foyer` d'un lieu dit quel point garde sa place
 * quand l'écran est plus étroit ou plus large. Ce qui borde le chemin se répète de part
 * et d'autre (`seul` pour l'éviter), pour qu'on ne coure jamais dans le vide.
 *
 * La peinture se fait dans un fil à part (`peintre.ts`), qui déclare les mêmes feuilles et
 * renvoie leurs pixels : le jeu n'attend jamais le décor. Sans lui, `avance` travaille
 * par petites tranches. Tout est seedé, un lieu est le même à chaque visite, à la lumière près.
 */
import type { Moment } from './heure';
import {
  abs, bruit, Calque, eclat, Ecran, encre, floor, graine, hache, max, mele, min, mod, pi, regleMarges, rng, maconnerie, rvb, hexa, sin, sqrt, trame,
  enImage, type Decoupe, type Image, type Rampe, type Support,
} from './pinceau';

export type Plan = 'ciel' | 'loin' | 'milieu' | 'sol' | 'air';
/** Dimensions communes, en pixels du décor */
export interface Gabarit {
  L: number;
  H: number;
  /** Ligne de marche */
  sol: number;
  /** Marges des plans lointains et du sol, de chaque côté de l'écran */
  M: number;
  MS: number;
}
export interface Lieu {
  id: string;
  /** Abscisse, dans la maquette, de ce qu'on doit voir même sur un écran étroit */
  foyer: number;
  peint: () => void;
}

/** La maquette : sa largeur, sa ligne de sol, l'épaisseur du chemin */
export const L = 480;
export const SOL = 194;
export const CH = 13;

/* Ce qui suit change d'une feuille à l'autre : les lieux le lisent au moment de peindre. */
/** Où en est la boucle : de 0 à 1, et en tour complet */
export let AV = 0;
export let TR = 0;
/** Bords du plan qu'on peint, en coordonnées de la maquette */
export let GAUCHE = 0;
export let DROITE = L;
export let HAUT = 0;
export let BAS = 270;
/** Parts de chaque lumière */
export let jour = 1;
export let soir = 0;
export let nuit = 0;
/** Le soleil ou la lune, dans la maquette */
export let ASX = 0;
export let ASY = 0;

type Peintre<C> = (c: C) => void;
interface Options {
  /** Ne se répète pas le long du chemin */
  seul?: boolean;
  /** Se débrouille seul de toute la largeur (un terrain, un relief) */
  large?: boolean;
  /** Dérive sans fin, en pixels par seconde */
  derive?: number;
  /** Décalage au cours du temps (en secondes) : une île qui flotte, un dragon qui passe */
  bouge?: (t: number) => readonly [number, number];
}
interface Feuille extends Options {
  plan: Plan;
  genre: 'fixe' | 'boucle' | 'vif';
  peintres: { nom: string; f: Peintre<never>; large?: boolean; seul?: boolean }[];
  /** `null` : rien à y voir */
  images: (Image | null | undefined)[];
  /** Le tampon d'une feuille fixe en cours, et ce qui y est déjà peint */
  tampon?: Calque;
  fait: number;
  /** Images demandées au peintre et pas encore rendues */
  attendues?: Set<number>;
}

/** Tout ce qui bouge suit la même mesure, celle des maquettes : 20 images par seconde, une boucle toutes les 2,4 s */
export const PAR_S = 20;
const IMAGES = 48;
export const BOUCLE_S = IMAGES / PAR_S;

let decor: Decor;
export function fixe(plan: Plan, nom: string, f: Peintre<Calque>, o: Options = {}) {
  const avant = decor.feuilles.at(-1);
  // deux feuilles fixes qui se suivent n'en font qu'une
  if (avant?.genre === 'fixe' && avant.plan === plan && !avant.derive && !o.derive && !avant.bouge && !o.bouge) avant.peintres.push({ nom, f, ...o });
  else decor.feuilles.push({ plan, genre: 'fixe', peintres: [{ nom, f, ...o }], images: [undefined], fait: 0, ...o });
}
export function boucle(plan: Plan, nom: string, f: Peintre<Calque>, o: Options = {}) {
  decor.feuilles.push({ plan, genre: 'boucle', peintres: [{ nom, f, ...o }], images: Array(IMAGES).fill(undefined), fait: 0, ...o });
}
export function vif(plan: Plan, nom: string, f: Peintre<Support>, o: Options = {}) {
  decor.feuilles.push({ plan, genre: 'vif', peintres: [{ nom, f, ...o }], images: [], fait: 0, ...o });
}

const octets = new TextEncoder();
function graineDe(nom: string) {
  const b = octets.encode(nom);
  graine(b.length * 31 + b[0] * 7 + b[b.length - 1]);
}
let essuie: Calque | null = null;

/** Demande une image au fil peintre ; rend `false` s'il a déjà de quoi faire, ou s'il n'y en a pas */
export interface Atelier {
  ouvert: boolean;
  demande: (d: Decor, feuille: number, image: number) => boolean;
}

export class Decor {
  readonly feuilles: Feuille[] = [];
  readonly g: Gabarit;
  readonly m: Moment;
  private ox: number;
  private oy: number;
  /** Tout ce qui est fixe est peint, et la première image de chaque boucle */
  pret = false;
  /** Toutes les images de toutes les boucles sont là */
  complet = false;
  /** Ce que l'eau renvoie : les premières feuilles du lointain, ciel compris */
  fonds: Calque | null = null;

  /** Rang du lieu */
  readonly i: number;
  private atelier: Atelier | null;

  constructor(l: Lieu, i: number, g: Gabarit, m: Moment, atelier: Atelier | null = null) {
    this.i = i;
    this.atelier = atelier;
    this.g = g;
    this.m = m;
    this.ox = Math.round((l.foyer / L) * g.L) - l.foyer;
    this.oy = g.sol - SOL;
    this.regle('ciel');
    l.peint();
  }

  /** Ses images se peignent-elles hors de la page ? */
  get ailleurs(): boolean {
    return !!this.atelier?.ouvert;
  }

  /** Un point de la maquette, à l'écran */
  ecran(x: number): number {
    return x + this.ox;
  }

  private regle(plan: Plan) {
    // eslint-disable-next-line @typescript-eslint/no-this-alias
    decor = this;
    const { g, m, ox, oy } = this;
    const marge = plan === 'sol' ? g.MS : plan === 'air' ? 0 : g.M;
    [GAUCHE, DROITE, HAUT, BAS] = [-ox - marge, g.L - ox + marge, -oy, g.H - oy];
    [jour, soir, nuit] = [m.jour, m.couchant, m.nuit];
    regleMarges(GAUCHE, DROITE, plan === 'loin' ? g.M : 0);
  }
  /** Où est l'astre : il monte à gauche, culmine, puis redescend à droite */
  poseAstre(horizon: number) {
    const { course } = this.m;
    ASX = Math.round(this.g.L * (0.08 + 0.84 * course)) - this.ox;
    ASY = Math.round(HAUT + (horizon - HAUT) * (1.02 - 0.84 * max(0, sin(pi * course)) ** 0.65));
  }

  private tampon(plan: Plan, derive = false, neuf = true): Calque {
    const l = derive ? max(660, this.g.L + 190) : DROITE - GAUCHE;
    // les nuages montent avec le haut de l'écran, à demi
    const oy = derive && plan === 'ciel' ? Math.round(this.oy * 0.55) : this.oy;
    if (neuf) return new Calque(l, this.g.H, derive ? this.ox : -GAUCHE, oy, derive);
    if (essuie?.l === l && essuie.h === this.g.H) essuie.d.fill(0);
    else essuie = new Calque(l, this.g.H);
    essuie.ox = -GAUCHE;
    essuie.oy = oy;
    return essuie;
  }
  private applique(c: Calque, plan: Plan, p: Feuille['peintres'][number]) {
    const f = p.f as Peintre<Calque>;
    const ox = c.ox;
    const [g, d] = [GAUCHE, DROITE];
    for (const k of plan === 'sol' && !p.large && !p.seul ? [0, -1, 1] : [0]) {
      c.ox = ox + k * L;
      [GAUCHE, DROITE] = [g - k * L, d - k * L];
      graineDe(p.nom);
      f(c);
    }
    c.ox = ox;
    [GAUCHE, DROITE] = [g, d];
  }
  private finit(c: Calque, plan: Plan, derive?: number): Decoupe | null {
    if (plan === 'sol') c.dissout(26, true); // le sol suivant fond par-dessus la fin du précédent
    else if (plan !== 'ciel' && !derive) c.dissout(this.g.M * 0.5);
    return c.decoupe();
  }
  private peintBoucle(q: Feuille, k: number): Decoupe | null {
    this.regle(q.plan);
    AV = k / q.images.length;
    TR = AV * 2 * pi;
    const c = this.tampon(q.plan, false, false);
    this.applique(c, q.plan, q.peintres[0]);
    return this.finit(c, q.plan);
  }
  /** Côté peintre : les pixels d'une image. Les boucles ont besoin de ce que les feuilles fixes ont appris (reflets, fenêtres). */
  pixels(feuille: number, image: number): Decoupe | null {
    const q = this.feuilles[feuille];
    if (q.genre === 'boucle') {
      for (const f of this.feuilles) if (f.genre === 'fixe' && !f.fait) this.peintFixe(f, Infinity);
      return this.peintBoucle(q, image);
    }
    return this.peintFixe(q, Infinity) as Decoupe | null;
  }
  /** Côté jeu : elles arrivent */
  recoit(feuille: number, image: number, d: Decoupe | null) {
    const q = this.feuilles[feuille];
    q.attendues?.delete(image);
    if (q.images[image] === undefined) q.images[image] = enImage(d);
  }

  /** Rend `undefined` s'il n'a pas eu le temps de finir */
  private peintFixe(q: Feuille, fin: number): Decoupe | null | undefined {
    this.regle(q.plan);
    AV = TR = 0;
    if (!q.tampon) q.fait = 0;
    q.tampon ??= this.tampon(q.plan, !!q.derive);
    while (q.fait < q.peintres.length) {
      this.applique(q.tampon, q.plan, q.peintres[q.fait++]);
      if (performance.now() > fin && q.fait < q.peintres.length) return undefined;
    }
    const { d } = q.tampon;
    if (this.fonds && (q.plan === 'ciel' || q.plan === 'loin') && !q.derive) this.fonds.d.forEach((_, i, f) => d[i] && (f[i] = d[i]));
    const r = this.finit(q.tampon, q.plan, q.derive);
    q.tampon = undefined;
    return r;
  }
  /** Avance encore un peu, `ms` au plus (à une image près) ; rend `true` quand on peut le montrer.
   *  `Infinity` : jusque-là, d'un coup. `boucles` : prendre aussi de l'avance sur les images qui tournent. */
  avance(ms: number, boucles = ms < Infinity): boolean {
    const fin = performance.now() + ms;
    const atelier = ms < Infinity && this.atelier?.ouvert ? this.atelier : null;
    if (!this.pret) {
      let manque = false;
      for (const [f, q] of this.feuilles.entries()) {
        if (q.genre === 'vif' || q.images[0] !== undefined) continue;
        if (atelier) {
          manque = true;
          this.commande(atelier, f, 0);
          continue;
        }
        const r = q.genre === 'boucle' ? this.peintBoucle(q, 0) : this.peintFixe(q, fin);
        if (r === undefined) return false;
        q.images[0] = enImage(r);
        if (performance.now() > fin) return false;
      }
      if (manque) return false;
      this.pret = true;
    }
    if (!boucles || this.complet) return true;
    let manque = false;
    for (const [f, q] of this.feuilles.entries()) {
      if (q.genre !== 'boucle') continue;
      for (let k = 0; k < q.images.length; k++) {
        if (q.images[k] !== undefined) continue;
        manque = true;
        if (atelier) {
          if (!this.commande(atelier, f, k)) return true;
        } else {
          if (performance.now() > fin) return true;
          q.images[k] = enImage(this.peintBoucle(q, k));
        }
      }
    }
    this.complet = !manque;
    return true;
  }
  private commande(a: Atelier, f: number, k: number): boolean {
    const q = this.feuilles[f];
    q.attendues ??= new Set();
    if (q.attendues.has(k)) return true;
    if (!a.demande(this, f, k)) return false;
    q.attendues.add(k);
    return true;
  }
  /** Rend la mémoire des boucles, sauf leur première image */
  oublie() {
    for (const q of this.feuilles) if (q.genre === 'boucle') q.images.fill(undefined, 1);
    this.complet = false;
  }

  /** L'eau aura besoin de ce qu'elle reflète : à appeler avant de déclarer le lointain */
  garde() {
    this.fonds = this.tampon('loin');
  }

  /** `t` : secondes ; `dx` : décalage du plan ; `presse` : pas le temps de peindre une image neuve */
  dessine(c: CanvasRenderingContext2D, plan: Plan, dx: number, t: number, presse = false) {
    const { g, ox, oy } = this;
    for (const q of this.feuilles) {
      if (q.plan !== plan) continue;
      if (q.genre === 'vif') {
        this.regle(plan);
        AV = (t / BOUCLE_S) % 1;
        TR = AV * 2 * pi;
        const e = new Ecran(c);
        e.ox = ox + Math.round(dx);
        e.oy = oy;
        if (plan === 'air') e.tour = g.L + 24;
        graineDe(q.peintres[0].nom);
        (q.peintres[0].f as Peintre<Support>)(e);
        continue;
      }
      let k = 0;
      if (q.genre === 'boucle') {
        const n = q.images.length;
        k = floor(t * PAR_S + 1e-6) % n;
        if (q.images[k] === undefined) {
          // à défaut, l'image la plus proche déjà peinte
          let j = presse || this.atelier?.ouvert ? 1 : n;
          while (j < n && q.images[mod(k - j, n)] === undefined) j++;
          if (j < n) k = mod(k - j, n);
          else q.images[k] = enImage(this.peintBoucle(q, k));
        }
      }
      const i = q.images[k];
      if (!i) continue;
      const [bx, by] = q.bouge ? q.bouge(t) : [0, 0];
      const x = i.x + ox + Math.round(dx + bx), y = i.y + oy + Math.round(by);
      if (q.derive) {
        const tour = max(660, g.L + 190);
        const base = mod(x + t * q.derive + tour / 2, tour) - tour / 2;
        for (const d of [-tour, 0, tour]) if (base + d < g.L && base + d + i.t.width > 0) c.drawImage(i.t, floor(base + d), i.y + Math.round(oy * 0.55));
      } else if (x < g.L && x + i.t.width > 0) c.drawImage(i.t, x, y);
    }
  }
}
/** L'eau : ce que le lac renvoie, en entiers, dans le repère du lointain */
export const reflete = () => decor.garde();
export const renvoie = (x: number, y: number) => decor.fonds?.lit(max(GAUCHE, min(DROITE - 1, x)), max(HAUT, y));

/* ---------- La lumière du moment ---------- */

const pese = (a: number, b: number, c: number) => a * jour + b * soir + c * nuit;
/** Mélange de ce qui vaut le jour, au couchant et la nuit : nombres, teintes, rampes, ou tables de tout cela */
export function choix<T>(a: T, b: T, c: T = b): T {
  if (typeof a === 'number') return pese(a, b as number, c as number) as T;
  if (typeof a === 'string') {
    const [u, v, w] = [rvb(a), rvb(b as string), rvb(c as string)];
    return hexa(u.map((n, i) => pese(n, v[i], w[i]))) as T;
  }
  if (Array.isArray(a)) {
    // des rampes de longueurs différentes se répondent d'un bout à l'autre
    const de = (t: unknown[], i: number) => t[Math.round((i / max(1, a.length - 1)) * (t.length - 1))];
    return a.map((v, i) => choix(v, de(b as unknown[], i), de(c as unknown[], i))) as T;
  }
  return Object.fromEntries(Object.keys(a as object).map((k) => [k, choix(a[k as keyof T], b[k as keyof T], c[k as keyof T])])) as T;
}
/** Une rampe peinte pour le plein jour, à la lumière du moment : ombres violettes et clartés
 *  dorées le soir, tout bleuit la nuit. `force` : ce qui luit de soi-même change moins. */
export function lum(R: Rampe, force = 1): string[] {
  return R.map((h, i) => {
    const q = R.length > 1 ? i / (R.length - 1) : 0.5;
    const [a, b, c] = rvb(h);
    const gris = a * 0.3 + b * 0.59 + c * 0.11;
    const s = mele(hexa([a * 0.98, b * 0.85, c * 0.84]), q > 0.5 ? '#ffb878' : '#43285c', q > 0.5 ? (q - 0.5) * 0.55 : (0.5 - q) * 0.5);
    const n = [[a, 0.3, 7], [b, 0.365, 12], [c, 0.5, 31]].map(([v, w, o]) => (v * 0.88 + gris * 0.12) * w * (1 + q * 0.35) + o);
    return mele(h, choix(h, s, hexa(n)), force);
  });
}

export function voileau(c: Support, x: number, y: number, teinte: string, a: number) {
  if (a > 0.02) c.pose(x + 0.5, y + 0.5, ((floor(min(1, a) * 255) << 24) | (encre(teinte) & 0xffffff)) >>> 0);
}

/* ---------- Ce que partagent les lieux ---------- */

export function ciel(t: { jour: Rampe; couchant: Rampe; nuit: Rampe }, hz = SOL, fort = 0.28) {
  const { matin } = decor.m;
  const T = choix(t.jour, matin ? t.couchant.map((v) => mele(v, '#f4b6cc', 0.22)) : t.couchant, t.nuit);
  decor.poseAstre(hz);
  const [ax, ay, n] = [ASX, ASY, T.length - 1];
  fixe('ciel', 'ciel', (c) => {
    c.peint(T, GAUCHE, HAUT, DROITE, BAS, (x, y) => {
      const d = sqrt((x - ax) ** 2 + ((y - ay) * 1.3) ** 2);
      const v = max(0, (y - HAUT) / (hz - HAUT)) ** 1.05 + max(0, 1 - d / 170) ** 2 * fort - (bruit(x / 70, y / 16) - 0.5) * 0.06;
      const k = max(0, min(0.9999, v)) * n, i = floor(k);
      // un palier, puis un passage tramé
      return (i + max(0, min(1, (k - i - 0.32) / 0.36))) / n;
    }, 1);
    // elles s'allument une à une à mesure que la nuit tombe
    for (let i = 0; i < (DROITE - GAUCHE) * 0.55; i++) {
      const x = GAUCHE + rng() * (DROITE - GAUCHE), y = HAUT + rng() ** 1.4 * (hz - HAUT) * 0.8, v = rng();
      if (rng() > nuit * 1.3 - 0.3) continue;
      c.px(v < 0.2 ? '#f6f4e4' : v < 0.5 ? '#a4b4d8' : '#6076a4', x, y);
      if (v < 0.035) {
        c.px('#7f92bc', x - 1, y, 3, 1);
        c.px('#7f92bc', x, y - 1, 1, 3);
        c.px('#ffffff', x, y);
      }
    }
  }, { large: true });
}
const MERS = [[-0.32, -0.24, 0.24], [0.27, 0.13, 0.3], [-0.1, 0.5, 0.17], [0.42, -0.4, 0.13], [-0.55, 0.2, 0.13], [0.05, -0.62, 0.1], [0.6, 0.35, 0.1]];
export function astre(soleil = 14, lune = soleil, P: { disque?: string; halo?: string; lune?: Rampe } = {}) {
  const [ax, ay] = [ASX, ASY];
  const deJour = decor.m.astre === 'soleil';
  const disque = P.disque ?? choix('#fffbe2', '#fff2c0', '#fff2c0'), h = P.halo ?? (deJour ? choix('#f4f2d8', '#ffdf9c') : '#8fa4c0');
  // dans le ciel encore clair, la lune est pâle
  const LUNE = (P.lune ?? ['#a8b0bc', '#ccd0cc', '#e6e6d6', '#f8f6e6']).map((t) => mele('#a8c4e0', t, min(1, 0.45 + nuit * 0.7)));
  fixe('ciel', 'astre', (c) => {
    const R = deJour ? soleil : lune;
    if (deJour) c.boule(ax, ay, R, R, [mele(disque, h, 0.6), disque, '#fffdf2'], () => 0.35);
    else c.boule(ax, ay, R, R, LUNE, (_x, _y, u, v) => {
      let m = 0.12;
      for (const [a, b, r] of MERS) {
        const d = (u - a) ** 2 + (v - b) ** 2;
        if (d < r * r) m = -0.22;
        else if (d < (r + 0.08) ** 2) m = 0.2;
      }
      return m;
    });
    for (let j = -R * 1.9; j <= R * 1.9; j++)
      for (let i = -R * 1.9; i <= R * 1.9; i++) {
        const d = sqrt(i * i + j * j) / R;
        if (d > 1.02 && d < 1.9) voileau(c, ax + i, ay + j, h, (floor((1 - d / 1.9) ** 1.4 * 6 + trame(ax + i, ay + j) * 0.9) / 7) * (deJour ? 1 : 0.4 + 0.6 * nuit));
      }
  });
}

interface Terrain {
  herbe: Rampe;
  chemin: Rampe;
  /** Le talus du bas, du plus sombre au plus clair */
  bas: Rampe;
  cailloux?: Rampe;
  nb?: number;
  crete?: number;
  grain?: number;
  /** Dalles au lieu de la terre battue ; pas de liseré d'herbe sous le chemin */
  paves?: boolean;
  lisse?: boolean;
  talus?: (x: number, y: number, v: number) => number;
}
/** Le bord d'herbe, le chemin, et le talus jusqu'au bas de l'écran */
export function sol(s: Terrain, plus?: (c: Calque) => void) {
  fixe('sol', 'sol', (c) => {
    c.peint(s.herbe, GAUCHE, SOL - 4, DROITE, SOL + 6, (x, y) => {
      const top = SOL - bruit(x / 6, 2) * (s.crete ?? 2.4);
      return y < top ? NaN : 0.78 - (y - top) * 0.1 + (hache(x, y) - 0.5) * (s.grain ?? 0.3);
    });
    c.peint(s.chemin, GAUCHE, SOL + 2, DROITE, SOL + 5 + CH, (x, y) => {
      if (y < SOL + 3 + bruit(x / 4, 5) * 2) return NaN;
      const v = (y - SOL - 3) / CH;
      if (s.paves) return 0.74 - v * 0.22 + maconnerie(x + (y - SOL) * 0.6, y - SOL, 15, 5, 4);
      const orniere = abs(v - 0.34) < 0.09 || abs(v - 0.74) < 0.09 ? -0.14 : 0;
      return 0.84 - v * 0.26 + orniere + (bruit(x / 6, y / 1.6) - 0.5) * 0.3 + (bruit(x / 40, y / 5) - 0.5) * 0.16;
    });
    if (s.cailloux)
      for (let i = 0; i < ((s.nb ?? 70) * (DROITE - GAUCHE)) / L; i++) {
        const x = GAUCHE + rng() * (DROITE - GAUCHE), y = SOL + 6 + rng() * (CH - 5), l = 2 + floor(rng() * 3);
        c.px(s.chemin[1], x, y + 1, l + 1);
        c.px(s.cailloux[rng() < 0.5 ? 3 : 2], x, y, l);
        c.px(s.cailloux[s.cailloux.length - 1], x, y, 1);
      }
    const Y = SOL + 3 + CH;
    c.peint(s.bas, GAUCHE, Y - 1, DROITE, BAS, (x, y) => {
      const top = Y - bruit(x / 5, 8) * 2.5;
      if (y < top) return NaN;
      const v = (y - top) / (BAS - top);
      if (s.talus) return s.talus(x, y, v);
      // des coussins d'herbe qui se recouvrent
      const g = (y + bruit(x / 14, 3) * 9) / (9 + v * 12), j = floor(g), w = g - j;
      return 0.95 - v * 0.85 + (w < 0.16 ? 0.16 : 0) - w * 0.1 + (bruit(x / 2.2 + j * 7, y / 6) - 0.5) * 0.3;
    }, 0.35);
    if (!s.lisse)
      for (let x = GAUCHE; x < DROITE; x++) {
        const h = hache(x, 12) * 4;
        c.px(s.herbe[1 + floor(hache(x, 13) * 3)], x, Y - h, 1, h + 2);
      }
  }, { large: true });
  if (plus) fixe('sol', 'talus', plus);
}

/** Le vent passe par vagues, de gauche à droite */
export const souffle = (x: number) => sin(TR - x * 0.034) * 0.6 + sin(TR * 2 - x * 0.09) * 0.3 + 0.1;
/** Un brin d'herbe qui ploie ; rend où est sa pointe */
export function brin(c: Support, x: number, y: number, h: number, R: Rampe, k: number): [number, number] {
  const s = souffle(x) * h * 0.32;
  for (let j = 0; j <= h; j++) {
    const q = j / h;
    c.px(R[min(R.length, k + floor(q * 2.4)) - 1], x + s * q * q, y - j);
  }
  return [x + s, y - h];
}
export function prairie(c: Support, y: number, R: Rampe, seuil: number, haut: number, pas = 1.7) {
  for (let x = 0; x <= L; x += pas) {
    const d = bruit(x / 22, 6);
    if (d > seuil) brin(c, x, y, 3 + d * haut * rng() + rng() * 2, R, 2 + floor(rng() * 2));
  }
}
export function fleur(c: Support, x: number, y: number, k: string, coeur = '#ffd86a') {
  c.px(k, x - 1, y, 3);
  c.px(k, x, y - 1, 1, 3);
  c.px(coeur, x, y);
}
/** Buissons du premier plan, en contre-jour */
export function buissons(c: Calque, l: readonly (readonly number[])[], B: Rampe) {
  const bas = BAS - 270;
  for (const [x, y, r] of l) {
    const d = sin(TR + x * 0.05) * 0.8;
    c.feuillage([[x + d, y + bas, r], [x - r * 0.8, y + 5 + bas, r * 0.7], [x + r * 0.85 + d * 0.5, y + 4 + bas, r * 0.75]], B, 0.08);
  }
}
/** Ce qui flotte dans l'air : `f` reçoit le rang du grain et trois tirages à lui */
export function air(nom: string, nb: number, f: (c: Support, i: number, a: number, b: number, d: number) => void) {
  vif('air', nom, (c) => {
    graine(3);
    for (let i = 1; i <= nb; i++) f(c, i, rng(), rng(), rng());
  });
}
/** Des bouffées qui montent, s'élargissent et s'effacent */
export function fumee(c: Calque, x: number, y: number, haut: number, r0: number, r1: number, R: Rampe, nb: number, derive: number, force = 1.7) {
  for (let i = 0; i < nb; i++) {
    const p = (AV + i / nb) % 1, r = r0 + (r1 - r0) * p;
    const X = x + derive * p ** 1.3 + sin(p * 7 + i * 2) * r0 * 0.7, Y = y - haut * p;
    c.peint(R, X - r, Y - r, X + r + 1, Y + r + 1, (a, b) => {
      const u = (a - X) / r, v = (b - Y) / r;
      const d = u * u + v * v + (bruit(a / 3 + i * 9, b / 3 + p * 6) - 0.5) * 0.5;
      return d > 1 || trame(a, b) > (1 - p) * force ? NaN : eclat(u, v);
    });
  }
}
/** Sème le long du plan, d'abord comme dans la maquette, puis de part et d'autre */
export function seme(a: number, b: number, pas: number, f: (x: number, i: number) => void) {
  let i = 0;
  for (let x = a + pas * rng(); x < b; x += pas * (0.6 + rng() * 0.8)) f(floor(x + 0.5), i++);
  if (b - a < L * 0.9) return;
  for (let x = b + pas * rng(); x < DROITE; x += pas * (0.6 + rng() * 0.8)) f(floor(x + 0.5), i++);
  for (let x = a - pas * rng(); x > GAUCHE; x -= pas * (0.6 + rng() * 0.8)) f(floor(x + 0.5), i++);
}
