/* Banc complet de « La scène de crime » : l'écran et de vraies pages de téléphone, reliés par le relais local.
   Des robots mènent l'enquête : ils promènent leur outil, s'arrêtent sur les pistes (et sur quelques fausses alertes),
   font les vrais gestes du labo (molette de la loupe, frottement de la poudre, bouton et tapotements du kit ADN), demandent à accuser, puis votent.
   NT=téléphones (3)  CAS=affaires à la suite (1)  PERD=1 on accuse un innocent  LEURRE=0 sans fausses alertes  ECRAN=mur|sol
   ARRIVE=s un téléphone de plus arrive en cours d'enquête  DEPART=s le dernier téléphone s'en va  DIRECT=0 sans liaison directe
   MAXS=durée maxi  TW TH=taille des téléphones  VW VH=taille de l'écran  SHOTS=0 sans captures  X=suffixe  DOS=dossier des captures
   Il faut le site sur 8800 (python3 -m http.server 8800 à la racine du dépôt) et un relais MQTT local sur 8899 (aedes). */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const E=process.env,NT=+(E.NT||3),CAS=+(E.CAS||1),PERD=E.PERD==='1',LEURRE=E.LEURRE!=='0',EC=E.ECRAN||'sol',MAXS=+(E.MAXS||300),SHOTS=E.SHOTS!=='0',X=E.X||'',DOS=E.DOS||'/home/user/shots',REL='ws://127.0.0.1:8899',ARRIVE=+(E.ARRIVE||0),DEPART=+(E.DEPART||0);
const b=await pw.chromium.launch({args:['--no-sandbox','--allow-loopback-in-peer-connection']});const errs=[];
const suit=(p,n)=>{p.on('pageerror',e=>errs.push(n+' : '+e.message+(e.stack||'').slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/404|ERR_/.test(m.text()))errs.push(n+' : '+m.text().slice(0,300))})};
const ec=await(await b.newContext({viewport:{width:+(E.VW||1280),height:+(E.VH||720)}})).newPage();suit(ec,'écran');await ec.addInitScript(()=>{window.__banc=1});
await ec.goto('http://127.0.0.1:8800/crime/index.html?ecran='+EC+'&relais='+encodeURIComponent(REL));await ec.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0&&__ecran.nImg>0,null,{timeout:60000});await ec.addStyleTag({content:'#barre,#gg-retour,a[href*="menu.html"]{display:none!important}'});
const code=await ec.evaluate(()=>__ecran.code);console.log('code',code,'écran',EC);
const NOMS=['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Camille','Noé','Lou','Sacha','Retard'],tel=[];
async function entre(i){const cx=await b.newContext({viewport:{width:+(E.TW||390),height:+(E.TH||(i%2?700:800))},hasTouch:true,isMobile:true,deviceScaleFactor:2}),p=await cx.newPage();suit(p,'tél '+i);
  if(E.DIRECT==='0')await p.addInitScript(()=>{window.RTCPeerConnection=undefined});
  await p.goto('http://127.0.0.1:8800/crime/m.html?relais='+encodeURIComponent(REL)+(EC==='mur'?'&ecran=mur':'')+'#'+code+'-0');await p.fill('#nom',NOMS[i]);if(i===0&&SHOTS)await p.screenshot({path:DOS+'/ct_0accueil'+X+'.jpg',type:'jpeg',quality:88});await p.click('#go');tel[i]=p;return p}
for(let i=0;i<NT;i++)await entre(i);
await ec.waitForFunction(n=>__ecran.J.size===n,NT,{timeout:30000});console.log(NT,'téléphones dans la brigade');
const pris={},cap=async(nom,i=0)=>{if(!SHOTS||pris['t'+nom])return;pris['t'+nom]=1;await tel[i].screenshot({path:DOS+'/ct_'+nom+X+'.jpg',type:'jpeg',quality:88})},
  capE=async nom=>{if(!SHOTS||pris['e'+nom])return;pris['e'+nom]=1;await ec.screenshot({path:DOS+'/ce_t_'+nom+X+'.jpg',type:'jpeg',quality:86})};
const att=ms=>ec.waitForTimeout(ms);
await att(1000);await cap('1attente');
/* un pas de robot, dans la page du téléphone */
const pas=(p,o)=>p.evaluate(o=>{const M=__manette,S=M.S,C=CRIME,T=C.TYPES,$=i=>document.getElementById(i),R=window.__r||(window.__r={});if(!S)return'…';
  const vis=e=>e&&e.offsetParent!==null,pe=(el,t,x,y)=>el.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:x,clientY:y,pointerId:5,pointerType:'touch',isPrimary:true,buttons:t==='pointerup'?0:1}));
  if(M.page==='attente'){R.vote=0;if(vis($('pret'))){$('pret').click();return'prêt'}return'attente'}
  if(M.page==='brief'){R.le=undefined;R.acc=0;if(vis($('compris'))){$('compris').click();return'compris'}return'brief'}
  if(M.page==='vote'){if(!R.vote){R.vote=1;document.querySelector('#suspects button[data-i="'+o.vote+'"]').click();return'vote'}return'a voté'}
  if(M.page!=='jeu')return M.page;
  const L=M.L;
  if(L){const lab=$('lab'),r=lab.getBoundingClientRect();
    if(L.m==='loupe'){const n=$('net'),v=+n.value,d=L.cible-v;n.value=Math.abs(d)<60?L.cible:v+Math.sign(d)*60;return'labo loupe '+L.prog.toFixed(2)}
    if(L.m==='poudre'){const k=R.row=(R.row||0)+1,eh=Math.min(r.height*.7,r.width*1.1),ew=eh*.72,y=r.top+r.height*.46-eh/2+eh*((k%9)+.5)/9,x0=r.left+r.width/2-ew*.55,x1=r.left+r.width/2+ew*.55;pe(lab,'pointerdown',x0,y);for(let i=1;i<=8;i++)pe(lab,'pointermove',x0+(x1-x0)*i/8,y+(i%2?4:-4));pe(lab,'pointerup',x1,y);return'labo poudre '+L.prog.toFixed(2)}
    if(L.m==='adn1'){if(!R.tient){R.tient=1;pe($('l_tenir'),'pointerdown',0,0)}return'labo adn1 '+L.prog.toFixed(2)}
    if(L.m==='adn2'){if(R.tient){R.tient=0;pe($('l_tenir'),'pointerup',0,0)}if(o.secoue)M.secoue(12);else pe($('l_tenir'),'pointerdown',0,0);return'labo adn2 '+L.prog.toFixed(2)}
    if(L.m==='fini'){if(!R.vuFini){R.vuFini=1;return'labo fini '+T[M.PS[L.i].type].trait}R.vuFini=0;R.row=0;M.secoue(0);$('l_ok').click();return'labo fermé'}
    return'labo '+L.m}
  if(M.onglet!=='outil'){M.choisit('outil');return'retour outil'}
  const ou=S.ou||[],PS=M.PS,prend=k=>{const bt=document.querySelector('#outils button[data-o="'+k+'"]');if(bt)bt.click();else M.prend(k);return'prend '+k},[x,y]=M.pos;
  const a=PS.find(q=>q.e===1&&ou.includes(T[q.type].an));
  if(a){const an=T[a.type].an;if(M.o!==an)return prend(an);if(Math.hypot(a.x-x,a.y-y)>.12){M.va(a.x+.05,a.y-.04);return'va analyser '+a.n}const bt=document.querySelector('#cibles .pastille.forte');if(bt){bt.click();return'ouvre labo '+a.n}return'attend le bouton'}
  const f=PS.find(q=>q.e===0&&ou.includes(T[q.type].ch));
  if(f){const ch=T[f.type].ch;if(M.o!==ch)return prend(ch);
    if(o.leurre&&R.le===undefined){R.le=C.LEURRES.findIndex(l=>l.o===ch&&l.t)}
    if(o.leurre&&R.le>=0&&!(S.vus||[]).includes(R.le)){const l=C.LEURRES[R.le];if(Math.hypot(l.p[0]-x,l.p[1]-y)>.1)M.va(l.p[0]+.03,l.p[1]+.03);return'leurre '+ch+' '+M.W.toFixed(2)}
    if(Math.hypot(f.x-x,f.y-y)>.14){M.va(f.x+.06,f.y+.05);return'va chercher '+f.type}return'tient '+ch+' '+M.W.toFixed(2)}
  if(PS.length&&PS.every(q=>q.e===2)&&!S.acc&&!R.acc){R.acc=1;M.choisit('indices');$('accuse').click();return'accuse'}
  return'rien à faire ('+M.o+')'},o);
const etatE=()=>ec.evaluate(()=>{const M=__ecran,G=M.G,A=G.A;return{ph:M.ph,n:M.presents().length,coupable:A?A.coupable:-1,e:A?A.pistes.map(q=>q.e).join(''):'',v:G.v?G.v.e:-1,ok:G.stats?G.stats.ok:null,direct:[...M.J.values()].filter(p=>p.direct).length,msg:G.msg?G.msg.x:''}});
const t0=Date.now();let cas=0,der='',arrive=false,parti=false,fich=false,bilan=false,vuVerdict=false;const journal=[];
while((Date.now()-t0)/1000<MAXS){const s=await etatE(),t=(Date.now()-t0)/1000;const sig=s.ph+s.e+s.v;if(sig!==der){der=sig;console.log(t.toFixed(1)+' s  écran '+s.ph+'  pistes '+s.e+(s.v>=0?'  verdict '+s.v:'')+'  directs '+s.direct+(s.msg?'  « '+s.msg.slice(0,70)+' »':''))}
  if(ARRIVE&&!arrive&&s.ph==='fouille'&&t>ARRIVE){arrive=true;await entre(tel.length);console.log(t.toFixed(1)+' s  un téléphone arrive')}
  if(DEPART&&!parti&&s.ph==='fouille'&&t>DEPART){parti=true;const p=tel.pop();await p.context().close();console.log(t.toFixed(1)+' s  un téléphone s’en va');await ec.evaluate(()=>{for(const p of __ecran.J.values())if(performance.now()/1000-p.vu>1.5)p.vu-=20})}
  const vote=PERD?(s.coupable+1)%6:s.coupable;
  const R=await Promise.all(tel.map((p,i)=>pas(p,{vote,leurre:LEURRE&&i%2===0,secoue:i%2===1}).catch(e=>'ERREUR '+e.message.slice(0,200))));
  for(let i=0;i<R.length;i++){const r=R[i];if(journal[i]!==r.replace(/ [\d.]+$/,'')){journal[i]=r.replace(/ [\d.]+$/,'');if(E.BAVARD)console.log('   '+NOMS[i]+' : '+r)}
    if(/^ERREUR/.test(r))errs.push('robot '+i+' : '+r);
    const m=r.match(/^(tient|leurre) (\w+) ([\d.]+)/);if(m&&+m[3]>.3)await cap('jeu_'+m[2]+(m[1]==='leurre'?'_leurre':''),i);
    const l=r.match(/^labo (\w+) ([\d.]+)/);if(l&&+l[2]>.45&&+l[2]<.98)await cap('labo_'+l[1],i);const f=r.match(/^labo fini (\w+)/);if(f){await att(450);await cap('fini_'+f[1],i)}
    if(/^rien|^attend/.test(r))await cap('jeu_attente_'+r.replace(/[^a-z]/g,'').slice(-6),i)}
  if(s.ph==='brief'){await att(600);await cap('2brief');await capE('brief')}
  if(s.ph==='fouille'&&/2/.test(s.e)){await capE('fouille')}
  if(s.ph==='fouille'&&(s.e.match(/2/g)||[]).length>=3&&!fich){fich=true;await tel[0].evaluate(()=>__manette.choisit('fichier'));await att(300);await cap('3fichiers');await tel[0].evaluate(()=>__manette.choisit('indices'));await att(300);await cap('4indices')}
  if(s.ph==='vote'){await att(500);await cap('5vote');await capE('vote')}
  if(s.ph==='verdict'){vuVerdict=true;if(s.v===0){await att(1500);await capE('accuse')}if(s.v===1){await att(1200);await capE('recon');await ec.evaluate(()=>__ecran.avance(9))}if(s.v===2){await att(3200);await capE('coupable');await cap('6fin');await ec.evaluate(()=>__ecran.avance(12))}
    if(s.v===3){await att(1500);await capE(s.ok?'bilan':'gage');if(s.ok!==!PERD)errs.push('verdict inattendu : ok='+s.ok);if(!bilan){bilan=true;cas++;console.log('affaire',cas,'terminée :',s.ok?'résolue':'erreur judiciaire')}await ec.evaluate(()=>__ecran.avance(31))}}
  if(s.ph==='attente'&&vuVerdict){if(cas>=CAS)break;bilan=false;vuVerdict=false;fich=false;await ec.evaluate(()=>__ecran.avance(20))}
  await att(140)}
const fin=await etatE();console.log('fin :',JSON.stringify(fin),'en',((Date.now()-t0)/1000).toFixed(0),'s');
if(cas<CAS)errs.push('seulement '+cas+' affaire(s) terminée(s) sur '+CAS);
console.log(errs.length?'ERREURS\n'+[...new Set(errs)].join('\n'):'aucune erreur');await b.close();process.exit(errs.length?1:0);
