import { useEffect, useMemo, useRef, useState } from 'react';
import { PUZZLES, PUZZLES_DIFFICILES } from '../data/echecs';
import Sprite from '../components/Sprite';
import type { NomSprite } from '../lib/sprites';
import type { GameProps } from './types';

/** Échiquier en tableau de 64 cases, index 0 = a8 … 63 = h1. */
type Board = string[];

/** Glyphes de la notation écrite ; sur l'échiquier, les pièces sont des sprites. */
const GLYPHES: Record<string, string> = {
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
};

const FIGURINES: Record<string, NomSprite> = {
  k: 'roi', q: 'dame', r: 'tour', b: 'fou', n: 'cavalier', p: 'pion',
};

/** Une pièce : ivoire pour les Blancs, ardoise violette pour les Noirs. */
export function Piece({ p }: { p: string }) {
  return <Sprite nom={FIGURINES[p.toLowerCase()]} teinte={estBlanche(p) ? '#f1e3c4' : '#4b4263'} />;
}

function idx(sq: string): number {
  return (8 - Number(sq[1])) * 8 + (sq.charCodeAt(0) - 97);
}

function parseFen(fen: string): { board: Board; actif: 'w' | 'b' } {
  const [placement, actif] = fen.split(' ');
  const board: Board = new Array(64).fill('');
  let i = 0;
  for (const ch of placement) {
    if (ch === '/') continue;
    if (/\d/.test(ch)) i += Number(ch);
    else board[i++] = ch;
  }
  return { board, actif: actif as 'w' | 'b' };
}

/** Applique un coup UCI (gère prise en passant et roque, pas la promotion — filtrée au build). */
function applyUci(board: Board, uci: string): Board {
  const b = board.slice();
  const from = idx(uci.slice(0, 2));
  const to = idx(uci.slice(2, 4));
  const p = b[from];
  // prise en passant : pion qui change de colonne vers une case vide
  if (p.toLowerCase() === 'p' && from % 8 !== to % 8 && !b[to]) {
    b[Math.floor(from / 8) * 8 + (to % 8)] = '';
  }
  b[to] = p;
  b[from] = '';
  // roque : le roi bouge de deux colonnes, la tour suit
  if (p.toLowerCase() === 'k' && Math.abs((from % 8) - (to % 8)) === 2) {
    const rank = Math.floor(from / 8) * 8;
    if (to % 8 === 6) {
      b[rank + 5] = b[rank + 7];
      b[rank + 7] = '';
    } else {
      b[rank + 3] = b[rank];
      b[rank] = '';
    }
  }
  return b;
}

export const estBlanche = (p: string) => p !== '' && p === p.toUpperCase();

/** Pièce suivie d'un coup à l'autre : `id` = sa case de départ, stable, pour
 *  que la relecture la fasse glisser plutôt que disparaître et réapparaître. */
export interface PieceSuivie {
  id: number;
  p: string;
  sq: number;
}

export interface LectureEchecs {
  joueurBlanc: boolean;
  /** Position après chaque coup, à partir de la riposte d'ouverture de l'adversaire. */
  etapes: Array<{ pieces: PieceSuivie[]; coup: [number, number] }>;
  /** Coups du joueur, lisibles (« ♛ d1 → h5 »), un par coup à trouver. */
  coups: string[];
}

/** Ligne de mat du puzzle du jour, rejouable coup par coup (écran de résultats). */
export function lectureEchecs(rng: () => number, difficile = false): LectureEchecs {
  const pool = difficile ? PUZZLES_DIFFICILES : PUZZLES;
  const pz = pool[Math.floor(rng() * pool.length)];
  const { board: initial, actif } = parseFen(pz.fen);
  let board = initial;
  // Case → identité de la pièce qui l'occupe, mise à jour en parallèle de
  // `applyUci` (prise en passant et roque compris).
  let ids: Array<number | null> = initial.map((p, i) => (p ? i : null));
  const etapes: LectureEchecs['etapes'] = [];
  const coups: string[] = [];
  pz.coups.forEach((mv, s) => {
    const from = idx(mv.slice(0, 2));
    const to = idx(mv.slice(2, 4));
    if (s % 2 === 1) coups.push(`${GLYPHES[board[from].toLowerCase()] ?? ''} ${mv.slice(0, 2)} → ${mv.slice(2, 4)}`);
    const suite = applyUci(board, mv);
    const nids = ids.slice();
    // Les cases vidées par le coup perdent leur pièce (prise en passant
    // comprise) ; celle qui bouge — et la tour d'un roque — est retrouvée par
    // l'unique case de départ qui s'est vidée de la même pièce.
    const parties = board.flatMap((p, i) => (p && suite[i] !== p ? [i] : []));
    for (let i = 0; i < 64; i++) if (!suite[i]) nids[i] = null;
    nids[to] = ids[from];
    for (let i = 0; i < 64; i++) {
      if (suite[i] && suite[i] !== board[i] && i !== to) {
        const src = parties.find((j) => j !== from && board[j] === suite[i]);
        if (src !== undefined) nids[i] = ids[src];
      }
    }
    board = suite;
    ids = nids;
    etapes.push({
      pieces: board.flatMap((p, sq) => (p && ids[sq] !== null ? [{ id: ids[sq]!, p, sq }] : [])),
      coup: [from, to],
    });
  });
  return { joueurBlanc: actif === 'b', etapes, coups };
}

export default function Echecs({ rng, difficile, onAdjust, onDone }: GameProps) {
  const puzzle = useMemo(() => {
    const pool = difficile ? PUZZLES_DIFFICILES : PUZZLES;
    return pool[Math.floor(rng() * pool.length)];
  }, [rng, difficile]);
  const initial = useMemo(() => parseFen(puzzle.fen), [puzzle]);
  const joueurBlanc = initial.actif === 'b'; // l'adversaire joue la riposte, puis à nous
  const nbAJouer = Math.floor(puzzle.coups.length / 2); // coups du joueur jusqu'au mat

  const [board, setBoard] = useState<Board>(initial.board);
  const [step, setStep] = useState(0); // index du prochain coup attendu dans puzzle.coups
  const [lastMove, setLastMove] = useState<[number, number] | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const [flashSq, setFlashSq] = useState<number | null>(null);
  const [hintSq, setHintSq] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  // Incrémenté par « Réinitialiser » : rejoue l'ouverture de l'adversaire
  const [manche, setManche] = useState(0);
  const doneRef = useRef(false);

  // L'adversaire joue son coup après un court délai
  useEffect(() => {
    const t = setTimeout(() => {
      setBoard((b) => applyUci(b, puzzle.coups[0]));
      setLastMove([idx(puzzle.coups[0].slice(0, 2)), idx(puzzle.coups[0].slice(2, 4))]);
      setStep(1);
      setReady(true);
    }, 800);
    return () => clearTimeout(t);
  }, [puzzle, manche]);

  function finish(adjustMs: number, detail: string) {
    if (doneRef.current) return;
    doneRef.current = true;
    setTimeout(() => onDone({ adjustMs, detail, status: 'success' }), 900);
  }

  function sqName(i: number): string {
    return String.fromCharCode(97 + (i % 8)) + String(8 - Math.floor(i / 8));
  }

  function tenter(from: number, to: number) {
    if (doneRef.current || !ready) return;
    const mine = board[to] && estBlanche(board[to]) === joueurBlanc;
    if (mine) {
      setSel(to); // re-sélection d'une autre de ses pièces
      return;
    }
    const tentative = sqName(from) + sqName(to);
    if (tentative === puzzle.coups[step]) {
      setBoard((b) => applyUci(b, tentative));
      setLastMove([from, to]);
      setSel(null);
      if (step + 1 >= puzzle.coups.length) {
        // le mat : bonus majoré si le mat demandait plusieurs coups
        finish(-15000 - 7000 * (nbAJouer - 1), 'mat trouvé');
      } else {
        // l'adversaire riposte, puis la main revient au joueur
        setReady(false);
        const riposte = puzzle.coups[step + 1];
        setTimeout(() => {
          setBoard((b) => applyUci(b, riposte));
          setLastMove([idx(riposte.slice(0, 2)), idx(riposte.slice(2, 4))]);
          setStep(step + 2);
          setReady(true);
        }, 600);
      }
    } else {
      onAdjust(10000, 'Mauvais coup');
      setFlashSq(to);
      setTimeout(() => setFlashSq(null), 400);
      setSel(null);
    }
  }

  // Glisser-déposer façon Lichess : la pièce saisie suit le curseur, le
  // relâchement sur une case tente le coup. Le clic-clic reste possible.
  const [drag, setDrag] = useState<{ from: number; x: number; y: number; moved: boolean } | null>(
    null,
  );
  const dragStart = useRef<[number, number]>([0, 0]);

  function squareAt(e: React.PointerEvent): number | null {
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const d = el?.closest('[data-i]')?.getAttribute('data-i');
    return d == null ? null : Number(d);
  }

  function onDown(e: React.PointerEvent) {
    if (!ready || doneRef.current) return;
    const i = squareAt(e);
    if (i === null) return;
    const mine = board[i] && estBlanche(board[i]) === joueurBlanc;
    if (mine) {
      setSel(i);
      e.currentTarget.setPointerCapture(e.pointerId);
      dragStart.current = [e.clientX, e.clientY];
      setDrag({ from: i, x: e.clientX, y: e.clientY, moved: false });
    } else if (sel !== null) {
      tenter(sel, i);
    }
  }

  function onMove(e: React.PointerEvent) {
    if (!drag) return;
    const moved =
      drag.moved ||
      Math.hypot(e.clientX - dragStart.current[0], e.clientY - dragStart.current[1]) > 5;
    setDrag({ ...drag, x: e.clientX, y: e.clientY, moved });
  }

  function onUp(e: React.PointerEvent) {
    if (!drag) return;
    const { from, moved } = drag;
    setDrag(null);
    if (!moved) return; // simple clic : la pièce reste sélectionnée (clic-clic)
    const target = squareAt(e);
    if (target !== null && target !== from) tenter(from, target);
  }

  // Remet la position de départ et rejoue l'ouverture de l'adversaire, pour
  // repartir proprement quand on s'est enferré. Aucune pénalité : la solution
  // est une ligne forcée, revenir au début ne révèle rien et ne fait pas
  // gagner de temps.
  function reinitialiser() {
    if (doneRef.current || !ready) return;
    setBoard(initial.board);
    setStep(0);
    setLastMove(null);
    setSel(null);
    setFlashSq(null);
    setHintSq(null);
    setDrag(null);
    setReady(false);
    setManche((m) => m + 1);
  }

  // orientation : les pièces du joueur en bas
  const ordre = useMemo(
    () => Array.from({ length: 64 }, (_, k) => (joueurBlanc ? k : 63 - k)),
    [joueurBlanc],
  );

  return (
    <div className="game-area">
      <p className="muted" style={{ fontSize: 'var(--text-sm)' }}>
        Trait aux {joueurBlanc ? 'Blancs' : 'Noirs'} · puzzle Lichess ~{puzzle.elo} Elo
      </p>
      <div
        className="chess-board"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => setDrag(null)}
      >
        {ordre.map((i) => {
          const clair = (Math.floor(i / 8) + i) % 2 === 0;
          const p = board[i];
          const enMain = drag?.moved && drag.from === i;
          return (
            <div
              key={i}
              data-i={i}
              className={`chess-sq ${clair ? 'clair' : 'sombre'}${sel === i ? ' sel' : ''}${
                lastMove?.includes(i) ? ' last' : ''
              }${flashSq === i ? ' errflash' : ''}${hintSq === i ? ' hint' : ''}`}
            >
              {p && (
                <span
                  className={`chess-piece ${estBlanche(p) ? 'w' : 'b'}${enMain ? ' en-main' : ''}`}
                  key={p + i}
                >
                  <Piece p={p} />
                </span>
              )}
            </div>
          );
        })}
      </div>
      {drag?.moved && board[drag.from] && (
        <span
          className={`chess-piece chess-drag ${estBlanche(board[drag.from]) ? 'w' : 'b'}`}
          style={{ left: drag.x, top: drag.y }}
        >
          <Piece p={board[drag.from]} />
        </span>
      )}
      <div className="game-actions">
        <button
          className="btn btn-sm"
          disabled={!ready}
          onClick={() => {
            if (doneRef.current || !ready) return;
            onAdjust(15000, 'Indice');
            // Surligne la pièce à jouer pour le coup attendu
            setHintSq(idx(puzzle.coups[step].slice(0, 2)));
            setTimeout(() => setHintSq(null), 2500);
          }}
        >
          Indice (+15 s)
        </button>
        <button className="btn btn-sm" disabled={!ready} onClick={reinitialiser}>
          Réinitialiser
        </button>
        <span className="muted game-aide" style={{ fontSize: 'var(--text-sm)', alignSelf: 'center' }}>
          Glissez la pièce (ou cliquez départ puis arrivée) · mauvais coup : +10 s
        </span>
      </div>
    </div>
  );
}
