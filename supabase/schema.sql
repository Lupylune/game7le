-- Schéma Supabase pour Game7le : comptes (pseudos) + runs (résultats quotidiens).
-- À exécuter dans l'éditeur SQL du projet Supabase (Database → SQL Editor).
-- Rejouable tel quel sur une base existante (créations conditionnelles,
-- migrations idempotentes, policies et fonction recréées).

create table if not exists comptes (
  pseudo text primary key check (char_length(pseudo) between 2 and 20),
  created_at timestamptz not null default now(),
  -- Badge (achievement) choisi comme picto affiché à côté du pseudo dans le
  -- classement. Token « id » ou « id:niveau » (voir src/lib/badges.ts).
  badge text
);
-- Migration d'une base créée sans la colonne badge. Idempotente.
alter table comptes add column if not exists badge text;
-- Compagnon et accessoires choisis au vestiaire, « compagnon.coiffe.tenue.effet »
-- (voir src/lib/compagnon.ts). Idempotent.
alter table comptes add column if not exists apparence text;

create table if not exists runs (
  pseudo text not null references comptes (pseudo) on delete cascade,
  date date not null,
  total_ms integer not null check (total_ms >= 0),
  lines jsonb not null,
  flawless boolean not null default false,
  -- Joué le jour même du puzzle (false : archive rejouée après coup). Une
  -- ligne par jour ET par type : le meilleur temps en direct et le meilleur
  -- temps en archive coexistent sans s'écraser.
  en_direct boolean not null default true,
  -- Défi hebdomadaire difficile (date = lundi de la semaine) ; false = run
  -- quotidien classique. Dimension supplémentaire de la PK : un défi et un
  -- run quotidien du même jour coexistent.
  defi boolean not null default false,
  finished_at timestamptz not null default now(),
  primary key (pseudo, date, en_direct, defi)
);

-- Migration d'une base créée avec un ancien schéma (une ligne par jour sans
-- en_direct, puis sans defi) : ajout des colonnes manquantes, reclassement
-- d'après finished_at, élargissement de la PK. Idempotente ; sans effet sur
-- une base neuve.
--
-- Le reclassement en_direct = (finished_at::date = date) n'est valable que
-- pour l'ancien schéma sans en_direct (une ligne par jour) : sous le modèle
-- en_direct, un rejeu du jour même est légitimement en archive (en_direct =
-- false) alors que son finished_at tombe le jour du puzzle. Le rejouer casse
-- donc la PK (collision avec le vrai run en direct). On ne l'exécute qu'à la
-- toute première transition, détectée par l'absence préalable de la colonne.
do $$
declare
  v_avait_en_direct boolean := exists (
    select 1 from information_schema.columns
    where table_schema = 'public' and table_name = 'runs' and column_name = 'en_direct'
  );
begin
  alter table runs add column if not exists en_direct boolean not null default true;
  alter table runs add column if not exists defi boolean not null default false;
  if not v_avait_en_direct then
    update runs set en_direct = ((finished_at at time zone 'Europe/Paris')::date = date);
  end if;
end $$;
alter table runs drop constraint if exists runs_pkey;
alter table runs add primary key (pseudo, date, en_direct, defi);

-- Chrono confirmé par le serveur (voir commence_run) : null = run d'avant ce
-- contrôle, ou rejeu d'archive, sur lequel il n'y a rien à dire.
alter table runs add column if not exists verifie boolean;

alter table comptes enable row level security;
alter table runs enable row level security;

-- Lecture publique : classement global, aucune donnée sensible.
drop policy if exists "comptes: lecture publique" on comptes;
drop policy if exists "runs: lecture publique" on runs;
create policy "comptes: lecture publique" on comptes for select using (true);
create policy "runs: lecture publique" on runs for select using (true);

-- Pas de policy insert/update/delete sur les tables : les écritures ne passent
-- que par les fonctions SECURITY DEFINER ci-dessous. Jouer ne demande pas de
-- compte : un pseudo libre reste ouvert à qui le tape. Un pseudo lié à un compte
-- (Supabase Auth, Google ou lien par e-mail) n'accepte plus que les écritures
-- de son propriétaire.

-- Table privée (RLS sans policy, aucun accès par l'API) : qui possède quel
-- pseudo. L'adresse e-mail, elle, reste dans auth.users. Un compte = un pseudo.
create table if not exists proprietaires (
  pseudo text primary key references comptes (pseudo) on delete cascade,
  user_id uuid not null unique references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table proprietaires enable row level security;
revoke all on table proprietaires from anon, authenticated;

-- Quota de soumissions par adresse IP et par heure : borne le débit d'un
-- spammeur (pollution du 2026-07-18 : ~4 runs/s sous des pseudos aléatoires).
-- Table privée (RLS activée sans policy : aucun accès par l'API publique),
-- seule compte_quota() y écrit ; purge opportuniste à chaque appel, au-delà
-- de 2 h.
create table if not exists quota_ip (
  ip text not null,
  heure timestamptz not null,
  runs integer not null default 0,
  pseudos integer not null default 0,
  primary key (ip, heure)
);
alter table quota_ip add column if not exists departs integer not null default 0;
alter table quota_ip enable row level security;

-- Adresse de l'appelant ; null hors API (tests SQL locaux). `x-forwarded-for`
-- commence par ce que l'appelant a bien voulu y mettre : on lit d'abord
-- `cf-connecting-ip`, que Cloudflare, placé devant Supabase, réécrit toujours.
-- En IPv6 un seul abonné dispose de tout un /64 : c'est lui que l'on compte.
create or replace function ip_client() returns text
language plpgsql
stable
set search_path = public
as $$
declare
  v_entetes json := coalesce(nullif(current_setting('request.headers', true), ''), '{}')::json;
  v_ip text := trim(coalesce(
    nullif(v_entetes->>'cf-connecting-ip', ''),
    split_part(v_entetes->>'x-forwarded-for', ',', 1)
  ));
begin
  if v_ip is null or v_ip = '' then
    return null;
  end if;
  if family(v_ip::inet) = 6 then
    return network(set_masklen(v_ip::inet, 64))::text;
  end if;
  return host(v_ip::inet);
exception
  when invalid_text_representation then return left(v_ip, 64);
end;
$$;
revoke all on function ip_client() from public, anon, authenticated;

-- 100 runs, 40 nouveaux pseudos et 150 départs max par heure et par adresse :
-- une classe entière ou un opérateur mobile partagent la même, un script s'y
-- arrête quand même. À appeler par toute fonction qui peut créer un pseudo,
-- avant de le créer. Un départ seul (p_departs) ne crée pas de pseudo.
drop function if exists compte_quota(text, integer);
create or replace function compte_quota(p_pseudo text, p_runs integer, p_departs integer default 0) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ip text := ip_client();
  v_nouveau boolean := p_departs = 0 and not exists (select 1 from comptes where pseudo = p_pseudo);
  v_runs integer;
  v_pseudos integer;
  v_departs integer;
begin
  if v_ip is null or (p_runs = 0 and p_departs = 0 and not v_nouveau) then
    return;
  end if;
  delete from quota_ip where heure < now() - interval '2 hours';
  insert into quota_ip as q (ip, heure, runs, pseudos, departs)
    values (v_ip, date_trunc('hour', now()), p_runs, v_nouveau::int, p_departs)
  on conflict (ip, heure) do update
    set runs = q.runs + excluded.runs, pseudos = q.pseudos + excluded.pseudos,
        departs = q.departs + excluded.departs
  returning q.runs, q.pseudos, q.departs into v_runs, v_pseudos, v_departs;
  if v_runs > 100 or v_pseudos > 40 or v_departs > 150 then
    raise exception 'trop de soumissions';
  end if;
end;
$$;
revoke all on function compte_quota(text, integer, integer) from public, anon, authenticated;

-- Ce qu'un pseudo donne à lire : sans casse, sans espaces ni caractères
-- invisibles, lettres cyrilliques et grecques ramenées à leurs sosies latins.
create or replace function cle_pseudo(p_pseudo text) returns text
language sql
immutable
set search_path = public
as $$
  select translate(
    lower(regexp_replace(
      normalize(p_pseudo, NFKC),
      '[[:space:]\u00AD\u034F\u061C\u115F\u1160\u180E\u200B-\u200F\u2028-\u202E\u2060-\u206F\u3164\uFE00-\uFE0F\uFEFF\uFFA0]',
      '', 'g')),
    'аеорсухіјѕαον', 'aeopcyxijsaov');
$$;
revoke all on function cle_pseudo(text) from public, anon, authenticated;

-- Un pseudo jamais vu qui se lit comme le pseudo réservé d'un autre, ou qui ne
-- se lit pas du tout. Ceux qui jouaient déjà gardent le leur.
create or replace function pseudo_sosie(p_pseudo text) returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (select 1 from comptes where pseudo = p_pseudo)
    and (
      cle_pseudo(p_pseudo) = ''
      or exists (
        select 1 from proprietaires
        where cle_pseudo(pseudo) = cle_pseudo(p_pseudo) and user_id is distinct from auth.uid()
      )
    );
$$;
revoke all on function pseudo_sosie(text) from public, anon, authenticated;

-- Garde commune à toutes les écritures sous un pseudo (déjà passé par trim).
create or replace function exige_pseudo_ouvert(p_pseudo text) returns void
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if exists (
    select 1 from proprietaires
    where pseudo = p_pseudo and user_id is distinct from auth.uid()
  ) or pseudo_sosie(p_pseudo) then
    raise exception 'pseudo protege';
  end if;
end;
$$;
revoke all on function exige_pseudo_ouvert(text) from public, anon, authenticated;

-- Ce pseudo est-il utilisable par l'appelant ? 'libre' (jamais vu), 'connu'
-- (déjà joué, sans propriétaire), 'moi' ou 'pris' (réservé, ou sosie d'un pseudo
-- réservé). Sert aussi au client à
-- savoir que la migration est passée.
create or replace function etat_pseudo(p_pseudo text) returns text
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select case when user_id = auth.uid() then 'moi' else 'pris' end
       from proprietaires where pseudo = trim(p_pseudo)),
    (select 'connu' from comptes where pseudo = trim(p_pseudo)),
    (select 'pris' where pseudo_sosie(trim(p_pseudo))),
    'libre'
  );
$$;
revoke all on function etat_pseudo(text) from public;
grant execute on function etat_pseudo(text) to anon, authenticated;

-- Pseudo du compte connecté ; null s'il n'en a pas encore.
create or replace function mon_pseudo() returns text
language sql
stable
security definer
set search_path = public
as $$
  select pseudo from proprietaires where user_id = auth.uid();
$$;
revoke all on function mon_pseudo() from public, anon;
grant execute on function mon_pseudo() to authenticated;

-- Lie un pseudo au compte connecté, une fois pour toutes. Un pseudo déjà joué
-- mais sans propriétaire peut être repris : rien ne prouve à qui il était, le
-- premier à se connecter l'obtient (à rendre à la main en cas de litige, en
-- supprimant sa ligne de proprietaires).
create or replace function lie_pseudo(p_pseudo text) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'non connecte';
  end if;
  p_pseudo := trim(p_pseudo);
  if p_pseudo is null or char_length(p_pseudo) not between 2 and 20
     or p_pseudo ~ '[[:cntrl:]]' or p_pseudo = 'Vous' then
    raise exception 'pseudo invalide';
  end if;
  if exists (select 1 from proprietaires where user_id = auth.uid()) then
    raise exception 'compte deja lie';
  end if;
  perform exige_pseudo_ouvert(p_pseudo);
  perform compte_quota(p_pseudo, 0);
  insert into comptes (pseudo) values (p_pseudo) on conflict (pseudo) do nothing;
  insert into proprietaires (pseudo, user_id) values (p_pseudo, auth.uid());
exception
  when unique_violation then raise exception 'pseudo protege';
end;
$$;
revoke all on function lie_pseudo(text) from public, anon;
grant execute on function lie_pseudo(text) to authenticated;

-- Efface le compte connecté (adresse e-mail comprise). Le pseudo redevient
-- libre et ses temps restent au classement.
create or replace function supprime_mon_compte() returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'non connecte';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
revoke all on function supprime_mon_compte() from public, anon;
grant execute on function supprime_mon_compte() to authenticated;

-- Départ et arrivée d'un run en direct, à l'heure du serveur. Le navigateur
-- reste seul à chronométrer ; ceci dit seulement si son temps est plausible :
-- un run annoncé en 2 min a-t-il commencé il y a 2 min ? Table privée. Seul le
-- premier départ d'un pseudo compte : recommencer après avoir vu les grilles
-- (données effacées, autre appareil) garde l'heure du premier. Le jeton, tiré par
-- le navigateur, prouve plus tard qu'on est bien celui qui a joué.
create table if not exists departs (
  pseudo text not null,
  date date not null,
  defi boolean not null,
  jeton uuid not null unique,
  debut timestamptz not null default now(),
  fin timestamptz,
  primary key (pseudo, date, defi)
);
alter table departs enable row level security;
revoke all on table departs from anon, authenticated;

-- Le défi (jour, ou semaine à partir de son lundi) se joue-t-il encore ?
create or replace function defi_en_cours(p_date date, p_defi boolean) returns boolean
language sql
stable
set search_path = public
as $$
  select case when p_defi then p_date + 6 else p_date end >= (now() at time zone 'Europe/Paris')::date;
$$;

create or replace function commence_run(p_pseudo text, p_date date, p_defi boolean, p_jeton uuid) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_aujourdhui date := (now() at time zone 'Europe/Paris')::date;
begin
  p_pseudo := trim(p_pseudo);
  if p_pseudo is null or p_jeton is null or char_length(p_pseudo) not between 2 and 24
     or p_date is null or p_defi is null
     or p_date > v_aujourdhui or not defi_en_cours(p_date, p_defi)
     or (p_defi and extract(isodow from p_date) <> 1) then
    raise exception 'depart invalide';
  end if;
  perform exige_pseudo_ouvert(p_pseudo);
  perform compte_quota(p_pseudo, 0, 1);
  delete from departs where date < v_aujourdhui - 14;
  insert into departs (pseudo, date, defi, jeton) values (p_pseudo, p_date, p_defi, p_jeton)
  on conflict do nothing;
end;
$$;
revoke all on function commence_run(text, date, boolean, uuid) from public;
grant execute on function commence_run(text, date, boolean, uuid) to anon, authenticated;

-- Heure d'arrivée, pour qu'un run envoyé plus tard (coupure, quota) ne paraisse
-- pas avoir traîné. La première reste.
create or replace function finit_run(p_jeton uuid) returns void
language sql
security definer
set search_path = public
as $$
  update departs set fin = now() where jeton = p_jeton and fin is null;
$$;
revoke all on function finit_run(uuid) from public;
grant execute on function finit_run(uuid) to anon, authenticated;

-- Tirage d'un jour ou d'une semaine de défi, recalculé comme dans le navigateur
-- (src/lib/rng.ts : xmur3 puis mulberry32, mélange de Fisher-Yates ; le pool est
-- celui de JEUX dans src/games/index.ts, même ordre et mêmes fenêtres :
-- [id, tirage.depuis, tirage.retire, defi.depuis, defi.retire]). À changer avec
-- lui, sinon les runs sont refusés : `npm test` compare les deux.
create or replace function imul(a bigint, b bigint) returns bigint
language sql
immutable
set search_path = public
as $$
  -- produit sur 32 bits non signés, en deux moitiés pour tenir dans un bigint
  select ((((a * (b >> 16)) & 65535) << 16) + a * (b & 65535)) & 4294967295;
$$;
revoke all on function imul(bigint, bigint) from public, anon, authenticated;

create or replace function tirage(p_date date, p_defi boolean) returns text[]
language plpgsql
immutable
set search_path = public
as $$
declare
  v_jeux constant jsonb := '[
    ["lemot", "2026-07-01", null, "2026-07-13", null],
    ["croises", "2026-07-01", null, "2026-07-13", null],
    ["paire", "2026-07-01", null, null, null],
    ["sudoku", "2026-07-01", null, "2026-07-13", null],
    ["reines", "2026-07-01", null, "2026-07-13", null],
    ["demineur", "2026-07-01", null, "2026-07-13", null],
    ["nonogramme", "2026-07-01", null, "2026-07-13", null],
    ["ratiole", "2026-07-01", null, null, null],
    ["melimelo", "2026-07-01", null, "2026-07-13", null],
    ["chromal", "2026-07-01", null, null, null],
    ["trace", "2026-07-01", null, null, null],
    ["dactylo", "2026-07-01", null, "2026-07-13", null],
    ["echecs", "2026-07-01", null, "2026-07-13", null],
    ["pokedle", "2026-07-01", null, "2026-07-13", null],
    ["atlas", "2026-07-01", null, null, null],
    ["tempo", "2026-08-04", "2026-09-16", "2026-08-10", "2026-09-14"],
    ["ricochet", "2026-09-10", null, "2026-09-14", null],
    ["rafale", "2026-12-29", null, "2027-01-04", null]
  ]';
  v_graine text := 'game7le:' || case when p_defi then 'defi:' else '' end
    || to_char(p_date, 'YYYY-MM-DD') || ':selection';
  v_pool text[];
  v_echange text;
  h bigint;
  a bigint;
  t bigint;
  j integer;
begin
  select array_agg(x->>0 order by n) into v_pool
  from jsonb_array_elements(v_jeux) with ordinality as e(x, n)
  where (x->>(case when p_defi then 3 else 1 end))::date <= p_date
    and coalesce(p_date < (x->>(case when p_defi then 4 else 2 end))::date, true);
  if coalesce(array_length(v_pool, 1), 0) < 7 then
    return null;
  end if;

  h := 1779033703 # length(v_graine);
  for i in 1..length(v_graine) loop
    h := imul(h # ascii(substr(v_graine, i, 1)), 3432918353);
    h := ((h << 13) & 4294967295) | (h >> 19);
  end loop;
  h := imul(h # (h >> 16), 2246822507);
  h := imul(h # (h >> 13), 3266489909);
  a := h # (h >> 16);

  for i in reverse array_length(v_pool, 1) - 1..1 loop
    a := (a + 1831565813) & 4294967295;
    t := imul(a # (a >> 15), 1 | a);
    t := ((t + imul(t # (t >> 7), 61 | t)) & 4294967295) # t;
    t := t # (t >> 14);
    j := (t * (i + 1)) >> 32;
    v_echange := v_pool[i + 1];
    v_pool[i + 1] := v_pool[j + 1];
    v_pool[j + 1] := v_echange;
  end loop;
  return v_pool[1:7];
end;
$$;
revoke all on function tirage(date, boolean) from public, anon, authenticated;

drop function if exists submit_run(text, date, integer, jsonb);
drop function if exists submit_run(text, date, integer, jsonb, boolean);
drop function if exists submit_run(text, date, integer, jsonb, boolean, boolean);

create or replace function submit_run(
  p_pseudo text,
  p_date date,
  p_total_ms integer,
  p_lines jsonb,
  p_flawless boolean default false,
  p_en_direct boolean default true,
  p_defi boolean default false
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_aujourdhui date := (now() at time zone 'Europe/Paris')::date;
  -- Les 18 ids du pool de jeux (src/games/index.ts) — à tenir en phase.
  v_ids constant text[] := array[
    'lemot', 'croises', 'paire', 'sudoku', 'reines', 'demineur', 'nonogramme',
    'ratiole', 'melimelo', 'chromal', 'trace', 'dactylo', 'echecs', 'pokedle', 'atlas',
    'tempo', 'ricochet', 'rafale'
  ];
  -- Pool du défi hebdomadaire difficile : sans paire, ratiole, trace, chromal ni atlas
  -- (src/games/index.ts, JEUX_DEFI) — à tenir en phase.
  v_ids_defi constant text[] := array[
    'lemot', 'croises', 'sudoku', 'reines', 'demineur', 'nonogramme',
    'melimelo', 'dactylo', 'echecs', 'pokedle', 'tempo', 'ricochet', 'rafale'
  ];
  v_pool text[];
  v_ligne jsonb;
  v_somme_ms numeric := 0;
  v_flawless boolean;
  v_direct boolean;
  -- Par épreuve : durée (s) sous laquelle personne ne l'a réussie, prise à un
  -- tiers environ du record, et plus gros bonus possible (s), défi compris.
  -- À revoir quand un barème change (src/games) ; un id absent n'a que les
  -- bornes communes.
  v_bornes constant jsonb := '{
    "lemot": [1, 15], "croises": [6, 10], "paire": [3, 10], "sudoku": [12, 10],
    "reines": [1, 5], "demineur": [12, 30], "nonogramme": [8, 10],
    "ratiole": [3, 21], "melimelo": [2, 8], "chromal": [2, 15],
    "trace": [1, 40], "dactylo": [3, 15], "echecs": [1, 29],
    "pokedle": [1, 15], "atlas": [2, 35], "tempo": [8, 30], "ricochet": [3, 50],
    "rafale": [7, 30]
  }';
  v_somme_adj numeric := 0;
  v_joues text[];
  v_ecoule numeric;
  v_verifie boolean;
begin
  -- Validation serveur : l'API est appelable par n'importe qui avec la clé
  -- anon publique, on ne fait donc confiance à rien de ce qu'envoie le
  -- client. On ne peut pas empêcher une falsification plausible, mais tout payload malformé ou invraisemblable est rejeté.
  -- Les seuils sont volontairement larges : côté client l'envoi est
  -- silencieux (fire-and-forget), un rejet à tort perdrait un run légitime.
  p_pseudo := trim(p_pseudo);
  if p_pseudo is null or char_length(p_pseudo) not between 2 and 20
     or p_pseudo ~ '[[:cntrl:]]' then
    raise exception 'pseudo invalide';
  end if;
  perform exige_pseudo_ouvert(p_pseudo);

  -- Pas de run avant le lancement du jeu ni daté dans le futur.
  if p_date is null or p_date < date '2026-07-01' or p_date > v_aujourdhui then
    raise exception 'date invalide';
  end if;

  -- Défi hebdomadaire : la date est le lundi de la semaine du défi.
  if p_defi and extract(isodow from p_date) <> 1 then
    raise exception 'date invalide';
  end if;

  if p_total_ms is null or p_total_ms not between 0 and 86400000 then
    raise exception 'temps invalide';
  end if;

  perform compte_quota(p_pseudo, 1);

  -- lines : exactement 7 épreuves, payload borné.
  if p_lines is null or jsonb_typeof(p_lines) <> 'array'
     or jsonb_array_length(p_lines) <> 7
     or pg_column_size(p_lines) > 8192 then
    raise exception 'lignes invalides';
  end if;

  v_pool := case when p_defi then v_ids_defi else v_ids end;
  for v_ligne in select jsonb_array_elements(p_lines) loop
    -- Chaque champ est vérifié explicitement ; un champ manquant rend la
    -- condition NULL, d'où le `coalesce(…, false)` qui vaut alors rejet.
    if not coalesce(
      jsonb_typeof(v_ligne) = 'object'
      and v_ligne->>'id' = any (v_pool)
      and v_ligne->>'status' in ('success', 'fail', 'skip')
      and jsonb_typeof(v_ligne->'adjustMs') = 'number'
      and abs((v_ligne->>'adjustMs')::numeric) <= 600000
      and jsonb_typeof(v_ligne->'ms') = 'number'
      -- Durée par épreuve : sous 1 s ce n'est pas un humain qui a joué.
      and (v_ligne->>'ms')::numeric between 1000 and 86400000
      -- Du texte et rien d'autre : le site les affiche tels quels.
      and coalesce(jsonb_typeof(v_ligne->'nom'), 'string') = 'string'
      and coalesce(jsonb_typeof(v_ligne->'detail'), 'string') = 'string'
      and char_length(coalesce(v_ligne->>'nom', '')) <= 40
      and char_length(coalesce(v_ligne->>'detail', '')) <= 200
      and (v_ligne->>'adjustMs')::numeric
        >= -1000 * coalesce((v_bornes->(v_ligne->>'id')->>1)::numeric, 600)
      and (v_ligne->>'status' <> 'success' or (v_ligne->>'ms')::numeric
        >= 1000 * coalesce((v_bornes->(v_ligne->>'id')->>0)::numeric, 1))
    , false) then
      raise exception 'ligne invalide';
    end if;
    v_somme_ms := v_somme_ms + (v_ligne->>'ms')::numeric;
    v_somme_adj := v_somme_adj + (v_ligne->>'adjustMs')::numeric;
  end loop;

  -- 7 épreuves distinctes, et un temps de jeu cumulé humainement plausible.
  if (select count(distinct l->>'id') from jsonb_array_elements(p_lines) l) <> 7 then
    raise exception 'lignes invalides';
  end if;
  -- 30 s cumulées minimum pour 7 épreuves (< 4,3 s/épreuve en moyenne, très
  -- en deçà du record humain plausible ; les runs légitimes observés sont
  -- tous > 50 s). L'attaquant du 2026-07-18 avait recalibré ses payloads
  -- juste au-dessus de l'ancien plancher de 5 s.
  if v_somme_ms < 30000 then
    raise exception 'temps invraisemblable';
  end if;
  -- Le total est la somme des épreuves (RunPage.tsx), à quelques millisecondes
  -- d'arrondi près : un total plus court que ses lignes est inventé.
  if p_total_ms < greatest(0, v_somme_ms + v_somme_adj) - 5000 then
    raise exception 'temps incoherent';
  end if;

  -- Le sans-faute est recalculé côté serveur (mêmes règles que RunPage.tsx) :
  -- le flag client ne peut que le retirer, jamais l'accorder indûment.
  -- Épreuves corsées : le défi difficile laisse 8 minutes au lieu de 5.
  -- Les 7 épreuves sont celles tirées pour cette date, pas celles qui arrangent.
  select array_agg(l->>'id') into v_joues from jsonb_array_elements(p_lines) l;
  if not coalesce(tirage(p_date, p_defi) @> v_joues, false) then
    raise exception 'tirage invalide';
  end if;

  v_flawless := p_flawless
    and p_total_ms < (case when p_defi then 480000 else 300000 end)
    and not exists (
      select 1 from jsonb_array_elements(p_lines) l
      where l->>'status' <> 'success' or (l->>'adjustMs')::numeric > 0
    );

  -- Le flag client est plafonné côté serveur : un run ne peut être « en
  -- direct » que soumis le jour même du puzzle (fuseau de référence du jeu) —
  -- ou dans la semaine du défi pour le défi difficile — et seule la première
  -- tentative compte : tout rejeu bascule dans le créneau archive.
  v_direct := p_en_direct
    and (case
      when p_defi then v_aujourdhui between p_date and p_date + 6
      else p_date = v_aujourdhui
    end)
    and not exists (
      select 1 from runs
      where pseudo = p_pseudo and date = p_date and en_direct and defi = p_defi
    );

  -- Chrono confirmé si le départ est connu et que la durée vue d'ici colle à celle
  -- annoncée : pas plus courte, ni plus longue de 2 min (les récapitulatifs entre
  -- épreuves, hors chrono, en prennent une quarantaine de secondes). Un run
  -- interrompu ou joué hors connexion est gardé, simplement signalé.
  if v_direct and p_date >= date '2026-12-28' then
    select extract(epoch from coalesce(fin, now()) - debut) * 1000 into v_ecoule
      from departs where pseudo = p_pseudo and date = p_date and defi = p_defi;
    v_verifie := coalesce(v_ecoule between v_somme_ms - 10000 and v_somme_ms + 120000, false);
  end if;

  insert into comptes (pseudo) values (p_pseudo)
    on conflict (pseudo) do nothing;

  -- Meilleur temps par jour et par type : un run d'archive n'écrase jamais le
  -- run joué en direct, et réciproquement.
  insert into runs (pseudo, date, total_ms, lines, flawless, en_direct, defi, verifie)
    values (p_pseudo, p_date, p_total_ms, p_lines, v_flawless, v_direct, p_defi, v_verifie)
  on conflict (pseudo, date, en_direct, defi) do update
    set total_ms = excluded.total_ms,
        lines = excluded.lines,
        flawless = excluded.flawless,
        finished_at = now()
    where runs.total_ms > excluded.total_ms;
end;
$$;

revoke all on function submit_run(text, date, integer, jsonb, boolean, boolean, boolean) from public;
grant execute on function submit_run(text, date, integer, jsonb, boolean, boolean, boolean) to anon, authenticated;

-- Choix du badge affiché à côté du pseudo dans le classement. Isolée de
-- submit_run pour ne pas toucher au chemin critique de soumission des runs.
-- Comme le reste des écritures, elle passe par une fonction SECURITY DEFINER
-- (les tables n'ont pas de policy insert/update). Le token n'est qu'un
-- libellé d'affichage public : validation de forme seulement, chaîne vide =
-- aucun badge.
create or replace function set_badge(p_pseudo text, p_badge text) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  p_pseudo := trim(p_pseudo);
  if p_pseudo is null or char_length(p_pseudo) not between 2 and 20
     or p_pseudo ~ '[[:cntrl:]]' then
    raise exception 'pseudo invalide';
  end if;
  perform exige_pseudo_ouvert(p_pseudo);
  p_badge := coalesce(p_badge, '');
  if p_badge <> '' and p_badge !~ '^[a-z0-9-]{1,32}(:(bronze|argent|or))?$' then
    raise exception 'badge invalide';
  end if;
  perform compte_quota(p_pseudo, 0);
  insert into comptes (pseudo, badge) values (p_pseudo, nullif(p_badge, ''))
  on conflict (pseudo) do update set badge = nullif(p_badge, '');
end;
$$;

revoke all on function set_badge(text, text) from public;
grant execute on function set_badge(text, text) to anon, authenticated;

-- Apparence du compagnon : même contrat que set_badge (libellé d'affichage
-- public, validation de forme seulement).
create or replace function set_apparence(p_pseudo text, p_apparence text) returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  p_pseudo := trim(p_pseudo);
  if p_pseudo is null or char_length(p_pseudo) not between 2 and 20
     or p_pseudo ~ '[[:cntrl:]]' then
    raise exception 'pseudo invalide';
  end if;
  perform exige_pseudo_ouvert(p_pseudo);
  p_apparence := coalesce(p_apparence, '');
  if p_apparence <> '' and p_apparence !~ '^[a-z-]{1,20}([.][a-z-]{1,20}){3}$' then
    raise exception 'apparence invalide';
  end if;
  perform compte_quota(p_pseudo, 0);
  insert into comptes (pseudo, apparence) values (p_pseudo, nullif(p_apparence, ''))
  on conflict (pseudo) do update set apparence = nullif(p_apparence, '');
end;
$$;

revoke all on function set_apparence(text, text) from public;
grant execute on function set_apparence(text, text) to anon, authenticated;

-- Enregistrements des runs (src/lib/enregistrement.ts) : les gestes du joueur
-- épreuve par épreuve, pour revoir un run depuis le classement. Seuls les runs
-- en direct sont gardés — ceux que le classement affiche. Pas de clé étrangère
-- vers runs : elle bloquerait la migration de PK ci-dessus, rejouée à chaque
-- passage du script ; les orphelins sont purgés par supabase/cleanup.sql.
create table if not exists replays (
  pseudo text not null,
  date date not null,
  defi boolean not null default false,
  total_ms integer not null,
  data jsonb not null,
  created_at timestamptz not null default now(),
  primary key (pseudo, date, defi)
);
alter table replays enable row level security;
drop policy if exists "replays: lecture publique" on replays;
-- Une relecture montre les solutions : tant que le défi se joue, elle ne se lit
-- que par relit_run().
create policy "replays: lecture publique" on replays for select using (not defi_en_cours(date, defi));

-- Relecture d'un défi en cours, pour qui l'a terminé : propriétaire connecté d'un
-- pseudo qui a couru, ou porteur du jeton de départ d'un run arrivé.
create or replace function relit_run(p_pseudo text, p_date date, p_defi boolean, p_jeton uuid) returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select p.data from replays p
  where p.pseudo = p_pseudo and p.date = p_date and p.defi = p_defi
    and (
      not defi_en_cours(p_date, p_defi)
      or exists (
        select 1 from runs r
        where r.date = p_date and r.defi = p_defi and r.en_direct
          and r.pseudo in (
            select d.pseudo from departs d
            where d.jeton = p_jeton and d.date = p_date and d.defi = p_defi
            union all
            select o.pseudo from proprietaires o where o.user_id = auth.uid()
          )
      )
    );
$$;
revoke all on function relit_run(text, date, boolean, uuid) from public;
grant execute on function relit_run(text, date, boolean, uuid) to anon, authenticated;

-- Qui a une relecture (sans la donner), pour l'icône du classement.
create or replace function pseudos_revoyables(p_date date, p_defi boolean) returns setof text
language sql
stable
security definer
set search_path = public
as $$
  select pseudo from replays where date = p_date and defi = p_defi;
$$;
revoke all on function pseudos_revoyables(date, boolean) from public;
grant execute on function pseudos_revoyables(date, boolean) to anon, authenticated;

create or replace function submit_replay(
  p_pseudo text,
  p_date date,
  p_defi boolean,
  p_total_ms integer,
  p_data jsonb
) returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_aujourdhui date := (now() at time zone 'Europe/Paris')::date;
begin
  p_pseudo := trim(p_pseudo);
  p_defi := coalesce(p_defi, false);
  perform exige_pseudo_ouvert(p_pseudo);

  -- Forme minimale et taille bornée. En jsonb, la taille brute vaut environ
  -- le double du JSON que le client plafonne à 250 000 caractères (TAILLE_MAX) ;
  -- le stockage, lui, est compressé par TOAST. Le contenu n'est jamais
  -- interprété côté serveur, et le lecteur revalide tout ce qu'il lit.
  if p_data is null or jsonb_typeof(p_data) <> 'object'
     or (p_data->>'v') is distinct from '1'
     or jsonb_typeof(p_data->'epreuves') <> 'array'
     or jsonb_array_length(p_data->'epreuves') <> 7
     or pg_column_size(p_data) > 1048576 then
    raise exception 'enregistrement invalide';
  end if;

  -- Seul un run en direct déjà enregistré, au même temps, reçoit son
  -- enregistrement : pas de quota à tenir, chaque run en direct n'en ouvre
  -- qu'un, et le premier envoyé reste.
  if not exists (
    select 1 from runs
    where pseudo = p_pseudo and date = p_date and defi = p_defi
      and en_direct and total_ms = p_total_ms
  ) then
    raise exception 'run introuvable';
  end if;

  insert into replays (pseudo, date, defi, total_ms, data)
    values (p_pseudo, p_date, p_defi, p_total_ms, p_data)
  on conflict (pseudo, date, defi) do nothing;

  -- Rétention : passé 30 jours, seuls les 10 meilleurs runs d'un jour gardent
  -- leur enregistrement. Purge opportuniste sur une fenêtre glissante (un mois
  -- sans aucun envoi laisserait des restes : cleanup.sql les reprend).
  delete from replays r
  where r.date between v_aujourdhui - 60 and v_aujourdhui - 31
    and r.pseudo not in (
      select t.pseudo from runs t
      where t.date = r.date and t.defi = r.defi and t.en_direct
      order by t.total_ms
      limit 10
    );
end;
$$;

revoke all on function submit_replay(text, date, boolean, integer, jsonb) from public;
grant execute on function submit_replay(text, date, boolean, integer, jsonb) to anon, authenticated;
