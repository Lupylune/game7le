import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import type { GameDef } from '../games/types';
import GameIcon from './GameIcon';
import { dit } from '../lib/langue';

/** Espace insécable devant la ponctuation double : elle ne passe pas seule à la ligne. */
const insecable = (s: string) => s.replace(/ (?=[:;!?»])/g, '\u00a0');

/**
 * Le bouton « ? » de l'en-tête d'une épreuve et son popup : la règle du jeu et
 * comment on y joue. Le chrono ne s'arrête pas pendant la lecture, sans quoi
 * ouvrir l'aide serait un moyen de réfléchir gratuitement.
 *
 * Plusieurs épreuves écoutent le clavier sur `window` : rien de ce qui se tape
 * ici ne doit leur parvenir. `data-hors-jeu` dit la même chose à
 * l'enregistreur du run et aux bruitages, qui écoutent en capture.
 */
export default function AideJeu({
  jeu,
  difficile = false,
  chrono = false,
}: {
  jeu: GameDef;
  difficile?: boolean;
  /** Prévient que le temps court toujours. */
  chrono?: boolean;
}) {
  const [ouvert, setOuvert] = useState(false);
  const fermeRef = useRef<HTMLButtonElement>(null);
  // Champ de saisie de l'épreuve (parfois invisible) : on lui rend le foyer
  const avantRef = useRef<HTMLElement | null>(null);

  // Avant l'affichage, et non après : la première frappe qui suit la fermeture
  // doit déjà arriver dans le champ.
  useLayoutEffect(() => {
    if (!ouvert) return;
    fermeRef.current?.focus({ preventScroll: true });
    return () => {
      const avant = avantRef.current;
      if (avant?.isConnected && avant !== document.body) avant.focus({ preventScroll: true });
    };
  }, [ouvert]);

  const ouvre = () => {
    avantRef.current = document.activeElement as HTMLElement | null;
    setOuvert(true);
  };
  const ferme = () => setOuvert(false);
  const clavier = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (!ouvert) return;
    if (e.key === 'Escape') ferme();
    // un seul bouton dans le popup : la tabulation y reste
    if (e.key === 'Tab') {
      e.preventDefault();
      fermeRef.current?.focus();
    }
  };

  const regle = (difficile && jeu.reglesDifficile) || jeu.regles;
  const aide = (difficile && jeu.aideDifficile) || jeu.aide || [];

  return (
    <>
      <button
        type="button"
        className="aide-bouton"
        data-hors-jeu
        aria-label={dit(`Règles : ${jeu.nom}`, `Rules: ${jeu.nom}`)}
        aria-haspopup="dialog"
        title={dit('Règles du jeu', 'How to play')}
        // la souris ne prend pas le foyer au champ de l'épreuve
        onMouseDown={(e) => e.preventDefault()}
        onKeyDown={clavier}
        onKeyUp={(e) => e.stopPropagation()}
        onClick={ouvre}
      >
        ?
      </button>
      {ouvert &&
        createPortal(
          <div
            className="modal-overlay"
            data-hors-jeu
            onClick={ferme}
            onKeyDown={clavier}
            onKeyUp={(e) => e.stopPropagation()}
            onMouseDown={(e) => e.preventDefault()}
          >
            <div
              className="aide-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="aide-titre"
              onClick={(e) => e.stopPropagation()}
            >
              <h2 id="aide-titre">
                <GameIcon id={jeu.id} size={24} /> {jeu.nom}
              </h2>
              <p>{insecable(regle)}</p>
              {aide.length > 0 && (
                <ul>
                  {aide.map((l) => (
                    <li key={l}>{insecable(l)}</li>
                  ))}
                </ul>
              )}
              {chrono && <p className="muted aide-chrono">{dit('Le chrono continue de tourner.', 'The clock is still running.')}</p>}
              <button type="button" className="btn btn-primary" ref={fermeRef} onClick={ferme}>
                {dit('Compris', 'Got it')}
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
