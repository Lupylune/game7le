import { jetonDe } from './depart';
import { supabase } from './supabase';
import type { RunRecord } from './storage';
import type { RunPourStats } from './stats';
import type { Enregistrement } from './enregistrement';

/** Pseudo dont un run du jour ou de la semaine n'a pas pu être enregistré. */
export const K_REFUSES = 'game7le:runs-refuses';

/**
 * Envoie un run au classement global Supabase (best-effort, non-bloquant).
 * Le local reste la source de vérité : si le backend est absent, injoignable,
 * ou en erreur, l'app continue de fonctionner normalement.
 */
export async function syncRun(pseudo: string, run: RunRecord, defi = false): Promise<void> {
  if (!supabase) return;
  try {
    const { error } = await supabase.rpc('submit_run', {
      p_pseudo: pseudo,
      p_date: run.date,
      p_total_ms: Math.round(run.totalMs),
      p_lines: run.lines,
      p_flawless: run.flawless,
      p_en_direct: run.enDirect ?? true,
      p_defi: defi,
    });
    // Réseau coupé (pas de code) ou trop de monde sur cette connexion : `compte.ts`
    // le renverra. Les autres refus sont définitifs.
    if (error && run.enDirect && (!error.code || error.message.includes('trop de soumissions')))
      localStorage.setItem(K_REFUSES, pseudo);
  } catch {
    // silencieux : le run est déjà enregistré en local
  }
}

/**
 * Envoie l'enregistrement d'un run en direct, pour que les autres joueurs
 * puissent le revoir depuis le classement. À appeler **après** `syncRun` : le
 * serveur ne l'accepte que si le run en direct correspondant (même pseudo,
 * même jour, même temps) est déjà enregistré. Best-effort, comme le reste.
 */
export async function syncEnregistrement(pseudo: string, enr: Enregistrement): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.rpc('submit_replay', {
      p_pseudo: pseudo,
      p_date: enr.date,
      p_defi: enr.defi,
      p_total_ms: Math.round(enr.totalMs),
      p_data: enr,
    });
  } catch {
    // silencieux : l'enregistrement reste revoyable en local
  }
}

/**
 * Enregistrement du run en direct d'un pseudo pour un jour (ou un lundi de
 * défi). `null` si le backend est absent, si la table n'existe pas encore ou
 * si ce run n'a pas d'enregistrement (ancien run, purge, envoi échoué).
 */
export async function fetchEnregistrement(
  pseudo: string,
  date: string,
  defi: boolean,
): Promise<Enregistrement | null> {
  if (!supabase) return null;
  try {
    // Tant que le défi se joue, le serveur ne la donne qu'à qui l'a terminé
    const { data, error } = await supabase.rpc('relit_run', {
      p_pseudo: pseudo,
      p_date: date,
      p_defi: defi,
      p_jeton: jetonDe(date, defi),
    });
    if (error || !data) return null;
    return data as Enregistrement;
  } catch {
    return null;
  }
}

/**
 * Pseudos dont le run en direct d'un jour (ou d'un lundi de défi) a un
 * enregistrement côté serveur — pour n'afficher l'icône « revoir » du
 * classement que là où elle mène quelque part. `null` si le backend est absent
 * ou en erreur.
 */
export async function fetchPseudosRevoyables(
  date: string,
  defi: boolean,
): Promise<Set<string> | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.rpc('pseudos_revoyables', { p_date: date, p_defi: defi });
    if (error || !data) return null;
    return new Set(data as string[]);
  } catch {
    return null;
  }
}

/**
 * Enregistre le badge choisi par un pseudo (picto affiché à côté du nom dans
 * le classement global). Best-effort et totalement isolé de `submit_run` : si
 * le backend n'a pas encore la RPC `set_badge` (migration non appliquée),
 * l'appel échoue silencieusement et la soumission des runs n'est pas affectée.
 */
export async function syncBadge(pseudo: string, badge: string): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.rpc('set_badge', { p_pseudo: pseudo, p_badge: badge });
  } catch {
    // silencieux : le choix reste dans les réglages locaux
  }
}

/**
 * Apparence du compagnon choisie par un pseudo (`jetonLook`). Même contrat que
 * `syncBadge` : isolée, best-effort, sans effet si la migration n'est pas passée.
 */
export async function syncApparence(pseudo: string, apparence: string): Promise<void> {
  if (!supabase) return;
  try {
    await supabase.rpc('set_apparence', { p_pseudo: pseudo, p_apparence: apparence });
  } catch {
    // silencieux : le choix reste dans les réglages locaux
  }
}

/** Apparence d'un pseudo ; `null` si elle n'est pas connue (ou pas de backend). */
export async function fetchApparence(pseudo: string): Promise<string | null> {
  if (!supabase) return null;
  try {
    const { data, error } = await supabase.from('comptes').select('apparence').eq('pseudo', pseudo).maybeSingle();
    if (error || !data) return null;
    return (data as { apparence: string | null }).apparence;
  } catch {
    return null;
  }
}

/**
 * Badges choisis par un ensemble de pseudos (pour les afficher dans le
 * classement). Lecture best-effort de `comptes.badge` : `null` si le backend
 * est absent ou si la colonne n'existe pas encore — dans ce cas le classement
 * s'affiche simplement sans les badges des autres joueurs.
 */
export async function fetchBadges(pseudos: string[]): Promise<Record<string, string> | null> {
  if (!supabase || pseudos.length === 0) return null;
  try {
    const { data, error } = await supabase
      .from('comptes')
      .select('pseudo, badge')
      .in('pseudo', pseudos);
    if (error || !data) return null;
    const out: Record<string, string> = {};
    for (const r of data as { pseudo: string; badge: string | null }[])
      if (r.badge) out[r.pseudo] = r.badge;
    return out;
  } catch {
    return null;
  }
}

/**
 * Historique des runs d'un pseudo, tous appareils confondus (Supabase).
 * `null` si le backend est absent/injoignable : l'appelant retombe alors sur
 * l'historique local du navigateur.
 */
async function fetchHistoriqueParPseudo(
  pseudo: string,
  defi: boolean,
): Promise<RunPourStats[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('runs')
    .select('date, total_ms, lines, flawless, finished_at, en_direct')
    .eq('pseudo', pseudo)
    .eq('defi', defi)
    .order('date', { ascending: true });
  if (error || !data) return null;
  return data.map((r) => ({
    date: r.date,
    totalMs: r.total_ms,
    lines: r.lines,
    flawless: r.flawless,
    finishedAt: r.finished_at ? Date.parse(r.finished_at) : undefined,
    enDirect: r.en_direct,
  }));
}

export function fetchRunsParPseudo(pseudo: string): Promise<RunPourStats[] | null> {
  return fetchHistoriqueParPseudo(pseudo, false);
}

/** Historique des défis hebdomadaires difficiles d'un pseudo (voir `fetchRunsParPseudo`). */
export function fetchDefisParPseudo(pseudo: string): Promise<RunPourStats[] | null> {
  return fetchHistoriqueParPseudo(pseudo, true);
}
