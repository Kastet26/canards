/* Une bataille entière avec de vraies pages de téléphone, jouées par des automates qui touchent l'image et les vrais boutons.
   N téléphones ; K manche de départ ; ARRIVE=1 : un retardataire entre en plein combat ; DEPART=k : le téléphone k s'en va ; CHANGE=1 : le premier change de camp à l'accueil ;
   RELAIS=1 : pas de liaison directe ; FORT=x : tirs x fois plus dévastateurs (parties courtes) ; MANCHES=n : s'arrêter après n manches ; ECRAN=mur|sol ; ES=1 photographie aussi l'écran.
   Captures /home/user/shots/cht_*.jpg (NOSHOT=1 pour s'en passer). Site sur 8800, relais local sur 8899. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const E=process.env,N=+(E.N||2),X=E.X||'',B0='http://127.0.0.1:8800/chateaux/',RL='relais='+encodeURIComponent('ws://127.0.0.1:8899'),MAX=+(E.MAX||100)*1000,SHOT=!E.NOSHOT,K=+(E.K||0),MM=+(E.MANCHES||9);
const NOMS=['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Camille','Noé','Lou','Sacha','Retard'];
const b=await pw.chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const errs=[],T0=Date.now(),log=(...a)=>console.log(((Date.now()-T0)/1000).toFixed(1),...a);
const s=await(await b.newContext({viewport:E.ES?{width:1280,height:720}:{width:480,height:270}})).newPage();s.on('pageerror',e=>errs.push('E '+e.message+(e.stack||'').slice(0,300)));
await s.addInitScript(()=>{window.__banc=1;window.__pasMax=.3});await s.goto(B0+'index.html?'+RL+'&ecran='+(E.ECRAN||'mur'));await s.waitForFunction(()=>window.__ecran&&__ecran.pret2&&__ecran.relaisOk>=0,null,{timeout:60000});await s.addStyleTag({content:'#barre,#credit,#geogame-retour{display:none!important}'});
const coupe=()=>s.evaluate(()=>{const R=SCENE.R;if(!R.__r){R.__r=R.render;R.render=()=>{}}}),ecran=async n=>{if(!E.ES)return;await s.evaluate(()=>{const R=SCENE.R;if(R.__r){R.render=R.__r;R.__r=null}});await s.waitForTimeout(500);await s.screenshot({path:'/home/user/shots/cht_ecran_'+n+X+'.jpg',type:'jpeg',quality:86});await coupe()};
await coupe();await s.evaluate(([K,F])=>{__ecran.manche0=K;if(F!==1){const r=CH.resistance;CH.resistance=(...a)=>r(...a)/F}},[K,+(E.FORT||1)]);
const code=await s.evaluate(()=>__ecran.code),tel=[];
/* un doigt qui vise, tire, tourne la manivelle, chasse les abeilles et répare, avec des gestes à vitesse humaine */
const automate=()=>{const $=i=>document.getElementById(i),cv=$('cv'),M=__manette;window.__c=null;window.__tirs=0;let e=0,k=0,ang=0,att=0,tk=0;const ev=(el,t,x,y)=>el.dispatchEvent(new PointerEvent(t,{pointerId:7,clientX:x,clientY:y,bubbles:true,cancelable:true,pointerType:'touch'}));
  setInterval(()=>{tk++;if(M.page!=='jeu')return;const r=cv.getBoundingClientRect(),X=r.left+r.width/2,Y=r.top+r.height/2;
    if(M.AB.length){if(e){ev(cv,'pointerup',X,Y);e=0}if(tk%14===0)ev(M.AB[0].e,'pointerdown',0,0);return}
    if($('repare').classList.contains('on')){if(e){ev(cv,'pointerup',X,Y);e=0}if(tk%5===0)ev($('repare'),'pointerdown',0,0);return}
    if(M.arme<1){if(e===1){ev(cv,'pointerup',X,Y);e=0}const[cx,cy]=M.centreM(),R=M.rayonM(),p=()=>[r.left+cx+R*Math.cos(ang),r.top+cy+R*Math.sin(ang)];if(!e){e=2;ev(cv,'pointerdown',...p())}ang+=.24;ev(cv,'pointermove',...p());return}
    if(e===2){ev(cv,'pointerup',X,Y);e=0;att=tk+20}
    const c=window.__c;if(tk<att||!c||M.ph!=='jeu'&&M.ph!=='attente')return;
    if(!e){e=1;k=0;window.__v=c;ev(cv,'pointerdown',X,Y);return}
    k++;const v=window.__v,L=(10+v.p*(M.portee()-10))*Math.min(1,k/30),s=M.sens();ev(cv,'pointermove',X-s*Math.cos(v.a)*L,Y+Math.sin(v.a)*L);if(k>=40){ev(cv,'pointerup',X,Y);e=0;window.__tirs++;att=tk+20}},30)};
async function entre(i){const c=await b.newContext({viewport:E.PETIT?{width:360,height:560}:{width:390,height:760},deviceScaleFactor:2,isMobile:true,hasTouch:true}),p=await c.newPage();p.on('pageerror',e=>errs.push('T'+i+' '+e.message+(e.stack||'').slice(0,300)));if(E.RELAIS)await p.addInitScript(()=>{window.RTCPeerConnection=undefined});await p.goto(B0+'m.html?'+RL+'&ecran='+(E.ECRAN||'mur')+'#'+code+'-0');
  await p.fill('#nom',NOMS[i]);if(!i&&SHOT)await p.screenshot({path:'/home/user/shots/cht_accueil'+X+'.jpg',type:'jpeg',quality:85});await p.click('#go');await p.evaluate(automate);tel[i]=p;return p}
await Promise.all(Array.from({length:N},(_,i)=>entre(i)));
await s.waitForFunction(n=>__ecran.J.size===n,N,{timeout:20000});log('arrivés',N);const photo=async(p,n)=>{if(SHOT&&p)await p.screenshot({path:'/home/user/shots/cht_'+n+X+'.jpg',type:'jpeg',quality:85})};
await tel[0].waitForTimeout(900);await photo(tel[0],'salon');await ecran('salon');
if(E.CHANGE){const a=await s.evaluate(()=>[...__ecran.J.values()].map(p=>p.eq).join(''));const e=await tel[0].evaluate(()=>__manette.camp);await tel[0].click('[data-eq="'+(1-e)+'"]');await tel[0].waitForTimeout(900);log('changement de camp',a,'puis',await s.evaluate(()=>[...__ecran.J.values()].map(p=>p.eq).join('')),'téléphone',await tel[0].evaluate(()=>__manette.camp))}
await tel[0].waitForTimeout(3000);await tel[0].click('#debut');
let ph='',nm=0,vu=new Set(),venu=false,parti=false,tPh=0;const stat=[];
while(Date.now()-T0<MAX){const L=await s.evaluate(()=>{const Q=__ecran,V={};for(const p of Q.J.values()){const o=PHYS.chateaux[1-p.eq].filter(b=>b.fixe&&b.p.part==='donjon'&&b.p.m==='pierre'&&b.c[1]>1.5);if(!o.length)continue;const c=p,q=o[Math.random()*o.length|0],a=(30+Math.random()*28)*Math.PI/180,f=PHYS.solution(c.x,c.y+2.6,q.c[0],q.c[1],CH.EQUIPES[p.eq].sens,a);if(f!==null)V[p.id]={p:Math.max(.05,Math.min(1,f*(1+(Math.random()-.5)*.09))),a}}
    return{ph:Q.ph,sc:Q.scores.join('-'),sa:[0,1].map(e=>PHYS.sante(e).toFixed(2)).join('/'),V,J:[...Q.J.values()].map(p=>({n:p.n,eq:p.eq,d:p.direct?1:0,t:p.st.tirs,pi:p.st.pierres,ar:p.arme}))}});
  if(L.ph!==ph){log(ph?'  '+ph+' a duré '+((Date.now()-tPh)/1000).toFixed(1)+' s':'','phase',L.ph,L.sc,L.sa,'|',L.J.map(p=>p.n+(p.eq?'(B)':'(R)')+(p.d?'*':'')+' '+p.t+'t'+p.pi+'p').join(' '));ph=L.ph;tPh=Date.now();if(ph==='chute')nm++;
    await tel[0].waitForTimeout(ph==='chute'?2600:ph==='fin'?3200:500);await photo(tel[0],ph);await ecran(ph+(ph==='jeu'?nm:''));if(ph==='fin'||nm>=MM)break}
  await Promise.all(tel.map((p,i)=>p&&p.evaluate(V=>{window.__c=V[__manette.moi.id]||null},L.V).catch(()=>{})));
  if(ph==='jeu'){const t=await tel[0]?.evaluate(()=>[!!__manette.vise,__manette.arme,__manette.AB.length,__manette.casseN,__manette.mu]).catch(()=>null);if(t){const z=(k,c)=>{if(c&&!vu.has(k)){vu.add(k);return photo(tel[0],k)}};await z('vise',t[0]&&t[1]>=1);await z('treuil',t[1]>.2&&t[1]<.8);await z('abeilles',t[2]>0);await z('casse',t[3]>=0);await z('special',t[4]!=='boulet')}
    if(E.ARRIVE&&!venu&&Date.now()-tPh>5000){venu=true;await entre(12);await s.waitForFunction(n=>__ecran.J.size===n,N+1,{timeout:9000}).then(()=>log('un retardataire entre'),()=>log('LE RETARDATAIRE N’ENTRE PAS'))}
    if(E.DEPART&&!parti&&Date.now()-tPh>8000){parti=true;await tel[+E.DEPART].context().close();tel[+E.DEPART]=null;log('le téléphone',E.DEPART,'s’en va')}}
  await s.waitForTimeout(150)}
log('fin',ph,JSON.stringify(await s.evaluate(()=>({n:__ecran.J.size,sc:__ecran.scores,J:[...__ecran.J.values()].map(p=>p.n+' '+p.st.tirs+' tirs '+p.st.pierres+' pierres')}))),'tirs des téléphones',await Promise.all(tel.map(p=>p&&p.evaluate(()=>__tirs).catch(()=>0))));
if(ph==='fin'&&E.REJOUE){await tel[0].evaluate(()=>document.getElementById('rejoue').click());await s.waitForFunction(()=>__ecran.ph==='annonce',null,{timeout:6000}).then(()=>log('rejouer : nouvelle bataille'),()=>log('REJOUER NE MARCHE PAS'))}
console.log(errs.length?errs.slice(0,8):'aucune erreur');await b.close();
