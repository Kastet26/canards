/* Banc complet : l'écran et de vraies pages de téléphone, reliés par le relais local. Des robots jouent une garde entière :
   ils lisent l'état de l'écran, touchent les vrais boutons des plateaux et font les vrais gestes du chirurgien sur l'écran tactile.
   NT=téléphones (3)  FAUX=part de mauvais instruments (0.08)  LENT=1 un robot traîne au premier instrument (pour voir les indices)
   ARRET=n° du patient dont le cœur lâche (1 ; -1 = aucun)  PERD=1 personne ne choque (défaite)  COMPS=complications des patients 2 à 4 (ex. buee,illisible,muet)
   ECRAN=mur|sol  MAXS=durée maxi  TW TH=taille des téléphones  VW VH=taille de l'écran  SHOTS=0 sans captures  X=suffixe des captures
   Il faut le site sur 8800 (python3 -m http.server 8800 à la racine du dépôt) et un relais MQTT local sur 8899 (aedes). */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const E=process.env,NT=+(E.NT||3),FAUX=+(E.FAUX??.08),LENT=E.LENT==='1',ARRET=+(E.ARRET??1),PERD=E.PERD==='1',COMPS=(E.COMPS||'').split(',').filter(Boolean),EC=E.ECRAN||'sol',MAXS=+(E.MAXS||480),SHOTS=E.SHOTS!=='0',X=E.X||'',DOS=E.DOS||'/home/user/shots',REL='ws://127.0.0.1:8899';
const b=await pw.chromium.launch({args:['--no-sandbox']});const errs=[];
const suit=(p,n)=>{p.on('pageerror',e=>errs.push(n+' : '+e.message+(e.stack||'').slice(0,300)));p.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errs.push(n+' : '+m.text().slice(0,300))})};
const ec=await(await b.newContext({viewport:{width:+(E.VW||960),height:+(E.VH||540)}})).newPage();suit(ec,'écran');await ec.addInitScript(()=>{window.__banc=1});
await ec.goto('http://127.0.0.1:8800/urgences/index.html?ecran='+EC+'&relais='+encodeURIComponent(REL));await ec.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0,null,{timeout:60000});await ec.addStyleTag({content:'#barre,#gg-retour,a[href*="menu.html"]{display:none!important}'});
const code=await ec.evaluate(()=>__ecran.code);console.log('code',code,'écran',EC);
const NOMS=['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Camille','Noé','Lou','Sacha'],tel=[],ids=[];
for(let i=0;i<NT;i++){const cx=await b.newContext({viewport:{width:+(E.TW||390),height:+(E.TH||(i%2?700:780))},hasTouch:true,isMobile:true}),p=await cx.newPage();suit(p,'tél '+i);
  await p.goto('http://127.0.0.1:8800/urgences/m.html?relais='+encodeURIComponent(REL)+(EC==='mur'?'&ecran=mur':'')+'#'+code+'-0');await p.fill('#nom',NOMS[i]);if(i===0&&SHOTS)await p.screenshot({path:DOS+'/ut_0accueil'+X+'.jpg',type:'jpeg',quality:88});await p.click('#go');
  ids.push(await p.evaluate(()=>__manette.moi.id));tel.push(p)}
await ec.waitForFunction(n=>__ecran.J.size===n,NT,{timeout:30000});console.log(NT,'téléphones au bloc');
const pris={},cap=async(nom,i=0,une=true)=>{if(!SHOTS||une&&pris['t'+nom])return;pris['t'+nom]=1;await tel[i].screenshot({path:DOS+'/ut_'+nom+X+'.jpg',type:'jpeg',quality:88})},
  capE=async(nom,une=true)=>{if(!SHOTS||une&&pris['e'+nom])return;pris['e'+nom]=1;await ec.screenshot({path:DOS+'/ue_'+nom+X+'.jpg',type:'jpeg',quality:86})};
const att=ms=>ec.waitForTimeout(ms),de=id=>ids.indexOf(id);
await att(1200);await cap('1attente');await capE('accueil');
if(NT>1)for(const p of tel)await p.click('#pret').catch(()=>{});else await ec.evaluate(()=>__ecran.avance(36));
/* le geste du chirurgien, fait avec de vrais événements tactiles sur la page */
const opere=i=>tel[i].evaluate(async()=>{const M=__manette,pad=document.getElementById('pad'),att=ms=>new Promise(r=>setTimeout(r,ms));for(let n=0;n<40&&!M.dbg().geste;n++)await att(50);const g=M.dbg().geste;if(!g)return'pas de geste';
  const r=pad.getBoundingClientRect(),ev=(t,x,y)=>pad.dispatchEvent(new PointerEvent(t,{bubbles:true,clientX:r.left+x,clientY:r.top+y,pointerId:1,pointerType:'touch',pressure:.5,isPrimary:true}));
  if(g.type==='t'){ev('pointerdown',g.P[0][0],g.P[0][1]);for(const p of g.P){ev('pointermove',p[0],p[1]);await att(14)}ev('pointerup',0,0)}
  else if(g.type==='v'){for(let n=0;n<6;n++){const q=M.dbg().geste;if(!q)break;ev('pointerdown',q.cx,q.cy);ev('pointerup',q.cx,q.cy);await att(160)}}
  else{ev('pointerdown',g.W*.2,g.H*.5);for(let n=0;n<80&&M.dbg().geste;n++){ev('pointermove',g.W*(n%2?.8:.2),g.H*.5);await att(18)}ev('pointerup',0,0)}
  return g.type});
const plan=new Map(),faits=new Map(),t0=Date.now();let der='',evVu='',nb=0,nFaux=0,briefVu=-1,arretFait=false,lentFait=!LENT,compsMis=false;const types={};
while(Date.now()-t0<MAXS*1000){await att(200);
  const e=await ec.evaluate(()=>{const Q=__ecran,G=Q.G,T=performance.now()/1000;return{ph:Q.ph,pat:G.pat,H:Math.round(G.H),comp:G.comp||'',sauves:G.sauves,ev:G.ev&&{t:G.ev.type,e:G.ev.e,es:G.ev.essai,j:+G.ev.j.toFixed(2),ok:G.ev.ok},
    chir:G.chir.map(c=>({p:c.p,etat:c.etat,k:c.k,la:T>=c.t0,i:c.mal>=0&&(c.etat==='dem'||c.etat==='geste')?Q.instDe(c):''})),J:[...Q.J.values()].map(p=>({id:p.id,n:p.n,role:p.role,pan:p.pan,bl:T<p.bloque,ind:p.ind}))}});
  const cle=e.ph+(e.ph==='jeu'||e.ph==='brief'?' patient '+(e.pat+1)+(e.comp?' ['+e.comp+']':''):'');
  if(cle!==der){der=cle;console.log(((Date.now()-t0)/1000).toFixed(1)+' s',cle,'· cœur',e.H,'· chirurgien',e.chir.map(c=>NOMS[de(c.p)]).join(', '))}
  if(e.ph==='brief'){if(!compsMis&&COMPS.length){compsMis=true;await ec.evaluate(C=>{C.forEach((c,i)=>{__ecran.G.comps[i+1]=c})},COMPS)}
    if(briefVu!==e.pat){briefVu=e.pat;await att(1500);const ic=de(e.chir[0].p),ia=NT>1?(ic+1)%NT:0;await cap('2brief_chir'+e.pat,ic);if(NT>1)await cap('2brief_assist'+e.pat,ia);await capE('brief'+e.pat);for(const p of tel)await p.click('#compris').catch(()=>{})}}
  else if(e.ph==='jeu'&&!e.ev){
    if(e.pat===ARRET&&!arretFait&&e.chir.some(c=>c.etat==='dem')){arretFait=true;await ec.evaluate(()=>{__ecran.G.H=0})}
    const voulus=e.chir.filter(c=>c.etat==='dem').map(c=>c.i);
    for(const c of e.chir){const ic=de(c.p);
      if(c.etat==='dem'&&c.la){let v=plan.get(c.k);
        /* un instrument que personne ne passe depuis 30 s : on note tout ce qu'on sait, c'est un blocage */
        if(v&&!v.dit&&Date.now()-v.ne>45000){v.dit=1;const q=e.J.find(p=>p.pan.includes(c.i));errs.push('BLOQUÉ '+JSON.stringify({chir:c,porteur:q||null,plan:v,fait:faits.has(c.k),tel:q?await tel[de(q.id)].evaluate(()=>{const d=__manette.dbg();return{page:d.page,ph:d.ph,pan:d.pan,bl:d.bl,file:__manette.file.length}}):null}))}if(!v){v={ne:Date.now(),t:Date.now()+(lentFait?500+Math.random()*900:15500),faux:lentFait&&Math.random()<FAUX,lent:!lentFait};lentFait=true;plan.set(c.k,v);
          await att(350);await cap('3dem_'+(e.comp||'normal'),ic);const q=e.J.find(p=>p.pan.includes(c.i));if(q&&q.id!==c.p)await cap('3plateau_'+(e.comp||'normal'),de(q.id));await capE('jeu_'+(e.comp||'normal'))}
        if(v.lent&&Date.now()>v.t-1700&&!v.vu){v.vu=1;const q=e.J.find(p=>p.pan.includes(c.i));await capE('indice');if(q)await cap('3indice',de(q.id))}
        if(Date.now()<v.t||Date.now()-(faits.get(c.k)||0)<3000)continue;   /* comme un joueur, le robot retouche l'instrument si rien ne s'est passé */
        if(v.faux){v.faux=false;v.t=Date.now()+2300;const P=e.J.filter(p=>p.pan.length&&!p.bl),q=P[Math.random()*P.length|0],id=q&&q.pan.find(x=>!voulus.includes(x));
          if(id){nFaux++;await tel[de(q.id)].dispatchEvent('[data-i="'+id+'"]','pointerdown').catch(x=>errs.push('faux introuvable '+id));await att(450);await cap('4faux',de(q.id));await capE('faux')}continue}
        const q=e.J.find(p=>p.pan.includes(c.i));if(!q||q.bl)continue;if(!faits.has(c.k))nb++;faits.set(c.k,Date.now());
        await tel[de(q.id)].dispatchEvent('[data-i="'+c.i+'"]','pointerdown').catch(x=>errs.push('instrument introuvable '+c.i+' chez '+q.n))}
      else if(c.etat==='geste'&&!faits.has('g'+c.k)){faits.set('g'+c.k,1);const ty=await tel[ic].evaluate(async()=>{const M=__manette;for(let n=0;n<40&&!M.dbg().geste;n++)await new Promise(r=>setTimeout(r,50));const g=M.dbg().geste;return g?g.type:''});
        if(ty&&!types[ty]){await att(250);await cap('5geste_'+ty,ic);await capE('geste')}types[ty]=(types[ty]||0)+1;const r=await opere(ic);if(r==='pas de geste')errs.push('le téléphone de '+NOMS[ic]+' n’a pas ouvert le geste '+c.k)}}}
  else if(e.ph==='jeu'&&e.ev){const k=e.ev.t+e.ev.e+'-'+e.ev.es;
    if(e.ev.t==='arret'&&e.ev.e===1)await tel[0].dispatchEvent('.rond','pointerdown').catch(()=>{});
    if(k!==evVu){evVu=k;console.log('   ',((Date.now()-t0)/1000).toFixed(1)+' s',k,'jauge',e.ev.j,e.ev.e>=2?'ok='+e.ev.ok:'');
      const mouv=(a,r,d=1)=>Promise.all(tel.slice(d).map(p=>p.evaluate(([a,r])=>__manette.mouv(a,r),[a,r])));
      if(e.ev.t==='reveil')await mouv(.1,e.ev.e===1?.45:0,0);
      else if(e.ev.t==='arret'){await mouv(e.ev.e===1?.9:0,0,NT>1?1:0);if(NT===1&&e.ev.e!==1)await tel[0].evaluate(()=>__manette.mouv(0,0));
        if(e.ev.e===2&&!PERD)for(let i=0;i<NT;i++)await tel[i].evaluate(tot=>{const M=__manette;setTimeout(()=>{const b=document.querySelector('.rond.rouge');if(b)b.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}))},Math.max(0,(M.dbg().cible+(tot?-1.3:(Math.random()-.5)*.3))*1000))},NT>=4&&i===NT-1)}
      await att(e.ev.t==='arret'&&e.ev.e===2?1500:900);await cap('6'+e.ev.t+e.ev.e+(e.ev.e===3?(e.ev.ok?'ok':'rate'):''),NT>1?1:0);await capE(e.ev.t+e.ev.e+(e.ev.e>=2?(e.ev.ok?'ok':'rate'):''))}}
  else if(e.ph==='bilan'){if(pris.bilan!==e.pat){pris.bilan=e.pat;await att(1500);await capE('bilan');await cap('7bilan')}}
  else if(e.ph==='perdu'){if(!pris.perdu){pris.perdu=1;await att(5000);await capE('perdu');await cap('8perdu');await ec.evaluate(()=>__ecran.avance(15))}}
  else if(e.ph==='fin'){await att(2500);await capE('fin');await cap('9fin');break}}
const fin=await ec.evaluate(()=>{const Q=__ecran,G=Q.G;return{ph:Q.ph,gagne:G.gagne,sauves:G.sauves,arrets:G.arrets,record:G.record,chir:G.chir.map(c=>Q.J.get(c.p).n+' '+c.etat+' mal '+c.mal+' '+Q.instDe(c)),maux:G.maux.map(m=>m.d.id+' '+m.etat+' '+m.pas+(m.chir?' '+Q.J.get(m.chir).n:'')),plateaux:Q.ph==='jeu'?[...Q.J.values()].map(p=>p.n+' ['+p.role+'] '+p.pan.join(',')):[],J:[...Q.J.values()].map(p=>p.n+' passés '+p.passes+' faux '+p.faux+' soins '+p.soins)}});
console.log(JSON.stringify(fin),'· instruments passés par les robots :',nb,'· mauvais :',nFaux,'· gestes :',JSON.stringify(types),'· durée',((Date.now()-t0)/1000).toFixed(0),'s');console.log(errs.length?errs.slice(0,12):'aucune erreur');await b.close();
