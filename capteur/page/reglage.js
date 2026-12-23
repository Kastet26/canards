/* Page de réglage du capteur de pieds : choix de la webcam, calage, essai au sol.
   Pendant le calage, c'est capteur.py qui commande ce que cette page affiche (mire, noir, blanc, damier, animation). */
(() => {
const Q = s => document.querySelector(s);
/* repères ArUco 4×4 n° 0 à 11 (1 = case blanche), les mêmes que ceux que cherche capteur.py */
const MARQUES = ['1011010100110010', '0000111110011010', '0011001100101101', '1001100101000110', '0101010010011110', '0111100111001101',
  '1001111000101110', '1100010011110010', '1111111011011010', '1100111101010110', '1111100110010001', '0001000110100111'];
const MIRE = { cols: 4, rangs: 3, cote: .2, marge: .05 }, NIVEAUX = [0, 85, 170, 255], COINS = [0, 3, 11, 8];
const plein = Q('#plein'), toile = Q('#toile'), g = toile.getContext('2d'), bandeau = Q('#bandeau'), outils = Q('#outils'), photo = Q('#photo');
let mode = null, etat = null, anim = 0, scene = null, vue = 'camera', dernierCal = null;

const attend = ms => new Promise(r => setTimeout(r, ms));
const fr = (n, d = 0) => Number(n).toLocaleString('fr-FR', { maximumFractionDigits: d });

/* ---------------- liaison avec le capteur ---------------- */
PIEDS.sur('relie', oui => { majEtat(); if (oui) branche(); else { Q('#vue').removeAttribute('src'); Q('#vueVide').hidden = false; if (mode === 'cal') finCalage({ ok: false, texte: 'Le capteur s\'est arrêté pendant le calage.' }); } });
PIEDS.sur('etat', e => { etat = e; majEtat(); });
PIEDS.sur('message', m => {
  if (m.k === 'aff' && mode === 'cal') affiche(m);
  else if (m.k === 'cal' && m.fin) finCalage(m);
  else if (m.k === 'enr' && m.fin) Q('#enrEtat').textContent = m.fichier ? 'Enregistré : ' + m.fichier + '. Envoie ce fichier à Claude pour régler le capteur.' : 'L\'enregistrement a raté.';
});
PIEDS.branche({ adresse: (location.protocol === 'https:' ? 'ws://127.0.0.1:8765' : 'ws://' + location.host) + '/ws', role: 'reglage' });

function branche() {
  const img = Q('#vue');
  img.onload = () => { Q('#vueVide').hidden = true; };
  img.src = '/flux.mjpg?vue=' + vue + '&t=' + Date.now();
}
for (const b of document.querySelectorAll('[data-vue]')) b.onclick = () => {
  vue = b.dataset.vue;
  for (const x of document.querySelectorAll('[data-vue]')) x.classList.toggle('oui', x === b);
  Q('#aideVue').textContent = vue === 'camera'
    ? 'Le cadre jaune montre où le capteur situe l\'image projetée. Un rond vert marque chaque pied trouvé.'
    : 'En haut : ce que voit la webcam, puis ce qu\'elle devrait voir si le sol était vide. En bas : l\'écart entre les deux, puis les joueurs trouvés.';
  if (PIEDS.relie) branche();
};

function majEtat() {
  const p = Q('#etat');
  if (!PIEDS.relie || !etat) {
    p.className = 'etat non';
    p.textContent = 'Le capteur ne répond pas. Lance « lancer.bat » dans le dossier du capteur et laisse sa fenêtre noire ouverte.';
    Q('#caler').disabled = Q('#essai').disabled = true;
    return;
  }
  const c = etat.cam, e = etat.ecran, r = etat.regl, mots = [];
  mots.push(c.ok ? `webcam ${fr(c.ips)} images/s (${c.l} × ${c.h})` : 'pas d\'image de la webcam');
  mots.push(e.ok ? `écran ${fr(e.ips)} images/s` : 'écran non lu');
  mots.push(etat.cale ? (etat.couleurs ? 'calé le ' + (etat.date || '') : 'calé sans les couleurs') : 'pas encore calé');
  if (etat.cale) mots.push(etat.n + (etat.n > 1 ? ' pieds vus' : ' pied vu'), `calcul ${fr(etat.stats.ms)} ms`);
  let alerte = '';
  if (etat.stats.alerte === 'trop') alerte = ' Le capteur voit des pieds partout : refais le calage (la lumière ou la webcam a changé).';
  p.className = 'etat ' + (c.ok && etat.cale && !alerte ? 'ok' : '');
  p.textContent = 'Capteur relié · ' + mots.join(' · ') + '.' + alerte;
  Q('#caler').disabled = !c.ok || etat.calage;
  Q('#essai').disabled = !etat.cale;
  Q('#camEtat').textContent = c.ok ? `Image reçue de la webcam n° ${c.index + 1}. Si ce n'est pas la bonne (webcam du portable par exemple), choisis-en une autre.`
    : `Aucune image de la webcam n° ${c.index + 1}. Vérifie qu'elle est branchée, qu'aucun autre programme ne l'utilise, ou choisis-en une autre.`;
  const pose = (id, v) => { const x = Q(id); if (document.activeElement !== x && String(x.value) !== String(v)) x.value = v; };
  pose('#cam', c.index); pose('#sens', r.sens); pose('#taille', r.taille); pose('#pieds', r.pieds); pose('#methode', r.methode);
  Q('#sensV').textContent = r.sens; Q('#tailleV').textContent = r.taille;
  if (r.expo !== null && r.expo !== undefined) pose('#expo', r.expo);
  Q('#expoV').textContent = r.expo === null || r.expo === undefined ? 'auto' : r.expo;
  Q('#enr').disabled = etat.enr || !etat.cale;
  if (etat.enr) Q('#enrEtat').textContent = 'Enregistrement en cours…';
}
const regl = (n, v) => PIEDS.envoie({ k: 'regl', n, v });
Q('#cam').onchange = e => regl('cam', +e.target.value);
Q('#sens').oninput = e => { Q('#sensV').textContent = e.target.value; regl('sens', +e.target.value); };
Q('#taille').oninput = e => { Q('#tailleV').textContent = e.target.value; regl('taille', +e.target.value); };
Q('#pieds').onchange = e => regl('pieds', e.target.value);
Q('#methode').onchange = e => regl('methode', e.target.value);
Q('#expo').onchange = e => regl('expo', +e.target.value);
Q('#expoAuto').onclick = () => regl('expo', null);
Q('#pilote').onclick = () => regl('pilote', 1);
Q('#enr').onclick = () => PIEDS.envoie({ k: 'cmd', a: 'enregistrer', s: 15 });

/* ---------------- plein écran ---------------- */
async function pleinEcran() {
  if (!document.fullscreenElement) { try { await document.documentElement.requestFullscreen({ navigationUI: 'hide' }); } catch (e) { } await attend(350); }
}
function taille() {
  const d = devicePixelRatio || 1, W = Math.round(innerWidth * d), H = Math.round(innerHeight * d);
  if (toile.width !== W || toile.height !== H) { toile.width = W; toile.height = H; }
  return [W, H];
}
function ouvre(m, muet) {
  mode = m; plein.hidden = false; plein.classList.toggle('muet', !!muet); document.documentElement.classList.add('plein');
  bandeau.hidden = true; outils.hidden = true; photo.hidden = true; cancelAnimationFrame(anim);
  const [W, H] = taille(); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
}
function ferme() { mode = null; scene = null; cancelAnimationFrame(anim); plein.hidden = true; document.documentElement.classList.remove('plein'); }
function dit(titre, texte) { bandeau.hidden = false; Q('#bTitre').textContent = titre; Q('#bTexte').textContent = texte || ''; }
addEventListener('keydown', e => { if (e.key === 'Escape' && mode) { if (mode === 'cal') PIEDS.envoie({ k: 'cmd', a: 'annuler' }); ferme(); } });
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && (mode === 'essai' || mode === 'main')) ferme(); });

/* ---------------- ce que le capteur demande d'afficher ---------------- */
function mire() {
  const [W, H] = taille(), M = MIRE, m = Math.max(2, Math.round(M.cote * H / 6)), c = 6 * m, mg = M.marge * H;
  g.fillStyle = '#fff'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < M.cols * M.rangs; i++) {
    const k = i % M.cols, r = Math.floor(i / M.cols), x = Math.round(mg + k * (W - 2 * mg - M.cote * H) / (M.cols - 1)), y = Math.round(mg + r * (H - 2 * mg - M.cote * H) / (M.rangs - 1));
    g.fillStyle = '#000'; g.fillRect(x, y, c, c); g.fillStyle = '#fff';
    for (let j = 0; j < 16; j++) if (MARQUES[i][j] === '1') g.fillRect(x + (1 + j % 4) * m, y + (1 + (j >> 2)) * m, m, m);
    const n = COINS.indexOf(i);
    if (n >= 0) {   /* gros chiffre à côté des quatre repères des coins, pour le calage à la main */
      g.fillStyle = '#000'; g.font = `900 ${Math.round(c * .62)}px system-ui,sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'center';
      g.fillText(String(n + 1), x + (k === 0 ? c * 1.62 : -c * .62), y + c / 2);
    }
  }
}
function damier(perm) {
  const [W, H] = taille(), ordre = [...Array(64).keys()];
  let s = 12345 + perm * 7919;
  for (let i = 63; i > 0; i--) { s = (s * 1103515245 + 12345) & 0x7fffffff; const j = s % (i + 1);[ordre[i], ordre[j]] = [ordre[j], ordre[i]]; }
  for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) {
    const c = ordre[j * 8 + i], x0 = Math.round(i * W / 8), y0 = Math.round(j * H / 8);
    g.fillStyle = `rgb(${NIVEAUX[c & 3]},${NIVEAUX[(c >> 2) & 3]},${NIVEAUX[(c >> 4) & 3]})`;
    g.fillRect(x0, y0, Math.round((i + 1) * W / 8) - x0, Math.round((j + 1) * H / 8) - y0);
  }
}
/* animation de vérification, sol vide : formes qui bougent, traits fins, texte, éclairs doux, comme dans un jeu */
function verif() {
  const t0 = performance.now();
  const tour = () => {
    if (mode !== 'cal') return;
    const [W, H] = taille(), t = (performance.now() - t0) / 1000, u = H / 100;
    const f = g.createLinearGradient(0, 0, W, H);
    f.addColorStop(0, `hsl(${200 + 40 * Math.sin(t)},55%,${30 + 8 * Math.sin(t * 1.7)}%)`); f.addColorStop(1, `hsl(${30 + 30 * Math.cos(t * .8)},60%,42%)`);
    g.fillStyle = f; g.fillRect(0, 0, W, H);
    g.fillStyle = '#101418'; g.fillRect(0, H * .62, W * .34, H * .38);
    g.fillStyle = '#f4f1e8'; g.fillRect(W * .66, 0, W * .34, H * .3);
    const formes = [['#e23b3b', .23, .3, .9, 9], ['#2bb673', .7, .65, 1.3, 12], ['#f5d142', .45, .5, 1.9, 7], ['#3a6fe0', .8, .25, .6, 14], ['#111', .3, .75, 1.1, 8], ['#fff', .55, .2, 1.5, 6]];
    for (const [c, x, y, v, r] of formes) { g.fillStyle = c; g.beginPath(); g.arc(W * (x + .2 * Math.sin(t * v * 2)), H * (y + .18 * Math.cos(t * v * 1.6)), r * u, 0, 7); g.fill(); }
    g.strokeStyle = '#fff'; g.lineWidth = Math.max(2, u * .45);
    for (let i = 0; i < 6; i++) { const x = ((i / 6 + t * .12) % 1) * W; g.beginPath(); g.moveTo(x, 0); g.lineTo(x - H * .2, H); g.stroke(); }
    g.fillStyle = `rgba(255,255,255,${.35 * Math.max(0, Math.sin(t * 5))})`; g.fillRect(W * .05, H * .08, W * .25, H * .2);
    g.fillStyle = '#fff'; g.font = `900 ${u * 9}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('Vérification du calage', W / 2 + Math.sin(t * 1.2) * W * .1, H * .9);
    anim = requestAnimationFrame(tour);
  };
  tour();
}
function affiche(m) {
  cancelAnimationFrame(anim);
  const [W, H] = taille();
  if (m.type === 'mire') mire();
  else if (m.type === 'uni') { g.fillStyle = `rgb(${m.c[0]},${m.c[1]},${m.c[2]})`; g.fillRect(0, 0, W, H); }
  else if (m.type === 'damier') damier(m.perm);
  else if (m.type === 'anime') verif();
  else if (m.type === 'rien') { g.fillStyle = '#000'; g.fillRect(0, 0, W, H); }
}

/* ---------------- calage ---------------- */
async function caler(pts) {
  if (mode || !PIEDS.relie) return;
  Q('#calRes').hidden = true; Q('#calMain').hidden = true;
  await pleinEcran();
  ouvre('compte', true);
  for (let s = 5; s > 0; s--) {
    if (mode !== 'compte') return;
    dit('Calage du capteur', `Tout le monde sort de l'image… ${s}`);
    await attend(1000);
  }
  if (mode !== 'compte') return;
  ouvre('cal', true);
  PIEDS.envoie({ k: 'cmd', a: pts ? 'caler_main' : 'caler', pts });
}
function finCalage(m) {
  if (mode === 'cal' || mode === 'compte') ferme();
  const d = Q('#calRes'), r = m.res || {};
  d.hidden = false; d.className = 'res' + (m.ok ? '' : ' non');
  d.replaceChildren();
  const b = document.createElement('b'), ul = document.createElement('ul');
  const li = (t, gare) => { const x = document.createElement('li'); x.textContent = t; if (gare) x.className = 'gare'; ul.append(x); };
  if (m.ok) {
    dernierCal = r;
    b.textContent = 'Calage réussi. Tu peux passer à l\'essai au sol.';
    if (r.reperes) li(`Repères vus par la webcam : ${r.reperes} sur 12`); else li('Calé à la main sur 4 repères');
    li(`Précision : ${fr(r.precision, 2)} % de la largeur de l'image`);
    li(`Retard entre l'écran et la webcam : ${r.retard_ms} ms`);
    li(`Part de l'image bien vue par la webcam : ${r.couvert} %`);
    li(`Qualité du modèle de couleurs : ${r.qualite}`);
    if (r.coins_hors) li(`${r.coins_hors} coin(s) de l'image projetée sortent du champ de la webcam : recule-la ou incline-la, puis recale.`, true);
    if (r.brule > 3) li(`${r.brule} % de l'image est trop clair pour la webcam (reflet du projecteur sur le sol ?) : cette zone est ignorée.`, true);
    if (r.expo && !r.expo.manuel) li('La webcam garde son exposition automatique. Ouvre « Réglages du fabricant » (réglages fins), décoche « Auto » pour Exposition et Balance des blancs, puis recale.', true);
    if (!r.plein) li('La page n\'était pas en plein écran pendant le calage : recale en plein écran.', true);
    if (r.contraste < 2.5) li('La pièce est très éclairée par rapport au projecteur : baisse un peu la lumière, puis recale.', true);
    if (r.qualite === 'faible') li('Le capteur sera peu sensible ici. Vérifie que la webcam est nette et bien fixée, puis recale.', true);
  } else {
    b.textContent = 'Calage non terminé.';
    li(m.texte || 'Raison inconnue.');
    Q('#calMain').hidden = m.raison !== 'mire';
  }
  d.append(b, ul);
}
Q('#caler').onclick = () => caler(null);

/* calage à la main : on photographie la mire, puis on clique ses quatre repères numérotés sur la photo */
Q('#calMain').onclick = async () => {
  if (mode || !PIEDS.relie) return;
  await pleinEcran();
  ouvre('main', true); mire();
  await attend(1500);
  if (mode !== 'main') return;
  const pts = [];
  photo.onload = () => { photo.hidden = false; plein.classList.remove('muet'); dit('Calage à la main', 'Sur cette photo, clique au centre du repère carré à côté du chiffre 1'); };
  photo.onerror = () => { ferme(); finCalage({ ok: false, texte: 'Impossible de photographier la mire.' }); };
  photo.onclick = e => {
    const k = Math.min(innerWidth / photo.naturalWidth, innerHeight / photo.naturalHeight), l = photo.naturalWidth * k, h = photo.naturalHeight * k;
    pts.push([(e.clientX - (innerWidth - l) / 2) / l, (e.clientY - (innerHeight - h) / 2) / h]);
    if (pts.length < 4) dit('Calage à la main', 'Maintenant le repère carré à côté du chiffre ' + (pts.length + 1));
    else { ferme(); caler(pts); }
  };
  photo.src = '/photo.jpg?t=' + Date.now();
};

/* ---------------- essai au sol ---------------- */
const FONDS = [['eau', 'Fond : eau'], ['fete', 'Fond : fête (ça bouge fort)'], ['nuit', 'Fond : nuit (presque noir)']];
const petit = document.createElement('canvas'); petit.width = 128; petit.height = 72;
const gp = petit.getContext('2d'), pix = gp.createImageData(128, 72);
function fondEau(t, W, H) {
  const d = pix.data;
  for (let y = 0, k = 0; y < 72; y++) for (let x = 0; x < 128; x++, k += 4) {
    const a = Math.sin(x * .11 + t * .9) + Math.sin(y * .13 - t * .7) + Math.sin((x + y) * .07 + t * 1.2) + Math.sin(Math.hypot(x - 64, y - 36) * .16 - t * 1.4);
    const c = Math.pow(Math.max(0, 1 - Math.abs(a) * .55), 3);
    d[k] = 18 + 150 * c; d[k + 1] = 104 + 120 * c; d[k + 2] = 128 + 100 * c; d[k + 3] = 255;
  }
  gp.putImageData(pix, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(petit, 0, 0, W, H);
}
function fondFete(t, W, H) {
  const n = 9, l = W / n;
  for (let i = -1; i <= n; i++) { g.fillStyle = `hsl(${(i * 47 + t * 90) % 360},85%,${45 + 12 * Math.sin(t * 6 + i)}%)`; g.fillRect((i + (t * .8) % 1) * l, 0, l + 1, H); }
  for (let i = 0; i < 5; i++) { g.fillStyle = i % 2 ? '#fff' : '#111'; g.beginPath(); g.arc(W * (.5 + .42 * Math.sin(t * (1.1 + i * .4) + i)), H * (.5 + .4 * Math.cos(t * (1.5 + i * .3) + i * 2)), H * .08, 0, 7); g.fill(); }
}
function fondNuit(t, W, H) {
  g.fillStyle = '#04060c'; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 60; i++) { const a = .3 + .3 * Math.sin(t * 2 + i); g.fillStyle = `rgba(200,220,255,${a})`; g.fillRect((i * 7919 % 1000) / 1000 * W, (i * 104729 % 1000) / 1000 * H, H * .006, H * .006); }
}
function essai() {
  scene = { fond: 0, bulles: [], eclats: [], ondes: [], score: 0, t0: performance.now(), der: performance.now(), traces: new Map() };
  ouvre('essai'); outils.hidden = false; Q('#fond').textContent = FONDS[0][1];
  dit('Marchez sur l\'image', 'Un halo suit chaque pied. Éclatez les bulles !');
  const tour = () => {
    if (mode !== 'essai') return;
    const [W, H] = taille(), d = W / innerWidth, now = performance.now(), t = (now - scene.t0) / 1000, dt = Math.min(.05, (now - scene.der) / 1000);
    scene.der = now;
    [fondEau, fondFete, fondNuit][scene.fond](t, W, H);
    const pieds = PIEDS.points.map(p => ({ id: p.id, x: p.x * d, y: p.y * d }));
    /* bulles de savon : elles dérivent, un pied dessus les éclate */
    while (scene.bulles.length < 7) scene.bulles.push({ x: Math.random() * W, y: Math.random() * H * .7 + H * .25, r: H * (.05 + Math.random() * .035), a: Math.random() * 7, v: .02 + Math.random() * .03, ne: now });
    for (const b of scene.bulles) {
      b.a += dt * .4; b.x += Math.cos(b.a) * b.v * H * dt; b.y += Math.sin(b.a * 1.3) * b.v * H * dt;
      b.x = Math.min(W - b.r, Math.max(b.r, b.x)); b.y = Math.min(H - b.r, Math.max(H * .22 + b.r, b.y));
      if (now - b.ne > 900 && pieds.some(p => Math.hypot(p.x - b.x, p.y - b.y) < b.r * 1.15)) {
        b.mort = true; scene.score++;
        for (let i = 0; i < 14; i++) { const a = i / 14 * 6.283; scene.eclats.push({ x: b.x, y: b.y, vx: Math.cos(a) * H * .5, vy: Math.sin(a) * H * .5, vie: .5 }); }
      }
      const k = Math.min(1, (now - b.ne) / 500), gr = g.createRadialGradient(b.x - b.r * .3, b.y - b.r * .35, b.r * .1, b.x, b.y, b.r);
      gr.addColorStop(0, `rgba(255,255,255,${.75 * k})`); gr.addColorStop(.45, `rgba(190,235,255,${.22 * k})`); gr.addColorStop(.92, `rgba(255,190,240,${.5 * k})`); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(b.x, b.y, b.r, 0, 7); g.fill();
    }
    scene.bulles = scene.bulles.filter(b => !b.mort);
    for (const e of scene.eclats) { e.vie -= dt; e.x += e.vx * dt; e.y += e.vy * dt; g.fillStyle = `rgba(255,255,255,${Math.max(0, e.vie * 2)})`; g.beginPath(); g.arc(e.x, e.y, H * .008, 0, 7); g.fill(); }
    scene.eclats = scene.eclats.filter(e => e.vie > 0);
    /* une onde part de chaque pied qui se pose ou se déplace */
    for (const p of pieds) {
      const a = scene.traces.get(p.id);
      if (!a || Math.hypot(a.x - p.x, a.y - p.y) > H * .06 || now - a.t > 900) { scene.traces.set(p.id, { x: p.x, y: p.y, t: now }); scene.ondes.push({ x: p.x, y: p.y, vie: 1 }); }
    }
    for (const o of scene.ondes) { o.vie -= dt * 1.1; g.strokeStyle = `rgba(255,255,255,${Math.max(0, o.vie) * .7})`; g.lineWidth = H * .006; g.beginPath(); g.arc(o.x, o.y, H * (.03 + (1 - o.vie) * .12), 0, 7); g.stroke(); }
    scene.ondes = scene.ondes.filter(o => o.vie > 0);
    for (const p of pieds) {
      const r = H * .075, gr = g.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
      gr.addColorStop(0, 'rgba(255,245,170,.95)'); gr.addColorStop(.35, 'rgba(255,215,90,.55)'); gr.addColorStop(1, 'rgba(255,200,60,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(p.x, p.y, r, 0, 7); g.fill();
      g.strokeStyle = '#fff'; g.lineWidth = H * .005; g.beginPath(); g.arc(p.x, p.y, r * .42, 0, 7); g.stroke();
    }
    Q('#bTexte').textContent = `Un halo suit chaque pied. Bulles éclatées : ${scene.score} · pieds vus : ${pieds.length}`;
    anim = requestAnimationFrame(tour);
  };
  tour();
}
Q('#essai').onclick = async () => { if (mode) return; await pleinEcran(); essai(); };
Q('#fond').onclick = () => { scene.fond = (scene.fond + 1) % FONDS.length; Q('#fond').textContent = FONDS[scene.fond][1]; };
Q('#quitter').onclick = () => { ferme(); if (document.fullscreenElement) document.exitFullscreen(); };
majEtat();
})();
