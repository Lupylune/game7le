/**
 * La petite grille où se dessinent les compagnons du voyage (le renard et les
 * animaux du vestiaire) et ce qu'ils portent : des silhouettes rastérisées sans
 * lissage. L'ombre du dessous, la lumière du dessus et le trait se déduisent de la
 * silhouette et de sa matière ; tout le monde a donc la même main.
 */
/** Place gardée à gauche, pour ce que la vitesse étire derrière lui. Le dessin est coté
 *  sans elle : ses abscisses peuvent donc être négatives. */
export const RECUL = 24;
export const LARGEUR = 92 + RECUL;
export const HAUTEUR = 84;
/** Le dessin est coté sans cette marge, qui loge oreilles et coiffes */
export const MARGE = 18;
export const SOL = 61;
/** Ligne du sol et axe du corps dans la case */
export const SEMELLE = SOL + MARGE;
export const AXE = 44;
/** Nombre de vues d'un tour complet, quand il court après sa queue */
export const TOUPIE = 12;
/** Nombre de temps du dérapage ; à `ARRET` il ne glisse plus, et l'élan le bascule */
export const DERAPE = 40;
export const ARRET = 22;
/** Un aller-retour de la queue, et un tour de secousse quand il s'ébroue */
export const BATTEMENT = 24;
export const EBROUE = 8;
/** Nombre de temps pour passer de l'arrêt, debout, à l'assise */
export const ASSISE = 24;
/** Durée d'un temps de fête, en ms */
export const TEMPS_FETE = 40;
/** Nombre de temps d'une foulée */
export const FOULEE = 12;

export type Pt = [number, number];

export type Pose =
  /** `f` de 0 à FOULEE - 1 : 0 en extension, la moitié ramassé ; `a` : l'allure, de 0
   *  à l'arrêt debout à 1 au grand galop */
  | { type: 'court'; f: number; a: number }
  /** Au repos. `tete` : 0 posée sur les pattes, 1 couché tête haute, 2 assis bien
   *  droit, et tout ce qu'il y a entre ; `queue` de 0 à BATTEMENT - 1 ; `souffle` de
   *  0 à 1 */
  | { type: 'pose'; tete: number; regard: Regard; queue: number; souffle: number; oreille: boolean }
  /** Trop vite : il pile des quatre pattes, glisse, bascule en avant et retombe debout ;
   *  `f` de 0 à DERAPE - 1 */
  | { type: 'derape'; f: number }
  /** Debout, il s'assied ; `f` de 0 à ASSISE - 1 */
  | { type: 'assoit'; f: number; regard: Regard }
  /** Ramassé sur ses pattes, prêt à tourner */
  | { type: 'ramasse' }
  /** Il court après sa queue ; `f` de 0 à TOUPIE - 1, 0 passant devant nous vers la droite */
  | { type: 'toupie'; f: number }
  /** Sa façon à lui de fêter la victoire, un temps toutes les `TEMPS_FETE` ms, et sa
   *  petite manie au repos, à la cadence du décor (`allures.ts`) */
  | { type: 'fete'; f: number }
  | { type: 'manie'; f: number }
  /** Il s'ébroue, de la tête à la queue ; `f` de 0 à EBROUE - 1 */
  | { type: 'ebroue'; f: number };

export type Regard = 'ouvert' | 'las' | 'ferme' | 'rit' | 'clin' | 'baille' | 'serre' | 'pleure' | 'hurle' | 'rugit';

/** Une matière : teinte, ombre, lumière, et le trait qui la cerne */
export type Matiere = { base: string; ombre: string; clair: string; trait: string };
export const matiere = (base: string, ombre: string, clair: string, trait: string): Matiere => ({ base, ombre, clair, trait });
export const NOIR = '#2a1420';
export const ORFEVRE = matiere('#f6cb52', '#c08a2e', '#fff0a8', '#5a3414');
export const OR = ORFEVRE.base;
export const ROSE = '#ff9d86';

const interieur = (x: number, y: number) => x >= 1 - RECUL && x < LARGEUR - 1 - RECUL && y >= 1 && y < HAUTEUR - 1;

/** Repère incliné : tout ce qui se dessine pendant `biais` tourne autour de (cx, cy).
 *  Les silhouettes tournent avant d'être rastérisées, les motifs au pixel se déplacent
 *  sans se déformer : le trait reste net, ce qu'une image tournée ne permet pas. */
let repere: { cx: number; cy: number; c: number; s: number } | null = null;
export function biais([cx, cy]: Pt, angle: number, dessine: () => void) {
  const avant = repere;
  repere = angle ? { cx, cy, c: Math.cos(angle), s: Math.sin(angle) } : avant;
  dessine();
  repere = avant;
}
export function incline([x, y]: Pt): Pt {
  if (!repere) return [x, y];
  const { cx, cy, c, s } = repere;
  return [cx + (x - cx) * c - (y - cy) * s, cy + (x - cx) * s + (y - cy) * c];
}

/** Courbe fermée passant par les points (Catmull-Rom) */
export function courbe(pts: Pt[]): Pt[] {
  const n = pts.length;
  const s: Pt[] = [];
  for (let i = 0; i < n; i++) {
    const [a, b, c, d] = [pts[(i + n - 1) % n], pts[i], pts[(i + 1) % n], pts[(i + 2) % n]];
    for (let k = 0; k < 6; k++) {
      const u = k / 6;
      const en = (j: 0 | 1) =>
        0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u ** 3);
      s.push([en(0), en(1)]);
    }
  }
  return s;
}

/** Une silhouette : les pixels qu'elle couvre, rien de plus. */
export class Forme {
  readonly m = new Uint8Array(LARGEUR * HAUTEUR);
  /** Boîte englobante : on ne parcourt jamais la case entière */
  private x0 = LARGEUR;
  private x1 = -RECUL;
  private y0 = HAUTEUR;
  private y1 = 0;

  a(x: number, y: number): boolean {
    return x >= -RECUL && x < LARGEUR - RECUL && y >= 0 && y < HAUTEUR && this.m[y * LARGEUR + x + RECUL] === 1;
  }
  private met(x: number, y: number) {
    if (!interieur(x, y)) return;
    this.m[y * LARGEUR + x + RECUL] = 1;
    if (x < this.x0) this.x0 = x;
    if (x > this.x1) this.x1 = x;
    if (y < this.y0) this.y0 = y;
    if (y > this.y1) this.y1 = y;
  }
  /** Passe sur chaque pixel couvert, ou sur chaque pixel qui en borde un */
  chaque(f: (x: number, y: number, i: number) => void) {
    for (let y = this.y0; y <= this.y1; y++) for (let x = this.x0; x <= this.x1; x++) if (this.m[y * LARGEUR + x + RECUL]) f(x, y, y * LARGEUR + x + RECUL);
  }
  bord(f: (i: number) => void) {
    const { m } = this;
    // une silhouette laisse toujours un pixel libre au bord de la case
    for (let y = this.y0 - 1; y <= this.y1 + 1; y++)
      for (let x = this.x0 - 1; x <= this.x1 + 1; x++) {
        const i = y * LARGEUR + x + RECUL;
        if (!m[i] && (m[i - 1] || m[i + 1] || m[i - LARGEUR] || m[i + LARGEUR])) f(i);
      }
  }
  ellipse(cx: number, cy: number, rx: number, ry: number): this {
    if (repere) [cx, cy] = incline([cx, cy]);
    cy += MARGE;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
      for (let x = Math.floor(cx - rx); x <= cx + rx; x++) if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 0.95) this.met(x, y);
    return this;
  }
  /** Polygone plein, angles vifs */
  poly(pts: Pt[]): this {
    if (repere) pts = pts.map(incline);
    const ys = pts.map((q) => q[1] + MARGE);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.max(...ys); y++) {
      const v = y + 0.01;
      const xs: number[] = [];
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++)
        if (ys[i] > v !== ys[j] > v) xs.push(((pts[j][0] - pts[i][0]) * (v - ys[i])) / (ys[j] - ys[i]) + pts[i][0]);
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k]); x <= xs[k + 1]; x++) this.met(x, y);
    }
    return this;
  }
  /** Le même, arrondi */
  galbe(pts: Pt[]): this {
    return this.poly(courbe(pts));
  }
  /** Fuseau d'un point à l'autre, de rayon `r0` puis `r1` */
  fuseau([x0, y0]: Pt, [x1, y1]: Pt, r0: number, r1: number): this {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 1.5) || 1;
    for (let i = 0; i <= n; i++) {
      const u = i / n, r = r0 + (r1 - r0) * u;
      this.ellipse(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u, r, r);
    }
    return this;
  }
  /** Ne garde que ce que l'autre couvre aussi */
  dans(autre: Forme): this {
    this.chaque((_x, _y, i) => (this.m[i] = autre.m[i]));
    return this;
  }
  joint(autre: Forme): this {
    autre.chaque((x, y) => this.met(x, y));
    return this;
  }
  /** Les pixels de celle-ci qui répondent au critère */
  part(garde: (x: number, y: number, i: number) => boolean): Forme {
    const f = new Forme();
    this.chaque((x, y, i) => {
      if (garde(x, y, i)) f.met(x, y);
    });
    return f;
  }
}

export class Grille {
  readonly t: (string | null)[] = Array(LARGEUR * HAUTEUR).fill(null);

  p(x: number, y: number, teinte: string) {
    if (repere) [x, y] = incline([x, y]);
    this.pixel(x, y, teinte);
  }
  private pixel(x: number, y: number, teinte: string) {
    x = Math.round(x);
    y = Math.round(y) + MARGE;
    if (interieur(x, y)) this.t[y * LARGEUR + x + RECUL] = teinte;
  }
  /** Peint une silhouette en volume : claire en haut, ombrée dessous sur `creux` pixels. */
  volume(f: Forme, { base, ombre, clair }: Matiere, creux = 2) {
    f.chaque((x, y, i) => {
      const dessous = !f.a(x, y + creux) || !f.a(x - 1, y + creux);
      const dessus = !f.a(x, y - 1) || !f.a(x - 1, y - 2);
      this.t[i] = dessous ? ombre : dessus ? clair : base;
    });
  }
  aplat(f: Forme, teinte: string) {
    f.chaque((_x, _y, i) => (this.t[i] = teinte));
  }
  /** Cerne une silhouette, y compris par-dessus les plans déjà posés : c'est ce qui
   *  détache la tête du corps. */
  cerne(f: Forme, trait: string) {
    f.bord((i) => (this.t[i] = trait));
  }
  objet(f: Forme, m: Matiere, creux = 2) {
    this.volume(f, m, creux);
    this.cerne(f, m.trait);
  }
  /** Calque un autre dessin par-dessus, au besoin retourné */
  pose(autre: Grille, miroir: boolean) {
    autre.t.forEach((v, i) => {
      if (v) this.t[miroir ? i - (i % LARGEUR) + LARGEUR - 1 - (i % LARGEUR) : i] = v;
    });
  }
  /** Calque un autre dessin, tourné de `angle` radians autour de (cx, cy) : un quart de
   *  tour au plus près, puis trois glissements de lignes et de colonnes. Aucun pixel ne
   *  se perd ni ne se dédouble : le trait reste d'un pixel. */
  tourne(autre: Grille, cx: number, cy: number, angle: number) {
    const quarts = Math.round(angle / (Math.PI / 2)), a = angle - quarts * (Math.PI / 2);
    const [t, s] = [-Math.tan(a / 2), Math.sin(a)];
    cx = Math.round(cx);
    cy = Math.round(cy) + MARGE;
    autre.t.forEach((v, i) => {
      if (!v) return;
      let [x, y] = [(i % LARGEUR) - RECUL - cx, Math.floor(i / LARGEUR) - cy];
      for (let k = ((quarts % 4) + 4) % 4; k > 0; k--) [x, y] = [-y, x];
      x += Math.round(t * y);
      y += Math.round(s * x);
      x += Math.round(t * y);
      if (interieur(x + cx, y + cy)) this.t[(y + cy) * LARGEUR + x + cx + RECUL] = v;
    });
  }
  /** Motif au pixel ; les lettres absentes de la légende restent transparentes */
  motif(x: number, y: number, lignes: string[], teintes: Record<string, string>) {
    if (repere) {
      const [l, h] = [Math.max(...lignes.map((q) => q.length)) / 2 - 0.5, lignes.length / 2 - 0.5], [a, b] = incline([x + l, y + h]);
      [x, y] = [Math.round(a - l), Math.round(b - h)];
    }
    lignes.forEach((l, j) => {
      for (let i = 0; i < l.length; i++) if (teintes[l[i]]) this.pixel(x + i, y + j, teintes[l[i]]);
    });
  }
}
