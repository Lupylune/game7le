import Sprite from './Sprite';

/**
 * Pictogrammes des mini-jeux et symboles en jeu, en pixels comme le décor. Les
 * symboles posés sur un plateau sont des sprites ombrés (src/lib/sprites.ts) ;
 * les pictogrammes, eux, n'ont qu'une couleur, celle du texte.
 */

/** Couronne (reine posée sur la grille). */
export const SymCouronne = ({ size = 22 }: { size?: number }) => (
  <Sprite nom="couronne" teinte="#f4c84a" second="#d9534a" size={size} />
);

/** Mine (démineur). */
export const SymMine = ({ size = 18 }: { size?: number }) => (
  <Sprite nom="mine" teinte="#4a4560" size={size} />
);

/** Drapeau (démineur). */
export const SymDrapeau = ({ size = 16 }: { size?: number }) => (
  <Sprite nom="drapeau" teinte="#e2574c" size={size} />
);

/** Flamme (série de jours). Teintes braise du logotype. */
export const SymFlamme = ({ size = 16 }: { size?: number }) => (
  <Sprite nom="flamme" teinte="#f07a28" second="#fcd040" size={size} />
);

/** Étoile (badge des joueurs simulés du classement). */
export const SymEtoile = ({ size = 14 }: { size?: number }) => (
  <Sprite nom="etoile" teinte="#fcd040" size={size} />
);

/** Pioche (mode creuser du démineur). */
export const SymPioche = ({ size = 16 }: { size?: number }) => (
  <Sprite nom="pioche" teinte="#a9bccb" second="#b5793f" size={size} />
);

/** Carte de pixels à une couleur (`currentColor`). */
function Mono({ carte, size, classe }: { carte: string[]; size: number; classe: string }) {
  const d = carte
    .flatMap((l, y) => [...l.matchAll(/#+/g)].map((m) => `M${m.index} ${y}h${m[0].length}v1h-${m[0].length}z`))
    .join('');
  return (
    <svg
      viewBox={`0 0 ${carte[0].length} ${carte.length}`}
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden
      className={classe}
    >
      <path d={d} fill="currentColor" />
    </svg>
  );
}

/** Chronomètre (case « temps » du tirage, à l'accueil). */
export const SymChrono = ({ size = 16 }: { size?: number }) => (
  <Mono carte={CHRONO} size={size} classe="sym" />
);

/** Étincelles (sans-faute). */
export function SymEtincelle({ size = 16 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="sym">
      <path
        d="M10 3 C10.8 7 12 8.2 16 9 C12 9.8 10.8 11 10 15 C9.2 11 8 9.8 4 9 C8 8.2 9.2 7 10 3 Z"
        fill="#fcd040"
      />
      <path
        d="M17.5 12.5 C17.9 14.6 18.6 15.3 20.5 15.7 C18.6 16.1 17.9 16.8 17.5 19 C17.1 16.8 16.4 16.1 14.5 15.7 C16.4 15.3 17.1 14.6 17.5 12.5 Z"
        fill="#f29028"
      />
      <circle cx="15.5" cy="4.8" r="1.2" fill="#fcd040" />
    </svg>
  );
}

/**
 * Courbe de distribution sur ses axes (page Statistiques). La courbe reprend la
 * teinte « communauté » des graphes, le repère vertical la teinte « vous ».
 */
export function SymGraphe({ size = 22 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className="sym">
      <path
        d="M3.5 19 C6.5 19 6.5 5.5 10.5 5.5 C14.5 5.5 15 15.5 21.5 15.5 L21.5 19 Z"
        fill="var(--chart-com)"
        opacity="0.4"
      />
      <path
        d="M3.5 19 C6.5 19 6.5 5.5 10.5 5.5 C14.5 5.5 15 15.5 21.5 15.5"
        fill="none"
        stroke="var(--chart-com)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path d="M12.4 3.5 V19" stroke="var(--chart-moi)" strokeWidth="2.6" strokeLinecap="round" />
      <path
        d="M2.5 2.5 V21.5 H22"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

const CHRONO = [
  '....####....',
  '.....##.....',
  '...######.#.',
  '..#......#..',
  '.#...#....#.',
  '.#...#....#.',
  '.#...#....#.',
  '.#...####.#.',
  '.#........#.',
  '.#........#.',
  '..#......#..',
  '...######...',
];

const PICTOS: Record<string, string[]> = {
  // trois cases de lettres, celle du centre trouvée
  lemot: [
    '............',
    '............',
    '............',
    '###.####.###',
    '#.#.####.#.#',
    '#.#.####.#.#',
    '#.#.####.#.#',
    '###.####.###',
    '............',
    '............',
    '............',
    '............',
  ],
  // croix de mots croisés
  croises: [
    '............',
    '....####....',
    '....#..#....',
    '....#..#....',
    '.##########.',
    '.#..####..#.',
    '.#..####..#.',
    '.##########.',
    '....#..#....',
    '....#..#....',
    '....####....',
    '............',
  ],
  // étoile et perle
  paire: [
    '...#........',
    '...#........',
    '.#####......',
    '..###.......',
    '..#.#.......',
    '............',
    '......####..',
    '.....######.',
    '.....######.',
    '.....######.',
    '.....######.',
    '......####..',
  ],
  // grille 3×3, case centrale remplie
  sudoku: [
    '............',
    '.##########.',
    '.#..#..#..#.',
    '.#..#..#..#.',
    '.##########.',
    '.#..####..#.',
    '.#..####..#.',
    '.##########.',
    '.#..#..#..#.',
    '.#..#..#..#.',
    '.##########.',
    '............',
  ],
  // couronne
  reines: [
    '............',
    '.....##.....',
    '.#...##...#.',
    '.#..####..#.',
    '.##.####.##.',
    '.##########.',
    '.##########.',
    '.##########.',
    '............',
    '..########..',
    '..########..',
    '............',
  ],
  // bombe à mèche
  demineur: [
    '.......##.#.',
    '......#..#..',
    '......#...#.',
    '....####....',
    '..########..',
    '.##..######.',
    '.##.#######.',
    '.##########.',
    '.##########.',
    '..########..',
    '....####....',
    '............',
  ],
  // damier partiellement rempli
  nonogramme: [
    '............',
    '.##########.',
    '.#........#.',
    '.#.###....#.',
    '.#.###....#.',
    '.#.###....#.',
    '.#....###.#.',
    '.#....###.#.',
    '.#....###.#.',
    '.#........#.',
    '.##########.',
    '............',
  ],
  // bloc coupé en deux
  ratiole: [
    '............',
    '.######...#.',
    '.#####...##.',
    '.####...###.',
    '.###...####.',
    '.##...#####.',
    '.#...######.',
    '....#######.',
    '...########.',
    '..#########.',
    '............',
    '............',
  ],
  // flèches croisées (mélange)
  melimelo: [
    '............',
    '.........#..',
    '###....####.',
    '..##..##.#..',
    '...#..#.....',
    '....##......',
    '....##......',
    '...#..#.....',
    '..##..##.#..',
    '###....####.',
    '.........#..',
    '............',
  ],
  // œil (perception)
  chromal: [
    '............',
    '............',
    '...######...',
    '..#......#..',
    '.#...##...#.',
    '#...####...#',
    '#...####...#',
    '.#...##...#.',
    '..#......#..',
    '...######...',
    '............',
    '............',
  ],
  // crayon
  trace: [
    '.........##.',
    '........####',
    '.......##.##',
    '......##..#.',
    '.....##..#..',
    '....##..#...',
    '...##..#....',
    '..##..#.....',
    '..#..#......',
    '.####.......',
    '.##.........',
    '............',
  ],
  // clavier
  dactylo: [
    '............',
    '............',
    '############',
    '#..........#',
    '#.#.#.#.##.#',
    '#..........#',
    '#.##.#.#.#.#',
    '#..........#',
    '#..######..#',
    '############',
    '............',
    '............',
  ],
  // pion
  echecs: [
    '............',
    '....####....',
    '...######...',
    '...######...',
    '....####....',
    '...######...',
    '....####....',
    '....####....',
    '...######...',
    '..########..',
    '..########..',
    '............',
  ],
  // poké ball
  pokedle: [
    '....####....',
    '..########..',
    '.##########.',
    '.##########.',
    '############',
    '####.##.####',
    '#...#..#...#',
    '#....##....#',
    '.#........#.',
    '.#........#.',
    '..##....##..',
    '....####....',
  ],
  // globe
  atlas: [
    '....####....',
    '..##.##.##..',
    '.#..#..#..#.',
    '.#..#..#..#.',
    '############',
    '#..#....#..#',
    '#..#....#..#',
    '############',
    '.#..#..#..#.',
    '.#..#..#..#.',
    '..##.##.##..',
    '....####....',
  ],
  // métronome
  tempo: [
    '.....##.....',
    '....#..#..#.',
    '....#..#.#..',
    '...#....#...',
    '...#...##...',
    '..#...#..#..',
    '..#..#...#..',
    '..#.#....#..',
    '.##########.',
    '.##########.',
    '.##########.',
    '............',
  ],
  // robot
  ricochet: [
    '.....##.....',
    '.....##.....',
    '..########..',
    '.##########.',
    '.#..####..#.',
    '.#..####..#.',
    '.##########.',
    '.##########.',
    '..########..',
    '............',
    '.###....###.',
    '.###....###.',
  ],
};
const PICTO_DEFAUT = PICTOS.sudoku;

export default function GameIcon({ id, size = 20 }: { id: string; size?: number }) {
  return <Mono carte={PICTOS[id] ?? PICTO_DEFAUT} size={size} classe="gicon" />;
}
