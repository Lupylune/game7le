/** Pictogrammes en pixels des grandes touches de l'accueil : une lettre = un pixel. */
const DESSINS = {
  jouer: ['##......', '####....', '######..', '########', '########', '######..', '####....', '##......'],
  defi: ['..####..', '.######.', '#..##..#', '#..##..#', '########', '.##..##.', '.######.', '.#.##.#.'],
  cible: ['..####..', '.#....#.', '#..##..#', '#.####.#', '#.####.#', '#..##..#', '.#....#.', '..####..'],
  coupe: ['.######.', '########', '#.####.#', '########', '..####..', '...##...', '...##...', '.######.'],
  salon: ['.#....#.', '###..###', '###..###', '.#....#.', '###..###', '###..###', '###..###', '#.#..#.#'],
  infini: ['..###...###..', '.##.##.##.##.', '##...###...##', '##....#....##', '##...###...##', '.##.##.##.##.', '..###...###..'],
  habit: ['.##..##.', '########', '########', '#.####.#', '..####..', '..####..', '..####..', '..####..'],
  oeil: ['...#####...', '.##.....##.', '#...###...#', '#...###...#', '#...###...#', '.##.....##.', '...#####...'],
  coffre: ['.######.', '########', '########', '........', '###..###', '###..###', '########', '########'],
} as const;

export default function IconePixel({ dessin, size = 28 }: { dessin: keyof typeof DESSINS; size?: number }) {
  const lignes: readonly string[] = DESSINS[dessin];
  const [l, h] = [lignes[0].length, lignes.length];
  const d = lignes
    .flatMap((ligne, y) => [...ligne].map((p, x) => (p === '#' ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
  return (
    <svg
      viewBox={`0 0 ${l} ${h}`}
      width={size}
      height={(size * h) / l}
      shapeRendering="crispEdges"
      aria-hidden
      className="sym-pixel"
    >
      <path d={d} fill="currentColor" />
    </svg>
  );
}
