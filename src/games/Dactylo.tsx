import { useEffect, useMemo, useRef, useState } from 'react';
import { pick } from '../lib/rng';
import { ATTRS_SAISIE, EST_TACTILE, useSaisieTexte } from '../lib/saisie';
import { mots } from '../lib/mots';
import type { GameProps } from './types';
import { dit } from '../lib/langue';

const N_MOTS = 12;
/** Une espace, là où elle compte, doit se voir */
const visible = (c: string) => (c === ' ' ? '␣' : c);

/**
 * Une mauvaise lettre s'inscrit à sa place, en rouge, et la frappe continue : il
 * faudra revenir l'effacer, car la phrase ne se termine que sans faute. Règles 1
 * (runs d'avant, en relecture) : elle était refusée, sans rien à effacer.
 */
export default function Dactylo({ rng, difficile, langue = 'fr', regles = 2, onDone }: GameProps) {
  const refuse = regles < 2;
  const phrase = useMemo(() => {
    // Défi difficile : deux fois plus de mots à recopier
    const n = difficile ? N_MOTS * 2 : N_MOTS;
    const { SOL5, SOL6 } = mots(langue);
    const suite: string[] = [];
    for (let i = 0; i < n; i++) suite.push(pick(rng, i % 2 ? SOL6 : SOL5).toLowerCase());
    return suite.join(' ');
  }, [rng, difficile, langue]);

  const [tape, setTape] = useState('');
  const [typos, setTypos] = useState(0);
  const [flash, setFlash] = useState(false);
  // Le champ de frappe a-t-il le foyer ? sur mobile, tant qu'il ne l'a pas le
  // clavier virtuel reste fermé et le joueur perd du temps sans comprendre.
  const [foyer, setFoyer] = useState(false);
  const doneRef = useRef(false);
  const inputRef = useRef<HTMLInputElement>(null);
  // Texte tapé et fautes suivis aussi en ref : un clavier virtuel peut livrer
  // plusieurs caractères dans la même passe, chacun devant voir l'avancement
  // du précédent (l'état React n'est à jour qu'au rendu suivant).
  const tapeRef = useRef('');
  const typosRef = useRef(0);
  const saisie = useSaisieTexte((ch) => onChar(ch.toLowerCase()), refuse ? undefined : efface, !refuse);

  // Ouverture du clavier dès le début de l'épreuve : le foyer seul ne suffit pas
  // sur mobile (les navigateurs n'ouvrent le clavier virtuel que sur un geste),
  // d'où l'appel à l'API VirtualKeyboard — disponible sur Chrome Android, elle
  // accepte l'ouverture sur la seule interaction déjà eue avec la page. Ailleurs
  // le bouton « Ouvrir le clavier » sert de repli.
  useEffect(() => {
    ouvrirClavier();
  }, []);

  function ouvrirClavier() {
    inputRef.current?.focus();
    navigator.virtualKeyboard?.show();
  }

  function pose(texte: string) {
    tapeRef.current = texte;
    setTape(texte);
  }

  function efface() {
    if (!doneRef.current) pose(tapeRef.current.slice(0, -1));
  }

  function onChar(ch: string) {
    const deja = tapeRef.current;
    if (doneRef.current || deja.length >= phrase.length) return;
    const juste = ch === phrase[deja.length];
    if (juste || !refuse) pose(deja + ch);
    if (juste) {
      if (tapeRef.current === phrase) {
        doneRef.current = true;
        const fautes = typosRef.current;
        const adjustMs = fautes === 0 ? -15000 : fautes <= 5 ? -10000 : -5000;
        setTimeout(
          () =>
            onDone({
              adjustMs,
              detail:
                fautes === 0 ? 'recopié sans faute' : `recopié (${fautes} faute${fautes > 1 ? 's' : ''})`,
              status: 'success',
            }),
          500,
        );
      }
    } else {
      typosRef.current++;
      setTypos(typosRef.current);
      if (!refuse) return;
      setFlash(true);
      setTimeout(() => setFlash(false), 180);
    }
  }

  return (
    <div className="game-area">
      <p className={`dactylo-phrase${flash ? ' err' : ''}`} onClick={ouvrirClavier}>
        {phrase.split('').map((c, i) => {
          const t = tape[i];
          const faux = t != null && t !== c;
          return (
            <span
              key={i}
              className={faux ? 'faux' : t != null ? 'ok' : i === tape.length ? 'cur' : ''}
              data-attendu={faux ? visible(c) : undefined}
            >
              {faux ? visible(t) : i === tape.length ? visible(c) : c}
            </span>
          );
        })}
      </p>
      {/* Un foyer obtenu par programme ne garantit pas que le clavier virtuel
          soit ouvert : on garde le bouton jusqu'à la première lettre frappée,
          et on le remet si le champ perd le foyer en cours d'épreuve. */}
      {EST_TACTILE && (tape.length + typos === 0 || !foyer) && (
        <button className="btn btn-primary dactylo-clavier" onClick={ouvrirClavier}>
          {dit('Ouvrir le clavier', 'Open the keyboard')}
        </button>
      )}
      <input
        ref={inputRef}
        {...ATTRS_SAISIE}
        autoCapitalize="none"
        aria-label={dit('Zone de frappe', 'Typing area')}
        placeholder={dit('Tapez ici…', 'Type here…')}
        onFocus={() => setFoyer(true)}
        onBlur={() => setFoyer(false)}
        onInput={saisie}
        maxLength={phrase.length}
        onKeyDown={(e) => {
          // Lettres et effacement passent par onInput ; le curseur, lui, reste au bout
          if (/^(Arrow|Home|End|Page)/.test(e.key) || (refuse && e.key === 'Backspace')) e.preventDefault();
        }}
      />
      <p className="muted" style={{ fontSize: 'var(--text-sm)' }}>
        {typos > 0 && dit(`Fautes : ${typos}`, `Typos: ${typos}`)}
        {!phrase.startsWith(tape) && dit(' — effacez pour corriger', ' — erase to fix')}
      </p>
    </div>
  );
}
