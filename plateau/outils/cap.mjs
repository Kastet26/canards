/* Captures de l'écran du grand plateau, phase par phase, sans téléphone : les candidats sont inventés, l'horloge est avancée à la main.
   node cap.mjs dossier  (S=phase:instant,phase…  VW VH  ECRAN=mur|sol  N=candidats  DPR  GL=1 pour la pleine finesse du décor  NU=1 sans les boutons)
   Site servi sur 8800, relais aedes sur 8899. */
import {createRequire} from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');
const D=process.argv[2]||'.',E=process.env,VW=+(E.VW||1600),VH=+(E.VH||900),N=+(E.N??5),V=(E.S||'attente').split(',');
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']}),p=await b.newPage({viewport:{width:VW,height:VH},deviceScaleFactor:+(E.DPR||1)});
p.on('pageerror',e=>console.log('ERREUR',e.message,(e.stack||'').split('\n')[1]));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|swiftshader|fallback|GroupMarker/i.test(m.text()))console.log(m.type(),m.text().slice(0,400))});
await p.addInitScript(g=>{window.__pause=true;if(!g)window.__banc=1},E.GL?1:0);await p.addInitScript(q=>window.QN=q,+(E.Q||0));
await p.goto('http://127.0.0.1:8800/plateau/?relais=ws://127.0.0.1:8899&ecran='+(E.ECRAN||'mur'));
await p.waitForFunction(()=>window.__ecran&&__ecran.STUDIO.charges().length>=3,null,{timeout:40000}).catch(()=>console.log('images non chargées'));
await p.waitForFunction(()=>__ecran.relaisOk>=0,null,{timeout:5000}).catch(()=>console.log('pas de relais'));
const NOMS=['Camille','Léa','Marco','Inès','Papi Jo','Sarah','Tom','Zoé','Karim','Lucie','Hugo','Mamie'];
await p.evaluate(([N,NOMS])=>{const X=__ecran;for(let i=0;i<N;i++){const q=X.nouveau('t'+i,NOMS[i]);q.c=[0,5,2,3,8,1,4,6,7,9,10,11][i];q.arr=i;X.J.set(q.id,q)}
  window.pose=(ph,op)=>{const{S,J,G}=X,L=[...J.values()];X.accueil();L.forEach((q,i)=>{q.vu=1e9;q.sc=q.va=[820,640,590,410,300,760,150,90,350,480,520,40][i];q.st.bon=6-i%4;q.st.buzz=i%3;q.st.clap=i*7;q.st.vf=9+i;q.st.vit=3+i});
    const Q=k=>X.QCM[k],fz=(s,b)=>L.forEach((q,i)=>{q.rep=i%4===3?(b+1)%4:b;q.tr=3+i*.7;q.gain=q.rep===b?85-i*5:0});
    let t=+op||0;const p2=op.split('/');if(p2[1])t=+p2[0];const al=(s)=>X.etape(s);
    if(ph==='attente'){t=t||3;L.forEach((q,i)=>q.pret=i%2===0)}
    else if(ph==='generique')al({ph,m:0}),t=t||1.6;
    else if(ph==='annonce')al({ph,m:+(p2[1]||0)}),t=t||2.5;
    else if(ph==='qcm'||ph==='qcmrep'){const mise=p2[1]==='m';al({ph:'qcm',m:mise?4:0,q:Q(+((window.QN||0)||20)),i:1,tot:4,mise});if(mise)L.forEach((q,i)=>{q.stk=[0,150,300,q.sc][i%4];q.mi=i%4});L.slice(0,3).forEach(q=>{q.rep=S.d.b;q.tr=4});if(ph==='qcmrep'){fz(S.d,S.d.b);al({...S.d,ph:'qcmrep'})}t=t||(ph==='qcm'?6:4)}
    else if(ph==='buzz'||ph==='buzzrep'){al({ph:'buzz',m:1,q:ENIGMES[+((window.QN||0)||3)],i:0,tot:3});S.d.te=11;S.d.n=3;if(p2[1]==='m'){S.d.qui=L[1];S.d.tm=X.now()+t-3}if(ph==='buzzrep'){S.d.gag=L[1];S.d.v=150;al({...S.d,ph:'buzzrep'})}t=t||3}
    else if(ph==='eclair'||ph==='eclairrep'){const B=[...X.S.R];X.va;al({ph:'eclair',m:2,L:VF.slice(0,70).map((x,i)=>x),D:30});L.forEach((q,i)=>{q.vi=8+i;q.vfB=6+i%5;q.serie=i%7;q.gain=120+i*30});if(ph==='eclairrep')al({...S.d,ph:'eclairrep'});t=t||(ph==='eclair'?9:3)}
    else if(ph==='nombre'||ph==='nombrerep'){al({ph:'nombre',m:3,q:NOMBRES[+((window.QN||0)||2)],i:0,tot:3});const q0=S.d.q;L.forEach((q,i)=>{q.nb=Math.round((q0[2]+(q0[3]-q0[2])*((i*.37+.2)%1))/q0[4])*q0[4];q.tr=5+i;if(i%2)q.nbOk=1});if(ph==='nombrerep')al({...S.d,ph:'nombrerep'});t=t||(ph==='nombre'?6:5.5)}
    else if(ph==='mise'){al({ph,m:4,q:Q(30),i:0,tot:3});L.slice(0,3).forEach((q,i)=>q.mi=i+1);t=t||4}
    else if(ph==='classement'){L.forEach((q,i)=>q.va=q.sc-[90,300,20,200,60][i%5]);al({ph,m:1});t=t||4}
    else if(['finannonce','duel','duelrep','boum','victoire','fin'].includes(ph)){al({ph:'finannonce',m:5});t=t||3;if(ph!=='finannonce'){G.fin.P=ph==='boum'?[78,104]:[46,71];X.STUDIO.cuves(G.fin.P[0]/100,G.fin.P[1]/100);G.fin.nq=3;al({ph:'duel',m:5});if(ph==='duelrep'){G.fin.J.forEach((q,i)=>{q.rep=i?S.d.b:(S.d.b+1)%4;q.tr=3+i});L.forEach((q,i)=>{if(!G.fin.J.includes(q)){q.rep=i%2?S.d.b:0;q.tr=4}});al({...S.d,ph:'duelrep'})}else if(ph!=='duel'){al({ph:'boum',m:5});if(ph!=='boum'){al({ph:'victoire',m:5});if(ph==='fin')al({ph:'fin',m:5})}}}if(ph==='boum'&&!+op)t=1}
    const T0=S.t0;if(ph==='generique'&&false)0;for(let x=.05;x<t;x+=.05){const k=S.k;X.tick(T0+x,.05);if(S.k!==k){console.warn('phase changée en route '+ph+' → '+S.ph+' à '+x.toFixed(2));break}X.STUDIO.etat&&0}
    X.avance(T0+t-X.now());X.dessine(T0+t,.05);return S.ph}},[N,NOMS]);
if(E.NU)await p.addStyleTag({content:'body>:not(canvas):not(script),#geogame-barre{display:none!important}'});
for(const s of V){const[ph,op='']=s.split(':');const d=Date.now();
  await p.evaluate(([a,b])=>{pose(a,b);const X=__ecran,T=X.now();for(let i=0;i<4;i++)X.STUDIO.dessine(T-1.5+i*.4,document.getElementById('hud'));for(const r of[.2,.1,0]){X.dessine(T-r,.05);X.STUDIO.dessine(T-r,document.getElementById('hud'))}},[ph,op]).catch(e=>console.log('ERREUR',ph,e.message.slice(0,500)));
  const f=`${D}/${ph}${op?'-'+op.replace('/','_'):''}.jpg`;await p.screenshot({path:f,type:'jpeg',quality:88});console.log(f,Date.now()-d,'ms')}
await b.close();
