/**
 * Départ et arrivée des runs en direct, signalés au serveur (`commence_run`,
 * `finit_run`) : il ne chronomètre pas, il confirme que la durée annoncée est
 * plausible. Le jeton tiré au départ sert aussi à relire les runs des autres
 * tant que le défi se joue : il prouve qu'on l'a terminé.
 */
import { supabase } from './supabase';

const K_JETONS = 'game7le:jetons';
const GARDES = 12;
type Jetons = Record<string, string>;

const cle = (date: string, defi: boolean) => (defi ? `defi:${date}` : date);

function lis(): Jetons {
  try {
    return (JSON.parse(localStorage.getItem(K_JETONS) ?? '{}') as Jetons | null) ?? {};
  } catch {
    return {};
  }
}

export const jetonDe = (date: string, defi: boolean): string | null => lis()[cle(date, defi)] ?? null;

function nouveauJeton(): string {
  const o = crypto.getRandomValues(new Uint8Array(16));
  o[6] = (o[6] & 0x0f) | 0x40;
  o[8] = (o[8] & 0x3f) | 0x80;
  const h = [...o].map((b) => b.toString(16).padStart(2, '0')).join('');
  return [h.slice(0, 8), h.slice(8, 12), h.slice(12, 16), h.slice(16, 20), h.slice(20)].join('-');
}

/** Sans attendre, et sans gêner le run : au pire, son chrono ne sera pas confirmé. */
export async function signaleDepart(pseudo: string, date: string, defi: boolean): Promise<void> {
  if (!supabase) return;
  try {
    const jeton = jetonDe(date, defi) ?? nouveauJeton();
    const tous = Object.entries({ ...lis(), [cle(date, defi)]: jeton });
    localStorage.setItem(K_JETONS, JSON.stringify(Object.fromEntries(tous.slice(-GARDES))));
    // Le même jeton peut être renvoyé : seul le premier départ compte
    for (let essai = 0; essai < 3; essai++) {
      const { error } = await supabase.rpc('commence_run', { p_pseudo: pseudo, p_date: date, p_defi: defi, p_jeton: jeton });
      if (!error || error.code) return; // reçu, ou refusé pour de bon
      await new Promise((r) => setTimeout(r, 1500));
    }
  } catch {
    // stockage indisponible
  }
}

export async function signaleArrivee(date: string, defi: boolean): Promise<void> {
  const jeton = jetonDe(date, defi);
  if (!supabase || !jeton) return;
  try {
    await supabase.rpc('finit_run', { p_jeton: jeton });
  } catch {
    // le serveur prendra l'heure de l'envoi
  }
}
