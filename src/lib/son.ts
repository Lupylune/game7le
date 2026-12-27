/**
 * Musique et bruitages, entièrement synthétisés dans le navigateur (Web Audio) :
 * aucun fichier son à charger, aucun droit à demander — les neuf morceaux, un par
 * lieu du voyage (lib/paysage.ts), sont écrits ici, note à note, pour Game7le.
 *
 * Même langage que le décor : deux canaux carrés, un triangle pour la basse, du
 * bruit pour les percussions, comme une console 8 bits, avec un écho par-dessus.
 *
 * Un navigateur refuse de sonner avant un premier geste : le contexte audio
 * n'est créé qu'à ce moment-là (`brancheSon`, appelé par le Layout).
 */
import { BRUITS_JEU, duGeste, duTexte, grainDuTrait, type BruitJeu } from './bruitages';
import { EV_SETTINGS, loadSettings } from './storage';
import { frappe, frequence, sonne } from './synthe';

export type Bruit =
  | 'survol' | 'clic' | 'case' | 'decompte' | 'depart' | 'bonus' | 'malus'
  | 'victoire' | 'passe' | 'defaite' | 'fin' | 'sansfaute';

/* ---------- Partitions ---------- */

interface Morceau {
  bpm: number;
  /** Notes de l'accord, une mesure chacun, de la basse vers l'aigu */
  accords: string[];
  /** Ordre des notes de l'accord égrenées à chaque croche (`.` = silence). Sa
   *  longueur fixe la mesure : 8 croches, ou 6 pour une valse. */
  arpege: string;
  /** Croches où la basse frappe : `1` fondamentale, `5` quinte */
  basse: string;
  /** Mélodie : une croche par jeton, `-` prolonge, `.` se tait ; `|` décore */
  chant: string;
  /** Voix du chant : carrée par défaut */
  timbre?: OscillatorType;
  /** `k` grosse caisse, `s` caisse claire, `h` charleston */
  rythme: string;
  volArpege: number;
  volChant: number;
}

/** Un air par lieu, dans l'ordre du voyage. */
export const MORCEAUX: Morceau[] = [
  // Le lac du départ : une ballade au bord de l'eau, en fa majeur
  {
    bpm: 88,
    accords: ['F3 A3 C4 E4', 'D3 A3 C4 F4', 'Bb2 F3 A3 D4', 'C3 G3 Bb3 E4', 'F3 A3 C4 E4', 'A2 G3 C4 E4', 'Bb2 F3 A3 D4', 'C3 G3 C4 E4', 'D3 A3 C4 F4', 'A2 G3 C4 E4', 'Bb2 F3 A3 D4', 'F3 A3 C4 F4', 'G2 F3 Bb3 D4', 'A2 G3 C4 E4', 'Bb2 F3 A3 D4', 'C3 G3 Bb3 E4'],
    arpege: '0123.321',
    basse: '1...5...',
    chant: `
      A4 - C5 - F5 - E5 C5 | D5 - - - A4 - . . | Bb4 - D5 - F5 - D5 - | E5 - - C5 G4 - . . |
      A4 - C5 - F5 - G5 E5 | C5 - - - G4 - A4 - | Bb4 - A4 - F4 - D4 - | G4 - - - - . . . |
      F5 - - E5 D5 - C5 - | E5 - - D5 C5 - G4 - | D5 - - C5 Bb4 - A4 - | C5 - - - A4 - . . |
      Bb4 - C5 - D5 - F5 - | E5 - D5 - C5 - A4 - | Bb4 - - A4 F4 - G4 - | E4 - G4 - C5 - . .`,
    rythme: 'h...h...',
    volArpege: 0.05,
    volChant: 0.085,
  },
  // La forêt aux lucioles : flûte et sous-bois, mode de mi dorien
  {
    bpm: 80,
    accords: ['E3 B3 D4 G4', 'A2 E3 A3 C#4', 'E3 B3 D4 G4', 'D3 A3 D4 F#4', 'C3 G3 B3 E4', 'G2 D3 B3 D4', 'A2 E3 A3 C#4', 'B2 F#3 A3 E4'],
    arpege: '0.213.21',
    basse: '1.......',
    chant: `
      E5 - - G5 F#5 - E5 - | C#5 - - - E5 - . . | B4 - D5 - G5 - F#5 - | D5 - - - A4 - . . |
      E5 - G5 - B5 - - - | D5 - - B4 G4 - . . | A4 - C#5 - E5 - D5 - | B4 - - - - - . . |
      . . B4 - E5 - F#5 - | E5 - C#5 - A4 - - - | . . G4 - B4 - E5 - | F#5 - - - D5 - . . |
      G5 - F#5 - E5 - B4 - | D5 - - - B4 - . . | C#5 - - B4 A4 - E4 - | F#4 - - - - - . .`,
    timbre: 'triangle',
    rythme: '..h...h.',
    volArpege: 0.04,
    volChant: 0.15,
  },
  // La plaine des moulins : une valse, sol majeur
  {
    bpm: 132,
    accords: ['G2 D3 B3 D4', 'C3 G3 C4 E4', 'D3 A3 D4 F#4', 'G2 D3 B3 D4', 'E3 B3 E4 G4', 'A2 E3 A3 C4', 'D3 A3 C4 F#4', 'G2 D3 B3 D4', 'C3 G3 C4 E4', 'B2 G3 B3 D4', 'A2 E3 A3 C4', 'E3 B3 E4 G4', 'C3 G3 C4 E4', 'D3 A3 C4 F#4', 'G2 D3 B3 D4', 'G2 D3 B3 D4'],
    arpege: '..2.3.',
    basse: '1.....',
    chant: `
      D5 - B4 - G4 - | E5 - - - C5 - | D5 - F#5 - A5 - | G5 - - - D5 - |
      B5 - A5 - G5 - | E5 - - - C5 - | D5 - C5 - A4 - | B4 - - - . . |
      C5 - E5 - G5 - | D5 - - - B4 - | C5 - B4 - A4 - | B4 - - - E4 - |
      E5 - D5 - C5 - | A4 - D5 - F#5 - | G5 - - - - - | . . D5 - E5 - `,
    rythme: 'k.h.h.',
    volArpege: 0.06,
    volChant: 0.075,
  },
  // Le désert des colosses : gamme hijaz sur la
  {
    bpm: 96,
    accords: ['A2 E3 A3 C#4', 'Bb2 F3 Bb3 D4', 'A2 E3 A3 C#4', 'G2 D3 G3 Bb3', 'A2 E3 A3 C#4', 'Bb2 F3 Bb3 D4', 'G2 D3 G3 Bb3', 'A2 E3 A3 C#4'],
    arpege: '0.1.2.1.',
    basse: '1..1..5.',
    chant: `
      A4 - Bb4 C#5 D5 - C#5 Bb4 | D5 - - - F5 - E5 D5 | C#5 - Bb4 - A4 - - - | . . G4 A4 Bb4 - A4 G4 |
      A4 - C#5 - E5 - F5 E5 | D5 - - C#5 Bb4 - D5 - | G5 - F5 D5 Bb4 - A4 G4 | A4 - - - - - . . |
      E5 - - F5 E5 - C#5 - | D5 - Bb4 - F5 - - - | E5 - C#5 Bb4 A4 - - - | . . Bb4 - D5 - G5 - |
      A5 - - G5 E5 - C#5 - | F5 - - E5 D5 - Bb4 - | Bb4 - A4 - G4 - Bb4 - | A4 - - - - - . .`,
    rythme: 'k..hs.k.',
    volArpege: 0.045,
    volChant: 0.07,
  },
  // Les îles célestes : tout en suspension, ré lydien
  {
    bpm: 78,
    accords: ['D3 A3 C#4 F#4', 'E3 B3 E4 G#4', 'D3 A3 C#4 F#4', 'A2 E3 C#4 E4', 'B2 F#3 D4 F#4', 'E3 B3 E4 G#4', 'A2 E3 C#4 E4', 'A2 E3 C#4 E4'],
    arpege: '01232321',
    basse: '1.......',
    chant: `
      F#5 - - - A5 - - - | G#5 - - E5 B4 - - - | C#5 - F#5 - E5 - D5 - | C#5 - - - - - . . |
      D5 - F#5 - B5 - A5 - | G#5 - - - E5 - F#5 G#5 | A5 - - E5 C#5 - E5 - | A4 - - - . . . . |
      A5 - - - F#5 - D5 - | E5 - - - G#5 - - - | F#5 - E5 - C#5 - A4 - | E5 - - - - - . . |
      F#5 - - D5 B4 - D5 - | E5 - G#5 - B5 - - - | A5 - - - E5 - C#5 - | A4 - - - . . . .`,
    timbre: 'sine',
    rythme: '........',
    volArpege: 0.045,
    volChant: 0.17,
  },
  // Les cimes de givre : des clochettes dans le froid, si mineur
  {
    bpm: 68,
    accords: ['B2 F#3 B3 D4', 'G2 D3 B3 D4', 'D3 A3 D4 F#4', 'F#2 C#3 A3 C#4', 'B2 F#3 B3 D4', 'E3 B3 E4 G4', 'F#2 C#3 A#3 C#4', 'B2 F#3 B3 D4'],
    arpege: '3.2.1.2.',
    basse: '1.......',
    chant: `
      F#6 - . . D6 - . . | B5 - - - A5 - G5 - | F#5 - . . A5 - . . | C#6 - - - - - . . |
      D6 - . . F#6 - . . | G6 - - - E6 - B5 - | C#6 - A#5 - F#5 - E5 - | D5 - - - . . . . |
      . . F#5 - B5 - D6 - | D6 - - - B5 - - - | A5 - F#5 - D5 - . . | A5 - - - C#6 - . . |
      B5 - - - F#5 - . . | E5 - G5 - B5 - - - | A#5 - - - C#6 - - - | B5 - - - . . . .`,
    timbre: 'triangle',
    rythme: '........',
    volArpege: 0.04,
    volChant: 0.11,
  },
  // Les terres de braise : tambours et course, do mineur
  {
    bpm: 124,
    accords: ['C3 G3 C4 Eb4', 'C3 G3 C4 Eb4', 'Ab2 Eb3 Ab3 C4', 'Bb2 F3 Bb3 D4', 'C3 G3 C4 Eb4', 'F2 C3 F3 Ab3', 'G2 D3 G3 B3', 'G2 D3 G3 B3'],
    arpege: '02132312',
    basse: '1.11.15.',
    chant: `
      . . C5 - Eb5 - D5 C5 | G4 - - - . . G4 - | C5 - Eb5 - Ab5 - G5 - | F5 - - D5 Bb4 - . . |
      Eb5 - D5 C5 G5 - - - | Ab5 - G5 F5 C5 - F5 - | D5 - - - B4 - D5 - | G4 - - - . . . . |
      G5 - - Eb5 C5 - Eb5 - | G5 - Ab5 G5 F5 - Eb5 - | C5 - - - Eb5 - C5 - | D5 - F5 - Bb5 - . . |
      G5 - Eb5 - C5 - G4 - | Ab4 - C5 - F5 - - - | D5 - Eb5 D5 B4 - G4 - | B4 - - - D5 - . .`,
    rythme: 'k.hhs.kh',
    volArpege: 0.036,
    volChant: 0.06,
  },
  // La citadelle du dragon : orgue et créneaux, fa mineur
  {
    bpm: 104,
    accords: ['F2 C3 F3 Ab3', 'Db3 Ab3 Db4 F4', 'Bb2 F3 Bb3 Db4', 'C3 G3 C4 E4', 'F2 C3 F3 Ab3', 'Db3 Ab3 Db4 F4', 'C3 G3 Bb3 E4', 'C3 G3 C4 E4'],
    arpege: '01230321',
    basse: '1...1.5.',
    chant: `
      F5 - Ab5 G5 F5 - C5 - | Db5 - - F5 Ab4 - - - | Bb4 - Db5 - F5 - Eb5 Db5 | C5 - E5 - G4 - - - |
      C5 - F5 - Ab5 - C6 - | Bb5 - Ab5 - F5 - Db5 - | E5 - F5 - G5 - Bb5 - | G5 - - - E5 - . . |
      Ab5 - - G5 F5 - - - | F5 - Eb5 Db5 Ab4 - Db5 - | F5 - Db5 - Bb4 - - - | G4 - C5 - E5 - G5 - |
      F5 - C5 - Ab4 - F4 - | Ab4 - Db5 - F5 - Ab5 - | G5 - - F5 E5 - C5 - | E5 - - - C5 - . .`,
    rythme: 'k...s...',
    volArpege: 0.042,
    volChant: 0.065,
  },
  // Le sanctuaire de l'aube : on est arrivés, do majeur
  {
    bpm: 100,
    accords: ['C3 G3 C4 E4', 'G2 D3 B3 D4', 'A2 E3 A3 C4', 'F2 C3 A3 C4', 'C3 G3 C4 E4', 'F2 C3 A3 C4', 'G2 D3 B3 F4', 'C3 G3 C4 E4'],
    arpege: '01232123',
    basse: '1...5...',
    chant: `
      G4 - C5 - E5 - D5 C5 | D5 - - B4 G4 - - - | C5 - E5 - A5 - G5 E5 | F5 - - - A4 - C5 - |
      E5 - G5 - C6 - B5 G5 | A5 - - F5 C5 - F5 - | G5 - F5 - D5 - B4 - | C5 - - - - - . . |
      E5 - - F5 G5 - E5 - | D5 - - E5 D5 - B4 - | C5 - - D5 E5 - A4 - | C5 - - - F5 - - - |
      G5 - E5 - C5 - G4 - | A4 - C5 - F5 - A5 - | B5 - - A5 G5 - D5 - | E5 - - - C5 - . .`,
    rythme: 'k.h.s.h.',
    volArpege: 0.045,
    volChant: 0.08,
  },
];

/** Chant aplati : pour chaque croche, la note qui commence et sa durée en croches. */
function lisChant(chant: string): ({ note: string; duree: number } | null)[] {
  const jetons = chant.split(/[\s|]+/).filter(Boolean);
  return jetons.map((j, i) => {
    if (j === '-' || j === '.') return null;
    let duree = 1;
    while (jetons[i + duree] === '-') duree++;
    return { note: j, duree };
  });
}

/* ---------- Musique ---------- */

const chants = new Map<Morceau, ReturnType<typeof lisChant>>();
/** Programme la croche numéro `pas` du morceau à l'instant `t`. */
export function programme(ctx: BaseAudioContext, sortie: AudioNode, m: Morceau, pas: number, t: number) {
  const croche = 30 / m.bpm;
  const mesure = m.arpege.length;
  const i = pas % mesure;
  const accord = m.accords[Math.floor(pas / mesure) % m.accords.length].split(' ');
  if (m.arpege[i] !== '.') {
    sonne(ctx, sortie, { onde: 'carree', f: frequence(accord[+m.arpege[i]]) * 2, t, duree: croche * 0.7, vol: m.volArpege });
  }
  if (m.basse[i] !== '.') {
    const f = frequence(accord[0]) * (m.basse[i] === '5' ? 1.5 : 1);
    const longueur = m.basse.slice(i + 1).search(/[15]/);
    sonne(ctx, sortie, { onde: 'triangle', f, t, duree: croche * 0.9 * (longueur < 0 ? mesure - i : longueur + 1), vol: 0.17, attaque: 0.015 });
  }
  if (!chants.has(m)) chants.set(m, lisChant(m.chant));
  const chant = chants.get(m)!;
  const n = chant[pas % chant.length];
  if (n) sonne(ctx, sortie, { onde: m.timbre ?? 'carree', f: frequence(n.note), t, duree: croche * n.duree * 0.92, vol: m.volChant, attaque: 0.02 });
  const r = m.rythme[i];
  if (r === 'k') sonne(ctx, sortie, { onde: 'triangle', f: 130, vers: 45, t, duree: 0.09, vol: 0.2 });
  if (r === 's') frappe(ctx, sortie, t, { type: 'bandpass', f: 1800, duree: 0.09, vol: 0.05 });
  if (r === 'h') frappe(ctx, sortie, t, { type: 'highpass', f: 7000, duree: 0.035, vol: 0.022 });
}

/* ---------- Bruitages ---------- */

function suite(ctx: BaseAudioContext, sortie: AudioNode, t: number, notes: string, pas: number, vol: number, derniere = pas) {
  const l = notes.split(' ');
  l.forEach((n, i) => {
    if (n !== '.') sonne(ctx, sortie, { onde: 'carree', f: frequence(n), t: t + i * pas, duree: i === l.length - 1 ? derniere : pas * 0.85, vol });
  });
}

export const BRUITS: Record<Bruit, (ctx: BaseAudioContext, s: AudioNode, t: number) => void> = {
  // Entendu à chaque passage de souris : une goutte, bien plus basse que le clic
  survol: (c, s, t) => sonne(c, s, { onde: 'triangle', f: frequence('E5'), vers: frequence('A5'), t, duree: 0.04, vol: 0.05, attaque: 0.004 }),
  clic: (c, s, t) => suite(c, s, t, 'E5 B5', 0.045, 0.1),
  // Le « toc » neutre des boutons d'une épreuve (Vérifier, Indice…) ; les plateaux,
  // eux, ont chacun leur matière (lib/bruitages.ts).
  case: (c, s, t) => {
    const v = 0.9 + Math.random() * 0.2;
    frappe(c, s, t, { type: 'bandpass', f: 1900 * v, duree: 0.014, vol: 0.038 });
    sonne(c, s, { onde: 'sine', f: 210 * v, vers: 120 * v, t, duree: 0.022, vol: 0.038, attaque: 0.002 });
  },
  decompte: (c, s, t) => sonne(c, s, { onde: 'carree', f: frequence('A4'), t, duree: 0.12, vol: 0.13 }),
  depart: (c, s, t) => sonne(c, s, { onde: 'carree', f: frequence('A5'), t, duree: 0.32, vol: 0.13 }),
  bonus: (c, s, t) => suite(c, s, t, 'B5 E6', 0.07, 0.11, 0.22),
  malus: (c, s, t) => suite(c, s, t, 'E3 C3', 0.1, 0.17, 0.16),
  victoire: (c, s, t) => suite(c, s, t, 'C5 E5 G5 C6 . E6', 0.075, 0.12, 0.4),
  passe: (c, s, t) => suite(c, s, t, 'G4 E4 D4', 0.09, 0.11, 0.2),
  defaite: (c, s, t) => suite(c, s, t, 'E4 Eb4 D4 Db4', 0.13, 0.12, 0.45),
  fin: (c, s, t) => {
    suite(c, s, t, 'G4 C5 E5 G5 . E5 G5', 0.11, 0.12, 0.8);
    suite(c, s, t, 'E4 G4 C5 E5 . C5 E5', 0.11, 0.07, 0.8);
    sonne(c, s, { onde: 'triangle', f: frequence('C3'), t: t + 0.66, duree: 0.8, vol: 0.2 });
  },
  sansfaute: (c, s, t) => {
    suite(c, s, t, 'G4 C5 E5 G5 . E5 G5 C6 . B5 C6 E6 . G6', 0.1, 0.12, 1.1);
    suite(c, s, t, 'E4 G4 C5 E5 . C5 E5 G5 . F5 G5 C6 . E6', 0.1, 0.07, 1.1);
    for (const [n, d] of [['C3', 0.6], ['G2', 0.9], ['C3', 1.3]] as const)
      sonne(c, s, { onde: 'triangle', f: frequence(n), t: t + d, duree: n === 'G2' ? 0.3 : 0.6, vol: 0.2 });
  },
};

/* ---------- Console : une seule pour toute l'app ---------- */

interface Console {
  ctx: AudioContext;
  general: GainNode;
  bruits: GainNode;
  musique: GainNode;
}
let consoleSon: Console | null = null;

/** Un passe-bas adoucit les ondes carrées, un écho donne de l'espace. */
export function monteSortie(ctx: BaseAudioContext, vers: AudioNode) {
  const entree = ctx.createGain();
  const doux = ctx.createBiquadFilter();
  doux.type = 'lowpass';
  doux.frequency.value = 3200;
  const echo = ctx.createDelay(1);
  echo.delayTime.value = 0.34;
  const retour = ctx.createGain();
  retour.gain.value = 0.32;
  const envoi = ctx.createGain();
  envoi.gain.value = 0.28;
  entree.connect(doux).connect(vers);
  doux.connect(envoi).connect(echo).connect(vers);
  echo.connect(retour).connect(echo);
  return entree;
}

/** Rang du lieu dont on joue l'air ; -1 : silence */
let lieu = 0;
/** Épreuve en cours ; nul hors du jeu, y compris pendant la relecture d'un run. */
let epreuve: string | null = null;
let piste: { nom: number; gain: GainNode; pas: number; prochain: number } | null = null;

/** Croches programmées d'avance : assez pour survivre à un hoquet du rendu. */
const AVANCE_S = 0.35;
const FONDU_S = 0.9;

function avance() {
  if (!consoleSon || !piste || piste.nom < 0) return;
  const { ctx } = consoleSon;
  if (ctx.state !== 'running') return;
  const m = MORCEAUX[piste.nom];
  // onglet resté en veille : on repart d'ici au lieu de rattraper le retard
  if (piste.prochain < ctx.currentTime) piste.prochain = ctx.currentTime + 0.05;
  while (piste.prochain < ctx.currentTime + AVANCE_S) {
    programme(ctx, piste.gain, m, piste.pas++, piste.prochain);
    piste.prochain += 30 / m.bpm;
  }
}

/** Accorde ce qui joue au lieu, à l'épreuve et aux réglages, en fondu enchaîné. */
function accorde() {
  if (!consoleSon) return;
  const { ctx, general, bruits, musique } = consoleSon;
  const s = loadSettings();
  const t = ctx.currentTime;
  // au carré : l'oreille entend le volume en logarithme
  general.gain.setTargetAtTime((s.volume / 100) ** 2 * 2, t, 0.03);
  bruits.gain.setTargetAtTime(s.son && s.bruitages ? 1 : 0, t, 0.02);
  const nom = s.son && s.musique ? lieu : -1;
  // pendant une épreuve l'air passe au second plan : on réfléchit par-dessus
  musique.gain.setTargetAtTime(epreuve ? 0.6 : 1, t, 0.4);
  if (piste?.nom === nom) return;
  if (piste) {
    const ancien = piste.gain;
    ancien.gain.setTargetAtTime(0, t, FONDU_S / 3);
    window.setTimeout(() => ancien.disconnect(), 2500);
  }
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, t);
  gain.gain.setTargetAtTime(1, t, FONDU_S / 3);
  gain.connect(musique);
  piste = { nom, gain, pas: 0, prochain: t + 0.1 };
}

/**
 * Appelé à chaque geste tant que le son ne sort pas. Un seul essai ne suffit
 * pas : selon le navigateur, le geste n'autorise le son qu'au relâcher, ou la
 * première demande reste sans réponse (constaté sur Brave, muet jusqu'à ce
 * qu'on change d'onglet).
 */
function demarre() {
  if (consoleSon) {
    if (consoleSon.ctx.state !== 'running' && !document.hidden) void consoleSon.ctx.resume().catch(() => {});
    return;
  }
  try {
    const ctx = new AudioContext({ latencyHint: 'interactive' });
    const general = ctx.createGain();
    general.gain.value = 0;
    // garde-fou : une fanfare par-dessus la musique ne doit pas saturer
    const limite = ctx.createDynamicsCompressor();
    limite.threshold.value = -10;
    limite.ratio.value = 8;
    general.connect(limite).connect(ctx.destination);
    const bruits = ctx.createGain();
    bruits.connect(general);
    consoleSon = { ctx, general, bruits, musique: monteSortie(ctx, general) };
    void ctx.resume().catch(() => {});
    accorde();
    surveille();
  } catch {
    /* pas de Web Audio : le jeu se joue en silence */
  }
}

/** Contexte qui se dit en marche mais dont l'horloge est figée : rien ne sort.
 *  L'arrêter puis le relancer le débloque, comme le fait un changement d'onglet. */
function surveille(avant = -1) {
  window.setTimeout(() => {
    const ctx = consoleSon?.ctx;
    if (!ctx) return;
    if (ctx.state !== 'running' || document.hidden) return surveille();
    if (ctx.currentTime > avant && avant >= 0) return; // l'horloge avance : tout va bien
    if (avant >= 0) void ctx.suspend().then(() => ctx.resume()).catch(() => {});
    surveille(ctx.currentTime);
  }, 400);
}

let dernier: { b: Bruit | BruitJeu; t: number } | null = null;
/** `k` : hauteur, pour les recettes qui en ont une */
export function joue(b: Bruit | BruitJeu, k?: number) {
  if (!consoleSon) return;
  const { ctx, bruits } = consoleSon;
  if (ctx.state !== 'running') return;
  if (b === 'malus' && air) return; // la musique de l'épreuve dit déjà le raté (Rafale)
  // Deux fois le même son au même instant (effets rejoués par StrictMode,
  // rafale de touches) : un seul suffit.
  if (dernier?.b === b && ctx.currentTime - dernier.t < 0.04) return;
  dernier = { b, t: ctx.currentTime };
  const recette: (typeof BRUITS_JEU)[BruitJeu] | (typeof BRUITS)[Bruit] = b in BRUITS ? BRUITS[b as Bruit] : BRUITS_JEU[b as BruitJeu];
  (recette as (c: BaseAudioContext, s: AudioNode, t: number, k?: number) => void)(ctx, bruits, ctx.currentTime + 0.005, k);
}

/** Un bruit que l'épreuve déclenche elle-même (explosion, lettre révélée). Muet
 *  si ce n'est pas elle qu'on joue : une relecture monte aussi le composant. */
export function joueEpreuve(id: string, b: BruitJeu, k?: number) {
  if (epreuve === id) joue(b, k);
}

let air: GainNode | null = null;
/** Coupe net ce que l'épreuve jouait, sans claquement. */
function coupeAir() {
  if (!air || !consoleSon) return;
  const ancien = air;
  air = null;
  ancien.gain.setTargetAtTime(0, consoleSon.ctx.currentTime, 0.012);
  window.setTimeout(() => ancien.disconnect(), 400);
}
/**
 * Musique qu'une épreuve joue elle-même, phrase à phrase, à la place de l'air du
 * lieu (Rafale). La phrase en cours est coupée par la suivante. Muet en relecture.
 */
export function airEpreuve(id: string, ecrit: (c: BaseAudioContext, s: AudioNode, t: number) => void) {
  if (epreuve !== id || !consoleSon) return;
  const { ctx, general } = consoleSon;
  coupeAir();
  const s = loadSettings();
  if (ctx.state !== 'running' || !s.son || !s.musique) return;
  air = ctx.createGain();
  air.gain.value = 0.8;
  // adoucie comme les airs du voyage, mais sans leur écho, qui brouillerait un tempo aussi vif
  const doux = ctx.createBiquadFilter();
  doux.type = 'lowpass';
  doux.frequency.value = 3400;
  air.connect(doux).connect(general);
  ecrit(ctx, air, ctx.currentTime + 0.015);
}

/** L'air du lieu où se trouve le renard ; `jeu` : l'épreuve en cours, s'il y en a une. */
export function ambianceLieu(rang: number, jeu: string | null) {
  // Tempo demande de sentir une durée : une musique y battrait la mesure.
  // Rafale joue la sienne, au rythme de ses micro-jeux (`airEpreuve`).
  lieu = jeu === 'tempo' || jeu === 'rafale' ? -1 : rang;
  if (jeu !== epreuve) coupeAir();
  epreuve = jeu;
  accorde();
}

/** Ce qui sonne quand la souris y entre */
const SURVOLES = ':is(.touche, .btn, .icon-btn, .lb-tab):not(:disabled)';

const GESTES = ['mousedown', 'pointerup', 'touchend', 'click'];

/**
 * Branche le son sur la fenêtre. Seuls les gestes réels comptent (`isTrusted`) :
 * la relecture d'un run, faite d'événements synthétiques, reste muette. Le bruit
 * dépend du jeu et du geste, jamais de sa justesse.
 */
export function brancheSon(): () => void {
  const bruite = (b: Bruit | BruitJeu | null) => b && joue(b);
  let frappeA = 0; // dernier `keydown` entendu, pour ne pas doubler avec `input`
  let trait: { x: number; y: number; case: Element | null } | null = null;

  const presse = (e: PointerEvent) => {
    if (!e.isTrusted) return;
    demarre();
    if (!epreuve || !(e.target instanceof Element) || !e.target.closest('.game-area')) return;
    trait = { x: e.clientX, y: e.clientY, case: e.target.closest('[data-i]') };
    bruite(duGeste(epreuve, 'presse', e.target, e));
  };
  // Au survol d'un bouton, à la souris seulement, et jamais pendant une épreuve.
  // Un bouton qui arrive sous un curseur immobile (défilement, changement de
  // page) n'est pas un survol : la position n'a pas bougé depuis le dernier geste.
  let curseur = { x: -1, y: -1 };
  let survolA = 0;
  const survole = (e: PointerEvent) => {
    if (!e.isTrusted || e.pointerType !== 'mouse' || e.buttons || epreuve) return;
    if (e.clientX === curseur.x && e.clientY === curseur.y) return;
    const bouton = e.target instanceof Element && e.target.closest(SURVOLES);
    if (!bouton || (e.relatedTarget instanceof Node && bouton.contains(e.relatedTarget))) return;
    if (e.timeStamp - survolA < 60) return;
    survolA = e.timeStamp;
    joue('survol');
  };
  const glisse = (e: PointerEvent) => {
    curseur = { x: e.clientX, y: e.clientY };
    if (!e.isTrusted || !trait || !epreuve || !e.buttons) return;
    bruite(grainDuTrait(epreuve, trait, e));
  };
  const lache = (e: PointerEvent) => {
    if (!e.isTrusted || !trait || !epreuve) return;
    // la capture du pointeur fige `target` : on relit ce qu'il y a dessous
    const sous = document.elementFromPoint(e.clientX, e.clientY);
    const bouge = Math.hypot(e.clientX - trait.x, e.clientY - trait.y) > 8;
    const change = sous?.closest('[data-i]') !== trait.case;
    trait = null;
    if (sous && bouge && change) bruite(duGeste(epreuve, 'lache', sous, e));
    else if (sous && bouge && epreuve === 'ratiole') bruite('coupe');
  };
  const clic = (e: MouseEvent) => {
    if (!e.isTrusted || !(e.target instanceof Element) || e.target.closest('.game-area')) return;
    if (e.target.closest('button:not(:disabled), a[href], select')) joue('clic');
  };
  const touche = (e: KeyboardEvent) => {
    if (!e.isTrusted) return;
    demarre();
    if (!epreuve || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !document.querySelector('.game-area')) return;
    if (e.target instanceof Element && e.target.closest('[data-hors-jeu]')) return;
    // champ verrouillé (lettres encore à mémoriser) : la frappe ne va nulle part
    if (/melimelo|pokedle/.test(epreuve) && !(e.target instanceof HTMLInputElement)) return;
    const b = duTexte(epreuve, e.key);
    if (b) frappeA = e.timeStamp;
    bruite(b);
  };
  // Les claviers virtuels d'Android n'annoncent pas la touche au `keydown` : le
  // caractère n'arrive que par `input`.
  const saisie = (e: Event) => {
    if (!e.isTrusted || !epreuve || !(e instanceof InputEvent) || e.timeStamp - frappeA < 60) return;
    if (!(e.target instanceof Element) || !e.target.closest('.game-area')) return;
    bruite(duTexte(epreuve, e.inputType.startsWith('delete') ? 'Backspace' : (e.data?.slice(-1) ?? '')));
  };
  // Le relâcher et le clic : au doigt surtout, c'est là que le geste compte
  const reveille = (e: Event) => {
    if (e.isTrusted) demarre();
  };
  const visibilite = () => {
    if (!consoleSon) return;
    void (document.hidden ? consoleSon.ctx.suspend() : consoleSon.ctx.resume());
  };
  const id = window.setInterval(avance, 100);
  window.addEventListener('pointerdown', presse, true);
  window.addEventListener('pointerover', survole, { capture: true, passive: true });
  window.addEventListener('pointermove', glisse, { capture: true, passive: true });
  window.addEventListener('pointerup', lache, true);
  for (const g of GESTES) window.addEventListener(g, reveille, true);
  window.addEventListener('input', saisie, true);
  window.addEventListener('click', clic, true);
  window.addEventListener('keydown', touche, true);
  window.addEventListener(EV_SETTINGS, accorde);
  document.addEventListener('visibilitychange', visibilite);
  return () => {
    clearInterval(id);
    window.removeEventListener('pointerdown', presse, true);
    window.removeEventListener('pointerover', survole, true);
    window.removeEventListener('pointermove', glisse, true);
    window.removeEventListener('pointerup', lache, true);
    for (const g of GESTES) window.removeEventListener(g, reveille, true);
    window.removeEventListener('input', saisie, true);
    window.removeEventListener('click', clic, true);
    window.removeEventListener('keydown', touche, true);
    window.removeEventListener(EV_SETTINGS, accorde);
    document.removeEventListener('visibilitychange', visibilite);
  };
}
