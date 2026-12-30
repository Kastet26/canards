/* Une soirée entière du journal télévisé fou, avec de vraies pages téléphone jouées par des robots qui touchent les vrais boutons.
   node tel.mjs   (NT=téléphones  REG='{"journaux":3}' réglages  LIRE=secondes par phrase  RIRE=chance de toucher « Il a ri ! »  PASSE=n° du téléphone qui passe son tour  LENT=n° du téléphone qui ne touche jamais « J'ai fini »  REPR=1 le présentateur reprend l'antenne aux invités  RUB=micro|match|debat|expert impose la grande rubrique (et CAP la photographie)  IMPRO=0 les robots improvisent jusqu'au bout du chrono
                   ARRIVE=1 un retardataire  DEPART=1 un farceur s'en va (2 : le reporter, en plein duplex ; 3 : l'invité de la grande rubrique, en pleine scène)  ECRAN=mur|sol  VW/VH taille de l'écran  CAP=dossier de captures  PHOTO=délai en ms avant la capture d'une phrase  MAX=secondes)
   Site servi sur 8800 (python3 -m http.server 8800 à la racine du dépôt), relais aedes sur 8899 (broker.mjs).
   Sort en erreur si une page plante, si la partie ne va pas au bout, ou si un prompteur n'a pas montré exactement ce que l'écran affichait. */
import {createRequire} from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');
const E=process.env,NT=+(E.NT||4),CAP=E.CAP||'',MAX=+(E.MAX||420),LIRE=+(E.LIRE||1.5),RIRE=+(E.RIRE??.5),PASSE=E.PASSE===undefined?-1:+E.PASSE,LENT=E.LENT===undefined?-1:+E.LENT,REPR=+(E.REPR||0),B='http://127.0.0.1:8800/journal/',R='ws://127.0.0.1:8899',err=[],dort=t=>new Promise(r=>setTimeout(r,t));
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required']});
const c0=await b.newContext({viewport:{width:+(E.VW||1280),height:+(E.VH||720)},deviceScaleFactor:CAP?1.5:1}),e=await c0.newPage();
const suit=(p,n)=>{p.on('pageerror',x=>err.push(n+' '+x.message+' '+(x.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error'&&!/favicon|404|ERR_/.test(m.text()))err.push(n+' console '+m.text().slice(0,200))})};suit(e,'écran');
await e.addInitScript(r=>{try{localStorage.setItem('jt_reg',r);localStorage.removeItem('jt_vus')}catch(x){}},E.REG||'{}');
await e.goto(`${B}?relais=${R}&ecran=${E.ECRAN||'mur'}`);await e.waitForFunction(()=>window.__ecran,null,{timeout:15000});await dort(1200);const code=await e.evaluate(()=>__ecran.code);
if(E.RUB)await e.evaluate(r=>{for(const k of['micro','match','debat','expert'])Object.defineProperty(__ecran.rubVues,k,{value:k===r?-1:99})},E.RUB);/* figé : ni compté ni remis à zéro */
const NOMS=['Léa','Marco','Inès','Papi Jo','Sarah','Tom','Zoé','Karim','Lucie','Hugo','Mamie','Bruno','Retard'],T=[];
async function telephone(i){const c=await b.newContext({viewport:{width:390,height:i%3===2?640:800},isMobile:true,hasTouch:true,deviceScaleFactor:CAP?2:1}),p=await c.newPage();suit(p,'tel'+i);
  await p.addInitScript(([n,i])=>{try{localStorage.setItem('cn_nom',n);localStorage.setItem('cn_coul',i%2?3:i)}catch(x){}},[NOMS[i],i]);await p.goto(`${B}m.html?relais=${R}&ecran=${E.ECRAN||'mur'}#${code}-0`);T[i]=p;await p.waitForFunction(()=>window.__manette);await p.click('#go');
  /* le robot vit dans la page du téléphone */
  await p.evaluate(([i,LIRE,RIRE,PASSE,LENT,REPR,IMPRO])=>{const $=x=>document.getElementById(x),vis=x=>x&&!x.hidden&&!x.disabled&&x.offsetParent!==null,M=window.__manette;let der='',t0=0,fait={};window.__lus={};window.__faits={};const note=k=>window.__faits[k]=(window.__faits[k]||0)+1;
    const MOTS=['un gros cornichon','ma tante Odile','éternuer très fort','dans le coffre de la voiture','quarante-douze','Zut alors !','des spaghettis','tout vert','un <b>piège</b>','{accolade|x}'];
    setInterval(()=>{const m=M.S;if(!m)return;const k=m.cle+(m.k||''),t=performance.now();if(k!==der){der=k;t0=t;fait={}}const d=t-t0,on=M.page;
      if(on==='attente'){if(i===0&&m.ph==='attente'&&!m.cd&&window.__lance&&!fait.go){fait.go=1;$('commence').click();note('go')}}
      else if(on==='pres'){if(m.ph==='redac'){if(i===PASSE&&!fait.p&&d>1200){fait.p=1;$('passe').click();note('passe')}}
        else if(m.ph==='antenne'){const x=M.textes[M.A.pos];if(x)window.__lus[m.k+'/'+M.A.pos]=x[0];if(!fait.t||t-fait.t>LIRE*1000){fait.t=t;const sr=vis($('p_suite')),rep=$('p_suite').classList.contains('repr');if(sr&&!rep&&m.du!==undefined&&!IMPRO){/* le robot improvise jusqu'au bout du chrono */note('improvise')}else if(sr&&!rep){$('p_suite').click();note(m.ro?'suite':'suite d\'un invité')}else if(!sr&&m.sc&&m.sc[m.pos]&&!m.sc[m.pos][0])note('en scène sans lire');else if(REPR&&vis($('p_suite'))&&$('p_suite').classList.contains('repr')&&d>0){$('p_suite').click();note('reprend')}}}}
      else if(on==='regie'){const L=[...document.querySelectorAll('#mots .mot:not(.fige):not(.lu)')].filter(x=>!x.dataset.robot);
        if(L.length&&Math.random()<.35){const c=L[0],r=Math.random();c.dataset.robot=1;if(r<.5){const P=c.querySelectorAll('.puces button');P[Math.random()*P.length|0].click();note('puce')}else if(r<.85){const e=c.querySelector('input');e.value=MOTS[Math.random()*MOTS.length|0];e.dispatchEvent(new Event('input'));note('écrit')}else note('laissé')}
        if(m.ph==='antenne'&&document.querySelector('#mots input:not([disabled])')&&[...document.querySelectorAll('#mots .mot')].some(x=>vis(x.querySelector('input'))))window.__faits.ecritEnDirect=1;
        if(m.ph==='redac'&&!L.length&&!fait.f&&vis($('fini'))&&i!==LENT){fait.f=1;$('fini').click();note('fini')}
        if(m.ph==='antenne'&&vis($('rire'))&&Math.random()<RIRE*.06){$('rire').click();note('rire')}
        const C=[...document.querySelectorAll('#c_choix button')].filter(vis);if(C.length&&!fait.c&&d>2500&&Math.random()<.1){fait.c=1;C[Math.random()*C.length|0].click();note('carte')}}
      else if(on==='duel'){const D=[$('d0'),$('d1')].filter(x=>!x.disabled);if(m.vd&&m.vd[5]===null&&D.length&&!fait.d){fait.d=1;D[Math.random()*2|0].click();note('vote du débat')}if(m.vd&&m.vd[5]!==null)fait.d=0}
      else if(on==='vote'){const C=[...document.querySelectorAll('#cand button')].filter(x=>!x.disabled);if(C.length&&!fait.v&&d>700+Math.random()*1500){fait.v=1;C[Math.random()*C.length|0].click();note('vote')}}
      else if(on==='bilan'){if(m.ph==='bilan'&&!fait.s&&d>1500&&vis($('suivant'))){fait.s=1;$('suivant').click();note('suivant')}}},200)},[i,LIRE,RIRE,PASSE,LENT,REPR,+(E.IMPRO??1)])}
await Promise.all([...Array(NT)].map((_,i)=>telephone(i)));
await e.waitForFunction(n=>__ecran.J.size===n,NT,{timeout:20000}).catch(()=>err.push('tous les téléphones ne sont pas entrés'));
let ncap=0;const photo=async(p,n)=>{if(CAP)await p.screenshot({path:`${CAP}/${String(++ncap).padStart(2,'0')}-${n}.${p===e?'jpg':'png'}`,...(p===e?{quality:88,type:'jpeg'}:{})}).catch(()=>{})};
await dort(1500);await photo(e,'attente');await photo(T[0],'tel-attente');await T[0].evaluate(()=>window.__lance=1);
const deb=Date.now(),vus={},journaux=[];let der='',derPos=-9,arrive=false,parti=false,derK='';
for(;;){const s=await e.evaluate(()=>{const X=__ecran,B=X.B;return{ph:X.ph,e:X.e,n:X.J.size,f:X.faits,k:B&&B.k,pos:B?B.pos:-1,nb:B?B.pages.length:0,pres:B&&B.pres,rires:B?B.rires.length:0,dx:B&&B.dx?[B.dx.n,B.dx.a,B.dx.b,B.dx.non?1:0,B.dx.id]:null,tons:B?Object.values(B.tons).map(t=>t.par?1:0):[],
    g:B?B.pages.map(p=>p.g||''):[],q:B?B.pages.map(p=>p.q||p.s[0]||null):[],suj:B?B.suj.map(x=>x.rub||'·'):[],pages:B?B.pages.map((p,i)=>B.fige[i]?p.txt:null):[],mots:B?B.slots.filter(s=>s.actif).map(s=>[s.a?X.J.get(s.a)?.n:'régie',s.v,s.def,s.pg]):[],sc:[...X.J.values()].map(p=>p.n+' '+p.pts)}}).catch(x=>{err.push('écran '+x.message.slice(0,100));return null});if(!s)break;
  const cle=s.ph+(s.k||'');if(cle!==der){der=cle;vus[s.ph]=(vus[s.ph]||0)+1;console.log(((Date.now()-deb)/1000).toFixed(1).padStart(6),s.ph.padEnd(10),'journal',s.f.join('/'),s.pres?'présenté par '+(await e.evaluate(id=>__ecran.J.get(id)?.n,s.pres)):'',s.sc.join(' · '));
    if(s.ph==='redac'){await dort(3500);await photo(e,'redaction');const ip=await idx(s.pres);if(ip>=0)await photo(T[ip],'tel-presentateur');const ir=T.findIndex((p,i)=>i!==ip);await dort(1500);await photo(T[ir],'tel-regie')}
    if(s.ph==='generique'){await dort(2500);await photo(e,'generique')}
    if(s.ph==='vote'){await dort(900);await photo(e,'vote');await photo(T[1],'tel-vote')}
    if(s.ph==='bilan'){await dort(1200);await photo(e,'bilan');await photo(T[0],'tel-bilan')}
    if(s.ph==='fin'){await dort(1500);await photo(e,'fin');await photo(T[NT-1],'tel-fin');if(CAP){await e.evaluate(()=>__ecran.avanceHorloge(30));await dort(700);await photo(e,'fin-prix')}}}
  if(s.ph==='antenne'){if(s.k!==derK){derK=s.k;journaux.push(s)}else journaux[journaux.length-1]=s;
    if(s.pos!==derPos){derPos=s.pos;if(CAP&&s.dx&&!s.dx[3]&&vus.antenne===1&&!E.RUB&&(s.pos===s.dx[1]-1||s.pos===s.dx[1])){await dort(900);const id=await idx(s.dx[4]),ip=await idx(s.pres);if(s.pos===s.dx[1]-1){if(id>=0)await photo(T[id],'tel-reporter-avant')}else{await photo(e,'duplex');if(id>=0)await photo(T[id],'tel-reporter');if(ip>=0)await photo(T[ip],'tel-presentateur-duplex')}}if(CAP&&E.RUB&&s.g[s.pos]&&s.g[s.pos]!=='duplex'){await dort(+(E.PHOTO||1250));const n=s.suj.filter(x=>x!=='·')[0]+'-'+s.pos+'-'+s.g[s.pos];await photo(e,n);for(let i=0;i<T.length;i++){const v=await T[i].evaluate(()=>__manette.page).catch(()=>'');if(v!=='regie')await photo(T[i],n+'-tel'+i)}}
    else if(CAP&&[3,6,9].includes(s.pos)&&vus.antenne===1){await dort(+(E.PHOTO||1250));await photo(e,'antenne-'+s.pos);const ip=await idx(s.pres);if(s.pos===3&&ip>=0){await photo(T[ip],'tel-prompteur');await photo(T[T.findIndex((p,i)=>i!==ip)],'tel-regie-direct')}}}
    if(E.ARRIVE&&!arrive&&s.pos>=4){arrive=true;await telephone(NT);console.log('       un retardataire arrive')}
    if(E.DEPART==='2'&&!parti&&s.dx&&!s.dx[3]&&s.pos===s.dx[1]){parti=true;const i=await idx(s.dx[4]);if(i>=0){await T[i].close();console.log('       le reporter (téléphone',i+') s\'en va en plein duplex')}}
    if(E.DEPART==='3'&&!parti&&/passant|plaid|reponse|match/.test(s.g[s.pos])&&s.q[s.pos]!==s.pres){parti=true;const i=await idx(s.q[s.pos]);if(i>=0){await T[i].close();console.log('       l\'invité en scène (téléphone',i+',',s.g[s.pos]+') s\'en va')}}
    if(E.DEPART==='1'&&!parti&&s.pos>=6){parti=true;const ip=await idx(s.pres),i=T.findIndex((p,j)=>j!==ip&&j>0);await T[i].close();console.log('       le téléphone',i,'s\'en va')}}
  if(s.ph==='fin'||(Date.now()-deb)/1000>MAX)break;await dort(250)}
async function idx(id){for(let i=0;i<T.length;i++){const m=await T[i].evaluate(()=>__manette.moi.id).catch(()=>null);if(m===id)return i}return-1}
const fin=await e.evaluate(()=>({ph:__ecran.ph,classe:__ecran.classe.map(p=>[p.n,p.pts,p.presente,p.rires,p.fait,p.voix]),gage:__ecran.gage,titres:__ecran.titres,f:__ecran.faits}));
if(fin.ph!=='fin')err.push('la partie n\'est pas allée au bout : '+fin.ph+' après '+MAX+' s');
/* chaque prompteur a-t-il montré exactement le texte figé par l'écran ? */
let lus=0;const tousLus={};for(const p of T){const L=await p.evaluate(()=>window.__lus).catch(()=>({}));Object.assign(tousLus,L)}
for(const j of journaux)j.pages.forEach((t,i)=>{const l=tousLus[j.k+'/'+i];if(l===undefined){if(j.g[i]!=='verdict'&&i<=j.pos&&i<j.nb)err.push('phrase '+i+' jamais vue au prompteur ('+j.k+')')}else{lus++;if(l!==t)err.push('prompteur ≠ écran, phrase '+i+' : « '+l+' » / « '+t+' »')}});
for(const j of journaux)for(const t of j.pages)if(t&&/[<>{}|]|(^|\s)de [aeiouéè]/.test(t))err.push('texte douteux : '+t);
const faits={};for(const p of T){const f=await p.evaluate(()=>window.__faits).catch(()=>({}));for(const k in f)faits[k]=(faits[k]||0)+f[k]}
console.log('\nmenus',journaux.map(j=>j.suj.join(' ')).join(' | '),'\nduplex',JSON.stringify(journaux.map(j=>j.dx&&j.dx.slice(0,4))));
console.log('\nphases',JSON.stringify(vus),'\ngestes des robots',JSON.stringify(faits),'\nphrases comparées',lus,'\nclassement',JSON.stringify(fin.classe),'\ntitres',JSON.stringify(fin.titres),'\ngage',JSON.stringify(fin.gage));
if(journaux[0]){const j=journaux[0];console.log('\nLe premier journal :');j.pages.forEach(t=>t&&console.log('  ',t));console.log('  mots :',j.mots.map(m=>m[0]+'→'+(m[1]??'('+m[2]+')')).join(' ; '))}
if(E.PRINCIPAL!=='0'&&journaux.length<1)err.push('aucun journal');
if(faits.ecritEnDirect)err.push('un téléphone de la régie pouvait encore écrire pendant le direct');
console.log(err.length?'\nERREURS\n'+[...new Set(err)].join('\n'):'\nTout est passé sans erreur.');await b.close();process.exit(err.length?1:0);
