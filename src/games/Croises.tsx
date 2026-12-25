import { useEffect, useMemo, useRef, useState } from 'react';
import { CROISES } from '../data/croises';
import { genCroise } from '../lib/croisesgen';
import { ATTRS_SAISIE, useSaisieTexte } from '../lib/saisie';
import type { GameProps } from './types';
import { dit } from '../lib/langue';

const N = 5;

export default function Croises({ rng, difficile, langue = 'fr', onAdjust, onDone }: GameProps) {
  // Grille dynamique (Lexique + Wiktionnaire) ; repli sur les grilles artisanales
  const puzzle = useMemo(
    () => genCroise(rng, difficile, langue) ?? CROISES[Math.floor(rng() * CROISES.length)],
    [rng, difficile, langue],
  );
  const solution = puzzle.grille;
  // Première lettre de chaque mot, horizontal comme vertical : posée d'office
  // et verrouillée. Calculée sur la grille seule, sans tirage supplémentaire —
  // la séquence du `rng`, donc la grille du jour, ne change pas.
  const donnees = useMemo(() => {
    const set = new Set<string>();
    for (const m of puzzle.horizontaux) {
      const c = solution[m.ligne].split('').findIndex((x) => x !== '#');
      if (c >= 0) set.add(`${m.ligne},${c}`);
    }
    for (const m of puzzle.verticaux) {
      const r = solution.findIndex((row) => row[m.col] !== '#');
      if (r >= 0) set.add(`${r},${m.col}`);
    }
    return set;
  }, [puzzle, solution]);
  const [cells, setCells] = useState<string[][]>(() =>
    solution.map((row, r) =>
      row.split('').map((ch, c) => (ch === '#' ? '#' : donnees.has(`${r},${c}`) ? ch : '')),
    ),
  );
  const [sel, setSel] = useState<{ r: number; c: number; dir: 'h' | 'v' }>(() => firstWhite());
  const [revealed, setRevealed] = useState(false);
  const [wrong, setWrong] = useState<Set<string>>(() => new Set());
  // Mots entièrement justes : `solus` teinte durablement les cases et l'indice,
  // `flash` déclenche la vague de validation (retirée à la fin de l'animation).
  const [solus, setSolus] = useState<Set<string>>(() => new Set());
  const [flash, setFlash] = useState<Set<string>>(() => new Set());
  const solusRef = useRef<Set<string>>(new Set());
  const minuteries = useRef<number[]>([]);
  const doneRef = useRef(false);
  // Le joueur s'est-il servi de « Vérifier » ? signalé dans le verdict final
  const verifieRef = useRef(false);
  // Champ caché : donne un foyer de saisie pour que le clavier virtuel
  // s'ouvre au toucher d'une case (aucun clavier physique sur mobile).
  const inputRef = useRef<HTMLInputElement>(null);
  const saisie = useSaisieTexte(
    (ch) => {
      if (/[a-zA-Z]/.test(ch)) setLetter(ch.toUpperCase());
    },
    () => effacer(),
  );
  // Case courante et grille suivies aussi en ref : un clavier virtuel peut
  // livrer plusieurs caractères dans la même passe, chacun devant voir le
  // déplacement du précédent (l'état React n'est à jour qu'au rendu suivant).
  const selRef = useRef(sel);
  const cellsRef = useRef(cells);
  useEffect(() => {
    selRef.current = sel;
  }, [sel]);
  useEffect(() => {
    cellsRef.current = cells;
  }, [cells]);

  function focusSaisie() {
    inputRef.current?.focus({ preventScroll: true });
  }

  function firstWhite() {
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) if (solution[r][c] !== '#') return { r, c, dir: 'h' as const };
    return { r: 0, c: 0, dir: 'h' as const };
  }

  const isWhite = (r: number, c: number) =>
    r >= 0 && r < N && c >= 0 && c < N && solution[r][c] !== '#';
  const estDonnee = (r: number, c: number) => donnees.has(`${r},${c}`);

  // Cases du mot couramment sélectionné (pour le surlignage)
  const wordCells = useMemo(() => {
    const set = new Set<string>();
    const { r, c, dir } = sel;
    if (!isWhite(r, c)) return set;
    const dr = dir === 'v' ? 1 : 0;
    const dc = dir === 'h' ? 1 : 0;
    let sr = r;
    let sc = c;
    while (isWhite(sr - dr, sc - dc)) {
      sr -= dr;
      sc -= dc;
    }
    while (isWhite(sr, sc)) {
      set.add(`${sr},${sc}`);
      sr += dr;
      sc += dc;
    }
    return set;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel, solution]);

  // Cases de chaque mot indicé, clés `h<ligne>` / `v<colonne>`
  const mots = useMemo(() => {
    const ligne = (dir: 'h' | 'v', i: number) => {
      const cs: [number, number][] = [];
      for (let k = 0; k < N; k++) {
        const [r, c] = dir === 'h' ? [i, k] : [k, i];
        if (isWhite(r, c)) cs.push([r, c]);
      }
      return { cle: `${dir}${i}`, cells: cs };
    };
    return [
      ...puzzle.horizontaux.map((m) => ligne('h', m.ligne)),
      ...puzzle.verticaux.map((m) => ligne('v', m.col)),
    ];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [puzzle, solution]);

  // Un mot devient juste → vague de validation sur ses cases
  useEffect(() => {
    const justes = new Set(
      mots
        .filter((m) => m.cells.every(([r, c]) => cells[r][c] === solution[r][c]))
        .map((m) => m.cle),
    );
    const nouveaux = [...justes].filter((k) => !solusRef.current.has(k));
    const perdus = [...solusRef.current].filter((k) => !justes.has(k));
    if (!nouveaux.length && !perdus.length) return;
    solusRef.current = justes;
    setSolus(justes);
    if (!nouveaux.length) return;
    setFlash((f) => new Set([...f, ...nouveaux]));
    minuteries.current.push(
      window.setTimeout(() => {
        setFlash((f) => {
          const n = new Set(f);
          nouveaux.forEach((k) => n.delete(k));
          return n;
        });
      }, 900),
    );
  }, [cells, mots, solution]);

  useEffect(() => () => minuteries.current.forEach(clearTimeout), []);

  // Cases teintées (mot juste) et cases en cours d'animation (→ décalage en vague)
  const cellsSolues = useMemo(() => {
    const s = new Set<string>();
    for (const m of mots) if (solus.has(m.cle)) m.cells.forEach(([r, c]) => s.add(`${r},${c}`));
    return s;
  }, [mots, solus]);
  const cellsFlash = useMemo(() => {
    const m2 = new Map<string, number>();
    for (const m of mots)
      if (flash.has(m.cle))
        m.cells.forEach(([r, c], i) => {
          const k = `${r},${c}`;
          m2.set(k, Math.min(m2.get(k) ?? i, i));
        });
    return m2;
  }, [mots, flash]);

  function moveNext(r: number, c: number, dir: 'h' | 'v', delta: 1 | -1) {
    const nr = r + (dir === 'v' ? delta : 0);
    const nc = c + (dir === 'h' ? delta : 0);
    if (!isWhite(nr, nc)) return;
    const s = { r: nr, c: nc, dir };
    selRef.current = s;
    setSel(s);
  }

  function ecrire(r: number, c: number, ch: string) {
    const next = cellsRef.current.map((row) => row.slice());
    next[r][c] = ch;
    cellsRef.current = next;
    setCells(next);
  }

  function setLetter(ch: string) {
    let { r, c } = selRef.current;
    const { dir } = selRef.current;
    if (!isWhite(r, c)) return;
    // Sur une lettre donnée : taper cette même lettre la « valide » et avance
    // (on peut recopier le mot entier sans y penser) ; toute autre lettre va
    // dans la première case libre qui suit.
    if (estDonnee(r, c) && solution[r][c] === ch) {
      moveNext(r, c, dir, 1);
      return;
    }
    while (estDonnee(r, c)) {
      r += dir === 'v' ? 1 : 0;
      c += dir === 'h' ? 1 : 0;
      if (!isWhite(r, c)) return;
    }
    ecrire(r, c, ch);
    moveNext(r, c, dir, 1);
  }

  // Retour arrière : la lettre de la case courante s'efface sur place ; si la
  // case est déjà vide, on recule et on efface la lettre précédente. Une
  // lettre donnée ne s'efface jamais : on la franchit seulement.
  function effacer() {
    const { r, c, dir } = selRef.current;
    if (!isWhite(r, c)) return;
    if (cellsRef.current[r][c] && !estDonnee(r, c)) {
      ecrire(r, c, '');
      return;
    }
    const pr = r - (dir === 'v' ? 1 : 0);
    const pc = c - (dir === 'h' ? 1 : 0);
    if (!isWhite(pr, pc)) return;
    moveNext(r, c, dir, -1);
    if (!estDonnee(pr, pc)) ecrire(pr, pc, '');
  }

  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey) return;
      // le champ caché a le foyer : lettres et effacement passent par lui
      const surSaisie = e.target === inputRef.current;
      if (!surSaisie && /^[a-zA-Z]$/.test(e.key)) setLetter(e.key.toUpperCase());
      else if (!surSaisie && e.key === 'Backspace') {
        e.preventDefault();
        effacer();
      } else if (e.key === 'ArrowRight') setSel((s) => (isWhite(s.r, s.c + 1) ? { ...s, c: s.c + 1, dir: 'h' } : s));
      else if (e.key === 'ArrowLeft') setSel((s) => (isWhite(s.r, s.c - 1) ? { ...s, c: s.c - 1, dir: 'h' } : s));
      else if (e.key === 'ArrowDown') setSel((s) => (isWhite(s.r + 1, s.c) ? { ...s, r: s.r + 1, dir: 'v' } : s));
      else if (e.key === 'ArrowUp') setSel((s) => (isWhite(s.r - 1, s.c) ? { ...s, r: s.r - 1, dir: 'v' } : s));
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sel]);

  // Victoire automatique quand la grille est correcte et complète
  useEffect(() => {
    if (doneRef.current) return;
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        if (solution[r][c] === '#') continue;
        if (cells[r][c] !== solution[r][c]) return;
      }
    doneRef.current = true;
    const aides = [revealed && 'révélation', verifieRef.current && 'vérification'].filter(Boolean);
    setTimeout(
      () =>
        onDone({
          adjustMs: revealed ? 0 : -10000,
          detail: aides.length ? `résolu (avec ${aides.join(' et ')})` : 'résolu',
          status: 'success',
        }),
      400,
    );
  }, [cells, solution, revealed, onDone]);

  function revealLetter() {
    const { r, c } = sel;
    if (doneRef.current || !isWhite(r, c) || cells[r][c] === solution[r][c]) return;
    onAdjust(8000, dit('Lettre révélée', 'Letter revealed'));
    setRevealed(true);
    ecrire(r, c, solution[r][c]);
  }

  function verifier() {
    if (doneRef.current) return;
    onAdjust(20000, dit('Vérification', 'Check'));
    verifieRef.current = true;
    const w = new Set<string>();
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        if (solution[r][c] === '#') continue;
        if (cells[r][c] && cells[r][c] !== solution[r][c]) w.add(`${r},${c}`);
      }
    setWrong(w);
    setTimeout(() => setWrong(new Set()), 2000);
  }

  // Définition en cours, répétée juste sous la grille sur petit écran : dès que
  // le clavier virtuel s'ouvre il recouvre la liste complète, placée dessous.
  // On garde donc au contact de la grille l'indice qu'on est en train de
  // résoudre. Sur grand écran la colonne de droite est visible en permanence,
  // ce rappel y est masqué.
  const iH = puzzle.horizontaux.findIndex((m) => m.ligne === sel.r);
  const iV = puzzle.verticaux.findIndex((m) => m.col === sel.c);
  // La case courante n'appartient pas forcément à un mot dans la direction en
  // cours (une grille peut n'avoir aucune entrée horizontale sur cette ligne) :
  // on se rabat sur la perpendiculaire plutôt que de n'afficher aucun indice —
  // sur petit écran c'est le seul rappel visible sans faire défiler la page.
  const dirActive: 'h' | 'v' = sel.dir === 'h' ? (iH >= 0 ? 'h' : 'v') : iV >= 0 ? 'v' : 'h';
  const iActif = dirActive === 'h' ? iH : iV;
  const indiceActif =
    iActif < 0 ? null : (dirActive === 'h' ? puzzle.horizontaux : puzzle.verticaux)[iActif].indice;

  return (
    <div className="game-area">
      <div className="cw-wrap">
        <input
          ref={inputRef}
          {...ATTRS_SAISIE}
          autoCapitalize="characters"
          aria-label={dit('Saisie de lettres', 'Letter input')}
          onInput={saisie}
          onKeyDown={(e) => {
            // champ vide : l'effacement n'émet pas d'événement input
            if (e.key === 'Backspace' && e.currentTarget.value === '') {
              e.preventDefault();
              effacer();
            }
          }}
        />
        <div
          className="cellgrid cw-grid"
          style={{ gridTemplateColumns: `repeat(${N}, 1fr)` }}
        >
          {solution.flatMap((row, r) =>
            row.split('').map((ch, c) => {
              if (ch === '#') return <div className="cell black" key={`${r}${c}`} />;
              const isSel = sel.r === r && sel.c === c;
              const inWord = wordCells.has(`${r},${c}`);
              const rang = cellsFlash.get(`${r},${c}`);
              return (
                <div
                  key={`${r}${c}`}
                  className={`cell${isSel ? ' sel' : inWord ? ' word' : ''}${estDonnee(r, c) ? ' given' : ''}${wrong.has(`${r},${c}`) ? ' error' : ''}${cellsSolues.has(`${r},${c}`) ? ' juste' : ''}${rang === undefined ? '' : ' vague'}`}
                  style={rang === undefined ? undefined : { animationDelay: `${rang * 70}ms` }}
                  onClick={() => {
                    setSel((s) =>
                      s.r === r && s.c === c ? { ...s, dir: s.dir === 'h' ? 'v' : 'h' } : { r, c, dir: s.dir },
                    );
                    focusSaisie();
                  }}
                >
                  {cells[r][c] && (
                    <span className="cell-pop" key={cells[r][c]}>
                      {cells[r][c]}
                    </span>
                  )}
                </div>
              );
            }),
          )}
        </div>
        {indiceActif != null && (
          /* aria-hidden : la définition est déjà dans la liste ci-dessous, on ne
             la fait pas annoncer deux fois. */
          <p className="cw-actif" aria-hidden>
            {dirActive === 'h' ? dit('Horizontal', 'Across') : dit('Vertical', 'Down')} {iActif + 1}. {indiceActif}
          </p>
        )}
        <div className="cw-clues">
          <h4>{dit('Horizontaux', 'Across')}</h4>
          <ul>
            {puzzle.horizontaux.map((m, i) => (
              <li
                key={m.mot}
                className={`${sel.dir === 'h' && sel.r === m.ligne ? 'active' : ''}${solus.has(`h${m.ligne}`) ? ' trouve' : ''}`}
                onClick={() => setSel({ r: m.ligne, c: solution[m.ligne].indexOf(m.mot[0]) >= 0 ? solution[m.ligne].split('').findIndex((x) => x !== '#') : 0, dir: 'h' })}
              >
                {i + 1}. {m.indice}
              </li>
            ))}
          </ul>
          <h4>{dit('Verticaux', 'Down')}</h4>
          <ul>
            {puzzle.verticaux.map((m, i) => (
              <li
                key={m.mot}
                className={`${sel.dir === 'v' && sel.c === m.col ? 'active' : ''}${solus.has(`v${m.col}`) ? ' trouve' : ''}`}
                onClick={() => setSel({ r: 0, c: m.col, dir: 'v' })}
              >
                {i + 1}. {m.indice}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="game-actions">
        <button className="btn btn-sm" onClick={revealLetter}>
          {dit('Révéler une lettre (+8 s)', 'Reveal a letter (+8 s)')}
        </button>
        <button className="btn btn-sm" onClick={verifier}>
          {dit('Vérifier (+20 s)', 'Check (+20 s)')}
        </button>
      </div>
    </div>
  );
}
