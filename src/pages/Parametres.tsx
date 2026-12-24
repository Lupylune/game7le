import { useEffect, useState } from 'react';
import { EV_SETTINGS, loadSettings, resetAll, saveSettings, type Settings } from '../lib/storage';

export default function Parametres() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [confirm, setConfirm] = useState(false);

  const update = (patch: Partial<Settings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    saveSettings(next);
  };

  // Le son et le thème se changent aussi depuis la barre du haut : sans cette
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
      <h1>Paramètres</h1>
      <div className="settings-row">
        <label>
          Thème
          <span className="hint">L'heure qu'il est dans le décor.</span>
        </label>
        <select
          value={settings.theme}
          onChange={(e) => update({ theme: e.target.value as Settings['theme'] })}
        >
          <option value="dark">Nuit</option>
          <option value="light">Crépuscule</option>
          <option value="system">Système</option>
        </select>
      </div>
      <div className="settings-row">
        <label>
          Pseudo
          <span className="hint">Affiché dans le classement local.</span>
        </label>
        <input
          type="text"
          value={settings.pseudo}
          maxLength={20}
          onChange={(e) => update({ pseudo: e.target.value })}
        />
      </div>
      <div className="settings-row">
        <label id="label-musique">
          Musique
          <span className="hint">Un air à l'accueil, puis un par lieu traversé pendant les épreuves.</span>
        </label>
        <button
          type="button"
          role="switch"
          aria-checked={settings.son && settings.musique}
          aria-labelledby="label-musique"
          className={`switch${settings.son && settings.musique ? ' actif' : ''}`}
          onClick={() => basculeCanal('musique')}
        >
          <span className="switch-etat">{settings.son && settings.musique ? 'Oui' : 'Non'}</span>
          <span className="switch-piste" aria-hidden>
            <span className="switch-pastille" />
          </span>
        </button>
      </div>
      <div className="settings-row">
        <label id="label-bruitages">
          Bruitages
          <span className="hint">Touches, compte à rebours, verdicts.</span>
        </label>
        <button
          type="button"
          role="switch"
          aria-checked={settings.son && settings.bruitages}
          aria-labelledby="label-bruitages"
          className={`switch${settings.son && settings.bruitages ? ' actif' : ''}`}
          onClick={() => basculeCanal('bruitages')}
        >
          <span className="switch-etat">{settings.son && settings.bruitages ? 'Oui' : 'Non'}</span>
          <span className="switch-piste" aria-hidden>
            <span className="switch-pastille" />
          </span>
        </button>
      </div>
      <div className="settings-row">
        <label htmlFor="volume">Volume</label>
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
          Chrono pendant le run
          <span className="hint">
            Masqué, on joue à l'aveugle : ni chrono ni bonus/malus, le temps n'apparaît qu'aux
            résultats.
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
          <span className="switch-etat">{settings.chrono ? 'Affiché' : 'Masqué'}</span>
          <span className="switch-piste" aria-hidden>
            <span className="switch-pastille" />
          </span>
        </button>
      </div>
      <div className="settings-row">
        <label id="label-consignes">
          Consignes des épreuves
          <span className="hint">
            Masquées, le plateau s'affiche sans la règle ni les rappels d'aide. Elles restent
            consultables dans « Comment jouer » et la liste d'entraînement.
          </span>
        </label>
        <button
          type="button"
          role="switch"
          aria-checked={settings.consignes}
          aria-labelledby="label-consignes"
          className={`switch${settings.consignes ? ' actif' : ''}`}
          onClick={() => update({ consignes: !settings.consignes })}
        >
          <span className="switch-etat">{settings.consignes ? 'Affichées' : 'Masquées'}</span>
          <span className="switch-piste" aria-hidden>
            <span className="switch-pastille" />
          </span>
        </button>
      </div>
      <div className="settings-row">
        <label>
          Effacer mes données
          <span className="hint">Temps, historique et réglages (localStorage uniquement).</span>
        </label>
        {confirm ? (
          <button
            className="btn btn-danger btn-sm"
            onClick={() => {
              resetAll();
              window.location.href = '/';
            }}
          >
            Confirmer la suppression
          </button>
        ) : (
          <button className="btn btn-sm" onClick={() => setConfirm(true)}>
            Tout effacer…
          </button>
        )}
      </div>
    </div>
  );
}
