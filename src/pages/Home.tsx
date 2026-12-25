import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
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

  return (
    <div>
      <header className="accueil-tete">
        <Logo height={120} />
        <div className="accueil-plaques">
          <p className="plaque plaque-date">{formatDateCourte(date)}</p>
          {/* une série commence au deuxième jour */}
          {streak > 1 && (
            <p className="plaque" title={`${streak} jours joués d'affilée`}>
              <SymFlamme /> {streak} jours
            </p>
          )}
          {myRun && (
            <p className="plaque">
              <CompteARebours cible={prochainJour} libelle="Prochain défi dans" court />
            </p>
          )}
        </div>
      </header>

      <section className="accueil-jeu" aria-label="Jouer">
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
                {solJour ? 'votre temps · revoir le tirage' : 'votre temps · voir les solutions'}
              </span>
            </button>
          ) : (
            <Link to="/jouer" state={{ lancer: true }} className="touche">
              <IconePixel dessin="jouer" />
              <span className="touche-nom">Défi du jour</span>
              <span className="touche-aide">
                {enCours ? 'reprendre le run en cours' : `${JEUX_PAR_JOUR} épreuves, un seul chrono`}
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
                {solDefi ? 'défi difficile · masquer' : 'défi difficile · solutions'}
              </span>
            </button>
          ) : (
            <Link to="/defi" state={{ lancer: true }} className="touche touche-brique">
              <IconePixel dessin="defi" />
              <span className="touche-nom">Défi difficile</span>
              <span className="touche-aide">
                {enCoursDefi ? (
                  'reprendre le run en cours'
                ) : (
                  <CompteARebours cible={prochainDefi} libelle="de la semaine, encore" court />
                )}
              </span>
            </Link>
          )}
          <Link to="/entrainement" className="touche touche-mousse">
            <IconePixel dessin="cible" />
            <span className="touche-nom">Entraînement</span>
            <span className="touche-aide">chaque jeu à volonté</span>
          </Link>
          <Link to="/classement" className="touche touche-lagune">
            <IconePixel dessin="coupe" />
            <span className="touche-nom">Classement</span>
            <span className="touche-aide">jour, semaine, mois</span>
          </Link>
          {salonsOuverts && (
            <Link to="/salon" className="touche touche-prune touche-large">
              <IconePixel dessin="salon" />
              <span className="touche-nom">Salon</span>
              <span className="touche-aide">la course en direct entre amis</span>
            </Link>
          )}
          <Link to="/illimite" className="touche touche-ardoise">
            <IconePixel dessin="infini" size={36} />
            <span className="touche-nom">Illimité</span>
            <span className="touche-aide">
              {illimiteEnCours() ? 'reprendre le run en cours' : '7 épreuves au hasard, à volonté'}
            </span>
          </Link>
          <Link to="/vestiaire" className="touche touche-ambre">
            <IconePixel dessin="habit" />
            <span className="touche-nom">Vestiaire</span>
            <span className="touche-aide">habillez votre compagnon</span>
          </Link>
        </div>

        <HauteurFluide>
          {solDefi && myDefi && (
            <div className={`tirage-carte${entree}`}>
              <div className="tirage-entete">
                <span>Solutions du défi difficile</span>
              </div>
              <Solutions date={lundi} ids={jeuxDefiSemaine(lundi).map((j) => j.id)} defi onglets />
            </div>
          )}
        </HauteurFluide>

        <HauteurFluide className="accueil-tirage">
          {solJour && myRun ? (
            <div className={`tirage-carte${entree}`}>
              <div className="tirage-entete">
                <span>Solutions du {formatDateJourMois(date)}</span>
              </div>
              <Solutions date={date} ids={jeuxDuJour(date).map((j) => j.id)} onglets />
            </div>
          ) : (
            <div className={`tirage-carte${entree}`}>
              <div className="tirage-entete">
                <span>Tirage du {formatDateJourMois(date)}</span>
              </div>
              <ol className="tirage-grille">
                {Array.from({ length: JEUX_PAR_JOUR }, (_, i) => {
                  const l = jouees[i];
                  return (
                    <li
                      key={i}
                      className={`tirage-case${l ? ` jouee ${l.status}` : ''}`}
                      style={{ '--i': i } as CSSProperties}
                      title={l ? `${l.nom} — ${VERDICTS[l.status].label}` : undefined}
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
                  className={`tirage-case tirage-chrono${myRun ? ' fini' : ''}`}
                  style={{ '--i': JEUX_PAR_JOUR } as CSSProperties}
                >
                  <SymChrono size={18} />
                  <span>
                    <CompteurMs
                      ms={myRun?.totalMs ?? 0}
                      delaiMs={CASCADE_MS * JEUX_PAR_JOUR + 200}
                      dureeMs={1100}
                    />
                  </span>
                </li>
              </ol>
            </div>
          )}
        </HauteurFluide>
      </section>

      {/* Rien tant que personne n'a joué, ni pendant le chargement : un cadre
          d'attente qui disparaît ensuite se verrait plus que son absence. */}
      {board && board.entries.length > 0 && (
        <section className="lb" aria-label="Top 5 du jour">
          <h2>Le top 5 du jour</h2>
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
                messageVerrou="Terminez le défi du jour pour voir le détail des temps."
              />
            ))}
          </ol>
          <Link to="/classement" className="see-more">
            Voir le classement complet →
          </Link>
        </section>
      )}

      {semaine && semaine.entries.length > 0 && (
        <section className="lb" aria-label="Top 5 de la semaine">
          <h2>Le top 5 de la semaine</h2>
          <ol>
            {semaine.entries.map((e, i) => (
              <LigneClassement
                key={e.pseudo}
                e={avecBadge(e)}
                rank={i + 1}
                deverrouille={!!myRun}
                podium={podium}
                profil={semaine.reel || e.pseudo === pseudo}
                messageVerrou="Terminez le défi du jour pour voir le détail des temps."
              />
            ))}
          </ol>
          <Link to="/classement?onglet=semaine" className="see-more">
            Voir le classement complet →
          </Link>
        </section>
      )}
    </div>
  );
}
