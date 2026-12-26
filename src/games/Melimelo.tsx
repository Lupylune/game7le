import { useEffect, useMemo, useRef, useState } from 'react';
import { pick, shuffle } from '../lib/rng';
import { mots } from '../lib/mots';
import { joueEpreuve } from '../lib/son';
import type { GameProps } from './types';
import { dit } from '../lib/langue';

const norm = (w: string) => w.split('').sort().join('');
const REVEAL_MS = 650; // durée d'affichage de chaque lettre

export default function Melimelo({ rng, difficile, langue = 'fr', onAdjust, onDone }: GameProps) {
  const { letters, solutions } = useMemo(() => {
    const { SOL6, DICO6, SOL8, DICO8 } = mots(langue, rng);
    // Défi difficile : mot de 8 lettres au lieu de 6
    const target = pick(rng, difficile ? SOL8 : SOL6);
    // toute anagramme du dictionnaire complet est acceptée
    const dico = difficile ? DICO8 : DICO6;
    const solutions = new Set(dico.filter((w) => norm(w) === norm(target)));
    return { letters: shuffle(rng, target.split('')), solutions };
  }, [rng, difficile, langue]);
  const L = letters.length;

  // Les lettres se révèlent une par une (comme l'original), puis tout se masque.
  // -2 = pas encore commencé, 0..5 = lettre en cours, -1 = séquence terminée
  const [revealIdx, setRevealIdx] = useState(-2);
  const [input, setInput] = useState('');
  const [message, setMessage] = useState('');
  const [errors, setErrors] = useState(0);
  const doneRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (revealIdx === -1) {
      inputRef.current?.focus();
      return;
    }
    const t = setTimeout(
      () => setRevealIdx((i) => (i === -2 ? 0 : i + 1 >= letters.length ? -1 : i + 1)),
      revealIdx === -2 ? 400 : REVEAL_MS,
    );
    return () => clearTimeout(t);
  }, [revealIdx, letters.length]);

  const sequenceActive = revealIdx !== -1;

  function submit() {
    if (doneRef.current || sequenceActive || input.length !== L) return;
    if (solutions.has(input)) {
      doneRef.current = true;
      setMessage(dit('Bien joué !', 'Well done!'));
      setTimeout(
        () =>
          onDone({
            adjustMs: -8000,
            // Pas le mot trouvé dans le détail : il est synchronisé et visible
            // par les autres joueurs en dépliant la run (spoiler du puzzle du jour).
            detail: `trouvé${errors ? ` (${errors} erreur${errors > 1 ? 's' : ''})` : ''}`,
            status: 'success',
          }),
        600,
      );
    } else {
      setErrors((e) => e + 1);
      onAdjust(10000, dit('Mauvaise réponse', 'Wrong answer'));
      setMessage(dit("Ce n'était pas ça… (+10 s)", 'Not quite… (+10 s)'));
      setInput('');
    }
  }

  useEffect(() => {
    if (revealIdx >= 0 && revealIdx < letters.length) joueEpreuve('melimelo', 'carte');
  }, [revealIdx, letters.length]);

  return (
    <div className="game-area">
      <div className="meli-reveal">
        {revealIdx >= 0 && (
          <>
            <span className="lettre" key={revealIdx}>
              {letters[revealIdx]}
            </span>
            <span className="compteur">
              {revealIdx + 1} / {letters.length}
            </span>
          </>
        )}
      </div>
      <input
        ref={inputRef}
        className="meli-input"
        value={input}
        maxLength={L}
        placeholder={sequenceActive ? dit('Mémorisez…', 'Memorize…') : '·'.repeat(L)}
        disabled={sequenceActive}
        autoCapitalize="characters"
        autoComplete="off"
        onChange={(e) => setInput(e.target.value.toUpperCase().replace(/[^A-Z]/g, ''))}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
      />
      {message && <p className="muted">{message}</p>}
      <div className="game-actions">
        <button
          className="btn btn-primary btn-sm"
          onClick={submit}
          disabled={sequenceActive || input.length !== L}
        >
          {dit('Valider', 'Submit')}
        </button>
        {!sequenceActive && (
          <button
            className="btn btn-sm"
            onClick={() => {
              if (doneRef.current) return;
              onAdjust(10000, dit('Lettres revues', 'Letters shown again'));
              setErrors((e) => e + 1);
              setRevealIdx(0);
            }}
          >
            {dit('Revoir les lettres (+10 s)', 'Show the letters again (+10 s)')}
          </button>
        )}
      </div>
    </div>
  );
}
