/* Une partie entière de « Ni oui ni non », avec de vraies pages téléphone jouées par des robots qui touchent les vrais boutons.
   Le micro est remplacé par une fausse voix : le robot sur le gril « répond » à chaque question par une note, différente à chaque question.
   Le banc contrôle que le rythme suit bien la voix, que la bande réécoutée après un buzz est le bon morceau (note et instant), et qu'aucune page ne plante.
   node tel.mjs   NT=téléphones  REG='{"niveau":2,"tours":1,"longueur":0}'  ECRAN=mur|sol  VW/VH taille de l'écran  CAP=dossier de captures  MAX=secondes
                  BUZZ=chance de buzzer par question (0 à 1)  MUET=n° du téléphone qui ne répond jamais  SANS_MICRO=n° du téléphone qui refuse le micro (ou « tous »)
                  SANS_DIRECT=1 pas de liaison directe (la bande passe chiffrée par le relais)  VRAI_MICRO=1 le faux micro de Chromium (bips) à la place de la fausse voix
                  PERTE=1 le relais perd un morceau de chaque bande au premier envoi  DIRECT_MORT=1 liaison directe ouverte qui ne porte pas la bande (2 : qui ne porte plus rien)
                  FAIBLE=0.05 micro peu sensible (voix et souffle 20 fois plus faibles)
                  DORT=1 le micro de l'invité s'endort en cours de passage (2 : et ne se réveille pas, il faut le rouvrir ; 3 : et un juré buzze pendant ce sommeil)
                  PASSE=n° du téléphone qui passe son tour  AVOUE=n° du téléphone qui avoue  DEPART=1 l'invité sur le gril s'en va  ARRIVE=1 un retardataire
   Site servi sur 8800 (python3 -m http.server 8800 à la racine du dépôt), relais aedes sur 8899 (broker.mjs, voir LISEZMOI.md). */
import {createRequire} from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');
const E=process.env,NT=+(E.NT||4),CAP=E.CAP||'',MAX=+(E.MAX||600),BUZZ=+(E.BUZZ??.1),num=k=>E[k]===undefined?-1:+E[k],MUET=num('MUET'),PASSE=num('PASSE'),AVOUE=num('AVOUE'),SM=E.SANS_MICRO,
  B=(E.SITE||'http://127.0.0.1:8800')+'/ouinon/',R='ws://127.0.0.1:8899',err=[],dort=t=>new Promise(r=>setTimeout(r,t));
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream']});
const c0=await b.newContext({viewport:{width:+(E.VW||1280),height:+(E.VH||720)},deviceScaleFactor:CAP?1.5:1}),e=await c0.newPage();
const suit=(p,n)=>{p.on('pageerror',x=>err.push(n+' '+x.message+' '+(x.stack||'').split('\n').slice(1,3).join(' | ')));p.on('console',m=>{if(m.type()==='error'&&!/favicon|404|ERR_/.test(m.text()))err.push(n+' console '+m.text().slice(0,200))})};suit(e,'écran');
const sansDirect=()=>{try{delete window.RTCPeerConnection;window.RTCPeerConnection=undefined}catch(x){}};
/* le relais perd le deuxième morceau de chaque bande, la première fois qu'il passe (un message MQTT = une trame du WebSocket) */
const perte=()=>{const vus=new Set(),env=WebSocket.prototype.send,dec=new TextDecoder();window.__perdus=0;
  WebSocket.prototype.send=function(d){try{const o=d instanceof ArrayBuffer?new Uint8Array(d):ArrayBuffer.isView(d)?new Uint8Array(d.buffer,d.byteOffset,d.byteLength):null;
      if(o&&o.length>200&&(o[0]>>4)===3){const m=dec.decode(o.subarray(0,160)).match(/"v":\["([^"]+)",1,(\d+),/);if(m&&+m[2]>1&&!vus.has(m[1])){vus.add(m[1]);window.__perdus++;return}}}catch(x){}return env.call(this,d)}};
/* la liaison directe s'ouvre mais ne porte pas le son (1), ou plus rien du tout (2) */
const directMort=k=>{const env=RTCDataChannel.prototype.send;window.__avales=0;RTCDataChannel.prototype.send=function(d){if(k>=2||typeof d!=='string'){window.__avales++;return}return env.call(this,d)}};
await e.addInitScript(r=>{try{localStorage.setItem('on_reg',r);localStorage.removeItem('on_vus')}catch(x){}},E.REG||'{"longueur":0}');if(E.SANS_DIRECT)await e.addInitScript(sansDirect);
await e.goto(`${B}?relais=${R}&ecran=${E.ECRAN||'mur'}`);await e.waitForFunction(()=>window.__ecran,null,{timeout:15000});await dort(1200);const code=await e.evaluate(()=>__ecran.code);
const NOMS=['Léa','Marco','Inès','Papi Jo','Sarah','Tom','Zoé','Karim','Lucie','Hugo','Mamie','Bruno','Retard'],T=[];
async function telephone(i){const c=await b.newContext({viewport:{width:390,height:i%3===2?640:800},isMobile:true,hasTouch:true,deviceScaleFactor:CAP?2:1,permissions:['microphone']}),p=await c.newPage();suit(p,'tel'+i);
  await p.addInitScript(([n,i,refus,vrai,faible])=>{try{localStorage.setItem('cn_nom',n);localStorage.setItem('cn_coul',i%2?3:i)}catch(x){}
    /* la fausse voix : une note sur un fond de souffle, que le robot allume et éteint */
    window.__dits=[];const md=navigator.mediaDevices;if(!md)return;
    if(refus)md.getUserMedia=async()=>{throw new DOMException('refus','NotAllowedError')};
    else if(!vrai)md.getUserMedia=async()=>{const ctx=new AudioContext(),osc=ctx.createOscillator(),g=ctx.createGain(),dest=ctx.createMediaStreamDestination();g.gain.value=0;osc.connect(g).connect(dest);osc.start();
      const nb=ctx.createBuffer(1,ctx.sampleRate,ctx.sampleRate),d=nb.getChannelData(0);for(let k=0;k<d.length;k++)d[k]=(Math.random()*2-1)*.003*faible;const s=ctx.createBufferSource();s.buffer=nb;s.loop=true;s.connect(dest);s.start();
      window.__voix={ctx,osc,g};return dest.stream};
    window.__parle=(f,d)=>{const v=window.__voix;window.__dits.push([performance.timeOrigin+performance.now(),f,d]);if(!v)return;const t=v.ctx.currentTime;v.osc.frequency.setValueAtTime(f,t);v.g.gain.setValueAtTime(.3*faible,t);v.g.gain.setValueAtTime(0,t+d)}},[NOMS[i],i,SM==='tous'||+SM===i&&SM!==undefined&&SM!=='',!!E.VRAI_MICRO,+(E.FAIBLE||1)]);
  if(E.SANS_DIRECT)await p.addInitScript(sansDirect);if(E.PERTE)await p.addInitScript(perte);if(E.DIRECT_MORT)await p.addInitScript(directMort,+E.DIRECT_MORT);
  await p.goto(`${B}m.html?relais=${R}&ecran=${E.ECRAN||'mur'}#${code}-0`);T[i]=p;await p.waitForFunction(()=>window.__manette);await p.click('#go');
  /* le robot vit dans la page du téléphone */
  await p.evaluate(([i,BUZZ,MUET,PASSE,AVOUE])=>{const $=x=>document.getElementById(x),vis=x=>x&&!x.hidden&&!x.disabled&&x.offsetParent!==null,M=window.__manette;let der='',t0=0,fait={};window.__faits={};const note=k=>window.__faits[k]=(window.__faits[k]||0)+1;
    setInterval(()=>{const m=M.S;if(!m)return;const k=m.cle,t=performance.now();if(k!==der){der=k;t0=t;fait={r:Math.random(),d:Math.random()}}const d=t-t0,on=M.page;
      if(on==='attente'){if(i===0&&m.ph==='attente'&&!m.cd&&window.__lance&&!fait.go){fait.go=1;$('commence').click();note('go')}}
      else if(on==='gril'){
        if(m.ph==='appel'){if(i===PASSE){if(!fait.p&&d>1500&&vis($('passe'))){fait.p=1;$('passe').click();note('passe')}}else if(!fait.p&&d>900+fait.d*900&&vis($('pret'))){fait.p=1;$('pret').click();note('prêt')}}
        else if(m.ph==='serment'){if(!fait.j&&d>900&&M.MIC.ok&&i!==MUET){fait.j=1;window.__parle(300,.8);note('juré')}}
        else if(m.ph==='question'&&/attend$/.test(m.cle.split('|')[2])){
          if(i===AVOUE&&m.iq[0]===3&&!fait.a&&d>1200&&vis($('avoue'))){fait.a=1;$('avoue').click();note('avoue')}
          else if(!fait.q&&d>700+fait.d*900&&i!==MUET){fait.q=1;window.__parle(400+50*m.iq[0],.45+fait.r*.5);note('réponse')}}}
      else if(on==='jury'){
        if(m.ph==='question'&&/attend$/.test(m.cle.split('|')[2])){if(fait.r<BUZZ&&!fait.b&&d>1500+fait.d*1500&&vis($('buzz'))){fait.b=1;$('buzz').click();note('buzz')}}
        else if(m.ph==='buzz'){if(!fait.b&&fait.r<.3&&d>500&&vis($('buzz'))){fait.b=1;$('buzz').click();note('moi aussi')}}
        else if(m.ph==='vote'){if(!fait.re&&fait.r>.8&&d>600&&vis($('v_re'))){fait.re=1;$('v_re').click();note('réécoute')}
          if(!fait.v&&d>900+fait.d*2500&&vis($('v_c'))){fait.v=1;(Math.random()<.6?$('v_c'):$('v_n')).click();note('vote')}}}},120)},[i,BUZZ,MUET,PASSE,AVOUE])}
await Promise.all([...Array(NT)].map((_,i)=>telephone(i)));
await e.waitForFunction(n=>__ecran.J.size===n,NT,{timeout:20000}).catch(()=>err.push('tous les téléphones ne sont pas entrés'));
let ncap=0;const photo=async(p,n)=>{if(CAP)await p.screenshot({path:`${CAP}/${String(++ncap).padStart(2,'0')}-${n}.${p===e?'jpg':'png'}`,...(p===e?{quality:88,type:'jpeg'}:{})}).catch(()=>{})};
const idx=async id=>{for(let i=0;i<T.length;i++){const m=await T[i].evaluate(()=>__manette.moi.id).catch(()=>null);if(m===id)return i}return-1};
await dort(1500);await photo(e,'attente');await photo(T[0],'tel-attente');await T[0].evaluate(()=>window.__lance=1);
const deb=Date.now(),vus={},subs={},cas=[],tours=[];let der='',derQ='',tQ=0,arrive=false,parti=false,pris={},derCas='',vuCas='',tCas=0,endormi=false,tDort=0;
const lis=()=>e.evaluate(()=>{const X=__ecran,U=X.TOUR,C=X.CAS;return{ph:X.ph,e:X.e,n:X.J.size,now:X.now,org:performance.timeOrigin,saut:X.saut,
  tour:U&&{k:U.k,acc:U.acc,nom:X.J.get(U.acc)?.n,iq:U.iq,no:U.no,nq:U.nq,sub:U.sub,mic:U.mic,tenu:U.tenu,lents:U.lents,pts:U.pts,fin:U.fin,dem:U.dem,q:U.Q[U.iq]&&(U.Q[U.iq].t||U.Q[U.iq].ann),mots:[...U.mots,...U.maudits],direct:!!X.J.get(U.acc)?.direct,cle:!!X.J.get(U.acc)?.cle},
  cas:C&&{k:C.k,par:C.par&&X.J.get(C.par)?.n,aveu:C.aveu,clip:C.clip?C.clip.x.length/C.clip.fe:0,verdict:C.verdict,votes:[...C.votes.values()].join('')},sc:[...X.J.values()].map(p=>p.n+' '+p.pts)}}).catch(x=>{err.push('écran '+x.message.slice(0,100));return null});
/* la bande reçue : où finit la dernière note, et quelle note est-ce ? */
const analyse=()=>e.evaluate(()=>{const C=__ecran.CAS;if(!C||!C.clip)return null;const x=C.clip.x,fe=C.clip.fe,n=x.length,w=fe/100|0,En=[];for(let i=0;i+w<=n;i+=w){let q=0;for(let j=0;j<w;j++)q+=x[i+j]*x[i+j];En.push(Math.sqrt(q/w))}
  const max=Math.max(...En),s=max*.3;let fin=-1;for(let i=En.length-1;i>=0;i--)if(En[i]>s){fin=i;break}let d=fin;while(d>0&&En[d-1]>s)d--;let z=0,bas=true;const a=d*w,b=(fin+1)*w,h=max*.4;for(let i=a;i<b;i++){if(bas&&x[i]>h){z++;bas=false}else if(!bas&&x[i]<-h)bas=true}
  return{d:n/fe,max,deb:d*w/fe,fin:(fin+1)*w/fe,f:Math.round(z/((b-a)/fe))}});
for(;;){const s=await lis();if(!s)break;const t=((Date.now()-deb)/1000).toFixed(1).padStart(6);
  const cle=s.ph+(s.tour?s.tour.k:'')+(s.cas?s.cas.k:'');
  if(cle!==der){der=cle;vus[s.ph]=(vus[s.ph]||0)+1;console.log(t,s.ph.padEnd(9),s.tour?(s.tour.nom||'?')+(s.tour.mic?' (micro'+(s.tour.direct?', direct':s.tour.cle?', relais chiffré':', sans clé')+')':''):'',s.cas?'· buzz de '+(s.cas.par||'(aveu)')+(s.cas.clip?' · bande '+s.cas.clip.toFixed(1)+' s':'')+(s.cas.verdict!=null?' · '+(s.cas.verdict?'COUPABLE':'NON COUPABLE')+' ['+s.cas.votes+']':''):'',s.ph==='bilan'&&s.tour?'· '+s.tour.fin+', '+s.tour.tenu+' tenues, '+s.tour.lents+' trop lent, '+s.tour.pts+' pts':'',s.ph==='manche'||s.ph==='fin'?s.sc.join(' · '):'');
    const ig=s.tour?await idx(s.tour.acc):-1,ij=T.findIndex((p,i)=>i!==ig&&p&&!p.isClosed());
    if(!pris[s.ph]||(s.ph==='verdict'&&!pris['v'+s.cas.verdict])){pris[s.ph]=1;if(s.cas&&s.ph==='verdict')pris['v'+s.cas.verdict]=1;const nomv=s.ph==='verdict'?(s.cas.verdict?'verdict-coupable':'verdict-non-coupable'):s.ph;
      if(CAP&&s.ph!=='attente'){if(s.ph==='appel'&&ig>=0){await dort(350);await photo(T[ig],'tel-gril-avant')}await dort(s.ph==='buzz'?700:s.ph==='question'?10:s.ph==='appel'?600:1300);await photo(e,nomv);if(ig>=0)await photo(T[ig],'tel-gril-'+nomv);if(ij>=0)await photo(T[ij],'tel-jury-'+nomv)}}
    if(s.ph==='bilan'&&s.tour)tours.push(s.tour)}
  if(s.ph==='question'&&s.tour){const q=s.tour.k+s.tour.iq+s.tour.sub;if(q!==derQ){derQ=q;subs[s.tour.sub]=(subs[s.tour.sub]||0)+1;
      if(CAP&&s.tour.sub==='attend'&&[2,5].includes(s.tour.no)&&!pris['q'+s.tour.no]){pris['q'+s.tour.no]=1;await dort(1500);await photo(e,'question-'+s.tour.no);const ig=await idx(s.tour.acc);if(ig>=0)await photo(T[ig],'tel-gril-question');const ij=T.findIndex((p,i)=>i!==ig);if(ij>=0)await photo(T[ij],'tel-jury-question')}
      if(CAP&&['lent','annonce','sursis'].includes(s.tour.sub)&&!pris[s.tour.sub]){pris[s.tour.sub]=1;await dort(s.tour.sub==='sursis'?1100:400);await photo(e,s.tour.sub)}
      if(E.DEPART&&!parti&&s.tour.no>=4){parti=true;const i=await idx(s.tour.acc);await T[i].close();console.log('       l\'invité sur le gril s\'en va (téléphone '+i+')')}
      if(E.DORT&&!endormi&&s.tour.mic&&s.tour.no>=3){endormi=true;tDort=Date.now();const i=await idx(s.tour.acc),t0=Date.now();if(i>=0){await T[i].evaluate(k=>{const M=__manette.MIC;if(k>=2)M.ctx.resume=()=>Promise.resolve();M.ctx.suspend()},+E.DORT);console.log('       le micro du téléphone '+i+' s\'endort');
        /* DORT=3 : un juré buzze pendant le sommeil du micro ; l'écran ne doit pas attendre une bande qui ne viendra pas */
        if(+E.DORT>=3)setTimeout(()=>{const j=T.findIndex((p,k)=>k!==i&&p&&!p.isClosed());if(j>=0)T[j].click('#buzz').catch(()=>{})},1500);
        T[i].waitForFunction(()=>{const M=__manette.MIC;return M.ok&&M.ctx&&M.ctx.state==='running'&&performance.now()/1000-M.tBloc<.5},null,{timeout:15000}).then(()=>console.log('       micro reparti en '+((Date.now()-t0)/1000).toFixed(1)+' s')).catch(()=>err.push('le micro endormi n\'est pas reparti'))}}
      if(E.ARRIVE&&!arrive&&s.tour.no>=3){arrive=true;await telephone(NT);console.log('       un retardataire arrive')}}}
  /* un buzz : la bande arrive-t-elle, et est-ce le bon morceau ? */
  if(s.cas&&s.cas.k!==vuCas){vuCas=s.cas.k;tCas=Date.now()}
  if(s.cas&&s.cas.k!==derCas&&(s.cas.clip||s.ph==='vote'||s.ph==='verdict')){derCas=s.cas.k;const c={k:s.cas.k,mic:s.tour.mic,no:s.tour.no,aveu:s.cas.aveu,recu:!!s.cas.clip,attente:(Date.now()-tCas)/1000,dort:tDort>0&&tCas-tDort<7000&&tCas-tDort>-500};
    if(s.cas.clip&&s.tour.dem&&!E.VRAI_MICRO){const a=await analyse(),ig=await idx(s.tour.acc),dits=ig>=0?await T[ig].evaluate(()=>window.__dits):[];c.a=a;
      /* fin de la dernière note d'après la bande, en heure du monde, à comparer à ce que le robot a vraiment fait */
      if(a){const finBande=s.org+(s.tour.dem.b-s.saut-(a.d-a.fin))*1000,L=dits.filter(d=>d[0]<s.org+(s.tour.dem.b-s.saut)*1000-80),d=L[L.length-1];
        if(d){c.note=d[1];c.ecart=Math.round(finBande-(d[0]+d[2]*1000));c.ok=Math.abs(a.f-d[1])<25}}}
    {const ig=await idx(s.tour.acc);if(ig>=0&&!T[ig].isClosed())c.env=await T[ig].evaluate(()=>({n:__manette.ENVOI.essais,direct:__manette.direct,perdus:window.__perdus||0,avales:window.__avales||0})).catch(()=>null)}
    cas.push(c);console.log('       bande :',c.recu?(c.a?c.a.d.toFixed(2)+' s, dernière note '+c.a.f+' Hz'+(c.note?' (attendue '+c.note+' Hz, écart '+c.ecart+' ms)':'')+', niveau max '+c.a.max.toFixed(2):'reçue'):c.mic?(c.dort?'pas de bande (micro endormi au moment du buzz)':'PAS REÇUE'):'pas de micro',c.env?'· '+c.env.n+' envoi(s)'+(c.env.direct?', liaison directe ouverte':', par le relais')+(c.env.perdus?', '+c.env.perdus+' morceau(x) perdu(s)':'')+(c.env.avales?', '+c.env.avales+' message(s) avalé(s)':''):'','· '+c.attente.toFixed(1)+' s après le buzz')}
  if(s.ph==='fin'){if(CAP){await dort(1500);await photo(e,'fin');await photo(T[T.findIndex(p=>p&&!p.isClosed())],'tel-fin');await e.waitForFunction(()=>{const b=__ecran.betisier;return!b||!__ecran.CLIPS.length||(b.i>=0&&__ecran.now-b.tJoue>1.2&&__ecran.now-b.tJoue<b.d)},null,{timeout:15000}).catch(()=>{});await photo(e,'fin-betisier')}break}
  if((Date.now()-deb)/1000>MAX)break;await dort(120)}
const fin=await e.evaluate(()=>({ph:__ecran.ph,classe:__ecran.classe.map(p=>[p.n,p.pts,p.tenu]),gage:__ecran.gage,titres:__ecran.titres.map(t=>t[0]+' : '+t[3]),clips:__ecran.CLIPS.length}));
if(fin.ph!=='fin')err.push('la partie n\'est pas allée au bout : '+fin.ph+' après '+MAX+' s');
const faits={};for(const p of T){if(!p||p.isClosed())continue;const f=await p.evaluate(()=>window.__faits).catch(()=>({}));for(const k in f)faits[k]=(faits[k]||0)+f[k]}
console.log('\nphases',JSON.stringify(vus),'\nquestions',JSON.stringify(subs),'\ngestes des robots',JSON.stringify(faits),'\nclassement',JSON.stringify(fin.classe),'\ntitres',JSON.stringify(fin.titres),'\ngage',JSON.stringify(fin.gage),'\naveux gardés pour le bêtisier',fin.clips);
/* contrôles */
for(const c of cas){if(c.dort)continue;/* buzz pendant le sommeil du micro : pas de bande, c'est attendu */if(c.mic&&!c.recu)err.push('bande non reçue après un buzz (question '+c.no+')');if(c.recu&&c.note&&!c.ok)err.push('bande : note '+c.a.f+' Hz au lieu de '+c.note+' Hz');/* au-delà de 6 téléphones, les pages se disputent le processeur du banc et le son saute : on tolère davantage */if(c.recu&&c.ecart!==undefined&&Math.abs(c.ecart)>(T.length>6?800:250))err.push('bande décalée de '+c.ecart+' ms')}
const E2=cas.filter(c=>c.ecart!==undefined).map(c=>c.ecart);if(E2.length)console.log('écart bande / voix : moyenne',Math.round(E2.reduce((a,b)=>a+b,0)/E2.length),'ms, de',Math.min(...E2),'à',Math.max(...E2),'ms sur',E2.length,'bandes');
if(!E.VRAI_MICRO&&SM===undefined&&MUET<0)for(const u of tours)if(u.mic&&u.lents>(E.DORT?2:0)/* micro endormi : la réponse donnée pendant le sommeil n'est pas entendue */)err.push(u.nom+' : '+u.lents+' « trop lent » alors que le robot a répondu à tout');
if(MUET>=0){const u=tours.find(u=>u.nom===NOMS[MUET]);if(u&&u.mic&&u.tenu)err.push('le muet a tenu '+u.tenu+' questions')}
console.log(err.length?'\nERREURS\n'+err.join('\n'):'\nAucune erreur.');await b.close();process.exit(err.length?1:0);
