import { type Rampe, sin, cos, floor, sqrt, abs, max, min, pi, mod, rangs, graine, rng, hache, bruit, mele, voile, encre, eclat, roche, maconnerie } from '../pinceau';
import { L, SOL, AV, TR, jour, nuit, fixe, boucle, choix, lum, ciel, astre, sol, prairie, air } from '../scene';

export function citadelle() {
  const P = choix(
    ['#3c3468', '#584c88', '#786aa8', '#9c8ec4', '#c4b6dc', '#ece0f0'],
    ['#281848', '#402860', '#603c7c', '#885894', '#bc80a4', '#f4b8ac'],
    ['#140e2c', '#221844', '#34265e', '#4c3a7c', '#6c589c', '#9c88c0'],
  );
  const TUI = choix(
    ['#4c2054', '#74306c', '#a04880', '#cc6c94', '#f0a0b0'],
    ['#3c1440', '#642054', '#983464', '#d0586c', '#fc9c80'],
    ['#200c2c', '#381440', '#582058', '#80346c', '#b05888'],
  );
  const CR = choix(
    ['#4c4480', '#6458a0', '#8074bc', '#a498d4', '#ccc0e8'],
    ['#34204c', '#4c2c68', '#6c4080', '#985890', '#d08098'],
    ['#120c28', '#1c1438', '#2a1e50', '#3c2c68', '#584484'],
  );
  const AIR = choix('#d8c0e4', '#ec8c94', '#6c3480');
  const NU = choix(['#b0a0d4', '#ccbce4', '#e6d8f0', '#fff6fa'], ['#74408c', '#b0588c', '#ec8890', '#ffc8a0'], ['#241648', '#3a2064', '#5c3080', '#8c4c94']);
  const FEU = ['#6c2c14', '#c0601c', '#f09c30', '#ffd060', '#fff4b8'];
  const VIO = ['#5c2ca0', '#8c50dc', '#c08cff', '#ecd4ff', '#ffffff'];
  const VERT = lum(['#1c3438', '#28504a', '#3c7058', '#5c9464', '#8cb874']);
  ciel(
    {
      jour: ['#5450a8', '#6c68c0', '#8c84d0', '#b0a4dc', '#d0c0e6', '#eed8ec', '#fcecec'],
      couchant: ['#281c5c', '#4c2c78', '#7c3c8c', '#b45094', '#e4708c', '#fc9c84', '#ffcc94'],
      nuit: ['#080618', '#120c2c', '#201444', '#36205e', '#542c78', '#7c3c88', '#ac5894'],
    },
    180,
    0.3,
  );
  astre(15, 40, { halo: nuit > 0.4 ? '#a878c0' : undefined, lune: ['#b4a4c0', '#d4c4d0', '#efe0dc', '#fff6ea'] });
  fixe(
    'ciel',
    'nuages',
    (c) => {
      c.cirrus(20, 76, 150, 5, NU);
      c.cirrus(330, 40, 150, 5, NU);
      c.cirrus(150, 116, 160, 4, NU);
      c.cirrus(-20, 112, 110, 4, NU);
      c.cumulus(-30, 160, 140, 34, voile(NU, AIR, 0.3));
      c.cumulus(376, 158, 130, 38, voile(NU, AIR, 0.3));
    },
    { derive: 1.4 },
  );
  fixe('loin', 'aiguilles', (c) => {
    c.massif(SOL, 104, 40, voile(CR, AIR, 0.5), { min: 0.35, raide: 1.7 });
    c.brume(SOL - 70, SOL, AIR, 0.8);
    c.massif(SOL + 2, 66, 32, voile(CR, AIR, 0.2), { min: 0.3, raide: 1.6 });
    c.brume(SOL - 40, SOL + 2, AIR, 0.75);
  });
  const X0 = 268,
    B = SOL - 32;
  const lampes: number[][] = [],
    visibles: number[][] = [],
    fanions: number[][] = [];
  fixe('milieu', 'piton', (c) => {
    c.peint(CR, X0 - 160, B - 6, X0 + 170, SOL + 4, (x, y) => {
      const p = (y - B + 4) / (SOL - B + 6);
      const e = 112 + p ** 1.3 * 40 + (bruit(y / 6, x < X0 ? 1 : 4) - 0.5) * 14;
      let u = (x - X0) / e;
      if (abs(u) > 1 || y < B - 3 + abs(u) ** 3 * 14 + (bruit(x / 6, 3) - 0.5) * 4) {
        return NaN;
      }
      return 0.56 - u * 0.24 - p * 0.22 + roche(x, y, 12, 6, 1.3) * 0.9 + (bruit(x / 4, y / 7) - 0.5) * 0.2;
    });
    c.feuillage(
      [[X0 - 104, B + 6, 7], [X0 - 96, B + 9, 5], [X0 + 106, B + 7, 7], [X0 + 116, B + 11, 6]],
      VERT,
    );
  });
  fixe('milieu', 'château', (c) => {
    const fenetre = (x: number, y: number, l: number, h: number, allume: boolean) => {
      c.px(P[0], x - 1, y - 1, l + 2, h + 2);
      c.px(P[0], x, y - 2, l, 1);
      c.peint(FEU, x, y, x + l, y + h, (_, b) => (allume ? 0.95 - ((b - y) / h) * 0.35 : 0.12), 0.3);
      c.px(P[4], x - 1, y + h + 1, l + 2);
      if (allume) {
        lampes.push([x + l / 2, y + h / 2]);
      }
    };
    const tour = (d: number, r: number, h: number, b: number, V = 0) => {
      const x = X0 + d,
        y0 = b - h;
      const R = V ? voile(P, AIR, V) : P,
        U = V ? voile(TUI, AIR, V) : TUI;
      c.colonne(
        x,
        y0,
        b,
        (y) => r + max(0, (y - b + 9) / 9) * 2,
        R,
        (u, y, X) => 0.02 + maconnerie(X + u * abs(u) * 3, y, 7, 4, mod(floor(d), 7)) * 0.85,
      );
      // mâchicoulis et créneaux
      c.colonne(x, y0 - 4, y0 + 3, r + 3, R, (_u, y, X) => 0.08 + (y > y0 && mod(floor(X), 4) < 2 ? -0.3 : 0));
      for (let a = -r - 3; a <= r + 2; a += 4) {
        c.peint(R, x + a, y0 - 8, x + a + 2.4, y0 - 3, (X) => 0.84 - ((X - x + r) / (2 * r)) * 0.5);
      }
      // toit d'ardoises roses, légèrement évasé
      const tete = r * 2.9;
      c.peint(
        U,
        x - r - 3,
        y0 - 5 - tete,
        x + r + 4,
        y0 - 5,
        (X, Y) => {
          const p = (Y - y0 + 5 + tete) / tete;
          const e = p ** 1.18 * (r + 2.4);
          let u = (X - x) / max(0.6, e);
          if (p < 0 || abs(u) > 1) {
            return NaN;
          }
          const k = floor((Y - y0) / 3);
          return eclat(u * 0.94, -0.2) + (mod(Y - y0, 3) === 0 ? -0.17 : 0) + (mod(floor(X + k * 2), 4) === 0 ? -0.1 : 0);
        },
        0.4,
      );
      c.px('#ffd860', x, y0 - 5 - tete - 9, 1, 10);
      c.px('#fff4b8', x - 1, y0 - 6 - tete, 3, 2);
      for (let j = 9; j <= h - 9; j += 17) {
        fenetre(floor(x - 1), floor(y0 + j), 3, 6, hache(j, floor(d)) > 0.22);
      }
      return [x, y0 - 14 - tete];
    };
    const tourF = (d: number, r: number, h: number, b: number, V = 0) => {
      const [x, y] = tour(d, r, h, b, V);
      fanions.push([x, y]);
    };
    // l'arrière
    tourF(-58, 8, 78, B, 0.22);
    tourF(50, 8, 92, B, 0.22);
    tourF(-22, 7, 104, B, 0.2);
    // le corps de logis
    c.peint(P, X0 - 46, B - 58, X0 + 48, B + 2, (x, y) => 0.64 - (x - X0) / 300 + maconnerie(x, y, 9, 5, 3) * 0.85);
    c.poly(
      [[X0 - 50, B - 56], [X0 + 52, B - 56], [X0 + 36, B - 76], [X0 - 34, B - 76]],
      TUI,
      (x, y) => 0.72 - (x - X0) / 220 + (mod(y - B, 4) === 0 ? -0.2 : 0) + (mod(x + floor((y - B) / 4) * 3, 6) === 0 ? -0.12 : 0),
      0.4,
    );
    for (let i = -2; i <= 2; i++) {
      if (i !== 0) {
        const x = X0 + i * 16;
        c.peint(P, x - 5, B - 74, x + 6, B - 58, (a, b) => {
          if (b < B - 70 + abs(a - x)) {
            return NaN;
          }
          return 0.66;
        });
        fenetre(x - 1, B - 67, 3, 5, true);
      }
    }
    for (let i = -3; i <= 3; i++) {
      if (abs(i) > 1) {
        fenetre(X0 + i * 14 - 2, B - 48, 4, 9, i !== -3);
      }
    }
    // la rosace
    c.boule(X0, B - 42, 10, 10, P, (_, _1, _u, _v) => 0.15);
    c.peint(
      ['#8c2c5c', '#dc5078', '#f0a030', '#50b8c8', '#fff0b0'],
      X0 - 8,
      B - 50,
      X0 + 9,
      B - 33,
      (x, y) => {
        let u = x - X0,
          v = y - B + 42;
        const d = sqrt(u * u + v * v);
        if (d > 8) {
          return NaN;
        }
        const w = floor((Math.atan2(v, u) / pi + 1) * 6);
        if (abs(mod((Math.atan2(v, u) / pi + 1) * 6, 1) - 0.5) > 0.4 || abs(d - 4.4) < 0.6) {
          return NaN;
        }
        return d < 1.6 ? 1 : mod(w + (d > 4.4 ? 1 : 0), 4) / 4 + 0.02;
      },
      0,
    );
    lampes.push([X0, B - 42, 22]);
    tourF(-82, 10, 62, B + 6);
    tourF(84, 11, 74, B + 6);
    tourF(-40, 9, 88, B + 2);
    tourF(38, 10, 100, B + 2);
    // le donjon
    tourF(0, 13, 46, B - 58);
    // la muraille
    c.peint(P, X0 - 108, B - 20, X0 + 112, B + 12, (x, y) => 0.56 - (x - X0) / 460 - (y - B + 20) * 0.005 + maconnerie(x, y, 10, 5, 8) * 0.9);
    for (let x = X0 - 108; x <= X0 + 108; x += 8) {
      c.peint(P, x, B - 25, x + 5, B - 19, (_a, b) => 0.74 - (b - B + 25) * 0.03);
    }
    c.px(P[4], X0 - 108, B - 20, 220);
    for (let i = -6; i <= 6; i++) {
      if (abs(i) > 1) {
        const x = X0 + i * 16;
        c.px(P[0], x, B - 11, 1, 8);
        c.px(P[0], x - 1, B - 8, 3, 1);
      }
    }
    // la porte et sa herse
    for (let s = -1; s <= 1; s += 2) {
      c.colonne(X0 + s * 17, B - 34, B + 13, 7, P, (u, y, X) => 0.04 + maconnerie(X + u * 2, y, 7, 4, 2) * 0.85);
      for (let a = -7; a <= 6; a += 4) {
        c.px(P[3], X0 + s * 17 + a, B - 38, 3, 5);
      }
    }
    c.peint(['#2c1010', '#7c3018', '#d8782c', '#ffc458'], X0 - 9, B - 18, X0 + 10, B + 13, (x, y) => {
      let u = (x - X0) / 9;
      if (y < B - 9 && u * u + ((y - B + 9) / 9) ** 2 > 1) {
        return NaN;
      }
      if (mod(x - X0, 4) === 0 || mod(y - B, 5) === 0) {
        return 0;
      }
      return 0.55 + (y - B + 18) / 60;
    });
    lampes.push([X0, B, 24]);
    // on ne garde que les fenêtres restées visibles
    const vives = new Set(FEU.map(encre));
    visibles.push(...lampes.filter((q) => q[2] || vives.has(c.lit(q[0], q[1]) ?? 0)));
    // le pont sur ses arches, jusqu'au chemin
    for (let i = 0; i <= 26; i++) {
      const y = B + 12 + i * 0.86;
      c.peint(P, X0 - 9 - i * 0.5, y, X0 + 11 + i * 0.5, y + 2, (x, _Y) => 0.72 - (x - X0) / 90 + maconnerie(x + i * 0.3, i, 6, 4, 3));
    }
  });
  boucle(
    'milieu',
    'fenêtres vives',
    (c) => {
      for (const [i, q] of rangs(visibles)) {
        const v = 0.75 + 0.18 * sin(TR * (1 + mod(i, 2)) + i * 2.3) + 0.1 * sin(TR * 3 + i);
        c.halo(q[0], q[1], q[2] ?? 9, '#ffb84c', v * choix(0.4, 0.85, 0.85));
      }
    },
    { n: 20, s: 3.4 },
  );
  boucle(
    'milieu',
    'fanions',
    (c) => {
      for (const [k, q] of rangs(fanions)) {
        for (let i = 0; i <= 10; i++) {
          const s = floor(sin(TR * 2 - i * 0.7 + k) * (i / 6) + 0.5);
          const h = i > 6 ? 10 - i + 1 : 5;
          c.px(TUI[(mod(i, 5) < 2 ? 5 : 4) - 1], q[0] + 1 + i, q[1] + s + (5 - h) / 2, 1, h);
        }
      }
    },
    { n: 20, s: 2.4 },
  );
  boucle(
    'loin',
    'dragon',
    (c) => {
      const D = choix(['#241c44', '#3c3064', '#584a88', '#8474b0'], ['#1c0c30', '#34184c', '#582864', '#94447c'], ['#0c081c', '#1a1232', '#2c1f50', '#4c3a7c']);
      const x = 112 + sin(TR) * 7,
        y = 60 + sin(TR * 2) * 3 + 2;
      const b = sin(TR * 2 + 0.6);
      const W = [D[1], mele(D[2], TUI[0], 0.5), mele(TUI[1], D[2], 0.3), TUI[2], TUI[3]];
      const aile = (dx: number, dy: number, V: Rampe, k: number) => {
        // trois doigts tendent la membrane
        const ox = x + 6 + dx,
          oy = y - 3 + dy;
        const ax = ox - 9,
          py = oy - 25 * b - 11;
        const d = [[ax - 36, py + 7 + 20 * max(0, b) - 6 * max(0, -b)], [ax - 29, py + 24 + 12 * b], [ax - 13, py + 33 + 12 * b]];
        const M = [ox + 7, oy + 3];
        c.poly(
          [
            [ox + 3, oy],
            [ax, py],
            d[0],
            [(d[0][0] + d[1][0]) / 2 + 4, (d[0][1] + d[1][1]) / 2 - 3],
            d[1],
            [(d[1][0] + d[2][0]) / 2 + 2, (d[1][1] + d[2][1]) / 2 - 4],
            d[2],
            [ox - 6, oy + 4],
            M,
          ],
          W,
          (_X, Y) => 0.5 + k + (Y - py) / 110,
          0.4,
        );
        for (const e of d) {
          c.trait([[ax, py], e], 1.8, 1, [V[0], V[1]]);
        }
        c.trait(
          [[ox + 4, oy + 1], [ax, py]],
          3,
          2,
          V,
        );
        c.px(V[3], ax - 1, py - 2, 2, 2);
      };
      aile(4, -1, voile(D, AIR, 0.25), -0.16);
      // queue, corps, cou : une seule courbe qui ondule
      const pts: number[][] = [];
      for (let i = 0; i <= 12; i++) {
        const p = i / 12;
        pts.push([x - 46 + p * 74, y + 7 + sin(TR - p * 5) * (1 - p) * 6 - max(0, p - 0.62) ** 1.3 * 40]);
      }
      c.peint(
        D,
        x - 50,
        y - 26,
        x + 36,
        y + 20,
        (X, Y) => {
          let m = 9,
            u = 0;
          for (let k = 2; k <= pts.length; k++) {
            const a = pts[k - 2][0],
              bb = pts[k - 2][1],
              e = pts[k - 1][0],
              dd = pts[k - 1][1];
            const q = max(0, min(1, ((X - a) * (e - a) + (Y - bb) * (dd - bb)) / ((e - a) ** 2 + (dd - bb) ** 2)));
            const p = (k - 2 + q) / 12;
            const r = 0.8 + sin(min(1, p * 1.18) * pi) ** 1.4 * 6.4 + (p > 0.7 ? 1.6 : 0);
            const v = (Y - bb - (dd - bb) * q) / r;
            const w = sqrt(((X - a - (e - a) * q) / r) ** 2 + v * v);
            if (w < m) {
              [m, u] = [w, v];
            }
          }
          if (m > 1) {
            return NaN;
          }
          return 0.5 - u * 0.5 + (u > 0.4 && mod(floor(X), 3) === 0 ? 0.3 : 0);
        },
        0.4,
      );
      for (let k = 2; k <= pts.length - 1; k++) {
        c.px(D[0], pts[k - 1][0], pts[k - 1][1] - (0.8 + sin(min(1, ((k - 1) / 12) * 1.18) * pi) ** 1.4 * 6.4) - 1.5, 2, 3);
      }
      // pointe de la queue
      c.poly(
        [
          [pts[0][0] + 2, pts[0][1]],
          [pts[0][0] - 5, pts[0][1] - 5],
          [pts[0][0] - 9, pts[0][1]],
          [pts[0][0] - 5, pts[0][1] + 5],
        ],
        D,
        0.4,
      );
      const hx = pts[12][0],
        hy = pts[12][1];
      c.peint(D, hx - 4, hy - 6, hx + 15, hy + 6, (X, Y) => {
        let u = (X - hx) / 14;
        const v = (Y - hy) / (4.6 - max(0, u) * 2.6);
        if (u < -0.28 || u > 1 || abs(v) > 1) {
          return NaN;
        }
        return 0.6 - v * 0.35;
      });
      c.trait(
        [[hx - 1, hy - 3], [hx - 7, hy - 7], [hx - 13, hy - 8]],
        2.4,
        1,
        D,
      );
      c.trait(
        [[hx + 1, hy - 4], [hx - 3, hy - 9]],
        2,
        1,
        D,
      );
      c.px('#ffd23f', hx + 4, hy - 2, 2, 1);
      c.px('#ff5a3c', hx + 4, hy - 1);
      c.px(D[0], hx + 6, hy + 2, 8);
      aile(0, 1, D, 0.06);
    },
    { n: 32, s: 2.6, bouge: (t) => [((t * 13 + 210) % 860) - 260, sin(t * 0.4) * 5] },
  );
  sol(
    {
      herbe: lum(['#1c2c40', '#2a4450', '#40645c', '#64886c', '#98b484']),
      chemin: P,
      paves: true,
      bas: [P[0], P[0], P[1], P[2], P[3]],
      talus: (x, y, v) => 0.9 - v * 0.66 + maconnerie(x + 3, y, 26, 13, 6) * 1.2 + (bruit(x / 5, y / 5) - 0.5) * 0.28,
    },
    (c) => {
      for (let i = 1; i <= 34; i++) {
        const x = rng() * L,
          h = 5 + rng() * 26;
        for (let j = 0; j <= h; j++) {
          c.px(VERT[floor((1 - j / h) * 3)], x + sin(j / 4 + i) * 1.6, SOL + 15 + j, rng() < 0.5 ? 3 : 1);
        }
      }
      for (let i = 1; i <= 40; i++) {
        const x = rng() * L,
          y = SOL + 28 + rng() * 44;
        c.peint([VERT[0], VERT[1], VERT[2]], x - 5, y - 3, x + 5, y + 3, (a, b) => {
          if (bruit(a / 2, b / 2) < 0.52) {
            return NaN;
          }
          return 0.6;
        });
      }
    },
  );
  fixe('sol', 'gargouilles et bannières', (c) => {
    for (const [i, x] of rangs([40, 440] as const)) {
      const s = i === 1 ? 1 : -1;
      c.peint(P, x - 11, SOL - 14, x + 12, SOL + 5, (X, Y) => 0.66 - (X - x) / 50 + maconnerie(X, Y, 8, 5, i) * 0.8);
      c.px(P[5], x - 13, SOL - 16, 27, 2);
      c.px(P[1], x - 13, SOL - 14, 27);
      // accroupie, ailes repliées
      c.poly(
        [[x - s * 3, SOL - 34], [x - s * 14, SOL - 45], [x - s * 13, SOL - 30], [x - s * 10, SOL - 19], [x, SOL - 20]],
        P,
        (X, Y) => 0.42 + (mod(floor(X + Y * 0.5), 5) === 0 ? -0.18 : 0),
      );
      c.boule(x, SOL - 23, 7, 8, P, (X, Y) => (bruit(X / 2, Y / 2) - 0.5) * 0.2);
      c.boule(x + s * 4, SOL - 34, 5, 4.6, P);
      c.peint(P, x + s * 8 - 3, SOL - 34, x + s * 8 + 4, SOL - 30, () => 0.55);
      c.trait(
        [[x + s * 2, SOL - 38], [x, SOL - 44]],
        2.4,
        1,
        P,
      );
      c.trait(
        [[x + s * 5, SOL - 38], [x + s * 5, SOL - 44]],
        2.4,
        1,
        P,
      );
      c.trait(
        [[x + s * 4, SOL - 26], [x + s * 7, SOL - 17]],
        4,
        3,
        P,
      );
      c.trait(
        [[x - s * 5, SOL - 20], [x + s, SOL - 17]],
        4,
        3,
        P,
      );
      c.px('#c08cff', x + s * 5, SOL - 35, 2, 1);
    }
  });
  boucle(
    'sol',
    'bannières',
    (c) => {
      for (const [i, x] of rangs([88, 184, 372] as const)) {
        c.px(P[0], x, SOL - 62, 2, 66);
        c.px(P[3], x, SOL - 62, 1, 66);
        c.px(P[0], x - 1, SOL - 60, 22, 2);
        c.px('#ffd860', x - 1, SOL - 65, 4, 3);
        for (let j = 0; j <= 34; j++) {
          const s = (sin(TR - j * 0.16 + i) * j) / 22;
          for (let k = 0; k <= 15; k++) {
            if (j < 27 + 7 - abs(k - 7.5)) {
              const v = 0.56 + sin(TR - j * 0.16 - k * 0.3 + i) * 0.24 + (k < 1 || k > 14 ? 0.3 : 0);
              let u = k - 7.5,
                w = j - 14;
              const or_ = abs(u) + abs(w) < 6 ? abs(u) + abs(w) > 3.4 : abs(u) < 1 && abs(w) < 9;
              c.px(or_ ? '#f8c848' : TUI[max(1, min(5, 1 + floor(v * 4.9))) - 1], x + 3 + k + s, SOL - 58 + j);
            }
          }
        }
      }
    },
    { n: 24, s: 3.4 },
  );
  boucle(
    'sol',
    'lampadaires',
    (c) => {
      for (const [i, x] of rangs([136, 326, 410] as const)) {
        c.colonne(x + 0.5, SOL - 38, SOL + 4, 1.6, [P[0], P[1], P[2]]);
        c.px(P[0], x - 3, SOL + 2, 8, 3);
        c.trait(
          [[x, SOL - 32], [x - 5, SOL - 37]],
          1.4,
          1,
          [P[0], P[1]],
        );
        c.trait(
          [[x + 1, SOL - 32], [x + 6, SOL - 37]],
          1.4,
          1,
          [P[0], P[1]],
        );
        c.px(P[0], x - 5, SOL - 39, 12, 2);
        c.px(P[0], x - 5, SOL - 53, 12, 1);
        c.poly(
          [[x - 6, SOL - 53], [x + 8, SOL - 53], [x + 1, SOL - 60]],
          P,
          0.3,
        );
        c.peint(VIO, x - 4, SOL - 52, x + 6, SOL - 39, (X, Y) => {
          const h = (SOL - 39 - Y) / 12;
          const e = 3.8 * (1 - h) ** 0.7;
          const d = abs(X - x - 0.5 + sin(TR * 2 + h * 5 + i) * h * 1.6) / max(0.5, e);
          if (d > 1) {
            return NaN;
          }
          return 1.05 - d * 0.55 - h * 0.4 + sin(TR * 3 + i + h * 4) * 0.08;
        });
        c.px(P[0], x - 5, SOL - 52, 1, 13);
        c.px(P[0], x + 6, SOL - 52, 1, 13);
        c.halo(x + 1, SOL - 45, 26, '#b478ff', choix(0.45, 0.95, 0.95) + 0.08 * sin(TR + i));
      }
    },
    { n: 24, s: 2.6 },
  );
  boucle(
    'sol',
    'herbes',
    (c) => {
      graine(5);
      prairie(c, SOL + 4, lum(['#1c2c40', '#2a4450', '#40645c', '#64886c', '#98b484']), 0.45, 5);
    },
    { n: 24, s: 5 },
  );
  boucle(
    'ciel',
    'chauves-souris',
    (c) => {
      if (jour > 0.4) {
        return;
      }
      for (let i = 0; i <= 6; i++) {
        const w = TR + i * 0.9;
        const x = 352 + cos(w) * (22 + i * 3),
          y = 84 + sin(w * 1) * 12 + i * 2;
        const a = sin(TR * 5 + i * 2) > 0 ? 1 : -1;
        c.px(P[0], x, y, 2, 2);
        c.px(P[0], x - 2, y - a, 2);
        c.px(P[0], x + 2, y - a, 2);
        c.px(P[0], x - 3, y - a + 1);
        c.px(P[0], x + 4, y - a + 1);
      }
    },
    { n: 36, s: 5 },
  );
  air('feux follets', 34, (c, i, a, b, f) => {
    const p = mod(b + AV, 1);
    const x = a * L + sin(TR + f * 6.3) * 8,
      y = SOL + 60 - p * 190;
    if (sin(p * pi) > hache(i, 2) * 0.7) {
      if (mod(i, 4) === 0) {
        c.halo(x, y, 6, '#b478ff', 0.6);
      }
      c.px(mod(i, 3) === 0 ? '#ffffff' : '#d8b0ff', x, y);
    }
  });
}
