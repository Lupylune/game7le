import { useLocation } from 'react-router-dom';

/** Ce que le jeu doit dire, replié en bas des paramètres : données personnelles, et crédits que demandent les licences. */
export default function Mentions() {
  const { hash } = useLocation();
  return (
    <div className="mentions">
      <details id="donnees" open={hash === '#donnees'}>
        <summary>Vos données</summary>
        <p>
          Sans compte, seuls partent au serveur votre pseudo, vos temps, l'enregistrement de vos runs,
          votre badge et votre compagnon. Ils sont publics, comme le classement. Votre adresse IP est
          gardée deux heures au plus, pour bloquer les envois en masse. Dans un salon, votre pseudo,
          votre compagnon et votre avancée sont montrés à ceux qui y sont ; rien n'en est conservé.
        </p>
        <p>
          Avec un compte, votre adresse e-mail est conservée chez Supabase, qui héberge le classement ;
          si vous passez par Google, son service nous transmet aussi votre nom et votre photo de profil,
          que le jeu n'utilise pas. Rien de tout cela n'est affiché, ni revendu, ni utilisé pour vous écrire
          autre chose que vos liens de connexion. « Supprimer mon compte », dans la fenêtre du compte,
          efface ces informations.
        </p>
      </details>
      <details id="credits" open={hash === '#credits'}>
        <summary>Crédits et licences</summary>
        <p>
          Game7le est une adaptation française non officielle de{' '}
          <a href="https://gauntle.com" target="_blank" rel="noopener noreferrer">
            gauntle.com
          </a>
          , le jeu de casse-têtes quotidien créé par Hannah. Son code est ouvert :{' '}
          <a href="https://github.com/Lupylune/game7le" target="_blank" rel="noopener noreferrer">
            github.com/Lupylune/game7le
          </a>
          .
        </p>
        <p>
          Les mots de « Le Mot », « Mélimélo » et des « Mini Croisés » proviennent de{' '}
          <a href="http://www.lexique.org" target="_blank" rel="noopener noreferrer">
            Lexique 3.83
          </a>{' '}
          (New &amp; Pallier, CC BY-SA). Les définitions servant d'indices aux mots croisés sont
          extraites du{' '}
          <a href="https://fr.wiktionary.org" target="_blank" rel="noopener noreferrer">
            Wiktionnaire
          </a>{' '}
          (CC BY-SA 4.0). Les grilles de croisés sont assemblées dynamiquement à partir de ce lexique
          — plus d'un millier de mots indicés. Les puzzles d'échecs proviennent de la{' '}
          <a href="https://database.lichess.org" target="_blank" rel="noopener noreferrer">
            base ouverte Lichess
          </a>{' '}
          (licence CC0), les Pokémon de{' '}
          <a href="https://pokeapi.co" target="_blank" rel="noopener noreferrer">
            PokeAPI
          </a>
          , et les panoramas d'Atlas de{' '}
          <a href="https://www.mapillary.com" target="_blank" rel="noopener noreferrer">
            Mapillary
          </a>{' '}
          avec les cartes d'OpenStreetMap. Le plateau de Ricochet est le relevé du jeu de plateau
          d'origine, repris du solveur{' '}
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
