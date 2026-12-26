/* Le bazar de minuit : planche de captures de l'écran, sans téléphone (des joueurs factices répondent à la place).
   node vue.mjs   (CAP=dossier des captures  NJ=nombre de joueurs  ECRAN=mur|sol  VW/VH taille de l'écran  DPR=finesse  QUOI=liste de vues, ex. "juge,jugerev"  OBJ=produit de la première manche, ex. tomates)
   Site servi sur 8800 (python3 -m http.server 8800 à la racine du dépôt). Sort en erreur si la page plante. */
import {createRequire} from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');
const E=process.env,CAP=E.CAP||'/tmp/bazar-vues',NJ=+(E.NJ||5),B='http://127.0.0.1:8800/bazar/',R='ws://127.0.0.1:8899',err=[],dort=t=>new Promise(r=>setTimeout(r,t)),QUOI=(E.QUOI||'').split(',').filter(Boolean);
require('fs').mkdirSync(CAP,{recursive:true});
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const c=await b.newContext({viewport:{width:+(E.VW||1280),height:+(E.VH||720)},deviceScaleFactor:+(E.DPR||1)}),p=await c.newPage();
p.on('pageerror',x=>err.push(x.message+' '+(x.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error'&&!/favicon|404|ERR_/.test(m.text()))err.push('console '+m.text().slice(0,300))});
await p.addInitScript(()=>{try{localStorage.removeItem('bz_vus');localStorage.setItem('bz_duree','1');localStorage.setItem('bz_manche','0')}catch(x){}});
await p.goto(`${B}?relais=${R}&ecran=${E.ECRAN||'mur'}`);await p.waitForFunction(()=>window.__ecran&&__ecran.BOUTIQUE.etat.pret,null,{timeout:40000}).catch(()=>err.push('le décor ne se charge pas'));
await p.evaluate(nj=>{const X=__ecran,NOMS=['Léa','Marco','Inès','Papi Jo','Sarah','Tom','Zoé','Karim','Lucie','Hugo','Mamie','Bruno'];let seq=0;
  /* un geste d'un joueur factice (ou un simple signe de vie) */
  window.j=(i,a,b)=>X.recoit(SUJET+X.code+'/j/robot'+i,{id:'robot'+i,n:NOMS[i],c:i,t:1,x:a?[[++seq,X.S.k,a,b]]:[]},null);
  window.vie=()=>{for(let i=0;i<nj;i++)j(i)};
  /* aller à la première étape de ce nom, puis avancer de s secondes */
  window.va=(ph,s=0)=>{const i=X.S.R.findIndex(e=>e.ph===ph);if(i>=0)X.va(i);if(s){X.avance(s);vie()}};
  window.av=s=>{X.avance(s);vie()};window.nj=nj;vie()},NJ);
let n=0;const photo=async nom=>{if(QUOI.length&&!QUOI.includes(nom.split('-')[0]))return;await dort(+(E.POSE||900));await p.screenshot({path:`${CAP}/${String(++n).padStart(2,'0')}-${nom}.jpg`,type:'jpeg',quality:88})};
const ev=f=>p.evaluate(f);
await ev(()=>{for(let i=0;i<nj-1;i++)j(i,'P',1)});await photo('attente');
await ev(()=>{__ecran.emission();av(2.2)});await photo('generique');
await ev(()=>va('annonce',1.5));await photo('annonce');
if(E.OBJ)await p.evaluate(id=>{const o=CATALOGUE.find(x=>x[0]===id),e=__ecran.S.R.find(x=>x.ph==='juge');if(o&&e){e.o=__ecran.duSoir(o);__ecran.image(id)}},E.OBJ);
await ev(()=>va('juge',1.2));await dort(600);await ev(()=>av(1.5));await photo('juge-lecture');
await ev(()=>{const X=__ecran,P=X.S.d.o.p;av(X.S.d.lu+6);[.8,1.3,.45,.97,5][0];for(let i=0;i<nj-1;i++)j(i,'M',[Math.max(1,Math.round(P*[.8,1.3,.45,.97,5,.6,1.05,.2,.9,1.6,.7,.99][i])),1])});await photo('juge');
await ev(()=>{const X=__ecran;j(nj-1,'M',[Math.max(1,Math.round(X.S.d.o.p*.66)),1]);X.suite();av(X.S.d.t1+X.S.d.dur*.55)});await photo('jugerev-monte');
await ev(()=>av(__ecran.S.d.sus-(__ecran.now()-__ecran.S.t0)+1.2));await photo('jugerev');
await ev(()=>va('course',1.2));await dort(600);await ev(()=>{const X=__ecran,P=X.S.d.c;av(X.S.d.lu+7);j(0,'T',P-300);j(1,'T',P+4000);j(1,'T',P);av(4);j(2,'T',P);j(3,'T',Math.round(P*.5/100)*100)});await photo('course');
await ev(()=>{__ecran.suite();av(2.6)});await photo('courserev');
await ev(()=>va('etiq',7));await ev(()=>{const X=__ecran,B=X.S.d.B;j(0,'E',[B,1]);j(1,'E',[[B[1],B[0],B[2],B[3]],1]);j(2,'E',[[B[3],B[2],B[1],B[0]],1])});await photo('etiq');
await ev(()=>{__ecran.suite();av(1+2.5*2+1)});await photo('etiqrev-deux');
await ev(()=>av(6));await photo('etiqrev');
await ev(()=>va('baisse',2));await dort(600);await ev(()=>{const X=__ecran;av(X.S.d.tb-X.now()-2.2)});await photo('baisse-depart');
await ev(()=>{const X=__ecran;av(X.S.d.tb-X.now()+3);j(0,'B',X.now())});await dort(300);await ev(()=>{av(4);j(1,'B',__ecran.now());av(3);j(2,'B',__ecran.now())});await photo('baisse');
await ev(()=>{const X=__ecran;av(5.5);j(3,'B',X.now());X.suite();av(X.S.d.t1+X.S.d.dur*.5)});await photo('baisserev-monte');
await ev(()=>av(__ecran.S.d.sus-(__ecran.now()-__ecran.S.t0)+1.2));await photo('baisserev');
await ev(()=>va('classement',2.6));await photo('classement');
await ev(()=>{const X=__ecran,i=X.S.R.findIndex(e=>e.ph==='annonce'&&e.m===4);X.va(i);av(1.5)});await photo('annonce-finale');
await ev(()=>va('lot',9));await ev(()=>{const X=__ecran,P=X.S.d.somme;for(let i=0;i<nj-1;i++)j(i,'M',[Math.max(1,Math.round(P*[.8,1.3,.45,.97,2,.6,1.05,.2,.9,1.6,.7,.99][i])),1])});await photo('lot');
await ev(()=>{const X=__ecran;j(nj-1,'M',[Math.round(X.S.d.somme*.3),1]);X.suite();av(1.2+2.4*2.6)});await photo('lotrev-ticket');
await ev(()=>av(__ecran.S.d.sus-(__ecran.now()-__ecran.S.t0)+1.5));await photo('lotrev');
await ev(()=>{__ecran.suite();av(2)});await dort(400);await ev(()=>{if(__ecran.S.ph!=='fin')va('fin',2)});await photo('fin');
await ev(()=>av(7));await photo('fin-gage');
await b.close();console.log(n,'captures dans',CAP);if(err.length){console.log('ERREURS\n'+[...new Set(err)].join('\n'));process.exit(1)}
