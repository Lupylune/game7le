import { sin, floor, sqrt, abs, max, min, pi, mod, rangs, graine, rng, trame, hache, bruit, voile, type Calque } from '../pinceau';
import {
  L,
  SOL,
  AV,
  TR,
  GAUCHE,
  DROITE,
  BAS,
  nuit,
  fixe,
  boucle,
  choix,
  lum,
  voileau,
  ciel,
  astre,
  sol,
  souffle,
  brin,
  prairie,
  fleur,
  buissons,
  air,
  seme,
} from '../scene';

export function aube() {
  const NU = choix(
    ['#d8a8b8', '#f0c8c0', '#fce4d0', '#fff6e8', '#ffffff'],
    ['#a878ac', '#e09ca8', '#fcc49c', '#ffe4b4', '#fffae0'],
    ['#282c60', '#404078', '#605890', '#8874a0', '#b498b0'],
  );
  const MARBRE = lum(['#7c6878', '#a08c94', '#c8b4ac', '#e8d8c4', '#fcf2dc', '#fffdf4']);
  const PRE = lum(['#2c4c3c', '#446c40', '#6c9448', '#a0b854', '#d4d86c', '#fff4a0']);
  const MONT = lum(['#8c6c94', '#a884a4', '#c8a0b0', '#e4bcb8', '#f8d8c4']);
  const NEI = lum(['#c8a8c0', '#ecccc8', '#fff0dc', '#ffffff']);
  const FE = choix(
    ['#0f3a3c', '#17544a', '#226e4a', '#38904e', '#64b456', '#a0d464', '#dcee80'],
    ['#1c3038', '#2c4c40', '#486c44', '#749048', '#b0b450', '#e8d468', '#fff09c'],
    ['#081c30', '#0d3040', '#144a50', '#1e6c62', '#389474', '#6cc494', '#b4f0c0'],
  );
  const AIR = choix('#fce8c8', '#fcd0a0', '#8c6890');
  ciel(
    {
      jour: ['#4884d4', '#6ca4e0', '#98c4ea', '#c4dcec', '#e8ecdc', '#fcf0c4', '#fffae0'],
      couchant: ['#5468b4', '#8480c0', '#b898c0', '#e8b0b0', '#fccc98', '#ffe49c', '#fff8cc'],
      nuit: ['#0c1038', '#181c50', '#2c2c68', '#48407c', '#6c548c', '#987090', '#cc9894'],
    },
    190,
    0.42,
  );
  // l'astre reste discret : ici c'est l'arbre qui éclaire
  astre(11, 12);
  boucle(
    'ciel',
    'rayons',
    (c) => {
      for (let y = 0; y <= SOL - 1; y++) {
        for (let x = GAUCHE; x <= DROITE - 1; x++) {
          const dx = x - 240,
            dy = y - 118;
          const d = sqrt(dx * dx + dy * dy);
          if (d > 26) {
            const w = Math.atan2(dy, dx);
            const v = sin(w * 9 + sin(TR) * 0.16) * 0.5 + sin(w * 17 - sin(TR + 1) * 0.2) * 0.3;
            const a = max(0, v - 0.12) * (1 - d / 300) * choix(0.95, 0.95, 0.6);
            const k = floor(a * 7 + trame(x, y) * 0.85);
            if (k > 0) {
              voileau(c, x, y, choix('#fffbe0', '#fffbe0', '#a8f0d0'), k / 7);
            }
          }
        }
      }
      c.halo(240, 118, 150, '#fff4b8', 0.7 + 0.06 * sin(TR), 0.8);
    },
    { n: 8, s: 12 },
  );
  fixe(
    'ciel',
    'nuages',
    (c) => {
      c.cirrus(20, 20, 150, 4, NU);
      c.cirrus(320, 26, 140, 4, NU);
      c.cumulus(-24, 120, 120, 40, voile(NU, AIR, 0.2));
      c.cumulus(376, 116, 130, 46, voile(NU, AIR, 0.2));
      c.cumulus(20, 66, 86, 26, NU);
      c.cumulus(366, 60, 90, 24, NU);
    },
    { derive: 1.2 },
  );
  fixe('loin', 'montagnes', (c) => {
    c.massif(SOL - 4, 82, 66, voile(MONT, AIR, 0.35), { neige: 0.45, blancs: voile(NEI, AIR, 0.2), min: 0.5 });
    c.brume(SOL - 60, SOL - 4, AIR, 0.85);
  });
  fixe('loin', 'collines', (c) => {
    const a = c.collines(SOL, 40, 80, voile(PRE, AIR, 0.42), (x, y) => (bruit(x / 3, y / 2) - 0.5) * 0.16);
    for (let i = 1; i <= 34; i++) {
      const x = rng() * L;
      c.feuillage([[x, a(floor(x)) - 1 + rng() * 12, 3 + rng() * 3]], voile(FE, AIR, 0.4));
    }
    c.collines(SOL + 2, 22, 56, voile(PRE, AIR, 0.16), (x, y) => (bruit(x / 3, y / 2) - 0.5) * 0.2);
  });
  const X = 240;
  const EC = lum(['#261c2a', '#3e2e38', '#5c4646', '#7e6454', '#a68a68', '#d0b484', '#f2dca8'], 0.75);
  const MOU = lum(['#23503c', '#38754a', '#5c9c54', '#90c262', '#c8e480']);
  const STELE = lum(['#3c4254', '#565e70', '#788290', '#9ca6ac', '#c4cac4', '#e8e8d8']);
  const LUI = ['#1f8c94', '#48d0c4', '#a4fce4', '#f4fff8'];
  // runes, trait à trait
  const RUNES = [
    ['#..#.', '#.#.#', '##.#.', '#.#..', '##...', '#....', '#....'],
    ['#....', '##...', '#.#..', '#..#.', '#..#.', '#..#.', '#..#.'],
    ['##...', '#.#..', '#..#.', '#.#..', '##...', '#.#..', '#..#.'],
    ['...#.', '..#..', '.#...', '#....', '.#...', '..#..', '...#.'],
    ['#...#', '#...#', '.#.#.', '..#..', '.#.#.', '#...#', '#...#'],
    ['#....', '##...', '#.#..', '#..#.', '#....', '#....', '#....'],
    ['##...', '#.#..', '##...', '#....', '##...', '#.#..', '##...'],
    ['#...#', '##.##', '#.#.#', '#.#.#', '##.##', '#...#', '#...#'],
  ];
  const GRAVE = [[X - 14, 98, 1], [X + 5, 93, 5], [X - 3, 107, 3], [X + 13, 104, 8], [X - 19, 116, 7], [X + 6, 119, 4], [X - 8, 128, 6], [X + 18, 130, 2]];
  const rune = (c: Calque, q: readonly number[], v: number, creux = false) => {
    for (const [j, l] of rangs(RUNES[q[2] - 1])) {
      for (let i = 1; i <= 5; i++) {
        if (l[i - 1] === '#') {
          if (creux) {
            c.px(EC[0], q[0] + i, q[1] + j);
            c.px(EC[4], q[0] + i + 1, q[1] + j + 1);
          } else {
            c.px(LUI[max(1, min(4, 1 + floor(v * 3.9))) - 1], q[0] + i, q[1] + j);
          }
        }
      }
    }
  };
  const ecorce = (x: number, y: number, k = 0) => {
    const w = x + sin(y / 12 + k) * 2.6;
    const s = bruit(w * 0.34 + k * 7, y * 0.045);
    return (s - 0.5) * 0.62 + (abs(s - 0.5) < 0.04 ? -0.22 : 0) + (bruit(x * 0.7, y * 0.16) - 0.5) * 0.2;
  };
  const demi = (y: number) => {
    return 25 + max(0, (y - 132) / 52) ** 1.7 * 36 + max(0, (86 - y) / 50) ** 1.5 * 24 + sin(y / 15) * 1.2;
  };
  fixe('milieu', 'ramure lointaine', (c) => {
    const V = voile(FE, AIR, 0.48),
      B = voile(EC, AIR, 0.5);
    for (let s = -1; s <= 1; s += 2) {
      c.trait(
        [[X + s * 14, 84], [X + s * 70, 54], [X + s * 150, 48], [X + s * 226, 66]],
        15,
        4,
        B,
      );
      c.trait(
        [[X + s * 110, 50], [X + s * 150, 72], [X + s * 176, 88]],
        6,
        2,
        B,
      );
    }
    c.frondaison(
      [[20, 66, 40, 17], [110, 60, 46, 17], [180, 46, 40, 16], [300, 46, 40, 16], [372, 60, 46, 17], [462, 66, 40, 17]],
      V,
      { r: 6, pas: 6, graine: 9 },
    );
  });
  fixe('milieu', 'Yggdrasil', (c) => {
    // le tertre
    c.peint(PRE, X - 150, SOL - 14, X + 150, SOL + 4, (x, y) => {
      const u = (x - X) / 150;
      const top = SOL + 2 - (1 - u * u) ** 1.5 * 13 - bruit(x / 4, 2) * 1.5;
      if (y < top) {
        return NaN;
      }
      return 0.86 - (y - top) * 0.04 - max(0, u) * 0.16 + (hache(x, y) - 0.5) * 0.24;
    });
    // racines en arches : on passerait dessous
    for (const [i, q] of rangs([
      [[18, 62], [62, 46], [102, 32], [126, -4], 27, 7, -1],
      [[16, 58], [54, 44], [88, 28], [106, -4], 26, 7, 1],
      [[22, 40], [46, 28], [68, 14], [82, -4], 21, 5, 1],
      [[24, 38], [48, 27], [68, 13], [84, -4], 21, 5, -1],
      [[18, 26], [32, 14], [44, 3], [54, -4], 18, 6, -1],
      [[18, 26], [34, 13], [46, 2], [58, -4], 18, 6, 1],
      [[2, 26], [4, 12], [10, 2], [16, -4], 18, 8, 1],
    ] as const)) {
      const P: number[][] = [];
      for (let k = 1; k <= 4; k++) {
        const [a, b] = q[k - 1] as readonly number[];
        P.push([X + q[6] * a, SOL - b]);
      }
      // la courbe, adoucie
      const C: number[][] = [];
      for (let k = 0; k <= 14; k++) {
        const v = (k / 14) * 3;
        const a = min(2, floor(v));
        const f = v - a;
        const g = f * f * (3 - 2 * f);
        C.push([P[a][0] + (P[a + 1][0] - P[a][0]) * f, P[a][1] + (P[a + 1][1] - P[a][1]) * (f * 0.45 + g * 0.55)]);
      }
      c.trait(C, q[4], q[5], EC, (a, b) => (bruit(a * 0.16 + i * 5, b * 0.5) - 0.5) * 0.5 + (bruit(a * 0.5, b * 0.9 + i) - 0.5) * 0.22);
      // mousse sur le dos
      for (const z of C) {
        if (bruit(z[0] / 9, i) > 0.42) {
          c.peint(MOU, z[0] - 6, z[1] - 10, z[0] + 6, z[1], (a, b) => {
            const n = c.lit(a, b);
            if (!n || (c.lit(a, b - 2 - floor(hache(a, i) * 2)) && c.lit(a, b - 4))) {
              return NaN;
            }
            return 0.8 - (b - z[1] + 9) * 0.05;
          });
        }
      }
    }
    // branches maîtresses
    for (const [i, q] of rangs([
      [-1, 58, 48, 128, 38, 206, 62, 25],
      [1, 58, 50, 126, 36, 204, 58, 25],
      [-1, 34, 34, 74, 12, 110, -8, 22],
      [1, 36, 34, 78, 14, 116, -8, 22],
      [-1, 8, 34, 14, 8, 10, -14, 26],
      [1, 16, 34, 28, 6, 36, -14, 20],
      [-1, 78, 60, 116, 78, 148, 100, 9],
      [1, 82, 58, 120, 76, 156, 96, 9],
    ] as const)) {
      c.trait(
        [
          [X + q[0] * 8, 86],
          [X + q[0] * q[1], q[2]],
          [X + q[0] * q[3], q[4]],
          [X + q[0] * q[5], q[6]],
        ],
        i > 6 ? 11 : q[7],
        i > 6 ? 3 : 6,
        EC,
        (a, b) => ecorce(b * 1.4, a * 0.8, i) * 0.8,
      );
    }
    // le fût, large comme une tour
    c.colonne(X, 26, SOL + 1, demi, EC, (u, y, x) => {
      const s = bruit(u * 6 + y * 0.035 + 20, y * 0.022);
      return 0.05 + (s - 0.5) * 0.8 + (abs(s - 0.5) < 0.035 ? -0.24 : 0) + (bruit(x * 0.5, y * 0.09) - 0.5) * 0.24;
    });
    c.peint(MOU, X - 70, 120, X + 40, SOL, (x, y) => {
      const u = (x - X) / demi(y);
      if (abs(u) > 1 || u > -0.3 + (bruit(x / 5, y / 8) - 0.5) * 1.7 - (SOL - y) / 120) {
        return NaN;
      }
      return 0.6 - u * 0.22 + (hache(x, y) - 0.5) * 0.4;
    });
    for (const q of GRAVE) {
      rune(c, q, 0, true);
    }
    // la porte entre les racines
    c.boule(X + 1, SOL - 18, 10, 19, EC, (_, _1, u, v) => -0.95 + (u * u + v * v > 0.72 ? 0.95 : 0));
  });
  boucle(
    'milieu',
    'source au pied',
    (c) => {
      // la source d'où tout part, sous l'arche de gauche
      c.peint(['#12586c', '#1f8c94', '#48d0c4', '#a4fce4', '#f4fff8'], X - 112, SOL - 8, X - 62, SOL + 4, (x, y) => {
        const u = (x - X + 87) / 24,
          v = (y - SOL + 1) / 5;
        const d = u * u + v * v;
        if (d > 1) {
          return NaN;
        }
        return 0.42 + sin(sqrt(d) * 9 - TR * 2) * 0.22 + (v < -0.5 ? 0.3 : 0);
      });
      c.halo(X - 87, SOL - 5, 34, '#5cf0dc', choix(0.42, 0.42, 0.75) + 0.1 * sin(TR), 0.8);
      for (let i = 1; i <= 14; i++) {
        const p = mod(hache(i, 5) + AV * (1 + mod(i, 2)), 1);
        voileau(c, X - 87 + (hache(i, 6) - 0.5) * 40 + sin(p * 6 + i) * 2, SOL - 5 - p * 34, '#c8fff0', 1 - p);
      }
    },
    { n: 24, s: 4 },
  );
  boucle(
    'milieu',
    'lueur de la porte',
    (c) => {
      c.peint(['#c87820', '#f8c040', '#fff0a0', '#ffffff'], X - 6, SOL - 32, X + 9, SOL + 1, (x, y) => {
        const u = (x - X - 1) / 7,
          v = (y - SOL + 17) / 15;
        if (u * u + v * v > 1) {
          return NaN;
        }
        return 1 - u * u * 0.5 - v * v * 0.6 + sin(TR) * 0.1;
      });
      c.halo(X + 1, SOL - 16, 36, '#ffdc70', 0.75 + 0.12 * sin(TR));
    },
    { n: 12, s: 4 },
  );
  boucle(
    'milieu',
    'runes',
    (c) => {
      // elles s'allument de proche en proche
      for (const [i, q] of rangs(GRAVE)) {
        const v = 0.5 + 0.5 * sin(TR - i * 0.75);
        rune(c, q, 0.25 + v * 0.75);
        c.halo(q[0] + 3, q[1] + 4, 11, '#58f0d8', v * choix(0.5, 0.5, 0.8));
      }
    },
    { n: 24, s: 5 },
  );
  const FOND = [[62, 44, 60, 22, 0.16], [150, 34, 56, 24, 0.18], [240, 40, 62, 26, 0.2], [330, 34, 58, 24, 0.18], [420, 46, 62, 22, 0.16]];
  const MASSES = [
    [236, 8, 58, 30],
    [158, 14, 44, 25],
    [318, 12, 46, 26],
    [92, 30, 40, 22],
    [392, 26, 42, 23],
    [30, 50, 36, 20],
    [454, 48, 34, 20],
    [200, 38, 32, 16],
    [278, 36, 34, 17],
    [126, 56, 28, 13],
    [356, 52, 30, 13],
    [62, 72, 24, 11],
    [424, 72, 26, 11],
    [4, 76, 24, 12],
    [480, 76, 22, 12],
    [240, 48, 26, 11],
    [164, 60, 17, 8],
    [312, 60, 18, 8],
    [84, 98, 17, 8],
    [104, 90, 12, 7],
    [396, 98, 17, 8],
    [376, 90, 12, 7],
  ];
  // la couronne : de grosses branches feuillues, inégales, du ciel entre elles
  // bouquets au bout des branches basses
  const agite = (x: number, y: number) => {
    return souffle(x + y * 0.4) * 1.5;
  };
  boucle(
    'milieu',
    'feuillage',
    (c) => {
      c.frondaison(FOND, voile(FE, FE[1], 0.35), { r: 6, pas: 6, vent: agite, graine: 5 });
      c.frondaison(MASSES, FE, { r: 6, pas: 5.4, vent: agite, graine: 2 });
      graine(31);
      for (let i = 1; i <= 60; i++) {
        const x = rng() * L,
          y = rng() * 84;
        if (sin(TR * (1 + mod(i, 2)) + i * 2.4) > 0.8) {
          const v = c.lit(floor(x), floor(y));
          if (v) {
            c.px('#fdffd8', x, y);
          }
        }
      }
    },
    { n: 24, s: 6 },
  );
  boucle(
    'milieu',
    'lianes',
    (c) => {
      graine(8);
      seme(6, L, 23, (x) => {
        const e = abs(x - X) / 240;
        if (e > 0.24 && e < 0.98) {
          const h = 12 + rng() * 26,
            y0 = 40 + e * 42;
          for (let j = 0; j <= h; j++) {
            const a = x + sin(TR + x * 0.06) * (j / h) ** 2 * 3;
            c.px(FE[1 + floor((j / h) * 2.9)], a, y0 + j);
            if (mod(j, 4) === 2) {
              c.px(FE[4], a - 1, y0 + j);
              c.px(FE[3], a + 1, y0 + j + 1);
            }
          }
        }
      });
    },
    { n: 20, s: 6 },
  );
  // les neuf mondes : un par lieu du voyage
  boucle(
    'milieu',
    'les neuf mondes',
    (c) => {
      const M: [number, number, string[]][] = [
        [34, 106, ['#1c4c78', '#3c88b4', '#84c8dc', '#f0fbf8']],
        [78, 88, ['#134838', '#2c8050', '#74c068', '#e0f49c']],
        [122, 112, ['#8c5420', '#d09c38', '#f8d870', '#fffad0']],
        [158, 84, ['#94442c', '#d8844c', '#f8c484', '#fff0d0']],
        [322, 84, ['#8c3c78', '#dc78a8', '#ffb8d0', '#fff0f4']],
        [358, 112, ['#2c74a8', '#74c8e4', '#d0f4fc', '#ffffff']],
        [400, 90, ['#7c1c14', '#e04c18', '#ffa830', '#fff0a0']],
        [442, 108, ['#40288c', '#8058d0', '#c49cfc', '#f6ecff']],
        [240, 78, ['#a8641c', '#f0ac30', '#ffe478', '#ffffff']],
      ];
      for (const [i, q] of rangs(M)) {
        const r = i === 9 ? 9 : 6.5;
        const x = q[0] + sin(TR + i * 1.3) * 1.6,
          y = q[1] + sin(TR + i * 2.1) * 1.4;
        if (i < 9) {
          for (let j = 0; j <= 30; j++) {
            const yy = y - r - 3 - j;
            c.px(FE[(j < 9 ? 4 : 2) - 1], x - (sin(TR + i * 1.3) * 1.6 * j) / 30, yy);
          }
          c.px(FE[4], x - 2, y - r - 3, 5, 1);
          c.px(FE[3], x - 3, y - r - 2, 3, 1);
          c.px(FE[2], x + 1, y - r - 2, 3, 1);
        }
        c.halo(x, y, r * 2.9, q[2][2], choix(0.5, 0.5, 0.85) + 0.12 * sin(TR + i));
        // terres et mers glissent sous la lumière
        c.boule(x, y, r, r, q[2], (a, b, _u, _v) => (bruit((a - x) / 2.6 + i * 7 + sin(TR) * 0.6, b / 2.6) > 0.52 ? 0.16 : -0.12) + 0.12);
        c.px('#ffffff', x - r * 0.45, y - r * 0.5, 2, 1);
        if (i === 5 || i === 9) {
          for (let a = -r - 4; a <= r + 4; a++) {
            const z = sqrt(max(0, 1 - (a / (r + 4)) ** 2));
            if (abs(a) > r * 0.8) {
              c.px(q[2][3], x + a, y - z * 1 + a * 0.15);
            } else {
              c.px(q[2][2], x + a, y + z * 2 + a * 0.15);
            }
          }
        }
      }
    },
    { n: 24, s: 6 },
  );
  boucle(
    'milieu',
    'habitants',
    (c) => {
      // un écureuil monte et descend le long du tronc
      const p = AV;
      const monte = p < 0.5;
      const h = monte ? p * 2 : 2 - p * 2;
      const y = 168 - h * 66;
      const x = X - demi(y) * 0.62;
      const R = lum(['#6c2c1c', '#b4582c', '#e89048', '#fbd8a0'], 0.7);
      const s = monte ? -1 : 1;
      c.px(R[1], x, y, 3, 6);
      c.px(R[2], x, y, 1, 6);
      c.px(R[1], x - 1, y + (s < 0 ? -3 : 6), 4, 3);
      c.px(R[0], x + 2, y + (s < 0 ? -4 : 9));
      c.px('#1c1014', x, y + (s < 0 ? -2 : 7));
      for (let j = 0; j <= 6; j++) {
        c.px(R[(j < 5 ? 3 : 4) - 1], x + 3 + sin(j * 0.7 + TR * 4) * 0.8 + j * 0.3, y + (s < 0 ? 5 - j * 0.2 + j * 0.8 : 1 - j * 0.8), 3, 2);
      }
      c.px(R[0], x + (mod(floor(AV * 16), 2) === 0 ? -1 : 3), y + 1);
      c.px(R[0], x + (mod(floor(AV * 16), 2) === 0 ? 3 : -1), y + 4);
      // un cerf broute dans l'herbe
      const C = lum(['#4c2c24', '#7c4c34', '#b07c4c', '#dcb078', '#f8e4b8'], 0.7);
      const X1 = 412,
        Y1 = SOL + 4;
      const tete = max(0, sin(TR)) ** 2 * 4;
      for (const d of [[-8, 1], [-5, 2], [6, 1], [9, 2]] as const) {
        c.trait(
          [
            [X1 + d[0], Y1 - 14],
            [X1 + d[0] + 0.5, Y1 - 7],
            [X1 + d[0], Y1],
          ],
          2.4,
          1.4,
          d[1] === 1 ? [C[0], C[1]] : [C[1], C[2]],
        );
      }
      c.boule(X1, Y1 - 16, 12, 6, C, (a, b) => (hache(floor(a / 2), floor(b / 2)) > 0.86 ? 0.25 : 0));
      c.px(C[4], X1 + 10, Y1 - 19, 3, 3);
      const tx = X1 - 17,
        ty = Y1 - 28 + tete;
      c.trait(
        [[X1 - 8, Y1 - 18], [X1 - 13, Y1 - 23 + tete * 0.5], [tx, ty]],
        7,
        4.4,
        C,
      );
      c.peint(C, tx - 7, ty - 3, tx + 4, ty + 4, (a, b) => {
        const u = (a - tx + 1) / 6.4,
          v = (b - ty) / (3.2 - max(0, tx - a) * 0.24);
        if (u * u + v * v > 1) {
          return NaN;
        }
        return 0.66 - v * 0.3;
      });
      c.px('#1c1014', tx - 2, ty - 1);
      c.px('#1c1014', tx - 7, ty + 1, 1, 1);
      c.px(C[1], tx + 3, ty - 4, 3, 2);
      const BO = lum(['#8c7058', '#d4b88c', '#fbecc8'], 0.7);
      for (let s2 = 0; s2 <= 1; s2++) {
        const o = s2 * 3;
        c.trait(
          [[tx + 1 + o, ty - 3], [tx + 3 + o, ty - 9], [tx - 1 + o, ty - 16]],
          1.6,
          1,
          BO,
        );
        c.trait(
          [[tx + 3 + o, ty - 9], [tx + 8 + o, ty - 15]],
          1.4,
          1,
          BO,
        );
        c.trait(
          [[tx + 2 + o, ty - 6], [tx - 3 + o, ty - 9]],
          1.2,
          1,
          BO,
        );
      }
    },
    { n: 40, s: 7 },
  );
  fixe('sol', 'pierres levées', (c) => {
    const stele = (x: number, h: number, l: number, runes: number[], pen: number) => {
      c.peint(STELE, x - l, SOL + 4 - h - 2, x + l, SOL + 5, (a, b) => {
        const p = (SOL + 5 - b) / h;
        const cx = x + pen * p * 8;
        const e = (l / 2) * (1.06 - p * 0.22) * (p > 0.8 ? sqrt(max(0, 1 - ((p - 0.8) / 0.22) ** 2)) : 1) + (bruit(b / 4 + x, 2) - 0.5) * 1.6;
        const u = (a - cx) / max(0.5, e);
        if (abs(u) > 1 || p > 1) {
          return NaN;
        }
        return 0.7 - u * 0.3 - (u > 0.55 ? 0.16 : 0) + (bruit(a / 3 + x, b / 3) - 0.5) * 0.28 + (p > 0.9 ? 0.14 : 0);
      });
      for (const [i, k] of rangs(runes)) {
        const y = SOL + 4 - h + 7 + (i - 1) * 10;
        const dx = ((pen * (h - 10 - i * 10)) / h) * 8;
        for (const [j, li] of rangs(RUNES[k - 1])) {
          for (let z = 1; z <= 5; z++) {
            if (li[z - 1] === '#') {
              c.px(nuit > 0.35 ? LUI[2] : STELE[0], x - 3 + z + dx - 1, y + j);
            }
          }
        }
      }
      c.feuillage(
        [[x - l * 0.4, SOL + 2, 4.5], [x + l * 0.45, SOL + 3, 4]],
        MOU,
      );
      c.peint(MOU, x - l, SOL + 2 - h, x + l, SOL + 2 - h + 9, (a, b) => {
        const n = c.lit(a, b);
        if (!n || (c.lit(a, b - 4) && bruit(a / 2, b / 2) < 0.6)) {
          return NaN;
        }
        return 0.8 - (b - SOL - 2 + h) * 0.06;
      });
    };
    stele(24, 62, 24, [1, 5, 7, 3], 0.3);
    stele(56, 42, 18, [6, 4], -0.2);
    stele(456, 58, 24, [8, 2, 4, 6], -0.3);
    stele(476, 36, 18, [3], 0.2);
    stele(104, 26, 14, [2], 0.1);
    c.rocher(128, SOL + 5, 14, 7, STELE, MOU);
    c.rocher(384, SOL + 5, 15, 7, STELE, MOU);
  });
  if (nuit > 0.4) {
    boucle(
      'sol',
      'runes des pierres',
      (c) => {
        for (const [i, q] of rangs([[26, 26], [55, 18], [453, 24], [478, 14]] as const)) {
          c.halo(q[0], SOL - q[1], 24, '#58f0d8', 0.4 + 0.15 * sin(TR + i));
        }
      },
      { n: 12, s: 5 },
    );
  }
  sol({ herbe: PRE, chemin: MARBRE, paves: true, bas: lum(['#1c2c2c', '#2a4434', '#446438', '#6c8a40', '#a0ac50']), cailloux: MARBRE });
  boucle(
    'sol',
    'prairie en fleurs',
    (c) => {
      graine(5);
      prairie(c, SOL + 4, PRE, 0.12, 9, 1.5);
      for (let i = 1; i <= 70; i++) {
        const [x, y] = brin(c, rng() * L, SOL + 4, 6 + rng() * 8, PRE, 2);
        fleur(c, x, y, lum([['#ffffff', '#ffa8bc', '#ffd84c', '#c8b0f8'][mod(i, 4)]], 0.6)[0], mod(i, 4) === 2 ? '#e08c24' : '#ffd84c');
      }
    },
    { n: 24, s: 5 },
  );
  boucle(
    'sol',
    'premier plan',
    (c) => {
      graine(11);
      const B = lum(['#1a2a2a', '#284032', '#406038', '#648240', '#94a04c']);
      for (let x = 0; x <= L; x += 1.8) {
        const d = bruit(x / 28, 21);
        const y = SOL + 32 + rng() * 44;
        if (d > 0.25) {
          brin(c, x, y, 7 + d * 13 * rng(), B, 2 + floor(rng() * 2));
        }
      }
      for (let i = 1; i <= 54; i++) {
        const [x, y] = brin(c, rng() * L, SOL + 28 + rng() * 48, 7 + rng() * 9, B, 3);
        fleur(c, x, y, lum([['#fff4e4', '#f490a8', '#f8c840', '#b098e8'][mod(i, 4)]], 0.8)[0], mod(i, 4) === 2 ? '#c87820' : '#f8c840');
      }
      buissons(
        c,
        [[8, 268, 18], [40, 278, 12], [472, 266, 20], [440, 278, 13]],
        B,
      );
      c.rocher(120, 258, 26, 11, voile(MARBRE, B[0], 0.5), [B[2], B[3], B[4]]);
      c.rocher(366, 254, 20, 9, voile(MARBRE, B[0], 0.5), [B[2], B[3], B[4]]);
    },
    { n: 24, s: 6 },
  );
  air('feuilles qui tombent', 44, (c, i, a, b, f) => {
    const p = mod(b + AV * (1 + mod(i, 2)), 1);
    const x = a * L + p * 70 * (f - 0.3) + sin(TR * 2 + f * 9) * 7,
      y = 60 + p * 170;
    const plat = sin(TR * 3 + f * 12) > 0;
    c.px(FE[3 + mod(i, 3)], x, y, plat ? 3 : 1, plat ? 1 : 2);
    if (plat) {
      c.px(FE[2], x + 2, y + 1);
    }
  });
  air('poussière de lumière', 60, (c, i, a, b, f) => {
    const p = mod(b + AV, 1);
    const v = sin(p * pi);
    const x = a * L + sin(TR + f * 6.3) * 7,
      y = BAS - 20 - p * 220;
    if (v > 0.3) {
      if (mod(i, 7) === 0) {
        c.halo(x, y, 5, '#fff0a0', 0.6 * v);
      }
      c.px('#fffbe0', x, y, mod(i, 9) === 0 ? 2 : 1, mod(i, 9) === 0 ? 2 : 1);
    }
  });
}
