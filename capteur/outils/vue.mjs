/* ouvre la page de réglage sur l'écran virtuel, lance l'essai au sol et y reste (pour regarder les vues du capteur) */
import { createRequire } from 'module';
import fs from 'fs';
const { chromium } = createRequire(import.meta.url)('playwright');
const DON = new URL('../donnees/', import.meta.url).pathname, duree = +(process.argv[2] || 20), fond = +(process.argv[3] || 0), joueurs = +(process.argv[4] || 3);
const PLUS = JSON.parse(process.env.SIM || '{}');
const nav = await chromium.launchPersistentContext('', { headless: false, viewport: null, args: ['--app=http://127.0.0.1:8765/', '--window-position=0,0', '--window-size=1280,720', '--lang=fr', '--disable-features=Translate'] });
const page = nav.pages()[0] || await nav.waitForEvent('page');
await page.waitForFunction(() => !document.querySelector('#essai').disabled, null, { timeout: 20000 });
await page.click('#essai');
for (let i = 0; i < fond; i++) await page.click('#fond');
fs.writeFileSync(DON + 'sim.json', JSON.stringify({ joueurs, raz: Date.now(), ...PLUS }));
await page.waitForTimeout(duree * 1000);
await page.screenshot({ path: '/tmp/banc/vue-page.png' });
fs.writeFileSync(DON + 'sim.json', JSON.stringify({ joueurs: 0, raz: Date.now() }));
await nav.close();
