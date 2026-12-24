/**
 * Le renard qui mène le voyage, en pixel art d'esprit manga : grosse tête, grands
 * yeux à reflets, écharpe au vent. Il n'est pas saisi pixel à pixel mais
 * *construit* : chaque pose empile des formes (polygones, ellipses) rastérisées
 * sans lissage sur une petite grille, puis cernées d'un trait. Galop, repos
 * et chute sortent ainsi du même dessin. Ce fichier ne
 * connaît que des poses ; leur enchaînement est réglé dans voyage.ts.
 */
export const LARGEUR = 92;
export const HAUTEUR = 76;
/** Le dessin est coté sans cette marge, qui loge les oreilles quand il saute */
const MARGE = 10;
const SOL = 61;
/** Ligne du sol et axe du corps dans la case */
export const SEMELLE = SOL + MARGE;
export const AXE = 44;

type Pt = [number, number];

export type Pose =
  /** `f` de 0 à 7 : huit temps du galop */
  | { type: 'court'; f: number }
  /** Couché, pattes devant. `tete` : 0 posée sur les pattes, 1 bien haute ;
   *  `queue` de 0 à 11 */
  | { type: 'couche'; tete: number; regard: Regard; queue: number; souffle: number; oreille: boolean }
  /** Étalé de tout son long, menton au sol ; `f` : 0 ou 1, un hoquet */
  | { type: 'aplati'; f: number };

export type Regard = 'ouvert' | 'ferme' | 'rit' | 'baille' | 'surpris' | 'pleure';

const TRAIT = '#2a1420';
const [ORANGE, SOMBRE, CLAIR] = ['#ee8434', '#b9501f', '#ffb765'];
const [CREME, CREME_O] = ['#fff3dc', '#e6c9a4'];
const [PATTE, PATTE_O] = ['#5a2e2c', '#3c1c22'];
const [ECHARPE, ECHARPE_O] = ['#3aa6a0', '#1f6a70'];

class Grille {
  readonly t: (string | null)[] = Array(LARGEUR * HAUTEUR).fill(null);
  /** Décalage vertical courant (le corps monte et descend en marchant) */
  dy = 0;

  p(x: number, y: number, teinte: string) {
    x = Math.round(x);
    y = Math.round(y + this.dy) + MARGE;
    if (x >= 1 && x < LARGEUR - 1 && y >= 1 && y < HAUTEUR - 1) this.t[y * LARGEUR + x] = teinte;
  }
  r(x: number, y: number, l: number, h: number, teinte: string) {
    for (let j = 0; j < h; j++) for (let i = 0; i < l; i++) this.p(x + i, y + j, teinte);
  }
  /** Ellipse */
  e(cx: number, cy: number, rx: number, ry: number, teinte: string) {
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) this.p(x, y, teinte);
  }
  /** Polygone plein */
  g(pts: Pt[], teinte: string) {
    const ys = pts.map((q) => q[1]);
    const xs = pts.map((q) => q[0]);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++)
      for (let x = Math.floor(Math.min(...xs)); x <= Math.max(...xs); x++) {
        let dedans = false;
        for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
          const [xi, yi] = pts[i];
          const [xj, yj] = pts[j];
          if (yi > y + 0.01 !== yj > y + 0.01 && x < ((xj - xi) * (y + 0.01 - yi)) / (yj - yi) + xi) dedans = !dedans;
        }
        if (dedans) this.p(x, y, teinte);
      }
  }
  /** Trait d'épaisseur `ep` */
  l(x0: number, y0: number, x1: number, y1: number, ep: number, teinte: string) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1;
    for (let i = 0; i <= n; i++) {
      const x = x0 + ((x1 - x0) * i) / n;
      const y = y0 + ((y1 - y0) * i) / n;
      this.r(x - (ep - 1) / 2, y - (ep - 1) / 2, ep, ep, teinte);
    }
  }
  /** Cerne tout ce qui est dessiné jusqu'ici ; appelé entre deux plans, il détache
   *  la tête du corps. */
  cerne() {
    const plein = this.t.map((v) => v !== null);
    for (let y = 0; y < HAUTEUR; y++)
      for (let x = 0; x < LARGEUR; x++) {
        const i = y * LARGEUR + x;
        if (plein[i]) continue;
        if ((x > 0 && plein[i - 1]) || (x < LARGEUR - 1 && plein[i + 1]) || (y > 0 && plein[i - LARGEUR]) || (y < HAUTEUR - 1 && plein[i + LARGEUR]))
          this.t[i] = TRAIT;
      }
  }
  /** Pose un autre plan, déjà cerné, par-dessus */
  pose(autre: Grille) {
    autre.t.forEach((v, i) => {
      if (v) this.t[i] = v;
    });
  }
}


/** Panache : une suite de disques le long d'une courbe, crème au bout. */
function queue(g: Grille, pts: Pt[], gros: number) {
  const n = 26;
  const en = (u: number): Pt => {
    // Bézier quadratique
    const [a, b, c] = pts;
    return [(1 - u) ** 2 * a[0] + 2 * u * (1 - u) * b[0] + u * u * c[0], (1 - u) ** 2 * a[1] + 2 * u * (1 - u) * b[1] + u * u * c[1]];
  };
  const rayon = (u: number) => 1.8 + Math.sin(Math.min(1, u * 1.12) * Math.PI * 0.86) * gros;
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, y] = en(u), r = rayon(u);
    g.e(x, y, r, r, u > 0.7 ? CREME_O : SOMBRE);
  }
  for (let i = 0; i <= n; i++) {
    const u = i / n, [x, y] = en(u), r = rayon(u);
    g.e(x, y - r * 0.2, r * 0.8, r * 0.76, u > 0.7 ? CREME : ORANGE);
  }
  for (let i = 5; i <= n * 0.62; i++) {
    const [x, y] = en(i / n);
    if (i % 5 < 3) g.p(x, y - rayon(i / n) * 0.62, CLAIR);
  }
}

/** Tête de trois quarts ; `vent` couche les oreilles vers l'arrière */
function tete(cx: number, cy: number, regard: Regard, vent: number, tic = false): Grille {
  const g = new Grille();
  // oreille du fond
  const bas = regard === 'pleure' ? 9 : 0;
  g.g([[cx + 1, cy - 6], [cx + 5 - vent * 0.8, cy - 19 + bas], [cx + 11, cy - 4]], SOMBRE);
  g.g([[cx + 4, cy - 7], [cx + 6 - vent * 0.7, cy - 14 + bas], [cx + 9, cy - 5]], PATTE);
  g.cerne();
  const t = new Grille();
  // crâne, joues touffues, museau
  t.e(cx, cy, 12, 10, ORANGE);
  t.g([[cx - 11, cy + 1], [cx - 15, cy + 6], [cx - 10, cy + 6], [cx - 11, cy + 11], [cx - 4, cy + 9], [cx + 6, cy + 10], [cx + 10, cy + 5]], ORANGE);
  t.g([[cx - 11, cy + 3], [cx - 15, cy + 6], [cx - 10, cy + 6], [cx - 11, cy + 11], [cx - 4, cy + 9], [cx + 5, cy + 10.5], [cx + 16, cy + 8], [cx + 19, cy + 4.5], [cx + 14, cy + 2], [cx + 7, cy + 4], [cx - 4, cy + 3]], CREME);
  t.g([[cx - 11, cy + 8], [cx - 4, cy + 7], [cx + 5, cy + 9], [cx + 15, cy + 7.5], [cx + 5, cy + 11], [cx - 4, cy + 9.6], [cx - 11, cy + 11]], CREME_O);
  t.g([[cx + 6, cy - 2], [cx + 12, cy - 1], [cx + 18, cy + 4], [cx + 12, cy + 3.4], [cx + 7, cy + 4.4]], ORANGE);
  t.r(cx + 16, cy + 2, 4, 3, TRAIT);
  t.p(cx + 17, cy + 2, '#8a5a66');
  // reflet du crâne
  t.l(cx - 5, cy - 7, cx + 1, cy - 8, 2, CLAIR);
  // yeux
  const oeil = (x: number, l: number) => {
    const y = cy - 4;
    if (regard === 'ferme' || regard === 'baille') {
      t.r(x, y + 5, l + 1, 1, TRAIT);
      t.p(x - 1, y + 4, TRAIT);
    } else if (regard === 'rit') {
      t.p(x - 1, y + 5, TRAIT);
      t.p(x, y + 4, TRAIT);
      t.r(x + 1, y + 3, l - 1, 1, TRAIT);
      t.p(x + l, y + 4, TRAIT);
      t.p(x + l + 1, y + 5, TRAIT);
    } else if (regard === 'pleure') {
      // paupières serrées et larme qui file sur la joue
      t.p(x - 1, y + 3, TRAIT);
      t.r(x, y + 4, l, 1, TRAIT);
      t.p(x + l, y + 3, TRAIT);
      t.r(x + 1, y + 5, 2, 5, '#9fe4f4');
      t.p(x + 1, y + 5, '#ffffff');
    } else if (regard === 'surpris') {
      // deux billes blanches, pupille en tête d'épingle
      t.e(x + l / 2 - 0.5, y + 3, l / 2 + 1.5, 4.5, TRAIT);
      t.e(x + l / 2 - 0.5, y + 3, l / 2 + 0.5, 3.5, '#ffffff');
      t.r(x + l / 2 - 0.5, y + 3, 1, 2, TRAIT);
    } else {
      t.r(x, y, l + 1, 1, TRAIT);
      t.p(x - 1, y + 1, TRAIT);
      t.r(x, y + 1, l, 6, '#7a3f12');
      t.r(x, y + 4, l, 3, '#e8a83a');
      t.r(x + (l > 3 ? 1 : 0), y + 2, Math.max(2, l - 2), 3, TRAIT);
      t.r(x, y + 1, 2, 2, '#ffffff');
      t.p(x + l - 1, y + 5, '#fff0b0');
    }
  };
  oeil(cx - 3, 4);
  oeil(cx + 8, 3);
  t.r(cx - 7, cy + 4, 3, 1, '#ff9d80');
  t.r(cx + 9, cy + 5, 2, 1, '#ff9d80');
  if (regard === 'rit') {
    t.g([[cx + 8, cy + 7], [cx + 15, cy + 6], [cx + 12, cy + 10.5]], '#c8453f');
    t.r(cx + 8, cy + 7, 7, 1, TRAIT);
  } else if (regard === 'baille') {
    t.g([[cx + 5, cy + 7], [cx + 16, cy + 5], [cx + 15, cy + 13], [cx + 9, cy + 15]], TRAIT);
    t.g([[cx + 6, cy + 8], [cx + 15, cy + 6.4], [cx + 14, cy + 12], [cx + 9.6, cy + 14]], '#a8323a');
    t.e(cx + 11, cy + 12, 2.6, 1.6, '#ff9d80');
    t.p(cx + 14, cy + 7, '#ffffff');
    t.p(cx + 7, cy + 8, '#ffffff');
  } else if (regard === 'surpris') {
    t.r(cx + 10, cy + 7, 4, 4, TRAIT);
    t.r(cx + 11, cy + 8, 2, 2, '#c8453f');
  } else t.l(cx + 10, cy + 8, cx + 15, cy + 6.5, 1, TRAIT);
  t.cerne();
  g.pose(t);
  // oreille de devant
  const o = new Grille();
  const px = cx - 9 - vent + (tic ? -3 : 0), py = cy - 20 + bas + (tic ? 3 : 0) + vent * 0.35;
  o.g([[cx - 11, cy - 3], [px, py], [cx + 1, cy - 8]], ORANGE);
  o.g([[cx - 8, cy - 5], [px + 1.4, py + 5], [cx - 2, cy - 7]], '#ffc9b0');
  o.g([[px - 1.6, py + 5], [px, py], [px + 3, py + 5]], PATTE);
  o.cerne();
  // la base de l'oreille se fond dans le crâne
  o.g([[cx - 9, cy - 2], [cx - 9, cy - 5], [cx - 1, cy - 8], [cx + 1, cy - 5]], ORANGE);
  g.pose(o);
  return g;
}

function echarpe(g: Grille, cx: number, cy: number, vent: number) {
  const s = new Grille();
  s.dy = g.dy;
  s.g([[cx - 7, cy], [cx + 7, cy - 1], [cx + 8, cy + 4], [cx - 6, cy + 5]], ECHARPE);
  s.g([[cx - 7, cy + 3], [cx + 8, cy + 2], [cx + 8, cy + 4], [cx - 6, cy + 5]], ECHARPE_O);
  s.cerne();
  const p = new Grille();
  p.dy = g.dy;
  if (vent > 0) {
    // deux pans qui claquent derrière lui
    const o = Math.sin(vent) * 3;
    p.g([[cx - 5, cy], [cx - 14, cy - 4 + o], [cx - 24, cy - 3 - o], [cx - 23, cy + 2 - o], [cx - 14, cy + 1 + o], [cx - 5, cy + 4]], ECHARPE);
    p.g([[cx - 5, cy + 3], [cx - 13, cy + 3 - o], [cx - 20, cy + 6 + o], [cx - 18, cy + 9 + o], [cx - 12, cy + 6 - o], [cx - 4, cy + 5]], ECHARPE_O);
  } else {
    p.g([[cx - 5, cy + 3], [cx, cy + 3], [cx - 1, cy + 14], [cx - 6, cy + 13]], ECHARPE);
    p.g([[cx - 6, cy + 11], [cx - 1, cy + 12], [cx - 1, cy + 14], [cx - 6, cy + 13]], '#f4c84a');
  }
  p.cerne();
  g.pose(p);
  g.pose(s);
}

/** Une patte en deux segments, de l'épaule ou de la hanche jusqu'au sol */
function patte(g: Grille, x0: number, y0: number, genou: Pt, pied: Pt, sombre: boolean, cuisse: number) {
  const [o, p] = sombre ? [SOMBRE, PATTE_O] : [ORANGE, PATTE];
  g.l(x0, y0, genou[0], genou[1], cuisse, o);
  g.l(genou[0], genou[1], pied[0], pied[1], 4, p);
  g.r(pied[0] - 1, pied[1] - 1, 5, 3, p);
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
  c.e(hx + 1, hy, 9, 8, ORANGE);
  c.e(ex - 2, ey, 9.5, 9, ORANGE);
  c.g([[hx, hy - 8], [ex - 2, ey - 9], [ex, ey + 8], [hx + 2, hy + 6.4]], ORANGE);
  c.g([[hx + 6, hy + 4], [ex - 6, ey + 5], [ex + 4, ey + 3], [ex + 1, ey + 9], [ex - 8, ey + 8.6], [hx + 7, hy + 6.6]], CREME);
  c.g([[ex + 1, ey - 5], [ex + 8, ey - 2], [ex + 6, ey + 5], [ex, ey + 6]], CREME);
  c.l(hx + 1, hy - 6, ex - 5, ey - 7, 1, CLAIR);
  c.e(hx - 1, hy + 2, 5, 4, ORANGE);
  c.cerne();
  g.pose(c);
  const e = new Grille();
  e.dy = g.dy;
  echarpe(e, ex + 3, ey - 9, w + 7);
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
  fond.l(46, 55, 58, 57, 5, SOMBRE);
  fond.l(56, 57, 64, 57, 4, PATTE_O);
  fond.cerne();
  g.pose(fond);
  const c = new Grille();
  // croupe, dos, poitrail qui monte vers la nuque
  c.e(24, 53 - b * 0.5, 11, 8 + b * 0.5, ORANGE);
  c.g([[20, 46 - b], [34, 45 - b], [44, 42 - p.tete * 6], [54, 42 - p.tete * 6], [57, 52], [54, 61], [20, 61]], ORANGE);
  c.g([[50, 43 - p.tete * 5], [56, 45 - p.tete * 5], [58, 53], [54, 60], [46, 59], [48, 50]], CREME);
  c.g([[47, 55], [57, 54], [54, 60], [46, 60]], CREME_O);
  c.l(20, 47 - b, 38, 45 - b, 1, CLAIR);
  c.e(25, 54, 8, 6.4, CLAIR);
  c.e(25.6, 54.6, 7.4, 5.8, ORANGE);
  c.r(24, 58, 13, 3, PATTE);
  c.cerne();
  g.pose(c);
  // pattes avant allongées devant lui
  const av = new Grille();
  av.l(42, 57, 54, 58, 5, ORANGE);
  av.l(53, 58.5, 63, 58.5, 4, PATTE);
  av.cerne();
  g.pose(av);
  const e = new Grille();
  echarpe(e, 50, 42 - p.tete * 6, 0);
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
  c.l(20, 58, 9, 59.5, 4, PATTE_O);
  c.l(44, 58, 58, 59.5, 4, PATTE);
  c.e(33, 56 - f * 0.6, 18, 5.6 + f * 0.6, ORANGE);
  c.e(22, 55, 8, 6, ORANGE);
  c.l(18, 50, 38, 50 - f, 1, CLAIR);
  c.r(20, 58, 12, 3, PATTE);
  c.cerne();
  g.pose(c);
  const e = new Grille();
  echarpe(e, 46, 51, 0);
  g.pose(e);
  g.pose(tete(57, 50 + f, 'pleure', 3));
  sousSol(g);
  return g;
}

/** Rien ne passe sous le sol. */
function sousSol(g: Grille) {
  for (let y = SEMELLE + 1; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) g.t[y * LARGEUR + x] = null;
}

function dessine(p: Pose): Grille {
  switch (p.type) {
    case 'court':
      return galop(p.f);
    case 'couche':
      return couche(p);
    case 'aplati':
      return aplati(p.f);
  }
}

const cache = new Map<string, HTMLCanvasElement>();
/** Planche d'une pose, dessinée à la première demande. */
export function planche(pose: Pose): HTMLCanvasElement {
  const cle = Object.values(pose).join('|');
  let t = cache.get(cle);
  if (!t) {
    t = document.createElement('canvas');
    t.width = LARGEUR;
    t.height = HAUTEUR;
    const c = t.getContext('2d')!;
    dessine(pose).t.forEach((teinte, j) => {
      if (!teinte) return;
      c.fillStyle = teinte;
      c.fillRect(j % LARGEUR, Math.floor(j / LARGEUR), 1, 1);
    });
    cache.set(cle, t);
  }
  return t;
}
