/**
 * Le compagnon du voyage, habillé : la porte d'entrée unique vers les dessins des
 * animaux (`renard.ts`) et de leurs accessoires.
 */
import { CHAPEAUX, coiffe, COMPAGNONS, dessineEffet, EFFETS, LOOK_DEFAUT, TENUES, tenueDerriere, tenueDevant, type Look } from './accessoires';
import { Grille, HAUTEUR, LARGEUR, type Pose } from './grille';
import { ESPECES, quadrupede } from './renard';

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
  return quadrupede(ESPECES[l.compagnon as keyof typeof ESPECES], p, l);
}

/** Où flottent ses ronflements : écart à l'axe et hauteur au-dessus du sol */
export const MUSEAU = [24, 32] as const;

function enToile(g: Grille): HTMLCanvasElement {
  const t = document.createElement('canvas');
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

/** Les poses déjà dessinées, par tenue : on ne garde que les dernières essayées */
const garde = new Map<string, Map<string, HTMLCanvasElement>>();
const TENUES_GARDEES = 10; // un salon plein en montre huit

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
    const e = id as Look['effet'];
    for (const plan of ['fond', 'devant'] as const) dessineEffet(c, e, 46, 74, 1.42, false, plan);
  } else {
    const g = new Grille();
    if (ou === 'compagnon')
      g.pose(dessine({ type: 'couche', tete: 1, regard: 'ouvert', queue: 3, souffle: 0, oreille: false }, { ...LOOK_DEFAUT, compagnon: id as Look['compagnon'], tenue: 'aucune' }));
    else if (ou === 'chapeau') coiffe(g, id as Look['chapeau'], 44, 30, 0);
    else {
      tenueDerriere(g, id as Look['tenue'], 44, 30, 0);
      tenueDevant(g, id as Look['tenue'], 44, 30, 0, false);
    }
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
  if (ou === 'effet' && x1 >= 0) [x0, y0, x1, y1] = [24, 34, 67, 75];
  if (ou === 'compagnon') [x0, y1] = [Math.max(x0, x1 - 47), Math.min(y1, y0 + 47)];
  const t = document.createElement('canvas');
  t.width = Math.max(1, x1 - x0 + 1);
  t.height = Math.max(1, y1 - y0 + 1);
  if (x1 >= 0) t.getContext('2d')!.drawImage(plein, -x0, -y0);
  vignettes.set(cle, t);
  return t;
}
