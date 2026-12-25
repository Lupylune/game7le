import { useEffect, useRef } from 'react';
import { dessineEffet } from '../lib/accessoires';
import { planche, vignette, type Emplacement, type Look } from '../lib/compagnon';
import { AXE, HAUTEUR, LARGEUR, SEMELLE, type Pose } from '../lib/grille';

export type Allure = 'repos' | 'course' | 'victoire' | 'defaite';

function poseDe(a: Allure, s: number): Pose {
  if (a === 'course') return { type: 'court', f: Math.floor(s * 14) % 8 };
  if (a === 'defaite') return { type: 'aplati', f: Math.floor(s * 3) % 2 };
  const i = Math.floor(s * 8);
  const clin = i % 40 === 0;
  return {
    type: 'couche', tete: 1, regard: a === 'victoire' ? 'rit' : clin ? 'ferme' : 'ouvert',
    queue: Math.floor(i / 2) % 12, souffle: (i >> 3) % 2, oreille: i % 47 < 2,
  };
}

/** Le compagnon habillé, animé sur place ; `zoom` : pixels d'écran par pixel dessiné. */
export function Portrait({ look, allure = 'repos', zoom = 2 }: { look: Look; allure?: Allure; zoom?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dessine = (s: number) => {
      const court = allure === 'course';
      c.clearRect(0, 0, LARGEUR, HAUTEUR);
      dessineEffet(c, look.effet, AXE, SEMELLE, s, court, 'fond');
      c.fillStyle = '#0a0a1455';
      c.fillRect(AXE - 24, SEMELLE, 46, 2);
      c.drawImage(planche(poseDe(allure, s), look), 0, 0);
      dessineEffet(c, look.effet, AXE, SEMELLE, s, court, 'devant');
    };
    dessine(1.42);
    if (calme) return;
    const id = window.setInterval(() => dessine(performance.now() / 1000), 1000 / 14);
    return () => clearInterval(id);
  }, [look, allure]);
  return <canvas ref={ref} width={LARGEUR} height={HAUTEUR} className="pixels" style={{ width: LARGEUR * zoom, height: HAUTEUR * zoom }} aria-hidden />;
}

/** Un objet du vestiaire, seul dans sa case de `cote` pixels ; `eteint` : sa silhouette. */
export function Vignette({ ou, id, cote, eteint = false }: { ou: Emplacement; id: string; cote: number; eteint?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const v = vignette(ou, id);
  useEffect(() => {
    const t = ref.current!;
    t.width = v.width;
    t.height = v.height;
    t.getContext('2d')!.drawImage(v, 0, 0);
  }, [v]);
  const k = Math.max(0.5, Math.min(2, Math.floor((cote / Math.max(v.width, v.height)) * 2) / 2));
  return (
    <span className={`vignette${eteint ? ' eteint' : ''}`} style={{ width: cote, height: cote }} aria-hidden>
      {v.width > 1 ? <canvas ref={ref} className="pixels" style={{ width: v.width * k, height: v.height * k }} /> : <canvas ref={ref} hidden />}
      {v.width <= 1 && <span className="vignette-vide" />}
    </span>
  );
}
