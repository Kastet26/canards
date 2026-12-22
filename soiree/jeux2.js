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

/* ================= Piste de danse de folie ================= */
/* Piste de danse de folie : huit ambiances de boîte de nuit vues de dessus, rendues par un shader WebGL
   puis recopiées dans la toile 2D du jeu. Les lumières se calent sur la musique grâce au micro (facultatif). */
const PALS=[['#ff2d95','#ff9a1f','#19d3ff','#7b3cff'],['#00e0a4','#ffe14a','#ff5a5f','#2a7bff'],['#ff3b1f','#ff9f1a','#ffd83d','#d81b72'],['#6ef3ff','#3a7bff','#b07bff','#e8fbff'],['#ff7ad9','#9d7bff','#5ee6ff','#fff06a'],['#ffd36a','#ff7a3d','#fff1c8','#a05bff']]
  .map(P=>P.map(h=>({h,v:[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255)})));
const AMBIANCES=['boule','dalles','tunnel','kal','ondes','lasers','liquide','hyper','egal'];
const FOLIE={cv:null,gl:null,ok:null,u:{},q:1,sp:new Float32Array(16),
 FRAG:`
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform vec2 uRes;uniform float uT,uBeat,uPulse,uLevel,uSA,uSB,uMix,uVA,uVB;uniform vec3 uC0,uC1,uC2,uC3;uniform float uSp[16];
const float TAU=6.2831853;
float hash(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*noise(p);p=p*2.03+vec2(17.3,9.1);a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec3 pal(float t){t=fract(t)*4.;if(t<1.)return mix(uC0,uC1,smoothstep(0.,1.,t));if(t<2.)return mix(uC1,uC2,smoothstep(0.,1.,t-1.));if(t<3.)return mix(uC2,uC3,smoothstep(0.,1.,t-2.));return mix(uC3,uC0,smoothstep(0.,1.,t-3.));}

/* 0. boule à facettes : parquet sombre verni, centaines de taches de lumière qui tournent, projecteurs de couleur */
vec3 boule(vec2 p,float var){
  vec2 q=p*vec2(9.,2.2);float row=floor(q.x);q.y+=hash(vec2(row,3.))*5.;float h=hash(vec2(row,floor(q.y)));
  vec3 bois=mix(vec3(.13,.075,.04),vec3(.25,.155,.09),h)*(.8+.4*noise(vec2(p.x*120.,p.y*7.+h*20.)));
  float fx=fract(q.x),fy=fract(q.y);bois*=.5+.5*smoothstep(0.,.04,fx)*smoothstep(1.,.96,fx)*smoothstep(0.,.012,fy);
  float r=length(p),a=atan(p.y,p.x);vec3 L=vec3(0.);
  for(int k=0;k<2;k++){float fk=float(k);float lr=log(r+.015)*(k==0?6.5:4.5)+fk*.43+20.;float ring=floor(lr);
    float n=k==0?30.:22.;float aa=(a+(k==0?1.:-1.)*uT*(.16+.05*fk)+ring*.21)/TAU*n;float cell=mod(floor(aa),n);
    vec2 c=vec2(fract(aa)-.5,fract(lr)-.5);float hh=hash(vec2(cell+fk*31.,ring));
    float s=smoothstep(.36,.1,length(c*vec2(1.,1.2)))*step(.3,hh);
    L+=s*mix(vec3(1.,.95,.82),pal(hh*5.+uT*.03),step(.7,hh))*(.6+.4*sin(uT*2.5+hh*50.));}
  L*=smoothstep(.07,.17,r)*(1.-.4*smoothstep(.4,.85,r))*(.7+.7*uPulse);
  vec3 S=vec3(0.);for(int i=0;i<4;i++){float fi=float(i);vec2 c=vec2(.36*cos(uT*.37+fi*1.571+.6*sin(uT*.21+fi)),.36*sin(uT*.29+fi*2.3));S+=pal(fi*.25+uT*.02)*smoothstep(.32,.02,length(p-c));}
  vec3 col=bois*(.3+1.6*L+1.7*S*(.55+.5*uPulse))+L*.5+S*.14;
  float R=.085;
  if(r<R){vec2 s=p/R;float z=sqrt(max(0.,1.-dot(s,s)));vec2 f=vec2((atan(s.x,z)+uT*.35)*5.,acos(clamp(s.y,-1.,1.))*7.);vec2 g=fract(f)-.5;float m=smoothstep(.5,.4,max(abs(g.x),abs(g.y)));
    float sp=hash(floor(f));float fl=pow(.5+.5*sin(uT*4.+sp*40.),6.);col=mix(vec3(.05,.05,.06),(vec3(.42,.45,.5)+pal(sp*4.)*.35)*(.35+.8*z)+vec3(fl),m)*(.45+.55*z);}
  else col*=1.-.55*smoothstep(R*1.9,R,r);
  return col;}

/* 1. dalles à miroir infini : dans chaque dalle, des cadres de LED emboîtés s'enfoncent sous le verre */
vec3 dalles(vec2 p,float var){
  vec2 g=p*5.+.5,id=floor(g),f=fract(g)-.5,c=(id+.5)/5.-.1;float m=mod(var,5.),v,lum=1.,rc=length(c),ac=atan(c.y,c.x)/TAU;
  if(m<1.){v=fbm(c*2.6+vec2(uT*.22,-uT*.17))*2.2+uT*.05;lum=.6+.4*smoothstep(.3,.7,fbm(c*3.+uT*.3));}
  else if(m<2.){v=rc*1.9-uBeat*.125;lum=.5+.5*smoothstep(.2,.8,fract(rc*3.2-uBeat*.25));}
  else if(m<3.){v=ac*2.+rc*1.3-uBeat*.0625;lum=.5+.5*smoothstep(.15,.85,fract(ac*4.+rc*2.6-uBeat*.125));}
  else if(m<4.){v=(c.x+c.y)*1.4-uBeat*.0625;lum=.5+.5*smoothstep(.2,.8,fract((c.x-c.y)*2.1+uBeat*.125));}
  else{float par=mod(id.x+id.y+floor(uBeat),2.);v=par*.5+floor(uBeat/4.)*.17+hash(id)*.08;lum=.45+.55*par;}
  vec2 ab=abs(f);float d=max(ab.x,ab.y),l=log(.452/max(d,.004))/log(1.27),k=floor(l),fl=fract(l);
  float t=(ab.x>ab.y?f.y:f.x)/max(d,.004),led=smoothstep(.5,.16,abs(fract((t*.5+.5)*9.)-.5));
  float ring=smoothstep(0.,.07,fl)*smoothstep(.42,.14,fl),prof=pow(.85,k),vag=.6+.4*sin(k*1.2-uBeat*3.14159+hash(id)*6.);
  vec3 teinte=pal(v+k*.025);vec3 col=teinte*ring*(.3+.7*led)*prof*vag*lum*2.3*(.8+.45*uPulse);
  col+=teinte*lum*.2*(.35+smoothstep(.45,.0,d))*(.8+.5*uPulse);
  col+=vec3(1.)*step(.9,hash(id+floor(uBeat)*7.))*uPulse*.45*smoothstep(.45,.0,d);
  col=mix(col,vec3(.05,.05,.06)+teinte*.05,smoothstep(.452,.462,d));return mix(col,vec3(.006),smoothstep(.486,.494,d));}

/* 2. tunnel sans fond : des anneaux de panneaux à LED qui montent vers les danseurs */
vec3 tunnel(vec2 p,float var){
  p=rot(uT*.13)*p;float rd=mix(max(abs(p.x),abs(p.y)),length(p),.5+.5*sin(uT*.17+var));
  float st=.42/(rd+.035)+uT*1.1+uBeat*.25;float k=floor(st),f=fract(st);float seg=8.+4.*floor(mod(var,2.));
  float aa=(atan(p.y,p.x)/TAU+.5)*seg+k*.5;float sg=mod(floor(aa),seg),fa=fract(aa),h=hash(vec2(k,sg));
  float on=step(.34,h),ring=smoothstep(0.,.09,f)*smoothstep(1.,.88,f),pan=smoothstep(0.,.05,fa)*smoothstep(1.,.95,fa);
  vec2 q=fract(vec2(fa*7.,f*4.))-.5;float led=.42+.58*smoothstep(.48,.18,length(q));
  float onde=.55+.45*sin(k*3.14159+uBeat*3.14159);
  vec3 col=pal(k*.11+h*.6+uT*.04)*ring*pan*led*(.07+.93*on)*(.45+.55*f)*(.55+.6*onde*uPulse+.3*onde);
  col+=vec3(1.,.95,.9)*smoothstep(.06,0.,abs(f-.94))*pan*.16*on;
  col*=smoothstep(.0,.34,rd)*1.55;col+=pal(uT*.07+.5)*exp(-rd*14.)*(.45+.9*uPulse);return col;}

/* 3. kaléidoscope : un vitrail qui se déforme */
vec3 kal(vec2 p,float var){
  float r=length(p),n=6.+2.*floor(mod(var,3.)),a=mod(atan(p.y,p.x)+uT*.09,TAU/n);a=abs(a-3.14159265/n);
  vec2 q=r*vec2(cos(a),sin(a))*3.2+vec2(uT*.28,sin(uT*.19)*.9);float v=fbm(q+fbm(q*1.7-uT*.18)*1.6);
  float b=fract(v*7.);vec3 col=pal(v*2.2+r*1.2-uT*.08)*(.22+1.05*smoothstep(.12,.3,b)*smoothstep(.98,.8,b));
  col+=vec3(.9)*smoothstep(.06,0.,abs(b-.2))*.25;return col*(.8+.45*uPulse)*(1.-.35*smoothstep(.5,.95,r));}

/* 4. ondes : chaque battement lance un anneau depuis le centre, comme sur la membrane d'une enceinte */
vec3 ondes(vec2 p,float var){
  float rr=length(p),a=atan(p.y,p.x),n=6.+2.*floor(mod(var,3.));float r=rr*(1.+.06*sin(a*n+uT*1.2)*(.5+uLevel));
  float v=r*7.-uBeat*.5,k=floor(v),f=fract(v);float band=smoothstep(1.,.93,f)*pow(f,1.7);
  vec3 col=pal(-k*.17+uT*.02)*band*1.35;col+=pal(-k*.17+.12)*.3*smoothstep(.5,.0,abs(fract(v*4.)-.5))*f;
  col*=.72+.28*sin(a*n*2.-uT*1.5+k*1.7);col+=vec3(1.)*smoothstep(.05,0.,abs(f-.95))*.3;
  float dome=smoothstep(.12,.0,rr);col=mix(col,pal(uT*.05)*(.35+.9*uPulse)+vec3(.9)*smoothstep(.05,.0,rr)*uPulse,dome);
  col+=vec3(.75)*smoothstep(.012,0.,abs(rr-.12))*.5;return col*(1.-.25*smoothstep(.5,.95,rr));}

/* 5. lasers : des faisceaux balaient la piste depuis les quatre coins, des projecteurs à gobos tournent dans la fumée */
vec3 lasers(vec2 p,float var){
  vec3 col=vec3(.014,.012,.035)+.13*fbm(p*3.+uT*.12)*pal(uT*.02);
  for(int i=0;i<5;i++){float fi=float(i);vec2 c=vec2(.4*sin(uT*.31+fi*2.1),.4*cos(uT*.23+fi*1.3+.5*sin(uT*.17)));vec2 q=p-c;float r=length(q),a=atan(q.y,q.x);
    float gobo=.45+.55*smoothstep(.2,.5,abs(fract(a/TAU*(5.+fi)+uT*.12*(mod(fi,2.)*2.-1.))-.5)*2.)*smoothstep(.02,.05,r);
    col+=pal(fi*.2+floor(uBeat/4.)*.13)*smoothstep(.15,.12,r)*gobo*(.5+.5*uPulse)*.75;}
  for(int i=0;i<12;i++){float fi=float(i),sd=mod(fi,4.);vec2 o=sd<1.?vec2(-.78,-.78):sd<2.?vec2(.78,-.78):sd<3.?vec2(.78,.78):vec2(-.78,.78);
    float ang=atan(-o.y,-o.x)+.62*sin(uT*(.45+.09*fi)+fi*1.7)+.22*sin(uBeat*.7854+fi*2.);
    vec2 d=vec2(cos(ang),sin(ang)),q=p-o;float dist=abs(q.x*d.y-q.y*d.x);
    col+=mix(pal(fi*.13+floor(uBeat/8.)*.21),vec3(1.),.25)*(.0042/(dist+.0021))*step(0.,dot(q,d))*(.5+.75*uPulse);}
  return col;}

/* 6. lampe à lave : des nappes de couleur qui se mélangent lentement */
vec3 liquide(vec2 p,float var){
  vec2 q=p*2.1+var;q+=1.25*vec2(fbm(q+uT*.14),fbm(q.yx-uT*.11+5.));float v=fbm(q*1.3+uT*.05);
  vec3 col=pal(v*2.4+uT*.03)*(.45+.75*smoothstep(.2,.8,v));col+=.4*pow(max(0.,1.-abs(fract(v*4.)-.5)*5.),3.);
  return col*(.82+.36*uPulse);}

/* 7. hyperespace : des étoiles filantes jaillissent du centre */
vec3 hyper(vec2 p,float var){
  float r=length(p),a=atan(p.y,p.x)/TAU+.5;vec3 col=vec3(.004,.006,.03)+pal(uT*.03)*.07*(1.-r);
  for(int k=0;k<4;k++){float fk=float(k),n=70.+fk*37.,ai=mod(floor(a*n+fk*.37),n),h=hash(vec2(ai,fk*7.+1.));
    float ph=fract(h*9.+uT*(.22+h*.5)*(.8+.5*uLevel)),rc=ph*ph*.95,len=.02+ph*.16,fa=abs(fract(a*n+fk*.37)-.5);
    col+=mix(vec3(1.),pal(h*4.),.65)*smoothstep(rc-len,rc,r)*smoothstep(rc+.01,rc,r)*smoothstep(.42,.05,fa)*(.25+1.5*ph);}
  col+=pal(uT*.05+.3)*exp(-r*10.)*(.45+.8*uPulse);return col;}

/* 8. égaliseur : la musique dessinée en couronne de barres de LED autour d'une enceinte */
float bande(float i){float v=0.;for(int k=0;k<16;k++)if(abs(float(k)-i)<.5)v=uSp[k];return v;}
vec3 egal(vec2 p,float var){
  p=rot(uT*.05)*p;float r=length(p),a=atan(p.y,p.x)/TAU+.5,n=48.,ai=floor(a*n),fa=fract(a*n);float idx=mod(ai,16.);if(mod(floor(ai/16.),2.)>.5)idx=15.-idx;
  float h=bande(idx),r0=.13,len=.05+.34*h,u=(r-r0)/.39;
  float bar=smoothstep(0.,.14,fa)*smoothstep(1.,.86,fa),sg=smoothstep(.0,.22,fract(u*17.))*smoothstep(1.,.8,fract(u*17.));
  float dans=step(r0,r)*step(r,r0+len);vec3 teinte=pal(idx/16.*.8+uT*.03+u*.25);
  vec3 col=vec3(.012,.012,.028)+pal(uT*.02)*.1*smoothstep(.9,.1,r)*(.6+.8*uLevel);
  col+=teinte*bar*sg*(dans*(.75+.6*u)+.05*step(r0,r)*step(u,1.));
  col+=vec3(1.)*bar*smoothstep(.014,.004,abs(r-r0-len-.012))*.85;
  float c=smoothstep(r0-.012,r0-.02,r);vec3 hp=mix(vec3(.03),pal(uT*.04+.4)*(.25+.9*uPulse),smoothstep(.1,.0,r))+vec3(.5)*smoothstep(.004,0.,abs(r-.062-.006*uPulse));
  col=mix(col,hp,c);col+=teinte*.35*smoothstep(.03,0.,abs(r-r0+.006));return col;}

vec3 scene(float s,vec2 p,float v){if(s<.5)return boule(p,v);if(s<1.5)return dalles(p,v);if(s<2.5)return tunnel(p,v);if(s<3.5)return kal(p,v);if(s<4.5)return ondes(p,v);if(s<5.5)return lasers(p,v);if(s<6.5)return liquide(p,v);if(s<7.5)return hyper(p,v);return egal(p,v);}
void main(){vec2 p=(gl_FragCoord.xy-.5*uRes)/min(uRes.x,uRes.y);vec3 c=scene(uSA,p,uVA);
  if(uMix>.001){float r=length(p)*1.1;c=mix(c,scene(uSB,p,uVB),smoothstep(r,r+.35,uMix*2.));}
  gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.92)),1.);}`,
 init(){if(this.ok!==null)return this.ok;this.ok=false;try{const cv=this.cv=document.createElement('canvas'),gl=this.gl=cv.getContext('webgl',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)return false;
     const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o};
     const pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}'));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,this.FRAG));gl.linkProgram(pr);
     if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(pr));gl.useProgram(pr);
     gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);const a=gl.getAttribLocation(pr,'a');gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,2,gl.FLOAT,false,0,0);
     for(const k of['uRes','uT','uBeat','uPulse','uLevel','uSA','uSB','uMix','uVA','uVB','uC0','uC1','uC2','uC3','uSp'])this.u[k]=gl.getUniformLocation(pr,k);
     cv.addEventListener('webglcontextlost',e=>{e.preventDefault();this.ok=null});this.ok=true}catch(e){console.warn('Piste de danse : WebGL indisponible',e);this.err=String(e&&e.message||e)}return this.ok},
 /* o = {t, b, pulse, niv, a, b2, mix, va, vb, col:[4 × [r,v,b]]} ; rendu à 1440 px au plus sur le grand côté */
 rend(pw,ph,o){const gl=this.gl,k=Math.min(1,1440/Math.max(pw,ph))*this.q,w=Math.max(2,Math.round(pw*k)),h=Math.max(2,Math.round(ph*k));if(this.cv.width!==w||this.cv.height!==h){this.cv.width=w;this.cv.height=h}
   gl.viewport(0,0,w,h);const u=this.u;gl.uniform2f(u.uRes,w,h);gl.uniform1f(u.uT,o.t%3600);gl.uniform1f(u.uBeat,o.b%4096);gl.uniform1f(u.uPulse,o.pulse);gl.uniform1f(u.uLevel,o.niv);
   gl.uniform1f(u.uSA,o.a);gl.uniform1f(u.uSB,o.b2);gl.uniform1f(u.uMix,o.mix);gl.uniform1f(u.uVA,o.va);gl.uniform1f(u.uVB,o.vb);for(let i=0;i<4;i++)gl.uniform3fv(u['uC'+i],o.col[i]);gl.uniform1fv(u.uSp,this.sp);
   gl.drawArrays(gl.TRIANGLES,0,3);return this.cv}};

/* Les 16 bandes de l'égaliseur : lues sur un analyseur (micro ou musique du jeu), sinon imitées à partir du battement */
function spectre(an,buf,dr,b,pulse){const S=FOLIE.sp;if(an){an.getByteFrequencyData(buf);const hz=ac.sampleRate/an.fftSize;for(let i=0;i<16;i++){const a=Math.max(1,Math.round(60*Math.pow(1.4,i)/hz)),z=Math.max(a+1,Math.round(60*Math.pow(1.4,i+1)/hz));let v=0;
      for(let k=a;k<z&&k<buf.length;k++)v=Math.max(v,buf[k]);v=clamp((v/255-.18)*1.35+i*.012);S[i]=v>S[i]?v:Math.max(v,S[i]-dr*1.5)}}
  else for(let i=0;i<16;i++){const h=Math.sin(Math.floor(b)*12.9898+i*78.233)*43758.5453,v=clamp(.16+(.25+.6*(h-Math.floor(h)))*pulse*(1-i*.025)+.1*Math.sin(b*3.1+i));S[i]=v>S[i]?v:Math.max(v,S[i]-dr*1.5)}}
/* Le micro écoute la musique de la pièce : flux spectral (graves et médiums), un pic = une frappe,
   l'écart médian entre les frappes donne le tempo, et l'horloge des battements se recale dessus. Rien n'est enregistré. */
const MICRO={on:false,essai:0,per:0,b:0,puls:0,niv:0,moy:0,dern:0,t:0,iv:[],
 async ouvre(){if(this.essai)return;this.essai=1;try{const st=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}});audio();if(!this.essai){st.getTracks().forEach(t=>t.stop());return}
     this.flux=st;this.src=ac.createMediaStreamSource(st);this.an=ac.createAnalyser();this.an.fftSize=2048;this.an.smoothingTimeConstant=0;this.src.connect(this.an);this.buf=new Uint8Array(this.an.frequencyBinCount);this.prev=new Float32Array(this.an.frequencyBinCount);this.on=true}catch(e){this.on=false}},
 ferme(){if(this.flux)this.flux.getTracks().forEach(t=>t.stop());try{this.src&&this.src.disconnect()}catch(e){}this.flux=this.an=this.src=null;this.on=false;this.essai=0;this.per=0;this.iv=[];this.puls=0},
 maj(dr,bpm0){if(!this.on)return;this.t+=dr;this.an.getByteFrequencyData(this.buf);const hz=ac.sampleRate/this.an.fftSize,n=Math.min(this.buf.length,Math.round(3000/hz));let fl=0,e=0;
   for(let i=2;i<n;i++){const v=this.buf[i]/255,d=v-this.prev[i];if(d>0)fl+=d*(i*hz<250?2.2:1);this.prev[i]=v;e+=v}
   this.niv+=(Math.min(1,e/n*2.2)-this.niv)*Math.min(1,dr*6);this.moy+=(fl-this.moy)*Math.min(1,dr*1.2);this.puls=Math.max(0,this.puls-dr*4.5);this.b+=dr/(this.per||60/bpm0);
   if(fl>this.moy*1.6+.25&&this.t-this.dern>.23){const iv=this.t-this.dern;this.dern=this.t;this.puls=1;
     if(iv<1.6){let v=iv;while(v<.37)v*=2;while(v>.74)v/=2;this.iv.push(v);if(this.iv.length>16)this.iv.shift();
       if(this.iv.length>=6){const s=this.iv.slice().sort((a,b)=>a-b),q=s.length>>2,c=s.slice(q,s.length-q),md=c.reduce((a,b)=>a+b,0)/c.length;this.per=this.per?this.per+(md-this.per)*.2:md}}
     this.b+=(Math.round(this.b*2)/2-this.b)*.3}}};

jeu('piste',{nom:'Piste de danse de folie',emo:'🕺',tags:['Spotify','Lumières'],
 mot:'Une vraie boîte de nuit au sol : boule à facettes, tunnel sans fond, kaléidoscope, lasers, dalles lumineuses… Les lumières suivent la musique et changent à chaque morceau de ta playlist Spotify.',
 regles:['Connecte Spotify ci-dessous (une seule fois), lance ta playlist, puis démarre la piste : elle relance la musique toute seule.','Le micro de l’ordinateur écoute la musique pour caler les lumières sur le rythme. Rien n’est enregistré ni envoyé. Sans micro, la piste suit le tempo réglé.','Les ambiances s’enchaînent toutes seules. À chaque nouveau morceau, le titre s’affiche en haut de l’image et les couleurs changent.','Aucune règle : on danse !'],
 musique:1,textes:1,defaut:{pf_sc:'tout',pf_dur:32,pf_mic:1,pi_bpm:110,pf_tit:1,pf_int:1},
 regl:[['pf_sc','Ambiance',[['tout','Toutes'],['boule','Boule à facettes'],['dalles','Dalles'],['tunnel','Tunnel'],['kal','Kaléidoscope'],['ondes','Ondes'],['lasers','Lasers'],['liquide','Lampe à lave'],['hyper','Hyperespace'],['egal','Égaliseur']]],
   ['pf_dur','Changement d’ambiance',[[16,'Souvent'],[32,'Normal'],[64,'Rarement']]],['pf_mic','Suivre la musique au micro',[[1,'Oui'],[0,'Non']]],['pi_bpm','Tempo sans micro',[[92,'Calme'],[110,'Moyen'],[126,'Rapide']]],
   ['pf_tit','Titre du morceau',[[1,'Affiché'],[0,'Caché']]],['pf_int','Battement des lumières',[[.45,'Doux'],[1,'De folie']]]],
 autre(sauf){if(REG.pf_sc!=='tout')return Math.max(0,AMBIANCES.indexOf(REG.pf_sc));if(!this.sac||!this.sac.length)this.sac=melange(AMBIANCES.map((_,i)=>i));let k=this.sac.pop();if(k===sauf&&this.sac.length){const q=this.sac.pop();this.sac.push(k);k=q}return k},
 debut(){this.ph='danse';this.bl=0;this.k=0;this.sa=this.autre(-1);this.sb=this.sa;this.mix=0;this.va=rnd(60)|0;this.vb=0;this.ip=rnd(PALS.length)|0;this.col=null;this.id=null;this.tit=null;this.sonde=0;this.tr=0;this.muet=null;
   MUS.style='disco';MUS.bpm=REG.pi_bpm;MUS.joue(true);if(REG.pf_mic&&MUS.mode()!=='jeu')MICRO.ouvre()},
 fin(){MICRO.ferme()},
 change(pal){if(this.mix>0)return;const n=this.autre(this.sa);if(n!==this.sa||REG.pf_sc==='tout'){this.sb=n;this.vb=rnd(60)|0;this.mix=.001}if(pal)this.ip=(this.ip+1+(rnd(PALS.length-1)|0))%PALS.length},
 /* le morceau en cours chez Spotify : à chaque changement, le titre s'affiche et les couleurs tournent */
 spotify(tr){if(MUS.mode()!=='spotify'||tr<this.sonde)return;this.sonde=tr+5;SPOT.morceau().then(p=>{if(!EN||J!==this)return;this.muet=!p&&['aucun','rien','premium','reseau','perdu'].includes(SPOT.etat)?SPOT.etat:null;if(!p||p.id===this.id)return;const premier=this.id===null;this.id=p.id;
     this.tit={nom:p.nom,art:p.art,img:null,t0:this.tr,dur:Math.max(8,lecture(p.nom+' '+p.art)+2)};if(p.img){const im=new Image();im.onload=()=>{if(this.tit&&this.tit.nom===p.nom)this.tit.img=im};im.src=p.img}if(!premier)this.change(true)})},
 image(en){const tr=performance.now()/1000,dr=clamp(tr-(this.tr||tr),0,.1);this.tr=tr;
   if(!FOLIE.init()){const v=x.createRadialGradient(W/2,H/2,0,W/2,H/2,Math.hypot(W,H)/2);v.addColorStop(0,'hsl('+(now*20)%360+',80%,45%)');v.addColorStop(1,'#08060c');x.fillStyle=v;x.fillRect(0,0,W,H);haut({etq:'AFFICHAGE',emo:'🕺',txt:'Ce navigateur n’affiche pas les effets 3D',sous:'Essaie avec Chrome ou Edge, à jour',c:'#ffcf50'});return}
   let b,pulse,niv=.5;
   if(en){const z=!window.__banc&&Zik.on?Zik.temps():-1;if(z>=0)b=z;else if(REG.pf_mic&&MICRO.on){MICRO.maj(dr,REG.pi_bpm);b=MICRO.b;niv=MICRO.niv}else{this.bl+=dt*REG.pi_bpm/60;b=this.bl}
     pulse=Math.exp(-5*(b%1));if(REG.pf_mic&&MICRO.on&&z<0)pulse=Math.max(pulse*.5,MICRO.puls);
     const k=Math.floor(b/REG.pf_dur);if(k!==this.k){this.k=k;this.change(true)}this.spotify(tr)}
   else{b=now*110/60;pulse=Math.exp(-5*(b%1));const i=this.force!=null?this.force:Math.floor(now/7)%AMBIANCES.length;if(this.ph!=='demo'||this.sa==null){this.ph='demo';this.sa=i;this.sb=i;this.mix=0;this.va=3;this.vb=0;this.ip=0;this.col=null;this.tit=null}if(i!==this.sa&&this.mix<=0){this.sb=i;this.vb=(this.va+7)%60;this.mix=.001;this.ip=(this.ip+1)%PALS.length}}
   const zk=en&&Zik.on&&sonOn();if(zk&&!this.anz){this.anz=ac.createAnalyser();this.anz.fftSize=2048;this.anz.smoothingTimeConstant=.5;mzk.connect(this.anz);this.bz=new Uint8Array(this.anz.frequencyBinCount)}
   if(zk)spectre(this.anz,this.bz,dr,b,pulse);else if(en&&REG.pf_mic&&MICRO.on)spectre(MICRO.an,MICRO.buf,dr,b,pulse);else spectre(null,null,dr,b,pulse);
   if(en&&!window.__banc){this.lent=dr>.036?(this.lent||0)+1:Math.max(0,(this.lent||0)-2);if(this.lent>45&&FOLIE.q>.5){FOLIE.q*=.8;this.lent=0}}
   if(this.mix>0){this.mix+=dr/1.8;if(this.mix>=1){this.sa=this.sb;this.va=this.vb;this.mix=0;if(en)this.ph='danse-'+AMBIANCES[this.sa]}}
   const P=PALS[this.ip];if(!this.col)this.col=P.map(c=>c.v.slice());else for(let i=0;i<4;i++)for(let q=0;q<3;q++)this.col[i][q]+=(P[i].v[q]-this.col[i][q])*Math.min(1,dr*1.4);
   x.drawImage(FOLIE.rend(cv.width,cv.height,{t:tr,b,pulse:pulse*REG.pf_int,niv,a:this.sa,b2:this.sb,mix:this.mix,va:this.va,vb:this.vb,col:this.col}),0,0,W,H);
   if(en&&this.muet&&MUS.mode()==='spotify')haut({etq:'SPOTIFY',emo:'🎵',txt:{aucun:'Ouvre Spotify et lance ta playlist',rien:'Lance ta playlist dans Spotify',premium:'Spotify demande un compte Premium',reseau:'Spotify ne répond pas',perdu:'Reconnecte Spotify dans les réglages'}[this.muet],sous:'En attendant, la piste suit le tempo réglé',c:'#ffcf50'});
   const T=this.tit;if(en&&!this.muet&&T&&REG.pf_tit){const d=tr-T.t0;if(d<T.dur){const a=clamp(Math.min(d*2,(T.dur-d)*2)),c=P[0].h;haut({etq:'EN CE MOMENT',emo:'🎵',txt:T.nom,sous:T.art,c,a});
       if(T.img&&a>.02){const r=ZH.h*.34,ex=ZH.x+ZH.h*.52,ey=ZH.y+ZH.h*.5-(1-a)*ZH.h*.3;x.save();x.globalAlpha=a;x.beginPath();x.arc(ex,ey,r*.97,0,TAU);x.clip();x.drawImage(T.img,ex-r,ey-r,2*r,2*r);x.restore()}
       if(a>.5)bas(T.nom,c)}else this.tit=null}}});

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
