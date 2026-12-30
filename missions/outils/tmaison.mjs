/* « La maison réagit » : le mur des missions au salon, une télé, un vidéoprojecteur au sol, un écran en plus et de fausses lampes.
   Avant : le site (8800), le relais local (8899) et, pour les lampes, une salle neuve : python lumieres/outils/salle.py --relie
   (sans elle, ces contrôles sont passés). CAP=dossier pour les images. */
import {createRequire} from 'module';const require=createRequire('/opt/node22/lib/node_modules/');const pw=require('playwright');
const S0='http://127.0.0.1:8800/',RL='relais='+encodeURIComponent('ws://127.0.0.1:8899'),CAP=process.env.CAP;
const b=await pw.chromium.launch({args:['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader']});let rates=0,n=0;const t00=Date.now(),
  ok=(v,t,d)=>{n++;if(!v)rates++;console.log(v?'OK  ':'RATE',t,v?'':d??'')},dort=ms=>new Promise(f=>setTimeout(f,ms)),
  jusqua=async(f,ms=10000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(await f())return true}catch(e){}await dort(150)}return false};
const salle=async c=>(await fetch('http://127.0.0.1:8450/'+c)).json(),L=await salle('cle').catch(()=>null);if(!L)console.log('  (pas de salle d’essai : les lampes ne sont pas contrôlées)');
const A='ABCDEFGHJKLMNPQRSTUVWXYZ',al=k=>Array.from({length:k},()=>A[Math.random()*A.length|0]).join(''),soiree={code:al(4),k:al(12),g:al(12),vu:0,kt:Date.now()},LAM=L?{geogame_lumieres:JSON.stringify({l:L.cle})}:{};
async function page(url,w,h,st,nom){const c=await b.newContext({viewport:{width:w,height:h}});await c.addInitScript(st=>{for(const k in st)if(localStorage.getItem(k)===null)localStorage.setItem(k,st[k])},st);
  const p=await c.newPage();p.on('pageerror',e=>{rates++;console.log('ERREUR',nom,String(e.stack||e).slice(0,300))});await p.goto(S0+url);return p}
const st={geogame_soiree:JSON.stringify(soiree),ens_tele:soiree.code},ecran=(r,w,h,plus={})=>page('ensemble/?r='+r+'&calme&'+RL,w,h,{...st,...plus},r);
const[salon,tele,sol,tout]=await Promise.all([ecran('salon',1720,720,LAM),ecran('tele',1280,720,LAM),ecran('sol',1024,768),ecran('tout',800,1200)]),E=[salon,tele,sol,tout];
for(const p of E)await jusqua(()=>p.evaluate(()=>window.__ensemble&&__ensemble.pret),40000);
const cadre=()=>salon.frames().find(f=>/\/missions\//.test(f.url()));ok(await jusqua(()=>cadre()&&cadre().evaluate(()=>window.__mur&&__mur.role==='chef'&&__mur.relaisOk>=0),30000),'le mur des missions est au salon');const mur=cadre();
ok(await jusqua(()=>mur.evaluate(()=>Date.now()-__mur.maisonVue.t<6000),15000),'il entend les écrans de la soirée');
ok(await jusqua(()=>salon.evaluate(()=>__ensemble.autres.filter(e=>e.mr&&Date.now()-e.vu<9e3).length===3),20000),'les quatre écrans se connaissent');
if(L)ok(await jusqua(()=>mur.evaluate(()=>__mur.maisonVue.lu===1),25000),'un écran relié se charge des lampes');
/* chaque écran note ce qu'il a montré et les signes qu'il a envoyés aux lampes, cadres compris */
for(const p of E)await p.evaluate(()=>{window.__B=[];window.__S=[];let d='';setInterval(()=>{const c=__missionsE.cours,k=c&&c.la?c.ty+':'+c.L.join('|'):'';if(k&&k!==d)__B.push(k);d=k},60);const s=LUM.signe;LUM.signe=function(e){__S.push(JSON.stringify(e));return s.call(LUM,e)}});
await mur.evaluate(()=>{window.__S=[];const s=LUM.signe;LUM.signe=function(e){__S.push(JSON.stringify(e));return s.call(LUM,e)}});
const bandes=()=>Promise.all(E.map(p=>p.evaluate(()=>__B.splice(0)))),signes=async()=>[...await Promise.all(E.map(p=>p.evaluate(()=>__S.splice(0).length))),await mur.evaluate(()=>__S.splice(0).length)],
  dis=async(d,s=3500)=>{await mur.evaluate(d=>{__mur.file.length=0;__mur.annonce(d);__mur.saute()},d);await dort(s)},cap=async(p,k)=>{if(CAP)await p.screenshot({path:CAP+'/bande_'+k+'.jpg',type:'jpeg',quality:88})},libre=()=>jusqua(async()=>(await Promise.all(E.map(p=>p.evaluate(()=>!__missionsE.cours&&!__missionsE.file.length)))).every(Boolean),20000);

/* la clarté des lampes, dix fois par seconde, pour compter les allers-retours */
let mesure=!!L;const cl=[];const suivi=(async()=>{while(mesure){const v=await salle('vu').catch(()=>null);if(v){const x=Object.values(v.pont).find(x=>x.nom==='Lampadaire');cl.push([Date.now(),x.on?x.lum:0,JSON.stringify(x.xy||x.x||'')])}await dort(100)}})();
await dis({ty:'ok',x:'Mamie Jo a dit « pingouin »',e:2});let B=await bandes(),s=await signes();
ok(B[1].length===1&&B[2].length===1&&B[3].length===1&&/MISSION ACCOMPLIE.*MAMIE JO A DIT.*PINGOUIN.*\+2/.test(B[1][0]),'une réussite descend sur la télé, au sol et sur l’écran en plus',JSON.stringify(B));
ok(!B[0].length,'pas de bande au salon : le tableau y est déjà');if(L)ok(s.reduce((a,x)=>a+x,0)===1,'un seul écran parle aux lampes',s.join());
ok(await sol.evaluate(()=>document.querySelectorAll('.bmi.la').length)===2,'au sol, elle se lit des deux côtés');for(const[p,k]of[[tele,'tele'],[sol,'sol'],[tout,'tout'],[salon,'salon']])await cap(p,k);
ok(await tele.evaluate(()=>{const r=document.querySelector('.bmi').getBoundingClientRect();return r.top<=1&&r.left>=0&&r.right<=innerWidth&&r.bottom<innerHeight*.42}),'en haut de l’image, sans la couvrir');
ok(await libre(),'elle remonte toute seule');
await dis({ty:'grille',x:'Hugo a démasqué un agent',s:'Dire pingouin',e:0});B=await bandes();s=await signes();ok(/AGENT DÉMASQUÉ/.test(B[1][0]||''),'un agent démasqué aussi',JSON.stringify(B));if(L)ok(s.reduce((a,x)=>a+x,0)===1,'et les lampes le saluent',s.join());await cap(tele,'tele_grille');
if(L){mesure=false;await suivi;const v=cl.map(x=>x[1]);let R=0,sens=0,ref=v[0];for(const x of v){if(sens>=0&&x<ref-20){R++;sens=-1;ref=x}else if(sens<=0&&x>ref+20){R++;sens=1;ref=x}else ref=sens>0?Math.max(ref,x):sens<0?Math.min(ref,x):ref}
  const d=(cl.at(-1)[0]-cl[0][0])/1000;ok(Math.max(...v)-Math.min(...v)>15,'les fausses lampes ont bougé ('+Math.min(...v)+' à '+Math.max(...v)+' %)');ok(R/2/d<=1,'moins d’un aller-retour par seconde ('+(R/2).toFixed(1)+' en '+d.toFixed(0)+' s)')}
await libre();
/* un jeu sur la télé : rien par-dessus, pas de lampes, puis un résumé */
await tele.evaluate(()=>__ensemble.lance('preferes/','mur'));ok(await jusqua(()=>mur.evaluate(()=>__mur.maisonVue.jeu===1),15000),'un jeu commence sur la télé : le mur le sait');await bandes();await signes();
await dis({ty:'ok',x:'Tom a dit « camping »',e:1},2500);await dis({ty:'ok',x:'Inès a chanté',e:2},2500);B=await bandes();s=await signes();ok(!B[1].length,'pendant le jeu, rien ne passe par-dessus',JSON.stringify(B[1]));ok(B[2].length>=1,'les écrans sans jeu montrent toujours les annonces');if(L)ok(s.every(x=>!x),'les lampes restent au jeu',s.join());
await mur.evaluate(()=>{const A=__mur.AG;A.S.opT=Date.now()-1});await dort(2500);ok(await mur.evaluate(()=>!__mur.AG.S.op&&!(__mur.AG.S.opT<Date.now())),'l’opération générale automatique attend la fin du jeu');
await tele.evaluate(()=>__ensemble.finJeu());ok(await jusqua(async()=>/PENDANT LE JEU.*2 MISSIONS RÉUSSIES.*\+3/.test((await bandes())[1][0]||''),12000),'après le jeu : le résumé de ce qu’on a manqué');await dort(2500);await cap(tele,'tele_resume');await libre();
ok(await jusqua(()=>mur.evaluate(()=>__mur.maisonVue.jeu===0),12000),'le mur sait que le jeu est fini');
/* les réglages */
await mur.evaluate(()=>{__mur.ouvre();document.querySelector('[data-k=ecr] [data-v="0"]').click();document.querySelector('[data-k=lam] [data-v="0"]').click()});await dort(400);await cap(salon,'reglages');await mur.evaluate(()=>document.getElementById('fiche').close());await bandes();await signes();
await dis({ty:'contact',x:'Deux agents se sont trouvés',i:0,e:4},3000);B=await bandes();s=await signes();ok(B.every(x=>!x.length)&&s.every(x=>!x),'réglages coupés : ni bande, ni lampes',JSON.stringify([B,s]));
await mur.evaluate(()=>{__mur.AG.regle('ecr',1);__mur.AG.regle('lam',1)});
await dis({ty:'niveau',nom:'Agence de la ville',tot:18},4500);B=await bandes();ok(/PROMOTION/.test(B[1][0]||''),'une promotion se voit partout',JSON.stringify(B));await cap(tele,'tele_promo');await Promise.all(E.map(p=>p.context().close()));
/* le mur tout seul sur sa tablette, sans les écrans de la soirée : c'est lui qui parle aux lampes */
if(L){const seul=await page('missions/?'+RL,1280,800,LAM,'seul');await seul.waitForFunction(()=>window.__mur&&__mur.relaisOk>=0);ok(await jusqua(()=>seul.evaluate(()=>LUM.vivant),20000),'mur seul : relié aux lampes');await seul.evaluate(()=>{window.__S=[];const s=LUM.signe;LUM.signe=function(e){__S.push(e);return s.call(LUM,e)};__mur.annonce({ty:'ok',x:'Tom a dit « camping »',e:1});__mur.saute()});await dort(800);ok(await seul.evaluate(()=>__S.length)===1,'il salue lui-même la réussite')}
await b.close();console.log((rates?rates+' raté(s) sur ':'tout est bon : ')+n+' contrôles, '+((Date.now()-t00)/1000).toFixed(0)+' s');process.exit(rates?1:0);
