import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import CadreDirect, { CHEMIN_CADRE } from './pages/CadreDirect';
import { EN, habilleDocument } from './lib/langue';
import { chargeMots } from './lib/mots';
import './styles.css';

// Les chiffres pixel ne servent qu'au premier compte à rebours : sans avance, la
// fonte arrive pendant le « 3 » et le fait sauter.
void document.fonts?.load("700 1em 'Silkscreen'", '0123456789').catch(() => {});
// Idem pour les lettres des plateaux : elles servent dès la première frappe.
void document.fonts?.load("1em 'Press Start 2P'", 'A').catch(() => {});

// La vue d'un spectateur est un cadre de cette même page (`VueDirect`) : rien que l'épreuve
const cadre = window.parent !== window && window.location.pathname === CHEMIN_CADRE;
function affiche() {
  createRoot(document.getElementById('root')!).render(
    cadre ? (
      <CadreDirect />
    ) : (
      <StrictMode>
        <App />
      </StrictMode>
    ),
  );
}

habilleDocument();
// Les mots anglais n'arrivent qu'à qui en a besoin. Le joueur regardé peut jouer dans l'autre langue.
if (cadre || EN) void chargeMots('en').catch(() => {}).finally(affiche);
else affiche();
