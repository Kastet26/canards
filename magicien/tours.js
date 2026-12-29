/* Le magicien de poche : la mécanique des tours, sans aucune image.
   Chaque tour a deux fonctions : une qui tire une donne au hasard, une qui la rejoue dans TOUS les cas possibles
   et refuse la donne au moindre écart (TOURS.verifie…). La page ne montre jamais une donne non vérifiée.
   Ce fichier marche aussi sans navigateur : le banc outils/verif.mjs le charge tel quel.

   Une carte est un nombre de 0 à 51 : couleur × 13 + (valeur − 1).
   Couleurs : 0 pique, 1 cœur, 2 carreau, 3 trèfle. Valeurs : 1 as … 10, 11 valet, 12 dame, 13 roi. */
(function (racine) {
  'use strict';
  const COULEURS = ['pique', 'cœur', 'carreau', 'trèfle'];
  const SIGNES = ['♠', '♥', '♦', '♣'];
  const NOMS = ['as', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'valet', 'dame', 'roi'];
  const INDICES = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'V', 'D', 'R'];
  const valeur = c => c % 13 + 1, couleur = c => Math.floor(c / 13), rouge = c => couleur(c) === 1 || couleur(c) === 2;
  const carte = (v, k) => k * 13 + v - 1;
  /* « la dame de cœur », « l'as de pique », « le 7 de trèfle » */
  function nom(c, majuscule) {
    const v = valeur(c), art = v === 1 ? 'l’' : v === 12 ? 'la ' : 'le ';
    const t = art + NOMS[v - 1] + ' de ' + COULEURS[couleur(c)];
    return majuscule ? t[0].toUpperCase() + t.slice(1) : t;
  }
  const court = c => INDICES[valeur(c) - 1] + SIGNES[couleur(c)];

  /* un hasard qu'on peut rejouer (bancs) : TOURS.hasard(graine) ; sans graine, celui du navigateur */
  function hasard(graine) {
    if (graine === undefined || graine === null) return Math.random;
    let s = graine >>> 0;
    return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 };
  }
  const entier = (alea, n) => Math.floor(alea() * n);
  function melange(alea, t) { const r = t.slice(); for (let i = r.length - 1; i > 0; i--) { const j = entier(alea, i + 1);[r[i], r[j]] = [r[j], r[i]] } return r }

  /* ───────── 1. Les vingt coups ─────────
     Treize cartes, une de chaque valeur. Chacun part de la valeur de sa carte et ajoute un à chaque coup de baguette :
     il arrive à 20 au coup numéro 20 − valeur. Ce coup-là doit donc tomber sur sa carte. Les premiers coups sont libres. */
  const CIBLE = 20;
  function coups(alea) {
    alea = alea || Math.random;
    const teintes = melange(alea, [0, 1, 2, 3, 0, 1, 2, 3, 0, 1, 2, 3, entier(alea, 4)]);
    const parValeur = []; for (let v = 1; v <= 13; v++) parValeur[v] = carte(v, teintes[v - 1]);
    const cartes = melange(alea, parValeur.slice(1));
    const frappes = [], libres = CIBLE - 13 - 1;
    for (let i = 0; i < libres; i++) { let c; do c = cartes[entier(alea, 13)]; while (frappes.includes(c) || (i === libres - 1 && c === parValeur[13])); frappes.push(c) }
    for (let v = 13; v >= 1; v--) frappes.push(parValeur[v]);
    const t = { cartes, frappes, cible: CIBLE };
    verifieCoups(t); return t;
  }
  function verifieCoups(t) {
    if (t.cartes.length !== 13 || new Set(t.cartes.map(valeur)).size !== 13) throw new Error('coups : il faut treize valeurs différentes');
    if (t.frappes.length !== t.cible - 1) throw new Error('coups : nombre de coups');
    for (const c of t.cartes) {                    // chaque spectateur possible, coup par coup
      let compte = valeur(c), arrivee = -1;
      for (let k = 0; k < t.frappes.length && arrivee < 0; k++) { compte++; if (compte === t.cible) arrivee = k }
      if (arrivee < 0 || t.frappes[arrivee] !== c) throw new Error('coups : ' + nom(c) + ' n’est pas sous la baguette à ' + t.cible);
    }
    for (const c of t.frappes) if (!t.cartes.includes(c)) throw new Error('coups : coup hors du tapis');
    return true;
  }
  /* la carte de celui qui dit stop au coup numéro k (à partir de 1) ; rien pendant les coups libres */
  const carteDuCoup = (t, k) => (k > t.cible - 14 && k < t.cible ? t.frappes[k - 1] : -1);

  /* ───────── 2. Le chemin ─────────
     Des cartes à points en file. On part d'une carte du début, on avance d'autant de cartes que sa valeur, et on recommence
     jusqu'à ne plus pouvoir faire le saut entier. La donne est tirée jusqu'à ce que TOUTES les cartes du début
     (les « prefixe » premières, bien plus que les départs permis) mènent à la même dernière carte : une erreur de compte
     en chemin retombe donc presque toujours sur ses pattes. */
  function fins(valeurs) {
    const n = valeurs.length, fin = new Array(n), sauts = new Array(n);
    for (let p = n - 1; p >= 0; p--) { const q = p + valeurs[p]; if (q > n - 1) { fin[p] = p; sauts[p] = 0 } else { fin[p] = fin[q]; sauts[p] = sauts[q] + 1 } }
    return { fin, sauts };
  }
  function chemin(alea, reglage) {
    alea = alea || Math.random;
    const r = Object.assign({ n: 36, departs: 9, prefixe: 27, sautsMax: 9, sautsMin: 4 }, reglage || {});
    const points = []; for (let k = 0; k < 4; k++) for (let v = 1; v <= 10; v++) points.push(carte(v, k));
    for (let essai = 0; essai < 100000; essai++) {
      const cartes = melange(alea, points).slice(0, r.n), { fin, sauts } = fins(cartes.map(valeur)), F = fin[0];
      let bon = true;
      for (let p = 0; p < r.prefixe && bon; p++) if (fin[p] !== F) bon = false;
      for (let p = 0; p < r.departs && bon; p++) if (sauts[p] > r.sautsMax || sauts[p] < r.sautsMin) bon = false;
      if (bon && F === r.n - 1 && alea() < 0.55) bon = false;       // pas trop souvent la toute dernière carte
      if (!bon) continue;
      const t = { cartes, arrivee: F, carte: cartes[F], departs: r.departs, prefixe: r.prefixe };
      verifieChemin(t); return t;
    }
    throw new Error('chemin : aucune donne trouvée');
  }
  /* rejoue le chemin pas à pas, comme un spectateur, depuis la carte numéro p */
  function marche(cartes, p) { const pas = [p]; for (; ;) { const q = p + valeur(cartes[p]); if (q > cartes.length - 1) return pas; p = q; pas.push(p) } }
  function verifieChemin(t) {
    if (new Set(t.cartes).size !== t.cartes.length) throw new Error('chemin : carte en double');
    for (const c of t.cartes) if (valeur(c) > 10) throw new Error('chemin : une figure dans la file');
    for (let p = 0; p < Math.max(t.departs, t.prefixe); p++) {
      const pas = marche(t.cartes, p);
      if (pas[pas.length - 1] !== t.arrivee) throw new Error('chemin : le départ ' + (p + 1) + ' n’arrive pas sur ' + nom(t.carte));
    }
    if (t.cartes[t.arrivee] !== t.carte) throw new Error('chemin : mauvaise carte annoncée');
    return true;
  }

  /* ───────── 3. Le parchemin ─────────
     Un nombre de deux chiffres moins la somme de ses chiffres : le résultat est toujours 9, 18, 27 … ou 81.
     Ces neuf cases portent la même carte ; les autres cases portent une dizaine d'autres cartes, chacune répétée
     à peu près autant de fois, pour que rien ne se remarque. */
  function parchemin(alea) {
    alea = alea || Math.random;
    const jeu = melange(alea, Array.from({ length: 52 }, (_, i) => i)), X = jeu[0], autres = [];
    for (const c of jeu.slice(1)) { if (autres.length < 11 && valeur(c) !== valeur(X) && !autres.some(a => valeur(a) === valeur(c))) autres.push(c) }
    const table = new Array(100).fill(-1), libres = [], voisin = (a, b) => [1, 6, 7, 8, 10, 11, 12].includes(Math.abs(a - b));
    for (let n = 1; n <= 99; n++) if (n % 9 === 0 && n <= 81) table[n] = X;
    /* deux ou trois cases de plus portent la même carte, à l'écart des autres : elles cassent l'alignement des multiples de 9 */
    const plus = [];
    for (const n of melange(alea, Array.from({ length: 99 }, (_, i) => i + 1))) { if (plus.length < 3 && n % 9 !== 0 && ![...plus, 9, 18, 27, 36, 45, 54, 63, 72, 81].some(m => voisin(n, m))) plus.push(n) }
    for (const n of plus) table[n] = X;
    for (let n = 1; n <= 99; n++) if (table[n] < 0) libres.push(n);
    let sac = []; while (sac.length < libres.length) sac = sac.concat(melange(alea, autres)); sac = sac.slice(0, libres.length);
    for (let passe = 0; passe < 200; passe++) {       // pas deux fois la même carte côte à côte, ni l'une sous l'autre (7 ou 11 colonnes)
      const m = melange(alea, sac); libres.forEach((n, i) => table[n] = m[i]);
      let voisins = 0; for (let n = 1; n <= 99; n++) for (const d of [1, 7, 11]) if (n + d <= 99 && table[n] === table[n + d]) voisins++;
      if (voisins <= 3) break;
    }
    const t = { table, carte: X };
    verifieParchemin(t); return t;
  }
  function verifieParchemin(t) {
    for (let n = 10; n <= 99; n++) {                 // tous les nombres qu'on peut choisir
      const r = n - Math.floor(n / 10) - n % 10;
      if (t.table[r] !== t.carte) throw new Error('parchemin : ' + n + ' donne ' + r + ', qui ne porte pas ' + nom(t.carte));
    }
    for (let n = 1; n <= 99; n++) if (!(t.table[n] >= 0 && t.table[n] < 52)) throw new Error('parchemin : case ' + n + ' vide');
    return true;
  }

  const TOURS = { COULEURS, SIGNES, NOMS, INDICES, CIBLE, valeur, couleur, rouge, carte, nom, court, hasard, melange, entier,
    coups, verifieCoups, carteDuCoup, chemin, verifieChemin, marche, fins, parchemin, verifieParchemin };
  if (typeof module !== 'undefined' && module.exports) module.exports = TOURS; else racine.TOURS = TOURS;
})(typeof window !== 'undefined' ? window : globalThis);
