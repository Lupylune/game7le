import { useLocation } from 'react-router-dom';
import { dit } from '../lib/langue';

/** Ce que le jeu doit dire, replié en bas des paramètres : données personnelles, et crédits que demandent les licences. */
export default function Mentions() {
  const { hash } = useLocation();
  return (
    <div className="mentions">
      <details id="donnees" open={hash === '#donnees'}>
        <summary>{dit('Vos données', 'Your data')}</summary>
        <p>
          {dit("Sans compte, seuls partent au serveur votre pseudo, vos temps, l'enregistrement de vos runs, votre badge et votre compagnon. Ils sont publics, comme le classement. Votre adresse IP est gardée deux heures au plus, pour bloquer les envois en masse, et l'heure de départ de vos runs deux semaines, pour vérifier leur durée. Dans un salon, votre pseudo, votre compagnon et votre avancée sont montrés à ceux qui y sont ; rien n'en est conservé.", 'Without an account, only your username, your times, the recording of your runs, your badge and your companion are sent to the server. They are public, like the leaderboard. Your IP address is kept for two hours at most, to block mass submissions, and the start time of your runs for two weeks, to check how long they took. In a room, your username, your companion and your progress are shown to the people in it; none of it is kept.')}
        </p>
        <p>
          {dit("Avec un compte, votre adresse e-mail est conservée chez Supabase, qui héberge le classement ; si vous passez par Google, son service nous transmet aussi votre nom et votre photo de profil, que le jeu n'utilise pas. Rien de tout cela n'est affiché, ni revendu, ni utilisé pour vous écrire autre chose que vos liens de connexion. « Supprimer mon compte », dans la fenêtre du compte, efface ces informations.", 'With an account, your email address is stored by Supabase, which hosts the leaderboard; if you use Google, it also sends us your name and profile picture, which the game does not use. None of this is shown, sold, or used to write to you about anything other than your sign-in links. “Delete my account”, in the account window, erases this information.')}
        </p>
      </details>
      <details id="credits" open={hash === '#credits'}>
        <summary>{dit('Crédits et licences', 'Credits and licenses')}</summary>
        <p>
          {dit('Game7le est une adaptation française non officielle de', 'Game7le is an unofficial adaptation of')}{' '}
          <a href="https://gauntle.com" target="_blank" rel="noopener noreferrer">
            gauntle.com
          </a>
          {dit(', le jeu de casse-têtes quotidien créé par Hannah. Son code est ouvert :', ', the daily puzzle game created by Hannah. Its code is open:')}{' '}
          <a href="https://github.com/Lupylune/game7le" target="_blank" rel="noopener noreferrer">
            github.com/Lupylune/game7le
          </a>
          .
        </p>
        <p>
          {dit('Les mots de « Le Mot », « Mélimélo » et des « Mini Croisés » proviennent de', 'In English, the words of “The Word”, “Scramble” and the “Mini Crossword”, and the crossword clues, come from WordNet 3.1 (Princeton University) and the SCOWL word lists; in French, from')}{' '}
          <a href="http://www.lexique.org" target="_blank" rel="noopener noreferrer">
            Lexique 3.83
          </a>{' '}
          {dit("(New & Pallier, CC BY-SA). Les définitions servant d'indices aux mots croisés sont extraites du", '(New & Pallier, CC BY-SA) and')}{' '}
          <a href="https://fr.wiktionary.org" target="_blank" rel="noopener noreferrer">
            {dit('Wiktionnaire', 'Wiktionary')}
          </a>{' '}
          {dit("(CC BY-SA 4.0). Les grilles de croisés sont assemblées dynamiquement à partir de ce lexique — plus d'un millier de mots indicés. Les puzzles d'échecs proviennent de la", '(CC BY-SA 4.0). Crossword grids are put together on the fly from these words. The chess puzzles come from the')}{' '}
          <a href="https://database.lichess.org" target="_blank" rel="noopener noreferrer">
            {dit('base ouverte Lichess', 'Lichess open database')}
          </a>{' '}
          {dit('(licence CC0), les Pokémon de', '(CC0 license), the Pokémon from')}{' '}
          <a href="https://pokeapi.co" target="_blank" rel="noopener noreferrer">
            PokeAPI
          </a>
          {dit(", et les panoramas d'Atlas de", ', and the Atlas panoramas from')}{' '}
          <a href="https://www.mapillary.com" target="_blank" rel="noopener noreferrer">
            Mapillary
          </a>{' '}
          {dit("avec les cartes d'OpenStreetMap. Le plateau de Ricochet est le relevé du jeu de plateau d'origine, repris du solveur", 'with OpenStreetMap maps. The Ricochet board is a transcription of the original board game, taken from the solver')}{' '}
          <a
            href="https://github.com/Lireer/ricochet-robot-solver"
            target="_blank"
            rel="noopener noreferrer"
          >
            ricochet-robot-solver
          </a>{' '}
          (MIT).
        </p>
      </details>
    </div>
  );
}
