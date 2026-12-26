/**
 * Le tirage est calculé deux fois : dans le navigateur (`JEUX`, src/games) et dans
 * la base, qui refuse un run dont les jeux ne sont pas ceux du jour (`tirage()`,
 * supabase/schema.sql). Ce script échoue si les deux listes ne sont plus les mêmes.
 * `--dates` imprime les tirages du navigateur, pour les comparer à ceux de la base.
 */
import { readFileSync } from 'node:fs';
import { rolldown } from 'rolldown';

globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.window ??= Object.assign(new EventTarget(), { location: new URL('http://localhost/') });
globalThis.document ??= Object.assign(new EventTarget(), { documentElement: {} });

const paquet = await rolldown({
  input: 'src/games/index.ts',
  platform: 'node',
  logLevel: 'silent',
  transform: { define: { 'import.meta.env': '{}' } },
});
const { output } = await paquet.generate({ format: 'esm', codeSplitting: false });
const { JEUX, jeuxDuJour, jeuxDefiSemaine } = await import(
  `data:text/javascript;base64,${Buffer.from(output[0].code).toString('base64')}`
);

if (process.argv.includes('--dates')) {
  for (let t = Date.UTC(2026, 6, 1); t < Date.UTC(2028, 0, 1); t += 864e5) {
    const d = new Date(t).toISOString().slice(0, 10);
    console.log(`${d}|f|${jeuxDuJour(d).map((j) => j.id)}`);
    if (new Date(t).getUTCDay() === 1 && d >= '2026-07-13') console.log(`${d}|t|${jeuxDefiSemaine(d).map((j) => j.id)}`);
  }
} else {
  const site = JEUX.map((j) => [j.id, j.tirage?.depuis, j.tirage?.retire, j.defi?.depuis, j.defi?.retire].map((x) => x ?? null));
  const sql = readFileSync('supabase/schema.sql', 'utf8');
  const base = JSON.parse(/v_jeux constant jsonb := '(\[[\s\S]*?\])';/.exec(sql)[1]);
  if (JSON.stringify(site) !== JSON.stringify(base)) {
    console.error('Les jeux de tirage() (supabase/schema.sql) ne sont plus ceux de JEUX : à corriger, puis relancer le script SQL.');
    process.exit(1);
  }
  console.log(`Tirage : ${site.length} jeux, base et site d'accord ✓`);
}
