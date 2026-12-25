import type { GameDef } from '../games/types';
import { jeuxDuPool, poolDefi } from '../games';
import { lundiStr, todayStr } from '../lib/rng';
import Apercu from '../components/Apercu';
import IconePixel from '../components/IconePixel';
import GameIcon, { SymChrono, SymEtincelle } from '../components/GameIcon';

function Secondes({ s }: { s: number }) {
  return (
    <span className={s < 0 ? 'bonus' : s > 0 ? 'malus' : 'muted'}>
      {s < 0 ? '−' : s > 0 ? '+' : ''}
      {Math.abs(s)} s
    </span>
  );
}

/** Ce que rapporte ou coûte chaque issue d'un mini-jeu. */
function Bareme({ jeu }: { jeu: GameDef }) {
  const lignes = jeu.scoring.filter((l) => l[1] !== undefined);
  if (jeu.skip) lignes.push(['Passer', jeu.skip.penaliteS, `après ${jeu.skip.apresS} s`]);
  const remarques = jeu.scoring.filter((l) => l[1] === undefined).map((l) => l[0]);
  if (!jeu.skip) remarques.push('Ne se passe pas');
  return (
    <>
      <dl className="bareme">
        {lignes.map(([cas, s, precision]) => (
          <div key={cas}>
            <dt>
              {cas}
              {precision && <small>{precision}</small>}
            </dt>
            <dd>
              {Array.isArray(s) ? (
                <>
                  <Secondes s={s[0]} /> <span className="muted">à</span> <Secondes s={s[1]} />
                </>
              ) : (
                <Secondes s={s!} />
              )}
            </dd>
          </div>
        ))}
      </dl>
      {remarques.length > 0 && <p className="bareme-note">{remarques.join(' · ')}</p>}
    </>
  );
}

export default function CommentJouer() {
  // Les pools évoluent : on décrit celui du jour et celui de la semaine en cours
  const JEUX = jeuxDuPool(todayStr());
  const JEUX_DEFI = poolDefi(lundiStr());
  return (
    <div className="prose comment-jouer">
      <h1>Comment jouer</h1>
      <p className="regles-chapeau">
        Chaque jour, <strong>7 épreuves</strong> tirées au sort parmi {JEUX.length} mini-jeux, sous{' '}
        <strong>un seul chrono</strong>. Les énigmes sont les mêmes pour tout le monde : le temps le
        plus bas gagne.
      </p>
      <ul className="regles-cases">
        <li>
          <span className="signe bonus">−10 s</span>
          <strong>Bonus</strong>
          <span>Vous jouez bien : du temps en moins.</span>
        </li>
        <li>
          <span className="signe malus">+20 s</span>
          <strong>Pénalité</strong>
          <span>Une erreur ou une aide : du temps en plus.</span>
        </li>
        <li>
          <span className="signe">
            <SymChrono size={26} />
          </span>
          <strong>Chrono</strong>
          <span>Il ne s'arrête qu'entre deux épreuves.</span>
        </li>
        <li>
          <span className="signe">
            <IconePixel dessin="avance" size={26} />
          </span>
          <strong>Passer</strong>
          <span>Bloqué ? Après 45 s, presque chaque jeu se passe, pour +90 s.</span>
        </li>
      </ul>

      <h2>Les {JEUX.length} mini-jeux du tirage</h2>
      <div className="regles-jeux">
        {JEUX.map((j, i) => (
          <div className="rule-card" key={j.id}>
            <Apercu id={j.id} nom={j.nom} />
            <h3>
              {i + 1}. <GameIcon id={j.id} /> {j.nom}
            </h3>
            <p>{j.regles}</p>
            <Bareme jeu={j} />
          </div>
        ))}
      </div>

      <h2>Le défi difficile de la semaine</h2>
      <p>
        Chaque semaine (du lundi au dimanche), un second parcours vous attend : <strong>7 épreuves
        corsées tirées au sort parmi {JEUX_DEFI.length} mini-jeux</strong> (sans Paire, Ratiole ni
        Tracé), avec des variantes relevées — mot de 8 lettres, sudoku 9×9 avare en indices,
        nonogramme 15×15, 8 reines, 16 cases au Chromal, mots croisés au vocabulaire plus rare,
        phrase doublée à la Dactylo, mats d'échecs mieux cotés, Mélimélo à 8 lettres, Ricochet sur
        des énigmes plus longues. Y passer une
        épreuve coûte <strong>+3 min</strong> (contre +90 s au quotidien), et les pénalités
        d'échec y sont ajustées (Le Mot raté : +90 s ; élimination au Chromal un peu plus
        clémente, la case étant plus dure à repérer parmi 16). Même tirage pour tout le monde, un
        classement dédié, et seule la première tentative de la semaine compte.
      </p>

      <h2>
        <SymEtincelle size={20} /> Mode SANS-FAUTE <SymEtincelle size={20} />
      </h2>
      <p>
        Bouclez l'intégralité du parcours en moins de 5 minutes (8 minutes pour le défi
        difficile), en réussissant chaque épreuve, sans pénalité ni révélation. Le badge s'affiche
        à côté de votre temps.
      </p>
    </div>
  );
}
