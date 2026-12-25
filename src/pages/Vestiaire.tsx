import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import BadgeIcon from '../components/BadgeIcon';
import { Portrait, Vignette, type Allure } from '../components/Compagnon';
import { EMPLACEMENTS, jetonLook, LOOK_DEFAUT, type Emplacement, type Look } from '../lib/compagnon';
import { choisisApparence, useApparence } from '../lib/useApparence';
import { useBadges } from '../lib/useBadges';
import { usePseudo } from '../lib/usePseudo';
import { aDecouvrir, cleObjet, debloques, marqueVus, objet, OBJETS, origine, permis, RAYONS, reste, type Objet } from '../lib/vestiaire';
import { dit } from '../lib/langue';

const ALLURES: { id: Allure; nom: string }[] = [
  { id: 'repos', nom: dit('Repos', 'Rest') },
  { id: 'course', nom: dit('Course', 'Run') },
  { id: 'victoire', nom: dit('Victoire', 'Victory') },
  { id: 'defaite', nom: dit('Défaite', 'Defeat') },
];

/**
 * `/vestiaire` : habiller le compagnon qui mène les runs. Un objet débloqué se porte
 * d'un clic, partout et aussitôt (le décor derrière la page change avec lui). Un
 * objet verrouillé s'essaie seulement ici, avec ce qu'il faut faire pour l'obtenir.
 */
export default function Vestiaire() {
  const pseudo = usePseudo();
  const look = useApparence(pseudo);
  const etats = useBadges(pseudo);
  const ouverts = debloques(etats);
  const cle = [...ouverts].join();
  const [rayon, setRayon] = useState<Emplacement>('compagnon');
  const [allure, setAllure] = useState<Allure>('repos');
  const [essai, setEssai] = useState<Objet | null>(null);
  // Les pastilles « nouveau » : figées à l'ouverture d'un rayon, vues dès qu'on le quitte
  const [neufs, setNeufs] = useState<Set<string>>(new Set());
  useEffect(() => {
    const n = aDecouvrir(new Set(cle.split(',')));
    setNeufs((avant) => new Set([...avant, ...n.map(cleObjet)]));
    marqueVus(n.filter((o) => o.ou === rayon).map(cleObjet));
  }, [cle, rayon]);

  const montre = useMemo<Look>(() => (essai ? { ...look, [essai.ou]: essai.id } : look), [look, essai]);
  const objets = OBJETS.filter((o) => o.ou === rayon);
  const actuel = essai ?? objet(rayon, look[rayon]);
  const nb = OBJETS.filter((o) => o.badge && ouverts.has(cleObjet(o))).length;
  const total = OBJETS.filter((o) => o.badge).length;

  const prend = (o: Objet) => {
    if (!ouverts.has(cleObjet(o))) return setEssai(essai === o ? null : o);
    setEssai(null);
    choisisApparence(pseudo, { ...look, [o.ou]: o.id });
  };
  const hasard = () => {
    setEssai(null);
    const l = { ...look } as Record<Emplacement, string>;
    for (const e of EMPLACEMENTS) {
      const choix = OBJETS.filter((o) => o.ou === e && ouverts.has(cleObjet(o)));
      l[e] = choix[Math.floor(Math.random() * choix.length)].id;
    }
    choisisApparence(pseudo, permis(l as unknown as Look, ouverts));
  };

  return (
    <div className="prose vestiaire">
      <h1>{dit('Vestiaire', 'Wardrobe')}</h1>
      <p className="muted">
        {nb}{dit(' objet', ' item')}{nb > 1 ? 's' : ''}{dit(' sur ', ' out of ')}{total}{dit('. Chaque palier de ', '. Each ')}<Link to="/profil">{dit('badge', 'badge')}</Link>{dit(' en débloque un.', ' tier unlocks one.')}
      </p>

      <div className="vest-haut">
        <div className="vest-scene">
          <Portrait look={montre} allure={allure} zoom={3} />
          <div className="vest-allures" role="group" aria-label="Animation">
            {ALLURES.map((a) => (
              <button key={a.id} type="button" className={`lb-tab${allure === a.id ? ' actif' : ''}`} aria-pressed={allure === a.id} onClick={() => setAllure(a.id)}>
                {a.nom}
              </button>
            ))}
          </div>
        </div>
        <div className="vest-fiche" aria-live="polite">
          <strong className="vest-nom">{actuel.nom}</strong>
          <span>{actuel.mot}</span>
          {actuel.badge && (
            <span className="vest-origine">
              <BadgeIcon id={actuel.badge} niveau={actuel.niveau ?? 'or'} size={32} />
              <span>
                {origine(actuel, etats)}
                {essai && <span className="muted">{reste(essai, etats)}</span>}
              </span>
            </span>
          )}
          {essai && <span className="vest-essai">{dit('Essayage : pas encore débloqué', 'Trying on: not unlocked yet')}</span>}
          <span className="vest-actions">
            {essai ? (
              <button type="button" className="btn btn-sm" onClick={() => setEssai(null)}>
                {dit('Reposer', 'Take it off')}
              </button>
            ) : (
              <>
                <button type="button" className="btn btn-sm" onClick={hasard}>
                  {dit('Au hasard', 'Random')}
                </button>
                {jetonLook(look) !== jetonLook(LOOK_DEFAUT) && (
                  <button type="button" className="btn btn-sm" onClick={() => choisisApparence(pseudo, LOOK_DEFAUT)}>
                    {dit('Tout retirer', 'Remove everything')}
                  </button>
                )}
              </>
            )}
          </span>
        </div>
      </div>

      <div className="lb-tabs" role="tablist">
        {EMPLACEMENTS.map((e) => (
          <button
            key={e}
            role="tab"
            aria-selected={rayon === e}
            className={`lb-tab${rayon === e ? ' actif' : ''}`}
            onClick={() => {
              setNeufs((n) => new Set([...n].filter((k) => !k.startsWith(`${rayon}.`))));
              setRayon(e);
              setEssai(null);
            }}
          >
            {RAYONS[e]}
            {rayon !== e && [...neufs].some((k) => k.startsWith(`${e}.`)) && <span className="pastille-neuf" title={dit('Du nouveau', 'New')} />}
          </button>
        ))}
      </div>

      <ul className="vest-grille">
        {objets.map((o) => {
          const ouvert = ouverts.has(cleObjet(o));
          const porte = look[rayon] === o.id;
          return (
            <li key={o.id}>
              <button
                type="button"
                className={`vest-case${ouvert ? '' : ' verrou'}${porte ? ' porte' : ''}${essai === o ? ' essai' : ''}`}
                aria-pressed={porte}
                onClick={() => prend(o)}
              >
                {neufs.has(cleObjet(o)) && <span className="vest-neuf">{dit('nouveau', 'new')}</span>}
                <Vignette ou={o.ou} id={o.id} cote={72} eteint={!ouvert} />
                <span className="vest-case-nom">{o.nom}</span>
                {ouvert ? (
                  <span className="vest-case-etat">{porte ? dit('porté', 'worn') : ''}</span>
                ) : (
                  <span className="vest-case-etat">
                    <BadgeIcon id={o.badge!} niveau={o.niveau ?? 'or'} size={16} /> {reste(o, etats)}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
