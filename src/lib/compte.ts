/**
 * Connexion facultative (Google ou lien reçu par e-mail, sans mot de passe),
 * portée par Supabase Auth. Elle ne sert qu'à une chose : réserver un pseudo et
 * le retrouver sur un autre appareil. Sans elle, tout se joue comme avant.
 *
 * Rien ne s'affiche tant que le serveur n'est pas prêt : `verifie()` demande à
 * Supabase quels moyens de connexion sont ouverts, et à la base si la migration
 * (`etat_pseudo` dans schema.sql) est passée.
 */
import { useSyncExternalStore } from 'react';
import type { User } from '@supabase/supabase-js';
import { lundiStr, todayStr } from './rng';
import { EV_SETTINGS, loadDefis, loadRuns, loadSettings, saveSettings, type RunRecord } from './storage';
import { supabase } from './supabase';
import { loadEnregistrement } from './enregistrement';
import { fetchDefisParPseudo, fetchRunsParPseudo, K_REFUSES, syncEnregistrement, syncRun } from './sync';
import { dit } from './langue';

export type Moyen = 'google' | 'email';

export interface EtatCompte {
  /** Moyens de connexion ouverts ; vide : la connexion n'existe pas ici. */
  moyens: Moyen[];
  connecte: boolean;
  email: string;
  /** Pseudo réservé par ce compte ; `null` : aucun ; `undefined` : pas encore su. */
  pseudo: string | null | undefined;
  /** Le pseudo de ce navigateur appartient à un compte qui n'est pas connecté ici :
   *  ses runs seraient refusés par le serveur. */
  verrouille: boolean;
  /** Fenêtre du compte ouverte ? */
  ouvert: boolean;
  /** Retour de connexion raté (lien périmé…), à dire dans la fenêtre. */
  erreur: string;
}

const K_MOYENS = 'game7le:connexion';
const SANS_PSEUDO = 'Vous';

/** Dernière réponse connue, pour que le bouton n'apparaisse pas en retard. */
function moyensConnus(): Moyen[] {
  if (!supabase) return [];
  try {
    return (localStorage.getItem(K_MOYENS) ?? '')
      .split(',')
      .filter((m): m is Moyen => m === 'google' || m === 'email');
  } catch {
    return [];
  }
}

let etat: EtatCompte = {
  moyens: moyensConnus(),
  connecte: false,
  email: '',
  pseudo: undefined,
  verrouille: false,
  ouvert: false,
  erreur: '',
};
const abonnes = new Set<() => void>();

function pose(p: Partial<EtatCompte>) {
  etat = { ...etat, ...p };
  for (const f of [...abonnes]) f();
}

export function useCompte(): EtatCompte {
  return useSyncExternalStore(
    (f) => {
      abonnes.add(f);
      return () => abonnes.delete(f);
    },
    () => etat,
  );
}

export const ouvreCompte = () => pose({ ouvert: true });
export const fermeCompte = () => pose({ ouvert: false, erreur: '' });

/** État d'un pseudo côté serveur ; `null` si on ne peut pas le savoir. */
export type EtatPseudo = 'libre' | 'connu' | 'moi' | 'pris';
export async function etatPseudo(pseudo: string): Promise<EtatPseudo | null> {
  if (!supabase || etat.moyens.length === 0) return null;
  try {
    const demande = supabase.rpc('etat_pseudo', { p_pseudo: pseudo });
    // un serveur qui traîne ne doit pas empêcher de choisir son pseudo
    const limite = new Promise<null>((r) => setTimeout(() => r(null), 3000));
    const r = await Promise.race([demande, limite]);
    return r && !r.error ? (r.data as EtatPseudo) : null;
  } catch {
    return null;
  }
}

async function verifie(): Promise<void> {
  if (!supabase) return;
  try {
    const [reglages, base] = await Promise.all([
      fetch(`${import.meta.env.VITE_SUPABASE_URL}/auth/v1/settings`, {
        headers: { apikey: import.meta.env.VITE_SUPABASE_ANON_KEY ?? '' },
      }).then((r) => (r.ok ? r.json() : null)),
      supabase.rpc('etat_pseudo', { p_pseudo: loadSettings().pseudo }),
    ]);
    // coupure passagère : on garde ce qu'on savait ; fonction absente : on masque
    if (!reglages || (base.error && base.error.code !== 'PGRST202')) return;
    const ouverts = reglages.external ?? {};
    const moyens = base.error ? [] : (['google', 'email'] as const).filter((m) => ouverts[m]);
    localStorage.setItem(K_MOYENS, moyens.join(','));
    pose({ moyens });
    await verifieVerrou();
  } catch {
    // hors ligne
  }
}

let dernierPseudo = '';
async function verifieVerrou(): Promise<void> {
  const pseudo = loadSettings().pseudo;
  dernierPseudo = pseudo;
  const e = pseudo === SANS_PSEUDO ? null : await etatPseudo(pseudo);
  if (dernierPseudo !== pseudo) return;
  if (e === 'pris') localStorage.setItem(K_REFUSES, pseudo);
  pose({ verrouille: e === 'pris' });
}

/**
 * Renvoie les runs en direct du jour et de la semaine que le serveur n'a pas :
 * joués ici sous un pseudo réservé avant de s'être connecté, coupure de réseau,
 * trop d'envois depuis la même connexion. Un run qu'il a déjà n'est pas renvoyé,
 * il en ferait un rejeu d'archive.
 */
async function renvoieRefuses(pseudo: string) {
  if (localStorage.getItem(K_REFUSES) !== pseudo) return;
  const jour = loadRuns().find((r) => r.date === todayStr() && r.enDirect);
  const defi = loadDefis().find((r) => r.date === lundiStr() && r.enDirect);
  const [runs, defis] = await Promise.all([fetchRunsParPseudo(pseudo), fetchDefisParPseudo(pseudo)]);
  if (!runs || !defis) return;
  localStorage.removeItem(K_REFUSES);
  const renvoie = async (run: RunRecord, estDefi: boolean) => {
    await syncRun(pseudo, run, estDefi);
    const enr = loadEnregistrement(run.date, estDefi);
    if (enr && enr.totalMs === run.totalMs) await syncEnregistrement(pseudo, enr);
  };
  if (jour && !runs.some((r) => r.date === jour.date && r.enDirect)) await renvoie(jour, false);
  if (defi && !defis.some((r) => r.date === defi.date && r.enDirect)) await renvoie(defi, true);
}

/** Pseudo verrouillé : il faut d'abord se connecter, `adopte()` s'en chargera. */
function retente() {
  if (!etat.verrouille) void renvoieRefuses(loadSettings().pseudo);
}

/** Le compte a un pseudo : ce navigateur joue désormais sous ce nom. */
function adopte(pseudo: string) {
  const s = loadSettings();
  if (s.pseudo !== pseudo) saveSettings({ ...s, pseudo });
  else void renvoieRefuses(pseudo);
  pose({ pseudo, verrouille: false });
}

let utilisateur: string | null = null;
async function surSession(user: User | null, retour: boolean) {
  if (!supabase) return;
  if (!user) {
    utilisateur = null;
    pose({ connecte: false, email: '', pseudo: undefined });
    return;
  }
  pose({ connecte: true, email: user.email ?? '' });
  if (utilisateur === user.id) return; // simple renouvellement du jeton
  utilisateur = user.id;
  if (!etat.verrouille) await verifieVerrou();
  const { data, error } = await supabase.rpc('mon_pseudo');
  if (utilisateur !== user.id) return;
  if (error) {
    utilisateur = null; // on redemandera au prochain signe de la session
    return;
  }
  if (data) adopte(data as string);
  // Première connexion : il reste à choisir le pseudo à réserver
  else pose({ pseudo: null, ouvert: true });
  if (data && retour) pose({ ouvert: false });
}

/* ===== Google sans détour par Supabase =====
 *
 * Google affiche au joueur le domaine vers lequel il le renvoie. En passant par
 * Supabase, ce serait « xxxx.supabase.co » : sur le site publié, on demande donc
 * à Google de revenir ici avec un jeton d'identité, que Supabase vérifie. Le
 * site doit figurer dans les URI de redirection du client Google. Ailleurs (dev,
 * copie du projet), on garde le détour. L'identifiant du client est public.
 */
const SITE_GOOGLE = 'game7le.lupy.workers.dev';
const CLIENT_GOOGLE = '6195060614-lufpukpdd6amq3lspm5paqfne0u8tqje.apps.googleusercontent.com';
const retourApres = () => `${window.location.origin}/`;
const K_DEPART = 'game7le:depart-google';

const hexa = (o: Uint8Array) => [...o].map((b) => b.toString(16).padStart(2, '0')).join('');
const alea = () => hexa(crypto.getRandomValues(new Uint8Array(24)));

async function partChezGoogle(): Promise<void> {
  const depart = { state: alea(), nonce: alea() };
  // Google ne reçoit que l'empreinte ; Supabase la compare à l'original
  const empreinte = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(depart.nonce));
  sessionStorage.setItem(K_DEPART, JSON.stringify(depart));
  const demande = new URLSearchParams({
    client_id: CLIENT_GOOGLE,
    redirect_uri: retourApres(),
    response_type: 'id_token',
    scope: 'openid email profile',
    nonce: hexa(new Uint8Array(empreinte)),
    state: depart.state,
    prompt: 'select_account',
  });
  window.location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${demande}`);
}

async function lisRetourGoogle(): Promise<void> {
  const p = new URLSearchParams(window.location.hash.slice(1));
  if (!p.has('state') || !(p.has('id_token') || p.has('error'))) return;
  window.history.replaceState(window.history.state, '', window.location.pathname);
  let depart: { state?: string; nonce?: string } = {};
  try {
    depart = JSON.parse(sessionStorage.getItem(K_DEPART) ?? '{}');
    sessionStorage.removeItem(K_DEPART);
  } catch {
    // traité comme un départ inconnu
  }
  if (p.get('error') === 'access_denied') return; // annulé par le joueur
  const token = p.get('id_token');
  // Un jeton que ce navigateur n'a pas demandé connecterait au compte d'un autre
  const attendu = !!depart.state && depart.state === p.get('state');
  const r =
    token && attendu
      ? await supabase?.auth.signInWithIdToken({ provider: 'google', token, nonce: depart.nonce })
      : null;
  if (!r || r.error) pose({ ouvert: true, erreur: dit("La connexion n'a pas abouti. Réessayez.", "Signing in didn't work. Try again.") });
}

/* Erreurs renvoyées dans l'adresse par Supabase (lien périmé, refus chez Google) */
function lisErreur() {
  const p = new URLSearchParams(window.location.hash.slice(1) || window.location.search);
  if (!p.has('error') || !(p.has('error_description') || p.has('error_code'))) return;
  window.history.replaceState(window.history.state, '', window.location.pathname);
  const annule = p.get('error') === 'access_denied' && p.get('error_code') !== 'otp_expired';
  if (annule) return;
  pose({
    ouvert: true,
    erreur:
      p.get('error_code') === 'otp_expired'
        ? dit("Ce lien n'est plus valable : il ne sert qu'une fois et expire vite. Demandez-en un nouveau.", 'This link is no longer valid: it works only once and expires quickly. Ask for a new one.')
        : dit("La connexion n'a pas abouti. Réessayez.", "Signing in didn't work. Try again."),
  });
}

if (supabase) {
  void lisRetourGoogle();
  lisErreur();
  supabase.auth.onAuthStateChange((ev, session) => {
    // Hors du rappel : y attendre Supabase bloquerait son propre verrou
    setTimeout(() => void surSession(session?.user ?? null, ev === 'SIGNED_IN'), 0);
  });
  void verifie().then(retente);
  window.addEventListener('online', retente);
  setInterval(retente, 10 * 60_000);
  let vu = loadSettings().pseudo;
  window.addEventListener(EV_SETTINGS, () => {
    const p = loadSettings().pseudo;
    if (p === vu) return;
    vu = p;
    if (!etat.connecte) void verifieVerrou();
  });
}

/** Ces fonctions renvoient le message à afficher, ou '' si tout va bien. */
export async function connecteGoogle(): Promise<string> {
  if (window.location.hostname === SITE_GOOGLE) {
    try {
      await partChezGoogle();
      return '';
    } catch {
      // stockage ou chiffrement indisponible : on passe par Supabase
    }
  }
  const r = await supabase?.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo: retourApres() },
  });
  return !r || r.error ? dit("Google n'a pas répondu. Réessayez.", 'Google did not respond. Try again.') : '';
}

export async function envoieLien(email: string): Promise<string> {
  const r = await supabase?.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: retourApres() },
  });
  if (r && !r.error) return '';
  if (r?.error?.status === 429) return dit('Trop de liens demandés. Patientez un peu avant de réessayer.', 'Too many links requested. Wait a little before trying again.');
  if (r?.error?.code === 'email_address_invalid' || r?.error?.code === 'validation_failed')
    return dit("Cette adresse n'est pas valable.", 'This address is not valid.');
  return dit("L'e-mail n'a pas pu partir. Réessayez plus tard.", 'The email could not be sent. Try again later.');
}

export async function reservePseudo(pseudo: string): Promise<string> {
  const r = await supabase?.rpc('lie_pseudo', { p_pseudo: pseudo });
  if (r && !r.error) {
    adopte(pseudo);
    return '';
  }
  const m = r?.error?.message ?? '';
  if (m.includes('protege')) return dit('Ce pseudo est déjà réservé par un autre compte.', 'This username is already reserved by another account.');
  if (m.includes('invalide')) return dit("Ce pseudo n'est pas valable.", 'This username is not valid.');
  if (m.includes('deja lie')) return dit('Ce compte a déjà un pseudo. Rechargez la page.', 'This account already has a username. Reload the page.');
  return dit("Le pseudo n'a pas pu être réservé. Réessayez.", 'The username could not be reserved. Try again.');
}

/** Sur cet appareil seulement. Le pseudo est réservé : il faut en choisir un
 *  autre pour rejouer sans compte. */
export async function deconnecte(): Promise<void> {
  const reserve = etat.pseudo;
  await supabase?.auth.signOut({ scope: 'local' });
  utilisateur = null;
  pose({ connecte: false, email: '', pseudo: undefined, verrouille: false, ouvert: false });
  if (reserve) saveSettings({ ...loadSettings(), pseudo: SANS_PSEUDO, badge: '', apparence: '' });
}

/** Le pseudo redevient libre : on continue de jouer sous ce nom, sans compte. */
export async function supprimeCompte(): Promise<string> {
  const r = await supabase?.rpc('supprime_mon_compte');
  if (!r || r.error) return dit("Le compte n'a pas pu être supprimé. Réessayez.", 'The account could not be deleted. Try again.');
  await supabase?.auth.signOut({ scope: 'local' });
  utilisateur = null;
  pose({ connecte: false, email: '', pseudo: undefined, verrouille: false, ouvert: false });
  return '';
}
