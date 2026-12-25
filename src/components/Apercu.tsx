import { useState } from 'react';
import IconePixel from './IconePixel';

const image = (nom: string) => `${import.meta.env.BASE_URL}apercus/${nom}.webp`;

/**
 * Un mini-jeu en train d'être résolu, en boucle (`scripts/build-apercus.mjs`).
 * À l'arrêt, une image fixe : rien ne bouge ni ne se télécharge avant le clic.
 */
export default function Apercu({ id, nom }: { id: string; nom: string }) {
  const [enMarche, setEnMarche] = useState(false);
  const [absent, setAbsent] = useState(false); // jeu tout neuf, pas encore filmé
  if (absent) return null;
  return (
    <button
      type="button"
      className="apercu"
      aria-label={`${enMarche ? 'Arrêter' : 'Lancer'} l'aperçu : ${nom}`}
      onClick={() => setEnMarche((v) => !v)}
    >
      <img
        key={String(enMarche)}
        src={image(enMarche ? id : `${id}-fixe`)}
        width={480}
        height={360}
        loading="lazy"
        decoding="async"
        alt=""
        onError={() => setAbsent(true)}
      />
      {!enMarche && (
        <span className="apercu-marche" aria-hidden>
          <IconePixel dessin="jouer" size={26} />
        </span>
      )}
    </button>
  );
}
