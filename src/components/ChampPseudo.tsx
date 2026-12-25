import { useEffect, useState } from 'react';
import { etatPseudo, ouvreCompte, useCompte } from '../lib/compte';
import { loadSettings, saveSettings } from '../lib/storage';
import { usePseudo } from '../lib/usePseudo';
import { dit } from '../lib/langue';

/**
 * Pseudo dans les paramètres. Enregistré en quittant le champ (ou avec Entrée)
 * et non à chaque lettre : il faut d'abord savoir s'il n'est pas réservé.
 */
export default function ChampPseudo() {
  const actuel = usePseudo();
  const { connecte, pseudo: reserve, moyens } = useCompte();
  const [saisie, setSaisie] = useState(actuel);
  const [pris, setPris] = useState(false);
  useEffect(() => setSaisie(actuel), [actuel]);

  const valide = async () => {
    const p = saisie.trim();
    setPris(false);
    if (p === actuel) return;
    if (p.length < 2) return setSaisie(actuel);
    if ((await etatPseudo(p)) === 'pris') return setPris(true);
    saveSettings({ ...loadSettings(), pseudo: p });
  };

  return (
    <div className="settings-row">
      <label htmlFor="pseudo">
        {dit('Pseudo', 'Username')}
        <span className="hint">
          {pris
            ? dit('Ce pseudo est réservé par un compte : choisissez-en un autre, ou connectez-vous.', 'This username is reserved by an account: pick another one, or sign in.')
            : reserve
              ? dit('Réservé par votre compte.', 'Reserved by your account.')
              : dit('Affiché dans le classement.', 'Shown on the leaderboard.')}
        </span>
      </label>
      <div className="compte-actions">
        <input
          id="pseudo"
          type="text"
          value={saisie}
          maxLength={20}
          readOnly={!!reserve}
          onChange={(e) => setSaisie(e.target.value)}
          onBlur={() => void valide()}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
        {(moyens.length > 0 || connecte) && (
          <button type="button" className="btn btn-sm" onClick={ouvreCompte}>
            {connecte ? dit('Mon compte', 'My account') : dit('Se connecter', 'Sign in')}
          </button>
        )}
      </div>
    </div>
  );
}
