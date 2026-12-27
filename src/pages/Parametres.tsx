import { useEffect, useState } from 'react';
import Mentions from '../components/Mentions';
import ChampPseudo from '../components/ChampPseudo';
import { deconnecte } from '../lib/compte';
import { EV_SETTINGS, loadSettings, resetAll, saveSettings, type Settings } from '../lib/storage';
import { changeLangue, dit, LANGUE, LANGUES, lisLangue } from '../lib/langue';

export default function Parametres() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [confirm, setConfirm] = useState(false);

  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };

  // Le son se change aussi depuis la barre du haut : sans cette
  // écoute, le prochain réglage d'ici écraserait ce qu'on vient d'y choisir.
  useEffect(() => {
    const relit = () => setSettings(loadSettings());
    window.addEventListener(EV_SETTINGS, relit);
    return () => window.removeEventListener(EV_SETTINGS, relit);
  }, []);

  // Son coupé en haut : allumer un canal rallume le son avec ce seul canal.
  const basculeCanal = (canal: 'musique' | 'bruitages') =>
    update(
      settings.son
        ? { [canal]: !settings[canal] }
        : { son: true, musique: false, bruitages: false, [canal]: true },
    );

  return (
    <div className="prose" style={{ maxWidth: 560 }}>
      <h1>{dit('Paramètres', 'Settings')}</h1>
      <ChampPseudo />
      <div className="settings-row">
        <label id="label-musique">
          {dit('Musique', 'Music')}
          <span className="hint">{dit("Un air à l'accueil, puis un par lieu traversé pendant les épreuves.", 'A tune on the home page, then one for each place you cross during the games.')}</span>
        </label>
        <button
          type="button"
          role="switch"
          aria-checked={settings.son && settings.musique}
          aria-labelledby="label-musique"
          className={`switch${settings.son && settings.musique ? ' actif' : ''}`}
          onClick={() => basculeCanal('musique')}
        >
          <span className="switch-etat">{settings.son && settings.musique ? dit('Oui', 'Yes') : dit('Non', 'No')}</span>
          <span className="switch-piste" aria-hidden>
            <span className="switch-pastille" />
          </span>
        </button>
      </div>
      <div className="settings-row">
        <label id="label-bruitages">
          {dit('Bruitages', 'Sound effects')}
          <span className="hint">{dit('Touches, compte à rebours, verdicts.', 'Keys, countdown, verdicts.')}</span>
        </label>
        <button
          type="button"
          role="switch"
          aria-checked={settings.son && settings.bruitages}
          aria-labelledby="label-bruitages"
          className={`switch${settings.son && settings.bruitages ? ' actif' : ''}`}
          onClick={() => basculeCanal('bruitages')}
        >
          <span className="switch-etat">{settings.son && settings.bruitages ? dit('Oui', 'Yes') : dit('Non', 'No')}</span>
          <span className="switch-piste" aria-hidden>
            <span className="switch-pastille" />
          </span>
        </button>
      </div>
      <div className="settings-row">
        <label htmlFor="langue">
          {dit('Langue', 'Language')}
          <span className="hint">{dit('Les mots à trouver changent aussi.', 'The words to find change too.')}</span>
        </label>
        <select id="langue" value={LANGUE} onChange={(e) => changeLangue(lisLangue(e.target.value))}>
          {LANGUES.map(([code, nom]) => (
            <option key={code} value={code}>
              {nom}
            </option>
          ))}
        </select>
      </div>
      <div className="settings-row">
        <label htmlFor="volume">{dit('Volume', 'Volume')}</label>
        <input
          id="volume"
          type="range"
          min={0}
          max={100}
          step={5}
          value={settings.volume}
          onChange={(e) => update({ volume: Number(e.target.value) })}
        />
      </div>
      <div className="settings-row">
        <label id="label-chrono">
          {dit('Chrono pendant le run', 'Clock during the run')}
          <span className="hint">
            {dit("Masqué, on joue à l'aveugle : ni chrono ni bonus/malus, le temps n'apparaît qu'aux résultats.", 'When hidden, you play blind: no clock, no bonus or penalty, the time only shows in the results.')}
          </span>
        </label>
        <button
          type="button"
          role="switch"
          aria-checked={settings.chrono}
          aria-labelledby="label-chrono"
          className={`switch${settings.chrono ? ' actif' : ''}`}
          onClick={() => update({ chrono: !settings.chrono })}
        >
          <span className="switch-etat">{settings.chrono ? dit('Affiché', 'Shown') : dit('Masqué', 'Hidden')}</span>
          <span className="switch-piste" aria-hidden>
            <span className="switch-pastille" />
          </span>
        </button>
      </div>
      <div className="settings-row">
        <label>
          {dit('Effacer mes données', 'Erase my data')}
          <span className="hint">{dit('Temps, historique et réglages de ce navigateur, connexion comprise.', 'Times, history and settings in this browser, sign-in included.')}</span>
        </label>
        {confirm ? (
          <button
            className="btn btn-danger btn-sm"
            onClick={async () => {
              await deconnecte();
              resetAll();
              window.location.href = '/';
            }}
          >
            {dit('Confirmer la suppression', 'Confirm deletion')}
          </button>
        ) : (
          <button className="btn btn-sm" onClick={() => setConfirm(true)}>
            {dit('Tout effacer…', 'Erase everything…')}
          </button>
        )}
      </div>
      <Mentions />
    </div>
  );
}
