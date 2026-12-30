/* Le téléphone et les décors projetés (la table, la hotte), une vraie soirée ouverte à côté : il reste sur sa page, change de décor, et la télécommande
   de la soirée lance un décor puis mène à ses réglages. Site sur 8800, relais local sur 8899 (voir tnappe.mjs).   node nappe/outils/ttelephone.mjs   CAP=dossier */
import {createRequire} from 'module';
const {chromium,devices}=createRequire('/opt/')('playwright'),B='http://127.0.0.1:8800/',RL='relais='+encodeURIComponent('ws://127.0.0.1:8899'),CAP=process.env.CAP||'',T0=Date.now();
let bons=0,rates=0;const dit=(ok,t,x='')=>{ok?bons++:rates++;console.log((ok?'  ok  ':'RATÉ  ')+t+(ok?'':'  '+JSON.stringify(x)))},soucis=[];
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
const suit=(p,n)=>p.on('pageerror',e=>soucis.push(n+' '+e.message)),att=(p,f,a)=>p.waitForFunction(f,a,{timeout:25000,polling:150}).then(()=>true,()=>false);
const page=async(n,o,s)=>{const c=await b.newContext(o);if(s)await c.addInitScript(s=>{if(!localStorage.geogame_soiree)localStorage.geogame_soiree=s},s);const p=await c.newPage();suit(p,n);return p};
const EC={viewport:{width:640,height:360}},TE=devices['Galaxy S9+'];
/* une télé de la soirée est allumée : elle annonce sans cesse la soirée aux téléphones */
const tv=await page('télé',EC);await tv.goto(B+'ensemble/?r=tele&'+RL);await att(tv,'window.APPLIS&&APPLIS.regie&&window.__ensemble&&__ensemble.pret');
const s=await tv.evaluate(()=>localStorage.geogame_soiree),lienTele=await tv.evaluate(()=>REGIE.lienTele(APPLIS.soiree,APPLIS.cle,APPLIS.regie,0));
const seul=async(n,u,pret,lien)=>{const p=await page(n,EC,s);await p.goto(B+u+'?essai=1&'+RL);await att(p,pret);const l=await p.evaluate(lien),t=await page('tél. '+n,TE);
  /* un ancien code, qui porte encore la soirée, doit marcher aussi */
  const v=new URL(l);v.searchParams.set('p',JSON.parse(s).code);await t.goto(v.href);await att(t,()=>document.querySelector('#att').hidden);return{p,t,l}};
const [n,h]=await Promise.all([seul('table','nappe/','window.NAPPE&&NAPPE.pret',()=>NAPPE.lien),seul('hotte','hotte/','window.HOTTE&&HOTTE.pret',()=>HOTTE.lienHote)]);
await n.t.waitForTimeout(8000);dit(!/[?&]p=/.test(n.l+h.l),'le code ne porte plus la soirée');dit(/nappe\/m\.html/.test(n.t.url()),'table : le téléphone reste sur sa page',n.t.url());dit(/hotte\/m\.html/.test(h.t.url()),'hotte : le téléphone reste sur sa page',h.t.url());
await h.p.context().close();await h.t.context().close();
/* changer de décor, deux fois, sans toucher à l'écran */
if(CAP)await n.t.screenshot({path:CAP+'/tel-table.png'});
const cadre=()=>n.p.frames().find(f=>f.name()==='geogame-jeu');const avant=await n.p.evaluate(()=>{NAPPE.mode('marche');return JSON.stringify(NAPPE.q)});
for(const[v,t]of[['train','Le train miniature'],['craque','La table qui craque']]){await n.t.locator(`#decors [data-v=${v}]`).tap();const ok=await att(n.t,v=>TEL.etat&&TEL.etat.amb===v&&TEL.etat.mode==='marche'&&document.querySelector('#att').hidden,v);const f=cadre();dit(ok&&f&&(await f.title())===t,'depuis le téléphone, la table devient « '+t+' »',[ok,f&&f.url()]);dit(await n.t.evaluate(v=>document.querySelector(`#decors [data-v=${v}]`).getAttribute('aria-pressed')==='true'&&document.querySelectorAll('#moments button').length>=5&&document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll('.bas')].every(e=>e.scrollWidth<=e.clientWidth),v),'et le téléphone montre ses surprises')}
dit(await cadre().evaluate(a=>JSON.stringify(NAPPE.q)===a,avant),'le calage est gardé');
await n.p.context().close();await n.t.context().close();
/* la télécommande de la soirée, avec le vidéoprojecteur */
const sol=await page('projecteur',EC,s);await sol.goto(B+'ensemble/?r=sol&'+RL);await att(sol,'window.__ensemble&&__ensemble.pret');const t=await page('télécommande',TE);await t.goto(lienTele);await t.waitForSelector('.ecran');await att(t,()=>[...document.querySelectorAll('.ecran')].length>=2);
const ec=t.locator('.ecran',{hasText:'Vidéoprojecteur'});await ec.getByRole('button',{name:'Lancer un jeu'}).tap();await t.getByRole('button',{name:/Décors pour la table/}).tap();{const L=(await t.locator('#liste .jeu').allInnerTexts()).join('|');dit(['La nappe vivante','Le train miniature','La table qui craque','Les yeux dans le noir'].every(n=>L.includes(n)),'la télécommande propose les quatre décors',L)};if(CAP)await t.screenshot({path:CAP+'/tel-liste.png'});
await t.locator('#liste .jeu',{hasText:'Le train miniature'}).locator('button.tete').tap();await t.getByRole('button',{name:'Lancer ce décor'}).tap();
dit(await att(sol,()=>{const f=document.querySelector('#jeu iframe'),w=f&&f.contentWindow;return w&&w.NAPPE&&w.NAPPE.pret&&w.NAPPE.etat.mode==='marche'}),'le train part tout seul sur le projecteur');
await t.locator('#pilote').getByRole('button',{name:'Commander ce décor'}).waitFor({timeout:12000});await att(t,()=>[...__tele.ecrans.values()].some(x=>x.e.v.l));if(CAP)await t.screenshot({path:CAP+'/tel-pilote.png'});await t.locator('#pilote').getByRole('button',{name:'Commander ce décor'}).tap();
await t.waitForURL(/nappe\/m\.html/);dit(await att(t,()=>typeof TEL!=='undefined'&&TEL.etat&&TEL.etat.amb==='train'),'un bouton mène aux réglages de la table');if(CAP)await t.screenshot({path:CAP+'/tel-table2.png'});
await t.locator('#decors [data-v=craque]').tap();dit(await att(t,()=>TEL.etat.amb==='craque'),'le décor change aussi depuis là');dit(await att(sol,()=>__ensemble.jeu==='nappe/?ambiance=craque'),'et la soirée le sait',await sol.evaluate(()=>__ensemble.jeu));
await t.locator('#retour').tap();await t.waitForURL(/ensemble\/m\.html/);await t.waitForSelector('.ecran');dit(await att(t,()=>[...document.querySelectorAll('.ecran')].some(e=>/Décor : La table qui craque/.test(e.innerText))),'« Mes écrans » ramène à la télécommande');if(CAP)await t.screenshot({path:CAP+'/tel-ecrans.png'});
await t.locator('.ecran',{hasText:'Vidéoprojecteur'}).getByRole('button',{name:'Arrêter le décor'}).tap();dit(await att(sol,()=>!__ensemble.jeu),'et arrête le décor');
dit(!soucis.length,'aucune erreur dans les pages',soucis);console.log(`${bons} bons, ${rates} ratés, ${Math.round((Date.now()-T0)/1000)} s`);await b.close();process.exit(rates?1:0);
