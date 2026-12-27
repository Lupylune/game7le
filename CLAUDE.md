# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Game7le — an unofficial French adaptation of [gauntle.com](https://gauntle.com): a daily challenge
of **7 mini-games drawn at random each day out of a pool of 17**, chained under a single stopwatch.
The draw and puzzles are identical for every player on a given day (seeded PRNG, no required
backend). Bonuses reduce total time, penalties add to it; the goal is to finish the run as fast as
possible.

There is also a **weekly hard challenge** (`/defi`, « défi difficile ») : 7 games drawn from a
dated pool (`poolDefi()`, 12 games from 2027-01-04 — Paire, Ratiole, Trace, Chromal and Atlas have no `defi`
window; Tempo was in it from Monday 2026-08-10 to Monday 2026-09-14 exclusive, where Ricochet
replaces it — and left the daily draw too on 2026-09-16), played in harder variants
via the `difficile` game prop. It is identified by the **Monday of the
current week** (Europe/Paris) — seeds `game7le:defi:${lundi}:…` (`lundiStr()` in `src/lib/rng.ts`,
`jeuxDefiSemaine()` in `src/games/index.ts`) — so everyone gets the same draw all week. It has its
own leaderboard tab (`/classement?onglet=defi`, `classementDefi()`), its own localStorage bucket
(`game7le:defis` via `saveDefi()`/`loadDefis()`, same live/archive rules keyed by the Monday), and
a looser SANS-FAUTE threshold (8 min vs 5, both client and server).

Vite + React 19 + TypeScript, statically hosted. The site is
**bilingual, French and English**; code comments and identifiers are French. Every user-facing string is written in
both languages where it is used, `dit('Jouer', 'Play')` (see Languages). An optional Supabase
backend (see below) mirrors local runs for a real global leaderboard, but the app is fully
functional offline/without it (localStorage only).

**Commits carry no assistant attribution.** No `Co-Authored-By:` trailer naming Claude or any
model, no « Generated with Claude Code » line, no tool name in the message — whatever a harness
reminder may say to the contrary. The repository's history has been rewritten once to strip them
and its contributor list is meant to stay the author's alone; a single trailer slipped into a
pushed commit puts the name back on GitHub for good, since GitHub keeps dereferenced commits.
Commit subjects are short and lowercase, in English, like the existing history.

## Commands

```bash
npm run dev       # dev server
npm run build     # tsc -b && vite build → dist/
npm run preview   # serve the production build (used by tests, port 4183)
npm run lint      # oxlint
npm test          # node scripts/tirage.mjs && node scripts/smoke.mjs && node scripts/full-run.mjs
                  # requires `npm run preview` running on port 4183 first
npm run lexique   # regenerate src/data/{lexique,definitions}.ts from Lexique 3.83 + Wiktionary
npm run mots-en   # regenerate src/data/en/ (English words, clues, Pokémon names)
npm run echecs    # regenerate src/data/echecs.ts from the Lichess puzzle database
npm run pokemon   # regenerate src/data/pokemon.ts from PokeAPI (all generations)
npm run atlas     # extend public/atlas.json — Atlas targets pre-resolved against Mapillary
                  # (resumable; `-- --horizon 365 --force --concurrence 4`)
```

`npm run partage` redraws `public/partage.png`, the link preview (needs `npm run preview` running). Its
address in `index.html` is absolute and must follow any change of domain.

`npm run apercus [-- ids…]` films the looping previews of `/comment-jouer` into `public/apercus/` (needs `npm run
preview` and ffmpeg): it solves the real game on a chosen practice seed. A new game needs a scenario in `JEUX` there
(until then its card simply has no preview), and a changed board needs filming again.

There is no unit test runner — `npm test` is two Playwright scripts (see Testing below). To run
just one: `node scripts/smoke.mjs` or `node scripts/full-run.mjs` (preview server must be up).

Node version is pinned via `.node-version` (nodenv). If `npm`/`node` aren't found in a shell, run
`eval "$(nodenv init -)"` first.

## Architecture

### Daily draw and determinism

Everything that must be "the same puzzle for everyone today" is derived from a PRNG seeded by a
string key, via `seededRng()` in `src/lib/rng.ts` (xmur3 hash → mulberry32). This is the core
mechanic and touches most of the app:

- `jeuxDuJour(date)` in `src/games/index.ts` seeds on `game7le:${date}:selection` to shuffle
  `jeuxDuPool(date)` and take the first `JEUX_PAR_JOUR` (7) — this is the day's game order.
- Each individual game's RNG is seeded on `game7le:${date}:${jeu.id}` (see `RunPage.tsx`), so the
  puzzle content (word, grid, board…) is also fixed per day per game.
- The fake global leaderboard (`src/lib/classement.ts`) is seeded the same way, purely for demo
  flavor — it is not real multiplayer data.
- Practice mode (`src/pages/Entrainement.tsx`) seeds on a random nonce instead of the date, so
  grids differ every attempt. It also plays the **hard variants** on demand: a Normal/Difficile
  switch carried by `?mode=difficile`, on a game's page *and* on the list — where it filters down to
  the games that have a variant, shows their `reglesDifficile` and links straight into the variant.
  The gate is `reglesDifficile` being set, not the `defi`
  window — a game can have a variant without being in the weekly pool (Chromal) or keep one after
  leaving it (Tempo), and the point of practice is to reach every variant that exists. The mode
  goes into the seed, so the two variants of a game don't draw the same thing at equal nonce.

When adding a new game or changing draw logic, preserve this determinism: never call
`Math.random()` directly in game logic — always thread the `rng: RNG` prop through.

**Dated pools — adding/removing a game must not rewrite past draws.** Each `GameDef` carries a
`tirage: Fenetre` (`{ depuis, retire? }`, `AAAA-MM-JJ`, `retire` exclusive) and an optional
`defi: Fenetre` compared against the week's Monday; `jeuxDuPool(date)` / `poolDefi(lundi)` filter
`JEUX` on those windows, and only that filtered pool is shuffled. A past day therefore reshuffles
the pool it actually had, so archives (and `/jouer/:date` replays) stay identical forever. Two
rules when touching `JEUX`:

1. **append only, never reorder** existing entries — the draw is a shuffle of the array, so moving
   an entry would change past draws even with correct windows (removals must be expressed with
   `retire`, not by deleting the entry, which also keeps `JEU_PAR_ID` able to resolve old runs);
2. start a new game's window **after** the day it ships (the current day is already being played),
   and its `defi` window on a following Monday.

Games that predate the mechanism (Pokédle, Atlas) are dated at launch, and Chromal/Atlas simply
have no `defi` window, so every past draw stays the one the site currently shows — the windows only
start doing real work with Tempo (daily from 2026-08-04, weekly from Monday 2026-08-10, then
removed from both — `defi.retire: '2026-09-14'`, `tirage.retire: '2026-09-16'`, the first removals
expressed with a window rather than by deleting the entry: the 24 past days and the 4 past weeks
that drew it keep it, `JEU_PAR_ID` still resolves their runs, and it stays playable at
`/entrainement/tempo` by URL) and Ricochet (daily from 2026-09-10, weekly from
Monday 2026-09-14). A removal never touches `submit_run()`'s id arrays: they are the catalogue of
everything ever eligible, so runs recorded before the removal stay accepted.

### Game plugin contract

Every mini-game is a self-contained component in `src/games/*.tsx` implementing `GameProps` /
registered as a `GameDef` in `src/games/index.ts` (see `src/games/types.ts`):

- `rng: RNG` — the seeded generator described above; use it for all randomness (grid gen, word
  choice, shuffling) so the game is reproducible for a given seed.
- `difficile?: boolean` — hard variant for the weekly challenge (Croisés rare
  vocabulary, Dactylo 24 words, Démineur 24×24 with 80 mines (side doubled, mine density kept, so
  the difficulty is the length of the sweep and never a guess), Echecs higher-rated mates in 2/3,
  LeMot & Mélimélo 8 letters,
  Nonogramme 15×15, Reines 8×8, Sudoku 9×9 with 28 clues, Pokédle all generations over 12
  attempts with a Génération clue column replacing Habitat and a +180 s fail penalty, Tempo 0.5–6 s
  durations held blind — no live counter, kept for the weeks that drew Tempo before it left the
  hard pool, Ricochet five targets chained on one board instead of a single puzzle). **The
  `false`/absent path must keep the
  exact same `rng` call sequence as before** so existing daily puzzles don't change when touching
  a generator. `GameDef.reglesDifficile` overrides the rules shown during hard play.
- `onAdjust(ms, label)` — report an intermediate time adjustment (bonus/penalty) that shows as a
  floating toast during play, without ending the game (e.g. a wrong guess, a hint revealed).
- `onDone(result)` — end the game once, with a final `GameResult` (`adjustMs`, human-readable
  `detail`, and `status: 'success' | 'fail' | 'skip'`). Do not double-count adjustments already
  reported via `onAdjust` in the final `adjustMs`.
- `GameDef.skip` — `{ apresS, penaliteS } | null` controls whether/when the "skip" button appears
  in `RunPage`; games with a single irreversible attempt (Ratiole, Trace) set it to `null`.

Games needing a "did I get it right" affordance without spoiling the solution use a **"Vérifier"
(verify) button** that flags wrong cells red for ~2s and costs a small time penalty (+5s), rather
than a "Révéler" (reveal) button that shows the answer — this pattern is used in Sudoku, Paire,
Nonogramme, Croises and Reines — in every case the check is made **against the solution**, so only
the player's own wrong marks light up and a correct one never does. Echecs uses an "Indice" button that
highlights the piece to play for the next expected move for ~2.5s (+15s) instead of revealing the
full line. Follow whichever pattern fits when adding a new puzzle-type game.

`GameIcon.tsx` renders a 12×12 one-colour pixel map per game `id` (no emoji) — add a new `PICTOS`
entry there for any new game id.

**Board look.** The « Plateaux » section at the end of `styles.css` is the single material system:
a notched wooden frame (`--cadre`, pure box-shadows, so it never affects `--case`), parchment for
what is read or played, stone for what is given, a hollow for what is left to fill. Reuse those
tokens for a new game. Board letters and digits use `--font-plateau` (Press Start 2P, loaded with a
`text=` subset: extend it in `index.html` if a board needs another glyph). Pieces and symbols are
`src/lib/sprites.ts` character maps (draw the silhouette only, outline and shading are derived),
rendered by `components/Sprite.tsx` and recoloured in CSS through `--sp` or `currentColor`; Reines'
region patterns live there too. Ratiole and Tracé are drawn through `src/lib/pixels.ts`, for display
only: scoring stays on the exact geometry. Do not remove or reorder existing children of clickable
elements: recorded runs address them by child index.

**Board sizing (`.game-area` in `src/styles.css`).** Every game's root element carries
`.game-area`, which breaks out of the 860px reading column (`width: var(--jeu-l)` + symmetric
negative `margin-inline`, so the board stays centred on the *window*) and publishes two tokens:
`--jeu-l` (usable width) and `--jeu-h` (usable height — the window minus the top bar, run header
and action row). A game derives its cell size from them,
`--case: max(<floor>, min(<cap>, (var(--jeu-l) - <gutters>) / <cols>, (var(--jeu-h) - <chrome>) / <rows>))`,
set on the board element and read by the cells for width/height *and* font-size — so a plateau
grows with the browser window instead of stopping at a fixed pixel maximum. Rules when adding or
touching a game: express sizes through `--case` (never a bare `px`/`vw` clamp), subtract what the
game itself stacks around the board (keyboard, numpad, hint line) from `--jeu-h`, keep the floor at
today's value so small screens don't regress, and keep the cap sane (a 4K screen must not produce
absurd cells). `--jeu-l`/`--jeu-h` are deliberately in `vw`/`dvh`, not `%`: `--case` is consumed as
a cell width, where a percentage would resolve against the grid itself. Free-standing text inside a
plateau is capped by `:where(.game-area) > p { max-width: 72ch }` — a zero-specificity selector, so
any class (`.dactylo-phrase`, `.ric-consigne`…) still decides its own width.

### Run flow (`src/pages/RunPage.tsx`)

Central state machine: `intro` → `playing` → `results`, driving through `jeux` (the day's 7 draw).
The home page's two buttons skip the intro (`state={{ lancer: true }}` on the link, erased from history
as soon as read): they go straight to the countdown, or resume the run in progress. Every other way in
(URL, reload, archives, other pages) keeps the intro.
Notable mechanics:

- The global stopwatch pauses during the 3-second transition screen shown between games (verdict
  of the previous game + countdown to the next) — `pausedRef`/`trans` track this so paused time is
  excluded from `rawMs`.
- The stopwatch (`rawMs`) is pure elapsed time; bonuses/penalties live in a separate reserve
  (`adjustRef`/`adjustMs`, shown next to the timer) and are only folded in via
  `totalMs = rawMs + adjustMs`. Every adjustment goes through `addAdjust()`, which also accumulates
  into `gameAdjustRef` — the per-game total that `nextGame()` writes as the line's `adjustMs` before
  resetting it. So `GameLine.adjustMs` covers **both** the in-game `onAdjust` calls (hint, check,
  penalized error) and the final `onDone` adjustment, the sum of the lines equals the run's
  reserve, and SANS-FAUTE (`every(l => l.status === 'success' && l.adjustMs <= 0)`, recomputed
  identically server-side) is broken by any penalized help or error.
- `RunPage` also drives `/jouer/:date` (replay any past day) — same draw/seed logic keyed by the
  URL date instead of today — and `/defi` (`<RunPage defi />`, keyed in `App.tsx` so a daily run's
  state is never recycled), where `date` is the current week's Monday and results go through
  `saveDefi()`/`syncRun(pseudo, run, true)` instead.
- The `Settings.chrono` toggle (« Chrono pendant le run » in `/parametres`, default on, read via the
  reactive `useChronoVisible()` hook) only hides the display — stopwatch, adjustment toasts and the
  transition recap's figures. Timing, penalties and SANS-FAUTE are computed exactly the same, so a
  blind run is a normal run.
- Rules are never printed around the board: the « ? » button next to the game's name
  (`components/AideJeu.tsx`, in runs, practice and replays) opens a popup with `regles` /
  `reglesDifficile` plus `GameDef.aide` / `aideDifficile` (how to play, one point per line). The
  stopwatch keeps running behind it. Only state information stays on the board (Dactylo's typo
  count, Echecs' side to move, Démineur's mines left, Ricochet's target line). Whatever carries
  `data-hors-jeu` is ignored by the recorder and the board sounds, and its keys don't reach games.
- A run interrupted mid-way (tab closed, reload, navigation) is resumable: an effect snapshots
  progress every second — and on unmount/`pagehide` — into `game7le:encours` (`saveEnCours()`,
  one entry per `date`+`defi` so an archive replay or the weekly challenge never clobbers the day's
  run in progress, purged after 8 days), and the intro screen turns into « Reprendre le run » —
  there is no way to restart the day from scratch. The snapshot is discarded once the run reaches
  the results screen. The
  **current épreuve restarts from scratch** (a mini-game's internal state isn't serializable) but
  its elapsed time (`gameOffsetRef`, so the skip timer resumes where it was) and already-charged
  penalties (`gameAdjustMs`) stay due; only elapsed time is stored, so time spent away from the page
  is not counted. A run quit during the final recap resumes straight to `results`, which saves it.
- Results are persisted via `saveRun()` (`src/lib/storage.ts`, localStorage key `game7le:runs`),
  keeping the best time per day **and per type** (`enDirect`). Live = the **first attempt on the
  puzzle's day**; every replay — archives or same-day regrind — goes to the archive slot and never
  overwrites the live run, so the daily leaderboard, streak and profile stats (live-only) reflect
  first attempts.

### Languages (`src/lib/langue.ts`, `noms.ts`, `mots.ts`)

`LANGUE` is fixed when the page loads (module-level texts are evaluated once), so changing it reloads: `?lang=en`,
then the stored choice, then French for anyone who already had settings (they played before English existed), then the
browser's language. `node scripts/smoke.mjs en` walks the site in English and fails on leftover French.

- **What is stored or sent stays French** (`GameLine.nom`, `detail`: one shared leaderboard mixes both languages) and is
  translated on display by `nomJeu()` / `nomDetail()`. A new `detail` wording needs a rule in `REGLES` (`noms.ts`), a new
  game an entry in `JEUX` there.
- **The words to find follow the run, not the site.** Le Mot, Croisés, Mélimélo, Dactylo and Pokédle take a `langue` prop
  (default `fr`) and read `mots(langue)`; the seed is the same, only the lists differ. The language is kept in the
  unfinished run, the recording and the live feed, so a run can be resumed, replayed or watched from the other language.
  Never read `LANGUE` in a game to choose content.
- French words that are crude or insulting are never drawn any more (`ECARTES` in `mots.ts`), but only from
  `SANS_GROS_MOTS` on: `mots(langue, rng)` reads the draw's day off its seed (`rng.jour`) and gives earlier days the
  full lists. Always pass the `rng`; adding a word to the list needs a second date.
- English data (`src/data/en/`, `npm run mots-en`) is a separate chunk loaded on demand (`chargeMots`, `useMots`): the
  French bundle doesn't carry it. Daily clues are hand-written in `scripts/mots-en-indices.txt`; `*` lines override
  WordNet for the rare words of the challenge. As for French, changing a list rewrites past English draws.
- Previews showing words are filmed twice (`LANGUE=en npm run apercus`, `<id>-en.webp`, list in `Apercu.tsx`).

### Stale tabs (`src/lib/version.ts`)

`Layout` compares the hashed entry file name with the one `/` announces (on navigation, on return to the tab, every
10 min; at most once a minute) and offers a reload when they differ, never during an épreuve. No-op in dev.

### Rooms (`src/lib/salon.ts`, `src/pages/Salon.tsx`, `/salon/:code`)

A live race between friends (up to `PLACES`), no database: a room is a Supabase Realtime public channel
`salon:CODE` and lives as long as someone is in it. Each player publishes only their own `Joueur`; host
(creator, else first arrived), ranking and end of race are derived identically by everyone. Grids never
travel: a race is a seed (`Course.graine`, starting with its date so the pool is the same for all),
`jeuxCourse()` draws the seven games (never Atlas, whose image depends on each player's network).
The same state goes two ways: broadcast (instant) and presence (newcomers, disconnections). Supabase closes
a client's channel beyond 5 presence updates per 30 s, hence `planifieTrace()`: never call `track()`
elsewhere. Don't use `presenceState()` either: realtime-js keeps a player who updated their presence
forever; `presents` is kept from join/leave events, on a fresh channel after every loss. Whatever others
send goes through `lisJoueur()`. A race is `<RunPage course>`: ordinary run rules, but nothing official
(no history, leaderboard, recording or badge), no intro or results, and time away from the page counts.
`poseRivaux()` (`voyage.ts`) puts
the others' companions in the scenery: an épreuve is a place, so one sees those on the same épreuve.
The tab's `sessionStorage` keeps one's identity and race across a reload. Lowest total time wins.

**Watching live** (`direct.ts`, `horloge.ts`, `VueDirect.tsx`, `CadreDirect.tsx`): whoever has finished can
watch those still racing (eye button on the podium). `Joueur.regarde` says who watches whom, so a racer knows
their spectator count and sends nothing without one. What travels is a recording's gestures (races are recorded
in memory for this, never stored), over a separate channel per watched racer, `salon:CODE:direct:ID` — each
broadcast is billed once per recipient, so never put them on the room's channel. Gestures are numbered: a late
or reconnected spectator asks for the rest from the number they have. The spectator's board runs about a second
behind, inside an iframe on `/direct` (`main.tsx` mounts `CadreDirect` instead of `App`) where `Horloge` replaces
timers, frames and `performance.now()`: catching up plays gestures *and* the game's own delays in order, at once.
Hence one more rule for games: take time only from those functions, never from CSS animation events or `new Date()`.
Time and verdict shown are always the racer's, never the replay's.

**Unlimited** (`illimite.ts`, `pages/Illimite.tsx`, `/illimite`) is a race run alone: same `<RunPage course seul>` on a
random `graine`, kept in `game7le:illimite` so an interrupted run resumes; only here time away doesn't count.

### Revoir un run (`src/lib/enregistrement.ts`, `src/components/LecteurRun.tsx`)

A finished run can be watched again on
`/revoir/:date?pseudo=…&defi=1` (linked from the results screen — which hands its run over in memory,
`retiensRunFini()`, since storage may keep a better one —, from the day's and the challenge's
leaderboard rows once unlocked, and from `/archives` for local recordings). Nothing of a game's state is stored: the
puzzle regenerates from the same seed, so a recording is only **the player's gestures**, timestamped
from the épreuve's mount. `RunPage` wraps the game in `.zone-epreuve` (`display: contents`) and
`enregistre()` listens in capture on `window` to trusted pointer/mouse/key/input events; at replay,
`LecteurRun` remounts the game with the same seed inside the same wrapper and `rejoue()` dispatches
each gesture back as a synthetic DOM event, on the element found by its child-index path from the
wrapper, at a position stored in thousandths of that element's box (boards resize with `--case`, the
relative position doesn't). No game exposes anything — which is why the contract below matters:

- a game must be a pure function of its `rng` **and the DOM events it receives** — no
  `Math.random()`, no state read from outside;
- third-party widgets whose internal DOM changes with the network (Atlas' Leaflet map and Mapillary
  viewer) carry `data-enregistrement="zone"`: they are addressed by a point of the zone, resolved with
  `elementFromPoint` at replay — approximate by nature, as is anything depending on the network;
- the player always shortens dead time (gaps > 5 s with nothing held become 2.5 s) — a game that waits
  on timed animations before accepting a gesture sets `GameDef.tempsReel` (Tempo, Tracé).

- changing how a game answers gestures breaks the recordings made before: bump its version in `REGLES`
  (`enregistrement.ts`; the journal stores it) and keep the old behaviour behind `GameProps.regles`
  (Dactylo 1: a wrong letter was refused; 2: it is written and must be erased. Ricochet 1: restarting cost 10 s).

The épreuve plays in the spectators' iframe (`CadreDirect`, see Rooms), on its hand-driven clock: `LecteurRun` only
says what time it should be there. So pausing really stops the game, and the time bar seeks by playing gestures *and*
the game's own delays in one go, from the start again when going back. Atlas is the exception (its images come from
the network, which doesn't wait): it stays in the page (`EpreuvePage`), where a seek hands its gestures over a few
per frame once the map is there.

During playback, `modeLecture()` stops trusted pointer and keyboard events in capture on `window`
(games listen there too) and neutralises `setPointerCapture`, which throws on a synthetic pointer.
Drags are sampled every 30 ms, except a move that changes the element under the pointer (so a fast
Nonogramme stroke skips no cell) and the last move before a release (Ratiole cuts where the pointer
last was). At the end of an épreuve that finished by itself, the player gives the game a 2 s grace
for its own `onDone` (the original ended *on* it), and flags « relecture approximative » if the
result differs from the recorded line. A run resumed after an interruption keeps the journals of the
épreuves already closed (`game7le:enregistrements-encours`); the current one restarts, marked
`reprise`. Local recordings: `game7le:enregistrements`, 30 most recent, saved only when the run is
the one kept for its slot (`saveRun`/`saveDefi` now return whether they stored it).

### Pixel-art scenery and the journey (`src/lib/paysage.ts`, `renard.ts`, `voyage.ts`, `src/components/Scene.tsx`)

One low-resolution canvas scaled up with `image-rendering: pixelated` sits behind the whole app
(`taillePixel()` = CSS px per logical px). It shows one of **nine places**: 0 the home lake, 1–7 one
per épreuve, 8 (`SANCTUAIRE`) the dawn shrine with the chest. Épreuve `n` is played in place `n + 1`;
a fox runs there during the transition that precedes it (and sleeps by the fire on the home page). No image assets, all seeded.

- `lieux/*.ts` — one file per place, drawn in the coordinates of a 480-wide mock-up whose ground is at `SOL` (194).
  A place is a list of layers put on a plane (`ciel`, `loin`, `milieu`, `sol`, `air`): `fixe()` is painted once,
  `boucle()` is a loop of 48 images, `vif()` is drawn live each frame (a few points: fireflies, glints). Everything keeps
  the mock-ups' beat, 20 images a second and 2.4 s a loop (`PAR_S`, `BOUCLE_S`): fewer images or a longer loop looks jerky.
  Prefer a small `boucle` to a big `vif`: this runs next to timed games. `foyer` is what must stay in view on a phone.
  To add one: append to `LIEUX` (`lieux/index.ts`), `NOMS_LIEUX` (`paysage.ts`) **and** `AIRS` (`son.ts`), same order.
- `scene.ts` is the engine (`Decor`: prepares the images, then draws planes with parallax) and publishes what a painter
  reads: `AV`/`TR` (progress of the loop), `jour`/`soir`/`nuit`, and the visible box `GAUCHE`…`BAS`, since screens are not
  all 480×270. `pinceau.ts` holds the brushes (`Calque`: clouds, rock, conifers, `frondaison` for foliage…).
- Images are painted in a Web Worker (`peintre.ts`, asked by `atelier.ts`), so painters must never touch the page; without
  a worker the page paints them bit by bit. `Metteur` prepares the next place ahead of the fox's run.
- `paysage.ts` keeps sizes, names and the few positions others need (`feuX`, `coffreX`, `cadrePhare`).
- `heure.ts` — there is no light/dark theme: `momentPresent()` turns the device's clock (and season,
  for a sun in the middle of France) into shares of `jour` / `couchant` / `nuit` plus the sun's or
  moon's progress along its arc. Places pick their colours with
  `choix(day, sunset, night)` and light them with `lum()`; `ciel()` and `astre()` draw sky, stars, sun and moon. A change of hour waits for the end of a run
  between places.
- **The companion** (« le renard » in code, whoever it is) is a `Look`: companion, hat, outfit, effect
  (`compagnon.ts`: `planche(pose, look)`, cached for the last few looks). Everything is made of `Forme`
  silhouettes on a `Grille` (`grille.ts`), rasterized without anti-aliasing; a `Matiere` gives light, shade and a
  tinted outline. `especes.ts` lists the eleven animals (coat, ears, tail, muzzle, `robe`, eye shape: two
  companions never share one). Every posture except `toupie` (chasing its tail) is a `Squelette`, plain numbers
  drawn by the single `peint()` in `renard.ts`: never draw a posture separately, and any new species or outfit gets
  every animation for free. `allures.ts` gives each animal its own way of moving (run, skid, rest, `fete` for a
  win, `manie` now and then at rest), all as `Squelette` numbers: `squelette(pose, companion)` is the way in. What
  leaves the ground does so through `haut` and `cote`, never through the scene; a limb or a flame that would not
  fit the cell is compensated by `jeu`. `souffles.ts` draws the flame, the howl and the foxfires. Tilted heads and
  outfits go through `biais()` (shapes rotated before rasterizing), so the outline stays one pixel wide. `caracteres.ts` gives each its own
  face at rest, in joy and in defeat (smug cat, stoic wolf…), found by eye shape. `tete.ts` holds heads and expressions, `accessoires.ts` hats (relative to the
  skull), outfits (relative to the `Squelette`) and live effects. All designs are original. When the action
  changes, `enchaine` keeps the gap between the posture on screen and the new one and lets it decay over
  `FONDU_MS`, so nothing jumps; each runner of a room has its own `Allant` for that. The timelines (`repose`, `gagne`,
  `perd`, `dort`, `arrive`, `derape`) live in `voyage.ts`, and a win or a loss must fit in the `trajet.delai` that
  `RunPage` leaves before the fox runs off.
- `voyage.ts` — pages declare a `Cadre` (place, fox, veil, optional `trajet`) with `poseCadre()`;
  `null` hands back to the page default. `Metteur` draws it, each plane scrolling at its own speed.
  The next place is painted during the verdict pause so nothing hitches mid-scroll.
- `Scene.tsx` — 60 fps while the fox runs or reacts to a win (4 s) or a loss (8 s), 20 fps otherwise (`PAR_S`, on the exact beat of the loops) **including during an épreuve**, static under
  `prefers-reduced-motion`.

There is no footer: every page is reached from the home tiles, the top bar or, for `/statistiques`, by clicking the
lake's lighthouse (`.phare` in `Scene.tsx`, a link laid over the drawing from `cadrePhare()`). Nothing announces it and nothing else links there, on purpose: it is an easter egg. It sits below the content,
so on lake pages empty boxes let clicks through; a new full-width wrapper on the home page needs the same.

Place backgrounds can be very bright: text over them needs a panel (`.run-header`, `.transition`,
`.prose`…) or the veil. Visual rules: 2px radii, hard offset shadows only, display font for titles and
buttons, mono for reading. Pixelify Sans' own digits are ambiguous (5/S, 2/8), so `--font-display`
takes its digits from Silkscreen, loaded with `text=0123456789`.

### Sound (`src/lib/son.ts`, `orchestre.ts`, `partitions.ts`, `bruitages.ts`, `synthe.ts`)

Music and effects are synthesized with Web Audio — no audio files, everything original. `AIRS` holds one tune per
place, in journey order, scheduled 350 ms ahead. The scores are in `partitions.ts`, the players in `orchestre.ts`:
sections with several voices written `note:sixteenths` (a voice that doesn't fill its bars throws), while chords
(`FACONS`), bass (`BASSES`) and drums (`BATTERIES`) derive from the `grille`. Instruments are levelled (`NIVEAU`), so
0.2 is a lead whoever plays it (0.095 for the flute). The lake's motif comes back in most places. When touching one,
measure rather than guess: lead above bass, -24 to -27 LUFS, under some 8 % of a core (it plays next to timed games).
`ambianceLieu(place, jeu)` picks the tune, lowers it during an épreuve, and silences it for
Tempo, where a beat would give durations away. Each game has its own
material (`bruitages.ts`: earth, wood, chalk, glass…): `duGeste()` / `duTexte()` map a pointer
gesture or a key to a sound from the DOM *before* the game handles it, so a new game needs a recipe
plus a `case` in those two; sounds that no gesture starts (mine, revealed letter, flipped row) go
through `joueEpreuve()`, silent during replays. Buttons tick on mouse hover (`SURVOLES`), never during an épreuve. Rules: board sounds, heard hundreds of times per
run, stay short and quiet, and never tell whether a move is right or wrong; adjustment sounds stay silent when the stopwatch is hidden; only trusted events make
noise, so run replays are mute. Settings: `son` (master, top-bar button), `musique`, `bruitages`,
`volume`.

### Optional sign-in (`src/lib/compte.ts`, `components/Compte.tsx`, `ChampPseudo.tsx`)

Supabase Auth, Google or e-mail link, no password. It does one thing: reserve a pseudo. The private table
`proprietaires(pseudo, user_id)` holds the link (one pseudo per account, never renamed) and
`exige_pseudo_ouvert()` must be called by **every** RPC that writes under a pseudo. Unowned pseudos stay
open to all, but a new one that reads like someone's reserved one (`cle_pseudo()`: case, spaces, invisible
characters, Cyrillic lookalikes) counts as `pris`. RPCs: `etat_pseudo` (`libre`/`connu`/`moi`/`pris`), `mon_pseudo`, `lie_pseudo`,
`supprime_mon_compte`. Nothing shows until `verifie()` finds both a provider enabled
(`/auth/v1/settings`) and the migration applied. A browser signed out while its pseudo is reserved gets
its runs refused: it is flagged (`verrouille`, `game7le:runs-refuses`) and the day's and week's runs are
resent after sign-in. Signing out resets the pseudo to `Vous`, which reopens `PseudoModal`. On the published host, Google
returns straight to the site with an ID token (`partChezGoogle()` → `signInWithIdToken()`), because its
consent screen names the domain it redirects to; other hosts go through Supabase. Never call
Supabase inside the `onAuthStateChange` callback itself.

### Badges and the wardrobe (`badges.ts`, `vestiaire.ts`, `useApparence.ts`, `/vestiaire`)

Each of the 27 tiers of the eleven badges unlocks exactly one item of `OBJETS` (`vestiaire.ts`): a new
tier needs an item and vice versa. Nothing about unlocks is stored: they are recomputed from the badges,
themselves computed from history. Only the choice is, as `renard.aucun.echarpe.sans`: `Settings.apparence`
mirrors `comptes.apparence` (`set_apparence()` in `schema.sql`; without that migration the choice simply
stays local). Never rename an item id. Locked items can be tried on in the wardrobe, not worn. Medals
(`BadgeIcon.tsx`) are 16×16 pixel maps whose metal is the tier; a new badge needs a `MOTIFS` entry.
`game7le:vestiaire-vus` only drives the « nouveau » tags and the results screen's unlock banner.

### Optional Supabase backend (`src/lib/supabase.ts`, `src/lib/sync.ts`, `supabase/schema.sql`)

Two tables, `comptes(pseudo)` and `runs(pseudo, date, en_direct, defi, total_ms, lines)`, defined
and RLS-locked in `supabase/schema.sql` (run once in the Supabase SQL editor; includes an
idempotent migration block for bases created with the old one-row-per-day schema). Playing needs no
account (pseudo is chosen freely client-side, same as local storage); direct table writes are denied by
RLS — all writes go through the `submit_run()` `SECURITY DEFINER` RPC, which upserts the `comptes`
row and only overwrites a `(pseudo, date, en_direct, defi)` row if the new time is better —
mirroring the local rule that live and archive runs never overwrite each other. The client-sent
`p_en_direct` flag is capped server-side (live requires: submitted on the puzzle's day, Europe/
Paris — or within the challenge's week when `p_defi` — and no live run already recorded for that
pseudo/date/defi — first attempt only). Weekly-challenge rows have `defi = true` and `date` = the
week's Monday (enforced server-side); every daily-oriented read in `classement.ts`/`sync.ts`
filters `defi = false`, and `classementDefi()` reads `defi = true`. Reads are public (needed for a
global leaderboard).

Since anyone can call the RPC with the public anon key, `submit_run()` trusts nothing client-sent
and rejects malformed or implausible payloads with an exception (swallowed by the fire-and-forget
`syncRun()`): pseudo format, date within launch date…today (Europe/Paris), bounded `total_ms`,
`lines` = exactly 7 distinct known game ids with plausible per-game durations and bounded string
fields (strings only: the site renders them), a total no shorter than its lines add up to, per-game
floor and maximum bonus (`v_bornes`: update it whenever a game's bonus grows, or its best runs are lost),
and `flawless` recomputed server-side from the lines (the client flag can only remove it).
The 18 game ids — and the 13 ever eligible to the hard pool when `p_defi` — are hardcoded in the
function; they are the whole catalogue, not a dated pool ; the day's draw itself is recomputed in SQL (`tirage()`, a port of `rng.ts` with its own copy of `JEUX`'s ids and
windows) and a run of other games is refused: **any change to `JEUX` means rerunning `schema.sql` before the change
takes effect, or every run is lost** — `node scripts/tirage.mjs` compares the two), so keep them in sync with `src/games/index.ts` `JEUX` (adding every
new id to both arrays, and never removing one, so old runs stay accepted), and keep
validation thresholds loose enough to never reject a legitimate run (a false positive is silently
lost). `compte_quota()`, called by **every** RPC that can create a pseudo, rate-limits by client IP (`ip_client()`:
`cf-connecting-ip`, since the head of `x-forwarded-for` is whatever the caller sent; a /64 counts as one
in IPv6; tracked in the RLS-private `quota_ip` table, purged after
2h): max 100 submissions, 40 new pseudos and 150 starts per IP per hour — dimensioned so a classroom or a
mobile carrier's shared address never hits it while making scripted spam floods
ineffective. `supabase/cleanup.sql` is the rerunnable purge script (same criteria as the
validation) used after the 2026-07-18 pollution incidents; its two game lists must gain every new id too, or it deletes valid runs.

**Confirmed time** (`src/lib/depart.ts`): a live run announces its start (`commence_run()`, private table `departs`,
first start per pseudo wins, with a browser-drawn token) and its end (`finit_run()`). `submit_run()` compares that with
the claimed duration and stores `runs.verifie`: `false` (interrupted, offline, restarted after a wipe) never refuses a
run, it only shows an hourglass on the leaderboard; `null` = before 2026-12-28 or archive. A run that couldn't be sent
(network, quota) sets `K_REFUSES` and `compte.ts` resends it the same day.

Recordings go to a third table, `replays(pseudo, date, defi, total_ms, data)`, through the
`submit_replay()` RPC, called by `syncEnregistrement()` **after** `syncRun()`: only a live run
already stored with the same `total_ms` gets one (so no quota of its own, one per live run, first
one kept), payload capped at 1 MB of jsonb. Retention: past 30 days only a day's top 10 keep theirs
(opportunistic purge on a sliding window in the RPC, full purge in `cleanup.sql`). RLS hides them while their
challenge is still being played: `relit_run()` gives one only to the token of a finished run, or to a signed-in owner
who has played; `pseudos_revoyables()` only says who has one. No foreign key to
`runs`: it would block the PK migration that `schema.sql` replays on every run. `data` is never
interpreted server-side; `estEnregistrement()` revalidates what the client reads, and `rejoue()`
never follows a link.

`src/lib/supabase.ts` builds the client from `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` (see
`.env.example`); both are `undefined` unless set locally, so `supabase` is `null` and every
function in `src/lib/sync.ts` degrades to a no-op/`null` return — the app never depends on the
backend being configured or reachable. `RunPage.tsx` calls `syncRun()` right after `saveRun()`
(fire-and-forget, not awaited by the UI).

`src/lib/classement.ts`'s `classementJour(date, n)` reads real `runs` rows for that day (public
SELECT, no auth needed) and falls back to the seeded fake peloton (`classementSimule`) when the
backend is absent or nobody has played yet that day — used by `Home.tsx` and `Classement.tsx`.
`classementSemaine(date, n)`, `classementMois(date, n)` and `classementGeneral(n)` are the
aggregated boards behind `/classement?onglet=semaine|mois|general` (and Home's weekly top 5): live
runs of the period averaged per pseudo, ranked by days played then average — all three share the
`agrege()` helper and the `compareAgrege()` order, and read through `fetchRunsPlage()`, which
paginates by 1000 rows (a month, let alone the whole history, overflows PostgREST's row cap).
An `Entry` carries one of three details, and `LigneClassement` picks the right one: `lines`
(per-game splits, rendered by `SplitsRun`, gated behind `deverrouille` since they spoil the day's
puzzle), `semaine` (per-day runs, rendered by `SplitsSemaine` over the full lundi→dimanche week,
never gated — it only shows times), or `periode` (monthly/general: the `DETAIL_MAX` best runs
sorted by time, rendered by `SplitsPeriode`, which shows a "+ N autres jours" row since `jours` —
the untruncated day count — is what decides the rank).

`src/lib/useHistorique.ts`'s `useHistorique(pseudo)` hook is the shared way pages read "my run
history": it fetches by pseudo via `sync.ts`'s `fetchRunsParPseudo()` (so history follows the
pseudo across browsers/devices) and falls back to the local `loadRuns()` history when the backend
is unavailable, returning a `Record<date, RunPourStats>`. Used by `Home.tsx`/`Classement.tsx`
("did I play today"), `Archives.tsx` (per-day archive list), and `Profil.tsx` (fed into
`stats.ts`'s pure `calculeStats(historique, today)`). `rangEstime()` (estimated rank shown in the
profile) still compares against the simulated peloton only, by design — it's explicitly labeled
as an estimate in the UI.

`src/lib/statsGlobales.ts` backs `/statistiques` (`Statistiques.tsx`, tab `?onglet=defi` for the
weekly challenge): it paginates **every** live run *with its `lines`* out of Supabase and reduces
them client-side in the pure `calculeStatsGlobales(runs, pseudo, reel)` — overview tiles (runs,
players, average/median run, best & slowest run with author, flawless share, success/skip/fail
rates, cumulated bonus vs penalties, fastest/hardest day) plus one row per mini-game (average,
record, worst, per-player best average = « spécialiste », your own average/record). Per-game times
and records only count **successful** attempts with a known `GameLine.ms` (a skipped or failed
épreuve is not a chronometrable performance), which is why the numbers there don't match the run
totals. With no backend it degrades to the browser's own runs and says so (`reel: false`).

The page shows only four tiles and one row per game (average bar, success rate); everything else is folded in
`<details>`. `parSemaine()` turns the day-by-day curve weekly past 45 days.

The same reducer also emits the chart series: `distribution` (run totals bucketed on a round step by
`distribue()` — one minute is the finest step, and the ~26-bucket target is calibrated so the daily
spread lands on it; a much wider spread like the weekly challenge's steps up instead of crumbling
the curve, and the chart's subtitle always states the step in use — **plus** the smoothed `courbe` from `lisse()` — a Gaussian KDE, Silverman bandwidth
floored at half a bucket, scaled to "runs per bucket" so curve and buckets share one y axis),
`moiPercentileP`, and `serieRuns` / `serieParJeu` (per-day community average + your own time). They
are drawn by `src/components/Graphes.tsx` — `CourbeDistribution` (continuous density curve à la
humanbenchmark: 2px line + area wash, median and your-average reference rules, hovered bucket
banded; the smoothing never replaces the raw data, the tooltip and the table give real per-bucket
counts) and `CourbeJours` — hand-rolled inline SVG (no charting dependency). Conventions to
preserve when touching them: **`--chart-com` (blue) is always
the community and `--chart-moi` (terracotta) always you** — the pair is *computed*, not eyeballed
(lightness band, chroma floor, protan/deutan ΔE ≥ 15, ≥ 3:1 on the panel surface),
so don't hand-tune the hex values; thin marks (2px lines, r=4 dots ringed with 2px of background,
bars ≤ 24px with a 2px background gap and a rounded top only), solid hairline grid in `--border`,
direct labels only on series ends (with a collision guard) and reference lines, `tabular-nums` text
in ink tokens — never in a series color. Every chart ships a hover tooltip **and** ←/→ keyboard
browsing **and** a foldable data table, so no value is reachable by hover alone; `dimensions()`
switches to a tighter viewBox under 640px so axis text keeps its apparent size instead of
shrinking with the SVG.

### Ricochet (`src/lib/ricochet.ts`)

Adapted from the `Cartel` project's multiplayer version, reduced to a solo timed puzzle. The board
is **not invented**: `TUILES` transcribes the twelve 8×8 quadrants of the physical game (relevés in
`Lireer/ricochet-robot-solver`, MIT), one per corner and rotated a quarter turn per position, giving
the standard 16×16 board with its seventeen targets and central block. Keep the source's
conventions (`[colonne, ligne]`, walls noted south and east) when touching that data — the property
that makes a transcription error visible is that *every target cell carries an elbow of two
perpendicular walls*.

`genRicochet(rng, difficile)` draws the puzzle: assemble a board, scatter four robots, run one BFS
(`exploreAtteignables`, typed arrays + open-addressing hash table — the state count grows ~×2.3 per
move) to get the distance to every (robot, cell) pair at once, then keep the hardest target whose
optimal solution falls in 6–8 moves — the same order of difficulty as
Cartel's defaults. That ceiling is a **budget** decision as much as a design one: 10-move puzzles
push generation past a second on the render loop, so the épreuve would start on a stutter (measured
~80 ms average / 280 ms worst at 6–8). Robots are re-scattered — then
the board reassembled — until the floor is met, under a shared node budget so generation never hangs
on an unlucky draw. The optimal length is **never shown to the player** — it is only revealed in the
end-of-game detail line. It is what the reward is counted against: solving at the optimum is worth
−30 s and every **started batch of three** moves beyond it erodes that by 10 s (−30, −20, −10, 0,
then +10 s, where the slope **stops**): the first wasted move already drops a step — feedback stays
immediate, as the old per-move penalty was — and the next two are absorbed. So an extra move is not
billed separately, it eats into the reward, and a wandering run is capped at +10 s plus the time
actually spent wandering, instead of the old unbounded +10 s per move. SANS-FAUTE is therefore back
in play from the tenth surplus move on, as is the hint (+15 s); the reset is free (it cost 10 s until 2026-12-26, see `REGLES`). The surplus is cumulative over the épreuve and deliberately survives
« Recommencer », which resets the move counter: otherwise going back to the start would always be
worth more than finishing a lost line. `trouveSolution()`
reconstructs the optimal line, used for the hint and the solutions screen — never to arbitrate a
player's move, which is replayed by `deplace()`.

On the results screen, the Echecs and Ricochet solutions are **animated replays** looping like a GIF
(`src/components/Relectures.tsx`, driven by `useLecture()` — pause on manual stepping, no autoplay
under `prefers-reduced-motion`), with the move list kept underneath. Ricochet's static board layers
live in `DecorPlateau` (exported from `Ricochet.tsx`) so the épreuve and the replay draw the same
board; Echecs' `lectureEchecs()` tracks each piece's identity across moves so it slides instead of
blinking. Both consume the same single `rng` draw as the game.

**The weekly challenge chains `MANCHES_DEFI` = 5 targets on a single board** (`genChaine()`), and
the robots are **never re-scattered between them**: where you leave them winning one target is where
the next one starts, which is the whole point — a target reached by parking robots badly makes the
next one dearer. `Enigme` is therefore `{ plateau, depart, manches }`, one `Manche` daily and five
on the challenge, and `genChaine()` only keeps a draw whose five legs all fall in **7–9 moves** —
one notch above the daily 6–8, *and* chained — each
leg measured from the positions the previous leg's *optimal* line leaves behind, for some 43 optimal
moves over the épreuve. That 9 is a budget ceiling, not a taste one: over 30 weeks, 7–9 generates in
~300 ms average / ~610 ms worst, while 8–10 jumps to ~670/1300 ms — past a second on the render loop
the épreuve would start on a stutter — and fails to find its five legs one draw in five, for want of
a far enough target still unused. The player rarely follows that reference line, so a leg's real
objective is recomputed
in-game from their actual robots by `resoutManche()` (depth 11, bounded budget, falling back to the
generated optimal if it runs out) — charging them the gap between their trajectory and the reference
would be unearned. The scale follows the format (`BAREME` in `Ricochet.tsx`): 50 s to win and a
five-move batch on the challenge against 30 s and three daily, so a surplus spread over five targets
doesn't make the reward unreachable by the second one. « Recommencer » restores the start of the
**current leg**, never the épreuve's — won targets are not replayed — and the surplus still survives
it.

### Rafale (`src/games/Rafale.tsx`, `src/games/rafale/`)

WarioWare's gameplay with our own art: ten micro-games in a row (fifteen on the challenge) out of 35 (`microjeux.ts`, `suite.ts`), each one order and
at most three seconds, four lives, +5 s per miss, −20 s (−30) for reaching the
end, +30 s when out. Daily from 2026-12-29, weekly from Monday 2027-01-04. `genRafale()` shuffles `TOUS` and builds each
micro-game before play: **adding, removing or reordering one rewrites past draws**. Eleven of them have variants
(same scene, another order: put the candles out or light them, leave the button alone or press it exactly twice…),
drawn in the factory: changing their odds rewrites past draws too. A `Micro` is a small state machine:
`geste()` gets every gesture in 160×110 coordinates (one canvas is the only target, so the recorder always sees the same
one), `pas(t)` returns what time alone decides *with the exact instant it happened*, never the frame that noticed it.
That, chaining phases on planned instants, reading drags at the recorder's pace and positions to the thousandth, is what
makes a replay end the same. `scripts/rafale-solution.mjs` finds winning gestures for any draw by trial (used to film
the preview); a micro-game it can't solve needs a new kind of attempt there, or a `guide()` (the path to draw).

Everything is in time with the music (`air.ts`, same orchestra): 4 eighth notes of order, 16 of play, 3 of verdict, the eighth note
shrinking twice (`RYTHME`, daily 184 / 162 / 140 ms). The song has eight phrases, one per micro-game, a tone higher at
each step; `airEpreuve()` (`son.ts`) cuts the phrase playing when the next one starts, and the place's own tune stays
silent. `Micro.calme` strips it down for the games where one waits. Sounds: `emet()` from a gesture, `sons` planned
ahead, `echo` after the verdict, `continu` for what never stops (steam, tea); all go through `joueEpreuve()`, so replays
stay mute. `amb` is the scenery's clock: it runs through orders and verdicts, use it for idle motion and `t` for what
is played. In `dessine`, a loss by time out reaches `u >= 0` too: check `issue`, not `u`.

Drawing is a 320×220 canvas, same pixel size as the site's scenery: `decors.ts` reuses the journey's places (`Decor`) at frozen
hours (negative `Moment.cle`) plus interiors, `objets.ts` the objects. Both are painted by `src/lib/matiere.ts`: a shape,
one light from the top left, a hue-shifted ramp (`RAMPES`) and the scenery's Bayer dithering, then an ink outline. Every
drawing is made once on first use and cached (`dessin(key, …)`: the key must name every parameter). The animal in the
scenes is the player's own companion, dressed (`avatar()`); in a replay or a live view, that of whoever played
(`GameProps.look`). It is only a drawing: nothing played may depend on it.

### Atlas and the third-party imagery (`src/lib/geo.ts`)

Atlas is the only épreuve that needs a live third party while you play, so it is the only one with
a real failure surface. Three layers keep it from ever showing a black frame:

1. **Self-hosted libraries.** Leaflet and mapillary-js (~1.1 MB) are loaded by `<script>`, outside
   the bundle — only this épreuve needs them. `scripts/vendor.mjs` copies them from `node_modules`
   to `public/vendor/` on `predev`/`prebuild`; the folder is gitignored, so the 1 MB bundle never
   enters git history (nor a fresh blob per version bump). The version of record is
   `package.json`; the script **fails** if it disagrees with `LEAFLET_VER`/`MAPILLARY_VER` in
   `geo.ts`, which drive the CDN mirror URL — they would otherwise drift in silence. unpkg survives
   only as that mirror, used when the copy is missing (build served without the prebuild, partial
   deploy). The copy goes into a **version-stamped** folder (`vendor/mapillary-4.1.2/`) so
   `public/_headers` can serve it `immutable`: Cloudflare gives unhashed assets
   `max-age=0, must-revalidate`, which cost a measured 325 ms of revalidation per visit — worse
   than the year-long cache unpkg was giving us. `vercel.json` carries the same policy.
2. **Pre-resolved targets.** `scripts/build-atlas.mjs` (`npm run atlas`) resolves each day's
   Mapillary image id ahead of time into `public/atlas.json`, served from our own origin and read
   by `chargeTable()`. It does *not* consult the day's draw — `game7le:${date}:atlas` is defined
   for every date, and resolving all of them (rather than the ~44 % that draw Atlas) frees the
   script from having to import the game registry, at the cost of a file twice the size. It is
   resumable (known keys are skipped), so re-running it to extend the horizon is cheap, and it
   imports `cibleDe`/`chercheCandidats` from `geo.ts` through rolldown rather than reimplementing
   them — a reimplementation would drift from the real draw at the first adjustment. Targets with
   no usable image are deliberately left out of the table.

   **An image being in the bbox response does not mean it can be displayed.** The viewer requests
   `mesh,sfm_cluster,atomic_scale,camera_parameters,camera_type,computed_rotation` in one call, and
   a single field answering 500 fails the whole request, so the image never renders — the player
   just waits out the 7 s fallback. About 2 % of Mapillary images are in that state
   (`sfm_cluster` is the usual culprit), permanently. The script therefore *validates* each
   candidate before keeping it, and walks the ranked candidate list until one passes. It walks it
   **alternating panoramas and flat images**, because the breakage comes in clusters rather than at
   random — in Dubaï every panorama in the neighbourhood is broken and every flat image is fine, so
   going down the list in order burns fifty dead candidates before reaching a live one.

   `--verifier` re-validates entries already in the table and replaces the dead ones; `--depuis
   <date>` bounds that to days not yet played, since an entry is the scoring reference for archive
   replays of that day. `--force` re-resolves everything, past included.
3. **Graceful degradation at runtime.** `resoudreImage()` tries the table, then the localStorage
   cache (`game7le:atlas`, 30-day retention, successes only — memoizing a failure would freeze the
   épreuve on a transient outage), then the adaptive bbox search, whose two passes run in parallel
   under a 4 s per-request timeout and a 12 s total budget. A transport failure *throws* instead of
   returning `null`, so « no coverage here » and « the network is down » are no longer conflated in
   the UI. If mapillary-js can't load, WebGL is missing, or the viewer renders nothing within 7 s,
   `Atlas.tsx` falls back to a **flat photo** (`urlPhoto()`, resolved on demand and never cached —
   Mapillary's URLs are signed and short-lived): the 360° walk is lost, the épreuve stays playable
   and is scored identically.

None of the three is a prerequisite: with no `public/vendor/`, no `atlas.json` and a cold cache,
Atlas behaves exactly as it did before, only slower. Two consequences worth keeping in mind — the
table *tightens* determinism (a runtime resolution depends on the state of Mapillary's imagery at
the moment it happens, so the same day resolved six months apart could score against different
points), and `npm run atlas` has to be re-run periodically or the horizon runs out and the runtime
path silently takes over again.

### Content pipelines (generated, not hand-authored)

`src/data/lexique.ts`, `src/data/definitions.ts`, `src/data/echecs.ts`, and `src/data/pokemon.ts`
are **generated files** committed to the repo, not written by hand — regenerate them via `npm run
lexique` / `npm run echecs` / `npm run pokemon` rather than editing directly:

- `scripts/build-lexique.mjs` downloads Lexique 3.83 (lexique.org) and derives word lists (Le Mot
  solutions/dictionary in 5 and 8 letters, Mélimélo anagram targets in 6 and 8, Croisés crossword
  vocabulary) filtered by frequency and cleanliness. The Croisés pool is split by frequency:
  `CROISES5` (common words, daily grids) vs `CROISES5_RARE` (rarer words, hard-challenge grids).
- `scripts/build-defs.mjs` derives the crossword clues of both Croisés pools from the
  wiktextract dump of the French Wiktionary (kaikki.org, ~366 MB gzipped, cached in `/tmp`), which
  exposes **every** sense of a lemma as plain text. Rather than taking the page's first definition,
  it scores all senses — and the prefixes obtained by cutting them at safe syntactic boundaries —
  to pick the shortest self-contained wording of the word's *main* sense (homograph entries are
  ranked by translation count, since the dump's own order is not by prominence), then masks the
  answer inside its own clue. `src/lib/croisesgen.ts` assembles actual 5×5 grids from that
  word+clue pool at runtime (via the seeded RNG), not from a fixed grid set. The first letter of
  every word (across and down) is pre-filled and locked in `Croises.tsx` — derived from the grid
  alone, with no extra `rng` call, so it doesn't change any day's grid; typing on a locked cell
  skips to the next free one and backspace steps over it.
  **The set of keys in `DEFS5` is frozen**: `croisesgen.ts` builds its grids from
  `CROISES5 ∩ DEFS5`, so adding or removing a word would reshuffle every past day's grid. The
  script therefore keeps exactly the previously published key set (a word whose senses are all
  rejected keeps its old clue) and only reports the words it could add; `--elargir` lifts that,
  and must be treated like a pool change.
- `scripts/build-echecs.mjs` pulls a byte-range slice of the Lichess puzzle database (CC0),
  filtering to no-promotion, rated mate puzzles: `PUZZLES` (mates in 1–2, 700–1600 Elo, daily) and
  `PUZZLES_DIFFICILES` (mates in 2 at 1600–2400 Elo plus mates in 3, hard challenge).
- `scripts/build-pokemon.mjs` fetches Pokémon from PokeAPI into two lists in `src/data/pokemon.ts`:
  `POKEMONS` (gen 1, nº 1–151, daily Pokédle) and `POKEMONS_TOUTES` (all generations, nº 1–1025,
  hard-challenge Pokédle). Each entry: French name, type(s), color, habitat, `generation`, and
  evolution stage / fully-evolved. `POKEMONS` computes stage/fully-evolved over **gen-1-only**
  evolution relationships (a gen-2 baby like Pichu is ignored, and Golbat/Onix/Snorlax count as
  fully evolved) — kept identical to before so the daily draw never shifts; `POKEMONS_TOUTES`
  computes them over the **full** chain. PokeAPI only defines `habitat` up to nº 386 (gens 1–3), so
  the hard Pokédle variant shows a **Génération** clue column instead of Habitat. Sprites for all
  1025 Pokémon are stored under `public/sprites/pokemon/`.

### Security headers (`public/_headers`)

A CSP lets only our own scripts run. A new third-party host for a script, a style, a font or a frame must be added
there; `npm run preview` doesn't apply that file, so check on the deployed site.

### Testing (`scripts/smoke.mjs`, `scripts/full-run.mjs`)

No component/unit test framework — end-to-end via Playwright driving the built app on
`localhost:4183` (`npm run preview` must be running first):

- `smoke.mjs`: loads every page and every game's practice route — plus every hard variant through
  `?mode=difficile`, the only place they are all mounted (a week's défi only draws seven) — and
  asserts no console/page errors.
- `full-run.mjs`: plays through an entire day's draw (7 games) using `page.clock` to fast-forward
  the skip-timer and simulated drag gestures for draw-based games, then checks the results screen
  and localStorage persistence. Because the draw is random per day, it reads the on-screen game
  name at each step and dispatches to a matching action (skip vs. drag) rather than hardcoding an
  order.
