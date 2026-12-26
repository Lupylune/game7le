import { useEffect, useMemo, useRef, useState } from 'react';
import {
  COULEURS,
  NOMS_COULEURS,
  NOMS_SYMBOLES,
  DIRECTIONS,
  MUR,
  TEINTES,
  TEINTE_VORTEX,
  cibleAtteinte,
  colDe,
  deplace,
  genRicochet,
  glisse,
  ligneDe,
  resoutManche,
  trouveSolution,
  type Cible,
  type Coup,
  type Direction,
  type Manche,
  type Plateau,
} from '../lib/ricochet';
import { formatAdjust } from '../lib/time';
import { useChronoVisible } from '../lib/usePseudo';
import { Traces } from '../components/Sprite';
import type { GameProps } from './types';
import { dit } from '../lib/langue';

/** Pénalité d'un indice. Le retour au départ n'en a plus (règles 1, en relecture : +10 s). */
const PENALITE_INDICE = 15000;
const PENALITE_RESET = 10000;
/**
 * Récompense de l'énigme : un coup de trop n'est pas facturé à part, il ronge la
 * récompense. Le joueur part avec 30 s d'avance à gagner et en perd 10 par
 * tranche de trois coups au-delà de la solution optimale — −30 s, −20 s, −10 s,
 * 0, puis +10 s, où la descente s'arrête. Tranche *entamée* : le premier coup
 * perdu fait déjà tomber un palier (le retour est immédiat, comme l'était
 * l'ancienne pénalité au coup), les deux suivants sont absorbés. Une partie
 * égarée coûte donc au pire 10 s, plus le temps réellement passé à errer.
 *
 * Le défi enchaîne cinq manches : la mise et la tranche y suivent le même
 * rapport (50 s à gagner, une tranche de cinq coups), pour que le surplus cumulé
 * sur cinq cibles ne rende pas la récompense inatteignable dès la deuxième.
 */
const BAREME = {
  normal: { bonus: 30000, tranche: 3 },
  difficile: { bonus: 50000, tranche: 5 },
} as const;
const EROSION_PAR_PALIER = 10000;
const MALUS_PLAFOND = 10000;

/** Ajustement encore en jeu, au sens de `GameResult.adjustMs` (négatif = gagné). */
function ajustementCourant(surplus: number, bareme: (typeof BAREME)[keyof typeof BAREME]): number {
  const paliers = Math.ceil(surplus / bareme.tranche);
  return Math.min(MALUS_PLAFOND, EROSION_PAR_PALIER * paliers - bareme.bonus);
}

const FLECHES: Record<Direction, string> = {
  haut: '↑',
  droite: '→',
  bas: '↓',
  gauche: '←',
};

const DIRECTIONS_EN: Record<Direction, string> = { haut: 'up', droite: 'right', bas: 'down', gauche: 'left' };

const TOUCHES: Record<string, Direction> = {
  ArrowUp: 'haut',
  ArrowRight: 'droite',
  ArrowDown: 'bas',
  ArrowLeft: 'gauche',
};

/** Formes des cibles, en pixels (huit de côté). */
const FORMES: Record<string, string> = Object.fromEntries(
  Object.entries({
    '●': ['..####..', '.######.', '########', '########', '########', '########', '.######.', '..####..'],
    '▲': ['...##...', '...##...', '..####..', '..####..', '.######.', '.######.', '########', '########'],
    '■': ['########', '########', '########', '########', '########', '########', '########', '########'],
    '⬢': ['...##...', '.######.', '########', '########', '########', '########', '.######.', '...##...'],
    '✺': ['#..##..#', '.#.##.#.', '..####..', '########', '########', '..####..', '.#.##.#.', '#..##..#'],
  }).map(([s, carte]) => [
    s,
    carte
      .flatMap((l, y) => [...l.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`))
      .join(''),
  ]),
);

/** Un robot, dans une case unité (partagé avec la relecture de la solution). */
export function Robot({ i }: { i: number }) {
  return (
    // Trois éléments, comme les trois cercles d'avant : les runs déjà enregistrés
    // désignent un robot par le rang de l'élément cliqué. Le dernier, transparent,
    // rend toute la case cliquable.
    <>
      <rect className="ric-ombre" x={0.14} y={0.84} width={0.72} height={0.1} />
      <g transform="translate(0.5 0.49) scale(0.0625) translate(-7 -6)" shapeRendering="crispEdges">
        <Traces nom="robot" teinte={TEINTES[COULEURS[i]]} />
      </g>
      <rect x={0} y={0} width={1} height={1} fill="transparent" />
    </>
  );
}

/** Teinte d'une cible, vortex compris. */
function teinteCible(cible: Cible): string {
  return cible.robot === null ? TEINTE_VORTEX : TEINTES[COULEURS[cible.robot]];
}

/** Libellé du robot attendu sur une cible. */
function robotAttendu(cible: Cible): string {
  return cible.robot === null ? dit('n’importe quel robot', 'any robot') : dit(`le robot ${NOMS_COULEURS[cible.robot]}`, `the ${NOMS_COULEURS[cible.robot]} robot`);
}

/**
 * Convertit les masques de murs en segments dessinables, sans doublon entre
 * voisins : sud et est ne sont tracés qu'en bordure, ailleurs le voisin porte
 * déjà le trait.
 */
function segments(plateau: Plateau): Array<[number, number, number, number]> {
  const out: Array<[number, number, number, number]> = [];
  const { taille, murs } = plateau;
  for (let pos = 0; pos < taille * taille; pos++) {
    const m = murs[pos] ?? 0;
    const x = colDe(pos, taille);
    const y = ligneDe(pos, taille);
    if (m & MUR.nord) out.push([x, y, x + 1, y]);
    if (m & MUR.ouest) out.push([x, y, x, y + 1]);
    if (m & MUR.sud && y === taille - 1) out.push([x, y + 1, x + 1, y + 1]);
    if (m & MUR.est && x === taille - 1) out.push([x + 1, y, x + 1, y + 1]);
  }
  return out;
}

/**
 * Fond du plateau, sans robots ni interaction : cases, grille, bloc central,
 * cibles et murs. Partagé par l'épreuve et la relecture de la solution, pour
 * qu'elles dessinent exactement le même plateau.
 */
export function DecorPlateau({
  plateau,
  cible,
  onCase,
}: {
  plateau: Plateau;
  cible: Cible;
  onCase?: () => void;
}) {
  const taille = plateau.taille;
  const murs = useMemo(() => segments(plateau), [plateau]);
  return (
    <>
      {Array.from({ length: taille * taille }, (_, pos) => (
        <rect
          key={pos}
          className={`ric-case${(ligneDe(pos, taille) + colDe(pos, taille)) % 2 === 0 ? ' pair' : ''}`}
          x={colDe(pos, taille)}
          y={ligneDe(pos, taille)}
          width={1}
          height={1}
          onClick={onCase}
        />
      ))}

      <g className="ric-grille">
        {Array.from({ length: taille - 1 }, (_, i) => (
          <line key={`h${i}`} x1={0} y1={i + 1} x2={taille} y2={i + 1} />
        ))}
        {Array.from({ length: taille - 1 }, (_, i) => (
          <line key={`v${i}`} x1={i + 1} y1={0} x2={i + 1} y2={taille} />
        ))}
      </g>

      {/* Bloc central infranchissable */}
      <rect
        className="ric-centre"
        x={taille / 2 - 1}
        y={taille / 2 - 1}
        width={2}
        height={2}
        rx={0}
      />

      {/* Les seize autres cibles restent visibles mais en retrait, comme sur
          le plateau physique : elles font partie du décor, pas de l'énigme. */}
      {plateau.cibles.map((c) => {
        const active = c.pos === cible.pos && c.robot === cible.robot;
        const teinte = teinteCible(c);
        const x = colDe(c.pos, taille);
        const y = ligneDe(c.pos, taille);
        return (
          <g key={`${c.pos}-${c.symbole}`} className={`ric-cible${active ? ' active' : ''}`}>
            {active && (
              <rect
                className="ric-vise"
                x={x + 0.02}
                y={y + 0.02}
                width={0.96}
                height={0.96}
                rx={0}
                stroke={teinte}
              />
            )}
            <rect
              x={x + 0.08}
              y={y + 0.08}
              width={0.84}
              height={0.84}
              rx={0}
              fill={teinte}
              stroke={teinte}
            />
            <path
              className="ric-forme"
              d={FORMES[c.symbole]}
              transform={`translate(${x + 0.22} ${y + 0.22}) scale(0.07)`}
              fill={teinte}
            />
          </g>
        );
      })}

      <g className="ric-murs">
        {/* L'encre de tous les murs d'abord, la pierre ensuite : les angles se
            raccordent sans liseré au milieu. */}
        {murs.map((s, i) => (
          <line key={`e${i}`} className="encre" x1={s[0]} y1={s[1]} x2={s[2]} y2={s[3]} />
        ))}
        {murs.map((s, i) => (
          <line key={i} x1={s[0]} y1={s[1]} x2={s[2]} y2={s[3]} />
        ))}
      </g>
      <rect className="ric-bord" x={0} y={0} width={taille} height={taille} />
    </>
  );
}

export default function Ricochet({ rng, difficile, regles = 2, onAdjust, onDone }: GameProps) {
  const enigme = useMemo(() => genRicochet(rng, difficile), [rng, difficile]);
  const { plateau, depart, manches } = enigme;
  const taille = plateau.taille;
  const bareme = BAREME[difficile ? 'difficile' : 'normal'];

  const [robots, setRobots] = useState<number[]>(depart);
  // Manche courante : au défi, cinq cibles s'enchaînent sur le même plateau sans
  // que les robots soient replacés. Son objectif n'est donc pas celui relevé à
  // la génération dès la deuxième — il est recalculé depuis la position réelle
  // des robots (`resoutManche`), sinon on facturerait au joueur l'écart entre sa
  // trajectoire et la ligne de référence.
  const [iManche, setIManche] = useState(0);
  const [manche, setManche] = useState<Manche>(manches[0]);
  const { cible, optimal, solution } = manche;
  // Positions au début de la manche : ce sont elles que « Recommencer » restaure,
  // les manches déjà gagnées n'étant pas rejouables.
  const [departManche, setDepartManche] = useState<number[]>(depart);
  const [coups, setCoups] = useState(0);
  // Aucun robot présélectionné : l'énigme commence par le choix du robot à
  // bouger, pas par un plateau déjà en mode déplacement.
  const [sel, setSel] = useState<number | null>(null);
  const [indice, setIndice] = useState<Coup | null>(null);
  // Indice demandé depuis une position trop éloignée pour être résolue à temps
  const [tropLoin, setTropLoin] = useState(false);
  // Les coups joués suivent-ils encore la solution optimale connue ? tant que
  // oui, l'indice est immédiat ; sinon il faut résoudre depuis la position.
  const [surChemin, setSurChemin] = useState(true);
  const doneRef = useRef(false);
  // Le joueur s'est-il fait aider ? signalé dans le verdict final
  const aideRef = useRef(false);
  // Coups joués au-delà de l'optimum, cumulés sur toute l'épreuve. Volontairement
  // pas remis à zéro par « Recommencer » : sinon il suffirait de repartir du
  // départ pour racheter le bonus perdu, ce qui vaudrait toujours mieux que de
  // finir une partie égarée.
  const surplusRef = useRef(0);
  const [surplus, setSurplus] = useState(0);
  // Coups et optimums des manches déjà gagnées : le verdict final annonce le
  // total de l'épreuve, pas celui de la dernière cible.
  const coupsTotalRef = useRef(0);
  const optimalTotalRef = useRef(0);
  const chronoVisible = useChronoVisible();

  /** Cases d'arrivée du robot sélectionné, une par direction où il n'est pas bloqué. */
  const arrivees = useMemo(() => {
    if (sel === null) return [];
    const occupees = new Set(robots.filter((_, i) => i !== sel));
    return DIRECTIONS.map((dir) => ({ dir, pos: glisse(plateau, occupees, robots[sel], dir) })).filter(
      (m) => m.pos !== robots[sel],
    );
  }, [sel, robots, plateau]);

  /**
   * Index de la prochaine manche à jouer depuis une position, en sautant celles
   * qu'un robot occupe déjà — une cible gagnée sans jouer ne ferait qu'une
   * manche fantôme. `null` quand il n'en reste plus : l'épreuve est finie.
   */
  function prochaineManche(depuis: number, positions: number[]): number | null {
    let i = depuis;
    while (i < manches.length && cibleAtteinte(manches[i].cible, positions)) i++;
    return i < manches.length ? i : null;
  }

  /** Ouvre une manche depuis la position laissée par la précédente. */
  function ouvreManche(i: number, positions: number[]) {
    setIManche(i);
    setManche(resoutManche(plateau, positions, manches[i].cible, manches[i].optimal));
    setDepartManche(positions);
    setCoups(0);
    setSel(null);
    setIndice(null);
    setSurChemin(true);
  }

  function termine(coupsManche: number) {
    doneRef.current = true;
    const trop = surplusRef.current;
    const total = coupsTotalRef.current + coupsManche;
    const optimumTotal = optimalTotalRef.current + optimal;
    const quoi = manches.length > 1 ? `${manches.length} cibles enchaînées` : 'résolu';
    setTimeout(
      () =>
        onDone({
          adjustMs: ajustementCourant(trop, bareme),
          detail:
            trop > 0
              ? `${quoi} en ${total} coups, ${trop} de plus que l’optimum (${optimumTotal})`
              : aideRef.current
                ? `${quoi} à l’optimum, avec de l’aide`
                : `${quoi} en ${total} coups, l’optimum`,
          status: 'success',
        }),
      400,
    );
  }

  function joue(robot: number, dir: Direction) {
    if (doneRef.current) return;
    // Un coup qui ne déplace aucun robot (déjà bloqué) n'est pas décompté.
    const suite = deplace(plateau, robots, robot, dir);
    if (!suite) return;

    const n = coups + 1;
    setRobots(suite);
    setCoups(n);
    setSel(robot);
    setIndice(null);
    setSurChemin(
      surChemin &&
        coups < solution.length &&
        solution[coups].robot === robot &&
        solution[coups].dir === dir,
    );
    if (n > optimal) {
      surplusRef.current += 1;
      setSurplus(surplusRef.current);
    }

    if (cibleAtteinte(cible, suite)) {
      const suivante = prochaineManche(iManche + 1, suite);
      if (suivante === null) {
        termine(n);
        return;
      }
      coupsTotalRef.current += n;
      optimalTotalRef.current += optimal;
      ouvreManche(suivante, suite);
    }
  }

  // Déplacement au clavier : flèches sur le robot sélectionné. Sans tableau de
  // dépendances, l'écouteur est réinstallé à chaque rendu — il doit fermer sur
  // les positions courantes, qui changent à chaque coup.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const dir = TOUCHES[e.key];
      if (!dir || sel === null || doneRef.current) return;
      e.preventDefault();
      joue(sel, dir);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  /**
   * Prochain coup d'une solution optimale. Tant que le joueur suit la solution
   * connue, c'est une simple lecture ; s'il s'en est écarté, on résout depuis sa
   * position — recherche bornée en profondeur et en budget pour garder
   * l'interface réactive. Une position trop éloignée ne rend donc rien, et n'est
   * alors pas facturée plutôt que de faire payer +15 s pour un silence.
   */
  function montreIndice() {
    if (doneRef.current || indice) return;
    const coup =
      surChemin && coups < solution.length
        ? solution[coups]
        : (trouveSolution(plateau, robots, cible, optimal + 3, 1_200_000) ?? [])[0];
    if (!coup) {
      setTropLoin(true);
      setTimeout(() => setTropLoin(false), 3000);
      return;
    }
    onAdjust(PENALITE_INDICE, dit('Indice', 'Hint'));
    aideRef.current = true;
    setSel(coup.robot);
    setIndice(coup);
    setTimeout(() => setIndice(null), 3000);
  }

  function recommence() {
    if (doneRef.current || coups === 0) return;
    if (regles < 2) {
      onAdjust(PENALITE_RESET, dit('Retour au départ', 'Back to the start'));
      aideRef.current = true;
    }
    // Départ de la manche courante, pas de l'épreuve : les cibles déjà gagnées
    // ne se rejouent pas. Le surplus, lui, n'est pas remis à zéro (voir plus
    // haut) — sinon repartir en arrière rachèterait le bonus perdu.
    setRobots(departManche);
    setCoups(0);
    setSel(null);
    setIndice(null);
    setSurChemin(true);
  }

  return (
    <div className="game-area">
      <p className="ric-consigne">
        {manches.length > 1 && (
          <>
            <strong>
              {dit('Cible ', 'Target ')}{iManche + 1}/{manches.length}
            </strong>{' '}
            ·{' '}
          </>
        )}
        {dit('Amenez ', 'Bring ')}<strong style={{ color: teinteCible(cible) }}>{robotAttendu(cible)}</strong>{dit(' sur', ' to')}{' '}
        <svg className="ric-symbole" viewBox="0 0 8 8" role="img" aria-label={NOMS_SYMBOLES[cible.symbole] ?? cible.symbole}>
          <path d={FORMES[cible.symbole]} fill={teinteCible(cible)} />
        </svg>{' '}
        {dit('· coups joués ', '· moves played ')}<strong className={surplus > 0 ? 'malus' : ''}>{coups}</strong>
        {/* Ce qui est encore en jeu fond à vue d'œil : c'est le seul retour
            immédiat sur un coup perdu, l'optimum lui-même n'étant jamais
            annoncé. Le libellé suit le signe — au-delà de trois coups en trop la
            récompense devient un malus. Masqué quand le run se joue sans chrono,
            comme les autres chiffres de temps. */}
        {chronoVisible && (
          <>
            {' '}
            · {ajustementCourant(surplus, bareme) > 0 ? dit('malus', 'penalty') : 'bonus'}{' '}
            <strong
              className={
                ajustementCourant(surplus, bareme) > 0
                  ? 'malus'
                  : ajustementCourant(surplus, bareme) < 0
                    ? 'bonus'
                    : ''
              }
            >
              {ajustementCourant(surplus, bareme) === 0
                ? '—'
                : formatAdjust(ajustementCourant(surplus, bareme))}
            </strong>
          </>
        )}
      </p>

      <svg
        className="ric-plateau"
        viewBox={`-0.15 -0.15 ${taille + 0.3} ${taille + 0.3}`}
        role="img"
        aria-label={dit(`Plateau de ricochet ${taille}×${taille}`, `Ricochet board ${taille}×${taille}`)}
      >
        <DecorPlateau plateau={plateau} cible={cible} onCase={() => setSel(null)} />

        {/* Trajectoires et cases d'arrivée du robot sélectionné : on clique la
            case visée, comme aux échecs. */}
        {sel !== null &&
          arrivees.map((m) => {
            const teinte = TEINTES[COULEURS[sel]];
            const x1 = colDe(robots[sel], taille) + 0.5;
            const y1 = ligneDe(robots[sel], taille) + 0.5;
            const x2 = colDe(m.pos, taille) + 0.5;
            const y2 = ligneDe(m.pos, taille) + 0.5;
            const vise = indice?.robot === sel && indice.dir === m.dir;
            return (
              <g key={m.dir} className={`ric-vers${vise ? ' indique' : ''}`}>
                <line className="ric-trajet" x1={x1} y1={y1} x2={x2} y2={y2} stroke={teinte} />
                <g
                  className="ric-coup"
                  onClick={() => joue(sel, m.dir)}
                  role="button"
                  tabIndex={0}
                  aria-label={dit(`Déplacer vers ${m.dir}`, `Move ${DIRECTIONS_EN[m.dir]}`)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') joue(sel, m.dir);
                  }}
                >
                  <rect
                    x={colDe(m.pos, taille)}
                    y={ligneDe(m.pos, taille)}
                    width={1}
                    height={1}
                    fill={teinte}
                  />
                  <rect
                    className="ric-focus"
                    x={colDe(m.pos, taille) + 0.06}
                    y={ligneDe(m.pos, taille) + 0.06}
                    width={0.88}
                    height={0.88}
                  />
                  <rect x={x2 - 0.14} y={y2 - 0.14} width={0.28} height={0.28} fill={teinte} />
                  <rect
                    className="ric-anneau"
                    x={x2 - 0.36}
                    y={y2 - 0.36}
                    width={0.72}
                    height={0.72}
                    fill="none"
                    stroke={teinte}
                  />
                </g>
              </g>
            );
          })}

        {robots.map((pos, i) => (
          <g
            key={i}
            className={`ric-robot${sel === i ? ' sel' : ''}${indice?.robot === i ? ' indique' : ''}`}
            transform={`translate(${colDe(pos, taille)} ${ligneDe(pos, taille)})`}
            role="button"
            tabIndex={0}
            aria-label={dit(`Robot ${NOMS_COULEURS[i]}`, `${NOMS_COULEURS[i]} robot`)}
            onClick={() => setSel(sel === i ? null : i)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') setSel(sel === i ? null : i);
            }}
          >
            <Robot i={i} />
            {sel === i && (
              <rect className="ric-halo" x={0.02} y={0.02} width={0.96} height={0.96} stroke={TEINTES[COULEURS[i]]} />
            )}
            <rect className="ric-focus" x={0.06} y={0.06} width={0.88} height={0.88} />
          </g>
        ))}
      </svg>

      {/* Toujours dans le DOM, même vide : les runs enregistrés désignent les
          éléments par leur rang. */}
      <p className="muted" hidden={!indice && !tropLoin} style={{ fontSize: 'var(--text-sm)' }}>
        {indice && (
          <>
            {dit('Indice : robot ', 'Hint: ')}<strong>{NOMS_COULEURS[indice.robot]}</strong>{dit(' vers', ' robot to')}{' '}
            <strong>{FLECHES[indice.dir]}</strong>
          </>
        )}
        {tropLoin && (
          <>
            <strong>{dit('Trop loin de la cible pour un indice', 'Too far from the target for a hint')}</strong>{dit(' — revenez au départ', ' — go back to the start')}
          </>
        )}
      </p>

      <div className="game-actions">
        <button className="btn btn-sm" onClick={montreIndice}>
          {dit('Indice (+15 s)', 'Hint (+15 s)')}
        </button>
        <button className="btn btn-sm" onClick={recommence} disabled={coups === 0}>
          {dit('Recommencer', 'Restart')}
        </button>
      </div>
    </div>
  );
}
