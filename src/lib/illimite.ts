import { todayStr } from './rng';
import { loadEnCours } from './storage';

/**
 * Le mode illimité : un run de sept épreuves au hasard, à refaire sans fin. Son
 * tirage est celui d'une course en salon (`jeuxCourse`), courue seul ; rien n'en
 * reste. On ne retient que la graine en cours, pour reprendre un run quitté.
 */
const CLE = 'game7le:illimite';

export const cleRun = (graine: string) => `salon:${graine}`;

export const nouvelleGraine = () =>
  `${todayStr()}-${Array.from(crypto.getRandomValues(new Uint8Array(10)), (o) => (o % 36).toString(36)).join('')}`;

export function retiens(graine: string) {
  try {
    localStorage.setItem(CLE, graine);
  } catch {
    // sans stockage, un run quitté est perdu
  }
}

/** Graine du run quitté en route, s'il y en a un. */
export function illimiteEnCours(): string | null {
  try {
    const g = localStorage.getItem(CLE);
    return g && loadEnCours(cleRun(g), false) ? g : null;
  } catch {
    return null;
  }
}
