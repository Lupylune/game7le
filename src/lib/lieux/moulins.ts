import { sin, cos, floor, sqrt, abs, max, pi, mod, rangs, graine, rng, hache, bruit, mele, voile, eclat, maconnerie } from '../pinceau';
import { L, SOL, AV, TR, nuit, fixe, boucle, choix, lum, ciel, astre, sol, brin, fleur, buissons, air, fumee } from '../scene';

export function moulins() {
  const NU = choix(
    ['#8fb0d0', '#b8cfe4', '#dae8f0', '#f4f8f6', '#ffffff'],
    ['#8c6490', '#c47e90', '#ec9c86', '#fcc894', '#fff2c8'],
    ['#16224a', '#22315e', '#344674', '#4c608c', '#6e82a8'],
  );
  const MONT = lum(['#5f7f9f', '#7698b2', '#92b2c4', '#b0cbd4', '#cfe0de']);
  const NEI = lum(['#9fb8cc', '#c8dae4', '#eef4f2', '#ffffff']);
  const PRE = lum(['#2c5a40', '#3f7a48', '#5f9c52', '#8cbc60', '#bcd878', '#e4f09c']);
  const BLE = lum(['#7a4e24', '#a8742c', '#d09c38', '#ecc050', '#fbdc7c', '#fff4b8']);
  const CHAUX = lum(['#7a6258', '#a48a74', '#ccb494', '#ead8b4', '#fbf0d4', '#fffcee']);
  const TOIT = lum(['#4c1a28', '#7c2c30', '#ac4638', '#d46a48', '#f09a68', '#ffc890']);
  const BOIS = lum(['#2e1c22', '#4e3230', '#74503e', '#9c7450', '#c49c6c', '#e8c894']);
  const PIERRE = lum(['#45424e', '#66626c', '#8c8788', '#b2aca2', '#d6cfbc']);
  const TERRE = lum(['#5a3c30', '#805a40', '#a87c54', '#cca070', '#e8c490', '#fce4b4']);
  const AIR = choix('#cfe2dc', '#f0b890', '#30466c');
  ciel(
    {
      jour: ['#3a74bc', '#5894d2', '#80b4e0', '#acd0e6', '#d4e6dc', '#f6eec8'],
      couchant: ['#3e4884', '#6c5c94', '#a46c94', '#dc8480', '#f6ac78', '#fcd894'],
      nuit: ['#080e24', '#0f1a3a', '#192a52', '#28406a', '#3c587e', '#587490'],
    },
    170,
  );
  astre(14);
  fixe(
    'ciel',
    'nuages',
    (c) => {
      c.cirrus(150, 16, 150, 4, NU);
      c.cirrus(330, 26, 120, 4, NU);
      c.cumulus(196, 116, 80, 22, voile(NU, AIR, 0.3));
      c.cumulus(-20, 128, 90, 24, voile(NU, AIR, 0.35));
      c.cumulus(372, 122, 120, 28, voile(NU, AIR, 0.3));
      c.cumulus(6, 66, 108, 40, NU);
      c.cumulus(286, 58, 138, 46, NU);
      c.cumulus(210, 78, 56, 18, NU);
    },
    { derive: 1.4 },
  );
  fixe('loin', 'montagnes', (c) => {
    c.massif(SOL - 22, 60, 60, voile(MONT, AIR, 0.35), { neige: 0.4, blancs: voile(NEI, AIR, 0.2), min: 0.4 });
    c.brume(SOL - 70, SOL - 22, AIR, 0.8);
  });
  let Y1, Y2;
  fixe('loin', 'collines lointaines', (c) => {
    const V = voile(PRE, AIR, 0.38);
    // des champs en damier, chacun ses sillons
    const champs = (x: number, y: number, d: number) => {
      const u = floor((x + d * 1.4) / 34),
        v = floor(d / 7);
      const h = hache(u, v);
      return (h - 0.5) * 0.42 + (mod(x + d * 1.4, 34) < 1.5 ? -0.22 : 0) + (h > 0.5 ? (mod(floor(x + y * 2), 4) < 2 ? 0.07 : -0.07) : 0);
    };
    Y1 = c.collines(SOL, 66, 74, V, champs);
    for (let i = 1; i <= 46; i++) {
      const x = rng() * L;
      c.feuillage([[x, Y1(x) - 1 + rng() * 10, 3 + rng() * 2.5]], voile(PRE, AIR, 0.3));
    }
    Y2 = c.collines(SOL, 44, 58, voile(PRE, AIR, 0.14), champs);
    for (let i = 1; i <= 30; i++) {
      const x = rng() * L;
      c.feuillage([[x, Y2(x) - 2 + rng() * 14, 4 + rng() * 3]], voile(PRE, AIR, 0.1));
    }
    // un village et son clocher
    for (const q of ([[196, 9], [207, 7], [216, 10], [230, 7], [240, 9]] as const)) {
      const x = q[0],
        y = Y2(q[0]) + 5,
        l = q[1];
      c.px(CHAUX[3], x, y - 7, l, 7);
      c.px(CHAUX[1], x + l - 2, y - 7, 2, 7);
      c.poly(
        [[x - 1, y - 7], [x + l + 1, y - 7], [x + l - 2, y - 12], [x + 2, y - 12]],
        TOIT,
        (a) => (a < x + l * 0.5 ? 0.7 : 0.4),
      );
      c.px(choix(BOIS[1], '#ffd86a', '#ffd86a'), x + 2, y - 5, 2, 2);
    }
    const y = Y2(224) + 4;
    c.px(CHAUX[3], 223, y - 19, 5, 19);
    c.px(CHAUX[1], 226, y - 19, 2, 19);
    c.poly(
      [[222, y - 19], [229, y - 19], [225.5, y - 30]],
      TOIT,
      (a) => (a < 225 ? 0.7 : 0.35),
    );
    c.px(BOIS[0], 224, y - 16, 2, 3);
  });
  boucle(
    'loin',
    'rivière',
    (c) => {
      const E = choix(['#4a90b0', '#7cc0d0', '#d0f0f0'], ['#7c6a98', '#d89490', '#ffe0a8'], ['#1c3a5c', '#3c6888', '#a8c4d0']);
      for (let y = SOL - 30; y <= SOL; y++) {
        const p = (y - SOL + 30) / 30;
        const x = 268 + sin(p * 5.2) * 17 + p * 16,
          e = 1 + p * p * 11;
        for (let X = floor(x - e); X <= floor(x + e); X++) {
          const s = sin(X * 0.7 + y * 2.3 - TR * 2 + hache(y, 3) * 6);
          c.px(E[((s > 0.72 && 3) || ((abs(X - x) > e - 1.2 || s < -0.3) && 1) || 2) - 1], X, y);
        }
      }
    },
    { n: 20, s: 3 },
  );
  const MO = [[66, 1.16, 0], [372, 1.5, 1.1], [156, 0.74, 2.2], [446, 0.7, 0.6]];
  const hautMoulin = (q: readonly number[]) => {
    return SOL + 2 - 74 * q[1] - (q[1] < 1 ? 18 : 4);
  };
  fixe('milieu', 'moulins', (c) => {
    for (const [i, q] of rangs(MO)) {
      const x = q[0],
        k = q[1];
      let b = SOL + 2 - (k < 1 ? 18 : 4),
        y0 = hautMoulin(q);
      const V = k < 1 ? 0.16 : 0;
      const CX = voile(CHAUX, AIR, V),
        TX = voile(TOIT, AIR, V),
        BX = voile(BOIS, AIR, V),
        PX = voile(PIERRE, AIR, V);
      const demi = (y: number) => {
        return (8 + ((y - y0) / (b - y0)) * 6.5) * k;
      };
      c.colonne(x, y0, b, demi, CX, (_u, y, X) => {
        const s = bruit(X / 5 + i * 9, y / 6);
        // l'enduit s'écaille et montre la brique
        return 0.08 + (s - 0.5) * 0.14 + (s > 0.7 ? maconnerie(X, y, 6, 3, i) - 0.12 : 0);
      });
      c.colonne(
        x,
        b - 13 * k,
        b,
        (y) => demi(y) + 1.2,
        PX,
        (u, y, X) => maconnerie(X + u * u * 3, y, 7, 4, i),
      );
      // la galerie
      const yg = floor(b - 34 * k);
      c.px(BX[1], x - demi(yg) - 5 * k, yg + 2, demi(yg) * 2 + 10 * k, 2);
      c.px(BX[4], x - demi(yg) - 5 * k, yg + 1, demi(yg) * 2 + 10 * k);
      for (let a = -demi(yg) - 5 * k; a <= demi(yg) + 5 * k; a += 4) {
        c.px(BX[2], x + a, yg - 4 * k, 1, 5 * k);
      }
      c.px(BX[4], x - demi(yg) - 5 * k, yg - 4 * k, demi(yg) * 2 + 10 * k);
      for (let s = -1; s <= 1; s += 2) {
        c.trait(
          [[x + s * (demi(yg) + 4 * k), yg + 3], [x + s * demi(yg + 9 * k), yg + 11 * k]],
          1.6,
          1.6,
          BX,
        );
      }
      // porte et fenêtres
      c.colonne(x, floor(b - 15 * k), b, 3.6 * k, BX, (u) => -0.02 + (mod(floor(u * 3 + 9), 2) === 0 ? -0.12 : 0.06));
      c.px(PX[4], x - 4 * k, b - 16 * k, 8 * k + 1);
      c.px('#ffd23f', x + 1.5 * k, b - 7 * k);
      for (const w of ([[-2, 0.52], [2, 0.72]] as const)) {
        const X = x + w[0] * k,
          Y = y0 + (b - y0) * (1 - w[1]);
        c.px(BX[0], X - 2 * k, Y - 1, 4 * k + 1, 6 * k + 1);
        c.px(choix('#a8d4e0', '#ffdc78', '#ffdc78'), X - 2 * k + 1, Y, 4 * k - 1, 6 * k - 1);
        c.px(BX[1], X, Y, 1, 6 * k - 1);
        c.px(CX[5], X - 2 * k - 1, Y + 6 * k, 4 * k + 3);
      }
      // la calotte de bardeaux
      c.peint(
        TX,
        x - 14 * k,
        y0 - 17 * k,
        x + 14 * k,
        y0 + 2,
        (X, Y) => {
          const p = (Y - y0 + 17 * k) / (18 * k);
          const e = p ** 0.62 * 11 * k;
          const u = (X - x) / max(1, e);
          if (p < 0 || abs(u) > 1) {
            return NaN;
          }
          const r = floor((Y - y0) / 3);
          return eclat(u * 0.92, -0.35) + (mod(Y - y0, 3) === 0 ? -0.18 : 0) + (mod(X + r * 2, 4) === 0 ? -0.1 : 0);
        },
        0.4,
      );
      c.px('#ffd23f', x, y0 - 21 * k, 1, 4 * k);
      c.px('#ffd23f', x - 1, y0 - 20 * k, 3);
    }
  });
  // chacun ses ailes : ainsi les images gardées restent petites
  for (const [i, q] of rangs(MO))
    boucle('milieu', 'ailes', (c) => {
        const x = q[0],
          k = q[1];
        const y = hautMoulin(q) - 5 * k,
          R = 40 * k;
        const V = k < 1 ? 0.16 : 0;
        const BX = voile(BOIS, AIR, V),
          VX = voile(CHAUX, AIR, V);
        const w = (-AV * pi) / 2 + q[2];
        const cs = cos(w),
          sn = sin(w);
        for (let Y = floor(y - R); Y <= floor(y + R); Y++) {
          for (let X = floor(x - R); X <= floor(x + R); X++) {
            const dx = X - x,
              dy = Y - y;
            if (dx * dx + dy * dy < R * R) {
              let a = dx * cs + dy * sn,
                b = -dx * sn + dy * cs;
              for (let _ = 1; _ <= 4; _++) {
                if (a > 0 && b > -1.2 * k && b < 9 * k) {
                  if (b < 1.1 * k) {
                    c.px(BX[((a > R * 0.9 && 2) || (b < 0 && 4) || 2) - 1], X, Y);
                    break;
                  } else if (a > 9 * k && a < R * 0.96) {
                    const g = mod(a, 5 * k),
                      h = mod(b - 1, 4 * k);
                    if (g < 1 || h < 0.9 || b > 8.1 * k) {
                      c.px(BX[2], X, Y);
                    } else if (a < R * (0.62 + i * 0.06)) {
                      c.px(VX[(floor(g) === 1 ? 6 : sn * a > 0 ? 5 : 4) - 1], X, Y);
                    }
                    break;
                  }
                }
                [a, b] = [b, -a];
              }
            }
          }
        }
        c.boule(x, y, 3 * k, 3 * k, BX, () => 0.1);
        c.px('#ffd23f', x - 1, y - 1, 1, 1);
    }, { n: 40, s: 5 + i * 0.4 });
  fixe('milieu', 'chaumières', (c) => {
    for (const [i, q] of rangs([[104, 30], [206, 26], [318, 25], [418, 28]] as const)) {
      let x = q[0],
        l = q[1],
        b = SOL - 7;
      c.peint(CHAUX, x, b - 16, x + l, b, (X, Y) => 0.78 - ((X - x) / l) * 0.26 + (bruit(X / 3, Y / 3) - 0.5) * 0.14);
      for (const a of [0, 0.33, 0.66, 1] as const) {
        c.px(BOIS[1], x + a * (l - 2), b - 16, 2, 16);
      }
      c.px(BOIS[1], x, b - 9, l);
      c.trait(
        [[x + 2, b - 9], [x + l * 0.33, b - 16]],
        1.2,
        1.2,
        BOIS,
      );
      c.trait(
        [[x + l - 2, b - 9], [x + l * 0.7, b - 16]],
        1.2,
        1.2,
        BOIS,
      );
      c.px(PIERRE[1], x - 1, b - 3, l + 2, 3);
      c.px(PIERRE[3], x - 1, b - 3, l + 2);
      c.px(TOIT[1], x + l * 0.74, b - 40, 5, 14);
      c.px(TOIT[3], x + l * 0.74, b - 40, 2, 14);
      c.px(PIERRE[3], x + l * 0.74 - 1, b - 41, 7, 2);
      c.poly(
        [[x - 5, b - 14], [x + l + 5, b - 14], [x + l - 3, b - 32], [x + 3, b - 32]],
        mod(i, 2) === 0 ? TOIT : BLE,
        (X, Y) => {
          const r = floor((Y - b) / 3);
          return 0.74 - ((X - x) / l) * 0.3 + (mod(Y - b, 3) === 0 ? -0.2 : 0) + (mod(X + r * 2, 5) === 0 ? -0.12 : 0) + (Y < b - 30 ? 0.2 : 0);
        },
        0.35,
      );
      c.px(BOIS[1], x + l * 0.42, b - 11, 6, 11);
      c.px(BOIS[3], x + l * 0.42, b - 11, 1, 11);
      for (const a of [0.16, 0.78] as const) {
        const X = x + a * l - 1;
        c.px(BOIS[0], X - 1, b - 13, 5, 5);
        c.px(choix('#a8d4e0', '#ffdc78', '#ffdc78'), X, b - 12, 3, 3);
        c.px(['#e2553f', '#f4a0b4', '#ffd23f', '#e2553f'][i - 1], X - 1, b - 8, 5);
        c.px(PRE[2], X - 1, b - 7, 5);
      }
      c.feuillage(
        [[x - 4, b - 3, 6], [x + l + 5, b - 3, 5], [x + l + 11, b - 2, 5]],
        PRE,
      );
    }
    // arbres au bord des champs
    for (const q of [[24, 24], [190, 20], [296, 26], [470, 28]] as const) {
      const x = q[0],
        h = q[1];
      c.trait(
        [[x, SOL + 2], [x + 1, SOL - h * 0.7]],
        4,
        2.4,
        BOIS,
      );
      c.feuillage(
        [[x, SOL - h, h * 0.42], [x - h * 0.34, SOL - h * 0.72, h * 0.32], [x + h * 0.36, SOL - h * 0.74, h * 0.33]],
        PRE,
      );
    }
  });
  boucle(
    'milieu',
    'fumées',
    (c) => {
      for (const q of ([[104 + 30 * 0.74, 0], [318 + 25 * 0.74, 0.4]] as const)) {
        fumee(c, q[0] + 2, SOL - 39, 44, 2, 7, voile(NU, '#8c8c98', 0.25), 7, 20, 1.25);
      }
    },
    { n: 32, s: 5 },
  );
  sol({ herbe: BLE, chemin: TERRE, bas: lum(['#16281f', '#1e3a2a', '#2c5434', '#44743c', '#669648']), cailloux: PIERRE });
  boucle(
    'sol',
    'blé',
    (c) => {
      graine(5);
      for (let x = 0; x <= L; x += 0.62) {
        const d = bruit(x / 40, 6);
        const h = 6 + d * 8 + rng() * 4;
        const [X, Y] = brin(c, x, SOL + 3, h, BLE, 1 + floor(rng() * 2));
        if (rng() < 0.5) {
          for (let j = 0; j <= 3; j++) {
            c.px(BLE[4 + mod(j, 2)], X - mod(j, 2), Y - 1 + j);
          }
        }
      }
    },
    { n: 24, s: 5 },
  );
  fixe('sol', 'clôture et meules', (c) => {
    for (const x0 of [118, 324] as const) {
      for (let i = 0; i <= 3; i++) {
        const x = x0 + i * 13;
        c.px(BOIS[1], x, SOL - 9, 3, 14);
        c.px(BOIS[4], x, SOL - 9, 1, 14);
        c.px(BOIS[5], x, SOL - 10, 2);
      }
      for (const y of [-6, -1] as const) {
        c.px(BOIS[3], x0 - 4, SOL + y, 50, 2);
        c.px(BOIS[1], x0 - 4, SOL + y + 2, 50);
        c.px(BOIS[5], x0 - 4, SOL + y, 50, 1);
      }
    }
    for (const q of [[250, 10], [268, 7]] as const) {
      const x = q[0],
        r = q[1];
      c.colonne(x + r * 0.5, SOL + 4 - r * 1.8, SOL + 4, r * 0.9, BLE, (_, y) => -0.05 + (hache(floor(y), x) - 0.5) * 0.3);
      c.boule(x - r * 0.3, SOL + 4 - r * 0.9, r * 0.8, r * 0.92, BLE, (_X, _Y, u, v) => (mod(floor(sqrt(u * u + v * v) * 5), 2) === 0 ? 0.08 : -0.12) + 0.08);
    }
    // l'épouvantail
    const x = 292;
    c.px(BOIS[2], x, SOL - 32, 2, 34);
    c.px(BOIS[2], x - 11, SOL - 25, 24, 2);
    c.poly(
      [[x - 7, SOL - 25], [x + 9, SOL - 25], [x + 8, SOL - 9], [x - 6, SOL - 9]],
      lum(['#28386c', '#3c569c', '#6484c8', '#9cb8e8']),
      (X, Y) => 0.7 - (X - x) / 24 + (mod(floor(X / 3) + floor(Y / 3), 2) === 0 ? -0.2 : 0),
    );
    c.px(lum(['#3c569c'])[0], x - 11, SOL - 26, 5, 4);
    c.px(lum(['#3c569c'])[0], x + 8, SOL - 26, 5, 4);
    c.boule(x + 1, SOL - 30, 4.5, 4.5, BLE, () => 0.12);
    c.px(BOIS[0], x - 1, SOL - 31);
    c.px(BOIS[0], x + 2, SOL - 31);
    c.px(BOIS[0], x - 1, SOL - 28, 4);
    c.px(BOIS[1], x - 6, SOL - 35, 14, 2);
    c.px(BOIS[2], x - 3, SOL - 40, 8, 5);
    c.px('#c8403c', x - 3, SOL - 36, 8);
  });
  boucle(
    'sol',
    'coquelicots',
    (c) => {
      graine(9);
      for (let i = 1; i <= 44; i++) {
        const [X, Y] = brin(c, rng() * L, SOL + 4, 6 + rng() * 8, PRE, 2);
        const k = (mod(i, 4) === 0 && '#ffffff') || (mod(i, 4) === 1 && '#6f96ec') || '#ec4a3c';
        c.px(lum([k], 0.7)[0], X - 1, Y - 1, 3, 2);
        c.px(lum([mele(k, '#ffffff', 0.4)], 0.7)[0], X - 1, Y - 1);
      }
    },
    { n: 24, s: 5 },
  );
  boucle(
    'sol',
    'premier plan',
    (c) => {
      graine(11);
      const B = lum(['#101e1a', '#1a3226', '#284a30', '#3e6a3a', '#5a8a44']);
      for (let x = 0; x <= L; x += 1.9) {
        const d = bruit(x / 30, 21);
        const y = SOL + 34 + rng() * 42;
        if (d > 0.3) {
          brin(c, x, y, 7 + d * 12 * rng(), B, 2 + floor(rng() * 2));
        }
      }
      for (let i = 1; i <= 38; i++) {
        const y = SOL + 30 + rng() * 44;
        const [X, Y] = brin(c, rng() * L, y, 8 + rng() * 7, B, 3);
        fleur(c, X, Y, lum([['#e2553f', '#f4ecd8', '#f0a0b8', '#8098e0'][mod(i, 4)]], 0.8)[0], mod(i, 4) === 1 ? '#f4c030' : '#4a2430');
      }
      buissons(
        c,
        [[6, 270, 17], [474, 268, 19], [440, 278, 12]],
        B,
      );
      c.rocher(188, 256, 26, 11, voile(PIERRE, B[0], 0.45), [B[2], B[3], B[4]]);
      c.rocher(346, 262, 18, 9, voile(PIERRE, B[0], 0.45), [B[2], B[3], B[4]]);
    },
    { n: 24, s: 6 },
  );
  air('pétales et papillons', 26, (c, i, a, b, f) => {
    if (i <= 5 && !nuit) {
      const x = a * L + sin(TR + f * 6) * 13,
        y = SOL - 26 + b * 40 + sin(TR * 2 + f * 9) * 6;
      const o = sin(TR * 6 + i) > 0;
      const k = ['#ffffff', '#ffd23f', '#8fc0ff'][mod(i, 3)];
      c.px('#3a2a34', x, y, 1, 3);
      if (o) {
        c.px(k, x - 2, y - 1, 2, 2);
        c.px(k, x + 1, y - 1, 2, 2);
      } else {
        c.px(k, x - 1, y - 1, 1, 2);
        c.px(k, x + 1, y - 1, 1, 2);
      }
    } else {
      const x = mod(a + AV * (1 + mod(i, 2)), 1) * (L + 20) - 10;
      c.px(['#ffffff', '#fff2b0', '#ffe0e4'][mod(i, 3)], x, 60 + b * 170 + sin(TR * 2 + f * 9) * 6, mod(i, 3) === 0 ? 2 : 1, 1);
    }
  });
}
