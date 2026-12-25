/**
 * Salons : une course en direct entre amis, sur les mêmes sept épreuves.
 *
 * Rien n'est enregistré côté serveur : un salon est un canal Supabase Realtime,
 * il existe tant que quelqu'un y est. Chaque joueur ne publie que son propre
 * état (`Joueur`) ; le reste — hôte, classement, fin de course — s'en déduit
 * partout de la même façon. Les grilles non plus ne circulent pas : la course
 * n'est qu'une graine, chacun en tire les mêmes épreuves.
 *
 * Deux voies portent le même état : le message direct, immédiat, et la présence,
 * que le serveur montre aux nouveaux venus et retire aux déconnectés. Supabase
 * ferme le canal d'un client au-delà de 5 mises à jour de présence en 30 s :
 * `planifieTrace` en tient le compte. `v` départage deux états d'un même joueur.
 */
import { useEffect, useState } from 'react';
import type { RealtimeChannel } from '@supabase/supabase-js';
import type { GameLine } from './storage';
import { todayStr } from './rng';
import { supabase } from './supabase';

export const salonsOuverts = supabase != null;
export const PLACES = 8;
const EPREUVES = 7;

export interface Course {
  /** Rang de la course dans le salon : la plus haute est la plus récente. */
  n: number;
  /** `AAAA-MM-JJ-xxxx` : la date fixe le pool d'épreuves, le reste le tirage. */
  graine: string;
  ids: string[];
}

export interface Joueur {
  id: string;
  v: number;
  pseudo: string;
  /** Jeton de l'apparence du compagnon (`jetonLook`) */
  look: string;
  createur: boolean;
  arrivee: number;
  pret: boolean;
  course: Course | null;
  /** Une lettre par épreuve bouclée : `s` réussie, `f` ratée, `k` passée */
  bilan: string;
  total: number;
  fini: boolean;
  abandon: boolean;
  /** Arrivé, il regarde ce joueur finir (`lib/direct`) ; vide sinon */
  regarde: string;
}

export type Liaison = 'connexion' | 'dedans' | 'coupee' | 'plein';

export interface Concurrent extends Joueur {
  present: boolean;
}

export interface EtatSalon {
  liaison: Liaison;
  moi: Joueur;
  /** Joueurs présents, moi compris, dans l'ordre d'arrivée */
  joueurs: Joueur[];
  hote: string;
  /** Course affichée : la mienne, sinon celle que je regarde */
  course: Course | null;
  /** Ses participants, du premier au dernier */
  classement: Concurrent[];
  /** Plus personne ne court */
  terminee: boolean;
  /** Combien me regardent jouer */
  spectateurs: number;
}

/* ===== Codes ===== */

// Sans voyelles (pas de mots) ni lettres qui se confondent
const LETTRES = 'CDFGHJKMNPQRTVWX';
const TAILLE_CODE = 6;
const tire = (alphabet: string, n: number) =>
  [...crypto.getRandomValues(new Uint8Array(n))].map((o) => alphabet[o % alphabet.length]).join('');

/** Code propre, ou `null` s'il ne peut pas en être un. Accepte un lien collé. */
export function lisCode(saisie: string): string | null {
  const c = (saisie.trim().split(/[/?#]/).filter(Boolean).pop() ?? '').toUpperCase().replace(/[\s-]/g, '');
  return c.length === TAILLE_CODE && [...c].every((l) => LETTRES.includes(l)) ? c : null;
}

/** Nouveau salon : son créateur en est l'hôte tant qu'il y est. */
export function creeSalon(): string {
  const code = tire(LETTRES, TAILLE_CODE);
  ecris(code, { moi: { ...neuf(), createur: true }, vus: [] });
  return code;
}

/* ===== Mémoire de l'onglet : un rechargement retrouve sa place et sa course ===== */

interface Memoire {
  moi: Joueur;
  vus: Joueur[];
}
const cle = (code: string) => `game7le:salon:${code}`;

function neuf(): Joueur {
  return {
    id: tire('0123456789abcdef', 16), v: 0, pseudo: '', look: '', createur: false, arrivee: Date.now(),
    pret: false, course: null, bilan: '', total: 0, fini: false, abandon: false, regarde: '',
  };
}
function ecris(code: string, m: Memoire) {
  try {
    sessionStorage.setItem(cle(code), JSON.stringify(m));
  } catch {
    // sans stockage, un rechargement fait un nouveau venu
  }
}
function relis(code: string): Memoire {
  try {
    const m = JSON.parse(sessionStorage.getItem(cle(code)) ?? '') as Memoire;
    const moi = lisJoueur(m.moi);
    if (moi) return { moi, vus: m.vus.map(lisJoueur).filter((j) => j != null) };
  } catch {
    // premier passage
  }
  return { moi: neuf(), vus: [] };
}

/* ===== Lecture de ce qu'envoient les autres : jamais prise telle quelle ===== */

const texte = (x: unknown, n: number) => (typeof x === 'string' ? x.slice(0, n) : '');
const nombre = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : 0);

function lisCourse(x: unknown): Course | null {
  const c = x as Partial<Course> | null;
  if (!c || !Array.isArray(c.ids) || !/^\d{4}-\d\d-\d\d-[a-z0-9]{4,16}$/.test(texte(c.graine, 40))) return null;
  const n = Math.floor(nombre(c.n));
  return n > 0 && n < 10000 ? { n, graine: c.graine!, ids: c.ids.slice(0, PLACES).map((i) => texte(i, 32)) } : null;
}

export function lisJoueur(x: unknown): Joueur | null {
  const j = x as Partial<Joueur> | null;
  const id = texte(j?.id, 32);
  if (!j || !id) return null;
  return {
    id,
    v: nombre(j.v),
    pseudo: texte(j.pseudo, 20) || 'Anonyme',
    look: texte(j.look, 90),
    createur: j.createur === true,
    arrivee: nombre(j.arrivee),
    pret: j.pret === true,
    course: lisCourse(j.course),
    bilan: texte(j.bilan, EPREUVES).replace(/[^sfk]/g, ''),
    total: Math.max(0, nombre(j.total)),
    fini: j.fini === true,
    abandon: j.abandon === true,
    regarde: texte(j.regarde, 32),
  };
}

/* ===== Règles, les mêmes chez tout le monde ===== */

const parArrivee = (a: Joueur, b: Joueur) => a.arrivee - b.arrivee || (a.id < b.id ? -1 : 1);

/** Finis d'abord, au temps total ; puis les plus avancés ; les abandons en dernier. */
export function compareCoureurs(a: Joueur, b: Joueur): number {
  return (
    Number(b.fini) - Number(a.fini) ||
    Number(a.abandon) - Number(b.abandon) ||
    (a.fini ? 0 : b.bilan.length - a.bilan.length) ||
    a.total - b.total ||
    parArrivee(a, b)
  );
}

export const enCourse = (j: Joueur) => j.course != null && !j.fini && !j.abandon;
const memeCourse = (a: Course | null, b: Course | null) => a != null && a.graine === b?.graine;

const LETTRE = { success: 's', fail: 'f', skip: 'k' } as const;
const bilanDe = (lines: GameLine[]) => lines.map((l) => LETTRE[l.status]).join('');

/* ===== Le salon ===== */

const FENETRE_MS = 32_000;
const TRACES_MAX = 4; // sur 5 permises
/** Fermeture du canal précédent : on ne rouvre le même qu'une fois celui-ci parti. */
let fermeture: Promise<unknown> = Promise.resolve();

export class Salon {
  private moi: Joueur;
  private connus = new Map<string, Joueur>();
  /** Participants de la course affichée, à leur dernier état connu dans celle-ci */
  private vus = new Map<string, Joueur>();
  /**
   * Présents, avec les références de leurs connexions. Tenu ici, d'après les
   * arrivées et les départs : `presenceState()` de realtime-js garde pour toujours
   * un joueur qui a mis sa présence à jour (il efface la référence qui servirait
   * à le retirer). Une liaison perdue repart donc toujours d'un canal neuf.
   */
  private presents = new Map<string, Set<string>>();
  private suivie: Course | null = null;
  private liaison: Liaison = 'connexion';
  private canal: RealtimeChannel | null = null;
  private admis = false;
  private clos = false;
  private essais = 0;
  private traces: number[] = [];
  private minuteurs: Partial<Record<'trace' | 'salut' | 'admission' | 'relance', number>> = {};

  private readonly code: string;
  private readonly signale: (e: EtatSalon) => void;

  constructor(code: string, pseudo: string, look: string, signale: (e: EtatSalon) => void) {
    this.code = code;
    this.signale = signale;
    const m = relis(code);
    this.moi = { ...m.moi, pseudo, look, pret: false, regarde: '' };
    if (this.moi.course) {
      this.suivie = this.moi.course;
      for (const j of m.vus) if (memeCourse(j.course, this.suivie)) this.vus.set(j.id, j);
    }
    this.publie({});
    void this.ouvre();
    document.addEventListener('visibilitychange', this.auRetour);
    window.addEventListener('online', this.auRetour);
  }

  ferme() {
    this.clos = true;
    document.removeEventListener('visibilitychange', this.auRetour);
    window.removeEventListener('online', this.auRetour);
    for (const t of Object.values(this.minuteurs)) clearTimeout(t);
    this.lache();
  }

  /* --- Gestes du joueur --- */

  pret(pret: boolean) {
    if (!enCourse(this.moi)) this.publie({ pret });
  }

  /** L'hôte lance avec tous ceux qui sont prêts, lui compris. */
  lance() {
    const prets = this.presentes().filter((j) => j.id === this.moi.id || (j.pret && !enCourse(j)));
    if (this.hote() !== this.moi.id || prets.length < 2 || enCourse(this.moi)) return;
    const n = 1 + Math.max(0, ...[...this.connus.values(), this.moi].map((j) => j.course?.n ?? 0));
    this.rejoint({
      n,
      graine: `${todayStr()}-${tire('abcdefghijklmnopqrstuvwxyz0123456789', 10)}`,
      ids: prets.slice(0, PLACES).map((j) => j.id),
    });
  }

  etape(lines: GameLine[], total: number) {
    this.publie({ bilan: bilanDe(lines), total: Math.round(total) });
  }
  fin(lines: GameLine[], total: number) {
    this.publie({ bilan: bilanDe(lines), total: Math.round(total), fini: true });
  }
  abandonne() {
    if (enCourse(this.moi)) this.publie({ abandon: true });
  }
  /** Seul un arrivé regarde les autres : leurs grilles sont aussi celles des coureurs. */
  regarde(id: string) {
    if (id !== this.moi.regarde && (id === '' || this.moi.fini)) this.publie({ regarde: id });
  }
  renomme(pseudo: string, look: string) {
    if (pseudo !== this.moi.pseudo || look !== this.moi.look) this.publie({ pseudo, look });
  }

  /* --- État --- */

  private presentes(): Joueur[] {
    const autres = [...this.presents.keys()].flatMap((id) => (id === this.moi.id ? [] : this.connus.get(id) ?? []));
    return [this.moi, ...autres].sort(parArrivee);
  }
  private hote(): string {
    const p = this.presentes();
    return (p.find((j) => j.createur) ?? p[0]).id;
  }

  etat(): EtatSalon {
    const c = this.suivie;
    const classement = (c?.ids ?? [])
      .flatMap((id) => {
        const j = id === this.moi.id ? this.moi : this.vus.get(id);
        return j ? [{ ...j, present: id === this.moi.id || this.presents.has(id) }] : [];
      })
      .sort(compareCoureurs);
    return {
      liaison: this.liaison,
      moi: this.moi,
      joueurs: this.presentes(),
      hote: this.hote(),
      course: c,
      classement,
      terminee: classement.every((j) => j.fini || j.abandon || !j.present),
      spectateurs: enCourse(this.moi)
        ? classement.filter((j) => j.present && j.fini && j.regarde === this.moi.id).length
        : 0,
    };
  }

  private annonce() {
    if (this.clos) return;
    ecris(this.code, { moi: this.moi, vus: [...this.vus.values()] });
    this.signale(this.etat());
  }

  private publie(p: Partial<Joueur>) {
    this.moi = { ...this.moi, ...p, v: Math.max(Date.now(), this.moi.v + 1) };
    if (this.admis) {
      void this.canal?.send({ type: 'broadcast', event: 'etat', payload: this.moi });
      this.planifieTrace();
    }
    this.annonce();
  }

  private suis(c: Course) {
    if (!memeCourse(c, this.suivie)) {
      this.vus.clear();
      // au départ, personne n'a encore rien envoyé de cette course
      for (const id of c.ids) {
        const j = this.connus.get(id);
        if (j) this.vus.set(id, memeCourse(j.course, c) ? j : { ...j, course: c, bilan: '', total: 0, fini: false, abandon: false });
      }
    }
    this.suivie = c;
  }

  private rejoint(c: Course) {
    this.suis(c);
    this.publie({ course: c, pret: false, bilan: '', total: 0, fini: false, abandon: false, regarde: '' });
  }

  private recoit(x: unknown): void {
    const j = lisJoueur(x);
    if (!j || j.id === this.moi.id) return;
    const avant = this.connus.get(j.id);
    if (avant && avant.v >= j.v) return;
    this.connus.set(j.id, j);
    const c = j.course;
    if (!c) return;
    if (c.n > (this.moi.course?.n ?? 0) && c.ids.includes(this.moi.id) && !enCourse(this.moi)) this.rejoint(c);
    // qui n'a pas couru regarde la course la plus récente
    else if (!this.moi.course && c.n > (this.suivie?.n ?? 0)) this.suis(c);
    if (memeCourse(c, this.suivie) && c.ids.includes(j.id)) this.vus.set(j.id, j);
  }

  /* --- Liaison --- */

  private auRetour = () => {
    if (document.visibilityState === 'visible' && this.liaison === 'coupee') this.relance(0);
  };

  private lache() {
    const c = this.canal;
    this.canal = null;
    this.admis = false;
    clearTimeout(this.minuteurs.trace);
    this.minuteurs.trace = undefined;
    if (c && supabase) fermeture = supabase.removeChannel(c).catch(() => {});
  }

  private relance(delai: number) {
    if (this.clos || this.liaison === 'plein') return;
    clearTimeout(this.minuteurs.relance);
    this.minuteurs.relance = window.setTimeout(() => {
      this.lache();
      void this.ouvre();
    }, delai);
  }

  private async ouvre() {
    await Promise.race([fermeture, new Promise((r) => setTimeout(r, 3000))]);
    if (this.clos || !supabase || this.canal) return;
    this.traces = [];
    this.presents.clear();
    const canal = supabase.channel(`salon:${this.code}`, { config: { presence: { key: this.moi.id } } });
    this.canal = canal;
    canal
      .on('broadcast', { event: 'etat' }, ({ payload }) => {
        if (this.canal !== canal) return;
        this.recoit(payload);
        this.annonce();
      })
      .on('presence', { event: 'join' }, ({ key, newPresences }) => {
        if (this.canal !== canal) return;
        const refs = this.presents.get(key) ?? new Set();
        const nouveau = refs.size === 0;
        for (const p of newPresences) {
          refs.add(p.presence_ref);
          this.recoit(p);
        }
        this.presents.set(key, refs);
        // sa vue de nous vient de notre présence, qui peut dater : on lui redit où on en est
        if (!nouveau || key === this.moi.id || !this.admis || this.minuteurs.salut) return;
        this.minuteurs.salut = window.setTimeout(() => {
          this.minuteurs.salut = undefined;
          if (this.admis) void this.canal?.send({ type: 'broadcast', event: 'etat', payload: this.moi });
        }, 100 + Math.random() * 500);
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        if (this.canal !== canal) return;
        const refs = this.presents.get(key);
        for (const p of leftPresences) refs?.delete(p.presence_ref);
        if (refs?.size) return;
        this.presents.delete(key);
        // parti, et pas dans la course affichée : oublié
        if (!this.vus.has(key)) this.connus.delete(key);
      })
      // suit chaque lot d'arrivées et de départs
      .on('presence', { event: 'sync' }, () => {
        if (this.canal !== canal) return;
        if (this.admis) this.annonce();
        else this.entre();
      })
      .subscribe((statut) => {
        if (this.canal !== canal || this.clos) return;
        if (statut === 'SUBSCRIBED') {
          this.essais = 0;
          this.traces = [];
          // la liste des présents suit de peu ; sans elle, on entre quand même
          clearTimeout(this.minuteurs.admission);
          this.minuteurs.admission = window.setTimeout(() => this.entre(), 2000);
          return;
        }
        this.lache();
        this.liaison = 'coupee';
        this.annonce();
        this.relance(Math.min(15_000, 1500 * 2 ** this.essais++));
      });
  }

  private entre() {
    clearTimeout(this.minuteurs.admission);
    if (this.admis || this.clos || !this.canal) return;
    const devant = this.presentes().filter((j) => j.id !== this.moi.id);
    // une place prise dans une course en cours reste à soi après une coupure
    if (devant.length >= PLACES && !enCourse(this.moi)) {
      this.liaison = 'plein';
      this.annonce();
      this.lache();
      return;
    }
    this.admis = true;
    this.liaison = 'dedans';
    this.publie({});
  }

  /** Met la présence à jour, au plus `TRACES_MAX` fois par `FENETRE_MS` ; le dernier état gagne. */
  private planifieTrace() {
    if (this.minuteurs.trace) return;
    const t = Date.now();
    this.traces = this.traces.filter((x) => t - x < FENETRE_MS);
    // la première part de suite, les suivantes attendent un peu qu'on ait fini de cliquer
    const attente =
      this.traces.length === 0 ? 0 : this.traces.length < TRACES_MAX ? 1500 : FENETRE_MS - (t - this.traces[0]);
    this.minuteurs.trace = window.setTimeout(() => {
      this.minuteurs.trace = undefined;
      if (!this.admis || !this.canal) return;
      this.traces.push(Date.now());
      void this.canal.track({ ...this.moi });
    }, attente);
  }
}

/** Le salon d'un code, tant que la page est ouverte. `null` : pas encore entré. */
export function useSalon(code: string, pseudo: string, look: string) {
  const [salon, setSalon] = useState<Salon | null>(null);
  const [etat, setEtat] = useState<EtatSalon | null>(null);
  const pret = pseudo !== '' && pseudo !== 'Vous';
  useEffect(() => {
    if (!pret || !supabase) return;
    const s = new Salon(code, pseudo, look, setEtat);
    setSalon(s);
    return () => {
      s.ferme();
      setSalon(null);
      setEtat(null);
    };
    // le pseudo et le compagnon se changent sans quitter le salon (ci-dessous)
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [code, pret]);
  useEffect(() => salon?.renomme(pseudo, look), [salon, pseudo, look]);
  return { salon, etat };
}
