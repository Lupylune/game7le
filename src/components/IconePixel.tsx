/** Pictogrammes en pixels des grandes touches de l'accueil : une lettre = un pixel. */
const DESSINS = {
  jouer: ['##......', '####....', '######..', '########', '########', '######..', '####....', '##......'],
  defi: ['..####..', '.######.', '#..##..#', '#..##..#', '########', '.##..##.', '.######.', '.#.##.#.'],
  cible: ['..####..', '.#....#.', '#..##..#', '#.####.#', '#.####.#', '#..##..#', '.#....#.', '..####..'],
  coupe: ['.######.', '########', '#.####.#', '########', '..####..', '...##...', '...##...', '.######.'],
  salon: ['.#....#.', '###..###', '###..###', '.#....#.', '###..###', '###..###', '###..###', '#.#..#.#'],
  coffre: ['.######.', '########', '########', '........', '###..###', '###..###', '########', '########'],
} as const;

export default function IconePixel({ dessin, size = 28 }: { dessin: keyof typeof DESSINS; size?: number }) {
  const d = DESSINS[dessin]
    .flatMap((ligne, y) => [...ligne].map((p, x) => (p === '#' ? `M${x} ${y}h1v1h-1z` : '')))
    .join('');
  return (
    <svg
      viewBox="0 0 8 8"
      width={size}
      height={size}
      shapeRendering="crispEdges"
      aria-hidden
      className="sym-pixel"
    >
      <path d={d} fill="currentColor" />
    </svg>
  );
}
