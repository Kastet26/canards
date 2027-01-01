/* Saute-carrés : deux lignes de six carrés projetées au sol, et rien d'autre (demande de Geoffrey du 1er janvier 2027 :
   « juste la projection, pas de musique, pas de chaussures »). Les danseurs apportent leur musique et leur pas. */
'use strict';
const $=id=>document.getElementById(id);
const REGL=[
  ['sens','Les deux lignes',[['h','Côte à côte, en travers de l’image'],['v','Côte à côte, dans la longueur']]],
  ['cases','Cases',[[1.5,'Rectangles'],[0,'Rectangles qui remplissent l’image'],[1,'Carrés']]],
  ['trait','Dessin',[['t','Tracé en blanc'],['p','Plein, en blanc'],['c','En couleurs']]],
  ['forme','Forme de l’image au sol',[['c','Carrée'],['e','Comme l’écran']]]];
const CFG={cases:1.5,sens:'h',trait:'t',forme:'c'};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('carres_reg3')||'{}'))}catch(e){}
const URLP=new URLSearchParams(location.search);for(const k of['sens','trait','forme'])if(URLP.get(k))CFG[k]=URLP.get(k);if(URLP.get('cases')!=null)CFG.cases=+URLP.get('cases');
const COUL=['#ff4a3d','#ff9a2e','#ffd23c','#3ddc7a','#3d8bff','#a070ff'];
const cv=$('scene'),cx=cv.getContext('2d');let enJeu=false,L=null;
/* image carrée au sol sur un écran large : on compose pour un carré, étiré ensuite en largeur, et les carrés restent carrés au sol */
function calcule(){const H=innerHeight,W=CFG.forme==='c'&&innerWidth>H?H:innerWidth,ex=innerWidth/W,nx=CFG.sens==='h'?6:2,ny=CFG.sens==='h'?2:6,m=Math.min(W,H)*.03;
  /* les deux lignes se touchent. Une case : cw de large sur ch de long, le grand côté dans le sens où les deux lignes se font face ;
     « cases » = longueur / largeur (1 carré, 1,5 rectangle, 0 = tout l'espace de l'image) */
  const lw=W-2*m,lh=H-2*m,k=CFG.cases;let cw,ch;
  if(nx===6){cw=lw/6;ch=k?cw*k:lh/2;if(ch>lh/2){ch=lh/2;cw=ch/k}}else{ch=lh/6;cw=k?ch*k:lw/2;if(cw>lw/2){cw=lw/2;ch=cw/k}}
  return{W,H,ex,nx,ny,cw,ch}}
function dessine(){const d=Math.min(2,devicePixelRatio||1);L=calcule();cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);cx.setTransform(d*L.ex,0,0,d,0,0);
  cx.fillStyle='#000';cx.fillRect(0,0,L.W,L.H);const{cw,ch,nx,ny}=L,x0=(L.W-nx*cw)/2,y0=(L.H-ny*ch)/2,e=Math.min(cw,ch)*.035;
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=x0+i*cw,y=y0+j*ch,k=nx===6?i:j;
    if(CFG.trait==='t'){cx.strokeStyle='#fff';cx.lineWidth=e*2;cx.strokeRect(x,y,cw,ch)}else{cx.fillStyle=CFG.trait==='c'?COUL[k]:'#fff';cx.fillRect(x,y,cw,ch);cx.strokeStyle='#000';cx.lineWidth=e*.8;cx.strokeRect(x,y,cw,ch)}}}
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>{if(enJeu)document.body.classList.add('calme')},3000)}
function lance(plein){if(enJeu)return;if(plein!==false)try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}
  enJeu=true;document.body.classList.remove('fiche');document.body.classList.add('jeu');calme()}
function arret(){if(!enJeu)return;enJeu=false;document.body.classList.remove('jeu','calme');document.body.classList.add('fiche')}
function majFiche(){dessine();$('fDuree').textContent=`Sur une image de 2,50 m de large, chaque case mesure environ ${Math.round(L.cw/(L.W/250))} cm sur ${Math.round(L.ch/(L.W/250))} cm.`;
  $('fRegl').innerHTML=REGL.map(([k,nom,Li])=>`<div class="ligne"><span>${nom}</span><div class="choix" data-k="${k}">${Li.map(([v,t],i)=>`<button type="button" data-i="${i}" aria-pressed="${CFG[k]===v}">${t}</button>`).join('')}</div></div>`).join('')}
$('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;CFG[k]=REGL.find(l=>l[0]===k)[2][+b.dataset.i][0];try{localStorage.setItem('carres_reg3',JSON.stringify(CFG))}catch(x){}majFiche();$('fRegl').querySelector(`[data-k="${k}"] [aria-pressed=true]`).focus()};
$('go').onclick=()=>lance();$('reglages').onclick=arret;addEventListener('keydown',e=>{if(e.key==='Escape')arret()});addEventListener('mousemove',calme);
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});addEventListener('resize',majFiche);
majFiche();if(URLP.get('auto')){window.__banc=true;lance(false)}
