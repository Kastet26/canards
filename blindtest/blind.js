/* Blind test au sol : Spotify joue un morceau de la playlist, quatre réponses sur quatre tapis, on se place sur la bonne.
   Le jeu tourne tout seul : morceau suivant, compte à rebours, réponse, et nouvelle partie à la fin. */
'use strict';
const $=i=>document.getElementById(i),LS=localStorage,TAU=Math.PI*2,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),rnd=(a=1,b=0)=>b+Math.random()*(a-b);
const melange=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const attends=ms=>new Promise(r=>setTimeout(r,ms));

/* ---------- réglages, gardés dans ce navigateur ---------- */
const REG={temps:20,manches:10,type:'mix',milieu:1,deux:1};
try{Object.assign(REG,JSON.parse(LS.getItem('bt_reg')||'{}'))}catch(e){}
/* image au mur ou sur une télé : personne ne monte sur les tapis, chacun répond en levant 1, 2, 3 ou 4 doigts ; textes dans un seul sens, bandeau en haut */
const MUR=!!(window.ECRAN&&ECRAN.mur);
const TAPIS=[{nom:'rouge',c:'#b9402d',f:'#8a2a1c',s:'rond'},{nom:'bleu',c:'#1f6d8c',f:'#154c62',s:'carre'},{nom:'vert',c:'#3c8a4e',f:'#296236',s:'triangle'},{nom:'jaune',c:'#dba32a',f:'#a87512',s:'etoile'}];
const DEMO=['Le rond rouge','Le carré bleu','Le triangle vert','L’étoile jaune'];

/* ---------- son : tic du compte à rebours, roulement, cloche de la bonne réponse ---------- */
let ac=null;const sonOn=()=>ac&&ac.state==='running';
function audio(){try{if(!ac)ac=new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume()}catch(e){}}
function note(f,d,v,type='sine',quand=0,f2){if(!sonOn())return;const a=ac.currentTime+quand,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,a);if(f2)o.frequency.exponentialRampToValueAtTime(f2,a+d);
  g.gain.setValueAtTime(0,a);g.gain.linearRampToValueAtTime(v,a+.008);g.gain.exponentialRampToValueAtTime(.0005,a+d);o.connect(g).connect(ac.destination);o.start(a);o.stop(a+d+.05)}
let bruit=null;function souffle(d,v,f,quand=0){if(!sonOn())return;if(!bruit){bruit=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const b=bruit.getChannelData(0);for(let i=0;i<b.length;i++)b[i]=Math.random()*2-1}
  const a=ac.currentTime+quand,s=ac.createBufferSource(),q=ac.createBiquadFilter(),g=ac.createGain();s.buffer=bruit;q.type='bandpass';q.frequency.value=f;q.Q.value=.9;g.gain.setValueAtTime(v,a);g.gain.exponentialRampToValueAtTime(.0005,a+d);s.connect(q).connect(g).connect(ac.destination);s.start(a);s.stop(a+d+.05)}
const tic=s=>note(s===1?1320:990,.09,.3,'triangle');
function roulement(){for(let i=0;i<22;i++)souffle(.07,.1+i*.012,240,i*.075);note(196,.5,.25,'sine',1.65,98)}
function cloche(){[[784,0],[988,.12],[1175,.24],[1568,.38]].forEach(([f,q])=>{note(f,1.3,.22,'sine',q);note(f*2.01,.5,.07,'sine',q)})}
function fanfare(){[523,659,784,1047,784,1047,1319].forEach((f,i)=>note(f,.45,.22,'triangle',i*.15))}

/* ---------- dessin ---------- */
const cv=$('c'),x=cv.getContext('2d');let W=0,H=0,D=1,m=0,g=0,bh=0,cx=0,cy=0,R=0,fond=null,plat=null,trame=null;
const TITRE=z=>'400 '+z+'px "Lilita One",system-ui,sans-serif',TEXTE=z=>'900 '+z+'px Nunito,system-ui,"Segoe UI",sans-serif';
function rr(c,px,py,w,h,r){c.beginPath();c.moveTo(px+r,py);c.arcTo(px+w,py,px+w,py+h,r);c.arcTo(px+w,py+h,px,py+h,r);c.arcTo(px,py+h,px,py,r);c.arcTo(px,py,px+w,py,r);c.closePath()}
function symbole(c,s,px,py,r){c.beginPath();if(s==='rond')c.arc(px,py,r,0,TAU);else if(s==='carre')c.rect(px-r*.86,py-r*.86,r*1.72,r*1.72);
  else if(s==='triangle'){c.moveTo(px,py-r*1.08);c.lineTo(px+r*1.02,py+r*.76);c.lineTo(px-r*1.02,py+r*.76)}
  else for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,q=k%2?r*.5:r*1.14;c.lineTo(px+Math.cos(a)*q,py+Math.sin(a)*q)}c.closePath()}
function taille(){D=Math.min(2,window.devicePixelRatio||1);W=innerWidth;H=innerHeight;cv.width=Math.round(W*D);cv.height=Math.round(H*D);
  m=Math.min(W,H);g=m*.02;bh=m*.082;const y0=bh+g*1.6,y1=H-bh-g*1.6,w=(W-3*g)/2,h=(y1-y0-g)/2;cx=W/2;cy=(y0+y1)/2;R=m*.125;
  TAPIS.forEach((t,i)=>{const dx=i%2?1:-1,dy=i>>1?1:-1;t.x=g+(i%2)*(w+g);t.y=y0+(i>>1)*(h+g);t.w=w;t.h=h;t.cw=w*.74;t.ch=h*.56;t.cx=t.x+w/2+dx*w*.07;t.cy=t.y+h/2+dy*h*.12;t.rot=[-.02,.025,.018,-.022][i];
    t.sx=t.x+w/2+dx*w*.3;t.sy=t.y+h/2-dy*h*.33});
  fond=null;CACHE.clear()}

/* décor fixe, peint une fois : parquet de chêne, quatre tapis, platine */
function peint(){const o=document.createElement('canvas');o.width=cv.width;o.height=cv.height;let c=o.getContext('2d');c.scale(D,D);
  if(!trame){const e=document.createElement('canvas');e.width=e.height=96;const k=e.getContext('2d');for(let j=0;j<96;j+=2)for(let i=0;i<96;i+=2){const v=Math.random(),t=(i+j)%4?1:0;k.fillStyle=(v>.5?'rgba(255,255,255,':'rgba(0,0,0,')+(.05+Math.random()*.16+t*.05)+')';k.fillRect(i,j,2,2)}
    k.fillStyle='rgba(0,0,0,.09)';for(let i=0;i<96;i+=6){k.fillRect(i,0,1,96);k.fillRect(0,i+3,96,1)}trame=c.createPattern(e,'repeat')}
  /* parquet */
  const ph=m/13;c.fillStyle='#a87848';c.fillRect(0,0,W,H);
  for(let y=0;y<H;y+=ph){let px=-rnd(ph*3);while(px<W){const l=ph*rnd(5.2,2.6),t=Math.random();c.fillStyle='hsl('+(26+t*8)+','+(36+rnd(10))+'%,'+(42+t*12)+'%)';c.fillRect(px,y,l+1,ph+1);
      c.globalAlpha=.11;c.strokeStyle='#4a2c12';c.lineWidth=1;for(let k=0;k<5;k++){const yy=y+rnd(ph);c.beginPath();c.moveTo(px,yy);c.bezierCurveTo(px+l*.3,yy+rnd(4,-4),px+l*.7,yy+rnd(4,-4),px+l,yy+rnd(3,-3));c.stroke()}
      if(Math.random()<.16){c.globalAlpha=.16;c.fillStyle='#3a200c';c.beginPath();c.ellipse(px+rnd(l),y+rnd(ph*.8,ph*.2),ph*.13,ph*.07,0,0,TAU);c.fill()}
      c.globalAlpha=.5;c.fillStyle='#2e1a0a';c.fillRect(px+l-1,y,1.5,ph);c.globalAlpha=1;px+=l}
    c.globalAlpha=.42;c.fillStyle='#2e1a0a';c.fillRect(0,y,W,1.5);c.globalAlpha=1}
  let v=c.createLinearGradient(0,0,W,H);v.addColorStop(0,'rgba(255,225,170,.16)');v.addColorStop(.55,'rgba(255,225,170,0)');c.fillStyle=v;c.fillRect(0,0,W,H);
  v=c.createRadialGradient(W/2,H/2,m*.35,W/2,H/2,Math.hypot(W,H)*.62);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(20,8,0,.6)');c.fillStyle=v;c.fillRect(0,0,W,H);
  /* tapis : laine tissée, galon, piqûre claire, grand symbole dans le coin extérieur */
  for(const t of TAPIS){const r=m*.034;c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=m*.03;c.shadowOffsetY=m*.008;c.fillStyle=t.c;rr(c,t.x,t.y,t.w,t.h,r);c.fill();c.restore();
    c.save();rr(c,t.x,t.y,t.w,t.h,r);c.clip();c.fillStyle=trame;c.fillRect(t.x,t.y,t.w,t.h);
    const l=c.createLinearGradient(t.x,t.y,t.x+t.w,t.y+t.h);l.addColorStop(0,'rgba(255,255,255,.12)');l.addColorStop(1,'rgba(0,0,0,.2)');c.fillStyle=l;c.fillRect(t.x,t.y,t.w,t.h);c.restore();
    c.strokeStyle=t.f;c.lineWidth=m*.016;rr(c,t.x+m*.014,t.y+m*.014,t.w-m*.028,t.h-m*.028,r*.7);c.stroke();
    c.strokeStyle='rgba(255,240,210,.8)';c.lineWidth=Math.max(1.5,m*.003);c.setLineDash([m*.012,m*.009]);rr(c,t.x+m*.03,t.y+m*.03,t.w-m*.06,t.h-m*.06,r*.5);c.stroke();c.setLineDash([]);
    c.save();c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=m*.01;c.shadowOffsetY=m*.003;c.fillStyle='#f6ecd6';symbole(c,t.s,t.sx,t.sy,Math.min(m*.046,t.h*.11));c.fill();c.restore()}
  fond=o;
  /* platine, peinte à part pour rester au-dessus des tapis : socle en noyer cerclé de laiton, disque noir à sillons */
  {const e=document.createElement('canvas');e.width=e.height=Math.ceil(R*3.2*D);c=e.getContext('2d');c.scale(D,D);c.translate(R*1.6-cx,R*1.6-cy);plat=e}
  c.save();c.shadowColor='rgba(0,0,0,.6)';c.shadowBlur=m*.04;c.shadowOffsetY=m*.012;v=c.createRadialGradient(cx-R*.4,cy-R*.5,R*.2,cx,cy,R*1.3);v.addColorStop(0,'#6b4226');v.addColorStop(1,'#3a2112');c.fillStyle=v;c.beginPath();c.arc(cx,cy,R*1.3,0,TAU);c.fill();c.restore();
  c.strokeStyle='#d9a441';c.lineWidth=m*.006;c.beginPath();c.arc(cx,cy,R*1.3-m*.003,0,TAU);c.stroke();
  v=c.createRadialGradient(cx,cy,R*.3,cx,cy,R);v.addColorStop(0,'#1c1c20');v.addColorStop(1,'#08080a');c.fillStyle=v;c.beginPath();c.arc(cx,cy,R,0,TAU);c.fill();
  c.lineWidth=1;for(let k=0;k<26;k++){c.strokeStyle='rgba(255,255,255,'+(.03+Math.random()*.05)+')';c.beginPath();c.arc(cx,cy,R*(.47+k*.02),0,TAU);c.stroke()}
  if(c.createConicGradient){v=c.createConicGradient(-.6,cx,cy);for(const[p,a]of[[0,.2],[.07,0],[.43,0],[.5,.16],[.57,0],[.93,0],[1,.2]])v.addColorStop(p,'rgba(255,255,255,'+a+')');c.fillStyle=v;c.beginPath();c.arc(cx,cy,R,0,TAU);c.arc(cx,cy,R*.46,0,TAU,true);c.fill()}}

/* texte ajusté à sa case (taille et retours à la ligne calculés une fois par texte) */
const CACHE=new Map;
function mise(txt,w,h,police,lignes){const k=txt+'|'+Math.round(w)+'|'+Math.round(h)+'|'+lignes;let r=CACHE.get(k);if(r)return r;const mots=String(txt).split(/\s+/);
  for(let z=h*.8;z>=7;z*=.93){x.font=police(z);const L=[];let l='';for(const mot of mots){const e=l?l+' '+mot:mot;if(!l||x.measureText(e).width<=w)l=e;else{L.push(l);l=mot}}L.push(l);
    if(L.length<=lignes&&L.length*z*1.14<=h&&L.every(s=>x.measureText(s).width<=w)){r={z,L};break}}
  r=r||{z:7,L:[String(txt)]};if(CACHE.size>300)CACHE.clear();CACHE.set(k,r);return r}
function ecrit(txt,px,py,w,h,col,police=TEXTE,lignes=3){const r=mise(txt,w,h,police,lignes);x.font=police(r.z);x.fillStyle=col;x.textAlign='center';x.textBaseline='middle';r.L.forEach((s,i)=>x.fillText(s,px,py+(i-(r.L.length-1)/2)*r.z*1.14))}

/* une carte de papier posée sur chaque tapis : la réponse, lisible des deux côtés */
function carte(t,i,now){const q=J.q,rep=J.ph==='reponse',txt=q?q.rep[i]:J.ph==='charge'?'…':MUR?'Réponse '+(i+1):DEMO[i],bon=rep&&q&&i===q.bon,faux=rep&&q&&i!==q.bon;
  if(faux){x.fillStyle='rgba(18,10,6,.6)';rr(x,t.x,t.y,t.w,t.h,m*.034);x.fill()}
  if(bon){const p=.5+.5*Math.sin(now*7);x.save();x.shadowColor='#ffe27a';x.shadowBlur=m*(.03+.03*p);x.strokeStyle='rgba(255,222,110,'+(.75+.25*p)+')';x.lineWidth=m*.014;rr(x,t.x+m*.007,t.y+m*.007,t.w-m*.014,t.h-m*.014,m*.03);x.stroke();x.restore()}
  if(J.ph==='stop'){x.fillStyle='rgba(18,10,6,'+(.18+.14*Math.sin(now*14+i*1.6))+')';rr(x,t.x,t.y,t.w,t.h,m*.034);x.fill()}
  x.save();x.translate(t.cx,t.cy);x.rotate(t.rot);if(bon)x.scale(1+.03*Math.sin(now*7),1+.03*Math.sin(now*7));x.globalAlpha=faux?.5:1;
  x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=m*.022;x.shadowOffsetY=m*.007;x.fillStyle=bon?'#eaffdc':'#f6ecd6';rr(x,-t.cw/2,-t.ch/2,t.cw,t.ch,m*.018);x.fill();x.shadowColor='transparent';
  x.strokeStyle=bon?'#2e9d4c':t.f;x.lineWidth=m*.006;rr(x,-t.cw/2+m*.009,-t.ch/2+m*.009,t.cw-m*.018,t.ch-m*.018,m*.012);x.stroke();
  const pad=m*.026,w=t.cw-pad*2,enc='#2a1a0c';
  if(REG.deux&&!MUR){const h=t.ch/2-pad*1.2;ecrit(txt,0,t.ch/4,w,h,enc);x.rotate(Math.PI);ecrit(txt,0,t.ch/4,w,h,enc);x.rotate(Math.PI);x.strokeStyle='rgba(60,40,20,.28)';x.lineWidth=1.5;x.setLineDash([6,6]);x.beginPath();x.moveTo(-w/2,0);x.lineTo(w/2,0);x.stroke();x.setLineDash([])}
  else ecrit(txt,0,0,w,t.ch-pad*2,enc,TEXTE,4);
  if(MUR){const r=m*.047,px=-t.cw/2+m*.012,py=-t.ch/2+m*.012;x.fillStyle=t.f;x.beginPath();x.arc(px,py,r,0,TAU);x.fill();x.strokeStyle='#f6ecd6';x.lineWidth=m*.007;x.stroke();x.font=TITRE(r*1.45);x.fillStyle='#fff8ea';x.textAlign='center';x.textBaseline='middle';x.fillText(String(i+1),px,py+r*.08)}
  if(bon){x.fillStyle='#2e9d4c';x.beginPath();x.arc(t.cw/2-m*.012,-t.ch/2+m*.012,m*.034,0,TAU);x.fill();x.strokeStyle='#fff';x.lineWidth=m*.009;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(t.cw/2-m*.03,-t.ch/2+m*.012);x.lineTo(t.cw/2-m*.017,-t.ch/2+m*.026);x.lineTo(t.cw/2+m*.006,-t.ch/2-m*.004);x.stroke()}
  x.restore()}

/* l'étiquette du disque tourne ; pochette dévoilée à la réponse ; anneau = temps qui reste */
function platine(now,reste){const rep=J.ph==='reponse'||J.ph==='fin',rl=R*(rep&&J.cover?.66:.5);x.drawImage(plat,cx-R*1.6,cy-R*1.6,R*3.2,R*3.2);
  x.save();x.translate(cx,cy);x.rotate(J.rot);x.beginPath();x.arc(0,0,rl,0,TAU);x.closePath();
  if(rep&&J.cover){x.save();x.clip();x.drawImage(J.cover,-rl,-rl,rl*2,rl*2);x.restore();x.strokeStyle='#f6ecd6';x.lineWidth=m*.005;x.stroke()}
  else{x.fillStyle='#e9c46a';x.fill();x.strokeStyle='#b5471f';x.lineWidth=rl*.09;x.beginPath();x.arc(0,0,rl*.82,0,TAU);x.stroke();x.fillStyle='#b5471f';for(let k=0;k<12;k++){x.rotate(TAU/12);x.fillRect(-rl*.02,-rl*.74,rl*.04,rl*.12)}}
  x.restore();
  if(!(rep&&J.cover)){const s=Math.ceil(reste),fin=J.ph==='ecoute'&&s<=5&&s>0,p=fin?1+.18*(1-(reste-Math.floor(reste))):1;x.save();x.translate(cx,cy);x.scale(p,p);ecrit(fin?String(s):'?',0,rl*.04,rl*1.2,rl*1.15,fin?'#a3200f':'#3a2112',TITRE,1);x.restore()}
  x.fillStyle='#0a0a0c';x.beginPath();x.arc(cx,cy,R*.035,0,TAU);x.fill();
  if(J.ph==='ecoute'){const k=clamp(reste/REG.temps,0,1);x.lineCap='round';x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=m*.016;x.beginPath();x.arc(cx,cy,R*1.15,0,TAU);x.stroke();
    x.strokeStyle=reste<=5?'#ff5a3c':'#ffcf50';x.lineWidth=m*.011;x.beginPath();x.arc(cx,cy,R*1.15,-Math.PI/2,-Math.PI/2+TAU*k);x.stroke()}
  /* bras de lecture */
  const bx=cx+R*1.02,by=cy-R*.95;x.strokeStyle='#c9ccd2';x.lineWidth=m*.007;x.lineCap='round';x.beginPath();x.moveTo(bx,by);x.lineTo(cx+R*.62,cy-R*.22);x.stroke();
  x.fillStyle='#8d9199';x.beginPath();x.arc(bx,by,m*.014,0,TAU);x.fill();x.save();x.translate(cx+R*.62,cy-R*.22);x.rotate(.55);x.fillStyle='#2b2d33';x.fillRect(-m*.01,-m*.006,m*.03,m*.016);x.restore()}

/* bandeau en bas, et le même retourné en haut pour ceux d'en face */
function bandeau(txt,or){const w=Math.min(W-2*g,m*1.7),h=bh,un=()=>{x.fillStyle='rgba(24,14,8,.9)';rr(x,-w/2,-h/2,w,h,h/2);x.fill();x.strokeStyle='rgba(230,180,90,.85)';x.lineWidth=m*.004;rr(x,-w/2+m*.006,-h/2+m*.006,w-m*.012,h-m*.012,h/2);x.stroke();ecrit(txt,0,h*.03,w-h*1.2,h*.74,or?'#ffcf50':'#f6eee3',TITRE,1)};
  if(MUR){x.save();x.translate(W/2,g*.8+h/2);un();x.restore();return}
  x.save();x.translate(W/2,H-g*.8-h/2);un();x.restore();x.save();x.translate(W/2,g*.8+h/2);x.rotate(Math.PI);un();x.restore()}
function confettis(t){const C=['#ffcf50','#ff6b4a','#4ac6ff','#7be07f','#fff','#ff9de1'];for(let i=0;i<110;i++){const a=rnd(TAU),v=m*rnd(.5,.12);J.conf.push({x:t.x+t.w/2,y:t.y+t.h/2,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:rnd(TAU),vr:rnd(9,-9),c:C[i%C.length],z:m*rnd(.016,.008),n:0,d:rnd(3.2,1.8)})}}

/* ---------- déroulé ---------- */
const J={ph:'attente',t0:0,manche:0,q:null,der:'',pool:new Map,rot:0,conf:[],msg:'',cover:null,tour:0,sec:0,vrai:false};
const phase=p=>{J.ph=p;J.t0=performance.now()/1000;J.sec=0};
const net=s=>String(s||'').replace(/\s+[-–(\[]\s*(feat|ft|with|avec|remaster|version|edit|mix|live|mono|stereo|deluxe|bonus|from|radio|single|original|acoustic|\d{4})[^]*$/i,'').trim();
const court=s=>s.length>46?s.slice(0,44).trimEnd()+'…':s;
function question(mo){const autres=[...J.pool.values()].filter(p=>p.id!==mo.id),voulu=REG.type==='mix'?(J.manche%2?'artiste':'titre'):REG.type;
  const fab=type=>{const cle=type==='artiste'?p=>p.art1:p=>net(p.nom),bonne=cle(mo);if(!bonne)return null;const vus=new Set([bonne.toLowerCase()]),L=[];
    for(const p of melange(autres)){const v=cle(p),k=(v||'').toLowerCase();if(!v||vus.has(k))continue;if(type==='artiste'&&mo.art.toLowerCase().includes(k))continue;vus.add(k);L.push(v);if(L.length===3)break}
    if(L.length<3)return null;const bon=Math.random()*4|0;L.splice(bon,0,bonne);return{type,rep:L.map(court),bon,mo}};
  return fab(voulu)||fab('titre')}
function souci(msg){J.msg=msg;phase('souci')}
async function prepare(){const tour=++J.tour,suis=()=>tour===J.tour;phase('charge');J.q=null;J.cover=null;
  if(!SPOT.on)return souci(SPOT.texte());
  const r=await SPOT.suivant();if(!suis())return;if(!r||!r.ok)await SPOT.joue();
  let mo=null;for(let k=0;k<7;k++){await attends(k?650:900);if(!suis())return;mo=await SPOT.morceau();if(!suis())return;if(mo&&mo.id!==J.der)break;if(k===3&&mo)await SPOT.suivant()}
  if(!mo)return souci(SPOT.texte());
  if(!mo.joue)SPOT.joue();
  const f=await SPOT.file();if(!suis())return;for(const p of[mo,...f])J.pool.set(p.id,p);
  const q=question(mo);if(!q)return souci('Il faut une playlist d’au moins huit morceaux différents. Lance-la dans Spotify, en lecture aléatoire.');
  if(REG.milieu&&mo.duree>100000)SPOT.avance(mo.duree*rnd(.5,.22));
  if(mo.img){const im=new Image();im.onload=()=>{if(J.q===q)J.cover=im};im.src=mo.img}
  J.der=mo.id;J.q=q;phase('ecoute')}
function avance(now){const d=now-J.t0;
  if(J.ph==='ecoute'){const reste=REG.temps-d,s=Math.ceil(reste);if(s!==J.sec){J.sec=s;if(s<=5&&s>0)tic(s)}if(reste<=0){phase('stop');roulement()}}
  else if(J.ph==='stop'&&d>1.9){phase('reponse');cloche();confettis(TAPIS[J.q.bon])}
  else if(J.ph==='reponse'&&d>7){J.manche++;if(J.manche>=REG.manches){phase('fin');J.q=null;fanfare();for(const t of TAPIS)confettis(t)}else prepare()}
  else if(J.ph==='fin'&&d>12){J.manche=0;prepare()}
  else if(J.ph==='souci'&&d>6&&J.vrai)prepare()}

let avant=0;
function image(ms){const now=ms/1000,dt=Math.min(.1,now-avant);avant=now;if(J.vrai)avance(now);
  if(!fond)peint();x.setTransform(D,0,0,D,0,0);x.drawImage(fond,0,0,W,H);
  const d=now-J.t0,reste=REG.temps-d;J.rot+=dt*(J.ph==='stop'||J.ph==='souci'?0:J.ph==='charge'?1.2:3.5);
  TAPIS.forEach((t,i)=>carte(t,i,now));platine(now,reste);
  const q=J.q,n=Math.min(J.manche+1,REG.manches)+' / '+REG.manches;
  if(J.ph==='attente')bandeau(MUR?'Blind test  ·  Répondez avec les doigts : 1, 2, 3 ou 4':'Blind test au sol');
  else if(J.ph==='charge')bandeau('Morceau '+n+'  ·  Écoutez bien…');
  else if(J.ph==='ecoute')bandeau('Morceau '+n+'  ·  '+(q.type==='artiste'?'Qui chante ?':'Quel est le titre ?')+(MUR?'  Levez 1, 2, 3 ou 4 doigts':''));
  else if(J.ph==='stop')bandeau(MUR?'Stop ! Les doigts en l’air, on ne change plus…':'Stop ! On ne bouge plus…',1);
  else if(J.ph==='reponse')bandeau(court(net(q.mo.nom))+'  ·  '+court(q.mo.art),1);
  else if(J.ph==='fin')bandeau('Fin du blind test ! Comptez vos points',1);
  else if(J.ph==='souci')bandeau(J.msg);
  J.conf=J.conf.filter(p=>p.n<p.d);for(const p of J.conf){p.n+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-1.6*dt;p.vy*=1-1.6*dt;p.r+=p.vr*dt;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.globalAlpha=clamp((p.d-p.n)*1.5,0,1);x.fillStyle=p.c;x.fillRect(-p.z/2,-p.z*.3,p.z,p.z*.6);x.restore()}
  requestAnimationFrame(image)}

/* ---------- panneau de réglages ---------- */
function majPanneau(){if(MUR){const l=document.querySelector('[data-k="deux"]');if(l)l.parentNode.style.display='none'}$('spEtat').textContent=SPOT.texte();$('spEtat').style.color=SPOT.on&&!['aucun','rien','premium','reseau'].includes(SPOT.etat)?'#7be07f':'#ffb08a';
  $('spCle').hidden=SPOT.on;$('spDeco').hidden=!SPOT.on;if(!$('cid').value)$('cid').value=SPOT.cid;$('uri').textContent=SPOT.retour;
  $('go').disabled=!SPOT.on;$('aide').textContent=SPOT.on?'Le jeu passe tout seul d’un morceau à l’autre. Bouge la souris pour retrouver le bouton Réglages.':'Connecte d’abord Spotify : c’est lui qui joue les morceaux à deviner.';
  for(const b of document.querySelectorAll('.choix button'))b.setAttribute('aria-pressed',String(REG[b.parentNode.dataset.k])===b.dataset.v)}
document.addEventListener('click',e=>{const b=e.target.closest('.choix button');if(!b)return;const k=b.parentNode.dataset.k;REG[k]=k==='type'?b.dataset.v:+b.dataset.v;LS.setItem('bt_reg',JSON.stringify(REG));CACHE.clear();majPanneau()});
$('spBtn').onclick=async()=>{if(!await SPOT.connecte($('cid').value,'blindtest'))$('spEtat').textContent='Le Client ID doit faire 32 caractères (chiffres et lettres de a à f).'};
$('spDeco').onclick=()=>{SPOT.deco();majPanneau()};
$('go').onclick=()=>{audio();try{document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen().catch(()=>{})}catch(e){}
  $('panneau').classList.add('cache');$('reglages').hidden=false;J.vrai=true;J.manche=0;J.pool.clear();calme();prepare()};
$('reglages').onclick=()=>{J.vrai=false;J.tour++;J.q=null;phase('attente');$('panneau').classList.remove('cache');$('reglages').hidden=true;document.body.classList.remove('calme');if(SPOT.on)SPOT.morceau().then(majPanneau);majPanneau()};
let tc=0;function calme(){document.body.classList.remove('calme');clearTimeout(tc);tc=setTimeout(()=>{if(J.vrai)document.body.classList.add('calme')},3000)}
addEventListener('mousemove',calme);addEventListener('resize',taille);
if(document.fonts&&document.fonts.ready)document.fonts.ready.then(()=>CACHE.clear());
taille();majPanneau();if(SPOT.on)SPOT.morceau().then(majPanneau);requestAnimationFrame(image);
GEOGAME.commandes({actif:()=>J.vrai&&['ecoute','stop','reponse','fin','souci'].includes(J.ph),suite(){J.t0-=999},nom:()=>J.ph==='ecoute'?'Voir la réponse':J.ph==='reponse'?'Morceau suivant':J.ph==='fin'?'Rejouer':'Passer'}); // touches communes
addEventListener('keydown',e=>{if(e.key==='Escape'&&J.vrai)$('reglages').click()});
window.__bt={J,REG,TAPIS};
