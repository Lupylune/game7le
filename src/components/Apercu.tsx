import { useState } from 'react';

const image = (nom: string) => `${import.meta.env.BASE_URL}apercus/${nom}.webp`;
const calme = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Un mini-jeu en train d'être résolu, en boucle (`scripts/build-apercus.mjs`).
 * Un clic l'arrête ou le relance ; à l'arrêt, une image fixe la remplace.
 */
export default function Apercu({ id, nom }: { id: string; nom: string }) {
  const [enMarche, setEnMarche] = useState(() => !calme());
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
          ▶
        </span>
      )}
    </button>
  );
}
