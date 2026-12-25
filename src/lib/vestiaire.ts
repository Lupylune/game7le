/**
 * Le vestiaire : ce que chaque palier de badge débloque. Les 27 paliers des onze
 * badges donnent 27 objets, un chacun. Rien n'est stocké côté joueur que son choix
 * (`useApparence.ts`) : ce qui est débloqué se recalcule depuis les badges.
 */
import { EMPLACEMENTS, lisLook, LOOK_DEFAUT, type Emplacement, type Look } from './compagnon';
import { NIVEAUX, type EtatBadge, type Niveau } from './badges';

export interface Objet {
  ou: Emplacement;
  id: string;
  nom: string;
  /** Une ligne d'ambiance */
  mot: string;
  /** Badge et niveau qui le débloquent ; absent : offert à tous */
  badge?: string;
  niveau?: Niveau;
}

export const RAYONS: Record<Emplacement, string> = { compagnon: 'Compagnons', chapeau: 'Coiffes', tenue: 'Tenues', effet: 'Effets' };

const o = (ou: Emplacement, id: string, nom: string, mot: string, badge?: string, niveau?: Niveau): Objet => ({ ou, id, nom, mot, badge, niveau });

/** Rangés par rayon, du plus accessible au plus rare. */
export const OBJETS: Objet[] = [
  o('compagnon', 'renard', 'Renard', 'Le premier compagnon, fidèle au poste.'),
  o('compagnon', 'chat', 'Chat noir', 'Là tous les jours, surtout à l’heure du repas.', 'assidu', 'bronze'),
  o('compagnon', 'ours', 'Ours brun', 'Il hiberne moins qu’il ne le prétend.', 'costaud', 'bronze'),
  o('compagnon', 'lapin', 'Lapin blanc', 'Toujours en avance, pour une fois.', 'bolide', 'argent'),
  o('compagnon', 'loup', 'Loup gris', 'Il court encore quand les autres dorment.', 'marathonien', 'argent'),
  o('compagnon', 'raton', 'Raton laveur', 'Il fouille les vieux jours comme d’autres les poubelles.', 'archiviste', 'argent'),
  o('compagnon', 'dragon', 'Dragonneau', 'Trente jours de braise pour le faire éclore.', 'en-feu', 'or'),
  o('compagnon', 'faon', 'Jeune cerf', 'Il connaît chaque sentier, à force.', 'assidu', 'or'),
  o('compagnon', 'panthere', 'Panthère des neiges', 'Personne ne la voit, elle a tout vu.', 'archiviste', 'or'),
  o('compagnon', 'kitsune', 'Kitsune', 'Trois queues, zéro faute.', 'sans-faute', 'or'),
  o('compagnon', 'tigre', 'Tigre', 'Le défi difficile, c’est lui.', 'costaud', 'or'),
  o('chapeau', 'aucun', 'Tête nue', 'Rien de tel que le vent dans les oreilles.'),
  o('chapeau', 'pousse', 'Jeune pousse', 'Le début de quelque chose.', 'premiers-pas'),
  o('chapeau', 'bandeau', 'Bandeau de course', 'Fait gagner deux secondes. Peut-être.', 'bolide', 'bronze'),
  o('chapeau', 'bonnet', 'Bonnet à pompon', 'Trois jours au coin du feu.', 'en-feu', 'bronze'),
  o('chapeau', 'lunettes', 'Lunettes rondes', 'Pour déchiffrer les vieux tirages.', 'archiviste', 'bronze'),
  o('chapeau', 'laurier', 'Laurier', 'Pour qui a goûté à la première place.', 'numero-un', 'bronze'),
  o('chapeau', 'cornes', 'Cornes', 'De quoi foncer tête baissée.', 'costaud', 'argent'),
  o('chapeau', 'casque', 'Casque de centurion', 'Cent runs, un cimier.', 'centurion'),
  o('chapeau', 'couronne', 'Couronne', 'Sept fois sur le trône.', 'numero-un', 'or'),
  o('tenue', 'aucune', 'Sans tenue', 'Au naturel.'),
  o('tenue', 'echarpe', 'Écharpe', 'Celle des premiers voyages.'),
  o('tenue', 'noeud', 'Nœud papillon', 'Impeccable, comme le run.', 'sans-faute', 'bronze'),
  o('tenue', 'sac', 'Sac de voyage', 'Une heure de route, déjà.', 'marathonien', 'bronze'),
  o('tenue', 'cape', 'Cape de voyage', 'Trente départs, trente retours.', 'assidu', 'argent'),
  o('tenue', 'cape-royale', 'Cape royale', 'Doublée d’hermine, évidemment.', 'numero-un', 'argent'),
  o('tenue', 'armure', 'Armure dorée', 'Le défi difficile n’a pas laissé une rayure.', 'elite'),
  o('effet', 'sans', 'Aucun effet', 'La sobriété a du bon.'),
  o('effet', 'etincelles', 'Étincelles', 'Dix runs sans la moindre erreur.', 'sans-faute', 'argent'),
  o('effet', 'braises', 'Braises', 'Une semaine entière sans s’éteindre.', 'en-feu', 'argent'),
  o('effet', 'eclairs', 'Éclairs', 'Sous la minute trente, l’air crépite.', 'bolide', 'or'),
  o('effet', 'etoiles', 'Ronde d’étoiles', 'Un jour entier de jeu, et la nuit avec.', 'marathonien', 'or'),
];

export const cleObjet = (x: Pick<Objet, 'ou' | 'id'>) => `${x.ou}.${x.id}`;
export const objet = (ou: Emplacement, id: string) => OBJETS.find((x) => x.ou === ou && x.id === id)!;

/** Récompense d'un palier (`niveau` absent : badge à palier unique) */
export const recompense = (badge: string, niveau?: Niveau) => OBJETS.find((x) => x.badge === badge && x.niveau === niveau);

/** Ce que ces badges débloquent, objets offerts compris */
export function debloques(etats: EtatBadge[]): Set<string> {
  const rang = new Map(etats.map((e) => [e.def.id, e.niveau ? NIVEAUX.indexOf(e.niveau) : -1]));
  return new Set(
    OBJETS.filter((x) => !x.badge || (rang.get(x.badge) ?? -1) >= (x.niveau ? NIVEAUX.indexOf(x.niveau) : 0)).map(cleObjet),
  );
}

/** « En feu · argent » */
export function origine(x: Objet, etats: EtatBadge[]): string {
  const e = etats.find((b) => b.def.id === x.badge);
  if (!e) return 'offert';
  return x.niveau ? `${e.def.nom} · ${x.niveau}` : e.def.nom;
}

/** Ce qu'il reste à faire pour l'obtenir : « 4 / 7 j » */
export function reste(x: Objet, etats: EtatBadge[]): string {
  const e = etats.find((b) => b.def.id === x.badge);
  if (!e) return '';
  const seuil = e.def.paliers?.find((p) => p.niveau === x.niveau)?.seuil ?? e.def.seuil ?? 1;
  return compte(e, seuil);
}

export function compte(e: EtatBadge, seuil: number): string {
  if (e.def.sens === 'min') {
    const mmss = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    return `${Number.isFinite(e.valeur) ? mmss(e.valeur) : '—'} / moins de ${mmss(seuil)}`;
  }
  const u = e.def.unite;
  const pluriel = u && u.length > 2 && u !== 'fois' && seuil > 1 ? `${u}s` : u;
  return `${Math.min(e.valeur, seuil)} / ${seuil}${pluriel ? ` ${pluriel}` : ''}`;
}

/** Un look dont on retire ce qui n'est pas débloqué */
export function permis(l: Look, ouverts: Set<string>): Look {
  const r = { ...l } as Record<Emplacement, string>;
  for (const e of EMPLACEMENTS) if (!ouverts.has(`${e}.${r[e]}`)) r[e] = LOOK_DEFAUT[e];
  return lisLook(EMPLACEMENTS.map((e) => r[e]).join('.'));
}

/* ---------- Déjà vus : ce qui vient de se débloquer porte une pastille ---------- */

const CLE_VUS = 'game7le:vestiaire-vus';
export function objetsVus(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(CLE_VUS) || '[]') as string[]);
  } catch {
    return new Set();
  }
}
export function marqueVus(cles: Iterable<string>) {
  try {
    localStorage.setItem(CLE_VUS, JSON.stringify([...new Set([...objetsVus(), ...cles])]));
  } catch {
    /* stockage indisponible : la pastille reviendra */
  }
}
/** Débloqués, et pas encore regardés (les objets offerts ne comptent pas) */
export function aDecouvrir(ouverts: Set<string>): Objet[] {
  const vus = objetsVus();
  return OBJETS.filter((x) => x.badge && ouverts.has(cleObjet(x)) && !vus.has(cleObjet(x)));
}

