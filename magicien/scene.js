/* Le magicien de poche : la scène. Tout ce qui se voit et se touche : le tapis, les cartes, la baguette, la cloche,
   le bandeau où parle le magicien, le parchemin, l'enveloppe et la grande carte des révélations.
   Les tours (numeros.js) n'appellent que les fonctions de SCENE, et attendent avec un « jeton » qui sait tout arrêter d'un coup.

   Adresse : ?vite=8 accélère tout (bancs), ?graine=12 rejoue les mêmes donnes, ?essai=1 ouvre window.__mag aux bancs. */
const SCENE = (() => {
  'use strict';
  const $ = id => document.getElementById(id), racine = document.documentElement;
  const Q = new URLSearchParams(location.search), VITE = Math.max(0.05, +Q.get('vite') || 1);
  const G = { W: 0, H: 0, U: 12.8, debout: false, bandeau: 0 };
  const ANNULE = { annule: true };
  const el = {}; for (const n of ['scene', 'table', 'chapeau', 'enveloppe', 'parchemin', 'grille', 'pion', 'ombre', 'baguette', 'eclat', 'lettre', 'grande', 'dit', 'note', 'programme', 'sonnez', 'cloche']) el[n] = $(n);
  const pose = (e, x, y) => { e.style.setProperty('--x', x + 'px'); e.style.setProperty('--y', y + 'px') };
  const reflux = e => void e.offsetWidth;

  /* ───────── le jeton : toutes les attentes d'un tour passent par lui, et coupe() les fait toutes tomber ───────── */
  class Jeton {
    constructor() { this.annule = false; this.fins = new Set() }
    attend(installe) {
      return new Promise((ok, non) => {
        if (this.annule) return non(ANNULE);
        let net = () => { }; const tombe = () => { net(); this.fins.delete(tombe); non(ANNULE) };
        this.fins.add(tombe); net = installe(v => { net(); this.fins.delete(tombe); ok(v) }) || net;
      });
    }
    vrai(ms) { return this.attend(ok => { const t = setTimeout(ok, Math.max(0, ms)); return () => clearTimeout(t) }) }   // millisecondes réelles
    dort(ms) { return this.vrai(ms / VITE) }                                                                              // durée de spectacle
    jusqua(quand, vu) {                      // jusqu'à l'heure dite (performance.now), ou dès que vu() est vrai
      return this.attend(ok => { let t = 0; const tour = () => { if ((vu && vu()) || performance.now() >= quand) return ok(); t = setTimeout(tour, Math.min(20, Math.max(1, quand - performance.now()))) }; tour(); return () => clearTimeout(t) });
    }
    coupe() { this.annule = true; for (const f of [...this.fins]) f(); this.fins.clear() }
  }

  /* ───────── les mesures ───────── */
  function mesure() {
    G.W = innerWidth; G.H = innerHeight; G.debout = G.H > G.W;
    G.U = G.debout ? Math.min(G.W * 0.016, G.H * 0.01) : Math.min(G.W * 0.01, G.H * 0.016);
    const U = G.U; racine.style.setProperty('--u', U + 'px'); racine.classList.toggle('debout', G.debout);
    G.bandeau = (G.debout ? 20 : 15) * U;
    if (G.debout) { G.cloche = { x: G.W - 8.6 * U, y: G.H - 8.4 * U }; G.sonnez = { x: G.W - 16 * U, y: G.H - 8.4 * U }; G.chapeau = { x: 10 * U, y: G.H - 9 * U }; G.enveloppe = { x: 26.5 * U, y: G.H - 8.6 * U } }
    else { G.cloche = { x: G.W - 8.8 * U, y: G.H - 7.8 * U }; G.sonnez = { x: G.W - 8.8 * U, y: G.H - 14.6 * U }; G.chapeau = { x: 9.4 * U, y: G.H - 8.4 * U }; G.enveloppe = { x: G.W - 8.8 * U, y: G.bandeau + 7 * U } }
    G.centre = { x: G.W / 2, y: G.H * 0.57 };
    pose(el.cloche, G.cloche.x, G.cloche.y); pose(el.sonnez, G.sonnez.x, G.sonnez.y);
    if (!el.chapeau.classList.contains('sorti')) pose(el.chapeau, G.chapeau.x, G.chapeau.y);
    racine.classList.toggle('petit', G.H / U < 60 || G.W / U < 60);
  }
  /* la place libre pour les cartes ; avecChapeau : on laisse le coin du chapeau */
  function aire(avecChapeau) {
    const U = G.U;
    if (G.debout) return { x0: 2 * U, x1: G.W - 2 * U, y0: G.bandeau + U, y1: G.H - 18.5 * U };
    return { x0: (avecChapeau ? 19 : 2) * U, x1: G.W - 17.5 * U, y0: G.bandeau + U, y1: G.H - 1.8 * U };
  }
  /* n cartes rangées comme un texte, cols par rangée */
  function grille(n, cols, a) {
    const rangs = Math.ceil(n / cols), jour = 0.75 * G.U, l = a.x1 - a.x0, h = a.y1 - a.y0;
    const cw = Math.min((l - (cols - 1) * jour) / cols, (h - (rangs - 1) * jour) / rangs / 1.4523), ch = cw * 1.4523;
    const x0 = a.x0 + (l - cols * cw - (cols - 1) * jour) / 2 + cw / 2, y0 = a.y0 + (h - rangs * ch - (rangs - 1) * jour) / 2 + ch / 2, p = [];
    for (let i = 0; i < n; i++) p.push({ x: x0 + (i % cols) * (cw + jour), y: y0 + Math.floor(i / cols) * (ch + jour), r: 0 });
    return { cw, p, cols };
  }
  /* des cartes jetées sur le tapis : rangs = [5, 4, 4] cartes par rangée, un peu de désordre */
  function semis(rangs, a, alea) {
    const l = a.x1 - a.x0, h = a.y1 - a.y0, max = Math.max(...rangs), pasY = h / rangs.length, pasX = l / max;
    const cw = Math.min(pasX * 0.74, pasY * 0.84 / 1.4523), ch = cw * 1.4523, p = [];
    rangs.forEach((nb, j) => { for (let i = 0; i < nb; i++) p.push({ x: a.x0 + (l - nb * pasX) / 2 + (i + 0.5) * pasX + (alea() - 0.5) * (pasX - cw) * 0.7, y: a.y0 + (j + 0.5) * pasY + (alea() - 0.5) * (pasY - ch) * 0.75, r: (alea() - 0.5) * 17 }) });
    return { cw, p };
  }
  const tailleCartes = cw => racine.style.setProperty('--cw', cw + 'px');

  /* ───────── les cartes ───────── */
  function carte(id, depuis) {
    const c = document.createElement('div'); c.className = 'carte cachee'; c.dataset.id = id;
    c.innerHTML = '<div class="dedans"><div class="face"></div><div class="dos"></div></div>';
    c.firstChild.firstChild.style.backgroundPosition = `${(id % 13) / 13 * 100}% ${Math.floor(id / 13) / 3 * 100}%`;
    c._ = { id, x: 0, y: 0, r: 0, s: 1 }; place(c, Object.assign({ r: 0, s: 0.6 }, depuis || G.chapeau), 0); el.table.append(c); reflux(c); return c;
  }
  function place(c, p, ms) {
    Object.assign(c._, p); if (ms !== undefined) c.style.setProperty('--ms', ms / VITE + 'ms');
    pose(c, c._.x, c._.y); c.style.setProperty('--r', (c._.r || 0) + 'deg'); c.style.setProperty('--s', c._.s === undefined ? 1 : c._.s);
    if (p.z !== undefined) c.style.zIndex = p.z;
  }
  const montre = (c, oui) => c.classList.toggle('cachee', !oui);
  const cartes = () => [...el.table.children];

  /* ───────── la baguette ───────── */
  const B = { x: 0, y: 0, a: 20, h: 1 };
  function baguette(p, ms) {
    Object.assign(B, p); const U = G.U, d = (ms === undefined ? 600 : ms) / VITE + 'ms';
    el.baguette.style.setProperty('--ms', d); el.ombre.style.setProperty('--ms', d);
    el.baguette.style.transform = `translate3d(${B.x}px,${B.y}px,0) rotate(${B.a}deg) scale(${1 + 0.05 * B.h})`;
    el.ombre.style.transform = `translate3d(${B.x + (0.35 + 1.5 * B.h) * U}px,${B.y + (0.5 + 2.1 * B.h) * U}px,0) rotate(${B.a}deg)`;
    el.ombre.style.opacity = 0.9 - 0.4 * B.h;
  }
  /* la baguette est tenue par une main qu'on ne voit pas, sous le bas de l'écran : son angle suit sa pointe */
  const angleVers = (x, y) => Math.atan2(G.H + 14 * G.U - y, G.W * (G.debout ? 0.7 : 0.6) - x) * 180 / Math.PI;
  const pointe = (x, y, ms, h) => baguette({ x, y, a: angleVers(x, y), h: h === undefined ? 1 : h }, ms);
  function baguetteRepos(ms) {
    const U = G.U; if (G.debout) baguette({ x: G.chapeau.x + 9 * U, y: G.chapeau.y - 9.5 * U, a: 8, h: 0 }, ms); else baguette({ x: 4.6 * U, y: G.H - 17.5 * U, a: -77, h: 0 }, ms);
  }
  /* le coup : la pointe touche, un éclat, un toc */
  function tape(c) {
    baguette({ h: 0 }, 70 * VITE); pose(el.eclat, B.x, B.y); el.eclat.classList.remove('pan'); reflux(el.eclat); el.eclat.classList.add('pan'); SONS.joue('toc');
    if (c) { c.classList.remove('touchee'); reflux(c); c.classList.add('touchee') }
    setTimeout(() => baguette({ h: 1 }, 220 * VITE), 110);
  }

  /* ───────── le bandeau ───────── */
  const typo = t => t.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/ ([=+−·]) /g, (m, s) => s === '·' ? '\u00a0· ' : '\u00a0' + s + '\u00a0');
  let ditVu = '';
  async function dit(j, textes, fort) {
    const [a, b] = Array.isArray(textes) ? textes : [textes, ''], cle = a + '|' + b + '|' + !!fort;
    if (cle === ditVu) return; ditVu = cle;
    if (el.dit.classList.contains('la') || el.note.classList.contains('la')) { el.dit.classList.remove('la'); el.note.classList.remove('la'); await j.vrai(230) }
    el.dit.innerHTML = typo(a || ''); el.note.innerHTML = typo(b || ''); el.dit.classList.toggle('fort', !!fort);
    reflux(el.dit); if (a) el.dit.classList.add('la'); if (b) el.note.classList.add('la');
    await j.vrai(330);
  }
  function tait() { ditVu = ''; el.dit.classList.remove('la'); el.note.classList.remove('la') }
  /* le temps de lire une phrase : au moins 4 secondes, et une demi-seconde par mot */
  const lecture = textes => Math.max(4000, [].concat(textes).join(' ').replace(/<[^>]+>/g, '').split(/\s+/).length * 520 + 1200);

  /* ───────── la cloche ───────── */
  let ecoute = null; const guetteurs = new Set();
  function sonne(qui) {
    SONS.reveille(); SONS.joue('cloche'); el.cloche.classList.add('appui'); setTimeout(() => el.cloche.classList.remove('appui'), 140);
    for (const g of guetteurs) g(qui); if (ecoute) ecoute(qui || 'tablette');
  }
  el.cloche.addEventListener('pointerdown', e => { e.preventDefault(); sonne('tablette') });
  addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && !e.target.closest('input,select,textarea,button')) { e.preventDefault(); sonne('clavier') } });
  function legende(nom) { const t = nom ? (TEXTES.sonnez[nom] || nom) : ''; if (t) el.sonnez.textContent = t; el.sonnez.classList.toggle('la', !!t); el.cloche.classList.toggle('attend', !!t) }
  /* attend la cloche ; auto (ms de spectacle) : continue tout seul passé ce délai ; ou() : continue dès que c'est vrai.
     Rend 'tablette', 'clavier', 'assistant', 'auto' ou 'autre'. */
  function cloche(j, nom, auto, ou) {
    return j.attend(ok => {
      ecoute = ok; legende(nom || 'suite'); const t = auto ? setTimeout(() => ok('auto'), auto / VITE) : 0, g = ou ? setInterval(() => { if (ou()) ok('autre') }, 60) : 0;
      return () => { if (ecoute === ok) { ecoute = null; legende('') } clearTimeout(t); clearInterval(g) };
    });
  }
  const guette = f => { guetteurs.add(f); return () => guetteurs.delete(f) };   // entendre la cloche sans attendre (le « stop » des vingt coups)

  /* ───────── le chapeau, l'enveloppe, la lettre ───────── */
  function chapeau(la) { el.chapeau.classList.toggle('sorti', !la); if (la) pose(el.chapeau, G.chapeau.x, G.chapeau.y); else pose(el.chapeau, G.chapeau.x - 6 * G.U, G.chapeau.y + 16 * G.U) }
  function enveloppe(p) {
    if (!p) { el.enveloppe.classList.remove('la', 'tremble'); return }
    if (p.x !== undefined) pose(el.enveloppe, p.x, p.y); if (p.s !== undefined) el.enveloppe.style.setProperty('--s', p.s); if (p.r !== undefined) el.enveloppe.style.setProperty('--r', p.r + 'deg');
    if (p.la !== undefined) el.enveloppe.classList.toggle('la', p.la); if (p.tremble) { el.enveloppe.classList.remove('tremble'); reflux(el.enveloppe); el.enveloppe.classList.add('tremble') }
  }
  function lettre(texte) { if (!texte) { el.lettre.classList.remove('la'); setTimeout(() => { if (!el.lettre.classList.contains('la')) el.lettre.hidden = true }, 500); return } el.lettre.querySelector('.mot').textContent = typo(texte); el.lettre.hidden = false; reflux(el.lettre); el.lettre.classList.add('la') }

  /* ───────── le parchemin ───────── */
  const SIGNE = ['<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 5C58 24 92 40 92 62c0 13-10 20-20 20-8 0-14-4-18-10 1 10 4 18 10 24H36c6-6 9-14 10-24-4 6-10 10-18 10C18 82 8 75 8 62 8 40 42 24 50 5z"/></svg>',
    '<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 90C20 64 6 47 6 31 6 17 17 8 28 8c10 0 18 6 22 14 4-8 12-14 22-14 11 0 22 9 22 23 0 16-14 33-44 59z"/></svg>',
    '<svg viewBox="0 0 100 100"><path fill="currentColor" d="M50 3 89 50 50 97 11 50z"/></svg>',
    '<svg viewBox="0 0 100 100"><g fill="currentColor"><circle cx="50" cy="26" r="20"/><circle cx="27" cy="57" r="20"/><circle cx="73" cy="57" r="20"/><path d="M43 40h14v24H43zM50 52c-1 22-6 36-14 44h28c-8-8-13-22-14-44z"/></g></svg>'];
  function parchemin(table) {
    if (!table) { el.parchemin.classList.remove('la'); setTimeout(() => { if (!el.parchemin.classList.contains('la')) el.parchemin.hidden = true }, 650); return }
    const U = G.U, a = G.debout ? { x0: 0.8 * U, x1: G.W - 0.8 * U, y0: G.bandeau, y1: G.H - 18 * U } : { x0: 0.8 * U, x1: G.W - 16.6 * U, y0: G.bandeau - 0.6 * U, y1: G.H - 0.6 * U };
    const cols = G.debout ? 7 : 11, rangs = Math.ceil(99 / cols), s = el.parchemin.style;
    s.left = a.x0 + 'px'; s.top = a.y0 + 'px'; s.width = a.x1 - a.x0 + 'px'; s.height = a.y1 - a.y0 + 'px'; s.backgroundImage = `url(img/parchemin-${G.debout ? 'p' : 'l'}.webp)`;
    const cl = (a.x1 - a.x0 - 6.8 * U) / cols, ch = (a.y1 - a.y0 - 6.4 * U) / rangs;
    el.grille.style.gridTemplateColumns = `repeat(${cols},minmax(0,1fr))`; el.grille.style.gridTemplateRows = `repeat(${rangs},minmax(0,1fr))`; el.grille.style.fontSize = Math.min(ch * 0.47, cl * 0.205) + 'px';
    let h = ''; for (let n = 1; n <= cols * rangs; n++) { const c = table[n]; h += n > 99 ? '<div class="v"></div>' : `<div><span class="n">${n}</span><span class="c${TOURS.rouge(c) ? ' r' : ''}">${TOURS.INDICES[TOURS.valeur(c) - 1]}${SIGNE[TOURS.couleur(c)]}</span></div>` }
    el.grille.innerHTML = h; el.parchemin.hidden = false; reflux(el.parchemin); el.parchemin.classList.add('la');
  }

  /* ───────── le pion de la démonstration ───────── */
  function pion(p, n, ms) { if (!p) { el.pion.classList.remove('la'); return } el.pion.style.setProperty('--ms', (ms === undefined ? 300 : ms) / VITE + 'ms'); pose(el.pion, p.x, p.y); el.pion.classList.add('la'); const b = el.pion.firstChild; b.textContent = n || ''; b.classList.toggle('la', !!n) }

  /* ───────── la grande carte ───────── */
  const prets = new Map();
  function precharge(id) { if (!prets.has(id)) prets.set(id, new Promise(ok => { const i = new Image(); i.onload = () => ok(i.src); i.onerror = () => ok(''); i.src = `img/g/${id}.webp` })); return prets.get(id) }
  async function grande(j, id, depuis) {
    const g = el.grande, c = g.querySelector('.gcarte'), img = c.firstChild;
    const src = await Promise.race([precharge(id), j.vrai(2500).then(() => '')]);
    c.style.backgroundPosition = `${(id % 13) / 13 * 100}% ${Math.floor(id / 13) / 3 * 100}%`; img.style.visibility = src ? 'visible' : 'hidden'; if (src) img.src = src;
    g.classList.remove('la'); g.hidden = false; pose(g, 0, 0);
    const d = depuis || { x: G.centre.x, y: G.centre.y, l: 6 * G.U, r: 0 }, L = c.offsetWidth || 27 * G.U;
    c.style.setProperty('--dx', d.x - G.W / 2 + 'px'); c.style.setProperty('--dy', d.y - G.H * 0.57 + 'px'); c.style.setProperty('--s0', Math.max(0.12, (d.l || 6 * G.U) / L)); c.style.setProperty('--r0', (d.r || 0) + 'deg');
    reflux(c); g.classList.add('la'); SONS.joue('revele'); etoiles();
  }
  function rangeGrande() { el.grande.classList.remove('la'); setTimeout(() => { if (!el.grande.classList.contains('la')) el.grande.hidden = true }, 600) }
  function etoiles() {
    for (let i = 0; i < 16; i++) { const e = document.createElement('i'); e.className = 'etoile'; const a = Math.random() * 6.283, r = (14 + Math.random() * 22) * G.U; e.style.setProperty('--ex', Math.cos(a) * r + 'px'); e.style.setProperty('--ey', Math.sin(a) * r + 'px'); e.style.setProperty('--d', 700 + Math.random() * 900 + 'ms'); e.style.animationDelay = Math.random() * 350 + 'ms'; el.scene.append(e); setTimeout(() => e.remove(), 2400) }
  }

  /* ───────── tout ranger ───────── */
  function vide() {
    el.table.innerHTML = ''; parchemin(null); enveloppe(null); lettre(''); rangeGrande(); pion(null); legende(''); tait(); chapeau(true); baguetteRepos(700);
    racine.classList.remove('etroit'); for (const e of document.querySelectorAll('.etoile')) e.remove();
  }
  function programme(liste, surChoix) {
    el.programme.innerHTML = ''; if (!liste) { el.programme.classList.remove('la'); el.programme.hidden = true; return }
    liste.forEach((nom, i) => { const b = document.createElement('button'); b.type = 'button'; b.dataset.tour = nom; const [t, s] = TEXTES.programme[nom]; b.innerHTML = `<small>Tour n° ${i + 1}</small><b>${typo(t)}</b><span>${typo(s)}</span>`; b.addEventListener('click', () => surChoix(nom)); el.programme.append(b) });
    el.programme.hidden = false; reflux(el.programme); el.programme.classList.add('la');
  }

  mesure(); baguetteRepos(0);
  let tRetaille = 0; addEventListener('resize', () => { clearTimeout(tRetaille); tRetaille = setTimeout(() => { mesure(); S.surTaille && S.surTaille() }, 180) });
  const S = { G, VITE, ANNULE, Jeton, el, mesure, aire, grille, semis, tailleCartes, carte, place, montre, cartes, baguette, pointe, baguetteRepos, tape, B, dit, tait, lecture, typo,
    cloche, sonne, guette, legende, chapeau, enveloppe, lettre, parchemin, pion, precharge, grande, rangeGrande, etoiles, vide, programme, surTaille: null };
  return S;
})();
