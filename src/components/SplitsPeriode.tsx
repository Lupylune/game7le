import type { CSSProperties } from 'react';
import type { JourSemaine } from '../lib/classement';
import { formatMs, jourMois, nomJour } from '../lib/time';
import { SymEtincelle } from './GameIcon';
import { dit } from '../lib/langue';

/**
 * Détail d'une entrée des classements mensuel et général : les meilleurs runs
 * de la période, du plus rapide au plus lent. Contrairement au détail
 * hebdomadaire on ne peut pas lister tous les jours (un mois, voire toute
 * l'histoire du jeu) : la liste est tronquée et `total` rappelle le nombre réel
 * de jours joués, qui est ce qui décide du classement.
 */
export default function SplitsPeriode({
  jours,
  total,
}: {
  jours: JourSemaine[];
  total?: number;
}) {
  if (jours.length === 0) return null;
  const tries = [...jours].sort((x, y) => x.ms - y.ms);
  const restants = (total ?? jours.length) - tries.length;
  return (
    <table className="run-splits">
      <tbody>
        {tries.map((j, i) => (
          <tr key={j.date} style={{ '--i': i } as CSSProperties}>
            <td>{nomJour(j.date)}</td>
            <td className="muted">
              {jourMois(j.date)}/{j.date.slice(2, 4)}
            </td>
            <td className="duree">{formatMs(j.ms)}</td>
            <td className="adj">
              {j.flawless && <SymEtincelle />}
              {i === 0 && tries.length > 1 && (
                <span className="bonus" title={dit('Meilleur temps de la période', 'Best time of the period')}>
                  {' '}
                  record
                </span>
              )}
            </td>
          </tr>
        ))}
        {restants > 0 && (
          <tr className="vide" style={{ '--i': tries.length } as CSSProperties}>
            <td colSpan={4}>
              +{' '}
              {dit(
                restants > 1 ? `${restants} autres jours joués` : '1 autre jour joué',
                restants > 1 ? `${restants} other days played` : '1 other day played',
              )}
            </td>
          </tr>
        )}
      </tbody>
    </table>
  );
}
