/* Le fantôme de la maison : la partie, sur les écrans de la maison (télé, écran du salon, tablette, image projetée au sol).
   Chaque écran montre une pièce du manoir. Un fantôme vole d'un écran à l'autre, se cache dans un meuble ; avec les téléphones, on
   touche sa cachette pour le débusquer, on l'aspire tous ensemble, et on lui barre la route avec une rune quand il veut changer de pièce.
   Cinq fantômes à mettre en bocal avant minuit. Tout tourne seul, sans personne à l'ordinateur ; on arrive et on repart quand on veut.

   PLUSIEURS ÉCRANS. Le premier écran ouvert mène la partie (c'est le seul que les téléphones écoutent). Les autres le trouvent par le
   code de la soirée (sujet …/maison/<soirée>), ou par son code de 4 lettres (#suit=CODE), et se contentent d'afficher : il leur envoie
   l'état de la partie (…/<code>/etat), avec son heure, et chacun calcule la même image de son côté (commun.js, affiche.js).
   Avec « Les écrans de la soirée » (ensemble/), l'écran qui mène ouvre lui-même le jeu sur les autres écrans de la maison. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0],melange=L=>{for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
const Q=new URLSearchParams(location.search),VITE=clamp(+(Q.get('vite')||1)||1,.2,20),ESSAI=Q.get('relais'),now=()=>performance.now()/1000*VITE,r2=x=>Math.round(x*100)/100,r3=x=>Math.round(x*1000)/1000;
const{PIECES,SPECTRES,RUNES,GEO,min}=FANTOME,LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
const sid=Math.random().toString(36).slice(2,8).padEnd(6,'0'),SOIREE=codeSoiree(),DECOUVERTE=SUJET+'maison/'+SOIREE,CADRE=window.name==='geogame-jeu';
const NMAX=12,ATTENTE=20,INTRO=7,BILAN=24,CHAUFFE=6,GRILLE=3,REFROIDIT=2.6,DRAIN=14,SONNE=4.2,PEN=[4,5,7],DUREES=[540,420,330],REGL=[['Facile',1.25],['Normal',1],['Difficile',.8]];
let regl=clamp(+(ls('fa_regl')??1)|0,0,2),role='',code='',vue=null,dT=-1e9,vuT=0,texte='';

/* =====================================================================================================================
   L'ÉCRAN QUI MÈNE LA PARTIE
   ===================================================================================================================== */
const J=new Map(),ECR=new Map(),clients=[];let ph='attente',tPh=now(),departA=0,relaisOk=-1;
const maPiece=!MUR&&GEO.cave?'cave':FANTOME.MURS[0];
const B={k:-1,pris:0,rest:DUREES[regl],tot:DUREES[regl],salles:[maPiece],g:null,et:'',tEt:0,fEt:0,cle:'',nk:0,sg:[],ev:[],evN:0,fu:null,nFu:0,ms:null,noir:null,as:[],bilan:null,maj:true,q:0,eclA:0,t0:0};
const actifs=()=>[...J.values()].sort((a,b)=>a.arr-b.arr),enJeu=()=>{const T=now();return actifs().filter(p=>T-p.vu<12*VITE)};
function nouveau(id,n,c){return{id,n,c,cd:c,vu:now(),arr:now(),ack:0,envoye:0,cl:null,p:B.salles[0],h:0,hT:0,ch:0,hot:0,fouille:0,hante:0,mg:null,mk:0,st:stats()}}
const stats=()=>({trouve:0,rate:0,asp:0,ok:0,ko:0,chaud:0});
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Chasseur';
function couleurLibre(c,id){const prises=new Set(actifs().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
const ev=(k,r,v,T)=>{B.ev.push([++B.evN,r2(T==null?now():T),k,r||'',v==null?1:v]);if(B.ev.length>14)B.ev.shift();B.maj=true};
const msg=(x,r)=>{B.ms={x,T:r2(now()),r:r?1:0};B.maj=true};
const tourne=()=>ph==='jeu'&&B.et!=='annonce'&&B.et!=='pris';

/* ---------- les écrans de la maison : une pièce chacun ---------- */
function attribue(sol){const prises=[maPiece,...[...ECR.values()].map(e=>e.piece)],C=sol&&GEO.cave?['cave']:FANTOME.MURS;let best=C[0],nb=1e9;for(const p of C){const n=prises.filter(x=>x===p).length;if(n<nb){nb=n;best=p}}return best}
function ecranVu(m){let e=ECR.get(m.id);if(!e){if(ECR.size>=7)return;e={piece:attribue(!!m.sol),vu:0};ECR.set(m.id,e);B.maj=true;if(ph==='attente')SONS.joue('arrive',.7)}e.vu=now()}
const listeEcrans=()=>[[sid,maPiece],...[...ECR].map(([id,e])=>[id,e.piece])];
function salles(){const T=now();for(const[id,e]of ECR)if(T-e.vu>9*VITE){ECR.delete(id);B.maj=true}
  const S=FANTOME.ORDRE.filter(p=>p===maPiece||[...ECR.values()].some(e=>e.piece===p));if(S.join()!==B.salles.join()){B.salles=S;B.maj=true;
    /* la pièce où il se trouvait n'a plus d'écran : il revient là où on peut le voir */
    const g=B.g;if(g&&ph==='jeu'&&!S.includes(g.r)){g.r=S[0];g.o=0;if(B.et!=='annonce'&&B.et!=='pris')envol('repli')}}}

/* ---------- les téléphones ---------- */
function recoit(t,m,cl){if(!m)return;if(t===DECOUVERTE){rival(m);return}if(typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id))return;
  if(t===SUJET+code+'/ecran/'+m.id){ecranVu(m);return}if(t!==SUJET+code+'/j/'+m.id)return;const T=now();
  /* un téléphone déjà dans une partie scanne le QR code de cet écran : l'écran rejoint cette partie-là */
  if(typeof m.lie==='string'){if(ph==='attente'&&!J.size&&/^[A-Z]{4}$/.test(m.lie)&&m.lie!==code)suivre(m.lie);return}
  let p=J.get(m.id);
  if(!p){if(J.size>=NMAX){if(cl)cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'attente',ti:'La chasse est complète',tx:'Douze chasseurs au plus. Tu entreras dès qu’une place se libère.'}),{qos:0});return}
    p=nouveau(m.id,nettoieNom(m.n),0);p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);p.cd=m.c;J.set(p.id,p);SONS.joue('arrive');B.maj=true;if(ph==='attente'){if(!departA)departA=T+ATTENTE;else if(departA-T<8)departA=T+8}}
  if(cl)p.cl=cl;p.vu=T;if(m.c!==p.cd){p.cd=m.c;const c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);if(c!==p.c){p.c=c;B.maj=true}}if(typeof m.n==='string'){const n=nettoieNom(m.n);if(n!==p.n){p.n=n;B.maj=true}}
  if(typeof m.p==='string'&&PIECES[m.p])p.p=m.p;const h=m.h?1:0;let change=h!==p.h;p.h=h;if(h)p.hT=T;
  if(+m.s>.45&&T<p.hante){p.hante=0;change=true}
  if(Array.isArray(m.x))for(const x of m.x.slice(0,14)){if(!Array.isArray(x)||!(x[0]>p.ack)||!Array.isArray(x[2]))continue;p.ack=x[0];change=true;if(x[1]===B.cle)geste(p,x[2])}
  if(change||T-p.envoye>.7*VITE)envoie(p)}
function geste(p,a){if(ph!=='jeu')return;if(a[0]==='s')fouille(p,String(a[1]),a[2]|0);else if(a[0]==='r')repond(p,a[1]|0)}
function envoie(p){const cl=p.cl;if(!cl||!cl.connected)return;const T=p.envoye=now(),s=x=>Math.max(0,+((x-T)/VITE).toFixed(1)),m={ph,ack:p.ack,co:p.c,sa:B.salles};
  if(ph==='attente'){m.ti='Bienvenue, '+p.n+' !';m.tx=departA?'La chasse commence dans '+Math.max(1,Math.ceil((departA-T)/VITE))+' s. Installe-toi face '+(MUR?'aux écrans.':'à l’image.'):'La chasse va commencer.'}
  else if(ph==='intro'){m.ti='Minuit approche…';m.tx='Regarde les écrans : le premier fantôme arrive.'}
  else if(ph==='jeu'){const g=B.g,S=g.S;Object.assign(m,{et:B.et,cle:B.cle,k:B.k,pris:B.pris,rs:Math.ceil(B.rest),cd:s(p.fouille),ch:+p.ch.toFixed(2),hot:s(p.hot),ha:s(p.hante),en:+g.en.toFixed(2),nh:B.as.length,pen:PEN[regl]});
    if(B.et==='sort'||B.et==='asp'||B.et==='fuite'||B.et==='sonne'||B.et==='pris')m.ou=g.r;if(p.mg)m.mg=p.mg;
    if(B.et==='fuite'&&B.fu){const f=B.fu;m.fu={vers:f.vers,ru:f.ru,fin:s(f.fin),ok:f.ok,bes:f.bes,rep:f.rep.get(p.id)||0}}}
  else if(ph==='gagne'){m.ti='La maison est libérée !';m.tx='Cinq fantômes, cinq bocaux. Regarde l’écran pour les trophées.'}
  else if(ph==='minuit'){m.ti='Minuit ! Trop tard…';m.tx='Les fantômes gardent la maison.'}
  else if(ph==='bilan'){const b=B.bilan,t=b.tr.filter(x=>x[4]===p.id).map(x=>x[0]);m.ph='bilan';m.g=b.g;m.ti=b.g?'Maison libérée !':'Les fantômes ont gagné';
    m.tx=(t.length?'Tu remportes : '+t.join(', ')+'. ':'')+(b.qui===p.id?'Mais le gage est pour toi : il est à l’écran !':b.qui?'':b.g?'':'Un gage pour tout le monde : regarde l’écran.')||'Bien chassé, '+p.n+' !';
    m.st=[p.st.trouve,Math.round(p.st.asp),p.st.ok,p.st.rate+p.st.ko]}
  cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify(m),{qos:0})}
const atous=()=>{for(const p of J.values())envoie(p)};

/* ---------- le fantôme ---------- */
const obj=(r,i)=>FANTOME.objets(r)[i];
function suivant(){const T=now();B.k++;const S=SPECTRES[B.k],r=hasard(B.salles);B.g={S,en:1,sd:r2(rnd(0,9)),W:[[r2(T+99),r,.5,.46,0]],r,o:0,nait:T+99,cri:0,fuiteA:0,signeA:0,leurreA:0,cacheF:0,fuites:0,seuils:B.k?[.62,.28]:[.45]};B.sg=[];B.fu=null;B.as=[];B.noir=null;
  etape('annonce',Math.max(4.5,GEOGAME.annonce(S.n+' '+S.d)));ev('cloche','',.7)}
function etape(e,d){B.et=e;B.tEt=now();B.fEt=B.tEt+(d||1e9);B.maj=true;if(e==='cache')B.cle='c'+(++B.nk);else if(e==='fuite')B.cle='f'+(++B.nk);else if(e!=='vol')B.cle='x'+(++B.nk)}
/* Il s'envole : 'debut' (il apparaît), 'bouge' (il change de cachette), 'fuit' (il file vers une autre pièce), 'repli' (sa pièce n'a plus d'écran). */
function envol(mode,vers){const g=B.g,S=g.S,T=now(),W=[],v=1;let t=T,r,x,y,oi=-1;const cur=FANTOME.vol(g.W,T);
  if(mode==='debut'){r=g.r;x=r3(rnd(.42,.58));y=.46;g.nait=T;W.push([r2(t),r,x,y,0]);t+=1.5*v;W.push([r2(t),r,x,y,0]);ev('app',r)}
  else if(mode==='bouge'){r=g.r;oi=g.o;const o=obj(r,oi);x=o.p[0];y=o.p[1];W.push([r2(t),r,x,y,1])}
  else if(mode==='repli'){r=g.r;x=.5;y=.46;W.push([r2(t),r,-.3,.3,0])}
  else{r=cur.r;x=r3(cur.x);y=r3(cur.y);W.push([r2(t),r,x,y,0]);
    if(B.salles.length<2||!B.salles.includes(vers)){t+=.9*v;x=x<.5?-.3:1.3;y=.24;W.push([r2(t),r,x,y,0]);t+=.7*v;W.push([r2(t),r,x,y,0]);vers=r}}
  const n=mode==='debut'?S.sauts[0]+(Math.random()*(S.sauts[1]-S.sauts[0]+1)|0):mode==='repli'?1:1+(Math.random()<.45?1:0);
  for(let i=0;i<n;i++){let rr=r;if(mode==='fuit'&&i===0)rr=vers;else if(B.salles.length>1&&Math.random()<S.voyage*(mode==='debut'?1:.5))rr=hasard(B.salles.filter(s=>s!==r));
    const O=FANTOME.objets(rr);let j;do j=Math.random()*O.length|0;while(rr===r&&j===oi);const p=O[j].p,d=rr===r?Math.hypot((p[0]-x)*2.39,p[1]-y):2.2;
    ev('hop',r,.8,t);t+=(rr===r?.75+d*.85:2.3)/S.vit*v;W.push([r2(t),rr,p[0],p[1],1]);ev('plouf',rr,.7,t-.12*v);
    if(i<n-1){t+=rnd(.45,.8)/Math.sqrt(S.vit)*v;W.push([r2(t),rr,p[0],p[1],1])}r=rr;x=p[0];y=p[1];oi=j}
  g.W=W;g.r=r;g.o=oi;etape('vol',(t-T)/v);
  /* le Maître des lieux souffle les bougies en passant */
  if(S.noir&&mode==='debut'&&!B.noir){B.noir=[r2(W[1][0]+.6),S.noir,0];ev('souffle','',1,W[1][0]+.5);B.eclA=W[1][0]+3}}
function seCache(){const g=B.g,S=g.S,T=now();etape('cache');g.signeA=T+rnd(.8,1.5);g.leurreA=T+rnd(2,4);g.cacheF=T+S.cache*REGL[regl][1];if(S.noir&&(!B.noir||B.noir[2])){B.noir=[r2(T),S.noir,0];ev('souffle','');B.eclA=T+2.5}atous()}
function fouille(p,r,i){const g=B.g,T=now(),o=obj(r,i);if(B.et!=='cache'||T<p.fouille||!o||!B.salles.includes(r))return;
  if(r===g.r&&i===g.o){p.st.trouve++;p.mg={x:'Débusqué ! Aspire-le !',k:++p.mk,b:1};msg(p.n+' l’a débusqué dans '+min(o.t)+' !');
    const cx=r3(clamp(o.p[0]+(o.p[0]<.5?.13:-.13),.3,.7));g.W=[[r2(T),r,o.p[0],o.p[1],1],[r2(T+.8),r,cx,.46,0]];g.cri=T;if(B.noir&&!B.noir[2])B.noir[2]=r2(T);etape('sort',1.7);ev('debusque',r);atous()}
  else{p.fouille=T+2.5;p.st.rate++;B.rest-=PEN[regl];B.sg.push([r,i,r2(T),.7,8,1]);p.mg={x:'Rien dans '+min(o.t)+'…  −'+PEN[regl]+' s',k:++p.mk};msg(p.n+' fouille '+min(o.t)+' : rien !  −'+PEN[regl]+' s',1);ev('rate',r)}}
function errance(){const g=B.g,T=now(),c=FANTOME.vol(g.W,T),W=[[r2(T),g.r,r3(c.x),r3(c.y),0]];let t=T;for(let i=0;i<6;i++){t+=rnd(1.5,2.3)/Math.sqrt(g.S.vit);W.push([r2(t),g.r,r3(rnd(.3,.7)),r3(rnd(.36,.56)),0])}g.W=W;B.maj=true}
function aspire(){const g=B.g;etape('asp');g.fuiteA=now()+rnd(g.S.fuite[0],g.S.fuite[1])*REGL[regl][1];errance();atous()}
function fuite(){const g=B.g,S=g.S,T=now(),c=FANTOME.vol(g.W,T);g.W=[[r2(T),g.r,r3(c.x),r3(c.y),0]];const A=B.salles.filter(s=>s!==g.r),vers=A.length?hasard(A):g.r,bon=Math.random()*RUNES.length|0;
  const ru=melange([bon,...melange([...RUNES.keys()].filter(i=>i!==bon)).slice(0,S.runes-1)]);etape('fuite');
  B.fu={id:++B.nFu,de:g.r,vers,bon,ru,fin:r2(T+S.tRune*REGL[regl][1]),ok:0,bes:FANTOME.besoin(enJeu().length),rep:new Map()};ev('fuite','');atous()}
function repond(p,i){const f=B.fu,T=now();if(B.et!=='fuite'||!f||f.rep.has(p.id)||!f.ru.includes(i))return;const ok=i===f.bon;f.rep.set(p.id,ok?1:-1);B.maj=true;
  if(ok){f.ok++;p.st.ok++;ev('rune','');if(f.ok>=f.bes){B.g.cri=T;etape('sonne',SONNE);msg('Passage barré par '+[...f.rep].filter(x=>x[1]>0).map(x=>J.get(x[0])?.n).filter(Boolean).slice(0,3).join(', ')+' !');ev('barre','');atous()}}
  else{p.st.ko++;p.hante=T+5;ev('faux',B.g.r,.8)}}
function capture(){const g=B.g,T=now(),c=FANTOME.vol(g.W,T);g.en=0;g.W=[[r2(T),g.r,r3(c.x),r3(c.y),0],[r2(T+1.25),g.r,.5,1.22,0]];B.pris++;etape('pris',3.6);ev('capture','');msg(g.S.n+' est dans le bocal !');atous()}

/* ---------- le déroulé ---------- */
function lance(){const T=now();ph='intro';tPh=T;departA=0;Object.assign(B,{k:-1,pris:0,rest:DUREES[regl],tot:DUREES[regl],g:null,et:'',sg:[],fu:null,ms:null,noir:null,as:[],bilan:null,maj:true,t0:T});for(const p of J.values()){p.st=stats();p.ch=0;p.hot=p.fouille=p.hante=0;p.mg=null}ev('depart','');atous()}
function finPartie(gagne){const T=now();ph=gagne?'gagne':'minuit';tPh=T;B.maj=true;B.as=[];const g=B.g;if(!gagne&&g){g.W=[[r2(T),g.r,.5,.46,0]];g.nait=T-9;B.noir=null}ev(gagne?'gagne':'minuit','');if(!gagne)ev('perdu','',1,T+7.6);atous()}
function bilan(){const T=now(),gagne=ph==='gagne',L=actifs(),tr=[],meilleur=(f,minV)=>{let b=null;for(const p of L)if(f(p)>minV&&(!b||f(p)>f(b)))b=p;return b};
  const a=meilleur(p=>p.st.trouve,0),b=meilleur(p=>p.st.asp,3),c=meilleur(p=>p.st.ok,0);
  if(a)tr.push(['LE FLAIR',a.n,a.c,a.st.trouve>1?a.st.trouve+' cachettes trouvées':'une cachette trouvée',a.id]);if(b)tr.push(['L’ASPIRATEUR',b.n,b.c,Math.round(b.st.asp)+' secondes d’aspiration',b.id]);if(c)tr.push(['LA CLÉ DES RUNES',c.n,c.c,c.st.ok>1?c.st.ok+' passages barrés':'un passage barré',c.id]);
  /* le gage va à celui qui a fait le plus de bourdes : fausses pistes, mauvaises runes, surchauffes */
  const bourdes=p=>p.st.rate+p.st.ko+p.st.chaud,t=gagne?meilleur(bourdes,0):null,pl=(n,un,des)=>n?[n>1?n+' '+des:un]:[];
  const gage=t?hasard(FANTOME.GAGES):gagne?null:hasard(FANTOME.GAGES_TOUS);
  B.bilan={g:gagne?1:0,res:gagne?'Les cinq fantômes sont en bocal'+(B.rest>0?', '+Math.max(1,Math.round(B.rest))+' secondes avant minuit.':'.'):B.pris+(B.pris>1?' fantômes pris':' fantôme pris')+' sur cinq. Les autres courent toujours…',tr,
    gage:gage?[gage[0],gage[1].replace('{n}',t?t.n:'')]:null,gt:t?'LE GAGE EST POUR '+t.n.toUpperCase()+' : '+[...pl(t.st.rate,'une fausse piste','fausses pistes'),...pl(t.st.ko,'une mauvaise rune','mauvaises runes'),...pl(t.st.chaud,'une surchauffe','surchauffes')].join(', '):'UN GAGE POUR TOUT LE MONDE',qui:t?t.id:''};
  ph='bilan';tPh=T;B.fEt=T+BILAN;B.maj=true;atous()}
/* à l'accueil, un fantôme se promène d'un écran à l'autre, pour le plaisir */
function balade(){const T=now();if(!B.g||B.g.S!==SPECTRES[0]||B.k!==-2){B.k=-2;B.g={S:SPECTRES[0],en:1,sd:r2(rnd(0,9)),W:[[r2(T),B.salles[0],-.3,.4,0]],r:B.salles[0],o:0,nait:T,cri:0}}
  const g=B.g,c=FANTOME.vol(g.W,T),W=[[r2(T),B.salles.includes(c.r)?c.r:B.salles[0],r3(c.x),r3(c.y),c.a<.5?1:0]];let t=T,r=W[0][1];
  for(let i=0;i<5;i++){const rr=B.salles.length>1&&Math.random()<.55?hasard(B.salles.filter(s=>s!==r)):r,ds=Math.random()<.4,o=hasard(FANTOME.objets(rr)),x=ds?o.p[0]:r3(rnd(.28,.72)),y=ds?o.p[1]:r3(rnd(.34,.56));
    t+=rr===r?rnd(2.2,3.2):3.2;W.push([r2(t),rr,x,y,ds?1:0]);if(ds){t+=rnd(.8,1.6);W.push([r2(t),rr,x,y,1])}r=rr}
  g.W=W;g.r=r;B.maj=true}

let tTic=now();
function tic(){const T=now(),dt=Math.min(.25*VITE,T-tTic);tTic=T;if(role!=='maitre')return;salles();
  for(const[id,p]of J)if(T-p.vu>(ph==='attente'?20:90)*VITE){J.delete(id);B.maj=true}
  if(ph==='attente'){if(!J.size)departA=0;if(departA&&T>=departA)lance();else{const g=B.g;if(!g||B.k!==-2||T>g.W[g.W.length-1][0]-.3||!B.salles.includes(g.r))balade()}}
  else if(ph==='intro'){if(T-tPh>INTRO){ph='jeu';B.maj=true;suivant()}}
  else if(ph==='gagne'){if(T-tPh>5)bilan()}
  else if(ph==='minuit'){if(T-tPh>9)bilan()}
  else if(ph==='bilan'){if(T>=B.fEt){ph='attente';tPh=T;B.bilan=null;B.g=null;B.k=-1;B.sg=[];B.ms=null;departA=J.size?T+12:0;B.maj=true;atous()}}
  else jeu(T,dt);
  B.sg=B.sg.filter(s=>T<s[2]+s[3]+1);
  if(B.maj||T-B.pub>.4*VITE)publie()}
function jeu(T,dt){const g=B.g,S=g.S,e=B.et;if(tourne()){B.rest-=dt;if(B.rest<=0){B.rest=0;return finPartie(false)}}
  if(B.noir&&!B.noir[2]&&T>=B.eclA){B.eclA=T+rnd(2.6,4.6);ev('eclair','',rnd(.6,1))}
  if(e==='annonce'){if(T>=B.fEt)envol('debut')}
  else if(e==='vol'){if(T>=B.fEt)seCache()}
  else if(e==='cache'){
    if(T>=g.signeA){g.signeA=T+rnd(S.per[0],S.per[1]);B.sg.push([g.r,g.o,r2(T),r2(rnd(1.5,2.1)),3|(Math.random()<S.yeux?4:0),S.force]);ev(B.k===0?'rire':hasard(['toc','grelot','rire','toc','plainte']),g.r,.5+.5*S.force);B.maj=true}
    if(S.leurre&&T>=g.leurreA){g.leurreA=T+rnd(3,6);if(Math.random()<S.leurre){const r=hasard(B.salles),O=FANTOME.objets(r);let i;do i=Math.random()*O.length|0;while(r===g.r&&i===g.o);B.sg.push([r,i,r2(T),1.3,1,.75]);ev('toc',r,.5);B.maj=true}}
    if(T>=g.cacheF)envol('bouge')}
  else if(e==='sort'){if(T>=B.fEt)aspire()}
  else if(e==='asp'||e==='sonne'){const A=enJeu(),cols=[];
    for(const p of A){if(p.h&&T-p.hT<1.6*VITE&&p.p===g.r&&T>=p.hot&&T>=p.hante){p.ch+=dt/CHAUFFE;p.st.asp+=dt;cols.push(p.c);if(p.ch>=1){p.ch=1;p.hot=T+GRILLE;p.st.chaud++;p.mg={x:'Surchauffe ! Laisse refroidir.',k:++p.mk};envoie(p)}}else p.ch=Math.max(0,p.ch-dt/REFROIDIT)}
    const plein=Math.max(1,Math.ceil(Math.max(1,A.length)*.6)),k=Math.pow(Math.min(1.3,cols.length/plein),.8);g.en-=dt*k/(DRAIN*S.vig)*(e==='sonne'?1.7:1);cols.sort();if(cols.join()!==B.as.join()){B.as=cols;B.maj=true}
    if(T>g.W[g.W.length-1][0]-.2)errance();
    if(g.en<=0)capture();else if(e==='asp'&&(T>=g.fuiteA||g.seuils.length&&g.en<=g.seuils[0])){while(g.seuils.length&&g.en<=g.seuils[0])g.seuils.shift();fuite()}else if(e==='sonne'&&T>=B.fEt)aspire()}
  else if(e==='fuite'){for(const p of J.values())p.ch=Math.max(0,p.ch-dt/REFROIDIT);if(B.as.length){B.as=[];B.maj=true}
    if(T>=B.fu.fin){const f=B.fu;g.en=Math.min(1,g.en+.1);g.fuites++;msg(f.vers===f.de?'Il s’est échappé ! Il se cache de nouveau…':'Il s’est enfui '+PIECES[f.vers].vers+' !',1);ev('enfui',f.de);B.fu=null;envol('fuit',f.vers);atous()}}
  else if(e==='pris'){if(T>=B.fEt){if(B.k>=SPECTRES.length-1)finPartie(true);else suivant()}}}

/* ---------- l'état envoyé aux autres écrans (et dessiné ici aussi) ---------- */
function coupeVol(W,T){let i=0;while(i<W.length-2&&T>=W[i+1][0])i++;return W.slice(i)}
function etat(){const T=now(),g=B.g,e={q:++B.q,T:r2(T),c:code,rl:Math.max(0,relaisOk),qs:paramsManette(ESSAI),ph,niv:regl,ec:listeEcrans(),sa:B.salles,n:J.size,et:B.et,te:r2(B.tEt),fe:r2(B.fEt),rs:+B.rest.toFixed(1),rt:tourne()?1:0,pr:B.pris,pen:PEN[regl],sg:B.sg,as:B.as,ev:B.ev,ms:B.ms};
  if(ph==='attente'){e.jo=actifs().map(p=>[p.n,p.c]);e.dep=departA?r2(departA):0}
  if(g)e.g={W:coupeVol(g.W,T),sd:g.sd,en:+g.en.toFixed(3),k:Math.max(0,B.k),nt:r2(g.nait)};
  if(B.fu){const f=B.fu;e.fu={de:f.de,vers:f.vers,bon:f.bon,fin:f.fin,ok:f.ok,bes:f.bes}}if(B.noir)e.no=B.noir;if(ph==='bilan')e.bi=B.bilan;return e}
function publie(){B.maj=false;B.pub=now();vue=etat();if(!ECR.size)return;const t=JSON.stringify(vue);for(const c of clients)if(c.connected)c.publish(SUJET+code+'/etat',t,{qos:0})}
function annonce(){if(role!=='maitre')return;const t=JSON.stringify({c:code,m:sid,ph,n:J.size});for(const c of clients)if(c.connected)c.publish(DECOUVERTE,t,{qos:0})}
/* deux écrans ouverts en même temps se croient chacun le premier : celui qui a une partie en cours garde la main, sinon le plus petit numéro */
function rival(m){if(role!=='maitre'||!m||m.m===sid||typeof m.m!=='string'||!/^[A-Z]{4}$/.test(m.c||''))return;if(ph==='attente'&&!J.size&&(m.ph!=='attente'||m.n>0||m.m<sid))suivre(m.c)}
function suivre(c){for(const x of clients)try{x.end(true)}catch(e){}location.replace(location.pathname+location.search+'#suit='+c);location.reload()}

function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/ecran/+',DECOUVERTE],recoit,e=>{if(e==='ok'){if(relaisOk<0||i<relaisOk){relaisOk=i;B.maj=true}annonce()}}))})}
const lienManette=()=>location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,'')+'m.html'+paramsManette(ESSAI)+'#'+code+'-'+Math.max(0,relaisOk);

/* ---------- les autres écrans de la soirée (ensemble/) : on leur demande d'ouvrir le jeu ---------- */
const invites=new Set();
async function inviteEcrans(){let s={};try{s=JSON.parse(ls('geogame_soiree'))||{}}catch(e){}if(!window.REGIE||!s.code||!s.k||!s.g||Q.has('seul'))return;
  const R=await REGIE.canal({code:s.code,k:s.k,g:s.g,surEtat(o){if(role!=='maitre'||ph!=='attente'||!o||typeof o.id!=='string'||typeof o.jt!=='string'||!o.r||invites.has(o.id))return;if(o.v&&o.v.j==='fantome/'){invites.add(o.id);return}
    invites.add(o.id);R.ordre({a:o.id,j:o.jt,c:'jeu',h:'fantome/',e:o.r==='sol'?'sol':'mur'})}}).catch(()=>null)}

function maitre(){role='maitre';code=ls('fa_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('fa_code',code)}for(const c of liens)try{c.end(true)}catch(e){}liens.length=0;relais();setInterval(annonce,2000);inviteEcrans();boutons();
  GEOGAME.salon({ph:()=>ph,n:()=>J.size,passe:'intro bilan',lance(){departA=now()},saute(){if(ph==='bilan')B.fEt=0;else tPh-=999}})}

/* =====================================================================================================================
   LES AUTRES ÉCRANS : ils suivent
   ===================================================================================================================== */
const liens=[];let cherche=0;
function ecoute(){listeRelais().forEach(url=>{const c=mqtt.connect(url,{clientId:'fa'+Math.random().toString(36).slice(2,10),clean:true,connectTimeout:7000,reconnectPeriod:2500,keepalive:20});liens.push(c);
  c.on('connect',()=>{c.subscribe(role==='satellite'?SUJET+code+'/etat':DECOUVERTE,{qos:0});if(!cherche)cherche=performance.now();if(role==='satellite')salue()});c.on('error',()=>{});
  c.on('message',(t,p)=>{let m;try{m=JSON.parse(p.toString())}catch(e){return}if(!m)return;
    if(t===DECOUVERTE){if(!role&&m.m!==sid&&/^[A-Z]{4}$/.test(m.c||''))satellite(m.c)}
    else if(role==='satellite'&&t===SUJET+code+'/etat'){if(m.ph==='fin')return quitte();if(vue&&m.q<=vue.q&&m.T<=vue.T)return;vue=m;vuT=performance.now();dT=Math.max(dT-.003,m.T-now())}})})}
const salue=()=>{const t=JSON.stringify({id:sid,sol:MUR?0:1});for(const c of liens)if(c.connected)c.publish(SUJET+code+'/ecran/'+sid,t,{qos:0})};
function satellite(c){role='satellite';code=c;vuT=performance.now();texte='Liaison avec l’écran principal ('+c+')…';for(const l of liens)if(l.connected){l.unsubscribe(DECOUVERTE);l.subscribe(SUJET+code+'/etat',{qos:0})}salue();setInterval(salue,2000);boutons();
  /* l'écran principal ne répond plus : cet écran rend la main (dans « Les écrans de la soirée », il retourne à ses applis) */
  setInterval(()=>{if(performance.now()-vuT>12000)quitte()},1000)}
function quitte(){if(CADRE)location.href='../menu.html';else{location.replace(location.pathname+location.search);location.reload()}}

/* =====================================================================================================================
   COMMUN : l'image, les boutons, le départ
   ===================================================================================================================== */
const heure=()=>role==='satellite'?now()+dT:now();
function image(){requestAnimationFrame(image);const maitre=role==='maitre';
  AFFICHE.dessine(role&&vue&&(maitre||dT>-1e8)?vue:null,heure(),{sid,maitre,vite:VITE,texte,lien:maitre?lienManette():vue?location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,'')+'m.html'+vue.qs+'#'+vue.c+'-'+vue.rl:''});
  if(!vue)return;const V=vue,moi=AFFICHE.piece,g=V.g,p=g?FANTOME.vol(g.W,heure()):null,ici=p&&p.r===moi&&V.ph==='jeu'&&(V.et==='asp'||V.et==='sonne');
  SONS.aspire(ici?(V.as||[]).length:0);SONS.ambiance(maitre?(V.ph==='attente'||V.ph==='bilan'?.6:1):.4,V.ph==='jeu'?clamp(1-V.rs/DUREES[V.niv||0],0,1):0)}
function boutons(){const m=role==='maitre';$('niveau').hidden=$('nouveau').hidden=$('relier').hidden=!m;$('seul').hidden=m;if(m)$('niveau').textContent='Difficulté : '+REGL[regl][0]}
let bouge=performance.now();addEventListener('mousemove',()=>{bouge=performance.now();document.body.classList.remove('calme')});setInterval(()=>{if(performance.now()-bouge>4000&&!$('lier').open)document.body.classList.add('calme')},500);
const son=()=>SONS.demarre();addEventListener('pointerdown',son);addEventListener('keydown',son);
$('plein').onclick=()=>{SONS.demarre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('niveau').onclick=()=>{if(ph!=='attente')return;regl=(regl+1)%3;ls('fa_regl',regl);B.rest=B.tot=DUREES[regl];boutons();B.maj=true};
$('nouveau').onclick=()=>{if(role!=='maitre')return;code=gen();ls('fa_code',code);J.clear();ECR.clear();ph='attente';tPh=now();departA=0;B.g=null;B.k=-1;B.bilan=null;B.maj=true;relais()};
$('relier').onclick=()=>{$('lier').showModal();$('lcode').value='';$('lcode').focus()};
$('lform').onsubmit=e=>{e.preventDefault();const c=$('lcode').value.toUpperCase().replace(/[^A-Z]/g,'');if(c.length===4&&c!==code)suivre(c);else $('lier').close()};
$('seul').onclick=()=>{location.replace(location.pathname+'?'+new URLSearchParams([...Q,['seul','1']]));};
addEventListener('pagehide',()=>{if(role!=='maitre')return;const t=JSON.stringify({ph:'fin',q:1e12,T:1e12});for(const c of clients)if(c.connected)try{c.publish(SUJET+code+'/etat',t,{qos:0})}catch(e){}});

/* le départ : un autre écran mène-t-il déjà une partie dans cette maison ? On écoute deux secondes et demie ; sinon, cet écran la mène. */
const suit=/suit=([A-Z]{4})/.exec(location.hash);
if(Q.has('seul'))maitre();else{if(suit){role='satellite';code=suit[1]}ecoute();if(suit)satellite(suit[1]);
  else{const t0=performance.now(),t=setInterval(()=>{if(role)return clearInterval(t);const n=performance.now();if((cherche&&n-cherche>2600)||n-t0>7000){clearInterval(t);maitre()}},100)}}
setInterval(tic,50);requestAnimationFrame(image);
if(document.fonts&&document.fonts.load){document.fonts.load('900 40px Cinzel');document.fonts.load('700 30px "Barlow Semi"');document.fonts.load('600 30px "Barlow Semi"')}
window.FA={vite:VITE,get ph(){return ph},get role(){return role},get code(){return code},get B(){return B},get J(){return J},get vue(){return vue},sid};
}
