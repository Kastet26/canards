/* La hotte qui n'existe plus : la page projetée. Elle relie la scène (monde.js, dims.js), la vie (vie.js), les sons, le calage sur la vraie cuisine et les deux sortes de téléphones :
   celui de l'hôte (tous les réglages) et ceux des invités (ouvrir, pencher, lancer un vœu, tirer ensemble). Gardé dans ce navigateur : espace_cale, espace_reg, espace_code, espace_voeux. */
'use strict';
var ESPACE=(()=>{
const $=s=>document.querySelector(s),P=new URLSearchParams(location.search),ESSAI=P.has('essai'),lis=(c,d)=>{try{return JSON.parse(localStorage.getItem(c))??d}catch(e){return d}},garde=(c,v)=>{try{localStorage.setItem(c,JSON.stringify(v))}catch(e){}};
const nb=v=>typeof v==='number'&&isFinite(v),bor=(v,a,b)=>Math.max(a,Math.min(b,v)),copie=q=>q.map(p=>p.slice());
const DEF={rythme:1,monde:'auto',tirent:5,son:true,fond:false,volume:.6,clarte:1},reg=Object.assign({},DEF,lis('espace_reg',{}));
/* ---------- le calage : quatre coins pour tout l'ensemble, puis quatorze points un par un ---------- */
const COINS=[2,3,4,5],LET=['A','B','C','D'],DITC=['en haut à gauche de la face de la hotte, sur le pli','en haut à droite de la hotte','en bas à droite de la hotte','en bas à gauche de la face, sur le pli'];
const depart=()=>{const b=MONDE.boite(),k=Math.min(1,(b.bas-b.haut)/9);return MONDE.DEFAUT.map(([x,y])=>[8+(x-8)*k,4.5+(y-4.5)*k])},unites=e=>{const b=MONDE.boite();return[e.clientX/b.w*16,(e.clientY-b.y)/b.h*9]};
let q=lis('espace_cale',null),neuf=!q,mode='accueil',choisi=-1,fin=false,sale=false,tCons=0;if(!Array.isArray(q)||q.length!==14||!q.every(p=>Array.isArray(p)&&p.length===2&&p.every(nb))){q=copie(MONDE.DEFAUT);neuf=true}
const aire=L=>L.reduce((s,p,i)=>{const q=L[(i+1)%L.length];return s+p[0]*q[1]-q[0]*p[1]},0)/2,convexe=L=>L.every((p,i)=>{const q=L[(i+1)%L.length],r=L[(i+2)%L.length];return(q[0]-p[0])*(r[1]-q[1])-(q[1]-p[1])*(r[0]-q[0])>.01});
const valide=q=>q.every(p=>p.every(v=>nb(v)&&v>-12&&v<28))&&convexe(COINS.map(i=>q[i]))&&aire(COINS.map(i=>q[i]))>1&&convexe([q[7],q[10],q[9],q[8]])&&aire([q[7],q[10],q[9],q[8]])>.6&&q[1][0]<q[2][0]&&q[6][0]<q[5][0]&&q[0][0]<=q[1][0]&&q[11][0]<q[12][0]&&q[11][1]<q[12][1];
function pose(n,note=true){if(!valide(n)||!MONDE.cale(n,true))return MONDE.cale(q,true),false;q=copie(n);sale=true;clearTimeout(tCons);if(mode!=='cale')construit();if(note){neuf=false;garde('espace_cale',q)}trait();etatBientot();return true}
function construit(){if(!sale||!MONDE.R)return;sale=false;MONDE.cale(q)}
/* i : -1 tout, 0 à 13 un point, 20 à 23 les coins A à D (tout suit en perspective) */
function pousse(i,dx,dy){let n=copie(q);if(i<0)n.forEach(p=>{p[0]+=dx;p[1]+=dy});else if(i>=20){const a=COINS.map(k=>q[k]),b=copie(a);b[i-20][0]+=dx;b[i-20][1]+=dy;const h=MONDE.homog(a,b);if(!h)return false;n=q.map(p=>MONDE.hap(h,p));if(q.some(p=>h[6]*p[0]+h[7]*p[1]+1<.15))return false}else{n[i][0]+=dx;n[i][1]+=dy}return pose(n)}
function zoom(k,a=0){const m=COINS.map(i=>q[i]),x=m.reduce((s,p)=>s+p[0],0)/4,y=m.reduce((s,p)=>s+p[1],0)/4,C=Math.cos(a)*k,S=Math.sin(a)*k;return pose(q.map(([u,v])=>[x+(u-x)*C-(v-y)*S,y+(u-x)*S+(v-y)*C]))}
const GESTES={plus:()=>zoom(1.01),moins:()=>zoom(1/1.01),gauche:()=>zoom(1,-.0087),droite:()=>zoom(1,.0087),remet:()=>pose(depart())};
const tc=$('#trait'),X=tc.getContext('2d'),COUL=[[0,-1,'#ffd36b'],[-1,0,'#7fd68a'],[1,0,'#7cc4ff'],[0,1,'#ff9ec4']];
const poignees=()=>fin?q.map((p,i)=>[p,String(i+1),i]):COINS.map((k,i)=>[q[k],LET[i],20+i]);
function trait(){const bo=MONDE.boite(),W=innerWidth,H=innerHeight,ha=bo.haut,ba=bo.bas;if(mode!=='cale'){if(tc.width>1)tc.width=tc.height=1;return}if(tc.width!==W||tc.height!==H){tc.width=W;tc.height=H}X.setTransform(W/16,0,0,bo.h/9,0,bo.y);X.clearRect(0,-9,16,27);X.lineJoin='round';
 const L=(p,f,c='#fff',l=.05,ferme=true)=>{X.beginPath();p.forEach((a,k)=>k?X.lineTo(...a):X.moveTo(...a));if(ferme)X.closePath();if(f){X.fillStyle=f;X.fill()}if(l){X.lineWidth=l;X.strokeStyle=c;X.stroke()}};
 for(const[a,b]of MONDE.joints())L([a,b],0,'rgba(110,190,255,.75)',.022,false);
 L(MONDE.vitre(),'rgba(80,140,220,.18)','#6ebeff',.035);L([q[0],q[1],q[6],q[6]],'rgba(255,255,255,.10)','#fff',.03,false);L([q[1],q[2],q[5],q[6]],'rgba(255,255,255,.22)');L([q[2],q[3],q[4],q[5]],'rgba(255,255,255,.34)');L([q[0],q[1]],0,'#fff',.05,false);
 L(MONDE.robot(),'rgba(255,90,90,.35)','#ff7a7a',.03);L(MONDE.meuble(),'rgba(255,190,90,.14)','#ffbe5a',.03);
 X.textAlign='center';X.textBaseline='middle';for(const[p,n,i]of poignees()){const s=i===choisi,x=bor(p[0],.35,15.65),y=bor(p[1],ha+.35,ba-.35),r=fin?.21:.30;X.beginPath();X.arc(x,y,s?r+.07:r,0,7);X.fillStyle=s?'#ffc36b':'#eef4ff';X.fill();X.lineWidth=.04;X.strokeStyle='#0a1022';X.stroke();X.fillStyle='#141b2e';X.font=`800 ${fin?.26:.38}px Outfit,sans-serif`;X.fillText(n,x,y+.02)}
 const c=poignees().find(p=>p[2]===choisi),p=c?c[0]:q[2].map((v,k)=>(v+q[4][k])/2);for(const[dx,dy,k]of COUL){const r=.52,a=.20,x=bor(p[0],.4,15.6),y=bor(p[1],ha+.4,ba-.4);X.beginPath();X.moveTo(x+dx*(r+a),y+dy*(r+a));X.lineTo(x+dx*r-dy*a,y+dy*r+dx*a);X.lineTo(x+dx*r+dy*a,y+dy*r-dx*a);X.closePath();X.fillStyle=k;X.fill()}}
let tire=null;tc.addEventListener('pointerdown',e=>{const[x,y]=unites(e),bo=MONDE.boite();let k=-9,d=e.pointerType==='touch'?.9:.5;for(const[p,,i]of poignees()){const m=Math.hypot(bor(p[0],.35,15.65)-x,bor(p[1],bo.haut+.35,bo.bas-.35)-y);if(m<d){d=m;k=i}}choisi=k===-9?-1:k;tire=[x,y];document.body.classList.add('tire');try{tc.setPointerCapture(e.pointerId)}catch(_){}outils();trait();etatBientot()});
tc.addEventListener('pointermove',e=>{if(!tire)return;const[x,y]=unites(e);if(pousse(choisi,x-tire[0],y-tire[1]))tire=[x,y]});for(const n of['pointerup','pointercancel'])tc.addEventListener(n,()=>{tire=null;document.body.classList.remove('tire')});
const nomPoint=i=>i>=20?'Coin '+LET[i-20]+' : '+DITC[i-20]:(i+1)+' : '+MONDE.NOMS[i];
function outils(){const o=$('#outils');o.hidden=mode!=='cale'||Date.now()-hoteVu<12e3;if(o.hidden)return;const p=document.createElement('p'),r=document.createElement('div');r.className='rang';
 p.textContent=choisi>=0?nomPoint(choisi)+'. Tire-le à la souris, ou avec les flèches du clavier.':fin?'Tire chaque rond sur le vrai coin qui porte son nom. Tirer à côté des ronds déplace tout.':'Tire les coins A, B, C et D sur les quatre coins de la face de ta hotte. Le carrelage, le robot et le meuble suivent.';
 const b=(t,f,c)=>{const b=document.createElement('button');b.textContent=t;if(c)b.className=c;b.onclick=f;return b};r.append(b(fin?'Revenir aux 4 coins':'Régler point par point',()=>{fin=!fin;choisi=-1;outils();trait();etatBientot()}),b('Plus grand',GESTES.plus),b('Plus petit',GESTES.moins),b('Repartir du début',GESTES.remet),b('De l’autre côté',()=>o.classList.toggle('adroite')),b('C’est calé',()=>setMode('marche'),'fort'));o.replaceChildren(p,r)}
addEventListener('keydown',e=>{if(mode!=='cale')return;const p=e.shiftKey?.12:.015,f={ArrowLeft:[-p,0],ArrowRight:[p,0],ArrowUp:[0,-p],ArrowDown:[0,p]}[e.key];if(f){e.preventDefault();e.stopImmediatePropagation();pousse(choisi,...f)}else if(e.key==='Tab'&&!e.target.closest?.('#outils')){e.preventDefault();const L=[-1,...poignees().map(p=>p[2])];choisi=L[(L.indexOf(choisi)+(e.shiftKey?L.length-1:1))%L.length];outils();trait()}else if(e.key==='+')GESTES.plus();else if(e.key==='-')GESTES.moins();else if(e.key==='Escape'||e.key==='Enter'&&e.target===document.body)setMode('marche')},true);
/* ---------- les modes ---------- */
let parti=false;function setMode(m){if(m==='marche'&&mode==='cale')construit();mode=m;if(m!=='cale')choisi=-1;document.body.classList.toggle('debut',m==='accueil');document.body.classList.toggle('regle',m==='cale');$('#accueil').hidden=m!=='accueil';if(m==='cale')montreCode(false);if(m==='marche'&&!parti){parti=true;VIE.reveille()}outils();trait();etatBientot();annonceBientot()}
function lanceTout(m){SONS.init();setMode(m);if(!ESSAI&&!document.fullscreenElement)document.documentElement.requestFullscreen?.().then(()=>screen.orientation?.lock?.('landscape')).catch(()=>{})}
$('#bGo').onclick=()=>lanceTout('marche');$('#bCale').onclick=()=>lanceTout('cale');
let tm=0;addEventListener('pointermove',()=>{document.body.classList.add('montre');clearTimeout(tm);tm=setTimeout(()=>document.body.classList.remove('montre'),2500)});
/* sur l'ordinateur : un clic fait passer une étoile filante, la molette ouvre et ferme */
let mol=0;$('#scene').addEventListener('pointerdown',()=>{if(mode!=='marche')return;SONS.init();VIE.moment(VIE.phase==='ferme'?'ouvre':'filante')});
addEventListener('wheel',e=>{if(mode!=='marche')return;SONS.init();if(!VIE.main)mol=VIE.etat.ouvert;mol=bor(mol-Math.sign(e.deltaY)*.06,0,1);VIE.pince(mol,'souris')},{passive:true});
const SUITE=['ouvre','aspire','explose','pluie'];if(window.GEOGAME&&GEOGAME.commandes){let n=0;GEOGAME.commandes({actif:()=>mode==='marche',nom:()=>'Un grand moment',suite(){if(VIE.phase==='ferme')VIE.moment('ouvre');else if(VIE.phase==='ouvert'&&n++%2===0&&!VIE.etat.dim)VIE.moment('aspire');else VIE.moment('explose')},nomRetour:()=>'Refermer',retour(){VIE.moment('referme')}})}
/* ---------- les réglages ---------- */
function regle(o){Object.assign(reg,o);VIE.regle({rythme:reg.rythme,monde:reg.monde});SONS.regle(reg.son,reg.volume,reg.fond);MONDE.clarte=reg.clarte;garde('espace_reg',reg);besoin();etatBientot()}
function besoin(){VIE.besoin=bor(Math.min(reg.tirent,presents()),2,12)}
/* ---------- la boucle ---------- */
let avant=0,nbI=0,som=0,lent=0,sec=0,baisse=0,pause=0,essais=0;
/* l'image s'allège si l'ordinateur peine. Si l'alléger ne change rien (écran à 30 images par seconde, par exemple), elle reprend sa finesse. */
function juge(m){const n=MONDE.niveau;if(baisse){const b=baisse;baisse=0;if(m>b*.93&&n>1){MONDE.niveau=n-1;pause=240;return}}if(pause>0){pause--;return}
 if(m>24){if(++lent>=2&&n<MONDE.niveaux-1){lent=0;baisse=m;MONDE.niveau=n+1;pause=0}}else{lent=0;if(n&&++essais>=300){essais=0;MONDE.niveau=n-1}}}
function boucle(t){requestAnimationFrame(boucle);const brut=t-avant;avant=t;if(!api.pret||mode==='cale'||(ESSAI&&!P.has('vif')))return;if(brut>400){VIE.pas(.05);MONDE.image(VIE.etat);return}
 for(let r=Math.min(brut/1000,.1);r>0;r-=.034)VIE.pas(Math.min(r,.034));MONDE.image(VIE.etat);
 if(document.visibilityState==='visible'){som+=brut;if(++nbI>=60){const m=som/nbI;nbI=som=0;juge(m)}}}
let vuTire=-1,vuOuv=false;setInterval(()=>{besoin();SONS.nappe(mode==='marche'&&VIE.etat.ouvert>.5?VIE.etat.dim:-1);if(++sec%3===0)annonce();if(sec%20===0)garde('espace_voeux',{j:jour(),l:VIE.livre})},1000);setInterval(()=>{const o=VIE.etat.ouvert>.03;if(VIE.tirent!==vuTire||o!==vuOuv){vuTire=VIE.tirent;vuOuv=o;annonceBientot()}},120);
/* la soirée finit au matin : les prénoms sont gardés jusqu'à midi */
const jour=()=>new Date(Date.now()-12*3600e3).toDateString();
/* ---------- les téléphones ---------- */
let code=lis('espace_code',null);if(!code||!/^[A-Z]{4}$/.test(code.c||'')||!code.r||!code.g){const L='ABCDEFGHJKLMNPQRSTUVWXYZ',h=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(v=>L[v%24]).join('');code={c:h(4),r:h(10),g:h(8)};garde('espace_code',code)}
const BR=SUJET+code.c+'/'+code.r+'/',BG=SUJET+code.c+'/'+code.g+'/',LI=[],vus=new Map(),freins=new Map();let hoteVu=0,tEtat=0,tAnn=0;
const envoie=(s,m)=>{const j=JSON.stringify(m);for(const c of LI)if(c.connected)c.publish(s,j)};
const presents=(d=40e3)=>{const t=Date.now();let n=0;for(const[k,v]of vus){if(t-v>10*60e3)vus.delete(k);else if(t-v<d)n++}return n};
const vie=()=>({phase:VIE.phase,acte:VIE.acte,dim:VIE.etat.dim,ouv:+VIE.etat.ouvert.toFixed(2),tir:VIE.tirent,bes:VIE.besoin,marche:mode==='marche',inv:presents()});
const etat=()=>({k:'etat',mode,q:q.map(p=>p.map(v=>+v.toFixed(3))),vitre:MONDE.vitre().map(p=>p.map(v=>+v.toFixed(2))),fin,choisi,reg,muet:reg.son&&!SONS.pret,prets:[1,2,3,4].filter(k=>DIMS.pret(k)),lienG:lienG(),voeux:VIE.livre.length,...vie()});
function etatBientot(){if(tEtat||!LI.length)return;tEtat=setTimeout(()=>{tEtat=0;if(Date.now()-hoteVu<90e3)envoie(BR+'e',etat())},90)}
function annonce(){if(presents(12e4))envoie(BG+'e',{k:'etat',...vie()})}
function annonceBientot(){if(!tAnn)tAnn=setTimeout(()=>{tAnn=0;annonce();etatBientot()},130)}
const MOMENTS=new Set(['ouvre','referme','aspire','explose','ligne','filante','curieux','pluie','stop']);
function hote(m){hoteVu=Date.now();$('#telEtat').textContent='Ton téléphone est relié.';switch(m.k){case'salut':outils();envoie(BR+'e',etat());break;case'mode':if(['marche','cale'].includes(m.v))setMode(m.v);break;case'fin':fin=!!m.v;choisi=-1;trait();outils();etatBientot();break;
 case'choisi':choisi=nb(m.i)?bor(m.i|0,-1,23):-1;trait();outils();etatBientot();break;case'pousse':if(mode==='cale'&&nb(m.dx)&&nb(m.dy)){choisi=nb(m.i)?bor(m.i|0,-1,23):-1;if(choisi>13&&choisi<20)choisi=-1;pousse(choisi,bor(m.dx,-1,1),bor(m.dy,-1,1))}break;case'geste':if(mode==='cale'&&Object.hasOwn(GESTES,m.v))GESTES[m.v]();break;
 case'moment':SONS.init();if(mode!=='marche')setMode('marche');if(m.v==='minuit')VIE.moment('minuit',Date.now()+15e3+(VIE.heure()-Date.now()),String(new Date().getFullYear()+(new Date().getMonth()===11?1:0)));else if(MOMENTS.has(m.v))VIE.moment(m.v,[1,2,3,4].includes(m.d)?m.d:undefined);break;
 case'code':montreCode(m.v!==false);break;case'oublie':VIE.livre=[];garde('espace_voeux',null);etatBientot();break;
 case'reg':{const v=m.v||{},r={};for(const k of['son','fond'])if(typeof v[k]==='boolean')r[k]=v[k];if([0,1,2].includes(v.rythme))r.rythme=v.rythme;if(v.monde==='auto'||VIE.MONDES.includes(v.monde))r.monde=v.monde;if(nb(v.tirent))r.tirent=bor(v.tirent|0,2,12);if(nb(v.clarte))r.clarte=bor(v.clarte,.5,1.8);if(nb(v.volume))r.volume=bor(v.volume,0,1);regle(r)}}}
/* les invités : tout est limité, pour qu'un téléphone excité ne prenne pas toute la place */
function invite(m){const id=String(m.id||'').slice(0,12);if(!id)return;const t=Date.now();if(vus.size<200||vus.has(id)){const n=!vus.has(id);vus.set(id,t);if(n){besoin();annonceBientot()}}if(m.k==='salut'){annonceBientot();return}if(mode!=='marche')return;const F=(n,d)=>{const c=id+n;if(t-(freins.get(c)||0)<d)return false;if(freins.size>900)freins.clear();freins.set(c,t);return true};
 switch(m.k){case'pince':if(nb(m.v)&&F('pince',30))VIE.pince(bor(m.v,0,1),id);break;case'lache':VIE.lache(id);break;case'penche':if(nb(m.x)&&nb(m.y)&&F('penche',40))VIE.penche(m.x,m.y,id);break;case'tire':VIE.tire(!!m.v,id);break;
 case'voeu':{const n=String(m.n||'').replace(/[\u0000-\u001f<>]/g,'').trim().slice(0,14);if(n&&F('voeu',5000)){const r=VIE.voeu(n);envoie(BG+'e',{k:r?'voeu':'plein',de:id,r})}}}}
const lienVers=(cle,t)=>{const u=new URL('m.html',location.href);u.search=paramsManette(P.get('relais'));u.searchParams.delete('p');u.hash=code.c+'-'+cle+'-'+t;return u.href},lienG=()=>lienVers(code.g,'g');
function dessineCode(e,l){try{const q=qrcode(0,'M');q.addData(l);q.make();e.innerHTML=q.createSvgTag({cellSize:4,margin:0,scalable:true})}catch(x){}}
let tCode=0;function montreCode(v){const e=$('#invite');clearTimeout(tCode);e.hidden=!v;if(!v)return;const bo=MONDE.boite(),m=COINS.map(i=>q[i]),cx=m.reduce((s,p)=>s+p[0],0)/4,cy=m.reduce((s,p)=>s+p[1],0)/4,h=Math.min(q[5][1]-q[2][1],q[4][1]-q[3][1])/9*bo.h;e.style.left=cx/16*innerWidth+'px';e.style.top=bo.y+cy/9*bo.h+'px';e.style.setProperty('--c',bor(h*.72,140,innerHeight*.7)+'px');tCode=setTimeout(()=>montreCode(false),45e3)}
function telephones(){dessineCode($('#qrHote'),lienVers(code.r,'r'));dessineCode($('#invite .qr'),lienG());for(const r of listeRelais())try{LI.push(brancheRelais(r,[BR+'t',BG+'t'],(t,m)=>{if(!m||typeof m!=='object')return;if(t===BR+'t')hote(m);else if(t===BG+'t')invite(m)},()=>{}))}catch(e){}}
async function demarre(){VIE.son=(n,v)=>SONS.joue(n,v);VIE.prevenu=annonceBientot;VIE.pret=k=>k?DIMS.pret(k):true;{const l=lis('espace_voeux',null);if(l&&l.j===jour()&&Array.isArray(l.l))VIE.livre=l.l.filter(n=>typeof n==='string').slice(-200)}
 await Promise.all([document.fonts.load('60px Pacifico','Éà'),document.fonts.load('700 60px Cinzel','XII'),document.fonts.load('800 40px Outfit')]).catch(()=>{});
 try{await MONDE.init($('#scene'),{leger:P.has('leger'),garde:ESSAI})}catch(e){console.error(e);const s=$('#souci');s.hidden=false;s.textContent=e.message==='webgl'?'Ce navigateur ne sait pas dessiner la scène en 3D (il manque WebGL 2). Ouvre la page dans Chrome ou Edge, sur l’ordinateur relié au projecteur.':'La scène n’a pas pu se charger ('+e.message+'). Recharge la page.';return}
 if(neuf)pose(depart(),false);else if(!pose(q,false)){neuf=true;pose(depart(),false)}regle({});const forme=()=>{MONDE.taille();if(neuf)pose(depart(),false);trait()};addEventListener('resize',forme);
 VIE.etat.rest=.5;VIE.etat.mur=.3;MONDE.image(VIE.etat);setMode(P.has('marche')?'marche':'accueil');telephones();requestAnimationFrame(boucle);api.pret=true;
 /* les autres mondes se chargent ensuite, un par un */
 try{await CIEL.commun();await CIEL.charge(VIE.etat.palette?.ciel_||0);MONDE.image({...VIE.etat,dim:0,ouvert:1,boum:9});MONDE.image(VIE.etat)}catch(e){console.warn('ciel',e.message)}
 for(const k of[4,1,2,3])try{await DIMS.charge(k);if(mode!=='cale'){MONDE.image({...VIE.etat,dim:k,ouvert:1,boum:9,td:5,medu:[...Array(6)].map(()=>({p:[.2,.2,4],h:[0,-1,0],r:.1,f:.02}))});MONDE.image(VIE.etat)}   /* une image pour rien : tout est prêt sur la carte graphique, sans à-coup plus tard */
  etatBientot()}catch(e){console.warn('monde',k,e.message)}for(const k of[0,1,2,3])try{await CIEL.charge(k)}catch(e){console.warn('ciel',k,e.message)}api.complet=true}
const api={pret:false,complet:false,mode:setMode,regle,pousse,pose,gestes:GESTES,montreCode,hote,invite,get cale(){return q},get fin(){return fin},set fin(v){fin=v;trait();outils()},set choisi(v){choisi=v;trait();outils()},get etat(){return etat()},get lienHote(){return lienVers(code.r,'r')},get lienInvite(){return lienG()},get mode_(){return mode},presents,avance(s,p=1/30){for(let k=Math.round(s/p);k-->0;)VIE.pas(p);MONDE.image(VIE.etat)}};
setTimeout(demarre,0);return api})();
