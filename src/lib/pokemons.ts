import { POKEMONS, POKEMONS_TOUTES, type Pokemon } from '../data/pokemon';
import type { Langue } from './langue';
import { mots } from './mots';

export type { Pokemon };

/** Le Pokédex du jour (génération 1) ou du défi (toutes), aux noms de cette langue. Même ordre. */
export function pokemons(toutes: boolean, langue: Langue): Pokemon[] {
  const liste = toutes ? POKEMONS_TOUTES : POKEMONS;
  const noms = mots(langue).POKEMON;
  return noms ? liste.map((p) => ({ ...p, nom: noms[p.num - 1] ?? p.nom })) : liste;
}
