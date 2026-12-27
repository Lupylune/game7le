/**
 * Un bruit par matière : chaque épreuve sonne comme ce qu'on y touche — la terre
 * qu'on creuse, la craie sur l'ardoise, la pièce qu'on pose sur l'échiquier.
 *
 * Deux règles. Ces bruits s'entendent des centaines de fois par run : ils
 * restent brefs et bas, et leur hauteur varie un peu à chaque fois. Et ils
 * décrivent le geste, jamais sa justesse : une bonne et une mauvaise réponse
 * sonnent pareil. Seule exception, la mine du démineur, qui se voit déjà.
 */
import { frappe, sonne } from './synthe';

type Recette = (c: BaseAudioContext, s: AudioNode, t: number) => void;

const varie = (ampleur = 0.1) => 1 - ampleur + Math.random() * 2 * ampleur;

/** Une poignée de grains épars : miettes de terre, gravats, poussière. */
function grains(c: BaseAudioContext, s: AudioNode, t: number, n: number, etale: number, f: number, vol: number) {
  for (let k = 0; k < n; k++) {
    const d = etale * ((k + Math.random()) / n);
    frappe(c, s, t + d, { type: 'bandpass', f: f * varie(0.45), q: 3, duree: 0.02, vol: vol * (1 - (0.6 * k) / n) });
  }
}

/** Un objet dur qu'on tape : un claquement et deux partiels qui s'éteignent. */
function choc(c: BaseAudioContext, s: AudioNode, t: number, f: number, partiel: number, vol: number, fin: number) {
  sonne(c, s, { onde: 'sine', f, t, duree: 0.008, vol, attaque: 0.001, fin });
  sonne(c, s, { onde: 'sine', f: f * partiel, t, duree: 0.005, vol: vol * 0.45, attaque: 0.001, fin: fin * 0.6 });
}

function volee(c: BaseAudioContext, s: AudioNode, t: number, n: number) {
  for (let k = 0; k < n; k++) choc(c, s, t + k * 0.09, 500 * varie(0.06), 2.6, 0.045, 0.012);
}

export const BRUITS_JEU = {
  /* Démineur : la pelle entre, soulève, les miettes retombent */
  creuse: (c, s, t) => {
    const v = varie(0.14);
    sonne(c, s, { onde: 'sine', f: 125 * v, vers: 62 * v, t, duree: 0.05, vol: 0.13, attaque: 0.003 });
    frappe(c, s, t, { type: 'bandpass', f: 1300 * v, vers: 420 * v, duree: 0.12, vol: 0.34, attaque: 0.012 });
    grains(c, s, t + 0.07, 6, 0.13, 1100, 0.22);
  },
  tasse: (c, s, t) => {
    const v = varie();
    sonne(c, s, { onde: 'sine', f: 105 * v, vers: 70, t, duree: 0.03, vol: 0.07, attaque: 0.002 });
    frappe(c, s, t, { type: 'lowpass', f: 700 * v, duree: 0.05, vol: 0.12 });
  },
  drapeau: (c, s, t) => {
    const v = varie();
    choc(c, s, t, 340 * v, 2.3, 0.08, 0.014); // le piquet
    for (const d of [0.05, 0.1]) frappe(c, s, t + d, { type: 'bandpass', f: 900 * v, vers: 500, duree: 0.045, vol: 0.16, attaque: 0.012 }); // la toile
  },
  explosion: (c, s, t) => {
    sonne(c, s, { onde: 'sine', f: 120, vers: 34, t, duree: 0.42, vol: 0.34, attaque: 0.003, fin: 0.08 });
    frappe(c, s, t, { type: 'lowpass', f: 2600, vers: 110, duree: 0.65, vol: 0.45 });
    grains(c, s, t + 0.18, 14, 0.6, 900, 0.25);
  },

  /* Le Mot : des tuiles de bois sur leur présentoir */
  bois: (c, s, t) => {
    const v = varie();
    choc(c, s, t, 560 * v, 2.6, 0.055, 0.012);
    frappe(c, s, t, { type: 'bandpass', f: 1500 * v, duree: 0.012, vol: 0.03 });
  },
  boisRetire: (c, s, t) => {
    const v = varie();
    frappe(c, s, t, { type: 'bandpass', f: 700 * v, vers: 1300 * v, q: 2, duree: 0.045, vol: 0.12, attaque: 0.02 });
    choc(c, s, t + 0.035, 420 * v, 2.6, 0.03, 0.01);
  },
  // la rangée se retourne case après case, au rythme de l'animation (90 ms)
  rangee: (c, s, t) => volee(c, s, t, 5),
  rangee8: (c, s, t) => volee(c, s, t, 8),

  /* Mini Croisés : un crayon sur du papier, une gomme */
  crayon: (c, s, t) => {
    const v = varie();
    frappe(c, s, t, { type: 'bandpass', f: 3300 * v, vers: 2500 * v, q: 1.6, duree: 0.045, vol: 0.15, attaque: 0.01 });
    frappe(c, s, t + 0.055, { type: 'bandpass', f: 2600 * v, vers: 3700 * v, q: 1.6, duree: 0.055, vol: 0.13, attaque: 0.014 });
  },
  gomme: (c, s, t) => {
    for (let k = 0; k < 3; k++)
      frappe(c, s, t + k * 0.05, { type: 'bandpass', f: (k % 2 ? 1250 : 950) * varie(), q: 1.5, duree: 0.05, vol: 0.17, attaque: 0.018 });
  },
  papier: (c, s, t) => frappe(c, s, t, { type: 'bandpass', f: 1700 * varie(), duree: 0.03, vol: 0.13, attaque: 0.004 }),

  /* Paire : une étoile qui tinte, une perle qui tombe dans l'eau */
  etoile: (c, s, t) => {
    const v = varie(0.03);
    sonne(c, s, { onde: 'sine', f: 1319 * v, t, duree: 0.02, vol: 0.036, attaque: 0.002, fin: 0.05 });
    sonne(c, s, { onde: 'sine', f: 1976 * v, t: t + 0.05, duree: 0.02, vol: 0.03, attaque: 0.002, fin: 0.07 });
  },
  perle: (c, s, t) => {
    const v = varie(0.08);
    sonne(c, s, { onde: 'sine', f: 430 * v, vers: 1180 * v, t, duree: 0.06, vol: 0.07, attaque: 0.004, fin: 0.015 });
  },
  retire: (c, s, t) => sonne(c, s, { onde: 'sine', f: 520 * varie(), vers: 260, t, duree: 0.05, vol: 0.045, attaque: 0.006, fin: 0.015 }),

  /* Mini Sudoku : un burin sur la pierre */
  burin: (c, s, t) => {
    const v = varie();
    choc(c, s, t, 1750 * v, 1.52, 0.04, 0.016);
    frappe(c, s, t, { type: 'highpass', f: 3000, duree: 0.014, vol: 0.035 });
    grains(c, s, t + 0.03, 4, 0.08, 2400, 0.028);
  },
  pierre: (c, s, t) => {
    const v = varie();
    sonne(c, s, { onde: 'sine', f: 330 * v, vers: 220 * v, t, duree: 0.018, vol: 0.05, attaque: 0.001, fin: 0.01 });
    frappe(c, s, t, { type: 'bandpass', f: 950 * v, q: 2, duree: 0.025, vol: 0.045 });
  },

  /* Reines : une couronne d'or qu'on pose, un trait à la craie */
  couronne: (c, s, t) => {
    const v = varie(0.03);
    choc(c, s, t, 1568 * v, 1.51, 0.036, 0.075);
    sonne(c, s, { onde: 'sine', f: 4180 * v, t, duree: 0.004, vol: 0.012, attaque: 0.001, fin: 0.04 });
    sonne(c, s, { onde: 'sine', f: 240, vers: 150, t, duree: 0.025, vol: 0.05, attaque: 0.002, fin: 0.01 });
  },
  croix: (c, s, t) => {
    for (const d of [0, 0.06]) frappe(c, s, t + d, { type: 'bandpass', f: (d ? 1900 : 2400) * varie(), q: 2, duree: 0.045, vol: 0.16, attaque: 0.01 });
  },

  /* Nonogramme : des carreaux de céramique qu'on scelle un à un */
  carreau: (c, s, t) => {
    const v = varie(0.07);
    choc(c, s, t, 930 * v, 2.37, 0.045, 0.01);
    frappe(c, s, t + 0.006, { type: 'lowpass', f: 900, duree: 0.03, vol: 0.045 });
  },

  /* Ratiole : la lame se pose, puis tranche */
  lame: (c, s, t) => choc(c, s, t, 2350 * varie(0.05), 1.47, 0.024, 0.035),
  coupe: (c, s, t) => {
    frappe(c, s, t, { type: 'bandpass', f: 1400, vers: 6000, q: 1.4, duree: 0.13, vol: 0.3, attaque: 0.05 });
    sonne(c, s, { onde: 'sine', f: 190, vers: 80, t: t + 0.1, duree: 0.05, vol: 0.13, attaque: 0.002 });
    choc(c, s, t + 0.1, 2100, 1.47, 0.025, 0.06);
  },

  /* Mélimélo : des cartes retournées, des bouchons qu'on enfonce */
  carte: (c, s, t) => {
    frappe(c, s, t, { type: 'bandpass', f: 1000, vers: 3000 * varie(), duree: 0.06, vol: 0.17, attaque: 0.025 });
    frappe(c, s, t + 0.06, { type: 'bandpass', f: 1500, duree: 0.018, vol: 0.12 });
  },
  bouchon: (c, s, t) =>
    sonne(c, s, { onde: 'sine', f: 330 * varie(), vers: 700, t, duree: 0.026, vol: 0.07, attaque: 0.002, fin: 0.009 }),

  /* Chromal : du verre */
  verre: (c, s, t) => {
    const v = varie(0.04);
    choc(c, s, t, 2093 * v, 2.76, 0.04, 0.09);
    frappe(c, s, t, { type: 'highpass', f: 4000, duree: 0.006, vol: 0.025 });
  },

  /* Tracé : la craie tape l'ardoise, puis crisse tant qu'on dessine */
  craiePose: (c, s, t) => {
    choc(c, s, t, 820 * varie(), 2.2, 0.04, 0.008);
    frappe(c, s, t, { type: 'bandpass', f: 2600, duree: 0.02, vol: 0.05 });
  },
  craie: (c, s, t) => frappe(c, s, t, { type: 'bandpass', f: 2700 * varie(0.18), q: 2.2, duree: 0.07, vol: 0.13, attaque: 0.02 }),

  /* Dactylo : une machine à écrire */
  machine: (c, s, t) => {
    const v = varie(0.08);
    frappe(c, s, t, { type: 'bandpass', f: 2900 * v, q: 1.5, duree: 0.011, vol: 0.075 });
    choc(c, s, t, 1180 * v, 1.9, 0.02, 0.007);
    sonne(c, s, { onde: 'sine', f: 175 * v, vers: 110, t, duree: 0.016, vol: 0.04, attaque: 0.001, fin: 0.01 });
  },
  barre: (c, s, t) => {
    const v = varie(0.08);
    frappe(c, s, t, { type: 'bandpass', f: 1100 * v, duree: 0.02, vol: 0.06 });
    sonne(c, s, { onde: 'sine', f: 140 * v, vers: 85, t, duree: 0.024, vol: 0.06, attaque: 0.001, fin: 0.012 });
  },

  /* Échecs : la figurine quitte sa case, son socle feutré retombe */
  souleve: (c, s, t) => frappe(c, s, t, { type: 'bandpass', f: 620 * varie(), vers: 1200, duree: 0.05, vol: 0.2, attaque: 0.02 }),
  pose: (c, s, t) => {
    const v = varie(0.07);
    sonne(c, s, { onde: 'sine', f: 225 * v, vers: 125 * v, t, duree: 0.03, vol: 0.13, attaque: 0.001, fin: 0.014 });
    choc(c, s, t, 710 * v, 2.4, 0.04, 0.012);
    frappe(c, s, t, { type: 'lowpass', f: 1400, duree: 0.02, vol: 0.06 });
  },

  /* Pokédle : une fiche qu'on tape, une autre qu'on glisse au tableau */
  bip: (c, s, t) => sonne(c, s, { onde: 'triangle', f: 700 * varie(0.06), t, duree: 0.012, vol: 0.045, attaque: 0.002, fin: 0.009 }),
  fiche: (c, s, t) => {
    frappe(c, s, t, { type: 'bandpass', f: 900, vers: 2600, duree: 0.09, vol: 0.16, attaque: 0.04 });
    for (const [k, f] of [523, 659, 784].entries())
      sonne(c, s, { onde: 'triangle', f, t: t + 0.08 + k * 0.045, duree: 0.02, vol: 0.05, attaque: 0.002, fin: 0.015 });
  },

  /* Atlas : une punaise dans la carte, le vent quand on tourne la tête */
  punaise: (c, s, t) => {
    choc(c, s, t, 480 * varie(), 3.1, 0.075, 0.014);
    frappe(c, s, t, { type: 'bandpass', f: 2200, duree: 0.025, vol: 0.05 });
  },
  vent: (c, s, t) => frappe(c, s, t, { type: 'bandpass', f: 420, vers: 800, duree: 0.22, vol: 0.17, attaque: 0.09 }),

  /* Tempo : une peau de tambour, étouffée. Un seul coup, à l'appui. */
  tambour: (c, s, t) => sonne(c, s, { onde: 'sine', f: 215, vers: 120, t, duree: 0.05, vol: 0.13, attaque: 0.002, fin: 0.02 }),

  /* Ricochet : le robot s'éveille, puis file et bute */
  robot: (c, s, t) => {
    sonne(c, s, { onde: 'carree', f: 520 * varie(0.04), t, duree: 0.03, vol: 0.035, fin: 0.01 });
    sonne(c, s, { onde: 'carree', f: 780 * varie(0.04), t: t + 0.05, duree: 0.03, vol: 0.035, fin: 0.01 });
  },
  file: (c, s, t) => {
    const v = varie(0.06);
    frappe(c, s, t, { type: 'bandpass', f: 600 * v, vers: 2100 * v, q: 1.6, duree: 0.16, vol: 0.18, attaque: 0.05 });
    sonne(c, s, { onde: 'carree', f: 150 * v, vers: 330 * v, t, duree: 0.13, vol: 0.026, fin: 0.01 });
    sonne(c, s, { onde: 'sine', f: 170, vers: 80, t: t + 0.15, duree: 0.035, vol: 0.11, attaque: 0.002, fin: 0.015 });
  },

  /* Rafale : un gong bref à chaque mot d'ordre, un claquement à chaque geste */
  gong: (c, s, t) => {
    choc(c, s, t, 392, 1.5, 0.07, 0.05);
    choc(c, s, t + 0.09, 587, 1.5, 0.055, 0.05);
  },
  tape: (c, s, t) => {
    const v = varie(0.06);
    choc(c, s, t, 640 * v, 2.2, 0.055, 0.012);
    frappe(c, s, t, { type: 'bandpass', f: 1800 * v, duree: 0.016, vol: 0.06 });
  },
} satisfies Record<string, Recette>;

export type BruitJeu = keyof typeof BRUITS_JEU;

/* ---------- Du geste au bruit ---------- */

type Son = BruitJeu | 'case' | null;
type Pointeur = { button: number };

/**
 * Bruit d'un geste de pointeur. L'écouteur passe en capture, avant l'épreuve :
 * la case lue est encore dans son état d'avant le geste.
 */
export function duGeste(jeu: string, geste: 'presse' | 'lache', el: Element, e: Pointeur): Son {
  if (geste === 'lache') return jeu === 'echecs' && el.closest('.chess-sq') ? 'pose' : jeu === 'ratiole' ? 'coupe' : null;

  // touches à l'écran : le même bruit qu'au clavier
  const cle = el.closest('.kb-key, .numpad button');
  if (cle) {
    const t = cle.textContent ?? '';
    return duTexte(jeu, t === '⌫' ? 'Backspace' : t.length > 1 ? 'Enter' : t);
  }
  if (el.closest('.btn')) return el.closest('.btn:disabled') ? null : el.closest('.atlas-guess-btn') ? 'punaise' : 'case';

  const cell = el.closest('.cell');
  switch (jeu) {
    case 'demineur': {
      if (!cell) return null;
      if (cell.classList.contains('open')) return 'tasse';
      const plante = e.button === 2 || cell.closest('[data-mode="flag"]');
      // avant le premier coup de pelle, seule la case de départ répond
      const depart = cell.parentElement?.querySelector('.ms-depart');
      if (depart && (depart !== cell || plante)) return null;
      return plante || (cell.querySelector('.sym') && !depart) ? 'drapeau' : 'creuse';
    }
    case 'croises':
      return cell && !cell.classList.contains('black') ? 'papier' : null;
    case 'sudoku':
      return cell ? 'pierre' : null;
    case 'paire': {
      if (!cell) return null;
      if (cell.classList.contains('given')) return 'pierre';
      return cell.querySelector('.star') ? 'perle' : cell.querySelector('.circle') ? 'retire' : 'etoile';
    }
    case 'reines': {
      const v = cell?.getAttribute('data-v');
      return v == null ? null : v === '0' ? 'couronne' : v === '2' ? 'croix' : 'retire';
    }
    case 'nonogramme':
      return cell ? (cell.matches('.fill, .x') ? 'retire' : e.button === 2 ? 'croix' : 'carreau') : null;
    case 'ratiole':
      return el.closest('.draw-svg') ? 'lame' : null;
    case 'trace':
      return el.closest('.draw-svg') ? 'craiePose' : null;
    case 'chromal':
      return el.closest('.chromal-grid button') ? 'verre' : null;
    case 'echecs': {
      const sq = el.closest('.chess-sq');
      if (!sq) return null;
      const choisie = sq.parentElement?.querySelector('.sel');
      if (choisie && choisie !== sq) return 'pose';
      return sq.querySelector('.chess-piece') ? 'souleve' : null;
    }
    case 'pokedle':
      return el.closest('.pokedle-sugg') ? 'fiche' : null;
    case 'atlas':
      return el.closest('.leaflet-control') ? 'case' : el.closest('.atlas-guess-map') ? 'punaise' : el.closest('.atlas-pano') ? 'vent' : null;
    case 'tempo':
      return el.closest('.tempo-scene') ? 'tambour' : null;
    case 'ricochet':
      return el.closest('.ric-coup') ? 'file' : el.closest('.ric-robot') ? 'robot' : null;
    case 'rafale':
      return el.closest('.raf-scene') ? 'tape' : null;
    default:
      return null;
  }
}

const FLECHES: Record<string, string> = { ArrowUp: 'haut', ArrowDown: 'bas', ArrowLeft: 'gauche', ArrowRight: 'droite' };

/** Bruit d'une touche, au clavier comme à l'écran. */
export function duTexte(jeu: string, touche: string): Son {
  const lettre = /^\p{L}$/u.test(touche);
  const efface = touche === 'Backspace';
  const valide = touche === 'Enter';
  switch (jeu) {
    case 'lemot':
      // Entrée ne dit rien : c'est la rangée acceptée qui sonne (LeMot.tsx)
      return lettre ? 'bois' : efface ? 'boisRetire' : null;
    case 'croises':
      return lettre ? 'crayon' : efface ? 'gomme' : touche.startsWith('Arrow') ? 'papier' : null;
    case 'melimelo':
      return lettre ? 'bouchon' : efface ? 'retire' : valide ? 'carte' : null;
    case 'dactylo':
      return touche === ' ' ? 'barre' : touche.length === 1 || efface ? 'machine' : null;
    case 'sudoku':
      return /^[1-9]$/.test(touche) ? 'burin' : efface || touche === '0' || touche === 'Delete' ? 'gomme' : touche.startsWith('Arrow') ? 'pierre' : null;
    case 'pokedle':
      return valide ? 'fiche' : touche.length === 1 || efface ? 'bip' : null;
    case 'tempo':
      return touche === ' ' ? 'tambour' : null;
    case 'rafale':
      return touche === ' ' ? 'tape' : null;
    case 'ricochet':
      return FLECHES[touche] && document.querySelector(`.ric-coup[aria-label$="${FLECHES[touche]}"]`) ? 'file' : null;
    default:
      return null;
  }
}

/** Bruit d'un trait en cours : un carreau par case franchie, la craie qui crisse. */
export function grainDuTrait(jeu: string, trait: { x: number; y: number; case: Element | null }, e: PointerEvent): Son {
  if (jeu === 'nonogramme') {
    const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('.nono-grid .cell') ?? null;
    if (!c || c === trait.case) return null;
    trait.case = c;
    return e.buttons & 2 ? 'croix' : 'carreau';
  }
  if (jeu === 'trace') {
    if (Math.hypot(e.clientX - trait.x, e.clientY - trait.y) < 9) return null;
    trait.x = e.clientX;
    trait.y = e.clientY;
    return 'craie';
  }
  return null;
}
