/* Le juke-box, sans l'affichage : la liste des chansons proposées par les invités, la vraie playlist sur le Spotify de l'hôte, et la lecture.
   Les invités n'ont besoin d'aucun compte : c'est ce PC, connecté une fois (lib/spotify.js), qui cherche, remplit la playlist et la fait jouer.
   - Chacun son tour : la 2e chanson d'un invité passe après la 1re des autres. Les cœurs font remonter une chanson.
   - La playlist Spotify suit la liste : ajouts, retraits et ordre. Ce que l'hôte ajoute ou retire dans Spotify est repris ici.
   - Spotify enchaîne tout seul. Avant la fin de chaque chanson, on vérifie que la suivante est la bonne ; sinon on la lance pile à la fin.
   La liste survit à une page rechargée et à un détour par un autre jeu (localStorage jb_etat).
   - Un seul écran commande Spotify : rien ne part tant que ecran.js n'a pas appelé JUKE.allume() (voir la règle des écrans, dans ecran.js).
   - Un jeu du site prend la musique (blind test, chaises musicales…) : JUKE.prise(…) fige le juke-box, JUKE.prise(null) le fait reprendre où il en était. */
const JUKE=(()=>{
const ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},T=()=>performance.now()/1000;
const REG={joue:1,max:3,cru:1,passe:1,garde:0};try{Object.assign(REG,JSON.parse(ls('jb_reg')||'{}'))}catch(e){}
const DUREEMAX=720,COEUR=1,VERIF=25,SOIREE=14*3600e3,DEPART=12;
/* e : 0 en attente, 1 en cours, 2 jouée. r : tour de passage. co : invités qui ont mis un cœur. jt : heure de passage */
const neuf=()=>({id:null,url:'',nom:'',snap:'',items:[],dist:[],n:1,marche:0,vu:Date.now()});
let actif=false,S=neuf();try{const e=JSON.parse(ls('jb_etat')||'null');if(e&&Array.isArray(e.items)&&Date.now()-e.vu<SOIREE)S={...neuf(),...e}}catch(e){}
const absence=Date.now()-S.vu,garde=()=>{S.vu=Date.now();if(lec&&encours()&&lec.id===encours().id)S.pos=Math.round(pos());ls('jb_etat',JSON.stringify(S))};
const sur=[],dit=(e,d)=>{for(const f of sur)try{f(e,d)}catch(x){console.error(x)}};

/* ---------- l'ordre ---------- */
const attente=()=>S.items.filter(i=>!i.e),encours=()=>S.items.find(i=>i.e===1)||null;let verrou=null;
/* un cœur fait gagner un tour, trois au plus : on aime, mais personne n'attend toute la nuit */
const cle=i=>i.r-Math.min(3,i.co.length)*COEUR;
const suite=()=>attente().sort((a,b)=>(b.k===verrou)-(a.k===verrou)||cle(a)-cle(b)||a.a-b.a);
const ordre=()=>[...S.items.filter(i=>i.e===2).sort((a,b)=>a.jt-b.jt),...S.items.filter(i=>i.e===1),...suite()];
const net=t=>String(t||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s*[([].*?[)\]]|\s+-\s+.*$/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const meme=(i,t)=>i.id===t.id||(net(i.ti)===net(t.ti)&&net(i.ar.split(',')[0])===net(t.ar.split(',')[0]));
/* le tour en cours : un invité qui arrive tard entre dans la ronde, il ne passe pas avant tout le monde */
const tourActuel=()=>{const c=encours()||S.items.filter(i=>i.e===2).sort((a,b)=>b.jt-a.jt)[0];return c?c.r:0};

function ajoute(t,p){const d=S.items.find(i=>i.e!==2&&meme(i,t));
  if(d){if(d.p.id!==p.id&&!d.e&&!d.co.includes(p.id)){d.co.push(p.id);change()}return{err:'double',par:d.p.n}}
  const j=S.items.find(i=>i.e===2&&meme(i,t));if(j&&Date.now()-j.jt<2*3600e3)return{err:'jouee'};
  if(p.id!=='*'&&S.items.filter(i=>!i.e&&i.p.id===p.id).length>=REG.max)return{err:'trop',max:REG.max};
  if(t.d>DUREEMAX)return{err:'long'};if(t.x&&!REG.cru)return{err:'cru'};if(attente().length>=80)return{err:'plein'};
  if(j){S.items.splice(S.items.indexOf(j),1)}
  const mien=S.items.filter(i=>i.p.id===p.id),r=Math.max(tourActuel(),mien.length?Math.max(...mien.map(i=>i.r))+1:0);
  const it={k:S.n++,u:'spotify:track:'+t.id,id:t.id,ti:t.ti,ar:t.ar,im:t.im,mi:t.mi,d:t.d,x:t.x?1:0,p:{id:p.id,n:p.n,c:p.c},a:Date.now(),r,co:[],e:0};
  S.items.push(it);change();dit('ajout',it);if(REG.joue&&!S.marche&&!depart&&!jeu)depart=T()+DEPART;return{ok:1,it,rang:suite().indexOf(it)+1}}
function retire(k,qui){const i=S.items.find(i=>i.k===k&&!i.e&&(qui===undefined||i.p.id===qui));if(i){S.items.splice(S.items.indexOf(i),1);change()}return{ok:1}}
function coeur(k,qui,oui){const i=S.items.find(i=>i.k===k);if(!i)return{ok:1};if(i.p.id===qui)return{err:'sien'};const a=i.co.includes(qui);if(oui&&!a)i.co.push(qui);else if(!oui&&a)i.co.splice(i.co.indexOf(qui),1);else return{ok:1};change();return{ok:1}}
let tS=0;function change(){garde();dit('liste');clearTimeout(tS);if(actif)tS=setTimeout(synchro,1500)}

/* ---------- chercher ---------- */
const hach=u=>(String(u||'').match(/\/image\/([A-Za-z0-9]+)/)||[])[1]||'';
const piste=x=>x&&x.id&&x.name&&x.type!=='episode'?{id:x.id,ti:x.name.slice(0,110),ar:(x.artists||[]).map(a=>a.name).join(', ').slice(0,90),im:hach((x.album?.images||[]).slice().sort((a,b)=>Math.abs((a.width||640)-640)-Math.abs((b.width||640)-640))[0]?.url),
  mi:hach((x.album?.images||[]).slice(-1)[0]?.url),d:Math.round((x.duration_ms||0)/1000),x:x.explicit?1:0}:null;
const connues=new Map(),memoire=new Map();let jetons=12,tJ=T();
const retient=t=>{connues.set(t.id,t);if(connues.size>800)connues.delete(connues.keys().next().value);return t};
/* une douzaine de recherches d'un coup, puis deux par seconde : tout le monde peut chercher en même temps sans fâcher Spotify */
function permis(){const t=T();jetons=Math.min(12,jetons+(t-tJ)*2);tJ=t;if(Date.now()<SPOT.frein||jetons<1)return false;jetons--;return true}
async function cherche(q){q=q.trim().replace(/\s+/g,' ');const l=/(?:open\.spotify\.com\/(?:intl-[a-z-]+\/)?track\/|spotify:track:)([A-Za-z0-9]{22})/.exec(q),c=l?l[1]:q.toLowerCase();if(!q)return{res:[]};
  if(!memoire.has(c)){if(!SPOT.on)return{err:'spotify'};if(!permis())return{err:'vite'};
    const r=await SPOT.api('GET',l?'/tracks/'+l[1]:'/search?type=track&limit=10&q='+encodeURIComponent(q));if(!r)return{err:'spotify'};if(r.status===429)return{err:'vite'};if(!r.ok)return l?{res:[]}:{err:'spotify'};
    const j=await r.json().catch(()=>null),L=[];for(const x of l?[j]:j?.tracks?.items||[]){const t=x&&x.is_playable!==false&&piste(x);if(t&&t.d<=DUREEMAX&&!L.some(y=>meme(y,t)))L.push(retient(t))}
    memoire.set(c,L);if(memoire.size>400)memoire.delete(memoire.keys().next().value)}
  return{res:memoire.get(c).filter(t=>REG.cru||!t.x).slice(0,8).map(t=>{const i=S.items.find(i=>i.id===t.id);return{...t,e:i?i.e===2?2:1:0,par:i?i.p.n:''}})}}
/* le téléphone n'envoie que l'identifiant : titre et pochette viennent toujours de Spotify */
async function propose(id,p){if(!/^[A-Za-z0-9]{22}$/.test(id||''))return{err:'inconnue'};let t=connues.get(id);if(!t){const r=await cherche('spotify:track:'+id);if(r.err)return r;t=connues.get(id)}return t?ajoute(t,p):{err:'inconnue'}}

/* ---------- la playlist sur Spotify ---------- */
let occupe=false,encore=false,souci='';
const dateFr=()=>new Date().toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
const ecritPl=(m,ch,corps)=>SPOT.api(m,'/playlists/'+S.id+ch,corps);
async function snap(r){const j=r&&r.ok?await r.json().catch(()=>null):null;if(j?.snapshot_id)S.snap=j.snapshot_id;return !!(r&&r.ok)}
async function cree(){const r=await SPOT.api('POST','/me/playlists',{name:S.nom||'Juke-box du '+dateFr(),public:!!REG.garde,description:'Les chansons choisies par les invités, dans l’ordre du juke-box Geogame.'});
  if(!r||!r.ok){souci=r&&r.status===403?'refus':r&&r.status===429?'':'reseau';return false}const j=await r.json();S.id=j.id;S.nom=j.name||S.nom;S.url=j.external_urls?.spotify||'https://open.spotify.com/playlist/'+j.id;S.snap=j.snapshot_id||'';S.dist=[];garde();dit('playlist');return true}
/* rapproche la playlist de la liste, par petites retouches (jamais de remplacement complet : la lecture en cours n'est pas dérangée) */
async function synchro(){if(!actif)return;if(occupe){encore=true;return}if(!SPOT.peut('playlist-modify-private')||Date.now()<SPOT.frein){if(SPOT.on&&Date.now()<SPOT.frein)setTimeout(synchro,SPOT.frein-Date.now()+500);return}
  occupe=true;try{do{encore=false;
    if(!S.id){if(!S.items.length||!await cree())break}
    const veut=ordre().map(i=>i.u),D=S.dist,trop=D.filter(u=>!veut.includes(u));let ok=true;
    if(trop.length){ok=await snap(await ecritPl('DELETE','/items',{items:trop.slice(0,100).map(uri=>({uri}))}));if(ok)S.dist=D.filter(u=>!trop.includes(u));else if(await perdue()){encore=true;continue}else break}
    const la=veut.filter(u=>S.dist.includes(u)),manque=veut.filter(u=>!S.dist.includes(u));
    if(manque.length){/* d'un bloc à la fin ; les places se règlent ensuite */ok=await snap(await ecritPl('POST','/items',{uris:manque.slice(0,100)}));if(ok)S.dist.push(...manque.slice(0,100));else if(await perdue()){encore=true;continue}else break;if(manque.length>100)encore=true}
    let n=0;for(let i=0;i<veut.length&&ok;i++){if(S.dist[i]===veut[i])continue;const j=S.dist.indexOf(veut[i],i);if(j<0)break;if(++n>12){encore=true;break}
      ok=await snap(await ecritPl('PUT','/items',{range_start:j,insert_before:i,range_length:1}));if(ok)S.dist.splice(i,0,...S.dist.splice(j,1))}
    souci=ok?'':'reseau';garde();if(!ok)break}while(encore)}catch(e){console.warn(e)}finally{occupe=false}
  if(encore||souci==='reseau'){encore=false;setTimeout(synchro,souci?15000:1200)}dit('playlist')}
/* playlist supprimée dans Spotify : on en refait une avec les chansons qui restent */
async function perdue(){const r=await SPOT.api('GET','/playlists/'+S.id+'?fields=id,snapshot_id');if(r&&r.status===404){SPOT.etat='ok';S.id=null;S.dist=[];return true}if(r&&r.ok)await relit(true);return false}
/* l'hôte a touché à la playlist depuis Spotify : on reprend ses ajouts et ses retraits */
async function relit(force){if(!actif||!S.id||(occupe&&!force)||!SPOT.on||Date.now()<SPOT.frein)return;const a=await SPOT.api('GET','/playlists/'+S.id+'?fields=snapshot_id,name');if(!a)return;if(a.status===404){SPOT.etat='ok';S.id=null;S.dist=[];garde();return synchro()}if(!a.ok)return;
  const j=await a.json().catch(()=>null);if(!j||(j.snapshot_id===S.snap&&!force))return;if(j.name)S.nom=j.name;const L=[];
  for(let o=0;o<1000;o+=50){const r=await SPOT.api('GET','/playlists/'+S.id+'/items?limit=50&offset='+o);if(!r||!r.ok)return;const p=await r.json().catch(()=>null);if(!p)return;L.push(...(p.items||[]).map(x=>x&&(x.item||x.track)).filter(x=>x&&x.uri));if(!p.next)break}
  const U=L.map(x=>x.uri),avant=S.dist;S.dist=U.slice();S.snap=j.snapshot_id;
  for(const i of S.items.slice())if(avant.includes(i.u)&&!U.includes(i.u)&&i.e!==1)S.items.splice(S.items.indexOf(i),1);
  for(const x of L)if(!S.items.some(i=>i.u===x.uri)){const t=piste(x);if(t){const r=ajoute(retient(t),{id:'*',n:'L’hôte',c:0});if(r.err){/* doublon : on le laisse hors de la playlist */}}}
  change()}
async function partage(){if(S.id)await ecritPl('PUT','',{public:!!REG.garde})}
async function nomme(n){n=n.trim().slice(0,90);if(!n)return;S.nom=n;garde();if(S.id)await ecritPl('PUT','',{name:n})}

/* ---------- la lecture ---------- */
let jeu=null,gel=null,sourd=false,lec=null,tRegard=0,regardeEnCours=false,depart=0,verifie=null,force=false,lance_=false,panne='',tEssai=0,fin=0,passeurs=new Set(),dernierPlan=0;
const pos=()=>lec?Math.min(lec.d,lec.p+(lec.joue?T()-lec.t:0)):0,reste=()=>lec?lec.d-pos():0;
const trouve=x=>S.items.find(i=>i.id===x.id)||S.items.find(i=>i.e!==2&&meme(i,x))||S.items.find(i=>meme(i,x));
async function regarde(){if(regardeEnCours||!SPOT.on||Date.now()<SPOT.frein)return;regardeEnCours=true;tRegard=T();
  try{const t0=T(),r=await SPOT.api('GET','/me/player');if(!r)return;if(r.status===204){if(lec&&reste()<8)fin=T();lec=null;dit('lecture');return}if(!r.ok)return;
    const j=await r.json().catch(()=>null),x=piste(j&&j.item),av=lec;if(!x){lec=null;dit('lecture');return}
    /* la chanson s'est arrêtée au bout (pas de lecture automatique) : ce n'est pas une pause voulue */
    if(av&&av.joue&&!j.is_playing&&(av.d-(av.p+T()-av.t)<9||av.id!==x.id))fin=T();if(j.is_playing)fin=0;
    lec={...x,p:(j.progress_ms||0)/1000,t:(t0+T())/2,joue:!!j.is_playing,ctx:j.context&&j.context.uri||'',app:j.device&&j.device.name||'',aid:j.device&&j.device.id||'',vol:j.device&&j.device.supports_volume!==false?j.device.volume_percent??-1:-1};if(lec.joue)panne='';
    if(!(jeu&&jeu.s)&&!sourd)suivre();dit('lecture')}finally{regardeEnCours=false}}
/* la chanson entendue devient la chanson en cours */
function suivre(){if(!lec||!actif)return;const i=trouve(lec),c=encours();if(!lec.joue&&i!==c)return;
  if(i===c){return}
  if(c){c.e=2;c.jt=c.jt||Date.now()}
  /* de retour sur la page après d'autres jeux : ce qui précède dans la playlist a été joué pendant l'absence */
  if(i&&i.e===0&&absence>60e3&&!S.repris&&S.id&&lec.ctx.endsWith(S.id))for(const a of suite())if(a===i)break;else if(S.dist.indexOf(a.u)<S.dist.indexOf(i.u)){a.e=2;a.jt=Date.now()-1000+a.k%900}
  S.repris=1;
  if(i&&i.e!==2){i.e=1;i.jt=Date.now();if(S.id&&lec.ctx.endsWith(S.id))S.marche=1}
  passeurs.clear();verrou=null;verifie=null;force=false;change();dit('morceau',i||null)}
const corpsDe=i=>S.id&&S.dist.includes(i.u)&&SPOT.peut('playlist-modify-private')?{context_uri:'spotify:playlist:'+S.id,offset:{uri:i.u},position_ms:0}:{uris:[i.u,...suite().filter(x=>x!==i).slice(0,39).map(x=>x.u)],position_ms:0};
/* lance une chanson de la playlist ; s'il le faut, réveille l'application Spotify ouverte quelque part */
async function lance(i,de=0){if(lance_||!i||!SPOT.on||!actif||jeu)return;lance_=true;verrou=i.k;tEssai=T();
  try{if(!S.dist.includes(i.u)||S.dist.indexOf(i.u)!==ordre().indexOf(i))await Promise.race([synchro(),new Promise(f=>setTimeout(f,6000))]);
    const la=await SPOT.vise(lec&&lec.aid);let q=la?'?device_id='+encodeURIComponent(la):'',r=null;for(let n=0;n<3;n++){r=await SPOT.api('PUT','/me/player/play'+q,{...n<2?corpsDe(i):{uris:[i.u]},position_ms:Math.round(de*1000)});if(!r)break;if(r.ok)break;const e=await r.json().catch(()=>null);
      if(r.status===404&&!q){const id=await SPOT.appareil();if(!id){panne='aucun';break}q='?device_id='+encodeURIComponent(id)}else if(r.status===403&&SPOT.etat==='premium'){panne='premium';break}else if(r.status===429){break}else{console.warn('lecture',r.status,e);await new Promise(f=>setTimeout(f,1200))}}
    if(r&&r.ok){panne='';fin=0;depart=0;S.marche=1;garde();lec={...i,p:de,t:T(),joue:true,ctx:S.id?'spotify:playlist:'+S.id:'',app:lec?lec.app:'',aid:la||(lec?lec.aid:''),vol:lec?lec.vol:-1};suivre();dit('lecture');
      /* la playlist doit se jouer dans l'ordre */
      await SPOT.api('PUT','/me/player/shuffle?state=false');await SPOT.api('PUT','/me/player/repeat?state=off');setTimeout(regarde,1500)}
    else{if(!panne)panne=SPOT.etat==='reseau'?'reseau':Date.now()<SPOT.frein?'trop':'autre';verrou=null;if(REG.joue&&!S.marche)depart=T()+8;dit('lecture')}}
  finally{lance_=false}}
/* avant la fin : la suivante est-elle la bonne ? */
async function controle(n){verifie=lec.id;verrou=n.k;await synchro();const f=await SPOT.file(),x=f[0];if(!lec||verifie!==lec.id)return;const s=suite()[0];force=!(s&&x&&(x.id===s.id||net(x.nom)===net(s.ti)))}
function passer(){if(!actif||jeu)return;const n=suite()[0];if(n)return lance(n);if(SPOT.on)SPOT.api('POST','/me/player/next').then(()=>setTimeout(regarde,900))}
function demarre(){if(!actif||jeu)return;depart=0;const c=encours(),n=suite()[0];if(lec&&!lec.joue&&c&&trouve(lec)===c)return reprend();if(n)lance(n)}
async function reprend(){fin=0;await SPOT.joue();setTimeout(regarde,800)}
async function pause(){if(!actif||jeu)return;depart=0;if(lec){lec.p=pos();lec.t=T();lec.joue=false}dit('lecture');await SPOT.pause();setTimeout(regarde,800)}
/* le volume de l'appareil qui joue (certaines enceintes le refusent : lec.vol vaut alors -1) */
let tV=0;function volume(v){v=Math.max(0,Math.min(100,Math.round(v)));if(lec)lec.vol=v;clearTimeout(tV);tV=setTimeout(()=>SPOT.api('PUT','/me/player/volume?volume_percent='+v),180)}
/* où sort le son : l'appareil choisi est retenu, et la musique en cours y passe tout de suite */
async function son(d){REG.son=d?{id:d.id,nom:d.nom}:null;ls('jb_reg',JSON.stringify(REG));SPOT.prefere=REG.son;if(!d||!actif||jeu||!lec)return true;const r=await SPOT.api('PUT','/me/player',{device_ids:[d.id],play:!!lec.joue});setTimeout(regarde,1200);return !!(r&&r.ok)}
SPOT.prefere=REG.son||null;
/* un jeu du site se sert de la même musique. o = {a : nom du jeu, s : il change de chanson ou il faut cacher les titres} ; null = il a fini */
function prise(o){if(!actif)return;if(o){if(!jeu){gel={k:encours()?.k,p:pos(),joue:!!(lec&&lec.joue)||!!depart};depart=0;passeurs.clear()}else if(o.s&&!jeu.s&&lec)gel.p=pos();const neuf=!jeu||jeu.a!==o.a||!jeu.s!==!o.s;jeu={a:o.a,s:o.s||jeu&&jeu.s?1:0};if(neuf)dit('jeu')}
  else if(jeu){const g=gel,s=jeu.s;jeu=null;gel=null;dit('jeu');retour(g,s)}}
async function retour(g,s){const i=S.items.find(i=>i.k===g.k&&i.e===1);
  /* le jeu a sauté de chanson en chanson : on n'écoute pas ce qu'il a laissé, on relance la nôtre où elle en était */
  if(i&&s&&g.joue&&REG.joue){sourd=true;try{await lance(i,g.p)}finally{sourd=false}return}
  await regarde();if(jeu||!REG.joue||!g.joue)return;
  if(i&&(!lec||trouve(lec)!==i&&!(lec.joue&&S.id&&lec.ctx.endsWith(S.id))))return lance(i,g.p);if(i&&lec&&!lec.joue)return reprend();if(!encours()||!lec||!lec.joue){const n=suite()[0];if(n)lance(n)}}
/* un invité veut changer de chanson : la moitié des présents suffit, et celui qui l'a proposée décide seul */
const besoin=n=>Math.max(n<2?1:2,Math.ceil(n/2));
function veutPasser(id,presents){const c=encours();if(jeu)return{err:'jeu'};if(!REG.passe)return{err:'non'};if(!lec||!lec.joue)return{ok:1};if(pos()<5)return{err:'tot'};if(passeurs.has(id))passeurs.delete(id);else passeurs.add(id);if(passeurs.has(id)&&(c&&c.p.id===id||passeurs.size>=besoin(presents))){passeurs.clear();dit('passe',c);passer()}return{ok:1}}

function tick(){if(!SPOT.on||!actif)return;const n=suite()[0],r=reste(),t=T();
  if(t-tRegard>(lec&&lec.joue?r<7?1.6:5:6))regarde();
  if(!REG.joue||jeu)return;
  if(depart&&t>=depart){if(n)lance(n);else depart=0;if(depart)depart=t+10;return}
  if(!S.marche||lance_)return;
  if(n&&lec&&lec.joue){if(r<Math.min(VERIF,lec.d*.4)&&verifie!==lec.id)controle(n);if(force&&r<1.1&&t-tEssai>4)lance(n)}
  /* tout s'est arrêté au bout de la liste, et une chanson attend */
  else if(n&&(fin||!lec||(!lec.joue&&!encours()))&&t-tEssai>(panne?12:3))lance(n)}
setInterval(tick,250);setInterval(()=>{if(S.id&&!lance_)relit()},45e3);setInterval(()=>{if(actif)garde()},30e3);
addEventListener('pagehide',()=>{if(actif)garde()});
/* la page qui jouait elle-même la musique vient d'être rechargée : on reprend la chanson là où elle en était */
function reprise(){const c=encours();if(actif&&!jeu&&REG.joue&&c&&S.marche&&absence<180e3&&!(lec&&lec.joue))lance(c,Math.max(0,(S.pos||0)-2))}
/* cet écran prend les commandes de Spotify */
function allume(){if(actif)return;actif=true;if(!SPOT.on)return;regarde();if(S.items.length)setTimeout(synchro,3000);if(REG.joue&&!S.marche&&suite().length)depart=T()+DEPART}
function neuve(){S=neuf();lec=lec&&{...lec};verrou=null;depart=0;passeurs.clear();garde();dit('liste');dit('playlist')}
return{REG,allume,prise,pause,volume,son,reprise,get actif(){return actif},get jeu(){return jeu},regle(k,v){REG[k]=v;ls('jb_reg',JSON.stringify(REG));if(k==='garde')partage();if(k==='joue'&&!v)depart=0;if(k==='joue'&&v&&suite().length&&!S.marche)depart=T()+DEPART;dit('liste')},
  sur:f=>sur.push(f),get S(){return S},suite,encours,ordre,cherche,propose,ajoute,retire,coeur,passer,demarre,reprend,veutPasser,besoin,passeurs:()=>passeurs,neuve,nomme,synchro,relit,regarde,
  get lec(){return lec},pos,reste,get depart(){return depart},get panne(){return panne},get souci(){return souci},get droits(){return SPOT.peut('playlist-modify-private')},get force(){return force},get verifie(){return verifie},
  /* ce que l'on montre : connexion, vide, depart, joue, pause, autre (Spotify joue une musique qui ne vient pas d'ici) */
  get ph(){if(!SPOT.on)return'connexion';if(jeu)return'jeu';const c=encours();if(lec&&lec.joue)return c&&trouve(lec)===c?'joue':'autre';if(depart)return'depart';if(lec&&!lec.joue&&c&&!fin)return'pause';return suite().length?'depart':'vide'}}
})();
