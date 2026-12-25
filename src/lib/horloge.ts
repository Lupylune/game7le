/**
 * Une horloge que l'on avance à la main, à la place de celle du navigateur.
 *
 * Une épreuve n'est pas faite que de gestes : l'échiquier répond après une demi-
 * seconde, une lettre se retourne, un verrou se lève. Pour rattraper cinq minutes
 * de jeu en un instant, ces attentes doivent s'écouler au même rythme que les
 * gestes. `installe()` remplace donc minuteurs, frames et heure de **toute la
 * page** : à réserver au cadre du spectateur (`CadreDirect`), qui ne contient
 * rien d'autre. Le planificateur de React, qui a pris les vrais minuteurs à son
 * chargement, continue de tourner.
 */
import { flushSync } from 'react-dom';

interface Minuteur {
  t: number;
  chaque: number | null;
  f: () => void;
}

/** Tick d'une frame, et plancher d'un intervalle */
const FRAME_MS = 16;
const PLANCHER_MS = 4;

/** Rend la main au navigateur, le temps que React finisse ce qu'un geste a déclenché. */
const relais = new MessageChannel();
const attentes: (() => void)[] = [];
relais.port1.onmessage = () => attentes.shift()?.();
const souffle = () =>
  new Promise<void>((r) => {
    attentes.push(r);
    relais.port2.postMessage(0);
  });

export class Horloge {
  /** Temps écoulé (ms) depuis `raz()` */
  t = 0;
  private origine = 0;
  private suivant = 1e9; // loin des vrais identifiants
  private minuteurs = new Map<number, Minuteur>();
  /** Change à chaque `raz()` : une avance en cours s'arrête là */
  private vie = 0;

  installe() {
    this.origine = performance.now();
    const ecart = Date.now() - this.origine;
    const [clearT, clearI, cancel] = [window.clearTimeout, window.clearInterval, window.cancelAnimationFrame];
    const pose = (f: unknown, ms: unknown, repete: boolean, args: unknown[]) => {
      const attente = Math.max(repete ? PLANCHER_MS : 0, Number(ms) || 0);
      const id = this.suivant++;
      if (typeof f === 'function')
        this.minuteurs.set(id, { t: this.t + attente, chaque: repete ? attente : null, f: () => f(...args) });
      return id;
    };
    const retire = (vrai: (id?: number) => void) => (id?: number) => {
      if (id == null || !this.minuteurs.delete(id)) vrai.call(window, id);
    };
    const maintenant = () => this.origine + this.t;
    Object.assign(window, {
      setTimeout: (f: unknown, ms?: number, ...a: unknown[]) => pose(f, ms, false, a),
      setInterval: (f: unknown, ms?: number, ...a: unknown[]) => pose(f, ms, true, a),
      requestAnimationFrame: (f: FrameRequestCallback) => pose(() => f(maintenant()), FRAME_MS, false, []),
      clearTimeout: retire(clearT),
      clearInterval: retire(clearI),
      cancelAnimationFrame: retire(cancel as (id?: number) => void),
    });
    performance.now = maintenant;
    Date.now = () => Math.round(ecart + maintenant());
  }

  /** Nouvelle épreuve : on repart de zéro, sans aucun minuteur. */
  raz() {
    this.vie++;
    this.origine += this.t;
    this.t = 0;
    this.minuteurs.clear();
  }

  private prochain(): [number, Minuteur] | null {
    let p: [number, Minuteur] | null = null;
    for (const m of this.minuteurs) if (!p || m[1].t < p[1].t) p = m;
    return p;
  }

  /**
   * Avance jusqu'à `vers`, minuteurs et gestes joués chacun à son heure, dans
   * l'ordre. À heure égale le minuteur passe d'abord : le vrai avait forcément
   * sonné avant que le joueur ne réponde.
   */
  async avance(vers: number, geste: () => { t: number; fais: () => void } | null) {
    const vie = this.vie;
    for (;;) {
      const g = geste();
      const m = this.prochain();
      if (m && m[1].t <= vers && (!g || m[1].t <= g.t)) {
        const [id, { t, chaque, f }] = m;
        this.t = Math.max(this.t, t);
        if (chaque == null) this.minuteurs.delete(id);
        else m[1].t = t + chaque;
        joue(f);
      } else if (g && g.t <= vers) {
        this.t = Math.max(this.t, g.t);
        joue(g.fais);
      } else break;
      // deux tours : le rendu, puis ses effets
      await souffle();
      await souffle();
      if (vie !== this.vie) return;
    }
    this.t = Math.max(this.t, vers);
  }
}

function joue(f: () => void) {
  try {
    flushSync(f);
  } catch {
    // un geste qui ne s'applique plus : la suite continue
  }
}
