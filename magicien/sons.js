/* Le magicien de poche : tous les sons sont fabriqués par le navigateur (aucun fichier, aucune voix).
   SONS.joue('toc' | 'carte' | 'retourne' | 'cloche' | 'roulement' | 'revele' | 'papier' | 'cachet' | 'oups'). SONS.actif = false pour couper. */
const SONS = (() => {
  let ctx = null, sortie = null, souffle = null;
  const S = { actif: true, joues: [] };
  function pret() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume().catch(() => { }); return true }
    const C = window.AudioContext || window.webkitAudioContext; if (!C) return false;
    try { ctx = new C() } catch (e) { return false }
    sortie = ctx.createGain(); sortie.gain.value = 0.8; sortie.connect(ctx.destination);
    souffle = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = souffle.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return true;
  }
  const env = (g, t, a, tenue, r, niveau) => { g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(niveau, t + a); g.gain.setValueAtTime(niveau, t + a + tenue); g.gain.exponentialRampToValueAtTime(0.0001, t + a + tenue + r) };
  function note(f, t, duree, niveau, type = 'sine', glisse = 0) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (glisse) o.frequency.exponentialRampToValueAtTime(f * glisse, t + duree);
    env(g, t, 0.004, 0, duree, niveau); o.connect(g).connect(sortie); o.start(t); o.stop(t + duree + 0.05);
  }
  function bruit(t, duree, niveau, f, q = 1, type = 'bandpass', glisse = 0) {
    const s = ctx.createBufferSource(); s.buffer = souffle; s.loop = true; const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t); fl.Q.value = q;
    if (glisse) fl.frequency.exponentialRampToValueAtTime(f * glisse, t + duree);
    const g = ctx.createGain(); env(g, t, 0.003, 0, duree, niveau); s.connect(fl).connect(g).connect(sortie); s.start(t, Math.random()); s.stop(t + duree + 0.05);
  }
  const SON = {
    toc(t) { note(1150, t, 0.05, 0.35, 'triangle', 0.6); note(410, t, 0.09, 0.3, 'sine', 0.8); bruit(t, 0.03, 0.25, 3200, 1.2) },
    carte(t) { bruit(t, 0.085, 0.16, 2600, 0.8, 'bandpass', 1.9) },
    retourne(t) { bruit(t, 0.07, 0.14, 1800, 0.7, 'bandpass', 2.4); bruit(t + 0.09, 0.04, 0.12, 900, 1) },
    cloche(t) { for (const [f, n, d] of [[2093, 0.32, 1.5], [4186, 0.12, 0.9], [5274, 0.07, 0.6], [6272, 0.05, 0.45]]) note(f, t, d, n); bruit(t, 0.02, 0.12, 5000, 2) },
    roulement(t) { for (let i = 0, x = 0; x < 1.5; i++) { bruit(t + x, 0.05, 0.05 + 0.1 * x / 1.5, 1500 + (i % 2) * 300, 0.9); x += 0.062 - 0.02 * x / 1.5 } note(120, t + 1.55, 0.35, 0.4, 'sine', 0.5); bruit(t + 1.55, 0.3, 0.2, 4200, 0.6) },
    revele(t) { [1047, 1319, 1568, 2093, 2637, 3136].forEach((f, i) => { note(f, t + i * 0.075, 1.3, 0.13); note(f * 2.01, t + i * 0.075, 0.6, 0.04) }); bruit(t, 0.9, 0.05, 7000, 0.5, 'highpass') },
    papier(t) { for (let i = 0; i < 5; i++) bruit(t + i * 0.055 + Math.random() * 0.02, 0.06, 0.09, 3000 + Math.random() * 2500, 0.6) },
    cachet(t) { note(180, t, 0.12, 0.35, 'triangle', 0.5); bruit(t, 0.06, 0.25, 1200, 0.8) },
    oups(t) { note(392, t, 0.22, 0.2, 'triangle', 0.84); note(311, t + 0.24, 0.4, 0.2, 'triangle', 0.8) },
    souffle(t) { bruit(t, 0.7, 0.12, 500, 0.6, 'bandpass', 5) },
  };
  S.reveille = pret;
  S.joue = (nom, retard = 0) => { S.joues.push(nom); if (S.joues.length > 400) S.joues.shift(); if (!S.actif || !SON[nom] || !pret()) return; try { SON[nom](ctx.currentTime + 0.01 + retard) } catch (e) { } };
  return S;
})();
