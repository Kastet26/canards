/* La hotte qui n'existe plus : ce qui se passe, et quand. Calme la plupart du temps, un grand moment de temps en temps, et les téléphones par-dessus.
   VIE.pas(dt) avance d'un instant, VIE.etat est ce que MONDE.image() dessine. Un moment est une fonction génératrice : elle rend la main à chaque image avec yield. */
'use strict';
const VIE=(()=>{
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,al=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a),pi=L=>L[Math.random()*L.length|0],nor=a=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
const MONDES=['espace','ocean','lave','foret','horloge'];
const E={t:0,rest:0,mur:0,ouvert:0,trem:0,tete:0,garde:0,fente:0,joint:0,succion:0,tour:0,boum:0,filets:0,lueur:0,eclat:0,onde:0,pl:[.45,.04],incl:[0,0],deriv:[0,0],derive:[0,0],oeil:[0,0],zoomP:1,dim:0,td:0,palette:null,voeu:null,medu:null,seul:null,heure:0,horl:0,nuit:1};
const API={son:()=>{},prevenu:()=>{},pret:k=>k===0,heure:()=>Date.now()+decal};let decal=0;
const son=(n,v)=>API.son(n,v);
/* les ciels (ciel_ : l'image, voir ciel.js ; ciel : la lumière qu'ils envoient sur la cuisine) et les planètes qui y passent */
const CIEUX=[{ciel_:0,ciel:[.20,.44,1.]},{ciel_:1,ciel:[.34,.44,.95]},{ciel_:2,ciel:[.46,.40,.95]},{ciel_:3,ciel:[.42,.48,1.]}];
const PLANETES=[{pa1:[.42,.23,.11],pa4:[.70,.46,.26],pa2:[.90,.74,.52],pa3:[.99,.94,.84],anneau:1,axe:[.30,-.36],graine:0},
 {pa1:[.05,.17,.38],pa4:[.12,.36,.62],pa2:[.38,.68,.88],pa3:[.90,.97,1.],anneau:1,axe:[-.34,-.30],graine:.37},
 {pa1:[.36,.12,.07],pa4:[.68,.32,.17],pa2:[.90,.66,.46],pa3:[1.,.93,.84],anneau:0,axe:[.12,-.20],graine:.62},
 {pa1:[.05,.26,.27],pa4:[.13,.47,.45],pa2:[.52,.82,.72],pa3:[.95,1.,.90],anneau:1,axe:[.44,-.26],graine:.15},
 {pa1:[.22,.10,.33],pa4:[.45,.24,.55],pa2:[.80,.60,.82],pa3:[1.,.92,.96],anneau:0,axe:[-.20,-.24],graine:.8}];
/* ---------- les réglages ---------- */
const RYTHME=[{ferme:[80,140],ouvert:[600,900],petit:[30,55],dim:[80,120]},{ferme:[35,65],ouvert:[260,420],petit:[16,32],dim:[60,90]},{ferme:[12,25],ouvert:[70,120],petit:[9,18],dim:[35,55]}];
let reg={rythme:1,monde:'auto',mur:true};const ry=()=>RYTHME[reg.rythme]||RYTHME[1];
let phase='ferme',tPhase=0,duree=20,S=null,acte='',suite=[],planete=0,tPl=0,tPetit=8,tLigne=9,dernierDim=0,dernierGrand='',ouvAuto=0,claque=0,iCiel=0,iPla=0;
/* ---------- les téléphones ---------- */
const pinces=new Map(),pentes=new Map(),tireurs=new Map(),voeux=[];let main=0,mainV=0,penX=0,penY=0,besoin=5,vV=null,tV=0,nTire=0,tTire=0,chrono=0,livre=[];
function pince(v,id='x'){pinces.set(id,[cl(v),chrono])}
function lache(id='x'){pinces.delete(id)}
function penche(x,y,id='x'){pentes.set(id,[cl(x,-1,1),cl(y,-1,1),chrono])}
function tire(on,id='x'){if(on)tireurs.set(id,chrono);else tireurs.delete(id)}
function voeu(nom,o={}){nom=String(nom||'').trim().slice(0,16);if(!nom)return false;if(voeux.length>=24)return false;voeux.push({nom,...o});if(!o.rappel&&!o.libre){livre=livre.filter(n=>n!==nom);livre.push(nom);if(livre.length>200)livre.shift()}return voeux.length}
/* ---------- petits outils des moments ---------- */
const vers=(k,c,v,dt)=>{E[k]+=(c-E[k])*(1-Math.exp(-dt*v))};
function*dure(s,f){let k=0;while(k<s){const dt=yield;k+=dt;if(f)f(Math.min(k,s),dt)}}
function change(p,d){phase=p;tPhase=0;duree=d??1e9;API.prevenu()}
function finMoment(){acte='';S=null;API.prevenu()}
function lance(n,g){S=g;acte=n;S.next();API.prevenu()}
function ferme(){E.dim=0;E.medu=null;E.boum=0;E.succion=0;E.tour=0;E.seul=null;E.t=al(3,40);E.deriv=[al(0,6),0];tPl=1e9;change('ferme',al(...ry().ferme));ouvAuto=0;E.ouvert=0;tLigne=al(6,14)}
/* le claquement : tout est revenu d'un coup */
function*coup(){son('claque');E.ouvert=0;ouvAuto=0;ferme();yield*dure(2.2,k=>{E.eclat=Math.exp(-k*3.4);E.onde=k<1.6?k*2.4:0;E.rest=.34+.21*ss(0,.5,k);E.mur=.5});E.eclat=E.onde=0}
/* ---------- les moments ---------- */
const SC={
 /* une ligne de lumière suit les bords de la hotte */
 *ligne(){son('ligne');yield*dure(9.4,k=>{E.tete=.01+k*.62;E.garde=ss(0,.6,k)*(1-ss(7.4,9.4,k));E.joint=k>5?cl((k-5)/4.4)*.99:0});E.tete=E.garde=E.joint=0},
 /* quelque chose pousse derrière la hotte, une fente s'éclaire, puis plus rien */
 *fremit(){son('fremit');yield*dure(4.2,k=>{const f=ss(0,.8,k)*(1-ss(2.6,4,k));E.fente=f*(.5+.5*Math.sin(k*5)**2);E.trem=f*.55});E.fente=E.trem=0},
 /* la lumière fait le tour, puis les pans se plient */
 *ouvre(dim){dim=choisitMonde(dim);if(phase!=='ferme'){return}E.dim=dim;E.td=al(4,30);if(dim===1)meduses(0);nouvelleplanete(true);if(!dim){tPl=al(58,88);planete=0}
  son('ligne');yield*dure(7.4,k=>{E.tete=.01+k*.98;E.garde=1-ss(5.4,7.2,k);E.fente=ss(3.8,5.4,k)*(1-ss(6,7.4,k));E.trem=ss(4.4,5.4,k)*(1-ss(5.7,6.6,k));if(k>5.4&&!claque){claque=1;son('ouvre')}if(k>5.6)ouvAuto=ss(5.6,7.4,k)*.35});claque=0;E.tete=E.garde=E.fente=E.trem=0;
  change('ouvert',al(...ry().ouvert)*(dim?.55:1));yield*dure(3.2,k=>{ouvAuto=mix(.35,1,ss(0,3.2,k))});tPetit=al(...ry().petit)},
 *referme(){son('papier');const a=ouvAuto;yield*dure(1.6,k=>{ouvAuto=a*(1-Math.pow(k/1.6,2.2))});yield*coup()},
 /* le vide aspire la cuisine, puis tout revient */
 *aspire(){if(E.dim)return;son('vent');yield*dure(11.5,(k,dt)=>{vers('ouvert',1,3,dt);ouvAuto=1;E.succion=k;E.filets=ss(.5,3,k)*(1-ss(9.5,11.5,k));vers('mur',.95,1.2,dt);const n=Math.floor(k*9);if(k>2.2&&k<9&&n!==claque){claque=n;son('carreau',al(.3,1))}});claque=0;change('aspire',1e9);E.filets=0;
  yield*dure(al(35,60)*(reg.rythme===2?.6:1),(k,dt)=>{E.succion=Math.min(14.5,E.succion+dt);E.tour+=dt;vers('mur',.45,.5,dt)});
  son('retour');const tr=E.tour;yield*dure(1.75,k=>{k/=1.75;E.succion=14.5*(1-Math.pow(k,1.25));E.tour=tr*(1-ss(0,.8,k));ouvAuto=1-ss(.55,1,k)});yield*coup()},
 /* tout explose : on tombe dans une autre dimension */
 *explose(dim){dim=choisitDim(dim);const deja=E.dim&&E.boum>2;son('charge');yield*dure(deja?.6:1.3,k=>{E.lueur=.7*ss(0,1.2,k);if(!deja){ouvAuto=Math.max(ouvAuto,ss(0,1.2,k));E.trem=ss(0,.9,k)*(1-ouvAuto)}});son('boum');dernierDim=dim;E.dim=dim;E.td=dim===2?3:dim===1?20:al(5);E.succion=0;E.tour=0;E.seul=null;E.trem=0;ouvAuto=1;E.ouvert=1;if(dim===1)meduses(1);change('dim',1e9);
  yield*dure(6,(k,dt)=>{E.boum=deja?9:k*(k<4?1:1);E.eclat=1.35*Math.exp(-k*4);E.onde=k<1.3?k*2.6:0;E.lueur=.7*Math.exp(-k*2);vers('rest',.08,3,dt);vers('mur',.12,3,dt)});E.boum=9;E.eclat=E.onde=E.lueur=0;change('dim',al(...ry().dim))},
 /* et tout se reconstruit d'un claquement */
 *rebatit(){son('retour');const m=E.medu;E.boum=1.6;yield*dure(1,k=>{E.boum=1.6*(1-k*k);ouvAuto=1-ss(.45,1,k);E.ouvert=ouvAuto;if(m)m.forEach(q=>q.f*=.92)});yield*coup()},
 /* ----- petits moments, hotte ouverte ----- */
 *filante(){const h=al(60,150),a=[al(860,1040),al(30,90)],b=[al(150,320),h+al(150,220)];son('filante',.6);yield*dure(1.25,k=>{const u=k/1.25;if(!vV)E.voeu={fo:ss(0,.08,u)*(1-ss(.8,1,u)),p:[mix(a[0],b[0],u),mix(a[1],b[1],u*.6+u*u*.4)],d:[b[0]-a[0],(b[1]-a[1])*(.6+.8*u)],force:0,ecrit:0}});if(!vV)E.voeu=null},
 *curieux(){const L=MONDE.morceaux.filter(m=>m.k==='c'&&m.c[1]>.62&&m.c[0]>.30&&m.c[0]<1.05&&m.c[1]<1.1);if(!L.length)return;const m=pi(L);son('carreau',.5);yield*dure(7.5,k=>{E.seul={i:m.i,k:k/7.5}});E.seul=null;son('clic')},
 *souvenir(){if(livre.length)voeu(pi(livre),{rappel:true});yield},
 *pluie(){for(let i=0;i<7;i++){yield*SC.filante();yield*dure(al(.05,.5))}},
 /* ----- minuit : l'horloge géante, le compte à rebours, puis les noms de tous ----- */
 *minuit(h,an){voeux.length=0;vV=null;E.voeu=null;while(API.heure()<h-95e3)yield;if(E.dim!==4||E.boum<4)yield*SC.explose(4);duree=1e9;let vu=99;while(API.heure()<h){const r=Math.ceil((h-API.heure())/1000);if(r<=10&&r!==vu&&r>0){vu=r;tChiffre=0;son('gong',r)}if(r<=10&&r>0){tChiffre+=yield;E.lueur=.5*(1-r/10);E.voeu={fo:0,force:ss(0,.10,tChiffre)*(1-ss(.72,.98,tChiffre)),ecrit:1.4,p:null,nom:String(r),encre:[1.,.86,.52]}}else yield}
  son('boum');son('fete');E.dim=0;planete=0;tPl=60;E.palette={...CIEUX[0],...PLANETES[0]};change('fete',1e9);const tx=['Bonne année',an];yield*dure(3,k=>{E.voeu=null;E.eclat=1.6*Math.exp(-k*2.6);E.onde=k<1.4?k*2.4:0;E.lueur=0;E.boum=9});E.eclat=E.onde=0;
  for(const x of tx){voeu(x,{libre:true,long:true});}while(voeux.length||vV)yield;const noms=livre.slice(-40);for(const n of noms){voeu(n,{rappel:true})}yield*dure(4);while(voeux.length||vV)yield;yield*SC.pluie();yield*SC.rebatit()}};
let tChiffre=0;
/* ---------- choix ---------- */
const dispo=()=>[1,2,3,4].filter(k=>API.pret(k));
function choisitDim(d){const L=dispo();if(d&&L.includes(d))return d;if(!L.length)return 4;suite=suite.filter(k=>L.includes(k)&&k!==E.dim);if(!suite.length)suite=L.filter(k=>k!==E.dim).map(v=>[al(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]).sort((a,b)=>(a===dernierDim)-(b===dernierDim));return suite.shift()??L[0]}
function choisitMonde(d){if(d!==undefined&&d!==null)return d&&!API.pret(d)?0:d;const m=MONDES.indexOf(reg.monde);if(m>=0)return API.pret(m)?m:0;return Math.random()<.24&&dispo().length?choisitDim():0}
function nouvelleplanete(n){if(n)iCiel=(iCiel+1+(al(CIEUX.length-1)|0))%CIEUX.length;iPla=(iPla+1+(al(PLANETES.length-1)|0))%PLANETES.length;E.palette={...CIEUX[iCiel],...PLANETES[iPla]};E.zoomP=al(.75,1.12);planete=0;plY=al(.015,.075)}
let plY=.04;const MED=[];
function meduses(sortie){MED.length=0;for(let i=0;i<6;i++)MED.push({a:al(6.28),x:-.55+(i%3)*.72+al(-.12,.12)+(i<3?0:.36),y:[.55,.05,.70,.2,.6,.0][i]+al(-.1,.1),z:i<3?al(3.0,3.5):al(4.6,6.8),r:i<3?al(.12,.19):al(.16,.26),d:sortie?1+i*1.1:0,v:al(.05,.09)});E.medu=[]}
function nageMeduses(){if(E.dim!==1||!MED.length)return;const s=Math.sin;E.medu=MED.map((m,i)=>{const T=E.td*m.v*4+m.a,av=ss(m.d,m.d+3.5,tPhase+E.boum*0+(phase==='ouvert'?9:0)),dz=i<3?mix(5.2,m.z+.35*s(T*.7),av):m.z+.4*s(T*.5),dx=m.x*(i<3?av:1)+.24*s(T*.8)+.08*s(T*2.1),dy=m.y+.22*s(T*.6+1)+.03*s(E.td*2.6+i*2.1),vx=Math.cos(T*.8)*.42,vy=Math.cos(T*.6+1)*.3;return{p:[dx,dy,phase==='ouvert'&&dz<4.1?4.1+m.r:dz],h:nor([vx*.8,-1-.3*Math.abs(vy),-.12]),r:m.r,f:(i<3?.8:.6)*ss(m.d,m.d+1.2,tPhase+(phase==='ouvert'?9:0))}})}
/* ---------- la conduite automatique ---------- */
function conduit(dt){tPhase+=dt;
 if(S){if(S.next(dt).done)finMoment();return}
 /* minuit, le 31 décembre */
 {const h=API.heure(),d=new Date(h);if(d.getMonth()===11&&d.getDate()===31&&d.getHours()===23&&(d.getMinutes()===58&&d.getSeconds()>=20||d.getMinutes()===59&&d.getSeconds()<40)){const m=new Date(d.getFullYear()+1,0,1).getTime();lance('minuit',SC.minuit(m,String(d.getFullYear()+1)));return}}
 if(phase==='ferme'){vers('rest',.50,1.2,dt);vers('mur',.30,1,dt);if((tLigne-=dt)<0){tLigne=al(16,28);lance('ligne',Math.random()<.4?SC.fremit():SC.ligne());return}if(tPhase>duree)lance('ouvre',SC.ouvre());return}
 if(phase==='ouvert'){vers('rest',.30,1,dt);vers('mur',E.dim?.10:.20,.8,dt);if((tPetit-=dt)<0){tPetit=al(...ry().petit);const L=E.dim?[['souvenir',1]]:[['filante',4],['curieux',3],['souvenir',livre.length?2:0],['pluie',.5]];let r=al(L.reduce((s,q)=>s+q[1],0));const n=(L.find(q=>(r-=q[1])<0)||L[0])[0];lance(n,SC[n]());return}
  if(tPhase>duree){if(E.dim&&Math.random()<.5){lance('referme',SC.referme())}else if(!E.dim&&(dernierGrand!=='aspire'&&Math.random()<.45||!dispo().length)){dernierGrand='aspire';lance('aspire',SC.aspire())}else{dernierGrand='dim';lance('explose',SC.explose())}}return}
 if(phase==='dim'){vers('rest',.08,2,dt);vers('mur',.12,2,dt);if(tPhase>duree)lance('rebatit',SC.rebatit());return}
 if(phase==='aspire')lance('rebatit',SC.referme())}
/* ---------- un instant ---------- */
function pas(dt){dt=Math.min(dt,.1);chrono+=dt;E.t+=dt;E.td+=dt;conduit(dt);
 /* la planète traverse le ciel, lentement ; une autre viendra */
 tPl+=dt;const D=190;if(tPl>D){tPl=0;nouvelleplanete(planete++>0&&E.ouvert<.02)}const px=mix(.40,-.46,tPl/D);E.deriv[0]+=dt*.012;
 /* pincer : la hotte suit les doigts, puis se décide */
 for(const[k,v]of pinces)if(chrono-v[1]>1.6)pinces.delete(k);let act=pinces.size>0&&(phase==='ferme'||phase==='ouvert')&&(!S||['ligne','fremit','filante','curieux','souvenir','pluie','ouvre'].includes(acte));
 if(act){let s=0;for(const v of pinces.values())s+=v[0];s/=pinces.size;if(main<.02){mainV=E.ouvert;if(acte==='ligne'||acte==='fremit'||acte==='ouvre'){if(acte==='ouvre'){ouvAuto=E.ouvert}finMoment();E.tete=E.garde=E.fente=E.trem=E.joint=0;claque=0}if(phase==='ferme'&&E.ouvert<.02){E.dim=choisitMonde();E.td=al(4,30);if(E.dim===1)meduses(0);nouvelleplanete(true);tPl=al(58,88)}}mainV+=(s-mainV)*(1-Math.exp(-dt*9));main=Math.min(1,main+dt*5);if(Math.floor(mainV*14)!==pli){pli=Math.floor(mainV*14);son('pli',.5)}}
 else if(main>0){if(main===1||tenu){tenu=false;if(phase==='ferme'||phase==='ouvert'){if(mainV>.45){if(phase!=='ouvert')change('ouvert',al(...ry().ouvert));ouvAuto=1}else{const c=mainV>.03;if(phase==='ouvert'||c){main=0;E.ouvert=mainV;ouvAuto=mainV;lance('referme',SC.referme());}else ferme()}}}main=Math.max(0,main-dt*.8)}
 const cible=mix(ouvAuto,mainV,main);E.ouvert+=(cible-E.ouvert)*(1-Math.exp(-dt*(main>.01?14:30)));if(E.ouvert<.0008&&cible<.0005)E.ouvert=0;if(main>0&&phase==='ferme'){E.rest=mix(E.rest,.34,.05)}
 /* pencher : la moyenne des téléphones, très douce */
 for(const[k,v]of pentes)if(chrono-v[2]>2.5)pentes.delete(k);let x=0,y=0;for(const v of pentes.values()){x+=v[0];y+=v[1]}if(pentes.size){x/=pentes.size;y/=pentes.size}penX+=(x-penX)*(1-Math.exp(-dt*3));penY+=(y-penY)*(1-Math.exp(-dt*3));
 const f=Math.sin;E.pl=[px+.10*penX,plY+.035*penY];E.incl=[.85*penX+.05*f(E.t*.05),.55*penY];E.deriv[0]+=penX*dt*.9;E.deriv[1]=.25*penY;E.penche=[penX,penY];E.derive=[penX*2.4,penY*2.4];E.oeil=[.075*penX+.030*f(E.t*.21),.030*penY+.012*f(E.t*.17+1)];E.horl+=penX*dt*1.6;
 /* tirer ensemble : la hotte gonfle de lumière, et quand assez de mains tirent, tout explose */
 for(const[k,v]of tireurs)if(chrono-v>1.4)tireurs.delete(k);nTire=tireurs.size;const peut=!['explose','rebatit','aspire','minuit','referme'].includes(acte)&&(phase!=='dim'||tPhase>6);if(nTire&&peut){const k=cl(nTire/besoin);E.lueur+=(k*.8-E.lueur)*(1-Math.exp(-dt*4));if(phase==='ferme')E.trem+=(k*.8-E.trem)*(1-Math.exp(-dt*6));if(phase==='ferme')E.fente=k*.8;tTire=nTire>=besoin?tTire+dt:0;if(tTire>.45){tTire=0;tireurs.clear();main=0;pinces.clear();E.tete=E.garde=E.joint=E.fente=0;if(phase==='ferme'){ouvAuto=0}API.explose&&API.explose();lance('explose',SC.explose())}tremblait=true}else{tTire=0;if(tremblait&&!S){E.trem*=Math.exp(-dt*5);E.fente*=Math.exp(-dt*5);E.lueur*=Math.exp(-dt*3);if(E.trem<.004){E.trem=E.fente=E.lueur=0;tremblait=false}}}
 /* les vœux, l'un après l'autre */
 if(!vV&&voeux.length&&(acte!=='explose'&&acte!=='rebatit'&&(acte!=='minuit'||voeux[0].libre||voeux[0].rappel))){vV=voeux.shift();tV=0;son('filante',1)}
 if(vV){tV+=dt;const long=vV.long?4.2:voeux.length>3?1.5:2.8,fin=2.1+long,u=cl(tV/1.15),a=[1010,60],b=[180,330];if(tV>.9&&!vV.ecrit){vV.ecrit=1;son('ecrit')}E.voeu={nom:vV.nom,encre:vV.libre?[1.,.86,.52]:[1.,.93,.78],fo:u<1?ss(0,.08,u)*(1-ss(.85,1,u)):0,p:[mix(a[0],b[0],u),mix(a[1],b[1],u*.6+u*u*.4)],d:[b[0]-a[0],(b[1]-a[1])*(.6+.8*u)],ecrit:-.1+1.35*ss(.7,2.0,tV),force:ss(.6,.8,tV)*(1-ss(fin,fin+.9,tV))};if(tV>fin+.9){vV=null;E.voeu=null}}
 nageMeduses();E.heure=API.heure();SONDE()}
let pli=0,tenu=false,tremblait=false;const SONDE=()=>{};
/* ---------- commandes ---------- */
const peutCouper=()=>acte!=='minuit';
function coupe(){if(S&&acte!=='minuit'){S=null;acte=''}E.tete=E.garde=E.fente=E.trem=E.joint=E.filets=E.lueur=E.eclat=E.onde=0;E.seul=null;claque=0;if(!vV)E.voeu=null;pinces.clear();main=0}
function moment(n,...a){if(!peutCouper()&&n!=='stop')return false;
 if(n==='stop'){tireurs.clear();tTire=0;S=null;acte='';coupe();voeux.length=0;vV=null;E.voeu=null;ferme();return true}
 if(n==='minuit'){S=null;acte='';coupe();const h=a[0],an=a[1];decal=0;lance('minuit',(function*(){const v=Date.now();decal=h-15e3-v;yield*SC.minuit(h,an);decal=0})());return true}
 if(n==='ouvre'){if(phase==='ferme'){coupe();lance('ouvre',SC.ouvre(a[0]))}return true}
 if(n==='referme'){coupe();if(phase==='dim'||E.boum>0)lance('rebatit',SC.rebatit());else if(phase==='aspire')lance('rebatit',(function*(){const tr=E.tour,s=E.succion;son('retour');yield*dure(1.75,k=>{k/=1.75;E.succion=s*(1-Math.pow(k,1.25));E.tour=tr*(1-ss(0,.8,k));ouvAuto=1-ss(.55,1,k)});yield*coup()})());else if(phase==='ouvert')lance('referme',SC.referme());return true}
 if(n==='aspire'){if(phase==='aspire')return true;coupe();if(E.dim&&phase!=='ferme'){const d=phase==='dim'||E.boum>0;lance('aspire',(function*(){yield*d?SC.rebatit():SC.referme();yield*SC.ouvre(0);yield*SC.aspire()})())}else if(phase==='ferme'){lance('aspire',(function*(){yield*SC.ouvre(0);yield*SC.aspire()})())}else if(phase==='ouvert')lance('aspire',SC.aspire());return true}
 if(n==='explose'){if(phase==='aspire')E.succion=0;coupe();lance('explose',SC.explose(a[0]));return true}
 if(SC[n]){if(S&&!['ligne','fremit','filante','curieux','souvenir','pluie'].includes(acte))return false;if(n==='curieux'&&phase!=='ouvert'&&phase!=='ferme')return false;coupe();lance(n,SC[n](...a));return true}return false}
/* un tir de départ : la hotte s'ouvre pour la première fois après la ligne de lumière */
function reveille(){coupe();ferme();E.rest=0;E.mur=0;duree=26;tLigne=3;suite=[]}
ferme();E.palette={...CIEUX[0],...PLANETES[0]};
return Object.defineProperties(API,Object.getOwnPropertyDescriptors({pas,etat:E,moment,reveille,pince,lache,penche,tire,voeu,SC,MONDES,RYTHME,CIEUX,PLANETES,regle(o){reg={...reg,...o}},get phase(){return phase},get acte(){return acte},get duree(){return duree},get tPhase(){return tPhase},get tirent(){return nTire},get besoin(){return besoin},set besoin(v){besoin=Math.max(1,v|0)},get livre(){return livre},set livre(v){livre=v},get file(){return voeux.length+(vV?1:0)},get main(){return main},get ouvAuto(){return ouvAuto},get reg(){return reg},decale(ms){decal=ms}}))})();
