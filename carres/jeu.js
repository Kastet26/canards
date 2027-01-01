/* Saute-carrés : deux lignes de six carrés projetées au sol, et rien d'autre (demande de Geoffrey du 1er janvier 2027 :
   « juste la projection, pas de musique, pas de chaussures »). Les danseurs apportent leur musique et leur pas. */
'use strict';
const $=id=>document.getElementById(id);
const REGL=[
  ['sens','Les deux lignes',[['h','Côte à côte, en travers de l’image'],['v','Côte à côte, dans la longueur']]],
  ['trait','Carrés',[['t','Tracés en blanc'],['p','Pleins, en blanc'],['c','En couleurs']]],
  ['forme','Forme de l’image au sol',[['c','Carrée'],['e','Comme l’écran']]]];
const CFG={sens:'h',trait:'t',forme:'c'};
try{Object.assign(CFG,JSON.parse(localStorage.getItem('carres_reg2')||'{}'))}catch(e){}
const URLP=new URLSearchParams(location.search);for(const k of['sens','trait','forme'])if(URLP.get(k))CFG[k]=URLP.get(k);
const COUL=['#ff4a3d','#ff9a2e','#ffd23c','#3ddc7a','#3d8bff','#a070ff'];
const cv=$('scene'),cx=cv.getContext('2d');let enJeu=false,L=null;
/* image carrée au sol sur un écran large : on compose pour un carré, étiré ensuite en largeur, et les carrés restent carrés au sol */
function calcule(){const H=innerHeight,W=CFG.forme==='c'&&innerWidth>H?H:innerWidth,ex=innerWidth/W,nx=CFG.sens==='h'?6:2,ny=CFG.sens==='h'?2:6,m=Math.min(W,H)*.02;
  /* les deux lignes sont écartées d'un demi-carré, pour que deux danseurs côte à côte ne se gênent pas */
  const ecart=.5,c=Math.min((W-2*m)/(nx+(nx===2?ecart:0)),(H-2*m)/(ny+(ny===2?ecart:0)));return{W,H,ex,nx,ny,c,ecart}}
function dessine(){const d=Math.min(2,devicePixelRatio||1);L=calcule();cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);cx.setTransform(d*L.ex,0,0,d,0,0);
  cx.fillStyle='#000';cx.fillRect(0,0,L.W,L.H);const{c,nx,ny,ecart}=L,lw=nx*c+(nx===2?ecart*c:0),lh=ny*c+(ny===2?ecart*c:0),x0=(L.W-lw)/2,y0=(L.H-lh)/2,e=c*.035;
  for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){const x=x0+i*c+(nx===2&&i?ecart*c:0),y=y0+j*c+(ny===2&&j?ecart*c:0),k=nx===6?i:j;
    if(CFG.trait==='t'){cx.strokeStyle='#fff';cx.lineWidth=e*2;cx.strokeRect(x+e*2,y+e*2,c-4*e,c-4*e)}else{cx.fillStyle=CFG.trait==='c'?COUL[k]:'#fff';cx.fillRect(x+e*1.5,y+e*1.5,c-3*e,c-3*e)}}}
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>{if(enJeu)document.body.classList.add('calme')},3000)}
function lance(plein){if(enJeu)return;if(plein!==false)try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}
  enJeu=true;document.body.classList.remove('fiche');document.body.classList.add('jeu');calme()}
function arret(){if(!enJeu)return;enJeu=false;document.body.classList.remove('jeu','calme');document.body.classList.add('fiche')}
function majFiche(){dessine();$('fDuree').textContent=`Sur une image de 2,50 m de large, chaque carré mesure environ ${Math.round(L.c/(L.W/250))} cm de côté.`;
  $('fRegl').innerHTML=REGL.map(([k,nom,Li])=>`<div class="ligne"><span>${nom}</span><div class="choix" data-k="${k}">${Li.map(([v,t],i)=>`<button type="button" data-i="${i}" aria-pressed="${CFG[k]===v}">${t}</button>`).join('')}</div></div>`).join('')}
$('fRegl').onclick=e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;CFG[k]=REGL.find(l=>l[0]===k)[2][+b.dataset.i][0];try{localStorage.setItem('carres_reg2',JSON.stringify(CFG))}catch(x){}majFiche();$('fRegl').querySelector(`[data-k="${k}"] [aria-pressed=true]`).focus()};
$('go').onclick=()=>lance();$('reglages').onclick=arret;addEventListener('keydown',e=>{if(e.key==='Escape')arret()});addEventListener('mousemove',calme);
document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&!window.__banc)arret()});addEventListener('resize',majFiche);
majFiche();if(URLP.get('auto')){window.__banc=true;lance(false)}
