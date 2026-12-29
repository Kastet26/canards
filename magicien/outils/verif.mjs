// Contrôle des tours du magicien de poche, sans navigateur : node magicien/outils/verif.mjs [nombre de donnes]
// Tire des milliers de donnes de chaque tour et rejoue chacune dans tous les cas possibles (toutes les cartes pensables,
// tous les départs, tous les nombres de 10 à 99), avec un calcul écrit à part de celui de tours.js.
import { createRequire } from 'module';
const T = createRequire(import.meta.url)('../tours.js');
const N = +process.argv[2] || 20000, alea = T.hasard(20261228);
let ko = 0; const dit = (ok, quoi) => { if (!ok) ko++; console.log((ok ? '  ok  ' : '  NON ') + quoi) };

{ // 1. Les vingt coups : un spectateur par carte, qui compte tout seul
  let faux = 0, cas = 0, libresVus = new Set();
  for (let i = 0; i < N; i++) {
    const t = T.coups(alea);
    for (const c of t.cartes) { cas++; let n = T.valeur(c), k = 0; while (n < 20) { n++; k++ } if (t.frappes[k - 1] !== c || T.carteDuCoup(t, k) !== c) faux++ }
    for (let k = 1; k <= 6; k++) { if (T.carteDuCoup(t, k) !== -1) faux++; libresVus.add(T.valeur(t.frappes[k - 1])) }
    if (new Set(t.cartes).size !== 13) faux++;
  }
  dit(faux === 0, `vingt coups : ${N} donnes, ${cas} cartes pensées, la baguette est sur la bonne carte à 20 (${faux} erreur)`);
  dit(libresVus.size === 13, 'vingt coups : les coups libres tombent sur toutes les valeurs');
}
{ // 2. Le chemin : tous les départs, en marchant carte par carte
  let faux = 0, cas = 0, sauts = 0, sMax = 0, prefixeMin = 99, arr = new Map(), erreurs = 0, rattrape = 0;
  for (let i = 0; i < N; i++) {
    const t = T.chemin(alea), v = t.cartes.map(c => c % 13 + 1), n = v.length;
    const va = p => { let s = 0; while (p + v[p] <= n - 1) { p += v[p]; s++ } return [p, s] };
    for (let p = 0; p < 9; p++) { cas++; const [f, s] = va(p); if (f !== t.arrivee || t.cartes[f] !== t.carte) faux++; sauts += s; sMax = Math.max(sMax, s) }
    let pre = 0; while (pre < n && va(pre)[0] === t.arrivee) pre++; prefixeMin = Math.min(prefixeMin, pre);
    arr.set(t.arrivee, (arr.get(t.arrivee) || 0) + 1);
    // un spectateur distrait : à un saut pris au hasard, il se trompe d'une carte en plus ou en moins
    for (let p = 0; p < 9; p++) for (const d of [-1, 1]) { const pas = T.marche(t.cartes, p), k = Math.floor(alea() * (pas.length - 1)) + 1, q = pas[k] + d; if (q < 0 || q > n - 1 || k >= pas.length) continue; erreurs++; if (va(q)[0] === t.arrivee) rattrape++ }
  }
  dit(faux === 0, `chemin : ${N} donnes, ${cas} départs, tous arrivent sur la carte annoncée (${faux} erreur)`);
  dit(prefixeMin >= 27, `chemin : au pire, les ${prefixeMin} premières cartes sur 36 mènent toutes à l'arrivée`);
  console.log(`        sauts : ${(sauts / cas).toFixed(1)} en moyenne, ${sMax} au plus ; arrivées : ${[...arr].sort((a, b) => a[0] - b[0]).map(([k, c]) => (k + 1) + ':' + Math.round(100 * c / N) + '%').join(' ')}`);
  console.log(`        erreur d'une carte à un saut au hasard : rattrapée ${Math.round(100 * rattrape / erreurs)} fois sur 100`);
}
{ // 3. Le parchemin : les 90 nombres
  let faux = 0, cas = 0, diag = 0;
  for (let i = 0; i < N; i++) {
    const t = T.parchemin(alea);
    for (let n = 10; n <= 99; n++) { cas++; const s = String(n).split('').reduce((a, b) => a + +b, 0); if (t.table[n - s] !== t.carte) faux++ }
    const comptes = {}; for (let n = 1; n <= 99; n++) comptes[t.table[n]] = (comptes[t.table[n]] || 0) + 1;
    const c = Object.values(comptes); if (c.length !== 12 || comptes[t.carte] !== 12 || Math.max(...c) > 12 || Math.min(...c) < 7) faux++;
    for (let n = 1; n <= 98; n++) if (t.table[n] === t.carte && t.table[n + 1] === t.carte) diag++;
  }
  dit(faux === 0, `parchemin : ${N} donnes, ${cas} nombres, tous tombent sur la carte annoncée ; douze cartes différentes par page (${faux} erreur)`);
  dit(diag === 0, 'parchemin : la carte n’est jamais deux fois de suite');
}
{ // les noms
  const n = [T.nom(0), T.nom(12 + 13, true), T.nom(11 + 26), T.nom(6 + 39), T.court(10 + 13)];
  dit(n.join(' | ') === 'l’as de pique | Le roi de cœur | la dame de carreau | le 7 de trèfle | V♥', 'noms des cartes : ' + n.join(' | '));
}
console.log(ko ? `\n${ko} contrôle(s) en échec` : '\nTout est bon.'); process.exit(ko ? 1 : 0);
