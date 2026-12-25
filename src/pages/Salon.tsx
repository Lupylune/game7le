import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Portrait, Vignette, type Allure } from '../components/Compagnon';
import IconePixel from '../components/IconePixel';
import Solutions from '../components/Solutions';
import VueDirect from '../components/VueDirect';
import { jeuxCourse, JEUX_PAR_JOUR } from '../games';
import { jetonLook, lisLook } from '../lib/compagnon';
import { Emetteur } from '../lib/direct';
import {
  creeSalon, enCourse, lisCode, PLACES, salonsOuverts, useSalon,
  type Concurrent, type EtatSalon, type Joueur, type Salon as Liaison,
} from '../lib/salon';
import { SANCTUAIRE } from '../lib/paysage';
import { formatMs } from '../lib/time';
import { useApparence } from '../lib/useApparence';
import { usePseudo } from '../lib/usePseudo';
import { poseRivaux } from '../lib/voyage';
import RunPage from './RunPage';

/** `/salon` : en ouvrir un, ou rejoindre avec un code. */
export function SalonAccueil() {
  const navigate = useNavigate();
  const [saisie, setSaisie] = useState('');
  const [erreur, setErreur] = useState(false);
  const rejoint = (e: FormEvent) => {
    e.preventDefault();
    const code = lisCode(saisie);
    if (code) navigate(`/salon/${code}`);
    else setErreur(true);
  };
  return (
    <div className="prose salon" style={{ maxWidth: 560 }}>
      <h1>Salon</h1>
      <p>
        Une course en direct jusqu'à {PLACES} : {JEUX_PAR_JOUR} épreuves tirées au hasard, les mêmes pour
        tous, départ au même instant. Le meilleur temps total l'emporte, bonus et malus compris.
      </p>
      {!salonsOuverts ? (
        <p className="muted">Les salons ne sont disponibles qu'en ligne.</p>
      ) : (
        <>
          <button type="button" className="btn btn-primary btn-lg" onClick={() => navigate(`/salon/${creeSalon()}`)}>
            Ouvrir un salon
          </button>
          <form className="compte-ligne" onSubmit={rejoint}>
            <input
              type="text"
              value={saisie}
              placeholder="Code ou lien du salon"
              aria-label="Code ou lien du salon"
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => {
                setSaisie(e.target.value);
                setErreur(false);
              }}
            />
            <button className="btn">Rejoindre</button>
          </form>
          {erreur && (
            <p className="compte-erreur" role="alert">
              Ce code n'est pas valable : il compte six lettres.
            </p>
          )}
          <p className="muted compte-note">
            Ces courses restent entre vous : elles ne comptent ni au classement ni pour les badges.
          </p>
        </>
      )}
    </div>
  );
}

const ETAT_LETTRE: Record<string, string> = { s: 'success', f: 'fail', k: 'skip' };

/** Une case par épreuve : bouclée (réussie, passée, ratée), en cours ou à venir. */
function Etapes({ j }: { j: Joueur }) {
  return (
    <span className="salon-etapes" aria-hidden>
      {Array.from({ length: JEUX_PAR_JOUR }, (_, i) => (
        <span key={i} className={ETAT_LETTRE[j.bilan[i]] ?? (i === j.bilan.length && enCourse(j) ? 'ici' : '')} />
      ))}
    </span>
  );
}

function situation(j: Concurrent): string {
  if (j.fini) return formatMs(j.total);
  if (j.abandon) return 'abandon';
  if (!j.present) return 'déconnecté';
  return `épreuve ${Math.min(j.bilan.length + 1, JEUX_PAR_JOUR)} / ${JEUX_PAR_JOUR}`;
}

/** Pendant la course : où en sont tous les coureurs, sur une ligne. */
function Bandeau({ etat }: { etat: EtatSalon }) {
  return (
    <ol className="salon-bandeau" data-hors-jeu aria-label="Avancée des joueurs">
      {etat.spectateurs > 0 && (
        <li className="spectateurs" title={`${etat.spectateurs > 1 ? `${etat.spectateurs} joueurs vous regardent` : 'Un joueur vous regarde'}`}>
          <IconePixel dessin="oeil" size={20} />
          <span className="ou">{etat.spectateurs}</span>
        </li>
      )}
      {etat.classement.map((j, i) => (
        <li key={j.id} className={`${j.id === etat.moi.id ? 'moi' : ''}${j.present && !j.abandon ? '' : ' absent'}`}>
          <span className="rang">{i + 1}</span>
          <Vignette ou="compagnon" id={lisLook(j.look).compagnon} cote={28} />
          <span className="nom">{j.pseudo}</span>
          <span className="ou">{j.fini ? formatMs(j.total) : j.abandon ? 'abandon' : !j.present ? 'parti' : `${j.bilan.length}/${JEUX_PAR_JOUR}`}</span>
        </li>
      ))}
      {etat.liaison !== 'dedans' && <li className="absent">reconnexion…</li>}
    </ol>
  );
}

/** Les coureurs que je peux regarder : il faut être arrivé soi-même. */
const aRegarder = (etat: EtatSalon) =>
  etat.moi.fini ? etat.classement.filter((j) => j.id !== etat.moi.id && j.present && enCourse(j)) : [];

function Classement({ etat, vu, onVoir }: { etat: EtatSalon; vu: string | null; onVoir: (id: string | null) => void }) {
  const visibles = new Set(aRegarder(etat).map((j) => j.id));
  const { classement, terminee, moi } = etat;
  const premier = classement[0];
  const rang = classement.findIndex((j) => j.id === moi.id) + 1;
  const reste = classement.filter((j) => enCourse(j) && j.present).length;
  const titre = terminee
    ? premier?.fini
      ? premier.id === moi.id
        ? 'Vous gagnez la course !'
        : `${premier.pseudo} gagne la course !`
      : 'Course interrompue'
    : moi.fini && rang > 0
      ? `Vous êtes ${rang === 1 ? 'en tête' : `en position ${rang}`}`
      : 'Course en cours';
  return (
    <section className="salon-course" aria-live="polite">
      <h2>{titre}</h2>
      {!terminee && (
        <p className="muted">
          {reste > 1 ? `${reste} joueurs courent encore.` : 'Un joueur court encore.'} Le classement peut changer.
        </p>
      )}
      <ol className="salon-podium">
        {classement.map((j, i) => {
          const place = j.fini ? i + 1 : 0;
          const allure: Allure = enCourse(j) && j.present ? 'course' : j.fini && i === 0 ? 'victoire' : j.fini ? 'repos' : 'defaite';
          return (
            <li key={j.id} className={`${j.id === moi.id ? 'moi' : ''}${terminee && place > 0 && place <= 3 ? ` place-${place}` : ''}`}>
              <span className="rang">{place || '–'}</span>
              <Coureur j={j} allure={allure} />
              <span className="qui">
                <strong>{j.pseudo}</strong>
                <Etapes j={j} />
              </span>
              <span className="temps">
                {situation(j)}
                {visibles.has(j.id) && (
                  <button
                    type="button"
                    className="btn btn-sm salon-oeil"
                    aria-label={`Regarder ${j.pseudo} jouer`}
                    title="Regarder en direct"
                    aria-pressed={vu === j.id}
                    onClick={() => onVoir(vu === j.id ? null : j.id)}
                  >
                    <IconePixel dessin="oeil" size={26} />
                  </button>
                )}
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function Coureur({ j, allure }: { j: Joueur; allure: Allure }) {
  const look = useMemo(() => lisLook(j.look), [j.look]);
  return <Portrait look={look} allure={allure} zoom={1} />;
}

function Partage({ code }: { code: string }) {
  const [fait, setFait] = useState('');
  const lien = `${window.location.origin}/salon/${code}`;
  const partage = async () => {
    try {
      // sur téléphone, la feuille de partage ; ailleurs, le presse-papiers
      if (navigator.share && window.matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: 'Game7le', text: 'Une course sur Game7le ?', url: lien });
        return;
      }
      await navigator.clipboard.writeText(lien);
      setFait('Lien copié !');
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setFait('Copie impossible');
    }
    window.setTimeout(() => setFait(''), 2500);
  };
  return (
    <div className="salon-code">
      <span>
        <span className="muted">Code du salon</span>
        <strong>{code}</strong>
      </span>
      <button type="button" className="btn btn-primary" onClick={partage}>
        {fait || 'Inviter'}
      </button>
    </div>
  );
}

function Attente({ code, salon, etat }: { code: string; salon: Liaison; etat: EtatSalon }) {
  const [solutions, setSolutions] = useState(false);
  const { moi, joueurs, hote, course, terminee } = etat;
  const jeHote = hote === moi.id;
  const nomHote = joueurs.find((j) => j.id === hote)?.pseudo;
  const prets = joueurs.filter((j) => j.id === hote || (j.pret && !enCourse(j)));
  const enLigne = etat.liaison === 'dedans';
  const finie = moi.course != null && moi.fini;
  useEffect(() => setSolutions(false), [course?.graine]);
  // Le joueur regardé en direct ; le dire au salon le fait émettre
  const [vu, setVu] = useState<string | null>(null);
  const regarde = finie && course ? etat.classement.find((j) => j.id === vu) : undefined;
  useEffect(() => salon.regarde(regarde?.id ?? ''), [salon, regarde?.id]);
  useEffect(() => () => salon.regarde(''), [salon]);
  const voit = (id: string | null) => {
    setVu(id);
    if (id && !regarde) window.scrollTo({ top: 0 });
  };

  // Sous le podium quand il y en a un : la revanche à portée de main
  const action = jeHote ? (
        <>
          <button type="button" className="btn btn-primary btn-lg" disabled={!enLigne || prets.length < 2} onClick={() => salon.lance()}>
            {prets.length < 2 ? 'Lancer la course' : `Lancer la course à ${prets.length}`}
          </button>
          <p className="muted" role="status">
            {joueurs.length < 2
              ? 'Invitez au moins un autre joueur.'
              : prets.length < 2
                ? 'En attente : il faut un autre joueur prêt.'
                : prets.length < joueurs.length
                  ? 'Seuls les joueurs prêts partiront.'
                  : 'Tout le monde est prêt.'}
          </p>
        </>
      ) : (
        <>
          <button
            type="button"
            className={`btn btn-lg${moi.pret ? '' : ' btn-primary'}`}
            aria-pressed={moi.pret}
            disabled={!enLigne}
            onClick={() => salon.pret(!moi.pret)}
          >
            {moi.pret ? 'Annuler' : finie ? 'Prêt·e pour la revanche' : 'Prêt·e'}
          </button>
          <p className="muted" role="status">
            {moi.pret ? `Vous êtes prêt·e. ${nomHote} lancera la course.` : `${nomHote} lance la course quand vous êtes prêts.`}
          </p>
        </>
      );

  return (
    <>
      {regarde && course && (
        <VueDirect code={code} graine={course.graine} joueur={regarde} coureurs={aRegarder(etat)} onChoix={voit} />
      )}
      <div className="prose salon">
        <h1>Salon</h1>
        {!enLigne && (
          <p className="compte-erreur" role="status">
            {etat.liaison === 'connexion' ? 'Connexion au salon…' : 'Connexion perdue. Nouvel essai en cours…'}
          </p>
        )}
        {course && <Classement etat={etat} vu={regarde?.id ?? null} onVoir={voit} />}
        {course && action}
        {finie && terminee && course && (
          <>
            <button type="button" className="btn btn-sm" aria-expanded={solutions} onClick={() => setSolutions((v) => !v)}>
              {solutions ? 'Masquer les solutions' : 'Voir les solutions'}
            </button>
            {solutions && <Solutions date={`salon:${course.graine}`} ids={jeuxCourse(course.graine).map((j) => j.id)} onglets />}
          </>
        )}
        <Partage code={code} />
        <h2>
          Dans le salon <span className="muted">{joueurs.length} / {PLACES}</span>
        </h2>
        <ul className="salon-joueurs">
          {joueurs.map((j) => {
            const court = enCourse(j) && j.id !== moi.id;
            const estPret = j.pret || j.id === hote;
            return (
              <li key={j.id} className={`${j.id === moi.id ? 'moi' : ''}${estPret && !court ? ' pret' : ''}`}>
                <Coureur j={j} allure={court ? 'course' : 'repos'} />
                <strong>{j.pseudo}</strong>
                <span className="muted">
                  {court ? 'en course' : j.id === hote ? 'hôte' : j.pret ? 'prêt·e' : 'en attente'}
                </span>
              </li>
            );
          })}
        </ul>
        {!course && action}
        <p className="muted compte-note">
          <Link to="/salon">Quitter le salon</Link>
        </p>
      </div>
    </>
  );
}

/** `/salon/:code` : l'attente, la course, l'arrivée, et la revanche. */
export default function Salon() {
  const brut = useParams().code ?? '';
  const code = lisCode(brut);
  return code && salonsOuverts ? <SalonDe key={code} code={code} /> : <SalonAccueil />;
}

function SalonDe({ code }: { code: string }) {
  const pseudo = usePseudo();
  const look = jetonLook(useApparence(pseudo));
  const { salon, etat } = useSalon(code, pseudo, look);
  // Course quittée puis retrouvée (rechargement, retour) : on demande avant de replonger
  const [reprise, setReprise] = useState<string | null>(null);
  const premierRef = useRef(true);
  const mienne = etat && enCourse(etat.moi) ? etat.moi.course : null;
  useEffect(() => {
    if (!etat || !premierRef.current) return;
    premierRef.current = false;
    if (mienne) setReprise(mienne.graine);
  }, [etat, mienne]);

  const onEtape = useCallback<Liaison['etape']>((l, t) => salon?.etape(l, t), [salon]);
  const onFin = useCallback<Liaison['fin']>((l, t) => salon?.fin(l, t), [salon]);
  // Un émetteur par course ; il se tait tant que personne ne regarde
  const moiId = etat?.moi.id;
  const graine = mienne?.graine;
  const direct = useMemo(() => (graine && moiId ? new Emetteur(code, moiId) : null), [code, moiId, graine]);
  const spectateurs = etat?.spectateurs ?? 0;
  useEffect(() => direct?.spectateurs(spectateurs), [direct, spectateurs]);
  useEffect(() => () => direct?.ferme(), [direct]);
  useEffect(() => {
    if (mienne) window.scrollTo(0, 0);
  }, [mienne?.graine]); // oxlint-disable-line react-hooks/exhaustive-deps

  // Leurs compagnons dans le décor, à côté du nôtre quand on est sur la même épreuve
  const rivaux = JSON.stringify(
    mienne && etat
      ? etat.classement
          .filter((j) => j.id !== etat.moi.id && !j.abandon)
          .map((j) => ({ id: j.id, look: j.look, lieu: j.fini ? SANCTUAIRE : j.bilan.length + 1, dort: !j.present && !j.fini }))
          .sort((a, b) => (a.id < b.id ? -1 : 1))
      : [],
  );
  useEffect(() => {
    const l = JSON.parse(rivaux) as { id: string; look: string; lieu: number; dort: boolean }[];
    poseRivaux(l.map((r) => ({ ...r, look: lisLook(r.look) })));
  }, [rivaux]);
  useEffect(() => () => poseRivaux([]), []);

  if (!salon || !etat)
    return (
      <div className="prose salon">
        <h1>Salon</h1>
        <p className="muted">Choisissez un pseudo pour entrer.</p>
      </div>
    );

  if (etat.liaison === 'plein')
    return (
      <div className="prose salon">
        <h1>Salon complet</h1>
        <p>Les {PLACES} places sont prises.</p>
        <Link className="btn btn-primary" to="/salon">
          Ouvrir un autre salon
        </Link>
      </div>
    );

  if (mienne && (premierRef.current || reprise === mienne.graine))
    return (
      <div className="prose salon">
        <h1>Votre course continue</h1>
        <p>Vous l'avez quittée en route. Le chrono, lui, ne s'est pas arrêté.</p>
        <div className="compte-actions" style={{ '--i': 0 } as CSSProperties}>
          <button type="button" className="btn btn-primary btn-lg" onClick={() => setReprise(null)}>
            Reprendre la course
          </button>
          <button type="button" className="btn btn-lg" onClick={() => salon.abandonne()}>
            Abandonner
          </button>
        </div>
      </div>
    );

  if (mienne && direct)
    return (
      <div className="en-salon">
        <RunPage
          key={mienne.graine}
          course={{ graine: mienne.graine, onEtape, onFin, direct, bandeau: <Bandeau etat={etat} /> }}
        />
      </div>
    );

  return <Attente code={code} salon={salon} etat={etat} />;
}
