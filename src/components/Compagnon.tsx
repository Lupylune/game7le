import { useEffect, useRef } from 'react';
import { dessineEffet } from '../lib/accessoires';
import { cadence, dureeFete, MANIE, squelette } from '../lib/allures';
import { passage, planche, vignette, type Emplacement, type Look } from '../lib/compagnon';
import { ASSISE, AXE, BATTEMENT, FOULEE, HAUTEUR, LARGEUR, RECUL, SEMELLE, TEMPS_FETE, TOUPIE, type Pose } from '../lib/grille';
import { combine, type Squelette } from '../lib/renard';

export type Allure = 'repos' | 'course' | 'victoire' | 'defaite';

/** Ce qu'il fait au temps `s` ; `u` : depuis qu'il a pris cette allure */
function poseDe(a: Allure, s: number, u: number, qui: Look['compagnon']): Pose {
  if (a === 'course') return { type: 'court', f: Math.floor((s / 0.042) * cadence(qui)) % FOULEE, a: 1 };
  const i = Math.floor(s * 8), respire = (periode: number) => Math.round((1 - Math.cos((s / periode) * Math.PI * 2)) * 2) / 4;
  const queue = (parSeconde: number) => Math.floor(s * parSeconde * BATTEMENT) % BATTEMENT;
  if (a === 'defaite') return { type: 'pose', tete: Math.max(0, Math.round((1 - u / 0.5) * 32) / 16), regard: 'pleure', queue: 6, souffle: u > 0.6 ? respire(1.1) : 0, oreille: false };
  if (a === 'victoire') {
    // sa fête à lui (`allures.ts`), puis il savoure ; et il recommence
    const fete = (dureeFete(qui) * TEMPS_FETE) / 1000;
    if (fete) {
      const v = u % (fete + 3);
      if (v < fete) return { type: 'fete', f: Math.floor((v * 1000) / TEMPS_FETE) };
      if (v < fete + 0.44) return { type: 'assoit', f: Math.min(ASSISE - 1, Math.floor((0.25 + (0.75 * (v - fete)) / 0.44) * ASSISE)), regard: 'rit' };
      const clin = v > fete + 1.2 && v < fete + 1.5;
      return { type: 'pose', tete: 2, regard: clin ? 'clin' : 'rit', queue: queue(1.5), souffle: respire(0.9), oreille: clin };
    }
    // le renard : deux tours après sa queue, puis il savoure ; et il recommence
    const v = u % 5.2;
    if (v < 0.13 || (v >= 0.98 && v < 1.04)) return { type: 'ramasse' };
    if (v < 0.98) return { type: 'toupie', f: (2 + Math.floor(((v - 0.13) / 0.425) * TOUPIE)) % TOUPIE };
    if (v < 1.48) return { type: 'assoit', f: Math.min(ASSISE - 1, Math.floor((0.25 + (0.75 * (v - 1.04)) / 0.44) * ASSISE)), regard: 'rit' };
    const clin = v > 2.4 && v < 2.7;
    return { type: 'pose', tete: 2, regard: clin ? 'clin' : 'rit', queue: queue(1.5), souffle: respire(0.9), oreille: clin };
  }
  // toutes les dix secondes, sa manie
  const m = Math.floor(u * 8) % 80;
  if (m >= 24 && m < 24 + MANIE) return { type: 'manie', f: m - 24 };
  return { type: 'pose', tete: 2, regard: i % 29 === 7 || i % 67 === 3 ? 'ferme' : 'ouvert', queue: queue(0.33), souffle: respire(2.8), oreille: i % 47 < 2 };
}

const FONDU_S = 0.17;
/** Place laissée autour de lui pour bondir et voler, reprise sur les marges */
const CIEL = 32;
const BORD = 12;

/** Le compagnon habillé, animé sur place ; `zoom` : pixels d'écran par pixel dessiné. */
export function Portrait({ look, allure = 'repos', zoom = 2 }: { look: Look; allure?: Allure; zoom?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const montre = useRef<Squelette | null>(null);
  const depuis = useRef({ allure, s: 0 });
  useEffect(() => {
    const c = ref.current!.getContext('2d')!;
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let ecart: Squelette | null = null, change = 0, action = montre.current ? '' : '-';
    const dessine = (s: number) => {
      const court = allure === 'course';
      if (depuis.current.allure !== allure || !depuis.current.s) depuis.current = { allure, s };
      const pose = poseDe(allure, s, s - depuis.current.s, look.compagnon), q = squelette(pose, look.compagnon);
      // d'une allure à l'autre, comme dans le décor : l'écart fond, rien ne saute
      if (q && montre.current && action !== pose.type && action !== '-') {
        ecart = combine(montre.current, q, (a, b) => a - b);
        change = s;
      }
      action = pose.type;
      const u = (s - change) / FONDU_S, reste = 1 - u * u * u * (10 - 15 * u + 6 * u * u);
      const vu = q && ecart && u < 1 && !calme ? combine(q, ecart, (a, b) => a + b * reste) : null;
      montre.current = vu ?? q;
      // de longues queues au vent : il s'avance un peu, pour tenir dans le cadre
      const m = montre.current, monte = Math.round(m?.haut ?? 0), dessin = RECUL + Math.round((m?.cote ?? 0) + (m?.onde[0] ?? 0) * 1.7), sol = SEMELLE + CIEL;
      const x = Math.round(AXE + dessin + (m?.jeu[0] ?? 0)), haut = Math.round(monte - (m?.jeu[1] ?? 0));
      const o = Math.min(16, Math.round(haut * 0.4)), ici = sol - Math.round(haut * 0.7);
      c.clearRect(0, 0, LARGEUR + BORD, HAUTEUR + CIEL);
      dessineEffet(c, look.effet, x, ici, s, court, 'fond');
      c.fillStyle = '#0a0a1455';
      c.fillRect(x - 24 + o, sol, 46 - 2 * o, 2);
      c.drawImage(vu ? passage(vu, pose, look) : planche(pose, look), dessin - RECUL, CIEL - monte);
      dessineEffet(c, look.effet, x, ici, s, court, 'devant');
    };
    if (calme) {
      depuis.current = { allure, s: 1 };
      return dessine(allure === 'victoire' ? 4.4 : 2.4);
    }
    dessine(performance.now() / 1000);
    const id = window.setInterval(() => dessine(performance.now() / 1000), 1000 / 30);
    return () => clearInterval(id);
  }, [look, allure]);
  return <canvas ref={ref} width={LARGEUR + BORD} height={HAUTEUR + CIEL} className="pixels" style={{ width: (LARGEUR + BORD) * zoom, height: (HAUTEUR + CIEL) * zoom, margin: `${-CIEL * zoom}px ${-BORD * zoom}px 0 ${-RECUL * zoom}px`, maxWidth: `calc(100% + ${(RECUL + BORD) * zoom}px)`, pointerEvents: 'none' }} aria-hidden />;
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
