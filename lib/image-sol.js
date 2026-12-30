/* Réglage de l'image, commun à tous les jeux du site : taille, place, rotation, demi-tour et quatre coins.
   Les coins (fractions de l'écran : haut gauche, haut droit, bas droit, bas gauche) sont gardés dans ce navigateur.
   Dans une page de jeu : <script src="../lib/image-sol.js"></script> en premier, et un <button data-image-sol>.
   Toute la page (<body>) est redressée. Attribut data-mode du script :
     menu   : la page ouvre le réglage mais n'est pas redressée ;
     manuel : la page redresse elle-même son image, voir IMAGE_SOL.suit(fonction). Touche I : ouvrir le réglage.

   Où est l'image : au sol (d'origine) ou au mur, sur une télé ou avec un projecteur mural. Le choix se fait à l'accueil
   Geogame et il est gardé dans ce navigateur (geogame_ecran). ?ecran=mur ou ?ecran=sol l'impose à une page, pour un essai.
   Les jeux lisent window.ECRAN.mur : au mur, tout le monde regarde du même côté, donc plus de texte retourné pour ceux
   d'en face, et les consignes ne parlent plus du sol. Chaque lieu garde son propre réglage des coins. */
(()=>{
const LIEU=(()=>{const p=new URLSearchParams(location.search).get('ecran');if(p==='mur'||p==='sol')return p;try{return localStorage.getItem('geogame_ecran')==='mur'?'mur':'sol'}catch(e){return'sol'}})(),AU_MUR=LIEU==='mur';
window.ECRAN={lieu:LIEU,mur:AU_MUR,sol:!AU_MUR,
  /* le mot juste selon le lieu : ECRAN.dit('au sol','à l’écran') */
  dit:(sol,mur)=>AU_MUR?mur:sol,
  choisit(l){try{localStorage.setItem('geogame_ecran',l==='mur'?'mur':'sol')}catch(e){}}};
document.documentElement.dataset.ecran=LIEU;
const CLE=AU_MUR?'image_mur':'image_sol',MODE=document.currentScript?.dataset.mode||'auto',PLEIN=[[0,0],[1,0],[1,1],[0,1]],NS='http://www.w3.org/2000/svg';
const copie=q=>q.map(p=>[p[0],p[1]]),suivis=[];
/* homographie : le rectangle w × h vers les quatre coins */
function homog(q,w,h){const[[x0,y0],[x1,y1],[x2,y2],[x3,y3]]=q,a1=x1-x2,a2=x3-x2,sx=x0-x1+x2-x3,b1=y1-y2,b2=y3-y2,sy=y0-y1+y2-y3,D=a1*b2-a2*b1||1e-9,g=(sx*b2-a2*sy)/D,k=(a1*sy-sx*b1)/D;
  return[(x1-x0+g*x1)/w,(x3-x0+k*x3)/h,x0,(y1-y0+g*y1)/w,(y3-y0+k*y3)/h,y0,g/w,k/h]}
const point=(H,u,v)=>{const w=H[6]*u+H[7]*v+1;return w>.02?[(H[0]*u+H[1]*v+H[2])/w,(H[3]*u+H[4]*v+H[5])/w]:[9,9]};
/* une forme est gardée si elle tient dans l'écran, reste convexe et n'est pas minuscule */
function valide(q){if(!Array.isArray(q)||q.length!==4)return false;let aire=0;
  for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4],c=q[(i+2)%4];if(!Array.isArray(a)||!a.every(v=>v>=-1e-6&&v<=1+1e-6)||!b||!c)return false;
    if((b[0]-a[0])*(c[1]-b[1])-(b[1]-a[1])*(c[0]-b[0])<.012)return false;aire+=a[0]*b[1]-b[0]*a[1]}
  return aire/2>.05}
const net=q=>q.map(p=>p.map(v=>Math.min(1,Math.max(0,+v.toFixed(5)))));
function lit(){try{const q=JSON.parse(localStorage.getItem(CLE));if(valide(q))return net(q)}catch(e){}return copie(PLEIN)}
let Q=lit();
const matrice=(q,w,h)=>{if(q.every((p,i)=>p[0]===PLEIN[i][0]&&p[1]===PLEIN[i][1]))return'';const[a,b,x,d,e,y,g,k]=homog(q.map(p=>[p[0]*w,p[1]*h]),w,h);return`matrix3d(${[a,d,0,g,b,e,0,k,0,0,1,0,x,y,0,1].join()})`};
function applique(){
  if(MODE==='auto'&&document.body){const m=matrice(Q,innerWidth,innerHeight),b=document.body.style;b.transformOrigin='0 0';b.transform=m;document.documentElement.style.background=m?'#000':''}
  for(const f of suivis)f(copie(Q));if(E)dessine()}
function pose(q){Q=net(q);try{localStorage.setItem(CLE,JSON.stringify(Q))}catch(e){}applique()}

/* gestes : calculés dans le plan du sol, l'image reste donc droite une fois redressée */
const forme=(T)=>{const H=homog(Q,1,1);return PLEIN.map(([u,v])=>point(H,...T(u-.5,v-.5).map(k=>k+.5)))};
function auMax(f){ // le geste entier, sinon la plus grande partie qui tient dans l'écran
  if(valide(f(1))){pose(f(1));return dit('')}
  let a=0,b=1;for(let i=0;i<14;i++){const m=(a+b)/2;valide(f(m))?a=m:b=m}
  if(a>.02)pose(f(a));dit('Limite atteinte')}
const taille=(x,y)=>auMax(k=>forme((u,v)=>[u*(1+(x-1)*k),v*(1+(y-1)*k)]));
function bouge(dx,dy){const H=homog(Q,1,1),o=point(H,.5,.5),a=point(H,.501,.5),b=point(H,.5,.501),A=(a[0]-o[0])*1e3,B=(b[0]-o[0])*1e3,C=(a[1]-o[1])*1e3,D=(b[1]-o[1])*1e3,d=A*D-B*C,x=(D*dx-B*dy)/d,y=(A*dy-C*dx)/d;
  auMax(k=>forme((u,v)=>[u+x*k,v+y*k]))}
function tourne(deg){const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t),r=innerWidth/innerHeight,f=z=>forme((u,v)=>[(u*r*c-v*s)*z/r,(u*r*s+v*c)*z]);
  let a=.3,b=1;if(valide(f(1)))a=1;else for(let i=0;i<14;i++){const m=(a+b)/2;valide(f(m))?a=m:b=m}
  if(valide(f(a))){pose(f(a));dit('')}else dit('Limite atteinte')}
function coin(i,x,y){const q=copie(Q);q[i]=[Math.min(1,Math.max(0,x)),Math.min(1,Math.max(0,y))];if(valide(q)){pose(q);dit('')}}

/* ---------- écran de réglage ---------- */
let E=null,choisi=-1,avant=null,pleinIci=false,mire,poignees,msg;
const el=(t,cl,txt)=>{const e=document.createElement(t);if(cl)e.className=cl;if(txt)e.textContent=txt;return e};
const dit=t=>{if(msg)msg.textContent=t||(choisi<0?'Flèches : déplacer toute l’image':'Flèches : déplacer le coin '+(choisi+1))};
const CSS=`#imsol{position:fixed;inset:0;z-index:2147483000;background:#000;color:#fff;overflow:hidden;font:700 17px/1.35 Nunito,system-ui,"Segoe UI",sans-serif;user-select:none;cursor:default}
#imsol .mire{position:absolute;left:0;top:0;width:100%;height:100%;transform-origin:0 0;touch-action:none;cursor:move}
#imsol .coin{all:unset;position:absolute;width:64px;height:64px;margin:-32px;border-radius:50%;background:#fff;color:#14202b;font:900 26px/64px system-ui,sans-serif;text-align:center;box-shadow:0 0 0 6px #14202b;touch-action:none;cursor:grab}
#imsol .coin.oui{background:#ffcf50}
#imsol .boite{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);box-sizing:border-box;width:min(470px,calc(100vw - 24px));max-height:calc(100vh - 16px);overflow:auto;background:#14202b;border-radius:20px;padding:18px 20px;box-shadow:0 0 0 3px #fff}
#imsol h2{all:unset;display:block;font:900 23px/1.2 system-ui,sans-serif;margin-bottom:6px}
#imsol p{margin:0 0 12px;font-weight:500;color:#d5dfe8}
#imsol .rang{display:grid;grid-template-columns:1fr 64px 64px;gap:8px;align-items:center;margin:6px 0}
#imsol .boite button{all:unset;box-sizing:border-box;min-height:44px;padding:0 14px;border-radius:12px;background:#2c4153;color:#fff;text-align:center;cursor:pointer;font:800 17px/1.2 system-ui,sans-serif;display:grid;place-items:center}
#imsol .rang button{font-size:24px}
#imsol .boite button:hover{background:#3b566d}
#imsol button:focus-visible{outline:3px solid #ffcf50;outline-offset:3px}
#imsol .msg{margin:10px 0;color:#ffcf50;font-weight:700}
#imsol .bas{display:grid;grid-template-columns:1fr 1fr;gap:8px}
#imsol .boite .fini{background:#ffcf50;color:#2a1a06}
#imsol .boite .fini:hover{background:#ffdc80}
@media(max-height:560px){#imsol .boite{padding:10px 14px}#imsol p{display:none}#imsol .boite button{min-height:36px}#imsol .rang{margin:4px 0}}`;
function dessine(){const w=innerWidth,h=innerHeight,g=(t,a,txt)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(txt)e.textContent=txt;s.append(e)};
  const s=document.createElementNS(NS,'svg');s.setAttribute('viewBox',`0 0 ${w} ${h}`);s.style.cssText='display:block;width:100%;height:100%;pointer-events:none';
  const c=Math.min(w,h)/8,r=Math.min(w,h)*.47,e=Math.max(4,c*.06);g('rect',{width:w,height:h,fill:'#1d5c78'});
  let d='';for(let x=w/2%c;x<w;x+=c)d+=`M${x} 0V${h}`;for(let y=h/2%c;y<h;y+=c)d+=`M0 ${y}H${w}`;
  g('path',{d,stroke:'#8fd0e8','stroke-width':e*.4,fill:'none'});g('circle',{cx:w/2,cy:h/2,r,stroke:'#fff','stroke-width':e*.7,fill:'none'});
  g('rect',{x:e/2,y:e/2,width:w-e,height:h-e,stroke:'#ffcf50','stroke-width':e,fill:'none'});
  g('text',{x:w/2,y:c*.78,fill:'#fff','font-size':c*.62,'font-weight':900,'font-family':'system-ui,sans-serif','text-anchor':'middle'},'HAUT');
  mire.replaceChildren(s);mire.style.transform=matrice(Q,w,h);
  poignees.forEach((b,i)=>{b.style.left=Math.min(w-40,Math.max(40,Q[i][0]*w))+'px';b.style.top=Math.min(h-40,Math.max(40,Q[i][1]*h))+'px';b.classList.toggle('oui',i===choisi)})}
function glisse(b,debut,suite){b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);const s=debut();let x=e.clientX,y=e.clientY;
  b.onpointermove=m=>{suite(s,(m.clientX-e.clientX)/innerWidth,(m.clientY-e.clientY)/innerHeight,(m.clientX-x)/innerWidth,(m.clientY-y)/innerHeight);x=m.clientX;y=m.clientY};
  b.onpointerup=b.onpointercancel=()=>{b.onpointermove=null}})}
/* bouton − ou + : un pas par clic, en continu si on le garde enfoncé */
function repete(b,f){let t=0;const stop=()=>{clearTimeout(t);t=0};b.addEventListener('pointerdown',e=>{if(e.button)return;f();stop();const n=()=>{if(!b.isConnected)return;f();t=setTimeout(n,70)};t=setTimeout(n,400)});
  for(const k of['pointerup','pointerleave','pointercancel'])b.addEventListener(k,stop);b.addEventListener('click',e=>{if(!e.detail)f()})}
const choisit=i=>{choisi=i;dit('');dessine()};
function ouvre(){if(E)return;avant=copie(Q);choisi=-1;
  if(!document.getElementById('imsol-css')){const s=el('style');s.id='imsol-css';s.textContent=CSS;document.head.append(s)}
  E=el('div');E.id='imsol';E.setAttribute('role','dialog');E.setAttribute('aria-label',AU_MUR?'Régler l’image au mur':'Régler l’image au sol');mire=el('div','mire');E.append(mire);
  glisse(mire,()=>choisit(-1),(s,a,b,dx,dy)=>bouge(dx,dy));
  poignees=PLEIN.map((_,i)=>{const b=el('button','coin',String(i+1));b.setAttribute('aria-label','Coin '+(i+1));b.addEventListener('focus',()=>{if(choisi!==i)choisit(i)});
    glisse(b,()=>{b.focus();return Q[i].slice()},(s,dx,dy)=>coin(i,s[0]+dx,s[1]+dy));E.append(b);return b});
  const B=el('div','boite');B.append(el('h2','',AU_MUR?'Régler l’image au mur':'Régler l’image au sol'),el('p','',AU_MUR?'Sur une télé, il n’y a rien à régler. Avec un projecteur, tire les coins 1 à 4 jusqu’à ce que les carrés soient bien carrés au mur. Le réglage vaut pour tous les jeux.':'Tire les coins 1 à 4 jusqu’à ce que les carrés soient bien carrés au sol. Le réglage vaut pour tous les jeux.'));
  const rang=(nom,moins,plus,a='−',b='+')=>{const r=el('div','rang');r.append(el('span','',nom));for(const[t,f,l]of[[a,moins,'moins'],[b,plus,'plus']]){const k=el('button','',t);k.type='button';k.setAttribute('aria-label',nom+' '+l);repete(k,f);r.append(k)}B.append(r)};
  rang('Taille',()=>taille(.98,.98),()=>taille(1/.98,1/.98));rang('Largeur',()=>taille(.98,1),()=>taille(1/.98,1));rang('Hauteur',()=>taille(1,.98),()=>taille(1,1/.98));
  rang('Tourner',()=>tourne(-1),()=>tourne(1),'↺','↻');
  msg=el('p','msg');msg.setAttribute('aria-live','polite');B.append(msg);const bas=el('div','bas');
  for(const[t,f,cl]of[['Demi-tour',()=>pose([Q[2],Q[3],Q[0],Q[1]])],['Plein écran d’origine',()=>pose(PLEIN)],['Annuler',()=>{pose(avant);ferme()}],['Terminé',ferme,'fini']]){const b=el('button',cl,t);b.type='button';b.onclick=()=>{f();if(E)dit('')};bas.append(b)}
  B.append(bas);E.append(B);document.documentElement.append(E);dit('');dessine();
  if(!document.fullscreenElement&&document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().then(()=>{pleinIci=true},()=>{})}
function ferme(){if(!E)return;E.remove();E=msg=null;if(pleinIci&&document.fullscreenElement)document.exitFullscreen().catch(()=>{});pleinIci=false}

addEventListener('keydown',e=>{
  if(!E){if(e.key.toLowerCase()==='i'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.target.closest?.('input,textarea,select')){e.stopImmediatePropagation();ouvre()}return}
  e.stopImmediatePropagation();const p=e.shiftKey?.01:.002,f={ArrowLeft:[-p,0],ArrowRight:[p,0],ArrowUp:[0,-p],ArrowDown:[0,p]}[e.key];
  if(f){e.preventDefault();choisi<0?bouge(...f):coin(choisi,Q[choisi][0]+f[0],Q[choisi][1]+f[1])}
  else if(/^[1-4]$/.test(e.key))poignees[e.key-1].focus();else if(e.key==='0'){document.activeElement?.blur();choisit(-1)}
  else if(e.key==='+'||e.key==='=')taille(1/.98,1/.98);else if(e.key==='-')taille(.98,.98);else if(e.key==='Escape')ferme()},true);
addEventListener('resize',applique);
addEventListener('storage',e=>{if(e.key===CLE){Q=lit();applique()}});
addEventListener('pageshow',e=>{if(e.persisted){Q=lit();applique()}});
document.addEventListener('click',e=>{if(e.target.closest?.('[data-image-sol]'))ouvre()});
window.IMAGE_SOL={ouvre,ferme,coins:()=>copie(Q),pose:q=>valide(q)&&pose(q),suit:f=>{suivis.push(f);f(copie(Q))}};
document.body?applique():addEventListener('DOMContentLoaded',applique);
/* au mur ou sur une télé : les textes d'une page qui parlent du sol prennent leur version « mur » (attribut data-mur), le bouton du réglage aussi */
if(AU_MUR){const mur=()=>{for(const e of document.querySelectorAll('[data-mur]'))e.textContent=e.dataset.mur;for(const e of document.querySelectorAll('[data-image-sol]'))if(!e.dataset.mur)e.textContent=e.textContent.replace('au sol','au mur')};document.readyState==='loading'?addEventListener('DOMContentLoaded',mur):mur()}
/* Commandes communes à tous les jeux de Geogame. Un jeu déclare ce que font « la suite » (touche →) et « retour » (touche ←) :
     GEOGAME.commandes({actif:()=>vrai pendant une partie, suite(){…}, retour(){…}, nom:()=>'Niveau suivant'})
   suite : passer l'attente en cours ou aller au niveau suivant ; retour : niveau précédent (facultatif).
   lib/app.js branche les deux touches et montre les deux boutons à côté de « ← Geogame » quand la souris bouge. */
window.GEOGAME=window.GEOGAME||{cmd:null,commandes(o){this.cmd=o;if(this.maj)this.maj()},
  fait(k){const c=this.cmd;if(!c||typeof c[k]!=='function'||(c.actif&&!c.actif()))return false;try{c[k]()}catch(e){console.error(e)}if(this.maj)this.maj();return true},
  /* Rythme commun : on ne fait pas attendre. Temps laissé à une annonce qui ne demande rien aux joueurs (titre, rappel de règle,
     niveau, transition) : 4 à 7 secondes selon sa longueur, k = réglage « Temps de lecture » du jeu. Un texte qu'il faut lire en
     entier pour jouer (gage, question, indice) garde le temps de lecture complet du jeu. */
  annonce(t,k){const n=String(t||'').trim().split(/\s+/).length;return Math.min(7,Math.max(4,2+n*.25))*(k||1)},
  /* La ligne « Niveau de départ », la même sur toutes les fiches : GEOGAME.depart(noms des niveaux, élément devant lequel la poser,
     vrai pour revenir au niveau 1). Rend {n} : le niveau choisi, à partir de 1. Rien n'est gardé d'une visite à l'autre. */
  dep:{n:1,noms:[]},
  /* Jeux à téléphones : GEOGAME.salon({ph:()=>phase en cours, n:()=>nombre de joueurs, passe:'phases d'attente', lance(){départ tout de suite}, saute(){fin de l'attente}}).
     → lance la partie dès qu'il y a quelqu'un, puis passe les annonces ; sur l'écran de fin, → relance une partie sans repasser par le salon.
     GEOGAME.sal garde cette déclaration : le pilote automatique (ensemble/pilote.js) y lit la phase et le nombre de joueurs. */
  salon(o){this.sal=o;const L=o.passe.split(' '),att=()=>o.ph()==='attente';this.commandes({
    actif:()=>att()?o.n()>=(o.min||1):L.includes(o.ph()),nom:()=>att()?'Lancer la partie':o.ph()==='fin'||o.ph()==='bilan'&&!L.includes('fin')?'Rejouer':'Passer',
    suite(){if(att())return o.lance();const fin=o.ph()==='fin'||o.ph()==='bilan'&&!L.includes('fin');o.saute();
      if(fin){let k=0;const t=setInterval(()=>{if(att()&&o.n()>=(o.min||1)){clearInterval(t);o.lance()}else if(++k>20)clearInterval(t)},100)}}})},
  depart(noms,avant,raz){const D=this.dep,net=t=>String(t).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');let e=document.getElementById('geogame-depart');if(!e){e=document.createElement('div');e.id='geogame-depart'}
    if(avant&&e.nextSibling!==avant)avant.before(e);D.noms=noms||[];if(raz)D.n=1;D.n=Math.min(Math.max(1,D.n),Math.max(1,D.noms.length));
    const dessine=()=>{e.innerHTML=D.noms.length>1?'<div class="ligne"><span>Niveau de départ</span><div class="choix">'+D.noms.map((_,i)=>'<button type="button" data-d="'+(i+1)+'" aria-pressed="'+(D.n===i+1)+'">'+(i+1)+'</button>').join('')+'</div><small class="doux" style="opacity:.8">'+net(D.noms[D.n-1])+'</small></div>':''};
    e.onclick=ev=>{const b=ev.target.closest&&ev.target.closest('button[data-d]');if(b){D.n=+b.dataset.d;dessine();const f=e.querySelector('[aria-pressed=true]');if(f)f.focus();if(D.change)D.change(D.n)}};dessine();return D}};
/* Geogame : sur le site, chaque page qui charge ce réglage charge aussi lib/app.js (retour à l'accueil, cache de secours). À garder. */
{const moi=document.currentScript;if(moi&&/\/lib\/image-sol\.js/.test(moi.src)){const s=document.createElement('script');s.src=new URL('app.js',moi.src).href;s.dataset.mode=MODE;document.head.append(s)}}
})();
