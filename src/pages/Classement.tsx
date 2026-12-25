import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  classementDefi,
  classementGeneral,
  classementJour,
  classementMois,
  classementSemaine,
  compareAgrege,
  datesSemaine,
  DETAIL_MAX,
  type Board,
  type Entry,
} from '../lib/classement';
import { lundiStr, todayStr } from '../lib/rng';
import { estEnDirect } from '../lib/stats';
import { useHistorique, useHistoriqueDefis } from '../lib/useHistorique';
import { useBadgeEpingle, useBadgesJoueurs } from '../lib/useBadges';
import { usePodiumSemaine } from '../lib/useChampion';
import { usePseudo } from '../lib/usePseudo';
import { lienRevoir, useRevoyables } from '../lib/useRevoyables';
import BalleDeFoin from '../components/BalleDeFoin';
import Pagination from '../components/Pagination';
import LigneClassement from '../components/LigneClassement';
import { dit } from '../lib/langue';

type Onglet = 'jour' | 'semaine' | 'mois' | 'general' | 'defi';

const ONGLETS: {
  id: Onglet;
  label: string;
  titre: string;
  /** Fin de la phrase « Classement basé sur les runs réels … ». */
  source: string;
  /** Invitation affichée quand on n'a pas encore couru la période. */
  invite: string;
  lien: string;
}[] = [
  {
    id: 'jour',
    label: dit('Défi du jour', "Today's challenge"),
    titre: dit('Classement du jour', 'Leaderboard of the day'),
    source: dit('du jour', 'of the day'),
    invite: dit("Vous n'avez pas encore couru aujourd'hui.", "You haven't raced yet today."),
    lien: '/jouer',
  },
  {
    id: 'semaine',
    label: dit('Semaine', 'Week'),
    titre: dit('Classement de la semaine', 'Leaderboard of the week'),
    source: dit('de la semaine', 'of the week'),
    invite: dit("Vous n'avez couru aucun jour de cette semaine.", "You haven't raced on any day this week."),
    lien: '/jouer',
  },
  {
    id: 'mois',
    label: dit('Mois', 'Month'),
    titre: dit('Classement du mois', 'Leaderboard of the month'),
    source: dit('du mois', 'of the month'),
    invite: dit("Vous n'avez couru aucun jour de ce mois.", "You haven't raced on any day this month."),
    lien: '/jouer',
  },
  {
    id: 'general',
    label: dit('Général', 'All time'),
    titre: dit('Classement général', 'All-time leaderboard'),
    source: dit('depuis le lancement', 'since launch'),
    invite: dit("Vous n'avez encore jamais couru.", 'You have never raced yet.'),
    lien: '/jouer',
  },
  {
    id: 'defi',
    label: dit('Défi difficile', 'Hard challenge'),
    titre: dit('Classement du défi difficile', 'Hard challenge leaderboard'),
    source: dit('du défi de la semaine', "of this week's challenge"),
    invite: dit("Vous n'avez pas encore relevé le défi de la semaine.", "You haven't taken on this week's challenge yet."),
    lien: '/defi',
  },
];

/** Lignes par page ; en deçà, pas de pagination. */
const PAR_PAGE = 25;

/** Classements déjà lus : y revenir est immédiat, le temps qu'ils se rafraîchissent */
const dejaLus = new Map<string, Board>();

export default function Classement() {
  const date = todayStr();
  const lundi = lundiStr();
  const pseudo = usePseudo();
  const [params, setParams] = useSearchParams();
  const p = params.get('onglet');
  const demande: Onglet = ONGLETS.some((o) => o.id === p) ? (p as Onglet) : 'jour';
  // L'onglet demandé s'allume tout de suite, mais le classement affiché reste le
  // précédent tant que le nouveau n'est pas lu : le panneau passe d'une hauteur à
  // l'autre d'un coup, sans gabarit de chargement plus grand que les deux.
  const [vue, setVue] = useState<{ onglet: Onglet; board: Board } | null>(null);
  const onglet = vue?.onglet ?? demande;
  const board = vue?.board ?? null;
  // Semaine, mois et général agrègent plusieurs jours : même règle de tri
  // (régularité puis temps moyen) et même détail dépliable côté « moi ».
  const agregat = onglet === 'semaine' || onglet === 'mois' || onglet === 'general';
  const semaine = useMemo(() => datesSemaine(date), [date]);
  // Seul le run en direct (première tentative du jour / de la semaine) compte.
  const historique = useHistorique(pseudo);
  const myRunJour = historique.find((r) => r.date === date && estEnDirect(r));
  const myDefi = useHistoriqueDefis(pseudo).find((r) => r.date === lundi && estEnDirect(r));
  const mesRunsAgreges = useMemo(() => {
    if (!agregat) return [];
    const direct = historique.filter(estEnDirect);
    if (onglet === 'semaine') return direct.filter((r) => semaine.includes(r.date));
    if (onglet === 'mois') return direct.filter((r) => r.date.slice(0, 7) === date.slice(0, 7));
    return direct;
  }, [agregat, historique, onglet, semaine, date]);
  const myRun = onglet === 'defi' ? myDefi : myRunJour;
  const aCouru = agregat ? mesRunsAgreges.length > 0 : !!myRun;
  const [pageVoulue, setPage] = useState(0);
  useEffect(() => setPage(0), [onglet]);
  const podium = usePodiumSemaine();
  const monBadge = useBadgeEpingle(pseudo);

  useEffect(() => {
    let vivant = true;
    const cle = `${demande}:${demande === 'defi' ? lundi : date}`;
    const lu = dejaLus.get(cle);
    if (lu) setVue({ onglet: demande, board: lu });
    const promesse =
      demande === 'defi'
        ? classementDefi(lundi, Infinity)
        : demande === 'semaine'
          ? classementSemaine(date, Infinity)
          : demande === 'mois'
            ? classementMois(date, Infinity)
            : demande === 'general'
              ? classementGeneral(Infinity)
              : classementJour(date, Infinity);
    promesse.then((b) => {
      dejaLus.set(cle, b);
      if (vivant) setVue({ onglet: demande, board: b });
    });
    return () => {
      vivant = false;
    };
  }, [date, lundi, demande]);

  // Runs qui ont un enregistrement (jour ou défi seulement) : l'icône « revoir »
  // n'apparaît que sur eux, plutôt que de mener à « pas d'enregistrement ».
  const dateRevoir = onglet === 'defi' ? lundi : onglet === 'jour' ? date : null;
  const revoyables = useRevoyables(dateRevoir, onglet === 'defi', pseudo);

  let all: Entry[] = (board?.entries ?? []).map((e) => ({ ...e, me: e.pseudo === pseudo }));
  // Si l'utilisateur a couru mais n'apparaît pas (peloton simulé, ou sync
  // Supabase absente/échouée), on l'ajoute depuis son historique local — pour
  // les périodes, en agrégeant ses runs comme le font les classements agrégés.
  const monEntree: Entry | null = agregat
    ? mesRunsAgreges.length > 0
      ? {
          pseudo,
          ms: mesRunsAgreges.reduce((s, r) => s + r.totalMs, 0) / mesRunsAgreges.length,
          jours: mesRunsAgreges.length,
          flawless: mesRunsAgreges.every((r) => r.flawless),
          ...(onglet === 'semaine'
            ? {
                semaine: [...mesRunsAgreges]
                  .sort((x, y) => x.date.localeCompare(y.date))
                  .map((r) => ({ date: r.date, ms: r.totalMs, flawless: r.flawless })),
              }
            : {
                periode: [...mesRunsAgreges]
                  .sort((x, y) => x.totalMs - y.totalMs)
                  .slice(0, DETAIL_MAX)
                  .map((r) => ({ date: r.date, ms: r.totalMs, flawless: r.flawless })),
              }),
          me: true,
        }
      : null
    : myRun
      ? { pseudo, ms: myRun.totalMs, flawless: myRun.flawless, lines: myRun.lines, me: true }
      : null;
  if (board && monEntree && !all.some((e) => e.me)) {
    all = [...all, monEntree].sort(agregat ? compareAgrege : (x, y) => x.ms - y.ms);
  }

  const pages = Math.max(1, Math.ceil(all.length / PAR_PAGE));
  const page = Math.min(pageVoulue, pages - 1);
  const debut = page * PAR_PAGE;
  const visibles = all.slice(debut, debut + PAR_PAGE);
  const monRang = all.findIndex((e) => e.me);
  const maPage = monRang < 0 ? page : Math.floor(monRang / PAR_PAGE);
  const badges = useBadgesJoueurs(visibles.map((e) => e.pseudo));

  const infos = ONGLETS.find((o) => o.id === onglet)!;

  const onglets = (
    <div className="lb-tabs" role="tablist">
      {ONGLETS.map((o) => (
        <button
          key={o.id}
          role="tab"
          aria-selected={demande === o.id}
          className={`lb-tab${demande === o.id ? ' actif' : ''}`}
          onClick={() => setParams(o.id === 'jour' ? {} : { onglet: o.id }, { replace: true })}
        >
          {o.label}
        </button>
      ))}
    </div>
  );

  if (!board) {
    return (
      <div className="lb" style={{ marginTop: 0 }}>
        <h2>{infos.titre}</h2>
        {onglets}
        <ol aria-hidden className="lb-skeleton mt-4">
          {/* une seule ligne : le panneau grandit avec la liste, il ne rétrécit jamais */}
          <li className="row" />
        </ol>
      </div>
    );
  }

  return (
    <div className="lb" style={{ marginTop: 0 }} aria-busy={demande !== onglet}>
      <h2>{infos.titre}</h2>
      {onglets}
      {!aCouru && (
        <p className="note">
          {infos.invite} <Link to={infos.lien}>{dit("C'est par ici →", 'This way →')}</Link>
        </p>
      )}
      {all.length === 0 && <BalleDeFoin />}
      <ol className="mt-4" key={`${onglet}-${page}`} start={debut + 1}>
        {visibles.map((e, i) => (
          <LigneClassement
            key={`${e.pseudo}-${i}`}
            e={{ ...e, badge: e.me ? monBadge || undefined : badges[e.pseudo] ?? e.badge }}
            rank={debut + i + 1}
            place={i}
            deverrouille={aCouru}
            podium={podium}
            profil={board.reel || !!e.me}
            revoir={
              dateRevoir === null
                ? undefined
                : revoyables.has(e.pseudo) && lienRevoir(dateRevoir, onglet === 'defi', e.pseudo)
            }
            messageVerrou={
              onglet === 'defi'
                ? dit('Terminez le défi difficile pour voir le détail des temps.', 'Finish the hard challenge to see the time details.')
                : dit('Terminez le défi du jour pour voir le détail des temps.', "Finish today's challenge to see the time details.")
            }
          />
        ))}
      </ol>
      {pages > 1 && (
        <Pagination
          titre={`${debut + 1} – ${debut + visibles.length}`}
          detail={dit(`sur ${all.length} joueurs`, `of ${all.length} players`)}
          avant={page > 0 ? { libelle: dit('Page précédente', 'Previous page'), va: () => setPage(page - 1) } : null}
          apres={page < pages - 1 ? { libelle: dit('Page suivante', 'Next page'), va: () => setPage(page + 1) } : null}
          remonte
        />
      )}
      {maPage !== page && (
        <button type="button" className="btn btn-sm lb-ma-place" onClick={() => setPage(maPage)}>
          {dit('Ma place : ', 'My place: ')}{monRang + 1}
          {dit(monRang === 0 ? 'er' : 'e', '')}
        </button>
      )}
      {(!board.reel || all.length > 0) && (
        <p className="note">
          {board.reel
            ? dit(`Classement basé sur les runs réels ${infos.source}.`, `Leaderboard based on the real runs ${infos.source}.`)
            : dit("Version démo hors-ligne : les autres joueurs sont simulés (déterministes). Seul votre temps est réel.", 'Offline demo version: the other players are simulated (always the same). Only your time is real.')}
        </p>
      )}
    </div>
  );
}
