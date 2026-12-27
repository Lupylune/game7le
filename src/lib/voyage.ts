/**
 * Le voyage du renard : où il est, ce qu'il fait, et comment on passe d'un lieu
 * au suivant. Les pages déclarent un `Cadre` (`poseCadre`), le composant
 * Scene le met en image. Un seul canvas pour toute l'app : le trajet n'est
 * jamais coupé par un changement d'écran.
 */
import { dessineEffet } from './accessoires';
import { aerien, cadence, dureeFete, MANIE, squelette } from './allures';
import { LOOK_DEFAUT, MUSEAU, passage, planche, type Look } from './compagnon';
import { ARRET, ASSISE, AXE, BATTEMENT, DERAPE, EBROUE, FOULEE, HAUTEUR, LARGEUR, RECUL, SEMELLE, TEMPS_FETE, TOUPIE, type Pose, type Regard } from './grille';
import { momentPresent, type Moment } from './heure';
import { coffreX, decor, dessineCoffre, feuX, gabarit, SANCTUAIRE, type Decor, type Gabarit } from './paysage';
import { combine, type Squelette } from './renard';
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

/**
 * Les autres coureurs d'un salon (`src/lib/salon.ts`). On voit ceux qui sont dans
 * le même lieu, donc sur la même épreuve : ils arrivent par la gauche, attendent
 * autour du renard, et repartent en courant dès qu'ils ont fini.
 */
export interface Rival {
  id: string;
  look: Look;
  /** Lieu de l'épreuve où il en est */
  lieu: number;
  /** Déconnecté : il s'est endormi */
  dort: boolean;
}
let rivaux: Rival[] = [];
export function poseRivaux(r: Rival[]) {
  rivaux = r;
  abonnes.forEach((a) => a());
}

/* ---------- Mise en image ---------- */

/** Où l'on a vu un rival pour la dernière fois ; `x` nul : hors de l'écran */
interface Piste {
  lieu: number;
  /** Son entrée dans ce lieu */
  quand: number;
  x: number | null;
  /** Rang dans la troupe (voir `TROUPE`) */
  rang: number;
  /** Il court aux côtés du renard, pas vers un point fixe du sol */
  escorte: boolean;
  /** Découvert à l'instant, sans lieu précédent */
  neuf: boolean;
  allant: Allant;
}
/** Course d'un rival, en pixels du décor par seconde */
const ALLURE = 190;
/**
 * La troupe, à gauche du plateau : deux rangs décalés, pour que chaque tête se
 * voie. `x` : écart au renard, en places ; `h` : recul, en pixels vers le haut.
 */
const TROUPE = [
  { x: -1, h: 3 },
  { x: -0.5, h: 21 },
  { x: -2, h: 4 },
  { x: -1.5, h: 22 },
  { x: -3, h: 3 },
  { x: -2.5, h: 21 },
  { x: 0.5, h: 22 },
];
/** Au départ d'une course, le délai pour s'élancer avec le renard */
const ENSEMBLE_MS = 2500;

const ENTREE_MS = 750;
/** Sur ces derniers pixels, il pile et dérape */
const ENTREE_FREIN = 34;
/** Images par seconde du compagnon au repos et de ses effets */
const IPS = 8;

/** Au-delà, le renard se calme et la scène repasse à la cadence du décor. */
const EMOTION_MS = 8000;
/** Victoire : il court après sa queue, deux tours, puis se rassied. Sur un verdict
 *  écourté (1 s), il repart juste après ses deux tours. */
const ELAN_MS = 130;
const TOUR_MS = 425;
const TOURS_MS = ELAN_MS + 2 * TOUR_MS;
/** Ses tours finis, il se pose */
const POSE_MS = 440;
const FETE_MS = 4000;
/** Défaite : il sursaute, puis se couche, tout penaud, sous son nuage */
const SURSAUT_MS = 300;
const AFFAISSE_MS = 480;
const NUAGE_MS = 550;
/** Durée d'un temps au grand galop : une foulée dure une demi-seconde. Quand le sol
 *  ralentit, la foulée ralentit et raccourcit d'autant : ses pieds ne patinent pas. */
const TEMPS_MS = 42;
/** Le temps de se relever et de s'ébrouer avant de repartir */
const RELEVE_MS = 600;
/** Lancé trop vite, il pile : le sol défile encore tout ce temps sous ses pattes */
const FREIN_MS = 480;
/** L'élan le bascule sur l'avant, et il retombe */
const BASCULE_MS = 520;
/** D'aplomb, il s'assied ; pour partir, il se lève */
const ASSOIT_MS = 620;
const LEVE_MS = 210;
/** Quand il change d'action, l'écart entre la posture qu'il quitte et celle qu'il
 *  prend se résorbe en douceur pendant ce temps : aucun membre ne saute. */
const FONDU_MS = 170;
/** Le temps que la poussière retombe */
const RETOMBE_MS = 1500;

/** Part du trajet parcourue. Il s'élance, file à toute allure, et ne freine qu'au
 *  dernier moment ; `f` : la part du temps qu'il passe à freiner. */
const LANCE = 0.2;
const defile = (b: number, f: number) => {
  const v = 1 / (1 - LANCE / 2 - f / 2);
  if (b < LANCE) return (v * b * b) / (2 * LANCE);
  if (b > 1 - f) return 1 - (v * (1 - b) ** 2) / (2 * f);
  return v * (b - LANCE / 2);
};

const doux = (p: number) => p * p * (3 - 2 * p);

const NUAGE = [
  '.......bbbbb..........',
  '.....bbbbbbbbb..bbb...',
  '....bbbbbbbbbbbbbbbb..',
  '..bbbbbbbbbbbbbbbbbbb.',
  '.bbbbbbbbbbbbbbbbbbbbb',
  'bbbbbbbbbbbbbbbbbbbbbb',
  'boobbbbooobbbbboobbboo',
  '.oooooooooooooooooooo.',
  '...ooooo..oooooo.ooo..',
];
const CONFETTIS = ['#ffd85a', '#ff6f7d', '#6fdcc8', '#8fb4ff', '#fff6e0'];

/** Trop fiers pour pleurer : ceux-là boudent */
const FIERS = new Set<Look['compagnon']>(['chat', 'tigre']);

/** Il pique du nez, se reprend, puis se couche : la hauteur de sa tête, à chaque temps */
const NEZ = [1.97, 1.93, 1.88, 1.82, 1.77, 1.73, 1.72, 1.92, 2, 2, 2, 2, 2, 1.99, 1.96, 1.9, 1.8, 1.66, 1.5, 1.34, 1.2, 1.09, 1.02, 1, 1, 1, 0.98, 0.93, 0.84, 0.72, 0.57, 0.41, 0.26, 0.14, 0.06, 0.02];
const LEVER = [0.03, 0.12, 0.28, 0.5, 0.72, 0.89, 0.98, 1, 1.04, 1.18, 1.42, 1.68, 1.88, 1.97];

/** Ce que ses pattes soulèvent. `x` est compté au sol : il défile avec lui. */
type Grain = { genre: 'nuage' | 'caillou'; x: number; y: number; vx: number; vy: number; ne: number; vie: number; taille: number; devant: boolean; graine: number };
const TOUR = Math.PI * 2;
const POUSSIERE = ['#fff6e2', '#e6d5b8', '#bda888'];

/** Ce qu'il faut retenir d'un coureur d'une image à l'autre pour que rien ne saute */
interface Allant {
  /** La posture affichée à l'image précédente, et l'écart qui reste à résorber */
  montre: Squelette | null;
  ecart: Squelette | null;
  action: string;
  change: number;
  vu: number;
  /** Où en sont sa queue et son souffle, et à quelle vitesse bat sa queue */
  queue: number;
  elanQueue: number;
  haleine: number;
}
const repart = (): Allant => ({ montre: null, ecart: null, action: '', change: 0, vu: 0, queue: 6, elanQueue: 0, haleine: 0 });

export class Metteur {
  private c: CanvasRenderingContext2D;
  private g: Gabarit;
  private moment: Moment = momentPresent();
  private decors = new Map<number, Decor>();
  /** Le dernier lieu montré, tant que celui qu'on demande n'est pas prêt */
  montre: Decor | null = null;
  /** Le même lieu à la nouvelle heure, qui se peint sans se presser */
  private suivant: Decor | null = null;
  private suivantDe = -1;
  /** Où était le renard à l'image précédente, et quand */
  private x: number | null = null;
  private quand = 0;
  /** Quand il s'est arrêté de courir */
  private arret = -1e9;
  /** Où il en est de sa foulée, en temps de galop */
  private foulee = 0;
  private grains: Grain[] = [];
  /** Les traces de dérapage, d'un bout à l'autre, au sol */
  private traces: { de: number; a: number; ne: number }[] = [];
  private semis = 0;
  private defilePrec = 0;
  private dt = 0;
  private maintenant = 0;
  private sien = repart();
  /** Celui du coureur qu'on dessine */
  private allant = this.sien;
  /** Horloge des effets ; arrêtée quand la scène est figée */
  private instant = 0;
  /** Habits du compagnon qu'on dessine ; `null` : celui du joueur */
  private habit: Look | null = null;
  private pistes = new Map<string, Piste>();
  private rivalCourt = false;

  constructor(c: CanvasRenderingContext2D, L: number, H: number) {
    this.c = c;
    this.g = gabarit(L, H);
  }

  /** Un lieu, tout ce qui est fixe étant peint ; `ms` : seulement de quoi avancer, rend `null` s'il manque encore quelque chose */
  private lieu(i: number, garde: number[], ms: number, boucles: boolean): Decor | null {
    for (const k of this.decors.keys()) if (k !== i && !garde.includes(k)) this.decors.delete(k);
    let d = this.decors.get(i);
    if (!d) this.decors.set(i, (d = decor(i, this.g, this.moment)));
    return d.avance(ms, boucles) ? d : null;
  }

  /** Quelque chose bouge-t-il au-delà du décor (course, défilement) ? */
  enMouvement(maintenant: number): boolean {
    const k = courant();
    const t = maintenant - depuis;
    if (!this.decors.get(k.lieu)?.pret) return true;
    if (this.sien.ecart || maintenant - this.arret < BASCULE_MS + ASSOIT_MS + RETOMBE_MS) return true;
    if (k.trajet && t < k.trajet.duree + 300) return true;
    if (this.rivalCourt) return true;
    if (k.trajet) return false;
    if (k.humeur) return t < (k.humeur === 'fail' ? EMOTION_MS : FETE_MS);
    return k.renard === 'entre' && t < ENTREE_MS * 2;
  }

  dessine(maintenant: number, fige: boolean) {
    const { c, g } = this;
    const { L, sol, M, MS } = g;
    const k = courant();
    // l'heure a tourné : le lieu se repeint à côté, et prend la place quand il est prêt
    const m = momentPresent();
    const calme = !this.enMouvement(maintenant);
    if (m !== this.moment && calme) {
      this.moment = m;
      this.suivant = decor(k.lieu, g, m);
      this.suivantDe = k.lieu;
      for (const i of this.decors.keys()) if (i !== k.lieu) this.decors.delete(i);
    }
    if (this.suivantDe !== k.lieu) this.suivant = null;
    if (this.suivant && (fige ? this.suivant.avance(Infinity) : calme && this.suivant.avance(5))) {
      this.decors.set(k.lieu, this.suivant);
      this.suivant = null;
    }
    const t = fige ? 1e7 : Math.max(0, maintenant - depuis);
    const image = fige ? 0 : Math.floor((maintenant / 1000) * IPS);
    this.instant = fige ? 1420 : maintenant;

    const tr = k.trajet;
    const brut = tr ? Math.min(1, Math.max(0, (t - tr.delai) / (tr.duree - tr.delai))) : 0;
    const p = tr ? defile(brut, FREIN_MS / (tr.duree - tr.delai)) : 0;
    this.dt = fige ? 0 : Math.min(130, maintenant - this.quand);
    this.maintenant = maintenant;
    // Le lieu où l'on est, puis de quoi partir vers le suivant, puis ce qui bouge. Ce qui
    // manquerait encore au moment de partir est peint d'un coup.
    const suite = tr ? tr.vers : Math.min(SANCTUAIRE, k.lieu + 1);
    const pret = this.lieu(k.lieu, [suite], fige || p > 0 ? Infinity : 6, false);
    if (pret) this.montre = pret;
    const b = pret && !fige ? this.lieu(suite, [k.lieu], p > 0 ? Infinity : 6, false) : null;
    // (pendant qu'on défile, seulement si c'est le fil peintre qui travaille)
    if (b) {
      const ici = tr ? b : pret!;
      if (p === 0 || p === 1 || ici.ailleurs) ici.avance(4);
    }
    // en attendant, on reste devant le lieu d'avant
    const a = pret ?? this.montre;
    if (!a) return;

    // Chaque plan a sa distance : plus il est proche, plus il file
    const dLoin = L + M;
    const dMilieu = Math.round(L * 1.75);
    const dSol = L + 2 * MS - 26;
    const x = (d: number) => Math.round(-p * d);

    c.imageSmoothingEnabled = false;
    c.globalAlpha = 1;
    const s = fige ? 40 : maintenant / 1000;
    const presse = p > 0 && p < 1;
    a.dessine(c, 'ciel', 0, s, presse);
    if (b && p > 0) {
      c.globalAlpha = Math.min(1, Math.max(0, (p - 0.2) / 0.6));
      b.dessine(c, 'ciel', 0, s, presse);
      c.globalAlpha = 1;
    }
    for (const [n, d] of [['loin', dLoin], ['milieu', dMilieu], ['sol', dSol]] as const) {
      if (p < 1) a.dessine(c, n, x(d), s, presse);
      if (b && p > 0) b.dessine(c, n, x(d) + d, s, presse);
    }

    const arrive = !!tr && brut === 1;
    const ici = arrive ? tr.vers : k.lieu;
    const xCoffre = coffreX(L);
    if (ici === SANCTUAIRE || tr?.vers === SANCTUAIRE)
      dessineCoffre(c, xCoffre + (arrive || !tr ? 0 : x(dSol) + dSol), sol, ici === SANCTUAIRE, image);

    if (rivaux.length || this.pistes.size) this.rivaux(k, brut, x(dSol), dSol, image, fige, maintenant);
    this.renard(k, t, brut, arrive, image, fige, maintenant);

    (p > 0.5 && b ? b : a).dessine(c, 'air', x(dMilieu), s);
  }

  /** `glisse` : décalage du sol du lieu courant ; le suivant est `dSol` plus loin. */
  private rivaux(k: Cadre, brut: number, glisse: number, dSol: number, image: number, fige: boolean, maintenant: number) {
    const { L, sol } = this.g;
    const tr = k.trajet;
    const enRoute = !!tr && brut < 1;
    const ici = tr && brut === 1 ? tr.vers : k.lieu;
    const dt = Math.min(100, maintenant - this.quand) / 1000;
    this.rivalCourt = false;
    for (const id of this.pistes.keys()) if (!rivaux.some((r) => r.id === id)) this.pistes.delete(id);
    // un lieu à l'écran : le décalage de son sol ; sinon `null`
    const decalage = (lieu: number) =>
      tr && lieu === tr.vers ? (brut === 1 ? 0 : glisse + dSol) : lieu === k.lieu && !(tr && brut === 1) ? glisse : null;

    const file = rivaux.map((r, i) => {
      let p = this.pistes.get(r.id);
      if (p?.lieu !== r.lieu) {
        const pris = new Set([...this.pistes.values()].filter((q) => q !== p && q.lieu === r.lieu).map((q) => q.rang));
        let rang = 0;
        while (pris.has(rang)) rang++;
        const neuf = p == null;
        const visible = p != null && p.x !== null;
        p = {
          lieu: r.lieu,
          quand: maintenant,
          x: p?.x ?? null,
          rang,
          neuf,
          allant: p?.allant ?? repart(),
          escorte: visible && enRoute && r.lieu === tr.vers && brut < 0.5,
        };
        this.pistes.set(r.id, p);
      }
      // Au départ, personne n'est encore nulle part : toute la troupe s'élance
      if (p.neuf && enRoute && r.lieu === tr.vers && brut < 0.5 && maintenant - p.quand < ENSEMBLE_MS) p.escorte = true;
      return { r, p, i };
    });
    const place = Math.max(Math.round(L * 0.17), AXE + 2);
    const pas = Math.min(36, (place + 16) / 3);
    const poste = (p: Piste) => TROUPE[p.rang % TROUPE.length];
    // du fond vers l'avant, et de la gauche vers le renard
    file.sort((a, b) => Number(poste(b.p).h > 10) - Number(poste(a.p).h > 10) || poste(a.p).x - poste(b.p).x);
    for (const { r, p, i } of file) {
      const pied = sol + 9 - poste(p).h;
      const ecart = Math.round(poste(p).x * pas);
      const d = decalage(r.lieu);
      let court = false;
      if (fige) p.x = d === null ? null : place + ecart;
      else if (p.escorte && enRoute) {
        // en formation avec le renard, qui peut encore être en train d'arriver
        p.x = (this.x ?? -AXE) + ecart;
        court = true;
      } else if (d !== null) {
        const but = place + ecart + d;
        if (enRoute || (p.x ?? 0) > but) {
          p.x = but; // posé sur le sol qui défile
        } else {
          p.x = p.x === null ? (maintenant - p.quand < 400 ? Math.min(-AXE, but) : but) : Math.min(but, p.x + dt * ALLURE);
          court = p.x < but;
        }
        if (!enRoute) p.escorte = p.neuf = false;
      } else if (r.lieu < ici) {
        // resté à une épreuve d'avant : le décor l'a emporté, il ne nous suit pas
        p.x = null;
      } else if (p.x !== null) {
        // il file vers l'épreuve suivante
        p.x += dt * ALLURE;
        court = true;
        if (p.x > L + 60) p.x = null;
      }
      if (p.x === null || p.x > L + 60 || p.x < -LARGEUR) continue;
      this.rivalCourt ||= court;
      this.habit = r.look;
      this.allant = p.allant;
      const x = Math.round(p.x);
      if (court) this.pose({ type: 'court', f: (Math.floor((maintenant / TEMPS_MS) * cadence(r.look.compagnon)) + i * 5) % FOULEE, a: 1 }, x, pied);
      else if (r.dort) this.dort(x, pied, fige ? 0 : image + i * 9);
      // Chacun à son rythme, et sans jamais s'assoupir (il commence à 58) : dormir veut
      // dire déconnecté
      else this.repose(fige ? 0 : (image + i * 23) % 58, x, pied);
    }
    this.habit = null;
    this.allant = this.sien;
  }

  private renard(k: Cadre, t: number, brut: number, arrive: boolean, image: number, fige: boolean, maintenant: number) {
    const { L, sol } = this.g;
    const dt = Math.min(130, maintenant - this.quand);
    this.quand = maintenant;
    if (k.renard === 'dort') {
      this.x = null;
      this.dort(feuX(L) - 49, sol + 3, fige ? 0 : image);
      return;
    }
    // assez à gauche pour que sa tête, couchée, dépasse des plus larges plateaux
    const place = Math.max(Math.round(L * 0.17), AXE + 2);
    // Il entre par le bord gauche et rejoint sa place. Un run lancé avant qu'il soit
    // arrivé ne le fait pas sauter : il finit d'arriver en route.
    // la poussière reste où elle est née : elle recule avec le sol
    const defileSol = k.trajet ? defile(brut, FREIN_MS / (k.trajet.duree - k.trajet.delai)) * (L + 2 * this.g.MS - 26) : 0;
    const glisse = Math.max(0, defileSol - this.defilePrec);
    this.defilePrec = defileSol;
    if (fige) this.grains = this.traces = [];
    this.pousse(dt, glisse, maintenant);
    this.dessineTraces(maintenant, sol + 9);
    this.dessineGrains(maintenant, sol + 9, false);
    if (fige || (this.x === null && k.renard === 'la' && !k.trajet)) this.x = place;
    else if (this.x === null) this.x = -AXE;
    const reste = place - this.x;
    // il pile sur les derniers pixels : la vitesse suit la racine de ce qui reste
    const elan = Math.min(1, Math.sqrt(reste / ENTREE_FREIN));
    if (reste !== 0) this.x = reste < 0.4 ? place : this.x + ((dt * (place + AXE)) / ENTREE_MS) * Math.max(0.12, elan);
    const court = (k.trajet && brut > 0 && brut < 1) || this.x < place;
    const x = Math.round(this.x);
    const fete = arrive && k.trajet?.vers === SANCTUAIRE;
    const humeur = fete ? 'success' : k.trajet && brut > 0 ? null : (k.humeur ?? null);

    const depuisArret = court || fige ? 1e9 : maintenant - this.arret;
    const depuisDepart = k.trajet && brut > 0 && !fige ? t - k.trajet.delai : 1e9;
    // de 0 à 1 pendant qu'il glisse
    const freine = k.trajet && brut > 0 ? 1 - (k.trajet.duree - t) / FREIN_MS : 1 - Math.sqrt(reste / ENTREE_FREIN);
    if (depuisArret < BASCULE_MS + ASSOIT_MS && (!humeur || fete)) this.arrive(depuisArret, x, sol + 9, fete, maintenant);
    else if (court && depuisDepart < LEVE_MS) {
      // d'assis à debout : la fin de la même suite, à rebours
      this.arret = maintenant;
      this.foulee = 0;
      this.pose({ type: 'assoit', f: Math.round((1 - doux(depuisDepart / LEVE_MS)) * (ASSISE - 1)), regard: 'ouvert' }, x, sol + 9);
    } else if (court && freine > 0) {
      this.arret = maintenant;
      this.pose({ type: 'derape', f: Math.min(ARRET, Math.floor(freine * ARRET)) }, x, sol + 9);
      this.derape(freine, dt, glisse, x, maintenant);
      if (freine < 0.4) this.sursaut(freine / 0.4, x + 14, sol - 54);
    } else if (court) {
      this.arret = maintenant;
      // il s'élance, puis court à en perdre haleine
      const vite = k.trajet && brut > 0 ? Math.min(1, brut / LANCE) : 1;
      const allure = Math.sqrt(vite);
      this.foulee += (dt / TEMPS_MS) * (vite < 1 ? Math.max(0.35, allure) : 1.35) * cadence(look.compagnon);
      const f = Math.floor(this.foulee) % FOULEE;
      if (vite === 1) this.filets(maintenant, x, sol + 9);
      this.pose({ type: 'court', f, a: Math.round(allure * 12) / 12 }, x, sol + 9);
      // une bouffée à chaque poussée de l'arrière
      this.semis += dt * vite;
      if (this.semis > 85) {
        this.semis = 0;
        if (!aerien(look.compagnon)) this.seme('nuage', x - 14 + Math.random() * 6, 1, -0.02 - Math.random() * 0.03, 0.012 + Math.random() * 0.016, 420, 2.4 + Math.random() * 1.2, false, maintenant);
      }
    } else if (k.trajet && humeur === 'fail' && t > k.trajet.delai - this.releve(k.trajet.delai)) {
      const u = t - (k.trajet.delai - this.releve(k.trajet.delai));
      // le nuage se dissipe pendant qu'il se secoue
      this.nuage(1 - u / 260, t - SURSAUT_MS, x + 8, sol + 9);
      this.pose({ type: 'ebroue', f: Math.floor(u / 30) % EBROUE }, x, sol + 9);
      this.gouttes(u, x + 10, sol - 28);
    } else if (humeur === 'success') this.gagne(fige || fete ? 1e4 : t, x, sol + 9, fige ? 0 : image, fige);
    else if (humeur === 'fail') this.perd(t, x, sol + 9, fige);
    else this.repose(fige ? 0 : Math.floor(t / 125), x, sol + 9);
  }

  /** Il ne glisse plus : il bascule, retombe, s'assied ; `u` : ms depuis l'arrêt */
  private arrive(u: number, x: number, pied: number, fete: boolean, maintenant: number) {
    if (u < BASCULE_MS) {
      const f = ARRET + Math.floor((u / BASCULE_MS) * (DERAPE - ARRET));
      this.pose({ type: 'derape', f: Math.min(DERAPE - 1, f) }, x, pied);
      // l'arrière retombe : un dernier nuage
      if (u > BASCULE_MS * 0.5 && this.semis >= 0) {
        this.semis = -1;
        for (const d of [-17, -11, -3, 3]) this.seme('nuage', x + d + Math.random() * 3, 1, (d + 6) * 0.004, 0.01 + Math.random() * 0.02, 420 + Math.random() * 160, 1.8 + Math.random() * 1.6, d === 3, maintenant + d);
      }
    } else this.assied((u - BASCULE_MS) / ASSOIT_MS, fete ? 'rit' : 'ouvert', x, pied);
    this.dessineGrains(maintenant, pied, true);
  }

  /** Ce qui vole pendant qu'il glisse ; `p` : de 0 à 1 */
  private derape(p: number, dt: number, glisse: number, x: number, maintenant: number) {
    // qui arrive par les airs ne racle le sol qu'une fois posé
    if (aerien(look.compagnon) && p < 0.75) return this.dessineGrains(maintenant, this.g.sol + 9, true);
    const trace = this.traces.at(-1);
    const [arriere, avant] = [x - 3, x + 19];
    if (!trace || p < 0.1 || maintenant - trace.ne > FREIN_MS * 1.6) {
      if (p > 0.05) this.traces = [{ de: arriere, a: avant, ne: maintenant }];
    } else {
      // la trace s'allonge derrière lui, puis reste au sol
      trace.de = Math.min(trace.de, arriere);
      trace.a = avant;
    }
    // plus il va vite, plus ça gicle
    this.semis += dt * (1.15 - p) + glisse * 1.2;
    while (this.semis > 17) {
      this.semis -= 17;
      const h = Math.random(), fort = 1 - p * 0.7;
      this.seme('nuage', avant + h * 5, 1 + h * 2, (0.03 + h * 0.08) * fort, (0.02 + Math.random() * 0.05) * fort, 520 + h * 260, 2.6 + h * 2.8 * fort, h > 0.9, maintenant);
      if (h > 0.45) this.seme('caillou', avant + 2, 2, (0.05 + Math.random() * 0.12) * fort, (0.09 + Math.random() * 0.1) * fort, 640, h > 0.75 ? 2 : 1, true, maintenant);
      if (h < 0.4) this.seme('nuage', arriere - 6, 1, -0.01 + h * 0.03, 0.02 + h * 0.03, 480, 2.4 + h * 3, false, maintenant);
    }
    this.dessineGrains(maintenant, this.g.sol + 9, true);
  }

  private seme(genre: Grain['genre'], x: number, y: number, vx: number, vy: number, vie: number, taille: number, devant: boolean, ne: number) {
    if (this.grains.length < 90) this.grains.push({ genre, x, y, vx, vy, ne, vie, taille, devant, graine: Math.random() * TOUR });
  }

  /** Fait avancer tout ce qui vole ; `glisse` : ce dont le sol a reculé */
  private pousse(dt: number, glisse: number, maintenant: number) {
    this.grains = this.grains.filter((g) => maintenant - g.ne < g.vie);
    for (const g of this.grains) {
      g.x += g.vx * dt - glisse;
      g.y += g.vy * dt;
      if (g.genre === 'nuage') {
        // l'air le retient vite
        g.vx *= Math.exp(-dt / 170);
        g.vy *= Math.exp(-dt / 260);
      } else {
        g.vy -= 0.00052 * dt;
        if (g.y < 0) {
          g.y = 0;
          g.vy = Math.abs(g.vy) * 0.4;
          g.vx *= 0.5;
        }
      }
    }
    this.traces = this.traces.filter((q) => maintenant - q.ne < 2200);
    for (const q of this.traces) {
      q.de -= glisse;
      q.a -= glisse;
    }
  }

  private dessineGrains(maintenant: number, pied: number, devant: boolean) {
    const { c } = this;
    for (const g of this.grains) {
      if (g.devant !== devant) continue;
      const [x, y] = [Math.round(g.x), Math.round(pied - g.y)];
      const p = (maintenant - g.ne) / g.vie;
      if (g.genre === 'caillou') {
        c.fillStyle = '#4a3a3c';
        c.fillRect(x, y - g.taille, g.taille + 1, g.taille + 1);
        c.fillStyle = '#a58a6e';
        c.fillRect(x, y - g.taille, g.taille, g.taille);
      } else this.bouffee(x, y, g.taille, Math.max(0, p), g.graine);
    }
  }

  /** Une bouffée de poussière. Elle gonfle, puis se troue de l'intérieur au lieu de
   *  pâlir : en pixels, la transparence ferait sale. */
  private bouffee(x: number, y: number, taille: number, p: number, graine: number) {
    const { c } = this;
    // huit dessins par vie, pas davantage : elle bouge à la même cadence que lui
    const e = Math.floor(p * 8) / 8;
    const r = taille * (0.5 + 0.75 * Math.sqrt(e));
    // trois lobes, tournés au hasard ; le trou les ronge depuis le bas
    const lobes = [0, 1, 2].map((k) => {
      const a = graine + (k * TOUR) / 3;
      return [Math.cos(a) * r * 0.75, Math.sin(a) * r * 0.45, r * (0.62 + 0.16 * k)] as const;
    });
    const trou = e < 0.4 ? 0 : ((e - 0.4) / 0.6) * r * 1.5;
    const R = Math.ceil(r * 1.7);
    for (let j = -R; j <= R && y + j <= this.g.sol + 10; j++) {
      // par segments d'une même teinte, pour ne pas peindre pixel à pixel
      let debut = -R, teinte = '';
      for (let i = -R; i <= R + 1; i++) {
        const plein = i <= R && Math.hypot(i - r * 0.2, j - r * 0.35) >= trou && lobes.some(([lx, ly, lr]) => (i - lx) ** 2 + (j - ly) ** 2 <= lr * lr);
        const n = plein ? POUSSIERE[j < -r * 0.3 ? 0 : j < r * 0.45 ? 1 : 2] : '';
        if (n === teinte) continue;
        if (teinte) {
          c.fillStyle = teinte;
          c.fillRect(x + debut, y + j, i - debut, 1);
        }
        debut = i;
        teinte = n;
      }
    }
  }

  private dessineTraces(maintenant: number, pied: number) {
    const { c } = this;
    for (const q of this.traces) {
      const p = (maintenant - q.ne) / 2200;
      c.fillStyle = p < 0.6 ? '#2a1a2470' : '#2a1a2438';
      const [de, a] = [Math.round(q.de), Math.round(q.a)];
      // deux sillons, qui s'effacent par le début
      const debut = Math.round(de + (a - de) * Math.max(0, p - 0.5) * 2);
      if (a > debut) {
        c.fillRect(debut, pied - 1, a - debut, 1);
        c.fillRect(debut + 4, pied + 1, Math.max(0, a - debut - 1), 1);
      }
    }
  }

  /** Les traits que laisse la vitesse derrière lui */
  private filets(maintenant: number, x: number, pied: number) {
    const { c } = this;
    for (let k = 0; k < 5; k++) {
      const p = (maintenant / 210 + k * 0.37) % 1;
      const long = Math.round(12 + ((k * 7) % 9) - p * 8);
      c.fillStyle = k % 2 ? '#ffffff90' : '#ffffff58';
      c.fillRect(Math.round(x - 26 - p * 40), pied - 12 - ((k * 11) % 34), long, 1);
    }
  }

  /** Un point d'exclamation bondit au-dessus de sa tête quand il voit l'arrivée */
  private sursaut(p: number, x: number, y: number) {
    const { c } = this;
    const h = Math.round(y - Math.sin(Math.min(1, p * 1.6) * Math.PI * 0.6) * 5);
    c.fillStyle = '#2a1420';
    c.fillRect(x - 1, h - 1, 5, 8);
    c.fillRect(x - 1, h + 7, 5, 5);
    c.fillStyle = '#ffd85a';
    c.fillRect(x, h, 3, 6);
    c.fillRect(x, h + 8, 3, 3);
  }

  /** Il s'assied ; à la fin, il est exactement dans sa pose de repos. */
  private assied(p: number, regard: Regard, x: number, pied: number) {
    this.allant.queue = 6;
    this.allant.elanQueue = this.allant.haleine = 0;
    this.pose({ type: 'assoit', f: Math.min(ASSISE - 1, Math.floor(p * ASSISE)), regard }, x, pied);
  }

  /** Sa queue bat à `vitesse` allers-retours par seconde ; elle change de rythme sans
   *  jamais sauter de place. */
  private bat(vitesse: number) {
    this.allant.elanQueue += (vitesse - this.allant.elanQueue) * Math.min(1, this.dt / 260);
    this.allant.queue = (this.allant.queue + (this.dt / 1000) * this.allant.elanQueue * BATTEMENT) % BATTEMENT;
    return Math.floor(this.allant.queue);
  }
  /** Il respire, un souffle toutes les `periode` ms : de 0 à 1, par quarts */
  private respire(periode: number) {
    this.allant.haleine = (this.allant.haleine + this.dt / periode) % 1;
    return Math.round((1 - Math.cos(this.allant.haleine * TOUR)) * 2) / 4;
  }

  /** Sur un verdict écourté, il s'ébroue moins longtemps. */
  private releve(delai: number) {
    return Math.min(RELEVE_MS, Math.max(110, delai - 1200));
  }

  /** Assis, il veille en remuant la queue. Ses paupières s'alourdissent, il bâille,
   *  pique du nez, se reprend en sursaut, puis cède et se couche : une trentaine de
   *  secondes, les clignements et l'oreille tombant hors du rythme. */
  private repose(i: number, x: number, pied: number) {
    const n = i % 288;
    let oreille = i % 47 < 2;
    let tete = 2;
    let regard: Regard = i % 29 === 7 || i % 67 === 3 ? 'ferme' : 'ouvert';
    if (n >= 58 && n < 84) regard = n < 70 || n >= 82 ? 'las' : n < 72 ? 'ferme' : 'baille';
    else if (n >= 84 && n < 236) {
      tete = NEZ[n - 84] ?? LEVER[n - 236 + LEVER.length] ?? 0;
      // il ouvre grand les yeux quand il se reprend
      const reprise = n >= 91 && n < 95;
      regard = reprise ? 'ouvert' : n < 104 || n > 230 ? 'las' : 'ferme';
      oreille ||= n === 91 || n === 92;
    } else if (n >= 236 && n < 242) regard = 'las';
    const assoupi = tete === 0;
    // de temps à autre, sa manie
    if (n >= 26 && n < 26 + MANIE) return this.pose({ type: 'manie', f: n - 26 }, x, pied);
    this.pose({ type: 'pose', tete, regard, queue: this.bat(tete > 1.5 ? 0.33 : 0.14), souffle: this.respire(assoupi ? 4200 : 2800), oreille }, x, pied);
    if (assoupi && n > 122) this.zzz(x + MUSEAU[0], pied - MUSEAU[1], i);
  }

  /** Chacun sa fête (`allures.ts`) : le renard se ramasse et court après sa queue, le
   *  lapin bondit, le dragonneau fait un looping… puis il se rassied sous les confettis,
   *  hilare, un clin d'œil en prime. */
  private gagne(t: number, x: number, pied: number, _i: number, fige: boolean) {
    const temps = dureeFete((this.habit ?? look).compagnon);
    if (temps) return this.fete(temps * TEMPS_FETE, t, x, pied, fige);
    // la gerbe part de derrière lui
    if (!fige) this.confettis(t - TOURS_MS, x + 8, pied - 46);
    const u = t - TOURS_MS;
    if (t < ELAN_MS || (u >= 0 && u < 60)) this.pose({ type: 'ramasse' }, x, pied);
    else if (u < 0) {
      const tour = (t - ELAN_MS) / TOUR_MS;
      this.tourbillon(tour, x, pied, false);
      // il entre et sort du cercle de profil, là où il est ramassé
      this.pose({ type: 'toupie', f: (2 + Math.floor(tour * TOUPIE)) % TOUPIE }, x, pied);
      this.tourbillon(tour, x, pied, true);
    } else if (u < 60 + POSE_MS) this.assied(0.25 + (0.75 * (u - 60)) / POSE_MS, 'rit', x, pied);
    else {
      const clin = t > 1560 && t < 1860;
      this.pose({ type: 'pose', tete: 2, regard: clin ? 'clin' : 'rit', queue: this.bat(1.7), souffle: this.respire(900), oreille: clin }, x, pied);
    }
    this.poussiere(u / 380, x, pied);
  }

  private fete(duree: number, t: number, x: number, pied: number, fige: boolean) {
    if (!fige) this.confettis(t - duree * 0.42, x + 8, pied - 46);
    if (t < duree) return this.pose({ type: 'fete', f: Math.floor(t / TEMPS_FETE) }, x, pied);
    const u = t - duree, clin = u > 700 && u < 1000;
    if (u < POSE_MS) this.assied(0.25 + (0.75 * u) / POSE_MS, 'rit', x, pied);
    else this.pose({ type: 'pose', tete: 2, regard: clin ? 'clin' : 'rit', queue: this.bat(1.7), souffle: this.respire(900), oreille: clin }, x, pied);
  }

  /** La poussière qu'il soulève en tournant, sur l'arc qu'il vient de quitter ;
   *  `devant` : la moitié du cercle qui passe devant lui */
  private tourbillon(tour: number, x: number, pied: number, devant: boolean) {
    const { c } = this;
    for (let k = 0; k < 9; k++) {
      const retard = 0.3 + k * 0.05;
      if (retard > tour + 0.3) break;
      const a = (0.25 - tour + retard) * Math.PI * 2;
      if (Math.sin(a) > 0 !== devant) continue;
      const r = 1.25 + k * 0.05;
      c.fillStyle = k < 4 ? '#ffffffa0' : '#ffffff60';
      c.fillRect(Math.round(x + 1 + Math.cos(a) * 17 * r), Math.round(pied - 5 + Math.sin(a) * 5.4 * r - k * 0.7), k < 5 ? 3 : 2, k < 3 ? 2 : 1);
    }
  }

  /** Il sursaute, s'affaisse, et un petit nuage vient pleuvoir rien que sur lui. */
  private perd(t: number, x: number, pied: number, fige: boolean) {
    if (!fige && t < SURSAUT_MS) {
      const p = t / SURSAUT_MS;
      return this.pose({ type: 'pose', tete: 2, regard: 'serre', queue: this.bat(0), souffle: 0, oreille: false }, x, pied, Math.round(4 * p * (1 - p) * 8));
    }
    const u = fige ? 1e4 : t - SURSAUT_MS;
    // par seizièmes : les poses restent en nombre fini dans le cache
    const tete = Math.round((1 - doux(Math.min(1, u / AFFAISSE_MS))) * 32) / 16;
    // deux sanglots soulèvent ses flancs, puis il souffle longuement
    const s = (u % 1500) / 1500;
    const sanglot = s < 0.36 ? Math.abs(Math.sin((s / 0.18) * Math.PI)) : s < 0.9 ? 0.6 * Math.sin(((s - 0.36) / 0.54) * Math.PI) : 0;
    this.pose({ type: 'pose', tete, regard: 'pleure', queue: this.bat(0.05), souffle: tete ? 0 : Math.round(sanglot * 4) / 4, oreille: false }, x, pied);
    if (!tete && !FIERS.has((this.habit ?? look).compagnon)) this.larmes(u, x, pied);
    this.nuage(Math.min(1, Math.max(0, (u - NUAGE_MS + SURSAUT_MS) / 420)), fige ? 900 : u, x + 8, pied, true);
  }

  /** À l'accueil, le même somme que pendant les épreuves, sans réveil. */
  private dort(x: number, pied: number, i: number) {
    this.pose({ type: 'pose', tete: 0, regard: 'ferme', queue: this.bat(0.14), souffle: this.respire(4200), oreille: i % 47 < 2 }, x, pied);
    this.zzz(x + MUSEAU[0], pied - MUSEAU[1], i);
  }

  private poussiere(p: number, x: number, pied: number) {
    if (p < 0 || p >= 1) return;
    const { c } = this;
    c.fillStyle = '#ffffff80';
    for (const s of [-1, 1])
      for (let k = 0; k < 3; k++) c.fillRect(Math.round(x + s * (18 + p * (12 + k * 7))), Math.round(pied - 2 - p * (3 + k * 3)), p < 0.6 ? 3 : 2, 2);
  }

  /** Une gerbe qui jaillit quand il s'arrête et retombe en voletant. */
  private confettis(t: number, x: number, y: number) {
    if (t < 0 || t > 2600) return;
    const { c } = this;
    const s = t / 1000;
    for (let k = 0; k < 34; k++) {
      // l'éventail et l'élan de chacun se tirent de son numéro
      const a = -Math.PI * (0.08 + 0.84 * ((k * 0.618) % 1));
      const v = 62 + ((k * 37) % 46);
      const frein = (1 - Math.exp(-2.6 * s)) / 2.6;
      const px = x + Math.cos(a) * v * frein * 1.5 + Math.sin(s * 5 + k) * 2;
      const py = y + Math.sin(a) * v * frein * 1.3 + 24 * s * s * (0.7 + (k % 5) * 0.1);
      if (py > this.g.sol + 8) continue;
      c.fillStyle = CONFETTIS[k % CONFETTIS.length];
      // il tourne sur lui-même : large, puis de profil
      const profil = Math.floor(t / 90 + k) % 3;
      c.fillRect(Math.round(px), Math.round(py), profil === 1 ? 1 : 3, profil === 2 ? 1 : 2);
    }
  }

  /** Petit nuage gris ; `p` : sa présence, `t` : sa pluie ; `arrive` : il vient de la gauche. */
  private nuage(p: number, t: number, x: number, pied: number, arrive = false) {
    if (p <= 0) return;
    const { c } = this;
    const px = Math.round(x - 11 - (arrive ? (1 - doux(p)) * 34 : 0) + Math.sin(t / 700) * 1.5);
    // quand il se relève, il le chasse vers le haut
    const py = Math.round(pied - 60 + Math.sin(t / 480) - (arrive ? 0 : 20 + (1 - p) * 14));
    c.globalAlpha = p;
    if (p === 1)
      for (let k = 0; k < 8; k++) {
        const chute = (t * 0.075 + k * 13.7) % 34;
        const gx = px + 2 + ((k * 8 + Math.floor((t * 0.075 + k * 13.7) / 34) * 5) % 19);
        // la pluie s'écrase sur son dos et sur sa tête
        if (chute < 29) {
          c.fillStyle = '#a9dcf2';
          c.fillRect(gx, py + 9 + Math.round(chute), 1, 3);
        } else {
          c.fillStyle = '#e2f6ff';
          c.fillRect(gx - 2, py + 37, 1, 1);
          c.fillRect(gx + 2, py + 37, 1, 1);
        }
      }
    // cerné d'abord, pour se lire sur un ciel clair comme sur un ciel sombre
    c.fillStyle = '#33415c';
    NUAGE.forEach((l, j) => {
      for (let i = 0; i < l.length; i++)
        if (l[i] !== '.') {
          c.fillRect(px + i - 1, py + j, 3, 1);
          c.fillRect(px + i, py + j - 1, 1, 3);
        }
    });
    NUAGE.forEach((l, j) => {
      for (let i = 0; i < l.length; i++) {
        if (l[i] === '.') continue;
        c.fillStyle = l[i] === 'o' ? '#7687a8' : j < 2 ? '#d5dfee' : '#a9b7d0';
        c.fillRect(px + i, py + j, 1, 1);
      }
    });
    c.globalAlpha = 1;
  }

  /** Deux filets de grosses larmes, et la flaque qui s'étend sous son museau */
  private larmes(u: number, x: number, pied: number) {
    const { c } = this;
    const l = Math.round(Math.min(1, u / 2600) * 12);
    c.fillStyle = '#8fd4ee90';
    c.fillRect(x + 19 - l, pied, 2 * l, 2);
    c.fillStyle = '#9fe4f4';
    for (const [dx, d] of [[13, 0], [24, 0.45]] as const) {
      const p = (u / 620 + d) % 1;
      c.fillRect(x + dx, Math.round(pied - 19 + p * p * 17), 2, p < 0.5 ? 2 : 3);
    }
  }

  /** L'eau qui gicle de son pelage */
  private gouttes(u: number, x: number, y: number) {
    const { c } = this;
    c.fillStyle = '#c4ecfa';
    for (let k = 0; k < 10; k++) {
      const p = (u / 230 + k * 0.31) % 1;
      const a = -Math.PI * ((k * 0.618) % 1);
      c.fillRect(Math.round(x + Math.cos(a) * (12 + p * 20)), Math.round(y + Math.sin(a) * (8 + p * 14) + p * p * 14), p < 0.6 ? 2 : 1, 2);
    }
  }

  /** L'image à montrer pour cette pose. S'il vient de changer d'action, il part de la
   *  posture où il était vraiment, et l'écart fond. */
  private enchaine(p: Pose, l: Look): HTMLCanvasElement {
    const cible = this.dt ? squelette(p, l.compagnon) : null;
    const action = p.type + ('regard' in p && p.regard === 'pleure' ? '-pleure' : '');
    if (cible && this.allant.montre && action !== this.allant.action && this.maintenant - this.allant.vu < 200) {
      this.allant.ecart = combine(this.allant.montre, cible, (a, b) => a - b);
      this.allant.change = this.maintenant;
    }
    this.allant.action = action;
    this.allant.vu = this.maintenant;
    const u = (this.maintenant - this.allant.change) / FONDU_MS;
    if (!cible || !this.allant.ecart || u >= 1) {
      this.allant.ecart = null;
      this.allant.montre = cible;
      return planche(p, l);
    }
    const reste = 1 - u * u * u * (10 - 15 * u + 6 * u * u);
    this.allant.montre = combine(cible, this.allant.ecart, (a, b) => a + b * reste);
    return passage(this.allant.montre, p, l);
  }

  private pose(p: Pose, x: number, pied: number, saut = 0) {
    const { c } = this;
    const habit = this.habit ?? look;
    const image = this.enchaine(p, habit);
    // un bond, un vol : le squelette dit de combien il a quitté sa place
    const q = this.allant.montre ?? squelette(p, habit.compagnon);
    const monte = Math.round(saut + (q?.haut ?? 0)), [jx, jy] = q?.jeu ?? [0, 0];
    const dessin = x + Math.round(q?.cote ?? 0), haut = Math.round(monte - jy);
    x = Math.round(dessin + jx);
    c.fillStyle = '#0a0a1455';
    // en l'air, l'ombre reste au sol et rétrécit
    const o = Math.min(16, Math.round(haut * 0.4));
    c.fillRect(x - 24 + o, pied - 1, 46 - 2 * o, 2);
    c.fillRect(x - 19 + o, pied + 1, 36 - 2 * o, 1);
    const s = this.instant / 1000, court = p.type === 'court';
    // les effets le suivent, avec un peu de mou
    const ici = pied - Math.round(haut * 0.7);
    dessineEffet(c, habit.effet, x, ici, s, court, 'fond');
    c.drawImage(image, dessin - AXE - RECUL, pied - SEMELLE - monte, LARGEUR, HAUTEUR);
    dessineEffet(c, habit.effet, x, ici, s, court, 'devant');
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
