/* Le bouton interdit : les bêtises. Une fonction async par bêtise, dans EFFETS ; pour en ajouter une, l'écrire ici, lui donner un poids dans PETITES (bouton.js)
   et un nom dans la liste « Essayer ». Voir la tête de bouton.js pour J (dit, attend, appui, bouge, son, peint…).
     .court       elle rend la main tout de suite : l'appui suivant est possible pendant qu'on lit encore
     .sansCompte  les appuis qu'elle attend ne comptent pas dans le total (on se bat contre la cloche, pas contre le bouton)
   LES LAMPES : toujours un signe (liaison.js), jamais un état à défaire. Étapes {c couleur, l clarté, f fondu, d tenue}, dix au plus, trente secondes en tout. */
'use strict';
const EFFETS=(()=>{const{$,hasard,geo}=J,T_=TEXTES,g=()=>J.geo,B=J.B;
/* un gage, au tirage : on ne retombe pas sur les douze derniers */
const vus=[];function gage(genre){const L=GAGES.map((x,i)=>i).filter(i=>!vus.includes(i)&&(!genre||GAGES[i][0]===genre)),i=hasard(L.length?L:GAGES.map((x,i)=>i));vus.unshift(i);vus.length=Math.min(vus.length,12);const[q,t,p]=GAGES[i];J.dit(t,{titre:POUR[q],pose:p,dure:J.lecture(t)+5});return i}
const clone=k=>{const c=B.cloneNode(true);c.removeAttribute('id');c.classList.add('clone');c.classList.remove('respire');c.style.cssText=getComputedStyle(B).position?'position:absolute;left:'+g().cx+'px;top:'+g().cy+'px;width:'+g().b+'px;height:'+g().b+'px;margin:'+(-g().b/2)+'px 0 0 '+(-g().b/2)+'px;padding:0;border:0;background:none;border-radius:50%;':'';c.setAttribute('aria-label','Un bouton');B.after(c);return c};

/* ---------- il supplie ---------- */
async function supplie(){const n=J.E.n,f=J.G.final,r=n%f,M=J.minuit();
  if(M&&M.avant)return J.dit(hasard(T_.minuitPas),{dure:4});
  if(M===null||M.apres>20){const d=new Date(J.mt());if(d.getMonth()===0&&d.getDate()===1&&J.E.an!==d.getFullYear()){J.E.an=d.getFullYear();J.garde();return J.dit(T_.premier.map(x=>x.replace('%a',J.E.an)),{dure:7})}}
  if(n<=3)return J.dit(T_.debut[Math.max(0,n-1)]);if(r===f-10)return J.dit(T_.bientot,{dure:7});if(r===f-1){J.son('gong');return J.dit(T_.veille,{ton:'rouge',dure:14})}
  const v=J.nerfs,L=v>.66?T_.vexe:v>.33?T_.agace:T_.poli;let t;do t=hasard(L);while(t===supplie.d);supplie.d=t;if(v>.66){J.secoue();J.son('buzz')}J.dit(t,{ton:v>.66?'rouge':''})}
supplie.court=true;

async function gages(){J.son('gong');gage()}
gages.court=true;

/* ---------- il fuit ---------- */
async function fuit(){B.style.zIndex=6;J.dit(hasard(T_.fuitDebut),{dure:30});B.classList.remove('respire');const{b,cx,cy}=g(),k=.8;let n=0,x=cx,y=cy,pris=false;
  /* ailleurs, loin du doigt, et sans sortir de l'écran */
  const va=e=>{const m=b*k*.62;let q=null,md=-1;for(let i=0;i<14;i++){const a=m+Math.random()*(J.L-2*m),o=m+Math.random()*(J.H-2*m),d=Math.min(Math.hypot(a-x,o-y),Math.hypot(a-(e?e.clientX:x),o-(e?e.clientY:y))*1.2);if(d>md){md=d;q=[a,o]}}[x,y]=q;J.bouge(x,y,{k,rot:(Math.random()-.5)*50,ms:260});J.son('hop')};
  const but=4+Math.floor(Math.random()*3);await J.attend(700);va();
  J.fuite=e=>{n++;if(n>=but){J.fuite=null;pris=true;return false}va(e);if(n%2)J.dit(hasard(T_.fuit),{dure:30});return true};
  /* il ne tient pas en place, et il se lasse */
  for(let i=0;i<9&&!pris;i++){const r=await J.appui(1900);if(r)break;if(!pris&&i%2)va()}
  J.fuite=null;if(pris){await J.attend(250);J.chezLui({ms:600});J.dit(hasard(T_.fuitFin));await J.attend(700);return gage('toi')}
  J.chezLui({ms:700});J.dit(T_.fuitLasse);await J.attend(900)}

/* ---------- il se dédouble : le vrai s'allume une fois, puis tout se mélange ---------- */
async function double(){J.mur.classList.add('banniere');J.dit(hasard(T_.double),{dure:60});const{cx,cy,b}=g(),k=J.debout?.62:.66,D=J.debout?[[.27,.42],[.73,.42],[.5,.74]]:[[.18,.64],[.5,.64],[.82,.64]],P=D.map(([a,o])=>[J.L*a,J.H*o]);B.classList.remove('respire');
  const N=[B,clone(),clone()],ou=[0,1,2].sort(()=>Math.random()-.5);await J.attend(400);J.son('hop');N.forEach((e,i)=>J.bouge(...P[ou[i]],{k,ms:500},e));await J.attend(700);
  B.classList.add('respire');await J.attend(1500);B.classList.remove('respire');await J.attend(300);
  const tours=6+Math.floor(Math.random()*3);for(let i=0;i<tours;i++){const a=Math.floor(Math.random()*3),c=(a+1+Math.floor(Math.random()*2))%3,ms=Math.max(250,480-i*32);[ou[a],ou[c]]=[ou[c],ou[a]];J.son('glisse');for(const j of[a,c])J.bouge(...P[ou[j]],{k,ms,courbe:'ease-in-out'},N[j]);await J.attend(ms+50)}
  J.dit(T_.doubleQui,{dure:60});for(const c of N.slice(1))c.addEventListener('pointerdown',e=>{e.preventDefault();c.dataset.etat='3';setTimeout(()=>{c.dataset.etat='0'},260);J.son('clac');J.sonne(c)});
  const r=await J.appui(15000);await J.attend(350);const perdu=r&&r!=='bouton';B.classList.add('respire');
  if(!r)J.dit(T_.doubleLasse);else if(perdu){J.son('non');r.classList.add('boude');J.dit(hasard(T_.doubleNon),{ton:'rouge'})}else{J.son('oui');J.dit(hasard(T_.doubleOui),{ton:'vert'})}
  await J.attend(2200);for(const c of N.slice(1)){J.bouge(cx,cy,{k:.3,ms:420},c);c.style.opacity=0}J.chezLui({ms:500});await J.attend(550);J.mur.classList.remove('banniere');if(perdu)gage('toi')}

/* ---------- il se déguise en gentil bouton vert ---------- */
async function deguise(){B.classList.remove('respire');J.bouge(g().cx,g().cy,{k:.9,rot:180,ms:350});await J.attend(330);B.classList.add('vert');J.bouge(g().cx,g().cy,{rot:360,ms:350});J.son('oui');$('ruban').hidden=false;J.dit(hasard(T_.deguise),{ton:'vert',dure:60});await J.attend(360);B.style.transition='none';B.style.transform='';
  const r=await J.appui(22000);if(!r){B.classList.remove('vert');$('ruban').hidden=true;J.dit(T_.deguiseLasse);return}
  await J.attend(160);J.son('buzz');B.classList.remove('vert');$('ruban').hidden=true;J.secoue();J.eclairs(700,'#ff2a10',.5);J.dit(hasard(T_.deguisePris),{ton:'rouge',dure:5});await J.attend(3600);gage(hasard(['toi','aveu']))}

/* ---------- les questions ---------- */
async function annule(){const L=T_.annule.slice(1).sort(()=>Math.random()-.5).slice(0,2);$('ecran').classList.add('dessus');
  for(const[q,a,b]of[T_.annule[0],...L]){const C=[a,b];if(Math.random()<.5)C.reverse();J.son('bip');J.dit(q,{dure:60,choix:C.map(x=>[x,()=>{J.son('tic');J.sonne(x)}])});const r=await J.appui(14000);if(!r)break;await J.attend(200)}
  J.dit('Un instant…',{dure:20});await J.attend(1600);J.son('buzz');J.dit(hasard(T_.annuleFin));await J.attend(2600);if(Math.random()<.5)gage('aveu')}

/* ---------- il boude ---------- */
async function boude(){B.classList.remove('respire');B.classList.add('boude');J.bouge(g().cx,g().cy,{k:.88,ms:500});J.son('clang');let n=10,t=0,p='';
  while(n>0){J.dit([p||T_.boude[0],T_.boude[1].replace('%d',n)],{dure:30});const r=await J.appui(1000);if(r){if(t<5){n+=3;t++;p=hasard(T_.boudePlus)}J.son('non');J.secoue();await J.attend(300)}else{n--;if(n<4)J.son('tic')}}
  B.classList.remove('boude');B.classList.add('respire');J.chezLui({ms:500});J.son('hop');J.dit(hasard(T_.boudeFin));await J.attend(900)}

/* ---------- la cloche de verre ---------- */
async function cloche(){const c=$('cloche'),{cx,cy,p}=g();c.hidden=false;c.style.opacity='';c.className='haut';c.offsetWidth;await J.attend(60);c.className='';await J.attend(440);J.son('pose');J.son('tinte');J.secoue();J.dit(hasard(T_.cloche),{dure:40});
  let n=0;const F=[];while(n<6){const r=await J.appui(12000);if(!r)break;n++;if(n===6)break;J.son(n<3?'tinte':'fele');c.classList.remove('toc');c.offsetWidth;c.classList.add('toc');
    if(n>=2){const R=p*.31,a=Math.random()*6.28,k=DESSINS.fissures(R*2,R*2,R+Math.cos(a)*R*.5,R+Math.sin(a)*R*.5,n*31+Math.random()*99|0);F.push(k);J.peint('fele',x=>{x.save();x.beginPath();x.arc(cx,cy-p*.03,R,0,7);x.clip();x.globalAlpha=.75;for(const f of F)x.drawImage(f,cx-R,cy-p*.03-R);x.restore()})}
    J.dit(T_.clocheCoups[n-1],{dure:40})}
  if(n<6){J.peint('fele');c.classList.add('haut');J.dit(T_.clocheLasse);await J.attend(700);return}
  /* elle vole en éclats */
  J.son('casse');J.secoue();J.vibre([60,40,120]);J.eclairs(300,'#fff',.6);c.hidden=true;J.peint('fele');const m=Math.min(J.L,J.H),E=[];for(let i=0;i<70;i++){const a=Math.random()*6.28,d=p*.3*Math.sqrt(Math.random()),v=m*(.3+Math.random()*1.2);E.push({x:cx+Math.cos(a)*d,y:cy+Math.sin(a)*d,vx:Math.cos(a)*v,vy:Math.sin(a)*v-m*.35,a:0,va:(Math.random()-.5)*14,s:m*(.012+Math.random()*.045),q:[0,1,2].map(()=>.5+Math.random()*.7),l:.25+Math.random()*.5})}
  J.peint('eclats',(x,dt)=>{let la=false;for(const e of E){if(e.y>J.H+60)continue;la=true;e.vy+=m*2.4*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;e.a+=e.va*dt;x.save();x.translate(e.x,e.y);x.rotate(e.a);x.beginPath();e.q.forEach((q,i)=>{const b=i*2.09;x[i?'lineTo':'moveTo'](Math.cos(b)*e.s*q,Math.sin(b)*e.s*q)});x.closePath();x.fillStyle='rgba(205,232,240,'+e.l*(.6+.4*Math.sin(e.a*2))+')';x.fill();x.strokeStyle='rgba(255,255,255,.8)';x.lineWidth=1.2;x.stroke();x.restore()}return la});
  J.dit(hasard(T_.clocheCasse));await J.attend(3000)}
cloche.sansCompte=true;

/* ---------- la fausse panne : l'écran se fend, le compte à rebours… et rien ---------- */
async function panne(){J.son('gresille');J.eclairs(600,'#dff4ff',.55,9);J.mur.classList.add('tremble');await J.attend(600);J.mur.classList.remove('tremble');
  const F=[],fend=(x,y,g)=>F.push(DESSINS.fissures(J.L,J.H,x,y,g));fend(g().cx+g().d*.12,g().cy-g().d*.08,Math.random()*1e5|0);let a=1;J.peint('fissures',c=>{c.globalAlpha=a;for(const f of F)c.drawImage(f,0,0);c.globalAlpha=1});J.son('casse');J.secoue();J.vibre([80,40,80]);J.noir(.42,.1);$('ecran').classList.add('dessus');B.classList.remove('respire');await J.attend(900);
  let t=0;for(let n=10;n>0;n--){J.dit([t?T_.panneTouche[(t-1)%3]:T_.panne[0],T_.panne[1].replace('%d',n)],{ton:'rouge',dure:20});J.son('bip');const r=await J.appui(1000);if(r&&t<3){t++;fend(J.L*(.15+Math.random()*.7),J.H*(.2+Math.random()*.6),Math.random()*1e5|0);J.son('casse');J.secoue();J.eclairs(250,'#dff4ff',.5)}}
  J.dit('0',{ton:'rouge',dure:20});await J.attend(2600);for(let i=0;i<10;i++){a-=.1;await J.attend(45)}J.peint('fissures');J.noir(0,.5);J.son('oui');J.dit(hasard(T_.panneFin));await J.attend(2500)}

/* ---------- le noir total : la tablette, les autres écrans, les lampes ; dix secondes, et tout revient ---------- */
const NOIR=d=>[{l:0,f:.25,d},{c:'#fff1dc',l:.9,f:.6,d:1}];
function yeuxIci(o){const S={x:0,y:0,ouvert:1};let vx=0,vy=0,tp=0;const suit=e=>{vx=(e.clientX/J.L-.5)*2;vy=(e.clientY/J.H-.5)*2;tp=performance.now()+1600};J.mur.addEventListener('pointerdown',suit);J.mur.addEventListener('pointermove',suit);let pr=0;
  J.peint('yeux',(c,dt,t)=>{if(performance.now()>tp&&t>pr){pr=t+.7+Math.random()*1.3;vx=(Math.random()-.5)*2;vy=(Math.random()-.5)*1.2}const k=1-Math.exp(-dt*11);S.x+=(vx-S.x)*k;S.y+=(vy-S.y)*k;DESSINS.yeux(c,J.L,J.H,t,{...o,...S})});return{ferme(){S.ouvert=0;J.mur.removeEventListener('pointerdown',suit);J.mur.removeEventListener('pointermove',suit);J.peint('yeux')}}}
async function noir(){J.dit(hasard(T_.noirAvant),{dure:30});B.classList.remove('respire');await J.attend(1300);
  /* les néons lâchent */
  J.son('gresille');J.eclairs(550,'#000',.85,9);await J.attend(560);J.son('saute');LIAISON.lance({e:'noir',d:10000/J.VITE,lu:NOIR(9.6)});J.noir(1,.08);J.mur.classList.add('sansCompteur');$('ecran').style.opacity=0;await J.attend(1500);J.son('noir',8);
  const Y=yeuxIci({graine:1+(Math.random()*999|0),paires:6,haut:.27});await J.attend(2300);$('ecran').classList.add('dessus');$('ecran').style.opacity='';J.mur.classList.add('banniere');J.dit(hasard(T_.noirYeux),{ton:'noir',dure:30});await J.attend(3600);$('ecran').style.opacity=0;await J.attend(2100);
  Y.ferme();J.son('rallume');J.mur.classList.remove('banniere','sansCompteur');J.noir(0,.35);$('ecran').style.opacity='';J.dit(hasard(T_.noirApres));B.classList.add('respire');await J.attend(2500)}

/* ---------- l'alarme générale : quelqu'un a appuyé ---------- */
const ROUGE=[0,1,2,3,4].flatMap(()=>[{c:'#ff3a1e',l:1,f:.3,d:.75},{c:'#ff3a1e',l:.15,f:.3,d:.75}]);
async function alarme(){const D=11500,y=$('gyro');LIAISON.lance({e:'alarme',d:D/J.VITE,lu:ROUGE});y.hidden=false;y.className='haut';y.offsetWidth;await J.attend(40);y.className='';J.son('sirene',D/1000);J.noir(.5,.3);$('ecran').classList.add('dessus');J.mur.classList.add('sansCompteur');J.dit(T_.denonce,{ton:'rouge',dure:40});
  J.peint('rayons',(c,dt,t)=>DESSINS.rayons(c,J.L,J.H,t,{y:J.H*.12,k:Math.min(1,t*2)}));J.vibre([200,150,200,150,200]);await J.attend(500);
  for(let i=0;i<3;i++){J.eclairs(1300,'#ff2a10',.42,7);await J.attend(3600)}J.peint('rayons');y.className='haut';J.noir(0,.5);$('ecran').classList.remove('dessus');J.mur.classList.remove('sansCompteur');J.dit(T_.denonceFin[0],{dure:20});await J.attend(2800);gage(hasard(['toi','aveu','voisin']))}

/* ---------- la bougie : on souffle, et toute la maison s'éteint. Puis elle se rallume toute seule. ---------- */
async function bougie(){const N=$('nuit'),oui=$('nOui'),micro=J.G.micro!==false;for(const[i,n]of[[oui,'oui'],[$('nNon'),'non']])if(!i.getAttribute('src'))i.src='img/bougie-'+n+'.webp';await Promise.race([Promise.all([oui.decode?.().catch(()=>0),$('nNon').decode?.().catch(()=>0)]),J.attend(3000)]);
  /* le bouton rentre, le panneau s'ouvre en deux */
  B.classList.remove('respire');B.classList.add('niche');J.son('clang');await J.attend(500);N.hidden=false;const fl=FLAMME.ouvre($('flamme'));let k=1,vise=1,vent=0,raf=0,t0=performance.now(),tp=t0,rafale=0;
  const image=T=>{if(N.hidden)return;raf=requestAnimationFrame(image);const dt=Math.min(.06,(T-tp)/1000);tp=T;const f=SOUFFLE.etat.force;rafale+=((vise?f:0)-rafale)*(1-Math.exp(-dt*9));vent+=((Math.sin(T/700)*.05+rafale*.95)-vent)*(1-Math.exp(-dt*12));k+=(vise*(1-rafale*.45)-k)*(1-Math.exp(-dt*(vise?5:16)));FLAMME.peint((T-t0)/1000,k<.02?0:k,vent);oui.style.opacity=vise?(.93+.05*Math.sin(T/170)+.03*Math.sin(T/71))*Math.max(.35,k):0};raf=requestAnimationFrame(image);
  J.mur.classList.add('ouvert');J.son('glisse');J.dit('…',{dure:60});await J.attend(1300);
  const ecoute=micro&&await Promise.race([SOUFFLE.ouvre(),J.attend(6000).then(()=>false)]);SOUFFLE.sur=()=>J.sonne('souffle');const m=$('meche'),pince=e=>{e.preventDefault();J.sonne('doigt')};m.onpointerdown=pince;m.onclick=e=>{if(e.detail===0)J.sonne('doigt')};
  J.dit(ecoute?T_.bougie:T_.bougieDoigts,{dure:90});let r=await J.appui(12000);if(!r){J.dit(ecoute?hasard(T_.bougieAide):T_.bougieAideDoigts,{dure:90});r=await J.appui(12000)}
  /* dans le vacarme, le micro peut ne pas reconnaître un souffle : les doigts marchent toujours */
  if(!r){J.dit(T_.bougiePince,{dure:90});r=await J.appui(13000)}
  const fume=()=>{const P=[];let n=0;J.peint('fumee',(c,dt,t)=>{n+=dt*(t<3.4?16:0);while(n>1){n--;P.push({x:g().cx+J.geoB().w,y:J.geoB().y,a:0,s:3,v:Math.random()*6})}let la=t<3.5;for(const p of P){p.a+=dt;if(p.a>3.6)continue;la=true;p.y-=J.H*.13*dt;p.x+=Math.sin(p.a*2.1+t*.5+p.v*.12)*J.H*.028*dt;p.s+=J.H*.016*dt;const f=Math.min(1,p.a*4)*Math.max(0,1-p.a/3.6)*.15,q=c.createRadialGradient(p.x,p.y,0,p.x,p.y,p.s);q.addColorStop(0,'rgba(190,205,225,'+f+')');q.addColorStop(1,'rgba(190,205,225,0)');c.fillStyle=q;c.fillRect(p.x-p.s,p.y-p.s,p.s*2,p.s*2)}return la})};
  const fait=!!r;for(let fois=0;r&&fois<2;fois++){vise=0;const d=fois?5:8;J.son('souffle');if(!fois)J.son('saute');const maison=LIAISON.lance({e:'noir',d:d*1000/J.VITE,lu:[{l:0,f:.25,d:d-.4},{c:'#ff9a3c',l:.75,f:.5,d:2.5}]});fume();J.dit('',{dure:90});await J.attend(1400);if(!fois)J.son('noir',5.5);J.dit(fois?T_.bougieEncore:maison?T_.bougieSouffle:T_.bougieSeule,{ton:'noir',dure:90});await J.attend(d*1000-1500);
    /* elle se rallume */
    vise=1;k=.1;J.son('allume');J.dit(hasard(T_.bougieRevient),{dure:60});await J.attend(600);r=fois?null:await J.appui(6500)}
  if(!fait)J.dit(T_.bougieLasse,{dure:8});
  SOUFFLE.sur=null;SOUFFLE.ferme();await J.attend(1800);J.mur.classList.remove('ouvert');J.son('glisse');await J.attend(1300);cancelAnimationFrame(raf);N.hidden=true;J.son('pose');B.classList.remove('niche');B.classList.add('respire');await J.attend(600)}
bougie.sansCompte=true;
/* le haut de la mèche, à l'écran : d'où part la fumée */
J.geoB=()=>{const f=$('flamme').getBoundingClientRect();return{y:f.bottom-f.height*.03,w:f.left+f.width/2-J.geo.cx}};

/* ---------- le grand final ---------- */
const FETE=[{c:'#ffb030',l:.12,f:1,d:5.2},{c:'#ffffff',l:1,f:.25,d:.5},...['#ffcf50','#ff5f9e','#3cc8ff','#5dff8a','#ff9a3c','#b388ff','#ffcf50'].map(c=>({c,l:1,f:.5,d:1.5})),{c:'#ffe2b0',l:.9,f:1,d:2}];
async function final(){const E=J.E;J.mur.classList.add('sansCompteur');J.dit(T_.final,{ton:'rouge',dure:60});B.classList.remove('respire');J.son('gong');await J.attend(3000);
  LIAISON.lance({e:'final',d:20000/J.VITE,lu:FETE});J.noir(.55,1);$('ecran').classList.add('dessus');J.mur.classList.add('tremble');J.son('tambour',5.2);for(let n=5;n>0;n--){J.dit(String(n),{ton:'rouge',dure:10});J.son('bip');await J.attend(1000)}J.dit('…',{ton:'rouge',dure:10});await J.attend(250);
  J.mur.classList.remove('tremble');J.son('boum');J.vibre([300,80,300]);J.eclairs(900,'#fff',.8,8);J.noir(0,.1);J.secoue();B.style.zIndex=8;J.bouge(g().cx,-g().b,{rot:540,k:1.2,ms:700,courbe:'cubic-bezier(.2,.7,.6,1)'});
  let C=DESSINS.confettis(190,J.L,J.H,{x:g().cx,y:g().cy}),v=0;J.peint('conf',(c,dt,t)=>{if(v<2&&t>2.6*(v+1)){v++;const A=C,Z=DESSINS.confettis(110,J.L,J.H,{x:J.L*(v===1?.8:.25),y:J.H*.7});C={peint:(c,dt)=>{const a=A.peint(c,dt),z=Z.peint(c,dt);return a||z}}}return C.peint(c,dt)||v<2});
  await J.attend(300);J.son('fanfare');J.dit(T_.finalBoum,{dure:60});await J.attend(5200);
  const h=Object.entries(E.h).sort((a,b)=>b[1]-a[1])[0],d=new Date(E.p||J.mt());if(h)J.dit([T_.bilan[0].replace('%h',h[0]+' h'),T_.bilan[1].replace('%p',d.getHours()+' h '+String(d.getMinutes()).padStart(2,'0'))],{dure:60});await J.attend(5000);J.dit(T_.finalTrinque,{pose:'toast',dure:60});await J.attend(6500);
  /* il retombe du plafond */
  B.style.transition='none';B.style.transform='translate(0,'+(-g().cy-g().b)+'px)';B.offsetWidth;J.bouge(g().cx,g().cy,{ms:520,courbe:'cubic-bezier(.5,0,.9,.6)',rot:.01});await J.attend(520);J.son('pose');J.secoue();J.dit(T_.finalRetour,{dure:9});await J.attend(700)}

return{supplie,gage:gages,fuit,double,deguise,annule,boude,cloche,panne,noir,alarme,bougie,final}})();
