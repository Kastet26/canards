/* Le fantôme de la maison : ce que montre un écran à partir de l'état de la partie (le même code sur l'écran principal et sur les autres).
   AFFICHE.dessine(V, T, C) : V = l'état publié par l'écran principal, T = son heure, C = {sid, lien du QR code, maitre}.
   La pièce et le fantôme sont peints par scene.js ; ici, les lumières, les signes, les rayons des aspirateurs, la rune et tous les textes.
   Les textes sont en haut de l'image ; image au sol, un rappel retourné en bas pour ceux qui sont de l'autre côté. */
window.AFFICHE=(()=>{
const MUR=!!(window.ECRAN&&ECRAN.mur),{PIECES,SPECTRES,RUNES,lis}=FANTOME,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),TAU=Math.PI*2;
const TITRE='Cinzel,Georgia,serif',TEXTE='"Barlow Semi",system-ui,sans-serif',EMO='"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const hud=document.getElementById('hud'),X=hud.getContext('2d');let W=0,H=0,U=1,DPR=1;
function taille(){DPR=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;hud.width=Math.round(W*DPR);hud.height=Math.round(H*DPR);U=Math.min(W/1600,H/860)}
taille();addEventListener('resize',taille);
const rgb=(c,a=1)=>'rgba('+c.map(v=>Math.round(clamp(v,0,1)*255)).join(',')+','+a+')',hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255);
function police(px,o){X.font=(o.g||(o.f===TEXTE?600:700))+' '+px.toFixed(1)+'px '+(o.f||TITRE)}
/* un texte, réduit s'il dépasse max ; rend sa taille */
function txt(t,x,y,px,o={}){police(px,o);if(o.max){const w=X.measureText(t).width;if(w>o.max){px*=o.max/w;police(px,o)}}X.textAlign=o.al||'center';X.textBaseline=o.bl||'middle';
  if(o.ombre!==0){X.shadowColor='rgba(0,0,0,.9)';X.shadowBlur=px*.4;X.shadowOffsetY=px*.05}X.fillStyle=o.c||'#fff';X.fillText(t,x,y);X.shadowBlur=0;X.shadowOffsetY=0;return px}
function coupe(t,max,px,o){police(px,o);const L=[];let l='';for(const m of String(t).split(' ')){const e=l?l+' '+m:m;if(l&&X.measureText(e).width>max){L.push(l);l=m}else l=e}if(l)L.push(l);return L}
function para(t,x,y,px,max,o={}){const L=coupe(t,max,px,o);L.forEach((l,i)=>txt(l,x,y+i*px*1.22,px,o));return L.length*px*1.22}
function rr(x,y,w,h,r){X.beginPath();X.roundRect(x,y,w,h,r)}
function carte(x,y,w,h,c){rr(x,y,w,h,14*U);X.fillStyle='rgba(6,9,16,.84)';X.fill();X.lineWidth=1.5*U;X.strokeStyle=c||'rgba(190,205,235,.3)';X.stroke()}

/* ---------- le QR code ---------- */
let qrCv=null,qrU='';
function qr(u){if(u===qrU&&qrCv)return qrCv;qrU=u;const q=qrcode(0,'M');q.addData(u);q.make();const n=q.getModuleCount(),k=8;qrCv=document.createElement('canvas');qrCv.width=qrCv.height=n*k;const x=qrCv.getContext('2d');x.fillStyle='#10131a';for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(q.isDark(j,i))x.fillRect(i*k,j*k,k,k);return qrCv}

/* ---------- les bruits de cette pièce ---------- */
let evVu=-1,eclair=-99,aspN=0;const PARTOUT={fuite:1,barre:1,capture:1,minuit:1,gagne:1,perdu:1,depart:1};
/* les lampes de la maison (lib/lumieres.js, s'il est réglé) : l'écran qui mène la partie leur fait signe aux grands moments */
const LAMPES={depart:'depart',fuite:'alerte',capture:'bravo',souffle:'noir',eclair:'buzz',gagne:'gagne',perdu:'perdu'};
function bruits(V,T,moi,C,vite){for(const e of V.ev||[]){if(evVu<0)break;if(e[0]<=evVu)continue;evVu=e[0];const d=(e[1]-T)/vite;if(d<-1.5)continue;
    if(C.maitre&&window.LUM&&LAMPES[e[2]]){const q=LAMPES[e[2]];setTimeout(()=>{try{LUM.signe(q)}catch(x){}},Math.max(0,d*1000))}
    if(e[2]==='eclair'){if(e[3]===moi||!e[3]){eclair=e[1];SONS.joue('eclair',e[4],d)}continue}
    if(e[3]?e[3]===moi:(C.maitre||PARTOUT[e[2]]))SONS.joue(e[2],e[4],d)}
  if(evVu<0)evVu=(V.ev||[]).reduce((m,e)=>Math.max(m,e[0]),0)}

/* ---------- l'horloge, les bocaux, la jauge ---------- */
function horloge(x,y,r,rest,tot,alerte){X.save();X.translate(x,y);
  X.beginPath();X.arc(0,0,r,0,TAU);X.fillStyle='rgba(8,10,16,.9)';X.fill();X.lineWidth=r*.09;X.strokeStyle='#c9a86a';X.stroke();
  /* ce qu'il reste avant minuit : un arc qui se referme */
  const k=clamp(rest/tot,0,1);X.beginPath();X.arc(0,0,r*.8,-Math.PI/2-k*TAU*(tot/3600),-Math.PI/2);X.lineWidth=r*.12;X.strokeStyle=alerte?'#ff5a44':'#f3d28a';X.stroke();
  X.strokeStyle='#e9dcc0';X.lineCap='round';for(let i=0;i<12;i++){const a=i*TAU/12;X.lineWidth=r*(i%3?.03:.06);X.beginPath();X.moveTo(Math.sin(a)*r*.62,-Math.cos(a)*r*.62);X.lineTo(Math.sin(a)*r*.7,-Math.cos(a)*r*.7);X.stroke()}
  const s=86400-Math.max(0,rest),am=(s%3600)/3600*TAU,ah=(s%43200)/43200*TAU;
  X.lineWidth=r*.09;X.beginPath();X.moveTo(0,0);X.lineTo(Math.sin(ah)*r*.38,-Math.cos(ah)*r*.38);X.stroke();X.lineWidth=r*.06;X.beginPath();X.moveTo(0,0);X.lineTo(Math.sin(am)*r*.6,-Math.cos(am)*r*.6);X.stroke();
  X.beginPath();X.arc(0,0,r*.07,0,TAU);X.fillStyle='#c9a86a';X.fill();X.restore()}
const heureTexte=rest=>{const s=86400-Math.max(0,Math.ceil(rest));return s>=86400?'00:00:00':'23:'+String(Math.floor(s%3600/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0')};
function bocal(x,y,h,plein,c,vif){const w=h*.62;X.save();X.translate(x,y);
  rr(-w*.3,-h*.5,w*.6,h*.13,h*.03);X.fillStyle='#b08a4a';X.fill();
  rr(-w/2,-h*.36,w,h*.86,w*.24);X.fillStyle=plein?rgb(c,.3):'rgba(190,210,240,.08)';X.fill();X.lineWidth=h*.045;X.strokeStyle=vif?'#fff':plein?rgb(c,.95):'rgba(200,215,240,.45)';X.stroke();
  if(plein){X.shadowColor=rgb(c);X.shadowBlur=h*.4;X.beginPath();X.arc(0,h*.02,w*.24,Math.PI,0);X.lineTo(w*.24,h*.26);X.lineTo(w*.12,h*.18);X.lineTo(0,h*.26);X.lineTo(-w*.12,h*.18);X.lineTo(-w*.24,h*.26);X.closePath();X.fillStyle=rgb(c.map(v=>.5+v*.5));X.fill();X.shadowBlur=0;
    X.fillStyle='#0a0d14';X.beginPath();X.arc(-w*.09,0,w*.05,0,TAU);X.arc(w*.09,0,w*.05,0,TAU);X.fill()}
  X.restore()}
function jauge(x,y,w,h,k,c,fond){rr(x-w/2,y-h/2,w,h,h/2);X.fillStyle=fond||'rgba(4,6,10,.8)';X.fill();if(k>.004){X.save();rr(x-w/2,y-h/2,w,h,h/2);X.clip();X.fillStyle=c;X.fillRect(x-w/2,y-h/2,w*clamp(k,0,1),h);X.restore()}rr(x-w/2,y-h/2,w,h,h/2);X.lineWidth=1.5*U;X.strokeStyle='rgba(255,255,255,.55)';X.stroke()}
function rune(i,x,y,t,c,a){const p=new Path2D(RUNES[i]);X.save();X.translate(x-t/2,y-t/2);X.scale(t/100,t/100);X.lineCap='round';X.lineJoin='round';X.globalAlpha=a;
  X.shadowColor=rgb(c);X.shadowBlur=26;X.strokeStyle=rgb(c,.9);X.lineWidth=11;X.stroke(p);X.shadowBlur=0;X.strokeStyle='#fff';X.lineWidth=4.2;X.stroke(p);X.restore()}

/* ---------- le bandeau du haut : titre, précision, et le même titre retourné en bas quand l'image est au sol ---------- */
function bandeau(ti,tx,o={}){const hb=(tx?196:150)*U,g=X.createLinearGradient(0,0,0,hb);g.addColorStop(0,'rgba(3,5,10,.9)');g.addColorStop(.62,'rgba(3,5,10,.6)');g.addColorStop(1,'rgba(3,5,10,0)');X.fillStyle=g;X.fillRect(0,0,W,hb);
  const cote=o.cote==null?330*U:o.cote,max=W-2*cote;
  if(ti)txt(ti,W/2,58*U,(o.px||56)*U,{g:900,max,c:o.c||'#fff'});
  if(tx){const px=29*U,L=coupe(tx,Math.min(max,1250*U),px,{f:TEXTE});L.slice(0,2).forEach((l,i)=>txt(l,W/2,(112+i*35)*U,px,{f:TEXTE,c:'#e7ecf6',max}))}
  if(!MUR&&ti){X.save();X.translate(W/2,H-44*U);X.rotate(Math.PI);const g2=X.createLinearGradient(0,-60*U,0,60*U);g2.addColorStop(0,'rgba(3,5,10,0)');g2.addColorStop(.6,'rgba(3,5,10,.75)');g2.addColorStop(1,'rgba(3,5,10,.9)');X.fillStyle=g2;X.fillRect(-W/2,-70*U,W,120*U);txt(ti,0,0,38*U,{g:900,max:W*.8,c:o.c||'#fff'});X.restore()}}
function entete(V,T,moi,S){const P=PIECES[moi],rest=V.rt?V.rs-(T-V.T):V.rs,al=rest<60&&V.ph==='jeu';
  horloge(74*U,74*U,50*U,rest,3600,al&&Math.sin(T*6)>0);
  txt(heureTexte(rest),140*U,56*U,40*U,{f:TEXTE,g:700,al:'left',c:al?'#ff8a76':'#f6e7c2'});
  txt(P.n.toUpperCase(),140*U,98*U,23*U,{f:TEXTE,g:700,al:'left',c:P.c});
  for(let i=0;i<5;i++){const c=SPECTRES[i].c;bocal(W-(58+(4-i)*50)*U,62*U,62*U,i<V.pr,c,i===V.pr&&V.ph==='jeu'&&V.et!=='pris'&&Math.sin(T*4)>0)}
  txt('FANTÔMES PRIS : '+V.pr+' / 5',W-158*U,116*U,19*U,{f:TEXTE,g:700,c:'#cfd8ea'})}

/* ---------- l'accueil : QR code, chasseurs, écrans de la maison ---------- */
function accueil(V,T,C,moi){const n=V.n,ecr=V.ec;
  bandeau('LE FANTÔME DE LA MAISON',n?'Cinq fantômes hantent la maison. Débusquez-les et aspirez-les tous avant minuit !':'Cinq fantômes hantent la maison… Qui ose les chasser ? Scannez le QR code avec votre téléphone.',{px:70,cote:60*U,c:'#f6e7c2'});
  /* le QR code */
  const q=qr(C.lien),t=250*U,x=44*U,y=206*U;carte(x,y,t+36*U,t+108*U);X.fillStyle='#fff';rr(x+12*U,y+12*U,t+12*U,t+12*U,8*U);X.fill();X.imageSmoothingEnabled=false;X.drawImage(q,x+18*U,y+18*U,t,t);X.imageSmoothingEnabled=true;
  txt('SCANNEZ POUR CHASSER',x+(t+36*U)/2,y+t+48*U,23*U,{f:TEXTE,g:700,max:t+10*U});txt('Code de cet écran : '+V.c,x+(t+36*U)/2,y+t+80*U,20*U,{f:TEXTE,c:'#b9c4d8',max:t+10*U});
  /* les écrans */
  const w=372*U,x2=W-w-44*U,L=ecr.slice(0,6),h2=(96+L.length*40+(ecr.length<2?112:0))*U;carte(x2,y,w,h2);txt(ecr.length>1?ecr.length+' ÉCRANS HANTÉS':'UN ÉCRAN HANTÉ',x2+w/2,y+36*U,25*U,{f:TEXTE,g:700,max:w-30*U,c:'#f6e7c2'});
  L.forEach((e,i)=>{const P=PIECES[e[1]],yy=y+(84+i*40)*U;X.beginPath();X.arc(x2+34*U,yy,9*U,0,TAU);X.fillStyle=P.c;X.fill();txt(P.n+(e[0]===C.sid?'  (cet écran)':''),x2+56*U,yy,24*U,{f:TEXTE,al:'left',max:w-76*U,c:e[0]===C.sid?'#fff':'#cfd8ea'})});
  if(ecr.length<2)para('Ouvrez ce jeu sur un autre écran de la maison : il devient une autre pièce, et le fantôme passe de l’un à l’autre.',x2+w/2,y+(96+L.length*40+14)*U,19*U,w-36*U,{f:TEXTE,c:'#aab6cc'});
  /* les chasseurs */
  const J=V.jo||[],yb=H-(MUR?62:150)*U;
  if(J.length){X.font='700 '+(25*U)+'px '+TEXTE;const ws=J.map(j=>X.measureText(j[0]).width+52*U),tot=ws.reduce((a,b)=>a+b+12*U,-12*U),k=Math.min(1,(W-80*U)/tot);let xx=W/2-tot*k/2;
    J.forEach((j,i)=>{const ww=ws[i]*k;rr(xx,yb-22*U,ww,44*U,22*U);X.fillStyle='rgba(6,9,16,.86)';X.fill();X.beginPath();X.arc(xx+22*U*k,yb,10*U*k,0,TAU);X.fillStyle=COULEURS[j[1]]?COULEURS[j[1]][1]:'#fff';X.fill();txt(j[0],xx+40*U*k,yb+1*U,25*U*k,{f:TEXTE,g:700,al:'left',ombre:0});xx+=ww+12*U*k})}
  const d=V.dep?Math.max(1,Math.ceil((V.dep-T)/C.vite)):0;
  txt(n?(d?n+(n>1?' chasseurs':' chasseur')+' · la chasse commence dans '+d+' s':'La chasse va commencer…'):'En attente des chasseurs…',W/2,yb-54*U,30*U,{f:TEXTE,g:700,c:n?'#f3d28a':'#cfd8ea'})}

/* ---------- le bilan : trophées et gage ---------- */
function bilan(V,T,C){const b=V.bi;if(!b)return;X.fillStyle='rgba(3,5,10,.72)';X.fillRect(0,0,W,H);
  txt(b.g?'LA MAISON EST LIBÉRÉE !':'MINUIT A SONNÉ : LA MAISON EST À EUX',W/2,64*U,62*U,{g:900,max:W-80*U,c:b.g?'#f3d28a':'#ff8a76'});
  txt(b.res,W/2,124*U,30*U,{f:TEXTE,max:W-80*U,c:'#e7ecf6'});
  const tr=b.tr||[],n=tr.length,cw=Math.min(380*U,(W-80*U-(n-1)*20*U)/Math.max(1,n)),ch=168*U,y=176*U;let x=W/2-(n*cw+(n-1)*20*U)/2;
  for(const t of tr){carte(x,y,cw,ch,'rgba(243,210,138,.6)');txt(t[0],x+cw/2,y+34*U,23*U,{f:TEXTE,g:700,c:'#f3d28a',max:cw-24*U});X.beginPath();X.arc(x+cw/2,y+74*U,9*U,0,TAU);X.fillStyle=COULEURS[t[2]]?COULEURS[t[2]][1]:'#fff';X.fill();
    txt(t[1],x+cw/2,y+108*U,34*U,{g:700,max:cw-24*U});txt(t[3],x+cw/2,y+142*U,21*U,{f:TEXTE,c:'#cfd8ea',max:cw-24*U});x+=cw+20*U}
  if(b.gage){const gw=Math.min(1180*U,W-80*U),gy=(n?372:200)*U,px=36*U,L=coupe(b.gage[1],gw-190*U,px,{f:TEXTE}),gh=Math.max(150*U,(64+L.length*44)*U+34*U);carte(W/2-gw/2,gy,gw,gh,'rgba(255,138,118,.7)');
    txt(b.gt,W/2+50*U,gy+34*U,23*U,{f:TEXTE,g:700,c:'#ff8a76',max:gw-200*U});X.font=(84*U)+'px '+EMO;X.textAlign='center';X.textBaseline='middle';X.fillStyle='#fff';X.fillText(b.gage[0],W/2-gw/2+84*U,gy+gh/2+4*U);
    L.forEach((l,i)=>txt(l,W/2+50*U,gy+(84+i*44)*U,px,{f:TEXTE,g:600,max:gw-190*U}))}
  else txt('Chasse parfaite : pas une bourde, pas de gage. Chapeau !',W/2,(n?400:230)*U,36*U,{f:TEXTE,g:700,c:'#9be8b0',max:W-80*U});
  const d=Math.max(0,Math.ceil((V.fe-T)/C.vite));txt('Nouvelle chasse dans '+d+' s'+(C.maitre?'  ·  touche → pour rejouer tout de suite':''),W/2,H-(MUR?40:120)*U,24*U,{f:TEXTE,c:'#aab6cc'})}

/* ---------- une image ---------- */
let pieceCh='',enL=1,msgK=0;
function dessine(V,T,C){X.setTransform(DPR,0,0,DPR,0,0);X.clearRect(0,0,W,H);
  if(!V){txt(C.texte||'Recherche des autres écrans de la maison…',W/2,H*.46,34*U,{f:TEXTE,c:'#cfd8ea',max:W*.9});return}
  const moi=(V.ec.find(e=>e[0]===C.sid)||V.ec[0])[1],P=PIECES[moi];if(moi!==pieceCh){pieceCh=moi;SCENE.charge(moi)}
  const g=V.g,S=g?SPECTRES[g.k]:null,p=g?FANTOME.vol(g.W,T):null,ici=!!p&&p.r===moi,et=V.ph==='jeu'?V.et:'',col=S?S.c:[.5,1,.86];
  bruits(V,T,moi,C,C.vite);
  /* les lumières de la pièce : le feu qui vacille, la nuit quand il souffle les bougies, les éclairs */
  let no=0;if(V.no){const[a,v,b]=V.no;no=v*lis((T-a)/.8)*(b?1-lis((T-b)/.5):1)}
  const de=(T-eclair)/C.vite,fl=de>=0&&de<.9?Math.exp(-de*4.5)*(.55+.45*Math.sin(de*70)):0,vac=.86+.09*Math.sin(T*9.3)+.05*Math.sin(T*23.1),rest=V.rt?V.rs-(T-V.T):V.rs;
  const e={tps:T,lune:P.lune.map(c=>c*(1-.82*no)*(1+7*fl)),feu:P.feu.map(c=>c*vac*(1-.94*no)),lueur:col,amb:.075*(1-.8*no)*(1+3*fl),objets:[],follets:[],noir:0,flash:fl*.05,rouge:V.ph==='minuit'?.75:V.ph==='jeu'&&rest<45?.25+.2*Math.sin(T*5):0,g:null,lg:1};
  if(g){enL+=(g.en-enL)*.12}
  let ecranG=null;
  if(ici&&p.a>.01){const net=et==='sort'||et==='asp'||et==='fuite'||et==='sonne'||et==='pris'||V.ph!=='jeu',tenu=(V.as||[]).length;let a=p.a*lis((T-g.nt)/.9)*(net?1:S.voile),pose=0,cri=0,asp=0,tx=0,k=1;
    if(et==='sort'){cri=1-lis((T-V.te-.6)/1);pose=cri}else if(et==='fuite'){pose=1;cri=.45;tx=Math.sin(T*43)*.004}else if(et==='sonne'){pose=.45;cri=.85;tx=Math.sin(T*37)*.007}
    else if(et==='asp'){asp=tenu?.2+.07*Math.sin(T*9):0;pose=tenu?.6:.08;cri=tenu?.35:0;tx=tenu?Math.sin(T*31)*.002:0}else if(et==='pris'){asp=lis((T-V.te)/.8);cri=1;pose=1;k=1-.8*lis((T-V.te-.25)/1)}
    else if(V.ph==='minuit'){cri=.5+.5*Math.sin(T*7);pose=.85}
    e.g={x:p.x+tx,y:p.y+Math.sin(T*1.7+g.sd)*.012,t:.2*S.t*p.k*k,a,vx:clamp(p.vx*.3,-.45,.45),vy:clamp(-p.vy*.3,-.4,.4),pose,cri,en:.25+.75*enL,asp,rx:clamp(p.vx*2.5,-1,1),ry:clamp(-p.vy*2.5,-1,1),sd:g.sd};ecranG=SCENE.vers(e.g.x,e.g.y)}
  /* les signes : le meuble tremble, luit, ouvre les yeux */
  const O=FANTOME.objets(moi),asp=SCENE.cadre.asp||2.39;
  for(const s of V.sg||[]){if(s[0]!==moi)continue;const k=(T-s[2])/s[3],o=O[s[1]];if(k<0||k>1||!o)continue;const en=Math.sin(Math.PI*k),f=s[4],fo=s[5]||1;
    e.objets.push({i:s[1]+1,x:o.p[0],y:o.p[1],r:clamp(Math.min((o.r[2]-o.r[0])*asp,o.r[3]-o.r[1])*.5,.07,.15),tremble:f&9?en*fo:0,lueur:f&2?en*fo:0,yeux:f&4?lis(en*1.7)*fo:0,ph:s[2]%7})}
  SCENE.dessine(e);
  /* les rayons des aspirateurs : un faisceau par chasseur, de sa couleur, du bas de l'image au fantôme */
  const tenu=V.as||[];
  if(ecranG&&tenu.length&&(et==='asp'||et==='sonne'||et==='pris')){X.save();X.globalCompositeOperation='lighter';const[gx,gy]=ecranG,n=tenu.length;
    tenu.forEach((c,i)=>{const cc=hex((COULEURS[c]||COULEURS[0])[1]),bx=W*(i+1)/(n+1),by=H+10,l=Math.hypot(gx-bx,gy-by),nx=-(gy-by)/l,ny=(gx-bx)/l,w0=10*U,w1=(46+8*Math.sin(T*11+i))*U;
      const gr=X.createLinearGradient(bx,by,gx,gy);gr.addColorStop(0,rgb(cc,.5));gr.addColorStop(.75,rgb(cc,.2));gr.addColorStop(1,rgb(cc,0));X.fillStyle=gr;X.beginPath();X.moveTo(bx+nx*w0,by+ny*w0);X.lineTo(gx+nx*w1,gy+ny*w1);X.lineTo(gx-nx*w1,gy-ny*w1);X.lineTo(bx-nx*w0,by-ny*w0);X.fill();
      X.strokeStyle=rgb(cc.map(v=>.5+v*.5),.55);X.lineWidth=2.4*U;X.beginPath();for(let k=0;k<=14;k++){const q=k/14,am=Math.sin(q*Math.PI)*(9+5*Math.sin(T*23+i*2+k))*U*Math.sin(q*19-T*26+i);X.lineTo(bx+(gx-bx)*q+nx*am,by+(gy-by)*q+ny*am)}X.stroke()});X.restore()}
  /* ---------- les textes ---------- */
  if(V.ph==='attente'){accueil(V,T,C,moi);return}
  if(V.ph==='bilan'){bilan(V,T,C);return}
  let ti='',tx='',o={};const nom=k=>PIECES[k].n,ou=p?p.r:moi,seule=V.sa.length<2;
  if(V.ph==='intro'){ti='MINUIT APPROCHE…';tx='Cinq fantômes hantent la maison. Trouvez leur cachette, aspirez-les, barrez-leur la route : avant les douze coups !';o.c='#f6e7c2'}
  else if(V.ph==='gagne'){ti='LA MAISON EST LIBÉRÉE !';tx='Cinq fantômes, cinq bocaux. Bravo, chasseurs !';o.c='#f3d28a'}
  else if(V.ph==='minuit'){ti='MINUIT ! TROP TARD…';tx='Les fantômes gardent la maison jusqu’à l’aube.';o.c='#ff8a76'}
  else if(et==='annonce'){ti='FANTÔME '+(g.k+1)+' SUR 5 : '+S.n.toUpperCase();tx=S.d;o.c=rgb(col.map(v=>.45+v*.55))}
  else if(et==='vol'){ti='SUIVEZ-LE DES YEUX !';tx=seule?'Il va se cacher dans un meuble de la pièce.':'Il va se cacher dans un meuble, ici ou sur un autre écran.'}
  else if(et==='cache'){ti='OÙ SE CACHE-T-IL ?';tx='Un meuble tremble, des yeux brillent… Touchez sa cachette sur votre téléphone. Chaque erreur coûte '+V.pen+' secondes.'}
  else if(et==='sort'){ti='DÉBUSQUÉ !';tx=ici?'Le voilà ! Préparez les aspirateurs.':'Il est sorti '+PIECES[ou].dans+' !'}
  else if(et==='asp'){if(ici){ti='ASPIREZ-LE !';tx=(seule?'':'Onglet « '+nom(moi)+' » sur le téléphone. ')+'Gardez le doigt sur ASPIRER, et lâchez avant la surchauffe.'}else{ti='IL EST '+PIECES[ou].dans.toUpperCase()+' !';tx='Choisissez l’onglet « '+nom(ou)+' » sur votre téléphone pour l’aspirer.'}}
  else if(et==='fuite'&&V.fu){const f=V.fu,reste=f.bes-f.ok,combien=reste>1?'Encore '+reste+' bonnes réponses.':'Encore une bonne réponse.';
    if(seule){ti='IL VA S’ENFUIR !';tx='Touchez vite cette rune sur vos téléphones. '+combien}
    else if(moi===f.vers){ti='LA RUNE DU PASSAGE';tx='Le fantôme veut entrer ici. Touchez cette rune sur vos téléphones pour lui barrer la route ! '+combien}
    else{ti='IL VEUT FUIR '+PIECES[f.vers].vers.toUpperCase()+' !';tx='La rune qui barre le passage est affichée là-bas : criez-la aux autres ! '+combien}o.c='#ffd9a0'}
  else if(et==='sonne'){ti='PASSAGE BARRÉ !';tx=ici||seule?'Il est sonné : aspirez-le à fond !':'Il est sonné '+PIECES[ou].dans+' : aspirez-le à fond !';o.c='#9be8b0'}
  else if(et==='pris'){ti='DANS LE BOCAL !';tx=S.n+' ne hantera plus personne.';o.c='#9be8b0'}
  bandeau(ti,tx,o);entete(V,T,moi,S);
  /* la jauge du fantôme, puis le temps qui reste pour la rune */
  const yj=(tx?(coupe(tx,Math.min(W-660*U,1250*U),29*U,{f:TEXTE}).length>1?192:160):110)*U;
  if(g&&(et==='sort'||et==='asp'||et==='fuite'||et==='sonne')){jauge(W/2,yj,520*U,18*U,enL,rgb(col));txt('ÉNERGIE DU FANTÔME',W/2,yj+26*U,17*U,{f:TEXTE,g:700,c:'#cfd8ea'})}
  if(et==='fuite'&&V.fu){const f=V.fu,k=clamp((f.fin-T)/(f.fin-V.te),0,1);jauge(W/2,yj+54*U,520*U,12*U,k,k<.3?'#ff5a44':'#ffd9a0');
    if(seule||moi===f.vers){const t=Math.min(330*U,H*.36),cy=Math.min(H*.6,yj+90*U+t*.62),pu=.85+.15*Math.sin(T*6);X.beginPath();X.arc(W/2,cy,t*.66,0,TAU);X.fillStyle='rgba(4,6,12,.74)';X.fill();X.lineWidth=3*U;X.strokeStyle=rgb(col,.8);X.stroke();rune(f.bon,W/2,cy,t*.8,col,pu)}}
  /* ce qui vient de se passer : un message sous le bandeau */
  const m=V.ms;if(m&&T-m.T<4.6*C.vite&&T>=m.T){const a=clamp((T-m.T)/.25,0,1)*clamp((m.T+4.6*C.vite-T)/.5,0,1),px=30*U;police(px,{f:TEXTE,g:700});const w=Math.min(W-60*U,X.measureText(m.x).width+56*U),y=yj+(et==='fuite'?96:et==='asp'||et==='sonne'||et==='sort'?66:20)*U+(et==='fuite'&&(seule||V.fu&&moi===V.fu.vers)?Math.min(330*U,H*.36)*1.34:0);
    if(y<H-60*U){X.globalAlpha=a;rr(W/2-w/2,y-26*U,w,52*U,26*U);X.fillStyle=m.r?'rgba(70,12,8,.9)':'rgba(8,40,22,.9)';X.fill();X.lineWidth=2*U;X.strokeStyle=m.r?'#ff8a76':'#9be8b0';X.stroke();txt(m.x,W/2,y+1*U,px,{f:TEXTE,g:700,max:w-40*U,ombre:0});X.globalAlpha=1}}}
return{dessine,get piece(){return pieceCh}};
})();
