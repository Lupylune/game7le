/**
 * Le caractère de chacun, tel qu'il se lit sur son visage : au repos, dans la joie et
 * dans la défaite. Ce qui n'est pas dit ici reste commun à tous (`tete.ts`). On s'y
 * retrouve par la forme de l'œil, propre à chaque compagnon ; le renard est le modèle.
 */
import type { Oeil } from './especes';

/** [œil de près, œil du fond] ; `clos` : fermé, donc tracé en clair sur un masque.
 *  Mêmes lettres et mêmes repères que dans `tete.ts` : 9 colonnes de près, 5 au fond,
 *  la cinquième ligne au centre de l'œil. */
export interface Yeux {
  pres: string[];
  loin: string[];
  clos?: boolean;
}
export interface Visage {
  yeux?: Yeux;
  /** K trait, r gueule, R langue, W crocs */
  bouche?: string[];
}

/** Paupières lourdes, le regard en coin */
const HAUTAIN: Yeux = {
  pres: ['..PPPP...', '.PPPPPP..', '.PPPPPPP.', 'KPPPPPPPP', '.KKKKKKKK', '..SWAKKAK', '..TBAKKJT', '...TTTTT.'],
  loin: ['..PP.', '.PPPP', '.PPPP', '.PPPP', '.KKKK', '.AKKK', '.AKKT', '..TT.'],
};
/** Clos, avec de longs cils */
const CILS: Yeux = { pres: ['', '', '', '', '.........', 'K.K....K.', '.KKK..KK.', 'K..KKKK..'], loin: ['', '', '', '', '', '.K..K', '.K.KK', '..KKK'], clos: true };
/** Clos et vexé : les sourcils s'en mêlent */
const VEXE: Yeux = { pres: ['.........', '..KK.....', '...KKK...', '.....KK..', '.........', '..K....K.', '..KKKKKK.', '.........'], loin: ['.....', '....K', '..KK.', '.K...', '.....', '.K..K', '.KKKK', '.....'], clos: true };
/** Une larme au coin de l'œil clos */
const LARME: Yeux = { pres: ['', '', '', '', '', '..K....K.', '..KKKKKK.', '..LL.....', '..LW.....', '...L.....'], loin: ['', '', '', '', '', '.K..K', '.KKKK', '...L.', '...L.'], clos: true };

export const CARACTERES: Partial<Record<Oeil, { ouvert?: Visage; rit?: Visage; pleure?: Visage }>> = {
  // le chat : content de lui, et il tient à ce que ça se sache
  fendu: {
    ouvert: { yeux: HAUTAIN, bouche: ['.......KK', 'K.....KK.', '.KKKKKK..'] },
    rit: { yeux: HAUTAIN, bouche: ['.......KK', 'KKKKKKKK.', '.KWrrrK..', '..KKKK...'] },
    pleure: { yeux: VEXE, bouche: ['..KKK...', '.K...K..'] },
  },
  // l'ours : la crème des ours
  bouton: {
    ouvert: { bouche: ['K..KK..K', 'KKK..KKK'] },
    rit: { bouche: ['K......K', 'KKKKKKKK', 'KrrrrrrK', '.KRRRRK.', '.KRRRRK.', '..KKKK..'] },
    pleure: { bouche: ['..KKKK..', '.KrrrrK.', 'KrRRRRrK', 'KKKKKKKK'] },
  },
  // le lapin : tout l'émerveille
  bille: {
    ouvert: { bouche: ['K......K', '.KKKKKK.', '..KWWK..', '...KK...'] },
    rit: {
      yeux: {
        pres: ['...KKKK..', '..KKKKKK.', '.KKWKKKKK', '.KWWWKKWK', '..KWKKKKK', '..KKKKWKK', '..KBKWWWK', '...AAAWA.', '....AAA..'],
        loin: ['..KK.', '.KKKK', '.KWKK', '.WWWK', '.KWKK', '.KKKW', '.KBAK', '.AAJA', '..AA.'],
      },
      bouche: ['KKKKKKKK', 'KrWWWWrK', 'KrrrrrrK', '.KRRRRK.', '..KKKK..'],
    },
    pleure: { bouche: ['.K..K..K', 'K.KK.KK.'] },
  },
  // le loup : il n'en montre rien, ou presque
  percant: {
    ouvert: { bouche: ['........', '.KKKKKK.', '........'] },
    rit: {
      yeux: { pres: ['.FFF.....', '..FFFFF..', '...FFFFFF', '..KKKKKKK', '..SWAKKAK', '..SBAKJJK', '...TTTTT.'], loin: ['....F', '..FFF', '.FFFF', '.KKKK', '.WAKK', '.AKJK', '..TT.'] },
      bouche: ['......KK', 'KKKKKKK.', '.KWK....', '..K.....'],
    },
    pleure: { yeux: LARME, bouche: ['..KKKK..', '.K....K.'] },
  },
  // le raton : il a encore une idée derrière la tête
  masque: {
    ouvert: { bouche: ['K.......K', '.K....KK.', '..KKKK...'] },
    rit: {
      yeux: { pres: ['.........', 'KKK......', '.KKKKK...', '..KKKKKK.', '.KAWWKKAK', '..AAKKJAK', '..BBBBBB.'], loin: ['.....', '...KK', '..KKK', '.KKKK', '.WAKK', '.AAKK', '.BBB.'] },
      bouche: ['K.......K', 'KKKKKKKKK', 'KWWWWWWWK', '.KWWWWWK.', '..KKKKK..'],
    },
    pleure: { bouche: ['.KKK....', 'K...KKK.'] },
  },
  // le dragonneau : terrible, en tout cas il s'y emploie
  reptile: {
    ouvert: { bouche: ['K......K', 'KKKKKKKK', '.KWKKWK.', '..K..K..'] },
    rit: {
      yeux: { pres: ['.FF......', '..FFFFF..', '..KKKKFFF', '..KKKKKKK', '.KSWWKAAK', '.KSWAKAAK', '.KSAAKAJK', '..KBAKJK.', '...KKKK..'], loin: ['....F', '..FFF', '.FFKK', '.KKKK', '.WKAK', '.WKAK', '.AKJK', '.AKK.', '..K..'] },
      bouche: ['K......K', 'KKKKKKKK', 'KWrrrrWK', 'KrrrrrrK', '.KRRRRK.', '..KKKK..'],
    },
    pleure: { bouche: ['..KKKK..', '.KKKKKK.', '.WK..KW.'] },
  },
  // le faon : un rien l'intimide
  reveur: {
    ouvert: { bouche: ['..K..K..', '...KK...'] },
    rit: { yeux: CILS, bouche: ['.K....K.', '.KKKKKK.', '..KRRK..', '...KK...'] },
    pleure: { bouche: ['...KK...', '..K..K..'] },
  },
  // la panthère : au-dessus de tout ça
  glacial: {
    ouvert: { bouche: ['......K.', '..KKKK..'] },
    rit: { yeux: CILS, bouche: ['K.....K.', '.K...K..', '..KKK...'] },
    pleure: { yeux: LARME, bouche: ['..KKK...', '.K...K..'] },
  },
  // le kitsune : son sourire en sait plus long que toi
  ruse: {
    ouvert: { bouche: ['K......KK', '.KK..KK..', '...KK....'] },
    rit: {
      yeux: { pres: ['', '', '', 'F........', 'KK.......', '.KKK.....', '..KKKKKK.', '...FFFF..'], loin: ['', '', '', '....F', '...KK', '...K.', '.KKK.', '.FF..'], clos: true },
      bouche: ['K.......K', 'KK.....KK', '.KKKKKKK.'],
    },
    pleure: { yeux: LARME, bouche: ['.KKKKK..', 'K.....K.'] },
  },
  // le tigre : le patron, sûr de lui
  felin: {
    ouvert: { bouche: ['.......K', 'KKKKKKKK', '.KWK....', '..K.....'] },
    rit: { yeux: { pres: ['KK.......', 'KKKKK....', '.KKKKKKK.', '..KKKKKKK', '..SWWAKAK', '..SWAKKAK', '..KBAKJK.', '...KKKK..'], loin: ['...KK', '..KKK', '.KKKK', '.KKKK', '.WAKK', '.WKKK', '.AKJK', '..KK.'] }, bouche: ['K......K', 'KKKKKKKK', 'KWWrrWWK', 'KWrrrrWK', '.KRRRRK.', '..KKKK..'] },
    pleure: { yeux: VEXE, bouche: ['.KKKKKK.', 'KK....KK'] },
  },
};
