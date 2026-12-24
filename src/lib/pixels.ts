/**
 * Dessin en gros pixels pour les épreuves à main levée (Ratiole, Tracé). Rien
 * ici ne sert au calcul : l'aire d'une coupe et la précision d'un tracé se
 * mesurent toujours sur la géométrie exacte, seul le rendu passe par la grille.
 */
export type Point = [number, number];

/** Côté d'un pixel, en unités du viewBox. */
export const PAS = 2;

type Masque = { l: number; h: number; m: Uint8Array };

/** Remplit une forme multi-contours (règle pair-impair) au centre des pixels. */
function remplit(contours: Point[][], largeur: number, hauteur: number): Masque {
  const l = Math.ceil(largeur / PAS);
  const h = Math.ceil(hauteur / PAS);
  const m = new Uint8Array(l * h);
  for (let y = 0; y < h; y++) {
    const cy = (y + 0.5) * PAS;
    const xs: number[] = [];
    for (const c of contours) {
      if (c.length < 3) continue;
      for (let i = 0; i < c.length; i++) {
        const [x1, y1] = c[i];
        const [x2, y2] = c[(i + 1) % c.length];
        if (y1 <= cy !== y2 <= cy) xs.push(x1 + ((cy - y1) / (y2 - y1)) * (x2 - x1));
      }
    }
    xs.sort((a, b) => a - b);
    for (let k = 0; k + 1 < xs.length; k += 2) {
      const a = Math.max(0, Math.ceil(xs[k] / PAS - 0.5));
      const b = Math.min(l - 1, Math.ceil(xs[k + 1] / PAS - 0.5) - 1);
      for (let x = a; x <= b; x++) m[y * l + x] = 1;
    }
  }
  return { l, h, m };
}

function chemin(l: number, h: number, garde: (x: number, y: number) => boolean): string {
  let d = '';
  for (let y = 0; y < h; y++) {
    let debut = -1;
    for (let x = 0; x <= l; x++) {
      const plein = x < l && garde(x, y);
      if (plein && debut < 0) debut = x;
      if (!plein && debut >= 0) {
        d += `M${debut * PAS} ${y * PAS}h${(x - debut) * PAS}v${PAS}h${(debut - x) * PAS}z`;
        debut = -1;
      }
    }
  }
  return d;
}

/** Une forme pleine : contour d'encre, corps, arête éclairée, arête dans l'ombre. */
export function formePixel(contours: Point[][], largeur: number, hauteur: number) {
  const { l, h, m } = remplit(contours, largeur, hauteur);
  const p = (x: number, y: number) => x >= 0 && y >= 0 && x < l && y < h && m[y * l + x] === 1;
  const E = 2; // épaisseur des arêtes, en pixels
  const bas = (x: number, y: number) => p(x, y) && !p(x, y + E);
  return {
    encre: chemin(l, h, (x, y) => !p(x, y) && (p(x - 1, y) || p(x + 1, y) || p(x, y - 1) || p(x, y + 1))),
    corps: chemin(l, h, p),
    clair: chemin(l, h, (x, y) => p(x, y) && !p(x, y - 1) && !bas(x, y)),
    ombre: chemin(l, h, bas),
  };
}

/** Une ligne brisée en pixels ; `tirets` = longueur d'un tiret et d'un vide. */
export function traitPixel(pts: Point[], epaisseur = 2, tirets = 0): string {
  const vus = new Set<string>();
  let d = '';
  let pas = 0;
  const cote = epaisseur * PAS;
  for (let i = 1; i < pts.length; i++) {
    const [x1, y1] = pts[i - 1];
    const [x2, y2] = pts[i];
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1)) / PAS));
    for (let k = 0; k <= n; k++) {
      const x = Math.round((x1 + ((x2 - x1) * k) / n - cote / 2) / PAS) * PAS;
      const y = Math.round((y1 + ((y2 - y1) * k) / n - cote / 2) / PAS) * PAS;
      const cle = `${x},${y}`;
      if (vus.has(cle)) continue;
      vus.add(cle);
      if (tirets && Math.floor(pas++ / tirets) % 2) continue;
      d += `M${x} ${y}h${cote}v${cote}h${-cote}z`;
    }
  }
  return d;
}
