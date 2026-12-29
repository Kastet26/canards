/* Banc du magicien de poche : joue les quatre tours dans un vrai navigateur, tablette couchée et debout.
   Site sur 8800 (python3 -m http.server 8800 à la racine), relais local sur 8899 (cachee/outils/broker.mjs).
   node magicien/outils/tmagicien.mjs      CAP=dossier garde des captures.   Cinq minutes environ. */
import { chromium } from 'playwright';
const B = 'http://127.0.0.1:8800/magicien/', REL = 'ws://127.0.0.1:8899', RL = 'relais=' + encodeURIComponent(REL), CAP = process.env.CAP ? process.env.CAP.replace(/\/?$/, '/') : '', CLE = 'abcdefgh234567';
const nav = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
let bons = 0, rates = 0; const err = [];
const ok = (c, quoi) => { if (c) bons++; else { rates++; console.log('  RATÉ :', quoi) } };
const COUCHE = [1280, 800], DEBOUT = [800, 1280];
async function page(taille, cle) {
  const ctx = await nav.newContext({ viewport: { width: taille[0], height: taille[1] }, hasTouch: true });
  if (cle) await ctx.addInitScript(k => { try { localStorage.setItem('mag_cle', k) } catch (e) { } }, CLE);
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error') err.push(m.text()) }); p.on('pageerror', e => err.push('page : ' + e.message)); p.on('response', r => { if (r.status() >= 400) err.push(r.status() + ' ' + r.url()) });
  return p;
}
const sonne = p => p.locator('#cloche').dispatchEvent('pointerdown');
const etape = (p, e, ms = 60000) => p.waitForFunction(x => [].concat(x).includes(__mag.etape), e, { timeout: ms, polling: 30 });
/* sonne chaque fois que la cloche attend, jusqu'à l'étape voulue */
async function avance(p, cible, max = 90000) {
  const t0 = Date.now(); cible = [].concat(cible);
  for (; ;) {
    const s = await p.evaluate(() => ({ e: __mag.etape, a: document.getElementById('cloche').classList.contains('attend') }));
    if (cible.includes(s.e)) return s.e; if (Date.now() - t0 > max) throw new Error('bloqué à ' + s.e + ' en attendant ' + cible);
    if (s.a) await sonne(p); await p.waitForTimeout(120);
  }
}
const coup = (p, k) => p.waitForFunction(k => __mag.coup === k && __mag.etape === 'coups', k, { timeout: 60000, polling: 20 });
const photo = async (p, nom) => { if (CAP) await p.screenshot({ path: CAP + nom + '.jpg', type: 'jpeg', quality: 88 }) };
const dedans = p => p.evaluate(() => [...document.querySelectorAll('#table .carte')].every(c => { const r = c.getBoundingClientRect(); return r.left > -2 && r.top > -2 && r.right < innerWidth + 2 && r.bottom < innerHeight + 2 }));
const valeur = c => c % 13 + 1;

/* ───── le repos ───── */
console.log('Le repos');
for (const t of [COUCHE, DEBOUT]) {
  const p = await page(t); await p.goto(B + '?essai=1'); await p.waitForTimeout(1500);
  ok(await p.evaluate(() => __mag.etat === 'repos' && document.querySelectorAll('#programme button').length === 3), 'repos et programme de trois tours');
  ok(await p.evaluate(() => getComputedStyle(document.getElementById('complice')).display === 'none' || document.getElementById('coulisses').hidden), 'assistant invisible');
  ok(await p.evaluate(() => !window.mqtt), 'aucune liaison sans clé');
  await photo(p, 'repos-' + (t === COUCHE ? 'couche' : 'debout'));
  await sonne(p); await p.waitForFunction("__mag.etat==='tour'"); ok(await p.evaluate(() => __mag.tour === 'coups'), 'la cloche lance le premier tour');
  await p.context().close();
}

/* ───── les vingt coups : les treize valeurs ───── */
console.log('Les vingt coups : chaque valeur');
{
  const pc = await page(COUCHE), pd = await page(DEBOUT);
  for (let v = 1; v <= 13; v++) {
    const p = v % 2 ? pc : pd; await p.goto(B + `?tour=coups&graine=${v * 7}&vite=3&rythme=1200`);
    await avance(p, 'coups'); if (v === 1) ok(await dedans(p), 'cartes dans l’écran');
    await coup(p, 20 - v); await p.waitForTimeout(40); await sonne(p); await etape(p, 'revele');
    const r = await p.evaluate(() => ({ r: __mag.revelee, cartes: __mag.donne.cartes, face: [...document.querySelectorAll('#table .carte:not(.cachee)')].map(c => +c.dataset.id) }));
    ok(valeur(r.r) === v && r.cartes.includes(r.r), `valeur ${v} : carte montrée ${r.r}`); ok(r.face.length === 1 && r.face[0] === r.r, `valeur ${v} : une seule carte de face`);
    if (v === 12) await photo(p, 'coups-revele'); if (v === 13) await photo(p, 'coups-revele-debout');
  }
  /* appui tardif : encore dans la fenêtre du coup */
  await pc.goto(B + '?tour=coups&graine=3&vite=3&rythme=1200'); await avance(pc, 'coups'); await coup(pc, 12); await pc.waitForTimeout(200); await sonne(pc); await etape(pc, 'revele');
  ok(valeur(await pc.evaluate(() => __mag.revelee)) === 8, 'appui un peu tard : bonne carte');
  /* trop tôt, personne, puis deux invités de suite */
  await pc.goto(B + '?tour=coups&graine=4&vite=4&rythme=1200'); await avance(pc, 'coups'); await coup(pc, 2); await sonne(pc); await etape(pc, 'tropTot'); await pc.waitForFunction(() => document.getElementById('cloche').classList.contains('attend'), null, { timeout: 20000 });
  ok(await pc.evaluate(() => document.querySelectorAll('#table .carte.cachee').length === 0), 'trop tôt : les cartes se remontrent');
  await avance(pc, 'coups'); await etape(pc, 'personne', 60000); ok(true, 'personne ne sonne'); await photo(pc, 'coups-personne');
  await avance(pc, 'coups'); await coup(pc, 7); await sonne(pc); await etape(pc, 'revele'); ok(valeur(await pc.evaluate(() => __mag.revelee)) === 13, 'premier invité : le roi');
  await avance(pc, 'autres'); await pc.waitForTimeout(300); await avance(pc, 'coups'); await coup(pc, 10); await sonne(pc); await pc.waitForFunction(() => __mag.etape === 'revele' && __mag.revelee % 13 === 9, null, { timeout: 30000 });
  ok(true, 'deuxième invité : le dix'); ok(await pc.evaluate(() => document.querySelectorAll('#table .carte:not(.cachee)').length === 2), 'deux cartes de face');
  await pc.context().close(); await pd.context().close();
}

/* ───── le chemin du hasard ───── */
console.log('Le chemin du hasard');
for (const [t, g] of [[COUCHE, 5], [DEBOUT, 6], [COUCHE, 21], [[1024, 600], 9]]) {
  const p = await page(t); await p.goto(B + `?tour=chemin&graine=${g}&vite=5`);
  await avance(p, 'fin'); ok(await dedans(p), 'chemin : cartes dans l’écran'); if (t === COUCHE && g === 5) await photo(p, 'chemin-cartes'); if (t === DEBOUT) await photo(p, 'chemin-cartes-debout');
  const d = await p.evaluate(() => ({ cartes: __mag.donne.cartes, carte: __mag.donne.carte, arrivee: __mag.donne.arrivee, pos: [...document.querySelectorAll('#table .carte')].map(c => +c.dataset.id), cols: document.querySelectorAll('#table .carte.depart').length }));
  const marche = i => { for (; ;) { const s = i + valeur(d.cartes[i]); if (s > 35) return i; i = s } };
  let tous = true; for (let i = 0; i < d.cols; i++) if (marche(i) !== d.arrivee) tous = false;
  ok(tous && d.cartes[d.arrivee] === d.carte, 'chemin : tous les départs mènent à la carte'); ok(d.pos.join() === d.cartes.join() && d.cols === (t[0] > t[1] ? 9 : 6), 'chemin : cartes posées dans l’ordre, première rangée cerclée');
  await avance(p, 'lettre'); await p.waitForTimeout(500);
  ok((await p.locator('#lettre .mot').textContent()).includes(await p.evaluate(() => TOURS.nom(__mag.donne.carte, false))), 'chemin : la lettre nomme la carte'); if (t === COUCHE && g === 5) await photo(p, 'chemin-lettre');
  await etape(p, 'revele'); ok(await p.evaluate(() => __mag.revelee === __mag.donne.carte), 'chemin : carte révélée');
  await p.context().close();
}

/* ───── le grimoire ───── */
console.log('Le grimoire');
for (const [t, g] of [[COUCHE, 8], [DEBOUT, 9], [[960, 600], 10]]) {
  const p = await page(t); await p.goto(B + `?tour=parchemin&graine=${g}&vite=5`); await avance(p, 'cherche'); await p.waitForTimeout(700);
  const d = await p.evaluate(() => { const g = document.getElementById('grille').getBoundingClientRect(), c = [...document.querySelectorAll('#grille > div:not(.v)')]; return { n: c.length, table: __mag.donne.table, carte: __mag.donne.carte, tient: c.every(e => { const r = e.getBoundingClientRect(); return r.right <= innerWidth && r.bottom <= innerHeight && r.left >= 0 && e.scrollWidth <= e.clientWidth + 5 }) } });
  let juste = true; for (let n = 10; n <= 99; n++) { const r = n - Math.floor(n / 10) - n % 10; if (d.table[r] !== d.carte) juste = false }
  ok(juste, 'grimoire : tout nombre mène à la carte'); ok(d.n === 99 && d.tient, 'grimoire : 99 cases lisibles dans l’écran'); if (t !== COUCHE) await photo(p, 'grimoire-' + t[0]); else await photo(p, 'grimoire');
  await avance(p, ['ferme', 'revele']); ok(await p.evaluate(() => document.getElementById('parchemin').classList.contains('la') === false), 'grimoire : page rangée avant la révélation');
  await etape(p, 'revele'); ok(await p.evaluate(() => __mag.revelee === __mag.donne.carte), 'grimoire : carte révélée'); if (t === COUCHE) { await p.waitForTimeout(900); await photo(p, 'grimoire-revele') }
  await p.context().close();
}

/* ───── l'assistant ───── */
console.log('N’importe quelle carte (téléphone de l’assistant)');
{
  const tel = await page([390, 800]); await tel.goto(B + 'a.html'); await tel.waitForTimeout(400);
  ok(await tel.evaluate(() => !document.getElementById('vide').hidden && document.getElementById('tout').hidden && !window.mqtt), 'téléphone sans clé : rien');
  for (const [t, mode] of [[COUCHE, 'lance'], [DEBOUT, 'surprise']]) {
    const p = await page(t, true); await p.goto(B + '?vite=3&' + RL); await p.waitForFunction('ASSISTANT.relies>0', null, { timeout: 15000 });
    await tel.goto(B + 'a.html?' + RL + '#' + CLE); await tel.reload(); await tel.waitForFunction("document.getElementById('voyant').classList.contains('oui')", null, { timeout: 15000 }); ok(true, 'téléphone relié');
    const c = mode === 'lance' ? 24 : 45;
    if (mode === 'lance') { await tel.locator('#bLance').click(); await etape(p, 'dites') }
    await tel.locator(`#valeurs button[data-v="${c % 13}"]`).click(); await tel.locator(`#couleurs button[data-s="${Math.floor(c / 13)}"]`).click();
    if (mode === 'surprise') { await etape(p, 'surprise', 8000); ok(true, 'carte envoyée au repos : le tour part seul') }
    await etape(p, 'ruban'); await p.waitForTimeout(1300);
    const f = await p.evaluate(() => ({ n: document.querySelectorAll('#table .carte').length, face: [...document.querySelectorAll('#table .carte:not(.cachee)')].map(c => +c.dataset.id), ids: new Set([...document.querySelectorAll('#table .carte')].map(c => c.dataset.id)).size }));
    ok(f.n === 52 && f.ids === 52 && f.face.length === 1 && f.face[0] === c, mode + ' : 52 cartes, une seule de face, la bonne'); ok(await dedans(p), mode + ' : ruban dans l’écran'); await photo(p, 'libre-ruban-' + mode);
    await etape(p, 'revele'); ok(await p.evaluate(() => __mag.revelee) === c, mode + ' : carte révélée'); await p.waitForTimeout(500); ok((await tel.locator('#choix').textContent()).includes('reçue'), mode + ' : accusé de réception sur le téléphone');
    await p.context().close();
  }
  /* carte envoyée pendant un autre tour : gardée, jouée au retour ; cloche et repos à distance ; sans carte : il passe à autre chose */
  const p = await page(COUCHE, true); await p.goto(B + '?tour=parchemin&vite=6&' + RL); await p.waitForFunction('ASSISTANT.relies>0', null, { timeout: 15000 }); await etape(p, 'nombre'); await p.waitForTimeout(600);
  await tel.reload(); await tel.waitForFunction("document.getElementById('voyant').classList.contains('oui')", null, { timeout: 15000 });
  await tel.locator('#bCloche').click(); await etape(p, 'calcul', 8000); ok(true, 'cloche à distance');
  await tel.locator('#valeurs button[data-v="0"]').click(); await tel.locator('#couleurs button[data-s="0"]').click(); await p.waitForFunction('__mag.enAttente&&__mag.enAttente.c===0', null, { timeout: 8000 }); ok(await p.evaluate(() => __mag.tour) === 'parchemin', 'carte gardée sans couper le tour en cours');
  await tel.locator('summary').click(); await tel.locator('#bRepos').click(); await p.waitForFunction("__mag.tour==='libre'&&__mag.etape==='surprise'", null, { timeout: 15000 }); ok(true, 'repos à distance, puis la carte gardée est jouée');
  await etape(p, 'revele'); ok(await p.evaluate(() => __mag.revelee) === 0, 'carte gardée révélée');
  await tel.locator('[data-tour="chemin"]').click(); await p.waitForFunction("__mag.tour==='chemin'", null, { timeout: 8000 }); ok(true, 'lancer un tour à distance');
  await p.goto(B + '?vite=30&' + RL); await p.waitForFunction('ASSISTANT.relies>0', null, { timeout: 15000 }); await tel.locator('#bLance').click(); await etape(p, 'rate', 30000); await p.waitForFunction("__mag.tour!=='libre'", null, { timeout: 15000 }); ok(true, 'pas de carte : il passe à un autre tour');
  await p.context().close(); await tel.context().close();
}

/* ───── les coulisses, le retour au repos ───── */
console.log('Les coulisses');
{
  const p = await page(COUCHE); await p.goto(B + '?essai=1'); await p.waitForTimeout(800);
  await p.locator('#bCoulisses').click(); ok(await p.evaluate(() => !document.getElementById('coulisses').hidden && document.getElementById('complice').hidden), 'coulisses ouvertes, rien sur l’assistant');
  await p.locator('#rTours input[data-tour="chemin"]').uncheck(); ok(await p.evaluate(() => document.querySelectorAll('#programme button').length === 2 && JSON.parse(localStorage.mag_regl).tours.chemin === 0), 'un tour retiré du programme'); await photo(p, 'coulisses');
  const b = await p.locator('#tCoulisses').boundingBox(); await p.mouse.move(b.x + 20, b.y + 10); await p.mouse.down(); await p.waitForTimeout(1600); await p.mouse.up();
  ok(await p.evaluate(() => !document.getElementById('complice').hidden && /a\.html#[a-z0-9]{14}$/.test(document.getElementById('cLien').textContent) && document.getElementById('cQr').width > 100), 'appui long : lien et QR code de l’assistant');
  await p.locator('#bFerme').click(); await p.goto(B + '?tour=coups&vite=30'); await p.waitForFunction("__mag.etat==='repos'", null, { timeout: 40000 }); ok(true, 'personne ne touche : retour au repos');
  await p.context().close();
}

console.log(err.length ? 'ERREURS DE PAGE : ' + [...new Set(err)].join(' | ') : 'Aucune erreur de page.'); ok(!err.length, 'erreurs de page');
console.log(`${bons} contrôles réussis, ${rates} ratés.`); await nav.close(); process.exit(rates ? 1 : 0);
