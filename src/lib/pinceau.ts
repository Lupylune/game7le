/**
 * De quoi peindre les lieux du voyage, au pixel : un tampon (`Calque`), des formes
 * éclairées d'en haut à gauche, et les matières qu'elles portent (roche, feuillage,
 * maçonnerie, neige…). Le principe est toujours le même : une clarté par point, une
 * rampe de teintes, une trame de Bayer entre deux tons.
 *
 * Les lieux ont d'abord été dessinés dans Aseprite avec ces mêmes outils : ils parlent
 * en coordonnées de cette maquette (480 px de large, le sol à 194), quel que soit
 * l'écran. `ox` / `oy` disent où elle tombe dans le tampon.
 */
export type Rampe = readonly string[];
type Pt = readonly number[];
/** Une clarté (0 à 1), ou `NaN` hors de la forme */
type Clarte = (x: number, y: number) => number;

export const { sin, cos, floor, sqrt, abs, max, min, PI: pi } = Math;
/** Reste toujours positif : les lieux débordent à gauche de zéro */
export const mod = (a: number, b: number) => ((a % b) + b) % b;
/** Parcourt une liste avec le rang de chacun, compté depuis 1 */
export function* rangs<T>(t: readonly T[]): Generator<[number, T]> {
  for (let i = 0; i < t.length; i++) yield [i + 1, t[i]];
}

/* ---------- Tirages et bruits ---------- */

let etat = 1;
/** Repart d'une graine : un calque est le même à chaque fois qu'on le peint */
export const graine = (n: number) => void (etat = n * 7919 + 17);
export const rng = () => {
  etat = (Math.imul(etat, 1103515245) + 12345) & 0x7fffffff;
  return (floor(etat / 256) % 100000) / 100000;
};
/** Fait des tirages à part, sans déranger la suite de ceux du calque */
export function aPart(n: number, f: () => void) {
  const avant = etat;
  graine(n);
  f();
  etat = avant;
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const trame = (x: number, y: number) => BAYER[(floor(y) & 3) * 4 + (floor(x) & 3)];
export const hache = (x: number, y: number) => {
  let n = (Math.imul(x, 374761393) + Math.imul(y, 668265263)) | 0;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
/** Bruit doux, de 0 à 1 */
export function bruit(x: number, y: number): number {
  const i = floor(x), j = floor(y);
  let u = x - i, v = y - j;
  u = u * u * (3 - 2 * u);
  v = v * v * (3 - 2 * v);
  const a = hache(i, j) * (1 - u) + hache(i + 1, j) * u;
  const b = hache(i, j + 1) * (1 - u) + hache(i + 1, j + 1) * u;
  return a * (1 - v) + b * v;
}

/* ---------- Couleurs ---------- */

export const rvb = (h: string) => {
  const n = parseInt(h.slice(1, 7), 16);
  return [n >> 16, (n >> 8) & 255, n & 255];
};
export const hexa = (v: number[]) => '#' + v.map((n) => Math.round(min(255, max(0, n))).toString(16).padStart(2, '0')).join('');
/** Mélange de `a` vers `b` */
export const mele = (a: string, b: string, p: number) => {
  const [u, v] = [rvb(a), rvb(b)];
  return hexa(u.map((n, i) => n + (v[i] - n) * p));
};
/** Une rampe voilée par la distance : tout y tire vers la teinte de l'air */
export const voile = (R: Rampe, air: string, p: number): string[] => R.map((t) => mele(t, air, p));

const entiers = new Map<string, number>();
/** Une teinte en entier, prête pour un tampon (petit-boutiste : ABVR) */
export function encre(t: string): number {
  let n = entiers.get(t);
  if (n === undefined) {
    const [r, v, b] = rvb(t);
    n = (0xff000000 | (b << 16) | (v << 8) | r) >>> 0;
    if (entiers.size > 6000) entiers.clear();
    entiers.set(t, n);
  }
  return n;
}
/** `b` posé sur `a` avec l'opacité `p` */
export const fond = (a: number, b: number, p: number) => {
  const m = (d: number) => Math.round(((a >>> d) & 255) + (((b >>> d) & 255) - ((a >>> d) & 255)) * p) << d;
  return (0xff000000 | m(16) | m(8) | m(0)) >>> 0;
};

/* ---------- Clartés ---------- */

const [LX, LY, LZ] = [-0.5, -0.66, 0.56];
/** Clarté d'une surface tournée vers (nx, ny) */
export function eclat(nx: number, ny: number): number {
  const nz = sqrt(max(0, 1 - nx * nx - ny * ny));
  const d = nx * LX + ny * LY + nz * LZ;
  // la lumière du sol remonte un peu dans l'ombre
  return 0.12 + 0.8 * max(0, d) + (d < 0.05 ? 0.12 * max(0, ny) : 0) + (d > 0.955 ? 0.2 : 0);
}
/** Blocs fendus : une clarté par bloc, une fente (`FENTE`) entre deux */
export const FENTE = -0.26;
export function roche(x: number, y: number, t: number, g = 0, etire = 1): number {
  const u = x / t, v = y / (t * etire);
  const i = floor(u), j = floor(v);
  let a = 9, b = 9, id = 0;
  for (let q = -1; q < 2; q++)
    for (let p = -1; p < 2; p++) {
      const n = hache(i + p + g * 31, j + q);
      const d = (i + p + 0.15 + n * 0.7 - u) ** 2 + (j + q + 0.15 + ((n * 7.31) % 1) * 0.7 - v) ** 2;
      if (d < a) {
        b = a;
        a = d;
        id = n;
      } else if (d < b) b = d;
    }
  return sqrt(b) - sqrt(a) < 0.11 ? FENTE : (id - 0.5) * 0.3;
}
/** Pierres de taille : assises décalées, joints creux, arête claire */
export function maconnerie(x: number, y: number, l = 9, h = 5, g = 0): number {
  const j = floor(y / h);
  const u = x + (j & 1 ? l / 2 : 0) + (hache(j, g) * l) / 3;
  const i = floor(u / l);
  const a = u - i * l, b = y - j * h;
  if (b < 1 || a < 1) return -0.2;
  return (hache(i, j + g * 17) - 0.5) * 0.24 + (b < 2 ? 0.1 : 0);
}

/** Les reliefs s'affaissent dans la marge des plans, pour que deux lieux se raccordent. */
let pentes: (x: number) => number = () => 1;
export const regleMarges = (gauche: number, droite: number, marge: number) => {
  pentes = marge ? (x) => min(1, max(0, (x - gauche) / marge), max(0, (droite - x) / marge)) ** 0.7 : () => 1;
};

/* ---------- Ce sur quoi on peint ---------- */

/** Ce que savent faire un tampon et l'écran */
export interface Support {
  px(t: string, x: number, y: number, l?: number, h?: number): void;
  /** Un point ; `n` : couleur en entier, opacité comprise */
  pose(x: number, y: number, n: number): void;
  /** Ce qui est déjà peint là, sur un tampon */
  lit(x: number, y: number): number | undefined;
  halo(x: number, y: number, r: number, teinte: string, force: number, ey?: number): void;
}

const cadre = (pts: readonly Pt[], e: number) => {
  let [x0, y0, x1, y1] = [1e9, 1e9, -1e9, -1e9];
  for (const [x, y] of pts) {
    x0 = min(x0, x);
    x1 = max(x1, x);
    y0 = min(y0, y);
    y1 = max(y1, y);
  }
  return [x0 - e, y0 - e, x1 + e + 1, y1 + e + 1];
};

export class Calque implements Support {
  readonly l: number;
  readonly h: number;
  readonly d: Uint32Array<ArrayBuffer>;
  /** Où tombe l'origine de la maquette */
  ox: number;
  oy: number;
  /** Ce qui sort d'un côté rentre de l'autre : un plan qui défile sans fin */
  readonly tourne: boolean;
  constructor(l: number, h: number, ox = 0, oy = 0, tourne = false) {
    this.l = l;
    this.h = h;
    this.d = new Uint32Array(l * h);
    this.ox = ox;
    this.oy = oy;
    this.tourne = tourne;
  }
  /** Bords, en coordonnées de la maquette */
  get gauche() { return -this.ox; }
  get droite() { return this.l - this.ox; }
  get haut() { return -this.oy; }
  get bas() { return this.h - this.oy; }

  pose(x: number, y: number, n: number) {
    x = floor(x) + this.ox;
    y = floor(y) + this.oy;
    if (this.tourne) x = mod(x, this.l);
    if (x < 0 || y < 0 || x >= this.l || y >= this.h) return;
    const i = y * this.l + x;
    const a = n >>> 24, dessous = this.d[i];
    // posé sur du vide, un voile garde son opacité ; sur un voile, la plus forte l'emporte
    this.d[i] = a === 255 || dessous === 0 ? n >>> 0 : dessous >>> 24 === 255 ? fond(dessous, n, a / 255) : a > dessous >>> 24 ? n >>> 0 : dessous;
  }
  lit(x: number, y: number) {
    x = floor(x) + this.ox;
    y = floor(y) + this.oy;
    return x < 0 || y < 0 || x >= this.l || y >= this.h ? undefined : this.d[y * this.l + x] || undefined;
  }
  px(t: string, x: number, y: number, l = 1, h = 1) {
    x = floor(x + 0.5);
    y = floor(y + 0.5);
    l = floor(l + 0.5);
    h = floor(h + 0.5);
    const n = encre(t);
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) this.pose(x + i, y + j, n);
  }
  /** Le cœur de tout : une clarté par point, traduite en teinte de la rampe */
  peint(R: Rampe, x0: number, y0: number, x1: number, y1: number, f: Clarte, grain = 0.6) {
    const t = R.map(encre);
    const n = R.length - 1;
    const { l, ox, oy, d } = this;
    const [a, b] = this.tourne ? [floor(x0), Math.ceil(x1)] : [max(this.gauche, floor(x0)), min(this.droite, Math.ceil(x1))];
    for (let y = max(this.haut, floor(y0)); y < min(this.bas, Math.ceil(y1)); y++)
      for (let x = a; x < b; x++) {
        const v = f(x, y);
        if (v !== v) continue;
        const k = floor(v * n + 0.5 + (BAYER[(y & 3) * 4 + (x & 3)] - 0.5) * grain);
        d[(y + oy) * l + (this.tourne ? mod(x + ox, l) : x + ox)] = t[k < 0 ? 0 : k > n ? n : k];
      }
  }
  boule(cx: number, cy: number, rx: number, ry: number, R: Rampe, plus?: (x: number, y: number, u: number, v: number) => number, grain = 0.5) {
    this.peint(R, cx - rx, cy - ry, cx + rx + 1, cy + ry + 1, (x, y) => {
      const u = (x + 0.5 - cx) / rx, v = (y + 0.5 - cy) / ry;
      return u * u + v * v > 1 ? NaN : eclat(u, v) + (plus ? plus(x, y, u, v) : 0);
    }, grain);
  }
  /** Polygone ; `ton` : sa clarté, unie ou point par point */
  poly(pts: readonly Pt[], R: Rampe, ton: number | Clarte, grain?: number) {
    const [x0, y0, x1, y1] = cadre(pts, 0);
    this.peint(R, x0, y0, x1, y1, (x, y) => {
      let dedans = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [a, b] = pts[i], [c, e] = pts[j];
        if (b > y + 0.5 !== e > y + 0.5 && x + 0.5 < ((c - a) * (y + 0.5 - b)) / (e - b) + a) dedans = !dedans;
      }
      return dedans ? (typeof ton === 'number' ? ton : ton(x, y)) : NaN;
    }, grain);
  }
  /** Cylindre debout ; `demi` : sa demi-largeur, ou son profil */
  colonne(cx: number, y0: number, y1: number, demi: number | ((y: number) => number), R: Rampe, plus?: (u: number, y: number, x: number) => number, grain = 0.5) {
    const e = typeof demi === 'number' ? () => demi : demi;
    const g = max(e(y0), e(y1 - 1)) + 2;
    this.peint(R, cx - g, y0, cx + g + 1, y1, (x, y) => {
      const u = (x + 0.5 - cx) / e(y);
      return u < -1 || u > 1 ? NaN : eclat(u * 0.96, -0.12) + (plus ? plus(u, y, x) : 0);
    }, grain);
  }
  /** Trait rond, de `e0` à `e1` pixels d'épaisseur */
  trait(pts: readonly Pt[], e0: number, e1: number, R: Rampe, plus?: Clarte) {
    const [x0, y0, x1, y1] = cadre(pts, max(e0, e1));
    this.peint(R, x0, y0, x1, y1, (x, y) => {
      let u = 0, v = 0, m = 9;
      for (let k = 1; k < pts.length; k++) {
        const [a, b] = pts[k - 1], [c, d] = pts[k];
        const q = max(0, min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
        const r = max(0.55, (e0 + ((e1 - e0) * (k - 1 + q)) / (pts.length - 1)) / 2);
        const i = (x - a - (c - a) * q) / r, j = (y - b - (d - b) * q) / r;
        if (i * i + j * j < m) {
          u = i;
          v = j;
          m = i * i + j * j;
        }
      }
      return m > 1 ? NaN : eclat(u * 0.9, v * 0.9) + (plus ? plus(x, y) : 0);
    }, 0.4);
  }

  /** Cumulus : des bouffées posées sur une base plate et effilochée */
  cumulus(x: number, y: number, l: number, h: number, R: Rampe) {
    const B: [number, number, number][] = [];
    const n = max(4, floor(l / 8 + 0.5)), cime = 0.3 + rng() * 0.4;
    for (let i = 0; i < n; i++) {
      const p = (i + 0.5) / n;
      const e = p < cime ? p / cime : (1 - p) / (1 - cime);
      const m = h * min(1, 0.2 + sin((e * pi) / 2) ** 1.3 * (0.65 + rng() * 0.35));
      const r = max(3, min(m * 0.52, l * 0.15) * (0.8 + rng() * 0.35));
      B.push([x + p * l, y - m + r, r]);
      // du corps sous la bouffée, et des boutons sur son dos
      for (let b = y - m + r * 1.7; b < y; b += r * 0.9) B.push([x + p * l + (rng() - 0.5) * 5, b, r * (0.95 + rng() * 0.2)]);
      if (r > 5)
        for (let k = 0; k < 2; k++) {
          const w = -pi * (0.2 + rng() * 0.6);
          B.push([x + p * l + cos(w) * r * 0.8, y - m + r + sin(w) * r * 0.75, r * (0.35 + rng() * 0.2)]);
        }
    }
    const s = rng() * 90;
    this.peint(R, x - 14, y - h - 9, x + l + 14, y + 3, (a, b) => {
      if (b > y - 2 + (bruit(a / 9 + s, 3) - 0.5) * 6) return NaN;
      let z = -1, u = 0, v = 0;
      for (const [bx, by, r] of B) {
        const i = (a - bx) / r, j = (b - by) / r, d = i * i + j * j;
        if (d > 1) continue;
        const k = sqrt(1 - d) * r;
        if (k > z) {
          z = k;
          u = i;
          v = j;
        }
      }
      return z < 0 ? NaN : eclat(u, v) * 0.58 + 0.1 + min(1, (y - b) / h) * 0.42 + (bruit(a / 7 + s, b / 4) - 0.5) * 0.12;
    }, 0.75);
  }
  /** Cirrus : un filé, plus dense en son milieu */
  cirrus(x: number, y: number, l: number, h: number, R: Rampe) {
    const s = rng() * 90;
    this.peint(R, x, y - h, x + l, y + h, (a, b) => {
      const p = (a - x) / l;
      const q = (b - y - (bruit(a / 24 + s, 1) - 0.5) * h * 0.8) / h;
      const e = max(0, sin(p * pi)) ** 0.8 * (0.35 + bruit(a / 15 + s, 5) * 0.75) * (0.55 + bruit(a / 6 + s, b * 0.9) * 0.6);
      return abs(q) > e ? NaN : 0.55 - (q / max(0.1, e)) * 0.45;
    }, 0.9);
  }
  /**
   * Un massif : des pics qui se recouvrent, chacun avec son arête brisée entre le
   * versant éclairé et l'ombre, ses contreforts, et sa neige dans les creux.
   */
  massif(base: number, haut: number, pas: number, R: Rampe, { neige = 0, blancs = [] as Rampe, raide = 1.05, min: mini = 0.45 } = {}) {
    const pics: { x: number; h: number; s: number; p: number }[] = [];
    const pic = (x: number) => pics.push({ x, h: haut * (mini + rng() * (1 - mini)), s: rng() * 99, p: ((raide * haut) / pas) * (0.85 + rng() * 0.4) });
    let x = -pas;
    for (; x < 480 + pas * 2; x += pas * (0.6 + rng() * 0.6)) pic(x);
    // la chaîne continue de part et d'autre de la maquette
    aPart(haut * 7 + pas, () => {
      for (; x < this.droite + pas; x += pas * (0.6 + rng() * 0.6)) pic(x);
      for (let g = -pas * 1.9; g > this.gauche - pas; g -= pas * (0.6 + rng() * 0.6)) pic(g);
    });
    pics.sort((a, b) => a.h - b.h); // les plus hauts derrière
    const tR = R.map(encre), tN = blancs.map(encre);
    base = floor(base + 0.5);
    for (x = this.gauche; x < this.droite; x++) {
      const pente = pentes(x);
      const ici: [(typeof pics)[number], number][] = [];
      let sommet = 0;
      for (const q of pics) {
        const t = q.h - abs(x - q.x) * q.p + (bruit(x / 5 + q.s, 1) - 0.5) * 7 + (bruit(x / 2 + q.s, 8) - 0.5) * 2.5 - (1 - pente) * haut;
        if (t > 0) {
          ici.push([q, t]);
          sommet = max(sommet, t);
        }
      }
      for (let y = floor(sommet); y > 0; y--) {
        const k = ici.find((q) => q[1] >= y);
        if (!k) continue;
        const [q, t] = k;
        const d = q.h - y;
        const clair = x < q.x + (bruit(d / 9 + q.s, 2) - 0.5) * (4 + d * 0.75);
        const e = (x - q.x) / (d + 9);
        const pli = (bruit(e * 9 + q.s, d / 26 + q.s) - 0.5) * 0.75 + (bruit(e * 27 + q.s, d / 12) - 0.5) * (0.2 + min(1, d / 60) * 0.45);
        let ton = (clair ? 0.7 : 0.26) + pli * (clair ? 0.55 : 0.5) + (t - y < 1.5 ? 0.12 : 0) - (d / haut) * 0.1;
        let T = tR;
        if (neige && y > haut * (1 - neige) + (bruit(e * 11 + q.s, 4) - 0.5) * haut * 0.42 + (clair ? 0 : haut * 0.05)) {
          T = tN;
          ton = (clair ? 0.86 : 0.3) + pli * 0.6;
        }
        const n = T.length - 1;
        this.pose(x, base - y, T[max(0, min(n, floor(ton * n + 0.5 + (trame(x, base - y) - 0.5) * 0.7)))]);
      }
    }
  }
  /** Collines ; rend leur profil, pour y poser des choses */
  collines(base: number, haut: number, onde: number, R: Rampe, plus?: (x: number, y: number, d: number) => number): (x: number) => number {
    const f = rng() * 9;
    const profil = (x: number) => floor(base - haut * (0.55 + 0.3 * sin(x / onde + f) + 0.15 * sin((x / onde) * 2.3 + f * 2)) * pentes(x) + 0.5);
    const g = this.gauche - 4;
    const tops = Array.from({ length: this.l + 9 }, (_, i) => profil(g + i));
    this.peint(R, this.gauche, base - haut * 1.1, this.droite, base, (x, y) => {
      const i = x - g, d = y - tops[i];
      if (d < 0) return NaN;
      return (d < 1 ? 0.95 : 0.74) - ((tops[i + 4] - tops[i - 4]) / 8) * 0.9 - (d / haut) * 0.5 + (bruit(x / 9, y / 3) - 0.5) * 0.22 + (plus ? plus(x, y, d) : 0);
    }, 0.8);
    return profil;
  }
  /** Conifère : des étages de branches frangées, clairs au bout, creux dessous */
  pin(x: number, bas: number, h: number, R: Rampe, neige?: Rampe) {
    x = floor(x + 0.5);
    h = floor(h + 0.5);
    const s = mod(x * 7919, 97);
    const etages = max(3, floor(h / 6 + 0.5)), corps = h - 3, y0 = bas - h;
    this.px(R[0], x - (h > 26 ? 1 : 0), bas - 3, h > 26 ? 3 : 1, 3);
    const f = (blanc: boolean) => (a: number, y: number) => {
      const i = a - x, p = (y - y0) / corps;
      if (p < 0) return NaN;
      const e = (p ** 0.9 * etages) % 1;
      const large = (p * 0.24 * h + 0.6) * (0.52 + 0.5 * e) + (hache(floor(y + s), i < 0 ? 1 : 2) - 0.5) * 1.5;
      if (abs(i) > large) return NaN;
      const u = i / max(1, large);
      if (blanc) return e < 0.62 - max(0, u) * 0.35 && hache(a + s, y) > 0.12 + e * 0.35 ? 0.75 - u * 0.4 : NaN;
      return 0.5 - u * 0.34 + (e - 0.5) * 0.42 + (hache(a, floor(y + s)) - 0.5) * 0.3;
    };
    const [g, d] = [x - h * 0.3 - 2, x + h * 0.3 + 3];
    this.peint(R, g, y0, d, bas - 2, f(false), 0.3);
    if (neige) this.peint(neige, g, y0, d, bas - 2, f(true), 0.3);
  }
  rocher(x: number, bas: number, l: number, h: number, R: Rampe, mousse?: Rampe) {
    const s = mod(floor(x) * 13, 57);
    const dedans = (a: number, y: number) => [(a - x) / (l / 2), (y - bas) / h];
    this.peint(R, x - l / 2, bas - h, x + l / 2 + 1, bas, (a, y) => {
      const [u, v] = dedans(a, y);
      return u * u * (0.9 + bruit(a / 3 + s, y / 3) * 0.35) + v * v > 1 ? NaN : eclat(u * 0.85, v * 0.95) + roche(a, y, 6, s) * 0.7;
    });
    if (mousse) this.peint(mousse, x - l / 2, bas - h, x + l / 2 + 1, bas, (a, y) => {
      const [u, v] = dedans(a, y);
      return u * u + v * v > 1 || v > -0.5 + (bruit(a / 3, s) - 0.5) * 0.7 ? NaN : 0.75 - u * 0.4;
    });
  }

  /**
   * Frondaison : des bouquets de feuilles qui se recouvrent, du haut vers le bas.
   * Chacun a son dessous sombre et ses feuilles claires du côté du jour ; la masse
   * entière donne la lumière générale. `M` : ellipses [x, y, rx, ry, recul].
   */
  frondaison(M: readonly Pt[], R: Rampe, { r: r0 = 6, pas = 5.2, vent = null as Clarte | null, graine: s = 1 } = {}) {
    const B: [number, number, number, number][] = [];
    for (const [m, q] of rangs(M))
      for (let y = q[1] - q[3], j = 0; y <= q[1] + q[3]; y += pas * 0.8, j++)
        for (let x = q[0] - q[2] + (j % 2) * pas * 0.5, i = 0; x <= q[0] + q[2]; x += pas, i++) {
          const a = hache(i + m * 131 + s, j + m * 17), b = hache(j * 7 + m * 31, i + s * 13);
          const X = x + (a - 0.5) * pas * 1.5, Y = y + (b - 0.5) * pas * 1.3;
          const u = (X - q[0]) / q[2], v = (Y - q[1]) / q[3], d = u * u + v * v;
          // le bord s'effiloche : tous les bouquets n'y sont pas
          if (d < 0.78 + a * 0.34) B.push([X, Y, r0 * (0.72 + b * 0.6) * (d > 0.8 ? 0.72 : 1), 0.5 - u * 0.2 - v * 0.4 - (q[4] ?? 0) + (a - 0.5) * 0.16]);
        }
    B.sort((a, b) => a[1] - b[1] || a[0] - b[0]);
    const E = R.map(encre), n = R.length;
    const teinte = (v: number) => E[max(0, min(n - 1, floor(v * n)))];
    for (const [k, [x0, y0, r, ton]] of rangs(B)) {
      const cx = floor(x0 + (vent ? vent(x0, y0) : 0) + 0.5), cy = floor(y0 + 0.5);
      const creux = teinte(ton * 0.5 - 0.06);
      for (let j = -floor(r * 0.6); j <= floor(r * 0.75); j++) {
        const e = floor(sqrt(max(0, 1 - (j / (r * 0.8)) ** 2)) * r * 0.85 + hache(j + k, k) * 1.6);
        for (let i = -e; i <= e; i++) this.pose(cx + i, cy + j + 1, creux);
      }
      for (let f = 1; f <= floor(r * 3.1); f++) {
        const a = hache(f * 13 + k, k * 7), d = sqrt(hache(k * 3 + f, f * 29)) * r * 1.12;
        const x = cos(a * 2 * pi) * d, y = sin(a * 2 * pi) * d * 0.82;
        const v = ton + 0.06 - (y / r) * 0.2 - (x / r) * 0.1 + (hache(f, k) - 0.5) * 0.16;
        const X = floor(cx + x + 0.5), Y = floor(cy + y + 0.5);
        const t = teinte(v), l = teinte(v + 0.15);
        // trois ports de feuille, tournés vers l'extérieur
        const g = x > r * 0.25 ? 1 : x < -r * 0.25 ? -1 : 0;
        this.pose(X, Y, l);
        if (!g) {
          this.pose(X - 1, Y + 1, t);
          this.pose(X, Y + 1, t);
          this.pose(X + 1, Y + 1, t);
          this.pose(X, Y + 2, t);
        } else {
          this.pose(X + g, Y, t);
          this.pose(X + g, Y + 1, t);
          this.pose(X + 2 * g, Y + 1, t);
          if (a > 0.5) this.pose(X, Y + 1, t);
        }
      }
    }
  }
  /** Buissons et petites cimes : la même frondaison, à leur taille */
  feuillage(boules: readonly Pt[], R: Rampe, recul = 0) {
    const r = max(2.2, min(5.6, (boules.reduce((t, b) => t + b[2], 0) / boules.length) * 0.36));
    this.frondaison(boules.map((b) => [b[0], b[1], b[2], b[2] * 0.9, recul]), R, { r, pas: r * 0.92, graine: boules.length });
  }

  /** Lueur translucide, en paliers tramés ; elle ne couvre pas ce qui est déjà là */
  halo(x: number, y: number, r: number, teinte: string, force: number, ey = 1) {
    const n = encre(teinte) & 0xffffff;
    for (let j = -r * ey; j <= r * ey; j++)
      for (let i = -r; i <= r; i++) {
        const d = sqrt((i / r) ** 2 + (j / (r * ey)) ** 2);
        if (d >= 1) continue;
        const X = floor(x + i + 0.5), Y = floor(y + j + 0.5);
        const k = floor((1 - d) ** 1.4 * force * 7 + trame(X, Y) * 0.9);
        if (k > 0 && !this.lit(X, Y)) this.pose(X, Y, ((floor(min(1, k / 7) * 255) << 24) | n) >>> 0);
      }
  }
  /** Tire vers une teinte ce qui est peint, de plus en plus vers le bas : la brume au pied des reliefs */
  brume(y0: number, y1: number, teinte: string, force: number) {
    const n = encre(teinte);
    y0 = floor(y0);
    for (let y = max(y0, this.haut); y < min(floor(y1), this.bas); y++)
      for (let x = this.gauche; x < this.droite; x++) {
        const i = (y + this.oy) * this.l + x + this.ox;
        if (!this.d[i]) continue;
        const p = ((y - y0) / (y1 - y0)) ** 1.3 * force + (bruit(x / 26, y / 4) - 0.5) * 0.25;
        const q = floor(max(0, min(1, p)) * 5 + trame(x, y) * 0.9) / 5;
        if (q > 0) this.d[i] = fond(this.d[i], n, min(1, q));
      }
  }
  /** Efface les bords en trame, pour qu'un plan se dissolve au lieu d'être coupé */
  dissout(bord: number, gaucheSeule = false) {
    for (let x = 0; x < this.l; x++) {
      const p = (gaucheSeule ? x : min(x, this.l - 1 - x)) / bord;
      if (p < 1) for (let y = 0; y < this.h; y++) if (trame(x, y) >= p) this.d[y * this.l + x] = 0;
    }
  }
  /** Sa part peinte, et où la poser ; `null` s'il est vide */
  decoupe(): Decoupe | null {
    const { l, h, d } = this;
    let [x0, y0, x1, y1] = [l, h, -1, -1];
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < l; x++, i++)
        if (d[i]) {
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          y1 = y;
        }
    if (x1 < 0) return null;
    const [L, H] = [x1 - x0 + 1, y1 - y0 + 1];
    const n = new Uint32Array(L * H);
    for (let y = 0; y < H; y++) n.set(d.subarray((y0 + y) * l + x0, (y0 + y) * l + x0 + L), y * L);
    return { d: n, l: L, h: H, x: x0 - this.ox, y: y0 - this.oy };
  }
}
export interface Decoupe {
  d: Uint32Array<ArrayBuffer>;
  l: number;
  h: number;
  x: number;
  y: number;
}
export interface Image {
  t: HTMLCanvasElement;
  x: number;
  y: number;
}
export function enImage(q: Decoupe | null): Image | null {
  if (!q) return null;
  const [t, c] = toile(q.l, q.h);
  c.putImageData(new ImageData(new Uint8ClampedArray(q.d.buffer), q.l, q.h), 0, 0);
  return { t, x: q.x, y: q.y };
}

const halos = new Map<string, HTMLCanvasElement>();
/** L'écran lui-même, pour ce qui se redessine à chaque image : points et lueurs seulement */
export class Ecran implements Support {
  c: CanvasRenderingContext2D;
  ox = 0;
  oy = 0;
  /** Largeur au bout de laquelle on rentre par l'autre bord */
  tour = 0;
  constructor(c: CanvasRenderingContext2D) {
    this.c = c;
  }
  private ici(x: number) {
    x = floor(x + 0.5) + this.ox;
    return this.tour ? mod(x + 12, this.tour) - 12 : x;
  }
  lit() {
    return undefined;
  }
  px(t: string, x: number, y: number, l = 1, h = 1) {
    this.c.fillStyle = t;
    this.c.fillRect(this.ici(x), floor(y + 0.5) + this.oy, floor(l + 0.5), floor(h + 0.5));
  }
  pose(x: number, y: number, n: number) {
    this.c.fillStyle = `rgba(${n & 255},${(n >> 8) & 255},${(n >> 16) & 255},${(n >>> 24) / 255})`;
    this.c.fillRect(this.ici(x), floor(y + 0.5) + this.oy, 1, 1);
  }
  halo(x: number, y: number, r: number, teinte: string, force: number, ey = 1) {
    r = Math.round(r);
    const f = Math.round(force * 8);
    if (f < 1 || r < 1) return;
    const cle = `${r}:${teinte}:${f}:${ey}`;
    let t = halos.get(cle);
    if (!t) {
      const k = new Calque(r * 2 + 1, r * 2 + 1, r, r);
      k.halo(0, 0, r, teinte, f / 8, ey);
      const [q, c] = toile(k.l, k.h);
      c.putImageData(new ImageData(new Uint8ClampedArray(k.d.buffer), k.l, k.h), 0, 0);
      if (halos.size > 300) halos.clear();
      halos.set(cle, (t = q));
    }
    this.c.drawImage(t, this.ici(x) - r, floor(y + 0.5) + this.oy - r);
  }
}

export function toile(l: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const t = document.createElement('canvas');
  t.width = max(1, Math.round(l));
  t.height = max(1, Math.round(h));
  return [t, t.getContext('2d')!];
}
