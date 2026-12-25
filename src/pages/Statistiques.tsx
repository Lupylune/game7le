import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import GameIcon, { SymEtincelle } from '../components/GameIcon';
import BalleDeFoin from '../components/BalleDeFoin';
import { CourbeDistribution, CourbeJours } from '../components/Graphes';
import {
  MIN_PARTIES_SPECIALISTE,
  statsGlobales,
  type StatsGlobales,
  type StatsJeuGlobal,
} from '../lib/statsGlobales';
import { formatDateCourte, formatHeures } from '../lib/stats';
import { formatAdjust, formatMs, formatSec, formatSecNu } from '../lib/time';
import { usePseudo } from '../lib/usePseudo';
import { dit, LANGUE } from '../lib/langue';

type Onglet = 'quotidien' | 'defi';
type Tri = 'nom' | 'moyenne' | 'record' | 'parties';

function Tuile({
  label,
  valeur,
  sous,
}: {
  label: string;
  valeur: React.ReactNode;
  sous?: React.ReactNode;
}) {
  return (
    <div className="stat-tile">
      <span className="label">{label}</span>
      <span className="valeur">{valeur}</span>
      {sous && <span className="sous">{sous}</span>}
    </div>
  );
}

/** Bilan bonus/malus cumulé, signé et compact : « +1h 15m », « −12m ». */
function formatBilan(ms: number): string {
  return `${ms < 0 ? '−' : '+'}${formatHeures(Math.abs(ms))}`;
}

/** Marque (temps + auteur) : le pseudo en sous-titre de la tuile. */
function sousMarque(m: { pseudo: string; date: string } | null): React.ReactNode {
  return m ? `${m.pseudo} · ${formatDateCourte(m.date)}` : undefined;
}

/** Répartition réussies / passées / ratées d'une épreuve, en barre empilée. */
function BarreIssues({ j }: { j: StatsJeuGlobal }) {
  const parts: { cle: string; n: number; classe: string; label: string }[] = [
    { cle: 'ok', n: j.reussies, classe: 'ok', label: dit('réussies', 'passed') },
    { cle: 'skip', n: j.passees, classe: 'skip', label: dit('passées', 'skipped') },
    { cle: 'ko', n: j.echouees, classe: 'ko', label: dit('ratées', 'failed') },
  ];
  return (
    <span
      className="issues"
      title={parts.map((p) => `${p.n} ${p.label}`).join(' · ')}
      aria-label={parts.map((p) => `${p.n} ${p.label}`).join(', ')}
    >
      {parts
        .filter((p) => p.n > 0)
        .map((p) => (
          <span key={p.cle} className={p.classe} style={{ flexGrow: p.n }} />
        ))}
    </span>
  );
}

/** Légende des barres d'issues : la teinte n'est jamais la seule information. */
function LegendeIssues() {
  return (
    <p className="issues-legende opt">
      {dit('Issues :', 'Outcomes:')}
      {[
        ['ok', dit('réussies', 'passed')],
        ['skip', dit('passées', 'skipped')],
        ['ko', dit('ratées', 'failed')],
      ].map(([classe, label]) => (
        <span key={classe}>
          <span className={`pastille ${classe}`} aria-hidden />
          {label}
        </span>
      ))}
    </p>
  );
}

/** Ordre des épreuves : les valeurs manquantes finissent toujours en bas. */
function comparateur(tri: Tri): (a: StatsJeuGlobal, b: StatsJeuGlobal) => number {
  const parTemps = (x: number | null, y: number | null) =>
    x == null ? 1 : y == null ? -1 : x - y;
  if (tri === 'moyenne') return (a, b) => parTemps(a.moyenneMs, b.moyenneMs);
  if (tri === 'record') return (a, b) => parTemps(a.meilleur?.ms ?? null, b.meilleur?.ms ?? null);
  if (tri === 'parties') return (a, b) => b.parties - a.parties;
  return (a, b) => a.nom.localeCompare(b.nom, LANGUE);
}

export default function Statistiques() {
  const pseudo = usePseudo();
  const [params, setParams] = useSearchParams();
  const onglet: Onglet = params.get('onglet') === 'defi' ? 'defi' : 'quotidien';
  const [tri, setTri] = useState<Tri>('moyenne');
  const [s, setS] = useState<StatsGlobales | null>(null);
  // Dimension de la courbe : le run entier, ou une épreuve en particulier
  const [courbe, setCourbe] = useState<string>('run');

  useEffect(() => {
    let vivant = true;
    setS(null);
    statsGlobales(pseudo, onglet === 'defi').then((r) => vivant && setS(r));
    return () => {
      vivant = false;
    };
  }, [pseudo, onglet]);

  const jeuxTries = useMemo(() => (s ? [...s.jeux].sort(comparateur(tri)) : []), [s, tri]);
  const specialistes = useMemo(
    () => jeuxTries.filter((j) => j.specialiste).sort((a, b) => a.nom.localeCompare(b.nom, LANGUE)),
    [jeuxTries],
  );

  const onglets = (
    <div className="lb-tabs" role="tablist">
      {(
        [
          { id: 'quotidien', label: dit('Défi du jour', "Today's challenge") },
          { id: 'defi', label: dit('Défi difficile', 'Hard challenge') },
        ] as const
      ).map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={onglet === o.id}
          className={`lb-tab${onglet === o.id ? ' actif' : ''}`}
          onClick={() => setParams(o.id === 'quotidien' ? {} : { onglet: o.id }, { replace: true })}
        >
          {o.label}
        </button>
      ))}
    </div>
  );

  if (!s) {
    return (
      <div className="prose" style={{ maxWidth: 760 }}>
        <h1>{dit('Statistiques', 'Statistics')}</h1>
        {onglets}
        <ol aria-hidden className="lb lb-skeleton mt-4">
          {Array.from({ length: 8 }, (_, i) => (
            <li className="row" key={i} />
          ))}
        </ol>
      </div>
    );
  }

  if (s.runs === 0) {
    return (
      <div className="prose" style={{ maxWidth: 760 }}>
        <h1>{dit('Statistiques', 'Statistics')}</h1>
        {onglets}
        <BalleDeFoin />
        <p className="muted center">
          {dit("Aucun run enregistré pour l'instant.", 'No runs recorded yet.')}{' '}
          <Link to={onglet === 'defi' ? '/defi' : '/jouer'}>{dit('Ouvrez le bal →', 'Be the first →')}</Link>
        </p>
      </div>
    );
  }

  const trieur = (cle: Tri, label: string) => (
    <button
      className={`tri${tri === cle ? ' actif' : ''}`}
      onClick={() => setTri(cle)}
      aria-pressed={tri === cle}
    >
      {label}
    </button>
  );

  return (
    <div className="prose" style={{ maxWidth: 760 }}>
      <h1>{dit('Statistiques', 'Statistics')}</h1>
      {onglets}
      <p className="muted">
        {s.reel
          ? dit(`Sur les ${s.runs} runs enregistrés${
              s.depuis ? dit(` du ${formatDateCourte(s.depuis)} à aujourd'hui`, ` from ${formatDateCourte(s.depuis)} to today`) : ''
            }, tous joueurs confondus — premières tentatives uniquement (les archives rejouées ne comptent pas).`, `From the ${s.runs} recorded runs${s.depuis ? dit(` du ${formatDateCourte(s.depuis)} à aujourd'hui`, ` from ${formatDateCourte(s.depuis)} to today`) : ''}, all players together — first attempts only (replayed archives do not count).`)
          : dit('Backend absent : ces statistiques ne portent que sur vos runs enregistrés dans ce navigateur.', 'No backend: these statistics only cover the runs recorded in this browser.')}
      </p>

      <h2>{dit("Vue d'ensemble", 'Overview')}</h2>
      <div className="stats-grid">
        <Tuile label={dit('Runs', 'Runs')} valeur={s.runs} sous={dit(`${s.joueurs} joueur${s.joueurs > 1 ? 's' : ''}`, `${s.joueurs} player${s.joueurs > 1 ? 's' : ''}`)} />
        <Tuile label={dit('Run moyen', 'Average run')} valeur={formatMs(s.moyenneRunMs)} sous={dit(`médiane ${formatMs(s.medianeRunMs)}`, `median ${formatMs(s.medianeRunMs)}`)} />
        <Tuile
          label={dit('Meilleur run', 'Best run')}
          valeur={formatMs(s.meilleurRun!.ms)}
          sous={sousMarque(s.meilleurRun)}
        />
        <Tuile label={dit('Run le plus lent', 'Slowest run')} valeur={formatMs(s.pireRun!.ms)} sous={sousMarque(s.pireRun)} />
        <Tuile
          label={dit('Sans-faute', 'Flawless')}
          valeur={
            <>
              {s.flawless} <SymEtincelle size={18} />
            </>
          }
          sous={dit(`${Math.round((s.flawless / s.runs) * 100)}\u00a0% des runs`, `${Math.round((s.flawless / s.runs) * 100)}% of runs`)}
        />
        <Tuile
          label={dit('Épreuve moyenne', 'Average game')}
          valeur={s.moyenneEpreuveMs != null ? formatSec(s.moyenneEpreuveMs) : '—'}
          sous={dit(`${s.epreuves} épreuves jouées`, `${s.epreuves} games played`)}
        />
        <Tuile
          label={dit('Issues', 'Outcomes')}
          valeur={`${s.tauxReussiteP}${dit('\u00a0%', '%')}`}
          sous={dit(`réussite · ${s.tauxPasseP}\u00a0% passées · ${s.tauxEchecP}\u00a0% ratées`, `success · ${s.tauxPasseP}% skipped · ${s.tauxEchecP}% failed`)}
        />
        <Tuile
          label={dit('Bilan bonus / malus', 'Bonus / penalty balance')}
          valeur={formatBilan(s.bonusMs + s.malusMs)}
          sous={dit(`${formatBilan(s.bonusMs)} gagnés · ${formatBilan(s.malusMs)} perdus`, `${formatBilan(s.bonusMs)} saved · ${formatBilan(s.malusMs)} lost`)}
        />
        <Tuile label={dit('Temps de jeu cumulé', 'Total playing time')} valeur={formatHeures(s.tempsTotalMs)} />
        {s.jourFacile && (
          <Tuile
            label={dit('Journée la plus rapide', 'Fastest day')}
            valeur={formatMs(s.jourFacile.ms)}
            sous={`${formatDateCourte(s.jourFacile.date)} · ${s.jourFacile.runs} runs`}
          />
        )}
        {s.jourDur && (
          <Tuile
            label={dit('Journée la plus dure', 'Hardest day')}
            valeur={formatMs(s.jourDur.ms)}
            sous={`${formatDateCourte(s.jourDur.date)} · ${s.jourDur.runs} runs`}
          />
        )}
      </div>

      <h2>{dit('Distribution', 'Distribution')}</h2>
      <CourbeDistribution
        tranches={s.distribution.tranches}
        courbe={s.distribution.courbe}
        pas={s.distribution.pas}
        debordement={s.distribution.debordement}
        borne={s.distribution.borne}
        medianeMs={s.medianeRunMs}
        moiMs={s.moiMoyenneRunMs}
        moiPercentileP={s.moiPercentileP}
        pseudo={pseudo}
      />

      <h2>{dit('Jour après jour', 'Day by day')}</h2>
      <div className="g-choix">
        <label htmlFor="courbe-jeu">{dit('Ce que suit la courbe :', 'What the curve follows:')}</label>
        <select
          id="courbe-jeu"
          value={courbe}
          onChange={(e) => setCourbe(e.target.value)}
        >
          <option value="run">{dit('Temps du run entier', 'Whole run time')}</option>
          {[...s.jeux]
            .sort((a, b) => a.nom.localeCompare(b.nom, LANGUE))
            .map((j) => (
              <option key={j.id} value={j.id}>
                {j.nom}
              </option>
            ))}
        </select>
      </div>
      {(() => {
        const jeu = s.jeux.find((j) => j.id === courbe);
        const points = jeu ? s.serieParJeu[jeu.id] ?? [] : s.serieRuns;
        if (points.length === 0)
          return <p className="muted">{dit('Pas encore de temps enregistré sur cette épreuve.', 'No time recorded for this game yet.')}</p>;
        return (
          <CourbeJours
            key={courbe}
            points={points}
            titre={jeu ? dit(`${jeu.nom} — temps moyen par jour`, `${jeu.nom} — average time per day`) : dit('Temps de run moyen par jour', 'Average run time per day')}
            sousTitre={
              jeu
                ? dit('Moyenne du jour sur les tentatives réussies, et votre temps quand vous avez joué.', 'Daily average of successful attempts, and your time on the days you played.')
                : dit('Moyenne des runs du jour (bonus et pénalités compris), et votre run quand vous avez joué.', "Average of the day's runs (bonuses and penalties included), and your run on the days you played.")
            }
            pseudo={pseudo}
          />
        );
      })()}

      <h2>{dit('Par épreuve', 'By game')}</h2>
      <div className="tris">
        <span className="muted">{dit('Trier :', 'Sort:')}</span>
        {trieur('moyenne', dit('Moyenne', 'Average'))}
        {trieur('record', dit('Record', 'Record'))}
        {trieur('parties', dit('Parties', 'Plays'))}
        {trieur('nom', dit('Nom', 'Name'))}
      </div>
      <LegendeIssues />
      <div className="table-scroll">
        <table className="stats-table par-jeu">
          <thead>
            <tr>
              <th>{dit('Épreuve', 'Game')}</th>
              {/* L'unité est portée une fois par l'en-tête : seize lignes de
                  « 10,8 s » alignaient seize unités pour rien. */}
              <th>
                {dit('Moyenne ', 'Average ')}<span className="unite">(s)</span>
              </th>
              <th>
                {dit('Record ', 'Record ')}<span className="unite">(s)</span>
              </th>
              <th className="opt">
                {dit('Pire ', 'Worst ')}<span className="unite">(s)</span>
              </th>
              <th>
                {dit('Vous ', 'You ')}<span className="unite">(s)</span>
              </th>
              <th className="opt">{dit('Issues', 'Outcomes')}</th>
            </tr>
          </thead>
          <tbody>
            {jeuxTries.map((j) => (
              <tr key={j.id}>
                <th scope="row">
                  <span className="nom">
                    <GameIcon id={j.id} size={18} /> {j.nom}
                  </span>
                  <span className="sous">
                    {j.parties}{dit(' partie', ' play')}{j.parties > 1 ? 's' : ''}
                    {j.ajustMoyenMs !== 0 && <> · {formatAdjust(j.ajustMoyenMs)}{dit(' en moyenne', ' on average')}</>}
                  </span>
                </th>
                <td>{j.moyenneMs != null ? formatSecNu(j.moyenneMs) : '—'}</td>
                <td>
                  {j.meilleur ? (
                    <>
                      {formatSecNu(j.meilleur.ms)}
                      <span className="sous">{j.meilleur.pseudo}</span>
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="opt">
                  {j.pire ? (
                    <>
                      {formatSecNu(j.pire.ms)}
                      <span className="sous">{j.pire.pseudo}</span>
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td className={j.moi.moyenneMs != null ? 'moi' : ''}>
                  {j.moi.moyenneMs != null ? (
                    <>
                      {formatSecNu(j.moi.moyenneMs)}
                      <span className="sous">record {formatSecNu(j.moi.meilleurMs!)}</span>
                    </>
                  ) : (
                    '—'
                  )}
                </td>
                <td className="opt">
                  <BarreIssues j={j} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="muted" style={{ fontSize: 'var(--text-sm)' }}>
        {dit("Temps brut passé sur l'épreuve, hors bonus/malus, et seulement quand elle a été réussie — une épreuve passée ou ratée n'entre ni dans les moyennes ni dans les records. « Vous » = votre moyenne et votre record sous le pseudo ", 'Raw time spent on the game, without bonuses or penalties, and only when it was passed — a skipped or failed game counts neither in averages nor in records. “You” = your average and your record under the username ')}{pseudo}.
      </p>

      {specialistes.length > 0 && (
        <>
          <h2>{dit('Les spécialistes', 'The specialists')}</h2>
          <p className="muted">
            {dit('Meilleure moyenne par épreuve, à partir de ', 'Best average per game, from ')}{MIN_PARTIES_SPECIALISTE}{dit(' parties réussies.', ' passed games.')}
          </p>
          <ul className="stats-jeux">
            {specialistes.map((j) => (
              <li key={j.id}>
                <span className="nom">
                  <GameIcon id={j.id} size={18} /> {j.nom}
                </span>
                <span className={`temps${j.specialiste!.pseudo === pseudo ? ' moi' : ''}`}>
                  {j.specialiste!.pseudo}
                </span>
                <span className="temps">{formatSec(j.specialiste!.ms)}</span>
                <span className="muted opt">{j.specialiste!.parties}{dit(' parties', ' plays')}</span>
              </li>
            ))}
          </ul>
        </>
      )}

      <p className="muted mt-6" style={{ fontSize: 'var(--text-sm)' }}>
        {dit('Vos stats à vous : ', 'Your own stats: ')}<Link to="/profil">{dit('votre profil', 'your profile')}</Link>{dit('. Qui est devant ?', '. Who is ahead?')}{' '}
        <Link to="/classement">{dit('le classement', 'the leaderboard')}</Link>.
      </p>
    </div>
  );
}
