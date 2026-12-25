/* L'image cachée : l'écran du jeu, sur la télé ou au mur (au sol : un rappel retourné en bas de l'image).
   Une photo est cachée sur le grand mur d'images et se dévoile peu à peu. Une cagnotte part de 1 000 points et fond pendant ce temps.
   Le premier qui buzze sur son téléphone fige l'image : six réponses apparaissent sur son téléphone, à lui seul. Juste, il empoche la
   cagnotte ; faux, il en perd la moitié et ne peut plus buzzer sur cette photo. Pendant qu'il réfléchit, les autres parient : « Tu y crois ? ».
   Six manches, six façons de dévoiler (cases, gros pixels, zoom arrière, puzzle, lampe torche) et une finale, le sprint, où chacun
   répond pour soi, une seule fois, points doublés. Personne à l'ordinateur : les téléphones lancent, passent et relancent. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,PI=Math.PI,rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0];
const melange=L=>{L=L.slice();for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
let decal=0;const now=()=>performance.now()/1000+decal;
const doux=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},rebond=x=>{x=clamp(x,0,1);const c=1.70158;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const KT='800 ',KB='600 ',POL='px Outfit,"Trebuchet MS",system-ui,sans-serif';
const OR='#ffb020',BLANC='#ffffff',VERT='#3ddc84',ROUGE='#ff4b3e',GRIS='#aab3c8',NUIT='#06080f';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('ic_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('ic_code',code)}

/* ---------- réglages ---------- */
const NMAX=12;
const MANCHES=[
 {t:'Case par case',fx:'cases',a:'#ffb020',r:'La photo se cache derrière 54 cases, qui se retournent une à une.'},
 {t:'Gros pixels',fx:'pixels',a:'#35c8ff',r:'La photo arrive en très gros carrés, de plus en plus fins.'},
 {t:'Zoom arrière',fx:'zoom',a:'#74e05a',r:'On part d’un détail minuscule, puis la caméra recule.'},
 {t:'Puzzle en vrac',fx:'puzzle',a:'#ff6db0',r:'Toutes les pièces sont là, mais mélangées. Elles se rangent peu à peu.'},
 {t:'Lampe torche',fx:'torche',a:'#ffe27a',r:'La photo est dans le noir. Une lampe s’y promène.'},
 {t:'Le sprint',fx:'flou',a:'#ff5a3c',r:'Finale ! La photo sort du flou. Chacun répond pour soi, une seule fois, et les points sont doublés.'}];
const REGLE='Buzze dès que tu sais : plus tôt, plus ça rapporte. Une erreur coûte la moitié de la cagnotte.';
const DUREES=[['Express',2],['Normale',3],['Grand soir',4]];                       // photos par manche
const NIVEAUX=[['Faciles',[1,1,2,1]],['Mélangées',[1,2,1,2,3]],['Corsées',[2,3,2,2,3]]];
const REGL={m:0,d:clamp(+(ls('ic_duree')??1)|0,0,2),n:clamp(+(ls('ic_niveau')??1)|0,0,2)};
const POT0=1000,POT1=100,PARI=50;                 // la cagnotte au début et à la fin d'une photo ; un pari gagné
const D_REV=36,D_SPRINT=30;                       // secondes pour dévoiler toute la photo
const T_GEN=4,T_MAIN=9,T_SUSP=2.8,T_DER=4.5,T_REP=7,T_CLAS=7.5,T_VIC=6.5,T_FIN=75;
const pot=p=>Math.round((POT0-(POT0-POT1)*clamp(p,0,1))/10)*10,demi=v=>Math.round(v/20)*10;

/* ---------- joueurs ---------- */
const J=new Map(),PARTIS=new Map();let relaisOk=-1,complet=false;
const S={ph:'attente',t0:now(),k:1,i:-1,R:[],m:0,d:{}};        // l'étape en cours : ph, numéro k, conducteur R, manche m, données d
const G={dit:null,vainq:null,palm:[],gage:null,dern:null,record:null,departA:0,vide:0};
try{G.record=JSON.parse(ls('ic_record')||'null')}catch(e){}
const tousJ=()=>[...J.values()].sort((a,b)=>a.arr-b.arr),la=()=>tousJ().filter(p=>!p.abs),classes=(L=tousJ())=>L.slice().sort((a,b)=>b.sc-a.sc||a.arr-b.arr);
function neuf(p){Object.assign(p,{sc:0,va:0,jk:1,st:{bon:0,faux:0,haut:0,paris:0,buzz:0,sprint:0}});return p}
const vierge=p=>{p.su=0;p.gain=0;p.pg=0;p.cin=null};
function nouveau(id,n){const p=neuf({id,n,c:0,cd:-1,vu:now(),arr:now(),cl:null,ack:0,pret:false,abs:false,envoye:0,fb:0,ft:'',fx:'',pt:0,ptA:0,eclatT:0,aff:0,yr:-1});vierge(p);return p}
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Joueur';
function couleurLibre(c,id){const prises=new Set(tousJ().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
const plur=(n,m)=>n+' '+m+(n>1?'s':''),pts=n=>(n>0?'+':n<0?'−':'')+Math.abs(n).toLocaleString('fr-FR'),nb=n=>(n<0?'−':'')+Math.abs(n).toLocaleString('fr-FR');
const coul=p=>p.c===9?'#7d8496':COULEURS[p.c][1];
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id)||t!==SUJET+code+'/j/'+m.id)return;const T=now();let p=J.get(m.id);
  if(!p){if(J.size>=NMAX){const v=tousJ().find(q=>q.abs);if(v)part(v);else{complet=true;cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'clap',ti:'La salle est pleine',tx:'Douze joueurs au plus. Tu entreras dès qu’une place se libère.',k:0}),{qos:0});return}}
    p=PARTIS.get(m.id);if(p){PARTIS.delete(m.id);p.abs=false;p.pret=false}else{p=nouveau(m.id,nettoieNom(m.n));if(S.ph!=='attente'){const L=la();p.sc=p.va=L.length?Math.min(0,...L.map(q=>q.sc)):0}}
    p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);p.cd=m.c;J.set(p.id,p);p.eclatT=T;SONS.joue('entree',.5)}
  if(cl)p.cl=cl;p.vu=T;if(p.abs)p.abs=false;
  if(m.c!==p.cd){p.cd=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}if(typeof m.n==='string')p.n=nettoieNom(m.n);
  if(typeof m.t==='number'){p.pt=m.t;p.ptA=T}
  let change=false;if(Array.isArray(m.x))for(const x of m.x.slice(0,24)){if(!Array.isArray(x)||!(x[0]>p.ack))continue;p.ack=x[0];change=true;geste(p,x[1]|0,String(x[2]||''),x[3],T)}
  if(change||T-p.envoye>(S.ph==='photo'?.45:.8))envoie(p)}
function part(p){J.delete(p.id);if(S.ph!=='attente')PARTIS.set(p.id,p);complet=false}

/* ---------- ce que voit un téléphone ---------- */
/* les réponses encore proposées à ce joueur : [numéro, texte] */
const options=(d,p)=>d.o.map((x,i)=>[i,x]).filter(q=>!d.el.includes(q[0])&&!(p.cin&&p.cin.includes(q[0])));
const fige=d=>!!(d.qui||!d.im||d.p>=1);
function envoie(p){if(!p.cl||!p.cl.connected)return;const T=p.envoye=now(),d=S.d,L=classes(),rg=L.indexOf(p)+1,m={ph:'clap',k:S.k,e:+T.toFixed(3),ec:p.pt,eh:+(T-p.ptA).toFixed(3),ack:p.ack,co:p.c,fb:p.fb,ft:p.ft,fx:p.fx,sc:p.sc,rg,nj:J.size,ac:MANCHES[S.m].a};
  const suite=()=>{m.su=1;m.sv=p.su;m.ns=la().filter(q=>q.su).length;m.nl=la().length},rang=rg===1?'1er':rg+'e';
  if(S.ph==='attente'){m.ph='att';m.pr=p.pret?1:0;m.npr=la().filter(q=>q.pret).length;m.np=la().length;m.R=[REGL.m===5?'Finale':'Manche '+(REGL.m+1),DUREES[REGL.d][0],NIVEAUX[REGL.n][0]];m.d=G.departA?+Math.max(0,G.departA-T).toFixed(1):0}
  else if(S.ph==='generique'){m.ti='C’est parti !';m.tx='Tout se passe sur le grand écran. Garde ton téléphone en main.'}
  else if(S.ph==='annonce'){m.ti=MANCHES[S.m].t;m.tx=MANCHES[S.m].r;m.gros=S.m===5?'Finale':'Manche '+(S.m+1);suite()}
  else if(S.ph==='photo'){m.ph='jeu';m.i=d.i+1;m.tot=d.tot;m.x2=d.sp?1:0;m.fa=d.faux;const sp=d.sp,e=sp&&sp.get(p.id);
    m.po=pot(d.p);m.pv=fige(d)?0:+((POT0-POT1)/(sp?D_SPRINT:D_REV)).toFixed(2);
    const main=(pm,t0,rp)=>{m.st='m';m.pm=pm;m.o=options(d,p);m.re=+Math.max(0,t0+T_MAIN-T).toFixed(2);m.D=T_MAIN;m.jk=p.jk&&options(d,p).length>3?1:0;m.rp=rp};
    if(!d.im)m.st='w';
    else if(sp){if(!e)m.st=d.clos?'f':T-d.t1<.6?'w':'e';else if(e.fini){m.st='f';m.pm=e.pot;m.dit=e.rp===null?'':d.o[e.rp]}else main(e.pot,e.T,-1)}
    else if(d.qui===p)main(d.potM,d.tm,d.rp?d.rp.i:-1);
    else if(d.qui){m.st='a';m.qui=d.qui.n;m.pm=d.potM;m.pa=d.par.has(p.id)?d.par.get(p.id):-1;m.seul=la().length<2?1:0;m.hj=d.ex.has(p.id)?1:0}
    else m.st=d.ex.has(p.id)?'x':T-d.t1<.6||T-d.tr<.5?'w':'e'}
  else if(S.ph==='rep'){m.ph='rep';m.br=d.q.r;m.ok=p.gain>0?1:p.gain<0?0:2;m.gain=p.gain;m.pg=p.pg;m.x2=d.sp?1:0;suite()}
  else if(S.ph==='classement'){m.ti=rang+' sur '+J.size;m.tx=L[0]===p?(J.size>1?'Tu mènes la partie.':'Continue comme ça.'):'À '+nb(L[0].sc-p.sc)+' points de '+L[0].n+'.';m.gros=nb(p.sc)+' pts';suite()}
  else if(S.ph==='victoire'){m.ti=G.vainq===p?'Tu as gagné !':'Victoire de '+G.vainq.n;m.tx=G.vainq===p?'L’œil le plus vif de la soirée, c’est toi.':'Bravo ! On applaudit.';m.vib=1}
  else if(S.ph==='fin'){m.ph='fin';m.ti=G.vainq===p?'L’œil de la soirée':rang+' sur '+J.size;m.tx=G.palm.filter(x=>x[2]===p.id).map(x=>x[0]).join(', ');if(G.dern===p&&G.gage)m.gage=G.gage;m.gros=nb(p.sc)+' pts'}
  p.cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify(m),{qos:0})}
const tous=()=>{for(const p of J.values())envoie(p)};
const signale=(p,t,x='')=>{p.fb++;p.ft=t;p.fx=x};
const annonce=(x,col=OR,p=null)=>{G.dit={x,col,t:now(),p}};

/* ---------- les gestes des téléphones : [numéro, étape, quoi, valeur] ---------- */
function geste(p,k,a,b,T){const d=S.d;
  if(a==='P'){if(S.ph==='attente'){p.pret=!!b;SONS.joue('tic',.5);tous()}return}
  if(a==='R'){if(S.ph==='attente')regle(String(b));return}
  if(a==='N'){if(S.ph==='fin'&&T-S.t0>1.5)emission();return}
  if(k!==S.k)return;
  if(a==='S'){if(!p.su){p.su=1;SONS.joue('tic',.35);tous()}}
  else if(a==='B'&&S.ph==='photo')buzze(p,+b||T,T);
  else if(a==='O'&&S.ph==='photo'){const i=b|0;if(!options(d,p).some(q=>q[0]===i))return;
    if(d.sp){const e=d.sp.get(p.id);if(e&&!e.fini){e.rp=i;e.fini=true;e.ok=i===d.b;p.eclatT=T;SONS.joue('pose',.6);tous()}}
    else if(d.qui===p&&!d.rp){d.rp={i,t:T};SONS.joue('pose',.6);SONS.coupe('tension');SONS.joue('roulement',.7);tous()}}
  else if(a==='J'&&S.ph==='photo'&&p.jk&&!p.cin){const e=d.sp&&d.sp.get(p.id);if(!(d.qui===p&&!d.rp||e&&!e.fini))return;const F=melange(options(d,p).map(q=>q[0]).filter(i=>i!==d.b));if(F.length<3)return;
    p.jk=0;p.cin=F.slice(Math.max(1,F.length-3));SONS.joue('joker',.7);if(!d.sp)annonce(p.n+' joue son moitié-moitié',OR,p);envoie(p)}
  else if(a==='Y'&&S.ph==='photo'&&d.qui&&d.qui!==p&&!d.res){if(!d.par.has(p.id))SONS.joue('jeton',.45);d.par.set(p.id,b?1:0);p.eclatT=T;tous()}}
/* le buzzer : le téléphone donne l'heure de son appui, calée sur l'horloge de l'écran ; on attend un instant les appuis en route et le plus tôt gagne */
function buzze(p,t,T){const d=S.d;if(!d.im||S.fini)return;
  if(d.sp){if(d.sp.has(p.id)||d.clos)return;t=clamp(t,Math.max(d.t1+.5,T-1.5),T);d.sp.set(p.id,{t,T,pot:pot(d.p-(T-t)/D_SPRINT),rp:null,fini:false,ok:false});p.st.buzz++;p.eclatT=T;SONS.buzzer(p.c);signale(p,'main');tous();return}
  if(d.ex.has(p.id)||d.qui)return;t=clamp(t,Math.max(d.t1+.5,d.tr+.3,T-1.5),T);if(d.C.some(c=>c.p===p))return;d.C.push({p,t});if(!d.ta)d.ta=T+.32}

/* ---------- le conducteur ---------- */
let vus=[];try{vus=JSON.parse(ls('ic_vus')||'[]')}catch(e){}
/* n photos : jamais deux fois la même dans la soirée tant qu'il en reste, les niveaux voulus, et des rayons qui tournent */
function pioche(n,niv,deja=[]){const R=[],ray=[];for(let i=0;i<n;i++){const di=niv[i%niv.length],libre=q=>!R.includes(q)&&!deja.includes(q);
    const C=[q=>q.n===di&&!vus.includes(q.f)&&!ray.includes(q.c),q=>q.n===di&&!vus.includes(q.f),q=>!vus.includes(q.f)&&!ray.includes(q.c),q=>!vus.includes(q.f),q=>q.n===di,()=>true];
    let q;for(const f of C){const L=PHOTOS.filter(x=>libre(x)&&f(x));if(L.length){q=L.every(x=>vus.includes(x.f))?L.sort((a,b)=>vus.indexOf(a.f)-vus.indexOf(b.f))[0]:hasard(L);break}}
    R.push(q);ray.push(q.c==='musique'?'objet':q.c);if(ray.length>2)ray.shift();vus=vus.filter(v=>v!==q.f);vus.push(q.f)}
  vus=vus.slice(-(PHOTOS.length-30));ls('ic_vus',JSON.stringify(vus));return R}
const images=new Map();
function charge(q){let e=images.get(q.f);if(e)return e;e={im:null,pret:false};const im=new Image();im.onload=()=>{e.im=im;e.pret=true};im.onerror=()=>{e.rate=true};im.src='photos/'+q.f+'.webp';images.set(q.f,e);if(images.size>10)images.delete(images.keys().next().value);return e}
function emission(){const n=DUREES[REGL.d][1],nv=NIVEAUX[REGL.n][1],R=[{ph:'generique',m:REGL.m}],Q=pioche(n*(6-REGL.m),nv);let k=0;
  for(let m=REGL.m;m<6;m++){R.push({ph:'annonce',m});for(let i=0;i<n;i++)R.push({ph:'photo',m,q:Q[k++],i,tot:n});if(m<5)R.push({ph:'classement',m})}
  R.push({ph:'victoire',m:5},{ph:'fin',m:5});S.R=R;PARTIS.clear();for(const p of J.values()){neuf(p);vierge(p);p.pret=false;p.aff=0}
  G.vainq=null;G.gage=null;G.dern=null;G.palm=[];G.dit=null;G.departA=0;charge(Q[0]);va(0)}
function etape(s){S.ph=s.ph;S.d=s;S.m=s.m??S.m;S.t0=now();S.k++;S.fini=S.saute=false;for(const p of J.values())p.su=0;ENTRE[s.ph](s);tous()}
function va(i){S.i=i;if(i>=S.R.length)return accueil();etape(S.R[i])}
const suivant=()=>va(S.i+1);
function gagne(p,n){p.gain+=n;p.sc+=n}
const ENTRE={
  generique(){SONS.boucle(null);SONS.joue('generique',.9)},
  annonce(s){s.D=GEOGAME.annonce(MANCHES[s.m].r+(s===S.R.find(x=>x.ph==='annonce')?' '+REGLE:''))+1.2;SONS.boucle(null);SONS.joue('annonce',.85);const n=S.R[S.i+1];if(n&&n.q)charge(n.q)},
  photo(s){for(const p of J.values())vierge(p);const L=leurres(s.q.r),o=melange([s.q.r,...L]);
    Object.assign(s,{o,b:o.indexOf(s.q.r),el:[],faux:[],p:0,im:null,t1:0,tr:-9,C:[],ta:0,qui:null,rp:null,tm:0,potM:0,par:new Map(),ex:new Set(),gag:null,v:0,fin:0,res:null,sp:s.m===5?new Map():null,clos:false,fx:null});
    s.e=charge(s.q);const n=S.R[S.i+1];if(n&&n.q)charge(n.q);SONS.boucle(s.m===5?'sprint':'suspense',.5)},
  rep(s){SONS.boucle(null);const g=s.sp?[...s.sp.values()].some(e=>e.ok):!!s.gag;SONS.joue(g?'bon':'perdu',.9);s.D=T_REP+(s.sp?1.5:0);s.pF=s.p;
    const B=la().filter(p=>p.gain>0).sort((a,b)=>b.gain-a.gain);s.mot=!B.length?hasard(['Personne n’a trouvé.','Celle-là, elle était bien cachée.','Raté pour tout le monde.']):s.sp?(B.length===1?'Une seule bonne réponse : '+B[0].n+' !':B.length+' bonnes réponses !'):s.v>=700?hasard(['À '+nb(s.v)+' points, quel œil !','Trouvé presque à l’aveugle !']):s.v<=200?'Trouvé de justesse.':hasard(['Bien vu !','Bonne réponse !','C’est ça !'])},
  classement(){SONS.boucle('classement',.5);const L=classes();S.d.L=L.map(p=>({p,a:p.va,b:p.sc}));const A=L.slice().sort((x,y)=>y.va-x.va||x.arr-y.arr);S.d.L.forEach(o=>o.ra=A.indexOf(o.p));for(const p of L)p.va=p.sc;S.d.D=T_CLAS},
  victoire(s){s.D=T_VIC;SONS.boucle(null);SONS.joue('victoire',1);const v=G.vainq=classes(la())[0]||classes()[0];confettis();if(v&&(!G.record||v.sc>G.record.s)){s.rec=!!G.record;G.record={n:v.n,s:v.sc};ls('ic_record',JSON.stringify(G.record))}},
  fin(s){s.D=T_FIN;SONS.boucle('fin',.5);palmares()}};
/* qui sort du lot ce soir, et le gage du dernier */
function palmares(){const L=la(),P=[],top=(t,f,x,min=1)=>{const M=L.filter(p=>f(p)>=min).sort((a,b)=>f(b)-f(a))[0];if(M)P.push([t,x(M),M.id])};
  top('Œil de lynx',p=>p.st.bon,p=>p.n+', '+plur(p.st.bon,'photo')+' '+(p.st.bon>1?'trouvées':'trouvée'),2);
  top('Flair d’or',p=>p.st.haut,p=>p.n+', une photo trouvée à '+nb(p.st.haut)+' points',600);
  top('Gâchette facile',p=>p.st.faux,p=>p.n+', '+plur(p.st.faux,'erreur')+' au buzzer',2);
  top('Fin parieur',p=>p.st.paris,p=>p.n+', '+plur(p.st.paris,'pari')+' '+(p.st.paris>1?'gagnés':'gagné'),2);
  top('Roi du sprint',p=>p.st.sprint,p=>p.n+', '+nb(p.st.sprint)+' points en finale',200);
  G.palm=P;const C=classes(L);G.dern=C.length>1?C[C.length-1]:null;if(G.dern){let g=hasard(GAGES);for(let i=0;i<6&&g[0]===G.gageA;i++)g=hasard(GAGES);G.gageA=g[0];G.gage=g}}
function accueil(){S.ph='attente';S.t0=now();S.k++;S.i=-1;S.R=[];S.m=0;S.d={};G.vainq=null;G.departA=0;PARTIS.clear();for(const p of J.values()){neuf(p);vierge(p);p.pret=false;p.aff=0}SONS.boucle('salle',.4);tous()}
function regle(q){if(q==='m')REGL.m=(REGL.m+1)%6;else if(q==='d'){REGL.d=(REGL.d+1)%3;ls('ic_duree',REGL.d)}else if(q==='n'){REGL.n=(REGL.n+1)%3;ls('ic_niveau',REGL.n)}boutons();SONS.joue('tic',.4);tous()}
/* les commandes : la suite (flèche droite) et la manche précédente (flèche gauche) */
function suite(){if(S.ph==='attente'){if(J.size)emission();return}if(S.ph==='fin')return emission();if(S.ph==='photo')return finPhoto();S.saute=true}
function retour(){if(S.ph==='attente'||!S.R.length)return;const tot=now()-S.t0<3&&S.ph==='annonce';let i=S.i;while(i>0&&S.R[i].ph!=='annonce')i--;if(tot&&i>1){let j=i-1;while(j>0&&S.R[j].ph!=='annonce')j--;i=j}
  if(!i&&S.R[1])i=1;
  /* refaire une manche : de nouvelles photos */
  const m=S.R[i].m,A=S.R.filter(s=>s.ph==='photo'&&s.m===m),Q=pioche(A.length,NIVEAUX[REGL.n][1],S.R.filter(s=>s.q&&s.m!==m).map(s=>s.q));A.forEach((s,k)=>{for(const x in s)if(!['ph','m','i','tot'].includes(x))delete s[x];s.q=Q[k]});charge(Q[0]);va(i)}

/* ---------- la photo en cours ---------- */
/* la fin d'une photo : en finale, tout le monde est payé d'un coup */
function finPhoto(){const d=S.d;if(S.ph!=='photo'||S.fini)return;S.fini=true;
  if(d.sp){d.clos=true;for(const[id,e]of d.sp){const p=J.get(id);if(!p)continue;e.fini=true;if(e.ok){gagne(p,e.pot*2);p.st.bon++;p.st.haut=Math.max(p.st.haut,e.pot);p.st.sprint+=e.pot*2}else{gagne(p,-e.pot);p.st.faux++}}}
  etape({...d,ph:'rep'})}
function paris(d,ok){for(const[id,v]of d.par){const q=J.get(id);if(q&&!!v===ok){q.sc+=PARI;q.pg+=PARI;q.st.paris++;signale(q,'pari')}}}
function tickPhoto(T,dt,L){const d=S.d;if(!d.im){if(d.e.pret){d.im=d.e.im;d.t1=T;FX.prepare(d);tous()}else if(d.e.rate&&T-S.t0>4){annonce('Photo introuvable : on passe à la suivante',ROUGE);suivant()}return}
  if(!d.ouv&&!d.qui&&T-d.t1>=.6&&T-d.tr>=.5){d.ouv=1;tous()}
  if(d.sp){d.p=Math.min(1,d.p+dt/D_SPRINT);if(d.p>=1&&!d.fin){d.fin=T;tous()}
    for(const[id,e]of d.sp)if(!e.fini&&(T-e.T>T_MAIN+.4||!J.has(id))){e.fini=true;const p=J.get(id);if(p)envoie(p)}
    const tout=L.length&&L.every(p=>{const e=d.sp.get(p.id);return e&&e.fini});if(tout&&!d.ft)d.ft=T;
    if(d.ft&&T-d.ft>.9||d.fin&&T-d.fin>T_DER&&[...d.sp.values()].every(e=>e.fini))finPhoto();return}
  if(d.qui){const p=d.qui;
    if(d.rp&&T-d.rp.t>.9&&T-d.tm>T_SUSP||!d.rp&&T-d.tm>T_MAIN+.4||!J.has(p.id)){const ok=!!d.rp&&d.rp.i===d.b;d.res={ok,t:T};paris(d,ok);SONS.coupe('tension');SONS.coupe('roulement');
      if(ok){gagne(p,d.potM);p.st.bon++;p.st.haut=Math.max(p.st.haut,d.potM);d.gag=p;d.v=d.potM;return finPhoto()}
      const perte=demi(d.potM);gagne(p,-perte);p.st.faux++;d.ex.add(p.id);const dit=d.rp?d.o[d.rp.i]:'';if(d.rp){d.el.push(d.rp.i);d.faux.push(dit)}
      signale(p,'faux',String(perte));annonce(dit?'Raté ! Ce n’est pas « '+dit+' ». '+pts(-perte)+' pour '+p.n:p.n+' n’a pas répondu à temps : '+pts(-perte),ROUGE,p);SONS.joue('faux',.9);
      d.qui=null;d.rp=null;d.res=null;d.C=[];d.ta=0;d.tr=T;d.ouv=0;d.par=new Map();SONS.boucle('suspense',.5);tous();
      if(L.length&&L.every(q=>d.ex.has(q.id)))d.tous=T}return}
  if(d.tous){if(T-d.tous>1.6)finPhoto();return}
  if(d.ta&&T>=d.ta){const c=d.C.sort((a,b)=>a.t-b.t)[0];d.C=[];d.ta=0;if(J.has(c.p.id)&&!d.ex.has(c.p.id)){d.qui=c.p;d.tm=T;d.potM=pot(d.p-(d.p<1?(T-c.t)/D_REV:0));d.par=new Map();c.p.st.buzz++;c.p.eclatT=T;SONS.boucle(null);SONS.buzzer(c.p.c);SONS.joue('tension',.6);signale(c.p,'main');tous()}return}
  if(d.p<1){d.p=Math.min(1,d.p+dt/D_REV);if(d.p>=1){d.fin=T;annonce('Dernière chance : la photo est entière !',OR);tous()}}
  else if(!d.ta&&T-d.fin>T_DER)finPhoto()}

/* ---------- à chaque image ---------- */
let bip=0;
function tick(T,dt){const L=la(),n=L.length,t=T-S.t0,d=S.d;
  for(const p of tousJ()){const a=T-p.vu>(S.ph==='attente'?9:12);if(a&&!p.abs)p.abs=true;if(T-p.vu>(S.ph==='attente'?14:150))part(p)}
  if(S.ph==='attente'){const pr=L.filter(p=>p.pret).length;if(n&&pr===n&&!G.departA)G.departA=T+2.2;else if(n>2&&pr>n/2&&pr<n&&!G.departA)G.departA=T+12;else if(G.departA&&(pr<=n/2||!n))G.departA=0;else if(G.departA&&pr===n)G.departA=Math.min(G.departA,T+2.2);if(G.departA&&T>=G.departA)emission();return}
  /* plus personne : retour à l'accueil */
  if(!n){G.vide+=dt;if(G.vide>25){G.vide=0;return accueil()}}else G.vide=0;
  const passe=n>0&&L.every(p=>p.su)||S.saute;
  switch(S.ph){
  case'generique':if(t>T_GEN||passe)suivant();break;
  case'annonce':if(t>d.D||passe&&t>.6)suivant();break;
  case'photo':tickPhoto(T,dt,L);break;
  case'rep':if(t>d.D||passe&&t>1.2)suivant();break;
  case'classement':if(t>d.D||passe&&t>1)suivant();break;
  case'victoire':if(t>d.D||S.saute&&t>1)suivant();break;
  case'fin':if(t>d.D)accueil();break}}

/* ---------- le mur d'images : les six façons de dévoiler ---------- */
const PW=960,PH=640,toile=(w,h)=>{const k=document.createElement('canvas');k.width=w;k.height=h;return k};
const mur=toile(PW,PH),w=mur.getContext('2d'),tA=toile(PW,PH),xA=tA.getContext('2d'),tB=toile(PW,PH),xB=tB.getContext('2d'),tP=toile(240,160),xP=tP.getContext('2d'),tQ=toile(960,640),xQ=tQ.getContext('2d');
const NC=9,NL=6,CT=PW/NC;         // la grille des cases et du puzzle
/* les réductions successives d'une photo : pour de gros pixels propres et un flou sans calcul */
function reductions(im){const L=[im];let a=PW,b=PH;while(a>15){a>>=1;b>>=1;const k=toile(a,b),x=k.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(L[L.length-1],0,0,a,b);L.push(k)}return L}
function petite(M,n){const h=Math.max(2,Math.round(n/1.5));let i=0;while(i<M.length-1&&M[i+1].width>=n*2)i++;xP.imageSmoothingEnabled=true;xP.clearRect(0,0,240,160);xP.drawImage(M[i],0,0,n,h);return h}
function pixels(x,M,n,W=PW,H=PH){if(n>=240){x.drawImage(M[0],0,0,W,H);return}const h=petite(M,n);x.imageSmoothingEnabled=false;x.drawImage(tP,0,0,n,h,0,0,W,H);x.imageSmoothingEnabled=true}
function flou(x,M,n){if(n>=240){x.drawImage(M[n>=600?0:1],0,0,PW,PH);return}const h=petite(M,n),k=Math.min(4,Math.floor(240/n)),a=n*k,b=h*k;xQ.imageSmoothingEnabled=true;xQ.imageSmoothingQuality='high';xQ.drawImage(tP,0,0,n,h,0,0,a,b);x.imageSmoothingEnabled=true;x.imageSmoothingQuality='high';x.drawImage(tQ,0,0,a,b,0,0,PW,PH)}
let couv=null,couvA='';
function couverture(a){if(couv&&couvA===a)return couv;couvA=a;couv=couv||toile(PW,PH);const x=couv.getContext('2d');x.clearRect(0,0,PW,PH);
  for(let j=0;j<NL;j++)for(let i=0;i<NC;i++){const X=i*CT,Y=j*CT,g=x.createLinearGradient(X,Y,X+CT,Y+CT);g.addColorStop(0,'#1d2540');g.addColorStop(.5,'#121830');g.addColorStop(1,'#0a0e20');x.fillStyle=g;x.fillRect(X,Y,CT,CT);
    x.strokeStyle='rgba(255,255,255,.10)';x.lineWidth=2;x.strokeRect(X+3,Y+3,CT-6,CT-6);x.strokeStyle='rgba(0,0,0,.6)';x.lineWidth=2;x.strokeRect(X+1,Y+1,CT-2,CT-2);
    x.font=KT+46+POL;x.textAlign='center';x.textBaseline='middle';x.fillStyle=alpha(a,.82);x.fillText(String(j*NC+i+1),X+CT/2,Y+CT/2+3)}
  return couv}
const FX={
  prepare(s){const z=s.q.z,cx=(z[0]+z[2])/2,cy=(z[1]+z[3])/2,f=s.fx={M:reductions(s.im),cx,cy,t:MANCHES[s.m].fx};
    if(f.t==='cases'){const O=[...Array(NC*NL)].map((_,i)=>{const x=(i%NC+.5)/NC,y=(Math.floor(i/NC)+.5)/NL;return[i,Math.hypot((x-cx)*1.5,y-cy)+Math.random()*.2]}).sort((a,b)=>b[1]-a[1]);f.rang=[];O.forEach((o,k)=>f.rang[o[0]]=k);f.tr=new Float64Array(NC*NL)}
    else if(f.t==='pixels'){f.N=[5,7,10,14,20,28,40,60,90,140];f.i=-1}
    else if(f.t==='zoom'){f.dx=clamp(mix(z[0],z[2],rnd(.3,.7)),.08,.92);f.dy=clamp(mix(z[1],z[3],rnd(.3,.7)),.08,.92)}
    else if(f.t==='puzzle'){const n=NC*NL;let P;do{P=melange([...Array(n).keys()])}while(P.some((v,i)=>v===i));f.perm=P.slice();f.E=[];const Q=P.slice();for(const i of melange([...Array(n).keys()])){if(Q[i]===i)continue;const j=Q.indexOf(i);f.E.push([i,j]);[Q[i],Q[j]]=[Q[j],Q[i]]}f.fait=0;f.anim=null}
    else if(f.t==='torche'){f.th=rnd(0,TAU);f.sens=Math.random()<.5?1:-1;f.tr=toile(240,160);f.vu=-1}},
  /* où est la lampe quand la photo est dévoilée à p */
  lampe(f,p){const a=f.th+f.sens*p*TAU*3.1,k=mix(.47,.07,Math.pow(p,.8)),x=clamp(f.cx+Math.cos(a)*k*1.05+Math.sin(p*31)*.03,.06,.94),y=clamp(f.cy+Math.sin(a)*k+Math.cos(p*23)*.03,.08,.92),r=mix(.095,.15,p)+doux((p-.86)/.14)*1.2;return[x*PW,y*PH,r*PW]},
  rend(s,T){const f=s.fx,im=s.im,p=s.p;if(!f)return;w.setTransform(1,0,0,1,0,0);w.globalAlpha=1;w.globalCompositeOperation='source-over';
    if(f.t==='cases'){const C=couverture(MANCHES[s.m].a),n=Math.floor(p*NC*NL/.97+1e-6);w.fillStyle='#03040a';w.fillRect(0,0,PW,PH);
      for(let i=0;i<NC*NL;i++){if(f.rang[i]<n&&!f.tr[i]){f.tr[i]=T;SONS.joue('case',.35)}const k=f.tr[i]?clamp((T-f.tr[i])/.5,0,1):0,X=(i%NC)*CT,Y=Math.floor(i/NC)*CT,e=k<.5?1-2*k:2*k-1,l=CT*e;w.drawImage(k<.5?C:im,X,Y,CT,CT,X+(CT-l)/2,Y,l,CT);
        if(k>0&&k<1){w.fillStyle='rgba(255,255,255,'+(.35*(1-Math.abs(k-.5)*2))+')';w.fillRect(X+(CT-l)/2,Y,l,CT)}}}
    else if(f.t==='pixels'){const i=Math.min(f.N.length,Math.floor(p*(f.N.length+.35)));if(i!==f.i){if(f.i>=0)SONS.joue('pixel',.5);f.i=i;f.tc=T}pixels(w,f.M,i>=f.N.length?999:f.N[i]);const e=1-clamp((T-f.tc)/.25,0,1);if(e>0){w.fillStyle='rgba(255,255,255,'+.16*e+')';w.fillRect(0,0,PW,PH)}}
    else if(f.t==='zoom'){const z=f.z=Math.exp(Math.log(13)*Math.pow(1-p,1.1)),ww=PW/z,hh=PH/z,k=doux(p),x=clamp(mix(f.dx,.5,k)*PW-ww/2,0,PW-ww),y=clamp(mix(f.dy,.5,k)*PH-hh/2,0,PH-hh);w.imageSmoothingEnabled=true;w.imageSmoothingQuality='high';w.drawImage(im,x,y,ww,hh,0,0,PW,PH)}
    else if(f.t==='puzzle'){const n=f.E.length,cible=Math.min(n,Math.floor(p*n/.96+1e-6));
      for(let g=0;g<6;g++){if(f.anim&&T-f.anim.t0>=f.anim.d){const[a,b]=f.anim.e;[f.perm[a],f.perm[b]]=[f.perm[b],f.perm[a]];f.fait++;f.anim=null}if(!f.anim&&f.fait<cible){f.anim={e:f.E[f.fait],t0:T,d:cible-f.fait>2?.1:.42};SONS.joue('glisse',.3)}else break}
      const piece=(v,X,Y,gd)=>{w.drawImage(im,(v%NC)*CT,Math.floor(v/NC)*CT,CT,CT,X,Y,CT*gd,CT*gd)},ou=i=>[(i%NC)*CT,Math.floor(i/NC)*CT];w.fillStyle='#03040a';w.fillRect(0,0,PW,PH);
      const A=f.anim?f.anim.e:[];for(let i=0;i<NC*NL;i++){if(A.includes(i))continue;const[X,Y]=ou(i);piece(f.perm[i],X,Y,1);if(f.perm[i]!==i){w.strokeStyle='rgba(0,0,0,.55)';w.lineWidth=2;w.strokeRect(X+1,Y+1,CT-2,CT-2)}}
      if(f.anim){const k=doux((T-f.anim.t0)/f.anim.d),[a,b]=A,pa=ou(a),pb=ou(b),h=1+.12*Math.sin(k*PI);w.save();w.shadowColor='rgba(0,0,0,.7)';w.shadowBlur=18;for(const[i,de,vers]of[[b,pb,pa],[a,pa,pb]]){const X=mix(de[0],vers[0],k)-CT*(h-1)/2,Y=mix(de[1],vers[1],k)-CT*(h-1)/2;piece(f.perm[i],X,Y,h)}w.restore()}}
    else if(f.t==='torche'){const[x,y,r]=FX.lampe(f,p),t=f.tr.getContext('2d');
      /* la traînée : là où la lampe est passée, la photo reste un peu visible */
      if(p>f.vu){const pas=Math.max(1,Math.ceil((p-Math.max(0,f.vu))/.004));for(let i=1;i<=pas;i++){const[a,b,c]=FX.lampe(f,mix(Math.max(0,f.vu),p,i/pas)),g=t.createRadialGradient(a/4,b/4,0,a/4,b/4,c/4*.85);g.addColorStop(0,'rgba(255,255,255,.4)');g.addColorStop(.6,'rgba(255,255,255,.2)');g.addColorStop(1,'rgba(255,255,255,0)');t.fillStyle=g;t.fillRect(0,0,240,160)}f.vu=p}
      xA.globalCompositeOperation='source-over';xA.drawImage(im,0,0);xA.globalCompositeOperation='destination-in';xA.drawImage(f.tr,0,0,PW,PH);
      xB.globalCompositeOperation='source-over';xB.drawImage(im,0,0);xB.globalCompositeOperation='destination-in';const g=xB.createRadialGradient(x,y,r*.25,x,y,r);g.addColorStop(0,'#fff');g.addColorStop(.72,'rgba(255,255,255,.85)');g.addColorStop(1,'rgba(255,255,255,0)');xB.fillStyle=g;xB.fillRect(0,0,PW,PH);
      w.fillStyle='#020308';w.fillRect(0,0,PW,PH);w.globalAlpha=mix(.16,.5,doux((p-.8)/.2));w.drawImage(tA,0,0);w.globalAlpha=1;w.drawImage(tB,0,0)}
    else{const n=Math.round(5*Math.pow(190,Math.pow(p,.92)));flou(w,f.M,n)}}};
/* les murs sans photo : un fond qui respire aux couleurs de la manche, et à l'accueil une mosaïque de très gros pixels */
const decor=[];let decorT=0;
function murFond(T,a,v=1){const g=w.createLinearGradient(0,0,PW,PH);g.addColorStop(0,fonce(a,.16));g.addColorStop(.5,'#070912');g.addColorStop(1,fonce(a,.24));w.setTransform(1,0,0,1,0,0);w.globalAlpha=1;w.fillStyle=g;w.fillRect(0,0,PW,PH);w.globalCompositeOperation='lighter';
  for(let i=0;i<5;i++){const x=PW*(.5+.42*Math.sin(T*.11*(1+i*.3)+i*2.1)),y=PH*(.5+.4*Math.cos(T*.09*(1+i*.2)+i*1.3)),r=PH*(.5+.12*i),q=w.createRadialGradient(x,y,0,x,y,r);q.addColorStop(0,alpha(a,.20*v));q.addColorStop(1,alpha(a,0));w.fillStyle=q;w.fillRect(0,0,PW,PH)}
  w.globalCompositeOperation='source-over'}
function murAccueil(T){if(!decor.length&&!decorT){decorT=1;for(const q of melange(PHOTOS).slice(0,4)){const im=new Image();im.onload=()=>decor.push(reductions(im));im.src='photos/'+q.f+'.webp'}}
  if(!decor.length)return murFond(T,'#ffb020');const D=7,i=Math.floor(T/D),k=doux((T%D)/1.6),n=9+Math.round(3*Math.sin(T*.35));w.setTransform(1,0,0,1,0,0);w.globalAlpha=1;pixels(w,decor[i%decor.length],n);if(k<1&&decor.length>1){w.globalAlpha=1-k;pixels(w,decor[(i+decor.length-1)%decor.length],n);w.globalAlpha=1}
  w.fillStyle='rgba(4,6,14,.62)';w.fillRect(0,0,PW,PH)}

/* ---------- dessin ---------- */
const cv=$('scene'),c=cv.getContext('2d');let W=1,H=1,K=1,OX=0,OY=0;
function taille(){const k=Math.min(2,devicePixelRatio||1,2560/innerWidth);cv.width=Math.round(innerWidth*Math.max(1,k));cv.height=Math.round(innerHeight*Math.max(1,k));W=cv.width;H=cv.height;K=Math.min(W/1600,H/900);OX=(W-1600*K)/2;OY=(H-900*K)/2}
taille();addEventListener('resize',taille);
function ecrit(x,X,Y,z,col=BLANC,maxi=0,st=KB,al='center'){c.font=st+z+POL;if(maxi){const l=c.measureText(x).width;if(l>maxi){z*=maxi/l;c.font=st+z+POL}}c.textAlign=al;c.textBaseline='alphabetic';c.fillStyle=col;c.fillText(x,X,Y+z*.35);return z}
/* un texte sur plusieurs lignes, à la plus grande taille qui tient dans la boîte */
const cacheP=new Map();
function lignes(x,l,h,z,st,il=1.16){const k=x+'|'+l+'|'+h+'|'+z+'|'+st;let r=cacheP.get(k);if(r)return r;const M=x.split(' ');let zz=z,L;
  const pose=larg=>{const R=[];let q='';for(const m of M){const e=q?q+' '+m:m;if(q&&c.measureText(e).width>larg&&!/^[?!:;»]$/.test(m)){R.push(q);q=m}else q=e}R.push(q);return R};
  for(;;){c.font=st+zz+POL;L=pose(l);if(L.length*zz*il<=h&&L.every(q=>c.measureText(q).width<=l*1.01)||zz<8)break;zz*=.95}
  /* des lignes de longueurs voisines : on resserre la largeur tant que le nombre de lignes ne change pas */
  if(L.length>1&&L.length<6){let a=l*.3,b=l;for(let i=0;i<9;i++){const m=(a+b)/2;if(pose(m).length<=L.length)b=m;else a=m}const R=pose(b+1);if(R.length===L.length&&R.every(q=>c.measureText(q).width<=l*1.01))L=R}
  r={L,z:zz};if(cacheP.size>300)cacheP.clear();cacheP.set(k,r);return r}
function para(x,X,Y,l,h,z,col=BLANC,st=KB,al='center',il=1.16){const r=lignes(x,l,h,z,st,il);r.L.forEach((q,i)=>ecrit(q,X,Y+(i-(r.L.length-1)/2)*r.z*il,r.z,col,0,st,al));return r}
const rond=(x,y,l,h,r)=>{c.beginPath();c.roundRect(x,y,l,h,Math.min(r,l/2,h/2))};
function alpha(h,a){const n=parseInt(h.slice(1),16);return'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'}
function fonce(h,k){const n=parseInt(h.slice(1),16);return'rgb('+[n>>16,n>>8&255,n&255].map(v=>Math.round(v*k)).join()+')'}
const entree=(t,d=0,v=.45)=>rebond((t-d)/v);
function plaque(x,y,l,h,r,f,bord,ep=2){const v=c.createLinearGradient(0,y,0,y+h);v.addColorStop(0,f[0]);v.addColorStop(1,f[1]);rond(x,y,l,h,r);c.fillStyle=v;c.fill();if(bord){c.lineWidth=ep;c.strokeStyle=bord;c.stroke()}}
function avatar(p,x,y,r,o={}){const col=coul(p),e=clamp(1-(now()-p.eclatT)*2.2,0,1),R=r*(1+.16*e);c.save();if(o.gris||p.abs)c.globalAlpha*=.4;c.beginPath();c.arc(x,y,R,0,TAU);c.fillStyle=col;c.fill();const ri=R*.86,d=c.createRadialGradient(x-ri*.3,y-ri*.4,ri*.1,x,y,ri);d.addColorStop(0,fonce(COULEURS[p.c][1],.82));d.addColorStop(1,fonce(COULEURS[p.c][1],.4));c.beginPath();c.arc(x,y,ri,0,TAU);c.fillStyle=d;c.fill();ecrit(p.n[0].toUpperCase(),x,y+R*.03,R*1.1,BLANC,0,KT);
  if(e>0){c.lineWidth=R*.1;c.strokeStyle='rgba(255,255,255,'+e+')';c.beginPath();c.arc(x,y,R*(1.05+.5*(1-e)),0,TAU);c.stroke()}c.restore()}
/* une coche ou une croix, tracées : la police n'a pas ces signes */
function signe(ok,x,y,r,col){c.save();c.strokeStyle=col;c.lineWidth=r*.34;c.lineCap=c.lineJoin='round';c.beginPath();if(ok){c.moveTo(x-r*.6,y);c.lineTo(x-r*.15,y+r*.5);c.lineTo(x+r*.65,y-r*.5)}else{c.moveTo(x-r*.5,y-r*.5);c.lineTo(x+r*.5,y+r*.5);c.moveTo(x+r*.5,y-r*.5);c.lineTo(x-r*.5,y+r*.5)}c.stroke();c.restore()}

/* le plateau : un mur d'images géant dans une salle sombre, sa lueur sur les murs et son reflet sur le sol laqué */
const MX=40,MY=100,MW=1050,MH=700,PX=1118,PL=442;
const tL=toile(48,32),xL=tL.getContext('2d'),tM=toile(12,8),xM=tM.getContext('2d'),tR=toile(264,40),xR=tR.getContext('2d'),halo=toile(48,32);
{const x=halo.getContext('2d');x.translate(24,16);x.scale(1,16/24);const g=x.createRadialGradient(0,0,5,0,0,24);g.addColorStop(0,'#000');g.addColorStop(.55,'rgba(0,0,0,.55)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(-24,-24,48,48)}
function salle(T){const a=MANCHES[S.m].a;c.setTransform(1,0,0,1,0,0);const f=c.createLinearGradient(0,0,0,H);f.addColorStop(0,'#04050b');f.addColorStop(.55,'#0a0d19');f.addColorStop(1,'#030409');c.fillStyle=f;c.fillRect(0,0,W,H);
  c.setTransform(K,0,0,K,OX,OY);
  /* la lueur du mur : l'image réduite à quelques points, étalée très large */
  xM.drawImage(mur,0,0,12,8);xL.globalCompositeOperation='source-over';xL.clearRect(0,0,48,32);xL.imageSmoothingEnabled=true;xL.imageSmoothingQuality='high';xL.drawImage(tM,8,5.5,32,21);xL.globalCompositeOperation='destination-in';xL.drawImage(halo,0,0);
  c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.36;c.imageSmoothingQuality='high';c.drawImage(tL,MX+MW/2-MW*.75,MY+MH/2-MH*.8,MW*1.5,MH*1.6);c.restore();
  /* le haut reste sombre : le texte principal s'y lit quelle que soit la photo */
  const o=c.createLinearGradient(0,0,0,100);o.addColorStop(0,'rgba(3,4,10,.8)');o.addColorStop(1,'rgba(3,4,10,0)');c.fillStyle=o;c.fillRect(-400,-200,2400,300);
  /* deux projecteurs de la couleur de la manche */
  c.save();c.globalCompositeOperation='lighter';for(const x of[-80,1680]){const g=c.createRadialGradient(x,-60,0,x,-60,760);g.addColorStop(0,alpha(a,.20));g.addColorStop(1,alpha(a,0));c.fillStyle=g;c.fillRect(-400,-200,2400,1300)}c.restore();
  /* le reflet sur le sol */
  xR.setTransform(1,0,0,1,0,0);xR.globalCompositeOperation='source-over';xR.clearRect(0,0,264,40);xR.save();xR.translate(0,40);xR.scale(1,-1);xR.drawImage(mur,0,PH*.72,PW,PH*.28,0,0,264,40);xR.restore();xR.globalCompositeOperation='destination-in';const d=xR.createLinearGradient(0,0,0,40);d.addColorStop(0,'rgba(0,0,0,.34)');d.addColorStop(1,'rgba(0,0,0,0)');xR.fillStyle=d;xR.fillRect(0,0,264,40);
  c.drawImage(tR,MX,MY+MH+10,MW,110);
  /* le cadre et la dalle */
  c.fillStyle='#02030a';rond(MX-9,MY-9,MW+18,MH+18,14);c.fill();c.strokeStyle='rgba(255,255,255,.14)';c.lineWidth=1.5;rond(MX-9,MY-9,MW+18,MH+18,14);c.stroke();
  c.save();rond(MX,MY,MW,MH,6);c.clip();c.imageSmoothingQuality='high';c.drawImage(mur,MX,MY,MW,MH);
  const v=c.createLinearGradient(MX,MY,MX+MW*.6,MY+MH);v.addColorStop(0,'rgba(255,255,255,.07)');v.addColorStop(.35,'rgba(255,255,255,0)');c.fillStyle=v;c.fillRect(MX,MY,MW,MH);c.restore()}

/* le bandeau du haut : la manche, le texte principal, le numéro de la photo */
function bandeau(gauche,texte,droite,col=BLANC){const a=MANCHES[S.m].a;c.font=KT+26+POL;const lg=gauche?c.measureText(gauche).width+44:0;
  if(gauche){c.fillStyle=a;rond(MX-9,20,lg,62,12);c.fill();ecrit(gauche,MX-9+lg/2,51,26,'#0b0d14',0,KT)}
  c.font=KT+24+POL;const ld=droite?c.measureText(droite).width+40:0;if(droite){plaque(1560-ld,20,ld,62,12,['rgba(22,27,46,.95)','rgba(12,15,28,.95)'],'rgba(255,255,255,.16)');ecrit(droite,1560-ld/2,51,24,GRIS,0,KT)}
  const x0=MX-9+lg+22,x1=1560-ld-22;if(texte)para(texte,(x0+x1)/2,51,x1-x0,66,40,col,KT,'center',1.02)}
/* le rappel retourné du sol : ceux d'en face lisent aussi */
function rappel(x){if(MUR||!x)return;c.save();c.translate(MX+MW/2,868);c.rotate(PI);c.fillStyle='rgba(3,5,12,.9)';rond(-MW/2,-24,MW,48,12);c.fill();para(x,0,0,MW-40,44,28,BLANC,KB);c.restore()}
function pied(x,col='#d5dbea'){if(!x)return;const z=MUR?29:24,y=MUR?848:826;c.font=KB+z+POL;const l=Math.min(MW,c.measureText(x).width+44);c.fillStyle='rgba(4,6,13,.82)';rond(MX+MW/2-l/2,y-z*.82,l,z*1.64,z*.5);c.fill();ecrit(x,MX+MW/2,y,z,col,MW-40,KB)}

/* le panneau de droite : la cagnotte et le tableau des scores */
function cagnotte(T,v,o={}){const a=MANCHES[S.m].a,y=100,h=250;plaque(PX,y,PL,h,16,['rgba(20,24,42,.96)','rgba(9,11,22,.96)'],alpha(a,.55),2);
  ecrit(o.titre||'CAGNOTTE',PX+PL/2,y+34,24,a,PL-40,KT);const e=o.bat?1+.05*Math.sin(T*9):1;c.save();c.translate(PX+PL/2,y+118);c.scale(e,e);ecrit(nb(v),0,0,o.x2?112:128,o.col||BLANC,PL-60,KT);c.restore();
  /* la jauge : ce qui reste de la cagnotte */
  const k=clamp((v-POT1)/(POT0-POT1),0,1),gx=PX+28,gl=PL-56;c.fillStyle='rgba(255,255,255,.10)';rond(gx,y+186,gl,12,6);c.fill();if(k>0){c.fillStyle=k<.25?ROUGE:a;rond(gx,y+186,Math.max(12,gl*k),12,6);c.fill()}
  ecrit(o.sous||'',PX+PL/2,y+224,23,o.sousCol||GRIS,PL-30,KB)}
function tableau(T,y0,y1,etat){const L=classes(),n=L.length;if(!n)return;const h=Math.min(70,(y1-y0)/Math.max(n,1)),a=MANCHES[S.m].a;
  L.forEach((p,i)=>{p.yr=p.yr<0?i:mix(p.yr,i,.16);p.aff=Math.abs(p.sc-p.aff)<3?p.sc:mix(p.aff,p.sc,.14)});
  for(const p of L.slice().sort((x,y)=>x.yr-y.yr)){const y=y0+p.yr*h,e=etat?etat(p):null,vif=e&&e.vif;c.save();if(p.abs)c.globalAlpha=.45;
    plaque(PX,y+2,PL,h-4,10,vif?[alpha(coul(p),.55),alpha(coul(p),.25)]:['rgba(20,24,42,.92)','rgba(11,13,25,.92)'],vif?BLANC:'rgba(255,255,255,.10)',vif?2.5:1);
    const r=Math.min(25,h*.36),z=Math.min(31,h*.5);ecrit(String(Math.round(p.yr)+1),PX+24,y+h/2,z*.8,GRIS,0,KT);avatar(p,PX+64,y+h/2,r,{gris:e&&e.gris});
    ecrit(p.n,PX+96,y+h/2,z,e&&e.gris?GRIS:BLANC,e&&e.x?140:190,KB,'left');
    if(e&&e.x)ecrit(e.x,PX+PL-118,y+h/2,z*.68,e.col||GRIS,112,KB,'right');
    if(e&&e.signe!==undefined)signe(e.signe,PX+PL-136,y+h/2,z*.42,e.signe?VERT:ROUGE);
    ecrit(nb(Math.round(p.aff/10)*10),PX+PL-16,y+h/2,z*1.06,p.sc<0?'#ff9c92':BLANC,96,KT,'right');c.restore()}}

/* ---------- les écrans ---------- */
let QR=null,qrCle='';function qr(){const r=new URLSearchParams(location.search).get('relais'),u=new URL('m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk),location.href).href;if(u===qrCle)return QR;qrCle=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),m=2,k=toile((n+m*2)*8,(n+m*2)*8),x=k.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,k.width,k.width);x.fillStyle='#0a0f26';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))x.fillRect((j+m)*8,(i+m)*8,8,8);window.__lien=u;return QR=k}
/* le titre : « CACHÉE » sur six cases, dont une se retourne de temps en temps */
function titre(x,y,z,T){ecrit('L’IMAGE',x,y-z*.62,z*.9,BLANC,0,KT);const M='CACHÉE',l=z*.92,x0=x-l*3,D=3.6,i0=(Math.floor(T/D)*5+2)%6,u=(T%D)/1.5;
  for(let i=0;i<6;i++){let f=1,dos=false;if(i===i0&&u<1){const s=Math.floor(u*5),r=u*5-s;f=[Math.cos(r*PI/2),Math.sin(r*PI/2),1,Math.cos(r*PI/2),Math.sin(r*PI/2)][s];dos=s>=1&&s<=3}
    c.save();c.translate(x0+l*(i+.5),y+z*.5);c.scale(Math.max(.02,f),1);plaque(-l*.46,-l*.46,l*.92,l*.92,l*.12,dos?['#232c4e','#10152b']:['#ffc54a','#f08a00'],dos?'rgba(255,255,255,.25)':'#fff2c9',2);ecrit(dos?'?':M[i],0,l*.02,l*.72,dos?OR:'#1a0f00',0,KT);c.restore()}}
const VUES={
attente(T){murAccueil(T);salle(T);const L=la(),n=L.length,pr=L.filter(p=>p.pret).length,dep=G.departA?Math.max(0,G.departA-T):0;
  bandeau('',G.departA?(dep<3?'Attention… ça commence !':'On commence dans '+Math.ceil(dep)+' secondes'):n?(n>1?pr+' prêt'+(pr>1?'s':'')+' sur '+n+' : touchez « Je suis prêt »':'Touche « Je suis prêt » pour jouer seul, ou attends les autres'):'Scannez le QR code avec votre téléphone pour jouer','');
  titre(MX+MW/2,MY+250,150,T);para('Une photo se dévoile peu à peu. Buzzez tôt : ça rapporte gros… mais l’erreur coûte cher.',MX+MW/2,MY+470,MW-200,90,36,'#e9edf8');
  [['Départ',REGL.m===5?'Finale':'Manche '+(REGL.m+1)],['Partie',DUREES[REGL.d][0]],['Photos',NIVEAUX[REGL.n][0]]].forEach((q,i)=>{const x=MX+MW/2-390+i*264;plaque(x,MY+548,252,84,12,['rgba(20,24,42,.92)','rgba(9,11,22,.92)'],'rgba(255,255,255,.16)');ecrit(q[0],x+126,MY+574,21,GRIS);ecrit(q[1],x+126,MY+608,31,BLANC,230,KT)});
  if(G.record)ecrit('Record de la maison : '+G.record.n+', '+nb(G.record.s)+' points',MX+MW/2,MY+664,22,GRIS,MW-80);
  /* le QR code et ceux qui sont entrés */
  const q=qr(),s=PL;c.save();c.shadowColor='rgba(255,176,32,.55)';c.shadowBlur=40;c.fillStyle='#fff';rond(PX,100,s,s,18);c.fill();c.restore();c.imageSmoothingEnabled=false;c.drawImage(q,PX+10,110,s-20,s-20);c.imageSmoothingEnabled=true;
  ecrit('Scanne pour jouer',PX+PL/2,584,38,BLANC,PL,KT);ecrit(complet?'La salle est pleine (12 joueurs)':'Code '+code+' · sans compte ni application',PX+PL/2,622,21,GRIS,PL);
  const tj=tousJ(),col=Math.min(6,Math.max(1,tj.length)),pas=PL/6;tj.forEach((p,i)=>{const x=PX+pas*(i%6+.5)+(tj.length<6&&Math.floor(i/6)===0?(6-col)*pas/2:0),y=690+Math.floor(i/6)*100;avatar(p,x,y,27,{gris:!p.pret});ecrit(p.n,x,y+42,16,p.pret?BLANC:GRIS,pas-6);if(p.pret)signe(true,x+21,y-21,11,VERT)});
  rappel('Scannez le QR code pour jouer : code '+code)},
generique(T,t){murFond(T,'#ffb020',1.6);salle(T);const e=entree(t,.15,.6);c.save();c.translate(MX+MW/2,MY+MH/2-40);c.scale(mix(1.5,1,Math.min(1,e)),mix(1.5,1,Math.min(1,e)));c.globalAlpha=clamp(e,0,1);titre(0,0,164,T);c.restore();bandeau('','C’est parti !','');tableau(T,100,880)},
annonce(T,t,s){const M=MANCHES[s.m],a=M.a,prem=s===S.R.find(x=>x.ph==='annonce');murFond(T,a,1.5);salle(T);bandeau('',s.m===5?'La finale':'Manche '+(s.m+1)+' sur 6','');
  const e=doux(t*2.4),x=MX+70;c.save();c.beginPath();c.rect(MX,MY,MW,MH);c.clip();c.globalAlpha=.13;ecrit(s.m===5?'F':String(s.m+1),MX+MW-190+60*(1-e),MY+MH/2,760,a,0,KT);c.globalAlpha=e;c.translate((1-e)*-200,0);
  const r=lignes(M.t.toUpperCase(),MW-150,230,128,KT,.98);r.L.forEach((l,i)=>ecrit(l,x,MY+150+i*r.z*.98+r.z*.4,r.z,BLANC,0,KT,'left'));const y=MY+150+r.L.length*r.z*.98+50;c.fillStyle=a;c.fillRect(x,y-26,150*doux(t*1.6-.3),8);
  c.globalAlpha=doux(t*2.4-.5);para(M.r,x,y+70,MW-180,130,44,'#eef1fa',KB,'left');if(prem)para(REGLE,x,y+220,MW-180,110,35,a,KB,'left');c.restore();tableau(T,100,880);rappel(M.t)},
photo(T,t,s){const sp=s.sp,a=MANCHES[s.m].a,L=la();if(s.im)FX.rend(s,T);else murFond(T,a,.6);salle(T);const dit=G.dit&&T-G.dit.t<3.2?G.dit:null,q=s.qui;
  const txt=dit?dit.x:!s.im?'La photo arrive…':q?(s.rp?q.n+' a répondu…':q.n+' a la main !'):sp?(s.p>=1?'Dernières secondes pour répondre !':'Chacun pour soi : buzze et réponds !'):s.tous?'Plus personne ne peut buzzer.':s.p>=1?'Dernière chance : qu’est-ce que c’est ?':'Qu’est-ce que c’est ? Buzze dès que tu sais !';
  bandeau((s.m===5?'Finale':'Manche '+(s.m+1))+' · '+MANCHES[s.m].t,txt,'Photo '+(s.i+1)+'/'+s.tot,dit?dit.col:q?coul(q):BLANC);
  if(s.fx&&s.fx.t==='zoom'&&s.fx.z>1.04){plaque(MX+18,MY+18,170,50,10,['rgba(5,7,14,.8)','rgba(5,7,14,.8)'],'rgba(255,255,255,.2)',1.5);ecrit('ZOOM ×'+s.fx.z.toFixed(1).replace('.',','),MX+103,MY+43,25,BLANC,150,KT)}
  /* celui qui a la main : sa carte sur le bas du mur, le compte à rebours, et les paris des autres */
  if(q){const k=T-s.tm,e=entree(k,0,.35),y=MY+MH-190;c.save();c.globalAlpha=clamp(e,0,1);c.translate(0,(1-Math.min(1,e))*60);plaque(MX+MW/2-360,y,720,160,20,['rgba(10,12,24,.95)','rgba(4,5,12,.95)'],coul(q),3);avatar(q,MX+MW/2-270,y+80,56);
    ecrit(q.n,MX+MW/2-190,y+58,50,BLANC,330,KT,'left');ecrit('joue '+nb(s.potM)+' points',MX+MW/2-190,y+112,31,a,330,KB,'left');
    const r=Math.max(0,T_MAIN-k),cx=MX+MW/2+280,cy=y+80;c.beginPath();c.arc(cx,cy,52,0,TAU);c.fillStyle='rgba(255,255,255,.08)';c.fill();if(!s.rp){c.beginPath();c.arc(cx,cy,52,-PI/2,-PI/2+TAU*clamp(r/T_MAIN,0,1));c.strokeStyle=r<3?ROUGE:a;c.lineWidth=9;c.lineCap='round';c.stroke();ecrit(String(Math.ceil(r)),cx,cy+2,56,r<3?ROUGE:BLANC,0,KT)}else{const u=.5+.5*Math.sin(T*10);ecrit('?',cx,cy+2,66+8*u,a,0,KT)}c.restore();
    const O=L.filter(p=>p!==q),oui=O.filter(p=>s.par.get(p.id)===1),non=O.filter(p=>s.par.get(p.id)===0);
    if(O.length){const y2=MUR?812:804,h=MUR?76:46;plaque(MX,y2,MW,h,12,['rgba(20,24,42,.94)','rgba(9,11,22,.94)'],'rgba(255,255,255,.14)');ecrit('Tu y crois ?',MX+MW/2,y2+h/2,MUR?32:25,BLANC,240,KT);
      signe(true,MX+34,y2+h/2,h*.22,VERT);ecrit(String(oui.length),MX+64,y2+h/2,h*.5,VERT,0,KT,'left');oui.slice(0,7).forEach((p,i)=>avatar(p,MX+118+i*h*.62,y2+h/2,h*.28));
      signe(false,MX+MW-34,y2+h/2,h*.22,ROUGE);ecrit(String(non.length),MX+MW-64,y2+h/2,h*.5,ROUGE,0,KT,'right');non.slice(0,7).forEach((p,i)=>avatar(p,MX+MW-118-i*h*.62,y2+h/2,h*.28))}}
  else if(s.faux.length){const y2=MUR?846:826,z=MUR?28:24,F=s.faux.slice(-4);c.font=KB+z+POL;const e=c.measureText('Ce n’est pas :').width,L=F.map(f=>c.measureText(f).width),tot=e+L.reduce((a,b)=>a+b+30,0)+44,k=Math.min(1,MW/tot);
    c.save();c.translate(MX+MW/2,y2);c.scale(k,k);c.fillStyle='rgba(4,6,13,.82)';rond(-tot/2,-z*.82,tot,z*1.64,z*.5);c.fill();let x=-tot/2+22;ecrit('Ce n’est pas :',x,0,z,'#d5dbea',0,KB,'left');x+=e+30;F.forEach((f,i)=>{ecrit(f,x,0,z,'#ff9c92',0,KB,'left');c.fillStyle='#ff9c92';c.fillRect(x-4,-1,L[i]+8,3);x+=L[i]+30});c.restore()}
  else if(sp&&s.im)pied('Une seule réponse chacun. Juste : la cagnotte doublée. Faux : on la perd.');
  /* le panneau */
  const v=q?s.potM:pot(s.p);cagnotte(T,sp?v*2:v,{x2:sp,titre:sp?'CAGNOTTE DOUBLÉE':q?'EN JEU':'CAGNOTTE',bat:!!q,col:q?a:BLANC,sous:sp?'Erreur : '+pts(-v):'Erreur : '+pts(-demi(v)),sousCol:'#ff9c92'});
  tableau(T,364,884,p=>{if(sp){const e=sp.get(p.id);return e?(e.fini?{x:'a répondu',col:a}:{x:'réfléchit…',col:BLANC,vif:1}):null}
    if(q===p)return{vif:1,x:'a la main',col:BLANC};if(q&&s.par.has(p.id))return{signe:s.par.get(p.id)===1,gris:s.ex.has(p.id)};return s.ex.has(p.id)?{gris:1,x:'hors jeu',col:'#ff9c92'}:null});
  rappel(txt)},
rep(T,t,s){const a=MANCHES[s.m].a,sp=s.sp,k=doux((t-.15)/.7);if(k<1)FX.rend(s,T);if(k>0){w.setTransform(1,0,0,1,0,0);w.globalAlpha=k;w.drawImage(s.im,0,0,PW,PH);w.globalAlpha=1}salle(T);
  bandeau((s.m===5?'Finale':'Manche '+(s.m+1))+' · '+MANCHES[s.m].t,t<.9?'C’était…':s.mot,'Photo '+(s.i+1)+'/'+s.tot,t<.9?BLANC:a);
  /* la réponse, en grand sur le bas de la photo */
  const e=entree(t,.7,.5),y=MY+MH-176;if(e>0){c.save();c.globalAlpha=clamp(e,0,1);c.translate(0,(1-Math.min(1,e))*50);const g=c.createLinearGradient(0,y-40,0,MY+MH);g.addColorStop(0,'rgba(3,4,10,0)');g.addColorStop(.35,'rgba(3,4,10,.82)');g.addColorStop(1,'rgba(3,4,10,.94)');c.fillStyle=g;c.fillRect(MX,y-40,MW,MH-(y-40-MY));
    const G2=s.gag,lw=G2?MW-400:MW-80;ecrit(s.q.r.toUpperCase(),MX+40,y+76,92,BLANC,lw,KT,'left');c.fillStyle=a;c.fillRect(MX+40,y+132,130,7);
    if(G2){avatar(G2,MX+MW-270,y+78,48);ecrit(G2.n,MX+MW-208,y+56,34,BLANC,196,KT,'left');ecrit(pts(s.v),MX+MW-208,y+100,40,VERT,196,KT,'left')}
    ecrit('Photo : '+s.q.a+' · CC BY 2.0',MX+MW-16,MY+MH-15,19,'rgba(255,255,255,.8)',MW*.6,KB,'right');c.restore()}
  const P=la().filter(p=>p.pg>0);pied(sp?'':P.length?'Paris gagnés : '+P.slice(0,6).map(p=>p.n).join(', ')+(P.length>6?'…':'')+' ('+pts(PARI)+' chacun)':s.faux.length&&!s.gag?'Fausses pistes : '+s.faux.join(', '):'');
  tableau(T,100,884,p=>p.gain?{x:pts(p.gain),col:p.gain>0?VERT:'#ff9c92',vif:p.gain>0}:p.pg?{x:pts(p.pg),col:VERT}:null);rappel(t<.9?'':s.q.r)},
classement(T,t,s){const a=MANCHES[S.m].a;murFond(T,a,1.2);salle(T);bandeau('','Le classement après la manche '+(S.m+1),'');const L=s.L.filter(o=>J.has(o.p.id)),n=L.length,deux=n>6,par=deux?Math.ceil(n/2):n,h=Math.min(104,(MH-60)/Math.max(1,par)),k=doux((t-1)/1.1),lw=deux?(MW-90)/2:MW-160,y0=MY+30+(MH-60-h*par)/2;
  const ou=i=>[deux?(i<par?MX+30:MX+60+lw):MX+80,y0+(i%par)*h+h/2],place=r=>{const A=ou(Math.floor(r)),B=ou(Math.ceil(r)),f=r-Math.floor(r);return[mix(A[0],B[0],f),mix(A[1],B[1],f)]};
  L.slice().reverse().forEach(o=>{const i=L.indexOf(o),v=Math.round(mix(o.a,o.b,k)/10)*10,e=entree(t,.1+o.ra*.05,.4),[x,y]=place(clamp(mix(Math.min(o.ra,n-1),i,k),0,n-1)),pr=i===0&&k>.9;c.save();c.translate(x+(1-Math.min(1,e))*-900,y);
    plaque(0,-h/2+5,lw,h-10,14,pr?[alpha(a,.95),alpha(a,.7)]:['rgba(20,24,42,.95)','rgba(9,11,22,.95)'],pr?'#fff':'rgba(255,255,255,.16)',pr?3:1.5);const z=Math.min(44,h*.46),tc=pr?'#0b0d14':BLANC;ecrit(String(i+1),34,2,z,pr?'#0b0d14':GRIS,0,KT);avatar(o.p,96,0,Math.min(34,h*.36));ecrit(o.p.n,146,2,z,tc,deux?lw-146-178:lw-420,KT,'left');
    const dg=o.b-o.a,dc=pr?'#0b0d14':dg>0?'#a8f5c8':'#ffb3aa';if(deux){if(dg)ecrit(pts(dg),lw-22,-h*.24,z*.5,dc,0,KB,'right');ecrit(nb(v),lw-22,dg?h*.1:2,z*(dg?.92:1.12),tc,150,KT,'right')}else{if(dg)ecrit(pts(dg),lw-190,2,z*.66,dc,0,KB,'right');ecrit(nb(v),lw-22,2,z*1.12,tc,160,KT,'right')}c.restore()});
  /* à droite : la manche qui vient */
  const N=MANCHES[S.m+1],e2=doux((t-.6)/.6);c.save();c.globalAlpha=e2;plaque(PX,100,PL,372,16,['rgba(20,24,42,.96)','rgba(9,11,22,.96)'],alpha(N.a,.6),2);ecrit('À SUIVRE',PX+PL/2,138,24,N.a,PL-40,KT);ecrit(S.m===4?'La finale':'Manche '+(S.m+2)+' sur 6',PX+PL/2,186,28,GRIS,PL-40,KB);
  para(N.t,PX+PL/2,262,PL-50,100,54,BLANC,KT,'center',1.02);c.fillStyle=N.a;c.fillRect(PX+PL/2-50,318,100,6);para(N.r,PX+PL/2,396,PL-56,120,26,'#d5dbea',KB);c.restore();
  if(s.m===4)pied('Tout peut encore basculer : en finale, les points sont doublés.',a);rappel('Le classement')},
victoire(T,t,s){const v=G.vainq;murFond(T,'#ffb020',2);salle(T);bandeau('','Et la victoire revient à…','');if(!v)return;const e=entree(t,.5,.6),x=MX+MW/2,y=MY+MH/2;c.save();c.beginPath();c.rect(MX,MY,MW,MH);c.clip();c.translate(x,y-40);c.save();c.rotate(T*.2);for(let i=0;i<16;i++){c.rotate(TAU/16);c.fillStyle='rgba(255,196,80,.09)';c.beginPath();c.moveTo(0,0);c.lineTo(-70,-900);c.lineTo(70,-900);c.fill()}c.restore();
  c.scale(Math.max(.01,e),Math.max(.01,e));avatar(v,0,-110,110);ecrit(v.n,0,90,120,BLANC,MW-120,KT);ecrit(nb(v.sc)+' points',0,190,56,OR,MW-120,KT);if(s.rec)ecrit('Nouveau record de la maison !',0,260,34,VERT,MW-120,KT);c.restore();tableau(T,100,884);rappel('Victoire de '+v.n)},
fin(T,t,s){murFond(T,'#ffb020',.9);salle(T);bandeau('','Fin de la partie : rejouez d’un doigt sur un téléphone','');const gg=G.gage&&G.dern,x=MX+50;let y=MY+44;
  ecrit('Le palmarès',x,y+10,44,OR,0,KT,'left');y+=66;const P=[['Vainqueur',G.vainq?G.vainq.n+', '+nb(G.vainq.sc)+' points':'',G.vainq&&G.vainq.id],...G.palm].slice(0,gg?5:6);
  P.forEach((q,i)=>{const e=entree(t,.3+i*.25,.4);if(e<=0)return;c.save();c.globalAlpha=clamp(e,0,1);const p=J.get(q[2]);if(p)avatar(p,x+26,y+28,26);ecrit(q[0],x+70,y+12,23,GRIS,0,KB,'left');ecrit(q[1],x+70,y+44,32,BLANC,MW-190,KT,'left');c.restore();y+=gg?74:84});
  if(gg){const e=entree(t,1.6,.5),h=166,y2=MY+MH-h-28;if(e>0){c.save();c.globalAlpha=clamp(e,0,1);c.translate(0,(1-Math.min(1,e))*40);plaque(x-10,y2,MW-80,h,18,['#fff6df','#f3dca6'],'#c98a12',4);avatar(G.dern,x+60,y2+h/2,48);ecrit('Le gage de '+G.dern.n+' : '+G.gage[0],x+130,y2+42,35,'#a11019',MW-250,KT,'left');para(G.gage[1],x+130,y2+108,MW-250,84,31,'#2a1a08',KB,'left');c.restore()}}
  pied('Photos : contributeurs de Flickr, licence CC BY 2.0. Leurs noms sont dans « Mentions et crédits ».');tableau(T,100,884);rappel(gg?'Gage de '+G.dern.n+' : '+G.gage[0]:'Fin de la partie')}};

/* ---------- par-dessus : les confettis ---------- */
let conf=[];
function confettis(){conf=[...Array(220)].map((_,i)=>({x:Math.random()*1600,y:-Math.random()*1000,v:rnd(130,320),r:Math.random()*6,w:rnd(.7,1.4),c:['#ffb020','#ff5a8a','#35c8ff','#3ddc84','#ffffff'][i%5]}))}
function dessus(dt){if(!conf.length)return;for(const q of conf){q.y+=q.v*dt;q.r+=dt*3;c.save();c.translate(q.x+Math.sin(q.r)*18,q.y);c.rotate(q.r);c.scale(1,Math.cos(q.r*1.7));c.fillStyle=q.c;c.fillRect(-6*q.w,-10*q.w,12*q.w,20*q.w);c.restore()}conf=conf.filter(q=>q.y<940)}
function dessine(T,dt){const s=S.d,t=T-S.t0;(VUES[S.ph]||VUES.attente)(T,t,s);dessus(dt)}

/* ---------- boutons, relais, boucle ---------- */
function boutons(){$('manche').textContent='Manche de départ : '+(REGL.m===5?'finale':REGL.m+1);$('duree').textContent='Partie : '+DUREES[REGL.d][0].toLowerCase();$('niveau').textContent='Photos : '+NIVEAUX[REGL.n][0].toLowerCase()}
$('manche').onclick=()=>regle('m');$('duree').onclick=()=>regle('d');$('niveau').onclick=()=>regle('n');boutons();
$('plein').onclick=()=>{SONS.demarre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').blur()};
addEventListener('pointerdown',()=>SONS.demarre());addEventListener('keydown',()=>SONS.demarre());
$('nouveau').onclick=()=>{code=gen();ls('ic_code',code);location.reload()};
let cal=0;const montre=()=>{document.body.classList.remove('calme');clearTimeout(cal);cal=setTimeout(()=>document.body.classList.add('calme'),3500)};addEventListener('mousemove',montre);montre();
/* touches communes de Geogame : flèche droite = la suite, flèche gauche = la manche précédente */
addEventListener('load',()=>setTimeout(()=>{if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>true,suite,retour,nom:()=>S.ph==='attente'?'Lancer la partie':S.ph==='fin'?'Nouvelle partie':'La suite',nomRetour:()=>'Manche précédente'});
  else addEventListener('keydown',e=>{if(e.target.closest?.('input,select,textarea'))return;if(e.key==='ArrowRight'){e.preventDefault();suite()}else if(e.key==='ArrowLeft'){e.preventDefault();retour()}})},400));
listeRelais().forEach((u,i)=>brancheRelais(u,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'){if(relaisOk<0)relaisOk=i}else if(e==='coupe'&&relaisOk===i)relaisOk=-1}));
let der=now(),derE=0;function boucle(){const T=now(),dt=Math.min(.1,Math.max(0,T-der));der=T;try{tick(T,dt);dessine(T,dt)}catch(e){if(T-derE>2){derE=T;console.error(e)}}
  if(!window.__pause)requestAnimationFrame(boucle)}
/* l'onglet caché ralentit les images : le jeu continue quand même de compter */
setInterval(()=>{if(document.hidden)tick(now(),.25)},250);
Promise.all([document.fonts.load('800 40px Outfit'),document.fonts.load('600 40px Outfit')]).catch(()=>{}).then(()=>{cacheP.clear();$('charge')?.remove();boucle()});
SONS.boucle('salle',.4);
window.__ecran={K:{POT0,POT1,PARI,D_REV,D_SPRINT,T_MAIN,T_SUSP,T_DER,T_REP,T_FIN,NMAX,DUREES},options,tick,dessine,recoit,geste,get code(){return code},get relaisOk(){return relaisOk},J,S,G,REGL,MANCHES,PHOTOS,FX,suite,retour,emission,accueil,etape,va,finPhoto,pot,demi,avance:s=>{decal+=s},now,nouveau,classes,la,leurres,image:(T,dt=.05)=>{const t=T??now();tick(t,dt);dessine(t,dt)}};
}
