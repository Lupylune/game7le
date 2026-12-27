/**
 * Où se passent les micro-jeux : les lieux du voyage (`lib/paysage`), à une heure
 * figée — un micro-jeu a toujours la même lumière —, et quelques intérieurs.
 */
import type { Moment } from '../../lib/heure';
import { bruit, dessin, ENCRE, Pate, RAMPES as T, trame, veines, type Rampe } from '../../lib/matiere';
import { decor as decorDuLieu, gabarit, rangLieu, type Decor } from '../../lib/paysage';

type Ctx = CanvasRenderingContext2D;
export const [LP, HP] = [320, 220];
/** Ligne de sol, en pixels */
export const SOLP = 180;
const G = gabarit(LP, 250); // plus haut que la scène : le sol tombe à 180

const MOMENTS: Record<string, Moment> = {
  jour: { cle: -1, jour: 1, couchant: 0, nuit: 0, matin: false, astre: 'soleil', course: 0.36 },
  soir: { cle: -2, jour: 0.1, couchant: 0.9, nuit: 0, matin: false, astre: 'soleil', course: 0.9 },
  nuit: { cle: -3, jour: 0, couchant: 0, nuit: 1, matin: false, astre: 'lune', course: 0.7 },
  aurore: { cle: -4, jour: 0.35, couchant: 0.65, nuit: 0, matin: true, astre: 'soleil', course: 0.12 },
};

interface Fond {
  fond: HTMLCanvasElement;
  /** Tout le lieu, vivant ; `t` en secondes */
  anime?: (c: Ctx, t: number) => void;
  /** Le même lieu, vu en courant : `x` pixels parcourus */
  defile?: (c: Ctx, t: number, x: number) => void;
}

/** Tous les lieux où l'on joue dehors */
const DEHORS = ['aube/jour', 'braise/nuit', 'citadelle/soir', 'desert/soir', 'foret/jour', 'givre/jour', 'iles/aurore', 'iles/jour', 'lac/jour', 'lac/nuit', 'lac/soir', 'moulins/jour', 'moulins/soir'];
const lieux = new Map<string, Decor>();
function lieuDe(nom: string): Decor {
  let l = lieux.get(nom);
  if (!l) {
    const [lieu, heure] = nom.split('/');
    lieux.set(nom, (l = decorDuLieu(rangLieu(lieu), G, MOMENTS[heure])));
  }
  return l;
}
let montre: Decor | null = null;
/** Peint d'avance, à côté, ceux qui serviront peut-être ; un seul à la fois garde ses images animées */
function anticipe(l?: Decor) {
  if (l && l !== montre) {
    montre?.oublie();
    montre = l;
  }
  const nom = DEHORS.find((n) => !lieuDe(n).pret);
  if (nom) lieuDe(nom).avance(3, false);
  else l?.avance(3);
}

function dehors(nom: string): Fond {
  const l = lieuDe(nom);
  l.avance(Infinity);
  const toile = () => {
    const t = document.createElement('canvas');
    [t.width, t.height] = [LP, HP];
    return t;
  };
  const [fond, terre] = [toile(), toile()];
  const anime = (d: Ctx, t: number) => {
    anticipe(l);
    for (const p of ['ciel', 'loin', 'milieu', 'sol', 'air'] as const) l.dessine(d, p, 0, t);
  };
  for (const p of ['ciel', 'loin', 'milieu', 'sol', 'air'] as const) l.dessine(fond.getContext('2d')!, p, 0, 5);
  return {
    fond,
    anime,
    defile: (d, t, x) => {
      // les lointains ont une marge de chaque côté, le sol se répète en miroir
      const M = G.M / 2;
      anticipe(l);
      l.dessine(d, 'ciel', 0, t);
      l.dessine(d, 'loin', Math.max(-M, M - x * 0.035), t);
      l.dessine(d, 'milieu', Math.max(-M, M - x * 0.08), t);
      const s = terre.getContext('2d')!;
      s.clearRect(0, 0, LP, HP);
      l.dessine(s, 'sol', 0, t);
      const k = Math.round(x) % (2 * LP);
      for (let n = 0; n < 3; n++) {
        const o = n * LP - k;
        if (o <= -LP || o >= LP) continue;
        d.save();
        d.translate(o + (n % 2 ? LP : 0), 0);
        if (n % 2) d.scale(-1, 1);
        d.drawImage(terre, 0, 0);
        d.restore();
      }
      l.dessine(d, 'air', -x, t);
    },
  };
}

/* ----- Intérieurs ----- */

const halo = (x: number, y: number, cx: number, cy: number, r: number) => Math.max(0, 1 - Math.hypot(x - cx, (y - cy) * 1.15) / r);
/** Mur de planches debout, éclairé depuis (cx, cy) */
function planches(p: Pate, R: Rampe, y0: number, y1: number, cx: number, cy: number, base = 0.3) {
  p.peint((x, y) => {
    const n = Math.floor(x / 32);
    const j = x % 32;
    const joint = j < 1.5 ? -0.32 : j < 3 ? 0.12 : 0;
    const noeud = Math.hypot((x - (n * 32 + 16 + ((n * 7) % 9) - 4)) / 4, (y - 30 - ((n * 67) % 120)) / 7);
    return base + (bruit(n * 9.1, 1) - 0.5) * 0.14 + veines(y, x) * 0.7 + joint + (noeud < 1 ? -0.2 : noeud < 1.5 ? 0.08 : 0) + halo(x, y, cx, cy, 190) * 0.36;
  }, R, [0, y0, LP, y1]);
}
function etagere(p: Pate, x: number, y: number, l: number, n: number) {
  const b = new Pate(LP, HP);
  const pots: Rampe[] = [T.bleu, T.cuivre, T.vert, T.violet, T.rouge, T.cire];
  let a = x + 6;
  for (let k = 0; a < x + l - 14; k++) {
    const h = 12 + ((k * 7 + n * 5) % 16);
    const w = 9 + ((k * 5 + n) % 8);
    const R = pots[(k * 3 + n) % pots.length].slice(0, 5);
    if ((k + n) % 3 === 0) b.boule(a + w / 2, y - h * 0.4, w * 0.6, h * 0.42, R).tube(a + w * 0.3, y - h, w * 0.4, h * 0.3, R);
    else if ((k + n) % 3 === 1) b.bloc(a, y - h, w, h, R, undefined, 0.45, 1);
    else b.tube(a, y - h, w, h, R);
    a += w + 3 + ((k * 3) % 5);
  }
  b.bloc(x, y, l, 6, T.bois, veines, 0.6, 1);
  for (const s of [x + 10, x + l - 16]) b.poly([[s, y + 6], [s + 6, y + 6], [s, y + 16]], T.fer, 0.5);
  b.cerne();
  p.pose(b);
}
function fenetre(p: Pate, x: number, y: number, l: number, h: number, nuit: boolean) {
  const b = new Pate(LP, HP);
  b.peint((a, c) => 0.9 - ((c - y) / h) * 0.7 + (nuit && bruit(a * 1.7, c * 1.7) > 0.93 ? 0.8 : 0), nuit ? ['#141d3d', '#1c2950', '#2c4070', '#4a6498'] : ['#eaf6e0', '#c2e6ee', '#8cc7e4', '#62a8d8'], [x, y, x + l, y + h]);
  b.peint((a, c) => (c > y + h * (0.72 - 0.16 * Math.sin((a - x) * 0.14)) ? 0.6 - bruit(a * 0.4, c * 0.4) * 0.5 : null), nuit ? ['#101a2e', '#1b2d44'] : T.vert.slice(1, 5), [x, y, x + l, y + h]);
  for (const [a, c, w, e] of [[x - 5, y - 5, l + 10, 5], [x - 5, y + h, l + 10, 6], [x - 5, y - 5, 5, h + 10], [x + l, y - 5, 5, h + 10], [x + l / 2 - 2, y, 4, h], [x, y + h / 2 - 2, l, 4]]) b.bloc(a, c, w, e, T.bois, veines, 0.66, 1);
  b.cerne();
  p.pose(b);
}
function plan(p: Pate, y0: number, R: Rampe, cx: number) {
  p.peint((x, y) => {
    const v = y - y0;
    if (v < 6) return 0.86 + veines(x, y) * 0.5 - v * 0.04;
    if (v < 9) return 0.12;
    return 0.42 + veines(x, y * 0.6) + (v % 15 < 1.5 ? -0.28 : 0) + halo(x, y, cx, y0, 200) * 0.2 - v * 0.003;
  }, R, [0, y0, LP, HP]);
}

const INTERIEURS: Record<string, (p: Pate) => void> = {
  atelier(p) {
    planches(p, T.bois, 0, SOLP - 6, 160, 60, 0.2);
    fenetre(p, 34, 28, 50, 52, true);
    etagere(p, 214, 62, 96, 1);
    p.r(0, SOLP - 12, LP, 6, '#2b1620');
    plan(p, SOLP - 6, T.bois, 160);
  },
  cuisine(p) {
    p.peint((x, y) => {
      const [i, j] = [Math.floor(x / 20), Math.floor(y / 20)];
      const [a, b] = [x % 20, y % 20];
      if (a < 1.4 || b < 1.4) return 0.3;
      return 0.66 + (bruit(i * 3.3, j * 7.7) - 0.5) * 0.18 + (Math.min(a, b) < 3.4 ? 0.2 : Math.max(a, b) > 18 ? -0.16 : 0) + halo(x, y, 60, 40, 230) * 0.2;
    }, ['#2f4f5e', '#4a7484', '#6d9aa4', '#98c0c0', '#c8e0d4', '#f2f6e4'], [0, 0, LP, SOLP]);
    // une frise de carreaux peints
    for (let i = 0; i < 16; i++) { p.poly([[i * 20 + 10, 124], [i * 20 + 17, 131], [i * 20 + 10, 138], [i * 20 + 3, 131]], T.cuivre, 0.6); p.boule(i * 20 + 10.5, 131, 2.4, 2.4, T.cire); }
    fenetre(p, 26, 22, 62, 56, false);
    etagere(p, 196, 58, 112, 2);
    plan(p, SOLP - 6, T.bois, 100);
  },
  table(p) {
    p.peint((x, y) => {
      const n = Math.floor(y / 44);
      const j = y % 44;
      const bout = Math.abs(x - ((n * 137) % 300) - 10) < 1.2;
      return 0.4 + (bruit(1, n * 5.3) - 0.5) * 0.14 + veines(x + n * 90, y) + (j < 1.8 || bout ? -0.3 : j < 3.5 ? 0.12 : 0) + halo(x, y, 160, 90, 210) * 0.26 - 0.06;
    }, T.bois);
    for (const [x, y] of [[14, 14], [306, 14], [14, 206], [306, 206]]) p.boule(x, y, 4, 4, T.fer);
  },
  velours(p) {
    p.peint((x, y) => {
      const pli = Math.sin(x * 0.07 + Math.sin(y * 0.03) * 2 + bruit(x * 0.02, y * 0.02) * 5);
      return 0.36 + pli * 0.1 + (bruit(x * 0.9, y * 0.9) - 0.5) * 0.12 + halo(x, y, 160, 80, 200) * 0.32;
    }, ['#120f2c', '#1d1846', '#2c2464', '#403488', '#5c4cae']);
    for (let x = 0; x < LP; x += 10) for (const y of [4, HP - 9]) p.poly([[x, y], [x + 5, y + 5], [x + 10, y], [x + 5, y - 3]], T.or, 0.5);
    p.r(0, 0, LP, 2, '#c47a1f');
    p.r(0, HP - 2, LP, 2, '#8a4a1e');
  },
  grotte(p) {
    p.peint((x, y) => {
      const a = bruit(x * 0.03, y * 0.04), b = bruit(x * 0.1 + 7, y * 0.12), c = bruit(x * 0.35, y * 0.4);
      const pan = Math.round((a * 0.6 + b * 0.4) * 6) / 6;
      return 0.05 + pan * 0.5 + (c - 0.5) * 0.2 + halo(x, y, 160, 110, 170) * 0.36 - (Math.abs(b - 0.5) < 0.02 ? 0.12 : 0);
    }, ['#120d1e', '#1e1730', '#2c2344', '#40345c', '#5a4a78', '#7c6a98']);
    const b = new Pate(LP, HP);
    for (let i = 0; i < 15; i++) {
      const x = i * 23 + bruit(i, 3) * 14;
      const h = 14 + bruit(i * 2.7, 9) * 42 * (Math.abs(x - 160) / 160 + 0.25);
      b.poly([[x - 9, 0], [x + 9, 0], [x + 1, h], [x - 1, h]], ['#1e1730', '#2c2344', '#40345c', '#6a5888'], (a) => 0.7 - (a - x) * 0.07);
    }
    for (const [x, s, k] of [[18, 1, 0], [38, 0.6, 1], [292, 1.1, 1], [270, 0.65, 0], [306, 0.6, 0]]) {
      const R = k ? T.violet.slice(1) : ['#1f5a72', '#3a9cb4', '#7fe0e0', '#eaffff'];
      for (const [d, h, w] of [[-8, 26, 5], [0, 44, 7], [9, 30, 5]])
        b.poly([[x + d * s - w * s, SOLP + 4], [x + (d * 1.5 - w * 0.7) * s, SOLP - h * s * 0.8], [x + d * 1.6 * s, SOLP - h * s], [x + (d * 1.5 + w * 0.7) * s, SOLP - h * s * 0.75], [x + d * s + w * s, SOLP + 4]], R, (a) => (a < x + d * 1.3 * s ? 0.85 : 0.4));
    }
    b.cerne('#0c0816');
    p.pose(b);
    p.peint((x, y) => {
      const h = SOLP + (bruit(x * 0.06, 4) - 0.5) * 5;
      return y < h ? null : 0.66 - (y - h) * 0.012 + (bruit(x * 0.16, y * 0.5) - 0.5) * 0.4 + (y < h + 2 ? 0.25 : 0);
    }, ['#1e1730', '#33284e', '#4a3d66', '#665680', '#8c7aa4']);
  },
  machine(p) {
    p.peint((x, y) => {
      const [a, b] = [x % 80, y % 74];
      const joint = Math.min(a, b) < 2 ? -0.34 : Math.min(a, b) < 4 ? 0.18 : Math.max(a / 80, b / 74) > 0.965 ? -0.16 : 0;
      const rouille = bruit(x * 0.05, y * 0.03) > 0.72 ? -0.1 : 0;
      return 0.32 + joint + (bruit(x * 0.9, y * 0.06) - 0.5) * 0.14 + rouille + halo(x, y, 160, 100, 200) * 0.26;
    }, T.fer.slice(0, 5));
    for (let x = 0; x < LP; x += 80) for (let y = 0; y < HP; y += 74) for (const [a, b] of [[9, 9], [73, 9], [9, 67], [73, 67]]) p.boule(x + a, y + b, 2.6, 2.6, T.fer);
    const b = new Pate(LP, HP);
    for (const [x, l] of [[12, 18], [288, 14]]) { b.tube(x, 0, l, HP, T.cuivre); for (const y of [30, 104, 180]) b.tube(x - 4, y, l + 8, 9, T.cuivre); }
    b.tube(30, 184, 262, 14, T.cuivre, true);
    b.cerne();
    p.pose(b);
  },
  ardoise(p) {
    p.peint((x, y) => 0.44 + (bruit(x * 0.03, y * 0.05) - 0.5) * 0.4 + (bruit(x * 0.6, y * 0.12) - 0.5) * 0.16, T.ardoise);
    for (const [x, y, l, h] of [[0, 0, LP, 10], [0, HP - 14, LP, 14], [0, 0, 10, HP], [LP - 10, 0, 10, HP]]) p.bloc(x, y, l, h, T.bois, l > h ? veines : (a, b) => veines(b, a), 0.6, 2);
    for (const [x, l, R] of [[60, 22, T.cire], [92, 16, T.rose], [236, 20, T.bleu]] as [number, number, Rampe][]) { p.r(x - 1, HP - 17, l + 2, 7, ENCRE); p.tube(x, HP - 16, l, 5, R, true); }
  },
};

const fonds = new Map<string, Fond>();
/** `lac/soir`, `atelier`… Peint à la première demande. */
export function decor(nom: string): Fond {
  let f = fonds.get(nom);
  if (!f) {
    const [lieu, heure] = nom.split('/');
    f = heure ? dehors(nom) : { fond: dessin(`decor:${nom}`, LP, HP, INTERIEURS[lieu]) };
    fonds.set(nom, f);
  }
  return f;
}
export function poseDecor(c: Ctx, nom: string, t: number, defile?: number) {
  const f = decor(nom);
  if (!f.anime) anticipe();
  if (defile !== undefined && f.defile) return f.defile(c, t / 1000 + 5, defile);
  if (f.anime) f.anime(c, t / 1000 + 5);
  else c.drawImage(f.fond, 0, 0);
}

const lueurs = new Map<string, HTMLCanvasElement>();
/** Une lueur en trame autour d'un point ; la trame reste calée sur la scène */
export function lueur(c: Ctx, cx: number, cy: number, r: number, teinte: string, force = 0.5) {
  const [x0, y0] = [Math.round(cx) - r, Math.round(cy) - r];
  const cle = `${r}${teinte}${force}${x0 & 3}${y0 & 3}`;
  let t = lueurs.get(cle);
  if (!t) {
    if (lueurs.size > 200) lueurs.clear();
    t = document.createElement('canvas');
    t.width = t.height = r * 2 + 1;
    const d = t.getContext('2d')!;
    d.fillStyle = teinte;
    for (let y = 0; y <= r * 2; y++)
      for (let x = 0; x <= r * 2; x++) if (trame(x0 + x, y0 + y) < (1 - Math.hypot(x - r, y - r) / r) * force) d.fillRect(x, y, 1, 1);
    lueurs.set(cle, t);
  }
  c.globalAlpha = 0.6;
  c.drawImage(t, x0, y0);
  c.globalAlpha = 1;
}
