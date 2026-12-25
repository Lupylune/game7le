import { useCallback, useEffect, useLayoutEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { SymEtincelle } from '../components/GameIcon';
import Solutions from '../components/Solutions';
import SplitsRun from '../components/SplitsRun';
import { cleRun, illimiteEnCours, nouvelleGraine, retiens } from '../lib/illimite';
import { SANCTUAIRE } from '../lib/paysage';
import { clearEnCours, type GameLine } from '../lib/storage';
import { formatMs } from '../lib/time';
import { poseCadre } from '../lib/voyage';
import RunPage, { FLAWLESS_MS } from './RunPage';
import { dit } from '../lib/langue';

/** `/illimite` : sept épreuves au hasard, autant de runs qu'on veut, rien d'officiel. */
export default function Illimite() {
  const [graine, setGraine] = useState(() => illimiteEnCours() ?? nouvelleGraine());
  const [fini, setFini] = useState<{ lines: GameLine[]; total: number } | null>(null);
  useEffect(() => retiens(graine), [graine]);
  const onFin = useCallback((lines: GameLine[], total: number) => {
    setFini({ lines, total });
    window.scrollTo(0, 0);
  }, []);
  const course = useMemo(() => ({ graine, onFin, seul: true }), [graine, onFin]);
  const relance = () => {
    setFini(null);
    setGraine(nouvelleGraine());
    window.scrollTo(0, 0);
  };

  if (fini) return <Arrivee {...fini} graine={graine} onRelance={relance} />;
  return (
    <>
      <RunPage key={graine} course={course} />
      <Change
        key={`change-${graine}`}
        onChange={() => {
          relance();
          // après le démontage du run, qui se sauvegarde en partant
          setTimeout(() => clearEnCours(cleRun(graine), false));
        }}
      />
    </>
  );
}

/** Deux clics : on ne jette pas un run d'un doigt qui glisse. */
function Change({ onChange }: { onChange: () => void }) {
  const [sur, setSur] = useState(false);
  useEffect(() => {
    if (!sur) return;
    const t = setTimeout(() => setSur(false), 3000);
    return () => clearTimeout(t);
  }, [sur]);
  return (
    <div className="illimite-pied">
      <button
        type="button"
        className="btn btn-sm"
        onClick={(e) => {
          // rendre le clavier à l'épreuve
          e.currentTarget.blur();
          if (sur) onChange();
          else setSur(true);
        }}
      >
        {sur ? dit('Abandonner ce run ?', 'Give up this run?') : dit('Changer de tirage', 'New draw')}
      </button>
    </div>
  );
}

function Arrivee({
  lines,
  total,
  graine,
  onRelance,
}: {
  lines: GameLine[];
  total: number;
  graine: string;
  onRelance: () => void;
}) {
  const [solutions, setSolutions] = useState(false);
  useLayoutEffect(() => {
    poseCadre({ lieu: SANCTUAIRE, renard: 'la', voile: 0.25, humeur: 'success' });
    return () => poseCadre(null);
  }, []);
  const flawless = total < FLAWLESS_MS && lines.every((l) => l.status === 'success' && l.adjustMs <= 0);
  return (
    <div className="results">
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-h2)' }}>{dit('Terminé !', 'Finished!')}</h1>
      <div className="total">{formatMs(total)}</div>
      {flawless && (
        <p className="flawless">
          <SymEtincelle size={20} />
          <span className="texte">{dit('SANS-FAUTE', 'FLAWLESS')}</span>
          <SymEtincelle size={20} />
        </p>
      )}
      <p className="muted">{dit('Mode illimité : ce temps ne compte pas au classement.', 'Unlimited mode: this time does not count for the leaderboard.')}</p>
      <SplitsRun lines={lines} />
      <div className="game-actions">
        <button type="button" className="btn btn-primary" onClick={onRelance}>
          {dit('Nouveau run', 'New run')}
        </button>
        <button type="button" className="btn" aria-expanded={solutions} onClick={() => setSolutions((v) => !v)}>
          {solutions ? dit('Masquer les solutions', 'Hide the solutions') : dit('Voir les solutions', 'See the solutions')}
        </button>
        <Link className="btn" to="/">
          {dit('Accueil', 'Home')}
        </Link>
      </div>
      {solutions && <Solutions date={cleRun(graine)} ids={lines.map((l) => l.id)} />}
    </div>
  );
}
