import { sin, floor, abs, max, min, pi, mod, rangs, trame, hache, bruit, voile, eclat, roche, type Calque } from '../pinceau';
import { L, SOL, AV, TR, GAUCHE, DROITE, BAS,  fixe, boucle, choix, lum, voileau, ciel, astre, sol, air } from '../scene';

export function braise() {
  // ici la lumière vient de la lave : l'heure ne fait que teinter
  const ROC = lum(['#1a0f1a', '#2e1a24', '#48282e', '#683c3a', '#8c5648', '#b47c5c'], 0.5);
  const BAS_ = lum(['#120b14', '#20131c', '#342028', '#4c3036', '#6a4644'], 0.5);
  const CEN = lum(['#2c2028', '#46343a', '#664e4e', '#8a6e66', '#b09484'], 0.5);
  const LAVE = ['#6c1410', '#a82814', '#e04c18', '#ff8424', '#ffc03c', '#fff0a0'];
  const FUM = choix(['#4c3034', '#6c4440', '#8c5c4c', '#b07c5c'], ['#24101c', '#3c1c24', '#5c2c2c', '#8c4434'], ['#140a14', '#22121c', '#381c24', '#58282a']);
  const AIR = choix('#d88c54', '#c04c28', '#5c1c20');
  ciel(
    {
      jour: ['#4c2c34', '#6c3c3c', '#905040', '#b46c48', '#d89054', '#f4b868', '#fcd88c'],
      couchant: ['#1c0c18', '#341420', '#581c24', '#882c24', '#c04c28', '#ec7c34', '#fcb450'],
      nuit: ['#0a060e', '#160a14', '#28101a', '#44161e', '#6c2220', '#983824', '#c8582c'],
    },
    186,
    0.3,
  );
  astre(16, 14, {
    disque: choix('#fff0c0', '#ffd890'),
    halo: choix('#f8c070', '#f88c40', '#7c6470'),
    lune: ['#b89088', '#dcb8a4', '#f4dcc4', '#fff2dc'],
  });
  fixe(
    'ciel',
    'nuées de cendre',
    (c) => {
      for (const q of [[-20, 34, 170, 9], [120, 20, 160, 8], [60, 78, 120, 6], [210, 52, 110, 6], [380, 88, 130, 7], [-30, 108, 110, 5]] as const) {
        c.cirrus(q[0], q[1], q[2], q[3], FUM);
      }
    },
    { derive: 1.4 },
  );
  const VX = 330,
    VH = 142;
  boucle(
    'loin',
    'panache',
    (c) => {
      for (let k = 0; k <= 21; k++) {
        const p = mod(k / 22 + AV, 1);
        const r = 7 + p * 34;
        let X = VX - 2 + p ** 1.5 * 78 + sin(p * 9 + k * 1.3) * 5,
          Y = SOL - VH - 2 - p * 78;
        c.peint(
          FUM,
          X - r,
          Y - r * 0.8,
          X + r,
          Y + r * 0.8,
          (a, b) => {
            const u = (a - X) / r,
              v = (b - Y) / (r * 0.8);
            const d = u * u + v * v + (bruit(a / 5 + k * 9, b / 5) - 0.5) * 0.4;
            if (d > 1) {
              return NaN;
            }
            // le dessous rougeoie près du cratère
            return eclat(u, v) * 0.85 + max(0, v) * max(0, 1 - p * 2.4) * 0.8;
          },
          0.6,
        );
      }
    },
    { n: 40, s: 7 },
  );
  fixe('loin', 'volcans lointains', (c) => {
    c.massif(SOL - 2, 66, 58, voile(ROC, AIR, 0.5), { min: 0.35, raide: 0.95 });
    c.brume(SOL - 50, SOL - 2, AIR, 0.8);
  });
  const flanc = (y: number) => {
    const p = (y - SOL + VH) / VH;
    return 19 + p ** 1.55 * 150;
  };
  fixe('loin', 'grand volcan', (c) => {
    c.peint(ROC, VX - 176, SOL - VH - 6, VX + 178, SOL + 2, (x, y) => {
      const p = (y - SOL + VH) / VH;
      const bord = SOL - VH + (bruit(x / 4, 2) - 0.5) * 5 + ((x - VX) / 19) ** 2 * -3;
      if (y < bord) {
        return NaN;
      }
      const e = flanc(max(SOL - VH, y)) + (bruit(y / 7, x < VX ? 1 : 5) - 0.5) * 9;
      const u = (x - VX) / e;
      if (abs(u) > 1) {
        return NaN;
      }
      // ravines qui rayonnent du cratère
      const r = u * 15;
      const rav = bruit(r + 30, p * 2.4) - 0.5;
      const fin = bruit(r * 3 + 9, p * 7) - 0.5;
      return 0.54 - u * 0.2 + rav * 0.62 + fin * 0.3 - p * 0.06 + (bruit(x / 3, y / 3) - 0.5) * 0.1;
    });
    c.brume(SOL - 46, SOL + 2, AIR, 0.5);
  });
  const COUL = [[-10, -0.42, 126, 1], [1, 0.06, 138, 1.4], [11, 0.5, 118, 1], [-3, -0.16, 84, 0.8]];
  const filon = (q: readonly number[], j: number) => {
    const p = j / VH;
    return VX + q[0] + q[1] * p ** 1.35 * 128 + (bruit(j / 11 + q[0], 3) - 0.5) * 17 * min(1, p * 4);
  };
  boucle(
    'loin',
    'coulées',
    (c) => {
      // le cratère bout
      for (let x = -17; x <= 17; x++) {
        const h = 3 + sin(x * 0.6 + TR) + sin(x * 0.33 - TR * 2) * 0.8;
        for (let j = 0; j <= h; j++) {
          c.px(LAVE[max(3, 6 - floor(j * 1.2)) - 1], VX + x, SOL - VH + (x / 19) ** 2 * -3 - 1 + j);
        }
      }
      for (const [k, q] of rangs(COUL)) {
        for (let j = 2; j <= q[2]; j++) {
          const x = filon(q, j),
            l = (2.2 + (j / q[2]) * 3.4) * q[3] * (0.75 + bruit(j / 7, k) * 0.5);
          for (let i = -l; i <= l; i++) {
            const d = 1 - abs(i) / (l + 0.4);
            // la clarté descend avec la lave
            const v = 0.34 + d * 0.42 + (bruit(i / 2 + k * 7, 0) - 0.5) * 0.1 + sin(j * 0.3 - TR * 3 + k * 2) * 0.16 - (j / q[2]) * 0.16;
            c.px(LAVE[max(1, min(6, 1 + floor(v * 5.99 + (trame(floor(x + i), j) - 0.5) * 0.5))) - 1], x + i, SOL - VH + j);
          }
        }
        for (let j = 12; j <= q[2]; j += 16) {
          c.halo(filon(q, j), SOL - VH + j, 13, '#ff6a24', 0.5);
        }
      }
      c.halo(VX, SOL - VH - 2, 52, '#ff7a2a', 0.85 + 0.12 * sin(TR), 0.75);
      // bombes : elles montent, basculent, retombent
      for (let i = 1; i <= 14; i++) {
        const p = mod(AV * (1 + mod(i, 2)) + i * 0.173, 1);
        const x = VX + (hache(i, 3) - 0.5) * 130 * p,
          y = SOL - VH - sin(p * pi) * (26 + hache(i, 5) * 30) + p * p * 26;
        for (let z = 0; z <= 2; z++) {
          const pz = max(0, p - z * 0.025);
          voileau(c, VX + (hache(i, 3) - 0.5) * 130 * pz, SOL - VH - sin(pz * pi) * (26 + hache(i, 5) * 30) + pz * pz * 26, LAVE[5 - z - 1], 1 - z * 0.3);
        }
        c.px(p < 0.5 ? LAVE[5] : LAVE[3], x, y, mod(i, 3) === 0 ? 2 : 1, mod(i, 3) === 0 ? 2 : 1);
      }
    },
    { n: 36, s: 3.6 },
  );
  // orgues de basalte : des fûts serrés, coupés net
  const orgues = (c: Calque, x: number, l: number, h: number, V: number, s: number) => {
    const R = V ? voile(ROC, AIR, V) : ROC;
    let k = 0;
    let X = x;
    while (X < x + l) {
      const e = 5 + hache(k, s) * 3;
      const u = (X - x) / l;
      const hh = h * sin((u * 0.86 + 0.1) * pi) ** 0.7 * (0.72 + hache(k, s + 3) * 0.36);
      const top = SOL + 3 - hh;
      c.peint(
        R,
        X,
        top,
        X + e,
        SOL + 3,
        (a, b) => {
          const w = (a - X) / e;
          return (
            ((w < 0.3 && 0.74) || (w < 0.68 && 0.5) || 0.2) -
            ((b - top) / h) * 0.16 +
            (mod(floor(b + hache(k, 1) * 17), 17) === 0 ? -0.2 : 0) +
            (bruit(a / 2, b / 4) - 0.5) * 0.16
          );
        },
        0.4,
      );
      c.peint(R, X, top - 2, X + e, top + 1, (a, _b) => 0.98 - ((a - X) / e) * 0.18);
      X = X + e - 0.6;
      k = k + 1;
    }
  };
  fixe('milieu', 'orgues lointaines', (c) => {
    orgues(c, 126, 64, 62, 0.3, 2);
    orgues(c, 232, 40, 36, 0.3, 5);
    orgues(c, 404, 84, 74, 0.26, 8);
    c.brume(SOL - 34, SOL + 3, AIR, 0.45);
  });
  fixe('milieu', 'orgues', (c) => {
    orgues(c, -16, 86, 124, NaN, 11);
    orgues(c, 60, 36, 48, NaN, 14);
    orgues(c, 428, 74, 96, NaN, 17);
  });
  boucle(
    'milieu',
    'fleuve de lave',
    (c) => {
      for (let x = GAUCHE; x <= DROITE - 1; x++) {
        const top = SOL - 11 + sin(x / 23 + TR) * 0.9 + sin(x / 9 - TR) * 0.7;
        for (let y = floor(top); y <= SOL + 5; y++) {
          // plaques de croûte à la dérive, sur une boucle de 480 px
          let X = x - AV * 48;
          const f = (o: number) => {
            return roche(X + o, y * 2.4, 12, 7);
          };
          const w = AV;
          const a = f(0);
          const b = f(48);
          const v = trame(x, y) < w ? b : a;
          let k = (v === -0.26 && 5) || (v > 0.06 && 2) || (v > -0.06 && 3) || 4;
          if (y - top < 1) {
            k = 6;
          }
          c.px(LAVE[k - 1], x, y);
        }
      }
      // bulles
      for (let i = 0; i <= 12; i++) {
        const p = mod(AV * 2 + i * 0.31, 1);
        const x = 20 + i * 37,
          y = SOL - 6;
        if (p < 0.5) {
          const r = 1 + p * 5;
          c.peint([LAVE[2], LAVE[3], LAVE[4], LAVE[5]], x - r, y - r, x + r + 1, y + 1, (a, b) => {
            const u = (a - x) / r,
              v = (b - y) / r;
            if (u * u + v * v > 1) {
              return NaN;
            }
            return eclat(u, v);
          });
        } else if (p < 0.64) {
          for (let s = -1; s <= 1; s++) {
            c.px(LAVE[4], x + s * (p - 0.5) * 44, y - 5 - (1 - abs(s)) * 3, 1, 2);
          }
        }
      }
      for (let x = GAUCHE; x <= DROITE; x += 26) {
        c.halo(x, SOL - 9, 24, '#ff6a20', 0.42 + 0.08 * sin(TR + x), 0.8);
      }
    },
    { n: 40, s: 8 },
  );
  fixe('sol', 'arbres calcinés', (c) => {
    const B = [ROC[0], ROC[1], ROC[2], ROC[3]];
    const arbre = (x: number, h: number, s: number) => {
      c.trait(
        [[x, SOL + 5], [x + s * 3, SOL - h * 0.3], [x - s * 2, SOL - h * 0.62], [x + s * 4, SOL - h]],
        8,
        1.6,
        B,
        (a, b) => (bruit(a / 1.6, b / 6) - 0.5) * 0.5,
      );
      for (const q of ([[0.38, -1, 0.34], [0.5, 1, 0.42], [0.66, -1, 0.32], [0.78, 1, 0.24]] as const)) {
        const y = SOL - h * q[0],
          d = q[1] * s;
        c.trait(
          [
            [x, y],
            [x + d * h * q[2] * 0.55, y - h * 0.1],
            [x + d * h * q[2], y - h * 0.26],
          ],
          3.6,
          1,
          B,
        );
        c.trait(
          [
            [x + d * h * q[2] * 0.55, y - h * 0.1],
            [x + d * h * q[2] * 0.95, y - h * 0.06],
          ],
          2,
          1,
          B,
        );
      }
      for (let sg = -1; sg <= 1; sg += 2) {
        c.trait(
          [[x, SOL], [x + sg * 10, SOL + 5]],
          4,
          1.4,
          B,
        );
      }
    };
    arbre(110, 62, 1);
    arbre(212, 46, -1);
    arbre(398, 70, -1);
    arbre(290, 32, 1);
    c.rocher(150, SOL + 6, 30, 15, ROC);
    c.rocher(170, SOL + 6, 14, 8, ROC);
    c.rocher(258, SOL + 6, 24, 12, ROC);
    c.rocher(362, SOL + 6, 20, 11, ROC);
  });
  // un pont de pierre brisé
  boucle(
    'sol',
    'braises des troncs',
    (c) => {
      for (const [i, q] of rangs([[110, 62, 1], [212, 46, -1], [398, 70, -1]] as const)) {
        for (let j = 4; j <= q[1] * 0.5; j++) {
          const v = 0.5 + 0.5 * sin(TR + j * 0.4 + i);
          if (hache(j, i) > 0.45) {
            c.px(LAVE[2 + floor(v * 2.9)], q[0] + sin(j / 7) * 1.6 + (q[2] * j) / 20, SOL - j);
          }
        }
        c.halo(q[0], SOL - q[1] * 0.2, 15, '#ff7a2a', 0.35 + 0.15 * sin(TR + i));
      }
    },
    { n: 16, s: 3 },
  );
  sol({
    herbe: CEN,
    chemin: lum(['#1e141c', '#34242a', '#4e383a', '#6c504a', '#8e6e60', '#b49480'], 0.5),
    cailloux: CEN,
    nb: 90,
    lisse: true,
    crete: 3,
    bas: BAS_,
    talus: (x, y, v) => 0.92 - v * 0.6 + roche(x, y, 19, 9, 0.7) * 1.1 + (bruit(x / 3, y / 3) - 0.5) * 0.2,
  });
  boucle(
    'sol',
    'failles ardentes',
    (c) => {
      // les fentes de la roche laissent voir le feu
      for (let y = SOL + 18; y <= BAS - 1; y++) {
        for (let x = 0; x <= L - 1; x++) {
          if (roche(x, y, 19, 9, 0.7) === -0.26) {
            const z = bruit(x / 34, y / 22);
            if (z > 0.5) {
              const v = (z - 0.5) * 2.4 + sin(TR - x / 31 + y / 17) * 0.24;
              if (v > 0.12) {
                c.px(LAVE[max(1, min(6, 1 + floor(v * 5))) - 1], x, y);
              }
            }
          }
        }
      }
      for (let i = 1; i <= 16; i++) {
        const x = hache(i, 51) * L,
          y = SOL + 26 + hache(i, 52) * 46;
        if (bruit(x / 34, y / 22) > 0.56) {
          c.halo(x, y, 20, '#ff5a1c', 0.34 + 0.14 * sin(TR + i), 0.7);
        }
      }
    },
    { n: 24, s: 5 },
  );
  fixe('sol', 'premier plan', (c) => {
    for (const q of [[8, 30, 46], [30, 20, 26], [236, 18, 20], [258, 14, 15], [452, 26, 34], [474, 34, 54]] as const) {
      c.poly(
        [
          [q[0] - q[1] / 2, BAS],
          [q[0] - q[1] * 0.22, BAS - q[2] * 0.62],
          [q[0] + 1, BAS - q[2]],
          [q[0] + q[1] * 0.24, BAS - q[2] * 0.5],
          [q[0] + q[1] / 2, BAS],
        ],
        [BAS_[0], BAS_[0], BAS_[1], BAS_[2], BAS_[3]],
        (x, y) => (x < q[0] - (BAS - y) * 0.02 ? 0.76 : 0.3) + roche(x, y, 9, 3) * 0.6,
      );
    }
  });
  air('braises', 74, (c, i, a, b, f) => {
    const v = 1 + mod(i, 2);
    const p = mod(b + AV * v, 1);
    const x = a * L + sin(TR + f * 6.3 + p * 7) * 9,
      y = BAS - p * BAS * 1.05;
    let k = (p < 0.35 && LAVE[5]) || (p < 0.65 && LAVE[3]) || LAVE[2];
    if (mod(i, 6) === 0) {
      c.halo(x, y, 5, '#ff8a2a', 0.55);
    }
    c.px(k, x, y, mod(i, 5) === 0 ? 2 : 1, mod(i, 5) === 0 ? 2 : 1);
  });
  air('cendres', 40, (c, i, a, b, f) => {
    c.px(CEN[2 + mod(i, 3)], mod(a * L + sin(TR + f * 6) * 8, L), mod(b + AV, 1) * SOL);
  });
}
