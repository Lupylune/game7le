/** Les neuf lieux, dans l'ordre du voyage. En ajouter un : ici, son nom dans `paysage.ts`, son air dans `son.ts`. */
import type { Lieu } from '../scene';
import { aube } from './aube';
import { braise } from './braise';
import { citadelle } from './citadelle';
import { desert } from './desert';
import { foret } from './foret';
import { givre } from './givre';
import { iles } from './iles';
import { lac } from './lac';
import { moulins } from './moulins';

export const LIEUX: Lieu[] = [
  { id: 'lac', foyer: 456, peint: lac },
  { id: 'foret', foyer: 392, peint: foret },
  { id: 'moulins', foyer: 372, peint: moulins },
  { id: 'desert', foyer: 322, peint: desert },
  { id: 'iles', foyer: 356, peint: iles },
  { id: 'givre', foyer: 336, peint: givre },
  { id: 'braise', foyer: 330, peint: braise },
  { id: 'citadelle', foyer: 268, peint: citadelle },
  { id: 'aube', foyer: 240, peint: aube },
];
