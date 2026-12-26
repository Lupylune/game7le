import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { nomJeu } from '../lib/noms';
import { Link } from 'react-router-dom';
import Logo from '../components/Logo';
import HauteurFluide from '../components/HauteurFluide';
import GameIcon, { SymChrono, SymEtincelle, SymFlamme } from '../components/GameIcon';
import IconePixel from '../components/IconePixel';
import CompteARebours from '../components/CompteARebours';
import CompteurMs from '../components/CompteurMs';
import LigneClassement from '../components/LigneClassement';
import Solutions from '../components/Solutions';
import { jeuxDefiSemaine, jeuxDuJour, JEUX_PAR_JOUR } from '../games';
import { classementJour, classementSemaine, type Board, type Entry } from '../lib/classement';
import { ajouteJours, lundiStr, minuitParis, prochainTirage } from '../lib/rng';
import { formatAdjust, formatDateCourte, formatDateJourMois, formatMs } from '../lib/time';
import { VERDICTS } from '../lib/verdicts';
import { calculeStreak, estEnDirect, joursEnDirect } from '../lib/stats';
import { illimiteEnCours } from '../lib/illimite';
import { loadEnCours } from '../lib/storage';
import { useHistorique, useHistoriqueDefis } from '../lib/useHistorique';
import { useBadgeEpingle, useBadgesJoueurs } from '../lib/useBadges';
import { usePodiumSemaine } from '../lib/useChampion';
import { useJourCourant } from '../lib/useJour';
import { usePseudo } from '../lib/usePseudo';
import { salonsOuverts } from '../lib/salon';
import { lienRevoir, useRevoyables } from '../lib/useRevoyables';
import { dit } from '../lib/langue';

/** Décalage entre deux cases du tirage dans leur apparition en cascade (cf. CSS). */
const CASCADE_MS = 70;

export default function Home() {
  // Jour réactif : passé minuit, l'accueil bascule seul sur le nouveau tirage.
  const date = useJourCourant();
  const [board, setBoard] = useState<Board | null>(null);
  const [semaine, setSemaine] = useState<Board | null>(null);
  useEffect(() => {
    let vivant = true;
    classementJour(date, 5).then((b) => vivant && setBoard(b));
    classementSemaine(date, 5).then((b) => vivant && setSemaine(b));
    return () => {
      vivant = false;
    };
  }, [date]);
  const pseudo = usePseudo();
  const runs = useHistorique(pseudo);
  const revoyables = useRevoyables(date, false, pseudo);
  const badges = useBadgesJoueurs([
    ...(board?.entries ?? []),
    ...(semaine?.entries ?? []),
  ].map((e) => e.pseudo));
  const podium = usePodiumSemaine();
  const monBadge = useBadgeEpingle(pseudo);
  const avecBadge = (e: Entry): Entry => ({
    ...e,
    badge: e.pseudo === pseudo ? monBadge || undefined : badges[e.pseudo] ?? e.badge,
  });
  // Le temps « officiel » du jour est celui de la première tentative (en
  // direct) — les rejeux du jour même sont des runs d'archive.
  const myRun = runs.find((r) => r.date === date && estEnDirect(r));
  const streak = calculeStreak(joursEnDirect(runs), date);
  // Défi difficile de la semaine : temps officiel (première tentative)
  const lundi = lundiStr(date);
  const myDefi = useHistoriqueDefis(pseudo).find((r) => r.date === lundi && estEnDirect(r));
  // Run laissé en cours (page quittée en pleine partie) : l'appel à l'action le dit
  const enCours = loadEnCours(date, false);
  const enCoursDefi = loadEnCours(lundi, true);
  // Prochaines échéances : minuit pour le tirage du jour, lundi prochain pour le défi
  const prochainJour = prochainTirage(date);
  const prochainDefi = minuitParis(ajouteJours(lundi, 7));
  // Solutions, réservées à qui a terminé son run en direct (comme à l'écran de
  // résultats) : celles du jour prennent la place du tirage dans sa carte,
  // celles du défi se déplient dans son bandeau. La page ne bouge pas : sans
  // ça, le navigateur compenserait le changement de hauteur en faisant
  // défiler jusqu'au bloc suivant.
  const [solJour, setSolJour] = useState(false);
  const [solDefi, setSolDefi] = useState(false);
  const defilementRef = useRef<number | null>(null);
  // Fondu d'entrée sur ce qui vient d'apparaître — pas au chargement de la page
  const [bascule, setBascule] = useState(false);
  const garde = (f: () => void) => () => {
    defilementRef.current = window.scrollY;
    setBascule(true);
    f();
  };
  const entree = bascule ? ' fondu-entree' : '';
  useLayoutEffect(() => {
    if (defilementRef.current == null) return;
    window.scrollTo(0, defilementRef.current);
    defilementRef.current = null;
  }, [solJour, solDefi]);

  // Tirage du jour : les cases se dévoilent une fois les épreuves jouées
  // (run fini, ou run en cours pour celles déjà bouclées) — jamais avant.
  const jouees = myRun?.lines ?? enCours?.lines ?? [];
  // La dernière case se lit comme les autres : temps passé, puis bonus et malus.
  // Le total qui compte au classement, lui, est sur la touche du défi.
  const ajustRun = myRun ? myRun.lines.reduce((s, l) => s + l.adjustMs, 0) : 0;
  const tempsRun = !myRun
    ? 0
    : myRun.lines.every((l) => l.ms != null)
      ? myRun.lines.reduce((s, l) => s + (l.ms ?? 0), 0)
      : myRun.totalMs - ajustRun;

  return (
    <div className="accueil">
      <header className="accueil-tete">
        <Logo height={120} />
        <div className="accueil-plaques">
          <p className="plaque plaque-date">{formatDateCourte(date)}</p>
          {/* une série commence au deuxième jour */}
          {streak > 1 && (
            <p className="plaque" title={dit(`${streak} jours joués d'affilée`, `${streak} days played in a row`)}>
              <SymFlamme /> {streak}{dit(' jours', ' days')}
            </p>
          )}
          {myRun && (
            <p className="plaque">
              <CompteARebours cible={prochainJour} libelle={dit('Prochain défi dans', 'Next challenge in')} court />
            </p>
          )}
        </div>
      </header>

      <section className="accueil-jeu" aria-label={dit('Jouer', 'Play')}>
        <div className="touches">
          {myRun ? (
            <button
              type="button"
              className="touche accueil-fait"
              aria-expanded={solJour}
              onClick={garde(() => setSolJour((v) => !v))}
            >
              <IconePixel dessin="coffre" />
              <span className="touche-nom time">
                {formatMs(myRun.totalMs)} {myRun.flawless && <SymEtincelle size={20} />}
              </span>
              <span className="touche-aide">
                {solJour ? dit('votre temps · revoir le tirage', 'your time · see the draw') : dit('votre temps · voir les solutions', 'your time · see the solutions')}
              </span>
            </button>
          ) : (
            <Link to="/jouer" state={{ lancer: true }} className="touche">
              <IconePixel dessin="jouer" />
              <span className="touche-nom">{dit('Défi du jour', "Today's challenge")}</span>
              <span className="touche-aide">
                {enCours ? dit('reprendre le run en cours', 'resume the current run') : dit(`${JEUX_PAR_JOUR} épreuves, un seul chrono`, `${JEUX_PAR_JOUR} games, a single clock`)}
              </span>
            </Link>
          )}
          {myDefi ? (
            <button
              type="button"
              className="touche touche-brique"
              aria-expanded={solDefi}
              onClick={garde(() => setSolDefi((v) => !v))}
            >
              <IconePixel dessin="defi" />
              <span className="touche-nom">
                {formatMs(myDefi.totalMs)} {myDefi.flawless && <SymEtincelle size={20} />}
              </span>
              <span className="touche-aide">
                {solDefi ? dit('défi difficile · masquer', 'hard challenge · hide') : dit('défi difficile · solutions', 'hard challenge · solutions')}
              </span>
            </button>
          ) : (
            <Link to="/defi" state={{ lancer: true }} className="touche touche-brique">
              <IconePixel dessin="defi" />
              <span className="touche-nom">{dit('Défi difficile', 'Hard challenge')}</span>
              <span className="touche-aide">
                {enCoursDefi ? (
                  dit('reprendre le run en cours', 'resume the current run')
                ) : (
                  <CompteARebours cible={prochainDefi} libelle={dit('de la semaine, encore', "this week's, for another")} court />
                )}
              </span>
            </Link>
          )}
          <Link to="/entrainement" className="touche touche-mousse">
            <IconePixel dessin="cible" />
            <span className="touche-nom">{dit('Entraînement', 'Practice')}</span>
            <span className="touche-aide">{dit('chaque jeu à volonté', 'each game, as you like')}</span>
          </Link>
          <Link to="/classement" className="touche touche-lagune">
            <IconePixel dessin="coupe" />
            <span className="touche-nom">{dit('Classement', 'Leaderboard')}</span>
            <span className="touche-aide">{dit('jour, semaine, mois', 'day, week, month')}</span>
          </Link>
          {salonsOuverts && (
            <Link to="/salon" className="touche touche-prune touche-large">
              <IconePixel dessin="salon" />
              <span className="touche-nom">{dit('Salon', 'Rooms')}</span>
              <span className="touche-aide">{dit('la course en direct entre amis', 'live races with friends')}</span>
            </Link>
          )}
          <nav className="touches-discretes" aria-label={dit('Autour du jeu', 'Around the game')}>
            <Link to="/illimite">
              <IconePixel dessin="infini" size={22} />
              {dit('Illimité', 'Unlimited')}
              {illimiteEnCours() && <span className="en-cours" role="img" aria-label={dit('en cours', 'in progress')} title={dit('en cours', 'in progress')} />}
            </Link>
            <Link to="/archives">
              <IconePixel dessin="calendrier" size={18} />
              {dit('Archives', 'Archive')}
            </Link>
            <Link to="/vestiaire">
              <IconePixel dessin="habit" size={16} />
              {dit('Vestiaire', 'Wardrobe')}
            </Link>
            <Link to="/comment-jouer">
              <IconePixel dessin="aide" size={14} />
              {dit('Comment jouer', 'How to play')}
            </Link>
          </nav>
        </div>

        <HauteurFluide>
          {solDefi && myDefi && (
            <div className={`tirage-carte${entree}`}>
              <div className="tirage-entete">
                <span>{dit('Solutions du défi difficile', 'Hard challenge solutions')}</span>
              </div>
              <Solutions date={lundi} ids={jeuxDefiSemaine(lundi).map((j) => j.id)} defi onglets />
            </div>
          )}
        </HauteurFluide>

        <HauteurFluide className="accueil-tirage">
          {solJour && myRun ? (
            <div className={`tirage-carte${entree}`}>
              <div className="tirage-entete">
                <span>{dit('Solutions du ', 'Solutions for ')}{formatDateJourMois(date)}</span>
              </div>
              <Solutions date={date} ids={jeuxDuJour(date).map((j) => j.id)} onglets />
            </div>
          ) : (
            <div className={`tirage-carte${entree}`}>
              <div className="tirage-entete">
                <span>{dit('Tirage du ', 'Draw for ')}{formatDateJourMois(date)}</span>
              </div>
              <ol className="tirage-grille">
                {Array.from({ length: JEUX_PAR_JOUR }, (_, i) => {
                  const l = jouees[i];
                  return (
                    <li
                      key={i}
                      className={`tirage-case${l ? ` jouee ${l.status}` : ''}`}
                      style={{ '--i': i } as CSSProperties}
                      title={l ? `${nomJeu(l.id, l.nom)} — ${VERDICTS[l.status].label}` : undefined}
                    >
                      {l ? (
                        <>
                          <GameIcon id={l.id} size={20} />
                          {l.ms != null && (
                            <span className="tirage-temps">
                              <CompteurMs ms={l.ms} delaiMs={CASCADE_MS * i + 200} dureeMs={800} />
                            </span>
                          )}
                          <span className="tirage-ajust">
                            {l.adjustMs === 0 ? '—' : formatAdjust(l.adjustMs)}
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="tirage-mystere" aria-hidden>
                            ?
                          </span>
                          <span className="tirage-num">{i + 1}</span>
                        </>
                      )}
                    </li>
                  );
                })}
                <li
                  className={`tirage-case tirage-chrono${myRun ? ` jouee fini${ajustRun < 0 ? ' success' : ajustRun > 0 ? ' fail' : ''}` : ''}`}
                  style={{ '--i': JEUX_PAR_JOUR } as CSSProperties}
                  title={myRun ? dit('Temps passé, et total des bonus et malus', 'Time spent, and total of bonuses and penalties') : undefined}
                >
                  <SymChrono size={18} />
                  <span className="tirage-temps">
                    <CompteurMs
                      ms={tempsRun}
                      delaiMs={CASCADE_MS * JEUX_PAR_JOUR + 200}
                      dureeMs={1100}
                    />
                  </span>
                  {myRun && <span className="tirage-ajust">{ajustRun === 0 ? '—' : formatAdjust(ajustRun)}</span>}
                </li>
              </ol>
            </div>
          )}
        </HauteurFluide>
      </section>

      {/* Rien tant que personne n'a joué, ni pendant le chargement : un cadre
          d'attente qui disparaît ensuite se verrait plus que son absence. */}
      {board && board.entries.length > 0 && (
        <section className="lb" aria-label={dit('Top 5 du jour', "Today's top 5")}>
          <h2>{dit('Le top 5 du jour', "Today's top 5")}</h2>
          <ol>
            {board.entries.map((e, i) => (
              <LigneClassement
                key={e.pseudo}
                e={avecBadge(e)}
                rank={i + 1}
                deverrouille={!!myRun}
                podium={podium}
                profil={board.reel || e.pseudo === pseudo}
                revoir={revoyables.has(e.pseudo) ? lienRevoir(date, false, e.pseudo) : false}
                messageVerrou={dit('Terminez le défi du jour pour voir le détail des temps.', "Finish today's challenge to see the time details.")}
              />
            ))}
          </ol>
          <Link to="/classement" className="see-more">
            {dit('Voir le classement complet →', 'See the full leaderboard →')}
          </Link>
        </section>
      )}

      {semaine && semaine.entries.length > 0 && (
        <section className="lb" aria-label={dit('Top 5 de la semaine', "This week's top 5")}>
          <h2>{dit('Le top 5 de la semaine', "This week's top 5")}</h2>
          <ol>
            {semaine.entries.map((e, i) => (
              <LigneClassement
                key={e.pseudo}
                e={avecBadge(e)}
                rank={i + 1}
                deverrouille={!!myRun}
                podium={podium}
                profil={semaine.reel || e.pseudo === pseudo}
                messageVerrou={dit('Terminez le défi du jour pour voir le détail des temps.', "Finish today's challenge to see the time details.")}
              />
            ))}
          </ol>
          <Link to="/classement?onglet=semaine" className="see-more">
            {dit('Voir le classement complet →', 'See the full leaderboard →')}
          </Link>
        </section>
      )}
    </div>
  );
}
