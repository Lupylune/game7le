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
      <p className="regles-chapeau">
        Du lundi au dimanche, un second parcours : <strong>7 épreuves plus dures</strong> parmi{' '}
        {JEUX_DEFI.length} mini-jeux, les mêmes pour tout le monde.
      </p>
      <ul className="regles-cases trois">
        <li>
          <span className="signe">1 essai</span>
          <strong>Une seule chance</strong>
          <span>Seule votre première tentative de la semaine compte.</span>
        </li>
        <li>
          <span className="signe malus">+3 min</span>
          <strong>Passer coûte cher</strong>
          <span>Et même +8 min sur Croisés, Sudoku et Nonogramme.</span>
        </li>
        <li>
          <span className="signe">
            <IconePixel dessin="coupe" size={26} />
          </span>
          <strong>Son classement</strong>
          <span>Il ne se mélange pas avec celui du jour.</span>
        </li>
      </ul>
      <table className="regles-defi">
        <thead>
          <tr>
            <th scope="col">Mini-jeu</th>
            <th scope="col">Quotidien</th>
            <th scope="col">Défi</th>
          </tr>
        </thead>
        <tbody>
          {JEUX_DEFI.map(
            (j) =>
              j.enBref && (
                <tr key={j.id}>
                  <th scope="row">
                    <GameIcon id={j.id} /> {j.nom}
                  </th>
                  <td>{j.enBref[0]}</td>
                  <td>{j.enBref[1]}</td>
                </tr>
              ),
          )}
        </tbody>
      </table>

      <h2>
        <SymEtincelle size={20} /> Mode SANS-FAUTE <SymEtincelle size={20} />
      </h2>
      <p className="regles-chapeau">
        Le run parfait : son badge s'affiche à côté de votre temps. Il faut les trois à la fois.
      </p>
      <ul className="regles-cases trois">
        <li>
          <span className="signe">7 / 7</span>
          <strong>Tout réussir</strong>
          <span>Aucune épreuve ratée ni passée.</span>
        </li>
        <li>
          <span className="signe bonus">0 s</span>
          <strong>Rien à payer</strong>
          <span>Aucune épreuve ne finit avec plus de pénalités que de bonus.</span>
        </li>
        <li>
          <span className="signe">{'< 5 min'}</span>
          <strong>Faire vite</strong>
          <span>Temps total sous 5 minutes, ou 8 pour le défi difficile.</span>
        </li>
      </ul>
    </div>
  );
}
