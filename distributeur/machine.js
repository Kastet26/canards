/* Le distributeur. L'image de la machine est calculée d'avance (outils/machine.py) ; places.js dit où sont les cases, les touches, l'afficheur et la trappe.
   Le canevas #vit ne dessine que ce qui bouge derrière la vitre. Tout le reste est fait d'images posées dessus.

   DÉROULÉ   repos → saisie (deux chiffres, OK) → paiement (une grimace…) → le ressort tourne → l'article tombe, ou se coince et il faut taper sur la vitre → trappe → billet → repos
   On peut aussi toucher directement un article : le numéro se compose tout seul.
   ADRESSE   ?essai : tout va plus vite ; ?marche=1 : ouvert par la rotation de la tablette (ensemble/tablette.js) ; appui long sur l'enseigne : les coulisses.
   CONTRAT DE LA ROTATION   window.SURPRISE = {occupe(), dernier} : vrai tant que quelqu'un est en train de s'en servir. */
'use strict';
(()=>{const $=i=>document.getElementById(i),P=new URLSearchParams(location.search),ESSAI=P.has('essai'),al=(a,b)=>a+Math.random()*(b-a),un=l=>l[Math.random()*l.length|0],dors=ms=>new Promise(r=>setTimeout(r,ESSAI?ms*.35:ms)),borne=(v,a,b)=>Math.max(a,Math.min(b,v));
const lis=(k,d)=>{try{return{...d,...JSON.parse(localStorage.getItem(k)||'{}')}}catch(e){return{...d}}},G=lis('di_regl',{son:true,payer:true,coince:.35}),garde=()=>{try{localStorage.setItem('di_regl',JSON.stringify(G))}catch(e){}};
let N=+(localStorage.getItem('di_num')||0)||0;
const CLES=Object.keys(ARTICLES),RANGS=[...new Set(Object.values(ARTICLES).map(a=>a.k))],POSES=[0,22,48,75,105];
/* sans remise : chaque texte passe une fois avant de revenir */
const sacs={};const pioche=(nom,l)=>{let s=sacs[nom];if(!s||!s.length){s=l.map((_,i)=>i);for(let i=s.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[s[i],s[j]]=[s[j],s[i]]}sacs[nom]=s}return l[s.pop()]};
/* ---------- le son */
let AC=null,B=null;function audio(){if(!AC)try{AC=new(window.AudioContext||window.webkitAudioContext)();const k=AC.createDynamicsCompressor(),g=AC.createGain();g.gain.value=.95;g.connect(k);k.connect(AC.destination);B=BRUITS(AC,g)}catch(e){}if(AC&&AC.state!=='running')AC.resume().catch(()=>{})}
const bruit=(n,...a)=>{if(G.son&&B&&AC.state==='running')try{B[n](...a)}catch(e){}};
/* ---------- la place des choses */
let F='',J=null,W=0,H=0,X0=0,Y0=0,D=1;const vit=$('vit'),vx=vit.getContext('2d'),mach=$('mach');
const im=src=>{const i=new Image();i.decoding='async';i.src=src;return i},ART=im('img/articles.webp'),SPI=im('img/spires.webp');let CA=0,CS=0;
const pct=(el,r)=>{el.style.left=r[0]*100+'%';el.style.top=r[1]*100+'%';el.style.width=r[2]*100+'%';el.style.height=r[3]*100+'%'};
function place(){const vw=innerWidth,vh=innerHeight,f=vw>=vh?'L':'P';if(f!==F){F=f;J=PLACES[F];$('fond').src=`img/fond_${F}.webp`;$('nuit').src=`img/nuit_${F}.webp`;$('trappe').src=`img/trappe_${F}.webp`;pct($('trappe'),J.i_trappe);pct(vit,J.vitrine);pct($('vitre'),J.vitrine);pct($('led'),J.ecran);clavier();
    const t=J.trappe,s=$('fleche').style;s.left=(t[0]+t[2]/2)*100+'%';s.top=(t[1]-.012)*100+'%'}
  const u=J.utile,ar=J.ar;W=Math.min(vw/u[2],vh*ar/u[3]);if(W<vw)W=Math.min(vw,W*1.12);H=W/ar;if(H<vh){H=vh;W=H*ar}
  X0=borne(vw/2-(u[0]+u[2]/2)*W,vw-W,0);Y0=borne(vh/2-(u[1]+u[3]/2)*H,vh-H,0);if(W<vw)X0=(vw-W)/2;Object.assign(mach.style,{left:X0+'px',top:Y0+'px',width:W+'px',height:H+'px'});
  const v=J.vitrine;D=Math.min(devicePixelRatio||1,2,1500/(v[2]*W));vit.width=Math.round(v[2]*W*D);vit.height=Math.round(v[3]*H*D);
  $('fleche').style.borderWidth=`${H*.028}px ${H*.022}px 0`;$('affiche').style.fontSize=Math.min(v[2]*W*.105,v[3]*H*.13)+'px';$('affiche').style.maxWidth=v[2]*W*.92+'px';$('affiche').style.left=(v[0]+v[2]/2)*100+'%';$('affiche').style.top=(v[1]+v[3]*.5)*100+'%';
  fixe=null;peindre();led.taille()}
function clavier(){const c=$('clavier');c.innerHTML='';const b=J.i_touches;for(const t of['1','2','3','4','5','6','7','8','9','C','0','OK']){const r=J['t'+t],d=document.createElement('div'),i=document.createElement('i');d.className='tch';d.dataset.t=t;pct(d,r);i.style.backgroundImage=`url(img/touches_${F}.webp)`;i.style.left=(b[0]-r[0])/r[2]*100+'%';i.style.top=(b[1]-r[1])/r[3]*100+'%';i.style.width=b[2]/r[2]*100+'%';i.style.height=b[3]/r[3]*100+'%';d.append(i);c.append(d)}}
const touche=t=>document.querySelector(`.tch[data-t="${t}"]`);
/* ---------- ce qui est derrière la vitre */
/* une case : le milieu du pied de l'article de devant, et l'échelle (points par unité ; un article est dessiné dans un carré de 2,3 unités) */
const casier=c=>{const r=J['c'+c],v=J.vitrine,u=r[2]*W*D/J.cw;return{x:(r[0]+r[2]/2-v[0])*W*D,y:(r[1]+r[3]-v[1])*H*D,u}};
const etat={};for(const c of CLES)etat[c]={av:0,tour:0,bouge:0};let fixe=null,chutes=[],lustre=null;
const tmp=document.createElement('canvas'),tx=tmp.getContext('2d');
function article(g,k,pose,x,y,u,{sombre=0,rot=0,e=1,a=1}={}){const s=2.3*u*e,i=RANGS.indexOf(k),q=borne(pose,0,4),p=Math.floor(q),r=borne((q-p-.42)/.16,0,1);
  const met=(p,al)=>{if(al<.02)return;let src=ART,sx=i*CA,sy=p*CA,sw=CA;if(sombre){const t=Math.max(8,Math.ceil(s));tmp.width=tmp.height=t;tx.drawImage(ART,sx,sy,CA,CA,0,0,t,t);tx.globalCompositeOperation='source-atop';tx.fillStyle=`rgba(14,10,6,${sombre})`;tx.fillRect(0,0,t,t);tx.globalCompositeOperation='source-over';src=tmp;sx=sy=0;sw=t}
    g.globalAlpha=a*al;if(rot){g.save();g.translate(x,y-.85*u*e);g.rotate(rot);g.drawImage(src,sx,sy,sw,sw,-s/2,-s/2,s,s);g.restore()}else g.drawImage(src,sx,sy,sw,sw,x-s/2,y-s*.8696,s,s);g.globalAlpha=1};
  met(p,1);if(r>.04&&p<4)met(p+1,r)}
function spire(g,tour,x,y,u,e=1,so=0){const s=2.3*u*e,f=((Math.floor(tour*8)%8)+8)%8;g.globalAlpha=1-so;g.drawImage(SPI,f*CS,0,CS,CS,x-s/2,y-s*.8696,s,s);g.globalAlpha=1}
/* la fuite vers le fond : chaque article plus loin est un peu plus petit, plus sombre, et rentre vers le milieu */
function rangee(g,c,{sans=false}={}){const{x,y,u}=casier(c),A=ARTICLES[c],E=etat[c],vx0=vit.width/2,vy0=vit.height*.44,av=E.av;
  for(let n=2;n>=0;n--){const z=n-av;if(z<-.02&&n===0&&sans)continue;const e=1-.055*z,px=vx0+(x-vx0)*(1-.02*z),py=vy0+(y-vy0)*(1-.02*z)-u*.05*z;
    if(!(sans&&n===0)){const o=g.createRadialGradient(px,py,0,px,py,u*.85);o.addColorStop(0,'rgba(20,14,8,.55)');o.addColorStop(1,'rgba(20,14,8,0)');g.save();g.translate(0,py);g.scale(1,.16);g.translate(0,-py);g.fillStyle=o;g.fillRect(px-u,py-u,2*u,2*u);g.restore();
      article(g,A.k,0,px+(n===0?E.bouge*u*.05:0),py,u,{sombre:borne(.02+z*.3,0,.75),e,rot:n===0?E.bouge*.05:0})}
    spire(g,E.tour,px,py+u*.02,u,e,borne(z*.28,0,.7))}}
function etiquettes(g){const v=J.vitrine;for(const c of CLES){const r=J['e'+c],h=r[3]*H*D*1.62,w=r[2]*W*D*1.16,x=(r[0]+r[2]/2-v[0])*W*D-w/2,y=Math.min((r[1]-v[1])*H*D-h*.06,vit.height-h*1.08),ro=h*.14;
    g.fillStyle='rgba(0,0,0,.45)';g.beginPath();g.roundRect(x+h*.04,y+h*.09,w,h,ro);g.fill();const d=g.createLinearGradient(0,y,0,y+h);d.addColorStop(0,'#fffaf0');d.addColorStop(1,'#ead9b4');g.fillStyle=d;g.beginPath();g.roundRect(x,y,w,h,ro);g.fill();
    g.fillStyle='#b3241d';g.beginPath();g.roundRect(x,y,h*1.18,h,[ro,0,0,ro]);g.fill();g.textBaseline='middle';g.fillStyle='#fff8e8';g.textAlign='center';g.font=`700 ${h*.86}px Dc`;g.fillText(c,x+h*.59,y+h*.55);
    g.fillStyle='#1a1610';let t=h*.62;g.font=`700 ${t}px Dc`;const l=g.measureText(ARTICLES[c].prix).width,m=w-h*1.4;if(l>m){t*=m/l;g.font=`700 ${t}px Dc`}g.fillText(ARTICLES[c].prix,x+h*1.18+(w-h*1.18)/2,y+h*.55)}}
let actif=null;
function peindre(){if(!J||!CA||!CS)return;const w=vit.width,h=vit.height;if(!fixe||fixe.actif!==actif){fixe=document.createElement('canvas');fixe.width=w;fixe.height=h;fixe.actif=actif;const g=fixe.getContext('2d');for(const c of CLES)if(c!==actif)rangee(g,c);etiquettes(g)}
  vx.clearRect(0,0,w,h);vx.drawImage(fixe,0,0);if(actif)rangee(vx,actif,{sans:etat[actif].sans});for(const o of chutes)article(vx,o.k,o.p,o.x,o.y,o.u,{rot:o.r,e:o.e||1})}
let demande=false;const repeint=()=>{if(!demande){demande=true;requestAnimationFrame(()=>{demande=false;peindre()})}};
/* une animation : f(avancement de 0 à 1, secondes) à chaque image */
const anime=(ms,f)=>new Promise(r=>{const d=ESSAI?ms*.4:ms,t0=performance.now();(function pas(t){const k=borne((t-t0)/d,0,1);f(k,(t-t0)/1000);peindre();k<1?requestAnimationFrame(pas):r()})(t0)});
/* ---------- la carcasse qui tremble : un ressort amorti */
let sx=0,sv=0,rx=0,rv=0,sT=0,sOn=false;function secoue(f=1){sv+=(Math.random()<.5?-1:1)*f*W*.32;rv+=(Math.random()-.5)*f*3.2;if(sOn)return;sOn=true;sT=performance.now();requestAnimationFrame(function pas(t){const d=Math.min(.03,(t-sT)/1000||.016);sT=t;sv+=(-sx*2600-sv*17)*d;sx+=sv*d;rv+=(-rx*2100-rv*15)*d;rx+=rv*d;
    if(Math.abs(sx)+Math.abs(sv)*.02<.25&&Math.abs(rx)<.01){sx=sv=rx=rv=0;mach.style.transform='';sOn=false;return}mach.style.transform=`translate(${sx.toFixed(1)}px,${(Math.abs(sx)*-.25).toFixed(1)}px) rotate(${rx.toFixed(3)}deg)`;requestAnimationFrame(pas)})}
/* ---------- l'afficheur à diodes : une police de points, des diodes éteintes qui se devinent */
const led=(()=>{const c=$('led'),g=c.getContext('2d'),R=32;let C=72,pas=4,grille=null,T=null,x0=0,t0=0,coul='#ffb52e',bas=0,oeil=null;const b=document.createElement('canvas'),bg=b.getContext('2d',{willReadFrequently:true}),m=document.createElement('canvas'),mg=m.getContext('2d');
  /* le texte, réduit à des points francs */
  function bande(L,e=1){const f=16*e;bg.font=`${f}px Dv`;const w=Math.max(1,...L.map(t=>Math.ceil(bg.measureText(t).width)));b.width=Math.max(w,1);b.height=R;bg.font=`${f}px Dv`;bg.fillStyle='#fff';bg.textBaseline='alphabetic';const y=L.length>1?[14,29]:[e>1?26:21];L.forEach((t,i)=>bg.fillText(t,Math.round((b.width-bg.measureText(t).width)/2),y[i]));
    const d=bg.getImageData(0,0,b.width,R);for(let i=3;i<d.data.length;i+=4)d.data[i]=d.data[i]>110?255:0;bg.putImageData(d,0,0);const o=document.createElement('canvas');o.width=b.width;o.height=R;o.getContext('2d').drawImage(b,0,0);return o}
  function dessine(){if(!grille)return;m.width=C;m.height=R;if(T){mg.fillStyle=coul;mg.drawImage(T,Math.round(x0),0);if(bas>0&&bas<=1)mg.fillRect(0,R-2,Math.round(C*bas),2);mg.globalCompositeOperation='source-in';mg.fillRect(0,0,C,R);mg.globalCompositeOperation='source-over'}
    g.globalCompositeOperation='source-over';g.fillStyle='#060504';g.fillRect(0,0,c.width,c.height);g.fillStyle='#1c1408';g.fillRect(0,0,c.width,c.height);g.imageSmoothingEnabled=false;g.drawImage(m,0,0,C*pas,R*pas);g.globalCompositeOperation='destination-in';g.drawImage(grille,0,0);g.globalCompositeOperation='destination-over';g.fillStyle='#050403';g.fillRect(0,0,c.width,c.height)}
  function taille(){const r=J.ecran,w=r[2]*W,h=r[3]*H,d=Math.min(devicePixelRatio||1,2);pas=Math.max(2,Math.round(h*d/R));C=Math.max(40,Math.round(w*d/pas));c.width=C*pas;c.height=R*pas;grille=document.createElement('canvas');grille.width=c.width;grille.height=c.height;const q=grille.getContext('2d');q.fillStyle='#fff';for(let y=0;y<R;y++)for(let x=0;x<C;x++){q.beginPath();q.arc((x+.5)*pas,(y+.5)*pas,pas*.43,0,7);q.fill()}if(T&&!oeil)x0=(C-T.width)/2;dessine()}
  let dit=[];
  function dis(L,{c='#ffb52e',e=1}={}){L=Array.isArray(L)?L:[L];dit=L;coul=c;clearInterval(oeil);oeil=null;T=bande(L,e);if(T.width<=C-2||L.length>1&&T.width<=C){x0=(C-T.width)/2;dessine();return Promise.resolve()}
    return new Promise(fin=>{x0=C;dessine();oeil=setInterval(()=>{x0-=1;if(x0<-T.width){clearInterval(oeil);oeil=null;fin()}dessine()},ESSAI?8:30)})}
  return{taille,dis,barre(k){bas=k;dessine()},get dit(){return dit.join(' ')},get defile(){return!!oeil}}})();
/* ---------- l'autocollant */
const AF=$('affiche');let afT=0;function colle(a,{c='',ms=0,compte=0}={}){const[g,p]=Array.isArray(a)?a:[a,''];clearTimeout(afT);AF.hidden=true;void AF.offsetWidth;AF.className=c+(compte?' compte':'');AF.style.setProperty('--d',(ESSAI?compte*.35:compte)+'ms');{const r=actif&&+actif[0];AF.style.top=(J.vitrine[1]+J.vitrine[3]*(r?r<3?.8:.24:.5))*100+'%'}AF.children[0].textContent=g;AF.children[1].textContent=p||'';AF.hidden=false;$('lu').textContent=g+' '+(p||'');if(ms)afT=setTimeout(decolle,ESSAI?ms*.35:ms)}
function decolle(){clearTimeout(afT);AF.hidden=true}
const remplace=(a,n)=>a.map(t=>t.replace(/%n/g,n));
/* ---------- le déroulé */
let phase='repos',saisie='',vu=Date.now(),jeton=0,coups=0,surCoup=null,tapes=[],surTrappe=null,surBillet=null,encaisse=null;
const PHASES={repos:0,saisie:1,paiement:1,service:1,coince:1,trappe:1,billet:1,panne:1};
window.SURPRISE={occupe:()=>phase!=='repos'||!$('coulisses').hidden,get dernier(){return vu},nom:'distributeur'};
function repos(){phase='repos';saisie='';actif=null;chutes=[];for(const c of CLES)etat[c]={av:0,tour:0,bouge:0};$('trappe').style.opacity='';$('trappe').classList.remove('la');$('fleche').hidden=true;fixe=null;repeint();led.barre(0);led.dis(DIT.invite);tRepos=Date.now()+al(9e3,15e3)}
let tRepos=0,tVie=Date.now()+6e3,tFaible=Date.now()+al(3e4,6e4);
setInterval(()=>{if(phase==='saisie'&&Date.now()-vu>9000){repos();return}if(phase!=='repos'||document.hidden)return;const t=Date.now();
  if(t>tRepos&&!led.defile){tRepos=t+6e4;const d=new Date(),an=d.getMonth()===0&&d.getDate()<3;led.dis(un(an&&Math.random()<.4?DIT.an:DIT.repos)).then(()=>{if(phase==='repos')led.dis(DIT.invite);tRepos=Date.now()+al(9e3,16e3)})}
  if(t>tVie){tVie=t+al(5e3,1e4);Math.random()<.5?vague():fretille(un(CLES))}
  /* le néon fatigué : deux baisses lentes, jamais un clignotement */
  if(t>tFaible){tFaible=t+al(4e4,9e4);(async()=>{for(const d of[360,520]){mach.classList.add('faible');await dors(d);mach.classList.remove('faible');await dors(700)}})()}},400);
async function vague(){for(const l of[['1','2','3'],['4','5','6'],['7','8','9'],['0']]){if(phase!=='repos')break;l.forEach(t=>touche(t).classList.add('dit'));await dors(150);l.forEach(t=>touche(t).classList.remove('dit'))}}
async function fretille(c){if(phase!=='repos'||actif)return;actif=c;await anime(900,k=>{etat[c].bouge=Math.sin(k*28)*(1-k)});etat[c].bouge=0;if(phase==='repos'){actif=null;peindre()}}
function appuie(t){const e=touche(t);e.classList.add('la');setTimeout(()=>e.classList.remove('la'),190);bruit('touche',['1','2','3','4','5','6','7','8','9','C','0','OK'].indexOf(t));
  if(phase==='paiement'&&t==='C'){jeton++;bruit('non');colle(DIT.annule,{ms:1900});repos();return}
  if(phase==='billet'||!['repos','saisie'].includes(phase))return;
  if(t==='C'){saisie='';phase='repos';decolle();repos();return}if(t==='OK'){if(saisie.length===2)valide(saisie);else{bruit('non');led.dis(['DEUX','CHIFFRES']);phase='saisie'}return}
  if(phase==='repos'){phase='saisie';saisie=''}decolle();if(saisie.length>=2)saisie='';saisie+=t;led.dis([saisie.padEnd(2,'_')],{e:2});if(saisie.length===2){const s=saisie,j=++jeton;setTimeout(()=>{if(j===jeton&&phase==='saisie'&&saisie===s)valide(s)},ESSAI?300:950)}}
/* on a touché l'article lui-même : la machine compose le numéro */
async function compose(c){if(!['repos','saisie'].includes(phase))return;phase='service';const j=++jeton;saisie='';decolle();for(const t of[...c,'OK']){const e=touche(t);e.classList.add('la');bruit('touche',['1','2','3','4','5','6','7','8','9','C','0','OK'].indexOf(t));if(t!=='OK'){saisie+=t;led.dis([saisie.padEnd(2,'_')],{e:2})}await dors(210);e.classList.remove('la');await dors(70);if(j!==jeton)return}valide(c)}
async function valide(c){const j=++jeton;saisie='';actif=null;if(c==='77')return jackpot();if(c==='99')return coupure();if(c==='00')return technicien();
  if(!ARTICLES[c]){phase='service';bruit('non');led.dis(['ÉPUISÉ',c],{c:'#ff5a3a'});colle(DIT.codes[c]||remplace(pioche('ep',DIT.epuise),c),{ms:3400});await dors(3500);if(j===jeton)repos();return}
  bruit('ok');if(G.payer&&!(await paie(j)))return;if(j!==jeton)return;sers(c,j)}
async function paie(j){phase='paiement';if(Math.random()<.13){const o=un(DIT.offert);led.dis(['OFFERT','MERCI QUI'],{c:'#5be08a'});colle(o,{c:'verte'});bruit('encaisse');await dors(2200);decolle();return j===jeton}
  const p=pioche('payer',DIT.payer),d=4200;led.dis(['À PAYER','ICI'],{c:'#ffb52e'});await dors(250);if(j!==jeton)return false;colle(['À payer : '+p[0].toLowerCase()+'.',p[1]],{compte:d});let i=0;const t0=performance.now(),dd=ESSAI?d*.35:d;
  await new Promise(r=>{encaisse=r;const h=setInterval(()=>{if(j!==jeton){clearInterval(h);r();return}const k=(performance.now()-t0)/dd;led.barre(Math.min(1,k));if(Math.floor(k*4)>i){i++;bruit('tic')}if(k>=1){clearInterval(h);r()}},80)});encaisse=null;led.barre(0);if(j!==jeton)return false;
  const non=Math.random()<.3;led.dis(non?['MOUAIS','ACCEPTÉ']:['PAIEMENT','ACCEPTÉ'],{c:'#5be08a'});bruit('encaisse');colle(p[non?3:2],{c:'verte'});await dors(1900);decolle();return j===jeton}
/* le ressort tourne, l'article avance, bascule et tombe ; coince : il s'arrête en route */
async function sers(c,j,{coince=Math.random()<G.coince,muet=false}={}){phase='service';decolle();led.dis(['ARTICLE',c]);actif=c;const E=etat[c],{x,y,u}=casier(c),A=ARTICLES[c];bruit('moteur',ESSAI?.9:2.1);
  await anime(2100,k=>{E.tour=k*2;E.av=k<.96?k/.96:1});E.sans=true;const o={k:A.k,p:0,x,y,u,r:0};chutes.push(o);const arret=coince?1.2+Math.random()*.15:9;
  /* la bascule : il pivote sur le bord du plateau */
  const penche=(p)=>{o.p=p;const a=[0,22,48,75,105],i=Math.min(3,Math.floor(p)),d=(a[i]+(a[i+1]-a[i])*(p-i))*Math.PI/180;o.y=y+.85*u*(1-Math.cos(d))*.9};
  if(coince){await anime(620,k=>penche(arret*k*k));bruit('bute');bruit('coince');await anime(500,k=>penche(arret-.16*Math.sin(k*9)*(1-k)));await debloque(o,penche,arret,j)}
  else await anime(560,k=>penche(3*k*k));
  E.av=0;E.sans=false;E.tour=0;fixe=null;actif=null;
  if(coince&&Math.random()<.16&&!muet){/* un voisin tombe avec */const v=CLES.filter(q=>q!==c&&Math.abs(q-c)===1);if(v.length){const w=un(v),q=casier(w),p={k:ARTICLES[w].k,p:3,x:q.x,y:q.y+.5*q.u,u:q.u,r:0};chutes.push(p);await Promise.all([tombe(o),tombe(p,140)]);await arrive([c,w],j,DIT.deux);return}}
  await tombe(o);await arrive([c],j,coince?un(DIT.tombe):null)}
async function tombe(o,retard=0){if(retard)await dors(retard);const y0=o.y,u=o.u,fond=vit.height+1.4*u,s=al(-1,1),p0=o.p;bruit('siffle');const d=Math.max(260,Math.sqrt(Math.max(.1,(fond-y0)/u)*2/26)*1000);
  await anime(d,(k)=>{const t=k*d/1000;o.y=y0+(fond-y0)*k*k*.92+(fond-y0)*k*.08;o.p=Math.min(4,p0+k*2.2);o.r=s*k*.9;o.x+=s*u*.012});chutes=chutes.filter(q=>q!==o);bruit('chute');secoue(.42)}
function debloque(o,penche,arret,j){phase='coince';coups=0;const faut=ESSAI?4:5+(Math.random()*4|0);led.dis(['COINCÉ','TAPE !'],{c:'#ff5a3a'});colle(un(DIT.coince),{c:'rouge'});let p=arret,q=0;
  return new Promise(fin=>{let tr=setInterval(()=>{q+=.09;penche(p+Math.sin(q*7)*.03);o.r=Math.sin(q*7)*.025;repeint();if(Date.now()-vu>(ESSAI?5e3:17e3))lache(true)},70);const lache=async(seule)=>{if(!surCoup)return;surCoup=null;clearInterval(tr);if(seule){colle(DIT.seul);secoue(.8);bruit('coup')}phase='service';await anime(260,k=>penche(p+(3-p)*k));decolle();fin()};
    surCoup=()=>{coups++;bruit('coup',.8+coups*.05);secoue(.7+coups*.06);p=Math.min(2.5,p+.12+Math.random()*.1);colle(coups>=faut-1?'Presque !':coups===1?DIT.coups[0]:un(DIT.coups),{c:'rouge'});AF.classList.add('bat');if(coups>=faut)lache()}})}
async function arrive(L,j,mot){phase='trappe';const t=$('trappe');t.style.opacity=1;t.classList.add('la');$('fleche').hidden=false;led.dis(['PRENDS','TON DÛ'],{c:'#5be08a'});if(mot)colle(mot,{ms:1700});await new Promise(r=>{surTrappe=r;setTimeout(r,ESSAI?500:mot?2300:1700)});surTrappe=null;bruit('trappe');$('fleche').hidden=true;await dors(160);decolle();
  for(const c of L)await billet(c);repos()}
/* ---------- le billet */
async function billet(c,force){const A=ARTICLES[c],t=force||pioche(c,A.t);phase='billet';N++;try{localStorage.setItem('di_num',N)}catch(e){}const b=$('billet'),d=new Date(),long=t[0].length;b.style.setProperty('--c',A.c);const i=$('bImg');i.src=`img/g_${A.k}.webp`;i.alt=A.nom;
  $('bNum').textContent='N° '+String(N).padStart(4,'0');$('bGenre').textContent=A.genre;$('bTitre').textContent=t[0];$('bTitre').style.setProperty('--t',(long>42?2.35:long>28?2.75:long>16?3.3:4.1)+'em');$('bTexte').textContent=t[1];$('bFin').textContent=un(['Ni repris, ni échangé, ni expliqué.','Service après-vente : aucun.','Merci de votre visite.','Conserver ce ticket jusqu’à dimanche.','Article garanti sans garantie.'])+' '+d.toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'});
  $('bOk').textContent=un(['C’est noté','J’assume','D’accord','Très bien']);const ms=ESSAI?2500:26e3;b.style.setProperty('--d2',ms+'ms');b.hidden=false;bruit('imprime');if(A.k==='canard')setTimeout(()=>bruit('coin',borne((t[0].match(/coin/gi)||[]).length,0,4)),1300);const t0=performance.now();
  await new Promise(r=>{const h=setTimeout(r,ms);surBillet=()=>{if(performance.now()-t0<900)return;clearTimeout(h);r()}});surBillet=null;bruit('range');b.classList.add('part');await dors(220);b.hidden=true;b.classList.remove('part')}
/* ---------- les numéros qui ne sont pas sur les étiquettes */
async function jackpot(){const j=jeton;phase='service';bruit('jackpot');led.dis(['JACKPOT','! ! !'],{c:'#ff4fa0'});colle(DIT.jackpot,{c:'verte'});try{window.LUM&&LUM.vivant&&LUM.signe('gagne')}catch(e){}
  const L=CLES.slice().sort(()=>Math.random()-.5).slice(0,7);fixe=null;await Promise.all(L.map(async(c,n)=>{await dors(300+n*230);const q=casier(c),o={k:ARTICLES[c].k,p:2,x:q.x,y:q.y+.3*q.u,u:q.u,r:0};chutes.push(o);await tombe(o)}));await dors(1500);decolle();await arrive(['11'],j,null)}
async function coupure(){const j=jeton;phase='panne';bruit('coupure');mach.classList.add('eteinte');led.dis('');decolle();try{window.LUM&&LUM.vivant&&LUM.signe('noir')}catch(e){}await dors(3200);colle(DIT.coupure);await dors(2200);decolle();await dors(700);mach.classList.remove('eteinte');bruit('rallume');secoue(.5);await dors(500);colle(DIT.retour,{ms:2200});await dors(2300);if(j===jeton)repos()}
async function technicien(){const j=jeton;phase='service';bruit('ok');await led.dis(DIT.technicien,{c:'#5be08a'});await dors(1300);await led.dis(DIT.technique,{c:'#5be08a'});if(j===jeton)sers(un(CLES),j,{coince:false})}
async function cadeau(){const c=un(CLES),j=++jeton;colle(DIT.cadeau);phase='service';await dors(1500);sers(c,j,{coince:false,muet:true})}
/* ---------- les doigts */
let presse=0,pX=0,pY=0;const dans=(r,x,y,m=0)=>x>=r[0]-m&&x<=r[0]+r[2]+m&&y>=r[1]-m&&y<=r[1]+r[3]+m;
$('scene').addEventListener('pointerdown',e=>{vu=Date.now();audio();const b=mach.getBoundingClientRect(),x=(e.clientX-X0)/W,y=(e.clientY-Y0)/H;if(e.pointerType==='mouse'&&e.button)return;
  if(dans(J.enseigne,x,y)){pX=e.clientX;pY=e.clientY;clearTimeout(presse);presse=setTimeout(()=>{$('coulisses').hidden=false;regles()},900);if(phase==='repos'){bruit('gresille')}return}
  if(phase==='coince'&&surCoup){surCoup();return}
  for(const t of['1','2','3','4','5','6','7','8','9','C','0','OK'])if(dans(J['t'+t],x,y)){appuie(t);return}
  if(surTrappe&&(dans(J.trappe,x,y,.03)||dans(J.vitrine,x,y))){surTrappe();return}
  if(phase==='paiement'){if(encaisse&&dans(J.vitrine,x,y)){bruit('toc');secoue(.08)}return}
  if(dans(J.trappe,x,y,.01)){if(phase==='repos'){bruit('trappe');const s=$('trappe').style;s.opacity=1;setTimeout(()=>{s.opacity=''},520);colle(DIT.trappe,{ms:2400})}return}
  if(dans(J.monnaie,x,y,.01)&&phase==='repos'){bruit('tic');colle(un(DIT.monnaie),{ms:2400});return}
  if(phase!=='repos'&&phase!=='saisie')return;
  for(const c of CLES)if(dans(J['c'+c],x,y)||dans(J['e'+c],x,y,.004)){compose(c);return}
  bruit('toc');secoue(.22);tapes=tapes.filter(t=>Date.now()-t<5000);tapes.push(Date.now());if(tapes.length>=7&&phase==='repos'){tapes=[];cadeau()}else if(phase==='repos'&&(tapes.length===2||tapes.length===5))colle(un(DIT.toc),{ms:2400})});
addEventListener('pointerup',()=>clearTimeout(presse));addEventListener('pointercancel',()=>clearTimeout(presse));addEventListener('pointermove',e=>{if(presse&&Math.hypot(e.clientX-pX,e.clientY-pY)>26)clearTimeout(presse)});
$('billet').addEventListener('pointerdown',()=>{vu=Date.now();audio();surBillet&&surBillet()});addEventListener('contextmenu',e=>e.preventDefault());
const lestouches=e=>{if(!$('coulisses').hidden||e.ctrlKey||e.metaKey||e.altKey)return;if(surBillet&&/^(Enter| |Escape)$/.test(e.key)){e.preventDefault();vu=Date.now();surBillet();return}const t=/^\d$/.test(e.key)?e.key:e.key==='Enter'?'OK':/^(Backspace|Delete)$/.test(e.key)?'C':'';if(!t)return;e.preventDefault();vu=Date.now();audio();if(phase==='coince'&&surCoup)surCoup();else appuie(t)};addEventListener('keydown',lestouches);
/* ---------- les coulisses */
function regles(){for(const e of document.querySelectorAll('[data-regl]'))e.type==='checkbox'?e.checked=!!G[e.dataset.regl]:e.value=String(G[e.dataset.regl]);$('cNote').textContent=`${N} article${N>1?'s':''} vendu${N>1?'s':''} sur cette tablette. Numéros secrets : 00, 42, 77 et 99.`}
document.addEventListener('change',e=>{const k=e.target.dataset&&e.target.dataset.regl;if(!k)return;G[k]=e.target.type==='checkbox'?e.target.checked:+e.target.value;garde()});$('cFerme').onclick=()=>{$('coulisses').hidden=true};$('cEssai').onclick=()=>{$('coulisses').hidden=true;if(phase==='repos'){jeton++;sers(un(CLES),jeton,{coince:true})}};
if(parent!==window)document.querySelector('a.bt').hidden=true;$('cPlein').onclick=async()=>{try{document.fullscreenElement?await document.exitFullscreen():await document.documentElement.requestFullscreen({navigationUI:'hide'})}catch(e){}};
let pose=0;document.documentElement.classList.add('pose');addEventListener('mousemove',()=>{document.documentElement.classList.remove('pose');clearTimeout(pose);pose=setTimeout(()=>document.documentElement.classList.add('pose'),2500)});
/* ---------- en route */
addEventListener('resize',place);place();led.dis(DIT.invite);
Promise.all([ART,SPI].map(i=>i.decode().catch(()=>new Promise(r=>{i.onload=r;setTimeout(r,4000)})))).then(()=>{CA=ART.naturalHeight/5;CS=SPI.naturalHeight;fixe=null;peindre();return document.fonts.load('700 20px Dc').then(()=>document.fonts.load('16px Dv'))}).then(()=>{fixe=null;peindre();led.dis(DIT.invite);window.__di.pret=true});
/* les photos des billets, chargées une fois la machine en place */
setTimeout(()=>{for(const k of RANGS)im(`img/g_${k}.webp`)},2500);
window.__di={get phase(){return phase},get led(){return led.dit},get coups(){return coups},valide,compose,sers:(c,o)=>{jeton++;return sers(c,jeton,o)},billet,G,etat,colle,pret:false,W:()=>[W,H,X0,Y0,F],peindre};
})();
