import { type Rampe, sin, cos, floor, abs, max, pi, mod, rangs, graine, rng, hache, bruit, voile, roche, type Calque } from '../pinceau';
import { L, SOL, AV, TR, nuit, fixe, boucle, vif, choix, lum, voileau, ciel, astre, sol, air } from '../scene';

export function desert() {
  const SABLE = lum(['#8a5040', '#b4744c', '#d89c60', '#f0c07c', '#fbdca0', '#fff2cc']);
  const ROC = lum(['#4c2434', '#743c40', '#a05c4c', '#c8825c', '#e4a878', '#f8d0a0']);
  const MESA = lum(['#5c2c40', '#84404c', '#ac5c58', '#cc8068', '#e8a884']);
  const OS = lum(['#7c6458', '#b09880', '#dcc8a4', '#f6e8c8', '#fffcec']);
  const CACT = lum(['#17363a', '#235048', '#387254', '#5c985c', '#94bc6c', '#d0e08c']);
  const BOIS = lum(['#3a2224', '#5c3a30', '#845a40', '#ac7e54', '#d4a878']);
  const AIR = choix('#f4deb0', '#f8b474', '#5c3c68');
  const NU = choix(['#c8d4d0', '#e4e8d8', '#f8f4e0', '#ffffff'], ['#a04c68', '#d87468', '#f8a474', '#ffdc9c'], ['#241a44', '#3a2858', '#583c70', '#7c5c84']);
  ciel(
    {
      jour: ['#2f78b4', '#4c98c8', '#78b8d4', '#a8d4d4', '#d8e4c4', '#f6e8b8', '#fff4cc'],
      couchant: ['#4c2c64', '#84406c', '#bc5864', '#e4805c', '#f6ac68', '#fcd48c', '#fff0b8'],
      nuit: ['#0c0824', '#1a1038', '#2c1c4c', '#442c5e', '#603e6c', '#805674', '#a4747c'],
    },
    176,
    0.34,
  );
  astre(choix(25, 25, 17));
  fixe(
    'ciel',
    'nuages',
    (c) => {
      c.cirrus(250, 34, 190, 5, NU);
      c.cirrus(20, 86, 130, 4, NU);
      c.cirrus(330, 72, 140, 4, NU);
      c.cirrus(180, 104, 120, 3, NU);
    },
    { derive: 1.2 },
  );
  fixe('loin', 'mesas', (c) => {
    const mesa = (x: number, l: number, h: number, V: number) => {
      const s = mod(x, 31);
      c.peint(voile(MESA, AIR, V), x - 26, SOL - h - 3, x + l + 26, SOL, (X, Y) => {
        const p = (SOL - Y) / h;
        if (p > 1 - (bruit(X / 9 + s, 2) - 0.5) * 0.09) {
          return NaN;
        }
        // éboulis au pied, falaise au-dessus
        const e = p < 0.38 ? ((0.38 - p) / 0.38) ** 1.5 * 24 : -2 * p;
        const a = x - e + (bruit(Y / 5, s) - 0.5) * 4,
          b = x + l + e + (bruit(Y / 5, s + 7) - 0.5) * 4;
        if (X < a || X > b) {
          return NaN;
        }
        const u = (X - a) / (b - a);
        const strate = (bruit(3, Y / 2.6 + bruit(X / 40, 1) * 2) - 0.5) * 0.44;
        const faille = p > 0.3 ? (abs(bruit(X / 7 + s, Y / 60) - 0.5) < 0.06 ? -0.24 : (bruit(X / 5 + s, Y / 40) - 0.5) * 0.4) : (bruit(X / 3, Y / 3) - 0.5) * 0.25;
        return 0.74 - u * 0.42 + strate * (p > 0.3 ? 1 : 0.5) + faille + (p > 0.95 ? 0.15 : 0);
      });
    };
    mesa(176, 26, 42, 0.55);
    mesa(218, 60, 34, 0.55);
    mesa(420, 70, 46, 0.5);
    mesa(-14, 58, 56, 0.5);
    mesa(100, 48, 74, 0.24);
    mesa(156, 15, 60, 0.26);
    mesa(440, 60, 62, 0.22);
    c.brume(SOL - 40, SOL, AIR, 0.6);
  });
  const dunes = (c: Calque, haut: number, onde: number, R: Rampe) => {
    c.collines(SOL + 2, haut, onde, R, (x, _y, d) => sin(d * 1.5 + sin(x / 15) * 2.4 + x * 0.06) * 0.09 + sin((x / onde) * 1.7 + 1 + d / 14) * 0.12);
  };
  fixe('loin', 'dunes lointaines', (c) => {
    dunes(c, 38, 66, voile(SABLE, AIR, 0.3));
  });
  boucle(
    'loin',
    'caravane',
    (c) => {
      const k = voile(ROC, AIR, 0.15)[1];
      for (let i = 0; i <= 3; i++) {
        const x = 262 - i * 13;
        const y = SOL - 27 - floor(sin((x + 40) / 30) * 1.4 + 0.5);
        const p = sin(TR * 3 + i * 1.5);
        c.px(k, x, y - 5, 8, 3);
        c.px(k, x + 2, y - 7, 2, 2);
        c.px(k, x + 5, y - 6, 2, 1);
        c.px(k, x + 8, y - 8, 1, 4);
        c.px(k, x + 8, y - 9, 3, 2);
        c.px(k, x + (p > 0 ? 0 : 1), y - 2, 1, 3);
        c.px(k, x + 2, y - 2, 1, 3);
        c.px(k, x + 5, y - 2, 1, 3);
        c.px(k, x + (p > 0 ? 7 : 6), y - 2, 1, 3);
        if (i > 0) {
          c.px(['#c8403c', '#3c88a8', '#e0a030'][i - 1], x + 2, y - 8, 4, 3);
        }
      }
    },
    { n: 16, s: 2.4 },
  );
  const X0 = 322,
    B = SOL + 2,
    HT = 116;
  const YO = B - HT * 0.56;
  fixe('milieu', 'colosse', (c) => {
    const grain = (x: number, y: number, k = 0.6) => roche(x, y, 13, 2, 0.8) * k + (bruit(x / 3, y / 3) - 0.5) * 0.16;
    // épaules ensevelies
    c.peint(ROC, X0 - 84, B - 34, X0 + 86, B, (x, y) => {
      const u = (x - X0) / 84,
        v = (B - y) / (30 + 4 * bruit(x / 9, 1));
      if (u * u + v * v > 1) {
        return NaN;
      }
      return 0.62 - u * 0.3 - (1 - v) * 0.1 + grain(x, y);
    });
    // la coiffe, en pans rayés
    c.peint(ROC, X0 - 58, B - HT, X0 + 60, B - 8, (x, y) => {
      const p = (y - B + HT) / (HT - 8);
      const e = 30 + p ** 0.8 * 25 - max(0, 0.16 - p) ** 1.4 * 190;
      const u = (x - X0) / e;
      if (abs(u) > 1 || p < 0 || e < 2) {
        return NaN;
      }
      const raie = sin((y + abs(x - X0) * 0.35) * 0.72) > 0.2 ? -0.13 : 0.05;
      return 0.72 - max(0, u) * 0.5 - max(0, -u - 0.8) * 0.5 + raie + grain(x, y, 0.35);
    });
    // le visage
    c.peint(ROC, X0 - 34, B - HT + 18, X0 + 36, B - 4, (x, y) => {
      const v = (y - (B - HT * 0.47)) / (HT * 0.42);
      const e = 31 * (1 - max(0, v) ** 2.4 * 0.42) * (1 - max(0, -v - 0.55) ** 2 * 0.9);
      const u = (x - X0) / e;
      if (abs(u) > 1 || abs(v) > 1) {
        return NaN;
      }
      // joues, tempes, ombre à droite
      const joue = max(0, 1 - ((abs(u) - 0.5) / 0.34) ** 2 - ((v - 0.25) / 0.32) ** 2) * 0.14;
      return 0.74 - max(0, u + 0.1) * 0.42 + joue - max(0, abs(u) - 0.82) * 0.9 + grain(x, y, 0.5);
    });
    // le bandeau gravé et son disque
    c.peint(
      ROC,
      X0 - 34,
      B - HT + 18,
      X0 + 36,
      B - HT + 31,
      (x, y) => {
        const u = (x - X0) / 33;
        const yc = y - (B - HT + 19) - u * u * 3;
        if (abs(u) > 1 || yc < 0 || yc > 9) {
          return NaN;
        }
        return 0.82 - max(0, u) * 0.35 + (((yc < 1 || yc > 8) && 0.12) || ((mod(floor((x - X0) / 4), 2) === 0) === yc > 4 && -0.3) || 0);
      },
      0.4,
    );
    c.boule(X0, B - HT + 22, 8, 8, ['#5c2c1c', '#a85c24', '#e0983c', '#fbd06c', '#fff4c0'], (_, _1, u, v) => {
      const d = u * u + v * v;
      return (d > 0.62 && 0.12) || (d > 0.3 && -0.25) || 0.1;
    });
    // arcades, orbites
    for (let s = -1; s <= 1; s += 2) {
      const x = X0 + s * 14;
      c.peint(ROC, x - 11, YO - 7, x + 12, YO + 7, (a, b) => {
        const u = (a - x) / 10.5,
          v = (b - YO) / 6;
        if (u * u + v * v > 1) {
          return NaN;
        }
        return 0.1 + v * 0.14 + (v > 0.6 ? 0.25 : 0);
      });
      c.peint(ROC, x - 13, YO - 13, x + 14, YO - 3, (a, b) => {
        const u = (a - x) / 13;
        const v = (b - YO + 9 - u * s * -2.4 - u * u * 2.6) / 3.6;
        if (abs(u) > 1 || abs(v) > 1) {
          return NaN;
        }
        return 0.78 - v * 0.3 - (s > 0 ? 0.24 : 0) + grain(a, b, 0.3);
      });
    }
    // le nez, cassé
    c.poly(
      [[X0 - 4, YO - 6], [X0 + 4, YO - 6], [X0 + 9, YO + 21], [X0 + 2, YO + 25], [X0 - 9, YO + 21]],
      ROC,
      (x, y) => (x < X0 + 1 ? 0.88 : 0.36) + grain(x, y, 0.3) - (y > YO + 20 ? 0.3 : 0),
    );
    c.px(ROC[0], X0 - 7, YO + 23, 4, 1);
    c.px(ROC[0], X0 + 4, YO + 23, 4, 1);
    // la bouche
    c.peint(ROC, X0 - 15, YO + 29, X0 + 17, YO + 41, (x, y) => {
      const u = (x - X0) / 15;
      const v = y - YO - 34.5 + u * u * 1.2;
      if (abs(u) > 1 || abs(v) > 4.4 * (1 - u * u * 0.75)) {
        return NaN;
      }
      if (abs(v) < 0.7) {
        return 0.05;
      }
      return (v < 0 ? 0.52 : 0.8) - max(0, u) * 0.25;
    });
    // fissures, lichens
    for (const q of [
      [[-20, -92], [-14, -80], [-19, -70], [-13, -62], [-16, -50]],
      [[24, -84], [20, -70], [27, -58], [22, -44], [26, -34]],
      [[-30, -40], [-22, -34], [-24, -24], [-16, -18]],
      [[34, -30], [44, -24], [42, -12]],
    ] as const) {
      const P: number[][] = [];
      for (const [i, w] of rangs<readonly number[]>(q)) {
        P[i - 1] = [X0 + w[0], B + w[1]];
      }
      c.trait(P, 2, 1, [ROC[0], ROC[0], ROC[1]]);
      for (const w of (q)) {
        c.px(ROC[4], X0 + w[0] + 2, B + w[1], 1, 3);
      }
    }
    // un pan de coiffe manque
    c.rocher(X0 + 70, B + 3, 26, 17, ROC);
    c.rocher(X0 + 90, B + 3, 14, 9, ROC);
    c.rocher(X0 - 76, B + 3, 20, 12, ROC);
  });
  boucle(
    'milieu',
    "l'œil s'éveille",
    (c) => {
      const v = 0.5 + 0.5 * sin(TR);
      for (let s = -1; s <= 1; s += 2) {
        const x = X0 + s * 14;
        c.peint(['#1c6c7c', '#3cb8c0', '#7ff0e8', '#eaffff'], x - 5, YO - 3, x + 6, YO + 4, (a, b) => {
          const u = (a - x) / 5,
            w = (b - YO - 0.5) / (1 + 2.4 * v);
          if (u * u + w * w > 1) {
            return NaN;
          }
          return (1 - u * u - w * w) * 0.8 + v * 0.3;
        });
        c.halo(x, YO, 20, '#6ff0e4', 0.35 + 0.65 * v, 0.8);
      }
    },
    { n: 24, s: 6 },
  );
  fixe('milieu', 'main dressée', (c) => {
    const x = 74;
    const g = (a: number, b: number) => roche(a, b, 9, 5, 0.9) * 0.55;
    c.colonne(
      x,
      SOL - 26,
      SOL + 4,
      (y) => 12 + (y - SOL + 26) * 0.06,
      ROC,
      (_, y, X) => 0.02 + g(X, y),
    );
    c.peint(ROC, x - 17, SOL - 54, x + 18, SOL - 22, (X, Y) => {
      const u = (X - x) / 16,
        v = (Y - SOL + 38) / 16;
      if (abs(u) ** 3 + abs(v) ** 3 > 1) {
        return NaN;
      }
      return 0.72 - u * 0.3 - v * 0.08 + g(X, Y);
    });
    for (const q of ([[-13, 28, -3], [-5, 36, -1], [4, 35, 1], [12, 27, 4]] as const)) {
      const a = x + q[0],
        h = q[1];
      c.trait(
        [
          [a, SOL - 48],
          [a + q[2] * 0.5, SOL - 48 - h * 0.5],
          [a + q[2], SOL - 48 - h],
        ],
        7.4,
        6,
        ROC,
        (X, Y) => {
          const j = (SOL - 48 - Y) / h;
          return (abs(j - 0.36) < 0.03 || abs(j - 0.7) < 0.03 ? -0.3 : 0) + g(X, Y) * 0.6;
        },
      );
    }
    c.trait(
      [[x + 14, SOL - 34], [x + 23, SOL - 44], [x + 26, SOL - 56]],
      8,
      6,
      ROC,
      (X, Y) => g(X, Y) * 0.6 - 0.06,
    );
    // un bracelet d'or usé
    c.colonne(x, SOL - 23, SOL - 17, 13, ['#5c2c1c', '#a85c24', '#e0983c', '#fbd06c', '#fff4c0'], (_u, _y, X) => (mod(X, 5) === 0 ? -0.2 : 0));
  });
  fixe('milieu', 'dunes proches', (c) => {
    dunes(c, 20, 47, SABLE);
    // colonnes d'un temple perdu
    for (const q of [[196, 40], [220, 24], [240, 52]] as const) {
      const x = q[0],
        h = q[1];
      c.colonne(x, SOL - h, SOL + 4, 5.5, ROC, (u, y) => 0.06 + (mod(floor((u + 1) * 3.5), 2) === 0 ? -0.1 : 0.04) + (mod(y - SOL, 13) === 0 ? -0.24 : 0));
      if (h > 30) {
        c.px(ROC[4], x - 8, SOL - h - 3, 17, 3);
        c.px(ROC[1], x - 8, SOL - h, 17);
        c.px(ROC[2], x + 3, SOL - h - 3, 6, 3);
      }
    }
    c.poly(
      [[234, SOL - 55], [258, SOL - 55], [254, SOL - 63], [234, SOL - 63]],
      ROC,
      (x, y) => 0.7 + roche(x, y, 8, 4),
    );
    c.rocher(207, SOL + 4, 13, 7, ROC);
  });
  fixe('sol', 'bord du chemin', (c) => {
    const cactus = (x: number, h: number, k: number[][]) => {
      const cote = (a: number, _b: number) => {
        return mod(floor(a - x), 3) === 0 ? -0.14 : 0;
      };
      for (const q of k) {
        c.trait(
          [
            [x, SOL - h * q[1] + 6],
            [x + q[0] * 10, SOL - h * q[1] + 4],
            [x + q[0] * 11, SOL - h * q[1] - h * q[2]],
          ],
          6,
          5.4,
          CACT,
          cote,
        );
      }
      c.trait(
        [[x, SOL + 3], [x, SOL - h]],
        8.5,
        8,
        CACT,
        cote,
      );
      for (let i = 1; i <= h * 0.8; i++) {
        c.px(CACT[5], x - 4 + hache(i, x) * 8, SOL - h + hache(x, i) * h);
      }
      c.px('#ff8fb0', x - 2, SOL - h - 6, 4, 3);
      c.px('#ffd0dc', x - 1, SOL - h - 6, 2, 1);
      c.px('#ff8fb0', x + k[0][0] * 11 - 1, SOL - h * k[0][1] - h * k[0][2] - 4, 3, 2);
    };
    cactus(118, 44, [[-1, 0.52, 0.3], [1, 0.38, 0.42]]);
    cactus(452, 58, [[1, 0.5, 0.34], [-1, 0.34, 0.26]]);
    cactus(140, 20, [[1, 0.5, 0.3]]);
    // les côtes d'une bête immense
    for (let i = 0; i <= 6; i++) {
      const x = 388 - i * 14 - 86,
        h = 34 * (1 - abs(i - 3) * 0.09);
      const P: number[][] = [];
      for (let a = 0; a <= 8; a++) {
        const w = (a / 8) * 1.9;
        P.push([x - 226 + sin(w) * 13, SOL + 4 - (1 - cos(w)) * h * 0.76]);
      }
      c.trait(P, 4.4, 1.6, OS);
    }
    for (const x of [176, 288, 420] as const) {
      for (let i = 1; i <= 9; i++) {
        const a = x + rng() * 16;
        c.trait(
          [[a, SOL + 3], [a + (rng() - 0.5) * 9, SOL - 5 - rng() * 7]],
          1.2,
          1,
          [BOIS[2], BOIS[3], BOIS[4]],
        );
      }
    }
    // jarre brisée
    c.boule(272, SOL - 2, 7, 7, lum(['#5c2430', '#944438', '#cc7048', '#f0a878']), (_, _1, _u, v) => (abs(v) < 0.16 ? -0.24 : 0));
    c.px(BOIS[0], 269, SOL - 10, 7, 2);
    c.px(lum(['#cc7048'])[0], 268, SOL - 11, 9);
  });
  sol(
    {
      herbe: voile(SABLE, SABLE[4], 0.2),
      chemin: SABLE,
      lisse: true,
      bas: lum(['#2c1c28', '#4a2c34', '#744840', '#a06c50', '#c89464', '#e4b880']),
      cailloux: ROC,
      nb: 46,
      talus: (x, y, v) => {
        const w = y + bruit(x / 40, 4) * 13 + sin(x / 33) * 3;
        return 0.92 - v * 0.82 + sin(w * 0.95) * 0.075 + (bruit(x / 50, w / 9) - 0.5) * 0.3 + (bruit(x / 2, y / 2) - 0.5) * 0.1;
      },
    },
    (c) => {
      const V = voile(OS, '#3a2430', 0.3);
      c.boule(150, 246, 11, 9, V);
      c.boule(158, 249, 8, 6, V);
      c.px('#2c1c28', 147, 244, 4, 4);
      c.px('#2c1c28', 156, 245, 2, 2);
      for (let i = 0; i <= 3; i++) {
        c.px('#2c1c28', 154 + i * 3, 253, 1, 2);
      }
      for (const q of [[60, 252, 26, 11], [300, 262, 34, 14], [326, 264, 16, 8], [436, 250, 22, 10]] as const) {
        c.rocher(q[0], q[1], q[2], q[3], voile(ROC, '#2c1c28', 0.35));
      }
    },
  );
  boucle(
    'ciel',
    'vautours',
    (c) => {
      if (nuit > 0.4) {
        return;
      }
      for (const [i, q] of rangs([[390, 46, 26], [372, 62, 18]] as const)) {
        const w = TR + i * 2.4;
        const x = q[0] + cos(w) * q[2],
          y = q[1] + sin(w) * q[2] * 0.28;
        const k = choix('#5c4450', '#4c2440', '');
        c.px(k, x, y, 3, 2);
        for (let s = -1; s <= 1; s += 2) {
          c.px(k, x + 1 + s * 3, y - 1, 3);
          c.px(k, x + 1 + s * 6, y - 2 + (sin(w * 2) > 0.5 ? 1 : 0), 3);
        }
      }
    },
    { n: 40, s: 9 },
  );
  vif(
    'air',
    'vent de sable',
    (c) => {
      graine(4);
      for (let i = 1; i <= 40; i++) {
        const v = 1 + mod(i, 2),
          y = SOL - 12 + rng() ** 0.7 * 66,
          l = 12 + rng() * 40;
        const x = mod(rng() + AV * v, 1) * (L + 120) - 60;
        for (let a = 0; a <= l; a++) {
          voileau(c, x + a, y + sin((x + a) / 16) * 1.6, '#ffeec4', sin((a / l) * pi) * choix(0.55, 0.55, 0.22));
        }
      }
    },
    { s: 6 },
  );
  vif(
    'air',
    'virevoltant',
    (c) => {
      const p = AV;
      const x = -20 + p * (L + 40),
        y = SOL + 5 - abs(sin(p * pi * 9)) * 14;
      for (let a = 0; a <= 90; a++) {
        const w = a * 2.4 + p * 40;
        const r = 2 + (mod(a * 7, 11) / 11) * 6;
        c.px(BOIS[1 + mod(a, 4)], x + cos(w) * r, y - 5 + sin(w) * r);
      }
      for (let i = -5; i <= 5; i++) {
        voileau(c, x + i, SOL + 7, '#5c3028', 0.4);
      }
    },
    { s: 12 },
  );
  air('poussière', 26, (c, i, a, b, f) => {
    c.px(mod(i, 3) === 0 ? '#fff4d0' : '#f6d090', mod(a + AV * (1 + mod(i, 2)), 1) * L, 50 + b * 190 + sin(TR + f * 6) * 4);
  });
}
