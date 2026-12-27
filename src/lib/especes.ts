/**
 * Les onze compagnons du vestiaire : le même squelette (`renard.ts`), chacun avec
 * son pelage, sa tête, sa queue et sa robe. Ajouter un animal, c'est ajouter une
 * entrée ici.
 */
import { matiere, NOIR, type Matiere } from './grille';

/** La forme de l'œil fait le caractère : une par compagnon. */
export type Oeil = 'vif' | 'fendu' | 'bille' | 'percant' | 'ruse' | 'reptile' | 'reveur' | 'glacial' | 'bouton' | 'masque' | 'felin';

export interface Espece {
  poil: Matiere;
  /** Joues, poitrail et bout de la queue */
  ventre: Matiere;
  /** Chaussettes */
  patte: Matiere;
  /** Creux de l'oreille : lumière, ombre */
  conque: [string, string];
  /** Iris : ombre, teinte, éclat ; et le fard ou le sourcil */
  oeil: { forme: Oeil; iris: [string, string, string]; fard: string };
  truffe: string;
  oreilles: 'pointe' | 'chat' | 'lapin' | 'cornes' | 'ronde' | 'bois';
  /** Le bout des oreilles est trempé dans la teinte des chaussettes */
  encre?: boolean;
  queue: 'panache' | 'triple' | 'annelee' | 'fine' | 'epaisse' | 'pompon' | 'dragon';
  museau: 'long' | 'court';
  /** Joues en bataille, ou rondes */
  touffes?: boolean;
  /** Robe : rayures, rosettes ou mouchetures, et leur teinte */
  robe?: ['rayures' | 'rosettes' | 'points', string];
  /** Marques peintes sur le front */
  marque?: string;
  /** Masque autour des yeux */
  masque?: string;
  moustaches?: string;
  ailes?: Matiere;
}

export const ESPECES = {
  renard: {
    poil: matiere('#f08a38', '#cf6127', '#ffb35c', '#4a1c1c'), ventre: matiere('#fff3dc', '#e8c8a2', '#ffffff', '#4a1c1c'), patte: matiere('#5e302f', '#40202a', '#7d4640', NOIR),
    conque: ['#ffd3b4', '#e89a80'], oeil: { forme: 'vif', iris: ['#8a4516', '#f2ab3c', '#ffe08a'], fard: '#cf6127' }, truffe: NOIR,
    oreilles: 'pointe', encre: true, queue: 'panache', museau: 'long', touffes: true,
  },
  chat: {
    poil: matiere('#544c74', '#38325a', '#857ca8', '#1e1830'), ventre: matiere('#7a7299', '#5a5280', '#9c94b8', '#1e1830'), patte: matiere('#f4eefa', '#bfb4d4', '#ffffff', '#2c2444'),
    conque: ['#f0a8bc', '#c0708e'], oeil: { forme: 'fendu', iris: ['#4f9a34', '#b4e04c', '#f0ff9a'], fard: '#38325a' }, truffe: '#f08aa4',
    oreilles: 'chat', queue: 'fine', museau: 'court', moustaches: '#efe8fa',
  },
  ours: {
    poil: matiere('#96603a', '#6c3f28', '#c48c58', '#3a1c14'), ventre: matiere('#e2bc92', '#bd8f64', '#f4d8b4', '#3a1c14'), patte: matiere('#5c3824', '#40241a', '#7c5036', '#2a1410'),
    conque: ['#e0ac84', '#b0785a'], oeil: { forme: 'bouton', iris: ['#6a4028', '#a86c40', '#e0a878'], fard: '#6c3f28' }, truffe: '#2a1410',
    oreilles: 'ronde', queue: 'pompon', museau: 'court',
  },
  lapin: {
    poil: matiere('#fbf3e4', '#dcc6ac', '#ffffff', '#5a3a3c'), ventre: matiere('#ffffff', '#ead9c8', '#ffffff', '#5a3a3c'), patte: matiere('#fff6e8', '#dcc4ac', '#ffffff', '#5a3a3c'),
    conque: ['#ffc0c4', '#e88a98'], oeil: { forme: 'bille', iris: ['#a83458', '#ee6a8a', '#ffc0cc'], fard: '#dcc6ac' }, truffe: '#ee7a92',
    oreilles: 'lapin', queue: 'pompon', museau: 'court',
  },
  loup: {
    poil: matiere('#8b9ab6', '#5f6f90', '#c0cde2', '#232a42'), ventre: matiere('#f4f8fe', '#c4d0e4', '#ffffff', '#232a42'), patte: matiere('#434e6a', '#2e3650', '#66749a', '#1c2236'),
    conque: ['#dccada', '#a890ac'], oeil: { forme: 'percant', iris: ['#2c78b4', '#5cc4f4', '#d4f6ff'], fard: '#343e5c' }, truffe: '#1c2236',
    oreilles: 'pointe', encre: true, queue: 'panache', museau: 'long', touffes: true,
  },
  raton: {
    poil: matiere('#9896a6', '#6c6a7e', '#c8c6d4', '#28263a'), ventre: matiere('#f6f4fa', '#ccc8d8', '#ffffff', '#28263a'), patte: matiere('#403e52', '#2c2a3c', '#5e5c74', '#1c1a2a'),
    conque: ['#ecd2d2', '#b494a0'], oeil: { forme: 'masque', iris: ['#c08a2c', '#f6cb58', '#fff0a8'], fard: '#403e52' }, truffe: '#1c1a2a',
    oreilles: 'ronde', queue: 'annelee', museau: 'long', touffes: true, masque: '#4a485e',
  },
  dragon: {
    poil: matiere('#45b482', '#258268', '#98e8a4', '#103a40'), ventre: matiere('#fdeaa8', '#dcb868', '#fff8d4', '#103a40'), patte: matiere('#2c8a70', '#1c6058', '#52b48c', '#103a40'),
    conque: ['#f4e2a4', '#c8a45c'], oeil: { forme: 'reptile', iris: ['#e2763a', '#ffc63c', '#fff2a0'], fard: '#1c6058' }, truffe: '#103a40',
    oreilles: 'cornes', queue: 'dragon', museau: 'long', ailes: matiere('#f08a48', '#c0522c', '#ffb878', '#5a1c1c'),
  },
  faon: {
    poil: matiere('#cc8a50', '#a0623a', '#efb880', '#4a2418'), ventre: matiere('#fff4e2', '#e6c8a4', '#ffffff', '#4a2418'), patte: matiere('#6e442c', '#4e2e20', '#90603e', '#2e1812'),
    conque: ['#fbcdb4', '#dc9680'], oeil: { forme: 'reveur', iris: ['#7a4422', '#c88248', '#ffd9a0'], fard: '#4a2418' }, truffe: '#2e1812',
    oreilles: 'bois', queue: 'pompon', museau: 'long', robe: ['points', '#fff0d8'],
  },
  panthere: {
    poil: matiere('#e4e9f4', '#b0bad2', '#ffffff', '#363e5c'), ventre: matiere('#ffffff', '#d0d8ea', '#ffffff', '#363e5c'), patte: matiere('#ccd4e6', '#98a4c0', '#eef2fa', '#363e5c'),
    conque: ['#f0c4d2', '#c08ca4'], oeil: { forme: 'glacial', iris: ['#2c80ac', '#62d8f4', '#e0ffff'], fard: '#7482a6' }, truffe: '#d0809a',
    oreilles: 'ronde', queue: 'epaisse', museau: 'court', robe: ['rosettes', '#6a7698'], moustaches: '#ffffff',
  },
  kitsune: {
    poil: matiere('#fdf6f2', '#d6c4d6', '#ffffff', '#4c2440'), ventre: matiere('#ffe2dc', '#efb8bc', '#fff4f0', '#4c2440'), patte: matiere('#dc4a44', '#a02c3a', '#f47c66', '#501428'),
    conque: ['#f49aa0', '#cc5a6c'], oeil: { forme: 'ruse', iris: ['#a8481c', '#ffb83a', '#fff0a0'], fard: '#dc4a44' }, truffe: '#7a2034',
    oreilles: 'pointe', encre: true, queue: 'triple', museau: 'long', touffes: true, marque: '#dc4a44',
  },
  tigre: {
    poil: matiere('#f59a34', '#cc6a20', '#ffc468', '#4a1c14'), ventre: matiere('#fff8ea', '#ecd0ac', '#ffffff', '#4a1c14'), patte: matiere('#fff4e2', '#dcb890', '#ffffff', '#4a1c14'),
    conque: ['#ffdcc4', '#dc9c80'], oeil: { forme: 'felin', iris: ['#b87a14', '#ffd23c', '#fff6a8'], fard: '#3a1a1c' }, truffe: '#e06a78',
    oreilles: 'ronde', queue: 'fine', museau: 'court', robe: ['rayures', '#4a1e1c'], moustaches: '#fff8ea',
  },
} satisfies Record<string, Espece>;

/** Deux teintes mêlées, `p` de la première */
export function mele(a: string, b: string, p: number): string {
  const v = (h: string, i: number) => parseInt(h.slice(1 + 2 * i, 3 + 2 * i), 16);
  return `#${[0, 1, 2].map((i) => Math.round(v(a, i) * p + v(b, i) * (1 - p)).toString(16).padStart(2, '0')).join('')}`;
}

/** Celui qu'on est en train de dessiner, et ses matières dans l'ombre : membres du fond */
export let E: Espece = ESPECES.renard;
export let POIL_FOND: Matiere;
export let PATTE_FOND: Matiere;
export function revet(e: Espece) {
  E = e;
  const b = mele(e.poil.ombre, e.poil.trait, 0.92), p = mele(e.patte.ombre, e.patte.trait, 0.94);
  POIL_FOND = matiere(b, mele(e.poil.ombre, e.poil.trait, 0.62), b, mele(e.poil.trait, NOIR, 0.6));
  PATTE_FOND = matiere(p, mele(e.patte.ombre, e.patte.trait, 0.5), p, e.patte.trait);
}
revet(E);
/** Sur le ventre, pas de lumière en plus : il est déjà clair */
export const mat = (m: Matiere): Matiere => ({ ...m, clair: m.base });
