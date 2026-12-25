import { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { nomDetail } from '../lib/noms';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { JEUX, JEU_PAR_ID } from '../games';
import { todayStr } from '../lib/rng';
import type { GameDef, GameResult } from '../games/types';
import { seededRng } from '../lib/rng';
import { formatAdjust, formatMs } from '../lib/time';
import { VERDICTS } from '../lib/verdicts';
import { SANCTUAIRE } from '../lib/paysage';
import { ambianceLieu, joue } from '../lib/son';
import { poseCadre } from '../lib/voyage';
import AideJeu from '../components/AideJeu';
import GameIcon from '../components/GameIcon';
import { dit, LANGUE } from '../lib/langue';

/**
 * Un jeu a une variante corsée dès qu'il en décrit les règles — c'est le seul
 * marqueur fiable : `defi` ne dit que sa présence au tirage hebdomadaire, or
 * Chromal a une variante sans y être, et Tempo en garde une après en être
 * sorti. À l'entraînement, on veut pouvoir jouer toutes celles qui existent.
 */
const aVarianteDifficile = (j: GameDef) => !!j.reglesDifficile;

/**
 * Choix de la difficulté, partagé par la liste et la page d'un jeu : même objet
 * des deux côtés, et `?mode=difficile` dans l'URL pour qu'un mode se partage et
 * se garde en naviguant de la liste au jeu.
 */
function SelecteurMode({
  difficile,
  onChange,
}: {
  difficile: boolean;
  onChange: (difficile: boolean) => void;
}) {
  return (
    <div className="entr-modes" role="tablist" aria-label={dit('Difficulté', 'Difficulty')}>
      {[
        { dur: false, label: dit('Normal', 'Normal') },
        { dur: true, label: dit('Difficile', 'Hard') },
      ].map((m) => (
        <button
          key={m.label}
          role="tab"
          aria-selected={difficile === m.dur}
          className={`entr-mode${difficile === m.dur ? ' actif' : ''}`}
          onClick={() => onChange(m.dur)}
        >
          {m.label}
        </button>
      ))}
    </div>
  );
}

export function EntrainementListe() {
  const [params, setParams] = useSearchParams();
  const difficile = params.get('mode') === 'difficile';
  // Tout le catalogue encore en service, y compris un jeu qui n'entre dans le
  // tirage que dans quelques jours : on peut s'y entraîner dès son arrivée. Un
  // jeu retiré reste jouable par son URL (archives). En mode difficile, seuls
  // restent les jeux qui ont une variante — les autres n'auraient rien de plus
  // dur à proposer.
  const jeux = JEUX.filter(
    (j) =>
      (!j.tirage.retire || todayStr() < j.tirage.retire) && (!difficile || aVarianteDifficile(j)),
  );

  return (
    <div className="prose" style={{ maxWidth: 720 }}>
      <h1>{dit('Entraînement', 'Practice')}</h1>
      <div className="entr-entete">
        <p className="muted">
          {dit("Jouez chaque épreuve à volonté, hors chrono officiel. Les grilles changent à chaque essai — rien n'est enregistré.", 'Play each game as much as you like, off the official clock. The puzzles change every time — nothing is recorded.')}{' '}
          {difficile
            ? dit(`Voici les ${jeux.length} épreuves qui ont une variante corsée, celle du défi hebdomadaire : les ouvrir depuis ici les lance dans cette variante.`, `Here are the ${jeux.length} games that have a harder version, the one from the weekly challenge: opening them from here starts that version.`)
            : dit('Les jeux marqués « difficile » ont une variante corsée, celle du défi hebdomadaire.', 'Games marked “hard” have a harder version, the one from the weekly challenge.')}
        </p>
        <SelecteurMode
          difficile={difficile}
          onChange={(dur) => setParams(dur ? { mode: 'difficile' } : {}, { replace: true })}
        />
      </div>
      <div className="card-grid">
        {jeux.map((j) => (
          <Link
            className="game-card"
            to={`/entrainement/${j.id}${difficile ? '?mode=difficile' : ''}`}
            key={j.id}
          >
            <strong>
              <GameIcon id={j.id} /> {j.nom}
              {/* Inutile de marquer les cartes quand elles le sont toutes. */}
              {!difficile && aVarianteDifficile(j) && <span className="entr-badge">{dit('difficile', 'hard')}</span>}
            </strong>
            <span className="desc">{difficile ? (j.reglesDifficile ?? j.regles) : j.regles}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function EntrainementJeu() {
  const { id } = useParams();
  const jeu = JEU_PAR_ID.get(id ?? '');
  const [params, setParams] = useSearchParams();
  const [nonce, setNonce] = useState(() => Math.floor(Math.random() * 1e9));
  const [count, setCount] = useState(3);
  const [startAt, setStartAt] = useState(0);
  const [result, setResult] = useState<(GameResult & { ms: number }) | null>(null);
  // `?mode=difficile` : partageable, et ignoré pour un jeu qui n'a pas de
  // variante — sinon l'URL ferait passer un `difficile` que le jeu ne gère pas.
  const difficile = !!jeu && aVarianteDifficile(jeu) && params.get('mode') === 'difficile';
  // Le mode entre dans la graine : les deux variantes d'un même jeu ne tirent
  // pas la même chose à nonce égal.
  const rng = useMemo(
    () => seededRng(`entrainement:${id}:${difficile ? 'difficile:' : ''}${nonce}`),
    [id, difficile, nonce],
  );

  // Compte à rebours de 3 s avant le début, comme dans le run
  useEffect(() => {
    if (count <= 0) return;
    joue('decompte');
    const t = setTimeout(() => {
      if (count === 1) {
        setStartAt(performance.now());
        joue('depart');
      }
      setCount((c) => c - 1);
    }, 1000);
    return () => clearTimeout(t);
  }, [count]);

  // Chaque jeu s'entraîne dans son propre lieu, avec le renard et l'air du coin
  const decor = jeu ? 1 + (JEUX.indexOf(jeu) % (SANCTUAIRE - 1)) : 0;
  const enPause = count > 0 || !!result;
  const humeur = result?.status ?? null;
  useLayoutEffect(() => {
    if (decor) poseCadre({ lieu: decor, renard: 'la', voile: enPause ? 0.1 : 0.62, humeur });
  }, [decor, enPause, humeur]);
  useEffect(() => () => poseCadre(null), []);
  const jeuEnCours = result ? null : (jeu?.id ?? null);
  useEffect(() => ambianceLieu(decor, jeuEnCours), [decor, jeuEnCours]);
  useEffect(() => () => ambianceLieu(0, null), []);

  if (!jeu)
    return (
      <p>
        {dit('Jeu introuvable. ', 'Game not found. ')}<Link to="/entrainement">{dit('Retour', 'Back')}</Link>
      </p>
    );

  const relance = () => {
    setResult(null);
    setCount(3);
    setNonce(Math.floor(Math.random() * 1e9));
  };

  const changeMode = (dur: boolean) => {
    if (dur === difficile) return;
    setParams(dur ? { mode: 'difficile' } : {}, { replace: true });
    relance();
  };

  return (
    <div>
      <div className="run-header">
        <div className="run-titre">
          <div>
            <div className="game-name">
              <GameIcon id={jeu.id} /> {jeu.nom}
            </div>
            <div className="step">{dit('Entraînement libre', 'Free practice')}{difficile && dit(' · difficile', ' · hard')}</div>
          </div>
          <AideJeu key={jeu.id} jeu={jeu} difficile={difficile} />
        </div>
        {/* Même calage que dans le run : l'entête est une grille de trois
            colonnes (titre / chrono / contrôle). La colonne du milieu porte le
            choix de difficulté quand le jeu en a un, et reste vide sinon —
            sans elle le lien se logeait au centre au lieu d'être à droite. */}
        <div>
          {aVarianteDifficile(jeu) && (
            <SelecteurMode difficile={difficile} onChange={changeMode} />
          )}
        </div>
        {/* Le retour garde le mode : on revient à la liste telle qu'on l'a quittée. */}
        <Link className="btn btn-sm" to={`/entrainement${difficile ? '?mode=difficile' : ''}`}>
          {dit('← Tous les jeux', '← All games')}
        </Link>
      </div>
      {result ? (
        <div className="results">
          <p className="verdict" style={{ color: VERDICTS[result.status].color, fontFamily: 'var(--font-display)', fontSize: 'var(--text-h2)' }}>
            {VERDICTS[result.status].label}
          </p>
          <div className="total">{formatMs(result.ms)}</div>
          <p>
            {nomDetail(result.detail)} ·{' '}
            <span className={result.adjustMs < 0 ? 'bonus' : result.adjustMs > 0 ? 'malus' : ''}>
              {result.adjustMs === 0 ? dit('sans ajustement', 'no adjustment') : formatAdjust(result.adjustMs)}
            </span>
          </p>
          <div className="game-actions">
            <button className="btn btn-primary" onClick={relance}>
              {dit('Rejouer', 'Play again')}
            </button>
          </div>
        </div>
      ) : count > 0 ? (
        <div className="transition">
          <p className="verdict">{dit('Prêt·e ?', 'Ready?')}</p>
          <p className="next-up">
            <GameIcon id={jeu.id} /> <strong>{jeu.nom}</strong>
            {difficile && <span className="entr-badge">{dit('difficile', 'hard')}</span>}
          </p>
          <div className="countdown" key={count}>
            {count}
          </div>
        </div>
      ) : (
        <>
          <jeu.Component
            langue={LANGUE}
            key={`${nonce}-${difficile}`}
            rng={rng}
            difficile={difficile}
            onAdjust={(ms) => ms !== 0 && joue(ms < 0 ? 'bonus' : 'malus')}
            onDone={(r) => {
              joue(r.status === 'success' ? 'victoire' : r.status === 'fail' ? 'defaite' : 'passe');
              setResult({ ...r, ms: performance.now() - startAt });
            }}
          />
        </>
      )}
    </div>
  );
}
