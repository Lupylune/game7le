/**
 * Le monde de Game7le, en pixels : neuf lieux que le renard traverse de gauche
 * à droite pendant un run — le lac de l'accueil, sept contrées (une par
 * épreuve), puis le sanctuaire où attend le coffre, au pied d'Yggdrasil.
 *
 * Ici, la liste des lieux et leurs mesures. Chacun est décrit dans `lieux/`, peint avec
 * les outils de `pinceau.ts`, et tenu prêt à défiler par `scene.ts` ; `lib/voyage.ts`
 * les met en scène. L'heure réelle (`lib/heure.ts`) décide du ciel, de l'astre et de la
 * lumière.
 */
import type { Moment } from './heure';
import { dit } from './langue';
import { LIEUX } from './lieux';
import { trame } from './pinceau';
import { atelier } from './atelier';
import { Decor, L as MAQUETTE, SOL as SOL_MAQUETTE, type Gabarit } from './scene';

export type { Decor, Gabarit };

/** Côté d'un pixel du décor, en pixels CSS. Entier : la grille reste nette. */
export function taillePixel(): number {
  return Math.max(2, Math.floor(Math.min(window.innerWidth / 320, window.innerHeight / 240)));
}

/** Ligne de marche, en part de la hauteur */
export const SOL = 0.72;
export function gabarit(L: number, H: number): Gabarit {
  return { L, H, sol: Math.round(H * SOL), M: Math.round(L * 0.25), MS: Math.round(L * 0.6) };
}


/** Le sanctuaire, dernier lieu : c'est là qu'est le coffre */
export const SANCTUAIRE = LIEUX.length - 1;
export const NOMS_LIEUX = [
  dit('Le lac du départ', 'The home lake'),
  dit('La forêt aux lucioles', 'The firefly forest'),
  dit('La plaine des moulins', 'The windmill plain'),
  dit('Le désert des colosses', 'The desert of giants'),
  dit('Les îles célestes', 'The sky islands'),
  dit('Les cimes de givre', 'The frost peaks'),
  dit('Les terres de braise', 'The ember lands'),
  dit('La citadelle du dragon', 'The dragon citadel'),
  dit("Le sanctuaire de l'aube", 'The dawn shrine'),
];
/** Rang d'un lieu, par son nom de code */
export const rangLieu = (id: string) => LIEUX.findIndex((l) => l.id === id);

export const decor = (i: number, g: Gabarit, m: Moment) => new Decor(LIEUX[i], i, g, m, atelier());

/** Où tombe un point de la maquette d'un lieu, sur un écran de cette largeur */
const surEcran = (i: number, x: number, L: number) => x + Math.round((LIEUX[i].foyer / MAQUETTE) * L) - LIEUX[i].foyer;

/** Le feu de camp de l'accueil : le renard dort à côté */
export const feuX = (L: number) => surEcran(0, 456, L);
/** Entre la grande racine et le cerf ; ramené à l'écran sur un téléphone */
export const coffreX = (L: number) => Math.min(surEcran(SANCTUAIRE, 366, L), L - 26);
/** Ce que le phare occupe à l'écran, îlot et fanion compris : c'est un bouton (`Scene`). */
export function cadrePhare(L: number, H: number) {
  return { x: surEcran(0, 350, L), y: gabarit(L, H).sol - SOL_MAQUETTE + 40, l: 70, h: 106 };
}

const K = '#2a1a1c';
const COFFRE = {
  ferme: ['..KKKKKKKKKKKKKKKK..', '.KnnnnnnyyyynnnnnnK.', 'KnmmmmmmyyyymmmmmmnK', 'KnmmmmmmyyyymmmmmmnK', 'KyyyyyyyyyyyyyyyyyyK', 'KKKKKKKKyKKyKKKKKKKK', 'KnnnnnnnyKKynnnnnnnK', 'KnNNNNNNyyyyNNNNNNnK', 'KnNNNNNNNNNNNNNNNNnK', 'KnNNNNNNNNNNNNNNNNnK', 'KyyyyyyyyyyyyyyyyyyK', 'KKKKKKKKKKKKKKKKKKKK'],
  ouvert: ['.KKKKKKKKKKKKKKKKKK.', 'KnNNNNNNyyyyNNNNNNnK', 'KnNNNNNNNNNNNNNNNNnK', 'KyyyyyyyyyyyyyyyyyyK', 'KKKKKKKKKKKKKKKKKKKK', 'KwyywyrywwyybywyywyK', 'KyywyyyywyyywyyyywyK', 'KyyyyyyyyyyyyyyyyyyK', 'KnnnnnnnyKKynnnnnnnK', 'KnNNNNNNyyyyNNNNNNnK', 'KnNNNNNNNNNNNNNNNNnK', 'KyyyyyyyyyyyyyyyyyyK', 'KKKKKKKKKKKKKKKKKKKK'],
  teintes: { K, n: '#c07a40', m: '#d8935a', N: '#8a4e2c', y: '#f4c84a', w: '#fffbe0', r: '#e2553f', b: '#5fc8d8' },
};
const px = (c: CanvasRenderingContext2D, t: string, x: number, y: number, l = 1, h = 1) => {
  c.fillStyle = t;
  c.fillRect(Math.round(x), Math.round(y), Math.round(l), Math.round(h));
};
export function dessineCoffre(c: CanvasRenderingContext2D, x: number, sol: number, ouvert: boolean, t: number) {
  if (ouvert) {
    for (let y = 0; y < sol; y++) for (let i = -10 - y * 0.12; i < 10 + y * 0.12; i++) if (trame(Math.round(i) & 3, y) > 0.55 + (y / sol) * 0.45) px(c, '#fff6c8', x + i, sol - 9 - y);
    for (let i = 0; i < 9; i++) px(c, i % 2 ? '#fffbe0' : '#ffd23f', x - 12 + ((i * 7) % 25), sol - 14 - ((t * 1.3 + i * 9) % 60), 2, 2);
  }
  const d = ouvert ? COFFRE.ouvert : COFFRE.ferme;
  // doublé : un coffre à la taille du renard
  d.forEach((ligne, j) => [...ligne].forEach((k, i) => { const u = COFFRE.teintes[k as keyof typeof COFFRE.teintes]; if (u) px(c, u, x - 20 + i * 2, sol + 3 - (d.length - j) * 2, 2, 2); }));
}
