import { useLayoutEffect, useRef, useState } from 'react';

const lettres = {
  x: 300,
  textAnchor: 'middle' as const,
  style: { fontFamily: "'Pixelify Sans', monospace", fontSize: 140, fontWeight: 700 },
};

/**
 * Logotype « Game7le » en lettres pixel (couleurs : `.logo-*`, styles.css).
 *
 * Centré (par défaut), le mot flotte au milieu d'un cadre de 600 × 190 qui lui
 * laisse de l'air de chaque côté. Aligné à gauche (`centre={false}`), ces
 * marges décaleraient le mot par rapport au texte qui l'accompagne : le cadre
 * est alors recadré sur le mot lui-même (mesuré une fois la police chargée),
 * et `height` devient la hauteur des lettres. Le contour déborde (`overflow`).
 */
export default function Logo({ height = 90, centre = true }: { height?: number; centre?: boolean }) {
  const motRef = useRef<SVGTextElement>(null);
  const [cadre, setCadre] = useState<DOMRect | null>(null);

  useLayoutEffect(() => {
    if (centre) return;
    let vivant = true;
    const mesure = () => {
      const t = motRef.current;
      if (vivant && t) setCadre(t.getBBox());
    };
    mesure();
    // la police d'affichage arrive après le premier rendu : on remesure
    document.fonts?.ready.then(mesure);
    return () => {
      vivant = false;
    };
  }, [centre]);

  const recadre = !centre && cadre && cadre.width > 0;
  return (
    <svg
      viewBox={recadre ? `${cadre.x} ${cadre.y} ${cadre.width} ${cadre.height}` : '0 0 600 190'}
      role="img"
      aria-label="Game7le"
      style={{
        height,
        // Aligné à gauche : largeur à la mesure du dessin, sans marge auto
        ...(centre
          ? { margin: '0 auto' }
          : { width: 'auto', aspectRatio: recadre ? `${cadre.width} / ${cadre.height}` : '600 / 190' }),
        overflow: 'visible',
      }}
    >
      {/* Extrusion en marches de 7 unités (un « pixel » de la fonte à cette
          taille), puis les lettres cernées. Le 7 porte la braise. */}
      <text {...lettres} y="157" className="logo-ombre" aria-hidden>
        Game7le
      </text>
      <text {...lettres} ref={motRef} y="150" className="logo-mot">
        Game<tspan className="logo-sept">7</tspan>le
      </text>
    </svg>
  );
}
