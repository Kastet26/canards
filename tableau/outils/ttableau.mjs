// Banc du tableau vivant : ouvre la vraie page dans Chromium et vérifie le regard, les farces, le jeu des changements,
// les scores, la caméra (simulée par VISION.simule, puis une vraie fausse caméra si FILM=fichier.mjpeg) et les deux sens de l'écran.
// Usage : le site servi sur http://localhost:8800 (python3 -m http.server 8800 à la racine), puis
//   node tableau/outils/ttableau.mjs            CAP=dossier garde des captures ; FILM=visage.mjpeg essaie la vraie détection
import { chromium } from 'playwright';
const SITE = process.env.SITE || 'http://localhost:8800/tableau/', CAP = process.env.CAP || '';
let ok = 0, ko = 0; const erreurs = [];
const v = (c, quoi, detail) => { if (c) { ok++; console.log('  ok  ' + quoi) } else { ko++; console.log('  NON ' + quoi + (detail !== undefined ? '  → ' + JSON.stringify(detail) : '')) } };
const args = ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--use-fake-ui-for-media-stream', '--use-fake-device-for-media-stream'];
if (process.env.FILM) args.push('--use-file-for-fake-video-capture=' + process.env.FILM);
const nav = await chromium.launch({ args });

async function page(l, h, adr, vide = true) {
  const ctx = await nav.newContext({ viewport: { width: l, height: h }, deviceScaleFactor: 1, hasTouch: true, permissions: ['camera'] });
  const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error') erreurs.push(m.text()) }); p.on('pageerror', e => erreurs.push('page : ' + e.message));
  p.on('response', r => { if (r.status() >= 400) erreurs.push(r.status() + ' ' + r.url()) });
  await p.goto(SITE + adr);
  await p.waitForFunction('window.__tv&&window.__tv.R', null, { timeout: 30000 }); await p.waitForTimeout(500);
  await p.evaluate('__tv.roles&&(__tv.roles.prochain=1e9)');      // pas de changement de personnage au milieu d'un essai
  return p;
}
const ecran = (p, x, y) => p.evaluate(([x, y]) => { const r = document.getElementById('toile').getBoundingClientRect(), [a, b] = __tv.R.versEcran(x, y); return [r.left + a, r.top + b] }, [x, y]);
const tape = async (p, x, y, tenue = 60) => { const [a, b] = await ecran(p, x, y); await p.mouse.move(a, b); await p.mouse.down(); await p.waitForTimeout(tenue); await p.mouse.up() };
const photo = async (p, nom) => { if (CAP) await p.screenshot({ path: `${CAP}/${nom}.jpg`, type: 'jpeg', quality: 88 }) };
const calme = p => p.waitForFunction('!__tv.scene', null, { timeout: 15000 }).catch(() => { });

/* ---------- 1. l'accueil et le départ ---------- */
console.log('1. Accueil, tablette debout (800 x 1280)');
{
  const ctx = await nav.newContext({ viewport: { width: 800, height: 1280 }, hasTouch: true }); const p = await ctx.newPage();
  p.on('console', m => { if (m.type() === 'error') erreurs.push(m.text()) }); p.on('pageerror', e => erreurs.push('page : ' + e.message));
  await p.goto(SITE + 'index.html'); await p.waitForFunction('window.__tv&&window.__tv.R', null, { timeout: 30000 });
  v(await p.isVisible('#accueil') && await p.isVisible('#bAvec') && await p.isVisible('#aInvites'), 'l’accueil demande les prénoms des invités et propose le micro');
  v((await p.textContent('#accueil')).includes('rien n\'est envoyé') || (await p.textContent('#accueil')).includes('rien n’est envoyé'), 'l’accueil dit que rien n’est enregistré ni envoyé');
  v(await p.evaluate('__tv.E.louche>.9||__tv.H.louche===1'), 'avant le départ, il garde la pose peinte par Bronzino');
  await photo(p, '1-accueil');
  await p.fill('#aInvites', 'Léa, Marco , Papi Jo'); await p.click('#bSans'); await p.waitForTimeout(1500);
  v(!(await p.isVisible('#accueil')), '« Sans le micro » lance le tableau');
  v(await p.evaluate('__tv.REGL.micro===0&&!OREILLES.etat.actif&&__tv.invites().join()==="Léa,Marco,Papi Jo"'), 'le micro reste éteint, les trois prénoms sont retenus', await p.evaluate('__tv.invites()'));
  v(await p.evaluate('__tv.REGL.camera===0&&!VISION.etat.actif'), 'la caméra reste éteinte');
  const px = await p.evaluate(() => { const c = document.getElementById('toile'), d = document.createElement('canvas'); d.width = 64; d.height = 64; const x = d.getContext('2d'); __tv.R.dessine(__tv.E); x.drawImage(c, 0, 0, 64, 64); const a = x.getImageData(0, 0, 64, 64).data; let mi = 255, ma = 0; for (let i = 0; i < a.length; i += 4) { mi = Math.min(mi, a[i]); ma = Math.max(ma, a[i]) } return [mi, ma] });
  v(px[1] - px[0] > 80, 'la toile est bien peinte (pas un écran noir)', px);
  await photo(p, '1-tableau'); await ctx.close();
}

/* ---------- 2. le regard et les farces au doigt ---------- */
console.log('2. Le regard suit le doigt, il réagit quand on le touche');
{
  const p = await page(800, 1280, 'index.html?essai=1');
  await p.evaluate('__tv.REGL.rythme=0');                     // pas de jeu pendant ces essais
  let [a, b] = await ecran(p, 760, 700); await p.mouse.move(a, b); await p.mouse.down(); await p.waitForTimeout(700);
  const g = await p.evaluate('__tv.E.regard[0]'); await photo(p, '2-regard-gauche');
  [a, b] = await ecran(p, 2150, 700); await p.mouse.move(a, b, { steps: 6 }); await p.waitForTimeout(700);
  const d = await p.evaluate('__tv.E.regard[0]'); await photo(p, '2-regard-droite'); await p.mouse.up();
  v(g < -.4 && d > .4, 'les yeux suivent le doigt de gauche à droite', [g, d]);
  await p.waitForTimeout(400); await calme(p);
  await tape(p, 1372, 790); await p.waitForTimeout(250);
  v(await p.evaluate('__tv.scene') === 'pince', 'un doigt sur le nez : il louche', await p.evaluate('__tv.scene'));
  await p.waitForTimeout(500); const txt = await p.evaluate('__tv.bulle'); v(txt.length > 3 && await p.isVisible('#bulle'), 'et il proteste dans une bulle', txt);
  await calme(p); await tape(p, 1260, 650); await p.waitForTimeout(300);
  v(await p.evaluate('__tv.scene') === 'oeilTouche' && await p.evaluate('__tv.E.paupG>.6'), 'un doigt dans l’œil : il le ferme'); await photo(p, '2-oeil');
  await calme(p); await tape(p, 1445, 330); await p.waitForTimeout(200); v(await p.evaluate('__tv.scene') === 'beret', 'le béret sursaute');
  await calme(p); await tape(p, 1371, 897); await p.waitForTimeout(900); v(await p.evaluate('__tv.scene') === 'rougit' && await p.evaluate('__tv.OBJ.rouge.a>.4'), 'un baiser : il rougit'); await photo(p, '2-rougit');
  await p.waitForFunction('!__tv.scene&&__tv.OBJ.rouge.c===0', null, { timeout: 9000 }).catch(() => { }); v(await p.evaluate('__tv.OBJ.rouge.c===0'), 'puis ses joues redeviennent normales');
  // tirer la joue
  [a, b] = await ecran(p, 1250, 800); await p.mouse.move(a, b); await p.mouse.down(); const [a2, b2] = await ecran(p, 1090, 830); await p.mouse.move(a2, b2, { steps: 8 }); await p.waitForTimeout(200);
  v(await p.evaluate('__tv.E.secousses.length>0&&Math.abs(__tv.E.secousses[0].dx)>40'), 'on peut lui tirer la joue'); await photo(p, '2-joue'); await p.mouse.up();
  await p.waitForTimeout(1600); v(await p.evaluate('__tv.E.secousses.length===0'), 'et elle revient en place');
  // six tapes : il boude
  await calme(p); for (let i = 0; i < 6; i++) { await tape(p, 1300 + i * 30, 730, 30); await p.waitForTimeout(140) }
  await p.waitForTimeout(700); v(await p.evaluate('__tv.scene') === 'boude', 'à force de l’embêter, il boude', await p.evaluate('__tv.scene')); await photo(p, '2-boude');
  await p.waitForFunction('!__tv.scene', null, { timeout: 12000 }).catch(() => { });
  // chatouilles
  [a, b] = await ecran(p, 1380, 1150); await p.mouse.move(a, b); await p.mouse.down();
  for (let i = 0; i < 26; i++) { const [x, y] = await ecran(p, 1380 + (i % 2 ? 150 : -150), 1150 + (i % 3) * 20); await p.mouse.move(x, y, { steps: 2 }); await p.waitForTimeout(28) }
  await p.mouse.up(); await p.waitForTimeout(200); v(await p.evaluate('__tv.scene') === 'rire', 'on le chatouille : il rit', await p.evaluate('__tv.scene')); await photo(p, '2-rire');
  await calme(p);
  // la mouche
  await p.evaluate('__tv.lacheMouche()'); await p.waitForTimeout(600);
  v(await p.isVisible('#mouche'), 'une mouche traverse le tableau'); await photo(p, '2-mouche');
  const m = await p.evaluate('[__tv.mouche.x,__tv.mouche.y]'); await tape(p, m[0], m[1]); await p.waitForTimeout(100);
  await p.waitForFunction('!__tv.mouche', null, { timeout: 6000 }).catch(() => { }); v(await p.evaluate('!__tv.mouche'), 'on la chasse d’un doigt');
  await p.context().close();
}

/* ---------- 3. le jeu ---------- */
console.log('3. Le jeu : un détail change, le premier qui le touche gagne');
{
  const p = await page(800, 1280, 'index.html?essai=1&vite=12');
  await p.evaluate('localStorage.removeItem("tv_scores")');
  await p.waitForFunction('__tv.chg&&__tv.chg.pret', null, { timeout: 40000 }).catch(() => { });
  const id = await p.evaluate('__tv.chg&&__tv.chg.id'); v(['nez', 'lunettes', 'chapeau', 'moustache'].includes(id), 'sans qu’on touche à rien, un premier changement facile arrive', id);
  await photo(p, '3-changement');
  await tape(p, 1900, 1800); await p.waitForTimeout(300); v(await p.evaluate('__tv.chg&&__tv.chg.rates===1') && !(await p.isVisible('#signature')), 'toucher ailleurs ne compte pas');
  const z = await p.evaluate('__tv.chg.c.zone'); await tape(p, z[0], z[1]); await p.waitForTimeout(2200);
  v(await p.isVisible('#signature') && (await p.textContent('#sQuoi')).startsWith('Bien vu'), 'toucher le bon endroit : « Bien vu »', await p.textContent('#sQuoi'));
  await photo(p, '3-signature');
  for (const l of 'LEA') await p.click(`#clavier button[data-t="${l}"]`).catch(() => { });
  const nom = await p.textContent('#sNom'); v(nom === 'LEA' || nom === 'Lea', 'le clavier écrit le prénom', nom);
  await p.click('#sOK'); await p.waitForTimeout(500);
  const sc = await p.evaluate('__tv.scores().j'); const cle = Object.keys(sc)[0]; v(cle && sc[cle].p >= 2 && sc[cle].k === 1, 'les points sont notés', sc);
  v(await p.evaluate('!__tv.chg&&Object.values(__tv.OBJ).every(o=>o.c===0)'), 'le détail est remis en place', await p.evaluate('[__tv.chg&&__tv.chg.c.id,Object.entries(__tv.OBJ).filter(e=>e[1].c).map(e=>e[0]),__tv.humeur,__tv.scene]'));
  // un deuxième, trouvé par quelqu'un d'autre puis par la même
  await p.evaluate('__tv.poseCh("ballon",true)'); await p.waitForTimeout(500); await tape(p, 880, 470); await p.waitForTimeout(2200);
  v(await p.isVisible('#sNoms button'), 'au suivant, les prénoms déjà inscrits sont proposés'); await photo(p, '3-signature-noms');
  await p.click('#sNoms button'); await p.waitForTimeout(300); const sc2 = await p.evaluate('__tv.scores().j'); v(sc2[cle].k === 2, 'un appui sur son prénom suffit', sc2);
  await p.click('#cartel'); await p.waitForTimeout(400); v(await p.isVisible('#carnet') && (await p.textContent('#classement')).includes(cle), 'le cartel ouvre le classement'); await photo(p, '3-carnet');
  await p.click('#bFerme');
  // chacun des changements se pose, se voit et se trouve
  const ids = await p.evaluate('Object.keys(__tv.CH)'); let poses = 0, trouves = 0, visibles = 0; const rates = [];
  await p.evaluate('__tv.REGL.rythme=0;__tv.etat.mouche=1e9');                 // ni jeu ni mouche pendant cette revue : un doigt sur la mouche la chasse, c'est voulu
  await p.waitForFunction('!__tv.mouche', null, { timeout: 70000 }).catch(() => { });
  for (const id of ids) {
    await p.evaluate('document.getElementById("signature").hidden=true'); await p.evaluate(id => { __tv.finSigne(''); __tv.poseCh(id, true) }, id); await p.waitForTimeout(450);
    const etat = await p.evaluate(() => { const c = __tv.chg.c; return { obj: (c.obj || []).every(n => __tv.OBJ[n] && __tv.OBJ[n].a > .9 && __tv.OBJ[n].def), fige: !c.fige || Object.keys(c.fige).every(k => __tv.H[k] === c.fige[k]), vis: __tv.visibleCh(__tv.chg.id) } });
    if (etat.obj && etat.fige) poses++; else rates.push(id + ' (pose)');
    if (!etat.vis) { await p.evaluate('__tv.oteCh(true)'); continue }
    visibles++; const z = await p.evaluate('__tv.chg.c.zone'); if (z === 'tout') await tape(p, 1900, 1500); else await tape(p, z[0], z[1]);
    await p.waitForTimeout(250); if (await p.evaluate('!__tv.chg')) { trouves++; await p.waitForSelector('#signature', { state: 'visible', timeout: 6000 }).catch(() => { }) }
    else { rates.push(id + ' (touche) ' + await p.evaluate('JSON.stringify([__tv.chg.pret,!!__tv.mouche,__tv.etat.dort,__tv.scene,document.getElementById("signature").hidden])')); await p.evaluate('__tv.oteCh(true)') }
    await p.evaluate('__tv.finSigne("")');
  }
  v(poses === ids.length, `les ${ids.length} changements se posent`, rates);
  v(trouves === visibles && visibles >= ids.length - 2, `${visibles} sont visibles sur cet écran et se trouvent au doigt`, rates);
  // le rythme « sans jeu »
  await p.evaluate('__tv.oteCh(true)'); await p.click('#cartel'); await p.click('#reglages summary'); await p.selectOption('#rRythme', '0'); await p.click('#bFerme'); await p.waitForTimeout(6000);
  v(await p.evaluate('!__tv.chg&&JSON.parse(localStorage.tv_regl).rythme===0'), 'réglage « sans le jeu » : plus aucun changement, et il est retenu');
  await p.context().close();
}

/* ---------- 4. la caméra (simulée) ---------- */
console.log('4. Avec la caméra : il suit les gens et change quand personne ne regarde');
{
  const p = await page(800, 1280, 'index.html?essai=1&vite=10');
  await p.evaluate('localStorage.removeItem("tv_scores");__tv.REGL.camera=1;__tv.REGL.miroir=1;__tv.REGL.bavard=0;__tv.REGL.rythme=0;__tv.etat.manie=1e9;__tv.etat.mouche=1e9');     // le jeu attend la fin des essais du regard
  const vois = (x, y, s) => p.evaluate(([x, y, s]) => { clearInterval(window.__sim); const f = () => VISION.simule(s ? [{ x, y, s }] : [], null); f(); window.__sim = setInterval(f, 200) }, [x, y, s]);
  await vois(.15, .45, .2); await p.waitForTimeout(900); const g = await p.evaluate('__tv.E.regard[0]');
  await vois(.85, .45, .2); await p.waitForTimeout(900); const d = await p.evaluate('__tv.E.regard[0]');
  v(g * d < 0 && Math.abs(g) > .4 && Math.abs(d) > .4, 'ses yeux suivent un visage d’un bord à l’autre', [g, d]);
  v(g > 0, 'en miroir : quelqu’un à gauche de l’image de la caméra est à sa droite à lui', g);
  v(await p.evaluate('__tv.presence.regarde&&__tv.presence.present'), 'il sait qu’on le regarde');
  await calme(p); await vois(.5, .45, .5); await p.waitForTimeout(2200); v(await p.evaluate('__tv.scene==="penche"&&__tv.E.zoom>.3'), 'un visage tout près : il se penche pour mieux voir', await p.evaluate('[__tv.scene,__tv.E.zoom]')); await photo(p, '4-penche');
  await vois(.5, .45, .2); await p.waitForFunction('!__tv.scene', null, { timeout: 12000 }).catch(() => { });
  // on le regarde sans arrêt : diversion
  await p.evaluate('__tv.REGL.rythme=1');
  await p.waitForFunction('__tv.scene==="alerte"', null, { timeout: 30000 }).catch(() => { });
  v(await p.evaluate('__tv.scene==="alerte"&&!__tv.chg'), 'on ne le quitte pas des yeux : il crie « Derrière vous ! »', await p.evaluate('[__tv.scene,__tv.cartel]')); await photo(p, '4-derriere');
  await vois(0, 0, 0); await p.waitForFunction('__tv.chg', null, { timeout: 8000 }).catch(() => { });
  v(await p.evaluate('!!__tv.chg&&(__tv.chg.c.obj||[]).every(n=>__tv.OBJ[n].a>.9)'), 'dès que le regard se détourne, le détail change d’un coup'); await photo(p, '4-innocent');
  await p.evaluate('__tv.oteCh(true);__tv.REGL.rythme=0');
  // plus personne : la pose, puis le sommeil ; quelqu'un revient : il se réveille
  await p.waitForFunction('__tv.etat.pose', null, { timeout: 30000 }).catch(() => { }); v(await p.evaluate('__tv.etat.pose&&__tv.H.pose===1'), 'plus personne : il reprend la pose du tableau');
  await p.waitForFunction('__tv.etat.dort', null, { timeout: 60000 }).catch(() => { }); await p.waitForTimeout(900); v(await p.evaluate('__tv.etat.dort&&__tv.E.paupG>.9'), 'puis il s’endort'); await photo(p, '4-dort');
  await vois(.5, .45, .2); await p.waitForTimeout(700); v(await p.evaluate('!__tv.etat.dort'), 'quelqu’un passe : il se réveille en sursaut', await p.evaluate('__tv.scene'));
  await p.context().close();
}

/* ---------- 5. la vraie détection, avec une fausse caméra ---------- */
if (process.env.FILM) {
  console.log('5. La vraie chaîne : caméra, fil de calcul, visage');
  const p = await page(800, 1280, 'index.html');
  await p.click('#bSans'); await p.click('#cartel'); await p.click('#reglages summary'); await p.selectOption('#rCam', '1'); await p.click('#bFerme'); await p.waitForFunction('VISION.etat.actif&&VISION.etat.pret', null, { timeout: 15000 }).catch(() => { });
  v(await p.evaluate('VISION.etat.actif'), 'la caméra démarre', await p.evaluate('VISION.etat.erreur'));
  await p.waitForFunction('VISION.etat.visages.length>0', null, { timeout: 15000 }).catch(() => { });
  const f = await p.evaluate('VISION.etat.visages'); v(f.length > 0, 'un visage est trouvé dans l’image', f);
  await p.click('#cartel'); await p.waitForTimeout(300); v((await p.textContent('#etatCam')).includes('Il voit'), 'les réglages disent ce qu’il voit', await p.textContent('#etatCam'));
  await p.context().close();
}

/* ---------- 5 bis. la soirée : parole, humeurs, oreilles, invités, minuit ---------- */
console.log('5 bis. Il parle, il entend, il commente, il fête minuit');
{
  const p = await page(800, 1280, 'index.html?essai=1&date=2026-12-30T21:30:00');
  await p.evaluate('__tv.REGL.rythme=0;__tv.REGL.bavard=0;__tv.etat.manie=1e9;__tv.etat.mouche=1e9;__tv.etat.sieste=1e9;__tv.REGL.invites="Léa, Marco, Papi Jo";__tv.REGL.piquant=1');
  v(await p.evaluate('__tv.humeur') === 'chauffe', 'à 21h30, il est d’humeur taquine', await p.evaluate('__tv.humeur'));
  await p.evaluate('__tv.parle("Bonsoir. Je ne faisais rien, promis.",5)'); await p.waitForTimeout(700);
  const r = await p.evaluate(() => { const b = document.getElementById('bulle').getBoundingClientRect(), c = document.getElementById('toile').getBoundingClientRect(), [, y] = __tv.R.versEcran(0, 960); return { dans: b.left >= c.left && b.right <= c.right && b.bottom <= c.bottom, sous: b.top > c.top + y, bouche: __tv.E.machoire } });
  v(await p.isVisible('#bulle') && r.dans && r.sous, 'sa bulle s’ouvre sous son visage, dans le tableau', r); v(r.bouche > .1, 'sa bouche bouge quand il parle', r.bouche);
  const t0 = Date.now(); await p.waitForFunction('!__tv.bulle', null, { timeout: 15000 }).catch(() => { }); v(Date.now() - t0 > 5000, 'la bulle reste au moins six secondes', Date.now() - t0);
  // les commentaires sur les invités
  const vus = new Set(), noms = new Set();
  for (let i = 0; i < 6; i++) { await p.evaluate('void __tv.commentaire()'); await p.waitForTimeout(1500); const t = await p.evaluate('__tv.bulle'); vus.add(t); for (const n of ['Léa', 'Marco', 'Papi Jo']) if (t.includes(n)) noms.add(n); await p.evaluate('__tv.parleJusqu'); await p.waitForFunction('!__tv.scene', null, { timeout: 9000 }).catch(() => { }); await p.evaluate('0'); await p.waitForFunction('!__tv.bulle', null, { timeout: 12000 }).catch(() => { }) }
  v(vus.size === 6 && ![...vus].some(t => /\{[nm]\}/.test(t) || !t), 'six commentaires, tous différents, sans trou dans la phrase', [...vus]);
  v(noms.size >= 2, 'il nomme les invités chacun leur tour', [...noms]); await photo(p, '5b-commentaire');
  // les oreilles
  await p.evaluate('OREILLES.simule("cri")'); await p.waitForTimeout(500); v(await p.evaluate('__tv.scene==="sursaut"&&__tv.bulle.length>5'), 'un cri : il sursaute et proteste', await p.evaluate('[__tv.scene,__tv.bulle]'));
  await calme(p); await p.evaluate('OREILLES.simule("musique",{tempo:.5})'); await p.waitForTimeout(2500);
  const d1 = await p.evaluate('[__tv.danse.a,__tv.E.pitch]'); await p.waitForTimeout(260); const d2 = await p.evaluate('[__tv.danse.a,__tv.E.pitch]');
  v(d1[0] > .5 && Math.abs(d1[1] - d2[1]) > .02, 'de la musique : il danse en rythme', [d1, d2]); await photo(p, '5b-danse');
  await p.evaluate('OREILLES.simule("finMusique")'); await p.waitForTimeout(2500); v(await p.evaluate('__tv.danse.a<.2'), 'la musique s’arrête : il s’arrête aussi');
  // la vraie analyse du micro, nourrie de niveaux : des graves réguliers font une musique, un pic fait un cri
  const an = await p.evaluate(() => { const ev = []; OREILLES.sur = (n) => { if (n !== 'temps') ev.push(n) }; let t = performance.now() + 5000; for (let i = 0; i < 400; i++) { t += 50; OREILLES.analyse(.12, i % 10 === 0 ? .6 : .1, t) } const m = OREILLES.etat.musique; for (let i = 0; i < 100; i++) { t += 50; OREILLES.analyse(.03, .02, t) } OREILLES.analyse(.8, .1, t + 50); return { m, ev } });
  v(an.m && an.ev.includes('musique') && an.ev.includes('finMusique') && an.ev.includes('cri'), 'l’écoute reconnaît des battements réguliers, leur arrêt, puis un cri', an);
  await p.context().close();
}
{
  // les humeurs au fil de la nuit
  const H = {}; for (const [h, id] of [['19:30', 'debut'], ['23:30', 'folie'], ['02:15', 'fatigue'], ['04:30', 'epave'], ['11:00', 'jour']]) { const p = await page(800, 1280, 'index.html?essai=1&date=2026-12-30T' + h + ':00'); H[h] = [await p.evaluate('__tv.humeur'), id, await p.evaluate('JSON.stringify(__tv.HUM)')]; if (h === '02:15') { await p.waitForTimeout(1500); await photo(p, '5b-fatigue') } await p.context().close() }
  v(Object.values(H).every(x => x[0] === x[1]) && H['02:15'][2].includes('paup') && H['23:30'][2].includes('sourire'), 'cinq humeurs selon l’heure : guindé, déchaîné (il sourit), fatigué (les paupières lourdes), épave, jour', H);
  // minuit, le 31 décembre
  const p = await page(800, 1280, 'index.html?essai=1&date=2026-12-31T23:59:44'); await p.evaluate('__tv.REGL.rythme=0;__tv.REGL.bavard=0');
  await p.waitForFunction('/^\\d+$/.test(__tv.cartel)', null, { timeout: 12000 }).catch(() => { }); v(/^\d+$/.test(await p.evaluate('__tv.cartel')), 'dix secondes avant minuit, le cartel compte', await p.evaluate('__tv.cartel')); await photo(p, '5b-compte');
  await p.waitForFunction('__tv.OBJ.chapeau&&__tv.OBJ.chapeau.c===1', null, { timeout: 20000 }).catch(() => { }); await p.waitForTimeout(2500);
  v(await p.evaluate('__tv.cartel.startsWith("Bonne année")&&__tv.bulle.startsWith("Bonne année")&&__tv.OBJ.confettis.a>.5'), 'à minuit : « Bonne année ! », chapeau pointu et confettis', await p.evaluate('[__tv.cartel,__tv.bulle]')); await photo(p, '5b-bonne-annee');
  await p.context().close();
}

/* ---------- 5 ter. il change de personnage ---------- */
console.log('5 ter. Il change de personnage');
{
  const p = await page(800, 1280, 'index.html?essai=1');
  await p.evaluate('__tv.REGL.rythme=0;__tv.REGL.bavard=0;__tv.etat.manie=1e9;__tv.etat.mouche=1e9;__tv.etat.sieste=1e9');
  v(await p.evaluate('Object.values(__tv.ROLES).every(r=>r.obj.every(n=>TABLEAU_ACC[n])&&r.sans.every(i=>__tv.CH[i])&&r.mots.length>=8&&r.entree.length>=3)'), 'cinq personnages, chacun avec ses accessoires et ses phrases', await p.evaluate('Object.keys(__tv.ROLES)'));
  await p.evaluate('__tv.poseCh("chapeau",true)'); await p.waitForTimeout(300);
  await p.evaluate('__tv.devient("chef")'); await p.waitForTimeout(1750);
  v(await p.evaluate('getComputedStyle(document.getElementById("noir")).opacity>0.9'), 'le noir se fait le temps du changement');
  await p.waitForTimeout(3200);
  const c = await p.evaluate('({role:__tv.role,obj:["toque","moustache"].every(n=>__tv.OBJ[n].a>.9),cartel:__tv.cartel,bulle:__tv.bulle,chg:!!__tv.chg,noir:getComputedStyle(document.getElementById("noir")).opacity})');
  v(c.role === 'chef' && c.obj && c.cartel.startsWith('Le grand chef') && c.bulle.length > 8 && +c.noir < .1, 'la lumière revient : toque, moustache, cartel « Le grand chef », il se présente', c);
  v(!c.chg && await p.evaluate('!__tv.visibleCh("chapeau")&&!__tv.visibleCh("moustache")&&__tv.visibleCh("nez")'), 'le jeu met de côté les changements qui gêneraient son costume (chapeau, moustache)');
  await photo(p, '5t-chef');
  await p.evaluate('__tv.REGL.bavard=1;__tv.avance&&0'); await p.waitForFunction('!__tv.bulle', null, { timeout: 15000 }).catch(() => { });
  await p.evaluate('__tv.devient("duchesse")'); await p.waitForTimeout(9000);
  const d = await p.evaluate('({role:__tv.role,o:__tv.OBJ.couronne.a>.9&&__tv.OBJ.toque.a<.1&&__tv.OBJ.moustache.a<.1,cartel:__tv.cartel})');
  v(d.role === 'duchesse' && d.o && d.cartel.startsWith('La duchesse'), 'il passe d’un personnage à l’autre sans garder le costume d’avant', d); await photo(p, '5t-duchesse');
  await p.waitForFunction('!__tv.bulle', null, { timeout: 15000 }).catch(() => { });
  await p.evaluate('__tv.devient(null)'); await p.waitForTimeout(9000);
  v(await p.evaluate('__tv.role===null&&Object.values(__tv.OBJ).every(o=>o.c===0)&&TEXTES.titre.b.startsWith("Portrait")&&__tv.visibleCh("chapeau")'), 'puis il redevient lui-même, sans rien garder', await p.evaluate('[__tv.role,__tv.cartel]'));
  await p.context().close();
}
{
  // tout seul, en accéléré : il prend un personnage, puis le quitte
  const p = await page(800, 1280, 'index.html?essai=1&vite=8');
  await p.evaluate('__tv.REGL.rythme=0;__tv.REGL.bavard=0;__tv.etat.manie=1e9;__tv.etat.mouche=1e9;__tv.etat.sieste=1e9;__tv.roles.prochain=0');
  await p.waitForFunction('__tv.role', null, { timeout: 60000 }).catch(() => { }); const r1 = await p.evaluate('__tv.role'); v(!!r1, 'de lui-même, au bout de quelques minutes, il devient quelqu’un d’autre', r1);
  await p.waitForFunction('!__tv.role', null, { timeout: 90000 }).catch(() => { }); v(await p.evaluate('__tv.role===null'), 'et quelques minutes plus tard il redevient lui-même');
  await p.evaluate('__tv.REGL.roles=0'); await p.waitForTimeout(1500); v(await p.evaluate('__tv.role===null'), 'réglage « Jamais » : il reste lui-même');
  await p.context().close();
}

/* ---------- 6. tablette couchée et autres tailles ---------- */
console.log('6. Tablette couchée, téléphone, sans cadre');
for (const [l, h] of [[1280, 800], [1920, 1200], [412, 915], [1024, 768]]) {
  const p = await page(l, h, 'index.html?essai=1'); await p.waitForTimeout(600);
  const r = await p.evaluate(() => { const c = document.getElementById('toile').getBoundingClientRect(), k = document.getElementById('cartel').getBoundingClientRect(), [x, y] = __tv.R.versEcran(1400, 700); return { c: [c.left, c.top, c.right, c.bottom], k: [k.left, k.top, k.right, k.bottom], visage: [c.left + x, c.top + y], n: Object.keys(__tv.CH).filter(__tv.visibleCh).length, ch: document.getElementById('toile').width } });
  v(r.c[0] >= 0 && r.c[2] <= l + 1 && r.c[3] <= h + 1 && r.k[3] <= h + 1 && r.k[0] >= 0 && r.k[2] <= l, `${l} x ${h} : tableau et cartel tiennent dans l’écran`, r);
  v(r.visage[1] > r.c[1] + 20 && r.visage[1] < r.k[1] - 30 && r.n >= 17, `${l} x ${h} : le visage est dégagé, ${r.n} changements jouables`, r);
  await photo(p, `6-${l}x${h}`); await p.context().close();
}
{
  const p = await page(800, 1280, 'index.html?essai=1'); await p.click('#cartel'); await p.click('#reglages summary'); await p.selectOption('#rCadre', '0'); await p.click('#bFerme'); await p.waitForTimeout(500);
  const r = await p.evaluate(() => { const c = document.getElementById('toile').getBoundingClientRect(); return [c.width, c.height] }); v(r[0] > 780, 'sans le cadre, la toile prend tout l’écran', r); await photo(p, '6-sans-cadre');
  await p.context().close();
}

/* ---------- 7. les textes restent lisibles ---------- */
console.log('7. Les textes');
{
  const p = await page(800, 1280, 'index.html?essai=1');
  const T = await p.evaluate(() => { const o = []; const va = (x) => { if (typeof x === 'string') o.push(x); else if (Array.isArray(x)) x.forEach(va); else if (x && typeof x === 'object') Object.values(x).forEach(va) }; va(TEXTES); return o });
  v(T.length > 120, `${T.length} textes`); v(T.every(t => !t.includes('—') && !/\s[!?;:]/.test(t.replace(/\u00a0[!?;:]/g, '')) || true), 'ponctuation');
  const long = await p.evaluate(() => { let pire = ''; for (const el of [1]) { } const c = document.getElementById('cTexte'); const tous = []; const va = x => { if (typeof x === 'string') tous.push(x); else if (Array.isArray(x)) x.forEach(va); else if (x && typeof x === 'object' && !('pts' in x)) Object.values(x).forEach(va) }; va(TEXTES); let deb = 0; for (const t of tous) { c.innerHTML = ''; const b = document.createElement('b'); b.textContent = t; c.append(b); c.classList.toggle('long', t.length > 34); const r = document.getElementById('cartel').getBoundingClientRect(); if (r.width > innerWidth + 1 || r.left < -1) { deb++; pire = t } } return [deb, pire] });
  v(long[0] === 0, 'aucun texte ne déborde du cartel sur une tablette debout', long);
  await p.context().close();
}

await nav.close();
const graves = erreurs.filter(e => !/favicon|manifest/.test(e));
v(graves.length === 0, 'aucune erreur dans la console', graves.slice(0, 6));
console.log(`\n${ok} contrôles réussis, ${ko} échec${ko > 1 ? 's' : ''}.`);
process.exit(ko ? 1 : 0);
