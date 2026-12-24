/**
 * L'heure qu'il est vraiment, traduite en lumière : où en est le soleil (ou la
 * lune) dans sa course, et ce qui domine du jour, du couchant ou de la nuit.
 *
 * L'heure est celle de l'appareil. Faute de connaître la position du joueur, le
 * soleil est celui du milieu de la France : il se lève tard en décembre et tôt
 * en juin. N'influe que sur le décor, jamais sur un tirage ni sur un chrono.
 */

const RAD = Math.PI / 180;
const LATITUDE = 47 * RAD;
/** Midi solaire à l'heure d'hiver : la France vit en avance sur son soleil */
const MIDI = 12.8;

export interface Moment {
  /** Change quand le décor doit être repeint */
  cle: number;
  /** Parts de chaque lumière ; leur somme vaut 1 */
  jour: number;
  couchant: number;
  nuit: number;
  /** Avant midi : les lueurs du matin tirent sur le rose */
  matin: boolean;
  /** L'astre visible et son avancée, de 0 (lever, à gauche) à 1 (coucher, à droite) */
  astre: 'soleil' | 'lune';
  course: number;
}

/** Le décor est repeint toutes les cinq minutes : assez pour voir le soir tomber */
const PAS_MS = 5 * 60_000;

/** L'appareil est-il à l'heure d'été ? (une heure d'avance de plus sur le soleil) */
function heureDete(d: Date): boolean {
  const hiver = Math.max(new Date(d.getFullYear(), 0, 1).getTimezoneOffset(), new Date(d.getFullYear(), 6, 1).getTimezoneOffset());
  return d.getTimezoneOffset() < hiver;
}

const borne = (v: number) => Math.min(1, Math.max(0, v));

function calcule(cle: number): Moment {
  const d = new Date(cle * PAS_MS);
  const rang = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 1)) / 86_400_000;
  const declinaison = -23.44 * RAD * Math.cos((2 * Math.PI * (rang + 10)) / 365);
  // heures écoulées depuis le midi solaire, de -12 à 12
  const brut = d.getHours() + d.getMinutes() / 60 - MIDI - (heureDete(d) ? 1 : 0);
  const h = ((((brut + 12) % 24) + 24) % 24) - 12;
  const hauteur =
    Math.asin(Math.sin(LATITUDE) * Math.sin(declinaison) + Math.cos(LATITUDE) * Math.cos(declinaison) * Math.cos(h * 15 * RAD)) / RAD;
  const demiJour = Math.acos(-Math.tan(LATITUDE) * Math.tan(declinaison)) / RAD / 15;

  // plein jour à 11° de hauteur, plein couchant autour de 2°, nuit noire à -9°
  const jour = borne((hauteur - 2) / 9);
  const nuit = borne((-1 - hauteur) / 8);
  const leve = Math.abs(h) < demiJour;
  const depuisCoucher = h >= 0 ? h - demiJour : h + 24 - demiJour;
  return {
    cle,
    jour,
    nuit,
    couchant: 1 - jour - nuit,
    matin: h < 0,
    astre: leve ? 'soleil' : 'lune',
    course: leve ? (h + demiJour) / (2 * demiJour) : depuisCoucher / (24 - 2 * demiJour),
  };
}

let dernier: Moment | null = null;
/** Le moment présent ; le même objet tant que le décor n'a pas à changer */
export function momentPresent(): Moment {
  const cle = Math.floor(Date.now() / PAS_MS);
  if (dernier?.cle !== cle) dernier = calcule(cle);
  return dernier;
}
