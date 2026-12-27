/**
 * La musique de Rafale, taillée sur les micro-jeux : quatre croches de lancement sous
 * le mot d'ordre, deux mesures de jeu, trois croches de verdict. Chaque micro-jeu
 * joue la phrase suivante d'une même chanson de huit phrases ; à chaque
 * accélération, elle monte d'un ton. Une phrase est coupée dès que le micro-jeu
 * s'achève : le verdict tombe toujours en mesure.
 */
import { frappe, frequence, sonne } from '../../lib/synthe';

type Ctx = BaseAudioContext;

interface Phrase {
  /** Deux accords, un par mesure : fondamentale de basse, puis trois notes */
  accords: [string, string];
  /** Seize croches ; `-` prolonge, `.` se tait */
  chant: string;
}

const CHANSON: Phrase[] = [
  { accords: ['C2 E4 G4 C5', 'A1 E4 A4 C5'], chant: 'E5 . E5 G5 . E5 D5 C5 E5 . A5 G5 . E5 C5 .' },
  { accords: ['F1 F4 A4 C5', 'G1 F4 G4 B4'], chant: 'A5 . F5 A5 . C6 A5 F5 G5 . B5 G5 . D5 F5 .' },
  { accords: ['E2 E4 G4 B4', 'A1 E4 A4 C5'], chant: 'G5 . B5 G5 . E5 . G5 A5 - C6 A5 . E5 . .' },
  { accords: ['D2 F4 A4 D5', 'G1 F4 G4 B4'], chant: 'F5 A5 D6 . A5 F5 . A5 G5 . F5 D5 . B4 D5 .' },
  { accords: ['C2 E4 G4 C5', 'E2 E4 G#4 B4'], chant: 'C6 . G5 E5 . G5 C6 . B5 . G#5 E5 . G#5 B5 .' },
  { accords: ['A1 E4 A4 C5', 'F1 F4 A4 C5'], chant: 'C6 - A5 . E5 . A5 C6 D6 - C6 . A5 F5 . .' },
  { accords: ['D2 F4 A4 C5', 'D#2 F#4 A4 C5'], chant: 'D5 F5 A5 . C6 . A5 F5 D#5 F#5 A5 . C6 . A5 .' },
  { accords: ['G1 E4 G4 C5', 'G1 F4 G4 B4'], chant: 'G5 . E5 G5 . C6 . G5 B5 . D6 B5 . G5 . .' },
];

/** Un ton par palier */
const hausse = (palier: number) => 2 ** ((palier * 2) / 12);

const caisse = (c: Ctx, s: AudioNode, t: number, vol = 0.2) => sonne(c, s, { onde: 'triangle', f: 150, vers: 46, t, duree: 0.08, vol });
const claire = (c: Ctx, s: AudioNode, t: number, vol = 0.055) => {
  frappe(c, s, t, { type: 'bandpass', f: 1900, duree: 0.085, vol });
  sonne(c, s, { onde: 'triangle', f: 240, vers: 150, t, duree: 0.03, vol: vol * 0.8 });
};
const charley = (c: Ctx, s: AudioNode, t: number, vol = 0.022) => frappe(c, s, t, { type: 'highpass', f: 7200, duree: 0.03, vol });

/** Le lancement : un roulement et trois notes qui montent vers le premier temps. */
export function lancement(c: Ctx, s: AudioNode, t: number, i: number, palier: number, croche: number, vite: boolean) {
  const q = croche / 1000;
  const h = hausse(palier);
  const [, ...notes] = CHANSON[i % CHANSON.length].accords[0].split(' ');
  notes.forEach((n, k) => sonne(c, s, { onde: 'carree', f: frequence(n) * h * (vite ? 2 : 1), t: t + (k + 1) * q, duree: q * 0.7, vol: 0.05 + k * 0.012 }));
  caisse(c, s, t);
  for (const [k, v] of [[1, 0.03], [2, 0.045], [3, 0.055], [3.5, 0.06]]) claire(c, s, t + k * q, v);
  if (vite) for (let k = 0; k < 4; k++) sonne(c, s, { onde: 'carree', f: frequence('G5') * h * 2 ** (k / 6), t: t + k * q, duree: q * 0.4, vol: 0.05 });
}

/** Les deux mesures du micro-jeu. `calme` : basse et charleston seuls, pour qui doit guetter. */
export function phrase(c: Ctx, s: AudioNode, t: number, i: number, palier: number, croche: number, calme: boolean) {
  const q = croche / 1000;
  const h = hausse(palier);
  const { accords, chant } = CHANSON[i % CHANSON.length];
  accords.forEach((a, m) => {
    const [basse, ...notes] = a.split(' ').map((n) => frequence(n) * h);
    const t0 = t + m * 8 * q;
    // une basse qui rebondit à l'octave
    for (const [k, f] of [[0, 2], [2, 4], [3, 2], [4, 3], [6, 4], [7, 2]]) {
      if (calme && k % 4) continue;
      sonne(c, s, { onde: 'triangle', f: basse * f, t: t0 + k * q, duree: q * 0.8, vol: 0.17 });
    }
    if (!calme) for (const k of [1, 3, 5, 7]) for (const n of notes) sonne(c, s, { onde: 'carree', f: n, t: t0 + k * q, duree: q * 0.35, vol: 0.017 });
  });
  const l = chant.split(' ');
  if (!calme)
    l.forEach((n, k) => {
      if (n === '.' || n === '-') return;
      let duree = 1;
      while (l[k + duree] === '-') duree++;
      const f = frequence(n) * h;
      sonne(c, s, { onde: 'carree', f, t: t + k * q, duree: duree * q * 0.85, vol: 0.075, attaque: 0.008 });
      sonne(c, s, { onde: 'carree', f: f * 1.006, t: t + k * q + 0.012, duree: duree * q * 0.7, vol: 0.022 });
    });
  for (let k = 0; k < 16; k++) {
    if (k % 4 === 0 && !(calme && k % 8)) caisse(c, s, t + k * q);
    if (k % 4 === 2 && !calme) claire(c, s, t + k * q);
    charley(c, s, t + k * q, k % 2 ? 0.026 : 0.016);
    // la mèche arrive au bout : le charleston se dédouble, la caisse roule
    if (k >= 11) charley(c, s, t + (k + 0.5) * q, 0.03);
    if (k >= 13) for (const e of [0, 0.5]) claire(c, s, t + (k + e) * q, 0.02 + (k - 13) * 0.012);
  }
}

/** Trois croches pour dire ce qu'il en est, dans l'accord de la phrase coupée */
export function verdict(c: Ctx, s: AudioNode, t: number, i: number, palier: number, croche: number, gagne: boolean) {
  const q = croche / 1000;
  const h = hausse(palier);
  const notes = CHANSON[i % CHANSON.length].accords[0].split(' ').map((n) => frequence(n) * h);
  if (gagne) {
    [notes[1], notes[2], notes[3], notes[1] * 2].forEach((f, k) => {
      sonne(c, s, { onde: 'carree', f: f * 2, t: t + k * q * 0.5, duree: k === 3 ? q * 1.1 : q * 0.42, vol: 0.08 });
      sonne(c, s, { onde: 'carree', f, t: t + k * q * 0.5, duree: k === 3 ? q * 1.1 : q * 0.42, vol: 0.035 });
    });
    caisse(c, s, t);
    charley(c, s, t + q * 1.5, 0.05);
    sonne(c, s, { onde: 'triangle', f: notes[0] * 2, t: t + q * 1.5, duree: q, vol: 0.18 });
    return;
  }
  [1, 0.944, 0.84, 0.63].forEach((k, n) => sonne(c, s, { onde: 'carree', f: notes[1] * k, vers: n === 3 ? notes[1] * 0.5 : undefined, t: t + n * q * 0.6, duree: n === 3 ? q * 1.2 : q * 0.5, vol: 0.07 }));
  sonne(c, s, { onde: 'triangle', f: 98, vers: 49, t: t + q * 1.8, duree: q * 1.2, vol: 0.2 });
  claire(c, s, t, 0.05);
}

/** La dernière cadence */
export function finale(c: Ctx, s: AudioNode, t: number, palier: number, gagne: boolean) {
  const h = hausse(palier);
  const q = 0.105;
  const suite = gagne ? 'G4 C5 E5 G5 . E5 G5 C6' : 'C5 B4 Bb4 A4 . Ab4 . G4';
  suite.split(' ').forEach((n, k, l) => {
    if (n === '.') return;
    const duree = k === l.length - 1 ? 0.5 : q * 0.85;
    sonne(c, s, { onde: 'carree', f: frequence(n) * h, t: t + k * q, duree, vol: 0.085 });
    sonne(c, s, { onde: 'carree', f: frequence(n) * h * (gagne ? 0.75 : 0.5), t: t + k * q, duree, vol: 0.04 });
  });
  for (const [k, n] of gagne ? [[0, 'C2'], [4, 'G1'], [7, 'C2']] as const : [[0, 'F1'], [4, 'D2'], [7, 'C2']] as const)
    sonne(c, s, { onde: 'triangle', f: frequence(n) * 2 * h, t: t + k * q, duree: k === 7 ? 0.5 : q * 2.5, vol: 0.2 });
  for (const k of gagne ? [0, 2, 4, 5, 6, 7] : [0, 4, 7]) claire(c, s, t + k * q, k === 7 ? 0.08 : 0.04);
}
