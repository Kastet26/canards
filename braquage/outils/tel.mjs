/* Une partie entière avec de vraies pages de téléphone, jouées par des automates qui touchent les vrais boutons.
   N téléphones ; SOURD=1 : les automates n'écoutent pas le guetteur (ils se font repérer) ; GOURMAND=1 : personne ne file ;
   DEPART=k : le téléphone k s'en va à la porte 2 ; ARRIVE=1 : un retardataire entre à la porte 1 ; PILL : secondes passées à se servir.
   Captures dans /home/user/shots/bqt_*.jpg (NOSHOT=1 pour s'en passer). Serveur local 8800, relais local 8899. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const E=process.env,N=+(E.N||4),X=E.X||'',B0='http://127.0.0.1:8800/braquage/',RL='?relais='+encodeURIComponent('ws://127.0.0.1:8899'),MAX=+(E.MAX||420)*1000,SHOT=!E.NOSHOT,PILL=+(E.PILL||13),VW=+(E.VW||1280),VH=+(E.VH||720);
const NOMS=['Léa','Tom','Jules','Maëlle','Inès','Hugo','Zoé','Papy','Camille','Noé','Lou','Sacha','Retard'];
const b=await pw.chromium.launch({args:['--no-sandbox','--autoplay-policy=no-user-gesture-required','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});const errs=[],T0=Date.now(),log=(...a)=>console.log(((Date.now()-T0)/1000).toFixed(1),...a);
const s=await(await b.newContext({viewport:{width:VW,height:VH}})).newPage();s.on('pageerror',e=>errs.push('E '+e.message+(e.stack||'').slice(0,300)));
await s.addInitScript(()=>{window.__banc=1});await s.goto(B0+'index.html'+RL);await s.waitForFunction(()=>window.__ecran&&__ecran.relaisOk>=0,null,{timeout:60000});
/* rendu 3D coupé : seul le déroulé compte (ECRAN=1 pour le garder et photographier le sol) */
const coupe=()=>s.evaluate(()=>{const R=SCENE.R;if(!R.__r){R.__r=R.render;R.render=()=>{};const c=SCENE.comp;if(c){c.__r=c.render;c.render=()=>{}}}}),sol=async n=>{if(!SHOT)return;await s.evaluate(()=>{const R=SCENE.R,c=SCENE.comp;if(R.__r){R.render=R.__r;R.__r=null;if(c&&c.__r){c.render=c.__r;c.__r=null}}});await s.waitForTimeout(700);await s.screenshot({path:'/home/user/shots/bqt_sol_'+n+X+'.jpg',type:'jpeg',quality:86});await coupe()};
if(E.SON)await s.evaluate(()=>{SONS.demarre();SONS.musique(1)});await coupe();await s.addStyleTag({content:'#barre,#gg-retour,a[href*="menu.html"]{display:none!important}'});
const code=await s.evaluate(()=>__ecran.code),tel=[];
const automate=([pill,gourmand])=>{window.__c={stop:false,go:false};let ang=0,bas=false,tk=0,tp=0,ic=0;const $=i=>document.getElementById(i),
    ev=(el,type,x=0,y=0)=>el.dispatchEvent(new PointerEvent(type,{pointerId:type.length>20?2:1,clientX:x,clientY:y,bubbles:true,buttons:type==='pointerup'?0:1,pointerType:'touch'}));
  setInterval(()=>{const M=__manette,S=M.S;if(!S)return;tk++;
    if(M.page==='porte'){const O=M.O,ta=M.ta,o=S.o,d=O.dbg?O.dbg():{},cv=$('cv'),r=cv.getBoundingClientRect(),C=__c,b=$('tenir'),down=()=>{if(!bas){bas=true;ev(cv,'pointerdown',r.left+r.width/2,r.top+r.height/2)}},up=()=>{if(bas){bas=false;ev(cv,'pointerup')}};
      if(ta==='guet'){const veut=C.go&&(M.tenu||O.pr()>.55);if(veut&&!M.tenu)ev(b,'pointerdown');else if(!veut&&M.tenu)ev(b,'pointerup');return}
      if(!M.pret){if(M.tenu)ev(b,'pointerup');if(C.stop){up();M.sm=0;return}
        if(ta==='croc'){if(d.bon&&tk-tp>5){tp=tk;ev(cv,'pointerdown',r.left+9,r.top+9);ev(cv,'pointerup')}}
        else if(ta==='hack'){if(tk%4===0){const cd=o.code,n=document.querySelectorAll('#code b').length,q=[...document.querySelectorAll('#code b')].filter(e=>e.textContent).length,B=[...document.querySelectorAll('.pave button')];if(q<n){const k=[...document.querySelectorAll('#code b')].findIndex(e=>!e.textContent);let c=cd[k];if(window.__faux&&k===1&&!window.__fait){window.__fait=1;c=String((+c+1)%10)}ev(B.find(e=>e.textContent===c),'pointerdown')}else ev(B.find(e=>e.textContent==='Valider'),'pointerdown')}}
        else if(ta==='acro'){M.penche(-d.cx*9.81/2.6,d.cy*9.81/2.6);down()}
        else if(ta==='bras'){M.sm=d.p<(o.bas+o.haut)/2-4?9:0}
        else if(ta==='perc'){if(d.ch<45)down();else if(d.ch>78)up()}
        else if(ta==='orei'){const cx=r.left+r.width/2,cy=r.top+r.height*.53,R=r.width*.3,but=o.c[d.i];if(but===undefined)return;let df=((but-d.v)%60+90)%60-30;const st=Math.max(-2.5,Math.min(2.5,df));if(!bas){bas=true;ev(cv,'pointerdown',cx+R*Math.cos(ang),cy+R*Math.sin(ang))}if(Math.abs(df)>.3){ang-=st*Math.PI/30;ev(cv,'pointermove',cx+R*Math.cos(ang),cy+R*Math.sin(ang))}}}
      else{up();if(ta==='bras')M.sm=d.p<(o.bas+o.haut)/2?9:0;if(ta==='acro')M.penche(0,0);if(C.go&&!M.tenu)ev(b,'pointerdown');else if(!C.go&&M.tenu)ev(b,'pointerup')}}
    else if(M.page==='pillage'){bas=false;ic++;const f=$('file');if(ic<pill*20||gourmand){if(tk%3===0)ev($('attrape'),'pointerdown')}else if(!M.tenu)ev(f,'pointerdown')}
    else{ic=0;bas=false}},50)};
async function entre(i,faux){const p=await(await b.newContext({viewport:{width:390,height:780},deviceScaleFactor:2,isMobile:true,hasTouch:true})).newPage();p.on('pageerror',e=>errs.push('T'+i+' '+e.message+(e.stack||'').slice(0,300)));await p.goto(B0+'m.html'+RL+'#'+code+'-0');
  await p.fill('#nom',NOMS[i]);if(!i&&SHOT)await p.screenshot({path:'/home/user/shots/bqt_accueil'+X+'.jpg',type:'jpeg',quality:85});await p.click('#go');await p.evaluate(automate,[PILL,!!E.GOURMAND]);if(faux)await p.evaluate(()=>window.__faux=1);tel[i]=p;return p}
for(let i=0;i<N;i++)await entre(i,!!E.FAUX);
await s.waitForFunction(n=>__ecran.J.size===n,N,{timeout:20000});log('arrivés',N);await tel[0].waitForTimeout(600);const photo=async(p,n)=>{if(SHOT)await p.screenshot({path:'/home/user/shots/bqt_'+n+X+'.jpg',type:'jpeg',quality:85})};await photo(tel[0],'attente');
await s.evaluate(()=>__ecran.avance(30));let ph='',d=-1,vus=new Set(),tPh=Date.now(),parti=false,venu=false,direct=0;
while(Date.now()-T0<MAX){const L=await s.evaluate(([sourd])=>{const Q=__ecran,B=Q.B,T=performance.now()/1000,J=[...Q.J.values()],A=J.filter(p=>p.actif),g=A.filter(p=>p.ta==='guet'),w=A.filter(p=>p.ta!=='guet');
    const danger=id=>{const p=Q.J.get(id);if(!p||sourd)return false;return B.cams.some(cm=>{const gg=Q.J.get(cm.id);if(gg&&gg.tenu)return false;return[0,.5,1].some(k=>{const a=Q.angleCam(cm,T+k),dd=Math.atan2(Math.sin(a-p.ang),Math.cos(a-p.ang));return Math.abs(dd)<.5})})};
    return{ph:Q.ph,d:B.d,r:Math.round(B.fin-T),np:w.filter(p=>p.pret).length,nw:w.length,nt:A.filter(p=>p.tenu).length,butin:B.butin,J:J.map(p=>({id:p.id,n:p.n,ta:p.ta,pret:p.pret,tenu:p.tenu,vus:p.vus,errs:p.errs,sac:p.sac,direct:p.direct,stop:danger(p.id)})),tous:w.length>0&&w.every(p=>p.pret),brouille:!g.length||g.every(p=>p.tenu),bat:g.map(p=>+p.bat.toFixed(2))}},[!!E.SOURD]);
  if(L.ph!==ph||L.d!==d&&L.ph==='porte'){ph=L.ph;d=L.d;tPh=Date.now();log('phase',ph,ph==='porte'?'porte '+(d+1):'','reste',L.r,'s','| '+L.J.map(p=>p.n+':'+p.ta+(p.direct?'*':'')).join(' '));
    if(ph==='equipe'){await tel[0].waitForTimeout(700);await photo(tel[0],'role');await s.evaluate(()=>__ecran.avance(20))}
    if(ph==='coffre'){await tel[0].waitForTimeout(500);await photo(tel[0],'coffre')}
    if(ph==='pillage'){await tel[0].waitForTimeout(2500);for(let i=0;i<Math.min(2,tel.length);i++)if(tel[i])await photo(tel[i],'pillage'+i);const g=L.J.findIndex(p=>p.ta==='guet');if(g>=0&&tel[g])await photo(tel[g],'pillage_guet')}
    if(ph==='police'||ph==='fuite'){await tel[0].waitForTimeout(2600);await photo(tel[0],ph);if(E.ECRAN)await sol(ph)}
    if(ph==='bilan'){await tel[0].waitForTimeout(600);await photo(tel[0],'bilan');break}}
  const ids=await Promise.all(tel.map(p=>p?p.evaluate(()=>__manette.moi.id).catch(()=>null):null));
  if(ph==='porte'){const dt=(Date.now()-tPh)/1000;
    if(dt>3.5&&!vus.has('p'+d)){vus.add('p'+d);for(let i=0;i<tel.length;i++){const q=L.J.find(p=>p.id===ids[i]);if(q&&tel[i]&&(d===0||!vus.has(q.ta))){vus.add(q.ta);await photo(tel[i],'outil_'+q.ta+(d?'_'+d:''))}}if(E.ECRAN)await sol('porte'+d)}
    if(E.ARRIVE&&!venu&&d===0&&dt>2){venu=true;await entre(N);log('un retardataire entre')}
    if(E.CHRONO&&d===1&&dt>3&&!vus.has('chrono')){vus.add('chrono');await s.evaluate(()=>{__ecran.B.fin=performance.now()/1000+4;[...__ecran.J.values()][1].vus=2});log('la police arrive plus tôt')}
    if(E.DEPART&&!parti&&d===1&&dt>2){parti=true;const k=+E.DEPART;await tel[k].context().close();tel[k]=null;log('le téléphone',k,'s’en va')}
    await Promise.all(tel.map((p,i)=>{if(!p)return;const q=L.J.find(x=>x.id===ids[i]);return p.evaluate(c=>{window.__c=c},{stop:!!(q&&q.stop),go:q&&q.ta==='guet'?L.tous:L.tous&&L.brouille}).catch(()=>{})}));
    if(L.tous&&L.nt&&!vus.has('t'+d)){vus.add('t'+d);const i=L.J.findIndex(p=>p.ta!=='guet');if(tel[i])await photo(tel[i],'tient'+d);const g=ids.indexOf((L.J.find(p=>p.ta==='guet')||{}).id);if(g>=0&&tel[g])await photo(tel[g],'guet_brouille'+d)}}
  if(E.BAVARD&&ph==='porte'&&Date.now()-(globalThis.tb||0)>1500){globalThis.tb=Date.now();log(' ',L.J.map(p=>p.n+(p.pret?'P':'-')+(p.tenu?'T':'-')+(p.stop?'!':'')).join(' '),'tous',L.tous,'brouille',L.brouille,'bat',L.bat,(await Promise.all(tel.map(p=>p?p.evaluate(()=>(__manette.pret?'p':'.')+(__manette.tenu?'t':'.')+JSON.stringify(__c)+document.getElementById('aide').textContent.slice(0,22)+'|'+document.getElementById('msg').className):''))).join(' ; '))}
  direct=Math.max(direct,L.J.filter(p=>p.direct).length);await s.waitForTimeout(120)}
const F=await s.evaluate(()=>({ph:__ecran.ph,gagne:__ecran.B.gagne,butin:__ecran.B.butin,portes:__ecran.B.portes,J:[...__ecran.J.values()].map(p=>p.n+' '+p.ta+' vus'+p.vus+' errs'+p.errs+' sac'+p.sac+' temps'+p.temps.map(t=>t.toFixed(0)).join('/'))}));
log('fin',JSON.stringify(F),'liaisons directes',direct);console.log(errs.length?errs.slice(0,8):'aucune erreur');await b.close();
