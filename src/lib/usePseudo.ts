import { useSyncExternalStore } from 'react';
import { EV_SETTINGS, loadSettings } from './storage';

function abonne(cb: () => void) {
  window.addEventListener(EV_SETTINGS, cb);
  return () => window.removeEventListener(EV_SETTINGS, cb);
}

/**
 * Pseudo courant, réactif : se met à jour dès que les réglages sont
 * enregistrés (popup de première visite, page Paramètres), sans rechargement.
 * À préférer à `loadSettings().pseudo` dans les composants.
 */
export function usePseudo(): string {
  return useSyncExternalStore(abonne, () => loadSettings().pseudo);
}

/** Le chrono et les bonus/malus sont-ils affichés pendant un run ? Réactif. */
export function useChronoVisible(): boolean {
  return useSyncExternalStore(abonne, () => loadSettings().chrono);
}

/** Les consignes des épreuves sont-elles affichées ? Réactif. */
export function useConsignesVisibles(): boolean {
  return useSyncExternalStore(abonne, () => loadSettings().consignes);
}

/** Le son est-il allumé (haut-parleur de la barre du haut) ? Réactif. */
export function useSonActif(): boolean {
  return useSyncExternalStore(abonne, () => loadSettings().son);
}
