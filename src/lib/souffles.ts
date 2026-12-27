/**
 * Ce que les compagnons ont de magique ou de sonore, dessiné avec eux : la flamme du
 * dragonneau, le cri du loup et du tigre, les feux follets du renard à trois queues.
 */
import type { Espece } from './especes';
import { Forme, Grille, matiere, type Pt } from './grille';
import type { Squelette } from './renard';

const FEU = [matiere('#e2502a', '#b8341f', '#ff7a3a', '#6a1818'), matiere('#ff9a34', '#ff8424', '#ffb84a', '#e2502a'), matiere('#ffe27a', '#ffd84a', '#fff6c8', '#ffb84a')];
const FOLLET = [matiere('#e8447a', '#b42a68', '#ff7a94', '#5a1444'), matiere('#ff9a4a', '#ff7a4a', '#ffc070', '#e8447a'), matiere('#fff0a8', '#ffd86a', '#ffffff', '#ffc070')];

/** Une petite flamme dressée, qui danse : une langue haute, une plus basse */
function follet(g: Grille, [x, y]: Pt, r: number, w: number) {
  if (r < 1) return;
  const d = Math.sin(w) * r * 0.45, s = Math.sin(w * 0.5) > 0 ? 1 : -1;
  FOLLET.forEach((m, k) => {
    const q = r * [1, 0.66, 0.34][k], b = y + (r - q) * 0.7, h = q * [3, 2.7, 2.2][k];
    const f = new Forme().galbe([[x, b + q], [x - q * 1.1, b], [x - s * q * 1.2 + d * 0.5, b - h * 0.5], [x - s * q * 0.2, b - h * 0.42], [x + s * q * 0.2 + d, b - h], [x + s * q * 0.9, b - h * 0.36], [x + q * 1.1, b]]);
    if (k) g.volume(f, m, 1);
    else g.objet(f, m, 1);
  });
}

/** Leur ronde : la moitié du cercle passe derrière lui, l'autre à ses pieds */
export function follets(g: Grille, q: Squelette, devant: boolean) {
  if (q.follets <= 0.05) return;
  const c: Pt = [(q.tronc[1][0] + q.tronc[6][0]) / 2, (q.tronc[2][1] + q.tronc[9][1]) / 2 + 3];
  for (let k = 0; k < 5; k++) {
    const b = q.phase * 0.26 + (k * Math.PI * 2) / 5;
    if (Math.sin(b) > 0 !== devant) continue;
    const ici: Pt = [c[0] + Math.cos(b) * 32 * (0.5 + q.follets / 2), c[1] + Math.sin(b) * (devant ? 9 : 24)];
    // il s'éteint en passant devant son museau
    const place = Math.min(1, Math.hypot(ici[0] - q.tete[0] - 17, ici[1] - q.tete[1] - 8) / 16);
    follet(g, ici, (3 + Math.sin(b) * 0.6) * q.follets * place, q.phase * 0.9 + k * 2);
  }
}

export function souffles(g: Grille, q: Squelette, e: Espece) {
  const a = q.bascule + q.roulis, w = q.phase;
  const long = e.museau === 'long' ? 19 : 15;
  // le bout du museau, et la direction où il pointe
  const u: Pt = [Math.cos(a), Math.sin(a)], n: Pt = [-u[1], u[0]];
  const en = (d: number, h: number): Pt => [q.tete[0] + u[0] * (long + d) + n[0] * (6 + h), q.tete[1] + u[1] * (long + d) + n[1] * (6 + h)];
  if (q.flamme > 0.06)
    FEU.forEach((m, k) => {
      const l = 27 * q.flamme * [1, 0.72, 0.42][k], r = 7.4 * q.flamme ** 0.6 * [1, 0.66, 0.36][k];
      const v = (d: number) => Math.sin(w * 1.9 - d * 5) * r * 0.32;
      const f = new Forme().galbe([en(-0.6, -1), en(l * 0.4, -r * 0.8 + v(0.3)), en(l * 0.78, -r + v(0.6)), en(l * 0.7, -r * 0.3 + v(0.7)), en(l + 1, v(1)), en(l * 0.72, r * 0.42 + v(0.7)), en(l * 0.8, r * 0.9 + v(0.6)), en(l * 0.36, r * 0.7 + v(0.3)), en(-0.6, 1)]);
      if (k) g.volume(f, m, 1);
      else g.objet(f, m, 2);
    });
  if (q.cri > 0.04)
    // trois ondes partent l'une après l'autre
    for (let k = 0; k < 3; k++) {
      const p = (((w / 7 + k / 3) % 1) + 1) % 1, r = 5 + p * 15;
      if (p > q.cri) continue;
      for (let i = -5; i <= 5; i++) {
        const b = a + (i / 5) * 0.62, [x, y] = en(-1, 0);
        const [px, py] = [x + Math.cos(b) * r, y + Math.sin(b) * r];
        g.p(px + 1, py + 1, '#3a2c54');
        g.p(px, py, p < 0.66 ? '#ffffff' : '#ffe9a8');
        if (p < 0.4) g.p(px + Math.cos(b), py + Math.sin(b), '#ffffff');
      }
    }
}
