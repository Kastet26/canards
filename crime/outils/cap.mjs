/* Captures de l'écran de « La scène de crime », état par état, avec de faux enquêteurs (sans téléphone).
   S=attente|brief|fouille|vote|accuse|recon|coupable|bilan|lieux   N=joueurs (4)   ECRAN=sol|mur   VW VH=taille   OK=0 pour une erreur judiciaire
   TROUVE=pistes trouvées (4)  ANALYSE=pistes analysées (2)  X=suffixe du fichier  DOS=dossier des captures
   Il faut le site sur 8800 (python3 -m http.server 8800 à la racine du dépôt) et un relais MQTT local sur 8899 (aedes). */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const E=process.env,S=E.S||'fouille',N=+(E.N||4),EC=E.ECRAN||'sol',VW=+(E.VW||1280),VH=+(E.VH||720),X=E.X||'',DOS=E.DOS||'/home/user/shots',REL='ws://127.0.0.1:8899';
const b=await pw.chromium.launch({args:['--no-sandbox']});const errs=[];
const p=await(await b.newContext({viewport:{width:VW,height:VH},deviceScaleFactor:+(E.DPR||1)})).newPage();
p.on('pageerror',e=>errs.push(e.message+(e.stack||'').slice(0,400)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(m.text().slice(0,300))});
await p.addInitScript(()=>{window.__banc=1;window.requestAnimationFrame=()=>0});
await p.goto('http://127.0.0.1:8800/crime/index.html?ecran='+EC+'&relais='+encodeURIComponent(REL));
await p.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0&&__ecran.nImg>0,null,{timeout:60000});await p.addStyleTag({content:'#barre,#gg-retour,a[href*="menu.html"]{display:none!important}'});
await p.evaluate(()=>document.fonts.ready);
const info=await p.evaluate(async({S,N,OK,NT,NA})=>{const M=__ecran,C=M.C,NOMS=['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Camille','Noé','Lou','Sacha'],att=ms=>new Promise(r=>setTimeout(r,ms));let na=1;
  const env=(i,x={})=>M.recoit(SUJET+M.code+'/j/j'+i,{id:'j'+i,n:NOMS[i],c:i,...x},null),vue=()=>{M.tick();M.image()},de=o=>[...M.J.values()].find(p=>p.ou.includes(o)),num=p=>+p.id.slice(1);
  for(let i=0;i<N;i++)env(i);vue();
  if(S==='attente'){for(let i=0;i<N-1;i++)env(i,{x:[[na++,'P']]});vue();return{}}
  M.lance();vue();if(S==='brief'){M.avance(3);vue();return{}}
  M.fouille();const A=M.G.A,T=C.TYPES;
  const trouve=q=>{const pl=de(T[q.type].ch);env(num(pl),{px:q.x,py:q.y,o:T[q.type].ch,x:[[na++,'F',q.i]]})},analyse=q=>{const pl=de(T[q.type].an);env(num(pl),{px:q.x,py:q.y,o:T[q.type].an,x:[[na++,'A',q.i]]})};
  A.pistes.slice(0,NT).forEach(trouve);A.pistes.slice(0,NA).forEach(analyse);
  /* chacun quelque part, avec un outil différent si possible */
  const pris=new Set();[...M.J.values()].forEach((pl,i)=>{const o=pl.ou.find(k=>!pris.has(k))||pl.ou[0];pris.add(o);const q=A.pistes.find(k=>k.e===0&&T[k.type].ch===o),a=i*2.4;env(num(pl),{px:q?q.x+.12:Math.cos(a)*2.2,py:q?q.y+.05:Math.sin(a)*1.4,o,w:q?.6:0})});
  for(const pl of M.J.values()){pl.ax=pl.x;pl.ay=pl.y}
  if(S==='fouille'){M.avance(+(new URLSearchParams(location.search).get('t')||200));M.G.dernier=performance.now()/1000;vue();vue();return{pistes:A.pistes.map(q=>q.type+':'+q.e)}}
  if(S==='lieux'){vue();const L=M.cadre().s,c=document.getElementById('hud').getContext('2d'),P=(x,y)=>[L.x+L.w/2+x*L.ppm,L.y+L.h/2+y*L.ppm];c.font='700 11px sans-serif';c.textBaseline='middle';
    for(const[k,l]of Object.entries(C.LIEUX)){const[x,y]=P(...l.p);c.fillStyle='#0f0';c.beginPath();c.arc(x,y,4,0,7);c.fill();c.strokeStyle='#000';c.lineWidth=3;c.strokeText(k,x+6,y);c.fillStyle='#fff';c.fillText(k,x+6,y)}
    C.LEURRES.forEach((l,i)=>{const[x,y]=P(...l.p);c.strokeStyle=l.o==='uv'?'#a8f':l.o==='det'?'#fb3':'#f53';c.lineWidth=2;c.beginPath();c.arc(x,y,(l.r||.2)*L.ppm*(l.o==='det'?1:1),0,7);c.stroke();c.fillStyle=c.strokeStyle;c.fillText(l.o+i,x-8,y)});
    for(const ch of C.CHEMINS){c.strokeStyle='#0ff';c.lineWidth=1.5;c.beginPath();ch.pts.forEach(([x,y],i)=>{const[a,b]=P(x,y);i?c.lineTo(a,b):c.moveTo(a,b)});c.stroke()}return{}}
  M.G.fin=performance.now()/1000+20;M.vote('equipe');[...M.J.values()].forEach((pl,i)=>{if(S==='vote'&&i>=N-1&&N>1)return;env(num(pl),{x:[[na++,'V',OK||i%3===0&&N>2?A.coupable:(A.coupable+1)%6]]})});vue();if(S==='vote'){M.avance(12);vue();return{}}
  M.verdict();M.avance(1.8);vue();if(S==='accuse')return{};
  M.avance(M.G.v.dA+.1);vue();M.avance(2.2);vue();if(S==='recon')return{};
  for(let i=0;i<8&&M.G.v.e===1;i++){M.avance(12);vue()}M.avance(4);vue();if(S==='coupable')return{};
  M.avance(M.G.v.dC+.1);vue();M.avance(2.5);vue();return{}},{S,N,OK:E.OK!=='0',NT:+(E.TROUVE??4),NA:+(E.ANALYSE??2)});
const f=DOS+'/ce_'+S+X+'.jpg';await p.screenshot({path:f,type:'jpeg',quality:88});console.log(f,JSON.stringify(info));if(errs.length)console.log('ERREURS\n'+[...new Set(errs)].join('\n'));await b.close();
