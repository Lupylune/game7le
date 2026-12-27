import type { Fenetre, GameDef } from './types';
import { nomJeu } from '../lib/noms';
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
import Rafale from './Rafale';
import { dit } from '../lib/langue';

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
    nom: nomJeu('lemot'),
    regles: dit('Devinez le mot de 5 lettres en 6 essais maximum.', 'Guess the 5-letter word in 6 tries or fewer.'),
    reglesDifficile: dit('Devinez le mot de 8 lettres en 6 essais maximum.', 'Guess the 8-letter word in 6 tries or fewer.'),
    aide: [
      dit('Vert = lettre bien placée.', 'Green = right letter, right spot.'),
      dit('Orange = lettre présente, mais ailleurs dans le mot.', 'Orange = letter is in the word, but elsewhere.'),
      dit('Gris = lettre absente du mot.', 'Gray = letter is not in the word.'),
    ],
    enBref: [dit('5 lettres', '5 letters'), dit('8 lettres', '8 letters')],
    scoring: [
      [dit('1 à 3 essais', '1 to 3 tries'), -15],
      [dit('4 essais', '4 tries'), -10],
      [dit('5 essais', '5 tries'), -5],
      [dit('6 essais', '6 tries'), 0],
      [dit('Mot non trouvé', 'Word not found'), 60, dit('+90 s au défi', '+90 s in the challenge')],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: LeMot,
  },
  {
    id: 'croises',
    nom: nomJeu('croises'),
    regles: dit('Remplissez la mini-grille de mots croisés — la première lettre de chaque mot est donnée.', 'Fill in the mini crossword — the first letter of each word is given.'),
    reglesDifficile:
      dit('Remplissez la mini-grille de mots croisés — vocabulaire plus rare, première lettre de chaque mot donnée.', 'Fill in the mini crossword — rarer vocabulary, first letter of each word given.'),
    enBref: [dit('mots courants', 'common words'), dit('mots plus rares', 'rarer words')],
    scoring: [
      [dit('Résolu sans aide', 'Solved without help'), -10],
      [dit('Révéler une lettre', 'Reveal a letter'), 8],
      [dit('Vérifier', 'Check'), 20],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Croises,
  },
  {
    id: 'paire',
    nom: nomJeu('paire'),
    regles: dit('3 ★ et 3 ● par ligne et colonne, jamais 3 identiques à la suite. « = » impose l’égalité, « × » la différence.', '3 ★ and 3 ● per row and column, never 3 of the same in a row. “=” means equal, “×” means different.'),
    aide: [
      dit('Clic sur une case : vide → ★ → ● → vide.', 'Click a square: empty → ★ → ● → empty.'),
    ],
    scoring: [
      [dit('Résolu', 'Solved'), -10],
      [dit('Vérifier', 'Check'), 20, dit('après 30 s', 'after 30 s')],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    Component: Paire,
  },
  {
    id: 'sudoku',
    nom: nomJeu('sudoku'),
    regles: dit('Chiffres 1 à 6 : une fois par ligne, colonne et bloc 2×3.', 'Digits 1 to 6: once per row, column and 2×3 box.'),
    reglesDifficile: dit('Chiffres 1 à 9 : une fois par ligne, colonne et bloc 3×3 — peu d’indices.', 'Digits 1 to 9: once per row, column and 3×3 box — few clues.'),
    enBref: [dit('grille 6×6', '6×6 grid'), dit('grille 9×9', '9×9 grid')],
    scoring: [
      [dit('Résolu', 'Solved'), -10],
      [dit('Vérifier', 'Check'), 20],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Sudoku,
  },
  {
    id: 'reines',
    nom: nomJeu('reines'),
    regles: dit('Placez 6 reines : une par ligne, colonne et région colorée, jamais deux qui se touchent.', 'Place 6 queens: one per row, column and colored region, never two touching.'),
    reglesDifficile:
      dit('Placez 8 reines : une par ligne, colonne et région colorée, jamais deux qui se touchent.', 'Place 8 queens: one per row, column and colored region, never two touching.'),
    aide: [
      dit('Deux reines ne se touchent jamais, même en diagonale.', 'Two queens never touch, not even diagonally.'),
      dit('Clic sur une case : vide → reine → croix → vide.', 'Click a square: empty → queen → cross → empty.'),
    ],
    enBref: [dit('6 reines', '6 queens'), dit('8 reines', '8 queens')],
    scoring: [
      [dit('Résolu', 'Solved'), -5],
      [dit('Vérifier', 'Check'), 20],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Reines,
  },
  {
    id: 'demineur',
    nom: nomJeu('demineur'),
    regles:
      dit('Grille 12×12, 20 mines. Creusez la case marquée en premier : la grille est la même pour tous. Tout se déduit ensuite, aucun pari nécessaire.', '12×12 grid, 20 mines. Dig the marked square first: the grid is the same for everyone. Everything can then be worked out, no guessing needed.'),
    reglesDifficile:
      dit('Grille 24×24, 80 mines. Creusez la case marquée en premier : la grille est la même pour tous. Tout se déduit ensuite, aucun pari nécessaire.', '24×24 grid, 80 mines. Dig the marked square first: the grid is the same for everyone. Everything can then be worked out, no guessing needed.'),
    aide: [
      dit('Clic droit, ou mode « drapeau » : marquer une mine.', 'Right-click, or “flag” mode: mark a mine.'),
      dit('Clic sur un chiffre qui a tous ses drapeaux : ouvrir les cases autour.', 'Click a number that has all its flags: open the squares around it.'),
    ],
    enBref: ['12×12, 20 mines', '24×24, 80 mines'],
    scoring: [
      [dit('Grille nettoyée', 'Grid cleared'), -15, dit('−30 s au défi', '−30 s in the challenge')],
      [dit('Mine touchée', 'Hit a mine'), [120, 30], dit('selon le temps passé', 'depending on time spent')],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Demineur,
  },
  {
    id: 'nonogramme',
    nom: nomJeu('nonogramme'),
    regles: dit('Noircissez les cases selon les indices de chaque ligne et colonne.', 'Fill in the squares according to the clues of each row and column.'),
    reglesDifficile:
      dit('Noircissez les cases selon les indices de chaque ligne et colonne — grille 15×15.', 'Fill in the squares according to the clues of each row and column — 15×15 grid.'),
    aide: [
      dit('Clic : remplir.', 'Click: fill.'),
      dit('Clic droit : poser une croix.', 'Right-click: place a cross.'),
      dit('Maintenez et glissez pour peindre plusieurs cases.', 'Hold and drag to paint several squares.'),
    ],
    enBref: [dit('grille 8×8', '8×8 grid'), dit('grille 15×15', '15×15 grid')],
    scoring: [
      [dit('Résolu', 'Solved'), -10],
      [dit('Vérifier', 'Check'), 20, dit('après 30 s', 'after 30 s')],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Nonogramme,
  },
  {
    id: 'ratiole',
    nom: nomJeu('ratiole'),
    regles: dit('Coupez chaque forme d’un trait droit pour atteindre son ratio cible — 3 formes à la suite.', 'Cut each shape with one straight line to reach its target ratio — 3 shapes in a row.'),
    aide: [
      dit('Tracez une droite qui coupe la forme selon le ratio cible.', 'Draw a straight line that cuts the shape at the target ratio.'),
      dit('Une seule tentative par forme.', 'One try per shape.'),
    ],
    scoring: [
      [dit('Coupe parfaite', 'Perfect cut'), -7],
      [dit('Coupe très ratée', 'Very bad cut'), 15],
      [dit('Une seule tentative par forme', 'One try per shape')],
    ],
    skip: null,
    tirage: { depuis: LANCEMENT },
    Component: Ratiole,
  },
  {
    id: 'melimelo',
    nom: nomJeu('melimelo'),
    regles: dit('Six lettres se révèlent une par une puis se masquent : retrouvez le mot qui les utilise toutes.', 'Six letters appear one by one, then hide: find the word that uses them all.'),
    reglesDifficile:
      dit('Huit lettres se révèlent une par une puis se masquent : retrouvez le mot qui les utilise toutes.', 'Eight letters appear one by one, then hide: find the word that uses them all.'),
    enBref: [dit('6 lettres', '6 letters'), dit('8 lettres', '8 letters')],
    scoring: [
      [dit('Mot trouvé', 'Word found'), -8],
      [dit('Mauvaise réponse', 'Wrong answer'), 10],
      [dit('Revoir les lettres', 'Show the letters again'), 10],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Melimelo,
  },
  {
    id: 'chromal',
    nom: nomJeu('chromal'),
    regles: dit('10 niveaux : cliquez la case légèrement différente parmi les 6. Un mauvais clic = éliminé.', '10 levels: click the square that is slightly different among the 6. One wrong click = out.'),
    reglesDifficile:
      dit('10 niveaux : cliquez la case légèrement différente parmi les 16. Un mauvais clic = éliminé.', '10 levels: click the square that is slightly different among the 16. One wrong click = out.'),
    enBref: [dit('6 cases', '6 squares'), dit('16 cases', '16 squares')],
    scoring: [
      [dit('10 niveaux réussis', '10 levels cleared'), -15],
      [dit('Éliminé', 'Out'), [35, -10], dit('du niveau 1 au niveau 10', 'from level 1 to level 10')],
    ],
    skip: { apresS: 45, penaliteS: 60 },
    tirage: { depuis: LANCEMENT },
    // Pas de `defi` : la case parmi 16 tient trop de la perception pour le défi
    Component: Chromal,
  },
  {
    id: 'trace',
    nom: nomJeu('trace'),
    regles:
      dit('Un segment dessine la forme puis s’efface : reproduisez-la de mémoire, d’un seul trait.', 'A line draws the shape, then fades: redraw it from memory in a single stroke.'),
    aide: [
      dit('Attendez la fin du segment avant de dessiner.', 'Wait for the line to finish before drawing.'),
      dit('Une seule tentative.', 'One try only.'),
    ],
    scoring: [
      [dit('Précision 100 %', '100% accuracy'), -40],
      [dit('Précision 0 %', '0% accuracy'), 90],
      [dit('Revoir le tracé', 'Show the shape again'), 10],
      [dit('Une seule tentative', 'One try only')],
    ],
    skip: null,
    tirage: { depuis: LANCEMENT },
    tempsReel: true,
    Component: Trace,
  },
  {
    id: 'dactylo',
    nom: nomJeu('dactylo'),
    regles: dit('Recopiez la phrase le plus vite possible — une mauvaise lettre s’inscrit : effacez-la pour la corriger.', 'Copy the words as fast as you can — a wrong letter stays: erase it to fix it.'),
    reglesDifficile:
      dit('Recopiez la phrase (deux fois plus longue) le plus vite possible — une mauvaise lettre s’inscrit : effacez-la pour la corriger.', 'Copy the words (twice as many) as fast as you can — a wrong letter stays: erase it to fix it.'),
    aide: [
      dit('Une lettre manquée passe en rouge : touche Effacer pour revenir dessus.', 'A letter you missed turns red: press Backspace to go back to it.'),
      dit('Chaque erreur compte, même corrigée.', 'Every mistake counts, even once fixed.'),
    ],
    enBref: [dit('12 mots', '12 words'), dit('24 mots', '24 words')],
    scoring: [
      [dit('Sans faute', 'No typos'), -15],
      [dit('1 à 5 fautes', '1 to 5 typos'), -10],
      [dit('6 fautes et plus', '6 typos or more'), -5],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Dactylo,
  },
  {
    id: 'echecs',
    nom: nomJeu('echecs'),
    regles: dit('Un puzzle Lichess : l’adversaire vient de jouer, menez l’attaque jusqu’au mat.', 'A Lichess puzzle: your opponent has just moved, attack until checkmate.'),
    reglesDifficile:
      dit('Un puzzle Lichess corsé : l’adversaire vient de jouer, menez l’attaque jusqu’au mat.', 'A tough Lichess puzzle: your opponent has just moved, attack until checkmate.'),
    aide: [
      dit('Glissez la pièce, ou cliquez son départ puis son arrivée.', 'Drag the piece, or click where it is and then where it goes.'),
      dit('Mauvais coup : +10 s.', 'Wrong move: +10 s.'),
    ],
    enBref: [dit('mat en 1 ou 2', 'mate in 1 or 2'), dit('mat en 2 ou 3', 'mate in 2 or 3')],
    scoring: [
      [dit('Mat en 1 coup', 'Mate in 1 move'), -15],
      [dit('Mat en 2 coups', 'Mate in 2 moves'), -22],
      [dit('Mauvais coup', 'Wrong move'), 10],
      [dit('Indice', 'Hint'), 15],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Echecs,
  },
  {
    id: 'pokedle',
    nom: nomJeu('pokedle'),
    regles:
      dit('Devinez le Pokémon (génération 1) en 8 essais : chaque proposition révèle type, stade, couleur et habitat.', 'Guess the Pokémon (generation 1) in 8 tries: each guess reveals type, stage, color and habitat.'),
    reglesDifficile:
      dit('Devinez le Pokémon (toutes générations) en 12 essais : chaque proposition révèle type, stade, couleur et génération.', 'Guess the Pokémon (all generations) in 12 tries: each guess reveals type, stage, color and generation.'),
    aide: [
      dit('Vert = exact.', 'Green = exact.'),
      dit('Orange (types) = ce type est dans l’autre emplacement.', 'Orange (types) = this type is in the other slot.'),
      dit('↑ / ↓ = valeur cible plus haute / plus basse.', '↑ / ↓ = the target value is higher / lower.'),
      dit('Génération 1 uniquement.', 'Generation 1 only.'),
    ],
    aideDifficile: [
      dit('Vert = exact.', 'Green = exact.'),
      dit('Orange (types) = ce type est dans l’autre emplacement.', 'Orange (types) = this type is in the other slot.'),
      dit('↑ / ↓ = valeur cible plus haute / plus basse.', '↑ / ↓ = the target value is higher / lower.'),
      dit('Toutes générations.', 'All generations.'),
    ],
    enBref: [dit('1re génération', 'generation 1'), dit('toutes générations', 'all generations')],
    scoring: [
      [dit('1 à 3 essais', '1 to 3 tries'), -15],
      [dit('4 ou 5 essais', '4 or 5 tries'), -10],
      [dit('6 à 8 essais', '6 to 8 tries'), -5],
      [dit('Non trouvé', 'Not found'), 60, dit('+180 s au défi', '+180 s in the challenge')],
      [dit('Au défi : 12 essais, paliers à 4, 8 et 12', 'In the challenge: 12 tries, steps at 4, 8 and 12')],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    defi: { depuis: DEFI_LANCEMENT },
    Component: Pokedle,
  },
  {
    id: 'atlas',
    nom: nomJeu('atlas'),
    regles:
      dit('Un panorama 360° d’un lieu du monde : explorez-le puis placez votre marqueur sur la carte pour deviner où vous êtes.', 'A 360° panorama somewhere in the world: explore it, then place your marker on the map to guess where you are.'),
    aide: [
      dit('Explorez le panorama, puis cliquez sur la carte pour situer le lieu.', 'Explore the panorama, then click the map to pin the place.'),
      dit('Validez avec « Deviner ».', 'Confirm with “Guess”.'),
    ],
    scoring: [
      [dit('À moins de 100 m', 'Less than 100 m away'), -35],
      [dit('Très loin', 'Very far'), [120, 60], dit('selon le temps passé', 'depending on time spent')],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: LANCEMENT },
    Component: Atlas,
  },
  {
    id: 'tempo',
    nom: nomJeu('tempo'),
    regles:
      dit('Cinq durées pulsent une à une : reproduisez chacune de mémoire en maintenant l’appui (ou la barre d’espace).', 'Five durations pulse one by one: reproduce each from memory by holding the button (or the space bar).'),
    reglesDifficile:
      dit('Cinq durées (0,5 à 6 s) pulsent une à une : reproduisez chacune de mémoire, à l’aveugle et sans compteur.', 'Five durations (0.5 to 6 s) pulse one by one: reproduce each from memory, blind and without a counter.'),
    aide: [
      dit('Ressentez la durée de la pulsation : aucun décompte.', 'Feel how long the pulse lasts: no countdown.'),
      dit('Maintenez le clic (ou la barre d’espace) exactement aussi longtemps.', 'Hold the click (or the space bar) for exactly as long.'),
      dit('Plus votre durée est proche de la cible, plus la manche rapporte.', 'The closer you are to the target, the more the round is worth.'),
    ],
    enBref: [dit('compteur visible', 'visible counter'), dit('sans compteur', 'no counter')],
    scoring: [
      [dit('Précision 100 %', '100% accuracy'), -30],
      [dit('Précision 0 %', '0% accuracy'), 45],
      [dit('Une seule tentative par durée', 'One try per duration')],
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
    nom: nomJeu('ricochet'),
    regles:
      dit('Les robots glissent jusqu’au premier obstacle : amenez le robot ciblé sur sa cible en un minimum de coups.', 'Robots slide until they hit something: bring the chosen robot to its target in as few moves as possible.'),
    reglesDifficile:
      dit('Les robots glissent jusqu’au premier obstacle : cinq cibles à enchaîner sur le même plateau, les robots restant où vous les laissez d’une cible à la suivante.', 'Robots slide until they hit something: five targets in a row on the same board, and the robots stay where you leave them from one target to the next.'),
    aide: [
      dit('Un robot glisse jusqu’à un mur, le bloc central ou un autre robot.', 'A robot slides until it hits a wall, the central block or another robot.'),
      dit('Cliquez un robot, puis sa case d’arrivée (ou les flèches du clavier).', 'Click a robot, then the square it should reach (or use the arrow keys).'),
      dit('« Recommencer » remet les robots au départ sans pénalité ; les coups déjà joués en trop restent comptés.', '“Restart” puts the robots back at no cost; extra moves already played still count.'),
      dit('Résoudre à l’optimum vaut −30 s ; chaque tranche de 3 coups au-delà retire 10 s de ce bonus, jusqu’à +10 s au pire.', 'Solving it in the fewest moves is worth −30 s; every 3 moves beyond that takes 10 s off this bonus, down to +10 s at worst.'),
    ],
    aideDifficile: [
      dit('Un robot glisse jusqu’à un mur, le bloc central ou un autre robot.', 'A robot slides until it hits a wall, the central block or another robot.'),
      dit('Cliquez un robot, puis sa case d’arrivée (ou les flèches du clavier).', 'Click a robot, then the square it should reach (or use the arrow keys).'),
      dit('« Recommencer » remet les robots au début de la cible en cours, sans pénalité ; les coups déjà joués en trop restent comptés.', '“Restart” puts the robots back to the start of the current target at no cost; extra moves already played still count.'),
      dit('Résoudre à l’optimum vaut −50 s ; chaque tranche de 5 coups au-delà retire 10 s de ce bonus, jusqu’à +10 s au pire.', 'Solving it in the fewest moves is worth −50 s; every 5 moves beyond that takes 10 s off this bonus, down to +10 s at worst.'),
    ],
    enBref: [dit('1 cible', '1 target'), dit('5 cibles à la suite', '5 targets in a row')],
    scoring: [
      [dit('Au plus court', 'Fewest moves'), -30, dit('−50 s au défi', '−50 s in the challenge')],
      [dit('1 à 3 coups de trop', '1 to 3 extra moves'), -20],
      [dit('4 à 6 de trop', '4 to 6 extra'), -10],
      [dit('7 à 9 de trop', '7 to 9 extra'), 0],
      [dit('10 de trop et plus', '10 extra or more'), 10],
      [dit('Indice', 'Hint'), 15],
    ],
    skip: { apresS: 45, penaliteS: 90 },
    tirage: { depuis: '2026-09-10' },
    defi: { depuis: '2026-09-14' },
    Component: Ricochet,
  },
  {
    id: 'rafale',
    nom: nomJeu('rafale'),
    regles:
      dit('Dix micro-jeux à la chaîne, trois secondes au plus pour chacun : lisez le mot d’ordre, agissez. Quatre ratés et c’est fini.', 'Ten micro-games in a row, three seconds at most for each: read the order, act. Four misses and you are out.'),
    reglesDifficile:
      dit('Quinze micro-jeux à la chaîne, plus rapides et plus durs : lisez le mot d’ordre, agissez. Quatre ratés et c’est fini.', 'Fifteen micro-games in a row, faster and harder: read the order, act. Four misses and you are out.'),
    aide: [
      dit('Tout se joue au clic ou au doigt : toucher, glisser, frotter.', 'Everything is played by click or touch: tap, drag, rub.'),
      dit('La mèche montre le temps qu’il reste ; elle brûle de plus en plus vite.', 'The fuse shows the time left; it burns faster and faster.'),
      dit('Lisez bien : la même scène peut demander autre chose, voire le contraire.', 'Read closely: the same scene may ask for something else, even the opposite.'),
      dit('Un micro-jeu réussi enchaîne aussitôt sur le suivant.', 'Clearing a micro-game moves straight on to the next.'),
      dit('Quand il n’y a qu’à taper, la barre d’espace marche aussi.', 'When a simple tap is enough, the space bar works too.'),
    ],
    enBref: [dit('10 micro-jeux', '10 micro-games'), dit('15, plus rapides', '15, faster')],
    scoring: [
      [dit('Arrivé au bout', 'Made it to the end'), -20, dit('−30 s au défi', '−30 s in the challenge')],
      [dit('Micro-jeu raté', 'Missed micro-game'), 5],
      [dit('Éliminé au 4e raté', 'Out on the 4th miss'), 30],
    ],
    skip: null, // se termine tout seul, en moins d'une minute
    tirage: { depuis: '2026-12-29' },
    defi: { depuis: '2027-01-04' },
    tempsReel: true,
    Component: Rafale,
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
