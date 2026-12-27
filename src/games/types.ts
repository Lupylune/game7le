import type { ComponentType } from 'react';
import type { Langue } from '../lib/langue';
import type { RNG } from '../lib/rng';

export interface GameResult {
  adjustMs: number; // négatif = bonus, positif = pénalité
  detail: string; // ex. « résolu en 3 essais »
  status: 'success' | 'fail' | 'skip';
}

export interface GameProps {
  rng: RNG;
  /** Variante corsée du défi hebdomadaire (grille plus grande, mots plus longs…). */
  difficile?: boolean;
  /** Langue des mots à trouver (celle du run, pas forcément celle du site) ; français par défaut.
   *  Les textes de l'interface, eux, passent par `dit()`. */
  langue?: Langue;
  /** Relecture d'un run joué sous d'anciennes règles (`REGLES` dans `lib/enregistrement`) ;
   *  absent : les règles actuelles. */
  regles?: number;
  /** Relecture ou direct : l'apparence du joueur qu'on regarde (jeton) ; absente, la sienne */
  look?: string;
  /** Signale un ajustement intermédiaire (indice révélé, erreur…) pour le toast et le chrono. */
  onAdjust: (ms: number, label: string) => void;
  /** Termine le jeu. L'ajustement final NE doit PAS réinclure les ajustements intermédiaires. */
  onDone: (r: GameResult) => void;
}

/**
 * Fenêtre de présence d'un jeu dans un tirage, en dates AAAA-MM-JJ : de
 * `depuis` (inclus) à `retire` (exclu ; absent = toujours présent). Le tirage
 * d'un jour donné ne considère que les jeux présents ce jour-là : ajouter ou
 * retirer un mini-jeu ne change donc que les tirages postérieurs, jamais les
 * archives déjà jouées.
 */
export interface Fenetre {
  depuis: string;
  retire?: string;
}

/**
 * Un cas du barème : ce qui arrive, les secondes ajoutées (ou d'une valeur à une
 * autre), et une précision. Sans secondes, une simple remarque.
 */
export type LigneBareme = [cas: string, secondes?: number | [number, number], precision?: string];

export interface GameDef {
  id: string;
  nom: string;
  regles: string; // une phrase : popup « ? » de l'épreuve, liste d'entraînement
  /** Règles de la variante difficile quand elles diffèrent (défi hebdomadaire). */
  reglesDifficile?: string;
  /** Comment on joue (gestes, code couleur…), une ligne par point, sous la règle
   *  dans le popup « ? ». */
  aide?: string[];
  /** Remplace `aide` dans la variante difficile. */
  aideDifficile?: string[];
  /** Au quotidien, puis au défi difficile, en deux ou trois mots (page « Comment jouer »). */
  enBref?: [string, string];
  /** Barème (page « Comment jouer »), un cas par ligne */
  scoring: LigneBareme[];
  skip: { apresS: number; penaliteS: number } | null;
  /** Présence dans le tirage quotidien (comparée à la date du jour joué). */
  tirage: Fenetre;
  /** Présence dans le pool du défi hebdo (comparée au lundi de la semaine) ; absent = jamais. */
  defi?: Fenetre;
  /** Revoir un run : ne jamais raccourcir les temps morts de cette épreuve, qui
   *  attend la fin d'animations chronométrées avant d'accepter un geste. */
  tempsReel?: boolean;
  Component: ComponentType<GameProps>;
}
