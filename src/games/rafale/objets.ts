/** Les objets des micro-jeux de Rafale, peints avec `lib/matiere`. Tailles en pixels de la scène (320×220). */
import { bruit, dessin, ENCRE, Pate, RAMPES as T, trame, veines, type Rampe } from '../../lib/matiere';

type Pt = [number, number];
const TAU = Math.PI * 2;

export const etoile = (r = 17) =>
  dessin(`etoile${r}`, r * 2 + 6, r * 2 + 6, (p) => {
    const c = r + 3;
    p.peint((x, y) => {
      const [dx, dy] = [x - c, y - c - 1];
      const a = (Math.atan2(dx, -dy) + TAU) % TAU;
      const k = (a / TAU) * 5;
      const f = Math.abs(k - Math.round(k)) * 2; // 0 sur une pointe, 1 dans un creux
      const d = Math.hypot(dx, dy);
      const [phi, creux] = [(f * Math.PI) / 5, r * 0.48];
      const lim = (r * creux * Math.sin(Math.PI / 5)) / (r * Math.sin(phi) + creux * Math.sin(Math.PI / 5 - phi));
      if (d > lim) return null;
      // deux facettes par branche
      const cote = k - Math.round(k) < 0;
      return (cote ? 0.8 : 0.46) + (d < r * 0.2 ? 0.1 : 0) - (dy / r) * 0.16;
    }, T.or, undefined, 0.5);
    p.cerne();
  });

const FLAMMES = [0, 1, 2];
export const flamme = (f: number) =>
  dessin(`flamme${f}`, 26, 36, (p) => {
    const couche = (h: number, l: number, teinte: string, bas: number) => {
      for (let y = 0; y < h; y++) {
        const v = y / h; // 0 en haut
        const w = l * Math.sin(Math.min(1, v * 1.12) ** 1.5 * Math.PI * 0.86) ** 0.8;
        const dx = Math.sin(v * 4 + f * 2.1) * (1 - v) * 4;
        for (let x = -Math.round(w); x <= Math.round(w); x++) p.p(13 + dx + x, bas - h + y, teinte);
      }
    };
    couche(31, 9, '#c0402a', 33);
    couche(27, 7.4, '#ff7a2a', 33);
    couche(20, 5.4, '#ffb04a', 33);
    couche(14, 3.6, '#ffe48a', 32);
    couche(7, 1.8, '#fffbe2', 31);
    p.cerne('#5a1a24');
  });
export const poseFlamme = (t: number, i = 0) => flamme(FLAMMES[Math.floor(t / 110 + i) % 3]);

export const bougie = (h: number) =>
  dessin(`bougie${h}`, 40, h + 14, (p) => {
    p.tube(11, 6, 18, h - 4, T.cire);
    // la cire coulée
    for (const [x, l, y] of [[11, 4, 16], [16, 3, 9], [21, 4, 22], [26, 3, 12]]) p.tube(x, 5, l, y, T.cire.slice(1));
    p.boule(20, 6, 9, 3, T.cire.slice(1));
    p.r(19, 1, 2, 5, '#3a2422');
    p.cerne();
    const b = new Pate(40, h + 14);
    b.boule(20, h + 5, 18, 5, T.cuivre).tube(6, h + 5, 28, 4, T.cuivre).cerne();
    p.pose(b);
  });

export const coffre = () =>
  dessin('coffre', 62, 46, (p) => {
    p.peint((x, y) => {
      const v = (y - 3) / 17;
      const l = 28 - Math.max(0, 1 - v * 2.4) ** 2 * 7;
      if (v < 0 || v > 1 || Math.abs(x - 31) > l) return null;
      return 0.86 - v * 0.42 + veines(x, y * 0.7) - (Math.floor(y) % 6 === 2 ? 0.25 : 0);
    }, T.bois);
    p.bloc(3, 21, 56, 21, T.bois, (x, y) => veines(x, y) - (Math.floor(y) % 7 === 6 ? 0.28 : 0), 0.5);
    for (const x of [8, 47]) {
      p.tube(x, 4, 7, 38, T.or, false, (_a, b) => (b < 12 ? 0.14 : 0));
      for (const y of [10, 26, 37]) p.r(x + 3, y, 2, 2, '#fff3b4');
    }
    p.bloc(3, 19, 56, 4, T.or, undefined, 0.6, 1);
    p.cerne();
    const s = new Pate(62, 46);
    s.bloc(25, 16, 12, 14, T.or, undefined, 0.68).cerne();
    s.r(30, 20, 3, 3, ENCRE);
    s.r(31, 23, 1, 4, ENCRE);
    p.pose(s);
  });

/** Un bout de corde tressée, à tirer verticalement */
export const corde = () =>
  dessin('corde', 8, 220, (p) => {
    p.peint((x, y) => {
      if (x < 1 || x > 7) return null;
      const k = (((y + x * 1.3) % 7) + 7) % 7;
      return (k < 1.2 ? 0.1 : 0.42 + k * 0.08) + (x < 3 ? 0.16 : x > 5.5 ? -0.22 : 0);
    }, ['#5a3522', '#8a6238', '#b58a52', '#d4ae74', '#f7e6c0']);
    for (let y = 0; y < 220; y++) {
      p.p(0, y, ENCRE);
      p.p(7, y, ENCRE);
    }
  });

export const rocher = (n = 0) =>
  dessin(`rocher${n}`, 60, 50, (p) => {
    const [cx, cy] = [30, 25];
    p.peint((x, y) => {
      const a = Math.atan2(y - cy, x - cx);
      const r = 21 + bruit(Math.cos(a) * 2.2 + n * 7 + 5, Math.sin(a) * 2.2 + 5) * 9;
      const [u, v] = [(x - cx) / r, (y - cy) / (r * 0.8)];
      if (u * u + v * v > 1) return null;
      // des facettes : la normale est arrondie par grands pans
      const [i, j] = [Math.round(u * 2.6 + bruit(x * 0.12 + n, y * 0.12) - 0.5) / 2.6, Math.round(v * 2.6 + bruit(x * 0.1, y * 0.14 + n) - 0.5) / 2.6];
      const lum = 0.34 - i * 0.26 - j * 0.42 + (bruit(x * 0.6, y * 0.6) - 0.5) * 0.18;
      const fente = Math.abs(bruit(x * 0.09 + 3, y * 0.09 + n) - 0.5) < 0.018;
      return fente ? 0.02 : lum + 0.12;
    }, T.pierre);
    // la mousse sur le dessus
    p.peint((x, y) => (p.t[Math.floor(y) * 60 + Math.floor(x)] && y < 11 + bruit(x * 0.25 + n, 2) * 8 ? 0.75 - y * 0.02 + (bruit(x * 0.8, y * 0.8) - 0.5) * 0.6 : null), T.vert.slice(1));
    p.cerne();
  });

export const buche = (a: number) =>
  dessin(`buche${a}`, 42, 42, (p) => {
    const angle = (a / 12) * TAU;
    p.boule(21, 21, 19, 19, T.terre, (x, y) => (Math.sin(Math.atan2(y - 21, x - 21) * 9 + angle * 9) > 0.5 ? -0.2 : 0.05));
    p.peint((x, y) => {
      const [dx, dy] = [x - 21, y - 21];
      const d = Math.hypot(dx, dy) + (bruit(x * 0.2, y * 0.2) - 0.5) * 1.6;
      if (d > 15) return null;
      const th = Math.atan2(dy, dx) - angle;
      const rayon = Math.abs(((th % TAU) + TAU) % TAU - 1.2) < 0.09 && d > 3;
      return rayon ? 0.25 : 0.78 - (d % 3.6 < 1.1 ? 0.26 : 0) - (dy / 15) * 0.1;
    }, T.bois);
    p.cerne();
  });

export const champignon = (k: number, R: Rampe, cle: string) => {
  const [l, h] = [Math.round(34 * k), Math.round(32 * k)];
  return dessin(`champ${k}${cle}`, l + 4, h + 6, (p) => {
    const cx = l / 2 + 2;
    const hc = h * 0.56;
    p.peint((x, y) => {
      const v = (y - hc) / (h - hc);
      if (v < -0.2 || v > 1) return null;
      const w = l * (0.13 + 0.07 * v * v);
      const u = (x - cx) / w;
      return Math.abs(u) > 1 ? null : 0.72 - u * 0.3 - (v < 0.25 ? 0.4 : 0) + (bruit(x * 0.7, y * 0.12) - 0.5) * 0.25;
    }, T.cire);
    p.cerne();
    const c = new Pate(l + 4, h + 6);
    // les lamelles, puis le chapeau
    c.peint((x, y) => {
      const [u, v] = [(x - cx) / (l / 2 - 2), (y - hc) / (h * 0.12)];
      return u * u + v * v > 1 ? null : 0.4 - (Math.floor(x + (x - cx) * 0.2) % 3 === 0 ? 0.3 : 0);
    }, T.cire);
    c.peint((x, y) => {
      const [u, v] = [(x - cx) / (l / 2), (y - hc - 1) / (hc - 2)];
      if (v > 0.06 || u * u + v * v > 1) return null;
      return 0.28 + 0.62 * Math.max(0, -u * 0.5 - v * 0.75 + Math.sqrt(1 - Math.min(1, u * u + v * v)) * 0.35);
    }, R);
    for (const [a, b, r] of [[-0.45, -0.4, 0.13], [0.05, -0.72, 0.15], [0.48, -0.36, 0.11], [0.02, -0.26, 0.09], [-0.75, -0.12, 0.07]])
      c.peint((x, y) => {
        const [u, v] = [(x - cx - (a * l) / 2) / (r * l * 0.75), (y - hc - b * hc) / (r * hc * 0.95)];
        return u * u + v * v > 1 ? null : 0.95 - (u + v) * 0.22;
      }, T.cire.slice(1));
    c.cerne();
    p.pose(c);
  });
};

export const pomme = () =>
  dessin('pomme', 34, 38, (p) => {
    p.peint((x, y) => {
      const [u, v] = [(Math.abs(x - 17) - 4) / 11.5, (y - 22) / 13.5];
      const uu = Math.max(0, u);
      if (uu * uu + v * v > 1 || (Math.abs(x - 17) < 4 && y < 11 + (4 - Math.abs(x - 17)) * 0.5)) return null;
      const [nx, ny] = [(x - 17) / 16, v];
      return 0.4 - nx * 0.34 - ny * 0.34 + (Math.hypot(x - 10, y - 17) < 3 ? 0.4 : 0) + (bruit(x * 0.9, y * 0.3) - 0.5) * 0.12;
    }, T.rouge);
    p.trait([[17, 13], [18, 5]], 3, T.bois.slice(1));
    p.peint((x, y) => {
      const [u, v] = [(x - 25) / 7, (y - 6 + (x - 25) * 0.35) / 3.4];
      return u * u + v * v > 1 ? null : Math.abs(v) < 0.22 ? 0.35 : 0.72 - v * 0.2;
    }, T.vert);
    p.cerne();
  });

export const panier = () =>
  dessin('panier', 76, 52, (p) => {
    p.trait(Array.from({ length: 15 }, (_, i): Pt => [38 - Math.cos((i / 14) * Math.PI) * 29, 27 - Math.sin((i / 14) * Math.PI) * 24]), 5, T.bois.slice(1));
    p.cerne();
    const b = new Pate(76, 52);
    b.peint((x, y) => {
      const v = (y - 26) / 22;
      const l = 34 - v * v * 9;
      if (v < 0 || v > 1 || Math.abs(x - 38) > l) return null;
      const [i, j] = [Math.floor(x / 6), Math.floor((y - 26) / 5)];
      const [a, c] = [((x % 6) - 3) / 3, (((y - 26) % 5) - 2.5) / 2.5];
      const dessus = (i + j) % 2 === 0;
      return (dessus ? 0.74 : 0.34) - Math.abs(dessus ? c : a) * 0.24 - ((x - 38) / 34) * 0.2;
    }, T.bois.slice(1));
    b.tube(2, 23, 72, 7, T.bois.slice(1), true, (x) => (Math.floor(x / 5) % 2 ? 0.1 : -0.12));
    b.cerne();
    p.pose(b);
  });

export const ballon = (r: number) =>
  dessin(`ballon${r}`, r * 2 + 6, Math.round(r * 2.4) + 12, (p) => {
    const c = r + 3;
    p.peint((x, y) => {
      const v = (y - c) / (y < c ? r : r * 1.18);
      const u = (x - c) / (r * (v > 0 ? 1 - v * v * 0.12 : 1));
      if (u * u + v * v > 1) return null;
      const reflet = Math.hypot((u + 0.42) / 0.16, (v + 0.45) / 0.26) < 1 ? 0.5 : 0;
      const bas = Math.hypot(u, v) > 0.86 && u > 0.3 ? 0.12 : 0;
      return 0.36 - u * 0.26 - v * 0.34 + reflet + bas;
    }, T.rose);
    const b = Math.round(c + r * 1.18);
    p.poly([[c - 1, b - 2], [c + 1, b - 2], [c + 5, b + 5], [c - 5, b + 5]], T.rose, 0.4);
    p.cerne();
  });

export const pompe = () =>
  dessin('pompe', 60, 80, (p) => {
    p.tube(13, 12, 30, 58, T.rouge);
    for (const y of [12, 62]) p.tube(10, y, 36, 7, T.fer);
    p.bloc(19, 30, 18, 20, T.cire, undefined, 0.7);
    for (let y = 34; y < 47; y += 4) p.r(22, y, 12, 1, '#a82c35');
    p.bloc(4, 70, 48, 7, T.bois, veines);
    p.cerne();
  });
export const poignee = () =>
  dessin('poignee', 56, 48, (p) => {
    p.tube(25, 8, 6, 40, T.fer);
    p.cerne();
    const b = new Pate(56, 48);
    b.tube(3, 2, 50, 9, T.bois, true, veines).cerne();
    p.pose(b);
  });

export const prise = () =>
  dessin('prise', 52, 40, (p) => {
    for (const y of [10, 25]) p.tube(33, y, 18, 5, T.fer, true);
    p.peint((x, y) => {
      const l = x < 14 ? 5 + ((x - 2) / 12) * 11 : 16;
      if (x < 2 || x > 36 || Math.abs(y - 20) > l) return null;
      return 0.62 - ((y - 20) / 16) * 0.42 + (x > 30 ? 0.12 : 0) - (x < 14 && Math.floor(x) % 4 === 0 ? 0.3 : 0);
    }, T.bleu);
    p.cerne();
  });
export const applique = (allume: boolean) =>
  dessin(`applique${allume}`, 66, 78, (p) => {
    p.bloc(3, 3, 60, 72, T.cire, undefined, 0.74, 3);
    p.peint((x, y) => {
      const d = Math.hypot(x - 33, y - 39);
      return d > 24 ? null : d > 21 ? 0.35 + (y > 39 ? 0.35 : 0) : 0.62 + ((y - 39) / 24) * 0.16;
    }, T.cire);
    for (const y of [29, 44]) {
      p.r(26, y, 14, 6, ENCRE);
      p.r(26, y + 5, 14, 1, '#d8b890');
    }
    for (const [x, y] of [[10, 10], [56, 10], [10, 68], [56, 68]]) {
      p.boule(x, y, 3, 3, T.fer);
      p.r(x - 2, y, 4, 1, '#33394e');
    }
    p.boule(33, 10, 3.4, 3.4, allume ? ['#2f7346', '#86c05a', '#e8ffb0'] : T.fourrure);
    p.cerne();
  });

/** Une petite gemme taillée */
export const gemme = (n: number) => {
  const R = [T.bleu, T.rose, T.vert, T.violet][n % 4];
  return dessin(`gemme${n % 4}`, 26, 26, (p) => {
    p.poly([[13, 2], [24, 9], [21, 19], [13, 24], [5, 19], [2, 9]], R, (x, y) => (x < 13 ? 0.62 : 0.4) - (y - 13) * 0.02);
    p.poly([[13, 2], [18, 10], [13, 24], [8, 10]], R, (x) => (x < 13 ? 0.86 : 0.6));
    p.poly([[13, 2], [24, 9], [18, 10]], R, 0.72);
    p.poly([[13, 2], [2, 9], [8, 10]], R, 0.98);
    p.r(8, 6, 2, 2, '#ffffff');
    p.cerne();
  });
};

const CHIFFRES = [
  '.###.#...##..###.#.###..##...#.###.', '..#...##....#....#....#....#...###.', '.###.#...#....#...#...#...#...#####',
  '.###.#...#....#..##.....##...#.###.', '...#...##..#.#.#..#.#####...#....#.', '######....####.....#....##...#.###.',
  '.###.#....#....####.#...##...#.###.', '#####....#...#...#...#....#....#...', '.###.#...##...#.###.#...##...#.###.', '.###.#...##...#.####....#....#.###.',
];
function chiffre(p: Pate, v: number, cx: number, cy: number, k: number, teinte: string, fond?: string) {
  const s = String(v);
  [...s].forEach((d, n) =>
    [...CHIFFRES[Number(d)]].forEach((a, i) => {
      if (a !== '#') return;
      const [x, y] = [cx - (s.length * 6 - 1) * k * 0.5 + (n * 6 + (i % 5)) * k, cy - 3.5 * k + Math.floor(i / 5) * k];
      if (fond) p.r(x + 1, y + 1, k, k, fond);
      p.r(x, y, k, k, teinte);
    }),
  );
}
type Etat = 'neutre' | 'bon' | 'faux';
export const plaque = (v: number, etat: Etat, l = 72, h = 54) =>
  dessin(`plaque${v}${etat}${l}`, l + 4, h + 4, (p) => {
    const R = etat === 'bon' ? T.vert : etat === 'faux' ? T.rouge : T.parchemin;
    p.bloc(2, 2, l, h, R, (x, y) => (bruit(x * 0.12, y * 0.12) - 0.5) * 0.3 + (bruit(x * 0.7, y * 0.7) > 0.82 ? -0.12 : 0), etat === 'neutre' ? 0.72 : 0.55, 3);
    for (const [x, y] of [[8, 8], [l - 4, 8], [8, h - 4], [l - 4, h - 4]]) p.boule(x, y, 2.6, 2.6, T.or);
    chiffre(p, v, l / 2 + 2, h / 2 + 2, 5, etat === 'neutre' ? '#4a2420' : '#fff8e0', etat === 'neutre' ? '#f7e6c0' : '#1b1016');
    p.cerne();
  });
export const dalle = (v: number, faite: boolean) =>
  dessin(`dalle${v}${faite}`, 58, 54, (p) => {
    p.peint((x, y) => {
      const r = 3 + bruit(x * 0.3, y * 0.3) * 4;
      if (x < 2 + (y < r ? r - y : 0) || x > 56 - (y < r ? r - y : 0) || y < 2 || y > 51) return null;
      const arete = Math.min(x - 2, y - 2) < 4 ? 0.25 : Math.min(56 - x, 51 - y) < 5 ? -0.3 : 0;
      return 0.56 + arete + (bruit(x * 0.35 + v, y * 0.35) - 0.5) * 0.24 - (Math.abs(bruit(x * 0.08 + v * 5, y * 0.08) - 0.5) < 0.014 ? 0.4 : 0);
    }, faite ? T.vert : T.pierre);
    chiffre(p, v, 29, 26, 4, faite ? '#f4ffd0' : '#fff3c4', '#20212f');
    p.cerne();
  });

export type FormeCle = 'ronde' | 'carree' | 'pointue';
const anneau = (f: FormeCle, x: number, y: number) =>
  f === 'ronde' ? Math.hypot(x, y) : f === 'carree' ? Math.max(Math.abs(x), Math.abs(y)) * 1.08 : (Math.abs(x) + Math.abs(y)) * 0.8;
export const cle = (f: FormeCle, R: Rampe, nom: string) =>
  dessin(`cle${f}${nom}`, 40, 84, (p) => {
    p.tube(17, 28, 7, 50, R);
    for (const [y, l] of [[60, 11], [68, 8], [74, 12]]) p.bloc(23, y, l, 5, R, undefined, 0.6, 1);
    p.tube(14, 31, 13, 5, R, true);
    p.peint((x, y) => {
      const d = anneau(f, x - 20.5, y - 18);
      if (d > 16 || d < 7.5) return null;
      const m = (d - 11.7) / 4.3; // bourrelet
      return 0.5 - m * m * 0.2 - ((x - 20) + (y - 18)) * 0.022 * (m > 0 ? 1 : -0.7);
    }, R);
    p.cerne();
  });
export const cadenas = (f: FormeCle, R: Rampe, nom: string, ouvert: boolean) =>
  dessin(`cadenas${f}${nom}${ouvert}`, 92, 104, (p) => {
    const dy = ouvert ? -8 : 0;
    p.trait([[26, 58], [26, 32 + dy], [30, 21 + dy], [38, 14 + dy], [46, 12 + dy], [54, 14 + dy], [62, 21 + dy], [66, 32 + dy], [66, ouvert ? 40 + dy : 58]], 11, T.fer);
    p.cerne();
    const b = new Pate(92, 104);
    b.bloc(8, 44, 76, 56, R, (x, y) => (bruit(x * 0.04, y * 0.9) - 0.5) * 0.16, 0.56, 4);
    for (const [x, y] of [[15, 51], [77, 51], [15, 93], [77, 93]]) b.boule(x, y, 3.5, 3.5, T.or);
    b.peint((x, y) => {
      const d = anneau(f, x - 46, y - 71);
      return d > 20 ? null : d > 17 ? 0.75 - (y - 71) * 0.02 : d > 13 ? 0.32 : null;
    }, T.or);
    b.peint((x, y) => (anneau(f, x - 46, y - 71) <= 13 ? 0 : null), [ENCRE]);
    b.cerne();
    p.pose(b);
  });

/** Le bouton interdit, son pupitre et ses voyants */
export const pupitre = (appui: boolean, vif: boolean) =>
  dessin(`pupitre${appui}${vif}`, 196, 128, (p) => {
    p.poly([[18, 74], [178, 74], [194, 124], [2, 124]], T.fer, (x, y) => 0.6 - (y - 74) * 0.006 + (bruit(x * 0.4, y * 0.05) - 0.5) * 0.14);
    p.poly([[18, 88], [180, 88], [184, 102], [12, 102]], ['#1b1016', '#f2b83d'], (x, y) => ((((x + y) % 22) + 22) % 22 < 11 ? 1 : 0));
    for (const x of [14, 60, 134, 180]) p.boule(x, 113, 4, 4, x === 60 || x === 134 ? (vif ? ['#a82c35', '#ff7a5a', '#ffe0c0'] : T.rouge.slice(0, 3)) : T.fer);
    p.cerne();
    const b = new Pate(196, 128);
    b.boule(98, 72, 62, 14, T.fer).tube(36, 72, 124, 4, T.fer);
    b.cerne();
    const y0 = appui ? 50 : 30;
    b.tube(50, y0 + 20, 96, 72 - y0 - 20, T.rouge);
    b.boule(98, 72, 48, 9, T.rouge);
    b.peint((x, y) => {
      const [u, v] = [(x - 98) / 48, (y - y0 - 20) / (y < y0 + 20 ? 24 : 9)];
      if (u * u + v * v > 1) return null;
      const reflet = Math.hypot((u + 0.4) / 0.26, (v + 0.5) / 0.2) < 1 ? 0.45 : 0;
      return 0.5 - u * 0.24 - v * 0.24 + reflet + (vif ? 0.12 : 0);
    }, T.rouge);
    b.cerne();
    p.pose(b);
  });

/** Une grande flèche de bois peint ; 0 : droite, puis dans le sens des aiguilles */
export const fleche = (sens: number, R: Rampe, nom: string) =>
  dessin(`fleche${sens}${nom}`, 132, 132, (p) => {
    const base: Pt[] = [[-52, -18], [4, -18], [4, -42], [54, 0], [4, 42], [4, 18], [-52, 18]];
    const tourne = (k: number): Pt[] => base.map(([x, y]) => { for (let i = 0; i < sens; i++) [x, y] = [-y, x]; return [66 + x * k, 66 + y * k]; });
    p.poly(tourne(1.08), T.bois, (x, y) => 0.5 + veines(x, y));
    p.cerne();
    const q = new Pate(132, 132);
    q.poly(tourne(0.88), R, (x, y) => 0.62 - (x + y - 132) * 0.0016 + veines(x, y) * 0.8);
    q.cerne('#4a2420');
    p.pose(q);
    for (const [x, y] of tourne(0.98).filter((_, i) => i === 0 || i === 3 || i === 6)) p.boule(x + (66 - x) * 0.12, y + (66 - y) * 0.12, 2.6, 2.6, T.or);
  });

/* ----- Les bibelots : intrus et ombres ----- */

export const theiere = (R: Rampe = T.bleu, nom = 'b') =>
  dessin(`theiere${nom}`, 60, 46, (p) => {
    p.trait([[14, 20], [6, 20], [4, 28], [8, 35], [16, 36]], 5, R);
    p.trait([[42, 34], [50, 28], [52, 17], [57, 13]], 6, R);
    p.cerne();
    const b = new Pate(60, 46);
    b.boule(29, 28, 18, 14, R, (x, y) => (Math.abs(y - 28) < 2 && Math.floor(x) % 6 < 3 ? 0.3 : 0));
    b.tube(20, 40, 18, 3, R);
    b.boule(29, 15, 10, 4, R).boule(29, 9, 3, 3, T.or);
    b.cerne();
    p.pose(b);
  });
export const poisson = (R: Rampe = T.cuivre, nom = 'c') =>
  dessin(`poisson${nom}`, 60, 40, (p) => {
    p.poly([[14, 20], [2, 6], [5, 20], [2, 34]], R, (x, y) => 0.42 + (Math.floor(y) % 4 === 0 ? 0.25 : 0) - (x - 8) * 0.01);
    p.poly([[24, 9], [34, 2], [42, 9]], R, (x) => 0.45 + (Math.floor(x) % 4 === 0 ? 0.25 : 0));
    p.poly([[26, 30], [32, 37], [37, 30]], R, 0.5);
    p.cerne();
    const b = new Pate(60, 40);
    b.boule(34, 20, 23, 12, R, (x, y) => (x < 43 && (Math.floor(x + (Math.floor(y / 4) % 2) * 3) % 6 === 0) ? -0.14 : 0));
    b.cerne();
    b.boule(48, 16, 3.4, 3.4, T.cire);
    b.r(48, 15, 2, 3, ENCRE);
    b.trait([[43, 12], [42, 20], [43, 27]], 1.4, [R[1]]);
    p.pose(b);
  });
export const botte = () =>
  dessin('botte', 48, 52, (p) => {
    p.poly([[10, 4], [28, 4], [28, 28], [42, 34], [45, 43], [9, 43]], T.terre, (x, y) => 0.6 - (x - 10) * 0.008 - (y - 4) * 0.003 + (bruit(x * 0.2, y * 0.2) - 0.5) * 0.24 + (Math.abs(x - 16) < 2 ? 0.16 : 0));
    p.bloc(8, 3, 22, 8, T.fourrure, (x, y) => (bruit(x * 0.8, y * 0.8) - 0.5) * 0.5, 0.75, 1);
    p.bloc(8, 42, 38, 6, T.bois, undefined, 0.3, 1);
    for (const y of [17, 23, 29]) p.trait([[20, y], [29, y - 1]], 2, T.or);
    p.cerne();
  });
export const gobelet = () =>
  dessin('gobelet', 64, 70, (p) => {
    p.peint((x, y) => {
      const v = (y - 6) / 58;
      const l = 19 + v * 10;
      const u = (x - 32) / l;
      if (v < 0 || v > 1 || Math.abs(u) > 1) return null;
      const bande = (v > 0.12 && v < 0.18) || (v > 0.78 && v < 0.84) ? -0.25 : 0;
      return 0.5 - u * 0.36 + (Math.abs(u + 0.5) < 0.1 ? 0.3 : 0) + (u > 0.82 ? 0.14 : 0) + bande + (bruit(x * 0.05, y * 0.7) - 0.5) * 0.1;
    }, T.cuivre);
    p.boule(32, 6, 19, 4, T.cuivre);
    p.tube(1, 61, 62, 6, T.cuivre, true);
    p.cerne();
  });

export const caisse = () =>
  dessin('caisse', 52, 46, (p) => {
    p.bloc(2, 2, 48, 42, T.bois, (x, y) => veines(x, y) - (Math.floor(y - 2) % 10 === 9 ? 0.3 : 0), 0.5);
    p.poly([[8, 36], [38, 8], [44, 8], [44, 11], [14, 39], [8, 39]], T.bois, (x, y) => 0.68 + veines(x + y, y - x));
    for (const [x, y, l, h] of [[2, 2, 48, 7], [2, 37, 48, 7], [2, 2, 7, 42], [43, 2, 7, 42]]) p.bloc(x, y, l, h, T.bois, l > h ? veines : (a, b) => veines(b, a), 0.64, 1);
    for (const [x, y] of [[5, 5], [46, 5], [5, 40], [46, 40]]) p.r(x, y, 2, 2, '#eef6f6');
    p.cerne();
  });

export const taupe = (touchee: boolean) =>
  dessin(`taupe${touchee}`, 60, 60, (p) => {
    p.peint((x, y) => {
      const v = (y - 6) / 54;
      const l = 21 * Math.min(1, Math.sqrt(Math.max(0, v) * 3.2));
      if (v < 0 || Math.abs(x - 30) > l) return null;
      return 0.56 - ((x - 30) / 21) * 0.26 + Math.max(0, 0.3 - v) * 0.6 + (bruit(x * 0.8, y * 0.4) - 0.5) * 0.3;
    }, T.fourrure);
    p.cerne();
    p.boule(30, 34, 11, 7, T.cire);
    p.boule(30, 29, 5, 4, T.rose);
    p.r(28, 38, 2, 4, '#fdf4d8');
    p.r(31, 38, 2, 4, '#fdf4d8');
    for (const s of [-1, 1]) {
      const x = 30 + s * 9;
      if (touchee) for (let k = -2; k <= 2; k++) { p.p(x + k, 22 + k, ENCRE); p.p(x + k, 22 - k, ENCRE); }
      else { p.r(x - 2, 18, 5, 6, '#fdf4d8'); p.r(x - 1, 19, 3, 5, ENCRE); p.p(x - 1, 19, '#ffffff'); }
      const b = new Pate(60, 60);
      b.boule(30 + s * 20, 50, 7, 5, T.rose);
      for (const k of [-4, 0, 4]) b.r(30 + s * 20 + k, 52, 2, 5, '#fdf4d8');
      b.cerne();
      p.pose(b);
    }
  });
/** La taupinière : `avant` cache le bas de la taupe */
export const taupiniere = (avant: boolean) =>
  dessin(`taupiniere${avant}`, 84, 34, (p) => {
    p.peint((x, y) => {
      const [u, v] = [(x - 42) / 40, (y - 18) / 14];
      const d = u * u + v * v + (bruit(x * 0.25, y * 0.25) - 0.5) * 0.22;
      if (d > 1) return null;
      return 0.52 - v * 0.24 - u * 0.12 + (bruit(x * 0.5, y * 0.5) - 0.5) * 0.4;
    }, T.terre);
    p.cerne();
    p.peint((x, y) => (((x - 42) / 27) ** 2 + ((y - 15) / 8) ** 2 < 1 ? 0.2 - (y - 15) * 0.03 : null), ['#0e080c', '#1b1016', '#2b1620']);
    if (avant) for (let i = 0; i < p.t.length; i++) { const [x, y] = [i % 84, Math.floor(i / 84)]; if (y < 15 + Math.sqrt(Math.max(0, 1 - ((x - 42) / 27) ** 2)) * 8) p.t[i] = null; }
  });

export const bouchon = () =>
  dessin('bouchon', 26, 44, (p) => {
    p.tube(11, 1, 4, 14, T.cire);
    p.peint((x, y) => {
      const [u, v] = [(x - 13) / 11, (y - 25) / 12];
      return u * u + v * v > 1 || y > 25 ? null : 0.5 - u * 0.3 - v * 0.3;
    }, T.rouge);
    p.peint((x, y) => {
      const [u, v] = [(x - 13) / 11, (y - 25) / 12];
      return u * u + v * v > 1 || y <= 25 ? null : 0.75 - u * 0.3 - v * 0.2;
    }, T.cire);
    p.tube(12, 36, 3, 6, T.fer);
    p.cerne();
  });

/** Un volant de vanne, tourné de `a` crans (24 par tour) */
export const volant = (a: number) =>
  dessin(`volant${a}`, 124, 124, (p) => {
    const an = (a / 24) * TAU;
    for (let k = 0; k < 5; k++) {
      const b = an + (k / 5) * TAU;
      p.trait([[62, 62], [62 + Math.cos(b) * 48, 62 + Math.sin(b) * 48]], 9, k ? T.rouge : T.or);
    }
    p.peint((x, y) => {
      const d = Math.hypot(x - 62, y - 62);
      if (d < 44 || d > 58) return null;
      const m = (d - 51) / 7;
      const th = ((Math.atan2(y - 62, x - 62) - an) % TAU + TAU) % TAU;
      const cran = (th * 10) / TAU % 1 < 0.08 ? -0.25 : 0;
      return 0.52 - m * m * 0.2 - ((x - 62) + (y - 62)) * 0.007 * (m > -0.2 ? 1 : -0.6) + cran;
    }, T.rouge);
    p.cerne();
    const m = new Pate(124, 124);
    m.boule(62, 62, 14, 14, T.or).cerne();
    m.boule(62, 62, 5, 5, T.fer);
    p.pose(m);
    const x = 62 + Math.cos(an) * 51, y = 62 + Math.sin(an) * 51;
    const q = new Pate(124, 124);
    q.boule(x, y, 9, 9, T.or).cerne();
    p.pose(q);
  });

/** La théière qui verse : penchée, bec en bas à droite (en 78, 58) */
export const verseuse = () =>
  dessin('verseuse', 92, 76, (p) => {
    p.trait([[22, 26], [12, 20], [6, 28], [8, 42], [18, 50]], 6, T.bleu);
    p.trait([[56, 46], [66, 46], [74, 50], [79, 57]], 9, T.bleu);
    p.cerne();
    const b = new Pate(92, 76);
    b.boule(38, 40, 24, 21, T.bleu, (x, y) => {
      const k = y - 40 + (x - 38) * -0.45; // la frise suit l'inclinaison
      return Math.abs(k) < 3 ? (Math.floor(x) % 8 < 4 ? 0.34 : 0.12) : Math.abs(k) < 4.4 ? -0.18 : 0;
    });
    b.boule(48, 20, 14, 7, T.bleu).boule(53, 12, 4, 4, T.or);
    b.cerne();
    p.pose(b);
  });
/** Le verre où l'on verse : `n` pixels de thé, entre deux repères */
export const verre = () =>
  dessin('verre', 96, 104, (p) => {
    const bord = (y: number) => 40 - ((y - 4) / 94) * 8;
    for (let y = 4; y < 100; y++)
      for (let x = 0; x < 96; x++) {
        const d = Math.abs(x - 47.5);
        const b = bord(y);
        if (d <= b && (d > b - 3 || y > 93)) p.p(x, y, d > b - 1 ? '#5c7f94' : x < 48 ? '#eaffff' : '#a9d2dd');
        else if (d <= b && Math.abs(x - 47.5 + b - 9) < 2 && trame(x, y) > 0.3) p.p(x, y, '#dff6fa');
      }
    p.cerne();
  });

export const ampoule = (allumee: boolean) =>
  dessin(`ampoule${allumee}`, 40, 58, (p) => {
    p.boule(20, 20, 16, 17, allumee ? ['#e0a030', '#ffd86a', '#ffe9a0', '#fffbe2'] : ['#2c3a48', '#4a6072', '#7c98a6', '#c4dce2']);
    p.trait([[14, 30], [16, 20], [20, 25], [24, 20], [26, 30]], 1.6, allumee ? ['#ff8a2a'] : ['#1d2733']);
    for (let k = 0; k < 4; k++) p.tube(12, 36 + k * 4, 16, 4, T.or, true);
    p.boule(20, 53, 5, 3, T.fer);
    p.cerne();
  });

export const cadreJauge = () =>
  dessin('jauge', 292, 52, (p) => {
    p.bloc(2, 2, 288, 48, T.bois, veines, 0.5, 3);
    p.bloc(10, 10, 272, 32, T.or, undefined, 0.5, 2);
    for (const x of [5, 285]) for (const y of [6, 43]) p.boule(x + 1, y + 1, 2.4, 2.4, T.or);
    p.r(14, 14, 264, 24, '#141a24');
    p.cerne();
  });
export const zoneVerte = (l: number) => dessin(`zone${l}`, l, 24, (p) => void p.tube(0, 0, l, 24, T.vert, true, (x) => (Math.floor(x) % 8 === 0 ? -0.12 : 0.1)));
export const aiguille = () =>
  dessin('aiguille', 20, 70, (p) => {
    p.poly([[2, 2], [18, 2], [13, 14], [13, 56], [18, 68], [2, 68], [7, 56], [7, 14]], T.cire, (x) => 1 - (x - 4) * 0.045);
    p.cerne();
  });
/** Une feuille de chêne ou un paquet de feuillage : la cime d'où tombe la pomme */
export const cime = () =>
  dessin('cime', 320, 62, (p) => {
    for (let pass = 0; pass < 3; pass++)
      for (let i = 0; i < 30; i++) {
        const x = ((i * 53 + pass * 17) % 340) - 10;
        const y = 4 + bruit(i * 3.1 + pass, pass) * (34 - pass * 11);
        const r = 13 + bruit(i, pass * 5) * 8 - pass * 2;
        p.peint((a, b) => {
          const [u, v] = [(a - x) / r, (b - y) / (r * 0.8)];
          const d = u * u + v * v + (bruit(a * 0.45, b * 0.45) - 0.5) * 0.7;
          return d > 1 ? null : 0.12 + pass * 0.2 - v * 0.2 - u * 0.1 + (bruit(a * 0.8, b * 0.8) - 0.5) * 0.3;
        }, T.vert, [x - r - 4, y - r - 4, x + r + 4, y + r + 4]);
      }
    p.cerne('#0c2426');
  });

/** Une butte d'herbe, du sol de la scène vers le haut */
export const butte = () =>
  dessin('butte', 320, 116, (p) => {
    p.peint((x, y) => {
      const h = 16 - Math.sin((x / 320) * Math.PI) * 12 + bruit(x * 0.05, 1) * 3;
      if (y < h) return null;
      const brin = bruit(x * 0.55, y * 0.16) - 0.5;
      return 0.74 - (y - h) * 0.0045 + brin * 0.5 + (y < h + 3 ? 0.25 : 0);
    }, T.vert);
    for (let i = 0; i < 70; i++) {
      const [x, y] = [(i * 71) % 320, 22 + ((i * 37) % 92)];
      for (let k = 0; k < 4; k++) { p.p(x + k - 2, y - (k % 2 ? 4 : 2), '#c8e68a'); p.p(x + k - 2, y - (k % 2 ? 3 : 1), '#86c05a'); p.p(x + k - 2, y, '#2f7346'); }
      if (i % 6 === 0) { p.r(x + 6, y - 3, 3, 3, i % 12 ? '#ffa3b0' : '#fbd35a'); p.p(x + 7, y - 2, '#fff8e0'); }
    }
  });

/** Une carte de parchemin où se pose un bibelot */
export const carte = (etat: Etat, l = 88, h = 76) =>
  dessin(`carte${etat}${l}x${h}`, l + 4, h + 4, (p) => {
    const R = etat === 'bon' ? T.vert.slice(2) : etat === 'faux' ? T.rouge.slice(2) : T.parchemin;
    p.bloc(2, 2, l, h, T.bois, veines, 0.5, 2);
    p.bloc(7, 7, l - 10, h - 10, R, (x, y) => (bruit(x * 0.1, y * 0.1) - 0.5) * 0.24, 0.68, 1);
    p.cerne();
  });
/** La même, creusée dans la pierre : une niche */
export const niche = (etat: Etat, l: number, h: number) =>
  dessin(`niche${etat}${l}x${h}`, l + 4, h + 4, (p) => {
    p.bloc(2, 2, l, h, T.pierre, (x, y) => (bruit(x * 0.4, y * 0.4) - 0.5) * 0.26, 0.6, 2);
    p.peint((_x, y) => (y < 11 ? 0.1 : 0.34 + ((y - 11) / h) * 0.4), etat === 'bon' ? T.vert.slice(0, 4) : etat === 'faux' ? T.rouge.slice(0, 4) : T.ardoise, [7, 7, l - 3, h - 3]);
    p.cerne();
  });

/** La toile de tente, à fendre par le milieu */
export const tente = () =>
  dessin('tente', 320, 220, (p) => {
    p.peint((x, y) => {
      const d = Math.abs(x - 160);
      const pli = Math.sin(d * 0.055 + bruit(x * 0.012, y * 0.008) * 5) * 0.12;
      const couture = Math.abs((d + 6) % 76) < 1.6 ? -0.28 : Math.abs((d + 6) % 76 - 6) < 0.9 && Math.floor(y) % 6 < 3 ? 0.24 : 0;
      return 0.5 + pli + couture + (bruit(x * 0.9, y * 0.9) - 0.5) * 0.12 - d * 0.0012 - y * 0.0006 + (d < 9 ? -0.16 : 0);
    }, ['#3a1822', '#6e2c2c', '#a8482f', '#cf6b3a', '#e8965a', '#f8c890']);
  });
export const tirette = () =>
  dessin('tirette', 26, 52, (p) => {
    p.bloc(4, 2, 18, 18, T.or, undefined, 0.6, 2);
    p.trait([[13, 18], [13, 26]], 4, T.fer);
    p.cerne();
    const b = new Pate(26, 52);
    b.peint((x, y) => {
      const d = Math.hypot((x - 13) / 8, (y - 36) / 13);
      return d > 1 || d < 0.45 ? null : 0.72 - (x - 13) * 0.03 - (y - 36) * 0.012;
    }, T.or);
    b.cerne();
    p.pose(b);
  });
export const crochet = () =>
  dessin('crochet', 34, 46, (p) => {
    p.tube(9, 2, 16, 14, T.fer);
    p.cerne();
    const b = new Pate(34, 46);
    b.trait([[17, 14], [17, 22], [25, 28], [24, 37], [16, 40], [10, 35]], 5, T.or).cerne();
    p.pose(b);
  });

/** La vitre givrée à essuyer, et le châssis de sa fenêtre */
export const givre = () =>
  dessin('givre', 320, 220, (p) =>
    void p.peint((x, y) => {
      const branche = Math.abs(bruit(x * 0.035 + y * 0.02, y * 0.05 - x * 0.02) - 0.5) < 0.03 || Math.abs(bruit(x * 0.09, y * 0.07 + 5) - 0.5) < 0.025;
      const bord = Math.min(x, y, 320 - x, 220 - y);
      return 0.5 + (bruit(x * 0.05, y * 0.05) - 0.5) * 0.5 + (branche ? 0.3 : 0) + (bruit(x * 0.8, y * 0.8) - 0.5) * 0.2 + Math.max(0, 30 - bord) * 0.008;
    }, ['#7fa8c4', '#9cc0d6', '#b8d6e4', '#d4e8f0', '#f2fbff']),
  );
export const chassis = () =>
  dessin('chassis', 320, 220, (p) => {
    for (const [x, y, l, h] of [[0, 0, 320, 11], [0, 208, 320, 12], [0, 0, 11, 220], [309, 0, 11, 220]]) p.bloc(x, y, l, h, T.bois, l > h ? veines : (a, b) => veines(b, a), 0.58, 2);
    p.cerne();
    for (const [x, y] of [[5, 5], [314, 5], [5, 214], [314, 214]]) p.boule(x + 0.5, y + 0.5, 2.4, 2.4, T.or);
  });
