import { useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { useEnteteDefilee, useLueur, useRevelations } from '../lib/finitions';
import { brancheSon } from '../lib/son';
import { loadSettings, saveSettings } from '../lib/storage';
import { useConsignesVisibles, usePseudo, useSonActif } from '../lib/usePseudo';
import { useBadgeEpingle } from '../lib/useBadges';
import Nouveautes from './Nouveautes';
import PseudoModal from './PseudoModal';
import Scene from './Scene';

function toggleTheme() {
  const s = loadSettings();
  const cur = document.documentElement.dataset.theme ?? 'light';
  saveSettings({ ...s, theme: cur === 'dark' ? 'light' : 'dark' });
}

function basculeSon() {
  const s = loadSettings();
  // rallumer après avoir tout décoché un à un doit bien rendre du son
  const muet = !s.musique && !s.bruitages;
  saveSettings({ ...s, son: !s.son, ...(!s.son && muet ? { musique: true, bruitages: true } : {}) });
}

export default function Layout() {
  // Charge le badge épinglé au pseudo depuis le serveur dès l'ouverture de
  // l'app (la BDD fait foi ; les pages qui l'affichent partagent ce store).
  useBadgeEpingle(usePseudo());
  // Le pathname sert de clé au conteneur de page : React remonte le nœud à
  // chaque navigation, ce qui rejoue l'animation d'entrée. Tout le reste de
  // l'app est animé, le changement de page était le seul saut sec — et la
  // query (?onglet=…) est volontairement exclue, changer d'onglet dans une même
  // page ne doit pas la faire réapparaître.
  const { pathname } = useLocation();
  // Posé sur la racine plutôt que dans chaque épreuve : le CSS masque d'un coup
  // la ligne de règles et les rappels `.game-aide`, sans toucher aux jeux.
  const consignes = useConsignesVisibles();
  // Finitions : barre du haut en verre une fois la page défilée, blocs révélés
  // à leur entrée dans la fenêtre, lueur au survol des cartes.
  const enteteRef = useRef<HTMLElement>(null);
  const contenuRef = useRef<HTMLElement>(null);
  useEnteteDefilee(enteteRef);
  useRevelations(contenuRef, pathname);
  useLueur();
  const son = useSonActif();
  useEffect(() => brancheSon(), []);
  return (
    <div className={consignes ? 'page' : 'page sans-consignes'}>
      <Scene />
      <PseudoModal />
      <header className="top-bar" ref={enteteRef}>
        <Link to="/" className="marque">
          G7
        </Link>
        <div className="top-right">
          <Nouveautes />
          <Link to="/profil" className="icon-btn" aria-label="Mon profil" title="Mon profil">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="8" r="4" />
              <path d="M4.5 20.5 C5.5 16.5 8.5 14.5 12 14.5 C15.5 14.5 18.5 16.5 19.5 20.5" />
            </svg>
          </Link>
          <button
            className="icon-btn"
            aria-label="Son"
            aria-pressed={son}
            title={son ? 'Couper le son' : 'Remettre le son'}
            onClick={basculeSon}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 9.5 V14.5 H7.5 L12 18.5 V5.5 L7.5 9.5 Z" fill="currentColor" />
              {son ? <path d="M15.5 9 A4.2 4.2 0 0 1 15.5 15 M18.2 6.2 A8.2 8.2 0 0 1 18.2 17.8" /> : <path d="M16 9.5 L21 14.5 M21 9.5 L16 14.5" />}
            </svg>
          </button>
          <button className="icon-btn" aria-label="Changer de thème" title="Changer de thème" onClick={toggleTheme}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z" />
            </svg>
          </button>
          <Link to="/parametres" className="icon-btn" aria-label="Paramètres" title="Paramètres">
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <circle cx="12" cy="12" r="3" />
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
            </svg>
          </Link>
        </div>
      </header>
      <main className="content" ref={contenuRef}>
        <div className="page-entree" key={pathname}>
          <Outlet />
        </div>
      </main>
      <footer className="footer">
        <Link to="/profil">Profil</Link>
        <Link to="/a-propos">À propos</Link>
        <Link to="/comment-jouer">Comment jouer</Link>
        <Link to="/entrainement">Entraînement</Link>
        <Link to="/archives">Archives</Link>
        <Link to="/classement">Classement</Link>
        <Link to="/statistiques">Statistiques</Link>
        <Link to="/parametres">Paramètres</Link>
      </footer>
    </div>
  );
}
