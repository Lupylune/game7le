import { useEffect, useState } from 'react';
import * as FR from '../data/lexique';
import { DEFS5 } from '../data/definitions';
import type { Langue } from './langue';
import type { RNG } from './rng';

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

/**
 * Mots français qu'on ne fait plus chercher ni recopier : vulgaires, insultants ou
 * crus (l'anglais est trié à la source). Ils restent acceptés comme propositions. Les
 * tirages d'avant `SANS_GROS_MOTS` les gardent, sinon les archives changeraient :
 * pour en ajouter à la liste, il faudra une nouvelle date.
 */
const SANS_GROS_MOTS = '2026-12-27';
const ECARTES = new Set(
  `BAISE BICOT BOCHE CALIN CATIN CHIER CONNE DUCON FESSE FOUTU GARCE HYMEN JOUIR MERDE NAZIS NEGRE NEGRO ORGIE
  PENIS PETER PISSE PORNO PUTES RITAL SQUAW SUCER TAPIN VAGIN VERGE VIOLE
  BATARD BORDEL CAPOTE CHIANT ENCULE FOUTRE FUHRER PISSER PUTAIN SALAUD SALOPE SEXUEL SPERME VIOLER
  CONNERIE DECONNER EMMERDER SALOPARD SUICIDER`.split(/\s+/),
);
const trie = (l: string[]) => l.filter((m) => !ECARTES.has(m.split(':')[0]));

const LANGUES: Partial<Record<Langue, Mots>> = { fr: { ...FR, DEFS5, POKEMON: null } };
const FR_TRIE: Mots = {
  ...LANGUES.fr!,
  SOL5: trie(FR.SOL5),
  SOL6: trie(FR.SOL6),
  SOL8: trie(FR.SOL8),
  CROISES5: trie(FR.CROISES5),
  CROISES5_RARE: trie(FR.CROISES5_RARE),
};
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

/** Les mots d'une langue déjà chargée (`chargeMots`), tels qu'au jour du tirage `rng`. */
export function mots(langue: Langue, rng?: RNG): Mots {
  if (langue === 'fr' && !(rng?.jour && rng.jour < SANS_GROS_MOTS)) return FR_TRIE;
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
