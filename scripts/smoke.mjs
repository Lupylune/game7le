/* Test de fumée : charge chaque page et chaque jeu d'entraînement,
   vérifie l'absence d'erreurs console et la présence du contenu attendu. */
import { chromium } from 'playwright';

const BASE = 'http://localhost:4183';
const errors = [];
let failures = 0;

const browser = await chromium.launch();
// `node scripts/smoke.mjs en` : le même tour en anglais, où aucun texte français ne doit rester
const EN = process.argv[2] === 'en';
const page = await (await browser.newContext({ locale: EN ? 'en-US' : 'fr-FR' })).newPage();
page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`console: ${m.text()}`);
});

const FRANCAIS = /\b(les?|la|des|du|une?|votre|vos|vous|et|dans|pour|sur|avec|jour|jeux?|mot|épreuves?|temps|aucun|pas)\b|[«»œ]|[àèêçùâ]/i;
/** Textes de la page (visibles ou lus par un lecteur d'écran) qui semblent français. */
const oublis = () =>
  page.evaluate(() => {
    const t = [];
    const v = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    while (v.nextNode()) {
      const p = v.currentNode.parentElement;
      // pseudos des joueurs, et le bouton qui ramène au français
      if (!p.closest('script, style, .logo-mot, .logo-ombre, .pseudo, .sous, [lang="fr"], option, .stats-jeux .temps, .leaflet-control')) t.push(v.currentNode.data.trim());
    }
    for (const e of document.querySelectorAll('[title], [aria-label], [placeholder], [alt]'))
      if (!e.closest('.row, [lang="fr"]')) for (const a of ['title', 'aria-label', 'placeholder', 'alt']) t.push(e.getAttribute(a) ?? '');
    return [...new Set(t.filter(Boolean))];
  });

async function check(path, selector, label) {
  errors.length = 0;
  await page.goto(BASE + path, { waitUntil: 'networkidle' });
  try {
    await page.waitForSelector(selector, { timeout: 8000 });
    if (EN) for (const t of await oublis()) if (FRANCAIS.test(t)) errors.push(`français : ${t.slice(0, 90)}`);
    if (errors.length) {
      failures++;
      console.log(`✗ ${label} (${path}) — erreurs: ${errors.join(' | ')}`);
    } else {
      console.log(`✓ ${label}`);
    }
  } catch {
    failures++;
    console.log(`✗ ${label} (${path}) — sélecteur introuvable: ${selector}; erreurs: ${errors.join(' | ')}`);
  }
}

// première visite : la popup de pseudo doit apparaître, on la remplit
await page.goto(BASE + '/', { waitUntil: 'networkidle' });
try {
  await page.waitForSelector('.pseudo-modal input', { timeout: 4000 });
  await page.fill('.pseudo-modal input', 'Testeur');
  await page.click('.pseudo-modal button');
  console.log('✓ Popup pseudo (première visite)');
} catch {
  failures++;
  console.log('✗ Popup pseudo absente à la première visite');
}

// Le classement réel du jour peut être vide (personne n'a encore couru) :
// on accepte des lignes ou l'état vide (balle de foin qui roule).
const SEL_CLASSEMENT = '.lb .row, .lb .hay-scene';
await check('/', SEL_CLASSEMENT, 'Accueil + top 5');
await check('/comment-jouer', '.rule-card', 'Comment jouer');
await check('/a-propos', '#donnees[open]', 'Ancien À propos → données');
await check('/archives', '.archive-list li', 'Archives');
await check('/classement', SEL_CLASSEMENT, 'Classement');
await check('/classement?onglet=semaine', SEL_CLASSEMENT, 'Classement — semaine');
await check('/classement?onglet=mois', SEL_CLASSEMENT, 'Classement — mois');
await check('/classement?onglet=general', SEL_CLASSEMENT, 'Classement — général');
await check('/classement?onglet=defi', SEL_CLASSEMENT, 'Classement — défi difficile');
await check('/parametres', '.settings-row', 'Paramètres');
// `.badges-grid` n'apparaît qu'avec au moins un run (sinon écran « aucun run ») ;
// on cible le titre, toujours présent, pour tester le chargement de /profil.
await check('/profil', '.profil-titre', 'Profil');
await check('/vestiaire', '.vest-case', 'Vestiaire');
// Sans run enregistré, la page affiche l'état vide (balle de foin) au lieu des
// graphes et du tableau par épreuve (les tableaux des graphes sont repliés, donc
// invisibles : on cible `.par-jeu`).
await check('/illimite', '.run-header', 'Illimité');
await check('/salon', '.salon h1', 'Salon');
await check('/statistiques', '.par-epreuve, .hay-scene', 'Statistiques');
await check('/statistiques', '.graphe svg, .hay-scene', 'Statistiques — graphes');
await check(
  '/statistiques?onglet=defi',
  '.par-epreuve, .hay-scene',
  'Statistiques — défi difficile',
);
// Sans enregistrement local ni backend joignable : l'état « pas d'enregistrement »
await check('/revoir/2026-08-01', '.revoir-etat, .lecteur', 'Revoir un run');
await check('/entrainement', '.game-card', 'Entraînement (liste)');
await check('/entrainement?mode=difficile', '.game-card', 'Entraînement (liste) — difficile');

const jeux = [
  ['lemot', '.wordy-board'],
  ['croises', '.cw-grid'],
  ['paire', '.paire-grid'],
  ['sudoku', '.sudoku-grid'],
  ['reines', '.queens-grid'],
  ['demineur', '.ms-grid'],
  ['nonogramme', '.nono-grid'],
  ['ratiole', '.draw-svg'],
  ['melimelo', '.meli-reveal'],
  ['chromal', '.chromal-grid'],
  ['trace', '.draw-svg'],
  ['dactylo', '.dactylo-phrase'],
  ['echecs', '.chess-board'],
  ['pokedle', '.pokedle-board'],
  ['tempo', '.tempo-scene'],
  ['ricochet', '.ric-plateau'],
  ['rafale', '.raf-scene'],
];
for (const [id, sel] of jeux) await check(`/entrainement/${id}`, sel, `Jeu : ${id}`);

// Variantes corsées, jouables à l'entraînement via `?mode=difficile` : elles ne
// sont montées nulle part ailleurs dans ce test (le défi n'en tire que sept par
// semaine), et ce sont elles qui changent grille, taille et barème.
const DURS = new Set([
  'lemot', 'croises', 'sudoku', 'reines', 'demineur', 'nonogramme',
  'melimelo', 'chromal', 'dactylo', 'echecs', 'pokedle', 'tempo', 'ricochet', 'rafale',
]);
for (const [id, sel] of jeux.filter(([id]) => DURS.has(id)))
  await check(`/entrainement/${id}?mode=difficile`, sel, `Jeu difficile : ${id}`);

// Run du jour : l'intro, le compte à rebours puis la première épreuve du tirage
await check('/jouer', '.interstitial', 'Run — intro');
await page.click('button.btn-primary');
try {
  await page.waitForSelector('.transition .countdown', { timeout: 4000 });
  await page.waitForSelector('.game-area', { timeout: 8000 });
  const nom = (await page.textContent('.game-name'))?.trim();
  console.log(`✓ Run — première épreuve du tirage (${nom}), chrono :`, await page.textContent('.timer'));
} catch {
  failures++;
  console.log('✗ Run — la première épreuve ne démarre pas', errors.join(' | '));
}

// Défi difficile de la semaine : intro puis première épreuve corsée
await check('/defi', '.interstitial', 'Défi difficile — intro');
await page.click('button.btn-primary');
try {
  await page.waitForSelector('.transition .countdown', { timeout: 4000 });
  await page.waitForSelector('.game-area', { timeout: 8000 });
  const nom = (await page.textContent('.game-name'))?.trim();
  console.log(`✓ Défi difficile — première épreuve du tirage (${nom})`);
} catch {
  failures++;
  console.log('✗ Défi difficile — la première épreuve ne démarre pas', errors.join(' | '));
}

// Interactions rapides : sudoku (clic + pavé), démineur (case de départ imposée)
await page.goto(BASE + '/entrainement/sudoku', { waitUntil: 'networkidle' });
await page.waitForSelector('.sudoku-grid .cell');
const givens = await page.locator('.sudoku-grid .cell.given').count();
console.log(givens >= 10 && givens <= 20 ? `✓ Sudoku : ${givens} indices` : `✗ Sudoku : ${givens} indices (attendu ~14)`);

await page.goto(BASE + '/entrainement/demineur', { waitUntil: 'networkidle' });
await page.waitForSelector('.ms-grid .cell.ms-depart');
// Un clic ailleurs qu'à la case marquée ne doit rien ouvrir
await page.click('.ms-grid .cell >> nth=0');
await page.waitForTimeout(200);
const avant = await page.locator('.ms-grid .cell.open').count();
if (avant === 0) console.log('✓ Démineur : la grille reste fermée hors de la case de départ');
else {
  failures++;
  console.log(`✗ Démineur : ${avant} cases ouvertes avant le clic sur la case de départ`);
}
await page.click('.ms-grid .cell.ms-depart');
await page.waitForTimeout(300);
const open = await page.locator('.ms-grid .cell.open').count();
console.log(open > 5 ? `✓ Démineur : ${open} cases ouvertes après le clic sur la case de départ` : `✗ Démineur : ${open} cases ouvertes`);

await browser.close();
console.log(failures ? `\n${failures} ÉCHEC(S)` : '\nTOUT EST VERT');
process.exit(failures ? 1 : 0);
