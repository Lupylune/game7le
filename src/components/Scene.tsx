import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { dit } from '../lib/langue';
import { cadrePhare, taillePixel } from '../lib/paysage';
import { PAR_S } from '../lib/scene';
import { cadre, ecouteCadre, Metteur, posePage } from '../lib/voyage';

/**
 * Décor en pixels, monté une fois par le Layout, derrière toute l'app. L'accueil
 * montre le lac ; un run fait traverser au renard un lieu par épreuve.
 *
 * Deux cadences : 60 images/s quand le renard court et que le monde défile, 20 le
 * reste du temps, épreuves comprises : celle du décor (`PAR_S`), sur ses temps exacts,
 * pour que chaque image dure autant que les autres.
 * Les images du décor sont gardées (`lib/scene.ts`) : les reposer coûte un dixième
 * de milliseconde, négligeable devant un jeu chronométré. Sous `prefers-reduced-motion`,
 * chaque lieu est montré fixe.
 *
 * Au bord du lac, le phare mène aux statistiques : un lien posé sur le dessin, sous
 * le contenu des pages (rien ne l'annonce, c'est une surprise), qui laisse passer les clics là où il est vide (`.phare`).
 */
export default function Scene() {
  const { pathname } = useLocation();
  const toileRef = useRef<HTMLCanvasElement>(null);
  const [voile, setVoile] = useState(() => cadre().voile);
  const [auLac, setAuLac] = useState(() => cadre().lieu === 0);
  const [phare, setPhare] = useState<CSSProperties>({});
  // Pas dans un salon : on en sortirait sans le vouloir
  const ouvert = auLac && pathname !== '/statistiques' && !pathname.startsWith('/salon/');

  useLayoutEffect(() => posePage(pathname === '/'), [pathname]);

  useEffect(() => {
    const toile = toileRef.current!;
    const c = toile.getContext('2d')!;
    const calme = window.matchMedia('(prefers-reduced-motion: reduce)');
    let metteur: Metteur;
    let largeur = 0;
    let hauteur = 0;
    let dernier = 0;
    let raf = 0;
    let premier = true;

    const prepare = () => {
      largeur = window.innerWidth;
      hauteur = window.innerHeight;
      const taille = taillePixel();
      const L = Math.ceil(largeur / taille);
      const H = Math.ceil(hauteur / taille);
      toile.width = L;
      toile.height = H;
      toile.style.width = `${L * taille}px`;
      toile.style.height = `${H * taille}px`;
      const p = cadrePhare(L, H);
      setPhare({ left: p.x * taille, top: p.y * taille, width: p.l * taille, height: p.h * taille });
      metteur = new Metteur(c, L, H);
      // au premier affichage, le lieu se peint par petites tranches, puis apparaît ;
      // ensuite (la fenêtre a changé de taille), d'un coup
      metteur.dessine(performance.now(), calme.matches || !premier);
      premier = false;
      if (metteur.montre) toile.classList.add('peinte');
    };
    const boucle = (t: number) => {
      raf = requestAnimationFrame(boucle);
      if (calme.matches) return;
      const vif = metteur.enMouvement(t);
      const rang = Math.floor((t / 1000) * PAR_S + 1e-6);
      if (!vif && rang === dernier) return;
      dernier = rang;
      metteur.dessine(t, false);
      if (metteur.montre) toile.classList.add('peinte');
    };
    const maj = () => {
      setVoile(cadre().voile);
      setAuLac(cadre().lieu === 0 && !cadre().trajet);
      metteur.dessine(performance.now(), calme.matches);
    };
    // La barre d'adresse mobile qui se replie change la hauteur de quelques
    // dizaines de pixels : on ne redessine pas pour ça.
    const redimensionne = () => {
      if (Math.abs(largeur - window.innerWidth) > 8 || Math.abs(hauteur - window.innerHeight) > 120) prepare();
    };
    prepare();
    raf = requestAnimationFrame(boucle);
    const desabonne = ecouteCadre(maj);
    // sans animation, rien ne redessine : le ciel suit quand même l'heure
    const horloge = window.setInterval(() => calme.matches && metteur.dessine(performance.now(), true), 60_000);
    window.addEventListener('resize', redimensionne);
    return () => {
      cancelAnimationFrame(raf);
      desabonne();
      clearInterval(horloge);
      window.removeEventListener('resize', redimensionne);
    };
  }, []);

  return (
    <>
      <div className="scene" aria-hidden="true">
        <canvas ref={toileRef} />
        <div className="scene-voile" style={{ opacity: voile }} />
      </div>
      {ouvert && (
        <Link to="/statistiques" className="phare" style={phare} aria-label={dit('Statistiques', 'Statistics')} />
      )}
    </>
  );
}
