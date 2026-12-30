/* Le bouton interdit (bouton/), sur les autres écrans de la soirée : ce qu'ils montrent quand quelqu'un appuie sur la tablette du mur.
   Greffé sur ensemble.js (ENSEMBLE.greffe) sans rien y changer. Les dessins et les bruits sont ceux de la tablette (bouton/partage.js, bouton/sons.js).

   L'ORDRE REÇU (par la liaison de regie.js, donc réservé à qui tient la clé de l'hôte)
     {c:'bouton',k,e,d,f,lu}   e : 'noir' (tout s'éteint, des yeux s'ouvrent), 'alarme' (« Quelqu'un a appuyé »), 'final' (cinq secondes de décompte, puis la fête),
                               '' (rien à montrer, seulement les lampes) ; d : la durée en millisecondes, vingt-cinq secondes au plus ; f : le clignotement rapide est
                               permis (réglage de la tablette) ; lu : les étapes d'un signe pour les lampes, si cet écran-ci doit le transmettre
     {c:'bouton',k,x:1}        on arrête tout de suite
   L'ÉTAT PUBLIÉ EN PLUS      bo : cet écran connaît le bouton       lu : il est relié aux lampes
   Un jeu, une alerte, les Oscars, le QR code ou l'approche de minuit sur cet écran : il ne montre rien. Rien ne dure : chaque écran s'arrête seul. */
(()=>{
const E=window.ENSEMBLE;if(!E||typeof DESSINS==='undefined'||typeof BRUITS==='undefined')return;
const TAILLE=1280,RANG={salon:0,tele:1,tout:2,sol:3};let cours=null,vu='',BR=null,acBR=null;
const s=document.createElement('style');s.textContent=`#bt{position:fixed;inset:0;z-index:18;background:#000;opacity:0;transition:opacity .25s;overflow:hidden;font-family:"Bricolage",system-ui,sans-serif;color:#fff;pointer-events:none}#bt.la{opacity:1}
#bt canvas{position:absolute;inset:0;width:100%;height:100%}#bt .m{position:absolute;left:4%;right:4%;top:50%;transform:translateY(-50%);text-align:center;font-weight:800;font-stretch:78%;font-size:min(13vw,24vh);line-height:.98;text-wrap:balance;text-shadow:0 .04em .3em #000a}
#bt .m small{display:block;font-size:.3em;font-weight:600;font-stretch:100%;line-height:1.25;margin-top:.5em}#bt.sol .m{top:24%;font-size:min(9vw,16vh)}#bt.sol .m.dos{top:76%;transform:translateY(-50%) rotate(180deg)}#bt .e{position:absolute;inset:0;background:#ff2a10;opacity:0}`;document.head.append(s);
const occupe=()=>{try{return(E.jeu&&!(window.__ensemble&&__ensemble.etat().v.deco))||E.qr||(E.role==='tele'&&E.vue==='oscars/')||!!(window.ALERTES&&ALERTES.cours)||!!(window.MINUIT&&MINUIT.cours&&/^(approche|minute|dix|fete)$/.test(MINUIT.cours.ph))}catch(e){return false}};
/* un seul écran sonne : le mieux placé de ceux dont le son est ouvert */
const sonneur=()=>{if(!E.ac||E.ac.state!=='running')return false;const r=RANG[E.role]??9;return!E.autres.some(e=>e.bo&&e.son&&Date.now()-e.vu<9e3&&((RANG[e.r]??9)<r||((RANG[e.r]??9)===r&&e.id<E.sid)))};
function bruit(n,...a){if(!cours||!cours.sonne)return;try{if(!BR||acBR!==E.ac){acBR=E.ac;const g=E.ac.createGain();g.gain.value=.75;g.connect(E.ac.destination);BR=BRUITS(E.ac,g);cours.g=g}BR[n](...a)}catch(e){}}
function ferme(){const c=cours;if(!c)return;cours=null;cancelAnimationFrame(c.raf);clearInterval(c.te);clearTimeout(c.fin);for(const t of c.t)clearTimeout(t);if(c.x&&BR&&c.g){try{c.g.gain.linearRampToValueAtTime(.0001,E.ac.currentTime+.1)}catch(e){}BR=null}c.el.classList.remove('la');setTimeout(()=>c.el.remove(),450);E.publie()}
function mots(t,p){for(const m of cours.el.querySelectorAll('.m')){m.textContent=t;if(p){const s=document.createElement('small');s.textContent=p;m.append(s)}}}
function montre(o){if(cours)ferme();const el=document.createElement('div');el.id='bt';el.className=E.role==='sol'?'sol':'';el.innerHTML='<canvas></canvas><div class="e"></div><div class="m"></div>'+(E.role==='sol'?'<div class="m dos"></div>':'');document.body.append(el);
  const cv=el.querySelector('canvas'),L=innerWidth,H=innerHeight,q=Math.min(1,TAILLE/Math.max(L,H)),c=cv.getContext('2d'),d=Math.max(1500,Math.min(25000,+o.d||8000));cv.width=Math.round(L*q);cv.height=Math.round(H*q);
  const C=cours={el,t:[],raf:0,sonne:sonneur(),k:o.k,e:o.e},plus=(ms,f)=>C.t.push(setTimeout(()=>{if(cours===C)f()},ms));el.offsetWidth;el.classList.add('la');C.fin=setTimeout(()=>{if(cours===C)ferme()},d);let f=()=>{};
  /* le clignotement rapide : seulement si la tablette le permet ; sinon une lueur lente */
  const eclairs=(ms,co,k)=>{const e=el.querySelector('.e');e.style.background=co;if(!o.f){e.style.transition='opacity .7s';e.style.opacity=k*.35;plus(800,()=>{e.style.opacity=0});return}let b=0;const fin=performance.now()+ms;clearInterval(C.te);C.te=setInterval(()=>{if(performance.now()>fin){clearInterval(C.te);e.style.opacity=0;return}b^=1;e.style.opacity=b?k:0},71)};
  if(o.e==='noir'){const g=Math.random()*999|0;let x=0,y=0,vx=0,vy=0,pr=0;bruit('noir',Math.max(3,d/1000-1.5));f=(t,dt)=>{if(t>pr){pr=t+.8+Math.random()*1.5;vx=(Math.random()-.5)*2;vy=(Math.random()-.5)}const k=1-Math.exp(-dt*11);x+=(vx-x)*k;y+=(vy-y)*k;if(t>1.6)DESSINS.yeux(c,L,H,t-1.6,{x,y,ouvert:Math.min(1,Math.max(0,(d/1000-.5-t)*4)),graine:1+g,paires:8})}}
  else if(o.e==='alarme'){el.style.background='#1a0402';mots('Quelqu’un a appuyé.','Son doigt est encore sur la tablette du salon.');bruit('sirene',Math.min(11,d/1000),.11);f=t=>DESSINS.rayons(c,L,H,t,{k:.85});eclairs(1300,'#ff2a10',.4);plus(3600,()=>eclairs(1300,'#ff2a10',.4));plus(7200,()=>eclairs(1300,'#ff2a10',.4))}
  else{el.style.background='#12060a';let K=null,n=0;mots('5');bruit('tambour',5);for(let i=1;i<5;i++)plus(i*1000,()=>mots(String(5-i)));plus(5000,()=>mots('…'));
    plus(5300,()=>{mots('Le bouton a gagné.','Vous n’avez aucune volonté.');bruit('boum');eclairs(900,'#fff',.7);K=[DESSINS.confettis(200,L,H)]});plus(5700,()=>bruit('fanfare'));for(const[m,x]of[[8200,.2],[11000,.8],[14000,.5]])plus(m,()=>K&&K.push(DESSINS.confettis(120,L,H,{x:L*x,y:H*.7})));plus(12500,()=>mots('Levez votre verre.','Même vous, là-bas, qui n’avez rien fait.'));
    f=(t,dt)=>{if(K)K=K.filter(k=>k.peint(c,dt))}}
  const t0=performance.now();let tp=t0;const image=T=>{if(cours!==C)return;C.raf=requestAnimationFrame(image);const dt=Math.min(.06,Math.max(0,(T-tp)/1000));tp=T;c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);c.setTransform(q,0,0,q,0,0);try{f(Math.max(0,(T-t0)/1000),dt)}catch(e){console.warn(e)}};C.raf=requestAnimationFrame(image);E.publie()}
/* le jeton de l'écran a déjà été vérifié (ensemble.js) ; les lampes passent même si cet écran est occupé à autre chose qu'un jeu */
E.greffe({etat:()=>({bo:1,lu:window.LUM&&LUM.vivant?1:0}),ordre(o){if(o.c!=='bouton'||typeof o.k!=='string')return;if(o.x){if(cours&&cours.k===o.k)ferme();return}if(o.k===vu)return;vu=o.k;const non=occupe();
  if(Array.isArray(o.lu)&&window.LUM&&!non)try{LUM.signe(o.lu.slice(0,10))}catch(e){}if(/^(noir|alarme|final)$/.test(o.e)&&!non&&E.role&&E.pret)montre(o)}});
/* une alerte ou minuit arrive par-dessus : on s'efface */
setInterval(()=>{if(cours&&occupe())ferme()},500);
window.__boutonE={get cours(){return cours&&{e:cours.e,k:cours.k,sonne:cours.sonne}},montre,ferme,occupe};
})();
