import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import type { RunPourStats } from '../lib/stats';
import { useBadges } from '../lib/useBadges';
import { aDecouvrir, debloques } from '../lib/vestiaire';
import { Vignette } from './Compagnon';
import { dit } from '../lib/langue';

/** Fin de run : ce qui vient de se débloquer au vestiaire, s'il y a du neuf. */
export default function Deblocages({ pseudo, run, defi }: { pseudo: string; run: RunPourStats | null; defi: boolean }) {
  // le run qu'on vient de finir n'est peut-être pas encore remonté du serveur
  const plus = useMemo(() => (run ? { [defi ? 'defis' : 'runs']: run } : {}), [run, defi]);
  const neufs = aDecouvrir(debloques(useBadges(pseudo, true, plus)));
  if (neufs.length === 0) return null;
  return (
    <Link to="/vestiaire" className="deblocages">
      <span className="deblocages-lots">
        {neufs.slice(0, 4).map((o) => (
          <Vignette key={o.id} ou={o.ou} id={o.id} cote={52} />
        ))}
      </span>
      <span className="deblocages-texte">
        <strong>{neufs.length === 1 ? dit(`Débloqué : ${neufs[0].nom}`, `Unlocked: ${neufs[0].nom}`) : dit(`${neufs.length} objets débloqués`, `${neufs.length} items unlocked`)}</strong>
        <span>{dit('Passer au vestiaire →', 'Go to the wardrobe →')}</span>
      </span>
    </Link>
  );
}
