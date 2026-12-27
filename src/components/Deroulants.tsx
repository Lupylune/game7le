import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { changeLangue, dit, LANGUE, LANGUES } from '../lib/langue';
import { joue } from '../lib/son';
import { loadSettings, saveSettings } from '../lib/storage';
import { useVolume } from '../lib/usePseudo';

/**
 * Un bouton de la barre du haut et le petit panneau qu'il déroule. Il se referme
 * au clic à côté, à Échap, ou quand le foyer s'en va.
 *
 * On peut l'ouvrir en pleine épreuve : comme pour l'aide (`AideJeu`), rien de ce qui
 * s'y passe n'atteint le jeu ni l'enregistreur (`data-hors-jeu`), et le champ de
 * l'épreuve retrouve le foyer en sortant.
 */
function Deroulant({ nom, icone, children }: { nom: string; icone: ReactNode; children: (ferme: () => void) => ReactNode }) {
  const [ouvert, setOuvert] = useState(false);
  const boiteRef = useRef<HTMLDivElement>(null);
  const boutonRef = useRef<HTMLButtonElement>(null);
  const avantRef = useRef<Element | null>(null);
  const ferme = () => setOuvert(false);

  useEffect(() => {
    if (!ouvert) return;
    const dehors = (e: PointerEvent) => {
      if (!(e.target instanceof Node && boiteRef.current?.contains(e.target))) ferme();
    };
    window.addEventListener('pointerdown', dehors, true);
    return () => window.removeEventListener('pointerdown', dehors, true);
  }, [ouvert]);

  // avant l'affichage : la première frappe qui suit doit déjà arriver dans le champ
  useLayoutEffect(() => {
    if (!ouvert) return;
    const boite = boiteRef.current;
    const bouton = boutonRef.current;
    boite?.querySelector<HTMLElement>('[data-premier]')?.focus({ preventScroll: true });
    return () => {
      const ici = document.activeElement;
      if (ici && ici !== document.body && !boite?.contains(ici)) return; // on est déjà ailleurs
      const avant = avantRef.current;
      if (avant instanceof HTMLElement && avant.isConnected && avant !== document.body) avant.focus({ preventScroll: true });
      else bouton?.focus({ preventScroll: true });
    };
  }, [ouvert]);

  const clavier = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape') ferme();
  };
  return (
    <div
      className="deroulant"
      ref={boiteRef}
      data-hors-jeu
      onKeyDown={clavier}
      onKeyUp={(e) => e.stopPropagation()}
      onBlur={(e) => e.relatedTarget instanceof Node && !boiteRef.current?.contains(e.relatedTarget) && ferme()}
    >
      <button
        type="button"
        className="icon-btn"
        ref={boutonRef}
        aria-label={nom}
        aria-haspopup="true"
        aria-expanded={ouvert}
        title={nom}
        // la souris ne prend pas le foyer au champ de l'épreuve
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (!ouvert) avantRef.current = document.activeElement;
          setOuvert(!ouvert);
        }}
      >
        {icone}
      </button>
      {ouvert && (
        <div className="deroulant-panneau" role="group" aria-label={nom}>
          {children(ferme)}
        </div>
      )}
    </div>
  );
}

/** Haut-parleur : deux ondes, une seule quand c'est bas, une croix quand c'est coupé */
function HautParleur({ volume }: { volume: number }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9.5 V14.5 H7.5 L12 18.5 V5.5 L7.5 9.5 Z" fill="currentColor" />
      {volume === 0 ? (
        <path d="M16 9.5 L21 14.5 M21 9.5 L16 14.5" />
      ) : (
        <path d={volume < 40 ? 'M15.5 9 A4.2 4.2 0 0 1 15.5 15' : 'M15.5 9 A4.2 4.2 0 0 1 15.5 15 M18.2 6.2 A8.2 8.2 0 0 1 18.2 17.8'} />
      )}
    </svg>
  );
}

/** À zéro, on coupe et le volume d'avant attend ; tout autre niveau rallume. */
function regle(volume: number) {
  const s = loadSettings();
  if (volume === 0) return saveSettings({ ...s, son: false });
  // rallumer après avoir tout décoché un à un doit bien rendre du son
  const muet = !s.musique && !s.bruitages;
  saveSettings({ ...s, son: true, volume, ...(!s.son && muet ? { musique: true, bruitages: true } : {}) });
}

export function MenuVolume() {
  const volume = useVolume();
  const nom = dit('Volume du son', 'Sound volume');
  return (
    <Deroulant nom={nom} icone={<HautParleur volume={volume} />}>
      {() => (
        <div className="menu-volume">
          <button
            type="button"
            className="icon-btn"
            aria-label={volume ? dit('Couper le son', 'Mute') : dit('Remettre le son', 'Unmute')}
            title={volume ? dit('Couper le son', 'Mute') : dit('Remettre le son', 'Unmute')}
            onClick={() => regle(volume ? 0 : loadSettings().volume || 60)}
          >
            <HautParleur volume={volume} />
          </button>
          <input
            type="range"
            data-premier
            min={0}
            max={100}
            step={5}
            value={volume}
            style={{ '--plein': `${volume}%` } as CSSProperties}
            aria-label={nom}
            aria-valuetext={`${volume} %`}
            onChange={(e) => regle(Number(e.target.value))}
            // un « tic » au lâcher : on entend le niveau choisi, même sans musique
            onPointerUp={() => joue('clic')}
          />
          <output>{volume} %</output>
        </div>
      )}
    </Deroulant>
  );
}

export function MenuLangue() {
  return (
    <Deroulant
      nom={dit('Langue', 'Language')}
      icone={
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M5 21.5 V3.5 C8.5 1.8 11.5 5.2 19.5 3.5 V14 C11.5 15.7 8.5 12.3 5 14" />
        </svg>
      }
    >
      {(ferme) => (
        <ul className="menu-langues">
          {LANGUES.map(([code, nom]) => {
            const ici = code === LANGUE;
            return (
              <li key={code}>
                <button type="button" lang={code} aria-current={ici || undefined} data-premier={ici || undefined} onClick={() => (ici ? ferme() : changeLangue(code))}>
                  {nom}
                  {ici && (
                    <svg viewBox="0 0 12 12" width="14" height="14" fill="currentColor" shapeRendering="crispEdges" aria-hidden="true">
                      <path d="M1 6h2v2H1zM3 8h2v2H3zM5 6h2v2H5zM7 4h2v2H7zM9 2h2v2H9z" />
                    </svg>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </Deroulant>
  );
}
