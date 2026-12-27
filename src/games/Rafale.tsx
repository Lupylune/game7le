import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import Sprite from '../components/Sprite';
import { lisLook } from '../lib/compagnon';
import { dit } from '../lib/langue';
import { ENCRE } from '../lib/matiere';
import { airEpreuve, joueEpreuve } from '../lib/son';
import { loadSettings } from '../lib/storage';
import { finale, lancement, phrase, verdict as jingle } from './rafale/air';
import { HP, LP } from './rafale/decors';
import { brancheBruits, genRafale, H, L, LANCEMENT_C, porte, regleAmbiance, VERDICT_C, type Geste, type Issue } from './rafale/microjeux';
import type { GameProps } from './types';

/**
 * Rafale — des micro-jeux à la chaîne : un mot d'ordre, trois secondes au plus, et
 * le rythme monte. Quatre vies.
 *
 * Les instants s'enchaînent sur ceux qui étaient prévus, pas sur ceux où les
 * minuteurs ont sonné : leur retard ne s'accumule donc pas, et une relecture, dont
 * l'horloge est exacte, retrouve chaque micro-jeu à la même heure.
 */

const FIN_MS = 1300;
/** L'iris qui ouvre et ferme chaque scène */
const IRIS_MS = 170;
/** Écart entre deux grains d'un bruit continu */
const GRAIN_MS = 85;
const VIES = 4;
const RATE_MS = 5000;
const PERDU_MS = 30_000;
/** Retard au-delà duquel on repart de maintenant (onglet endormi) */
const RETARD_MS = 400;
/** Les glisser ne sont lus qu'au pas de l'enregistreur : la relecture voit les mêmes. */
const PAS_MS = 29;

type Phase = 'consigne' | 'jeu' | 'verdict' | 'fin';

/** Tout est noir hors d'un cercle, ouvert de 0 à 1, taillé en gros pixels. */
function iris(c: CanvasRenderingContext2D, v: number) {
  if (v >= 1) return;
  const r = Math.max(0, v) * 200;
  c.fillStyle = ENCRE;
  for (let y = 0; y < HP; y += 4) {
    const dy = y + 2 - HP / 2;
    const l = r > Math.abs(dy) ? Math.round(Math.sqrt(r * r - dy * dy) / 4) * 4 : 0;
    c.fillRect(0, y, LP / 2 - l, 4);
    c.fillRect(LP / 2 + l, y, LP / 2 - l, 4);
  }
}

export default function Rafale({ rng, difficile, look, onAdjust, onDone }: GameProps) {
  const manches = useMemo(() => genRafale(rng, difficile), [rng, difficile]);
  const [vue, setVue] = useState({ i: 0, phase: 'consigne' as Phase, issue: null as Issue | null, vies: VIES });
  const toileRef = useRef<HTMLCanvasElement>(null);
  const mecheRef = useRef<HTMLSpanElement>(null);
  const gesteRef = useRef<(g: Geste, x: number, y: number) => void>(() => {});
  const sortie = useRef({ onAdjust, onDone });
  sortie.current = { onAdjust, onDone };

  useEffect(() => {
    let i = 0;
    let phase: Phase = 'consigne';
    let debut = performance.now(); // de la phase
    let issue: Issue | null = null;
    let tVerdict = 0;
    let vies = VIES;
    let minuteur = 0;
    let raf = 0;
    let bougeA = -Infinity;
    let differe: [number, number, number] | null = null;
    const naissance = debut;
    let sonnes = 0; // bruits prévus déjà partis
    let grainA = 0;
    porte(lisLook(look ?? loadSettings().apparence));
    brancheBruits((b, k) => joueEpreuve('rafale', b, k));

    const temps = () => performance.now() - debut;
    const c = toileRef.current!.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    /** Peint la scène et la mèche ; React ne connaît que les changements de phase */
    const montre = () => {
      const ecoule = Math.max(0, temps());
      const t = phase === 'consigne' ? 0 : phase === 'jeu' ? ecoule : tVerdict;
      const { micro, croche } = manches[i];
      const fini = phase === 'verdict' || phase === 'fin';
      regleAmbiance(performance.now() - naissance);
      micro.dessine(c, t, fini ? ecoule : -1, issue);
      if (phase === 'consigne') iris(c, ecoule / IRIS_MS);
      if (phase === 'verdict') iris(c, (croche * VERDICT_C - ecoule) / IRIS_MS);
      // les bruits prévus à cette heure, puis ce qui bruit sans cesse
      const prevus = phase === 'jeu' ? micro.sons : fini ? micro.echo?.(issue!) : undefined;
      while (prevus && sonnes < prevus.length && ecoule >= prevus[sonnes][0]) joueEpreuve('rafale', prevus[sonnes++][1]);
      if (phase === 'jeu' && performance.now() - grainA > GRAIN_MS) {
        const b = micro.continu?.(t);
        if (b) {
          grainA = performance.now();
          joueEpreuve('rafale', ...b);
        }
      }
      const reste = Math.max(0, 1 - t / manches[i].d);
      mecheRef.current!.style.width = `${reste * 100}%`;
      mecheRef.current!.classList.toggle('presse', reste < 0.35);
    };
    /** Passe à la phase suivante, `a` : l'instant où elle devait commencer. */
    const passe = (p: Phase, a: number, duree: number, suite: () => void) => {
      const retard = performance.now() - a;
      phase = p;
      sonnes = 0;
      debut = retard > RETARD_MS ? performance.now() : a;
      clearTimeout(minuteur);
      minuteur = window.setTimeout(suite, Math.max(0, debut + duree - performance.now()));
      setVue({ i, phase, issue, vies });
      montre();
    };

    const consigne = (a: number) => {
      issue = null;
      const { d, croche, palier, vite, micro } = manches[i];
      const duree = croche * LANCEMENT_C;
      joueEpreuve('rafale', 'rideau');
      airEpreuve('rafale', (x, s, t) => lancement(x, s, t, i, palier, croche, vite));
      passe('consigne', a, duree, () => {
        airEpreuve('rafale', (x, s, t) => phrase(x, s, t, i, palier, croche, !!micro.calme));
        passe('jeu', debut + duree, d, () => avance(d));
      });
    };
    /** Ce que le temps a décidé jusqu'à `t` ; vrai si le micro-jeu est fini. */
    const avance = (t: number) => {
      if (phase !== 'jeu') return true;
      const { micro, d } = manches[i];
      const v = micro.pas?.(Math.min(t, d)) ?? (t >= d ? ([micro.fin, d] as const) : null);
      if (v) juge(...v);
      return !!v;
    };
    const juge = (v: Issue, t: number) => {
      issue = v;
      tVerdict = t;
      const a = debut + tVerdict;
      if (v === 'perdu') {
        vies--;
        sortie.current.onAdjust(RATE_MS, dit('Raté', 'Missed'));
      }
      if (vies > 0 && i + 1 < manches.length) {
        const { croche, palier } = manches[i];
        const duree = croche * VERDICT_C;
        airEpreuve('rafale', (x, s, t) => jingle(x, s, t, i, palier, croche, v === 'gagne'));
        passe('verdict', a, duree, () => {
          const suivant = debut + duree;
          i++;
          consigne(suivant);
        });
        return;
      }
      const reussis = i + 1 - (VIES - vies);
      const bonus = difficile ? -30_000 : -20_000;
      airEpreuve('rafale', (x, s, t) => finale(x, s, t, manches[i].palier, vies > 0));
      passe('fin', a, FIN_MS, () =>
        sortie.current.onDone(
          vies > 0
            ? { adjustMs: bonus, status: 'success', detail: `${reussis} micro-jeux réussis sur ${manches.length}` }
            : { adjustMs: PERDU_MS, status: 'fail', detail: `éliminé au micro-jeu ${i + 1}` },
        ),
      );
    };

    const joue = (g: Geste, x: number, y: number, t: number) => {
      if (phase !== 'jeu' || t < 0 || avance(t)) return;
      const v = manches[i].micro.geste?.(g, x, y, t);
      if (v) juge(v, t);
    };
    gesteRef.current = (g, x, y) => {
      const a = performance.now();
      if (g === 'bouge') {
        if (a - bougeA < PAS_MS) return void (differe = [a, x, y]);
        bougeA = a;
        differe = null;
      } else if (differe) {
        const [b, dx, dy] = differe;
        differe = null;
        joue('bouge', dx, dy, b - debut);
      }
      joue(g, x, y, a - debut);
    };

    const image = () => {
      if (phase === 'jeu') avance(temps());
      montre();
      raf = requestAnimationFrame(image);
    };
    consigne(debut);
    raf = requestAnimationFrame(image);

    // Sauter, gonfler, arrêter : la barre d'espace vaut un appui au milieu
    const touche = (e: KeyboardEvent) => {
      if (e.code !== 'Space') return;
      e.preventDefault();
      if (!e.repeat) gesteRef.current(e.type === 'keydown' ? 'bas' : 'haut', L / 2, H / 2);
    };
    window.addEventListener('keydown', touche);
    window.addEventListener('keyup', touche);
    return () => {
      brancheBruits(() => {});
      clearTimeout(minuteur);
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', touche);
      window.removeEventListener('keyup', touche);
    };
  }, [manches, difficile, look]);

  const geste = (g: Geste) => (e: PointerEvent<HTMLCanvasElement>) => {
    if (!e.isPrimary || (g === 'bas' && e.button !== 0) || (g === 'bouge' && e.buttons === 0)) return;
    if (g === 'bas') e.currentTarget.setPointerCapture(e.pointerId);
    const r = toileRef.current!.getBoundingClientRect();
    // au millième, comme l'enregistreur : au bord d'une cible, la relecture tranche pareil
    const place = (v: number, debut: number, taille: number) => Math.round(((v - debut) / taille) * 1000) / 1000;
    gesteRef.current(g, place(e.clientX, r.left, r.width) * L, place(e.clientY, r.top, r.height) * H);
  };

  const { i, phase, issue, vies } = vue;
  const m = manches[i];
  return (
    <div className="game-area raf">
      <div className="raf-tete">
        <span className="raf-vies" role="img" aria-label={dit(`${vies} vies`, `${vies} lives`)}>
          {Array.from({ length: VIES }, (_, k) => (
            <span key={k} className={k < vies ? '' : 'eteinte'}>
              <Sprite nom="flamme" teinte="#e8703a" second="#f2b83d" />
            </span>
          ))}
        </span>
        <span className="raf-compte">
          {i + 1} / {manches.length}
        </span>
      </div>
      <div className={`raf-scene ${phase}${issue ? ` ${issue}` : ''}`}>
        <canvas
          ref={toileRef}
          width={LP}
          height={HP}
          onPointerDown={geste('bas')}
          onPointerMove={geste('bouge')}
          onPointerUp={geste('haut')}
          onPointerCancel={geste('haut')}
          role="img"
          aria-label={m.micro.mot}
        />
        {phase === 'consigne' && (
          <div className="raf-mot" key={i}>
            {m.vite && <small>{dit('Plus vite !', 'Faster!')}</small>}
            <strong>{m.micro.mot.replace(/ ([!?])/g, '\u00a0$1')}</strong>
          </div>
        )}
        {(phase === 'verdict' || phase === 'fin') && (
          <div className="raf-verdict" key={`v${i}`}>
            {phase === 'fin' ? (vies > 0 ? dit('Terminé !', 'Done!') : dit('Éliminé', 'Out')) : issue === 'gagne' ? dit('Bien !', 'Nice!') : dit('Raté', 'Missed')}
          </div>
        )}
      </div>
      <div className="raf-meche" aria-hidden>
        <span ref={mecheRef} />
      </div>
    </div>
  );
}
