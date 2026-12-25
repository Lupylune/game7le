import { useEffect, useRef, useState } from 'react';
import type { PointDensite, PointJour, Tranche } from '../lib/statsGlobales';
import { formatDateCourte } from '../lib/stats';
import { formatMs } from '../lib/time';
import { dit } from '../lib/langue';

/**
 * Graphes de la page Statistiques, en SVG inline (aucune dépendance).
 *
 * Conventions communes, tenues d'un graphe à l'autre :
 * - le bleu (`--chart-com`) est toujours la communauté, le terracotta
 *   (`--chart-moi`) toujours vous — jamais l'inverse, jamais une couleur par
 *   rang (une même entité garde sa teinte quel que soit le tri) ;
 * - marques fines : traits de 2 px, points de r=4 cerclés de 2 px de fond pour
 *   rester lisibles quand ils se croisent, barres d'au plus 24 px séparées par
 *   2 px de fond (jamais de contour autour d'une marque) ;
 * - grille et axes en filets pleins de 1 px, couleur `--border`, jamais en
 *   pointillés ; les valeurs sont portées par l'axe, les étiquettes directes
 *   restent rares (extrêmes et repères seulement) ;
 * - le survol (souris) et les flèches ←/→ (clavier) donnent le même détail, et
 *   chaque graphe est doublé d'un tableau dépliable : l'infobulle n'est jamais
 *   le seul chemin vers un chiffre.
 *
 * Les deux teintes sont validées (bandes de clarté, plancher de chroma,
 * séparation protanope/deutéranope ΔE ≥ 15, contraste ≥ 3:1 sur la surface des
 * cartes) dans les thèmes clair et sombre — voir les tokens dans `styles.css`.
 */

/**
 * Géométrie du dessin. Le SVG s'étire à la largeur disponible, donc son
 * `viewBox` fixe l'échelle du texte : au-dessus de 640 px on dessine large
 * (720 unités ≈ 1 unité par pixel), en dessous on resserre le cadre pour que
 * les graduations gardent leur taille apparente au lieu de rétrécir avec lui.
 */
/**
 * Géométrie du graphe. `etiqFin` réserve à droite la place des étiquettes
 * directes de fin de série : posées dans la marge plutôt que dans l'aire de
 * tracé, elles ne peuvent plus croiser la courbe ni buter contre le bord.
 */
function dimensions(compact: boolean, etiqFin = false) {
  const W = compact ? 400 : 720;
  const H = compact ? 230 : 250;
  const droite = etiqFin ? (compact ? 40 : 50) : compact ? 12 : 16;
  const M = compact
    ? { haut: 12, droite, bas: 30, gauche: 42 }
    : { haut: 14, droite, bas: 36, gauche: 54 };
  return { W, H, M, PW: W - M.gauche - M.droite, PH: H - M.haut - M.bas };
}

/** Vrai sur petit écran (même seuil que le CSS), réactif au redimensionnement. */
function useCompact(): boolean {
  const requete = '(max-width: 640px)';
  const [compact, setCompact] = useState(() => window.matchMedia(requete).matches);
  useEffect(() => {
    const mq = window.matchMedia(requete);
    const maj = () => setCompact(mq.matches);
    mq.addEventListener('change', maj);
    return () => mq.removeEventListener('change', maj);
  }, []);
  return compact;
}

/** Graduations rondes de 0 à `max` (axe des effectifs). */
function graduations(max: number, cible = 4): number[] {
  if (max <= 0) return [0];
  const brut = max / cible;
  const mag = Math.pow(10, Math.floor(Math.log10(brut)));
  const pas = [1, 2, 5, 10].map((m) => m * mag).find((p) => p >= brut) ?? mag * 10;
  const out: number[] = [];
  for (let v = 0; v <= max + pas / 2; v += pas) out.push(v);
  return out;
}

/**
 * Paliers de durée que l'œil lit comme des durées, pour un axe de temps :
 * `graduations` raisonne en pas décimaux et sortait des repères du genre 8:20
 * (500 s), qu'on ne rattache à rien. Le dernier palier dépasse toujours le
 * maximum, sinon la courbe sortirait par le haut du cadre.
 */
const PAS_TEMPS_MS = [5, 10, 15, 30, 60, 120, 300, 600, 900, 1800, 3600].map((s) => s * 1000);
function graduationsTemps(maxMs: number, cible = 4): number[] {
  if (maxMs <= 0) return [0];
  const brut = maxMs / cible;
  const pas = PAS_TEMPS_MS.find((p) => p >= brut) ?? PAS_TEMPS_MS[PAS_TEMPS_MS.length - 1];
  const out: number[] = [];
  for (let v = 0; v <= maxMs; v += pas) out.push(v);
  if (out[out.length - 1] < maxMs) out.push(out[out.length - 1] + pas);
  return out;
}

/** Temps compact pour un axe : `7:30` (m:ss), sans centièmes. */
function axeTemps(ms: number): string {
  const totalS = Math.round(ms / 1000);
  return `${Math.floor(totalS / 60)}:${String(totalS % 60).padStart(2, '0')}`;
}

/** Jour au format court `6/8`, pour l'axe des dates. */
function axeJour(date: string): string {
  const [, m, d] = date.split('-');
  return `${Number(d)}/${Number(m)}`;
}

/** Indices régulièrement espacés (au plus `max`), pour n'étiqueter qu'une partie de l'axe. */
function indicesEtiquettes(n: number, max: number): Set<number> {
  if (n <= max) return new Set(Array.from({ length: n }, (_, i) => i));
  const pas = Math.ceil(n / max);
  const out: number[] = [];
  for (let i = 0; i < n; i += pas) out.push(i);
  // Le dernier point est toujours étiqueté ; si l'avant-dernière étiquette
  // tombe trop près, elle cède la place plutôt que de se coller à elle.
  if (out[out.length - 1] !== n - 1) {
    if (n - 1 - out[out.length - 1] < pas / 2) out.pop();
    out.push(n - 1);
  }
  return new Set(out);
}

function Grille({
  ys,
  format,
  d,
}: {
  ys: { v: number; y: number }[];
  format: (v: number) => string;
  d: ReturnType<typeof dimensions>;
}) {
  return (
    <g>
      {ys.map(({ v, y }) => (
        <g key={v}>
          <line x1={d.M.gauche} x2={d.W - d.M.droite} y1={y} y2={y} className="g-grille" />
          <text x={d.M.gauche - 8} y={y + 4} className="g-tick" textAnchor="end">
            {format(v)}
          </text>
        </g>
      ))}
    </g>
  );
}

/** Tableau de secours d'un graphe : tout chiffre reste atteignable sans survol. */
function VueTableau({
  entetes,
  lignes,
}: {
  entetes: string[];
  lignes: (string | number)[][];
}) {
  return (
    <details className="g-donnees">
      <summary>{dit('Voir les données', 'See the data')}</summary>
      <div className="table-scroll">
        <table className="stats-table">
          <thead>
            <tr>
              {entetes.map((e) => (
                <th key={e}>{e}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {lignes.map((l, i) => (
              <tr key={i}>
                {l.map((c, j) => (j === 0 ? <th key={j}>{c}</th> : <td key={j}>{c}</td>))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}

/**
 * Distribution des temps de run, en courbe continue (densité lissée) plutôt
 * qu'en barres : la forme de la population se lit d'un coup d'œil et les
 * repères — médiane, votre moyenne — se posent n'importe où sur l'axe, pas
 * seulement au bord d'une tranche.
 *
 * Une seule série (la communauté), donc pas de légende : le titre dit ce qui est
 * tracé. Le lissage ne remplace pas les données brutes — l'infobulle et le
 * tableau donnent toujours les effectifs réels par tranche.
 */
export function CourbeDistribution({
  tranches,
  courbe,
  pas,
  debordement,
  borne,
  medianeMs,
  moiMs,
  moiPercentileP,
  pseudo,
}: {
  tranches: Tranche[];
  courbe: PointDensite[];
  pas: number;
  /** Runs au-delà du domaine affiché (queue tronquée) — annoncés, pas masqués. */
  debordement: number;
  borne: number;
  medianeMs: number;
  moiMs: number | null;
  moiPercentileP: number | null;
  pseudo: string;
}) {
  const [actif, setActif] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const compact = useCompact();
  const d = dimensions(compact);
  const { W, H, M, PW, PH } = d;
  if (tranches.length === 0 || courbe.length === 0) return null;

  // L'axe vertical est gradué en effectifs : la courbe est mise à l'échelle des
  // tranches (« runs par tranche »), donc les deux se lisent ensemble.
  const maxN = Math.max(...tranches.map((t) => t.n), ...courbe.map((c) => c.n));
  const ticks = graduations(maxN);
  const hautTick = ticks[ticks.length - 1];
  const y = (v: number) => M.haut + PH - (v / hautTick) * PH;
  const debut = courbe[0].ms;
  const fin = courbe[courbe.length - 1].ms;
  const x = (ms: number) =>
    M.gauche + ((Math.min(fin, Math.max(debut, ms)) - debut) / (fin - debut)) * PW;
  const moiAvant = moiMs != null && moiMs < medianeMs;

  const ligne = courbe
    .map((c, i) => `${i === 0 ? 'M' : 'L'}${x(c.ms).toFixed(1)} ${y(c.n).toFixed(1)}`)
    .join(' ');
  // L'aire est le même tracé refermé sur la ligne de base : un lavis, pas un bloc
  const aire = `${ligne} L${x(fin).toFixed(1)} ${M.haut + PH} L${x(debut).toFixed(1)} ${M.haut + PH} Z`;

  // Le pointeur (et les flèches du clavier) accrochent une tranche : c'est
  // l'unité dans laquelle les effectifs sont réels.
  const survol = (e: React.PointerEvent) => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const ms = debut + ((px - M.gauche) / PW) * (fin - debut);
    const i = tranches.findIndex((t) => ms >= t.debut && ms < t.fin);
    setActif(i >= 0 ? i : null);
  };

  const clavier = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    setActif((a) => {
      const base = a ?? 0;
      return Math.max(0, Math.min(tranches.length - 1, base + (e.key === 'ArrowRight' ? 1 : -1)));
    });
  };

  const t = actif != null ? tranches[actif] : null;
  // Effectif complet : les tranches n'en couvrent qu'une partie quand le domaine
  // est tronqué, alors que la courbe est estimée sur tout l'échantillon — et un
  // pourcentage se lit par rapport au total, pas au sous-ensemble affiché.
  const total = tranches.reduce((s, tr) => s + tr.n, 0) + debordement;
  const etiquettes = indicesEtiquettes(tranches.length, compact ? 5 : 8);

  return (
    <figure className="graphe">
      <figcaption>
        <span className="g-titre">{dit('Distribution des temps de run', 'Distribution of run times')}</span>
        <span className="g-sous">
          {dit('Courbe lissée des ', 'Smoothed curve of ')}{total}{dit(' runs — hauteur = nombre de runs par tranche de ', ' runs — height = number of runs per slice of ')}{axeTemps(pas)}{dit('. Repères : médiane de la communauté', '. Markers: community median')}{moiMs != null && <>{dit(' et votre moyenne', ' and your average')}</>}.
          {debordement > 0 && (
            <>
              {' '}
              {dit(
                `L'axe s'arrête à ${axeTemps(borne)} : ${debordement} run${debordement > 1 ? 's plus lents ne sont pas représentés' : " plus lent n'est pas représenté"}.`,
                `The axis stops at ${axeTemps(borne)}: ${debordement} slower run${debordement > 1 ? 's are' : ' is'} not shown.`,
              )}
            </>
          )}
        </span>
      </figcaption>
      <div className="g-cadre">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="g-svg"
          tabIndex={0}
          role="img"
          aria-label={dit(`Distribution des temps de run : ${tranches
            .filter((tr) => tr.n > 0)
            .map((tr) => dit(`${tr.n} runs entre ${axeTemps(tr.debut)} et ${axeTemps(tr.fin)}`, `${tr.n} runs between ${axeTemps(tr.debut)} and ${axeTemps(tr.fin)}`))
            .join(', ')}. Flèches gauche et droite pour parcourir les tranches.`, `Distribution of run times: ${tranches
            .filter((tr) => tr.n > 0)
            .map((tr) => dit(`${tr.n} runs entre ${axeTemps(tr.debut)} et ${axeTemps(tr.fin)}`, `${tr.n} runs between ${axeTemps(tr.debut)} and ${axeTemps(tr.fin)}`))
            .join(', ')}. Left and right arrows to browse the slices.`)}
          onPointerMove={survol}
          onPointerLeave={() => setActif(null)}
          onKeyDown={clavier}
        >
          <Grille ys={ticks.map((v) => ({ v, y: y(v) }))} format={(v) => String(Math.round(v))} d={d} />
          {/* Bande de la tranche survolée : la marque répond au pointeur */}
          {t && (
            <rect
              x={x(t.debut)}
              y={M.haut}
              width={Math.max(1, x(t.fin) - x(t.debut))}
              height={PH}
              className="g-bande"
            />
          )}
          <path d={aire} className="g-aire" />
          <path d={ligne} className="g-ligne com" fill="none" />
          {/* Repères : médiane (encre discrète) et votre moyenne (votre teinte).
              Les deux étiquettes partent de part et d'autre de leur trait pour ne
              pas se chevaucher quand les repères sont proches, et se posent en bas
              du cadre — là où la courbe culmine, la place est libre, et
              l'infobulle (ancrée en haut) ne les masque pas. */}
          <line
            x1={x(medianeMs)}
            x2={x(medianeMs)}
            y1={M.haut}
            y2={M.haut + PH}
            className="g-repere"
          />
          <text
            x={x(medianeMs) + (moiAvant ? 5 : -5)}
            y={M.haut + PH - 6}
            className="g-tick g-etiq"
            textAnchor={moiAvant ? 'start' : 'end'}
          >
            {dit('médiane', 'median')}
          </text>
          {moiMs != null && (
            <>
              <line
                x1={x(moiMs)}
                x2={x(moiMs)}
                y1={M.haut}
                y2={M.haut + PH}
                className="g-repere moi"
              />
              <text
                x={x(moiMs) + (moiAvant ? -5 : 5)}
                y={M.haut + PH - 6}
                className="g-tick moi g-etiq"
                textAnchor={moiAvant ? 'end' : 'start'}
              >
                {dit('vous', 'you')}
              </text>
            </>
          )}
          <line
            x1={M.gauche}
            x2={W - M.droite}
            y1={M.haut + PH}
            y2={M.haut + PH}
            className="g-axe"
          />
          {tranches.map((tr, i) =>
            etiquettes.has(i) ? (
              <text
                key={tr.debut}
                x={x(tr.debut)}
                y={M.haut + PH + 18}
                className="g-tick"
                textAnchor="middle"
              >
                {axeTemps(tr.debut)}
              </text>
            ) : null,
          )}
          {/* Sur petit écran, la place manque sous l'axe : le sous-titre dit
              déjà ce que porte l'abscisse. */}
          {!compact && (
            <text x={W - M.droite} y={H - 4} className="g-axe-nom" textAnchor="end">
              {dit('temps du run →', 'run time →')}
            </text>
          )}
        </svg>
        {t && (
          <div
            className="g-bulle"
            style={{ left: `${((x(t.debut) + x(t.fin)) / 2 / W) * 100}%` }}
            role="status"
          >
            <strong>
              {t.n} run{t.n > 1 ? 's' : ''}
            </strong>
            <span>
              {axeTemps(t.debut)} → {axeTemps(t.fin)} · {Math.round((t.n / total) * 100)}{dit(' %', '%')}
            </span>
          </div>
        )}
      </div>
      <VueTableau
        entetes={[dit('Tranche', 'Slice'), dit('Runs', 'Runs')]}
        lignes={tranches.map((tr) => [`${axeTemps(tr.debut)} → ${axeTemps(tr.fin)}`, tr.n])}
      />
      <p className="g-note">
        {dit('Médiane de la communauté ', 'Community median ')}{formatMs(medianeMs)}
        {moiMs != null && (
          <>
            {' · '}{dit('votre moyenne ', 'your average ')}{formatMs(moiMs)} ({pseudo})
            {moiPercentileP != null && <>{dit(' — plus rapide que ', ' — faster than ')}{moiPercentileP}{dit(' % des runs', ' % of runs')}</>}
          </>
        )}
        .
      </p>
    </figure>
  );
}

/**
 * Courbe jour après jour : la communauté et, en surimpression, vos temps.
 * Deux séries ⇒ légende toujours présente, doublée d'étiquettes directes au
 * dernier point (l'identité ne repose donc jamais sur la couleur seule).
 */
export function CourbeJours({
  points,
  titre,
  sousTitre,
  pseudo,
}: {
  points: PointJour[];
  titre: string;
  sousTitre: string;
  pseudo: string;
}) {
  const [actif, setActif] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const compact = useCompact();
  const d = dimensions(compact, true);
  const { W, H, M, PW, PH } = d;
  if (points.length === 0) return null;

  const aMoi = points.some((p) => p.moiMs != null);
  const valeurs = [...points.map((p) => p.ms), ...points.flatMap((p) => (p.moiMs != null ? [p.moiMs] : []))];
  const maxV = Math.max(...valeurs);
  const ticks = graduationsTemps(maxV, 4);
  const hautTick = ticks[ticks.length - 1];
  const y = (v: number) => M.haut + PH - (v / hautTick) * PH;
  const x = (i: number) =>
    points.length === 1 ? M.gauche + PW / 2 : M.gauche + (i / (points.length - 1)) * PW;
  const etiquettes = indicesEtiquettes(points.length, compact ? 5 : 8);
  const chemin = (get: (p: PointJour) => number | null) => {
    const segments: string[] = [];
    let ouvert = false;
    points.forEach((p, i) => {
      const v = get(p);
      if (v == null) {
        ouvert = false;
        return;
      }
      segments.push(`${ouvert ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`);
      ouvert = true;
    });
    return segments.join(' ');
  };
  // Marqueurs dès que l'écart horizontal entre deux jours laisse la place à un
  // point cerné (r=4 + 2px d'anneau de chaque côté). Un seuil sur le nombre de
  // jours se périmait : à 42 jours d'historique la courbe perdait ses points
  // alors qu'ils tenaient encore largement.
  const pitch = points.length > 1 ? PW / (points.length - 1) : PW;
  const marqueurs = pitch >= 12;
  const dernierMoi = aMoi ? points.reduce((acc, p, i) => (p.moiMs != null ? i : acc), -1) : -1;
  // Étiquettes de fin : posées dans la marge de droite, à hauteur du dernier
  // point de leur série. L'ancien placement (au-dessus du point, dans l'aire de
  // tracé) tombait sur la courbe dès que la série montait en fin de période, et
  // butait contre le bord droit.
  const memeFin = dernierMoi === points.length - 1;
  const etiqCom = { x: x(points.length - 1) + 6, y: y(points[points.length - 1].ms) + 4 };
  const etiqMoi = memeFin ? { x: etiqCom.x, y: y(points[dernierMoi].moiMs!) + 4 } : null;
  // Deux étiquettes à la même hauteur : on les écarte de part et d'autre.
  if (etiqMoi && Math.abs(etiqCom.y - etiqMoi.y) < 14) {
    const comHaut = etiqCom.y <= etiqMoi.y;
    etiqCom.y += comHaut ? -7 : 7;
    etiqMoi.y += comHaut ? 7 : -7;
  }
  // Une série « vous » qui ne va pas jusqu'au bout n'a pas d'étiquette : la
  // poser en pleine aire de tracé recréerait le chevauchement qu'on corrige.
  // La légende, l'infobulle et le tableau portent déjà la valeur.
  const afficheEtiqMoi = etiqMoi != null;

  const bouge = (e: React.PointerEvent) => {
    const svg = svgRef.current;
    if (!svg) return;
    const r = svg.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    // Le viseur accroche le point le plus proche : on vise un jour, pas un pixel
    let best = 0;
    let d = Infinity;
    points.forEach((_, i) => {
      const dd = Math.abs(x(i) - px);
      if (dd < d) {
        d = dd;
        best = i;
      }
    });
    setActif(best);
  };

  const clavier = (e: React.KeyboardEvent) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    setActif((a) => {
      const base = a ?? 0;
      return Math.max(0, Math.min(points.length - 1, base + (e.key === 'ArrowRight' ? 1 : -1)));
    });
  };

  const p = actif != null ? points[actif] : null;

  return (
    <figure className="graphe">
      <figcaption>
        <span className="g-titre">{titre}</span>
        <span className="g-sous">{sousTitre}</span>
      </figcaption>
      <div className="g-legende">
        <span className="g-cle">
          <svg viewBox="0 0 16 8" width="16" height="8" aria-hidden>
            <line x1="1" y1="4" x2="15" y2="4" className="g-ligne com" />
          </svg>
          {dit('Communauté', 'Community')}
        </span>
        {aMoi && (
          <span className="g-cle">
            <svg viewBox="0 0 16 8" width="16" height="8" aria-hidden>
              <line x1="1" y1="4" x2="15" y2="4" className="g-ligne moi" />
            </svg>
            {pseudo}
          </span>
        )}
      </div>
      <div className="g-cadre">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${W} ${H}`}
          className="g-svg"
          tabIndex={0}
          role="img"
          aria-label={dit(`${titre} — ${points.length} jours, de ${axeTemps(
            Math.min(...points.map((q) => q.ms)),
          )} à ${axeTemps(Math.max(...points.map((q) => q.ms)))} côté communauté. Flèches gauche et droite pour parcourir les jours.`, `${titre} — ${points.length} days, from ${axeTemps(
            Math.min(...points.map((q) => q.ms)),
          )} to ${axeTemps(Math.max(...points.map((q) => q.ms)))} for the community. Left and right arrows to browse the days.`)}
          onPointerMove={bouge}
          onPointerLeave={() => setActif(null)}
          onKeyDown={clavier}
        >
          <Grille ys={ticks.map((v) => ({ v, y: y(v) }))} format={axeTemps} d={d} />
          {actif != null && (
            <line
              x1={x(actif)}
              x2={x(actif)}
              y1={M.haut}
              y2={M.haut + PH}
              className="g-viseur"
            />
          )}
          <path d={chemin((q) => q.ms)} className="g-ligne com" fill="none" />
          {aMoi && <path d={chemin((q) => q.moiMs)} className="g-ligne moi" fill="none" />}
          {marqueurs &&
            points.map((q, i) => (
              <circle key={q.date} cx={x(i)} cy={y(q.ms)} r={4} className="g-point com" />
            ))}
          {aMoi &&
            marqueurs &&
            points.map((q, i) =>
              q.moiMs != null ? (
                <circle key={q.date} cx={x(i)} cy={y(q.moiMs)} r={4} className="g-point moi" />
              ) : null,
            )}
          {/* Étiquettes directes : le dernier point de chaque série, rien d'autre —
              l'axe, l'infobulle et le tableau portent les autres valeurs. */}
          <text x={etiqCom.x} y={etiqCom.y} className="g-fin" textAnchor="start">
            {axeTemps(points[points.length - 1].ms)}
          </text>
          {afficheEtiqMoi && (
            <text x={etiqMoi!.x} y={etiqMoi!.y} className="g-fin" textAnchor="start">
              {axeTemps(points[dernierMoi].moiMs!)}
            </text>
          )}
          <line
            x1={M.gauche}
            x2={W - M.droite}
            y1={M.haut + PH}
            y2={M.haut + PH}
            className="g-axe"
          />
          {points.map((q, i) =>
            etiquettes.has(i) ? (
              <text
                key={q.date}
                x={x(i)}
                y={M.haut + PH + 18}
                className="g-tick"
                textAnchor="middle"
              >
                {axeJour(q.date)}
              </text>
            ) : null,
          )}
        </svg>
        {p && (
          <div className="g-bulle" style={{ left: `${(x(actif!) / W) * 100}%` }} role="status">
            <span className="g-bulle-date">{formatDateCourte(p.date)}</span>
            <span className="g-bulle-ligne">
              <strong>{formatMs(p.ms)}</strong>{dit(' communauté (', ' community (')}{p.n})
            </span>
            {p.moiMs != null && (
              <span className="g-bulle-ligne">
                <strong>{formatMs(p.moiMs)}</strong>{dit(' vous', ' you')}
              </span>
            )}
          </div>
        )}
      </div>
      <VueTableau
        entetes={[dit('Jour', 'Day'), dit('Communauté', 'Community'), dit('Mesures', 'Samples'), dit('Vous', 'You')]}
        lignes={points.map((q) => [
          formatDateCourte(q.date),
          formatMs(q.ms),
          q.n,
          q.moiMs != null ? formatMs(q.moiMs) : '—',
        ])}
      />
    </figure>
  );
}
