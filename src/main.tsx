import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './styles.css';

// Les chiffres pixel ne servent qu'au premier compte à rebours : sans avance, la
// fonte arrive pendant le « 3 » et le fait sauter.
void document.fonts?.load("700 1em 'Silkscreen'", '0123456789').catch(() => {});
// Idem pour les lettres des plateaux : elles servent dès la première frappe.
void document.fonts?.load("1em 'Press Start 2P'", 'A').catch(() => {});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
