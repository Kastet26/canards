/* La balle magique : l'objet qui traverse les écrans de la maison (télé, écran du salon, tablette, image au sol) et tombe dans les téléphones.
   La même page s'ouvre sur chaque écran. Une balle rebondit dans l'image ; quand elle sort par un bord, elle entre au même instant, à la même
   vitesse et du bon côté dans l'écran voisin. Elle saute hors de l'image pour retomber dans le téléphone d'un invité, qui la relance d'un geste
   vers l'écran de son choix. Laissée seule, elle repart d'elle-même : tout tourne sans personne à l'ordinateur.

   QUI FAIT QUOI
   - Chaque appareil calcule la balle tant qu'elle est chez lui (poste.js, commun.js) : elle répond au doigt sans attendre.
   - Le premier écran ouvert MÈNE : il tient le registre (où est chaque balle), le plan des écrans, les joueurs, la patate chaude. Quand une balle
     sort d'un appareil, celui-ci le lui dit ; l'écran qui mène choisit l'arrivée et prévient l'appareil suivant, avec l'heure d'arrivée. Le temps de vol
     (0,3 à 0,8 s selon la distance sur le plan) laisse au message le temps d'arriver : la balle paraît à l'instant prévu.
   - Les autres écrans le trouvent par le code de la soirée (…/maison/<soirée>), par « Relier » et son code de 4 lettres (#suit=CODE), ou quand un
     téléphone déjà entré scanne leur QR code. Avec « Les écrans de la soirée » (ensemble/), l'écran qui mène ouvre le jeu sur les autres écrans.

   LA LIAISON (relais MQTT, comme les autres jeux à téléphones ; sujets jeuxausol-balle-v1/<code>/…)
     j/<id>      téléphone → écran qui mène          r/<id>      écran qui mène → téléphone
     ecran/<id>  écran → écran qui mène              vers/<id>   écran qui mène → écran
   Dans les deux sens : {t|T heure, a accusé, x|o messages numérotés redits jusqu'à l'accusé, …}. Les heures sont celles de l'écran qui mène ; chaque
   appareil mesure son décalage sur les allers-retours les plus rapides. */
{
const MUR=!!(window.ECRAN&&ECRAN.mur);
const{TAILLES,TEINTES,OBJETS,GAGES,clamp,rnd,hasard}=BALLE;
const $=i=>document.getElementById(i),ls=(k,v)=>{try{if(v===undefined)return localStorage.getItem(k);localStorage.setItem(k,v)}catch(e){return null}};
const Q=new URLSearchParams(location.search),ESSAI=Q.get('relais'),VITE=clamp(+(Q.get('vite')||1)||1,.2,30),T=()=>performance.now()/1000,r2=x=>Math.round(x*100)/100,r3=x=>Math.round(x*1000)/1000;
const LET='ABCDEFGHJKLMNPQRSTUVWXYZ',gen=()=>[...Array(4)].map(()=>LET[Math.random()*LET.length|0]).join(''),alea=n=>[...Array(n)].map(()=>'abcdefghijkmnpqrstuvwxyz23456789'[Math.random()*32|0]).join('');
const SOIREE=codeSoiree(),DECOUVERTE=SUJET+'maison/'+SOIREE,CADRE=window.name==='geogame-jeu';
const NTEL=12,NECR=6,ATTENTE=10,MANCHES=5;
let sid='',role='',code='',P=null,vue=null,vuT=0;

/* =====================================================================================================================
   QUI SUIS-JE : un numéro d'écran qui dure (le plan s'en souvient), différent pour chaque fenêtre du même navigateur
   ===================================================================================================================== */
async function identite(){if(Q.get('sid'))return Q.get('sid').slice(0,8);let L=[];try{L=JSON.parse(ls('ba_sids'))||[]}catch(e){}if(!Array.isArray(L))L=[];
  for(let i=0;i<6;i++){if(!/^[a-z0-9]{6}$/.test(L[i]||'')){L[i]=alea(6);ls('ba_sids',JSON.stringify(L))}if(!navigator.locks)return L[i];
    const libre=await new Promise(ok=>{navigator.locks.request('balle-ecran-'+L[i],{ifAvailable:true},v=>{ok(!!v);return v?new Promise(()=>{}):undefined}).catch(()=>ok(true))});if(libre)return L[i]}
  return alea(6)}
/* sa taille : celle qu'on lui a donnée sur le plan, sinon devinée (rôle dans « Les écrans de la soirée », forme de l'image, écran tactile) */
function devine(){const s=ls('ba_sz_'+sid);if(TAILLES[s]&&s!=='tel'&&(s==='sol')===!MUR)return s;if(!MUR)return'sol';
  const l=Math.max(innerWidth,innerHeight),h=Math.min(innerWidth,innerHeight),tactile=matchMedia('(pointer:coarse)').matches;let r='';try{if(CADRE)r=new URLSearchParams(parent.location.search).get('r')||''}catch(e){}
  if(tactile&&l<1500)return'tab';if(r==='tele')return'tv';if(r==='salon'||l/h>2.05)return'large';return l>=1500?'tv':'pc'}

/* =====================================================================================================================
   L'ÉCRAN QUI MÈNE : le registre des balles, le plan, les joueurs
   ===================================================================================================================== */
const postes=new Map(),balles=new Map(),clients=[];let plan={},relaisOk=-1,ph='attente',identFin=0,fl=[],flN=0,departA=0,texte=null,nBalle=0,moi=null,tourT=0;
const REGL={objet:clamp(+(ls('ba_objet')??0)|0,-1,3),nb:clamp(+(ls('ba_nb')??0)|0,0,3)};
const PT={manche:0,meche:0,dur:1,sc:new Map(),fin:0,dernier:'',gages:[]};
const vivant=p=>p.local||T()-p.vu<(p.genre==='e'?8:11),ecrans=()=>[...postes.values()].filter(p=>p.genre==='e'&&p.inf&&vivant(p)).sort((a,b)=>(plan[a.id]?plan[a.id].k:9)-(plan[b.id]?plan[b.id].k:9)),
  tels=()=>[...postes.values()].filter(p=>p.genre==='t'&&vivant(p)).sort((a,b)=>a.arr-b.arr);
const occupe=p=>[...balles.values()].some(b=>b.ou===p.id),libres=()=>tels().filter(p=>!occupe(p)&&T()-p.vu<5);
const nettoieNom=n=>String(n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,12)||'Invité';
function couleurLibre(c,id){const prises=new Set(tels().filter(p=>p.id!==id).map(p=>p.c));if(!prises.has(c))return c;for(let i=0;i<COULEURS.length;i++)if(!prises.has(i))return i;return c}

/* ---------- le plan ---------- */
function gardePlan(){ls('ba_plan',JSON.stringify(plan))}
function listeE(){const E=ecrans(),L=[];let change=false;
  for(const p of E){let q=plan[p.id];if(!q||q.x==null||q.sol!==(p.inf.ty==='sol')){const pris=new Set(E.map(e=>plan[e.id]&&plan[e.id].k).filter(k=>k!=null));let k=0;while(pris.has(k))k++;
      const o=BALLE.place(L,{id:p.id,ty:p.inf.ty,l:p.inf.l,h:p.inf.h});q=plan[p.id]={x:o.x,y:o.y,k:q&&q.k!=null&&!pris.has(q.k)?q.k:k,sol:p.inf.ty==='sol'};change=true}
    L.push({id:p.id,ty:p.inf.ty,l:p.inf.l,h:p.inf.h,x:q.x,y:q.y,L:p.inf.L,H:p.inf.H,G:p.inf.G,k:q.k,sz:p.inf.sz})}
  if(change)gardePlan();return L}
const BASES={tv:'Télé',large:'Grand écran',pc:'Écran',tab:'Tablette',sol:'Sol'};
function noms(E){const N={},n={};for(const e of E){const b=BASES[e.sz]||'Écran';n[b]=(n[b]||0)+1}const vu={};for(const e of E){const b=BASES[e.sz]||'Écran';vu[b]=(vu[b]||0)+1;N[e.id]=n[b]>1?b+' '+vu[b]:b}return N}
function enLigne(){const E=ecrans();for(const p of E)delete plan[p.id].x;listeE()}

/* ---------- les balles ---------- */
const cible=()=>ph!=='attente'?1:REGL.nb||1+(tels().length>=4)+(tels().length>=8);
function ordonne(p,o){if(p.local)setTimeout(()=>P.ordre(o),0);else{p.out.push([++p.nOut,o]);if(p.out.length>12)p.out.shift();envoie(p)}}
function envoieBalle(B,dest,e,tA,de){B.ou=dest.id;B.etat='vol';B.tA=tA;B.chg=T();B.de=de?de.id:'';const o={c:'entre',b:B.id,type:B.type,pal:B.pal,tA:r3(tA),e:arrondi(e),chaud:r2(B.chaud)};
  if(ph==='jeu'&&dest.genre==='t'){if(PT.meche<1.5)PT.meche=1.5;o.dc=r3((1-B.chaud)/PT.meche)}ordonne(dest,o)}
const arrondi=e=>{const o={};for(const k in e)o[k]=typeof e[k]==='number'?r3(e[k]):Array.isArray(e[k])?e[k].map(r2):e[k];return o};
function unEcran(sauf,murDabord){let E=ecrans().filter(p=>p!==sauf);if(!E.length)return moi;if(murDabord){const M=E.filter(p=>p.inf.ty!=='sol');if(M.length)E=M}return hasard(E)}
function naissance(){const k=nBalle++,type=REGL.objet<0?k%OBJETS.length:REGL.objet,B={id:'b'+alea(4),type,pal:(Math.random()*8|0)+k,ou:'',etat:'vol',tA:0,chg:T(),trajets:0,chaud:0,lanceur:'',de:''};balles.set(B.id,B);STATS.nee++;
  envoieBalle(B,unEcran(null,true),{genre:'face',x:rnd(.3,.7),y:rnd(.2,.4),vx:rnd(-5,5),vy:0},T()+.35)}
const STATS={bord:0,porte:0,face:0,rend:0,reparue:0,nee:0,retour:0};
function reparait(B){STATS.reparue++;B.trajets=0;envoieBalle(B,unEcran(null,true),{genre:'face',x:rnd(.25,.75),y:rnd(.2,.45),vx:rnd(-5,5),vy:0},T()+.4)}
function supprime(B){const p=postes.get(B.ou);if(p)ordonne(p,{c:'retire',b:B.id});balles.delete(B.id)}
/* à qui le tour ? le téléphone libre qui attend depuis le plus longtemps (jamais celui qui vient de la lancer s'il y en a un autre) */
function choisitTel(B){let L=libres();if(L.length>1)L=L.filter(p=>p.id!==B.lanceur);if(ph==='jeu'&&L.length>1)L=L.filter(p=>p.id!==PT.avant);if(!L.length)return null;
  L.sort((a,b)=>a.servi-b.servi);const p=L.length>2&&Math.random()<.3?L[1]:L[0];p.servi=T();return p}
function fleche(sidE,tx,coul,bas){fl.push([++flN,sidE,tx,coul,bas?1:0]);if(fl.length>5)fl.shift()}
/* une balle vient de sortir de l'appareil p */
function route(B,p,s){STATS[s.genre]=(STATS[s.genre]||0)+1;const now=T(),t0=isFinite(s.t)?clamp(s.t,now-1.2,now+.3):now;let dest=null,e=null,vol=.4;
  if(s.genre==='bord'){const tr=BALLE.trajet(listeE(),p.id,s);if(tr&&postes.get(tr.a)){dest=postes.get(tr.a);e=tr.e;e.w=s.w;vol=tr.vol;B.trajets++}
    else{STATS.retour++;const lat=s.bord==='g'||s.bord==='d';dest=p;e={genre:'bord',bord:s.bord,p:s.p,vx:lat?-s.vx:s.vx,vy:lat?s.vy:-s.vy,w:s.w};vol=.3}}
  else if(s.genre==='porte'){dest=postes.get(s.vers);if(!dest||dest.genre!=='e'||!vivant(dest))dest=unEcran(null,true);const I=dest.inf,kv=Math.sqrt(I.G/TAILLES.tel.G),px=s.p==null?.5:s.p;
    if(I.ty==='sol')e={genre:'face',x:clamp(.5+(px-.5)*.6,.12,.88),y:.8,vx:s.vx*kv*.6,vy:s.vy*kv*.42};
    else{const haut=Math.sqrt(2*I.G*I.H);e={genre:'face',x:clamp(.5+(px-.5)*.55,.12,.88),y:.74,vx:s.vx*kv*.8,vy:-clamp(-s.vy*kv*.95,haut*.45,haut*1.12)}}
    vol=.3;B.trajets=0;B.lanceur=p.id;PT.avant=p.id;if(p.n)fleche(dest.id,p.n,COULEURS[p.c][1],1)}
  else if(s.genre==='face'){const tel=choisitTel(B);
    if(tel){dest=tel;e={genre:'bord',bord:'h',p:rnd(.25,.75),vx:rnd(-3,3),vy:rnd(10,15)};vol=.62;B.trajets=0;fleche(p.id,'→ '+tel.n,COULEURS[tel.c][1])}
    else{const autres=ecrans().filter(x=>x!==p&&x.inf.ty!=='sol');
      if(p.inf&&p.inf.ty==='sol'&&autres.length){dest=hasard(autres);const I=dest.inf;e={genre:'bord',bord:'b',p:rnd(.2,.8),vx:rnd(-3,3),vy:-Math.sqrt(2*I.G*I.H*rnd(.5,.95))};vol=.6;B.trajets++}
      else{dest=unEcran(ecrans().length>1?p:null);e={genre:'face',x:rnd(.2,.8),y:rnd(.3,.6),vx:rnd(-6,6),vy:rnd(-4,2)};vol=.7}}}
  else{dest=unEcran(p.genre==='e'?p:null,true);e={genre:'face',x:rnd(.3,.7),y:rnd(.25,.45),vx:rnd(-5,5),vy:-2};vol=.45}
  envoieBalle(B,dest,e,t0+vol,p)}

/* ---------- ce que disent les appareils ---------- */
function evenement(p,ev){if(!ev||typeof ev!=='object')return;
  if(ev.k==='s'){const B=balles.get(ev.b);if(!B||B.ou!==p.id)return;route(B,p,ev)}
  else if(ev.k==='la'){const B=balles.get(ev.b);if(B&&B.ou===p.id&&B.etat==='vol'){B.etat='chez';B.depuis=T();if(!p.tient.includes(B.id))p.tient.push(B.id)}}
  else if(ev.k==='plan'){if(ev.auto){enLigne();return}const q=plan[ev.s];if(!q||!isFinite(ev.x)||!isFinite(ev.y))return;q.x=r2(clamp(ev.x,-1.5,6.5));q.y=r2(clamp(ev.y,.1,2.9));gardePlan()}
  else if(ev.k==='sz'){const q=postes.get(ev.s);if(q&&q.genre==='e'&&TAILLES[ev.sz]&&ev.sz!=='tel'&&ev.sz!=='sol'&&q.inf.ty!=='sol')ordonne(q,{c:'sz',sz:ev.sz})}
  else if(ev.k==='ident')identFin=ev.on?T()+9:0;
  else if(ev.k==='patate')proposePatate(p)}
function recoit(t,m,cl){if(!m)return;if(t===DECOUVERTE){rival(m);return}if(typeof m.id!=='string'||!/^[\w-]{1,12}$/.test(m.id))return;
  const ecr=t===SUJET+code+'/ecran/'+m.id;if(!ecr&&t!==SUJET+code+'/j/'+m.id)return;
  /* un téléphone déjà entré ailleurs scanne le QR code de cet écran : l'écran rejoint cette partie-là */
  if(!ecr&&typeof m.lie==='string'){if(!tels().length&&/^[A-Z]{4}$/.test(m.lie)&&m.lie!==code)suivre(m.lie);return}
  let p=postes.get(m.id);
  if(!p){if(ecr){if(m.id===sid||ecrans().length>=NECR||!m.i)return}else if(tels().length>=NTEL){if(cl)cl.publish(SUJET+code+'/r/'+m.id,JSON.stringify({plein:1}),{qos:0});return}
    p={id:m.id,genre:ecr?'e':'t',vu:T(),arr:T(),out:[],nOut:Math.floor(Date.now()/1000)%1e7*100,vuIn:0,te:0,tRecu:0,envoye:0,tient:[],tientT:0,servi:T()-rnd(0,1),n:'',c:0,cd:-1,inf:null,cl:null};postes.set(p.id,p);if(!ecr)SONS.arrive()}
  p.vu=T();if(cl)p.cl=cl;if(typeof m.t==='number'&&m.t!==p.te){p.te=m.t;p.tRecu=T()}
  if(m.i&&typeof m.i==='object'&&TAILLES[m.i.sz]){const i=m.i,I={sz:i.sz,ty:i.ty==='sol'?'sol':'mur',l:clamp(+i.l||.3,.05,4),h:clamp(+i.h||.2,.05,4),L:clamp(+i.L||6,2,40),H:clamp(+i.H||5,2,40),G:clamp(+i.G||36,10,200)};p.inf=I}
  if(!ecr){const n=nettoieNom(m.n);p.n=n;if(m.c!==p.cd){p.cd=m.c;p.c=couleurLibre(clamp(m.c|0,0,COULEURS.length-1),p.id)}}
  if(Array.isArray(m.h)){p.tient=m.h.slice(0,6);p.tientT=T()}
  if(typeof m.a==='number')p.out=p.out.filter(x=>x[0]>m.a);
  if(Array.isArray(m.x))for(const x of m.x.slice(0,14)){if(!Array.isArray(x)||!(x[0]>p.vuIn))continue;p.vuIn=x[0];evenement(p,x[1])}
  envoie(p)}
function envoie(p){if(p.local)return;p.envoye=T();const m={T:r3(T()),te:p.te,dl:r3(T()-p.tRecu),a:p.vuIn,o:p.out,v:vuePour(p)},t=JSON.stringify(m),s=SUJET+code+(p.genre==='e'?'/vers/':'/r/')+p.id;
  if(p.genre==='t'&&p.cl&&p.cl.connected){p.cl.publish(s,t,{qos:0});return}for(const c of clients)if(c.connected)c.publish(s,t,{qos:0})}

/* ---------- l'état commun, vu par chaque appareil ---------- */
let C={},EC=[],NOMS={};
function commun(){EC=listeE();NOMS=noms(EC);const L=tels();
  C={c:code,ph,nE:EC.length,nT:L.length,tel:libres().length,ba:[...balles.values()].map(b=>[b.id,b.type,b.pal,b.ou,b.trajets,r2(b.chaud)]),jo:L.map(p=>[p.id,p.n,p.c]),id:T()<identFin?1:0,fl,
    tx:texte&&T()<texte.fin?{em:texte.em,ti:texte.ti,tx:texte.tx,d:r2(texte.d),fin:r3(texte.fin)}:null,dep:departA?Math.max(1,Math.ceil((departA-T())*VITE)):0};
  if(ph!=='attente')C.pt={m:PT.manche,n:MANCHES,sc:[...PT.sc]}}
function vuePour(p){const v=Object.assign({},C);
  if(p.genre==='e'){const V=BALLE.voisins(EC,p.id),iss={};const A=EC.find(e=>e.id===p.id);for(const e of['g','d','h','b'])if(V[e].length){const pres=V[e].map(id=>EC.find(x=>x.id===id)).sort((a,b)=>Math.hypot(a.x-A.x,a.y-A.y)-Math.hypot(b.x-A.x,b.y-A.y))[0];iss[e]=pres.k}v.iss=iss;v.ec=EC.map(e=>[e.id,NOMS[e.id],e.k,e.ty,e.x,e.y,e.l,e.h,e.sz]);v.qs=paramsManette(ESSAI);v.rl=Math.max(0,relaisOk);v.moi=plan[p.id]?[NOMS[p.id]||'',plan[p.id].k]:['',0]}
  else{v.portes=EC.slice().sort((a,b)=>(a.ty==='sol')-(b.ty==='sol')||a.x-b.x).map(e=>[e.id,NOMS[e.id],e.k]);v.co=p.c;delete v.fl;delete v.id}
  return v}

/* ---------- la patate chaude ---------- */
const lecture=t=>Math.max(12,5+String(t).split(/\s+/).length*.6)/VITE;
function dit(em,ti,tx,d){texte={em,ti,tx,d,fin:T()+d}}
function proposePatate(p){if(ph!=='attente'||departA)return;if(tels().length<2){dit('🥔','Patate chaude','Il faut au moins deux téléphones pour jouer.',6/VITE);return}departA=T()+ATTENTE/VITE;PT.par=p&&p.n||''}
function debutPatate(){departA=0;ph='intro';PT.manche=0;PT.sc=new Map(tels().map(t=>[t.id,0]));PT.avant='';PT.gages=[];SONS.annonce();
  const L=[...balles.values()];L.slice(1).forEach(supprime);const B=L[0];if(B){B.chaud=0;const p=postes.get(B.ou);if(p&&p.genre==='t'){ordonne(p,{c:'retire',b:B.id});reparait(B)}}
  const t='La balle chauffe dans vos mains ! Relancez-la vite vers un écran : elle explose chez celui qui la garde trop longtemps.';dit('🔥','Patate chaude !',t,GEOGAME.annonce(t,1.5)/VITE);PT.fin=texte.fin}
function manche(){ph='jeu';PT.manche++;PT.dur=PT.meche=rnd(12,24)*(PT.manche>3?.8:1)/Math.sqrt(VITE);for(const B of balles.values())B.chaud=0;dit('','Manche '+PT.manche+' sur '+MANCHES,'',3.5/VITE)}
function explose(p,B){ordonne(p,{c:'boum',b:B.id});balles.delete(B.id);ph='boum';PT.sc.set(p.id,(PT.sc.get(p.id)||0)+1);PT.dernier=p.id;
  if(!PT.gages.length)PT.gages=GAGES.slice().sort(()=>Math.random()-.5);const g=PT.gages.pop(),tx=g[1].replace(/\{n\}/g,p.n);dit(g[0],'BOUM ! La patate a explosé chez '+p.n,tx,lecture(tx));PT.fin=texte.fin;
  SONS.boum();try{window.LUM&&LUM.signe('boum')}catch(e){}}
function bilan(){ph='bilan';const S=[...PT.sc].map(([id,n])=>[postes.get(id)?postes.get(id).n:'?',n]).sort((a,b)=>a[1]-b[1]),min=S[0]?S[0][1]:0,max=S.length?S[S.length-1][1]:0;
  const froids=S.filter(s=>s[1]===min).map(s=>s[0]),brules=S.filter(s=>s[1]===max&&max>min).map(s=>s[0]),et=L=>L.length>1?L.slice(0,-1).join(', ')+' et '+L[L.length-1]:L[0]||'';
  dit('🏆','Sang-froid d’or : '+et(froids),brules.length?'Mains brûlées : '+et(brules)+' ('+max+' explosion'+(max>1?'s':'')+'). La balle repart en balade.':'Tout le monde a eu chaud. La balle repart en balade.',14/VITE);PT.fin=texte.fin;SONS.fanfare();try{window.LUM&&LUM.signe('gagne')}catch(e){}}
function patate(dt){const n=tels().length;
  if(ph==='attente'){if(departA){if(n<2){departA=0;texte=null}else if(T()>=departA)debutPatate();else{const s=Math.max(1,Math.ceil((departA-T())*VITE));dit('🥔','Patate chaude dans '+s+' s',(PT.par?PT.par+' lance le défi. ':'')+'Gardez vos téléphones en main !',1)}}return}
  if(n<2&&ph!=='bilan'){ph='attente';dit('🥔','Partie arrêtée','Il faut au moins deux téléphones.',5/VITE);for(const B of balles.values())B.chaud=0;return}
  if(ph==='intro'){if(T()>=PT.fin)manche()}
  else if(ph==='jeu'){const B=[...balles.values()][0];if(!B)return;const p=postes.get(B.ou);if(B.etat==='chez'&&p&&p.genre==='t'){PT.meche-=dt;B.chaud=Math.max(B.chaud,clamp(1-PT.meche/PT.dur,0,1));if(PT.meche<=0)explose(p,B)}}
  else if(ph==='boum'){if(T()>=PT.fin){if(PT.manche>=MANCHES)bilan();else manche()}}
  else if(ph==='bilan'){if(T()>=PT.fin){ph='attente';texte=null}}}

/* ---------- le tour de garde, quatre fois par seconde ---------- */
function tour(){const now=T(),dt=clamp(now-tourT,0,1);tourT=now;moi.inf=P.inf();moi.tient=P.tient();moi.tientT=now;
  for(const[id,p]of postes)if(!vivant(p)&&now-p.vu>(p.genre==='e'?9:40))postes.delete(id);
  /* chaque balle est-elle bien là où le registre la croit ? */
  for(const B of balles.values()){const p=postes.get(B.ou);if(!p||!vivant(p)){reparait(B);continue}
    const la=p.tient.includes(B.id);
    if(B.etat==='vol'){if(now>B.tA+.3&&la&&p.tientT>B.chg){B.etat='chez';B.depuis=now}else if(now>B.tA+5)reparait(B)}
    else if(la)B.depuis=now;else if(now-B.depuis>4&&p.tientT>B.depuis+3)reparait(B)}
  for(const p of postes.values())for(const id of p.tient){const B=balles.get(id);if((!B||B.ou!==p.id)&&(!B||now-B.chg>2.5)&&!(p.out||[]).some(o=>o[1].b===id)&&!p.local)ordonne(p,{c:'retire',b:id});else if(p.local&&(!B||B.ou!==p.id&&now-B.chg>2.5))P.ordre({c:'retire',b:id})}
  const n=cible();if(balles.size<n&&ph!=='boum'&&ph!=='bilan')naissance();else if(balles.size>n)supprime([...balles.values()].pop());
  patate(dt);commun();vue=vuePour(moi);vuT=now;P.regard(vue);hud(vue);
  for(const p of postes.values())if(!p.local&&(now-p.envoye>(p.out.length?.3:1)))envoie(p)}

/* ---------- la liaison ---------- */
function annonce(){if(role!=='maitre')return;const t=JSON.stringify({c:code,m:sid,n:tels().length,e:ecrans().length});for(const c of clients)if(c.connected)c.publish(DECOUVERTE,t,{qos:0})}
/* deux écrans ouverts en même temps se croient chacun le premier : celui qui a déjà des téléphones ou d'autres écrans garde la main, sinon le plus petit numéro */
function rival(m){if(role!=='maitre'||!m||m.m===sid||typeof m.m!=='string'||!/^[A-Z]{4}$/.test(m.c||''))return;const n=tels().length,e=ecrans().length;if(n)return;if(m.n>0||m.e>e||(m.e===e&&m.m<sid))suivre(m.c)}
function suivre(c){for(const x of clients)try{x.end(true)}catch(e){}location.replace(location.pathname+location.search+'#suit='+c);location.reload()}
function relais(){for(const c of clients)try{c.end(true)}catch(e){}clients.length=0;relaisOk=-1;listeRelais().forEach((url,i)=>{clients.push(brancheRelais(url,[SUJET+code+'/j/+',SUJET+code+'/ecran/+',DECOUVERTE],recoit,e=>{if(e==='ok'){if(relaisOk<0||i<relaisOk)relaisOk=i;annonce()}}))})}
const lienManette=v=>location.href.split('#')[0].split('?')[0].replace(/[^/]*$/,'')+'m.html'+v.qs+'#'+v.c+'-'+v.rl;
/* les autres écrans de la soirée (ensemble/) : on leur demande d'ouvrir le jeu */
const invites=new Set();
async function inviteEcrans(){let s={};try{s=JSON.parse(ls('geogame_soiree'))||{}}catch(e){}if(!window.REGIE||!s.code||!s.k||!s.g||Q.has('seul'))return;
  const R=await REGIE.canal({code:s.code,k:s.k,g:s.g,surEtat(o){if(role!=='maitre'||!o||typeof o.id!=='string'||typeof o.jt!=='string'||!o.r||invites.has(o.id))return;if(o.v&&o.v.j){if(o.v.j==='balle/')invites.add(o.id);return}
    invites.add(o.id);R.ordre({a:o.id,j:o.jt,c:'jeu',h:'balle/',e:o.r==='sol'?'sol':'mur'})}}).catch(()=>null)}
function maitre(){role='maitre';code=ls('ba_code');if(!/^[A-Z]{4}$/.test(code||'')){code=gen();ls('ba_code',code)}try{plan=JSON.parse(ls('ba_plan'))||{}}catch(e){plan={}}if(!plan||typeof plan!=='object')plan={};
  for(const c of liens)try{c.end(true)}catch(e){}liens.length=0;P.dT=0;moi={id:sid,genre:'e',local:true,vu:T(),arr:T(),inf:P.inf(),tient:[],tientT:T(),out:[]};postes.set(sid,moi);
  relais();setInterval(annonce,2000);setInterval(tour,250);tourT=T();tour();inviteEcrans();boutons();
  GEOGAME.salon({ph:()=>ph,n:()=>tels().length,min:2,passe:'intro boum bilan',lance(){if(ph==='attente'){PT.par='';departA=T()}},saute(){PT.fin=0;if(texte)texte.fin=0}})}

/* =====================================================================================================================
   LES AUTRES ÉCRANS : ils suivent l'écran qui mène
   ===================================================================================================================== */
const liens=[],file=[];let cherche=0,nEv=Math.floor(Date.now()/1000)%1e7*100,vuOrd=0,accuse=0,sal=0;const mesures=[];
function emet(ev){if(role==='maitre'){evenement(moi,ev);return}file.push([++nEv,ev]);if(file.length>14)file.shift();salue()}
function ecoute(){listeRelais().forEach(url=>{const c=mqtt.connect(url,{clientId:'ba'+Math.random().toString(36).slice(2,10),clean:true,connectTimeout:7000,reconnectPeriod:2500,keepalive:20});liens.push(c);
  c.on('connect',()=>{c.subscribe(role==='satellite'?SUJET+code+'/vers/'+sid:DECOUVERTE,{qos:0});if(!cherche)cherche=performance.now();if(role==='satellite')salue()});c.on('error',()=>{});
  c.on('message',(t,p)=>{let m;try{m=JSON.parse(p.toString())}catch(e){return}if(!m)return;
    if(t===DECOUVERTE){if(!role&&m.m!==sid&&/^[A-Z]{4}$/.test(m.c||''))satellite(m.c)}
    else if(role==='satellite'&&t===SUJET+code+'/vers/'+sid)entend(m)})})}
/* l'heure de l'écran qui mène : on garde la mesure faite sur l'aller-retour le plus court */
function horloge(m){if(typeof m.T!=='number'||typeof m.te!=='number'||!m.te)return;const t=T(),rtt=t-m.te-(m.dl||0);if(rtt<0||rtt>3)return;mesures.push([rtt,m.T-(t-rtt/2),t]);while(mesures.length>12||(mesures.length>1&&t-mesures[0][2]>90))mesures.shift();
  let b=mesures[0];for(const x of mesures)if(x[0]<b[0])b=x;P.dT=b[1];P.regle=true}
function entend(m){vuT=T();horloge(m);if(typeof m.a==='number')for(let i=file.length-1;i>=0;i--)if(file[i][0]<=m.a)file.splice(i,1);
  if(Array.isArray(m.o))for(const o of m.o){if(!Array.isArray(o)||!(o[0]>vuOrd))continue;vuOrd=o[0];if(o[1]&&o[1].c==='sz'){P.change(o[1].sz);ls('ba_sz_'+sid,P.sz)}else P.ordre(o[1])}
  if(m.v){vue=m.v;P.regard(vue);hud(vue)}if(m.o&&m.o.length)salue()}
function salue(){const t=T();sal=t;const m=JSON.stringify({id:sid,t:r3(t),a:vuOrd,x:file,h:P.tient(),i:P.inf()});for(const c of liens)if(c.connected)c.publish(SUJET+code+'/ecran/'+sid,m,{qos:0})}
function satellite(c){role='satellite';code=c;vuT=T();$('etat').textContent='Liaison avec l’écran principal ('+c+')…';for(const l of liens)if(l.connected){l.unsubscribe(DECOUVERTE);l.subscribe(SUJET+code+'/vers/'+sid,{qos:0})}salue();
  setInterval(()=>{const t=T();if(t-sal>(file.length?.3:P.regle?1.5:.5))salue();
    /* l'écran qui mène ne répond plus : cet écran rend la main (dans « Les écrans de la soirée », il retourne à ses applis) */
    if(t-vuT>11)quitte()},150);boutons()}
function quitte(){if(CADRE)location.href='../menu.html';else{location.replace(location.pathname+location.search);location.reload()}}

/* =====================================================================================================================
   COMMUN : ce qu'on lit à l'écran, les boutons, le plan
   ===================================================================================================================== */
const esc=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
let qrDe='',flVu=0,flT=0,txDe='',joDe='';
function hud(v){const m=role==='maitre',h=P.heure();$('etat').textContent='';
  /* le panneau du haut */
  const tx=v.tx&&h<v.tx.fin?v.tx:null,H=$('haut');H.classList.toggle('on',!!tx);if(tx){const k=tx.em+'|'+tx.ti+'|'+tx.tx;if(k!==txDe){txDe=k;$('h_em').textContent=tx.em;$('h_ti').textContent=tx.ti;$('h_tx').textContent=tx.tx}
    $('h_bar').style.transform='scaleX('+clamp((tx.fin-h)/Math.max(.1,tx.d),0,1)+')';$('h_bar').style.display=tx.d>4/VITE?'':'none';
    const bas=$('bas');bas.textContent=tx.ti;bas.classList.toggle('on',!MUR&&tx.d>4/VITE)}else{txDe='';$('bas').classList.remove('on')}
  /* les joueurs, et qui tient une balle */
  const J=v.jo||[],sc=new Map((v.pt&&v.pt.sc)||[]),tient=new Set((v.ba||[]).map(b=>b[3])),k=JSON.stringify([J,[...sc],[...tient]]);
  if(k!==joDe){joDe=k;$('joueurs').innerHTML=J.map(j=>'<span class="'+(tient.has(j[0])?'tient':'')+'" style="--k:'+COULEURS[j[2]%COULEURS.length][1]+'"><i></i>'+esc(j[1])+(sc.get(j[0])?' <b>'+'💥'.repeat(Math.min(5,sc.get(j[0])))+'</b>':'')+'</span>').join('')}
  $('joueurs').style.opacity=m?1:0;
  /* le QR code, sur l'écran qui mène */
  const carte=$('carte');carte.hidden=!m||!!v.id;if(m){const l=lienManette(v);if(l!==qrDe){qrDe=l;REGIE.qr($('c_qr'),l);$('c_code').textContent=v.c}carte.classList.toggle('petit',J.length>0)}
  /* qui suis-je (pendant qu'on range les écrans) */
  const B=$('badge');B.classList.toggle('on',!!v.id&&!$('dplan').open);if(v.id&&v.moi){B.style.setProperty('--k',TEINTES[v.moi[1]%TEINTES.length][1]);$('b_nom').textContent=v.moi[0];$('b_tx').textContent=TEINTES[v.moi[1]%TEINTES.length][0]+(m?' · écran principal':'')}
  /* la pastille : où part la balle, qui vient de la lancer */
  for(const f of v.fl||[]){if(f[0]<=flVu)continue;flVu=f[0];if(f[1]!==sid)continue;const e=$('fleche');e.textContent=f[2];e.style.setProperty('--k',f[3]);e.classList.toggle('haut',!!f[4]);e.classList.add('on');flT=T()+1.7}
  if(flT&&T()>flT){flT=0;$('fleche').classList.remove('on')}
  if($('dplan').open)dessinePlan(v);boutons()}
setInterval(()=>{if(flT&&T()>flT){flT=0;$('fleche').classList.remove('on')}if(vue&&role){const h=P.heure(),tx=vue.tx;if(tx&&h>=tx.fin)$('haut').classList.remove('on');else if(tx)$('h_bar').style.transform='scaleX('+clamp((tx.fin-h)/Math.max(.1,tx.d),0,1)+')'}},100);

function boutons(){const m=role==='maitre',s=role==='satellite';$('l_objet').hidden=$('l_nombre').hidden=$('nouveau').hidden=$('relier').hidden=$('patate').hidden=!m;$('plan').hidden=!role||!vue||(vue.nE|0)<2;$('seul').hidden=!s;
  if(m){$('patate').disabled=ph!=='attente'||tels().length<2;$('patate').textContent=ph==='attente'?'Lancer une patate chaude':'Patate chaude en cours';if(document.activeElement!==$('objet'))$('objet').value=REGL.objet;if(document.activeElement!==$('nombre'))$('nombre').value=REGL.nb}}
let bouge=performance.now();const reveil=()=>{bouge=performance.now();document.body.classList.remove('calme')};addEventListener('mousemove',reveil);addEventListener('pointerdown',reveil);
setInterval(()=>{if(performance.now()-bouge>4000&&!$('lier').open&&!$('dplan').open)document.body.classList.add('calme')},500);
const son=()=>SONS.demarre();addEventListener('pointerdown',son);addEventListener('keydown',son);
$('plein').onclick=()=>{SONS.demarre();if(P)P.capteurs();const e=CADRE?null:document.documentElement;if(e&&!document.fullscreenElement&&e.requestFullscreen)e.requestFullscreen().catch(()=>{});$('plein').classList.remove('vif')};
$('patate').onclick=()=>{if(role==='maitre')proposePatate(null)};
$('objet').onchange=()=>{REGL.objet=clamp(+$('objet').value|0,-1,3);ls('ba_objet',REGL.objet);[...balles.values()].forEach(supprime);nBalle=0;$('objet').blur()};
$('nombre').onchange=()=>{REGL.nb=clamp(+$('nombre').value|0,0,3);ls('ba_nb',REGL.nb);$('nombre').blur()};
$('nouveau').onclick=()=>{if(role!=='maitre')return;code=gen();ls('ba_code',code);for(const[id,p]of postes)if(!p.local)postes.delete(id);ph='attente';departA=0;texte=null;relais()};
$('relier').onclick=()=>{$('lier').showModal();$('lcode').value='';$('lcode').focus()};
$('lform').onsubmit=e=>{e.preventDefault();const c=$('lcode').value.toUpperCase().replace(/[^A-Z]/g,'');if(c.length===4&&c!==code)suivre(c);else $('lier').close()};
$('seul').onclick=()=>{location.replace(location.pathname+'?'+new URLSearchParams([...Q,['seul','1']]))};
addEventListener('pagehide',()=>{if(role==='satellite'&&P){P.rend();salue()}});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&role==='satellite'&&P)P.rend()});

/* ---------- le plan des écrans : on les range comme on les voit dans la pièce ---------- */
const PL={x0:-1.4,l:7.4,h:7.4/2.1,choisi:'',tire:null,loc:{}};let identT=0;
$('plan').onclick=()=>{PL.choisi='';PL.loc={};$('dplan').showModal();if(vue)dessinePlan(vue);emet({k:'ident',on:1});identT=setInterval(()=>emet({k:'ident',on:1}),4000)};
$('dplan').addEventListener('close',()=>{clearInterval(identT);emet({k:'ident',on:0})});
$('p_ok').onclick=()=>$('dplan').close();$('p_auto').onclick=()=>{PL.loc={};emet({k:'plan',auto:1})};
function dessinePlan(v){const Z=$('p_zone'),W=Z.clientWidth,k=W/PL.l,E=v.ec||[];if(!W)return;const vus=new Set();
  for(const e of E){const[id,nom,kk,ty,x,y,l,h,sz]=e;vus.add(id);let d=Z.querySelector('[data-id="'+id+'"]');
    if(!d){d=document.createElement('div');d.dataset.id=id;Z.append(d);d.addEventListener('pointerdown',ev=>{PL.choisi=id;const r=d.getBoundingClientRect();PL.tire={id,dx:ev.clientX-(r.left+r.width/2),dy:ev.clientY-(r.top+r.height/2),sol:d.classList.contains('sol')};try{d.setPointerCapture(ev.pointerId)}catch(x){}ev.preventDefault();dessinePlan(vue)});
      d.addEventListener('pointermove',ev=>{const t=PL.tire;if(!t||t.id!==id)return;const r=Z.getBoundingClientRect(),kk=r.width/PL.l;PL.loc[id]={x:clamp((ev.clientX-t.dx-r.left)/kk+PL.x0,-1.2,5.8),y:t.sol?2.4:clamp((ev.clientY-t.dy-r.top)/kk,.2,2.45),t:T()};dessinePlan(vue)});
      const fin=()=>{const t=PL.tire;if(!t||t.id!==id)return;PL.tire=null;const q=PL.loc[id];if(q)emet({k:'plan',s:id,x:r2(q.x),y:r2(q.y)})};d.addEventListener('pointerup',fin);d.addEventListener('pointercancel',fin)}
    const q=PL.loc[id]&&(PL.tire&&PL.tire.id===id||T()-PL.loc[id].t<2.5)?PL.loc[id]:{x,y},sol=ty==='sol',lw=Math.max(sol?150:66,l*k),hh=Math.max(sol?40:42,(sol?.5:h)*k),cy=sol?PL.h*k*.88:q.y*k;
    d.className=(sol?'sol ':'')+(id===PL.choisi?'choisi ':'')+(id===sid?'ici':'');d.style.cssText='--k:'+TEINTES[kk%TEINTES.length][1]+';left:'+((q.x-PL.x0)*k-lw/2)+'px;top:'+(cy-hh/2)+'px;width:'+lw+'px;height:'+hh+'px';d.textContent=nom}
  for(const d of[...Z.children])if(!vus.has(d.dataset.id))d.remove();
  /* l'écran choisi : sa taille */
  const U=$('p_un'),c=E.find(e=>e[0]===PL.choisi),cle=c?c[0]+c[8]+c[1]:'';if(U.dataset.de!==cle){U.dataset.de=cle;U.textContent='';
    if(!c)U.innerHTML='<span style="color:#8d96ab">Touchez un écran pour dire ce que c’est (télé, tablette…).</span>';
    else if(c[3]==='sol')U.innerHTML='<b style="--k:'+TEINTES[c[2]%TEINTES.length][1]+'">'+esc(c[1])+'</b> l’image projetée au sol : la balle y tombe depuis les écrans du mur.';
    else{U.innerHTML='<b style="--k:'+TEINTES[c[2]%TEINTES.length][1]+'">'+esc(c[1])+'</b> C’est :';for(const s of['tab','pc','large','tv']){const b=document.createElement('button');b.type='button';b.textContent=TAILLES[s].n;if(s===c[8])b.className='vif';b.onclick=()=>emet({k:'sz',s:c[0],sz:s});U.append(b)}}}}

/* =====================================================================================================================
   LE DÉPART : un autre écran mène-t-il déjà dans cette maison ? On écoute deux secondes et demie ; sinon, cet écran mène.
   ===================================================================================================================== */
(async()=>{sid=await identite();const sz=devine();
  P=POSTE.cree({canvas:$('gl'),id:sid,genre:'e',vue:MUR?'mur':'sol',sz,dit:emet,garde:Q.has('garde'),net:Q.has('net')});
  if(!P){$('etat').textContent='Cet appareil ne sait pas dessiner la balle (WebGL manque).';return}
  const change=P.change;P.change=s=>{change(s);ls('ba_sz_'+sid,P.sz)};P.demarre();$('etat').textContent='On cherche les autres écrans…';
  window.BA={get role(){return role},get code(){return code},get sid(){return sid},P,postes,balles,get plan(){return plan},get ph(){return ph},PT,get vue(){return vue},tels,ecrans,get file(){return file},REGL,STATS,proposePatate,get texte(){return texte},get dT(){return P.dT}};
  const suit=/suit=([A-Z]{4})/.exec(location.hash);
  if(Q.has('seul'))maitre();else{if(suit){role='satellite';code=suit[1]}ecoute();if(suit)satellite(suit[1]);
    else{const t0=performance.now(),t=setInterval(()=>{if(role)return clearInterval(t);const n=performance.now();if((cherche&&n-cherche>2600)||n-t0>7000){clearInterval(t);maitre()}},100)}}})();
}
