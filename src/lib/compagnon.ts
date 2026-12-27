/**
 * Le compagnon du voyage, habillé : la porte d'entrée unique vers les dessins des
 * animaux (`renard.ts`) et de leurs accessoires.
 */
import { CHAPEAUX, coiffe, COMPAGNONS, EFFETS, LOOK_DEFAUT, TENUES, vignetteEffet, type Look } from './accessoires';
import { Grille, HAUTEUR, LARGEUR, type Pose } from './grille';
import { regardDe, squelette } from './allures';
import { ESPECES, mannequin, peint, toupie, type Squelette } from './renard';

export { LOOK_DEFAUT, type Look } from './accessoires';

const CASES = { compagnon: COMPAGNONS, chapeau: CHAPEAUX, tenue: TENUES, effet: EFFETS } as const;
export type Emplacement = keyof Look;
export const EMPLACEMENTS = Object.keys(CASES) as Emplacement[];

/** Forme stockée et synchronisée : `renard.aucun.echarpe.sans` */
export const jetonLook = (l: Look) => EMPLACEMENTS.map((e) => l[e]).join('.');
/** Relit un jeton ; ce qui est inconnu ou absent reprend sa valeur d'origine. */
export function lisLook(jeton: string | null | undefined): Look {
  const m = (jeton ?? '').split('.');
  const l: Record<string, string> = {};
  EMPLACEMENTS.forEach((e, i) => (l[e] = (CASES[e] as readonly string[]).includes(m[i]) ? m[i] : LOOK_DEFAUT[e]));
  return l as unknown as Look;
}

function dessine(p: Pose, l: Look): Grille {
  const e = ESPECES[l.compagnon], q = squelette(p, l.compagnon);
  // la toupie, vue de tous côtés, est la seule pose sans squelette
  return q ? peint(q, regardDe(p, l.compagnon), e, l) : toupie((p as { f: number }).f, e, l);
}

/** Où flottent ses ronflements : écart à l'axe et hauteur au-dessus du sol */
export const MUSEAU = [24, 32] as const;

function enToile(g: Grille, t = document.createElement('canvas')): HTMLCanvasElement {
  t.width = LARGEUR;
  t.height = HAUTEUR;
  const c = t.getContext('2d')!;
  g.t.forEach((teinte, j) => {
    if (!teinte) return;
    c.fillStyle = teinte;
    c.fillRect(j % LARGEUR, Math.floor(j / LARGEUR), 1, 1);
  });
  return t;
}

let brouillon: HTMLCanvasElement | null = null;
/** Une posture de passage, entre deux poses : redessinée à chaque image, jamais gardée. */
export function passage(q: Squelette, p: Pose, l: Look): HTMLCanvasElement {
  brouillon ??= document.createElement('canvas');
  return enToile(peint(q, regardDe(p, l.compagnon), ESPECES[l.compagnon], l), brouillon);
}

/** Les poses déjà dessinées, par tenue : on ne garde que les dernières essayées */
const garde = new Map<string, Map<string, HTMLCanvasElement>>();
const TENUES_GARDEES = 10; // un salon plein en montre huit
const POSES_GARDEES = 260;

/** Planche d'une pose, dessinée à la première demande. */
export function planche(pose: Pose, look: Look): HTMLCanvasElement {
  const qui = `${look.compagnon}.${look.chapeau}.${look.tenue}`;
  let poses = garde.get(qui);
  if (!poses) {
    poses = new Map();
    garde.set(qui, poses);
    if (garde.size > TENUES_GARDEES) garde.delete(garde.keys().next().value!);
  }
  const cle = Object.values(pose).join('|');
  let t = poses.get(cle);
  if (!t) {
    t = enToile(dessine(pose, look));
    // l'attente invente sans cesse de nouvelles poses : les plus anciennes cèdent la place
    if (poses.size > POSES_GARDEES) poses.delete(poses.keys().next().value!);
    poses.set(cle, t);
  }
  return t;
}

const vignettes = new Map<string, HTMLCanvasElement>();
/** Un objet seul, rogné à son dessin : les cases du vestiaire et des badges. */
export function vignette(ou: Emplacement, id: string): HTMLCanvasElement {
  const cle = `${ou}.${id}`;
  const deja = vignettes.get(cle);
  if (deja) return deja;
  let plein: HTMLCanvasElement;
  if (ou === 'effet') {
    plein = document.createElement('canvas');
    plein.width = LARGEUR;
    plein.height = HAUTEUR;
    const c = plein.getContext('2d')!;
    vignetteEffet(c, id as Look['effet']);
  } else {
    let g = new Grille();
    if (ou === 'compagnon') g = dessine({ type: 'pose', tete: 2, regard: 'ouvert', queue: 6, souffle: 0, oreille: false }, { ...LOOK_DEFAUT, compagnon: id as Look['compagnon'], tenue: 'aucune' });
    else if (ou === 'chapeau') coiffe(g, id as Look['chapeau'], 44, 30, 0);
    else g = mannequin(id as Look['tenue']);
    plein = enToile(g);
  }
  // rogne aux pixels peints
  const { data } = plein.getContext('2d')!.getImageData(0, 0, LARGEUR, HAUTEUR);
  let [x0, y0, x1, y1] = [LARGEUR, HAUTEUR, -1, -1];
  for (let i = 3; i < data.length; i += 4)
    if (data[i]) {
      const x = ((i - 3) / 4) % LARGEUR, y = Math.floor((i - 3) / 4 / LARGEUR);
      [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
    }
  // un compagnon se reconnaît à sa tête : le buste suffit, et il tient en plus grand
  if (ou === 'compagnon') [x0, y1] = [Math.max(x0, x1 - 43), Math.min(y1, y0 + 43)];
  const t = document.createElement('canvas');
  t.width = Math.max(1, x1 - x0 + 1);
  t.height = Math.max(1, y1 - y0 + 1);
  if (x1 >= 0) t.getContext('2d')!.drawImage(plein, -x0, -y0);
  vignettes.set(cle, t);
  return t;
}
