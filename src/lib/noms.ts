import { EN, type Langue, LANGUE } from './langue';

/**
 * Ce qui voyage ou se garde reste en français, quelle que soit la langue du
 * joueur : un classement commun mélange les runs des deux. On traduit ici, à
 * l'affichage.
 */

const JEUX: Record<string, [fr: string, en: string]> = {
  lemot: ['Le Mot', 'The Word'],
  croises: ['Mini Croisés', 'Mini Crossword'],
  paire: ['Paire', 'Pairs'],
  sudoku: ['Mini Sudoku', 'Mini Sudoku'],
  reines: ['Reines', 'Queens'],
  demineur: ['Démineur', 'Minesweeper'],
  nonogramme: ['Nonogramme', 'Nonogram'],
  ratiole: ['Ratiole', 'Ratiole'],
  melimelo: ['Mélimélo', 'Scramble'],
  chromal: ['Chromal', 'Chromal'],
  trace: ['Tracé', 'Trace'],
  dactylo: ['Dactylo', 'Typist'],
  echecs: ['Échecs', 'Chess'],
  pokedle: ['Pokédle', 'Pokédle'],
  atlas: ['Atlas', 'Atlas'],
  tempo: ['Tempo', 'Tempo'],
  ricochet: ['Ricochet', 'Ricochet'],
  rafale: ['Rafale', 'Rapid Fire'],
};
export const nomJeu = (id: string, secours = id): string => JEUX[id]?.[EN ? 1 : 0] ?? secours;

/* ===== Lieux du monde (Atlas) ===== */

const LIEUX: Record<string, string> = {
  Londres: 'London', Édimbourg: 'Edinburgh', Hambourg: 'Hamburg', Barcelone: 'Barcelona', Séville: 'Seville',
  Valence: 'Valencia', Lisbonne: 'Lisbon', Vienne: 'Vienna', Genève: 'Geneva', Bruxelles: 'Brussels',
  Copenhague: 'Copenhagen', Göteborg: 'Gothenburg', Varsovie: 'Warsaw', Cracovie: 'Kraków', Athènes: 'Athens',
  Montréal: 'Montreal', Mexico: 'Mexico City', Séoul: 'Seoul', Singapour: 'Singapore', Dubaï: 'Dubai', 'Le Cap': 'Cape Town',
  'Royaume-Uni': 'United Kingdom', 'Pays-Bas': 'Netherlands', Allemagne: 'Germany', Espagne: 'Spain', Italie: 'Italy',
  Autriche: 'Austria', Suisse: 'Switzerland', Belgique: 'Belgium', Danemark: 'Denmark', Suède: 'Sweden',
  Norvège: 'Norway', Finlande: 'Finland', Pologne: 'Poland', Tchéquie: 'Czechia', Hongrie: 'Hungary', Grèce: 'Greece',
  Irlande: 'Ireland', 'États-Unis': 'United States', Mexique: 'Mexico', Brésil: 'Brazil', Argentine: 'Argentina',
  Chili: 'Chile', Colombie: 'Colombia', Pérou: 'Peru', Japon: 'Japan', 'Corée du Sud': 'South Korea', Taïwan: 'Taiwan',
  Chine: 'China', Thaïlande: 'Thailand', Malaisie: 'Malaysia', Israël: 'Israel', Turquie: 'Turkey',
  'Émirats arabes unis': 'United Arab Emirates', Australie: 'Australia', 'Nouvelle-Zélande': 'New Zealand',
  'Afrique du Sud': 'South Africa',
};
export const nomLieu = (fr: string): string => (EN ? LIEUX[fr] ?? fr : fr);

/* ===== Détail d'une épreuve : « trouvé en 3 essais » → “found in 3 tries” ===== */

const s = (n: string) => (Number(n) > 1 ? 's' : '');
const AIDES: Record<string, string> = { révélation: 'reveal', vérification: 'check' };
const REGLES: [RegExp, (...m: string[]) => string][] = [
  [/^trouvé en (\d+) essais?$/, (n) => `found in ${n} ${Number(n) > 1 ? 'tries' : 'try'}`],
  [/^trouvé \((\d+) erreurs?\)$/, (n) => `found (${n} mistake${s(n)})`],
  [/^trouvé$/, () => 'found'],
  [/^échoué$/, () => 'failed'],
  [/^passé$/, () => 'skipped'],
  [/^résolu \(avec (.+)\)$/, (a) => `solved (with ${a.split(' et ').map((x) => AIDES[x] ?? x).join(' and ')})`],
  [/^résolu$/, () => 'solved'],
  [/^les 10 niveaux réussis$/, () => 'all 10 levels cleared'],
  [/^éliminé au niveau (\d+)$/, (n) => `out at level ${n}`],
  [/^recopié sans faute$/, () => 'copied without a typo'],
  [/^recopié \((\d+) fautes?\)$/, (n) => `copied (${n} typo${s(n)})`],
  [/^grille nettoyée$/, () => 'grid cleared'],
  [/^mine touchée$/, () => 'hit a mine'],
  [/^mat trouvé$/, () => 'checkmate found'],
  [/^(\d+) coupes · écart moyen ([\d.,]+) pts$/, (n, p) => `${n} cuts · average gap ${p} pts`],
  [/^précision ([\d.,]+) %$/, (p) => `${p}% accuracy`],
  [/^(\d+) micro-jeux réussis sur (\d+)$/, (n, t) => `${n} of ${t} micro-games cleared`],
  [/^éliminé au micro-jeu (\d+)$/, (n) => `out at micro-game ${n}`],
  [/^carte indisponible$/, () => 'map unavailable'],
  [/^(.+) \((.+)\) — à (.+)$/, (v, p, km) => `${nomLieu(v)} (${nomLieu(p)}) — ${km.replace(/(\d)\s(?=\d{3})/g, '$1,')} away`],
  [/^(.+) à l’optimum, avec de l’aide$/, (q) => `${quoi(q)} in the fewest moves, with help`],
  [/^(.+) en (\d+) coups, l’optimum$/, (q, n) => `${quoi(q)} in ${n} moves, the fewest possible`],
  [/^(.+) en (\d+) coups, (\d+) de plus que l’optimum \((\d+)\)$/, (q, n, t, o) => `${quoi(q)} in ${n} moves, ${t} more than the best (${o})`],
];
const quoi = (fr: string) => fr.replace(/^résolu$/, 'solved').replace(/^(\d+) cibles enchaînées$/, '$1 targets in a row');

export function nomDetail(fr: string): string {
  // vient aussi des runs des autres : autre chose que du texte casserait la page
  if (typeof fr !== 'string') return '';
  if (!EN) return fr;
  for (const [re, en] of REGLES) {
    const m = re.exec(fr);
    if (m) return en(...m.slice(1));
  }
  return fr;
}

/* ===== Pokémon : la langue est celle du run, pas forcément celle du site ===== */

const POKE: Record<string, string> = {
  Acier: 'Steel', Combat: 'Fighting', Dragon: 'Dragon', Eau: 'Water', Feu: 'Fire', Fée: 'Fairy', Glace: 'Ice',
  Insecte: 'Bug', Normal: 'Normal', Plante: 'Grass', Poison: 'Poison', Psy: 'Psychic', Roche: 'Rock', Sol: 'Ground',
  Spectre: 'Ghost', Ténèbres: 'Dark', Vol: 'Flying', Électrik: 'Electric',
  Blanc: 'White', Bleu: 'Blue', Brun: 'Brown', Gris: 'Gray', Jaune: 'Yellow', Noir: 'Black', Rose: 'Pink',
  Rouge: 'Red', Vert: 'Green', Violet: 'Purple',
  Inconnu: 'Unknown', champs: 'grassland', forêts: 'forest', grottes: 'cave', marécages: 'wetland', mers: 'sea',
  'milieux hostiles': 'rough terrain', montagnes: 'mountain', rares: 'rare', urbains: 'urban',
};
export const motPokemon = (fr: string, langue: Langue = LANGUE): string => (langue === 'en' ? POKE[fr] ?? fr : fr);
