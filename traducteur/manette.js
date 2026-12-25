/* Le traducteur en direct : la page du téléphone. Elle sert de micro, de carton de rôle, de boîte à pièges et de bulletin de vote.
   Le micro reste ouvert pendant le jeu, mais rien n'est gardé en dehors de son propre tour de parole : pendant sa phrase (l'orateur)
   ou sa traduction (l'interprète), le téléphone enregistre, compte les syllabes pour la transcription de l'écran, puis envoie la
   prise. L'envoi se fait par la liaison directe avec l'écran ; si elle n'existe pas, par le relais mais chiffré (voir voie.js).
   Le téléphone ne fait jamais de bruit : tout s'entend sur l'écran.
   Réglages à retoucher après essai : SEUIL (niveau en dessous duquel on ne compte pas de syllabe), MIN_TOUR. */
{
const MAX_PRISE=55,/* secondes gardées au plus pour une prise */DEBUT=.4,/* le micro s'ouvre un peu après le signal de l'écran, quand ses deux notes sont passées */
  MIN_TOUR=1.7,/* avant, le bouton « J'ai fini » ne répond pas : pas de phrase sautée par un appui trop pressé */SEUIL=.004,
  SEUIL_MIN=.0005,/* SEUIL vaut pour un micro normal ; il descend jusque-là, tout seul, avec un micro faible */
  VISE=.14,/* niveau visé pour les passages forts d'une prise */GAIN_PRISE=300,/* amplification maximale d'un micro faible */VIDE=.0002,/* en dessous, la prise ne contient que du souffle */
  ESSAIS=6,/* envois d'une même prise, au plus */DORT=2.5;/* secondes sans rien recevoir du micro avant de proposer de le réveiller */
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},now=()=>performance.now()/1000,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),vib=p=>{try{navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||'',c:+(ls('cn_coul')??(Math.random()*12|0))};ls('cn_id',moi.id);if(!(moi.c>=0&&moi.c<12))moi.c=0;
const el=(t,txt,cl)=>{const e=document.createElement(t);if(txt!==undefined)e.textContent=typo(txt);if(cl)e.className=cl;return e};
let S=null,vu=0,tRef=0,entre=false,plein=false;
/* ce que j'ai fait à l'étape en cours, affiché tout de suite sans attendre l'écran */
let lance=false,pret=false,cle='',tPhase=0,finiCle='';const CHOIX={u:'',txt:''},VOTE={u:'',o:0,i:0,m:-1,fait:false};

/* ---------- entrée ---------- */
$('nom').value=moi.n;COULEURS.forEach(([n,c],i)=>{const b=el('button');b.type='button';b.style.background=c;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;coche()};$('couleurs').append(b)});
const coche=()=>{[...$('couleurs').children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===moi.c)));document.body.style.setProperty('--moi',COULEURS[moi.c][1])};coche();
if(!code){$('avis').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
$('go').onclick=()=>{const n=$('nom').value.trim().slice(0,12);if(!n){$('nom').focus();$('avis').textContent='Écris ton prénom : il s’affichera sur le grand écran.';return}moi.n=n;ls('cn_nom',n);ls('cn_coul',moi.c);entre=true;
  ouvreMicro();$('accueil').classList.remove('on');$('jeu').classList.add('on');scrollTo(0,0);connecte(pref,0);suit();eveil()};
async function eveil(){try{if('wakeLock'in navigator&&entre)await navigator.wakeLock.request('screen')}catch(e){}}
const ranime=()=>{if(MIC.ctx&&MIC.ctx.state!=='running')MIC.ctx.resume().catch(()=>{})};
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){MIC.tBloc=now();coucou();eveil();ranime()}});
/* un appel, une alarme ou la mise en veille peuvent endormir le fil audio du téléphone : chaque appui sur l'écran le relance */
addEventListener('pointerdown',ranime,true);

/* ---------- le micro ---------- */
const MIC={ctx:null,flux:null,src:null,noeud:null,ok:false,refus:false,niv:0,fe:48000,tBloc:0,dort:false,ouvre:false};
const PRISE={on:false,cle:'',u:'',i:0,n:0,blocs:[],nb:0,debut:0,neuf:true,a:0,acc:0};
function fermeMicro(){const n=MIC.noeud;try{if(n){if(n.port)n.port.onmessage=null;n.onaudioprocess=null;n.disconnect()}}catch(e){}try{MIC.src&&MIC.src.disconnect()}catch(e){}
  try{MIC.flux&&MIC.flux.getTracks().forEach(t=>{t.onended=null;t.stop()})}catch(e){}MIC.noeud=MIC.src=MIC.flux=null}
/* Le micro est pris sans annulation d'écho ni filtre de bruit (l'écran se tait pendant qu'on parle, et un chuchotement ou un cri doivent
   passer tels quels), mais avec le réglage automatique du volume quand le téléphone le propose. Le reste est rattrapé par niveau(). */
async function ouvreMicro(){if(MIC.ok||MIC.ouvre)return;MIC.ouvre=true;MIC.refus=false;
  try{fermeMicro();if(!MIC.ctx||MIC.ctx.state==='closed'){const A=window.AudioContext||window.webkitAudioContext;MIC.ctx=new A({latencyHint:'interactive'})}MIC.ctx.resume().catch(()=>{});
    MIC.flux=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:true,channelCount:1},video:false});
    const ctx=MIC.ctx,src=ctx.createMediaStreamSource(MIC.flux),muet=ctx.createGain();muet.gain.value=0;MIC.fe=ctx.sampleRate;let n;
    try{if(!ctx.capte){await ctx.audioWorklet.addModule('capte.js');ctx.capte=true}n=new AudioWorkletNode(ctx,'capte',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,channelCountMode:'explicit'});n.port.onmessage=e=>bloc(e.data.s)}
    catch(e){/* vieux navigateur : même travail dans la page */n=ctx.createScriptProcessor(2048,1,1);n.onaudioprocess=ev=>bloc(new Float32Array(ev.inputBuffer.getChannelData(0)))}
    src.connect(n);n.connect(muet);muet.connect(ctx.destination);MIC.ok=true;MIC.src=src;MIC.noeud=n;MIC.tBloc=now();MIC.dort=false;
    for(const t of MIC.flux.getTracks())t.onended=()=>{MIC.ok=false;coucou();suit()}}
  catch(e){MIC.ok=false;MIC.refus=true}
  MIC.ouvre=false;$('dort').hidden=true;coucou();suit()}
$('microOui').onclick=ouvreMicro;
/* le micro est ouvert mais plus rien n'en sort (fil audio endormi) : on le relance tout seul, et si ça ne suffit pas un bandeau
   propose de le réveiller d'un appui. L'appui relance le fil audio ; s'il reste muet, le micro est rouvert à neuf. */
setInterval(()=>{if(!entre||!MIC.ok||MIC.ouvre||document.visibilityState!=='visible')return;const s=now()-MIC.tBloc;if(s>1)ranime();
  const d=s>DORT;if(d!==MIC.dort){MIC.dort=d;$('dort').hidden=!d;coucou();suit()}},500);
$('dort').onclick=async()=>{vib(25);$('dort').disabled=true;try{if(MIC.ctx&&MIC.ctx.state!=='running')await MIC.ctx.resume()}catch(e){}
  await new Promise(r=>setTimeout(r,600));
  if(!(MIC.ok&&now()-MIC.tBloc<.5)){MIC.ok=false;fermeMicro();try{MIC.ctx&&MIC.ctx.close()}catch(e){}MIC.ctx=null;await ouvreMicro()}
  $('dort').disabled=false;MIC.tBloc=now();MIC.dort=false;$('dort').hidden=true;coucou();suit()};
/* un bloc d'échantillons du micro : le niveau, les syllabes, et la prise si c'est mon tour */
function bloc(s){const fe=MIC.fe;MIC.tBloc=now();let q=0;for(let i=0;i<s.length;i+=4)q+=s[i]*s[i];/* la jauge se règle sur ce micro : pleine pour ses passages forts, vide pour son souffle */
  const ref=Math.max(SYL.fort*2.5,SYL.bruit*30,.004),v=clamp(1+10*Math.log10(q/(s.length/4)/(ref*ref)+1e-12)/30,0,1);MIC.niv=v>MIC.niv?v:MIC.niv*.8+v*.2;
  ecoute(s,fe);
  if(!PRISE.on||now()<PRISE.debut||PRISE.nb>VOIE.FE*MAX_PRISE)return;if(PRISE.neuf){PRISE.neuf=false;PRISE.a=0;PRISE.acc=0}
  /* ramené à 24 000 échantillons par seconde : chaque échantillon gardé est la moyenne de ceux qu'il recouvre */
  const r=fe/VOIE.FE,o=new Float32Array(Math.ceil(s.length/r)+2);let n=0;
  for(let i=0;i<s.length;i++){let deb=i;for(;;){const borne=PRISE.a+r;if(borne<=i+1){PRISE.acc+=s[i]*(borne-deb);o[n++]=PRISE.acc/r;PRISE.acc=0;PRISE.a=borne;deb=borne;if(deb>=i+1-1e-9)break}else{PRISE.acc+=s[i]*(i+1-deb);break}}}
  PRISE.a-=s.length;PRISE.blocs.push(o.subarray(0,n));PRISE.nb+=n}
/* le compteur de syllabes : par tranches de 10 ms, une enveloppe rapide comparée à une enveloppe lente. Une syllabe = le son qui
   remonte nettement après un creux ; un son tenu en compte une de plus toutes les 0,3 s. Le nombre part vers l'écran, qui en fait
   la transcription : les mots s'écrivent au rythme de la voix.
   Le seuil suit le micro : « fort » retient le niveau de ses passages forts (il retombe de moitié en 5 s de silence), et le seuil
   descend avec lui quand le téléphone capte faiblement, sans jamais passer sous le souffle du micro. */
const SYL={n:0,acc:0,k:0,t:0,rapide:0,lent:0,bruit:.002,fort:.04,tDer:-9,haut:false};
function ecoute(s,fe){const pas=Math.max(1,Math.round(fe/100));
  for(let i=0;i<s.length;i++){SYL.acc+=s[i]*s[i];if(++SYL.k<pas)continue;const e=Math.sqrt(SYL.acc/pas);SYL.acc=0;SYL.k=0;SYL.t+=.01;
    SYL.rapide+=(e-SYL.rapide)*(e>SYL.rapide?.6:.25);SYL.lent+=(SYL.rapide-SYL.lent)*.06;SYL.bruit=SYL.rapide<SYL.bruit?SYL.rapide*.5+SYL.bruit*.5:Math.min(.05,SYL.bruit*1.002);
    SYL.fort=SYL.rapide>SYL.fort?SYL.fort+(SYL.rapide-SYL.fort)*.3:SYL.fort*.998615;
    const seuil=Math.max(SEUIL_MIN,SYL.bruit*3.5,Math.min(SEUIL,SYL.fort*.1)),depuis=SYL.t-SYL.tDer;
    if(!SYL.haut){if(SYL.rapide>seuil&&SYL.rapide>SYL.lent*1.45&&depuis>.12){SYL.haut=true;SYL.tDer=SYL.t;SYL.n++}}
    else if(SYL.rapide<seuil||SYL.rapide<SYL.lent*1.05)SYL.haut=false;
    else if(depuis>.3){SYL.tDer=SYL.t;SYL.n++}}}

/* ---------- relais, clé secrète, liaison directe ---------- */
let client=null,ok=false,mesCles=null,secret=null,pubEcran='';const attente=new Map();
if(VOIE.sur)VOIE.cles().then(k=>{mesCles=k;coucou()}).catch(()=>{});
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;
  const c=brancheRelais(url,[SUJET+code+'/e',SUJET+code+'/r/'+moi.id],(t,m)=>{if(c!==client||!m)return;if(t.endsWith('/e')){if(!Array.isArray(m.jo)||typeof m.ph!=='string')return;S=m;vu=now();tRef=now()+m.t;if(m.jo.some(j=>j[0]===moi.id))plein=false;veille();suit()}else recoit(m)},e=>{if(c!==client)return;if(e==='ok'){ok=true;coucou()}else ok=false});
  if(client)try{client.end(true)}catch(e){}client=c;setTimeout(()=>{if(client===c&&!ok&&essai<L.length*4)connecte(i+1,essai+1)},8000)}
function recoit(m){if(m.plein)plein=true;if(m.k)attente.delete(m.k);
  if(m.sdp&&pc&&m.kd===kSig)pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{});
  if(typeof m.cle==='string'&&m.cle!==pubEcran&&mesCles){pubEcran=m.cle;VOIE.secret(mesCles.prive,m.cle).then(s=>{secret=s;coucou()}).catch(()=>{})}
  if(Array.isArray(m.vu)){const c=FILE.find(c=>c.u===m.vu[0]&&c.i===m.vu[1]);if(c){c.ok=true;c.x=null;c.M=null}}
  /* l'écran a reçu la fin d'une prise mais il lui manque des morceaux : seuls ceux-là repartent */
  if(Array.isArray(m.mq)&&Array.isArray(m.mq[2])){const c=FILE.find(c=>c.u===m.mq[0]&&c.i===m.mq[1]&&!c.ok&&c.M);
    if(c&&!c.bouche){c.bouche=true;c.apres=Math.max(c.apres,now()+6);morceaux(c,m.mq[2].filter(j=>Number.isInteger(j)&&j>=0&&j<c.M.length).slice(0,40)).catch(()=>{}).then(()=>{c.bouche=false})}}
  suit()}
const publie=(g,m)=>{if(client&&ok)client.publish(SUJET+code+g+moi.id,JSON.stringify({id:moi.id,...m}),{qos:0})},
  direct_=()=>dc&&dc.readyState==='open',
  vif=m=>{const s=JSON.stringify({id:moi.id,...m});if(direct_())try{dc.send(s);return}catch(e){}if(client&&ok)client.publish(SUJET+code+'/d/'+moi.id,s,{qos:0})};
let dCou=0;const coucou=()=>{if(entre&&now()-dCou>.4){dCou=now();publie('/j/',{n:moi.n,c:moi.c,mi:MIC.ok&&!MIC.dort?1:0,pub:mesCles?mesCles.pub:'',ck:secret?1:0});if(ok&&!pc)direct()}};
/* une action est répétée jusqu'à l'accusé de réception ; l'écran ne la compte qu'une fois */
function agit(m){const k=Math.random().toString(36).slice(2,12);attente.set(k,{m:{...m,k},t:now(),e:now()+10});publie('/a/',{n:moi.n,c:moi.c,...m,k})}
setInterval(()=>{for(const[k,a]of attente){if(now()>a.e)attente.delete(k);else if(now()-a.t>1.2){a.t=now();publie('/a/',{n:moi.n,c:moi.c,...a.m})}}},250);setInterval(coucou,3000);
let pc=null,dc=null,kSig='',tDirect=-99,tEcho=0,muettes=0;
/* une liaison directe peut rester « ouverte » sans plus rien laisser passer (téléphone qui change de réseau) : toutes les 1,5 s le
   téléphone demande un écho à l'écran, et sans réponse depuis 5 s il la referme. Tout repasse alors par le relais ; la liaison
   directe n'est retentée que deux minutes plus tard, et plus du tout si elle se tait une deuxième fois. */
setInterval(()=>{if(!direct_())return;if(now()-tEcho>5){coupe();tDirect=now()+(++muettes>1?1e9:108);suit();return}try{dc.send(JSON.stringify({id:moi.id,ping:1}))}catch(e){}},1500);
/* lente : elle passe par Internet (téléphone en 4G), le son brut mettrait trop longtemps */
async function lente(){try{const st=await pc.getStats();let r=0;st.forEach(s=>{if(s.type==='candidate-pair'&&(s.nominated||s.selected)&&typeof s.currentRoundTripTime==='number')r=Math.max(r,s.currentRoundTripTime)});return r>.035}catch(e){return false}}
async function direct(){if(!VOIE.directOk||pc||now()-tDirect<12)return;tDirect=now();try{const r=await VOIE.appelle();kSig=Math.random().toString(36).slice(2,9);pc=r.pc;dc=r.dc;
    dc.onmessage=e=>{tEcho=now();if(typeof e.data!=='string')return;let m;try{m=JSON.parse(e.data)}catch(_){return}if(m&&!m.pong)recoit(m)};dc.onopen=()=>{tEcho=now();suit()};dc.onclose=()=>{if(dc===r.dc)coupe()};
    client&&ok&&client.publish(SUJET+code+'/d/'+moi.id,JSON.stringify({id:moi.id,sdp:r.sdp,k:kSig}),{qos:0});const moiPc=pc;setTimeout(()=>{if(pc===moiPc&&!direct_())coupe()},9000)}catch(e){coupe()}}
function coupe(){try{pc&&pc.close()}catch(e){}pc=dc=null}

/* ---------- mon tour de parole : la prise et son envoi ---------- */
/* numéro de ma prise si c'est à moi de parler (2 × phrase pour l'orateur, + 1 pour l'interprète), sinon -1 */
function monTour(){if(!S||!S.d||now()-vu>6)return-1;const d=S.d;return S.ph==='parle'&&d.o===moi.id?2*d.x:S.ph==='traduit'&&d.i===moi.id?2*d.x+1:-1}
function veille(){const i=monTour(),k=i>=0?S.d.u+'|'+i:'';if(PRISE.on&&PRISE.cle!==k)finPrise();
  if(i>=0&&MIC.ok&&!PRISE.on&&PRISE.cle!==k){PRISE.on=true;PRISE.cle=k;PRISE.u=S.d.u;PRISE.i=i;PRISE.n=2*S.d.N;PRISE.blocs=[];PRISE.nb=0;PRISE.neuf=true;PRISE.debut=now()+DEBUT;if(MIC.ctx&&MIC.ctx.state!=='running')MIC.ctx.resume().catch(()=>{})}}
const FILE=[];let enEnvoi=false;
/* Le volume est rattrapé ici, avant de passer en nombres entiers : un micro faible (fréquent sur un téléphone sans réglage automatique)
   donnerait sinon une prise presque muette, que la compression du relais finirait d'abîmer. On se fie aux passages forts de la prise,
   pas à son plus grand pic (un choc dans le téléphone fausserait tout), et ce qui dépasse est arrondi au lieu d'être écrêté.
   Rend null quand il n'y a que du souffle : rien à amplifier, l'écran saura que la prise est vide. */
function niveau(f){const n=f.length,pas=VOIE.FE/50|0,E=[];let px=0,py=0;for(let i=0;i<n;i++){const y=f[i]-px+.995*py;px=f[i];py=y;f[i]=y}
  for(let k=0;k+pas<=n;k+=pas){let q=0;for(let i=k;i<k+pas;i++)q+=f[i]*f[i];E.push(Math.sqrt(q/pas))}
  E.sort((a,b)=>a-b);const fort=E.length?E[Math.min(E.length-1,E.length*.95|0)]:0,fond=E.length?E[E.length*.2|0]:0;
  if(fort<VIDE||(fort<fond*2.2&&fort<.004))return null;
  const g=clamp(VISE/fort,1,GAIN_PRISE),x=new Int16Array(n);for(let i=0;i<n;i++){let v=f[i]*g;const a=v<0?-v:v;if(a>.6)v=(v<0?-1:1)*(.6+.38*Math.tanh((a-.6)/.38));x[i]=Math.round(v*32767)}
  return x}
/* bouton : la prise finit sur un appui (le doigt qui touche l'écran s'entend dans le micro : ce dernier dixième de seconde est retiré) */
function finPrise(bouton){if(!PRISE.on)return;PRISE.on=false;let nb=PRISE.nb;const B=PRISE.blocs;PRISE.blocs=[];PRISE.nb=0;let x=null;
  if(nb>=VOIE.FE*.3){const f=new Float32Array(nb);let p=0;for(const b of B){f.set(b,p);p+=b.length}if(bouton)nb=Math.max(VOIE.FE*.3|0,nb-(VOIE.FE*.12|0));x=niveau(f.subarray(0,nb))}
  /* une prise vide part quand même, réduite à son en-tête : l'écran n'attendra pas une voix qui ne viendra pas */
  FILE.push({u:PRISE.u,i:PRISE.i,n:PRISE.n,x:x||new Int16Array(0),q:x?0:1,ok:false,essais:0,apres:0,M:null,cle:null,bouche:false});envoie()}
/* ---- par le relais : la prise est chiffrée UNE fois, puis découpée. Les mêmes morceaux resservent à chaque renvoi : l'écran peut ainsi
   combler un trou avec le morceau d'un autre passage (rechiffrée à chaque fois, la prise ne se recollerait jamais). Chaque morceau
   attend l'accusé du relais avant le suivant (trois à la fois) : rien ne part en rafale, rien ne se perd entre le téléphone et le relais. */
async function prepare(c){if(c.M&&c.cle===secret)return;const cle=secret,x=VOIE.vers16(c.x),o=await VOIE.chiffre(cle,VOIE.paquet({u:c.u,i:c.i,n:c.n,a:0,q:c.q,c:'adpcm',nb:x.length},VOIE.adpcm(x))),T=6600,nm=Math.ceil(o.length/T),M=[];
  for(let j=0;j<nm;j++)M.push(JSON.stringify({id:moi.id,v:[c.u,c.i,j,nm,VOIE.b64(o.subarray(j*T,(j+1)*T))]}));c.M=M;c.cle=cle}
const pub1=s=>new Promise(r=>{let f=false;const fin=e=>{if(!f){f=true;r(!e)}};try{client.publish(SUJET+code+'/d/'+moi.id,s,{qos:1},fin)}catch(e){fin(e)}setTimeout(()=>fin(1),6000)});
async function morceaux(c,L){for(let k=0;k<L.length;k+=3){if(!client||!ok||c.ok||!c.M)return false;const M=c.M,r=await Promise.all(L.slice(k,k+3).map(j=>pub1(M[j])));if(r.includes(false))return false}return true}
/* les prises partent l'une après l'autre ; celle dont l'écran n'a pas accusé réception repart */
async function envoie(){if(enEnvoi)return;enEnvoi=true;
  try{for(;;){const c=FILE.find(c=>!c.ok&&c.x&&c.essais<ESSAIS&&now()>=c.apres);if(!c)break;
      const relais=!!(secret&&client&&ok),e={u:c.u,i:c.i,n:c.n,a:0,q:c.q};
      /* par la liaison directe d'abord : son brut sur le Wi-Fi de la maison, compressé si elle est lente ou la prise très longue.
         Un envoi direct resté sans accusé de réception ne se retente pas : la suite passe par le relais. */
      if(direct_()&&(!c.nd||!relais)){c.nd=(c.nd|0)+1;c.essais++;c.apres=now()+30;
        try{const serre=c.x.length>VOIE.FE*25||await lente(),o=serre?VOIE.paquet({...e,h:1,c:'adpcm',nb:c.x.length},VOIE.adpcm(c.x)):VOIE.paquet({...e,c:'pcm',nb:c.x.length},VOIE.pcm(c.x));
          await VOIE.envoieDirect(dc,o);c.apres=now()+3+o.length/80000;continue}catch(_){}}
      /* aucun chemin pour l'instant (clé pas encore échangée, relais coupé) : on patiente, sans compter d'essai */
      if(!relais){c.apres=now()+1;continue}
      c.essais++;c.apres=now()+30;await prepare(c);await morceaux(c,c.M.map((_,j)=>j));c.apres=now()+5}}
  catch(e){}finally{enEnvoi=false}}
setInterval(()=>{const u=S&&S.d&&S.d.u;for(let i=FILE.length-1;i>=0;i--)if(FILE[i].u!==u||FILE[i].ok||FILE[i].essais>=ESSAIS&&now()>FILE[i].apres)FILE.splice(i,1);if(FILE.some(c=>!c.ok&&c.essais<ESSAIS&&now()>=c.apres))envoie()},1000);

/* ---------- l'affichage ---------- */
$('action').onclick=()=>{vib(25);const ph=S&&S.ph,d=S&&S.d;
  if(ph==='attente'){lance=true;agit({t:'go'})}
  else if(ph==='prepa'){pret=true;agit({t:'pret'})}
  else if(ph==='parle'&&d&&d.o===moi.id){finiCle=d.u+'|'+2*d.x;finPrise(true);agit({t:'fini'})}
  else if(ph==='traduit'&&d&&d.i===moi.id){finiCle=d.u+'|'+(2*d.x+1);finPrise(true);agit({t:'traduit'})}
  else if(ph==='vote'){VOTE.fait=true;agit({t:'vote',o:VOTE.o,i:VOTE.i,m:VOTE.m})}
  else if(ph==='fin')agit({t:'rejoue'});
  suit()};
$('monMotOk').onclick=()=>{const t=$('monMot').value.replace(/\s+/g,' ').trim().slice(0,28);if(!t){$('monMot').focus();return}CHOIX.txt=t;vib(25);agit({t:'choix',x:t});$('monMot').blur();suit()};
$('monMot').addEventListener('keydown',e=>{if(e.key==='Enter')$('monMotOk').click()});
/* les réactions : bravo, rire, photo */
let dReac=0;for(const b of $('reac').children)b.onclick=()=>{if(now()-dReac<.45)return;dReac=now();vib(20);vif({re:+b.dataset.k});b.classList.add('pif');setTimeout(()=>b.classList.remove('pif'),260)};
const montre=(...ids)=>{for(const i of['micro','cartes','tour','mission','reac','vote','rang','action','autre'])$(i).hidden=!ids.includes(i)};
const nomDe=id=>{const j=S.jo.find(j=>j[0]===id);return j?j[1]:'?'},coulDe=id=>{const j=S.jo.find(j=>j[0]===id);return COULEURS[j?j[2]:0][1]};
const titre=t=>{t=typo(t);if($('titre').textContent!==t)$('titre').textContent=t},texte=t=>{t=typo(t);if($('texte').textContent!==t)$('texte').textContent=t};
/* les cartons ne sont refaits que si leur contenu change (sig) */
function pose(sig,f){const C=$('cartes');if(C.dataset.sig===sig)return;C.dataset.sig=sig;C.replaceChildren();f(C)}
const carte=(etiq,cl)=>{const c=el('div',undefined,'carte'+(cl?' '+cl:''));if(etiq)c.append(el('span',etiq,'etiq'),el('br'));return c},gras=t=>el('b',t),ital=t=>el('i',t);
function astuces(C,L){const u=el('ul',undefined,'astuces');for(const t of L)u.append(el('li',t));C.append(u)}
/* le grand carton de mon tour : mode « go » (je parle), « attend » (je me prépare) */
function grand(mode,etiq,txt,aide,mot){$('grand').className=mode;$('gEtiq').textContent=typo(etiq);const T=$('gTexte');txt=typo(txt);if(T.textContent!==txt)T.textContent=txt;T.className=mot?'mot':'';const A=$('gAide'),sig=aide.map(a=>typeof a==='string'?a:a.textContent).join('');if(A.dataset.sig!==sig){A.dataset.sig=sig;A.replaceChildren(...aide.map(a=>typeof a==='string'?typo(a):a))}}
function voyant(etat){const R=$('rec');R.className=etat===2?'on':'';R.lastElementChild.textContent=etat===2?'Ça enregistre':etat===1?'Le micro s’allume à ton tour':'Micro coupé : parle bien fort'}
function options(u,g,L){const C=$('options'),sig=u+g+L.join('|');if(C.dataset.sig!==sig){C.dataset.sig=sig;C.replaceChildren();L.forEach((t,v)=>{const b=el('button',t);b.type='button';b.dataset.t=t;b.onclick=()=>{CHOIX.txt=t;vib(25);agit({t:'choix',v});suit()};C.append(b)})}
  for(const b of C.children)b.setAttribute('aria-pressed',String(b.dataset.t===CHOIX.txt))}
function bulletin(d,acteur){const N=$('notes'),M=$('moments'),sig=d.u+acteur+d.w.map(w=>w&&w[0]).join('|')+d.c.map(c=>c&&c[0]).join('|');
  if(N.dataset.sig!==sig){N.dataset.sig=sig;N.replaceChildren();M.replaceChildren();
    if(!acteur)for(const[k,role,id]of[['o','Le discours',d.o],['i','La traduction',d.i]]){const L=el('div',undefined,'carte note'),s=el('span',nomDe(id)),E=el('div',undefined,'etoiles');s.append(el('small',role));E.dataset.k=k;E.setAttribute('role','group');E.setAttribute('aria-label','Note pour '+nomDe(id));
      for(let v=1;v<=5;v++){const b=el('button','★');b.type='button';b.setAttribute('aria-label',v+' sur 5');b.onclick=()=>{VOTE[k]=v;VOTE.fait=false;vib(15);suit()};E.append(b)}L.append(s,E);N.append(L)}
    for(let i=0;i<d.N;i++){const b=el('button'),w=d.w[i],c=d.c[i],s=el('span',w?'« '+w[0]+' »':'Phrase '+(i+1));if(c)s.append(el('small',c[0]));b.type='button';b.append(el('b',String(i+1)),s);b.onclick=()=>{VOTE.m=i;VOTE.fait=false;vib(15);suit()};M.append(b)}}
  for(const E of N.querySelectorAll('.etoiles'))[...E.children].forEach((b,j)=>b.setAttribute('aria-pressed',String(j<VOTE[E.dataset.k])));
  [...M.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===VOTE.m)));$('voteTitre').textContent=acteur?'':'Et le moment culte ?';$('voteTitre').hidden=acteur}
const virgule=v=>v.toFixed(1).replace('.',',');
function suit(){if(!entre)return;$('bNom').textContent=moi.n;$('bLien').textContent=!ok?'connexion…':direct_()?'liaison directe':'par le relais';
  if(!S||now()-vu>12){titre(ok?'On cherche la salle…':'Connexion…');texte(plein?'La salle est complète pour l’instant.':'Garde cette page ouverte.');$('temps').textContent='';montre();return}
  const ph=S.ph,d=S.d,P=d?PAYS[d.p]:null,O=!!d&&d.o===moi.id,I=!!d&&d.i===moi.id,A=$('action'),inscrit=S.jo.some(j=>j[0]===moi.id);
  const k=ph+'|'+(d?d.u+'|'+d.x:'')+'|'+S.k;if(k!==cle){cle=k;tPhase=now();if(ph!=='prepa')pret=false;if(ph!=='attente')lance=false;scrollTo(0,0);if((ph==='parle'&&O)||(ph==='traduit'&&I))vib([60,50,60]);else if(ph==='prepa'||ph==='vote')vib(40)}
  if(d&&CHOIX.u!==d.u){CHOIX.u=d.u;CHOIX.txt='';$('monMot').value=''}
  if(d&&VOTE.u!==d.u){VOTE.u=d.u;VOTE.o=VOTE.i=0;VOTE.m=-1;VOTE.fait=false}
  const r=Math.max(0,Math.ceil(tRef-now())),mien=(ph==='parle'&&O)||(ph==='traduit'&&I);$('temps').textContent=S.t>0&&(ph==='prepa'||ph==='vote'||(ph==='attente'&&!S.dep)||(mien&&r<=10))?r:'';
  if(plein&&!inscrit){titre('Salle complète');texte('Douze micros, c’est le maximum. Une place se libère dès que quelqu’un s’en va.');montre();return}
  if(ph==='attente'){titre('Essai micro');texte(S.jo.length<2?'On attend les autres délégations. On peut aussi jouer seul, pour essayer.':'Tout le monde est là ? Un seul appui ouvre la séance pour tous.');
    $('microAvis').textContent=MIC.ok?'Parle : la jauge doit bouger, ici et autour de ton prénom sur l’écran.':MIC.refus?'Micro refusé. Sans lui tu peux tout de même jouer, en parlant fort, mais ta voix ne passera pas au journal du soir. Pour l’activer : autorise le micro dans les réglages du navigateur, puis appuie ici.':'Ouverture du micro…';$('microOui').hidden=MIC.ok||!MIC.refus;
    A.textContent=lance||S.dep?'C’est parti…':'Ouvrir la séance';A.disabled=lance||!!S.dep;montre('micro','action');return}
  if(!d||!P){titre('Le sommet');texte('');montre();return}
  const inv=d.h+' '+d.nom,de=/^Le /.test(d.h)?['du ',d.h.slice(3)+' '+d.nom]:/^(La |L’)/.test(d.h)?['de ',d.h.charAt(0).toLowerCase()+d.h.slice(1)+' '+d.nom]:['de ',inv],fct=d.q+' '+P.de,langue=P.en.replace(/^en /,''),w=d.w[d.x],c=d.c[d.x];
  if(ph==='prepa'){
    if(O||I){titre(O&&I?'Tu fais les deux rôles':O?'À toi le discours':'Tu es l’interprète');texte('Discours '+d.no+' sur '+d.tot+'. Lis ton rôle, puis lève-toi.');
      pose('prepa'+d.u+O+I+MIC.ok,C=>{let q;
        if(O){q=carte('Ton personnage');q.append(typo('Tu es '),gras(inv),typo(', '+fct+'. Tu prends la parole pour '+d.s+'.'));C.append(q);
          q=carte('Ta langue : '+P.langue);q.append(typo(P.conseil),el('br'),ital('« '+P.exemple+' »'));C.append(q);astuces(C,O&&I?ASTUCES_ORATEUR.slice(0,2):ASTUCES_ORATEUR)}
        if(I){if(!O){q=carte('Ta mission');q.append(typo('Tu es l’interprète '+de[0]),gras(de[1]),typo(', '+fct+', qui vient '+d.s+'.'));C.append(q);
            q=carte();q.append(typo('Tu ne comprends pas un mot de '+langue+'. Personne ne doit s’en douter.'));C.append(q)}astuces(C,O?ASTUCES_INTERPRETE.slice(0,3):ASTUCES_INTERPRETE)}
        q=carte('Ta place','place');q.append(typo(O&&I?'Lève-toi et viens près de l’écran : tu parles, puis tu te traduis toi-même.':O?'Lève-toi et viens à gauche de l’écran, près du pupitre.':'Lève-toi et viens à droite de l’écran, près de la cabine.'));C.append(q);
        if(!MIC.ok)C.append(el('p','Ton micro est coupé : parle bien fort, toute la salle doit t’entendre.','doux'))});
      A.textContent=pret?'Prêt !':'Je suis prêt';A.disabled=pret;montre('cartes','action');return}
    const mi=S.mi&&S.mi[moi.id];
    if(mi&&Array.isArray(mi[1])){const g=mi[0];titre(g==='m'?'Impose un mot à '+nomDe(d.i):g==='c'?'Donne une consigne à '+nomDe(d.o):'Choisis la fin du discours');
      texte(g==='m'?'Ce mot devra être placé dans la traduction, l’air de rien.':g==='c'?'Elle sera découverte au dernier moment, en plein discours.':nomDe(d.o)+' devra terminer son discours ainsi.');
      options(d.u,g,mi[1]);$('libre').hidden=g!=='m';$('missionAvis').textContent=CHOIX.txt?typo('C’est noté : « '+CHOIX.txt+' ». Tu peux encore changer.'):'';montre('mission');return}
    titre('Discours '+d.no+' sur '+d.tot);texte(nomDe(d.o)+' fait le discours, '+nomDe(d.i)+' le traduit. Pendant le discours, réagis avec les boutons ; ensuite, tu votes.');montre();return}
  if(ph==='entree'){
    if(O){titre('À toi dans un instant');texte('Dès que le voyant passe au rouge, parle '+P.en+' dans ton téléphone.');voyant(MIC.ok?1:0);const c0=d.c[0];
      grand('attend',c0?'Ta première consigne':'Ta langue : '+P.langue,c0?c0[0]:P.conseil,['Pour dire bonjour '+P.en+' : ',ital('« '+P.bonjour+' ! »')]);montre('tour');return}
    if(I){titre('Écoute bien');texte(nomDe(d.o)+' parle d’abord. Dès que sa phrase est finie, c’est à toi de traduire.');montre();return}
    titre('Debout pour l’hymne !');texte(inv+', '+fct+', entre dans la salle.');montre('reac');return}
  if(ph==='parle'){
    if(O){const fini=finiCle===d.u+'|'+2*d.x;titre('Parle '+P.en+' !');texte('Phrase '+(d.x+1)+' sur '+d.N+'. Touche le bouton dès que ta phrase est finie.');voyant(!MIC.ok?0:PRISE.on?2:1);
      grand('go',c?'Ta consigne':'À toi',c?c[0]:'Invente ta phrase, avec de grands gestes.',['Par exemple : ',ital('« '+P.exemple+' »')]);
      A.textContent=fini?'…':I?'J’ai fini : je traduis':'J’ai fini : à l’interprète';A.disabled=fini||now()-tPhase<MIN_TOUR;montre('tour','action');return}
    if(I){titre('Écoute…');texte('Phrase '+(d.x+1)+' sur '+d.N+'. Ton tour arrive.');voyant(MIC.ok?1:0);grand('attend',w?'Ton mot imposé':'Prépare-toi',w?w[0]:'Tu traduis dès que la phrase est finie.',w?['Place-le dans ta traduction, l’air de rien.']:[],!!w);montre('tour');return}
    titre('Phrase '+(d.x+1)+' sur '+d.N);texte(nomDe(d.o)+' parle '+P.en+'. Réagis !');montre('reac');return}
  if(ph==='traduit'){
    if(I){const fini=finiCle===d.u+'|'+(2*d.x+1),am=AMORCES[(d.x*5+d.no*3+d.p)%AMORCES.length];titre('Traduis !');texte('Phrase '+(d.x+1)+' sur '+d.N+'. Touche le bouton dès que tu as fini.');voyant(!MIC.ok?0:PRISE.on?2:1);
      grand('go',w?'Mot imposé':'À toi',w?w[0]:'Traduis, très sérieusement.',['Pour démarrer : ',ital('« '+am+' »')],!!w);
      A.textContent=fini?'…':d.x<d.N-1?'Traduit ! Phrase suivante':'Traduit ! Fin du discours';A.disabled=fini||now()-tPhase<MIN_TOUR;montre('tour','action');return}
    if(O){const s=d.c[d.x+1],der=d.x>=d.N-1;titre('Ton interprète traduit');texte(der?'C’était ta dernière phrase.':'Prépare ta phrase suivante.');voyant(MIC.ok?1:0);
      grand('attend',der?'Fin du discours':s?'Ta prochaine consigne':'Ensuite',der?'Garde la pose, puis salue la salle.':s?s[0]:'Encore une phrase '+P.en+'.',[]);montre('tour');return}
    titre('La traduction');texte(nomDe(d.i)+' traduit'+(w?'. Son mot imposé : « '+w[0]+' ».':'.'));montre('reac');return}
  if(ph==='bravo'){titre('Bravo !');texte(O||I?'Salue la salle : on t’applaudit.':'Applaudis '+nomDe(d.o)+' et '+nomDe(d.i)+' !');montre(...(O||I?[]:['reac']));return}
  if(ph==='vote'){const acteur=O||I,complet=VOTE.m>=0&&(acteur||(VOTE.o>0&&VOTE.i>0));titre(acteur?'Le moment culte ?':'À toi de juger');
    texte(VOTE.fait?'A voté ! Tu peux encore changer d’avis.':acteur?'Quelle phrase a été la plus réussie ?':'Note le discours et sa traduction, puis choisis le moment culte.');bulletin(d,acteur);
    A.textContent=VOTE.fait?'A voté !':'Je vote';A.disabled=VOTE.fait||!complet;montre('vote','action');return}
  if(ph==='notes'){const R=S.res;titre('Les notes du public');texte('');
    if(R)pose('notes'+d.u,C=>{for(const[role,id,v]of[['Le discours',d.o,R.o],['La traduction',d.i,R.i]]){const q=carte(role);q.append(gras(nomDe(id)),typo(' : '+virgule(v)+' sur 5'));C.append(q)}
      const q=carte('Le moment culte'),wm=d.w[R.m];q.append(typo('Phrase '+(R.m+1)+(wm?' : « '+wm[0]+' »':'')));C.append(q)});montre(...(R?['cartes']:[]));return}
  if(ph==='journal'){titre('Le journal du soir');texte('Regardez l’écran : le moment culte repasse à la télévision.');montre();return}
  if(ph==='fin'){titre('Le palmarès');const mes=(S.prix||[]).filter(p=>p[1]===moi.id).map(p=>PRIX[p[0]][0]),g=S.gage&&S.gage[0]===moi.id?S.gage[1]:'';
    texte(g?'Ton gage : '+g:mes.length?'Tu remportes : '+mes.join(', ')+'.':'');const L=$('rang'),sig=JSON.stringify(S.pal);
    if(L.dataset.sig!==sig){L.dataset.sig=sig;L.replaceChildren();for(const[id,n]of S.pal||[]){const li=el('li'),i=el('i');i.style.background=coulDe(id);li.append(i,el('span',nomDe(id)),el('b',n+' pts'));if(id===moi.id)li.className='je';L.append(li)}}
    A.textContent='Nouvelle séance';A.disabled=false;montre('rang','action');return}
  montre()}
/* les jauges du micro, image par image */
function jauges(){requestAnimationFrame(jauges);if(!entre||!MIC.ok)return;const l=Math.round((MIC.dort?0:MIC.niv)*100)+'%';if(!$('micro').hidden)$('jauge').firstElementChild.style.width=l;if(!$('tour').hidden)$('jaugeT').firstElementChild.style.width=monTour()>=0?l:'0'}
jauges();
/* pendant mon tour (et à l'accueil), le niveau du micro et le nombre de syllabes partent vers l'écran */
let dNiv=-1,dSy=-1,tNiv=0;setInterval(()=>{if(!entre||!S||!MIC.ok)return;const t=now(),mien=monTour()>=0;if(!mien&&S.ph!=='attente')return;const v=Math.round(MIC.niv*9);if(v!==dNiv||SYL.n!==dSy||(mien&&t-tNiv>.4)){dNiv=v;dSy=SYL.n;tNiv=t;vif({nv:v,sy:SYL.n})}},80);
setInterval(()=>{if(entre){veille();suit()}},250);
addEventListener('pagehide',()=>{if(entre)publie('/a/',{t:'quitte',k:'q'+Date.now()})});
/* pour les essais */
window.MANETTE={MIC,PRISE,FILE,SYL,VOTE,CHOIX,get S(){return S},get direct(){return direct_()},get secret(){return!!secret}};
}
