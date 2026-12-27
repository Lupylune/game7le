import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import Sprite from '../components/Sprite';
import { dit } from '../lib/langue';
import { joueEpreuve } from '../lib/son';
import { genRafale, H, L, type Geste, type Issue } from './microjeux';
import type { GameProps } from './types';

/**
 * Rafale — des micro-jeux à la chaîne : un mot d'ordre, trois secondes au plus, et
 * le rythme monte. Quatre vies.
 *
 * Les instants s'enchaînent sur ceux qui étaient prévus, pas sur ceux où les
 * minuteurs ont sonné : leur retard ne s'accumule donc pas, et une relecture, dont
 * l'horloge est exacte, retrouve chaque micro-jeu à la même heure.
 */

const CONSIGNE_MS = 650; // le mot d'ordre, scène visible mais immobile
const VERDICT_MS = 450;
const FIN_MS = 1100;
const VIES = 4;
const RATE_MS = 5000;
const PERDU_MS = 30_000;
/** Retard au-delà duquel on repart de maintenant (onglet endormi) */
const RETARD_MS = 400;
/** Les glisser ne sont lus qu'au pas de l'enregistreur : la relecture voit les mêmes. */
const PAS_MS = 29;

type Phase = 'consigne' | 'jeu' | 'verdict' | 'fin';

export default function Rafale({ rng, difficile, onAdjust, onDone }: GameProps) {
  const manches = useMemo(() => genRafale(rng, difficile), [rng, difficile]);
  const [vue, setVue] = useState({ i: 0, phase: 'consigne' as Phase, t: 0, u: -1, issue: null as Issue | null, vies: VIES });
  const svgRef = useRef<SVGSVGElement>(null);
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

    const temps = () => performance.now() - debut;
    const montre = () => {
      const t = temps();
      setVue({
        i, phase, issue, vies,
        t: phase === 'consigne' ? 0 : phase === 'jeu' ? Math.max(0, t) : tVerdict,
        u: phase === 'verdict' || phase === 'fin' ? Math.max(0, t) : -1,
      });
    };
    /** Passe à la phase suivante, `a` : l'instant où elle devait commencer. */
    const passe = (p: Phase, a: number, duree: number, suite: () => void) => {
      const retard = performance.now() - a;
      phase = p;
      debut = retard > RETARD_MS ? performance.now() : a;
      clearTimeout(minuteur);
      minuteur = window.setTimeout(suite, Math.max(0, debut + duree - performance.now()));
      montre();
    };

    const consigne = (a: number) => {
      issue = null;
      joueEpreuve('rafale', 'gong');
      passe('consigne', a, CONSIGNE_MS, () => {
        const d = manches[i].d;
        passe('jeu', debut + CONSIGNE_MS, d, () => avance(d));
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
        passe('verdict', a, VERDICT_MS, () => {
          const suivant = debut + VERDICT_MS;
          i++;
          consigne(suivant);
        });
        return;
      }
      const reussis = i + 1 - (VIES - vies);
      const bonus = difficile ? -30_000 : -20_000;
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
      if (!e.repeat) gesteRef.current('bas', L / 2, H / 2);
    };
    window.addEventListener('keydown', touche);
    return () => {
      clearTimeout(minuteur);
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', touche);
    };
  }, [manches, difficile]);

  const geste = (g: Geste) => (e: PointerEvent<SVGSVGElement>) => {
    if (!e.isPrimary || (g === 'bas' && e.button !== 0) || (g === 'bouge' && e.buttons === 0)) return;
    if (g === 'bas') e.currentTarget.setPointerCapture(e.pointerId);
    const r = svgRef.current!.getBoundingClientRect();
    // au millième, comme l'enregistreur : au bord d'une cible, la relecture tranche pareil
    const place = (v: number, debut: number, taille: number) => Math.round(((v - debut) / taille) * 1000) / 1000;
    gesteRef.current(g, place(e.clientX, r.left, r.width) * L, place(e.clientY, r.top, r.height) * H);
  };

  const { i, phase, t, u, issue, vies } = vue;
  const m = manches[i];
  const reste = phase === 'consigne' ? 1 : Math.max(0, 1 - t / m.d);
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
        <svg
          ref={svgRef}
          viewBox={`0 0 ${L} ${H}`}
          shapeRendering="crispEdges"
          onPointerDown={geste('bas')}
          onPointerMove={geste('bouge')}
          onPointerUp={geste('haut')}
          onPointerCancel={geste('haut')}
          role="img"
          aria-label={m.micro.mot}
        >
          <g>{m.micro.dessine(t, u, issue)}</g>
        </svg>
        {phase === 'consigne' && (
          <div className="raf-mot" key={i}>
            {m.vite && <small>{dit('Plus vite !', 'Faster!')}</small>}
            <strong>{m.micro.mot}</strong>
          </div>
        )}
        {(phase === 'verdict' || phase === 'fin') && (
          <div className="raf-verdict" key={`v${i}`}>
            {phase === 'fin' ? (vies > 0 ? dit('Terminé !', 'Done!') : dit('Éliminé', 'Out')) : issue === 'gagne' ? dit('Bien !', 'Nice!') : dit('Raté', 'Missed')}
          </div>
        )}
      </div>
      <div className={`raf-meche${reste < 0.35 ? ' presse' : ''}`} aria-hidden>
        <span style={{ width: `${reste * 100}%` }} />
      </div>
    </div>
  );
}
