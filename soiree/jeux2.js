'use strict';
/* ================= Compte à rebours du Nouvel An ================= */
const VOEUX=['On s’embrasse !','Santé, bonheur et pas de danse !','Meilleurs vœux à toute la piste !','Que la fête continue !'];
/* feu d'artifice vu de dessus : des couronnes d'étincelles lumineuses qui s'ouvrent, avec leur traînée */
const FEU=[],FEUC=['#ffcf50','#ff5a4a','#5ec8ff','#7be07f','#ff8fd0','#c9a0ff','#fff3d0'],_lu={};
function lueur(c){if(_lu[c])return _lu[c];const e=document.createElement('canvas');e.width=e.height=64;const k=e.getContext('2d'),gr=k.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,'#ffffff');gr.addColorStop(.18,c);gr.addColorStop(.5,c+'55');gr.addColorStop(1,c+'00');k.fillStyle=gr;k.fillRect(0,0,64,64);return _lu[c]=e}
function fusee(px,py,c,v=1){const n=54,c2=FEUC[rnd(FEUC.length)|0],genre=rnd(3)|0;for(let i=0;i<n;i++){const a=i/n*TAU+rnd(.1),s=(genre===0?rnd(.5,.42):genre===1?(i%2?.5:.27):rnd(.52,.12))*m*v;FEU.push({x:px,y:py,vx:Math.cos(a)*s,vy:Math.sin(a)*s,c:genre===1&&i%2?c2:c,n:0,d:rnd(2.1,1.3),z:rnd(m*.02,m*.012)})}
  FEU.push({x:px,y:py,vx:0,vy:0,c:'#fff3d0',n:0,d:.4,z:m*.2})}
function feux(){x.save();x.globalCompositeOperation='lighter';x.lineCap='round';for(let i=FEU.length-1;i>=0;i--){const p=FEU[i];p.n+=dt;if(p.n>=p.d){FEU.splice(i,1);continue}p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=1-2.1*dt;p.vy*=1-2.1*dt;const k=1-p.n/p.d,a=Math.min(1,k*1.8)*(k<.3?.6+.4*Math.sin(now*40+i):1),r=p.z*(.5+.5*k);
    x.globalAlpha=a*.55;x.strokeStyle=p.c;x.lineWidth=r*.3;x.beginPath();x.moveTo(p.x,p.y);x.lineTo(p.x-p.vx*.09,p.y-p.vy*.09);x.stroke();x.globalAlpha=a;x.drawImage(lueur(p.c),p.x-r,p.y-r,2*r,2*r)}x.restore()}
const ROMAINS=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
jeu('minuit',{nom:'Compte à rebours du Nouvel An',emo:'🎆',tags:['Décor','Minuit'],
 mot:'Une grande horloge à l’heure exacte sur la piste. La dernière minute s’égrène, les dix dernières secondes s’affichent en géant, puis « Bonne année ! » et le feu d’artifice.',
 regles:['Lance le décor quand tu veux dans la soirée : l’horloge donne l’heure exacte et le temps qui reste avant minuit.','À une minute de minuit, un anneau lumineux se vide autour du cadran.','Les dix dernières secondes s’affichent en géant : tout le monde compte à voix haute.','À minuit pile : « Bonne année ! », feu d’artifice et vœux. Pour essayer avant le grand soir, choisis « Dans 1 minute ».'],
 musique:0,textes:0,defaut:{mi_c:'minuit'},
 regl:[['mi_c','Le compte à rebours finit',[['minuit','À minuit pile'],[300,'Dans 5 minutes'],[60,'Dans 1 minute']]],['deux','Rappel en bas, retourné',[[1,'Oui'],[0,'Non']]]],
 geo(){const z=zone();return{cx:z.cx,cy:z.cy,R:Math.min(z.w,z.h)*.44}},
 /* sol bleu nuit semé d'étoiles, cadran d'ivoire cerclé d'or */
 peint(c){const v=c.createRadialGradient(W/2,H*.6,0,W/2,H*.6,Math.hypot(W,H)*.62);v.addColorStop(0,'#22306a');v.addColorStop(.55,'#121c44');v.addColorStop(1,'#070b1e');c.fillStyle=v;c.fillRect(0,0,W,H);
   for(let i=0;i<170;i++){const r=rnd(m*.0042,m*.001);c.globalAlpha=rnd(.85,.2);c.fillStyle=Math.random()<.3?'#ffd98a':'#dfe8ff';c.beginPath();c.arc(rnd(W),rnd(H),r,0,TAU);c.fill()}c.globalAlpha=1;grain(c,.45);
   const {cx,cy,R}=this.geo();c.save();c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=R*.16;c.shadowOffsetY=R*.03;c.fillStyle='#2a1c08';c.beginPath();c.arc(cx,cy,R,0,TAU);c.fill();c.restore();
   let o=c.createLinearGradient(cx-R,cy-R,cx+R,cy+R);o.addColorStop(0,'#fff0b0');o.addColorStop(.3,'#c9982f');o.addColorStop(.55,'#fbe39a');o.addColorStop(.8,'#96701c');o.addColorStop(1,'#e9c868');c.fillStyle=o;c.beginPath();c.arc(cx,cy,R,0,TAU);c.fill();
   o=c.createLinearGradient(cx+R,cy+R,cx-R,cy-R);o.addColorStop(0,'#fff0b0');o.addColorStop(.5,'#a67c22');o.addColorStop(1,'#f3d98c');c.fillStyle=o;c.beginPath();c.arc(cx,cy,R*.925,0,TAU);c.fill();
   const f=c.createRadialGradient(cx-R*.25,cy-R*.3,R*.05,cx,cy,R*.9);f.addColorStop(0,'#fffdf4');f.addColorStop(.7,'#f3e6c6');f.addColorStop(1,'#d9c59a');c.fillStyle=f;c.beginPath();c.arc(cx,cy,R*.895,0,TAU);c.fill();
   c.strokeStyle='rgba(60,40,10,.35)';c.lineWidth=R*.006;c.beginPath();c.arc(cx,cy,R*.6,0,TAU);c.stroke();c.beginPath();c.arc(cx,cy,R*.895,0,TAU);c.stroke();
   for(let i=0;i<60;i++){const a=i/60*TAU,g5=i%5===0,r1=R*(g5?.8:.835),r2=R*.87;c.strokeStyle=g5?'#2a1c10':'rgba(42,28,16,.6)';c.lineWidth=R*(g5?.02:.007);c.lineCap='butt';c.beginPath();c.moveTo(cx+Math.sin(a)*r1,cy-Math.cos(a)*r1);c.lineTo(cx+Math.sin(a)*r2,cy-Math.cos(a)*r2);c.stroke()}
   c.fillStyle='#2a1c10';c.textAlign='center';c.textBaseline='middle';c.font='700 '+R*.125+'px Georgia,"Times New Roman",serif';ROMAINS.forEach((t,i)=>{const a=i/12*TAU;c.fillText(t,cx+Math.sin(a)*R*.7,cy-Math.cos(a)*R*.7+R*.008)});
   c.font='italic 400 '+R*.06+'px Georgia,serif';c.fillStyle='rgba(42,28,16,.6)';c.fillText('Bonne année',cx,cy+R*.34);ombreBords(c,.5,.4)},
 arme(){if(REG.mi_c==='minuit'){const d=new Date();d.setHours(24,0,0,0);this.cible=d.getTime();this.reel=1}else{this.cibleN=now+REG.mi_c;this.reel=0}this.sec=-1;this.feu=0},
 reste(){return this.reel?(this.cible-Date.now())/1000:this.cibleN-now},
 debut(){this.arme();this.ph='attente';FEU.length=0},
 aiguille(cx,cy,a,l,w,col,q){x.save();x.translate(cx,cy);x.rotate(a);x.shadowColor='rgba(0,0,0,.45)';x.shadowBlur=w*1.2;x.shadowOffsetX=w*.4;x.shadowOffsetY=w*.5;x.fillStyle=col;x.beginPath();x.moveTo(-w/2,q);x.lineTo(-w*.22,-l);x.lineTo(w*.22,-l);x.lineTo(w/2,q);x.closePath();x.fill();x.restore()},
 image(en){const {cx,cy,R}=this.geo(),z=zone();x.drawImage(this.fond,0,0,W,H);let r;
   if(en){r=this.reste();if(r<-(this.reel?600:40)){this.arme();r=this.reste()}}else{const d=new Date();d.setHours(24,0,0,0);r=(d-Date.now())/1000}
   const an=new Date(Date.now()+183*864e5).getFullYear(),ph=r>60?'attente':r>10?'minute':r>0?'dix':'fete',n=Math.ceil(r);
   if(en){if(ph!==this.ph){this.ph=ph;if(ph==='fete'){eclair=.9;SON.cloche();SON.bravo();SON.boum(1);confettis(cx,cy,150,CONF,1.3);FEU.length=0;this.t0=now;for(let i=0;i<6;i++)fusee(z.x+rnd(z.w),z.y+rnd(z.h),FEUC[i%FEUC.length],1.2)}}
     if(n!==this.sec){this.sec=n;if(ph==='dix'){SON.tic(1);SON.bip()}else if(ph==='minute')SON.tic(2)}
     if(ph==='fete'){this.feu-=dt;if(this.feu<=0){const vif=now-this.t0<25;this.feu=vif?rnd(.55,.18):rnd(1.3,.5);fusee(g+rnd(W-2*g),z.y+rnd(z.h),FEUC[rnd(FEUC.length)|0],rnd(1.25,.8));if(Math.random()<.5)SON.boum(.35);if(Math.random()<.25)SON.monte()}}}
   if(ph==='fete'){const k=.5+.5*Math.sin(now*3),gl=x.createRadialGradient(cx,cy,R*.2,cx,cy,R*1.5);gl.addColorStop(0,'rgba(255,214,120,'+(.2+.12*k)+')');gl.addColorStop(1,'rgba(255,214,120,0)');x.save();x.globalCompositeOperation='lighter';x.fillStyle=gl;x.fillRect(cx-R*1.5,cy-R*1.5,R*3,R*3);x.restore()}
   if(ph==='minute'||ph==='dix'){const c=ph==='dix'?'#ff5a4a':'#ffcf50';x.save();x.lineCap='round';x.strokeStyle='rgba(0,0,0,.5)';x.lineWidth=R*.055;x.beginPath();x.arc(cx,cy,R*1.075,0,TAU);x.stroke();x.strokeStyle=c;x.shadowColor=c;x.shadowBlur=m*.025;x.lineWidth=R*.04;x.beginPath();x.arc(cx,cy,R*1.075,-Math.PI/2,-Math.PI/2+TAU*clamp(r/60,.002,1));x.stroke();x.restore()}
   const T=((86400-r)%43200+43200)%43200;x.save();x.globalAlpha=ph==='dix'?.3:1;this.aiguille(cx,cy,T/43200*TAU,R*.46,R*.075,'#1c130a',R*.09);this.aiguille(cx,cy,(T%3600)/3600*TAU,R*.72,R*.055,'#1c130a',R*.1);this.aiguille(cx,cy,(T%60)/60*TAU,R*.78,R*.022,'#c0392b',R*.2);
   const b=x.createRadialGradient(cx-R*.015,cy-R*.015,0,cx,cy,R*.05);b.addColorStop(0,'#fff0b0');b.addColorStop(1,'#96701c');x.fillStyle=b;x.beginPath();x.arc(cx,cy,R*.048,0,TAU);x.fill();x.restore();
   if(ph==='dix'){const fr=n-r,zf=R*.95*(1+.28*Math.pow(1-fr,3));x.save();x.fillStyle='rgba(12,16,40,.85)';x.beginPath();x.arc(cx,cy,R*.64,0,TAU);x.fill();x.font=TITRE(zf);x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ffe9a8';x.shadowColor='#ff8a3a';x.shadowBlur=m*.04;x.fillText(n,cx,cy+zf*.05);x.restore()}
   feux();
   const fmt=()=>{const h=Math.floor(n/3600),mn=Math.floor(n%3600/60),s=n%60;return h?h+' h '+String(mn).padStart(2,'0')+' min':mn?mn+' min '+String(s).padStart(2,'0')+' s':s+' s'};
   if(ph==='attente'){haut({etq:!en||this.reel?'AVANT MINUIT':'AVANT LE GRAND MOMENT',emo:'🕛',txt:fmt(),sous:'L’année '+an+' arrive',lignes:1});bas(fmt())}
   else if(ph==='minute'){haut({etq:'DERNIÈRE MINUTE',emo:'🥂',txt:n+' secondes',sous:'Tous sur la piste, un verre à la main',prog:r/60,lignes:1});bas(n+' secondes')}
   else if(ph==='dix'){haut({etq:'TOUS ENSEMBLE !',txt:String(n),sous:'On compte à voix haute',c:'#ff6b5e',lignes:1});bas(String(n),'#ff6b5e')}
   else{haut({etq:'MINUIT !',emo:'🎆',txt:'Bonne année '+an+' !',sous:VOEUX[Math.floor(-r/8)%VOEUX.length],lignes:1});bas('Bonne année '+an+' !')}}});

/* ================= Piste de danse lumineuse ================= */
const PALETTES={disco:[350,24,48,140,192,262,312],chaud:[352,10,24,38,50,322],froid:[186,206,226,256,282,158]};
jeu('piste',{nom:'Piste de danse lumineuse',emo:'🕺',tags:['Décor','Danse'],
 mot:'De grandes dalles de verre qui s’allument en damiers, vagues, anneaux et pluie de couleurs, au tempo que tu choisis. Un décor pour danser dessus.',
 regles:['Mets ta musique, lance le décor et dansez sur les dalles.','Les motifs changent tout seuls, toutes les huit mesures.','Choisis le tempo le plus proche de ta musique : calme, moyen ou rapide.','Aucun texte à lire, aucune règle : c’est une piste de danse.'],
 musique:0,textes:0,defaut:{pi_bpm:110,pi_pal:'disco',pi_n:6},
 regl:[['pi_bpm','Tempo',[[92,'Calme'],[110,'Moyen'],[126,'Rapide']]],['pi_pal','Couleurs',[['disco','Disco'],['chaud','Chaudes'],['froid','Froides']]],['pi_n','Dalles',[[5,'Grandes'],[6,'Moyennes'],[8,'Petites']]]],
 grille(){const c=m/REG.pi_n,nx=Math.max(2,Math.round(W/c)),ny=Math.max(2,Math.round(H/c));return{nx,ny,cw:W/nx,ch:H/ny}},
 /* la toile « fond » se pose PAR-DESSUS les couleurs : reflets du verre, diffuseur, cadre d'aluminium */
 peint(c){const {nx,ny,cw,ch}=this.grille(),e=Math.min(cw,ch)*.035;
   for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const px=i*cw,py=j*ch;c.save();c.beginPath();c.rect(px,py,cw,ch);c.clip();
     let v=c.createRadialGradient(px+cw/2,py+ch/2,0,px+cw/2,py+ch/2,Math.max(cw,ch)*.75);v.addColorStop(0,'rgba(255,255,255,.2)');v.addColorStop(.45,'rgba(255,255,255,.04)');v.addColorStop(.75,'rgba(0,0,0,.08)');v.addColorStop(1,'rgba(0,0,0,.5)');c.fillStyle=v;c.fillRect(px,py,cw,ch);
     c.strokeStyle='rgba(255,255,255,.055)';c.lineWidth=1;for(let k=1;k<4;k++){c.beginPath();c.moveTo(px+cw*k/4,py);c.lineTo(px+cw*k/4,py+ch);c.moveTo(px,py+ch*k/4);c.lineTo(px+cw,py+ch*k/4);c.stroke()}
     v=c.createLinearGradient(px,py,px+cw*.6,py+ch*.6);v.addColorStop(0,'rgba(255,255,255,.2)');v.addColorStop(.35,'rgba(255,255,255,.03)');v.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=v;c.beginPath();c.moveTo(px,py);c.lineTo(px+cw*.75,py);c.lineTo(px,py+ch*.75);c.closePath();c.fill();c.restore()}
   c.fillStyle='#101014';for(let i=0;i<=nx;i++)c.fillRect(i*cw-e,0,2*e,H);for(let j=0;j<=ny;j++)c.fillRect(0,j*ch-e,W,2*e);
   c.fillStyle='rgba(255,255,255,.13)';for(let i=0;i<=nx;i++)c.fillRect(i*cw-e*.25,0,e*.5,H);for(let j=0;j<=ny;j++)c.fillRect(0,j*ch-e*.25,W,e*.5);
   c.fillStyle='#2c2c34';for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){c.beginPath();c.arc(i*cw,j*ch,e*1.5,0,TAU);c.fill()}},
 debut(){this.ph='danse';this.v=null},
 image(en){const G=this.grille(),{nx,ny,cw,ch}=G,N=nx*ny,P=PALETTES[REG.pi_pal]||PALETTES.disco,L=P.length,b=now*REG.pi_bpm/60,bi=Math.floor(b),fb=b-bi,motif=Math.floor(b/32)%6,ci=(nx-1)/2,cj=(ny-1)/2;
   if(!this.v||this.v.length!==N){this.v=new Float32Array(N);this.t=new Float32Array(N);this.h=new Float32Array(N);this.pl=new Float32Array(N);this.bp=-1;
     this.sp=[];let a=0,z=0,c=nx-1,d=ny-1;while(a<=c&&z<=d){for(let i=a;i<=c;i++)this.sp.push(z*nx+i);for(let j=z+1;j<=d;j++)this.sp.push(j*nx+c);if(z<d)for(let i=c-1;i>=a;i--)this.sp.push(d*nx+i);if(a<c)for(let j=d-1;j>z;j--)this.sp.push(j*nx+a);a++;z++;c--;d--}
     this.rg=new Int16Array(N);this.sp.forEach((k,i)=>this.rg[k]=i)}
   if(bi!==this.bp){this.bp=bi;for(let k=0;k<Math.max(3,N/7);k++){const q=rnd(N)|0;this.pl[q]=1;this.h[q]=P[rnd(L)|0]}}
   for(let q=0;q<N;q++){this.pl[q]=Math.max(0,this.pl[q]-dt*1.5);const i=q%nx,j=(q-i)/nx;let v=.06,h=P[0];
     if(motif===0){const on=(i+j+bi)%2===0;v=on?1-.55*fb:.07;h=P[(Math.floor(bi/2)+((i+j)%2)*2)%L]}
     else if(motif===1){v=Math.pow(Math.max(0,Math.sin((i+j)*.75-b*Math.PI/2)),2)*.95+.05;h=P[(Math.floor((i+j)/2)+Math.floor(b/8))%L]}
     else if(motif===2){const d=Math.round(Math.max(Math.abs(i-ci),Math.abs(j-cj)));v=((d-bi)%3+3)%3===0?1-.5*fb:.07;h=P[(d+Math.floor(bi/3))%L]}
     else if(motif===3){v=this.pl[q]*.95+.05;h=this.h[q]}
     else if(motif===4){const age=((Math.floor(b*2)-this.rg[q])%N+N)%N,lg=Math.max(6,N*.3);v=age<lg?1-.9*age/lg:.06;h=P[(Math.floor(b/8)+(age>lg/2?1:0))%L]}
     else{const qd=(i>ci?1:0)+(j>cj?2:0),o=[0,1,3,2][qd];v=(bi%4)===o?1-.4*fb:(bi%4)===(o+2)%4?.35:.07;h=P[(o+Math.floor(bi/4))%L]}
     if(motif!==3)this.h[q]=h;this.t[q]=v;this.v[q]+=(v-this.v[q])*Math.min(1,dt*(v>this.v[q]?26:9))}
   x.fillStyle='#000';x.fillRect(0,0,W,H);
   for(let q=0;q<N;q++){const i=q%nx,j=(q-i)/nx,v=this.v[q];x.fillStyle='hsl('+this.h[q]+','+(94-v*10)+'%,'+(6+v*50)+'%)';x.fillRect(i*cw,j*ch,cw+1,ch+1)}
   x.drawImage(this.fond,0,0,W,H);
   x.save();x.globalCompositeOperation='lighter';for(let q=0;q<N;q++){const v=this.v[q];if(v<.45)continue;const i=q%nx,j=(q-i)/nx,px=(i+.5)*cw,py=(j+.5)*ch,r=Math.max(cw,ch)*.95,gl=x.createRadialGradient(px,py,0,px,py,r);gl.addColorStop(0,'hsla('+this.h[q]+',100%,74%,'+(.5*(v-.45)/.55)+')');gl.addColorStop(1,'hsla('+this.h[q]+',95%,60%,0)');x.fillStyle=gl;x.fillRect(px-r,py-r,2*r,2*r)}x.restore()}});

/* ================= Chaises musicales « tous serrés » ================= */
const COUSSINS=[['#c8553d','terracotta'],['#e0a526','moutarde'],['#6b8f71','vert sauge'],['#2f7a9c','bleu'],['#8e4a6b','prune'],['#ecdfc4','crème'],['#d98b9a','rose'],['#59606e','gris ardoise']];
const PELAGES=[{c:'#d98a3d',s:'#a55b1c',v:'#f6e3c8',n:'roux'},{c:'#8d9199',s:'#5c616b',v:'#e6e8ec',n:'gris'},{c:'#2d2d33',s:'#0e0e12',v:'#f3f3f3',n:'noir'},{c:'#efe4d0',s:'#b99c7c',v:'#ffffff',n:'blanc'},{c:'#b0875a',s:'#6b4a2a',v:'#f0dfc4',n:'tigré'},{c:'#e9d9bd',s:'#5a4030',v:'#fff',n:'siamois'},{c:'#f0a35a',s:'#3a2c24',v:'#fff',n:'tricolore'}];
const miaou=()=>{note(520,.2,.14,'triangle',0,790);note(790,.42,.14,'triangle',.18,470)};
function coussin(px,py,r,col,f=0){x.save();x.fillStyle='rgba(0,0,0,.38)';x.beginPath();x.ellipse(px+r*.08,py+r*.12,r*1.02,r*1.0,0,0,TAU);x.fill();
  if(f>0){x.shadowColor='#fff6d8';x.shadowBlur=r*.7*f}const gr=x.createRadialGradient(px-r*.3,py-r*.35,r*.1,px,py,r);gr.addColorStop(0,'#ffffff');gr.addColorStop(.12,col);gr.addColorStop(.8,col);gr.addColorStop(1,'rgba(0,0,0,.55)');x.fillStyle=col;x.beginPath();x.arc(px,py,r,0,TAU);x.fill();x.shadowBlur=0;
  x.globalAlpha=.55;x.fillStyle=gr;x.beginPath();x.arc(px,py,r,0,TAU);x.fill();x.globalAlpha=1;
  x.strokeStyle='rgba(0,0,0,.2)';x.lineWidth=r*.035;for(let k=0;k<10;k++){const a=k/10*TAU;x.beginPath();x.moveTo(px+Math.cos(a)*r*.14,py+Math.sin(a)*r*.14);x.quadraticCurveTo(px+Math.cos(a+.18)*r*.6,py+Math.sin(a+.18)*r*.6,px+Math.cos(a)*r*.95,py+Math.sin(a)*r*.95);x.stroke()}
  x.strokeStyle='rgba(0,0,0,.3)';x.lineWidth=r*.07;x.beginPath();x.arc(px,py,r*.96,0,TAU);x.stroke();x.strokeStyle='rgba(255,255,255,.25)';x.lineWidth=r*.025;x.beginPath();x.arc(px,py,r*.9,0,TAU);x.stroke();
  x.fillStyle='rgba(0,0,0,.35)';x.beginPath();x.arc(px,py,r*.13,0,TAU);x.fill();x.fillStyle=col;x.beginPath();x.arc(px-r*.01,py-r*.015,r*.1,0,TAU);x.fill();x.fillStyle='rgba(255,255,255,.35)';x.beginPath();x.arc(px-r*.04,py-r*.045,r*.035,0,TAU);x.fill();x.restore()}
/* le chat vu de dessus : en marche (k=0) ou roulé en boule (k=1) */
function chat(px,py,r,P,a,k){x.save();x.translate(px,py);
  if(k<.5){x.rotate(a);const pas=Math.sin(now*11);x.fillStyle='rgba(0,0,0,.3)';x.beginPath();x.ellipse(r*.05,r*.1,r*.85,r*.4,0,0,TAU);x.fill();
    x.strokeStyle=P.c;x.lineCap='round';x.lineWidth=r*.15;x.beginPath();x.moveTo(-r*.7,0);x.bezierCurveTo(-r*1.05,r*.3*Math.sin(now*4),-r*1.3,-r*.3*Math.sin(now*4+1),-r*1.55,r*.2*Math.sin(now*4+2));x.stroke();
    x.fillStyle=P.v;for(const[u,w,s]of[[.42,.3,1],[.42,-.3,-1],[-.45,.3,-1],[-.45,-.3,1]]){x.beginPath();x.ellipse(r*(u+.13*pas*s),r*w,r*.13,r*.1,0,0,TAU);x.fill()}
    x.fillStyle=P.c;x.beginPath();x.ellipse(0,0,r*.78,r*.34,0,0,TAU);x.fill();x.strokeStyle=P.s;x.lineWidth=r*.06;for(let i=-2;i<=2;i++){x.beginPath();x.moveTo(i*r*.2,-r*.2);x.quadraticCurveTo(i*r*.2+r*.05,0,i*r*.2,r*.2);x.stroke()}
    x.fillStyle=P.c;x.beginPath();x.moveTo(r*.78,-r*.26);x.lineTo(r*1.02,-r*.36);x.lineTo(r*.98,-r*.1);x.fill();x.beginPath();x.moveTo(r*.78,r*.26);x.lineTo(r*1.02,r*.36);x.lineTo(r*.98,r*.1);x.fill();
    x.beginPath();x.arc(r*.88,0,r*.27,0,TAU);x.fill();x.fillStyle=P.s;x.beginPath();x.arc(r*1.14,0,r*.035,0,TAU);x.fill()}
  else{const s=1+.035*Math.sin(now*1.6);x.rotate(a);x.scale(s,s);x.fillStyle='rgba(0,0,0,.28)';x.beginPath();x.arc(r*.04,r*.07,r*.74,0,TAU);x.fill();
    x.fillStyle=P.c;x.beginPath();x.arc(0,0,r*.7,0,TAU);x.fill();x.strokeStyle=P.s;x.lineWidth=r*.07;x.lineCap='round';for(let i=0;i<5;i++){const b=2.2+i*.42;x.beginPath();x.arc(0,0,r*.5,b,b+.2);x.stroke();x.beginPath();x.arc(0,0,r*.33,b+.1,b+.25);x.stroke()}
    x.strokeStyle=P.c;x.lineWidth=r*.2;x.beginPath();x.arc(0,0,r*.72,.5,2.6);x.stroke();x.strokeStyle=P.s;x.lineWidth=r*.2;x.beginPath();x.arc(0,0,r*.72,.42,.62);x.stroke();
    const hx=r*.36,hy=-r*.3;x.fillStyle=P.c;x.beginPath();x.moveTo(hx-r*.02,hy-r*.26);x.lineTo(hx+r*.05,hy-r*.5);x.lineTo(hx+r*.2,hy-r*.28);x.fill();x.beginPath();x.moveTo(hx+r*.22,hy-r*.12);x.lineTo(hx+r*.47,hy-r*.2);x.lineTo(hx+r*.33,hy+r*.06);x.fill();
    x.beginPath();x.arc(hx,hy,r*.3,0,TAU);x.fill();x.fillStyle=P.v;x.beginPath();x.ellipse(hx-r*.1,hy+r*.1,r*.14,r*.11,-.8,0,TAU);x.fill();
    x.strokeStyle=P.s;x.lineWidth=r*.03;x.beginPath();x.arc(hx+r*.02,hy-r*.08,r*.07,2.2,3.9);x.stroke();x.beginPath();x.arc(hx+r*.15,hy+r*.06,r*.07,2.2,3.9);x.stroke()}
  x.restore()}
jeu('serres',{nom:'Chaises musicales « tous serrés »',emo:'🐈',tags:['Musique','Tout le groupe'],
 mot:'On danse autour des coussins. La musique coupe : tous sur un coussin ! À chaque manche, un chat en prend un pour sa sieste. Personne n’est éliminé : on se serre de plus en plus.',
 regles:['On danse autour des coussins tant que la musique joue.','À la coupure, tout le monde doit avoir un pied sur un coussin libre. À plusieurs sur le même, c’est permis : on se tient.','Un chat vient alors s’endormir sur un coussin : celui-là ne compte plus.','À la fin, tout le groupe doit tenir sur le dernier coussin. Personne n’est jamais éliminé.'],
 musique:1,textes:1,defaut:{se_n:6,se_t:10},
 regl:[['se_n','Coussins au départ',[[5,'5'],[6,'6'],[8,'8']]],['se_t','Temps pour se placer',[[8,'8 s'],[10,'10 s'],[15,'15 s']]]],
 /* parquet clair et grand tapis de salon */
 peint(c){parquet(c,{n:14,teinte:30,clair:44,sat:32});const z=zone(),px=z.x+z.w*.02,py=z.y+z.h*.01,w=z.w*.96,h=z.h*.98,fr=m*.02;
   c.save();c.shadowColor='rgba(0,0,0,.5)';c.shadowBlur=m*.03;c.shadowOffsetY=m*.008;c.fillStyle='#173f45';rr(c,px+fr,py,w-2*fr,h,m*.012);c.fill();c.restore();
   c.strokeStyle='#eadfc6';c.lineWidth=1.6;c.globalAlpha=.85;for(let yy=py+3;yy<py+h-2;yy+=m*.008){c.beginPath();c.moveTo(px,yy);c.lineTo(px+fr,yy+rnd(2,-2));c.moveTo(px+w-fr,yy);c.lineTo(px+w,yy+rnd(2,-2));c.stroke()}c.globalAlpha=1;
   const b1=m*.03,b2=m*.075;c.strokeStyle='#d9c79e';c.lineWidth=m*.012;rr(c,px+fr+b1,py+b1,w-2*fr-2*b1,h-2*b1,m*.01);c.stroke();c.strokeStyle='#a13d2d';c.lineWidth=m*.02;rr(c,px+fr+b1+m*.02,py+b1+m*.02,w-2*fr-2*b1-m*.04,h-2*b1-m*.04,m*.008);c.stroke();
   c.strokeStyle='#d9c79e';c.lineWidth=m*.004;rr(c,px+fr+b2,py+b2,w-2*fr-2*b2,h-2*b2,m*.006);c.stroke();
   c.fillStyle='#d9c79e';const pas=m*.05;for(let u=px+fr+b2+pas;u<px+w-fr-b2-pas*.5;u+=pas)for(const yy of[py+b2+pas*.45,py+h-b2-pas*.45]){c.beginPath();c.moveTo(u,yy-pas*.2);c.lineTo(u+pas*.2,yy);c.lineTo(u,yy+pas*.2);c.lineTo(u-pas*.2,yy);c.fill()}
   for(let yy=py+b2+pas;yy<py+h-b2-pas*.5;yy+=pas)for(const u of[px+fr+b2+pas*.45,px+w-fr-b2-pas*.45]){c.beginPath();c.moveTo(u,yy-pas*.2);c.lineTo(u+pas*.2,yy);c.lineTo(u,yy+pas*.2);c.lineTo(u-pas*.2,yy);c.fill()}
   const R=Math.min(z.w,z.h)*.2;c.strokeStyle='rgba(217,199,158,.5)';c.lineWidth=m*.005;for(const k of[1,.72,.44]){c.beginPath();for(let i=0;i<=8;i++){const a=i/8*TAU+(k===.72?Math.PI/8:0),r=R*k;c[i?'lineTo':'moveTo'](z.cx+Math.cos(a)*r,z.cy+Math.sin(a)*r)}c.stroke()}
   grain(c,.9);ombreBords(c,.55,.42)},
 va(p){this.ph=p;this.t0=now},
 place(){const z=zone(),N=this.co.length,rc=Math.min(z.w,z.h)*(N<=5?.125:N<=6?.115:.1),ex=z.w*.5-rc*1.5-m*.06,ey=z.h*.5-rc*1.35-m*.05;this.rc=rc;this.co.forEach((k,i)=>{const a=-Math.PI/2+i/N*TAU;k.x=z.cx+Math.cos(a)*ex;k.y=z.cy+Math.sin(a)*ey;k.a=a})},
 debut(){const L=melange(COUSSINS.map((_,i)=>i)),Pl=melange(PELAGES);this.co=Array.from({length:REG.se_n},(_,i)=>({col:L[i%L.length],chat:null}));this.pel=Pl;this.manche=1;MUS.style='latin';MUS.bpm=104;this.danse()},
 danse(){this.va('danse');this.dur=rnd(22,12);MUS.joue(true)},
 libres(){return this.co.filter(k=>!k.chat)},
 avance(){const d=now-this.t0;
   if(this.ph==='danse'&&d>this.dur){MUS.joue(false);SON.clac();this.va('stop');this.sec=-1}
   else if(this.ph==='stop'){const s=Math.ceil(REG.se_t-d);if(s!==this.sec){this.sec=s;if(s<=3&&s>0)SON.tic(s)}
     if(d>REG.se_t){const L=this.libres();if(L.length<=1){this.va('fin');SON.bravo();confettis(W/2,zone().cy,130)}else{const k=L[rnd(L.length)|0];k.chat={P:this.pel[(this.manche-1)%this.pel.length],t0:now,tr:rnd(TAU)};this.cible=k;this.va('chat');miaou()}}}
   else if(this.ph==='chat'&&d>7.5){this.manche++;this.danse()}
   else if(this.ph==='fin'&&d>12)this.debut()},
 image(en){const z=zone();x.drawImage(this.fond,0,0,W,H);
   if(!en){if(!this.co||this.co.length!==6||this.ph!=='demo'){this.co=Array.from({length:6},(_,i)=>({col:i,chat:i===4?{P:PELAGES[0],t0:-99,tr:1}:null}));this.ph='demo'}}
   else this.avance();this.place();const d=now-this.t0,ph=this.ph,rc=this.rc,nl=this.libres().length;
   for(const k of this.co){const fl=!k.chat&&ph==='stop'?.6+.4*Math.sin(now*6):0;coussin(k.x,k.y,rc,COUSSINS[k.col][0],fl);
     if(k.chat){const u=clamp((now-k.chat.t0)/3.2),q=lisse(u),ox=k.x+Math.cos(k.a)*m*.75*(1-q),oy=k.y+Math.sin(k.a)*m*.75*(1-q);chat(ox,oy,rc*.92,k.chat.P,u<1?k.a+Math.PI:k.chat.tr,u<1?0:1)}}
   if(!en){haut({etq:'STOP !',emo:'🛋️',txt:'Tous sur un coussin !',sous:'Un pied dessus suffit : on se serre',c:'#ff6b5e'});bas('Tous sur un coussin !','#ff6b5e');return}
   if(ph==='danse'){haut({etq:'MANCHE '+this.manche+' · '+nl+' COUSSIN'+(nl>1?'S':''),emo:'🎶',txt:'Dansez autour des coussins !',sous:'La musique va se couper d’un moment à l’autre'});bas('Dansez !')}
   else if(ph==='stop'){const r=Math.min(z.h*.15,z.w*.1);anneau(z.cx,z.cy,r,1-d/REG.se_t,'#ff6b5e',Math.max(1,Math.ceil(REG.se_t-d)));haut({etq:'STOP !',emo:'🛋️',txt:nl>1?'Tous sur un coussin !':'Tous sur le dernier coussin !',sous:nl>1?'Un pied dessus suffit : on se serre':'On se tient, on s’accroche, personne ne tombe',c:'#ff6b5e'});bas(nl>1?'Tous sur un coussin !':'Tous sur le dernier !','#ff6b5e')}
   else if(ph==='chat'){const n=nl,c=COUSSINS[this.cible.col];haut({etq:'TROP TARD POUR CELUI-LÀ',emo:'🐈',txt:'Le chat '+this.cible.chat.P.n+' s’installe',sous:'Le coussin '+c[1]+' est à lui. Il en reste '+n+'.',c:c[0]});bas('Il reste '+n+' coussin'+(n>1?'s':''),c[0])}
   else{haut({etq:'BRAVO',emo:'🏆',txt:'Tout le monde tient !',sous:'Les chats se réveillent, on recommence',c:'#7be07f'});bas('Bravo !','#7be07f')}}});

/* ================= Patate chaude musicale ================= */
jeu('patate',{nom:'Patate chaude musicale',emo:'🥔',tags:['Musique','Gages'],
 mot:'On se passe un ballot autour du feu pendant la musique. Quand elle coupe, celui qui tient la patate a un gage : il s’affiche en grand, avec le temps de le lire, puis un chrono pour le faire.',
 regles:['Prends un ballot ou un coussin : c’est la patate. On se la passe de main en main tant que la musique joue.','La musique coupe : celui qui tient la patate a un gage.','Le gage s’affiche en haut avec son dessin et reste à l’écran. Le chrono ne démarre qu’après le temps de lecture.','Les autres encouragent, on applaudit, et la musique repart toute seule.'],
 musique:1,textes:1,defaut:{pa_pub:'famille',pa_t:20},
 regl:[['pa_pub','Gages',[['famille','Pour tous'],['adultes','Avec des gages pour adultes']]],['pa_t','Temps pour faire le gage',[[15,'15 s'],[20,'20 s'],[30,'30 s']]]],
 geo(){const z=zone();return{cx:z.cx,cy:z.cy,R:Math.min(z.w,z.h)*.24}},
 /* clairière la nuit : terre, herbe, foyer de pierres et bûches */
 peint(c){c.fillStyle='#3a4a22';c.fillRect(0,0,W,H);for(let i=0;i<420;i++){c.globalAlpha=rnd(.3,.08);c.fillStyle=['#4a5c2a','#55482a','#2a361a','#5a6e32'][rnd(4)|0];c.beginPath();c.ellipse(rnd(W),rnd(H),rnd(m*.07,m*.015),rnd(m*.04,m*.01),rnd(TAU),0,TAU);c.fill()}
   const {cx,cy,R}=this.geo();c.lineCap='round';for(let i=0;i<900;i++){const px=rnd(W),py=rnd(H);if(Math.hypot(px-cx,py-cy)<R*1.7)continue;c.globalAlpha=rnd(.55,.2);c.strokeStyle=['#7a9c44','#5d833a','#93b452'][rnd(3)|0];c.lineWidth=rnd(2.2,1);const a=rnd(TAU),l=rnd(m*.02,m*.008);c.beginPath();c.moveTo(px,py);c.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);c.stroke()}c.globalAlpha=1;
   let v=c.createRadialGradient(cx,cy,R*.3,cx,cy,R*1.75);v.addColorStop(0,'#1c130c');v.addColorStop(.7,'#4a3826');v.addColorStop(1,'rgba(74,56,38,0)');c.fillStyle=v;c.beginPath();c.arc(cx,cy,R*1.75,0,TAU);c.fill();
   for(let i=0;i<3;i++){c.save();c.translate(cx,cy);c.rotate(i*Math.PI/3+.3);const l=R*1.65,w=R*.27;c.fillStyle='rgba(0,0,0,.5)';rr(c,-l/2+3,-w/2+5,l,w,w/2);c.fill();const b=c.createLinearGradient(0,-w/2,0,w/2);b.addColorStop(0,'#6a4628');b.addColorStop(.5,'#4a2f1b');b.addColorStop(1,'#2a190e');c.fillStyle=b;rr(c,-l/2,-w/2,l,w,w/2);c.fill();
     const n=c.createLinearGradient(-l/2,0,l/2,0);n.addColorStop(0,'rgba(0,0,0,0)');n.addColorStop(.35,'rgba(10,6,4,.9)');n.addColorStop(.65,'rgba(10,6,4,.9)');n.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=n;rr(c,-l/2,-w/2,l,w,w/2);c.fill();
     for(const s of[-1,1]){c.fillStyle='#b98f5e';c.beginPath();c.ellipse(s*(l/2-w*.2),0,w*.2,w*.42,0,0,TAU);c.fill();c.strokeStyle='#7a5632';c.lineWidth=1.5;c.beginPath();c.ellipse(s*(l/2-w*.2),0,w*.1,w*.22,0,0,TAU);c.stroke()}c.restore()}
   for(let i=0;i<14;i++){const a=i/14*TAU+rnd(.12),px=cx+Math.cos(a)*R*1.32,py=cy+Math.sin(a)*R*1.32,r1=R*rnd(.24,.17),r2=R*rnd(.19,.14),q=rnd(TAU);c.fillStyle='rgba(0,0,0,.45)';c.beginPath();c.ellipse(px+3,py+5,r1,r2,q,0,TAU);c.fill();
     const s=c.createRadialGradient(px-r1*.3,py-r1*.3,r1*.1,px,py,r1);s.addColorStop(0,'#a9a59c');s.addColorStop(.6,'#6f6c66');s.addColorStop(1,'#3e3c39');c.fillStyle=s;c.beginPath();c.ellipse(px,py,r1,r2,q,0,TAU);c.fill()}
   grain(c,.8)},
 va(p){this.ph=p;this.t0=now},
 debut(){this.tire=pioche(REG.pa_pub==='adultes'?GAGES.concat(GAGES_ADULTES):GAGES);this.n=1;MUS.style='latin';MUS.bpm=116;this.passe()},
 passe(){this.va('passe');this.dur=rnd(24,9);MUS.joue(true)},
 avance(){const d=now-this.t0;
   if(this.ph==='passe'&&d>this.dur){MUS.joue(false);SON.pschh();eclair=.45;this.va('stop')}
   else if(this.ph==='stop'&&d>3.5){this.gage=this.tire();this.tl=lecture(this.gage[1])+1.5;this.va('gage');SON.cloche()}
   else if(this.ph==='gage'&&d>this.tl){this.va('action');this.sec=-1;SON.bip()}
   else if(this.ph==='action'){const s=Math.ceil(REG.pa_t-d);if(s!==this.sec){this.sec=s;if(s<=3&&s>0)SON.tic(s)}if(d>REG.pa_t){this.va('bravo');SON.bravo();confettis(W/2,zone().cy,90)}}
   else if(this.ph==='bravo'&&d>3.5){this.n++;this.passe()}},
 feu(cx,cy,R,f){const fl=.85+.15*Math.sin(now*9)*Math.sin(now*5.3);let gl=x.createRadialGradient(cx,cy,R*(1.15+.1*fl)*f,cx,cy,Math.hypot(W,H)*.62);gl.addColorStop(0,'rgba(10,6,16,0)');gl.addColorStop(.28,'rgba(10,6,16,'+.55/f+')');gl.addColorStop(.6,'rgba(8,5,14,.86)');gl.addColorStop(1,'rgba(5,3,10,.95)');x.fillStyle=gl;x.fillRect(0,0,W,H);
   x.save();x.globalCompositeOperation='lighter';gl=x.createRadialGradient(cx,cy,0,cx,cy,R*4.2);gl.addColorStop(0,'rgba(255,150,50,'+.3*f*fl+')');gl.addColorStop(.4,'rgba(255,110,30,'+.13*f*fl+')');gl.addColorStop(1,'rgba(255,90,20,0)');x.fillStyle=gl;x.fillRect(cx-R*4.2,cy-R*4.2,R*8.4,R*8.4);
   for(let k=0;k<11;k++){const a=k*2.4+Math.sin(now*2.1+k)*.5,dd=R*(.18+.6*(.5+.5*Math.sin(now*3.3+k*1.7))),px=cx+Math.cos(a)*dd,py=cy+Math.sin(a)*dd,r=R*(.62+.2*Math.sin(now*6+k*2.2))*f;gl=x.createRadialGradient(px,py,0,px,py,r);gl.addColorStop(0,'rgba(255,225,130,.62)');gl.addColorStop(.45,'rgba(255,120,25,.36)');gl.addColorStop(1,'rgba(200,40,0,0)');x.fillStyle=gl;x.fillRect(px-r,py-r,2*r,2*r)}
   gl=x.createRadialGradient(cx,cy,0,cx,cy,R*.8);gl.addColorStop(0,'rgba(255,250,215,'+.8*f+')');gl.addColorStop(1,'rgba(255,190,70,0)');x.fillStyle=gl;x.fillRect(cx-R,cy-R,2*R,2*R);x.restore();
   if(Math.random()<dt*14*f){const a=rnd(TAU),s=rnd(m*.3,m*.08);PART.push({x:cx+Math.cos(a)*R*.4,y:cy+Math.sin(a)*R*.4,vx:Math.cos(a)*s,vy:Math.sin(a)*s,z:rnd(m*.006,m*.0025),c:Math.random()<.5?'#ffb347':'#ffe08a',n:0,d:rnd(1.8,.8),f:.9,rond:1,lueur:1,fond:1})}},
 carte(cx,cy,r,e,k){x.save();x.translate(cx,cy);x.scale(k,k);x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=r*.25;x.shadowOffsetY=r*.05;const gr=x.createRadialGradient(-r*.25,-r*.3,r*.1,0,0,r);gr.addColorStop(0,'#fffaf0');gr.addColorStop(.8,'#f0dfbc');gr.addColorStop(1,'#c9a56a');x.fillStyle=gr;x.beginPath();x.arc(0,0,r,0,TAU);x.fill();x.shadowColor='transparent';
   x.strokeStyle='#7a4a1c';x.lineWidth=r*.05;x.beginPath();x.arc(0,0,r*.965,0,TAU);x.stroke();x.strokeStyle='rgba(122,74,28,.4)';x.lineWidth=r*.015;x.setLineDash([r*.06,r*.06]);x.beginPath();x.arc(0,0,r*.86,0,TAU);x.stroke();x.setLineDash([]);emo(e,0,r*.06,r*1.15);x.restore()},
 image(en){const {cx,cy,R}=this.geo(),z=zone();x.drawImage(this.fond,0,0,W,H);
   if(!en){this.feu(cx,cy,R,1);const gq=GAGES[Math.floor(now/6)%GAGES.length];this.carte(cx,cy,R*1.12,gq[0],1);haut({etq:'GAGE',emo:gq[0],txt:gq[1],sous:'Lis bien : le chrono démarre ensuite',c:'#ff9b4a',prog:1-(now/6)%1});bas('Gage !','#ff9b4a');return}
   this.avance();const d=now-this.t0,ph=this.ph,c='#ff9b4a';this.feu(cx,cy,R,ph==='stop'?1.5:1);
   if(ph==='passe'||ph==='stop'){x.save();x.translate(cx,cy);x.rotate(Math.sin(now*(ph==='stop'?17:5))*.14);const k=1+.06*Math.sin(now*7);x.scale(k,k);x.shadowColor='#ff7a1a';x.shadowBlur=R*.5;emo('🥔',0,R*.06,R*1.15);x.restore()}
   if(ph==='passe'){haut({etq:'TOUR '+this.n,emo:'🥔',txt:'Faites passer la patate !',sous:'Quand la musique coupe, celui qui la tient a un gage',c});bas('Faites passer la patate !',c)}
   else if(ph==='stop'){haut({etq:'STOP !',emo:'🔥',txt:'Qui tient la patate ?',sous:'Un gage arrive…',c:'#ff6b5e',a:d*4});bas('Qui tient la patate ?','#ff6b5e')}
   else if(ph==='gage'||ph==='action'){const gq=this.gage;this.carte(cx,cy,R*1.12,gq[0],ph==='gage'?lisse(d/.5):1+.03*Math.sin(now*5));
     if(ph==='gage'){haut({etq:'GAGE',emo:gq[0],txt:gq[1],sous:'Lis bien : le chrono démarre ensuite',c,prog:1-d/this.tl});bas('Gage !',c)}
     else{const r=Math.min(z.h*.16,z.w*.1);anneau(z.x+z.w-r*1.5,z.cy,r,1-d/REG.pa_t,c,Math.max(1,Math.ceil(REG.pa_t-d)));haut({etq:'C’EST PARTI !',emo:gq[0],txt:gq[1],sous:'Les autres encouragent',c:'#ffcf50'});bas('C’est parti !','#ffcf50')}}
   else{haut({etq:'BRAVO',emo:'👏',txt:'On applaudit bien fort !',sous:'La patate repart…',c:'#7be07f'});bas('Bravo !','#7be07f')}}});
