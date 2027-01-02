/* Capteur de pieds : où sont les pieds des joueurs sur l'image au sol.
   Les positions viennent de capteur.py (webcam + Python), qui tourne sur ce PC et parle en WebSocket local.
   Dans une page de jeu : <script src="../capteur/pieds.js"></script> puis PIEDS.branche().
     PIEDS.points            [{id, x, y, u, v, taille, depuis}]  x, y en pixels de la page, comme la souris
                             (l'image redressée par lib/image-sol.js est prise en compte) ; u, v : fractions de l'écran
     PIEDS.sur('points', f)  appelée à chaque mesure (30 fois par seconde) ; aussi 'relie', 'etat', 'message'
     PIEDS.dans(x, y, r)     vrai si un pied est à moins de r pixels du point
     PIEDS.zone(x0, y0, x1, y1)  nombre de pieds dans le rectangle
   Sans capteur lancé, PIEDS.points reste vide et rien d'autre ne change. */
(() => {
  const P = { points: [], relie: false, etat: null, adresse: 'ws://127.0.0.1:8765/ws', role: 'jeu' };
  const ecoute = { points: [], relie: [], etat: [], message: [] };
  const nes = new Map();
  let ws = null, veut = false, minuteur = 0, dernier = 0, inverse = null, cle = '';

  const dit = (nom, x) => { for (const f of ecoute[nom] || []) { try { f(x); } catch (e) { console.error(e); } } };
  P.sur = (nom, f) => { (ecoute[nom] = ecoute[nom] || []).push(f); return P; };

  /* la page (<body>) peut être redressée par une matrice : on la retourne pour passer de l'écran à la page */
  function prepare() {
    const s = getComputedStyle(document.body), t = s.transform;
    const k = t + '|' + s.transformOrigin;
    if (k === cle) return;
    cle = k; inverse = null;
    if (!t || t === 'none') return;
    const m = new DOMMatrixReadOnly(t), o = s.transformOrigin.split(' ').map(parseFloat);
    const a = m.m11, b = m.m21, c = m.m41, d = m.m12, e = m.m22, f = m.m42, g = m.m14, h = m.m24, i = m.m44;
    const D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);
    if (Math.abs(D) < 1e-12) return;
    inverse = { o: [o[0] || 0, o[1] || 0], m: [(e * i - f * h) / D, (c * h - b * i) / D, (b * f - c * e) / D, (f * g - d * i) / D, (a * i - c * g) / D, (c * d - a * f) / D, (d * h - e * g) / D, (b * g - a * h) / D, (a * e - b * d) / D] };
  }
  /* fraction de l'écran -> pixel de la page */
  P.versPage = (u, v) => {
    let X = u * screen.width, Y = v * screen.height;
    const plein = Math.abs(innerWidth - screen.width) < 3 && Math.abs(innerHeight - screen.height) < 3;
    if (!plein) {                       // fenêtre non plein écran : place approchée de la page dans l'écran
      const bord = Math.max(0, (outerWidth - innerWidth) / 2);
      X -= (screenX - (screen.availLeft || 0)) + bord;
      Y -= (screenY - (screen.availTop || 0)) + Math.max(0, outerHeight - innerHeight - bord);
    }
    if (!inverse) return [X, Y];
    const [ox, oy] = inverse.o, m = inverse.m, x = X - ox, y = Y - oy, w = m[6] * x + m[7] * y + m[8];
    return [(m[0] * x + m[1] * y + m[2]) / w + ox, (m[3] * x + m[4] * y + m[5]) / w + oy];
  };

  function recoit(msg) {
    if (msg.k === 'p') {
      prepare();
      const t = performance.now(), vus = new Set();
      P.points = msg.p.map(([id, u, v, taille]) => {
        vus.add(id);
        if (!nes.has(id)) nes.set(id, t);
        const [x, y] = P.versPage(u, v);
        return { id, u, v, x, y, taille, depuis: (t - nes.get(id)) / 1000 };
      });
      for (const id of nes.keys()) if (!vus.has(id)) nes.delete(id);
      dernier = t;
      dit('points', P.points);
    } else if (msg.k === 'etat') { P.etat = msg; dit('etat', msg); }
    dit('message', msg);
  }
  function ouvre() {
    clearTimeout(minuteur);
    if (!veut) return;
    try { ws = new WebSocket(P.adresse); } catch (e) { minuteur = setTimeout(ouvre, 3000); return; }
    ws.onopen = () => { P.relie = true; ws.send(JSON.stringify({ k: 'role', r: P.role })); dit('relie', true); };
    ws.onmessage = e => { try { recoit(JSON.parse(e.data)); } catch (x) { console.error(x); } };
    ws.onclose = () => { if (P.relie) { P.relie = false; P.points = []; dit('points', P.points); dit('relie', false); } ws = null; minuteur = setTimeout(ouvre, 2500); };
    ws.onerror = () => { try { ws.close(); } catch (e) { } };
  }
  /* si le capteur se tait (programme fermé), on oublie les pieds */
  setInterval(() => { if (P.points.length && performance.now() - dernier > 700) { P.points = []; dit('points', P.points); } }, 300);

  P.branche = (o = {}) => { if (o.adresse) P.adresse = o.adresse; if (o.role) P.role = o.role; if (!veut) { veut = true; ouvre(); } return P; };
  P.debranche = () => { veut = false; clearTimeout(minuteur); if (ws) ws.close(); };
  P.envoie = o => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  P.dans = (x, y, r) => P.points.some(p => (p.x - x) ** 2 + (p.y - y) ** 2 < r * r);
  P.zone = (x0, y0, x1, y1) => P.points.filter(p => p.x >= x0 && p.x < x1 && p.y >= y0 && p.y < y1).length;
  window.PIEDS = P;
})();
