/**
 * Les micro-jeux de Rafale. Un mot d'ordre, un geste, deux à trois secondes.
 *
 * Règles communes, pour qu'un run se revoie à l'identique (`lib/enregistrement`) :
 * - tout se tire dans `cree`, avant le départ ; ensuite l'état ne dépend que des
 *   gestes et de `t`, le temps écoulé depuis le début du micro-jeu ;
 * - ce qui se décide à un instant (un choc, une chute) se décide dans `pas` d'après
 *   cet instant calculé d'avance, jamais d'après l'image où l'on s'en aperçoit ;
 * - le dessin n'a pas de cible : les gestes arrivent en coordonnées de la scène.
 *
 * La liste est tirée au sort chaque jour : en ajouter, en ôter ou en déplacer un
 * change les Rafales passées.
 */
import type { ReactNode } from 'react';
import { Traces } from '../components/Sprite';
import { LOOK_DEFAUT, planche } from '../lib/compagnon';
import { AXE, HAUTEUR, LARGEUR, SEMELLE, type Pose } from '../lib/grille';
import { dit } from '../lib/langue';
import { pick, shuffle, type RNG } from '../lib/rng';
import type { NomSprite } from '../lib/sprites';

export const [L, H] = [160, 110];

export type Issue = 'gagne' | 'perdu';
type Verdict = Issue | void;
export type Geste = 'bas' | 'bouge' | 'haut';

export interface Micro {
  mot: string;
  /** Ce que vaut le temps écoulé sans rien décider */
  fin: Issue;
  geste?(g: Geste, x: number, y: number, t: number): Verdict;
  /** Ce que le temps seul décide, et l'instant exact où il l'a décidé */
  pas?(t: number): [Issue, number] | void;
  /** `u` : ms depuis le verdict (−1 : en cours) */
  dessine(t: number, u: number, issue: Issue | null): ReactNode;
}

/** `d` : durée accordée (ms) ; `dur` : défi difficile */
type Fabrique = (rng: RNG, d: number, dur: boolean) => Micro;

/* ===== Dessin ===== */

const ENCRE = '#1b1016';
const ROUGE = '#d8504a';
const VERT = '#6fae5f';
const OR = '#f2b83d';
const BLEU = '#4f8fd0';

function S({ n, x, y, k = 1, t, s, miroir }: { n: NomSprite; x: number; y: number; k?: number; t: string; s?: string; miroir?: boolean }) {
  const [l, h] = TAILLES[n] ?? [13, 13];
  return (
    <g transform={`translate(${Math.round(x)} ${Math.round(y)}) scale(${miroir ? -k : k} ${k}) translate(${-l / 2} ${-h / 2})`}>
      <Traces nom={n} teinte={t} second={s} />
    </g>
  );
}
const TAILLES: Partial<Record<NomSprite, [number, number]>> = {
  pomme: [12, 12], panier: [20, 12], champignon: [16, 14], rocher: [18, 13], buche: [16, 14], ballon: [14, 16],
  cadenas: [16, 15], cleRonde: [8, 15], cleCarree: [8, 15], clePointue: [8, 15], prise: [14, 12],
  cavalier: [16, 16], drapeau: [9, 11], etoile: [13, 12], perle: [11, 11], flamme: [11, 11], mine: [13, 13], robot: [16, 12],
};

const R = ({ x, y, l, h, c }: { x: number; y: number; l: number; h: number; c: string }) => (
  <rect x={Math.round(x)} y={Math.round(y)} width={Math.round(l)} height={Math.round(h)} fill={c} />
);
/** Un rectangle cerné d'encre, éclairé en haut */
const Bloc = ({ x, y, l, h, c }: { x: number; y: number; l: number; h: number; c: string }) => (
  <>
    <R x={x - 1} y={y - 1} l={l + 2} h={h + 2} c={ENCRE} />
    <R x={x} y={y} l={l} h={h} c={c} />
    <R x={x} y={y} l={l} h={2} c="#ffffff40" />
    <R x={x} y={y + h - 2} l={l} h={2} c="#00000038" />
  </>
);

type Decor = 'jour' | 'soir' | 'nuit' | 'grotte' | 'bois';
const DECORS: Record<Decor, { ciel: string[]; loin: string; pres: string; sol: string; herbe: string }> = {
  jour: { ciel: ['#6fb4dc', '#8cc7e4', '#aed9ea', '#d3ebee'], loin: '#7fb6b4', pres: '#5c9a86', sol: '#5f9a4e', herbe: '#86bd5f' },
  soir: { ciel: ['#5a4a86', '#97598f', '#d97a7c', '#f5b277'], loin: '#8a4f7d', pres: '#5f3a68', sol: '#5b4466', herbe: '#7d5b7e' },
  nuit: { ciel: ['#141d3d', '#1c2950', '#273863', '#344a78'], loin: '#22335a', pres: '#192747', sol: '#1f3a48', herbe: '#2f5660' },
  grotte: { ciel: ['#231c33', '#2b2340', '#342a4d', '#3e325a'], loin: '#46396a', pres: '#33294e', sol: '#4a3d5e', herbe: '#65547d' },
  bois: { ciel: ['#6b4326', '#74492a', '#6b4326', '#74492a'], loin: '#74492a', pres: '#6b4326', sol: '#4e2f1c', herbe: '#8a5a35' },
};
const SOL = 90;

/** Le lieu : ciel en bandes, deux rangs de reliefs, un sol herbu. `plat` : une table vue de face. */
function Fond({ d, plat }: { d: Decor; plat?: boolean }) {
  const c = DECORS[d];
  const reliefs = (y: number, a: number, pas: number, teinte: string) =>
    Array.from({ length: Math.ceil(L / pas) }, (_, i) => {
      const h = Math.round(a * (1 + Math.sin(i * 0.9 + a) * 0.6 + Math.sin(i * 0.37) * 0.4));
      return <R key={i} x={i * pas} y={y - h} l={pas} h={h + SOL - y} c={teinte} />;
    });
  return (
    <>
      {c.ciel.map((t, i) => (
        <R key={i} x={0} y={i * 28} l={L} h={28} c={t} />
      ))}
      {!plat && (
        <>
          {(d === 'nuit' || d === 'soir') &&
            Array.from({ length: 14 }, (_, i) => <R key={i} x={(i * 47) % L} y={(i * 23) % 48} l={1} h={1} c="#fff6d8" />)}
          {reliefs(74, 10, 5, c.loin)}
          {reliefs(86, 8, 4, c.pres)}
          <R x={0} y={SOL} l={L} h={H - SOL} c={c.sol} />
          <R x={0} y={SOL} l={L} h={2} c={c.herbe} />
          {Array.from({ length: 16 }, (_, i) => (
            <R key={i} x={i * 10 + ((i * 7) % 5)} y={SOL + 4 + ((i * 5) % 12)} l={3} h={1} c={c.herbe} />
          ))}
        </>
      )}
    </>
  );
}

const images = new Map<string, string>();
/** Le renard, pattes posées en (x, y). */
function Renard({ pose, x, y }: { pose: Pose; x: number; y: number }) {
  const cle = JSON.stringify(pose);
  let url = images.get(cle);
  if (!url) images.set(cle, (url = planche(pose, LOOK_DEFAUT).toDataURL()));
  return <image href={url} x={Math.round(x - AXE)} y={Math.round(y - SEMELLE)} width={LARGEUR} height={HAUTEUR} style={{ imageRendering: 'pixelated' }} />;
}
const court = (t: number): Pose => ({ type: 'court', f: Math.floor(t / 70) % 8 });
const APLATI: Pose = { type: 'aplati', f: 0 };
const assis = (regard: 'ouvert' | 'rit' | 'surpris'): Pose => ({ type: 'couche', tete: 1, regard, queue: 2, souffle: 0, oreille: false });

const Chiffre = ({ x, y, v, taille = 12, c = ENCRE }: { x: number; y: number; v: number; taille?: number; c?: string }) => (
  <text x={x} y={y + taille / 2} fontSize={taille} textAnchor="middle" fill={c} style={{ fontFamily: 'var(--font-plateau)' }}>
    {v}
  </text>
);

const pres = (x: number, y: number, a: number, b: number, r: number) => Math.hypot(x - a, y - b) <= r;
const borne = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const entre = (rng: RNG, a: number, b: number) => a + rng() * (b - a);

/* ===== Les micro-jeux ===== */

const etoileFilante: Fabrique = (rng, d, dur) => {
  const [a, b, p, q] = [entre(rng, 3.4, 4.6) / d, entre(rng, 4.6, 6) / d, rng() * 6.28, rng() * 6.28];
  const ou = (t: number) => [80 + 60 * Math.sin(a * t + p), 46 + 28 * Math.sin(b * t + q)] as const;
  let prise = 0;
  return {
    mot: dit('Attrapez !', 'Catch it!'),
    fin: 'perdu',
    geste(g, x, y, t) {
      if (g !== 'bas' || !pres(x, y, ...ou(t), dur ? 14 : 17)) return;
      prise = t;
      return 'gagne';
    },
    dessine(t, _, issue) {
      const [x, y] = ou(issue === 'gagne' ? prise : t);
      return (
        <>
          <Fond d="nuit" />
          {issue !== 'gagne' &&
            [60, 120, 180].map((r, i) => {
              const [u, v] = ou(t - r);
              return <R key={r} x={u - 2 + i} y={v - 2 + i} l={4 - i} h={4 - i} c={i ? '#c98f3d' : '#ffe08a'} />;
            })}
          <S n="etoile" x={x} y={y} k={issue === 'gagne' ? 2 : 1} t={OR} />
        </>
      );
    },
  };
};

const bougies: Fabrique = (rng, _d, dur) => {
  const n = dur ? 6 : 4;
  const b = Array.from({ length: n }, (_, i) => ({
    x: Math.round(((i + 0.5) * L) / n), y: Math.round(entre(rng, 34, 64)), eteinte: false,
  }));
  return {
    mot: dit('Éteignez !', 'Put them out!'),
    fin: 'perdu',
    geste(g, x, y) {
      if (g === 'haut') return;
      for (const c of b) if (Math.abs(x - c.x) < Math.min(15, L / n / 2) && Math.abs(y - c.y + 4) < 19) c.eteinte = true;
      if (b.every((c) => c.eteinte)) return 'gagne';
    },
    dessine: (t) => (
      <>
        <Fond d="grotte" />
        {b.map((c, i) => (
          <g key={i}>
            <Bloc x={c.x - 5} y={c.y + 6} l={10} h={SOL + 4 - c.y} c="#efdcb2" />
            <R x={c.x} y={c.y + 2} l={1} h={4} c={ENCRE} />
            {c.eteinte ? (
              <>
                <R x={c.x} y={c.y - 4} l={2} h={3} c="#ffffff66" />
                <R x={c.x + 2} y={c.y - 9} l={2} h={3} c="#ffffff33" />
              </>
            ) : (
              <S n="flamme" x={c.x} y={c.y - 4 - (Math.floor(t / 120 + i) % 2)} t="#e8703a" s={OR} />
            )}
          </g>
        ))}
      </>
    ),
  };
};

const corde: Fabrique = (rng) => {
  const x0 = Math.round(entre(rng, 45, 115));
  let avant: [number, number] | null = null;
  let hauteur = 30;
  return {
    mot: dit('Coupez !', 'Cut it!'),
    fin: 'perdu',
    geste(g, x, y) {
      if (g === 'haut') return void (avant = null);
      if (g === 'bouge' && avant) {
        const [a, b] = avant;
        if (a !== x && (a - x0) * (x - x0) <= 0) {
          const c = b + ((y - b) * (x0 - a)) / (x - a);
          if (c < 62) {
            hauteur = borne(c, 6, 58);
            return 'gagne';
          }
        }
      }
      avant = [x, y];
    },
    dessine(t, u) {
      const chute = u < 0 ? 0 : Math.min(24, (u / 170) ** 2 * 12);
      const bout = u < 0 ? 62 : hauteur;
      return (
        <>
          <Fond d="soir" />
          <Bloc x={0} y={0} l={L} h={5} c="#9a6238" />
          <R x={x0 - 2} y={5} l={4} h={bout - 5} c={ENCRE} />
          <R x={x0 - 1} y={5} l={2} h={bout - 5} c="#e0bd80" />
          {u >= 0 && <R x={x0 - 1} y={hauteur + chute + 3} l={2} h={62 - hauteur} c="#e0bd80" />}
          <Bloc x={x0 - 15} y={62 + chute} l={30} h={18} c="#9a6238" />
          <R x={x0 - 15} y={68 + chute} l={30} h={2} c={ENCRE} />
          <Bloc x={x0 - 3} y={66 + chute} l={6} h={6} c={OR} />
          {u < 0 && Math.floor(t / 250) % 2 === 0 && [-16, 12].map((k) => <R key={k} x={x0 + k} y={33} l={5} h={2} c="#fffbe8" />)}
        </>
      );
    },
  };
};

const esquive: Fabrique = (rng, d) => {
  const col = [27, 80, 133];
  let place = 1;
  const sur1 = pick(rng, [0, 2]);
  const sur2 = pick(rng, [0, 1, 2].filter((c) => c !== sur1));
  const vagues = [
    { t: d * 0.55, sur: sur1 },
    { t: d * 0.92, sur: sur2 },
  ];
  let passees = 0;
  const bouge = { de: 1, t: -999 };
  return {
    mot: dit('Esquivez !', 'Dodge!'),
    fin: 'gagne',
    geste(g, x, _y, t) {
      if (g === 'haut') return;
      const c = borne(Math.floor((x / L) * 3), 0, 2);
      if (c === place) return;
      Object.assign(bouge, { de: place, t });
      place = c;
    },
    pas(t) {
      while (passees < 2 && t >= vagues[passees].t) {
        const v = vagues[passees++];
        if (v.sur !== place) return ['perdu', v.t];
        if (passees === 2) return ['gagne', v.t];
      }
    },
    dessine(t, u, issue) {
      const e = borne((t - bouge.t) / 90, 0, 1);
      const x = col[bouge.de] + (col[place] - col[bouge.de]) * e;
      return (
        <>
          <Fond d="jour" />
          {vagues.map((v, i) =>
            col.map((c, k) => {
              const y = SOL - 8 - ((v.t - t) / (d * 0.5)) * 100;
              if (k === v.sur || y < -10) return null;
              return (
                <g key={`${i}${k}`}>
                  {y < SOL - 8 && <R x={c - 14} y={SOL + 3} l={28} h={3} c="#00000055" />}
                  {t < v.t + 160 && <S n="rocher" x={c} y={Math.min(SOL - 8, y)} k={1.7} t="#8d8793" />}
                </g>
              );
            }),
          )}
          <Renard pose={issue === 'perdu' ? APLATI : e < 1 ? court(t) : assis(u >= 0 ? 'rit' : 'surpris')} x={x} y={SOL + 8} />
        </>
      );
    },
  };
};

const saut: Fabrique = (rng, d, dur) => {
  const X = 44;
  const EN_AIR = 620;
  const chocs = dur ? [d * entre(rng, 0.42, 0.5), d * 0.96] : [d * entre(rng, 0.55, 0.85)];
  let passes = 0;
  let depart = -9999;
  return {
    mot: dit('Sautez !', 'Jump!'),
    fin: 'gagne',
    geste(g, _x, _y, t) {
      if (g === 'bas' && t - depart > EN_AIR) depart = t;
    },
    pas(t) {
      while (passes < chocs.length && t >= chocs[passes]) {
        const c = chocs[passes++];
        if (c - depart < 80 || c - depart > EN_AIR - 80) return ['perdu', c];
        if (passes === chocs.length) return ['gagne', c];
      }
    },
    dessine(t, _u, issue) {
      const s = (t - depart) / EN_AIR;
      const haut = s > 0 && s < 1 ? 4 * s * (1 - s) * 38 : 0;
      return (
        <>
          <Fond d="soir" />
          {chocs.map((c, i) => (
            <S key={i} n="buche" x={X + 14 + (c - t) * 0.13} y={SOL} k={1.2} t="#8a5a35" s="#e0bd80" />
          ))}
          <Renard pose={issue === 'perdu' ? APLATI : court(haut ? 140 : t)} x={X} y={SOL + 7 - (issue === 'perdu' ? 0 : haut)} />
        </>
      );
    },
  };
};

const curseur: Fabrique = (rng, d, dur) => {
  const large = dur ? 24 : 32;
  const zone = entre(rng, 42, 142 - large);
  const periode = d * (dur ? 0.62 : 0.72);
  const ou = (t: number) => {
    const p = (t / periode) % 1;
    return 15 + 130 * (p < 0.5 ? 2 * p : 2 - 2 * p);
  };
  return {
    mot: dit('Dans le vert !', 'Stop on green!'),
    fin: 'perdu',
    geste(g, _x, _y, t) {
      if (g !== 'bas') return;
      const x = ou(t);
      return x >= zone - 1 && x <= zone + large + 1 ? 'gagne' : 'perdu';
    },
    dessine: (t) => (
      <>
        <Fond d="grotte" />
        <Bloc x={11} y={44} l={138} h={20} c="#5a3522" />
        <R x={15} y={48} l={130} h={12} c="#1b2a35" />
        <R x={zone} y={48} l={large} h={12} c={VERT} />
        <R x={zone} y={48} l={large} h={2} c="#a9dc8d" />
        <Bloc x={ou(t) - 2} y={40} l={4} h={28} c="#fffbe8" />
      </>
    ),
  };
};

const ballon: Fabrique = (_rng, _d, dur) => {
  const n = dur ? 8 : 7;
  let coups = 0;
  let dernier = -999;
  return {
    mot: dit('Gonflez !', 'Pump it up!'),
    fin: 'perdu',
    geste(g, _x, _y, t) {
      if (g !== 'bas') return;
      dernier = t;
      if (++coups >= n) return 'gagne';
    },
    dessine(t, u, issue) {
      const bas = t - dernier < 80 ? 9 : 0;
      const k = 1 + (coups / n) * 2.6;
      return (
        <>
          <Fond d="jour" />
          <path d={`M52 ${SOL + 4}h50v-10`} fill="none" stroke={ENCRE} strokeWidth={3} />
          <Bloc x={38} y={62} l={20} h={34} c={ROUGE} />
          <R x={46} y={44 + bas} l={4} h={18} c={ENCRE} />
          <Bloc x={34} y={40 + bas} l={28} h={5} c="#c98f56" />
          <S n="ballon" x={102} y={82 - 8 * k - (issue === 'gagne' ? u / 9 : 0)} k={k} t="#e06a8c" />
        </>
      );
    },
  };
};

const plusGrand: Fabrique = (rng, _d, dur) => {
  const n = dur ? 5 : 4;
  const tailles = shuffle(rng, [2.1, 1.65, 1.45, 1.2, 1].slice(0, n));
  const c = tailles.map((k, i) => ({ k, x: Math.round(((i + 0.5) * L) / n), y: SOL + 5 - 7 * k }));
  let choisi = -1;
  return {
    mot: dit('Le plus grand !', 'The biggest!'),
    fin: 'perdu',
    geste(g, x) {
      if (g !== 'bas') return;
      choisi = borne(Math.floor((x / L) * n), 0, n - 1);
      return tailles[choisi] === 2.1 ? 'gagne' : 'perdu';
    },
    dessine: () => (
      <>
        <Fond d="nuit" />
        {c.map((m, i) => (
          <S key={i} n="champignon" x={m.x} y={m.y - (i === choisi ? 6 : 0)} k={m.k} t={['#d8504a', '#c86bb0', '#e08a3c', '#5f8fd0', '#d8504a'][i]} s="#f3e8cf" />
        ))}
      </>
    ),
  };
};

const intrus: Fabrique = (rng, _d, dur) => {
  const [cols, ligs] = dur ? [5, 3] : [4, 2];
  const n = pick<NomSprite>(rng, ['cavalier', 'drapeau']);
  const teinte = pick(rng, ['#7fb0e0', OR, '#e58a72', '#9fcf84']);
  const seul = Math.floor(rng() * cols * ligs);
  const sens = rng() < 0.5;
  let choisi = -1;
  const place = (i: number) => [((i % cols) + 0.5) * (L / cols), 5 + (Math.floor(i / cols) + 0.5) * (100 / ligs)] as const;
  return {
    mot: dit('L’intrus !', 'Odd one out!'),
    fin: 'perdu',
    geste(g, x, y) {
      if (g !== 'bas') return;
      choisi = borne(Math.floor((x / L) * cols), 0, cols - 1) + cols * borne(Math.floor(((y - 5) / 100) * ligs), 0, ligs - 1);
      return choisi === seul ? 'gagne' : 'perdu';
    },
    dessine: (_t, u) => (
      <>
        <Fond d="bois" plat />
        {Array.from({ length: cols * ligs }, (_, i) => {
          const [x, y] = place(i);
          const c = dur ? 28 : 34;
          return (
            <g key={i}>
              <Bloc x={x - c / 2} y={y - c / 2} l={c} h={c} c={u >= 0 && i === seul ? '#5d8a4e' : i === choisi ? '#8a3a35' : '#33454f'} />
              <S n={n} x={x} y={y} k={n === 'drapeau' ? 1.8 : 1.4} t={teinte} miroir={(i === seul) !== sens} />
            </g>
          );
        })}
      </>
    ),
  };
};

const pomme: Fabrique = (rng, d, dur) => {
  const chute = d * 0.86;
  const x0 = entre(rng, 20, 140);
  const derive = dur ? entre(rng, 25, 45) * (x0 > 80 ? -1 : 1) : 0;
  const ou = (t: number) => x0 + derive * Math.min(1, t / chute);
  let panier = x0 + derive > 80 ? 28 : 132;
  return {
    mot: dit('Rattrapez !', 'Catch the apple!'),
    fin: 'perdu',
    geste(g, x) {
      if (g !== 'haut') panier = borne(x, 16, L - 16);
    },
    pas(t) {
      if (t >= chute) return [Math.abs(ou(chute) - panier) < 19 ? 'gagne' : 'perdu', chute];
    },
    dessine(t, _u, issue) {
      const p = Math.min(1, t / chute);
      return (
        <>
          <Fond d="jour" />
          {Array.from({ length: 11 }, (_, i) => (
            <R key={i} x={i * 16 - 4} y={-4} l={18} h={12 + ((i * 5) % 9)} c={i % 2 ? '#4c8a45' : '#5f9a4e'} />
          ))}
          <S n="pomme" x={ou(t)} y={issue === 'perdu' ? SOL + 2 : 10 + 70 * p * p} k={1.3} t={ROUGE} s={VERT} />
          <S n="panier" x={panier} y={SOL - 1} k={1.6} t="#b97a45" s="#7c4a28" />
        </>
      );
    },
  };
};

const branche: Fabrique = (rng, _d, dur) => {
  const [px, py] = [128, Math.round(entre(rng, 26, 74))];
  let [x, y] = [34, Math.round(py > 50 ? entre(rng, 22, 40) : entre(rng, 62, 80))];
  let tenue = false;
  const R2 = dur ? 10 : 14;
  return {
    mot: dit('Branchez !', 'Plug it in!'),
    fin: 'perdu',
    geste(g, a, b) {
      if (g === 'haut') return void (tenue = false);
      if (g === 'bas') tenue = pres(a, b, x, y, 24);
      if (!tenue) return;
      [x, y] = [borne(a, 8, 116), borne(b, 8, H - 8)];
      if (pres(a, b, px - 16, py, R2) || (a > px - 16 && Math.abs(b - py) < R2)) {
        [x, y] = [px - 17, py];
        return 'gagne';
      }
    },
    dessine: (_t, _u, issue) => (
      <>
        <Fond d="bois" plat />
        {[ENCRE, '#51687a'].map((c, i) => (
          <path key={c} d={`M-4 104H${Math.round(x / 2)}V${Math.round(y)}H${Math.round(x)}`} fill="none" stroke={c} strokeWidth={i ? 3 : 5} />
        ))}
        <Bloc x={px - 11} y={py - 17} l={30} h={34} c="#efdcb2" />
        <R x={px - 5} y={py - 7} l={12} h={4} c={ENCRE} />
        <R x={px - 5} y={py + 3} l={12} h={4} c={ENCRE} />
        <S n="prise" x={x} y={y} k={1.7} t="#5f8fd0" s="#d8dde2" />
        {issue === 'gagne' && [-24, 22].map((k) => <S key={k} n="etoile" x={px + 4} y={py + k} t={OR} />)}
      </>
    ),
  };
};

const combien: Fabrique = (rng, _d, dur) => {
  const n = dur ? 5 + Math.floor(rng() * 4) : 3 + Math.floor(rng() * 4);
  const debut = n - Math.floor(rng() * 3);
  const choix = [debut, debut + 1, debut + 2];
  const cases = shuffle(rng, Array.from({ length: 12 }, (_, i) => i)).slice(0, n);
  const p = cases.map((c) => [20 + (c % 6) * 24 + entre(rng, -4, 4), 18 + Math.floor(c / 6) * 28 + entre(rng, -5, 5)] as const);
  const bx = [36, 80, 124];
  let choisi = -1;
  return {
    mot: dit('Combien ?', 'How many?'),
    fin: 'perdu',
    geste(g, x, y) {
      if (g !== 'bas' || y < 64) return;
      choisi = borne(Math.floor((x - 14) / 44), 0, 2);
      return choix[choisi] === n ? 'gagne' : 'perdu';
    },
    dessine: (_t, u) => (
      <>
        <Fond d="nuit" plat />
        {p.map(([x, y], i) => (
          <S key={i} n="perle" x={x} y={y} k={1.2} t="#62b7d8" />
        ))}
        {bx.map((x, i) => (
          <g key={x}>
            <Bloc x={x - 18} y={72} l={36} h={28} c={u >= 0 && choix[i] === n ? '#8cc276' : i === choisi ? '#d98a80' : '#efdcb2'} />
            <Chiffre x={x} y={86} v={choix[i]} taille={14} />
          </g>
        ))}
      </>
    ),
  };
};

const ordre: Fabrique = (rng, _d, dur) => {
  const n = dur ? 5 : 4;
  const cases = shuffle(rng, [0, 1, 2, 3, 4, 5]).slice(0, n);
  const p = cases.map((c) => [28 + (c % 3) * 52 + entre(rng, -8, 8), 30 + Math.floor(c / 3) * 50 + entre(rng, -7, 7)] as const);
  let fait = 0;
  return {
    mot: dit('Dans l’ordre !', 'In order!'),
    fin: 'perdu',
    geste(g, x, y) {
      if (g !== 'bas') return;
      const i = p.findIndex(([a, b]) => pres(x, y, a, b, 19));
      if (i < 0 || i < fait) return;
      if (i > fait) return 'perdu';
      if (++fait === n) return 'gagne';
    },
    dessine: () => (
      <>
        <Fond d="soir" plat />
        {p.map(([x, y], i) => (
          <g key={i}>
            <Bloc x={x - 14} y={y - 13 + (i < fait ? 3 : 0)} l={28} h={26} c={i < fait ? '#6f9a5c' : '#efdcb2'} />
            <Chiffre x={Math.round(x)} y={Math.round(y) + (i < fait ? 3 : 0)} v={i + 1} taille={13} />
          </g>
        ))}
      </>
    ),
  };
};

const cles: Fabrique = (rng) => {
  const formes = shuffle<NomSprite>(rng, ['cleRonde', 'cleCarree', 'clePointue']);
  const teintes = shuffle(rng, [ROUGE, BLEU, OR]);
  const bonne = Math.floor(rng() * 3);
  let choisie = -1;
  const Trou = ({ x, y }: { x: number; y: number }) =>
    formes[bonne] === 'cleRonde' ? (
      <path d={`M${x - 3} ${y - 5}h6v2h2v6h-2v2h-6v-2h-2v-6h2z`} fill={ENCRE} />
    ) : formes[bonne] === 'cleCarree' ? (
      <R x={x - 5} y={y - 5} l={10} h={10} c={ENCRE} />
    ) : (
      <path d={`M${x - 1} ${y - 6}h2v2h2v2h2v2h2v1h-2v2h-2v2h-2v2h-2v-2h-2v-2h-2v-2h-2v-1h2v-2h2v-2h2z`} fill={ENCRE} />
    );
  return {
    mot: dit('La bonne clé !', 'The right key!'),
    fin: 'perdu',
    geste(g, x, y) {
      if (g !== 'bas' || y < 60) return;
      choisie = borne(Math.floor((x / L) * 3), 0, 2);
      return choisie === bonne ? 'gagne' : 'perdu';
    },
    dessine: (_t, _u, issue) => (
      <>
        <Fond d="bois" plat />
        <S n="cadenas" x={80} y={28 + (issue === 'gagne' ? 3 : 0)} k={2.3} t={teintes[bonne]} />
        <Trou x={80} y={34 + (issue === 'gagne' ? 3 : 0)} />
        {formes.map((f, i) => (
          <S key={f} n={f} x={30 + i * 50} y={86 - (i === choisie ? 8 : 0)} k={2} t={teintes[i]} />
        ))}
      </>
    ),
  };
};

const buee: Fabrique = (rng, _d, dur) => {
  const [C, G] = [16, 11]; // 176 carrés de 10
  const reste = new Set(Array.from({ length: C * G }, (_, i) => i));
  const but = reste.size * (dur ? 0.2 : 0.28);
  const pose = pick(rng, [assis('rit'), assis('ouvert')]);
  let avant: [number, number] | null = null;
  return {
    mot: dit('Essuyez !', 'Wipe it!'),
    fin: 'perdu',
    geste(g, x, y) {
      if (g === 'haut') return void (avant = null);
      const [a, b] = avant ?? [x, y];
      avant = [x, y];
      const l2 = (x - a) ** 2 + (y - b) ** 2;
      for (const i of reste) {
        const [cx, cy] = [(i % C) * 10 + 5, Math.floor(i / C) * 10 + 5];
        const k = l2 ? borne(((cx - a) * (x - a) + (cy - b) * (y - b)) / l2, 0, 1) : 0;
        if (pres(cx, cy, a + (x - a) * k, b + (y - b) * k, 21)) reste.delete(i);
      }
      if (reste.size <= but) return 'gagne';
    },
    dessine: (_t, _u, issue) => (
      <>
        <Fond d="jour" />
        <Renard pose={issue === 'gagne' ? assis('rit') : pose} x={80} y={SOL + 6} />
        {issue !== 'gagne' &&
          [...reste].map((i) => <R key={i} x={(i % C) * 10} y={Math.floor(i / C) * 10} l={10} h={10} c={(i * 7 + Math.floor(i / C)) % 3 ? '#c4d6dd' : '#b5cad3'} />)}
      </>
    ),
  };
};

const interdit: Fabrique = (_rng, d) => {
  let appui = false;
  return {
    mot: dit('Ne touchez à rien !', 'Don’t touch!'),
    fin: 'gagne',
    geste(g) {
      if (g !== 'bas') return;
      appui = true;
      return 'perdu';
    },
    pas(t) {
      if (t >= d * 0.8) return ['gagne', d * 0.8];
    },
    dessine(t) {
      const b = appui ? 8 : 0;
      const vif = Math.floor(t / 180) % 2 === 0;
      return (
        <>
          <Fond d="grotte" />
          <Bloc x={40} y={66} l={80} h={26} c="#f2c23d" />
          {[0, 1, 2, 3, 4].map((i) => (
            <path key={i} d={`M${46 + i * 15} 91l8 -24h6l-8 24z`} fill={ENCRE} />
          ))}
          <Bloc x={52} y={42 + b} l={56} h={24 - b} c={vif ? '#ee5a50' : ROUGE} />
          <Bloc x={60} y={34 + b} l={40} h={10} c={vif ? '#ff8276' : '#e2645a'} />
        </>
      );
    },
  };
};

const fleche: Fabrique = (rng, _d, dur) => {
  // au défi, deux flèches de suite
  const sens = Array.from({ length: dur ? 2 : 1 }, () => Math.floor(rng() * 4));
  if (dur && sens[1] === sens[0]) sens[1] = (sens[0] + 1) % 4;
  let k = 0;
  let depart: [number, number] | null = null;
  return {
    mot: dit('Glissez !', 'Swipe!'),
    fin: 'perdu',
    geste(g, x, y) {
      if (g === 'haut') return void (depart = null);
      if (g === 'bas') return void (depart = [x, y]);
      if (!depart) return;
      const [dx, dy] = [x - depart[0], y - depart[1]];
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
      depart = null; // un glisser par flèche
      const s = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 0 : 2) : dy > 0 ? 1 : 3;
      if (s !== sens[k]) return 'perdu';
      if (++k === sens.length) return 'gagne';
    },
    dessine(t, u) {
      const i = Math.min(k, sens.length - 1);
      const va = u < 0 ? Math.round((t / 60) % 10) : 10;
      return (
        <>
          <Fond d="soir" plat />
          <g transform={`translate(80 55) rotate(${sens[i] * 90}) translate(${va - 5} 0)`}>
            <path d="M-34 -11h32v-13h6v4h6v4h6v4h6v4h6v4h5v8h-5v4h-6v4h-6v4h-6v4h-6v4h-6v-13h-32z" fill={ENCRE} />
            <path d="M-31 -8h32v-12h2v4h6v4h6v4h6v4h6v8h-6v4h-6v4h-6v4h-6v4h-2v-12h-32z" fill={i ? '#e58a72' : OR} />
          </g>
        </>
      );
    },
  };
};

/** À ne jamais réordonner : voir plus haut. */
const TOUS: Fabrique[] = [
  etoileFilante, bougies, corde, esquive, saut, curseur, ballon, plusGrand, intrus,
  pomme, branche, combien, ordre, cles, buee, interdit, fleche,
];

export interface Manche {
  micro: Micro;
  d: number;
  /** Le rythme vient de monter */
  vite: boolean;
}

/** Durées par palier : le temps se resserre deux fois. */
const RYTHME = { normal: { n: [4, 3, 3], d: [3000, 2600, 2200] }, dur: { n: [5, 5, 5], d: [2700, 2200, 1800] } };

export function genRafale(rng: RNG, difficile = false): Manche[] {
  const { n, d } = RYTHME[difficile ? 'dur' : 'normal'];
  const paliers = n.flatMap((k, p) => Array.from({ length: k }, (_, i) => ({ d: d[p], vite: p > 0 && i === 0 })));
  const ordreTire = shuffle(rng, TOUS);
  return paliers.map((p, i) => ({ ...p, micro: ordreTire[i](rng, p.d, difficile) }));
}
