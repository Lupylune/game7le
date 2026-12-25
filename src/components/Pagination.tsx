import { useRef } from 'react';
import { dit } from '../lib/langue';

interface Pas {
  libelle: string;
  va: () => void;
}

/** ‹ titre › : passer d'une page de liste à l'autre. `null` : pas plus loin. */
export default function Pagination({
  titre,
  detail,
  avant,
  apres,
  remonte = false,
}: {
  titre: string;
  detail?: string;
  avant: Pas | null;
  apres: Pas | null;
  /** Sous la liste : la page suivante se lit depuis son début */
  remonte?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  const bouton = (p: Pas | null, signe: string, defaut: string) => (
    <button
      type="button"
      className="btn btn-sm"
      aria-label={p?.libelle ?? defaut}
      title={p?.libelle}
      disabled={!p}
      onClick={() => {
        p?.va();
        if (remonte) ref.current?.parentElement?.scrollIntoView({ block: 'start' });
      }}
    >
      {signe}
    </button>
  );
  return (
    <nav className="pagination" aria-label={dit('Pages', 'Pages')} ref={ref}>
      {bouton(avant, '‹', dit('Pas de page précédente', 'No previous page'))}
      <span aria-live={remonte ? undefined : 'polite'}>
        <strong>{titre}</strong>
        {detail && <small className="muted">{detail}</small>}
      </span>
      {bouton(apres, '›', dit('Pas de page suivante', 'No next page'))}
    </nav>
  );
}
