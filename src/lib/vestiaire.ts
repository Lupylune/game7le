/**
 * Le vestiaire : ce que chaque palier de badge débloque. Les 27 paliers des onze
 * badges donnent 27 objets, un chacun. Rien n'est stocké côté joueur que son choix
 * (`useApparence.ts`) : ce qui est débloqué se recalcule depuis les badges.
 */
import { EMPLACEMENTS, lisLook, LOOK_DEFAUT, type Emplacement, type Look } from './compagnon';
import { NIVEAUX, type EtatBadge, type Niveau } from './badges';
import { dit } from './langue';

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

export const RAYONS: Record<Emplacement, string> = { compagnon: dit('Compagnons', 'Companions'), chapeau: dit('Coiffes', 'Hats'), tenue: dit('Tenues', 'Outfits'), effet: dit('Effets', 'Effects') };

const o = (ou: Emplacement, id: string, nom: string, mot: string, badge?: string, niveau?: Niveau): Objet => ({ ou, id, nom, mot, badge, niveau });

/** Rangés par rayon, du plus accessible au plus rare. */
export const OBJETS: Objet[] = [
  o('compagnon', 'renard', dit('Renard', 'Fox'), dit('Le premier compagnon, fidèle au poste.', 'The first companion, always at its post.')),
  o('compagnon', 'chat', dit('Chat noir', 'Black cat'), dit('Là tous les jours, surtout à l’heure du repas.', 'There every day, especially at mealtime.'), 'assidu', 'bronze'),
  o('compagnon', 'ours', dit('Ours brun', 'Brown bear'), dit('Il hiberne moins qu’il ne le prétend.', 'It hibernates less than it claims.'), 'costaud', 'bronze'),
  o('compagnon', 'lapin', dit('Lapin blanc', 'White rabbit'), dit('Toujours en avance, pour une fois.', 'Always early, for once.'), 'bolide', 'argent'),
  o('compagnon', 'loup', dit('Loup gris', 'Gray wolf'), dit('Il court encore quand les autres dorment.', 'Still running when the others are asleep.'), 'marathonien', 'argent'),
  o('compagnon', 'raton', dit('Raton laveur', 'Raccoon'), dit('Il fouille les vieux jours comme d’autres les poubelles.', 'It rummages through old days like others through trash cans.'), 'archiviste', 'argent'),
  o('compagnon', 'dragon', dit('Dragonneau', 'Baby dragon'), dit('Trente jours de braise pour le faire éclore.', 'Thirty days of embers to hatch it.'), 'en-feu', 'or'),
  o('compagnon', 'faon', dit('Jeune cerf', 'Young stag'), dit('Il connaît chaque sentier, à force.', 'By now it knows every trail.'), 'assidu', 'or'),
  o('compagnon', 'panthere', dit('Panthère des neiges', 'Snow leopard'), dit('Personne ne la voit, elle a tout vu.', 'Nobody sees it, it has seen everything.'), 'archiviste', 'or'),
  o('compagnon', 'kitsune', dit('Kitsune', 'Kitsune'), dit('Trois queues, zéro faute.', 'Three tails, zero mistakes.'), 'sans-faute', 'or'),
  o('compagnon', 'tigre', dit('Tigre', 'Tiger'), dit('Le défi difficile, c’est lui.', "The hard challenge? That's him."), 'costaud', 'or'),
  o('chapeau', 'aucun', dit('Tête nue', 'Bare head'), dit('Rien de tel que le vent dans les oreilles.', 'Nothing beats the wind in your ears.')),
  o('chapeau', 'pousse', dit('Jeune pousse', 'Sprout'), dit('Le début de quelque chose.', 'The start of something.'), 'premiers-pas'),
  o('chapeau', 'bandeau', dit('Bandeau de course', 'Running headband'), dit('Fait gagner deux secondes. Peut-être.', 'Saves two seconds. Maybe.'), 'bolide', 'bronze'),
  o('chapeau', 'bonnet', dit('Bonnet à pompon', 'Pompom hat'), dit('Trois jours au coin du feu.', 'Three days by the fire.'), 'en-feu', 'bronze'),
  o('chapeau', 'lunettes', dit('Lunettes rondes', 'Round glasses'), dit('Pour déchiffrer les vieux tirages.', 'For deciphering old draws.'), 'archiviste', 'bronze'),
  o('chapeau', 'laurier', dit('Laurier', 'Laurel'), dit('Pour qui a goûté à la première place.', 'For those who have tasted first place.'), 'numero-un', 'bronze'),
  o('chapeau', 'cornes', dit('Cornes', 'Horns'), dit('De quoi foncer tête baissée.', 'Just right for charging ahead.'), 'costaud', 'argent'),
  o('chapeau', 'casque', dit('Casque de centurion', 'Centurion helmet'), dit('Cent runs, un cimier.', 'A hundred runs, one crest.'), 'centurion'),
  o('chapeau', 'couronne', dit('Couronne', 'Crown'), dit('Sept fois sur le trône.', 'Seven times on the throne.'), 'numero-un', 'or'),
  o('tenue', 'aucune', dit('Sans tenue', 'No outfit'), dit('Au naturel.', 'Au naturel.')),
  o('tenue', 'echarpe', dit('Écharpe', 'Scarf'), dit('Celle des premiers voyages.', 'The one from the first journeys.')),
  o('tenue', 'noeud', dit('Nœud papillon', 'Bow tie'), dit('Impeccable, comme le run.', 'Impeccable, like the run.'), 'sans-faute', 'bronze'),
  o('tenue', 'sac', dit('Sac de voyage', 'Travel bag'), dit('Une heure de route, déjà.', 'An hour on the road already.'), 'marathonien', 'bronze'),
  o('tenue', 'cape', dit('Cape de voyage', 'Travel cape'), dit('Trente départs, trente retours.', 'Thirty departures, thirty returns.'), 'assidu', 'argent'),
  o('tenue', 'cape-royale', dit('Cape royale', 'Royal cape'), dit('Doublée d’hermine, évidemment.', 'Lined with ermine, of course.'), 'numero-un', 'argent'),
  o('tenue', 'armure', dit('Armure dorée', 'Golden armor'), dit('Le défi difficile n’a pas laissé une rayure.', "The hard challenge didn't leave a scratch."), 'elite'),
  o('effet', 'sans', dit('Aucun effet', 'No effect'), dit('La sobriété a du bon.', 'Simplicity has its charm.')),
  o('effet', 'etincelles', dit('Étincelles', 'Sparkles'), dit('Dix runs sans la moindre erreur.', 'Ten runs without a single mistake.'), 'sans-faute', 'argent'),
  o('effet', 'braises', dit('Braises', 'Embers'), dit('Une semaine entière sans s’éteindre.', 'A whole week without going out.'), 'en-feu', 'argent'),
  o('effet', 'eclairs', dit('Éclairs', 'Lightning'), dit('Sous la minute trente, l’air crépite.', 'Under a minute thirty, the air crackles.'), 'bolide', 'or'),
  o('effet', 'etoiles', dit('Ronde d’étoiles', 'Ring of stars'), dit('Un jour entier de jeu, et la nuit avec.', 'A full day of play, and the night with it.'), 'marathonien', 'or'),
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

const METAUX: Record<Niveau, string> = { bronze: 'bronze', argent: dit('argent', 'silver'), or: dit('or', 'gold') };

/** « En feu · argent » */
export function origine(x: Objet, etats: EtatBadge[]): string {
  const e = etats.find((b) => b.def.id === x.badge);
  if (!e) return dit('offert', 'free');
  return x.niveau ? `${e.def.nom} · ${METAUX[x.niveau]}` : e.def.nom;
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
    return dit(`${Number.isFinite(e.valeur) ? mmss(e.valeur) : '—'} / moins de ${mmss(seuil)}`, `${Number.isFinite(e.valeur) ? mmss(e.valeur) : '—'} / under ${mmss(seuil)}`);
  }
  const u = e.def.unite;
  const pluriel = u && u.length > 2 && !u.endsWith('s') && seuil > 1 ? `${u}s` : u;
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

