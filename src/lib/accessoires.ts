/**
 * Ce que portent les compagnons : coiffes, tenues et effets. Les coiffes se cotent
 * sur le centre du crâne, les tenues sur le squelette (`renard.ts`) : les mêmes
 * dessins habillent donc tous les animaux et suivent chacune de leurs postures. Les
 * effets, eux, sont animés par-dessus la scène, à chaque image.
 */
import { biais, Forme, Grille, MARGE, matiere, NOIR, OR, ORFEVRE, SOL, type Matiere, type Pt } from './grille';
import type { Squelette } from './renard';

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

const LAINE = matiere('#3fb0a8', '#247a80', '#7fdccb', '#143c4a');

/* ---------- Coiffes ---------- */

/** Pose la coiffe `id` sur un crâne centré en (cx, cy) ; `vent` : la vitesse, qui
 *  couche ce qui dépasse ; `face` : tête vue de face ou de dos */
export function coiffe(g: Grille, id: Look['chapeau'], cx: number, cy: number, vent: number, face = false) {
  const R = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [cx + x, cy + y]);
  const v = vent * 0.45;
  const f = () => new Forme();
  const seg = (a: Pt, b: Pt, r0: number, r1 = r0) => {
    const [p, q] = R([a, b]);
    return f().fuseau(p, q, r0, r1);
  };
  switch (id) {
    case 'aucun':
      return;
    case 'pousse': {
      const tige = matiere('#6aa84a', '#457a38', '#98d068', '#1e3c24'), feuille = matiere('#7ed05a', '#4c9c44', '#bdf08a', '#1e3c24');
      g.objet(seg([0, -9], [-v * 0.5, -17], 1.4, 0.9), tige, 1);
      const deux: [Pt[], Pt, Pt][] = [
        [[[-v, -17], [-5 - v, -22.6], [-12 - v * 1.6, -22], [-13 - v * 1.8, -18.4], [-7 - v, -15.4]], [-1 - v, -17.4], [-10 - v * 1.6, -19.8]],
        [[[-v, -17], [3 - v, -24], [9 - v, -26], [12 - v, -23], [8 - v, -17.6]], [1 - v, -18], [9 - v, -23.4]],
      ];
      for (const [pts, a, b] of deux) {
        const l = f().galbe(R(pts));
        g.objet(l, feuille, 2);
        g.aplat(seg(a, b, 0.5).dans(l), feuille.ombre);
      }
      return;
    }
    case 'bandeau': {
      const m = matiere('#e8504a', '#ae2c3c', '#ff8a78', '#4c1020');
      // deux pans noués derrière, qui claquent avec la vitesse
      if (!face) {
        g.objet(f().galbe(R([[-10, -4], [-15 - v, -3 - v], [-21 - v * 1.6, 1 - v * 2.4], [-19 - v * 1.4, 4.6 - v * 2.4], [-13 - v * 0.6, 1 - v]])), matiere(m.ombre, '#84203a', m.ombre, m.trait), 1);
        g.objet(f().galbe(R([[-10, -6], [-15 - v, -8 - v], [-22 - v * 1.6, -7 - v * 1.4], [-22.4 - v * 1.6, -3 - v * 1.4], [-15 - v, -3.6 - v]])), m, 2);
      }
      const b = f().galbe(R([[-12, -5.4], [-6, -8.6], [2, -9.8], [9, -8.4], [12.4, -4.6], [11.8, -3], [8, -5.4], [2, -6.4], [-6, -5], [-11.8, -2]]));
      g.objet(b, m, 1);
      g.aplat(seg([-10, -5.4], [-3, -7.4], 0.5).dans(b), '#fff3dc');
      g.aplat(seg([-3, -7.4], [3, -8], 0.5).dans(b), '#fff3dc');
      g.aplat(seg([3, -8], [10.6, -6], 0.5).dans(b), '#fff3dc');
      return;
    }
    case 'bonnet': {
      const m = matiere('#4a86d0', '#2c5a9c', '#86b8f0', '#14264c'), rebord = matiere('#fff3e0', '#d8c0a4', '#ffffff', '#4a3434');
      g.objet(f().ellipse(cx - 1 - v * 0.8, cy - 21.4 + v * 0.4, 4.4, 4.2), matiere('#ffffff', '#d4d8ea', '#ffffff', '#4a4868'), 2);
      const d = f().galbe(R([[-12, -5], [-10.6, -12.6], [-4, -18], [3, -18], [9.4, -13], [11.6, -6], [0, -5]]));
      g.objet(d, m, 2);
      // côtes, et un rang de flocons
      for (const x of [-7.4, -2.6, 2.4, 7]) g.aplat(seg([x * 0.7 - 0.6, -17], [x, -7], 0.5).dans(d), m.ombre);
      g.motif(cx - 9, cy - 12, ['.x...x...x...x...x', 'xxx.xxx.xxx.xxx.xx', '.x...x...x...x...x'].map((l) => l), { x: '#cfe6ff' });
      const r = f().galbe(R([[-13, -7], [-6, -10], [1, -11], [8, -9.8], [13, -6.4], [12.6, -2.8], [7, -5.4], [1, -6.2], [-6, -5.2], [-12.6, -2]]));
      g.objet(r, rebord, 2);
      for (let x = -11; x < 13; x += 3) g.aplat(seg([x, -10], [x, -3], 0.4).dans(r), rebord.ombre);
      return;
    }
    case 'lunettes': {
      // deux verres ronds à monture dorée, un reflet en biais, une branche
      const M = ORFEVRE.trait, monture = '#e8b23c';
      const ronds: [number, number, number][] = face ? [[-6.5, -0.4, 5.6], [6.5, -0.4, 5.6]] : [[-0.6, 0, 5.8], [9.4, 0, 4.4]];
      for (const [x, y, r] of ronds) {
        const plein = f().ellipse(cx + x, cy + y, r + 0.4, 6.2), vide = f().ellipse(cx + x, cy + y, r - 0.7, 5.1);
        plein.part((_x, _y, i) => !vide.m[i]).chaque((_x, _y, i) => (g.t[i] = monture));
        plein.bord((i) => (g.t[i] = M));
        g.motif(Math.round(cx + x + r - 4), Math.round(cy + y - 4), ['.w', 'w.'], { w: '#ffffff' });
        g.motif(Math.round(cx + x - r + 1), Math.round(cy + y - 5), ['..o', '.o.'], { o: '#fff0a8' });
      }
      if (!face) {
        g.motif(cx + 4, cy - 2, ['oo'], { o: monture });
        g.motif(cx - 12, cy - 3, ['ooooo', 'MMMMM'], { o: monture, M });
      } else g.motif(cx - 1, cy - 2, ['ooo'], { o: monture });
      return;
    }
    case 'laurier': {
      const vert = matiere('#8cc050', '#588a3c', '#c8ec84', '#24401c'), dore = matiere(OR, ORFEVRE.ombre, ORFEVRE.clair, ORFEVRE.trait);
      // les feuilles suivent le crâne, tournées vers l'arrière
      const arc: Pt[] = [[-12.4, -0.6], [-11.6, -4.4], [-8.6, -7.6], [-4.6, -9.4], [0, -10.2], [4.4, -9.6], [8.4, -7.6], [11.4, -4.6]];
      arc.forEach(([x, y], i) => {
        const s = face && x > 0 ? 1 : -1, d: Pt = i < 2 && s < 0 ? [-3.6, -4.4] : [s * 3.4, -4.6];
        g.objet(seg([x, y], [x + d[0] - v * 0.3, y + d[1]], 2.1, 0.8), i % 2 ? dore : vert, 1);
      });
      arc.forEach(([x, y], i) => i % 2 === 0 && g.objet(seg([x + 1.6, y + 0.8], [x - 1.8, y + 1.8], 1.4, 0.7), dore, 1));
      g.objet(f().ellipse(cx + 1.5, cy - 9.5, 1.9, 1.9), matiere('#e8504a', '#a82c40', '#ffa090', '#4c1020'), 1);
      return;
    }
    case 'cornes': {
      const m = matiere('#5c3c64', '#3a2444', '#94709c', '#1c1024');
      const paire: [Pt[], number][] = [
        [[[3, -8], [8, -13], [10.6, -20], [8.6, -25], [14.6, -20], [14.4, -11], [10.6, -5.4]], 0.7],
        [[[-3, -8.4], [-9.6, -12.6], [-12.4 - v * 0.4, -19], [-10 - v * 0.6, -26.4], [-18 - v * 0.6, -20], [-17, -11], [-11.6, -4.4]], 1],
      ];
      for (const [pts, k] of paire) {
        const c = f().galbe(R(pts));
        g.objet(c, k < 1 ? matiere(m.ombre, '#281632', '#6c4c78', m.trait) : m, 2);
        // anneaux de braise à la racine
        const s = Math.sign(pts[0][0]);
        for (const q of [0, 3.4]) g.aplat(seg([s * 4, -10.4 - q], [s * 16, -9 - q], 0.5).dans(c), q ? '#a83450' : '#e8504a');
      }
      return;
    }
    case 'casque': {
      const plume = matiere('#e04848', '#a42840', '#ff8878', '#48101e');
      // cimier en brosse, bombe dorée, frontal, couvre-joue
      const c = f().galbe(R(face ? [[-3.4, -9], [-4, -22], [0, -26], [4, -22], [3.4, -9]] : [[-16 - v, -3], [-17.4 - v, -12], [-12 - v * 0.6, -21], [-3, -26], [6, -24.4], [10.6, -18], [7, -13.6], [-3, -14.6], [-10, -9.4]]));
      g.objet(c, plume, 3);
      if (!face) for (const [a, b] of [[[-15.6, -10], [-10, -9]], [[-13, -17], [-8.6, -12.4]], [[-7, -22], [-4.4, -15]], [[0, -24.4], [0, -15.4]], [[6, -22.6], [4.6, -15]]] as [Pt, Pt][]) g.aplat(seg(a, b, 0.5).dans(c), plume.ombre);
      const b = f().galbe(R([[-13, -4], [-11, -11], [-4, -15.6], [4, -15], [10.4, -10.4], [13, -4.6], [6, -6], [0, -6.4], [-7, -5]]));
      g.objet(b, ORFEVRE, 2);
      g.aplat(seg([-6, -12], [0, -13.6], 0.9).dans(b), ORFEVRE.clair);
      const r = f().galbe(R([[-13.6, -5.6], [-6, -8.2], [1, -9], [8, -8], [13.4, -5.4], [12.8, -2.4], [7, -5.2], [1, -6], [-6, -5], [-13, -1.6]]));
      g.objet(r, matiere('#e0a63c', '#a06c24', '#ffe08a', ORFEVRE.trait), 1);
      for (const x of [-9, -4, 1, 6]) g.p(cx + x, cy - 6.6 - (Math.abs(x) < 5 ? 1 : 0), ORFEVRE.clair);
      return;
    }
    case 'couronne': {
      const y = 1;
      // velours, bandeau, cinq pointes perlées, pierres
      g.objet(f().galbe(R([[-9, -9], [-7, -17], [0, -19.4], [7, -17.6], [9.6, -9.6], [0, -8]])), matiere('#c43c5c', '#861f40', '#ee7088', '#3c0c20'), 2);
      const c = f().poly(R([[-10.6, -6 + y], [-13.6, -19.6], [-7.6, -14], [-5.4, -21.4], [-1.6, -14.6], [0.6, -23.6], [3.4, -14.8], [7.4, -21.8], [8.6, -14.4], [14, -19.4], [11.4, -6.6 + y], [1, -8.4 + y]]));
      g.objet(c, ORFEVRE, 2);
      for (const [x, h] of [[-13.4, -20.4], [-5.4, -22.4], [0.6, -24.4], [7.4, -22.6], [13.8, -20.2]]) g.objet(f().ellipse(cx + x, cy + h, 1.5, 1.5), matiere('#fff8e4', OR, '#ffffff', ORFEVRE.trait), 0);
      const r = f().galbe(R([[-11.4, -9.4], [-5, -11.2], [1, -11.8], [7, -11], [12, -9.2], [11.6, -5.4], [6, -7.2], [1, -7.8], [-5, -7], [-11, -4.8]]));
      g.objet(r, matiere('#f0bc44', '#b07a28', '#fff0a8', ORFEVRE.trait), 1);
      g.motif(cx - 1, cy - 11, ['.R.', 'RwR', '.D.'], { R: '#ea4860', w: '#ffc0c8', D: '#a02040' });
      g.motif(cx - 8, cy - 9, ['Bw', 'DB'], { B: '#4ab8ea', w: '#d8f6ff', D: '#2470a8' });
      g.motif(cx + 7, cy - 9, ['Bw', 'DB'], { B: '#4ab8ea', w: '#d8f6ff', D: '#2470a8' });
    }
  }
}

/* ---------- Tenues ---------- */

/** Pan d'écharpe le long de quatre points, bout doré et rayure */
function pan(g: Grille, pts: Pt[], larg: number, m: Matiere) {
  // deux points fictifs prolongent la courbe à ses bouts
  const [a, b, c, d] = pts;
  const q = [[2 * a[0] - b[0], 2 * a[1] - b[1]], a, b, c, d, [2 * d[0] - c[0], 2 * d[1] - c[1]]];
  const f = new Forme();
  const pas: Pt[] = [];
  for (let i = 1; i < 4; i++)
    for (let k = 0; k < 8; k++) {
      const u = k / 8;
      pas.push([0, 1].map((j) => 0.5 * (2 * q[i][j] + (q[i + 1][j] - q[i - 1][j]) * u + (2 * q[i - 1][j] - 5 * q[i][j] + 4 * q[i + 1][j] - q[i + 2][j]) * u * u + (3 * q[i][j] - q[i - 1][j] - 3 * q[i + 1][j] + q[i + 2][j]) * u ** 3)) as Pt);
    }
  pas.push(d);
  // distance de chaque point au bout, pour y placer l'or
  const reste = pas.map(() => 0);
  for (let i = pas.length - 2; i >= 0; i--) reste[i] = reste[i + 1] + Math.hypot(pas[i][0] - pas[i + 1][0], pas[i][1] - pas[i + 1][1]);
  pas.forEach(([x, y], i) => {
    const l = larg * (0.68 + 0.32 * (i / (pas.length - 1)));
    f.ellipse(x, y, l, l);
  });
  g.volume(f, m);
  f.chaque((x, y, i) => {
    let pres = 0, dist = Infinity;
    pas.forEach(([a, b], k) => {
      const e = (x - a) ** 2 + (y - MARGE - b) ** 2;
      if (e < dist) [pres, dist] = [k, e];
    });
    if (reste[pres] < 1.6 || (reste[pres] > 4.4 && reste[pres] < 6)) g.t[i] = OR;
  });
  g.cerne(f, m.trait);
}


/** Ce qui ceint le cou */
function collier(g: Grille, [cx, cy]: Pt, m: Matiere, haut = 1) {
  const f = new Forme().galbe([[cx - 8, cy - 1], [cx - 1, cy + 0.6], [cx + 7, cy - 1.6], [cx + 8.6, cy + 2], [cx + 1, cy + 5.4 * haut], [cx - 7.4, cy + 4 * haut]]);
  g.objet(f, m);
  return f;
}

const mi = (a: Pt, b: Pt, u: number): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

const TISSUS = {
  cape: matiere('#4f9e68', '#2e6a50', '#84cc8c', '#122e2c'),
  'cape-royale': matiere('#c4345c', '#84204a', '#ee6a88', '#360a22'),
} as const;

/** Le drap d'une cape, d'un bord haut à un bord bas, plis et ourlet compris */
function drap(g: Grille, id: keyof typeof TISSUS, haut: Pt[], bas: Pt[]) {
  const m = TISSUS[id], n = haut.length - 1;
  const f = new Forme().galbe([...haut, ...[...bas].reverse()]);
  g.objet(f, m, 3);
  for (let k = 0; k < n; k++) g.aplat(new Forme().fuseau(mi(mi(haut[k], haut[k + 1], 0.5), mi(bas[k], bas[k + 1], 0.5), 0.3), mi(bas[k], bas[k + 1], 0.5), 0.4, 0.9).dans(f), m.ombre);
  const o = new Forme();
  for (let k = 0; k < n; k++) o.fuseau(bas[k], bas[k + 1], id === 'cape' ? 1 : 2.4, id === 'cape' ? 1 : 2.4);
  if (id === 'cape') return g.aplat(o.dans(f), OR);
  // hermine : fourrure blanche, queues noires
  o.dans(f);
  g.volume(o, matiere('#fffaf0', '#dccfd8', '#ffffff', m.trait), 2);
  for (let k = 0; k < n; k++) for (const u of [0.25, 0.75]) g.aplat(new Forme().fuseau(mi(bas[k], bas[k + 1], u), [mi(bas[k], bas[k + 1], u)[0], mi(bas[k], bas[k + 1], u)[1] - 1.4], 0.6, 0.6).dans(o), NOIR);
}

/** À fleur de poil, sous la patte de devant : la cuirasse */
export function tenueTronc(g: Grille, id: Look['tenue'], q: Squelette, tronc: Forme) {
  if (id !== 'armure') return;
  const [cx, cy] = q.cou;
  // tout le poitrail, jusqu'au garrot
  const f = tronc.part((x, y) => Math.hypot((x - cx - 1) * 0.92, y - MARGE - cy - 4) < 15.5);
  g.objet(f, ORFEVRE, 3);
  const [e] = q.avant.os;
  const bord = f.part((x, y) => Math.hypot((x - cx - 1) * 0.92, y - MARGE - cy - 4) > 13.6);
  g.aplat(bord, '#e0a63c');
  // deux lames articulées sous le plastron, une arête au milieu
  for (const d of [9.6, 12]) {
    const l = f.part((x, y) => y - MARGE > cy + 5 && Math.abs(Math.hypot((x - cx - 1) * 0.92, y - MARGE - cy - 4) - d) < 0.5);
    g.aplat(l, ORFEVRE.trait);
  }
  g.aplat(new Forme().fuseau([cx + 4, cy + 4], [cx + 2, e[1] + 4], 0.5, 0.5).dans(f), ORFEVRE.clair);
}

/** Par-dessus le dos et les pattes : cape, sac, épaulière */
export function tenueDos(g: Grille, id: Look['tenue'], q: Squelette, tronc: Forme) {
  const [cx, cy] = q.cou, t = q.tronc;
  if (id === 'cape' || id === 'cape-royale') {
    // au repos elle épouse le dos ; au vent elle suit l'écharpe
    const p = q.pan, vole = Math.min(1, Math.max(0, (p[0][0] - p[3][0] - 4) / 16));
    const dos: Pt[] = [[cx - 2, cy - 1], [t[3][0] - 1, t[3][1] - 1], [t[2][0] - 1.4, t[2][1] - 1.6], [t[1][0] - 2, t[1][1] - 1.6]];
    const vent: Pt[] = p.map(([x, y], k) => [cx - 2 + (x - p[0][0]) * 1.36, y - 1.6 - (k ? 0.6 : 0)]);
    const haut = dos.map((a, k) => mi(a, vent[k], vole));
    const bas = haut.map(([x, y], k): Pt => {
      const pend: Pt = [x - 1.4 - k * 1.1, Math.min(SOL - 1.6, y + 14 + (k === 1 ? 3 : k))];
      return mi(k ? pend : [cx - 3, cy + 9], [x - 1.6 * k, y + 11 + k * 0.7], k ? vole : vole * 0.5);
    });
    return drap(g, id, haut, bas);
  }
  if (id === 'sac') {
    const d: Pt = [t[3][0] - t[1][0], t[3][1] - t[1][1]], l = Math.hypot(...d) || 1, n: Pt = [d[1] / l, -d[0] / l];
    const b = mi(t[1], t[3], 0.62), [x, y]: Pt = [b[0] + n[0] * 5.4, b[1] + n[1] * 5.4];
    const cuir = matiere('#b87440', '#80482a', '#e0a064', '#381a12'), toile = matiere('#e2cc94', '#b4945c', '#fff0c4', '#4a3018');
    // la bretelle, en travers du poitrail
    const s = new Forme().fuseau([t[3][0] + 1, t[3][1] - 1], [cx + 3, cy + 12], 1.3, 1.3).dans(tronc);
    g.aplat(s, cuir.ombre);
    s.bord((i) => tronc.m[i] && (g.t[i] = cuir.trait));
    // couverture roulée, poche, rabat, boucle
    biais([x, y], q.bascule, () => {
    g.objet(new Forme().fuseau([x - 5.4, y - 8.4], [x + 5.4, y - 8.4], 2.9, 2.9), toile, 2);
    g.aplat(new Forme().fuseau([x - 2.4, y - 11], [x - 2.4, y - 6], 0.5, 0.5), cuir.ombre);
    g.aplat(new Forme().fuseau([x + 3, y - 11], [x + 3, y - 6], 0.5, 0.5), cuir.ombre);
    const f = new Forme().galbe([[x - 6.6, y - 4.6], [x, y - 5.6], [x + 6.6, y - 4.6], [x + 7, y + 4], [x + 4.6, y + 7], [x - 4.6, y + 7], [x - 7, y + 4]]);
    g.objet(f, cuir, 2);
    const r = new Forme().galbe([[x - 6.6, y - 4.8], [x, y - 5.8], [x + 6.6, y - 4.8], [x + 6.2, y + 0.6], [x, y + 2.8], [x - 6.2, y + 0.6]]).dans(f);
    g.volume(r, matiere('#cf8a50', '#9c5c34', '#f0b478', cuir.trait), 1);
    r.bord((i) => f.m[i] && (g.t[i] = cuir.trait));
    g.motif(Math.round(x) - 1, Math.round(y) + 1, ['OoO', 'O.O', 'OoO'], { O: OR, o: '#fff0a8' });
    });
    return;
  }
  if (id === 'armure') {
    const [e, k] = q.avant.os;
    // l'épaulière suit l'attache de la patte, la grève son tibia
    const [a, b] = [q.avant.os[2], q.avant.os[3]];
    const j = new Forme().fuseau(mi(a, b, 0.16), mi(a, b, 0.62), 2.9, 2.5);
    g.objet(j, ORFEVRE, 1);
    const c = mi(e, k, 0.12);
    g.objet(new Forme().ellipse(c[0] - 0.4, c[1] + 2.6, 4.6, 3.6), matiere('#e0a63c', '#a06c24', OR, ORFEVRE.trait), 1);
    g.objet(new Forme().ellipse(c[0] - 0.6, c[1] - 0.6, 5.6, 4.4), ORFEVRE, 2);
    g.motif(Math.round(c[0]) - 2, Math.round(c[1]) - 2, ['.w', 'w.'], { w: '#fffbe0' });
  }
}

/** Autour du cou, juste sous la tête */
export function tenueCou(g: Grille, id: Look['tenue'], q: Squelette) {
  if (id === 'echarpe') {
    pan(g, q.panFond, q.larg * 0.9, { ...LAINE, base: LAINE.ombre, ombre: '#1b5f6a', clair: LAINE.ombre });
    pan(g, q.pan, q.larg, LAINE);
  }
  // ce qui ceint le cou bascule avec lui
  biais(q.cou, q.bascule, () => tourDeCou(g, id, q));
}
function tourDeCou(g: Grille, id: Look['tenue'], q: Squelette) {
  const [cx, cy] = q.cou;
  switch (id) {
    case 'aucune':
      return;
    case 'echarpe':
      collier(g, q.cou, LAINE);
      return;
    case 'noeud': {
      const m = matiere('#ec5c9c', '#b03474', '#ff9cc8', '#481230');
      collier(g, [cx, cy + 0.6], matiere('#8c2c60', '#641c48', '#b04880', '#38102a'), 0.8);
      const [x, y]: Pt = [cx + 3, cy + 5];
      for (const s of [-1, 1]) {
        const f = new Forme().galbe([[x + s, y - 1.4], [x + s * 6, y - 5], [x + s * 9, y - 3.6], [x + s * 8.6, y + 3.8], [x + s * 5.4, y + 4.6], [x + s, y + 1.4]]);
        g.objet(f, m, 2);
        g.aplat(new Forme().fuseau([x + s * 2.4, y], [x + s * 5.6, y + 0.6], 0.5, 0.4).dans(f), m.ombre);
        for (const [a, b] of [[5, -2.6], [7, 1]]) g.p(x + s * a, y + b, '#fff0f8');
      }
      g.objet(new Forme().ellipse(x, y, 2.4, 2.7), matiere('#ff84b8', '#cc4888', '#ffc4e0', m.trait), 1);
      return;
    }
    case 'sac':
      return;
    case 'cape':
    case 'cape-royale': {
      const royale = id === 'cape-royale';
      const f = collier(g, q.cou, royale ? matiere('#fffaf0', '#dccfd8', '#ffffff', TISSUS[id].trait) : TISSUS[id], royale ? 1.24 : 1.1);
      if (royale) for (const [a, b] of [[-5, 1], [-1, 3], [7, 0]]) g.aplat(new Forme().ellipse(cx + a, cy + b, 0.8, 1.2).dans(f), NOIR);
      g.objet(new Forme().ellipse(cx + 3.4, cy + 3, 2.7, 2.7), ORFEVRE, 1);
      g.motif(Math.round(cx + 3.4) - 1, Math.round(cy + 3) - 1, royale ? ['wR', 'RD'] : ['wG', 'GD'], { w: '#ffffff', R: '#ea4860', D: royale ? '#a02040' : '#247a60', G: '#58d0a0' });
      return;
    }
    case 'armure': {
      collier(g, q.cou, matiere('#e0a63c', '#a06c24', '#fff0a8', ORFEVRE.trait), 1.1);
      g.objet(new Forme().ellipse(cx + 3.4, cy + 3.4, 2.6, 2.8), matiere('#4ab8ea', '#2470a8', '#c4f0ff', '#103050'), 1);
      g.p(cx + 2.6, cy + 2, '#ffffff');
    }
  }
}

/** Sur la toupie, où le corps est vu de tous côtés : `long(d, h)` donne un point à la
 *  distance `d` derrière la tête, `h` au-dessus de l'échine */
export function tenueRonde(g: Grille, id: Look['tenue'], long: (d: number, h: number) => Pt, cou: Pt, corps: Forme, dos: boolean) {
  if (id === 'cape' || id === 'cape-royale') {
    const haut = [3, 9, 15, 21].map((d) => long(d, 7.4)), bas = [3, 9, 15, 22].map((d) => long(d, -3));
    const m = TISSUS[id], f = new Forme();
    for (let k = 0; k < 3; k++) for (let u = 0; u <= 1; u += 0.1) f.fuseau(mi(haut[k], haut[k + 1], u), mi(bas[k], bas[k + 1], u), 1.2, 1.2);
    f.dans(corps);
    g.volume(f, m, 2);
    f.bord((i) => corps.m[i] && (g.t[i] = m.trait));
    const o = new Forme();
    for (let k = 0; k < 3; k++) o.fuseau(bas[k], bas[k + 1], 1.1, 1.1);
    g.aplat(o.dans(f), id === 'cape' ? OR : '#fffaf0');
  } else if (id === 'sac') {
    const [x, y] = long(12, 9);
    g.objet(new Forme().ellipse(x, y, 5.6, 5.4), matiere('#b87440', '#80482a', '#e0a064', '#381a12'), 2);
    g.objet(new Forme().fuseau([x - 4, y - 5.6], [x + 4, y - 5.6], 2.3, 2.3), matiere('#e2cc94', '#b4945c', '#fff0c4', '#4a3018'), 1);
  } else if (id === 'armure') {
    const [x, y] = long(3, 0), f = corps.part((a, b) => Math.hypot(a - x, b - MARGE - y) < 9.6);
    g.volume(f, ORFEVRE, 2);
    f.bord((i) => corps.m[i] && (g.t[i] = ORFEVRE.trait));
  }
  if (dos) return;
  if (id === 'echarpe') pan(g, [2, 6, 10, 14].map((d, k) => long(d, [3, 5, 6.2, 5][k])), 2.5, LAINE);
  colRond(g, id, cou);
}
export function colRond(g: Grille, id: Look['tenue'], cou: Pt) {
  const m = { aucune: null, sac: null, echarpe: LAINE, noeud: matiere('#ec5c9c', '#b03474', '#ff9cc8', '#481230'), cape: TISSUS.cape, 'cape-royale': matiere('#fffaf0', '#dccfd8', '#ffffff', '#360a22'), armure: matiere('#e0a63c', '#a06c24', '#fff0a8', ORFEVRE.trait) }[id];
  if (m) collier(g, cou, m);
}

/* ---------- Effets ---------- */

/** Bruit stable : même entrée, même sortie, entre 0 et 1 */
const hasard = (n: number) => {
  const v = Math.sin(n * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Petits motifs des effets, du plus discret au plus vif */
const ECLATS = [['o'], ['.o.', 'owo', '.o.'], ['..o..', '..w..', 'owwwo', '..w..', '..o..'], ['...o...', '...o...', '..owo..', 'oowwwoo', '..owo..', '...o...', '...o...']];
const ASTRES = [
  ['...o...', '..owo..', 'oowwwoo', '.owwwo.', '..owo..', '.oo.oo.'],
  ['.ooo.', 'oow..', 'oo...', 'oow..', '.ooo.'],
  ['.o.', 'owo', '.o.'],
];
const BRAISES = [['.o.', 'owo', 'oyo', '.r.'], ['.y', 'yo', 'or'], ['o', 'r'], ['r']];

type Ctx = CanvasRenderingContext2D;
const point = (c: Ctx, teinte: string, a: number, b: number, l = 1, h = 1) => {
  c.fillStyle = teinte;
  c.fillRect(Math.round(a), Math.round(b), l, h);
};
/** Un motif centré, cerné d'un trait sombre pour se lire sur un ciel clair */
function motif(c: Ctx, m: string[], a: number, b: number, t: Record<string, string>, trait: string) {
  const x0 = Math.round(a) - (m[0].length >> 1), y0 = Math.round(b) - (m.length >> 1);
  const plein = (i: number, j: number) => (m[j]?.[i] ?? '.') !== '.';
  for (let j = -1; j <= m.length; j++)
    for (let i = -1; i <= m[0].length; i++)
      if (plein(i, j)) point(c, t[m[j][i]], x0 + i, y0 + j);
      else if (plein(i - 1, j) || plein(i + 1, j) || plein(i, j - 1) || plein(i, j + 1)) point(c, trait, x0 + i, y0 + j);
}
/** Un éclair en trois passes : gaine sombre, halo bleu, âme blanche ; une branche au
 *  milieu. `n` choisit de quel côté il part. */
function eclair(c: Ctx, a0: number, b0: number, n: number, vif: boolean) {
  for (const [teinte, l] of [['#1c4a9a', 5], [vif ? '#e8fbff' : '#48b8ff', 3], ['#ffffff', 1]] as const) {
    let a = a0, b = b0;
    for (let k = 0; k < 5; k++) {
      const sens = (k + n) % 2 ? 1 : -1;
      for (let j = 0; j < 5; j++) {
        point(c, teinte, a - (l - 1) / 2, b, l, 1);
        if (k === 2 && j < 4) point(c, teinte, a - sens * (j + 2) - (l - 2) / 2, b + j * 0.6, Math.max(1, l - 1), 1);
        a += sens;
        b++;
      }
      a -= sens * 1.4;
    }
  }
}
const BRAISE = { w: '#fff6c8', y: '#ffd84a', o: '#ff9a34', r: '#e2502a' };
const TEINTES_ASTRES = [['#ffd84a', '#7a4418'], ['#b8a4ff', '#3c2c78'], ['#84dcff', '#1c4a78']];

/** L'effet en vignette, dans un carré de 40 pixels : ses motifs, posés */
export function vignetteEffet(c: Ctx, id: Look['effet']) {
  if (id === 'etincelles') for (const [r, a, b] of [[3, 15, 23], [2, 29, 11], [1, 9, 9], [1, 30, 29], [0, 21, 6]]) motif(c, ECLATS[r], a, b, { o: '#ffd84a', w: '#fffbe4' }, '#8a4a1c');
  if (id === 'braises') for (const [r, a, b] of [[0, 12, 31], [0, 24, 27], [0, 31, 33], [1, 17, 19], [1, 30, 15], [2, 10, 11], [2, 23, 9], [3, 28, 4]]) motif(c, BRAISES[r], a, b, BRAISE, r < 2 ? '#7a1c1c' : '#00000000');
  if (id === 'eclairs') for (const [a, b, n] of [[13, 4, 0], [29, 9, 1]]) eclair(c, a, b, n, false);
  if (id === 'etoiles')
    for (let i = 0; i < 6; i++) {
      const en = (w: number): Pt => [20 + Math.cos(w) * 14, 20 + Math.sin(w) * 9], w = (i / 6) * Math.PI * 2 + 0.5, [t, trait] = TEINTES_ASTRES[i % 3];
      for (let k = 1; k < 5; k++) point(c, t + ['', 'c0', '90', '68', '48'][k], ...en(w - k * 0.12));
      motif(c, ASTRES[i % 3], ...en(w), { o: t, w: '#fffbe4' }, trait);
    }
}

/**
 * Un effet autour du compagnon, à redessiner à chaque image. (x, pied) : son axe et
 * la ligne du sol ; `s` : le temps en secondes ; `court` : il file, l'effet traîne.
 * Appelé deux fois : `fond` avant lui, `devant` après.
 */
export function dessineEffet(c: CanvasRenderingContext2D, id: Look['effet'], x: number, pied: number, s: number, court: boolean, plan: 'fond' | 'devant') {
  const px = (teinte: string, a: number, b: number, l = 1, h = 1) => point(c, teinte, a, b, l, h);
  const devant = plan === 'devant';
  if (id === 'etincelles') {
    for (let i = 0; i < 9; i++) {
      if ((i % 3 === 0) === devant) continue;
      const tour = s * 0.7 + i * 0.37, n = Math.floor(tour), u = tour - n;
      const a = x - 36 + hasard(n * 9 + i) * 74 - (court ? u * 26 : 0), b = pied - 6 - hasard(n * 5 + i * 3) * 52;
      const r = u < 0.14 || u > 0.8 ? 0 : u < 0.28 || u > 0.64 ? 1 : i % 2 || u < 0.38 || u > 0.54 ? 2 : 3;
      motif(c, ECLATS[r], a, b, { o: '#ffd84a', w: '#fffbe4' }, '#8a4a1c90');
    }
  } else if (id === 'braises') {
    for (let i = 0; i < 16; i++) {
      if ((i % 2 === 0) === devant) continue;
      const tour = s * (0.5 + hasard(i) * 0.4) + i * 0.29, n = Math.floor(tour), u = tour - n;
      const a = x - 28 + hasard(n * 7 + i) * 54 + Math.sin(u * 9 + i) * 2.4 - (court ? u * 34 : 0);
      const b = pied - 2 - u * (court ? 26 : 48);
      motif(c, BRAISES[u < 0.3 ? 0 : u < 0.55 ? 1 : u < 0.8 ? 2 : 3], a, b, BRAISE, u < 0.55 ? '#7a1c1c90' : '#00000000');
    }
  } else if (id === 'eclairs') {
    for (let i = 0; i < 4; i++) {
      if ((i % 2 === 0) === devant) continue;
      const tour = s * 1.6 + i * 0.43, n = Math.floor(tour), u = tour - n;
      if (u > 0.42) continue;
      eclair(c, x - 32 + hasard(n * 3 + i) * 62, pied - 54 + hasard(n + i * 7) * 18, n, u < 0.1);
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
      const en = (r: number): Pt => [x + Math.cos(w - r) * 40, pied - 26 + Math.sin(w - r) * 9 - (i % 3) * 6];
      const [t, trait] = TEINTES_ASTRES[i % 3];
      // traîne de poussière
      for (let k = 1; k < 6; k++) px(t + ['', 'c0', '90', '68', '48', '28'][k], ...en(k * 0.075), k < 3 ? 2 : 1, k < 3 ? 2 : 1);
      motif(c, ASTRES[i % 3], ...en(0), { o: t, w: '#fffbe4' }, trait);
    }
  }
}
