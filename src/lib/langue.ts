/**
 * Langue du site : français ou anglais. Elle est fixée au chargement de la page
 * (les textes des modules sont évalués une seule fois) : en changer recharge.
 *
 * Chaque texte affiché s'écrit dans les deux langues au même endroit,
 * `dit('Jouer', 'Play')` : une traduction ne peut pas manquer. Ce qui part au
 * serveur ou se garde dans le navigateur (détail d'une épreuve, nom d'un jeu)
 * reste en français, et se traduit à l'affichage (`lib/noms.ts`).
 */
export type Langue = 'fr' | 'en';
/** Chacune sous son propre nom */
export const LANGUES: [Langue, string][] = [['fr', 'Français'], ['en', 'English']];

const K_LANGUE = 'game7le:langue';
const estLangue = (l: unknown): l is Langue => l === 'fr' || l === 'en';
export const lisLangue = (l: unknown): Langue => (estLangue(l) ? l : 'fr');

function trouve(): Langue {
  if (typeof document === 'undefined') return 'fr'; // scripts de génération
  try {
    // un lien partagé peut imposer sa langue : ?lang=en
    const url = new URLSearchParams(window.location.search).get('lang');
    if (estLangue(url)) {
      localStorage.setItem(K_LANGUE, url);
      return url;
    }
    const choix = localStorage.getItem(K_LANGUE);
    if (estLangue(choix)) return choix;
    // joueurs d'avant la version anglaise : ils ont toujours joué en français
    if (localStorage.getItem('game7le:settings')) {
      localStorage.setItem(K_LANGUE, 'fr');
      return 'fr';
    }
  } catch {
    /* stockage indisponible : la langue du navigateur décide */
  }
  return /^fr\b/i.test(navigator.language || '') ? 'fr' : 'en';
}

export const LANGUE: Langue = trouve();
export const EN = LANGUE === 'en';
/** Pour les dates et les nombres */
export const LOCALE = EN ? 'en-US' : 'fr-FR';

export const dit = <T>(fr: T, en: T): T => (EN ? en : fr);

export function changeLangue(l: Langue): void {
  try {
    localStorage.setItem(K_LANGUE, l);
  } catch {
    return;
  }
  const url = new URL(window.location.href);
  url.searchParams.delete('lang');
  window.location.replace(url);
}

/** Le document servi est en français : sa langue et son titre suivent le choix. */
export function habilleDocument(): void {
  // retenue dès la première visite : c'est aussi celle des mots du run en cours
  try {
    localStorage.setItem(K_LANGUE, LANGUE);
  } catch {
    /* tant pis */
  }
  document.documentElement.lang = LANGUE;
  if (!EN) return;
  document.title = 'Game7le — 7 games, 1 clock';
  document
    .querySelector('meta[name="description"]')
    ?.setAttribute('content', 'A new puzzle challenge every day: 7 games drawn at random, a single clock. How fast can you finish?');
}
