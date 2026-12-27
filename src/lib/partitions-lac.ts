/**
 * D'autres airs pour le lac. L'accueil tire son thème du jour dans `ACCUEIL` (`son.ts`) : celui de
 * `partitions.ts` ou `THE`. Les trois autres attendent en réserve, sans peser sur le site.
 * Tous écrits pour Game7le (`orchestre.ts` dit comment les lire).
 */
import type { Arrangement } from './orchestre';

const ROUE = 'D3/F3 A3 C4, G2/F3 Bb3 D4 | E3/G3 Bb3 D4, A2/G3 C#4 E4 | D3/F3 A3 C4, Bb2/F3 A3 D4 | G2/F3 Bb3 D4, A2/G3 C#4 E4 | D3/F3 A3 C4, G2/F3 B3 D4 | C3/E3 G3 B3, F3/E3 A3 C4 | Bb2/F3 A3 D4, A2/G3 C#4 F4 | D3/F3 A3 C4, A2/G3 C#4 E4';
const FILOU = 'A4:2 r:1 D5:1 F5:2 E5:1 D5:1 Bb4:3 D5:1 G5:2 F5:2 | E5:3 D5:1 Bb4:2 G4:2 C#5:2 E5:1 G5:1 F5:2 E5:2 | A4:2 r:1 D5:1 F5:2 E5:1 F5:1 A5:4 F5:2 D5:2 | G5:3 F5:1 D5:2 Bb4:2 C#5:4 r:4 | A4:2 r:1 D5:1 F5:2 E5:1 D5:1 B4:3 D5:1 G5:2 F5:2 | E5:3 G5:1 B5:2 G5:2 A5:4 E5:2 C5:2 | D5:3 F5:1 A5:2 G5:2 F5:2 E5:1 C#5:1 A4:4';
/** Le bazar de minuit : un swing en ré mineur. Une double croche écrite vaut une croche
 *  ternaire : chaque mesure en contient deux vraies, à 152. */
export const BAZAR: Arrangement = {
  bpm: 76,
  swing: 0.34,
  parties: [
    {
      grille: ROUE,
      voix: [{ par: 'pulsar', vol: 0.19, cote: -0.08, notes: `${FILOU} | D5:6 r:2 r:4 A4:1 Bb4:1 B4:1 C#5:1` }],
      accords: { 'piano:charleston': 0.09 },
      basse: 'marchante',
      volBasse: 0.12,
      batterie: 'xxxy',
    },
    {
      grille: 'F3/A3 C4 E4, D3/F3 A3 C4 | G2/F3 Bb3 D4, C3/E3 Bb3 D4 | A2/G3 C4 E4, D3/F#3 C4 D4 | G2/F3 Bb3 D4, C3/E3 Bb3 D4 | F3/A3 C4 E4, F3/A3 C4 Eb4 | Bb2/F3 A3 D4, Bb2/G3 Db4 F4 | A2/G3 C4 E4, Ab2/Gb3 C4 Eb4 | G2/F3 Bb3 D4, A2/G3 C#4 E4',
      voix: [
        { par: 'cuivre', vol: 0.17, notes: 'C5:4 A4:2 C5:2 D5:3 E5:1 F5:4 | D5:4 Bb4:2 D5:2 E5:3 F5:1 G5:4 | G5:2 E5:2 C5:2 E5:2 F#5:3 A5:1 D5:4 | Bb5:3 A5:1 G5:2 F5:2 E5:4 r:4 | C5:4 A4:2 C5:2 Eb5:3 F5:1 A5:4 | D5:2 F5:2 A5:2 F5:2 Db5:3 F5:1 G5:4 | E5:3 G5:1 C5:4 Eb5:3 Gb5:1 C5:4 | D5:3 F5:1 Bb5:2 A5:2 G5:2 E5:2 C#5:2 A4:2' },
        // la clarinette d'à côté, dans les tenues
        { par: 'flute', vol: 0.045, cote: 0.4, notes: 'r:12 A5:1 C6:1 A5:1 F5:1 | r:12 Bb5:1 D6:1 Bb5:1 G5:1 | r:16 | r:8 r:4 G5:1 Bb5:1 C6:1 E6:1 | r:12 C6:1 A5:1 F5:1 Eb5:1 | r:12 Bb5:1 G5:1 F5:1 Db5:1 | r:4 G5:1 E5:1 C5:1 E5:1 r:4 Gb5:1 Eb5:1 C5:1 Eb5:1 | r:16' },
      ],
      accords: { 'piano:charleston': 0.085 },
      basse: 'marchante',
      volBasse: 0.12,
      batterie: 'xxxxxxxy',
    },
    {
      grille: 'D3/F3 A3 C4, Eb3/G3 Bb3 D4 | D3/F3 A3 C4, Eb3/G3 Bb3 D4 | G2/F3 Bb3 D4, F3/A3 C4 Eb4 | E3/G3 Bb3 D4, A2/G3 C#4 E4',
      voix: [
        { par: 'pulsar', vol: 0.19, cote: -0.3, notes: 'D5:1 F5:1 A5:2 r:12 | D5:1 F5:1 A5:1 C6:1 r:12 | Bb5:2 A5:1 G5:1 F5:2 D5:2 C5:2 Eb5:2 A5:4 | G5:2 E5:2 Bb4:2 D5:2 C#5:4 r:4' },
        { par: 'marimba', vol: 0.24, cote: 0.3, notes: 'r:10 G5:1 Bb5:1 D6:4 | r:10 Bb5:1 D6:1 F6:1 D6:1 Bb5:2 | r:16 | r:12 E5:1 G5:1 A5:1 C#6:1' },
      ],
      accords: { 'piano:charleston': 0.07 },
      basse: 'marchante',
      volBasse: 0.12,
      batterie: 'Xx',
    },
    {
      grille: ROUE,
      voix: [
        { par: 'pulsar', vol: 0.19, cote: -0.08, notes: `${FILOU} | D5:4 A4:1 D5:1 F5:1 A5:1 D6:2 r:6` },
        { par: 'flute', vol: 0.055, cote: 0.3, notes: 'r:4 A5:2 G5:1 F5:1 D5:4 Bb5:4 | G5:4 D5:4 E5:4 A5:4 | r:4 A5:2 G5:1 A5:1 D6:4 A5:4 | Bb5:4 F5:4 E5:1 G5:1 Bb5:1 A5:1 G5:2 E5:2 | r:4 A5:2 G5:1 F5:1 D5:4 B5:4 | G5:4 D6:4 C6:4 G5:4 | F5:4 D6:4 A5:4 C#5:4 | A5:8 r:8' },
        { par: 'cuivre', vol: 0.07, cote: 0.45, notes: 'r:16 | r:16 | r:16 | r:8 A4:1 r:2 A4:1 r:4 | r:16 | r:16 | r:16 | r:8 A4:1 r:2 D5:1 r:4' },
      ],
      accords: { 'piano:charleston': 0.08 },
      basse: 'marchante',
      volBasse: 0.12,
      batterie: 'xxxyxxxy',
    },
  ],
};

const RONDE = 'A5:6 F#5:2 E5:4 | D5:6 F#5:2 A5:4 | B5:6 A5:2 F#5:4 | G5:8 E5:4';
/** La berceuse du phare : une valse lente, en ré, pour boîte à musique. */
export const BERCEUSE: Arrangement = {
  bpm: 88,
  mesure: 12,
  swing: 0,
  parties: [
    {
      grille: 'D3/F#3 A3 C#4 | B2/F#3 A3 D4 | G2/F#3 B3 D4 | G2/E3 Bb3 D4 | F#2/E3 A3 C#4 | B2/F#3 A3 D#4 | E3/G3 B3 D4 | A2/G3 C#4 E4',
      voix: [{ par: 'boite', vol: 0.21, notes: `${RONDE} | A5:6 E5:2 C#5:4 | D#5:6 F#5:2 A5:4 | G5:4 F#5:4 D5:4 | E5:8 r:4` }],
      accords: { nappe: 0.026 },
      basse: 'valse',
      volBasse: 0.11,
      batterie: '.',
    },
    {
      grille: 'D3/F#3 A3 C#4 | B2/F#3 A3 D4 | G2/F#3 B3 D4 | G2/E3 Bb3 D4 | F#2/E3 A3 C#4 | B2/F#3 A3 D4 | E3/G3 B3 D4 | A2/G3 C#4 E4',
      voix: [
        { par: 'boite', vol: 0.21, notes: `${RONDE} | F#5:6 A5:2 C#6:4 | B5:6 A5:2 F#5:4 | G5:4 B5:4 D6:4 | C#6:6 B5:2 A5:4` },
        { par: 'flute', vol: 0.045, cote: -0.35, notes: 'F#4:12 | A4:8 D5:4 | D5:12 | Bb4:8 D5:4 | C#5:8 E5:4 | D5:12 | B4:8 G4:4 | E5:12' },
      ],
      accords: { nappe: 0.024, 'piano:valse': 0.05 },
      basse: 'valse',
      volBasse: 0.12,
      batterie: 'j',
    },
    {
      grille: 'Bb2/F3 A3 D4 | C3/G3 C4 E4 | A2/G3 C4 E4 | D3/F#3 C4 D4 | G2/F#3 B3 D4 | G2/E3 Bb3 D4 | E3/G3 B3 D4 | A2/G3 D4 E4',
      voix: [
        { par: 'flute', vol: 0.1, notes: 'D5:4 F5:4 A5:4 | G5:8 E5:4 | C5:4 E5:4 G5:4 | F#5:8 D5:4 | B5:6 A5:2 F#5:4 | Bb5:6 A5:2 G5:4 | F#5:4 G5:4 B5:4 | A5:8 E5:4' },
        { par: 'cloche', vol: 0.045, cote: 0.4, notes: 'r:8 D6:2 F6:2 | r:12 | r:8 C6:2 E6:2 | r:12 | r:8 D6:2 F#6:2 | r:12 | r:8 B5:2 D6:2 | r:12' },
      ],
      accords: { nappe: 0.027, 'boite:ronde': 0.045 },
      basse: 'valse',
      volBasse: 0.12,
      batterie: 'j',
    },
    {
      grille: 'D3/F#3 A3 C#4 | B2/F#3 A3 D4 | G2/F#3 B3 D4 | G2/E3 Bb3 D4 | F#2/E3 A3 C#4 | E3/G3 B3 D4 | A2/G3 C#4 E4 | D3/F#3 A3 E4',
      voix: [
        { par: 'boite', vol: 0.21, cote: -0.08, notes: `${RONDE} | A5:6 C#6:2 E6:4 | D6:4 B5:4 G5:4 | E5:6 G5:2 C#5:4 | D5:9 r:3` },
        { par: 'choeur', vol: 0.08, cote: 0.2, notes: 'F#4:12 | A4:12 | D5:12 | Bb4:12 | C#5:12 | B4:12 | G4:8 A4:4 | F#4:12' },
      ],
      accords: { nappe: 0.026, 'piano:valse': 0.045 },
      basse: 'valse',
      volBasse: 0.12,
      batterie: 'jjjjjjj.',
    },
  ],
};

const ELAN = 'E3/G3 B3 D4 | C3/G3 B3 E4 | D3/F#3 A3 D4 | B2/F#3 A3 D#4 | E3/G3 B3 D4 | C3/G3 B3 E4 | A2/G3 C4 E4, D3/F#3 C4 D4';
const APPEL = 'E5:2 B4:1 E5:1 G5:2 F#5:1 E5:1 B5:4 A5:2 G5:2 | E5:3 C5:3 G5:2 F#5:1 G5:1 E5:6 | F#5:2 D5:1 F#5:1 A5:2 G5:1 F#5:1 D6:4 B5:2 A5:2 | D#5:3 F#5:3 A5:2 B5:4 r:4 | E5:2 B4:1 E5:1 G5:2 F#5:1 E5:1 B5:4 A5:2 G5:2 | C6:3 B5:3 G5:2 A5:1 B5:1 G5:6 | A5:3 G5:1 E5:2 C5:2 F#5:3 E5:1 D5:4';
/** L'épée de carton : une marche d'aventure pour héros de poche, en mi mineur. */
export const EPOPEE: Arrangement = {
  bpm: 122,
  swing: 0,
  parties: [
    {
      grille: `${ELAN} | G2/G3 B3 D4, B2/F#3 A3 D#4`,
      voix: [{ par: 'pulsar', vol: 0.19, cote: -0.08, notes: `${APPEL} | G5:6 r:2 F#5:2 D#5:2 B4:4` }],
      accords: { 'luth:contre': 0.11 },
      basse: 'galop',
      batterie: 'bbbc',
    },
    {
      grille: 'C3/G3 C4 E4 | D3/F#3 A3 D4 | B2/F#3 A3 D4 | E3/G3 B3 D4 | C3/G3 C4 E4 | D3/F#3 A3 D4 | F3/A3 C4 E4 | B2/F#3 A3 E4, B2/F#3 A3 D#4',
      voix: [
        { par: 'cuivre', vol: 0.18, notes: 'G5:6 E5:2 C5:4 G5:4 | A5:6 F#5:2 D5:8 | F#5:6 D5:2 B4:4 F#5:4 | G5:6 F#5:2 E5:8 | G5:4 C6:4 B5:4 G5:4 | A5:4 D6:4 A5:4 F#5:4 | C6:6 A5:2 F5:4 E5:4 | E5:4 F#5:4 D#5:4 B4:4' },
        { par: 'pulsar', vol: 0.05, cote: 0.45, notes: 'r:8 E5:1 G5:1 C6:1 G5:1 E5:1 G5:1 C6:2 | r:8 F#5:1 A5:1 D6:1 A5:1 F#5:1 A5:1 D6:2 | r:8 D5:1 F#5:1 B5:1 F#5:1 D5:1 F#5:1 B5:2 | r:8 B4:1 E5:1 G5:1 E5:1 B4:1 E5:1 G5:2 | r:16 | r:16 | r:8 A5:1 C6:1 E6:1 C6:1 A5:1 C6:1 E6:2 | r:16' },
      ],
      accords: { nappe: 0.024, 'archet:galop': 0.09 },
      basse: 'galop',
      batterie: 'bbbbbbbe',
    },
    {
      // la halte : le héros se retourne sur le chemin
      grille: 'A2/G3 C4 E4 | D3/F#3 A3 C4 | G2/F#3 B3 D4 | C3/G3 B3 E4 | A2/G3 C4 E4 | F#2/E3 A3 C4 | B2/F#3 A3 E4 | B2/F#3 A3 D#4',
      voix: [
        { par: 'flute', vol: 0.1, notes: 'E5:6 C5:2 A4:4 E5:4 | F#5:6 E5:2 D5:8 | B4:4 D5:4 G5:4 B5:4 | B5:6 G5:2 E5:8 | C5:4 E5:4 A5:4 G5:4 | A5:6 E5:2 C5:8 | B5:6 A5:2 F#5:4 E5:4 | D#5:4 F#5:4 A5:4 B5:4' },
        { par: 'boite', vol: 0.07, cote: 0.35, notes: 'r:12 C6:2 E6:2 | r:12 A5:2 C6:2 | r:16 | r:12 G5:2 B5:2 | r:12 C6:2 E6:2 | r:12 A5:2 C6:2 | r:16 | r:16' },
      ],
      accords: { nappe: 0.028, 'luth:pince': 0.07 },
      basse: 'posee',
      batterie: 'dddddddU',
    },
    {
      grille: `${ELAN} | E3/G3 B3 E4`,
      voix: [
        { par: 'pulsar', vol: 0.19, cote: -0.08, notes: `${APPEL} | E5:2 B4:1 E5:1 G5:1 B5:1 E6:2 r:8` },
        { par: 'cuivre', vol: 0.075, cote: 0.3, notes: 'B4:8 E5:8 | C5:8 B4:8 | A4:8 F#5:8 | F#4:8 D#5:8 | B4:8 E5:8 | E5:8 C5:8 | C5:8 A4:8 | G4:2 G4:2 B4:4 r:8' },
      ],
      accords: { nappe: 0.02, 'archet:galop': 0.085 },
      basse: 'galop',
      batterie: 'bcbcbcbe',
    },
  ],
};

const CANAPE = 'Eb3/G3 Bb3 D4 | D3/F#3 C4 F4 | G2/F3 Bb3 D4 | F3/Ab3 C4 Eb4, Bb2/F3 Ab3 D4 | Eb3/G3 Bb3 D4 | D3/F#3 C4 F4 | G2/F3 Bb3 D4';
const PARESSE = 'r:2 G4:1 Bb4:1 D5:3 F5:1 G5:2 F5:2 D5:4 | C5:3 D5:1 r:2 A4:2 C5:2 D5:2 F#5:4 | G5:3 F5:3 D5:2 Bb4:4 r:4 | Ab4:2 C5:2 Eb5:3 C5:1 D5:3 F5:1 Ab5:4 | r:2 G4:1 Bb4:1 D5:3 F5:1 G5:2 Bb5:2 A5:2 G5:2 | F#5:3 A5:1 r:2 F5:2 D5:2 C5:2 A4:4 | Bb4:3 D5:3 G5:2 F5:2 D5:2 Bb4:4';
/** Le thé du renard : un funk en chaussettes, en sol mineur, qui ne se presse pas. */
export const THE: Arrangement = {
  bpm: 98,
  swing: 0.24,
  parties: [
    {
      grille: `${CANAPE} | C3/G3 Bb3 E4, F3/A3 C4 Eb4`,
      voix: [{ par: 'luth', vol: 0.21, cote: -0.08, notes: `${PARESSE} | E5:3 G5:1 Bb4:4 A4:3 C5:1 Eb5:4` }],
      accords: { piano: 0.075 },
      basse: 'funk',
      batterie: 'lllL',
    },
    {
      grille: 'C3/G3 Bb3 Eb4 | F3/A3 C4 Eb4 | Bb2/F3 A3 D4 | Eb3/G3 Bb3 D4 | A2/G3 C4 Eb4 | D3/F#3 C4 D4 | G2/F3 Bb3 D4 | G2/F3 B3 D4',
      voix: [
        { par: 'flute', vol: 0.1, notes: 'G5:6 F5:2 Eb5:4 C5:4 | A5:6 G5:2 F5:4 C5:4 | D5:4 F5:4 A5:4 C6:4 | Bb5:10 r:2 G5:4 | Eb5:6 G5:2 C6:4 A5:4 | F#5:6 A5:2 D6:4 C6:4 | Bb5:6 G5:2 D5:4 F5:4 | B5:6 A5:2 G5:4 F5:4' },
        { par: 'luth', vol: 0.07, cote: 0.4, notes: 'r:10 G4:1 Bb4:1 Eb5:1 Bb4:1 G4:2 | r:10 A4:1 C5:1 Eb5:1 C5:1 A4:2 | r:16 | r:4 Bb4:1 D5:1 G5:1 D5:1 Bb4:2 r:6 | r:10 G4:1 C5:1 Eb5:1 C5:1 G4:2 | r:10 F#4:1 A4:1 D5:1 A4:1 F#4:2 | r:16 | r:16' },
      ],
      accords: { nappe: 0.024, piano: 0.06 },
      basse: 'dansante',
      batterie: 'lllllllL',
    },
    {
      // on n'entend plus que la basse, et deux qui se répondent
      grille: 'G2/F3 Bb3 D4 | C3/E3 Bb3 D4 | G2/F3 Bb3 D4 | Eb3/G3 Bb3 D4, D3/F#3 C4 F4',
      voix: [
        { par: 'marimba', vol: 0.25, cote: 0.3, notes: 'G4:1 r:1 Bb4:1 G4:1 D5:2 F5:2 r:8 | G4:1 r:1 Bb4:1 G4:1 E5:2 D5:2 r:8 | G4:1 r:1 Bb4:1 D5:1 G5:2 F5:2 r:8 | G5:2 F5:1 D5:1 Bb4:2 G4:2 A4:2 C5:2 F#5:4' },
        { par: 'pulsar', vol: 0.15, cote: -0.35, notes: 'r:8 r:2 D5:1 F5:1 G5:4 | r:8 r:2 E5:1 G5:1 Bb5:4 | r:8 r:2 F5:1 G5:1 Bb5:2 D6:2 | r:16' },
      ],
      accords: { 'piano:contre': 0.05 },
      basse: 'funk',
      batterie: 'l',
    },
    {
      grille: `${CANAPE} | A2/G3 C4 Eb4, D3/F#3 C4 D4`,
      voix: [
        { par: 'pulsar', vol: 0.18, cote: -0.08, notes: `${PARESSE} | C5:3 Eb5:1 G5:4 F#5:3 D5:1 A4:4` },
        { par: 'flute', vol: 0.05, cote: 0.3, notes: 'Bb4:8 D5:8 | A4:8 C5:4 D5:4 | D5:8 F5:8 | C5:8 Ab4:4 D5:4 | Bb4:8 D5:8 | C5:8 F#5:8 | D5:8 F5:8 | Eb5:8 D5:8' },
        { par: 'boite', vol: 0.05, cote: 0.4, notes: 'r:48 r:8 F5:2 Ab5:2 D6:4 | r:48 r:16' },
      ],
      accords: { nappe: 0.02, piano: 0.06 },
      basse: 'funk',
      batterie: 'lLlLlllL',
    },
  ],
};
