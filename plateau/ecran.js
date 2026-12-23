/* Le grand plateau télé : le déroulé de l'émission, sur la télé ou au mur (au sol : un rappel retourné en bas de l'image).
   Six manches : « Tous au tableau » (questions à quatre réponses, avec jokers), « Doigt sur le buzzer » (des indices, le premier qui appuie prend la main),
   « La minute éclair » (vrai ou faux, chacun à son rythme), « Au plus près » (deviner un nombre), « La mise secrète » (parier ses points sur un thème),
   et la finale « Sous pression » : deux finalistes, deux cuves, chaque bonne réponse fait monter la cuve d'en face ; le public répond aussi et pousse son camp.
   Personne à l'ordinateur : les téléphones lancent, passent et relancent. On peut arriver ou partir en cours de route. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}},clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,TAU=Math.PI*2,PI=Math.PI,rnd=(a,b)=>a+Math.random()*(b-a),hasard=L=>L[Math.random()*L.length|0];
const melange=L=>{L=L.slice();for(let i=L.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[L[i],L[j]]=[L[j],L[i]]}return L};
let decal=0;const now=()=>performance.now()/1000+decal;
const doux=x=>{x=clamp(x,0,1);return x*x*(3-2*x)},rebond=x=>{x=clamp(x,0,1);const c=1.70158;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
const KT='italic 800 ',KB='600 ',POL='px Kanit,"Arial Narrow",system-ui,sans-serif';
const OR='#ffc94d',BLANC='#ffffff',VERT='#3ddc84',ROUGE='#ff4b3e',BLEU='#4a8cff',GRIS='#b9c4e6';
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join('');
let code=ls('gp_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('gp_code',code)}

/* ---------- réglages ---------- */
const NMAX=12;
const MANCHES=[
 {t:'Tous au tableau',r:'Tout le monde répond. Plus tu es rapide, plus tu marques.',a:'#3f7bff',l:'m1'},
 {t:'Doigt sur le buzzer',r:'Les indices tombent un par un. Buzze tôt, tu gagnes gros. Trompe-toi, tu perds 50 points.',a:'#ff4438',l:'m2'},
 {t:'La minute éclair',r:'Vrai ou faux ? Réponds à toute vitesse, sans attendre les autres.',a:'#22c8ff',l:'m3'},
 {t:'Au plus près',r:'Devine le nombre. Le plus proche rafle la mise.',a:'#23d18b',l:'m4'},
 {t:'La mise secrète',r:'Tu ne connais que le thème. Combien de points oses-tu miser ?',a:'#b265ff',l:'m5'},
 {t:'Sous pression',r:'Une bonne réponse fait monter la cuve d’en face. La première qui explose a perdu.',a:'#ff6a2b',l:'finale'}];
const DUREES=[['Express',{q:4,b:3,e:30,n:2,m:1}],['Normale',{q:5,b:4,e:40,n:3,m:2}],['Grand soir',{q:8,b:6,e:50,n:5,m:3}]];
const NIVEAUX=[['Tout public',[1,1,1,2]],['Mélangées',[1,2,1,2,3]],['Corsées',[2,3,2,3]]];
const REGL={m:clamp(+(ls('gp_manche')||0)|0,0,5),d:clamp(+(ls('gp_duree')??1)|0,0,2),n:clamp(+(ls('gp_niveau')??1)|0,0,2)};
const T_GEN=2.6,T_ANN=5,T_IND=4.8,T_MAIN=9,T_CLAS=7.5,T_FANN=9,T_DUEL=12,T_DREP=3.6,T_VIC=6.5,T_FIN=45;
const PTS_IND=[200,160,120,80],PTS_NB=[150,100,60,30];
const PRES={juste1:15,juste2:10,faux:7,camp:8};      // finale : ce que prend une cuve à chaque question
const LJ={b:'balai',a:'antisèche',g:'givre',d:'double'};

/* ---------- joueurs ---------- */
const J=new Map(),PARTIS=new Map();let relaisOk=-1,complet=false;
const S={ph:'attente',t0:now(),k:1,i:-1,R:[],m:0,d:{}};        // l'étape en cours : ph, numéro k, conducteur R, manche m, données d
const G={applau:0,dit:null,vol:null,plan:'large',fin:null,vainq:null,rejeu:0,vide:0,palm:[],gage:null,dern:null,record:null,joker:null,departA:0};
try{G.record=JSON.parse(ls('gp_record')||'null')}catch(e){}
const tousJ=()=>[...J.values()].sort((a,b)=>a.arr-b.arr),la=()=>tousJ().filter(p=>!p.abs),classes=(L=tousJ())=>L.slice().sort((a,b)=>b.sc-a.sc||a.arr-b.arr);
const jok=()=>({b:1,a:1,g:1,d:1});
function neuf(p){Object.assign(p,{sc:0,va:0,rgA:0,jk:jok(),st:{bon:0,rep:0,buzz:0,fauxB:0,vit:99,vf:0,serie:0,mise:0,clap:0,ecart:0,jo:0}});return p}
const vierge=p=>{p.rep=-1;p.tr=0;p.el=[];p.anti=0;p.gel=0;p.dbl=0;p.jo='';p.su=0;p.gain=null;p.nb=null;p.nbOk=0;p.mi=-1};
function nouveau(id,n){const p=neuf({id,n,c:0,cd:-1,vu:now(),arr:now(),cl:null,ack:0,pret:false,abs:false,envoye:0,fb:0,ft:'',fx:'',pt:0,ptA:0,img:null,rtc:null,vi:0,camp:-1,eclatT:0});vierge(p);return p}
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Candidat';
function couleurLibre(c,id){const prises=new Set(tousJ().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}
const plur=(n,m)=>n+' '+m+(n>1?'s':''),pts=n=>(n>0?'+':n<0?'−':'')+Math.abs(n).toLocaleString('fr-FR'),nb=n=>n.toLocaleString('fr-FR');
const coul=p=>p.bot?'#8f9bb8':p.c===9?'#7d8496':COULEURS[p.c][1];
function recoit(t,m,cl){if(!m||typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id)||t!==SUJET+code+'/j/'+m.id)return;const T=now();let p=J.get(m.id);
  if(!p){if(J.size>=NMAX){const v=tousJ().find(q=>q.abs);if(v)part(v);else{complet=true;cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({ph:'clap',ti:'Le plateau est complet',tx:'Douze candidats au plus. Tu entreras dès qu’une place se libère.',k:0}),{qos:0});return}}
    p=PARTIS.get(m.id);if(p){PARTIS.delete(m.id);p.abs=false;p.pret=false}else{p=nouveau(m.id,nettoieNom(m.n));if(S.ph!=='attente'){const L=la();p.sc=p.va=L.length?Math.min(...L.map(q=>q.sc)):0}}
    p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id);p.cd=m.c;J.set(p.id,p);p.eclatT=T;SONS.joue('entree',.5);STUDIO.eclair(coul(p),.35);
    if(S.ph==='mise'||S.ph==='nombre'||S.ph==='qcm')p.nouvK=S.k}
  if(cl)p.cl=cl;p.vu=T;if(p.abs){p.abs=false}
  if(m.c!==p.cd){p.cd=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}if(typeof m.n==='string')p.n=nettoieNom(m.n);
  if(typeof m.t==='number'){p.pt=m.t;p.ptA=T}
  if(typeof m.sdp==='string'&&m.sdp.length<9000)photo(p,m.sdp);
  let change=false;if(Array.isArray(m.x))for(const x of m.x.slice(0,24)){if(!Array.isArray(x)||!(x[0]>p.ack))continue;p.ack=x[0];change=true;geste(p,x[1]|0,String(x[2]||''),x[3],T)}
  if(change||T-p.envoye>(S.ph==='buzz'?.45:.8))envoie(p)}
/* la photo du candidat : elle passe en direct du téléphone à cet écran (WebRTC), jamais par les relais, et ne quitte pas la mémoire de cette page */
async function photo(p,sdp){if(p.rtc===sdp||typeof directRepond==='undefined'||!directPossible)return;p.rtc=sdp;try{const{pc,sdp:rep}=await directRepond(sdp,dc=>{dc.binaryType='arraybuffer';if(dc.label!=='photo')return;let taille=0,recu=0,M=[];
    dc.onmessage=async e=>{if(typeof e.data==='string'){taille=clamp(+e.data||0,0,400000);recu=0;M=[];return}recu+=e.data.byteLength;if(recu>400000)return;M.push(e.data);if(taille&&recu>=taille){try{const b=await createImageBitmap(new Blob(M,{type:'image/jpeg'})),k=document.createElement('canvas');k.width=k.height=256;const s=Math.min(b.width,b.height);k.getContext('2d').drawImage(b,(b.width-s)/2,(b.height-s)/2,s,s,0,0,256,256);p.img=k;p.eclatT=now();SONS.joue('photo',.6);envoie(p)}catch(x){}setTimeout(()=>{try{pc.close()}catch(x){}},1500)}}});
    if(p.cl)p.cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify({ph:'rtc',sdp:rep}),{qos:0})}catch(e){p.rtc=null}}
function part(p){J.delete(p.id);if(S.ph!=='attente')PARTIS.set(p.id,p);complet=false}

/* ---------- ce que voit un téléphone ---------- */
const reste=(T,D)=>+Math.max(0,D-(T-S.t0)).toFixed(2);
function envoie(p){if(!p.cl||!p.cl.connected)return;const T=p.envoye=now(),d=S.d,L=classes(),m={ph:'clap',k:S.k,e:+T.toFixed(3),ec:p.pt,eh:+(T-p.ptA).toFixed(3),ack:p.ack,co:p.c,fb:p.fb,ft:p.ft,fx:p.fx,sc:p.sc,rg:L.indexOf(p)+1,nj:J.size,ac:MANCHES[S.m].a,im:p.img?1:0};
  const suite=()=>{m.su=1;m.sv=p.su;m.ns=la().filter(q=>q.su).length;m.nl=la().length};
  const fin=G.fin&&G.fin.J.indexOf(p);
  if(S.ph==='attente'){m.ph='att';m.pr=p.pret?1:0;m.npr=la().filter(q=>q.pret).length;m.np=la().length;m.R=[REGL.m===5?'Finale':'Manche '+(REGL.m+1),DUREES[REGL.d][0],NIVEAUX[REGL.n][0]];m.d=G.departA?+Math.max(0,G.departA-T).toFixed(1):0}
  else if(S.ph==='generique'){m.ti='Applaudissez !';m.tx='L’émission commence. Chauffe la salle !'}
  else if(S.ph==='annonce'){m.ti=MANCHES[S.m].t;m.tx=MANCHES[S.m].r;m.n=S.m+1;suite()}
  else if(S.ph==='qcm'||S.ph==='duel'){m.ph='qcm';m.q=d.q[2];m.r=d.o;m.re=reste(T,d.D);m.D=d.D;m.mi=p.rep;m.el=p.el;m.th=THEMES[d.q[0]];
    if(S.ph==='qcm'){m.jk=d.mise?{b:p.jk.b,a:la().length>1?p.jk.a:0}:{b:p.jk.b,a:la().length>1?p.jk.a:0,g:la().length>1?p.jk.g:0,d:p.jk.d};m.jo=p.jo;m.gel=p.gel;m.dbl=p.dbl;if(p.anti)m.vu=[0,1,2,3].map(i=>la().filter(q=>q!==p&&q.rep===i).length);if(d.mise)m.mise=p.stk}
    else{m.duel=1;m.pr=G.fin.P.map(x=>Math.round(x));m.cn=G.fin.J.map(q=>q.n);m.camp=fin>=0?fin:p.camp;m.fin=fin>=0?1:0}}
  else if(S.ph==='qcmrep'||S.ph==='duelrep'){m.ph='rep';m.ok=T-S.t0<d.sus?-1:p.rep<0?2:p.rep===d.b?1:0;m.br=d.o[d.b];m.gain=p.gain;if(S.ph==='duelrep'){m.duel=1;m.pr=G.fin.P.map(x=>Math.round(x))}else suite()}
  else if(S.ph==='buzz'){m.ph='buzz';m.qui=d.qui?d.qui.n:'';m.st=d.qui===p?'m':d.ex.has(p.id)?'x':d.qui?'a':T-S.t0<.7?'w':'e';m.v=PTS_IND[clamp(d.n-1,0,3)];m.ind=d.q.slice(2,2+d.n);if(d.qui===p){m.pr=d.o;m.re=+Math.max(0,d.tm+T_MAIN-T).toFixed(2);m.D=T_MAIN}}
  else if(S.ph==='buzzrep'||S.ph==='nombrerep'){m.ph='rep';m.ok=S.ph==='nombrerep'&&T-S.t0<d.sus?-1:p.gain>0?1:p.gain<0?0:2;m.br=S.ph==='buzzrep'?d.q[0]:valeur(d.q[1],d.q);m.gain=p.gain;if(S.ph==='nombrerep'&&p.nb!==null)m.mien=valeur(p.nb,d.q);suite()}
  else if(S.ph==='eclair'){m.ph='vf';m.re=reste(T,d.D);m.D=d.D;m.vi=p.vi;m.L=d.L.slice(p.vi,p.vi+9).map((x,i)=>[p.vi+i,x[0],x[1]]);m.pe=p.gain||0;m.se=p.serie||0}
  else if(S.ph==='eclairrep'){m.ph='rep';m.ok=p.gain>0?1:2;m.br='';m.gain=p.gain;m.tx=plur(p.vfB||0,'bonne')+' '+((p.vfB||0)>1?'réponses':'réponse')+' sur '+(p.vi||0)+'.';suite()}
  else if(S.ph==='nombre'){m.ph='nb';const q=d.q;m.q=q[0];m.a=q[2];m.b=q[3];m.pas=q[4];m.u=q[5];m.re=reste(T,d.D);m.D=d.D;m.ok=p.nbOk;m.mi=p.nb}
  else if(S.ph==='mise'){m.ph='mise';m.th=THEMES[d.q[0]];m.re=reste(T,d.D);m.D=d.D;m.ch=mises(p);m.mi=p.mi}
  else if(S.ph==='classement'){m.ti=(L.indexOf(p)+1===1?'1er':L.indexOf(p)+1+'e')+' sur '+J.size;m.tx=L[0]===p?'Tu mènes l’émission.':'À '+nb(L[0].sc-p.sc)+' points de '+L[0].n+'.';m.gros=nb(p.sc)+' pts';suite()}
  else if(S.ph==='finannonce'){m.ph='camp';m.cn=G.fin.J.map(q=>q.n);m.cc=G.fin.J.map(coul);m.camp=fin>=0?fin:p.camp;m.fin=fin>=0?1:0;m.re=reste(T,T_FANN);m.su=1;m.sv=p.su}
  else if(S.ph==='boum'){m.ti='BOUM !';m.tx=G.vainq===p?'La cuve d’en face a lâché. C’est gagné !':G.fin.J.includes(p)?'Ta cuve a lâché…':'Regarde l’écran !';m.vib=1}
  else if(S.ph==='victoire'){m.ti=G.vainq===p?'Tu as gagné l’émission !':'Victoire de '+G.vainq.n;m.tx=G.vainq===p?'Lève les bras, la caméra est sur toi.':'Un tonnerre d’applaudissements !'}
  else if(S.ph==='fin'){m.ph='fin';m.ti=G.vainq===p?'Champion de la soirée':(L.indexOf(p)+1)+(L.indexOf(p)?'e':'er')+' sur '+J.size;m.tx=G.palm.filter(x=>x[2]===p.id).map(x=>x[0]).join(', ');if(G.dern===p&&G.gage)m.gage=[G.gage[0],G.gage[1]];m.gros=nb(p.sc)+' pts'}
  p.cl.publish(SUJET+code+'/r/'+p.id,JSON.stringify(m),{qos:0})}
const tous=()=>{for(const p of J.values())envoie(p)};
const signale=(p,t,x='')=>{p.fb++;p.ft=t;p.fx=x};
const annonce=(x,col=OR,p=null)=>{G.dit={x,col,t:now(),p}};
const phrase=(c,o={})=>hasard(DIT[c]).replace(/\{(\w)\}/g,(_,k)=>o[k]??'');

/* ---------- les gestes des téléphones : [numéro, étape, quoi, valeur] ---------- */
function geste(p,k,a,b,T){const d=S.d;
  if(a==='A'){p.st.clap++;G.applau=Math.min(1,G.applau+.16/Math.sqrt(Math.max(1,la().length)));return}
  if(a==='P'){if(S.ph==='attente'){p.pret=!!b;SONS.joue('tic',.5);tous()}return}
  if(a==='R'){if(S.ph==='attente')regle(String(b));return}
  if(a==='N'){if(S.ph==='fin'&&T-S.t0>1.5)emission();return}
  if(k!==S.k)return;
  if(a==='S'){if(!p.su){p.su=1;SONS.joue('tic',.35);tous()}}
  else if(a==='Q'&&(S.ph==='qcm'||S.ph==='duel')){const i=b|0;if(p.rep>=0||i<0||i>3||p.el.includes(i)||p.gel)return;if(S.ph==='duel'&&T-S.t0>d.D+.4)return;p.rep=i;p.tr=T-S.t0;p.st.rep++;p.eclatT=T;SONS.joue('pose',.55);tous()}
  else if(a==='J'&&S.ph==='qcm')joker(p,String(b),T);
  else if(a==='D'&&p.gel){p.gel=0;envoie(p)}
  else if(a==='B'&&S.ph==='buzz')buzze(p,+b||T,T);
  else if(a==='O'&&S.ph==='buzz'&&d.qui===p&&!d.rp){d.rp={i:clamp(b|0,0,5),t:T};SONS.joue('pose',.6)}
  else if(a==='V'&&S.ph==='eclair'&&Array.isArray(b)&&b[0]===p.vi&&d.L[p.vi]&&T-S.t0<d.D+.8){const bon=(d.L[p.vi][0]?1:0)===(b[1]?1:0);p.vi++;if(bon){p.serie=(p.serie||0)+1;p.vfB=(p.vfB||0)+1;p.st.serie=Math.max(p.st.serie,p.serie);p.gain=(p.gain||0)+(p.serie>=5?30:20)}else{p.serie=0;p.gain=Math.max(0,(p.gain||0)-10)}p.eclatT=T;p.eclatB=bon}
  else if(a==='M'&&S.ph==='nombre'&&Array.isArray(b)&&!p.nbOk){const q=d.q,v=+b[0];if(!(v>=q[2]&&v<=q[3]))return;p.nb=v;if(b[1]){p.nbOk=1;p.tr=T-S.t0;p.eclatT=T;SONS.joue('pose',.55);tous()}}
  else if(a==='G'&&S.ph==='mise'){const i=clamp(b|0,0,3);if(p.mi<0){SONS.joue('jeton',.6);p.eclatT=T}p.mi=i;tous()}
  else if(a==='C'&&S.ph==='finannonce'&&!G.fin.J.includes(p)){p.camp=b?1:0;p.eclatT=T;SONS.joue('tic',.5);tous()}}
function joker(p,j,T){const d=S.d;if(p.rep>=0||p.jo||p.gel||!p.jk[j]||d.mise&&(j==='g'||j==='d'))return;const seul=la().length<2;if(seul&&(j==='a'||j==='g'))return;let x='';
  if(j==='b'){p.el=melange([0,1,2,3].filter(i=>i!==d.b)).slice(0,2);x=p.n+' sort le balai : deux réponses en moins'}
  else if(j==='a'){p.anti=1;x=p.n+' copie sur les autres avec son antisèche'}
  else if(j==='d'){p.dbl=1;x=p.n+' joue double : tout ou presque'}
  else{const C=classes(la()).filter(q=>q!==p&&q.rep<0&&!q.gel);if(!C.length)return;const q=C[0];q.gel=1;q.gelT=T;x=p.n+' givre le téléphone de '+q.n+' !';signale(q,'gel',p.n)}
  p.jk[j]=0;p.jo=j;p.st.jo++;G.joker={j,t:T,p};annonce(x,j==='g'?'#9fe6ff':OR,p);SONS.joue(j==='g'?'givre':'joker',.7);signale(p,'joker',j);tous()}
/* le buzzer : le téléphone donne l'heure de son appui, calée sur l'horloge de l'écran ; on attend un instant les appuis en route et le plus tôt gagne */
function buzze(p,t,T){const d=S.d;if(d.ex.has(p.id)||d.qui||S.fini)return;t=clamp(t,Math.max(S.t0+.7,d.tr||0,T-1.5),T);if(d.C.some(c=>c.p===p))return;d.C.push({p,t});if(!d.ta)d.ta=T+.32}

/* ---------- le conducteur de l'émission ---------- */
let vus=[];try{vus=JSON.parse(ls('gp_vus')||'[]')}catch(e){}
const cleQ=x=>String(x).slice(0,22);
function pioche(L,n,cle,filtre=()=>true){const neuves=melange(L.filter(x=>filtre(x)&&!vus.includes(cle(x)))),vieilles=melange(L.filter(x=>filtre(x)&&vus.includes(cle(x)))).sort((a,b)=>vus.indexOf(cle(a))-vus.indexOf(cle(b)));const R=neuves.concat(vieilles).slice(0,n);for(const x of R){const k=cle(x);vus=vus.filter(v=>v!==k);vus.push(k)}vus=vus.slice(-420);ls('gp_vus',JSON.stringify(vus));return R}
/* n questions à quatre réponses, de thèmes différents tant que possible, selon le niveau choisi */
function questions(n,niv){const R=[],th=[];for(let i=0;i<n;i++){const di=niv[Math.min(niv.length-1,Math.floor(i*niv.length/n))];let q=pioche(QCM,1,x=>cleQ(x[2]),x=>x[1]===di&&!th.includes(x[0])&&!R.includes(x)&&!vus.includes(cleQ(x[2])))[0]||pioche(QCM,1,x=>cleQ(x[2]),x=>x[1]===di&&!R.includes(x))[0];R.push(q);th.push(q[0]);if(th.length>7)th.shift()}return R}
function emission(){const D=DUREES[REGL.d][1],nv=NIVEAUX[REGL.n][1],R=[{ph:'generique',m:REGL.m}],aj=(m,L)=>{if(m<REGL.m)return;R.push({ph:'annonce',m},...L);if(m<4)R.push({ph:'classement',m})};
  aj(0,questions(REGL.m>0?0:D.q,nv).map((q,i)=>({ph:'qcm',m:0,q,i,tot:D.q})));
  aj(1,REGL.m>1?[]:pioche(ENIGMES,D.b,x=>cleQ(x[0])).map((q,i)=>({ph:'buzz',m:1,q,i,tot:D.b})));
  aj(2,REGL.m>2?[]:[{ph:'eclair',m:2,L:pioche(VF,70,x=>cleQ(x[1])),D:D.e}]);
  aj(3,REGL.m>3?[]:pioche(NOMBRES,D.n,x=>cleQ(x[0])).map((q,i)=>({ph:'nombre',m:3,q,i,tot:D.n})));
  aj(4,questions(REGL.m>4?0:D.m,[2,2,3]).map((q,i)=>({ph:'mise',m:4,q,i,tot:D.m})));
  R.push({ph:'finannonce',m:5});S.R=R;PARTIS.clear();for(const p of J.values()){neuf(p);vierge(p);p.pret=false;p.camp=-1}
  G.fin=null;G.vainq=null;G.gage=null;G.dern=null;G.palm=[];G.dit=null;G.departA=0;va(0)}
function etape(s){S.ph=s.ph;S.d=s;S.m=s.m??S.m;S.t0=now();S.k++;S.fini=S.saute=false;for(const p of J.values())p.su=0;G.joker=null;ENTRE[s.ph](s);tous()}
function va(i){S.i=i;if(i>=S.R.length)return accueil();etape(S.R[i])}
const suivant=()=>va(S.i+1);
/* un plan de caméra : coupe franche derrière un volet aux couleurs de la manche */
function camera(p,vite,z=1){if(G.plan===p&&!vite)return STUDIO.zoom(z);G.plan=p;G.vol={t:now(),f:()=>{STUDIO.plan(p);STUDIO.zoom(z)},fait:false,a:MANCHES[S.m].a};SONS.joue('volet',.5)}
const melOpt=(b,L)=>{const o=melange([b,...L]);return[o,o.indexOf(b)]};
const lecture=x=>String(x).split(/\s+/).length;
function gagne(p,n){p.gain=n;p.sc=Math.max(0,p.sc+n)}
const ENTRE={
  generique(){camera('large');STUDIO.lumiere('generique',5);SONS.boucle(null);SONS.joue('generique',.9);G.applau=.6;G.tG=now()},
  annonce(s){camera('face',true);STUDIO.lumiere(MANCHES[s.m].l,4);SONS.boucle(null);if(now()-(G.tG||-99)>5)SONS.joue('annonce',.9)},
  qcm(s){for(const p of J.values()){const k=p.stk,mi=p.mi;vierge(p);if(s.mise){p.stk=k;p.mi=mi}}[s.o,s.b]=melOpt(s.q[3],s.q.slice(4,7));const l=lecture(s.q[2])+s.o.reduce((a,x)=>a+lecture(x),0);s.lu=1.4+lecture(s.q[2])*.2;s.D=clamp(8+l*.3,12,19);camera('face');STUDIO.lumiere(MANCHES[s.m].l);SONS.joue('question',.7);SONS.boucle('reflexion',.42)},
  qcmrep(s){s.sus=s.mise?1.9:1.1;STUDIO.lumiere('suspense',6);STUDIO.zoom(1.025);SONS.boucle(null);SONS.joue(s.mise?'roulement':'attente',.8);s.vu=false;
    const L=la(),bons=L.filter(p=>p.rep===s.b).sort((a,b)=>a.tr-b.tr);for(const p of L){const ok=p.rep===s.b;if(ok){p.st.bon++;p.st.vit=Math.min(p.st.vit,p.tr)}
      if(s.mise){gagne(p,ok?p.stk:-p.stk);p.st.mise=Math.max(p.st.mise,p.mi===3&&p.stk>0?p.stk:0)}
      else if(ok){const v=1-clamp((p.tr-s.lu)/(s.D-s.lu),0,1);gagne(p,Math.round((50+50*v)/5)*5*(p.dbl?2:1))}else gagne(p,p.dbl&&p.rep>=0?-60:0)}
    const tout=L.length>1&&s.mise&&L.filter(p=>p.mi===3&&p.stk>=100);let x;
    if(tout&&tout.length){const p=hasard(tout);x=phrase(p.rep===s.b?'jackpot':'ruine',{n:p.n})}else if(L.length>2&&bons.length===L.length)x=phrase('tousbons');else if(!bons.length&&L.length>1)x=phrase('aucun');else if(L.length>2&&bons.length===1)x=phrase('seul',{n:bons[0].n});else if(bons.length&&L.length>1&&bons[0].tr<7)x=phrase('rapide',{n:bons[0].n,s:bons[0].tr.toFixed(1).replace('.',',')});s.mot=x;
    s.D=s.sus+Math.max(4.2,1.8+lecture(s.q[7])*.34)},
  buzz(s){for(const p of J.values())vierge(p);Object.assign(s,{n:0,te:0,C:[],ta:0,qui:null,ex:new Set(),rp:null,tr:0,gag:null,der:now()});[s.o]=melOpt(s.q[0],s.q[1]);s.b=s.o.indexOf(s.q[0]);camera('face');STUDIO.lumiere('m2');SONS.joue('question',.6);SONS.boucle('indices',.45)},
  buzzrep(s){SONS.boucle(null);const g=s.gag;STUDIO.lumiere(g?'bon':'faux',6);SONS.joue(g?'bon':'perdu',.9);if(g){STUDIO.eclair('#8dffb0',.8);G.applau=Math.max(G.applau,.75)}s.D=5;s.mot=g?phrase('buzzbon'):phrase('personne')},
  eclair(s){for(const p of J.values()){vierge(p);p.vi=0;p.serie=0;p.vfB=0;p.gain=0}camera('face');STUDIO.lumiere('m3');SONS.boucle('eclair',.55);SONS.joue('depart',.8)},
  eclairrep(s){for(const p of la()){const g=p.gain||0;p.st.vf=Math.max(p.st.vf,p.vfB||0);gagne(p,g)}SONS.boucle(null);SONS.joue('gong',.9);STUDIO.lumiere('bon',5);G.applau=Math.max(G.applau,.8);s.D=6},
  nombre(s){for(const p of J.values())vierge(p);s.D=clamp(13+lecture(s.q[0])*.35,16,21);camera('face');STUDIO.lumiere('m4');SONS.joue('question',.7);SONS.boucle('reflexion',.42)},
  nombrerep(s){const q=s.q,L=la().filter(p=>p.nb!==null);for(const p of la())p.gain=0;L.sort((a,b)=>Math.abs(a.nb-q[1])-Math.abs(b.nb-q[1])||a.tr-b.tr);let r=0,x=0;L.forEach((p,i)=>{const e=Math.abs(p.nb-q[1]);if(i&&e>Math.abs(L[i-1].nb-q[1]))r=i;const g=r<3?PTS_NB[r]:e<(q[3]-q[2])*.15?PTS_NB[3]:0;const ex=e<=q[4]*.51;gagne(p,(r>0&&e>(q[3]-q[2])*.4?0:g)+(ex?100:0));if(ex){x=p}p.st.ecart=Math.max(p.st.ecart,e/(q[3]-q[2]))});
    s.L=L;s.sus=3.1;STUDIO.lumiere('suspense',5);SONS.boucle(null);SONS.joue('montee',.85);const der=L[L.length-1];s.mot=x?phrase('exact',{n:x.n}):L.length>2&&Math.abs(der.nb-q[1])>(q[3]-q[2])*.3?phrase('loin',{n:der.n}):L.length?L[0].n+' est le plus près.':'Personne n’a répondu.';s.exact=!!x;s.D=s.sus+Math.max(4.5,2+lecture(q[6])*.34);s.vu=false},
  mise(s){for(const p of J.values()){vierge(p);p.stk=0}s.D=11;camera('face');STUDIO.lumiere('m5');SONS.joue('question',.7);SONS.boucle('mise',.5)},
  classement(){camera('large',false,1.6);STUDIO.lumiere(MANCHES[S.m].l);SONS.boucle('classement',.5);const L=classes();S.d.L=L.map(p=>({p,a:p.va,b:p.sc}));const A=L.slice().sort((x,y)=>y.va-x.va||x.arr-y.arr);S.d.L.forEach(o=>o.ra=A.indexOf(o.p));for(const p of L)p.va=p.sc;S.d.D=T_CLAS;S.d.pub=pioche(BANDEAU,3,cleQ);G.applau=Math.max(G.applau,.45)},
  finannonce(){const L=classes(la()),A=L[0],B=L[1]||{id:'regie',n:'La Régie',bot:1,c:11,sc:0,eclatT:0,st:{},abs:false};const e=L.length>1?clamp(5+(A.sc-B.sc)/Math.max(1,A.sc)*40,5,28):5;
    G.fin={J:[A,B],P:[5,Math.round(e)],V:[0,0],nq:0,Q:null};for(const p of J.values()){vierge(p);p.camp=-1}G.fin.Q=questions(22,REGL.n===2?[2,2,3]:REGL.n?[1,2,2]:[1,1,2]);camera('finale');STUDIO.lumiere('finale',4);STUDIO.cuves(.05,e/100);SONS.boucle(null);SONS.joue('finale',.95);S.d.D=T_FANN},
  duel(s){for(const p of J.values())vierge(p);const F=G.fin;if(!F.nq){const pub=la().filter(p=>!F.J.includes(p));for(const p of melange(pub))if(p.camp<0){const n=[0,1].map(c=>pub.filter(q=>q.camp===c).length);p.camp=n[0]<=n[1]?0:1}}
    s.q=F.Q[F.nq%F.Q.length];F.nq++;[s.o,s.b]=melOpt(s.q[3],s.q.slice(4,7));s.D=T_DUEL;for(const f of F.J)if(f.bot){f.rep=-1;f.plan=rnd(3.2,7.5);f.juste=Math.random()<[.5,.6,.7][REGL.n]}
    camera('finale');STUDIO.lumiere('finale');SONS.joue('question',.6);SONS.boucle(Math.max(...F.P)>62?'pression2':'pression',.55)},
  duelrep(s){const F=G.fin,D=[0,0];s.sus=.7;s.av=F.P.slice();const ok=F.J.map(f=>f.rep===s.b),tr=F.J.map(f=>f.tr);
    for(const i of[0,1]){const a=1-i;if(ok[i]){D[a]+=!ok[a]||tr[i]<=tr[a]?PRES.juste1:PRES.juste2;if(!F.J[i].bot){F.J[i].st.bon++;F.J[i].st.vit=Math.min(F.J[i].st.vit,tr[i])}}else D[i]+=PRES.faux;
      const C=la().filter(p=>p.camp===i&&!F.J.includes(p));if(C.length){const f=C.filter(p=>p.rep===s.b).length/C.length;D[a]+=Math.round(f*PRES.camp)}}
    for(const p of la()){p.gain=0;if(p.rep===s.b&&!F.J.includes(p)){p.st.bon++;gagne(p,20)}}
    const mo=Math.min(9,F.nq*.8);F.dP=D.map(x=>x+mo);s.ok=ok;s.D=T_DREP;s.vu=false;STUDIO.lumiere('suspense',7);SONS.joue('attente',.7)},
  boum(s){const F=G.fin,i=F.P[0]>=100&&(F.P[0]>=F.P[1])?0:1;s.i=i;s.D=2.9;G.vainq=F.J[1-i];SONS.boucle(null);SONS.joue('explosion',1);STUDIO.eclair(i?'#8fb8ff':'#ffb08f',3);STUDIO.secoue(4);STUDIO.lumiere('fete',5);STUDIO.cuves(i?F.P[0]/100:0,i?0:F.P[1]/100);eclats(i);G.applau=1},
  victoire(s){s.D=T_VIC;camera('large',false,1.3);STUDIO.lumiere('fete',5);SONS.joue('victoire',1);G.applau=1;confettis();const v=G.vainq;if(!v.bot){v.sc+=500;if(!G.record||v.sc>G.record.s){s.rec=!!G.record;G.record={n:v.n,s:v.sc};ls('gp_record',JSON.stringify(G.record))}}},
  fin(s){part_=[];s.D=T_FIN;camera('face');STUDIO.lumiere('attente',2);SONS.boucle('fin',.5);palmares();s.gen=generiqueFin()}};
/* qui sort du lot ce soir, et le gage du dernier */
function palmares(){const L=la().filter(p=>p.st),P=[],top=(t,f,x,min=1)=>{const M=L.filter(p=>f(p)>=min).sort((a,b)=>f(b)-f(a))[0];if(M)P.push([t,x(M),M.id])};
  top('Meilleur cerveau',p=>p.st.bon,p=>p.n+', '+plur(p.st.bon,'bonne réponse').replace('bonne réponses','bonnes réponses'),2);
  top('Doigt le plus vif',p=>p.st.buzz,p=>p.n+', '+plur(p.st.buzz,'buzzer gagné').replace('buzzer gagnés','buzzers gagnés'));
  top('Gâchette facile',p=>p.st.fauxB,p=>p.n+', '+plur(p.st.fauxB,'faux départ').replace('faux départs','faux départs')+' au buzzer');
  top('Cerveau éclair',p=>p.st.vf,p=>p.n+', '+p.st.vf+' justes à la minute éclair',3);
  top('Joueur de casino',p=>p.st.mise,p=>p.n+', '+nb(p.st.mise)+' points sur un seul thème');
  top('Boussole cassée',p=>Math.round(p.st.ecart*100),p=>p.n+', très loin du nombre',30);
  top('Meilleur public',p=>p.st.clap,p=>p.n+', '+nb(p.st.clap)+' applaudissements',8);
  G.palm=P;const C=classes(L);G.dern=C.length>1?C[C.length-1]===G.vainq?C[C.length-2]:C[C.length-1]:null;if(G.dern){const g=pioche(GAGES,1,cleQ2)[0];G.gage=g}}
const cleQ2=x=>'g'+cleQ(x[0]);
function generiqueFin(){const n=J.size,L=[['Présentation','Personne, et ça s’est vu'],['Candidats',la().map(p=>p.n).join(', ')],...G.palm.map(x=>[x[0],x[1]]),['Maquillage','Aucun'],['Lumières','Un interrupteur, seize projecteurs'],['Public','Enregistré, sauf vous'],['Restauration','Ce qui reste sur la table'],['Cascades','La cuve de '+(G.vainq&&G.fin?G.fin.J.find(f=>f!==G.vainq).n:'gauche')],['Avocat de la production','En vacances'],['Aucun animal','n’a répondu aux questions'],['À bientôt','sur Le grand plateau']];return L}
function accueil(){S.ph='attente';S.t0=now();S.k++;S.i=-1;S.R=[];S.m=0;S.d={};G.fin=null;G.vainq=null;G.departA=0;PARTIS.clear();for(const p of J.values()){neuf(p);vierge(p);p.pret=false}camera('face');STUDIO.lumiere('attente');SONS.boucle('salle',.4);tous()}
function regle(q){if(q==='m'){REGL.m=(REGL.m+1)%6;ls('gp_manche',REGL.m)}else if(q==='d'){REGL.d=(REGL.d+1)%3;ls('gp_duree',REGL.d)}else if(q==='n'){REGL.n=(REGL.n+1)%3;ls('gp_niveau',REGL.n)}boutons();SONS.joue('tic',.4);tous()}
/* les commandes : la suite (flèche droite) et la manche précédente (flèche gauche) */
function suite(){if(S.ph==='attente'){if(J.size)emission();return}if(S.ph==='fin')return emission();if(S.ph==='duel'){S.t0=now()-S.d.D-1;return}
  if(S.ph==='qcm')return etape({...S.d,ph:'qcmrep'});if(S.ph==='buzz')return etape({...S.d,ph:'buzzrep'});if(S.ph==='eclair')return etape({...S.d,ph:'eclairrep'});if(S.ph==='nombre')return etape({...S.d,ph:'nombrerep'});if(S.ph==='mise')return finMise();S.saute=true}
function retour(){if(S.ph==='attente'||!S.R.length)return;const tot=now()-S.t0<3&&S.ph==='annonce';let i=S.i;while(i>0&&!(S.R[i].ph==='annonce'))i--;if(tot&&i>0){let j=i-1;while(j>0&&S.R[j].ph!=='annonce')j--;if(j||S.R[0].ph==='annonce')i=j}
  if(!i&&S.R[1])i=1;
  /* refaire une manche : de nouvelles questions là où elles ont déjà été vues */
  const m=S.R[Math.max(0,i)].m;for(const s of S.R.slice(i+1)){if(s.m!==m)break;if(s.ph==='qcm'||s.ph==='mise')s.q=questions(1,NIVEAUX[REGL.n][1])[0];else if(s.ph==='buzz')s.q=pioche(ENIGMES,1,x=>cleQ(x[0]))[0];else if(s.ph==='nombre')s.q=pioche(NOMBRES,1,x=>cleQ(x[0]))[0];else if(s.ph==='eclair')s.L=pioche(VF,70,x=>cleQ(x[1]))}va(Math.max(0,i))}
const mises=p=>{const b=Math.max(100,p.sc);return[0,Math.round(b/40)*10,Math.round(b/20)*10,b]};
function finMise(){for(const p of la()){const M=mises(p);p.stk=M[p.mi<0?1:p.mi]}const d=S.d;etape({ph:'qcm',m:4,q:d.q,i:d.i,tot:d.tot,mise:true})}
const valeur=(v,q)=>q[5]==='an'?String(v):nb(v)+' '+q[5];

/* ---------- à chaque image ---------- */
let bip=0;
function tick(T,dt){const L=la(),n=L.length,t=T-S.t0,d=S.d;
  for(const p of tousJ()){const a=T-p.vu>(S.ph==='attente'?9:12);if(a&&!p.abs)p.abs=true;if(T-p.vu>(S.ph==='attente'?14:150))part(p);if(p.gel&&T-(p.gelT||T)>7)p.gel=0}
  G.applau=Math.max(0,G.applau-dt*.22);SONS.foule(G.applau);
  if(S.ph==='attente'){const pr=L.filter(p=>p.pret).length;if(n&&pr===n&&!G.departA)G.departA=T+2.2;else if(n>2&&pr>n/2&&pr<n&&!G.departA)G.departA=T+12;else if(G.departA&&(pr<=n/2||!n))G.departA=0;else if(G.departA&&pr===n)G.departA=Math.min(G.departA,T+2.2);if(G.departA&&T>=G.departA)emission();return}
  /* plus personne : retour à l'accueil */
  if(!n){G.vide+=dt;if(G.vide>25){G.vide=0;return accueil()}}else G.vide=0;
  const passe=n>0&&L.every(p=>p.su)||S.saute;
  const compte=(D,de=4)=>{const s=Math.ceil(D-t);if(s!==bip&&s<=de&&s>0){bip=s;SONS.joue('tac',.6)}};
  switch(S.ph){
  case'generique':if(t>T_GEN||passe)suivant();break;
  case'annonce':if(t>T_ANN||passe&&t>.6)suivant();break;
  case'qcm':compte(d.D);if(n&&L.every(p=>p.rep>=0)&&t>1.5&&!d.fa)d.fa=T;if(t>d.D+.5||d.fa&&T-d.fa>.5)etape({...d,ph:'qcmrep'});break;
  case'qcmrep':if(!d.vu&&t>=d.sus){d.vu=true;const b=L.filter(p=>p.rep===d.b).length;STUDIO.lumiere(b?'bon':'faux',7);STUDIO.eclair(b?'#8dffb0':'#ff6a5a',b?.8:.5);SONS.joue(b?'bon':'perdu',.85);if(b)G.applau=Math.max(G.applau,.3+.5*b/Math.max(1,n));tous()}
    if(t>1.8+d.sus&&S.d.vu&&!d.calme){d.calme=1;STUDIO.lumiere(MANCHES[S.m].l,1.6);STUDIO.zoom(1)}if(t>d.D||passe&&t>d.sus+.8){STUDIO.zoom(1);suivant()}break;
  case'buzz':tickBuzz(T,dt,L);break;
  case'buzzrep':if(t>1.8&&!d.calme){d.calme=1;STUDIO.lumiere('m2',1.6)}if(t>d.D||passe&&t>.8)suivant();break;
  case'eclair':compte(d.D,5);if(t>d.D+.7)etape({...d,ph:'eclairrep'});break;
  case'nombre':compte(d.D);if(n&&L.every(p=>p.nbOk)&&t>1.5&&!d.fa)d.fa=T;if(t>d.D+.5||d.fa&&T-d.fa>.5)etape({...d,ph:'nombrerep'});break;
  case'nombrerep':if(!d.vu&&t>=d.sus){d.vu=true;STUDIO.lumiere(d.L.length?'bon':'faux',7);STUDIO.eclair('#ffe08a',.8);SONS.joue(d.exact?'jackpot':d.L.length?'bon':'perdu',.9);G.applau=Math.max(G.applau,d.exact?1:.6);tous()}if(t>d.sus+2&&!d.calme){d.calme=1;STUDIO.lumiere('m4',1.6)}if(t>d.D||passe&&t>d.sus+.8)suivant();break;
  case'eclairrep':if(t>d.D||passe&&t>1)suivant();break;
  case'mise':compte(d.D);if(n&&L.every(p=>p.mi>=0)&&t>1.5&&!d.fa)d.fa=T;if(t>d.D||d.fa&&T-d.fa>.6)finMise();break;
  case'classement':if(t>d.D||passe&&t>1)suivant();break;
  case'finannonce':{const pub=L.filter(p=>!G.fin.J.includes(p)),ok=pub.every(p=>p.camp>=0)&&G.fin.J.every(f=>f.bot||f.su||f.abs);if(t>T_FANN||ok&&t>2.4||passe&&t>1)etape({ph:'duel',m:5});break}
  case'duel':{const F=G.fin;compte(d.D,3);remplace(T);for(const f of F.J)if(f.bot&&f.rep<0&&t>f.plan){f.rep=f.juste?d.b:hasard([0,1,2,3].filter(i=>i!==d.b));f.tr=t;SONS.joue('pose',.5)}
    if(F.J.every(f=>f.rep>=0||f.abs)&&!d.fa)d.fa=T;const pub=L.filter(p=>!F.J.includes(p)),rest=pub.some(p=>p.rep<0);if(t>d.D+.4||d.fa&&T-d.fa>(rest?1.6:.35))etape({...d,ph:'duelrep'});break}
  case'duelrep':{const F=G.fin;if(!d.vu&&t>=d.sus){d.vu=true;const b=d.ok.some(x=>x);F.P=F.P.map((x,i)=>Math.min(125,x+F.dP[i]));STUDIO.cuves(F.P[0]/100,F.P[1]/100);STUDIO.lumiere('finale',5);STUDIO.eclair(b?'#fff0c0':'#ff6a5a',.6);SONS.joue(b?'pompe':'perdu',.9);if(Math.max(...F.P)>70)STUDIO.secoue(.8);tous()}
    if(d.vu&&F.P.some(x=>x>=100)&&t>d.sus+1.3){etape({ph:'boum',m:5});break}if(t>d.D)etape({ph:'duel',m:5});break}
  case'boum':if(t>d.D||S.saute&&t>1)etape({ph:'victoire',m:5});break;
  case'victoire':if(t>d.D||S.saute&&t>1)etape({ph:'fin',m:5});break;
  case'fin':if(t>d.D)accueil();break}}
function tickBuzz(T,dt,L){const d=S.d;
  if(d.qui){const p=d.qui;if(d.rp&&T-d.rp.t>.75||!d.rp&&T-d.tm>T_MAIN||!J.has(p.id)){const ok=d.rp&&d.rp.i===d.b;if(ok){const v=PTS_IND[clamp(d.n-1,0,3)];gagne(p,v);p.st.buzz++;p.st.bon++;d.gag=p;d.v=v;etape({...d,ph:'buzzrep'});return}
      gagne(p,-50);p.st.fauxB++;d.ex.add(p.id);d.rat=d.rp?d.o[d.rp.i]:'';signale(p,'faux');annonce(d.rp?phrase('buzzfaux'):phrase('buzzrien'),ROUGE,p);SONS.joue('faux',.9);STUDIO.lumiere('faux',7);STUDIO.eclair('#ff5a4a',.6);d.qui=null;d.rp=null;d.C=[];d.ta=0;d.tr=T;d.rouge=T;SONS.boucle('indices',.45);tous()}return}
  if(d.rouge&&T-d.rouge>1.2){d.rouge=0;STUDIO.lumiere('m2',2)}
  if(d.ta&&T>=d.ta){const c=d.C.sort((a,b)=>a.t-b.t)[0];d.C=[];d.ta=0;if(J.has(c.p.id)&&!d.ex.has(c.p.id)){d.qui=c.p;d.tm=T;d.o=melange(d.o);d.b=d.o.indexOf(d.q[0]);c.p.eclatT=T;SONS.boucle(null);SONS.buzzer(c.p.c);STUDIO.lumiere('suspense',7);STUDIO.eclair(coul(c.p),1);signale(c.p,'main');tous()}return}
  if(d.ta)return;d.te+=dt;const n=clamp(Math.floor((d.te-.6)/T_IND)+1,0,4);if(n>d.n){d.n=n;SONS.joue('indice',.7);tous()}
  if(d.te>.6+T_IND*4+2.2||L.length&&L.every(p=>d.ex.has(p.id)))etape({...d,ph:'buzzrep'})}
/* un finaliste est parti : le suivant au classement prend sa cuve */
function remplace(T){const F=G.fin;F.J.forEach((f,i)=>{if(f.bot||J.has(f.id)&&!(f.abs&&T-f.vu>16))return;const R=classes(la()).find(p=>!F.J.includes(p));if(R){F.J[i]=R;R.camp=-1;annonce(R.n+' remplace '+f.n+' au pied levé',OR,R)}else{F.J[i]={id:'regie',n:'La Régie',bot:1,c:11,sc:0,eclatT:0,st:{},rep:-1,plan:4,juste:Math.random()<.6}}tous()})}

/* ---------- dessin ---------- */
const hud=$('hud'),c=hud.getContext('2d');let W=1,H=1,g=null,U=1;
function taille(){const k=Math.min(2,devicePixelRatio||1,2560/innerWidth);hud.width=Math.round(innerWidth*Math.max(1,k));hud.height=Math.round(innerHeight*Math.max(1,k));W=hud.width;H=hud.height}
taille();addEventListener('resize',taille);
function ecrit(x,X,Y,z,col=BLANC,maxi=0,st=KB,al='center'){c.font=st+z+POL;if(maxi){const w=c.measureText(x).width;if(w>maxi){z*=maxi/w;c.font=st+z+POL}}c.textAlign=al;c.textBaseline='alphabetic';c.fillStyle=col;c.fillText(x,X,Y+z*.345);return z}
/* un texte sur plusieurs lignes, à la plus grande taille qui tient dans la boîte */
const cacheP=new Map();
function lignes(x,w,h,z,st,il=1.16){const k=x+'|'+w+'|'+h+'|'+z+'|'+st;let r=cacheP.get(k);if(r)return r;const M=x.split(' ');let zz=z,L;for(;;){c.font=st+zz+POL;L=[];let l='';for(const m of M){const e=l?l+' '+m:m;if(l&&c.measureText(e).width>w&&!/^[?!:;»]$/.test(m)){L.push(l);l=m}else l=e}L.push(l);if(L.length*zz*il<=h&&L.every(q=>c.measureText(q).width<=w*1.01)||zz<8)break;zz*=.95}
  /* des lignes de longueurs voisines : on resserre la largeur tant que le nombre de lignes ne change pas */
  if(L.length>1&&L.length<6){const pose=W=>{const R=[];let l='';for(const m of M){const e=l?l+' '+m:m;if(l&&c.measureText(e).width>W&&!/^[?!:;»]$/.test(m)){R.push(l);l=m}else l=e}R.push(l);return R};let a=w*.3,b=w;for(let i=0;i<9;i++){const W=(a+b)/2;if(pose(W).length<=L.length)b=W;else a=W}const R=pose(b+1);if(R.length===L.length&&R.every(q=>c.measureText(q).width<=w*1.01))L=R}
  r={L,z:zz};if(cacheP.size>300)cacheP.clear();cacheP.set(k,r);return r}
function para(x,X,Y,w,h,z,col=BLANC,st=KB,al='center',il=1.16){const r=lignes(x,w,h,z,st,il);r.L.forEach((l,i)=>ecrit(l,X,Y+(i-(r.L.length-1)/2)*r.z*il,r.z,col,0,st,al));return r}
const rond=(x,y,w,h,r)=>{c.beginPath();c.roundRect(x,y,w,h,Math.min(r,w/2,h/2))};
const alpha=(h,a)=>{const n=parseInt(h.slice(1),16);return'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'};
const fonce=(h,k)=>{const n=parseInt(h.slice(1),16);return'rgb('+[n>>16,n>>8&255,n&255].map(v=>Math.round(v*k)).join()+')'};
function repere(r,w,h){c.setTransform(r[2]/w,0,0,r[3]/h,r[0],r[1])}
function avatar(p,x,y,r,o={}){const col=coul(p),e=clamp(1-(now()-p.eclatT)*2.2,0,1),R=r*(1+.16*e);c.save();if(o.gris||p.abs)c.globalAlpha*=.42;c.beginPath();c.arc(x,y,R,0,TAU);c.fillStyle=col;c.fill();const ri=R*.88;c.beginPath();c.arc(x,y,ri,0,TAU);
  if(p.img){c.save();c.clip();c.drawImage(p.img,x-ri,y-ri,ri*2,ri*2);c.restore()}else{const d=c.createRadialGradient(x-ri*.3,y-ri*.4,ri*.1,x,y,ri);d.addColorStop(0,fonce(p.bot?'#8f9bb8':COULEURS[p.c][1],.8));d.addColorStop(1,fonce(p.bot?'#5b657d':COULEURS[p.c][1],.38));c.fillStyle=d;c.fill();ecrit(p.bot?'R':p.n[0].toUpperCase(),x,y+R*.02,R*1.15,BLANC,0,KT)}
  if(e>0){c.lineWidth=R*.1;c.strokeStyle='rgba(255,255,255,'+e+')';c.beginPath();c.arc(x,y,R*(1.05+.5*(1-e)),0,TAU);c.stroke()}c.restore()}

/* le fond du mur : la couleur de la manche, de larges bandes obliques qui glissent, une trame de diodes */
let trame=null;function fondMur(T,a=MANCHES[S.m].a,vif=1){const v=c.createLinearGradient(0,0,1050,500);v.addColorStop(0,fonce(a,.20));v.addColorStop(.55,fonce(a,.10));v.addColorStop(1,fonce(a,.27));c.fillStyle='#03050d';c.fillRect(0,0,1050,500);c.fillStyle=v;c.fillRect(0,0,1050,500);
  c.save();c.beginPath();c.rect(0,0,1050,500);c.clip();c.globalCompositeOperation='lighter';for(let i=0;i<7;i++){const u=((T*.018*(1+i%3*.5)+i*.37)%1.3)*1500-250,w=60+i%3*70;const q=c.createLinearGradient(u,0,u+w,0);q.addColorStop(0,alpha(a,0));q.addColorStop(.5,alpha(a,.07*vif));q.addColorStop(1,alpha(a,0));c.fillStyle=q;c.beginPath();c.moveTo(u+120,0);c.lineTo(u+w+120,0);c.lineTo(u+w-120,500);c.lineTo(u-120,500);c.fill()}
  const h=c.createRadialGradient(525,-60,20,525,-60,560);h.addColorStop(0,alpha(a,.30*vif));h.addColorStop(1,alpha(a,0));c.fillStyle=h;c.fillRect(0,0,1050,500);c.restore()}
function diodes(){const e=Math.max(3,Math.round(U*2.1));if(!trame||trame.e!==e){const k=document.createElement('canvas');k.width=k.height=e;const x=k.getContext('2d');x.fillStyle='rgba(0,0,0,.30)';x.fillRect(0,e-1,e,1);x.fillRect(e-1,0,1,e);trame={e,p:c.createPattern(k,'repeat')}}c.setTransform(1,0,0,1,0,0);c.globalAlpha=.4;c.fillStyle=trame.p;c.fillRect(g.mur[0],g.mur[1],g.mur[2],g.mur[3]);c.fillRect(g.ban[0],g.ban[1],g.ban[2],g.ban[3]);c.globalAlpha=1}
const entree=(t,d=0,v=.45)=>rebond((t-d)/v);
function plaque(x,y,w,h,r,f,bord,ep=2.4){const v=c.createLinearGradient(0,y,0,y+h);v.addColorStop(0,f[0]);v.addColorStop(1,f[1]);rond(x,y,w,h,r);c.fillStyle=v;c.fill();if(bord){c.lineWidth=ep;c.strokeStyle=bord;c.stroke()}c.save();c.clip();const l=c.createLinearGradient(0,y,0,y+h*.5);l.addColorStop(0,'rgba(255,255,255,.13)');l.addColorStop(1,'rgba(255,255,255,.02)');c.fillStyle=l;c.fillRect(x,y,w,h*.48);c.restore()}
/* l'en-tête d'une question : manche, thème, numéro ; et le chrono à droite */
function entete(gauche,mid,droite){const a=MANCHES[S.m].a;c.font=KT+25+POL;const w=c.measureText(gauche).width+46;c.fillStyle=a;c.beginPath();c.moveTo(0,16);c.lineTo(w,16);c.lineTo(w-16,54);c.lineTo(0,54);c.fill();ecrit(gauche,20,35.5,25,BLANC,0,KT,'left');if(mid)ecrit(mid,w+14,35.5,23,'#dfe6ff',430,KB,'left');if(droite)ecrit(droite,932,35.5,23,GRIS,0,KB,'right')}
function chrono(r,D,x=985,y=52,R=36){const k=clamp(r/D,0,1),u=r<4,p=u?1+.09*Math.exp(-(1-r%1)*5):1,col=r<4?ROUGE:r<D*.45?OR:BLANC;c.save();c.translate(x,y);c.scale(p,p);c.beginPath();c.arc(0,0,R,0,TAU);c.fillStyle='rgba(3,5,14,.8)';c.fill();c.lineWidth=R*.17;c.strokeStyle='rgba(255,255,255,.14)';c.stroke();c.beginPath();c.arc(0,0,R,-PI/2,-PI/2+TAU*k);c.strokeStyle=col;c.lineCap='round';c.stroke();c.lineCap='butt';ecrit(String(Math.max(0,Math.ceil(r))),0,1,R*1.05,col,0,KT);c.restore()}
function tuile(i,x,y,w,h,t,o){const L='ABCDEF'[i],a=MANCHES[S.m].a,e=entree(t,.25+i*.09);if(e<=0)return;const bon=o.vu&&i===o.b,faux=o.vu&&i!==o.b,z=bon?1+.035*Math.sin(Math.min(1,(t-o.tv)*3)*PI):1;c.save();c.translate(x+w/2,y+h/2);c.scale(z*mix(.8,1,Math.min(1,e)),z*mix(.8,1,Math.min(1,e)));c.globalAlpha*=clamp(e,0,1)*(faux?.36:1);
  if(bon){c.shadowColor='rgba(61,220,132,.8)';c.shadowBlur=30*U}plaque(-w/2,-h/2,w,h,14,bon?['#1fae63','#0b6b3a']:['rgba(16,24,58,.96)','rgba(7,11,30,.96)'],bon?'#c9ffdf':alpha(a,.75),bon?3.5:2.2);c.shadowBlur=0;
  c.fillStyle=bon?'#c9ffdf':a;c.beginPath();c.moveTo(-w/2+12,-h/2+12);c.lineTo(-w/2+h*.72,-h/2+12);c.lineTo(-w/2+h*.60,h/2-12);c.lineTo(-w/2+12,h/2-12);c.fill();ecrit(L,-w/2+h*.38+2,1,h*.52,bon?'#07361d':BLANC,0,KT);
  const fl=o.vu?o.faces[i]||[]:[],fw=fl.length?Math.min(fl.length*31+8,w*.42):0;para(o.o[i],-w/2+h*.82,1,w-h*.82-16-fw,h-14,33,BLANC,KB,'left',1.05);
  fl.slice(0,12).forEach((p,k)=>{const n=fl.length,pas=Math.min(31,(w*.42-30)/Math.max(1,n-1)),q=clamp((t-o.tv)*4-k*.35,0,1);avatar(p,w/2-24-k*pas,mix(60,0,rebond(q)),17)});c.restore()}
const facesPar=(s)=>{const F=[[],[],[],[]];for(const p of la())if(p.rep>=0)F[p.rep].push(p);if(G.fin&&S.ph==='duelrep')for(const f of G.fin.J)if(f.bot&&f.rep>=0)F[f.rep].push(f);return F};
function pied(x,col=OR){if(!x)return;ecrit(x,525,472,24,col,980,KB)}
/* l'annonce de la régie (jokers, ratés) : un ruban en travers du bas du mur */
function ruban(T){const q=G.dit;if(!q||T-q.t>3.4)return;const a=doux((T-q.t)*5)*doux((3.4-(T-q.t))*3);c.save();c.globalAlpha=a;c.font=KB+25+POL;const w=Math.min(930,c.measureText(q.x).width+(q.p?96:56)),x=525-w/2+(1-a)*40;c.beginPath();c.moveTo(x+12,438);c.lineTo(x+w+12,438);c.lineTo(x+w-12,490);c.lineTo(x-12,490);c.closePath();c.fillStyle='rgba(4,7,20,.95)';c.fill();c.lineWidth=2.5;c.strokeStyle=q.col;c.stroke();if(q.p)avatar(q.p,x+34,464,18);ecrit(q.x,q.p?x+62:525,464.5,25,q.col,w-(q.p?90:40),KB,q.p?'left':'center');c.restore()}

/* ---------- les écrans du mur ---------- */
let logo=null;const LOGO=new Image();LOGO.onload=()=>logo=LOGO;LOGO.src='img/logo.webp';
function titre(x,y,w,T){if(logo){const h=w*logo.height/logo.width;c.drawImage(logo,x-w/2,y-h/2,w,h);const k=(T%5.5)/1.3;if(k<1){c.save();const m=reflet(w,h,k);c.globalCompositeOperation='lighter';c.drawImage(m,x-w/2,y-h/2,w,h);c.restore()}return h}ecrit('LE GRAND PLATEAU',x,y,w*.115,OR,w,KT);return w*.2}
let rf=null;function reflet(w,h,k){if(!rf){rf=document.createElement('canvas');rf.width=700;rf.height=Math.round(700*h/w)}const x=rf.getContext('2d');x.globalCompositeOperation='source-over';x.clearRect(0,0,rf.width,rf.height);x.drawImage(logo,0,0,rf.width,rf.height);x.globalCompositeOperation='source-in';const u=k*(rf.width+240)-120,l=x.createLinearGradient(u-70,0,u+70,30);l.addColorStop(0,'rgba(255,255,255,0)');l.addColorStop(.5,'rgba(255,250,225,.75)');l.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=l;x.fillRect(0,0,rf.width,rf.height);return rf}
let QR=null,qrCle='';function qr(){const r=new URLSearchParams(location.search).get('relais'),u=new URL('m.html'+paramsManette(r)+'#'+code+'-'+Math.max(0,relaisOk),location.href).href;if(u===qrCle)return QR;qrCle=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),m=2,k=document.createElement('canvas');k.width=k.height=(n+m*2)*8;const x=k.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,k.width,k.width);x.fillStyle='#0a0f26';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(i,j))x.fillRect((j+m)*8,(i+m)*8,8,8);window.__lien=u;return QR=k}
const VUES={
attente(T){fondMur(T,'#3f7bff');const n=la().length,pr=la().filter(p=>p.pret).length;titre(300,128,500,T);
  para(n?'Entrez sur le plateau, posez pour la photo, et touchez « Prêt ».':'Six manches, des buzzers, des jokers et une cuve qui explose. Votre téléphone est votre pupitre.',300,262,500,84,29,'#e6ecff');
  const L=[['Départ',REGL.m===5?'Finale':'Manche '+(REGL.m+1)],['Émission',DUREES[REGL.d][0]],['Questions',NIVEAUX[REGL.n][0]]];L.forEach((q,i)=>{const x=56+i*166;plaque(x,322,156,62,10,['rgba(20,32,80,.9)','rgba(9,14,40,.9)'],'rgba(120,150,255,.35)',1.5);ecrit(q[0],x+78,339,16,GRIS);ecrit(q[1],x+78,364,24,BLANC,142,KT)});
  const dep=G.departA?Math.max(0,G.departA-T):0;ecrit(G.departA?(dep<3?'Silence sur le plateau…':'On commence dans '+Math.ceil(dep)+' s'):n?(n>1?pr+' prêt'+(pr>1?'s':'')+' sur '+n:pr?'':'Seul, tu affronteras la Régie en finale'):relaisOk<0?'Connexion en cours…':'En attente des candidats',300,428,30,OR,500,KT);
  if(G.record)ecrit('Record de la chaîne : '+G.record.n+', '+nb(G.record.s)+' points',300,470,19,GRIS,500);
  const q=qr(),s=372;c.save();c.shadowColor='rgba(63,123,255,.8)';c.shadowBlur=36*U;c.fillStyle='#fff';rond(626,36,s,s,16);c.fill();c.restore();c.imageSmoothingEnabled=false;c.drawImage(q,632,42,s-12,s-12);c.imageSmoothingEnabled=true;ecrit('Scanne pour jouer',812,436,34,BLANC,390,KT);ecrit(complet?'Le plateau est complet (12 candidats)':'Code '+code+' · sans compte ni application',812,471,20,GRIS,390)},
generique(T,t){fondMur(T,'#3f7bff',1.6);const e=entree(t,.15,.6);c.save();c.translate(525,250);c.scale(mix(1.6,1,Math.min(1,e)),mix(1.6,1,Math.min(1,e)));c.globalAlpha=clamp(e,0,1);titre(0,0,900,T);c.restore()},
annonce(T,t,s){const M=MANCHES[s.m],a=M.a;fondMur(T,a,1.5);const e=doux(t*2.4);c.save();c.globalAlpha=.16;ecrit(s.m===5?'F':String(s.m+1),905-60*(1-e),262,560,a,0,KT);c.restore();
  c.save();c.translate((1-e)*-260,0);c.globalAlpha=e;ecrit(s.m===5?'Finale':'Manche '+(s.m+1),62,96,36,OR,0,KT,'left');const r=lignes(M.t.toUpperCase(),800,190,92,KT,.98);r.L.forEach((l,i)=>ecrit(l,60,(r.L.length>1?170:190)+i*r.z*.98,r.z,BLANC,0,KT,'left'));c.restore();
  c.save();c.globalAlpha=doux(t*2.4-.5);const y=r.L.length>1?r.z*.98+248:300;c.fillStyle=a;c.fillRect(62,y-46,120*doux(t*1.6-.3),6);para(M.r,62,y+30,800,120,34,'#eef2ff',KB,'left');c.restore()},
qcm(T,t,s,vu=false){fondMur(T);const o=s.o;const r=s.D-t;entete(s.mise?'La mise secrète':'Question '+(s.i+1)+' sur '+s.tot,THEMES[s.q[0]]);const rep=S.ph==='qcmrep';if(!rep)chrono(r,s.D);const e=entree(t,.0,.4);c.save();if(!rep){c.globalAlpha=clamp(e*1.4,0,1);c.translate(0,(1-e)*14)}para(s.q[2],rep?525:500,152,rep?960:900,150,rep?46:50,BLANC,KB);c.restore();
  const v=rep&&s.vu,O={o,b:s.b,vu:v,tv:s.sus,faces:v?facesPar():null},tt=rep?t+9:t;O.tv=rep?s.sus+9:0;for(let i=0;i<4;i++)tuile(i,i%2?533:35,i<2?242:334,482,80,tt,O);
  if(v){const k=doux((t-s.sus-.5)*3);c.save();c.globalAlpha=k;para(s.q[7],525,456,970,56,25,OR,KB);c.restore()}else if(rep)ecrit('La bonne réponse était…',525,456,28,'#dfe6ff',0,KT);
  else{const n=la().length,f=la().filter(p=>p.rep>=0).length;ecrit(f===n&&n?'Tout le monde a répondu':f?f+' sur '+n+' ont répondu':'Réponds sur ton téléphone',525,456,26,GRIS)}},
buzz(T,t,s){fondMur(T);entete('Énigme '+(s.i+1)+' sur '+s.tot,s.qui?'':'Qui suis-je ?');VUES.indices(T,s);
  if(s.qui){const p=s.qui,k=T-s.tm,e=entree(k,0,.35);c.save();c.globalAlpha=clamp(e,0,1);plaque(700,72,318,346,16,['rgba(18,10,16,.97)','rgba(8,5,10,.97)'],coul(p),3);avatar(p,859,168,74*Math.min(1.05,e));ecrit(p.n,859,272,42,BLANC,290,KT);const r=T_MAIN-k;ecrit(s.rp?'Sa réponse…':'a la main !',859,310,27,OR);if(s.rp)para('« '+s.o[s.rp.i]+' »',859,366,290,72,34,BLANC,KT);else chrono(r,T_MAIN,859,366,34);c.restore()}
  else{const v=PTS_IND[clamp(s.n-1,0,3)];plaque(724,86,270,250,16,['rgba(40,10,14,.9)','rgba(14,5,9,.92)'],'rgba(255,90,70,.45)',2);const bat=1+.03*Math.sin(T*5);dome(859,196,72*bat,T);ecrit(s.n?'Pour '+v+' points':'Prêts ?',859,302,30,OR,240,KT);
    if(s.ex.size){const X=la().filter(p=>s.ex.has(p.id));ecrit('Hors jeu',859,362,20,GRIS);X.slice(0,8).forEach((p,i)=>avatar(p,859+(i-(Math.min(8,X.length)-1)/2)*36,394,16,{gris:1}))}}
  if(!G.dit||T-G.dit.t>3.4)ecrit(s.qui?'Les autres, retenez votre souffle.':s.n>=4?'Dernier indice. Maintenant ou jamais.':'Appuie dès que tu sais.',360,464,25,GRIS,640)},
indices(T,s,tout){const N=tout?4:s.n;for(let i=0;i<4;i++){const y=74+i*90,on=i<N;c.save();if(!on)c.globalAlpha=.35;const der=i===N-1&&!tout,k=on&&!tout?entree(s.te-.6-i*T_IND,0,.35):1;if(on&&k<1)c.translate((1-k)*-60,0);plaque(32,y,640,78,12,on?['rgba(52,14,22,.95)','rgba(24,7,13,.95)']:['rgba(20,12,24,.8)','rgba(12,7,16,.8)'],der?'#ff8a72':'rgba(255,90,80,.28)',der?3:1.5);ecrit(String(PTS_IND[i]),78,y+39,27,on?OR:GRIS,0,KT);if(on)para(s.q[2+i],124,y+39.5,530,70,29,BLANC,KB,'left',1.06);c.restore()}},
buzzrep(T,t,s){fondMur(T);entete('Énigme '+(s.i+1)+' sur '+s.tot,s.gag?'Réponse trouvée':'Personne n’a trouvé');VUES.indices(T,s,true);const e=entree(t,.05,.45);c.save();c.globalAlpha=clamp(e,0,1);plaque(694,72,330,346,16,s.gag?['#157a45','#07351d']:['rgba(60,16,20,.97)','rgba(22,7,10,.97)'],s.gag?'#c9ffdf':ROUGE,3);ecrit('C’était',859,108,24,s.gag?'#c9ffdf':GRIS);para(s.q[0],859,s.gag?168:230,300,s.gag?90:170,46,BLANC,KT,'center',1);
  if(s.gag){avatar(s.gag,859,284,58*Math.min(1.06,entree(t,.35)));ecrit(s.gag.n,859,362,32,BLANC,300,KT);ecrit(pts(s.v)+' points',859,396,27,OR,300,KT)}c.restore();ecrit(s.mot,360,464,27,OR,640,KT)},
eclair(T,t,s){fondMur(T,undefined,1.3);const rep=S.ph==='eclairrep';entete('La minute éclair',rep?'Terminé !':'Vrai ou faux, sans réfléchir (ou presque)');if(!rep)chrono(s.D-t,s.D);const L=la().slice().sort((a,b)=>(b.gain||0)-(a.gain||0)||a.arr-b.arr),n=L.length,maxi=Math.max(rep?1:240,...L.map(p=>p.gain||0)),h=Math.min(66,380/Math.max(1,n)),y0=88+(380-h*n)/2;
  if(!s.y)s.y=new Map();L.forEach((p,i)=>{let y=s.y.get(p.id);y=y===undefined?i:mix(y,i,.14);s.y.set(p.id,y);let v=s.y.get(p.id+'v')||0;v=mix(v,p.gain||0,.16);s.y.set(p.id+'v',v);const Y=y0+y*h+h/2,r=h*.38,w=Math.max(6,730*v/maxi),b=clamp(1-(T-p.eclatT)*3,0,1);avatar(p,48,Y,r);ecrit(p.n,92,Y,Math.min(27,h*.5),BLANC,112,KB,'left');rond(212,Y-h*.32,744,h*.64,8);c.fillStyle='rgba(255,255,255,.07)';c.fill();const q=c.createLinearGradient(212,0,212+w,0);q.addColorStop(0,fonce(coul(p),.55));q.addColorStop(1,coul(p));rond(212,Y-h*.32,w,h*.64,8);c.fillStyle=q;c.fill();if(b>0&&!rep){c.globalAlpha=b;c.fillStyle=p.eclatB?'#ffffff':ROUGE;rond(212,Y-h*.32,w,h*.64,8);c.fill();c.globalAlpha=1}
    const zz=Math.min(30,h*.56),x=212+w+14,dedans=w>560;ecrit(String(p.gain||0)+(p.serie>=5&&!rep?'  série de '+p.serie:''),dedans?212+w-14:x,Y,zz,dedans?(p.c===7||p.c===0?'#14182c':BLANC):p.serie>=5?OR:BLANC,0,KT,dedans?'right':'left')});
  if(rep&&L[0]&&L[0].gain)ecrit(L[0].n+(n>1?' a les doigts qui fument.':', '+plur(L[0].vfB,'bonne réponse').replace('bonne réponses','bonnes réponses')+' !'),525,484,24,OR,900,KT)},
nombre(T,t,s){fondMur(T);const q=s.q,rep=S.ph==='nombrerep',an=q[5]==='an';entete('Nombre '+(s.i+1)+' sur '+s.tot,'Au plus près');if(!rep)chrono(s.D-t,s.D);para(q[0],rep?525:500,rep?116:160,rep?980:880,rep?92:150,rep?38:50,BLANC);
  const x0=70,x1=980,yA=rep?352:352,X=v=>mix(x0,x1,(v-q[2])/(q[3]-q[2]));
  const gr=c.createLinearGradient(x0,0,x1,0);gr.addColorStop(0,'rgba(35,209,139,.25)');gr.addColorStop(1,'rgba(35,209,139,.6)');rond(x0,yA-9,x1-x0,18,9);c.fillStyle='rgba(255,255,255,.10)';c.fill();c.fillStyle=gr;c.fill();for(let i=0;i<=20;i++){c.fillStyle='rgba(255,255,255,'+(i%5?.25:.6)+')';c.fillRect(mix(x0,x1,i/20)-1,yA+13,2,i%5?8:14)}
  ecrit(valeur(q[2],q),x0-20,yA+46,22,GRIS,220,KB,'left');ecrit(valeur(q[3],q),x1+20,yA+46,22,GRIS,220,KB,'right');
  if(!rep){const n=la().length,f=la().filter(p=>p.nbOk).length;ecrit(f?f+' sur '+n+' ont validé':'Règle ton nombre sur ton téléphone, puis valide',525,456,26,GRIS);const u=.5+.5*Math.sin(T*.9);c.save();c.shadowColor='#23d18b';c.shadowBlur=20*U;c.fillStyle='#c9ffe6';c.beginPath();c.arc(mix(x0,x1,u),yA,13,0,TAU);c.fill();c.restore();ecrit('?',mix(x0,x1,u),yA-50,58,OR,0,KT);return}
  /* les candidats se posent sur la règle, puis le curseur monte jusqu'à la vérité */
  const P=s.L.slice().sort((a,b)=>a.nb-b.nb);if(!s.pl){let R=[-1e9,-1e9,-1e9];s.pl=new Map();for(const p of P){const x=X(p.nb);let k=R.findIndex(v=>x-v>46);if(k<0)k=R.indexOf(Math.min(...R));R[k]=x;s.pl.set(p.id,k)}}
  P.forEach((p,i)=>{const e=entree(t,.15+i*.06,.4),k=s.pl.get(p.id),x=X(p.nb),y=yA-34-k*40,g1=s.vu&&s.L[0]===p;if(e<=0)return;c.save();c.globalAlpha=clamp(e,0,1)*(s.vu&&!g1&&!p.gain?.5:1);c.strokeStyle=coul(p);c.lineWidth=2.5;c.beginPath();c.moveTo(x,yA-6);c.lineTo(x,y+14);c.stroke();avatar(p,x,mix(-40,y,Math.min(1,e)),g1?24:18);c.restore()});
  const k=doux((t-1)/(s.sus-1)),v=mix(q[2],q[1],k),x=X(v);c.save();c.strokeStyle=OR;c.lineWidth=5;c.shadowColor=OR;c.shadowBlur=24*U;c.beginPath();c.moveTo(x,yA-20);c.lineTo(x,yA+24);c.stroke();c.restore();
  const vi=s.vu?q[1]:q[4]<1?Math.round(v*20)/20:Math.round(v/q[4])*q[4],zx=clamp(x,200,850);if(t>.9){const ee=s.vu?1+.18*Math.exp(-(t-s.sus)*5):1;c.save();c.translate(zx,yA+72);c.scale(ee,ee);ecrit(valeur(q[4]<1?+vi.toFixed(2):vi,q),0,0,s.vu?52:40,s.vu?OR:BLANC,0,KT);c.restore()}
  if(s.vu){const a=doux((t-s.sus)*3);c.save();c.globalAlpha=a;const g=s.L[0];ecrit(s.mot,30,474,24,BLANC,340,KT,'left');const r=lignes(q[6],620,46,23,KB);r.L.forEach((l,i)=>ecrit(l,1020,474+(i-(r.L.length-1)/2)*r.z*1.1,r.z,OR,0,KB,'right'));c.restore()}},
mise(T,t,s){fondMur(T,undefined,1.3);entete('Thème '+(s.i+1)+' sur '+s.tot,'La mise secrète');chrono(s.D-t,s.D);const e=entree(t,.05,.5);ecrit('Le thème',525,130,30,GRIS);c.save();c.translate(525,212);c.scale(mix(.7,1,e),mix(.7,1,e));ecrit(THEMES[s.q[0]].toUpperCase(),0,0,100,BLANC,960,KT);c.restore();ecrit('Juste : tu gagnes ta mise. Faux : tu la perds.',525,300,31,'#eadcff',900);
  const L=la();ecrit(L.some(p=>p.mi>=0)?'Les jeux se font…':'Choisis ta mise sur ton téléphone',525,350,27,OR,0,KT);L.forEach((p,i)=>{const n=L.length,pas=Math.min(86,960/n),x=525+(i-(n-1)/2)*pas,on=p.mi>=0;avatar(p,x,414,Math.min(30,pas*.4),{gris:!on});if(on)jeton(x+Math.min(22,pas*.3),440,13)})},
classement(T,t,s){fondMur(T,undefined,1.2);const L=s.L.filter(o=>J.has(o.p.id)),n=L.length,deux=n>6,par=deux?Math.ceil(n/2):n,h=Math.min(72,362/Math.max(1,par)),k=doux((t-1)/1.1),lw=deux?492:900,y0=78+(366-h*par)/2;ecrit('LE CLASSEMENT',525,40,46,BLANC,0,KT);const maxi=Math.max(1,...L.map(o=>Math.max(o.a,o.b)));
  /* au-delà de six candidats, deux colonnes : les noms restent lisibles du canapé */
  const ou=i=>[deux?i<par?25:533:75,y0+(i%par)*h+h/2],place=r=>{const a=ou(Math.floor(r)),b=ou(Math.ceil(r)),f=r-Math.floor(r);return[mix(a[0],b[0],f),mix(a[1],b[1],f)]};
  L.slice().reverse().forEach(o=>{const i=L.indexOf(o),v=Math.round(mix(o.a,o.b,k)),e=entree(t,.1+o.ra*.05,.4),[x,y]=place(clamp(mix(Math.min(o.ra,n-1),i,k),0,n-1));c.save();c.translate(x+(1-Math.min(1,e))*-900,y);const pr=i===0&&k>.9;plaque(0,-h*.44,lw,h*.88,10,pr?['#c98a12','#6e4504']:['rgba(18,26,62,.94)','rgba(8,12,34,.94)'],pr?'#ffe7a8':alpha(coul(o.p),.7),2);c.fillStyle=alpha(coul(o.p),.28);rond(2,-h*.42,Math.max(4,(lw-4)*v/maxi),h*.84,9);c.fill();ecrit(String(i+1),30,0,h*.56,pr?'#fff':OR,46,KT);avatar(o.p,84,0,h*.37);ecrit(o.p.n,120,0,Math.min(38,h*.58),BLANC,deux?190:380,KB,'left');const d=o.ra-i,X=lw-(deux?166:262);if(d&&k>=1){c.fillStyle=d>0?VERT:ROUGE;const s2=d>0?-1:1;c.beginPath();c.moveTo(X,s2*h*.2);c.lineTo(X-h*.17,-s2*h*.13);c.lineTo(X+h*.17,-s2*h*.13);c.fill()}
    const dg=o.b-o.a;if(dg&&!deux)ecrit(pts(dg),lw-150,0,Math.min(27,h*.44),pr?BLANC:dg>0?'#a8f5c8':'#ffb3aa',0,KB,'right');ecrit(nb(v),lw-16,0,Math.min(42,h*.66),BLANC,deux?116:150,KT,'right');c.restore()});
  /* le bandeau d'information */
  c.save();c.beginPath();c.rect(0,452,1050,48);c.clip();c.fillStyle='#f2f4ff';c.fillRect(0,452,1050,48);c.font=KB+25+POL;const x=s.pub.join('   ◆   '),w=c.measureText(x).width;ecrit(x,1050-t*165,477,25,'#101a44',0,KB,'left');c.fillStyle='#d3202e';c.fillRect(0,452,136,48);ecrit('DIRECT',68,477,27,BLANC,0,KT);c.restore()},
finannonce(T,t){fondMur(T,'#ff6a2b',1.2);ecrit('LA FINALE',525,58,66,BLANC,0,KT);const F=G.fin;F.J.forEach((p,i)=>{const e=entree(t,.25+i*.3,.5),x=i?800:250;c.save();c.globalAlpha=clamp(e,0,1);c.translate((1-Math.min(1,e))*(i?200:-200),0);avatar(p,x,190,82);ecrit(p.n,x,302,50,i?'#a9caff':'#ffb7a6',400,KT);c.restore()});const v=entree(t,.7,.4);if(v>0){c.save();c.translate(525,190);c.scale(v,v);ecrit('contre',0,0,48,OR,0,KT);c.restore()}
  const pub=la().filter(p=>!F.J.includes(p));para('Bonne réponse : la cuve d’en face monte. La première qui explose a perdu.',525,372,960,72,31,'#ffeadd');if(pub.length)ecrit('Le public choisit son camp et répond aussi : il pousse la pression.',525,442,26,OR,960);else ecrit(F.J[1].bot?'La Régie connaît beaucoup de réponses. Pas toutes.':'Aucune seconde chance.',525,442,26,OR,960)},
duel(T,t,s){fondMur(T,'#ff6a2b',1);const rep=S.ph==='duelrep',F=G.fin;entete('Question '+F.nq,THEMES[s.q[0]]);if(!rep)chrono(s.D-t,s.D);para(s.q[2],rep?525:500,152,rep?970:900,150,54,BLANC);const v=rep&&s.vu,O={o:s.o,b:s.b,vu:v,tv:rep?s.sus+9:0,faces:v?facesPar():null},tt=rep?t+9:t;for(let i=0;i<4;i++)tuile(i,i%2?533:35,i<2?242:334,482,80,tt,O);
  if(v){const d=F.dP;ecrit('+'+Math.round(d[0]),40,456,40,'#ffb7a6',0,KT,'left');ecrit('+'+Math.round(d[1]),1010,456,40,'#a9caff',0,KT,'right');ecrit(s.ok[0]&&s.ok[1]?'Deux bonnes réponses : ça monte des deux côtés !':s.ok[0]?F.J[0].n+' met la pression !':s.ok[1]?F.J[1].n+' met la pression !':'Personne : tout le monde prend un coup de chaud.',525,456,29,OR,760,KT)}
  else if(!rep)F.J.forEach((f,i)=>ecrit(f.rep>=0?f.n+' a répondu':f.n+' réfléchit…',i?1015:35,456,26,f.rep>=0?OR:GRIS,440,KB,i?'right':'left'))},
boum(T,t,s){fondMur(T,s.i?'#4a8cff':'#ff5038',2);const e=rebond(t*3);c.save();c.translate(525+Math.sin(T*50)*8*Math.exp(-t*2),236);c.scale(e,e);ecrit('BOUM !',0,0,230,BLANC,980,KT);c.restore();ecrit('La cuve de '+G.fin.J[s.i].n+' a lâché',525,410,44,OR,960,KT)},
victoire(T,t,s){fondMur(T,'#ffb23d',2);const v=G.vainq,e=entree(t,.3,.6);c.save();c.translate(525,196);c.rotate(T*.25);for(let i=0;i<16;i++){c.rotate(TAU/16);c.fillStyle='rgba(255,214,110,.10)';c.beginPath();c.moveTo(0,0);c.lineTo(-60,-700);c.lineTo(60,-700);c.fill()}c.restore();avatar(v,525,190,128*Math.min(1.05,Math.max(.01,e)));ecrit(v.n.toUpperCase(),525,374,92,BLANC,960,KT);ecrit(v.bot?'gagne l’émission. C’est gênant pour tout le monde.':'gagne l’émission !'+(s.rec?' Nouveau record !':''),525,446,40,OR,960,KT)},
fin(T,t,s){fondMur(T,'#3f7bff',.8);const gg=G.gage&&G.dern,wG=gg?600:0;
  if(gg){plaque(28,24,592,452,18,['#fff6df','#f0d9a4'],'#c98a12',4);c.fillStyle='#b3151f';c.beginPath();c.moveTo(28,44);c.lineTo(430,44);c.lineTo(410,92);c.lineTo(28,92);c.fill();ecrit('La sentence du public',52,68.5,33,BLANC,360,KT,'left');avatar(G.dern,540,112,56);ecrit(G.dern.n,540,190,30,'#3a2205',150,KT);picto(G.gage[2],104,166,46);para(G.gage[0],166,152,290,86,46,'#8c1018',KT,'left',1);para(G.gage[1],324,326,540,190,40,'#2a1a08',KB,'center',1.14);ecrit('Classement général : bon dernier. Le public réclame son dû.',324,452,20,'#6b4a12',540)}
  /* le générique de fin défile */
  const x=gg?835:525,w=gg?380:900,L=s.gen,H0=L.map(l=>{const r=lignes(l[1],w,96,28,KB,1.02);return 50+r.L.length*r.z*1.02}),tot=H0.reduce((a,b)=>a+b,0)+260,y=500-((t*42+300)%tot);let Yc=y+40;c.save();const voile=Y=>clamp(Math.min((Y-14)/52,(492-Y)/40),0,1);L.forEach((l,i)=>{const Y=Yc;Yc+=H0[i];if(Y<-120||Y>560)return;c.globalAlpha=voile(Y);ecrit(l[0],x,Y,20,GRIS,w);const r=lignes(l[1],w,96,28,KB,1.02);r.L.forEach((q,j)=>{const e=Y+30+j*r.z*1.02;c.globalAlpha=voile(e);ecrit(q,x,e,r.z,BLANC,0,KB)})});c.restore()}};
VUES.qcmrep=(T,t,s)=>VUES.qcm(T,t,s);VUES.eclairrep=(T,t,s)=>VUES.eclair(T,t,s);VUES.nombrerep=(T,t,s)=>VUES.nombre(T,t,s);VUES.duelrep=(T,t,s)=>VUES.duel(T,t,s);
/* un gros buzzer rouge */
function dome(x,y,r,T){c.save();c.translate(x,y);c.fillStyle='#20242f';c.beginPath();c.ellipse(0,r*.62,r*1.28,r*.42,0,0,TAU);c.fill();const m=c.createLinearGradient(-r*1.2,0,r*1.2,0);m.addColorStop(0,'#5b6272');m.addColorStop(.3,'#e6eaf4');m.addColorStop(.6,'#8d95a6');m.addColorStop(1,'#3b404d');c.fillStyle=m;c.beginPath();c.ellipse(0,r*.5,r*1.16,r*.36,0,0,TAU);c.fill();const d=c.createRadialGradient(-r*.3,-r*.35,r*.08,0,0,r*1.15);d.addColorStop(0,'#ffb3a6');d.addColorStop(.25,'#ff4a38');d.addColorStop(.75,'#c3130f');d.addColorStop(1,'#5e0405');c.shadowColor='rgba(255,60,40,'+(.55+.3*Math.sin(T*5))+')';c.shadowBlur=34*U;c.fillStyle=d;c.beginPath();c.moveTo(-r,r*.42);c.bezierCurveTo(-r,-r*.95,r,-r*.95,r,r*.42);c.ellipse(0,r*.42,r,r*.28,0,0,PI);c.fill();c.shadowBlur=0;c.fillStyle='rgba(255,255,255,.35)';c.beginPath();c.ellipse(-r*.28,-r*.3,r*.34,r*.15,-.35,0,TAU);c.fill();c.restore()}
function jeton(x,y,r){c.save();c.translate(x,y);c.fillStyle='#b265ff';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.lineWidth=r*.28;c.strokeStyle='#fff';c.setLineDash([r*.5,r*.55]);c.beginPath();c.arc(0,0,r*.84,0,TAU);c.stroke();c.setLineDash([]);c.fillStyle='#2a0f4a';c.beginPath();c.arc(0,0,r*.52,0,TAU);c.fill();c.restore()}
/* les pictogrammes des gages, tracés à la main */
function picto(n,x,y,r){c.save();c.translate(x,y);c.fillStyle='#8c1018';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();c.strokeStyle=c.fillStyle='#fff6df';c.lineWidth=r*.11;c.lineCap=c.lineJoin='round';const s=r/50,l=(...p)=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(q[0]*s,q[1]*s):c.moveTo(q[0]*s,q[1]*s));c.stroke()},o=(a,b,q,f)=>{c.beginPath();c.arc(a*s,b*s,q*s,0,TAU);f?c.fill():c.stroke()};
  const D={micro(){c.beginPath();c.roundRect(-10*s,-30*s,20*s,36*s,10*s);c.fill();c.beginPath();c.arc(0,0,20*s,.15,PI-.15);c.stroke();l([0,20],[0,31]);l([-11,31],[11,31])},
    meteo(){o(-8,-8,12,1);for(let i=0;i<8;i++){const a=i/8*TAU;l([-8+Math.cos(a)*18,-8+Math.sin(a)*18],[-8+Math.cos(a)*24,-8+Math.sin(a)*24])}c.beginPath();c.arc(4*s,16*s,10*s,0,TAU);c.arc(17*s,12*s,12*s,0,TAU);c.arc(27*s,18*s,8*s,0,TAU);c.fill()},
    vente(){c.beginPath();c.moveTo(-28*s,-6*s);c.lineTo(-4*s,-28*s);c.lineTo(28*s,-22*s);c.lineTo(24*s,8*s);c.lineTo(0,30*s);c.closePath();c.stroke();o(15,-12,4,1);l([-10,2],[6,16])},
    jumelles(){o(-14,8,13);o(14,8,13);l([-18,-6],[-12,-24],[-4,-24]);l([18,-6],[12,-24],[4,-24])},note(){o(-12,18,9,1);o(16,12,9,1);l([-4,18],[-4,-22],[24,-28],[24,12])},
    trophee(){c.beginPath();c.moveTo(-16*s,-26*s);c.lineTo(16*s,-26*s);c.quadraticCurveTo(16*s,8*s,0,10*s);c.quadraticCurveTo(-16*s,8*s,-16*s,-26*s);c.fill();c.beginPath();c.arc(-18*s,-14*s,9*s,PI*.5,PI*1.5);c.stroke();c.beginPath();c.arc(18*s,-14*s,9*s,-PI*.5,PI*.5);c.stroke();l([0,10],[0,24]);l([-14,27],[14,27])},
    ralenti(){l([-6,-20],[-26,0],[-6,20]);l([20,-20],[0,0],[20,20])},coeur(){c.beginPath();c.moveTo(0,26*s);c.bezierCurveTo(-44*s,-6*s,-18*s,-38*s,0,-14*s);c.bezierCurveTo(18*s,-38*s,44*s,-6*s,0,26*s);c.fill()},
    bobine(){o(0,0,27);o(0,0,4,1);for(let i=0;i<5;i++){const a=i/5*TAU-PI/2;o(Math.cos(a)*15,Math.sin(a)*15,5.5,1)}},etoile(){c.beginPath();for(let i=0;i<10;i++){const a=i/10*TAU-PI/2,q=(i%2?12:29)*s;c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}c.closePath();c.fill()},
    talon(){c.beginPath();c.moveTo(-28*s,-22*s);c.quadraticCurveTo(-18*s,4*s,8*s,10*s);c.quadraticCurveTo(28*s,14*s,30*s,24*s);c.lineTo(4*s,24*s);c.quadraticCurveTo(-10*s,20*s,-18*s,4*s);c.lineTo(-20*s,26*s);c.lineTo(-26*s,26*s);c.closePath();c.fill()},
    toque(){c.beginPath();c.arc(-14*s,-10*s,12*s,0,TAU);c.arc(0,-17*s,14*s,0,TAU);c.arc(14*s,-10*s,12*s,0,TAU);c.fill();c.fillRect(-15*s,-6*s,30*s,22*s);l([-15,25],[15,25])},mains(){for(const q of[-1,1]){c.save();c.scale(q,1);c.beginPath();c.roundRect(5*s,-4*s,18*s,26*s,8*s);c.fill();for(let i=0;i<4;i++){c.beginPath();c.roundRect((5+i*4.7)*s,-22*s+Math.abs(i-1.5)*3*s,3.8*s,24*s,2*s);c.fill()}c.restore()}},
    eclair(){c.beginPath();c.moveTo(6*s,-32*s);c.lineTo(-18*s,4*s);c.lineTo(-2*s,4*s);c.lineTo(-8*s,32*s);c.lineTo(18*s,-6*s);c.lineTo(2*s,-6*s);c.closePath();c.fill()}};(D[n]||D.micro)();c.restore()}

/* ---------- le bandeau des candidats ---------- */
function bandeau(T){repere(g.ban,956,90);c.fillStyle='#04060f';c.fillRect(0,0,956,90);const L=tousJ(),n=L.length,a=MANCHES[S.m].a;
  if(!n){ecrit('LES CANDIDATS ENTRENT ICI',478,45,34,alpha('#8fa4ff',.55+.25*Math.sin(T*2)),0,KT);return}
  if(G.fin&&(S.ph==='duel'||S.ph==='duelrep'||S.ph==='finannonce'||S.ph==='boum')){const F=G.fin,P=L.filter(p=>!F.J.includes(p));for(const i of[0,1]){const v=c.createLinearGradient(i?478:0,0,i?956:478,0);v.addColorStop(i?0:1,'rgba(0,0,0,0)');v.addColorStop(i?1:0,i?'rgba(40,100,255,.55)':'rgba(255,60,35,.55)');c.fillStyle=v;c.fillRect(i?478:0,0,478,90);const C=P.filter(p=>p.camp===i);C.forEach((p,k)=>{const x=i?926-k*Math.min(74,440/C.length):30+k*Math.min(74,440/C.length);avatar(p,x,p.rep>=0||S.ph!=='duel'?36:42,25,{gris:S.ph==='duel'&&p.rep<0});if(C.length<6)ecrit(p.n,x,77,15,BLANC,70)})}
    const N=P.filter(p=>p.camp<0);if(N.length)ecrit('Le public choisit son camp…',478,45,26,OR,0,KT);else if(!P.length)ecrit(F.J[0].n+' contre '+F.J[1].n,478,45,30,BLANC,440,KT);return}
  const cw=Math.min(250,956/n),x0=(956-cw*n)/2,serre=cw<150,lead=classes()[0];
  L.forEach((p,i)=>{const x=x0+i*cw,d=S.d,on=S.ph==='attente'?p.pret:S.ph==='qcm'?p.rep>=0:S.ph==='nombre'?p.nbOk:S.ph==='mise'?p.mi>=0:S.ph==='buzz'?d.qui===p:p.su&&(S.ph!=='fin');const v=c.createLinearGradient(0,0,0,90);v.addColorStop(0,on?fonce(a,.75):'#10173a');v.addColorStop(1,on?fonce(a,.30):'#070a1c');rond(x+3,4,cw-6,82,10);c.fillStyle=v;c.fill();c.lineWidth=on?3:1.5;c.strokeStyle=on?'#fff':alpha(coul(p),.55);c.stroke();
    const ex=S.ph==='buzz'&&d.ex.has(p.id),g2=S.ph.endsWith('rep')&&p.gain&&(d.vu===undefined||d.vu),s=S.ph==='attente'?(p.pret?'Prêt !':'Pas prêt'):g2?pts(p.gain):nb(p.sc),cs=g2?(p.gain>0?VERT:'#ff8a7d'):S.ph==='attente'?(p.pret?VERT:GRIS):p===lead&&n>1&&p.sc?OR:'#d5dcf5';c.save();if(ex||p.abs)c.globalAlpha=.45;
    if(serre){avatar(p,x+cw/2,30,23);ecrit(p.n,x+cw/2,62,16,BLANC,cw-10);ecrit(p.abs?'absent':s,x+cw/2,78,14.5,cs,cw-10)}else{avatar(p,x+42,45,31);ecrit(p.n,x+82,32,25,BLANC,cw-92,KB,'left');ecrit(p.abs?'absent':s,x+82,62,27,cs,cw-92,KT,'left')}
    if(p.gel){c.fillStyle='rgba(170,230,255,.55)';rond(x+3,4,cw-6,82,10);c.fill();ecrit('GIVRÉ',x+cw/2,45,Math.min(24,cw*.22),'#06314a',0,KT)}c.restore()})}

/* ---------- par-dessus : cuves, éclats, confettis, flashs du public, volet ---------- */
function cuves(T){if(G.plan!=='finale'||!G.fin||STUDIO.etat.plan!=='finale')return;const F=G.fin;c.setTransform(1,0,0,1,0,0);
  g.plaques.forEach((r,i)=>{const p=F.J[i];repere(r,260,110);c.fillStyle='#05070f';c.fillRect(0,0,260,110);const v=c.createLinearGradient(0,0,0,110);v.addColorStop(0,i?'#17469e':'#9e2416');v.addColorStop(1,i?'#081a40':'#3c0a05');rond(4,4,252,102,10);c.fillStyle=v;c.fill();const gauche=26,W2=208;ecrit(p.n,130,34,34,BLANC,W2,KT);const P=Math.round(Math.min(100,mix(F.aff?.[i]??F.P[i],F.P[i],1))),h=P>75&&T*3%1<.5;ecrit(P+' %',130,78,40,h?ROUGE:P>50?OR:BLANC,W2,KT)});
  c.setTransform(1,0,0,1,0,0);
  /* sous forte pression, le verre se fend */
  g.cuves.forEach((r,i)=>{const P=F.P[i];if(P<68||S.ph==='boum'&&S.d.i===i)return;c.save();c.strokeStyle='rgba(255,255,255,'+clamp((P-66)/50,.15,.6)+')';c.lineWidth=Math.max(1,H*.0016);let q=7*i+3;const al=()=>{q=(q*16807)%2147483647;return q/2147483647};for(let k=0;k<(P-62)/8;k++){let x=r[0]+r[2]*(.2+.6*al()),y=r[1]+r[3]*(.2+.6*al());for(let b=0;b<3;b++){let a=al()*TAU,xx=x,yy=y;c.beginPath();c.moveTo(x,y);for(let s=0;s<4;s++){a+=(al()-.5)*1.1;xx+=Math.cos(a)*r[2]*.07;yy+=Math.sin(a)*r[2]*.07;c.lineTo(clamp(xx,r[0],r[0]+r[2]),yy)}c.stroke()}}c.restore()})}
let part_=[],conf=[],flashs=[];
function eclats(i){taille();const G2=STUDIO.geometrie(W,H),r=G2.cuves[i]||[W*.1,H*.2,W*.1,H*.4],col=i?['#4a8cff','#9cc4ff','#ffffff']:['#ff5038','#ffb08f','#ffffff'];part_=[...Array(170)].map((_,k)=>{const a=Math.random()*TAU,v=H*rnd(.25,1.25);return{x:r[0]+r[2]*Math.random(),y:r[1]+r[3]*Math.random(),vx:Math.cos(a)*v+(i?-1:1)*H*.12,vy:Math.sin(a)*v-H*.35,r:Math.random()*6,w:rnd(-9,9),s:H*rnd(.004,.022),c:col[k%3],verre:k%3!==0,t:0}})}
function confettis(){conf=[...Array(230)].map((_,i)=>({x:Math.random()*W,y:-Math.random()*H*1.2,v:H*rnd(.14,.34),r:Math.random()*6,w:rnd(.7,1.4),c:['#ffc94d','#ff5a8a','#4a8cff','#3ddc84','#ffffff'][i%5]}))}
function dessus(T,dt){c.setTransform(1,0,0,1,0,0);
  if(part_.length){for(const p of part_){p.t+=dt;p.vy+=H*1.5*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.w*dt;c.save();c.translate(p.x,p.y);c.rotate(p.r);c.globalAlpha=clamp(2.6-p.t,0,1)*(p.verre?.75:.95);c.fillStyle=p.c;c.beginPath();if(p.verre){c.moveTo(-p.s,-p.s*.4);c.lineTo(p.s*1.1,-p.s*.8);c.lineTo(p.s*.3,p.s)}else c.arc(0,0,p.s*.7,0,TAU);c.fill();c.restore()}part_=part_.filter(p=>p.t<2.6&&p.y<H*1.1)}
  if(conf.length){for(const q of conf){q.y+=q.v*dt;q.r+=dt*3;c.save();c.translate(q.x+Math.sin(q.r)*H*.02,q.y);c.rotate(q.r);c.scale(1,Math.cos(q.r*1.7));c.fillStyle=q.c;c.fillRect(-H*.006*q.w,-H*.011*q.w,H*.012*q.w,H*.022*q.w);c.restore()}conf=conf.filter(q=>q.y<H+20)}
  /* les appareils photo du public, dans le plan large */
  if(STUDIO.etat.plan==='large'&&Math.random()<dt*G.applau*16){const G2=g,y=G2.v[1]*H+G2.v[3]*H*rnd(.86,.98);flashs.push({x:W*(Math.random()<.5?rnd(.0,.42):rnd(.58,1)),y,t:T})}
  c.globalCompositeOperation='lighter';flashs=flashs.filter(f=>{const k=1-(T-f.t)*7;if(k<=0)return false;const r=H*.05*k,q=c.createRadialGradient(f.x,f.y,0,f.x,f.y,r);q.addColorStop(0,'rgba(255,255,255,'+k+')');q.addColorStop(.25,'rgba(210,225,255,'+k*.4+')');q.addColorStop(1,'rgba(190,210,255,0)');c.fillStyle=q;c.fillRect(f.x-r,f.y-r,r*2,r*2);return true});c.globalCompositeOperation='source-over';
  const v=G.vol;if(v){const k=(T-v.t)/.95;if(k>=.42&&!v.fait){v.fait=true;v.f()}if(k>=1){G.vol=null;return}
    const a=k<.42?doux(k/.42):1,b=k>.52?doux((k-.52)/.48):0,p=H*.32,x0=-p+(W+2*p)*b,x1=-p+(W+2*p)*a;[['#0a1030',0],[v.a,.05],[OR,.10]].forEach(([col,r],i)=>{const e=W*r*1.1;c.fillStyle=col;c.beginPath();const A=x0+(b?e*.4:0),B=x1+(b?0:-0)+(a<1?e:0);c.moveTo(A+p,0);c.lineTo(B+p,0);c.lineTo(B-p,H);c.lineTo(A-p,H);c.fill();if(i<2)return});
    c.fillStyle='#0a1030';c.beginPath();const A=x0+W*.03*(b?1:0),B=x1-W*.03*(a<1?1:0);if(B>A){c.moveTo(A+p,0);c.lineTo(B+p,0);c.lineTo(B-p,H);c.lineTo(A-p,H);c.fill();if(a>.92&&b<.1&&logo){const w=W*.4,h=w*logo.height/logo.width;c.drawImage(logo,(W-w)/2,(H-h)/2,w,h)}}}}
/* au sol, ceux d'en face lisent aussi : un rappel retourné, en bas de l'image */
function rappel(T){if(MUR)return;const d=S.d,x=S.ph==='attente'?'Scannez pour jouer : code '+code:S.ph==='qcm'||S.ph==='duel'?d.q[2]:S.ph==='nombre'?d.q[0]:S.ph==='buzz'&&d.n?d.q[1+d.n]:S.ph==='mise'?'Thème : '+THEMES[d.q[0]]:S.ph==='qcmrep'||S.ph==='duelrep'?(d.vu?d.o[d.b]:''):S.ph==='buzzrep'?d.q[0]:S.ph==='nombrerep'?(d.vu?valeur(d.q[1],d.q):''):S.ph==='annonce'?MANCHES[S.m].t:'';if(!x)return;const bas=g.ban[1]+g.ban[3],h=Math.min(H*.09,Math.max(H-bas-6,H*.055));c.setTransform(1,0,0,1,W/2,H-h/2-4);c.rotate(PI);c.fillStyle='rgba(3,6,18,.92)';rond(-W*.42,-h/2,W*.84,h,h*.25);c.fill();const r=lignes(x,W*.8,h*.9,h*.46,KB,1.05);r.L.forEach((l,i)=>ecrit(l,0,(i-(r.L.length-1)/2)*r.z*1.05,r.z,BLANC))}
function dessine(T,dt){g=STUDIO.geometrie(W,H);U=g.mur[3]/500;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H);if(!STUDIO.possible()){const f=c.createLinearGradient(0,0,0,H);f.addColorStop(0,'#0a1030');f.addColorStop(1,'#02040c');c.fillStyle=f;c.fillRect(0,0,W,H)}
  const s=S.d,t=T-S.t0;
  repere(g.mur,1050,500);c.save();c.beginPath();c.rect(0,0,1050,500);c.clip();(VUES[S.ph]||VUES.attente)(T,t,s);if(S.ph!=='attente'&&S.ph!=='fin')ruban(T);c.restore();bandeau(T);diodes();cuves(T);rappel(T);dessus(T,dt)}

/* ---------- boutons, relais, boucle ---------- */
function boutons(){$('manche').textContent='Manche de départ : '+(REGL.m===5?'finale':REGL.m+1);$('duree').textContent='Émission : '+DUREES[REGL.d][0].toLowerCase();$('niveau').textContent='Questions : '+NIVEAUX[REGL.n][0].toLowerCase()}
$('manche').onclick=()=>regle('m');$('duree').onclick=()=>regle('d');$('niveau').onclick=()=>regle('n');boutons();
$('plein').onclick=()=>{SONS.demarre();const e=document.documentElement;if(!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').blur()};
addEventListener('pointerdown',()=>SONS.demarre());addEventListener('keydown',()=>SONS.demarre());
$('nouveau').onclick=()=>{code=gen();ls('gp_code',code);location.reload()};
let cal=0;const montre=()=>{document.body.classList.remove('calme');clearTimeout(cal);cal=setTimeout(()=>document.body.classList.add('calme'),3500)};addEventListener('mousemove',montre);montre();
/* touches communes de Geogame : flèche droite = la suite, flèche gauche = la manche précédente */
addEventListener('load',()=>setTimeout(()=>{if(window.GEOGAME&&GEOGAME.commandes)GEOGAME.commandes({actif:()=>true,suite,retour,nom:()=>S.ph==='attente'?'Lancer la partie':S.ph==='fin'?'Nouvelle émission':'Passer'});
  else addEventListener('keydown',e=>{if(e.target.closest?.('input,select,textarea'))return;if(e.key==='ArrowRight'){e.preventDefault();suite()}else if(e.key==='ArrowLeft'){e.preventDefault();retour()}})},400));
listeRelais().forEach((u,i)=>brancheRelais(u,[SUJET+code+'/j/+'],recoit,e=>{if(e==='ok'){if(relaisOk<0)relaisOk=i}else if(e==='coupe'&&relaisOk===i)relaisOk=-1}));
let der=now(),derE=0;function boucle(){const T=now(),dt=Math.min(.1,Math.max(0,T-der));der=T;try{tick(T,dt);dessine(T,dt);STUDIO.dessine(T,hud)}catch(e){if(T-derE>2){derE=T;console.error(e)}}
  if(!window.__pause)requestAnimationFrame(boucle)}
/* l'onglet caché ralentit les images : le jeu continue quand même de compter */
setInterval(()=>{if(document.hidden)tick(now(),.25)},250);
Promise.all([document.fonts.load('italic 800 40px Kanit'),document.fonts.load('600 40px Kanit')]).catch(()=>{}).then(()=>{cacheP.clear();$('charge')?.remove();STUDIO.lumiere('attente');STUDIO.charge().then(()=>{cacheP.clear();if(G.plan!==STUDIO.etat.plan)STUDIO.plan(G.plan)}).catch(e=>console.error(e));G.plan='face';boucle();
  /* le plan de face arrive en deuxième : on y passe dès qu'il est chargé */
  const f=setInterval(()=>{if(STUDIO.charges().includes('face')){clearInterval(f);if(S.ph==='attente')STUDIO.plan('face')}},120)});
SONS.boucle('salle',.4);
window.__ecran={tick,dessine,get code(){return code},get relaisOk(){return relaisOk},J,S,G,REGL,MANCHES,suite,retour,emission,accueil,etape,va,avance:s=>{decal+=s},now,QCM,nouveau,neuf,vierge,classes,la,STUDIO,mises,image:(T)=>{const t=T??now();tick(t,.05);dessine(t,.05);STUDIO.dessine(t,hud)}};
}
