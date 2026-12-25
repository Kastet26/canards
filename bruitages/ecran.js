/* Le karaoké des bruitages : l'écran, pour le mur ou la télé. Un film muet d'une demi-minute passe ; en haut défile la bande des
   doubleurs (le texte passe sous la barre rouge au moment où il faut le dire, les bruitages aussi). Chaque téléphone enregistre son
   rôle, l'envoie, et l'écran projette le film avec les voix de tout le monde. Personne à l'ordinateur : tout se lance des téléphones.
   Pendant la prise, l'écran ne fait aucun bruit, pour que les micros n'entendent que les joueurs. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
/* ---------- réglages à retoucher après essai (secondes) ---------- */
const AFFICHE=11,/* temps pour lire son rôle */CLAP=4.4,/* du clap à la première image */ENVOI=13,/* attente des prises après « Coupez », au plus */BRAVO=20,FIN=75,AUTO=30,/* départ tout seul, après le deuxième micro */MAX=12;
const REG={films:3,texte:'mix',ton:1,repet:0,lecture:1,rythme:1.3};
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},
  clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),hasard=L=>L[Math.random()*L.length|0],TAU=Math.PI*2,now=()=>performance.now()/1000+saut,melange=L=>{L=[...L];for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L},uid=()=>Math.random().toString(36).slice(2,8),
  S=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)};
let saut=0;/* avance de l'horloge, pour les essais */
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('br_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('br_code',code)}
try{Object.assign(REG,JSON.parse(ls('br_reg')||'{}'))}catch(e){}
rythme(REG.rythme);
/* où l'on en est dans la liste des films et des dialogues, d'une séance à l'autre */
const SUITE={film:0,texte:{}};try{Object.assign(SUITE,JSON.parse(ls('br_suite')||'{}'))}catch(e){}
/* les trois films arrivés le 25 décembre passent d'abord chez ceux qui avaient déjà joué */
if(!SUITE.six){if(ls('br_suite'))SUITE.film=3;SUITE.six=1}

/* ---------- joueurs et téléphones ---------- */
const J=new Map(),clients=[];let relaisOk=-1,mesCles=null;
if(VOIE.sur)VOIE.cles().then(k=>mesCles=k).catch(()=>{});
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;
  listeRelais().forEach((url,i)=>clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/a/+',SUJET+code+'/d/+'],recoit,e=>{if(e==='ok'&&(relaisOk<0||i<relaisOk))relaisOk=i})))}
const publie=(suj,m)=>{const s=JSON.stringify(m);for(const c of clients)if(c.connected)c.publish(SUJET+code+suj,s,{qos:0})};
/* réponse à un seul téléphone : par sa liaison directe si elle est ouverte, sinon par le relais */
const repond=(p,m,direct)=>{if(direct&&p.dc&&p.dc.readyState==='open')try{p.dc.send(JSON.stringify(m));return}catch(e){}publie('/r/'+p.id,m)};
const nettoie=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Invité';
const la=id=>{const p=J.get(id);return!!p&&now()-p.vu<12},presents=()=>[...J.values()].filter(p=>la(p.id)),micros=()=>presents().filter(p=>p.mic),nom=id=>J.get(id)?.n||'?',coul=id=>COULEURS[J.get(id)?.c??0][1];
function nomLibre(n,id){const pris=new Set([...J.values()].filter(p=>p.id!==id).map(p=>p.n));if(!pris.has(n))return n;for(let i=2;;i++){const m=n.slice(0,10)+' '+i;if(!pris.has(m))return m}}
function recoit(t,m){if(!m||typeof m.id!=='string'||!/^[a-z0-9]{4,12}$/.test(m.id))return;let p=J.get(m.id);
  if(t.includes('/d/')){if(p){p.vu=now();if(m.sdp)signal(p,m);else vif(p,m,false)}return}
  if(!p){if(m.t==='quitte')return;if(J.size>=MAX){publie('/r/'+m.id,{plein:1});return}
    const pris=new Set([...J.values()].map(q=>q.c));let c=clamp(m.c|0,0,11);if(pris.has(c))c=hasard([...Array(12).keys()].filter(k=>!pris.has(k)));
    p={id:m.id,c,mic:false,niv:0,tNiv:-9,pret:false,fini:false,coeurs:0,fait:new Map(),pc:null,dc:null,direct:false,cle:null,pub:'',tCle:-9,morc:new Map(),arrive:now(),e:0};J.set(m.id,p);SON.UI.entree();if(micros().length<2)auto=0}
  p.vu=now();const n=nettoie(m.n);if(p.brut!==n){p.brut=n;p.n=nomLibre(n,p.id)}
  if(t.includes('/j/')){const mic=!!m.mi;if(mic!==p.mic){p.mic=mic;diffuse(true)}
    if(typeof m.pub==='string'&&m.pub.length>40&&m.pub.length<200&&m.pub!==p.pub&&mesCles){p.pub=m.pub;p.cle=null;p.morc.clear();VOIE.secret(mesCles.prive,m.pub).then(k=>{if(p.pub===m.pub)p.cle=k}).catch(()=>{})}
    if(!m.ck&&mesCles&&now()-p.tCle>1.5){p.tCle=now();publie('/r/'+p.id,{cle:mesCles.pub})}}
  if(t.includes('/a/')&&typeof m.k==='string'&&m.k.length<20){if(!p.fait.has(m.k)){p.fait.set(m.k,1);if(p.fait.size>40)p.fait.delete(p.fait.keys().next().value);ACTIONS[m.t]?.(p,m);diffuse(true)}publie('/r/'+p.id,{k:m.k})}}
const ACTIONS={
  go(){if(ph==='attente'&&!depart&&micros().length>=1){depart=now()+3;SON.UI.touche()}},
  pret(p){if(ph==='affiche'&&!p.pret){p.pret=true;SON.UI.pret()}},
  coeur(p,m){if(ph!=='bravo'||!film||m.q===p.id||!film.ro[m.q])return;if(!film.votes.has(p.id))SON.UI.coeur();film.votes.set(p.id,m.q)},
  suite(p){if(ph==='bravo')p.fini=true},
  revoir(p,m){if(ph==='bravo'&&film&&film.revus<2&&now()-t0>1){film.revus++;projection(film,'bravo')}},
  rejoue(){if(ph==='fin'&&now()-t0>2)lance()},
  quitte(p){fermeDirect(p);J.delete(p.id)}};

/* ---------- messages vifs : heure, niveau du micro, morceaux de prise chiffrés ---------- */
const REACS=[];
function reaction(p,r){if(ph!=='projection'||!(r>=0&&r<4))return;const T=now();if(T-(p.tReac||0)<.2)return;p.tReac=T;p.reacs=(p.reacs||0)+1;REACS.push({r:r|0,t:T,x:.07+.86*Math.random(),c:p.c,g:Math.random()*6});if(REACS.length>70)REACS.shift()}
function vif(p,m,direct){
  if(typeof m.re==='number')return reaction(p,m.re);
  if(typeof m.y==='number')return repond(p,{z:m.y,s:now()},direct);
  if(typeof m.nv==='number'){p.niv=clamp(m.nv,0,9)/9;p.tNiv=now();return}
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

/* ---------- la séance ---------- */
/* film en cours : {i, v, no, u, T0, rep, ro, clips, attendus, votes, revus, tons} ; seance : les films déjà tournés */
let ph='attente',t0=now(),fin=0,depart=0,auto=0,seance=[],prog=[],film=null,proj=null,apresProj='bravo',partie=0,enTraitement=0,palmares=[];
function phase(n,d=0){ph=n;t0=now();fin=d;for(const p of J.values()){p.pret=false;p.fini=false}$('suite').hidden=n==='attente'||!!window.GEOGAME;diffuse(true)}
function accueil(){if(proj){proj.fin();proj=null}film=null;depart=0;auto=0;phase('attente')}
/* le programme : REG.films films à la suite de ceux de la dernière fois, chacun avec le dialogue suivant de sa liste */
function lance(){if(micros().length<1)return accueil();rythme(REG.rythme);partie++;seance=[];prog=[];for(const p of J.values()){p.coeurs=0;p.reacs=0}
  for(let k=0;k<REG.films;k++){const i=(SUITE.film+k)%FILMS.length,F=FILMS[i],libre=REG.texte==='libre'||(REG.texte==='mix'&&REG.films>1&&k===REG.films-1);let v=-1;
    if(!libre){v=(SUITE.texte[F.cle]|0)%F.textes.length;SUITE.texte[F.cle]=v+1}prog.push({i,v})}
  SUITE.film=(SUITE.film+REG.films)%FILMS.length;ls('br_suite',JSON.stringify(SUITE));for(const q of prog)FILM.charge(FILMS[q.i].cle);tourne(0)}
/* qui fait quoi : les voix d'abord, puis les pistes de bruitages, chacun son tour ; s'il reste des joueurs, ils renforcent une piste */
function distribue(F,k){const L=micros().sort((a,b)=>a.arrive-b.arrive),n=L.length,ro={};if(!n)return ro;const dec=k%n,R=L.slice(dec).concat(L.slice(0,dec));
  for(const p of R)ro[p.id]={v:[],p:[],ton:-1};const V=Object.keys(F.voix),P=Object.keys(F.pistes),parts=[...V.map(q=>['v',q]),...P.map(q=>['p',q])];
  parts.forEach(([g,q],i)=>ro[R[i%n].id][g].push(q));for(let j=parts.length;j<n;j++)ro[R[j].id].p.push(P[(j-parts.length)%P.length]);
  if(REG.ton){const T=melange(TONS.map((t,i)=>i));let x=0;for(const p of R)if(ro[p.id].v.length)ro[p.id].ton=T[x++%T.length]}return ro}
function tourne(k){const q=prog[k];if(!q)return finale();if(!micros().length)return accueil();const F=FILMS[q.i];
  film={i:q.i,v:q.v,no:k+1,u:uid(),T0:0,rep:0,ro:distribue(F,k+partie),clips:[],stats:{},recus:new Map(),votes:new Map(),revus:0,k};SON.UI.affiche();phase('affiche',AFFICHE*REG.lecture)}
function clap(rep){film.rep=rep?1:0;film.u=uid();film.T0=now()+CLAP;film.bips=0;phase('clap',CLAP)}
function prise(){phase('prise',FILMS[film.i].duree)}
/* les micros gardent encore APRES_FILM secondes pour celui qui finit sa réplique en retard : le jingle attend */
function coupez(){if(film.rep)return clap(false);const u=film.u;setTimeout(()=>{if(ph==='coupe'&&film&&film.u===u)SON.UI.coupe()},(APRES_FILM+.25)*1000);phase('coupe',ENVOI)}
/* un extrait arrive d'un téléphone : on accuse réception, on le traite (hors de l'image en cours) et on le range dans le film */
function extrait(p,r,direct){if(!r)return;const e=r.e,f=film&&film.u===e.u?film:seance.find(s=>s.u===e.u);if(!f||!f.ro[p.id])return;repond(p,{vu:[e.u,e.i]},direct);
  let q=f.recus.get(p.id);if(!q){q={n:e.n,ok:new Set()};f.recus.set(p.id,q)}if(q.ok.has(e.i))return;q.ok.add(e.i);
  const F=FILMS[f.i],ro=f.ro[p.id],d=e.nb/e.fe,voix=F.repliques.find(x=>ro.v.includes(x.q)&&x.t<e.a+d&&x.t+x.d>e.a),renforts=voix?1:Math.max(1,Object.values(f.ro).filter(o=>o.p.some(k=>ro.p.includes(k))).length);
  enTraitement++;setTimeout(()=>{try{const s=SON.traite(r.x,e.fe),c={id:p.id,type:voix?'voix':'bruit',q:voix?voix.q:null,a:e.a,s,vol:voix?1:.92/Math.sqrt(renforts)};f.clips.push(c);mesure(f,F,p.id,ro,e,s,voix);
      /* un extrait arrivé en retard entre dans la projection en cours */if(proj&&film===f&&ph==='projection')proj.ajoute(c)}catch(_){}enTraitement--},0);diffuse(true)}
/* ce qu'on retient de chaque prise pour les trophées : sa force, son retard sur l'image, le temps de parole */
function mesure(f,F,id,ro,e,s,voix){const st=f.stats[id]=f.stats[id]||{niv:[],ret:[],parle:0};st.niv.push(s.niveau||0);if(!s.x)return;let k0=-1,d=0;for(let k=0;k<s.r.length;k++)if(s.r[k]>.3*s.niveau){if(k0<0)k0=k;d++}
  if(voix)st.parle+=d/50;let cible=voix?voix.t:1e9;if(!voix)for(const b of F.bruits)if(ro.p.includes(b.p)&&Math.abs(b.t-e.a)<Math.abs(cible-e.a))cible=b.t;if(k0>=0&&cible<1e8)st.ret.push(e.a+k0/50-cible)}
const moy=L=>L.length?L.reduce((a,b)=>a+b,0)/L.length:0;
function trophees(){const P=[...J.values()].filter(p=>p.n&&seance.some(f=>f.ro[p.id])),st={},T={},pris=new Set();
  for(const p of P){const o=st[p.id]={niv:[],ret:[],parle:0,reac:p.reacs||0};for(const f of seance){const q=f.stats[p.id];if(q){o.niv.push(...q.niv);o.ret.push(...q.ret);o.parle+=q.parle}}}
  const donne=(titre,score,min)=>{let m=null;for(const p of P){if(pris.has(p.id))continue;const v=score(st[p.id]);if(v===null||isNaN(v))continue;if(!m||v>m[1])m=[p.id,v]}if(m&&(min===undefined||m[1]>=min)){T[m[0]]=titre;pris.add(m[0])}};
  donne('Pile à l’heure',o=>o.ret.length>=2?-moy(o.ret.map(Math.abs)):null);
  donne('Voix de stentor',o=>o.niv.length?moy(o.niv):null,.02);
  donne('Moulin à paroles',o=>o.parle,3);
  donne('Meilleur public',o=>o.reac,3);
  donne('Toujours en retard',o=>o.ret.length>=2?moy(o.ret):null,.4);
  donne('Voix de velours',o=>o.niv.length?-moy(o.niv):null);
  const reste=['Révélation de l’année','Second rôle en or','Espoir du cinéma','Figurant de luxe','Star de demain','Doublure officielle'];let k=0;for(const p of P)if(!pris.has(p.id))T[p.id]=reste[k++%reste.length];return T}
const attendus=()=>Object.keys(film.ro).filter(id=>la(id)&&partition(FILMS[film.i],film.ro[id],film.v).F.length),
  arrives=()=>attendus().filter(id=>{const q=film.recus.get(id);return q&&q.ok.size>=q.n});
function projection(f,apres){if(proj)proj.fin();apresProj=apres;film=f;const F=FILMS[f.i];SON.ouvre();proj=SON.projette(F.cle,F.duree,f.clips);proj.depart=now()+.35;proj.vu=new Set();phase('projection',F.duree+1.4)}
function bravo(){if(proj){proj.fin();proj=null}if(!seance.includes(film))seance.push(film);SON.UI.bravo();phase('bravo',BRAVO)}
function compte(){for(const q of film.votes.values()){const p=J.get(q);if(p)p.coeurs++}film.votes=new Map(film.votes);film.compte=true}
function suivant(){if(!film.compte)compte();tourne(film.k+1)}
function finale(){palmares=[...J.values()].filter(p=>p.n&&seance.some(f=>f.ro[p.id]));const Tr=trophees();palmares=palmares.sort((a,b)=>b.coeurs-a.coeurs).map(p=>[p.id,p.coeurs,Tr[p.id]||'']);SON.UI.palme();phase('fin',FIN)}
/* touche « la suite » : avance d'une étape */
function passe(){({attente(){if(micros().length>=1)depart=now()},affiche(){clap(!!REG.repet)},clap:prise,prise:coupez,coupe(){projection(film,'bravo')},projection(){apresProj==='bravo'?bravo():finale()},bravo:suivant,fin:accueil})[ph]?.()}
const nomPasse=()=>ph==='attente'?'Lancer la partie':ph==='fin'?'Rejouer':'Passer';
const tous=(L,f)=>L.length>0&&L.every(f);
function tick(){const T=now(),e=T-t0,r=fin-e;
  for(const p of J.values())if(T-p.vu>(ph==='attente'||ph==='fin'?25:150)){fermeDirect(p);J.delete(p.id)}
  if(ph==='attente'){const n=micros().length;if(n>=2){if(!auto)auto=T+AUTO}else auto=0;if(depart&&T>=depart)lance();else if(!depart&&auto&&T>=auto)lance()}
  else if(ph==='affiche'){const L=Object.keys(film.ro).filter(la);if(!L.length)return accueil();if(r<=0||(e>2.5&&tous(L,id=>J.get(id).pret)))clap(!!REG.repet)}
  else if(ph==='clap'){const av=film.T0-T;/* trois bips puis le clap, une seconde avant la première image : ensuite, silence */
    for(const[k,q]of[[0,3.4],[1,2.4]])if(film.bips===k&&av<=q){film.bips++;SON.UI.bip()}if(film.bips===2&&av<=1.25){film.bips++;SON.UI.clap()}if(av<=0)prise()}
  else if(ph==='prise'){if(T-film.T0>=FILMS[film.i].duree)coupez()}
  else if(ph==='coupe'){const A=attendus();if(e>APRES_FILM+1.3&&!enTraitement&&(r<=0||arrives().length>=A.length))projection(film,'bravo')}
  else if(ph==='projection'){if(r<=0)apresProj==='bravo'?bravo():finale()}
  else if(ph==='bravo'){const L=presents();if(r<=0||(e>4&&tous(L,p=>p.fini||(film.votes.has(p.id)&&e>8))))suivant()}
  else if(ph==='fin'){if(r<=0)accueil()}
  diffuse()}
let derDiff=0;
function diffuse(force){const T=now();if(!force&&T-derDiff<(ph==='clap'?.4:1))return;derDiff=T;const r=ph==='attente'?(depart?depart-T:auto?auto-T:0):fin?Math.max(0,fin-(T-t0)):0;
  const m={ph,k:partie,t:+r.toFixed(2),h:+T.toFixed(3),dep:depart?1:0,jo:presents().map(p=>[p.id,p.n,p.c,p.mic?1:0,p.pret||p.fini?1:0,p.direct?1:0])};
  if(film){m.f={i:film.i,k:RYTHME,v:film.v,no:film.no,tot:prog.length,u:film.u,T0:+film.T0.toFixed(3),rep:film.rep};m.ro=film.ro}
  if(ph==='fin')m.pal=palmares;publie('/e',m)}

/* ---------- l'image ---------- */
const cv=$('gl'),c=cv.getContext('2d');let W=0,H=0,u=1;
function taille(){const d=Math.min(devicePixelRatio||1,1.5);W=cv.width=Math.round(innerWidth*d);H=cv.height=Math.round(innerHeight*d);u=Math.min(W/1920,H/1080)}
addEventListener('resize',taille);taille();
const TITRE='"Limelight",Georgia,serif',TXT='"Barlow Semi",system-ui,sans-serif',ETQ='"Barlow Condensed","Barlow Semi",system-ui,sans-serif',MAIN='"Kalam","Comic Sans MS",cursive';
const police=(z,f=TXT,g=600)=>{c.font=g+' '+z+'px '+f};
function ecrit(t,x,y,z,col,{f=TXT,g=600,al='center',max=0,ombre=0,base='middle'}={}){police(z,f,g);c.textAlign=al;c.textBaseline=base;c.fillStyle=col;const w=c.measureText(t).width,k=max&&w>max?max/w:1;
  c.save();c.translate(x,y);if(k<1)c.scale(k,1);if(ombre){c.shadowColor='rgba(0,0,0,.85)';c.shadowBlur=ombre;c.shadowOffsetY=ombre*.2}c.fillText(t,0,0);c.restore();return w*k}
function lignes(t,z,max,f=TXT,g=600){police(z,f,g);const M=t.split(' '),L=[];let l='';for(const m of M){const e=l?l+' '+m:m;if(c.measureText(e).width>max&&l){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
function rr(x,y,w,h,r){c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2))}
/* les quatre réactions des téléphones : rire, cœur, bravo, oh ! (dessinées : pas de police d'émojis à charger) */
function icone(r,x,y,z,col){c.save();c.translate(x,y);c.scale(z/50,z/50);c.lineCap='round';c.lineJoin='round';c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=14;
  if(r===1){c.fillStyle='#ff4d6a';c.beginPath();c.moveTo(0,40);c.bezierCurveTo(-62,-4,-40,-52,0,-22);c.bezierCurveTo(40,-52,62,-4,0,40);c.fill();c.shadowBlur=0;c.fillStyle='rgba(255,255,255,.5)';c.beginPath();c.ellipse(-20,-18,9,6,-.6,0,TAU);c.fill()}
  else if(r===2){c.fillStyle='#ffcf3a';c.beginPath();for(let k=0;k<10;k++){const a=k*TAU/10,d=k%2?21:50;c.lineTo(Math.sin(a)*d,-Math.cos(a)*d)}c.closePath();c.fill();c.shadowBlur=0;c.strokeStyle='#fff6c8';c.lineWidth=4;c.beginPath();c.moveTo(-14,-14);c.lineTo(-4,-30);c.stroke()}
  else{const d=c.createRadialGradient(-12,-16,6,0,0,50);d.addColorStop(0,'#ffe98a');d.addColorStop(1,'#f5b320');c.fillStyle=d;c.beginPath();c.arc(0,0,46,0,TAU);c.fill();c.shadowBlur=0;c.strokeStyle='#4a2a08';c.fillStyle='#4a2a08';c.lineWidth=6;
    if(r===0){for(const s of[-1,1]){c.beginPath();c.moveTo(s*26,-10);c.lineTo(s*14,-17);c.lineTo(s*26,-24);c.stroke()}c.beginPath();c.moveTo(-27,4);c.quadraticCurveTo(0,52,27,4);c.closePath();c.fill();c.fillStyle='#fff';c.beginPath();c.moveTo(-22,6);c.lineTo(22,6);c.lineTo(19,14);c.lineTo(-19,14);c.closePath();c.fill();
      c.fillStyle='#5ac8ff';for(const s of[-1,1]){c.beginPath();c.moveTo(s*36,-6);c.quadraticCurveTo(s*56,10,s*44,22);c.quadraticCurveTo(s*32,14,s*36,-6);c.fill()}}
    else{for(const s of[-1,1]){c.beginPath();c.arc(s*17,-12,7,0,TAU);c.fill();c.beginPath();c.moveTo(s*9,-30);c.quadraticCurveTo(s*18,-38,s*27,-31);c.stroke()}c.beginPath();c.ellipse(0,20,11,15,0,0,TAU);c.fill()}}
  c.restore()}
const clair=h=>{const n=parseInt(h.slice(1),16);return((n>>16)*.3+((n>>8)&255)*.59+(n&255)*.11)>150};
/* le film, cadré pour remplir l'écran (les bords dépassent sur un écran plus carré) */
function cadre(f){const k=Math.max(W/1920,H/1080);c.save();c.translate(W/2,H/2);c.scale(k,k);c.translate(-960,-540);f();c.restore()}
/* ouverture de la bouche pendant la prise : elle suit les répliques écrites, syllabe par syllabe */
function parle(F,q,t){for(const r of F.repliques)if(r.q===q&&t>=r.t&&t<=r.t+r.d){const x=t-r.t;return(.22+.78*Math.abs(Math.sin(x*14.2+r.t)))*Math.min(1,x/.07,(r.d-x)/.1)}return 0}
/* le film est écrit au rythme d'origine : son image de l'instant t est celle de t / k (F.k : le rythme choisi) */
function dessineFilm(F,t,projete){const k=F.k||1,ta=t/k,P=projete&&proj?{passe:(q,x)=>proj.niveau(q,x*k)}:{passe:(q,x)=>parle(F,q,x*k)};P.v=q=>P.passe(q,ta);let ok=false;cadre(()=>{ok=FILM.dessine(c,F.cle,ta,P)});
  if(!ok){c.fillStyle='#07060a';c.fillRect(0,0,W,H);ecrit('Le film arrive…',W/2,H/2,44*u,'#cbb89a')}}
const noms=L=>L.map(nom).join(' + ');
const liste=L=>L.length>1?L.slice(0,-1).join(', ')+' et '+L[L.length-1]:L.join('');
const quiVoix=(f,q)=>Object.keys(f.ro).filter(id=>f.ro[id].v.includes(q)),quiPiste=(f,p)=>Object.keys(f.ro).filter(id=>f.ro[id].p.includes(p));

/* la bande des doubleurs : le temps défile de droite à gauche, on joue ce qui passe sous la barre rouge */
function bande(F,f,t){const hb=Math.max(170*u,H*.205),hv=hb*.6,hs=hb-hv,xb=W*.2,v=W*.165,pad=hb*.05;
  c.fillStyle='#120e0c';c.fillRect(0,0,W,hb+6*u);
  /* la voie des voix : une bande de papier */
  const gr=c.createLinearGradient(0,0,0,hv);gr.addColorStop(0,'#f7eed6');gr.addColorStop(1,'#eadcba');c.fillStyle=gr;c.fillRect(0,pad*.6,W,hv-pad*.6);
  c.fillStyle='#2a201a';c.fillRect(0,hv,W,hs);
  c.save();c.beginPath();c.rect(0,0,W,hb);c.clip();
  F.repliques.forEach((r,i)=>{const x=xb+(r.t-t)*v,w=r.d*v;if(x>W||x+w<-W*.3)return;const L=quiVoix(f,r.q),col=L.length?coul(L[0]):'#888',actif=t>=r.t&&t<=r.t+r.d,passe=t>r.t+r.d;
    c.globalAlpha=passe?.35:1;if(actif){c.fillStyle='rgba(255,210,90,.55)';c.fillRect(x,pad*.6,w,hv-pad*.6)}
    c.fillStyle=col;c.fillRect(x,hv-pad*1.15,w,pad*1.15);
    /* l'étiquette : qui parle */
    const z=hv*.25,et=(L.length?noms(L):'?')+' · '+F.voix[r.q].nom;police(z,ETQ,700);const we=c.measureText(et).width+z*.9;rr(x,pad*1.1,we,z*1.3,z*.3);c.fillStyle=col;c.fill();ecrit(et,x+z*.45,pad*1.1+z*.68,z,clair(col)?'#1c140c':'#fff',{f:ETQ,g:700,al:'left'});
    const txt=f.v>=0?typo(F.textes[f.v].l[i]):'… invente ! …',zt=hv*.4,pol=f.v>=0?TXT:MAIN;police(zt,pol,600);const wt=c.measureText(txt).width,k=clamp((w-zt*.3)/wt,.6,1.12);
    police(zt,pol,600);c.save();c.translate(x+zt*.12,hv*.68);c.scale(k,1);c.textAlign='left';c.textBaseline='middle';c.fillStyle=f.v>=0?(actif?'#a01208':'#1f1610'):'#7a6a55';c.fillText(txt,0,0);c.restore();c.globalAlpha=1});
  for(const b of F.bruits){const x=xb+(b.t-t)*v,w=b.d*v;if(x>W||x+w<-W*.3)continue;const L=quiPiste(f,b.p),col=L.length?coul(L[0]):'#888',actif=t>=b.t&&t<=b.t+b.d,passe=t>b.t+b.d,y=hv+hs*.36,hp=hs*.56;
    c.globalAlpha=passe?.35:1;rr(x,y,w,hp,hp*.28);c.fillStyle=col;c.fill();if(actif){c.lineWidth=5*u;c.strokeStyle='#fff';c.stroke()}
    ecrit(typo(b.n).toUpperCase(),x+w/2,y+hp*.54,hp*.62,clair(col)?'#1c140c':'#fff',{f:ETQ,g:700,max:w-hp*.4});
    ecrit(L.length?noms(L):'?',x+hp*.1,hv+hs*.19,hs*.24,'#f6ecd8',{f:ETQ,g:700,al:'left',max:w});c.globalAlpha=1}
  c.restore();
  /* ce qui est passé s'assombrit, et la barre */
  c.fillStyle='rgba(18,14,12,.28)';c.fillRect(0,0,xb,hb);c.fillStyle='#ff2a18';c.fillRect(xb-3*u,0,6*u,hb+6*u);c.beginPath();c.moveTo(xb-16*u,hb+6*u);c.lineTo(xb+16*u,hb+6*u);c.lineTo(xb,hb+30*u);c.fill();
  return hb}

let qrC=null,qrU='';
function qr(){const r=new URLSearchParams(location.search).get('relais'),lien=location.href.split(/[?#]/)[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk);if(lien===qrU)return qrC;qrU=lien;const q=qrcode(0,'M');q.addData(lien);q.make();const n=q.getModuleCount(),z=8,m=2;
  qrC=document.createElement('canvas');qrC.width=qrC.height=(n+2*m)*z;const x=qrC.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,qrC.width,qrC.width);x.fillStyle='#0f0c08';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect((i+m)*z,(j+m)*z,z,z);return qrC}
/* repère commun aux écrans fixes : 1920 × 1080 tenu entier dans l'écran */
function fixe(f){c.save();c.translate(W/2,H/2);c.scale(u,u);c.translate(-960,-540);f();c.restore()}
const fond=new Image();fond.src='img/studio.webp';
function decor(a=1){if(fond.naturalWidth){const k=Math.max(W/fond.naturalWidth,H/fond.naturalHeight);c.drawImage(fond,(W-fond.naturalWidth*k)/2,(H-fond.naturalHeight*k)/2,fond.naturalWidth*k,fond.naturalHeight*k)}else{const g=c.createRadialGradient(W/2,H*.3,0,W/2,H*.3,H);g.addColorStop(0,'#3a2a22');g.addColorStop(1,'#0e0b0a');c.fillStyle=g;c.fillRect(0,0,W,H)}
  if(a<1){c.fillStyle='rgba(10,8,7,'+(1-a)+')';c.fillRect(0,0,W,H)}}
/* la pastille d'un joueur : sa couleur, son prénom, et un anneau qui suit son micro */
function pastille(p,x,y,r,niv,coche){c.beginPath();c.arc(x,y,r*(1.18+.5*niv),0,TAU);c.fillStyle='rgba(255,220,140,'+(.15+.4*niv)+')';c.fill();c.beginPath();c.arc(x,y,r,0,TAU);c.fillStyle=COULEURS[p.c][1];c.fill();c.lineWidth=r*.1;c.strokeStyle='#fff';c.stroke();
  ecrit(p.n,x,y+r*1.62,r*.62,'#f6ecd8',{max:r*3.4,ombre:6});if(coche){c.beginPath();c.arc(x+r*.8,y-r*.75,r*.36,0,TAU);c.fillStyle='#3fbf5a';c.fill();ecrit('✓',x+r*.8,y-r*.72,r*.46,'#fff')}
  if(!p.mic)ecrit('sans micro',x,y,r*.34,clair(COULEURS[p.c][1])?'#1c140c':'#fff',{f:ETQ,g:700})}
function rangee(L,y,r,niv,coche){const n=L.length,pas=Math.min(r*4.2,1700/Math.max(1,n));L.forEach((p,i)=>pastille(p,960+(i-(n-1)/2)*pas,y,r,niv?niv(p):0,coche&&coche(p)))}

function dessine(){requestAnimationFrame(dessine);const T=now(),e=T-t0;c.setTransform(1,0,0,1,0,0);c.globalAlpha=1;
  if(ph==='attente'){decor(.62);fixe(()=>{
      ecrit('Le karaoké des bruitages',120,150,96,'#ffcf6a',{f:TITRE,g:400,al:'left',ombre:18,max:1150});
      ecrit('Doublez le film muet, faites les bruitages… puis écoutez le résultat.',124,236,38,'#f6ecd8',{al:'left',ombre:10,max:1150});
      [['1','Un film muet passe sur cet écran.'],['2','Votre téléphone est votre micro : une voix ou des bruitages.'],['3','On projette le film, avec vos voix dedans.']].forEach(([n,t],i)=>{const y=368+i*96;c.beginPath();c.arc(162,y,36,0,TAU);c.fillStyle='#ffcf6a';c.fill();ecrit(n,162,y+3,46,'#22150a',{f:TITRE,g:400});ecrit(t,224,y,40,'#f6ecd8',{al:'left',ombre:10,max:1060})});
      /* le QR code */
      const x=1560,y=372,z=400;c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=40;rr(x-z*.6,y-z*.74,z*1.2,z*1.5,26);c.fillStyle='#fbf6e8';c.fill();c.restore();ecrit('SCANNEZ POUR ENTRER',x,y-z*.61,z*.105,'#8e1c12',{f:ETQ,g:700,max:z*1.08});c.imageSmoothingEnabled=false;c.drawImage(qr(),x-z/2,y-z/2,z,z);c.imageSmoothingEnabled=true;ecrit(relaisOk<0?'connexion…':'code '+code,x,y+z*.63,z*.09,'#3a2c1a',{max:z});
      const L=presents(),n=micros().length;rangee(L,800,58,p=>T-p.tNiv<1?p.niv:0);
      const son=SON.marche();let msg=!L.length?'Scannez le QR code avec votre téléphone, puis autorisez le micro.':depart?'Silence… la séance commence !':auto&&n>=2?'La séance commence dans '+Math.max(0,Math.ceil(auto-T))+' s. Pour partir tout de suite : « Lancer la séance » sur un téléphone.':n?'Parlez dans votre téléphone : votre pastille s’allume. Puis « Lancer la séance » sur un téléphone.':'Il faut au moins un micro : touchez « Activer mon micro » sur le téléphone.';
      ecrit(msg,960,970,40,'#ffe9b8',{ombre:12,max:1760});
      if(!son){rr(560,1010,800,56,28);c.fillStyle='#a8261c';c.fill();ecrit('Son coupé : cliquez sur « Plein écran et son »',960,1039,32,'#fff',{max:760})}});return}
  const F=FILMS[film.i];
  if(ph==='affiche'){dessineFilm(F,0,false);c.fillStyle='rgba(8,6,10,.72)';c.fillRect(0,0,W,H);fixe(()=>{
      ecrit('FILM '+film.no+' SUR '+prog.length+(film.v<0?' · VERSION LIBRE':''),960,96,40,'#ffcf6a',{f:ETQ,g:700});ecrit(typo(F.titre),960,188,104,'#fff6dc',{f:TITRE,g:400,ombre:20,max:1700});ecrit(typo(F.lieu),960,278,40,'#d9c8a6',{max:1500});
      /* la distribution */
      const R=[];for(const q in F.voix)R.push([F.voix[q].nom,'voix',quiVoix(film,q),q]);for(const p in F.pistes)R.push([F.pistes[p].nom,'bruitages',quiPiste(film,p)]);const n=R.length,col=n>3?2:1,lw=col>1?840:1100,hl=n>4?112:128,y0=372;
      R.forEach(([role,genre,L,q],i)=>{const cx=col>1?(i%2?990:90):410,y=y0+Math.floor(i/col)*hl,cl=L.length?coul(L[0]):'#666';rr(cx,y,lw,hl-18,18);c.fillStyle='rgba(24,18,15,.9)';c.fill();c.fillStyle=cl;rr(cx,y,14,hl-18,7);c.fill();
        ecrit(genre.toUpperCase(),cx+40,y+30,26,'#cbb89a',{f:ETQ,g:700,al:'left'});ecrit(typo(role),cx+40,y+(hl-18)*.66,42,'#fff6dc',{al:'left',max:lw*.5});
        ecrit(L.length?noms(L):'personne',cx+lw-30,y+(hl-18)*.5,46,L.length?'#ffcf6a':'#8d7d68',{al:'right',max:lw*.42});const pr=L.length&&L.every(id=>J.get(id)?.pret);if(pr)ecrit('✓ prêt',cx+lw-30,y+hl-40,22,'#6fe08a',{f:ETQ,g:700,al:'right'})});
      ecrit(film.v<0?'Version libre : rien n’est écrit, inventez ce que disent les personnages !':'Votre rôle est sur votre téléphone. Parlez tout près du micro !',960,950,40,'#ffe9b8',{max:1760});
      const r=clamp(1-e/fin,0,1);c.fillStyle='rgba(255,255,255,.15)';rr(460,1010,1000,14,7);c.fill();c.fillStyle='#ffcf6a';rr(460,1010,1000*r,14,7);c.fill()});return}
  if(ph==='clap'||ph==='prise'){const t=T-film.T0;dessineFilm(F,Math.max(0,t),false);if(t<0){c.fillStyle='rgba(8,6,10,'+(.6*S(-.5,-CLAP+.4,t)+.0)+')';c.fillRect(0,0,W,H)}
    const hb=bande(F,film,t);
    if(t<0)fixe(()=>{const av=-t,n=Math.ceil(av-1),y=620;/* le clap, puis « Action » */
        if(av>1.2){const k=1-(av-Math.floor(av))*.25;c.save();c.translate(960,y);c.scale(k,k);ecrit(String(clamp(n,1,3)),0,0,300,'#fff6dc',{f:TITRE,g:400,ombre:30});c.restore();ecrit(film.rep?'Répétition : rien n’est enregistré':'Silence… on tourne !',960,y+210,56,'#ffcf6a',{ombre:14})}
        else{ecrit('ACTION !',960,y,220,'#ff5a3c',{f:TITRE,g:400,ombre:30});ecrit('Chut : on n’entend plus que vous.',960,y+190,50,'#fff6dc',{ombre:14})}});
    else fixe(()=>{/* le voyant, sous la bande à droite */const y=hb/u+26+(540-H/u/2),on=Math.floor(T*2)%2;rr(1560,y,300,56,28);c.fillStyle='rgba(12,9,8,.78)';c.fill();c.beginPath();c.arc(1594,y+28,13,0,TAU);c.fillStyle=film.rep?'#e8a23a':on?'#ff2a18':'#7a1810';c.fill();ecrit(film.rep?'RÉPÉTITION':'ÇA TOURNE',1620,y+30,30,'#fff6dc',{f:ETQ,g:700,al:'left'})});
    return}
  if(ph==='coupe'){dessineFilm(F,F.duree,false);c.fillStyle='rgba(8,6,10,.7)';c.fillRect(0,0,W,H);fixe(()=>{ecrit('COUPEZ !',960,330,200,'#ff5a3c',{f:TITRE,g:400,ombre:30});ecrit('On développe la pellicule…',960,500,54,'#fff6dc',{ombre:12});
      const ok=new Set(arrives());rangee(attendus().map(id=>J.get(id)).filter(Boolean),720,56,null,p=>ok.has(p.id))});return}
  if(ph==='projection'){const t=proj&&SON.marche()?proj.temps():T-(proj?proj.depart:t0);dessineFilm(F,clamp(t,0,F.duree),true);
    /* fondus d'ouverture et de fin, et le générique en haut */
    const noir=Math.max(1-S(0,.7,t),S(F.duree-.1,F.duree+1,t));if(noir>0){c.fillStyle='rgba(0,0,0,'+noir+')';c.fillRect(0,0,W,H)}
    const hb=Math.max(84*u,H*.085);c.fillStyle='rgba(12,9,8,.82)';c.fillRect(0,0,W,hb);ecrit('PROJECTION · '+typo(F.titre),W*.02,hb*.52,hb*.42,'#ffcf6a',{f:TITRE,g:400,al:'left',max:W*.4});
    /* les prénoms s'allument quand on les entend */
    const L=Object.keys(film.ro).filter(id=>J.has(id));let x=W*.98;police(hb*.4,ETQ,700);for(let i=L.length-1;i>=0;i--){const id=L[i],a=proj?proj.actif(id,t):0,w=c.measureText(nom(id)).width+hb*.5;x-=w;rr(x,hb*.2,w-hb*.12,hb*.6,hb*.3);c.fillStyle=coul(id);c.globalAlpha=.35+.65*clamp(a*2.5,0,1);c.fill();ecrit(nom(id),x+(w-hb*.12)/2,hb*.52,hb*.4,clair(coul(id))?'#1c140c':'#fff',{f:ETQ,g:700});c.globalAlpha=1}
    /* qui double qui, et sur quel ton : affiché quand la voix arrive */
    if(proj){const dits=[];for(const q in F.voix){const n=proj.niveau(q,t);if(n>.15&&!proj.vu.has(q)){proj.vu.add(q);proj['t'+q]=t}const tq=proj['t'+q];if(tq!==undefined&&t-tq<4.5)dits.push([q,t-tq])}
      dits.forEach(([q,age],i)=>{const Lq=quiVoix(film,q);if(!Lq.length)return;const ton=film.ro[Lq[0]].ton,txt=typo(F.voix[q].nom+' : '+noms(Lq)+(ton>=0?', '+TONS[ton]:'')),z=hb*.44,a=Math.min(1,age*4,(4.5-age)*2);police(z,TXT,600);const w=c.measureText(txt).width+z*2.2,y=hb+z*.5+i*z*1.9;c.globalAlpha=a;rr(W/2-w/2,y,w,z*1.6,z*.8);c.fillStyle='rgba(12,9,8,.85)';c.fill();c.fillStyle=coul(Lq[0]);c.beginPath();c.arc(W/2-w/2+z*.8,y+z*.8,z*.32,0,TAU);c.fill();ecrit(txt,W/2+z*.5,y+z*.84,z,'#fff6dc');c.globalAlpha=1})}
    for(const q of REACS){const a=(T-q.t)/2.8;if(a<0||a>=1)continue;const z=(58+26*Math.sin(q.g))*u*Math.min(1,a*9)*(1+.25*Math.max(0,1-a*6));c.globalAlpha=Math.min(1,(1-a)*3.2);icone(q.r,W*q.x+Math.sin(a*7+q.g)*30*u,H*(1.03-.5*a)-(1-Math.pow(1-a,2))*H*.06,z,COULEURS[q.c]?COULEURS[q.c][1]:'#fff');c.globalAlpha=1}
    if(!SON.marche())fixe(()=>{rr(460,960,1000,64,32);c.fillStyle='#a8261c';c.fill();ecrit('Son coupé : cliquez sur « Plein écran et son » pour entendre le film',960,993,32,'#fff',{max:950})});return}
  if(ph==='bravo'){dessineFilm(F,F.duree,true);c.fillStyle='rgba(8,6,10,.74)';c.fillRect(0,0,W,H);fixe(()=>{ecrit('Bravo !',960,120,120,'#ffcf6a',{f:TITRE,g:400,ombre:20});ecrit('Votre coup de cœur ? Votez sur vos téléphones.',960,226,46,'#fff6dc',{ombre:10});
      const L=Object.keys(film.ro).filter(id=>J.has(id)),n=L.length,col=n>4?2:1,lw=col>1?840:1100,hl=n>8?86:n>6?104:n>4?120:n>2?140:170,y0=300,compte={};for(const q of film.votes.values())compte[q]=(compte[q]||0)+1;
      L.forEach((id,i)=>{const ro=film.ro[id],cx=col>1?(i%2?990:90):410,y=y0+Math.floor(i/col)*hl,quoi=[...ro.v.map(q=>F.voix[q].nom+(ro.ton>=0?' ('+TONS[ro.ton]+')':'')),...ro.p.map(p=>F.pistes[p].nom)].join(', ');rr(cx,y,lw,hl-16,16);c.fillStyle='rgba(24,18,15,.9)';c.fill();c.fillStyle=coul(id);rr(cx,y,14,hl-16,7);c.fill();
        ecrit(nom(id),cx+40,y+(hl-16)*.34,hl*.4,'#fff6dc',{al:'left',max:lw*.5});ecrit(typo(quoi),cx+40,y+(hl-16)*.76,hl*.24,'#cbb89a',{al:'left',max:lw*.72});const k=compte[id]||0;if(k)ecrit('♥'.repeat(Math.min(k,6))+(k>6?' ×'+k:''),cx+lw-30,y+(hl-16)*.5,hl*.38,'#ff6a7a',{al:'right'})});
      const r=clamp(1-e/fin,0,1);c.fillStyle='rgba(255,255,255,.15)';rr(460,1024,1000,14,7);c.fill();c.fillStyle='#ffcf6a';rr(460,1024,1000*r,14,7);c.fill()});return}
  if(ph==='fin'){decor(.4);fixe(()=>{ecrit('Le palmarès',960,130,120,'#ffcf6a',{f:TITRE,g:400,ombre:20});const L=palmares.filter(([id])=>J.has(id)),n=L.length;
      if(n&&L[0][1]>0)ecrit(typo('Palme du public : '+liste(L.filter(q=>q[1]===L[0][1]).map(q=>nom(q[0])))+' !'),960,250,56,'#fff6dc',{ombre:12,max:1700});
      const col=n>5?2:1,lw=col>1?800:1000,hl=n>8?84:104,y0=330;L.forEach(([id,k,tr],i)=>{const cx=col>1?(i%2?990:130):460,y=y0+Math.floor(i/col)*hl;rr(cx,y,lw,hl-14,16);c.fillStyle='rgba(24,18,15,.9)';c.fill();c.fillStyle=coul(id);rr(cx,y,14,hl-14,7);c.fill();ecrit(nom(id),cx+44,y+(hl-14)*(tr?.36:.52),hl*.42,'#fff6dc',{al:'left',max:lw*.7});if(tr)ecrit(typo('★ '+tr),cx+44,y+(hl-14)*.77,hl*.27,'#ffcf6a',{al:'left',max:lw*.7});ecrit(k+' ♥',cx+lw-30,y+(hl-14)*.52,hl*.44,'#ff6a7a',{al:'right'})});
      ecrit('Nouvelle séance : touchez le bouton sur un téléphone.',960,990,40,'#ffe9b8',{ombre:10,max:1700})});return}}

/* ---------- boutons, réglages, démarrage ---------- */
let repos=0;const calme=()=>{document.body.classList.remove('calme');clearTimeout(repos);repos=setTimeout(()=>{if($('panneau').hidden)document.body.classList.add('calme')},3500)};for(const e of['mousemove','pointerdown','keydown'])addEventListener(e,calme);calme();
addEventListener('pointerdown',()=>SON.ouvre(),true);addEventListener('keydown',()=>SON.ouvre(),true);
$('plein').onclick=()=>{SON.ouvre();if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{});calme()};
$('suite').onclick=()=>passe();$('reglages').onclick=()=>{$('panneau').hidden=false;coche()};$('ferme').onclick=()=>{$('panneau').hidden=true;calme()};
function coche(){for(const d of document.querySelectorAll('.choix'))for(const b of d.children)b.setAttribute('aria-pressed',String(String(REG[d.dataset.k])===b.dataset.v))}
for(const d of document.querySelectorAll('.choix'))d.onclick=e=>{const b=e.target.closest('button');if(!b)return;const k=d.dataset.k;REG[k]=k==='texte'?b.dataset.v:+b.dataset.v;ls('br_reg',JSON.stringify(REG));coche()};
$('zero').onclick=()=>{code=gen();ls('br_code',code);for(const p of J.values())fermeDirect(p);J.clear();seance=[];qrU='';relais();accueil();$('panneau').hidden=true};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('panneau').hidden)$('ferme').click();if(!window.GEOGAME&&e.key==='ArrowRight'&&$('panneau').hidden&&!e.target.closest?.('input,button')){e.preventDefault();passe()}});
const geogame=()=>{if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>$('panneau').hidden,suite:passe,nom:nomPasse})};geogame();addEventListener('load',geogame,{once:true});
addEventListener('pagehide',()=>{for(const p of J.values())fermeDirect(p)});
for(const F of FILMS)FILM.charge(F.cle);
relais();setInterval(tick,100);(document.fonts?document.fonts.ready:Promise.resolve()).then(()=>requestAnimationFrame(dessine));
/* pour les essais */
window.__ecran=window.JEU={J,REG,get ph(){return ph},get film(){return film},get seance(){return seance},get proj(){return proj},get palmares(){return palmares},passe,lance,avance(s){saut+=s},get code(){return code},get enTraitement(){return enTraitement},now};
}
