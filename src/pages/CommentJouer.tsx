import type { GameDef } from '../games/types';
import { jeuxDuPool, poolDefi } from '../games';
import { lundiStr, todayStr } from '../lib/rng';
import Apercu from '../components/Apercu';
import IconePixel from '../components/IconePixel';
import GameIcon, { SymChrono, SymEtincelle } from '../components/GameIcon';
import { dit } from '../lib/langue';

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
  if (jeu.skip) lignes.push([dit('Passer', 'Skip'), jeu.skip.penaliteS, dit(`après ${jeu.skip.apresS} s`, `after ${jeu.skip.apresS} s`)]);
  const remarques = jeu.scoring.filter((l) => l[1] === undefined).map((l) => l[0]);
  if (!jeu.skip) remarques.push(dit('Ne se passe pas', 'Cannot be skipped'));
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
                  <Secondes s={s[0]} /> <span className="muted">{dit('à', 'to')}</span> <Secondes s={s[1]} />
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
      <h1>{dit('Comment jouer', 'How to play')}</h1>
      <p className="regles-chapeau">
        {dit('Chaque jour, ', 'Every day, ')}<strong>{dit('7 épreuves', '7 games')}</strong>{dit(' tirées au sort parmi ', ' drawn at random from ')}{JEUX.length}{dit(' mini-jeux, sous', ' mini-games, on')}{' '}
        <strong>{dit('un seul chrono', 'a single clock')}</strong>{dit('. Les énigmes sont les mêmes pour tout le monde : le temps le plus bas gagne.', '. The puzzles are the same for everyone: the lowest time wins.')}
      </p>
      <ul className="regles-cases">
        <li>
          <span className="signe bonus">−10 s</span>
          <strong>{dit('Bonus', 'Bonus')}</strong>
          <span>{dit('Vous jouez bien : du temps en moins.', 'You play well: time off.')}</span>
        </li>
        <li>
          <span className="signe malus">+20 s</span>
          <strong>{dit('Pénalité', 'Penalty')}</strong>
          <span>{dit('Une erreur ou une aide : du temps en plus.', 'A mistake or a hint: time added.')}</span>
        </li>
        <li>
          <span className="signe">
            <SymChrono size={26} />
          </span>
          <strong>{dit('Chrono', 'Clock')}</strong>
          <span>{dit("Il ne s'arrête qu'entre deux épreuves.", 'It only stops between two games.')}</span>
        </li>
        <li>
          <span className="signe">
            <IconePixel dessin="avance" size={26} />
          </span>
          <strong>{dit('Passer', 'Skip')}</strong>
          <span>{dit('Bloqué ? Après 45 s, presque chaque jeu se passe, pour +90 s.', 'Stuck? After 45 s, almost every game can be skipped, for +90 s.')}</span>
        </li>
      </ul>

      <h2>{dit('Les ', 'The ')}{JEUX.length}{dit(' mini-jeux du tirage', ' mini-games in the draw')}</h2>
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

      <h2>{dit('Le défi difficile de la semaine', 'The hard challenge of the week')}</h2>
      <p className="regles-chapeau">
        {dit('Du lundi au dimanche, un second parcours : ', 'From Monday to Sunday, a second run: ')}<strong>{dit('7 épreuves plus dures', '7 harder games')}</strong>{dit(' parmi', ' from')}{' '}
        {JEUX_DEFI.length}{dit(' mini-jeux, les mêmes pour tout le monde.', ' mini-games, the same for everyone.')}
      </p>
      <ul className="regles-cases trois">
        <li>
          <span className="signe">{dit('1 essai', '1 try')}</span>
          <strong>{dit('Une seule chance', 'Only one chance')}</strong>
          <span>{dit('Seule votre première tentative de la semaine compte.', 'Only your first attempt of the week counts.')}</span>
        </li>
        <li>
          <span className="signe malus">{dit('+3 min', '+3 min')}</span>
          <strong>{dit('Passer coûte cher', 'Skipping is expensive')}</strong>
          <span>{dit('Et même +8 min sur Croisés, Sudoku et Nonogramme.', 'And even +8 min for Crossword, Sudoku and Nonogram.')}</span>
        </li>
        <li>
          <span className="signe">
            <IconePixel dessin="coupe" size={26} />
          </span>
          <strong>{dit('Son classement', 'Its own leaderboard')}</strong>
          <span>{dit('Il ne se mélange pas avec celui du jour.', 'It is kept apart from the daily one.')}</span>
        </li>
      </ul>
      <table className="regles-defi">
        <thead>
          <tr>
            <th scope="col">{dit('Mini-jeu', 'Mini-game')}</th>
            <th scope="col">{dit('Quotidien', 'Daily')}</th>
            <th scope="col">{dit('Défi', 'Challenge')}</th>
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
        <SymEtincelle size={20} />{dit(' Mode SANS-FAUTE ', ' FLAWLESS mode ')}<SymEtincelle size={20} />
      </h2>
      <p className="regles-chapeau">
        {dit("Le run parfait : son badge s'affiche à côté de votre temps. Il faut les trois à la fois.", 'The perfect run: its badge appears next to your time. You need all three at once.')}
      </p>
      <ul className="regles-cases trois">
        <li>
          <span className="signe">7 / 7</span>
          <strong>{dit('Tout réussir', 'Win everything')}</strong>
          <span>{dit('Aucune épreuve ratée ni passée.', 'No game failed or skipped.')}</span>
        </li>
        <li>
          <span className="signe bonus">0 s</span>
          <strong>{dit('Rien à payer', 'Nothing to pay')}</strong>
          <span>{dit('Aucune épreuve ne finit avec plus de pénalités que de bonus.', 'No game ends with more penalties than bonuses.')}</span>
        </li>
        <li>
          <span className="signe">{'< 5 min'}</span>
          <strong>{dit('Faire vite', 'Be quick')}</strong>
          <span>{dit('Temps total sous 5 minutes, ou 8 pour le défi difficile.', 'Total time under 5 minutes, or 8 for the hard challenge.')}</span>
        </li>
      </ul>
    </div>
  );
}
