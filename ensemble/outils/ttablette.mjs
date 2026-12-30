/* La tablette du mur (tablette.js), de bout en bout. Site sur 8800, relais local sur 8899 (cachee/outils/broker.mjs).
     node ttablette.mjs [tourne|commande|bestiole|debout]       CAP=dossier : captures */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const {chromium,devices}=require('playwright');
const B='http://127.0.0.1:8800/',RL='relais='+encodeURIComponent('ws://127.0.0.1:8899'),CAP=process.env.CAP?process.env.CAP.replace(/\/?$/,'/'):'',PARTIE=(process.argv[2]||process.env.PARTIE||'tourne,commande,bestiole,debout').split(',');
const b=await chromium.launch({args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']});
let rates=0,n=0;const ok=(c,t)=>{n++;if(!c){rates++;console.log('RATE',t)}else console.log('  ok',t)},dort=ms=>new Promise(f=>setTimeout(f,ms));
const suit=(p,k)=>{p.on('pageerror',e=>{rates++;console.log('ERREUR',k,String(e).slice(0,300))});p.on('console',m=>{if(m.type()==='error'&&!/favicon|ERR_|404|Failed to load|WebSocket|AudioContext/i.test(m.text())){rates++;console.log('console',k,m.text().slice(0,200))}})};
const S={k:'abcdefghjkmn',g:'pqrstuvwxyz2'},soiree=code=>JSON.stringify({code,k:S.k,g:S.g,vu:Date.now(),kt:Date.now()});
const ecran=async(code,r,w,h,o={})=>{const c=await b.newContext({viewport:{width:w,height:h},hasTouch:!!o.doigt,isMobile:!!o.doigt}),p=await c.newPage();suit(p,r);await c.addInitScript(s=>{try{if(!localStorage.getItem('geogame_soiree'))localStorage.setItem('geogame_soiree',s)}catch(e){}},soiree(code));await p.goto(B+'ensemble/?calme&r='+r+'&'+RL);await p.waitForFunction(()=>window.__ensemble&&__ensemble.pret,null,{timeout:30000});return p};
const cap=async(p,k)=>{if(CAP)await p.screenshot({path:CAP+k+'.jpg',type:'jpeg',quality:84})};
const vue=p=>p.evaluate(()=>TABLETTE.cadre&&!TABLETTE.etape?TABLETTE.cadre.k:''),attendVue=(p,k,ms=25000)=>p.waitForFunction(k=>TABLETTE.cadre&&!TABLETTE.etape&&TABLETTE.cadre.k===k,k,{timeout:ms}).then(()=>true,()=>false);
/* avance l'horloge de la tablette jusqu'à la prochaine fois qu'il sera h:m, et la laisse croire que personne ne l'a touchée */
const heure=(p,h,m)=>p.evaluate(([h,m])=>{const T=TABLETTE,d=new Date(T.heure),c=new Date(d);c.setHours(h,m,0,0);if(c<=d)c.setDate(c.getDate()+1);T.avance(c-d)},[h,m]),avance=(p,mn)=>p.evaluate(m=>TABLETTE.avance(m*60e3),mn);
const cadre=(p,d)=>p.frames().find(f=>f!==p.mainFrame()&&f.url().split('?')[0].endsWith('/'+d));

if(PARTIE.includes('tourne')){console.log('— elles se relaient');
  const p=await ecran('TABA','mur',1280,800,{doigt:1});await p.waitForFunction(()=>window.TABLETTE&&TABLETTE.dispo&&TABLETTE.cadre,null,{timeout:20000});await dort(400);await cap(p,'rideau-1');
  const D=await p.evaluate(()=>TABLETTE.dispo);console.log('   sur le site :',D.join(', '));await p.waitForFunction(()=>!TABLETTE.etape,null,{timeout:25000});ok(await p.locator('#mur iframe').count()===1,'une seule page à la fois');
  const veut=async(k,h,m,t)=>{await p.evaluate(()=>{TABLETTE.vite=1e9});await heure(p,h,m);ok(await attendVue(p,k),t)};
  await veut('bestiole',20,31,'20 h 31, le repas : la bestiole');await dort(1500);await cap(p,'bestiole');
  await veut('distributeur',22,31,'22 h 31, la fête : le distributeur');await cap(p,'distributeur');
  await avance(p,12.1);ok(await attendVue(p,'bouton'),'douze minutes plus tard : le bouton interdit');await dort(700);await cap(p,'bouton');
  await avance(p,12.1);await p.waitForFunction(()=>TABLETTE.visite||TABLETTE.voulu()==='distributeur',null,{timeout:9000}).catch(()=>{});await p.waitForFunction(()=>!TABLETTE.etape&&TABLETTE.cadre.k!=='bouton',null,{timeout:20000}).then(()=>ok(true,'puis une autre'),()=>ok(false,'puis une autre'));
  if(D.length>2){for(let i=0;i<8&&!await p.evaluate(()=>!!TABLETTE.visite);i++){await avance(p,9);await dort(900);await p.waitForFunction(()=>!TABLETTE.etape,null,{timeout:20000})}
    const v=await p.evaluate(()=>TABLETTE.visite&&TABLETTE.visite.k);ok(!!v&&!['distributeur','bouton','ascenseur'].includes(v),'une courte apparition pendant la fête : '+v);if(v){await attendVue(p,v);await avance(p,3.2);await p.waitForFunction(()=>!TABLETTE.etape&&['distributeur','bouton'].includes(TABLETTE.cadre.k),null,{timeout:20000}).then(()=>ok(true,'trois minutes, et la fête reprend'),()=>ok(false,'la fête reprend'))}}
  if(D.includes('ascenseur'))await veut('ascenseur',2,1,'2 h 01, la fin de nuit : l’ascenseur');if(D.includes('scanner'))await veut('scanner',19,5,'19 h 05, l’arrivée : le scanner');
  console.log('— jamais sous les doigts de quelqu’un');
  await veut('distributeur',22,40,'retour à la fête');await p.evaluate(()=>{TABLETTE.vite=1});await p.touchscreen.tap(640,700);await avance(p,13);await dort(2500);
  ok(await vue(p)==='distributeur'&&!await p.evaluate(()=>TABLETTE.libre()),'touchée à l’instant, elle ne change pas');ok(await p.evaluate(()=>!document.body.classList.contains('touche')||performance.now()<8e4),'toucher la surprise ne descend pas la barre');
  await p.evaluate(()=>{TABLETTE.vite=60});await p.evaluate(()=>{TABLETTE.cadre.f.contentWindow.SURPRISE.occupe=()=>true});await dort(3500);ok(await vue(p)==='distributeur','la page dit que quelqu’un joue : elle attend');
  await p.evaluate(()=>{TABLETTE.cadre.f.contentWindow.SURPRISE.occupe=()=>false});ok(await p.waitForFunction(()=>TABLETTE.cadre&&!TABLETTE.etape&&TABLETTE.cadre.k!=='distributeur',null,{timeout:20000}).then(()=>true,()=>false),'plus personne : la suivante arrive');
  await p.close()}

if(PARTIE.includes('commande')){console.log('— la télécommande');
  const p=await ecran('TABB','mur',1280,800,{doigt:1});await p.waitForFunction(()=>window.TABLETTE&&TABLETTE.cadre&&!TABLETTE.etape,null,{timeout:30000});
  const c=await b.newContext({...devices['Galaxy S9+']}),t=await c.newPage();suit(t,'tele');await t.goto(await p.evaluate(()=>REGIE.lienTele(APPLIS.soiree,APPLIS.cle,APPLIS.regie,0)));await t.waitForSelector('#sTab:not([hidden])',{timeout:20000});
  ok((await t.textContent('.ecran .nom'))==='Tablette du mur','elle voit la tablette du mur');await heure(p,22,35);await t.waitForFunction(()=>/La fête/.test(document.querySelector('#taEtat span').textContent),null,{timeout:9000}).then(()=>ok(true,'elle dit le moment'),()=>ok(false,'elle dit le moment'));
  await t.waitForFunction(()=>/2 h/.test(document.querySelector('#taEtat span').textContent),null,{timeout:4000}).catch(()=>{});console.log('   ',await t.textContent('#taEtat span'));
  await p.touchscreen.tap(640,500);await dort(300);await t.click('#sTab .b:has-text("Bouton interdit")');ok(await attendVue(p,'bouton'),'« Bouton interdit » : il vient tout de suite, même si on vient de la toucher');
  await t.waitForFunction(()=>/bouton/.test(document.querySelector('#taEtat b').textContent),null,{timeout:6000}).then(()=>ok(true,'la télécommande suit'),()=>ok(false,'la télécommande suit'));await t.locator('#sTab').scrollIntoViewIfNeeded();if(CAP)await t.locator('#sTab').screenshot({path:CAP+'tele.png'});
  await t.click('#sTab .b:has-text("Garder celle-ci")');await t.waitForSelector('#sTab .b[aria-pressed=true]:has-text("Gardée")',{timeout:6000});await p.evaluate(()=>{TABLETTE.vite=1e9});await avance(p,60);await dort(2500);ok(await vue(p)==='bouton','gardée : une heure plus tard, elle est toujours là');
  await t.click('#sTab .b:has-text("Surprise suivante")');await dort(1500);await p.waitForFunction(()=>!TABLETTE.etape,null,{timeout:20000});ok(await vue(p)!=='bouton','« Surprise suivante » la change');
  await t.click('#sTab .b:has-text("Le repas")');ok(await attendVue(p,'bestiole'),'« Le repas » : la bestiole');await t.waitForSelector('#sTab .b:has-text("Revenir aux heures prévues"):visible',{timeout:6000});console.log('   ',await t.textContent('#taEtat span'));
  await t.click('#sTab .b:has-text("Revenir aux heures prévues")');await p.waitForFunction(()=>!TABLETTE.regl.main,null,{timeout:6000}).then(()=>ok(true,'retour aux heures prévues'),()=>ok(false,'retour aux heures prévues'));
  await t.click('#taHeures summary');await t.locator('#taHeures input').nth(2).fill('21:15');await p.waitForFunction(()=>TABLETTE.regl.p&&TABLETTE.regl.p[2]===555,null,{timeout:6000}).then(()=>ok(true,'l’heure de la fête se règle : 21 h 15'),()=>ok(false,'l’heure de la fête se règle'));
  console.log('— un jeu, le miroir, le rôle');
  await p.waitForFunction(()=>!TABLETTE.etape,null,{timeout:20000});await p.evaluate(()=>TABLETTE.va('bouton'));await attendVue(p,'bouton');
  await t.click('.ecran .b:has-text("Boutons et réglages")');await t.waitForSelector('#piCorps .b',{timeout:12000}).then(()=>ok(true,'« Boutons et réglages » montre les boutons de la surprise'),()=>ok(false,'« Boutons et réglages » montre les boutons de la surprise'));await t.click('#piFerme');
  await p.evaluate(()=>__ensemble.lance('nappe/'));await p.waitForFunction(()=>__ensemble.jeu&&!TABLETTE.cadre,null,{timeout:12000}).then(()=>ok(true,'un jeu lancé ici prend toute la place'),()=>ok(false,'un jeu lancé ici prend toute la place'));
  await p.evaluate(()=>__ensemble.finJeu());await p.waitForFunction(()=>TABLETTE.cadre&&!TABLETTE.etape,null,{timeout:25000}).then(()=>ok(true,'le jeu fini, les surprises reviennent'),()=>ok(false,'les surprises reviennent'));
  await p.evaluate(()=>{document.body.classList.remove('touche')});for(let i=0;i<3;i++){await p.touchscreen.tap(640,20);await dort(280)}ok(await p.evaluate(()=>document.body.classList.contains('touche')),'trois touches tout en haut : la barre descend');await dort(500);await cap(p,'barre');await p.close();await t.close()}

if(PARTIE.includes('bestiole')){console.log('— la bestiole, tenue par la télé');
  const tv=await ecran('TABC','tele',1280,720),be=await(async()=>{for(let i=0;i<60;i++){const f=cadre(tv,'bestiole/');if(f&&await f.evaluate(()=>window.__ecran&&__ecran.role==='chef').catch(()=>0))return f;await dort(500)}return cadre(tv,'bestiole/')})();
  const p=await ecran('TABC','mur',1280,800,{doigt:1});await p.waitForFunction(()=>window.TABLETTE&&TABLETTE.cadre&&!TABLETTE.etape,null,{timeout:30000});await dort(3500);
  await p.evaluate(()=>TABLETTE.va('bestiole'));ok(await attendVue(p,'bestiole'),'la tablette la montre aussi');ok(await p.evaluate(()=>TABLETTE.cadre.copie),'en copie de celle de la télé');await dort(4500);
  const calins=()=>be.evaluate(()=>VIE.E.stats.calins),av=await calins();await p.mouse.move(500,400);await p.mouse.down();for(let i=0;i<30;i++){await p.mouse.move(500+(i%2?120:-20),400+i);await dort(60)}await p.mouse.up();await dort(900);
  const ap=await calins();ok(ap>av,'caressée sur la tablette, celle de la télé le sent ('+av+' → '+ap+')');await cap(p,'copie');
  await tv.close();await p.evaluate(()=>{TABLETTE.vite=1e9;TABLETTE.avance(31e3)});await p.waitForFunction(()=>TABLETTE.cadre&&!TABLETTE.etape&&TABLETTE.cadre.k==='bestiole'&&!TABLETTE.cadre.copie,null,{timeout:45000}).then(()=>ok(true,'la télé éteinte, la tablette la reprend'),()=>ok(false,'la télé éteinte, la tablette la reprend'));await p.close()}

if(PARTIE.includes('debout')){console.log('— debout, et 4:3');
  for(const[w,h]of[[800,1280],[1024,768],[768,1024]]){const p=await ecran('TABD','mur',w,h,{doigt:1});await p.waitForFunction(()=>window.TABLETTE&&TABLETTE.etape&&document.querySelector('#rideau.dit'),null,{timeout:20000});await dort(700);await cap(p,'rideau-'+w);
    ok(await p.evaluate(()=>{const b=document.querySelector('#rideau p').getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&b.height<innerHeight*.5}),w+' × '+h+' : l’annonce tient');await p.waitForFunction(()=>!TABLETTE.etape,null,{timeout:25000});ok(await p.evaluate(()=>getComputedStyle(document.getElementById('rideau')).visibility==='hidden'),'le rideau s’est rouvert');await p.close()}}
console.log(rates?rates+' raté(s) sur '+n:n+' contrôles, tout est bon');await b.close();process.exit(rates?1:0);
