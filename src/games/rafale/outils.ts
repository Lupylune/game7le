/**
 * Ce que partagent les micro-jeux de Rafale : leur contrat (`Micro`), les bruits et le
 * temps que la page leur prête, et de quoi dessiner sur la scène.
 */
import type { BruitJeu } from '../../lib/bruitages';
import { dessineEffet } from '../../lib/accessoires';
import { squelette } from '../../lib/allures';
import { LOOK_DEFAUT, planche, type Look } from '../../lib/compagnon';
import { AXE, BATTEMENT, FOULEE, RECUL, SEMELLE, type Pose } from '../../lib/grille';
import { ENCRE } from '../../lib/matiere';
import type { RNG } from '../../lib/rng';
import { SOLP } from './decors';

export const [L, H] = [160, 110];
export type Ctx = CanvasRenderingContext2D;

export type Issue = 'gagne' | 'perdu';
export type Verdict = Issue | void;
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
  /** Le chemin à suivre du doigt, d'un trait, quand il y en a un (`scripts/rafale-solution.mjs`) */
  guide?(): [number, number][];
  /** Étapes franchies, quand il y en a (même usage) */
  etape?(): number;
}

/** `d` : durée accordée (ms) ; `dur` : défi difficile */
export type Fabrique = (rng: RNG, d: number, dur: boolean) => Micro;

/* ===== Ce que la page prête aux micro-jeux ===== */

export let emet: (b: BruitJeu, k?: number) => void = () => {};
/** Où vont les bruits des gestes : nulle part tant que l'épreuve n'est pas montée. */
export const brancheBruits = (f: typeof emet) => void (emet = f);
/** Temps du décor (ms) : il coule d'un micro-jeu à l'autre, consignes et verdicts compris */
export let amb = 0;
export const regleAmbiance = (ms: number) => void (amb = ms);

/* ===== Dessin ===== */

/** Pose un dessin, centré en (x, y) */
export function pose(c: Ctx, s: HTMLCanvasElement, x: number, y: number, miroir = false) {
  const [a, b] = [Math.round(x - s.width / 2), Math.round(y - s.height / 2)];
  if (!miroir) return c.drawImage(s, a, b);
  c.save();
  c.translate(a + s.width, b);
  c.scale(-1, 1);
  c.drawImage(s, 0, 0);
  c.restore();
}
export const px = (c: Ctx, teinte: string, x: number, y: number, l = 1, h = 1) => {
  c.fillStyle = teinte;
  c.fillRect(Math.round(x), Math.round(y), Math.round(l), Math.round(h));
};
export const boule = (c: Ctx, teinte: string, x: number, y: number, r: number) => {
  for (let j = -r; j <= r; j++) px(c, teinte, x - Math.sqrt(r * r - j * j), y + j, 2 * Math.sqrt(r * r - j * j));
};
/** Une ombre au sol, en ovale */
export function ombreSol(c: Ctx, x: number, y: number, l: number, force = 0.4) {
  for (let j = -3; j <= 3; j++) px(c, `rgba(12,8,24,${force})`, x - l * Math.sqrt(1 - (j / 3.6) ** 2), y + j, 2 * l * Math.sqrt(1 - (j / 3.6) ** 2));
}
export const ECLATS = ['#fff3b4', '#fbd35a', '#ffa3b0', '#7fc0e8', '#c8e68a'];
/** Une gerbe d'éclats après une réussite : ils jaillissent, tournent et retombent */
export function gerbe(c: Ctx, x: number, y: number, u: number, n = 16) {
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
export function poussiere(c: Ctx, x: number, y: number, u: number, l = 26, teinte = '#f3e2c4') {
  if (u < 0 || u > 380) return;
  const v = u / 380;
  for (let i = 0; i < 10; i++) {
    const s = Math.round((3 + (i % 3) * 2) * (1 - v)) + 1;
    const cote = i % 2 ? 1 : -1;
    px(c, teinte, x + cote * (l * 0.5 + v * l * (0.4 + (i % 5) * 0.2)) - s / 2, y - Math.sin(v * 2.4) * (3 + (i % 4) * 4) - s / 2, s, s);
  }
}
/** Tremblement de ce qui vient de rater */
export const secoue = (u: number) => (u < 0 || u > 300 ? 0 : Math.round(Math.sin(u / 16) * 5 * (1 - u / 300)));
/** Retombée élastique : dépasse un peu, puis se cale (de 0 à 1) */
export const rebond = (v: number) => (v >= 1 ? 1 : v <= 0 ? 0 : 1 + 2.7 * (v - 1) ** 3 + 1.7 * (v - 1) ** 2);
let look = LOOK_DEFAUT;
/** Le compagnon qui joue dans les scènes, habillé : celui du joueur */
export const porte = (l: Look) => void (look = l);
/** Le compagnon du joueur, pattes posées en (x, y) */
export function avatar(c: Ctx, p: Pose, x: number, y: number, saut = 0) {
  // bonds, vols et longues queues : son squelette dit de combien il s'écarte de sa place
  const q = squelette(p, look.compagnon);
  const monte = Math.round(saut + (q?.haut ?? 0));
  const dessin = Math.round(x + (q?.cote ?? 0));
  const [pied, s, vite] = [Math.round(y - saut * 0.7), amb / 1000, p.type === 'court'];
  ombreSol(c, x, y, monte > 6 ? 20 : 26, monte > 6 ? 0.25 : 0.4);
  dessineEffet(c, look.effet, Math.round(x), pied, s, vite, 'fond');
  c.drawImage(planche(p, look), dessin - AXE - RECUL, Math.round(y) - SEMELLE - monte);
  dessineEffet(c, look.effet, Math.round(x), pied, s, vite, 'devant');
}
export const court = (t: number): Pose => ({ type: 'court', f: Math.floor(t / 42) % FOULEE, a: 1 });
export const APLATI: Pose = { type: 'pose', tete: 0, regard: 'pleure', queue: 6, souffle: 0, oreille: false };
export const assis = (regard: 'ouvert' | 'rit', t = 0): Pose => ({ type: 'pose', tete: 1, regard, queue: Math.floor(t / 80) % BATTEMENT, souffle: Math.round((1 - Math.cos(t / 400)) * 2) / 4, oreille: false });
/** La chaussée, où passent les pattes */
export const PIED = SOLP + 9;

export const pres = (x: number, y: number, a: number, b: number, r: number) => Math.hypot(x - a, y - b) <= r;
export const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const entre = (rng: RNG, a: number, b: number) => a + rng() * (b - a);
export const doux = (v: number) => ((v = borne(v, 0, 1)), v * v * (3 - 2 * v));
