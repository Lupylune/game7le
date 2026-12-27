/** Micro-jeux de Rafale, deuxième volume : mêmes règles que dans `microjeux.ts`. */
import type { BruitJeu } from '../../lib/bruitages';
import { LOOK_DEFAUT, planche, type Look } from '../../lib/compagnon';
import { dit } from '../../lib/langue';
import { AXE, BATTEMENT, RECUL } from '../../lib/grille';
import { ENCRE } from '../../lib/matiere';
import { pick, shuffle } from '../../lib/rng';
import { decor, HP, LP, lueur, poseDecor } from './decors';
import * as O from './objets';
import { amb, borne, boule, doux, emet, entre, gerbe, H, L, ombreSol, PIED, pose, poussiere, pres, px, rebond, secoue, type Fabrique } from './outils';

const allumette: Fabrique = (rng, _d, dur) => {
  const LONG = dur ? 62 : 52; // d'un trait, sur le grattoir
  const VITE = 420;
  let [x, y] = [entre(rng, 24, 44), 34];
  let elan: [number, number] | null = null; // où et quand le trait a commencé
  let frotte = 0;
  return {
    mot: dit('Craquez l’allumette !', 'Strike the match!'),
    fin: 'perdu',
    guide: () => [[34, 74], [124, 74]],
    geste(g, a, b, t) {
      if (g === 'haut') return void (elan = null);
      [x, y] = [a, b];
      const dessus = b > 56 && b < 96 && a > 22 && a < 138;
      if (!dessus) return void (elan = null);
      if (!elan || t - elan[1] > VITE) elan = [a, t];
      if (Math.abs(a - elan[0]) > 6 && ++frotte % 2) emet('gratte');
      if (Math.abs(a - elan[0]) < LONG) return;
      emet('embrase');
      return 'gagne';
    },
    dessine(c, t, u, issue) {
      const oui = issue === 'gagne';
      poseDecor(c, 'atelier', amb);
      ombreSol(c, 160, 204, 96, 0.5);
      pose(c, O.boiteAllumettes(), 164, 146);
      const [a, b] = [x * 2, y * 2 - (oui ? doux(u / 260) * 34 : 0)];
      if (elan && !issue) for (let k = 0; k < 7; k++) px(c, k % 2 ? '#ffd86a' : '#ff8a2a', a - 14 + ((k * 13 + t) % 28), b - 2 - ((k * 11 + t / 2) % 16), 2, 2);
      pose(c, O.allumette(issue === 'perdu' ? 'cassee' : oui && u > 240 ? 'brule' : 'neuve'), a + 25 + (issue === 'perdu' ? secoue(u) : 0), b - 22);
      if (!oui) return px(c, 'rgba(10,8,30,.4)', 0, 0, LP, HP);
      const h = Math.round(40 * rebond(u / 150));
      lueur(c, a, b - 14, 110, '#ffb04a', 0.5);
      if (h > 0) c.drawImage(O.poseFlamme(amb), a - 15, b - h + 2, 30, h);
      gerbe(c, a, b - 10, u, 18);
    },
  };
};

const tirArc: Fabrique = (rng, d, dur) => {
  const VOL = 170;
  const TOL = dur ? 12 : 14;
  const [w, phase] = [(2 * Math.PI) / (d * 0.82), rng() * 6.28];
  const haut = (t: number) => 54 + 32 * Math.sin(w * t + phase);
  const YF = 56;
  let tir = -1;
  return {
    mot: dit('Visez !', 'Take aim!'),
    fin: 'perdu',
    geste(g, _x, _y, t) {
      if (g !== 'bas' || tir >= 0) return;
      tir = t;
      emet('decoche');
    },
    pas(t) {
      if (tir < 0 || t < tir + VOL) return;
      return [Math.abs(haut(tir + VOL) - YF) <= TOL ? 'gagne' : 'perdu', tir + VOL];
    },
    echo: (v) => (tir < 0 ? [] : [[0, v === 'gagne' ? 'plante' : 'lance']]),
    dessine(c, t, u, issue) {
      poseDecor(c, 'foret/jour', amb);
      const X = 274;
      const y = haut(t) * 2;
      // la cible coulisse sur sa corde
      px(c, ENCRE, X - 3, 0, 6, HP);
      for (let j = 0; j < HP; j++) px(c, (j + 1) % 6 < 3 ? '#d4ae74' : '#8a6238', X - 2, j, 4);
      pose(c, O.cible(), X + (issue === 'gagne' ? secoue(u) : 0), y);
      const parti = tir >= 0;
      pose(c, O.arc(!parti), 48 + (parti && t - tir < 120 ? 4 : 0), YF * 2);
      const v = parti ? Math.min(1, (t - tir) / VOL) : 0;
      const pique = issue === 'gagne';
      const xf = pique ? X - 38 : 58 + v * (X - 96) + (issue === 'perdu' && parti ? u * 0.9 : 0);
      if (parti && !pique) for (let k = 0; k < 6; k++) px(c, k % 2 ? '#ffffff' : '#c8f0ff', xf - 48 - k * 11, YF * 2 - 1 + ((k * 5) % 5) - 2, 8, 1);
      pose(c, O.flechette(), xf, pique ? YF * 2 + Math.sin(u / 14) * 2 * Math.max(0, 1 - u / 220) : YF * 2);
      gerbe(c, X - 6, YF * 2, pique ? u : -1);
    },
  };
};

const balance: Fabrique = (rng, _d, dur) => {
  const [a, b] = [1 + Math.floor(rng() * (dur ? 5 : 4)), 1 + Math.floor(rng() * (dur ? 4 : 3))];
  const somme = a + b;
  // à l'équilibre (0), ou un plateau de droite plus lourd (1), plus léger (−1)
  const sens = [0, 0, 1, -1][Math.floor(rng() * 4)];
  const choix = shuffle(rng, [somme, somme + 1, sens || (somme > 2 && rng() < 0.6) ? somme - 1 : somme + 2]);
  const bon = choix.indexOf(somme + sens);
  const col = [54, 160, 266];
  let choisi = -1;
  return {
    mot: sens ? (sens > 0 ? dit('Plus lourd à droite !', 'Heavier on the right!') : dit('Plus léger à droite !', 'Lighter on the right!')) : dit('Équilibrez !', 'Balance it!'),
    fin: 'perdu',
    geste(g, x, y) {
      if (g !== 'bas' || y < 68) return;
      choisi = borne(Math.floor((x / L) * 3), 0, 2);
      emet('choisit');
      return choisi === bon ? 'gagne' : 'perdu';
    },
    echo: () => (choisi < 0 ? [] : [[190, 'poids']]),
    dessine(c, _t, u, issue) {
      poseDecor(c, 'velours', amb);
      // le poids vole jusqu'au plateau, puis le fléau s'ajuste
      const vol = choisi >= 0 ? doux(u / 190) : 0;
      const juste = choisi < 0 ? 15 : Math.sign(somme - choix[choisi]) * (issue === 'gagne' ? 10 : 15);
      const bascule = choisi >= 0 ? rebond((u - 190) / 190) : 0;
      const pente = Math.round(15 + (juste - 15) * bascule + (choisi < 0 ? Math.sin(amb / 300) * 1.4 : 0));
      ombreSol(c, 160, 132, 40, 0.5);
      pose(c, O.pied(), 160, 70);
      pose(c, O.fleau(pente), 160, 24);
      const [yg, yd] = [24 + pente, 24 - pente];
      for (const [x, y] of [[68, yg], [252, yd]]) pose(c, O.plateau(), x, y + 30);
      pose(c, O.poids(a), 47, yg + 20);
      pose(c, O.poids(b), 90, yg + 20);
      for (const [i, v] of choix.entries()) {
        const e = u >= 0 && i === bon ? 'bon' : i === choisi && u >= 0 ? 'faux' : 'neutre';
        const va = i === choisi ? vol : 0;
        if (!va) {
          px(c, 'rgba(6,4,20,.45)', col[i] - 30, 188, 66, 12);
          ombreSol(c, col[i], 190, 26, 0.5);
        }
        pose(c, O.poids(v, e), col[i] + (252 - col[i]) * va, 164 + (yd + 20 - 164) * va - Math.sin(va * Math.PI) * 24);
      }
      gerbe(c, 252, 40, issue === 'gagne' ? u - 190 : -1);
    },
  };
};

const anneau: Fabrique = (rng, _d, dur) => {
  // l'écart où le cuivre touche le bord de l'anneau, tel qu'il est dessiné
  const TOL = 9.5;
  const FIN = 144;
  const X = [14, 47, 80, 113, 146];
  const sens = rng() < 0.5 ? 1 : -1;
  const Y = X.map((_, i) => 50 + sens * (i % 2 ? 1 : -1) * entre(rng, 6, dur ? 17 : 12));
  /** Hauteur du fil : il ondule en douceur d'un point à l'autre */
  const fil = (x: number) => {
    const k = borne(Math.floor((x - 14) / 33), 0, 3);
    return Y[k] + (Y[k + 1] - Y[k]) * doux((x - X[k]) / 33);
  };
  let [x, y] = [14, Y[0]];
  let tenu: [number, number] | null = null; // d'où on le tient, par l'anneau ou par le manche
  let dernierSon = 14;
  return {
    mot: dit('Sans toucher le fil !', 'Don’t touch the wire!'),
    fin: 'perdu',
    guide: () => Array.from({ length: 23 }, (_, i): [number, number] => [14 + i * 6, fil(14 + i * 6)]),
    geste(g, a, b) {
      if (g === 'haut') return void (tenu = null);
      if (g === 'bas') tenu = pres(a, b, x, y, 18) || pres(a, b, x, y + 20, 14) ? [a - x, b - y] : null;
      if (!tenu) return;
      const [x0, y0] = [x, y];
      [x, y] = [borne(a - tenu[0], 10, 150), b - tenu[1]];
      // tout le trajet compte, pas seulement son arrivée
      const n = Math.ceil(Math.hypot(x - x0, y - y0) / 2);
      for (let k = 1; k <= n; k++) {
        const [p, q] = [x0 + ((x - x0) * k) / n, y0 + ((y - y0) * k) / n];
        if (Math.abs(q - fil(p)) > TOL) {
          [x, y] = [p, fil(p) + Math.sign(q - fil(p)) * TOL]; // arrêté net, au contact
          return 'perdu';
        }
        if (p >= FIN) {
          emet('tinte');
          return 'gagne';
        }
      }
      if (x > dernierSon + 9) {
        dernierSon = x;
        emet('fil', 1 + (x / L) * 0.7);
      }
    },
    echo: (v) => (v === 'perdu' ? [[0, 'decharge']] : []),
    dessine(c, _t, u, issue) {
      poseDecor(c, 'machine', amb);
      const zap = issue === 'perdu' && u < 260 && Math.floor(u / 30) % 2 === 0;
      const [a, b] = [x * 2, y * 2 + (issue === 'perdu' ? secoue(u) : 0)];
      pose(c, O.anneauFil(false), a, b + 12);
      // le fil de cuivre
      for (const [e, teinte] of [[11, ENCRE], [9, '#6b2c26'], [7, zap ? '#7fe8e0' : '#cf7540'], [3, zap ? '#ffffff' : '#ffe0a8']] as const)
        for (let p = 8; p <= 312; p++) px(c, teinte, p, fil(p / 2) * 2 - e / 2 - (e === 3 ? 1 : 0), 1, e);
      for (const [p, R] of [[10, '#86c05a'], [310, issue === 'gagne' ? '#fbd35a' : '#d94a42']] as const) {
        const yy = fil(p / 2) * 2;
        boule(c, ENCRE, p, yy, 12);
        boule(c, R, p, yy, 10);
        boule(c, '#ffffff66', p - 3, yy - 4, 3);
      }
      pose(c, O.anneauFil(true), a, b + 12);
      if (!tenu && !issue && x < 20) for (let k = 0; k < 3; k++) { const v = a + 30 + k * 12 + ((amb / 40) % 12); for (const m of [-1, 1]) for (let e = 0; e < 6; e++) px(c, '#fff8e0', v - e, b + m * e, 2, 2); }
      if (zap)
        for (let k = 0; k < 7; k++) {
          let [p, q] = [a, fil(x) * 2];
          for (let j = 0; j < 5; j++) {
            p += Math.cos(k * 0.9) * 9 + Math.sin(j * 7 + k * 3 + u) * 5;
            q += Math.sin(k * 0.9) * 9 + Math.cos(j * 5 + k * 2 + u) * 5;
            px(c, j % 2 ? '#ffffff' : '#7fe8e0', p, q, 5, 3);
          }
        }
      gerbe(c, 306, b, issue === 'gagne' ? u : -1);
    },
  };
};

const bouleNeige: Fabrique = (_rng, _d, dur) => {
  const BUT = dur ? 8 : 6;
  let tenu = false;
  let x = 80;
  let bord = 80; // dernier point de rebroussement
  let sens = 0;
  let coups = 0;
  let dernier = -999;
  return {
    mot: dit('Secouez !', 'Shake it!'),
    fin: 'perdu',
    guide: () => [80, 100, 60, 100, 60, 100, 60, 100, 60, 100, 60].map((a): [number, number] => [a, 55]),
    geste(g, a, _b, t) {
      if (g === 'haut') return void (tenu = false);
      if (g === 'bas') {
        tenu = true;
        bord = a;
        sens = 0;
      }
      if (!tenu) return;
      x = a;
      const e = a - bord;
      if (sens && Math.sign(e) === sens) return void (bord = a); // on continue du même côté
      if (Math.abs(e) < 12) return;
      sens = Math.sign(e);
      bord = a;
      dernier = t;
      emet('secoue', 1 + coups * 0.09);
      if (++coups >= BUT) return 'gagne';
    },
    echo: (v) => (v === 'gagne' ? [[60, 'tinte']] : []),
    dessine(c, t, u, issue) {
      poseDecor(c, 'atelier', amb);
      const dx = issue ? (x - 80) * 0.7 * Math.max(0, 1 - u / 140) : tenu ? borne((x - 80) * 0.7, -30, 30) : 0;
      const [a, b] = [160 + dx * 2, 82 - Math.abs(dx) * 0.2];
      ombreSol(c, a, 190, 56, 0.5);
      pose(c, O.globe(), a, b + 21);
      pose(c, O.globeDedans(), a, b);
      // la neige : elle retombe seule, et tourbillonne quand on secoue
      const force = issue === 'gagne' ? 1 : (coups / BUT) * Math.max(0.35, 1 - (t - dernier) / 900);
      const n = Math.round(14 + force * 90);
      for (let i = 0; i < n; i++) {
        const r = 52 * Math.sqrt(((i * 61) % 97) / 97);
        const th = i * 2.4 + (amb / 1000) * force * (3 + (i % 4));
        const [p, q] = [Math.cos(th) * r + Math.sin(amb / 200 + i) * 2, Math.sin(th) * r * (0.35 + force * 0.65) + (1 - force) * ((((amb / 26 + i * 17) % 90) - 45) * 0.9)];
        if (Math.hypot(p, q) < 54) px(c, i % 3 ? '#ffffff' : '#d4e8f0', a + p, b + q, i % 4 ? 2 : 3, i % 4 ? 2 : 3);
      }
      pose(c, O.globeVerre(), a, b);
      if (!issue && !coups) for (const m of [-1, 1]) for (let k = 0; k < 3; k++) { const v = 84 + k * 11 + ((amb / 40) % 11); for (const s of [-1, 1]) for (let e = 0; e < 6; e++) px(c, '#fff8e0', 160 + m * (v - e), 84 + s * e, 2, 2); }
      gerbe(c, a, b, issue === 'gagne' ? u : -1, 22);
    },
  };
};

const TABLEAUX = ['iles/jour', 'moulins/jour', 'citadelle/soir', 'aube/jour'];
const puzzle: Fabrique = (rng, _d, dur) => {
  const TOL = dur ? 8 : 10;
  const image = pick(rng, TABLEAUX);
  const gauche = rng() < 0.5;
  const [tx, ty] = [gauche ? entre(rng, 36, 60) : entre(rng, 100, 122), entre(rng, 32, 74)];
  let [x, y] = [gauche ? entre(rng, 116, 132) : entre(rng, 28, 44), ty > 53 ? 30 : 78];
  const [x0, y0] = [x, y];
  let prise: [number, number] | null = null;
  let piece: HTMLCanvasElement | null = null;
  return {
    mot: dit('Complétez !', 'Complete it!'),
    fin: 'perdu',
    guide: () => [[x0, y0], [tx, ty]],
    geste(g, a, b) {
      if (g === 'haut') return void (prise = null);
      if (g === 'bas') {
        prise = pres(a, b, x, y, 25) ? [a - x, b - y] : null;
        if (prise) emet('choisit');
      }
      if (!prise) return;
      [x, y] = [borne(a - prise[0], 8, L - 8), borne(b - prise[1], 8, H - 8)];
      if (!pres(x, y, tx, ty, TOL)) return;
      [x, y] = [tx, ty];
      emet('emboite');
      return 'gagne';
    },
    dessine(c, _t, u, issue) {
      const fond = decor(image).fond;
      c.drawImage(fond, 0, 0);
      const [a, b] = [Math.round(tx * 2), Math.round(ty * 2)];
      // le trou, creusé dans l'image
      const coin = O.pochoir();
      if (!piece) {
        piece = document.createElement('canvas');
        piece.width = piece.height = 92;
        const p = piece.getContext('2d')!;
        p.drawImage(coin, 0, 0);
        p.globalCompositeOperation = 'source-in';
        p.drawImage(fond, -(a - 46), -(b - 46));
      }
      if (issue !== 'gagne') {
        c.drawImage(O.trou(), a - 47, b - 47);
      }
      c.drawImage(O.passePartout(), 0, 0);
      const [p, q] = [Math.round(x * 2) + (issue === 'perdu' ? secoue(u) : 0), Math.round(y * 2)];
      const leve = issue === 'gagne' ? Math.round(6 * (1 - rebond(u / 130))) : prise ? 6 : 4 + Math.round(Math.sin(amb / 260) * 1.5);
      if (issue !== 'gagne' || u < 160) c.drawImage(O.ombrePiece(), p - 47 + leve, q - 47 + leve);
      c.drawImage(piece, p - 46, q - 46 - leve);
      if (issue !== 'gagne' || u < 220) c.drawImage(O.lisere(), p - 47, q - 47 - leve);
      gerbe(c, a, b, issue === 'gagne' ? u : -1, 20);
    },
  };
};

/** Qui l'on peut demander : des silhouettes qu'on ne confond pas d'un coup d'œil */
const BETES: [Look['compagnon'], string][] = [
  ['renard', dit('le renard', 'the fox')], ['chat', dit('le chat', 'the cat')], ['ours', dit('l’ours', 'the bear')],
  ['lapin', dit('le lapin', 'the rabbit')], ['loup', dit('le loup', 'the wolf')], ['raton', dit('le raton', 'the raccoon')],
  ['dragon', dit('le dragon', 'the dragon')], ['faon', dit('le cerf', 'the stag')], ['tigre', dit('le tigre', 'the tiger')],
];
const quiEst: Fabrique = (rng, _d, dur) => {
  const [cols, ligs] = [dur ? 3 : 2, 2];
  const n = cols * ligs;
  const betes = shuffle(rng, BETES).slice(0, n);
  const bon = Math.floor(rng() * n);
  const place = (i: number) => [((i % cols) + 0.5) * (LP / cols), i < cols ? 98 : 202] as const;
  let choisi = -1;
  return {
    mot: dit(`Trouvez ${betes[bon][1]} !`, `Find ${betes[bon][1]}!`),
    fin: 'perdu',
    geste(g, x, y) {
      if (g !== 'bas') return;
      choisi = borne(Math.floor((x / L) * cols), 0, cols - 1) + (y > H / 2 ? cols : 0);
      emet('hop');
      return choisi === bon ? 'gagne' : 'perdu';
    },
    dessine(c, _t, u, issue) {
      poseDecor(c, 'aube/jour', amb);
      px(c, 'rgba(24,16,40,.3)', 0, 0, LP, HP);
      for (const [i, [nom]] of betes.entries()) {
        const [x, y] = place(i);
        const juste = !!issue && i === bon;
        if (juste) lueur(c, x, y - 34, 62, '#fff3b4', 0.7);
        // l'estrade
        px(c, ENCRE, x - 47, y - 4, 94, 14);
        px(c, juste ? '#519a4c' : i === choisi ? '#a82c35' : '#965730', x - 45, y - 2, 90, 10);
        px(c, juste ? '#c8e68a' : i === choisi ? '#f17c5c' : '#dea763', x - 45, y - 2, 90, 2);
        const saute = juste ? Math.abs(Math.sin(u / 90)) * 11 : 0;
        const regard = juste ? 'rit' : i === choisi ? 'serre' : Math.floor(amb / 160 + i * 7) % 19 === 0 ? 'ferme' : 'ouvert';
        const s = planche({ type: 'pose', tete: 1, regard, queue: Math.floor(amb / 85 + i * 5) % BATTEMENT, souffle: Math.round((1 - Math.cos(amb / 400 + i)) * 2) / 4, oreille: Math.floor(amb / 140 + i * 5) % 23 < 2 }, { ...LOOK_DEFAUT, compagnon: nom, tenue: 'aucune' });
        ombreSol(c, x, y, 28, 0.4);
        c.drawImage(s, Math.round(x - AXE - RECUL + (i === choisi && !juste ? secoue(u) : 0)), Math.round(y - 79 - saute));
      }
      if (issue === 'gagne') gerbe(c, place(bon)[0], place(bon)[1] - 40, u);
    },
  };
};

const fraises: Fabrique = (rng, _d, dur) => {
  const [n, mures] = dur ? [9, 4] : [7, 3];
  const cases = shuffle(rng, Array.from({ length: 10 }, (_, i) => i)).slice(0, n);
  const rouges = rng() < 0.55;
  const f = cases.map((k, i) => ({
    x: 17 + (k % 5) * 31.5 + entre(rng, -4, 4), y: 44 + Math.floor(k / 5) * 40 + entre(rng, -6, 6), mure: i < mures === rouges, prise: -1,
  }));
  let faux = -1;
  return {
    mot: rouges ? dit('Seulement les rouges !', 'Red ones only!') : dit('Seulement les vertes !', 'Green ones only!'),
    fin: 'perdu',
    etape: () => f.filter((k) => k.prise >= 0).length,
    geste(g, x, y, t) {
      if (g !== 'bas') return;
      let i = -1;
      let m = 17;
      f.forEach((k, j) => {
        const e = Math.hypot(x - k.x, y - k.y);
        if (k.prise < 0 && e < m) [i, m] = [j, e];
      });
      if (i < 0) return;
      if (f[i].mure !== rouges) {
        faux = i;
        return 'perdu';
      }
      f[i].prise = t;
      const pris = f.filter((k) => k.prise >= 0).length;
      emet('cueille', 1 + pris * 0.14);
      if (pris === mures) return 'gagne';
    },
    echo: (v) => (v === 'perdu' && faux >= 0 ? [[0, 'pfff']] : []),
    dessine(c, t, u, issue) {
      poseDecor(c, 'moulins/jour', amb);
      c.drawImage(O.buisson(), 0, 20);
      const tt = t + Math.max(0, u);
      for (const [i, k] of f.entries()) {
        let [x, y] = [k.x * 2 + (i === faux ? secoue(u) : 0), k.y * 2 + Math.sin(amb / 400 + i * 2) * 1.4];
        if (k.prise >= 0) {
          // cueillie, elle saute hors du buisson et retombe
          const v = (tt - k.prise) / 1000;
          if (v > 0.7) continue;
          [x, y] = [x + (i % 2 ? 40 : -40) * v, y - 190 * v + 640 * v * v];
        } else px(c, 'rgba(6,22,24,.45)', x - 13, y - 8, 32, 28);
        if (issue === 'perdu' && k.mure === rouges && k.prise < 0) lueur(c, x, y, 30, '#fff3b4', 0.6);
        pose(c, O.fraise(k.mure), x, y);
        if (i === faux) lueur(c, x, y, 28, '#ff5a4a', 0.5);
        if (k.prise >= 0 && tt - k.prise < 200) for (let j = 0; j < 6; j++) px(c, j % 2 ? '#86c05a' : '#2f7346', k.x * 2 + Math.cos(j) * (tt - k.prise) / 7, k.y * 2 + Math.sin(j) * (tt - k.prise) / 9, 4, 3);
      }
      if (issue === 'gagne') gerbe(c, 160, 100, u, 22);
    },
  };
};

const lanternes: Fabrique = (rng, d) => {
  const X = [28, 63, 97, 132];
  const TONS = [1, 1.26, 1.498, 2];
  const suite = [Math.floor(rng() * 4)];
  while (suite.length < 3) {
    const k = Math.floor(rng() * 4);
    if (k !== suite[suite.length - 1]) suite.push(k);
  }
  const [t0, pas1] = [d * 0.04, d * 0.13];
  const fini = t0 + 3 * pas1;
  let fait = 0;
  let touche = { k: -1, t: -999 };
  return {
    mot: dit('Répétez !', 'Repeat after me!'),
    fin: 'perdu',
    calme: true,
    etape: () => fait,
    continu: (() => {
      // chaque lanterne a sa note : la suite s'entend autant qu'elle se voit
      let dit1 = -1;
      return (t: number): [BruitJeu, number] | null => {
        const k = Math.floor((t - t0) / pas1);
        if (k < 0 || k > 2 || k === dit1) return null;
        dit1 = k;
        return ['lanterne', TONS[suite[k]]];
      };
    })(),
    geste(g, x, _y, t) {
      if (g !== 'bas' || t < fini) return;
      const k = X.reduce((m, a, i) => (Math.abs(a - x) < Math.abs(X[m] - x) ? i : m), 0);
      touche = { k, t };
      emet('lanterne', TONS[k]);
      if (k !== suite[fait]) return 'perdu';
      if (++fait === 3) return 'gagne';
    },
    dessine(c, t, u, issue) {
      poseDecor(c, 'lac/nuit', amb);
      const montre = Math.floor((t - t0) / pas1);
      const eclat = ((t - t0) / pas1) % 1;
      for (let x = 0; x < LP; x++) {
        const y = 20 + Math.sin((x / LP) * Math.PI) * 16;
        px(c, ENCRE, x, y - 1, 1, 4);
        px(c, x % 5 < 3 ? '#b58a52' : '#8a6238', x, y, 1, 2);
      }
      for (const [i, a] of X.entries()) {
        const x = a * 2;
        const y = 20 + Math.sin((x / LP) * Math.PI) * 16 + 42;
        const demo = !issue && montre >= 0 && montre < 3 && suite[montre] === i && eclat < 0.78;
        const tapee = touche.k === i && t + Math.max(0, u) - touche.t < 220;
        const oui = issue === 'gagne' ? Math.floor(u / 70 + i) % 4 < 3 : issue === 'perdu' ? i === suite[fait] && Math.floor(u / 90) % 2 === 0 : demo || tapee;
        const balance = Math.sin(amb / 420 + i * 1.3) * 2 + (tapee ? Math.sin((t - touche.t + Math.max(0, u)) / 26) * 4 : 0) + (issue === 'perdu' && touche.k === i ? secoue(u) : 0);
        if (oui) {
          lueur(c, x + balance, y, 62, ['#f17c5c', '#fbd35a', '#c8e68a', '#7fc0e8'][i], 0.7);
          for (let j = 0; j < 12; j++) px(c, ['#f17c5c', '#fbd35a', '#c8e68a', '#7fc0e8'][i], x - 12 + ((j * 7 + Math.floor(amb / 120) * 3) % 24), 128 + j * 4, 5, 1);
        }
        pose(c, O.lanterne(i, oui), x + balance, y);
      }
      // où l'on en est : trois points
      for (let k = 0; k < 3; k++) {
        const plein = k < fait || (!issue && k <= montre && montre < 3 && t < fini);
        boule(c, ENCRE, 136 + k * 24, 196, 8);
        boule(c, issue === 'perdu' && k === fait ? '#d94a42' : k < fait ? '#86c05a' : plein ? '#fbd35a' : '#33394e', 136 + k * 24, 196, 6);
      }
      gerbe(c, 160, 80, issue === 'gagne' ? u : -1, 22);
    },
  };
};

const vol: Fabrique = (rng, d, dur) => {
  const V = 120 / d; // unités par ms, en montée comme en descente
  const TROU = dur ? 15 : 18;
  const X = 84;
  const DEFILE = 0.14;
  const portes = [
    { t: d * 0.5, c: 52 + (rng() < 0.5 ? -1 : 1) * entre(rng, 8, 20) },
    { t: d * 0.94, c: 0 },
  ];
  portes[1].c = 104 - portes[0].c + entre(rng, -4, 4);
  // un tracé en lignes droites : d'où l'on part, quand, et dans quel sens
  let [y0, tt0, sens] = [50, 0, 1];
  const ou = (t: number) => borne(y0 + sens * V * Math.max(0, t - tt0), 14, 96);
  let passees = 0;
  let arret = -1;
  return {
    mot: dit('Maintenez pour voler !', 'Hold to fly!'),
    fin: 'gagne',
    geste(g, _x, _y, t) {
      if (g === 'bouge') return;
      [y0, tt0, sens] = [ou(t), t, g === 'bas' ? -1 : 1];
      if (g === 'bas') emet('plane', 1.5);
    },
    pas(t) {
      while (passees < 2 && t >= portes[passees].t) {
        const p = portes[passees++];
        if (Math.abs(ou(p.t) - p.c) > TROU) return ['perdu', p.t];
        if (passees === 2) return ['gagne', p.t];
        emet('franchit');
      }
    },
    continu: (t) => ['plane', sens < 0 ? 1.3 : 0.8 + (ou(t) > 90 ? -0.2 : 0)],
    echo: (v) => (v === 'gagne' ? [[0, 'franchit'], [90, 'tinte']] : [[0, 'fracas']]),
    dessine(c, t, u, issue) {
      if (issue === 'perdu' && arret < 0) arret = amb;
      const course = (arret < 0 ? amb : arret) * DEFILE;
      poseDecor(c, 'iles/jour', amb, course);
      const tt = t + (issue === 'perdu' ? 0 : Math.max(0, u));
      for (const p of portes) {
        const x = X + 6 + (p.t - tt) * DEFILE * 1.7;
        if (x > 350 || x < -30) continue;
        const [h, b] = [Math.round((p.c - TROU) * 2 - 14), Math.round((p.c + TROU) * 2 + 14)];
        if (h > 4) c.drawImage(O.colonne(h, true), Math.round(x - 22), 0);
        c.drawImage(O.colonne(HP - b + 4, false), Math.round(x - 22), b);
      }
      const y = ou(t) * 2 + (issue === 'perdu' ? (u / 20) ** 2 * 0.5 : issue ? -u / 9 : 0);
      const x = X + (issue === 'gagne' ? (u / 24) ** 2 * 0.5 : issue ? -Math.min(24, u / 8) : 0);
      for (let k = 1; k < 7; k++) px(c, 'rgba(255,255,255,.75)', x - 26 - k * 11, y + 4 + Math.sin(k + amb / 90) * 2 - sens * k * 1.4, 7 - k / 2, 2);
      if (issue === 'perdu') {
        c.save();
        c.translate(Math.round(x), Math.round(Math.min(PIED - 6, y)));
        c.rotate(Math.min(1.5, u / 180));
        c.drawImage(O.avion(0), -31, -23);
        c.restore();
        poussiere(c, X + 20, y, u, 20, '#ece4f0');
      } else pose(c, O.avion(issue ? 1 : sens < 0 ? 1 : -1), x, y);
      gerbe(c, X, y, issue === 'gagne' ? u : -1);
    },
  };
};

export const SUITE: Fabrique[] = [allumette, tirArc, balance, anneau, bouleNeige, puzzle, quiEst, fraises, lanternes, vol];
