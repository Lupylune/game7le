import { useEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { JEU_PAR_ID } from '../games';
import type { GameResult } from '../games/types';
import { modeLecture, rejoue, type Evenement } from '../lib/enregistrement';
import { Horloge } from '../lib/horloge';
import { seededRng } from '../lib/rng';
import { dit, type Langue } from '../lib/langue';

export const CHEMIN_CADRE = '/direct';
export const CADRE_PRET = 'direct-pret';

/** Ce que la page qui l'accueille (salon, relecture) peut demander au cadre (`cadre.contentWindow.direct`). */
export interface Direct {
  /** Remonte une épreuve à son début ; `h` : hauteur offerte au plateau (px). */
  monte(graine: string, id: string, langue: Langue, h: number, onAdjust: (ms: number, label: string) => void, plus?: Plus): void;
  ajoute(ev: readonly Evenement[]): void;
  /** Joue l'épreuve jusqu'à cet instant : en temps voulu si l'on suit, d'un trait si l'on rattrape. */
  vise(t: number): void;
  position(): number;
}

interface Plus {
  difficile?: boolean;
  regles?: number;
  look?: string;
  onFin?: (r: GameResult) => void;
}

declare global {
  interface Window {
    direct?: Direct;
  }
}

interface Epreuve extends Plus {
  n: number;
  graine: string;
  id: string;
  langue: Langue;
  onAdjust: (ms: number, label: string) => void;
}

/**
 * L'épreuve d'un autre, vue en direct (`lib/direct`). Une page à elle seule, dans
 * un cadre de celle du salon : elle seule vit ainsi à l'heure du joueur regardé
 * (`lib/horloge`), et rien de ce que fait le spectateur ne l'atteint.
 */
export default function CadreDirect() {
  const [epreuve, setEpreuve] = useState<Epreuve | null>(null);
  const racineRef = useRef<HTMLDivElement>(null);
  const boiteRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cadre = window.frameElement as HTMLIFrameElement | null;
    const boite = boiteRef.current!;
    if (!cadre) return;
    document.documentElement.classList.add('cadre-direct');
    const horloge = new Horloge();
    horloge.installe();
    // Un champ qui prend le curseur l'ôterait à la page du salon
    HTMLElement.prototype.focus = () => {};
    Element.prototype.scrollIntoView = () => {};
    const libere = modeLecture(document.body);

    let n = 0;
    let pas: { t: number; e: Evenement }[] = [];
    let k = 0;
    let cible = 0;
    let enRoute = false;
    const geste = () => {
      const p = pas[k];
      return p ? { t: p.t, fais: () => rejoue(racineRef.current!, pas[k++].e) } : null;
    };
    window.direct = {
      monte(graine, id, langue, h, onAdjust, plus) {
        horloge.raz();
        pas = [];
        k = 0;
        cible = 0;
        document.documentElement.style.setProperty('--direct-h', `${h}px`);
        flushSync(() => setEpreuve({ n: ++n, graine, id, langue, onAdjust, ...plus }));
      },
      ajoute(ev) {
        let t = pas.length ? pas[pas.length - 1].t : 0;
        for (const e of ev) pas.push({ t: (t += e[0] as number), e });
      },
      vise(t) {
        cible = Math.max(cible, t);
        if (enRoute || cible <= horloge.t) return;
        enRoute = true;
        void horloge.avance(cible, geste).finally(() => (enRoute = false));
      },
      position: () => horloge.t,
    };
    const taille = new ResizeObserver(() => (cadre.style.height = `${Math.ceil(boite.offsetHeight)}px`));
    taille.observe(boite);
    cadre.dispatchEvent(new CustomEvent(CADRE_PRET));
    return () => {
      taille.disconnect();
      libere();
    };
  }, []);

  return (
    <div ref={boiteRef} className="cadre-direct-boite">
      <div ref={racineRef} className="zone-epreuve">
        {epreuve && <Plateau key={epreuve.n} {...epreuve} />}
      </div>
    </div>
  );
}

function Plateau({ graine, id, langue, onAdjust, difficile = false, regles, look, onFin }: Epreuve) {
  const jeu = JEU_PAR_ID.get(id)!;
  const rng = useMemo(() => seededRng(graine), [graine]);
  const finiRef = useRef(false);
  const onDone = (r: GameResult) => {
    if (finiRef.current) return;
    finiRef.current = true;
    if (r.adjustMs !== 0) onAdjust(r.adjustMs, r.adjustMs < 0 ? dit('Bonus !', 'Bonus!') : dit('Pénalité', 'Penalty'));
    onFin?.(r);
  };
  return <jeu.Component rng={rng} difficile={difficile} regles={regles} look={look} langue={langue} onAdjust={onAdjust} onDone={onDone} />;
}
