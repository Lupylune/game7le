/** Les deux instruments de tout le son du jeu : une onde (`sonne`), un souffle filtré (`frappe`). */
const DEMI_TONS: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function frequence(note: string): number {
  const m = /^([A-G])(b|#)?(\d)$/.exec(note);
  if (!m) throw new Error(`note illisible : ${note}`);
  const midi = 12 * (+m[3] + 1) + DEMI_TONS[m[1]] + (m[2] === 'b' ? -1 : m[2] === '#' ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
}

const ondes = new WeakMap<BaseAudioContext, PeriodicWave>();
/** Onde carrée au quart (25 % du cycle), le timbre creux des vieilles consoles. */
function carree(ctx: BaseAudioContext): PeriodicWave {
  let o = ondes.get(ctx);
  if (!o) {
    const n = 24;
    const reel = new Float32Array(n);
    for (let k = 1; k < n; k++) reel[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
    o = ctx.createPeriodicWave(reel, new Float32Array(n));
    ondes.set(ctx, o);
  }
  return o;
}

const souffles = new WeakMap<BaseAudioContext, AudioBuffer>();
function souffle(ctx: BaseAudioContext): AudioBuffer {
  let b = souffles.get(ctx);
  if (!b) {
    b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    souffles.set(ctx, b);
  }
  return b;
}

interface Note {
  onde: 'carree' | OscillatorType;
  f: number;
  /** Fréquence d'arrivée, pour un glissando */
  vers?: number;
  t: number;
  duree: number;
  vol: number;
  attaque?: number;
  /** Extinction après `duree` (constante de temps) : longue, l'objet résonne */
  fin?: number;
}

export function sonne(ctx: BaseAudioContext, sortie: AudioNode, n: Note) {
  const o = ctx.createOscillator();
  if (n.onde === 'carree') o.setPeriodicWave(carree(ctx));
  else o.type = n.onde;
  o.frequency.setValueAtTime(n.f, n.t);
  if (n.vers) o.frequency.exponentialRampToValueAtTime(n.vers, n.t + n.duree);
  const g = ctx.createGain();
  const a = n.attaque ?? 0.006;
  g.gain.setValueAtTime(0, n.t);
  g.gain.linearRampToValueAtTime(n.vol, n.t + a);
  g.gain.setTargetAtTime(n.vol * 0.55, n.t + a, n.duree * 0.4);
  g.gain.setTargetAtTime(0, n.t + n.duree, n.fin ?? 0.03);
  o.connect(g).connect(sortie);
  o.start(n.t);
  o.stop(n.t + n.duree + 7 * (n.fin ?? 0.03));
}

interface Souffle {
  type: BiquadFilterType;
  f: number;
  /** Fréquence d'arrivée du filtre */
  vers?: number;
  /** Étroitesse du filtre : 1 souffle, 8 presque une note */
  q?: number;
  duree: number;
  vol: number;
  /** Montée ; nulle, le bruit claque */
  attaque?: number;
}

export function frappe(
  ctx: BaseAudioContext,
  sortie: AudioNode,
  t: number,
  { type, f, vers, q = 1, duree, vol, attaque = 0 }: Souffle,
) {
  const s = ctx.createBufferSource();
  s.buffer = souffle(ctx);
  s.loop = true;
  const filtre = ctx.createBiquadFilter();
  filtre.type = type;
  filtre.Q.value = q;
  filtre.frequency.setValueAtTime(f, t);
  if (vers) filtre.frequency.exponentialRampToValueAtTime(vers, t + duree);
  const g = ctx.createGain();
  if (attaque) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attaque);
  } else g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  s.connect(filtre).connect(g).connect(sortie);
  s.start(t);
  s.stop(t + duree + 0.02);
}
