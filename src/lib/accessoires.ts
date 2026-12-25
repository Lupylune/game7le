/**
 * Ce que portent les compagnons : coiffes, tenues et effets. Les coiffes se
 * cotent sur le centre du crâne (rayon 12 × 10, regard vers la droite), les
 * tenues sur le cou : les mêmes dessins habillent donc tous les animaux. Les effets, eux, sont animés par-dessus la scène, à chaque image.
 */
import { Grille, TRAIT, type Pt } from './grille';

export const COMPAGNONS = ['renard', 'chat', 'lapin', 'loup', 'kitsune', 'dragon', 'ours', 'raton', 'faon', 'panthere', 'tigre'] as const;
export const CHAPEAUX = ['aucun', 'pousse', 'bandeau', 'bonnet', 'lunettes', 'laurier', 'cornes', 'casque', 'couronne'] as const;
export const TENUES = ['aucune', 'echarpe', 'noeud', 'sac', 'cape', 'cape-royale', 'armure'] as const;
export const EFFETS = ['sans', 'etincelles', 'braises', 'eclairs', 'etoiles'] as const;

export interface Look {
  compagnon: (typeof COMPAGNONS)[number];
  chapeau: (typeof CHAPEAUX)[number];
  tenue: (typeof TENUES)[number];
  effet: (typeof EFFETS)[number];
}
export const LOOK_DEFAUT: Look = { compagnon: 'renard', chapeau: 'aucun', tenue: 'echarpe', effet: 'sans' };

const [OR, OR_O, OR_C] = ['#f4c84a', '#b9812a', '#fff0b0'];

/* ---------- Coiffes ---------- */

/** Pose la coiffe `id` sur un crâne centré en (cx, cy) ; `vent` : la vitesse */
export function coiffe(g: Grille, id: Look['chapeau'], cx: number, cy: number, vent: number) {
  if (id === 'aucun') return;
  const c = new Grille();
  switch (id) {
    case 'pousse':
      c.l(cx, cy - 9, cx - vent * 0.2, cy - 14, 2, '#4f8a3a');
      c.e(cx - 5 - vent * 0.3, cy - 16, 4.6, 2.6, '#6fc04a');
      c.e(cx + 5 - vent * 0.3, cy - 17, 4.6, 2.6, '#8edb5e');
      c.l(cx - 7 - vent * 0.3, cy - 16, cx - 3, cy - 16, 1, '#4f8a3a');
      c.l(cx + 3, cy - 16, cx + 7 - vent * 0.3, cy - 17, 1, '#5fa844');
      break;
    case 'bandeau':
      c.g([[cx - 9, cy - 7], [cx - 18 - vent * 0.6, cy - 11], [cx - 19 - vent * 0.6, cy - 7], [cx - 9, cy - 4]], '#d8443e');
      c.g([[cx - 9, cy - 6], [cx - 16 - vent * 0.6, cy - 4], [cx - 15 - vent * 0.4, cy - 1], [cx - 9, cy - 3]], '#a02a34');
      c.g([[cx - 10, cy - 7], [cx, cy - 9.4], [cx + 9, cy - 8], [cx + 11, cy - 5], [cx, cy - 6.4], [cx - 11, cy - 3.6]], '#e8584a');
      c.r(cx + 4, cy - 8, 3, 2, '#fff3dc');
      break;
    case 'bonnet':
      c.e(cx - 1, cy - 9, 10, 7.4, '#3a7fc0');
      c.l(cx - 6, cy - 14, cx - 7, cy - 9, 1, '#5aa4e0');
      c.l(cx, cy - 15, cx, cy - 9, 1, '#5aa4e0');
      c.l(cx + 5, cy - 14, cx + 6, cy - 9, 1, '#2a5f98');
      c.g([[cx - 12, cy - 8], [cx, cy - 10], [cx + 11, cy - 8.4], [cx + 11, cy - 4.4], [cx, cy - 6], [cx - 12, cy - 4]], '#f4ead8');
      for (let k = -10; k < 11; k += 3) c.r(cx + k, cy - 7 - (k > -7 && k < 7 ? 1 : 0), 1, 2, '#cbb99a');
      c.e(cx - 3 - vent * 0.3, cy - 17, 3.4, 3.2, '#ffffff');
      break;
    case 'lunettes': {
      // sans cerne : la monture est déjà un trait
      const m = '#8a5a1e';
      for (const [x, l] of [[cx - 5, 8], [cx + 6, 7]]) {
        g.r(x + 1, cy - 5, l - 2, 1, m);
        g.r(x + 1, cy + 3, l - 2, 1, m);
        g.r(x, cy - 4, 1, 7, m);
        g.r(x + l - 1, cy - 4, 1, 7, m);
        g.p(x + 1, cy - 5, OR);
        g.p(x + l - 2, cy - 3, '#ffffff');
      }
      g.r(cx + 3, cy - 2, 3, 1, m);
      g.l(cx - 6, cy - 2, cx - 11, cy - 3, 1, m);
      return;
    }
    case 'laurier':
      for (const [dx, dy] of [[-11, -2], [-10, -6], [-6, -9], [-1, -10.4], [4, -10], [8, -7.6]]) {
        c.e(cx + dx - 1, cy + dy - 2, 2.6, 1.6, '#d8c04a');
        c.e(cx + dx + 1, cy + dy, 2.6, 1.6, '#8fae3a');
        c.p(cx + dx - 1, cy + dy - 2, OR_C);
      }
      break;
    case 'cornes':
      c.g([[cx - 10, cy - 5], [cx - 14, cy - 11], [cx - 13, cy - 19], [cx - 9, cy - 13], [cx - 3, cy - 9]], '#3c2a44');
      c.g([[cx + 2, cy - 9], [cx + 8, cy - 13], [cx + 11, cy - 19], [cx + 13, cy - 11], [cx + 10, cy - 5]], '#2c1c34');
      c.l(cx - 11, cy - 9, cx - 13, cy - 16, 1, '#8a6a94');
      c.l(cx + 9, cy - 9, cx + 11, cy - 16, 1, '#6a4c76');
      c.l(cx - 12, cy - 11, cx - 9, cy - 12, 1, '#c83a50');
      c.l(cx + 8, cy - 11, cx + 12, cy - 12, 1, '#c83a50');
      break;
    case 'casque':
      // cimier rouge, bombe dorée, bandeau
      c.g([[cx - 15 - vent * 0.3, cy - 4], [cx - 13, cy - 14], [cx - 3, cy - 20], [cx + 7, cy - 17], [cx + 9, cy - 12], [cx - 3, cy - 13], [cx - 10, cy - 8]], '#d8443e');
      for (const [x, y] of [[-12, -11], [-8, -15], [-2, -17], [4, -16]]) c.l(cx + x, cy + y, cx + x + 2, cy + y + 3, 1, '#8f2230');
      c.g([[cx - 11, cy - 5], [cx - 9, cy - 11], [cx - 2, cy - 13.6], [cx + 7, cy - 12], [cx + 11, cy - 7], [cx + 11, cy - 4.4], [cx, cy - 6], [cx - 11, cy - 3]], OR);
      c.g([[cx - 11, cy - 5], [cx, cy - 8], [cx + 11, cy - 6.4], [cx + 11, cy - 4.4], [cx, cy - 6], [cx - 11, cy - 3]], OR_O);
      c.l(cx - 6, cy - 10, cx + 1, cy - 11.6, 2, OR_C);
      break;
    case 'couronne':
      c.g([[cx - 9, cy - 6], [cx - 11, cy - 16], [cx - 6, cy - 12], [cx - 1, cy - 19], [cx + 4, cy - 12.4], [cx + 10, cy - 17], [cx + 9, cy - 7], [cx, cy - 8.6]], OR);
      c.g([[cx - 9, cy - 9], [cx, cy - 11], [cx + 9, cy - 10], [cx + 9, cy - 7], [cx, cy - 8.6], [cx - 9, cy - 6]], OR_O);
      c.l(cx - 8, cy - 11, cx - 9, cy - 14, 1, OR_C);
      c.l(cx - 1, cy - 12, cx - 1, cy - 16, 1, OR_C);
      c.r(cx - 1, cy - 11, 3, 2, '#e8405a');
      c.r(cx - 6, cy - 9, 2, 2, '#4ac0e8');
      c.r(cx + 6, cy - 10, 2, 2, '#4ac0e8');
      break;
  }
  c.cerne();
  g.pose(c);
}

/* ---------- Tenues ---------- */

/** Ajoute à `g` une couche cernée */
function couche(g: Grille, f: (c: Grille) => void) {
  const c = new Grille();
  c.dy = g.dy;
  f(c);
  c.cerne();
  g.pose(c);
}

const TISSUS = { cape: ['#4f8a5a', '#2f5e44', '#d8c08a'], 'cape-royale': ['#a02a50', '#6a1838', '#fff8ec'] } as const;

/** Le drap d'une cape, entre un bord haut et un bord bas, doublé et ourlé */
function drap(g: Grille, id: keyof typeof TISSUS, haut: Pt[], bas: Pt[]) {
  const [t, o, ourlet] = TISSUS[id];
  couche(g, (c) => {
    c.g([...haut, ...[...bas].reverse()], t);
    const pli = (k: number) => c.l(haut[k][0], haut[k][1] + 2, bas[k][0], bas[k][1] - 1, 1, o);
    for (let k = 1; k < haut.length - 1; k++) pli(k);
    for (let k = 0; k < bas.length - 1; k++) c.l(bas[k][0], bas[k][1] - 0.6, bas[k + 1][0], bas[k + 1][1] - 0.6, 2, ourlet);
    if (id === 'cape-royale')
      for (let k = 0; k < bas.length - 1; k++) c.p((bas[k][0] + bas[k + 1][0]) / 2, (bas[k][1] + bas[k + 1][1]) / 2 - 1, TRAIT);
  });
}

function besace(g: Grille, x: number, y: number) {
  couche(g, (c) => {
    c.r(x + 1, y - 4, 11, 4, '#d8c08a');
    c.r(x + 1, y - 2, 11, 1, '#a88a54');
    c.r(x, y, 13, 11, '#a5642e');
    c.r(x, y + 9, 13, 2, '#74401e');
    c.r(x, y, 13, 5, '#c07c3c');
    c.r(x + 5, y + 4, 3, 3, OR);
  });
}

/**
 * La tenue, posée sur le corps et sous la tête ; (cx, cy) : le cou, `vent` : phase
 * du claquement (0 à l'arrêt). `dos` : l'animal porte sa charge sur l'échine ;
 * sans lui, la tenue est montrée à plat (vignettes), avec `tenueDerriere`.
 */
export function tenueDevant(g: Grille, id: Look['tenue'], cx: number, cy: number, vent: number, dos = true) {
  const o = Math.sin(vent) * 3;
  switch (id) {
    case 'aucune':
      return;
    case 'echarpe':
      return echarpe(g, cx, cy, vent);
    case 'noeud':
      return couche(g, (c) => {
        c.g([[cx - 7, cy + 1], [cx + 7, cy], [cx + 8, cy + 3], [cx - 6, cy + 4]], '#7a2a5a');
        c.g([[cx + 4, cy + 4], [cx - 4, cy], [cx - 4, cy + 9]], '#e8609a');
        c.g([[cx + 4, cy + 4], [cx + 11, cy], [cx + 11, cy + 9]], '#e8609a');
        c.l(cx - 2, cy + 3, cx - 2, cy + 6, 1, '#ffb0d0');
        c.r(cx + 2, cy + 3, 4, 4, '#ffb0d0');
      });
    case 'sac':
      if (dos) besace(g, vent > 0 ? cx - 27 : cx - 28, vent > 0 ? cy - 4 : cy - 1);
      return couche(g, (c) => c.g([[cx - 8, cy], [cx - 5, cy - 1], [cx + 5, cy + 9], [cx + 3, cy + 11]], '#74401e'));
    case 'cape':
    case 'cape-royale': {
      if (dos && vent > 0)
        drap(g, id, [[cx - 3, cy], [cx - 14, cy - 5 + o * 0.6], [cx - 25, cy - 5 - o * 0.6], [cx - 36, cy - 3 + o]], [[cx - 4, cy + 10], [cx - 15, cy + 8 + o * 0.6], [cx - 26, cy + 9 - o * 0.6], [cx - 38, cy + 11 + o]]);
      else if (dos)
        drap(g, id, [[cx - 2, cy + 1], [cx - 13, cy + 2], [cx - 24, cy + 4], [cx - 35, cy + 8]], [[cx - 3, cy + 14], [cx - 14, cy + 16], [cx - 25, cy + 17], [cx - 37, cy + 17]]);
      const [t, , ourlet] = TISSUS[id];
      return couche(g, (c) => {
        c.g([[cx - 8, cy - 1], [cx + 7, cy - 2], [cx + 9, cy + 3], [cx - 7, cy + 5]], id === 'cape' ? t : ourlet);
        if (id === 'cape-royale') for (const k of [-5, -1, 6]) c.p(cx + k, cy + 1, TRAIT);
        c.r(cx + 2, cy + 1, 4, 4, OR);
        c.r(cx + 3, cy + 2, 2, 2, id === 'cape' ? OR_C : '#e8405a');
      });
    }
    case 'armure':
      return couche(g, (c) => {
        c.g([[cx - 9, cy], [cx + 7, cy - 2], [cx + 10, cy + 7], [cx + 4, cy + 14], [cx - 8, cy + 12]], OR);
        c.g([[cx - 9, cy + 9], [cx + 8, cy + 9], [cx + 4, cy + 14], [cx - 8, cy + 12]], OR_O);
        c.l(cx + 1, cy + 1, cx + 6, cy, 2, OR_C);
        c.e(cx - 5, cy + 5, 5, 4.6, OR_O);
        c.e(cx - 5, cy + 4.4, 4.2, 3.6, OR);
        c.l(cx - 7, cy + 2.6, cx - 4, cy + 2, 1, OR_C);
        c.r(cx + 3, cy + 4, 3, 3, '#4ac0e8');
        c.p(cx + 3, cy + 4, '#ffffff');
      });
  }
}

/** Ce qui passe derrière quand la tenue est montrée à plat */
export function tenueDerriere(g: Grille, id: Look['tenue'], cx: number, cy: number, vent: number) {
  const o = Math.sin(vent) * 2;
  if (id === 'sac') besace(g, cx - 20, cy + 3);
  if (id !== 'cape' && id !== 'cape-royale') return;
  if (vent > 0) drap(g, id, [[cx + 4, cy], [cx - 5, cy], [cx - 13, cy + 1 + o]], [[cx - 6, cy + 18], [cx - 16, cy + 17 + o], [cx - 27, cy + 13 - o]]);
  else drap(g, id, [[cx + 7, cy], [cx, cy - 1], [cx - 7, cy]], [[cx + 8, cy + 19], [cx - 4, cy + 19], [cx - 15, cy + 19]]);
}

const [ECHARPE, ECHARPE_O] = ['#3aa6a0', '#1f6a70'];
function echarpe(g: Grille, cx: number, cy: number, vent: number) {
  const s = new Grille();
  s.dy = g.dy;
  s.g([[cx - 7, cy], [cx + 7, cy - 1], [cx + 8, cy + 4], [cx - 6, cy + 5]], ECHARPE);
  s.g([[cx - 7, cy + 3], [cx + 8, cy + 2], [cx + 8, cy + 4], [cx - 6, cy + 5]], ECHARPE_O);
  s.cerne();
  const p = new Grille();
  p.dy = g.dy;
  if (vent > 0) {
    // deux pans qui claquent derrière lui
    const o = Math.sin(vent) * 3;
    p.g([[cx - 5, cy], [cx - 14, cy - 4 + o], [cx - 24, cy - 3 - o], [cx - 23, cy + 2 - o], [cx - 14, cy + 1 + o], [cx - 5, cy + 4]], ECHARPE);
    p.g([[cx - 5, cy + 3], [cx - 13, cy + 3 - o], [cx - 20, cy + 6 + o], [cx - 18, cy + 9 + o], [cx - 12, cy + 6 - o], [cx - 4, cy + 5]], ECHARPE_O);
  } else {
    p.g([[cx - 5, cy + 3], [cx, cy + 3], [cx - 1, cy + 14], [cx - 6, cy + 13]], ECHARPE);
    p.g([[cx - 6, cy + 11], [cx - 1, cy + 12], [cx - 1, cy + 14], [cx - 6, cy + 13]], '#f4c84a');
  }
  p.cerne();
  g.pose(p);
  g.pose(s);
}

/* ---------- Effets ---------- */

/** Bruit stable : même entrée, même sortie, entre 0 et 1 */
const hasard = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/**
 * Un effet autour du compagnon, à redessiner à chaque image. (x, pied) : son axe et
 * la ligne du sol ; `s` : le temps en secondes ; `court` : il file, l'effet traîne.
 * Appelé deux fois : `fond` avant lui, `devant` après.
 */
export function dessineEffet(c: CanvasRenderingContext2D, id: Look['effet'], x: number, pied: number, s: number, court: boolean, plan: 'fond' | 'devant') {
  const px = (teinte: string, a: number, b: number, l = 1, h = 1) => {
    c.fillStyle = teinte;
    c.fillRect(Math.round(a), Math.round(b), l, h);
  };
  const devant = plan === 'devant';
  if (id === 'etincelles') {
    for (let i = 0; i < 8; i++) {
      if ((i % 3 === 0) === devant) continue;
      const tour = s * 0.7 + i * 0.37, n = Math.floor(tour), u = tour - n;
      const a = x - 34 + hasard(n * 9 + i) * 68 - (court ? u * 26 : 0), b = pied - 6 - hasard(n * 5 + i * 3) * 44;
      const r = u < 0.2 || u > 0.7 ? 0 : u < 0.35 || u > 0.55 ? 1 : 2;
      px('#fffbe0', a, b);
      if (r > 0) {
        px('#ffe27a', a - r, b, 2 * r + 1, 1);
        px('#ffe27a', a, b - r, 1, 2 * r + 1);
        px('#ffffff', a, b);
      }
    }
  } else if (id === 'braises') {
    for (let i = 0; i < 16; i++) {
      if ((i % 2 === 0) === devant) continue;
      const tour = s * (0.5 + hasard(i) * 0.4) + i * 0.29, n = Math.floor(tour), u = tour - n;
      const a = x - 26 + hasard(n * 7 + i) * 50 + Math.sin(u * 9 + i) * 2 - (court ? u * 34 : 0);
      const b = pied - 2 - u * (court ? 24 : 40);
      const l = u < 0.35 ? 3 : u < 0.7 ? 2 : 1;
      px(u < 0.25 ? '#fff0a0' : u < 0.5 ? '#ffb03a' : u < 0.75 ? '#f0642a' : '#a83a2a', a, b, l, l);
    }
  } else if (id === 'eclairs') {
    for (let i = 0; i < 4; i++) {
      if ((i % 2 === 0) === devant) continue;
      const tour = s * 1.6 + i * 0.43, n = Math.floor(tour);
      if (tour - n > 0.4) continue;
      let a = x - 30 + hasard(n * 3 + i) * 58, b = pied - 46 + hasard(n + i * 7) * 16;
      for (let k = 0; k < 5; k++) {
        const sens = (k + n) % 2 ? 1 : -1;
        for (let j = 0; j < 4; j++) {
          px('#3aa0f0', a - 1, b, 4, 1);
          px('#e8fbff', a, b, 2, 1);
          a += sens * 0.9;
          b++;
        }
      }
    }
    // traits de vitesse
    if (court && !devant)
      for (let i = 0; i < 6; i++) {
        const u = (s * 2.6 + i * 0.31) % 1;
        px(i % 2 ? '#8fe0ff' : '#ffffff', x - 24 - u * 40, pied - 8 - i * 7, Math.round(14 * (1 - u)) + 2, 1);
      }
  } else if (id === 'etoiles') {
    for (let i = 0; i < 9; i++) {
      const w = s * 0.9 + (i / 9) * Math.PI * 2, bas = Math.sin(w);
      if (bas > 0 !== devant) continue;
      const a = x + Math.cos(w) * 38, b = pied - 24 + bas * 8 - (i % 3) * 5;
      const t = ['#ffe27a', '#b0a0ff', '#8fe0ff'][i % 3];
      if (i % 3 === 0) {
        px(t, a - 2, b, 5, 1);
        px(t, a, b - 2, 1, 5);
        px('#ffffff', a - 1, b - 1, 3, 3);
      } else px(t, a, b, 2, 2);
      // traîne
      for (let k = 1; k < 4; k++) px(t + ['', 'a0', '70', '40'][k], x + Math.cos(w - k * 0.09) * 38, pied - 24 + Math.sin(w - k * 0.09) * 8 - (i % 3) * 5);
    }
  }
}
