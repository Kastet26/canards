/* Banc d'essai du capteur : la vraie page de réglage dans Chromium, sur un écran virtuel (Xvfb), avec la salle simulée.
   1. Xvfb :99 -screen 0 1280x720x24 &
   2. DISPLAY=:99 python capteur.py --simulation c960 --sans-page &
   3. DISPLAY=:99 node outils/banc.mjs [dossier des captures]
   Le script cale le capteur, lance l'essai au sol, fait entrer des joueurs simulés et lit le bilan. */
import { createRequire } from 'module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'fs';
const SORTIE = process.argv[2] || '/tmp/banc', DON = new URL('../donnees/', import.meta.url).pathname;
fs.mkdirSync(SORTIE, { recursive: true }); fs.mkdirSync(DON, { recursive: true });
const PLUS = JSON.parse(process.env.SIM || '{}');   /* ex. SIM='{"bandes":0.06,"ambiante":6}' */
const ctl = o => fs.writeFileSync(DON + 'sim.json', JSON.stringify({ ...o, ...PLUS }));
const bilan = () => { try { return JSON.parse(fs.readFileSync(DON + 'sim_bilan.json', 'utf8')); } catch (e) { return null; } };
const attend = ms => new Promise(r => setTimeout(r, ms));
ctl({ joueurs: 0, raz: 0 });
const nav = await chromium.launchPersistentContext('', { headless: false, viewport: null, args: ['--app=http://127.0.0.1:8765/', '--window-position=0,0', '--window-size=1280,720', '--lang=fr', '--disable-features=Translate', '--disable-infobars'] });
const page = nav.pages()[0] || await nav.waitForEvent('page');
page.on('console', m => { if (m.type() === 'error') console.log('console:', m.text()); });
page.on('pageerror', e => console.log('erreur page:', e.message));
await page.waitForFunction(() => document.querySelector('#etat').textContent.includes('webcam'), null, { timeout: 20000 });
console.log('état :', await page.textContent('#etat'));
console.log('fenêtre :', await page.evaluate(() => [innerWidth, innerHeight, screen.width, screen.height, devicePixelRatio]));
await page.screenshot({ path: SORTIE + '/1-accueil.png' });
const t0 = Date.now();
await page.click('#caler');
await attend(7000); await page.screenshot({ path: SORTIE + '/2-mire.png' });
await page.waitForSelector('#calRes:not([hidden])', { timeout: 90000 });
console.log('calage en', ((Date.now() - t0) / 1000).toFixed(1), 's :', (await page.innerText('#calRes')).replace(/\n+/g, ' | '));
await page.screenshot({ path: SORTIE + '/3-resultat.png' });
if (!(await page.textContent('#calRes')).includes('réussi')) { await nav.close(); process.exit(1); }
await page.click('#essai');
const fonds = ['eau', 'fete', 'nuit'];
let raz = 1;
const mesure = async (joueurs, s) => { ctl({ joueurs, raz: raz++ }); await attend(1800); ctl({ joueurs, raz: raz++ }); await attend(s * 1000); return bilan(); };
for (let f = 0; f < fonds.length; f++) {
  const vide = await mesure(0, 5);
  console.log(fonds[f], 'sol vide  : faux pieds par image', vide ? vide.faux_par_image : '?');
  console.log(fonds[f], '3 joueurs :', JSON.stringify(await mesure(3, 14)));
  console.log('   page :', JSON.stringify(await page.evaluate(() => PIEDS.points.map(p => [p.id, Math.round(p.x), Math.round(p.y)]))));
  await page.screenshot({ path: `${SORTIE}/4-essai-${fonds[f]}.png` });
  if (f < fonds.length - 1) await page.click('#fond');
}
ctl({ joueurs: 0, raz: raz++ });
await nav.close();
