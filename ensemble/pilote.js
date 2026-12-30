/* Le pilote automatique de la soirée, côté écrans (chargé par index.html après ensemble.js ; le programme se compose dans pilote-prog.js).

   L'hôte règle la soirée sur sa télécommande (pilote-tele.js) et envoie le programme à UN écran, le « chef » : de préférence celui du salon,
   qui reste allumé toute la soirée. Le chef tient l'horloge : il annonce chaque jeu, le fait lancer sur le bon écran, attend sa fin, recale
   la suite, ouvre les votes, prévient l'hôte quand le portable doit changer de prise. Le programme est rangé dans l'appareil
   (localStorage geogame_pilote) : une page rechargée reprend où elle en était.

   CE QUE CHAQUE ÉCRAN SAIT FAIRE (ordres de la régie, regie.js) :
     {c:'pvue',L:[…]}   ce qu'il affiche par-dessus tout : annonce d'un jeu, vote en cours, mot à l'hôte. Le chef redit la liste toutes les
                        dix secondes ; un écran qui n'entend plus rien l'efface au bout de quarante.
     {c:'pjeu',id,h,e,d,f,att}   ouvrir le jeu h et le mener seul jusqu'au bout : appuyer sur « Lancer la partie », attendre les téléphones,
                        reconnaître la fin, refermer et revenir aux applis. f : 'auto' (la partie a une fin), 'duree' (on arrête au bout de d
                        secondes, après un bandeau « Dernière minute »), 'jusqua' (on arrête dans `reste` secondes : le compte à rebours de minuit).
     {c:'posc',id}      montrer les Oscars et lancer la cérémonie      {c:'pfin',id}  finir maintenant      {c:'pplus',id,s}  prolonger
   L'écran dit où il en est dans son état : pj:{id,ph,n} avec ph = ouvre, fiche, hall (on attend les joueurs), jeu, fin, puis fini ou echec.

   COMMENT UN JEU EST MENÉ SANS PERSONNE AU PC. Rien n'est demandé aux jeux : le pilote lit ce qu'ils déclarent déjà.
     - une fiche avec un bouton #go ou #play « Lancer la partie » (jeux au sol) : il clique dès que le bouton est prêt ;
     - GEOGAME.sal (jeux à téléphones qui passent par GEOGAME.salon) : la phase et le nombre de joueurs ;
     - sinon le nom de la commande « la suite » (GEOGAME.cmd.nom) : « Lancer la partie », « Commencer… » = on attend les joueurs ;
       « Rejouer », « Nouvelle partie » = c'est fini ; le retour à l'attente après une partie = c'est fini aussi.
   Un jeu qui ne démarre pas (Spotify pas relié, personne ne l'a rejoint) est signalé au chef, qui en propose un autre.

   LES TÉLÉPHONES DES INVITÉS (lib/pilote-tel.js, chargé par lib/applis.js) : le chef publie l'annonce et le vote en cours sur
   jeuxausol-soiree-v1/<soirée>/a/pilote, chiffrés avec la clé de la soirée ; chaque téléphone répond sur …/v/<id>. */
(()=>{
const E=window.__ensemble,PP=window.PILOTE_PROG;if(!E||!PP||!window.REGIE||!window.APPLIS||!E.ici)return;
const MIN=60e3,SOIREE=APPLIS.soiree,SUJ='jeuxausol-soiree-v1/'+SOIREE,CLE='geogame_pilote';
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!==undefined)e.textContent=x;return e};
const lis=()=>{try{return JSON.parse(localStorage.getItem(CLE))||null}catch(e){return null}},range=o=>{try{o?localStorage.setItem(CLE,JSON.stringify(o)):localStorage.removeItem(CLE)}catch(e){}};
/* les durées, en secondes. Un programme d'essai peut les raccourcir (P.essai), pour les bancs. */
const REG={avance:PP.AVANCE*60,avanceSol:PP.AVANCE_SOL*60,plein:12,hall:35,hallMax:60,personne:240,final:20,voteMin:45,voteMax:360,pret:75,minuit:120};
let P=null,CAT=[];const reg=k=>P&&P.essai&&typeof P.essai[k]==='number'&&P.essai[k]>=0?P.essai[k]:REG[k];
REGIE.catalogue().then(L=>{CAT=L.filter(c=>!c.deco)});
const NOMS={[PP.MINUIT]:'Le compte à rebours de minuit',[PP.OSCARS]:'La cérémonie des Oscars'},carte=h=>CAT.find(c=>c.h===h),nomDe=h=>NOMS[h]||(carte(h)||{}).t||'Un jeu',imageDe=h=>h===PP.OSCARS?'apercus/oscars.jpg':(carte(h)||{}).i||'';
const propre=(s,n)=>String(s==null?'':s).replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,n||60);

/* =====================================================================================================================================
   1. CE QUE L'ÉCRAN AFFICHE PAR-DESSUS TOUT : l'annonce d'un jeu, le vote, un mot pour tous, un mot pour l'hôte
   ===================================================================================================================================== */
const racine=el('div');racine.id='pil';racine.setAttribute('aria-live','polite');document.body.append(racine);
{const s=document.createElement('style');s.textContent=`
#pil{position:fixed;inset:0;z-index:25;pointer-events:none;font-family:"Bricolage",system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#fbf6ee;--u:clamp(8px,1.5vmin,22px)}
#pil>*{position:absolute}
/* l'annonce : douze secondes en grand, puis un bandeau en haut jusqu'au départ */
.pa{inset:0;display:flex;align-items:center;justify-content:center;overflow:hidden;transition:opacity .5s}
.pa .fd{position:absolute;inset:-6%;background:#1d1418 center/cover;filter:blur(calc(var(--u)*1.2)) brightness(.42) saturate(1.15);transition:opacity .6s}
.pa .vg{position:absolute;inset:0;background:radial-gradient(closest-side,#0000 30%,#000b);transition:opacity .6s}
.pa .ct{position:relative;display:flex;flex-direction:column;align-items:center;gap:calc(var(--u)*1.3);padding:calc(var(--u)*3);text-align:center;max-width:min(92vw,170vh)}
.pa .et{font:800 calc(var(--u)*2.5)/1 "Bricolage",sans-serif;letter-spacing:.2em;color:#1d1418;background:#ffd23f;padding:.42em 1em .36em 1.2em;border-radius:99px;white-space:nowrap}
.pa h2{margin:0;font:800 calc(var(--u)*8.6)/.95 "Bricolage",sans-serif;font-stretch:76%;text-shadow:0 .06em .4em #000;text-wrap:balance}
.pa p{margin:0;font:700 calc(var(--u)*3.2)/1.2 "Bricolage",sans-serif;text-shadow:0 .08em .5em #000;text-wrap:balance}
.pa .ch{position:absolute;right:calc(var(--u)*3);top:calc(var(--u)*3);width:calc(var(--u)*11);height:calc(var(--u)*11);border-radius:50%;display:grid;place-items:center;background:conic-gradient(#ffd23f var(--p,100%),#ffffff2e 0)}
.pa .ch b{width:82%;height:82%;border-radius:50%;background:#1d1418;display:grid;place-items:center;font:800 calc(var(--u)*3.2)/1 "Bricolage",sans-serif;font-variant-numeric:tabular-nums}
.pa .ct.bas{display:none}
.pa.entre{opacity:0}
.pa.bandeau{inset:calc(var(--u)*1.6) 0 auto 0;justify-content:center;overflow:visible}
.pa.bandeau .fd,.pa.bandeau .vg{opacity:0}
.pa.bandeau .ct{flex-direction:row;gap:calc(var(--u)*1.4);padding:calc(var(--u)*.9) calc(var(--u)*2.2) calc(var(--u)*.9) calc(var(--u)*1);border-radius:99px;background:#1d1418f2;box-shadow:0 0 0 calc(var(--u)*.22) #ffd23f,0 calc(var(--u)*1) calc(var(--u)*3) #000a;max-width:94vw}
.pa.bandeau .et{font-size:calc(var(--u)*1.9);letter-spacing:.06em;font-variant-numeric:tabular-nums}
.pa.bandeau h2{font-size:calc(var(--u)*3);text-shadow:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pa.bandeau p{font-size:calc(var(--u)*1.9);text-shadow:none;opacity:.85;white-space:nowrap}
.pa.bandeau .ch{display:none}
/* au sol, on lit debout autour de l'image : le texte en haut, et le même, retourné, en bas */
#pil[data-r=sol] .pa:not(.bandeau){align-items:stretch;justify-content:space-between;flex-direction:column}
#pil[data-r=sol] .pa:not(.bandeau) .ct{align-self:center;padding:calc(var(--u)*2.4)}
#pil[data-r=sol] .pa .ct.bas{display:flex;transform:rotate(180deg)}
#pil[data-r=sol] .pa:not(.bandeau) h2{font-size:calc(var(--u)*6.4)}
#pil[data-r=sol] .pa:not(.bandeau) .ch{top:50%;right:50%;transform:translate(50%,-50%);width:calc(var(--u)*16);height:calc(var(--u)*16)}
#pil[data-r=sol] .pa:not(.bandeau) .ch b{font-size:calc(var(--u)*4.6)}
#pil[data-r=sol] .pa.bandeau{inset:calc(var(--u)*1.6) 0;flex-direction:column;justify-content:space-between;align-items:center}
/* le vote */
.pv{left:calc(var(--u)*2);bottom:calc(var(--u)*2);width:min(calc(var(--u)*46),92vw);padding:calc(var(--u)*1.5);border-radius:calc(var(--u)*2);background:#1d1418f5;box-shadow:0 0 0 1px #fff3,0 calc(var(--u)*1.4) calc(var(--u)*4) #000b;display:flex;flex-direction:column;gap:calc(var(--u)*1);transition:opacity .5s,transform .5s cubic-bezier(.2,1.2,.4,1)}
.pv.entre{opacity:0;transform:translateY(calc(var(--u)*2))}
.pv .tt b{display:block;font:800 calc(var(--u)*3.3)/1 "Bricolage",sans-serif;font-stretch:80%}
.pv .tt span{display:block;margin-top:.35em;font:600 calc(var(--u)*1.9)/1.2 "Bricolage",sans-serif;color:#d8c9cf;font-variant-numeric:tabular-nums}
.pv ol{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:calc(var(--u)*.7)}
.pv li{display:grid;grid-template-columns:calc(var(--u)*9) 1fr auto;gap:calc(var(--u)*.35) calc(var(--u)*1);align-items:center;padding:calc(var(--u)*.6);border-radius:calc(var(--u)*1.2);background:#2f212a;transition:background .4s,box-shadow .4s,opacity .4s}
.pv img{grid-row:span 2;width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:calc(var(--u)*.7);background:#1d1418}
.pv li b{font:800 calc(var(--u)*2.2)/1.1 "Bricolage",sans-serif;align-self:end;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.pv li i{grid-column:2;height:calc(var(--u)*.7);border-radius:99px;background:#463440;overflow:hidden;align-self:start}
.pv li u{display:block;height:100%;width:0;background:#ffd23f;border-radius:99px;transition:width .5s}
.pv li em{grid-row:1/span 2;grid-column:3;min-width:1.6em;text-align:right;font:800 calc(var(--u)*2.7)/1 "Bricolage",sans-serif;font-style:normal;font-variant-numeric:tabular-nums;color:#ffd23f}
.pv.clos li{opacity:.45}.pv.clos li.elu{opacity:1;background:#ffd23f;color:#1d1418}.pv.clos li.elu em{color:#1d1418}.pv.clos li.elu i{background:#1d141833}.pv.clos li.elu u{background:#1d1418}
/* un mot pour tous (« À table ! »), un mot pour l'hôte, la dernière minute */
.pi{left:50%;top:calc(var(--u)*5);transform:translateX(-50%);padding:calc(var(--u)*2.2) calc(var(--u)*4.5);border-radius:calc(var(--u)*3);background:linear-gradient(#fff8e6,#ffe9a6);color:#2a1410;text-align:center;box-shadow:0 0 0 calc(var(--u)*.4) #ffd23f,0 calc(var(--u)*1.6) calc(var(--u)*5) #000b;max-width:92vw;transition:opacity .6s,transform .6s cubic-bezier(.2,1.3,.4,1)}
.pi.entre{opacity:0;transform:translate(-50%,calc(var(--u)*-6))}
.pi b{display:block;font:800 calc(var(--u)*6)/1 "Bricolage",sans-serif;font-stretch:78%}.pi span{display:block;margin-top:.4em;font:700 calc(var(--u)*2.5)/1.15 "Bricolage",sans-serif;text-wrap:balance}
.ph{right:calc(var(--u)*2);bottom:calc(var(--u)*2);max-width:min(calc(var(--u)*44),92vw);padding:calc(var(--u)*1.3) calc(var(--u)*2);border-radius:calc(var(--u)*1.8);background:#1d1418f5;box-shadow:0 0 0 calc(var(--u)*.22) #ffd23f,0 calc(var(--u)*1.2) calc(var(--u)*3.4) #000b;transition:opacity .5s,transform .5s}
.ph.entre{opacity:0;transform:translateY(calc(var(--u)*2))}
.ph b{display:block;font:800 calc(var(--u)*2.3)/1.1 "Bricolage",sans-serif;font-stretch:84%;color:#ffd23f}.ph span{display:block;margin-top:.3em;font:600 calc(var(--u)*1.7)/1.25 "Bricolage",sans-serif}
.pd{inset:0;transition:opacity .5s}
.pd b{position:absolute;right:calc(var(--u)*1.4);top:calc(var(--u)*1.4);padding:calc(var(--u)*.7) calc(var(--u)*1.7);border-radius:99px;background:#ffd23f;color:#1d1418;font:800 calc(var(--u)*2.1)/1 "Bricolage",sans-serif;font-stretch:84%;white-space:nowrap;box-shadow:0 calc(var(--u)*.8) calc(var(--u)*2.4) #000a}
.pd b+b{display:none}
#pil[data-r=sol] .pd b+b{display:block;right:auto;top:auto;left:calc(var(--u)*1.4);bottom:calc(var(--u)*1.4);transform:rotate(180deg)}
.pd.entre{opacity:0}
@media (prefers-reduced-motion:reduce){#pil *{transition:none!important}}`;document.head.append(s)}

let VUES=[],recues=0,dernier=null;const noeuds=new Map(),vues0=new Map();
const mmss=s=>{s=Math.max(0,Math.ceil(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
const etiquette=s=>s>=100?'DANS '+Math.round(s/60)+' MINUTES':s>=50?'DANS UNE MINUTE':s>=22?'DANS UN INSTANT':'C’EST PARTI';
function pvue(o){const T=Date.now();recues=T;VUES=(Array.isArray(o.L)?o.L:[]).slice(0,6).filter(v=>v&&typeof v.id==='string'&&typeof v.k==='string').map(v=>({...v,fin:T+Math.max(0,+v.dans||0)*1000}));
  for(const v of VUES)if(!vues0.has(v.id)){vues0.set(v.id,T);if(v.k==='a'&&v.dans>20)carillon()}if(vues0.size>60)vues0.delete(vues0.keys().next().value);peint()}
function fabrique(v){
  if(v.k==='a'){const n=el('div','pa entre'),fd=el('div','fd'),ch=el('div','ch'),bloc=bas=>{const c=el('div','ct'+(bas?' bas':''));c.append(el('span','et'),el('h2','',propre(v.n,60)),el('p','',propre(v.s,90)));return c};
    if(v.i&&/^[a-z0-9/_.-]+$/i.test(v.i))fd.style.backgroundImage='url(../'+v.i+')';ch.append(el('b'));n.append(fd,el('div','vg'),bloc(0),bloc(1),ch);n.dataset.t=String(Math.max(1,+v.dans||1));return n}
  if(v.k==='v'){const n=el('div','pv entre'),tt=el('div','tt'),ol=el('ol');tt.append(el('b','','Quel jeu ensuite ?'),el('span'));
    for(const c of(v.c||[]).slice(0,3)){const li=el('li'),im=el('img'),i=el('i');im.alt='';if(c[1]&&/^[a-z0-9/_.-]+$/i.test(c[1]))im.src='../'+c[1];i.append(el('u'));li.append(im,el('b','',propre(c[0],40)),el('em','','0'),i);ol.append(li)}n.append(tt,ol);return n}
  if(v.k==='i'){const n=el('div','pi entre');n.append(el('b','',propre(v.b,40)),el('span','',propre(v.s,90)));return n}
  if(v.k==='h'){const n=el('div','ph entre');n.append(el('b','',propre(v.b,70)),el('span','',propre(v.s,110)));return n}
  /* la dernière minute d'un jeu : dans un coin, pour ne pas cacher ses consignes */
  if(v.k==='d'){const n=el('div','pd entre'),t=propre(v.b,40)||'Dernière minute !';n.append(el('b','',t),el('b','',t));return n}
  return null}
function peint(){const T=Date.now();racine.dataset.r=E.role||'';
  /* le chef ne dit plus rien depuis quarante secondes : on efface tout, sauf ce que cet écran affiche pour lui-même */
  const L=(T-recues>40e3?[]:VUES).concat(dernier?[dernier]:[]).filter(v=>{const t0=vues0.get(v.id)||T;return v.k==='a'?T<v.fin+2500:v.k==='v'?T<v.fin+25e3:v.k==='i'?T-t0<(+v.dur||15)*1000:v.k==='d'?T<v.fin:true});
  for(const[id,n]of noeuds)if(!L.some(v=>v.id===id)){noeuds.delete(id);n.classList.add('entre');setTimeout(()=>n.remove(),600)}
  for(const v of L){let n=noeuds.get(v.id);if(!n){n=fabrique(v);if(!n)continue;noeuds.set(v.id,n);racine.append(n);n.offsetWidth;requestAnimationFrame(()=>n.classList.remove('entre'))}
    const reste=(v.fin-T)/1000,t0=vues0.get(v.id)||T;
    if(v.k==='a'){const plein=T-t0<reg('plein')*1000&&reste>4;n.classList.toggle('bandeau',!plein);n.style.setProperty('--p',Math.max(0,Math.min(100,reste/(+n.dataset.t)*100)).toFixed(1)+'%');
      n.querySelector('.ch b').textContent=mmss(reste);for(const e of n.querySelectorAll('.et'))e.textContent=v.et?propre(v.et,30):plein?etiquette(reste):reste>0?'Dans '+mmss(reste):'C’est parti'}
    else if(v.k==='v'){const tot=(v.v||[]).reduce((a,b)=>a+(+b||0),0),clos=v.g>=0;n.classList.toggle('clos',!!clos);n.querySelector('.tt b').textContent=clos?'Le public a choisi':'Quel jeu ensuite ?';
      n.querySelector('.tt span').textContent=clos?(tot?tot+(tot>1?' votes':' vote'):'Personne n’a voté : on garde le programme'):'Votez sur votre téléphone · encore '+mmss(reste);
      [...n.querySelectorAll('li')].forEach((li,i)=>{const k=+(v.v||[])[i]||0;li.classList.toggle('elu',clos&&v.g===i);li.querySelector('em').textContent=k;li.querySelector('u').style.width=(tot?k/tot*100:0)+'%'})}}}
setInterval(peint,250);
/* un carillon à trois notes : seulement là où sont les enceintes de la musique (l'écran du salon), sinon sur l'écran lui-même */
let AC=null;const sonneIci=()=>E.role==='salon'||E.role==='tout'||!E.autres.some(e=>Date.now()-e.vu<9e3&&(e.r==='salon'||e.r==='tout'));
function carillon(){if(!sonneIci())return;try{AC=AC||new(window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();if(AC.state!=='running')return;
    const t0=AC.currentTime+.05,s=AC.createGain();s.gain.value=.42;s.connect(AC.destination);
    [[523.25,0],[659.25,.16],[783.99,.32],[1046.5,.5]].forEach(([f,dt],i)=>{for(const[h,a]of[[1,.5],[2,.14],[3,.06]]){const o=AC.createOscillator(),g=AC.createGain(),t=t0+dt;o.type='sine';o.frequency.value=f*h;
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(a,t+.012);g.gain.exponentialRampToValueAtTime(.0008,t+(i===3?1.6:.7));o.connect(g);g.connect(s);o.start(t);o.stop(t+1.8)}})}catch(e){}}

/* =====================================================================================================================================
   2. MENER UN JEU SEUL, SUR CET ÉCRAN
   ===================================================================================================================================== */
let J=null;const DEPART=/^(Lancer la partie|Commencer|Première chanson)/i,FINI=/^(Rejouer|Nouvelle (partie|émission))/i;
const vu=b=>{if(!b||b.disabled||b.hidden||b.offsetParent===null||!b.getClientRects().length)return false;const s=b.ownerDocument.defaultView.getComputedStyle(b);return s.visibility!=='hidden'&&+s.opacity>.05};
function pjeu(o){const id=propre(o.id,12),h=String(o.h||'');if(!id||(J&&J.id===id))return;if(J&&!termine())clos('fini',true);
  J={id,h,e:o.e==='sol'?'sol':'mur',d:Math.max(20,+o.d||300),f:['auto','duree','jusqua'].includes(o.f)?o.f:'auto',att:Math.max(0,+o.att||0),t0:Date.now(),jusqua:o.f==='jusqua'?Date.now()+Math.max(10,+o.reste||60)*1000:0,
    ph:'ouvre',n:-1,cadre:0,pret:0,clics:0,tClic:0,appuis:0,tAppui:0,vuDepart:0,tJeu:0,tFin:0,nMax:0,tN:0,plus:0};
  dernier=null;E.lance(h,J.e);E.publie()}
function posc(o){const id=propre(o.id,12);if(!id||(J&&J.id===id))return;if(J&&!termine())clos('fini',true);
  J={id,h:PP.OSCARS,osc:1,t0:Date.now(),ph:'ouvre',n:-1,tJeu:0,tFin:0,clics:0,tClic:0,d:20*60};dernier=null;E.ici({c:'montre',d:PP.OSCARS});E.publie()}
const termine=()=>!J||J.ph==='fini'||J.ph==='echec';
/* la fin : on referme le jeu et l'écran revient à ses applis (la télé à la bestiole, le sol à sa veille) */
function clos(ph,muet,rai){if(!J)return;J.ph=ph;J.rai=rai||'';J.tClos=Date.now();dernier=null;if(!muet&&!J.osc&&E.jeu===J.h)E.ici({c:'montre',d:''});E.publie()}
function mene(){if(!J)return;const T=Date.now();if(termine()){if(T-J.tClos>90e3)J=null;return}
  if(J.osc)return meneOscars(T);
  const f=E.cadre;
  /* le jeu a été fermé ou remplacé à la main : c'est fini pour nous */
  if(!f||E.jeu!==J.h){if(!J.cadre&&T-J.t0<8000)return;return clos(J.tJeu?'fini':'echec',true,J.cadre?'ferme':'ouvre')}
  J.cadre=1;let w,d;try{w=f.contentWindow;d=f.contentDocument}catch(e){return}if(!d||!d.body||d.readyState==='loading')return;
  if(!J.pret)J.pret=T;
  const G=w.GEOGAME,c=G&&G.cmd,b=d.querySelector('#go,#play');let actif=false,nom='',sal='';
  try{actif=!!c&&(!c.actif||c.actif());nom=actif&&c.nom?String(c.nom()||''):'';if(G&&G.sal){sal=String(G.sal.ph()||'');J.n=+G.sal.n()||0}}catch(e){}
  const fiche=vu(b)&&/Lancer|Commencer|Jouer/i.test(b.textContent),depart=sal?sal==='attente':actif&&DEPART.test(nom),fini=sal?sal==='fin'||(actif&&FINI.test(nom)):actif&&FINI.test(nom);
  if(J.n>J.nMax){J.nMax=J.n;J.tN=T}
  if(!J.tJeu){
    /* un jeu à fiche : on clique quand le bouton est prêt, puis la fiche s'efface */
    if(b){if(J.clics&&!vu(b)){J.tJeu=T;J.ph='jeu';return E.publie()}
      if(fiche){J.ph='fiche';if(T-J.pret>1200&&T-J.tClic>5000){if(J.clics>=3)return clos('echec',false,'depart');J.clics++;J.tClic=T;try{b.click()}catch(e){}}return}
      if(!depart&&!actif){if(T-J.pret>reg('pret')*1000)clos('echec',false,'pret');return}}
    /* un jeu à téléphones : on laisse aux invités le temps d'entrer, puis on lance ; tant que personne n'est là, on redemande */
    if(depart)J.vuDepart=T;const hall=(T-J.pret)/1000;J.ph='hall';
    if(sal?sal!=='attente':(actif&&nom&&!depart&&!fini)||(J.vuDepart&&J.appuis&&!actif&&T-J.tAppui>3000)){J.tJeu=T;J.ph='jeu';return E.publie()}
    if(depart&&hall>=reg('hall')&&T-J.tAppui>15e3){const assez=J.n<0?hall>=reg('hallMax'):(J.n>=Math.max(1,Math.ceil(J.att*.6))&&T-J.tN>8000)||hall>=reg('hallMax');
      if(assez&&(J.n!==0)){J.appuis++;J.tAppui=T;try{G.fait('suite')}catch(e){}}}
    if(hall>reg('personne')){if(J.vuDepart&&!depart){J.tJeu=T;J.ph='jeu'}else clos('echec',false,b?'pret':'personne')}
    return}
  /* la partie est en route */
  const ecoule=(T-J.tJeu)/1000,limite=J.f==='jusqua'?(J.jusqua-J.tJeu)/1000:J.f==='duree'?J.d+J.plus:Math.max(J.d*2.2,J.d+600)+J.plus,reste=limite-ecoule;
  if(J.f==='auto'){if(fini){if(!J.tFin)J.tFin=T;J.ph='fin';if(T-J.tFin>=reg('final')*1000)return clos('fini')}
    /* le jeu a montré sa fin puis est reparti de lui-même (un entracte de quelques secondes) : la partie était bien finie */
    else{if(J.tFin&&T-J.tFin>3000)return clos('fini');J.tFin=0;J.ph='jeu'}
    /* revenu à l'attente ou à sa fiche après une vraie partie : elle est finie */
    if(ecoule>8&&(fiche||(depart&&!fini)))return clos('fini')}
  if(J.f!=='jusqua'&&reste<=60&&reste>0&&!dernier&&!(J.f==='auto'&&J.ph==='fin')){dernier={k:'d',id:'d'+J.id,b:reste>45?'Dernière minute !':'On termine !',fin:T+reste*1000};vues0.set(dernier.id,T)}
  if(reste<=0)clos('fini')}
/* la cérémonie des Oscars : on la montre, on la lance (elle fait son propre appel de deux minutes), on attend le palmarès */
function meneOscars(T){const f=E.cadreDe(PP.OSCARS);if(!f)return T-J.t0>15e3?clos('echec',true,'ecran'):0;let w,d;try{w=f.contentWindow;d=f.contentDocument}catch(e){return}
  const ph=w&&w.__ecran&&w.__ecran.E?String(w.__ecran.E.ph||''):'';if(!ph)return T-J.t0>40e3?clos('echec',true,'pret'):0;
  if(E.vue!==PP.OSCARS&&E.vue!=='jeu'&&ph!=='palmares')E.ici({c:'montre',d:PP.OSCARS});
  if(ph==='votes'){if(J.tJeu)return clos('echec',true,'vide');J.ph='fiche';const b=d.getElementById('bLance');
    if(T-J.t0>2500&&T-J.tClic>6000){if(J.clics>=3)return clos('echec',true,'vide');J.clics++;J.tClic=T;try{b&&!b.hidden?b.click():w.GEOGAME&&w.GEOGAME.fait('suite')}catch(e){}}return}
  if(ph==='appel'){J.ph='hall';return}
  if(ph==='ceremonie'){if(!J.tJeu){J.tJeu=T;E.publie()}J.ph='jeu';return}
  if(ph==='palmares'){if(!J.tFin)J.tFin=T;J.ph='fin';if(T-J.tFin>=reg('final')*1000)clos('fini',true)}}
setInterval(mene,500);

/* =====================================================================================================================================
   3. LE CHEF : il tient le programme et l'horloge
   ===================================================================================================================================== */
let vote=null,demande=null,tFinPrec=0,tRecale=0,tVues=0,sigVues='',alertes=[],telFin=0,fini=null;
const BLOQUE=k=>k==='jeu'||k==='minuit'||k==='oscars',vivant=e=>Date.now()-e.vu<10e3,moi=()=>({id:E.sid,r:E.role,moi:1});
const ecrans=()=>[moi(),...E.autres.filter(vivant)];
/* l'écran d'un jeu : le vidéoprojecteur pour le sol ; la télé, sinon un écran en plus ; à défaut le chef lui-même, s'il n'est pas l'écran du salon */
function ecranPour(l){const L=ecrans();if(l==='sol')return L.find(e=>e.r==='sol')||null;return L.find(e=>e.r==='tele')||L.find(e=>e.r==='tout')||(E.role!=='salon'&&E.role!=='sol'?moi():null)}
const portable=()=>{const L=ecrans();return L.find(e=>e.r==='tele')||L.find(e=>e.r==='sol')||L.find(e=>e.r==='tout')||null};
function envoie(ec,o){if(!ec)return;if(ec.moi){if(o.c[0]==='p')ordre(o);else E.ici(o)}else if(E.R)E.R.ordre({...o,a:ec.id,j:ec.jt})}
const etatDe=ec=>ec.moi?{pj:pj(),v:E.jeu?{j:E.jeu}:{}}:ec;
const alerte=m=>{alertes.push({t:Date.now(),m});if(alertes.length>4)alertes.shift()};
const RAISON={pret:'il n’était pas prêt (Spotify est-il relié sur cet écran ?)',personne:'personne ne l’a rejoint',ecran:'son écran ne répond pas',depart:'il n’a pas voulu démarrer',ouvre:'il ne s’est pas ouvert',ferme:'il a été fermé avant de commencer',vide:'il n’y avait encore aucun vote'};
const sauve=()=>{if(P)range({s:SOIREE,r:E.role,P,fp:tFinPrec});else range(null);E.publie()};
const recale=T=>{PP.recale(P,T,CAT.length?CAT:false);tRecale=T};

/* un programme reçu de la télécommande : on ne garde que ce qu'on comprend */
function installe(o){if(!o||!Array.isArray(o.S)||o.S.length>80)return;const S=[];
  for(const s of o.S){if(!s||!['arrivee','jeu','repas','bascule','minuit','oscars','fin'].includes(s.k)||!(+s.t>0))continue;const h=String(s.h||'');
    if(s.k==='jeu'&&!PP.fiche(h)&&!(CAT.length&&carte(h)))continue;
    S.push({id:propre(s.id,8)||'c'+S.length,k:s.k,t:+s.t,d:Math.max(0,Math.min(600,+s.d||0)),e:'prevu',...(s.k==='jeu'?{h,l:s.l==='sol'?'sol':'tele',...(s.vo?{vo:1}:{}),...(s.dur?{dur:1}:{}),...(s.choisi?{choisi:1}:{})}:{}),...(s.k==='minuit'?{h:PP.MINUIT,l:'tele'}:{}),...(s.k==='oscars'?{h:PP.OSCARS,l:'tele'}:{}),...(s.k==='bascule'?{vers:s.vers==='tele'?'tele':'sol'}:{})})}
  if(!S.length)return;S.sort((a,b)=>a.t-b.t||(a.k==='fin')-(b.k==='fin'));const T=Date.now();
  P={v:1,on:1,pa:0,deb:+o.deb||T,fin:+o.fin||S[S.length-1].t,graine:o.graine>>>0,R:PP.regle(o.R),S,avis:[],...(o.essai&&typeof o.essai==='object'?{essai:o.essai}:{})};
  vote=null;demande=null;fini=null;tFinPrec=0;alertes=[];recale(T);sauve()}
/* la fin : la télécommande doit pouvoir distinguer un programme terminé d'un écran éteint, on garde donc une marque */
function arrete(){if(!P)return;fini={deb:P.deb,t:Date.now()};P.on=0;vote=null;demande=null;sigVues='x';vuesPourTous([]);P=null;range({s:SOIREE,r:E.role,fini});telFin=Date.now()+8000;E.publie()}

const consigne=s=>s.k==='minuit'?(window.MINUIT_E?'Servez les coupes : le compte à rebours arrive sur tous les écrans':'Servez les coupes : tout le monde devant '+(lieuDuPortable()==='sol'?'l’image au sol':'la télé')):s.k==='oscars'?'Derniers votes sur vos téléphones, puis tous devant la télé':
  s.l==='sol'?'Sans téléphone : tout le monde autour de l’image au sol':(carte(s.h)||{}).tel?'Prenez vos téléphones, rendez-vous devant la télé':'Sans téléphone : tout le monde devant la télé';
const lieuDuPortable=()=>{const p=portable();return p&&p.r==='sol'?'sol':'tele'};
const avanceDe=s=>s.vite?20:s.k==='minuit'?reg('minuit'):s.k==='oscars'?Math.min(60,reg('avance')):s.l==='sol'?reg('avanceSol'):reg('avance');

/* ce que chaque écran doit afficher : redit à tous quand cela change, et toutes les dix secondes */
function vuesPourTous(L){const T=Date.now(),sig=JSON.stringify(L.map(v=>[v.id,v.k,v.g,v.v,v.n,v.b]));if(sig===sigVues&&T-tVues<10e3)return;sigVues=sig;tVues=T;
  for(const ec of ecrans()){const pour=L.filter(v=>v.k!=='h'||ec.r==='salon'||ec.r==='tout'||!ecrans().some(e=>e.r==='salon'||e.r==='tout'));envoie(ec,{c:'pvue',L:pour})}}
function vues(T){const L=[];if(!P||!P.on)return L;const a=P.S.find(s=>s.e==='annonce');
  if(a)L.push({k:'a',id:'a'+a.id+(a.h||''),n:nomDe(a.h),i:imageDe(a.h),s:consigne(a),dans:Math.max(0,(a.t-T)/1000),...(a.k==='minuit'?{et:'MINUIT APPROCHE'}:a.k==='oscars'?{et:'TAPIS ROUGE'}:{})});
  if(vote)L.push({k:'v',id:'v'+vote.id,dans:Math.max(0,(vote.fin-T)/1000),c:vote.c.map(h=>[nomDe(h),imageDe(h)]),v:comptes(),g:vote.res});
  for(const s of P.S)if(s.e==='encours'&&s.k==='repas'&&s.dit&&T-s.dit<20e3){const n=P.S.find(x=>x.k==='jeu'&&x.e==='prevu'&&x.t>=s.t);L.push({k:'i',id:'i'+s.id,b:'À table !',s:n?'Les jeux reprennent vers '+PP.hm(Math.max(n.t,s.t+s.d*MIN)):'Bon appétit',dur:16})}
  if(demande){const qui=P.R.hote?P.R.hote+', à toi : ':'',n=P.S.find(x=>BLOQUE(x.k)&&x.e==='prevu');
    L.push({k:'h',id:'h'+demande.id,b:qui+(demande.vers==='sol'?'branche le vidéoprojecteur':'rebranche la télé'),s:(demande.vers==='sol'?'Le portable passe sur le vidéoprojecteur.':'Le portable revient sur la télé.')+(n?' Suite du programme à '+PP.hm(n.t)+'.':'')})}
  return L}

/* ---------- le vote des invités ---------- */
const comptes=()=>{const v=vote.c.map(()=>0);for(const i of vote.v.values())v[i]++;return v};
function ouvreVote(s,T){const L=CAT.length?PP.autres(P,s,CAT,2):[];s.vf=1;if(L.length<2)return;vote={id:s.id,c:[s.h,...L],v:new Map(),fin:s.t-avanceDe(s)*1000-8000,res:-1};sauve()}
function fermeVote(s,T){if(!vote||vote.res>=0)return;const v=comptes(),m=Math.max(...v),g=m?v.indexOf(m):0;vote.res=g;vote.tRes=T;
  if(g>0){const f=PP.fiche(vote.c[g]);s.h=vote.c[g];if(f){s.d=f.d;if(f.dur)s.dur=1;else delete s.dur}s.elu=1;recale(T)}sauve()}
async function recoitVote(t,m){if(!P||!vote||vote.res>=0||!m||typeof m.x!=='string'||m.x.length>400)return;const C=await APPLIS.coffre('pilote'),o=C&&await C.lit(m.x);
  if(!o||typeof o.id!=='string'||t!==SUJ+'/v/'+o.id||!vote||o.v!==vote.id||!(o.c>=0&&o.c<vote.c.length)||(vote.v.size>=80&&!vote.v.has(o.id)))return;vote.v.set(o.id,o.c|0);sigVues=''}
/* ce que les téléphones des invités doivent savoir : l'annonce et le vote, redits toutes les trois secondes */
async function ditAuxTelephones(){if(!E.R||!APPLIS.cle)return;const T=Date.now(),a=P&&P.on?P.S.find(s=>s.e==='annonce'):null,m={q:T};
  if(a)m.an={id:a.id+(a.h||''),n:nomDe(a.h),s:consigne(a),dans:Math.max(0,Math.round((a.t-T)/1000))};
  if(vote)m.vo={id:vote.id,dans:Math.max(0,Math.round((vote.fin-T)/1000)),c:vote.c.map(h=>[nomDe(h),imageDe(h)]),v:comptes(),g:vote.res};
  if(a||vote)telFin=T+9000;else if(T>telFin)return;const C=await APPLIS.coffre('pilote');if(C)E.R.dit(SUJ+'/a/pilote',{j:'pilote/',x:await C.ecrit(m)})}
setInterval(ditAuxTelephones,3000);

/* ---------- l'horloge ---------- */
function lance(s,T){
  /* minuit : Minuit partout (minuit.js) tient tous les écrans, les téléphones, le son et les lampes ; le pilote lui donne l'heure et lui laisse la place.
     Si l'hôte l'a refusé pour ce soir, le compte à rebours d'avant prend l'écran du portable. */
  if(s.k==='minuit'&&window.MINUIT_E&&MINUIT_E.rendezVous((s.t0||s.t)+8*MIN)){s.mp=1;s.ec='';return true}
  if(s.k==='oscars'){const ec=ecrans().find(e=>e.r==='tele')||ecrans().find(e=>e.r==='tout');if(!ec)return false;envoie(ec,{c:'posc',id:s.id});s.ec=ec.id;return true}
  const ec=s.k==='minuit'?portable():ecranPour(s.l);if(!ec)return false;const f=PP.fiche(s.h);
  envoie(ec,{c:'pjeu',id:s.id,h:s.h,e:ec.r==='sol'?'sol':'mur',d:s.d*60,f:s.k==='minuit'?'jusqua':s.dur||(f&&f.dur)?'duree':'auto',att:Math.min(12,P.R.n),...(s.k==='minuit'?{reste:Math.max(30,(s.t0+s.d*MIN-T)/1000)}:{})});s.ec=ec.id;return true}
function finis(s,T,e,rai){s.e=e;if(rai)s.rai=rai;s.tf=T;delete s.vite;if(BLOQUE(s.k))tFinPrec=T;if(vote&&vote.id===s.id)vote=null}
function tic(){if(!P||!P.on)return;const T=Date.now();
  let cours=P.S.find(s=>s.e==='encours'&&BLOQUE(s.k));
  /* --- le jeu en cours : où en est son écran ? --- */
  if(cours&&cours.mp){
    /* Minuit partout : le rendez-vous dure tant que le feu d'artifice dure (ou jusqu'à ce que l'hôte l'arrête) */
    cours.vuE=T;if(!window.MINUIT_E||!MINUIT_E.attendu((cours.t0||cours.t)+8*MIN)){finis(cours,T,'fait');recale(T);sauve()}if(cours.e!=='encours')cours=null}
  if(cours){const ec=ecrans().find(e=>e.id===cours.ec),pjE=ec&&etatDe(ec).pj;
    if(pjE&&pjE.id===cours.id){cours.vuE=T;cours.ph=pjE.ph;cours.nj=pjE.n;
      if(pjE.ph==='fini'){finis(cours,T,'fait');recale(T);sauve()}
      else if(pjE.ph==='echec'){const rai=pjE.rai||'depart';alerte('« '+nomDe(cours.h)+' » n’a pas démarré : '+(RAISON[rai]||rai)+'.');
        /* un autre jeu à sa place, une seule fois, si la place y est */
        const L=cours.k==='jeu'&&!cours.essai&&CAT.length?PP.autres(P,cours,CAT,1,T):[];
        if(L.length){const f=PP.fiche(L[0]);cours.h=f.h;cours.d=f.d;if(f.dur)cours.dur=1;else delete cours.dur;cours.essai=1;cours.e='prevu';cours.vite=1;cours.t=T+25e3;cours.rem=1;tFinPrec=T}else finis(cours,T,'saute',rai);recale(T);sauve()}}
    else if(T-(cours.vuE||cours.t1)>25e3){
      /* la page du chef a été rechargée pendant la partie et l'écran du jeu n'en parle plus : elle s'est finie entre-temps */
      if(cours.repris){finis(cours,T,'fait');recale(T);sauve()}
      /* l'écran n'a pas pris l'ordre, ou ne répond plus : on le redit, puis on renonce */
      else{cours.redits=(cours.redits|0)+1;cours.vuE=T;if(cours.redits>3||!lance(cours,T)){alerte('« '+nomDe(cours.h)+' » : '+RAISON.ecran+'.');finis(cours,T,'saute','ecran');recale(T);sauve()}}}
    /* minuit n'attend pas : la partie en cours s'arrête juste avant que l'horloge du compte à rebours prenne l'écran */
    const m=P.S.find(s=>s.k==='minuit'&&(s.e==='prevu'||s.e==='annonce'));if(m&&!P.pa&&cours.e==='encours'&&cours.k!=='minuit'&&T>=m.t-45e3&&!cours.coupe){cours.coupe=1;envoie(ecrans().find(e=>e.id===cours.ec),{c:'pfin',id:cours.id})}
    if(cours.e==='encours'&&T-tRecale>20e3&&T>cours.t+cours.d*MIN-10e3){cours.d=(T-cours.t)/MIN+.5;recale(T);sauve()}
    if(cours.e!=='encours')cours=null}
  if(P.pa){vuesPourTous([]);return}
  /* minuit est passé sans nous (programme lancé trop tard) : on n'y revient pas */
  for(const s of P.S)if(s.k==='minuit'&&s.e==='prevu'&&T>s.t+s.d*MIN-2*MIN){finis(s,T,'saute','passe');sauve()}
  /* --- ce qui ne prend pas d'écran : l'arrivée, le repas, la bascule du portable --- */
  for(const s of P.S){if(BLOQUE(s.k)||s.k==='fin')continue;
    if(s.e==='prevu'&&T>=s.t){if(s.k==='bascule'){if(cours||P.S.some(x=>x.e==='annonce'))continue;const besoin=ecrans().find(e=>e.r===(s.vers==='sol'?'tele':'sol'));
        /* rien à rebrancher : l'écran voulu est déjà là, ou il n'y a pas de portable */
        if(ecrans().some(e=>e.r===s.vers)||!besoin){finis(s,T,'fait');recale(T);sauve();continue}demande={id:s.id,vers:s.vers};s.t=T}
      s.e='encours';if(s.k==='repas')s.dit=cours?0:T-s.t<5*MIN?T:1;sauve()}
    if(s.e==='encours'){if(s.k==='repas'&&!s.dit&&!cours)s.dit=T-s.t<12*MIN?T:1;
      if(T>=s.t+s.d*MIN){if(s.k==='bascule'){const ec=ecrans().find(e=>e.r===(s.vers==='sol'?'tele':'sol'));if(ec&&!ecrans().some(e=>e.r===s.vers))envoie(ec,{c:'role',r:s.vers});demande=null}finis(s,T,'fait');recale(T);sauve()}}}
  /* --- le prochain rendez-vous qui prend un écran --- */
  const s=P.S.find(x=>BLOQUE(x.k)&&(x.e==='prevu'||x.e==='annonce')),attendBascule=s&&P.S.slice(0,P.S.indexOf(s)).some(x=>x.k==='bascule'&&(x.e==='prevu'||x.e==='encours'));
  if(s&&!cours){const av=avanceDe(s)*1000;
    if(s.e==='prevu'){
      /* le vote : ouvert dès qu'on souffle, fermé un peu avant l'annonce */
      if(P.R.vote&&s.vo&&!s.vf&&!vote&&!s.vite&&T>=Math.max(tFinPrec+20e3,s.t-av-reg('voteMax')*1000)&&T<=s.t-av-reg('voteMin')*1000)ouvreVote(s,T);
      if(vote&&vote.id===s.id&&vote.res<0&&T>=vote.fin)fermeVote(s,T);
      if(T>=s.t-av&&!attendBascule){if(vote&&vote.id===s.id&&vote.res<0)fermeVote(s,T);if(s.k==='minuit')s.t0=s.t;s.e='annonce';sauve()}}
    else if(T>=s.t&&!attendBascule){if(vote&&vote.id===s.id)vote=null;
      if(lance(s,T)){s.e='encours';s.t1=T;s.vuE=T;if(s.k!=='minuit')s.t=T;recale(T);sauve()}
      else if(T-s.t>90e3){alerte('« '+nomDe(s.h)+' » : aucun écran pour lui ('+(s.l==='sol'?'le vidéoprojecteur':'la télé')+').');finis(s,T,'saute','ecran');recale(T);sauve()}}}
  else if(s&&cours&&s.e==='annonce'&&s.k!=='minuit'){s.e='prevu';sauve()}
  if(vote&&vote.res>=0&&T-vote.tRes>30e3&&!(s&&s.e==='annonce'))vote=null;
  /* --- la fin --- */
  const fin=P.S.find(x=>x.k==='fin');if(!cours&&((fin&&T>=fin.t)||!P.S.some(x=>x.e==='prevu'||x.e==='annonce'||x.e==='encours')))return arrete();
  vuesPourTous(vues(T))}
setInterval(tic,1000);

/* ---------- ce que l'hôte demande depuis sa télécommande ---------- */
function hote(o){const f=o.f,T=Date.now();
  if(f==='prog')return installe(o.P);
  if(f==='reprise'){if(!P&&o.P&&Array.isArray(o.P.S)){installe(o.P);if(P&&Array.isArray(o.etats))for(const[id,e,rai]of o.etats){const s=P.S.find(x=>x.id===id);if(s&&['fait','saute'].includes(e)){s.e=e;if(rai)s.rai=propre(rai,12)}}if(P){recale(T);sauve()}}return}
  if(!P)return;const cours=P.S.find(s=>s.e==='encours'&&BLOQUE(s.k)),s=o.id?P.S.find(x=>x.id===o.id):P.S.find(x=>BLOQUE(x.k)&&(x.e==='prevu'||x.e==='annonce'));
  if(f==='stop')return arrete();
  if(f==='pause'){P.pa=1;P.tPa=T;vote=null;const a=P.S.find(x=>x.e==='annonce');if(a)a.e='prevu';sigVues='';return sauve()}
  if(f==='reprend'){P.pa=0;recale(T);return sauve()}
  if(f==='finis'){if(cours)envoie(ecrans().find(e=>e.id===cours.ec),{c:'pfin',id:cours.id});return}
  if(f==='prolonge'){if(cours){const m=Math.max(1,Math.min(30,+o.m||5));envoie(ecrans().find(e=>e.id===cours.ec),{c:'pplus',id:cours.id,s:m*60});cours.d+=m;recale(T);sauve()}return}
  if(f==='pret'||f==='pasencore'){const b=P.S.find(x=>x.k==='bascule'&&x.e==='encours');if(!b)return;if(f==='pret')b.d=Math.max(0,(T-b.t)/MIN);else b.d=Math.max(b.d,(T-b.t)/MIN)+5;recale(T);return sauve()}
  if(!s||s.e==='fait'||s.e==='saute'||s.e==='encours')return;
  if(f==='maintenant'){if(!BLOQUE(s.k)||cours)return;if(vote&&vote.id===s.id&&vote.res<0)fermeVote(s,T);s.vite=1;s.t=T+20e3;if(s.e==='annonce')s.e='prevu';
    /* les jeux qui devaient passer avant lui lui laissent la place */
    for(const x of P.S.slice(0,P.S.indexOf(s)))if(x.k==='jeu'&&x.e==='prevu'){x.e='saute';x.rai='hote'}recale(T);return sauve()}
  if(f==='plus'){const m=Math.max(1,Math.min(60,+o.m||10));if(!BLOQUE(s.k)||s.k==='minuit')return;if(s.e==='annonce')s.e='prevu';delete s.vite;s.t=s.tp=Math.max(s.t,T)+m*MIN;if(vote&&vote.id===s.id){vote=null;delete s.vf}
    if(s.k!=='jeu'){/* la cérémonie repoussée : les rendez-vous restent dans l'ordre */P.S.sort((a,b)=>a.t-b.t||(a.k==='fin')-(b.k==='fin'));const fin=P.S.find(x=>x.k==='fin');if(fin&&fin.t<s.t+s.d*MIN){fin.t=s.t+s.d*MIN;P.fin=fin.t}}recale(T);return sauve()}
  if(f==='passe'){if(s.k==='fin'||s.k==='arrivee')return;if(vote&&vote.id===s.id)vote=null;finis(s,T,'saute','hote');if(s.k==='bascule')demande=null;recale(T);return sauve()}
  if(f==='autre'){if(s.k!=='jeu')return;const h=String(o.h||''),fi=PP.fiche(h);if(!fi||(fi.l!==s.l&&fi.l!=='deux')||P.S.some(x=>x!==s&&x.k==='jeu'&&x.h===h&&x.e!=='saute'&&x.e!=='fait'))return;
    s.h=h;s.d=fi.d;s.choisi=1;delete s.rem;if(fi.dur)s.dur=1;else delete s.dur;delete s.vo;if(vote&&vote.id===s.id)vote=null;if(s.e==='annonce'){s.e='prevu';if(s.t-T<25e3){s.vite=1;s.t=T+25e3}}recale(T);return sauve()}}

/* =====================================================================================================================================
   4. LA LIAISON : les ordres reçus, et ce que cet écran dit de lui
   ===================================================================================================================================== */
function ordre(o){const c=o.c;
  if(c==='pvue')pvue(o);else if(c==='pjeu')pjeu(o);else if(c==='posc')posc(o);
  else if(c==='pfin'){if(J&&J.id===o.id&&!termine()){if(J.osc)clos('fini',true);else clos(J.tJeu?'fini':'echec',false,'ferme')}}
  else if(c==='pplus'){if(J&&J.id===o.id&&!termine()){J.plus+=Math.max(0,Math.min(1800,+o.s||0));dernier=null}}
  else if(c==='pilote')hote(o)}
const pj=()=>J?{id:J.id,ph:J.ph,n:J.n,...(J.rai?{rai:J.rai}:{})}:null;
let spo=0;const lisSpotify=()=>{try{const t=JSON.parse(localStorage.getItem('st_tok')||'null');spo=t&&(t.refresh||t.exp>Date.now())?1:0}catch(e){spo=0}};lisSpotify();setInterval(lisSpotify,20e3);
function etat(){const o={spo},p=pj();if(p)o.pj=p;
  if(P){const T=Date.now(),c=P.S.find(s=>s.e==='encours'&&BLOQUE(s.k));
    o.pil={on:P.on?1:0,pa:P.pa?1:0,deb:P.deb,fin:P.fin,n:P.R.n,amb:P.R.amb,S:P.S.map(s=>[s.id,s.k,Math.round(s.t),Math.round(s.d*10)/10,s.h||s.vers||'',s.e,s.l||'',(s.vo&&!s.vf?1:0)+(s.elu?2:0)+(s.rem?4:0),s.rai||'']),
      ...(c?{c:c.id,ph:c.ph||'ouvre',nj:c.nj==null?-1:c.nj,t1:c.t1}:{}),...(vote?{vo:{id:vote.id,dans:Math.max(0,Math.round((vote.fin-T)/1000)),c:vote.c,v:comptes(),g:vote.res}}:{}),
      ...(demande?{dem:demande}:{}),...(alertes.length?{al:alertes.slice(-3)}:{})}}
  else if(fini&&Date.now()-fini.t<12*3600e3)o.pil={on:0,deb:fini.deb};
  return o}

/* une page rechargée reprend son programme, si c'est bien la même soirée, le même rôle, et que la soirée n'est pas finie */
{const m=lis();if(m&&m.s===SOIREE&&m.fini)fini=m.fini;if(m&&m.s===SOIREE&&m.P&&m.P.on&&Array.isArray(m.P.S)&&Date.now()<(+m.P.fin||0)+30*MIN){const lance1=()=>{if(P||!E.pret||E.role!==m.r)return;P=m.P;tFinPrec=+m.fp||0;
      /* un jeu était en cours quand la page s'est fermée : son écran le mène seul, on reprend le fil avec lui */
      for(const s of P.S)if(s.e==='encours'&&BLOQUE(s.k)){s.repris=1;s.vuE=Date.now()}else if(s.e==='annonce')s.e='prevu';recale(Date.now());sauve()};
    const t=setInterval(()=>{if(E.pret){clearInterval(t);lance1()}},500);setTimeout(()=>clearInterval(t),60e3)}}

window.PILOTE={ordre,etat,vote:recoitVote,get P(){return P},get J(){return J},get voteEnCours(){return vote},get vues(){return VUES},REG,tic,mene};
})();
