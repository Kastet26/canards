/* La boîte à rythmes : l'écran, pour le mur, la télé ou le sol. Une grosse machine vue de dessus (image calculée, img/fond.webp) :
   douze pads, deux haut-parleurs, un grand écran en haut où s'écrit tout ce qu'il faut lire. Chaque téléphone enregistre un ou
   plusieurs sons de bouche, la machine en fait un morceau, et les pads s'allument à la couleur du joueur chaque fois que son son passe.
   Personne à l'ordinateur : tout se lance des téléphones. Pendant les enregistrements, l'écran se tait, pour que les micros
   n'entendent que les joueurs. Le son : machine.js ; les kits, les styles et la partition : morceaux.js. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
/* ---------- réglages à retoucher après essai (secondes) ---------- */
const ENREG=45,/* temps pour enregistrer ses sons */CHARGE=8,/* attente des dernières prises, au plus : on n'attend que si un téléphone envoie encore */BRAVO=22,/* le vote */FIN=75,AUTO=30,/* départ tout seul, après le deuxième micro */MAX=12;
const REG={morceaux:3,acc:2,long:0,boeuf:1,lecture:1};
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),hasard=L=>L[Math.random()*L.length|0],TAU=Math.PI*2,now=()=>performance.now()/1000+saut,uid=()=>Math.random().toString(36).slice(2,8);
let saut=0;/* avance de l'horloge, pour les essais */
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('ry_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('ry_code',code)}
try{Object.assign(REG,JSON.parse(ls('ry_reg')||'{}'))}catch(e){}
/* combien de morceaux ont déjà été faits sur cet ordinateur : le style et le kit changent à chaque morceau, d'une session à l'autre */
const SUITE={n:0};try{Object.assign(SUITE,JSON.parse(ls('ry_suite')||'{}'))}catch(e){}
/* les douze couleurs des joueurs, en version lumineuse (un pad « noir » ou « marron » ne s'allumerait pas) */
const LUM=['#ffd23a','#ff4136','#3d8bff','#3fdf63','#ff72c4','#ff8a1e','#a66bff','#fff3e0','#22e3d3','#8b90ff','#d08a45','#a9c0d0'];

/* ---------- joueurs et téléphones ---------- */
const J=new Map(),clients=[];let relaisOk=-1,mesCles=null;
if(VOIE.sur)VOIE.cles().then(k=>mesCles=k).catch(()=>{});
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/a/+',SUJET+code+'/d/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk))relaisOk=i})))}
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+suj,s,{qos:0})};
/* réponse à un seul téléphone : par sa liaison directe si elle est ouverte, sinon par le relais */
const repond=(p,m,direct)=>{if(direct&&p.dc&&p.dc.readyState==='open')try{p.dc.send(JSON.stringify(m));return}catch(e){}publie('/r/'+p.id,m)};
const nettoie=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Invité';
const la=id=>{const p=J.get(id);return!!p&&now()-p.vu<12},presents=()=>[...J.values()].filter(p=>la(p.id)),micros=()=>presents().filter(p=>p.mic);
function nomLibre(n,id){const pris=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.n));if(!pris.has(n))return n;for(let i=2;;i++){const m=n.slice(0,10)+' '+i;if(!pris.has(m))return m}}
const calme_=()=>['enregistre','charge'].includes(ph);/* l'écran ne fait aucun bruit pendant que les micros enregistrent */
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id);
  if(t.includes('/d/')){if(p){p.vu=now();if(m.sdp)signal(p,m);else vif(p,m,false)}return}
  if(!p){if(m.t==='quitte')return;if(J.size>=MAX){publie('/r/'+m.id,{plein:1});return}
    const pris=new Set([...J.values()].map(q=>q.c));let c=clamp(m.c|0,0,11);if(pris.has(c))c=hasard([...Array(12).keys()].filter(k=>!pris.has(k)));
    const places=new Set([...J.values()].map(q=>q.pad));let pad=0;while(places.has(pad))pad++;
    p={id:m.id,c,pad,mic:false,niv:0,tNiv:-9,fini:false,coeurs:0,fait:new Map(),pc:null,dc:null,direct:false,cle:null,pub:'',tCle:-9,morc:new Map(),arrive:now(),env:0};J.set(m.id,p);
    if(!calme_()&&ph!=='morceau')MACHINE.UI.pad(pad);if(micros().length<2)auto=0}
  p.vu=now();const n=nettoie(m.n);if(p.brut!==n){p.brut=n;p.n=nomLibre(n,p.id)}
  if(t.includes('/j/')){const mic=!!m.mi;if(mic!==p.mic){p.mic=mic;/* un micro de plus pendant le compte à rebours : on laisse le temps aux suivants de scanner */if(mic&&auto&&ph==='attente')auto=Math.max(auto,now()+12);diffuse(true)}p.env=m.env|0;
    if(typeof m.pub==='string'&&m.pub.length>40&&m.pub.length<200&&m.pub!==p.pub&&mesCles){p.pub=m.pub;p.cle=null;p.morc.clear();VOIE.secret(mesCles.prive,m.pub).then(k=>{if(p.pub===m.pub)p.cle=k}).catch(()=>{})}
    if(!m.ck&&mesCles&&now()-p.tCle>1.5){p.tCle=now();publie('/r/'+p.id,{cle:mesCles.pub})}}
  if(t.includes('/a/')&&typeof m.k==='string'&&m.k.length<20){if(!p.fait.has(m.k)){p.fait.set(m.k,1);if(p.fait.size>40)p.fait.delete(p.fait.keys().next().value);ACTIONS[m.t]?.(p,m);diffuse(true)}publie('/r/'+p.id,{k:m.k})}}
const ACTIONS={
  go(){if(ph==='attente'&&!depart&&micros().length>=1){depart=now()+2.3;MACHINE.UI.depart()}},
  /* le coup de cœur va à un son (une piste) ; on le réentend une fois par-dessus la boucle */
  coeur(p,m){if(ph!=='bravo'||!mor)return;const i=m.q|0,q=mor.P[i];if(!q||q.id===p.id)return;mor.votes.set(p.id,i);q.tVote=now();
    if(mor.jeu&&!mor.jeu.fini)mor.jeu.m.son(i,MACHINE.ctx.currentTime+.03,{v:2.4,n:ROLE[q.role].note?mor.part.style.acc[0][0]+24:undefined})},
  suite(p){if(ph==='bravo')p.fini=true},
  revoir(){if(ph==='bravo'&&mor&&mor.revus<2&&now()-t0>1){mor.revus++;joueMorceau()}},
  rejoue(){if(ph==='fin'&&now()-t0>2)lance()},
  quitte(p){fermeDirect(p);J.delete(p.id)}};

/* ---------- messages vifs : heure, niveau du micro, frappes du bœuf, morceaux de prise chiffrés ---------- */
function vif(p,m,direct){
  if(typeof m.y==='number')return repond(p,{z:m.y,s:now()},direct);
  if(typeof m.nv==='number'){p.niv=clamp(m.nv,0,9)/9;p.tNiv=now();return}
  if(Array.isArray(m.tp)){const i=m.tp[0]|0,h=+m.tp[1],q=mor&&mor.P[i];if(ph!=='morceau'||!q||q.id!==p.id||!isFinite(h)||!mor.jeu||mor.jeu.fini)return;
    const quand=mor.jeu.T0+(h-mor.T0),t=Math.max(quand,MACHINE.ctx.currentTime)-mor.jeu.T0;if(sectionA(mor.part,Math.floor(t/mor.part.pas/16)).S.libre)mor.jeu.tape(i,quand);return}
  if(Array.isArray(m.v)&&m.v.length===5){const[u,i,j,nm,d]=m.v;if(typeof u!=='string'||u.length>12||!(nm>0&&nm<=90)||!(j>=0&&j<nm)||typeof d!=='string'||d.length>9200||!p.cle)return;
    const k=u+'|'+(i|0);let q=p.morc.get(k);if(!q||q.nm!==nm){if(p.morc.size>60)p.morc.clear();q={nm,L:[],n:0};p.morc.set(k,q)}
    if(q.L[j]===undefined){q.L[j]=d;q.n++}
    if(q.n===nm){p.morc.delete(k);let o;try{const B=q.L.map(VOIE.deb64),t=B.reduce((a,b)=>a+b.length,0);o=new Uint8Array(t);let x=0;for(const b of B){o.set(b,x);x+=b.length}}catch(e){return}
      VOIE.dechiffre(p.cle,o).then(c=>extrait(p,VOIE.ouvre(c),false)).catch(()=>{})}}}
function fermeDirect(p){p.direct=false;try{p.dc&&p.dc.close()}catch(e){}try{p.pc&&p.pc.close()}catch(e){}p.pc=p.dc=null}
async function signal(p,m){if(!VOIE.directOk||typeof m.sdp!=='string'||m.sdp.length>9000||p.sigK===m.k)return;p.sigK=m.k;fermeDirect(p);
  try{const o=await directRepond(m.sdp,dc=>{if(p.sigK!==m.k)return;p.dc=dc;dc.binaryType='arraybuffer';const colle=VOIE.recolle(),ouvert=()=>{if(p.dc===dc){p.direct=true;diffuse(true)}};dc.onopen=ouvert;if(dc.readyState==='open')ouvert();dc.onclose=()=>{if(p.dc===dc){p.direct=false;diffuse(true)}};
      dc.onmessage=e=>{if(J.get(p.id)!==p)return;p.vu=now();if(typeof e.data==='string'){let q;try{q=JSON.parse(e.data)}catch(_){return}if(q)vif(p,q,true)}else{const o=colle(e.data);if(o)extrait(p,VOIE.ouvre(o),true)}}});
    if(p.sigK!==m.k){o.pc.close();return}p.pc=o.pc;publie('/r/'+p.id,{sdp:o.sdp,kd:m.k})}catch(e){}}

/* ---------- la session ---------- */
/* mor, le morceau en cours : {no, u, style, kit, sl, P:[{role, id, n, c, son, ok}], part (la partition), jeu (le son qui tourne), T0, votes} */
let ph='attente',t0=now(),fin=0,depart=0,auto=0,seance=[],mor=null,partie=0,enTraitement=0,palmares=[];
function phase(n,d=0){ph=n;t0=now();fin=d;for(const p of J.values())p.fini=false;$('suite').hidden=n==='attente'||!!window.GEOGAME;$('garder').hidden=!(mor&&(n==='bravo'||n==='fin'));diffuse(true)}
function arreteSon(){if(mor&&mor.jeu){mor.jeu.arrete(.3);mor.jeu=null}}
function accueil(){arreteSon();mor=null;depart=0;auto=0;phase('attente')}
function lance(){if(micros().length<1)return accueil();partie++;seance=[];for(const p of J.values())p.coeurs=0;prepare(0)}
/* un nouveau morceau : son style, son kit, et qui enregistre quoi (chacun son tour, en décalant d'un joueur à chaque morceau) */
function prepare(k){arreteSon();const L=micros().sort((a,b)=>a.arrive-b.arrive),n=L.length;if(!n)return accueil();const dec=(k+partie)%n,R=L.slice(dec).concat(L.slice(0,dec)),T=nbPistes(n),N=SUITE.n|0;
  mor={k,no:k+1,u:uid(),style:N%STYLES.length,kit:(N+Math.floor(N/STYLES.length))%KITS.length,sl:Math.floor(N/KITS.length),P:[],part:null,jeu:null,T0:0,votes:new Map(),revus:0,vivants:[]};
  for(let i=0;i<T;i++){const p=R[i%n];mor.P.push({role:ROLES[i],id:p.id,n:p.n,c:p.c,son:null,ok:false,tOk:-9,tVote:-9})}
  mor.part=partition(mor.style,T,{long:+REG.long,boeuf:+REG.boeuf});SUITE.n=N+1;ls('ry_suite',JSON.stringify(SUITE));phase('enregistre',ENREG*REG.lecture)}
/* une prise arrive d'un téléphone : on accuse réception, on la prépare (hors de l'image en cours) et on la range sur sa piste */
function extrait(p,r,direct){if(!r||!mor)return;const e=r.e;if(e.u!==mor.u)return;const q=mor.P[e.i];if(!q||q.id!==p.id)return;repond(p,{vu:[e.u,e.i]},direct);if(q.ok||!calme_())return;
  q.ok=true;q.tOk=now();enTraitement++;setTimeout(()=>{try{q.son=MACHINE.prepare(r.x,e.fe,q.role)}catch(_){}enTraitement--},0);diffuse(true)}
const sonsDe=m=>m.P.map(q=>({role:q.role,son:q.son||MACHINE.usine(q.role)}));
function charge(){phase('charge',CHARGE)}
function joueMorceau(){arreteSon();MACHINE.ouvre();mor.attendSon=!MACHINE.marche();mor.vivants=[];
  if(!mor.attendSon){mor.jeu=MACHINE.joue(mor.part,sonsDe(mor),{acc:+REG.acc});mor.T0=now()+(mor.jeu.T0-MACHINE.ctx.currentTime)}
  phase('morceau',mor.part.duree+2.6)}
function bravo(){if(!seance.includes(mor))seance.push(mor);if(mor.jeu){mor.vivants=mor.jeu.vivants;mor.jeu.arrete(.4)}mor.jeu=MACHINE.marche()?MACHINE.boucle(mor.part,sonsDe(mor),{acc:+REG.acc,volume:.36}):null;phase('bravo',BRAVO)}
function suivant(){if(!mor.compte){for(const i of mor.votes.values()){const p=J.get(mor.P[i].id);if(p)p.coeurs++}mor.compte=true}if(mor.no>=REG.morceaux)finale();else prepare(mor.no)}
function finale(){arreteSon();palmares=[...J.values()].filter(p=>seance.some(f=>f.P.some(q=>q.id===p.id))).sort((a,b)=>b.coeurs-a.coeurs).map(p=>[p.id,p.coeurs]);MACHINE.UI.fin();phase('fin',FIN)}
/* touche « la suite » : avance d'une étape */
function passe(){({attente(){if(micros().length>=1)depart=now()},enregistre:charge,charge:joueMorceau,morceau:bravo,bravo:suivant,fin:accueil})[ph]?.()}
const nomPasse=()=>ph==='attente'?'Lancer la partie':ph==='fin'?'Rejouer':'Passer';
const tous=(L,f)=>L.length>0&&L.every(f);
function tick(){const T=now(),e=T-t0,r=fin-e;
  for(const p of J.values())if(T-p.vu>(ph==='attente'||ph==='fin'?25:150)){fermeDirect(p);J.delete(p.id)}
  if(ph==='attente'){const n=micros().length;/* le départ tout seul ne vaut que pour la première session : ensuite, il faut le demander */if(n>=2&&!partie){if(!auto)auto=T+AUTO}else auto=0;if(depart&&T>=depart)lance();else if(!depart&&auto&&T>=auto)lance()}
  else if(ph==='enregistre'){const L=mor.P.filter(q=>la(q.id));if(!L.length&&e>3)return accueil();if(r<=0||(e>2&&tous(L,q=>q.ok)))charge()}
  else if(ph==='charge'){const reste=mor.P.some(q=>!q.ok&&la(q.id)),envoi=presents().some(p=>p.env>0);
    /* plus aucun micro n'enregistre : la machine peut refaire du bruit, une seconde de montée puis le morceau */
    if(mor.lanceA){if(T>=mor.lanceA)joueMorceau()}else if(!enTraitement&&((e>1.5&&!reste)||(e>2.4&&!envoi)||r<=0)){mor.lanceA=T+1;MACHINE.UI.charge()}}
  else if(ph==='morceau'){if(mor.attendSon){if(MACHINE.marche())joueMorceau();else t0=T}else if(r<=0||(mor.jeu&&mor.jeu.fini))bravo()}
  else if(ph==='bravo'){const L=presents();if(r<=0||(e>4&&tous(L,p=>p.fini||(mor.votes.has(p.id)&&e>8))))suivant()}
  else if(ph==='fin'){if(r<=0)accueil()}
  diffuse()}
let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<1)return;derDiff=T;const r=ph==='attente'?(depart?depart-T:auto?auto-T:0):fin?Math.max(0,fin-(T-t0)):0;
  const m={ph,k:partie,t:+r.toFixed(2),h:+T.toFixed(3),dep:depart?1:0,jo:presents().map(p=>[p.id,p.n,p.c,p.mic?1:0,p.fini?1:0,p.direct?1:0])};
  if(mor)m.f={u:mor.u,no:mor.no,tot:+REG.morceaux,st:mor.style,kit:mor.kit,sl:mor.sl,T0:+mor.T0.toFixed(3),son:mor.attendSon?0:1,o:[+REG.long?1:0,+REG.boeuf?1:0],P:mor.P.map(q=>[q.id,q.ok?1:0])};
  if(ph==='fin')m.pal=palmares;publie('/e',m)}

/* ---------- l'image ---------- */
const R=REPERES,cv=$('gl'),c=cv.getContext('2d');let W=0,H=0,u=1,ox=0,oy=0;
function taille(){const d=Math.min(devicePixelRatio||1,1.5);W=cv.width=Math.round(innerWidth*d);H=cv.height=Math.round(innerHeight*d);u=Math.min(W/1920,H/1080);ox=W/2-960*u;oy=H/2-720*u}
addEventListener('resize',taille);taille();
const IMG={};for(const n of['fond','pads','papier']){const i=new Image();i.src='img/'+n+'.webp';IMG[n]=i}
const TITRE='"Bebas Neue",Impact,sans-serif',TXT='"Barlow Semi",system-ui,sans-serif',ETQ='"Barlow Condensed","Barlow Semi",system-ui,sans-serif',MAIN='"Kalam","Comic Sans MS",cursive',SEG='"DSEG7",monospace';
const police=(z,f=TXT,g=600)=>{c.font=g+' '+z+'px '+f};
function ecrit(t,x,y,z,col,{f=TXT,g=600,al='center',max=0,base='middle'}={}){police(z,f,g);c.textAlign=al;c.textBaseline=base;c.fillStyle=col;const w=c.measureText(t).width,k=max&&w>max?max/w:1;
  if(k<1){c.save();c.translate(x,y);c.scale(k,1);c.fillText(t,0,0);c.restore()}else c.fillText(t,x,y);return w*k}
function lignes(t,z,max,f=TXT,g=600){police(z,f,g);const M=t.split(' '),L=[];let l='';for(const m of M){const e=l?l+' '+m:m;if(c.measureText(e).width>max&&l){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
/* un texte dans une boîte : la plus grande taille (jusqu'à zmax) qui tient en « nl » lignes au plus */
function bloc(t,x,y,l,h,zmax,col,{f=TXT,g=600,al='left',nl=2}={}){let z=zmax,L;for(;;){L=lignes(t,z,l,f,g);if((L.length<=nl&&L.length*z*1.14<=h)||z<=18)break;z-=2}
  const x0=al==='center'?x+l/2:x,y0=y+h/2-(L.length-1)*z*1.14/2;L.forEach((s,i)=>ecrit(s,x0,y0+i*z*1.14,z,col,{f,g,al,max:l}));return z}
function rr(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2))}
/* un pad allumé : l'image du pad éclairé, teintée de la couleur du joueur, ajoutée par-dessus le fond */
const teintes=new Map();
function lueur(i,col){const k=i+col;let t=teintes.get(k);if(t)return t;if(!IMG.pads.naturalWidth)return null;const z=R.zones[i];t=document.createElement('canvas');t.width=z[2];t.height=z[3];const x=t.getContext('2d');
  x.drawImage(IMG.pads,(i%6)*z[2],(i/6|0)*z[3],z[2],z[3],0,0,z[2],z[3]);x.globalCompositeOperation='multiply';x.fillStyle=col;x.fillRect(0,0,z[2],z[3]);
  /* la lumière déborde du cadre calculé : on la fond vers les bords, sinon on verrait une coupure nette sur les haut-parleurs */
  x.globalCompositeOperation='destination-in';for(const v of[0,1]){const g=v?x.createLinearGradient(0,0,0,z[3]):x.createLinearGradient(0,0,z[2],0),m=56/(v?z[3]:z[2]);g.addColorStop(0,'rgba(0,0,0,0)');g.addColorStop(m,'#000');g.addColorStop(1-m,'#000');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(0,0,z[2],z[3])}
  x.globalCompositeOperation='source-over';teintes.set(k,t);if(teintes.size>90)teintes.delete(teintes.keys().next().value);return t}
/* k : 0 = pad teinté mais éteint, 1 = allumé, jusqu'à 1,5 = éclat. Le caoutchouc prend la couleur du joueur, puis la lumière s'ajoute. */
function pad(i,col,k){k=clamp(k,0,1.5);const z=R.zones[i],r=R.pads[i],t=lueur(i,col);c.globalCompositeOperation='multiply';c.globalAlpha=.88;c.fillStyle=col;rr(r[0]+1,r[1]+1,r[2]-2,r[3]-2,11);c.fill();c.globalAlpha=1;
  if(t&&k>0){c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,k*.8);c.drawImage(t,z[0],z[1]);if(k>1){c.globalAlpha=(k-1)*.7;c.drawImage(t,z[0],z[1])}c.globalAlpha=1}c.globalCompositeOperation='source-over'}
function legende(i,txt,sous){const r=R.pads[i],cx=r[0]+r[2]/2,cy=r[1]+r[3]/2-(sous?10:0),max=r[2]-18;let z=40,L=[txt];police(z,ETQ,700);
  if(c.measureText(txt).width>max){if(txt.includes(' ')&&txt.length>9){for(z=28;z>17;z-=2){L=lignes(txt,z,max,ETQ,700);if(L.length*z*1.04<r[3]-(sous?44:20))break}}else z=Math.max(19,Math.floor(z*max/c.measureText(txt).width))}
  c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';
  const trace=(s,y,zz,col)=>{police(zz,ETQ,700);c.lineWidth=zz*.2;c.strokeStyle='rgba(0,0,0,.6)';c.strokeText(s,cx,y);c.fillStyle=col;c.fillText(s,cx,y)};
  L.forEach((s,j)=>trace(s,cy+(j-(L.length-1)/2)*z*1.04,z,'#fff'));if(sous)trace(sous,r[1]+r[3]-24,25,'#ffe9b0')}
function scotch(i,txt){const s=R.scotch[i];c.save();c.translate(s[0],s[1]);c.rotate(-s[4]*Math.PI/180);c.globalCompositeOperation='multiply';ecrit(txt,0,2,25,'#241d16',{f:MAIN,g:700,max:s[2]-14});c.restore()}
function led(k,a,col='255,70,40'){const p=R.led[k],g=c.createRadialGradient(p[0],p[1],0,p[0],p[1],24);g.addColorStop(0,'rgba('+col+','+a+')');g.addColorStop(.3,'rgba('+col+','+a*.5+')');g.addColorStop(1,'rgba('+col+',0)');
  c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(p[0]-24,p[1]-24,48,48);c.fillStyle='rgba(255,235,215,'+a+')';c.beginPath();c.arc(p[0],p[1],3.4,0,TAU);c.fill();c.globalCompositeOperation='source-over'}
function touche(k,a){const r=R.pas[k];c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,226,180,'+a+')';rr(r[0],r[1],r[2],r[3],7);c.fill();c.globalCompositeOperation='source-over'}
/* la membrane d'un haut-parleur qui avance : on regrossit un peu le centre de l'image */
function membrane(k,s){if(s<=1.002)return;const[x,y,rc]=R.hp[k],r=rc*1.1;c.save();c.beginPath();c.arc(x,y,r*s,0,TAU);c.clip();c.translate(x,y);c.scale(s,s);c.drawImage(IMG.fond,x-r,y-r,2*r,2*r,-r,-r,2*r,2*r);c.restore()}
function aiguille(k,v){const[x,y,l,h]=R.vu[k],px=x+l/2,py=y+h*1.18,L=h*1.06,a=(-40+80*clamp(v,0,1.06))*Math.PI/180;c.save();c.beginPath();c.rect(x,y,l,h);c.clip();c.lineCap='round';
  for(const[dx,dy,col,w]of[[3,5,'rgba(0,0,0,.22)',3.2],[0,0,'#1c1510',2.4]]){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(px+dx,py+dy);c.lineTo(px+dx+Math.sin(a)*L,py+dy-Math.cos(a)*L);c.stroke()}c.restore()}
/* un écran de la machine : f dessine dedans (x, y, largeur, hauteur) ; un reflet léger par-dessus */
function vitre(r,f,fond='#05080c',tourne){const[x,y,l,h]=r;c.save();rr(x+5,y+5,l-10,h-10,7);c.clip();c.fillStyle=fond;c.fillRect(x,y,l,h);c.save();if(tourne){c.translate(x+l/2,y+h/2);c.rotate(Math.PI);c.translate(-x-l/2,-y-h/2)}f(x+5,y+5,l-10,h-10);c.restore();
  const g=c.createLinearGradient(x,y,x+l*.42,y+h*1.4);g.addColorStop(0,'rgba(255,255,255,.085)');g.addColorStop(.5,'rgba(255,255,255,.02)');g.addColorStop(.51,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x,y,l,h);c.restore()}
let qrC=null,qrU='';
function qr(){const r=new URLSearchParams(location.search).get('relais'),lien=location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk);if(lien===qrU)return qrC;qrU=lien;const q=qrcode(0,'M');q.addData(lien);q.make();const n=q.getModuleCount(),z=8,m=2;
  qrC=document.createElement('canvas');qrC.width=qrC.height=(n+2*m)*z;const x=qrC.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,qrC.width,qrC.width);x.fillStyle='#14100c';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*z,(j+m)*z,z,z);return qrC}
/* la feuille scotchée sur le haut-parleur de droite, avec le QR code */
function feuille(a){if(a<=0||!IMG.papier.naturalWidth)return;const F=R.feuille,z=F.zone;c.globalAlpha=a;c.drawImage(IMG.papier,z[0],z[1]);c.save();c.translate(F.c[0],F.c[1]);c.rotate(-F.a*Math.PI/180);c.globalCompositeOperation='multiply';
  ecrit('SCANNEZ POUR ENTRER',0,-F.h/2+66,48,'#8a1c10',{f:TITRE,g:400,max:F.l-56});const s=Math.min(F.l-52,F.h-180);c.imageSmoothingEnabled=false;c.drawImage(qr(),-s/2,-F.h/2+98,s,s);c.imageSmoothingEnabled=true;
  ecrit(relaisOk<0?'connexion…':'code '+code,0,-F.h/2+98+s+36,34,'#2a2118',{f:ETQ,g:700});c.restore();c.globalAlpha=1}

const BLANC='#f6efe0',AMBRE='#ffb03a',DOUX='#9fb0c2';
let pompe=0,vuV=0,papier=1,derT=now();
const titreMorceau=()=>'MORCEAU '+mor.no+' SUR '+REG.morceaux+'  ·  '+mor.part.style.nom.toUpperCase()+'  ·  KIT « '+KITS[mor.kit].nom.toUpperCase()+' »';
function dessine(){requestAnimationFrame(dessine);const T=now(),e=T-t0,dt=Math.min(.1,Math.max(0,T-derT));derT=T;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.fillStyle='#120b07';c.fillRect(0,0,W,H);
  c.setTransform(u,0,0,u,ox,oy);
  if(!IMG.fond.naturalWidth){ecrit('La machine s’allume…',960,720,48,'#c4b69c');return}
  if(ox>1){const l=ox/u+2;c.drawImage(IMG.fond,0,0,6,1440,-l+1,0,l,1440);c.drawImage(IMG.fond,1914,0,6,1440,1919,0,l,1440)}
  c.drawImage(IMG.fond,0,0);
  const jeu=mor&&mor.jeu&&!mor.jeu.fini?mor.jeu:null,son=MACHINE.marche(),ta=jeu?jeu.temps():-1,Pt=mor&&mor.part,enJeu=ph==='morceau'&&jeu;
  /* les haut-parleurs et les vumètres suivent le son */
  const grave=jeu?jeu.m.grave():0,niv=jeu?jeu.m.niveau():0;pompe+=(clamp(grave*2.6,0,1)-pompe)*Math.min(1,dt*(grave*2.6>pompe?60:14));
  const cible=niv>1e-4?clamp((20*Math.log10(niv)+34)/30,0,1.05):0;vuV+=(cible-vuV)*Math.min(1,dt*(cible>vuV?18:5));
  papier+=((ph==='attente'||ph==='fin'?1:0)-papier)*Math.min(1,dt*4);
  membrane(0,1+.05*pompe);if(papier<.98)membrane(1,1+.05*pompe);
  /* les pads */
  if(ph==='attente'||ph==='fin'||!mor){const gagnant=ph==='fin'&&palmares.length&&palmares[0][1]>0?palmares[0][1]:-1;
    for(const p of J.values()){if(p.pad>11)continue;const frais=T-p.tNiv<1?p.niv:0,k=ph==='fin'?(p.coeurs===gagnant?.75+.35*Math.sin(T*6):.4):.3+.8*frais+.9*Math.exp(-(T-p.arrive)/.35);
      pad(p.pad,LUM[p.c],la(p.id)?k:.12);if(ph==='fin'){if(seance.some(f=>f.P.some(q=>q.id===p.id)))legende(p.pad,p.coeurs+' ♥')}else if(!p.mic)legende(p.pad,'SANS MICRO');scotch(p.pad,p.n)}}
  else mor.P.forEach((q,i)=>{let k=.3,sous='';const col=LUM[q.c];
    if(ph==='enregistre')k=q.ok?.62+.8*Math.exp(-(T-q.tOk)/.3):.2+.16*(1+Math.sin(T*4.2+i*.9));
    else if(ph==='charge')k=.3+.8*Math.max(0,1-Math.abs(((e*11)%(mor.P.length+3))-i)*.7);
    else if(ph==='morceau')k=jeu?.2+1.15*jeu.eclat(i,ta):.25;
    else if(ph==='bravo'){let n=0;for(const v of mor.votes.values())if(v===i)n++;k=.34+.9*Math.exp(-(T-q.tVote)/.4)+(jeu?.35*jeu.eclat(i,ta):0);if(n)sous='♥'.repeat(Math.min(n,5))}
    pad(i,col,k);legende(i,motDe(mor.kit,q.role,mor.sl).replace(/[«»]/g,'').trim(),sous||(ph==='enregistre'&&q.ok?'✓':!q.son&&(ph==='morceau'||ph==='bravo')?(q.role==='phrase'?'pas de prise':'son d’usine'):''));scotch(i,q.n);
    /* le son qui vient d'entrer dans le montage : un cadre blanc autour de son pad */
    if(enJeu)for(const[pi,s]of Pt.entrees)if(pi===i){const d=ta-Pt.t(s);if(d>=-.1&&d<16*Pt.pas){const r=R.pads[i];c.strokeStyle='rgba(255,255,255,'+(.9*(1-d/(16*Pt.pas)))+')';c.lineWidth=6;rr(r[0]-7,r[1]-7,r[2]+14,r[3]+14,16);c.stroke()}}});
  /* les seize pas */
  if(jeu&&ta>=0){const s=Math.floor(ta/Pt.pas)%16;for(let k=0;k<16;k++)if(k===s){led(k,1,k%4?'255,70,40':'255,170,60');touche(k,k%4?.22:.36)}else if(k%4===0)led(k,.18)}
  else if(ph==='enregistre'){const n=Math.ceil(16*clamp(1-e/fin,0,1));for(let k=0;k<n;k++)led(k,.75,'255,170,60')}
  else if(ph==='charge'){for(let k=0;k<16;k++)led(k,.3+.7*Math.max(0,Math.sin(T*9-k*.5)),'255,170,60')}
  else led(Math.floor(T*2.4)%16,.7);
  /* le tempo */
  vitre(R.tempo,(x,y,l,h)=>{ecrit('888',x+l/2,y+h/2+3,62,'rgba(255,60,30,.1)',{f:SEG,g:400});ecrit(mor?String(mor.part.style.bpm).padStart(3,' '):'---',x+l/2,y+h/2+3,62,'#ff5630',{f:SEG,g:400})},'#0b0202');
  /* le grand écran : tout ce qu'il faut lire est là, en haut */
  vitre(R.ecran,(x,y,l,h)=>{const m=26,xl=x+m,ll=l-2*m;
    if(ph==='attente'){const L=presents(),n=micros().length;ecrit('LA BOÎTE À RYTHMES',xl,y+52,84,AMBRE,{f:TITRE,g:400,al:'left'});
      ecrit('1 à 12 joueurs',x+l-m,y+50,34,DOUX,{f:ETQ,g:700,al:'right'});
      bloc('Chacun enregistre un son avec sa bouche. La machine en fait un morceau… et tout le monde danse.',xl,y+92,ll,74,34,BLANC);
      const msg=!L.length?'Scannez le QR code avec votre téléphone, puis autorisez le micro.':depart?'C’est parti !':auto&&n>=2?'Départ dans '+Math.max(0,Math.ceil(auto-T))+' s. Pour partir tout de suite : « Lancer la partie » sur un téléphone.':n?'Parlez dans votre téléphone : votre pad s’allume. Puis « Lancer la partie » sur un téléphone.':'Il faut au moins un micro : touchez « Activer mon micro » sur le téléphone.';
      bloc(msg,xl,y+h-66,ll,56,32,AMBRE,{nl:1});return}
    if(!mor)return;
    ecrit(titreMorceau(),xl,y+30,31,AMBRE,{f:ETQ,g:700,al:'left',max:ll});
    if(ph==='enregistre'){const n=mor.P.filter(q=>q.ok).length;bloc('Enregistrez vos sons sur vos téléphones !',xl,y+52,ll,92,64,BLANC,{nl:1});
      bloc('Tout près du micro, court et fort.  '+n+' son'+(n>1?'s':'')+' sur '+mor.P.length+' dans la machine.',xl,y+142,ll,44,32,DOUX,{nl:1});
      c.fillStyle='rgba(255,255,255,.13)';rr(xl,y+h-22,ll,10,5);c.fill();c.fillStyle=AMBRE;rr(xl,y+h-22,ll*clamp(1-e/fin,0,1),10,5);c.fill();return}
    if(ph==='charge'){bloc('La machine charge vos sons…',xl,y+50,ll,110,70,BLANC,{nl:1});bloc('Montez le son, écartez-vous : ça va danser.',xl,y+150,ll,50,34,DOUX,{nl:1});return}
    if(ph==='morceau'){if(!jeu){bloc('Le son est coupé : cliquez sur « Plein écran et son » sur l’ordinateur.',xl,y+52,ll,130,48,'#ff7a66');return}
      const mes=Math.max(0,Math.floor(ta/Pt.pas/16)),A=sectionA(Pt,mes),S=A.S;let cue=A.cue,col=BLANC;
      if(ta<0)cue='Prêts ?';
      else if(S.c==='montage'){/* les sons qui entrent dans cette mesure : un ou deux, chacun à la couleur de son joueur */
        const L=Pt.entrees.filter(([,s])=>(s>>4)===mes&&ta>=Pt.t(s));if(L.length){L.forEach(([pi],j)=>{const q=mor.P[pi];bloc(q.n+' : '+motDe(mor.kit,q.role,mor.sl),xl,y+56+j*62,ll,62,L.length>1||Pt.entrees.length>6?52:68,LUM[q.c],{nl:1})});cue=''}}
      /* le nom de la section, à droite du titre */
      police(34,TITRE,400);const wn=c.measureText(S.nom.toUpperCase()).width+34;rr(x+l-m-wn,y+10,wn,42,8);c.fillStyle=S.c==='drop'||S.c==='fin'?'#ff4a28':AMBRE;c.fill();ecrit(S.nom.toUpperCase(),x+l-m-wn/2,y+33,34,'#140c04',{f:TITRE,g:400});
      const fort=S.c==='drop'&&A.b<2||S.c==='fin';if(cue)bloc(cue,xl,y+56,ll,124,fort?112:68,fort?'#ffd23a':col,{f:fort?TITRE:TXT,g:fort?400:600,al:fort?'center':'left'});
      /* la frise du morceau : une case par section, le curseur avance */
      let px=xl;const tot=Pt.mesures,yb=y+h-24;for(const q of Pt.sections){const w=ll*q.n/tot;c.fillStyle=q===S?'rgba(255,176,58,.5)':'rgba(255,255,255,.14)';rr(px+2,yb,w-4,12,4);c.fill();px+=w}
      const pos=clamp(ta/Pt.pas/16/tot,0,1);c.fillStyle='#fff';rr(xl+ll*pos-3,yb-5,6,22,3);c.fill();return}
    if(ph==='bravo'){bloc('Quel est le son le plus fou ?',xl,y+52,ll,92,68,BLANC,{nl:1});bloc('Votez sur vos téléphones : le son choisi se fait réentendre.',xl,y+142,ll,44,32,DOUX,{nl:1});
      c.fillStyle='rgba(255,255,255,.13)';rr(xl,y+h-22,ll,10,5);c.fill();c.fillStyle=AMBRE;rr(xl,y+h-22,ll*clamp(1-e/fin,0,1),10,5);c.fill();return}
    if(ph==='fin'){const L=palmares.filter(([id])=>J.has(id)),top=L.length&&L[0][1]>0?L.filter(q=>q[1]===L[0][1]).map(q=>J.get(q[0]).n):[];
      c.fillStyle='#05080c';c.fillRect(x,y,l,62);ecrit('LE DISQUE D’OR',xl,y+32,40,AMBRE,{f:TITRE,g:400,al:'left'});
      bloc(top.length?(top.length>1?top.slice(0,-1).join(', ')+' et '+top[top.length-1]:top[0])+' : '+L[0][1]+' ♥':'Bravo à tous !',xl,y+56,ll,96,76,'#ffd23a',{nl:1});
      bloc('Nouvelle session : touchez le bouton sur un téléphone.',xl,y+156,ll,44,32,DOUX,{nl:1})}});
  /* le petit écran du bas : un rappel court, tourné vers ceux d'en face quand l'image est au sol */
  vitre(R.ecran2,(x,y,l,h)=>{let t='';if(ph==='attente')t='SCANNEZ LE QR CODE';else if(ph==='enregistre')t='ENREGISTREZ VOS SONS';else if(ph==='charge')t='ÇA CHARGE…';else if(ph==='bravo')t='VOTEZ !';else if(ph==='fin')t='BRAVO !';
    else if(jeu&&ta>=0){const mes=Math.floor(ta/Pt.pas/16),A=sectionA(Pt,mes);t=A.S.nom.toUpperCase()+(A.S.n>1?'  '+(A.b+1)+'/'+A.S.n:'')}else if(ph==='morceau')t='SON COUPÉ';
    ecrit(t,x+l/2,y+h/2+4,66,ph==='morceau'&&jeu?BLANC:AMBRE,{f:TITRE,g:400,max:l-30})},'#05080c',!MUR);
  aiguille(0,vuV);aiguille(1,vuV*(.94+.06*Math.sin(T*7)));
  feuille(papier);
  if(!son&&ph!=='morceau'){const[x,y,l,h]=R.ecran;rr(x+l/2-390,y+h+10,780,50,25);c.fillStyle='#b3261a';c.fill();ecrit('Son coupé : cliquez sur « Plein écran et son »',x+l/2,y+h+36,30,'#fff',{max:740})}}

/* ---------- boutons, réglages, démarrage ---------- */
let repos=0;const calme=()=>{document.body.classList.remove('calme');clearTimeout(repos);repos=setTimeout(()=>{if($('panneau').hidden)document.body.classList.add('calme')},3500)};for(const e of['mousemove','pointerdown','keydown'])addEventListener(e,calme);calme();
addEventListener('pointerdown',()=>MACHINE.ouvre(),true);addEventListener('keydown',()=>MACHINE.ouvre(),true);
$('plein').onclick=()=>{MACHINE.ouvre();if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});calme()};
$('suite').onclick=()=>passe();$('reglages').onclick=()=>{$('panneau').hidden=false;coche()};$('ferme').onclick=()=>{$('panneau').hidden=true;calme()};
/* « Garder le morceau » : le morceau est recalculé d'un coup et enregistré sur l'ordinateur (tous ceux de la session, à la fin) */
$('garder').onclick=async()=>{const b=$('garder'),L=(ph==='fin'?seance:[mor]).filter(Boolean);b.disabled=true;b.textContent='Calcul du fichier…';
  try{for(const m of L){const blob=await MACHINE.fichier(m.part,sonsDe(m),{acc:+REG.acc},m.vivants||[]),a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='boite-a-rythmes-'+m.no+'-'+STYLES[m.style].nom.toLowerCase().replace(/[^a-z]+/g,'-')+'.wav';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}}catch(e){}
  b.disabled=false;b.textContent='Garder le morceau'};
function coche(){for(const d of document.querySelectorAll('.choix'))for(const b of d.children)b.setAttribute('aria-pressed',String(String(REG[d.dataset.k])===b.dataset.v))}
for(const d of document.querySelectorAll('.choix'))d.onclick=e=>{const b=e.target.closest('button');if(!b)return;REG[d.dataset.k]=+b.dataset.v;ls('ry_reg',JSON.stringify(REG));coche()};
$('zero').onclick=()=>{code=gen();ls('ry_code',code);for(const p of J.values())fermeDirect(p);J.clear();seance=[];partie=0;qrU='';relais();accueil();$('panneau').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('panneau').hidden)$('ferme').click();if(!window.GEOGAME&&e.key==='ArrowRight'&&$('panneau').hidden&&!e.target.closest?.('input,button')){e.preventDefault();passe()}});
const geogame=()=>{if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>$('panneau').hidden,suite:passe,nom:nomPasse})};geogame();addEventListener('load',geogame,{once:true});
addEventListener('pagehide',()=>{for(const p of J.values())fermeDirect(p)});
relais();setInterval(tick,100);(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>requestAnimationFrame(dessine));
/* pour les essais */
window.__ecran=window.JEU={J,REG,SUITE,get ph(){return ph},get mor(){return mor},get seance(){return seance},passe,lance,avance(s){saut+=s},get code(){return code},get enTraitement(){return enTraitement},now};
}
