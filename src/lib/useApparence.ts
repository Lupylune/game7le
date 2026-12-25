/**
 * Apparence du compagnon, attachée au pseudo comme le badge épinglé
 * (`useBadges.ts`) : `comptes.apparence` côté Supabase, et un miroir dans les
 * réglages pour l'affichage immédiat. Sans backend, ou tant que la colonne n'y
 * existe pas, le miroir suffit : le choix reste propre au navigateur.
 */
import { useEffect, useState, useSyncExternalStore } from 'react';
import { jetonLook, lisLook, LOOK_DEFAUT, type Look } from './compagnon';
import { EV_SETTINGS, loadSettings, saveSettings } from './storage';
import { fetchApparence, syncApparence } from './sync';
import { habille } from './voyage';

let jeton = loadSettings().apparence;
let look = lisLook(jeton);
let charge: string | null = null;
const abonnes = new Set<() => void>();
habille(look);

function pose(j: string) {
  if (j === jeton) return;
  jeton = j;
  look = lisLook(j);
  habille(look);
  for (const f of [...abonnes]) f();
  const s = loadSettings();
  if (s.apparence !== j) saveSettings({ ...s, apparence: j });
}

// « Tout effacer » dans les paramètres : le compagnon redevient le renard
window.addEventListener(EV_SETTINGS, () => {
  const j = loadSettings().apparence;
  if (j !== jeton) pose(j);
});

function lis(pseudo: string) {
  if (!pseudo || pseudo === 'Vous' || pseudo === charge) return;
  const change = charge !== null;
  charge = pseudo;
  // un autre pseudo n'hérite pas de l'apparence du précédent
  if (change) pose('');
  void fetchApparence(pseudo).then((r) => {
    if (r && charge === pseudo) pose(r);
  });
}

export function useApparence(pseudo: string): Look {
  useEffect(() => lis(pseudo), [pseudo]);
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => look,
  );
}

export function choisisApparence(pseudo: string, l: Look) {
  pose(jetonLook(l));
  void syncApparence(pseudo, jetonLook(l));
}

/** Apparence d'un autre joueur, pour son profil ; `null` : inconnue */
export function useApparenceDe(pseudo: string | null): Look | null {
  const [r, setR] = useState<Look | null>(null);
  useEffect(() => {
    let vivant = true;
    setR(null);
    if (pseudo) void fetchApparence(pseudo).then((j) => vivant && setR(j ? lisLook(j) : LOOK_DEFAUT));
    return () => {
      vivant = false;
    };
  }, [pseudo]);
  return r;
}
