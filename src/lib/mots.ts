import { useEffect, useState } from 'react';
import * as FR from '../data/lexique';
import { DEFS5 } from '../data/definitions';
import type { Langue } from './langue';

/**
 * Les mots des épreuves (Le Mot, Croisés, Mélimélo, Dactylo) et les noms des
 * Pokémon, dans la langue du run. Le français est dans le paquet ; l'anglais ne
 * se télécharge que si l'on joue, revoit ou regarde un run en anglais.
 */
export interface Mots {
  SOL5: string[];
  SOL6: string[];
  SOL8: string[];
  DICO5_SET: Set<string>;
  DICO8_SET: Set<string>;
  DICO6: string[];
  DICO8: string[];
  CROISES5: string[];
  CROISES5_RARE: string[];
  DEFS5: Map<string, string>;
  /** Noms des Pokémon dans l'ordre du Pokédex ; `null` : ceux de `data/pokemon` */
  POKEMON: string[] | null;
}

const LANGUES: Partial<Record<Langue, Mots>> = { fr: { ...FR, DEFS5, POKEMON: null } };
let enRoute: Promise<void> | null = null;

export function chargeMots(langue: Langue): Promise<void> {
  if (LANGUES[langue]) return Promise.resolve();
  enRoute ??= Promise.all([import('../data/en/lexique'), import('../data/en/definitions'), import('../data/en/pokemon')])
    .then(([l, d, p]) => {
      LANGUES.en = {
        ...l,
        DEFS5: d.DEFS5,
        DICO5_SET: new Set(l.DICO5),
        DICO8_SET: new Set(l.DICO8),
        POKEMON: p.NOMS_POKEMON,
      };
    })
    .catch((e) => {
      enRoute = null; // coupure : on pourra réessayer
      throw e;
    });
  return enRoute;
}

/** Les mots d'une langue déjà chargée (`chargeMots`). */
export function mots(langue: Langue = 'fr'): Mots {
  const m = LANGUES[langue];
  if (!m) throw new Error(`mots « ${langue} » pas encore chargés`);
  return m;
}

/** Vrai dès que les mots de cette langue sont là ; les demande au besoin. */
export function useMots(langue: Langue): boolean {
  const [, setVu] = useState(0);
  const prets = LANGUES[langue] != null;
  useEffect(() => {
    if (prets) return;
    let vivant = true;
    let t = 0;
    const essaie = () =>
      chargeMots(langue).then(
        () => vivant && setVu((n) => n + 1),
        () => (t = window.setTimeout(essaie, 2000)),
      );
    void essaie();
    return () => {
      vivant = false;
      clearTimeout(t);
    };
  }, [langue, prets]);
  return prets;
}
