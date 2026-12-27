/**
 * Les micro-jeux de Rafale. Un mot d'ordre, un geste, deux à trois secondes.
 *
 * Règles communes, pour qu'un run se revoie à l'identique (`lib/enregistrement`) :
 * - tout se tire dans la fabrique, avant le départ ; ensuite l'état ne dépend que des
 *   gestes et de `t`, le temps écoulé depuis le début du micro-jeu ;
 * - ce qui se décide à un instant (un choc, une chute) se décide dans `pas` d'après
 *   cet instant calculé d'avance, jamais d'après l'image où l'on s'en aperçoit ;
 * - le dessin n'a pas de cible : les gestes arrivent en coordonnées de la scène
 *   (160×110). Lui se peint au double (320×220), objets de `objets.ts`, lieux de `decors.ts`.
 *
 * La liste est tirée au sort chaque jour : en ajouter, en ôter ou en déplacer un
 * change les Rafales passées.
 */
import { LOOK_DEFAUT, planche } from '../../lib/compagnon';
import { AXE, SEMELLE, type Pose } from '../../lib/grille';
import { dit } from '../../lib/langue';
import { ENCRE, ombre, RAMPES as T, type Rampe } from '../../lib/matiere';
import type { BruitJeu } from '../../lib/bruitages';
import { pick, shuffle, type RNG } from '../../lib/rng';
import { HP, LP, lueur, poseDecor, SOLP } from './decors';
import * as O from './objets';

export const [L, H] = [160, 110];
type Ctx = CanvasRenderingContext2D;

export type Issue = 'gagne' | 'perdu';
type Verdict = Issue | void;
export type Geste = 'bas' | 'bouge' | 'haut';

export interface Micro {
  mot: string;
  /** Ce que vaut le temps écoulé sans rien décider */
  fin: Issue;
  geste?(g: Geste, x: number, y: number, t: number): Verdict;
  /** Ce que le temps seul décide, et l'instant exact où il l'a décidé */
  pas?(t: number): [Issue, number] | void;
  /** `u` : ms depuis le verdict (−1 : en cours) */
  dessine(c: Ctx, t: number, u: number, issue: Issue | null): void;
  /** Bruits prévus d'avance : l'instant (ms), le bruit */
  sons?: [number, BruitJeu][];
  /** Bruits d'après le verdict, comptés depuis lui */
  echo?(issue: Issue): [number, BruitJeu][];
  /** Ce qui bruit en continu à l'instant `t`, et sa hauteur */
  continu?(t: number): [BruitJeu, number] | null;
  /** On guette : la musique se retire */
  calme?: boolean;
  /** Le renard joue déjà dans la scène : il ne vient pas saluer au verdict */
  renard?: boolean;
  /** Abscisse (pixels) de ce que le verdict montre : le renard se met de l'autre côté */
  vedette?(): number;
  /** Étapes franchies, quand il y en a (`scripts/rafale-solution.mjs`) */
  etape?(): number;
}

/** `d` : durée accordée (ms) ; `dur` : défi difficile */
type Fabrique = (rng: RNG, d: number, dur: boolean) => Micro;

/* ===== Ce que la page prête aux micro-jeux ===== */

let emet: (b: BruitJeu, k?: number) => void = () => {};
/** Où vont les bruits des gestes : nulle part tant que l'épreuve n'est pas montée. */
export const brancheBruits = (f: typeof emet) => void (emet = f);
/** Temps du décor (ms) : il coule d'un micro-jeu à l'autre, consignes et verdicts compris */
let amb = 0;
export const regleAmbiance = (ms: number) => void (amb = ms);

/* ===== Dessin ===== */

/** Pose un dessin, centré en (x, y) */
function pose(c: Ctx, s: HTMLCanvasElement, x: number, y: number, miroir = false) {
  const [a, b] = [Math.round(x - s.width / 2), Math.round(y - s.height / 2)];
  if (!miroir) return c.drawImage(s, a, b);
  c.save();
  c.translate(a + s.width, b);
  c.scale(-1, 1);
  c.drawImage(s, 0, 0);
  c.restore();
}
const px = (c: Ctx, teinte: string, x: number, y: number, l = 1, h = 1) => {
  c.fillStyle = teinte;
  c.fillRect(Math.round(x), Math.round(y), Math.round(l), Math.round(h));
};
const boule = (c: Ctx, teinte: string, x: number, y: number, r: number) => {
  for (let j = -r; j <= r; j++) px(c, teinte, x - Math.sqrt(r * r - j * j), y + j, 2 * Math.sqrt(r * r - j * j));
};
/** Une ombre au sol, en ovale */
function ombreSol(c: Ctx, x: number, y: number, l: number, force = 0.4) {
  for (let j = -3; j <= 3; j++) px(c, `rgba(12,8,24,${force})`, x - l * Math.sqrt(1 - (j / 3.6) ** 2), y + j, 2 * l * Math.sqrt(1 - (j / 3.6) ** 2));
}
const ECLATS = ['#fff3b4', '#fbd35a', '#ffa3b0', '#7fc0e8', '#c8e68a'];
/** Une gerbe d'éclats après une réussite : ils jaillissent, tournent et retombent */
function gerbe(c: Ctx, x: number, y: number, u: number, n = 16) {
  if (u < 0 || u > 700) return;
  const v = u / 1000;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + i * 0.7;
    const f = 120 + ((i * 37) % 90);
    const [a1, b1] = [x + Math.cos(a) * (10 + f * v * (1.5 - v)), y + Math.sin(a) * (10 + f * v) - 70 * v + 420 * v * v];
    const s = u < 180 ? 5 : u < 420 ? 4 : 2;
    const l = Math.max(1, Math.round(Math.abs(Math.cos(u / 60 + i)) * s));
    px(c, ENCRE, a1 - l / 2 - 1, b1 - s / 2 - 1, l + 2, s + 2);
    px(c, ECLATS[i % 5], a1 - l / 2, b1 - s / 2, l, s);
  }
}
/** Un nuage de poussière au ras du sol */
function poussiere(c: Ctx, x: number, y: number, u: number, l = 26, teinte = '#f3e2c4') {
  if (u < 0 || u > 380) return;
  const v = u / 380;
  for (let i = 0; i < 10; i++) {
    const s = Math.round((3 + (i % 3) * 2) * (1 - v)) + 1;
    const cote = i % 2 ? 1 : -1;
    px(c, teinte, x + cote * (l * 0.5 + v * l * (0.4 + (i % 5) * 0.2)) - s / 2, y - Math.sin(v * 2.4) * (3 + (i % 4) * 4) - s / 2, s, s);
  }
}
/** Tremblement de ce qui vient de rater */
const secoue = (u: number) => (u < 0 || u > 300 ? 0 : Math.round(Math.sin(u / 16) * 5 * (1 - u / 300)));
/** Retombée élastique : dépasse un peu, puis se cale (de 0 à 1) */
const rebond = (v: number) => (v >= 1 ? 1 : v <= 0 ? 0 : 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2);
/** Le renard vient voir ce qu'on a fait, au coin de la scène. */
export function salut(c: Ctx, u: number, issue: Issue, ailleurs?: number) {
  const v = rebond(u / 190);
  const saute = issue === 'gagne' ? Math.abs(Math.sin(u / 95)) * 5 : 0;
  const p: Pose = { type: 'couche', tete: 1, regard: issue === 'gagne' ? 'rit' : 'pleure', queue: Math.floor(u / 60) % 12, souffle: 0, oreille: issue === 'perdu' };
  const y = Math.round(HP - 76 * v - saute);
  if (ailleurs === undefined || ailleurs < 190) return c.drawImage(planche(p, LOOK_DEFAUT), LP - 84, y);
  // ce qu'il faut voir est à droite : il vient par la gauche
  c.save();
  c.translate(84, y);
  c.scale(-1, 1);
  c.drawImage(planche(p, LOOK_DEFAUT), 0, 0);
  c.restore();
}
/** Le renard, pattes posées en (x, y) */
function renard(c: Ctx, p: Pose, x: number, y: number, saut = 0) {
  ombreSol(c, x, y, saut ? 20 : 26, saut ? 0.25 : 0.4);
  c.drawImage(planche(p, LOOK_DEFAUT), Math.round(x - AXE), Math.round(y - SEMELLE - saut));
}
const court = (t: number): Pose => ({ type: 'court', f: Math.floor(t / 70) % 8 });
const APLATI: Pose = { type: 'aplati', f: 0 };
const assis = (regard: 'ouvert' | 'rit' | 'surpris', t = 0): Pose => ({ type: 'couche', tete: 1, regard, queue: Math.floor(t / 160) % 12, souffle: Math.floor(t / 500) % 2, oreille: false });
/** La chaussée, où passent les pattes */
const PIED = SOLP + 9;

const pres = (x: number, y: number, a: number, b: number, r: number) => Math.hypot(x - a, y - b) <= r;
const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const entre = (rng: RNG, a: number, b: number) => a + rng() * (b - a);
const doux = (v: number) => ((v = borne(v, 0, 1)), v * v * (3 - 2 * v));

/* ===== Les micro-jeux ===== */

const etoileFilante: Fabrique = (rng, d, dur) => {
  const [a, b, p, q] = [entre(rng, 3.4, 4.6) / d, entre(rng, 4.6, 6) / d, rng() * 6.28, rng() * 6.28];
  const ou = (t: number) => [80 + 60 * Math.sin(a * t + p), 46 + 28 * Math.sin(b * t + q)] as const;
  let prise = 0;
  return {
    mot: dit('Attrapez !', 'Catch it!'),
    fin: 'perdu',
    geste(g, x, y, t) {
      if (g !== 'bas' || !pres(x, y, ...ou(t), dur ? 14 : 17)) return;
      prise = t;
      emet('tinte');
      return 'gagne';
    },
    dessine(c, t, u, issue) {
      // manquée, elle file hors du ciel
      const [x, y] = issue === 'perdu' ? [ou(t)[0] + (u / 9) * 1.3, ou(t)[1] - u / 9] : ou(issue === 'gagne' ? prise : t);
      poseDecor(c, 'lac/nuit', amb);
      if (issue !== 'gagne')
        for (let i = 26; i > 0; i--) {
          const [a1, b1] = issue ? [x - i * 1.1, y + i * 0.9] : ou(t - i * 11);
          const s = Math.max(1, 7 - i / 4);
          px(c, i > 16 ? '#8a4a1e' : i > 8 ? '#eaa92c' : '#fff3b4', a1 * 2 - s / 2 + Math.sin(i * 3) * 2, b1 * 2 - s / 2 + Math.cos(i * 5) * 2, s, s);
        }
      lueur(c, x * 2, y * 2, issue === 'gagne' ? 46 : 32, '#fbd35a', 0.5);
      pose(c, O.etoile(issue === 'gagne' ? 17 + Math.round(11 * rebond(u / 160)) : 17), x * 2, y * 2);
      gerbe(c, x * 2, y * 2, issue === 'gagne' ? u : -1, 20);
    },
  };
};

const bougies: Fabrique = (rng, _d, dur) => {
  const n = dur ? 6 : 4;
  const b = Array.from({ length: n }, (_, i) => ({
    x: Math.round(((i + 0.5) * L) / n), y: Math.round(entre(rng, 34, 64)), eteinte: -1,
  }));
  return {
    mot: dit('Éteignez !', 'Put them out!'),
    fin: 'perdu',
    geste(g, x, y, t) {
      if (g === 'haut') return;
      for (const c of b) if (c.eteinte < 0 && Math.abs(x - c.x) < Math.min(15, L / n / 2) && Math.abs(y - c.y + 4) < 19) {
        c.eteinte = t;
        emet('pfff');
      }
      if (b.every((c) => c.eteinte >= 0)) return 'gagne';
    },
    dessine(c, t, u) {
      poseDecor(c, 'grotte', amb);
      const allumees = b.filter((k) => k.eteinte < 0).length;
      px(c, `rgba(10,6,24,${0.46 * (1 - allumees / n)})`, 0, 0, LP, HP);
      for (const [i, k] of b.entries()) {
        const [x, y] = [k.x * 2, k.y * 2];
        if (k.eteinte < 0) lueur(c, x, y - 8, 40 + (Math.floor(amb / 110 + i) % 3), '#ff9a4a', 0.46);
        const s = O.bougie(SOLP + 12 - y - 6);
        c.drawImage(s, x - 20, y + 4);
        if (k.eteinte < 0) {
          // raté : elles se redressent, moqueuses
          const h = u >= 0 ? 36 + Math.round(16 * rebond(u / 200)) : 36;
          c.drawImage(O.poseFlamme(amb, i), x - 13, y + 8 - h, 26, h);
        }
        else {
          const v = t + Math.max(0, u) - k.eteinte;
          for (let j = 0; j < 7; j++) px(c, `rgba(214,208,226,${Math.max(0, 0.7 - j * 0.08 - v / 1400)})`, x + Math.sin(j * 0.9 + v / 120) * (2 + j), y - j * 5 - v / 40, 3, 4);
        }
      }
    },
  };
};

const corde: Fabrique = (rng) => {
  const x0 = Math.round(entre(rng, 45, 115));
  let avant: [number, number] | null = null;
  let hauteur = 30;
  return {
    mot: dit('Coupez !', 'Cut it!'),
    fin: 'perdu',
    echo: (v) => (v === 'gagne' ? [[165, 'coffre']] : []),
    geste(g, x, y) {
      if (g === 'haut') return void (avant = null);
      if (g === 'bouge' && avant) {
        const [a, b] = avant;
        if (a !== x && (a - x0) * (x - x0) <= 0) {
          const c = b + ((y - b) * (x0 - a)) / (x - a);
          if (c < 62) {
            hauteur = borne(c, 6, 58);
            emet('tranche');
            return 'gagne';
          }
        }
      }
      avant = [x, y];
    },
    dessine(c, _t, v, issue) {
      poseDecor(c, 'moulins/soir', amb);
      const u = issue === 'gagne' ? v : -1;
      // manquée, la charge se balance, bien accrochée
      const x = x0 * 2 + (issue === 'perdu' ? Math.round(Math.sin(v / 55) * 6) : 0);
      const haut = 122;
      const chute = u < 0 ? 0 : Math.min(PIED - haut - 42, (u / 20) ** 2 * 0.4);
      const s = O.corde();
      ombreSol(c, x, PIED, 16 + chute * 0.2, 0.35);
      if (u < 0) c.drawImage(s, 0, 0, 8, haut + 2, x - 4, 8, 8, haut - 6);
      else {
        c.drawImage(s, 0, 0, 8, hauteur * 2, x - 4, 8, 8, hauteur * 2 - 8);
        for (const k of [-3, 0, 3]) px(c, '#d4ae74', x + k, hauteur * 2, 1, 4 + Math.abs(k));
        c.drawImage(s, 0, 40, 8, haut - hauteur * 2, x - 4, hauteur * 2 + chute + 4, 8, haut - hauteur * 2);
      }
      const pose1 = u - 165;
      pose(c, O.coffre(), x, haut + 20 + chute - (pose1 > 0 ? Math.abs(Math.sin(pose1 / 45)) * Math.max(0, 7 - pose1 / 22) : 0));
      poussiere(c, x, PIED, pose1, 34);
      gerbe(c, x, haut + 40, pose1);
      // la poutre où pend la corde
      const p = O.caisse();
      for (let k = 0; k < LP; k += 48) c.drawImage(p, 2, 2, 48, 8, k, 0, 48, 10);
      px(c, ENCRE, 0, 10, LP);
      if (u < 0) for (let k = 0; k < 9; k++) if ((k + Math.floor(amb / 90)) % 3) px(c, '#fffbe2', x - 44 + k * 10, 66 - k * 1.6, 6, 2);
      if (u >= 0 && u < 160) for (let k = 0; k < 40; k++) px(c, k % 2 ? '#ffffff' : '#c8f0ff', x - 60 + k * 3, hauteur * 2 + 8 - k * 0.5, 3, 2);
    },
  };
};

const esquive: Fabrique = (rng, d) => {
  const col = [27, 80, 133];
  let place = 1;
  const sur1 = pick(rng, [0, 2]);
  const sur2 = pick(rng, [0, 1, 2].filter((c) => c !== sur1));
  const vagues = [
    { t: d * 0.55, sur: sur1 },
    { t: d * 0.92, sur: sur2 },
  ];
  let passees = 0;
  const bouge = { de: 1, t: -999 };
  return {
    mot: dit('Esquivez !', 'Dodge!'),
    fin: 'gagne',
    renard: true,
    sons: [[vagues[0].t - 420, 'siffle'], [vagues[0].t, 'fracas'], [vagues[1].t - 420, 'siffle']],
    echo: () => [[0, 'fracas']],
    geste(g, x, _y, t) {
      if (g === 'haut') return;
      const c = borne(Math.floor((x / L) * 3), 0, 2);
      if (c === place) return;
      Object.assign(bouge, { de: place, t });
      place = c;
      emet('pas');
    },
    pas(t) {
      while (passees < 2 && t >= vagues[passees].t) {
        const v = vagues[passees++];
        if (v.sur !== place) return ['perdu', v.t];
        if (passees === 2) return ['gagne', v.t];
      }
    },
    dessine(c, t, u, issue) {
      const e = borne((t - bouge.t) / 90, 0, 1);
      const x = 2 * (col[bouge.de] + (col[place] - col[bouge.de]) * e);
      const tt = t + Math.max(0, u);
      poseDecor(c, 'braise/nuit', amb);
      renard(c, issue === 'perdu' ? APLATI : e < 1 ? court(t) : assis(u >= 0 ? 'rit' : 'surpris', amb), x, PIED, u >= 0 && issue === 'gagne' ? Math.abs(Math.sin(u / 95)) * 10 : 0);
      for (const [i, v] of vagues.entries())
        for (const [k, a] of col.entries()) {
          if (k === v.sur) continue;
          const f = (v.t - tt) / (d * 0.5); // 1 : tout en haut, 0 : au sol
          if (f > 1.15) continue;
          if (f > 0) {
            ombreSol(c, a * 2, PIED, 28 * (1 - f * 0.7), 0.5 * (1 - f * 0.6));
            const y = PIED - 22 - f * 200;
            for (let j = 1; j < 9; j++) px(c, ['#ffd86a', '#ff8a2a', '#c0402a'][Math.floor(j / 3)] ?? '#c0402a', a * 2 - 14 + ((j * 13) % 28), y - 18 - j * 7, 5 - j / 3, 6);
            pose(c, O.rocher((i * 3 + k) % 3), a * 2, y);
          } else if (tt < v.t + 260) {
            const w = tt - v.t;
            for (let j = 0; j < 9; j++) px(c, T.pierre[2 + (j % 4)], a * 2 - 26 + j * 6.5 + (j - 4) * (w / 30), PIED - 10 - Math.sin((w / 260) * 3.1) * (12 + ((j * 7) % 14)), 7, 6);
          }
        }
    },
  };
};

const saut: Fabrique = (rng, d, dur) => {
  const X = 88;
  const EN_AIR = 620;
  const chocs = dur ? [d * entre(rng, 0.42, 0.5), d * 0.96] : [d * entre(rng, 0.55, 0.85)];
  let passes = 0;
  let depart = -9999;
  let arret = -1; // où s'arrête la course quand on trébuche
  return {
    mot: dit('Sautez !', 'Jump!'),
    fin: 'gagne',
    renard: true,
    echo: (v) => (v === 'perdu' ? [[0, 'coffre']] : []),
    continu: (t) => (t - depart > EN_AIR ? ['pas', 1] : null),
    geste(g, _x, _y, t) {
      if (g !== 'bas' || t - depart <= EN_AIR) return;
      depart = t;
      emet('bond');
    },
    pas(t) {
      while (passes < chocs.length && t >= chocs[passes]) {
        const c = chocs[passes++];
        if (c - depart < 80 || c - depart > EN_AIR - 80) return ['perdu', c];
        if (passes === chocs.length) return ['gagne', c];
      }
    },
    dessine(c, t, u, issue) {
      const tt = t + (issue === 'perdu' ? 0 : Math.max(0, u));
      const s = (tt - depart) / EN_AIR;
      const haut = s > 0 && s < 1 ? 4 * s * (1 - s) * 66 : 0;
      if (issue === 'perdu' && arret < 0) arret = amb;
      const course = (arret < 0 ? amb : arret) * 0.26;
      poseDecor(c, 'iles/aurore', amb, course);
      // le sol défile : des touffes et des cailloux
      for (let i = 0; i < 9; i++) {
        const a = ((((i * 47 - course) % 340) + 340) % 340) - 10;
        px(c, i % 3 ? '#a890b8' : '#fff8e0', a, PIED + 6 + ((i * 5) % 9), 6 - (i % 3), 2);
      }
      for (const k of chocs) {
        const x = X + 30 + (k - tt) * 0.26;
        if (x > 350 || x < -30) continue;
        ombreSol(c, x, PIED + 2, 18);
        pose(c, O.buche(((Math.floor((k - tt) / 45) % 12) + 12) % 12), x, PIED - 16);
      }
      renard(c, issue === 'perdu' ? APLATI : court(haut ? 140 : amb), X, PIED, issue === 'perdu' ? 0 : haut);
      poussiere(c, X - 8, PIED + 1, haut || issue === 'perdu' ? -1 : tt - depart - EN_AIR, 24, '#fff4f8');
      if (issue === 'perdu') poussiere(c, X + 20, PIED, u, 34, '#fff4f8');
      if (!haut && issue !== 'perdu') for (let i = 0; i < 4; i++) px(c, '#fff4f8', X - 34 - i * 7 - ((amb / 14 + i * 5) % 9), PIED - 1 - ((i * 3) % 5), 4 - i / 2, 3);
    },
  };
};

const curseur: Fabrique = (rng, d, dur) => {
  const large = dur ? 24 : 32;
  const zone = entre(rng, 42, 142 - large);
  const periode = d * (dur ? 0.62 : 0.72);
  const ou = (t: number) => {
    const p = (t / periode) % 1;
    return 15 + 130 * (p < 0.5 ? 2 * p : 2 - 2 * p);
  };
  return {
    mot: dit('Dans le vert !', 'Stop on green!'),
    fin: 'perdu',
    geste(g, _x, _y, t) {
      if (g !== 'bas') return;
      const x = ou(t);
      emet('cran');
      return x >= zone - 1 && x <= zone + large + 1 ? 'gagne' : 'perdu';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'machine', amb);
      c.save();
      if (issue === 'perdu') c.translate(secoue(u), 0);
      pose(c, O.cadreJauge(), 160, 108);
      for (let k = 0; k < 14; k++) px(c, k % 2 ? '#4a6072' : '#7c98a6', 30 + k * 20, 100, 1, 16);
      c.drawImage(O.zoneVerte(large * 2), Math.round(zone * 2), 96);
      if (issue) px(c, issue === 'gagne' ? '#eaffb088' : '#ff5a4a66', 28, 96, 264, 24);
      px(c, '#ffffff22', 28, 96, 264, 5);
      pose(c, O.aiguille(), ou(t) * 2, 108);
      c.restore();
      gerbe(c, ou(t) * 2, 108, issue === 'gagne' ? u : -1);
    },
  };
};

const ballon: Fabrique = (_rng, _d, dur) => {
  const n = dur ? 8 : 7;
  let coups = 0;
  let dernier = -999;
  return {
    mot: dit('Gonflez !', 'Pump it up!'),
    fin: 'perdu',
    echo: (v) => [[40, v === 'gagne' ? 'envol' : 'degonfle']],
    geste(g, _x, _y, t) {
      if (g !== 'bas') return;
      dernier = t;
      emet('pompe', 1 + coups * 0.11);
      if (++coups >= n) return 'gagne';
    },
    dessine(c, t, u, issue) {
      const p = t - dernier;
      const bas = u >= 0 && p > 0 ? 0 : p < 50 ? (p / 50) * 22 : Math.max(0, 22 - ((p - 50) / 90) * 22);
      // il gonfle d'un coup, puis se tend ; raté, il se vide
      const plein = issue === 'perdu' ? Math.max(0, coups * (1 - u / 420)) : coups - 1 + rebond(Math.min(1, p / 130));
      const r = Math.round(11 + (Math.max(0, plein) / n) * 33);
      poseDecor(c, 'moulins/jour', amb);
      ombreSol(c, 78, PIED + 4, 32);
      // le tuyau, de la pompe au ballon
      for (const [e, teinte] of [[7, ENCRE], [5, '#33394e'], [2, '#7c8a9e']] as const)
        for (let k = 0; k <= 60; k++) {
          const v = k / 60;
          px(c, teinte, 96 + v * 118 - e / 2, PIED - 4 + Math.sin(v * Math.PI) * 14 - v * v * 14 - e / 2, e, e);
        }
      c.drawImage(O.poignee(), 50, Math.round(70 + bas));
      c.drawImage(O.pompe(), 50, PIED - 74);
      const s = O.ballon(r);
      const vole = issue === 'gagne' ? (u / 14) ** 1.25 : 0;
      c.drawImage(s, Math.round(214 - s.width / 2 + (issue === 'perdu' ? Math.sin(u / 34) * 26 * Math.min(1, u / 200) : Math.sin((amb + u) / 300) * 2)), Math.round(PIED - 20 - s.height - vole - (issue === 'perdu' ? Math.abs(Math.sin(u / 70)) * 40 : 0)));
      gerbe(c, 214, 120, issue === 'gagne' ? u : -1);
    },
  };
};

const TEINTES_CHAMP: [Rampe, string][] = [[T.rouge, 'r'], [T.violet, 'v'], [T.cuivre, 'c'], [T.bleu, 'b'], [T.rose, 'p']];
const plusGrand: Fabrique = (rng, _d, dur) => {
  const n = dur ? 5 : 4;
  const GRAND = dur ? 1.8 : 2.1;
  const tailles = shuffle(rng, [GRAND, GRAND * 0.8, GRAND * 0.7, GRAND * 0.58, GRAND * 0.48].slice(0, n));
  const teintes = shuffle(rng, TEINTES_CHAMP);
  let choisi = -1;
  return {
    mot: dit('Le plus grand !', 'The biggest!'),
    fin: 'perdu',
    vedette: () => ((tailles.indexOf(GRAND) + 0.5) * LP) / n,
    geste(g, x) {
      if (g !== 'bas') return;
      choisi = borne(Math.floor((x / L) * n), 0, n - 1);
      emet('hop');
      return tailles[choisi] === GRAND ? 'gagne' : 'perdu';
    },
    dessine(c, _t, u, issue) {
      poseDecor(c, 'citadelle/soir', amb);
      for (const [i, k] of tailles.entries()) {
        const s = O.champignon(k, ...teintes[i]);
        const x = ((i + 0.5) * LP) / n;
        ombreSol(c, x, PIED + 2, 12 * k);
        // réussi, il bondit ; raté, il se tasse et le vrai se montre
        const saute = (issue === 'gagne' && i === choisi) || (issue === 'perdu' && k === GRAND) ? Math.abs(Math.sin(Math.min(1, u / 300) * Math.PI)) * 14 : 0;
        const tasse = issue === 'perdu' && i === choisi ? 1 - 0.45 * rebond(u / 150) : 1 + Math.sin(amb / 260 + i * 2) * 0.015;
        const h = Math.round(s.height * tasse);
        c.drawImage(s, Math.round(x - s.width / 2), Math.round(PIED + 4 - h - saute), s.width, h);
      }
      if (issue === 'gagne') gerbe(c, ((choisi + 0.5) * LP) / n, 120, u);
    },
  };
};

const INTRUS: ((R: Rampe, nom: string) => HTMLCanvasElement)[] = [O.theiere, O.poisson, (R, n) => O.cle('ronde', R, n)];
const intrus: Fabrique = (rng, _d, dur) => {
  const [cols, ligs] = dur ? [5, 3] : [4, 2];
  const objet = INTRUS[Math.floor(rng() * (dur ? 2 : 3))];
  const [R, nom] = pick(rng, [[T.bleu, 'b'], [T.cuivre, 'c'], [T.rose, 'p'], [T.or, 'o']] as [Rampe, string][]);
  const seul = Math.floor(rng() * cols * ligs);
  const sens = rng() < 0.5;
  let choisi = -1;
  const place = (i: number) => [((i % cols) + 0.5) * (L / cols), 5 + (Math.floor(i / cols) + 0.5) * (100 / ligs)] as const;
  return {
    mot: dit('L’intrus !', 'Odd one out!'),
    fin: 'perdu',
    vedette: () => place(seul)[0] * 2,
    geste(g, x, y) {
      if (g !== 'bas') return;
      choisi = borne(Math.floor((x / L) * cols), 0, cols - 1) + cols * borne(Math.floor(((y - 5) / 100) * ligs), 0, ligs - 1);
      emet('choisit');
      return choisi === seul ? 'gagne' : 'perdu';
    },
    dessine(c, _t, u) {
      poseDecor(c, 'atelier', amb);
      const [l, h] = [LP / cols - 10, 200 / ligs - 8];
      for (let i = 0; i < cols * ligs; i++) {
        const [x, y] = place(i);
        pose(c, O.niche(u >= 0 && i === seul ? 'bon' : i === choisi ? 'faux' : 'neutre', Math.round(l), Math.round(h)), x * 2, y * 2);
        const s = objet(R, nom);
        const saute = u >= 0 && i === seul ? Math.abs(Math.sin(u / 90)) * Math.max(0, 9 - u / 60) : 0;
        ombreSol(c, x * 2, y * 2 + h / 2 - 9, 20, 0.35);
        pose(c, s, x * 2 + (i === choisi && i !== seul ? secoue(u) : 0), y * 2 + 2 - saute, (i === seul) !== sens);
      }
    },
  };
};

const pomme: Fabrique = (rng, d, dur) => {
  const chute = d * 0.86;
  const x0 = entre(rng, 20, 140);
  const derive = dur ? entre(rng, 25, 45) * (x0 > 80 ? -1 : 1) : 0;
  const ou = (t: number) => x0 + derive * Math.min(1, t / chute);
  let panier = x0 + derive > 80 ? 28 : 132;
  return {
    mot: dit('Rattrapez !', 'Catch the apple!'),
    fin: 'perdu',
    vedette: () => ou(chute) * 2,
    sons: [[60, 'pas'], [chute - 430, 'siffle']],
    echo: (v) => [[0, v === 'gagne' ? 'croque' : 'rate']],
    geste(g, x) {
      if (g !== 'haut') panier = borne(x, 16, L - 16);
    },
    pas(t) {
      if (t >= chute) return [Math.abs(ou(chute) - panier) < 19 ? 'gagne' : 'perdu', chute];
    },
    dessine(c, t, u, issue) {
      const p = Math.min(1, t / chute);
      const x = ou(t) * 2;
      poseDecor(c, 'aube/jour', amb);
      ombreSol(c, panier * 2, PIED + 4, 36);
      ombreSol(c, x, PIED + 4, 6 + p * 8, 0.3);
      const y = issue === 'perdu' ? PIED - 14 - Math.abs(Math.sin(u / 110)) * Math.max(0, 16 - u / 25) : 46 + 104 * p * p + (issue ? Math.min(16, u / 8) : 0);
      pose(c, O.pomme(), x, y);
      for (let k = 1; k < 5 && !issue && p > 0.1; k++) px(c, '#fffbe2aa', x - 12 + k * 5, y - 22 - ((k * 7) % 11) - p * 8, 1, 6 + p * 8);
      // devant la pomme : elle tombe dedans
      const s = O.panier();
      const creux = issue === 'gagne' ? Math.sin(Math.min(1, u / 180) * Math.PI) * 6 : 0;
      c.drawImage(s, Math.round(panier * 2 - s.width / 2 - creux / 2), Math.round(PIED + 6 - s.height + creux), Math.round(s.width + creux), Math.round(s.height - creux));
      if (issue === 'perdu') poussiere(c, x, PIED, u, 18);
      c.drawImage(O.cime(), 0, -8);
      gerbe(c, x, 150, issue === 'gagne' ? u : -1);
    },
  };
};

const branche: Fabrique = (rng, _d, dur) => {
  const [mx, my] = [128, Math.round(entre(rng, 30, 74))];
  let [x, y] = [34, Math.round(my > 50 ? entre(rng, 22, 40) : entre(rng, 62, 80))];
  let tenue = false;
  const R2 = dur ? 10 : 14;
  return {
    mot: dit('Branchez !', 'Plug it in!'),
    fin: 'perdu',
    geste(g, a, b) {
      if (g === 'haut') return void (tenue = false);
      if (g === 'bas' && (tenue = pres(a, b, x, y, 24))) emet('choisit');
      if (!tenue) return;
      [x, y] = [borne(a, 8, 116), borne(b, 8, H - 8)];
      if (pres(a, b, mx - 16, my, R2) || (a > mx - 16 && Math.abs(b - my) < R2)) {
        [x, y] = [mx - 13, my];
        emet('prise');
        return 'gagne';
      }
    },
    dessine(c, _t, u, issue) {
      // l'ampoule hésite avant de tenir
      const oui = issue === 'gagne' && (u > 170 || Math.floor(u / 34) % 2 === 1);
      poseDecor(c, 'atelier', amb);
      pose(c, O.applique(oui), mx * 2, my * 2);
      // le fil : une courbe qui pend
      const [a, b] = [x * 2 - 22, y * 2];
      for (const [e, teinte] of [[8, ENCRE], [6, '#242b52'], [2, '#7fc0e8']] as const)
        for (let k = 0; k <= 90; k++) {
          const v = k / 90;
          const [m, n] = [1 - v, v];
          px(c, teinte, m * m * -8 + 2 * m * n * (a - 46) + n * n * a - e / 2, m * m * 206 + 2 * m * n * (b + 34) + n * n * b - e / 2, e, e);
        }
      pose(c, O.prise(), x * 2, y * 2);
      px(c, ENCRE, 159, 0, 2, 18);
      if (!oui) px(c, 'rgba(10,8,28,.42)', 0, 0, LP, HP);
      else lueur(c, 160, 38, 90, '#ffe9a0', 0.34);
      c.save();
      c.translate(160 + Math.round(Math.sin(amb / 420) * 1.4), 46);
      c.scale(1, -1);
      pose(c, O.ampoule(oui), 0, 0);
      c.restore();
      if (!oui) pose(c, O.prise(), x * 2, y * 2);
      if (issue === 'gagne' && u < 240) for (let k = 0; k < 8; k++) px(c, k % 2 ? '#fffbe2' : '#7fc0e8', mx * 2 - 34 + Math.cos(k * 0.8) * (u / 5 + 8), my * 2 + Math.sin(k * 0.8) * (u / 5 + 8), 3, 3);
    },
  };
};

const combien: Fabrique = (rng, _d, dur) => {
  const n = dur ? 5 + Math.floor(rng() * 4) : 3 + Math.floor(rng() * 4);
  const debut = n - Math.floor(rng() * 3);
  const choix = [debut, debut + 1, debut + 2];
  const cases = shuffle(rng, Array.from({ length: 12 }, (_, i) => i)).slice(0, n);
  const p = cases.map((c) => [20 + (c % 6) * 24 + entre(rng, -4, 4), 18 + Math.floor(c / 6) * 28 + entre(rng, -5, 5), Math.floor(rng() * 4)] as const);
  const bx = [36, 80, 124];
  let choisi = -1;
  return {
    mot: dit('Combien ?', 'How many?'),
    fin: 'perdu',
    vedette: () => bx[choix.indexOf(n)] * 2,
    geste(g, x, y) {
      if (g !== 'bas' || y < 64) return;
      choisi = borne(Math.floor((x - 14) / 44), 0, 2);
      emet('choisit');
      return choix[choisi] === n ? 'gagne' : 'perdu';
    },
    dessine(c, _t, u) {
      poseDecor(c, 'velours', amb);
      for (const [i, [x, y, k]] of p.entries()) {
        ombreSol(c, x * 2 + 3, y * 2 + 11, 11, 0.5);
        // la réponse donnée, on les recompte : elles sautillent l'une après l'autre
        pose(c, O.gemme(k), x * 2, y * 2 - (u >= 0 ? Math.max(0, Math.sin((u - i * 38) / 40)) * (u - i * 38 < 126 && u > i * 38 ? 9 : 0) : 0));
        if (Math.floor(amb / 90 + i * 5) % 14 === 0) { px(c, '#ffffff', x * 2 - 8, y * 2 - 9, 7, 1); px(c, '#ffffff', x * 2 - 5, y * 2 - 12, 1, 7); }
      }
      for (const [i, x] of bx.entries()) {
        const e = u >= 0 && choix[i] === n ? 'bon' : i === choisi ? 'faux' : 'neutre';
        px(c, 'rgba(6,4,20,.5)', x * 2 - 34, 152, 76, 54);
        pose(c, O.plaque(choix[i], e), x * 2 + (e === 'faux' ? secoue(u) : 0), 172 + (i === choisi ? 3 : 0));
      }
    },
  };
};

const ordre: Fabrique = (rng, _d, dur) => {
  const n = dur ? 5 : 4;
  const cases = shuffle(rng, [0, 1, 2, 3, 4, 5]).slice(0, n);
  const p = cases.map((c) => [28 + (c % 3) * 52 + entre(rng, -8, 8), 30 + Math.floor(c / 3) * 50 + entre(rng, -7, 7)] as const);
  let fait = 0;
  let faux = -1;
  let dernier = -999;
  return {
    mot: dit('Dans l’ordre !', 'In order!'),
    fin: 'perdu',
    vedette: () => p[n - 1][0] * 2,
    etape: () => fait,
    geste(g, x, y, t) {
      if (g !== 'bas') return;
      const i = p.findIndex(([a, b]) => pres(x, y, a, b, 19));
      if (i < 0 || i < fait) return;
      if (i > fait) {
        faux = i;
        return 'perdu';
      }
      dernier = t;
      emet('dalle', [1, 1.122, 1.26, 1.498, 2][fait]);
      if (++fait === n) return 'gagne';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'grotte', amb);
      for (const [i, [x, y]] of p.entries()) {
        const bas = i < fait ? (i === fait - 1 ? Math.round(4 + 4 * Math.max(0, 1 - (t + Math.max(0, u) - dernier) / 110)) : 4) : 0;
        px(c, 'rgba(6,4,16,.55)', x * 2 - 26, y * 2 - 18, 58, 52);
        if (bas) lueur(c, x * 2, y * 2, 42, '#86c05a', 0.32);
        pose(c, O.dalle(i + 1, i < fait), x * 2 + (i === faux ? secoue(u) : 0), y * 2 + bas);
        if (i === faux) lueur(c, x * 2, y * 2, 40, '#ff5a4a', 0.4);
      }
      if (issue === 'gagne') gerbe(c, p[n - 1][0] * 2, p[n - 1][1] * 2, u);
    },
  };
};

const cles: Fabrique = (rng) => {
  const formes = shuffle<O.FormeCle>(rng, ['ronde', 'carree', 'pointue']);
  const teintes = shuffle(rng, [[T.rouge, 'r'], [T.bleu, 'b'], [T.or, 'o']] as [Rampe, string][]);
  const bonne = Math.floor(rng() * 3);
  let choisie = -1;
  return {
    mot: dit('La bonne clé !', 'The right key!'),
    fin: 'perdu',
    vedette: () => 54 + bonne * 106,
    echo: (v) => (v === 'gagne' ? [[110, 'serrure']] : []),
    geste(g, x, y) {
      if (g !== 'bas' || y < 60) return;
      choisie = borne(Math.floor((x / L) * 3), 0, 2);
      emet('choisit');
      return choisie === bonne ? 'gagne' : 'perdu';
    },
    dessine(c, _t, u, issue) {
      poseDecor(c, 'table', amb);
      px(c, 'rgba(20,8,12,.4)', 120, 62, 90, 58);
      const ouvert = issue === 'gagne' && u > 230;
      pose(c, O.cadenas(formes[bonne], ...teintes[bonne], ouvert), 160 + (issue === 'perdu' ? secoue(u) : 0), 62 - (ouvert ? Math.max(0, 5 - (u - 230) / 20) : 0));
      for (const [i, f] of formes.entries()) {
        const x = 54 + i * 106;
        // la bonne vole jusqu'à la serrure ; la mauvaise ne fait que trembler
        const v = i === choisie && issue === 'gagne' ? doux(u / 170) : 0;
        if (issue === 'perdu' && i === bonne) lueur(c, x, 160, 44, '#c8e68a', 0.4);
        if (v < 0.5) ombreSol(c, x + 4, 206, 16 * (1 - v), 0.45);
        pose(c, O.cle(f, ...teintes[i]), x + (160 - x) * v + (i === choisie && !v ? secoue(u) : 0), 166 - 62 * v - Math.sin(v * Math.PI) * 14);
      }
      gerbe(c, 160, 70, issue === 'gagne' ? u - 230 : -1);
    },
  };
};

const buee: Fabrique = (rng, _d, dur) => {
  const [C, G] = [16, 11]; // 176 carrés de 10
  const reste = new Set(Array.from({ length: C * G }, (_, i) => i));
  const but = reste.size * (dur ? 0.2 : 0.28);
  const x0 = entre(rng, 110, 210);
  let avant: [number, number] | null = null;
  const passages: [number, number, number, number][] = [];
  let voile: HTMLCanvasElement | null = null;
  let faits = 0;
  return {
    mot: dit('Essuyez !', 'Wipe it!'),
    fin: 'perdu',
    renard: true,
    geste(g, x, y) {
      if (g === 'haut') return void (avant = null);
      const [a, b] = avant ?? [x, y];
      avant = [x, y];
      passages.push([a, b, x, y]);
      if (passages.length % 3 === 1) emet('frotte');
      const l2 = (x - a) ** 2 + (y - b) ** 2;
      for (const i of reste) {
        const [cx, cy] = [(i % C) * 10 + 5, Math.floor(i / C) * 10 + 5];
        const k = l2 ? borne(((cx - a) * (x - a) + (cy - b) * (y - b)) / l2, 0, 1) : 0;
        if (pres(cx, cy, a + (x - a) * k, b + (y - b) * k, 21)) reste.delete(i);
      }
      if (reste.size <= but) return 'gagne';
    },
    dessine(c, _t, u, issue) {
      poseDecor(c, 'givre/jour', amb);
      renard(c, assis(issue === 'gagne' ? 'rit' : 'surpris', amb), x0, PIED, issue === 'gagne' ? Math.abs(Math.sin(u / 95)) * 10 : 0);
      if (!voile) {
        voile = document.createElement('canvas');
        [voile.width, voile.height] = [LP, HP];
        voile.getContext('2d')!.drawImage(O.givre(), 0, 0);
      }
      const v = voile.getContext('2d')!;
      v.globalCompositeOperation = 'destination-out';
      for (; faits < passages.length; faits++) {
        const [a, b, x, y] = passages[faits];
        const n = Math.ceil(Math.hypot(x - a, y - b) / 3) + 1;
        for (let k = 0; k <= n; k++) {
          const [p, q] = [(a + ((x - a) * k) / n) * 2, (b + ((y - b) * k) / n) * 2];
          for (let j = -40; j <= 40; j += 2) {
            const l = Math.round(Math.sqrt(1600 - j * j) / 2) * 2;
            v.fillRect(Math.round((p - l) / 2) * 2, Math.round((q + j) / 2) * 2, l * 2, 2);
          }
        }
      }
      c.globalAlpha = issue === 'gagne' ? Math.max(0, 1 - u / 220) : 1;
      c.drawImage(voile, 0, 0);
      c.globalAlpha = 1;
      c.drawImage(O.chassis(), 0, 0);
    },
  };
};

const interdit: Fabrique = (_rng, d) => {
  let appui = false;
  return {
    mot: dit('Ne touchez à rien !', 'Don’t touch!'),
    fin: 'gagne',
    calme: true,
    sons: [0, 360, 720, 1080, 1440, 1800, 2160].map((k): [number, BruitJeu] => [k + 20, 'alarme']),
    echo: (v) => (v === 'perdu' ? [[60, 'boum']] : []),
    geste(g) {
      if (g !== 'bas') return;
      appui = true;
      emet('cran');
      return 'perdu';
    },
    pas(t) {
      if (t >= d * 0.8) return ['gagne', d * 0.8];
    },
    dessine(c, t, u) {
      const vif = Math.floor(t / 180) % 2 === 0;
      poseDecor(c, 'machine', amb);
      if (vif || appui) lueur(c, 160, 110, 100, appui ? '#ff5a4a' : '#d94a42', appui ? 0.7 : 0.4);
      pose(c, O.pupitre(appui, vif), 160, 128);
      if (appui && u > 60) {
        // boule de feu, puis fumée
        const v = Math.min(1, (u - 60) / 420);
        for (let k = 0; k < 46; k++) {
          const a = k * 2.4;
          const r = (10 + ((k * 29) % 90)) * rebond(Math.min(1, v * 2.2));
          const s = Math.round((15 - (k % 7) * 1.4) * (1 - v * 0.75));
          boule(c, v < 0.25 ? ['#fffbe2', '#ffd86a', '#ff8a2a'][k % 3] : v < 0.55 ? ['#ffd86a', '#ff8a2a', '#c0402a'][k % 3] : ['#54424a', '#372a34', '#c0402a'][k % 3], 160 + Math.cos(a) * r, 92 + Math.sin(a) * r * 0.7 - v * 26, s);
        }
      }
    },
  };
};

const fleche: Fabrique = (rng, _d, dur) => {
  // au défi, deux flèches de suite
  const sens = Array.from({ length: dur ? 2 : 1 }, () => Math.floor(rng() * 4));
  if (dur && sens[1] === sens[0]) sens[1] = (sens[0] + 1) % 4;
  let k = 0;
  let depart: [number, number] | null = null;
  return {
    mot: dit('Glissez !', 'Swipe!'),
    fin: 'perdu',
    etape: () => k,
    geste(g, x, y) {
      if (g === 'haut') return void (depart = null);
      if (g === 'bas') return void (depart = [x, y]);
      if (!depart) return;
      const [dx, dy] = [x - depart[0], y - depart[1]];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      depart = null; // un glisser par flèche
      emet('lance');
      const s = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
      if (s !== sens[k]) return 'perdu';
      if (++k === sens.length) return 'gagne';
    },
    dessine(c, _t, u, issue) {
      const i = Math.min(k, sens.length - 1);
      const s = sens[i];
      // elle prend son élan avant de filer
      const va = issue === 'gagne' ? (u / 26) ** 2 * 1.5 - Math.sin(Math.min(1, u / 80) * Math.PI) * 10 : issue ? 0 : Math.sin(amb / 110) * 7;
      const [a, b] = [[1, 0], [0, 1], [-1, 0], [0, -1]][s];
      poseDecor(c, 'desert/soir', amb);
      if (issue === 'gagne')
        for (let j = 0; j < 12; j++) {
          const k2 = (((j * 7) % 5) - 2) * 9;
          px(c, j % 2 ? '#fff8e0' : '#f6d595', 160 + a * (va - 60 - j * 11) + b * k2, 108 + b * (va - 60 - j * 11) + a * k2, a ? 16 : 3, a ? 3 : 16);
        }
      const e = issue === 'perdu' ? secoue(u) : 0;
      pose(c, O.fleche(s, i ? T.rouge : T.or, i ? 'r' : 'o'), 160 + a * va + e * Math.abs(b), 108 + b * va + e * Math.abs(a));
    },
  };
};

/* ----- Deuxième fournée ----- */

const the: Fabrique = (rng, d) => {
  const debit = d * 0.6; // ms pour remplir à ras bord
  const cible = entre(rng, 0.5, 0.82);
  const TOL = 0.1;
  let verse = -1; // début du filet en cours
  let acquis = 0;
  const niveau = (t: number) => acquis + (verse >= 0 ? (t - verse) / debit : 0);
  return {
    mot: dit('Maintenez pour remplir !', 'Hold to fill!'),
    fin: 'perdu',
    vedette: () => 224,
    // le verre qui se remplit chante de plus en plus haut
    continu: (t) => (verse >= 0 ? ['verse', 1 + niveau(t) * 1.1] : null),
    echo: (v) => (v === 'gagne' ? [[0, 'tinte']] : [[0, 'plouf']]),
    geste(g, _x, _y, t) {
      if (g === 'bas') verse = t;
      if (g !== 'haut' || verse < 0) return;
      acquis = niveau(t);
      verse = -1;
      if (acquis >= cible - TOL) return 'gagne';
    },
    pas(t) {
      if (verse < 0) return;
      const trop = verse + (cible + TOL - acquis) * debit;
      if (t >= trop) return ['perdu', trop];
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'cuisine', amb);
      const n = Math.min(1, niveau(t));
      const [vx, vy] = [176, 74]; // coin du verre
      const fond = vy + 94;
      const h = Math.round(n * 84);
      ombreSol(c, vx + 48, fond + 6, 44);
      for (let y = 0; y < h; y++) {
        const l = 30 + (y / 94) * 8;
        px(c, y > h - 3 ? '#f0b46a' : y > h - 6 ? '#d8883c' : y % 9 === 4 ? '#b0622a' : '#a4562a', vx + 48 - l, fond - y, l * 2);
        px(c, '#e09a52', vx + 48 - l + 5, fond - y, 3);
      }
      if (verse >= 0 && !issue) {
        for (let y = 62; y < fond - h; y++) px(c, (y + Math.floor(amb / 20)) % 9 < 3 ? '#f0b46a' : '#c4742f', 199 + Math.sin(y / 9 + t / 60), y, 5);
        for (let k = 0; k < 5; k++) px(c, '#ffe0a8', 194 + ((k * 7 + Math.floor(t / 30)) % 15), fond - h - 2 - ((k * 5 + Math.floor(t / 25)) % 6), 2, 2);
      }
      c.drawImage(O.verre(), vx, vy);
      // les deux repères
      for (const s of [cible - TOL, cible + TOL]) {
        const y = fond - Math.round(s * 84);
        px(c, ENCRE, vx - 2, y - 1, 100, 4);
        for (let x = 0; x < 98; x += 7) px(c, issue === 'perdu' ? '#ff7a5a' : '#fbd35a', vx - 1 + x, y, 5, 2);
      }
      const penche = verse >= 0 && !issue ? rebond((t - verse) / 120) : 0;
      pose(c, O.verseuse(), 148 + 18 * penche, 34 + 6 * penche + (penche ? 0 : Math.sin(amb / 260) * 1.5));
      if (issue === 'perdu' && n > cible) for (let k = 0; k < 10; k++) px(c, '#c4742f', vx + 4 + k * 9, fond - 84 + ((u / 6 + k * 13) % 90), 3, 5);
      gerbe(c, vx + 48, 90, issue === 'gagne' ? u : -1);
      // la vapeur
      for (let k = 0; k < 6 && n > 0.1; k++) px(c, 'rgba(255,250,236,.4)', vx + 40 + Math.sin(k + amb / 200) * 8 + (k % 2) * 14, fond - h - 12 - ((k * 9 + amb / 30) % 40), 3, 4);
    },
  };
};

const taupe: Fabrique = (rng, d, dur) => {
  const trous = [[30, 66], [80, 60], [130, 66], [54, 92], [106, 92]] as const;
  const suite = shuffle(rng, [0, 1, 2, 3, 4]).slice(0, 3);
  const dure = d * (dur ? 0.24 : 0.27);
  const sorties = suite.map((trou, i) => ({ trou, t: d * (0.1 + i * 0.3) }));
  let prise: { trou: number; t: number } | null = null;
  const visible = (t: number) => sorties.find((s) => t >= s.t && t <= s.t + dure);
  return {
    mot: dit('Tapez la taupe !', 'Whack the mole!'),
    fin: 'perdu',
    sons: sorties.map((s): [number, BruitJeu] => [s.t, 'hop']),
    echo: (v) => (v === 'perdu' ? [[0, 'hop'], [150, 'hop']] : []),
    geste(g, x, y, t) {
      const s = visible(t);
      if (g !== 'bas' || !s || !pres(x, y, trous[s.trou][0], trous[s.trou][1] - 8, 19)) return;
      prise = { trou: s.trou, t };
      emet('marteau');
      return 'gagne';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'moulins/soir', amb);
      c.drawImage(O.butte(), 0, HP - 116);
      // ratée, elle ressort nous narguer
      const s = prise ? { trou: prise.trou, t: prise.t - 200 } : issue === 'perdu' ? { trou: 1, t } : visible(t);
      for (const [i, [a, b]] of trous.entries()) {
        const [x, y] = [a * 2, b * 2];
        pose(c, O.taupiniere(false), x, y);
        if (s?.trou === i) {
          const v = (t - s.t) / dure;
          const h = prise ? 44 - 26 * rebond(u / 130) : issue ? 46 * rebond(u / 140) + Math.abs(Math.sin(u / 60)) * 5 : 46 * rebond(Math.min(1, v * 5, (1 - v) * 6));
          c.save();
          c.beginPath();
          c.rect(x - 40, y - 80, 80, 80 + 2);
          c.clip();
          c.drawImage(O.taupe(!!prise), x - 30, Math.round(y + 4 - h));
          c.restore();
        }
        pose(c, O.taupiniere(true), x, y);
      }
      if (issue === 'gagne' && prise) gerbe(c, trous[prise.trou][0] * 2, trous[prise.trou][1] * 2 - 30, u);
    },
  };
};

const peche: Fabrique = (rng, d, dur) => {
  const mord = d * entre(rng, 0.3, 0.58);
  const delai = d * (dur ? 0.34 : 0.38);
  const x = entre(rng, 90, 190);
  let tire = -1;
  return {
    mot: dit('Attendez… tirez !', 'Wait… pull!'),
    fin: 'perdu',
    calme: true,
    sons: [[mord, 'plouf']],
    echo: (v) => [[30, 'plouf'], ...(v === 'gagne' ? [[150, 'tinte'] as [number, BruitJeu]] : [])],
    geste(g, _x, _y, t) {
      if (g !== 'bas') return;
      tire = t;
      emet('mouline');
      return t >= mord ? 'gagne' : 'perdu';
    },
    pas(t) {
      if (t >= mord + delai) return ['perdu', mord + delai];
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'lac/jour', amb);
      const y = 142;
      const mordu = t >= mord && !issue;
      const pris = issue === 'gagne';
      const plonge = mordu ? 12 + Math.sin(t / 26) * 3 : Math.sin(amb / 240) * 2;
      const leve = tire >= 0 ? 74 * rebond(u / 260) : 0;
      // la canne et sa ligne
      const [bx, by] = [268, 34 - (tire >= 0 ? 12 : 0)];
      for (const [e, teinte] of [[6, ENCRE], [4, '#965730'], [1, '#f6d595']] as const)
        for (let k = 0; k <= 80; k++) px(c, teinte, 330 - (330 - bx) * (k / 80) - e / 2, 150 - (150 - by) * Math.sin((k / 80) * 1.57) - e / 2, e, e);
      for (let k = 0; k <= 70; k++) {
        const v = k / 70;
        px(c, '#fffbe2', bx + (x - bx) * v, by + (y - 20 + plonge - leve - by) * v + Math.sin(v * Math.PI) * (mordu || tire >= 0 ? 0 : 14));
      }
      const s = O.bouchon();
      const flot = y + plonge - leve;
      if (pris) {
        c.save();
        c.translate(Math.round(x), Math.round(flot + 38));
        c.rotate(-Math.PI / 2);
        pose(c, O.poisson(T.cuivre, 'c'), 0, Math.floor(u / 60) % 2);
        c.restore();
      }
      c.save();
      c.beginPath();
      c.rect(0, 0, LP, tire >= 0 ? HP : y + 6);
      c.clip();
      pose(c, s, x, flot);
      c.restore();
      const rond = mordu ? (t / 14) % 22 : (amb / 60) % 26;
      for (const r of [rond, rond * 0.55]) for (let a = 0; a < 40; a++) if (a % 4) px(c, '#eaffff', x + Math.cos(a * 0.157) * (12 + r), y + 6 + Math.sin(a * 0.157) * (3 + r * 0.24), 2, 1);
      if (mordu || (tire >= 0 && u < 260)) for (let k = 0; k < 12; k++) px(c, k % 2 ? '#ffffff' : '#8fd8ea', x + Math.cos(k * 0.55 + 3.14) * (10 + ((t + Math.max(0, u)) / 9 + k * 5) % 20), y - Math.abs(Math.sin(k * 0.9 + t / 70)) * 18, 3, 3);
      if (mordu) { px(c, ENCRE, x - 6, y - 74, 12, 34); px(c, '#ff5a4a', x - 4, y - 72, 8, 20); px(c, '#ff5a4a', x - 4, y - 49, 8, 7); }
      gerbe(c, x, 90, pris ? u : -1);
    },
  };
};

const gobelets: Fabrique = (rng, d, dur) => {
  const n = dur ? 3 : 2;
  const [t0, pas1] = [d * 0.13, d * (dur ? 0.14 : 0.16)];
  const PAIRES = [[0, 1], [1, 2], [0, 2]] as const;
  const echanges = Array.from({ length: n }, () => PAIRES[Math.floor(rng() * 3)]);
  if (echanges[0] === echanges[1]) echanges[1] = PAIRES[(PAIRES.indexOf(echanges[0]) + 1) % 3];
  const depart = Math.floor(rng() * 3);
  let bon = depart;
  for (const [a, b] of echanges) bon = bon === a ? b : bon === b ? a : bon;
  const fini = t0 + n * pas1;
  const col = [58, 160, 262];
  let choisi = -1;
  return {
    mot: dit('Où est la gemme ?', 'Find the gem!'),
    fin: 'perdu',
    vedette: () => col[bon],
    sons: [[t0 * 0.8, 'cran'], ...echanges.map((_, k): [number, BruitJeu] => [t0 + k * pas1, 'gobelet'])],
    echo: (v) => (v === 'gagne' ? [[60, 'tinte']] : []),
    geste(g, x, _y, t) {
      if (g !== 'bas' || t < fini) return;
      choisi = borne(Math.floor((x / L) * 3), 0, 2);
      emet('choisit');
      return choisi === bon ? 'gagne' : 'perdu';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'cuisine', amb);
      const SOL = 192;
      // où en est chaque gobelet, suivi depuis sa place de départ
      const x = [...col];
      const y = [0, 0, 0];
      const ou = [0, 1, 2]; // place → gobelet
      for (const [k, [a, b]] of echanges.entries()) {
        const v = doux((t - t0 - k * pas1) / pas1);
        const [ga, gb] = [ou[a], ou[b]];
        x[ga] = col[a] + (col[b] - col[a]) * v;
        x[gb] = col[b] + (col[a] - col[b]) * v;
        y[ga] = Math.sin(v * Math.PI) * 10;
        y[gb] = -Math.sin(v * Math.PI) * 14;
        if (v < 1) break;
        [ou[a], ou[b]] = [gb, ga];
      }
      const leve = Math.round(46 * (1 - doux(t / (t0 * 0.9))));
      const montre = issue ? 46 * rebond(u / 210) : 0;
      const rang = [0, 1, 2].sort((a, b) => y[a] - y[b]);
      for (const g of rang) {
        const place = ou.indexOf(g);
        const avec = g === depart;
        const h = (avec ? leve : 0) + (issue && (place === choisi || place === bon) ? montre : 0);
        ombreSol(c, x[g], SOL + y[g] + 2, 32);
        if (avec && h > 4) { lueur(c, x[g], SOL - 10, 24, '#7fc0e8', 0.4); pose(c, O.gemme(0), x[g], SOL - 11 + y[g]); }
        pose(c, O.gobelet(), x[g], SOL - 32 + y[g] - h);
      }
      gerbe(c, col[bon], 150, issue === 'gagne' ? u : -1);
    },
  };
};

const vanne: Fabrique = (rng, _d, dur) => {
  const TOURS = dur ? 1.5 : 1.25;
  const a0 = rng() * 24;
  let avant: number | null = null;
  let somme = 0;
  return {
    mot: dit('Tournez !', 'Turn it!'),
    fin: 'perdu',
    continu: () => ['vapeur', 1 - Math.min(1, Math.abs(somme) / (TOURS * 2 * Math.PI)) * 0.85],
    echo: (v) => (v === 'gagne' ? [[0, 'serrure']] : [[0, 'pfff'], [90, 'pfff'], [180, 'pfff']]),
    geste(g, x, y) {
      if (g === 'haut') return void (avant = null);
      if (pres(x, y, 80, 55, 7)) return;
      const a = Math.atan2(y - 55, x - 80);
      if (avant != null) {
        let e = a - avant;
        if (e > Math.PI) e -= 2 * Math.PI;
        if (e < -Math.PI) e += 2 * Math.PI;
        const avantCran = Math.floor(Math.abs(somme) / 0.55);
        somme += e;
        if (Math.floor(Math.abs(somme) / 0.55) > avantCran) emet('grince', 1 + Math.abs(somme) * 0.06);
      }
      avant = a;
      if (Math.abs(somme) >= TOURS * 2 * Math.PI) return 'gagne';
    },
    dessine(c, _t, u, issue) {
      poseDecor(c, 'machine', amb);
      const p = Math.min(1, Math.abs(somme) / (TOURS * 2 * Math.PI));
      // la fuite faiblit à mesure qu'on ferme
      const jets = issue === 'perdu' ? 34 + u / 5 : 34 * (1 - p);
      for (let k = 0; k < jets; k++) {
        const v = (amb / 420 + k * 0.137) % 1;
        const s = 4 + v * 13;
        px(c, `rgba(226,240,246,${0.6 * (1 - v)})`, 250 + v * 62 - s / 2, 186 - v * 120 + Math.sin(k * 2.4 + amb / 90) * (6 + v * 16) - s / 2, s, s);
      }
      for (let j = -58; j <= 58; j++) { const l = Math.sqrt(58 * 58 - j * j); px(c, 'rgba(8,8,20,.4)', 164 - l, 115 + j, 2 * l); }
      const crans = Math.round(a0 + (somme / (2 * Math.PI)) * 24);
      pose(c, O.volant(((crans % 24) + 24) % 24), 160, 110);
      // la progression, en crans autour du volant
      for (let k = 0; k < 24; k++) {
        const a = (k / 24) * 6.283 - 1.57;
        px(c, ENCRE, 160 + Math.cos(a) * 76 - 3, 110 + Math.sin(a) * 76 - 3, 6, 6);
        px(c, k / 24 < p ? '#86c05a' : '#4a6072', 160 + Math.cos(a) * 76 - 2, 110 + Math.sin(a) * 76 - 2, 4, 4);
      }
      gerbe(c, 160, 110, issue === 'gagne' ? u : -1, 20);
    },
  };
};

const tente: Fabrique = (rng, _d, dur) => {
  const HAUT = 14;
  const BAS = dur ? 98 : 92;
  let y = HAUT;
  let tenue = false;
  const x0 = entre(rng, 150, 170);
  return {
    mot: dit('Ouvrez !', 'Unzip it!'),
    fin: 'perdu',
    renard: true,
    geste(g, a, b) {
      if (g === 'haut') return void (tenue = false);
      if (g === 'bas') tenue = pres(a, b, 80, y + 6, 24);
      if (!tenue) return;
      const avant = y;
      y = borne(b, y, BAS); // on ne referme pas
      if (y > avant) emet('glissiere', 0.8 + (y / BAS) * 0.6);
      if (y >= BAS) return 'gagne';
    },
    dessine(c, _t, u, issue) {
      poseDecor(c, 'lac/soir', amb);
      renard(c, assis(issue === 'gagne' ? 'rit' : 'ouvert', amb), x0, PIED, issue === 'gagne' ? Math.abs(Math.sin(u / 95)) * 10 : 0);
      const s = O.tente();
      const yt = y * 2;
      const large = issue === 'gagne' ? 1 + (u / 190) ** 2 * 2 : 1;
      for (let j = 0; j < HP; j += 2) {
        const ouvre = Math.round(Math.max(0, (yt - j) * 0.52 * large));
        const l = 160 - ouvre;
        if (l <= 0) continue;
        c.drawImage(s, 160 - l, j, l, 2, 0, j, l, 2);
        c.drawImage(s, 160, j, l, 2, LP - l, j, l, 2);
        // les dents de la fermeture
        const dent = (j >> 1) % 3 === 0;
        px(c, ENCRE, l - 4, j, 5, 2);
        px(c, ENCRE, LP - l - 1, j, 5, 2);
        px(c, dent ? '#fff3b4' : '#c47a1f', l - 3, j, 3, 2);
        px(c, dent ? '#c47a1f' : '#fff3b4', LP - l, j, 3, 2);
      }
      pose(c, O.tirette(), 160 + (issue === 'perdu' ? secoue(u) : 0), yt + 16);
      if (!tenue && !issue) for (let k = 0; k < 3; k++) { const v = yt + 52 + k * 13 + ((amb / 40) % 13); for (const m of [-1, 1]) for (let e = 0; e < 7; e++) px(c, '#fff8e0', 160 + m * e, v - e, 2, 2); }
    },
  };
};

const pile: Fabrique = (rng, d, dur) => {
  const cible = entre(rng, 50, 110);
  const tol = dur ? 11 : 14;
  const periode = d * (dur ? 0.62 : 0.74);
  const phase = rng() < 0.5 ? 0 : 0.5;
  const ou = (t: number) => {
    const p = (t / periode + phase) % 1;
    return 20 + 120 * (p < 0.5 ? 2 * p : 2 - 2 * p);
  };
  let lache = -1;
  return {
    mot: dit('Empilez !', 'Stack it!'),
    fin: 'perdu',
    echo: (v) => (lache < 0 ? [] : [[v === 'gagne' ? 95 : 190, v === 'gagne' ? 'caisse' : 'fracas']]),
    geste(g, _x, _y, t) {
      if (g !== 'bas') return;
      lache = ou(t);
      emet('cran');
      return Math.abs(lache - cible) <= tol ? 'gagne' : 'perdu';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'desert/soir', amb);
      const x = (lache < 0 ? ou(t) : lache) * 2;
      const s = O.caisse();
      // le rail
      for (let k = 0; k < LP; k += 48) c.drawImage(s, 2, 37, 48, 7, k, 0, 48, 9);
      px(c, ENCRE, 0, 9, LP);
      ombreSol(c, cible * 2, PIED + 4, 34);
      for (const j of [1, 0]) pose(c, s, cible * 2 + (j ? 2 : -1), PIED - 18 - (1 - j) * 42);
      const cr = O.crochet();
      const cable = 24;
      for (let j = 10; j < cable; j += 1) px(c, j % 4 < 2 ? '#b0bec8' : '#525c74', x - 1, j, 3);
      pose(c, cr, x, cable + 20);
      const depuis = cable + 60;
      const pose1 = PIED - 18 - 84;
      const v = u < 0 ? 0 : (u / 15) ** 2 * 0.4;
      if (issue === 'perdu' && lache < 0) pose(c, s, x, depuis);
      else if (issue === 'perdu') {
        const w = depuis + v * 1.1;
        c.save();
        c.translate(Math.round(x + Math.sign(x - cible * 2) * Math.min(26, u / 12)), Math.min(PIED - 14, Math.round(w)));
        if (w > pose1) c.rotate(Math.sign(x - cible * 2) * Math.min(1.57, (w - pose1) / 60));
        c.drawImage(s, -26, -23);
        c.restore();
        poussiere(c, x + Math.sign(x - cible * 2) * 26, PIED, u - 190, 34);
      } else {
        const w = Math.min(pose1, depuis + v);
        const tasse = u > 95 ? Math.sin(Math.min(1, (u - 95) / 130) * Math.PI) * 5 : 0;
        c.drawImage(s, Math.round(x - 26 - tasse / 2), Math.round(w - 23 + tasse), Math.round(52 + tasse), Math.round(46 - tasse));
        if (issue) {
          poussiere(c, x, pose1 + 20, u - 95, 30);
          gerbe(c, x, pose1, u - 95);
        }
      }
    },
  };
};

const BIBELOTS: [string, () => HTMLCanvasElement][] = [
  ['theiere', () => O.theiere()], ['poisson', () => O.poisson()], ['botte', O.botte], ['etoile', () => O.etoile(24)],
  ['champignon', () => O.champignon(1.6, T.rouge, 'r')], ['pomme', O.pomme], ['taupe', () => O.taupe(false)], ['gobelet', O.gobelet],
  ['ampoule', () => O.ampoule(false)], ['panier', O.panier],
];
const ombres: Fabrique = (rng) => {
  const choix = shuffle(rng, BIBELOTS).slice(0, 3);
  const bon = Math.floor(rng() * 3);
  let choisi = -1;
  return {
    mot: dit('Son ombre !', 'Its shadow!'),
    fin: 'perdu',
    vedette: () => 54 + bon * 106,
    geste(g, x, y) {
      if (g !== 'bas' || y < 52) return;
      choisi = borne(Math.floor((x / L) * 3), 0, 2);
      emet('choisit');
      return choisi === bon ? 'gagne' : 'perdu';
    },
    dessine(c, _t, u, issue) {
      poseDecor(c, 'velours', amb);
      lueur(c, 160, 54, 58, '#fff3b4', 0.4);
      ombreSol(c, 160, 90, 30, 0.5);
      // réussi, l'objet rejoint son ombre
      const v = issue === 'gagne' ? doux(u / 200) : 0;
      for (const [i, [nom, f]] of choix.entries()) {
        const x = 54 + i * 106;
        px(c, 'rgba(6,4,20,.5)', x - 40, 124, 92, 84);
        pose(c, O.carte(u >= 0 && i === bon ? 'bon' : i === choisi ? 'faux' : 'neutre'), x, 160);
        pose(c, ombre(`ombre:${nom}`, f(), '#4a2420'), x + (i === choisi && i !== bon ? secoue(u) : 0), 160);
      }
      const xb = 54 + bon * 106;
      pose(c, choix[bon][1](), 160 + (xb - 160) * v, 54 + 106 * v - Math.sin(v * Math.PI) * 20 + (v ? 0 : Math.sin(amb / 200) * 2));
      gerbe(c, xb, 160, issue === 'gagne' ? u - 200 : -1);
    },
  };
};

/** À ne jamais réordonner : voir plus haut. */
const TOUS: Fabrique[] = [
  etoileFilante, bougies, corde, esquive, saut, curseur, ballon, plusGrand, intrus,
  pomme, branche, combien, ordre, cles, buee, interdit, fleche,
  the, taupe, peche, gobelets, vanne, tente, pile, ombres,
];

export interface Manche {
  micro: Micro;
  d: number;
  /** Une croche (ms) : la mesure de tout le reste */
  croche: number;
  palier: number;
  /** Le rythme vient de monter */
  vite: boolean;
}

/** Croches de lancement, de jeu et de verdict : tout tombe en mesure (`air.ts`). */
export const [LANCEMENT_C, JEU_C, VERDICT_C] = [4, 16, 3];
/** Un palier : combien de micro-jeux, et la durée d'une croche. Le temps se resserre deux fois. */
const RYTHME = { normal: { n: [4, 3, 3], croche: [184, 162, 140] }, dur: { n: [5, 5, 5], croche: [166, 140, 116] } };

export function genRafale(rng: RNG, difficile = false): Manche[] {
  const { n, croche } = RYTHME[difficile ? 'dur' : 'normal'];
  const paliers = n.flatMap((k, p) => Array.from({ length: k }, (_, i) => ({ croche: croche[p], d: croche[p] * JEU_C, palier: p, vite: p > 0 && i === 0 })));
  const ordreTire = shuffle(rng, TOUS);
  return paliers.map((p, i) => ({ ...p, micro: ordreTire[i](rng, p.d, difficile) }));
}
