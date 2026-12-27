import { sin, cos, floor, abs, max, min, pi, mod, rangs, graine, rng, trame, hache, bruit, mele, voile, encre, fond, eclat, roche, maconnerie } from '../pinceau';
import { L, SOL, TR, AV, choix, reflete, renvoie, sol, GAUCHE, DROITE, BAS, nuit, ASX, fixe, boucle, vif, ciel, astre, brin } from '../scene';

const TEINTES = {
  jour: {
    ciel: ['#3f7cc0', '#5b98d0', '#80b6de', '#a8d0e6', '#cfe4e4', '#f2eed2'],
    nuage: ['#8fb0d0', '#b4cde2', '#d6e6f0', '#f0f6f6', '#ffffff'],
    loin: ['#5d7ba0', '#6f90b2', '#86a7c3', '#a2c0d3', '#bfd6df'],
    neige: ['#8fabc9', '#bcd2e4', '#e4eff4', '#ffffff'],
    air: '#c4dce2',
    pres: ['#2f5560', '#3f6c70', '#55857e', '#719f8b', '#94b996'],
    eau: ['#1e5a78', '#2c7490', '#4391a6', '#69b0bb', '#98cfd0', '#cbe9e2'],
    pins: ['#142f36', '#1d4642', '#2b604e', '#43805a', '#6da568', '#a4cc7e'],
    herbe: ['#1f4a3c', '#2f6a48', '#4a8a50', '#74ae5a', '#a8d06c', '#d8ec92'],
    pierre: ['#3c3c52', '#56586e', '#777a8c', '#9c9fa8', '#c2c3c2', '#e6e2d2'],
    terre: ['#3f2c30', '#5e4238', '#805c44', '#a67c56', '#cba274', '#ecca9a'],
    toit: ['#5a1f2c', '#842f34', '#b04a3f', '#d6705a', '#f29c7c'],
    bas: ['#101f2a', '#152d34', '#1d4040', '#2a5a4a', '#3d7654'],
    astre: '#fffbe2',
    halo: '#f4f2d8',
    lueur: 0,
  },
  couchant: {
    ciel: ['#3c4a80', '#5f5f92', '#93719a', '#cb8590', '#f0ab80', '#fbd596', '#fff0c0'],
    nuage: ['#8a6a92', '#bb7f92', '#e69c8c', '#fac79a', '#fff0c4'],
    loin: ['#59547f', '#70668f', '#8f7c9c', '#b796a4', '#deb5a8'],
    neige: ['#8d7da4', '#c49fae', '#f4c8b0', '#fff0d4'],
    air: '#e8b494',
    pres: ['#2e3a55', '#3e4c64', '#566274', '#7a7a80', '#a89688'],
    eau: ['#1f4664', '#335c78', '#5c7088', '#9a8094', '#d89c90', '#fbd9a0'],
    pins: ['#10242e', '#18353a', '#254c44', '#3a684c', '#688a54', '#b8b068'],
    herbe: ['#1b3c3a', '#295643', '#40744a', '#6c9650', '#a8b85c', '#ecd47c'],
    pierre: ['#33304a', '#4c4760', '#6d6474', '#968788', '#c8ac98', '#f8d8ac'],
    terre: ['#33242e', '#4e3636', '#6f4e40', '#977050', '#c49a68', '#f0c88a'],
    toit: ['#4c1a2c', '#762a34', '#a4423c', '#d06a50', '#f8a472'],
    bas: ['#0d1822', '#12242c', '#193437', '#244a40', '#386248'],
    astre: '#fff2c0',
    halo: '#ffdf9c',
    lueur: 0.5,
  },
  nuit: {
    ciel: ['#080c1c', '#0e1630', '#172446', '#24365e', '#364e74', '#4e6a86'],
    nuage: ['#141f3c', '#1e2d50', '#2c3f64', '#405678', '#5c7490'],
    loin: ['#141e38', '#1c2946', '#273757', '#36486a', '#4c6080'],
    neige: ['#2c3c5c', '#4a5e80', '#7e94ae', '#bccad4'],
    air: '#34496a',
    pres: ['#0c1526', '#111e32', '#192a40', '#243850', '#344a60'],
    eau: ['#0a1c2e', '#102a40', '#1a3c54', '#2a526a', '#466e84', '#86a4b0'],
    pins: ['#050e18', '#081822', '#0e252c', '#163638', '#264c46', '#46705c'],
    herbe: ['#081820', '#0e2628', '#163833', '#244e3e', '#3c6a4c', '#6a9468'],
    pierre: ['#141629', '#20243c', '#313750', '#485068', '#677088', '#93a0b0'],
    terre: ['#14121c', '#201b24', '#2f272e', '#43373a', '#5e4e4a', '#80705e'],
    toit: ['#1c0c1e', '#2e1428', '#48202f', '#663238', '#8a4c48'],
    bas: ['#050a12', '#081119', '#0b1a22', '#11272b', '#1a3834'],
    astre: '#f4f2de',
    halo: '#8fa4c0',
    lueur: 1,
  },
};
export function lac() {
  const HZ = 113;
  const P = choix(TEINTES.jour, TEINTES.couchant, TEINTES.nuit);
  const { jour: J, couchant: C, nuit: N } = TEINTES;
  const FEU = ['#8a2418', '#c83c1c', '#f0641c', '#ff9a2a', '#ffd23f', '#fff3c4'];
  const BOIS = P.terre;
  reflete();
  ciel({ jour: J.ciel, couchant: C.ciel, nuit: N.ciel }, HZ, 0.3);
  astre(14, 13);
  fixe(
    'ciel',
    'nuages hauts',
    (c) => {
      c.cirrus(20, 22, 130, 4, P.nuage);
      c.cirrus(210, 14, 170, 5, P.nuage);
      c.cirrus(330, 34, 140, 4, P.nuage);
      c.cirrus(70, 46, 90, 3, P.nuage);
    },
    { derive: 1.6 },
  );
  fixe(
    'ciel',
    'nuages',
    (c) => {
      const V = voile(P.nuage, P.ciel[P.ciel.length - 2], 0.35);
      c.cumulus(-26, 90, 92, 24, V);
      c.cumulus(206, 86, 74, 17, V);
      c.cumulus(300, 92, 130, 30, V);
      c.cumulus(20, 74, 84, 30, P.nuage);
      c.cumulus(388, 70, 104, 34, P.nuage);
    },
    { derive: 0.9 },
  );
  fixe('loin', 'montagnes', (c) => {
    c.massif(HZ, 58, 50, voile(P.loin, P.air, 0.4), { neige: 0.42, blancs: voile(P.neige, P.air, 0.25), min: 0.6 });
    c.massif(HZ, 42, 44, P.loin, { neige: 0.4, blancs: P.neige, min: 0.4 });
    c.brume(HZ - 26, HZ, P.air, 0.8);
  });
  fixe('loin', 'forêts de la rive', (c) => {
    const V = voile(P.pres, P.air, 0.28);
    const a = c.collines(HZ, 17, 38, V, (x, y) => (bruit(x / 2.5, y / 2) - 0.5) * 0.35);
    for (let x = GAUCHE; x <= DROITE; x += 3) {
      c.pin(x + rng() * 2, a(x) + 3, 6 + rng() * 5, V);
    }
    const b = c.collines(HZ + 1, 10, 57, P.pres, (x, y) => (bruit(x / 2.5, y / 2) - 0.5) * 0.35);
    for (let x = GAUCHE; x <= DROITE; x += 4) {
      if (bruit(x / 40, 7) > 0.35) {
        c.pin(x + rng() * 2, b(x) + 3, 8 + rng() * 6, P.pres);
      }
    }
    // un village au bord de l'eau
    for (const [i, q] of rangs([[82, 7], [92, 5], [99, 8], [110, 5], [262, 6], [271, 5]] as const)) {
      let x = q[0],
        l = q[1];
      c.px(P.pierre[4], x, HZ - 5, l, 5);
      c.px(P.pierre[2], x + l - 2, HZ - 5, 2, 5);
      c.poly(
        [[x - 1, HZ - 5], [x + l + 1, HZ - 5], [x + l - 1.5, HZ - 9], [x + 1.5, HZ - 9]],
        P.toit,
        (a) => (a < x + l * 0.5 ? 0.7 : 0.4),
      );
      c.px(P.lueur > 0.2 ? '#ffd86a' : P.pierre[1], x + 1 + mod(i, 2), HZ - 3);
    }
    c.px(P.pierre[4], 101, HZ - 15, 3, 8);
    c.px(P.pierre[2], 103, HZ - 15, 1, 8);
    c.poly(
      [[100, HZ - 15], [105, HZ - 15], [102.5, HZ - 22]],
      P.toit,
      0.5,
    );
  });
  // l'eau : le paysage s'y renverse, étiré, ridé, et le bleu le gagne vers nous
  boucle(
    'loin',
    'eau',
    (c) => {
      const T = P.eau.map(encre),
        k = P.eau.length;
      for (let y = HZ; y <= SOL + 6; y++) {
        const p = (y - HZ) / (SOL - HZ);
        // plus on est loin, plus l'eau est un miroir
        const ys = HZ - 1 - floor((y - HZ) * 1.25),
          m = 0.62 - p * 0.5;
        for (let x = GAUCHE; x < DROITE; x++) {
          const onde = sin(y * 1.9 - TR * 2 + sin(x / 30 + y) * 1.4) * (0.6 + p * 4);
          const n = renvoie(x + onde + 0.5, ys);
          const v = (1 - p) * 0.85 + (bruit(x / 34, y / 3) - 0.5) * 0.3;
          const eau = T[max(0, min(k - 1, floor(v * (k - 1) + 0.5 + (trame(x, y) - 0.5) * 0.8)))];
          // des tons en nombre fini : le mélange reste du pixel
          c.pose(x, y, n ? (0xff040404 | (fond(eau, n, m) & 0xf8f8f8)) >>> 0 : eau);
        }
      }
      // rides : de petits traits, plus longs vers nous
      graine(77);
      for (let i = 0; i < (DROITE - GAUCHE) * 0.54; i++) {
        const p = rng() ** 1.5;
        let y = HZ + 3 + p * (SOL - HZ - 6);
        let l = 2 + p * 11 * rng() + rng() * 3;
        let ph = floor(rng() * 3) + 1,
          x = GAUCHE + rng() * (DROITE - GAUCHE);
        const a = sin(TR * ph + rng() * 6.3);
        if (a > -0.35) {
          x = x + a * 1.5;
          l = l * (0.6 + a * 0.4);
          c.px(rng() < 0.4 ? P.eau[k - (p < 0.4 ? 0 : 1) - 1] : P.eau[max(1, floor(3 - p * 2 + 0.5)) - 1], x, y, l);
        }
      }
      c.px(P.eau[k - 1], GAUCHE, HZ, DROITE - GAUCHE);
      for (let x = GAUCHE; x <= DROITE - 1; x++) {
        if (bruit(x / 7, 3) > 0.55) {
          c.px(mele(P.eau[k - 1], '#ffffff', 0.4), x, HZ);
        }
      }
    },
    { n: 32, s: 5 },
  );
  boucle(
    'loin',
    "reflet de l'astre",
    (c) => {
      const T = choix(['#f4f2d8', '#fffbe2', '#ffffff'], ['#ffdf9c', '#fff2c0', '#ffffff'], ['#7f98ac', '#c0ccd2', '#f4f2de']);
      for (let y = HZ + 1; y <= SOL + 2; y++) {
        const p = (y - HZ) / (SOL - HZ);
        for (let i = 0; i <= 3; i++) {
          const a = hache(y, i);
          const s = sin(TR * (1 + mod(i, 2)) + a * 6.3 + y * 0.9);
          const e = (5 + p * 15) * (hache(i, y) - 0.5) * 2;
          let l = (2 + p * 6 + 5 * hache(y, i + 9)) * (0.55 + s * 0.45);
          if (l > 1 && (mod(y, 2) === 0 || i === 0)) {
            c.px(T[floor((1 - abs(e) / (5 + p * 15)) * 2.99)], ASX + e + s * 1.5 - l / 2, y, l);
          }
        }
      }
    },
    { n: 20, s: 3.2 },
  );
  const PX = 384,
    PY = HZ + 19;
  const HT = 62;
  boucle(
    'milieu',
    'reflet du phare',
    (c) => {
      for (let j = 0; j <= 40; j++) {
        const d = sin(j * 1.3 - TR * 2) * (0.5 + j / 14);
        if (sin(j * 1.9 - TR * 2) > -0.45 - 0.35 * (1 - j / 40)) {
          c.px(j < 30 ? P.pierre[2] : P.toit[2], PX - 6 + d + j / 14, PY + 13 + j, 13 - j / 7 + sin(j * 1.9 - TR * 2) * 1.5);
          if (P.lueur > 0.2 && mod(j, 6) < 2) {
            c.px('#ffd86a', PX - 2 + d, PY + 13 + j, 4);
          }
        }
      }
    },
    { n: 20, s: 3.6 },
  );
  fixe('milieu', 'îlot', (c) => {
    c.peint(P.pierre, PX - 34, PY - 4, PX + 36, PY + 12, (x, y) => {
      const u = (x - PX - 1) / 34,
        v = (y - PY + 1) / 12;
      if (v < -0.25 || abs(u) > (1 - max(0, v) ** 1.6 * 0.45) * (0.9 + bruit(x / 4, y / 3) * 0.16) || v > 0.98 - u * u * 0.5 + bruit(x / 3, 1) * 0.2) {
        return NaN;
      }
      return 0.62 - u * 0.28 - v * 0.35 + roche(x, y, 6, 3, 0.8);
    });
    c.peint(P.herbe, PX - 34, PY - 7, PX + 36, PY + 5, (x, y) => {
      const u = (x - PX - 1) / 33;
      const top = PY - 4 - (1 - u * u) * 2 - hache(x, 4) * 1.6;
      if (abs(u) > 0.98 || y < top || y > PY - 1 + bruit(x / 3, 9) * 5) {
        return NaN;
      }
      return 0.82 - (y - top) * 0.1 - u * 0.2 + (hache(x, y) - 0.5) * 0.25;
    });
    c.rocher(PX - 40, PY + 11, 12, 6, P.pierre);
    c.rocher(PX + 42, PY + 10, 9, 5, P.pierre);
    c.rocher(PX + 33, PY + 12, 14, 7, P.pierre);
    // marches vers la porte
    for (let i = 0; i <= 5; i++) {
      c.px(P.pierre[4], PX - 3 - i * 1.5, PY - 3 + i * 2, 7);
      c.px(P.pierre[1], PX - 3 - i * 1.5, PY - 2 + i * 2, 7);
    }
  });
  boucle(
    'milieu',
    'écume',
    (c) => {
      for (let x = -46; x <= 48; x++) {
        const a = sin(x * 0.5 + TR) + sin(x * 0.23 - TR * 2) * 0.6;
        let y = PY + 11 - (x / 46) ** 2 * 2 + (mod(x, 7) === 0 ? 1 : 0);
        if (a > 0.15) {
          c.px(mele(P.eau[P.eau.length - 1], '#ffffff', 0.5), PX + x, y);
        }
        if (a < -0.5 && mod(x, 2) === 0) {
          c.px(P.eau[P.eau.length - 2], PX + x * 1.06, y + 2);
        }
      }
    },
    { n: 16, s: 4 },
  );
  fixe('milieu', 'phare', (c) => {
    const y0 = PY - HT;
    const demi = (y: number) => {
      return 6.2 + ((y - y0) / HT) * 3.4;
    };
    // maisonnette du gardien
    c.peint(P.pierre, PX + 8, PY - 14, PX + 25, PY - 3, (x, y) => 0.72 - ((x - PX - 8) / 17) * 0.2 + maconnerie(x, y, 6, 4, 2) * 0.6);
    c.poly(
      [[PX + 6, PY - 13], [PX + 27, PY - 13], [PX + 23, PY - 22], [PX + 9, PY - 22]],
      P.toit,
      (x, y) => 0.75 - (x - PX) / 60 - (mod(y, 3) === 0 ? 0.3 : 0) + (mod(x + floor(y / 3) * 2, 4) === 0 ? -0.1 : 0),
      0.3,
    );
    c.px(P.pierre[2], PX + 19, PY - 27, 3, 6);
    c.px(P.pierre[1], PX + 18, PY - 28, 5, 1);
    c.px(P.lueur > 0.2 ? '#ffd86a' : P.pierre[0], PX + 13, PY - 10, 3, 3);
    c.px(BOIS[1], PX + 19, PY - 9, 4, 6);
    c.colonne(PX, y0, PY - 3, demi, P.pierre, (u, y, x) => 0.1 + maconnerie(x + u * u * 2, y, 6, 4, 5) * 0.75);
    // deux bandeaux rouges se devinent sous la chaux
    for (const b of [[12, 10], [34, 10]] as const) {
      c.colonne(PX, y0 + b[0], y0 + b[0] + b[1], demi, P.toit, (u, y, x) => 0.12 + maconnerie(x + u * u * 2, y, 6, 4, 5) * 0.6);
    }
    for (const [i, y] of rangs([6, 27, 48] as const)) {
      c.px(P.pierre[0], PX - 2 + mod(i, 2) * 2, y0 + y - 1, 4, 6);
      c.px(P.lueur > 0.2 ? '#ffd86a' : '#ffe8a0', PX - 1 + mod(i, 2) * 2, y0 + y, 2, 4);
      c.px(P.pierre[5], PX - 2 + mod(i, 2) * 2, y0 + y + 5, 4);
    }
    c.px(BOIS[1], PX - 3, PY - 12, 6, 9);
    c.px(BOIS[3], PX - 3, PY - 12, 1, 9);
    c.px(P.pierre[5], PX - 4, PY - 13, 8);
    c.px('#ffd23f', PX + 1, PY - 8);
    // la galerie et la lanterne
    c.px(P.pierre[1], PX - 10, y0 + 1, 21, 2);
    c.px(P.pierre[4], PX - 10, y0, 21);
    c.px(P.pierre[2], PX - 8, y0 + 3, 17);
    for (let x = -10; x <= 10; x += 3) {
      c.px(P.pierre[3], PX + x, y0 - 4, 1, 4);
    }
    c.px(P.pierre[4], PX - 10, y0 - 5, 21);
    c.colonne(PX + 0.5, y0 - 12, y0, 5.5, ['#d88a2a', '#f4b43c', '#ffdf70', '#fff4b8', '#fffdf0'], () => 0.1);
    for (let x = -5; x <= 5; x += 5) {
      c.px(P.pierre[0], PX + x, y0 - 12, 1, 12);
    }
    c.px(P.pierre[1], PX - 7, y0 - 13, 15);
    c.px(P.pierre[4], PX - 7, y0 - 14, 9);
    c.peint(P.toit, PX - 8, y0 - 25, PX + 10, y0 - 13, (x, y) => {
      const p = (y - y0 + 25) / 11;
      const e = 1 + p ** 1.4 * 7.5;
      const u = (x - PX) / e;
      if (abs(u) > 1) {
        return NaN;
      }
      return eclat(u * 0.9, -0.3) + (mod(y, 3) === 0 ? -0.12 : 0);
    });
    c.px('#ffd23f', PX, y0 - 27, 1, 2);
    c.pin(PX - 22, PY - 2, 25, P.pins);
    c.pin(PX - 14, PY - 1, 17, P.pins);
    c.pin(PX + 29, PY - 1, 15, P.pins);
    c.feuillage(
      [[PX - 28, PY - 6, 4], [PX - 9, PY - 4, 3]],
      P.herbe,
    );
  });
  boucle(
    'milieu',
    'faisceau',
    (c) => {
      let y = PY - HT - 7;
      if (P.lueur > 0.1) {
        for (const s of [TR, TR + pi] as const) {
          const d = cos(s),
            f = abs(cos(s));
          for (let x = 6; x <= 210; x++) {
            const X = PX + (d < 0 ? -x : x);
            const e = 1 + x * 0.075;
            if (x < 210 * f) {
              for (let j = -e; j <= e; j++) {
                const Y = floor(y - x * 0.05 + j + 0.5);
                const v = (0.55 * P.lueur + 0.1) * (1 - x / (210 * f)) * (1 - (abs(j) / (e + 1)) ** 2);
                const k = floor(v * 7 + trame(X, Y) * 0.9);
                if (k > 0) {
                  c.pose(floor(X), Y, (floor((k / 7) * 255) << 24) | 0xb0f0ff);
                }
              }
            }
          }
        }
      }
      c.px('#ffffff', PX - 2, y - 2, 5, 4);
      // le fanion
      for (let i = 0; i <= 7; i++) {
        const s = floor(sin(TR * 2 - i * 0.8) * (i / 5) + 0.5);
        c.px(mod(i, 4) < 2 ? '#ffd23f' : '#f0a828', PX + 1 + i, y - 20 + s, 1, 4);
      }
      c.px(P.pierre[1], PX, y - 22, 1, 7);
    },
    { n: 48, s: 9 },
  );
  boucle(
    'loin',
    'oiseaux',
    (c) => {
      if (nuit > 0.6) {
        return;
      }
      for (const [i, q] of rangs([[236, 58], [247, 53], [256, 60], [226, 63], [330, 46]] as const)) {
        const a = sin(TR * 3 + i * 1.7);
        let x = q[0],
          y = q[1] + sin(TR + i);
        const col = choix('#4a5c7c', '#4a3c5c');
        c.px(col, x, y, 2);
        c.px(col, x - 2, y - ((a > 0.3 && 1) || (a < -0.3 && -1) || 0), 2);
        c.px(col, x + 2, y - ((a > 0.3 && 1) || (a < -0.3 && -1) || 0), 2);
      }
    },
    { n: 36, s: 4 },
  );
  fixe('sol', 'ponton', (c) => {
    let y = SOL - 13;
    for (const q of [[104, 4], [120, 6], [136, 8], [152, 10], [166, 10]] as const) {
      c.px(BOIS[1], q[0], y - 5, 3, 7 + q[1]);
      c.px(BOIS[3], q[0], y - 5, 1, 7 + q[1]);
      c.px(BOIS[4], q[0], y - 6, 3);
    }
    c.peint(
      BOIS,
      84,
      y,
      172,
      y + 6,
      (x, yy) => {
        if (yy >= y + 4) {
          return 0.12 + (mod(x, 5) === 0 ? -0.1 : 0.06);
        }
        return 0.66 + (hache(floor(x / 5), 3) - 0.5) * 0.3 + (mod(x, 5) === 0 ? -0.35 : 0) + (yy === y ? 0.18 : 0);
      },
      0.3,
    );
    // une lanterne au bout
    c.px(BOIS[0], 165, y - 19, 1, 19);
    c.px(BOIS[0], 161, y - 19, 5, 1);
    c.px('#ffb04a', 160, y - 17, 3, 4);
    c.px('#fff0b0', 161, y - 16, 1, 2);
    c.px(BOIS[0], 160, y - 18, 3, 1);
  });
  boucle(
    'sol',
    'barque',
    (c) => {
      let x = 190,
        y = floor(SOL - 13 + sin(TR) * 0.9 + 0.5);
      const g = sin(TR + 0.8) * 0.04;
      c.peint(
        BOIS,
        x - 16,
        y - 7,
        x + 19,
        y + 6,
        (a, b) => {
          const u = (a - x) / 16,
            v = (b - y - (a - x) * g) / 6;
          if (abs(u) > 1 || v < -0.55 - u * u * 0.55 || v > 0.75 - u ** 4 * 0.9) {
            return NaN;
          }
          if (v < -0.3 - u * u * 0.5) {
            return 0.95;
          }
          return 0.68 - u * 0.15 - v * 0.3 + (mod(b - y, 3) === 0 ? -0.22 : 0);
        },
        0.3,
      );
      c.trait(
        [[x - 6, y - 4], [x + 12, y - 12]],
        1.4,
        1.4,
        BOIS,
      );
      c.trait(
        [[x + 12, y - 12], [x + 16, y - 14]],
        2.6,
        2.6,
        BOIS,
      );
      for (let i = -13; i <= 13; i++) {
        if (mod(i + floor(sin(TR + i) * 2), 3) !== 0) {
          c.px(BOIS[0], x + i + sin(TR), y + 6 + mod(i, 2));
          c.px(P.eau[1], x + i * 0.8, y + 8 + mod(i, 2));
        }
      }
      // l'amarre
      for (let i = 0; i <= 10; i++) {
        c.px(P.terre[4], 169 + i * 0.6, SOL - 17 + sin((i / 10) * pi) * 4 + i * 0.1);
      }
    },
    { n: 16, s: 4 },
  );
  fixe('sol', 'rive : pins', (c) => {
    const D = voile(P.pins, P.air, 0.16);
    for (const q of [[4, 78], [24, 66], [42, 74], [60, 50], [74, 38], [418, 44], [434, 62], [452, 80], [474, 70]] as const) {
      c.pin(q[0], SOL + 1, q[1], D);
    }
    for (const q of [[-4, 62], [14, 96], [33, 54], [52, 66], [67, 34], [84, 24], [408, 26], [426, 34], [444, 58], [463, 98], [482, 60]] as const) {
      c.pin(q[0], SOL + 2, q[1], P.pins);
    }
    c.feuillage(
      [[92, SOL - 3, 6], [99, SOL - 1, 5], [78, SOL - 2, 5]],
      P.herbe,
    );
    c.feuillage(
      [[400, SOL - 2, 6], [408, SOL - 1, 5]],
      P.herbe,
    );
    c.rocher(112, SOL + 3, 18, 9, P.pierre, P.herbe);
    c.rocher(125, SOL + 3, 9, 5, P.pierre);
    c.rocher(386, SOL + 3, 15, 8, P.pierre, P.herbe);
  });
  sol({ herbe: P.herbe, chemin: P.terre, bas: P.bas, cailloux: P.pierre });
  // le vent passe par vagues
  boucle(
    'sol',
    'herbes au vent',
    (c) => {
      graine(5);
      for (let x = 0; x <= L; x += 1.7) {
        const d = bruit(x / 22, 6);
        if (d > 0.3) {
          brin(c, x, SOL + 3, 3 + d * 7 * rng() + rng() * 2, P.herbe, 2 + floor(rng() * 2));
        }
      }
      // joncs au bord de l'eau
      for (const q of [[98, 13], [214, 12], [222, 8], [340, 12], [396, 10]] as const) {
        for (let i = 1; i <= q[1]; i++) {
          const [X, Y] = brin(c, q[0] + rng() * 16, SOL + 2, 10 + rng() * 13, P.herbe, 1 + floor(rng() * 2));
          if (mod(i, 3) === 0) {
            c.px(P.terre[1], X - 0.5, Y - 3, 2, 5);
            c.px(P.terre[3], X - 0.5, Y - 3, 1, 4);
          }
        }
      }
    },
    { n: 24, s: 5 },
  );
  fixe(
    'sol',
    'bivouac',
    (c) => {
      let x = 456;
      c.px(BOIS[0], x - 9, SOL + 6, 19, 2);
      for (let i = -2; i <= 2; i++) {
        c.rocher(x + i * 5, SOL + 9 - mod(abs(i), 2), 6, 5, P.pierre);
      }
      c.trait(
        [[x - 7, SOL + 5], [x + 6, SOL + 1]],
        3,
        3,
        BOIS,
      );
      c.trait(
        [[x + 7, SOL + 5], [x - 6, SOL + 1]],
        3,
        3,
        BOIS,
      );
      // une bûche pour s'asseoir
      c.colonne(x + 21, SOL - 1, SOL + 7, 9, BOIS, (_u, y) => -0.1 - (y - SOL) * 0.05 + (mod(y, 3) === 0 ? -0.14 : 0));
      c.boule(x + 12, SOL + 3, 3, 4, [BOIS[2], BOIS[4], BOIS[5]]);
    },
    { seul: true },
  );
  boucle(
    'sol',
    'feu',
    (c) => {
      let x = 456,
        y = SOL + 3;
      for (let j = 0; j <= 9; j++) {
        for (let i = -20; i <= 20; i++) {
          const d = (i / 20) ** 2 + ((j - 3) / 5) ** 2;
          const k = floor((1 - d) * (0.5 + 0.1 * sin(TR * 3)) * 5 + trame(x + i, y + j) * 0.8);
          if (d < 1 && k > 0) {
            c.pose(x + i, y + j + 2, (floor((k / 5) * 200) << 24) | 0x3a9aff);
          }
        }
      }
      c.peint(
        FEU,
        x - 8,
        y - 24,
        x + 9,
        y + 1,
        (a, b) => {
          const h = (y - b) / (19 + 2 * sin(TR * 3));
          // la boucle du bruit : deux passages fondus
          const k = AV;
          const f = (q: number) => {
            return bruit((a - x) / 3.2 + 9, (b + q * 48) / 5);
          };
          const g = f(k) * (1 - k) + f(k - 1) * k;
          const e = (1 - h) ** 0.75 * 7.2 * (h < 0.15 ? 0.75 + h * 1.7 : 1);
          const d = abs(a - x + sin(TR * 2 + h * 4) * h * 2.6) / e;
          const v = 1.12 - d * 0.75 - h * 0.75 + (g - 0.5) * 0.9;
          if (h > 1 || d > 1.1 || v < 0.22) {
            return NaN;
          }
          return v;
        },
        0.3,
      );
      for (let i = 0; i <= 8; i++) {
        const p = mod(AV * (1 + mod(i, 2)) + i * 0.137, 1);
        if (p < 0.9) {
          c.px((p < 0.3 && '#ffe98a') || (p < 0.6 && '#ff9a2a') || '#b83a1c', x + sin(p * 9 + i * 2) * (2 + p * 6) + mod(i, 3) - 1, y - 14 - p * 58);
        }
      }
    },
    { n: 24, s: 1.5, seul: true },
  );
  boucle(
    'sol',
    'premier plan',
    (c) => {
      graine(11);
      const B = P.bas;
      const F = [B[1], B[2], B[3], B[4], P.herbe[2]];
      // buissons en contre-jour, de part et d'autre
      for (const q of [[8, 266, 20], [34, 272, 16], [92, 276, 15], [236, 279, 14], [262, 280, 11], [330, 277, 13], [420, 275, 16], [448, 268, 18], [478, 262, 20]] as const) {
        const d = sin(TR + q[0] * 0.05) * 0.8;
        c.feuillage(
          [
            [q[0] + d, q[1], q[2]],
            [q[0] - q[2] * 0.8, q[1] + 5, q[2] * 0.7],
            [q[0] + q[2] * 0.85 + d * 0.5, q[1] + 4, q[2] * 0.75],
          ],
          [B[0], B[1], B[2], B[3], B[4]],
          0.08,
        );
      }
      for (let x = 0; x <= L; x += 3.1) {
        const d = bruit(x / 26, 21);
        if (d > 0.42) {
          brin(c, x, BAS, 9 + d * 22 * rng(), F, 1 + floor(rng() * 2));
        }
      }
      const FL = choix(['#f0e6da', '#e88a9a', '#f4c84a'], ['#f0e6da', '#e88a9a', '#f4c84a'], ['#5a5c8c', '#7a80a8', '#6a4c74']);
      for (let i = 1; i <= 26; i++) {
        let x = rng() * L,
          y = SOL + 30 + rng() * 40;
        const [X, Y] = brin(c, x, y, 5 + rng() * 6, F, 2);
        const k = FL[mod(i, 3)];
        c.px(k, X - 1, Y, 3);
        c.px(k, X, Y - 1, 1, 3);
        c.px(mod(i, 3) === 2 ? '#a8642c' : '#ffd86a', X, Y);
      }
      c.rocher(150, 258, 30, 13, [B[0], B[1], P.pierre[0], P.pierre[1], P.pierre[2]], [B[2], B[3], B[4]]);
      c.rocher(172, 260, 14, 7, [B[0], B[1], P.pierre[0], P.pierre[1]]);
      c.rocher(356, 250, 22, 10, [B[0], B[1], P.pierre[0], P.pierre[1], P.pierre[2]], [B[2], B[3], B[4]]);
    },
    { n: 24, s: 6 },
  );
  vif(
    'air',
    'lucioles',
    (c) => {
      graine(3);
      for (let i = 1; i <= choix(7, 20); i++) {
        let x = rng() * L,
          y = SOL - 34 + rng() * 80,
          f = rng() * 6.3;
        [x, y] = [x + sin(TR + f) * 7, y + sin(TR * 2 + f) * 3];
        const v = sin(TR * 2 + f * 2);
        if (v > -0.2) {
          if (v > 0.4) {
            for (const d of [[-1, 0], [1, 0], [0, -1], [0, 1]] as const) {
              c.px('#c8a04a', x + d[0], y + d[1]);
            }
          }
          c.px('#fff0a8', x, y);
        }
      }
    },
    { s: 9 },
  );
}
