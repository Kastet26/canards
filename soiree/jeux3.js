'use strict';
/* grand médaillon clair qui porte un pictogramme */
function pastille(cx,cy,r,e,bord='#7a4a1c',k=1,gris=0){x.save();x.translate(cx,cy);x.scale(k,k);x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=r*.25;x.shadowOffsetY=r*.05;const gr=x.createRadialGradient(-r*.25,-r*.3,r*.1,0,0,r);gr.addColorStop(0,gris?'#f1f1f1':'#fffaf0');gr.addColorStop(.8,gris?'#c9c9c9':'#f0dfbc');gr.addColorStop(1,gris?'#8d8d8d':'#c9a56a');x.fillStyle=gr;x.beginPath();x.arc(0,0,r,0,TAU);x.fill();x.shadowColor='transparent';
  x.strokeStyle=bord;x.lineWidth=r*.06;x.beginPath();x.arc(0,0,r*.96,0,TAU);x.stroke();emo(e,0,r*.06,r*1.15);x.restore()}
const chrono=(d,T,c,px,py,r)=>anneau(px,py,r,1-d/T,c,Math.max(1,Math.ceil(T-d)));

/* ================= Tableaux vivants ================= */
jeu('tableaux',{mur:{regles:['Une scène s’affiche en haut de l’écran : tout le monde la lit.','Le chrono démarre : le groupe se place devant l’écran pour former la scène, chacun son rôle.','3, 2, 1… clic ! Au flash, plus personne ne bouge pendant que la photo se fait.','C’est le moment de prendre une vraie photo. Le jeu enchaîne tout seul sur la scène suivante.']},nom:'Tableaux vivants',emo:'📸',tags:['Tout le groupe','Photo'],
 mot:'Le groupe a quelques secondes pour former une scène imposée, comme « le métro à l’heure de pointe ». 3, 2, 1, clic ! Le flash part et tout le monde tient la pose.',
 regles:['Une scène s’affiche en haut de l’image : tout le monde la lit.','Le chrono démarre : le groupe se place dans le cadre pour former la scène, chacun son rôle.','3, 2, 1… clic ! Au flash, plus personne ne bouge pendant que la photo se fait.','C’est le moment de prendre une vraie photo. Le jeu enchaîne tout seul sur la scène suivante.'],
 musique:1,textes:1,defaut:{ta_n:10,ta_t:15},
 regl:[['ta_n','Nombre de tableaux',[[6,'6'],[10,'10'],[15,'15']]],['ta_t','Temps pour se placer',[[10,'10 s'],[15,'15 s'],[20,'20 s']]]],
 /* studio photo vu de dessus : fond papier gris, boîtes à lumière, câbles et marques de ruban */
 peint(c){const z=zone();let v=c.createLinearGradient(0,0,W,H);v.addColorStop(0,'#a9cbe0');v.addColorStop(1,'#6b9ab8');c.fillStyle=v;c.fillRect(0,0,W,H);
   c.strokeStyle='rgba(0,0,0,.07)';c.lineWidth=m*.004;for(let i=1;i<4;i++){c.beginPath();c.moveTo(0,H*i/4+rnd(8,-8));c.lineTo(W,H*i/4+rnd(8,-8));c.stroke()}
   const B=[[z.x+z.w*.07,z.y+z.h*.1,.8],[z.x+z.w*.93,z.y+z.h*.9,.8+Math.PI]];
   for(const[px,py]of B){v=c.createRadialGradient(px,py,0,px,py,m*.8);v.addColorStop(0,'rgba(255,251,238,.75)');v.addColorStop(.5,'rgba(255,251,238,.18)');v.addColorStop(1,'rgba(255,251,238,0)');c.fillStyle=v;c.fillRect(0,0,W,H)}
   c.lineCap='round';for(const[px,py,a]of B){c.strokeStyle='rgba(0,0,0,.35)';c.lineWidth=m*.011;c.beginPath();c.moveTo(px,py);c.bezierCurveTo(px-Math.cos(a)*m*.1,py+m*.1*Math.sin(a*3),px-Math.cos(a)*m*.2,py-m*.05,px-Math.cos(a)*m*.5,py-Math.sin(a)*m*.3);c.stroke();c.strokeStyle='#1b1b1e';c.lineWidth=m*.007;c.stroke()}
   const ruban=(px,py,a,l)=>{c.save();c.translate(px,py);c.rotate(a);c.fillStyle='rgba(0,0,0,.18)';c.fillRect(-l/2+2,-m*.011+3,l,m*.022);c.fillStyle='#e9e3d2';c.fillRect(-l/2,-m*.011,l,m*.022);c.fillStyle='rgba(0,0,0,.06)';for(let u=-l/2;u<l/2;u+=4)c.fillRect(u,-m*.011,1,m*.022);c.restore()};
   ruban(z.cx,z.cy,.78,m*.14);ruban(z.cx,z.cy,-.78,m*.14);for(const[u,w]of[[.25,.3],[.75,.3],[.25,.72],[.75,.72]]){ruban(z.x+z.w*u,z.y+z.h*w,0,m*.06);ruban(z.x+z.w*u,z.y+z.h*w,Math.PI/2,m*.06)}
   for(const[px,py,a]of B){c.save();c.translate(px,py);c.rotate(a);c.strokeStyle='#161618';c.lineWidth=m*.008;for(let k=0;k<3;k++){const q=k*TAU/3+.5;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(q)*m*.085,Math.sin(q)*m*.085);c.stroke()}
     c.fillStyle='rgba(0,0,0,.4)';rr(c,-m*.05+4,-m*.075+6,m*.1,m*.15,m*.012);c.fill();c.fillStyle='#232326';rr(c,-m*.05,-m*.075,m*.1,m*.15,m*.012);c.fill();c.fillStyle='#fffdf2';c.shadowColor='#fff8d8';c.shadowBlur=m*.04;rr(c,m*.03,-m*.068,m*.022,m*.136,m*.006);c.fill();c.restore()}
   grain(c,.7);ombreBords(c,.5,.45)},
 va(p){this.ph=p;this.t0=now},
 debut(){this.tire=this.tire||pioche(TABLEAUX);this.n=0;MUS.style='disco';MUS.bpm=108;this.scene()},
 scene(){this.sc=this.tire();this.tl=lecture(this.sc[1])+1.5;this.va('scene');MUS.joue(true);SON.cloche()},
 avance(){const d=now-this.t0,ph=this.ph;
   if(ph==='scene'&&d>this.tl){this.va('place');this.sec=-1;SON.bip()}
   else if(ph==='place'){const s=Math.ceil(REG.ta_t-d);if(s!==this.sec){this.sec=s;if(s<=3&&s>0)SON.tic(2)}if(d>REG.ta_t){MUS.joue(false);this.va('trois');this.sec=-1}}
   else if(ph==='trois'){const s=3-Math.floor(d/1.1);if(s!==this.sec&&s>0){this.sec=s;SON.tic(s)}if(d>3.3){this.va('clic');eclair=1;SON.clac()}}
   else if(ph==='clic'&&d>5.5){this.va('bravo');SON.bravo();confettis(W/2,zone().cy,90);this.n++}
   else if(ph==='bravo'&&d>3.5){if(this.n>=REG.ta_n){this.va('fin');MUS.joue(true)}else this.scene()}
   else if(ph==='fin'&&d>10)this.debut()},
 viseur(z,foc,c,pola){const i=m*.02,x0=z.x+i,y0=z.y+i,w=z.w-2*i,h=z.h-2*i,l=Math.min(w,h)*.14;x.save();
   if(pola>0){x.globalAlpha=pola;x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=m*.03;x.strokeStyle='#fbf8f0';x.lineWidth=m*.04;x.strokeRect(x0+m*.02,y0+m*.02,w-m*.04,h-m*.04);x.restore();return}
   x.strokeStyle='rgba(255,255,255,.16)';x.lineWidth=1.5;for(let k=1;k<3;k++){x.beginPath();x.moveTo(x0+w*k/3,y0);x.lineTo(x0+w*k/3,y0+h);x.moveTo(x0,y0+h*k/3);x.lineTo(x0+w,y0+h*k/3);x.stroke()}
   x.shadowColor='rgba(0,0,0,.6)';x.shadowBlur=m*.012;x.strokeStyle='#ffffff';x.lineWidth=m*.009;x.lineCap='square';for(const[a,b,sx,sy]of[[x0,y0,1,1],[x0+w,y0,-1,1],[x0,y0+h,1,-1],[x0+w,y0+h,-1,-1]]){x.beginPath();x.moveTo(a+sx*l,b);x.lineTo(a,b);x.lineTo(a,b+sy*l);x.stroke()}
   const f=Math.min(w,h)*foc,e=f*.28;x.strokeStyle=c;x.lineWidth=m*.007;for(const[sx,sy]of[[1,1],[-1,1],[1,-1],[-1,-1]]){x.beginPath();x.moveTo(z.cx-sx*f,z.cy-sy*f+sy*e);x.lineTo(z.cx-sx*f,z.cy-sy*f);x.lineTo(z.cx-sx*f+sx*e,z.cy-sy*f);x.stroke()}x.restore()},
 image(en){const z=zone();x.drawImage(this.fond,0,0,W,H);
   if(!en){const s=TABLEAUX[Math.floor(now/6)%TABLEAUX.length];this.viseur(z,.3,'#ffcf50',0);haut({etq:'TABLEAU 1 SUR '+REG.ta_n,emo:s[0],txt:s[1],sous:'Formez la scène tous ensemble',c:'#ffcf50'});bas(s[1]);return}
   this.avance();const d=now-this.t0,ph=this.ph,s=this.sc,c='#ffcf50',et='TABLEAU '+Math.min(REG.ta_n,this.n+1)+' SUR '+REG.ta_n;
   if(ph==='scene'){this.viseur(z,.3+.01*Math.sin(now*3),c,0);haut({etq:et,emo:s[0],txt:s[1],sous:'Lisez bien : le chrono démarre ensuite',c,prog:1-d/this.tl,a:d*3});bas(s[1],c)}
   else if(ph==='place'){this.viseur(z,.3+.015*Math.sin(now*4),c,0);const r=Math.min(z.h*.15,z.w*.1);chrono(d,REG.ta_t,c,z.x+z.w-r*1.6,z.y+z.h-r*1.6,r);haut({etq:'EN PLACE !',emo:s[0],txt:s[1],sous:MUR?'Tout le monde devant l’écran, chacun son rôle':'Tout le monde dans le cadre, chacun son rôle',c});bas(s[1],c)}
   else if(ph==='trois'){const n=Math.max(1,3-Math.floor(d/1.1)),fr=(d/1.1)%1;this.viseur(z,lerp(.3,.16,clamp(d/3.3)),n===1?'#7be07f':'#ff6b5e',0);
     x.save();x.font=TITRE(z.h*.42*(1+.25*Math.pow(1-fr,3)));x.textAlign='center';x.textBaseline='middle';x.fillStyle='#ffffff';x.shadowColor='rgba(0,0,0,.7)';x.shadowBlur=m*.03;x.fillText(n,z.cx,z.cy+z.h*.02);x.restore();
     haut({etq:'ATTENTION',emo:'📸',txt:n+'…',sous:'Souriez, tenez la pose !',c:'#ff6b5e',lignes:1});bas(String(n),'#ff6b5e')}
   else if(ph==='clic'){this.viseur(z,.16,'#7be07f',clamp(d*3));haut({etq:'CLIC !',emo:'📸',txt:'On ne bouge plus !',sous:'La photo se fait… c’est le moment d’en prendre une vraie',c:'#7be07f'});bas('On ne bouge plus !','#7be07f')}
   else if(ph==='bravo'){this.viseur(z,.16,'#7be07f',clamp(1-d/1.5));haut({etq:'BRAVO',emo:'🖼️',txt:'C’est dans la boîte !',sous:this.n>=REG.ta_n?'C’était le dernier tableau':'Tableau suivant…',c:'#7be07f'});bas('C’est dans la boîte !','#7be07f')}
   else{this.viseur(z,.3,c,0);haut({etq:'SÉANCE TERMINÉE',emo:'🏆',txt:'Quel album photo !',sous:'Une nouvelle séance commence dans un instant',c:'#7be07f'});bas('Bravo à tous !','#7be07f')}}});

/* ================= Défilé tapis rouge ================= */
const ALLURE=['Quelle allure !','Les photographes en redemandent !','Du très grand style !','La salle est debout !','Magnifique !'];
jeu('defile',{mur:{mot:'Chacun son tour traverse la pièce devant l’écran avec la démarche imposée : robot rouillé, star qui salue ses fans, funambule sur son fil… Les flashs crépitent.',regles:['Tout le monde se range d’un côté de l’écran.','Une démarche s’affiche en haut de l’écran, avec son dessin.','Chacun son tour, ou deux par deux, on traverse la pièce devant l’écran avec cette démarche. Les autres applaudissent.','À la fin du temps, une nouvelle démarche arrive : on repart dans l’autre sens.']},nom:'Défilé tapis rouge',emo:'👠',tags:['Musique','Chacun son tour'],
 mot:'Chacun son tour traverse le tapis rouge avec la démarche imposée : robot rouillé, star qui salue ses fans, funambule sur son fil… Les flashs crépitent.',
 regles:['Tout le monde se range d’un côté du tapis rouge.','Une démarche s’affiche en haut de l’image, avec son dessin.','Chacun son tour, ou deux par deux, on traverse le tapis avec cette démarche. Les autres applaudissent.','À la fin du temps, une nouvelle démarche arrive : on repart dans l’autre sens.'],
 musique:1,textes:1,defaut:{de_t:30,de_suiv:0},
 regl:[['de_t','Durée d’un passage',[[20,'20 s'],[30,'30 s'],[45,'45 s']]],['de_suiv','Nouveau morceau à chaque démarche',[[0,'Non'],[1,'Oui']]]],
 geo(){const z=zone(),h=z.h*.46;return{z,y0:z.cy-h/2,h}},
 /* marbre noir veiné, tapis rouge, poteaux dorés et cordons de velours */
 peint(c){c.fillStyle='#16161a';c.fillRect(0,0,W,H);c.lineCap='round';c.lineJoin='round';for(let i=0;i<54;i++){c.globalAlpha=rnd(.2,.04);c.strokeStyle=Math.random()<.5?'#d5d8df':'#8d8f99';c.lineWidth=rnd(2.6,.5);let px=rnd(W),py=rnd(H);c.beginPath();c.moveTo(px,py);for(let k=0;k<5;k++){px+=rnd(m*.16,-m*.16);py+=rnd(m*.13,-m*.05);c.lineTo(px,py)}c.stroke()}c.globalAlpha=1;
   const d=m/3.2;c.strokeStyle='rgba(0,0,0,.7)';c.lineWidth=2;for(let u=d*.4;u<W;u+=d){c.beginPath();c.moveTo(u,0);c.lineTo(u,H);c.stroke()}for(let u=d*.4;u<H;u+=d){c.beginPath();c.moveTo(0,u);c.lineTo(W,u);c.stroke()}
   let v=c.createLinearGradient(0,0,W,H);v.addColorStop(0,'rgba(255,255,255,.07)');v.addColorStop(.5,'rgba(255,255,255,0)');v.addColorStop(1,'rgba(255,255,255,.05)');c.fillStyle=v;c.fillRect(0,0,W,H);
   const {z,y0,h}=this.geo();c.save();c.shadowColor='rgba(0,0,0,.7)';c.shadowBlur=m*.03;v=c.createLinearGradient(0,y0,0,y0+h);v.addColorStop(0,'#7a0c15');v.addColorStop(.12,'#b01522');v.addColorStop(.5,'#c21b29');v.addColorStop(.88,'#b01522');v.addColorStop(1,'#7a0c15');c.fillStyle=v;c.fillRect(0,y0,W,h);c.restore();
   for(let i=0;i<2600;i++){c.globalAlpha=rnd(.12,.03);c.fillStyle=Math.random()<.5?'#ff6a6a':'#3d0208';c.fillRect(rnd(W),y0+rnd(h),rnd(5,2),1.2)}c.globalAlpha=1;
   for(const yy of[y0+h*.06,y0+h*.94]){v=c.createLinearGradient(0,yy-3,0,yy+3);v.addColorStop(0,'#fff0b0');v.addColorStop(1,'#a67c22');c.fillStyle=v;c.fillRect(0,yy-m*.004,W,m*.008)}
   const n=5,e=m*.045;for(const s of[-1,1]){const py=s<0?y0-e:y0+h+e,P=[];for(let i=0;i<n;i++)P.push(z.x+z.w*(.04+.92*i/(n-1)));
     for(let i=0;i<n-1;i++){const mx=(P[i]+P[i+1])/2;c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=m*.017;c.beginPath();c.moveTo(P[i],py+4);c.quadraticCurveTo(mx,py+s*m*.03+6,P[i+1],py+4);c.stroke();c.strokeStyle='#7a0f1c';c.lineWidth=m*.015;c.beginPath();c.moveTo(P[i],py);c.quadraticCurveTo(mx,py+s*m*.03,P[i+1],py);c.stroke();c.strokeStyle='rgba(255,140,150,.35)';c.lineWidth=m*.004;c.beginPath();c.moveTo(P[i],py-m*.003);c.quadraticCurveTo(mx,py+s*m*.03-m*.003,P[i+1],py-m*.003);c.stroke()}
     for(const px of P){c.fillStyle='rgba(0,0,0,.5)';c.beginPath();c.arc(px+3,py+5,m*.026,0,TAU);c.fill();let o=c.createRadialGradient(px-m*.008,py-m*.008,0,px,py,m*.026);o.addColorStop(0,'#f5dc8c');o.addColorStop(1,'#7a5a1c');c.fillStyle=o;c.beginPath();c.arc(px,py,m*.026,0,TAU);c.fill();o=c.createRadialGradient(px-m*.005,py-m*.005,0,px,py,m*.015);o.addColorStop(0,'#fffbe0');o.addColorStop(.5,'#f0cf6a');o.addColorStop(1,'#96701c');c.fillStyle=o;c.beginPath();c.arc(px,py,m*.015,0,TAU);c.fill()}}
   grain(c,.6);ombreBords(c,.6,.42)},
 va(p){this.ph=p;this.t0=now},
 debut(){this.tire=this.tire||pioche(DEMARCHES);this.n=0;this.fl=[];MUS.style='disco';MUS.bpm=116;MUS.joue(true);this.annonce()},
 annonce(){this.dm=this.tire();this.tl=lecture(this.dm[1])+2;this.va('annonce');SON.cloche()},
 avance(){const d=now-this.t0,ph=this.ph;
   if(ph==='annonce'&&d>this.tl){this.va('defile');this.sec=-1;SON.bip()}
   else if(ph==='defile'){const s=Math.ceil(REG.de_t-d);if(s!==this.sec){this.sec=s;if(s<=3&&s>0)SON.tic(s)}if(d>REG.de_t){this.va('bravo');SON.bravo();this.n++}}
   else if(ph==='bravo'&&d>4.5){if(REG.de_suiv)MUS.suivant();this.annonce()}},
 flashs(freq){const {z,y0,h}=this.geo();this.fl=this.fl||[];if(Math.random()<dt*freq){const haut_=Math.random()<.5;this.fl.push({x:z.x+rnd(z.w),y:haut_?rnd(y0-m*.07,z.y+m*.01):rnd(z.y+z.h-m*.01,y0+h+m*.07),t:now,r:rnd(m*.13,m*.07)});if(freq>2&&Math.random()<.3)bruit(.03,.1,4200,0,1.4)}
   x.save();x.globalCompositeOperation='lighter';for(let i=this.fl.length-1;i>=0;i--){const f=this.fl[i],k=1-(now-f.t)/.32;if(k<=0){this.fl.splice(i,1);continue}const r=f.r*(.6+.4*k),gl=x.createRadialGradient(f.x,f.y,0,f.x,f.y,r);gl.addColorStop(0,'rgba(255,255,255,'+k+')');gl.addColorStop(.25,'rgba(220,235,255,'+.6*k+')');gl.addColorStop(1,'rgba(200,220,255,0)');x.fillStyle=gl;x.fillRect(f.x-r,f.y-r,2*r,2*r);
     x.strokeStyle='rgba(255,255,255,'+.8*k+')';x.lineWidth=m*.004;x.beginPath();x.moveTo(f.x-r*1.3,f.y);x.lineTo(f.x+r*1.3,f.y);x.moveTo(f.x,f.y-r*1.3);x.lineTo(f.x,f.y+r*1.3);x.stroke()}x.restore()},
 tapis(sens,f){const {z,y0,h}=this.geo();x.save();x.globalCompositeOperation='lighter';for(const q of[0,1]){const px=z.cx+Math.sin(now*.45+q*2.6)*z.w*.36,r=h*.75,gl=x.createRadialGradient(px,y0+h/2,0,px,y0+h/2,r);gl.addColorStop(0,'rgba(255,225,190,'+.2*f+')');gl.addColorStop(1,'rgba(255,225,190,0)');x.fillStyle=gl;x.fillRect(px-r,y0,2*r,h)}x.restore();
   x.save();x.lineCap='round';x.lineJoin='round';x.strokeStyle='#f3d98c';x.lineWidth=m*.012;const n=6,pas=W/n,e=h*.16;for(let i=-1;i<=n;i++){const u=((now*.22*f+i/n)%1+1)%1,px=sens>0?u*(W+pas)-pas/2:W-(u*(W+pas)-pas/2);x.globalAlpha=.34*Math.sin(u*Math.PI)*f;x.beginPath();x.moveTo(px-sens*e*.6,y0+h/2-e);x.lineTo(px,y0+h/2);x.lineTo(px-sens*e*.6,y0+h/2+e);x.stroke()}x.restore()},
 image(en){const {z,y0,h}=this.geo();x.drawImage(this.fond,0,0,W,H);
   if(!en){const s=DEMARCHES[Math.floor(now/6)%DEMARCHES.length];this.tapis(1,1);this.flashs(2);haut({etq:'DÉMARCHE IMPOSÉE',emo:s[0],txt:s[1],sous:MUR?'Chacun son tour traverse la pièce devant l’écran':'Chacun son tour traverse le tapis rouge',c:'#f3d98c'});bas(s[1],'#f3d98c');return}
   this.avance();const d=now-this.t0,ph=this.ph,s=this.dm,c='#f3d98c',sens=this.n%2?-1:1;this.tapis(sens,ph==='defile'?1:.45);this.flashs(ph==='defile'?4.5:ph==='bravo'?12:.8);
   if(ph==='annonce'){haut({etq:'DÉFILÉ '+(this.n+1),emo:s[0],txt:s[1],sous:(MUR?'Rangez-vous sur le côté ':'Rangez-vous au bout du tapis, côté ')+(sens>0?'gauche':'droit')+(MUR?' de l’écran':''),c,prog:1-d/this.tl,a:d*3});bas(s[1],c)}
   else if(ph==='defile'){const r=Math.min((y0-z.y)*.42,z.w*.08);chrono(d,REG.de_t,c,z.x+z.w-r*1.5,z.y+r*1.25,r);haut({etq:'À VOUS !',emo:s[0],txt:s[1],sous:MUR?'Chacun son tour traverse la pièce devant l’écran':'Chacun son tour traverse le tapis rouge',c});bas(s[1],c)}
   else{haut({etq:'BRAVO',emo:'👏',txt:ALLURE[this.n%ALLURE.length],sous:'Une nouvelle démarche arrive',c:'#7be07f'});bas('Bravo !','#7be07f')}}});

/* ================= Flèches à danser ================= */
const PAS_F=[{t:'Un pas du côté de la flèche',e:'↔️',f:[0,2]},{t:'Un pas du côté de la flèche',e:'↕️',f:[3,1]},{t:'Suivez la flèche, elle fait le tour',e:'🧭',f:[0,1,2,3]},{t:'Suivez la flèche, elle fait le tour',e:'🧭',f:[2,3,0,1]}];
const PAS_P=[{t:'Un tour sur soi-même',e:'🔄',tour:1},{t:'On tape dans les mains',e:'👏'},{t:'Petits sauts sur place',e:'🦘'},{t:'Les bras en l’air, on balance',e:'🙌'},{t:'Statue ! Plus personne ne bouge',e:'🗿',gel:1},{t:'On se déhanche',e:'💃'},{t:'On s’accroupit tout doucement… et on remonte',e:'🐸'},
 {t:'On marche sur place, genoux hauts',e:'🚶'},{t:'On salue ses voisins',e:'🤝'},{t:'Guitare imaginaire',e:'🎸'},{t:'On nage la brasse',e:'🏊'},{t:'Twist : on descend en tournant',e:'🌀'},{t:'On envoie des bisous à tout le monde',e:'😘'},{t:'Le robot',e:'🤖'},{t:'On claque des doigts, très classe',e:'🕶️'},{t:'On fait le moulin avec les bras',e:'🌬️'},{t:'Le pingouin : petits pas, bras le long du corps',e:'🐧'},{t:'On épaule, on épaule : roulez les épaules',e:'🤷'}];
function fleche(cx,cy,s,dir,col,k){x.save();x.translate(cx,cy);x.rotate(dir*Math.PI/2);x.translate(k*s*.16,0);x.lineJoin='round';x.beginPath();x.moveTo(-s*.5,-s*.15);x.lineTo(s*.02,-s*.15);x.lineTo(s*.02,-s*.42);x.lineTo(s*.5,0);x.lineTo(s*.02,s*.42);x.lineTo(s*.02,s*.15);x.lineTo(-s*.5,s*.15);x.closePath();
  x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=s*.09;x.shadowOffsetY=s*.03;x.strokeStyle=col;x.lineWidth=s*.12;x.stroke();x.shadowColor='transparent';const gr=x.createLinearGradient(-s*.5,-s*.3,s*.5,s*.3);gr.addColorStop(0,'#fffdf2');gr.addColorStop(1,'#f1e2bd');x.fillStyle=gr;x.fill();x.strokeStyle='rgba(0,0,0,.18)';x.lineWidth=s*.012;x.stroke();x.restore()}
jeu('fleches',{mur:{regles:['Tout le monde se place face à l’écran.','Quand une flèche s’affiche, on fait un pas du côté qu’elle montre, à chaque battement : vers le haut, un pas en avant ; vers le bas, un pas en arrière. Elle change de côté toutes les quatre mesures.','Quand un dessin s’affiche, on fait le mouvement écrit en haut de l’écran.','Le mouvement suivant est annoncé à l’avance sous le texte : personne n’est pris de court.']},nom:'Flèches à danser',emo:'🧭',tags:['Rythme','Tout le groupe'],
 mot:'Le jeu donne le pas sur son propre rythme : un pas du côté de la flèche, un tour sur soi, on tape dans les mains, statue ! Le mouvement suivant s’annonce en haut de l’image.',
 regles:['Tout le monde se place sur la piste, dans le sens qu’il veut.','Quand une flèche s’affiche, on fait un pas du côté qu’elle montre, à chaque battement. Elle change de côté toutes les quatre mesures.','Quand un dessin s’affiche, on fait le mouvement écrit en haut de l’image.','Le mouvement suivant est annoncé à l’avance sous le texte : personne n’est pris de court.'],
 musique:0,textes:0,defaut:{fl_bpm:100,fl_son:1},
 regl:[['fl_bpm','Tempo',[[88,'Calme'],[100,'Moyen'],[114,'Rapide']]],['fl_son','Musique du jeu',[[1,'Oui'],[0,'Non']]],['deux','Rappel en bas, retourné',[[1,'Oui'],[0,'Non']]]],
 /* parquet de guinguette et guirlande d'ampoules */
 peint(c){parquet(c,{n:11,teinte:34,clair:50,sat:42});const z=zone(),R=Math.min(z.w,z.h)*.47;c.strokeStyle='rgba(255,246,223,.5)';c.lineWidth=m*.008;c.beginPath();c.arc(z.cx,z.cy,R,0,TAU);c.stroke();c.strokeStyle='rgba(120,40,30,.5)';c.lineWidth=m*.004;c.beginPath();c.arc(z.cx,z.cy,R*.94,0,TAU);c.stroke();
   this.amp=[];const i=m*.012,A=[[z.x+i,z.y+i],[z.x+z.w-i,z.y+i],[z.x+z.w-i,z.y+z.h-i],[z.x+i,z.y+z.h-i]];c.strokeStyle='#2a1c12';c.lineWidth=m*.004;for(let k=0;k<4;k++){const a=A[k],b=A[(k+1)%4],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(2,Math.round(L/(m*.11))),nx=-(b[1]-a[1])/L,ny=(b[0]-a[0])/L;
     for(let q=0;q<n;q++){const p0=[lerp(a[0],b[0],q/n),lerp(a[1],b[1],q/n)],p1=[lerp(a[0],b[0],(q+1)/n),lerp(a[1],b[1],(q+1)/n)],mx=(p0[0]+p1[0])/2-nx*m*.014,my=(p0[1]+p1[1])/2-ny*m*.014;c.beginPath();c.moveTo(p0[0],p0[1]);c.quadraticCurveTo(mx,my,p1[0],p1[1]);c.stroke();this.amp.push([(p0[0]+p1[0])/2-nx*m*.007,(p0[1]+p1[1])/2-ny*m*.007],[p0[0],p0[1]])}}
   ombreBords(c,.5,.42)},
 debut(){this.tf=this.tf||pioche(PAS_F);this.tp=this.tp||pioche(PAS_P);this.k=0;this.i=-1;this.t0=now;this.cur={t:'Prêts ? Suivez les pas',e:'🎶',intro:1};this.suiv=this.tire();this.ph='intro';if(REG.fl_son)Zik.joue('latin',REG.fl_bpm)},
 tire(){return (this.k++%3===0?this.tf:this.tp)()},
 temps(){const b=!window.__banc&&Zik.on?Zik.temps():-1;return b>=0?b:(now-this.t0)*REG.fl_bpm/60},
 image(en){const z=zone();x.drawImage(this.fond,0,0,W,H);const COL=['#5ec8ff','#7be07f','#ffcf50','#ff6b5e'];
   let b,cur,suiv,bm;if(en){b=this.temps();const i=Math.floor(b/16);if(i!==this.i){if(this.i>=0){this.cur=this.suiv;this.suiv=this.tire();this.ph='pas'+this.k;SON.cloche()}this.i=i}cur=this.cur;suiv=this.suiv;bm=b-i*16}
   else{b=now*100/60;const i=Math.floor(b/16);cur=i%2?PAS_P[i%PAS_P.length]:PAS_F[i%PAS_F.length];suiv=PAS_P[(i+3)%PAS_P.length];bm=b-i*16}
   const fb=b%1,pulse=Math.pow(1-fb,2);
   x.save();x.globalCompositeOperation='lighter';(this.amp||[]).forEach((p,q)=>{const on=(q+Math.floor(b))%3===0?1:.35,r=m*.03,gl=x.createRadialGradient(p[0],p[1],0,p[0],p[1],r);gl.addColorStop(0,'rgba(255,236,170,'+.95*on+')');gl.addColorStop(.3,'rgba(255,190,90,'+.5*on+')');gl.addColorStop(1,'rgba(255,170,60,0)');x.fillStyle=gl;x.fillRect(p[0]-r,p[1]-r,2*r,2*r)});x.restore();
   const S=Math.min(z.w,z.h)*.62;let c='#ffcf50';
   if(cur.f){const seg=Math.floor(bm/4)%cur.f.length,dir=cur.f[seg];c=COL[dir];fleche(z.cx,z.cy,S,dir,c,pulse);
     const nd=cur.f[(seg+1)%cur.f.length],u=(bm%4)/4;if(u>.5){x.save();x.globalAlpha=(u-.5)*1.2;fleche(z.cx+Math.cos(nd*Math.PI/2)*S*.62,z.cy+Math.sin(nd*Math.PI/2)*S*.62,S*.2,nd,COL[nd],0);x.restore()}}
   else{c=cur.gel?'#b9c0c9':cur.intro?'#ffcf50':COL[(this.k||0)%4];const r=S*.42;if(cur.tour){x.save();x.translate(z.cx,z.cy);x.rotate(b*Math.PI/4);x.strokeStyle=c;x.lineWidth=r*.1;x.lineCap='round';for(const q of[0,Math.PI]){x.beginPath();x.arc(0,0,r*1.22,q,q+2.3);x.stroke();const a=q+2.3,px=Math.cos(a)*r*1.22,py=Math.sin(a)*r*1.22;x.beginPath();x.moveTo(px+Math.cos(a-2.2)*r*.22,py+Math.sin(a-2.2)*r*.22);x.lineTo(px+Math.cos(a+1.4)*r*.2,py+Math.sin(a+1.4)*r*.2);x.lineTo(px+Math.cos(a-.6)*r*.24,py+Math.sin(a-.6)*r*.24);x.stroke()}x.restore()}
     pastille(z.cx,z.cy,r,cur.e,c,cur.gel?1:1+.07*pulse,cur.gel)}
   const pts=16,pw=Math.min(z.w*.8,m*.9),py=z.y+z.h-m*.03;for(let q=0;q<pts;q++){const px=z.cx-pw/2+pw*(q+.5)/pts,on=q<=Math.floor(bm);x.fillStyle=on?c:'rgba(0,0,0,.35)';x.beginPath();x.arc(px,py,m*(q%4===0?.011:.007)*(q===Math.floor(bm)?1+.5*pulse:1),0,TAU);x.fill()}
   const sv=suiv.t.charAt(0).toLowerCase()+suiv.t.slice(1);haut({etq:cur.intro?'ÉCOUTEZ LE RYTHME':cur.f?'SUIVEZ LA FLÈCHE':cur.gel?'STATUE !':'TOUS ENSEMBLE',emo:cur.e,txt:cur.t,sous:'Ensuite : '+sv,c,prog:1-bm/16});bas(cur.t,c)}});

/* ================= Le juste chiffre ================= */
const fr=v=>Number(v).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g,' ');
jeu('chiffre',{sol:1,nom:'Le juste chiffre',emo:'📏',tags:['Ballots','Quiz'],
 mot:'Une question chiffrée s’affiche : chacun lance son ballot sur la grande règle graduée, là où il pense que se trouve la réponse. Le curseur glisse jusqu’au bon chiffre.',
 regles:['Chacun prend un ballot et se place autour de l’image.','La question s’affiche en haut. On réfléchit, puis on lance son ballot sur la règle, à l’endroit de sa réponse.','À la fin du chrono, le curseur rouge glisse le long de la règle et s’arrête sur la bonne réponse.','Le ballot le plus proche du curseur gagne le point. On ramasse, et la question suivante arrive.'],
 musique:0,textes:1,defaut:{ch_pub:2,ch_n:8,ch_t:20},
 regl:[['ch_pub','Questions',[[1,'Enfants'],[2,'Famille'],[3,'Adultes']]],['ch_n','Nombre de questions',[[5,'5'],[8,'8'],[12,'12']]],['ch_t','Temps pour lancer',[[15,'15 s'],[20,'20 s'],[30,'30 s']]]],
 geo(){const z=zone(),h=z.h*.4,w=z.w*.94;return{z,x0:z.cx-w/2,y0:z.cy-h/2,w,h,mg:w*.045}},
 /* tapis de découpe vert d'atelier, quadrillé */
 peint(c){let v=c.createLinearGradient(0,0,W,H);v.addColorStop(0,'#2f7d5b');v.addColorStop(1,'#1f5a41');c.fillStyle=v;c.fillRect(0,0,W,H);const p=m/20;for(let i=0;i*p<W;i++){c.strokeStyle='rgba(255,255,255,'+(i%5?.1:.26)+')';c.lineWidth=i%5?1:1.6;c.beginPath();c.moveTo(i*p,0);c.lineTo(i*p,H);c.stroke()}for(let j=0;j*p<H;j++){c.strokeStyle='rgba(255,255,255,'+(j%5?.1:.26)+')';c.lineWidth=j%5?1:1.6;c.beginPath();c.moveTo(0,j*p);c.lineTo(W,j*p);c.stroke()}
   c.strokeStyle='rgba(255,255,255,.2)';c.lineWidth=1.4;const z=zone();for(const r of[.2,.32])for(const[px,py]of[[z.x,z.y+z.h],[z.x+z.w,z.y+z.h]]){c.beginPath();c.arc(px,py,m*r,0,TAU);c.stroke()}
   for(let i=0;i<26;i++){c.globalAlpha=rnd(.16,.05);c.strokeStyle='#0d3324';c.lineWidth=rnd(1.6,.6);const px=rnd(W),py=rnd(H),a=rnd(TAU),l=rnd(m*.3,m*.06);c.beginPath();c.moveTo(px,py);c.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);c.stroke()}c.globalAlpha=1;grain(c,.7);ombreBords(c,.5,.45)},
 /* la règle jaune graduée de a à b, repeinte à chaque question */
 regle(q){const {x0,y0,w,h,mg}=this.geo(),R=q.b-q.a;let pas=0;for(const s of[1,2,5,10,20,25,50,100,200,250,500,1000,2000,2500,4,3,40,30,400,300])if(R/s>=4&&R/s<=9&&Math.abs(R/s-Math.round(R/s))<1e-9){pas=s;break}
   if(!pas)for(const s of[1,2,5,10,20,25,50,100,200,250,500,1000,2000,2500,5000])if(R/s<=8){pas=s;break}
   const fin=pas%5===0?pas/5:pas%4===0?pas/4:pas%2===0?pas/2:pas===3?1:.5,X=v=>x0+mg+(w-2*mg)*(v-q.a)/R;
   return toile(c=>{c.save();c.shadowColor='rgba(0,0,0,.55)';c.shadowBlur=m*.03;c.shadowOffsetY=m*.01;let v=c.createLinearGradient(0,y0,0,y0+h);v.addColorStop(0,'#ffe476');v.addColorStop(.08,'#ffd53a');v.addColorStop(.92,'#f4bb12');v.addColorStop(1,'#c9930a');c.fillStyle=v;rr(c,x0,y0,w,h,h*.06);c.fill();c.restore();
     v=c.createLinearGradient(0,y0,0,y0+h);v.addColorStop(0,'rgba(255,255,255,.35)');v.addColorStop(.2,'rgba(255,255,255,0)');c.fillStyle=v;rr(c,x0,y0,w,h,h*.06);c.fill();c.fillStyle='#1d1a12';
     for(let u=q.a;u<=q.b+1e-9;u+=fin){const px=X(u),g1=Math.abs(u/pas-Math.round(u/pas))<1e-6,l=h*(g1?.2:.1),e=g1?m*.006:m*.003;c.fillRect(px-e/2,y0,e,l);c.fillRect(px-e/2,y0+h-l,e,l)}
     const nb=Math.round(R/pas)+1,lw=(w-2*mg)/(nb-1)*.86;let zf=h*.2;c.font=TITRE(zf);let mx=0;for(let u=Math.ceil(q.a/pas)*pas;u<=q.b+1e-9;u+=pas)mx=Math.max(mx,c.measureText(fr(u)).width);if(mx>lw)zf*=lw/mx;c.font=TITRE(zf);c.textAlign='center';c.textBaseline='middle';
     for(let u=Math.ceil(q.a/pas)*pas;u<=q.b+1e-9;u+=pas){const px=X(u);c.fillText(fr(u),px,y0+h*.33);c.save();c.translate(px,y0+h*.67);c.rotate(Math.PI);c.fillText(fr(u),0,0);c.restore()}
     c.fillStyle='rgba(29,26,18,.3)';c.fillRect(x0+mg,y0+h*.495,w-2*mg,h*.01);for(const px of[x0+mg*.42,x0+w-mg*.42]){c.fillStyle='#8a6a10';c.beginPath();c.arc(px,y0+h/2,h*.045,0,TAU);c.fill();c.fillStyle='#3a2c08';c.beginPath();c.arc(px,y0+h/2,h*.022,0,TAU);c.fill()}})},
 X(v){const {x0,w,mg}=this.geo(),q=this.q;return x0+mg+(w-2*mg)*(v-q.a)/(q.b-q.a)},
 va(p){this.ph=p;this.t0=now},
 debut(){const p=REG.ch_pub;this.tire=pioche(CHIFFRES.filter(q=>p===1?q.n===1:p===2?q.n<=2:q.n>=2));this.n=0;this.question()},
 question(){this.q=this.tire();this.rg=null;this.tl=lecture(this.q.q)+2;this.va('question');SON.cloche()},
 avance(){const d=now-this.t0,ph=this.ph;
   if(ph==='question'&&d>this.tl){this.va('lance');this.sec=-1;SON.bip()}
   else if(ph==='lance'){const s=Math.ceil(REG.ch_t-d);if(s!==this.sec){this.sec=s;if(s<=3&&s>0)SON.tic(s)}if(d>REG.ch_t){this.va('suspense');SON.roule(3.6)}}
   else if(ph==='suspense'&&d>4.4){this.va('reponse');this.tr=lecture(this.q.r)+5;SON.cloche();SON.bravo();confettis(this.X(this.q.v),this.geo().y0,70,CONF,.7);this.n++}
   else if(ph==='reponse'&&d>this.tr)this.va('ramasse');
   else if(ph==='ramasse'&&d>6){if(this.n>=REG.ch_n)this.va('fin');else this.question()}
   else if(ph==='fin'&&d>10)this.debut()},
 curseur(px,val){const {y0,h}=this.geo(),r=h*.3;x.save();x.shadowColor='rgba(0,0,0,.5)';x.shadowBlur=m*.015;x.fillStyle='#e0322c';x.fillRect(px-m*.004,y0-h*.1,m*.008,h*1.2);x.beginPath();x.moveTo(px,y0+h*.02);x.lineTo(px-h*.09,y0-h*.14);x.lineTo(px+h*.09,y0-h*.14);x.closePath();x.fill();x.beginPath();x.moveTo(px,y0+h*.98);x.lineTo(px-h*.09,y0+h*1.14);x.lineTo(px+h*.09,y0+h*1.14);x.closePath();x.fill();
   if(val!=null){const cx=clamp(px,this.geo().x0+r*1.1,this.geo().x0+this.geo().w-r*1.1),cy=y0-h*.14-r*1.05;x.fillStyle='#16110c';x.beginPath();x.arc(cx,cy,r,0,TAU);x.fill();x.shadowColor='transparent';x.strokeStyle='#e0322c';x.lineWidth=r*.09;x.beginPath();x.arc(cx,cy,r*.93,0,TAU);x.stroke();ecrit(val,cx,cy+r*.04,r*1.6,r*.9,'#fff8ea',TITRE,1)}x.restore()},
 image(en){const G=this.geo(),z=G.z;x.drawImage(this.fond,0,0,W,H);
   if(!en){if(!this.q||this.ph!=='demo'){this.q=CHIFFRES[13];this.rg=null;this.ph='demo'}}else this.avance();
   if(!this.rg||this.rgW!==W+'/'+H+REG.deux){this.rg=this.regle(this.q);this.rgW=W+'/'+H+REG.deux}x.drawImage(this.rg,0,0,W,H);
   const q=this.q,d=now-this.t0,ph=this.ph,c='#ffd53a';
   if(!en){this.curseur(this.X(q.v),fr(q.v));haut({etq:'QUESTION',emo:'📏',txt:q.q,sous:'Lancez votre ballot sur la règle, à l’endroit de la réponse',c});bas('Visez la bonne réponse',c);return}
   const et='QUESTION '+Math.min(REG.ch_n,this.n+(ph==='reponse'||ph==='ramasse'||ph==='fin'?0:1))+' SUR '+REG.ch_n;
   if(ph==='question'){haut({etq:et,emo:'🤔',txt:q.q,sous:'Réfléchissez… le chrono démarre ensuite',c,prog:1-d/this.tl,a:d*3});bas('Réfléchissez…',c)}
   else if(ph==='lance'){const r=Math.min((z.y+z.h-G.y0-G.h)*.4,z.w*.08);chrono(d,REG.ch_t,c,z.cx,G.y0+G.h+(z.y+z.h-G.y0-G.h)*.52,r);haut({etq:'LANCEZ VOS BALLOTS !',emo:'🎯',txt:q.q,sous:'Visez sur la règle l’endroit de la bonne réponse',c});bas('Lancez vos ballots !',c)}
   else if(ph==='suspense'){const u=clamp(d/4.2),e=1-Math.pow(1-u,3),A=this.X(q.a),B=this.X(q.b),V=this.X(q.v),px=u<.45?lerp(A,B,lisse(u/.45)):lerp(B,V,lisse((u-.45)/.55))+Math.sin(u*40)*(1-e)*m*.02;this.curseur(px,null);haut({etq:'LA BONNE RÉPONSE…',emo:'🥁',txt:q.q,sous:'Qui est le plus près ?',c:'#ff6b5e'});bas('Suspense…','#ff6b5e')}
   else if(ph==='reponse'||ph==='ramasse'){this.curseur(this.X(q.v),fr(q.v));if(ph==='reponse'){haut({etq:'RÉPONSE',emo:'✅',txt:q.r,sous:'Le ballot le plus proche du curseur gagne le point',c:'#7be07f',prog:1-d/this.tr});bas(q.r,'#7be07f')}
     else{haut({etq:'ON RAMASSE',emo:'🧺',txt:'Reprenez vos ballots',sous:this.n>=REG.ch_n?'C’était la dernière question':'La question suivante arrive',c});bas('Reprenez vos ballots',c)}}
   else{haut({etq:'PARTIE TERMINÉE',emo:'🏆',txt:'Bravo aux fins tireurs !',sous:'Comptez vos points, une nouvelle partie commence',c:'#7be07f'});bas('Bravo !','#7be07f')}}});
