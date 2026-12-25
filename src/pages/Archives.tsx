import { Link, useSearchParams } from 'react-router-dom';
import { LANCEMENT, todayStr } from '../lib/rng';
import { formatDateFr, formatMs } from '../lib/time';
import { meilleurParDate } from '../lib/stats';
import { useHistorique } from '../lib/useHistorique';
import { usePseudo } from '../lib/usePseudo';
import Pagination from '../components/Pagination';
import { SymEtincelle } from '../components/GameIcon';
import { joursEnregistres } from '../lib/enregistrement';
import { dit, LOCALE } from '../lib/langue';

/** Jours d'un mois `AAAA-MM`, du plus récent au plus ancien, bornés au jeu. */
function joursDuMois(mois: string, today: string): string[] {
  const [a, m] = mois.split('-').map(Number);
  // Arithmétique en UTC : indépendante du fuseau du navigateur.
  const n = new Date(Date.UTC(a, m, 0)).getUTCDate();
  return Array.from({ length: n }, (_, i) => `${mois}-${String(n - i).padStart(2, '0')}`).filter(
    (d) => d >= LANCEMENT && d <= today,
  );
}

const decale = (mois: string, de: number) => {
  const [a, m] = mois.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1 + de, 1)).toISOString().slice(0, 7);
};

const nomMois = (mois: string) =>
  new Date(`${mois}-01T00:00:00Z`).toLocaleDateString(LOCALE, { month: 'long', year: 'numeric', timeZone: 'UTC' });

export default function Archives() {
  // Meilleur temps par jour, direct ou archive confondus.
  const runs = meilleurParDate(useHistorique(usePseudo()));
  const today = todayStr();
  const enregistres = joursEnregistres();
  // Un mois par page, dans l'URL : revenir d'un jour rejoué retrouve le sien
  const [params, setParams] = useSearchParams();
  const [premier, dernier] = [LANCEMENT.slice(0, 7), today.slice(0, 7)];
  const demande = params.get('mois') ?? '';
  const mois = /^\d{4}-(0[1-9]|1[0-2])$/.test(demande) && demande >= premier && demande <= dernier ? demande : dernier;
  const jours = joursDuMois(mois, today);
  const va = (de: number) => {
    const m = decale(mois, de);
    setParams(m === dernier ? {} : { mois: m }, { replace: true });
  };
  const pages = (haut: boolean) => (
    <Pagination
      titre={nomMois(mois)}
      detail={haut ? dit(`${jours.filter((d) => runs[d]).length} joués sur ${jours.length}`, `${jours.filter((d) => runs[d]).length} played out of ${jours.length}`) : undefined}
      avant={mois > premier ? { libelle: dit('Mois précédent', 'Previous month'), va: () => va(-1) } : null}
      apres={mois < dernier ? { libelle: dit('Mois suivant', 'Next month'), va: () => va(1) } : null}
      remonte={!haut}
    />
  );

  return (
    <div className="prose" style={{ maxWidth: 560 }}>
      <h1>{dit('Archives', 'Archive')}</h1>
      <p className="muted">
        {dit("Rejouez les défis des jours précédents (chaque jour a son propre tirage de 7 épreuves). Les temps d'archive sont conservés (le meilleur temps par jour) mais seule la course du jour compte pour la série.", 'Replay the challenges of past days (each day has its own draw of 7 games). Archive times are kept (best time per day) but only the race on the day itself counts for your streak.')}
      </p>
      {pages(true)}
      <ul className="archive-list" key={mois}>
        {jours.map((date) => {
          const run = runs[date];
          return (
            <li key={date}>
              <span className="date">
                {formatDateFr(date)}
                {date === today && dit(' · aujourd’hui', ' · today')}
              </span>
              {run ? (
                <>
                  <span className="time">
                    {formatMs(run.totalMs)} {run.flawless && <SymEtincelle size={14} />}
                  </span>
                  {enregistres.has(date) && (
                    <Link className="btn btn-sm" to={`/revoir/${date}`}>
                      {dit('Revoir', 'Watch')}
                    </Link>
                  )}
                  <Link className="btn btn-sm" to={`/jouer/${date}`}>
                    {dit('Rejouer', 'Replay')}
                  </Link>
                </>
              ) : (
                <Link className="btn btn-primary btn-sm" to={`/jouer/${date}`}>
                  {dit('Jouer', 'Play')}
                </Link>
              )}
            </li>
          );
        })}
      </ul>
      {pages(false)}
    </div>
  );
}
