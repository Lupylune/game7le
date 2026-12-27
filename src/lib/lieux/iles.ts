import { sin, floor, abs, max, min, mod, rangs, graine, rng, pi, trame, hache, bruit, voile, encre, roche, maconnerie, type Calque } from '../pinceau';
import { BOUCLE_S, L, SOL, AV, TR, BAS, fixe, boucle, choix, lum, voileau, ciel, astre, sol, souffle, brin, prairie, fleur, air } from '../scene';

export function iles() {
  const NU = choix(
    ['#a8a8dc', '#c8c4ec', '#e4dcf6', '#f8f0fa', '#ffffff'],
    ['#7c5c9c', '#b478a8', '#e49ca8', '#fcc8a8', '#fff0cc'],
    ['#1c1e4c', '#2a2e64', '#3e447e', '#5a6298', '#808cb8'],
  );
  const ROC = lum(['#3c2c4c', '#5a4464', '#7c627c', '#a08494', '#c4a8ac', '#e8d0c4']);
  const PRE = lum(['#1f4c44', '#317050', '#4f985c', '#80bc64', '#b8dc78', '#e8f49c']);
  const MARBRE = lum(['#6c6490', '#948cb4', '#bcb4d0', '#dcd6e6', '#f6f0f2', '#fffef8']);
  const OR = lum(['#6c3420', '#a86024', '#dc9430', '#f8c848', '#ffe880', '#fffbd0'], 0.6);
  const CERI = lum(['#742c58', '#a84474', '#d86c94', '#f49cb4', '#ffc8d4', '#ffeef0']);
  const BOIS = lum(['#2c1c2c', '#4c303c', '#704a4c', '#98705c', '#c49c78']);
  const EAU = choix(['#5c9ce0', '#94c8f4', '#d0ecff', '#ffffff'], ['#7c74c0', '#c09cd0', '#fcd0d0', '#fff6e4'], ['#243c78', '#4468a4', '#88acd4', '#d4e8f8']);
  const AIR = choix('#d8dcf8', '#f4b8b8', '#3c4084');
  ciel(
    {
      jour: ['#3868cc', '#5488e0', '#7ca8ee', '#a8c8f6', '#d0dcfa', '#ece6fa', '#fff2ec'],
      couchant: ['#44408c', '#6c58a8', '#a074b4', '#d890b0', '#f8b0a4', '#ffd4b0', '#ffeccc'],
      nuit: ['#080a28', '#10143e', '#1c2258', '#303472', '#4a4888', '#68609c', '#8c7cac'],
    },
    190,
  );
  astre(15);
  fixe(
    'ciel',
    'nuages hauts',
    (c) => {
      c.cirrus(20, 24, 150, 4, NU);
      c.cirrus(300, 18, 160, 5, NU);
      c.cirrus(210, 88, 90, 3, NU);
    },
    { derive: 1.6 },
  );
  const tour = (t: number) => (t / BOUCLE_S) * 2 * pi;
  /** Un banc de nuages qui va et vient */
  const berce = (f: number, a: number) => (t: number): [number, number] => [sin(tour(t) + f) * a, 0];
  fixe('loin', 'grands nuages', (c) => {
    graine(21);
    c.cumulus(-30, 170, 150, 70, voile(NU, AIR, 0.22));
    c.cumulus(330, 172, 170, 86, voile(NU, AIR, 0.22));
    c.cumulus(170, 176, 120, 40, voile(NU, AIR, 0.3));
  }, { bouge: berce(0, 1.2) });
  // une île : la roche se défait vers le bas en pointes, l'herbe déborde
  const ile = (c: Calque, x: number, y: number, l: number, h: number, V: number, s: number) => {
    const R = voile(ROC, AIR, V),
      P = voile(PRE, AIR, V);
    c.peint(R, x - l / 2 - 2, y, x + l / 2 + 3, y + h + 4, (X, Y) => {
      const u = (X - x) / (l / 2);
      if (abs(u) > 1) {
        return NaN;
      }
      const p = (Y - y) / h;
      const pointe = bruit(X / 7 + s, 3) * 0.42 + bruit(X / 17 + s, 9) * 0.3;
      const fond = (1 - abs(u) ** 1.7) * (0.42 + pointe) + 0.1 * (1 - abs(u));
      if (p > fond) {
        return NaN;
      }
      return 0.78 - max(0, u + 0.35) * 0.42 - p * 0.34 + roche(X, Y, 8, s, 1.35) * 0.85 + (fond - p < 0.06 ? -0.12 : 0) + (bruit(X / 2, Y / 3) - 0.5) * 0.14;
    });
    c.peint(P, x - l / 2 - 3, y - 6, x + l / 2 + 4, y + 13, (X, Y) => {
      const u = (X - x) / (l / 2 + 2);
      if (abs(u) > 1) {
        return NaN;
      }
      const top = y - 3 * (1 - u ** 4) - bruit(X / 5 + s, 6) * 1.8;
      if (Y < top || Y > y + 1 + bruit(X / 3 + s, 4) ** 1.6 * 13) {
        return NaN;
      }
      return 0.88 - (Y - top) * 0.085 - u * 0.12 + (hache(X, Y) - 0.5) * 0.28;
    });
  };
  // les îles flottent, chacune à son heure ; `t` en secondes
  const flotte =
    (i: number, a = 1.4) =>
    (t: number): [number, number] => [0, floor(sin(tour(t) + i * 1.9) * a + 0.5)];
  for (const pair of [0, 1])
   fixe('loin', 'îles lointaines', (c) => {
    for (const [i, q] of rangs([[60, 62, 46], [176, 44, 34], [298, 74, 40], [446, 58, 50], [132, 106, 26], [352, 34, 24]] as const)) {
      if (mod(i, 2) !== pair) continue;
      let x = q[0],
        y = q[1],
        l = q[2];
      ile(c, x, y, l, l * 0.74, 0.5, i * 11);
      const M = voile(MARBRE, AIR, 0.4),
        tourF = voile(CERI, AIR, 0.35);
      if (mod(i, 2) === 1) {
        c.colonne(x - 4, y - 17, y - 2, 3.4, M, (_u, Y, X) => maconnerie(X, Y, 5, 3, i) * 0.6);
        c.poly(
          [[x - 9, y - 16], [x + 1, y - 16], [x - 4, y - 27]],
          tourF,
          (X) => (X < x - 4 ? 0.7 : 0.4),
        );
        c.px(choix(M[0], M[0], '#ffd86a'), x - 5, y - 12, 2, 3);
        c.feuillage(
          [[x + 7, y - 5, 5], [x + 12, y - 4, 4]],
          voile(PRE, AIR, 0.4),
        );
      } else {
        c.feuillage(
          [[x, y - 9, 6], [x - 5, y - 6, 5], [x + 6, y - 6, 5]],
          voile(CERI, AIR, 0.4),
        );
      }
      for (let k = 1; k <= 3; k++) {
        c.rocher(x - l * 0.3 + k * l * 0.2, y + l * (0.72 + hache(k, i) * 0.3), 5, 4, voile(ROC, AIR, 0.5));
      }
    }
  }, { bouge: flotte(3 + pair * 2, 1) });
  for (const k of [1, 2])
    fixe('loin', 'mer de nuages', (c) => {
      graine(40 + k);
      for (let i = -1; i <= 7; i++) c.cumulus(i * 70 - 10 + (k - 1) * 33, SOL + 4, 92, 46 - k * 11, voile(NU, AIR, k === 1 ? 0.3 : 0.06));
    }, { bouge: berce(k * 2, k + 0.5) });
  const cascade = (c: Calque, x: number, y: number, l: number, bas: number) => {
    for (let Y = y; Y <= bas; Y++) {
      const p = (Y - y) / (bas - y);
      for (let i = 0; i <= l - 1; i++) {
        const v = bruit(i * 1.3 + 4, 0) * 0.3 + 0.5 + sin(Y * 0.32 + hache(i, 7) * 6.3 - TR * 3) * 0.28;
        const a = 1 - max(0, p - 0.35) / 0.65 + (trame(x + i, Y) - 0.5) * 0.5;
        if (a > 0.2) {
          c.pose(floor(x + i - (i < l / 2 ? p : -p) * 1.6 + 0.5), Y, (encre(EAU[max(1, min(4, 1 + floor(v * 3.6))) - 1]) & 0xffffff) | (floor(min(1, a) * 255) << 24));
        }
      }
    }
    for (let i = 1; i <= 16; i++) {
      const p = mod(hache(i, x) + AV * 2, 1);
      voileau(c, x + (hache(x, i) - 0.3) * l * 2 * (0.6 + p), y + p * (bas - y), '#ffffff', 0.8 - p * 0.7);
    }
  };
  const tronc = (c: Calque, x: number, y: number, h: number) => {
    c.trait(
      [[x + 1, y], [x - 1, y - h * 0.28], [x + 2, y - h * 0.5]],
      h * 0.13,
      h * 0.08,
      BOIS,
    );
    c.trait(
      [[x, y - h * 0.3], [x - h * 0.28, y - h * 0.56]],
      h * 0.07,
      1.4,
      BOIS,
    );
    c.trait(
      [[x, y - h * 0.36], [x + h * 0.3, y - h * 0.58]],
      h * 0.07,
      1.4,
      BOIS,
    );
  };
  const cime = (c: Calque, x: number, y: number, h: number) => {
    const d = souffle(x) * 0.9;
    c.feuillage(
      [
        [x + d, y - h * 0.84, h * 0.25],
        [x - h * 0.27 + d, y - h * 0.66, h * 0.22],
        [x + h * 0.29 + d, y - h * 0.66, h * 0.23],
        [x - h * 0.06, y - h * 0.6, h * 0.19],
        [x - h * 0.44 + d, y - h * 0.54, h * 0.13],
        [x + h * 0.46 + d, y - h * 0.55, h * 0.13],
      ],
      CERI,
    );
  };
  {
    // l'île au cerisier
    const y = 122,
      bouge = flotte(0);
    fixe('milieu', 'île', (c) => {
      ile(c, 98, y, 104, 74, 0, 5);
      tronc(c, 82, y - 3, 58);
      c.rocher(110, y, 12, 7, ROC, PRE);
      c.feuillage(
        [[60, y - 4, 6], [53, y - 3, 4]],
        PRE,
      );
    }, { bouge });
    boucle('milieu', 'cascade', (c) => { cascade(c, 128, y - 2, 8, SOL + 4); }, { bouge });
    boucle('milieu', 'cerisier', (c) => { cime(c, 82, y - 3, 58); }, { bouge });
  }
  {
    // l'île au temple
    const y = 104,
      bouge = flotte(2);
    fixe('milieu', 'île', (c) => {
      ile(c, 356, y, 136, 92, 0, 17);
      const x = 344;
      for (let i = 0; i <= 2; i++) {
        c.px(MARBRE[6 - i - 1], x - 42 + i * 2 - 2, y - 3 - i * 2, 88 - i * 4, 2);
        c.px(MARBRE[1], x - 42 + i * 2 - 2, y - 2 - i * 2, 88 - i * 4, 1);
      }
      c.peint(MARBRE, x - 27, y - 38, x + 29, y - 8, (X, Y) => 0.3 - (X - x) / 160 + maconnerie(X, Y, 9, 5, 2) * 0.4);
      c.colonne(x + 1, y - 30, y - 8, 7, OR, (u) => -0.3 + (abs(u) > 0.75 ? 0.35 : 0));
      c.halo(x + 1, y - 17, 17, '#ffd878', choix(0.4, 0.4, 0.9));
      for (let k = 0; k <= 5; k++) {
        const X = x - 36 + k * 14.6;
        c.colonne(X, y - 38, y - 8, 3.2, MARBRE, (u) => 0.1 + (mod(floor((u + 1) * 2.6), 2) === 0 ? -0.08 : 0.04));
        c.px(MARBRE[5], X - 5, y - 40, 9, 2);
        c.px(MARBRE[2], X - 4, y - 38, 8);
        c.px(MARBRE[4], X - 5, y - 9, 9, 2);
      }
      c.px(MARBRE[4], x - 45, y - 46, 92, 6);
      c.px(MARBRE[5], x - 45, y - 46, 92);
      c.px(MARBRE[1], x - 45, y - 41, 92);
      for (let k = 0; k <= 10; k++) {
        c.px(OR[3], x - 41 + k * 8.4, y - 44, 3, 2);
      }
      c.poly(
        [[x - 48, y - 46], [x + 49, y - 46], [x + 0.5, y - 70]],
        OR,
        (X, Y) => (X < x ? 0.8 : 0.5) + (mod(Y - y, 4) === 0 ? -0.2 : 0) + (mod(X + floor((Y - y) / 4) * 3, 6) === 0 ? -0.1 : 0),
        0.35,
      );
      c.poly(
        [[x - 27, y - 48], [x + 28, y - 48], [x + 0.5, y - 62]],
        MARBRE,
        0.55,
      );
      c.boule(x, y - 53, 3.6, 3.6, OR);
      c.px(OR[4], x, y - 77, 1, 7);
      c.boule(x + 0.5, y - 77, 2, 2, OR);
      tronc(c, 410, y - 3, 34);
      c.feuillage(
        [[294, y - 5, 6], [302, y - 4, 5]],
        PRE,
      );
    }, { bouge });
    boucle('milieu', 'cascade', (c) => { cascade(c, 396, y - 2, 10, SOL + 4); }, { bouge });
    boucle('milieu', 'cerisier', (c) => { cime(c, 410, y - 3, 34); }, { bouge });
  }
  {
    // la petite, tout en haut
    const y = 70,
      bouge = flotte(4);
    fixe('milieu', 'île', (c) => {
      ile(c, 232, y, 56, 46, 0.12, 29);
      tronc(c, 224, y - 3, 36);
    }, { bouge });
    boucle('milieu', 'cascade', (c) => { cascade(c, 246, y - 2, 5, 158); }, { bouge });
    boucle('milieu', 'cerisier', (c) => { cime(c, 224, y - 3, 36); }, { bouge });
  }
  fixe('milieu', 'pierres en suspens', (c) => {
      for (const q of [[170, 116, 9], [184, 124, 6], [268, 98, 8], [282, 104, 5], [196, 108, 4]] as const) {
        c.rocher(q[0], q[1], q[2], q[2] * 0.8, ROC, PRE);
      }
  }, { bouge: flotte(1, 2) });
  boucle(
    'ciel',
    'oiseaux',
    (c) => {
      for (let i = 0; i <= 6; i++) {
        let x = 160 + abs(i - 3) * 9 + 60,
          y = 26 + (i - 3) * 5 + sin(TR + i) * 2;
        const b = sin(TR * 4 + i * 0.9);
        const k = choix('#ffffff', '#ffffff', '#a8b4e0');
        c.px(k, x, y, 4, 1);
        c.px(k, x - 1, y - ((b > 0.3 && 1) || (b < -0.3 && -1) || 0), 2);
        c.px(k, x + 3, y - ((b > 0.3 && 1) || (b < -0.3 && -1) || 0), 2);
        if (b > 0.3) {
          c.px(k, x - 2, y - 2);
          c.px(k, x + 5, y - 2);
        }
      }
    },
  );
  fixe('sol', 'arches', (c) => {
    for (const [i, x] of rangs([8, 150, 270, 428] as const)) {
      const h = 58,
        l = 46;
      for (const X of [x, x + l] as const) {
        c.colonne(X, SOL - h, SOL + 4, 4.2, MARBRE, (u, Y) => 0.08 + (mod(floor((u + 1) * 3), 2) === 0 ? -0.08 : 0.04) + (mod(Y - SOL, 16) === 0 ? -0.2 : 0));
        c.px(MARBRE[4], X - 6, SOL - 1, 13, 5);
        c.px(MARBRE[5], X - 6, SOL - 1, 13);
        c.px(MARBRE[5], X - 6, SOL - h - 1, 13, 2);
        c.px(MARBRE[2], X - 5, SOL - h + 1, 11);
      }
      c.peint(MARBRE, x - 8, SOL - h - 9, x + l + 9, SOL - h - 1, (X, Y) => 0.82 - (Y - SOL + h + 9) * 0.05 + (mod(X - x, 12) === 0 ? -0.2 : 0));
      c.peint(OR, x - 11, SOL - h - 14, x + l + 12, SOL - h - 8, (X, Y) => {
        const u = (X - x - l / 2) / (l / 2 + 11);
        const top = SOL - h - 10 - u ** 4 * 3;
        if (Y < top || Y > top + 3) {
          return NaN;
        }
        return 0.9 - (Y - top) * 0.22;
      });
      // lierre
      c.feuillage(
        [[x - 2, SOL - h - 5, 6], [x - 4, SOL - h + 4, 5], [x - 2, SOL - h + 14, 4], [x + 5, SOL - h - 6, 4]],
        PRE,
      );
      if (mod(i, 2) === 0) {
        c.feuillage(
          [[x + l + 2, SOL - 8, 5], [x + l, SOL - 16, 4]],
          PRE,
        );
      }
    }
  });
  boucle(
    'sol',
    'lanternes',
    (c) => {
      for (const [i, x] of rangs([8, 150, 270, 428] as const)) {
        const X0 = x + 23,
          Y0 = SOL - 58;
        const d = sin(TR + i) * 1.8;
        for (let j = 0; j <= 8; j++) {
          c.px(BOIS[1], X0 + (d * j) / 9, Y0 + j);
        }
        const X = X0 + d,
          Y = Y0 + 9;
        c.px(OR[2], X - 3, Y, 7, 1);
        c.peint(['#f09030', '#ffc048', '#ffe88c', '#fffbe0'], X - 4, Y + 1, X + 5, Y + 9, (a, b) => {
          const u = (a - X) / 4,
            v = (b - Y - 4.5) / 4;
          if (u * u + v * v > 1.25) {
            return NaN;
          }
          return 1 - u * u * 0.7 - v * v * 0.5;
        });
        c.px(OR[2], X - 2, Y + 9, 5, 1);
        c.px('#e2553f', X, Y + 10, 1, 3);
        c.halo(X, Y + 5, 18, '#ffd070', choix(0.3, 0.6, 0.9));
      }
    },
  );
  sol(
    {
      herbe: PRE,
      chemin: lum(['#6c5c7c', '#988aa4', '#bcb0c0', '#dcd4d8', '#f4eeea', '#fffaf0']),
      paves: true,
      bas: lum(['#1c1c40', '#2c2c5c', '#443e78', '#645a94', '#8878ac', '#ac9cc4']),
      lisse: false,
      talus: (x, y, v) => 0.86 - v * 0.62 + roche(x, y, 15, 6, 0.75) * 0.9 + (bruit(x / 3, y / 3) - 0.5) * 0.16,
    },
    (c) => {
      for (let i = 1; i <= 26; i++) {
        const x = rng() * L,
          h = 6 + rng() * 20;
        for (let j = 0; j <= h; j++) {
          c.px(PRE[floor((1 - j / h) * 3)], x + sin(j / 5 + i) * 1.4, SOL + 15 + j, rng() < 0.4 ? 2 : 1);
        }
      }
    },
  );
  boucle(
    'sol',
    'herbes et fleurs',
    (c) => {
      graine(5);
      prairie(c, SOL + 4, PRE, 0.25, 7);
      for (let i = 1; i <= 40; i++) {
        const [X, Y] = brin(c, rng() * L, SOL + 4, 5 + rng() * 6, PRE, 2);
        fleur(c, X, Y, lum([['#ffffff', '#f8a8c4', '#a0b0f4'][mod(i, 3)]], 0.6)[0]);
      }
    },
  );
  fixe('sol', 'nuées du bas', (c) => {
    graine(61);
    for (let i = -1; i <= 6; i++) {
      c.cumulus(i * 82 - 6, BAS + 5, 104, 30, voile(NU, lum(['#4c4484'])[0], 0.5));
    }
  }, { bouge: berce(1, 2) });
  air('pétales', 34, (c, i, a, b, f) => {
    const p = AV * (1 + mod(i, 2));
    let x = mod(a + p, 1) * (L + 40) - 20 + sin(TR * 2 + f * 6) * 7,
      y = mod(b + p, 1) * BAS * 0.95;
    const plat = sin(TR * 3 + f * 9) > 0;
    c.px(CERI[((mod(i, 3) === 0 && 6) || (mod(i, 3) === 1 && 5) || 4) - 1], x, y, plat ? 3 : 2, plat ? 1 : 2);
  });
}
