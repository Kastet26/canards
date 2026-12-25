/* La boîte à rythmes : la page du téléphone. Elle sert de micro, de pads et de bulletin de vote.
   Le micro n'enregistre que pendant une prise : on appuie sur le bouton rouge, « Prêt… », puis une ou deux secondes pour faire son
   son. Le téléphone ne garde que le son lui-même (le silence autour est coupé), on peut le réécouter, le refaire, puis le garder :
   il part alors vers l'écran par la liaison directe ; si elle n'existe pas, par le relais mais chiffré (voir voie.js).
   Pendant le morceau, les pads du téléphone s'allument avec les sons du joueur ; pendant « le bœuf », on tape dessus pour jouer.
   Réglage à retoucher après essai : SEUIL (en dessous, c'est le silence : on n'a rien entendu). Une prise faible n'est jamais refusée
   pour sa faiblesse, seulement si elle ne sort pas du bruit de la pièce (decoupe, dans morceaux.js). */
{
const SEUIL=.0012,PRET=.55,/* le temps de « Prêt… » */SAUTE=.28;/* on n'écoute pas le début : c'est le bruit du doigt sur l'écran */
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const typo=t=>String(t).replace(/ ([?!:;»])/g,'\u202f$1').replace(/« /g,'«\u202f');
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*12|0))};ls('cn_id',moi.id);if(!(moi.c>=0&&moi.c<12))moi.c=0;
const el=(t,txt,cl)=>{const e=document.createElement(t);if(txt!==undefined)e.textContent=typo(txt);if(cl)e.className=cl;return e};
let S=null,vu=0,tRef=0,entre=false,plein=false;
/* ce que j'ai fait à l'étape en cours, affiché tout de suite sans attendre l'écran */
let lance=false,coeur=null,fini=false,cle='';

/* ---------- entrée ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,c],i)=>{const b=el('button');b.type='button';b.style.background=c;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;coche()};$('couleurs').append(b)});
/* les couleurs sombres (noir, marron) sont éclaircies pour rester lisibles sur le fond de la page */
const CLAIR={9:'#8b90ff',10:'#d08a45'};
const coche=()=>{[...$('couleurs').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===moi.c)));document.body.style.setProperty('--moi',CLAIR[moi.c]||COULEURS[moi.c][1])};coche();
if(!code){$('avis').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();$('avis').textContent='Écris ton prénom : il s’affichera sur le grand écran.';return}moi.n=n;ls('cn_nom',n);ls('cn_coul',moi.c);entre=true;
  ouvreMicro();$('accueil').classList.remove('on');$('jeu').classList.add('on');scrollTo(0,0);connecte(pref,0);suit();eveil()};
async function eveil(){try{if('wakeLock'in navigator&&entre)await navigator.wakeLock.request('screen')}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){coucou(true);eveil();if(MIC.ctx&&MIC.ctx.state!=='running')MIC.ctx.resume().catch(()=>{})}});

/* ---------- le micro ---------- */
const MIC={ctx:null,flux:null,ok:false,refus:false,niv:0,fe:48000};
const PRISE={on:false,i:-1,u:'',deb:0,pret:0,fin:0,blocs:[],n:0,a:0,acc:0};
/* un seul micro à la fois : deux appuis rapides (pendant la question du navigateur, par exemple) en ouvraient deux, et le son arrivait en double */
async function ouvreMicro(){if(MIC.ok||MIC.ouvre)return;MIC.ouvre=true;MIC.refus=false;
  try{if(!MIC.ctx){const A=window.AudioContext||window.webkitAudioContext;MIC.ctx=new A({latencyHint:'interactive'})}MIC.ctx.resume().catch(()=>{});
    /* le son brut : sans réducteur de bruit ni volume automatique, qui avaleraient un « tss » ou un « poum ». Un micro faible n'est pas un souci :
       chaque prise est remise à niveau toute seule dès le téléphone (finPrise), et seul le vrai silence est refusé */
    MIC.flux=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false,channelCount:1},video:false});
    const ctx=MIC.ctx,src=ctx.createMediaStreamSource(MIC.flux),muet=ctx.createGain();muet.gain.value=0;MIC.fe=ctx.sampleRate;let n;
    try{await ctx.audioWorklet.addModule('capte.js');n=new AudioWorkletNode(ctx,'capte',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,channelCountMode:'explicit'});n.port.onmessage=e=>bloc(e.data.s)}
    catch(e){/* vieux navigateur : même travail dans la page */n=ctx.createScriptProcessor(2048,1,1);n.onaudioprocess=ev=>bloc(new Float32Array(ev.inputBuffer.getChannelData(0)))}
    src.connect(n);n.connect(muet);muet.connect(ctx.destination);MIC.ok=true;MIC.src=src;MIC.noeud=n;
    for(const t of MIC.flux.getTracks())t.onended=()=>{MIC.ok=false;coucou(true);suit()}}
  catch(e){MIC.ok=false;MIC.refus=true}
  MIC.ouvre=false;coucou(true);suit()}
/* le micro s'est endormi (page passée derrière une autre appli, appel, micro repris par le téléphone) : on le ferme pour de bon, le prochain appui en rouvre un neuf */
function fermeMicro(){try{for(const t of MIC.flux.getTracks()){t.onended=null;t.stop()}}catch(e){}try{MIC.src.disconnect();MIC.noeud.disconnect()}catch(e){}MIC.ok=false;MIC.flux=null;MIC.reveils=(MIC.reveils||0)+1}
$('microOui').onclick=ouvreMicro;
/* un bloc d'échantillons du micro */
function bloc(s){const fe=MIC.fe;let q=0;for(let i=0;i<s.length;i+=4)q+=s[i]*s[i];const db=10*Math.log10(q/(s.length/4)+1e-10),v=clamp((db+52)/42,0,1);MIC.niv=v>MIC.niv?v:MIC.niv*.8+v*.2;
  if(!PRISE.on||now()<PRISE.deb)return;
  /* ramené à 24 000 échantillons par seconde : chaque échantillon gardé est la moyenne de ceux qu'il recouvre */
  const r=fe/VOIE.FE,o=new Int16Array(Math.ceil(s.length/r)+2);let n=0;
  for(let i=0;i<s.length;i++){let deb=i;for(;;){const borne=PRISE.a+r;if(borne<=i+1){PRISE.acc+=s[i]*(borne-deb);const v=PRISE.acc/r;o[n++]=v>1?32767:v<-1?-32768:Math.round(v*32767);PRISE.acc=0;PRISE.a=borne;deb=borne;if(deb>=i+1-1e-9)break}else{PRISE.acc+=s[i]*(i+1-deb);break}}}
  PRISE.a-=s.length;PRISE.blocs.push(o.subarray(0,n));PRISE.n+=n}

/* ---------- relais, clé secrète, liaison directe ---------- */
let client=null,ok=false,mesCles=null,secret=null,pubEcran='';const attente=new Map();
if(VOIE.sur)VOIE.cles().then(k=>{mesCles=k;coucou(true)}).catch(()=>{});
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(c!==client||!m)return;if(t.endsWith('/e')){if(!Array.isArray(m.jo))return;S=m;vu=now();tRef=now()+m.t;if(m.jo.some(j=>j[0]===moi.id))plein=false;if(dec===null&&typeof m.h==='number')decGros=m.h-now();suit()}else recoit(m)},e=>{if(c!==client)return;if(e==='ok'){ok=true;coucou(true)}else ok=false});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&!ok&&essai<L.length*4)connecte(i+1,essai+1)},8000)}
function recoit(m){if(m.plein)plein=true;if(m.k)attente.delete(m.k);
  if(m.sdp&&pc&&m.kd===kSig)pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{});
  if(typeof m.cle==='string'&&m.cle!==pubEcran&&mesCles){pubEcran=m.cle;VOIE.secret(mesCles.prive,m.cle).then(s=>{secret=s;coucou(true)}).catch(()=>{})}
  if(typeof m.z==='number')pong(m);
  if(Array.isArray(m.vu)&&m.vu[0]===uCour){const p=PR.get(m.vu[1]);if(p&&!p.ok){p.ok=true;coucou(true)}}
  suit()}
const publie=(g,m)=>{if(client&&ok)client.publish(SUJET+code+g+moi.id,JSON.stringify({id:moi.id,...m}),{qos:0})},
  direct_=()=>dc&&dc.readyState==='open',
  vif=m=>{const s=JSON.stringify({id:moi.id,...m});if(direct_())try{dc.send(s);return}catch(e){}if(client&&ok)client.publish(SUJET+code+'/d/'+moi.id,s,{qos:0})};
/* ce que l'écran doit encore attendre de moi : une prise en cours, ou un son pas encore arrivé */
const enAttente=()=>{let n=PRISE.on?1:0;for(const p of PR.values())if(p.etat==='ecoute'||(p.etat==='garde'&&!p.ok))n++;return n};
let dCou=0;const coucou=force=>{if(entre&&(force||now()-dCou>.4)){dCou=now();publie('/j/',{n:moi.n,c:moi.c,mi:MIC.ok?1:0,pub:mesCles?mesCles.pub:'',ck:secret?1:0,env:enAttente()});if(ok&&!pc)direct()}};
/* une action est répétée jusqu'à l'accusé de réception ; l'écran ne la compte qu'une fois */
function agit(m){const k=Math.random().toString(36).slice(2,12);attente.set(k,{m:{...m,k},t:now(),e:now()+10});publie('/a/',{n:moi.n,c:moi.c,...m,k})}
setInterval(()=>{for(const[k,a]of attente){if(now()>a.e)attente.delete(k);else if(now()-a.t>1.2){a.t=now();publie('/a/',{n:moi.n,c:moi.c,...a.m})}}},250);setInterval(()=>coucou(),3000);
let pc=null,dc=null,kSig='',tDirect=-99,vuDirect=0,sansRep=0;
async function direct(){if(!VOIE.directOk||pc||now()-tDirect<12)return;tDirect=now();try{const r=await VOIE.appelle();kSig=Math.random().toString(36).slice(2,9);pc=r.pc;dc=r.dc;
    dc.onmessage=e=>{vuDirect=now();sansRep=0;if(typeof e.data!=='string')return;let m;try{m=JSON.parse(e.data)}catch(_){return}if(m)recoit(m)};dc.onopen=()=>{pings.length=0;vuDirect=now();sansRep=0;suit()};dc.onclose=()=>{if(dc===r.dc)coupe()};
    client&&ok&&client.publish(SUJET+code+'/d/'+moi.id,JSON.stringify({id:moi.id,sdp:r.sdp,k:kSig}),{qos:0});const moiPc=pc;setTimeout(()=>{if(pc===moiPc&&!direct_())coupe()},9000)}catch(e){coupe()}}
function coupe(){try{pc&&pc.close()}catch(e){}pc=dc=null}

/* ---------- l'heure de l'écran ---------- */
/* heure de l'écran = now() + dec. On garde l'aller-retour le plus court des dernières mesures : c'est le plus juste. */
let dec=null,decGros=null;const pings=[];
function pong(m){const t=now(),rtt=t-m.z;if(rtt<0||rtt>3)return;pings.push({rtt,d:m.s+rtt/2-t,t});while(pings.length>14||(pings.length&&t-pings[0].t>120))pings.shift();dec=pings.reduce((a,b)=>b.rtt<a.rtt?b:a).d}
let dPing=0;setInterval(()=>{if(!entre||ENVOI.cours||PRISE.on)return;const t=now();if(t-dPing>(pings.length<6?.6:S&&S.ph==='morceau'?1.5:3)){dPing=t;
    /* une liaison directe peut rester « ouverte » sans plus rien transmettre : trois questions sans la moindre réponse en 6 s, on la ferme (le relais prend la suite, et on la rouvrira plus tard) */
    if(direct_()){if(sansRep>=3&&t-vuDirect>6){coupe();tDirect=t+30;sansRep=0;pings.length=0;suit()}else sansRep++}
    vif({y:t})}},200);
const decalage=()=>dec??decGros??0;

/* ---------- le morceau en cours : mes sons, la partition ---------- */
/* PR : pour chacune de mes pistes, {x: le son gardé (24 000 éch./s), etat: 'vide' | 'ecoute' | 'garde', ok: arrivé sur l'écran} */
const PR=new Map(),tapes=new Map();let uCour='',part=null,H=[],mes=[];
function morceau(){const f=S&&S.f;if(!f){uCour='';mes=[];part=null;PR.clear();return}
  if(f.u!==uCour){uCour=f.u;PR.clear();tapes.clear();PRISE.on=false;part=partition(f.st,f.P.length,{long:f.o[0],boeuf:f.o[1]});
    H=f.P.map((_,i)=>part.ev.filter(e=>e.i===i).map(e=>part.t(e.s)));mes=[];f.P.forEach((q,i)=>{if(q[0]===moi.id){mes.push(i);PR.set(i,{x:null,etat:'vide',ok:false,tEnv:-9,avis:''})}})}
  /* l'écran a déjà ce son (page rechargée, par exemple) */
  for(const i of mes){const p=PR.get(i);if(f.P[i][1]&&!p.ok){p.ok=true;p.etat='garde'}}}
const cur=()=>mes.find(i=>PR.get(i).etat!=='garde');
const tardif=()=>!!S&&(S.ph==='charge'||(S.ph==='enregistre'&&tRef-now()<1.2));

/* ---------- une prise ---------- */
$('rec').onclick=()=>{const i=cur();if(i===undefined||PRISE.on||!S||S.ph!=='enregistre')return;if(!MIC.ok){PR.get(i).avis='';ouvreMicro();return}vib(20);if(MIC.ctx.state!=='running')MIC.ctx.resume().catch(()=>{});
  const t=now();Object.assign(PRISE,{on:true,i,u:uCour,deb:t+SAUTE,pret:t+PRET,fin:t+PRET+ROLE[ROLES[i]].prise,blocs:[],n:0,a:0,acc:0});PR.get(i).avis='';etatRec='';studio()};
function finPrise(){PRISE.on=false;const i=PRISE.i,p=PR.get(i);if(!p||PRISE.u!==uCour||p.etat==='garde'){PRISE.blocs=[];return suit()}
  const x=new Int16Array(PRISE.n);let k=0;for(const b of PRISE.blocs){x.set(b,k);k+=b.length}PRISE.blocs=[];
  /* un micro qui marche souffle toujours un peu. Rien du tout (que des zéros), ou presque pas d'échantillons : il s'est endormi, et crier plus fort n'y changerait rien */
  let pic=0;for(let j=0;j<x.length;j++)if(Math.abs(x[j])>pic)pic=Math.abs(x[j]);
  if(pic<=1||x.length<(PRISE.fin-PRISE.deb)*VOIE.FE*.5){fermeMicro();p.x=null;p.etat='vide';p.avis='Ton micro s’était endormi. Appuie sur le bouton pour le réveiller.';vib([40,60,40]);coucou(true);return suit()}
  const f=new Float32Array(x.length);for(let j=0;j<x.length;j++)f[j]=x[j]/32768;const D=decoupe(f,VOIE.FE,ROLE[ROLES[i]].garde,true);
  if(D.max<SEUIL||D.fin-D.deb<VOIE.FE*.04){p.x=null;p.etat='vide';p.avis=D.bruit>.008?'Il y a trop de bruit autour. Colle le téléphone à ta bouche, et vas-y fort !':'Je n’ai rien entendu. Tout près du micro, et plus fort !';vib([40,60,40])}
  else{p.x=x.slice(D.deb,D.fin);
    /* mise à niveau dès le téléphone : un micro faible ou une petite voix part aussi fort que les autres, et rien ne se perd dans le codage */
    let m=1;for(let j=0;j<p.x.length;j++)if(Math.abs(p.x[j])>m)m=Math.abs(p.x[j]);const g=Math.min(400,29000/m);if(g>1.05)for(let j=0;j<p.x.length;j++)p.x[j]=Math.round(p.x[j]*g);
    p.etat='ecoute';p.avis=D.max<Math.max(.01,D.bruit*8)?'C’est un peu faible. Tu peux le refaire plus près du micro, ou le garder.':'C’est dans la boîte. Tu le gardes ?';onde(p.x);vib(30)}
  if(p.etat==='ecoute'&&tardif())garde(i);coucou(true);suit()}
function garde(i){const p=PR.get(i);if(!p||!p.x)return;p.etat='garde';p.tEnv=-9;p.nd=0;p.o=null;envoie()}
$('garde').onclick=()=>{const i=cur();if(i!==undefined&&PR.get(i).etat==='ecoute'){vib(25);garde(i);coucou(true);scrollTo(0,0);suit()}};
$('refaire').onclick=()=>{const i=cur();if(i===undefined)return;const p=PR.get(i);p.x=null;p.o=null;p.etat='vide';p.avis='';suit()};
/* réécouter : le seul moment où le téléphone fait du bruit */
$('reecoute').onclick=()=>{const i=cur(),x=i!==undefined&&PR.get(i).x,c=MIC.ctx;if(!x||!c)return;if(c.state!=='running')c.resume().catch(()=>{});
  const b=c.createBuffer(1,x.length,VOIE.FE),d=b.getChannelData(0);let m=1;for(let j=0;j<x.length;j++)if(Math.abs(x[j])>m)m=Math.abs(x[j]);for(let j=0;j<x.length;j++)d[j]=x[j]/m*.9;const s=c.createBufferSource();s.buffer=b;s.connect(c.destination);s.start()};
function onde(x){const cv=$('onde'),c=cv.getContext('2d'),W=cv.width,Hh=cv.height,n=160,pas=x.length/n;let m=1;for(let j=0;j<x.length;j++)if(Math.abs(x[j])>m)m=Math.abs(x[j]);
  c.clearRect(0,0,W,Hh);c.fillStyle=getComputedStyle(document.body).getPropertyValue('--moi')||'#ffd23a';
  for(let k=0;k<n;k++){let v=0;for(let j=Math.floor(k*pas);j<(k+1)*pas&&j<x.length;j++)if(Math.abs(x[j])>v)v=Math.abs(x[j]);const hh=Math.max(3,v/m*(Hh-16));c.fillRect(8+k*(W-16)/n,Hh/2-hh/2,(W-16)/n-1.2,hh)}}
/* l'envoi : chaque son gardé repart tant que l'écran n'a pas dit « reçu » */
const ENVOI={cours:false};
async function envoie(){if(ENVOI.cours)return;ENVOI.cours=true;const u=uCour;
  try{for(const[i,p]of PR){if(p.etat!=='garde'||p.ok||!p.x||uCour!==u||now()-p.tEnv<2.5)continue;p.tEnv=now();const e={u,i,n:1,a:0};
      /* la liaison directe d'abord, une seule fois : si l'écran n'accuse pas réception (liaison ouverte mais muette), le son repart par le relais */
      const relais=secret&&client&&ok;
      if(direct_()&&(!p.nd||!relais)){try{await VOIE.envoieDirect(dc,VOIE.paquet({...e,c:'pcm',nb:p.x.length},VOIE.pcm(p.x)));p.nd=(p.nd||0)+1;continue}catch(_){}}
      if(!relais){p.tEnv=-9;continue}
      /* par le relais, un morceau du paquet peut se perdre : le même paquet chiffré repart à chaque essai, et l'écran complète un envoi par le suivant */
      if(!p.o||p.oCle!==secret){const x=VOIE.vers16(p.x);p.o=await VOIE.chiffre(secret,VOIE.paquet({...e,c:'adpcm',nb:x.length},VOIE.adpcm(x)));p.oCle=secret}const o=p.o,T=6600,nm=Math.ceil(o.length/T);
      for(let j=0;j<nm;j++){client.publish(SUJET+code+'/d/'+moi.id,JSON.stringify({id:moi.id,v:[u,i,j,nm,VOIE.b64(o.subarray(j*T,(j+1)*T))]}),{qos:0});await new Promise(r=>setTimeout(r,35))}}}
  catch(e){}finally{ENVOI.cours=false}}
setInterval(()=>{if(S&&['enregistre','charge'].includes(S.ph)&&[...PR.values()].some(p=>p.etat==='garde'&&!p.ok))envoie()},500);

/* ---------- l'affichage ---------- */
$('action').onclick=()=>{vib(25);const ph=S&&S.ph;
  if(ph==='attente'){lance=true;agit({t:'go'})}else if(ph==='bravo'){fini=true;agit({t:'suite'})}else if(ph==='fin'){agit({t:'rejoue'})}suit()};
$('autre').onclick=()=>{if(S&&S.ph==='bravo')agit({t:'revoir'});suit()};
const montre=(...ids)=>{for(const i of['micro','studio','envoi','pads','choix','rang','action','autre'])$(i).hidden=!ids.includes(i)};
const nomDe=id=>{const j=S.jo.find(j=>j[0]===id);return j?j[1]:'?'},coulDe=id=>{const j=S.jo.find(j=>j[0]===id),c=j?j[2]:0;return CLAIR[c]||COULEURS[c][1]};
const ecrit=(id,t)=>{const e=$(id),s=typo(t);if(e.textContent!==s)e.textContent=s};
/* le studio : le son à enregistrer, le bouton rouge, puis réécouter, refaire ou garder */
let etatRec='';
function studio(){const f=S.f,i=cur(),E=$('etapes'),sig=uCour+mes.map(k=>PR.get(k).etat==='garde'?'g':'v').join('')+i;
  if(E.dataset.sig!==sig){E.dataset.sig=sig;E.replaceChildren();if(mes.length>1)mes.forEach((k,j)=>E.append(el('i',(PR.get(k).etat==='garde'?'✓ ':'')+'Son '+(j+1),PR.get(k).etat==='garde'?'ok':k===i?'ici':'')))}
  if(i===undefined){for(const k of['fiche','rec','fenetre','onde','apres','garde'])$(k).hidden=true;ecrit('sAvis',mes.every(k=>PR.get(k).ok)?'Tout est dans la machine. On attend les autres…':'Envoi à la machine…');return}
  const role=ROLES[i],p=PR.get(i),enCours=PRISE.on&&PRISE.i===i,mot=motDe(f.kit,role,f.sl);$('fiche').hidden=false;
  ecrit('sRole',(mes.length>1?'Son '+(mes.indexOf(i)+1)+' sur '+mes.length+' · ':'')+ROLE[role].nom);ecrit('sMot',mot);$('sMot').className=mot.length>9?'long':'';ecrit('sAide',KITS[f.kit].sons[role][1]);
  const R=$('rec'),e=enCours?(now()<PRISE.pret?'pret':'prise'):'';etatRec=e;R.hidden=p.etat==='ecoute';R.className=e;R.textContent=e==='pret'?'Prêt…':e==='prise'?'Vas-y !':'Enregistrer';R.disabled=enCours;
  $('fenetre').hidden=!enCours;$('onde').hidden=$('apres').hidden=$('garde').hidden=p.etat!=='ecoute';
  ecrit('sAvis',enCours?'':p.avis||(MIC.ok?'Appuie, attends « Vas-y ! », puis fais ton son tout près du micro.':'Le micro est fermé : appuie pour l’autoriser.'))}
function fabriquePads(){const P=$('pads'),sig=uCour+mes.join();if(P.dataset.sig===sig)return;P.dataset.sig=sig;P.replaceChildren();P.classList.toggle('un',mes.length===1);
  for(const i of mes){const b=el('button'),mot=motDe(S.f.kit,ROLES[i],S.f.sl).replace(/[«»]/g,'').trim();b.type='button';b.dataset.i=i;if(mot.length>9)b.className='long';b.append(el('i'),el('span',mot));b.onpointerdown=e=>{e.preventDefault();tape(i)};P.append(b)}}
/* un appui sur un pad pendant le bœuf : l'écran joue le son au prochain temps de la grille */
function tape(i){const f=S&&S.f;if(!f||S.ph!=='morceau'||!part||!f.son)return;const hE=now()+decalage(),m=Math.floor((hE-f.T0)/part.pas/16);if(m<0||!sectionA(part,m).S.libre)return;vib(12);vif({tp:[i,+hE.toFixed(3)]});tapes.set(i,now())}
function suit(){if(!entre)return;const B=$('bandeau');B.hidden=false;$('bNom').textContent=moi.n;$('bLien').textContent=!ok?'connexion…':direct_()?'liaison directe':'par le relais';
  if(!S||now()-vu>12){ecrit('titre',ok?'On cherche la machine…':'Connexion…');ecrit('texte',plein?'La machine est complète pour l’instant.':'Garde cette page ouverte.');$('temps').textContent='';montre();return}
  morceau();const ph=S.ph,f=S.f,k=ph+(f?f.u:'')+S.k;if(k!==cle){cle=k;if(ph!=='bravo'){coeur=null;fini=false}if(ph!=='attente')lance=false;scrollTo(0,0);if(ph==='enregistre'&&mes.length)vib(60)}
  const r=Math.max(0,Math.ceil(tRef-now()));$('temps').textContent=S.t>0&&['attente','enregistre','bravo'].includes(ph)?r:'';
  const A=$('action'),X=$('autre'),inscrit=S.jo.some(j=>j[0]===moi.id);
  if(plein&&!inscrit){ecrit('titre','Machine complète');ecrit('texte','Douze joueurs, c’est le maximum. Une place se libère dès que quelqu’un s’en va.');montre();return}
  if(ph==='attente'){ecrit('titre','Essai micro');ecrit('texte',S.jo.length<2?'On attend les autres. On peut aussi jouer seul, pour essayer.':'Tout le monde est là ? Un seul appui lance la partie pour tous.');
    ecrit('microAvis',MIC.ok?'Parle : la jauge doit bouger, et ton pad s’allume sur le grand écran.':MIC.refus?'Micro refusé. Sans lui tu peux écouter et voter. Pour jouer : autorise le micro dans les réglages du navigateur, puis appuie ici.':'Ouverture du micro…');$('microOui').hidden=MIC.ok||!MIC.refus;
    A.textContent=lance||S.dep?'C’est parti…':'Lancer la partie';A.disabled=lance||!!S.dep||!S.jo.some(j=>j[3]);montre('micro','action');return}
  if(!f){ecrit('titre','La boîte à rythmes');ecrit('texte','');montre();return}
  if(ph==='enregistre'||ph==='charge'){
    if(!mes.length){ecrit('titre',ph==='charge'?'Ça charge…':'Les autres enregistrent');ecrit('texte',MIC.ok?'Tu es arrivé en cours de route : tu enregistreras au prochain morceau. En attendant, écoute, danse et vote.':'Sans micro, tu es spectateur : écoute, danse et vote.');montre();return}
    /* la fin du temps : ce qui est enregistré part tel quel */
    if(tardif())for(const i of mes)if(PR.get(i).etat==='ecoute')garde(i);
    if(ph==='enregistre'){ecrit('titre',cur()===undefined?'C’est dans la machine !':'À toi d’enregistrer');ecrit('texte','');studio();montre('studio');return}
    const n=mes.length,fait=mes.filter(i=>PR.get(i).ok).length,pars=mes.filter(i=>PR.get(i).etat==='garde').length;ecrit('titre','Ça charge…');ecrit('texte',pars>fait?'Envoi de tes sons à la machine…':'Regarde le grand écran : ça va danser.');$('envoi').firstElementChild.style.width=(pars?fait/pars*100:100)+'%';montre('envoi');return}
  if(ph==='morceau'){if(!f.son){ecrit('titre','Son coupé');ecrit('texte','Sur l’ordinateur, il faut cliquer sur « Plein écran et son ».');montre();return}
    if(mes.length){fabriquePads();montre('pads')}else montre();enMusique();return}
  if(ph==='bravo'){const ids=f.P.map((q,i)=>[q[0],i]).filter(([id])=>id!==moi.id&&S.jo.some(j=>j[0]===id));ecrit('titre','Le son le plus fou ?');ecrit('texte',ids.length?'Choisis ton coup de cœur : on le réentend sur le grand écran.':'Bravo, tu as tout fait tout seul !');
    const C=$('choix'),sig=f.u+ids.join();
    if(C.dataset.sig!==sig){C.dataset.sig=sig;C.replaceChildren();for(const[id,i]of ids){const b=el('button'),p=el('i'),sp=el('span',motDe(f.kit,ROLES[i],f.sl));b.type='button';b.dataset.i=i;p.style.background=coulDe(id);sp.append(el('br'),el('small',ROLE[ROLES[i]].nom+' · '+nomDe(id)));b.append(p,sp);b.onclick=()=>{coeur=i;vib(25);agit({t:'coeur',q:i});suit()};C.append(b)}}
    for(const b of C.children)b.setAttribute('aria-pressed',String(+b.dataset.i===coeur));
    A.textContent=fini?'On attend les autres…':f.no<f.tot?'Morceau suivant':'Voir le palmarès';A.disabled=fini;X.textContent='Rejouer le morceau';montre(...(ids.length?['choix']:[]),'action','autre');return}
  if(ph==='fin'){ecrit('titre','Le disque d’or');ecrit('texte','');const O=$('rang');O.replaceChildren();for(const[id,n]of S.pal||[]){if(!S.jo.some(j=>j[0]===id))continue;const li=el('li'),i=el('i');i.style.background=coulDe(id);li.append(i,el('span',nomDe(id)),el('b',n+' ♥'));if(id===moi.id)li.className='je';O.append(li)}
    A.textContent='Nouvelle session';A.disabled=false;montre('rang','action');return}
  montre()}
/* pendant le morceau : où on en est, et ce qu'il faut faire */
function enMusique(){const f=S.f,t=now()+decalage()-f.T0;if(!part)return;if(t<0){ecrit('titre','Prêts ?');ecrit('texte','');return}
  const A=sectionA(part,Math.floor(t/part.pas/16)),libre=!!A.S.libre&&mes.length>0;ecrit('titre',A.S.nom);ecrit('texte',libre?'À toi : tape sur tes pads, en rythme !':A.cue||'');$('pads').classList.toggle('libre',libre)}
function anime(){requestAnimationFrame(anime);if(!entre)return;if(S&&S.ph==='attente'&&MIC.ok)$('jauge').firstElementChild.style.width=Math.round(MIC.niv*100)+'%';
  if(PRISE.on){const t=now();if(t>PRISE.fin+.07)finPrise();else{const e=t<PRISE.pret?'pret':'prise';if(e!==etatRec&&S&&S.ph==='enregistre')studio();$('fenetre').firstElementChild.style.width=clamp((t-PRISE.pret)/(PRISE.fin-PRISE.pret),0,1)*100+'%'}}
  if(!S||S.ph!=='morceau'||!S.f||!S.f.son||!part||now()-vu>12)return;enMusique();
  const t=now()+decalage()-S.f.T0;for(const b of $('pads').children){const i=+b.dataset.i,L=H[i]||[];let a=0,z=L.length-1,j=-1;while(a<=z){const m=(a+z)>>1;if(L[m]<=t){j=m;a=m+1}else z=m-1}
    const k=Math.max(j<0?0:Math.exp(-(t-L[j])/.16),tapes.has(i)?Math.exp(-(now()-tapes.get(i))/.2):0);b.firstElementChild.style.opacity=k<.02?0:k.toFixed(2)}}
requestAnimationFrame(anime);setInterval(suit,500);
/* pour les essais */
window.__tel={moi,MIC,PRISE,PR,get S(){return S},get mes(){return mes},cur,get direct(){return direct_()},get secret(){return!!secret},decalage,tape};
}
