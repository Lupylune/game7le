/**
 * Dessine public/partage.png (1200 × 630), l'image affichée quand on colle le
 * lien du site dans une messagerie : le vrai décor de l'accueil, en fin de
 * journée, avec le logo par-dessus. Demande `npm run preview` sur le port 4183.
 */
import { chromium } from 'playwright';

const nav = await chromium.launch();
const ctx = await nav.newContext({ viewport: { width: 600, height: 315 }, deviceScaleFactor: 2, timezoneId: 'Europe/Paris', locale: 'fr-FR' });
const page = await ctx.newPage();
await page.clock.install({ time: new Date('2026-06-21T20:25:00+02:00') });
await page.addInitScript(() => localStorage.setItem('game7le:settings', JSON.stringify({ pseudo: 'Renard' })));
await page.goto('http://localhost:4183/');
await page.evaluate(() => document.fonts.ready);
await page.clock.runFor(4000);
await page.waitForTimeout(500);
await page.evaluate(() => {
  const logo = document.querySelector('svg[aria-label="Game7le"]').cloneNode(true);
  logo.style.cssText = 'height:125px;margin:0;overflow:visible;display:block';
  const affiche = document.createElement('div');
  affiche.style.cssText =
    'position:fixed;inset:0;z-index:99;display:flex;flex-direction:column;align-items:center;justify-content:space-between;padding:16px 0 14px';
  const phrase = document.createElement('p');
  phrase.textContent = '7 épreuves, 1 chrono. Tu fais combien ?';
  phrase.style.cssText =
    'margin:0;padding:7px 13px;background:#0d1720;color:#f4ead0;font:600 17px "IBM Plex Mono",monospace;box-shadow:3px 3px 0 #0008';
  affiche.append(logo, phrase);
  document.body.append(affiche);
  document.getElementById('root').querySelectorAll('header, main, footer, nav').forEach((e) => (e.style.visibility = 'hidden'));
});
await page.clock.runFor(300);
await page.waitForTimeout(300);
await page.screenshot({ path: 'public/partage.png' });
await nav.close();
console.log('public/partage.png');
