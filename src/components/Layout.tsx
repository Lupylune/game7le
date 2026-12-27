import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useLueur, useRevelations } from '../lib/finitions';
import { brancheSon } from '../lib/son';
import { usePseudo } from '../lib/usePseudo';
import { useApparence } from '../lib/useApparence';
import { useBadgeEpingle } from '../lib/useBadges';
import { useVersionPerimee } from '../lib/version';
import Compte, { BoutonCompte } from './Compte';
import { MenuLangue, MenuVolume } from './Deroulants';
import Nouveautes from './Nouveautes';
import PseudoModal from './PseudoModal';
import Scene from './Scene';
import { dit } from '../lib/langue';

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
  // Finitions : blocs révélés à leur entrée dans la fenêtre, lueur au survol des cartes.
  const contenuRef = useRef<HTMLElement>(null);
  useRevelations(contenuRef, pathname);
  useLueur();
  const perimee = useVersionPerimee(pathname);
  useEffect(() => brancheSon(), []);
  return (
    <div className="page">
      <Scene />
      <PseudoModal />
      <Compte />
      <header className="top-bar">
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
          <MenuVolume />
          <MenuLangue />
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
    </div>
  );
}
