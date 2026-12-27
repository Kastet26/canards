/* Banc du « Fantôme de la maison » avec « Les écrans de la soirée » (ensemble/) : le jeu lancé sur un écran s'ouvre tout seul sur les autres,
   et leur rend la main quand on l'arrête. Site sur http://127.0.0.1:8800, relais local sur ws://127.0.0.1:8899.   node tsoiree.mjs */
import {createRequire} from 'module';
let chromium;try{({chromium}=await import('playwright'))}catch(e){({chromium}=createRequire('/opt/node-tools/node_modules/')('playwright'))}
const RACINE=process.env.SITE||'http://127.0.0.1:8800/',RL='calme&relais='+encodeURIComponent('ws://127.0.0.1:8899');
const b=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--autoplay-policy=no-user-gesture-required']});
let bons=0;const rates=[],vrai=(c,t)=>{if(c)bons++;else rates.push(t);console.log((c?'  ok  ':'  RATÉ  ')+t)},erreurs=[];
const maison=await b.newContext({viewport:{width:1280,height:720}});
const ouvre=async r=>{const p=await maison.newPage();p.on('pageerror',e=>erreurs.push(r+' : '+e.message));await p.goto(RACINE+'ensemble/?r='+r+'&'+RL);await p.waitForFunction(()=>window.__ensemble&&__ensemble.lie,null,{timeout:20000}).catch(()=>erreurs.push(r+' : pas de liaison'));return p};
const tele=await ouvre('tele'),salon=await ouvre('salon'),sol=await ouvre('sol');
await tele.waitForFunction(()=>__ensemble.autres.length>=2,null,{timeout:15000}).catch(()=>{});vrai((await tele.evaluate(()=>__ensemble.autres.length))>=2,'les trois écrans de la soirée se voient');
const cadre=p=>p.frames().find(f=>f.name()==='geogame-jeu'),fa=async p=>{const f=cadre(p);return f?f.evaluate(()=>window.FA?{role:FA.role,ec:FA.vue&&FA.vue.ec,code:FA.code}:null).catch(()=>null):null};
await tele.waitForTimeout(3500);await tele.evaluate(()=>__ensemble.lance('fantome/','mur'));
await tele.waitForFunction(()=>__ensemble.jeu==='fantome/',null,{timeout:10000}).catch(()=>{});vrai(await tele.evaluate(()=>__ensemble.jeu==='fantome/'),'la télé ouvre le jeu (il est donc dans le catalogue de l’accueil)');
let t=null;for(let i=0;i<40&&!(t&&t.role==='maitre');i++){await tele.waitForTimeout(500);t=await fa(tele)}vrai(t&&t.role==='maitre','sur la télé, le jeu mène la partie');
const ouvert=p=>p.waitForFunction(()=>__ensemble.jeu==='fantome/',null,{timeout:20000}).then(()=>true).catch(()=>false);
vrai(await ouvert(salon),'l’écran du salon ouvre le jeu tout seul');vrai(await ouvert(sol),'le vidéoprojecteur aussi');
let s=null;for(let i=0;i<40&&!(s&&s.role==='satellite'&&s.ec);i++){await salon.waitForTimeout(500);s=await fa(salon)}vrai(s&&s.role==='satellite'&&s.code===t.code,'sur l’écran du salon, le jeu suit la télé');
for(let i=0;i<30;i++){t=await fa(tele);if(t&&t.ec&&t.ec.length===3)break;await tele.waitForTimeout(500)}
vrai(t&&t.ec&&t.ec.length===3,'la télé compte trois écrans : '+(t&&t.ec?t.ec.map(e=>e[1]).join(', '):'?'));
const aCave=cadre(tele)?await cadre(tele).evaluate(()=>!!FANTOME.GEO.cave):false;vrai(!aCave||t.ec.some(e=>e[1]==='cave'),'le vidéoprojecteur montre la cave'+(aCave?'':' — pas encore d’images de cave'));
if(process.env.CAP){for(const[n,p]of[['tele',tele],['salon',salon],['sol',sol]])await p.screenshot({path:process.env.CAP+'/soiree-'+n+'.jpg',type:'jpeg',quality:84})}
await tele.evaluate(()=>__ensemble.finJeu());
const rendu=p=>p.waitForFunction(()=>!__ensemble.jeu,null,{timeout:25000}).then(()=>true).catch(()=>false);
vrai(await rendu(salon),'jeu arrêté sur la télé : l’écran du salon retrouve ses applis');vrai(await rendu(sol),'le vidéoprojecteur aussi');
vrai(!erreurs.length,'aucune erreur dans les pages'+(erreurs.length?' : '+erreurs.slice(0,4).join(' | '):''));
console.log(rates.length?'\n'+rates.length+' contrôle(s) raté(s) sur '+(bons+rates.length):'\nTout va bien : '+bons+' contrôles.');await b.close();process.exit(rates.length?1:0);
