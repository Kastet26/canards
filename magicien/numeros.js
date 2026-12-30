/* Le magicien de poche : le déroulé. Le repos, les quatre numéros (NUMEROS), l'ordre de passage, les coulisses (réglages)
   et les ordres de l'assistant. Chaque numéro est une fonction qui raconte son tour du début à la fin ; la mécanique
   (quelles cartes, quels coups) vient de tours.js, qui vérifie chaque donne avant de la rendre.

   Réglages gardés dans la tablette : mag_regl. Ordre des tours : mag_suite. État lisible par les bancs : window.__mag. */
(() => {
  'use strict';
  const { G, VITE, ANNULE, Jeton } = SCENE, T = TEXTES, Q = new URLSearchParams(location.search), racine = document.documentElement, $ = id => document.getElementById(id);
  const ALEA = TOURS.hasard(Q.has('graine') ? +Q.get('graine') : undefined);
  const TOUS = ['coups', 'chemin', 'parchemin'];
  const auHasard = l => l[Math.floor(Math.random() * l.length)];
  const nomme = (phrase, c) => phrase.replace(/\{carte\}/g, (m, i) => TOURS.nom(c, i === 0));
  const M = window.__mag = { etat: '', tour: '', etape: '', donne: null, jeton: null, revelee: -1, coup: 0, dernier: '', carteRecue: -1, enAttente: null, tours: 0 };

  /* ───────── réglages ───────── */
  const REGL = { son: 1, rythme: 1500, repos: 180, tours: { coups: 1, chemin: 1, parchemin: 1 } };
  try { const r = JSON.parse(localStorage.getItem('mag_regl')) || {}; for (const k of ['son', 'rythme', 'repos']) if (typeof r[k] === 'number') REGL[k] = r[k]; if (r.tours) for (const n of TOUS) if (r.tours[n] === 0) REGL.tours[n] = 0 } catch (e) { }
  if (Q.has('rythme')) REGL.rythme = +Q.get('rythme') || 1500;
  const garde = () => { try { localStorage.setItem('mag_regl', JSON.stringify(REGL)) } catch (e) { } };
  const actifs = () => { const a = TOUS.filter(n => REGL.tours[n] !== 0); return a.length ? a : TOUS.slice() };
  SONS.actif = !!REGL.son;

  /* l'ordre de passage : les trois tours dans l'ordre la première fois, puis mélangés, sans jamais deux fois le même de suite */
  function prochain() {
    let s = null; try { s = JSON.parse(localStorage.getItem('mag_suite')) } catch (e) { }
    const a = actifs(); let file = Array.isArray(s) ? s.filter(n => a.includes(n)) : a.slice();
    if (!file.length) { file = TOURS.melange(Math.random, a); if (file.length > 1 && file[0] === M.dernier) file.push(file.shift()) }
    const n = file.shift(); try { localStorage.setItem('mag_suite', JSON.stringify(file)) } catch (e) { } return n;
  }

  /* ───────── 1. Les vingt coups ───────── */
  async function serie(j, t, C, depuis, textes, cw) {
    const dt = REGL.rythme / VITE; let appui = 0; const fin = SCENE.guette(() => { appui = performance.now() });
    try {
      SCENE.legende('stop'); await SCENE.dit(j, textes);
      const T0 = performance.now() + (depuis > 1 ? 1500 : 600) / VITE; appui = 0;
      for (let k = depuis; k < t.cible; k++) {
        const quand = T0 + (k - depuis + 1) * dt, c = C.get(t.frappes[k - 1]), debut = quand - 0.3 * dt, borne = quand + 0.7 * dt;
        SCENE.pointe(c._.x + (Math.random() - 0.5) * 0.3 * cw, c._.y + (Math.random() - 0.5) * 0.4 * cw, 0.55 * REGL.rythme);
        await j.jusqua(quand); SCENE.tape(c); M.coup = k;
        if (appui && appui < debut) appui = 0;                     // un appui d'avant ce coup ne compte pas
        await j.jusqua(borne, () => appui >= debut);
        if (appui >= debut) return k;
      }
      return 0;
    } finally { fin(); SCENE.legende('') }
  }
  async function coups(j) {
    const t = TOURS.coups(ALEA); M.donne = t;
    const s = SCENE.semis(G.debout ? [3, 4, 3, 3] : [5, 4, 4], SCENE.aire(true), ALEA), C = new Map(); SCENE.tailleCartes(s.cw);
    SCENE.dit(j, T.coups.choisir).catch(() => { });
    for (let i = 0; i < 13; i++) { const c = SCENE.carte(t.cartes[i]); C.set(t.cartes[i], c); SCENE.place(c, Object.assign({ s: 1, z: i + 1 }, s.p[i]), 600); SCENE.montre(c, true); SONS.joue('carte'); await j.dort(85) }
    M.etape = 'choisir'; await SCENE.cloche(j, 'suite');
    M.etape = 'retenir'; await SCENE.dit(j, T.coups.retenir); await SCENE.cloche(j, 'suite');
    let trouvees = 0;
    for (; ;) {
      for (const c of C.values()) if (!c.classList.contains('elue')) SCENE.montre(c, false); SONS.joue('retourne');
      M.etape = 'regle'; await SCENE.dit(j, T.coups.regle); await SCENE.cloche(j, 'suite');
      M.etape = 'pret'; await SCENE.dit(j, T.coups.stop); await SCENE.cloche(j, 'pret');
      let k = 0, issue = '';
      for (; ;) {
        M.etape = 'coups'; k = await serie(j, t, C, k + 1, trouvees ? T.coups.reprise : T.coups.compte, s.cw);
        if (!k) { issue = trouvees ? 'fini' : 'personne'; break }
        const id = TOURS.carteDuCoup(t, k); if (id < 0) { issue = 'tropTot'; break }
        const c = C.get(id); M.etape = 'arret'; SCENE.precharge(id);
        await j.vrai(240); SCENE.baguette({ h: 0.12 }, 200);
        await SCENE.dit(j, [auHasard(T.coups.arret), '']); SONS.joue('roulement'); await j.dort(1750);
        SCENE.montre(c, true); c.classList.add('elue'); c.style.zIndex = 60; SONS.joue('retourne'); SCENE.baguetteRepos(900); await j.dort(650);
        M.revelee = id; trouvees++;
        SCENE.dit(j, [nomme(auHasard(T.coups.trouve), id), auHasard(T.coups.apres)], true).catch(() => { });
        await SCENE.grande(j, id, { x: c._.x, y: c._.y, l: s.cw, r: c._.r }); M.etape = 'revele'; etat('revele', id);
        await SCENE.cloche(j, 'suite', 9000); SCENE.rangeGrande(); await j.dort(450);
        if (k >= t.cible - 1) { issue = 'fini'; break }
        M.etape = 'autres'; await SCENE.dit(j, T.coups.autres); if (await SCENE.cloche(j, 'reprise', 14000) === 'auto') { issue = 'fini'; break }
      }
      if (issue === 'fini') break;
      M.etape = issue; SONS.joue('oups'); SCENE.baguetteRepos(800); await SCENE.dit(j, T.coups[issue]);
      for (const c of C.values()) SCENE.montre(c, true); await SCENE.cloche(j, 'pret', 25000);
    }
    M.etape = 'fin'; await SCENE.dit(j, T.coups.fin); await j.dort(3200);
  }

  /* ───────── 2. Le chemin du hasard ───────── */
  const dire = v => v === 1 ? 'as' : String(v);
  async function chemin(j) {
    const t = TOURS.chemin(ALEA), U = G.U; M.donne = t; SCENE.precharge(t.carte);
    M.etape = 'enveloppe'; SCENE.enveloppe({ x: G.chapeau.x, y: G.chapeau.y - 2 * U, s: 0.3, r: -30, la: false });
    await SCENE.dit(j, T.chemin.enveloppe);
    SCENE.enveloppe({ la: true }); await j.dort(60); SCENE.enveloppe({ x: G.enveloppe.x, y: G.enveloppe.y, s: 1, r: -5 }); SONS.joue('papier'); await j.dort(1000); SONS.joue('cachet');
    await SCENE.cloche(j, 'suite', 9000);
    const cols = G.debout ? 6 : 9, g = SCENE.grille(36, cols, SCENE.aire(false)), C = []; SCENE.tailleCartes(g.cw);
    SCENE.dit(j, T.chemin.depart).catch(() => { });
    for (let i = 0; i < 36; i++) { const c = SCENE.carte(t.cartes[i]); C.push(c); SCENE.place(c, Object.assign({ s: 1, z: i + 1 }, g.p[i]), 620); SCENE.montre(c, true); if (i % 2 === 0) SONS.joue('carte'); await j.dort(48) }
    SCENE.chapeau(false); SCENE.baguette({ x: G.W * 0.4, y: G.H + 6 * U, a: 10, h: 0 }, 900);
    for (let i = 0; i < cols; i++) C[i].classList.add('depart');
    M.etape = 'depart'; await SCENE.cloche(j, 'suite');
    /* la démonstration : deux sauts depuis la première carte */
    M.etape = 'demo'; const v0 = TOURS.valeur(t.cartes[0]), v1 = TOURS.valeur(t.cartes[v0]);
    await SCENE.dit(j, T.chemin.regle); await j.dort(Math.min(6500, SCENE.lecture(T.chemin.regle) * 0.7));
    await SCENE.dit(j, [`Exemple : je pars de ce${v0 === 1 ? 't' : ''} <b>${dire(v0)}</b>. J’avance ${v0 === 1 ? 'd’une carte' : 'de ' + v0 + ' cartes'}…`, 'Au bout d’une rangée, je continue au début de la suivante.']);
    SCENE.pion(g.p[0], '', 0); await j.dort(900);
    for (let k = 1; k <= v0; k++) { SCENE.pion(g.p[k], k, 330); SONS.joue('toc'); await j.dort(520) }
    await j.dort(500);
    await SCENE.dit(j, [`…je tombe sur un <b>${dire(v1)}</b> : j’avance ${v1 === 1 ? 'd’une carte' : 'de ' + v1 + ' cartes'}. Et ainsi de suite.`, 'Avec les yeux seulement. Ne touchez pas l’écran.']);
    SCENE.pion(g.p[v0], '', 0); await j.dort(700);
    for (let k = 1; k <= v1; k++) { SCENE.pion(g.p[v0 + k], k, 330); SONS.joue('toc'); await j.dort(520) }
    await j.dort(900); SCENE.pion(null);
    M.etape = 'fin'; await SCENE.dit(j, T.chemin.fin); await SCENE.cloche(j, 'arrive');
    /* la révélation */
    M.etape = 'bilan'; for (const c of C) c.classList.remove('depart');
    await SCENE.dit(j, T.chemin.bilan); await j.dort(5200);
    await SCENE.dit(j, T.chemin.ouvre); SCENE.enveloppe({ x: G.centre.x, y: G.centre.y, s: 2.3, r: 0 }); await j.dort(1100);
    SCENE.enveloppe({ tremble: true }); SONS.joue('cachet'); await j.dort(500); SONS.joue('papier'); await j.dort(600);
    SCENE.lettre(nomme(T.chemin.lettre, t.carte)); SCENE.enveloppe({ la: false }); M.etape = 'lettre'; M.revelee = t.carte; etat('revele', t.carte);
    await j.dort(1500);
    const a = C[t.arrivee]; C.forEach(c => { if (c !== a) c.classList.add('pale') }); a.classList.add('elue'); a.style.zIndex = 60; SONS.joue('retourne');
    await SCENE.dit(j, [nomme(auHasard(T.chemin.trouve), t.carte), ''], true); await j.dort(3400);
    SCENE.lettre(''); await j.dort(350);
    await SCENE.grande(j, t.carte, { x: a._.x, y: a._.y, l: g.cw, r: 0 }); M.etape = 'revele';
    await SCENE.cloche(j, 'suite', 9000); SCENE.rangeGrande();
    await SCENE.dit(j, T.chemin.apres); await j.dort(3600);
  }

  /* ───────── 3. Le grimoire ───────── */
  async function parchemin(j) {
    const t = TOURS.parchemin(ALEA), c = t.carte; M.donne = t; SCENE.precharge(c);
    M.etape = 'nombre'; await SCENE.dit(j, T.parchemin.nombre); await SCENE.cloche(j, 'suite');
    M.etape = 'calcul'; await SCENE.dit(j, T.parchemin.calcul); await SCENE.cloche(j, 'fait');
    SCENE.chapeau(false); SCENE.baguette({ x: G.W * 0.4, y: G.H + 6 * G.U, a: 10, h: 0 }, 900); SCENE.parchemin(t.table); SONS.joue('papier');
    M.etape = 'cherche'; await SCENE.dit(j, T.parchemin.cherche); await SCENE.cloche(j, 'fait');
    SCENE.parchemin(null); SONS.joue('papier'); await j.dort(500); SCENE.chapeau(true); SCENE.baguetteRepos(900);
    M.etape = 'ferme'; await SCENE.dit(j, T.parchemin.ferme); await j.dort(3200);
    const I = T.parchemin.indices;
    SONS.joue('souffle'); await SCENE.dit(j, [TOURS.rouge(c) ? I.rouge : I.noir, '']); await j.dort(2300);
    await SCENE.dit(j, [TOURS.valeur(c) > 10 ? I.figure : I.points, '']); SONS.joue('roulement'); await j.dort(1900);
    M.revelee = c; etat('revele', c);
    SCENE.dit(j, [nomme(auHasard(T.parchemin.trouve), c), auHasard(T.parchemin.apres)], true).catch(() => { });
    await SCENE.grande(j, c, { x: G.chapeau.x, y: G.chapeau.y - 2 * G.U, l: 5 * G.U, r: -20 }); M.etape = 'revele';
    await SCENE.cloche(j, 'suite', 10000); SCENE.rangeGrande(); await j.dort(400);
  }

  /* ───────── le tour de l'assistant : n'importe quelle carte ───────── */
  const carteArrive = (j, ms) => j.jusqua(performance.now() + ms / VITE, () => M.carteRecue >= 0);
  async function libre(j, o) {
    const U = G.U; M.carteRecue = o.carte >= 0 ? o.carte : -1; let c = M.carteRecue;
    if (c >= 0) { M.etape = 'surprise'; SCENE.el.cloche.classList.add('appui'); SONS.joue('cloche'); setTimeout(() => SCENE.el.cloche.classList.remove('appui'), 160); await SCENE.dit(j, T.libre.surprise); await j.dort(4200) }
    else {
      M.etape = 'appel'; etat('attend'); await SCENE.dit(j, T.libre.appel); await carteArrive(j, 4200);
      M.etape = 'pense'; await SCENE.dit(j, T.libre.pense); await j.dort(M.carteRecue >= 0 ? 3500 : 6000);
      M.etape = 'dites'; await SCENE.dit(j, T.libre.dites); await SCENE.cloche(j, 'dite', 60000, () => M.carteRecue >= 0);
      if (M.carteRecue < 0) { M.etape = 'cherche'; await SCENE.dit(j, T.libre.cherche); await carteArrive(j, 45000) }
      c = M.carteRecue;
      if (c < 0) { M.etape = 'rate'; SONS.joue('oups'); await SCENE.dit(j, T.libre.rate); await j.dort(4200); return 'rate' }
      await SCENE.dit(j, T.libre.cherche); await j.dort(2600);
    }
    SCENE.precharge(c); etat('recu', c);
    /* le ruban : cinquante-deux cartes de dos, une seule de face */
    M.etape = 'ruban'; await SCENE.dit(j, T.libre.jeu);
    const rangs = G.debout ? 2 : 1, parRang = 52 / rangs, cw = (G.debout ? 9.6 : 8.6) * U, x0 = G.debout ? 6.5 * U : 15.5 * U, x1 = G.W - (G.debout ? 6.5 : 7.5) * U, y0 = G.bandeau + (G.debout ? 12 : 10.5) * U;
    SCENE.tailleCartes(cw);
    const ou = Math.floor((G.debout ? 0.3 : 0.38) * 52 + Math.random() * 0.26 * 52), jeu = TOURS.melange(Math.random, Array.from({ length: 52 }, (_, i) => i).filter(i => i !== c)); jeu.splice(ou, 0, c);
    const C = jeu.map((id, i) => { const r = Math.floor(i / parRang), f = (i % parRang) / (parRang - 1); return { id, p: { x: x0 + f * (x1 - x0), y: y0 + r * 19 * U + Math.sin(f * Math.PI) * 2.4 * U, r: (f - 0.5) * 9, s: 1, z: i + 1 } } });
    for (const k of C) { k.el = SCENE.carte(k.id); SCENE.place(k.el, k.p, 700); if (k.id === c) SCENE.montre(k.el, true); if (C.indexOf(k) % 4 === 0) SONS.joue('carte'); await j.dort(16) }
    await j.dort(1500);
    const e = C[ou]; SCENE.pointe(e.p.x, e.p.y + 2 * U, 900); await j.dort(1000); SCENE.tape(e.el); await j.dort(500);
    SCENE.place(e.el, { y: e.p.y - 5.5 * U, r: 0, z: 80 }, 600); e.el.classList.add('elue'); SONS.joue('roulement'); await j.dort(1800);
    M.revelee = c; etat('revele', c); SCENE.baguetteRepos(900);
    SCENE.dit(j, [nomme(auHasard(T.libre.trouve), c), auHasard(T.libre.apres)], true).catch(() => { });
    await SCENE.grande(j, c, { x: e.p.x, y: e.p.y - 5.5 * U, l: cw, r: 0 }); M.etape = 'revele';
    await SCENE.cloche(j, 'suite', 9000); SCENE.rangeGrande(); await j.dort(400);
    for (const k of C) { if (k.id !== c) SCENE.montre(k.el, true) } SONS.joue('retourne'); await j.dort(3800);   // et tout le reste du jeu est bien à l'endroit
  }
  const NUMEROS = { coups, chemin, parchemin, libre };

  /* ───────── le repos et le lancement ───────── */
  let dernierGeste = performance.now(); const touche = () => { dernierGeste = performance.now() };
  addEventListener('pointerdown', () => { touche(); SONS.reveille() }, true); addEventListener('keydown', touche, true);
  function etat(p, c) { const e = { e: M.etat, t: M.tour }; if (p) e.p = p; if (c >= 0) e.c = c; if (M.enAttente) e.att = M.enAttente.c; ASSISTANT.dit(e) }

  async function repos() {
    if (M.jeton) M.jeton.coupe(); const j = M.jeton = new Jeton();
    M.etat = 'repos'; M.tour = ''; M.etape = ''; SCENE.vide(); racine.classList.add('repos'); SCENE.programme(actifs(), n => lance(n)); etat();
    if (M.enAttente && Date.now() - M.enAttente.h < 240000) { const c = M.enAttente.c; M.enAttente = null; try { await j.dort(1500) } catch (e) { return } return lance('libre', { carte: c }) }
    M.enAttente = null;
    (async () => { try { let i = Math.floor(Math.random() * T.repos.length); for (; ;) { await SCENE.dit(j, [T.repos[i % T.repos.length], '']); await j.dort(10000); i++ } } catch (e) { } })();
    try { await SCENE.cloche(j, 'repos') } catch (e) { return }
    lance(prochain());
  }
  async function lance(nom, o) {
    if (!NUMEROS[nom]) return; if (M.jeton) M.jeton.coupe(); const j = M.jeton = new Jeton();
    M.etat = 'tour'; M.tour = nom; M.etape = 'debut'; M.revelee = -1; M.coup = 0; M.donne = null; M.tours++; racine.classList.remove('repos'); SCENE.programme(null); SCENE.vide(); etat(); touche();
    let suite = '';
    try {
      await j.dort(500);
      const issue = await NUMEROS[nom](j, o || {});
      if (issue === 'rate') suite = prochain();
      else { M.etape = 'salut'; await SCENE.dit(j, [auHasard(T.merci), '']); if (await SCENE.cloche(j, 'encore', 8000) !== 'auto') suite = prochain() }
    } catch (e) { if (e !== ANNULE) { console.error(e); M.erreur = String(e && e.stack || e) } }
    if (M.jeton !== j) return;                 // un autre tour a pris la place
    if (nom !== 'libre') M.dernier = nom;
    if (suite) lance(suite); else repos();
  }
  /* personne depuis longtemps au milieu d'un tour : on range tout */
  setInterval(() => { if (M.etat === 'tour' && performance.now() - dernierGeste > REGL.repos * 1000 / VITE && M.jeton) M.jeton.coupe() }, 2000);
  SCENE.surTaille = () => { if (M.etat === 'tour' && M.jeton) M.jeton.coupe(); else if (M.etat === 'repos') SCENE.baguetteRepos(0) };
  document.addEventListener('contextmenu', e => { if (!e.target.closest('.carton')) e.preventDefault() });

  /* ───────── les ordres de l'assistant ───────── */
  ASSISTANT.surOrdre = m => {
    touche();
    if (m.a === 'salut') return ASSISTANT.redit();
    if (m.a === 'cloche') return SCENE.sonne('assistant');
    if (m.a === 'repos') { if (M.etat === 'tour') repos(); return }
    if (m.a === 'tour' && TOUS.includes(m.t)) return lance(m.t);
    if (m.a === 'lance') { if (M.tour !== 'libre') lance('libre', {}); return }
    if (m.a === 'carte' && Number.isInteger(m.c) && m.c >= 0 && m.c < 52) {
      if (M.tour === 'libre') { if (M.revelee < 0 && M.etape !== 'ruban') { M.carteRecue = m.c; etat('recu', m.c) } }
      else if (M.etat === 'repos') lance('libre', { carte: m.c });
      else { M.enAttente = { c: m.c, h: Date.now() }; etat() }
    }
  };

  /* ───────── les coulisses ───────── */
  const voile = $('coulisses');
  function ouvre() {
    $('rSon').value = REGL.son ? '1' : '0'; $('rRythme').value = String(REGL.rythme); $('rRepos').value = String(REGL.repos);
    $('rTours').innerHTML = TOUS.map(n => `<label><input type="checkbox" data-tour="${n}"${REGL.tours[n] !== 0 ? ' checked' : ''}> ${T.programme[n][0]}</label>`).join('');
    $('complice').hidden = !ASSISTANT.cle(); if (ASSISTANT.cle()) assistant(); voile.hidden = false;
  }
  $('bCoulisses').addEventListener('click', ouvre); $('bFerme').addEventListener('click', () => { voile.hidden = true });
  voile.addEventListener('pointerdown', e => { if (e.target === voile) voile.hidden = true });
  $('rSon').addEventListener('change', e => { REGL.son = +e.target.value; SONS.actif = !!REGL.son; garde(); SONS.joue('cloche') });
  $('rRythme').addEventListener('change', e => { REGL.rythme = +e.target.value; garde() });
  $('rRepos').addEventListener('change', e => { REGL.repos = +e.target.value; garde() });
  $('rTours').addEventListener('change', e => { const n = e.target.dataset.tour; if (!n) return; REGL.tours[n] = e.target.checked ? 1 : 0; if (!TOUS.some(x => REGL.tours[x] !== 0)) { REGL.tours[n] = 1; e.target.checked = true } garde(); try { localStorage.removeItem('mag_suite') } catch (x) { } if (M.etat === 'repos') SCENE.programme(actifs(), x => lance(x)) });
  $('bPlein').addEventListener('click', () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else racine.requestFullscreen && racine.requestFullscreen().catch(() => { }) });
  $('bRepos').addEventListener('click', () => { voile.hidden = true; repos() });
  try { if (Q.has('appli') || sessionStorage.getItem('jb_appli')) $('bGeogame').hidden = true } catch (e) { }   // ouverte par sa propre icône : pas de retour à l'accueil
  /* l'assistant : la rubrique n'apparaît qu'après un appui long sur le titre des coulisses */
  async function assistant() {
    if (!ASSISTANT.cle()) ASSISTANT.nouvelle(); else ASSISTANT.branche();
    $('complice').hidden = false; const lien = ASSISTANT.lien(); $('cLien').textContent = lien;
    const dit = n => { $('cEtat').textContent = n ? 'Relié. Ouvrez ce lien sur le téléphone de l’assistant et gardez-le en favori : la tablette le reconnaîtra chaque soir.' : 'Liaison en cours… (il faut Internet sur la tablette)' }; ASSISTANT.surLien = dit; dit(ASSISTANT.relies);
    try { if (!window.qrcode) await ASSISTANT.charge('../lib/qrcode.js'); const q = qrcode(0, 'M'); q.addData(lien); q.make(); const n = q.getModuleCount(), k = 6, m = 3, cv = $('cQr'), x = cv.getContext('2d'); cv.width = cv.height = (n + 2 * m) * k; x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#111'; for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) if (q.isDark(a, b)) x.fillRect((b + m) * k, (a + m) * k, k, k) } catch (e) { }
  }
  { let t = 0; const titre = $('tCoulisses'), stop = () => clearTimeout(t); titre.addEventListener('pointerdown', () => { stop(); t = setTimeout(assistant, 1300) }); for (const n of ['pointerup', 'pointerleave', 'pointercancel']) titre.addEventListener(n, stop) }
  $('cOublie').addEventListener('click', () => { ASSISTANT.nouvelle(); assistant() });
  if (Q.has('assistant')) { ouvre(); assistant() }

  Object.assign(M, { REGL, lance, repos, prochain, NUMEROS });
  const depart = Q.get('tour'); if (depart && NUMEROS[depart]) lance(depart, Q.has('carte') ? { carte: +Q.get('carte') } : {}); else repos();
})();
