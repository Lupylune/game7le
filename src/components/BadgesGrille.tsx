import { Link } from 'react-router-dom';
import { choisisBadge, useBadgeEpingle, useBadges } from '../lib/useBadges';
import { usePseudo } from '../lib/usePseudo';
import { NIVEAUX, tokenBadge, type EtatBadge } from '../lib/badges';
import { compte, recompense } from '../lib/vestiaire';
import BadgeIcon from './BadgeIcon';
import { Vignette } from './Compagnon';
import { dit } from '../lib/langue';

/** Avancée vers le prochain palier, de 0 à 1 */
function avancee(e: EtatBadge): number {
  if (e.prochainSeuil == null) return 1;
  if (e.def.sens === 'min') return Number.isFinite(e.valeur) ? Math.min(1, e.prochainSeuil / e.valeur) : 0;
  return Math.min(1, e.valeur / e.prochainSeuil);
}

/** Les récompenses d'un badge, un palier par case : allumée, ou en silhouette. */
function Recompenses({ e }: { e: EtatBadge }) {
  const rang = e.niveau ? NIVEAUX.indexOf(e.niveau) : -1;
  const paliers = e.def.paliers ?? [{ niveau: undefined, seuil: e.def.seuil ?? 1 }];
  return (
    <ul className="badge-lots">
      {paliers.map((p, i) => {
        const o = recompense(e.def.id, p.niveau);
        if (!o) return null;
        const gagne = e.def.paliers ? i <= rang : e.debloque;
        return (
          <li key={o.id} className={`badge-lot ${p.niveau ?? 'or'}${gagne ? '' : ' verrou'}`} title={gagne ? o.nom : `${o.nom} : ${compte(e, p.seuil)}`}>
            <Vignette ou={o.ou} id={o.id} cote={48} eteint={!gagne} />
            <span className="badge-lot-nom">{o.nom}</span>
          </li>
        );
      })}
    </ul>
  );
}

/**
 * Grille des badges (achievements) d'un pseudo : la médaille au métal du niveau
 * atteint, la progression, et ce que chaque palier débloque au vestiaire. Sur son
 * propre profil, cliquer une médaille l'épingle à gauche du pseudo (re-clic pour la
 * retirer) ; sur celui d'un autre joueur (`epingleAutre` fourni), lecture seule.
 */
export default function BadgesGrille({
  pseudo,
  epingleAutre,
}: {
  pseudo: string;
  /** Badge épinglé par un autre joueur : grille en lecture seule. */
  epingleAutre?: string;
}) {
  const autre = epingleAutre !== undefined;
  const etats = useBadges(pseudo, !autre);
  // Le store du badge épinglé est celui du joueur courant : on ne l'interroge
  // jamais avec le pseudo d'un autre, ce qui le réinitialiserait.
  const monChoix = useBadgeEpingle(usePseudo());
  const choix = autre ? epingleAutre : monChoix;
  const nbDebloques = etats.filter((e) => e.debloque).length;

  function choisir(e: EtatBadge) {
    if (!e.debloque || autre) return;
    const token = tokenBadge(e.def.id, e.niveau);
    choisisBadge(pseudo, choix === token ? '' : token); // re-clic = retirer le picto
  }

  return (
    <>
      <h2>
        Badges ({nbDebloques}/{etats.length})
      </h2>
      {!autre && (
        <p className="muted" style={{ fontSize: 'var(--text-sm)' }}>
          {dit('Chaque palier débloque un objet du ', 'Each tier unlocks an item in the ')}<Link to="/vestiaire">{dit('vestiaire', 'wardrobe')}</Link>{dit(". Cliquez une médaille gagnée pour l'épingler à gauche de votre pseudo.", '. Click a medal you have earned to pin it next to your username.')}
        </p>
      )}
      <ul className="badges-grid">
        {etats.map((e) => {
          const epingle = e.debloque && choix === tokenBadge(e.def.id, e.niveau);
          return (
            <li key={e.def.id} className={`badge-carte${e.debloque ? ` ${e.niveau}` : ' verrou'}${epingle ? ' epingle' : ''}`}>
              <button
                type="button"
                className="badge-medaille"
                onClick={() => choisir(e)}
                disabled={!e.debloque || autre}
                aria-pressed={autre ? undefined : epingle}
                aria-label={`${e.def.nom}${epingle ? dit(', épinglé', ', pinned') : ''}`}
                title={!e.debloque ? dit('Verrouillé', 'Locked') : autre ? undefined : epingle ? dit('Retirer du pseudo', 'Remove from username') : dit('Épingler au pseudo', 'Pin to username')}
              >
                <BadgeIcon id={e.def.id} niveau={e.niveau} size={64} />
              </button>
              <div className="badge-texte">
                <span className="badge-nom">
                  {e.def.nom}
                  {epingle && <span className="badge-epingle-tag">{dit('épinglé', 'pinned')}</span>}
                </span>
                <span className="badge-desc">{e.def.desc}</span>
                <span className="badge-jauge" aria-hidden>
                  <span style={{ width: `${avancee(e) * 100}%` }} />
                </span>
                <span className="badge-progres">{e.prochainSeuil == null ? dit('Complet', 'Complete') : compte(e, e.prochainSeuil)}</span>
              </div>
              <Recompenses e={e} />
            </li>
          );
        })}
      </ul>
      <p className="muted" style={{ fontSize: 'var(--text-sm)' }}>
        {dit("Numéro 1 se débloque d'après le classement réel, indisponible hors connexion.", 'Number 1 is unlocked from the real leaderboard, which is unavailable offline.')}{' '}
        <Link to="/classement">{dit('Voir le classement →', 'See the leaderboard →')}</Link>
      </p>
    </>
  );
}
