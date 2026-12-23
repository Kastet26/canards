/* captures de l'écran par état : S=liste d'états, N joueurs, VW VH, X suffixe. Serveur local 8800, relais local 8899. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const W=+(process.env.VW||1280),H=+(process.env.VH||720),N=+(process.env.N||4),X=process.env.X||'',S=(process.env.S||'salle').split(','),D=+(process.env.D||0);
const b=await pw.chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const errs=[];
const p=await(await b.newContext({viewport:{width:W,height:H}})).newPage();p.on('pageerror',e=>errs.push(e.message+(e.stack||'').slice(0,400)));p.on('console',m=>{if(m.type()==='error')errs.push(m.text().slice(0,500))});
await p.addInitScript(()=>{window.__banc=1;window.__pause=1;let t=10000;performance.now=()=>t;
  /* avance l'horloge de s secondes ; seule la dernière image est vraiment calculée */
  window.__av=(s,pas=.05)=>{const n=Math.max(1,Math.round(s/pas));for(let k=0;k<n;k++){t+=pas*1000;for(const q of __ecran.J.values())q.vu=t/1000;const R=SCENE.R,r=R.render,cp=SCENE.comp,cr=cp&&cp.render;if(k<n-1){R.render=()=>{};if(cp)cp.render=()=>{}}__ecran.image();R.render=r;if(cp)cp.render=cr}}});
await p.goto('http://127.0.0.1:8800/braquage/index.html?relais='+encodeURIComponent('ws://127.0.0.1:8899'));await p.waitForTimeout(1500);await p.addStyleTag({content:'#barre,#gg-retour,a[href*="menu.html"]{display:none!important}'});
await p.evaluate(N=>{['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Camille','Noé','Lou','Sacha'].slice(0,N).forEach((n,i)=>{const q=__ecran.nouveau('p'+i,n,[1,2,0,3,4,5,6,8,9,7,10,11][i]);q.arr=i;__ecran.J.set(q.id,q)})},N);
for(const s of S){const t=Date.now();await p.evaluate(([s,D])=>{const Q=__ecran,B=Q.B,L=()=>[...Q.J.values()];
  if(s==='salle'){__av(3);return}
  if(Q.ph==='attente'){Q.casse()}
  if(s==='equipe'){__av(3);return}
  const va=d=>{B.portes=d;B.niv=d;for(let i=0;i<4;i++)B.ouv[i]=i<d?1:0;B.duree=300;B.fin=performance.now()/1000+171;Q.debutPorte(d);__av(1.5)};
  if(s==='porte'){va(D);L().forEach((q,i)=>{if(q.ta==='guet'){q.bat=.7;return}if(i%3===1){Q.geste(q,['ok'])}else q.pr=[.35,.6,.8,.15][i%4]});__av(.6);return}
  if(s==='prets'){va(D);L().forEach(q=>Q.geste(q,['ok']));__av(.6);return}
  if(s==='tiennent'){va(D);L().forEach(q=>Q.geste(q,['ok']));L().forEach((q,i)=>{if(i!==2)Q.geste(q,['d'])});__av(.8);return}
  if(s==='repere'){va(D);const q=L().find(q=>q.ta!=='guet');q.w=1;q.wT=1e9;q.immun=0;const cm=B.cams[0];if(cm){cm.segs=[[performance.now()/1000-1,q.ang,0]]}else Q.geste(q,['err','crochet']);__av(.9);return}
  if(s.startsWith('ouvre')){va(D);L().forEach(q=>Q.geste(q,['ok']));L().forEach(q=>Q.geste(q,['d']));__av(1.2);__av(+s.slice(5)||1.6);return}
  if(s==='coffre'){va(3);B.d=3;B.portes=4;Q.ouvre();__av(7.4);__av(2.5);return}
  if(s==='pillage'||s==='filent'){va(3);B.d=3;B.portes=4;Q.ouvre();__av(7.4);__av(10.2);__av(12);L().forEach((q,i)=>{Q.prend(q,6+i*5)});__av(.2);L().forEach((q,i)=>{Q.prend(q,2)});if(s==='filent')L().forEach((q,i)=>{if(i)Q.geste(q,['d'])});__av(.25);return}
  if(s==='fuite'){va(3);B.d=3;B.portes=4;Q.ouvre();__av(7.4);__av(10.2);L().forEach((q,i)=>{Q.prend(q,16+i*9)});L().forEach(q=>Q.geste(q,['d']));__av(1.2);__av(2);return}
  if(s==='police'){va(2);L()[1].vus=2;B.fin=performance.now()/1000+.1;__av(.3);__av(6);return}
  if(s==='police2'){va(3);B.d=3;B.portes=4;Q.ouvre();__av(7.4);__av(10.2);L().forEach((q,i)=>{if(i>1)Q.geste(q,['d'])});B.finP=performance.now()/1000+.1;__av(.3);__av(6);return}
  if(s==='bilan'){va(3);B.d=3;B.portes=4;Q.ouvre();__av(7.4);__av(10.2);L().forEach((q,i)=>{Q.prend(q,16+i*9);q.temps=[20-i]});L()[1].vus=2;L().forEach(q=>Q.geste(q,['d']));__av(1.2);__av(7);__av(3);return}
 },[s,D]);await p.screenshot({path:'/home/user/shots/bq_'+s+X+'.jpg',type:'jpeg',quality:88});console.log(s,Date.now()-t,'ms')}
console.log(errs.length?errs.slice(0,6):'aucune erreur');await b.close();
