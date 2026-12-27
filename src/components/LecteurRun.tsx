import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { nomDetail, nomJeu } from '../lib/noms';
import { JEU_PAR_ID } from '../games';
import type { GameResult } from '../games/types';
import {
  cadence,
  chronologie,
  modeLecture,
  rejoue,
  type Enregistrement,
  type JournalEpreuve,
} from '../lib/enregistrement';
import { seededRng } from '../lib/rng';
import type { GameLine } from '../lib/storage';
import { formatAdjust, formatMs } from '../lib/time';
import { VERDICTS } from '../lib/verdicts';
import AideJeu from './AideJeu';
import GameIcon from './GameIcon';
import Reserve from './Reserve';
import { dit, lisLangue, type Langue } from '../lib/langue';
import { CHEMIN_CADRE } from '../pages/CadreDirect';
import { useMots } from '../lib/mots';

/**
 * Lecteur d'un run enregistré (voir `lib/enregistrement`) : les sept épreuves
 * sont remontées l'une après l'autre avec la graine du run, et les gestes du
 * joueur leur sont renvoyés à leur instant d'origine. Entre deux épreuves, le
 * même bilan qu'en jeu.
 *
 * L'épreuve se joue dans un cadre à l'heure du run (`CadreDirect`) : la pause
 * l'arrête vraiment, et aller à un instant, c'est la rejouer jusque-là d'un trait
 * (depuis son début s'il faut reculer). Atlas fait exception : ses images viennent
 * du réseau, qui n'attend pas ; il reste dans la page, à l'heure du spectateur.
 */

const BILAN_MS = 2400;
/** Laisse voir l'état final d'une épreuve terminée avant son bilan. */
const APRES_FIN_MS = 1200;
/** Une épreuve qui s'est conclue d'elle-même pendant le run le refait en
 *  relecture, mais rarement à la milliseconde : on lui laisse ce délai. */
const GRACE_FIN_MS = 2000;
/** Saut plus long que cela : la lecture attend que le plateau y soit */
const RETARD_MS = 400;
/** Attente de la carte d'Atlas avant d'y rejouer les gestes sautés */
const CARTE_MS = 8000;
/** Ce qui entoure le plateau à l'écran */
const AUTOUR_PX = 330;
/** Plafond d'avance par frame : un onglet en arrière-plan met la lecture en pause. */
const FRAME_MAX_MS = 250;

/** Valeur lue sur une ref à chaque frame, sans re-rendre l'épreuve. */
function useFrame<T>(lit: () => T): T {
  const [v, setV] = useState(lit);
  const litRef = useRef(lit);
  litRef.current = lit;
  useEffect(() => {
    let raf = 0;
    const tick = () => {
      setV(litRef.current());
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, []);
  return v;
}

function Horloge({
  oRef,
  baseMs,
  adjustMs,
  motif,
}: {
  oRef: { current: number };
  baseMs: number;
  adjustMs: number;
  motif: string;
}) {
  const ms = useFrame(() => baseMs + oRef.current);
  return (
    <div className="timer">
      {formatMs(ms)}
      <Reserve ms={adjustMs} motif={motif} />
    </div>
  );
}

/** La barre de temps de l'épreuve : on clique ou on glisse pour aller à un instant. */
function Barre({ oRef, finMs, onVa }: { oRef: { current: number }; finMs: number; onVa: (t: number) => void }) {
  const ref = useRef<HTMLInputElement>(null);
  const vaRef = useRef(onVa);
  vaRef.current = onVa;
  useEffect(() => {
    const el = ref.current!;
    let raf = 0;
    // Tenue par le spectateur : elle suit son doigt, et le saut attend qu'il lâche
    let tenue = false;
    const peint = (t: number) => {
      el.style.setProperty('--p', String(Math.min(1, t / finMs)));
      el.setAttribute('aria-valuetext', formatMs(Math.min(t, finMs)));
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      if (tenue) return;
      el.value = String(oRef.current);
      peint(oRef.current);
    };
    const glisse = () => {
      tenue = true;
      peint(Number(el.value));
    };
    const lache = () => {
      tenue = false;
      vaRef.current(Number(el.value));
    };
    tick();
    el.addEventListener('input', glisse);
    el.addEventListener('change', lache);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('input', glisse);
      el.removeEventListener('change', lache);
    };
  }, [oRef, finMs]);
  return (
    <input
      ref={ref}
      type="range"
      className="lecteur-barre"
      min={0}
      max={finMs}
      step={Math.max(1, Math.min(1000, finMs / 100))}
      defaultValue={0}
      aria-label={dit("Temps dans l'épreuve", 'Time in this game')}
    />
  );
}

interface PropsEpreuve {
  journal: JournalEpreuve;
  date: string;
  defi: boolean;
  langue: Langue;
  /** Apparence de qui a joué ; absente : la nôtre */
  look?: string;
  enLecture: boolean;
  /** Instant où commencer */
  depart: number;
  oRef: { current: number };
  /** L'épreuve s'est terminée d'elle-même pendant le run (pas passée). */
  attendFin: boolean;
  onAdjust: (ms: number, label: string) => void;
  onFin: (r: GameResult | null) => void;
  onRattrape: (oui: boolean) => void;
}

const graineDe = (date: string, defi: boolean, id: string) => `game7le:${defi ? 'defi:' : ''}${date}:${id}`;

/** Une épreuve jouée dans le cadre : ici, seulement l'heure qu'il doit y être. */
function EpreuveCadre({ cadreRef, ...p }: PropsEpreuve & { cadreRef: { current: HTMLIFrameElement | null } }) {
  const { journal, date, defi, langue, oRef } = p;
  const pas = useMemo(() => chronologie(journal, !!JEU_PAR_ID.get(journal.id)!.tempsReel), [journal]);
  const pRef = useRef(p);
  pRef.current = p;

  useEffect(() => {
    const fin = pas[pas.length - 1].t;
    let raf = 0;
    let avant = performance.now();
    let monte = false;
    // Heure de l'épreuve ; continue après le dernier geste, le temps qu'elle conclue
    let t = Math.min(fin, pRef.current.depart);
    let vu = false;
    let resultat: GameResult | null = null;
    let finiA = Infinity;
    oRef.current = t;
    const rattrape = (oui: boolean) => {
      if (oui !== vu) pRef.current.onRattrape(oui);
      vu = oui;
    };
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = Math.min(FRAME_MAX_MS, Math.max(0, now - avant));
      avant = now;
      const direct = cadreRef.current?.contentWindow?.direct;
      if (!direct) return;
      if (!monte) {
        monte = true;
        direct.monte(
          graineDe(date, defi, journal.id),
          journal.id,
          langue,
          Math.max(260, window.innerHeight - AUTOUR_PX),
          (ms, label) => pRef.current.onAdjust(ms, label),
          {
            difficile: defi,
            regles: journal.regles ?? 1,
            look: pRef.current.look,
            onFin: (r) => {
              resultat = r;
              finiA = direct.position();
            },
          },
        );
        direct.ajoute(journal.ev);
      }
      // Avancé par la barre
      if (oRef.current > t) t = oRef.current;
      const retard = t - direct.position();
      rattrape(retard > RETARD_MS);
      if (pRef.current.enLecture && retard <= RETARD_MS) {
        const k = pas.findIndex((x) => x.t > t);
        t += dt * (k < 0 ? 1 : cadence(pas, k));
        oRef.current = Math.min(fin, t);
      }
      direct.vise(t);
      if (retard > RETARD_MS) return;
      if (t >= finiA + APRES_FIN_MS || (finiA === Infinity && t >= fin + (pRef.current.attendFin ? GRACE_FIN_MS : 0))) {
        cancelAnimationFrame(raf);
        pRef.current.onFin(resultat);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      rattrape(false);
    };
  }, [cadreRef, pas, journal, date, defi, langue, oRef]);
  return null;
}

/** Atlas, dans la page : les gestes lui sont rendus au fil des frames. */
function EpreuvePage({ journal, date, defi, langue, enLecture, depart, oRef, attendFin, onAdjust, onFin, onRattrape }: PropsEpreuve) {
  const jeu = JEU_PAR_ID.get(journal.id)!;
  // Même graine que le run : même grille, même mot, même plateau
  const rng = useMemo(() => seededRng(graineDe(date, defi, journal.id)), [date, defi, journal.id]);
  const pas = useMemo(() => chronologie(journal, !!jeu.tempsReel), [journal, jeu]);
  const racineRef = useRef<HTMLDivElement>(null);
  const resultatRef = useRef<GameResult | null>(null);
  const finiARef = useRef<number | null>(null);
  // Lus à chaque frame : la boucle ne redémarre pas quand on les bascule
  const lectureRef = useRef(enLecture);
  const onFinRef = useRef(onFin);
  const attendFinRef = useRef(attendFin);
  const rattrapeRef = useRef(onRattrape);
  const departRef = useRef(depart);
  lectureRef.current = enLecture;
  onFinRef.current = onFin;
  attendFinRef.current = attendFin;
  rattrapeRef.current = onRattrape;

  useEffect(() => {
    const racine = racineRef.current!;
    const libere = modeLecture(racine);
    const fin = pas[pas.length - 1].t;
    let k = 0;
    let avant = performance.now();
    let raf = 0;
    // Instant (réel) où tous les gestes ont été rendus
    let epuiseA: number | null = null;
    oRef.current = departRef.current;
    const debut = performance.now();
    let rattrape = departRef.current > 0;
    if (rattrape) rattrapeRef.current(true);
    const tick = (now: number) => {
      const dt = Math.min(FRAME_MAX_MS, now - avant);
      avant = now;
      // Gestes sautés : quelques-uns par frame, une fois la carte arrivée
      const attend = rattrape && now - debut < CARTE_MS && !racine.querySelector('.leaflet-container');
      if (!attend && (lectureRef.current || rattrape)) {
        if (!rattrape) oRef.current = Math.min(fin, oRef.current + dt * cadence(pas, k));
        let reste = rattrape ? 4 : Infinity;
        while (reste-- > 0 && k < pas.length - 1 && pas[k].t <= oRef.current) {
          try {
            rejoue(racine, pas[k].e);
          } catch {
            // un geste qui ne s'applique plus : la relecture continue
          }
          k++;
        }
        if (rattrape && pas[k].t > oRef.current) {
          rattrape = false;
          rattrapeRef.current(false);
        }
        if (k === pas.length - 1 && pas[k].t <= oRef.current) {
          if (rattrape) rattrapeRef.current(false);
          rattrape = false;
          k = pas.length;
          epuiseA = now;
        }
      }
      const jeuFini = finiARef.current != null && now - finiARef.current >= APRES_FIN_MS;
      const journalFini =
        epuiseA != null &&
        finiARef.current == null &&
        (!attendFinRef.current || now - epuiseA >= GRACE_FIN_MS);
      if (jeuFini || journalFini) {
        onFinRef.current(resultatRef.current);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      rattrapeRef.current(false);
      libere();
    };
  }, [pas, oRef]);

  const onDone = useCallback(
    (r: GameResult) => {
      if (resultatRef.current) return;
      resultatRef.current = r;
      finiARef.current = performance.now();
      if (r.adjustMs !== 0) onAdjust(r.adjustMs, r.adjustMs < 0 ? dit('Bonus !', 'Bonus!') : dit('Pénalité', 'Penalty'));
    },
    [onAdjust],
  );

  return (
    <>
      {/* Même enveloppe qu'en jeu (RunPage) : les chemins enregistrés partent d'elle */}
      <div ref={racineRef} className="zone-epreuve">
        <jeu.Component rng={rng} difficile={defi} langue={langue} onAdjust={onAdjust} onDone={onDone} />
      </div>
    </>
  );
}

function Bilan({ line, ecart, journal }: { line: GameLine; ecart: boolean; journal: JournalEpreuve }) {
  const v = VERDICTS[line.status];
  return (
    <div className="transition recap">
      <p className="verdict" style={{ color: v.color }}>
        {v.label}
      </p>
      <p className="recap-jeu">
        <GameIcon id={line.id} /> {nomJeu(line.id, line.nom)}
      </p>
      {line.detail && <p className="muted">{nomDetail(line.detail)}</p>}
      <div className="recap-stats">
        <div className="recap-stat">
          <span className="recap-label">{dit("Temps sur l'épreuve", 'Time on this game')}</span>
          <span className="recap-val">{formatMs(line.ms ?? journal.ms)}</span>
        </div>
        <div className="recap-stat">
          <span className="recap-label">
            {line.adjustMs < 0 ? dit('Temps gagné', 'Time gained') : line.adjustMs > 0 ? dit('Temps perdu', 'Time lost') : dit('Ajustement', 'Adjustment')}
          </span>
          <span className={`recap-val ${line.adjustMs < 0 ? 'bonus' : line.adjustMs > 0 ? 'malus' : ''}`}>
            {line.adjustMs === 0 ? '—' : formatAdjust(line.adjustMs)}
          </span>
        </div>
      </div>
      {journal.tronque ? (
        <p className="note">{dit("Enregistrement incomplet : la fin de l'épreuve n'a pas été gardée.", 'Incomplete recording: the end of the game was not kept.')}</p>
      ) : (
        ecart && (
          <p className="note">
            {dit("Relecture approximative : l'épreuve ne s'est pas terminée exactement comme pendant le run.", 'Approximate replay: the game did not end exactly as it did during the run.')}
          </p>
        )
      )}
    </div>
  );
}

export default function LecteurRun({ enr, look }: { enr: Enregistrement; look?: string }) {
  const [i, setI] = useState(0);
  // Incrémenté pour remonter l'épreuve (recommencer, sauter)
  const [essai, setEssai] = useState(0);
  const [enLecture, setEnLecture] = useState(true);
  const [rattrape, setRattrape] = useState(false);
  const [bilan, setBilan] = useState<{ ecart: boolean } | null>(null);
  // Ajustements rejoués dans l'épreuve en cours, et motif du dernier
  const [adjustEpreuve, setAdjustEpreuve] = useState(0);
  const [motif, setMotif] = useState('');
  const oRef = useRef(0);
  const departRef = useRef(0);
  const racineRef = useRef<HTMLDivElement>(null);
  const cadreRef = useRef<HTMLIFrameElement>(null);
  // Un run joué dans l'autre langue se revoit avec ses mots à lui
  const langue = lisLangue(enr.langue);
  const motsPrets = useMots(langue);

  const n = enr.epreuves.length;
  const journal = enr.epreuves[i];
  const line = enr.lines[i];
  const jeu = JEU_PAR_ID.get(journal.id)!;
  const derniere = i === n - 1;
  // Une épreuve reprise après interruption n'a gardé que son dernier essai :
  // le temps passé avant compte quand même dans le chrono.
  const decalage = journal.reprise ? Math.max(0, (line.ms ?? 0) - journal.ms) : 0;
  const avant = enr.lines.slice(0, i);
  const baseMs = avant.reduce((s, l) => s + (l.ms ?? 0), 0) + decalage;
  const adjustAvant = avant.reduce((s, l) => s + l.adjustMs, 0);

  const enPage = jeu.id === 'atlas';
  const finMs = Math.max(journal.ms, 1);

  const aller = (j: number, t = 0) => {
    setI(Math.max(0, Math.min(n - 1, j)));
    setEssai((e) => e + 1);
    setBilan(null);
    setAdjustEpreuve(0);
    departRef.current = t;
    oRef.current = t;
  };

  // Barre de temps : en avant, l'épreuve continue sur sa lancée ; sinon, elle repart
  const allerA = (t: number) => {
    if (bilan || enPage || t < oRef.current) aller(i, t);
    else oRef.current = t;
  };

  const onAdjust = useCallback((ms: number, label: string) => {
    setAdjustEpreuve((a) => a + ms);
    setMotif(label);
  }, []);

  const onFin = useCallback(
    (r: GameResult | null) => {
      const ecart = line.status === 'skip' ? r != null : r?.status !== line.status;
      setBilan({ ecart });
    },
    [line],
  );

  // Bilan affiché, puis épreuve suivante — sauf en pause et après la dernière
  useEffect(() => {
    if (!bilan || !enLecture || derniere) return;
    const t = setTimeout(() => aller(i + 1), BILAN_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bilan, enLecture, derniere, i]);

  const finRun = bilan && derniere;
  const props: PropsEpreuve = {
    journal,
    date: enr.date,
    defi: enr.defi,
    langue,
    look,
    enLecture,
    depart: departRef.current,
    oRef,
    attendFin: line.status !== 'skip' && !journal.tronque,
    onAdjust,
    onFin,
    onRattrape: setRattrape,
  };

  return (
    <div ref={racineRef} className="lecteur">
      <div className="run-header">
        <div className="run-titre">
          <div>
            <div className="game-name">
              <GameIcon id={jeu.id} /> {jeu.nom}
            </div>
            <div className="step">
              {dit('Épreuve ', 'Game ')}{i + 1} / {n}
              {journal.reprise && dit(' · reprise après interruption', ' · resumed after an interruption')}
            </div>
          </div>
          <AideJeu key={jeu.id} jeu={jeu} difficile={enr.defi} />
        </div>
        <Horloge oRef={oRef} baseMs={baseMs} adjustMs={adjustAvant + adjustEpreuve} motif={motif} />
        <div className="lecteur-commandes">
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => aller(i - 1)}
            disabled={i === 0}
            aria-label={dit('Épreuve précédente', 'Previous game')}
          >
            ‹
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => (finRun ? aller(0) : setEnLecture((l) => !l))}
            aria-label={finRun ? dit('Revoir depuis le début', 'Watch from the start') : enLecture ? dit('Mettre en pause', 'Pause') : dit('Reprendre', 'Resume')}
          >
            {finRun ? '↺' : enLecture ? '❚❚' : '▶'}
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => aller(i)}
            aria-label={dit("Recommencer l'épreuve", 'Restart this game')}
          >
            ⟲
          </button>
          <button
            type="button"
            className="btn btn-sm"
            onClick={() => aller(i + 1)}
            disabled={derniere}
            aria-label={dit('Épreuve suivante', 'Next game')}
          >
            ›
          </button>
        </div>
      </div>
      <Barre key={`barre-${i}`} oRef={oRef} finMs={finMs} onVa={allerA} />
      {bilan ? (
        <>
          <Bilan line={line} ecart={bilan.ecart} journal={journal} />
          {finRun && (
            <p className="lecteur-fin">
              {dit('Fin du run — ', 'End of the run — ')}<strong>{formatMs(enr.totalMs)}</strong>{' '}
              <button type="button" className="btn btn-sm" onClick={() => aller(0)}>
                {dit('Revoir depuis le début', 'Watch from the start')}
              </button>
            </p>
          )}
        </>
      ) : motsPrets && (enPage ? <EpreuvePage key={`jeu-${essai}`} {...props} /> : <EpreuveCadre key={`jeu-${essai}`} cadreRef={cadreRef} {...props} />)}
      {/* Toujours là, même caché : le recharger coûterait une page */}
      <div className={`lecteur-cadre${rattrape ? ' rattrape' : ''}`}>
        <iframe
          ref={cadreRef}
          className={`direct-cadre${bilan || enPage ? ' cache' : ''}`}
          src={CHEMIN_CADRE}
          title={dit('Plateau du run', "The run's board")}
          tabIndex={-1}
          aria-hidden
        />
      </div>
      <div className="lecteur-pied">
        <ol className="lecteur-epreuves">
          {enr.lines.map((l, j) => (
            <li key={l.id}>
              <button
                type="button"
                className={`lecteur-puce${j === i ? ' actif' : ''}`}
                style={{ '--c': VERDICTS[l.status].color } as CSSProperties}
                aria-current={j === i ? 'step' : undefined}
                onClick={() => {
                  aller(j);
                  // Choisie sous le plateau : on remonte voir l'épreuve et ses commandes
                  const r = racineRef.current!;
                  if (r.getBoundingClientRect().top < 0) r.scrollIntoView({ block: 'start' });
                }}
              >
                <GameIcon id={l.id} /> {nomJeu(l.id, l.nom)}
              </button>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}
