/* Geogame : garde une copie des pages déjà ouvertes, pour que l'application s'ouvre même si la connexion flanche.
   Le réseau passe toujours en premier (les mises à jour arrivent toutes seules) ; la copie ne sert qu'en secours.
   Seuls les fichiers du site sont concernés : Spotify, YouTube et les relais des téléphones ne passent pas par ici. */
const CACHE='geogame-1',BASE=['menu.html','demarrer/','demarrer/demarrer.js','manifest.webmanifest','icones/geogame-192.png','icones/geogame-512.png','lib/image-sol.js','lib/app.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE)).catch(()=>{}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(L=>Promise.all(L.filter(k=>k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{const r=e.request;if(r.method!=='GET'||r.headers.has('range'))return;
  const u=new URL(r.url);if(u.origin!==location.origin)return;
  /* une page ouverte avec ?jeu=… ou #CODE est rangée une seule fois, sous son adresse nue */
  const cle=r.mode==='navigate'?u.origin+u.pathname:r;
  e.respondWith(fetch(r).then(rep=>{if(rep.ok&&rep.type==='basic'){const copie=rep.clone();caches.open(CACHE).then(c=>c.put(cle,copie)).catch(()=>{})}return rep})
    .catch(()=>caches.match(cle).then(x=>x||Response.error())))});
