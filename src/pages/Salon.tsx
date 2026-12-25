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
import { dit } from '../lib/langue';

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
      <h1>{dit('Salon', 'Rooms')}</h1>
      <p>
        {dit("Une course en direct jusqu'à ", 'A live race for up to ')}{PLACES}{dit(' : ', ' players: ')}{JEUX_PAR_JOUR}{dit(" épreuves tirées au hasard, les mêmes pour tous, départ au même instant. Le meilleur temps total l'emporte, bonus et malus compris.", ' games drawn at random, the same for all, starting at the same instant. The best total time wins, bonuses and penalties included.')}
      </p>
      {!salonsOuverts ? (
        <p className="muted">{dit("Les salons ne sont disponibles qu'en ligne.", 'Rooms are only available online.')}</p>
      ) : (
        <>
          <button type="button" className="btn btn-primary btn-lg" onClick={() => navigate(`/salon/${creeSalon()}`)}>
            {dit('Ouvrir un salon', 'Open a room')}
          </button>
          <form className="compte-ligne" onSubmit={rejoint}>
            <input
              type="text"
              value={saisie}
              placeholder={dit('Code ou lien du salon', 'Room code or link')}
              aria-label={dit('Code ou lien du salon', 'Room code or link')}
              autoCapitalize="characters"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => {
                setSaisie(e.target.value);
                setErreur(false);
              }}
            />
            <button className="btn">{dit('Rejoindre', 'Join')}</button>
          </form>
          {erreur && (
            <p className="compte-erreur" role="alert">
              {dit("Ce code n'est pas valable : il compte six lettres.", 'This code is not valid: it has six letters.')}
            </p>
          )}
          <p className="muted compte-note">
            {dit('Ces courses restent entre vous : elles ne comptent ni au classement ni pour les badges.', 'These races stay between you: they count neither for the leaderboard nor for badges.')}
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
  if (j.abandon) return dit('abandon', 'gave up');
  if (!j.present) return dit('déconnecté', 'disconnected');
  return dit(`épreuve ${Math.min(j.bilan.length + 1, JEUX_PAR_JOUR)} / ${JEUX_PAR_JOUR}`, `game ${Math.min(j.bilan.length + 1, JEUX_PAR_JOUR)} / ${JEUX_PAR_JOUR}`);
}

/** Pendant la course : où en sont tous les coureurs, sur une ligne. */
function Bandeau({ etat }: { etat: EtatSalon }) {
  return (
    <ol className="salon-bandeau" data-hors-jeu aria-label={dit('Avancée des joueurs', "Players' progress")}>
      {etat.spectateurs > 0 && (
        <li className="spectateurs" title={`${etat.spectateurs > 1 ? dit(`${etat.spectateurs} joueurs vous regardent`, `${etat.spectateurs} players are watching you`) : dit('Un joueur vous regarde', 'One player is watching you')}`}>
          <IconePixel dessin="oeil" size={20} />
          <span className="ou">{etat.spectateurs}</span>
        </li>
      )}
      {etat.classement.map((j, i) => (
        <li key={j.id} className={`${j.id === etat.moi.id ? 'moi' : ''}${j.present && !j.abandon ? '' : ' absent'}`}>
          <span className="rang">{i + 1}</span>
          <Vignette ou="compagnon" id={lisLook(j.look).compagnon} cote={28} />
          <span className="nom">{j.pseudo}</span>
          <span className="ou">{j.fini ? formatMs(j.total) : j.abandon ? dit('abandon', 'gave up') : !j.present ? dit('parti', 'left') : `${j.bilan.length}/${JEUX_PAR_JOUR}`}</span>
        </li>
      ))}
      {etat.liaison !== 'dedans' && <li className="absent">{dit('reconnexion…', 'reconnecting…')}</li>}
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
        ? dit('Vous gagnez la course !', 'You win the race!')
        : dit(`${premier.pseudo} gagne la course !`, `${premier.pseudo} wins the race!`)
      : dit('Course interrompue', 'Race interrupted')
    : moi.fini && rang > 0
      ? dit(`Vous êtes ${rang === 1 ? dit('en tête', 'in the lead') : dit(`en position ${rang}`, `in position ${rang}`)}`, `You are ${rang === 1 ? dit('en tête', 'in the lead') : dit(`en position ${rang}`, `in position ${rang}`)}`)
      : dit('Course en cours', 'Race in progress');
  return (
    <section className="salon-course" aria-live="polite">
      <h2>{titre}</h2>
      {!terminee && (
        <p className="muted">
          {reste > 1 ? dit(`${reste} joueurs courent encore.`, `${reste} players are still racing.`) : dit('Un joueur court encore.', 'One player is still racing.')}{dit(' Le classement peut changer.', ' The ranking can still change.')}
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
                    aria-label={dit(`Regarder ${j.pseudo} jouer`, `Watch ${j.pseudo} play`)}
                    title={dit('Regarder en direct', 'Watch live')}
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
        await navigator.share({ title: 'Game7le', text: dit('Une course sur Game7le ?', 'A race on Game7le?'), url: lien });
        return;
      }
      await navigator.clipboard.writeText(lien);
      setFait(dit('Lien copié !', 'Link copied!'));
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
      setFait(dit('Copie impossible', 'Could not copy'));
    }
    window.setTimeout(() => setFait(''), 2500);
  };
  return (
    <div className="salon-code">
      <span>
        <span className="muted">{dit('Code du salon', 'Room code')}</span>
        <strong>{code}</strong>
      </span>
      <button type="button" className="btn btn-primary" onClick={partage}>
        {fait || dit('Inviter', 'Invite')}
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
            {prets.length < 2 ? dit('Lancer la course', 'Start the race') : dit(`Lancer la course à ${prets.length}`, `Start the race with ${prets.length}`)}
          </button>
          <p className="muted" role="status">
            {joueurs.length < 2
              ? dit('Invitez au moins un autre joueur.', 'Invite at least one other player.')
              : prets.length < 2
                ? dit('En attente : il faut un autre joueur prêt.', 'Waiting: another player needs to be ready.')
                : prets.length < joueurs.length
                  ? dit('Seuls les joueurs prêts partiront.', 'Only the players who are ready will start.')
                  : dit('Tout le monde est prêt.', 'Everyone is ready.')}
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
            {moi.pret ? dit('Annuler', 'Cancel') : finie ? dit('Prêt·e pour la revanche', 'Ready for a rematch') : dit('Prêt·e', 'Ready')}
          </button>
          <p className="muted" role="status">
            {moi.pret ? dit(`Vous êtes prêt·e. ${nomHote} lancera la course.`, `You are ready. ${nomHote} will start the race.`) : dit(`${nomHote} lance la course quand vous êtes prêts.`, `${nomHote} starts the race when you are all ready.`)}
          </p>
        </>
      );

  return (
    <>
      {regarde && course && (
        <VueDirect code={code} graine={course.graine} joueur={regarde} coureurs={aRegarder(etat)} onChoix={voit} />
      )}
      <div className="prose salon">
        <h1>{dit('Salon', 'Room')}</h1>
        {!enLigne && (
          <p className="compte-erreur" role="status">
            {etat.liaison === 'connexion' ? dit('Connexion au salon…', 'Connecting to the room…') : dit('Connexion perdue. Nouvel essai en cours…', 'Connection lost. Trying again…')}
          </p>
        )}
        {course && <Classement etat={etat} vu={regarde?.id ?? null} onVoir={voit} />}
        {course && action}
        {finie && terminee && course && (
          <>
            <button type="button" className="btn btn-sm" aria-expanded={solutions} onClick={() => setSolutions((v) => !v)}>
              {solutions ? dit('Masquer les solutions', 'Hide the solutions') : dit('Voir les solutions', 'See the solutions')}
            </button>
            {solutions && <Solutions date={`salon:${course.graine}`} ids={jeuxCourse(course.graine).map((j) => j.id)} onglets />}
          </>
        )}
        <Partage code={code} />
        <h2>
          {dit('Dans le salon ', 'In the room ')}<span className="muted">{joueurs.length} / {PLACES}</span>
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
                  {court ? dit('en course', 'racing') : j.id === hote ? dit('hôte', 'host') : j.pret ? dit('prêt·e', 'ready') : dit('en attente', 'waiting')}
                </span>
              </li>
            );
          })}
        </ul>
        {!course && action}
        <p className="muted compte-note">
          <Link to="/salon">{dit('Quitter le salon', 'Leave the room')}</Link>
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
        <h1>{dit('Salon', 'Room')}</h1>
        <p className="muted">{dit('Choisissez un pseudo pour entrer.', 'Choose a username to come in.')}</p>
      </div>
    );

  if (etat.liaison === 'plein')
    return (
      <div className="prose salon">
        <h1>{dit('Salon complet', 'Room full')}</h1>
        <p>{dit('Les ', 'All ')}{PLACES}{dit(' places sont prises.', ' places are taken.')}</p>
        <Link className="btn btn-primary" to="/salon">
          {dit('Ouvrir un autre salon', 'Open another room')}
        </Link>
      </div>
    );

  if (mienne && (premierRef.current || reprise === mienne.graine))
    return (
      <div className="prose salon">
        <h1>{dit('Votre course continue', 'Your race goes on')}</h1>
        <p>{dit("Vous l'avez quittée en route. Le chrono, lui, ne s'est pas arrêté.", 'You left it along the way. The clock, however, did not stop.')}</p>
        <div className="compte-actions" style={{ '--i': 0 } as CSSProperties}>
          <button type="button" className="btn btn-primary btn-lg" onClick={() => setReprise(null)}>
            {dit('Reprendre la course', 'Back to the race')}
          </button>
          <button type="button" className="btn btn-lg" onClick={() => salon.abandonne()}>
            {dit('Abandonner', 'Give up')}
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
