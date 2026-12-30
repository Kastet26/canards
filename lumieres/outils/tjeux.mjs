/* Banc des premiers jeux reliés aux lumières : chaque page de jeu, dans un vrai navigateur, dit-elle la bonne chose au programme ?
   Avant : le relais local (8899), le site (8800) et une salle déjà reliée (python lumieres/outils/salle.py --relie).
     node lumieres/outils/tjeux.mjs */
import {chromium} from 'playwright';
const SITE='http://127.0.0.1:8800/',REL='relais=ws://127.0.0.1:8899',salle=async c=>(await fetch('http://127.0.0.1:8450/'+c)).json(),dort=ms=>new Promise(r=>setTimeout(r,ms));
let rates=0,n=0;const verifie=(nom,ok,detail='')=>{console.log((ok?'  ok   ':'  RATÉ ')+nom+(detail!==''?' : '+(typeof detail==='string'?detail:JSON.stringify(detail)):''));if(!ok)rates++};
const jusqua=async(f,ms=10000)=>{const fin=Date.now()+ms;for(;;){try{const v=await f();if(v)return v}catch(e){}if(Date.now()>fin)return false;await dort(200)}};
const scene=async()=>(await salle('vu')).scene,source=async j=>Object.values((await salle('vu')).sources).find(s=>s.j===j);
const b=await chromium.launch(),ctx=await b.newContext({viewport:{width:1280,height:800}}),err=[];
const {cle}=await salle('cle');
await ctx.addInitScript(c=>{try{localStorage.setItem('geogame_lumieres',JSON.stringify({l:c}))}catch(e){}},cle);
const ouvre=async(chemin)=>{const p=await ctx.newPage();p.on('pageerror',e=>err.push(chemin+' : '+e.message));await p.goto(SITE+chemin+(chemin.includes('?')?'&':'?')+REL);await jusqua(()=>p.evaluate(()=>!!window.LUM&&LUM.vivant),12000);return p};

console.log('1, 2, 3 soleil');
let p=await ouvre('soleil/');
verifie('en attente : la prairie',await jusqua(async()=>await scene()==='prairie'),await scene());
/* sans joueurs la partie s'arrêterait aussitôt : on note ce que le jeu demande, et on retient le retour à l'ambiance de la page */
const dit=await p.evaluate(()=>{const A=[],f=LUM.ambiance;LUM.ambiance=(a,g)=>{A.push(a);return f(a,g)};window.__auto=LUM.auto;LUM.auto=()=>{A.push('auto')};window.__signe=LUM.signe;LUM.signe=()=>{};__ecran.phase('jeu');__ecran.etape('compte',3);__ecran.etape('soleil',4);return A});
verifie('on danse : vert, « 1, 2, 3 » : orangé, soleil : rouge orangé',dit.join()==='vert,vert,orange,rouge',dit);
verifie('le programme passe au rouge',await jusqua(async()=>await scene()==='rouge'),await scene());
await dort(1800);
const der=(await salle('vu')).derniers.filter(o=>o.corps.color).slice(-4).map(o=>o.corps.color.xy.x);
verifie('les lampes du faux pont virent au rouge orangé',der.length>=3&&der.every(x=>x>.55),der);
verifie('fin de partie : le jeu rend la main à l’ambiance de la page',(await p.evaluate(()=>{const A=[];LUM.auto=()=>{A.push('auto');return __auto()};LUM.signe=__signe;__ecran.phase('fin');return A})).includes('auto')&&await jusqua(async()=>await scene()==='prairie'),await scene());
await p.close();

console.log('Le grand plateau télé');
p=await ouvre('plateau/');
verifie('le studio : ambiance « plateau »',await jusqua(async()=>await scene()==='plateau'),await scene());
await p.evaluate(()=>STUDIO.lumiere('suspense',7));
verifie('un joueur a buzzé : la salle s’assombrit',await jusqua(async()=>await scene()==='sombre'),await scene());
n=(await salle('vu')).ordres;await p.evaluate(()=>STUDIO.eclair('#ff4fa3',1));
verifie('l’éclair du buzzer arrive sur les lampes',await jusqua(async()=>(await salle('vu')).ordres>=n+4,5000));
await p.evaluate(()=>STUDIO.lumiere('attente'));
verifie('question suivante : retour au plateau',await jusqua(async()=>await scene()==='plateau'),await scene());
await p.close();

console.log('Les chaises musicales');
p=await ouvre('chaises/');
verifie('avant la partie : ambiance de danse',await jusqua(async()=>await scene()==='danse'),await scene());
const a=await p.evaluate(()=>{try{MUSIQUE.etat=true;MUSIQUE.joue(false);return 'ok'}catch(e){return String(e)}});
verifie('la musique s’arrête : la lumière revient',a==='ok'&&await jusqua(async()=>await scene()==='stop'),[a,await scene()]);
await p.evaluate(()=>{try{MUSIQUE.joue(true)}catch(e){}});
verifie('elle repart : on danse',await jusqua(async()=>await scene()==='danse'),await scene());
await p.close();

console.log('La bombe et le monstre');
p=await ouvre('bombe/');
verifie('la bombe : suspense',await jusqua(async()=>await scene()==='suspense'),await scene());
n=(await salle('vu')).ordres;
const sg=await p.evaluate(()=>{const A=[],f=LUM.signe.bind(LUM);LUM.signe=x=>{A.push(x);return f(x)};__ecran.phase('boum');__ecran.phase('attente');return A});   // sans partie en cours, on ne reste pas dans la phase
verifie('boum : le jeu fait signe, les lampes réagissent',sg.join()==='boum'&&await jusqua(async()=>(await salle('vu')).ordres>=n+4,5000),sg);
await p.close();
/* sans carte graphique, la scène 3D du monstre occupe tout le navigateur du banc (une image toutes les deux secondes) : on la fige */
p=await ctx.newPage();p.on('pageerror',e=>err.push('monstre/ : '+e.message));await p.addInitScript(()=>{window.requestAnimationFrame=()=>0});await p.goto(SITE+'monstre/?'+REL);await jusqua(()=>p.evaluate(()=>!!window.LUM&&LUM.vivant),12000);
verifie('le monstre dort : la nuit',await jusqua(async()=>await scene()==='nuit',15000),await salle('vu').then(v=>[v.scene,v.tenu,v.sources]));
const sm=await p.evaluate(()=>{const A=[],f=LUM.signe.bind(LUM);LUM.signe=x=>{A.push(x);return f(x)};try{reveil()}catch(e){A.push('erreur : '+e.message)}return A});
verifie('il se réveille : alerte',sm[0]==='alerte',sm);
await p.close();

console.log('Le juke-box : les couleurs de la pochette');
p=await ouvre('jukebox/');
verifie('rien ne joue : ambiance du juke-box, rang d’une appli',await jusqua(async()=>{const s=await source('jukebox');return s&&s.g===1&&s.n==='jukebox'}),await salle('vu').then(v=>v.sources));
/* une pochette rouge et bleue, fabriquée sur place */
const coul=await p.evaluate(async()=>{const k=document.createElement('canvas');k.width=k.height=64;const g=k.getContext('2d');g.fillStyle='#d0142c';g.fillRect(0,0,64,40);g.fillStyle='#1846c8';g.fillRect(0,40,64,24);g.fillStyle='#111';g.fillRect(20,10,10,10);
  const u=k.toDataURL(),f=LUM.musique.bind(LUM);LUM.musique=()=>{};window.__mus=f;f(u,true);return LUM.palette(u)});   // la page redit sans cesse « rien ne joue » : on la fait taire le temps de l'essai
verifie('la pochette donne ses couleurs (rouge et bleu)',Array.isArray(coul)&&coul.length===2&&/^#f[0-9a-f]/.test(coul[0])&&/f[0-9a-f]$/.test(coul[1]),coul);
verifie('la musique joue : rang « musique », en rythme',await jusqua(async()=>{const s=await source('jukebox');return s&&s.g===2&&s.m==='musique'&&s.n==='Musique'}),await salle('vu').then(v=>v.sources));
await p.evaluate(()=>__mus('',false));
verifie('pause : retour à l’ambiance du juke-box',await jusqua(async()=>{const s=await source('jukebox');return s&&s.g===1}),await salle('vu').then(v=>v.sources));
await p.close();
const v=await salle('vu');
verifie('le faux pont n’a refusé aucun ordre',!v.refus.length,v.refus);
verifie('aucune erreur dans les pages',!err.length,err);
await b.close();console.log('\n'+(rates?rates+' VÉRIFICATION(S) RATÉE(S)':'TOUT EST BON'));process.exit(rates?1:0);
