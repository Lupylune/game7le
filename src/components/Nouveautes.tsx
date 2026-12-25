import { useState } from 'react';
import { Link } from 'react-router-dom';
import GameIcon, { SymCouronne, SymGraphe } from './GameIcon';
import { Vignette } from './Compagnon';
import IconePixel from './IconePixel';
import { salonsOuverts } from '../lib/salon';
import { dit } from '../lib/langue';

/**
 * Icône « Nouveautés » de la barre du haut : ouvre un popin mettant en avant les
 * dernières fonctionnalités (illimité, salons et leur direct, vestiaire, statistiques…).
 * Une pastille signale les nouveautés non encore vues ; l'ouverture du popin
 * marque la version comme vue (mémorisée en localStorage). Bumper `VERSION`
 * réaffiche la pastille après l'ajout d'autres nouveautés.
 */
const VERSION = 'champion-atlas-badges-pokedle-stats-ricochet-vestiaire-salon-direct-illimite-anglais';
const CLE = 'game7le:nouveautes-vues';

function dejaVu(): boolean {
  try {
    return localStorage.getItem(CLE) === VERSION;
  } catch {
    return true;
  }
}

export default function Nouveautes() {
  const [ouvert, setOuvert] = useState(false);
  const [vu, setVu] = useState(dejaVu);

  const ouvrir = () => {
    setOuvert(true);
    if (!vu) {
      try {
        localStorage.setItem(CLE, VERSION);
      } catch {
        /* stockage indisponible : la pastille disparaît quand même pour la session */
      }
      setVu(true);
    }
  };

  return (
    <>
      <button
        className="icon-btn nouveautes-btn"
        aria-label={dit('Nouveautés', "What's new")}
        title={dit('Nouveautés', "What's new")}
        onClick={ouvrir}
      >
        {/* Bulle de chat : contour en un seul tracé continu (aucun croisement)
            + points en formes pleines séparées, pour éviter que des traits
            semi-transparents se superposent et foncent par endroits. */}
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
          <path
            d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="10" r="1.1" fill="currentColor" />
          <circle cx="12" cy="10" r="1.1" fill="currentColor" />
          <circle cx="16" cy="10" r="1.1" fill="currentColor" />
        </svg>
        {!vu && <span className="nouveautes-dot" aria-hidden="true" />}
      </button>

      {ouvert && (
        <div className="modal-overlay" onClick={() => setOuvert(false)}>
          <div
            className="nouveautes-modal"
            role="dialog"
            aria-modal="true"
            aria-label={dit('Nouveautés', "What's new")}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="nouveautes-head">
              <h2>{dit('Nouveautés', "What's new")}</h2>
              <button className="nouveautes-close" aria-label={dit('Fermer', 'Close')} title={dit('Fermer', 'Close')} onClick={() => setOuvert(false)}>
                ✕
              </button>
            </div>
            <div className="nouveautes-liste">
              <Link to="/parametres" className="nouveaute-item" onClick={() => setOuvert(false)}>
                <span className="nouveaute-ico" style={{ fontFamily: 'var(--font-display)', fontSize: '1.3rem' }} aria-hidden>
                  EN
                </span>
                <span className="nouveaute-txt">
                  <strong>{dit('Game7le en anglais', 'Game7le in English')}</strong>
                  <span className="muted">
                    {dit(
                      'Les textes, mais aussi les mots à trouver. La langue se change en bas de page ou dans les paramètres.',
                      'The texts, and the words to find too. Change the language at the bottom of the page or in the settings.',
                    )}
                  </span>
                </span>
              </Link>
              <Link to="/illimite" className="nouveaute-item" onClick={() => setOuvert(false)}>
                <span className="nouveaute-ico">
                  <IconePixel dessin="infini" size={30} />
                </span>
                <span className="nouveaute-txt">
                  <strong>{dit('Le mode illimité', 'Unlimited mode')}</strong>
                  <span className="muted">
                    {dit('Sept épreuves au hasard, autant de fois que vous voulez, sans toucher au classement.', 'Seven random games, as many times as you like, without touching the leaderboard.')}
                  </span>
                </span>
              </Link>
              {salonsOuverts && (
                <Link to="/salon" className="nouveaute-item" onClick={() => setOuvert(false)}>
                  <span className="nouveaute-ico">
                    <IconePixel dessin="salon" />
                  </span>
                  <span className="nouveaute-txt">
                    <strong>{dit('Les salons', 'Rooms')}</strong>
                    <span className="muted">
                      {dit("Courez à plusieurs les mêmes épreuves. Une fois arrivé, l'œil montre en direct le plateau de ceux qui jouent encore.", 'Race the same games with friends. Once you have finished, the eye shows the board of those still playing, live.')}
                    </span>
                  </span>
                </Link>
              )}
              <Link to="/vestiaire" className="nouveaute-item" onClick={() => setOuvert(false)}>
                <span className="nouveaute-ico">
                  <Vignette ou="chapeau" id="couronne" cote={32} />
                </span>
                <span className="nouveaute-txt">
                  <strong>{dit('Le vestiaire', 'The wardrobe')}</strong>
                  <span className="muted">
                    {dit('Chaque palier de badge débloque un compagnon, une coiffe, une tenue ou un effet.', 'Each badge tier unlocks a companion, a hat, an outfit or an effect.')}
                  </span>
                </span>
              </Link>
              <Link to="/statistiques" className="nouveaute-item" onClick={() => setOuvert(false)}>
                <span className="nouveaute-ico">
                  <SymGraphe size={26} />
                </span>
                <span className="nouveaute-txt">
                  <strong>{dit('Statistiques', 'Statistics')}</strong>
                  <span className="muted">
                    {dit('Records, moyennes et pire temps par épreuve, distribution des temps de run et courbes jour après jour — le tout comparé à vos propres chiffres.', 'Records, averages and worst times for each game, distribution of run times and day-by-day curves — all compared with your own numbers.')}
                  </span>
                </span>
              </Link>
              <Link to="/entrainement/ricochet" className="nouveaute-item" onClick={() => setOuvert(false)}>
                <span className="nouveaute-ico">
                  <GameIcon id="ricochet" size={26} />
                </span>
                <span className="nouveaute-txt">
                  <strong>{dit('Ricochet', 'Ricochet')}</strong>
                  <span className="muted">
                    {dit("Un nouveau mini-jeu : les robots glissent jusqu'au premier obstacle, amenez le bon sur sa cible en un minimum de coups.", 'A new mini-game: robots slide until they hit something, bring the right one to its target in as few moves as possible.')}
                  </span>
                </span>
              </Link>
              <Link to="/classement" className="nouveaute-item" onClick={() => setOuvert(false)}>
                <span className="nouveaute-ico">
                  <SymCouronne size={26} />
                </span>
                <span className="nouveaute-txt">
                  <strong>{dit('Podium de la semaine', 'Podium of the week')}</strong>
                  <span className="muted">
                    {dit("Le n°1 de la semaine passée a le droit à un ramen et un reflet doré sur son pseudo, les n°2 et n°3 un reflet argent et bronze, jusqu'à être détrônés.", "Last week's #1 gets a ramen and a golden shine on their username, #2 and #3 a silver and bronze shine, until they are dethroned.")}
                  </span>
                </span>
              </Link>
              <Link to="/entrainement/atlas" className="nouveaute-item" onClick={() => setOuvert(false)}>
                <span className="nouveaute-ico">
                  <GameIcon id="atlas" size={26} />
                </span>
                <span className="nouveaute-txt">
                  <strong>{dit('Atlas', 'Atlas')}</strong>
                  <span className="muted">
                    {dit('Un nouveau mini-jeu : un panorama 360° du monde, devinez où vous êtes.', 'A new mini-game: a 360° panorama somewhere in the world, guess where you are.')}
                  </span>
                </span>
              </Link>
              <Link to="/entrainement/pokedle" className="nouveaute-item" onClick={() => setOuvert(false)}>
                <span className="nouveaute-ico">
                  <GameIcon id="pokedle" size={26} />
                </span>
                <span className="nouveaute-txt">
                  <strong>{dit('Pokédle', 'Pokédle')}</strong>
                  <span className="muted">{dit('Un nouveau mini-jeu : devinez le Pokémon du jour.', 'A new mini-game: guess the Pokémon of the day.')}</span>
                </span>
              </Link>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
