/* Le karaoké des bruitages : la page du téléphone. Elle sert de micro, de prompteur et de bulletin de vote.
   Le micro reste ouvert pendant le jeu, mais rien n'est gardé en dehors des prises : pendant un film, le téléphone enregistre, puis il
   ne découpe et n'envoie que les moments de son rôle (ses répliques, ses bruitages), prolongés tant que le joueur parle encore.
   Pendant la prise le téléphone ne vibre pas : le vibreur s'entendrait dans le micro. L'envoi se fait par la liaison directe avec
   l'écran ; si elle n'existe pas, par le relais mais chiffré (voir voie.js). Le téléphone ne fait jamais de bruit : tout s'entend sur l'écran.
   Réglage à retoucher après essai : RETARD_MICRO (temps que met le son pour traverser le téléphone, en secondes). */
{
const RETARD_MICRO=.04;
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*12|0))};ls('cn_id',moi.id);if(!(moi.c>=0&&moi.c<12))moi.c=0;
const el=(t,txt,cl)=>{const e=document.createElement(t);if(txt!==undefined)e.textContent=typo(txt);if(cl)e.className=cl;return e};
let S=null,vu=0,tRef=0,entre=false,plein=false;
/* ce que j'ai fait à l'étape en cours, affiché tout de suite sans attendre l'écran */
let lance=false,pret=false,coeur=null,fini=false,cle='';

/* ---------- entrée ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,c],i)=>{const b=el('button');b.type='button';b.style.background=c;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;coche()};$('couleurs').append(b)});
const coche=()=>{[...$('couleurs').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===moi.c)));document.body.style.setProperty('--moi',COULEURS[moi.c][1])};coche();
if(!code){$('avis').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();$('avis').textContent='Écris ton prénom : il s’affichera sur le grand écran.';return}moi.n=n;ls('cn_nom',n);ls('cn_coul',moi.c);entre=true;
  ouvreMicro();$('accueil').classList.remove('on');$('jeu').classList.add('on');scrollTo(0,0);connecte(pref,0);suit();eveil()};
async function eveil(){try{if('wakeLock'in navigator&&entre)await navigator.wakeLock.request('screen')}catch(e){}}
const microVivant=()=>!!MIC.flux&&MIC.flux.getTracks().some(t=>t.readyState==='live');
/* au retour sur la page (appel, écran verrouillé) : on relance le son, et le micro s'il a été repris par le téléphone */
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){coucou();eveil();if(MIC.ctx&&MIC.ctx.state!=='running')MIC.ctx.resume().catch(()=>{});if(entre&&MIC.ok&&!microVivant()){MIC.ok=false;ouvreMicro()}}});
addEventListener('pointerdown',()=>{if(!entre)return;if(MIC.ctx&&MIC.ctx.state!=='running')MIC.ctx.resume().catch(()=>{});if(!MIC.ok&&!MIC.refus&&MIC.flux&&!MIC.ouvre)ouvreMicro()},true);

/* ---------- le micro ---------- */
const MIC={ctx:null,flux:null,ok:false,refus:false,niv:0,fe:48000,cal:null,cals:[]};
const PRISE={on:false,u:'',T0:0,fin:0,blocs:[],n:0,f0:null,a:0,acc:0};
async function ouvreMicro(){if(MIC.ok||MIC.ouvre)return;MIC.ouvre=true;MIC.refus=false;if(MIC.src){try{MIC.src.disconnect();MIC.noeud.disconnect()}catch(e){}MIC.src=MIC.noeud=null}
  try{if(!MIC.ctx){const A=window.AudioContext||window.webkitAudioContext;MIC.ctx=new A({latencyHint:'interactive'})}MIC.ctx.resume().catch(()=>{});
    MIC.flux=await navigator.mediaDevices.getUserMedia({audio:{/* pas d'annulation d'écho ni de réduction de bruit (elles mangent les bruitages) ; le réglage automatique du volume, lui, aide les micros faibles */echoCancellation:false,noiseSuppression:false,autoGainControl:true,channelCount:1},video:false});
    const ctx=MIC.ctx,src=ctx.createMediaStreamSource(MIC.flux),muet=ctx.createGain();muet.gain.value=0;MIC.fe=ctx.sampleRate;let n;
    try{await ctx.audioWorklet.addModule('capte.js');n=new AudioWorkletNode(ctx,'capte',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,channelCountMode:'explicit'});n.port.onmessage=e=>bloc(e.data.s,e.data.f)}
    catch(e){/* vieux navigateur : même travail dans la page */let f=null;n=ctx.createScriptProcessor(2048,1,1);n.onaudioprocess=ev=>{const s=new Float32Array(ev.inputBuffer.getChannelData(0));if(f===null)f=Math.round(ctx.currentTime*ctx.sampleRate);bloc(s,f);f+=s.length}}
    src.connect(n);n.connect(muet);muet.connect(ctx.destination);MIC.ok=true;MIC.src=src;MIC.noeud=n;
    const flux=MIC.flux;for(const t of flux.getTracks())t.onended=()=>{if(MIC.flux!==flux)return;MIC.ok=false;coucou();suit()}}
  catch(e){MIC.ok=false;MIC.refus=true}
  MIC.ouvre=false;coucou();suit()}
$('microOui').onclick=ouvreMicro;
/* un bloc d'échantillons du micro (f = numéro du premier, dans l'horloge audio) */
function bloc(s,f){const fe=MIC.fe,d=now()-(f+s.length)/fe;MIC.cals.push(d);if(MIC.cals.length>120)MIC.cals.shift();MIC.cal=Math.min(...MIC.cals);
  let q=0;for(let i=0;i<s.length;i+=4)q+=s[i]*s[i];const db=10*Math.log10(q/(s.length/4)+1e-10),v=clamp((db+52)/42,0,1);MIC.niv=v>MIC.niv?v:MIC.niv*.8+v*.2;
  if(!PRISE.on)return;if(PRISE.f0===null){PRISE.f0=f;PRISE.a=0;PRISE.acc=0}
  /* ramené à 24 000 échantillons par seconde : chaque échantillon gardé est la moyenne de ceux qu'il recouvre */
  const r=fe/VOIE.FE,o=new Int16Array(Math.ceil(s.length/r)+2);let n=0;
  for(let i=0;i<s.length;i++){let deb=i;for(;;){const borne=PRISE.a+r;if(borne<=i+1){PRISE.acc+=s[i]*(borne-deb);const v=PRISE.acc/r;o[n++]=v>1?32767:v<-1?-32768:Math.round(v*32767);PRISE.acc=0;PRISE.a=borne;deb=borne;if(deb>=i+1-1e-9)break}else{PRISE.acc+=s[i]*(i+1-deb);break}}}
  PRISE.a-=s.length;PRISE.blocs.push(o.subarray(0,n));PRISE.n+=n}

/* ---------- relais, clé secrète, liaison directe ---------- */
let client=null,ok=false,mesCles=null,secret=null,pubEcran='';const attente=new Map();
if(VOIE.sur)VOIE.cles().then(k=>{mesCles=k;coucou()}).catch(()=>{});
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(c!==client)return;if(t.endsWith('/e')){if(m.f&&m.f.k)rythme(m.f.k);S=m;vu=now();tRef=now()+m.t;if(m.jo.some(j=>j[0]===moi.id))plein=false;if(dec===null&&typeof m.h==='number')decGros=m.h-now();suit()}else recoit(m)},e=>{if(c!==client)return;if(e==='ok'){ok=true;coucou()}else ok=false});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&!ok&&essai<L.length*4)connecte(i+1,essai+1)},8000)}
function recoit(m){if(m.plein)plein=true;if(m.k)attente.delete(m.k);
  if(m.sdp&&pc&&m.kd===kSig)pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{});
  if(typeof m.cle==='string'&&m.cle!==pubEcran&&mesCles){pubEcran=m.cle;VOIE.secret(mesCles.prive,m.cle).then(s=>{secret=s;coucou()}).catch(()=>{})}
  if(typeof m.z==='number')pong(m);
  if(Array.isArray(m.vu)&&ENVOI.u===m.vu[0]){ENVOI.ok.add(m.vu[1]);suit()}
  suit()}
const publie=(g,m)=>{if(client&&ok)client.publish(SUJET+code+g+moi.id,JSON.stringify({id:moi.id,...m}),{qos:0})},
  direct_=()=>dc&&dc.readyState==='open',
  vif=m=>{const s=JSON.stringify({id:moi.id,...m});if(direct_())try{dc.send(s);return}catch(e){}if(client&&ok)client.publish(SUJET+code+'/d/'+moi.id,s,{qos:0})};
let dCou=0;const coucou=()=>{if(entre&&now()-dCou>.4){dCou=now();publie('/j/',{n:moi.n,c:moi.c,mi:MIC.ok?1:0,pub:mesCles?mesCles.pub:'',ck:secret?1:0});if(ok&&!pc)direct()}};
/* une action est répétée jusqu'à l'accusé de réception ; l'écran ne la compte qu'une fois */
function agit(m){const k=Math.random().toString(36).slice(2,12);attente.set(k,{m:{...m,k},t:now(),e:now()+10});publie('/a/',{n:moi.n,c:moi.c,...m,k})}
setInterval(()=>{for(const[k,a]of attente){if(now()>a.e)attente.delete(k);else if(now()-a.t>1.2){a.t=now();publie('/a/',{n:moi.n,c:moi.c,...a.m})}}},250);setInterval(coucou,3000);
let pc=null,dc=null,kSig='',tDirect=-99;
async function direct(){if(!VOIE.directOk||pc||now()-tDirect<12)return;tDirect=now();try{const r=await VOIE.appelle();kSig=Math.random().toString(36).slice(2,9);pc=r.pc;dc=r.dc;
    dc.onmessage=e=>{if(typeof e.data!=='string')return;let m;try{m=JSON.parse(e.data)}catch(_){return}recoit(m)};dc.onopen=()=>{pings.length=0;suit()};dc.onclose=()=>{if(dc===r.dc)coupe()};
    client&&ok&&client.publish(SUJET+code+'/d/'+moi.id,JSON.stringify({id:moi.id,sdp:r.sdp,k:kSig}),{qos:0});const moiPc=pc;setTimeout(()=>{if(pc===moiPc&&!direct_())coupe()},9000)}catch(e){coupe()}}
function coupe(){try{pc&&pc.close()}catch(e){}pc=dc=null}

/* ---------- l'heure de l'écran ---------- */
/* heure de l'écran = now() + dec. On garde l'aller-retour le plus court des dernières mesures : c'est le plus juste. */
let dec=null,decGros=null;const pings=[];
function pong(m){const t=now(),rtt=t-m.z;if(rtt<0||rtt>3)return;pings.push({rtt,d:m.s+rtt/2-t,t});while(pings.length>14||(pings.length&&t-pings[0].t>120))pings.shift();dec=pings.reduce((a,b)=>b.rtt<a.rtt?b:a).d}
let dPing=0;setInterval(()=>{if(!entre||ENVOI.cours)return;const t=now();if(t-dPing>(pings.length<6?.6:PRISE.on?1.5:3)){dPing=t;vif({y:t})}},200);
const decalage=()=>dec??decGros??0;

/* ---------- la prise ---------- */
const ENVOI={u:'',n:0,ok:new Set(),cours:false,clips:[],dir:new Set(),echec:false};
function debutePrise(f){PRISE.on=true;PRISE.u=f.u;PRISE.blocs=[];PRISE.n=0;PRISE.f0=null;if(MIC.ctx&&MIC.ctx.state!=='running')MIC.ctx.resume().catch(()=>{})}
/* fin du film : on découpe les moments de mon rôle et on les envoie */
function finPrise(){if(!PRISE.on)return;PRISE.on=false;const f=S&&S.f;if(!f||f.u!==PRISE.u||PRISE.f0===null||!PRISE.n)return;
  const tout=new Int16Array(PRISE.n);let p=0;for(const b of PRISE.blocs){tout.set(b,p);p+=b.length}PRISE.blocs=[];
  const FE=VOIE.FE,t0=PRISE.f0/MIC.fe+(MIC.cal??0)-RETARD_MICRO,/* instant, à ma montre, du premier échantillon */film=FILMS[f.i],part=partition(film,S.ro[moi.id],f.v),D=decalage(),ix=t=>Math.round((f.T0+t-D-t0)*FE),clips=[];
  /* la force du son, 50 fois par seconde */
  const PAS=FE/50,m=Math.floor(tout.length/PAS),R=new Float32Array(m);for(let k=0;k<m;k++){let q=0;for(let i=k*PAS;i<(k+1)*PAS;i+=2){const v=tout[i]/32768;q+=v*v}R[k]=Math.sqrt(q/(PAS/2))}
  /* ma voix : le passage le plus fort de mes tours (sur 120 ms) ; le fond : ce qu'on entend quand personne ne fait rien */
  let G=0;for(const[a,,c]of part.F)for(let k=Math.max(0,Math.floor(ix(a)/PAS)),k1=Math.min(m,Math.floor(ix(c)/PAS));k<k1;k++){let q=0;for(let j=k;j<Math.min(m,k+6);j++)q+=R[j]*R[j];q=Math.sqrt(q/6);if(q>G)G=q}
  const tri=Array.from(R).sort((a,b)=>a-b),fond=tri[Math.floor(tri.length*.15)]||0,seuil=Math.max(G*.15,fond*2.5,.002);
  for(const[a,b,c]of part.F){const i0=Math.max(0,ix(a)),kb=Math.max(0,Math.floor(ix(b)/PAS)),kc=Math.min(m,Math.floor(ix(c)/PAS));let fin=kb;
    /* en retard, ou une réplique qui déborde : on garde la suite tant qu'on m'entend, jusqu'au premier silence de 0,9 s */
    for(let k=kb;k<kc;k++){if(R[k]>seuil)fin=k+1;else if(k-fin>45)break}
    const i1=Math.min(tout.length,fin>kb?Math.min(ix(c),Math.round((fin+16)*PAS)):ix(b));if(i1-i0<FE*.2)continue;
    clips.push({a:+(t0+i0/FE+D-f.T0).toFixed(3),x:tout.slice(i0,i1)})}
  ENVOI.u=f.u;ENVOI.n=clips.length;ENVOI.ok=new Set();ENVOI.dir=new Set();ENVOI.echec=false;ENVOI.clips=clips;ENVOI.niv=G;envoie(0)}
/* La liaison directe d'abord. Sur le Wi-Fi de la maison (aller-retour très court) le son part tel quel ; si la liaison directe passe
   par Internet, il part compressé, quatre fois plus léger. Un extrait parti sans accusé de réception repart par le relais, chiffré. */
async function envoie(tour){if(ENVOI.cours)return;ENVOI.cours=true;const u=ENVOI.u;
  try{const rtt=pings.length?Math.min(...pings.map(q=>q.rtt)):9;
    for(let i=0;i<ENVOI.clips.length;i++){if(ENVOI.ok.has(i)||ENVOI.u!==u)continue;const c=ENVOI.clips[i],e={u,i,n:ENVOI.n,a:c.a},parRelais=!!(secret&&client&&ok);
      if(direct_()&&!(ENVOI.dir.has(i)&&parRelais)){try{await VOIE.envoieDirect(dc,rtt<.035?VOIE.paquet({...e,c:'pcm',nb:c.x.length},VOIE.pcm(c.x)):VOIE.paquet({...e,c:'adpcm',h:1,nb:c.x.length},VOIE.adpcm(c.x)));ENVOI.dir.add(i);continue}catch(_){}}
      if(!parRelais)continue;/* chiffré une seule fois : l'écran complète les morceaux perdus avec ceux du renvoi, qui doivent être les mêmes */
      if(!c.o||c.cle!==secret){const x=VOIE.vers16(c.x);c.o=await VOIE.chiffre(secret,VOIE.paquet({...e,c:'adpcm',nb:x.length},VOIE.adpcm(x)));c.cle=secret}const o=c.o,T=6600,nm=Math.ceil(o.length/T);
      for(let j=0;j<nm;j++){client.publish(SUJET+code+'/d/'+moi.id,JSON.stringify({id:moi.id,v:[u,i,j,nm,VOIE.b64(o.subarray(j*T,(j+1)*T))]}),{qos:0});await new Promise(r=>setTimeout(r,35))}}}
  finally{ENVOI.cours=false}
  /* ce qui n'a pas été reçu repart, tant que l'écran en est à ce film : pendant la projection, un extrait en retard entre dans le film */
  setTimeout(()=>{if(ENVOI.u!==u||ENVOI.ok.size>=ENVOI.n)return;if(tour<8&&S&&S.f&&S.f.u===u&&['coupe','projection','bravo'].includes(S.ph))envoie(tour+1);else{ENVOI.echec=true;suit()}},tour?2000:1800);suit()}

/* ---------- l'affichage ---------- */
$('action').onclick=()=>{vib(25);const ph=S&&S.ph;
  if(ph==='attente'){lance=true;agit({t:'go'})}else if(ph==='affiche'){pret=true;agit({t:'pret'})}else if(ph==='bravo'){fini=true;agit({t:'suite'})}else if(ph==='fin'){agit({t:'rejoue'})}suit()};
let tReac=0;for(const b of $('reac').children)b.onclick=()=>{if(!S||S.ph!=='projection'||now()-tReac<.25)return;tReac=now();vib(15);vif({re:+b.dataset.r});b.classList.remove('pouf');void b.offsetWidth;b.classList.add('pouf')};
$('autre').onclick=()=>{const ph=S&&S.ph;if(ph==='bravo'||ph==='fin')agit({t:'revoir',i:-1});suit()};
const montre=(...ids)=>{for(const i of['micro','role','liste','prise','envoi','reac','choix','rang','action','autre'])$(i).hidden=!ids.includes(i)};
const nomDe=id=>{const j=S.jo.find(j=>j[0]===id);return j?j[1]:'?'},coulDe=id=>{const j=S.jo.find(j=>j[0]===id);return COULEURS[j?j[2]:0][1]};
let part=null,cleRole='';
function monRole(){const f=S.f,k=f?f.u+'|'+JSON.stringify(S.ro[moi.id]||0):'';if(k!==cleRole){cleRole=k;part=f?partition(FILMS[f.i],S.ro[moi.id],f.v):null}return part}
function decritRole(){const f=S.f,film=FILMS[f.i],r=S.ro[moi.id],R=$('role'),Li=$('liste'),sig=f.u+JSON.stringify(r||0)+MIC.ok;if(R.dataset.sig===sig)return;R.dataset.sig=sig;R.replaceChildren();Li.replaceChildren();if(!r){R.append(el('p',MIC.ok?'Tu es arrivé pendant le film : tu joueras dans le suivant. En attendant, regarde et vote.':'Sans micro, tu es spectateur : regarde, puis vote pour ton coup de cœur.','doux'));return}
  for(const q of r.v){const c=el('div',undefined,'carte'),v=film.voix[q];c.append(el('span','Ta voix','etiq'),el('br'));const b=el('b',v.nom);c.append('Tu doubles ',b,' ('+v.qui+').');R.append(c)}
  if(r.v.length&&r.ton>=0){const c=el('div',undefined,'carte ton');c.append(el('span','Ton imposé','etiq'),el('br'),el('b',TONS[r.ton]));R.append(c)}
  if(r.v.length&&f.v<0)R.append(el('p','Version libre : rien n’est écrit. Invente ce que dit ton personnage dès que sa bouche bouge.','doux'));
  for(const p of r.p){const c=el('div',undefined,'carte');c.append(el('span','Tes bruitages','etiq'),el('br'));c.append(el('b',film.pistes[p].nom));R.append(c)}
  for(const c of monRole().C){const li=el('li',c.type==='voix'?(c.n||'… à toi d’inventer …'):c.n,c.type==='voix'?'v':'');if(c.a)li.append(el('small',c.a));Li.append(li)}}
function suit(){if(!entre)return;const B=$('bandeau');B.hidden=false;$('bNom').textContent=moi.n;$('bLien').textContent=!ok?'connexion…':direct_()?'liaison directe':'par le relais';
  if(!S||now()-vu>12){$('titre').textContent=ok?'On cherche le studio…':'Connexion…';$('texte').textContent=plein?'Le studio est complet pour l’instant.':'Garde cette page ouverte.';$('temps').textContent='';montre();return}
  const ph=S.ph,f=S.f,film=f?FILMS[f.i]:null,k=ph+(f?f.u:'')+S.k;if(k!==cle){cle=k;if(ph!=='affiche')pret=false;if(ph!=='bravo'){coeur=null;fini=false}if(ph!=='attente')lance=false;scrollTo(0,0);if(ph==='affiche')vib(60)}
  const r=Math.max(0,Math.ceil(tRef-now()));$('temps').textContent=S.t>0&&!['clap','prise','projection'].includes(ph)?r:'';
  const A=$('action'),X=$('autre'),inscrit=S.jo.some(j=>j[0]===moi.id);
  if(plein&&!inscrit){$('titre').textContent='Studio complet';$('texte').textContent='Douze micros, c’est le maximum. Une place se libère dès que quelqu’un s’en va.';montre();return}
  if(ph==='attente'){$('titre').textContent='Essai micro';$('texte').textContent=S.jo.length<2?'Le studio attend les autres. On peut aussi jouer seul, pour essayer.':'Tout le monde est là ? Un seul appui lance la séance pour tous.';
    $('microAvis').textContent=MIC.ok?'Parle : la jauge doit bouger, ici et à côté de ton prénom sur l’écran.':MIC.refus?'Micro refusé. Sans lui tu peux regarder et voter. Pour jouer : autorise le micro dans les réglages du navigateur, puis appuie ici.':'Ouverture du micro…';$('microOui').hidden=MIC.ok||!MIC.refus;
    A.textContent=lance||S.dep?'C’est parti…':'Lancer la séance';A.disabled=lance||!!S.dep;montre('micro','action');return}
  if(ph==='affiche'){$('titre').textContent=film.titre;$('texte').textContent='Film '+f.no+' sur '+f.tot+(f.rep?' · d’abord une répétition':'')+'. Voici ton rôle :';decritRole();A.textContent=pret?'Prêt !':'Je suis prêt';A.disabled=pret;montre('role','liste','action');return}
  if(ph==='clap'||ph==='prise'){$('titre').textContent=f.rep?'Répétition':ph==='clap'?'Silence, on tourne !':film.titre;$('texte').textContent='';montre('prise');return}
  if(ph==='coupe'){$('titre').textContent='Coupez !';const n=ENVOI.u===f.u?ENVOI.n:0,fait=ENVOI.u===f.u?ENVOI.ok.size:0;$('texte').textContent=!S.ro[moi.id]?'On prépare la projection…':n?(ENVOI.niv<.0008?'Ton micro n’a rien entendu. Au prochain film, parle tout près du téléphone.':fait>=n?'Ta prise est arrivée. Projection dans un instant…':ENVOI.echec?'Ta prise n’arrive pas à l’écran : vérifie le Wi-Fi de ton téléphone.':'Envoi de ta prise à l’écran…'):!MIC.ok?'Ton micro s’est coupé : rien n’a été enregistré. Touche l’écran pour le rouvrir.':'On prépare la projection…';$('envoi').firstElementChild.style.width=(n?fait/n*100:100)+'%';montre('envoi');return}
  if(ph==='projection'){$('titre').textContent='Projection !';$('texte').textContent='Regarde le grand écran : c’est votre film. Réagis ici, ça s’affiche sur le film !';montre('reac');return}
  if(ph==='bravo'){$('titre').textContent='Ton coup de cœur ?';$('texte').textContent='Qui a fait la meilleure voix ou le meilleur bruitage ?';const C=$('choix'),ids=Object.keys(S.ro).filter(id=>id!==moi.id&&S.jo.some(j=>j[0]===id)),sig=f.u+ids.join();
    if(C.dataset.sig!==sig){C.dataset.sig=sig;C.replaceChildren();for(const id of ids){const b=el('button'),i=el('i'),r=S.ro[id];b.type='button';b.dataset.id=id;i.style.background=coulDe(id);const quoi=[...r.v.map(q=>film.voix[q].nom),...r.p.map(p=>film.pistes[p].nom)].join(', ');const sp=el('span',nomDe(id));sp.append(el('br'),el('small',quoi));b.append(i,sp);b.onclick=()=>{coeur=id;vib(25);agit({t:'coeur',q:id});suit()};C.append(b)}}
    for(const b of C.children)b.setAttribute('aria-pressed',String(b.dataset.id===coeur));
    A.textContent=fini?'On attend les autres…':f.no<f.tot?'Film suivant':'Voir le palmarès';A.disabled=fini;X.textContent='Revoir le film';X.hidden=false;montre(...(ids.length?['choix']:[]),'action','autre');return}
  if(ph==='fin'){$('titre').textContent='Le palmarès';$('texte').textContent='';const O=$('rang');O.replaceChildren();for(const[id,n,tr]of S.pal){const li=el('li'),i=el('i'),sp=el('span',nomDe(id));i.style.background=coulDe(id);if(tr)sp.append(el('br'),el('small','★ '+tr));li.append(i,sp,el('b',n+' ♥'));if(id===moi.id){li.className='je';if(tr)$('texte').textContent='Ton trophée : '+tr+' !'}O.append(li)}
    A.textContent='Nouvelle séance';A.disabled=false;montre('rang','action');return}
  montre()}
/* pendant la prise : le prompteur, image par image */
const fmt=c=>c.type==='voix'?(c.n||'… invente ! …'):c.n;
function prompteur(){requestAnimationFrame(prompteur);if(!entre)return;if(S&&S.ph==='attente'&&MIC.ok)$('jauge').firstElementChild.style.width=Math.round(MIC.niv*100)+'%';
  /* la prise s'arrête une demi-seconde après la dernière image (ou tout de suite si l'écran a coupé avant la fin) */
  if(PRISE.on){const f=S&&S.f;if(!f||f.u!==PRISE.u||!['clap','prise','coupe'].includes(S.ph))PRISE.on=false;else{const t=now()+decalage()-f.T0,d=FILMS[f.i].duree;if(t>d+APRES_FILM+.05||(S.ph==='coupe'&&t<d-1))finPrise()}}
  if(!S||!S.f||!['clap','prise'].includes(S.ph))return;$('rec').style.setProperty('--niv',MIC.ok?MIC.niv.toFixed(2):0);
  const f=S.f,film=FILMS[f.i],t=now()+decalage()-f.T0,P=monRole();
  if(!f.rep&&MIC.ok&&S.ro[moi.id]&&!PRISE.on&&PRISE.u!==f.u&&t<film.duree)debutePrise(f);
  const R=$('replique'),rec=$('rec');if(!P||!P.C.length){R.className='vide';$('rQuand').textContent='';$('rTexte').className='';$('rTexte').textContent=typo('Regarde l’écran : tu votes à la fin.');$('rAide').textContent='';$('rBarre').style.width='0';$('suivant').textContent='';rec.className='';rec.lastElementChild.textContent='Spectateur';return}
  const dans=!f.rep&&PRISE.on&&P.F.some(([a,b,c])=>t>=a&&(t<=b||(t<=c&&MIC.niv>.45)));rec.className=dans?'on':'';rec.lastElementChild.textContent=f.rep?'Répétition : rien n’est enregistré':dans?'Ça enregistre':t<0?'Le micro s’allume à ton tour':'Micro en attente';
  /* la réplique en cours, sinon la prochaine */
  const C=P.C;let i=C.findIndex(c=>t<c.t+c.d+.15);if(i<0){R.className='vide';$('rQuand').textContent='';$('rTexte').className='';$('rTexte').textContent=typo('C’est dans la boîte !');$('rAide').textContent='';$('rBarre').style.width='0';$('suivant').textContent='';return}
  const c=C[i],av=c.t-t,go=av<=0;/* pas de vibreur pendant la prise : il s'entendrait dans le micro, plus fort que la voix */
  R.className=go?'go':av<1.2?'':'attend';$('rQuand').textContent=go?(c.type==='voix'?'À toi, parle !':'Maintenant !'):av>9?'Ton tour arrive plus tard':'Dans '+Math.ceil(av)+' s';
  const T=$('rTexte'),txt=typo(fmt(c));if(T.textContent!==txt){T.textContent=txt;T.className=c.type==='bruit'?'bruit':''}
  const ton=S.ro[moi.id].ton;$('rAide').textContent=typo(c.type==='bruit'?c.a:ton>=0?'Ton imposé : '+TONS[ton]:film.voix[c.q].nom);
  $('rBarre').style.width=(go?clamp((t-c.t)/c.d,0,1)*100:0)+'%';
  const s=C[i+1];$('suivant').textContent=s?typo('Ensuite : '+fmt(s)):''}
prompteur();
/* le niveau du micro part vers l'écran pendant l'accueil (il fait danser la jauge à côté du prénom) */
let dNiv=-1;setInterval(()=>{if(!entre||!S||S.ph!=='attente'||!MIC.ok)return;const v=Math.round(MIC.niv*9);if(v!==dNiv){dNiv=v;vif({nv:v})}},180);
setInterval(()=>{if(entre)suit()},500);
addEventListener('pagehide',()=>{if(entre)publie('/a/',{t:'quitte',k:'q'+Date.now()})});
/* pour les essais */
window.MANETTE={MIC,PRISE,ENVOI,id:moi.id,decalage,get S(){return S},get dec(){return dec},get dc(){return dc},get client(){return client},get direct(){return direct_()},get secret(){return!!secret}};
}
