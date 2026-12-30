/* Les alertes surprises, de bout en bout : le PC du salon (avec un faux Spotify, jukebox/outils/faux-spotify.mjs), la télé, le vidéoprojecteur au sol,
   la télécommande de l'hôte et les téléphones de deux invités. Site sur 8800 (npx http-server -p 8800 -c-1), relais local sur 8899 (cachee/outils/broker.mjs).
     node talertes.mjs                 tous les contrôles (trois minutes environ)        CAP=dossier : captures en plus
     PARTIE=eclats node talertes.mjs   aucune alerte ne fait clignoter l'écran : on filme chacune et on compte les sautes de clarté, case par case */
import {createRequire} from 'module';import {fauxSpotify} from '../../jukebox/outils/faux-spotify.mjs';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium,devices}=require('playwright');
const B='http://127.0.0.1:8800/',REL='ws://127.0.0.1:8899',RL='relais='+encodeURIComponent(REL),CAP=process.env.CAP?process.env.CAP.replace(/\/?$/,'/'):'',PARTIE=process.env.PARTIE||'';
const b=await chromium.launch({args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
let rates=0;const ok=(c,t)=>{if(!c){rates++;console.log('RATE',t)}else console.log('  ok',t)},dort=ms=>new Promise(f=>setTimeout(f,ms));
const suit=(p,n)=>{p.on('pageerror',e=>{rates++;console.log('ERREUR',n,String(e).slice(0,300))});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|404|spotify|Failed to load|WebSocket|AudioContext/i.test(m.text())){rates++;console.log('console',n,m.text().slice(0,200))}})};
const attend=(p,f,t,arg,ms=12000)=>p.waitForFunction(f,arg,{timeout:ms}).then(()=>ok(true,t),()=>ok(false,t));
const cap=async(p,n)=>{if(CAP)await p.screenshot({path:CAP+n+'.jpg',type:'jpeg',quality:82})};

/* ---------- aucun clignotement : chaque alerte est filmée à dix images par seconde, l'image coupée en douze cases. Dans une case, un éclat est un
   aller-retour de clarté d'au moins un dixième (la mesure des règles d'accessibilité) ; on en tolère un par seconde, pas plus. ---------- */
if(PARTIE==='eclats'){const c=await b.newContext({viewport:{width:640,height:360}});
  await c.route('**/vide.html',r=>r.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><body style="margin:0;background:#888"><script src="/lib/alertes.js"></script>'}));
  const p=await c.newPage();suit(p,'eclats');await p.goto(B+'vide.html');
  /* la clarté de chaque case, lue dans la page : la capture est dessinée dans une petite toile */
  const cases=async()=>{const u='data:image/jpeg;base64,'+(await p.screenshot({type:'jpeg',quality:60})).toString('base64');
    return m.evaluate(u=>new Promise(f=>{const i=new Image();i.onload=()=>{const k=document.createElement('canvas');k.width=64;k.height=36;const x=k.getContext('2d');x.drawImage(i,0,0,64,36);const d=x.getImageData(0,0,64,36).data,L=[];
      const lin=v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4};
      for(let cy=0;cy<3;cy++)for(let cx=0;cx<4;cx++){let s=0;for(let y=cy*12;y<cy*12+12;y++)for(let x2=cx*16;x2<cx*16+16;x2++){const q=(y*64+x2)*4;s+=.2126*lin(d[q])+.7152*lin(d[q+1])+.0722*lin(d[q+2])}L.push(s/192)}f(L)};i.src=u}),u)};
  const m=await c.newPage();await m.goto('about:blank');
  for(const [id,mode,duree] of [['lave','mur',30],['lave','sol',12],['danse','mur',26],['chut','mur',20]]){
    await p.evaluate(([id,mode])=>{ALERTES.coupe();ALERTES.montre(id,'e'+Math.random(),{s:7,g:5,d:6},{mode})},[id,mode]);const S=[],t0=Date.now();
    while(Date.now()-t0<duree*1000){S.push([Date.now()-t0,await cases()]);await dort(20)}
    /* par case : les changements de sens d'au moins 0,1 ; deux changements opposés font un éclat */
    let pire=0,ou='';for(let k=0;k<12;k++){const E=[];let ref=S[0][1][k],sens=0;for(const[t,L]of S){const d=L[k]-ref;if(Math.abs(d)>=.1&&Math.max(L[k],ref)>0&&Math.min(L[k],ref)<.8){const s=Math.sign(d);if(s!==sens){E.push(t);sens=s}ref=L[k]}else if(sens&&Math.sign(d)===sens)ref=L[k]}
      for(let i=0;i<E.length;i++){let n=0;for(let j=i;j<E.length&&E[j]-E[i]<1000;j++)n++;const ecl=Math.floor(n/2);if(ecl>pire){pire=ecl;ou='case '+k+' vers '+(E[i]/1000).toFixed(1)+' s'}}}
    ok(pire<=1,id+' ('+mode+') : '+S.length+' images sur '+duree+' s, au plus '+pire+' éclat par seconde'+(ou?' ('+ou+')':''))}
  await b.close();console.log(rates?rates+' contrôle(s) raté(s)':'Tout est bon.');process.exit(rates?1:0)}

const Fx=fauxSpotify({duree:200});let soiree='';
const ecran=async(nom,w,h,r,spotify)=>{const c=await b.newContext({viewport:{width:w,height:h}}),p=await c.newPage();suit(p,nom);
  if(soiree)await c.addInitScript(v=>{try{if(!localStorage.getItem('geogame_soiree'))localStorage.setItem('geogame_soiree',v)}catch(e){}},soiree);
  if(spotify){await c.route(/spotify\.com|scdn\.co/,Fx.vers);await c.addInitScript(()=>{try{localStorage.setItem('st_cid','0123456789abcdef0123456789abcdef');localStorage.setItem('st_tok',JSON.stringify({access:'A',refresh:'R',exp:Date.now()+3600e3,droits:'playlist-modify-private'}))}catch(e){}})}
  await p.goto(B+'ensemble/?r='+r+'&calme&'+RL);await p.waitForFunction(()=>window.ENSEMBLE&&ENSEMBLE.pret&&window.__alertes,null,{timeout:30000});
  /* on note ce que l'écran demande aux lampes et les sons qu'il joue */
  await p.evaluate(()=>{window.__lum=[];for(const k of['ambiance','auto','signe','tempo']){const f=LUM[k].bind(LUM);LUM[k]=(...a)=>{__lum.push([k,...a].join(' '));return f(...a)}}
    window.__sons=[];const S=ALERTES.outils.SONS;for(const k in S){const f=S[k];S[k]=(...a)=>{__sons.push(k);return f(...a)}}});return p};
const tel=async nom=>{const c=await b.newContext({...devices['Galaxy S9+'],hasTouch:true}),p=await c.newPage();suit(p,nom);return p};
const cadre=(p,d)=>p.frames().find(f=>f!==p.mainFrame()&&f.url().split('?')[0].endsWith('/'+d));
const vu=p=>p.evaluate(()=>{const e=document.getElementById('alerte'),c=window.ALERTES&&ALERTES.cours;return e&&c?{g:e.dataset.g,cl:e.className,t:c.t,d0:(Date.now()-c.t*1000)/1000,id:c.id,n:c.n,h1:e.querySelector('.al-haut h1').textContent,petit:e.querySelector('.al-haut small').textContent}:null});
const etape=(p,g,ms=15000)=>p.waitForFunction(g=>{const e=document.getElementById('alerte');return e&&e.dataset.g===g},g,{timeout:ms}).then(()=>true,()=>false);
const sans=(p,ms=15000)=>p.waitForFunction(()=>!document.getElementById('alerte'),null,{timeout:ms}).then(()=>true,()=>false);

/* ---------- la soirée : trois écrans, la télécommande, deux invités ---------- */
console.log('— la soirée s’installe');
const pc=await ecran('pc',3440,1440,'salon',true);soiree=await pc.evaluate(()=>localStorage.getItem('geogame_soiree'));
const tv=await ecran('tv',1920,1080,'tele'),sol=await ecran('sol',1280,800,'sol'),E=[pc,tv,sol],NOMS=['salon','télé','sol'];
await attend(pc,()=>ENSEMBLE.autres.filter(e=>e.r).length===2,'les trois écrans se voient');
ok(await pc.evaluate(()=>__alertes.chef())&&!(await tv.evaluate(()=>__alertes.chef()))&&!(await sol.evaluate(()=>__alertes.chef())),'le chef est l’écran du salon, et lui seul');
const jb=cadre(pc,'jukebox/');await jb.waitForFunction(()=>window.__ecran&&__ecran.role==='chef'&&__ecran.relaisOk>=0,null,{timeout:30000});
await jb.evaluate(([t,p])=>{__ecran.JUKE.ajoute(t,p);__ecran.JUKE.demarre()},[{id:Fx.CAT[0].id,ti:Fx.CAT[0].name,ar:Fx.CAT[0].artists.map(a=>a.name).join(', '),im:Fx.CAT[0].album.images[0].url.split('/').pop(),mi:Fx.CAT[0].album.images[2].url.split('/').pop(),d:200,x:0},{id:'inv0',n:'Léa',c:0}]);
await jb.waitForFunction(()=>__ecran.JUKE.ph==='joue',null,{timeout:15000});
const lienTele=await pc.evaluate(()=>REGIE.lienTele(APPLIS.soiree,APPLIS.cle,APPLIS.regie,0)),lienInv=await pc.evaluate(()=>APPLIS.lienSoiree(0));
const hote=await tel('hote');await hote.goto(lienTele);await hote.waitForSelector('.ecran',{timeout:15000});
await hote.waitForSelector('#muVol:not([hidden])',{timeout:12000});await hote.$eval('#muV',e=>{e.value=50;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))});
await jb.waitForFunction(()=>__ecran.JUKE.lec&&__ecran.JUKE.lec.vol===50,null,{timeout:8000});const volJ=()=>jb.evaluate(()=>__ecran.JUKE.lec.vol);
/* le premier clic de l'hôte sur l'écran du salon : son haut-parleur est ouvert */
await pc.evaluate(()=>ENSEMBLE.audio());await attend(pc,()=>ENSEMBLE.ac&&ENSEMBLE.ac.state==='running','le son de l’écran du salon est ouvert');
const inv=await tel('invite');await inv.goto(lienInv);await inv.fill('#nom','Élodie');await inv.click('#go');await inv.waitForURL(/\/salon\/m\.html/,{timeout:15000});
const inv2=await tel('invite2');await inv2.goto(lienInv);await inv2.fill('#nom','Marc');await inv2.click('#go');await inv2.waitForSelector('#applisT a',{timeout:20000});
await inv2.click('#applisT a:has-text("chanson")');await inv2.waitForURL(/\/jukebox\/m\.html/,{timeout:15000});ok(true,'un invité à l’accueil du téléphone, un autre dans le juke-box');

/* ---------- la télécommande ---------- */
console.log('— la télécommande');
await hote.waitForSelector('#sAl:not([hidden]) #bAlerte',{timeout:10000}).then(()=>ok(true,'la rubrique « Les alertes surprises » et son bouton « Alerte ! »'),()=>ok(false,'la rubrique des alertes'));
await hote.locator('#sAl').scrollIntoViewIfNeeded();await cap(hote,'tele-alertes');
await hote.click('#bAlerte');await hote.waitForSelector('#alChoix[open]');const L=await hote.$$eval('#alListe button b',L=>L.map(b=>b.textContent));
ok(L.join('|')==='Au hasard|Le sol est en lave|Alerte générale de danse|Alerte chuchotement','le choix : '+L.join(', '));await cap(hote,'tele-choix');

/* ---------- le sol est en lave : partout à la fois ---------- */
console.log('— le sol est en lave');
await hote.click('#alListe button:has-text("Le sol est en lave")');
const la=await Promise.all([...E,inv,inv2].map(p=>etape(p,'annonce',6000)));ok(la.every(Boolean),'l’alerte paraît sur les trois écrans et sur les deux téléphones : '+la.join(' '));
const V=await Promise.all(E.map(vu)),T0=V.map(v=>v&&v.d0);ok(V.every(v=>v&&v.id==='lave'&&v.n===V[0].n)&&Math.max(...T0)-Math.min(...T0)<.9,'les écrans sont ensemble, à '+(Math.max(...T0)-Math.min(...T0)).toFixed(2)+' s près');
ok(/al-mur/.test(V[0].cl)&&/al-mur/.test(V[1].cl)&&/al-sol/.test(V[2].cl),'au mur sur le PC et la télé, au sol (texte en double, retourné) sur le vidéoprojecteur');
ok(await sol.evaluate(()=>getComputedStyle(document.querySelector('#alerte .al-bas')).display!=='none')&&await pc.evaluate(()=>getComputedStyle(document.querySelector('#alerte .al-bas')).display==='none'),'le rappel retourné n’existe qu’au sol');
const vi=await vu(inv);ok(vi&&/al-tel/.test(vi.cl)&&vi.n===V[0].n&&Math.abs(vi.d0-V[0].d0)<1.6,'le téléphone montre la même alerte, au même moment');
await attend(hote,()=>!document.getElementById('alCours').hidden&&/lave/.test(document.querySelector('#alCours b').textContent)&&document.getElementById('bAlerte').hidden,'la télécommande dit quelle alerte est en cours');
ok(await hote.evaluate(()=>[...document.querySelectorAll('#alCours .b')].filter(b=>!b.hidden).map(b=>b.textContent).join('|'))==='Arrêter l’alerte','elle propose de l’arrêter (pas de sirène pour cette alerte)');await cap(hote,'tele-en-cours');
await dort(700);const lu=await pc.evaluate(()=>__lum),so=await pc.evaluate(()=>__sons);
ok(lu.includes('signe alerte')&&lu.includes('ambiance lave 3'),'le salon prévient les lampes : '+lu.join(', '));ok(so.includes('sirene'),'le salon joue la sirène : '+so.join(', '));
ok(!(await tv.evaluate(()=>__lum.length+__sons.length))&&!(await sol.evaluate(()=>__lum.length+__sons.length)),'la télé et le sol se taisent : un seul écran sonne et tient les lampes');
ok(await volJ()===50,'le volume du juke-box ne bouge pas pour cette alerte');
await Promise.all(E.map(p=>etape(p,'compte',8000)));await dort(2600);await cap(pc,'lave-pc');await cap(tv,'lave-tv');await cap(sol,'lave-sol');await cap(inv,'lave-tel');
ok((await Promise.all([...E,inv,inv2].map(p=>etape(p,'gage',25000)))).every(Boolean),'tout le monde arrive au gage');
const G=await Promise.all([...E,inv,inv2].map(vu));ok(G.every(v=>v&&v.h1===G[0].h1&&/gage/i.test(v.petit)),'le même gage partout : « '+(G[0]&&G[0].h1)+' »');
ok(await pc.evaluate(()=>!!document.querySelector('#alerte canvas.al-pose')),'le gage a son dessin');await cap(tv,'lave-gage');await cap(inv2,'lave-gage-tel');
ok((await Promise.all([...E,inv,inv2].map(p=>sans(p,20000)))).every(Boolean),'à la fin, l’alerte s’efface partout');
ok((await pc.evaluate(()=>__lum)).includes('auto'),'les lampes retrouvent l’ambiance de la soirée');
await attend(hote,()=>!document.getElementById('bAlerte').hidden&&document.getElementById('alCours').hidden,'la télécommande retrouve son bouton');

/* ---------- l'alerte chuchotement : un bandeau, la musique tout bas, la sirène de fin à la demande ---------- */
console.log('— l’alerte chuchotement');
await pc.evaluate(()=>{__lum.length=0;__sons.length=0});await hote.click('#bAlerte');await hote.click('#alListe button:has-text("chuchotement")');
ok((await Promise.all([...E,inv].map(p=>etape(p,'annonce',6000)))).every(Boolean),'elle paraît partout');
await attend(jb,()=>__ecran.JUKE.lec.vol===20,'la musique baisse (de 50 à 20)');const lc=await pc.evaluate(()=>__lum);ok(lc.includes('ambiance nuit 3')&&!lc.includes('signe alerte'),'lampes en veilleuse, sans le signe d’alerte : '+lc.join(', '));
ok(!(await pc.evaluate(()=>__sons)).includes('sirene'),'pas de sirène pour demander le silence');await cap(pc,'chut-annonce');
ok((await Promise.all([...E,inv,inv2].map(p=>etape(p,'veille',14000)))).every(Boolean),'puis elle se réduit à un bandeau');await dort(900);await cap(pc,'chut-pc');await cap(inv,'chut-tel');
ok(await pc.evaluate(()=>{const e=document.getElementById('alerte');return getComputedStyle(e).zIndex==='19'&&getComputedStyle(e.querySelector('.al-fond')).display==='none'&&getComputedStyle(e).pointerEvents==='none'}),'l’écran reste visible derrière, et « J’ai soif ! » passerait devant');
ok(await inv.evaluate(()=>getComputedStyle(document.getElementById('alerte')).pointerEvents==='none'),'le téléphone reste utilisable sous le bandeau');
await attend(hote,()=>[...document.querySelectorAll('#alCours .b')].filter(b=>!b.hidden).length===2&&/sirène de fin retentira dans/.test(document.querySelector('#alCours span').textContent),'la télécommande annonce la sirène et propose de la déclencher');await cap(hote,'tele-chut');
await hote.click('#alCours .b:has-text("Sirène de fin maintenant")');
ok((await Promise.all([...E,inv,inv2].map(p=>etape(p,'gage',6000)))).every(Boolean),'« Sirène de fin maintenant » : tout le monde passe à la fin');
await dort(500);ok((await pc.evaluate(()=>__sons)).includes('sirene'),'la sirène de fin retentit');await attend(jb,()=>__ecran.JUKE.lec.vol===50,'la musique retrouve son volume');await cap(tv,'chut-fin');
ok((await Promise.all([...E,inv,inv2].map(p=>sans(p,20000)))).every(Boolean),'puis l’alerte s’efface partout');

/* ---------- l'alerte générale de danse ---------- */
console.log('— l’alerte générale de danse');
await pc.evaluate(()=>{__lum.length=0;__sons.length=0});await hote.click('#bAlerte');await hote.click('#alListe button:has-text("danse")');
ok((await Promise.all([...E,inv,inv2].map(p=>etape(p,'danse',14000)))).every(Boolean),'après l’annonce, les danseurs');await dort(1200);
const D=await Promise.all([...E,inv].map(vu));ok(D.every(v=>v&&v.h1===D[0].h1&&v.petit==='Danse 1 sur 6'),'le même pas partout : « '+D[0].h1+' »');
ok(await volJ()===60,'la musique monte (de 50 à 60)');const ld=await pc.evaluate(()=>__lum);ok(ld.includes('ambiance danse 3')&&!ld.some(x=>x==='tempo 124'),'lampes en mode danse ; le juke-box joue, l’alerte ne met pas sa musique : '+ld.join(', '));
ok(await pc.evaluate(()=>{const c=document.querySelector('#alerte canvas.al-danse');return c&&c.width>1000&&Math.abs(c.width/c.height-c.clientWidth/c.clientHeight)<.02})&&await sol.evaluate(()=>{const c=document.querySelector('#alerte canvas.al-danse');return c&&Math.abs(c.width/c.height-c.clientWidth/c.clientHeight)<.03}),'les danseurs ne sont pas déformés');
ok(await pc.evaluate(()=>/Assis/.test(document.querySelector('#alerte .al-haut em').textContent)&&document.querySelectorAll('#alerte>.al-chrono').length===1)&&await sol.evaluate(()=>document.querySelectorAll('#alerte>.al-chrono').length===2),'la consigne pour ceux qui sont assis, et le minuteur (en double au sol)');
await cap(pc,'danse-pc');await cap(tv,'danse-tv');await cap(sol,'danse-sol');await cap(inv,'danse-tel');
/* un invité ferme l'alerte sur son téléphone : elle ne revient pas */
await inv.click('#alerte .al-ferme');await dort(4500);ok(!(await vu(inv))&&!!(await vu(inv2)),'« Fermer » sur un téléphone : l’alerte n’y revient pas, les autres la gardent');
/* des écrans en plus s'allument en pleine alerte : ils la rattrapent. L'heure se contrôle sur un écran léger (au banc, sans carte graphique, la tablette
   qui charge six applis d'un coup lit ses messages avec plusieurs secondes de retard). */
const tab=await ecran('tablette',1280,800,'tout'),sol2=await ecran('sol2',1024,768,'sol');await etape(tab,'danse',9000);await etape(sol2,'danse',9000);await dort(3500);
const vt=await vu(tab),v2=await vu(sol2),vp=await vu(pc);ok(vt&&vp&&vt.n===vp.n&&vt.g==='danse','un écran allumé en retard rattrape l’alerte : « '+(vt&&vt.h1)+' »');
ok(v2&&vp&&v2.n===vp.n&&Math.abs(v2.d0-vp.d0)<1.2,'à la bonne heure ('+(v2&&vp?Math.abs(v2.d0-vp.d0).toFixed(2):'?')+' s d’écart)'+(v2&&vp&&Math.abs(v2.d0-vp.d0)<1.2?'':' '+JSON.stringify([v2,vp])));
{const q=await tab.evaluate(()=>[__lum,__sons]),v=await volJ();ok(!q[0].length&&!q[1].length&&v===60,'cet écran en plus ne touche ni au son, ni au volume, ni aux lampes'+(!q[0].length&&!q[1].length&&v===60?'':' '+JSON.stringify([q,v])))}
await hote.click('#alCours .b:has-text("Arrêter l’alerte")');
ok((await Promise.all([...E,tab,sol2,inv2].map(p=>sans(p,5000)))).every(Boolean),'« Arrêter l’alerte » : elle disparaît tout de suite des écrans et des téléphones');await sol2.close();
await attend(jb,()=>__ecran.JUKE.lec.vol===50,'la musique retrouve son volume');ok((await pc.evaluate(()=>__lum)).includes('auto'),'les lampes aussi');
await dort(3500);ok(!(await vu(pc))&&!(await vu(tv))&&!(await vu(inv2)),'elle ne repart pas toute seule');

/* la musique de l'alerte, quand le juke-box se tait */
console.log('— la danse sans juke-box');
await hote.click('#muP');await jb.waitForFunction(()=>__ecran.JUKE.ph==='pause',null,{timeout:8000});await attend(pc,()=>!__alertes.joue(),'le juke-box est en pause');
await pc.evaluate(()=>{__lum.length=0});await hote.click('#bAlerte');await hote.click('#alListe button:has-text("danse")');await etape(pc,'danse',14000);await dort(800);
ok((await pc.evaluate(()=>__lum)).includes('tempo 124'),'l’alerte joue sa propre musique, et donne le tempo aux lampes');
ok(await pc.evaluate(()=>ENSEMBLE.ac&&ENSEMBLE.ac.state==='running'),'le son de l’écran du salon est ouvert');
await hote.click('#alCours .b:has-text("Arrêter l’alerte")');await sans(pc,5000);ok((await pc.evaluate(()=>__lum)).includes('tempo 0'),'à l’arrêt, la musique de l’alerte se tait');
await hote.locator('#sAl').scrollIntoViewIfNeeded();await hote.locator('#sAl label:has-text("musique pour danser") input').uncheck();await attend(pc,()=>__alertes.regl.zik===0,'réglage « musique pour danser » décoché : les écrans le savent');
await pc.evaluate(()=>{__lum.length=0});await dort(1600);await hote.click('#bAlerte');await hote.click('#alListe button:has-text("danse")');await etape(pc,'danse',14000);await dort(800);
ok(!(await pc.evaluate(()=>__lum)).includes('tempo 124'),'décoché, l’alerte ne joue pas de musique');await hote.click('#alCours .b:has-text("Arrêter l’alerte")');await sans(pc,5000);
await hote.locator('#sAl label:has-text("musique pour danser") input').check();await hote.click('#muP');await jb.waitForFunction(()=>__ecran.JUKE.ph==='joue',null,{timeout:8000});

/* ---------- les alertes au hasard pendant la soirée ---------- */
console.log('— les alertes au hasard');
await hote.locator('#sAl label:has-text("au hasard") input').check();await hote.waitForSelector('#alPlus:not([hidden])');
await hote.click('#alPlus .b:has-text("15 min")');await dort(300);await hote.click('#alPlus .b:has-text("Alerte chuchotement")');await cap(hote,'tele-hasard');
ok((await Promise.all([...E,tab].map(p=>p.waitForFunction(()=>__alertes.regl.auto===1&&__alertes.regl.ecart===15&&__alertes.regl.sans.join()==='chut',null,{timeout:8000}).then(()=>true,()=>false)))).every(Boolean),'en marche, toutes les 15 minutes, sans le chuchotement : les quatre écrans ont le réglage');
ok(await hote.evaluate(()=>document.querySelector('#alPlus .b[aria-pressed=true]').textContent==='15 min'&&[...document.querySelectorAll('#alPlus .ligne')][1].querySelectorAll('.b[aria-pressed=true]').length===2),'la télécommande montre ce réglage');
await dort(6000);const pr=await pc.evaluate(()=>__alertes.prochaine-Date.now());ok(pr>15*60e3*.55&&pr<15*60e3*1.45,'le salon a tiré l’heure de la prochaine : dans '+Math.round(pr/60e3)+' min');
ok(!(await tv.evaluate(()=>__alertes.prochaine)),'la télé n’en prévoit pas : un seul écran lance');
/* un moment à ne pas couper (ici le QR code affiché) : l'alerte attend */
await hote.click('#bQrTous');await attend(pc,()=>ENSEMBLE.qr,'le QR code est à l’écran');await pc.evaluate(()=>{__alertes.derniere=0;__alertes.prochaine=Date.now()-1});await dort(6500);
const rp=await pc.evaluate(()=>__alertes.prochaine-Date.now());ok(!(await vu(pc))&&rp>30e3&&rp<125e3,'pendant le QR code, pas d’alerte : elle est repoussée d’une à deux minutes');
await hote.click('#bQrTous');await attend(pc,()=>!ENSEMBLE.qr&&!__alertes.occupe(),'le QR code est retiré de tous les écrans');await pc.evaluate(()=>{__alertes.derniere=0;__alertes.prochaine=Date.now()-1});
const seule=(await Promise.all([...E,tab,inv2].map(p=>etape(p,'annonce',9000)))).every(Boolean);ok(seule,'l’heure venue, une alerte part toute seule, partout'+(seule?'':' ; occupé : '+JSON.stringify(await pc.evaluate(()=>[__alertes.occupe(),ENSEMBLE.autres.map(e=>[e.r,e.v,e.qr])]))));
const vh=await vu(pc);ok(vh&&vh.id!=='chut','ce n’est pas celle que l’hôte a écartée : '+(vh&&vh.id));
if(vh){await hote.click('#alCours .b:has-text("Arrêter l’alerte")');await sans(pc,5000)}
await hote.locator('#sAl label:has-text("au hasard") input').uncheck();await attend(pc,()=>__alertes.regl.auto===0,'« au hasard » décoché : les écrans s’arrêtent d’en lancer');
/* un écran rallumé plus tard reprend le réglage des autres */
const tab2=await ecran('tablette2',1024,768,'tout');await attend(tab2,()=>__alertes.regl.ecart===15&&__alertes.regl.sans.join()==='chut'&&__alertes.regl.auto===0,'un écran allumé après coup reprend le réglage des autres');

await b.close();console.log(rates?rates+' contrôle(s) raté(s)':'Tout est bon.');process.exit(rates?1:0);
