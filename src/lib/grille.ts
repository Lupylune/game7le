/**
 * La petite grille où se dessinent les compagnons du voyage (renard et
 * animaux du vestiaire) : des formes rastérisées sans lissage, puis cernées d'un
 * trait. Les têtes partagent ici leurs yeux et leur bouche, posés au même
 * endroit quel que soit le compagnon : une coiffe ou des lunettes
 * tombent donc juste sur tous.
 */
export const LARGEUR = 92;
export const HAUTEUR = 84;
/** Le dessin est coté sans cette marge, qui loge oreilles et coiffes quand il saute */
const MARGE = 18;
export const SOL = 61;
/** Ligne du sol et axe du corps dans la case */
export const SEMELLE = SOL + MARGE;
export const AXE = 44;

export type Pt = [number, number];

export type Pose =
  /** `f` de 0 à 7 : huit temps de la course */
  | { type: 'court'; f: number }
  /** Au repos. `tete` : 0 baissée, 1 bien haute ; `queue` de 0 à 11 */
  | { type: 'couche'; tete: number; regard: Regard; queue: number; souffle: number; oreille: boolean }
  /** Étalé de tout son long, menton au sol ; `f` : 0 ou 1, un hoquet */
  | { type: 'aplati'; f: number };

export type Regard = 'ouvert' | 'ferme' | 'rit' | 'baille' | 'surpris' | 'pleure';

export const TRAIT = '#2a1420';

export class Grille {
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

/** Rien ne passe sous le sol. */
export function sousSol(g: Grille) {
  for (let y = SEMELLE + 1; y < HAUTEUR; y++) for (let x = 0; x < LARGEUR; x++) g.t[y * LARGEUR + x] = null;
}

/** La forme de l'œil fait le caractère : une par compagnon. */
export type Oeil = 'vif' | 'fendu' | 'bille' | 'percant' | 'ruse' | 'reptile' | 'reveur' | 'glacial' | 'bouton' | 'masque' | 'felin';
export interface Yeux {
  forme: Oeil;
  /** Iris : ombre, lumière */
  iris: [string, string];
  /** Fard, sourcil ou paupière, selon la forme */
  fard?: string;
}

/** Œil grand ouvert ; `ext` : -1 si le coin externe est à gauche, 1 s'il est à droite */
function ouvert(t: Grille, x: number, y: number, l: number, ext: -1 | 1, { forme, iris, fard = TRAIT }: Yeux) {
  const coin = ext < 0 ? x : x + l - 1;
  switch (forme) {
    case 'vif':
      t.r(x, y, l + 1, 1, TRAIT);
      t.p(x - 1, y + 1, TRAIT);
      t.r(x, y + 1, l, 6, iris[0]);
      t.r(x, y + 4, l, 3, iris[1]);
      t.r(x + (l > 3 ? 1 : 0), y + 2, Math.max(2, l - 2), 3, TRAIT);
      t.r(x, y + 1, 2, 2, '#ffffff');
      t.p(x + l - 1, y + 5, '#fff0b0');
      return;
    case 'fendu':
      // amande étirée, pupille en fente
      t.r(x, y + 1, l, 1, TRAIT);
      t.p(coin + ext, y + 1, TRAIT);
      t.p(coin + ext * 2, y, TRAIT);
      t.r(x, y + 2, l, 3, iris[1]);
      t.r(x + (ext < 0 ? 1 : 0), y + 5, l - 1, 1, iris[0]);
      t.p(coin + ext, y + 2, TRAIT);
      t.r(x + Math.floor(l / 2), y + 2, 1, 4, '#10141a');
      t.p(x + Math.floor(l / 2) - 1, y + 2, '#ffffff');
      return;
    case 'bille':
      // rond et tout noir, deux éclats
      t.e(x + l / 2 - 0.5, y + 4, l / 2 + 0.3, 2.8, iris[0]);
      t.r(x + 1, y + 6, Math.max(1, l - 2), 1, iris[1]);
      t.r(x, y + 2, 2, 2, '#ffffff');
      t.p(x + l - 1, y + 5, '#ffffff');
      return;
    case 'percant':
      // sourcil froncé, regard étroit, petite pupille
      t.l(coin + ext, y, ext < 0 ? x + l : x - 1, y + 2, 2, fard);
      t.r(x, y + 3, l, 2, '#f4fbff');
      t.r(ext < 0 ? x + l - 2 : x, y + 3, 2, 2, iris[1]);
      t.p(ext < 0 ? x + l - 1 : x, y + 4, '#10141a');
      t.r(x, y + 5, l - 1, 1, iris[0]);
      return;
    case 'ruse':
      // mi-clos, souligné de fard jusqu'à la tempe
      t.r(x, y + 2, l, 1, TRAIT);
      t.p(coin + ext, y + 1, TRAIT);
      t.l(coin + ext, y + 2, coin + ext * 3, y, 1, fard);
      t.r(x, y + 3, l, 2, iris[1]);
      t.r(x + 1, y + 3, 1, 2, iris[0]);
      t.p(coin, y + 5, fard);
      t.p(coin + ext, y + 4, fard);
      return;
    case 'reptile':
      // arcade osseuse, iris rond, fente
      t.e(x + l / 2 - 0.5, y + 3.5, l / 2 + 0.9, 3.4, '#10141a');
      t.e(x + l / 2 - 0.5, y + 3.5, l / 2 + 0.1, 2.6, iris[1]);
      t.r(x, y + 5, l, 1, iris[0]);
      t.r(x + Math.floor(l / 2), y + 1, 1, 5, '#10141a');
      t.l(coin + ext * 2, y - 1, ext < 0 ? x + l : x - 1, y + 1, 2, fard);
      return;
    case 'reveur':
      // grand, paupière lourde, cils et dégradé
      t.r(x, y, l, 2, TRAIT);
      t.p(coin + ext, y + 1, TRAIT);
      t.p(coin + ext * 2, y, TRAIT);
      t.p(coin + ext, y + 2, TRAIT);
      t.r(x, y + 2, l, 2, iris[0]);
      t.r(x, y + 4, l, 2, iris[1]);
      t.r(x + 1, y + 6, Math.max(1, l - 2), 1, fard);
      t.r(x + 1, y + 3, Math.max(1, l - 2), 2, '#141024');
      t.p(x, y + 2, '#ffffff');
      t.p(x + l - 1, y + 5, '#ffffff');
      return;
    case 'bouton':
      // deux petits points placides sous un gros sourcil
      t.r(x + (ext < 0 ? 1 : 0), y + 3, 2, 3, iris[0]);
      t.p(x + (ext < 0 ? 1 : 0), y + 3, '#ffffff');
      t.r(x, y - 1, l, 2, fard);
      return;
    case 'masque':
      // un loup de voleur, et l'œil qui brille dedans
      t.r(x - 1, y + 1, l + 1, 5, TRAIT);
      t.r(x, y + 2, l - 1, 3, iris[1]);
      t.r(x + (ext < 0 ? 1 : 0), y + 2, 2, 3, '#10141a');
      t.p(x, y + 2, '#ffffff');
      return;
    case 'felin':
      // triangle d'or cerné de noir, larmier vers le nez
      t.l(coin + ext * 2, y, ext < 0 ? x + l : x - 1, y + 2, 2, TRAIT);
      t.r(x, y + 3, l, 2, iris[1]);
      t.r(x + 1, y + 5, l - 1, 1, iris[0]);
      t.r(x + Math.floor(l / 2), y + 3, 1, 2, '#10141a');
      t.l(ext < 0 ? x + l : x - 1, y + 4, ext < 0 ? x + l : x - 1, y + 6, 1, TRAIT);
      return;
    case 'glacial':
      // fente cernée d'ombre, sans blanc ni reflet : il luit
      t.l(coin + ext, y + 1, ext < 0 ? x + l : x - 1, y + 2, 1, TRAIT);
      t.r(x, y + 3, l, 2, iris[1]);
      t.r(ext < 0 ? x + l - 2 : x + 1, y + 3, 1, 2, '#fff0e0');
      t.r(x, y + 5, l, 1, fard);
      t.p(coin + ext, y + 4, fard);
  }
}

/** Les deux yeux d'une tête centrée en (cx, cy), au même endroit pour tous. */
export function yeux(t: Grille, cx: number, cy: number, regard: Regard, o: Yeux) {
  oeil(t, cx - 3, cy - 4, 4, -1, regard, o);
  oeil(t, cx + 8, cy - 4, 3, 1, regard, o);
}

export function oeil(t: Grille, x: number, y: number, l: number, ext: -1 | 1, regard: Regard, o: Yeux) {
  const doux = o.forme === 'fendu' || o.forme === 'ruse' || o.forme === 'reveur';
  if (regard === 'ferme' || regard === 'baille') {
    if (doux) {
      // paupière en croissant, cil au coin
      t.p(x - 1, y + 3, TRAIT);
      t.p(x, y + 4, TRAIT);
      t.r(x + 1, y + 5, l - 1, 1, TRAIT);
      t.p(x + l, y + 4, TRAIT);
      t.p(ext < 0 ? x - 2 : x + l + 1, y + 3, o.fard ?? TRAIT);
    } else if (o.forme === 'bille') t.r(x, y + 5, l, 1, TRAIT);
    else {
      t.r(x, y + 5, l + 1, 1, TRAIT);
      t.p(x - 1, y + 4, TRAIT);
      if (o.forme !== 'vif') t.r(x, y + 4, l, 1, o.fard ?? TRAIT);
    }
  } else if (regard === 'rit') {
    t.p(x - 1, y + 5, TRAIT);
    t.p(x, y + 4, TRAIT);
    t.r(x + 1, y + 3, l - 1, 1, TRAIT);
    t.p(x + l, y + 4, TRAIT);
    t.p(x + l + 1, y + 5, TRAIT);
    if (o.fard && doux) t.p(ext < 0 ? x - 2 : x + l + 2, y + 4, o.fard);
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
    t.r(x + l / 2 - 0.5, y + 3, 1, 2, o.forme === 'vif' ? TRAIT : o.iris[0]);
  } else ouvert(t, x, y, l, ext, o);
}

/** La bouche ; `dx` la recule sur les museaux courts et les visages. */
export function bouche(t: Grille, cx: number, cy: number, regard: Regard, dx = 0) {
  cx += dx;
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
}
