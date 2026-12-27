/**
 * Peindre un objet en volume, au pixel : une forme, une lumière venue d'en haut à
 * gauche, une rampe de teintes, et la même trame (Bayer 4×4) que les décors entre
 * deux tons. Chaque rampe glisse de couleur en s'éclaircissant — ombres froides,
 * lumières chaudes — comme les palettes de `paysage.ts`.
 */
export type Rampe = readonly string[];

export const ENCRE = '#1b1016';
export const RAMPES = {
  bois: ['#2b1620', '#4a2420', '#6e3a26', '#965730', '#bd7d43', '#dea763', '#f6d595'],
  or: ['#4a2322', '#8a4a1e', '#c47a1f', '#eaa92c', '#fbd35a', '#fff3b4'],
  rouge: ['#3a1024', '#6e1a2e', '#a82c35', '#d94a42', '#f17c5c', '#ffc29a'],
  vert: ['#12302f', '#1d4d3c', '#2f7346', '#519a4c', '#86c05a', '#c8e68a'],
  bleu: ['#16204a', '#233a78', '#2f5fa8', '#4a8fd0', '#7fc0e8', '#d0f0fa'],
  pierre: ['#20212f', '#383b4d', '#565a6c', '#7b7f8e', '#a3a7b0', '#d0d2d2'],
  fer: ['#1b1d2c', '#33394e', '#525c74', '#7c8a9e', '#b0bec8', '#eef6f6'],
  cuivre: ['#3a1822', '#6b2c26', '#a04a2c', '#cf7540', '#efa766', '#ffe0a8'],
  cire: ['#7a5a52', '#b08a70', '#d8b890', '#f0dcb4', '#fdf4d8'],
  parchemin: ['#8a6238', '#b58a52', '#d4ae74', '#e9cd9a', '#f7e6c0'],
  rose: ['#4a1640', '#85245a', '#c23f78', '#ea6c94', '#ffa3b0', '#ffe0dc'],
  violet: ['#1e1440', '#3a2468', '#5e3c98', '#8a62c4', '#b896e4', '#ead6fa'],
  terre: ['#24141c', '#412320', '#633828', '#875236', '#a9734a', '#cda070'],
  fourrure: ['#1e1620', '#372a34', '#54424a', '#756066', '#9a8688', '#c8b8b2'],
  nuit: ['#10122a', '#191d3c', '#242b52', '#323d6c', '#475788'],
  ardoise: ['#141a24', '#1d2733', '#283644', '#364858', '#4a6072'],
} satisfies Record<string, Rampe>;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const trame = (x: number, y: number) => BAYER[(y & 3) * 4 + (x & 3)];

const hache = (x: number, y: number) => {
  const n = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  return (((n ^ (n >>> 13)) * 1103515245) >>> 0) / 4294967296;
};
/** Bruit doux, de 0 à 1 */
export function bruit(x: number, y: number): number {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [x - i, y - j].map((f) => f * f * (3 - 2 * f));
  const a = hache(i, j) * (1 - u) + hache(i + 1, j) * u;
  const b = hache(i, j + 1) * (1 - u) + hache(i + 1, j + 1) * u;
  return a * (1 - v) + b * v;
}

/** Une clarté (0 à 1) par point, ou `null` hors de la forme */
type Clarte = (x: number, y: number) => number | null;
type Pt = readonly [number, number];
const LUM = [-0.5, -0.66, 0.56];
/** Clarté d'une surface tournée vers (nx, ny) */
const eclat = (nx: number, ny: number) => {
  const nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
  const d = nx * LUM[0] + ny * LUM[1] + nz * LUM[2];
  // la lumière du sol remonte un peu dans l'ombre
  return 0.12 + 0.8 * Math.max(0, d) + (d < 0.05 ? 0.12 * Math.max(0, ny) : 0) + (d > 0.955 ? 0.25 : 0);
};
export const veines = (x: number, y: number) => (bruit(x * 0.05, y * 0.55) - 0.5) * 0.34 + (bruit(x * 0.02 + 9, y * 1.3) > 0.78 ? -0.16 : 0);

export class Pate {
  readonly t: (string | null)[];
  readonly l: number;
  readonly h: number;
  constructor(l: number, h: number) {
    [this.l, this.h] = [l, h];
    this.t = Array(l * h).fill(null);
  }
  p(x: number, y: number, teinte: string | null) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.l && y < this.h) this.t[y * this.l + x] = teinte;
  }
  r(x: number, y: number, l: number, h: number, teinte: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) this.p(x + i, y + j, teinte);
  }
  peint(f: Clarte, R: Rampe, [x0, y0, x1, y1]: readonly number[] = [0, 0, this.l, this.h], grain = 0.7) {
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(this.h, y1); y++)
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(this.l, x1); x++) {
        const v = f(x + 0.5, y + 0.5);
        if (v == null) continue;
        const k = v * (R.length - 1) + 0.5 + (trame(x, y) - 0.5) * grain;
        this.t[y * this.l + x] = R[Math.max(0, Math.min(R.length - 1, Math.floor(k)))];
      }
    return this;
  }
  boule(cx: number, cy: number, rx: number, ry: number, R: Rampe, plus?: (x: number, y: number) => number) {
    return this.peint((x, y) => {
      const [u, v] = [(x - cx) / rx, (y - cy) / ry];
      return u * u + v * v > 1 ? null : eclat(u, v) + (plus?.(x, y) ?? 0);
    }, R, [cx - rx, cy - ry, cx + rx + 1, cy + ry + 1]);
  }
  /** Cylindre debout (ou couché) */
  tube(x: number, y: number, l: number, h: number, R: Rampe, couche = false, plus?: (x: number, y: number) => number) {
    return this.peint((a, b) => {
      const u = couche ? ((b - y) / h) * 2 - 1 : ((a - x) / l) * 2 - 1;
      return eclat(couche ? 0 : u * 0.97, couche ? u * 0.97 : -0.15) + (plus?.(a, b) ?? 0);
    }, R, [x, y, x + l, y + h]);
  }
  /** Face plane à arêtes vives : claire en haut et à gauche, sombre en bas et à droite */
  bloc(x: number, y: number, l: number, h: number, R: Rampe, plus?: (x: number, y: number) => number, ton = 0.56, arete = 2) {
    return this.peint((a, b) => {
      const [i, j] = [a - x, b - y];
      const bord = Math.min(i, j) < arete ? 0.24 : Math.min(l - i, h - j) < arete ? -0.3 : 0;
      return ton + bord - (j / h) * 0.12 + (plus?.(a, b) ?? 0);
    }, R, [x, y, x + l, y + h]);
  }
  poly(pts: readonly Pt[], R: Rampe, ton: number | ((x: number, y: number) => number)) {
    const [xs, ys] = [pts.map((q) => q[0]), pts.map((q) => q[1])];
    return this.peint((x, y) => {
      let dedans = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [[a, b], [c, d]] = [pts[i], pts[j]];
        if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) dedans = !dedans;
      }
      return dedans ? (typeof ton === 'number' ? ton : ton(x, y)) : null;
    }, R, [Math.min(...xs), Math.min(...ys), Math.max(...xs) + 1, Math.max(...ys) + 1]);
  }
  /** Trait rond d'épaisseur `e`, éclairé comme un tuyau */
  trait(pts: readonly Pt[], e: number, R: Rampe) {
    const [xs, ys] = [pts.map((q) => q[0]), pts.map((q) => q[1])];
    this.peint((x, y) => {
      // le segment le plus proche : pas de bourrelet aux articulations
      let [u, v, m] = [0, 0, Infinity];
      for (let k = 1; k < pts.length; k++) {
        const [[a, b], [c, d]] = [pts[k - 1], pts[k]];
        const q = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
        const [i, j] = [(x - a - (c - a) * q) / (e / 2), (y - b - (d - b) * q) / (e / 2)];
        if (i * i + j * j < m) [u, v, m] = [i, j, i * i + j * j];
      }
      return m > 1 ? null : eclat(u * 0.95, v * 0.95);
    }, R, [Math.min(...xs) - e, Math.min(...ys) - e, Math.max(...xs) + e, Math.max(...ys) + e]);
    return this;
  }
  /** Cerne d'encre autour de ce qui est peint ; entre deux passes, il détache les plans. */
  cerne(teinte = ENCRE) {
    const plein = this.t.map((v) => v !== null);
    const { l, h } = this;
    for (let i = 0; i < l * h; i++) {
      if (plein[i]) continue;
      const x = i % l;
      if ((x > 0 && plein[i - 1]) || (x < l - 1 && plein[i + 1]) || (i >= l && plein[i - l]) || (i < l * (h - 1) && plein[i + l])) this.t[i] = teinte;
    }
    return this;
  }
  pose(a: Pate, dx = 0, dy = 0) {
    a.t.forEach((v, i) => v && this.p((i % a.l) + dx, Math.floor(i / a.l) + dy, v));
    return this;
  }
  toile(): HTMLCanvasElement {
    const t = document.createElement('canvas');
    [t.width, t.height] = [this.l, this.h];
    const c = t.getContext('2d')!;
    const img = c.createImageData(this.l, this.h);
    this.t.forEach((v, i) => {
      if (!v) return;
      const n = parseInt(v.slice(1, 7), 16);
      img.data.set([n >> 16, (n >> 8) & 255, n & 255, 255], i * 4);
    });
    c.putImageData(img, 0, 0);
    return t;
  }
}

const garde = new Map<string, HTMLCanvasElement>();
/** Un dessin fait à la première demande, puis gardé. */
export function dessin(cle: string, l: number, h: number, f: (p: Pate) => void): HTMLCanvasElement {
  let t = garde.get(cle);
  if (!t) {
    const p = new Pate(l, h);
    f(p);
    garde.set(cle, (t = p.toile()));
  }
  return t;
}
/** La silhouette d'un dessin, d'une seule teinte */
export function ombre(cle: string, de: HTMLCanvasElement, teinte: string): HTMLCanvasElement {
  let t = garde.get(cle);
  if (!t) {
    t = document.createElement('canvas');
    [t.width, t.height] = [de.width, de.height];
    const c = t.getContext('2d')!;
    c.drawImage(de, 0, 0);
    c.globalCompositeOperation = 'source-in';
    c.fillStyle = teinte;
    c.fillRect(0, 0, t.width, t.height);
    garde.set(cle, t);
  }
  return t;
}
