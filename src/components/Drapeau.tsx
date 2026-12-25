import type { Langue } from '../lib/langue';

/* Un caractère par pixel : b bleu, w blanc, r rouge */
const CARTES: Record<Langue, string[]> = {
  fr: Array.from({ length: 11 }, () => 'bbbbbwwwwwrrrrr'),
  en: [
    'wwbbbbwrwbbbbww',
    'rwwbbbwrwbbbwwr',
    'bwrwwbwrwbwwrwb',
    'bbbwwwwrwwwwbbb',
    'wwwwwwwrwwwwwww',
    'rrrrrrrrrrrrrrr',
    'wwwwwwwrwwwwwww',
    'bbbwwwwrwwwwbbb',
    'bwrwwbwrwbwwrwb',
    'rwwbbbwrwbbbwwr',
    'wwbbbbwrwbbbbww',
  ],
};
const TEINTES: Record<string, string> = { b: '#2f4f9e', w: '#f4ecd8', r: '#cf4238' };

/** Drapeau en pixels d'une langue. */
export default function Drapeau({ langue }: { langue: Langue }) {
  return (
    <svg viewBox="0 0 17 13" width={25.5} height={19.5} shapeRendering="crispEdges" aria-hidden="true">
      <rect width="17" height="13" fill="#0a1119" />
      {Object.entries(TEINTES).map(([c, teinte]) => (
        <path
          key={c}
          fill={teinte}
          d={CARTES[langue]
            .flatMap((l, y) => [...l.matchAll(new RegExp(`${c}+`, 'g'))].map((m) => `M${m.index + 1} ${y + 1}h${m[0].length}v1h-${m[0].length}z`))
            .join('')}
        />
      ))}
    </svg>
  );
}
