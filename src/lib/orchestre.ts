/**
 * Le petit orchestre des airs arrangés : des instruments plus riches que ceux de
 * `synthe.ts`, une partition à plusieurs voix, et une salle où tout résonne.
 *
 * Une voix s'écrit `note:durée`, en doubles croches (16 par mesure), `r` pour un
 * silence ; `|` décore. Basse, accords et batterie se déduisent de la grille.
 */
import { frappe, frequence, sonne } from './synthe';

export type Instrument =
  | 'pulsar' | 'flute' | 'boite' | 'piano' | 'nappe' | 'basse' | 'luth' | 'cloche' | 'marimba' | 'orgue'
  | 'cuivre' | 'choeur' | 'archet' | 'musette';

interface Voix {
  par: Instrument;
  notes: string;
  vol: number;
  /** De −1 (gauche) à 1 (droite) */
  cote?: number;
}
export interface Partie {
  /** Un accord ou deux par mesure (`,`) : `basse/les autres notes` */
  grille: string;
  voix: Voix[];
  /** Qui joue les accords, et son volume ; `instrument:façon` pour une autre que la sienne */
  accords: Record<string, number>;
  basse: keyof typeof BASSES;
  volBasse?: number;
  /** Une mesure de batterie par lettre de `BATTERIES`, reprise en boucle */
  batterie: string;
}
export interface Arrangement {
  bpm: number;
  /** Doubles croches par mesure : 16, ou 12 pour une valse */
  mesure?: number;
  /** Retard des doubles croches faibles, en part de double croche */
  swing: number;
  parties: Partie[];
}

type Joue = (c: BaseAudioContext, s: AudioNode, t: number, duree: number, f: number, vol: number) => void;

/* ---------- Instruments ---------- */

/** Ondes à la carte : l'amplitude de chaque harmonique */
const ondes = new WeakMap<BaseAudioContext, Map<string, PeriodicWave>>();
function onde(c: BaseAudioContext, nom: string, ampli: (k: number) => number, n = 20): PeriodicWave {
  let o = ondes.get(c);
  if (!o) ondes.set(c, (o = new Map()));
  let w = o.get(nom);
  if (!w) {
    const im = new Float32Array(n);
    for (let k = 1; k < n; k++) im[k] = ampli(k);
    w = c.createPeriodicWave(new Float32Array(n), im);
    o.set(nom, w);
  }
  return w;
}

/** Une voix tenue : onde, filtre, vibrato qui n'arrive qu'une fois la note installée */
function tenue(w: (c: BaseAudioContext) => PeriodicWave, o: { attaque: number; chute: number; coupe: number; vibrato: number; fin: number; souffle?: number }): Joue {
  return (c, s, t, duree, f, vol) => {
    const osc = c.createOscillator();
    osc.setPeriodicWave(w(c));
    osc.frequency.value = f;
    const filtre = c.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.Q.value = 0.4;
    filtre.frequency.setValueAtTime(o.coupe * 1.5, t);
    filtre.frequency.setTargetAtTime(o.coupe, t + 0.02, 0.12);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + o.attaque);
    g.gain.setTargetAtTime(vol * o.chute, t + o.attaque, 0.18);
    g.gain.setTargetAtTime(0, t + duree, o.fin);
    const arret = t + duree + o.fin * 7;
    osc.connect(filtre).connect(g).connect(s);
    osc.start(t);
    osc.stop(arret);
    if (duree > 0.3) {
      const lfo = c.createOscillator();
      lfo.frequency.value = 5.2;
      const prof = c.createGain();
      prof.gain.setValueAtTime(0, t + 0.18);
      prof.gain.linearRampToValueAtTime(o.vibrato, t + 0.5);
      lfo.connect(prof).connect(osc.detune);
      lfo.start(t);
      lfo.stop(arret);
    }
    if (o.souffle) frappe(c, s, t, { type: 'bandpass', f: f * 2, q: 3, duree: 0.09, vol: vol * o.souffle, attaque: 0.012 });
  };
}

const JEU: Record<Instrument, Joue> = {
  // le chant des vieilles consoles : une impulsion au quart, arrondie
  pulsar: tenue((c) => onde(c, 'pulsar', (k) => (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25)), { attaque: 0.012, chute: 0.62, coupe: 3200, vibrato: 13, fin: 0.05 }),
  flute: tenue((c) => onde(c, 'flute', (k) => [0, 1, 0.34, 0.12, 0.05, 0.02][k] ?? 0, 6), { attaque: 0.045, chute: 0.85, coupe: 3600, vibrato: 16, fin: 0.09, souffle: 0.5 }),
  // une lame frappée : la fondamentale tient, le tintement s'éteint aussitôt
  boite: (c, s, t, _d, f, vol) => {
    for (const [k, v, fin] of [[1, 1, 0.36], [3.98, 0.24, 0.08]] as const) if (f * k < 14000) lame(c, s, t, f * k, vol * v, fin);
  },
  // piano électrique : une sinusoïde en module une autre, de moins en moins
  piano: (c, s, t, duree, f, vol) => {
    const [porte, module, prof, g] = [c.createOscillator(), c.createOscillator(), c.createGain(), c.createGain()];
    porte.frequency.value = f;
    module.frequency.value = f * 2;
    prof.gain.setValueAtTime(f * 1.5, t);
    prof.gain.setTargetAtTime(f * 0.18, t, 0.14);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.006);
    g.gain.setTargetAtTime(vol * 0.25, t + 0.006, 0.4);
    g.gain.setTargetAtTime(0, t + duree, 0.07);
    module.connect(prof).connect(porte.frequency);
    porte.connect(g).connect(s);
    for (const o of [porte, module]) {
      o.start(t);
      o.stop(t + duree + 0.5);
    }
  },
  // deux ondes riches à peine désaccordées, sous un filtre qui s'ouvre
  nappe: (c, s, t, duree, f, vol) => {
    const filtre = c.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.frequency.setValueAtTime(500, t);
    filtre.frequency.linearRampToValueAtTime(1300, t + duree * 0.6);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + Math.min(0.35, duree * 0.4));
    g.gain.setTargetAtTime(0, t + duree - 0.05, 0.16);
    filtre.connect(g).connect(s);
    for (const d of [-7, 7]) {
      const o = c.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = f;
      o.detune.value = d;
      o.connect(filtre);
      o.start(t);
      o.stop(t + duree + 0.85);
    }
  },
  // une corde pincée : tout est dans l'attaque, puis l'aigu s'étouffe
  luth: (c, s, t, duree, f, vol) => {
    const o = c.createOscillator();
    o.setPeriodicWave(onde(c, 'luth', (k) => Math.sin(k * Math.PI * 0.17) / k ** 0.8));
    o.frequency.setValueAtTime(f * 1.012, t);
    o.frequency.setTargetAtTime(f, t, 0.02);
    const [filtre, g] = [c.createBiquadFilter(), c.createGain()];
    filtre.type = 'lowpass';
    filtre.frequency.setValueAtTime(5200, t);
    filtre.frequency.setTargetAtTime(900, t, 0.07);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.setTargetAtTime(0, t + 0.003, Math.min(0.34, 0.12 + duree * 0.35));
    o.connect(filtre).connect(g).connect(s);
    o.start(t);
    o.stop(t + Math.min(1.9, 0.75 + duree * 2));
  },
  // une cloche : des partiels qui ne s'accordent pas tout à fait
  cloche: (c, s, t, _d, f, vol) => {
    for (const [k, v, fin] of [[1, 1, 0.75], [2.76, 0.34, 0.3], [5.4, 0.12, 0.1]] as const) if (f * k < 15000) lame(c, s, t, f * k, vol * v, fin);
  },
  marimba: (c, s, t, _d, f, vol) => {
    lame(c, s, t, f, vol, 0.13);
    lame(c, s, t, f * 3.93, vol * 0.3, 0.025);
  },
  orgue: tenue((c) => onde(c, 'orgue', (k) => [0, 1, 0.75, 0.4, 0.5, 0.1, 0.3, 0.05, 0.3][k] ?? 0, 9), { attaque: 0.014, chute: 0.95, coupe: 4200, vibrato: 5, fin: 0.07 }),
  musette: tenue((c) => onde(c, 'musette', (k) => (k % 2 ? 1 : 0.55) / k ** 0.9, 16), { attaque: 0.03, chute: 0.88, coupe: 2700, vibrato: 14, fin: 0.06 }),
  // la bouche s'ouvre lentement sur un « a »
  choeur: tenue((c) => onde(c, 'choeur', (k) => formant(k, 2, 4), 10), { attaque: 0.13, chute: 0.95, coupe: 2300, vibrato: 18, fin: 0.2 }),
  // le timbre s'éclaire pendant qu'on souffle
  cuivre: (c, s, t, duree, f, vol) => {
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(f * 0.985, t);
    o.frequency.setTargetAtTime(f, t, 0.025);
    const [filtre, g] = [c.createBiquadFilter(), c.createGain()];
    filtre.type = 'lowpass';
    filtre.Q.value = 0.8;
    filtre.frequency.setValueAtTime(f * 1.2, t);
    filtre.frequency.linearRampToValueAtTime(Math.min(5200, f * 6), t + 0.09);
    filtre.frequency.setTargetAtTime(f * 3.2, t + 0.1, 0.25);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.035);
    g.gain.setTargetAtTime(vol * 0.75, t + 0.05, 0.2);
    g.gain.setTargetAtTime(0, t + duree, 0.05);
    o.connect(filtre).connect(g).connect(s);
    o.start(t);
    o.stop(t + duree + 0.35);
  },
  // un coup d'archet bref
  archet: (c, s, t, duree, f, vol) => {
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.value = f;
    const [filtre, g] = [c.createBiquadFilter(), c.createGain()];
    filtre.type = 'lowpass';
    filtre.frequency.value = 2100;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.018);
    g.gain.setTargetAtTime(0, t + duree * 0.7, 0.05);
    o.connect(filtre).connect(g).connect(s);
    o.start(t);
    o.stop(t + duree + 0.3);
  },
  // ronde, avec assez d'harmoniques pour s'entendre sur un téléphone
  basse: (c, s, t, duree, f, vol) => {
    const o = c.createOscillator();
    o.setPeriodicWave(onde(c, 'basse', (k) => [0, 1, 0.5, 0.3, 0.16, 0.1, 0.06][k] ?? 0, 7));
    o.frequency.value = f;
    const filtre = c.createBiquadFilter();
    filtre.type = 'lowpass';
    filtre.Q.value = 1.6;
    filtre.frequency.setValueAtTime(1500, t);
    filtre.frequency.setTargetAtTime(420, t, 0.09);
    const g = c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.setTargetAtTime(vol * 0.6, t + 0.01, 0.2);
    g.gain.setTargetAtTime(0, t + duree, 0.035);
    o.connect(filtre).connect(g).connect(s);
    o.start(t);
    o.stop(t + duree + 0.3);
  },
};
const formant = (k: number, a: number, b: number) => (0.9 / k) * (0.25 + Math.exp(-(((k - a) / 1.3) ** 2)) + 0.5 * Math.exp(-(((k - b) / 1.6) ** 2)));
/** À volume écrit égal, chacun s'entend autant que l'impulsion (mesuré, en LUFS) */
const NIVEAU: Partial<Record<Instrument, number>> = { luth: 1.66, cloche: 0.51, orgue: 0.5, musette: 0.53, choeur: 0.47, cuivre: 0.62, archet: 0.62 };
/** Une note d'un instrument, à son niveau */
export const joueNote = (c: BaseAudioContext, s: AudioNode, par: Instrument, t: number, duree: number, f: number, vol: number) => JEU[par](c, s, t, duree, f, vol * (NIVEAU[par] ?? 1));

function lame(c: BaseAudioContext, s: AudioNode, t: number, f: number, vol: number, fin: number) {
  const [o, g] = [c.createOscillator(), c.createGain()];
  o.frequency.value = f;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.003);
  g.gain.setTargetAtTime(0, t + 0.003, fin);
  o.connect(g).connect(s);
  o.start(t);
  o.stop(t + fin * 6);
}

/** `k` grosse caisse, `s` balais, `t` bord du tambour, `h` charleston, `o` ouvert, `c` maracas, `d` `q` darbouka
 *  (creux, sec), `g` `m` toms, `i` triangle, `z` cymbale ; majuscule : appuyé */
export function tape(c: BaseAudioContext, s: AudioNode, t: number, quoi: string) {
  const v = quoi === quoi.toUpperCase() ? 1.35 : 1;
  switch (quoi.toLowerCase()) {
    case 'k':
      return sonne(c, s, { onde: 'sine', f: 135, vers: 46, t, duree: 0.1, vol: 0.2 * v, attaque: 0.003, fin: 0.04 });
    case 's':
      sonne(c, s, { onde: 'triangle', f: 210, vers: 150, t, duree: 0.05, vol: 0.07 * v, attaque: 0.002 });
      return frappe(c, s, t, { type: 'bandpass', f: 2600, q: 0.6, duree: 0.16, vol: 0.085 * v });
    case 't':
      sonne(c, s, { onde: 'triangle', f: 820, vers: 640, t, duree: 0.02, vol: 0.09 * v, attaque: 0.001, fin: 0.012 });
      return frappe(c, s, t, { type: 'bandpass', f: 3200, q: 2, duree: 0.03, vol: 0.05 * v });
    case 'd':
      return sonne(c, s, { onde: 'sine', f: 165, vers: 82, t, duree: 0.13, vol: 0.145 * v, attaque: 0.003, fin: 0.05 });
    case 'q':
      sonne(c, s, { onde: 'triangle', f: 520, vers: 430, t, duree: 0.03, vol: 0.06 * v, attaque: 0.001, fin: 0.02 });
      return frappe(c, s, t, { type: 'bandpass', f: 3800, q: 1.4, duree: 0.05, vol: 0.075 * v });
    case 'g':
      return sonne(c, s, { onde: 'sine', f: 128, vers: 74, t, duree: 0.16, vol: 0.115 * v, attaque: 0.003, fin: 0.05 });
    case 'm':
      return sonne(c, s, { onde: 'sine', f: 196, vers: 118, t, duree: 0.13, vol: 0.1 * v, attaque: 0.003, fin: 0.045 });
    case 'i':
      lame(c, s, t, 4180, 0.016 * v, 0.28);
      return lame(c, s, t, 6830, 0.009 * v, 0.18);
    case 'z':
      return frappe(c, s, t, { type: 'highpass', f: 5200, duree: 0.9, vol: 0.055 * v });
    case 'h':
      return frappe(c, s, t, { type: 'highpass', f: 8000, duree: 0.04, vol: 0.036 * v });
    case 'o':
      return frappe(c, s, t, { type: 'highpass', f: 7000, duree: 0.2, vol: 0.034 * v });
    case 'c':
      return frappe(c, s, t, { type: 'bandpass', f: 6200, q: 1.2, duree: 0.055, vol: 0.034 * v, attaque: 0.014 });
  }
}
/** Une mesure : les frappes de chaque double croche, `.` rien, plusieurs collées */
const BATTERIES: Record<string, string> = {
  a: 'kC . c . C . c . tC . c . C . c c',
  b: 'KH . h . sH . h . H h kh . sH . h .',
  c: 'KH . h . sH . h k H . kh . sH . ho .',
  d: 'kC . . . c . . . C . . . c . . .',
  e: 'KH . h . sH . h . s . s . sH s S S',
  // la forêt, les moulins (à trois temps), le désert
  f: 'k . c . t . C . . k c . t . C c',
  v: 'k . . . h . . . h . . .',
  w: 'k . c . t . c . t . C .',
  g: 'D . c q . . D . C . q . D . q q',
  G: 'D . C . q . . q D . D . q . q .',
  // les îles, le givre
  i: 'i . . . . . . . c . . . c . . .',
  n: 'k . . . . . . . ti . . . . . . .',
  // la braise, la citadelle
  r: 'KH . h k SH . h . kH . Kh . SH . h s',
  R: 'KZ . h k SH . h . kH . Kh . SH . h .',
  T: 'Kg . . g . . m . Kg . g . m . M .',
  U: 'Kg . g . m . m g Kg . g g m m S S',
  p: 'K . . . s . . . K . k . s . . .',
  P: 'KZ . . . s . . . K . k . s . s s',
  // les autres airs du lac : le swing (deux mesures par ligne), la berceuse, le funk
  x: 'kh . th h kh . th h kh . th h kh . th h',
  X: 'k . H . . . H . k . H . . . H h',
  y: 'kh . th h kh . th h kh . th k sh s sh S',
  j: 'i . . . c . . . c . . .',
  l: 'KH . h c SH . h k h c KH . SH . h c',
  L: 'KH . h c SH . h k h c KH . SH s o s',
};

/* ---------- Partition ---------- */

interface Evenement {
  par: Instrument | 'tambour';
  /** En doubles croches */
  duree: number;
  f: number;
  vol: number;
  cote: number;
  quoi?: string;
}

/** Un motif et sa moitié, pour les mesures à deux accords. `*` l'accord, un chiffre l'une de
 *  ses notes, `L` la plus haute, `'` une octave dessus ; `!` appuyé, `~` en retrait. */
const FACONS: Record<string, [string, string?]> = {
  tenue: ['='],
  syncope: ['*:3 r:3 *~:2 r:2 *:5 r:1', '*:3 r:3 *~:2'],
  vague: ["0':2 1'~:2 2':2 1'~:2 L':2 1'~:2 2':2 0'~:2", "0':2 1'~:2 2':2 1'~:2"],
  ronde: ["0':2 1'~:2 2':2 L'~:2 2':2 1'~:2"],
  valse: ['r:4 *:3 r:1 *~:3 r:1'],
  galop: ['*:1 r:2 *~:1 r:2 *:1 r:3 *~:1 r:2 *:1 r:2', '*:1 r:2 *~:1 r:2 *:1 r:1'],
  contre: ['r:2 *:1 r:3 *:1 r:3 *:1 r:3 *:1 r:1', 'r:2 *:1 r:3 *:1 r:1'],
  pince: ['0:2 2~:2 1:2 L~:2 2:2 1~:2 L:2 1~:2', '0:2 2~:2 1:2 L~:2'],
  charleston: ['*:2 r:1 *~:1 r:4 *:2 r:1 *~:1 r:4', '*:2 r:1 *~:1 r:4'],
  goutte: ["0':2 r:4 2'~:2 r:2 1':2 r:4", "0':2 r:2 2'~:2 r:2"],
  toccata: ["0':1 1'~:1 L':1 1'~:1 2':1 1'~:1 L':1 1'~:1 0':1 1'~:1 L':1 1'~:1 2':1 1'~:1 L':1 1'~:1", "0':1 1'~:1 L':1 1'~:1 2':1 1'~:1 L':1 1'~:1"],
};
const SIENNE: Partial<Record<Instrument, string>> = { nappe: 'tenue', piano: 'syncope', boite: 'vague' };
/** `R` la fondamentale, `O` son octave (dessous, si elle est déjà haute), `Q` la quinte au-dessus, `q` la quarte au-dessous, `>` un pas vers la suivante */
const BASSES = {
  posee: ['R:7 r:3 R~:5 r:1', 'R:6 r:2'],
  dansante: ['R!:3 r:3 O~:2 R:3 q~:1 r:2 >~:2', 'R!:3 r:1 O~:2 >~:2'],
  valse: ['R:5 r:7'],
  galop: ['R!:2 R~:1 O~:1 R:2 R~:1 O~:1 R!:2 R~:1 Q~:1 O~:2 >~:2', 'R!:2 R~:1 O~:1 R:2 >~:2'],
  bourdon: ['R:10 r:2 Q~:2 R~:2', 'R:8'],
  marche: ['R!:3 r:1 Q~:3 r:1 R:3 r:1 q~:2 >~:2', 'R!:3 r:1 Q~:2 >~:2'],
  marchante: ['R!:2 Q~:2 O:2 Q~:2 R:2 q~:2 Q~:2 >:2', 'R!:2 Q~:2 O:2 >:2'],
  funk: ['R!:2 r:1 O~:1 r:2 R:2 r:2 Q:2 O~:1 r:1 >~:2', 'R!:2 r:1 O~:1 R:2 >~:2'],
} satisfies Record<string, [string, string?]>;
const force = (j: string) => (j.includes('!') ? 1.1 : j.includes('~') ? 0.66 : 1);
/** Lit `quoi:durée …` : chaque jeton et l'instant où il tombe */
function lis(ligne: string): { quoi: string; i: number; d: number }[] {
  let i = 0;
  return ligne.split(/[\s|]+/).filter(Boolean).map((j) => {
    const [quoi, d] = j.split(':');
    i += +d;
    return { quoi, i: i - +d, d: +d };
  });
}

const demi = (f: number, n: number) => f * 2 ** (n / 12);

/** Toute la partition à plat : ce qui part à chaque double croche. */
export function deplie(a: Arrangement): Evenement[][] {
  const pas: Evenement[][] = [];
  const pose = (i: number, e: Evenement) => (pas[i] ??= []).push(e);
  let debut = 0;
  const mesure = a.mesure ?? 16;
  const grilles = a.parties.map((p) => p.grille.split('|').map((m) => m.trim().split(/\s*,\s*/).map((x) => x.split('/').map((n) => n.trim().split(/\s+/)))));
  for (const [np, p] of a.parties.entries()) {
    const mesures = grilles[np];
    for (const v of p.voix) {
      const l = lis(v.notes);
      const fin = l[l.length - 1].i + l[l.length - 1].d;
      if (fin !== mesures.length * mesure) throw new Error(`voix ${v.par} de la partie ${np} : ${fin} pas pour ${mesures.length * mesure}`);
      for (const { quoi, i, d } of l) if (quoi !== 'r') pose(debut + i, { par: v.par, duree: d, f: frequence(quoi), vol: v.vol, cote: v.cote ?? 0 });
    }
    for (const [m, accords] of mesures.entries()) {
      const la = debut + m * mesure;
      const long = mesure / accords.length;
      for (const [k, [[bas], notes]] of accords.entries()) {
        const ici = la + k * long;
        const fs = notes.map(frequence);
        const eventail = (n: number) => (n / (fs.length - 1) - 0.5) * 0.9;
        for (const [qui, vol] of Object.entries(p.accords)) {
          const [par, facon = SIENNE[qui as Instrument]!] = qui.split(':') as [Instrument, string?];
          const [plein, demie] = FACONS[facon];
          if (plein === '=') {
            fs.forEach((f, n) => pose(ici, { par, duree: long, f, vol, cote: eventail(n) }));
            continue;
          }
          for (const { quoi, i, d } of lis(k || accords.length > 1 ? demie! : plein)) {
            if (quoi[0] === 'r') continue;
            const v = vol * force(quoi);
            if (quoi[0] === '*') fs.forEach((f, n) => pose(ici + i, { par, duree: d, f, vol: v, cote: -0.25 + eventail(n) * 0.4 }));
            else pose(ici + i, { par, duree: d, f: fs[quoi[0] === 'L' ? fs.length - 1 : Math.min(+quoi[0], fs.length - 1)] * (quoi.includes("'") ? 2 : 1), vol: v, cote: i % 4 ? 0.45 : 0.2 });
          }
        }
        const f = frequence(bas);
        const suivants = k + 1 < accords.length ? accords[k + 1] : (mesures[m + 1] ?? grilles[(np + 1) % grilles.length][0])[0];
        const vers = frequence(suivants[0][0]);
        const notesBasse: Record<string, number> = { R: f, O: demi(f, f > 125 ? -12 : 12), Q: demi(f, 7), q: demi(f, -5), '>': demi(vers, vers <= f ? 2 : -1) };
        const [plein, demie] = BASSES[p.basse] as [string, string?];
        for (const { quoi, i, d } of lis(accords.length > 1 ? demie! : plein))
          if (quoi[0] !== 'r') pose(ici + i, { par: 'basse', duree: d, f: notesBasse[quoi[0]], vol: (p.volBasse ?? 0.145) * force(quoi), cote: 0 });
      }
      BATTERIES[p.batterie[m % p.batterie.length]]?.split(' ').forEach((x, q) => {
        for (const quoi of x) if (quoi !== '.') pose(la + q, { par: 'tambour', duree: 1, f: 0, vol: 1, cote: /[hocqi]/i.test(quoi) ? 0.3 : 0, quoi });
      });
    }
    debut += mesures.length * mesure;
  }
  for (let i = 0; i < debut; i++) pas[i] ??= [];
  return pas;
}

/** Sa longueur, en doubles croches */
export const longueur = (a: Arrangement) => a.parties.reduce((n, p) => n + p.grille.split('|').length, 0) * (a.mesure ?? 16);

const scenes = new WeakMap<AudioNode, Map<number, AudioNode>>();
const deplies = new Map<Arrangement, Evenement[][]>();
/** Joue la double croche numéro `pas` à l'instant `t`. */
export function dirige(c: BaseAudioContext, sortie: AudioNode, a: Arrangement, pas: number, t: number) {
  let p = deplies.get(a);
  if (!p) deplies.set(a, (p = deplie(a)));
  const double = 15 / a.bpm;
  if (pas % 2) t += double * a.swing;
  // une place par côté, gardée d'une note à l'autre
  let places = scenes.get(sortie);
  if (!places) scenes.set(sortie, (places = new Map()));
  for (const e of p[pas % p.length]) {
    const cote = Math.round(e.cote * 5) / 5;
    let s = cote ? places.get(cote) : sortie;
    if (!s) {
      const pan = c.createStereoPanner();
      pan.pan.value = cote;
      pan.connect(sortie);
      places.set(cote, (s = pan));
    }
    // une main n'est jamais tout à fait régulière
    const quand = t + (e.par === 'tambour' || e.par === 'basse' ? 0 : Math.random() * 0.008);
    const vol = e.vol * (0.92 + Math.random() * 0.16);
    if (e.quoi) tape(c, s, quand, e.quoi);
    else joueNote(c, s, e.par as Instrument, quand, e.duree * double * 0.95, e.f, vol);
  }
}

/** La salle : un écho calé sur la croche pointée de l'air, et une réverbération légère. */
export function monteSalle(c: BaseAudioContext, dehors: AudioNode, bpm: number): { entree: GainNode; sortie: GainNode } {
  const vers = c.createGain();
  vers.connect(dehors);
  const entree = c.createGain();
  entree.gain.value = 0.9;
  const doux = c.createBiquadFilter();
  doux.type = 'highshelf';
  doux.frequency.value = 4500;
  doux.gain.value = -2;
  entree.connect(doux).connect(vers);
  // l'aigu et le grave n'ont rien à faire dans l'écho
  const passe = c.createBiquadFilter();
  passe.type = 'bandpass';
  passe.frequency.value = 1300;
  passe.Q.value = 0.5;
  doux.connect(passe);
  const [echo, retour, envoi] = [c.createDelay(2), c.createGain(), c.createGain()];
  echo.delayTime.value = 45 / bpm;
  retour.gain.value = 0.3;
  envoi.gain.value = 0.2;
  passe.connect(envoi).connect(echo).connect(vers);
  echo.connect(retour).connect(echo);
  const salle = c.createConvolver();
  const n = Math.round(c.sampleRate * 1.1);
  const b = c.createBuffer(2, n, c.sampleRate);
  for (const k of [0, 1]) {
    const d = b.getChannelData(k);
    let bas = 0;
    for (let i = 0; i < n; i++) {
      bas += (Math.random() * 2 - 1 - bas) * (0.5 - 0.38 * (i / n)); // de plus en plus sourde
      d[i] = bas * (1 - i / n) ** 3;
    }
  }
  salle.buffer = b;
  const part = c.createGain();
  part.gain.value = 0.3;
  passe.connect(salle).connect(part).connect(vers);
  return { entree, sortie: vers };
}
