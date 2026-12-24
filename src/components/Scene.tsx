import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { taillePixel } from '../lib/paysage';
import { cadre, ecouteCadre, Metteur, posePage } from '../lib/voyage';

/**
 * Décor en pixels, monté une fois par le Layout, derrière toute l'app. L'accueil
 * montre le lac ; un run fait traverser au renard un lieu par épreuve.
 *
 * Deux cadences : 60 images/s quand le renard court et que le monde défile, 8 le
 * reste du temps, épreuves comprises — il attend à côté du plateau, le décor vit.
 * À 8 images/s sur un canvas de quelques centaines de pixels de large, le coût
 * est négligeable devant un jeu chronométré. Sous `prefers-reduced-motion`,
 * chaque lieu est montré fixe.
 */
export default function Scene() {
  const { pathname } = useLocation();
  const toileRef = useRef<HTMLCanvasElement>(null);
  const [voile, setVoile] = useState(() => cadre().voile);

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
      metteur = new Metteur(c, L, H, document.documentElement.dataset.theme === 'light' ? 'light' : 'dark');
      metteur.dessine(performance.now(), calme.matches);
    };
    const boucle = (t: number) => {
      raf = requestAnimationFrame(boucle);
      if (calme.matches) return;
      const vif = metteur.enMouvement(t);
      if (!vif && t - dernier < 125) return;
      dernier = t;
      metteur.dessine(t, false);
    };
    const maj = () => {
      setVoile(cadre().voile);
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
    const theme = new MutationObserver(prepare);
    theme.observe(document.documentElement, { attributeFilter: ['data-theme'] });
    window.addEventListener('resize', redimensionne);
    return () => {
      cancelAnimationFrame(raf);
      desabonne();
      theme.disconnect();
      window.removeEventListener('resize', redimensionne);
    };
  }, []);

  return (
    <div className="scene" aria-hidden="true">
      <canvas ref={toileRef} />
      <div className="scene-voile" style={{ opacity: voile }} />
    </div>
  );
}
