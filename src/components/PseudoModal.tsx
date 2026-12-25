import { useState, useSyncExternalStore } from 'react';
import { etatPseudo, ouvreCompte, useCompte } from '../lib/compte';
import { EV_SETTINGS, loadSettings, saveSettings } from '../lib/storage';
import Logo from './Logo';
import { dit } from '../lib/langue';

function abonne(f: () => void) {
  window.addEventListener(EV_SETTINGS, f);
  return () => window.removeEventListener(EV_SETTINGS, f);
}

/** Aucun pseudo choisi : première visite, ou retour après une déconnexion. */
function sansPseudo(): boolean {
  try {
    return localStorage.getItem('game7le:settings') === null || loadSettings().pseudo === 'Vous';
  } catch {
    return false;
  }
}

/**
 * Popup de première visite : choix du pseudo. Le compte est facultatif — sans
 * lui, le pseudo est local et sans mot de passe.
 */
export default function PseudoModal() {
  const visible = useSyncExternalStore(abonne, sansPseudo);
  const { moyens, connecte, ouvert } = useCompte();
  const [pseudo, setPseudo] = useState('');
  const [pris, setPris] = useState(false);
  const [attente, setAttente] = useState(false);

  // Connecté, c'est la fenêtre du compte qui demande (ou apporte) le pseudo
  if (!visible || ouvert || connecte) return null;

  const valider = async () => {
    const p = pseudo.trim();
    if (p.length < 2 || attente) return;
    setAttente(true);
    const e = await etatPseudo(p);
    setAttente(false);
    if (e === 'pris') return setPris(true);
    saveSettings({ ...loadSettings(), pseudo: p });
  };

  return (
    <div className="modal-overlay">
      <div className="pseudo-modal" role="dialog" aria-modal="true" aria-label={dit('Choisir un pseudo', 'Choose a username')}>
        <Logo height={56} />
        <h2>{dit('Bienvenue !', 'Welcome!')}</h2>

        <input
          type="text"
          value={pseudo}
          maxLength={20}
          placeholder={dit('Votre pseudo…', 'Your username…')}
          autoFocus
          onChange={(e) => {
            setPseudo(e.target.value);
            setPris(false);
          }}
          onKeyDown={(e) => e.key === 'Enter' && void valider()}
        />
        {pris && (
          <p className="compte-erreur" role="alert">
            {dit("Ce pseudo est réservé. S'il est à vous, connectez-vous.", 'This username is reserved. If it is yours, sign in.')}
          </p>
        )}
        <button
          className="btn btn-primary"
          disabled={attente || pseudo.trim().length < 2}
          onClick={() => void valider()}
        >
          {dit("C'est parti", "Let's go")}
        </button>
        {moyens.length > 0 && (
          <button className="btn btn-sm" onClick={ouvreCompte}>
            {dit('Se connecter', 'Sign in')}
          </button>
        )}
      </div>
    </div>
  );
}
