/**
 * Les têtes : crâne, oreilles, museau, regard. Toutes se cotent sur le centre du
 * crâne, avec les yeux au même endroit : une coiffe ou des lunettes tombent donc
 * juste sur tous les compagnons.
 */
import { coiffe, type Look } from './accessoires';
import { CARACTERES } from './caracteres';
import { E, mat, mele, PATTE_FOND, POIL_FOND, type Oeil } from './especes';
import { Forme, Grille, incline, MARGE, matiere, NOIR, ROSE, type Matiere, type Pt, type Regard } from './grille';

/**
 * [œil de près, œil du fond, lignes au-dessus du coin de l'œil], en vue de trois quarts :
 *  - l'œil du fond est aussi haut que l'autre mais plus étroit, et s'arrête sur le
 *    bord du museau : il tourne avec la tête ;
 *  - l'iris est un ovale debout, poussé vers la truffe : un liseré de blanc (`S`) reste
 *    derrière lui, et le regard va là où va la tête ;
 *  - la paupière du haut pèse ; celle du bas s'efface en ombre du pelage (`T`), ou suit
 *    l'ovale quand l'iris se fondrait dans la robe ;
 *  - un éclat (`W`), du même côté aux deux yeux, et un reflet clair en bas de l'iris.
 * Près : deux colonnes de marge à gauche, pour le cil ou le sourcil. K encre, B A J
 * iris, F fard.
 */
const OUVERTS: Record<Oeil, [string[], string[], number?]> = {
  vif: [
    ['...KKKK..', '..KKKKKK.', '.KKWWKKKK', '..KWWKKKK', '..KKKKKBK', '..KBKKKAK', '..KBAAJAK', '...KAJJK.', '....KKK..'],
    ['..KK.', '.KKKK', '.KWKK', '.KWKK', '.KKKK', '.KKBK', '.KBAK', '.KAJK', '..KK.'],
    1,
  ],
  fendu: [
    ['K........', 'KKKK.....', '.KKKKKKK.', '..SWWKAAK', '..SWWKAAK', '..SAAKAJK', '..TBAKJJT', '...TTTTT.'],
    ['....K', '..KKK', '.KKKK', '.WKAK', '.WKAK', '.AKJK', '.AKJT', '..TT.'],
  ],
  bille: [
    ['...KKKK..', '..KKKKKK.', '.KKWWKKKK', '.KKWWKKKK', '..KKKKKKK', '..KBKKWBK', '..KBAAAAK', '...AAJJA.', '....AAA..'],
    ['..KK.', '.KKKK', '.KWKK', '.KWKK', '.KKKK', '.KKWK', '.KBAK', '.AAJA', '..AA.'],
    1,
  ],
  percant: [
    ['.FFF.....', '..FFFFF..', '..KKKFFFF', '...KKKKKK', '..SWWAKAK', '..SWAKKAK', '..TBAKJJT', '...TTTTT.'],
    ['....F', '..FFF', '.FFFK', '.KKKK', '.WAKK', '.WKKK', '.AKJT', '..TT.'],
  ],
  ruse: [
    ['F........', 'FF.......', '.FKKKK...', '..KKKKKKK', '...SWWAKK', '...SWAKAK', '..F.BAKJT', '...FFFFF.'],
    ['....F', '...FF', '..KKF', '.KKKK', '.WAKK', '.WAKK', '.BJKF', '.FFF.'],
  ],
  reptile: [
    ['.FF......', '..FFFFF..', '..KKKKFFF', '...KKKKKK', '..SWWKAAK', '..SWAKAAK', '..TBAKJJT', '...TTTTT.'],
    ['....F', '..FFF', '.FFKK', '.KKKK', '.WKAK', '.AKAK', '.AKJT', '..TT.'],
  ],
  reveur: [
    ['K..K.....', '.K.KKKK..', 'K.KKKKKK.', '.KKWWKKKK', '..KWWKKKK', '..KKKKKBK', '..KBKKWAK', '..KBAAAAK', '...KAJJK.', '....KKK..'],
    ['....K', '..KK.', '.KKKK', '.KWKK', '.KWKK', '.KKKK', '.KKWK', '.KBAK', '.KAJK', '..KK.'],
    2,
  ],
  glacial: [
    ['.........', '...FFFFF.', '..FFFFFFF', 'KKKKKKKKK', '..SWWAKAK', '..SWAKKAK', '..TBAKJJT', '...TTTTT.'],
    ['.....', '..FF.', '.FFFF', '.KKKK', '.WAKK', '.WKKK', '.AKJT', '..TT.'],
  ],
  bouton: [
    ['..FFFFF..', '.FFFFFF..', '.........', '...KKKK..', '..KKKKKK.', '..KWWKKK.', '..KWWKKK.', '..KKKKBK.', '...KBAB..', '....TT...'],
    ['..FFF', '.FFF.', '.....', '..KK.', '.KKKK', '.WWKK', '.WWKK', '.KKBK', '..BA.', '..T..'],
    1,
  ],
  masque: [
    ['...KKKK..', '..KKKKKK.', '..AWWBAAK', '.KAWWKKAK', '.KAAKKKAK', '..AAKKKAK', '..BAJJJBK', '...BBBB..'],
    ['..KK.', '.KKKK', '.WWAK', '.WWKK', '.AKKK', '.AKKK', '.BJJK', '..BB.'],
  ],
  felin: [
    ['K........', 'KKKK.....', '.KKKKKK..', '..KKKKKKK', '..SWWAKAK', '..SWAKKAK', '..SBAKJJK', '...TTTTKK', '........K'],
    ['....K', '...KK', '..KKK', '.KKKK', '.WAKK', '.WKKK', '.AKJK', '.KTT.', '.K...'],
  ],
};
/** Les autres regards, partagés par tous */
const MIMES: Record<Exclude<Regard, 'ouvert' | 'clin' | 'hurle' | 'rugit'>, [string[], string[]]> = {
  las: [
    ['......', '......', '.PPPP.', 'PPPPPP', 'KKKKKK', 'SWWKKK', 'TAAKAT', '.TTTT.'],
    ['.....', '.....', '..PP.', '.PPPP', '.KKKK', '.WWKK', '.AKJT', '..TT.'],
  ],
  ferme: [
    ['', '', '', '', '', 'K....K', 'KK..KK', '.KKKK.'],
    ['', '', '', '', '', '.K..K', '.K..K', '..KK.'],
  ],
  baille: [
    ['', '', '', '', 'K....K', '.K..K.', '..KK..'],
    ['', '', '', '', '.K..K', '..KK.'],
  ],
  rit: [
    ['', '', '.KKKK.', 'KK..KK', 'K....K', 'K....K'],
    ['', '', '..KK.', '.K..K', '.K..K', '.K..K'],
  ],
  // paupières serrées de toutes ses forces
  serre: [
    ['', '', 'KK....', '.KKK..', '...KKK', '.KKK..', 'KK....'],
    ['', '', '...KK', '..KK.', '.KK..', '..KK.', '...KK'],
  ],
  // grands yeux noyés, paupière tremblante
  pleure: [
    ['....KK', '.KKK..', 'KKKKKK', 'KWWKKK', 'KWWKWK', 'KKKKKK', 'KLLWLK', '.LLLL.', '..LL..'],
    ['.KK..', '...KK', '.KKKK', '.WWKK', '.WKKK', '.KKWK', '.KLLK', '..LL.', '..LL.'],
  ],
};

/** Son visage à lui pour ce regard. Il cligne de l'œil avec les yeux du repos et la
 *  bouche de la joie. */
function visage(regard: Regard) {
  const c = CARACTERES[E.oeil.forme];
  if (regard === 'ouvert' || regard === 'rit' || regard === 'pleure') return c?.[regard];
  if (regard === 'clin' && c) return { yeux: c.ouvert?.yeux, bouche: c.rit?.bouche };
}

export function yeux(g: Grille, cx: number, cy: number, regard: Regard) {
  const [B, A, J] = E.oeil.iris;
  // sur un masque ou une robe sombre, un œil fermé se dessine en clair
  const sombre = regard !== 'pleure' && regard !== 'las' && !!E.masque;
  const encre = { K: NOIR, W: '#ffffff', B, A, J, F: E.oeil.fard, L: '#9fe4f4', P: E.poil.ombre, S: '#ddd4e2', T: E.masque ? NOIR : mele(E.poil.trait, E.poil.base, 0.62) };
  const ferme = { ...encre, K: sombre ? '#f6f4fa' : NOIR };
  const [pres, loin, haut = 0] = OUVERTS[E.oeil.forme];
  // à chacun son caractère, quand il en a un pour ce regard-là
  const sien = visage(regard)?.yeux;
  if (sien) {
    const t = sien.clos ? ferme : encre;
    g.motif(cx - 6, cy - 4, sien.pres, t);
    // le clin d'œil : celui du fond se ferme
    if (regard !== 'clin') return g.motif(cx + 7, cy - 4, sien.loin, t);
    return g.motif(cx + 7, cy - 4, MIMES.rit[1], ferme);
  }
  if (regard === 'ouvert' || regard === 'rugit' || regard === 'clin') g.motif(cx - 6, cy - 4 - haut, pres, encre);
  if (regard === 'ouvert' || regard === 'rugit') return g.motif(cx + 7, cy - 4 - haut, loin, encre);
  const [p, l] = MIMES[regard === 'clin' ? 'rit' : regard === 'hurle' ? 'ferme' : regard];
  if (regard !== 'clin') g.motif(cx - 4, cy - 4, p, ferme);
  g.motif(cx + 7, cy - 4, l, ferme);
}

/** Tache la robe : ne touche que le pelage nu de la silhouette. (ox, oy) suit le
 *  morceau, pour que les taches bougent avec lui. */
export function robe(g: Grille, f: Forme, ox: number, oy: number, bas = 99) {
  if (!E.robe) return;
  const [genre, teinte] = E.robe;
  const { base, ombre, clair } = E.poil;
  const sombre = mele(teinte, E.poil.trait, 0.75);
  const mod = (a: number, n: number) => ((a % n) + n) % n;
  const [rx, ry] = [Math.round(ox), Math.round(oy)];
  f.chaque((x, y, i) => {
    const v = g.t[i];
    if (v !== base && v !== ombre && v !== clair) return;
    const dx = x - rx, dy = y - MARGE - ry;
    if (dy > bas) return;
    let tache = false;
    if (genre === 'rayures') {
      // elles partent du dos et s'effilent vers le ventre
      const k = mod(dx + Math.round(Math.sin(dy * 0.45) * 1.6), 8);
      tache = dy < 6 && k < (dy < -2 ? 3 : dy < 2 ? 2 : 1);
    } else {
      const rang = Math.floor(dy / 6), u = mod(dx + (mod(rang, 2) ? 4 : 0), 8), w = mod(dy, 6);
      if (genre === 'rosettes') tache = ['.xx..', 'x..x.', 'x....', '.xx..'][w]?.[u] === 'x';
      else tache = dy < 3 && u < 2 && w < 2;
    }
    if (tache) g.t[i] = v === ombre && genre !== 'points' ? sombre : v === ombre ? mele(teinte, ombre, 0.6) : teinte;
  });
}

const lisse = (a: Pt, b: Pt, u: number): Pt => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

/** Longue oreille de lapin : une feuille le long d'une courbe */
function longue(g: Grille, R: (p: Pt[]) => Pt[], racine: Pt, coude: Pt, bout: Pt, m: Matiere, creux: boolean) {
  const f = new Forme(), c = new Forme();
  for (let i = 0; i <= 26; i++) {
    const u = i / 26, p = lisse(lisse(racine, coude, u), lisse(coude, bout, u), u), r = 1.5 + Math.sin(u * Math.PI * 0.84 + 0.32) * 2.7;
    const [[x, y]] = R([p]);
    f.ellipse(x, y, r, r);
    if (u > 0.14 && u < 0.86) c.ellipse(x + 0.5, y + 0.4, r * 0.46, r * 0.6);
  }
  g.objet(f, m, 1);
  if (creux) g.aplat(c.dans(f), E.conque[0]);
}

const BOIS = matiere('#c09a6c', '#8e6a48', '#e4c494', '#4a2c1c');
function ramure(g: Grille, R: (p: Pt[]) => Pt[], x: number, sens: 1 | -1, v: number, fond: boolean) {
  const f = new Forme();
  const a: Pt = [x, -8], b: Pt = [x + sens * 3 - v, -15], c: Pt = [x + sens * 2 - v * 1.5, -22];
  for (const [p, q, r0, r1] of [[a, b, 1.7, 1.4], [b, c, 1.4, 0.8], [b, [b[0] + sens * 5, b[1] - 4] as Pt, 1.2, 0.8], [lisse(a, b, 0.55), [x + sens * 6 - v * 0.6, -14] as Pt, 1.1, 0.7]] as [Pt, Pt, number, number][]) f.fuseau(...(R([p, q]) as [Pt, Pt]), r0, r1);
  g.objet(f, fond ? matiere(BOIS.ombre, '#6e4e34', BOIS.ombre, BOIS.trait) : BOIS, 1);
}

/** Les oreilles du fond, derrière le crâne */
function oreilleFond(g: Grille, R: (p: Pt[]) => Pt[], cx: number, cy: number, vent: number, penaud: number) {
  const m = POIL_FOND, o = E.oreilles;
  if (o === 'lapin') return longue(g, R, [4, -8], lisse([7 - vent * 0.8, -20], [13, -16], penaud), lisse([8 - vent * 1.9, -28 + vent * 1.3], [19, -3], penaud), m, false);
  if (o === 'ronde') {
    const [[x, y]] = R([[8 - vent * 0.3 + penaud * 2, -9.6 + penaud * 2.4]]);
    g.objet(new Forme().ellipse(Math.round(x) + 0.5, Math.round(y) + 0.5, 4.8, 4.8 - penaud), m, 1);
    return g.aplat(new Forme().ellipse(x + 0.6, y + 0.8, 2.4, 2.4), E.conque[1]);
  }
  if (o === 'cornes') return g.objet(new Forme().galbe(R([[2, -8], [3 - vent * 0.6, -14], [1 - vent, -20.6], [6 - vent * 0.6, -16.6], [8.6, -7]])), matiere(E.conque[1], '#947038', E.conque[1], E.poil.trait), 1);
  if (o === 'bois') {
    ramure(g, R, 4, 1, vent * 0.5, true);
    return g.objet(new Forme().galbe(R([[7, -7], [12, -12 + penaud * 5], [18 - vent * 0.6, -13 + penaud * 11], [16, -8 + penaud * 8], [11, -4]])), m, 1);
  }
  const h = o === 'chat' ? 4.4 : 0;
  const f: Pt = [8 - vent * 0.9, -20.6 + h + vent * 0.45];
  const pts: Pt[] = [[3, -8], [(2 + f[0]) / 2 - 1.2, (-8 + f[1]) / 2], f, [f[0] + 1, f[1] + 1], [(11 + f[0]) / 2 + 1.2, (-5 + f[1]) / 2], [11, -4]];
  const bas: Pt[] = [[3, -8], [8, -12], [15, -10.6], [17, -7.6], [17.4, -5], [11, -4]];
  const q = pts.map((p, i) => lisse(p, bas[i], penaud));
  const of = new Forme().poly(R(q));
  g.objet(of, m);
  const [ex, ey] = incline([cx + q[2][0] + penaud, cy + q[2][1] + penaud * 2]);
  if (E.encre) g.aplat(of.part((x, y) => Math.hypot(x - ex, y - MARGE - ey) < 6), PATTE_FOND.base);
}

/** L'oreille de devant, par-dessus la coiffe */
function oreilleDevant(g: Grille, R: (p: Pt[]) => Pt[], cx: number, cy: number, vent: number, tic: number, penaud: number) {
  const o = E.oreilles, m = E.poil;
  // la racine se fond dans le crâne
  const racine = (pts: Pt[]) => g.aplat(new Forme().poly(R(pts)), m.base);
  if (o === 'lapin') {
    longue(g, R, [-6, -7], lisse([-9 - vent * 0.9 - tic * 2, -20], [-17, -15], penaud), lisse([-9 - vent * 2.2 - tic * 5, -30 + vent * 1.4 + tic * 5], [-20, 4], penaud), m, true);
    return racine([[-9.6, -4], [-8.4, -8], [-3.4, -8.4], [-1.4, -5]]);
  }
  if (o === 'ronde') {
    const [[x, y]] = R([[-9 - vent * 0.4 - tic * 1.4 - penaud * 2.4, -9.4 + tic * 1.6 + penaud * 3.4]]);
    g.objet(new Forme().ellipse(Math.round(x) + 0.5, Math.round(y) + 0.5, 5.8, 5.8 - penaud), m, 1);
    g.aplat(new Forme().ellipse(x + 0.4, y + 0.8, 3.4, 3.2 - penaud), E.conque[1]);
    g.aplat(new Forme().ellipse(x + 0.8, y + 1.4, 2.6, 2.4 - penaud), E.conque[0]);
    return racine([[-12, -2], [-10.6, -5.4], [-5, -8.4], [-1.6, -7.6], [-2, -3]]);
  }
  if (o === 'cornes') {
    // corne annelée, et une nageoire sur la joue
    const v = vent * 0.7, corne = matiere(E.conque[0], E.conque[1], '#fffbe0', m.trait);
    const f = new Forme().galbe(R([[-9, -5], [-10.6 - v, -12], [-15.6 - v * 1.5, -20.6], [-8.4 - v, -17], [-3.4 - v * 0.4, -11.6], [-1.6, -7.6]]));
    g.objet(f, corne, 1);
    for (const k of [0.3, 0.52, 0.72]) {
      const [[x, y]] = R([lisse([-5.4, -7], [-14 - v * 1.4, -19.6], k)]);
      g.aplat(new Forme().fuseau([x - 3.4, y - 0.6], [x + 2.4, y - 1.6], 0.5, 0.5).dans(f), corne.ombre);
    }
    const a = E.ailes!, n = new Forme().poly(R([[-10, 0], [-17 - v * 0.3, -3 + penaud * 5], [-14.6, 1.6 + penaud * 3], [-18 - v * 0.3, 4.4 + penaud * 4], [-13.6, 5.6 + penaud * 3], [-14.6, 9.4 + penaud * 2], [-8, 7]]));
    g.objet(n, a, 1);
    for (const q of [[-15.6, -2], [-16.4, 4], [-13.6, 8.4]] as Pt[]) g.aplat(new Forme().fuseau(...(R([[-9, 3], [q[0], q[1] + penaud * 4]]) as [Pt, Pt]), 0.5, 0.4).dans(n), a.ombre);
    return racine([[-10.4, 0], [-10, -4], [-4, -7.4], [-2.4, -4]]);
  }
  if (o === 'bois') {
    ramure(g, R, -4, -1, vent * 0.5, false);
    const b: Pt = lisse([-21 - vent * 0.4, -10 + vent * 0.5 + tic * 3], [-20, 3], penaud);
    const f = new Forme().galbe(R([[-7, -7.4], [(b[0] - 7) / 2, b[1] - 1.6], b, [(b[0] - 10) / 2 - 1, b[1] + 6], [-10, -1]]));
    g.objet(f, m, 1);
    g.aplat(new Forme().galbe(R([[-9, -5], [(b[0] - 7) / 2 - 1, b[1] + 1], [b[0] + 2.4, b[1] + 0.8], [(b[0] - 10) / 2 - 1, b[1] + 4], [-10, -3]])).dans(f), E.conque[0]);
    return racine([[-10.4, 0], [-10.4, -3.4], [-6, -7], [-3, -6], [-4, -1]]);
  }
  const chat = o === 'chat';
  const [px, py]: Pt = [-9 - vent * 1.15 - tic * 4, (chat ? -18.6 : -23) + vent * 0.75 + tic * 3];
  const vers = ([a, b]: Pt, k: number): Pt => [a + (px - a) * k, b + (py - b) * k];
  const ou = (haut: Pt[], bas: Pt[]): Pt[] => haut.map((p, i) => lisse(p, bas[i], penaud));
  const pts = ou(
    [[-12, -2], [(-12 + px) / 2 - 1.8, (-2 + py) / 2 - 0.4], [px, py], [px + 1, py], [px / 2 + 2, (-9.4 + py) / 2 - 0.6], [0, -9.4], [-3, -5], [-9, -1]],
    [[-11, -1], [-16, 1.8], [-19, 0.8], [-18.8, -3], [-11, -11.2], [0, -9.4], [-3, -5], [-9, -1]],
  );
  const od = new Forme().poly(R(pts));
  g.objet(od, m, 0);
  const creux = new Forme().poly(R(ou([[-9, -4], vers([-10, -4], 0.45), vers([-6, -6], 0.74), vers([-2.4, -8], 0.4), [-3, -7.4]], [[-9, -3], [-12, -1.6], [-15, -1.4], [-13, -5], [-10, -5]]))).dans(od);
  g.aplat(creux, E.conque[0]);
  g.aplat(new Forme().poly(R(ou([[-6.4, -5], vers([-6, -6], 0.68), [-3, -7.4]], [[-9, -4], [-13, -4], [-10, -5]]))).dans(creux), E.conque[1]);
  if (E.encre) {
    // le bout, trempé dans l'encre
    const [bx, by] = pts[2], [ex, ey] = incline([cx + bx, cy + by]), long = Math.hypot(bx + 6, by + 6) * 0.36;
    g.aplat(od.part((x, y) => Math.hypot(x - ex, y - MARGE - ey) < long), E.patte.base);
  }
  racine([[-10.8, 1], [-11, -3], [-8, -4], [-3, -7], [-0.4, -9], [2, -8], [1, -3], [-5, 1]]);
}

/** Gueule, selon l'humeur ; `dx` la recule sous les museaux courts */
function gueule(g: Grille, cx: number, cy: number, regard: Regard) {
  const rouge = '#b8394a', K = NOIR;
  const sienne = visage(regard)?.bouche;
  if (sienne) return g.motif(cx + 8, cy + 6, sienne, { K: regard === 'ouvert' ? E.poil.trait : K, W: '#ffffff', r: rouge, R: ROSE });
  if (regard === 'rit' || regard === 'clin') g.motif(cx + 8, cy + 6, ['K......K', 'KKKKKKKK', '.KrrrrK.', '.KrRRK..', '..KKK...'], { K, r: rouge, R: ROSE });
  else if (regard === 'baille') g.motif(cx + 8, cy + 5, ['..KKKKK..', '.KWrrrWK.', 'KrrrrrrrK', 'KrrrrrrrK', 'KrrRRRrrK', 'KrRRRRRrK', '.KRRRRRK.', '..KKKKK..'], { K, W: '#ffffff', r: rouge, R: ROSE });
  // gueule grande ouverte, crocs dehors
  else if (regard === 'rugit') g.motif(cx + 6, cy + 4, ['..KKKKKKKKK.', '.KWrWrrWrWK.', 'KrrrrrrrrrrK', 'KrrrrrrrrrrK', 'KrrRRRRRrrrK', 'KrRRRRRRRrrK', '.KWRRRRRrWK.', '..KKKKKKKK..'], { K, W: '#ffffff', r: rouge, R: ROSE });
  // en rond, au bout du museau
  else if (regard === 'hurle') g.motif(cx + 12, cy + 5, ['.KKKK.', 'KrrrrK', 'KrRRrK', 'KrRRrK', '.KKKK.'], { K, r: rouge, R: ROSE });
  // contrarié : un accent circonflexe
  else if (regard === 'serre') g.motif(cx + 9, cy + 6, ['..KK..', '.KKKK.', 'KK..KK'], { K });
  else if (regard === 'pleure') g.motif(cx + 9, cy + 7, ['..KKKK..', '.K....K.'], { K });
  else g.motif(cx + 9, cy + 6, ['K......K', '.KK..KK.', '...KK...'], { K: mele(E.poil.trait, '#c06a5c', 0.6) });
}

/** Tête de trois quarts ; `vent` couche les oreilles vers l'arrière, `tic` agite celle
 *  de devant, `penaud` les laisse tomber (0 dressées, 1 pendantes) */
export function tete(g: Grille, cx: number, cy: number, regard: Regard, vent: number, tic: number, penaud: number, chapeau: Look['chapeau']) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  const R = (pts: Pt[]): Pt[] => pts.map(([x, y]) => [cx + x, cy + y]);
  const { poil, ventre } = E;
  oreilleFond(g, R, cx, cy, vent, penaud);

  const court = E.museau === 'court';
  const t = new Forme(), c = new Forme();
  if (court) {
    // crâne rond, bajoues, petit nez
    t.galbe(R([[-12, -4], [-7, -9.8], [1, -11.2], [8.6, -9], [13, -3.6], [15, 2.6], [16.4, 6.6], [13, 10.8], [5, 12.2], [-4, 12.4], [-11, 9.6], [-13.6, 3]]));
    if (E.moustaches) t.poly(R([[-12, 2], [-16.4, 6.4], [-12.4, 6.6], [-14, 10.6], [-6, 11]]));
    c.ellipse(cx + 10.4, cy + 7.4, 7, 4.8).ellipse(cx + 5, cy + 8.6, 6, 4.4);
    if (E.moustaches) c.galbe(R([[-14, 7], [-7, 6.4], [3, 7], [6, 13.6], [-10, 13.6]]));
  } else {
    // museau court et retroussé
    t.galbe(R([[-11, -5], [-5, -10], [3, -10.6], [9, -7.6], [12, -2], [16, 1.6], [19.6, 3.4], [19.4, 6.6], [14, 9.6], [6, 11.6], [-3, 11.6], [-10, 9], [-12.6, 2]]));
    c.galbe(R([[-9, 5.6], [-4, 5], [1, 6], [5, 5], [8, 3.4], [12, 3.2], [21, 4], [20, 9], [13, 13], [3, 14], [-8, 13]]));
    if (E.touffes) {
      // joues en bataille
      t.poly(R([[-11, 1], [-16.4, 5], [-12.6, 5.6], [-16, 9.6], [-11, 9.4], [-11.6, 13], [-5, 11], [-2, 5]]));
      c.poly(R([[-9, 4.6], [-14.6, 5.6], [-12, 6.4], [-16, 10], [-11, 9.6], [-12, 14], [-4, 12]]));
    }
  }
  g.objet(t, poil, 1);
  c.dans(t);
  g.volume(c, mat(ventre), 2);
  // robe du front : à la main, pour que le visage reste lisible
  if (E.robe) {
    const T = { x: E.robe[1] };
    if (E.robe[0] === 'rayures') {
      g.motif(cx - 4, cy - 11, ['..x..x..x', '..x..x..x', '..xx.x.xx', '...x.x.x.', '...xxxxx.', '.........', '.....x...'], T);
      g.motif(cx - 14, cy, ['xxxx.', '.xxxx', '', 'xxxx.', '.xxx.'], T);
    } else if (E.robe[0] === 'rosettes') {
      g.motif(cx - 7, cy - 10, ['....xx..xx...', '.xx...xx...x.', 'x..x......xx.', '.x...........'], T);
      g.motif(cx - 12, cy - 1, ['xx..', '..x.', '....', 'xx..', '..x.'], T);
    } else g.motif(cx - 7, cy - 9, ['....xx..xx', '....xx..xx', '.xx.......', '.xx.......'], T);
  }
  if (E.masque) {
    const m = new Forme().galbe(R([[-9, 0], [-5, -4.6], [2, -5], [5, -1], [8, -4.6], [12, -4], [13.6, 1], [9.6, 4.4], [5.6, 2.6], [1, 5.4], [-6, 5.4]])).dans(t);
    g.aplat(m, E.masque);
    g.motif(cx - 4, cy - 8, ['WWWWW', '.....'], { W: ventre.base });
    g.motif(cx + 7, cy - 7, ['WWW'], { W: ventre.base });
  } else if (!E.robe && !E.marque) {
    // sourcils clairs, tache ronde au-dessus de chaque œil
    g.motif(cx - 2, cy - 7, ['CCC'], { C: poil.clair });
    g.motif(cx + 7, cy - 7, ['CC'], { C: poil.clair });
  }
  if (E.marque) g.motif(cx + 1, cy - 10, ['...x...', '.x.x.x.', '.xxxxx.', '..xxx..', '...x...'], { x: E.marque });

  if (court) g.motif(cx + 12, cy + 2, ['.KKK', 'KSKK', '.KK.'], { K: E.truffe, S: mele(E.truffe, '#ffffff', 0.5) });
  else g.motif(cx + 17, cy + 1, ['.KKK', 'KSKK', 'KKKK', '.KK.'], { K: E.truffe, S: mele(E.truffe, '#ffffff', 0.55) });
  gueule(g, cx + (court ? -1 : 0), cy + (court ? 0 : 0), regard);
  g.motif(cx - 8, cy + 4, ['RRR', '.RR'], { R: ROSE });
  g.motif(cx + 11, cy + 4, ['RR'], { R: ROSE });
  if (E.moustaches) {
    const f = new Forme().fuseau([cx - 9, cy + 7], [cx - 17.6, cy + 5], 0.4, 0.4).fuseau([cx - 9, cy + 9], [cx - 17, cy + 10.4], 0.4, 0.4);
    f.chaque((_x, _y, i) => (g.t[i] = E.moustaches!));
  }

  const bas = chapeau === 'lunettes';
  if (!bas) coiffe(g, chapeau, cx, cy, vent);
  oreilleDevant(g, R, cx, cy, vent, tic, penaud);
  yeux(g, cx, cy, regard);
  if (bas) coiffe(g, chapeau, cx, cy, vent);
}

/** Tête de face, hilare, ou de dos */
export function teteFace(g: Grille, cx: number, cy: number, dos: boolean, chapeau: Look['chapeau']) {
  cx = Math.round(cx);
  cy = Math.round(cy);
  const R = (pts: Pt[], k = 1): Pt[] => pts.map(([x, y]) => [cx + x * k, cy + y]);
  const { poil, ventre } = E, o = E.oreilles;
  const oreille = (k: 1 | -1) => {
    if (o === 'lapin') return longue(g, (p) => R(p, k), [5, -8], [7, -19], [9, -29], poil, !dos);
    if (o === 'ronde') {
      g.objet(new Forme().ellipse(cx + 10 * k, cy - 9, 5.4, 5.4), poil, 1);
      if (!dos) g.aplat(new Forme().ellipse(cx + 10 * k, cy - 8.4, 3, 3), E.conque[0]);
      return;
    }
    if (o === 'cornes') return g.objet(new Forme().galbe(R([[4, -8], [8, -14], [13.6, -20.6], [13, -12], [10.6, -6]], k)), matiere(E.conque[0], E.conque[1], '#fffbe0', poil.trait), 1);
    if (o === 'bois') {
      ramure(g, R, 5 * k, k, 0, false);
      const f = new Forme().galbe(R([[9, -7], [15, -11], [22, -11], [18, -5], [11, -2]], k));
      g.objet(f, poil, 1);
      if (!dos) g.aplat(new Forme().galbe(R([[12, -6.4], [16, -9], [20, -10], [16.6, -5.6]], k)).dans(f), E.conque[0]);
      return;
    }
    const h = o === 'chat' ? 4 : 0;
    const f = new Forme().poly(R([[3, -8], [6, -16 + h * 0.6], [10.6, -21 + h], [11.6, -21 + h], [13.4, -13], [12.6, -2]], k));
    g.objet(f, poil, 1);
    if (!dos) g.aplat(new Forme().poly(R([[5.6, -8], [9.6, -17 + h], [11, -5]], k)).dans(f), k > 0 ? E.conque[1] : E.conque[0]);
    if (E.encre) g.aplat(f.part((_x, y) => y - MARGE < cy - (dos ? 11 : 15)), E.patte.base);
  };
  oreille(1);
  oreille(-1);
  const t = new Forme().galbe(R([[-13, -1], [-9, -8.6], [0, -11], [9, -8.6], [13, -1], [10, 7], [4, 10.6], [-4, 10.6], [-10, 7]]));
  if (E.touffes) t.poly(R([[-11, -1], [-17, 4], [-13, 4.6], [-15, 9], [-7, 8], [7, 8], [15, 9], [13, 4.6], [17, 4], [11, -1]]));
  else t.ellipse(cx, cy + 3.4, 13.6, 7.6);
  g.objet(t, poil, 2);
  robe(g, t, cx - 1, cy + 1, dos ? 99 : -5);
  if (!dos) {
    const c = E.museau === 'court' ? new Forme().ellipse(cx - 3.6, cy + 6.4, 5.4, 4.4).ellipse(cx + 3.6, cy + 6.4, 5.4, 4.4) : new Forme().galbe(R([[-17, 4], [-9, 2], [-3, 4], [0, 1], [3, 4], [9, 2], [17, 4], [12, 12], [0, 13], [-12, 12]]));
    g.volume(c.dans(t), mat(ventre), 2);
    if (E.masque) g.aplat(new Forme().ellipse(cx - 6.6, cy - 0.6, 5.4, 3.8).ellipse(cx + 6.6, cy - 0.6, 5.4, 3.8), E.masque);
    const encre = { K: E.masque ? '#f6f4fa' : NOIR };
    for (const x of [-9, 4]) g.motif(cx + x, cy - 4, MIMES.rit[0], encre);
    if (E.marque) g.motif(cx - 3, cy - 10, ['...x...', '.x.x.x.', '.xxxxx.', '..xxx..', '...x...'], { x: E.marque });
    g.motif(cx - 12, cy + 3, ['RRR'], { R: ROSE });
    g.motif(cx + 10, cy + 3, ['RRR'], { R: ROSE });
    g.motif(cx - 1, cy + 2, ['KKK', 'KKK', '.K.'], { K: E.truffe });
    g.motif(cx - 3, cy + 5, ['K..K..K', '.KKKKK.', '.KRRRK.', '..KKK..'], { K: NOIR, R: '#b8394a' });
  }
  if (dos ? chapeau !== 'lunettes' : true) coiffe(g, chapeau, cx - (chapeau === 'lunettes' ? 1 : 0), cy, 0, true);
}
