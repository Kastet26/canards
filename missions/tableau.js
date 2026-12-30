/* Le tableau à volets, comme dans une gare : 7 lignes de 22 lettres, chaque lettre sur un volet qui bascule.
   TABLEAU.montre(lignes) reçoit 7 paires [texte, encres]. encres : une lettre pour toute la ligne, ou une par case
   (c crème, j jaune, g gris, r volet rouge ; une ligne « r » est rouge d'un bout à l'autre). Seules les cases qui changent basculent, de gauche à droite, en passant par quelques lettres.
   creeTableau(colonnes, lignes) en fabrique un autre (la bande des autres écrans de la soirée : ensemble/missions.js).
   Tout est dessiné dans une toile : chaque lettre est peinte une fois, puis recopiée par moitiés pendant la bascule. */
function creeTableau(COLS=22,ROWS=7){
const DUREE=92,HASARD='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
  ENCRES={c:['#f3ead8',0],j:['#ffcf3a',0],g:['#8d96a6',0],r:['#fff',1]},C=[],atlas=new Map();
let cv,x,cw=0,ch=0,gx=0,gy=0,dpr=1,anim=0,vu=true,surVolets=null;
for(let i=0;i<COLS*ROWS;i++)C.push({a:' ',ac:'c',b:' ',bc:'c',z:' ',zc:'c',f:[],t:0,p:-1,t0:0});

function arrondi(y,px,py,l,h,r){y.beginPath();y.moveTo(px+r[0],py);y.lineTo(px+l-r[1],py);y.quadraticCurveTo(px+l,py,px+l,py+r[1]);y.lineTo(px+l,py+h-r[2]);y.quadraticCurveTo(px+l,py+h,px+l-r[2],py+h);
  y.lineTo(px+r[3],py+h);y.quadraticCurveTo(px,py+h,px,py+h-r[3]);y.lineTo(px,py+r[0]);y.quadraticCurveTo(px,py,px+r[0],py);y.closePath()}
function glyphe(c,e){const k=c+e;let g=atlas.get(k);if(g)return g;g=document.createElement('canvas');g.width=cw;g.height=ch;const y=g.getContext('2d'),[encre,rouge]=ENCRES[e]||ENCRES.c,r=cw*.1,m=Math.round(ch/2),t=Math.max(1,Math.round(dpr*.75));
  const haut=y.createLinearGradient(0,0,0,m),bas=y.createLinearGradient(0,m,0,ch);
  if(rouge){haut.addColorStop(0,'#dd4630');haut.addColorStop(1,'#bf301d');bas.addColorStop(0,'#a82717');bas.addColorStop(1,'#c53622')}
  else{haut.addColorStop(0,'#30343a');haut.addColorStop(1,'#212429');bas.addColorStop(0,'#181a1e');bas.addColorStop(1,'#262a2f')}
  y.fillStyle=haut;arrondi(y,0,0,cw,m,[r,r,0,0]);y.fill();y.fillStyle=bas;arrondi(y,0,m,cw,ch-m,[0,0,r,r]);y.fill();
  y.fillStyle='rgba(255,255,255,.09)';y.fillRect(r,0,cw-2*r,t);
  y.fillStyle=encre;
  if(c==='★'){y.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=(i%2?.17:.4)*cw;y.lineTo(cw/2+Math.cos(a)*q,ch*.5+Math.sin(a)*q)}y.fill()}
  else if(c==='▸'){y.beginPath();y.moveTo(cw*.26,ch*.33);y.lineTo(cw*.76,ch*.5);y.lineTo(cw*.26,ch*.67);y.fill()}
  else if(c==='█'||c==='░'){y.globalAlpha=c==='█'?1:.16;arrondi(y,cw*.14,ch*.3,cw*.72,ch*.4,[r/2,r/2,r/2,r/2]);y.fill();y.globalAlpha=1}
  else if(c!==' '){const f=ch*.77;y.font='600 '+f+'px Volet,"Arial Narrow",sans-serif';y.textAlign='center';y.textBaseline='alphabetic';const l=y.measureText(c).width,s=Math.min(1,cw*.86/l);
    y.save();y.translate(cw/2,ch*.5+f*.345);y.scale(s,1);y.fillText(c,0,0);y.restore()}
  /* la fente entre les deux moitiés, et les deux encoches de l'axe */
  y.fillStyle='rgba(0,0,0,.82)';y.fillRect(0,m-t,cw,t*2);y.fillStyle='rgba(255,255,255,.07)';y.fillRect(0,m+t,cw,t);
  y.fillStyle='rgba(0,0,0,.6)';const n=Math.round(ch*.05);y.fillRect(0,m-n,Math.round(cw*.06),n*2);y.fillRect(cw-Math.round(cw*.06),m-n,Math.round(cw*.06),n*2);
  atlas.set(k,g);return g}
function cellule(i){const c=C[i],px=(i%COLS)*(cw+gx),py=(i/COLS|0)*(ch+gy),m=Math.round(ch/2);x.clearRect(px,py,cw,ch);
  if(c.p<0){x.drawImage(glyphe(c.a,c.ac),px,py);return}
  const A=glyphe(c.a,c.ac),B=glyphe(c.b,c.bc);x.drawImage(B,0,0,cw,m,px,py,cw,m);x.drawImage(A,0,m,cw,ch-m,px,py+m,cw,ch-m);
  if(c.p<.5){const k=1-c.p*2,h=Math.max(1,m*k);x.drawImage(A,0,0,cw,m,px,py+m-h,cw,h);x.fillStyle='rgba(0,0,0,'+(.6*(1-k))+')';x.fillRect(px,py+m-h,cw,h)}
  else{const k=c.p*2-1,h=Math.max(1,(ch-m)*k);x.drawImage(B,0,m,cw,ch-m,px,py+m,cw,h);x.fillStyle='rgba(0,0,0,'+(.45*(1-k))+')';x.fillRect(px,py+m,cw,h)}}
function tout(){if(!cw)return;x.clearRect(0,0,cv.width,cv.height);for(let i=0;i<C.length;i++)cellule(i)}
function pas(T){anim=0;let encore=false,clics=0;
  for(let i=0;i<C.length;i++){const c=C[i];if(c.p<0){if(!c.f.length)continue;if(T<c.t){encore=true;continue}[c.b,c.bc]=c.f.shift();c.p=0;c.t0=T;clics++}
    c.p=(T-c.t0)/DUREE;if(c.p>=1){c.a=c.b;c.ac=c.bc;c.p=-1;c.t=T}cellule(i);if(c.p>=0||c.f.length)encore=true}
  if(clics&&surVolets)surVolets(clics);if(encore)anim=requestAnimationFrame(pas)}
const fige=()=>{cancelAnimationFrame(anim);anim=0;for(const c of C){c.a=c.z;c.ac=c.zc;c.f=[];c.p=-1}tout()};

return{COLS,ROWS,
  /* hauteur d'un tableau pour une largeur de 1 */
  get ratio(){return(ROWS*1.6+(ROWS-1)*.36)/(COLS+(COLS-1)*.1)},
  pose(toile){cv=toile;x=cv.getContext('2d')},
  /* largeur disponible en points d'écran : rend la taille prise */
  taille(l){dpr=Math.min(2,devicePixelRatio||1);cw=Math.max(6,Math.floor(l*dpr/(COLS+(COLS-1)*.1)));gx=Math.max(1,Math.round(cw*.1));ch=Math.round(cw*1.6);gy=Math.round(cw*.36);
    cv.width=COLS*cw+(COLS-1)*gx;cv.height=ROWS*ch+(ROWS-1)*gy;cv.style.width=cv.width/dpr+'px';cv.style.height=cv.height/dpr+'px';atlas.clear();tout();return[cv.width/dpr,cv.height/dpr]},
  montre(L,net){const T=performance.now(),direct=net||!vu||document.hidden||!cw;let n=0;
    for(let r=0;r<ROWS;r++){const[t,e]=L[r]||['','c'],s=[...String(t)];for(let k=0;k<COLS;k++){const c=C[r*COLS+k],z=s[k]||' ',zc=e.length>1?(z===' '?'c':e[k]||'c'):z===' '&&e!=='r'?'c':e;if(c.z===z&&c.zc===zc)continue;
      const chiffre=/\d/.test(c.z)&&/\d/.test(z)&&c.zc===zc;c.z=z;c.zc=zc;n++;if(direct)continue;
      c.f=[];if(!chiffre)for(let j=1+(k*5+r*3+n)%3;j>0;j--)c.f.push([HASARD[Math.random()*36|0],zc]);c.f.push([z,zc]);if(c.p<0)c.t=T+(chiffre?0:k*24+r*38)}}
    if(direct)fige();else if(n&&!anim)anim=requestAnimationFrame(pas);return n},
  /* caché (une autre appli est devant) : plus rien ne bouge ; de retour, le tableau est à jour d'un coup */
  vue(v){vu=v;if(!v)fige();else tout()},redessine(){atlas.clear();tout()},
  sur(f){surVolets=f},get lu(){let t='';for(let r=0;r<ROWS;r++)t+=C.slice(r*COLS,r*COLS+COLS).map(c=>c.z).join('').trim()+'\n';return t.replace(/\n+/g,'\n').trim()}}}
const TABLEAU=creeTableau();
