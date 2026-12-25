/**
 * Médailles des badges, en pixels comme le reste du site : un écu à pans coupés de
 * 16 × 16, frappé d'un motif de 8 × 8. Le métal suit le niveau atteint (bronze,
 * argent, or) ; `null` = verrouillé, une pierre éteinte.
 */
import { BADGE_PAR_ID, parseToken, type Niveau } from '../lib/badges';

/** Reflet, métal, ombre, champ */
const METAUX: Record<Niveau | 'verrou', [string, string, string, string]> = {
  bronze: ['#f0b078', '#b8703a', '#7a4322', '#54301c'],
  argent: ['#ffffff', '#b4bccb', '#737c90', '#444e66'],
  or: ['#fff3b8', '#f0c23a', '#b0801f', '#74500f'],
  verrou: ['#5a6874', '#3d4a56', '#2a3540', '#1c262f'],
};

export function couleurNiveau(niveau: Niveau | null): string {
  return METAUX[niveau ?? 'verrou'][1];
}

/** Un `#` = un pixel du motif */
const MOTIFS: Record<string, string[]> = {
  'premiers-pas': ['##....##', '###..###', '.######.', '..####..', '...##...', '...##...', '...##...', '..####..'],
  'sans-faute': ['...##...', '...##...', '..####..', '########', '########', '..####..', '...##...', '...##...'],
  'en-feu': ['...#....', '...##...', '..###.#.', '.######.', '########', '###.####', '##...###', '.##..##.'],
  assidu: ['.#....#.', '########', '#.#..#.#', '########', '#.#..#.#', '########', '#.#..#.#', '########'],
  centurion: ['..####..', '.######.', '########', '########', '#..##..#', '##.##.##', '##....##', '.#....#.'],
  bolide: ['....###.', '...###..', '..###...', '.######.', '...###..', '..###...', '.##.....', '#.......'],
  'numero-un': ['#..##..#', '#..##..#', '##.##.##', '########', '########', '########', '........', '########'],
  archiviste: ['###..###', '########', '#..##..#', '#..##..#', '#..##..#', '#..##..#', '########', '.######.'],
  marathonien: ['########', '.#....#.', '.######.', '..####..', '...##...', '..#..#..', '.#.##.#.', '########'],
  costaud: ['..####..', '.######.', '#..##..#', '#..##..#', '########', '.##..##.', '.######.', '.#.##.#.'],
  elite: ['...##...', '#..##..#', '.######.', '..####..', '..####..', '.######.', '#..##..#', '...##...'],
};

const N = 16;
/** Distance au bord de l'écu ; négative au-dehors */
const bord = (x: number, y: number) => {
  const [a, b] = [Math.min(x, N - 1 - x), Math.min(y, N - 1 - y)];
  return Math.min(a, b, Math.floor((a + b - 4) * 0.75));
};

/** Tracé des pixels qui satisfont `f` */
const trace = (f: (x: number, y: number) => boolean) => {
  let d = '';
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (f(x, y)) d += `M${x} ${y}h1v1h-1z`;
  return d;
};
const CONTOUR = trace((x, y) => bord(x, y) === 0);
const CLAIR = trace((x, y) => bord(x, y) === 1 && x + y < 14);
const METAL = trace((x, y) => bord(x, y) === 1 && x + y >= 14 && x + y <= 16);
const OMBRE = trace((x, y) => bord(x, y) === 1 && x + y > 16);
const CHAMP = trace((x, y) => bord(x, y) > 1);
const FRAPPES = Object.fromEntries(
  Object.entries(MOTIFS).map(([id, m]) => {
    const plein = (x: number, y: number) => m[y - 4]?.[x - 4] === '#';
    return [id, { motif: trace(plein), relief: trace((x, y) => plein(x, y - 1) && !plein(x, y)) }];
  }),
);

export default function BadgeIcon({ id, niveau, size = 20 }: { id: string; niveau: Niveau | null; size?: number }) {
  const [clair, metal, ombre, champ] = METAUX[niveau ?? 'verrou'];
  const f = FRAPPES[id];
  return (
    <svg viewBox={`0 0 ${N} ${N}`} width={size} height={size} shapeRendering="crispEdges" aria-hidden className="badge-icon">
      <path d={CHAMP} fill={champ} />
      <path d={METAL} fill={metal} />
      <path d={CLAIR} fill={clair} />
      <path d={OMBRE} fill={ombre} />
      <path d={CONTOUR} fill="#090d13" />
      {f && (
        <>
          <path d={f.relief} fill="#090d13" opacity="0.5" />
          <path d={f.motif} fill={niveau ? clair : metal} />
        </>
      )}
    </svg>
  );
}

/**
 * Picto d'un badge à partir de son token (`id` ou `id:niveau`), tel que stocké
 * dans les réglages / synchronisé. Rien si le token est vide ou inconnu.
 */
export function BadgePicto({ token, size = 18 }: { token: string | undefined | null; size?: number }) {
  const b = parseToken(token);
  if (!b) return null;
  return (
    <span className="badge-picto" title={BADGE_PAR_ID[b.id]?.nom} aria-label={BADGE_PAR_ID[b.id]?.nom} role="img">
      <BadgeIcon id={b.id} niveau={b.niveau ?? 'or'} size={size} />
    </span>
  );
}
