/* Karaoké : l'écran projeté au sol, ou au mur et sur une télé (MUR : plus de rappel retourné, la vidéo prend la place). Les invités ajoutent leurs chansons YouTube avec leur téléphone ; l'écran annonce le chanteur,
   lance la vidéo, recueille le vote du public et donne un gage au moins applaudi. Tout tourne seul, sans personne à l'ordinateur.
   La file, les notes et les réglages survivent à une page rechargée (localStorage). */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0],TAU=Math.PI*2,now=()=>performance.now()/1000;
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('kr_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('kr_code',code)}
const REG={vote:1,serie:3,orig:1};try{Object.assign(REG,JSON.parse(ls('kr_reg')||'{}'))}catch(e){}
/* le tri des versions, gardé d'une soirée à l'autre : chaînes préférées (proposées en premier), chaînes écartées (jamais proposées),
   vidéos écartées par « Mauvaise version » (avec leur chaîne), calage des paroles déjà réglé pour une vidéo */
const TRI={pref:['KaraFun','Sing King','Stingray Karaoke'],ecart:[],bannies:{},cal:{}};try{Object.assign(TRI,JSON.parse(ls('kr_tri')||'{}'))}catch(e){}
const gardeTri=()=>ls('kr_tri',JSON.stringify(TRI)),norme=t=>String(t||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim(),parmi=(L,ch)=>{const c=norme(ch);return L.some(x=>norme(x)&&c.includes(norme(x)))},bannie=v=>Object.hasOwn(TRI.bannies,v);
/* l'ordre de YouTube est gardé, en trois paquets : les chaînes préférées (ou, en version originale, les vidéos officielles), les autres,
   puis les chaînes dont l'hôte a déjà écarté deux vidéos. On en propose six. */
function trie(L,orig){const mal={};for(const v in TRI.bannies){const c=norme(TRI.bannies[v]);if(c)mal[c]=(mal[c]||0)+1}
  const rang=x=>(mal[norme(x.ch)]||0)>=2?2:(orig?x.of:parmi(TRI.pref,x.ch))?0:1;
  return L.filter(x=>!bannie(x.v)&&!S.refus.includes(x.v)&&!parmi(TRI.ecart,x.ch)).map((x,i)=>({v:x.v,ti:x.ti,ch:x.ch,s:x.s,p:rang(x)?0:1,r:rang(x),i})).sort((a,b)=>a.r-b.r||a.i-b.i).slice(0,6).map(({r,i,...x})=>x)}
const PARPERS=3,FILEMAX=30,DUREEMAX=600,ANNONCE=24,VOTE=20,DEPART=15;
const lecture=t=>clamp(3.5+String(t).split(/\s+/).length*.55,6,22);

/* ---------- la soirée : file d'attente, passages, notes ---------- */
/* une chanson : {sid, id (téléphone), n, c, duo, v (vidéo), ti (titre), arr (heure d'arrivée), q (ce que l'invité a cherché), o (1 : version originale), s (durée), cha (chaîne)} */
let S={file:[],pass:{},notes:[],serie:[],refus:[],sid:1};
try{const e=JSON.parse(ls('kr_etat')||'null');if(e&&Date.now()-e.t<10*3600e3&&Array.isArray(e.S.file))S={...S,...e.S}}catch(e){}
const garde=()=>ls('kr_etat',JSON.stringify({t:Date.now(),S}));
/* chacun son tour : la 2e chanson d'un invité passe après la 1re des autres, et ceux qui ont peu chanté passent devant */
function ordonne(){const rang={};S.file.sort((a,b)=>a.arr-b.arr);for(const s of S.file){rang[s.id]=(rang[s.id]||0)+1;s.tour=(S.pass[s.id]||0)+rang[s.id]}S.file.sort((a,b)=>a.tour-b.tour||a.arr-b.arr)}
const J=new Map();let ph='attente',t0=now(),depart=0,ch=null,votes=new Map(),note=null,gage=null,cause='',chantDepuis=0,bloque=false,relaisOk=-1,reacs=0,pretA=0;
const nettoie=(n,l,d='')=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,l)||d;
const noms=s=>s.duo?s.n+' et '+s.duo:s.n,court=(t,n)=>t.length>n?t.slice(0,n-1).trimEnd()+'…':t;
/* les titres YouTube sont longs : on retire les mentions entre parenthèses et les « karaoké », sauf s'il ne reste rien */
const titre=t=>{const q=t.replace(/[([][^)\]]*[)\]]/g,' ').replace(/\b(official|version|lyrics?|paroles?|instrumental|hd|4k)\b/gi,' ').replace(/karaok[eé]/gi,' ').replace(/\s+/g,' ').replace(/^[\s|:*•-]+|[\s|:*•-]+$/g,'').replace(/\s[|•*-]\s*(?=[|•*-])/g,' ').trim();return q.length>2?q:t};

/* ---------- téléphones ---------- */
const clients=[];
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/a/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk))relaisOk=i})))}
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+suj,s,{qos:0})};
const presents=()=>[...J.values()].filter(p=>now()-p.vu<12),votants=()=>presents().filter(p=>!ch||p.id!==ch.id);
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id);
  if(!p){if(J.size>=80)return;p={id:m.id,fait:new Map()};J.set(m.id,p);SON.bip()}
  p.vu=now();p.n=nettoie(m.n,12,'Invité');p.c=clamp(m.c|0,0,COULEURS.length-1);
  if(t.includes('/a/')&&typeof m.k==='string'&&m.k.length<20)commande(p,m)}
/* un téléphone répète sa demande tant qu'il n'a pas de réponse : on n'agit qu'une fois, mais on répond à chaque fois */
async function commande(p,m){if(p.fait.has(m.k)){const r=p.fait.get(m.k);if(r)publie('/r/'+p.id,r);return}
  p.fait.set(m.k,null);if(p.fait.size>60)p.fait.delete(p.fait.keys().next().value);
  const r={k:m.k,...await(ACTIONS[m.t]?ACTIONS[m.t](p,m):{err:'inconnu'})};p.fait.set(m.k,r);publie('/r/'+p.id,r);diffuse(true)}
const ACTIONS={
  async cherche(p,m){if(!YTB.cherchable)return{err:'cle'};const q=nettoie(m.q,60),o=m.o&&REG.orig?1:0;if(!q)return{res:[]};try{return{res:trie(await YTB.cherche(q,o),o)}}catch(e){return{err:e.message}}},
  ajoute(p,m){if(!/^[\w-]{11}$/.test(m.v||''))return{err:'lien'};if(S.refus.includes(m.v))return{err:'refus'};if(bannie(m.v))return{err:'bannie'};
    if(S.file.some(s=>s.v===m.v)||ch&&ch.v===m.v&&ph!=='refus')return{err:'double'};if(S.file.filter(s=>s.id===p.id).length>=PARPERS)return{err:'trop'};if(S.file.length>=FILEMAX)return{err:'plein'};
    /* une chanson refusée par YouTube laisse sa place à la suivante du même invité */
    const arr=p.arr0||Date.now();p.arr0=0;S.file.push({sid:S.sid++,id:p.id,n:p.n,c:p.c,duo:nettoie(m.duo,12),v:m.v,ti:nettoie(m.ti,90,'Chanson surprise'),arr,q:nettoie(m.q,60),o:m.o?1:0,s:clamp(+m.s||0,0,DUREEMAX),cha:nettoie(m.ch,40)});ordonne();garde();SON.ajout();
    if(ph==='attente'&&!depart)depart=now()+DEPART;return{ok:1}},
  retire(p,m){const i=S.file.findIndex(s=>s.sid===m.sid&&s.id===p.id);if(i>=0){S.file.splice(i,1);ordonne();garde()}return{ok:1}},
  pret(p){if(ph==='annonce'&&ch.id===p.id&&!pretA){pretA=now();t0=Math.min(t0,now()-(ANNONCE-5))}return{ok:1}},
  /* « pas maintenant » : la chanson repart en fin de file */
  tard(p){if(ph==='annonce'&&ch.id===p.id){ch.arr=Date.now();S.file.push(ch);S.pass[p.id]=(S.pass[p.id]||0)+1;ordonne();ch=null;garde();suivante()}return{ok:1}},
  fini(p){if(ph==='chant'&&ch.id===p.id)finChant();return{ok:1}},
  vote(p,m){if(ph==='vote'&&m.sid===ch.sid&&p.id!==ch.id&&m.v>=1&&m.v<=5){if(!votes.has(p.id))SON.tic();votes.set(p.id,m.v|0)}return{ok:1}},
  reac(p,m){if(ph!=='attente'&&Array.isArray(m.e))for(const i of m.e.slice(0,12))if(REACS[i]&&vols.length<90){reacs++;vols.push({e:REACS[i],c:COULEURS[p.c][1],cote:Math.random()<.5?0:1,x:rnd(.22,.78),t:now()+rnd(0,.35),d:rnd(3.2,4.6),o:rnd(0,6),z:rnd(.85,1.25)})}return{ok:1}}};
let derDiff=0;
function reste(){const T=now()-t0;return ph==='annonce'?ANNONCE-T:ph==='vote'?VOTE-T:ph==='attente'?depart?depart-now():0:0}
function diffuse(force){const T=now();if(!force&&T-derDiff<1)return;derDiff=T;
  publie('/e',{ph,t:+Math.max(0,reste()).toFixed(1),cle:YTB.cherchable,og:REG.orig?1:0,vt:REG.vote,ch:ch&&{sid:ch.sid,id:ch.id,n:ch.n,c:ch.c,duo:ch.duo,ti:court(titre(ch.ti),60),o:ch.o?1:0},pr:!!pretA,re:reacs,ca:ph==='refus'?cause:'',
    no:ph==='resultat'&&T-t0>SUSP?note:null,ga:ph==='gage'?[gage.id,gage.n,...gage.g]:null,file:S.file.map(s=>[s.sid,s.id,s.n,s.c,court(titre(s.ti),46),s.duo,s.o?1:0])})}

/* ---------- déroulé ---------- */
const SUSP=2.6;
let spotEn=false;/* si la playlist Spotify du site joue, on la coupe pendant les chansons et on la rend quand la file est vide */
async function silence(){try{if(!spotEn&&SPOT.on){const m=await SPOT.morceau();if(m&&m.joue){spotEn=true;SPOT.voulu=true;SPOT.veut(false)}}}catch(e){}}
function rends(){if(spotEn){spotEn=false;SPOT.libre()}}
function phase(n){ph=n;t0=now();$('video').classList.toggle('on',n==='chant');$('suite').hidden=n==='attente';place();boutons();diffuse(true)}
function suivante(){note=null;pretA=0;votes.clear();reacs=0;ordonne();ch=S.file.shift()||null;depart=0;garde();
  info=null;P=null;if(!ch){phase('attente');rends();return}silence();SON.gong();chargeParoles();phase('annonce')}
function chante(){S.pass[ch.id]=(S.pass[ch.id]||0)+1;garde();chantDepuis=0;bloque=false;vols=[];phase('chant');YTB.lance(ch.v)}
function finChant(){if(ph!=='chant')return;YTB.stop();SON.bravo();if(REG.vote&&votants().length)phase('vote');else{note=null;S.notes.push({id:ch.id,n:noms(ch),c:ch.c,ti:titre(ch.ti),no:null});garde();phase('resultat')}}
function finVote(){const L=[...votes.values()];note=L.length?Math.round(L.reduce((a,b)=>a+b,0)/L.length*20):null;const r={id:ch.id,n:noms(ch),c:ch.c,ti:titre(ch.ti),no:note};S.notes.push(r);if(note!==null)S.serie.push(r);garde();if(note!==null)SON.roulement(SUSP);phase('resultat')}
/* le moins applaudi de la série : la moyenne de chacun ; pas de gage si tout le monde est à égalité ou s'il n'y a qu'un chanteur */
function perdant(){const P={};for(const r of S.serie)(P[r.id]=P[r.id]||{...r,L:[]}).L.push(r.no);const L=Object.values(P).map(p=>({...p,m:p.L.reduce((a,b)=>a+b,0)/p.L.length})).sort((a,b)=>a.m-b.m);
  if(L.length<2||L[0].m===L[L.length-1].m)return null;return hasard(L.filter(p=>p.m===L[0].m))}
let paquet=[];const tireGage=()=>{if(!paquet.length)paquet=[...GAGES].sort(()=>Math.random()-.5);return paquet.pop()};
function apresResultat(){if(REG.serie&&REG.vote&&S.serie.length>=REG.serie){const p=perdant();S.serie=[];garde();if(p){gage={...p,g:tireGage()};SON.trombone();return phase('gage')}}suivante()}
/* ---------- version originale : les paroles, à côté de la vidéo ---------- */
/* P : {C (versions trouvées), L (lignes [instant, texte] retenues), exact, flou, off (décalage réglé par l'hôte, en secondes)} */
let P=null,info=null;
async function chargeParoles(){const c=ch,v=c&&c.v;P=null;if(!c||!c.o)return;let C=[];try{C=await PAROLES.cherche(c.ti,c.q,c.cha)}catch(e){console.warn('paroles',e)}if(ch!==c||c.v!==v)return;P={C,L:null};poseParoles()}
/* le choix attend la durée de la vidéo (connue par la recherche, sinon par le lecteur une fois lancé) */
function poseParoles(){if(!P||P.L||!P.C.length||!ch)return;const d=ch.s||YTB.duree();if(!d&&!(ph==='chant'&&chantDepuis&&now()-chantDepuis>4))return;
  const r=PAROLES.choisit(P.C,d);if(!r){P.C=[];return}Object.assign(P,r,{off:+TRI.cal[ch.v]||0});place();boutons()}
const aParoles=()=>ph==='chant'&&!!(P&&P.L);
function decale(d){if(!aParoles())return;P.off=clamp(Math.round((P.off+d)*2)/2,-240,240);TRI.cal[ch.v]=P.off;gardeTri();info={t:now(),x:'Paroles '+(d<0?'plus tôt':'plus tard')}}
/* « 1re phrase maintenant » : l'hôte appuie quand le chanteur doit attaquer la première phrase */
function cale(){if(!aParoles())return;const l=P.L.find(x=>x[1]);if(!l)return;P.off=Math.round((YTB.temps()-l[0])*2)/2;TRI.cal[ch.v]=P.off;gardeTri();info={t:now(),x:'Paroles calées'}}

/* ---------- « Mauvaise version » : l'hôte écarte la vidéo en cours, pour ce soir et les prochaines soirées ---------- */
let enEchange=false;
async function mauvaise(){if(enEchange||!ch||ph!=='annonce'&&ph!=='chant')return;const c=ch,v=c.v;TRI.bannies[v]=c.cha||'';gardeTri();let n=null;
  /* avec la clé de recherche, une autre version est prise aussitôt (la suivante du tri) ; sinon le chanteur en choisit une et garde sa place */
  if(YTB.cherchable){enEchange=true;try{n=trie(await YTB.cherche(c.q||titre(c.ti),c.o),c.o).find(x=>x.v!==v&&!S.file.some(f=>f.v===x.v))}catch(e){}enEchange=false}
  if(ch!==c||c.v!==v||ph!=='annonce'&&ph!=='chant')return;
  if(!n){if(ph==='chant'){YTB.stop();S.pass[c.id]=Math.max(0,(S.pass[c.id]||1)-1)}const p=J.get(c.id);if(p)p.arr0=c.arr;cause='version';garde();SON.trombone();return phase('refus')}
  Object.assign(c,{v:n.v,ti:n.ti,cha:n.ch,s:n.s});garde();info={t:now(),x:'Autre version : '+n.ch};SON.ajout();chargeParoles();
  if(ph==='chant'){chantDepuis=0;bloque=false;t0=now();place();YTB.lance(c.v)}else t0=Math.max(t0,now()-(ANNONCE-8));boutons();diffuse(true)}
/* pourquoi les invités doivent coller un lien : dit en clair sur l'écran, hors de la chanson (rien ne se pose sur la vidéo) */
function avisCle(){const pq=!YTB.cle?'Pas de clé YouTube sur cet écran : les invités doivent coller un lien.':!YTB.cherchable?'Recherches YouTube du jour épuisées : les invités collent un lien.':YTB.panne==='cle'?'Clé YouTube refusée par Google : les invités doivent coller un lien.':'';
  $('avisCle').textContent=pq&&pq+' Ouvrir les réglages';$('avisCle').hidden=!pq||ph!=='attente'||!$('panneau').hidden}
function boutons(){avisCle();const par=aParoles();$('mauvaise').hidden=ph!=='annonce'&&ph!=='chant';$('pCale').hidden=$('pTot').hidden=$('pTard').hidden=!par}

function refuse(c){if(ph!=='chant')return;YTB.stop();cause=c;const p=J.get(ch.id);S.pass[ch.id]=Math.max(0,(S.pass[ch.id]||1)-1);
  if(c==='video'){if(!S.refus.includes(ch.v))S.refus.push(ch.v);if(p)p.arr0=ch.arr}else S.file.push(ch);garde();SON.trombone();phase('refus')}
YTB.sur=(e,d)=>{if(ph!=='chant')return;if(e==='joue'){if(!chantDepuis)chantDepuis=now();bloque=false}else if(e==='fin')finChant();else if(e==='bloque')bloque=true;
  else if(e==='erreur'){console.warn('YouTube',d);refuse(d==='reseau'?'reseau':d===153?'site':'video')}};
const dureeGage=()=>lecture(gage.n+' '+gage.g[1])+30;
function tick(){const T=now(),e=T-t0;
  if(ph==='attente'){if(S.file.length&&!depart)depart=T+DEPART;if(!S.file.length)depart=0;if(depart&&T>=depart)suivante()}
  else if(ph==='annonce'){if(e>=ANNONCE)chante()}
  /* une publicité peut précéder la chanson : on patiente avant de conclure que la vidéo ne part pas */
  else if(ph==='chant'){poseParoles();if(!chantDepuis&&e>90)refuse('muet');else if(YTB.position()>DUREEMAX)finChant()}
  else if(ph==='vote'){const V=votants();if(e>=VOTE||e>3&&V.length&&V.every(p=>votes.has(p.id)))finVote()}
  else if(ph==='resultat'){if(e>=(note===null?7:SUSP+9))apresResultat()}
  else if(ph==='gage'){if(e>=dureeGage())suivante()}
  else if(ph==='refus'){if(e>=11){if(cause==='video'||cause==='version')suivante();else{ch=null;phase('attente');depart=T+45}}}
  diffuse(false)}
/* bouton « Passer » : avance d'une étape */
function passe(){({annonce:suivante,chant:finChant,vote:finVote,resultat:apresResultat,gage:suivante,refus:suivante})[ph]?.()}

/* ---------- sons ---------- */
const SON={ac:null,
  ouvre(){try{this.ac=this.ac||new(window.AudioContext||webkitAudioContext)();this.ac.resume()}catch(e){}},
  n(f,q,d,v,type='sine',f2){const a=this.ac;if(!a||a.state!=='running')return;const t=a.currentTime+q,o=a.createOscillator(),g=a.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.01);g.gain.exponentialRampToValueAtTime(.0005,t+d);o.connect(g).connect(a.destination);o.start(t);o.stop(t+d+.05)},
  b(q,d,v,f,Q=1){const a=this.ac;if(!a||a.state!=='running')return;if(!this.br){this.br=a.createBuffer(1,a.sampleRate,a.sampleRate);const L=this.br.getChannelData(0);for(let i=0;i<L.length;i++)L[i]=Math.random()*2-1}
    const t=a.currentTime+q,s=a.createBufferSource(),k=a.createBiquadFilter(),g=a.createGain();s.buffer=this.br;k.type='bandpass';k.frequency.value=f;k.Q.value=Q;g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0005,t+d);s.connect(k).connect(g).connect(a.destination);s.start(t,Math.random()*.8);s.stop(t+d+.05)},
  bip(){this.n(740,0,.15,.12,'triangle')},tic(){this.n(1250,0,.08,.14,'triangle')},ajout(){this.n(660,0,.18,.15,'triangle');this.n(990,.1,.25,.15,'triangle')},
  gong(){[523,659,784,1047].forEach((f,i)=>{this.n(f,i*.16,1.2,.18);this.n(f*2,i*.16,.5,.05)})},
  bravo(){for(let i=0;i<260;i++)this.b(Math.pow(Math.random(),1.5)*3.6,rnd(.02,.05),rnd(.05,.16),rnd(900,2600),1.4)},
  roulement(d){const n=d/.055|0;for(let i=0;i<n;i++)this.b(i*.055,.06,.07+.13*i/n,240,1.2);this.b(d,.9,.35,5200,.6)},
  fanfare(){[523,523,523,659,784,659,784,1047].forEach((f,i)=>this.n(f,[0,.14,.28,.42,.56,.76,.9,1.04][i],i===7?.9:.22,.17,'triangle'))},
  trombone(){[311,294,277,262].forEach((f,i)=>this.n(f,i*.32,i===3?.9:.3,.16,'triangle',i===3?235:f*.98))}};

/* ---------- dessin : le grand panneau en haut, un rappel retourné en bas ---------- */
const EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji"',FT='Lilita,"Arial Black",system-ui,'+EMO+',sans-serif',FN='Nunito,system-ui,"Segoe UI",'+EMO+',sans-serif';
const hud=$('hud'),c=hud.getContext('2d'),OR='#ffcb52',NUIT='#260d16',CREME='#fff3e2';let W=0,H=0,s=0,V=null,vols=[],conf=[];
/* la vidéo occupe la plus grande place possible entre deux colonnes (réactions du public) et deux bandeaux ; jamais rien dessus */
function place(){W=innerWidth;H=innerHeight;s=Math.min(W,H);const col=Math.max(W*.075,s*.12),haut=s*.115,bas=MUR?s*.02:Math.max(s*.075,56);let w=W-2*col,h=w*9/16;const max=H-haut-bas;if(h>max){h=max;w=h*16/9}
  V={x:(W-w)/2,y:haut+(max-h)/2,w,h};V.haut=V.y;V.bas=H-V.y-V.h;
  /* avec des paroles : la vidéo en haut à gauche, le panneau des paroles à sa droite sur toute la hauteur, le QR code sous la vidéo */
  if(aParoles()){const m=s*.02;w=Math.min((W-col-m)*.6,max*16/9);h=w*9/16;V={x:col,y:haut,w,h,haut,bas,pied:max-h,par:{x:col+w+m,y:haut,w:W-col-w-2*m,h:max}}}const e=$('video').style;e.left=V.x+'px';e.top=V.y+'px';e.width=w+'px';e.height=h+'px'}
function taille(){place();hud.width=W;hud.height=H;SCENE.taille(W,H)}addEventListener('resize',taille);
function ecrit(t,x,y,z,col,max,f=FT,al='center'){const po=f===FN?700:400;c.font=`${po} ${z}px ${f}`;if(max){const w=c.measureText(t).width;if(w>max){z*=max/w;c.font=`${po} ${z}px ${f}`}}c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(t,x,y);return z}
/* un texte long passe sur deux lignes au plus, coupées au plus équilibré */
function lignes(t,z,max,f){c.font=`${f===FN?700:400} ${z}px ${f}`;if(c.measureText(t).width<=max)return[t];const m=t.split(' ');let b=null,bv=1e9;for(let i=1;i<m.length;i++){const a=m.slice(0,i).join(' '),d=m.slice(i).join(' '),v=Math.max(c.measureText(a).width,c.measureText(d).width);if(v<bv){bv=v;b=[a,d]}}return b||[t]}
function boite(x,y,w,h,r,fond,bord){c.fillStyle=fond;c.beginPath();c.roundRect(x-w/2,y-h/2,w,h,r);c.fill();if(bord){c.strokeStyle=bord;c.lineWidth=Math.max(2,s*.005);c.stroke()}}
function retourne(t,col=OR){if(MUR)return;const w=Math.min(W*.8,s*1.25),h=s*.085;c.save();c.translate(W/2,H-h/2-s*.016);c.rotate(Math.PI);boite(0,0,w,h,s*.03,NUIT,OR);ecrit(t,0,s*.003,s*.047,col,w*.92);c.restore()}
function annonce(tit,sous,rappel,k){const w=Math.min(W*.96,s*1.7),z1=s*.075,z2=s*.044,L=[].concat(sous||[]).filter(Boolean).flatMap(t=>lignes(t,z2,w*.93,FN)),h=s*.115+L.length*s*.055,y=h/2+s*.016;boite(W/2,y,w,h,s*.034,NUIT,OR);ecrit(tit,W/2,y-h/2+s*.062,z1,OR,w*.94);
  L.forEach((t,i)=>ecrit(t,W/2,y-h/2+s*.134+i*s*.055,z2,CREME,w*.94,FN));
  if(k!==undefined){const b=w*.9,e=s*.014;boite(W/2,y+h/2,b,e,e/2,'#12050a');c.fillStyle=OR;c.beginPath();c.roundRect(W/2-b/2,y+h/2-e/2,Math.max(e,b*clamp(k,0,1)),e,e/2);c.fill()}
  retourne(rappel||tit);return y+h/2}
let qrU='',qrC=null;
function qr(){const r=new URLSearchParams(location.search).get('relais'),u=location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk);if(u===qrU)return qrC;qrU=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8,m=3;
  qrC=document.createElement('canvas');qrC.width=qrC.height=(n+2*m)*k;const x=qrC.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,qrC.width,qrC.width);x.fillStyle='#111';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*k,(j+m)*k,k,k);return qrC}
const dessineQr=(x,y,z)=>{c.imageSmoothingEnabled=false;c.drawImage(qr(),x-z/2,y-z/2,z,z);c.imageSmoothingEnabled=true};
/* les deux panneaux de côté, à gauche et à droite de la couronne */
function cotes(){const d=SCENE.rayon*H,w=Math.min(s*.6,W/2-d-s*.035);return{w,xg:(W/2-d)/2,xd:W-(W/2-d)/2}}
function panneauQr(y0,y1){const{w,xg}=cotes(),h=Math.min(y1-y0,w*.8+s*.17),y=(y0+y1)/2,q=Math.min(w*.8,h-s*.17);boite(xg,y,w,h,s*.03,NUIT,OR);dessineQr(xg,y-h/2+q/2+s*.03,q);const b=y+h/2;
  ecrit(relaisOk<0?'Connexion…':'Scanne et chante !',xg,b-s*.088,s*.043,OR,w*.92);ecrit('Code '+code,xg,b-s*.036,s*.034,CREME,w*.9,FN)}
function liste(tit,L,y0,y1,vide){const{w,xd}=cotes(),e=s*.092,n=Math.max(1,Math.min(L.length,Math.floor((y1-y0-s*.1)/e))),h=s*.1+(L.length?n:1.3)*e,y=(y0+y1)/2;boite(xd,y,w,h,s*.03,NUIT,OR);ecrit(tit,xd,y-h/2+s*.045,s*.046,OR,w*.9);
  if(!L.length){lignes(vide,s*.034,w*.88,FN).forEach((t,i)=>ecrit(t,xd,y-h/2+s*.115+i*s*.045,s*.034,CREME,w*.9,FN));return}
  L.slice(0,n).forEach((r,i)=>{const yy=y-h/2+s*.128+i*e,g=xd-w/2+s*.03;c.fillStyle=COULEURS[r.c][1];c.beginPath();c.arc(g+s*.02,yy,s*.02,0,TAU);c.fill();c.strokeStyle='#fff';c.lineWidth=s*.003;c.stroke();const dr=r.dr?s*.085:0;
    c.font=`400 ${s*.04}px ${FT}`;ecrit(r.a,g+s*.058,yy-s*.018,s*.04,'#fff',w-s*.12-dr,FT,'left');ecrit(coupe(r.b,s*.029,w-s*.12-dr),g+s*.058,yy+s*.022,s*.029,'#e9cdb9',0,FN,'left');if(r.dr)ecrit(r.dr,xd+w/2-s*.03,yy,s*.05,OR,0,FT,'right')})}
function coupe(t,z,max){c.font=`700 ${z}px ${FN}`;if(c.measureText(t).width<=max)return t;while(t.length>3&&c.measureText(t+'…').width>max)t=t.slice(0,-1);return t.trimEnd()+'…'}
const aSuivre=()=>S.file.map(f=>({c:f.c,a:noms(f),b:titre(f.ti)})),palmares=()=>{const P={};for(const r of S.notes)if(r.no!==null&&(!P[r.id]||r.no>P[r.id].no))P[r.id]=r;return Object.values(P).sort((a,b)=>b.no-a.no).map(r=>({c:r.c,a:r.n,b:r.ti,dr:String(r.no)}))};
function droite(T,y0,y1){const f=aSuivre(),p=palmares();if(p.length&&(T%20>11||!f.length))liste('Les plus applaudis',p,y0,y1);else liste('À suivre',f,y0,y1,'La file est vide : à toi de choisir une chanson !')}
/* les réactions des téléphones montent dans les colonnes, de part et d'autre de la vidéo */
function envols(T){const col=ph==='chant'?V.x:Math.max(W*.075,s*.12);vols=vols.filter(v=>T-v.t<v.d);for(const v of vols){const k=(T-v.t)/v.d;if(k<0)continue;const z=Math.min(col*.44,s*.075)*v.z,x=clamp(v.x*col+Math.sin(T*2+v.o)*col*.1,z*.68,col-z*.68),px=v.cote&&!V.par?W-col+x:x,bas=ph==='chant'&&!v.cote&&!V.par?Math.min(V.x*.94,s*.2)+s*.03:0,py=H-bas-z-k*(H-bas-z*2);c.save();c.globalAlpha=clamp(Math.min(k*8,(1-k)*4),0,1);c.fillStyle=v.c;c.beginPath();c.arc(px,py,z*.66,0,TAU);c.fill();c.font=`${z*.82}px ${EMO}`;c.textAlign='center';c.textBaseline='middle';c.fillStyle='#000';c.fillText(v.e,px,py+z*.05);c.restore()}}
function confettis(){conf=[...Array(140)].map(()=>({x:rnd(0,W),y:rnd(-H,0),v:rnd(.12,.3)*s,r:rnd(0,6),w:rnd(.7,1.4),c:hasard(['#ffcb52','#ff3d6e','#22c3e6','#7a4dff','#fff3e2','#3fbf5a'])}))}
function pluie(dt){conf=conf.filter(q=>q.y<H+20);for(const q of conf){q.y+=q.v*dt;q.r+=dt*3;c.save();c.translate(q.x+Math.sin(q.r)*s*.02,q.y);c.rotate(q.r);c.scale(1,Math.cos(q.r*1.7));c.fillStyle=q.c;c.fillRect(-s*.007*q.w,-s*.012*q.w,s*.014*q.w,s*.024*q.w);c.restore()}}
function centre(t,z,col=OR){const r=SCENE.rayon*H*.52;c.fillStyle=NUIT;c.beginPath();c.arc(W/2,H*SCENE.CY,r,0,TAU);c.fill();c.strokeStyle=OR;c.lineWidth=s*.008;c.stroke();ecrit(t,W/2,H*SCENE.CY+z*.04,z,col,r*1.7)}
let sonne=false;
function textes(T,dt){c.clearRect(0,0,W,H);if(ph!=='resultat')conf=[];pluie(dt);const e=T-t0,b=H-s*(MUR?.035:.125);
  if(ph==='attente'){const r=depart?Math.ceil(depart-T):0,y=annonce('🎤  Karaoké !',[depart?'Première chanson dans '+Math.max(0,r)+' s. Il est encore temps de s’inscrire !':'Scanne le QR code, choisis ta chanson, et la scène est à toi.',!SON.ac&&'Clique sur « Plein écran et son » pour commencer.'],'Scanne et choisis ta chanson');panneauQr(y+s*.03,b);droite(T,y+s*.03,b)}
  else if(ph==='annonce'){const r=ANNONCE-e,y=annonce('Au micro : '+noms(ch)+' !',[info&&T-info.t<7?info.x:'« '+court(titre(ch.ti),ch.o?48:70)+' »'+(ch.o?P&&P.C.length?' · version originale, avec les paroles':' · version originale':''),pretA?'C’est parti, tout le monde applaudit !':(MUR?'Viens devant l’écran, face aux paroles, puis touche « Je suis prêt » sur ton téléphone.':'Mets-toi en bas de l’image, face aux paroles, puis touche « Je suis prêt » sur ton téléphone.')],noms(ch)+' au micro',e/ANNONCE);panneauQr(y+s*.03,b);liste('À suivre',aSuivre(),y+s*.03,b,'Personne après : inscris-toi !');if(r<=5)centre(String(Math.max(1,Math.ceil(r))),s*.3)}
  else if(ph==='chant')bandeaux(T,e);
  else if(ph==='vote'){const n=votants().length,y=annonce('Alors, '+noms(ch)+' ?','Votez sur vos téléphones ! '+votes.size+' vote'+(votes.size>1?'s':'')+' sur '+Math.max(n,votes.size)+'.','Votez pour '+noms(ch),e/VOTE);panneauQr(y+s*.03,b);liste('À suivre',aSuivre(),y+s*.03,b,'Personne après : inscris-toi !')}
  else if(ph==='resultat'){const su=note!==null&&e<SUSP,L=note===null?null:NOTES[clamp(Math.round(note/20),1,5)-1],y=annonce(su?'Le public a voté…':note===null?'👏  Bravo, '+noms(ch)+' !':L[0]+'  '+noms(ch)+' : '+note+' sur 100',su?'Roulement de tambour !':note===null?'« '+court(titre(ch.ti),70)+' »':L[1]+' ! « '+court(titre(ch.ti),60)+' »',su?'Le public a voté…':note===null?'Bravo, '+noms(ch):noms(ch)+' : '+note+' sur 100');
    if(!su&&!sonne){sonne=true;if(note!==null)SON.fanfare();if(note===null||note>=60)confettis()}if(!su&&note!==null)centre(String(note),s*.21);const p=palmares();panneauQr(y+s*.03,b);if(p.length&&!su)liste('Les plus applaudis',p,y+s*.03,b);else liste('À suivre',aSuivre(),y+s*.03,b,'Personne après : inscris-toi !')}
  else if(ph==='gage'){const y=annonce('Gage pour '+gage.n+' !',gage.n+' '+gage.g[1],'Gage pour '+gage.n,e/dureeGage());centre(gage.g[0],s*.24);panneauQr(y+s*.03,b);liste('À suivre',aSuivre(),y+s*.03,b,'Personne après : inscris-toi !')}
  else if(ph==='refus'){const video=cause==='video'||cause==='version',y=annonce(cause==='version'?'Cette version est écartée':video?'Cette vidéo ne peut pas être lue ici':'YouTube ne répond pas',video?noms(ch)+', choisis une autre version de ta chanson : tu gardes ta place.':cause==='site'?'Ouvre le karaoké depuis son adresse en ligne, pas depuis un fichier.':'Vérifie la connexion Internet du PC. On réessaie bientôt, la chanson reste dans la file.',video?noms(ch)+', choisis une autre vidéo':'YouTube ne répond pas');panneauQr(y+s*.03,b);liste('À suivre',aSuivre(),y+s*.03,b,'Personne après : inscris-toi !')}
  if(ph!=='resultat')sonne=false;envols(T)}
function bandeaux(T,e){const h=Math.min(V.haut-s*.02,s*.15),y=V.haut/2,w=W-s*.03;boite(W/2,y,w,h,s*.026,NUIT,OR);const attend=!chantDepuis&&(bloque||e>14),suiv=S.file[0];
  if(attend)ecrit('Si rien ne démarre, clique sur la vidéo avec la souris du PC',W/2,y,h*.46,OR,w*.95);
  else if(info&&T-info.t<6)ecrit(info.x,W/2,y,h*.46,OR,w*.95);
  else{const g=W/2-w/2+s*.03;c.font=`400 ${h*.5}px ${FT}`;const t='🎤  '+noms(ch),l=Math.min(w*.42,c.measureText(t).width);ecrit(t,g,y,h*.5,OR,w*.42,FT,'left');let dr=0;if(suiv){const q='Ensuite : '+noms(suiv);c.font=`700 ${h*.36}px ${FN}`;dr=Math.min(w*.3,c.measureText(q).width);ecrit(q,W/2+w/2-s*.03,y,h*.36,CREME,w*.3,FN,'right')}
    const m=w-l-dr-s*.14;if(m>s*.15)ecrit(coupe(titre(ch.ti),h*.36,m),g+l+s*.035,y,h*.36,CREME,0,FN,'left')}
  /* au pied des colonnes, le QR code reste visible pour les retardataires */
  if(V.par){dessineParoles();const z=Math.min(V.pied-s*.04,s*.24,V.w*.4);if(z>s*.09){const yq=V.y+V.h+V.pied/2;dessineQr(V.x+z/2,yq,z);lignes('Scanne pour choisir ta chanson',s*.036,V.w-z-s*.05,FN).forEach((l,i,L)=>ecrit(l,V.x+z+s*.03,yq+(i-(L.length-1)/2)*s*.046,s*.036,CREME,V.w-z-s*.05,FN,'left'))}}
  else{const z=Math.min(V.x*.94,s*.2);dessineQr(V.x/2,H-V.bas/2-z*.42<H-z/2?H-z/2-s*.01:H-V.bas/2-z*.42,z)}
  if(MUR)return;const lb=Math.max(s*.05,V.bas-s*.02),wl=Math.min(V.w*.8,s*1.2);c.save();c.translate(W/2,H-V.bas/2);c.rotate(Math.PI);boite(0,0,wl,lb,s*.02,NUIT,OR);ecrit(suiv?'Au micro : '+noms(ch)+'  ·  ensuite : '+noms(suiv):'Au micro : '+noms(ch),0,0,Math.min(lb*.56,s*.05),OR,wl*.93);c.restore()}

/* un texte coupé en lignes (quatre au plus) qui tiennent dans la largeur */
function enveloppe(t,z,max,f=FT){c.font=`${f===FN?700:400} ${z}px ${f}`;const L=[];let l='';for(const m of t.split(/\s+/)){const e=l?l+' '+m:m;if(l&&c.measureText(e).width>max){L.push(l);l=m}else l=e}if(l)L.push(l);return L.slice(0,4)}
/* les paroles : la phrase à chanter en grand, la précédente au-dessus, les suivantes dessous ; une barre annonce la reprise après un passage sans paroles */
function dessineParoles(){const R=V.par,L=P.L,t=YTB.temps()-P.off,m=s*.035,max=R.w-2*m,g=R.x+m,z=clamp(R.w*.1,s*.04,s*.066),bas=R.y+R.h-s*.06;let i=-1;while(i+1<L.length&&L[i+1][0]<=t)i++;
  boite(R.x+R.w/2,R.y+R.h/2,R.w,R.h,s*.026,NUIT,OR);c.save();c.beginPath();c.rect(R.x,R.y,R.w,R.h);c.clip();let y=R.y+m+z*.3;
  const ligne=(x,zz,col,a)=>{c.globalAlpha=a;for(const l of enveloppe(x,zz,max,zz===z?FT:FN)){if(y+zz*.5>bas)break;ecrit(l,g,y,zz,col,max,zz===z?FT:FN,'left');y+=zz*1.2}c.globalAlpha=1};
  if(i>0&&L[i-1][1])ligne(L[i-1][1],z*.62,CREME,.4);else y+=z*.62*1.2;y+=z*.35;
  if(i>=0&&L[i][1]&&!P.flou)ligne(L[i][1],z,OR,1);else if(i>=0&&L[i][1])ligne(L[i][1],z*.85,OR,1);
  else{/* pas de paroles pour l'instant : des notes, et le temps qui reste avant la prochaine phrase */
    const n=L[i+1];ecrit('♪  ♪  ♪',g,y,z,OR,max,FT,'left');y+=z*1.1;if(n){const d0=i>=0?L[i][0]:Math.max(0,n[0]-12),k=clamp((t-d0)/Math.max(.5,n[0]-d0),0,1),e=s*.012;c.fillStyle='#12050a';c.beginPath();c.roundRect(g,y-e/2,max,e,e/2);c.fill();c.fillStyle=OR;c.beginPath();c.roundRect(g,y-e/2,Math.max(e,max*k),e,e/2);c.fill()}y+=z*.5}
  y+=z*.45;for(let j=i+1,a=.85;j<L.length&&y<bas;j++,a=Math.max(.35,a-.14)){if(L[j][1])ligne(L[j][1],z*.66,CREME,a);else y+=z*.5}
  c.restore();ecrit(coupe('Paroles : LRCLIB'+(P.exact?'':P.flou?' · sans minutage, simple repère':' · à caler si besoin'),s*.024,max),g,R.y+R.h-s*.03,s*.024,'#e9cdb9',0,FN,'left')}

/* ---------- la couronne d'ampoules ---------- */
const NB=SCENE.N;
function ampoules(T){const e=T-t0,tourne=(v,l=6)=>i=>{const d=((i-T*v)%NB+NB)%NB;return .22+.78*(d%(NB/4)<l?1-d%(NB/4)/l:0)},barre=k=>i=>i/NB<k?1:.05;
  if(ph==='annonce')return[barre(1-e/ANNONCE),pretA?'#7dff8a':'#ffd27a'];
  if(ph==='vote')return[i=>i<NB*clamp(votes.size/Math.max(1,votants().length),0,1)?1:.12+.12*Math.sin(T*5+i*.8),'#ffd27a'];
  if(ph==='resultat'&&note!==null){if(e<SUSP)return[i=>(i+Math.floor(T*14))%3?.08:1,'#ffd27a'];const k=clamp((e-SUSP)/1.6,0,1);return[barre(note/100*(1-(1-k)**3)),note>=80?'#ffbe4a':note>=50?'#ff9a4a':'#ff4a5e']}
  if(ph==='resultat')return[i=>.5+.5*Math.sin(T*7+i*Math.PI/2),'#ffd27a'];
  if(ph==='gage'||ph==='refus')return[i=>(Math.floor(T*3)+i)%2?1:.1,'#ff5a6e'];
  return[tourne(9),'#ffd27a']}

/* ---------- boucle ---------- */
let der=now(),nI=0,lent=0;
function boucle(){const T=now(),d=T-der;requestAnimationFrame(boucle);
  /* pendant une chanson, le décor ne tourne qu'à une image sur trois : la vidéo passe d'abord */
  nI++;if(ph==='chant'&&nI%3)return;der=T;const dt=clamp(d,0,.1);if(!window.__banc&&ph!=='chant'&&d<.5){lent=d>.034?lent+1:Math.max(0,lent-2);if(lent>50){lent=0;SCENE.allege()}}
  const[f,col]=ampoules(T);SCENE.rend(T,dt,f,col,ph==='resultat'||ph==='annonce'&&pretA);textes(T,dt)}
taille();relais();boucle();setInterval(tick,200);
try{document.fonts.load('400 20px Lilita');document.fonts.load('700 20px Nunito')}catch(e){}

/* ---------- boutons et réglages ---------- */
let bouge=now();addEventListener('mousemove',()=>{bouge=now();document.body.classList.remove('calme')});setInterval(()=>{if(now()-bouge>4&&$('panneau').hidden)document.body.classList.add('calme')},500);
$('plein').onclick=()=>{SON.ouvre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('suite').onclick=passe;$('mauvaise').onclick=mauvaise;$('pCale').onclick=cale;$('pTot').onclick=()=>decale(-.5);$('pTard').onclick=()=>decale(.5);
$('site').textContent=location.origin+'/*';
const DIT={'':'Recherche directe active : les invités tapent un titre et choisissent.',cle:'Clé refusée. Vérifie que « YouTube Data API v3 » est activée et que ce site est autorisé (une nouvelle clé peut demander quelques minutes).',reseau:'Google est injoignable. Vérifie la connexion Internet.',quota:'Clé valable, mais les recherches du jour sont épuisées.'};
function peint(){$('cleEtat').textContent=YTB.cle?YTB.cherchable?DIT['']:DIT.quota:'Pas de clé : les invités collent un lien YouTube.';$('cleNon').hidden=!YTB.cle;for(const g of document.querySelectorAll('.choix'))for(const b of g.children)b.setAttribute('aria-pressed',String(+b.dataset.v===REG[g.dataset.k]));
  const n=Object.keys(TRI.bannies).length;$('nBan').textContent=n?n+' version'+(n>1?'s écartées':' écartée')+' avec « Mauvaise version ».':'Aucune version écartée pour l’instant.';$('ouBan').hidden=!n;if(document.activeElement!==$('pref'))$('pref').value=TRI.pref.join(', ');if(document.activeElement!==$('ecart'))$('ecart').value=TRI.ecart.join(', ')}
const chaines=t=>t.split(/[,;\n]/).map(x=>x.trim().slice(0,40)).filter(Boolean).slice(0,30);
$('pref').onchange=()=>{TRI.pref=chaines($('pref').value);gardeTri()};$('ecart').onchange=()=>{TRI.ecart=chaines($('ecart').value);gardeTri()};$('ouBan').onclick=()=>{TRI.bannies={};gardeTri();peint()};
for(const g of document.querySelectorAll('.choix'))g.onclick=e=>{const b=e.target.closest('button');if(!b)return;REG[g.dataset.k]=+b.dataset.v;ls('kr_reg',JSON.stringify(REG));peint()};
/* une clé saisie sur un autre écran de l'hôte arrive ici par la page des écrans de la soirée (elle l'écrit dans ce navigateur) */
addEventListener('storage',e=>{if(e.key==='kr_cle'&&e.newValue&&!YTB.cle){YTB.cle=e.newValue;YTB.epuise=0;YTB.panne='';peint();avisCle();diffuse(true)}});setInterval(avisCle,5000);setTimeout(avisCle,0);
$('avisCle').onclick=()=>{$('reglages').click();avisCle()};
$('reglages').onclick=()=>{$('panneau').hidden=false;$('barre').hidden=true;peint()};$('ferme').onclick=()=>{$('panneau').hidden=true;setTimeout(avisCle,0);$('barre').hidden=false;bouge=now()};
$('cleOk').onclick=async()=>{const k=$('cle').value.trim();if(!k)return;$('cleEtat').textContent='Essai en cours…';const r=await YTB.essaie(k);if(!r)$('cle').value='';peint();$('cleEtat').textContent=DIT[r]||DIT.cle;avisCle();diffuse(true)};
$('cleNon').onclick=()=>{YTB.oublie();peint();diffuse(true)};
let sur=0;$('zero').onclick=()=>{if(now()-sur>5){sur=now();$('zero').textContent='Clique encore pour tout vider';setTimeout(()=>$('zero').textContent='Nouvelle soirée (vide la file et les notes)',5000);return}
  YTB.stop();S={file:[],pass:{},notes:[],serie:[],refus:[],sid:S.sid};garde();code=gen();ls('kr_code',code);J.clear();ch=null;depart=0;sur=0;phase('attente');rends();relais()};
GEOGAME.commandes({actif:()=>ph!=='attente'||S.file.length>0,suite(){if(ph==='attente')depart=now();else passe()},nom:()=>ph==='attente'?'Première chanson':'Passer'}); // touches communes
window.__ecran={J,SON,TRI,trie,mauvaise,get P(){return P},get S(){return S},get ph(){return ph},get ch(){return ch},get code(){return code},get relaisOk(){return relaisOk},get note(){return note},get gage(){return gage},get V(){return V},votes,passe,avance(x){t0-=x;if(depart)depart-=x}};
}
