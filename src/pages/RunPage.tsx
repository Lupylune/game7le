import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { nomDetail, nomJeu } from '../lib/noms';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { jeuxCourse, jeuxDefiSemaine, jeuxDuJour, JEUX_PAR_JOUR } from '../games';
import type { GameResult } from '../games/types';
import { lundiStr, seededRng, todayStr } from '../lib/rng';
import { formatAdjust, formatDateFr, formatMs } from '../lib/time';
import {
  aDefiEnDirect,
  aRunEnDirect,
  clearEnCours,
  loadEnCours,
  loadSettings,
  saveDefi,
  saveEnCours,
  saveRun,
  type GameLine,
  type RunEnCours,
  type RunRecord,
} from '../lib/storage';
import { signaleArrivee, signaleDepart } from '../lib/depart';
import { syncEnregistrement, syncRun } from '../lib/sync';
import {
  clearJournauxEnCours,
  enregistre,
  loadJournauxEnCours,
  retiensRunFini,
  saveEnregistrement,
  saveJournauxEnCours,
  tailleEnregistrement,
  TAILLE_MAX,
  type Enregistrement,
  type Enregistreur,
  type JournalEpreuve,
} from '../lib/enregistrement';
import type { Emetteur } from '../lib/direct';
import { VERDICTS, type Verdict } from '../lib/verdicts';
import { ambianceLieu, joue } from '../lib/son';
import { useChronoVisible } from '../lib/usePseudo';
import Deblocages from '../components/Deblocages';
import AideJeu from '../components/AideJeu';
import GameIcon, { SymEtincelle } from '../components/GameIcon';
import { prewarmAtlas } from '../games/Atlas';
import { preconnecteAtlas } from '../lib/geo';
import Solutions from '../components/Solutions';
import SplitsRun from '../components/SplitsRun';
import Reserve from '../components/Reserve';
import { NOMS_LIEUX, SANCTUAIRE } from '../lib/paysage';
import { poseCadre } from '../lib/voyage';
import { dit, LANGUE, lisLangue, type Langue } from '../lib/langue';
import { useMots } from '../lib/mots';

export const FLAWLESS_MS = 5 * 60 * 1000;
// Épreuves corsées : le sans-faute du défi difficile laisse 8 minutes
const FLAWLESS_MS_DEFI = 8 * 60 * 1000;
// Défi difficile : passer une épreuve coûte 3 min (le quotidien garde le
// barème propre à chaque jeu, +90 s en général).
const PENALITE_SKIP_DEFI_S = 180;
// …sauf les grosses grilles de logique (Sudoku, Croisés, Nonogramme), où passer
// coûte 8 min pour décourager le skip sur les épreuves les plus longues.
const PENALITE_SKIP_DEFI_LONG_S = 480;
const SKIP_DEFI_LONG = new Set(['sudoku', 'croises', 'nonogramme']);
const SON_VERDICT = { success: 'victoire', skip: 'passe', fail: 'defaite' } as const;
const COUNTDOWN_S = 3;
const RECAP_MS = 2400; // durée de l'écran récap avant le compte à rebours

/**
 * Transition entre épreuves, en deux temps :
 * `recap` — verdict de l'épreuve précédente (temps passé, gagné/perdu), puis
 * `countdown` — compte à rebours avant l'épreuve suivante.
 * Avant la toute première épreuve (verdict null) on passe directement au countdown.
 */
interface Transition {
  verdict: Verdict | null; // null avant la toute première épreuve
  line: GameLine | null;
  dureeMs: number; // temps passé sur l'épreuve précédente
  phase: 'recap' | 'countdown';
  count: number;
  final: boolean; // dernière épreuve : le récap débouche sur les résultats
}

function IconeAvance({ barre = false }: { barre?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden className="sym">
      <path d="M4 5.5 L11.5 12 L4 18.5 Z M12.5 5.5 L20 12 L12.5 18.5 Z" fill="currentColor" />
      {barre && (
        <path d="M3.5 20.5 L20.5 3.5" stroke="var(--error)" strokeWidth="2.4" strokeLinecap="round" />
      )}
    </svg>
  );
}

/**
 * Affichage du chrono rafraîchi à chaque frame (`requestAnimationFrame`), pour
 * que les centièmes défilent en direct — isolé dans son propre composant afin
 * de ne pas re-rendre l'épreuve en cours 60 fois par seconde. Le temps est
 * recalculé depuis les refs (source de vérité), gelé pendant les transitions.
 */
function Chrono({
  startRef,
  pausedRef,
  pauseStartRef,
  paused,
  adjustMs,
  motif,
}: {
  startRef: { current: number };
  pausedRef: { current: number };
  pauseStartRef: { current: number };
  paused: boolean;
  adjustMs: number;
  /** Motif du dernier ajustement, affiché au-dessus de la réserve */
  motif: string;
}) {
  const [ms, setMs] = useState(0);
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      const now = performance.now();
      const pause = pausedRef.current + (paused ? now - pauseStartRef.current : 0);
      setMs(now - startRef.current - pause);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [paused, startRef, pausedRef, pauseStartRef]);
  return (
    <div className="timer">
      {formatMs(ms)}
      <Reserve ms={adjustMs} motif={motif} />
    </div>
  );
}

/** Contrôle de passe : anneau de progression puis bouton, à la DA du site. */
function SkipControl({
  skip,
  elapsedS,
  paused,
  onSkip,
}: {
  skip: { apresS: number; penaliteS: number } | null;
  elapsedS: number;
  paused: boolean;
  onSkip: () => void;
}) {
  if (paused) {
    return (
      <span className="skip-pill">
        <svg viewBox="0 0 24 24" width="12" height="12" aria-hidden className="sym">
          <path d="M8 5 V19 M16 5 V19" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" />
        </svg>
        {dit('chrono en pause', 'clock paused')}
      </span>
    );
  }
  if (!skip) {
    return (
      <span className="skip-pill">
        <IconeAvance barre />
        {dit('sans passe', 'no skipping')}
      </span>
    );
  }
  const frac = Math.min(1, elapsedS / skip.apresS);
  if (frac >= 1) {
    return (
      <button className="skip-pill skip-ready" onClick={onSkip}>
        <IconeAvance />
        {dit('Passer', 'Skip')}
        <span className="skip-malus">+{skip.penaliteS} s</span>
      </button>
    );
  }
  const r = 7;
  const circ = 2 * Math.PI * r;
  return (
    <span className="skip-pill">
      <svg viewBox="0 0 18 18" width="15" height="15" aria-hidden className="sym">
        <circle cx="9" cy="9" r={r} fill="none" stroke="var(--border)" strokeWidth="2.6" />
        <circle
          cx="9"
          cy="9"
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeDasharray={`${circ * frac} ${circ}`}
          transform="rotate(-90 9 9)"
        />
      </svg>
      <span className="skip-s">{Math.max(0, Math.ceil(skip.apresS - elapsedS))} s</span>
    </span>
  );
}

/**
 * Course en salon : les mêmes règles qu'un run, sans rien d'officiel — ni
 * historique, ni classement, ni relecture. Elle démarre dès l'affichage et
 * rend la main au salon une fois finie. Le mode illimité (`Illimite`) court de même, seul.
 */
export interface CourseEnSalon {
  graine: string;
  /** Après chaque épreuve : lignes bouclées et temps total provisoire */
  onEtape?: (lines: GameLine[], totalMs: number) => void;
  onFin: (lines: GameLine[], totalMs: number) => void;
  /** Où en sont les autres, sous l'en-tête */
  bandeau?: ReactNode;
  /** Reçoit chaque épreuve, pour ceux qui nous regardent */
  direct?: Emetteur;
  /** Personne n'attend (mode illimité) : le temps passé hors de la page ne compte pas */
  seul?: boolean;
}

export default function RunPage({ defi = false, course }: { defi?: boolean; course?: CourseEnSalon }) {
  const params = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  // Défi hebdomadaire difficile : identifié par le lundi de la semaine en cours
  const date = course ? `salon:${course.graine}` : defi ? lundiStr() : params.date ?? todayStr();
  const isToday = date === todayStr();
  // Réglage « Chrono pendant le run » : masqué, on joue à l'aveugle (pas de
  // chrono, pas de réserve de bonus/malus, pas de bilan chiffré aux transitions).
  // Le décompte tourne toujours : seul l'affichage change.
  const chronoVisible = useChronoVisible();

  // Les 7 épreuves, tirées au sort parmi les 13 du jour ou les 10 du défi
  // difficile (identiques pour tous)
  const graine = course?.graine;
  const jeux = useMemo(
    () => (graine ? jeuxCourse(graine) : defi ? jeuxDefiSemaine(date) : jeuxDuJour(date)),
    [date, defi, graine],
  );

  // Run interrompu à reprendre : même jour, même type et même tirage (sinon la
  // sauvegarde est périmée et on repart de zéro).
  const [reprise, setReprise] = useState<RunEnCours | null>(() => {
    const c = loadEnCours(date, defi);
    if (!c || c.lines.length > jeux.length) return null;
    return c.ids.join() === jeux.map((j) => j.id).join() ? c : null;
  });

  // Les mots du run restent ceux de la langue où il a commencé
  const [langue] = useState<Langue>(() => (reprise ? lisLangue(reprise.langue) : LANGUE));
  const motsPrets = useMots(langue);

  const [phase, setPhase] = useState<'intro' | 'playing' | 'results'>('intro');
  const [index, setIndex] = useState(0);
  const [lines, setLines] = useState<GameLine[]>([]);
  const [adjustMs, setAdjustMs] = useState(0);
  const [rawMs, setRawMs] = useState(0);
  const [gameElapsedS, setGameElapsedS] = useState(0);
  const [motif, setMotif] = useState('');
  const [trans, setTrans] = useState<Transition | null>(null);
  const [voirSolutions, setVoirSolutions] = useState(false);
  const [enregistrement, setEnregistrement] = useState<Enregistrement | null>(null);
  // Progression (0→1) du versement des ajustements dans le total, à l'écran final
  const [animP, setAnimP] = useState(0);
  const startRef = useRef(0);
  const gameStartRef = useRef(0);
  const adjustRef = useRef(0);
  // Ajustements de l'épreuve en cours (intermédiaires + final) : ils composent
  // le `adjustMs` de sa ligne, remis à zéro à chaque épreuve.
  const gameAdjustRef = useRef(0);
  // Temps déjà passé sur l'épreuve en cours avant une reprise (elle recommence
  // au début, mais son compteur de passe repart de là où il en était).
  const gameOffsetRef = useRef(0);
  // Le chrono est en pause pendant les transitions : temps de pause cumulé
  const pausedRef = useRef(0);
  const pauseStartRef = useRef(0);
  const savedRef = useRef(false);
  // Promesse d'upload Supabase du run : on la garde pour laisser la sync se
  // terminer avant de quitter l'écran de résultats (voir `quitterVers`).
  const syncRef = useRef<Promise<void> | null>(null);
  // Gestes du joueur, épreuve par épreuve, pour revoir le run (`lib/enregistrement`).
  // `null` : enregistrement abandonné (reprise sans les journaux des épreuves bouclées).
  const journauxRef = useRef<JournalEpreuve[] | null>([]);
  const enregRef = useRef<Enregistreur | null>(null);
  const zoneRef = useRef<HTMLDivElement>(null);

  const jeu = jeux[index];
  // Barème de passe effectif : 3 min fixes au défi difficile, sinon celui du jeu.
  const skipEff = useMemo(
    () =>
      jeu.skip
        ? {
            ...jeu.skip,
            penaliteS: defi
              ? SKIP_DEFI_LONG.has(jeu.id)
                ? PENALITE_SKIP_DEFI_LONG_S
                : PENALITE_SKIP_DEFI_S
              : jeu.skip.penaliteS,
          }
        : null,
    [jeu, defi],
  );

  // Chrono (gelé pendant une transition)
  useEffect(() => {
    if (phase !== 'playing') return;
    const t = setInterval(() => {
      const now = performance.now();
      const paused = pausedRef.current + (trans ? now - pauseStartRef.current : 0);
      setRawMs(now - startRef.current - paused);
      if (!trans) setGameElapsedS((now - gameStartRef.current) / 1000);
    }, 100);
    return () => clearInterval(t);
  }, [phase, index, trans]);

  // Sons de la transition : le verdict, puis un bip par seconde
  useEffect(() => {
    if (!trans) return;
    if (trans.phase === 'countdown') joue('decompte');
    else if (trans.verdict) joue(SON_VERDICT[trans.verdict]);
  }, [trans]);

  // Le voyage : l'épreuve `n` se joue dans le lieu `n + 1`, on y va pendant la
  // transition qui la précède, et la dernière mène au sanctuaire. Le cadre ne
  // dépend que du début et de la fin d'une transition, pas de ses phases : un
  // seul trajet du verdict au décompte.
  const enTrajet = trans != null;
  const final = trans?.final ?? false;
  const verdictTrajet = trans?.verdict ?? null;
  const depart = reprise ? Math.min(reprise.lines.length, jeux.length - 1) : 0;
  const destination = phase === 'intro' ? depart : phase === 'results' || final ? SANCTUAIRE : index + 1;
  useLayoutEffect(() => {
    if (phase === 'intro') poseCadre({ lieu: destination, renard: 'entre', voile: 0.1 });
    else if (phase === 'results') poseCadre({ lieu: SANCTUAIRE, renard: 'la', voile: 0.25, humeur: 'success' });
    else if (enTrajet)
      poseCadre({
        lieu: destination - 1,
        renard: 'la',
        voile: 0,
        humeur: verdictTrajet,
        trajet: {
          vers: destination,
          // le temps d'un sourire (ou d'une chute) avant de repartir
          delai: verdictTrajet ? (final ? 1000 : 1900) : 0,
          // on arrive un peu avant la fin : le lieu se pose avant de jouer
          duree: (verdictTrajet ? RECAP_MS : 0) + (final ? 0 : COUNTDOWN_S * 1000) - (final ? 500 : 250),
        },
      });
    else poseCadre({ lieu: destination, renard: 'la', voile: 0.56 });
  }, [phase, enTrajet, final, verdictTrajet, destination]);
  useEffect(() => () => poseCadre(null), []);

  // Un air par lieu, dès qu'on se met en route vers lui
  const jeuEnCours = phase === 'playing' && !final ? jeu.id : null;
  useEffect(() => ambianceLieu(destination, jeuEnCours), [destination, jeuEnCours]);
  useEffect(() => () => ambianceLieu(0, null), []);

  // Transition : d'abord le récap, puis le compte à rebours
  useEffect(() => {
    if (!trans) return;
    if (trans.phase === 'recap') {
      const t = setTimeout(() => {
        if (trans.final) {
          // Dernière épreuve : après le verdict, place aux résultats
          setTrans(null);
          setPhase('results');
        } else {
          setTrans({ ...trans, phase: 'countdown' });
        }
      }, RECAP_MS);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => {
      if (trans.count > 1) {
        setTrans({ ...trans, count: trans.count - 1 });
      } else {
        pausedRef.current += performance.now() - pauseStartRef.current;
        // `gameOffsetRef` n'est non nul qu'après une reprise : l'épreuve garde
        // alors le temps déjà passé dessus avant l'interruption.
        gameStartRef.current = performance.now() - gameOffsetRef.current;
        setGameElapsedS(gameOffsetRef.current / 1000);
        setTrans(null);
        joue('depart');
      }
    }, 1000);
    return () => clearTimeout(t);
  }, [trans]);

  const beginTransition = (
    verdict: Verdict | null,
    line: GameLine | null,
    dureeMs: number,
    final = false,
  ) => {
    pauseStartRef.current = performance.now();
    // Pas de récap avant la première épreuve (aucun verdict à afficher)
    setTrans({ verdict, line, dureeMs, phase: verdict ? 'recap' : 'countdown', count: COUNTDOWN_S, final });
  };

  const addAdjust = useCallback((ms: number, label: string) => {
    adjustRef.current += ms;
    gameAdjustRef.current += ms;
    setAdjustMs(adjustRef.current);
    setMotif(label);
  }, []);

  // Ajustement signalé en cours de jeu : il s'entend — sauf chrono masqué, où le
  // joueur a demandé à ne rien savoir de ses bonus et malus avant la fin.
  const onAdjust = useCallback(
    (ms: number, label: string) => {
      addAdjust(ms, label);
      if (chronoVisible && ms !== 0) joue(ms < 0 ? 'bonus' : 'malus');
    },
    [addAdjust, chronoVisible],
  );

  const start = () => {
    // Aucune reprise en attente ici (sinon l'intro propose de reprendre), mais on
    // repart d'une ardoise propre par sécurité.
    clearEnCours(date, defi);
    clearJournauxEnCours(date, defi);
    journauxRef.current = course ? null : [];
    startRef.current = performance.now();
    gameStartRef.current = performance.now();
    if (!course && (defi ? !aDefiEnDirect(date) : isToday && !aRunEnDirect(date)))
      void signaleDepart(loadSettings().pseudo, date, defi);
    setPhase('playing');
    beginTransition(null, null, 0); // « Prêt ? » avant la première épreuve
  };

  /**
   * Reprise d'un run interrompu : on restaure les épreuves bouclées, le chrono
   * et la réserve, puis on replonge dans l'épreuve en cours — depuis son début,
   * après le même décompte de 3 s qu'au lancement.
   */
  const reprendre = () => {
    const c = reprise;
    if (!c) return;
    setLines(c.lines);
    setIndex(Math.min(c.index, jeux.length - 1));
    const journaux = loadJournauxEnCours(date, defi);
    journauxRef.current = !course && journaux.length === c.lines.length ? journaux : null;
    adjustRef.current = c.adjustMs;
    setAdjustMs(c.adjustMs);
    gameAdjustRef.current = c.gameAdjustMs;
    // En course, les autres n'attendent pas : le temps passé hors de la page compte
    const absence = course && !course.seul ? Math.max(0, Date.now() - c.majAt) : 0;
    gameOffsetRef.current = c.gameMs + absence;
    startRef.current = performance.now() - c.rawMs - absence;
    pausedRef.current = 0;
    setRawMs(c.rawMs);
    setGameElapsedS(gameOffsetRef.current / 1000);
    if (c.lines.length === jeux.length) {
      // Run bouclé mais quitté avant l'écran de résultats : on y va directement
      // pour que le temps soit enfin enregistré.
      setPhase('results');
      return;
    }
    gameStartRef.current = performance.now() - gameOffsetRef.current;
    setPhase('playing');
    beginTransition(null, null, 0);
  };

  // Venu des boutons de l'accueil (`state.lancer`) : pas d'écran d'intro, on file
  // au décompte. Le drapeau est effacé de l'historique aussitôt lu, sinon un
  // rechargement ou un retour arrière relancerait le chrono sans prévenir.
  const lanceRef = useRef(false);
  const [runFini, setRunFini] = useState<RunRecord | null>(null);
  const [etatCopie, setCopie] = useState<'ok' | 'ko' | null>(null);
  useLayoutEffect(() => {
    if (lanceRef.current || !(course || (location.state as { lancer?: boolean } | null)?.lancer)) return;
    lanceRef.current = true;
    if (!course) navigate(location.pathname, { replace: true, state: null });
    if (reprise) reprendre();
    else start();
    // une seule fois, au montage
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const nextGame = useCallback(
    (line: Omit<GameLine, 'ms' | 'adjustMs'>) => {
      const now = performance.now();
      const dureeMs = now - gameStartRef.current;
      // Le bilan de l'épreuve est la somme de TOUS ses ajustements : ceux
      // signalés en cours de jeu (indice, vérification, erreur…) et le final.
      // La somme des lignes égale ainsi la réserve affichée près du chrono.
      const ligne: GameLine = { ...line, ms: Math.round(dureeMs), adjustMs: gameAdjustRef.current };
      const journal = enregRef.current?.arrete();
      course?.direct?.termine(ligne);
      if (journauxRef.current) {
        journauxRef.current = [
          ...journauxRef.current,
          journal ?? { id: line.id, ms: Math.round(dureeMs), ev: [], tronque: true },
        ];
        saveJournauxEnCours(date, defi, journauxRef.current);
      }
      gameAdjustRef.current = 0;
      gameOffsetRef.current = 0;
      setRawMs(now - startRef.current - pausedRef.current);
      const finished = lines.length + 1 === jeux.length;
      // La dernière est annoncée par `onFin`, avec le temps définitif
      if (!finished)
        course?.onEtape?.([...lines, ligne], now - startRef.current - pausedRef.current + adjustRef.current);
      setLines((prev) => [...prev, ligne]);
      setIndex((i) => Math.min(i + 1, jeux.length - 1));
      // Même récap pour la dernière épreuve : les résultats suivent au lieu du décompte
      beginTransition(ligne.status, ligne, dureeMs, finished);
    },
    [jeux, lines, date, defi, course],
  );

  const onDone = useCallback(
    (r: GameResult) => {
      if (r.adjustMs !== 0) addAdjust(r.adjustMs, r.adjustMs < 0 ? dit('Bonus !', 'Bonus!') : dit('Pénalité', 'Penalty'));
      nextGame({ id: jeu.id, nom: jeu.nom, detail: r.detail, status: r.status });
    },
    [jeu, addAdjust, nextGame],
  );

  const onSkip = useCallback(() => {
    if (!skipEff) return;
    const pen = skipEff.penaliteS * 1000;
    addAdjust(pen, dit('Jeu passé', 'Game skipped'));
    nextGame({ id: jeu.id, nom: jeu.nom, detail: 'passé', status: 'skip' });
  }, [skipEff, jeu, addAdjust, nextGame]);

  // RNG seedé par jour (ou semaine du défi) + jeu : identique pour tous les joueurs
  const rng = useMemo(
    () => seededRng(`game7le:${defi ? 'defi:' : ''}${date}:${jeu.id}`),
    [date, jeu.id, defi],
  );

  // Enregistrement des gestes pendant que l'épreuve est à l'écran (pas pendant
  // les transitions). Une épreuve reprise après interruption repart de zéro :
  // son journal aussi, marqué comme tel.
  const enJeu = phase === 'playing' && !trans;
  const direct = course?.direct;
  useEffect(() => {
    if (!enJeu || !zoneRef.current) return;
    const e = enregistre(zoneRef.current, jeu.id, gameOffsetRef.current > 0);
    enregRef.current = e;
    direct?.commence({
      i: index,
      enreg: e,
      avant: Math.max(0, performance.now() - startRef.current - pausedRef.current),
      reserve: adjustRef.current,
      langue,
    });
    return () => {
      e.arrete();
      if (enregRef.current === e) enregRef.current = null;
    };
  }, [enJeu, index, jeu.id, direct, langue]);

  // Atlas dépend de trois hôtes tiers (CDN des libs, API d'imagerie, tuiles
  // OSM) : on ouvre les connexions dès l'écran d'intro, donc avant même le
  // préchauffage ci-dessous — la poignée de main est déjà faite quand les
  // téléchargements démarrent.
  useEffect(() => {
    if (jeux.some((j) => j.id === 'atlas')) preconnecteAtlas();
  }, [jeux]);

  // Atlas dépend d'un appel réseau (imagerie Mapillary) : dès que le run
  // démarre, si Atlas figure dans le tirage on le préchauffe tout de suite —
  // ainsi l'image a tout le temps du run pour arriver, quelle que soit sa
  // position, et elle est prête au montage de l'épreuve.
  useEffect(() => {
    if (phase === 'playing' && jeux.some((j) => j.id === 'atlas')) prewarmAtlas(date, defi);
  }, [phase, jeux, date, defi]);

  // Sauvegarde du run en cours (chaque seconde, au démontage et à la fermeture
  // de l'onglet) : quitter la page ne perd plus la partie. Le temps stocké est
  // l'écoulé, donc le temps passé hors de la page ne compte pas.
  const sauveEnCours = useCallback(() => {
    const now = performance.now();
    const pause = pausedRef.current + (trans ? now - pauseStartRef.current : 0);
    saveEnCours({
      date,
      defi,
      ids: jeux.map((j) => j.id),
      index,
      lines,
      rawMs: Math.max(0, now - startRef.current - pause),
      adjustMs: adjustRef.current,
      gameAdjustMs: gameAdjustRef.current,
      // Pendant une transition, l'épreuve suivante n'a pas encore commencé
      gameMs: trans ? gameOffsetRef.current : Math.max(0, now - gameStartRef.current),
      majAt: Date.now(),
      langue,
    });
  }, [trans, date, defi, jeux, index, lines, langue]);

  useEffect(() => {
    if (phase !== 'playing') return;
    sauveEnCours();
    const t = setInterval(sauveEnCours, 1000);
    // `pagehide` couvre la fermeture d'onglet et le retour arrière mobile
    window.addEventListener('pagehide', sauveEnCours);
    return () => {
      clearInterval(t);
      window.removeEventListener('pagehide', sauveEnCours);
      sauveEnCours();
    };
  }, [phase, sauveEnCours]);

  const totalMs = Math.max(0, rawMs + adjustMs);

  // Résultats
  const flawless =
    lines.length === jeux.length &&
    lines.every((l) => l.status === 'success' && l.adjustMs <= 0) &&
    totalMs < (defi ? FLAWLESS_MS_DEFI : FLAWLESS_MS);

  useEffect(() => {
    if (phase === 'results' && !savedRef.current && lines.length === jeux.length) {
      savedRef.current = true;
      if (course) {
        joue('fin');
        clearEnCours(date, defi);
        course.onFin(lines, totalMs);
        return;
      }
      joue(flawless ? 'sansfaute' : 'fin');
      clearEnCours(date, defi); // le run a abouti : plus rien à reprendre
      setReprise(null);
      const run = {
        date,
        totalMs,
        rawMs,
        flawless,
        lines,
        finishedAt: Date.now(),
        // En direct = première tentative du jour même (ou de la semaine pour le
        // défi) ; tout rejeu est un run d'archive et ne touche pas au temps officiel.
        enDirect: defi
          ? lundiStr() === date && !aDefiEnDirect(date)
          : date === todayStr() && !aRunEnDirect(date),
      };
      const garde = defi ? saveDefi(run) : saveRun(run);
      setRunFini(run);
      const journaux = journauxRef.current;
      clearJournauxEnCours(date, defi);
      let enr: Enregistrement | null =
        journaux && journaux.length === jeux.length
          ? { v: 1, date, defi, totalMs, lines, epreuves: journaux, ...(langue === 'fr' ? null : { langue }) }
          : null;
      if (enr && tailleEnregistrement(enr) > TAILLE_MAX) enr = null;
      setEnregistrement(enr);
      if (enr) retiensRunFini(enr);
      // Gardé en local avec le run qu'il illustre (meilleur temps du créneau) ;
      // envoyé au serveur pour les seuls runs en direct, ceux du classement.
      if (enr && garde) saveEnregistrement(enr, run.enDirect);
      const pseudo = loadSettings().pseudo;
      if (run.enDirect) void signaleArrivee(date, defi);
      syncRef.current = syncRun(pseudo, run, defi).then(() =>
        enr && run.enDirect ? syncEnregistrement(pseudo, enr) : undefined,
      );
    }
  }, [phase, lines, jeux, date, totalMs, rawMs, flawless, defi, course, langue]);

  // Quitter l'écran de résultats en laissant d'abord l'upload Supabase aboutir :
  // naviguer immédiatement (ex. « Voir le classement ») couperait la requête au
  // démontage ou ferait lire le classement avant que le run soit écrit. Plafonné
  // pour ne jamais bloquer l'UI si le backend traîne.
  const quitterVers = useCallback(
    async (to: string, state?: unknown) => {
      if (syncRef.current) {
        await Promise.race([syncRef.current, new Promise((r) => setTimeout(r, 2500))]);
      }
      navigate(to, { state });
    },
    [navigate],
  );

  // À la fin, on verse les bonus/malus accumulés dans le total : la réserve se
  // vide (→ 0) pendant que le total glisse de « temps brut » vers « temps final ».
  useEffect(() => {
    if (phase !== 'results') return;
    const reduit = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (adjustMs === 0 || reduit) {
      setAnimP(1);
      return;
    }
    setAnimP(0);
    const DELAI = 650; // pause avant de démarrer (on voit d'abord temps brut + réserve pleine)
    const DUREE = 1700;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const e = now - t0 - DELAI;
      const p = e <= 0 ? 0 : Math.min(1, e / DUREE);
      setAnimP(1 - Math.pow(1 - p, 3)); // ease-out cubique
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [phase, adjustMs]);

  // En course, ni intro ni résultats : le salon s'en charge
  if (course && phase !== 'playing') return null;

  // Le tirage d'un jour à venir ne s'ouvre qu'à minuit : le jouer avant, c'est
  // s'y entraîner.
  if (phase === 'intro' && !defi && !(/^\d{4}-\d\d-\d\d$/.test(date) && date <= todayStr()))
    return (
      <div className="interstitial">
        <h2>{dit("Ce défi n'est pas encore ouvert", 'This challenge is not open yet')}</h2>
        <p className="mt-4">{dit('Chaque défi ouvre à minuit, heure de Paris.', 'Each challenge opens at midnight, Paris time.')}</p>
        <Link className="btn btn-primary mt-6" to="/jouer">
          {dit('Jouer celui du jour', "Play today's")}
        </Link>
      </div>
    );

  if (phase === 'intro') {
    // Run interrompu : on reprend à l'épreuve en cours plutôt que de tout refaire
    const fini = reprise != null && reprise.lines.length === jeux.length;
    const jeuReprise = jeux[Math.min(reprise?.index ?? 0, jeux.length - 1)];
    return (
      <div className="interstitial">
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-h2)' }}>
          {defi ? dit('Le défi difficile de la semaine', 'The hard challenge of the week') : isToday ? dit('Le Game7le du jour', "Today's Game7le") : dit('Game7le des archives', 'Game7le from the archive')}
        </h2>
        <p className="muted mt-4">
          {defi ? dit(`Semaine du ${formatDateFr(date)}`, `Week of ${formatDateFr(date)}`) : formatDateFr(date)}
        </p>
        {reprise ? (
          <>
            <p className="mt-4" style={{ maxWidth: 440, margin: 'var(--sp-4) auto 0' }}>
              {fini ? (
                <>
                  {dit("Votre run est arrivé au bout mais n'a pas été enregistré : reprenez pour voir le résultat.", 'Your run reached the end but was not saved: resume to see the result.')}
                </>
              ) : (
                <>
                  {dit("Vous avez un run en cours, arrêté à l'épreuve ", 'You have a run in progress, stopped at game ')}{reprise.index + 1} /{' '}
                  {jeux.length} (<GameIcon id={jeuReprise.id} /> <strong>{jeuReprise.nom}</strong>{dit('). Elle recommencera depuis le début, mais le temps déjà écoulé', '). It will start over from the beginning, but the time already spent')}
                  {chronoVisible ? ` (${formatMs(reprise.rawMs)})` : ''}{dit(' et les pénalités déjà encaissées restent comptés.', ' and the penalties already taken still count.')}
                </>
              )}
            </p>
            <button className="btn btn-primary btn-lg mt-6" onClick={reprendre}>
              {fini ? dit('Voir le résultat', 'See the result') : dit('Reprendre le run', 'Resume the run')}
            </button>
          </>
        ) : (
          <>
            <p className="mt-4" style={{ maxWidth: 420, margin: 'var(--sp-4) auto 0' }}>
              {defi
                ? dit(`${JEUX_PAR_JOUR} épreuves corsées tirées au sort de la semaine, enchaînées sous un seul chrono. Les bonus font gagner du temps, les pénalités en ajoutent. Prêt·e ?`, `${JEUX_PAR_JOUR} harder games drawn at random for the week, back to back on a single clock. Bonuses save time, penalties add some. Ready?`)
                : dit(`${JEUX_PAR_JOUR} épreuves tirées au sort du jour, enchaînées sous un seul chrono. Les bonus font gagner du temps, les pénalités en ajoutent. Prêt·e ?`, `${JEUX_PAR_JOUR} games drawn at random for the day, back to back on a single clock. Bonuses save time, penalties add some. Ready?`)}
            </p>
            <button className="btn btn-primary btn-lg mt-6" onClick={start}>
              {dit('Lancer le chrono', 'Start the clock')}
            </button>
          </>
        )}
      </div>
    );
  }

  if (phase === 'results') {
    const settings = loadSettings();
    // Le jour même, l'accueil suffit et présente le jeu ; une archive renvoie à son tirage
    const lienPartage = window.location.origin + (defi ? '/defi' : date === todayStr() ? '/' : `/jouer/${date}`);
    const copie = () => {
      const fini = (ok: boolean) => {
        setCopie(ok ? 'ok' : 'ko');
        window.setTimeout(() => setCopie(null), 2500);
      };
      if (!navigator.clipboard) return fini(false);
      navigator.clipboard.writeText(partage).then(() => fini(true), () => fini(false));
    };
    const partage = dit(`Game7le ${defi ? dit(`défi difficile (semaine du ${date})`, `hard challenge (week of ${date})`) : date} — ${formatMs(totalMs)}${flawless ? dit(' ✨ SANS-FAUTE ✨', ' ✨ FLAWLESS ✨') : ''}\n${lines
      .map((l) => (l.status === 'success' ? '🟩' : l.status === 'skip' ? '🟨' : '🟥'))
      .join('')}\nTu fais mieux ? ${lienPartage}`, `Game7le ${defi ? dit(`défi difficile (semaine du ${date})`, `hard challenge (week of ${date})`) : date} — ${formatMs(totalMs)}${flawless ? dit(' ✨ SANS-FAUTE ✨', ' ✨ FLAWLESS ✨') : ''}\n${lines
      .map((l) => (l.status === 'success' ? '🟩' : l.status === 'skip' ? '🟨' : '🟥'))
      .join('')}\nCan you beat it? ${lienPartage}`);
    // Valeurs animées : le total glisse de rawMs → totalMs, la réserve se vide → 0
    const totalAffiche = Math.max(0, rawMs + adjustMs * animP);
    const reserve = adjustMs * (1 - animP);
    const reserveVidee = Math.abs(reserve) < 500; // formatAdjust arrondit à la seconde
    return (
      <div className="results">
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'var(--text-h2)' }}>{dit('Terminé !', 'Finished!')}</h1>
        <div className="total">{formatMs(totalAffiche)}</div>
        {adjustMs !== 0 && !reserveVidee && (
          <div className={`total-reserve ${reserve < 0 ? 'bonus' : 'malus'}`} aria-hidden>
            {formatAdjust(reserve)}
          </div>
        )}
        {flawless && (
          <p className="flawless">
            <SymEtincelle size={20} />
            <span className="texte">{dit('SANS-FAUTE', 'FLAWLESS')}</span>
            <SymEtincelle size={20} />
          </p>
        )}
        <p className="muted">
          {settings.pseudo}{dit(' · temps brut ', ' · raw time ')}{formatMs(rawMs)}
          {adjustMs !== 0 && <> · {formatAdjust(adjustMs)}</>}
        </p>
        <SplitsRun lines={lines} />
        <Deblocages pseudo={settings.pseudo} run={runFini} defi={defi} />
        <div className="game-actions">
          <button className="btn btn-primary" onClick={copie}>
            {etatCopie === 'ok' ? dit('Copié !', 'Copied!') : etatCopie === 'ko' ? dit('Copie impossible', 'Could not copy') : dit('Copier le résultat', 'Copy the result')}
          </button>
          {enregistrement && (
            <button className="btn" onClick={() => quitterVers(`/revoir/${date}${defi ? '?defi=1' : ''}`, { fini: true })}>
              {dit('Revoir mon run', 'Watch my run')}
            </button>
          )}
          <button className="btn" onClick={() => setVoirSolutions((v) => !v)}>
            {voirSolutions ? dit('Masquer les solutions', 'Hide the solutions') : dit('Voir les solutions', 'See the solutions')}
          </button>
          <button
            className="btn"
            onClick={() => quitterVers(defi ? '/classement?onglet=defi' : '/classement')}
          >
            {dit('Voir le classement', 'See the leaderboard')}
          </button>
          <button className="btn" onClick={() => quitterVers('/')}>
            {dit('Accueil', 'Home')}
          </button>
        </div>
        {voirSolutions && <Solutions date={date} ids={lines.map((l) => l.id)} defi={defi} langue={langue} />}
      </div>
    );
  }

  return (
    <div>
      <div className="run-header">
        <div className="run-titre">
          <div>
            <div className="game-name">
              <GameIcon id={jeu.id} /> {jeu.nom}
            </div>
            <div className="step">
              {dit('Épreuve ', 'Game ')}{index + 1} / {jeux.length}
            </div>
          </div>
          <AideJeu key={jeu.id} jeu={jeu} difficile={defi} chrono={!trans} />
        </div>
        {/* Placeholder quand le chrono est masqué : la grille garde ses trois
            colonnes, donc le contrôle de passe reste aligné à droite. */}
        {chronoVisible ? (
          <Chrono
            startRef={startRef}
            pausedRef={pausedRef}
            pauseStartRef={pauseStartRef}
            paused={!!trans}
            adjustMs={adjustMs}
            motif={motif}
          />
        ) : (
          <div />
        )}
        <SkipControl skip={skipEff} elapsedS={gameElapsedS} paused={!!trans} onSkip={onSkip} />
      </div>
      {course?.bandeau}
      {trans ? (
        <>
          {trans.phase === 'recap' && trans.verdict && trans.line ? (
            <div className="transition recap">
              <p className="verdict" style={{ color: VERDICTS[trans.verdict].color }}>
                {VERDICTS[trans.verdict].label}
              </p>
              <p className="recap-jeu">
                <GameIcon id={trans.line.id} /> {nomJeu(trans.line.id, trans.line.nom)}
              </p>
              {trans.line.detail && <p className="muted">{nomDetail(trans.line.detail)}</p>}
              {chronoVisible && (
                <div className="recap-stats">
                  <div className="recap-stat">
                    <span className="recap-label">{dit("Temps sur l'épreuve", 'Time on this game')}</span>
                    <span className="recap-val">{formatMs(trans.dureeMs)}</span>
                  </div>
                  <div className="recap-stat">
                    <span className="recap-label">
                      {trans.line.adjustMs < 0
                        ? dit('Temps gagné', 'Time gained')
                        : trans.line.adjustMs > 0
                          ? dit('Temps perdu', 'Time lost')
                          : dit('Ajustement', 'Adjustment')}
                    </span>
                    <span
                      className={`recap-val ${
                        trans.line.adjustMs < 0 ? 'bonus' : trans.line.adjustMs > 0 ? 'malus' : ''
                      }`}
                    >
                      {trans.line.adjustMs === 0 ? '—' : formatAdjust(trans.line.adjustMs)}
                    </span>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="transition">
              {!trans.verdict && <p className="verdict">{dit('Prêt·e ?', 'Ready?')}</p>}
              <p className="lieu-nom">{NOMS_LIEUX[index + 1]}</p>
              <p className="next-up">
                {dit('Épreuve ', 'Game ')}{index + 1} / {jeux.length}{dit(' : ', ': ')}<GameIcon id={jeu.id} /> <strong>{jeu.nom}</strong>
              </p>
              <div className="countdown" key={trans.count}>
                {trans.count}
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          {/* Enveloppe neutre (display: contents) : racine des chemins enregistrés */}
          <div ref={zoneRef} className="zone-epreuve">
            {motsPrets && (
              <jeu.Component
                key={`${date}-${jeu.id}`}
                rng={rng}
                difficile={defi}
                langue={langue}
                onAdjust={onAdjust}
                onDone={onDone}
              />
            )}
          </div>
        </>
      )}
    </div>
  );
}
