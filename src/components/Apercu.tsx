import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import GameIcon from './GameIcon';
import IconePixel from './IconePixel';

const image = (nom: string) => `${import.meta.env.BASE_URL}apercus/${nom}.webp`;

/**
 * Un mini-jeu en train d'être résolu, en boucle (`scripts/build-apercus.mjs`).
 * Dans la page, une image fixe ; au clic, le film s'ouvre en grand, et ne se
 * télécharge qu'à ce moment-là.
 */
export default function Apercu({ id, nom }: { id: string; nom: string }) {
  const [ouvert, setOuvert] = useState(false);
  const [absent, setAbsent] = useState(false); // jeu tout neuf, pas encore filmé
  const boutonRef = useRef<HTMLButtonElement>(null);
  if (absent) return null;
  const ferme = () => {
    setOuvert(false);
    boutonRef.current?.focus({ preventScroll: true });
  };
  return (
    <>
      <button
        type="button"
        ref={boutonRef}
        className="apercu"
        aria-label={`Voir l'aperçu : ${nom}`}
        aria-haspopup="dialog"
        onClick={() => setOuvert(true)}
      >
        <img
          src={image(`${id}-fixe`)}
          width={480}
          height={360}
          loading="lazy"
          decoding="async"
          alt=""
          onError={() => setAbsent(true)}
        />
        <span className="apercu-marche" aria-hidden>
          <IconePixel dessin="jouer" size={26} />
        </span>
      </button>
      {ouvert && <Film id={id} nom={nom} onFerme={ferme} />}
    </>
  );
}

function Film({ id, nom, onFerme }: { id: string; nom: string; onFerme: () => void }) {
  const fermeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => fermeRef.current?.focus({ preventScroll: true }), []);
  const clavier = (e: KeyboardEvent) => {
    if (e.key === 'Escape') onFerme();
    // un seul bouton dans le popup : la tabulation y reste
    if (e.key === 'Tab') e.preventDefault();
  };
  return createPortal(
    <div
      className="modal-overlay"
      onClick={onFerme}
      onKeyDown={clavier}
      // un clic à côté du bouton ne lui prend pas le foyer : Échap reste entendue
      onMouseDown={(e) => e.preventDefault()}
    >
      <div
        className="apercu-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="apercu-titre"
        onClick={(e) => e.stopPropagation()}
      >
        <header>
          <h2 id="apercu-titre">
            <GameIcon id={id} size={24} /> {nom}
          </h2>
          <button type="button" className="btn btn-sm" ref={fermeRef} onClick={onFerme}>
            Fermer
          </button>
        </header>
        {/* l'image fixe tient la place le temps que le film arrive */}
        <img
          src={image(id)}
          width={960}
          height={720}
          alt={`${nom}, en train d'être résolu`}
          style={{ backgroundImage: `url("${image(`${id}-fixe`)}")` }}
        />
      </div>
    </div>,
    document.body,
  );
}
