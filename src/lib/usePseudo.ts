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

/** Le volume entendu, de 0 (son coupé) à 100. Réactif. */
export function useVolume(): number {
  return useSyncExternalStore(abonne, () => {
    const s = loadSettings();
    return s.son ? s.volume : 0;
  });
}
