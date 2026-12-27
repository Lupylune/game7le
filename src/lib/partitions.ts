/**
 * Les airs du voyage, un par lieu, tous écrits pour Game7le (`orchestre.ts` dit comment
 * les lire). Un même motif, celui du lac (une quinte qui monte, une tierce en arrière, un
 * élan), revient dans les autres lieux sous un autre jour, et en grand au sanctuaire.
 */
import type { Arrangement } from './orchestre';

/** Le chant du lac, et sa seconde voix quand il revient au complet */
const REFRAIN = 'A4:3 E5:3 C5:2 F5:3 G5:1 E5:4 | G4:3 D5:3 C5:2 E5:6 r:2 | F4:3 C5:3 A4:2 D5:3 E5:1 C5:4 | Bb4:3 C5:1 Eb5:4 D5:2 C5:2 A4:4';
const DESCENTE = 'F3/A3 C4 E4 G4 | E3/G3 C4 D4 G4 | D3/F3 A3 C4 | C3/G3 Bb3 Eb4, F3/A3 Eb4 G4';

/** Le lac du départ : un même motif (une quinte qui monte, un pas en arrière, un élan)
 *  qu'on promène sur une basse qui descend, qui s'éloigne, puis qui rentre au complet. */
export const LAC: Arrangement = {
  bpm: 92,
  swing: 0.14,
  parties: [
    {
      grille: `${DESCENTE} | Bb2/F3 A3 D4 | A2/G3 C4 E4, D3/F#3 C4 E4 | G2/F3 Bb3 D4 | C3/F3 Bb3 D4, C3/E3 Bb3 D4`,
      voix: [{ par: 'pulsar', vol: 0.2, cote: -0.08, notes: `${REFRAIN} | D5:3 A5:3 F5:2 G5:3 A5:1 F5:4 | E5:3 C5:3 A4:2 F#5:4 E5:2 D5:2 | Bb4:3 F5:3 D5:2 G5:3 F5:1 D5:4 | C5:6 D5:2 E5:4 r:4` }],
      accords: { piano: 0.072 },
      basse: 'posee',
      batterie: 'a',
    },
    {
      grille: `${DESCENTE} | Bb2/F3 A3 D4 | Bb2/G3 Db4 F4 | A2/G3 C4 E4, D3/F#3 C4 D4 | G2/F3 Bb3 D4, C3/E3 Bb3 D4`,
      voix: [
        { par: 'pulsar', vol: 0.2, cote: -0.08, notes: 'A4:3 E5:3 C5:2 F5:2 G5:1 A5:1 G5:4 | E5:3 D5:3 C5:2 G5:6 r:2 | F4:3 C5:3 A4:2 D5:3 E5:1 F5:4 | Eb5:3 D5:1 C5:4 Eb5:2 F5:2 A5:4 | A5:6 F5:2 D5:4 F5:4 | G5:6 F5:2 Db5:4 F5:4 | E5:3 C5:3 A4:2 C5:2 Eb5:2 D5:4 | Bb4:3 D5:3 G4:2 E5:3 D5:1 C5:4' },
        // répond dans les trous du chant
        { par: 'flute', vol: 0.05, cote: 0.35, notes: 'r:16 | r:10 C5:2 D5:2 E5:2 | r:16 | r:16 | r:8 A4:4 C5:4 | Bb4:8 G4:8 | r:16 | r:16' },
      ],
      accords: { piano: 0.065, boite: 0.039 },
      basse: 'dansante',
      batterie: 'bbbc',
    },
    {
      grille: 'Bb2/F3 A3 D4 | C3/G3 A3 E4 | A2/G3 C4 E4 | D3/F3 A3 C4 E4 | G2/F3 Bb3 D4 | A2/G3 C4 E4 | Bb2/F3 A3 D4 | Eb3/G3 Bb3 D4, C3/E3 Bb3 D4',
      voix: [
        { par: 'flute', vol: 0.095, notes: 'F5:8 A5:4 C6:4 | A5:2 G5:10 E5:4 | E5:6 G5:2 C6:6 A5:2 | A5:12 F5:2 E5:2 | D5:6 F5:2 Bb5:4 A5:4 | G5:6 E5:2 C5:8 | D5:4 F5:4 A5:4 C6:4 | Bb5:6 G5:2 E5:4 G5:4' },
        { par: 'pulsar', vol: 0.06, cote: -0.4, notes: 'r:8 D5:3 A4:3 F4:2 | r:8 E5:3 C5:3 G4:2 | r:8 G5:3 E5:3 C5:2 | r:8 C5:3 F5:3 A4:2 | r:8 F5:3 D5:3 Bb4:2 | r:8 E5:3 C5:3 G4:2 | r:16 | r:16' },
      ],
      accords: { nappe: 0.028, boite: 0.048 },
      basse: 'posee',
      batterie: 'dddddbbe',
    },
    {
      grille: `${DESCENTE} | Bb2/F3 A3 D4 | Bb2/G3 Db4 F4 | G2/F3 Bb3 D4, C3/E3 Bb3 D4 | F3/A3 C4 G4`,
      voix: [
        { par: 'pulsar', vol: 0.2, cote: -0.08, notes: `${REFRAIN} | A5:6 F5:2 D5:4 F5:4 | G5:6 F5:2 Db5:4 F5:4 | D5:3 F5:3 Bb5:2 A5:3 G5:1 E5:4 | F5:10 r:6` },
        { par: 'flute', vol: 0.055, cote: 0.3, notes: 'E4:3 C5:3 A4:2 C5:4 A4:4 | E4:3 G4:3 E4:2 C5:6 r:2 | C4:3 A4:3 F4:2 A4:4 F4:4 | G4:4 C5:4 A4:4 Eb4:4 | D5:6 D5:2 A4:4 D5:4 | Db5:6 Db5:2 Bb4:4 Db5:4 | Bb4:3 D5:3 F5:2 C5:4 Bb4:4 | A4:10 r:6' },
        { par: 'boite', vol: 0.05, cote: 0.2, notes: 'r:112 r:4 C6:2 E6:2 G6:2 E6:2 C6:2 G5:2' },
      ],
      accords: { nappe: 0.022, piano: 0.061 },
      basse: 'dansante',
      batterie: 'cbcbcbca',
    },
  ],
};

/** La forêt aux lucioles, en mi dorien : bois, flûte et maracas, sans hâte. */
export const FORET: Arrangement = {
  bpm: 84,
  swing: 0.22,
  parties: [
    {
      grille: 'E3/G3 B3 D4 | A2/G3 C#4 E4 | E3/G3 B3 D4 | A2/G3 C#4 E4 | C3/G3 B3 E4 | B2/F#3 A3 D4 | A2/G3 C4 E4 | B2/F#3 A3 E4, B2/F#3 A3 D#4',
      voix: [{ par: 'flute', vol: 0.095, cote: -0.1, notes: 'r:2 B4:2 E5:3 F#5:1 G5:6 r:2 | E5:3 C#5:3 A4:2 C#5:2 E5:6 | r:2 B4:2 D5:3 E5:1 F#5:4 B5:4 | A5:6 G5:2 E5:4 C#5:4 | G5:3 D5:3 E5:2 G5:3 A5:1 B5:4 | A5:6 F#5:2 D5:8 | E5:3 C5:3 A4:2 C5:2 E5:2 G5:4 | F#5:8 D#5:4 B4:2 r:2' }],
      accords: { 'marimba:goutte': 0.132, nappe: 0.024 },
      basse: 'posee',
      batterie: 'f',
    },
    {
      grille: 'E3/G3 B3 D4 | A2/G3 C#4 E4 | E3/G3 B3 D4 | A2/G3 C#4 E4 | C3/G3 B3 E4 | C#3/G3 B3 E4 | A2/G3 C4 E4, D3/F#3 A3 C4 | B2/F#3 A3 D#4',
      voix: [
        { par: 'flute', vol: 0.095, cote: -0.1, notes: 'r:2 B4:2 E5:3 F#5:1 G5:4 A5:2 G5:2 | E5:3 C#5:3 A4:2 C#5:2 E5:2 G5:4 | F#5:3 D5:3 B4:2 E5:3 F#5:1 B5:4 | C#6:6 B5:2 A5:4 E5:4 | E5:3 B5:3 A5:2 G5:3 F#5:1 E5:4 | G5:6 E5:2 C#5:4 B4:4 | C5:3 E5:3 G5:2 F#5:4 D5:4 | D#5:3 F#5:3 A5:2 B5:6 r:2' },
        { par: 'marimba', vol: 0.13, cote: 0.35, notes: 'r:10 E4:2 G4:2 B4:2 | r:8 C#5:2 A4:2 G4:2 E4:2 | r:10 E4:2 F#4:2 B4:2 | r:8 E5:2 C#5:2 A4:2 G4:2 | r:8 B4:2 G4:2 E4:2 D4:2 | r:8 E5:2 B4:2 G4:2 E4:2 | r:16 | r:8 F#4:2 A4:2 B4:2 D#5:2' },
      ],
      accords: { 'marimba:goutte': 0.108, nappe: 0.026, piano: 0.042 },
      basse: 'dansante',
      batterie: 'f',
    },
    {
      grille: 'C3/G3 B3 E4 | D3/F#3 A3 B3 | B2/F#3 A3 D4 | E3/G3 B3 D4 | C3/G3 B3 E4 | D3/F#3 A3 B3 | A2/G3 C4 E4 | B2/F#3 A3 E4, B2/F#3 A3 D#4',
      voix: [
        { par: 'choeur', vol: 0.17, notes: 'r:4 E5:4 G5:4 B5:4 | A5:10 F#5:2 D5:4 | r:4 D5:4 F#5:4 A5:4 | G5:10 E5:2 B4:4 | r:4 E5:2 G5:2 B5:4 D6:4 | D6:6 B5:2 A5:4 F#5:4 | C6:6 B5:2 A5:4 G5:4 | F#5:8 A5:4 D#5:4' },
        { par: 'cloche', vol: 0.05, cote: 0.4, notes: 'r:12 B5:2 E6:2 | r:16 | r:12 A5:2 D6:2 | r:16 | r:16 | r:12 F#6:2 D6:2 | r:16 | r:16' },
      ],
      accords: { nappe: 0.029, 'marimba:vague': 0.066 },
      basse: 'posee',
      batterie: 'i',
    },
  ],
};

const DESCENTE_SOL = 'G3/B3 D4 G4 | F#3/B3 D4 F#4 | E3/B3 D4 G4 | D3/B3 D4 G4 | C3/C4 E4 G4 | B2/B3 D4 G4 | A2/C4 E4 G4 | D3/C4 D4 F#4';
const RETOUR_SOL = 'G3/B3 D4 G4 | F#3/B3 D4 F#4 | E3/B3 D4 G4 | A2/C#4 E4 G4 | C3/C4 E4 G4 | C3/C4 Eb4 A4 | D3/C4 D4 F#4 | G2/B3 D4 G4';
const VALSE = 'B4:4 D5:4 G5:4 | A5:6 G5:2 F#5:4 | G5:4 E5:4 B4:4 | D5:10 r:2 | C5:4 E5:4 G5:4 | B5:6 A5:2 G5:4 | E5:4 G5:4 A5:4 | F#5:6 E5:2 D5:4 | B4:4 D5:4 G5:4 | A5:6 B5:2 D6:4 | B5:4 G5:4 E5:4 | C#6:8 A5:4 | G5:4 E5:4 C5:4 | Eb5:4 G5:4 C6:4 | B5:4 A5:4 F#5:4 | G5:10 r:2';
/** La plaine des moulins : une valse de bal, en sol. */
export const MOULINS: Arrangement = {
  bpm: 138,
  mesure: 12,
  swing: 0,
  parties: [
    { grille: `${DESCENTE_SOL} | ${RETOUR_SOL}`, voix: [{ par: 'musette', vol: 0.2, notes: VALSE }], accords: { 'piano:valse': 0.072 }, basse: 'valse', batterie: 'v' },
    {
      grille: 'E3/G3 B3 E4 | B2/F#3 A3 D4 | C3/G3 C4 E4 | G2/G3 B3 D4 | A2/G3 C4 E4 | E3/G3 B3 D4 | F3/A3 C4 E4 | D3/A3 C4 F#4 | E3/G3 B3 E4 | B2/F#3 A3 D4 | C3/G3 C4 E4 | B2/G3 B3 D4 | A2/G3 C4 E4 | B2/F#3 A3 D#4 | C3/G3 C4 E4 | D3/A3 C4 F#4',
      voix: [
        { par: 'pulsar', vol: 0.18, cote: -0.1, notes: 'E5:2 F#5:2 G5:4 B5:4 | A5:2 F#5:2 D5:8 | E5:2 G5:2 C6:4 B5:4 | B5:2 A5:2 G5:8 | C5:2 E5:2 A5:4 G5:4 | G5:2 F#5:2 E5:8 | F5:2 A5:2 C6:4 A5:4 | F#5:4 A5:4 D6:4 | E5:2 F#5:2 G5:4 B5:4 | D6:2 B5:2 F#5:8 | G5:2 C6:2 E6:4 C6:4 | D6:2 B5:2 G5:8 | A5:4 C6:4 B5:2 A5:2 | B5:4 F#5:4 D#5:4 | E5:4 G5:4 A5:4 | A5:4 F#5:4 D5:4' },
        { par: 'flute', vol: 0.045, cote: 0.35, notes: 'r:12 | r:4 A5:2 B5:2 D6:4 | r:12 | r:4 D6:2 B5:2 G5:4 | r:12 | r:4 B4:2 D5:2 G5:4 | r:12 | r:12 | r:12 | r:4 A5:2 F#5:2 D5:4 | r:12 | r:4 B5:2 D6:2 G6:4 | r:12 | r:12 | r:12 | r:12' },
      ],
      accords: { 'archet:valse': 0.096, 'boite:ronde': 0.034 },
      basse: 'valse',
      batterie: 'w',
    },
    {
      grille: `${DESCENTE_SOL} | ${RETOUR_SOL}`,
      voix: [
        { par: 'musette', vol: 0.19, cote: -0.1, notes: VALSE },
        { par: 'flute', vol: 0.045, cote: 0.3, notes: 'D5:12 | D5:8 A4:4 | E5:8 G5:4 | r:4 B5:2 D6:2 B5:2 G5:2 | E5:12 | G5:8 D5:4 | C5:8 E5:4 | A5:6 G5:2 F#5:4 | D5:12 | D5:8 F#5:4 | G5:8 B5:4 | E6:8 C#6:4 | C6:8 G5:4 | C6:8 Eb6:4 | D6:8 C6:4 | B5:4 D6:2 B5:2 G5:4' },
      ],
      accords: { 'piano:valse': 0.06, 'boite:ronde': 0.036 },
      basse: 'valse',
      batterie: 'vw',
    },
  ],
};

const HIJAZ = 'A2/E3 A3 C#4 | Bb2/F3 Bb3 D4 | A2/E3 A3 C#4 | G2/D3 G3 Bb3 | D3/F3 A3 D4 | Bb2/F3 Bb3 D4 | G2/D3 G3 Bb3 | A2/E3 A3 C#4';
/** Le désert des colosses, en hijaz sur la : luth et darbouka, puis les géants. */
export const DESERT: Arrangement = {
  bpm: 100,
  swing: 0.06,
  parties: [
    {
      grille: HIJAZ,
      voix: [{ par: 'luth', vol: 0.21, notes: 'A4:3 E5:3 C#5:2 F5:3 E5:1 C#5:4 | D5:3 F5:3 D5:2 Bb4:3 C5:1 D5:4 | C#5:2 D5:1 E5:1 F5:4 E5:4 C#5:4 | Bb4:3 D5:3 G4:2 Bb4:2 A4:2 G4:4 | A4:3 D5:3 F5:2 A5:3 G5:1 F5:4 | D5:3 Bb4:3 F5:2 D5:8 | G5:3 F5:1 D5:4 Bb4:3 D5:1 G4:4 | A4:8 r:2 C#5:2 D5:2 E5:2' }],
      accords: { nappe: 0.036 },
      basse: 'bourdon',
      batterie: 'gG',
    },
    {
      grille: HIJAZ,
      voix: [
        { par: 'flute', vol: 0.095, cote: -0.1, notes: 'E5:6 F5:1 E5:1 C#5:4 A4:4 | D5:6 F5:2 Bb5:8 | A5:6 G5:1 F5:1 E5:4 C#5:4 | D5:3 Bb4:3 G4:2 A4:2 Bb4:2 D5:4 | F5:6 E5:2 D5:4 A5:4 | D6:6 C6:2 Bb5:4 F5:4 | Bb5:3 G5:3 D5:2 G5:2 F5:2 D5:4 | C#5:6 E5:2 A5:8' },
        { par: 'luth', vol: 0.12, cote: 0.35, notes: 'r:12 E4:2 G4:2 | r:12 F4:2 D4:2 | r:12 A4:2 G4:2 | r:16 | r:12 A4:2 F4:2 | r:12 D5:2 Bb4:2 | r:16 | r:8 E4:2 F4:2 G4:2 A4:2' },
      ],
      accords: { nappe: 0.033, 'luth:contre': 0.075 },
      basse: 'marche',
      batterie: 'gG',
    },
    {
      grille: 'D3/F3 A3 D4 | C3/E3 G3 C4 | Bb2/F3 A3 D4 | A2/E3 A3 C#4 | D3/F3 A3 D4 | G2/G3 Bb3 D4 | Bb2/F3 A3 D4 | A2/E3 A3 C#4',
      voix: [
        { par: 'cuivre', vol: 0.19, notes: 'D4:12 E4:4 | G4:12 E4:4 | F4:12 D4:4 | E4:8 C#4:8 | A4:12 F4:4 | D4:8 Bb4:8 | F4:6 G4:2 F4:4 D4:4 | E4:16' },
        { par: 'luth', vol: 0.12, cote: 0.3, notes: 'r:4 A4:2 D5:2 F5:2 D5:2 A4:4 | r:4 G4:2 C5:2 E5:2 C5:2 G4:4 | r:4 F4:2 A4:2 D5:2 A4:2 F4:4 | r:4 A4:2 C#5:2 E5:2 C#5:2 A4:4 | r:4 A4:2 D5:2 F5:2 D5:2 A5:4 | r:4 D5:2 G5:2 Bb5:2 G5:2 D5:4 | r:4 F5:2 A5:2 D6:2 A5:2 F5:4 | E5:3 F5:1 E5:2 D5:2 C#5:2 Bb4:2 A4:4' },
      ],
      accords: { nappe: 0.045 },
      basse: 'bourdon',
      batterie: 'T',
    },
  ],
};

const LYDIEN = 'D3/F#3 A3 C#4 | D3/G#3 B3 E4 | D3/F#3 A3 C#4 | D3/G#3 B3 E4 | B2/F#3 A3 D4 | C#3/G#3 B3 E4 | D3/F#3 A3 C#4 | E3/G#3 B3 C#4';
/** Les îles célestes, en ré lydien : du souffle, des cloches, presque pas de sol. */
export const ILES: Arrangement = {
  bpm: 80,
  swing: 0,
  parties: [
    {
      grille: LYDIEN,
      voix: [{ par: 'flute', vol: 0.095, notes: 'F#5:6 C#6:6 A5:4 | B5:12 G#5:4 | F#5:6 D6:6 C#6:4 | B5:6 A5:2 G#5:8 | D5:6 F#5:2 B5:8 | G#5:6 E5:2 C#6:8 | A5:6 F#5:2 E5:4 C#5:4 | E5:12 r:4' }],
      accords: { nappe: 0.032, boite: 0.041 },
      basse: 'posee',
      volBasse: 0.11,
      batterie: '.',
    },
    {
      grille: LYDIEN,
      voix: [
        { par: 'choeur', vol: 0.18, notes: 'A5:6 C#6:2 E6:8 | D6:6 B5:2 G#5:8 | A5:6 F#5:2 C#6:8 | B5:12 E5:4 | F#5:4 A5:4 D6:4 F#6:4 | E6:8 C#6:4 G#5:4 | A5:6 C#6:2 F#5:8 | G#5:8 B5:8' },
        { par: 'cloche', vol: 0.055, cote: 0.4, notes: 'F#5:3 C#6:3 A5:2 r:8 | r:16 | r:8 D6:3 E6:1 C#6:4 | r:16 | r:16 | r:8 E5:3 G#5:3 C#6:2 | r:16 | r:8 E6:2 C#6:2 B5:2 G#5:2' },
      ],
      accords: { nappe: 0.03, boite: 0.037 },
      basse: 'posee',
      volBasse: 0.12,
      batterie: 'i',
    },
    {
      grille: 'G2/F#3 B3 D4 | G2/A3 C#4 E4 | F#2/A3 C#4 E4 | B2/F#3 A3 D4 | E3/G3 B3 D4 | F#2/A3 C#4 E4 | G2/F#3 B3 D4 | A2/G3 D4 E4',
      voix: [
        { par: 'flute', vol: 0.09, cote: -0.1, notes: 'B5:6 D6:2 F#6:8 | E6:12 C#6:4 | C#6:6 A5:2 E5:8 | D6:6 B5:2 F#5:8 | G5:6 B5:2 D6:4 B5:4 | C#6:6 A5:2 F#5:4 E5:4 | D6:8 B5:4 A5:4 | E5:6 D5:2 E5:4 A5:4' },
        { par: 'choeur', vol: 0.09, cote: 0.25, notes: 'D5:16 | C#5:16 | A4:16 | B4:16 | B4:8 D5:8 | C#5:16 | B4:8 D5:8 | D5:8 E5:8' },
      ],
      accords: { nappe: 0.028, 'piano:goutte': 0.057 },
      basse: 'posee',
      volBasse: 0.13,
      batterie: 'i',
    },
  ],
};

/** Les cimes de givre, en si mineur : des cloches dans le froid, un piano pour s'abriter. */
export const GIVRE: Arrangement = {
  bpm: 72,
  swing: 0.08,
  parties: [
    {
      grille: 'B2/F#3 B3 D4 | G2/F#3 B3 D4 | D3/F#3 A3 D4 | F#2/A3 C#4 E4 | B2/F#3 B3 D4 | E3/G3 B3 D4 | G2/F#3 B3 D4 | F#2/B3 C#4 E4, F#2/A#3 C#4 E4',
      voix: [{ par: 'cloche', vol: 0.19, notes: 'D5:6 A5:6 F#5:4 | B5:6 C#6:2 B5:8 | A5:6 F#5:2 D5:8 | C#5:4 E5:4 A5:8 | B5:6 F#5:6 D5:4 | G5:6 E5:2 B4:8 | D5:4 F#5:4 B5:4 A5:4 | B5:8 A#5:6 r:2' }],
      accords: { nappe: 0.03 },
      basse: 'posee',
      volBasse: 0.11,
      batterie: '.',
    },
    {
      grille: 'B2/F#3 B3 D4 | G2/F#3 B3 D4 | D3/F#3 A3 D4 | F#2/A3 C#4 E4 | B2/F#3 B3 D4 | E3/G3 B3 D4 | G2/F#3 B3 D4 | F#2/B3 C#4 E4, F#2/A#3 C#4 E4',
      voix: [
        { par: 'flute', vol: 0.09, cote: -0.1, notes: 'r:4 F#5:4 D6:6 C#6:2 | B5:8 F#5:4 G5:4 | A5:10 F#5:2 D5:4 | E5:6 C#5:2 A4:4 C#5:4 | D5:6 F#5:2 B5:4 D6:4 | E6:6 D6:2 B5:8 | F#5:6 A5:2 D6:4 C#6:4 | B5:6 C#6:2 A#5:8' },
        { par: 'cloche', vol: 0.06, cote: 0.4, notes: 'D5:3 r:13 | r:16 | r:12 D6:2 A5:2 | r:16 | r:16 | r:12 G5:2 E5:2 | r:16 | r:12 C#6:4' },
      ],
      accords: { 'piano:pince': 0.098, nappe: 0.023 },
      basse: 'posee',
      batterie: 'n',
    },
    {
      grille: 'G2/G3 B3 D4 | A2/A3 C#4 E4 | F#2/A3 C#4 E4 | B2/F#3 B3 D4 | G2/G3 B3 D4 | A2/A3 C#4 E4 | B2/F#3 B3 D4 | B2/F#3 B3 D4',
      voix: [
        { par: 'choeur', vol: 0.17, notes: 'B5:4 D6:4 G5:8 | C#6:8 A5:4 E5:4 | A5:6 C#6:2 E6:8 | D6:12 r:4 | D6:4 B5:4 G5:4 B5:4 | A5:6 E5:2 C#6:8 | B5:6 F#5:2 D5:4 F#5:4 | B4:12 r:4' },
        { par: 'cloche', vol: 0.07, cote: 0.35, notes: 'r:16 | r:16 | r:16 | r:8 F#5:2 B5:2 D6:2 F#6:2 | r:16 | r:16 | r:16 | r:4 F#6:4 D6:4 B5:4' },
      ],
      accords: { nappe: 0.03, 'boite:goutte': 0.057 },
      basse: 'posee',
      batterie: 'i',
    },
  ],
};

const CHARGE = 'C3/G3 C4 Eb4 | C3/G3 C4 Eb4 | Ab2/Ab3 C4 Eb4 | Bb2/F3 Bb3 D4 | C3/G3 C4 Eb4 | Bb2/G3 Bb3 Eb4 | Ab2/Ab3 C4 Eb4 | G2/F3 B3 D4';
const COURSE = 'Eb5:3 Bb5:3 G5:2 C6:3 D6:1 Bb5:4 | G5:2 r:2 Eb5:2 F5:2 G5:2 Eb5:2 C5:4 | C5:3 G5:3 Eb5:2 Ab5:3 Bb5:1 G5:4 | F5:2 r:2 D5:2 F5:2 Bb5:4 D5:4 | Eb5:3 Bb5:3 G5:2 C6:2 D6:2 Eb6:4 | D6:3 Bb5:3 G5:2 Bb5:4 Eb5:4 | C6:4 Bb5:2 Ab5:2 G5:2 Ab5:2 Eb5:4';
/** Les terres de braise, en do mineur : on court, archets et tambours aux trousses. */
export const BRAISE: Arrangement = {
  bpm: 132,
  swing: 0,
  parties: [
    { grille: CHARGE, voix: [{ par: 'pulsar', vol: 0.2, cote: -0.08, notes: `${COURSE} | D5:3 F5:3 B5:2 D6:6 r:2` }], accords: { 'archet:galop': 0.158 }, basse: 'galop', batterie: 'Rrrr' },
    {
      grille: CHARGE,
      voix: [
        { par: 'pulsar', vol: 0.19, cote: -0.08, notes: `${COURSE} | D6:2 B5:2 G5:2 F5:2 D5:4 B4:4` },
        { par: 'cuivre', vol: 0.11, cote: 0.3, notes: 'G4:12 F4:4 | Eb4:16 | Eb4:12 F4:4 | D4:16 | G4:12 Ab4:4 | Bb4:16 | Ab4:8 C5:8 | B4:16' },
      ],
      accords: { 'archet:galop': 0.147 },
      basse: 'galop',
      batterie: 'RrrrRrrU',
    },
    {
      grille: 'F2/Ab3 C4 F4 | Bb2/F3 Bb3 D4 | Eb3/G3 Bb3 D4 | Ab2/Ab3 C4 Eb4 | F2/Ab3 C4 F4 | D3/F3 Ab3 C4 | G2/F3 C4 D4 | G2/F3 B3 D4',
      voix: [
        { par: 'choeur', vol: 0.19, notes: 'C6:6 Ab5:2 F5:8 | D6:6 Bb5:2 F5:8 | Bb5:6 G5:2 D5:4 Eb5:4 | C6:12 Bb5:4 | Ab5:4 C6:4 F5:8 | F5:4 Ab5:4 D6:8 | C6:8 G5:4 C6:4 | B5:6 D6:2 G5:4 r:4' },
        { par: 'pulsar', vol: 0.06, cote: -0.4, notes: 'r:8 C5:3 Ab4:3 F4:2 | r:8 D5:3 Bb4:3 F4:2 | r:8 G5:3 Eb5:3 Bb4:2 | r:8 Eb5:3 C5:3 Ab4:2 | r:8 C5:3 Ab4:3 F4:2 | r:8 C5:3 Ab4:3 F4:2 | r:8 D5:3 C5:3 G4:2 | r:8 G4:2 B4:2 D5:2 F5:2' },
      ],
      accords: { nappe: 0.031, 'archet:galop': 0.105 },
      basse: 'marche',
      batterie: 'TTTTTTTU',
    },
  ],
};

const LAMENTO = 'F3/Ab3 C4 F4 | Eb3/Ab3 C4 F4 | Db3/Ab3 Db4 F4 | C3/G3 Bb3 E4 | Bb2/F3 Bb3 Db4 | Ab2/F3 C4 F4 | G2/F3 Bb3 Db4 | C3/G3 Bb3 E4';
/** La citadelle du dragon, en fa mineur : un orgue, une basse qui descend, des cors au loin. */
export const CITADELLE: Arrangement = {
  bpm: 106,
  swing: 0,
  parties: [
    {
      grille: LAMENTO,
      voix: [{ par: 'orgue', vol: 0.19, notes: 'F5:2 G5:2 Ab5:2 F5:2 C6:4 Ab5:4 | Ab5:2 G5:2 F5:2 G5:2 C5:4 F5:4 | F5:2 Ab5:2 Db6:4 C6:2 Db6:2 Ab5:4 | G5:2 E5:2 C5:4 E5:2 G5:2 Bb5:4 | Db6:3 F5:3 Bb5:2 Db6:2 C6:2 Bb5:4 | C6:3 F5:3 Ab5:2 C6:4 Ab5:4 | Bb5:2 Ab5:2 G5:2 F5:2 Db5:4 Bb5:4 | G5:6 F5:2 E5:4 C5:4' }],
      accords: { 'orgue:tenue': 0.064 },
      basse: 'marche',
      batterie: 'Pppp',
    },
    {
      grille: LAMENTO,
      voix: [
        { par: 'cuivre', vol: 0.2, notes: 'Ab4:3 Eb5:3 C5:2 F5:3 G5:1 Eb5:4 | C5:8 Ab4:4 F4:4 | F4:3 C5:3 Ab4:2 Db5:3 Eb5:1 C5:4 | E5:8 G4:4 C5:4 | Db5:3 Ab5:3 F5:2 Bb5:3 C6:1 Ab5:4 | F5:8 C5:4 F5:4 | Db5:3 F5:3 Bb5:2 Ab5:4 G5:4 | G5:6 E5:2 C5:8' },
      ],
      accords: { 'orgue:toccata': 0.11, nappe: 0.036 },
      basse: 'marche',
      batterie: 'PpppPppU',
    },
    {
      grille: 'Ab2/Ab3 C4 Eb4 | G2/G3 Bb3 Eb4 | F3/Ab3 C4 F4 | Db3/Ab3 Db4 F4 | Bb2/F3 Bb3 Db4 | C3/G3 Bb3 E4 | Db3/Ab3 Db4 F4 | C3/G3 Bb3 E4',
      voix: [
        { par: 'choeur', vol: 0.2, notes: 'C5:8 Eb5:8 | Bb4:6 C5:2 Eb5:8 | Ab5:8 G5:4 F5:4 | F5:12 Eb5:4 | Db5:8 F5:8 | E5:6 F5:2 G5:8 | Ab5:8 F5:4 Db5:4 | C5:4 E5:4 G5:4 Bb5:4' },
        { par: 'cloche', vol: 0.06, cote: 0.35, notes: 'C6:4 r:12 | Bb5:4 r:12 | C6:4 r:12 | Ab5:4 r:12 | F5:4 r:12 | G5:4 r:12 | F5:4 r:12 | r:8 G5:4 E5:4' },
      ],
      accords: { 'orgue:tenue': 0.068, 'archet:contre': 0.09 },
      basse: 'posee',
      batterie: 'T',
    },
  ],
};

const HYMNE = 'E5:3 B5:3 G5:2 C6:3 D6:1 B5:4 | D5:3 A5:3 G5:2 B5:6 r:2 | C5:3 G5:3 E5:2 A5:3 B5:1 G5:4 | F5:3 G5:1 Bb5:4 A5:2 G5:2 E5:4 | A5:3 E6:3 C6:2 D6:3 E6:1 C6:4 | D6:6 C6:2 Ab5:4 C6:4';
const ARRIVEE = 'C3/E3 G3 B3 D4 | B2/G3 B3 D4 | A2/G3 C4 E4 | G2/F3 Bb3 D4, C3/E3 Bb3 D4 | F3/A3 C4 E4 | F3/Ab3 C4 D4';
/** Le sanctuaire de l'aube, en do majeur : le motif du lac, arrivé au bout du voyage. */
export const SANCTUAIRE: Arrangement = {
  bpm: 98,
  swing: 0.1,
  parties: [
    {
      grille: `${ARRIVEE} | E3/G3 B3 D4, A2/G3 C#4 E4 | D3/F3 A3 C4, G2/F3 B3 D4`,
      voix: [
        { par: 'cuivre', vol: 0.19, cote: -0.08, notes: `${HYMNE} | B5:3 G5:3 E5:2 G5:2 Bb5:2 A5:4 | F5:3 A5:3 D5:2 B5:3 A5:1 G5:4` },
        { par: 'boite', vol: 0.05, cote: 0.35, notes: 'r:16 | r:10 G6:2 D6:2 B5:2 | r:16 | r:16 | r:16 | r:16 | r:16 | r:16' },
      ],
      accords: { piano: 0.066, nappe: 0.022 },
      basse: 'dansante',
      batterie: 'bbbc',
    },
    {
      grille: 'F3/A3 C4 E4 | G3/B3 D4 G4 | E3/G3 B3 D4 | A2/G3 C4 E4 | D3/F3 A3 C4 | E3/G3 B3 D4 | F3/A3 C4 E4 | G2/F3 C4 D4, G2/F3 B3 D4',
      voix: [
        { par: 'flute', vol: 0.095, notes: 'A5:8 C6:4 E6:4 | D6:10 B5:2 G5:4 | B5:6 D6:2 E6:8 | C6:12 B5:2 A5:2 | F5:6 A5:2 D6:4 C6:4 | B5:6 G5:2 E5:8 | A5:4 C6:4 E6:4 C6:4 | C6:8 B5:8' },
        { par: 'choeur', vol: 0.075, cote: 0.3, notes: 'E5:16 | D5:16 | D5:8 G5:8 | E5:16 | D5:8 F5:8 | D5:16 | E5:8 A5:8 | G5:16' },
      ],
      accords: { nappe: 0.026, boite: 0.046 },
      basse: 'posee',
      batterie: 'dddddbbe',
    },
    {
      grille: `${ARRIVEE} | D3/F3 A3 C4, G2/F3 B3 D4 | C3/E3 G3 C4`,
      voix: [
        { par: 'cuivre', vol: 0.18, cote: -0.08, notes: `${HYMNE} | F5:3 A5:3 D6:2 C6:3 B5:1 G5:4 | C6:12 r:4` },
        { par: 'choeur', vol: 0.09, cote: 0.25, notes: 'G5:8 E5:8 | G5:8 D5:8 | E5:8 C5:8 | D5:8 E5:8 | C6:8 A5:8 | Ab5:8 F5:8 | A5:8 F5:8 | E5:12 r:4' },
        { par: 'cloche', vol: 0.06, cote: 0.4, notes: 'r:112 r:4 E6:2 G6:2 C6:2 E6:2 G5:2 C6:2' },
      ],
      accords: { piano: 0.055, nappe: 0.022, boite: 0.031 },
      basse: 'dansante',
      batterie: 'cbcbcbce',
    },
  ],
};
