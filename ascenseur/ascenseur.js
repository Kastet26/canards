/* L'ascenseur. L'image de la cabine est calculée d'avance (outils/cabine.py) ; places.js dit où sont les portes, les écrans et les boutons ; etages.js, ce qu'on trouve derrière.

   DÉROULÉ   repos → on touche un étage : voyage (moteur, musique, étages qui défilent) → ding, les portes s'ouvrent : une photo qui vit, un mot, une chose à faire → elles se ferment.
             On peut toucher plusieurs étages : ils se suivent. On peut aussi tirer sur l'image du bout du doigt.
   LE 13     refuse deux fois, puis cède : les lampes s'éteignent, deux yeux, le cri, la chute. Une fois sur deux, c'était la vache.
   ADRESSE   ?essai : tout va plus vite ; ?marche=1 : ouvert par la rotation de la tablette (ensemble/tablette.js) ; appui long sur l'afficheur, au-dessus des portes : les coulisses.
   CONTRAT DE LA ROTATION   window.SURPRISE = {occupe(), dernier} : vrai tant que quelqu'un est en train de s'en servir. */
'use strict';
(()=>{const $=i=>document.getElementById(i),P=new URLSearchParams(location.search),ESSAI=P.has('essai'),VITE=ESSAI?.3:1,al=(a,b)=>a+Math.random()*(b-a),dors=ms=>new Promise(r=>setTimeout(r,ms*VITE)),borne=(v,a,b)=>Math.max(a,Math.min(b,v)),T=()=>performance.now();
const lis=(k,d)=>{try{return{...d,...JSON.parse(localStorage.getItem(k)||'{}')}}catch(e){return{...d}}},ecrit=(k,o)=>{try{localStorage.setItem(k,JSON.stringify(o))}catch(e){}};
const G=lis('as_regl',{son:true,musique:true,peur:true,reste:10.5}),CALME=matchMedia('(prefers-reduced-motion:reduce)').matches;
/* la soirée va d'un midi à l'autre : étages visités, nombre de fois où le 13 a cédé */
const jour=()=>{const d=new Date(Date.now()-12*3600e3);return d.getFullYear()*1e4+d.getMonth()*100+d.getDate()};let S=lis('as_soir',{j:0,vus:[],treize:0,voyages:0});const soir=()=>{if(S.j!==jour())S={j:jour(),vus:[],treize:0,voyages:0};return S};
const sacs={},pioche=(nom,l)=>{let s=sacs[nom];if(!s||!s.length){s=l.map((_,i)=>i);for(let i=s.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[s[i],s[j]]=[s[j],s[i]]}sacs[nom]=s}return l[s.pop()]};
/* ---------- le son */
let AC=null,B=null;function audio(){if(!AC)try{AC=new(window.AudioContext||window.webkitAudioContext)();const k=AC.createDynamicsCompressor(),g=AC.createGain();g.gain.value=.95;g.connect(k);k.connect(AC.destination);B=SONS(AC,g);B.charge('musique').catch(()=>{})}catch(e){}if(AC&&AC.state!=='running')AC.resume().catch(()=>{})}
const RIEN={arrete(){},vitesse(){},volume(){}},entend=()=>B&&G.son&&AC.state==='running',bruit=(n,...a)=>{if(entend())try{B[n](...a)}catch(e){}},joue=(n,o)=>{if(!entend())return RIEN;try{return B.joue(n,o)}catch(e){return RIEN}},moteur=x=>{if(B&&(G.son||!x))try{B.moteur(x)}catch(e){}};
const signe=s=>{try{window.LUM&&LUM.vivant&&LUM.signe(s)}catch(e){}};
/* ---------- la place des choses */
const mach=$('mach'),baie=$('baie'),vue=$('vue');let F='',J=null,W=0,H=0;const GL=VUES.ouvre(vue);
const pct=(el,r)=>{el.style.left=r[0]*100+'%';el.style.top=r[1]*100+'%';el.style.width=r[2]*100+'%';el.style.height=r[3]*100+'%'};
/* un morceau r de l'image, affiché dans un élément qui a exactement sa place */
const morceau=(el,src,r,q=[0,0,1,1])=>{el.style.backgroundImage=`url(${src})`;el.style.backgroundSize=`${q[2]/r[2]*100}% ${q[3]/r[3]*100}%`;el.style.backgroundPosition=`${(r[0]-q[0])/(q[2]-r[2])*100}% ${(r[1]-q[1])/(q[3]-r[3])*100}%`};
const NOMS={alarme:'Alarme',ouvre:'Ouvrir les portes',ferme:'Fermer les portes'},BT={};
for(const k of['10','11','12','13','6','7','8','9','2','3','4','5','-2','-1','0','1','alarme','ouvre','ferme']){const b=document.createElement('button');b.type='button';b.className='b';b.dataset.k=k;b.setAttribute('aria-label',NOMS[k]||'Étage '+k);b.append(document.createElement('i'));$('boutons').append(b);BT[k]=b}
let finesse=1,tI=0,nI=0,sI=0;
function place(){const vw=innerWidth,vh=innerHeight,f=vw>=vh?'L':'P';if(f!==F){F=f;J=PLACES[F];const u=n=>`img/${n}_${F}.webp`;$('fond').src=u('fond');$('rouge').src=u('rouge');$('lueur').style.setProperty('--m',`url(${u('lueur')})`);pct(baie,J.porte);pct($('affiche'),J.affiche);pct($('lcd'),J.lcd);
    const p=J.porte,g=[p[0],p[1],p[2]*.5005,p[3]],d=[p[0]+p[2]*.4995,p[1],p[2]*.5005,p[3]];for(const[e,r]of[['pG',g],['pD',d]]){morceau($(e),u('fond'),r);morceau($(e).firstElementChild,u('rouge'),r)}
    for(const k in BT){const r=J['b_'+k];pct(BT[k],r);morceau(BT[k].firstElementChild,u('allume'),r,J.panneau)}}
  const u=J.utile,ar=J.ar;W=Math.min(vw/u[2],vh*ar/u[3]);if(W<vw)W=Math.min(vw,W*1.12);H=W/ar;if(H<vh){H=vh;W=H*ar}
  let X=borne(vw/2-(u[0]+u[2]/2)*W,vw-W,0);const Y=borne(vh/2-(u[1]+u[3]/2)*H,vh-H,0);if(W<vw)X=(vw-W)/2;Object.assign(mach.style,{left:X+'px',top:Y+'px',width:W+'px',height:H+'px'});
  const bw=J.porte[2]*W,bh=J.porte[3]*H,k=Math.min(Math.min(devicePixelRatio||1,1.5),960/bw)*finesse;vue.width=Math.round(bw*k);vue.height=Math.round(bh*k);$('mots').style.fontSize=Math.min(bh*.125,bw*.085)+'px';$('affiche').style.fontSize=J.affiche[3]*H*.78+'px';tient($('nom'),J.affiche[3]*H*.78,$('nom').textContent,true);tient($('lcd').firstElementChild,0,$('lcd').firstElementChild.textContent);if(phase!=='repos')peint()}
/* le plus grand texte qui tient */
function tient(e,h,t,ligne){e.textContent=t;const c=ligne?e:e.parentElement;if(ligne){e.style.fontSize='';const l=e.clientWidth;let f=parseFloat(getComputedStyle(e).fontSize)||20;if(e.scrollWidth>l)e.style.fontSize=f*l/e.scrollWidth*.98+'px';return}
  const mh=c.clientHeight*.86,mw=c.clientWidth*.94;let a=8,b=c.clientHeight*.62;for(let i=0;i<9;i++){const m=(a+b)/2;e.style.fontSize=m+'px';e.offsetHeight<=mh&&e.scrollWidth<=mw+1?a=m:b=m}e.style.fontSize=a+'px'}
let non=0;function lcd(t,refus){clearTimeout(non);$('lcd').classList.toggle('non',!!refus);tient($('lcd').firstElementChild,0,t)}
const affiche=(n,nom='')=>{$('num').textContent=n;tient($('nom'),0,nom,true)},fleche=d=>{$('fleche').className=d>0?'haut':d<0?'bas':''};
/* ---------- les portes : o = 0 fermées, 1 ouvertes */
let ouv=0;const pG=$('pG'),pD=$('pD');
function portes(o,ms,c='cubic-bezier(.45,.05,.3,1)'){ouv=o;const d=ms*(ESSAI?.4:1);for(const[e,s]of[[pG,-1],[pD,1]]){e.style.transition=`transform ${d}ms ${c}`;e.style.transform=`translate3d(${s*o*100}%,0,0)`}const l=$('lueur'),n=$('nuit');l.style.transition=n.style.transition=`opacity ${d}ms`;l.style.opacity=borne(o*1.15,0,1);n.style.opacity=o>.5?.34:0;return dors(0).then(()=>new Promise(r=>setTimeout(r,d)))}
const secoue=(k=1,ms=500,n=5)=>{if(CALME)return;const f=[{transform:'none'}];for(let i=0;i<n;i++)f.push({transform:`translate(${al(-.35,.35)*k}vmin,${(i%2?-1:1)*al(.6,1)*k*(1-i/n)}vmin)`});f.push({transform:'none'});mach.animate(f,{duration:ms,easing:'ease-out'})};
/* les étages qui passent : une lueur monte ou descend dans la fente des portes */
let bande=null;const fente=$('fente');function defile(sens,duree){if(bande){bande.remove();bande=null}fente.style.opacity=sens?1:0;if(!sens)return;bande=document.createElement('i');fente.append(bande);const a=[{transform:'translateY(-110%)'},{transform:'translateY(230%)'}];bande.animate(sens>0?a:a.reverse(),{duration:duree,iterations:Infinity})}
/* ---------- la photo derrière les portes */
let t0=0,rafs=0,trames=[];const ETAGE=n=>ETAGES[n];
function peint(){if(VUES.cle)VUES.peint((T()-t0)/1000)}
function boucle(t){if(!rafs)return;const a=T();
  /* si la tablette peine (moins de 30 images par seconde), l'image de l'étage est calculée plus petite */
  if(tI&&t-tI<200){sI+=t-tI;if(++nI>=45){if(sI/nI>33&&finesse>.45){finesse*=.78;place()}nI=sI=0}}tI=t;peint();trames.push(T()-a);if(trames.length>240)trames.shift();requestAnimationFrame(boucle)}
async function prepare(e){if(B)B.charge(e.cle).catch(()=>{});if(!GL){baie.style.backgroundImage=`url(img/etages/${e.cle}.webp)`;return}try{await Promise.race([VUES.charge(e.cle),new Promise((_,k)=>setTimeout(k,6000))])}catch(x){baie.style.backgroundImage=`url(img/etages/${e.cle}.webp)`;vue.style.opacity=0}}
function scene(e){vue.style.opacity=1;if(GL)VUES.montre(e);t0=T();$('lueur').style.setProperty('--c',e.c);if(!rafs){rafs=1;requestAnimationFrame(boucle)}}
function eteint(){rafs=0;tI=nI=sI=0;VUES.arrete();baie.style.backgroundImage=''}
let cMots=0;function mots(a,b=''){clearTimeout(cMots);const m=$('mots');if(!a&&!b){m.classList.remove('la');return}m.firstElementChild.textContent=a;m.lastElementChild.textContent=b;m.classList.add('la')}
/* ---------- l'état */
let phase='repos',ici='0',file=[],cible=null,vu=0,refus=0,tRefus=0,jeton=0,fin=0,demo=false,panneN=0,dernierGeste=0;
const allume=(k,v)=>BT[k].classList.toggle('on',!!v),rang=n=>+n,va=p=>{phase=p};
const geste=()=>{vu=Date.now();dernierGeste=T()};
function repos(){va('repos');cible=null;fleche(0);affiche(ici,ACCUEIL[0]);const n=soir().vus.length;lcd(n>=16?'Visite complète. L’immeuble est à vous.':n>2?`${n} étages sur 16. Et le reste ?`:'Quel étage ?')}
/* ---------- on touche un bouton */
function presse(k){geste();audio();if(k==='alarme'){bruit('cloche');allume(k,1);setTimeout(()=>allume(k,0),1100);if(phase!=='treize')lcd(pioche('allo',ALLO));return}
  if(k==='ferme'){bruit('bip');allume(k,1);setTimeout(()=>allume(k,0),350);if(phase!=='treize')lcd(pioche('fermer',FERMER));return}
  if(k==='ouvre'){bruit('bip');allume(k,1);setTimeout(()=>allume(k,0),500);if(phase==='ouvert'&&!demo)fin=Math.max(fin,T()+7000*VITE);else if(phase==='repos')appelle(ici==='13'?'0':ici);else if(phase!=='treize')lcd('Entre deux étages ? Mauvaise idée.');return}
  if(phase==='treize')return;if(k==='13'&&!treizePret())return;if(cible===k&&phase!=='ouvert'||file.includes(k)){bruit('bip');return}
  appelle(k)}
function appelle(k){if(file.length>=5){bruit('non');lcd('Un étage à la fois, voyons.',true);return}bruit('bip');allume(k,1);file.push(k);if(demo){fin=0;return}if(phase==='ouvert')fin=Math.min(fin,Math.max(T()+500,t0+3200*VITE));else if(phase==='repos')route()}
/* le 13 se fait prier : deux refus la première fois, un seul ensuite */
function treizePret(){if(T()-tRefus>60000)refus=0;const n=soir().treize?1:2;if(refus>=n){refus=0;return true}bruit('non');lcd(pioche('refus'+Math.min(refus,1),REFUS[Math.min(refus,1)]),true);allume('13',1);setTimeout(()=>{if(!file.includes('13')&&cible!=='13')allume('13',0)},420);secoue(.5,260,3);refus++;tRefus=T();if(phase==='repos')non=setTimeout(()=>{if(phase==='repos')repos()},5000);return false}
async function route(){while(file.length){const k=file.shift();if(k==='13')await treize();else await voyage(k)}repos()}
/* ---------- le voyage */
let mus=RIEN,amb=RIEN;
async function voyage(k,{sans=false}={}){const e=ETAGE(k),d=rang(k)-rang(ici),n=Math.abs(d);cible=k;va('monte');const pretE=prepare(e);
  if(n){fleche(d);if(!sans)lcd(pioche('voyage',VOYAGE));if(G.musique)mus=joue('musique',{v:.5,boucle:true,fondu:.5,depuis:al(0,20)});moteur(.7);secoue(.6,420,3);bruit('cahot',.3);await dors(260);
    const D=(1500+n*330)*(n>9?.86:1);defile(d,900-Math.min(520,n*46));moteur(1.15);
    /* une fois de temps en temps, il s'arrête entre deux étages */
    const panne=!sans&&soir().voyages>3&&++panneN>4&&n>2&&file.length<2&&Math.random()<.22;const de=rang(ici),t1=T();let arr=0;
    while(true){const u=borne((T()-t1-arr)/(D*VITE),0,1),v=u<.5?2*u*u:1-2*(1-u)**2,f=Math.round(de+d*v);if($('num').textContent!==String(f))affiche(f,'');if(u>=1)break;
      if(panne&&!arr&&u>.48){const q=T(),m=pioche('panne',PANNE);panneN=0;bruit('crissement');moteur(0);defile(0);fente.style.opacity=.5;secoue(1.6,700,7);bruit('cahot',.7);mus.vitesse(.55,.8);mus.volume(.18);fleche(0);affiche(f,'Entre deux étages');$('nuit').style.transition='opacity .9s';$('nuit').style.opacity=.5;lcd(m[0],true);await dors(4200);lcd(m[1]);$('nuit').style.opacity=0;mus.vitesse(1,.6);mus.volume(.5);bruit('cahot',.4);secoue(.8,400,4);moteur(1.15);fleche(d);defile(d,700);await dors(700);arr=T()-q}
      await new Promise(r=>setTimeout(r,60))}
    moteur(.6);defile(0);mus.arrete(1.1);mus=RIEN;ici=k;secoue(.8,620,5);bruit('cahot',.42);setTimeout(()=>moteur(0),260);fleche(0)}else ici=k;
  await pretE;bruit('ding',d<0?2:1);allume(k,0);affiche(k,e.nom);const s=soir();s.voyages++;if(!s.vus.includes(k)){s.vus.push(k);if(s.vus.length===16)setTimeout(()=>signe('gagne'),2500)}ecrit('as_soir',S);await dors(420);await ouvert(e,k)}
async function ouvert(e,k,{muet=false,reste=G.reste*1000,dit,fais}={}){const j=++jeton;va('ouvert');scene(e);if(!muet){amb=joue(e.son||e.cle,{v:.9,fondu:.05});bruit('porte',true)}const p=portes(1,1150);fin=T()+(1150+reste)*VITE;if(!muet){dit=dit||pioche('dit'+k,e.dit);fais=fais||pioche('fais'+k,e.fais);cMots=setTimeout(()=>{if(j===jeton)mots(dit);cMots=setTimeout(()=>{if(j===jeton)mots('',fais)},3900*VITE)},1000*VITE);const n=soir().vus.length;lcd(n>=16?'Tous les étages. Bravo.':!S.tire&&GL?'Tirez sur l’image, pour voir.':n===1?'Premier étage visité.':`${n} étages visités sur 16`)}await p;
  /* tant qu'on joue avec l'image, les portes attendent (quarante secondes au plus) */
  const lim=T()+40000;while(T()<fin||(doigt!==null&&T()<lim)||(T()-tTire<3500&&T()<lim&&!file.length&&!demo))await new Promise(r=>setTimeout(r,60));
  jeton++;mots('');amb.arrete(1.2);amb=RIEN;if(!muet)bruit('porte',false);lache();await portes(0,950);eteint();allume(k,0)}
/* ---------- l'étage 13 */
const yeux=$('yeux');const oeil=(o,x)=>{if(o!==undefined)yeux.style.setProperty('--o',o);if(x!==undefined)yeux.style.setProperty('--x',x+'%')};
async function treize(){const s=soir(),vache=!G.peur||s.treize%2===1;va('treize');cible='13';s.treize++;s.voyages++;if(!s.vus.includes('13'))s.vus.push('13');ecrit('as_soir',S);const de=rang(ici),fini=VUES.actif?VUES.charge(vache?'vache':'rex').catch(()=>{}):0;if(B)for(const n of['souffle','rugissement','chute','arrivee','vache','fete'])B.charge(n).catch(()=>{});
  lcd('Très bien. Vous l’aurez voulu.',true);fleche(1);if(G.musique)mus=joue('musique',{v:.5,boucle:true,fondu:.4,depuis:al(0,20)});moteur(.8);secoue(.6,420,3);defile(1,520);const n=Math.max(1,12-de);for(let i=0;i<=n;i++){affiche(Math.min(12,de+i),'');await dors(Math.max(190,1900/n))}
  /* la musique fond, l'immeuble ralentit, la lumière s'en va */
  mus.vitesse(.38,2.4);moteur(.45);defile(1,1500);lcd('Il n’y a pas d’étage 13.');await dors(1500);affiche('--','');await dors(700);bruit('crissement');secoue(1.6,800,7);moteur(0);defile(0);mus.arrete(1.2);mus=RIEN;fleche(0);await dors(500);mach.classList.add('sec');signe('noir');affiche('13','');lcd('');allume('13',0);await dors(1500);
  const so=joue('souffle',{v:1,fondu:.6});await fini;yeux.style.cssText='opacity:0;transform:scale(.5)';oeil(.02,50);bruit('porte',true);await portes(.2,1700);$('nuit').style.opacity=0;await dors(900);
  /* les yeux : ils s'ouvrent, cherchent, clignent, approchent */
  yeux.style.transition='transform 2.6s cubic-bezier(.4,0,.5,1),opacity .2s';yeux.style.opacity=1;oeil(1);await dors(900);oeil(1,28);await dors(650);oeil(1,72);await dors(700);oeil(.05,50);await dors(130);oeil(1);lcd('Ne bougez plus.',true);yeux.style.transform='scale(1.02)';await dors(2300);oeil(.04);await dors(140);oeil(1);await dors(700);oeil(.03);await dors(120);yeux.style.opacity=0;so.arrete(.25);await dors(1250);
  if(vache){mach.classList.remove('sec');lcd('Fausse alerte.');affiche('13','C’était la vache');bruit('ding',1);ici='13';const e=ETAGES['3'];va('treize');scene(e);amb=joue('vache',{v:1,depuis:.55});bruit('porte',true);await portes(1,420);t0=T()-700;mots('C’était elle.');await dors(3600);mots('','Elle attend des excuses.');await dors(4600);mots('');amb.arrete(1);amb=RIEN;await portes(0,950);eteint();ici='12';return}
  /* le cri */
  scene(TREIZE);$('lueur').style.setProperty('--c','#ff1408');joue('rugissement',{v:1.25,fondu:.004});bruit('claque');secoue(3,1500,13);portes(1,170,'cubic-bezier(.1,.9,.2,1)');$('nuit').style.opacity=0;await dors(2300);bruit('claque');await portes(0,240,'cubic-bezier(.6,0,1,.6)');eteint();secoue(2,500,6);
  /* la chute */
  await dors(300);const ch=joue('chute',{v:1.1,fondu:.1});lcd('Vous avez insisté.',true);fleche(-1);defile(-1,210);const D=4300*VITE,t1=T();mach.animate(CALME?[]:Array.from({length:40},(_,i)=>({transform:`translate(${al(-.5,.5)}vmin,${al(-.9,.9)*(1+i/30)}vmin)`})).concat({transform:'none'}),{duration:D});while(T()-t1<D){const u=(T()-t1)/D;affiche(Math.round(12-54*u*u),u>.62?'Aïe':'');await new Promise(r=>setTimeout(r,70))}
  ch.arrete(.1);joue('arrivee',{v:1.2,fondu:.004});defile(0);fleche(0);secoue(4,1100,11);mach.classList.add('noir');affiche('-42','Terminus');lcd('');await dors(1500);mach.classList.remove('sec');await dors(500);mach.classList.remove('noir');$('nuit').style.opacity=0;lcd('L’immeuble vous présente ses excuses.');ici='-2';await dors(1700);
  await voyage('0',{sans:true})}
/* ---------- quand personne ne touche : l'afficheur appelle, et les portes s'entrouvrent sur un étage */
let tAppel=T(),tDemo=T()+26000*VITE,iAppel=0;
setInterval(()=>{if(phase!=='repos'||cache||document.hidden||!$('coulisses').hidden)return;const t=T();if(t-tAppel>4600){tAppel=t;iAppel=(iAppel+1)%ACCUEIL.length;affiche(ici==='13'?'0':ici,ACCUEIL[iAppel])}if(t>tDemo&&t-dernierGeste>22000*VITE)apercu()},400);
async function apercu(){demo=true;const L=Object.keys(ETAGES),k=pioche('demo',L),e=ETAGES[k];va('monte');try{await prepare(e);if(!file.length){affiche(k,e.nom);lcd('Quel étage ?');await ouvert(e,k,{muet:true,reste:6500})}}finally{demo=false;tDemo=T()+42000*VITE;tAppel=T()}if(file.length)route();else repos()}
/* ---------- les doigts */
let doigt=null,tTire=-1e9,dep=null,appui=0;const dansBaie=e=>{const b=baie.getBoundingClientRect();return[(e.clientX-b.left)/b.width,(e.clientY-b.top)/b.height]};
function lache(){doigt=null;VUES.lache()}
$('scene').addEventListener('pointerdown',e=>{e.preventDefault();const b=e.target.closest&&e.target.closest('.b');if(b){b.dataset.p=1;presse(b.dataset.k);return}geste();audio();
  if(baie.contains(e.target)){if(phase==='ouvert'&&!demo&&doigt===null){doigt=e.pointerId;dep=dansBaie(e);tTire=T();VUES.touche(dep[0],dep[1],0,0);if(!soir().tire){S.tire=1;ecrit('as_soir',S)}}else if(phase==='repos'){bruit('cahot',.25);secoue(.35,220,3);lcd('Appuyez sur un étage.');non=setTimeout(()=>{if(phase==='repos')repos()},4000)}else if(demo)fin=0;return}
  const a=$('affiche').getBoundingClientRect();if(e.clientY<a.bottom+8&&e.clientX>a.left&&e.clientX<a.right){clearTimeout(appui);appui=setTimeout(()=>{$('coulisses').hidden=false;regles()},900)}});
addEventListener('pointermove',e=>{if(e.pointerId!==doigt)return;const p=dansBaie(e);tTire=T();vu=Date.now();VUES.touche(p[0],p[1],p[0]-dep[0],p[1]-dep[1])});
const leve=e=>{clearTimeout(appui);if(e.pointerId===doigt){tTire=T();lache()}};addEventListener('pointerup',leve);addEventListener('pointercancel',leve);document.addEventListener('contextmenu',e=>e.preventDefault());
for(const k in BT)BT[k].addEventListener('click',e=>{if(e.detail===0)presse(k)});   /* au clavier seulement : le doigt est déjà passé par pointerdown */
/* ---------- la rotation, les coulisses */
let cache=false;addEventListener('message',e=>{if(e.origin===location.origin&&e.data&&typeof e.data==='object'){if(e.data.geogame==='cache')cache=true;else if(e.data.geogame==='montre'){cache=false;tDemo=T()+20000}}});
window.SURPRISE={occupe:()=>phase!=='repos'&&!demo||file.length>0||!$('coulisses').hidden,get dernier(){return vu},nom:'ascenseur'};
function regles(){for(const e of document.querySelectorAll('[data-regl]'))if(e.type==='checkbox')e.checked=!!G[e.dataset.regl];else e.value=String(G[e.dataset.regl]);const q=soir();$('cNote').textContent=(q.vus.length?q.vus.length+(q.vus.length>1?' étages visités sur 16 ce soir. ':' étage visité sur 16 ce soir. '):'')+'Pour revenir ici : appui long sur l’afficheur, au-dessus des portes. Photos (Flickr, CC BY 2.0) : '+AUTEURS.join(', ')+'. L’espace : NASA, ESA, CSA, STScI.'}
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.regl;if(!k)return;G[k]=e.target.type==='checkbox'?e.target.checked:+e.target.value;ecrit('as_regl',G)});$('cFerme').onclick=()=>{$('coulisses').hidden=true;geste()};$('cZero').onclick=()=>{S={j:jour(),vus:[],treize:0,voyages:0};ecrit('as_soir',S);regles();if(phase==='repos')repos()};
$('cPlein').onclick=()=>{try{document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen({navigationUI:'hide'})}catch(e){}};if(parent!==window)document.querySelector('.lien').hidden=true;
if(P.has('marche')||P.has('appli'))document.documentElement.classList.add('pose');addEventListener('resize',place);place();repos();(document.fonts&&document.fonts.ready||Promise.resolve()).then(()=>{place();if(phase==='repos')repos()});
window.__as={get phase(){return phase},get ici(){return ici},get file(){return[...file]},get cible(){return cible},get demo(){return demo},get ouv(){return ouv},get trames(){return trames},GL,G,soir,presse,scene,peint,portes,lcd,mots,affiche,eteint,ETAGES,TREIZE,cale(t){t0=T()-t*1000;peint()},get B(){return B},apercu,fige(){rafs=0},calme(){tDemo=tAppel=1e12}};
})();
