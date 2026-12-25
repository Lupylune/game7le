/**
 * Génère src/data/en/{lexique,definitions}.ts et src/data/en/pokemon.ts : les
 * mots de la version anglaise, avec les mêmes règles que `build-lexique.mjs`.
 *
 *   npm run mots-en
 *
 * Sources (paquets npm, téléchargés au besoin dans /tmp/mots-en) :
 *  - wordlist-english : listes SCOWL classées par fréquence (Kevin Atkinson)
 *  - an-array-of-english-words : toutes les formes admises dans une grille
 *  - subtlex-word-frequencies : fréquences dans les sous-titres (Brysbaert & New)
 *  - wordnet-db : WordNet 3.1 (Princeton), pour les lemmes et les indices
 *  - pokemon : noms anglais (dans l'ordre du Pokédex)
 *
 * Changer une liste de solutions change les tirages anglais passés : comme pour le
 * français, ne régénérer que pour corriger, et relire la différence.
 */
import { execSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ICI = dirname(fileURLToPath(import.meta.url));
const SORTIE = join(ICI, '../src/data/en');
const D = '/tmp/mots-en';
if (!existsSync(`${D}/node_modules/pokemon`)) {
  mkdirSync(D, { recursive: true });
  execSync(
    'npm init -y && npm i wordlist-english@1.2.1 an-array-of-english-words@2 subtlex-word-frequencies@2 wordnet-db@3.1.14 pokemon@3',
    { cwd: D, stdio: 'ignore' },
  );
}
const json = (f) => JSON.parse(readFileSync(`${D}/node_modules/${f}`, 'utf8'));
const wn = (f) => readFileSync(`${D}/node_modules/wordnet-db/dict/${f}`, 'utf8').split('\n').filter((l) => l && l[0] !== ' ');

/** Mots écartés des solutions et des grilles (injures, sexe, violence, drogue) ou trop trompeurs. */
const ECARTES = new Set(readFileSync(join(ICI, 'mots-en-ecartes.txt'), 'utf8').split(/\s+/).filter(Boolean));
/** Mots croisés du quotidien : « MOT|indice », écrits à la main. */
const ecrits = readFileSync(join(ICI, 'mots-en-indices.txt'), 'utf8').split('\n').filter((l) => /^\*?[A-Z]{5}\|/.test(l));
const lis = (rares) => new Map(ecrits.filter((l) => (l[0] === '*') === rares).map((l) => l.replace('*', '').split('|')));
const A_LA_MAIN = lis(false);
const RARES_A_LA_MAIN = lis(true);

/* ---------- Listes ---------- */
// communes aux deux rives de l'Atlantique : ni COLOR ni COLOUR parmi les solutions
const connus = new Set(['10', '20', '35', '40', '50'].flatMap((n) => json(`wordlist-english/english-words-${n}.json`)));
const rang = new Map(json('subtlex-word-frequencies/index.json').map((x) => [x.word.toLowerCase(), x.count]));
const PAR_MILLION = 51;
const freq = (w) => (rang.get(w) ?? 0) / PAR_MILLION;
const toutes = json('an-array-of-english-words/index.json').filter((w) => /^[a-z]+$/.test(w));

/* ---------- WordNet : lemmes, et sens le plus employé ---------- */
const etiquettes = new Map(); // « lemme#catégorie#décalage » → occurrences
for (const l of wn('index.sense')) {
  const [cle, dec, , n] = l.split(' ');
  const [lemme, reste] = cle.split('%');
  if (lemme.length === 5) etiquettes.set(`${lemme}#${reste[0]}#${dec}`, Number(n));
}
const CAT = { noun: '1', verb: '2', adj: '3', adv: '4' };
const gloses = {};
const lemmes = new Set();
const sens = new Map();
for (const cat of Object.keys(CAT)) {
  gloses[cat] = new Map(wn(`data.${cat}`).map((l) => [l.slice(0, 8), l]));
  for (const l of wn(`index.${cat}`)) {
    const c = l.trim().split(' ');
    const mot = c[0];
    if (!/^[a-z]+$/.test(mot)) continue;
    lemmes.add(mot);
    if (mot.length !== 5) continue;
    const n = Number(c[2]);
    c.slice(-n).forEach((dec, i) => {
      const occ = (etiquettes.get(`${mot}#${CAT[cat]}#${dec}`) ?? 0) + (cat === 'adj' ? etiquettes.get(`${mot}#5#${dec}`) ?? 0 : 0);
      const ligne = gloses[cat].get(dec);
      // nom propre (WordNet garde sa majuscule dans les données)
      if (new RegExp(` ${mot[0].toUpperCase()}${mot.slice(1)} \\d`).test(ligne)) return;
      if (!sens.has(mot)) sens.set(mot, []);
      sens.get(mot).push({ occ, i, cat, glose: ligne.split(' | ')[1] ?? '' });
    });
  }
}

function indice(mot) {
  const liste = (sens.get(mot) ?? []).sort((a, b) => b.occ - a.occ || a.i - b.i);
  const racine = mot.slice(0, 4);
  for (const { glose } of liste.slice(0, 1)) {
    let t = glose.replace(/; "[\s\S]*$/, '').replace(/^\s*\([^)]*\)\s*/, '').replace(/\s*\([^)]*\)/g, '').trim();
    t = t.split(/;| -- /)[0].trim();
    if (t.length > 95) t = t.split(', ').reduce((a, b) => (a.length + b.length < 90 ? `${a}, ${b}` : a));
    if (t.length < 9 || t.length > 95) continue;
    if (new RegExp(`\\b${racine}`, 'i').test(t)) continue; // l'indice donnerait la réponse
    return t[0].toUpperCase() + t.slice(1);
  }
  return null;
}

/* ---------- Tri ---------- */
const haut = (l) => [...new Set(l)].map((w) => w.toUpperCase()).filter((w) => !ECARTES.has(w)).sort();
const taille = (n) => [...connus].filter((w) => /^[a-z]+$/.test(w) && w.length === n);
const SOL5 = haut(taille(5).filter((w) => freq(w) >= 8));
const lemmeCourant = (n) => haut(taille(n).filter((w) => freq(w) >= 5 && lemmes.has(w) && !/(ed|ing|s)$/.test(w.replace(/ss$/, ''))));
const SOL6 = lemmeCourant(6);
const SOL8 = lemmeCourant(8);
// 8 lettres : le dictionnaire de Scrabble pèserait 350 Ko, SCOWL suffit
const scowl8 = ['english', 'american', 'british'].flatMap((l) => ['10', '20', '35', '40', '50', '55', '60', '70'].flatMap((n) => json(`wordlist-english/${l}-words-${n}.json`)));
const dico = (n, sol) => [...new Set([...(n === 8 ? scowl8.filter((w) => /^[a-z]+$/.test(w)) : toutes).filter((w) => w.length === n).map((w) => w.toUpperCase()), ...sol])].sort();

// Quotidien : les mots dont l'indice est écrit à la main. Défi : des mots plus rares, définis par WordNet.
const defs = new Map(A_LA_MAIN);
const CROISES5 = [...A_LA_MAIN.keys()].sort();
const CROISES5_RARE = haut(
  taille(5).filter((w) => lemmes.has(w) && freq(w) < 25 && freq(w) >= 0.6 && !defs.has(w.toUpperCase())),
).filter((w) => {
  const d = RARES_A_LA_MAIN.get(w) ?? indice(w.toLowerCase());
  if (d) defs.set(w, d);
  return d != null;
});

const noms = json('pokemon/data/en.json').slice(0, 1025);

/* ---------- Écriture ---------- */
const pack = (a) => `'${a.join(' ')}'.split(' ')`;
const TETE = `/**
 * Mots de la version anglaise : SCOWL, WordNet 3.1 (Princeton University) et SUBTLEX-US.
 * NE PAS ÉDITER À LA MAIN — régénérer avec : npm run mots-en
 */
`;
mkdirSync(SORTIE, { recursive: true });
writeFileSync(
  join(SORTIE, 'lexique.ts'),
  `${TETE}
export const DICO5: string[] = ${pack(dico(5, SOL5))};
export const SOL5: string[] = ${pack(SOL5)};
export const CROISES5: string[] = ${pack(CROISES5)};
export const CROISES5_RARE: string[] = ${pack(CROISES5_RARE)};
export const DICO6: string[] = ${pack(dico(6, SOL6))};
export const SOL6: string[] = ${pack(SOL6)};
export const DICO8: string[] = ${pack(dico(8, SOL8))};
export const SOL8: string[] = ${pack(SOL8)};
`,
);
writeFileSync(
  join(SORTIE, 'definitions.ts'),
  `${TETE}
const RAW = ${JSON.stringify([...CROISES5, ...CROISES5_RARE].sort().map((w) => `${w}|${defs.get(w)}`).join('\n'))};

export const DEFS5: Map<string, string> = new Map(RAW.split('\\n').map((l) => l.split('|') as [string, string]));
`,
);
writeFileSync(
  join(SORTIE, 'pokemon.ts'),
  `/** Noms anglais des Pokémon, dans l'ordre du Pokédex (nº 1 à ${noms.length}). Généré par npm run mots-en. */
export const NOMS_POKEMON: string[] = ${JSON.stringify(noms.join('|'))}.split('|');
`,
);
console.log({ SOL5: SOL5.length, SOL6: SOL6.length, SOL8: SOL8.length, CROISES5: CROISES5.length, RARE: CROISES5_RARE.length, noms: noms.length });
