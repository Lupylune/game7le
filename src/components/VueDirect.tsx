import { useEffect, useMemo, useRef, useState } from 'react';
import { nomDetail } from '../lib/noms';
import { jeuxCourse, JEU_PAR_ID, JEUX_PAR_JOUR } from '../games';
import { lisLook } from '../lib/compagnon';
import { RECUL_MS, Recepteur, type Fin } from '../lib/direct';
import { enCourse, type Concurrent } from '../lib/salon';
import { formatAdjust, formatMs } from '../lib/time';
import { VERDICTS } from '../lib/verdicts';
import { CADRE_PRET, CHEMIN_CADRE } from '../pages/CadreDirect';
import { Vignette } from './Compagnon';
import GameIcon from './GameIcon';
import IconePixel from './IconePixel';
import Reserve from './Reserve';
import { dit } from '../lib/langue';

/** Au-delà de ce retard, on annonce un rattrapage */
const RETARD_MS = 1500;
/** Temps laissé pour lire une arrivée avant de passer au suivant */
const APRES_ARRIVEE_MS = 5000;
/** Ce qui entoure le plateau à l'écran, en-tête du direct compris */
const AUTOUR_PX = 300;

type Vue =
  | { quoi: 'attente' }
  | { quoi: 'jeu'; i: number; rattrape: boolean }
  | { quoi: 'bilan'; i: number; fin: Fin };

/**
 * Le plateau d'un joueur encore en course, une seconde après lui (`lib/direct`).
 * L'épreuve se joue dans un cadre (`CadreDirect`) ; ici, on lui passe les gestes
 * reçus et l'heure à laquelle elle doit en être.
 */
export default function VueDirect({
  code,
  graine,
  joueur,
  coureurs,
  onChoix,
}: {
  code: string;
  graine: string;
  joueur: Concurrent;
  /** Tous ceux qu'on peut regarder */
  coureurs: Concurrent[];
  /** `null` : fermer */
  onChoix: (id: string | null) => void;
}) {
  const jeux = useMemo(() => jeuxCourse(graine), [graine]);
  const cadreRef = useRef<HTMLIFrameElement>(null);
  const chronoRef = useRef<HTMLSpanElement>(null);
  const [vue, setVue] = useState<Vue>({ quoi: 'attente' });
  const [reserve, setReserve] = useState({ ms: 0, motif: '' });

  useEffect(() => {
    const cadre = cadreRef.current!;
    const recepteur = new Recepteur(code, joueur.id);
    let pret = cadre.contentWindow?.direct != null;
    const onPret = () => (pret = true);
    cadre.addEventListener(CADRE_PRET, onPret);
    let montee = '';
    let transmis = 0;
    let montre = '';
    let raf = 0;
    const voit = (v: Vue) => {
      const c = JSON.stringify(v);
      if (c !== montre) setVue(v);
      montre = c;
    };
    voit({ quoi: 'attente' });
    const chrono = (ms: number) => {
      if (chronoRef.current) chronoRef.current.textContent = formatMs(ms);
    };
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const f = recepteur.flux;
      const direct = cadre.contentWindow?.direct;
      if (!f || f.ancre === Infinity) return voit({ quoi: 'attente' });
      if (!pret || !direct) return;
      const bilan = (fin: Fin) => {
        chrono(f.avant + f.o);
        voit({ quoi: 'bilan', i: f.i, fin });
        setReserve((r) => (r.ms === f.reserve + fin.adjustMs ? r : { ms: f.reserve + fin.adjustMs, motif: '' }));
      };
      if (f.e !== montee) {
        // arrivé pendant le bilan : l'épreuve est passée
        if (f.fin && f.ev.length === 0) return bilan(f.fin);
        montee = f.e;
        transmis = 0;
        setReserve({ ms: f.reserve, motif: '' });
        direct.monte(
          `game7le:salon:${graine}:${jeux[f.i].id}`,
          jeux[f.i].id,
          f.langue,
          Math.max(260, window.innerHeight - AUTOUR_PX),
          (ms, motif) => f.e === montee && setReserve((r) => ({ ms: r.ms + ms, motif })),
          { look: joueur.look },
        );
      }
      if (f.ev.length > transmis) {
        direct.ajoute(f.ev.slice(transmis));
        transmis = f.ev.length;
      }
      const t = Math.max(0, Math.min(f.o, performance.now() - f.ancre - RECUL_MS));
      direct.vise(t);
      const retard = t - direct.position();
      if (f.fin && t >= f.o && retard <= 0) return bilan(f.fin);
      chrono(f.avant + t);
      voit({ quoi: 'jeu', i: f.i, rattrape: retard > RETARD_MS });
    };
    tick();
    return () => {
      cancelAnimationFrame(raf);
      cadre.removeEventListener(CADRE_PRET, onPret);
      recepteur.ferme();
    };
  }, [code, graine, jeux, joueur.id, joueur.look]);

  // Arrivé (ou parti) : au suivant, s'il en reste
  const court = enCourse(joueur);
  const suivant = coureurs.find((j) => j.id !== joueur.id)?.id ?? null;
  const suiteRef = useRef(() => {});
  suiteRef.current = () => onChoix(suivant);
  useEffect(() => {
    if (court) return;
    const t = setTimeout(() => suiteRef.current(), APRES_ARRIVEE_MS);
    return () => clearTimeout(t);
  }, [court, joueur.id]);

  const jeu = vue.quoi === 'attente' ? null : JEU_PAR_ID.get(jeux[vue.i].id)!;
  const message = !court
    ? joueur.fini
      ? dit(`${joueur.pseudo} est à l'arrivée : ${formatMs(joueur.total)}`, `${joueur.pseudo} has finished: ${formatMs(joueur.total)}`)
      : dit(`${joueur.pseudo} abandonne la course.`, `${joueur.pseudo} drops out of the race.`)
    : !joueur.present
      ? dit(`${joueur.pseudo} n'est plus connecté. En attente de son retour…`, `${joueur.pseudo} is disconnected. Waiting for them to come back…`)
      : vue.quoi === 'attente'
        ? dit(`Connexion au jeu de ${joueur.pseudo}…`, `Connecting to ${joueur.pseudo}'s game…`)
        : vue.quoi === 'jeu' && vue.rattrape
          ? dit('Rattrapage…', 'Catching up…')
          : null;
  const enJeu = vue.quoi === 'jeu' && !message;

  return (
    <section className="direct" aria-label={dit(`Le jeu de ${joueur.pseudo} en direct`, `${joueur.pseudo}'s game, live`)}>
      <div className="run-header">
        <div>
          <div className="game-name">
            {jeu ? (
              <>
                <GameIcon id={jeu.id} /> {jeu.nom}
              </>
            ) : (
              dit('En direct', 'Live')
            )}
          </div>
          <div className="step">{vue.quoi !== 'attente' && dit(`Épreuve ${vue.i + 1} / ${JEUX_PAR_JOUR}`, `Game ${vue.i + 1} / ${JEUX_PAR_JOUR}`)}</div>
        </div>
        <div className="timer">
          <span ref={chronoRef}>{formatMs(0)}</span>
          <Reserve key={joueur.id} ms={reserve.ms} motif={reserve.motif} />
        </div>
        <button type="button" className="btn btn-sm" onClick={() => onChoix(null)}>
          {dit('Fermer', 'Close')}
        </button>
      </div>
      <ul className="salon-bandeau" aria-label={dit('Joueurs à regarder', 'Players to watch')}>
        {[joueur, ...coureurs.filter((j) => j.id !== joueur.id)]
          .sort((a, b) => a.arrivee - b.arrivee)
          .map((j) => (
            <li key={j.id} className={j.id === joueur.id ? 'moi' : ''}>
              <button type="button" aria-pressed={j.id === joueur.id} onClick={() => onChoix(j.id)}>
                {j.id === joueur.id && <IconePixel dessin="oeil" size={18} />}
                <Vignette ou="compagnon" id={lisLook(j.look).compagnon} cote={28} />
                <span className="nom">{j.pseudo}</span>
                <span className="ou">
                  {j.bilan.length}/{JEUX_PAR_JOUR}
                </span>
              </button>
            </li>
          ))}
      </ul>
      {message ? (
        <p className="direct-message" role="status">
          {message}
        </p>
      ) : (
        vue.quoi === 'bilan' && <Bilan nom={jeu!.nom} id={jeu!.id} fin={vue.fin} />
      )}
      {/* Toujours là, même caché : le recharger coûterait une page */}
      <iframe
        ref={cadreRef}
        className={`direct-cadre${enJeu ? '' : ' cache'}`}
        src={CHEMIN_CADRE}
        title={dit(`Plateau de ${joueur.pseudo}`, `${joueur.pseudo}'s board`)}
        tabIndex={-1}
        aria-hidden
      />
    </section>
  );
}

function Bilan({ id, nom, fin }: { id: string; nom: string; fin: Fin }) {
  const v = VERDICTS[fin.status];
  const a = fin.adjustMs;
  return (
    <div className="transition recap">
      <p className="verdict" style={{ color: v.color }}>
        {v.label}
      </p>
      <p className="recap-jeu">
        <GameIcon id={id} /> {nom}
      </p>
      {fin.detail && <p className="muted">{nomDetail(fin.detail)}</p>}
      <div className="recap-stats">
        <div className="recap-stat">
          <span className="recap-label">{dit("Temps sur l'épreuve", 'Time on this game')}</span>
          <span className="recap-val">{formatMs(fin.ms)}</span>
        </div>
        <div className="recap-stat">
          <span className="recap-label">{a < 0 ? dit('Temps gagné', 'Time gained') : a > 0 ? dit('Temps perdu', 'Time lost') : dit('Ajustement', 'Adjustment')}</span>
          <span className={`recap-val ${a < 0 ? 'bonus' : a > 0 ? 'malus' : ''}`}>{a === 0 ? '—' : formatAdjust(a)}</span>
        </div>
      </div>
    </div>
  );
}
