import type { Fenetre, GameDef } from './types';
import { LANCEMENT, seededRng, shuffle } from '../lib/rng';
import LeMot from './LeMot';
import Croises from './Croises';
import Paire from './Paire';
import Sudoku from './Sudoku';
import Reines from './Reines';
import Demineur from './Demineur';
import Nonogramme from './Nonogramme';
import Ratiole from './Ratiole';
import Melimelo from './Melimelo';
import Chromal from './Chromal';
import Trace from './Trace';
import Dactylo from './Dactylo';
import Echecs from './Echecs';
import Pokedle from './Pokedle';
import Atlas from './Atlas';
import Tempo from './Tempo';
import Ricochet from './Ricochet';

/**
 * Dates repères de l'historique du tirage. Le tirage d'un jour n'utilise que
 * les jeux présents ce jour-là (`GameDef.tirage` / `GameDef.defi`), si bien
 * qu'ajouter ou retirer un mini-jeu ne rejoue jamais les archives : les jours
 * déjà passés gardent exactement le tirage qu'ils ont eu.
 *
 * Deux règles à respecter en ajoutant un jeu :
 * 1. **l'ajouter à la fin de `JEUX`** et ne jamais réordonner les entrées
 *    existantes — le tirage est un mélange de ce tableau, tout déplacement
 *    changerait les tirages passés ;
 * 2. lui donner une fenêtre `tirage.depuis` (et `defi.depuis`) qui commence
 *    **après** la mise en ligne : le jour en cours, déjà joué par certains, ne
 *    doit pas changer.
 *
 * Les jeux arrivés avant ce mécanisme (Pokédle, Atlas) sont datés du lancement,
 * et Chromal/Atlas n'ont pas de fenêtre `defi` du tout : les tirages passés
 * restent alors ceux qu'affiche le site aujourd'hui. Le mécanisme ne vaut donc
 * que pour les ajouts et retraits à venir, à partir de Tempo.
 */
const DEFI_LANCEMENT = '2026-07-13'; // lundi de la semaine où le défi difficile est arrivé

export const JEUX: GameDef[] = [
  {
    id: 'lemot',
    nom: 'Le Mot',
    regles: 'Devinez le mot de 5 lettres en 6 essais maximum.',
    reglesDifficile: 'Devinez le mot de 8 lettres en 6 essais maximum.',
    aide: [
      'Vert = lettre bien placée.',
      'Orange = lettre présente, mais ailleurs dans le mot.',
      'Gris = lettre absente du mot.',
    ],
    enBref: ['5 lettres', '8 lettres'],
    scoring: [
      ['1 à 3 essais', -15],
      ['4 essais', -10],
      ['5 essais', -5],
      ['6 essais', 0],
      ['Mot non trouvé', 60, '+90 s au défi'],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: LeMot,
  },
  {
    id: 'croises',
    nom: 'Mini Croisés',
    regles: 'Remplissez la mini-grille de mots croisés — la première lettre de chaque mot est donnée.',
    reglesDifficile:
      'Remplissez la mini-grille de mots croisés — vocabulaire plus rare, première lettre de chaque mot donnée.',
    enBref: ['mots courants', 'mots plus rares'],
    scoring: [
      ['Résolu sans aide', -10],
      ['Révéler une lettre', 8],
      ['Vérifier', 20],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Croises,
  },
  {
    id: 'paire',
    nom: 'Paire',
    regles: '3 ★ et 3 ● par ligne et colonne, jamais 3 identiques à la suite. « = » impose l’égalité, « × » la différence.',
    aide: [
      'Clic sur une case : vide → ★ → ● → vide.',
    ],
    scoring: [
      ['Résolu', -10],
      ['Vérifier', 20, 'après 30 s'],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    Component: Paire,
  },
  {
    id: 'sudoku',
    nom: 'Mini Sudoku',
    regles: 'Chiffres 1 à 6 : une fois par ligne, colonne et bloc 2×3.',
    reglesDifficile: 'Chiffres 1 à 9 : une fois par ligne, colonne et bloc 3×3 — peu d’indices.',
    enBref: ['grille 6×6', 'grille 9×9'],
    scoring: [
      ['Résolu', -10],
      ['Vérifier', 20],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Sudoku,
  },
  {
    id: 'reines',
    nom: 'Reines',
    regles: 'Placez 6 reines : une par ligne, colonne et région colorée, jamais deux qui se touchent.',
    reglesDifficile:
      'Placez 8 reines : une par ligne, colonne et région colorée, jamais deux qui se touchent.',
    aide: [
      'Deux reines ne se touchent jamais, même en diagonale.',
      'Clic sur une case : vide → reine → croix → vide.',
    ],
    enBref: ['6 reines', '8 reines'],
    scoring: [
      ['Résolu', -5],
      ['Vérifier', 20],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Reines,
  },
  {
    id: 'demineur',
    nom: 'Démineur',
    regles:
      'Grille 12×12, 20 mines. Creusez la case marquée en premier : la grille est la même pour tous. Tout se déduit ensuite, aucun pari nécessaire.',
    reglesDifficile:
      'Grille 24×24, 80 mines. Creusez la case marquée en premier : la grille est la même pour tous. Tout se déduit ensuite, aucun pari nécessaire.',
    aide: [
      'Clic droit, ou mode « drapeau » : marquer une mine.',
      'Clic sur un chiffre qui a tous ses drapeaux : ouvrir les cases autour.',
    ],
    enBref: ['12×12, 20 mines', '24×24, 80 mines'],
    scoring: [
      ['Grille nettoyée', -15, '−30 s au défi'],
      ['Mine touchée', [120, 30], 'selon le temps passé'],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Demineur,
  },
  {
    id: 'nonogramme',
    nom: 'Nonogramme',
    regles: 'Noircissez les cases selon les indices de chaque ligne et colonne.',
    reglesDifficile:
      'Noircissez les cases selon les indices de chaque ligne et colonne — grille 15×15.',
    aide: [
      'Clic : remplir.',
      'Clic droit : poser une croix.',
      'Maintenez et glissez pour peindre plusieurs cases.',
    ],
    enBref: ['grille 8×8', 'grille 15×15'],
    scoring: [
      ['Résolu', -10],
      ['Vérifier', 20, 'après 30 s'],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Nonogramme,
  },
  {
    id: 'ratiole',
    nom: 'Ratiole',
    regles: 'Coupez chaque forme d’un trait droit pour atteindre son ratio cible — 3 formes à la suite.',
    aide: [
      'Tracez une droite qui coupe la forme selon le ratio cible.',
      'Une seule tentative par forme.',
    ],
    scoring: [
      ['Coupe parfaite', -7],
      ['Coupe très ratée', 15],
      ['Une seule tentative par forme'],
    ],
    skip: null,
    tirage: { depuis: LANCEMENT },
    Component: Ratiole,
  },
  {
    id: 'melimelo',
    nom: 'Mélimélo',
    regles: 'Six lettres se révèlent une par une puis se masquent : retrouvez le mot qui les utilise toutes.',
    reglesDifficile:
      'Huit lettres se révèlent une par une puis se masquent : retrouvez le mot qui les utilise toutes.',
    enBref: ['6 lettres', '8 lettres'],
    scoring: [
      ['Mot trouvé', -8],
      ['Mauvaise réponse', 10],
      ['Revoir les lettres', 10],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Melimelo,
  },
  {
    id: 'chromal',
    nom: 'Chromal',
    regles: '10 niveaux : cliquez la case légèrement différente parmi les 6. Un mauvais clic = éliminé.',
    reglesDifficile:
      '10 niveaux : cliquez la case légèrement différente parmi les 16. Un mauvais clic = éliminé.',
    enBref: ['6 cases', '16 cases'],
    scoring: [
      ['10 niveaux réussis', -15],
      ['Éliminé', [35, -10], 'du niveau 1 au niveau 10'],
    ],
    skip: { apresS: 45, penaliteS: 60 },
    tirage: { depuis: LANCEMENT },
    // Pas de `defi` : la case parmi 16 tient trop de la perception pour le défi
    Component: Chromal,
  },
  {
    id: 'trace',
    nom: 'Tracé',
    regles:
      'Un segment dessine la forme puis s’efface : reproduisez-la de mémoire, d’un seul trait.',
    aide: [
      'Attendez la fin du segment avant de dessiner.',
      'Une seule tentative.',
    ],
    scoring: [
      ['Précision 100 %', -40],
      ['Précision 0 %', 90],
      ['Revoir le tracé', 10],
      ['Une seule tentative'],
    ],
    skip: null,
    tirage: { depuis: LANCEMENT },
    tempsReel: true,
    Component: Trace,
  },
  {
    id: 'dactylo',
    nom: 'Dactylo',
    regles: 'Recopiez la phrase le plus vite possible — seule la bonne lettre fait avancer.',
    reglesDifficile:
      'Recopiez la phrase (deux fois plus longue) le plus vite possible — seule la bonne lettre fait avancer.',
    aide: [
      'Chaque erreur compte.',
    ],
    enBref: ['12 mots', '24 mots'],
    scoring: [
      ['Sans faute', -15],
      ['1 à 5 fautes', -10],
      ['6 fautes et plus', -5],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Dactylo,
  },
  {
    id: 'echecs',
    nom: 'Échecs',
    regles: 'Un puzzle Lichess : l’adversaire vient de jouer, menez l’attaque jusqu’au mat.',
    reglesDifficile:
      'Un puzzle Lichess corsé : l’adversaire vient de jouer, menez l’attaque jusqu’au mat.',
    aide: [
      'Glissez la pièce, ou cliquez son départ puis son arrivée.',
      'Mauvais coup : +10 s.',
    ],
    enBref: ['mat en 1 ou 2', 'mat en 2 ou 3'],
    scoring: [
      ['Mat en 1 coup', -15],
      ['Mat en 2 coups', -22],
      ['Mauvais coup', 10],
      ['Indice', 15],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Echecs,
  },
  {
    id: 'pokedle',
    nom: 'Pokédle',
    regles:
      'Devinez le Pokémon (génération 1) en 8 essais : chaque proposition révèle type, stade, couleur et habitat.',
    reglesDifficile:
      'Devinez le Pokémon (toutes générations) en 12 essais : chaque proposition révèle type, stade, couleur et génération.',
    aide: [
      'Vert = exact.',
      'Orange (types) = ce type est dans l’autre emplacement.',
      '↑ / ↓ = valeur cible plus haute / plus basse.',
      'Génération 1 uniquement.',
    ],
    aideDifficile: [
      'Vert = exact.',
      'Orange (types) = ce type est dans l’autre emplacement.',
      '↑ / ↓ = valeur cible plus haute / plus basse.',
      'Toutes générations.',
    ],
    enBref: ['1re génération', 'toutes générations'],
    scoring: [
      ['1 à 3 essais', -15],
      ['4 ou 5 essais', -10],
      ['6 à 8 essais', -5],
      ['Non trouvé', 60, '+180 s au défi'],
      ['Au défi : 12 essais, paliers à 4, 8 et 12'],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Pokedle,
  },
  {
    id: 'atlas',
    nom: 'Atlas',
    regles:
      'Un panorama 360° d’un lieu du monde : explorez-le puis placez votre marqueur sur la carte pour deviner où vous êtes.',
    aide: [
      'Explorez le panorama, puis cliquez sur la carte pour situer le lieu.',
      'Validez avec « Deviner ».',
    ],
    scoring: [
      ['À moins de 100 m', -35],
      ['Très loin', [120, 60], 'selon le temps passé'],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    Component: Atlas,
  },
  {
    id: 'tempo',
    nom: 'Tempo',
    regles:
      'Cinq durées pulsent une à une : reproduisez chacune de mémoire en maintenant l’appui (ou la barre d’espace).',
    reglesDifficile:
      'Cinq durées (0,5 à 6 s) pulsent une à une : reproduisez chacune de mémoire, à l’aveugle et sans compteur.',
    aide: [
      'Ressentez la durée de la pulsation : aucun décompte.',
      'Maintenez le clic (ou la barre d’espace) exactement aussi longtemps.',
      'Plus votre durée est proche de la cible, plus la manche rapporte.',
    ],
    enBref: ['compteur visible', 'sans compteur'],
    scoring: [
      ['Précision 100 %', -30],
      ['Précision 0 %', 45],
      ['Une seule tentative par durée'],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    // Sorti du tirage quotidien à partir du 2026-09-16 (borne exclusive) : le
    // 15 est déjà en cours de jeu, son tirage ne doit pas bouger. Comme pour le
    // défi, le retrait passe par la fenêtre et non par la suppression de
    // l'entrée — les jours passés qui l'ont tiré rejouent le pool qu'ils ont
    // connu, et `JEU_PAR_ID` résout toujours leurs runs.
    tirage: { depuis: '2026-08-04', retire: '2026-09-16' },
    // Sorti du pool du défi à partir du lundi 2026-09-14 : la semaine en cours
    // (lundi 2026-09-07) était déjà jouée, son tirage ne devait pas bouger.
    defi: { depuis: '2026-08-10', retire: '2026-09-14' },
    tempsReel: true,
    Component: Tempo,
  },
  {
    id: 'ricochet',
    nom: 'Ricochet',
    regles:
      'Les robots glissent jusqu’au premier obstacle : amenez le robot ciblé sur sa cible en un minimum de coups.',
    reglesDifficile:
      'Les robots glissent jusqu’au premier obstacle : cinq cibles à enchaîner sur le même plateau, les robots restant où vous les laissez d’une cible à la suivante.',
    aide: [
      'Un robot glisse jusqu’à un mur, le bloc central ou un autre robot.',
      'Cliquez un robot, puis sa case d’arrivée (ou les flèches du clavier).',
      'Résoudre à l’optimum vaut −30 s ; chaque tranche de 3 coups au-delà retire 10 s de ce bonus, jusqu’à +10 s au pire.',
    ],
    aideDifficile: [
      'Un robot glisse jusqu’à un mur, le bloc central ou un autre robot.',
      'Cliquez un robot, puis sa case d’arrivée (ou les flèches du clavier).',
      'Résoudre à l’optimum vaut −50 s ; chaque tranche de 5 coups au-delà retire 10 s de ce bonus, jusqu’à +10 s au pire.',
    ],
    enBref: ['1 cible', '5 cibles à la suite'],
    scoring: [
      ['Au plus court', -30, '−50 s au défi'],
      ['1 à 3 coups de trop', -20],
      ['4 à 6 de trop', -10],
      ['7 à 9 de trop', 0],
      ['10 de trop et plus', 10],
      ['Indice', 15],
      ['Recommencer', 10],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: '2026-09-10' },
    defi: { depuis: '2026-09-14' },
    Component: Ricochet,
  },
];

export const JEU_PAR_ID = new Map(JEUX.map((j) => [j.id, j]));

export const JEUX_PAR_JOUR = 7;

const dans = (f: Fenetre | undefined, date: string) =>
  !!f && f.depuis <= date && (!f.retire || date < f.retire);

/**
 * Le pool du tirage quotidien tel qu'il était (ou sera) à cette date, dans
 * l'ordre de `JEUX` : c'est lui qu'on mélange, donc un jour passé retrouve
 * exactement le pool — et donc le tirage — qu'il a connu.
 */
export function jeuxDuPool(date: string): GameDef[] {
  return JEUX.filter((j) => dans(j.tirage, date));
}

/** Pool du défi hebdomadaire difficile pour la semaine du lundi donné. */
export function poolDefi(lundi: string): GameDef[] {
  return JEUX.filter((j) => dans(j.defi, lundi));
}

/** Les 7 épreuves du jour, tirées au sort dans le pool du jour (même tirage pour tous). */
export function jeuxDuJour(date: string): GameDef[] {
  return shuffle(seededRng(`game7le:${date}:selection`), jeuxDuPool(date)).slice(0, JEUX_PAR_JOUR);
}

/**
 * Les 7 épreuves du défi difficile de la semaine (identifiée par son lundi),
 * tirées au sort dans le pool de cette semaine — même tirage pour tous.
 */
export function jeuxDefiSemaine(lundi: string): GameDef[] {
  return shuffle(seededRng(`game7le:defi:${lundi}:selection`), poolDefi(lundi)).slice(
    0,
    JEUX_PAR_JOUR,
  );
}

/**
 * Les 7 épreuves d'une course en salon. La graine commence par sa date : le pool
 * est celui de ce jour-là chez tout le monde, même si minuit passe entre-temps.
 * Sans Atlas : son image dépend du réseau de chacun, la course ne serait pas la
 * même pour tous.
 */
export function jeuxCourse(graine: string): GameDef[] {
  return shuffle(
    seededRng(`game7le:salon:${graine}:selection`),
    jeuxDuPool(graine.slice(0, 10)).filter((j) => j.id !== 'atlas'),
  ).slice(0, JEUX_PAR_JOUR);
}
