import { type Rampe, sin, floor, abs, max, min, pi, mod, rangs, graine, rng, trame, hache, bruit, voile, eclat, type Calque } from '../pinceau';
import { L, SOL, HAUT, AV, TR, BAS, fixe, boucle, choix, lum, voileau, ciel, astre, sol, souffle, brin, prairie, buissons, air, seme } from '../scene';

export function foret() {
  const TRONC = lum(['#14262c', '#1f3a3a', '#2e5247', '#437056', '#648f66', '#93b47c']);
  const FEUILLE = lum(['#0f2a2c', '#184038', '#245a44', '#38794e', '#5b9d58', '#93c668']);
  const MOUSSE = lum(['#23503c', '#38754a', '#5c9c54', '#90c262', '#c4e27c']);
  const TERRE = lum(['#2a2428', '#453730', '#63503c', '#86704c', '#ab9264', '#d2bc88']);
  const AIR = choix('#c4e2a4', '#ecc07c', '#285a5c');
  const ROUGE = lum(['#5c1430', '#90203c', '#c83c48', '#ec6a5c', '#ffa888', '#ffe0c8'], 0.75);
  const BLEU = lum(['#123c5c', '#1c6080', '#2f90a8', '#5cc4cc', '#9ceae4', '#e4fffa'], 0.75);
  const OR = lum(['#5c2c1c', '#904a24', '#c8742c', '#f0a044', '#ffcc74', '#fff0c0'], 0.75);
  const PIED = lum(['#6c5c50', '#978470', '#c0ac90', '#e2d4b4', '#fbf4dc'], 0.8);
  ciel(
    {
      jour: ['#3f8074', '#5c9e80', '#84bc8c', '#b0d49c', '#d8e8b0', '#f4f6cc'],
      couchant: ['#3c4650', '#665a58', '#a07858', '#d49c5c', '#f2c478', '#fce6a8'],
      nuit: ['#06141e', '#0c222c', '#14343a', '#1e4a4a', '#306660', '#4c8a78'],
    },
    SOL,
    0.45,
  );
  astre(13);
  fixe('loin', 'troncs lointains', (c) => {
    for (let k = 1; k <= 2; k++) {
      const V = voile(TRONC, AIR, k === 1 ? 0.72 : 0.48);
      const F = voile(FEUILLE, AIR, k === 1 ? 0.66 : 0.42);
      seme(-10, L + 10, k === 1 ? 24 : 41, (x) => {
        const l = (k === 1 ? 2.5 : 4) + rng() * 2.5;
        c.colonne(
          x,
          HAUT,
          SOL,
          (y) => l + max(0, (y - SOL + 26) / 26) ** 2 * l * 0.8,
          V,
          (_u, y, X) => 0.12 + (bruit(X * 0.7, y * 0.05) - 0.5) * 0.3,
        );
        for (let i = 1; i <= 2; i++) {
          if (rng() < 0.6) {
            const s = rng() < 0.5 ? -1 : 1,
              y = 40 + rng() * 60;
            c.trait(
              [[x, y], [x + s * 10, y - 8], [x + s * 17, y - 18]],
              2.4,
              1,
              V,
            );
          }
        }
      });
      const B: number[][] = [];
      seme(-10, L + 10, 15, (x) => {
        B.push([x, SOL - 3 - rng() * 8, 9 + rng() * (k === 1 ? 14 : 9)]);
      });
      c.feuillage(B, F);
      c.brume(SOL - 84, SOL, AIR, k === 1 ? 0.75 : 0.55);
    }
  });
  boucle(
    'milieu',
    'rais de lumière',
    (c) => {
      for (const [i, q] of rangs([[96, 26], [204, 34], [238, 16], [318, 30], [420, 22]] as const)) {
        const f = choix(0.55, 0.55, 0.2) * (0.8 + 0.3 * sin(TR + i * 1.9));
        for (let y = HAUT; y <= SOL - 2; y++) {
          const x0 = q[0] - y * 0.34,
            e = q[1] * (0.55 + (y / SOL) * 0.6);
          for (let x = floor(x0); x <= floor(x0 + e); x++) {
            const p = (x - x0) / e;
            const k = floor(sin(p * pi) * f * (1 - ((y - HAUT) / (SOL - HAUT)) * 0.75) * (0.65 + bruit(x / 5 + y * 0.07, i) * 0.7) * 8 + trame(x, y) * 0.9);
            if (k > 0) {
              voileau(c, x, y, choix('#fff8c8', '#fff8c8', '#a8d8e4'), k / 8);
            }
          }
        }
      }
    },
    { n: 16, s: 8 },
  );
  const GRANDS = [[38, 15], [148, 12], [352, 13], [446, 18]];
  fixe('milieu', 'grands arbres', (c) => {
    for (const [i, q] of rangs(GRANDS)) {
      const x = q[0],
        l = q[1];
      // racines
      for (let s = -1; s <= 1; s += 2) {
        for (let k = 1; k <= 3; k++) {
          c.trait(
            [[x + s * l * 0.6, SOL - 24 + k * 5], [x + s * (l + 3 + k * 4), SOL - 7 + k * 2], [x + s * (l + 12 + k * 7), SOL + 3]],
            9 - k,
            2,
            TRONC,
            (a, b) => (bruit(a * 0.5, b * 0.5) - 0.5) * 0.4,
          );
        }
      }
      // branches maîtresses
      for (let s = -1; s <= 1; s += 2) {
        c.trait(
          [[x + s * l * 0.5, HAUT + 62 + i * 5], [x + s * (l + 14), HAUT + 44], [x + s * (l + 34), HAUT + 26]],
          9,
          3,
          TRONC,
          (a, b) => (bruit(a * 0.4, b * 0.9) - 0.5) * 0.4,
        );
      }
      c.colonne(
        x,
        HAUT,
        SOL + 2,
        (y) => l * (0.82 + 0.1 * sin(y / 21 + i)) + max(0, (y - SOL + 34) / 34) ** 2 * l * 0.55 + max(0, (30 - y + HAUT) / 30) ** 2 * l * 0.5,
        TRONC,
        (_u, y, X) => {
          const w = X + sin(y / 13 + i) * 2.4;
          const s = bruit(w * 0.55, y * 0.045 + i * 9);
          return 0.02 + (s - 0.5) * 0.62 + (abs(s - 0.5) < 0.045 ? -0.22 : 0) + (bruit(w * 0.3, y / 5) - 0.5) * 0.16;
        },
      );
      // mousse du côté du jour
      c.peint(MOUSSE, x - l * 1.6, 70, x + l, SOL + 2, (X, y) => {
        const e = l * (0.82 + 0.1 * sin(y / 21 + i)) + max(0, (y - SOL + 34) / 34) ** 2 * l * 0.55;
        const u = (X - x) / e;
        if (abs(u) > 1 || u > -0.35 + (bruit(X / 4, y / 7) - 0.5) * 1.5 - (SOL - y) / 170) {
          return NaN;
        }
        return 0.62 - u * 0.25 + (hache(X, y) - 0.5) * 0.4;
      });
      // un creux dans l'écorce
      const y = 104 + i * 9;
      c.boule(x + 2, y, 5, 7, TRONC, (_, _1, u, v) => -0.9 + (u * u + v * v > 0.62 ? 0.75 : 0));
    }
  });
  boucle(
    'milieu',
    'lueurs des creux',
    (c) => {
      for (const [i, q] of rangs(GRANDS)) {
        const x = q[0] + 2,
          y = 104 + i * 9;
        const p = mod(AV + i * 0.23, 1);
        if (p < 0.82 && !(p > 0.4 && p < 0.45)) {
          c.px('#ffe97a', x - 2, y - 1, 2, 2);
          c.px('#ffe97a', x + 2, y - 1, 2, 2);
          c.px('#2a1c10', x - 1, y - 1);
          c.px('#2a1c10', x + 3, y - 1);
        }
      }
      // champignons en étagère : ils respirent
      for (const [i, q] of rangs([[53, 92, 1], [55, 110, 1], [52, 124, 1], [340, 84, -1], [339, 100, -1], [160, 120, 1], [161, 134, 1], [428, 96, -1], [427, 114, -1]] as const)) {
        const s = q[2],
          w = 0.5 + 0.2 * sin(TR + i);
        const l = 9 + mod(i, 3) * 2;
        c.peint(['#1f6c70', '#36a49a', '#6fe0c4', '#c9fff0'], q[0] + (s < 0 ? -l : 0), q[1] - 3, q[0] + (s > 0 ? l : 0) + 1, q[1] + 3, (X, Y) => {
          const u = ((X - q[0]) * s) / l,
            v = (Y - q[1]) / 3;
          if (u < 0 || u * u + v * v > 1 || v > 0.35) {
            return NaN;
          }
          return 0.55 - v * 0.5 + u * 0.15;
        });
        c.halo(q[0] + s * l * 0.5, q[1], 15, '#5fe8c8', w * choix(0.5, 1, 1), 0.8);
      }
    },
    { n: 20, s: 7 },
  );
  fixe('milieu', 'canopée', (c) => {
    const V = voile(FEUILLE, AIR, 0.26);
    const A: number[][] = [],
      B: number[][] = [];
    seme(-12, L + 12, 11, (x) => {
      A.push([x, HAUT + 8 + rng() * 22, 12 + rng() * 12]);
    });
    for (const q of A) {
      q[3] = q[2] * 0.8;
    }
    c.frondaison(A, V, { r: 5.5, pas: 5.4, graine: 4 });
    seme(-12, L + 12, 10, (x) => {
      B.push([x, HAUT - 4 + rng() * 13 + (abs(x - 250) > 90 ? 8 : 0), 11 + rng() * 11]);
    });
    for (const q of B) {
      [q[2], q[3]] = [q[2] * 1.25, q[2] * 0.85];
    }
    c.frondaison(B, FEUILLE, { r: 6, pas: 5.4, graine: 7 });
  });
  boucle(
    'milieu',
    'lianes',
    (c) => {
      graine(8);
      seme(0, L, 13, (x) => {
        const h = 12 + rng() * 40,
          y0 = HAUT + 14 + rng() * 10;
        for (let j = 0; j <= h; j++) {
          const X = x + sin(TR + x * 0.06) * (j / h) ** 2 * h * 0.09;
          c.px(FEUILLE[1 + floor((j / h) * 2.9)], X, y0 + j);
          if (mod(j, 5) === 2) {
            c.px(FEUILLE[3], X - 1, y0 + j, 1);
            c.px(FEUILLE[4], X + 1, y0 + j + 1);
          }
        }
        if (h > 40) {
          c.px('#ffd6e8', x + sin(TR + x * 0.06) * h * 0.09 - 1, y0 + h, 3, 2);
          c.px('#f08cb4', x + sin(TR + x * 0.06) * h * 0.09, y0 + h + 2);
        }
      });
    },
    { n: 20, s: 6 },
  );
  const champignon = (c: Calque, x: number, bas: number, h: number, l: number, R: Rampe, taches: number[][]) => {
    c.colonne(
      x,
      bas - h,
      bas + 1,
      (y) => l * 0.11 + max(0, (y - bas + h * 0.4) / (h * 0.4)) ** 2 * l * 0.06 + 1,
      PIED,
      (_, y) => 0.06 - max(0, 1 - (y - bas + h) / 6) * 0.4,
    );
    c.px(PIED[3], x - l * 0.16, bas - h * 0.72, l * 0.32 + 1, 2);
    c.px(PIED[1], x - l * 0.14, bas - h * 0.72 + 2, l * 0.28 + 1, 1);
    const y0 = bas - h,
      e = l / 2;
    // lamelles
    c.peint(PIED, x - e, y0 - 2, x + e + 1, y0 + l * 0.14, (X, Y) => {
      const u = (X - x) / (e * 0.92),
        v = (Y - y0) / (l * 0.13);
      if (u * u + v * v > 1) {
        return NaN;
      }
      return 0.3 + (mod(X, 3) === 0 ? -0.2 : 0) - v * 0.1;
    });
    c.peint(
      R,
      x - e,
      y0 - l * 0.5,
      x + e + 1,
      y0 + 3,
      (X, Y) => {
        const u = (X - x) / e;
        const v = (Y - y0 - 1.5 + u * u * -1.2) / (l * 0.46);
        if (v > 0 || u * u + v * v > 1) {
          return NaN;
        }
        for (const q of (taches)) {
          const a = (u - q[0]) / q[2],
            b = (v - q[1]) / (q[2] * (1 - abs(q[1]) * 0.25));
          if (a * a + b * b < 1) {
            return 0.98 - max(0, u) * 0.25;
          }
        }
        return eclat(u * 0.95, v * 0.8) * 1.02 + (v > -0.12 ? -0.16 : 0);
      },
      0.45,
    );
  };
  const TA = [[-0.55, -0.3, 0.13], [-0.18, -0.62, 0.17], [0.22, -0.3, 0.15], [0.5, -0.55, 0.12], [0.75, -0.2, 0.09], [-0.85, -0.12, 0.08]];
  fixe('sol', 'champignons', (c) => {
    for (const q of [
      [98, 46, 58, BLEU],
      [122, 20, 26, BLEU],
      [80, 13, 18, ROUGE],
      [186, 28, 36, ROUGE],
      [206, 14, 20, OR],
      [285, 22, 30, OR],
      [302, 11, 16, BLEU],
      [392, 56, 70, OR],
      [372, 20, 26, ROUGE],
      [420, 24, 30, ROUGE],
      [470, 30, 40, BLEU],
      [4, 34, 44, ROUGE],
    ] as const) {
      champignon(c, q[0], SOL + 3, q[1], q[2], q[3], TA);
    }
    // deux sont habités
    for (const q of [[98, 46], [392, 56]] as const) {
      const x = q[0];
      c.colonne(x, SOL - 12, SOL + 3, 4.5, TERRE, (u, _y) => -0.05 + (mod(floor(u * 3), 2) === 0 ? -0.12 : 0.05));
      c.px(TERRE[5], x - 4, SOL - 13, 9);
      c.px('#ffd23f', x + 2, SOL - 5);
      c.px(TERRE[0], x - 3, SOL - q[1] * 0.58 - 1, 6, 6);
      c.px('#ffe48a', x - 2, SOL - q[1] * 0.58, 4, 4);
      c.px(TERRE[2], x, SOL - q[1] * 0.58, 1, 4);
      c.trait(
        [[x + 13, SOL + 2], [x + 13, SOL - 12], [x + 9, SOL - 14]],
        1.4,
        1.2,
        TERRE,
      );
      c.px('#ffb04a', x + 8, SOL - 12, 3, 4);
      c.px('#fff0b0', x + 9, SOL - 11, 1, 2);
    }
  });
  boucle(
    'sol',
    'halos des lanternes',
    (c) => {
      for (const x of [98, 392] as const) {
        c.halo(x + 9, SOL - 10, 17 + sin(TR * 2), '#ffc460', choix(0.3, 0.75, 0.75));
      }
    },
    { n: 12, s: 3 },
  );
  sol(
    {
      herbe: MOUSSE,
      chemin: TERRE,
      bas: lum(['#0c1a20', '#11262a', '#183634', '#22493e', '#32634a']),
      cailloux: lum(['#3a4048', '#5a6468', '#82908c', '#aab8a8', '#d8e2c8']),
      nb: 60,
    },
    (c) => {
      for (let i = 1; i <= 60; i++) {
        const x = rng() * L,
          y = SOL + 5 + rng() * 11;
        c.px(['#a8803c', '#7c8c40', '#c06a34'][mod(i, 3)], x, y, 2);
      }
      // racines qui percent le talus
      for (let i = 1; i <= 5; i++) {
        const x = rng() * L,
          s = rng() < 0.5 ? -1 : 1;
        c.trait(
          [[x, SOL + 15], [x + s * 9, SOL + 22], [x + s * 15, SOL + 33 + rng() * 9], [x + s * 26, SOL + 40 + rng() * 12]],
          4,
          1,
          lum(['#1a2426', '#2c3a34', '#435244', '#5e6c54']),
        );
      }
    },
  );
  boucle(
    'sol',
    'fougères',
    (c) => {
      graine(5);
      prairie(c, SOL + 3, MOUSSE, 0.35, 7);
      for (const q of [[64, 17], [170, 15], [226, 13], [262, 11], [332, 18], [456, 14]] as const) {
        for (let k = -3; k <= 3; k++) {
          const h = q[1] * (1 - abs(k) * 0.08);
          for (let i = 0; i <= h; i++) {
            const p = i / h;
            const x = q[0] + k * p * 4.6 + souffle(q[0]) * p * p * 2.4;
            const y = SOL + 3 - i * (1 - abs(k) * 0.13) + (p * k * 0.62) ** 2 * 1.6;
            c.px(MOUSSE[1 + floor(p * 2.5)], x, y);
            const l = (1 - p) * 3.6 + 0.6;
            if (mod(i, 2) === 0) {
              for (let z = 1; z <= l; z++) {
                c.px(MOUSSE[min(5, 2 + floor(p * 2) + (z > l - 1 ? 1 : 0)) - 1], x - z, y + z * 0.4);
                c.px(MOUSSE[1 + floor(p * 2)], x + z, y + z * 0.4);
              }
            }
          }
        }
      }
    },
    { n: 24, s: 5 },
  );
  boucle(
    'sol',
    'premier plan',
    (c) => {
      graine(11);
      const B = lum(['#0a161c', '#0f2226', '#16322f', '#1f463a', '#2f6046']);
      buissons(
        c,
        [[6, 262, 22], [60, 276, 15], [140, 279, 13], [250, 280, 12], [352, 278, 15], [430, 272, 18], [474, 258, 22]],
        B,
      );
      for (let x = 0; x <= L; x += 3.4) {
        const d = bruit(x / 26, 21);
        if (d > 0.45) {
          brin(c, x, BAS, 9 + d * 22 * rng(), B, 1 + floor(rng() * 2));
        }
      }
      for (const q of [[108, 252, 9, 15], [120, 256, 6, 10], [316, 250, 10, 16], [304, 255, 6, 9], [214, 257, 6, 10]] as const) {
        champignon(c, q[0], q[1], q[2], q[3], voile(BLEU, B[0], 0.35), TA);
        c.halo(q[0], q[1] - q[2], q[3] * 0.9, '#5fe8c8', 0.4 + 0.15 * sin(TR + q[0]));
      }
    },
    { n: 24, s: 6 },
  );
  air('lucioles', 46, (c, i, a, b, f) => {
    const x = a * L + sin(TR + f * 6.3) * 9,
      y = 40 + b * 200 + sin(TR * 2 + f * 9) * 4;
    const v = sin(TR + f * 40);
    if (v > -0.3) {
      if (v > 0.3 && mod(i, 2) === 0) {
        c.halo(x, y, 6, '#e8ff8a', 0.7);
      }
      c.px(v > 0.3 ? '#fffbd0' : '#d8e86a', x, y, mod(i, 5) === 0 ? 2 : 1, mod(i, 5) === 0 ? 2 : 1);
    }
  });
}
