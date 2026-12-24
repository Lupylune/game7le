import { couleurRole, sprite, type NomSprite } from '../lib/sprites';

/**
 * Un sprite en SVG net. La teinte se surcharge en CSS par `--sp` (une case
 * fautive repeint son symbole en rouge sans toucher au composant).
 */
export default function Sprite({
  nom,
  teinte,
  second,
  size,
}: {
  nom: NomSprite;
  teinte: string;
  second?: string;
  size?: number;
}) {
  const { l, h } = sprite(nom);
  const c = Math.max(l, h) + 2; // boîte carrée, dessin centré
  return (
    <svg
      viewBox={`${(l - c) / 2} ${(h - c) / 2} ${c} ${c}`}
      width={size ?? '1em'}
      height={size ?? '1em'}
      shapeRendering="crispEdges"
      aria-hidden
      className="sym sprite"
    >
      <Traces nom={nom} teinte={teinte} second={second} />
    </svg>
  );
}

/** Les tracés seuls, à poser dans un SVG existant (plateau de Ricochet). */
export function Traces({ nom, teinte, second }: { nom: NomSprite; teinte: string; second?: string }) {
  return sprite(nom).traces.map((t) => (
    <path key={t.role} d={t.d} style={{ fill: couleurRole(t.role, `var(--sp, ${teinte})`, second) }} />
  ));
}
