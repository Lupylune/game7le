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
  /** Étapes franchies, quand il y en a (`scripts/rafale-solution.mjs`) */
  etape?(): number;
}

/** `d` : durée accordée (ms) ; `dur` : défi difficile */
type Fabrique = (rng: RNG, d: number, dur: boolean) => Micro;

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
/** Une ombre au sol, en ovale */
function ombreSol(c: Ctx, x: number, y: number, l: number, force = 0.4) {
  for (let j = -3; j <= 3; j++) px(c, `rgba(12,8,24,${force})`, x - l * Math.sqrt(1 - (j / 3.6) ** 2), y + j, 2 * l * Math.sqrt(1 - (j / 3.6) ** 2));
}
const ECLATS = ['#fff3b4', '#fbd35a', '#ffa3b0', '#7fc0e8', '#c8e68a'];
/** Une gerbe d'éclats, après une réussite */
function gerbe(c: Ctx, x: number, y: number, u: number, n = 14) {
  if (u < 0 || u > 620) return;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 6.283 + i;
    const r = 14 + (u / 9) * (0.6 + ((i * 7) % 5) / 8);
    const s = u < 260 ? 4 : 2;
    const [a1, b1] = [x + Math.cos(a) * r, y + Math.sin(a) * r * 0.8 + (u / 130) ** 2 * 2];
    px(c, ENCRE, a1 - 1, b1 - 1, s + 2, s + 2);
    px(c, ECLATS[i % 5], a1, b1, s, s);
  }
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
      return 'gagne';
    },
    dessine(c, t, u, issue) {
      const [x, y] = ou(issue === 'gagne' ? prise : t);
      poseDecor(c, 'lac/nuit', t);
      if (issue !== 'gagne')
        for (let i = 26; i > 0; i--) {
          const [a1, b1] = ou(t - i * 11);
          const s = Math.max(1, 7 - i / 4);
          px(c, i > 16 ? '#8a4a1e' : i > 8 ? '#eaa92c' : '#fff3b4', a1 * 2 - s / 2 + Math.sin(i * 3) * 2, b1 * 2 - s / 2 + Math.cos(i * 5) * 2, s, s);
        }
      lueur(c, x * 2, y * 2, issue === 'gagne' ? 46 : 32, '#fbd35a', 0.5);
      pose(c, O.etoile(issue === 'gagne' ? 28 : 17), x * 2, y * 2);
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
      for (const c of b) if (c.eteinte < 0 && Math.abs(x - c.x) < Math.min(15, L / n / 2) && Math.abs(y - c.y + 4) < 19) c.eteinte = t;
      if (b.every((c) => c.eteinte >= 0)) return 'gagne';
    },
    dessine(c, t, u) {
      poseDecor(c, 'grotte', t);
      const allumees = b.filter((k) => k.eteinte < 0).length;
      px(c, `rgba(10,6,24,${0.46 * (1 - allumees / n)})`, 0, 0, LP, HP);
      for (const [i, k] of b.entries()) {
        const [x, y] = [k.x * 2, k.y * 2];
        if (k.eteinte < 0) lueur(c, x, y - 8, 40 + (Math.floor(t / 110 + i) % 3), '#ff9a4a', 0.46);
        const s = O.bougie(SOLP + 12 - y - 6);
        c.drawImage(s, x - 20, y + 4);
        if (k.eteinte < 0) c.drawImage(O.poseFlamme(t, i), x - 13, y - 28);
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
    geste(g, x, y) {
      if (g === 'haut') return void (avant = null);
      if (g === 'bouge' && avant) {
        const [a, b] = avant;
        if (a !== x && (a - x0) * (x - x0) <= 0) {
          const c = b + ((y - b) * (x0 - a)) / (x - a);
          if (c < 62) {
            hauteur = borne(c, 6, 58);
            return 'gagne';
          }
        }
      }
      avant = [x, y];
    },
    dessine(c, t, u) {
      poseDecor(c, 'moulins/soir', t);
      const x = x0 * 2;
      const haut = 122;
      const chute = u < 0 ? 0 : Math.min(PIED - haut - 42, (u / 20) ** 2 * 0.5);
      const s = O.corde();
      ombreSol(c, x, PIED, 16 + chute * 0.2, 0.35);
      if (u < 0) c.drawImage(s, 0, 0, 8, haut + 2, x - 4, 8, 8, haut - 6);
      else {
        c.drawImage(s, 0, 0, 8, hauteur * 2, x - 4, 8, 8, hauteur * 2 - 8);
        for (const k of [-3, 0, 3]) px(c, '#d4ae74', x + k, hauteur * 2, 1, 4 + Math.abs(k));
        c.drawImage(s, 0, 40, 8, haut - hauteur * 2, x - 4, hauteur * 2 + chute + 4, 8, haut - hauteur * 2);
      }
      pose(c, O.coffre(), x, haut + 20 + chute);
      // la poutre où pend la corde
      const p = O.caisse();
      for (let k = 0; k < LP; k += 48) c.drawImage(p, 2, 2, 48, 8, k, 0, 48, 10);
      px(c, ENCRE, 0, 10, LP);
      if (u < 0) for (let k = 0; k < 9; k++) if ((k + Math.floor(t / 90)) % 3) px(c, '#fffbe2', x - 44 + k * 10, 66 - k * 1.6, 6, 2);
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
    geste(g, x, _y, t) {
      if (g === 'haut') return;
      const c = borne(Math.floor((x / L) * 3), 0, 2);
      if (c === place) return;
      Object.assign(bouge, { de: place, t });
      place = c;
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
      poseDecor(c, 'braise/nuit', tt);
      renard(c, issue === 'perdu' ? APLATI : e < 1 ? court(t) : assis(u >= 0 ? 'rit' : 'surpris', t), x, PIED);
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
  return {
    mot: dit('Sautez !', 'Jump!'),
    fin: 'gagne',
    geste(g, _x, _y, t) {
      if (g === 'bas' && t - depart > EN_AIR) depart = t;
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
      poseDecor(c, 'iles/aurore', tt);
      // le sol défile : des touffes et des cailloux
      for (let i = 0; i < 9; i++) {
        const a = ((((i * 47 - tt * 0.26) % 340) + 340) % 340) - 10;
        px(c, i % 3 ? '#a890b8' : '#fff8e0', a, PIED + 6 + ((i * 5) % 9), 6 - (i % 3), 2);
      }
      for (const k of chocs) {
        const x = X + 30 + (k - tt) * 0.26;
        if (x > 350 || x < -30) continue;
        ombreSol(c, x, PIED + 2, 18);
        pose(c, O.buche(((Math.floor((k - tt) / 45) % 12) + 12) % 12), x, PIED - 16);
      }
      renard(c, issue === 'perdu' ? APLATI : court(haut ? 140 : tt), X, PIED, issue === 'perdu' ? 0 : haut);
      if (!haut && issue !== 'perdu') for (let i = 0; i < 4; i++) px(c, '#fff4f8', X - 34 - i * 7 - ((tt / 14 + i * 5) % 9), PIED - 1 - ((i * 3) % 5), 4 - i / 2, 3);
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
      return x >= zone - 1 && x <= zone + large + 1 ? 'gagne' : 'perdu';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'machine', t);
      pose(c, O.cadreJauge(), 160, 108);
      for (let k = 0; k < 14; k++) px(c, k % 2 ? '#4a6072' : '#7c98a6', 30 + k * 20, 100, 1, 16);
      c.drawImage(O.zoneVerte(large * 2), Math.round(zone * 2), 96);
      if (issue) px(c, issue === 'gagne' ? '#eaffb088' : '#ff5a4a66', 28, 96, 264, 24);
      px(c, '#ffffff22', 28, 96, 264, 5);
      pose(c, O.aiguille(), ou(t) * 2, 108);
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
    geste(g, _x, _y, t) {
      if (g !== 'bas') return;
      dernier = t;
      if (++coups >= n) return 'gagne';
    },
    dessine(c, t, u, issue) {
      const bas = t - dernier < 80 ? 22 : 0;
      const r = Math.round(11 + (coups / n) * 33) + (t - dernier < 60 ? 2 : 0);
      poseDecor(c, 'moulins/jour', t);
      ombreSol(c, 78, PIED + 4, 32);
      // le tuyau, de la pompe au ballon
      for (const [e, teinte] of [[7, ENCRE], [5, '#33394e'], [2, '#7c8a9e']] as const)
        for (let k = 0; k <= 60; k++) {
          const v = k / 60;
          px(c, teinte, 96 + v * 118 - e / 2, PIED - 4 + Math.sin(v * Math.PI) * 14 - v * v * 14 - e / 2, e, e);
        }
      c.drawImage(O.poignee(), 50, 70 + bas);
      c.drawImage(O.pompe(), 50, PIED - 74);
      const s = O.ballon(r);
      const vole = issue === 'gagne' ? (u / 14) ** 1.25 : 0;
      c.drawImage(s, Math.round(214 - s.width / 2 + Math.sin(u / 90) * (vole ? 4 : 0)), Math.round(PIED - 20 - s.height - vole));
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
    geste(g, x) {
      if (g !== 'bas') return;
      choisi = borne(Math.floor((x / L) * n), 0, n - 1);
      return tailles[choisi] === GRAND ? 'gagne' : 'perdu';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'citadelle/soir', t);
      for (const [i, k] of tailles.entries()) {
        const s = O.champignon(k, ...teintes[i]);
        const x = ((i + 0.5) * LP) / n;
        ombreSol(c, x, PIED + 2, 12 * k);
        const leve = i === choisi ? Math.sin(Math.min(1, Math.max(0, u) / 260) * Math.PI) * 14 : 0;
        c.drawImage(s, Math.round(x - s.width / 2), Math.round(PIED + 4 - s.height - leve));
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
    geste(g, x, y) {
      if (g !== 'bas') return;
      choisi = borne(Math.floor((x / L) * cols), 0, cols - 1) + cols * borne(Math.floor(((y - 5) / 100) * ligs), 0, ligs - 1);
      return choisi === seul ? 'gagne' : 'perdu';
    },
    dessine(c, t, u) {
      poseDecor(c, 'atelier', t);
      const [l, h] = [LP / cols - 10, 200 / ligs - 8];
      for (let i = 0; i < cols * ligs; i++) {
        const [x, y] = place(i);
        pose(c, O.niche(u >= 0 && i === seul ? 'bon' : i === choisi ? 'faux' : 'neutre', Math.round(l), Math.round(h)), x * 2, y * 2);
        const s = objet(R, nom);
        ombreSol(c, x * 2, y * 2 + h / 2 - 9, 20, 0.35);
        pose(c, s, x * 2, y * 2 + 2, (i === seul) !== sens);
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
    geste(g, x) {
      if (g !== 'haut') panier = borne(x, 16, L - 16);
    },
    pas(t) {
      if (t >= chute) return [Math.abs(ou(chute) - panier) < 19 ? 'gagne' : 'perdu', chute];
    },
    dessine(c, t, u, issue) {
      const p = Math.min(1, t / chute);
      const x = ou(t) * 2;
      poseDecor(c, 'aube/jour', t);
      ombreSol(c, panier * 2, PIED + 4, 36);
      ombreSol(c, x, PIED + 4, 6 + p * 8, 0.3);
      const y = issue === 'perdu' ? PIED - 14 - Math.abs(Math.sin(u / 110)) * Math.max(0, 16 - u / 25) : 46 + 104 * p * p + (issue ? Math.min(16, u / 8) : 0);
      pose(c, O.pomme(), x, y);
      for (let k = 1; k < 5 && !issue && p > 0.1; k++) px(c, '#fffbe2aa', x - 12 + k * 5, y - 22 - ((k * 7) % 11) - p * 8, 1, 6 + p * 8);
      // devant la pomme : elle tombe dedans
      const s = O.panier();
      c.drawImage(s, Math.round(panier * 2 - s.width / 2), PIED + 6 - s.height);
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
      if (g === 'bas') tenue = pres(a, b, x, y, 24);
      if (!tenue) return;
      [x, y] = [borne(a, 8, 116), borne(b, 8, H - 8)];
      if (pres(a, b, mx - 16, my, R2) || (a > mx - 16 && Math.abs(b - my) < R2)) {
        [x, y] = [mx - 13, my];
        return 'gagne';
      }
    },
    dessine(c, t, u, issue) {
      const oui = issue === 'gagne';
      poseDecor(c, 'atelier', t);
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
      c.translate(160, 46);
      c.scale(1, -1);
      pose(c, O.ampoule(oui), 0, 0);
      c.restore();
      if (!oui) pose(c, O.prise(), x * 2, y * 2);
      if (oui && u < 200) for (let k = 0; k < 8; k++) px(c, k % 2 ? '#fffbe2' : '#7fc0e8', mx * 2 - 34 + Math.cos(k * 0.8) * (u / 5 + 8), my * 2 + Math.sin(k * 0.8) * (u / 5 + 8), 3, 3);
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
    geste(g, x, y) {
      if (g !== 'bas' || y < 64) return;
      choisi = borne(Math.floor((x - 14) / 44), 0, 2);
      return choix[choisi] === n ? 'gagne' : 'perdu';
    },
    dessine(c, t, u) {
      poseDecor(c, 'velours', t);
      for (const [i, [x, y, k]] of p.entries()) {
        ombreSol(c, x * 2 + 3, y * 2 + 11, 11, 0.5);
        pose(c, O.gemme(k), x * 2, y * 2);
        if (Math.floor(t / 90 + i * 5) % 14 === 0) { px(c, '#ffffff', x * 2 - 8, y * 2 - 9, 7, 1); px(c, '#ffffff', x * 2 - 5, y * 2 - 12, 1, 7); }
      }
      for (const [i, x] of bx.entries()) {
        const e = u >= 0 && choix[i] === n ? 'bon' : i === choisi ? 'faux' : 'neutre';
        px(c, 'rgba(6,4,20,.5)', x * 2 - 34, 152, 76, 54);
        pose(c, O.plaque(choix[i], e), x * 2, 172 + (i === choisi ? 3 : 0));
      }
    },
  };
};

const ordre: Fabrique = (rng, _d, dur) => {
  const n = dur ? 5 : 4;
  const cases = shuffle(rng, [0, 1, 2, 3, 4, 5]).slice(0, n);
  const p = cases.map((c) => [28 + (c % 3) * 52 + entre(rng, -8, 8), 30 + Math.floor(c / 3) * 50 + entre(rng, -7, 7)] as const);
  let fait = 0;
  return {
    mot: dit('Dans l’ordre !', 'In order!'),
    fin: 'perdu',
    etape: () => fait,
    geste(g, x, y) {
      if (g !== 'bas') return;
      const i = p.findIndex(([a, b]) => pres(x, y, a, b, 19));
      if (i < 0 || i < fait) return;
      if (i > fait) return 'perdu';
      if (++fait === n) return 'gagne';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'grotte', t);
      for (const [i, [x, y]] of p.entries()) {
        const bas = i < fait ? 4 : 0;
        px(c, 'rgba(6,4,16,.55)', x * 2 - 26, y * 2 - 18, 58, 52);
        if (bas) lueur(c, x * 2, y * 2, 42, '#86c05a', 0.32);
        pose(c, O.dalle(i + 1, i < fait), x * 2, y * 2 + bas);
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
    geste(g, x, y) {
      if (g !== 'bas' || y < 60) return;
      choisie = borne(Math.floor((x / L) * 3), 0, 2);
      return choisie === bonne ? 'gagne' : 'perdu';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'table', t);
      px(c, 'rgba(20,8,12,.4)', 120, 62, 90, 58);
      pose(c, O.cadenas(formes[bonne], ...teintes[bonne], issue === 'gagne'), 160, 62);
      for (const [i, f] of formes.entries()) {
        const x = 54 + i * 106;
        const leve = i === choisie ? Math.min(12, u / 12) : 0;
        ombreSol(c, x + 4, 206, 16, 0.45);
        pose(c, O.cle(f, ...teintes[i]), x, 166 - leve);
      }
      gerbe(c, 160, 70, issue === 'gagne' ? u : -1);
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
    geste(g, x, y) {
      if (g === 'haut') return void (avant = null);
      const [a, b] = avant ?? [x, y];
      avant = [x, y];
      passages.push([a, b, x, y]);
      const l2 = (x - a) ** 2 + (y - b) ** 2;
      for (const i of reste) {
        const [cx, cy] = [(i % C) * 10 + 5, Math.floor(i / C) * 10 + 5];
        const k = l2 ? borne(((cx - a) * (x - a) + (cy - b) * (y - b)) / l2, 0, 1) : 0;
        if (pres(cx, cy, a + (x - a) * k, b + (y - b) * k, 21)) reste.delete(i);
      }
      if (reste.size <= but) return 'gagne';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'givre/jour', t);
      renard(c, assis(issue === 'gagne' ? 'rit' : 'surpris', t), x0, PIED);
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
    geste(g) {
      if (g !== 'bas') return;
      appui = true;
      return 'perdu';
    },
    pas(t) {
      if (t >= d * 0.8) return ['gagne', d * 0.8];
    },
    dessine(c, t, u) {
      const vif = Math.floor(t / 180) % 2 === 0;
      poseDecor(c, 'machine', t);
      if (vif || appui) lueur(c, 160, 110, 100, appui ? '#ff5a4a' : '#d94a42', appui ? 0.7 : 0.4);
      pose(c, O.pupitre(appui, vif), 160, 128);
      if (appui && u < 400) for (let k = 0; k < 16; k++) px(c, ['#ffd86a', '#ff8a2a', '#c0402a'][k % 3], 160 + Math.cos(k * 1.7) * u * 0.34, 90 + Math.sin(k * 1.7) * u * 0.24, 7, 7);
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
      const s = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
      if (s !== sens[k]) return 'perdu';
      if (++k === sens.length) return 'gagne';
    },
    dessine(c, t, u, issue) {
      const i = Math.min(k, sens.length - 1);
      const s = sens[i];
      const va = issue === 'gagne' ? u / 2.2 : Math.sin(t / 110) * 7;
      const [a, b] = [[1, 0], [0, 1], [-1, 0], [0, -1]][s];
      poseDecor(c, 'desert/soir', t);
      if (issue === 'gagne') for (let j = 1; j < 7; j++) pose(c, O.gemme(3), 160 + a * (va - 40 - j * 16), 108 + b * (va - 40 - j * 16));
      pose(c, O.fleche(s, i ? T.rouge : T.or, i ? 'r' : 'o'), 160 + a * va, 108 + b * va);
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
      poseDecor(c, 'cuisine', t);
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
        for (let y = 62; y < fond - h; y++) px(c, (y + Math.floor(t / 20)) % 9 < 3 ? '#f0b46a' : '#c4742f', 199 + Math.sin(y / 9 + t / 60), y, 5);
        for (let k = 0; k < 5; k++) px(c, '#ffe0a8', 194 + ((k * 7 + Math.floor(t / 30)) % 15), fond - h - 2 - ((k * 5 + Math.floor(t / 25)) % 6), 2, 2);
      }
      c.drawImage(O.verre(), vx, vy);
      // les deux repères
      for (const s of [cible - TOL, cible + TOL]) {
        const y = fond - Math.round(s * 84);
        px(c, ENCRE, vx - 2, y - 1, 100, 4);
        for (let x = 0; x < 98; x += 7) px(c, issue === 'perdu' ? '#ff7a5a' : '#fbd35a', vx - 1 + x, y, 5, 2);
      }
      const penche = verse >= 0 && !issue;
      pose(c, O.verseuse(), penche ? 166 : 148, penche ? 40 : 34);
      if (issue === 'perdu' && n > cible) for (let k = 0; k < 10; k++) px(c, '#c4742f', vx + 4 + k * 9, fond - 84 + ((u / 6 + k * 13) % 90), 3, 5);
      gerbe(c, vx + 48, 90, issue === 'gagne' ? u : -1);
      // la vapeur
      for (let k = 0; k < 6 && n > 0.1; k++) px(c, 'rgba(255,250,236,.4)', vx + 40 + Math.sin(k + t / 200) * 8 + (k % 2) * 14, fond - h - 12 - ((k * 9 + t / 30) % 40), 3, 4);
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
    geste(g, x, y, t) {
      const s = visible(t);
      if (g !== 'bas' || !s || !pres(x, y, trous[s.trou][0], trous[s.trou][1] - 8, 19)) return;
      prise = { trou: s.trou, t };
      return 'gagne';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'moulins/soir', t);
      c.drawImage(O.butte(), 0, HP - 116);
      const s = prise ? { trou: prise.trou, t: prise.t - 200 } : visible(t);
      for (const [i, [a, b]] of trous.entries()) {
        const [x, y] = [a * 2, b * 2];
        pose(c, O.taupiniere(false), x, y);
        if (s?.trou === i) {
          const v = (t - s.t) / dure;
          const h = prise ? 44 - Math.min(26, u / 9) : 46 * Math.min(1, v * 7, (1 - v) * 7);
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
    geste(g, _x, _y, t) {
      if (g !== 'bas') return;
      tire = t;
      return t >= mord ? 'gagne' : 'perdu';
    },
    pas(t) {
      if (t >= mord + delai) return ['perdu', mord + delai];
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'lac/jour', t);
      const y = 142;
      const mordu = t >= mord && !issue;
      const pris = issue === 'gagne';
      const plonge = mordu ? 12 + Math.sin(t / 26) * 3 : Math.sin(t / 240) * 2;
      const leve = tire >= 0 ? Math.min(74, u / 3) : 0;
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
      const rond = mordu ? (t / 14) % 22 : (t / 60) % 26;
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
    geste(g, x, _y, t) {
      if (g !== 'bas' || t < fini) return;
      choisi = borne(Math.floor((x / L) * 3), 0, 2);
      return choisi === bon ? 'gagne' : 'perdu';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'cuisine', t);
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
      const montre = issue ? Math.min(46, u / 4) : 0;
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
    geste(g, x, y) {
      if (g === 'haut') return void (avant = null);
      if (pres(x, y, 80, 55, 7)) return;
      const a = Math.atan2(y - 55, x - 80);
      if (avant != null) {
        let e = a - avant;
        if (e > Math.PI) e -= 2 * Math.PI;
        if (e < -Math.PI) e += 2 * Math.PI;
        somme += e;
      }
      avant = a;
      if (Math.abs(somme) >= TOURS * 2 * Math.PI) return 'gagne';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'machine', t);
      const p = Math.min(1, Math.abs(somme) / (TOURS * 2 * Math.PI));
      // la fuite faiblit à mesure qu'on ferme
      for (let k = 0; k < 34 * (1 - p); k++) {
        const v = (t / 420 + k * 0.137) % 1;
        const s = 4 + v * 13;
        px(c, `rgba(226,240,246,${0.6 * (1 - v)})`, 250 + v * 62 - s / 2, 186 - v * 120 + Math.sin(k * 2.4 + t / 90) * (6 + v * 16) - s / 2, s, s);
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
    geste(g, a, b) {
      if (g === 'haut') return void (tenue = false);
      if (g === 'bas') tenue = pres(a, b, 80, y + 6, 24);
      if (!tenue) return;
      y = borne(b, y, BAS); // on ne referme pas
      if (y >= BAS) return 'gagne';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'lac/soir', t);
      renard(c, assis(issue === 'gagne' ? 'rit' : 'ouvert', t), x0, PIED);
      const s = O.tente();
      const yt = y * 2;
      const large = issue === 'gagne' ? 1 + u / 160 : 1;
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
      pose(c, O.tirette(), 160, yt + 16);
      if (!tenue && !issue) for (let k = 0; k < 3; k++) { const v = yt + 52 + k * 13 + ((t / 40) % 13); for (const m of [-1, 1]) for (let e = 0; e < 7; e++) px(c, '#fff8e0', 160 + m * e, v - e, 2, 2); }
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
    geste(g, _x, _y, t) {
      if (g !== 'bas') return;
      lache = ou(t);
      return Math.abs(lache - cible) <= tol ? 'gagne' : 'perdu';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'desert/soir', t);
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
      if (issue === 'perdu') {
        const w = depuis + v * 1.1;
        c.save();
        c.translate(Math.round(x + Math.sign(x - cible * 2) * Math.min(26, u / 12)), Math.min(PIED - 14, Math.round(w)));
        if (w > pose1) c.rotate(Math.sign(x - cible * 2) * Math.min(1.57, (w - pose1) / 60));
        c.drawImage(s, -26, -23);
        c.restore();
      } else {
        const w = Math.min(pose1, depuis + v);
        pose(c, s, x, w);
        if (issue && w === pose1) gerbe(c, x, pose1, u - 120);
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
    geste(g, x, y) {
      if (g !== 'bas' || y < 52) return;
      choisi = borne(Math.floor((x / L) * 3), 0, 2);
      return choisi === bon ? 'gagne' : 'perdu';
    },
    dessine(c, t, u) {
      poseDecor(c, 'velours', t);
      lueur(c, 160, 54, 58, '#fff3b4', 0.4);
      ombreSol(c, 160, 90, 30, 0.5);
      pose(c, choix[bon][1](), 160, 54 + Math.sin(t / 200) * 2);
      for (const [i, [nom, f]] of choix.entries()) {
        const x = 54 + i * 106;
        px(c, 'rgba(6,4,20,.5)', x - 40, 124, 92, 84);
        pose(c, O.carte(u >= 0 && i === bon ? 'bon' : i === choisi ? 'faux' : 'neutre'), x, 160);
        pose(c, ombre(`ombre:${nom}`, f(), '#4a2420'), x, 160);
      }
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
  /** Le rythme vient de monter */
  vite: boolean;
}

/** Durées par palier : le temps se resserre deux fois. */
const RYTHME = { normal: { n: [4, 3, 3], d: [3000, 2600, 2200] }, dur: { n: [5, 5, 5], d: [2700, 2200, 1800] } };

export function genRafale(rng: RNG, difficile = false): Manche[] {
  const { n, d } = RYTHME[difficile ? 'dur' : 'normal'];
  const paliers = n.flatMap((k, p) => Array.from({ length: k }, (_, i) => ({ d: d[p], vite: p > 0 && i === 0 })));
  const ordreTire = shuffle(rng, TOUS);
  return paliers.map((p, i) => ({ ...p, micro: ordreTire[i](rng, p.d, difficile) }));
}
