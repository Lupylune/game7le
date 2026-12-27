import { type Rampe, sin, floor, abs, max, min, pi, mod, rangs, graine, rng, trame, hache, bruit, mele, voile, encre, type Calque } from '../pinceau';
import { L, SOL, AV, TR, GAUCHE, DROITE, BAS, nuit, fixe, boucle, vif, choix, lum, voileau, ciel, astre, sol, air, fumee, seme } from '../scene';

export function givre() {
  const MONT = lum(['#2c4c7c', '#406898', '#5c88b0', '#80a8c8', '#a8c8dc'], 0.8);
  const NEI = lum(['#7098c4', '#98bcdc', '#c4dcee', '#e8f4fa', '#ffffff'], 0.8);
  const GL = lum(['#1c4c80', '#2c74a8', '#4ca4cc', '#84d0e4', '#c4f0f6', '#ffffff'], choix(0.6, 0.6, 0.55));
  const AM = lum(['#40286c', '#603c98', '#8c60c4', '#b894e8', '#e0ccfa', '#ffffff'], choix(0.6, 0.6, 0.55));
  const PIN = lum(['#122c40', '#1c4454', '#2c6068', '#44807c', '#6ca494']);
  const BOIS = lum(['#2a2030', '#483440', '#6c5048', '#947454', '#c09c70']);
  const AIR = choix('#cce4f0', '#f0b8b8', '#2c5c88');
  const NU = choix(['#94b4d4', '#bcd4e8', '#e0eef6', '#ffffff'], ['#80609c', '#c08cac', '#f4b8ac', '#ffe8cc'], ['#142c54', '#20406c', '#345c88', '#5484a4']);
  ciel(
    {
      jour: ['#2c68ac', '#4484c4', '#68a4d8', '#94c4e6', '#c0dcee', '#e4f0f4', '#f8fafa'],
      couchant: ['#34407c', '#5c5898', '#9074ac', '#cc94b0', '#f4b8ac', '#fcdcbc', '#fff0dc'],
      nuit: ['#060e28', '#0c1c40', '#143058', '#1e4a74', '#2c688c', '#4488a0', '#70acb8'],
    },
    170,
  );
  astre(13);
  if (nuit > 0.1) {
    boucle(
      'ciel',
      'aurore',
      (c) => {
        for (const [k, q] of rangs([['#4cf0b0', 26, 0, 58], ['#4cb8f4', 44, 2.1, 46], ['#c078f0', 14, 4.2, 40]] as const)) {
          const col = encre(q[0]) & 0xffffff;
          for (let x = GAUCHE; x <= DROITE - 1; x++) {
            let f = x / 46 + q[2];
            const y0 = q[1] + sin(f + sin(TR) * 0.35) * 13 + sin(x / 19 + q[2] + TR) * 3.4;
            const rai = 0.55 + 0.45 * bruit(x / 4 + sin(x / 40 + TR) * 3, k * 5);
            const v = rai * (0.55 + 0.45 * sin(x / 71 + q[2] * 2 + TR)) * nuit;
            const h = q[3] * (0.55 + rai * 0.5);
            for (let j = -4; j <= h; j++) {
              const a = v * (j < 0 ? (j + 4) / 4 : (1 - j / h) ** 1.3) * 0.8;
              const K = floor(a * 7 + trame(x, floor(y0 + j)) * 0.95);
              if (K > 0) {
                const Y = floor(y0 + j);
                const d = c.lit(x, Y);
                if (!d || d >>> 24 < K * 36) {
                  c.pose(x, Y, (min(255, floor((K / 7) * 255)) << 24) | (j < 2 ? encre(mele(q[0], '#ffffff', 0.45)) & 0xffffff : col));
                }
              }
            }
          }
        }
      },
      { n: 36, s: 10 },
    );
  }
  fixe(
    'ciel',
    'nuages',
    (c) => {
      if (nuit < 0.7) {
        c.cirrus(240, 26, 180, 5, NU);
        c.cirrus(20, 40, 110, 4, NU);
        c.cumulus(360, 104, 130, 32, voile(NU, AIR, 0.25));
        c.cumulus(-20, 98, 96, 24, voile(NU, AIR, 0.3));
      }
    },
    { derive: 1.2 },
  );
  fixe('loin', 'hautes cimes', (c) => {
    c.massif(SOL - 8, 128, 84, voile(MONT, AIR, 0.42), { neige: 0.6, blancs: voile(NEI, AIR, 0.28), min: 0.55, raide: 1.15 });
    c.brume(SOL - 100, SOL - 8, AIR, 0.6);
    c.massif(SOL - 2, 84, 66, voile(MONT, AIR, 0.12), { neige: 0.55, blancs: voile(NEI, AIR, 0.06), min: 0.45, raide: 1.1 });
    c.brume(SOL - 52, SOL - 2, AIR, 0.75);
  });
  fixe('loin', 'pentes et sapins', (c) => {
    const y = c.collines(SOL + 2, 40, 70, voile(NEI, AIR, 0.2));
    for (let x = GAUCHE; x <= DROITE; x += 7) {
      if (bruit(x / 34, 5) > 0.36) {
        const X = x + rng() * 5;
        c.pin(X, y(floor(X)) + 5 + rng() * 9, 11 + rng() * 10, voile(PIN, AIR, 0.4), voile(NEI, AIR, 0.15));
      }
    }
    const z = c.collines(SOL + 2, 22, 52, voile(NEI, AIR, 0.06));
    for (let x = GAUCHE; x <= DROITE; x += 11) {
      if (bruit(x / 30, 15) > 0.4 && abs(x - 250) > 50) {
        const X = x + rng() * 7;
        c.pin(X, z(floor(X)) + 6 + rng() * 6, 20 + rng() * 14, voile(PIN, AIR, 0.16), NEI);
      }
    }
  });
  // un cristal : trois facettes, des veines, une arête vive
  const cristal = (c: Calque, x: number, b: number, h: number, l: number, R: Rampe, p: number, V: number) => {
    if (V) {
      R = voile(R, AIR, V);
    }
    c.peint(
      R,
      x - l - abs(p) * h,
      b - h,
      x + l + abs(p) * h + 2,
      b,
      (X, Y) => {
        const q = (b - Y) / h;
        const cx = x + p * h * q;
        const e = (l / 2) * (0.86 + 0.14 * min(1, q * 2)) * (q > 0.76 ? (1 - q) / 0.24 : 1);
        const u = (X + 0.5 - cx) / max(0.4, e);
        if (abs(u) > 1 || q > 1) {
          return NaN;
        }
        let f = (u < -0.38 && 0.8) || (u < 0.3 && 0.56) || 0.28;
        if (q > 0.76) {
          f = f + (u < 0 ? 0.16 : -0.04);
        }
        if (abs(u + 0.38) < 0.9 / e || abs(u - 0.3) < 0.6 / e) {
          f = f + 0.2;
        }
        const veine = sin((X * 0.9 + Y * 1.5) * 0.35 + x) > 0.86 ? 0.16 : 0;
        return f + veine - (1 - q) * 0.12 + (bruit(X / 3, Y / 5) - 0.5) * 0.12;
      },
      0.4,
    );
  };
  const grappe = (c: Calque, x: number, b: number, h: number, R: Rampe, V = 0) => {
    cristal(c, x + h * 0.3, b, h * 0.56, h * 0.17, R, 0.3, V);
    cristal(c, x - h * 0.27, b, h * 0.64, h * 0.18, R, -0.26, V);
    cristal(c, x + h * 0.5, b, h * 0.32, h * 0.12, R, 0.5, V);
    cristal(c, x - h * 0.46, b, h * 0.34, h * 0.12, R, -0.5, V);
    cristal(c, x, b, h, h * 0.25, R, 0.03, V);
  };
  fixe('milieu', 'cristaux', (c) => {
    for (const q of [[148, 62, GL], [336, 88, GL], [372, 52, AM]] as const) {
      grappe(c, q[0], SOL + 3, q[1], q[2], 0.06);
    }
  });
  boucle(
    'milieu',
    'lueur des cristaux',
    (c) => {
      c.halo(336, SOL - 34, 52, '#7ce8f4', choix(0.22, 0.22, 0.5) + 0.12 * sin(TR), 1);
      c.halo(372, SOL - 18, 34, '#c090f8', choix(0.22, 0.22, 0.55) + 0.12 * sin(TR + 2), 1);
      c.halo(148, SOL - 22, 38, '#7ce8f4', choix(0.18, 0.18, 0.45) + 0.1 * sin(TR + 4), 1);
      for (const [i, q] of rangs([[330, 60], [344, 34], [366, 40], [145, 48], [156, 22], [318, 30], [380, 20], [98, 14]] as const)) {
        const p = mod(AV + i * 0.29, 1);
        if (p < 0.3) {
          const r = floor(sin((p / 0.3) * pi) * 3.4 + 0.5);
          const x = q[0],
            y = SOL - q[1];
          c.px('#ffffff', x - r, y, r * 2 + 1);
          c.px('#ffffff', x, y - r, 1, r * 2 + 1);
        }
      }
    },
    { n: 32, s: 6 },
  );
  fixe('milieu', 'grands sapins', (c) => {
    for (const q of [[-4, 74], [20, 96], [44, 66], [66, 46], [118, 34], [404, 40], [428, 78], [454, 104], [480, 82]] as const) {
      c.pin(q[0], SOL + 4, q[1], PIN, NEI);
    }
  });
  fixe('milieu', 'chalet', (c) => {
    const x = 206,
      b = SOL + 2,
      l = 44;
    c.peint(
      BOIS,
      x,
      b - 22,
      x + l,
      b,
      (X, Y) => {
        const j = mod(Y - b, 4);
        return 0.66 - ((X - x) / l) * 0.22 + ((j === 0 && -0.34) || (j === 1 && 0.14) || 0) + (bruit(X / 7, floor(Y / 4)) - 0.5) * 0.2;
      },
      0.3,
    );
    for (const X of [x - 2, x + l - 1] as const) {
      for (let j = 0; j <= 5; j++) {
        c.boule(X + 1.5, b - 2 - j * 4, 2, 2, BOIS);
      }
    }
    c.px(BOIS[0], x + 18, b - 15, 9, 15);
    c.px(BOIS[2], x + 19, b - 14, 7, 14);
    c.px('#ffd23f', x + 24, b - 7);
    for (const X of [x + 6, x + 32] as const) {
      c.px(BOIS[0], X - 1, b - 16, 8, 8);
      c.px('#ffdc78', X, b - 15, 6, 6);
      c.px('#fff4c0', X, b - 15, 3, 3);
      c.px(BOIS[1], X + 3, b - 15, 1, 6);
      c.px(BOIS[1], X, b - 12, 6, 1);
      c.px(NEI[4], X - 1, b - 8, 8);
    }
    c.px(lum(['#6c6878'])[0], x + 31, b - 52, 7, 18);
    c.px(lum(['#9c98a4'])[0], x + 31, b - 52, 3, 18);
    c.px(NEI[4], x + 30, b - 54, 9, 2);
    c.peint(NEI, x - 9, b - 46, x + l + 10, b - 16, (X, Y) => {
      const u = (X - x - l / 2) / (l / 2 + 8);
      const top = b - 45 + abs(u) * 25 + bruit(X / 6, 3) * 2;
      if (abs(u) > 1 || Y < top || Y > top + 8 + bruit(X / 4, 6) * 3) {
        return NaN;
      }
      return (u < 0 ? 0.9 : 0.6) - (Y - top) * 0.05;
    });
    // glaçons
    for (let i = 0; i <= 11; i++) {
      const X = x - 6 + i * 5;
      const u = abs((X - x - l / 2) / (l / 2 + 8));
      const h = 2 + hache(i, 3) * 5;
      for (let j = 0; j <= h; j++) {
        c.px(GL[4], X, b - 45 + u * 25 + 9 + j, j < h * 0.5 ? 2 : 1);
      }
    }
    c.rocher(x - 14, b + 2, 16, 8, NEI);
    for (let i = 0; i <= 5; i++) {
      c.boule(x + l + 6 + mod(i, 3) * 5 - floor(i / 3) * -2.5, b - 1 - floor(i / 3) * 4, 2.4, 2.4, BOIS);
    }
  });
  boucle(
    'milieu',
    'fumée',
    (c) => {
      fumee(c, 240, SOL - 52, 60, 2.4, 9, choix(NU, NU, ['#1c3c64', '#34587c', '#54789a']), 7, 22, 1.2);
      c.halo(212, SOL - 10, 16, '#ffc868', choix(0.3, 0.3, 0.8));
      c.halo(238, SOL - 10, 16, '#ffc868', choix(0.3, 0.3, 0.8));
    },
    { n: 32, s: 5 },
  );
  fixe('milieu', 'bonshommes de neige', (c) => {
    for (const q of ([[276, 1], [88, 0.8]] as const)) {
      const x = q[0],
        k = q[1],
        b = SOL + 4;
      c.boule(x, b - 8 * k, 10 * k, 9 * k, NEI);
      c.boule(x, b - 21 * k, 7.4 * k, 7 * k, NEI);
      c.boule(x, b - 32 * k, 5.8 * k, 5.6 * k, NEI);
      c.trait(
        [[x - 6 * k, b - 22 * k], [x - 14 * k, b - 28 * k], [x - 16 * k, b - 33 * k]],
        1.4,
        1,
        BOIS,
      );
      c.trait(
        [[x + 6 * k, b - 22 * k], [x + 15 * k, b - 25 * k], [x + 19 * k, b - 23 * k]],
        1.4,
        1,
        BOIS,
      );
      c.px('#22304c', x - 2 * k, b - 34 * k, 1, 2);
      c.px('#22304c', x + 2 * k, b - 34 * k, 1, 2);
      c.px('#f08a34', x + 1, b - 32 * k, 5 * k, 1);
      c.px('#ffb868', x + 1, b - 33 * k, 3 * k, 1);
      for (let j = 0; j <= 2; j++) {
        c.px('#22304c', x + 1, b - (16 + j * 4) * k);
      }
      const E = lum(['#8c2038', '#d03c48', '#f47868'], 0.7);
      c.peint(E, x - 7 * k, b - 28 * k, x + 7 * k, b - 25 * k, (X) => 0.6 - (X - x) / 20 + (mod(floor(X), 3) === 0 ? -0.3 : 0));
      c.px(E[1], x + 3 * k, b - 25 * k, 3, 8 * k);
      c.px(E[0], x + 5 * k, b - 25 * k, 1, 8 * k);
      const C = lum(['#28243c', '#443e5c', '#6c6484'], 0.7);
      c.px(C[0], x - 7 * k, b - 37 * k, 14 * k, 2);
      c.peint(C, x - 4 * k, b - 45 * k, x + 5 * k, b - 37 * k, (X) => 0.7 - (X - x) / 14);
      c.px(E[1], x - 4 * k, b - 39 * k, 9 * k, 2);
    }
  });
  sol(
    {
      herbe: NEI,
      chemin: lum(['#6890b8', '#8cb0d0', '#acc8e0', '#cce0ee', '#e8f2f8', '#ffffff'], 0.8),
      lisse: true,
      crete: 3.4,
      grain: 0.14,
      bas: lum(['#142c4c', '#20446c', '#346490', '#5488b0', '#80acc8', '#b4d4e4'], 0.85),
      cailloux: GL,
      nb: 34,
      talus: (x, y, v) => {
        const w = (y + bruit(x / 34, 3) * 26) / 17;
        return 0.98 - v * 0.86 + (mod(w, 1) < 0.14 ? 0.16 : 0) - mod(w, 1) * 0.16 + (bruit(x / 12, y / 5) - 0.5) * 0.16;
      },
    },
    (c) => {
      // traces de pas
      for (let i = 0; i <= 40; i++) {
        c.px(lum(['#8cb0d0'], 0.8)[0], i * 12 + mod(i, 2) * 3, SOL + 8 + mod(i, 2) * 4, 3, 2);
      }
      seme(0, L, 21, (x) => {
        c.rocher(x, SOL + 5, 16 + rng() * 16, 4 + rng() * 4, NEI);
      });
      for (const q of [[26, 26], [128, 18], [258, 15], [398, 22], [462, 30]] as const) {
        grappe(c, q[0], BAS + 1, q[1] * 1.3, voile(mod(q[0], 3) === 0 ? AM : GL, lum(['#142c4c'])[0], 0.42), 0);
      }
      seme(0, L, 60, (x) => {
        c.rocher(x, BAS, 50 + rng() * 26, 6 + rng() * 5, lum(['#20446c', '#346490', '#5488b0', '#80acc8'], 0.85));
      });
    },
  );
  vif(
    'air',
    'poudrerie',
    (c) => {
      graine(4);
      for (let i = 1; i <= 22; i++) {
        const x = mod(rng() + AV * (1 + mod(i, 2)), 1) * (L + 100) - 50,
          y = SOL - 6 + rng() * 50,
          l = 14 + rng() * 34;
        for (let a = 0; a <= l; a++) {
          voileau(c, x + a, y + sin((x + a) / 14) * 1.4, '#ffffff', sin((a / l) * pi) * 0.45);
        }
      }
    },
    { s: 6 },
  );
  air('neige', 120, (c, i, a, b, f) => {
    const v = 1 + mod(i, 2);
    const x = mod(a * L + sin(TR + f * 6.3) * 7, L),
      y = mod(b + AV * v, 1) * BAS;
    c.px(mod(i, 4) === 0 ? '#ffffff' : choix('#ffffff', '#fff0ec', '#c4dcf0'), x, y, mod(i, 6) === 0 ? 2 : 1, mod(i, 6) === 0 ? 2 : 1);
  });
}
