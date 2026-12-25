/* Le répondeur catastrophe : la page du téléphone. Elle sert de combiné (le micro), d'aide-mémoire (les trois mots à placer),
   de pense-bête pendant l'écoute (on touche les mots entendus) et de bulletin de vote.
   Le micro reste ouvert pendant le jeu, mais seul le message laissé après le bip est gardé : il part vers l'écran par la liaison
   directe ; si elle n'existe pas, par le relais mais chiffré (voir voie.js). Le téléphone ne fait jamais de bruit : tout s'entend sur l'écran.
   Réglages à retoucher après essai : RETARD_MICRO (temps que met le son pour traverser le téléphone), AVANCE (marge gardée avant le
   début officiel, pour ne pas manger la première syllabe), en secondes. */
{
const RETARD_MICRO=.04,AVANCE=.12,MIN_RACCROCHE=3;
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*12|0))};ls('cn_id',moi.id);if(!(moi.c>=0&&moi.c<12))moi.c=0;
const el=(t,txt,cl)=>{const e=document.createElement(t);if(txt!==undefined)e.textContent=typo(txt);if(cl)e.className=cl;return e};
let S=null,vu=0,tRef=0,entre=false,plein=false;
/* ce que j'ai fait à l'étape en cours, affiché tout de suite sans attendre l'écran */
let lance=false,pret=false,suivant=false,raccroche=false,monVote=null,cle='';const dits=new Set(),entendus=new Set();

/* ---------- entrée ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,c],i)=>{const b=el('button');b.type='button';b.style.background=c;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;coche()};$('couleurs').append(b)});
const coche=()=>{[...$('couleurs').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===moi.c)));document.body.style.setProperty('--moi',COULEURS[moi.c][1])};coche();
if(!code){$('avis').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();$('avis').textContent='Écris ton prénom : il s’affichera sur le grand écran.';return}moi.n=n;ls('cn_nom',n);ls('cn_coul',moi.c);entre=true;
  ouvreMicro();$('accueil').classList.remove('on');$('jeu').classList.add('on');scrollTo(0,0);connecte(pref,0);suit();eveil()};
async function eveil(){try{if('wakeLock'in navigator&&entre)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){coucou();eveil();reveilMicro()}});

/* ---------- le micro ---------- */
const MIC={ctx:null,flux:null,ok:false,refus:false,niv:0,fe:48000,cal:null,cals:[]};
/* PRISE : ce que le micro capte depuis la sonnerie. Seule la partie qui suit le bip sera gardée et envoyée. */
const PRISE={on:false,u:'',blocs:[],n:0,f0:null,a:0,acc:0};
async function ouvreMicro(){if(MIC.ok||MIC.ouvre)return;MIC.ouvre=true;MIC.refus=false;
  try{if(!MIC.ctx){const A=window.AudioContext||window.webkitAudioContext;MIC.ctx=new A({latencyHint:'interactive'})}MIC.ctx.resume().catch(()=>{});
    /* de la parole seulement : on laisse le téléphone remonter une voix faible et atténuer le bruit de la pièce */
    MIC.flux=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:true,autoGainControl:true,channelCount:1},video:false});
    const ctx=MIC.ctx,src=ctx.createMediaStreamSource(MIC.flux),muet=ctx.createGain();muet.gain.value=0;MIC.fe=ctx.sampleRate;let n;
    try{MIC.src&&MIC.src.disconnect();MIC.noeud&&MIC.noeud.disconnect()}catch(e){}
    try{if(!MIC.module){await ctx.audioWorklet.addModule('capte.js');MIC.module=true}n=new AudioWorkletNode(ctx,'capte',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,channelCountMode:'explicit'});n.port.onmessage=e=>bloc(e.data.s,e.data.f)}
    catch(e){/* vieux navigateur : même travail dans la page */let f=null;n=ctx.createScriptProcessor(2048,1,1);n.onaudioprocess=ev=>{const s=new Float32Array(ev.inputBuffer.getChannelData(0));if(f===null)f=Math.round(ctx.currentTime*ctx.sampleRate);bloc(s,f);f+=s.length}}
    src.connect(n);n.connect(muet);muet.connect(ctx.destination);MIC.ok=true;MIC.perdu=false;MIC.src=src;MIC.noeud=n;
    /* le micro coupé par le téléphone (un appel, la page mise de côté) : on le rouvre au premier toucher ou au retour sur la page */
    const flux=MIC.flux;for(const t of flux.getTracks())t.onended=()=>{if(MIC.flux!==flux)return;MIC.ok=false;MIC.perdu=true;coucou();suit()}}
  catch(e){MIC.ok=false;MIC.refus=true}
  MIC.ouvre=false;coucou();suit()}
const reveilMicro=()=>{if(MIC.ctx&&MIC.ctx.state!=='running')MIC.ctx.resume().catch(()=>{});if(MIC.perdu&&!MIC.ok)ouvreMicro()};
addEventListener('pointerdown',reveilMicro,{passive:true});
$('microOui').onclick=ouvreMicro;
/* un bloc d'échantillons du micro (f = numéro du premier, dans l'horloge audio) */
function bloc(s,f){MIC.tBloc=now();const fe=MIC.fe,d=now()-(f+s.length)/fe;MIC.cals.push(d);if(MIC.cals.length>120)MIC.cals.shift();MIC.cal=Math.min(...MIC.cals);
  let q=0;for(let i=0;i<s.length;i+=4)q+=s[i]*s[i];const db=10*Math.log10(q/(s.length/4)+1e-10),v=clamp((db+52)/42,0,1);MIC.niv=v>MIC.niv?v:MIC.niv*.8+v*.2;
  if(!PRISE.on||PRISE.n>VOIE.FE*75)return;if(PRISE.f0===null){PRISE.f0=f;PRISE.a=0;PRISE.acc=0}
  /* ramené à 24 000 échantillons par seconde : chaque échantillon gardé est la moyenne de ceux qu'il recouvre */
  const r=fe/VOIE.FE,o=new Int16Array(Math.ceil(s.length/r)+2);let n=0;
  for(let i=0;i<s.length;i++){let deb=i;for(;;){const borne=PRISE.a+r;if(borne<=i+1){PRISE.acc+=s[i]*(borne-deb);const v=PRISE.acc/r;o[n++]=v>1?32767:v<-1?-32768:Math.round(v*32767);PRISE.acc=0;PRISE.a=borne;deb=borne;if(deb>=i+1-1e-9)break}else{PRISE.acc+=s[i]*(i+1-deb);break}}}
  PRISE.a-=s.length;PRISE.blocs.push(o.subarray(0,n));PRISE.n+=n}

/* ---------- relais, clé secrète, liaison directe ---------- */
let client=null,ok=false,mesCles=null,secret=null,pubEcran='';const attente=new Map();
if(VOIE.sur)VOIE.cles().then(k=>{mesCles=k;coucou()}).catch(()=>{});
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(c!==client)return;if(t.endsWith('/e')){if(!m||!Array.isArray(m.jo))return;S=m;vu=now();tRef=now()+m.t;if(m.jo.some(j=>j[0]===moi.id))plein=false;if(dec===null&&typeof m.h==='number')decGros=m.h-now();suit()}else recoit(m)},e=>{if(c!==client)return;if(e==='ok'){ok=true;coucou()}else ok=false});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&!ok&&essai<L.length*4)connecte(i+1,essai+1)},8000)}
function recoit(m){if(!m)return;if(m.plein)plein=true;if(m.k)attente.delete(m.k);
  if(m.sdp&&pc&&m.kd===kSig)pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{});
  if(typeof m.cle==='string'&&m.cle!==pubEcran&&mesCles){pubEcran=m.cle;VOIE.secret(mesCles.prive,m.cle).then(s=>{secret=s;coucou()}).catch(()=>{})}
  if(typeof m.z==='number')pong(m);
  if(Array.isArray(m.vu)&&ENVOI.u===m.vu[0])ENVOI.recu=true;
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
let dPing=0;setInterval(()=>{if(!entre||ENVOI.cours)return;const t=now();if(t-dPing>(pings.length<6?.6:3)){dPing=t;vif({y:t})}},200);
const decalage=()=>dec??decGros??0;

/* ---------- mon message ---------- */
const monAppel=()=>S&&S.r?S.r.ap.find(a=>a.i===moi.id):null;
const ENVOI={u:'',x:null,recu:false,cours:false,dur:0,essais:0,t0:0},ESSAIS=9;/* dix envois au plus par message */
function debutePrise(a){PRISE.on=true;PRISE.u=a.u;PRISE.blocs=[];PRISE.n=0;PRISE.f0=null;PRISE.deb=null;PRISE.fin=null;if(MIC.ctx&&MIC.ctx.state!=='running')MIC.ctx.resume().catch(()=>{})}
function abandonne(){PRISE.on=false;PRISE.blocs=[];PRISE.n=0}
/* on raccroche : on ne garde que ce qui a été dit entre le bip (deb) et maintenant, puis on l'envoie */
function finPrise(){if(!PRISE.on)return;PRISE.on=false;const u=PRISE.u,FE=VOIE.FE;let x=new Int16Array(Math.round(FE*.2));
  if(PRISE.f0!==null&&PRISE.n&&PRISE.deb!==null){const tout=new Int16Array(PRISE.n);let p=0;for(const b of PRISE.blocs){tout.set(b,p);p+=b.length}
    const t0=PRISE.f0/MIC.fe+(MIC.cal??0)-RETARD_MICRO,/* instant, à ma montre, du premier échantillon */i0=clamp(Math.round((PRISE.deb-AVANCE-t0)*FE),0,tout.length),i1=clamp(Math.round(((PRISE.fin??now())-t0)*FE),i0,tout.length);
    if(i1-i0>FE*.2)x=tout.slice(i0,Math.min(i1,i0+FE*58))}
  PRISE.blocs=[];PRISE.n=0;ENVOI.u=u;ENVOI.x=x;ENVOI.recu=false;ENVOI.essais=0;ENVOI.t0=now();ENVOI.dur=x.length/FE;envoie(0)}
/* Par le relais, le message est chiffré UNE fois puis découpé : un morceau perdu est comblé par le renvoi suivant (les morceaux de
   deux chiffrements différents ne se recollent pas). Si la liaison directe a pris le message sans que l'écran accuse réception,
   l'essai suivant passe par le relais, et ainsi de suite en alternant. */
async function envoie(tour){if(ENVOI.cours||ENVOI.recu||!ENVOI.x)return;ENVOI.cours=true;const u=ENVOI.u,c=ENVOI.x,e={u,i:0,n:1,a:0};let fait=false;
  try{
    /* liaison directe : le son tel quel si l'écran est tout près (même réseau), allégé quatre fois si la liaison passe par Internet
       (téléphone en 4G) : sinon un long message mettrait trop de temps à arriver */
    if(direct_()&&(tour%2===0||!secret)){const loin=window.MANETTE.loin??(!pings.length||Math.min(...pings.map(p=>p.rtt))>.035);
      try{await VOIE.envoieDirect(dc,loin?VOIE.paquet({...e,c:'adpcm',h:1,nb:c.length},VOIE.adpcm(c)):VOIE.paquet({...e,c:'pcm',nb:c.length},VOIE.pcm(c)));fait=true}catch(_){}}
    if(!fait&&secret&&client&&ok){if(!ENVOI.o||ENVOI.oU!==u||ENVOI.oCle!==pubEcran){const x=VOIE.vers16(c);ENVOI.o=await VOIE.chiffre(secret,VOIE.paquet({...e,c:'adpcm',nb:x.length},VOIE.adpcm(x)));ENVOI.oU=u;ENVOI.oCle=pubEcran}
      const o=ENVOI.o,T=6600,nm=Math.ceil(o.length/T);fait=true;
      for(let j=0;j<nm&&ENVOI.u===u&&!ENVOI.recu;j++){client.publish(SUJET+code+'/d/'+moi.id,JSON.stringify({id:moi.id,v:[u,0,j,nm,VOIE.b64(o.subarray(j*T,(j+1)*T))]}),{qos:0});await new Promise(r=>setTimeout(r,35))}}}
  catch(_){}finally{ENVOI.cours=false}
  if(fait)ENVOI.essais=(ENVOI.essais||0)+1;
  /* ce qui n'a pas été reçu repart, tant que l'écran peut encore le passer (il écoute d'abord les messages déjà arrivés). Un essai
     qui n'a rien pu envoyer, liaison coupée, ne compte pas : on réessaie vite. */
  setTimeout(()=>{const a=monAppel();if(ENVOI.u===u&&!ENVOI.recu&&tour<ESSAIS&&now()-ENVOI.t0<90&&a&&a.u===u&&['prise','envoi','ecoute'].includes(S.ph))envoie(fait?tour+1:tour)},fait?2600:900);suit()}
/* La surveillance tourne à chaque image, et deux fois par seconde même si le téléphone n'affiche plus rien.
   frais : l'écran a donné de ses nouvelles il y a moins de 12 s. Si la liaison flanche pendant qu'on parle, on continue d'enregistrer
   jusqu'à la fin du temps : le message partira dès qu'elle reviendra. */
function veille(){requestAnimationFrame(veille);garde()}
setInterval(()=>garde(),500);
function garde(){if(!entre)return;if(S&&S.ph==='attente'&&MIC.ok)$('jauge').firstElementChild.style.width=Math.round(MIC.niv*100)+'%';
  const a=monAppel(),frais=!!S&&now()-vu<12,ph=S?S.ph:'';
  /* le micro s'est endormi (plus rien depuis une seconde) : on le réveille */
  if(MIC.ok&&MIC.ctx&&MIC.ctx.state!=='running'&&now()-(MIC.tBloc??-9)>1&&now()-(MIC.tRev??-9)>1){MIC.tRev=now();MIC.ctx.resume().catch(()=>{})}
  /* le micro tourne dès la sonnerie, mais rien n'est gardé avant le bip */
  if(a&&frais&&MIC.ok&&!PRISE.on&&PRISE.u!==a.u&&(ph==='sonne'||(ph==='prise'&&tRef-now()>2)))debutePrise(a);
  if(!PRISE.on)return;
  if(!a||a.u!==PRISE.u||!['sonne','prise','envoi'].includes(ph))return abandonne();
  if(ph==='sonne'){if(now()-vu>45)abandonne();return}
  /* On n'a jamais su quand le bip a sonné (la liaison est revenue après la fin) : on garde la fin de ce que le micro a pris. */
  if(ph==='envoi'&&PRISE.deb===null)PRISE.deb=now()-S.r.d-1;
  /* Le début officiel de l'enregistrement, à ma montre. Deux façons de le connaître : l'heure du bip donnée par l'écran (précise si
     les deux horloges sont bien calées) et le temps restant qu'il annonce (juste à un délai de réseau près). Si elles ne sont pas
     d'accord à une seconde près, les horloges sont mal calées : on croit le temps restant. Un téléphone qui l'apprend en retard
     remonte ainsi jusqu'au bip au lieu de perdre le début du message. */
  if(PRISE.deb===null){const T0=typeof S.r.T0==='number'?S.r.T0-decalage():null,est=tRef-S.r.d-.1;PRISE.deb=Math.min(now(),T0!==null&&Math.abs(T0-est)<1?T0:est)}
  if(ph==='envoi'){PRISE.fin=Math.min(now(),PRISE.deb+S.r.d);return finPrise()}
  const reste=tRef-now();$('duree').firstElementChild.style.width=clamp(reste/S.r.d,0,1)*100+'%';
  if(reste<=0)finPrise()}
veille();

/* ---------- l'affichage ---------- */
/* jamais de vibreur pendant qu'on enregistre : il s'entend dans le micro */
$('action').onclick=()=>{const ph=S&&S.ph;if(ph!=='prise')vib(25);
  if(ph==='attente'){lance=true;agit({t:'go'})}else if(ph==='situation'){pret=true;agit({t:'pret'})}
  else if(ph==='prise'){if(PRISE.on&&PRISE.deb!==null){raccroche=true;PRISE.fin=now();agit({t:'fini'});finPrise()}}
  else if(ph==='resultat'){suivant=true;agit({t:'suite'})}else if(ph==='fin'){agit({t:'rejoue'})}suit()};
const BLOCS=['micro','rec','duree','fiche','mots','ton','envoi','choix','bilan','rang','note','action'];
const montre=(...ids)=>{for(const i of BLOCS)$(i).hidden=!ids.includes(i)};
const nomDe=id=>{const j=S.jo.find(j=>j[0]===id);return j?j[1]:'?'},coulDe=id=>{const j=S.jo.find(j=>j[0]===id);return COULEURS[j?j[2]:0][1]};
const article=q=>/^(Le |La |Les |L'|L’)/.test(q)?'chez '+q.charAt(0).toLowerCase()+q.slice(1):'chez '+q;
/* la fiche de la situation */
function fiche(Sit,moi_){const F=$('fiche'),sig=Sit.q+(moi_?1:0);if(F.dataset.sig===sig)return;F.dataset.sig=sig;F.replaceChildren();
  F.append(el('small',moi_?'Tu appelles':'Ils appellent'),el('b',Sit.q),el('small',moi_?'À te faire pardonner':'À se faire pardonner'),el('span',Sit.f))}
/* les trois mots : en aide-mémoire (on les barre soi-même une fois placés) ou en boutons pendant l'écoute */
function mots(a,mode,titre){const Mo=$('mots'),sig=a.u+mode+titre;if(Mo.dataset.sig!==sig){Mo.dataset.sig=sig;Mo.replaceChildren(el('small',titre));
    a.m.forEach((m,i)=>{const b=el(mode==='lit'?'div':'button',m,'mot');if(mode!=='lit'){b.type='button';b.onclick=()=>{vib(20);
        if(mode==='memo'){dits.has(i)?dits.delete(i):dits.add(i)}else if(!entendus.has(i)){entendus.add(i);agit({t:'mot',u:a.u,i})}suit()}}Mo.append(b)})}
  [...Mo.children].slice(1).forEach((b,i)=>{if(mode==='memo')b.classList.toggle('dit',dits.has(i));
    if(mode==='ecoute'){b.setAttribute('aria-pressed',String(entendus.has(i)));b.disabled=!['joue','apres'].includes(S.r.e.st)}
    if(mode==='lit'||mode==='ecoute')b.classList.toggle('ok',!!a.o[i])})}
function ton(a){const T=$('ton');if(a.t<0){T.hidden=true;return false}const sig='t'+a.t;if(T.dataset.sig!==sig){T.dataset.sig=sig;T.replaceChildren(el('small','Ton imposé : message à laisser'),el('b',TONS[a.t]))}return true}
function suit(){if(!entre)return;$('bNom').textContent=moi.n;$('bLien').textContent=!ok?'connexion…':direct_()?'liaison directe':'par le relais';
  const Ti=$('titre'),Te=$('texte'),A=$('action'),N=$('note');
  if(!S||now()-vu>12){Ti.textContent=ok?'On cherche le répondeur…':'Connexion…';Te.textContent=plein?'La ligne est complète pour l’instant.':'Garde cette page ouverte.';$('temps').textContent='';montre();return}
  const ph=S.ph,R=S.r,a=monAppel(),Sit=R?SITUATIONS[R.s]:null,k=ph+(R?R.no+'|'+(R.e?R.e.u:''):'')+S.k;
  if(k!==cle){cle=k;if(ph!=='situation')pret=false;if(ph!=='resultat')suivant=false;if(ph!=='attente')lance=false;if(ph!=='vote')monVote=null;if(!['prise','envoi'].includes(ph))raccroche=false;if(ph==='manche'||ph==='attente')dits.clear();entendus.clear();scrollTo(0,0);if(['situation','sonne','vote'].includes(ph))vib(60)}
  const r=Math.max(0,Math.ceil(tRef-now()));$('temps').textContent=S.t>0&&['attente','situation','prise','vote'].includes(ph)?r:'';
  const inscrit=S.jo.some(j=>j[0]===moi.id);
  if(plein&&!inscrit){Ti.textContent='Ligne complète';Te.textContent='Douze téléphones, c’est le maximum. Une place se libère dès que quelqu’un s’en va.';montre();return}
  if(ph==='attente'){Ti.textContent='Essai micro';Te.textContent=S.jo.length<2?'On attend les autres. On peut aussi jouer seul, pour essayer.':'Tout le monde est là ? Un seul appui lance la partie pour tous.';
    $('microAvis').textContent=MIC.ok?'Parle : la jauge doit bouger, ici et autour de ton prénom sur l’écran.':MIC.refus?'Micro refusé. Sans lui tu peux écouter, traquer les mots et voter. Pour laisser des messages : autorise le micro dans les réglages du navigateur, puis appuie ici.':'Ouverture du micro…';$('microOui').hidden=MIC.ok||!MIC.refus;
    A.className='gros';A.textContent=lance||S.dep?'C’est parti…':'Lancer la partie';A.disabled=lance||!!S.dep;montre('micro','action');return}
  if(ph==='fin'){Ti.textContent='Le palmarès';const g=S.gage&&S.gage.ids.includes(moi.id);Te.textContent=g?'Dernier au classement : tu as un gage !':'';const O=$('rang');O.replaceChildren();for(const[id,n]of S.pal||[]){const li=el('li'),i=el('i');i.style.background=coulDe(id);li.append(i,el('span',nomDe(id)),el('b',n+' pts'));if(id===moi.id)li.className='je';O.append(li)}
    N.textContent=g?typo('Ton gage : '+S.gage.t):'';A.className='gros';A.textContent='Nouvelle partie';A.disabled=false;montre('rang',...(g?['note']:[]),'action');return}
  if(ph==='rappel'){Ti.textContent='Le message de la soirée';Te.textContent=S.top===moi.id?'C’est le tien ! Écoute le grand écran.':'On le réécoute, pour le plaisir : regarde le grand écran.';montre();return}
  if(!R||!Sit){Ti.textContent='Le répondeur catastrophe';Te.textContent='';montre();return}
  const niv=NIVEAUX[R.nv-1];
  if(ph==='manche'){Ti.textContent='Manche '+R.no+' sur '+R.tot;Te.textContent=typo(niv.n+'. '+niv.r);montre();return}
  if(ph==='situation'){
    if(a){Ti.textContent='Prépare ton excuse';Te.textContent='Tu laisseras ton message après le bip. Glisse ces trois mots dedans, l’air de rien.';fiche(Sit,1);mots(a,'lit','Tes trois mots à placer');const t=ton(a);A.className='gros';A.textContent=pret?'Prêt !':'Je suis prêt';A.disabled=pret;
      N.textContent=MIC.ok?'':'Ton micro n’est pas ouvert : ton message sera vide. Touche « Activer mon micro » à la prochaine partie.';montre('fiche','mots',...(t?['ton']:[]),...(MIC.ok?[]:['note']),'action')}
    else{Ti.textContent='Cette manche, tu écoutes';Te.textContent=MIC.ok?'Les autres préparent leur excuse. Tu traqueras leurs trois mots, puis tu voteras.':'Sans micro, tu écoutes : tu traqueras les trois mots de chacun, puis tu voteras.';fiche(Sit,0);montre('fiche')}return}
  if(ph==='sonne'){Ti.textContent='Ça sonne…';
    if(a){Te.textContent='Tiens ton téléphone près de ta bouche. Tout le monde parle en même temps, après le bip.';mots(a,'memo','Tes trois mots (touche-les une fois placés)');const t=ton(a);$('rec').className='';$('rec').lastElementChild.textContent='Attends le bip';montre('rec','mots',...(t?['ton']:[]))}
    else{Te.textContent='Les autres vont parler au répondeur, tous en même temps. Chut !';montre()}return}
  if(ph==='prise'||ph==='envoi'){
    if(!a){Ti.textContent=ph==='prise'?'Chut, ils parlent !':'On rembobine…';Te.textContent=ph==='prise'?'Chacun laisse son message. Tu les écouteras juste après.':'Les messages arrivent sur le répondeur.';montre();return}
    const parti=ENVOI.u===a.u&&!PRISE.on;
    if(ph==='prise'&&PRISE.on&&PRISE.u===a.u){Ti.textContent='Parle !';Te.textContent='';$('rec').className='on';$('rec').lastElementChild.textContent='Ça enregistre';mots(a,'memo','Tes trois mots (touche-les une fois placés)');const t=ton(a);
      A.className='gros rouge';A.textContent='J’ai fini, je raccroche';A.disabled=raccroche||R.d-(tRef-now())<MIN_RACCROCHE;montre('rec','duree','mots',...(t?['ton']:[]),'action');return}
    if(!parti){Ti.textContent=MIC.ok?'Trop tard !':'Pas de micro';Te.textContent=MIC.ok?'Le bip est passé sans toi : tu laisseras ton message à la prochaine manche.':'Ton micro n’est pas ouvert : le répondeur n’entendra rien de toi cette fois.';montre();return}
    Ti.textContent='Raccroché !';const recu=ENVOI.recu||a.f===1&&a.c!==-1;Te.textContent=recu?'Ton message est dans la boîte. On les écoute dans un instant…':'Envoi de ton message au répondeur…';$('envoi').firstElementChild.style.width=recu?'100%':'45%';montre('envoi');return}
  if(ph==='ecoute'&&R.e){const e=R.e,b=R.ap.find(x=>x.u===e.u),mien=e.i===moi.id,seul=S.jo.length<2;if(!b){montre();return}
    Ti.textContent='Message '+(e.k+1)+' sur '+e.n;
    if(e.st==='vide'){Te.textContent=typo(mien?'Le répondeur n’a rien entendu de toi…':nomDe(e.i)+' n’a rien laissé sur le répondeur.');montre();return}
    if(mien&&!seul){Te.textContent='C’est le tien ! Les autres traquent tes trois mots.';mots(b,'lit','Tes mots : coché = entendu par la salle');montre('mots');return}
    Te.textContent=typo(e.st==='carte'?(mien?'Ton message arrive. Touche les mots que tu as bien placés.':nomDe(e.i)+' s’excuse '+article(Sit.q)+'. Ouvre grand tes oreilles…'):'Touche chaque mot dès que tu l’entends.');
    mots(b,'ecoute',mien?'Tes trois mots':'Les trois mots de '+nomDe(e.i));montre('mots');return}
  if(ph==='vote'){const L=R.ap.filter(x=>x.c===1&&x.i!==moi.id),C=$('choix');
    if(!L.length){Ti.textContent='La salle vote';Te.textContent='Les autres choisissent l’excuse qu’ils acceptent. Suspense…';montre();return}
    Ti.textContent='Quelle excuse acceptes-tu ?';Te.textContent=monVote?'C’est noté. Tu peux encore changer d’avis.':'Une seule sera pardonnée : choisis ta préférée (pas la tienne).';const sig=R.no+'|'+L.map(x=>x.u).join();
    if(C.dataset.sig!==sig){C.dataset.sig=sig;C.replaceChildren();for(const x of L){const bt=el('button'),i=el('i'),sp=el('span',nomDe(x.i));bt.type='button';bt.dataset.id=x.i;i.style.background=coulDe(x.i);sp.append(el('small',x.m.join(' · ')));bt.append(i,sp);bt.onclick=()=>{monVote=x.i;vib(25);agit({t:'vote',q:x.i});suit()};C.append(bt)}}
    for(const bt of C.children)bt.setAttribute('aria-pressed',String(bt.dataset.id===monVote));montre('choix');return}
  if(ph==='resultat'){const dernier=R.no>=R.tot,attendre=tRef-now()>7.5;Ti.textContent='Le verdict';
    A.className='gros';A.textContent=suivant?'On attend les autres…':dernier?'Voir le palmarès':'Manche suivante';A.disabled=suivant;
    if(attendre){Te.textContent='Regarde le grand écran : les coups de tampon tombent.';montre();return}
    const B=$('bilan'),je=S.jo.find(j=>j[0]===moi.id);
    if(a){const n=a.o.filter(Boolean).length;Te.textContent='';B.replaceChildren();const tp=el('span',a.b||(a.c!==1?'Message vide':a.g?ACCEPTE:'À revoir'),'tampon'+(a.g?' oui':''));const ul=el('ul'),li=(t,v,cl)=>{const l=el('li',undefined,cl);l.append(el('span',t),el('b',v));ul.append(l)};
      li('Mots entendus',n+' sur 3');if(a.v)li('Voix de la salle',String(a.v));li('Cette manche','+ '+a.x+' pts');if(je)li('Ton total',je[6]+' pts','total');B.append(tp,ul);montre('bilan','action')}
    else{Te.textContent=je?typo('Ton total : '+je[6]+' pts.'):'';montre('action')}return}
  Ti.textContent='Le répondeur catastrophe';Te.textContent='';montre()}
/* le niveau du micro part vers l'écran pendant l'accueil et pendant mon message (il fait danser les voyants du répondeur) */
let dNiv=-1;setInterval(()=>{if(!entre||!S||!MIC.ok)return;if(!(S.ph==='attente'||(S.ph==='prise'&&PRISE.on)))return;const v=Math.round(MIC.niv*9);if(v!==dNiv){dNiv=v;vif({nv:v})}},180);
setInterval(()=>{if(entre)suit()},400);
addEventListener('pagehide',()=>{if(entre)publie('/a/',{t:'quitte',k:'q'+Date.now()})});
/* pour les essais */
window.MANETTE={loin:null,/* pour le banc : true force le son allégé sur la liaison directe */MIC,PRISE,ENVOI,get S(){return S},get dec(){return dec},get direct(){return direct_()},get secret(){return!!secret},get appel(){return monAppel()}};
}
