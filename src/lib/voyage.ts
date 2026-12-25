/**
 * Le voyage du renard : où il est, ce qu'il fait, et comment on passe d'un lieu
 * au suivant. Les pages déclarent un `Cadre` (`poseCadre`), le composant
 * Scene le met en image. Un seul canvas pour toute l'app : le trajet n'est
 * jamais coupé par un changement d'écran.
 */
import { dessineEffet } from './accessoires';
import { LOOK_DEFAUT, MUSEAU, planche, type Look } from './compagnon';
import { AXE, HAUTEUR, LARGEUR, SEMELLE, type Pose, type Regard } from './grille';
import { momentPresent, type Moment } from './heure';
import { airDuLieu, animeLieu, dessineAir, dessineCoffre, FEU_X, gabarit, peintPlans, SANCTUAIRE, type Gabarit, type Plans } from './paysage';
import type { Verdict } from './verdicts';

export interface Cadre {
  lieu: number;
  /** `dort` : assoupi près du feu de l'accueil ; `entre` : il accourt par la gauche
   *  de l'écran, puis attend */
  renard: 'dort' | 'entre' | 'la';
  /** Assombrissement du décor derrière l'interface, de 0 à 1 */
  voile: number;
  humeur?: Verdict | null;
  /** En route vers un autre lieu, après `delai` ms passées sur le verdict */
  trajet?: { vers: number; delai: number; duree: number };
}

/** Accueil et pages ordinaires : le lac, le renard dort */
const ACCUEIL: Cadre = { lieu: 0, renard: 'dort', voile: 0 };
const PAGE: Cadre = { lieu: 0, renard: 'dort', voile: 0.5 };

let page: Cadre = ACCUEIL;
let impose: Cadre | null = null;
let depuis = performance.now();
const abonnes = new Set<() => void>();

const courant = () => impose ?? page;
function change(f: () => void) {
  const avant = courant();
  f();
  if (courant() === avant) return;
  depuis = performance.now();
  abonnes.forEach((a) => a());
}
export const poseCadre = (c: Cadre | null) => change(() => (impose = c));
export const posePage = (accueil: boolean) => change(() => (page = accueil ? ACCUEIL : PAGE));
export function ecouteCadre(f: () => void): () => void {
  abonnes.add(f);
  return () => abonnes.delete(f);
}
export const cadre = courant;

/** Le compagnon choisi au vestiaire. Dans le code, il reste « le renard ». */
let look: Look = LOOK_DEFAUT;
export function habille(l: Look) {
  look = l;
  abonnes.forEach((a) => a());
}

/* ---------- Mise en image ---------- */

const ENTREE_MS = 1500;
/** Images de décor (lucioles, ailes de moulin…) par seconde */
const IPS = 8;

/** Au-delà, le renard se calme et la scène repasse à la cadence du décor. */
const EMOTION_MS = 8000;
/** Victoire : un clin des deux yeux, et il sourit. */
const CLIN_MS = 130;
/** Défaite : il sursaute, puis s'étale */
const SURSAUT_MS = 420;
/** Le temps de se relever d'une chute avant de repartir */
const RELEVE_MS = 220;

const doux = (p: number) => p * p * (3 - 2 * p);

const AME = [
  '.b........b.',
  '.bb......bb.',
  '.bobbbbbbob.',
  '.bbbbbbbbbb.',
  'bbbbbbbbbbbb',
  'bbkbbbbbkbbb',
  'bbkbbbbbkbbb',
  'bbbbbkbbbbbb',
  'bbbbkkkbbbbo',
  '.bbbbkbbbbo.',
  '.bbbbbbbboo.',
  '..bbbbbboo..',
  '...bbbboo...',
  '....bbo.....',
];

export class Metteur {
  private c: CanvasRenderingContext2D;
  private g: Gabarit;
  private moment: Moment = momentPresent();
  private plans = new Map<number, Plans>();
  /** Où était le renard à l'image précédente, et quand */
  private x: number | null = null;
  private quand = 0;
  /** Horloge des effets ; arrêtée quand la scène est figée */
  private instant = 0;

  constructor(c: CanvasRenderingContext2D, L: number, H: number) {
    this.c = c;
    this.g = gabarit(L, H);
  }

  /** Peint un lieu d'avance (10 à 40 ms) ; on ne garde que ceux qui servent. */
  prepare(i: number, garde: number[] = []) {
    for (const k of this.plans.keys()) if (k !== i && !garde.includes(k)) this.plans.delete(k);
    if (!this.plans.has(i)) this.plans.set(i, peintPlans(i, this.g, this.moment));
    return this.plans.get(i)!;
  }

  /** Quelque chose bouge-t-il au-delà du décor (course, défilement) ? */
  enMouvement(maintenant: number): boolean {
    const k = courant();
    const t = maintenant - depuis;
    if (k.trajet) return t < k.trajet.duree + 300;
    if (k.humeur === 'fail') return t < EMOTION_MS;
    return k.renard === 'entre' && t < ENTREE_MS * 2;
  }

  dessine(maintenant: number, fige: boolean) {
    const { c, g } = this;
    const { L, sol, M, MS } = g;
    const k = courant();
    // l'heure a tourné : on repeint, mais jamais au milieu d'une course
    const m = momentPresent();
    if (m !== this.moment && !this.enMouvement(maintenant)) {
      this.moment = m;
      this.plans.clear();
    }
    const t = fige ? 1e7 : Math.max(0, maintenant - depuis);
    const image = fige ? 0 : Math.floor((maintenant / 1000) * IPS);
    this.instant = fige ? 1420 : maintenant;

    const tr = k.trajet;
    const brut = tr ? Math.min(1, Math.max(0, (t - tr.delai) / (tr.duree - tr.delai))) : 0;
    const p = doux(brut);
    const a = this.prepare(k.lieu, tr ? [tr.vers] : []);
    // Le lieu suivant se peint pendant la pause du verdict, quand rien ne défile
    const b = tr && (tr.delai === 0 || t > 200) ? this.prepare(tr.vers, [k.lieu]) : null;

    // Chaque plan a sa distance : plus il est proche, plus il file
    const dLoin = L + M;
    const dMilieu = Math.round(L * 1.75);
    const dSol = L + 2 * MS - 26;
    const x = (d: number) => Math.round(-p * d);

    c.imageSmoothingEnabled = false;
    c.globalAlpha = 1;
    c.drawImage(a.ciel, 0, 0);
    if (b && p > 0) {
      c.globalAlpha = Math.min(1, Math.max(0, (p - 0.2) / 0.6));
      c.drawImage(b.ciel, 0, 0);
      c.globalAlpha = 1;
    }
    const plan = (n: 'loin' | 'milieu' | 'sol', d: number, marge: number) => {
      if (p < 1) c.drawImage(a[n], x(d) - marge, 0);
      if (b && p > 0) c.drawImage(b[n], x(d) + d - marge, 0);
    };
    plan('loin', dLoin, M);
    plan('milieu', dMilieu, M);
    plan('sol', dSol, MS);
    if (p < 1) animeLieu(k.lieu, this.moment, c, g, image, x(dLoin), x(dMilieu), x(dSol));
    if (b && tr && p > 0) animeLieu(tr.vers, this.moment, c, g, image, x(dLoin) + dLoin, x(dMilieu) + dMilieu, x(dSol) + dSol);

    const arrive = !!tr && brut === 1;
    const ici = arrive ? tr.vers : k.lieu;
    const xCoffre = Math.round(L * 0.76);
    if (ici === SANCTUAIRE || tr?.vers === SANCTUAIRE)
      dessineCoffre(c, xCoffre + (arrive || !tr ? 0 : x(dSol) + dSol), sol, ici === SANCTUAIRE, image);

    this.renard(k, t, brut, arrive, image, fige, maintenant);

    dessineAir(c, g, airDuLieu(p > 0.5 && tr ? tr.vers : k.lieu, this.moment), image, p * dMilieu);
  }

  private renard(k: Cadre, t: number, brut: number, arrive: boolean, image: number, fige: boolean, maintenant: number) {
    const { L, sol } = this.g;
    if (k.renard === 'dort') {
      this.x = null;
      this.dort(Math.round(L * FEU_X) - 49, sol + 3, fige ? 0 : image);
      return;
    }
    // assez à gauche pour que sa tête, couchée, dépasse des plus larges plateaux
    const place = Math.max(Math.round(L * 0.17), AXE + 2);
    // Il entre par le bord gauche et rejoint sa place. Un run lancé avant qu'il soit
    // arrivé ne le fait pas sauter : il finit d'arriver en route.
    const dt = Math.min(100, maintenant - this.quand);
    this.quand = maintenant;
    if (fige || (this.x === null && k.renard === 'la' && !k.trajet)) this.x = place;
    else if (this.x === null) this.x = -AXE;
    const reste = place - this.x;
    if (reste !== 0) this.x = Math.min(place, this.x + ((dt * (place + AXE)) / ENTREE_MS) * Math.min(1, 0.4 + reste / 50));
    const court = (k.trajet && brut > 0 && brut < 1) || this.x < place;
    const x = Math.round(this.x);
    const fete = arrive && k.trajet?.vers === SANCTUAIRE;
    const humeur = fete ? 'success' : k.trajet && brut === 1 ? null : (k.humeur ?? null);

    if (court) {
      const f = Math.floor(t / 62) % 8;
      this.pose({ type: 'court', f }, x, sol + 9);
      // poussière quand les pattes arrière poussent
      const { c } = this;
      c.fillStyle = '#ffffff70';
      for (let i = 0; i < 4; i++) {
        const a = (f + i * 2) % 8;
        c.fillRect(x - 22 - a * 4, sol + 6 - a - (i % 2) * 2, a < 4 ? 3 : 2, 2);
      }
    } else if (k.trajet && humeur === 'fail' && t > k.trajet.delai - RELEVE_MS) {
      this.pose({ type: 'couche', tete: 0.75, regard: 'ouvert', queue: 3, souffle: 0, oreille: false }, x, sol + 9);
    } else if (humeur === 'success') this.gagne(fige || fete ? 1e4 : t, x, sol + 9, fige ? 0 : image);
    else if (humeur === 'fail') this.perd(t, x, sol + 9, fige);
    else this.repose(fige ? 0 : Math.floor(t / 125), x, sol + 9);
  }

  /** Allongé, il veille, bâille, pique du nez, se réveille : une trentaine de
   *  secondes, les clignements et l'oreille tombant hors du rythme. */
  private repose(i: number, x: number, pied: number) {
    const n = i % 264;
    const oreille = i % 47 < 2;
    let tete = 1;
    let regard: Regard = i % 29 === 7 || i % 67 === 3 ? 'ferme' : 'ouvert';
    if (n >= 70 && n < 82) regard = n < 72 ? 'ferme' : 'baille';
    else if (n >= 82 && n < 204) {
      regard = 'ferme';
      tete = n < 84 ? 0.66 : n < 86 ? 0.33 : n >= 202 ? 0.66 : n >= 200 ? 0.33 : 0;
    }
    const assoupi = tete === 0;
    this.pose({ type: 'couche', tete, regard, queue: Math.floor(i / (assoupi ? 5 : 2)) % 12, souffle: (i >> 3) % 2, oreille }, x, pied);
    if (assoupi && n > 94) this.ronfle(x, pied, i);
  }

  /** Il ne bouge pas : seule son expression change. */
  private gagne(t: number, x: number, pied: number, i: number) {
    this.pose({ type: 'couche', tete: 1, regard: t < CLIN_MS ? 'ferme' : 'rit', queue: Math.floor(i / 2) % 12, souffle: (i >> 3) % 2, oreille: i % 47 < 2 }, x, pied);
  }

  private perd(t: number, x: number, pied: number, fige: boolean) {
    if (!fige && t < SURSAUT_MS) {
      const p = Math.min(1, t / 200);
      return this.pose({ type: 'couche', tete: 1, regard: 'surpris', queue: 6, souffle: 0, oreille: false }, x, pied, Math.round(4 * p * (1 - p) * 9));
    }
    const u = fige ? 1e4 : t - SURSAUT_MS;
    this.pose({ type: 'aplati', f: u < 90 ? 1 : Math.floor(u / 280) % 2 }, x, pied);
    this.poussiere(u / 320, x, pied);
    // son âme s'échappe par la gueule, comme dans les mangas
    if (u > 250) this.ame(Math.min(1, (u - 250) / 900), fige ? 0 : u, x + 22, pied - 22);
  }

  /** À l'accueil, le même somme que pendant les épreuves, sans réveil. */
  private dort(x: number, pied: number, i: number) {
    this.pose({ type: 'couche', tete: 0, regard: 'ferme', queue: Math.floor(i / 5) % 12, souffle: (i >> 3) % 2, oreille: i % 47 < 2 }, x, pied);
    this.ronfle(x, pied, i);
  }

  private poussiere(p: number, x: number, pied: number) {
    if (p < 0 || p >= 1) return;
    const { c } = this;
    c.fillStyle = '#ffffff80';
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) c.fillRect(Math.round(x + s * (18 + p * (12 + k * 7))), Math.round(pied - 2 - p * (3 + k * 3)), p < 0.6 ? 3 : 2, 2);
  }

  /** Petit fantôme de renard ; `p` : sa sortie, `t` : son flottement. */
  private ame(p: number, t: number, x: number, y: number) {
    const { c } = this;
    const px = Math.round(x + p * 4 + Math.sin(t / 420) * 2);
    const py = Math.round(y - p * 24 + Math.sin(t / 300) * 1.5);
    c.globalAlpha = 0.35 + p * 0.5;
    // le fil qui la retient
    c.fillStyle = '#dff4ff';
    for (let k = 0; k < 5; k++) {
      const u = k / 5;
      c.fillRect(Math.round(px + 5 + (x - px - 2) * u + Math.sin(t / 200 + k) * 1.5), Math.round(py + 14 + (y - py - 6) * u), 3 - Math.floor(u * 2), 3);
    }
    // cernée d'abord, pour se lire sur un ciel clair
    c.fillStyle = '#39506b';
    AME.forEach((l, j) => {
      for (let i = 0; i < l.length; i++)
        if (l[i] !== '.') {
          c.fillRect(px + i - 1, py + j, 3, 1);
          c.fillRect(px + i, py + j - 1, 1, 3);
        }
    });
    AME.forEach((l, j) => {
      for (let i = 0; i < l.length; i++) {
        if (l[i] === '.') continue;
        c.fillStyle = l[i] === 'k' ? '#39506b' : l[i] === 'o' ? '#a9d3ea' : '#f2fbff';
        c.fillRect(px + i, py + j, 1, 1);
      }
    });
    c.globalAlpha = 1;
  }

  private pose(p: Pose, x: number, pied: number, saut = 0) {
    const { c } = this;
    c.fillStyle = '#0a0a1455';
    // en l'air, l'ombre reste au sol et rétrécit
    const o = Math.round(saut * 0.4);
    c.fillRect(x - 24 + o, pied - 1, 46 - 2 * o, 2);
    c.fillRect(x - 19 + o, pied + 1, 36 - 2 * o, 1);
    const s = this.instant / 1000;
    dessineEffet(c, look.effet, x, pied, s, p.type === 'court', 'fond');
    c.drawImage(planche(p, look), x - AXE, pied - SEMELLE - saut, LARGEUR, HAUTEUR);
    dessineEffet(c, look.effet, x, pied, s, p.type === 'court', 'devant');
  }

  private ronfle(x: number, pied: number, image: number) {
    const [dx, h] = MUSEAU;
    this.zzz(x + dx, pied - h, image);
  }

  private zzz(x: number, y: number, image: number) {
    const { c } = this;
    c.fillStyle = '#fff6e0';
    for (let i = 0; i < 2; i++) {
      const a = (image + i * 14) % 28;
      if (a > 21) continue;
      const g = x + a * 0.6 + (a % 6 < 3 ? 1 : 0), h = y - a;
      const l = 3 + i;
      c.fillRect(Math.round(g), Math.round(h), l, 1);
      for (let j = 1; j < l; j++) c.fillRect(Math.round(g + l - 1 - j), Math.round(h + j), 1, 1);
      c.fillRect(Math.round(g), Math.round(h + l), l, 1);
    }
  }
}
