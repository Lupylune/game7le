/**
 * Le fil peintre : il déclare les mêmes lieux que la page et peint, à la demande, une image
 * à la fois, dont il renvoie les pixels. Rien ici ne touche à la page.
 */
import type { Moment } from './heure';
import { LIEUX } from './lieux';
import { Decor, type Gabarit } from './scene';

export interface Commande {
  id: number;
  i: number;
  g: Gabarit;
  m: Moment;
  feuille: number;
  image: number;
}

const decors = new Map<number, Decor>();
self.onmessage = ({ data: { id, i, g, m, feuille, image } }: MessageEvent<Commande>) => {
  let d = decors.get(id);
  if (!d) {
    // les derniers servis suffisent : celui qu'on voit, le suivant, et ceux de Rafale
    if (decors.size > 5) decors.delete(decors.keys().next().value!);
    decors.set(id, (d = new Decor(LIEUX[i], i, g, m)));
  }
  const r = d.pixels(feuille, image);
  self.postMessage({ id, feuille, image, r }, { transfer: r ? [r.d.buffer] : [] });
};
