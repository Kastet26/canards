/* Le bazar de minuit : le déroulé du jeu, sur la télé ou au mur (au sol : un rappel retourné en bas de l'image).
   Une boutique de nuit met en vitrine de vrais produits de tous les jours ; les joueurs devinent leur vrai prix avec leur téléphone.
   Les prix sont les prix moyens relevés en France par l'Insee (prix.js, fabriqué par outils/prix.py). Ici, tous les montants sont en centimes.
   Cinq manches : « Au jugé » (donner un prix sans dépasser), « Plus cher, moins cher » (trouver le prix à l'euro près, le téléphone répond),
   « Les étiquettes envolées » (rendre son prix à chacun de quatre produits), « Les soldes de minuit » (le prix dégringole, acheter au bon moment)
   et « Le grand lot » : cinq produits, dont quatre déjà vus pendant la partie, à estimer d'un seul chiffre, sans dépasser.
   Personne à l'ordinateur : les téléphones lancent, passent et relancent. On peut arriver ou partir en cours de route. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,PI=Math.PI,rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0];
const melange=L=>{L=L.slice();for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
let decal=0;const now=()=>performance.now()/1000+decal;
const doux=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},rebond=x=>{x=clamp(x,0,1);const c=1.70158;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const PT='px "Abril Fatface",Georgia,"Times New Roman",serif',PB='px "Barlow Semi Condensed","Arial Narrow",system-ui,sans-serif';
const OR='#f0c05a',CREME='#f6ead2',VERT='#4fd08a',ROUGE='#ff5b47',KRAFT='#cda86c',ENCRE='#2a1a0c',GRIS='#b9ad9a',NUIT='rgba(10,12,14,.86)';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('bz_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('bz_code',code)}

/* ---------- réglages ---------- */
const NMAX=12,MASQUE=0x5a5a5;
const MANCHES=[
 {t:'Au jugé',r:'Donne ton prix sans dépasser le vrai. Trop cher : zéro point.',a:'#2ec4a6'},
 {t:'Plus cher, moins cher',r:'Propose un prix en euros, sans les centimes : ton téléphone répond « plus cher » ou « moins cher ». Le premier qui trouve rafle la mise.',a:'#ff9a3a'},
 {t:'Les étiquettes envolées',r:'Quatre produits, quatre étiquettes. Rends son prix à chacun.',a:'#a58bff'},
 {t:'Les soldes de minuit',r:'Le prix dégringole. Achète dès qu’il passe sous le vrai prix. Trop tôt, tu paies trop cher : zéro point.',a:'#ff5b47'},
 {t:'Le grand lot',r:'Cinq produits, dont quatre déjà vus ce soir. Combien pour le tout ? Sans dépasser !',a:'#f0c05a'}];
const DUREES=[['Express',{j:2,c:1,e:1,b:1}],['Normale',{j:3,c:2,e:1,b:2}],['Grand soir',{j:4,c:2,e:2,b:3}]];
const REGL={m:clamp(+(ls('bz_manche')||0)|0,0,4),d:clamp(+(ls('bz_duree')??1)|0,0,2)};
const T_GEN=5.2,T_JUGE=26,T_COURSE=40,T_ETIQ=45,T_BAISSE=16,T_LOT=55,T_CLAS=7,T_FIN=45;

/* ---------- les prix ---------- */
/* tous les montants sont des centimes ; eur(424) = « 4,24 € », eur(4500) = « 45 € » */
const nb=n=>Math.round(n).toLocaleString('fr-FR').replace(/[\u202f\u00a0]/g,' '),eu=c=>{c=Math.max(0,Math.round(c));const r=c%100;return nb((c-r)/100)+(r?','+String(r).padStart(2,'0'):'')},eur=c=>eu(c)+' €',eurC=c=>{c=Math.max(0,Math.round(c));return nb(Math.floor(c/100))+','+String(c%100).padStart(2,'0')+' €'};   // eurC : toujours les centimes, pour un vrai prix
const CAT=CATALOGUE.filter(o=>PRIX.p[o[0]]>0),prix=o=>PRIX.p[o[0]];
const MANT=[1,1.5,2,3,4,5,6,8,10];
function rondBas(x){if(x<10)return 10;const m=10**Math.floor(Math.log10(x)),k=x/m;let r=1;for(const a of MANT)if(a<=k)r=a;return Math.max(10,Math.round(r*m))}
function rondHaut(x){const m=10**Math.floor(Math.log10(x)),k=x/m;for(const a of MANT)if(a>=k-1e-9)return Math.round(a*m);return 10*m}
/* un produit prêt à passer en vitrine : son vrai prix ne change pas, seule la fourchette affichée est retirée à chaque fois */
function duSoir(o){const p=prix(o);let lo=rondBas(p*rnd(.25,.6)),hi=rondHaut(p*rnd(1.7,3.4));if(lo>=p)lo=Math.max(5,Math.floor(p/20)*10);if(hi<=p)hi=p*2;return{id:o[0],n:o[1],d:o[2],p,lo,hi}}
/* « Plus cher, moins cher » se joue en euros ronds : le prix à trouver, arrondi à l'euro */
const rond1=p=>Math.max(100,Math.round(p/100)*100),POUR_COURSE=o=>prix(o)>=950&&prix(o)<=64000;
/* le prix qui dégringole pendant les soldes : même calcul ici et sur les téléphones */
const arrondi3=v=>{if(v<1000)return Math.max(1,Math.round(v));const m=10**(Math.floor(Math.log10(v))-2);return Math.round(v/m)*m};
const baisse=(d,t)=>arrondi3(d.h*Math.exp(-Math.log(d.h/d.l)*clamp(t/T_BAISSE,0,1)));

/* ---------- joueurs ---------- */
const J=new Map(),PARTIS=new Map();let relaisOk=-1;
const S={ph:'attente',t0:now(),k:1,i:-1,R:[],m:0,d:{}};        // l'étape en cours : ph, numéro k, conducteur R, manche m, données d
const G={dit:null,vus:[],palm:[],gage:null,dern:null,vainq:null,record:null,departA:0,vide:0,reste:[]};
try{G.record=JSON.parse(ls('bz_record')||'null')}catch(e){}
/* la règle d'une manche ; si la partie commence par la finale, aucun objet n'a encore été vu */
const texteRegle=m=>m===4&&G.vus.length<4?'Cinq produits mystère. Combien pour le tout ? Sans dépasser !':MANCHES[m].r;
const tousJ=()=>[...J.values()].sort((a,b)=>a.arr-b.arr),la=()=>tousJ().filter(p=>!p.abs),classes=(L=tousJ())=>L.slice().sort((a,b)=>b.sc-a.sc||a.arr-b.arr);
function neuf(p){Object.assign(p,{sc:0,va:0,st:{pile:0,trop:0,nb:0,ecart:0,ratio:0,vite:99,etq:0,arn:0,aff:0}});return p}
const vierge=p=>{p.mi=null;p.ok=0;p.tr=0;p.gain=null;p.ne=0;p.sens=0;p.sensT=-9;p.trouve=0;p.tt=0;p.proche=9;p.ach=0;p.achT=0;p.eq=null;p.verd='';p.texte='';p.su=0};
function nouveau(id,n){const p=neuf({id,n,c:0,cd:-1,vu:now(),arr:now(),cl:null,ack:0,pret:false,abs:false,envoye:0,pt:0,ptA:0,eclatT:0});vierge(p);return p}
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Client';
function couleurLibre(c,id){const prises=new Set(tousJ().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
const plur=(n,m)=>n+' '+m+(n>1?'s':''),pts=n=>(n>0?'+':n<0?'−':'')+nb(Math.abs(n)),arr5=g=>Math.round(g/5)*5;
const coul=p=>p.c===9?'#7d8496':COULEURS[p.c][1];
/* pendant le suspense d'une révélation, les points gagnés ne se voient pas encore */
const cache=()=>S.ph.endsWith('rev')&&now()-S.t0<S.d.sus,vsc=p=>cache()?p.sc-(p.gain||0):p.sc;
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id)||t!==SUJET+code+'/j/'+m.id)return;const T=now();let p=J.get(m.id);
  if(!p){if(J.size>=NMAX){const v=tousJ().find(q=>q.abs);if(v)part(v);else{cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'msg',ti:'La boutique est pleine',tx:'Douze clients au plus. Tu entreras dès qu’une place se libère.',k:0}),{qos:0});return}}
    p=PARTIS.get(m.id);if(p){PARTIS.delete(m.id);p.abs=false;p.pret=false}else{p=nouveau(m.id,nettoieNom(m.n));if(S.ph!=='attente'){const L=la();p.sc=p.va=L.length?Math.min(...L.map(q=>q.sc)):0}}
    p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);p.cd=m.c;J.set(p.id,p);p.eclatT=T;SONS.joue('entree',.6)}
  if(cl)p.cl=cl;p.vu=T;p.abs=false;
  if(m.c!==p.cd){p.cd=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}if(typeof m.n==='string')p.n=nettoieNom(m.n);
  if(typeof m.t==='number'){p.pt=m.t;p.ptA=T}
  let change=false;if(Array.isArray(m.x))for(const x of m.x.slice(0,24)){if(!Array.isArray(x)||!(x[0]>p.ack))continue;p.ack=x[0];change=true;geste(p,x[1]|0,String(x[2]||''),x[3],T)}
  if(change||T-p.envoye>.8)envoie(p)}
function part(p){J.delete(p.id);if(S.ph!=='attente')PARTIS.set(p.id,p)}

/* ---------- ce que voit un téléphone ---------- */
const reste=(T,D)=>+Math.max(0,D-(T-S.t0)).toFixed(2);
function envoie(p){if(!p.cl||!p.cl.connected)return;const T=p.envoye=now(),d=S.d,o=d.o,L=tousJ().sort((a,b)=>vsc(b)-vsc(a)||a.arr-b.arr),rg=L.indexOf(p)+1,m={ph:'msg',k:S.k,e:+T.toFixed(3),ec:p.pt,eh:+(T-p.ptA).toFixed(3),ack:p.ack,co:p.c,sc:vsc(p),rg,nj:J.size,ac:MANCHES[S.m].a};
  const suite=()=>{m.su=1;m.sv=p.su;m.ns=la().filter(q=>q.su).length;m.nl=la().length};
  if(S.ph==='attente'){m.ph='att';m.pr=p.pret?1:0;m.npr=la().filter(q=>q.pret).length;m.np=la().length;m.R=[REGL.m===4?'Le grand lot':'Manche '+(REGL.m+1),DUREES[REGL.d][0]];m.d=G.departA?+Math.max(0,G.departA-T).toFixed(1):0}
  else if(S.ph==='generique'){m.ti='La boutique ouvre';m.tx='Regarde l’écran : la vitrine s’allume.';m.pre=G.pris}
  else if(S.ph==='annonce'){m.ti=MANCHES[S.m].t;m.tx=texteRegle(S.m);m.gros=S.m===4?'Finale':'Manche '+(S.m+1);m.pre=G.pris;suite()}
  else if(S.ph==='juge'){m.ph='prix';m.o=o.id;m.n=o.n;m.lo=o.lo;m.hi=o.hi;m.re=reste(T,d.D);m.D=d.D;m.ok=p.ok;m.mi=p.mi}
  else if(S.ph==='lot'){m.ph='prix';m.lot=d.L.map(x=>[x.o.id,x.o.n,x.vu?1:0,x.o.lo,x.o.hi]);m.re=reste(T,d.D);m.D=d.D;m.ok=p.ok;m.mi=p.mi}
  else if(S.ph==='course'){m.ph='course';m.o=o.id;m.n=o.n;m.lo=o.lo;m.hi=o.hi;m.x=d.c^MASQUE;m.re=reste(T,d.D);m.D=d.D;m.tr=p.trouve;m.ne=p.ne}
  else if(S.ph==='etiq'){m.ph='etiq';m.O=d.O.map(x=>[x.id,x.n]);m.P=d.P;m.re=reste(T,d.D);m.D=d.D;m.ok=p.ok;m.mi=p.eq}
  else if(S.ph==='baisse'){m.ph='baisse';m.o=o.id;m.n=o.n;m.h=d.h;m.l=d.l;m.D=T_BAISSE;m.tb=+d.tb.toFixed(3);m.ach=p.ach;m.fini=T>d.tb+T_BAISSE?1:0}
  else if(S.ph.endsWith('rev')){m.ph='rep';m.ok=T-S.t0<d.sus?-1:p.verd==='bon'?1:p.verd==='trop'?0:2;m.tx=p.texte;m.gain=p.gain;m.vr=d.vrai;m.q=S.ph;if(T-S.t0>d.sus)suite()}
  else if(S.ph==='classement'){m.ti=(rg===1?'1er':rg+'e')+' sur '+J.size;m.tx=L[0]===p?'Tu es en tête de la soirée.':'À '+nb(L[0].sc-p.sc)+' points de '+L[0].n+'.';m.gros=nb(p.sc)+' pts';suite()}
  else if(S.ph==='fin'){m.ph='fin';m.ti=G.vainq===p?'Tu remportes le grand lot !':(rg===1?'1er':rg+'e')+' sur '+J.size;m.tx=G.palm.filter(x=>x[2]===p.id).map(x=>x[0]).join(', ');if(G.dern===p&&G.gage)m.gage=[G.gage[0],G.gage[1]];m.gros=nb(p.sc)+' pts'}
  p.cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify(m),{qos:0})}
const tous=()=>{for(const p of J.values())envoie(p)};
const phrase=(c,o={})=>hasard(DIT[c]).replace(/\{(\w)\}/g,(_,k)=>o[k]??'');

/* ---------- les gestes des téléphones : [numéro, étape, quoi, valeur] ---------- */
function geste(p,k,a,b,T){const d=S.d;
  if(a==='P'){if(S.ph==='attente'){p.pret=!!b;SONS.joue('tic',.5);tous()}return}
  if(a==='R'){if(S.ph==='attente')regle(String(b));return}
  if(a==='N'){if(S.ph==='fin'&&T-S.t0>1.5)emission();return}
  if(k!==S.k)return;
  if(a==='S'){if(!p.su){p.su=1;SONS.joue('tic',.35);tous()}}
  else if(a==='M'&&(S.ph==='juge'||S.ph==='lot')&&Array.isArray(b)&&!p.ok){const v=Math.round(+b[0]);if(!(v>=1&&v<=99999999))return;p.mi=v;if(b[1]){p.ok=1;p.tr=T-S.t0;p.eclatT=T;SONS.joue('pose',.55);tous()}}
  else if(a==='T'&&S.ph==='course'&&!p.trouve){const v=Math.round(+b);if(!(v>=1&&v<=99999999))return;p.ne++;p.proche=Math.min(p.proche,Math.abs(v-d.c)/d.c);if(v===d.c){p.trouve=1;p.tt=T-S.t0;p.eclatT=T;d.F.push(p);SONS.joue('trouve',.8);if(d.F.length===1)BOUTIQUE.eclair(coul(p),.5);tous()}else{p.sens=v<d.c?1:-1;p.sensT=T}}
  else if(a==='E'&&S.ph==='etiq'&&Array.isArray(b)&&!p.ok){const e=(Array.isArray(b[0])?b[0]:[]).slice(0,4).map(x=>clamp(x|0,-1,3));if(e.length!==4||e.some((x,i)=>x>=0&&e.indexOf(x)!==i))return;p.eq=e;if(b[1]&&e.every(x=>x>=0)){p.ok=1;p.tr=T-S.t0;p.eclatT=T;SONS.joue('pose',.55);tous()}}
  else if(a==='B'&&S.ph==='baisse'&&!p.ach&&T>d.tb-.2){const t=clamp(+b||T,T-1.5,T)-d.tb;if(t>T_BAISSE+.6)return;p.ach=baisse(d,t);p.achT=T;p.eclatT=T;d.A.push(p);SONS.joue('vendu',.8);tous()}}

/* ---------- le conducteur de la partie ---------- */
let vus=[];try{vus=JSON.parse(ls('bz_vus')||'[]')}catch(e){}
/* n objets, ceux qu'on n'a pas vus depuis le plus longtemps d'abord */
function pioche(n,filtre=()=>true,pris=[]){const C=CAT.filter(o=>filtre(o)&&!pris.includes(o[0])),neufs=melange(C.filter(o=>!vus.includes(o[0]))),vieux=melange(C.filter(o=>vus.includes(o[0]))).sort((a,b)=>vus.indexOf(a[0])-vus.indexOf(b[0]));const R=neufs.concat(vieux).slice(0,n);for(const o of R){vus=vus.filter(v=>v!==o[0]);vus.push(o[0]);pris.push(o[0])}vus=vus.slice(-CAT.length+8);ls('bz_vus',JSON.stringify(vus));return R}
/* deux images par objet : la grande pour le présentoir (o/), la vignette détourée pour les cartes (v/) */
const IMG={},IMV={};function image(id){if(!IMG[id]){const i=new Image();i.src='img/o/'+id+'.webp';IMG[id]=i}return IMG[id]}
function petite(id){if(!IMV[id]){const i=new Image();i.src='img/v/'+id+'.webp';IMV[id]=i}return IMV[id]}
/* quatre produits pour les étiquettes envolées : aucun prix trop proche d'un autre */
function quatre(pris){const Q=[];let garde=0;while(Q.length<4&&garde++<80){const o=duSoir(pioche(1,x=>!Q.some(q=>q.id===x[0]),pris.slice())[0]||hasard(CAT));if(Q.every(q=>Math.max(q.p,o.p)/Math.min(q.p,o.p)>=1.35)&&!pris.includes(o.id)){Q.push(o);pris.push(o.id);vus=vus.filter(v=>v!==o.id);vus.push(o.id)}}
  while(Q.length<4)Q.push(duSoir(pioche(1,x=>!Q.some(q=>q.p===prix(x)),pris)[0]||hasard(CAT.filter(x=>!Q.some(q=>q.p===prix(x))))));return Q}
function emission(){const D=DUREES[REGL.d][1],pris=[],R=[{ph:'generique',m:REGL.m}],aj=(m,L)=>{if(m<REGL.m)return;R.push({ph:'annonce',m},...L);if(m<4)R.push({ph:'classement',m})};
  /* la course veut un prix d'au moins dix euros et de trois chiffres au plus ; les étiquettes, quatre prix bien différents */
  const course=REGL.m>1?[]:pioche(D.c,POUR_COURSE,pris).map(duSoir),etiq=[];
  for(let e=0;e<(REGL.m>2?0:D.e);e++)etiq.push(quatre(pris));
  const juge=REGL.m>0?[]:pioche(D.j,()=>true,pris).map(duSoir),bais=REGL.m>3?[]:pioche(D.b,()=>true,pris).map(duSoir);ls('bz_vus',JSON.stringify(vus));
  aj(0,juge.map((o,i)=>({ph:'juge',m:0,o,i,tot:juge.length})));aj(1,course.map((o,i)=>({ph:'course',m:1,o,i,tot:course.length})));
  aj(2,etiq.map((O,i)=>({ph:'etiq',m:2,O,i,tot:etiq.length})));aj(3,bais.map((o,i)=>({ph:'baisse',m:3,o,i,tot:bais.length})));
  R.push({ph:'annonce',m:4},{ph:'lot',m:4},{ph:'fin',m:4});S.R=R;PARTIS.clear();for(const p of J.values()){neuf(p);vierge(p);p.pret=false}
  G.vus=[];G.pris=pris;G.vainq=null;G.gage=null;G.dern=null;G.palm=[];G.dit=null;G.departA=0;conf=[];
  for(const s of R){if(s.o)image(s.o.id);if(s.O)s.O.forEach(o=>petite(o.id))}va(0)}
function etape(s){S.ph=s.ph;S.d=s;S.m=s.m??S.m;S.t0=now();S.k++;S.fini=S.saute=false;for(const p of J.values())p.su=0;G.dit=null;if(!s.ph.endsWith('rev')&&s.ph!=='fin')conf=[];BOUTIQUE.accent(MANCHES[S.m].a);ENTRE[s.ph](s);tous()}
function va(i){S.i=i;if(i>=S.R.length)return accueil();etape(S.R[i])}
const suivant=()=>va(S.i+1);
const mots=x=>String(x).split(/\s+/).length,lect=o=>clamp(2.2+mots(o.n+' '+o.d)*.24,4,8.5);
function gagne(p,n){p.gain=n;p.sc=Math.max(0,p.sc+n)}
function raz(){for(const p of J.values())vierge(p)}
const PIED=()=>BOUTIQUE.info.pied||[.5,.686];
const vueLarge=()=>BOUTIQUE.vue({cx:.5,cy:.5,z:1}),vueObjet=()=>{const p=PIED();BOUTIQUE.vue({cx:p[0],cy:p[1]-.105,z:2.05,sx:.5,sy:MUR?.54:.5})},vueCote=()=>{const p=PIED();BOUTIQUE.vue({cx:p[0],cy:p[1]-.105,z:1.8,sx:.29,sy:MUR?.56:.52})};
/* l'objet arrive dans le noir, puis le projecteur s'allume */
function presente(s){s.vuO=false;vueObjet();BOUTIQUE.lumiere('noir',7);BOUTIQUE.objet(null)}
function apparait(s,t){if(s.vuO||t<.55)return;const im=image(s.o.id);if(!im.complete&&t<3)return;s.vuO=true;if(im.complete&&im.naturalWidth)BOUTIQUE.objet(im);BOUTIQUE.lumiere('objet',3.2);SONS.joue('apparition',.8)}
const vu=o=>{if(!G.vus.some(x=>x.id===o.id))G.vus.push(o)};
const ENTRE={
  generique(s){s.D=T_GEN;vueLarge();BOUTIQUE.saute();BOUTIQUE.lumiere('fete',2);BOUTIQUE.objet(null);SONS.boucle(null);SONS.joue('generique',.9)},
  annonce(s){s.D=(window.GEOGAME&&GEOGAME.annonce?GEOGAME.annonce(texteRegle(s.m)):6)+1.2;vueLarge();BOUTIQUE.lumiere('salle',3);BOUTIQUE.objet(null);SONS.boucle(null);SONS.joue('annonce',.85)},
  juge(s){raz();s.lu=lect(s.o);s.D=s.lu+T_JUGE;presente(s);SONS.boucle('reflexion',.42)},
  jugerev(s){const P=s.o.p,L=la().filter(p=>p.mi!=null),n=la().length;s.vrai=eurC(P);for(const p of la()){p.gain=0;p.verd='rien';p.texte='Tu n’as rien proposé.'}
    const sous=L.filter(p=>p.mi<=P).sort((a,b)=>b.mi-a.mi||a.tr-b.tr),tol=Math.max(5,Math.round(P*.02));let pile=null;
    for(const p of L){const r=p.mi/P;p.st.nb++;p.st.ecart+=Math.abs(Math.log(r));p.st.ratio+=Math.min(r,3);
      if(p.mi>P){p.verd='trop';p.st.trop++;p.texte='Tu as dit '+eur(p.mi)+', plus que le vrai prix : zéro point.'}
      else{p.verd='bon';let g=20+60*r**1.5;if(sous[0].mi===p.mi&&n>1)g+=40;if(P-p.mi<=tol){g=200;p.st.pile++;pile=pile||p}gagne(p,arr5(g));p.texte='Tu as dit '+eur(p.mi)+'.'}}
    let x='';if(!L.length)x=phrase('personne');else if(pile)x=phrase('pile',{n:pile.n});else if(!sous.length)x=n>1?phrase('tousTrop'):'Trop cher ! La boutique garde tout.';
    else{const fl=L.filter(p=>p.mi>=P*4).sort((a,b)=>b.mi-a.mi)[0],ra=L.filter(p=>p.mi<=P/8).sort((a,b)=>a.mi-b.mi)[0];
      if(fl&&Math.random()<.7)x=phrase('flambeur',{n:fl.n,x:Math.round(fl.mi/P)});else if(ra&&n>1&&Math.random()<.5)x=phrase('radin',{n:ra.n});else if(sous.length===1&&L.length>2)x=phrase('seul',{n:sous[0].n});else if(sous[0].mi>=P*.93)x=phrase('serre',{n:sous[0].n});else if(n>1)x=phrase('normal',{n:sous[0].n})}
    revele(s,L.map(p=>({p,v:p.mi})),P,x,pile?'pile':sous.length?'bon':'trop');vu(s.o)},
  course(s){raz();s.F=[];s.c=rond1(s.o.p);s.lu=lect(s.o);s.D=s.lu+T_COURSE;presente(s);SONS.boucle('course',.45)},
  courserev(s){const P=s.o.p,F=s.F.filter(p=>J.has(p.id)),n=la().length;s.vrai=eurC(P);
    for(const p of la()){p.gain=0;if(p.trouve){let g=60+60*clamp(1-(p.tt-2)/T_COURSE,0,1);if(F[0]===p&&n>1)g+=30;gagne(p,arr5(g));p.verd='bon';p.st.vite=Math.min(p.st.vite,p.tt);p.texte='Trouvé en '+plur(p.ne,'essai')+'.'}
      else{p.verd='rien';const g=p.ne?arr5(30*clamp(1-p.proche*2,0,1)):0;if(g)gagne(p,g);p.texte=p.ne?'Tu n’as pas trouvé.':'Tu n’as rien proposé.'}}
    s.sus=1.7;s.D=s.sus+6.5;s.vu=false;s.mot=F.length?phrase('course',{n:F[0].n,x:F[0].tt.toFixed(1).replace('.',',')}):phrase('coursePersonne');s.issue=F.length?'bon':'trop';
    vueCote();BOUTIQUE.lumiere('suspense',6);SONS.boucle(null);SONS.joue('roulement',.8);vu(s.o)},
  etiq(s){raz();s.P=melange(s.O.map(o=>o.p));s.B=s.O.map(o=>s.P.indexOf(o.p));s.D=5+T_ETIQ;vueLarge();BOUTIQUE.lumiere('salle',3);BOUTIQUE.objet(null);SONS.joue('etiquette',.8);SONS.boucle('reflexion',.42)},
  etiqrev(s){const n=la().length;let tous4=null,zero=null;for(const p of la()){const e=p.eq||[-1,-1,-1,-1],c=e.filter((x,i)=>x===s.B[i]).length;p.bons=c;p.st.etq+=c;p.gain=0;gagne(p,30*c+(c===4?40:0));p.verd=c>=2?'bon':'rien';p.texte=c===4?'Sans faute : quatre sur quatre.':c?plur(c,'étiquette')+' au bon endroit.':'Aucune étiquette au bon endroit.';if(c===4&&!tous4)tous4=p;if(c===0&&p.eq&&!zero)zero=p}
    s.sus=1+4*2.5;s.D=s.sus+6;s.vu=false;s.n=-1;s.mot=tous4?phrase('etiqTous',{n:tous4.n}):zero&&n>1?phrase('etiqZero',{n:zero.n}):'';s.vrai='';SONS.boucle(null);for(const o of s.O)vu(o)},
  baisse(s){raz();s.A=[];s.h=s.o.hi;s.l=Math.max(1,Math.round(s.o.lo*.55));s.lu=lect(s.o)+1;s.tb=now()+s.lu;s.D=s.lu+T_BAISSE+.8;presente(s);SONS.boucle('baisse',.5);s.parti=false},
  baisserev(s){const P=s.o.p,A=la().filter(p=>p.ach),n=la().length;s.vrai=eurC(P);for(const p of la()){p.gain=0;p.verd='rien';p.texte='Tu n’as pas acheté.'}
    const sous=A.filter(p=>p.ach<=P).sort((a,b)=>b.ach-a.ach||a.achT-b.achT);
    for(const p of A){if(p.ach>P){p.verd='trop';p.st.arn++;p.texte='Acheté '+eur(p.ach)+', plus que le vrai prix : zéro point.'}else{p.verd='bon';p.st.aff++;let g=20+80*(p.ach/P)**1.5;if(sous[0].ach===p.ach&&n>1)g+=40;gagne(p,arr5(g));p.texte='Acheté '+eur(p.ach)+'.'}}
    const arn=A.filter(p=>p.ach>P).sort((a,b)=>b.ach-a.ach)[0];let x=!A.length?phrase('tropTard'):sous.length&&(!arn||Math.random()<.5)?phrase('affaire',{n:sous[0].n}):arn?phrase('arnaque',{n:arn.n}):'';
    revele(s,A.map(p=>({p,v:p.ach})),P,x,sous.length?'bon':'trop');vu(s.o)},
  lot(s){raz();const V=G.vus.slice();let L=[];
    /* quatre produits déjà vus, de prix voisins autant que possible, et un produit mystère du même ordre */
    if(V.length>4){V.sort((a,b)=>a.p-b.p);let m=0,e=1e9;for(let i=0;i+3<V.length;i++){const r=V[i+3].p/V[i].p;if(r<e){e=r;m=i}}L=melange(V.slice(m,m+4))}else L=melange(V);
    const med=L.length?L.map(o=>o.p).sort((a,b)=>a-b)[L.length>>1]:600;L=L.map(o=>({o,vu:true}));
    while(L.length<5){const C=CAT.filter(o=>!G.pris.includes(o[0])&&!L.some(x=>x.o.id===o[0])),o=(C.length?C:CAT).slice().sort((a,b)=>Math.abs(Math.log(prix(a)/med))-Math.abs(Math.log(prix(b)/med)))[Math.random()*3|0];G.pris.push(o[0]);vus=vus.filter(v=>v!==o[0]);vus.push(o[0]);L.splice(1+(Math.random()*L.length|0),0,{o:duSoir(o),vu:false})}
    ls('bz_vus',JSON.stringify(vus));s.L=L;s.somme=L.reduce((a,x)=>a+x.o.p,0);for(const x of L)petite(x.o.id);s.D=7+T_LOT;vueLarge();BOUTIQUE.lumiere('salle',3);BOUTIQUE.objet(null);SONS.boucle('lot',.5)},
  lotrev(s){const P=s.somme,L=la().filter(p=>p.mi!=null),n=la().length;s.vrai=eurC(P);for(const p of la()){p.gain=0;p.verd='rien';p.texte='Tu n’as rien proposé.'}
    const sous=L.filter(p=>p.mi<=P).sort((a,b)=>b.mi-a.mi||a.tr-b.tr),tol=Math.max(5,Math.round(P*.02));let pile=null;
    for(const p of L){const r=p.mi/P;p.st.nb++;p.st.ecart+=Math.abs(Math.log(r));p.st.ratio+=Math.min(r,3);
      if(p.mi>P){p.verd='trop';p.st.trop++;p.texte='Tu as dit '+eur(p.mi)+', plus que le vrai total : zéro point.'}else{p.verd='bon';let g=40+160*r**3;if(sous[0].mi===p.mi&&n>1)g+=100;if(P-p.mi<=tol){g=400;p.st.pile++;pile=pile||p}gagne(p,arr5(g));p.texte='Tu as dit '+eur(p.mi)+'.'}}
    s.rows=L.map(p=>({p,v:p.mi})).sort((a,b)=>b.v-a.v);s.P=P;s.v0=0;s.t1=1.2;s.dur=s.L.length*2.4;s.sus=s.t1+s.dur+.4;s.D=s.sus+7.5;s.vu=false;s.n=-1;s.issue=pile?'pile':sous.length?'bon':'trop';
    s.mot=!L.length?phrase('personne'):pile?phrase('pile',{n:pile.n}):!sous.length?(n>1?phrase('tousTrop'):'Trop cher ! Le lot reste en boutique.'):n>1?sous[0].n+' est le plus près du grand lot.':'';
    BOUTIQUE.lumiere('suspense',5);SONS.boucle(null)},
  classement(s){vueLarge();BOUTIQUE.lumiere('salle',3);BOUTIQUE.objet(null);SONS.boucle('classement',.5);const L=classes();s.L=L.map(p=>({p,a:p.va,b:p.sc}));const A=L.slice().sort((x,y)=>y.va-x.va||x.arr-y.arr);s.L.forEach(o=>o.ra=A.indexOf(o.p));for(const p of L)p.va=p.sc;s.D=T_CLAS},
  fin(s){s.D=T_FIN;vueLarge();BOUTIQUE.lumiere('fete',3);BOUTIQUE.objet(null);const C=classes(la());G.vainq=C[0]||null;for(const p of tousJ())p.va=p.sc;
    if(G.vainq&&(!G.record||G.vainq.sc>G.record.s)){s.rec=!!G.record;G.record={n:G.vainq.n,s:G.vainq.sc};ls('bz_record',JSON.stringify(G.record))}
    palmares();confettis();SONS.joue('victoire',1);SONS.boucle('boutique',.45)}};
/* une révélation au tableau : les offres classées, le prix qui monte et s'arrête */
function revele(s,rows,P,mot,issue){rows.sort((a,b)=>b.v-a.v);s.rows=rows;s.P=P;const bas=Math.min(P,...rows.map(r=>r.v),s.o.lo);s.v0=Math.max(1,bas*.55);s.t1=1.5+.22*rows.length;s.dur=4.6;s.sus=s.t1+s.dur;s.D=s.sus+6.5;s.vu=false;s.n=-1;s.mot=mot;s.issue=issue;
  vueCote();BOUTIQUE.lumiere('suspense',5);SONS.boucle(null);SONS.joue('pose',.5)}
/* où en est le prix affiché pendant une révélation */
function valeur(s,t){if(S.ph==='lotrev'){const x=clamp((t-s.t1)/2.4,0,s.L.length),i=Math.min(s.L.length-1,Math.floor(x)),f=x-i;let v=0;for(let j=0;j<i;j++)v+=s.L[j].o.p;return x>=s.L.length?s.P:v+s.L[i].o.p*doux(clamp(f/.55,0,1))}
  const k=clamp((t-s.t1)/s.dur,0,1),e=1-Math.pow(1-k,2.6);return k>=1?s.P:Math.round(Math.exp(mix(Math.log(s.v0),Math.log(s.P),e)))}
/* qui sort du lot ce soir, et le gage du dernier */
function palmares(){const L=la().filter(p=>p.st),P=[],top=(t,f,x,min=1)=>{const M=L.filter(p=>f(p)>=min).sort((a,b)=>f(b)-f(a))[0];if(M)P.push([t,x(M),M.id])};
  top('Pile poil',p=>p.st.pile,p=>p.n+', '+plur(p.st.pile,'prix')+' au plus juste');
  top('Œil du marchand',p=>p.st.nb>=2?10-p.st.ecart/p.st.nb*4:0,p=>p.n+', les estimations les plus fines',7.2);
  top('Panier percé',p=>p.st.trop,p=>p.n+', '+p.st.trop+' fois trop cher',2);
  top('Radin magnifique',p=>p.st.nb>=2?1-p.st.ratio/p.st.nb:0,p=>p.n+', toujours loin sous le prix',.55);
  top('Chasseur de prix',p=>p.st.vite<90?100-p.st.vite:0,p=>p.n+', un prix trouvé en '+p.st.vite.toFixed(1).replace('.',',')+' s',1);
  top('Roi de l’étiquette',p=>p.st.etq,p=>p.n+', '+plur(p.st.etq,'étiquette')+' bien '+(p.st.etq>1?'rangées':'rangée'),3);
  top('Pigeon de minuit',p=>p.st.arn,p=>p.n+', '+plur(p.st.arn,'achat')+' au prix fort');
  top('Roi des soldes',p=>p.st.aff,p=>p.n+', '+plur(p.st.aff,'bonne affaire').replace('bonne affaires','bonnes affaires'),2);
  G.palm=P;const C=classes(L);G.dern=C.length>1?C[C.length-1]:null;if(G.dern){let g=[];try{g=JSON.parse(ls('bz_gages')||'[]')}catch(e){}const N=GAGES.filter(x=>!g.includes(x[0])),x=hasard(N.length?N:GAGES);g.push(x[0]);ls('bz_gages',JSON.stringify(g.slice(-GAGES.length+4)));G.gage=x}}
function accueil(){S.ph='attente';S.t0=now();S.k++;S.i=-1;S.R=[];S.m=0;S.d={};G.vainq=null;G.departA=0;PARTIS.clear();for(const p of J.values()){neuf(p);vierge(p);p.pret=false}BOUTIQUE.accent(MANCHES[0].a);vueLarge();BOUTIQUE.lumiere('attente');BOUTIQUE.objet(null);SONS.boucle('boutique',.42);tous()}
function regle(q){if(q==='m'){REGL.m=(REGL.m+1)%5;ls('bz_manche',REGL.m)}else if(q==='d'){REGL.d=(REGL.d+1)%3;ls('bz_duree',REGL.d)}boutons();SONS.joue('tic',.4);tous()}
/* les commandes : la suite (flèche droite) et la manche précédente (flèche gauche) */
const REV={juge:'jugerev',course:'courserev',etiq:'etiqrev',baisse:'baisserev',lot:'lotrev'};
function suite(){if(S.ph==='attente'){if(J.size)emission();return}if(S.ph==='fin')return emission();if(REV[S.ph])return etape({...S.d,ph:REV[S.ph]});if(S.ph.endsWith('rev')&&now()-S.t0<S.d.sus){S.t0=now()-S.d.sus;return}S.saute=true}
function retour(){if(S.ph==='attente'||!S.R.length)return;const tot=now()-S.t0<3&&S.ph==='annonce';let i=S.i;while(i>0&&S.R[i].ph!=='annonce')i--;if(tot&&i>0){let j=i-1;while(j>0&&S.R[j].ph!=='annonce')j--;if(S.R[j].ph==='annonce')i=j}
  if(S.R[i].ph!=='annonce')i=S.R.findIndex(s=>s.ph==='annonce');
  /* refaire une manche : d'autres objets là où les prix ont déjà été montrés */
  const m=S.R[i].m;for(const s of S.R.slice(i+1)){if(s.m!==m||s.ph==='classement')break;if(s.ph==='etiq')s.O=quatre(G.pris);else if(s.o)s.o=duSoir(pioche(1,o=>s.ph!=='course'||POUR_COURSE(o),G.pris)[0]||pioche(1,o=>s.ph!=='course'||POUR_COURSE(o))[0]);if(s.o)image(s.o.id);if(s.O)s.O.forEach(o=>petite(o.id))}va(i)}

/* ---------- à chaque image ---------- */
let bip=0;
function tick(T,dt){const L=la(),n=L.length,t=T-S.t0,d=S.d;
  for(const p of tousJ()){const a=T-p.vu>(S.ph==='attente'?9:12);if(a&&!p.abs)p.abs=true;if(T-p.vu>(S.ph==='attente'?14:150))part(p)}
  if(S.ph==='attente'){const pr=L.filter(p=>p.pret).length;if(n&&pr===n&&!G.departA)G.departA=T+2.2;else if(n>2&&pr>n/2&&pr<n&&!G.departA)G.departA=T+12;else if(G.departA&&(pr<=n/2||!n))G.departA=0;else if(G.departA&&pr===n)G.departA=Math.min(G.departA,T+2.2);if(G.departA&&T>=G.departA)emission();return}
  /* plus personne : retour à l'accueil */
  if(!n){G.vide+=dt;if(G.vide>25){G.vide=0;return accueil()}}else G.vide=0;
  const passe=n>0&&L.every(p=>p.su)||S.saute;
  const compte=(D,de=5)=>{const s=Math.ceil(D-t);if(s!==bip&&s<=de&&s>0){bip=s;SONS.joue('tac',.55)}};
  const fin=()=>etape({...d,ph:REV[S.ph]});
  if(S.ph==='generique'){if(t>d.D||S.saute)suivant()}
  else if(S.ph==='annonce'||S.ph==='classement'){if(t>d.D||passe)suivant()}
  else if(S.ph==='juge'){apparait(d,t);compte(d.D);if(t>d.D||n&&L.every(p=>p.ok)&&t>1.5||S.saute)fin()}
  else if(S.ph==='course'){apparait(d,t);compte(d.D);if(t>d.D||n&&L.every(p=>p.trouve)&&t>1.5||S.saute)fin()}
  else if(S.ph==='etiq'){compte(d.D);if(t>d.D||n&&L.every(p=>p.ok)&&t>1.5||S.saute)fin()}
  else if(S.ph==='lot'){compte(d.D);if(t>d.D||n&&L.every(p=>p.ok)&&t>1.5||S.saute)fin()}
  else if(S.ph==='baisse'){apparait(d,t);const tb=T-d.tb;if(tb>=0&&!d.parti){d.parti=true;SONS.joue('depart',.8);tous()}if(tb>T_BAISSE&&!d.clos){d.clos=true;tous()}
    if(t>d.D||n&&L.every(p=>p.ach)&&T-Math.max(...L.map(p=>p.achT))>.9||S.saute)fin()}
  else if(S.ph==='courserev'){if(!d.vu&&t>d.sus){d.vu=true;verdict(d);tous()}if(t>d.D||passe&&t>d.sus+1.5)suivant()}
  else if(S.ph==='jugerev'||S.ph==='baisserev'||S.ph==='lotrev'){const v=valeur(d,t);
    if(t>d.t1&&!d.monte){d.monte=true;if(S.ph!=='lotrev')SONS.joue('montee',.8)}
    if(S.ph==='lotrev'){const i=Math.min(d.L.length,Math.floor((t-d.t1)/2.4)+1);if(t>d.t1&&i-1!==d.n&&i<=d.L.length){d.n=i-1;SONS.joue('ticket',.7)}}
    const pas=d.rows.filter(r=>r.v<=v).length;if(t>d.t1&&pas!==d.pas&&t<d.sus){if(pas>(d.pas||0))SONS.joue('tic',.5);d.pas=pas}
    if(!d.vu&&t>d.sus){d.vu=true;verdict(d);tous()}if(t>d.D||passe&&t>d.sus+1.5)suivant()}
  else if(S.ph==='etiqrev'){const i=Math.min(3,Math.floor((t-1)/2.5));if(t>1&&i!==d.n){d.n=i;SONS.joue('etiquette',.8)}if(!d.vu&&t>d.sus){d.vu=true;const b=la().some(p=>p.bons>=2);BOUTIQUE.lumiere(b?'bon':'salle',5);SONS.joue(b?'bon':'caisse',.8);if(d.mot)G.dit={x:d.mot,t:T};tous()}if(t>d.D||passe&&t>d.sus+1.5)suivant()}
  else if(S.ph==='fin'){if(t>d.D||S.saute)accueil()}}
function verdict(d){const T=now();BOUTIQUE.lumiere(d.issue==='trop'?'trop':'bon',6);SONS.joue('caisse',.9);if(d.issue==='pile'){SONS.joue('pile',.9);BOUTIQUE.eclair('#ffe9a8',1.2);confettis(90)}else if(d.issue==='trop'){SONS.joue('trop',.8);BOUTIQUE.secoue(1.5)}else SONS.joue('bon',.7);if(d.mot)G.dit={x:d.mot,t:T}}

/* ---------- dessin ---------- */
const hud=$('hud'),c=hud.getContext('2d');let W=0,H=0,u=1,conf=[];
function taille(){const w=innerWidth,h=innerHeight,r=Math.min(2,devicePixelRatio||1)*(window.__banc?.75:1);if(hud.width!==Math.round(w*r)||hud.height!==Math.round(h*r)){hud.width=Math.round(w*r);hud.height=Math.round(h*r)}W=w;H=h;u=Math.min(W/1600,H/900);c.setTransform(hud.width/w,0,0,hud.height/h,0,0)}
function rond(x,y,w,h,r){r=Math.min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function ecrit(t,x,y,z,col,f=PB,al='center',gras='600 '){c.font=gras+z+f;c.textAlign=al;c.textBaseline='middle';c.fillStyle=col;c.fillText(t,x,y)}
const large=(t,z,f=PB,gras='600 ')=>{c.font=gras+z+f;return c.measureText(t).width};
/* un texte coupé en lignes, rapetissé s'il le faut pour tenir dans la boîte */
const cacheL=new Map();
function lignes(t,w,h,z,f=PB,gras='600 ',inter=1.16){const k=[t,w|0,h|0,z|0,f,gras].join('|');let r=cacheL.get(k);if(r)return r;
  for(let s=z;;s*=.93){c.font=gras+s+f;const L=[];let l='';for(const m of String(t).split(' ')){const e=l?l+' '+m:m;if(c.measureText(e).width>w&&l){L.push(l);l=m}else l=e}if(l)L.push(l);if(L.length*s*inter<=h&&L.every(x=>c.measureText(x).width<=w)||s<z*.4){r={L,z:s,h:L.length*s*inter};break}}
  if(cacheL.size>300)cacheL.clear();cacheL.set(k,r);return r}
function bloc(t,x,y,w,h,z,col,f=PB,gras='600 ',al='center'){const r=lignes(t,w,h,z,f,gras);r.L.forEach((l,i)=>ecrit(l,x,y+(i-(r.L.length-1)/2)*r.z*1.16,r.z,col,f,al,gras));return r}
function panneau(x,y,w,h,r=14*u,a=.86,bord='rgba(240,192,90,.55)'){c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=24*u;c.shadowOffsetY=6*u;c.fillStyle='rgba(12,13,14,'+a+')';rond(x,y,w,h,r);c.fill();c.restore();if(bord){c.strokeStyle=bord;c.lineWidth=1.6*u;rond(x+3*u,y+3*u,w-6*u,h-6*u,Math.max(2,r-3*u));c.stroke()}}
/* une étiquette en papier kraft, avec son œillet et sa ficelle */
function etiquette(x,y,w,h,rot=0,col=null,fic=0){c.save();c.translate(x,y);c.rotate(rot);const k=h*.3;c.shadowColor='rgba(0,0,0,.45)';c.shadowBlur=10*u;c.shadowOffsetY=4*u;
  c.beginPath();c.moveTo(-w/2+k,-h/2);c.lineTo(w/2,-h/2);c.lineTo(w/2,h/2);c.lineTo(-w/2+k,h/2);c.lineTo(-w/2,h/2-k);c.lineTo(-w/2,-h/2+k);c.closePath();const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,'#dcb97e');g.addColorStop(1,'#bd9458');c.fillStyle=g;c.fill();c.shadowColor='transparent';
  if(col){c.save();c.clip();c.fillStyle=col;c.fillRect(w/2-h*.16,-h/2,h*.16,h);c.restore()}
  c.strokeStyle='rgba(70,40,10,.35)';c.lineWidth=1.2*u;c.stroke();c.beginPath();c.arc(-w/2+k*.95,0,h*.085,0,TAU);c.fillStyle='rgba(20,12,6,.85)';c.fill();c.strokeStyle='#8a6a3a';c.lineWidth=2*u;c.stroke();
  if(fic){c.strokeStyle='rgba(235,220,190,.9)';c.lineWidth=1.6*u;c.beginPath();c.moveTo(-w/2+k*.95,0);c.quadraticCurveTo(-w/2-fic*.5,-fic*.2,-w/2-fic,fic*.35);c.stroke()}}
const finEtiq=()=>c.restore();
/* l'afficheur à palettes du prix */
function afficheur(cx,cy,h,txt,o={}){const L=[...txt],lw=ch=>ch===' '?h*.22:ch===','?h*.3:ch==='€'?h*.7:h*.6,tot=L.reduce((a,ch)=>a+lw(ch)+h*.06,0)-h*.06;let x=cx-tot/2;c.save();
  for(const ch of L){const w=lw(ch);if(ch!==' '){const g=c.createLinearGradient(0,cy-h/2,0,cy+h/2);g.addColorStop(0,'#2a2622');g.addColorStop(.5,'#141210');g.addColorStop(.5,'#1e1b18');g.addColorStop(1,'#0c0b0a');c.fillStyle=g;rond(x,cy-h/2,w,h,h*.1);c.fill();c.strokeStyle='rgba(240,192,90,.35)';c.lineWidth=1.2*u;c.stroke();
      const dy=o.roule?(Math.random()-.5)*h*.08:0;ecrit(ch,x+w/2,cy+h*.04+dy,h*.74,o.col||CREME,PT,'center','');c.fillStyle='rgba(0,0,0,.55)';c.fillRect(x,cy-h*.012,w,h*.024)}x+=w+h*.06}c.restore();return tot}
/* l'image d'un objet du catalogue, cadrée dans une boîte (pour les cartes) */
function vignette(id,x,y,w,h){const im=petite(id);if(!im.complete||!im.naturalWidth)return;const k=Math.min(w,h);c.drawImage(im,x+(w-k)/2,y+h-k,k,k)}
function carte(o,x,y,w,h,opt={}){c.save();const g=c.createRadialGradient(x+w/2,y+h*.42,0,x+w/2,y+h*.5,h*.75);g.addColorStop(0,opt.vif?'#3a2c1e':'#2a2420');g.addColorStop(1,'#0c0b0b');c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=22*u;c.shadowOffsetY=8*u;c.fillStyle=g;rond(x,y,w,h,12*u);c.fill();c.shadowColor='transparent';c.strokeStyle=opt.vif?OR:'rgba(240,192,90,.4)';c.lineWidth=(opt.vif?3:1.5)*u;c.stroke();c.restore();
  const hn=h*.24;if(opt.mystere&&!opt.montre){ecrit('?',x+w/2,y+(h-hn)*.52,h*.42,'rgba(240,192,90,.9)',PT,'center','')}else vignette(o.id,x+w*.08,y+h*.05,w*.84,h-hn-h*.08);
  bloc(o.n,x+w/2,y+h-hn/2-h*.02,w*.9,hn*.95,24*u,CREME,PB,'600 ')}
/* la ligne des clients, en bas : une étiquette par joueur */
function clients(T,etat){const L=tousJ(),n=L.length;if(!n)return;const y=H*(MUR?.9:.82),tw=Math.min(200*u,(W*.94)/n-8*u),th=Math.min(92*u,tw*.56),x0=W/2-(n-1)/2*(tw+8*u);
  L.forEach((p,i)=>{const x=x0+i*(tw+8*u),e=clamp((T-p.eclatT)/.5,0,1),s=1+.16*(1-e)*Math.sin(e*PI);c.save();c.translate(x,y);c.scale(s,s);c.globalAlpha=p.abs?.4:1;etiquette(0,0,tw,th,((i*37)%7-3)*.008,coul(p));
    const[a,col]=etat(p);ecrit(p.n,-tw*.02,-th*.17,Math.min(27*u,tw*.17,th*.36),ENCRE,PB,'center','700 ');if(a)ecrit(a,-tw*.02,th*.22,Math.min(25*u,tw*.15,th*.33),col||'#5a3a14',PT,'center','');finEtiq();c.restore()})}
/* le tableau des offres, à droite : lignes classées, curseur du prix */
let curY=null;
function tableau(T,t,s,titre,sans,court){const R=s.rows,n=R.length,x=W*.6,w=W*.37,y0=H*.245,hmax=H*(MUR?.56:court?.43:.5),rh=Math.min(62*u,(hmax-50*u-(sans?46*u:0))/Math.max(1,n+1)),v=valeur(s,t),fini=t>=s.sus,ap=clamp(t/.5,0,1);
  const hs=sans?46*u:0;c.save();c.globalAlpha=ap;panneau(x,y0,w,50*u+(n+1)*rh+14*u+hs);ecrit(titre,x+w/2,y0+28*u,25*u,OR,PB,'center','700 ');
  const slot=fini?R.filter(r=>r.v>s.P).length:R.filter(r=>r.v>v).length,gy=i=>y0+50*u+i*rh+(i>=slot?rh:0);
  R.forEach((r,i)=>{const yc=gy(i);r.y=r.y===undefined||t<.3?yc:mix(r.y,yc,.22);const yy=r.y,ar=clamp((t-.25-i*.14)/.35,0,1);if(ar<=0)return;const passe=t>s.t1&&r.v<=v,trop=fini&&r.v>s.P,best=fini&&!trop&&i===slot,pile=best&&s.issue==='pile';
    c.globalAlpha=ap*ar*(trop?.62:1);c.fillStyle=best?'rgba(240,192,90,.22)':'rgba(255,255,255,.06)';rond(x+12*u,yy+3*u,w-24*u,rh-6*u,8*u);c.fill();if(best){c.strokeStyle=OR;c.lineWidth=2.5*u;c.stroke()}
    c.fillStyle=coul(r.p);rond(x+12*u,yy+3*u,10*u,rh-6*u,5*u);c.fill();const z=Math.min(30*u,rh*.58);ecrit(r.p.n,x+34*u,yy+rh/2,z,trop?'#d8a8a0':CREME,PB,'left','700 ');
    const g=fini&&r.p.gain?pts(r.p.gain):'',wv=w*.3;ecrit(eur(r.v),x+w-(g?wv*.62:0)-24*u,yy+rh/2+2*u,z*1.02,trop?ROUGE:passe||best?VERT:CREME,PT,'right','');
    if(trop){c.strokeStyle=ROUGE;c.lineWidth=2.5*u;const tw2=large(eur(r.v),z*1.02,PT,'');c.beginPath();c.moveTo(x+w-24*u-tw2-6*u,yy+rh/2+2*u);c.lineTo(x+w-18*u,yy+rh/2+2*u);c.stroke()}
    if(g)ecrit(g,x+w-22*u,yy+rh/2+2*u,z*.85,OR,PT,'right','');else if(trop)0});
  /* le curseur : une réglette de laiton qui monte entre les lignes */
  c.globalAlpha=ap;const cy=y0+50*u+slot*rh+rh/2;curY=curY===null||t<.2?y0+50*u+n*rh+rh/2:mix(curY,cy,.2);
  if(t>s.t1-.3||fini){const g=c.createLinearGradient(x,0,x+w,0);g.addColorStop(0,'rgba(240,192,90,0)');g.addColorStop(.12,'#f0c05a');g.addColorStop(.88,'#f0c05a');g.addColorStop(1,'rgba(240,192,90,0)');c.fillStyle=fini?'rgba(240,192,90,.16)':'rgba(240,192,90,.08)';rond(x+12*u,curY-rh/2+3*u,w-24*u,rh-6*u,8*u);c.fill();c.fillStyle=g;c.fillRect(x+6*u,curY-rh/2+2*u,w-12*u,2.5*u);c.fillRect(x+6*u,curY+rh/2-4.5*u,w-12*u,2.5*u);
    ecrit(fini?'LE PRIX':'le prix monte…',x+34*u,curY,Math.min(24*u,rh*.42),OR,PB,'left','700 ');ecrit(eurC(fini?s.P:v),x+w-24*u,curY+2*u,Math.min(32*u,rh*.54),OR,PT,'right','')}
  if(sans&&fini)bloc(sans,x+w/2,y0+50*u+(n+1)*rh+8*u+hs/2,w-40*u,hs,21*u,GRIS,PB,'600 ')
  c.restore()}
/* le bandeau du haut : la manche à gauche, le chrono à droite, le sujet au milieu */
function bandeau(T,t,o={}){const h=H*.2,d=S.d;c.save();const g=c.createLinearGradient(0,0,0,h*1.25);g.addColorStop(0,'rgba(8,9,10,.94)');g.addColorStop(.78,'rgba(8,9,10,.82)');g.addColorStop(1,'rgba(8,9,10,0)');c.fillStyle=g;c.fillRect(0,0,W,h*1.25);
  c.fillStyle=MANCHES[S.m].a;c.fillRect(0,0,W,5*u);const mg=W*.025;
  if(o.manche!==false){ecrit(S.m===4?'FINALE':'MANCHE '+(S.m+1),mg,h*.3,22*u,MANCHES[S.m].a,PB,'left','700 ');bloc(MANCHES[S.m].t,mg,h*.58,W*.16,h*.36,27*u,CREME,PT,'','left');if(d.tot>1)ecrit('produit '+(d.i+1)+' sur '+d.tot,mg,h*.86,20*u,GRIS,PB,'left')}
  if(o.chrono!==undefined&&o.chrono!==null){const r=Math.max(0,o.chrono),R=h*.3,cx=W-mg-R,cy=h*.5,k=clamp(r/(o.total||1),0,1),urg=r<5;c.lineWidth=9*u;c.strokeStyle='rgba(255,255,255,.14)';c.beginPath();c.arc(cx,cy,R,0,TAU);c.stroke();c.strokeStyle=urg?ROUGE:OR;c.lineCap='round';c.beginPath();c.arc(cx,cy,R,-PI/2,-PI/2+TAU*k);c.stroke();ecrit(String(Math.ceil(r)),cx,cy+2*u,R*.95*(urg?1+.12*Math.sin(T*12):1),urg?ROUGE:CREME,PT,'center','')}
  c.restore();return h}
const zoneMilieu=()=>[W*.2,W*.6];     // début et largeur de la zone centrale du bandeau
function sujet(o,h,sous){const[x,w]=zoneMilieu();const r=bloc(o.n,x+w/2,h*.34,w,h*.42,50*u,OR,PT,'');bloc(sous||o.d,x+w/2,h*.75,w,h*.36,27*u,CREME,PB,'500 ')}
/* la petite phrase de la boutique, sous le bandeau */
function dit(T,bas){const d=G.dit;if(!d)return;const a=clamp((T-d.t)/.4,0,1),h=H*.2,cx=bas?W/2:W*.305;c.save();c.globalAlpha=a;const r=lignes(d.x,W*(bas?.8:.5),H*.1,30*u,PB,'600 ');const pw=Math.min(W*(bas?.86:.56),Math.max(...r.L.map(l=>large(l,r.z)))+60*u),ph=r.h+26*u,py=(bas?H*(MUR?.79:.735)-ph/2:h+18*u)-(1-a)*10*u;
  c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=16*u;c.fillStyle='rgba(246,234,210,.97)';rond(cx-pw/2,py,pw,ph,12*u);c.fill();c.shadowColor='transparent';r.L.forEach((l,i)=>ecrit(l,cx,py+ph/2+(i-(r.L.length-1)/2)*r.z*1.16,r.z,ENCRE));c.restore()}
/* l'étiquette de la fourchette de prix, accrochée près de l'objet */
function fourchette(o,T,txt){const p=PIED(),e=BOUTIQUE.echelle(),P=BOUTIQUE.place(p[0]+.085,p[1]-.2),w=330*u,h=120*u,x=Math.min(W-w/2-20*u,P[0]+w*.62),y=P[1];etiquette(x,y,w,h,.05+Math.sin(T*.9)*.012,null,60*u);ecrit(txt||'ENTRE',w*.06,-h*.26,19*u,'#6a4a1e',PB,'center','700 ');const f=eu(o.lo)+' et '+eur(o.hi);ecrit(f,w*.06,h*.1,Math.min(40*u,40*u*w*.74/large(f,40*u,PT,'')),ENCRE,PT,'center','');finEtiq()}
let QR=null,qrCle='';function qr(){const r=new URLSearchParams(location.search).get('relais'),lien=new URL('m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk),location.href).href;if(lien===qrCle)return QR;qrCle=lien;const q=qrcode(0,'M');q.addData(lien);q.make();const n=q.getModuleCount(),m=2,k=document.createElement('canvas');k.width=k.height=(n+m*2)*8;const x=k.getContext('2d');x.fillStyle='#f6ead2';x.fillRect(0,0,k.width,k.width);x.fillStyle='#1a120a';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))x.fillRect((j+m)*8,(i+m)*8,8,8);window.__lien=lien;return QR=k}
function enseigne(cx,cy,k,T,sous){const w=Math.min(W*.62,900*u)*k,h=w*.2;c.save();c.translate(cx,cy);panneau(-w/2,-h/2,w,h,h*.14,.9,'rgba(240,192,90,.85)');const g=c.createLinearGradient(0,-h*.3,0,h*.3);g.addColorStop(0,'#ffe19a');g.addColorStop(.5,'#f0c05a');g.addColorStop(1,'#c58a2a');c.shadowColor='rgba(240,180,60,.5)';c.shadowBlur=18*u;ecrit('Le bazar de minuit',0,sous?-h*.1:h*.02,h*.46,g,PT,'center','');c.shadowColor='transparent';if(sous)ecrit(sous,0,h*.29,h*.15,CREME,PB,'center','600 ');c.restore()}
const VUES={
  attente(T){enseigne(W/2,H*.14,1,T,'Le jeu des vrais prix');const n=J.size,q=qr(),s=Math.min(H*.3,W*.2),x=W*.06,y=H*.3;
    panneau(x-22*u,y-22*u,s+44*u,s+150*u,16*u,.9);c.drawImage(q,x,y,s,s);ecrit('Scannez pour entrer',x+s/2,y+s+34*u,28*u,CREME,PB,'center','700 ');ecrit('code '+code,x+s/2,y+s+80*u,40*u,OR,PT,'center','');
    const bx=W*.63,bw=W*.33,by=H*.3,bh=H*.36;panneau(bx,by,bw,bh,16*u,.86);
    const R=['Devinez le vrai prix des produits de tous les jours.','Sans dépasser : trop cher, zéro point !','Un téléphone par joueur, de 1 à 12 clients.','Prix moyens en France, relevés par l’Insee en '+PRIX.mois+'.'];R.forEach((l,i)=>bloc(l,bx+bw/2,by+bh*(.15+i*.235),bw*.88,bh*.21,i===3?23*u:28*u,i===1?OR:i===3?GRIS:CREME,PB,i===1?'700 ':'500 '));
    const pr=la().filter(p=>p.pret).length,m=!n?'En attente du premier client…':G.departA?'Ouverture dans '+Math.ceil(G.departA-T)+'…':pr+' sur '+la().length+' prêts. Touchez « Je suis prêt » sur vos téléphones.';
    const pw=Math.min(W*.6,large(m,30*u)+70*u);panneau(W/2-pw/2,H*.705,pw,62*u,31*u,.9,null);ecrit(m,W/2,H*.705+32*u,30*u,G.departA?OR:CREME);
    if(G.record)ecrit('Record de la boutique : '+G.record.n+', '+nb(G.record.s)+' points',W/2,H*.66,23*u,GRIS);
    clients(T,p=>p.pret?['prêt !','#1c7a44']:['…','#7a5a2a'])},
  generique(T,t){const k=rebond(clamp(t/.9,0,1));enseigne(W/2,H*.42,.6+.75*k,T,'ouvert toute la nuit');ecrit('De vrais produits, et leurs vrais prix : les moyennes relevées en France par l’Insee, '+PRIX.mois+'.',W/2,H*.66,30*u,CREME,PB,'center','500 ')},
  annonce(T,t,s){const M=MANCHES[s.m],k=doux(clamp(t/.5,0,1)),w=Math.min(W*.74,1150*u),h=H*.46,x=W/2-w/2,y=H*.24+(1-k)*30*u;c.save();c.globalAlpha=k;panneau(x,y,w,h,20*u,.9);c.fillStyle=M.a;rond(x+w/2-110*u,y-24*u,220*u,48*u,24*u);c.fill();ecrit(s.m===4?'FINALE':'MANCHE '+(s.m+1),W/2,y+1*u,26*u,'#14100a',PB,'center','700 ');
    bloc(M.t,W/2,y+h*.3,w*.88,h*.3,84*u,OR,PT,'');bloc(texteRegle(s.m),W/2,y+h*.68,w*.84,h*.4,36*u,CREME,PB,'500 ');c.restore();clients(T,p=>[nb(vsc(p))+' pts'])},
  juge(T,t,s){const h=bandeau(T,t,{chrono:t<s.lu?T_JUGE:s.D-t,total:T_JUGE});sujet(s.o,h);if(s.vuO)fourchette(s.o,T);
    const L=la(),n=L.filter(p=>p.ok).length;clients(T,p=>p.ok?['✓ noté','#1c7a44']:['…','#7a5a2a']);if(t>s.lu)pastille('Sans dépasser ! '+n+' sur '+L.length+(n>1?' ont donné leur prix':' a donné son prix'),T,1)},
  jugerev(T,t,s){const h=bandeau(T,t,{}),[x,w]=zoneMilieu(),v=valeur(s,t),fini=t>=s.sus;bloc(s.o.n,x+w/2,h*.2,w,h*.26,30*u,CREME,PT,'');afficheur(x+w/2,h*.64,h*.5,t<s.t1?'? ? ? €':eurC(v),{roule:t>s.t1&&!fini,col:fini?(s.issue==='trop'?'#ffb4a8':OR):CREME});
    tableau(T,t,s,'Vos prix',null);dit(T);clients(T,p=>fini&&p.gain?[pts(p.gain),'#1c7a44']:[nb(vsc(p))+' pts'])},
  course(T,t,s){const h=bandeau(T,t,{chrono:t<s.lu?T_COURSE:s.D-t,total:T_COURSE});sujet(s.o,h);if(s.vuO)fourchette(s.o,T);
    clients(T,p=>p.trouve?['trouvé !','#1c7a44']:p.ne?[(T-p.sensT<1.6?(p.sens>0?'▲ ':'▼ '):'')+plur(p.ne,'essai'),T-p.sensT<1.6?(p.sens>0?'#b0301c':'#1c5ab0'):'#7a5a2a']:['…','#7a5a2a']);
    if(s.F.length){const x=W*.03,w=W*.29,y=H*.26,rh=Math.min(54*u,H*.46/s.F.length);panneau(x,y,w,56*u+s.F.length*rh,14*u);ecrit('Ils ont trouvé',x+w/2,y+30*u,25*u,OR,PB,'center','700 ');s.F.forEach((p,i)=>{const yy=y+52*u+i*rh;c.fillStyle=coul(p);rond(x+14*u,yy+5*u,10*u,rh-10*u,5*u);c.fill();ecrit((i+1)+'. '+p.n,x+36*u,yy+rh/2,28*u,CREME,PB,'left','700 ');ecrit(p.tt.toFixed(1).replace('.',',')+' s',x+w-22*u,yy+rh/2+2*u,28*u,i?CREME:OR,PT,'right','')})}
    if(t>s.lu)pastille('Le prix à l’euro près ! Ton téléphone te dit « plus cher » ou « moins cher »',T,1)},
  courserev(T,t,s){const h=bandeau(T,t,{}),[x,w]=zoneMilieu(),fini=t>=s.sus;bloc(s.o.n,x+w/2,h*.2,w,h*.26,30*u,CREME,PT,'');afficheur(x+w/2,h*.64,h*.5,fini?eurC(s.o.p):'? ? ? €',{roule:!fini,col:fini?OR:CREME});
    const R=la().slice().sort((a,b)=>(b.trouve-a.trouve)||(a.tt-b.tt)||(a.proche-b.proche)),bx=W*.6,bw=W*.37,by=H*.245,rh=Math.min(60*u,(H*(MUR?.6:.525)-56*u)/Math.max(1,R.length));panneau(bx,by,bw,56*u+R.length*rh,14*u);ecrit('La course au prix',bx+bw/2,by+30*u,25*u,OR,PB,'center','700 ');
    R.forEach((p,i)=>{const yy=by+52*u+i*rh,z=Math.min(29*u,rh*.58);c.fillStyle=coul(p);rond(bx+14*u,yy+4*u,10*u,rh-8*u,5*u);c.fill();ecrit(p.n,bx+36*u,yy+rh/2,z,p.trouve?CREME:GRIS,PB,'left','700 ');const g=fini&&p.gain?pts(p.gain):'';ecrit(p.trouve?p.tt.toFixed(1).replace('.',',')+' s':p.ne?plur(p.ne,'essai'):'—',bx+bw-(g?bw*.2:0)-22*u,yy+rh/2+2*u,z,p.trouve?VERT:GRIS,PT,'right','');if(g)ecrit(g,bx+bw-20*u,yy+rh/2+2*u,z*.85,OR,PT,'right','')});
    dit(T);clients(T,p=>fini&&p.gain?[pts(p.gain),'#1c7a44']:[nb(vsc(p))+' pts'])},
  etiq(T,t,s){const h=bandeau(T,t,{chrono:t<5?T_ETIQ:s.D-t,total:T_ETIQ}),[x,w]=zoneMilieu();ecrit('Quatre produits, quatre étiquettes',x+w/2,h*.2,30*u,CREME,PT,'center','');
    const tw=w/4.2,th=h*.42;s.P.forEach((p,i)=>{const ex=x+w*(i+.5)/4+tw*.05,ey=h*.64;etiquette(ex,ey,tw,th,(i%2?-1:1)*.03+Math.sin(T*1.1+i)*.01);ecrit(eurC(p),tw*.06,2*u,Math.min(th*.5,tw*1.5/Math.max(4,eurC(p).length)),ENCRE,PT,'center','');finEtiq()});
    cartes4(s,T,t,-1);const L=la();clients(T,p=>p.ok?['✓ rangé','#1c7a44']:['…','#7a5a2a']);pastille('À qui est quel prix ? Range les étiquettes sur ton téléphone',T)},
  etiqrev(T,t,s){const h=bandeau(T,t,{}),[x,w]=zoneMilieu(),n=Math.floor((t-1)/2.5),fini=t>=s.sus;bloc(fini?'Chacun a retrouvé son prix':'À qui est ce prix ?',x+w/2,h*.5,w,h*.5,44*u,OR,PT,'');
    cartes4(s,T,t,n);dit(T,1);clients(T,p=>fini?[p.gain?pts(p.gain):'0','#1c7a44']:[nb(vsc(p))+' pts'])},
  baisse(T,t,s){const tb=T-s.tb,h=bandeau(T,t,{chrono:tb<0?T_BAISSE:T_BAISSE-tb,total:T_BAISSE}),[x,w]=zoneMilieu(),v=baisse(s,Math.max(0,tb));bloc(s.o.n,x+w/2,h*.2,w,h*.26,30*u,CREME,PT,'');
    if(tb<0){bloc(s.o.d,x+w/2,h*.66,w,h*.4,27*u,CREME,PB,'500 ')}else afficheur(x+w/2,h*.64,h*.5,eur(v),{roule:tb<T_BAISSE,col:tb<T_BAISSE?CREME:'#ffb4a8'});
    if(tb<0&&t>s.lu-3){const k=Math.ceil(-tb);ecrit(String(k),W/2,H*.52,170*u*(1+.2*(1-(-tb%1))),OR,PT,'center','')}
    if(s.A.length){const bx=W*.66,bw=W*.31,by=H*.26,rh=Math.min(54*u,(H*(MUR?.585:.51)-56*u)/s.A.length);panneau(bx,by,bw,56*u+s.A.length*rh,14*u);ecrit('Vendu !',bx+bw/2,by+30*u,25*u,OR,PB,'center','700 ');s.A.forEach((p,i)=>{const yy=by+52*u+i*rh,z=Math.min(28*u,rh*.58);c.fillStyle=coul(p);rond(bx+14*u,yy+5*u,10*u,rh-10*u,5*u);c.fill();ecrit(p.n,bx+36*u,yy+rh/2,z,CREME,PB,'left','700 ');ecrit(eur(p.ach),bx+bw-22*u,yy+rh/2+2*u,z,CREME,PT,'right','')})}
    clients(T,p=>p.ach?['acheté','#1c7a44']:['…','#7a5a2a']);pastille(tb<0?'Le prix va baisser. Achète dès qu’il passe sous le vrai prix !':tb<T_BAISSE?'Ça baisse ! Trop tôt, c’est trop cher. Trop tard, tu marques moins.':'Fin des soldes',T,1)},
  baisserev(T,t,s){const h=bandeau(T,t,{}),[x,w]=zoneMilieu(),v=valeur(s,t),fini=t>=s.sus;bloc(s.o.n,x+w/2,h*.2,w,h*.26,30*u,CREME,PT,'');afficheur(x+w/2,h*.64,h*.5,t<s.t1?'? ? ? €':eurC(v),{roule:t>s.t1&&!fini,col:fini?(s.issue==='trop'?'#ffb4a8':OR):CREME});
    const non=la().filter(p=>!p.ach).map(p=>p.n);tableau(T,t,s,'Vos achats',non.length?(non.length>1?'N’ont pas acheté : ':'N’a pas acheté : ')+non.join(', '):'');dit(T);clients(T,p=>fini&&p.gain?[pts(p.gain),'#1c7a44']:[nb(vsc(p))+' pts'])},
  lot(T,t,s){const h=bandeau(T,t,{chrono:t<7?T_LOT:s.D-t,total:T_LOT}),[x,w]=zoneMilieu();bloc('Combien pour le tout ?',x+w/2,h*.32,w,h*.4,54*u,OR,PT,'');ecrit('Un seul prix pour les cinq produits. Sans dépasser !',x+w/2,h*.76,28*u,CREME,PB,'center','500 ');
    cartes5(s,T,t,-1);const L=la();clients(T,p=>p.ok?['✓ noté','#1c7a44']:['…','#7a5a2a'])},
  lotrev(T,t,s){const h=bandeau(T,t,{}),[x,w]=zoneMilieu(),v=valeur(s,t),fini=t>=s.sus,n=Math.min(s.L.length-1,Math.floor((t-s.t1)/2.4));ecrit('Le grand lot',x+w/2,h*.2,30*u,CREME,PT,'center','');afficheur(x+w/2,h*.64,h*.5,eurC(v),{roule:t>s.t1&&!fini&&(t-s.t1)%2.4<1.3,col:fini?(s.issue==='trop'?'#ffb4a8':OR):CREME});
    ticket(s,T,t);tableau(T,t,s,'Vos prix pour le lot',null,1);dit(T,1);clients(T,p=>fini&&p.gain?[pts(p.gain),'#1c7a44']:[nb(vsc(p))+' pts'])},
  classement(T,t,s){const h=bandeau(T,t,{manche:false}),L=s.L,n=L.length;ecrit('Le classement',W/2,h*.5,62*u,OR,PT,'center','');const rh=Math.min(64*u,H*.6/Math.max(1,n)),w=Math.min(W*.6,880*u),x=W/2-w/2,y0=H*.25,k=doux(clamp((t-.8)/1.6,0,1));
    panneau(x-16*u,y0-14*u,w+32*u,n*rh+28*u,16*u,.88);L.forEach((o,i)=>{const yy=y0+mix(o.ra,i,k)*rh,z=Math.min(33*u,rh*.52),sc=Math.round(mix(o.a,o.b,k));c.fillStyle=i===0&&k>.9?'rgba(240,192,90,.2)':'rgba(255,255,255,.05)';rond(x,yy+3*u,w,rh-6*u,8*u);c.fill();c.fillStyle=coul(o.p);rond(x,yy+3*u,12*u,rh-6*u,6*u);c.fill();
      ecrit(String(i+1),x+46*u,yy+rh/2+2*u,z,OR,PT,'center','');ecrit(o.p.n,x+84*u,yy+rh/2,z,CREME,PB,'left','700 ');ecrit(nb(sc),x+w-22*u,yy+rh/2+2*u,z*1.05,CREME,PT,'right','');if(o.b>o.a&&k<1)ecrit(pts(o.b-o.a),x+w-170*u,yy+rh/2+2*u,z*.8,VERT,PT,'right','')})},
  fin(T,t,s){const v=G.vainq;if(!v){enseigne(W/2,H*.14,1,T);return}
    /* le vainqueur en haut, puis le gage du dernier ; à droite, les prix de la boutique */
    const k=doux(clamp(t/.6,0,1)),x=W*.04,w=W*.53,y=H*.05-(1-k)*20*u,h=H*.3;c.save();c.globalAlpha=k;panneau(x,y,w,h,18*u,.9,'rgba(240,192,90,.85)');ecrit('LE BAZAR DE MINUIT',x+w/2,y+h*.14,21*u,OR,PB,'center','700 ');
    bloc(v.n,x+w/2,y+h*.47,w*.9,h*.42,104*u,OR,PT,'');bloc((J.size>1?'remporte le grand lot avec ':'Fin de la partie : ')+nb(v.sc)+' points'+(s.rec?'. Nouveau record !':''),x+w/2,y+h*.84,w*.9,h*.2,31*u,CREME,PB,'600 ');c.restore();
    const P=G.palm.slice(0,5),bx=W*.61,bw=W*.35,by=H*.05,ph=Math.min(78*u,(H*.66-62*u)/Math.max(1,P.length));if(P.length){panneau(bx,by,bw,62*u+P.length*ph+8*u,16*u,.9);ecrit('Les prix de la boutique',bx+bw/2,by+34*u,27*u,OR,PB,'center','700 ');P.forEach((q,i)=>{const a=clamp((t-1.5-i*.9)/.5,0,1),yy=by+62*u+i*ph;c.globalAlpha=a;ecrit(q[0],bx+26*u,yy+ph*.29,ph*.39,OR,PT,'left','');const r=lignes(q[1],bw-52*u,ph*.4,24*u,PB,'500 ');ecrit(r.L[0],bx+26*u,yy+ph*.7,r.z,CREME,PB,'left','500 ');c.globalAlpha=1})}
    if(G.gage&&G.dern&&t>3){const a=doux(clamp((t-3)/.6,0,1)),gh=H*.27,gy=H*.385+(1-a)*20*u;c.save();c.globalAlpha=a;c.fillStyle='rgba(246,234,210,.97)';c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=20*u;rond(x,gy,w,gh,16*u);c.fill();c.shadowColor='transparent';
      bloc('Le gage de '+G.dern.n+' : '+G.gage[0],x+w/2,gy+gh*.2,w*.92,gh*.26,34*u,'#a11a12',PT,'');bloc(G.gage[1],x+w/2,gy+gh*.63,w*.9,gh*.58,31*u,ENCRE,PB,'600 ');c.restore()}
    else if(G.record&&!G.gage)ecrit('Record de la boutique : '+G.record.n+', '+nb(G.record.s)+' points',x+w/2,H*.42,26*u,CREME);
    clients(T,p=>[nb(p.sc)+' pts',p===v?'#a16a00':null]);const r=Math.ceil(s.D-t);if(r<=20)ecrit('Nouvelle partie dans '+r+' s, ou touchez « Rejouer »',W/2,H*(MUR?.8:.72),22*u,GRIS)}};
/* une consigne courte, au-dessus des clients */
function pastille(m,T,haut){const z=25*u,pw=Math.min(W*.8,large(m,z,PB,'600 ')+56*u),y=haut?H*.2+34*u:H*(MUR?.795:.7);c.fillStyle='rgba(10,11,12,.82)';rond(W/2-pw/2,y-25*u,pw,50*u,25*u);c.fill();bloc(m,W/2,y,pw-40*u,44*u,z,CREME)}
/* les quatre objets de la manche des étiquettes ; n = jusqu'où les prix sont rendus */
function cartes4(s,T,t,n){const N=4,cw=Math.min(W*.215,H*(MUR?.36:.31)),ch=cw*1.16,gap=(W*.94-N*cw)/(N-1),x0=W*.03,y=H*(MUR?.27:.25);s.O.forEach((o,i)=>{const x=x0+i*(cw+gap);carte(o,x,y,cw,ch,{vif:n===i&&t<s.sus});
    if(n>=i){const a=clamp((t-1-i*2.5)/.45,0,1),tw=cw*.78,th=cw*.26,ey=y-th*.1+(1-rebond(a))*-80*u;c.globalAlpha=clamp(a*2,0,1);etiquette(x+cw/2,ey,tw,th,-.05+i*.03);ecrit(eurC(o.p),tw*.06,2*u,Math.min(th*.56,tw*1.5/Math.max(4,eurC(o.p).length)),ENCRE,PT,'center','');finEtiq();c.globalAlpha=1;
      if(a>=1){const L=la(),b=L.filter(p=>p.eq&&p.eq[i]===s.B[i]).length;ecrit(b+' sur '+L.length+(b>1?' ont trouvé':' a trouvé'),x+cw/2,y+ch+24*u,23*u,b?VERT:GRIS,PB,'center','700 ')}}})}
/* les cinq objets du grand lot */
function cartes5(s,T,t,n){const N=s.L.length,cw=Math.min(W*.176,H*.31),ch=cw*1.22,gap=(W*.95-N*cw)/(N-1),x0=W*.025,y=H*(MUR?.27:.25);s.L.forEach((x,i)=>{const cx=x0+i*(cw+gap);carte(x.o,cx,y,cw,ch,{});
    const tw=cw*.86,th=cw*.25;etiquette(cx+cw/2,y+ch+th*.62,tw,th,(i%2?1:-1)*.02);if(x.vu)ecrit('déjà vu ce soir',tw*.06,1*u,th*.4,'#6a4a1e',PB,'center','700 ');else ecrit(eu(x.o.lo)+' à '+eur(x.o.hi),tw*.06,2*u,Math.min(th*.5,tw*1.5/Math.max(6,(eu(x.o.lo)+' à '+eur(x.o.hi)).length)),ENCRE,PT,'center','');finEtiq()})}
/* le ticket de caisse du grand lot, qui s'imprime ligne à ligne */
function ticket(s,T,t){const N=s.L.length,x=W*.04,w=W*.5,y0=H*.245,lh=Math.min(72*u,H*(MUR?.47:.41)/(N+1.4)),n=clamp(Math.floor((t-s.t1)/2.4),-1,N-1),fini=t>=s.sus,hh=(N+1.5)*lh;c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=24*u;c.shadowOffsetY=8*u;c.fillStyle='#f4efe4';c.beginPath();c.moveTo(x,y0);c.lineTo(x+w,y0);c.lineTo(x+w,y0+hh);for(let i=0;i<=24;i++)c.lineTo(x+w-(i/24)*w,y0+hh+(i%2?8*u:0));c.closePath();c.fill();c.restore();
  ecrit('LE BAZAR DE MINUIT · TICKET DE CAISSE',x+w/2,y0+lh*.34,19*u,'#7a6a58',PB,'center','700 ');
  s.L.forEach((it,i)=>{if(i>n)return;const yy=y0+lh*(.62+i),a=clamp((t-s.t1-i*2.4)/.35,0,1);c.globalAlpha=a;vignette(it.o.id,x+14*u,yy+4*u,lh*.9,lh-8*u);const my=it.vu?0:lh*.14,r=lignes(it.o.n,w*.56,lh*(it.vu?.8:.5),26*u,PB,'600 ');r.L.forEach((l,k)=>ecrit(l,x+lh+26*u,yy+lh/2-my+(k-(r.L.length-1)/2)*r.z*1.12,r.z,'#2a2018',PB,'left'));
    if(!it.vu)ecrit('le produit mystère',x+lh+26*u,yy+lh*.8,Math.min(19*u,lh*.26),'#a11a12',PB,'left','700 ');const pa=clamp((t-s.t1-i*2.4-.25)/.3,0,1);c.globalAlpha=pa;ecrit(eurC(it.o.p),x+w-22*u,yy+lh/2+2*u,Math.min(34*u,lh*.46),'#1a120a',PT,'right','');c.globalAlpha=1;c.strokeStyle='rgba(40,30,20,.18)';c.setLineDash([5*u,5*u]);c.beginPath();c.moveTo(x+16*u,yy+lh);c.lineTo(x+w-16*u,yy+lh);c.stroke();c.setLineDash([])});
  if(fini){const yy=y0+lh*(.62+N);ecrit('TOTAL',x+22*u,yy+lh*.42,30*u,'#1a120a',PB,'left','700 ');ecrit(eurC(s.P),x+w-22*u,yy+lh*.44,Math.min(46*u,lh*.6),'#a11a12',PT,'right','')}}
function confettis(n=220){conf=[...Array(n)].map((_,i)=>({x:Math.random()*W,y:-Math.random()*H*1.1,v:H*rnd(.14,.34),r:Math.random()*6,w:rnd(.7,1.4),c:['#f0c05a','#ff5b47','#2ec4a6','#f6ead2','#a58bff'][i%5]}))}
function dessus(T,dt){if(conf.length){for(const q of conf){q.y+=q.v*dt;q.r+=dt*3;c.save();c.translate(q.x+Math.sin(q.r)*H*.02,q.y);c.rotate(q.r);c.scale(1,Math.cos(q.r*1.7));c.fillStyle=q.c;c.fillRect(-H*.006*q.w,-H*.011*q.w,H*.012*q.w,H*.022*q.w);c.restore()}conf=conf.filter(q=>q.y<H+20)}}
/* au sol, ceux d'en face lisent aussi : un rappel retourné, en bas de l'image */
function rappel(T){if(MUR)return;const d=S.d,o=d.o,x=S.ph==='attente'?(document.body.classList.contains('calme')?'Scannez pour jouer : code '+code:''):(S.ph==='juge'||S.ph==='course')&&o?o.n+' : entre '+eu(o.lo)+' et '+eur(o.hi):S.ph==='baisse'&&o?o.n+' : achetez au bon moment':S.ph==='etiq'?'Rendez son prix à chaque produit':S.ph==='lot'?'Combien pour les cinq produits ? Sans dépasser !':S.ph==='annonce'?MANCHES[S.m].t:S.ph.endsWith('rev')&&now()-S.t0>d.sus&&d.vrai?'Le prix : '+d.vrai:'';if(!x)return;
  const h=H*.075;c.save();c.translate(W/2,H-h/2-6*u);c.rotate(PI);c.fillStyle='rgba(8,9,10,.9)';rond(-W*.42,-h/2,W*.84,h,h*.3);c.fill();bloc(x,0,0,W*.8,h*.9,h*.46,CREME);c.restore()}
function dessine(T,dt){taille();c.clearRect(0,0,W,H);if(!BOUTIQUE.possible()||!BOUTIQUE.etat.pret){const f=c.createLinearGradient(0,0,0,H);f.addColorStop(0,'#1a1410');f.addColorStop(1,'#060505');c.fillStyle=f;c.fillRect(0,0,W,H)}
  const t=T-S.t0;if(['etiq','etiqrev','lot','lotrev','classement','annonce','fin'].includes(S.ph)){c.fillStyle='rgba(6,6,7,'+(S.ph==='annonce'||S.ph==='fin'?.35:.6)*clamp(t/.4,0,1)+')';c.fillRect(0,0,W,H)}
  (VUES[S.ph]||VUES.attente)(T,t,S.d);rappel(T);dessus(T,dt)}

/* ---------- boutons, relais, boucle ---------- */
function boutons(){$('manche').textContent='Manche de départ : '+(REGL.m===4?'le grand lot':REGL.m+1);$('duree').textContent='Partie : '+DUREES[REGL.d][0].toLowerCase()}
$('manche').onclick=()=>regle('m');$('duree').onclick=()=>regle('d');boutons();
$('plein').onclick=()=>{SONS.demarre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').blur()};
addEventListener('pointerdown',()=>SONS.demarre());addEventListener('keydown',()=>SONS.demarre());
$('nouveau').onclick=()=>{code=gen();ls('bz_code',code);location.reload()};
let cal=0;const montre=()=>{document.body.classList.remove('calme');clearTimeout(cal);cal=setTimeout(()=>document.body.classList.add('calme'),3500)};addEventListener('mousemove',montre);montre();
/* touches communes de Geogame : flèche droite = la suite, flèche gauche = la manche précédente */
addEventListener('load',()=>setTimeout(()=>{if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>S.ph!=='attente'||J.size>0,suite,retour,nom:()=>S.ph==='attente'?'Lancer la partie':S.ph==='fin'?'Rejouer':'Passer'});
  else addEventListener('keydown',e=>{if(e.target.closest?.('input,select,textarea'))return;if(e.key==='ArrowRight'){e.preventDefault();suite()}else if(e.key==='ArrowLeft'){e.preventDefault();retour()}})},400));
listeRelais().forEach((r,i)=>brancheRelais(r,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'){if(relaisOk<0)relaisOk=i}else if(e==='coupe'&&relaisOk===i)relaisOk=-1}));
let der=now(),derE=0;function boucle(){const T=now(),dt=Math.min(.1,Math.max(0,T-der));der=T;try{tick(T,dt);dessine(T,dt);BOUTIQUE.dessine(T)}catch(e){if(T-derE>2){derE=T;console.error(e)}}
  if(!window.__pause)requestAnimationFrame(boucle)}
/* l'onglet caché ralentit les images : le jeu continue quand même de compter */
setInterval(()=>{if(document.hidden)tick(now(),.25)},250);
Promise.all([document.fonts.load('40px "Abril Fatface"'),document.fonts.load('600 40px "Barlow Semi Condensed"'),document.fonts.load('700 40px "Barlow Semi Condensed"'),document.fonts.load('500 40px "Barlow Semi Condensed"')]).catch(()=>{}).then(()=>{cacheL.clear();$('charge')?.remove();BOUTIQUE.charge().catch(e=>console.error(e));boucle()});
SONS.boucle('boutique',.42);
window.__ecran={tick,dessine,recoit,get code(){return code},get relaisOk(){return relaisOk},J,S,G,REGL,MANCHES,DUREES,CATALOGUE:CAT,prix,eur,rond1,suite,retour,emission,accueil,etape,va,avance:s=>{decal+=s},now,classes,la,BOUTIQUE,duSoir,rondBas,rondHaut,baisse,valeur,image:(T)=>{const t=T??now();tick(t,.05);dessine(t,.05);BOUTIQUE.dessine(t)}};
}
