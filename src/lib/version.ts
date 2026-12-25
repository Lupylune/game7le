import { useEffect, useState } from 'react';

/**
 * Une page restée ouverte garde l'ancienne version du site, et dans un salon elle
 * ne parle plus tout à fait la même langue que les autres. Le nom du fichier
 * principal porte une empreinte de son contenu : si l'accueil en annonce un autre
 * que le nôtre, une version plus récente est en ligne.
 */
const FICHIER = /\/assets\/index-[\w-]+\.js/;
const ENTRE_DEUX_MS = 60_000;
const VEILLE_MS = 10 * 60_000;

const lemien = () =>
  [...document.scripts].map((s) => FICHIER.exec(s.src)?.[0]).find(Boolean) ?? null;

let dernier = Date.now(); // la page vient d'être chargée
let perimee = false;

async function verifie(): Promise<boolean> {
  const mien = lemien();
  if (perimee || !mien || Date.now() - dernier < ENTRE_DEUX_MS) return perimee;
  dernier = Date.now();
  try {
    const r = await fetch('/', { cache: 'no-store' });
    const enLigne = r.ok ? FICHIER.exec(await r.text())?.[0] : null;
    perimee = enLigne != null && enLigne !== mien;
  } catch {
    // hors ligne : on redemandera
  }
  return perimee;
}

/** Vrai quand une version plus récente est en ligne. `page` : à chaque changement, on regarde. */
export function useVersionPerimee(page: string): boolean {
  const [oui, setOui] = useState(perimee);
  useEffect(() => {
    let vivant = true;
    const regarde = () => {
      if (document.visibilityState === 'visible') void verifie().then((p) => vivant && setOui(p));
    };
    regarde();
    const t = setInterval(regarde, VEILLE_MS);
    document.addEventListener('visibilitychange', regarde);
    return () => {
      vivant = false;
      clearInterval(t);
      document.removeEventListener('visibilitychange', regarde);
    };
  }, [page]);
  return oui;
}
