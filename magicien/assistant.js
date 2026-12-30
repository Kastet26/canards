/* Le magicien de poche : la liaison avec le téléphone de l'assistant (a.html), par les relais publics du site.
   Rien n'est branché tant qu'aucune clé n'a été créée dans les coulisses : sans assistant, la page ne parle à personne.
   La clé (14 caractères tirés au hasard) reste dans cette tablette et dans le lien du téléphone ; elle sert de nom de salon.
   Le téléphone envoie {a:'carte',c:0…51} {a:'lance'} {a:'cloche'} {a:'repos'} {a:'tour',t:nom} {a:'salut'} ; la tablette répond par son état. */
const ASSISTANT = (() => {
  'use strict';
  const RELAIS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt', 'wss://test.mosquitto.org:8081/mqtt'], SUJET = 'jeuxausol-magicien-v1/';
  const Q = new URLSearchParams(location.search), liens = [];
  let cle = ''; try { cle = localStorage.getItem('mag_cle') || '' } catch (e) { }
  let vus = new Set();
  const A = { surOrdre: null, surLien: null, etat: { e: 'repos' }, relies: 0 };
  const relais = () => Q.get('relais') ? [Q.get('relais')] : RELAIS;
  const charge = src => new Promise((ok, non) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = non; document.head.append(s) });
  const compte = () => { A.relies = liens.filter(c => c.connected).length; A.surLien && A.surLien(A.relies) };
  async function branche() {
    if (!cle || liens.length) return;
    try { if (!window.mqtt) await charge('../lib/mqtt.min.js') } catch (e) { return }
    for (const url of relais()) {
      const c = mqtt.connect(url, { clientId: 'mg' + Math.random().toString(36).slice(2, 10), clean: true, connectTimeout: 7000, reconnectPeriod: 3000, keepalive: 25 });
      c.on('connect', () => { c.subscribe(SUJET + cle + '/t', { qos: 0 }); compte(); publie() }); c.on('close', compte); c.on('error', () => { });
      c.on('message', (t, p) => {
        let m; try { m = JSON.parse(p.toString()) } catch (e) { return } if (!m || typeof m !== 'object') return;
        if (m.n) { if (vus.has(m.n)) return; vus.add(m.n); if (vus.size > 300) vus = new Set([...vus].slice(-100)) }
        A.surOrdre && A.surOrdre(m);
      });
      liens.push(c);
    }
  }
  function coupe() { for (const c of liens.splice(0)) try { c.end(true) } catch (e) { } compte() }
  function publie() { if (!cle) return; const p = JSON.stringify(A.etat); for (const c of liens) if (c.connected) c.publish(SUJET + cle + '/p', p, { qos: 0 }) }
  A.dit = e => { A.etat = Object.assign({ h: Date.now() }, e); publie() };
  A.redit = publie;
  A.cle = () => cle;
  A.nouvelle = () => { const L = 'abcdefghjkmnpqrstuvwxyz23456789'; cle = [...crypto.getRandomValues(new Uint8Array(14))].map(v => L[v % L.length]).join(''); try { localStorage.setItem('mag_cle', cle) } catch (e) { } coupe(); branche(); return cle };
  A.lien = () => { const u = new URL('a.html', location.href); u.search = Q.get('relais') ? '?relais=' + encodeURIComponent(Q.get('relais')) : ''; u.hash = cle; return u.href };
  A.branche = branche; A.charge = charge;
  if (cle) branche();
  return A;
})();
