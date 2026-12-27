/**
 * Petits dessins en pixels des plateaux : pièces, symboles, pictogrammes.
 *
 * Un sprite est une carte de caractères. On ne dessine que la silhouette (`#`)
 * et ses détails ; le contour d'encre, la lumière (haut et gauche) et l'ombre
 * (bas et droite) s'en déduisent, comme pour le renard. Tous les objets du jeu
 * ont donc la même matière sans qu'on ait à les ombrer un par un.
 *
 *   `#` corps · `k` encre · `w` blanc · `a` teinte secondaire · `.` vide
 */
export type Role = 'encre' | 'corps' | 'clair' | 'ombre' | 'blanc' | 'second';
export type Trace = { role: Role; d: string };

const miroir = (l: string) => l + [...l].reverse().join('');

export const SPRITES = {
  pion: [
    '........', '........', '........', '......##', '.....###', '.....###', '.....###', '......##',
    '.....###', '......##', '......##', '.....###', '....####', '...#####', '...#####', '........',
  ].map(miroir),
  tour: [
    '........', '........', '...##.##', '...##.##', '...#####', '....####', '.....###', '.....###',
    '.....###', '.....###', '.....###', '....####', '...#####', '..######', '..######', '........',
  ].map(miroir),
  fou: [
    '................', '.......##.......', '.......##.......', '......####......',
    '.....####k#.....', '....####k###....', '....###k####....', '....########....',
    '.....######.....', '......####......', '.....######.....', '......####......',
    '.....######.....', '...##########...', '...##########...', '................',
  ],
  cavalier: [
    '................', '.......#.#......', '......#####.....', '.....#######....',
    '....##k######...', '...##########...', '..############..', '..###k#######...',
    '..##..########..', '.....########...', '....########....', '....########....',
    '...#########....', '..############..', '..############..', '................',
  ],
  dame: [
    '........', '.......#', '.#.....#', '.#..#..#', '.##.#.##', '.##.####', '..######', '..######',
    '...#####', '...#####', '....####', '....####', '...#####', '..######', '..######', '........',
  ].map(miroir),
  roi: [
    '.......#', '.....###', '.......#', '.......#', '...###.#', '..######', '..#####k', '..#####k',
    '...#####', '...#####', '....####', '....####', '...#####', '..######', '..######', '........',
  ].map(miroir),
  couronne: [
    '......#', '.#....#', '.#...##', '.##..##', '.##.###', '.######', '.######', '.####aa', '.######', '.######',
  ].map(miroir),
  etoile: [
    '......#......', '.....###.....', '.....###.....', '....#####....', '#############', '.###########.',
    '..#########..', '...#######...', '...#######...', '..####.####..', '..##.....##..', '.#.........#.',
  ],
  perle: [
    '...#####...', '..#######..', '.##ww#####.', '##ww#######', '##w########', '###########',
    '###########', '###########', '.#########.', '..#######..', '...#####...',
  ],
  croix: [
    '##.....##', '###...###', '.###.###.', '..#####..', '...###...', '..#####..', '.###.###.', '###...###', '##.....##',
  ],
  mine: [
    '......#......', '......#......', '..#.#####.#..', '...#######...', '..##ww#####..', '..#ww######..',
    '###w#########', '..#########..', '..#########..', '...#######...', '..#.#####.#..', '......#......', '......#......',
  ],
  drapeau: [
    'aa.......', 'aa###....', 'aa######.', 'aa#######', 'aa######.', 'aa###....', 'aa.......', 'aa.......',
    'aa.......', 'aa.......', 'aaaa.....',
  ],
  pioche: [
    '..#####....', '.#######aa.', '......#aaa.', '......aaa#.', '.....aaa##.', '....aaa.##.', '...aaa..##.',
    '..aaa...##.', '.aaa....#..', 'aaa........', 'aa.........',
  ],
  flamme: [
    '.....#.....', '.....##....', '....###..#.', '.#..####.#.', '.##.######.', '.####aa###.', '###aaaa####',
    '##aaaaaa###', '##aaaaaa##.', '.##aaaa###.', '..######...',
  ],
  robot: [
    '......##......', '......##......', '..##########..', '.############.', '.##kkk##kkk##.', '.##kwk##kwk##.',
    '.##kkk##kkk##.', '.############.', '.############.', '..##########..', '...###..###...', '..####..####..',
  ],
  epingle: [
    '....#####....', '..#########..', '.###########.', '.###wwwww###.', '####wwwww####', '####wwwww####',
    '####wwwww####', '.###########.', '.###########.', '..#########..', '...#######...', '....#####....',
    '.....###.....', '......#......', '......#......',
  ],
  /* Rafale */
  pomme: [
    '......a.....', '.....aa.....', '..###a.###..', '.##########.', '###ww#######', '##ww########',
    '##w#########', '############', '############', '.##########.', '.##########.', '..###..###..',
  ],
  panier: [
    '....############....', '..##............##..', '.##..............##.', '.#................#.',
    '####################', '#a##a##a##a##a##a##a', '####################', '.##a##a##a##a##a###.',
    '.##################.', '..##a##a##a##a##a#..', '..################..', '...##############...',
  ],
  champignon: [
    '.....######.....', '...##########...', '..###ww#######..', '.###wwww###ww##.', '.###wwww###ww##.',
    '#####ww#########', '################', '################', '.....aaaaaa.....', '.....aaaaaa.....',
    '.....aaaaaa.....', '.....aaaaaa.....', '....aaaaaaaa....', '....aaaaaaaa....',
  ],
  rocher: [
    '.....#######......', '...###########....', '..####ww#######...', '.####ww#########..', '.###############..',
    '###########k#####.', '##########kk######', '###########kk#####', '############k#####', '.############kk###.',
    '.################.', '..##############..', '....##########....',
  ],
  buche: [
    '....########....', '..############..', '.####aaaaaa####.', '.###aaaaaaaa###.', '###aaa####aaa###',
    '###aa##aa##aa###', '###aa#aaaa#aa###', '###aa#aaaa#aa###', '###aa##aa##aa###', '###aaa####aaa###',
    '.###aaaaaaaa###.', '.####aaaaaa####.', '..############..', '....########....',
  ],
  ballon: [
    '....######....', '..##########..', '.###ww#######.', '.##ww########.', '###w##########', '##############',
    '##############', '##############', '##############', '.############.', '.############.', '..##########..',
    '...########...', '.....####.....', '......##......', '.....####.....',
  ],
  cadenas: [
    '....########....', '...##......##...', '..##........##..', '..##........##..', '..##........##..',
    '################', '################', '################', '################', '################',
    '################', '################', '################', '################', '################',
  ],
  cleRonde: ['.#####..', '#######.', '##...##.', '##...##.', '##...##.', '#######.', '.#####..', '...##...', '...##...', '...##...', '...##...', '...####.', '...##...', '...####.', '...##...'],
  cleCarree: ['#######.', '#######.', '##...##.', '##...##.', '##...##.', '#######.', '#######.', '...##...', '...##...', '...##...', '...##...', '...####.', '...####.', '...##...', '...##...'],
  clePointue: ['...##...', '..####..', '.##..##.', '##....##', '.##..##.', '..####..', '...##...', '...##...', '...##...', '...##...', '...##...', '...###..', '...####.', '...###..', '...##...'],
  prise: [
    '........###...', '.....######...', '...########aaa', '..#########aaa', '.##########...', '###########...',
    '###########...', '.##########...', '..#########aaa', '...########aaa', '.....######...', '........###...',
  ],
} satisfies Record<string, string[]>;

export type NomSprite = keyof typeof SPRITES;

/** Un tracé SVG par rôle ; une ligne de pixels voisins = un seul rectangle. */
function traces(carte: string[]): { l: number; h: number; traces: Trace[] } {
  const h = carte.length;
  const l = carte[0].length;
  const px = (x: number, y: number) => carte[y]?.[x] ?? '.';
  const vide = (x: number, y: number) => px(x, y) === '.';
  const role = (x: number, y: number): Role | null => {
    const c = px(x, y);
    if (c === '.')
      return vide(x - 1, y) && vide(x + 1, y) && vide(x, y - 1) && vide(x, y + 1) ? null : 'encre';
    if (c === 'k') return 'encre';
    if (c === 'w') return 'blanc';
    if (c === 'a') return 'second';
    if (vide(x, y + 1) || (vide(x + 1, y) && !vide(x - 1, y))) return 'ombre';
    if (vide(x, y - 1) || vide(x - 1, y)) return 'clair';
    return 'corps';
  };
  const d: Partial<Record<Role, string>> = {};
  for (let y = -1; y <= h; y++) {
    let debut = -1;
    for (let x = -1; x <= l + 1; x++) {
      const r = x > l ? null : role(x, y);
      if (x > -1 && r === role(x - 1, y) && x <= l) continue;
      const avant = x > -1 ? role(x - 1, y) : null;
      if (avant) d[avant] = `${d[avant] ?? ''}M${debut} ${y}h${x - debut}v1h${debut - x}z`;
      debut = x;
    }
  }
  const ordre: Role[] = ['encre', 'corps', 'clair', 'ombre', 'blanc', 'second'];
  return { l, h, traces: ordre.filter((r) => d[r]).map((r) => ({ role: r, d: d[r]! })) };
}

const cache = new Map<NomSprite, ReturnType<typeof traces>>();
export function sprite(nom: NomSprite) {
  let s = cache.get(nom);
  if (!s) cache.set(nom, (s = traces(SPRITES[nom])));
  return s;
}

/** Couleur d'un rôle pour une teinte de base (n'importe quelle couleur CSS). */
export function couleurRole(role: Role, teinte: string, second = '#f3e8cf'): string {
  switch (role) {
    case 'encre':
      return '#1b1016';
    case 'clair':
      return `color-mix(in srgb, ${teinte} 58%, #fffbe8)`;
    case 'ombre':
      return `color-mix(in srgb, ${teinte} 68%, #2a1238)`;
    case 'blanc':
      return '#fffbe8';
    case 'second':
      return second;
    default:
      return teinte;
  }
}

/** Le même sprite en chaîne SVG, pour ce qui n'est pas du React (épingles Leaflet). */
export function spriteHtml(nom: NomSprite, teinte: string, largeur: number, hauteur: number): string {
  const { l, h, traces: t } = sprite(nom);
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${largeur}" height="${hauteur}" ` +
    `viewBox="-1 -1 ${l + 2} ${h + 2}" shape-rendering="crispEdges">` +
    t.map((p) => `<path d="${p.d}" style="fill:${couleurRole(p.role, teinte)}"/>`).join('') +
    `</svg>`
  );
}

/**
 * Matière d'une région des Reines : un motif de 8×8 pixels par région, par-dessus
 * sa couleur. Deux régions voisines aux teintes proches se distinguent donc
 * aussi par le dessin — utile à tout le monde, indispensable aux daltoniens.
 * `x` éclaircit, `o` assombrit.
 */
const MOTIFS = [
  // briques, vagues, dunes, herbe, cristaux, bulles, chevrons, feuilles
  ['oooooooo', 'x...o...', '....o...', '....o...', 'oooooooo', 'o...x...', 'o.......', 'o.......'],
  ['........', '.xx.....', 'x..x..xx', '....xx..', '........', '.....oo.', 'oo..o..o', '..oo....'],
  ['........', '..o.....', '.......x', '....x...', 'x.......', '.....o..', '........', '..x....o'],
  ['........', '.x......', '.x.x....', '..x.....', '.....x..', '.....x.x', '......x.', '........'],
  ['...x....', '..x.o...', '.x...o..', '..o.o...', '...o...x', 'o.....x.', '.o.....o', 'o.....o.'],
  ['........', '..xx....', '.x..o...', '.x..o...', '..oo....', '......x.', '........', '.o......'],
  ['x......x', '.x....x.', '..x..x..', '...xx...', 'o......o', '.o....o.', '..o..o..', '...oo...'],
  ['........', '..xx....', '..xxo...', '....o...', '......xx', '.....oxx', '.....o..', '........'],
];
const motifUrl = MOTIFS.map((m) => {
  const trace = (c: string) =>
    m.flatMap((l, y) => [...l].map((p, x) => (p === c ? `M${x} ${y}h1v1h-1z` : ''))).join('');
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 8 8" width="64" height="64" shape-rendering="crispEdges">` +
    `<path d="${trace('x')}" fill="#fff" fill-opacity=".2"/><path d="${trace('o')}" fill="#000" fill-opacity=".17"/></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
});

/** Style d'une case des Reines : couleur, motif et clôture aux frontières. */
export function styleRegion(regions: number[], i: number, n: number) {
  const r = regions[i];
  const col = i % n;
  const bord = (j: number, dedans: boolean) => (dedans && regions[j] === r ? '0px' : 'var(--cloture)');
  const c = '#1b1016';
  return {
    backgroundColor: `color-mix(in srgb, var(--queens-r${r + 1}) 82%, #1b2430)`,
    backgroundImage: motifUrl[r % motifUrl.length],
    boxShadow: [
      `inset 0 ${bord(i - n, i >= n)} 0 ${c}`,
      `inset 0 calc(-1 * ${bord(i + n, i < n * (n - 1))}) 0 ${c}`,
      `inset ${bord(i - 1, col > 0)} 0 0 ${c}`,
      `inset calc(-1 * ${bord(i + 1, col < n - 1)}) 0 0 ${c}`,
      'inset 0 0 0 1px #0000002e',
    ].join(', '),
  };
}
