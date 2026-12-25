import { useEffect, useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { calculeStats, estEnDirect, statsParJeu, formatHeures, formatDateCourte } from '../lib/stats';
import { rangsReels } from '../lib/classement';
import { useHistoriqueEtat } from '../lib/useHistorique';
import { classePodium, usePodiumSemaine } from '../lib/useChampion';
import { usePseudo } from '../lib/usePseudo';
import { useBadgeEpingle, useBadgesJoueurs } from '../lib/useBadges';
import { supabase } from '../lib/supabase';
import GameIcon, { SymFlamme } from '../components/GameIcon';
import { BadgePicto } from '../components/BadgeIcon';
import BadgesGrille from '../components/BadgesGrille';
import { Portrait } from '../components/Compagnon';
import { useApparence, useApparenceDe } from '../lib/useApparence';
import { formatMs, formatSec } from '../lib/time';
import { todayStr } from '../lib/rng';
import { dit } from '../lib/langue';

function Tuile({ label, valeur, sous }: { label: string; valeur: React.ReactNode; sous?: string }) {
  return (
    <div className="stat-tile">
      <span className="label">{label}</span>
      <span className="valeur">{valeur}</span>
      {sous && <span className="sous">{sous}</span>}
    </div>
  );
}

/** `/profil` : son propre profil. `/joueur/:pseudo` : celui d'un autre joueur. */
export default function Profil() {
  const moi = usePseudo();
  const param = useParams().pseudo;
  if (param === moi) return <Navigate to="/profil" replace />;
  return <ProfilDe key={param ?? moi} pseudo={param ?? moi} autre={param != null} />;
}

function ProfilDe({ pseudo, autre }: { pseudo: string; autre: boolean }) {
  // Badge épinglé : le store du joueur courant pour soi, une lecture publique
  // pour un autre (interroger le store avec son pseudo le réinitialiserait).
  const monBadge = useBadgeEpingle(usePseudo());
  const badgesAutres = useBadgesJoueurs(autre ? [pseudo] : []);
  const badge = autre ? badgesAutres[pseudo] ?? '' : monBadge;
  const monLook = useApparence(usePseudo());
  const sonLook = useApparenceDe(autre ? pseudo : null);
  const look = autre ? sonLook : monLook;
  const podium = usePodiumSemaine();
  // L'historique d'un autre ne vient que du serveur : sans repli local, qui
  // montrerait nos propres runs sous son nom.
  const historique = useHistoriqueEtat(pseudo, !autre);
  // Seuls les runs joués le jour même comptent — pas les archives rejouées.
  const runsLive = historique.runs.filter(estEnDirect);
  const s = calculeStats(runsLive, todayStr());
  const parJeu = statsParJeu(runsLive);

  // Rangs réels (Supabase) par date jouée ; null tant que non chargés ou sans backend.
  const [rangs, setRangs] = useState<Record<string, { rang: number; total: number }> | null>(null);
  const datesKey = runsLive
    .map((r) => r.date)
    .sort()
    .join(',');
  useEffect(() => {
    let vivant = true;
    rangsReels(pseudo, datesKey ? datesKey.split(',') : []).then((r) => vivant && setRangs(r));
    return () => {
      vivant = false;
    };
  }, [pseudo, datesKey]);

  // Meilleur rang : réel si le backend a répondu, sinon l'estimation locale.
  let meilleurRang: { rang: number; date: string; estime: boolean } | null =
    s.meilleurRang && { ...s.meilleurRang, estime: true };
  const rangsConnus = Object.entries(rangs ?? {});
  if (rangsConnus.length > 0) {
    const [date, v] = rangsConnus.reduce((a, b) => (b[1].rang < a[1].rang ? b : a));
    meilleurRang = { rang: v.rang, date, estime: false };
  }

  const runsTries = [...runsLive].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div className="prose" style={{ maxWidth: 640 }}>
      <div className="profil-tete">
        {look && (
          <span className="profil-portrait">
            <Portrait look={look} />
          </span>
        )}
        <h1 className="profil-titre">
          <BadgePicto token={badge} size={32} />
          <span className={classePodium(podium, pseudo)}>{pseudo}</span>
        </h1>
        {!autre && (
          <Link className="btn btn-sm" to="/vestiaire">
            {dit('Vestiaire', 'Wardrobe')}
          </Link>
        )}
      </div>
      <p className="muted">
        {autre
          ? dit('Profil public : les stats viennent des runs du jour enregistrés sous ce pseudo.', 'Public profile: the stats come from the daily runs recorded under this username.')
          : dit('Les stats viennent des runs enregistrés sous votre pseudo.', 'The stats come from the runs recorded under your username.')}
      </p>
      {autre && !supabase ? (
        <div className="etat-vide">
          <p className="muted">{dit("Le profil des autres joueurs n'est disponible qu'en ligne.", "Other players' profiles are only available online.")}</p>
        </div>
      ) : autre && historique.charge ? (
        <p className="muted">{dit('Chargement du profil…', 'Loading the profile…')}</p>
      ) : s.runs === 0 ? (
        <div className="etat-vide">
          <p className="muted">
            {autre ? dit('Aucun run enregistré sous ce pseudo.', 'No run recorded under this username.') : dit("Aucun run pour l'instant.", 'No runs yet.')}
          </p>
          {!autre && (
            <Link className="btn btn-primary" to="/jouer">
              {dit('Lancer le Game7le du jour', "Start today's Game7le")}
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <Tuile label={dit('Runs', 'Runs')} valeur={s.runs} />
            <Tuile label={dit('Sans-faute', 'Flawless')} valeur={s.flawless} />
            <Tuile label={dit('Série', 'Streak')} valeur={<>{s.streak} <SymFlamme size={20} /></>} />
            <Tuile label={dit('Run moyen', 'Average run')} valeur={formatMs(s.moyenneMs)} />
            <Tuile
              label={dit('Meilleur temps', 'Best time')}
              valeur={formatMs(s.meilleur!.ms)}
              sous={formatDateCourte(s.meilleur!.date)}
            />
            <Tuile
              label={dit('Meilleur rang', 'Best rank')}
              valeur={`#${meilleurRang!.rang}`}
              sous={`${formatDateCourte(meilleurRang!.date)}${meilleurRang!.estime ? dit(' · estimation', ' · estimate') : ''}`}
            />
            <Tuile label={dit('Taux de passe', 'Skip rate')} valeur={`${s.tauxPasseP}${dit(' %', '%')}`} />
            <Tuile label={dit('Temps total', 'Total time')} valeur={formatHeures(s.totalMs)} />
          </div>

          <BadgesGrille pseudo={pseudo} epingleAutre={autre ? badge : undefined} />

          <h2>{dit('Temps moyen par épreuve', 'Average time per game')}</h2>
          <ul className="stats-jeux">
            {parJeu.map((j) => (
              <li key={j.id}>
                <span className="nom">
                  <GameIcon id={j.id} size={18} /> {j.nom}
                </span>
                <span className="temps">{j.moyenneMs != null ? formatSec(j.moyenneMs) : '—'}</span>
                <span className="muted">
                  {j.joues}/{s.runs}{dit(' runs', ' runs')}
                </span>
              </li>
            ))}
          </ul>
          <p className="muted" style={{ fontSize: 'var(--text-sm)' }}>
            {dit('Temps brut passé sur chaque épreuve, hors bonus/malus.', 'Raw time spent on each game, without bonuses or penalties.')}
          </p>

          <h2>Runs ({s.runs})</h2>
          <ul className="runs-liste">
            {runsTries.map((r) => (
              <li key={r.date}>
                <span className="date">{formatDateCourte(r.date)}</span>
                <span className="time">{formatMs(r.totalMs)}</span>
                <span className="rang">{rangs?.[r.date] ? `#${rangs[r.date].rang}` : ''}</span>
                {autre ? (
                  <Link
                    to={`/revoir/${r.date}?pseudo=${encodeURIComponent(pseudo)}`}
                    aria-label={dit(`Revoir le run du ${formatDateCourte(r.date)}`, `Watch the run of ${formatDateCourte(r.date)}`)}
                    title={dit('Revoir le run', 'Watch the run')}
                  >
                    ▶
                  </Link>
                ) : (
                  <Link to={`/jouer/${r.date}`} aria-label={dit(`Rejouer le ${formatDateCourte(r.date)}`, `Replay ${formatDateCourte(r.date)}`)}>
                    →
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </>
      )}

      {!autre && (
        <p className="muted mt-6" style={{ fontSize: 'var(--text-sm)' }}>
          {dit('Comment vous situez-vous ? Les ', 'How do you compare? The ')}<Link to="/statistiques">{dit('statistiques globales', 'global statistics')}</Link>{' '}
          {dit('comparent chaque épreuve à celles de tous les joueurs. Changer de pseudo ? Direction les', "set each game against everyone else's. Want to change your username? Head to the")}{' '}
          <Link to="/parametres">{dit('paramètres', 'settings')}</Link>.
        </p>
      )}
    </div>
  );
}
