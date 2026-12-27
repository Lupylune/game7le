/**
 * La musique de Rafale, taillée sur les micro-jeux : quatre croches de lancement sous
 * le mot d'ordre, deux mesures de jeu, trois croches de verdict. Chaque micro-jeu
 * joue la phrase suivante d'une même chanson de huit phrases ; à chaque
 * accélération, elle monte d'un ton. Une phrase est coupée dès que le micro-jeu
 * s'achève : le verdict tombe toujours en mesure. Le petit orchestre des airs du voyage
 * (`lib/orchestre`) la joue, et elle s'ouvre sur le motif du lac, à toute allure.
 */
import { joueNote, tape, type Instrument } from '../../lib/orchestre';
import { frequence } from '../../lib/synthe';

type Ctx = BaseAudioContext;

interface Phrase {
  /** Deux accords, un par mesure : fondamentale de basse, puis trois notes */
  accords: [string, string];
  /** Seize croches ; `-` prolonge, `.` se tait */
  chant: string;
}

const CHANSON: Phrase[] = [
  { accords: ['C2 E4 G4 B4', 'A1 E4 G4 C5'], chant: 'E5 B5 . G5 C6 . D6 B5 . G5 A5 . E5 G5 C5 .' },
  { accords: ['F1 E4 A4 C5', 'F1 D4 Ab4 C5'], chant: 'A5 . C6 A5 . E6 . C6 D6 . C6 Ab5 . F5 Ab5 .' },
  { accords: ['E2 D4 G4 B4', 'A1 E4 G4 C#5'], chant: 'B5 . G5 B5 . D6 B5 G5 C#6 . E6 . C#6 A5 G5 .' },
  { accords: ['D2 F4 A4 C5', 'G1 F4 B4 D5'], chant: 'A5 F5 . A5 D6 . C6 A5 . B5 D6 . B5 G5 F5 .' },
  { accords: ['A1 E4 A4 C5', 'F1 E4 A4 C5'], chant: 'C6 . A5 E5 . A5 C6 . D6 C6 . A5 . F5 A5 .' },
  { accords: ['G1 E4 G4 C5', 'G1 D4 G4 B4'], chant: 'E6 . C6 . G5 C6 E6 . D6 . B5 G5 . B5 D6 .' },
  { accords: ['Ab1 Eb4 Ab4 C5', 'Bb1 F4 Bb4 D5'], chant: 'Eb6 . C6 Ab5 . C6 Eb6 . F6 . D6 Bb5 . D6 F6 .' },
  { accords: ['C2 E4 G4 C5', 'G1 F4 B4 D5'], chant: 'E6 - C6 . G5 . E5 G5 B5 . D6 . B5 G5 . .' },
];

/** Un ton par palier */
const hausse = (palier: number) => 2 ** ((palier * 2) / 12);
const notesDe = (accord: string, h: number) => accord.split(' ').map((n) => frequence(n) * h);

/** Le lancement : un roulement et trois notes qui montent vers le premier temps. */
export function lancement(c: Ctx, s: AudioNode, t: number, i: number, palier: number, croche: number, vite: boolean) {
  const q = croche / 1000;
  const h = hausse(palier);
  const [, ...notes] = notesDe(CHANSON[i % CHANSON.length].accords[0], h);
  notes.forEach((f, k) => joueNote(c, s, 'cuivre', t + (k + 1) * q, q * 0.6, f * (vite ? 2 : 1), 0.1 + k * 0.03));
  tape(c, s, t, 'K');
  for (const [k, quoi] of [[1, 'h'], [2, 's'], [3, 's'], [3.5, 'S']] as const) tape(c, s, t + k * q, quoi);
  if (vite) for (let k = 0; k < 8; k++) joueNote(c, s, 'boite', t + (k * q) / 2, q * 0.4, frequence('G5') * h * 2 ** (k / 12), 0.1);
}

/** Les deux mesures du micro-jeu. `calme` : basse et charleston seuls, pour qui doit guetter. */
export function phrase(c: Ctx, s: AudioNode, t: number, i: number, palier: number, croche: number, calme: boolean) {
  const q = croche / 1000;
  const h = hausse(palier);
  const { accords, chant } = CHANSON[i % CHANSON.length];
  accords.forEach((a, m) => {
    const [basse, ...notes] = notesDe(a, h);
    const t0 = t + m * 8 * q;
    // la basse claque sur l'octave, à contretemps
    for (const [k, d, f, v] of [[0, 1.4, 2, 1.15], [1.5, 0.4, 4, 0.6], [2, 0.8, 2, 0.8], [3, 0.5, 4, 0.8], [4, 1.2, 2, 1], [5.5, 0.4, 3, 0.7], [6, 0.8, 4, 0.85], [7, 0.8, 3, 0.75]]) {
      if (calme && k % 4) continue;
      joueNote(c, s, 'basse', t0 + k * q, d * q, basse * f, 0.15 * v);
    }
    if (calme) return;
    for (const k of [1, 2.5, 5, 6.5]) for (const f of notes) joueNote(c, s, 'piano', t0 + k * q, q * 0.5, f, 0.05);
    // des cuivres en réponse, au bout de la phrase
    if (m && i % 2) for (const k of [6, 7]) for (const f of notes.slice(1)) joueNote(c, s, 'cuivre', t0 + k * q, q * 0.45, f, 0.075);
  });
  const l = chant.split(' ');
  if (!calme)
    l.forEach((n, k) => {
      if (n === '.' || n === '-') return;
      let duree = 1;
      while (l[k + duree] === '-') duree++;
      joueNote(c, s, 'pulsar', t + k * q, duree * q * 0.85, frequence(n) * h, 0.19);
      // la seconde moitié de la chanson gagne un tintement
      if (i % CHANSON.length > 3) joueNote(c, s, 'boite', t + k * q, q, frequence(n) * h, 0.045);
    });
  for (let k = 0; k < 16; k++) {
    if (k % 8 === 0 || (!calme && (k % 8 === 3 || k % 8 === 5))) tape(c, s, t + k * q, k % 8 ? 'k' : 'K');
    if (k % 4 === 2 && !calme) tape(c, s, t + k * q, 'S');
    tape(c, s, t + k * q, k % 2 ? 'H' : 'h');
    // la mèche arrive au bout : le charleston se dédouble, la caisse roule
    if (k >= 11) tape(c, s, t + (k + 0.5) * q, 'H');
    if (k >= 13) for (const e of [0, 0.5]) tape(c, s, t + (k + e) * q, k > 14 ? 'S' : 's');
  }
}

/** Trois croches pour dire ce qu'il en est, dans l'accord de la phrase coupée */
export function verdict(c: Ctx, s: AudioNode, t: number, i: number, palier: number, croche: number, gagne: boolean) {
  const q = croche / 1000;
  const notes = notesDe(CHANSON[i % CHANSON.length].accords[0], hausse(palier));
  const note = (par: Instrument, k: number, d: number, f: number, v: number) => joueNote(c, s, par, t + k * q, d * q, f, v);
  if (gagne) {
    [notes[1], notes[2], notes[3], notes[1] * 2].forEach((f, k) => {
      note('pulsar', k * 0.5, k === 3 ? 1.1 : 0.42, f * 2, 0.17);
      note('boite', k * 0.5, 1, f * 2, 0.08);
    });
    for (const f of notes.slice(1)) note('cuivre', 1.5, 1, f, 0.09);
    note('basse', 1.5, 1, notes[0] * 2, 0.17);
    tape(c, s, t, 'K');
    tape(c, s, t + q * 1.5, 'K');
    tape(c, s, t + q * 1.5, 'o');
    return;
  }
  [1, 0.944, 0.84, 0.63].forEach((k, n) => note('cuivre', n * 0.6, n === 3 ? 1.1 : 0.5, notes[1] * k, 0.17));
  note('basse', 1.8, 1.1, notes[0] * 1.5, 0.17);
  tape(c, s, t, 'S');
  tape(c, s, t + q * 1.8, 'G');
}

/** La dernière cadence */
export function finale(c: Ctx, s: AudioNode, t: number, palier: number, gagne: boolean) {
  const h = hausse(palier);
  const q = 0.105;
  const suite = gagne ? 'E5 B5 G5 C6 . D6 B5 C6' : 'C5 B4 Bb4 A4 . Ab4 . G4';
  suite.split(' ').forEach((n, k, l) => {
    if (n === '.') return;
    const duree = k === l.length - 1 ? 0.55 : q * 0.85;
    joueNote(c, s, gagne ? 'pulsar' : 'cuivre', t + k * q, duree, frequence(n) * h, 0.19);
    if (gagne) joueNote(c, s, 'boite', t + k * q, duree, frequence(n) * h * 2, 0.05);
  });
  for (const n of (gagne ? 'E4 G4 C5' : 'B3 D4 F4').split(' ')) joueNote(c, s, 'cuivre', t + 7 * q, 0.55, frequence(n) * h, 0.1);
  for (const [k, n] of gagne ? [[0, 'C3'], [4, 'G2'], [7, 'C3']] as const : [[0, 'F2'], [4, 'D3'], [7, 'G2']] as const)
    joueNote(c, s, 'basse', t + k * q, k === 7 ? 0.55 : q * 2.5, frequence(n) * h, 0.17);
  for (const k of gagne ? [0, 2, 4, 5, 6] : [0, 4]) tape(c, s, t + k * q, 's');
  tape(c, s, t + 7 * q, 'S');
  tape(c, s, t + 7 * q, gagne ? 'z' : 'g');
}
