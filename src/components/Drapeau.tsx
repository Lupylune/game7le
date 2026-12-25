import type { Langue } from '../lib/langue';

/** Drapeau d'une langue, aux couleurs officielles (les emojis de drapeau manquent sous Windows). */
export default function Drapeau({ langue }: { langue: Langue }) {
  return (
    <svg
      viewBox={langue === 'fr' ? '0 0 3 2' : '0 0 60 30'}
      preserveAspectRatio="xMidYMid slice"
      width={24}
      height={16}
      aria-hidden="true"
    >
      {langue === 'fr' ? (
        <>
          <path fill="#fff" d="M0 0h3v2H0z" />
          <path fill="#000091" d="M0 0h1v2H0z" />
          <path fill="#e1000f" d="M2 0h1v2H2z" />
        </>
      ) : (
        <>
          <clipPath id="drapeau-quartiers">
            <path d="M30 15h30v15zv15H0zH0V0zV0h30z" />
          </clipPath>
          <path fill="#012169" d="M0 0h60v30H0z" />
          <path stroke="#fff" strokeWidth="6" d="m0 0 60 30m0-30L0 30" />
          <path stroke="#c8102e" strokeWidth="4" d="m0 0 60 30m0-30L0 30" clipPath="url(#drapeau-quartiers)" />
          <path stroke="#fff" strokeWidth="10" d="M30 0v30M0 15h60" />
          <path stroke="#c8102e" strokeWidth="6" d="M30 0v30M0 15h60" />
        </>
      )}
    </svg>
  );
}
