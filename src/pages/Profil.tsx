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
            Vestiaire
          </Link>
        )}
      </div>
      <p className="muted">
        {autre
          ? 'Profil public : les stats viennent des runs du jour enregistrés sous ce pseudo.'
          : 'Compte sans mot de passe, identifié par pseudo — les stats sont synchronisées depuis vos runs enregistrés sous ce pseudo.'}
      </p>
      {autre && !supabase ? (
        <div className="etat-vide">
          <p className="muted">Le profil des autres joueurs n'est disponible qu'en ligne.</p>
        </div>
      ) : autre && historique.charge ? (
        <p className="muted">Chargement du profil…</p>
      ) : s.runs === 0 ? (
        <div className="etat-vide">
          <p className="muted">
            {autre ? 'Aucun run enregistré sous ce pseudo.' : "Aucun run pour l'instant."}
          </p>
          {!autre && (
            <Link className="btn btn-primary" to="/jouer">
              Lancer le Game7le du jour
            </Link>
          )}
        </div>
      ) : (
        <>
          <div className="stats-grid">
            <Tuile label="Runs" valeur={s.runs} />
            <Tuile label="Sans-faute" valeur={s.flawless} />
            <Tuile label="Série" valeur={<>{s.streak} <SymFlamme size={20} /></>} />
            <Tuile label="Run moyen" valeur={formatMs(s.moyenneMs)} />
            <Tuile
              label="Meilleur temps"
              valeur={formatMs(s.meilleur!.ms)}
              sous={formatDateCourte(s.meilleur!.date)}
            />
            <Tuile
              label="Meilleur rang"
              valeur={`#${meilleurRang!.rang}`}
              sous={`${formatDateCourte(meilleurRang!.date)}${meilleurRang!.estime ? ' · estimation' : ''}`}
            />
            <Tuile label="Taux de passe" valeur={`${s.tauxPasseP} %`} />
            <Tuile label="Temps total" valeur={formatHeures(s.totalMs)} />
          </div>

          <BadgesGrille pseudo={pseudo} epingleAutre={autre ? badge : undefined} />

          <h2>Temps moyen par épreuve</h2>
          <ul className="stats-jeux">
            {parJeu.map((j) => (
              <li key={j.id}>
                <span className="nom">
                  <GameIcon id={j.id} size={18} /> {j.nom}
                </span>
                <span className="temps">{j.moyenneMs != null ? formatSec(j.moyenneMs) : '—'}</span>
                <span className="muted">
                  {j.joues}/{s.runs} runs
                </span>
              </li>
            ))}
          </ul>
          <p className="muted" style={{ fontSize: 'var(--text-sm)' }}>
            Temps brut passé sur chaque épreuve, hors bonus/malus.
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
                    aria-label={`Revoir le run du ${formatDateCourte(r.date)}`}
                    title="Revoir le run"
                  >
                    ▶
                  </Link>
                ) : (
                  <Link to={`/jouer/${r.date}`} aria-label={`Rejouer le ${formatDateCourte(r.date)}`}>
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
          Comment vous situez-vous ? Les <Link to="/statistiques">statistiques globales</Link>{' '}
          comparent chaque épreuve à celles de tous les joueurs. Changer de pseudo ? Direction les{' '}
          <Link to="/parametres">paramètres</Link>.
        </p>
      )}
    </div>
  );
}
