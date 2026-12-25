/* Une partie entière du sondage en or massif, avec de vraies pages téléphone jouées par des robots qui touchent les vrais boutons.
   node tel.mjs   (NT=téléphones  DUREE, THEME, RYTHME=0|1|2 réglés depuis le téléphone 0  SOLO=1 tout le monde chez les Rubis, la régie joue les Saphirs
                   VITE=1 les étapes où personne n'a rien à faire sont écourtées  LENT=n° d'un téléphone qui ne valide jamais  MUET=n° d'un téléphone qui ne propose jamais
                   ARRIVE=1 un retardataire  DEPART=1 un invité s'en va en pleine manche  REJOUE=1 on relance depuis un téléphone à la fin
                   ECRAN=mur|sol  VW/VH taille de l'écran  CAP=dossier de captures  HD=1 captures en pleine définition  MAX=secondes)
   Site servi sur 8800 (python3 -m http.server 8800 à la racine du dépôt), relais aedes sur 8899 (voir LISEZMOI.md).
   Sort en erreur si une page plante, si la partie ne va pas au bout, si un téléphone ne montre pas la bonne page, ou si les comptes ne tombent pas juste. */
import {createRequire} from'module';const require=createRequire(import.meta.url);const{chromium}=require('playwright');
const{SONDAGES,ECLAIRS}=require('../questions.js');
const E=process.env,NT=+(E.NT||4),CAP=E.CAP||'',HD=!!E.HD,MAX=+(E.MAX||600),VITE=!!E.VITE,B='http://127.0.0.1:8800/sondage/',R='ws://127.0.0.1:8899',err=[],dort=t=>new Promise(r=>setTimeout(r,t));
const num=k=>E[k]===undefined?-1:+E[k],LENT=num('LENT'),MUET=num('MUET');
const b=await chromium.launch({args:['--autoplay-policy=no-user-gesture-required','--use-gl=swiftshader','--enable-unsafe-swiftshader']});
const c0=await b.newContext({viewport:{width:+(E.VW||1280),height:+(E.VH||720)},deviceScaleFactor:HD?2:1}),e=await c0.newPage();
const suit=(p,n)=>{p.on('pageerror',x=>err.push(n+' '+x.message+' '+(x.stack||'').split('\n')[1]));p.on('console',m=>{if(m.type()==='error'&&!/favicon|404|ERR_/.test(m.text()))err.push(n+' console '+m.text().slice(0,300))})};suit(e,'écran');
await e.addInitScript(hd=>{if(!hd)window.__banc=1;try{for(const k of['sg_vus','sg_vus_e','sg_duree','sg_theme','sg_rythme'])localStorage.removeItem(k)}catch(x){}},HD);
await e.goto(`${B}?relais=${R}&ecran=${E.ECRAN||'mur'}`);await e.waitForFunction(()=>window.__ecran&&__ecran.S.n>0,null,{timeout:30000});await dort(1200);const code=await e.evaluate(()=>__ecran.code);
const NOMS=['Léa','Marco','Inès','Papi Jo','Sarah','Tom','Zoé','Karim','Lucie','Hugo','Mamie','Jean-Baptiste','Retard'],T=[];
async function telephone(i){const c=await b.newContext({viewport:{width:390,height:i%3===2?640:800},isMobile:true,hasTouch:true,deviceScaleFactor:CAP?2:1}),p=await c.newPage();suit(p,'tel'+i);
  await p.addInitScript(([n,i])=>{try{localStorage.setItem('cn_nom',n);localStorage.setItem('cn_coul',i%2?3:i)}catch(x){}},[NOMS[i],i]);await p.goto(`${B}m.html?relais=${R}&ecran=${E.ECRAN||'mur'}#${code}-0`);T[i]=p;await p.waitForFunction(()=>window.__manette);await p.click('#go');
  /* le robot vit dans la page du téléphone */
  await p.evaluate(([i,SQ,EQ_,o])=>{const $=x=>document.getElementById(x),M=window.__manette;let der='',t0=0,fait={};window.__faits={};window.__vu={};const note=k=>window.__faits[k]=(window.__faits[k]||0)+1;
    const FOU=['Mon beau-frère','La raclette','Un lama','Rien du tout','Le voisin du 3e','Ma dignité','Des paillettes','<b>gras</b>','Zzz','Les impôts'];
    const tape=(inp,v)=>{inp.value=v;inp.dispatchEvent(new Event('input'))},un=L=>L[Math.random()*L.length|0];
    /* des réponses plausibles : les plus courantes sortent plus souvent, dites tantôt comme le libellé, tantôt autrement */
    const choisit=(Q,n)=>{const R=Q.r.slice(),out=[];while(out.length<n&&R.length){const r=R.splice(Math.min(R.length-1,Math.floor(Math.pow(Math.random(),1.7)*Math.min(R.length,7))),1)[0],[lab,s]=r.split('|'),S=s?s.split(','):[];out.push(Math.random()<.5||!S.length?lab:un(S))}return out};
    setInterval(()=>{const m=M.S;if(!m)return;const k=m.cle,t=performance.now();if(k!==der){der=k;t0=t;fait={}}const d=t-t0,on=M.page;window.__vu[m.ph]=on;
      if(on==='attente'&&m.ph==='attente'){const veut=o.solo?0:i%2;if(m.eq!==veut&&(!fait.eq||t-fait.eq>1500)){fait.eq=t;$('eq'+veut).click();note('équipe')}
        if(i===0){o.regl.forEach((v,r)=>{if(v>=0&&m.rg&&m.rg[r]!==v&&(!fait['r'+r]||t-fait['r'+r]>1500)){fait['r'+r]=t;$('reg').children[r].children[v].click();note('réglage')}});
          if(window.__lance&&!fait.go&&o.regl.every((v,r)=>v<0||m.rg[r]===v)){fait.go=1;window.__lance=0;$('commence').click();note('lance')}}}
      else if(on==='sondage'){const fq=m.n3===1,Q=(fq?EQ_:SQ).find(q=>q.q===m.q);if(!Q){window.__faits['question inconnue : '+m.q]=1;return}
        if(!fait.r&&d>500+i*90+Math.random()*900){fait.r=t;const R=choisit(Q,fq?1:1+(Math.random()*3|0));if(!fq&&Math.random()<.3)R[R.length-1]=un(FOU);R.forEach((v,j)=>tape($('r'+j),v));note(fq?'mot éclair':'réponse au sondage')}
        if(fait.r&&!fait.v&&i!==o.lent&&t-fait.r>500+Math.random()*900){fait.v=1;$('valide').click();note('valide')}}
      else if(on==='jeu'&&m.ph==='tour'&&m.role==='voix'&&i!==o.muet){const Q=SQ.find(q=>q.q===m.q);
        if(d>1300+Math.random()*1200&&(!fait.p||t-fait.p>2600)){fait.p=t;const P=[...document.querySelectorAll('#mes button')],r=Math.random();
          if(r<.3&&P.length){un(P).click();note('reprend une de ses réponses')}else if(r<.85&&Q)tape($('prop'),choisit(Q,1)[0]);else tape($('prop'),un(FOU));
          $('propose').click();note('propose')}}
      else if(on==='fin'){if(i===0&&window.__rejoue&&!fait.re&&d>1500){fait.re=1;$('rejoue').click();note('rejoue')}}},200)},[i,SONDAGES,ECLAIRS,{solo:!!E.SOLO,lent:LENT,muet:MUET,regl:[num('DUREE'),num('THEME'),num('RYTHME')]}])}
await Promise.all([...Array(NT)].map((_,i)=>telephone(i)));
await e.waitForFunction(n=>__ecran.J.size===n,NT,{timeout:20000}).catch(()=>err.push('tous les téléphones ne sont pas entrés'));
let ncap=0;const photo=async(p,n)=>{if(CAP)await p.screenshot({path:`${CAP}/${String(++ncap).padStart(2,'0')}-${n}.${p===e?'jpg':'png'}`,...(p===e?{quality:88,type:'jpeg'}:{})}).catch(()=>{})};
const etat=()=>e.evaluate(()=>{const X=__ecran,P=X.P,S=X.S,L=[...X.J.values()];return{ph:S.ph,cle:S.cle,r:X.reste,m:P.m,nm:P.plan.length,sc:P.sc.slice(),gain:P.gain.slice(),pl:P.pl.slice(),main:P.main,pg:!!P.piege,mu:P.mult,nb:P.nb,nv:P.nbVrais,q:P.Q&&P.Q.q,ei:P.ei,
    voix:S.d.voix?S.d.voix.id:null,T:P.T.map(x=>[x.b.lab,x.b.qui.length,x.rev?1:0,x.par,x.piege?1:0]),prop:P.prop&&{txt:P.prop.txt,L:P.prop.L,pts:P.prop.pts,motif:P.prop.motif,eq:P.prop.eq,perdu:P.prop.perdu},perles:P.perles,fin:P.fin,
    J:L.map(p=>({id:p.id,n:p.n,eq:p.eq,abs:p.abs,fini:p.fini,st:p.st})),ecl:S.ph==='f_reveal'?{tops:S.d.tops,gain:S.d.gain,pts:S.d.pts,B:S.d.B.map(b=>[b.lab,b.qui.length])}:null}}).catch(x=>{err.push('écran '+x.message.slice(0,120));return null});
const PAGE={attente:'attente',sondage:'sondage',f_question:'sondage',tour:'jeu',suspense:'jeu',bon:'jeu',toc:'jeu',piege:'jeu',fin:'fin'},PASSIF={generique:.6,annonce:.9,bon:.9,toc:.9,piege:.9,perles:.9,scores:.9,f_annonce:.9,f_reveal:1.2};
await dort(1800);{const s=await etat();if(!E.SOLO&&NT>1){const a=s.J.filter(p=>p.eq===0).length;if(Math.abs(2*a-NT)>1)err.push('équipes déséquilibrées : '+a+' Rubis sur '+NT)}}
await photo(e,'attente');await photo(T[0],'tel-attente');await T[0].evaluate(()=>window.__lance=1);
const deb=Date.now(),vus={},journal=[];let der='',arrive=false,parti=false,scAvant=[0,0],manches=[],total=[0,0],rejoue=0,nbTel=NT;
const idx=async id=>{for(let i=0;i<T.length;i++){if(!T[i]||T[i].isClosed())continue;const m=await T[i].evaluate(()=>__manette.moi.id).catch(()=>null);if(m===id)return i}return-1};
const vivants=()=>T.filter(p=>p&&!p.isClosed());
for(;;){const s=await etat();if(!s)break;
  if(s.cle!==der){der=s.cle;vus[s.ph]=(vus[s.ph]||0)+1;const n1=vus[s.ph]===1,tps=((Date.now()-deb)/1000).toFixed(1).padStart(6);
    let ligne=s.ph;
    if(s.ph==='annonce')ligne+=`  manche ${s.m+1}/${s.nm}${s.pg?' PIÉGÉE':''} ×${s.mu} : ${s.q}`;
    if(s.ph==='depouille')ligne+=`  ${s.nb} sondés dont ${s.nv} invités ; tableau : `+s.T.map(x=>x[0]+' '+x[1]).join(' · ');
    if(s.ph==='tour')ligne+=`  ${['Rubis','Saphir'][s.main]} (${s.voix?s.J.find(p=>p.id===s.voix)?.n:'la régie'})  plombs ${s.pl.join('/')}`;
    if(['bon','toc','piege'].includes(s.ph))ligne+=`  « ${s.prop.txt} » ${s.ph==='bon'?'+'+s.prop.pts:s.ph==='toc'?s.prop.motif:'perd '+s.prop.perdu}  → ${s.sc.join(' à ')}`;
    if(s.ph==='perles')ligne+='  '+s.perles.map(x=>x.n+' : '+x.lab).join(' · ');
    if(s.ph==='f_reveal')ligne+=`  ${s.q||''} ${JSON.stringify(s.ecl.B)} majorité ${JSON.stringify(s.ecl.tops)} gains ${s.ecl.gain.join('/')}  → ${s.sc.join(' à ')}`;
    if(s.ph==='fin')ligne+='  '+JSON.stringify(s.fin);
    console.log(tps,ligne);
    /* les comptes */
    if(s.ph==='depouille'){scAvant=s.sc.slice();if(s.T.length<4||s.T.length>6)err.push('tableau de '+s.T.length+' lignes');if(s.nb<Math.min(6,Math.max(6,s.nv)))err.push('moins de six sondés : '+s.nb);for(let i=1;i<s.T.length;i++)if(s.T[i][1]>s.T[i-1][1])err.push('tableau mal trié')}
    if(s.ph==='scores'){for(const q of[0,1]){if(s.sc[q]!==scAvant[q]+s.gain[q])err.push(`manche ${s.m+1} : score ${s.sc[q]} ≠ ${scAvant[q]} + ${s.gain[q]}`);const pris=s.T.filter(x=>x[3]===q&&!x[4]).reduce((a,x)=>a+x[1]*s.mu,0);if(pris!==s.gain[q]&&!(s.pg&&s.T[0][4]&&s.T[0][2]))err.push(`manche ${s.m+1} : gain ${s.gain[q]} ≠ lingots retournés ${pris}`)}
      if(s.T.some(x=>!x[2]))err.push('une réponse est restée cachée à la fin de la manche');manches.push(s.gain.join('/'))}
    if(s.ph==='f_reveal'){for(const q of[0,1])if(s.ecl.gain[q]<0||s.ecl.gain[q]>s.ecl.pts||s.ecl.pts<6)err.push('gain éclair hors bornes : '+s.ecl.gain[q]+' sur '+s.ecl.pts);if(s.ecl.tops.length&&s.ecl.B[0][1]<2)err.push('majorité à une seule voix')}
    /* chaque téléphone montre-t-il la bonne page ? */
    if(!['generique','depouille','devoile'].includes(s.ph)){await dort(700);const s2=await etat();if(s2&&s2.cle===s.cle){let nv=0;for(const[i,p]of T.entries()){if(!p||p.isClosed())continue;const m=await p.evaluate(()=>({pg:__manette.page,S:__manette.S,moi:__manette.moi.id,voix:!document.getElementById('j_voix').hidden&&document.getElementById('jeu').classList.contains('on'),deb:document.documentElement.scrollWidth>innerWidth+1})).catch(()=>null);if(!m||!m.S)continue;
          if(m.S.cle!==s.cle)continue;const veut=PAGE[s.ph]||'info';if(m.pg!==veut)err.push(`tel${i} montre « ${m.pg} » pendant ${s.ph} (attendu « ${veut} »)`);if(m.deb)err.push(`tel${i} déborde en largeur pendant ${s.ph}`);
          if(m.S.sc&&m.S.sc.join()!==s2.sc.join())err.push(`tel${i} : scores ${m.S.sc} ≠ écran ${s2.sc}`);
          if(s.ph==='tour'){if(m.voix){nv++;if(m.moi!==s.voix)err.push(`tel${i} a la main sans être la voix`);const j=s.J.find(p=>p.id===m.moi);if(j&&j.eq!==s.main)err.push(`tel${i} propose pour l'autre équipe`)}}}
        if(s.ph==='tour'&&(s.voix?1:0)!==nv)err.push(`${nv} téléphone(s) avec le champ « proposer » pour ${s.voix?'une voix':'la régie'}`)}}
    /* captures */
    if(CAP){const cap=async(n,delai,tels=[])=>{await dort(delai);await photo(e,n);for(const[i,nom]of tels)if(T[i]&&!T[i].isClosed())await photo(T[i],nom)};const iv=s.voix?await idx(s.voix):-1,autre=T.findIndex((p,i)=>p&&!p.isClosed()&&i!==iv&&s.J.find(j=>j.eq!==s.main)&&true),eqv=iv>=0?(iv+2<T.length?iv+2:iv-2):-1;
      if(s.ph==='generique'&&n1)await cap('generique',2200);
      if(s.ph==='annonce'&&(n1||s.pg&&!vus.capPg)){if(s.pg)vus.capPg=1;await cap(s.pg?'annonce-piege':'annonce',1500,n1?[[1,'tel-annonce']]:[])}
      if(s.ph==='sondage'&&n1){await cap('sondage',900,[[1,'tel-sondage']]);await cap('sondage-2',1800,[[0,'tel-sondage-note']])}
      if(s.ph==='depouille'&&n1)await cap('depouille',Math.max(500,s.r*1000-900));
      if(s.ph==='tour'&&(vus.tour===1||vus.tour===4)){const o=[];if(iv>=0)o.push([iv,'tel-voix']);if(eqv>=0&&eqv<T.length)o.push([eqv,'tel-equipe']);const ia=s.J.findIndex(j=>j.eq!==s.main);if(n1&&ia>=0){const k=await idx(s.J[ia].id);if(k>=0)o.push([k,'tel-autre'])}await cap('tour-'+vus.tour,1000,n1?o:[])}
      if(s.ph==='suspense'&&n1)await cap('suspense',1200);
      if(s.ph==='bon'&&vus.bon<=2)await cap('bon-'+vus.bon,1700,n1?[[0,'tel-bon']]:[]);
      if(s.ph==='toc'&&vus.toc<=2)await cap('toc-'+vus.toc,1100,n1?[[0,'tel-toc']]:[]);
      if(s.ph==='piege'&&n1)await cap('piege',1500,[[0,'tel-piege']]);
      if(s.ph==='devoile'&&n1)await cap('devoile',Math.max(500,s.r*1000-700));
      if(s.ph==='perles'&&n1)await cap('perles',Math.max(500,s.r*1000-900));
      if(s.ph==='scores'&&n1)await cap('scores',1500,[[0,'tel-scores']]);
      if(s.ph==='f_annonce')await cap('finale',1800);
      if(s.ph==='f_question'&&n1)await cap('eclair',1500,[[1,'tel-eclair']]);
      if(s.ph==='f_reveal'&&vus.f_reveal<=2)await cap('eclair-resultat-'+vus.f_reveal,2200,n1?[[1,'tel-eclair-resultat']]:[]);
      if(s.ph==='fin'){await cap('fin',5200,[[0,'tel-fin'],[1,'tel-fin-2']]);await e.evaluate(()=>__ecran.avanceHorloge(9));await cap('fin-gage',900)}}
    if(s.ph==='tour'&&E.ARRIVE&&!arrive&&vus.tour>=2){arrive=true;await telephone(NT);nbTel++;console.log('       un retardataire arrive')}
    if(s.ph==='tour'&&E.DEPART&&!parti&&vus.tour>=3){parti=true;const i=s.voix?await idx(s.voix):1;if(i>0){await T[i].close();console.log('       le téléphone',i,'(la voix) s\'en va')}}
    if(VITE&&PASSIF[s.ph]){await dort(PASSIF[s.ph]*1000);await e.evaluate(k=>{if(__ecran.S.cle===k)__ecran.saute()},s.cle)}
    if(s.ph==='fin'){if(E.REJOUE&&!rejoue){rejoue=1;await T[0].evaluate(()=>window.__rejoue=1);await dort(3500);const s3=await etat();if(s3.ph==='fin')err.push('« Rejouer » n\'a pas relancé la partie');else console.log('       « Rejouer » : nouvelle partie,',s3.ph,'scores',s3.sc.join(' à '));if(s3.sc.join()!=='0,0')err.push('scores pas remis à zéro');break}
      else{await e.evaluate(()=>__ecran.avanceHorloge(60));await dort(1500);const s3=await etat();if(s3.ph!=='attente')err.push('pas de retour à l\'accueil après la fin : '+s3.ph);await photo(e,'retour-accueil');break}}}
  if((Date.now()-deb)/1000>MAX){err.push('la partie n\'est pas allée au bout : '+s.ph+' après '+MAX+' s');break}await dort(200)}
const faits={};for(const p of vivants()){const f=await p.evaluate(()=>window.__faits).catch(()=>({}));for(const k in f)faits[k]=(faits[k]||0)+f[k]}
for(const k of['annonce','sondage','depouille','tour','suspense','f_annonce','f_question','f_reveal','fin'])if(!vus[k])err.push('étape jamais vue : '+k);
{const son=await e.evaluate(()=>SONS.charges()).catch(()=>[]);if(son.length!==18)err.push('sons chargés : '+son.length+' sur 18 ('+son.join(' ')+')')}
for(const k in faits)if(/inconnue/.test(k))err.push(k);
console.log('\nétapes',JSON.stringify(vus),'\ngestes des robots',JSON.stringify(faits),'\ngains par manche',manches.join('  '),'\ndurée',((Date.now()-deb)/1000).toFixed(0)+' s');
console.log(err.length?'\nERREURS\n'+[...new Set(err)].join('\n'):'\nRien à signaler.');await b.close();process.exit(err.length?1:0);
