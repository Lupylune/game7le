/**
 * Le petit orchestre des airs arrangés : des instruments plus riches que ceux de
 * `synthe.ts`, une partition à plusieurs voix, et une salle où tout résonne.
 *
 * Une voix s'écrit `note:durée`, en doubles croches (16 par mesure), `r` pour un
 * silence ; `|` décore. Basse, accords et batterie se déduisent de la grille.
 */
import { frappe, frequence, sonne } from './synthe';

type Instrument = 'pulsar' | 'flute' | 'boite' | 'piano' | 'nappe' | 'basse';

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
  /** Ce que jouent les accords : une nappe tenue, un piano syncopé, une boîte à musique égrenée */
  accords: Partial<Record<'nappe' | 'piano' | 'boite', number>>;
  basse: 'posee' | 'dansante';
  /** Une mesure de batterie par lettre de `BATTERIES`, reprise en boucle */
  batterie: string;
}
export interface Arrangement {
  bpm: number;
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

/** `k` grosse caisse, `s` balais, `t` bord du tambour, `h` charleston, `o` ouvert, `c` maracas ; majuscule : appuyé */
function tape(c: BaseAudioContext, s: AudioNode, t: number, quoi: string) {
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

const demi = (f: number, n: number) => f * 2 ** (n / 12);

/** Toute la partition à plat : ce qui part à chaque double croche. */
export function deplie(a: Arrangement): Evenement[][] {
  const pas: Evenement[][] = [];
  const pose = (i: number, e: Evenement) => (pas[i] ??= []).push(e);
  let debut = 0;
  const grilles = a.parties.map((p) => p.grille.split('|').map((m) => m.trim().split(/\s*,\s*/).map((x) => x.split('/').map((n) => n.trim().split(/\s+/)))));
  for (const [np, p] of a.parties.entries()) {
    const mesures = grilles[np];
    for (const v of p.voix) {
      let i = debut;
      for (const j of v.notes.split(/[\s|]+/).filter(Boolean)) {
        const [n, d] = j.split(':');
        if (n !== 'r') pose(i, { par: v.par, duree: +d, f: frequence(n), vol: v.vol, cote: v.cote ?? 0 });
        i += +d;
      }
      if (i !== debut + mesures.length * 16) throw new Error(`voix ${v.par} de la partie ${np} : ${i - debut} pas pour ${mesures.length * 16}`);
    }
    for (const [m, accords] of mesures.entries()) {
      const la = debut + m * 16;
      const long = 16 / accords.length;
      for (const [k, [[bas], notes]] of accords.entries()) {
        const ici = la + k * long;
        const fs = notes.map(frequence);
        const eventail = (n: number) => (n / (fs.length - 1) - 0.5) * 0.9;
        if (p.accords.nappe) fs.forEach((f, n) => pose(ici, { par: 'nappe', duree: long, f, vol: p.accords.nappe!, cote: eventail(n) }));
        if (p.accords.piano)
          for (const [q, d, v] of long === 16 ? [[0, 3, 1], [6, 2, 0.7], [10, 5, 0.85]] : [[0, 3, 1], [6, 2, 0.75]])
            fs.forEach((f, n) => pose(ici + q, { par: 'piano', duree: d, f, vol: p.accords.piano! * v, cote: -0.25 + eventail(n) * 0.4 }));
        // égrenés une octave plus haut, en vague
        if (p.accords.boite) for (let q = 0; q < long; q += 2) pose(ici + q, { par: 'boite', duree: 2, f: fs[[0, 1, 2, 1, fs.length - 1, 1, 2, 0][q / 2 % 8] % fs.length] * 2, vol: p.accords.boite * (q % 4 ? 0.75 : 1), cote: q % 4 ? 0.45 : 0.2 });
        // la basse : fondamentale, octave, quinte, et un pas vers la suivante
        const f = frequence(bas);
        const suivants = k + 1 < accords.length ? accords[k + 1] : (mesures[m + 1] ?? grilles[(np + 1) % grilles.length][0])[0];
        const vers = frequence(suivants[0][0]);
        const approche = demi(vers, vers <= f ? 2 : -1);
        const b = (q: number, d: number, g: number, v = 1) => pose(ici + q, { par: 'basse', duree: d, f: g, vol: 0.145 * v, cote: 0 });
        if (p.basse === 'posee') {
          b(0, long === 16 ? 7 : 6, f);
          if (long === 16) b(10, 5, f, 0.7);
        } else if (long === 16) {
          b(0, 3, f, 1.1);
          b(6, 1.6, demi(f, 12), 0.6);
          b(8, 3, f, 0.9);
          b(11, 1, demi(f, -5), 0.6);
          b(14, 1.7, approche, 0.75);
        } else {
          b(0, 3, f, 1.1);
          b(4, 1.5, demi(f, 12), 0.55);
          b(6, 1.7, approche, 0.75);
        }
      }
      BATTERIES[p.batterie[m % p.batterie.length]]?.split(' ').forEach((x, q) => {
        for (const quoi of x) if (quoi !== '.') pose(la + q, { par: 'tambour', duree: 1, f: 0, vol: 1, cote: /[hoc]/i.test(quoi) ? 0.3 : 0, quoi });
      });
    }
    debut += mesures.length * 16;
  }
  for (let i = 0; i < debut; i++) pas[i] ??= [];
  return pas;
}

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
    else JEU[e.par as Instrument](c, s, quand, e.duree * double * 0.95, e.f, vol);
  }
}

/** La salle : un écho calé sur la croche pointée de l'air, et une réverbération légère. */
export function monteSalle(c: BaseAudioContext, vers: AudioNode, bpm: number): GainNode {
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
  return entree;
}

/* ---------- Partitions ---------- */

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
