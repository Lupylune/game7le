/**
 * Le direct d'une course en salon : un joueur arrivé regarde un autre finir.
 *
 * Ce qui circule est ce que garde déjà un enregistrement, les gestes du joueur
 * (`lib/enregistrement`) : le spectateur remonte la même épreuve, depuis la même
 * graine, et les lui rend une seconde plus tard. Ils passent par un canal à part,
 * un par joueur regardé, ouvert seulement tant que quelqu'un regarde : Supabase
 * compte chaque message une fois par destinataire, et le salon n'en a pas besoin.
 *
 * Les gestes d'une épreuve sont numérotés. À qui arrive en route, ou en a manqué
 * (coupure), l'émetteur renvoie la suite depuis le numéro demandé.
 */
import { lisLangue, type Langue } from './langue';
import type { RealtimeChannel } from '@supabase/supabase-js';
import { estEvenement, type Enregistreur, type Evenement } from './enregistrement';
import type { GameLine } from './storage';
import { supabase } from './supabase';

/** Au plus un envoi par `LOT_MS`, et un signe de vie par `REPOS_MS` si rien ne bouge. */
const LOT_MS = 500;
const REPOS_MS = 1000;
/** Recul du spectateur : de quoi recevoir un lot avant d'avoir à le jouer. */
export const RECUL_MS = 1100;
const GESTES_PAR_ENVOI = 700;
const GESTES_MAX = 5000;
const SILENCE_MS = 3500;

export type Fin = Pick<GameLine, 'status' | 'adjustMs' | 'detail'> & { ms: number };

interface Envoi {
  /** Jeton de l'épreuve : change à chaque montage, donc aussi après un rechargement. Vide : rien à voir. */
  e: string;
  i: number;
  avant: number;
  reserve: number;
  /** Rang du premier geste envoyé */
  k: number;
  ev: Evenement[];
  /** Où en est l'épreuve (ms) une fois ces gestes rendus ; `null` : la suite arrive. */
  o: number | null;
  fin: Fin | null;
  /** Langue des mots de l'épreuve ; absente : français */
  l?: Langue;
}

/* ===== Un canal qui se rouvre tout seul ===== */

const fermetures = new Map<string, Promise<unknown>>();

class Fil {
  private canal: RealtimeChannel | null = null;
  private ouvert = false;
  private clos = false;
  private essais = 0;
  private minuteur = 0;
  private readonly nom: string;
  private readonly ecoute: Record<string, (x: unknown) => void>;
  private readonly surOuverture: () => void;

  constructor(nom: string, ecoute: Record<string, (x: unknown) => void>, surOuverture: () => void) {
    this.nom = nom;
    this.ecoute = ecoute;
    this.surOuverture = surOuverture;
    void this.ouvre();
  }

  private async ouvre() {
    // le même canal ne se rouvre qu'une fois le précédent parti
    await Promise.race([fermetures.get(this.nom), new Promise((r) => setTimeout(r, 3000))]);
    if (this.clos || !supabase || this.canal) return;
    const canal = supabase.channel(this.nom);
    this.canal = canal;
    for (const [event, f] of Object.entries(this.ecoute))
      canal.on('broadcast', { event }, ({ payload }) => {
        if (this.canal === canal) f(payload);
      });
    canal.subscribe((statut) => {
      if (this.canal !== canal || this.clos) return;
      if (statut === 'SUBSCRIBED') {
        this.essais = 0;
        this.ouvert = true;
        this.surOuverture();
        return;
      }
      this.lache();
      this.minuteur = window.setTimeout(() => void this.ouvre(), Math.min(15_000, 1500 * 2 ** this.essais++));
    });
  }

  private lache() {
    const c = this.canal;
    this.canal = null;
    this.ouvert = false;
    if (!c || !supabase) return;
    const p = supabase.removeChannel(c).catch(() => {});
    fermetures.set(this.nom, p);
    void p.then(() => {
      if (fermetures.get(this.nom) === p) fermetures.delete(this.nom);
    });
  }

  envoie(event: string, payload: object) {
    // jamais canal fermé : la bibliothèque passerait par une requête HTTP
    if (this.ouvert) void this.canal?.send({ type: 'broadcast', event, payload });
  }

  ferme() {
    this.clos = true;
    clearTimeout(this.minuteur);
    this.lache();
  }
}

const nomDuFil = (code: string, id: string) => `salon:${code}:direct:${id}`;

/* ===== Chez le joueur ===== */

export interface Source {
  i: number;
  enreg: Enregistreur;
  /** Chrono et réserve au début de l'épreuve */
  avant: number;
  reserve: number;
  langue: Langue;
}

export class Emetteur {
  private source: (Source & { e: string; fin: Fin | null }) | null = null;
  private fil: Fil | null = null;
  private envoyes = 0;
  private dernier = 0;
  private minuteur = 0;
  private readonly nom: string;

  constructor(code: string, id: string) {
    this.nom = nomDuFil(code, id);
  }

  /** On n'émet que si quelqu'un regarde. */
  spectateurs(n: number) {
    if (n > 0 === (this.fil != null)) return;
    if (n === 0) return this.ferme();
    this.fil = new Fil(
      this.nom,
      { demande: (x) => this.repond(x as { e?: unknown; k?: unknown } | null) },
      () => this.renvoie(0),
    );
    this.minuteur = window.setInterval(() => this.bat(), LOT_MS);
  }

  ferme() {
    clearInterval(this.minuteur);
    this.fil?.ferme();
    this.fil = null;
  }

  commence(s: Source) {
    this.source = { ...s, e: `${Date.now().toString(36)}-${s.i}`, fin: null };
    this.envoyes = 0;
    this.envoie(0, 0);
  }

  termine(l: GameLine) {
    const s = this.source;
    if (!s || s.fin) return;
    s.fin = { status: l.status, adjustMs: l.adjustMs, detail: l.detail, ms: l.ms ?? 0 };
    this.renvoie(this.envoyes);
  }

  private bat() {
    const n = this.source?.enreg.ev.length ?? 0;
    if (n > this.envoyes || Date.now() - this.dernier >= REPOS_MS) this.renvoie(this.envoyes);
  }

  private repond(x: { e?: unknown; k?: unknown } | null) {
    const s = this.source;
    const suite = s != null && x?.e === s.e && typeof x.k === 'number' && x.k > 0;
    // l'épreuve vient de finir : à un nouveau venu, le bilan suffit
    if (s?.fin && !suite) this.envoie(0, 0);
    else this.renvoie(suite ? Math.min(Math.floor(x!.k as number), this.envoyes) : 0);
  }

  /** Tous les gestes depuis le `k`-ième, en plusieurs envois au besoin. */
  private renvoie(k: number) {
    const n = this.source?.enreg.ev.length ?? 0;
    do {
      const j = Math.min(n, k + GESTES_PAR_ENVOI);
      this.envoie(k, j);
      k = j;
    } while (k < n);
    this.envoyes = n;
  }

  private envoie(k: number, j: number) {
    if (!this.fil) return;
    this.dernier = Date.now();
    const s = this.source;
    const m: Envoi = s
      ? {
          e: s.e, i: s.i, avant: Math.round(s.avant), reserve: s.reserve, k,
          ev: s.enreg.ev.slice(k, j) as Evenement[],
          o: j < s.enreg.ev.length && !(s.fin && j === 0) ? null : s.enreg.ecoule(),
          fin: s.fin, l: s.langue,
        }
      : { e: '', i: 0, avant: 0, reserve: 0, k: 0, ev: [], o: 0, fin: null };
    this.fil.envoie('gestes', m);
  }
}

/* ===== Chez le spectateur ===== */

/** Une épreuve en train de se jouer ailleurs, telle qu'on la connaît. */
export interface Flux {
  e: string;
  i: number;
  avant: number;
  reserve: number;
  ev: Evenement[];
  /** On sait tout jusque-là (ms dans l'épreuve) */
  o: number;
  /** Heure d'ici (`performance.now`) à laquelle elle a commencé là-bas, transport compris */
  ancre: number;
  fin: Fin | null;
  langue: Langue;
}

const STATUTS = ['success', 'fail', 'skip'];
const borne = (x: unknown, min: number, max: number) =>
  typeof x === 'number' && Number.isFinite(x) ? Math.max(min, Math.min(max, x)) : 0;
const JOUR_MS = 24 * 3600 * 1000;

function lisFin(x: unknown): Fin | null {
  const f = x as Partial<Fin> | null;
  if (!f || !STATUTS.includes(f.status as string)) return null;
  return {
    status: f.status!,
    adjustMs: borne(f.adjustMs, -JOUR_MS, JOUR_MS),
    detail: typeof f.detail === 'string' ? f.detail.slice(0, 200) : '',
    ms: borne(f.ms, 0, JOUR_MS),
  };
}

function lisEnvoi(x: unknown): Envoi | null {
  const m = x as Partial<Envoi> | null;
  if (!m || typeof m.e !== 'string' || !Array.isArray(m.ev) || m.ev.length > GESTES_MAX) return null;
  if (!m.ev.every(estEvenement)) return null;
  return {
    e: m.e.slice(0, 40),
    i: Math.floor(borne(m.i, 0, 6)),
    avant: borne(m.avant, 0, JOUR_MS),
    reserve: borne(m.reserve, -JOUR_MS, JOUR_MS),
    k: Math.floor(borne(m.k, 0, GESTES_MAX)),
    ev: m.ev,
    o: m.o === null ? null : borne(m.o, 0, JOUR_MS),
    fin: lisFin(m.fin),
    l: lisLangue(m.l),
  };
}

export class Recepteur {
  flux: Flux | null = null;
  private readonly fil: Fil;
  private readonly veille: number;
  private recuA = performance.now();
  private demandeA = -Infinity;

  constructor(code: string, id: string) {
    this.fil = new Fil(nomDuFil(code, id), { gestes: (x) => this.recoit(x) }, () => this.demande(true));
    this.veille = window.setInterval(() => {
      if (performance.now() - this.recuA > SILENCE_MS) this.demande();
    }, 1000);
  }

  ferme() {
    clearInterval(this.veille);
    this.fil.ferme();
  }

  private demande(presse = false) {
    const t = performance.now();
    if (!presse && t - this.demandeA < 1500) return;
    this.demandeA = t;
    this.fil.envoie('demande', { e: this.flux?.e ?? '', k: this.flux?.ev.length ?? 0 });
  }

  private recoit(x: unknown) {
    const m = lisEnvoi(x);
    if (!m) return;
    const t = performance.now();
    this.recuA = t;
    if (!m.e) {
      this.flux = null;
      return;
    }
    let f = this.flux;
    if (f?.e !== m.e) {
      // en route : il nous faut le début
      if (m.k > 0) return this.demande();
      f = this.flux = {
        e: m.e, i: m.i, avant: m.avant, reserve: m.reserve, ev: [], o: 0, ancre: Infinity, fin: null,
        langue: lisLangue(m.l),
      };
    }
    if (m.k > f.ev.length) return this.demande();
    if (f.ev.length < GESTES_MAX) f.ev.push(...m.ev.slice(f.ev.length - m.k));
    if (m.o == null) return;
    f.o = Math.max(f.o, m.o);
    f.ancre = Math.min(f.ancre, t - m.o);
    f.fin ??= m.fin;
  }
}
