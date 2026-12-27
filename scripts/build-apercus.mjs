/**
 * Filme les aperçus animés de la page « Comment jouer » : un par mini-jeu, dans
 * public/apercus/<id>.webp, plus une image fixe <id>-fixe.webp (tant qu'on
 * n'a pas lancé le film).
 *
 * C'est le vrai jeu qui est filmé, en entraînement, sur une graine choisie : la
 * solution se recalcule avec les générateurs du site, et une souris la joue.
 * Seul Atlas est une maquette : ses images viennent d'un tiers. Les sprites du
 * Pokédle sont remplacés par le nom.
 *
 *   npm run preview                       # port 4183
 *   node scripts/build-apercus.mjs [ids…]
 *
 * `LANGUE=en` filme les seuls jeux où l'on lit des mots, en <id>-en.webp (la liste
 * est celle de `components/Apercu.tsx`).
 *
 * Demande ffmpeg. `POLICES=<dossier @fontsource>` sert les polices sans réseau.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import { build } from 'rolldown';
import { resout } from './rafale-solution.mjs';

const RACINE = fileURLToPath(new URL('..', import.meta.url));
const SORTIE = join(RACINE, 'public/apercus');
const SITE = 'http://localhost:4183';
const [L, H] = [480, 360]; // l'image fixe, dans la page
const NET = 2; // le film s'ouvre en grand : deux fois plus de points
const LANGUE = process.env.LANGUE === 'en' ? 'en' : 'fr';
const AVEC_TEXTE = ['lemot', 'croises', 'melimelo', 'chromal', 'dactylo', 'pokedle', 'ratiole', 'atlas', 'rafale'];
const FOND = '#15222d';
const TENUE_S = 1.8; // dernière image, avant de reprendre au début
const tmp = mkdtempSync(join(tmpdir(), 'apercus-'));
mkdirSync(SORTIE, { recursive: true });

/* ===== Les générateurs du site ===== */

// Fonctions internes de quelques jeux, exportées pour ce seul paquet
const EN_PLUS = {
  'Demineur.tsx': 'caseDepart, placeMines, voisinsDe',
  'Ratiole.tsx': 'makeShape as formeRatiole, clip, aireForme',
  'Trace.tsx': 'makeShape as formeTrace, FORMES',
};
const entree = join(tmp, 'entree.ts');
const de = (f) => JSON.stringify(join(RACINE, 'src', f));
writeFileSync(
  entree,
  `export { seededRng, pick } from ${de('lib/rng.ts')};
export { chargeMots, mots } from ${de('lib/mots.ts')};
export { genCroise } from ${de('lib/croisesgen.ts')};
export { generate as genPaire } from ${de('games/Paire.tsx')};
export { generate as genSudoku } from ${de('games/Sudoku.tsx')};
export { generate as genReines } from ${de('games/Reines.tsx')};
export { generate as genNono } from ${de('games/Nonogramme.tsx')};
export { genRicochet } from ${de('lib/ricochet.ts')};
export { genRafale } from ${de('games/rafale/microjeux.ts')};
export { PUZZLES } from ${de('data/echecs.ts')};
export { pokemons } from ${de('lib/pokemons.ts')};
export * from ${de('games/Demineur.tsx')};
export * from ${de('games/Ratiole.tsx')};
export * from ${de('games/Trace.tsx')};`,
);
// à côté des modules : le paquet garde react et supabase en import
const paquet = join(RACINE, 'node_modules/.apercus.mjs');
await build({
  input: entree,
  platform: 'node',
  logLevel: 'silent',
  external: [/^react/, /supabase-js/],
  transform: { define: { 'import.meta.env': '{}' } },
  plugins: [
    {
      name: 'exporte',
      transform(code, id) {
        const f = Object.keys(EN_PLUS).find((n) => id.endsWith(`games/${n}`));
        return f ? `${code}\nexport { ${EN_PLUS[f]} };` : null;
      },
    },
  ],
  output: { file: paquet, codeSplitting: false },
});
globalThis.window ??= Object.assign(new EventTarget(), { location: new URL('http://localhost/') });
globalThis.document ??= {};
globalThis.localStorage ??= { getItem: (k) => (k === 'game7le:langue' ? 'fr' : null), setItem() {} }; // consignes de Rafale : lues en français
const S = await import(pathToFileURL(paquet));
await S.chargeMots(LANGUE);
const M = { ...S.mots(LANGUE), POKEMONS: S.pokemons(false, LANGUE) };
rmSync(paquet);

/** Première graine qui convient, et ce que `lit` en a tiré. */
function cherche(id, lit) {
  for (let nonce = 1; nonce < 4000; nonce++) {
    const x = lit(S.seededRng(`entrainement:${id}:${nonce}`));
    if (x) return [nonce, x];
  }
  throw new Error(`aucune graine pour ${id}`);
}

/* ===== Gestes ===== */

const dort = (ms) => new Promise((r) => setTimeout(r, ms));
let page;
const milieu = async (sel, n = 0) => {
  const b = await page.locator(sel).nth(n).boundingBox();
  return [b.x + b.width / 2, b.y + b.height / 2];
};
let ici = [480, 800];
async function va([x, y], ms = 90) {
  const n = Math.max(1, Math.round(ms / 18));
  const [a, b] = ici;
  for (let i = 1; i <= n; i++) {
    const t = i / n;
    const e = t * t * (3 - 2 * t);
    await page.mouse.move(a + (x - a) * e, b + (y - b) * e);
    await dort(9);
  }
  ici = [x, y];
}
async function clique(sel, n = 0, { ms = 90, fois = 1 } = {}) {
  await va(await milieu(sel, n), ms);
  for (let k = 0; k < fois; k++) {
    await page.mouse.down();
    await dort(30);
    await page.mouse.up();
    await dort(60);
  }
}
async function glisse(pts, pas = 14) {
  await va(pts[0], 200);
  await page.mouse.down();
  for (const p of pts.slice(1)) {
    await page.mouse.move(...p);
    ici = p;
    await dort(pas);
  }
  await page.mouse.up();
}
const tape = async (texte, ms) => {
  for (const c of texte) {
    await page.keyboard.press(c === ' ' ? 'Space' : c);
    await dort(ms);
  }
};

/* ===== Un scénario par jeu : graine, cadre à filmer, partie ===== */

const compte = (essai, sol) => {
  const r = Array(5).fill(0);
  const reste = [...sol];
  [...essai].forEach((c, i) => c === sol[i] && ((r[i] = 2), (reste[i] = '')));
  [...essai].forEach((c, i) => {
    const k = reste.indexOf(c);
    if (!r[i] && k >= 0) ((r[i] = 1), (reste[k] = ''));
  });
  return r.join('');
};

const JEUX = {
  lemot: {
    cadre: '.wordy-board',
    graine: () =>
      cherche('lemot', (rng) => {
        const mot = S.pick(rng, M.SOL5);
        const essais = [LANGUE === 'en' ? 'CRANE' : 'CARTE'];
        while (essais.at(-1) !== mot && essais.length < 6)
          essais.push(
            M.SOL5.filter((m) => !essais.includes(m) && essais.every((e) => compte(e, m) === compte(e, mot)))[0],
          );
        return essais.length === 4 && essais[3] === mot && new Set(mot).size === 5 && essais;
      }),
    async joue(essais) {
      for (const e of essais) {
        await tape(e.toLowerCase(), 130);
        await dort(150);
        await page.keyboard.press('Enter');
        await dort(1150);
      }
    },
  },
  croises: {
    cadre: '.cw-grid',
    fixe: 0.46, // hors de la vague d'un mot trouvé
    graine: () => cherche('croises', (rng) => ((g) => g?.grille.join('').split('#').length <= 6 && g)(S.genCroise(rng, false, LANGUE))),
    async joue(p) {
      const lettres = p.grille.join('');
      const cases = page.locator('.cw-grid > *');
      for (let i = 0; i < 25; i++) {
        if (lettres[i] === '#' || (await cases.nth(i).innerText()).trim()) continue;
        await clique('.cw-grid > *', i, { ms: 110 });
        await page.keyboard.press(lettres[i].toLowerCase());
        await dort(190);
      }
    },
  },
  paire: {
    cadre: '.paire-grid',
    graine: () => cherche('paire', (rng) => ((p) => p.givens.size >= 10 && p.givens.size <= 13 && p)(S.genPaire(rng))),
    async joue({ sol, givens }) {
      for (let i = 0; i < 36; i++) if (!givens.has(i)) await clique('.paire-grid > .cell', i, { fois: sol[i] + 1, ms: 60 });
    },
  },
  sudoku: {
    cadre: '.sudoku-grid',
    graine: () => cherche('sudoku', (rng) => S.genSudoku(rng)),
    async joue({ sol, puzzle }) {
      for (let i = 0; i < sol.length; i++) {
        if (puzzle[i]) continue;
        await clique('.sudoku-grid > .cell', i);
        await dort(70);
        await page.keyboard.press(String(sol[i]));
        await dort(150);
      }
    },
  },
  reines: {
    cadre: '.queens-grid',
    graine: () => cherche('reines', (rng) => S.genReines(rng)),
    async joue({ N, regions, sol }) {
      const mis = new Set();
      for (const q of [...sol].sort((a, b) => regions[a] - regions[b])) {
        await clique('.queens-grid > .cell', q, { ms: 260 });
        await dort(300);
        if (mis.size && q === [...sol].sort((a, b) => regions[a] - regions[b]).at(-1)) break;
        // une reine barre sa ligne, sa colonne et ses voisines : on en marque quelques-unes
        const [r, c] = [Math.floor(q / N), q % N];
        const exclues = [...regions.keys()].filter((i) => {
          const [y, x] = [Math.floor(i / N), i % N];
          return i !== q && !sol.has(i) && !mis.has(i) && Math.abs(y - r) <= 1 && Math.abs(x - c) <= 1;
        });
        for (const i of exclues.slice(0, 3)) {
          mis.add(i);
          await clique('.queens-grid > .cell', i, { fois: 2, ms: 70 });
        }
      }
    },
  },
  demineur: {
    cadre: '.ms-grid',
    graine: () =>
      cherche('demineur', (rng) => {
        const depart = S.caseDepart(rng, 12);
        const mines = S.placeMines(rng, 12, 20, depart);
        // coups nécessaires une fois les vides ouverts d'un seul clic
        const V = S.voisinsDe(12);
        const vide = (i) => !mines[i] && !V[i].some((v) => mines[v]);
        const seules = mines.filter((m, i) => !m && !vide(i) && !V[i].some(vide)).length;
        return seules <= 14 && { depart, mines, V };
      }),
    async joue({ depart, mines, V }) {
      await dort(400);
      await clique('.ms-grid > .cell', depart, { ms: 400 });
      await dort(500);
      let pres = depart;
      let drapeaux = 0;
      for (;;) {
        const ouvertes = await page.$$eval('.ms-grid > .cell', (cs) => cs.map((c) => c.classList.contains('open')));
        const loin = (i) => Math.hypot((i % 12) - (pres % 12), Math.floor(i / 12) - Math.floor(pres / 12));
        const bord = [...ouvertes.keys()]
          .filter((i) => !ouvertes[i] && !mines[i])
          .sort((a, b) => V[b].some((v) => ouvertes[v]) - V[a].some((v) => ouvertes[v]) || loin(a) - loin(b));
        if (!bord.length) break;
        const mine = V[bord[0]].find((v) => mines[v] && V[v].some((w) => ouvertes[w]));
        if (drapeaux < 6 && mine != null && !(await page.locator('.ms-grid > .cell').nth(mine).locator('svg, span').count())) {
          await va(await milieu('.ms-grid > .cell', mine), 160);
          await page.mouse.click(...ici, { button: 'right' });
          drapeaux++;
          await dort(170);
        }
        await clique('.ms-grid > .cell', bord[0], { ms: 160 });
        await dort(90);
        pres = bord[0];
      }
    },
  },
  nonogramme: {
    cadre: '.nono-wrap',
    graine: () => cherche('nonogramme', (rng) => S.genNono(rng)),
    async joue({ N, pattern }) {
      for (let r = 0; r < N; r++) {
        let suite = [];
        for (let c = 0; c <= N; c++) {
          if (c < N && pattern[r * N + c]) suite.push(r * N + c);
          else if (suite.length) {
            const pts = [];
            for (const i of suite) pts.push(await milieu('.nono-grid > .cell', i));
            await glisse(pts, 70);
            suite = [];
          }
        }
      }
    },
  },
  ratiole: {
    cadre: '.ratio-target, .draw-svg',
    graine: () =>
      cherche('ratiole', (rng) => {
        const f = [0, 1, 2].map(() => S.formeRatiole(rng));
        return new Set(f.map((x) => `${x.outer.length}|${x.holes.length}`)).size === 3 && f;
      }),
    async joue(formes) {
      const b = await page.locator('.draw-svg').boundingBox();
      for (const [k, { outer, holes, target }] of formes.entries()) {
        await dort(700);
        const ang = [1.35, 0.35, 1.9][k];
        const n = [Math.sin(ang), -Math.cos(ang)];
        const part = (d) => {
          const a = S.aireForme(S.clip(outer, n, d), holes.map((h) => S.clip(h, n, d)));
          return a / S.aireForme(outer, holes);
        };
        let [bas, haut] = [-600, 600];
        for (let i = 0; i < 50; i++) {
          const m = (bas + haut) / 2;
          if (part(m) > target) bas = m;
          else haut = m;
        }
        // la droite n·p = d, vue du centre de la feuille
        const d = bas - (170 * n[0] + 150 * n[1]);
        const c = [170 + n[0] * d, 150 + n[1] * d];
        const ecran = (t) => [
          b.x + ((c[0] + Math.cos(ang) * t) / 340) * b.width,
          b.y + ((c[1] + Math.sin(ang) * t) / 300) * b.height,
        ];
        const long = 138;
        await glisse(Array.from({ length: 26 }, (_, i) => ecran(-long + (2 * long * i) / 25)), 16);
        await dort(1250);
      }
    },
  },
  melimelo: {
    cadre: '.meli-reveal, .meli-input',
    graine: () => cherche('melimelo', (rng) => S.pick(rng, M.SOL6)),
    async joue(mot) {
      await page.waitForSelector('.meli-input:not(:disabled)');
      await dort(700);
      await tape(mot.toLowerCase(), 170);
      await dort(450);
      await page.keyboard.press('Enter');
    },
  },
  chromal: {
    cadre: '.chromal-level, .chromal-grid',
    graine: () => [7, true],
    async joue() {
      for (let k = 0; k < 10; k++) {
        await dort(330);
        const i = await page.$$eval('.chromal-grid button', (bs) => {
          const c = bs.map((b) => b.style.background);
          return c.findIndex((x) => c.filter((y) => y === x).length === 1);
        });
        await clique('.chromal-grid button', i, { ms: 280 });
      }
    },
  },
  trace: {
    cadre: '.draw-svg',
    graine: () => cherche('trace', (rng) => ((nom) => nom === 'etoile' && S.formeTrace(nom))(S.pick(rng, S.FORMES))),
    async joue(pts) {
      const b = await page.locator('.draw-svg').boundingBox();
      await page.waitForSelector(LANGUE === 'en' ? 'text=Your turn to draw' : 'text=À vous de dessiner');
      await dort(250);
      const main = (i) => [Math.sin(i / 9) * 2.4, Math.cos(i / 7) * 2.4]; // un trait de la main
      const suite = [...pts, pts[0]].filter((_, i) => i % 3 === 0);
      await glisse(
        suite.map(([x, y], i) => [b.x + ((x + main(i)[0]) / 340) * b.width, b.y + ((y + main(i)[1]) / 320) * b.height]),
        18,
      );
    },
  },
  dactylo: {
    cadre: '.dactylo-phrase',
    graine: () =>
      cherche('dactylo', (rng) => {
        const mots = Array.from({ length: 12 }, (_, i) => S.pick(rng, i % 2 ? M.SOL6 : M.SOL5).toLowerCase());
        return mots.join(' ');
      }),
    joue: (phrase) => tape(phrase, 62),
  },
  echecs: {
    cadre: '.chess-board',
    graine: () =>
      cherche('echecs', (rng) => ((p) => p.coups.length === 4 && p.fen.split(' ')[1] === 'b' && p)(S.PUZZLES[Math.floor(rng() * S.PUZZLES.length)])),
    async joue({ coups }) {
      await dort(1700);
      const case_ = (c) => milieu(`.chess-sq[data-i="${(8 - c[1]) * 8 + c.charCodeAt(0) - 97}"]`);
      for (const k of [1, 3]) {
        const [a, z] = [await case_(coups[k].slice(0, 2)), await case_(coups[k].slice(2, 4))];
        await va(a, 450);
        await glisse(Array.from({ length: 24 }, (_, i) => [a[0] + ((z[0] - a[0]) * i) / 23, a[1] + ((z[1] - a[1]) * i) / 23]), 20);
        await dort(1600);
      }
    },
  },
  pokedle: {
    cadre: '.pokedle-board',
    hauteur: 0.75, // le tableau grandit : on réserve sa place, et celle de la saisie
    graine: () =>
      cherche('pokedle', (rng) => {
        const p = S.pick(rng, M.POKEMONS);
        const [a, b] = [1, 58].map((n) => M.POKEMONS.find((x) => x.num === n));
        return p.type1 === b.type1 && p.nom.length < 9 && p !== a && p !== b && [a.nom, b.nom, p.nom];
      }),
    async joue(noms) {
      for (const n of noms) {
        await page.locator('.pokedle-input').focus();
        const debut = n.normalize('NFD').replace(/[^a-zA-Z]/g, '').toLowerCase();
        await tape(debut.slice(0, 4), 150);
        await dort(350);
        await clique(`.pokedle-sugg:has-text("${n}")`, 0, { ms: 250 });
        await dort(2300);
      }
    },
  },
  ricochet: {
    cadre: '.ric-plateau',
    graine: () => cherche('ricochet', (rng) => ((e) => e.manches[0].optimal === 6 && e)(S.genRicochet(rng))),
    async joue({ manches }) {
      let robot = -1;
      await dort(600);
      for (const c of manches[0].solution) {
        if (c.robot !== robot) await clique('.ric-robot', c.robot, { ms: 350 });
        robot = c.robot;
        await dort(280);
        const b = await page.locator(`.ric-coup[aria-label="Déplacer vers ${c.dir}"] rect`).first().boundingBox();
        await va([b.x + b.width / 2, b.y + b.height / 2], 300);
        await page.mouse.click(...ici);
        await dort(480);
      }
    },
  },
  rafale: {
    cadre: '.raf-scene',
    fixe: 0.42,
    leger: true,
    // les plus parlants d'abord : la graine dont les premiers gestes sont variés
    graine: () => {
      const gen = (n) => () => S.genRafale(S.seededRng(`entrainement:rafale:${n}`));
      for (let n = 1; ; n++) {
        const mots = gen(n)().map((m) => m.micro.mot);
        if (mots[0] !== 'Sautez !' || !['Tapez la taupe !', 'Coupez !'].includes(mots[1]) || !mots.includes('Tournez !')) continue;
        return [n, gen(n)().map((_, i) => resout(gen(n), i, 700))];
      }
    },
    async joue(parties) {
      for (const [i, gestes] of parties.entries()) {
        await page.waitForFunction(
          (n) => document.querySelector('.raf-scene.jeu') && document.querySelector('.raf-compte').textContent.startsWith(`${n} `),
          i + 1,
        );
        const t0 = performance.now();
        const b = await page.locator('.raf-scene canvas').boundingBox();
        for (const [g, x, y, t] of gestes) {
          const ou = [b.x + (x * b.width) / 160, b.y + (y * b.height) / 110];
          const reste = () => t - (performance.now() - t0);
          if (g === 'bas') await va(ou, Math.max(0, Math.min(300, reste() - 60)));
          await dort(Math.max(0, reste()));
          if (g === 'bas') await page.mouse.down();
          else if (g === 'haut') await page.mouse.up();
          else await page.mouse.move(...(ici = ou));
        }
      }
    },
  },
  atlas: { maquette: true },
};

/* ===== Atlas : maquette ===== */

const MONDE = [
  '...........##.#.#......########................#......####.....##.......',
  '...........##..#####....######................#..#################......',
  '.#################..##..####..........#####..###########################',
  '.###############.........#..........###################################.',
  '...#...#########...###...............#..########################...#....',
  '........##########.####..........##.############################...#....',
  '..........############.#...........#############################........',
  '.........#############.............######..####################.........',
  '.........###########.............##....######.###############...........',
  '..........#########................##.....##################.###........',
  '............######...............#####.#####################............',
  '............###...#.............#############..#############............',
  '.............##...#.............###############..#########..............',
  '..............###...............###########.##....##..###...............',
  '.................#..............############......#....##...............',
  '..................####..........#############......#...#................',
  '...................#####.............########.............#.............',
  '..................#######............#######...........#.##.............',
  '..................#########..........######.............#......##.......',
  '...................#########..........#####......................#......',
  '...................########...........#####...................#.#.......',
  '....................#######..........######.#...............#####......#',
  '.....................#####............####..#.............########......',
  '....................#####.............####................########......',
  '....................####...............##..................#######......',
  '....................###.........................................##......',
  '....................##..................................................',
  '....................##...............................................#..',
  '...................##...................................................',
  '....................#...................................................',
];

function maquetteAtlas([monde, ville]) {
  const [W, H] = [240, 180];
  document.body.innerHTML = '<canvas width="240" height="180" style="width:480px;height:360px;image-rendering:pixelated;display:block"></canvas>';
  const c = document.querySelector('canvas').getContext('2d');
  const px = (x, y, l, h, t) => ((c.fillStyle = t), c.fillRect(Math.round(x), Math.round(y), l, h));
  // une ruelle en bord de mer, assez large pour tourner la tête
  const LARGE = 420;
  const maisons = Array.from({ length: 13 }, (_, i) => ({
    x: i * 33 + (i % 3) * 3, l: 27 + ((i * 7) % 9), h: 44 + ((i * 29) % 34), mur: ['#efe3c8', '#e8b98a', '#d9d2c4', '#e9c46a', '#cf8f7a'][(i * 3) % 5],
  })).filter((_, i) => i !== 5 && i !== 6);
  function rue(o) {
    ['#6fa8d8', '#86b9e0', '#a5cdea', '#c9e2f0'].forEach((t, i) => px(0, i * 24, W, 24, t));
    for (let k = 0; k < 7; k++) {
      const x = ((k * 71 - o * 0.4) % 460 + 460) % 460 - 60;
      px(x, 14 + ((k * 17) % 34), 34, 5, '#eef6fa');
      px(x + 7, 10 + ((k * 17) % 34), 18, 5, '#eef6fa');
    }
    px(0, 92, W, 30, '#3f7ea6');
    for (let k = 0; k < 14; k++) px(((k * 43 - o) % LARGE + LARGE) % LARGE, 95 + ((k * 5) % 18), 9, 1, '#8fc0da');
    for (const m of maisons)
      for (const d of [-LARGE, 0, LARGE]) {
        const x = m.x - o + d;
        if (x < -50 || x > W) continue;
        const y = 122 - m.h;
        px(x, y, m.l, m.h, m.mur);
        px(x + m.l - 4, y, 4, m.h, '#00000022');
        px(x - 2, y - 5, m.l + 4, 6, '#b5553c');
        px(x - 2, y, m.l + 4, 1, '#7c3526');
        for (let f = 0; f < Math.floor((m.h - 14) / 15); f++)
          for (const u of [5, m.l - 13]) {
            px(x + u - 1, y + 7 + f * 15, 9, 10, '#fff8e6');
            px(x + u, y + 8 + f * 15, 7, 8, '#35566b');
          }
        px(x + m.l / 2 - 4, 109, 8, 13, '#5b3a2a');
      }
    px(0, 122, W, 7, '#cfc6b4');
    px(0, 129, W, 51, '#6d6f78');
    for (let k = 0; k < 12; k++) px(((k * 42 - o * 1.5) % 504 + 504) % 504 - 30, 152, 20, 3, '#e8e2d2');
  }
  const cadre = (x, y, k) => {
    px(x - 3, y - 3, 72 * k + 6, 30 * k + 6, '#5e3520');
    px(x - 2, y - 2, 72 * k + 4, 30 * k + 4, '#1b1016');
    px(x, y, 72 * k, 30 * k, '#8fc7dd');
    monde.forEach((l, j) => [...l].forEach((p, i) => p === '#' && px(x + i * k, y + j * k, k, k, j < 3 || (i + j) % 7 ? '#7fa565' : '#8db472')));
  };
  const lieu = (lon, lat, x, y, k) => [x + ((lon + 170) / 350) * 72 * k, y + ((78 - lat) / 134) * 30 * k];
  const pin = ([x, y], t, dy = 0) => {
    px(x - 3, y - 12 - dy, 7, 7, '#1b1016');
    px(x - 2, y - 11 - dy, 5, 5, t);
    px(x - 1, y - 6 - dy, 3, 3, '#1b1016');
    px(x, y - 5 - dy, 1, 5, '#1b1016');
  };
  const fleche = (x, y) =>
    ['#......', '##.....', '#o#....', '#oo#...', '#ooo#..', '#oooo#.', '#oo####', '#o#o#..', '##.#o#.', '#...##.'].forEach((l, j) =>
      [...l].forEach((p, i) => p !== '.' && px(x + i, y + j, 1, 1, p === '#' ? '#1b1016' : '#fffbe8')));
  const texte = (s, x, y, t = '#fffbe8') => {
    c.font = '8px "Press Start 2P", monospace';
    c.textAlign = 'center';
    c.fillStyle = t;
    c.fillText(s, x, y);
  };
  const [VRAI, MIEN] = [[-9.1, 38.7], [28.9, 41]];
  const doux = (t) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t));
  /** L'image à `s` secondes. */
  window.dessine = (s) => {
    if (s < 6) {
      const o = doux((s - 0.6) / 1.5) * 95 - doux((s - 2.3) / 1.5) * 40;
      rue(o);
      const g = doux((s - 3.7) / 0.4);
      const k = g > 0.5 ? 2 : 1;
      const [x, y] = [W - 72 * k - 8, H - 30 * k - 8];
      cadre(x, y, k);
      const v = lieu(...MIEN, x, y, k);
      const pose = s - 5;
      if (pose > 0) pin(v, '#e2574c', Math.max(0, 14 - pose * 90));
      const [ax, ay] = [120 + doux((s - 0.6) / 1.5) * -40 + doux((s - 2.3) / 1.5) * 30, 80];
      const m = doux((s - 3.9) / 0.8);
      fleche(ax + (v[0] - ax) * m, ay + (v[1] - ay) * m);
    } else {
      px(0, 0, W, H, '#15222d');
      const [x, y, k] = [12, 40, 3];
      cadre(x, y, k);
      const [a, b] = [lieu(...MIEN, x, y, k), lieu(...VRAI, x, y, k)];
      const t = doux((s - 6.4) / 0.9);
      const n = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (let i = 0; i < n * t; i++) if (i % 4 < 2) px(a[0] + ((b[0] - a[0]) * i) / n, a[1] + ((b[1] - a[1]) * i) / n, 2, 2, '#1b1016');
      pin(a, '#e2574c');
      if (t === 1) {
        pin(b, '#6fbf73', Math.max(0, 14 - (s - 7.3) * 90));
        const [f, g] = [VRAI, MIEN].map(([lo, la]) => [(lo * Math.PI) / 180, (la * Math.PI) / 180]);
        const km = 6371 * Math.acos(Math.sin(f[1]) * Math.sin(g[1]) + Math.cos(f[1]) * Math.cos(g[1]) * Math.cos(f[0] - g[0]));
        texte(ville, W / 2, 24);
        texte(`${Math.round(km / 10) * 10} KM`, W / 2, 158, '#f4c84a');
      }
    }
  };
}

/* ===== Prise de vue ===== */

const nav = await chromium.launch();

async function contexte(densite = 1) {
  const ctx = await nav.newContext({ viewport: { width: 960, height: 960 }, deviceScaleFactor: densite });
  if (process.env.POLICES) {
    const F = { 'Pixelify Sans': ['pixelify-sans', 600], 'IBM Plex Mono': ['ibm-plex-mono', 500], 'Press Start 2P': ['press-start-2p', 400], Silkscreen: ['silkscreen', 400] };
    const css = Object.entries(F)
      .map(([n, [f, g]]) => {
        const p = join(process.env.POLICES, f, `files/${f}-latin-${g}-normal.woff2`);
        const chiffres = n === 'Silkscreen' ? 'unicode-range:U+30-39;' : '';
        return existsSync(p) ? `@font-face{font-family:'${n}';${chiffres}src:url(data:font/woff2;base64,${readFileSync(p, 'base64')})}` : '';
      })
      .join('');
    await ctx.route(/fonts\.googleapis\.com/, (r) => r.fulfill({ contentType: 'text/css', body: css }));
  }
  return ctx;
}

const HABILLAGE = `
  .scene, .top-bar, .phare, .run-header, .game-actions, .kb, .numpad, .version-perimee { visibility: hidden !important; }
  .game-area { --jeu-l: 620px !important; --jeu-h: 520px !important; }
  .cw-wrap > :not(.cw-grid, input), .ric-consigne, .game-area:has(.chess-board) > p { visibility: hidden !important; }
  .dactylo-phrase { width: 380px !important; }
  html, body { background: ${FOND} !important; }
  .page-entree > * { animation: none !important; }
  #souris { position: fixed; z-index: 9999; left: 0; top: 0; pointer-events: none; image-rendering: pixelated; }`;

/** Une souris dessinée : les captures n'en montrent pas. */
function souris() {
  const m = ['#......', '##.....', '#o#....', '#oo#...', '#ooo#..', '#oooo#.', '#oo####', '#o#o#..', '##.#o#.', '#...##.'];
  const r = m.flatMap((l, y) => [...l].map((p, x) => (p === '.' ? '' : `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${p === '#' ? '#1b1016' : '#fffbe8'}"/>`))).join('');
  const d = document.createElement('div');
  d.id = 'souris';
  d.innerHTML = `<svg viewBox="0 0 7 10" width="24" height="34" style="display:block;max-width:none">${r}</svg>`;
  d.style.transform = 'translate(-100px,-100px)';
  document.body.append(d);
  addEventListener('pointermove', (e) => (d.style.transform = `translate(${e.clientX}px,${e.clientY}px)`), true);
}

async function filmeJeu(id, j) {
  const [nonce, donnees] = j.graine();
  const ctx = await contexte();
  page = await ctx.newPage();
  page.on('pageerror', (e) => console.error(id, e.message));
  await page.addInitScript((l) => localStorage.setItem('game7le:langue', l), LANGUE);
  await page.addInitScript((n) => {
    localStorage.setItem('game7le:settings', JSON.stringify({ pseudo: 'Aperçu', son: false }));
    Math.random = () => (n + 0.5) / 1e9; // la graine de l'entraînement
    // la plupart des jeux rendent la main 400 ms après le dernier coup : le temps de le voir
    const attend = window.setTimeout;
    window.setTimeout = (f, ms, ...a) => attend(f, ms === 400 ? 1300 : ms, ...a);
  }, nonce);
  if (id === 'pokedle')
    await page.addInitScript(() => {
      const nomme = () =>
        document.querySelectorAll('img.pokedle-sprite, img.pokedle-sugg-sprite').forEach((i) => {
          const s = document.createElement('span');
          s.textContent = i.classList.contains('pokedle-sprite') ? i.alt : '';
          s.style.cssText = 'font-size:11px;font-weight:700;color:#2a1d10';
          i.style.display = 'none';
          if (!i.nextSibling?.dataset?.nom) ((s.dataset.nom = '1'), i.after(s));
        });
      new MutationObserver(nomme).observe(document, { childList: true, subtree: true });
    });
  await page.goto(`${SITE}/entrainement/${id}`);
  await page.addStyleTag({ content: HABILLAGE });
  await page.evaluate(souris);
  await page.evaluate(() => document.fonts.ready);
  ici = [480, 800];
  await page.mouse.move(...ici);
  await page.waitForSelector('.game-area', { timeout: 9000 });
  const boites = await page.$$eval(j.cadre, (es) => es.map((e) => e.getBoundingClientRect().toJSON()));
  let x0 = Math.min(...boites.map((b) => b.left)) - 12;
  let y0 = Math.min(...boites.map((b) => b.top)) - 12;
  let l = Math.max(...boites.map((b) => b.right)) + 12 - x0;
  let h = j.hauteur ? l * j.hauteur : Math.max(...boites.map((b) => b.bottom)) + 12 - y0;
  if (l / h < L / H) ((x0 -= ((h * L) / H - l) / 2), (l = (h * L) / H));
  else ((y0 -= j.hauteur ? 0 : ((l * H) / L - h) / 2), (h = (l * H) / L));
  const clip = { x: x0, y: y0, width: l, height: h, scale: Math.max(1, (L * NET) / l) };

  const cdp = await ctx.newCDPSession(page);
  const images = [];
  const t0 = performance.now();
  let fini = false;
  const camera = (async () => {
    while (!fini) {
      const t = performance.now() - t0;
      const { data } = await cdp.send('Page.captureScreenshot', { format: 'png', clip, captureBeyondViewport: false });
      // l'épreuve finie, l'entraînement montre son résultat : hors sujet
      if (!(await page.locator('.game-area').count())) break;
      images.push({ t, data });
      await dort(Math.max(0, 70 - (performance.now() - t0 - t)));
    }
  })();
  await j.joue(donnees);
  await Promise.race([page.waitForSelector('.game-area', { state: 'detached', timeout: 4000 }).catch(() => {}), dort(4000)]);
  const reussi = await page.locator('.results .verdict').innerText().catch(() => '(pas fini)');
  fini = true;
  await camera;
  await ctx.close();
  return { images, reussi };
}

async function filmeMaquette() {
  const ctx = await contexte(NET);
  page = await ctx.newPage();
  await page.setViewportSize({ width: L, height: H });
  await page.goto(`${SITE}/parametres`); // pour les polices du site
  await page.evaluate(() => document.fonts.load("8px 'Press Start 2P'", 'LISBONNE0123456789'));
  await page.evaluate(maquetteAtlas, [MONDE, LANGUE === 'en' ? 'LISBON' : 'LISBONNE']);
  await page.addStyleTag({ content: 'body{margin:0;background:#15222d}' });
  const images = [];
  for (let t = 0; t <= 8200; t += 90) {
    await page.evaluate((s) => window.dessine(s), t / 1000);
    images.push({ t, data: (await page.screenshot({ type: 'png' })).toString('base64') });
  }
  await ctx.close();
  return { images, reussi: 'maquette' };
}

/**
 * `net` : sans perte, pour des aplats où la compression laisserait des traînées. `leger` : à la taille
 * d'affichage, quand toute l'image change sans arrêt (Rafale pèserait 8 Mo).
 */
function monte(id, images, part = 0.6, net = false, leger = false) {
  const dossier = join(tmp, id);
  mkdirSync(dossier);
  // les images identiques se fondent en une seule, plus longue
  const gardees = images.filter((im, i) => i === 0 || im.data !== images[i - 1].data);
  const liste = gardees.map((im, i) => {
    const f = join(dossier, `${String(i).padStart(4, '0')}.png`);
    writeFileSync(f, Buffer.from(im.data, 'base64'));
    const duree = i + 1 < gardees.length ? (gardees[i + 1].t - im.t) / 1000 : TENUE_S;
    return `file '${f}'\nduration ${duree.toFixed(3)}`;
  });
  const fin = join(dossier, `${String(gardees.length - 1).padStart(4, '0')}.png`);
  writeFileSync(join(dossier, 'liste.txt'), `${liste.join('\n')}\nfile '${fin}'\n`);
  const cadre = (k) => `scale=${L * k}:${H * k}:flags=lanczos`;
  const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]);
  ff('-f', 'concat', '-safe', '0', '-i', join(dossier, 'liste.txt'), '-vf', cadre(leger ? 1 : NET), '-fps_mode', 'vfr',
    '-c:v', 'libwebp_anim', '-lossless', net ? '1' : '0', '-q:v', leger ? '60' : '72', '-compression_level', '6', '-loop', '0', join(SORTIE, `${id}.webp`));
  const fixe = join(dossier, `${String(Math.floor(gardees.length * part)).padStart(4, '0')}.png`);
  ff('-i', fixe, '-vf', cadre(1), '-frames:v', '1', '-c:v', 'libwebp', '-q:v', '80', join(SORTIE, `${id}-fixe.webp`));
  return { n: gardees.length, s: images.at(-1).t / 1000 + TENUE_S, ko: Math.round(readFileSync(join(SORTIE, `${id}.webp`)).length / 1024) };
}

const voulus = process.argv.slice(2);
for (const [id, j] of Object.entries(JEUX)) {
  if (voulus.length && !voulus.includes(id)) continue;
  if (LANGUE === 'en' && !AVEC_TEXTE.includes(id)) continue;
  const { images, reussi } = j.maquette ? await filmeMaquette() : await filmeJeu(id, j);
  const r = monte(LANGUE === 'en' ? `${id}-en` : id, images, j.fixe, j.maquette, j.leger);
  console.log(`${id.padEnd(11)} ${reussi.trim().padEnd(11)} ${r.n} images, ${r.s.toFixed(1)} s, ${r.ko} ko`);
}
await nav.close();
rmSync(tmp, { recursive: true });
