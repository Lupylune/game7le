import { useMemo } from 'react';
import { Piece, estBlanche, lectureEchecs } from '../games/Echecs';
import { DecorPlateau, Robot } from '../games/Ricochet';
import { COULEURS, NOMS_COULEURS, NOMS_SYMBOLES, TEINTES, colDe, deplace, ligneDe, type Enigme } from '../lib/ricochet';
import { useLecture } from '../lib/useLecture';
import { dit } from '../lib/langue';

/**
 * Relectures animées des solutions (écran de résultats), à la manière d'un GIF :
 * la ligne joue en boucle sur le vrai plateau, et se met en pause dès qu'on la
 * parcourt à la main. Le texte des coups reste affiché dessous — l'animation ne
 * remplace pas la lecture, elle l'illustre.
 */

function Commandes({
  lecture,
  dernier,
  libelle,
}: {
  lecture: ReturnType<typeof useLecture>;
  dernier: number;
  libelle: string;
}) {
  return (
    <div className="relecture-commandes">
      <button
        type="button"
        className="btn btn-sm"
        onClick={lecture.precedent}
        disabled={lecture.etape === 0}
        aria-label={dit('Coup précédent', 'Previous move')}
      >
        ‹
      </button>
      <button
        type="button"
        className="btn btn-sm"
        onClick={lecture.basculer}
        aria-label={lecture.enLecture ? dit('Mettre en pause', 'Pause') : dit('Lire en boucle', 'Play in a loop')}
      >
        {lecture.enLecture ? '❚❚' : '▶'}
      </button>
      <button
        type="button"
        className="btn btn-sm"
        onClick={lecture.suivant}
        disabled={lecture.etape === dernier}
        aria-label={dit('Coup suivant', 'Next move')}
      >
        ›
      </button>
      <span className="muted relecture-etape" aria-live="polite">
        {libelle}
      </span>
    </div>
  );
}

export function RelectureEchecs({ rng, defi }: { rng: () => number; defi: boolean }) {
  const { joueurBlanc, etapes, coups } = useMemo(() => lectureEchecs(rng, defi), [rng, defi]);
  const dernier = etapes.length - 1;
  const lecture = useLecture(dernier);
  const { pieces, coup } = etapes[lecture.etape];
  // Même orientation que l'épreuve : les pièces du joueur en bas.
  const vue = (sq: number) => (joueurBlanc ? sq : 63 - sq);
  const camp = joueurBlanc ? dit('Blancs', 'White') : dit('Noirs', 'Black');
  return (
    <div className="relecture">
      <div className="chess-board relecture-echiquier" aria-hidden>
        {Array.from({ length: 64 }, (_, k) => {
          const i = vue(k);
          const clair = (Math.floor(i / 8) + i) % 2 === 0;
          return (
            <div
              key={i}
              className={`chess-sq ${clair ? 'clair' : 'sombre'}${coup.includes(i) ? ' last' : ''}`}
            />
          );
        })}
        {pieces.map(({ id, p, sq }) => (
          <span
            key={id}
            className={`chess-piece relecture-piece ${estBlanche(p) ? 'w' : 'b'}`}
            style={{ '--col': vue(sq) % 8, '--lig': Math.floor(vue(sq) / 8) } as React.CSSProperties}
          >
            <Piece p={p} />
          </span>
        ))}
      </div>
      <Commandes
        lecture={lecture}
        dernier={dernier}
        libelle={
          lecture.etape === 0
            ? dit(`Trait aux ${camp}`, `${camp} to move`)
            : lecture.etape === dernier
              ? dit('Mat', 'Checkmate')
              : dit(`Coup ${lecture.etape}/${dernier}`, `Move ${lecture.etape}/${dernier}`)
        }
      />
      <p className="solution-mot">{coups.join(' · ')}{dit(' (mat)', ' (mate)')}</p>
    </div>
  );
}

export function RelectureRicochet({ enigme }: { enigme: Enigme }) {
  const { plateau, depart, manches } = enigme;
  const taille = plateau.taille;
  // Une étape par coup, toutes manches confondues : au défi, les cinq cibles
  // s'enchaînent sur le même plateau, robots laissés où la ligne les a mis.
  const etapes = useMemo(() => {
    const out = [{ robots: depart, manche: 0, robot: -1, de: -1 }];
    let robots = depart;
    manches.forEach((m, im) =>
      m.solution.forEach((c) => {
        const de = robots[c.robot];
        robots = deplace(plateau, robots, c.robot, c.dir) ?? robots;
        out.push({ robots, manche: im, robot: c.robot, de });
      }),
    );
    return out;
  }, [plateau, depart, manches]);
  const dernier = etapes.length - 1;
  const lecture = useLecture(dernier, 900);
  const { robots, manche, robot, de } = etapes[lecture.etape];
  const cible = manches[manche].cible;
  const centre = (pos: number) => [colDe(pos, taille) + 0.5, ligneDe(pos, taille) + 0.5];
  const coupDansManche =
    lecture.etape - manches.slice(0, manche).reduce((n, m) => n + m.solution.length, 0);
  const fleches = { haut: '↑', droite: '→', bas: '↓', gauche: '←' } as const;
  return (
    <div className="relecture">
      <svg
        className="ric-plateau relecture-ricochet"
        viewBox={`-0.15 -0.15 ${taille + 0.3} ${taille + 0.3}`}
        aria-hidden
      >
        <DecorPlateau plateau={plateau} cible={cible} />
        {robot >= 0 && (
          <line
            key={lecture.etape}
            className="ric-trajet relecture-trajet"
            x1={centre(de)[0]}
            y1={centre(de)[1]}
            x2={centre(robots[robot])[0]}
            y2={centre(robots[robot])[1]}
            stroke={TEINTES[COULEURS[robot]]}
          />
        )}
        {robots.map((pos, i) => (
          <g
            key={i}
            className="ric-robot relecture-robot"
            transform={`translate(${colDe(pos, taille)} ${ligneDe(pos, taille)})`}
          >
            <Robot i={i} />
          </g>
        ))}
      </svg>
      <Commandes
        lecture={lecture}
        dernier={dernier}
        libelle={[
          manches.length > 1 && dit(`Cible ${manche + 1}/${manches.length}`, `Target ${manche + 1}/${manches.length}`),
          lecture.etape === 0
            ? dit('Départ', 'Start')
            : dit(`coup ${coupDansManche}/${manches[manche].solution.length}`, `move ${coupDansManche}/${manches[manche].solution.length}`),
        ]
          .filter(Boolean)
          .join(' · ')}
      />
      {manches.map((m, im) => (
        <p className="solution-coups" key={im}>
          {manches.length > 1 && (
            <span className="solution-coup muted">
              {NOMS_SYMBOLES[m.cible.symbole] ?? m.cible.symbole} {im + 1}/{manches.length}
            </span>
          )}
          {m.solution.map((c, i) => (
            <span key={i} className="solution-coup" style={{ color: TEINTES[COULEURS[c.robot]] }}>
              {NOMS_COULEURS[c.robot]} {fleches[c.dir]}
            </span>
          ))}
        </p>
      ))}
    </div>
  );
}
