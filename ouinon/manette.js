/* Ni oui ni non : le téléphone. Dans le jury, c'est un buzzer puis un bulletin de vote ; sur le gril, c'est un micro.
   Le micro ne s'ouvre que pour l'invité sur le gril, quand il touche « Je suis prêt », et se referme à la fin de son passage.
   Pendant le passage, le téléphone :
   - dit à l'écran si l'invité parle (c'est ce qui fait tomber la question suivante) et à quel niveau (l'aiguille du magnétophone) ;
   - garde en mémoire les dernières secondes ; quand l'écran les demande après un buzz, il les envoie par la liaison directe, ou chiffrées
     par le relais (voir voie.js). Elles ne sont écrites nulle part.
   Le téléphone renvoie sans cesse tout son état (gestes datés) : un message perdu est rattrapé par le suivant.
   Réglages à retoucher après essai : RETARD_MICRO, et les seuils de VOIX (ce qui compte comme « il parle »). */
{
const RETARD_MICRO=.04,GARDE=14,/* secondes de bande gardées dans le téléphone */
  /* « il parle » : marge au-dessus du bruit de fond (dB), écart toléré sous sa propre voix (dB), plancher (dB), blocs de 40 ms à la suite pour y croire
     (un clic ou un tic-tac de la télé ne suffit pas), temps pendant lequel on le croit encore après le dernier son (s) */
  VOIX={marge:9,sous:16,plancher:-56,suite:3,tenue:.28};
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const el=(t,cl,x)=>{const e=document.createElement(t);if(cl)e.className=cl;if(x!==undefined)e.textContent=x;return e},met=(e,t)=>{if(e.textContent!==t)e.textContent=t},cache=(e,v)=>{if(e.hidden!==v)e.hidden=v};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),reel=()=>performance.now()/1000,/* jamais de vibreur tant que le micro est ouvert : il s'entend dans la bande, plus fort que la voix */
  vib=p=>{try{if(typeof MIC!=='undefined'&&(MIC.ok||MIC.ouvre))return;navigator.vibrate&&navigator.vibrate(p)}catch(e){}};
const h=location.hash.slice(1).split('-'),code=(h[0]||'').toUpperCase().replace(/[^A-Z]/g,'').slice(0,4),pref=+h[1]||0;
const NOMS=['Alibi','Indice','Mystère','Témoin','Loupe','Énigme','Complice','Enquête'];
const moi={id:ls('cn_id')||Math.random().toString(36).slice(2,10).padEnd(8,'0'),n:ls('cn_nom')||NOMS[Math.random()*NOMS.length|0],c:+(ls('cn_coul')??(Math.random()*COULEURS.length|0))};ls('cn_id',moi.id);if(!(moi.c>=0&&moi.c<COULEURS.length))moi.c=0;
$('nom').value=moi.n;COULEURS.forEach(([n,hx],i)=>{const b=el('button');b.type='button';b.style.background=hx;b.setAttribute('aria-label',n);b.onclick=()=>{moi.c=i;peint()};$('couleurs').append(b)});
function peint(){document.documentElement.style.setProperty('--c',COULEURS[moi.c][1]);[...$('couleurs').children].forEach((b,i)=>b.classList.toggle('choisi',i===moi.c))}peint();
if(!code){$('pascode').textContent='Scanne le QR code du jeu pour entrer.';$('go').disabled=true}
if(AU_MUR)$('g_ou').textContent='place-toi près de l’écran';else $('g_ou').textContent='place-toi au bord de l’image';
let page='accueil',entre=false;function montre(id){if(id===page)return;page=id;for(const e of document.querySelectorAll('.ecran'))e.classList.toggle('on',e.id===id);scrollTo(0,0)}
let veille=null;async function eveil(){try{if('wakeLock' in navigator&&!veille){veille=await navigator.wakeLock.request('screen');veille.addEventListener('release',()=>{veille=null})}}catch(e){}}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'&&entre){eveil();envoie(true);if(MIC.ctx&&MIC.ok&&MIC.ctx.state!=='running')MIC.ctx.resume().catch(()=>{})}});
$('go').onclick=()=>{moi.n=($('nom').value.trim()||moi.n).slice(0,12);ls('cn_nom',moi.n);ls('cn_coul',moi.c);entre=true;eveil();montre('attente');connecte(pref,0)};

/* ---------- relais ---------- */
let client=null,ok=false,der=0,vu=0,sale=false;
/* les gestes sont datés (compteurs basés sur l'heure, donc plus grands après un rechargement de la page) */
const A={k:'',go:0,pret:0,passe:0,avoue:0,bz:[0],vo:null,re:0,rj:0,rg:[0,0,0],mi:0,pub:'',ck:0},neuf=()=>Math.floor(Date.now()/100)%2e9;
try{const q=JSON.parse(sessionStorage.getItem('on_etat')||'{}');if(q.k){A.k=q.k;A.vo=q.vo??null}}catch(e){}
const garde=()=>{try{sessionStorage.setItem('on_etat',JSON.stringify({k:A.k,vo:A.vo}))}catch(e){}};
function connecte(i,essai){const L=listeRelais(),url=L[i%L.length];ok=false;etat('Connexion au relais '+(i%L.length+1)+'…');
  const c=brancheRelais(url,[SUJET+code+'/r/'+moi.id],(t,m)=>{if(c===client)recoit(m)},e=>{if(c!==client)return;if(e==='ok'){ok=true;etat('');envoie(true)}else{ok=false;etat('Connexion perdue, on réessaie…')}});
  if(client)try{client.end(true)}catch(e){}client=c;
  setTimeout(()=>{if(client===c&&(!ok||!vu)&&essai<L.length*3)connecte(i+1,essai+1)},8000)}
function envoie(force){if(!client||!ok||!entre)return;const t=reel();if(!force&&t-der<(sale?.35:1.2))return;der=t;sale=false;A.mi=MIC.ok?1:MIC.refus?2:0;A.pub=mesCles?mesCles.pub:'';A.ck=secret?1:0;
  client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,n:moi.n,c:moi.c,...A}),{qos:0})}
/* messages vifs : par la liaison directe si elle est ouverte, sinon par le relais */
const direct_=()=>!!dc&&dc.readyState==='open';
function vif(m){const s=JSON.stringify({id:moi.id,...m});if(direct_())try{dc.send(s);return}catch(e){}if(client&&ok)client.publish(SUJET+code+'/d/'+moi.id,s,{qos:0})}
const etat=t=>met($('etat'),t);

/* ---------- clé secrète et liaison directe (seulement pour l'invité sur le gril) ---------- */
let mesCles=null,secret=null,pubEcran='',pc=null,dc=null,kSig='',tDirect=-99;
if(VOIE.sur)VOIE.cles().then(k=>{mesCles=k;envoie(true)}).catch(()=>{});
async function direct(){if(!VOIE.directOk||pc||reel()-tDirect<10||!ok)return;tDirect=reel();try{const r=await VOIE.appelle();kSig=Math.random().toString(36).slice(2,9);pc=r.pc;dc=r.dc;
    dc.onmessage=e=>{if(typeof e.data!=='string')return;let m;try{m=JSON.parse(e.data)}catch(_){return}recoit(m)};dc.onopen=()=>{pings.length=0;sansPong=0};dc.onclose=()=>{if(dc===r.dc)coupe()};
    client&&ok&&client.publish(SUJET+code+'/d/'+moi.id,JSON.stringify({id:moi.id,sdp:r.sdp,k:kSig}),{qos:0});const lui=pc;setTimeout(()=>{if(pc===lui&&!direct_())coupe()},9000)}catch(e){coupe()}}
function coupe(){try{dc&&dc.close()}catch(e){}try{pc&&pc.close()}catch(e){}pc=dc=null}
/* l'heure de l'écran = la mienne + dec. On garde l'aller-retour le plus court des dernières mesures : c'est le plus juste. */
let dec=null;const pings=[];
function pong(m){const t=reel(),rtt=t-m.z;sansPong=0;if(rtt<0||rtt>3)return;pings.push({rtt,d:m.s+rtt/2-t,t});while(pings.length>12||(pings.length&&t-pings[0].t>90))pings.shift();dec=pings.reduce((a,b)=>b.rtt<a.rtt?b:a).d}
let dPing=0,sansPong=0;

/* ---------- le micro ---------- */
const MIC={ctx:null,flux:null,ok:false,refus:false,ouvre:false,fe:48000,cal:null,cals:[],niv:0,src:null,noeud:null,muet:null,tBloc:0,reveil:0,relances:0};
const VAD={nf:null,ref:-30,parle:false,tVoix:-9,suite:0};
const RUBAN={blocs:[],n:0,tFin:0,a:0,acc:0};
async function ouvreMicro(){if(MIC.ok||MIC.ouvre)return;MIC.ouvre=true;MIC.refus=false;
  try{if(!MIC.ctx){const C=window.AudioContext||window.webkitAudioContext;MIC.ctx=new C({latencyHint:'interactive'})}MIC.ctx.resume().catch(()=>{});
    /* une voix : on laisse le téléphone nettoyer le bruit de la pièce, mais pas régler son niveau tout seul (il remonterait les rires de la salle pendant les silences) */
    MIC.flux=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:false,channelCount:1},video:false});
    const ctx=MIC.ctx,src=ctx.createMediaStreamSource(MIC.flux),muet=ctx.createGain();muet.gain.value=0;MIC.fe=ctx.sampleRate;MIC.cals=[];MIC.cal=null;let n;
    try{await ctx.audioWorklet.addModule('capte.js');n=new AudioWorkletNode(ctx,'capte',{numberOfInputs:1,numberOfOutputs:1,channelCount:1,channelCountMode:'explicit'});n.port.onmessage=e=>bloc(e.data.s,e.data.f)}
    catch(e){/* vieux navigateur : même travail dans la page */let f=null;n=ctx.createScriptProcessor(2048,1,1);n.onaudioprocess=ev=>{const s=new Float32Array(ev.inputBuffer.getChannelData(0));if(f===null)f=Math.round(ctx.currentTime*ctx.sampleRate);bloc(s,f);f+=s.length}}
    src.connect(n);n.connect(muet);muet.connect(ctx.destination);MIC.src=src;MIC.noeud=n;MIC.muet=muet;MIC.ok=true;MIC.tBloc=reel();MIC.reveil=0;VAD.nf=null;VAD.parle=false;RUBAN.blocs=[];RUBAN.n=0;RUBAN.a=0;RUBAN.acc=0;
    for(const t of MIC.flux.getTracks())t.onended=()=>{if(MIC.flux&&MIC.flux.getTracks().includes(t))fermeMicro()}}
  catch(e){MIC.ok=false;MIC.refus=true}
  MIC.ouvre=false;sale=true;envoie(true);suit()}
function fermeMicro(){if(!MIC.ok&&!MIC.flux)return;MIC.ok=false;try{MIC.noeud&&(MIC.noeud.port&&(MIC.noeud.port.onmessage=null),MIC.noeud.disconnect())}catch(e){}try{MIC.src&&MIC.src.disconnect()}catch(e){}try{MIC.muet&&MIC.muet.disconnect()}catch(e){}
  try{for(const t of MIC.flux?MIC.flux.getTracks():[]){t.onended=null;t.stop()}}catch(e){}MIC.flux=MIC.src=MIC.noeud=MIC.muet=null;MIC.niv=0;VAD.parle=false;RUBAN.blocs=[];RUBAN.n=0;try{MIC.ctx&&MIC.ctx.suspend()}catch(e){}sale=true;envoie(true)}
/* un bloc d'échantillons du micro (f = numéro du premier, dans l'horloge audio), environ 40 ms */
function bloc(s,f){if(!MIC.ok)return;MIC.tBloc=reel();const fe=MIC.fe,t=reel(),d=t-(f+s.length)/fe;/* l'heure de chaque bloc : le plus petit retard des deux dernières secondes (si le son a sauté, on se recale vite) */MIC.cals.push(d);if(MIC.cals.length>48)MIC.cals.shift();MIC.cal=Math.min(...MIC.cals);
  let q=0;for(let i=0;i<s.length;i+=2)q+=s[i]*s[i];const db=10*Math.log10(q/(s.length/2)+1e-10),v=clamp((db+58)/46,0,1);MIC.niv=v>MIC.niv?v:MIC.niv*.75+v*.25;
  /* parle-t-il ? Le bruit de fond se mesure tout seul (il redescend vite, remonte lentement) ; une voix est nettement au-dessus,
     et pas trop loin sous le niveau de sa propre voix, mesuré au serment : les rires de la salle, plus lointains, ne comptent pas. */
  const duree=s.length/fe;if(VAD.nf===null||db<VAD.nf)VAD.nf=VAD.nf===null?db:VAD.nf+(db-VAD.nf)*.5;else VAD.nf+=Math.min(db-VAD.nf,2.5*duree);
  const seuil=Math.max(VAD.nf+VOIX.marge,VAD.ref-VOIX.sous,VOIX.plancher),voix=db>seuil;
  if(voix){VAD.suite++;if(VAD.suite>=VOIX.suite){VAD.tVoix=t;if(db>VAD.ref-8)VAD.ref+=(db-VAD.ref)*(S&&S.ph==='serment'?.25:.04)}}else VAD.suite=0;
  const parle=t-VAD.tVoix<VOIX.tenue;if(parle!==VAD.parle){VAD.parle=parle;niveau(true)}
  /* la bande : ramenée à 16 000 échantillons par seconde (chaque échantillon gardé est la moyenne de ceux qu'il recouvre) */
  const r=fe/VOIE.FE,o=new Int16Array(Math.ceil(s.length/r)+2);let n=0;
  for(let i=0;i<s.length;i++){let deb=i;for(;;){const borne=RUBAN.a+r;if(borne<=i+1){RUBAN.acc+=s[i]*(borne-deb);const x=RUBAN.acc/r;o[n++]=x>1?32767:x<-1?-32768:Math.round(x*32767);RUBAN.acc=0;RUBAN.a=borne;deb=borne;if(deb>=i+1-1e-9)break}else{RUBAN.acc+=s[i]*(i+1-deb);break}}}
  RUBAN.a-=s.length;RUBAN.blocs.push(o.subarray(0,n));RUBAN.n+=n;RUBAN.tFin=(f+s.length)/fe+MIC.cal-RETARD_MICRO;
  while(RUBAN.blocs.length>1&&RUBAN.n-RUBAN.blocs[0].length>GARDE*VOIE.FE){RUBAN.n-=RUBAN.blocs[0].length;RUBAN.blocs.shift()}}
/* le niveau et « il parle » partent vers l'écran, tant que l'interrogatoire dure */
let dNiv=-1,tNiv=0;
function niveau(force){if(!MIC.ok||!S||!S.moi||!['serment','question'].includes(S.ph))return;const t=reel(),v=Math.round(MIC.niv*9);if(!force&&v===dNiv&&t-tNiv<.35)return;if(!force&&t-tNiv<.11)return;dNiv=v;tNiv=t;vif({nv:v,p:VAD.parle?1:0})}

/* ---------- la preuve : l'écran demande un morceau de bande (entre les instants a et b de son horloge) ---------- */
let ENVOI={u:'',essais:0,t:-9,cours:false,x:null,o:null,cle:null,rien:0};
function preuve(){if(!S||!S.moi||!S.dem)return;const d=S.dem,t=reel();if(ENVOI.u!==d.u)ENVOI={u:d.u,essais:0,t:-9,cours:false,x:null,o:null,cle:null,rien:0};
  /* rien à donner (micro fermé, ou endormi au moment du buzz : la réponse n'est pas sur la bande) : on le dit à l'écran, qui n'attend pas pour rien */
  if(!ENVOI.x&&(ENVOI.rien||!MIC.ok||t-MIC.tBloc>1.2)){/* dit une fois, c'est dit pour ce buzz : un micro rouvert après coup n'a rien entendu de la réponse */if(ENVOI.rien<3&&t-ENVOI.t>.7){ENVOI.rien++;ENVOI.t=t;vif({pb:d.u})}return}
  /* l'écran redemande la bande tant qu'il ne l'a pas : on la renvoie toutes les secondes et demie, quatre fois au plus */
  if(ENVOI.cours||ENVOI.essais>=4||t-ENVOI.t<1.5)return;const D=dec??0;
  /* on attend que le micro ait capté jusqu'à la fin de l'extrait (une demi-seconde au plus) ; sans heure commune, on envoie les dernières secondes */
  if(!ENVOI.x&&dec!==null&&RUBAN.tFin<d.b-D&&t<d.b-D+.6)return;ENVOI.essais++;ENVOI.t=t;ENVOI.cours=true;const E=ENVOI;envoieBande(E,d,D).catch(()=>{}).finally(()=>{E.cours=false})}
/* L'extrait est découpé UNE fois, au premier envoi : les renvois portent exactement le même son (et, par le relais, exactement le même paquet
   chiffré : l'écran comble les morceaux perdus avec ceux du renvoi, ce qui ne marche que s'ils sont identiques). */
function extrait(d,D){const FE=VOIE.FE,tout=new Int16Array(RUBAN.n);let p=0;for(const q of RUBAN.blocs){tout.set(q,p);p+=q.length}
  /* la bande commence après le buzz (micro rouvert trop tard) : rien à donner */
  if(dec!==null&&RUBAN.tFin-RUBAN.n/FE>d.b-D-.4)return null;
  let i1=tout.length,i0=Math.max(0,i1-Math.round((d.b-d.a)*FE));
  if(dec!==null){i1=clamp(tout.length-Math.round((RUBAN.tFin-(d.b-D))*FE),0,tout.length);i0=clamp(tout.length-Math.round((RUBAN.tFin-(d.a-D))*FE),0,i1)}
  if(i1-i0<FE*.4){i1=tout.length;i0=Math.max(0,i1-Math.round(Math.min(5.5,d.b-d.a)*FE))}
  const x=tout.slice(i0,i1);if(x.length<FE*.2)return null;
  /* une voix faible (micro peu sensible, téléphone tenu loin) est remontée avant d'être compressée, sinon elle se perd dans le grain */
  let pic=1;for(let i=0;i<x.length;i++){const v=x[i]<0?-x[i]:x[i];if(v>pic)pic=v}const g=Math.min(16,9000/pic);if(g>1.2)for(let i=0;i<x.length;i++)x[i]=Math.round(x[i]*g);
  return x}
async function envoieBande(E,d,D){if(!E.x)E.x=extrait(d,D);const x=E.x;if(!x){E.essais--;E.rien=1;vif({pb:d.u});return}
  const relais=!!(secret&&client&&ok),ar=pings.length?Math.min(...pings.map(q=>q.rtt)):9;
  /* premier envoi par la liaison directe ; si l'écran redemande, c'est qu'elle n'a rien porté : les renvois passent par le relais.
     Liaison directe par Internet (téléphone en 4G, aller-retour long) : son compressé, quatre fois plus léger. */
  if(direct_()&&(E.essais<2||!relais)){try{await VOIE.envoieDirect(dc,ar>.035?VOIE.paquet({u:d.u,c:'adpcm',nb:x.length},VOIE.adpcm(x)):VOIE.paquet({u:d.u,c:'pcm',nb:x.length},VOIE.pcm(x)));return}catch(_){}}
  if(!relais)return;if(!E.o||E.cle!==secret){E.cle=secret;E.o=await VOIE.chiffre(secret,VOIE.paquet({u:d.u,c:'adpcm',nb:x.length},VOIE.adpcm(x)))}
  const o=E.o,T=6600,nm=Math.ceil(o.length/T);
  for(let j=0;j<nm;j++){client.publish(SUJET+code+'/d/'+moi.id,JSON.stringify({id:moi.id,v:[d.u,j,nm,VOIE.b64(o.subarray(j*T,(j+1)*T))]}),{qos:0});await new Promise(r=>setTimeout(r,30))}}

/* ---------- ce que dit l'écran ---------- */
let S=null,fin=0,cleVu='',pretLocal=false,buzzLocal=0,voteLocal=null,surGril=false;
function recoit(m){if(!m)return;
  if(typeof m.pubE==='string'){if(m.pubE!==pubEcran&&mesCles){pubEcran=m.pubE;VOIE.secret(mesCles.prive,m.pubE).then(s=>{secret=s;envoie(true)}).catch(()=>{})}return}
  if(typeof m.z==='number')return pong(m);
  if(typeof m.sdp==='string'){if(pc&&m.kd===kSig)pc.setRemoteDescription({type:'answer',sdp:m.sdp}).catch(()=>{});return}
  if(!m.ph)return;const t=reel();vu=t;etat('');if(m.co!==undefined&&m.co!==moi.c){moi.c=m.co;peint()}const neuve=m.cle!==cleVu;cleVu=m.cle;S=m;fin=t+(m.t||0);
  if(m.k&&m.k!==A.k){A.k=m.k;A.vo=null;pretLocal=false;voteLocal=null;garde()}
  /* le micro et la liaison directe ne vivent que pendant mon passage */
  const enTour=!!m.moi&&['appel','serment','question','buzz','preuve','vote','verdict'].includes(m.ph);
  surGril=enTour;if(!enTour){if(MIC.ok||MIC.flux)fermeMicro();MIC.relances=0;if(pc)coupe();dec=null;pings.length=0}else if(!pc)direct();
  suit(neuve)}
/* réglages de la partie, ouverts à tous avant le départ */
const REG=[['Niveau de départ',[['1',1],['2',2],['3',3],['4',4]]],['Passages sur le gril',[['1 fois',1],['2 fois',2],['3 fois',3]]],['Questions par passage',[['10',0],['14',1],['18',2]]]];
REG.forEach(([titre,L],i)=>{$('reg').append(el('span','',titre));const d=el('div');for(const[x,v]of L){const b=el('button','',x);b.type='button';b.dataset.v=v;b.onclick=()=>{A.rg=[i,v,neuf()];envoie(true);vib(15)};d.append(b)}$('reg').append(d)});
function reglages(v){[...$('reg').querySelectorAll('div')].forEach((d,i)=>[...d.children].forEach(b=>b.classList.toggle('oui',!!v&&v[i]===+b.dataset.v)))}
$('commence').onclick=()=>{A.go=neuf();envoie(true);vib(20)};
function etiquettes(e,m){const L=m.mots||[],nm=m.nm||0,k=L.join('|')+nm;if(e.dataset.k===k)return;e.dataset.k=k;e.replaceChildren(...L.map((t,i)=>el('span',i>=L.length-nm?'maudit':'',t)))}
const reste=()=>Math.max(0,Math.ceil(fin-reel()));

function suit(neuve){const m=S;if(!m||!entre)return;const ph=m.ph;
  if(ph==='plein'){montre('attente');met($('a_titre'),'La salle est pleine');met($('a_texte'),'Douze invités jouent déjà. Regarde l’écran !');cache($('reg'),true);cache($('commence'),true);return}
  if(ph==='attente'){montre('attente');met($('a_titre'),m.cd?'Début dans '+m.cd+'…':'Bienvenue, '+m.n+' !');met($('a_texte'),m.np>1?m.np+' invités sont là. Quand tout le monde est entré, lancez l’interrogatoire.':'Tu es seul pour l’instant : tu peux essayer, mais il faut un jury pour buzzer. À deux ou plus, c’est le vrai jeu.');cache($('reg'),!!m.cd);cache($('commence'),!!m.cd);reglages(m.rg);return}
  if(ph==='bilan'||ph==='fin')return bilan(m,neuve);
  if(m.moi)gril(m,neuve);else jury(m,neuve)}

/* ---------- dans le jury : le buzzer, puis le vote ---------- */
function jury(m,neuve){montre('jury');const ph=m.ph,cas=m.cas,B=$('buzz'),acc=m.acc?m.acc[0]:'';
  if(ph==='manche'){$('j_etat').replaceChildren(document.createTextNode(m.ma[1]>1?'Tour de table '+m.ma[0]+' sur '+m.ma[1]:'Ni oui ni non'));met($('j_q'),'niveau '+m.ma[2])}
  else{$('j_etat').replaceChildren(document.createTextNode('Sur le gril : '),el('i','',acc));met($('j_q'),ph==='question'&&m.iq?'question '+m.iq[0]+' / '+m.iq[1]:m.pts+' pts')}
  etiquettes($('j_mots'),m);
  const vote=ph==='vote',res=ph==='verdict';cache($('j_vote'),!vote);cache($('j_res'),!res);cache(B,vote||res||ph==='preuve');
  if(neuve&&ph==='question'&&buzzLocal&&reel()-buzzLocal>1.5)buzzLocal=0;
  if(ph==='manche'){B.disabled=true;met(B,'PRÊT ?');met($('j_aide'),'« '+m.ma[3]+' » : '+m.ma[4])}
  else if(ph==='appel'||ph==='serment'){B.disabled=true;met(B,'PRÊT ?');met($('j_aide'),acc+' s’installe sous la lampe. Ouvre grand les oreilles !')}
  else if(ph==='question'){const gel=m.gel>0,vient=buzzLocal&&reel()-buzzLocal<1.5;B.disabled=gel;B.classList.toggle('enfonce',!!vient);met(B,gel?'BUZZER GRILLÉ · '+m.gel+' s':'BUZZ');
    met($('j_aide'),gel?'Fausse alerte : ton buzzer refroidit.':'Buzze dès que tu entends un mot interdit ! Une fausse alerte coûte 15 points.')}
  else if(ph==='buzz'){const mien=cas&&cas.mien;B.classList.remove('enfonce');B.disabled=!!mien||m.gel>0||!!(cas&&cas.av);met(B,mien?'BUZZÉ !':'MOI AUSSI !');met($('j_aide'),cas&&cas.av?acc+' avoue !':mien?'Tu as buzzé ! On rembobine la bande…':(cas?cas.par:'')+' a buzzé ! Tu l’as entendu aussi ?')}
  else if(ph==='preuve')met($('j_aide'),'Écoute bien la bande sur l’écran…');
  else if(vote&&cas){const peut=!!cas.peut,v=voteLocal!==null&&A.vo&&A.vo[0]===cas.k?voteLocal:cas.v;met($('j_aide'),'');
    met($('v_titre'),cas.seul?'Alors, tu maintiens ?':peut?'Coupable ou non coupable ?':'Tu as buzzé : pour toi, c’est coupable.');
    for(const[b,val]of[[$('v_c'),1],[$('v_n'),0]]){b.disabled=!peut;b.classList.toggle('choisi',v===val);b.classList.toggle('autre',v!==null&&v!==undefined&&v!==val)}
    cache($('v_re'),!cas.re);met($('v_etat'),cas.c+' coupable · '+cas.n+' non coupable · encore '+reste()+' s')}
  else if(res&&cas){const c=cas.vd===1;met($('j_aide'),'');met($('r_titre'),acc);const T=$('r_tampon');T.className='tampon '+(c?'c':'n');met(T,c?'COUPABLE':'NON COUPABLE');
    met($('r_texte'),c?(cas.av?'Aveux spontanés.':'Mot interdit entendu par '+cas.par+'.'):'Fausse alerte de '+cas.par+'.');const G=$('r_gain');cache(G,!cas.g);G.classList.toggle('moins',cas.g<0);met(G,(cas.g>0?'+':'−')+Math.abs(cas.g||0));if(neuve)vib(c?[60,40,60]:40)}}
$('buzz').onclick=()=>{if(!S||S.moi||!['question','buzz'].includes(S.ph)||S.gel>0)return;const t=reel();if(t-buzzLocal<.8)return;buzzLocal=t;A.bz=[neuf()];envoie(true);vib([70,30,70]);$('buzz').classList.add('enfonce');setTimeout(()=>$('buzz').classList.remove('enfonce'),260)};
function voter(v){if(!S||S.ph!=='vote'||!S.cas||!S.cas.peut)return;voteLocal=v;A.vo=[S.cas.k,v,neuf()];garde();envoie(true);vib(25);suit()}
$('v_c').onclick=()=>voter(1);$('v_n').onclick=()=>voter(0);
$('v_re').onclick=()=>{A.re=neuf();envoie(true);vib(15);cache($('v_re'),true)};

/* ---------- sur le gril : le micro ---------- */
function gril(m,neuve){montre('gril');const ph=m.ph,cas=m.cas,avant=ph==='appel',enCas=['buzz','preuve','vote','verdict'].includes(ph);
  cache($('g_avant'),!avant);cache($('g_direct'),avant||enCas);cache($('g_cas'),!enCas);
  if(neuve&&avant)vib([120,60,120]);
  if(avant){etiquettes($('g_mots0'),m);const b=$('pret');b.disabled=pretLocal;met(b,pretLocal?(MIC.ouvre?'Ouverture du micro…':'C’est parti…'):'Je suis prêt');cache($('passe'),pretLocal);
    if(MIC.refus)met($('g_mic'),'Micro refusé : tu joueras sans la bande, le jury jugera à l’oreille.');return}
  if(!enCas){const serment=ph==='serment',R=$('g_rec');etiquettes($('g_mots'),m);R.classList.toggle('on',MIC.ok);met(R.lastElementChild,MIC.ok?'Micro sur écoute':'Micro coupé');
    met($('g_titre'),serment?(m.mic?(m.ju?'C’est noté !':'Dis bien fort : « Je le jure ! »'):'Attention…'):'Réponds à voix haute !');
    cache($('g_cd'),!(serment&&!m.mic));met($('g_cd'),String(reste()));cache($('g_jauge'),!MIC.ok);
    met($('g_aide'),serment?(m.mic?'Tiens le téléphone près de ta bouche, comme un micro.':'Sans micro : réponds fort, face au jury.'):'Question '+m.iq[0]+' sur '+m.iq[1]+' · +'+(m.tp||0)+' points · regarde l’écran, pas ton téléphone !');
    cache($('micro'),MIC.ok||MIC.ouvre||serment);met($('micro'),MIC.refus?'Réessayer le micro':'Rouvrir le micro');cache($('avoue'),serment);return}
  const T=$('c_tampon'),G=$('c_gain');
  if(ph==='verdict'&&cas){const c=cas.vd===1;met($('c_titre'),m.n);cache(T,false);T.className='tampon '+(c?'c':'n');met(T,c?'COUPABLE':'NON COUPABLE');met($('c_texte'),c?'C’est fini pour ce passage.':'Fausse alerte : on reprend, reste concentré !');cache(G,!cas.g);met(G,'+'+(cas.g||0));if(neuve)vib(c?[200,80,200]:[40,40,40])}
  else{cache(T,true);cache(G,true);met($('c_titre'),cas&&cas.av?'Aveux !':'Buzz !');if(neuve&&ph==='buzz')vib([200,60,200]);
    met($('c_texte'),ph==='vote'?(cas?'Le jury délibère : '+cas.c+' coupable, '+cas.n+' non coupable.':''):cas&&cas.av?'On réécoute ta réponse sur l’écran…':(cas?cas.par:'')+' a entendu un mot interdit. Le jury réécoute la bande…')}}
$('pret').onclick=async()=>{if(pretLocal||!S||!S.moi)return;pretLocal=true;vib(30);suit();await ouvreMicro();A.pret=neuf();envoie(true);suit()};
$('passe').onclick=()=>{A.passe=neuf();envoie(true);vib(20)};
$('micro').onclick=()=>{vib(15);ouvreMicro()};
let tAveu=0;$('avoue').onclick=()=>{const t=reel();if(t-tAveu<1.5)return;tAveu=t;A.avoue=neuf();envoie(true);vib(60)};

/* ---------- la fin d'un passage, et le verdict final ---------- */
function bilan(m,neuve){montre('bilan');const f=m.ph==='fin',L=m.cl||[],i=L.findIndex(x=>x[0]===moi.id),x=L[i],r=x?1+L.filter(q=>q[3]>x[3]).length:0;if(neuve){scrollTo(0,0);vib(40)}
  const G=$('b_g'),bl=m.bl,acc=m.acc?m.acc[0]:'';
  if(f){met($('b_m'),'Verdict final');met($('b_t'),!x?'Classement':r===1?(L.length>1?'Tu gagnes !':x[3]+' points'):r+'e sur '+L.length);cache(G,true);met($('b_p'),x?x[3]+' points':'')}
  else if(bl){const[cause,tenu,pts,par,phrase]=bl;met($('b_m'),'Fin du passage');cache(G,!(m.moi&&cause!=='passe'&&cause!=='fuite'));met(G,'+'+pts);
    met($('b_t'),cause==='libre'?(m.moi?'Libre !':acc+' s’en sort !'):cause==='pris'?(m.moi?'Coupable !':acc+' a craqué'):m.moi?'Tour passé':acc+' '+phrase);
    met($('b_p'),cause==='libre'||cause==='pris'?tenu+(tenu>1?' questions tenues':' question tenue')+(cause==='pris'&&par?' · mot interdit entendu par '+par:'')+(cause==='libre'?' · '+phrase:''):'')}
  const Ti=$('titres'),kt=(m.ti||[]).join('|');if(Ti.dataset.k!==kt){Ti.dataset.k=kt;Ti.replaceChildren(...(m.ti||[]).map(t=>el('span','','★ '+t)))}cache(Ti,!f);
  const g=$('gage');cache(g,!(f&&m.ga));if(f&&m.ga){const c=m.ga.join('|');if(g.dataset.v!==c){g.dataset.v=c;g.replaceChildren(el('p','petit',m.ga[0]===m.n?'La peine est pour toi !':'La peine de '+m.ga[0]),el('h2','',m.ga[1]),el('p','',m.ga[2]));g.firstChild.style.color='#ffd23a'}}
  const c=JSON.stringify(L);if(c!==$('b_l').dataset.v){$('b_l').dataset.v=c;$('b_l').replaceChildren(...L.map(q=>{const d=el('div',q[0]===moi.id?'moi':'');d.append(el('span','',String(1+L.filter(z=>z[3]>q[3]).length)),el('span','',q[1]),el('span','',String(q[3])));return d}))}
  cache($('rejouer'),!f)}
$('rejouer').onclick=()=>{A.rj=neuf();envoie(true);vib(20)};

/* ---------- ce qui tourne tout le temps ---------- */
setInterval(()=>{envoie();if(vu&&reel()-vu>6)etat('L’écran ne répond plus…');if(S&&entre&&(S.ph==='vote'||S.ph==='serment'||S.ph==='question'&&!S.moi))suit()},250);
/* Un micro « ouvert » qui ne livre plus rien (appel, alarme, navigateur qui endort le son) : on le réveille ; s'il ne repart pas, on le
   rouvre une fois ; sinon on le ferme, l'écran repasse au rythme fixe et le bouton « Rouvrir le micro » revient. */
function veilleMicro(){if(!MIC.ok||!surGril)return;const t=reel();if(t-MIC.tBloc<1.2){MIC.reveil=0;return}
  if(!MIC.reveil){MIC.reveil=t;try{MIC.ctx&&MIC.ctx.resume().catch(()=>{})}catch(e){}return}
  if(t-MIC.reveil<2.5)return;MIC.reveil=0;fermeMicro();if(MIC.relances<1){MIC.relances++;/* à neuf : un nouveau moteur de son */try{MIC.ctx&&MIC.ctx.close()}catch(e){}MIC.ctx=null;ouvreMicro()}else suit()}
setInterval(()=>{if(!entre||!S)return;veilleMicro();niveau(false);preuve();
  if(MIC.ok&&page==='gril')$('g_jauge').firstElementChild.style.width=Math.round(MIC.niv*100)+'%';
  /* l'heure de l'écran, tant que je suis sur le gril (par la liaison directe, sinon par le relais) */
  if(surGril){const t=reel();if(t-dPing>(pings.length<6?.5:1.5)){dPing=t;
      /* une liaison directe « ouverte » mais qui ne répond plus (Wi-Fi qui a sauté) : on la coupe, tout repasse par le relais, et on en rouvre une */
      if(direct_()&&++sansPong>3){sansPong=0;coupe();tDirect=t+50/* pas de nouvel essai avant une minute */}vif({y:t})}}},100);
addEventListener('pagehide',()=>{garde();if(entre&&client&&ok)try{client.publish(SUJET+code+'/j/'+moi.id,JSON.stringify({id:moi.id,quitte:1}),{qos:0})}catch(e){}});
window.__manette={A,moi,MIC,VAD,RUBAN,get ENVOI(){return ENVOI},veilleMicro,get S(){return S},get page(){return page},get dec(){return dec},get direct(){return direct_()},get secret(){return!!secret}};
}
