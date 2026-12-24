/* Banc de la bestiole : un écran, de vraies pages téléphone, un relais MQTT local (ws 8899), le site servi sur 8800.
   NT = nombre de téléphones (3), PHOTO=1 garde des captures dans /tmp/bestiole, Q = finesse du rendu (0.4). */
import {chromium} from 'playwright';import {mkdirSync} from 'fs';
const NT=+process.env.NT||3,PHOTO=!!process.env.PHOTO,Q=process.env.Q||'.4',B='http://127.0.0.1:8800/bestiole/',R='ws://127.0.0.1:8899',DOS='/tmp/bestiole';if(PHOTO)mkdirSync(DOS,{recursive:true});
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
let rate=0,n=0;const erreurs=[];const ok=(c,t)=>{n++;if(!c){rate++;console.log('  RATÉ :',t)}else console.log('  ok  :',t)};
const suit=(p,nom)=>{p.on('pageerror',e=>erreurs.push(nom+' : '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/favicon|404|manifest|portrait|icones/.test(m.text()))erreurs.push(nom+' : '+m.text().slice(0,200))})};
const ce=await b.newContext({viewport:{width:1280,height:800}}),E=await ce.newPage();suit(E,'écran');
await E.goto(B+'?relais='+encodeURIComponent(R)+'&q='+Q+'&ecran=mur');
await E.waitForFunction(()=>window.__ecran&&__ecran.role==='chef'&&__ecran.V,null,{timeout:15000});
const lien=await E.evaluate(()=>document.getElementById('carte').dataset.lien);ok(/m\.html\?p=[A-Z]{4}&relais=.*#[A-Z]{4}-\d+-\w{12}$/.test(lien),'lien du QR code : '+lien.replace(B,''));
const vue=()=>E.evaluate(()=>VIE.vue()),photo=async(p,nom)=>{if(PHOTO)await p.screenshot({path:DOS+'/'+nom+'.png'})};
const PRENOMS=['Léa','Tom','Inès','Hugo','Zoé','Paul','Jade','Noé','Lou','Max','Eva','Sam'],T=[];
for(let i=0;i<NT;i++){const c=await b.newContext({viewport:{width:390,height:760},hasTouch:true,isMobile:true}),p=await c.newPage();suit(p,'tél '+i);await p.goto(lien);await p.fill('#nom',PRENOMS[i]);await p.click('#go');T.push(p)}
await T[0].waitForFunction(()=>__manette.V,null,{timeout:10000});
await E.waitForFunction(n=>VIE.presents().length===n,NT,{timeout:10000});ok(true,NT+' invités présents');
/* nourrir : un mets adoré, un détesté, le piment */
const gouts=await E.evaluate(()=>({a:VIE.E.adore,b:VIE.E.beurk}));
let v0=await vue();await T[0].click(`#mets [data-k=${gouts.a[0]}]`,{force:true});await E.waitForTimeout(4200);let v1=await vue();
ok(v1.j[0]>v0.j[0]+15&&v1.con[gouts.a[0]]==='adore','mets adoré : ventre '+v0.j[0]+' → '+v1.j[0]+', noté dans le carnet');await photo(E,'1-adore');
ok(await T[NT>1?1:0].evaluate(k=>document.querySelector(`#mets [data-k=${k}]`).classList.contains('adore'),gouts.a[0]),'le goût découvert s’affiche chez les autres téléphones');
await T[NT>1?1:0].click(`#mets [data-k=${gouts.b[0]}]`,{force:true});await E.waitForTimeout(6000);v1=await vue();ok(v1.con[gouts.b[0]]==='beurk','mets détesté noté');
await E.waitForTimeout(3000);await T[0].click('#mets [data-k=piment]',{force:true});await E.waitForTimeout(3600);await photo(E,'2-piment');await E.waitForTimeout(3500);
/* câliner et chatouiller */
v0=await vue();await T[0].click('#onglets [data-v=caliner]');const z=await T[0].locator('#caresse').boundingBox();
await T[0].mouse.move(z.x+60,z.y+80);await T[0].mouse.down();for(let i=0;i<24;i++){await T[0].mouse.move(z.x+60+(i%2?200:0),z.y+80+i*6,{steps:4});await T[0].waitForTimeout(180)}await T[0].mouse.up();
v1=await vue();ok(v1.j[2]>v0.j[2]+4,'caresses : câlins '+v0.j[2]+' → '+v1.j[2]);await photo(E,'3-calin');await photo(T[0],'3-tel-calin');
v0=await vue();for(let i=0;i<10;i++){await T[0].mouse.click(z.x+150,z.y+150,{delay:40});await T[0].waitForTimeout(90)}await E.waitForTimeout(700);v1=await vue();ok(v1.j[1]>v0.j[1],'chatouilles : fête '+v0.j[1]+' → '+v1.j[1]);
/* danser à plusieurs */
for(const p of T)await p.click('#onglets [data-v=danser]');v0=await vue();
for(let i=0;i<14;i++){for(const p of T)await p.click('#boum');await E.waitForTimeout(430)}v1=await vue();
ok(v1.nd===NT&&v1.j[1]>v0.j[1],NT+' danseurs ensemble, fête '+v0.j[1]+' → '+v1.j[1]);ok((await E.evaluate(()=>BETE.etat().danse))>.2,'elle danse');await photo(E,'4-danse');await photo(T[0],'4-tel-danse');
/* une envie : la voir sur le téléphone, l'exaucer */
await E.waitForTimeout(2500);await E.evaluate(()=>{VIE.E.voeu=null;VIE.E.nv=0;VIE.nouvelleEnvie()});await E.waitForTimeout(1500);let w=(await vue()).voeu;ok(w&&w.k==='met','envie : « '+w.txt+' »');await photo(E,'5-envie');
await T[0].click('#onglets [data-v=nourrir]');ok(await T[0].evaluate(k=>document.querySelector(`#mets [data-k=${k}]`).classList.contains('voulu'),w.met),'le mets voulu clignote sur le téléphone');await photo(T[0],'5-tel-envie');
const xp=(await vue()).xp;await T[0].click(`#mets [data-k=${w.met}]`,{force:true});await E.waitForTimeout(4500);v1=await vue();ok(v1.xp===xp+1&&!v1.voeu,'vœu exaucé');await photo(E,'6-exauce');
/* deuxième vœu exaucé : premier cadeau */
await E.waitForTimeout(3500);await E.evaluate(()=>{VIE.E.voeu=null;VIE.E.nv=0;VIE.nouvelleEnvie()});w=(await vue()).voeu;await T[0].click(`#mets [data-k=${w.met}]`,{force:true});await E.waitForTimeout(6200);v1=await vue();ok(v1.niv===1&&v1.acc[0]==='noeud','premier cadeau : le nœud papillon');await photo(E,'7-cadeau');
/* une envie ratée */
await E.waitForTimeout(3000);await E.evaluate(()=>{VIE.E.voeu=null;VIE.nouvelleEnvie();VIE.E.voeu.fin=VIE.now()+1500});await E.waitForTimeout(2600);ok(!(await vue()).voeu&&(await E.evaluate(()=>VIE.E.stats.rates))===1,'envie ratée après le délai');
/* délaissée : elle réclame, boude, puis fait une bêtise ; les téléphones la réparent */
await E.evaluate(()=>{VIE.E.voeuA=VIE.now()+9e6;VIE.E.j.ventre=30});await E.waitForTimeout(1300);ok((await vue()).h==='faim','ventre bas : elle a faim');await photo(E,'8-faim');
await E.evaluate(()=>{VIE.E.j.ventre=5});await E.waitForTimeout(3500);ok((await vue()).h==='boude','ventre vide : elle boude');await photo(E,'9-boude');
await E.evaluate(()=>{VIE.E.j.ventre=60;VIE.E.j.coeur=4});await E.waitForTimeout(3500);ok((await vue()).h==='pleure','sans câlins : elle pleure');await photo(E,'10-pleure');
for(const[k,onglet]of[['gribouille','caliner'],['noir','danser'],['envers','caliner']]){
  await E.evaluate(k=>{VIE.E.j.coeur=50;VIE.betise(k)},k);await E.waitForTimeout(k==='gribouille'?6500:2500);let v=await vue();ok(v.bet&&v.bet.k===k,'bêtise « '+k+' »');await photo(E,'11-'+k);
  ok(await T[0].evaluate(o=>document.querySelector('#onglets [aria-selected=true]').dataset.v===o,onglet),'le téléphone ouvre l’onglet du remède');if(k==='gribouille')await photo(T[0],'11-tel-betise');
  for(let i=0;i<40&&(await vue()).bet;i++){for(const p of T){if(k==='noir')await p.click('#boum');else if(k==='envers'){const z=await p.locator('#caresse').boundingBox();await p.mouse.click(z.x+100,z.y+100,{delay:30})}
      else{const z=await p.locator('#caresse').boundingBox();await p.mouse.move(z.x+40,z.y+60);await p.mouse.down();await p.mouse.move(z.x+240,z.y+90+i,{steps:5});await p.mouse.up()}}await E.waitForTimeout(380)}
  v=await vue();ok(!v.bet,'bêtise réparée par les invités');await E.waitForTimeout(2500)}
/* le temps passe : les jauges baissent ; sans personne, elle s'endort et rien ne baisse */
v0=await vue();await E.evaluate(()=>VIE.saute(300));v1=await vue();ok(v1.j[0]<v0.j[0]-8&&v1.j[1]<v0.j[1]-8,'5 minutes : ventre '+v0.j[0]+' → '+v1.j[0]+', fête '+v0.j[1]+' → '+v1.j[1]);
for(const p of T)await p.close();await E.evaluate(()=>VIE.saute(700));ok((await vue()).h==='dort','sans téléphone depuis 10 minutes : elle dort');v0=await vue();await E.evaluate(()=>VIE.saute(600));v1=await vue();ok(v1.j[0]===v0.j[0],'pendant son sommeil, rien ne baisse');await photo(E,'12-dort');
/* page rechargée : la soirée est gardée */
const avant=await E.evaluate(()=>({xp:VIE.E.xp,niv:VIE.E.niv,c:__ecran.code}));await E.reload();await E.waitForFunction(()=>window.__ecran&&__ecran.role==='chef'&&__ecran.V,null,{timeout:15000});
const apres=await E.evaluate(()=>({xp:VIE.E.xp,niv:VIE.E.niv,c:__ecran.code}));ok(apres.xp===avant.xp&&apres.niv===avant.niv&&apres.c===avant.c,'page rechargée : vœux, cadeaux et code gardés');
/* un second écran qui recopie */
const c2=await b.newContext({viewport:{width:1280,height:720}}),E2=await c2.newPage();suit(E2,'écran 2');await E2.goto(B+'?relais='+encodeURIComponent(R)+'&q='+Q+'#suit='+avant.c);
await E2.waitForFunction(()=>window.__ecran&&__ecran.V,null,{timeout:40000});ok(await E2.evaluate(()=>__ecran.role==='copie'&&__ecran.V.xp)===avant.xp,'second écran : il recopie la même bestiole');
ok(await E.evaluate(()=>__ecran.role)==='chef','le premier écran reste le maître');
console.log(erreurs.length?'ERREURS :\n'+erreurs.join('\n'):'aucune erreur de page');console.log(n-rate+' / '+n+' contrôles réussis');await b.close();process.exit(rate||erreurs.length?1:0);
