export default function APropos() {
  return (
    <div className="prose">
      <h1>À propos</h1>
      <p>
        Game7le est une <strong>adaptation française non officielle</strong> de{' '}
        <a href="https://gauntle.com" target="_blank" rel="noopener noreferrer">
          gauntle.com
        </a>
        , le jeu de casse-têtes quotidien créé par Hannah : des mini-jeux enchaînés sous un
        chronomètre unique, les mêmes énigmes pour tout le monde chaque jour. Game7le s'en
        distingue par son format : <strong>7 épreuves tirées au sort chaque jour parmi 17</strong>,
        auxquelles s'ajoute un <strong>défi difficile hebdomadaire</strong>.
      </p>
      <h2>Comment ça marche ici</h2>
      <p>
        Les épreuves tournent <strong>entièrement dans votre navigateur</strong>, sans compte
        obligatoire :
      </p>
      <ul>
        <li>
          Les grilles du jour sont générées par un algorithme déterministe seedé sur la date — tous
          les visiteurs d'un même jour reçoivent les mêmes puzzles, sans rien demander à un serveur.
        </li>
        <li>
          Vos temps et votre historique sont conservés dans votre navigateur, sous votre pseudo.
        </li>
        <li>
          Le classement, lui, est bien réel : les runs terminés y sont envoyés sous ce même pseudo,
          librement choisi. Le jeu reste
          entièrement jouable si ce service est indisponible : le classement retombe alors sur un
          peloton simulé, signalé comme tel.
        </li>
        <li>
          Se connecter (avec Google ou par e-mail) est facultatif : cela réserve votre pseudo et le
          rend disponible sur vos autres appareils.
        </li>
      </ul>
      <h2>Gratuit, sans pub</h2>
      <p>
        Comme l'original : pas de publicité, pas d'inscription obligatoire, pas de pistage.
      </p>
      <h2 id="donnees">Vos données</h2>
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
      <h2>Technique</h2>
      <p className="muted">
        React + TypeScript + Vite. Générateurs et solveurs embarqués pour le sudoku, le démineur
        (grilles sans pari), le nonogramme, Paire, Reines et Ricochet — chaque grille est vérifiée à
        solution unique (ou à solution optimale connue) avant de vous être servie. Le code est
        ouvert :{' '}
        <a
          href="https://github.com/Lupylune/game7le"
          target="_blank"
          rel="noopener noreferrer"
        >
          github.com/Lupylune/game7le
        </a>
        .
      </p>
      <h2>Son</h2>
      <p className="muted">
        La musique et les bruitages sont originaux, écrits pour Game7le et synthétisés en direct par
        votre navigateur.
      </p>
      <h2>Sources lexicales</h2>
      <p className="muted">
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
    </div>
  );
}
