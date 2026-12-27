import { useEffect, useState } from 'react';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import { JEU_PAR_ID } from '../games';
import LecteurRun from '../components/LecteurRun';
import { estEnregistrement, loadEnregistrement, runFini, type Enregistrement } from '../lib/enregistrement';
import { lundiStr, todayStr } from '../lib/rng';
import { fetchApparence, fetchEnregistrement } from '../lib/sync';
import { formatDateFr, formatMs } from '../lib/time';
import { useHistorique, useHistoriqueDefis } from '../lib/useHistorique';
import { usePseudo } from '../lib/usePseudo';
import { dit } from '../lib/langue';

/**
 * Revoir un run : `/revoir/:date?pseudo=…&defi=1`. Sans pseudo (ou avec le
 * sien), l'enregistrement local d'abord ; sinon celui du serveur, qui ne garde
 * que les runs en direct. Le défi en cours (jour, ou semaine pour le défi
 * difficile) reste sous verrou tant qu'on ne l'a pas soi-même terminé :
 * revoir un run, c'est voir la solution.
 */
export default function Revoir() {
  const { date = '' } = useParams();
  const [params] = useSearchParams();
  const defi = params.get('defi') === '1';
  // Venu de l'écran de fin : c'est ce run-là qu'on veut, pas le meilleur du jour
  const fini = (useLocation().state as { fini?: boolean } | null)?.fini === true;
  const monPseudo = usePseudo();
  const pseudo = params.get('pseudo') || monPseudo;
  const moi = pseudo === monPseudo;

  const runs = useHistorique(monPseudo);
  const defis = useHistoriqueDefis(monPseudo);
  const enCours = defi ? date === lundiStr() : date === todayStr();
  const fait = (defi ? defis : runs).some((r) => r.date === date);
  const verrouille = enCours && !fait && !moi;

  // undefined : chargement ; null : aucun enregistrement
  const [enr, setEnr] = useState<Enregistrement | null | undefined>(undefined);
  const [look, setLook] = useState<string>();
  useEffect(() => {
    if (verrouille) return;
    let vivant = true;
    setEnr(undefined);
    const local = moi ? ((fini && runFini(date, defi)) || loadEnregistrement(date, defi)) : null;
    const connu = (id: string) => JEU_PAR_ID.has(id);
    Promise.all([local ?? fetchEnregistrement(pseudo, date, defi), moi ? undefined : fetchApparence(pseudo)]).then(([e, l]) => {
      if (!vivant) return;
      setLook(moi ? undefined : (l ?? ''));
      setEnr(estEnregistrement(e, connu) && e.date === date && e.defi === defi ? e : null);
    });
    return () => {
      vivant = false;
    };
  }, [verrouille, moi, fini, pseudo, date, defi]);

  const titre = defi ? dit(`Défi difficile — semaine du ${formatDateFr(date)}`, `Hard challenge — week of ${formatDateFr(date)}`) : formatDateFr(date);

  if (verrouille) {
    return (
      <div className="interstitial">
        <h2>{dit('Run de ', 'Run by ')}{pseudo}</h2>
        <p className="muted mt-4">{titre}</p>
        <p className="mt-4">
          {dit('Terminez ', 'Finish ')}{defi ? dit('le défi difficile', 'the hard challenge') : dit('le défi du jour', "today's challenge")}{dit(' pour revoir le run des autres : il dévoile les solutions.', " to watch other players' runs: they give away the solutions.")}
        </p>
        <Link className="btn btn-primary mt-6" to={defi ? '/defi' : '/jouer'}>
          {dit('Jouer', 'Play')}
        </Link>
      </div>
    );
  }

  return (
    <div className="revoir">
      <div className="revoir-titre">
        <h1>{dit('Run de ', 'Run by ')}{pseudo}</h1>
        <p className="muted">
          {titre}
          {enr && <> · {formatMs(enr.totalMs)}</>}
        </p>
      </div>
      {enr === undefined ? (
        <p className="muted revoir-etat">{dit("Chargement de l'enregistrement…", 'Loading the recording…')}</p>
      ) : enr === null ? (
        <p className="muted revoir-etat">
          {enCours && !moi
            ? dit("Cette relecture dévoile les solutions : elle s'ouvrira à tous une fois le défi terminé. D'ici là, il faut avoir fini le défi dans ce navigateur, ou être connecté.", 'This replay gives away the solutions: it opens to everyone once the challenge is over. Until then, you need to have finished the challenge in this browser, or be signed in.')
            : dit("Pas d'enregistrement pour ce run : seuls les runs en direct joués depuis l'arrivée de la relecture sont gardés, et au-delà d'un mois, seulement ceux du top 10 du jour.", "No recording for this run: only live runs played since replays were added are kept, and after a month, only those of the day's top 10.")}
        </p>
      ) : (
        <LecteurRun key={`${pseudo}-${date}-${defi}`} enr={enr} look={look} />
      )}
    </div>
  );
}
