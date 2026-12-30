/* La créature s'échappe : la hotte, la table et le téléphone ensemble. Site sur 8800, relais local sur 8899 (voir tnappe.mjs).   node nappe/outils/tvisite.mjs [oeil|autres|pannes]   CAP=dossier
   Les deux pages avancent en accéléré (HOTTE.avance, NAPPE.avance) ; la liaison, elle, est en temps réel. */
import {createRequire} from 'module';
const {chromium,devices}=createRequire('/opt/')('playwright'),B='http://127.0.0.1:8800/',R='relais='+encodeURIComponent('ws://127.0.0.1:8899'),CAP=process.env.CAP||'',QUOI=process.argv[2]||'',T0=Date.now();
let bons=0,rates=0;const dit=(ok,t,x='')=>{ok?bons++:rates++;console.log((ok?'  ok  ':'RATÉ  ')+t+(ok?'':'  '+JSON.stringify(x)))},soucis=[],dors=ms=>new Promise(r=>setTimeout(r,ms));
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
const suit=(p,n)=>{p.on('pageerror',e=>soucis.push(n+' '+e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|WebSocket|favicon/.test(m.text()))soucis.push(n+' '+m.text().slice(0,200))});return p};
const att=(p,f,a,t=12000)=>p.waitForFunction(f,a,{timeout:t,polling:100}).then(()=>true,()=>false);
/* une cuisine, une table et un téléphone, chacun avec sa mémoire à lui, comme en vrai */
async function maison(n,amb=''){const P=async(u,o)=>suit(await(await b.newContext(o)).newPage(),n+u.slice(0,5)),[h,t]=await Promise.all(['hotte/','nappe/'].map(async u=>{const p=await P(u,{viewport:{width:640,height:360}});await p.goto(B+u+'?essai=1&marche=1&'+R+(u==='nappe/'&&amb?'&ambiance='+amb:''));await att(p,u==='hotte/'?'window.HOTTE&&HOTTE.pret':'window.NAPPE&&NAPPE.pret',null,30000);return p}));
  await h.evaluate(()=>VIE.regle({humeur:'curieux',calme:0}));await t.evaluate(()=>{VISITE.prepare();NAPPE.regle({surprises:false})});const tel=await P('tel',devices['Galaxy S9+']);return{h,t,tel,lh:await h.evaluate(()=>HOTTE.lienHote),lt:await t.evaluate(()=>NAPPE.lien)}}
const ouvre=async(m,l)=>{await m.tel.goto(l);return att(m.tel,()=>window.document.querySelector('#att').hidden)};
/* avance les deux pages jusqu'à ce que f soit vrai (f lit l'état de l'une d'elles) */
async function jusque(m,ou,f,max=60,pas=.6){for(let s=0;s<max;s+=pas){await Promise.all([m.h.evaluate(p=>HOTTE.avance(p),pas),m.t.evaluate(p=>NAPPE.avance(p),pas)]);if(await(ou==='h'?m.h:m.t).evaluate(f))return true;await dors(110)}return false}
const la=()=>VISITE.etat.v&&VISITE.etat.v.ph==='la',fini=()=>!VISITE.etat.v&&!VISITE.etat.B.length&&!VISITE.etat.lang;
async function oeil(){const m=await maison('A ');
  /* relier : la hotte d'abord, la table ensuite */
  await ouvre(m,m.lh);dit(await m.tel.evaluate(()=>document.querySelector('#voyages button').disabled&&/scanne son code/.test(document.querySelector('#pont').textContent)),'avant la table, le téléphone dit comment relier');
  await ouvre(m,m.lt);dit(await att(m.tel,()=>TEL.etat&&TEL.etat.hv&&!document.querySelector('#visites button').disabled),'scanner la hotte puis la table les relie tout seul');if(CAP)await m.tel.screenshot({path:CAP+'/tel-table.png',fullPage:true});
  await m.t.evaluate(()=>NAPPE.regle({cote:2}));await m.tel.locator('#visites [data-v=oeil]').tap();
  dit(await jusque(m,'h',()=>VIE.etat.acte==='evasion',4),'le bouton du téléphone fait tomber l’œil');dit(await jusque(m,'t',la,16),'l’œil arrive sur la table');
  const e=await m.t.evaluate(()=>{const e=VISITE.etat;return{x:e.porte[0],n:e.B.length,c:e.B[0].o.c1}});dit(e.x>50&&e.n===1&&e.c[0]===1,'il entre du côté de la cuisine, avec les couleurs de la créature',e);
  dit(await m.h.evaluate(()=>VIE.etat.yeux[1].parti===1&&VIE.etat.yeux[1].vide===1&&!VIE.etat.yeux[1].boule),'sur la hotte, il reste une orbite vide');
  dit(await att(m.tel,()=>/chasser/.test(document.querySelector('#aide').textContent)),'le téléphone montre l’œil sur le plan');if(CAP)await m.tel.screenshot({path:CAP+'/tel-oeil.png'});
  /* trente secondes de promenade : jamais dans une assiette, jamais hors de la table, jamais de nombre faux */
  const p=await m.t.evaluate(()=>{let as=0,ho=0,nan=0,ch=0,n=0,x,y;for(let k=0;k<30*30;k++){VISITE.recoit({de:'h',k:'la',v:VISITE.etat.v.id});VISITE.pas(1/30);const b=VISITE.etat.B[0];if(!b)break;if(!isFinite(b.x+b.y+b.z+b.M[0]+b.r))nan++;if(k<90)continue;n++;if(b.z<3&&NAPPE.objets.some(o=>o.t!=='v'&&Math.hypot(o.x-b.x,o.y-b.y)<o.r*.8))as++;if(TABLE.bord(b.x,b.y)>0)ho++;ch+=Math.hypot(b.x-(x??b.x),b.y-(y??b.y));x=b.x;y=b.y}return{as,ho,nan,ch:ch|0,n}});dit(!p.as&&!p.ho&&!p.nan&&p.ch>120&&p.n>700,'il se promène entre les couverts sans rouler dans une assiette',p);
  /* il est touché : la créature le sent */
  await m.t.evaluate(()=>NAPPE.avance(.1));const o=await m.t.evaluate(()=>{const b=VISITE.etat.B[0];b.cache=0;return[b.x,b.y]});await m.tel.evaluate(([x,y])=>TEL.dis({k:'miette',x,y}),o);dit(await att(m.t,()=>VISITE.etat.B[0]?.coups===1),'taper dessus le fait bondir');dit(await jusque(m,'h',()=>['aie','mange'].includes(VIE.etat.acte)||VIE.etat.f.rouge>.2,6,.2),'et la créature a mal, dans la cuisine');
  /* ce qu'elle mange se voit sur l'œil */
  await m.h.evaluate(()=>{VIE.stoppe();VIE.mange('glacon')});dit(await jusque(m,'t',()=>VISITE.etat.B[0]?.froid===1,14),'elle avale un glaçon : l’œil gèle sur la table');await m.h.evaluate(()=>VIE.stoppe());
  dit(await m.h.evaluate(()=>VIE.etat.yeux[1].parti===1),'il manque toujours un œil après le repas');
  await m.t.evaluate(()=>{VISITE.duree=1});dit(await jusque(m,'h',()=>VIE.etat.acte==='revient',45),'il rentre à la cuisine');dit(await jusque(m,'h',()=>!VIE.etat.yeux.some(y=>y.parti||y.vide||y.boule)&&!PONT.voyage&&!VIE.etat.acte,14),'et reprend sa place dans l’orbite');
  dit(await m.t.evaluate(fini),'la table est redevenue comme avant');for(const p of[m.h,m.t,m.tel])await p.context().close()}
async function autres(){const m=await maison('B ','train');
  /* relier dans l'autre ordre */
  await ouvre(m,m.lt);await dors(500);await ouvre(m,m.lh);dit(await att(m.tel,()=>TEL.etat&&TEL.etat.pont.vue&&!document.querySelector('#voyages button').disabled,null,16000),'scanner la table puis la hotte marche aussi');if(CAP)await m.tel.screenshot({path:CAP+'/tel-hotte.png',fullPage:true});
  await m.tel.locator('#voyages [data-v=langue]').tap();dit(await jusque(m,'t',()=>!!VISITE.etat.lang&&VISITE.etat.lang.ph===1,20),'la langue arrive jusqu’à une assiette');dit(await m.t.evaluate(()=>{const l=VISITE.etat.lang,p=VISITE.points[0];return Math.hypot(p[0]-l.o.x,p[1]-l.o.y)<l.o.r*1.5}),'son bout est dans l’assiette');
  dit(await m.h.evaluate(()=>VIE.etat.acte==='langueT'),'la gueule reste ouverte pendant ce temps');dit(await jusque(m,'t',fini,14),'elle repart');dit(await jusque(m,'h',()=>!VIE.etat.acte&&!PONT.voyage,22),'la créature avale ce qu’elle a pris');
  dit(await att(m.tel,()=>!document.querySelector('#voyages button').disabled),'le bouton est prêt pour la suite');await m.tel.locator('#voyages [data-v=petits]').tap();dit(await jusque(m,'t',()=>VISITE.etat.B.length===7,16),'sept petits yeux déboulent');
  const q=await m.t.evaluate(()=>{for(let k=0;k<300;k++){VISITE.recoit({de:'h',k:'la',v:VISITE.etat.v.id});VISITE.pas(1/30)}const L=VISITE.etat.B;let c=0;for(let i=0;i<L.length;i++)for(let j=0;j<i;j++)if(Math.hypot(L[i].x-L[j].x,L[i].y-L[j].y)<(L[i].r+L[j].r)*.55)c++;return{n:L.length,c,h:L.filter(b=>TABLE.bord(b.x,b.y)>1).length}});dit(q.n===7&&q.c<2&&!q.h,'ils courent sans se marcher dessus',q);
  dit(await att(m.tel,()=>!document.querySelector('#rappel').hidden),'« Tout faire rentrer » est proposé');await m.tel.locator('#rappel').tap();dit(await jusque(m,'t',fini,14),'et tout rentre');dit(await jusque(m,'h',()=>!VIE.etat.acte&&!PONT.voyage&&!VIE.etat.mille,14),'la hotte retrouve son calme');for(const p of[m.h,m.t,m.tel])await p.context().close()}
async function pannes(){const m=await maison('C ','craque'),k=await m.h.evaluate(()=>JSON.parse(localStorage.hotte_code));
  /* seule, la hotte joue comme avant */
  await m.h.evaluate(()=>PONT.lance('oeil'));dit(await m.h.evaluate(()=>!PONT.voyage&&!VIE.etat.acte),'sans table, rien ne part');
  await m.t.evaluate(([c,r])=>TABLE&&NAPPE.relieHotte(c,r),[k.c,k.r]);dit(await att(m.h,()=>PONT.prete()),'reliées');await m.t.evaluate(()=>NAPPE.mode('cale'));dit(await att(m.h,()=>!PONT.prete()),'pendant le calage de la table, rien ne part');await m.t.evaluate(()=>NAPPE.mode('marche'));await att(m.h,()=>PONT.prete());
  /* tout message peut arriver deux fois ; la page de la table se ferme pendant la visite : l'œil rentre seul */
  await m.h.evaluate(()=>PONT.lance('oeil'));dit(await jusque(m,'t',la,20),'l’œil est sur la table qui craque');await m.t.evaluate(()=>{const v=VISITE.etat.v;for(let i=0;i<3;i++)VISITE.recoit({de:'h',k:'part',id:v.id,q:'oeil',dans:0});VISITE.recoit({de:'h',k:'demande',id:'autre',q:'petits'});NAPPE.avance(.3)});dit(await m.t.evaluate(()=>VISITE.etat.B.length===1&&VISITE.q==='oeil'),'les messages en double ne changent rien');
  await m.t.evaluate(()=>VIE.moment('lave'));let ok=true;for(let i=0;i<24;i++){ok=ok&&await m.t.evaluate(()=>{NAPPE.avance(.5);const b=VISITE.etat.B[0];return!b||isFinite(b.x+b.y+b.z)})}dit(ok&&await m.t.evaluate(()=>VISITE.etat.B.length===1),'un gouffre s’ouvre : il saute par-dessus');if(CAP)await m.t.screenshot({path:CAP+'/gouffre.png'});
  await m.t.close();const t=Date.now();dit(await att(m.h,()=>!PONT.voyage,null,16000),'la table s’éteint : la hotte n’attend pas plus de 12 secondes',Date.now()-t);let r=false;for(let i=0;i<20&&!r;i++)r=await m.h.evaluate(()=>{HOTTE.avance(.5);return!VIE.etat.yeux.some(y=>y.parti||y.vide)});dit(r,'et l’œil revient tout seul');
  /* minuit pendant l'absence : elle a ses deux yeux */
  dit(await m.h.evaluate(()=>{VIE.etat.yeux[0].parti=1;VIE.etat.yeux[0].vide=1;VIE.moment('minuit',VIE.heure()+3000,['20','27']);VIE.pas(.03);return!VIE.etat.yeux.some(y=>y.parti||y.vide)}),'à minuit, elle a ses deux yeux');
  dit(await m.h.evaluate(()=>{for(const x of[{de:'t',k:'vu',id:{},x:'a'},{de:'t',k:'veut',v:'constructor',l:1},{de:'t',k:'fini'},{de:'t',k:'ev',n:null}])PONT.recoit(x);return!PONT.voyage}),'un message abîmé ne fait rien')}
await Promise.all([['oeil',oeil],['autres',autres],['pannes',pannes]].filter(([n])=>!QUOI||QUOI===n).map(async([n,f])=>{try{await f()}catch(e){dit(false,n+' : '+e.message.slice(0,300))}}));
dit(!soucis.length,'aucune erreur dans les pages',soucis);console.log(`${bons} bons, ${rates} ratés, ${Math.round((Date.now()-T0)/1000)} s`);await b.close();process.exit(rates?1:0);
