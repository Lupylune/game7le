import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  connecteGoogle,
  deconnecte,
  envoieLien,
  fermeCompte,
  ouvreCompte,
  reservePseudo,
  supprimeCompte,
  useCompte,
} from '../lib/compte';
import { usePseudo } from '../lib/usePseudo';
import { dit } from '../lib/langue';

/** Bouton de la barre du haut : « Se connecter », ou le pseudo une fois connecté. */
export function BoutonCompte() {
  const { moyens, connecte, verrouille } = useCompte();
  const pseudo = usePseudo();
  if (moyens.length === 0 && !connecte) return null;
  return (
    <button
      type="button"
      className={`btn btn-sm compte-btn${connecte ? '' : ' btn-primary'}`}
      data-hors-jeu
      aria-haspopup="dialog"
      title={connecte ? dit('Mon compte', 'My account') : dit('Se connecter', 'Sign in')}
      onClick={ouvreCompte}
    >
      <svg viewBox="0 0 8 8" width="16" height="16" shapeRendering="crispEdges" fill="currentColor" aria-hidden="true">
        <path d="M2 0h4v4H2zM1 5h6v1H1zM0 6h8v2H0z" />
      </svg>
      {connecte ? (
        <span className="compte-nom">{pseudo}</span>
      ) : (
        <span className="compte-nom">
          <span className="compte-long">{dit('Se connecter', 'Sign in')}</span>
          <span className="compte-court">{dit('Connexion', 'Sign in')}</span>
        </span>
      )}
      {verrouille && !connecte && <span className="nouveautes-dot" aria-hidden="true" />}
    </button>
  );
}

function Connexion() {
  const { moyens, verrouille, erreur } = useCompte();
  const pseudo = usePseudo();
  const [email, setEmail] = useState('');
  const [envoye, setEnvoye] = useState('');
  const [message, setMessage] = useState(erreur);
  useEffect(() => setMessage(erreur), [erreur]);
  const [attente, setAttente] = useState(false);

  const google = async () => {
    setAttente(true);
    const m = await connecteGoogle();
    setMessage(m);
    if (m) setAttente(false);
  };
  const lien = async (e: FormEvent) => {
    e.preventDefault();
    const a = email.trim();
    if (!a || attente) return;
    setAttente(true);
    const m = await envoieLien(a);
    setAttente(false);
    setMessage(m);
    if (!m) setEnvoye(a);
  };

  if (envoye)
    return (
      <>
        <p role="status">
          {dit('Un lien de connexion est parti vers ', 'A sign-in link is on its way to ')}<strong className="compte-email">{envoye}</strong>{dit(". Ouvrez-le sur l'appareil où vous voulez jouer.", '. Open it on the device you want to play on.')}
        </p>
        <p className="muted compte-note">{dit('Rien reçu ? Regardez dans les indésirables.', 'Nothing yet? Check your spam folder.')}</p>
        <button type="button" className="btn btn-sm" onClick={() => setEnvoye('')}>
          {dit("Changer d'adresse", 'Change address')}
        </button>
      </>
    );

  return (
    <>
      <p>
        {verrouille ? (
          <>
            {dit('Le pseudo ', 'The username ')}<strong>{pseudo}</strong>{dit(" est réservé par un compte. Connectez-vous s'il est à vous : sans cela, vos temps n'iront pas au classement.", " is reserved by an account. Sign in if it is yours: otherwise your times won't reach the leaderboard.")}
          </>
        ) : (
          <>
            {dit('Réservez votre pseudo et retrouvez temps, badges et compagnon sur tous vos appareils. Le compte se crée à la première connexion.', 'Reserve your username and find your times, badges and companion on all your devices. The account is created the first time you sign in.')}
          </>
        )}
      </p>
      {moyens.includes('google') && (
        <button type="button" className="btn btn-primary" disabled={attente} onClick={google}>
          {dit('Continuer avec Google', 'Continue with Google')}
        </button>
      )}
      {moyens.length === 2 && <p className="compte-ou muted">{dit('ou par e-mail', 'or by email')}</p>}
      {moyens.includes('email') && (
        <form className="compte-ligne" onSubmit={lien}>
          <input
            type="email"
            required
            value={email}
            maxLength={254}
            autoComplete="email"
            placeholder={dit('Votre e-mail', 'Your email')}
            aria-label={dit('Votre e-mail', 'Your email')}
            onChange={(e) => setEmail(e.target.value)}
          />
          <button className="btn btn-primary" disabled={attente}>
            {dit('Recevoir un lien', 'Send me a link')}
          </button>
        </form>
      )}
      {message && (
        <p className="compte-erreur" role="alert">
          {message}
        </p>
      )}
      <p className="muted compte-note">
        {dit("Sans mot de passe. Votre adresse ne sert qu'à vous connecter et n'est jamais affichée.", 'No password. Your address is only used to sign you in and is never shown.')}
      </p>
    </>
  );
}

/** Première connexion : le compte existe, il lui manque un pseudo. */
function Reservation() {
  const actuel = usePseudo();
  const { verrouille } = useCompte();
  const [pseudo, setPseudo] = useState(actuel === 'Vous' || verrouille ? '' : actuel);
  const [message, setMessage] = useState('');
  const [attente, setAttente] = useState(false);
  const reserve = async (e: FormEvent) => {
    e.preventDefault();
    const p = pseudo.trim();
    if (p.length < 2 || attente) return;
    setAttente(true);
    setMessage(await reservePseudo(p));
    setAttente(false);
  };
  return (
    <>
      <p>
        {dit('Vous êtes connecté. Quel pseudo réserver ? Vous seul pourrez jouer sous ce nom, et ses temps passés vous suivent.', 'You are signed in. Which username do you want to reserve? Only you will be able to play under this name, and its past times come with you.')}
      </p>
      <form className="compte-ligne" onSubmit={reserve}>
        <input
          type="text"
          value={pseudo}
          maxLength={20}
          placeholder={dit('Votre pseudo', 'Your username')}
          aria-label={dit('Votre pseudo', 'Your username')}
          onChange={(e) => setPseudo(e.target.value)}
        />
        <button className="btn btn-primary" disabled={attente || pseudo.trim().length < 2}>
          {dit('Réserver', 'Reserve')}
        </button>
      </form>
      {message && (
        <p className="compte-erreur" role="alert">
          {message}
        </p>
      )}
      <p className="muted compte-note">{dit('Un compte garde le même pseudo : choisissez-le bien.', 'An account keeps the same username: choose it well.')}</p>
      <button type="button" className="btn btn-sm" onClick={() => void deconnecte()}>
        {dit('Se déconnecter', 'Sign out')}
      </button>
    </>
  );
}

function MonCompte() {
  const { email, pseudo } = useCompte();
  const [confirme, setConfirme] = useState(false);
  const [message, setMessage] = useState('');
  return (
    <>
      <dl className="compte-infos">
        <dt>{dit('Pseudo réservé', 'Reserved username')}</dt>
        <dd>{pseudo ?? '…'}</dd>
        <dt>{dit('Connecté avec', 'Signed in with')}</dt>
        <dd className="compte-email">{email}</dd>
      </dl>
      {confirme ? (
        <>
          <p>
            {dit("Votre adresse sera effacée et le pseudo redeviendra libre : n'importe qui pourra le reprendre. Vos temps restent au classement.", 'Your address will be erased and the username will be free again: anyone will be able to take it. Your times stay on the leaderboard.')}
          </p>
          <div className="compte-actions">
            <button type="button" className="btn btn-sm" onClick={() => setConfirme(false)}>
              {dit('Annuler', 'Cancel')}
            </button>
            <button
              type="button"
              className="btn btn-sm btn-danger"
              onClick={async () => setMessage(await supprimeCompte())}
            >
              {dit('Supprimer le compte', 'Delete the account')}
            </button>
          </div>
        </>
      ) : (
        <div className="compte-actions">
          <button type="button" className="btn btn-sm" onClick={() => void deconnecte()}>
            {dit('Se déconnecter', 'Sign out')}
          </button>
          <button type="button" className="btn btn-sm" onClick={() => setConfirme(true)}>
            {dit('Supprimer mon compte…', 'Delete my account…')}
          </button>
        </div>
      )}
      {message && (
        <p className="compte-erreur" role="alert">
          {message}
        </p>
      )}
    </>
  );
}

/**
 * Fenêtre du compte, ouverte depuis n'importe où par `ouvreCompte()`. Comme
 * l'aide d'une épreuve, ses touches ne doivent atteindre ni le jeu en cours, ni
 * l'enregistreur (`data-hors-jeu`).
 */
export default function Compte() {
  const { ouvert, connecte, pseudo } = useCompte();
  const boiteRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ouvert) return;
    const avant = document.activeElement as HTMLElement | null;
    boiteRef.current?.focus({ preventScroll: true });
    // Un bouton qui disparaît en changeant d'étape rend le foyer à la page : les
    // touches partiraient alors au jeu resté dessous.
    const rattrape = (e: globalThis.KeyboardEvent) => {
      if (e.target instanceof Node && boiteRef.current?.contains(e.target)) return;
      e.stopImmediatePropagation();
      if (e.key === 'Escape') fermeCompte();
      else boiteRef.current?.focus({ preventScroll: true });
    };
    window.addEventListener('keydown', rattrape, true);
    return () => {
      window.removeEventListener('keydown', rattrape, true);
      if (avant?.isConnected && avant !== document.body) avant.focus({ preventScroll: true });
    };
  }, [ouvert]);
  if (!ouvert) return null;

  const clavier = (e: KeyboardEvent) => {
    e.stopPropagation();
    if (e.key === 'Escape') fermeCompte();
    if (e.key !== 'Tab') return;
    // la tabulation tourne dans la fenêtre
    const boite = boiteRef.current;
    const cibles = [...(boite?.querySelectorAll<HTMLElement>('button:not(:disabled), input') ?? [])];
    const bout = e.shiftKey ? cibles[0] : cibles[cibles.length - 1];
    if (document.activeElement === bout || document.activeElement === boite) {
      e.preventDefault();
      (e.shiftKey ? cibles[cibles.length - 1] : cibles[0])?.focus();
    }
  };

  return createPortal(
    <div
      className="modal-overlay compte-voile"
      data-hors-jeu
      onClick={fermeCompte}
      onKeyDown={clavier}
      onKeyUp={(e) => e.stopPropagation()}
    >
      <div
        className="aide-modal compte-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="compte-titre"
        tabIndex={-1}
        ref={boiteRef}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="nouveautes-head">
          <h2 id="compte-titre">{dit('Votre compte', 'Your account')}</h2>
          <button type="button" className="nouveautes-close" aria-label={dit('Fermer', 'Close')} title={dit('Fermer', 'Close')} onClick={fermeCompte}>
            ✕
          </button>
        </div>
        {!connecte ? <Connexion /> : pseudo === null ? <Reservation /> : <MonCompte />}
      </div>
    </div>,
    document.body,
  );
}
