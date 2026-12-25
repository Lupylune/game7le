import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useEnteteDefilee, useLueur, useRevelations } from '../lib/finitions';
import { salonsOuverts } from '../lib/salon';
import { brancheSon } from '../lib/son';
import { loadSettings, saveSettings } from '../lib/storage';
import { usePseudo, useSonActif } from '../lib/usePseudo';
import { useApparence } from '../lib/useApparence';
import { useBadgeEpingle } from '../lib/useBadges';
import { useVersionPerimee } from '../lib/version';
import Compte, { BoutonCompte } from './Compte';
import Nouveautes from './Nouveautes';
import PseudoModal from './PseudoModal';
import Scene from './Scene';
import { changeLangue, dit } from '../lib/langue';

function basculeSon() {
  const s = loadSettings();
  // rallumer après avoir tout décoché un à un doit bien rendre du son
  const muet = !s.musique && !s.bruitages;
  saveSettings({ ...s, son: !s.son, ...(!s.son && muet ? { musique: true, bruitages: true } : {}) });
}

export default function Layout() {
  // Charge le badge épinglé au pseudo depuis le serveur dès l'ouverture de
  // l'app (la BDD fait foi ; les pages qui l'affichent partagent ce store).
  const pseudo = usePseudo();
  useBadgeEpingle(pseudo);
  useApparence(pseudo);
  // Le pathname sert de clé au conteneur de page : React remonte le nœud à
  // chaque navigation, ce qui rejoue l'animation d'entrée. Tout le reste de
  // l'app est animé, le changement de page était le seul saut sec — et la
  // query (?onglet=…) est volontairement exclue, changer d'onglet dans une même
  // page ne doit pas la faire réapparaître.
  const { pathname } = useLocation();
  // Finitions : barre du haut en verre une fois la page défilée, blocs révélés
  // à leur entrée dans la fenêtre, lueur au survol des cartes.
  const enteteRef = useRef<HTMLElement>(null);
  const contenuRef = useRef<HTMLElement>(null);
  useEnteteDefilee(enteteRef);
  useRevelations(contenuRef, pathname);
  useLueur();
  const son = useSonActif();
  const perimee = useVersionPerimee(pathname);
  useEffect(() => brancheSon(), []);
  return (
    <div className="page">
      <Scene />
      <PseudoModal />
      <Compte />
      <header className="top-bar" ref={enteteRef}>
        <Link to="/" className="marque">
          G7
        </Link>
        <BoutonCompte />
        <div className="top-right">
          <Nouveautes />
          <Link to="/profil" className="icon-btn" aria-label={dit('Mon profil', 'My profile')} title={dit('Mon profil', 'My profile')}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4.5 20.5 C5.5 16.5 8.5 14.5 12 14.5 C15.5 14.5 18.5 16.5 19.5 20.5" />
            </svg>
          </Link>
          <button
            className="icon-btn"
            aria-label={dit('Son', 'Sound')}
            aria-pressed={son}
            title={son ? dit('Couper le son', 'Mute') : dit('Remettre le son', 'Unmute')}
            onClick={basculeSon}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9.5 V14.5 H7.5 L12 18.5 V5.5 L7.5 9.5 Z" fill="currentColor" />
              {son ? <path d="M15.5 9 A4.2 4.2 0 0 1 15.5 15 M18.2 6.2 A8.2 8.2 0 0 1 18.2 17.8" /> : <path d="M16 9.5 L21 14.5 M21 9.5 L16 14.5" />}
            </svg>
          </button>
          <button
            type="button"
            className="icon-btn"
            lang={dit('en', 'fr')}
            aria-label={dit('English', 'Français')}
            title={dit('English', 'Français')}
            onClick={() => changeLangue(dit('en', 'fr'))}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M5 21.5 V3.5 C8.5 1.8 11.5 5.2 19.5 3.5 V14 C11.5 15.7 8.5 12.3 5 14" />
            </svg>
          </button>
          <Link to="/parametres" className="icon-btn" aria-label={dit('Paramètres', 'Settings')} title={dit('Paramètres', 'Settings')}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </Link>
        </div>
      </header>
      {perimee && (
        <p className="version-perimee" role="status">
          {dit('Une nouvelle version du site est en ligne.', 'A new version of the site is online.')}
          <button type="button" className="btn btn-primary btn-sm" onClick={() => window.location.reload()}>
            {dit('Recharger', 'Reload')}
          </button>
        </p>
      )}
      <main className="content" ref={contenuRef}>
        <div className="page-entree" key={pathname}>
          <Outlet />
        </div>
      </main>
      <footer className="footer">
        <Link to="/profil">{dit('Profil', 'Profile')}</Link>
        <Link to="/vestiaire">{dit('Vestiaire', 'Wardrobe')}</Link>
        <Link to="/comment-jouer">{dit('Comment jouer', 'How to play')}</Link>
        <Link to="/entrainement">{dit('Entraînement', 'Practice')}</Link>
        <Link to="/illimite">{dit('Illimité', 'Unlimited')}</Link>
        {salonsOuverts && <Link to="/salon">{dit('Salon', 'Rooms')}</Link>}
        <Link to="/archives">{dit('Archives', 'Archive')}</Link>
        <Link to="/classement">{dit('Classement', 'Leaderboard')}</Link>
        <Link to="/statistiques">{dit('Statistiques', 'Statistics')}</Link>
        <Link to="/parametres">{dit('Paramètres', 'Settings')}</Link>
      </footer>
    </div>
  );
}
