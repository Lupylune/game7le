/** Le guichet du fil peintre, côté page (voir `peintre.ts`). */
import type { Decoupe } from './pinceau';
import type { Commande } from './peintre';
import type { Atelier, Decor } from './scene';

/** Assez pour qu'il ne chôme pas entre deux images du décor (20 par seconde) : un lieu entier en deux ou trois secondes */
const EN_COURS = 14;

let guichet: Atelier | null = null;
export function atelier(): Atelier | null {
  if (guichet || typeof Worker === 'undefined') return guichet;
  let fil: Worker;
  try {
    fil = new Worker(new URL('./peintre.ts', import.meta.url), { type: 'module' });
  } catch {
    return null;
  }
  const attente = new Map<number, WeakRef<Decor>>();
  const numeros = new WeakMap<Decor, number>();
  let [dernier, encours] = [0, 0];
  const g: Atelier = {
    ouvert: true,
    demande(d, feuille, image) {
      if (encours >= EN_COURS) return false;
      let id = numeros.get(d);
      if (id === undefined) {
        numeros.set(d, (id = ++dernier));
        attente.set(id, new WeakRef(d));
      }
      encours++;
      fil.postMessage({ id, i: d.i, g: d.g, m: d.m, feuille, image } satisfies Commande);
      return true;
    },
  };
  fil.onmessage = ({ data: { id, feuille, image, r } }: MessageEvent<{ id: number; feuille: number; image: number; r: Decoupe | null }>) => {
    encours--;
    const d = attente.get(id)?.deref();
    if (d) d.recoit(feuille, image, r);
    else attente.delete(id);
  };
  // bloqué ou en panne : la page peindra elle-même
  fil.onerror = () => void (g.ouvert = false);
  return (guichet = g);
}
