import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import GameIcon, { SymEtincelle } from '../components/GameIcon';
import BalleDeFoin from '../components/BalleDeFoin';
import { CourbeDistribution, CourbeJours } from '../components/Graphes';
import {
  parSemaine,
  statsGlobales,
  type StatsGlobales,
  type StatsJeuGlobal,
} from '../lib/statsGlobales';
import { formatDateCourte, formatHeures } from '../lib/stats';
import { formatAdjust, formatMs, formatSec } from '../lib/time';
import { usePseudo } from '../lib/usePseudo';
import { dit, LANGUE } from '../lib/langue';

type Onglet = 'quotidien' | 'defi';
type Tri = 'temps' | 'reussite' | 'nom';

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

/** Temps d'un run sans ses centièmes, qui n'apprennent rien sur une moyenne. */
function formatRun(ms: number): string {
  return formatMs(Math.round(ms / 1000) * 1000).replace(/\.\d+$/, '');
}

/** Durée d'une épreuve : « 14,7 s », puis « 1 min 16 s » au-delà de la minute. */
function formatDuree(ms: number): string {
  if (ms < 60_000) return formatSec(ms);
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}\u00a0min\u00a0${String(s % 60).padStart(2, '0')}\u00a0s`;
}

const pourcent = (p: number) => `${Math.round(p)}${dit('\u00a0%', '%')}`;
const reussite = (j: StatsJeuGlobal) => (j.parties > 0 ? (j.reussies / j.parties) * 100 : 0);

/** Au-delà de ce nombre de jours, la courbe passe à la semaine. */
const JOURS_MAX = 45;

/** Une ligne « libellé … valeur » ; ne rend rien sans valeur. */
function Ligne({ nom, children }: { nom: string; children: React.ReactNode }) {
  if (children == null || children === false) return null;
  return (
    <div>
      <dt>{nom}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** Ordre des épreuves : les valeurs manquantes finissent toujours en bas. */
function comparateur(tri: Tri): (a: StatsJeuGlobal, b: StatsJeuGlobal) => number {
  if (tri === 'temps')
    return (a, b) => (a.moyenneMs ?? Infinity) - (b.moyenneMs ?? Infinity) || a.nom.localeCompare(b.nom, LANGUE);
  if (tri === 'reussite') return (a, b) => reussite(a) - reussite(b);
  return (a, b) => a.nom.localeCompare(b.nom, LANGUE);
}

/**
 * Une épreuve : son nom, une barre de temps moyen (avec un repère à votre
 * moyenne) et le record. Tout le reste attend dans le volet, un clic plus loin.
 */
function Epreuve({ j, max }: { j: StatsJeuGlobal; max: number }) {
  const largeur = (ms: number) => `${Math.min(100, (ms / max) * 100)}%`;
  return (
    <li>
      <details>
        <summary>
          <span className="nom">
            <GameIcon id={j.id} size={20} /> {j.nom}
          </span>
          <span className="jauge" aria-hidden>
            {j.moyenneMs != null && <span className="com" style={{ width: largeur(j.moyenneMs) }} />}
            {j.moi.moyenneMs != null && <span className="moi" style={{ left: largeur(j.moi.moyenneMs) }} />}
          </span>
          <span className="moyenne">{j.moyenneMs != null ? formatDuree(j.moyenneMs) : '—'}</span>
          <span className="reussite">{pourcent(reussite(j))}</span>
        </summary>
        <dl className="stats-details">
          <Ligne nom={dit('Record', 'Record')}>
            {j.meilleur && `${formatDuree(j.meilleur.ms)} · ${j.meilleur.pseudo}`}
          </Ligne>
          <Ligne nom={dit('Meilleure moyenne', 'Best average')}>
            {j.specialiste && `${formatDuree(j.specialiste.ms)} · ${j.specialiste.pseudo}`}
          </Ligne>
          <Ligne nom={dit('Le plus lent', 'Slowest')}>{j.pire && `${formatDuree(j.pire.ms)} · ${j.pire.pseudo}`}</Ligne>
          <Ligne nom={dit('Votre moyenne', 'Your average')}>
            {j.moi.moyenneMs != null && <span className="moi">{formatDuree(j.moi.moyenneMs)}</span>}
          </Ligne>
          <Ligne nom={dit('Votre record', 'Your record')}>
            {j.moi.meilleurMs != null && <span className="moi">{formatDuree(j.moi.meilleurMs)}</span>}
          </Ligne>
          <Ligne nom={dit('Parties', 'Plays')}>
            {j.parties} · {j.reussies} {dit('réussies', 'passed')}
            {j.passees > 0 && <> · {j.passees} {dit('passées', 'skipped')}</>}
            {j.echouees > 0 && <> · {j.echouees} {dit('ratées', 'failed')}</>}
          </Ligne>
          <Ligne nom={dit('Bonus ou malus moyen', 'Average bonus or penalty')}>
            {j.ajustMoyenMs !== 0 && formatAdjust(j.ajustMoyenMs)}
          </Ligne>
        </dl>
      </details>
    </li>
  );
}

export default function Statistiques() {
  const pseudo = usePseudo();
  const [params, setParams] = useSearchParams();
  const onglet: Onglet = params.get('onglet') === 'defi' ? 'defi' : 'quotidien';
  const [tri, setTri] = useState<Tri>('temps');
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

  const maxMs = Math.max(1, ...s.jeux.flatMap((j) => [j.moyenneMs ?? 0, j.moi.moyenneMs ?? 0]));
  const jeuSuivi = s.jeux.find((j) => j.id === courbe);
  const points = jeuSuivi ? (s.serieParJeu[jeuSuivi.id] ?? []) : s.serieRuns;
  const semaines = points.length > JOURS_MAX;

  return (
    <div className="prose" style={{ maxWidth: 760 }}>
      <h1>{dit('Statistiques', 'Statistics')}</h1>
      {onglets}
      <p className="muted">
        {s.reel ? (
          <>
            {s.runs} runs · {s.joueurs} {dit('joueur', 'player')}{s.joueurs > 1 ? 's' : ''}
            {s.depuis && <> · {dit('depuis le ', 'since ')}{formatDateCourte(s.depuis)}</>}
          </>
        ) : (
          dit('Hors ligne : seulement vos runs, enregistrés dans ce navigateur.', 'Offline: only your runs, recorded in this browser.')
        )}
      </p>

      <div className="stats-grid essentiel">
        <Tuile
          label={dit('Temps habituel', 'Typical time')}
          valeur={formatRun(s.medianeRunMs)}
          sous={dit('un run sur deux fait mieux', 'one run in two is faster')}
        />
        {s.moiMoyenneRunMs != null ? (
          <Tuile
            label={dit('Votre moyenne', 'Your average')}
            valeur={<span className="moi">{formatRun(s.moiMoyenneRunMs)}</span>}
            sous={
              s.moiPercentileP != null &&
              dit(`plus rapide que ${s.moiPercentileP}\u00a0% des runs`, `faster than ${s.moiPercentileP}% of runs`)
            }
          />
        ) : (
          <Tuile
            label={dit('Épreuves réussies', 'Games passed')}
            valeur={pourcent(s.tauxReussiteP)}
            sous={dit(`sur ${s.epreuves} jouées`, `out of ${s.epreuves} played`)}
          />
        )}
        <Tuile label={dit('Meilleur run', 'Best run')} valeur={formatMs(s.meilleurRun!.ms)} sous={s.meilleurRun!.pseudo} />
        <Tuile
          label={dit('Sans-faute', 'Flawless')}
          valeur={
            <>
              {s.flawless} <SymEtincelle size={18} />
            </>
          }
          sous={dit(`${pourcent((s.flawless / s.runs) * 100)} des runs`, `${pourcent((s.flawless / s.runs) * 100)} of runs`)}
        />
      </div>

      <details className="stats-plus">
        <summary>{dit('Plus de chiffres', 'More numbers')}</summary>
        <dl className="stats-details">
          <Ligne nom={dit('Temps moyen', 'Average time')}>{formatRun(s.moyenneRunMs)}</Ligne>
          <Ligne nom={dit('Run le plus lent', 'Slowest run')}>
            {formatRun(s.pireRun!.ms)} · {s.pireRun!.pseudo}
          </Ligne>
          <Ligne nom={dit('Journée la plus rapide', 'Fastest day')}>
            {s.jourFacile && `${formatRun(s.jourFacile.ms)} · ${formatDateCourte(s.jourFacile.date)}`}
          </Ligne>
          <Ligne nom={dit('Journée la plus dure', 'Hardest day')}>
            {s.jourDur && `${formatRun(s.jourDur.ms)} · ${formatDateCourte(s.jourDur.date)}`}
          </Ligne>
          <Ligne nom={dit('Épreuves jouées', 'Games played')}>{s.epreuves}</Ligne>
          <Ligne nom={dit('Réussies, passées, ratées', 'Passed, skipped, failed')}>
            {pourcent(s.tauxReussiteP)} · {pourcent(s.tauxPasseP)} · {pourcent(s.tauxEchecP)}
          </Ligne>
          <Ligne nom={dit('Temps gagné en bonus', 'Time saved by bonuses')}>{formatBilan(s.bonusMs)}</Ligne>
          <Ligne nom={dit('Temps perdu en malus', 'Time lost to penalties')}>{formatBilan(s.malusMs)}</Ligne>
          <Ligne nom={dit('Temps de jeu cumulé', 'Total playing time')}>{formatHeures(s.tempsTotalMs)}</Ligne>
        </dl>
      </details>

      <h2>{dit('Par épreuve', 'By game')}</h2>
      <p className="muted">
        {dit('Cliquez sur une épreuve pour voir ses records.', 'Click a game to see its records.')}
      </p>
      <div className="tris">
        <span className="muted">{dit('Trier :', 'Sort:')}</span>
        {trieur('temps', dit('Plus rapides', 'Fastest'))}
        {trieur('reussite', dit('Plus ratées', 'Most failed'))}
        {trieur('nom', dit('Nom', 'Name'))}
      </div>
      {s.jeux.some((j) => j.moi.moyenneMs != null) && (
        <p className="jauge-legende">
          <span className="com" /> {dit('tous les joueurs', 'all players')}
          <span className="moi" /> {dit('vous', 'you')}
        </p>
      )}
      <div className="par-epreuve-tete" aria-hidden>
        <span className="moyenne">{dit('temps moyen', 'avg. time')}</span>
        <span className="reussite">{dit('réussite', 'passed')}</span>
      </div>
      <ul className="par-epreuve">
        {jeuxTries.map((j) => (
          <Epreuve key={j.id} j={j} max={maxMs} />
        ))}
      </ul>

      <h2>{dit("Combien de temps dure un run ?", 'How long does a run take?')}</h2>
      <CourbeDistribution
        tranches={s.distribution.tranches}
        courbe={s.distribution.courbe}
        pas={s.distribution.pas}
        debordement={s.distribution.debordement}
        borne={s.distribution.borne}
        medianeMs={s.medianeRunMs}
        moiMs={s.moiMoyenneRunMs}
      />

      <h2>{dit('Au fil du temps', 'Over time')}</h2>
      <div className="g-choix">
        <label htmlFor="courbe-jeu">{dit('Temps moyen :', 'Average time:')}</label>
        <select id="courbe-jeu" value={courbe} onChange={(e) => setCourbe(e.target.value)}>
          <option value="run">{dit('du run entier', 'whole run')}</option>
          {[...s.jeux]
            .sort((a, b) => a.nom.localeCompare(b.nom, LANGUE))
            .map((j) => (
              <option key={j.id} value={j.id}>
                {j.nom}
              </option>
            ))}
        </select>
      </div>
      {points.length === 0 ? (
        <p className="muted">{dit('Pas encore de temps enregistré sur cette épreuve.', 'No time recorded for this game yet.')}</p>
      ) : (
        <CourbeJours
          key={courbe}
          points={semaines ? parSemaine(points) : points}
          parSemaine={semaines}
          titre={jeuSuivi ? dit(`${jeuSuivi.nom}, temps moyen`, `${jeuSuivi.nom}, average time`) : dit('Temps de run moyen', 'Average run time')}
          sousTitre={
            semaines
              ? dit('Un point par semaine. Plus bas, plus rapide.', 'One point per week. Lower is faster.')
              : dit('Un point par jour. Plus bas, plus rapide.', 'One point per day. Lower is faster.')
          }
          pseudo={pseudo}
        />
      )}

      <p className="muted mt-6" style={{ fontSize: 'var(--text-sm)' }}>
        {dit('Seule la première tentative du jour compte. Voir aussi ', 'Only the first attempt of the day counts. See also ')}
        <Link to="/profil">{dit('votre profil', 'your profile')}</Link>{dit(' et ', ' and ')}
        <Link to="/classement">{dit('le classement', 'the leaderboard')}</Link>.
      </p>
    </div>
  );
}
