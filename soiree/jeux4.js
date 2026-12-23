'use strict';
/* ================= Descente en radeau ================= */
/* Vu de dessus : les berges et les obstacles défilent vers le bas, chacun a son radeau dans un couloir et fait un pas de côté. */
const RIV={};
function radPrep(){if(RIV.eau)return;const mk=(w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return e};
  /* eau : tuile raccordable, taches de profondeur et filets de lumière dans le sens du courant */
  {const T=512,e=RIV.eau=mk(T,T),c=e.getContext('2d');c.fillStyle='#2a7d86';c.fillRect(0,0,T,T);const rep=f=>{for(const ox of[-T,0,T])for(const oy of[-T,0,T]){c.save();c.translate(ox,oy);f();c.restore()}};
    for(let i=0;i<70;i++){const px=rnd(T),py=rnd(T),rx=rnd(70,25),ry=rnd(140,50),col=Math.random()<.55?'rgba(16,74,94,':'rgba(92,184,176,',a=rnd(.22,.07);rep(()=>{const g2=c.createRadialGradient(0,0,0,0,0,ry);g2.addColorStop(0,col+a+')');g2.addColorStop(1,col+'0)');c.fillStyle=g2;c.translate(px,py);c.scale(rx/ry,1);c.fillRect(-ry,-ry,2*ry,2*ry)})}
    c.lineCap='round';for(let i=0;i<170;i++){const px=rnd(T),py=rnd(T),l=rnd(95,25),w=rnd(2.6,.8),a=rnd(.26,.07),k=rnd(14,-14),ex=rnd(6,-6);rep(()=>{c.strokeStyle='rgba(216,247,245,'+a+')';c.lineWidth=w;c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+k,py+l/2,px+ex,py+l);c.stroke()})}}
  /* berge gauche : herbe, buissons, sable, galets, liseré d'écume ; l'eau reste transparente */
  {const w=160,h=1280,e=RIV.rive=mk(w,h),c=e.getContext('2d'),bord=y=>w*(.74+.09*Math.sin(y/h*TAU*2)+.05*Math.sin(y/h*TAU*5+1)),rep=f=>{for(const oy of[-h,0,h]){c.save();c.translate(0,oy);f();c.restore()}};
    c.fillStyle='#5a8a36';c.fillRect(0,0,w,h);for(let i=0;i<700;i++){const px=rnd(w),py=rnd(h),r=rnd(9,3),col=['#4b7a2c','#6c9c40','#3f6a26','#7aa84a'][rnd(4)|0],a=rnd(.6,.25);rep(()=>{c.globalAlpha=a;c.fillStyle=col;c.beginPath();c.ellipse(px,py,r,r*.6,0,0,TAU);c.fill()})}c.globalAlpha=1;
    for(let y=0;y<h;y+=2){const xb=bord(y);c.fillStyle='#d9c58c';c.fillRect(xb-30,y,30,2);c.fillStyle='#c2ab72';c.fillRect(xb-9,y,9,2);c.clearRect(xb,y,w-xb,2);c.fillStyle='rgba(255,255,255,.75)';c.fillRect(xb-1.5,y,3.5,2);c.fillStyle='rgba(255,255,255,.25)';c.fillRect(xb+2,y,5,2)}
    for(let i=0;i<110;i++){const py=rnd(h),px=bord(py)-rnd(27,3),r=rnd(4.5,1.5),col=['#8d8a82','#a9a69c','#6e6b64'][rnd(3)|0];rep(()=>{c.fillStyle='rgba(0,0,0,.25)';c.beginPath();c.ellipse(px+1,py+1.5,r,r*.75,0,0,TAU);c.fill();c.fillStyle=col;c.beginPath();c.ellipse(px,py,r,r*.75,0,0,TAU);c.fill()})}
    for(let i=0;i<26;i++){const py=rnd(h),px=rnd(Math.max(20,bord(py)-52),8),R=rnd(26,13),B=Array.from({length:9},()=>[rnd(R,-R)*.7,rnd(R,-R)*.7,rnd(R*.6,R*.3),rnd(1)]);rep(()=>{c.fillStyle='rgba(0,0,0,.3)';c.beginPath();c.ellipse(px+5,py+8,R,R*.85,0,0,TAU);c.fill();for(const b of B){c.fillStyle=b[3]<.4?'#2f5a22':b[3]<.75?'#3f7a2c':'#5c9a3c';c.beginPath();c.arc(px+b[0],py+b[1],b[2],0,TAU);c.fill()}})}
    c.lineCap='round';for(let i=0;i<120;i++){const py=rnd(h),px=bord(py)-rnd(6,-5),l=rnd(16,7),a=rnd(.7,-.7)-Math.PI/2;rep(()=>{c.strokeStyle=Math.random()<.5?'#2f5f2a':'#4a7f34';c.lineWidth=2;c.beginPath();c.moveTo(px,py);c.lineTo(px+Math.cos(a)*l,py+Math.sin(a)*l);c.stroke()})}}
  /* rochers */
  RIV.roc=[0,1,2,3].map(()=>{const S=256,e=mk(S,S),c=e.getContext('2d'),n=11,P=Array.from({length:n},(_,i)=>{const a=i/n*TAU,r=S*rnd(.4,.29);return[S/2+Math.cos(a)*r,S/2+Math.sin(a)*r]}),ch=()=>{c.beginPath();P.forEach((p,i)=>c[i?'lineTo':'moveTo'](p[0],p[1]));c.closePath()};
    c.save();c.lineJoin='round';c.shadowColor='rgba(255,255,255,.95)';c.shadowBlur=20;c.strokeStyle='rgba(255,255,255,.8)';c.lineWidth=14;ch();c.stroke();c.restore();c.save();c.translate(5,8);c.fillStyle='rgba(8,40,50,.45)';ch();c.fill();c.restore();
    const g2=c.createLinearGradient(S*.2,S*.15,S*.8,S*.85);g2.addColorStop(0,'#bdbab1');g2.addColorStop(.5,'#8b8982');g2.addColorStop(1,'#4f4e4a');c.fillStyle=g2;ch();c.fill();c.save();ch();c.clip();
    for(let i=0;i<7;i++){c.fillStyle=Math.random()<.5?'rgba(255,255,255,.14)':'rgba(0,0,0,.16)';c.beginPath();const px=rnd(S),py=rnd(S);for(let k=0;k<4;k++)c.lineTo(px+rnd(70,-70),py+rnd(70,-70));c.fill()}
    c.strokeStyle='rgba(30,28,24,.55)';c.lineWidth=2;for(let i=0;i<4;i++){let px=rnd(S*.7,S*.3),py=rnd(S*.7,S*.3);c.beginPath();c.moveTo(px,py);for(let k=0;k<3;k++){px+=rnd(40,-40);py+=rnd(40,-40);c.lineTo(px,py)}c.stroke()}
    for(let i=0;i<4;i++){const px=rnd(S*.75,S*.25),py=rnd(S*.75,S*.25),r=rnd(34,14),m2=c.createRadialGradient(px,py,0,px,py,r);m2.addColorStop(0,'rgba(92,140,52,.75)');m2.addColorStop(1,'rgba(92,140,52,0)');c.fillStyle=m2;c.fillRect(px-r,py-r,2*r,2*r)}
    c.restore();c.strokeStyle='rgba(20,18,16,.45)';c.lineWidth=3;ch();c.stroke();return e});
  /* tronc couché en travers */
  {const e=RIV.tronc=mk(512,170),c=e.getContext('2d');c.save();c.shadowColor='rgba(255,255,255,.9)';c.shadowBlur=16;c.strokeStyle='rgba(255,255,255,.7)';c.lineWidth=10;rr(c,22,38,468,96,48);c.stroke();c.restore();c.fillStyle='rgba(8,40,50,.4)';rr(c,26,48,468,96,48);c.fill();
    const g2=c.createLinearGradient(0,38,0,134);g2.addColorStop(0,'#4a321c');g2.addColorStop(.35,'#9a6c40');g2.addColorStop(.6,'#7a5230');g2.addColorStop(1,'#2e1e10');c.fillStyle=g2;rr(c,22,38,468,96,48);c.fill();c.save();rr(c,22,38,468,96,48);c.clip();c.lineCap='round';
    for(let i=0;i<46;i++){const py=rnd(134,38),px=rnd(430,40),l=rnd(120,30);c.strokeStyle=Math.random()<.65?'rgba(30,18,8,.4)':'rgba(220,180,130,.22)';c.lineWidth=rnd(3,1);c.beginPath();c.moveTo(px,py);c.quadraticCurveTo(px+l/2,py+rnd(5,-5),px+l,py+rnd(3,-3));c.stroke()}
    for(const[px,py]of[[160,70],[330,104],[250,60]]){c.strokeStyle='rgba(30,18,8,.6)';c.lineWidth=2.5;c.beginPath();c.ellipse(px,py,11,7,0,0,TAU);c.stroke();c.fillStyle='rgba(30,18,8,.5)';c.beginPath();c.ellipse(px,py,5,3,0,0,TAU);c.fill()}c.restore();
    for(const px of[44,468]){c.fillStyle='#d2aa74';c.beginPath();c.ellipse(px,86,20,44,0,0,TAU);c.fill();c.strokeStyle='#8a6238';c.lineWidth=2;for(const k of[.75,.5,.25]){c.beginPath();c.ellipse(px,86,20*k,44*k,0,0,TAU);c.stroke()}}}
  /* radeau : six rondins liés par deux cordes */
  {const e=RIV.radeau=mk(256,256),c=e.getContext('2d');c.fillStyle='rgba(8,40,50,.45)';rr(c,24,30,216,208,20);c.fill();for(let i=0;i<6;i++){const px=18+i*36,d=(i%2)*8,g2=c.createLinearGradient(px,0,px+36,0);g2.addColorStop(0,'#3e2916');g2.addColorStop(.35,'#b98a56');g2.addColorStop(.6,'#946a3e');g2.addColorStop(1,'#33210f');c.fillStyle=g2;rr(c,px+1,18+d,34,204-d,16);c.fill();
      c.strokeStyle='rgba(40,24,10,.4)';c.lineWidth=1.5;for(let k=0;k<5;k++){const xx=px+6+rnd(24);c.beginPath();c.moveTo(xx,40+rnd(40));c.lineTo(xx+rnd(3,-3),150+rnd(50));c.stroke()}}
    for(const py of[66,178]){c.fillStyle='rgba(0,0,0,.35)';c.fillRect(14,py+4,228,13);c.fillStyle='#dcc590';c.fillRect(14,py,228,13);c.strokeStyle='#a48a55';c.lineWidth=2;for(let u=18;u<240;u+=8){c.beginPath();c.moveTo(u,py);c.lineTo(u+5,py+13);c.stroke()}}}
  /* écume des rapides : bande raccordable en largeur */
  {const e=RIV.ecume=mk(512,128),c=e.getContext('2d');for(let i=0;i<520;i++){const px=rnd(512),py=64+rnd(1,-1)*rnd(1)*52,r=rnd(13,3),a=rnd(.75,.25);for(const ox of[-512,0,512]){c.fillStyle='rgba(255,255,255,'+a+')';c.beginPath();c.arc(px+ox,py,r,0,TAU);c.fill()}}}}
function croco(px,py,l){x.save();x.translate(px,py);const w=l*.3,wag=Math.sin(now*5);x.fillStyle='rgba(8,40,50,.35)';x.beginPath();x.ellipse(w*.1,l*.1,w*.7,l*.5,0,0,TAU);x.fill();x.fillStyle='#41702e';
  x.beginPath();x.moveTo(-w*.4,-l*.12);x.quadraticCurveTo(-w*.25+wag*l*.07,-l*.42,wag*l*.12,-l*.7);x.quadraticCurveTo(w*.25+wag*l*.07,-l*.42,w*.4,-l*.12);x.fill();
  for(const[sx,sy]of[[-1,-.06],[1,-.06],[-1,.18],[1,.18]]){x.beginPath();x.ellipse(sx*w*.62,sy*l,w*.27,w*.13,sx*.5,0,TAU);x.fill()}
  x.beginPath();x.ellipse(0,l*.04,w*.5,l*.27,0,0,TAU);x.fill();x.beginPath();x.moveTo(-w*.38,l*.2);x.quadraticCurveTo(-w*.32,l*.5,-w*.17,l*.62);x.quadraticCurveTo(0,l*.66,w*.17,l*.62);x.quadraticCurveTo(w*.32,l*.5,w*.38,l*.2);x.fill();
  x.fillStyle='#2b4e1f';for(let i=0;i<6;i++)for(const sx of[-1,0,1]){x.beginPath();x.arc(sx*w*.2,-l*.15+i*l*.065,w*.065,0,TAU);x.fill()}
  for(const sx of[-1,1]){x.fillStyle='#2b4e1f';x.beginPath();x.arc(sx*w*.25,l*.29,w*.13,0,TAU);x.fill();x.fillStyle='#ffd84a';x.beginPath();x.arc(sx*w*.25,l*.29,w*.08,0,TAU);x.fill();x.fillStyle='#111';x.beginPath();x.ellipse(sx*w*.25,l*.29,w*.022,w*.065,0,0,TAU);x.fill();x.fillStyle='#1c3314';x.beginPath();x.arc(sx*w*.08,l*.585,w*.03,0,TAU);x.fill()}x.restore()}
const NIV_R=[{n:'Les rochers',e:'⛰️',s:'Un pas de côté pour changer de couloir'},{n:'Les troncs flottants',e:'🌲',s:'Ils barrent plusieurs couloirs d’un coup'},{n:'Les rapides',e:'🌊',s:'Bande d’écume sur toute la largeur : on saute !'},{n:'Le crocodile',e:'🐊',s:'Il change de couloir au dernier moment'},{n:'La grande descente',e:'🛶',s:'Tout à la fois, et un peu plus vite'}];
jeu('radeau',{mur:{mot:'Chacun pilote son radeau dans un couloir de la rivière, debout face à l’écran. Rochers, troncs et crocodile arrivent : un pas de côté pour les éviter, et on saute par-dessus les rapides.',regles:['Chacun se place face à un radeau, en bas de l’écran. Plusieurs joueurs peuvent partager le même.','Les obstacles descendent la rivière : un pas de côté pour changer de couloir avant qu’ils n’arrivent. Il reste toujours un couloir libre.','Une bande d’écume barre toute la rivière ? Ce sont des rapides : tout le monde saute quand elle passe sous les radeaux.','Ton radeau est touché, il éclabousse : tu es tombé à l’eau. Un tour sur toi-même et tu remontes à bord.','Cinq niveaux jusqu’au lac, puis la descente recommence.']},nom:'Descente en radeau',emo:'🛶',tags:['Esquive','Couloirs'],
 mot:'Vu de dessus, chacun pilote son radeau dans un couloir de la rivière. Rochers, troncs et crocodile arrivent : un pas de côté pour les éviter, et on saute par-dessus les rapides.',
 regles:['Chacun se place sur un radeau, en bas de l’image. Plusieurs joueurs peuvent partager le même.','Les obstacles descendent la rivière : un pas de côté pour changer de couloir avant qu’ils n’arrivent. Il reste toujours un couloir libre.','Une bande d’écume barre toute la rivière ? Ce sont des rapides : tout le monde saute quand elle passe sous les radeaux.','Ton radeau est touché, il éclabousse : tu es tombé à l’eau. Un tour sur toi-même et tu remontes à bord.','Cinq niveaux jusqu’au lac, puis la descente recommence.'],
 musique:1,textes:1,defaut:{ra_n:3,ra_v:1,ra_d:45},
 regl:[['ra_n','Couloirs',[[2,'2'],[3,'3'],[4,'4']]],['ra_v','Allure',[[1.25,'Calme'],[1,'Normale'],[.82,'Vive']]],['ra_d','Durée d’un niveau',[[30,'30 s'],[45,'45 s'],[60,'1 min']]]],
 geo(){const bw=W*.055,N=REG.ra_n,lw=(W-2*bw)/N;return{bw,N,lw,yR:H*(REG.deux&&!MUR?.745:.79),hR:Math.min(H*.2,lw*.82)}},
 cx(i){const G=this.geo();return G.bw+G.lw*(i+.5)},
 va(p){this.ph=p;this.t0=now},
 init(L){this.ob=[];this.choc=[0,0,0,0];this.gen=0;this.chemin=rnd(REG.ra_n)|0;this.dsaut=0;this.dy=this.dy||0;this.niv=L},
 niveaux:NIV_R.map(n=>n.n),nomSuite:'Niveau suivant',
 debut(){radPrep();this.init(DEPART);MUS.style='latin';MUS.bpm=108;MUS.joue(true);this.intro()},
 /* l'annonce d'un niveau ne fait pas attendre : 4 s (plus selon « Temps de lecture »), et les premiers obstacles partent déjà du haut de la rivière */
 intro(){this.tl=4*REG.lect;this.gen=0;this.va('intro'+this.niv);SON.cloche()},
 suite(){if(this.ph==='lac'){this.init(DEPART);return this.intro()}if(this.niv>=5){this.ob=[];this.va('lac');SON.bravo();return}this.init(this.niv+1);this.intro()},
 retour(){this.init(Math.max(1,this.niv-(this.ph==='lac'?0:1)));this.intro()},
 T(){return 4.7*REG.ra_v*(1-.055*(this.niv-1))},
 /* une vague : un chemin sûr qui se décale d'un couloir au plus, et des couloirs barrés autour */
 vague(){const N=REG.ra_n,L=this.niv,p=this.chemin,D=[-1,1].filter(k=>p+k>=0&&p+k<N),np=Math.random()<.72?p+D[rnd(D.length)|0]:p;this.chemin=np;
   if(L>=3&&this.dsaut>=3&&Math.random()<.3){this.dsaut=0;this.ob.push({type:'saut',t0:now});return}this.dsaut++;
   let nb=N===2?1:N===3?(L>=2&&Math.random()<.5?2:1):L>=2?1+(rnd(3)|0):1+(Math.random()<.35?1:0);const B=[];if(np!==p)B.push(p);const R=melange([...Array(N).keys()].filter(k=>k!==np&&k!==p));while(B.length<nb&&R.length)B.push(R.pop());B.sort();
   if(L>=4&&Math.random()<.34){const a=B[rnd(B.length)|0],V=[a-1,a+1].filter(k=>k>=0&&k<N);this.ob.push({type:'croc',lane:a,de:V[rnd(V.length)|0],t0:now});B.splice(B.indexOf(a),1)}
   for(let i=0;i<B.length;i++){if(L>=2&&i+1<B.length&&B[i+1]===B[i]+1&&Math.random()<.75){this.ob.push({type:'tronc',lane:B[i],t0:now});i++}else this.ob.push({type:'roc',lane:B[i],v:rnd(4)|0,r:rnd(TAU),t0:now})}},
 touche(o){const G=this.geo(),L=o.type==='saut'?[...Array(G.N).keys()]:o.type==='tronc'?[o.lane,o.lane+1]:[o.lane];for(const i of L){this.choc[i]=now;const px=this.cx(i);for(let k=0;k<(o.type==='saut'?10:26);k++){const a=rnd(TAU),s=rnd(m*.5,m*.12);PART.push({x:px+rnd(G.lw*.3,-G.lw*.3),y:G.yR+rnd(G.hR*.4,-G.hR*.4),vx:Math.cos(a)*s,vy:Math.sin(a)*s,z:rnd(m*.011,m*.004),c:Math.random()<.6?'#ffffff':'#bfe9ee',n:0,d:rnd(.9,.4),f:2.4,rond:1,fond:1})}}
   if(o.type==='saut')SON.pschh();else{note(130,.28,.32,'sine',0,55);bruit(.25,.22,900,0,.7)}},
 scene(en,spawn){radPrep();const G=this.geo(),{bw,N,lw,yR,hR}=G,T=this.T(),v=(yR+m*.2)/T;this.dy+=v*dt;
   let S=m*.62,o1=(this.dy*.55)%S;for(let py=o1-S;py<H;py+=S)for(let px=0;px<W;px+=S)x.drawImage(RIV.eau,px,py,S+1,S+1);
   x.save();x.globalAlpha=.42;S=m*1.05;o1=(this.dy*.85)%S;for(let py=o1-S;py<H;py+=S)for(let px=-S*.3;px<W;px+=S)x.drawImage(RIV.eau,px,py,S+1,S+1);x.restore();
   x.save();x.strokeStyle='rgba(255,255,255,.3)';x.lineWidth=m*.006;x.lineCap='round';x.setLineDash([m*.05,m*.075]);x.lineDashOffset=-this.dy;for(let i=1;i<N;i++){x.beginPath();x.moveTo(bw+lw*i,-m*.1);x.lineTo(bw+lw*i,H+m*.1);x.stroke()}x.restore();
   if(spawn){this.gen-=dt;if(this.gen<=0){this.gen=2.75*REG.ra_v*(1-.07*(this.niv-1));this.vague()}}
   let alerte='';const dessine=dessus=>{for(let i=this.ob.length-1;i>=0;i--){const o=this.ob[i],u=(now-o.t0)/T,py=-m*.2+(yR+m*.2)*u;if((o.type==='saut')===dessus)continue;if(py>H+m*.3){this.ob.splice(i,1);continue}if(u>=1&&!o.hit){o.hit=1;if(en)this.touche(o)}
     if(o.type==='roc'){const s=Math.min(lw*.84,m*.3);x.save();x.translate(this.cx(o.lane),py);x.rotate(o.r);x.drawImage(RIV.roc[o.v],-s/2,-s/2,s,s);x.restore()}
     else if(o.type==='tronc'){const l=lw*1.9,h2=Math.min(lw*.5,m*.14);x.drawImage(RIV.tronc,bw+lw*(o.lane+1)-l/2,py-h2/2,l,h2)}
     else if(o.type==='croc'){const k=lisse(clamp((u-.42)/.3)),px=lerp(this.cx(o.de),this.cx(o.lane),k);croco(px+Math.sin(now*3)*lw*.02,py,Math.min(lw*1.15,m*.36));if(u<.95&&u>.25)alerte=alerte||'Attention au crocodile !'}
     else{const h2=m*.115,o2=(now*m*.12)%(h2*4);x.save();x.beginPath();x.rect(bw*.6,py-h2,W-bw*1.2,h2*2);x.clip();for(let px=bw*.6-o2;px<W;px+=h2*4)x.drawImage(RIV.ecume,px,py-h2/2,h2*4,h2);
       x.fillStyle='#ffd53a';x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=m*.004;x.lineJoin='round';for(let q=0;q<N;q++){const ax=this.cx(q),e=h2*.3;for(const dd of[-.25,.25]){x.beginPath();x.moveTo(ax-e,py+dd*h2+e*.45);x.lineTo(ax,py+dd*h2-e*.45);x.lineTo(ax+e,py+dd*h2+e*.45);x.lineWidth=m*.011;x.strokeStyle='rgba(0,0,0,.5)';x.stroke();x.lineWidth=m*.006;x.strokeStyle='#ffd53a';x.stroke()}}x.restore();if(u<1&&u>.4)alerte='Sautez !'}}};dessine(false);
   for(let i=0;i<N;i++){const k=clamp(1-(now-this.choc[i])/.8),px=this.cx(i)+Math.sin(now*38)*k*lw*.03,w=Math.min(lw*.78,hR*1.05);x.save();x.translate(px,yR+Math.sin(now*1.7+i*2)*m*.004);x.rotate(Math.sin(now*1.1+i)*.03+k*Math.sin(now*24)*.09);
     x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=m*.005;x.lineCap='round';for(const sx of[-1,1]){x.beginPath();x.moveTo(sx*w*.42,hR*.5);x.quadraticCurveTo(sx*w*.55,hR*.8,sx*w*.62,hR*(1.05+.08*Math.sin(now*4+i)));x.stroke()}
     x.drawImage(RIV.radeau,-w/2,-hR/2,w,hR);if(k>0){x.globalAlpha=k*.55;x.fillStyle='#ff4a3a';rr(x,-w/2,-hR/2,w,hR,hR*.08);x.fill()}x.restore()}
   dessine(true);
   const hb=bw*8,ob=this.dy%hb;for(let py=ob-hb;py<H;py+=hb){x.drawImage(RIV.rive,0,py,bw,hb+1);x.save();x.translate(W,0);x.scale(-1,1);x.drawImage(RIV.rive,0,py+hb*.37-hb*(py+hb*.37>H?1:0),bw,hb+1);x.restore()}
   x.save();x.translate(W,0);x.scale(-1,1);x.drawImage(RIV.rive,0,ob-hb+hb*.37-hb,bw,hb+1);x.restore();return alerte},
 bandeau(txt,c,fort){const h=H*(fort?.13:.085),w=Math.min(W-2*g,m*(fort?1.1:1.25)),px=W/2-w/2;x.save();x.shadowColor='rgba(0,0,0,.55)';x.shadowBlur=m*.02;x.fillStyle=fort?c:'rgba(18,13,10,.9)';rr(x,px,g,w,h,h/2);x.fill();x.shadowColor='transparent';if(!fort){x.strokeStyle=c;x.lineWidth=Math.max(1.5,m*.004);rr(x,px+m*.006,g+m*.006,w-m*.012,h-m*.012,h/2);x.stroke()}ecrit(txt,W/2,g+h*.53,w-h*1.1,h*.7,fort?'#1c1208':'#fff8ea',TITRE,1);x.restore()},
 image(en){if(!en){if(this.ph!=='demo'||!this.ob){this.init(2);this.ph='demo'}this.scene(false,true);haut({etq:'NIVEAU 2 SUR 5',emo:'🌲',txt:'Les troncs flottants',sous:'Un pas de côté pour changer de couloir',c:'#7fd6e0'});bas('Un pas de côté !','#7fd6e0');return}
   const d=now-this.t0,ph=this.ph,L=this.niv,n=NIV_R[L-1],c='#7fd6e0',desc=ph.startsWith('descente'),al=this.scene(true,desc?d<REG.ra_d:ph.startsWith('intro')&&d>this.tl-2.5);
   if(ph.startsWith('intro')){haut({etq:'NIVEAU '+L+' SUR 5',emo:n.e,txt:n.n,sous:n.s,c,prog:1-d/this.tl,a:d*3});bas(n.n,c);if(d>this.tl)this.va('descente'+L)}
   else if(desc){const r=Math.max(0,Math.ceil(REG.ra_d-d));if(al==='Sautez !'){this.bandeau('SAUTEZ !','#ffd53a',1);bas('Sautez !','#ffd53a')}else{this.bandeau(al||('Niveau '+L+' · '+n.n+(r>0?' · '+r+' s':'')),al?'#ff6b5e':c,0);bas(al||n.n,al?'#ff6b5e':c)}
     /* niveau suivant annoncé pendant que les derniers obstacles finissent de descendre */
     if(d>REG.ra_d+(L>=5?this.T()+1.2:Math.max(0,this.T()-2.5))){if(L>=5){this.va('lac');SON.bravo();confettis(W/2,H/2,150)}else{this.niv++;this.intro()}}}
   else{haut({etq:'ARRIVÉE',emo:'🏞️',txt:'Vous voilà au lac !',sous:'Tout l’équipage salue… et on remonte en haut de la rivière',c:'#7be07f'});bas('Bravo !','#7be07f');if(d>12){this.init(DEPART);this.intro()}}}});
