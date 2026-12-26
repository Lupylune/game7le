import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Entry } from '../lib/classement';
import { formatMs } from '../lib/time';
import { SymEtincelle, SymEtoile } from './GameIcon';
import { BadgePicto } from './BadgeIcon';
import { parseToken } from '../lib/badges';
import { classePodium } from '../lib/useChampion';
import SplitsPeriode from './SplitsPeriode';
import SplitsRun from './SplitsRun';
import SplitsSemaine from './SplitsSemaine';
import { dit } from '../lib/langue';

const CHRONO = dit(
  'Chrono non confirmé : run interrompu ou joué hors connexion.',
  'Time not confirmed: run interrupted or played offline.',
);

/** Sablier : le serveur n'a pas pu confirmer la durée du run. */
function IconeChrono() {
  return (
    <svg className="chrono-doute" width="12" height="12" viewBox="0 0 12 12" role="img" aria-label={CHRONO}>
      <title>{CHRONO}</title>
      <path d="M2 1h8v2H9v2H8v2h1v2h1v2H2V9h1V7h1V5H3V3H2z" fill="currentColor" />
    </svg>
  );
}

/**
 * Ligne d'un classement (top 5 de l'accueil, classement complet). Si le run
 * a des splits (runs réels ou run local), un clic déplie le détail par
 * mini-jeu, comme sur l'écran de résultats.
 *
 * Le détail n'est consultable que si l'on a soi-même terminé le défi
 * correspondant (`deverrouille`) ; sinon, un clic affiche un petit message
 * invitant à finir le défi d'abord.
 */
export default function LigneClassement({
  e,
  rank,
  place,
  deverrouille = true,
  messageVerrou,
  podium,
  revoir,
  profil = false,
}: {
  e: Entry;
  rank: number;
  /** Rang dans la page affichée (cascade d'apparition), si la liste ne commence pas au premier */
  place?: number;
  deverrouille?: boolean;
  messageVerrou?: string;
  /** Podium de la semaine passée : effet spécial (or/argent/bronze) sur ces pseudos. */
  podium?: string[];
  /** Lien vers la relecture du run (classements d'un jour ou d'un défi) ;
   *  `false` : pas d'enregistrement pour ce run, mais la colonne est gardée
   *  pour que les temps restent alignés avec les lignes qui en ont un. */
  revoir?: string | false;
  /** Pseudo cliquable vers le profil du joueur (vrais joueurs uniquement, pas
   *  le peloton simulé). */
  profil?: boolean;
}) {
  const [ouvert, setOuvert] = useState(false);
  const [verrouAffiche, setVerrouAffiche] = useState(false);
  const depliable = !!e.lines?.length || !!e.semaine?.length || !!e.periode?.length;
  // Seuls les splits par mini-jeu sont sous verrou (ils dévoilent le défi du
  // jour) ; les détails agrégés ne montrent que des temps, jamais de puzzle.
  const verrouille = !!e.lines?.length && !deverrouille;

  useEffect(() => {
    if (!verrouAffiche) return;
    const t = setTimeout(() => setVerrouAffiche(false), 2600);
    return () => clearTimeout(t);
  }, [verrouAffiche]);

  function onClic() {
    if (verrouille) {
      setVerrouAffiche(true);
    } else {
      setOuvert((v) => !v);
    }
  }

  const contenu = (
    <>
      <span className={`rank${rank <= 3 ? ` rank-${rank}` : ''}`}>{rank}</span>
      <span className="name">
        {parseToken(e.badge) ? (
          <BadgePicto token={e.badge} size={16} />
        ) : (
          e.badge && <SymEtoile />
        )}{' '}
        {profil ? (
          <Link
            className={`row-pseudo ${classePodium(podium ?? [], e.pseudo)}`}
            to={e.me ? '/profil' : `/joueur/${encodeURIComponent(e.pseudo)}`}
          >
            {e.pseudo}
          </Link>
        ) : (
          <span className={classePodium(podium ?? [], e.pseudo)}>{e.pseudo}</span>
        )}
        {e.me && dit(' (vous)', ' (you)')}
        {e.verifie === false && <IconeChrono />}
      </span>
      {e.jours != null && (
        <span className="jours">
          {e.jours} {dit('j', 'd')}
        </span>
      )}
      <span className="time">{formatMs(e.ms)}</span>
      <span>{e.flawless && <SymEtincelle />}</span>
      {revoir === false && <span className="row-revoir-icone vide" aria-hidden />}
      {revoir &&
        (verrouille ? (
          <button
            type="button"
            className="row-revoir-icone verrou"
            aria-label={dit(`Revoir le run de ${e.pseudo} (verrouillé)`, `Watch ${e.pseudo}'s run (locked)`)}
            title={dit('Revoir le run', 'Watch the run')}
            onClick={() => setVerrouAffiche(true)}
          >
            <IconeRevoir />
          </button>
        ) : (
          <Link
            className="row-revoir-icone"
            to={revoir}
            aria-label={dit(`Revoir le run de ${e.pseudo}`, `Watch ${e.pseudo}'s run`)}
            title={dit('Revoir le run', 'Watch the run')}
          >
            <IconeRevoir />
          </Link>
        ))}
      {depliable &&
        (verrouille ? (
          <svg className="cadenas" width="12" height="12" viewBox="0 0 12 12" aria-hidden>
            <rect x="2.5" y="5.5" width="7" height="5" rx="1" fill="currentColor" />
            <path
              d="M4 5.5V4a2 2 0 0 1 4 0v1.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.3"
            />
          </svg>
        ) : (
          <svg className="chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden>
            <path
              d="M2 4l4 4 4-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        ))}
    </>
  );

  return (
    <li
      className={`row${e.me ? ' me' : ''}${ouvert ? ' open' : ''}`}
      style={{ '--i': place ?? rank - 1 } as CSSProperties}
    >
      {/* Toute la ligne déplie le détail, mais le pseudo est un lien : un lien
          ne pouvant pas vivre dans un bouton, le bouton est tendu sous la ligne
          (position absolue) et le lien posé par-dessus. */}
      <div className="row-main">
        {depliable && (
          <button
            type="button"
            className="row-toggle"
            aria-expanded={verrouille ? undefined : ouvert}
            aria-label={dit(`Détail des temps de ${e.pseudo}`, `${e.pseudo}'s time details`)}
            onClick={onClic}
          />
        )}
        {contenu}
      </div>
      {verrouAffiche && (
        <div className="row-verrou" role="status">
          {messageVerrou ?? dit('Terminez le défi pour voir le détail des temps.', 'Finish the challenge to see the time details.')}
        </div>
      )}
      {ouvert && !verrouille && e.semaine?.length ? <SplitsSemaine jours={e.semaine} /> : null}
      {ouvert && !verrouille && e.periode?.length ? (
        <SplitsPeriode jours={e.periode} total={e.jours} />
      ) : null}
      {ouvert && !verrouille && e.lines && <SplitsRun lines={e.lines} />}
      {ouvert && !verrouille && e.verifie === false && <p className="row-chrono">{CHRONO}</p>}
      {ouvert && !verrouille && e.lines && revoir && (
        <Link className="btn btn-sm row-revoir" to={revoir}>
          {dit('Revoir le run', 'Watch the run')}
        </Link>
      )}
    </li>
  );
}

/** Flèche circulaire autour d'un triangle de lecture : « revoir le run ». */
function IconeRevoir() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
      <path
        d="M2.6 9.5A5.6 5.6 0 1 0 3.9 4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M3.9 1.4V4.3H6.8"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M6.6 5.6v4.8L10.6 8z" fill="currentColor" />
    </svg>
  );
}
