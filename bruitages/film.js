/* Le karaoké des bruitages : les films. Chaque film est un décor calculé avec Blender (img/<clé>/fond.webp) et des calques découpés
   dans la même scène 3D, avec la même lumière (têtes, bras, bouches, objets) ; ici on les fait bouger au fil du temps.
   FILM.dessine(g, clé, t, P) dessine l'instant t dans un repère de 1920 × 1080. P.v(q) donne de 0 à 1 l'ouverture de la bouche du
   personnage q : pendant la prise elle suit le texte, à la projection elle suit la vraie voix enregistrée.
   Les rectangles et repères de chaque calque viennent de img/<clé>/calques.js, écrit par outils/conv.py. */
const FILM=(()=>{
const L=1920,H=1080,TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),
  S=(a,b,t)=>{const x=clamp((t-a)/(b-a),0,1);return x*x*(3-2*x)},lin=(a,b,t)=>clamp((t-a)/(b-a),0,1),
  h=i=>{const x=Math.sin(i*127.1+11.7)*43758.5453;return x-Math.floor(x)},
  /* bosse de 0 à 1 puis retour à 0 entre a et b */
  bosse=(a,b,t)=>t<=a||t>=b?0:Math.sin(Math.PI*(t-a)/(b-a)),
  /* choc amorti qui part de 1 à l'instant a */
  choc=(a,t,f=22,k=5)=>t<a?0:Math.cos((t-a)*f)*Math.exp(-(t-a)*k);
const IMG={};
function charge(cle){if(IMG[cle])return IMG[cle];const M=(window.CALQUES||{})[cle];if(!M)return IMG[cle]={n:0,tot:1,M:{calques:{},reperes:{}},c:{},fond:new Image()};
  const o=IMG[cle]={fond:new Image(),c:{},n:0,tot:1+Object.keys(M.calques).length,M};o.fond.onload=()=>o.n++;o.fond.src='img/'+cle+'/fond.webp';
  for(const k in M.calques){const i=new Image();i.onload=()=>o.n++;i.src='img/'+cle+'/'+k+'.webp';o.c[k]=i}return o}
const pret=cle=>{const o=charge(cle);return o.n>=o.tot};
/* pose un calque à sa place ; px, py : pivot ; rot, sx, sy autour du pivot ; dx, dy : déplacement ; a : opacité */
function pose(g,o,nom,q={}){const r=o.M.calques[nom],im=o.c[nom];if(!r||!im||!im.naturalWidth)return;const px=q.px??r[0]+r[2]/2,py=q.py??r[1]+r[3]/2;
  g.save();if(q.a!==undefined)g.globalAlpha*=q.a;g.translate(px+(q.dx||0),py+(q.dy||0));if(q.rot)g.rotate(q.rot);if(q.sx!==undefined||q.sy!==undefined)g.scale(q.sx??1,q.sy??1);g.translate(-px,-py);g.drawImage(im,r[0],r[1],r[2],r[3]);g.restore()}
/* un groupe qui tourne autour d'un repère : f dessine dedans */
function groupe(g,p,rot,dx,dy,f,sx=1,sy=1){g.save();g.translate(p[0]+dx,p[1]+dy);g.rotate(rot);g.scale(sx,sy);g.translate(-p[0],-p[1]);f();g.restore()}
function halo(g,x,y,r,coul,a){if(a<=0)return;const d=g.createRadialGradient(x,y,0,x,y,r);d.addColorStop(0,coul);d.addColorStop(1,'rgba(255,255,255,0)');g.globalAlpha=a;g.fillStyle=d;g.fillRect(x-r,y-r,2*r,2*r);g.globalAlpha=1}
/* quelle bouche pour quelle ouverture */
const bouche=(v,repos)=>v>.55?'grand':v>.16?'o':v>.04?'plat':repos;

/* buée de la parole : des bouffées qui montent, tirées de l'ouverture de la bouche (sans mémoire : on relit le passé proche) */
function buee(g,x,y,sens,t,niveau){for(let k=0;k<9;k++){const age=k*.11+((t*9.09)%1)*.11,t0=t-age,v=niveau(t0);if(v<.2)continue;const i=Math.floor(t0*9.09);
    halo(g,x+sens*(18+age*70)+(h(i)-.5)*14,y-age*46+(h(i+3)-.5)*10,16+age*58,'rgba(235,242,255,.55)',.42*v*(1-age/1.05))}}

const SCENES={};
/* ================= Nuit de Noël au jardin ================= */
SCENES.neige=(g,o,t,P)=>{const R=o.M.reperes,vA=P.v('A'),vB=P.v('B');
  const eternue=16.66,floump=22.42,tChap=t-eternue;
  /* le décor tremble quand la neige glisse, et au choc */
  const tr=bosse(21.2,22.4,t)*3+Math.max(0,choc(floump,t,40,6))*9;g.translate((h(Math.floor(t*40))-.5)*tr,(h(Math.floor(t*40)+9)-.5)*tr);
  g.drawImage(o.fond,0,0,L,H);
  /* fumée de la cheminée */
  for(let k=0;k<7;k++){const a=((t*.16+k/7)%1);halo(g,694+a*90+Math.sin(a*5+k)*14,268-a*190,22+a*60,'rgba(190,200,225,.5)',.2*(1-a)*Math.min(1,a*6))}
  /* --- Gaspard (A) --- */
  const recul=S(15,16.5,t)*(1-S(eternue,eternue+.12,t)),coup=bosse(eternue,eternue+.5,t);
  const rotA=.014*Math.sin(t*1.1)+.03*Math.sin(t*9.2)*vA-.17*recul+.3*coup+.05*S(25.7,26.2,t)*(1-S(27.9,28.3,t));
  const dyA=-6*vA*Math.abs(Math.sin(t*9.2))+10*coup;
  let bA=bouche(vA,'sourire');if(t>16.2&&t<eternue)bA='o';else if(t>=eternue&&t<17.25)bA='grand';else if(t>=17.25&&t<19&&vA<.05)bA='triste';
  /* l'oiseau : où est-il ? */
  const O=o.M.calques.oiseau_pose,pied=[O[0]+O[2]/2,O[1]+O[3]-8],surNez=[R.A_nez[0]-pied[0]-6,R.A_nez[1]-pied[1]+2];
  let oi=null;/* {dx,dy,rot,vol,sur:'B'|'A'|null} */
  if(t>=8.4&&t<9.6){const f=S(8.4,9.6,t);oi={dx:(1-f)*780,dy:-(1-f)*300-Math.sin(f*Math.PI)*60,rot:-.25*(1-f),vol:1}}
  else if(t>=9.6&&t<13.75){let pic=0;for(const tp of[9.98,10.38,10.78])pic+=bosse(tp,tp+.2,t);oi={dx:0,dy:0,rot:.75*pic,sur:'B',pic}}
  else if(t>=13.75&&t<14.55){const f=S(13.75,14.55,t);oi={dx:surNez[0]*f,dy:surNez[1]*f-Math.sin(f*Math.PI)*150,rot:.2*Math.sin(f*Math.PI),vol:1}}
  else if(t>=14.55&&t<eternue)oi={dx:surNez[0],dy:surNez[1]-Math.abs(Math.sin(t*7))*5,rot:.08*Math.sin(t*7),sur:'A'};
  else if(t>=eternue&&t<18.1){const f=lin(eternue,18.1,t);oi={dx:surNez[0]+f*1050,dy:surNez[1]-f*720-Math.sin(f*8)*30,rot:f*9,vol:1}}
  const dessineOiseau=()=>{const vol=oi.vol&&Math.floor(t*11)%2===0;pose(g,o,vol?'oiseau_vol':'oiseau_pose',{px:pied[0],py:pied[1],dx:oi.dx,dy:oi.dy,rot:oi.rot})};
  groupe(g,R.A_cou,rotA,0,dyA,()=>{pose(g,o,'A_tete');pose(g,o,'A_bouche_'+bA);if(tChap<0)pose(g,o,'A_chapeau',{rot:.05*Math.sin(t*6)*S(.2,1,t)*(1-S(2.2,2.9,t))-.1*recul,py:R.A_sommet[1]+20});if(oi&&oi.sur==='A')dessineOiseau()});
  pose(g,o,'A_echarpe');
  pose(g,o,'A_bras',{px:R.A_epaule[0],py:R.A_epaule[1],rot:.09*Math.sin(t*6.3)*vA+.05*Math.sin(t*23)*bosse(.3,2.6,t)-.55*coup-.12*recul+.02*Math.sin(t*.9)});
  /* --- Bouboule (B) --- */
  const pics=oi&&oi.pic?oi.pic:0,rire=bosse(18.8,21.1,t),leve=S(21.2,21.7,t)*(1-S(floump-.05,floump,t)),enfoui=t>=floump?1:0,tasse=Math.max(0,choc(floump,t,17,4.5));
  const rotB=-.014*Math.sin(t*1.2+1)-.03*Math.sin(t*8.6)*vB+.02*pics*Math.sin(t*60)+.07*S(11.2,11.6,t)*(1-S(13.6,14,t))+.05*rire*Math.sin(t*13)+.13*leve+.03*enfoui*Math.sin(t*15)*vB;
  const dyB=-6*vB*Math.abs(Math.sin(t*8.6))+4*pics-9*rire*Math.abs(Math.sin(t*13))+26*tasse;
  let bB=bouche(vB,'sourire');if(pics>.05||(t>10.9&&t<11.3))bB='o';else if(t>=13.6&&t<16.6&&vB<.05)bB='plat';else if(t>=eternue&&t<18.9&&vB<.05)bB='o';else if(rire>.05&&vB<.05)bB='grand';else if(leve>.2)bB='o';
  groupe(g,R.B_cou,rotB,0,dyB,()=>{pose(g,o,'B_tete');pose(g,o,'B_bouche_'+bB);if(oi&&oi.sur==='B')dessineOiseau()});
  pose(g,o,'B_echarpe');
  pose(g,o,'B_bras',{px:R.B_epaule[0],py:R.B_epaule[1],rot:-.09*Math.sin(t*5.9)*vB+.18*rire*Math.sin(t*13)+.3*leve-.25*enfoui*Math.abs(Math.sin(t*10))*Math.max(vB,.15*bosse(floump,floump+1,t))});
  /* coups de bec : petits éclats */
  if(pics>.3){g.strokeStyle='rgba(255,244,200,.9)';g.lineWidth=4;g.lineCap='round';g.beginPath();for(let k=0;k<5;k++){const a=-2.6+k*.5,x=pied[0]-34,y=pied[1]+6;g.moveTo(x+Math.cos(a)*16,y+Math.sin(a)*16);g.lineTo(x+Math.cos(a)*(30+pics*14),y+Math.sin(a)*(30+pics*14))}g.stroke()}
  /* le paquet de neige */
  if(t>=22.05){const f=lin(22.05,floump,t),y=t<floump?-820*(1-f*f):0;pose(g,o,'paquet',{dy:y+78+26*tasse,sy:1-.2*Math.max(0,choc(floump,t,17,5)),sx:1+.12*Math.max(0,choc(floump,t,17,5)),rot:.03*enfoui*Math.sin(t*15)*vB,py:R.B_tete[1]+60})}
  /* le chapeau, une fois parti */
  if(tChap>=0){const tau=Math.min(tChap,1.3),sol=tChap>1.3,y=-540*tau+760*tau*tau,reb=sol?-36*Math.abs(Math.sin((tChap-1.3)*9))*Math.exp(-(tChap-1.3)*4):0;
    pose(g,o,'A_chapeau',{dx:-250*Math.min(1,tChap/1.3)-(sol?22*(1-Math.exp(-(tChap-1.3)*3)):0),dy:y+reb+10*coup,rot:-(sol?1.78+.25*Math.exp(-(tChap-1.3)*5)*Math.cos((tChap-1.3)*10):tau*1.56)})}
  if(oi&&!oi.sur)dessineOiseau();
  /* cui-cui : des notes qui montent */
  if(t>13.85&&t<15.5&&oi){g.font='700 44px "Segoe UI Symbol","Apple Symbols","Noto Sans Symbols2",sans-serif';g.textAlign='center';for(let k=0;k<4;k++){const a=(t-13.9-k*.27)/1.1;if(a<=0||a>=1)continue;g.globalAlpha=Math.sin(a*Math.PI);g.fillStyle='#ffe9a8';g.fillText(k%2?'♪':'♫',pied[0]+oi.dx+30+k*14+Math.sin(a*6+k)*12,pied[1]+oi.dy-90-a*90)}g.globalAlpha=1}
  /* buée de la parole */
  buee(g,R.A_bouche[0]+10,R.A_bouche[1],1,t,P.passe?x=>P.passe('A',x):()=>vA);if(!enfoui)buee(g,R.B_bouche[0]-10,R.B_bouche[1],-1,t,P.passe?x=>P.passe('B',x):()=>vB);
  /* l'éternuement : un nuage de neige soufflé du nez */
  if(tChap>0&&tChap<1.3)for(let k=0;k<46;k++){const a=-.5+h(k)*1.0,v=500+h(k+50)*900,x=R.A_nez[0]+Math.cos(a)*v*tChap*(1-.3*tChap),y=R.A_nez[1]+Math.sin(a)*v*tChap*.55+260*tChap*tChap;halo(g,x,y,7+h(k+9)*16+tChap*14,'rgba(245,250,255,.95)',.8*(1-tChap/1.3))}
  /* la neige qui glisse puis le choc */
  if(t>21.2&&t<floump+.2)for(let k=0;k<34;k++){const t0=21.2+h(k)*1.15,a=t-t0;if(a<0||a>.9)continue;halo(g,1250+h(k+7)*230,-20+a*a*900+a*120,6+h(k+3)*9,'rgba(245,250,255,.95)',.85)}
  if(t>=floump&&t<floump+1.2){const a=t-floump;for(let k=0;k<60;k++){const an=-Math.PI*h(k),v=260+h(k+40)*620,x=R.B_tete[0]+Math.cos(an)*v*a*(1.4-.4*a),y=R.B_tete[1]-10+Math.sin(an)*v*a*.8+620*a*a;halo(g,x,y,8+h(k+5)*20+a*10,'rgba(245,250,255,.95)',.85*(1-a/1.2))}}
  /* la neige qui tombe, et le coup de vent du début */
  const vent=bosse(.2,2.9,t),pousse=1500*S(.2,2.9,t);g.lineCap='round';
  for(let k=0;k<150;k++){const z=h(k),r=1.6+z*4.2,vy=50+z*130,x=((h(k+200)*2300+pousse*(.5+z)+t*(22+z*30)+Math.sin(t*(.6+h(k+7))+k)*26)%2300+2300)%2300-190,y=((h(k+400)*1240+t*vy)%1240)-80;
    g.globalAlpha=.35+z*.5;if(vent>.05){g.strokeStyle='#f4f8ff';g.lineWidth=r*1.5;g.beginPath();g.moveTo(x,y);g.lineTo(x-vent*(40+z*90),y-vent*8);g.stroke()}else{g.fillStyle='#f4f8ff';g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}}
  g.globalAlpha=1;
  if(vent>.05)for(let k=0;k<6;k++){const a=((t*.55+k/6)%1);g.globalAlpha=.1*vent*Math.sin(a*Math.PI);g.fillStyle='#eaf2ff';g.beginPath();g.ellipse(-300+a*2600,300+k*120+Math.sin(a*7+k)*40,520,26,-.04,0,TAU);g.fill()}
  g.globalAlpha=1};

/* ================= L'école des fantômes ================= */
/* un fantôme : le drap (calque), ses deux manches, et son visage dessiné ici : deux trous pour les yeux, un pour la bouche.
   q = {dx,dy,rot,sx,sy,a, v: bouche de 0 à 1, peur de 0 à 1, bg/bd: bras, ex/ey: regard, sourire} */
function fantome(g,o,n,t,q){const R=o.M.reperes,c=[(R[n+'_haut'][0]+R[n+'_bas'][0])/2,(R[n+'_haut'][1]+R[n+'_bas'][1])/2],d=Math.hypot(R[n+'_oeilD'][0]-R[n+'_oeilG'][0],R[n+'_oeilD'][1]-R[n+'_oeilG'][1]),a=q.a??1;if(a<=0)return;
  g.save();g.translate(c[0]+(q.dx||0),c[1]+(q.dy||0));g.rotate(q.rot||0);g.scale(q.sx??1,q.sy??1);g.translate(-c[0],-c[1]);
  halo(g,c[0],c[1],d*5.2,'rgba(150,185,255,.55)',.3*a);g.globalAlpha=a*.95;
  pose(g,o,n+'_brasG',{px:R[n+'_epauleG'][0],py:R[n+'_epauleG'][1],rot:q.bg||0});pose(g,o,n+'_brasD',{px:R[n+'_epauleD'][0],py:R[n+'_epauleD'][1],rot:q.bd||0});
  pose(g,o,n+'_corps');
  const peur=q.peur||0,cligne=((t*.27+(n==='P'?.3:.71))%1)<.03?.12:1,ex=q.ex||0,ey=q.ey||0;g.fillStyle='#06070d';
  for(const k of['_oeilG','_oeilD']){const p=R[n+k];g.beginPath();g.ellipse(p[0]+ex,p[1]+ey-peur*d*.05,d*(.19+.09*peur),d*(.27+.2*peur)*cligne,0,0,TAU);g.fill()}
  const b=R[n+'_bouche'],v=q.v||0;g.beginPath();
  if(q.sourire&&v<.05){g.lineWidth=d*.07;g.lineCap='round';g.strokeStyle='#06070d';g.arc(b[0]+ex*.5,b[1]-d*.16,d*.3,.25*Math.PI,.75*Math.PI);g.stroke()}
  else{g.ellipse(b[0]+ex*.5,b[1]+d*.1*v+d*.12*peur,d*(.15+.12*v+.1*peur),d*(.045+.36*v+.3*peur),0,0,TAU);g.fill()}
  g.restore();g.globalAlpha=1}
SCENES.grenier=(g,o,t,P)=>{const R=o.M.reperes,vP=P.v('P'),vE=P.v('E'),K=o.M.calques;
  const casse=13.95,EC=120,tr=Math.max(0,choc(casse,t,40,7))*7+Math.max(0,choc(.3,t,30,3))*5+bosse(12,12.6,t)*4;g.translate((h(Math.floor(t*40))-.5)*tr,(h(Math.floor(t*40)+9)-.5)*tr);
  g.drawImage(o.fond,0,0,L,H);
  /* le rayon de lune et ses poussières */
  const lu=R.lune;g.save();g.globalCompositeOperation='lighter';const gr=g.createLinearGradient(lu[0],lu[1],lu[0],1000);gr.addColorStop(0,'rgba(150,185,255,.2)');gr.addColorStop(1,'rgba(150,185,255,0)');g.fillStyle=gr;g.beginPath();g.moveTo(lu[0]-80,lu[1]-40);g.lineTo(lu[0]+80,lu[1]-40);g.lineTo(lu[0]+330,1010);g.lineTo(lu[0]-330,1010);g.fill();
  for(let k=0;k<40;k++){const y=((h(k)*700+t*(8+h(k+9)*14))%700),x=lu[0]+(h(k+20)-.5)*(160+y*.7)+Math.sin(t*.5+k)*18;g.globalAlpha=.25+.5*h(k+3);g.fillStyle='#cfe0ff';g.beginPath();g.arc(x,lu[1]+60+y,1.6+h(k+5)*2,0,TAU);g.fill()}
  /* la bougie qui tremble */
  g.globalAlpha=1;const fl=R.flamme;halo(g,fl[0],fl[1],150+12*Math.sin(t*11)+8*Math.sin(t*23),'rgba(255,170,70,.6)',.28+.06*Math.sin(t*17));g.restore();
  /* la porte */
  if(t>=1.8)pose(g,o,t<2.15?'porte_22':t<2.6?'porte_48':'porte_74');
  /* le coucou */
  for(const tc of[10.2,11]){const f=bosse(tc,tc+.5,t);if(f>0){const e=(.3+.7*Math.min(1,f*2.2))*1.7;pose(g,o,'coucou',{px:R.coucou[0]-20,py:R.coucou[1],sx:e,sy:e,dx:26*Math.min(1,f*2.2)});g.strokeStyle='#ffe9a8';g.lineWidth=5;g.lineCap='round';g.globalAlpha=f;g.beginPath();for(let k=0;k<4;k++){const an=-1.1+k*.5,x=R.coucou[0]+95,y=R.coucou[1]-6;g.moveTo(x+Math.cos(an)*16,y+Math.sin(an)*16);g.lineTo(x+Math.cos(an)*(40+f*14),y+Math.sin(an)*(40+f*14))}g.stroke();g.globalAlpha=1}}
  /* le vase : il tremble, bascule, tombe et se casse */
  if(t<casse){const tremble=S(12.05,12.5,t),f=lin(13.3,casse,t),vr=R.vase;pose(g,o,'vase',{px:vr[0],py:vr[1],rot:.1*tremble*Math.sin(t*19)*(1-f)+f*f*2.3,dx:(176-EC)*f,dy:(K.eclats[1]+K.eclats[3]*.5-K.vase[1]-K.vase[3]*.6)*f*f-60*Math.sin(f*Math.PI)*(1-f)})}
  else{pose(g,o,'eclats',{dx:-EC});const a=t-casse;if(a<1)for(let k=0;k<26;k++){const an=-Math.PI*h(k),v=200+h(k+40)*520,x=R.eclats[0]-70-EC+Math.cos(an)*v*a,y=R.eclats[1]-20+Math.sin(an)*v*a*.8+700*a*a;g.globalAlpha=1-a;g.fillStyle=k%4?'#f4f3ee':'#2a5ab8';g.save();g.translate(x,y);g.rotate(a*9+k);g.fillRect(-7,-5,14,10);g.restore()}g.globalAlpha=1;if(a<.9)halo(g,R.eclats[0]-70-EC,R.eclats[1]-10,120+a*160,'rgba(220,215,200,.6)',.5*(1-a/.9))}
  /* --- le professeur --- */
  const fuite=lin(20.6,21.7,t),cri=bosse(18.75,20.6,t)>0?1:0,saut=cri*(S(18.75,18.95,t)),bouhP=bosse(5.2,6,t),souffle=bosse(12,12.9,t);
  const pq={dx:-34*souffle-1150*fuite*fuite+(cri?Math.sin(t*46)*7:0),dy:9*Math.sin(t*1.7)-110*saut*(1-fuite)-8*vP*Math.abs(Math.sin(t*9))-22*bouhP,rot:.02*Math.sin(t*1.3)-.13*souffle-.3*fuite,sx:1+.07*bouhP+.3*fuite,sy:1+.07*bouhP-.1*fuite,
    a:1-S(.55,1,fuite),v:Math.max(vP,cri*.75*(1-fuite)),peur:Math.max(cri,fuite>0?1:0,.5*souffle),bg:.25*vP*Math.sin(t*7)+.9*bouhP+1.3*cri+.5*S(7.8,8.2,t)*(1-S(9.6,9.9,t))*Math.abs(Math.sin(t*8)),bd:-.25*vP*Math.sin(t*7+1)-.9*bouhP-1.3*cri,
    ex:t>1.8&&t<3.3?7:t>10.1&&t<11.6?-7:t>17.4&&t<18.75?3:4,ey:t>17.6&&t<18.75?7:0};
  /* traînée de sa fuite */
  if(fuite>0&&fuite<1)for(let k=3;k>=1;k--)fantome(g,o,'P',t,{...pq,dx:pq.dx+k*70*fuite,a:pq.a*.18,v:0});
  fantome(g,o,'P',t,pq);
  if(fuite>.45&&t<22.6){const a=t-(20.6+.45*1.1),w=[-40,620];g.strokeStyle='rgba(190,215,255,.8)';for(let k=0;k<3;k++){const r=(a-k*.18)*330;if(r<=0)continue;g.globalAlpha=Math.max(0,1-(a-k*.18)/.9);g.lineWidth=9;g.beginPath();g.ellipse(w[0],w[1],r*.45,r,0,-Math.PI/2,Math.PI/2);g.stroke()}g.globalAlpha=1}
  /* --- l'élève --- */
  const entre=S(2.3,3.5,t),bouhE=bosse(11.9,13.1,t),sur=bosse(10.2,10.5,t)+bosse(11,11.3,t),ce=[(R.E_haut[0]+R.E_bas[0])/2,(R.E_haut[1]+R.E_bas[1])/2],po=R.porte;
  if(t>=2.2)fantome(g,o,'E',t,{dx:(po[0]-ce[0]+10)*(1-entre),dy:(po[1]-ce[1]+40)*(1-entre)+7*Math.sin(t*2+1)-7*vE*Math.abs(Math.sin(t*9))-16*sur-30*bouhE+10*S(6.2,6.5,t)*(1-S(7.5,7.9,t)),rot:-.02*Math.sin(t*1.5)+.06*S(26,26.4,t),
    sx:(.62+.38*entre)*(1+.3*bouhE),sy:(.62+.38*entre)*(1+.3*bouhE)*(1-.06*S(6.2,6.5,t)*(1-S(7.5,7.9,t))),a:S(2.2,2.45,t),v:Math.max(vE,bouhE*.9),peur:.6*sur,
    bg:.2*vE*Math.sin(t*7)+1.2*bouhE+.4*sur,bd:-.2*vE*Math.sin(t*7+1)-1.2*bouhE-.4*sur,ex:t>10.1&&t<11.7?-7:t>13.3&&t<14.8?8:t>24.6?-3:-5,ey:t>24.6?7:t>13.6&&t<14.8?5:0,sourire:t>13.2&&t<14.2||t>27.6});
  /* son « BOUH » : des ondes qui partent de sa bouche */
  if(t>12&&t<13.5){const b=R.E_bouche;g.strokeStyle='#eaf1ff';for(let k=0;k<4;k++){const a=t-12-k*.16;if(a<=0||a>.9)continue;g.globalAlpha=.8*(1-a/.9);g.lineWidth=12*(1-a/.9)+3;g.beginPath();g.arc(b[0],b[1],60+a*640,0,TAU);g.stroke()}g.globalAlpha=1}
  /* --- la souris --- */
  if(t>=17.2){const so=R.souris,arr=-190,cours=lin(17.2,18.6,t),file=lin(27.0,27.9,t),saute=bosse(26.85,27.05,t);let dx=1150*(1-cours)*(1-cours)+arr,dy=0,nom='souris_court',sx=1;
    if(t<18.6)dy=-12*Math.abs(Math.sin(t*24));else if(t<27){nom='souris_debout';if(t>24.6)sx=-1;dy=-26*(bosse(24.85,25.15,t)+bosse(25.3,25.6,t))-70*saute}else{dx=arr+1500*file*file;sx=-1;dy=-12*Math.abs(Math.sin(t*26))}
    const r=K[nom],cx=so[0];const gs=1.75,py=so[1]-4;g.save();g.translate(cx+dx,py+dy);g.scale(sx*gs,gs);g.translate(-cx,-py);g.drawImage(o.c[nom],r[0],r[1],r[2],r[3]);g.restore();
    /* couic */
    const cq=bosse(24.85,25.15,t)+bosse(25.3,25.6,t);if(cq>.2){g.strokeStyle='#fff3c0';g.lineWidth=5;g.lineCap='round';g.beginPath();for(let k=0;k<3;k++){const an=-.9+k*.45,x=cx+dx+70,y=py-(py-r[1])*gs+30+dy;g.moveTo(x+Math.cos(an)*14,y+Math.sin(an)*14-20);g.lineTo(x+Math.cos(an)*(34+cq*10),y+Math.sin(an)*(34+cq*10)-20)}g.stroke()}
    if(t>=27&&file<1)for(let k=0;k<5;k++)halo(g,cx+arr+1500*file*file-90-k*60,r[1]+r[3]-10,26+k*8,'rgba(200,190,170,.7)',.35*(1-file))}
  /* l'éclair du début */
  const ec=Math.max(bosse(.28,.42,t),.8*bosse(.6,1,t)*(.6+.4*Math.sin(t*90)));if(ec>0){g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(170,200,255,'+(.4*ec)+')';g.fillRect(-40,-40,L+80,H+80);halo(g,lu[0],lu[1],520,'rgba(220,235,255,.9)',.8*ec);g.restore()}};

/* ================= Panne dans l'espace ================= */
/* un astronaute : le corps, les deux bras, et le voyant de sa radio qui s'allume quand il parle (la visière cache la bouche).
   q = {dx,dy,rot, bg,bd: bras, v: voix de 0 à 1} */
function centreA(R,n){return[(R[n+'_haut'][0]+R[n+'_bas'][0])/2,(R[n+'_haut'][1]+R[n+'_bas'][1])/2]}
/* où se retrouve le point p d'un astronaute une fois déplacé et tourné */
function deplace(R,n,q,p){const c=centreA(R,n),co=Math.cos(q.rot||0),si=Math.sin(q.rot||0),x=p[0]-c[0],y=p[1]-c[1];return[c[0]+(q.dx||0)+x*co-y*si,c[1]+(q.dy||0)+x*si+y*co]}
function astronaute(g,o,n,t,q){const R=o.M.reperes,c=centreA(R,n),v=q.v||0;
  g.save();g.translate(c[0]+(q.dx||0),c[1]+(q.dy||0));g.rotate(q.rot||0);g.translate(-c[0],-c[1]);
  pose(g,o,n+'_corps');
  const p=R[n+'_poitrine'];g.fillStyle='#0c1114';g.fillRect(p[0]-31,p[1]+8,62,24);
  for(let k=0;k<5;k++){g.fillStyle=v*5>k+.2?(k>3?'#ffd45a':'#74ff9c'):'#1c2b23';g.fillRect(p[0]-27+k*11,p[1]+28-(8+k*2.4),8,8+k*2.4)}
  if(v>.02){g.save();g.globalCompositeOperation='lighter';halo(g,R[n+'_casque'][0],R[n+'_casque'][1],120,'rgba(255,225,150,.9)',.4*v);halo(g,p[0],p[1]+18,60,'rgba(120,255,160,.9)',.45*v);g.restore()}
  pose(g,o,n+'_brasG',{px:R[n+'_epauleG'][0],py:R[n+'_epauleG'][1],rot:q.bg||0});pose(g,o,n+'_brasD',{px:R[n+'_epauleD'][0],py:R[n+'_epauleD'][1],rot:q.bd||0});
  g.restore()}
SCENES.espace=(g,o,t,P)=>{const R=o.M.reperes,K=o.M.calques,vC=P.v('C'),vM=P.v('M');
  const coups=[7.12,7.58,8.04],tocs=[22.92,23.3,23.68],ouvre=24.3;
  let tr=bosse(ouvre,ouvre+.3,t)*5;for(const c of coups)tr+=Math.max(0,choc(c,t,40,9))*4;g.translate((h(Math.floor(t*40))-.5)*tr,(h(Math.floor(t*40)+9)-.5)*tr);
  g.drawImage(o.fond,0,0,L,H);
  /* la balise qui bipe, le voyant d'alarme */
  const bip=Math.max(bosse(.2,.5,t),bosse(.8,1.1,t))>.25?1:0,al=t>14.8&&t<16.45?(Math.sin((t-14.8)*TAU*3.2)>0?1:.15):0;
  g.save();g.globalCompositeOperation='lighter';
  halo(g,R.balise[0],R.balise[1],26,'rgba(190,255,220,1)',.25+.75*bip);if(bip)halo(g,R.balise[0],R.balise[1],170,'rgba(150,255,200,.9)',.75);
  if(al){halo(g,R.alarme[0],R.alarme[1],30,'rgba(255,120,90,1)',al);halo(g,R.alarme[0],R.alarme[1],330,'rgba(255,40,30,.9)',.75*al)}
  /* le hublot : la lumière s'allume derrière, puis une tête apparaît et frappe */
  const hu=R.hublot,rh=Math.hypot(R.hublot_bord[0]-hu[0],R.hublot_bord[1]-hu[1])*.97,vient=S(22.45,22.8,t);
  g.restore();
  if(vient>0&&t<ouvre){let toc=0;for(const c of tocs)toc+=bosse(c-.06,c+.1,t);g.save();g.beginPath();g.arc(hu[0],hu[1],rh,0,TAU);g.clip();g.fillStyle='rgba(255,186,110,'+(.85*vient)+')';g.fillRect(hu[0]-rh,hu[1]-rh,2*rh,2*rh);
    const r=K.alien_hublot;g.drawImage(o.c.alien_hublot,r[0]+(hu[0]-(r[0]+r[2]/2))+3*Math.sin(t*3),hu[1]-r[3]*.2+(1-vient)*rh*2.2-toc*5,r[2],r[3]);
    const gl=g.createLinearGradient(hu[0]-rh,hu[1]-rh,hu[0]+rh,hu[1]+rh);gl.addColorStop(0,'rgba(255,255,255,.35)');gl.addColorStop(.35,'rgba(255,255,255,0)');g.fillStyle=gl;g.fillRect(hu[0]-rh,hu[1]-rh,2*rh,2*rh);g.restore();
    for(const c of tocs){const a=t-c;if(a>0&&a<.4){g.strokeStyle='rgba(255,240,200,'+(1-a/.4)+')';g.lineWidth=6*(1-a/.4)+2;g.beginPath();g.arc(hu[0],hu[1],rh+10+a*190,0,TAU);g.stroke()}}}
  /* la porte ouverte */
  if(t>=ouvre){const a=t-ouvre;g.globalAlpha=Math.min(1,a/.12);pose(g,o,'porte_ouverte');g.globalAlpha=1;
    if(a<1.3){g.save();g.globalCompositeOperation='lighter';halo(g,R.porte[0],R.porte[1],430,'rgba(255,200,120,.9)',.5*(1-a/1.3));
      for(let k=0;k<18;k++){const an=k/18*TAU+h(k),d=rh*2.6+a*(120+h(k+7)*160);halo(g,R.porte[0]+Math.cos(an)*d,R.porte[1]+Math.sin(an)*d,40+a*70,'rgba(235,240,255,.8)',.4*(1-a/1.3))}g.restore()}}
  /* la soucoupe passe en trombe, entre la station et eux */
  const ps=lin(19.05,20.15,t);if(ps>0&&ps<1){const x=2350-3150*ps,y=560-150*Math.sin(ps*Math.PI)+60*ps,sc=R.soucoupe;
    g.save();g.globalCompositeOperation='lighter';const gt=g.createLinearGradient(x,0,x+900,0);gt.addColorStop(0,'rgba(140,240,255,.55)');gt.addColorStop(1,'rgba(140,240,255,0)');g.fillStyle=gt;g.beginPath();g.moveTo(x,y-34);g.lineTo(x+900,y-70);g.lineTo(x+900,y-50);g.lineTo(x,y+34);g.fill();g.restore();
    for(let k=3;k>=0;k--)pose(g,o,'soucoupe',{px:sc[0],py:sc[1],dx:x-sc[0]+k*46,dy:y-sc[1]-k*4,rot:-.12,sx:1.25,sy:1.25,a:k?.16:1})}
  /* --- les deux astronautes --- */
  const s=lin(11.35,18.3,t),tourne=s<=0||s>=1?0:TAU*2*(1-Math.pow(1-s,1.7)),retour=S(16.9,18.3,t),loin=S(11.35,13.2,t)*(1-retour);
  /* la clé : trois coups sur la vanne */
  const e=R.M_epauleD,aC=Math.atan2(R.vanne[1]-e[1],R.vanne[0]-e[0])-Math.atan2(R.M_cle[1]-e[1],R.M_cle[0]-e[0]);let frappe=0;for(const c of coups)frappe+=t<c?S(c-.3,c-.16,t)*-.45+S(c-.16,c,t)*1.45:Math.max(0,1-(t-c)/.14);
  const regarde=bosse(19.1,20.5,t);
  const qM={dx:-250*loin+40*Math.sin(s*TAU*1.5)*loin+12*regarde,dy:-95*loin+9*Math.sin(t*.9+2)-6*vM*Math.abs(Math.sin(t*9)),rot:tourne+.03*Math.sin(t*.7+1)-.1*regarde,v:vM,
    bg:.3*vM*Math.sin(t*7)+.9*S(4.5,4.8,t)*(1-S(6.5,6.9,t))+1.1*loin+2.1*S(26.2,26.7,t),
    bd:aC*clamp(frappe,-.5,1)-.25*vM*Math.sin(t*7+1)*(t>20.4&&t<22.8?0:1)-.5*S(4.5,4.8,t)*(1-S(6.5,6.9,t))-1.0*loin-1.25*S(20.4,20.75,t)*(1-S(22.5,22.9,t))+.12*S(20.6,22.4,t)*Math.sin(t*11)*(1-S(22.5,22.9,t))};
  const tire=bosse(16.7,18.3,t),versPorte=S(22.6,23,t);
  const qC={dx:-26*tire+10*Math.sin(t*.5),dy:8*Math.sin(t*.8)-6*vC*Math.abs(Math.sin(t*9))+10*regarde,rot:.025*Math.sin(t*.6)+.08*tire+.1*regarde+.05*versPorte+.1*bosse(8.8,11,t)*Math.sin(t*6),v:vC,
    bg:.25*vC*Math.sin(t*7)+.7*S(8.8,9.1,t)*(1-S(10.8,11.1,t))-1.3*S(14.9,15.3,t)*(1-S(16.5,16.8,t))+.5*tire-.9*S(25.6,26,t),
    bd:.14*bosse(1.6,4.2,t)*Math.sin(t*13)-.9*S(8.8,9.1,t)*(1-S(10.8,11.1,t))+.25*vC*Math.sin(t*7+2)*(t>8?1:0)-.8*S(14.9,15.3,t)*(1-S(16.5,16.8,t))-.5*tire+.35*versPorte*(1-S(25.4,25.9,t))+.7*S(25.6,26,t)};
  /* le filin qui les relie */
  {const a=deplace(R,'C',qC,[R.C_poitrine[0]+52,R.C_poitrine[1]+96]),b=deplace(R,'M',qM,[R.M_poitrine[0]-52,R.M_poitrine[1]+96]),d=Math.hypot(b[0]-a[0],b[1]-a[1]),repos=Math.hypot(R.M_poitrine[0]-R.C_poitrine[0]-104,R.M_poitrine[1]-R.C_poitrine[1]),mou=Math.max(18,(repos*1.12-d)*1.1+150*(1-tire))*(1-.8*tire);
    g.lineCap='round';for(const[lw,c]of[[9,'rgba(20,22,28,.55)'],[5,'#d9d6cc']]){g.strokeStyle=c;g.lineWidth=lw;g.beginPath();g.moveTo(a[0],a[1]);g.bezierCurveTo(a[0]+d*.25,a[1]+mou+20*Math.sin(t*1.3),b[0]-d*.25,b[1]+mou+20*Math.sin(t*1.1+2),b[0],b[1]);g.stroke()}}
  astronaute(g,o,'C',t,qC);
  /* la fuite : un jet blanc qui part de la vanne */
  const fuite=S(11.2,11.4,t)*(1-S(14.6,16.2,t));if(fuite>0){g.save();g.globalCompositeOperation='lighter';const dir=2.55;for(let k=0;k<46;k++){const a=((t*1.7+h(k))%1),d=a*(380+h(k+50)*260),ec=(h(k+90)-.5)*a*230;
      halo(g,R.vanne[0]+Math.cos(dir)*d-Math.sin(dir)*ec,R.vanne[1]+Math.sin(dir)*d+Math.cos(dir)*ec,16+a*95,'rgba(225,238,255,.9)',.42*(1-a)*fuite)}g.restore()}
  astronaute(g,o,'M',t,qM);
  /* les étincelles des coups de clé */
  for(const c of coups){const a=t-c;if(a>=0&&a<.32){g.save();g.globalCompositeOperation='lighter';halo(g,R.vanne[0],R.vanne[1],90,'rgba(255,230,150,1)',1-a/.32);g.strokeStyle='#ffe9a0';g.lineCap='round';g.lineWidth=4;g.globalAlpha=1-a/.32;g.beginPath();
      for(let k=0;k<12;k++){const an=k/12*TAU+h(k+c),d0=14+a*260*(.5+h(k+3)),d1=d0+18+h(k)*26;g.moveTo(R.vanne[0]+Math.cos(an)*d0,R.vanne[1]+Math.sin(an)*d0);g.lineTo(R.vanne[0]+Math.cos(an)*d1,R.vanne[1]+Math.sin(an)*d1)}g.stroke();g.restore()}}
  /* l'alarme rougit toute l'image */
  if(al>.5){g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(255,30,20,.09)';g.fillRect(-40,-40,L+80,H+80);g.restore()}};

/* ================= Pause café à l'usine ================= */
/* un éclair en zigzag, retiré au sort à chaque graine */
function zigzag(g,x0,y0,x1,y1,n,ec,graine){g.beginPath();g.moveTo(x0,y0);for(let k=1;k<n;k++){const f=k/n;g.lineTo(x0+(x1-x0)*f+(h(graine+k)-.5)*ec,y0+(y1-y0)*f+(h(graine+k+40)-.5)*ec)}g.lineTo(x1,y1);g.stroke()}
function etoile(g,x,y,r,rot=0){g.beginPath();for(let k=0;k<10;k++){const a=rot+k*TAU/10,d=k%2?r*.42:r;g.lineTo(x+Math.sin(a)*d,y-Math.cos(a)*d)}g.closePath();g.fill()}
SCENES.usine=(g,o,t,P)=>{const R=o.M.reperes,vA=P.v('A'),vB=P.v('B');
  const clong=14.9,boing=19,visse=24.3,jus=t>11.2&&t<12.55,i20=Math.floor(t*20);
  const tr=Math.max(0,choc(clong,t,40,7))*11+(jus?2.5:0);g.translate((h(Math.floor(t*40))-.5)*tr,(h(Math.floor(t*40)+9)-.5)*tr);
  g.drawImage(o.fond,0,0,L,H);
  /* la sirène : le gyrophare tourne */
  const sir=Math.max(S(.3,.45,t)*(1-S(1.5,1.75,t)),S(22.9,23.05,t)*(1-S(24.0,24.25,t))),ph=.5+.5*Math.sin(t*TAU*2.4);
  if(sir>0){g.save();g.globalCompositeOperation='lighter';halo(g,R.gyro[0],R.gyro[1],50,'rgba(255,180,150,1)',sir);halo(g,R.gyro[0]+Math.cos(t*TAU*2.4)*70,R.gyro[1],460,'rgba(255,50,30,.9)',sir*(.25+.55*ph));g.restore()}
  const joie=bosse(.35,1.5,t),sir2=S(22.95,23.2,t)*(1-S(24,24.3,t)),saut=S(boing,boing+.12,t)*(1-S(boing+.9,boing+1.6,t));

  /* --- Zip, le petit blanc --- */
  const u=t-boing,ecrase=t>=clong&&t<boing?S(clong,clong+.06,t):0,rev=S(visse,visse+1.15,t),groggy=t>12.55&&t<clong;
  let hy=0,hr=.05*Math.sin(t*1.3)+.07*vB*Math.sin(t*6),hsx=1,hsy=1;
  if(ecrase){hy=46*ecrase+4*choc(clong,t,30,6);hsy=1-.27*ecrase;hsx=1+.1*ecrase;hr=.04*Math.sin(t*5)}
  else if(t>=boing){const haut=(1-Math.exp(-u*9))*72+88*Math.sin(u*13)*Math.exp(-u*1.5);hy=-haut*(1-rev);hr+=.26*Math.sin(u*9.5)*Math.exp(-u*1.1)*(1-rev);hsx=Math.cos(rev*TAU*3)}
  if(groggy)hr+=.12*Math.sin(t*4.2);
  const recule=S(14.1,14.7,t)*(1-S(15.4,16.1,t));
  const qB={dx:(jus?(h(i20*2)-.5)*16:0)+(groggy?(h(i20)-.5)*4:0)+22*recule,dy:4*Math.sin(t*2.3)-36*(bosse(.42,.78,t)+bosse(.82,1.18,t))-7*vB*Math.abs(Math.sin(t*9)),rot:.025*Math.sin(t*1.1)+.06*recule+(groggy?.05*Math.sin(t*4.2):0)};
  const bgB=.45*vB*Math.sin(t*7)+2.1*joie+(jus?1.3+(h(i20)-.5)*.6:0)+2.2*saut+1.7*sir2-.25*ecrase,
        bdB=-.45*vB*Math.sin(t*7+1.3)-2.1*joie-(jus?1.3+(h(i20+5)-.5)*.6:0)-2.2*saut-(1.9+.3*Math.sin(t*14))*S(4.5,4.8,t)*(1-S(5.7,6.1,t))+.25*ecrase;
  const mB=jus?'x':groggy?'tournis':ecrase?'plat':t>=boing&&t<boing+1.5?'rond':'n';
  groupe(g,R.B_bas,qB.rot,qB.dx,qB.dy,()=>{
    pose(g,o,'B_corps');
    /* le cœur : il bat quand il parle, rouge quand ça disjoncte */
    g.save();g.globalCompositeOperation='lighter';halo(g,R.B_coeur[0],R.B_coeur[1],15,jus?'rgba(255,90,70,1)':'rgba(120,240,255,1)',jus?(h(i20)>.4?1:.2):.35+.65*vB);halo(g,R.B_coeur[0],R.B_coeur[1],60,jus?'rgba(255,60,40,.9)':'rgba(90,230,255,.9)',jus?.5:.4*vB);g.restore();
    pose(g,o,'B_brasG',{px:R.B_epauleG[0],py:R.B_epauleG[1],rot:bgB});pose(g,o,'B_brasD',{px:R.B_epauleD[0],py:R.B_epauleD[1],rot:bdB});
    /* le ressort du cou, quand la tête a sauté */
    if(t>=boing&&hy<-4){const c=R.B_cou,n=9;g.lineCap='round';g.lineJoin='round';for(const[lw,col]of[[9,'#2c3036'],[5,'#c9ced4']]){g.strokeStyle=col;g.lineWidth=lw;g.beginPath();g.moveTo(c[0],c[1]+8);for(let k=1;k<n;k++)g.lineTo(c[0]+(k%2?-1:1)*20+hr*-60*k/n,c[1]+8+(hy-4)*k/n);g.lineTo(c[0]+hr*-60,c[1]+hy+4);g.stroke()}}
    groupe(g,R.B_cou,hr,0,hy,()=>{pose(g,o,'B_tete');
      const eG=R.B_oeilG,eD=R.B_oeilD,b=R.B_bouche,coul=jus?'#ffd0c0':'#8df6ff';g.save();g.shadowColor=jus?'#ff6040':'#35e0ff';g.shadowBlur=16;g.fillStyle=g.strokeStyle=coul;g.lineCap='round';g.lineWidth=6;
      const cligne=(t%3.7)<.12;
      for(const[e,s]of[[eG,-1],[eD,1]]){g.beginPath();
        if(mB==='x'){if(h(i20+3)>.25){g.moveTo(e[0]-12,e[1]-12);g.lineTo(e[0]+12,e[1]+12);g.moveTo(e[0]+12,e[1]-12);g.lineTo(e[0]-12,e[1]+12);g.stroke()}}
        else if(mB==='tournis'){const r=9+6*Math.sin(t*9+(s>0?1.6:0));g.arc(e[0],e[1],r,t*8*s,t*8*s+4.6);g.stroke()}
        else if(mB==='plat'){g.moveTo(e[0]-14,e[1]+2*s);g.lineTo(e[0]+14,e[1]-2*s);g.stroke()}
        else if(mB==='rond'){g.arc(e[0],e[1],14,0,TAU);g.stroke()}
        else if(vB>.5){g.arc(e[0],e[1]+8,13,Math.PI*1.12,Math.PI*1.88);g.stroke()}
        else{g.ellipse(e[0]+3*sir2*-1+2*recule*-1,e[1],9.5,cligne?2:15-4*vB,0,0,TAU);g.fill()}}
      /* la bouche : un trait de lumière qui s'ouvre avec la voix */
      g.lineWidth=4.5;g.beginPath();if(mB==='plat'||mB==='tournis'){g.moveTo(b[0]-16,b[1]);for(let k=1;k<=4;k++)g.lineTo(b[0]-16+k*8,b[1]+(k%2?-4:4));g.stroke()}
      else if(mB==='rond'){g.arc(b[0],b[1]+2,7,0,TAU);g.stroke()}
      else if(vB>.05){g.ellipse(b[0],b[1],15,1.5+10*vB,0,0,TAU);g.fill()}
      else if(!jus){g.arc(b[0],b[1]-8,15,Math.PI*.2,Math.PI*.8);g.stroke()}
      g.restore();
      g.save();g.globalCompositeOperation='lighter';halo(g,R.B_antenne[0],R.B_antenne[1],26,jus?'rgba(255,120,90,1)':'rgba(120,240,255,1)',jus?1:.3+.7*vB);g.restore()},hsx,hsy)});
  /* après le court-circuit, ça fume */
  if(groggy||(t>=12.2&&t<=12.55))for(let k=0;k<6;k++){const a=((t*.55+k/6)%1);halo(g,R.B_antenne[0]+qB.dx+Math.sin(a*6+k)*14,R.B_antenne[1]-a*150,14+a*46,'rgba(70,70,78,.7)',.5*(1-a)*Math.min(1,a*5))}
  /* les étoiles qui tournent au-dessus de la tête écrasée */
  if(t>clong+.12&&t<boing){const cx=R.B_haut[0]+qB.dx,cy=R.B_haut[1]+hy+8,f=Math.min(1,(t-clong-.12)*4)*(1-S(boing-.3,boing,t));for(let k=0;k<4;k++){const a=t*4.6+k*TAU/4,z=Math.sin(a);g.globalAlpha=f*(z<0?.55:1);g.fillStyle=k%2?'#ffe27a':'#fff6cf';etoile(g,cx+Math.cos(a)*82,cy+z*20,z<0?10:15,t*3+k)}g.globalAlpha=1}

  /* --- Boulon, le gros jaune --- */
  const bois=S(6.9,7.35,t)*(1-S(8.25,8.7,t)),eD=R.A_epauleD,aBois=Math.atan2(R.A_bouche[1]-eD[1],R.A_bouche[0]-eD[0])-Math.atan2(R.A_tasse[1]-eD[1],R.A_tasse[0]-eD[0]);
  const roule=S(13.7,14.6,t),peur=S(boing,boing+.15,t)*(1-S(boing+.9,boing+1.5,t)),vis=S(24.0,24.3,t)*(1-S(25.4,25.7,t));
  const qA={dx:395*roule-105*S(15.4,16.1,t)*(1-S(23.5,24.1,t))-45*peur,dy:(t>13.7&&t<14.6?1.6*Math.sin(t*55):0)-3*vA*Math.abs(Math.sin(t*9)),rot:.012*Math.sin(t*.8)+.1*bosse(14.55,15.35,t)-.07*peur+.03*vis};
  const bdA=(aBois+.06*Math.sin(t*20))*bois-1.15*joie-2.3*S(14.4,14.78,t)*(1-S(14.8,14.9,t))-1.2*S(14.8,14.9,t)*(1-S(15.35,15.9,t))-.7*peur-(1.3+.05*Math.sin(t*46))*vis+.1*vA*Math.sin(t*8)*(1-bois),
        bgA=.3*vA*Math.sin(t*7)+2.2*joie+.9*peur+.5*bosse(16.6,18.6,t)*Math.abs(Math.sin(t*5));
  const hrA=.03*Math.sin(t*.9)+.06*vA*Math.sin(t*5.5)-.28*bois+.12*bosse(14.8,15.4,t)-.14*peur-.1*sir2*(1-vis)-.08*joie;
  /* la poussière des chenilles */
  if(t>13.7&&t<14.9)for(let k=0;k<6;k++){const a=((t*2.2+k/6)%1);halo(g,R.A_bas[0]+qA.dx-190-a*90,R.A_bas[1]+6-a*40,18+a*46,'rgba(150,140,125,.6)',.3*(1-a)*bosse(13.7,14.9,t))}
  groupe(g,R.A_bas,qA.rot,qA.dx,qA.dy,()=>{
    pose(g,o,'A_corps');
    groupe(g,R.A_cou,hrA,0,-2*vA,()=>{pose(g,o,'A_tete');
      /* les yeux : deux lampes ambrées, une paupière, une pupille */
      const lid=Math.max((t%4.3)<.13?1:0,.62*bois,.3*bosse(16.6,18.8,t)),gx=(roule?4:2)-7*sir2*(1-vis)-5*joie,gy=-5*sir2*(1-vis)-4*joie+3*bois-3*peur,ry=19;
      for(const e of[R.A_oeilG,R.A_oeilD]){g.save();g.beginPath();g.arc(e[0],e[1],ry,0,TAU);g.clip();const d=g.createRadialGradient(e[0],e[1],2,e[0],e[1],ry);d.addColorStop(0,'#fff1c2');d.addColorStop(.55,'#ffb53a');d.addColorStop(1,'#a85a08');g.fillStyle=d;g.fillRect(e[0]-ry,e[1]-ry,2*ry,2*ry);
        g.fillStyle='#1a1206';g.beginPath();g.arc(e[0]+gx,e[1]+gy,peur>.3?4.5:7,0,TAU);g.fill();g.fillStyle='#3a4046';g.fillRect(e[0]-ry,e[1]-ry,2*ry,2*ry*lid);g.restore();
        g.save();g.globalCompositeOperation='lighter';halo(g,e[0],e[1],48,'rgba(255,170,60,.9)',.35*(1-lid));g.restore()}
      /* la bouche : des barres qui dansent avec la voix */
      const b=R.A_bouche,lb=(R.A_boucheD[0]-b[0])*.92,n=9,pas=2*lb/n;
      for(let k=0;k<n;k++){const hb=vA>.03?4+vA*24*(.35+.65*h(k*7+Math.floor(t*14))):3;g.fillStyle=vA>.03?(hb>20?'#ffd45a':'#7dffa0'):'#2f5a3c';g.fillRect(b[0]-lb+k*pas+1.5,b[1]-hb/2,pas-3,hb)}
      if(vA>.03){g.save();g.globalCompositeOperation='lighter';halo(g,b[0],b[1],70,'rgba(120,255,160,.9)',.3*vA);g.restore()}});
    pose(g,o,'A_brasG',{px:R.A_epauleG[0],py:R.A_epauleG[1],rot:bgA});pose(g,o,'A_brasD',{px:eD[0],py:eD[1],rot:bdA})});
  /* CLONG : l'impact, et l'huile qui gicle de la tasse */
  {const a=t-clong;if(a>=0&&a<.9){const x=R.B_haut[0]+qB.dx+14,y=R.B_haut[1]+6;
      if(a<.34){g.save();g.globalCompositeOperation='lighter';halo(g,x,y,120,'rgba(255,235,170,1)',1-a/.34);g.strokeStyle='#ffe9a0';g.lineCap='round';g.lineWidth=6;g.globalAlpha=1-a/.34;g.beginPath();for(let k=0;k<12;k++){const an=k/12*TAU+h(k),d0=30+a*330*(.5+h(k+3)),d1=d0+26+h(k)*34;g.moveTo(x+Math.cos(an)*d0,y+Math.sin(an)*d0);g.lineTo(x+Math.cos(an)*d1,y+Math.sin(an)*d1)}g.stroke();g.restore()}
      g.fillStyle='#1c1206';for(let k=0;k<12;k++){const vx=(h(k+60)-.5)*520,vy=-260-h(k+70)*320;g.globalAlpha=Math.min(1,(1-a/.9)*2);g.beginPath();g.arc(x+vx*a,y-20+vy*a+900*a*a,3+h(k)*5,0,TAU);g.fill()}g.globalAlpha=1}}
  /* BOING : des traits qui jaillissent du cou */
  if(u>=0&&u<.3){g.strokeStyle='rgba(255,255,255,'+(1-u/.3)+')';g.lineWidth=5;g.lineCap='round';g.beginPath();for(let k=0;k<7;k++){const an=-Math.PI*(.15+.7*k/6),d0=70+u*260,d1=d0+34;g.moveTo(R.B_cou[0]+Math.cos(an)*d0,R.B_cou[1]-30+Math.sin(an)*d0);g.lineTo(R.B_cou[0]+Math.cos(an)*d1,R.B_cou[1]-30+Math.sin(an)*d1)}g.stroke()}
  /* la visseuse : des arcs de vitesse autour de la tête qui tourne */
  if(rev>0&&rev<1){g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=4;g.lineCap='round';for(let k=0;k<3;k++){const y=R.B_cou[1]+hy-90+k*46-qB.dy*-1,a0=(t*14+k*2)%TAU;g.beginPath();g.ellipse(R.B_cou[0]+qB.dx,y,150+k*8,26,0,a0,a0+1.1);g.stroke();g.beginPath();g.ellipse(R.B_cou[0]+qB.dx,y,150+k*8,26,0,a0+Math.PI,a0+Math.PI+1.1);g.stroke()}}
  /* le court-circuit : la lampe saute, des éclairs courent sur Zip */
  if(jus){const cx=R.B_coeur[0]+qB.dx,cy=R.B_coeur[1]-40;g.fillStyle='rgba(4,6,16,'+(h(i20)>.45?.5:.12)+')';g.fillRect(-40,-40,L+80,H+80);
    g.save();g.globalCompositeOperation='lighter';halo(g,cx,cy,420,'rgba(150,210,255,.9)',.3+.4*h(i20+1));g.lineCap='round';g.lineJoin='round';
    for(let k=0;k<6;k++){const an=h(i20*3+k)*TAU,x0=cx+Math.cos(an)*70,y0=cy+Math.sin(an)*130,x1=cx+Math.cos(an)*(190+h(i20+k)*90),y1=cy+Math.sin(an)*(250+h(i20+k+9)*70);g.strokeStyle='rgba(120,190,255,.55)';g.lineWidth=11;zigzag(g,x0,y0,x1,y1,6,46,i20*7+k*13);g.strokeStyle='#f2fbff';g.lineWidth=3.5;zigzag(g,x0,y0,x1,y1,6,46,i20*7+k*13)}g.restore()}
  /* la sirène rougit tout l'atelier */
  if(sir>0){g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(255,30,20,'+(.1*sir*ph)+')';g.fillRect(-40,-40,L+80,H+80);g.restore()}};

/* ================= Panique dans le bocal ================= */
/* une bulle : un cerclé clair et son reflet */
function bulle(g,x,y,r,a=1){if(a<=0||r<=0)return;g.globalAlpha=a;g.strokeStyle='rgba(235,250,255,.85)';g.lineWidth=Math.max(1.2,r*.16);g.beginPath();g.arc(x,y,r,0,TAU);g.stroke();g.fillStyle='rgba(255,255,255,.16)';g.fill();g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(x-r*.35,y-r*.35,r*.22,0,TAU);g.fill();g.globalAlpha=1}
/* les bulles de la parole : elles sortent de la bouche tant que la voix porte (on relit le passé proche) */
function bullesVoix(g,x,y,sens,t,niveau,haut){for(let k=0;k<12;k++){const age=k*.125+((t*8)%1)*.125,t0=t-age,v=niveau(t0);if(v<.22)continue;const i=Math.floor(t0*8),yy=y-age*150-8;if(yy<haut+10)continue;
    bulle(g,x+sens*(14+age*26)+Math.sin(age*7+i)*10+(h(i)-.5)*12,yy,4+h(i+5)*7+age*3,.9*Math.min(1,v*1.6))}}
/* un poisson : la queue qui bat, le corps, la nageoire, l'œil et la bouche dessinés par-dessus.
   q = {dx,dy,rot, v: voix, bat: vitesse de la queue, nage: angle de la nageoire, peur: 0 à 1, rx,ry: regard, ferme: paupière} */
function poisson(g,o,n,sens,t,q,peau){const R=o.M.reperes,c=R[n+'_centre'],v=q.v||0;
  groupe(g,c,q.rot||0,q.dx||0,q.dy||0,()=>{const pq=R[n+'_queue'],ph=t*(q.bat||5)+(n==='A'?0:2);
    pose(g,o,n+'_queue',{px:pq[0],py:pq[1],sx:.74+.26*Math.cos(ph),rot:.16*Math.sin(ph)});
    pose(g,o,n+'_corps');
    const pn=R[n+'_nageoire'];pose(g,o,n+'_nageoire',{px:pn[0],py:pn[1],rot:sens*(q.nage||0),sx:.85+.15*Math.cos(ph*1.3)});
    /* l'œil */
    const e=R[n+'_oeil'],r=Math.hypot(R[n+'_oeilBord'][0]-e[0],R[n+'_oeilBord'][1]-e[1])*.98,peur=q.peur||0,rx=(q.rx??sens*.5)*r*.3,ry=(q.ry||0)*r*.3;
    g.save();g.beginPath();g.arc(e[0],e[1],r,0,TAU);g.clip();
    const ri=r*(.66-.1*peur);g.fillStyle='#d99a1c';g.beginPath();g.arc(e[0]+rx,e[1]+ry,ri,0,TAU);g.fill();g.fillStyle='#0d0d10';g.beginPath();g.arc(e[0]+rx,e[1]+ry,ri*(.62-.3*peur),0,TAU);g.fill();
    g.fillStyle='rgba(255,255,255,.95)';g.beginPath();g.arc(e[0]+rx-ri*.3,e[1]+ry-ri*.32,ri*.2,0,TAU);g.fill();
    const f=Math.max(q.ferme||0,(t*.31+(n==='A'?0:.5))%1<.03?1:0);if(f>0){g.fillStyle=peau;g.fillRect(e[0]-r,e[1]-r,2*r,2*r*f)}g.restore();
    /* la bouche, au bout du museau */
    const b=R[n+'_bouche'];g.fillStyle='#3a0d08';g.beginPath();g.ellipse(b[0]-sens*5,b[1]+1,3+5*v,2.5+12*v,0,0,TAU);g.fill()})}
let OMBRE=null;
SCENES.bocal=(g,o,t,P)=>{const R=o.M.reperes,vA=P.v('A'),vB=P.v('B');
  const C=R.bocal,RB=R.bocalD[0]-C[0],yE=R.eau[1],lE=R.eauD[0]-C[0],yC=R.col[1],lC=R.colD[0]-C[0];
  const miaou=11,gratte=14.8,plouf=19,ouaf=22.8,fuite=24.2,casse=24.5;
  const tr=Math.max(0,choc(casse,t,38,5))*13+Math.max(0,choc(plouf,t,40,9))*5;g.translate((h(Math.floor(t*40))-.5)*tr,(h(Math.floor(t*40)+9)-.5)*tr);
  g.drawImage(o.fond,0,0,L,H);
  /* le contour du bocal, pour ce qui passe derrière lui */
  const contour=()=>{const a=Math.asin(clamp((C[1]-yC)/RB,-1,1));g.arc(C[0],C[1],RB,-a,Math.PI+a,false);g.closePath()};
  const dansEau=()=>{g.beginPath();g.arc(C[0],C[1],RB-9,0,TAU);g.clip();g.beginPath();g.rect(C[0]-RB,yE,2*RB,RB*2);g.clip()};

  /* --- le chat : une ombre aux yeux brillants, floue comme tout ce qui est derrière --- */
  const vient=S(miaou,miaou+.9,t),file=S(fuite,fuite+.55,t),la=vient>0&&file<1;
  const alerte=S(ouaf,ouaf+.12,t),debout=S(plouf-.5,plouf-.1,t)*(1-S(ouaf+.35,ouaf+.75,t));
  const cx=500-720*(1-vient)*(1-vient)+2300*file*file,cy=0,hx=cx+8*Math.sin(t*.7)+26*debout,hy=432-70*debout+5*Math.sin(t*1.1)-22*alerte;
  /* la patte : d'abord sur la vitre, puis dans l'eau */
  const g1=bosse(gratte,gratte+.62,t),g2=bosse(gratte+.72,gratte+1.4,t),grif=Math.max(g1,g2),gp=t<gratte+.67?lin(gratte+.05,gratte+.6,t):lin(gratte+.77,gratte+1.35,t);
  const plonge=S(plouf-.12,plouf+.05,t)*(1-S(ouaf+.3,ouaf+.6,t)),pat=[C[0]-170+70*Math.sin((t-plouf)*2.1)*plonge,yE-250+(250+175+26*Math.sin((t-plouf)*3.3))*plonge];
  if(la){if(!OMBRE){OMBRE=document.createElement('canvas');OMBRE.width=480;OMBRE.height=270}
    const k=OMBRE.getContext('2d');k.setTransform(1,0,0,1,0,0);k.clearRect(0,0,480,270);k.setTransform(.25,0,0,.25,0,0);
    const d=k.createLinearGradient(0,250,0,950);d.addColorStop(0,'#1c2236');d.addColorStop(.5,'#0d0f18');d.addColorStop(1,'#06070b');k.fillStyle=k.strokeStyle=d;k.lineCap='round';k.lineJoin='round';
    const etire=1+1.6*file*(1-file)*4*.5;
    /* la queue, le corps assis, la tête, les oreilles (elles se couchent quand le chien aboie) */
    k.lineWidth=46;k.beginPath();k.moveTo(cx-110,890);k.bezierCurveTo(cx-300,900,cx-360,800,cx-330+30*Math.sin(t*2.2),700+50*Math.sin(t*1.6+1));k.stroke();
    k.beginPath();k.ellipse(cx,760-40*debout,175*etire,250+40*debout,0,0,TAU);k.fill();
    k.beginPath();k.ellipse(hx,hy,138,112,0,0,TAU);k.fill();
    for(const s of[-1,1]){const co=alerte*(1-file);k.beginPath();k.moveTo(hx+s*128,hy-30);k.lineTo(hx+s*(104+56*co),hy-178+92*co);k.lineTo(hx+s*22,hy-96);k.closePath();k.fill();k.beginPath();k.moveTo(hx+s*120,hy+10);k.lineTo(hx+s*178,hy+46);k.lineTo(hx+s*104,hy+70);k.closePath();k.fill()}
    /* le bras qui gratte la vitre */
    if(grif>0){const px=C[0]-RB+34+10*gp,py=C[1]-150+250*gp;k.lineWidth=64;k.beginPath();k.moveTo(cx+60,640);k.quadraticCurveTo(cx+130,py+60,px-30,py);k.stroke();k.beginPath();k.arc(px-24,py-6,44,0,TAU);k.fill()}
    /* le bras qui passe par-dessus le col */
    if(plonge>0){k.lineWidth=70;k.beginPath();k.moveTo(cx+90,560);k.quadraticCurveTo(C[0]-lC*.9,yC-170,C[0]-lC+70,yC-10);k.stroke()}
    /* hors du bocal : tel quel ; derrière le verre : pâli et grossi */
    g.save();g.beginPath();g.rect(-40,-40,L+80,H+80);contour();g.clip('evenodd');g.drawImage(OMBRE,0,0,L,H);g.restore();
    g.save();g.beginPath();contour();g.clip();g.globalAlpha=.5;g.translate(C[0],C[1]);g.scale(1.12,1.12);g.translate(-C[0],-C[1]);g.drawImage(OMBRE,0,0,L,H);g.restore();
    /* les yeux et les moustaches */
    if(file<.05){const ouvre=Math.min(1,vient*1.6)*((t*.23)%1<.035?.1:1),grand=alerte;
      for(const s of[-1,1]){const ex=hx+s*52,ey=hy-10;g.save();g.globalCompositeOperation='lighter';halo(g,ex,ey,80,'rgba(190,255,90,.8)',.5*ouvre);g.restore();
        const d2=g.createRadialGradient(ex,ey,2,ex,ey,34);d2.addColorStop(0,'#f6ffa0');d2.addColorStop(1,'#8fc414');g.fillStyle=d2;g.beginPath();g.ellipse(ex,ey,32,(17+9*grand)*ouvre,s*-.12*(1-grand),0,TAU);g.fill();
        g.fillStyle='#050608';g.beginPath();g.ellipse(ex+7*(1-grand)+3*plonge,ey+3*(1-grand),4.5+12*grand+5*plonge,(16+7*grand)*ouvre,0,0,TAU);g.fill();
        g.strokeStyle='rgba(215,220,235,.45)';g.lineWidth=2.2;g.lineCap='round';g.beginPath();for(let w=0;w<3;w++){g.moveTo(hx+s*70,hy+44+w*7);g.lineTo(hx+s*(190+8*w),hy+26+w*22+4*Math.sin(t*3+w))}g.stroke()}}}

  /* --- la lampe : elle tombe quand le chat détale --- */
  const tombe=t<casse?0:Math.min(1,(t-casse)/.42),chute=tombe*tombe,eteinte=S(casse+.3,casse+.5,t);
  pose(g,o,'lampe',{px:R.lampe_pied[0]+60,py:R.lampe_pied[1],rot:1.52*chute+.08*Math.max(0,choc(casse+.42,t,22,6)),dx:40*chute});
  if(eteinte<1){g.save();g.globalCompositeOperation='lighter';halo(g,R.lampe_abat[0]+40*chute+300*chute,R.lampe_abat[1]+420*chute,330,'rgba(255,200,120,.9)',.3*(1-eteinte)*(t>casse?(h(Math.floor(t*30))>.4?1:.3):1));g.restore()}

  /* --- dans l'eau --- */
  /* les paillettes du repas : trois poignées qui tombent, flottent, puis descendent */
  for(let j=0;j<3;j++){const t0=7.05+j*.45;if(t<t0-.3||t>9.6)continue;for(let k=0;k<6;k++){const x0=C[0]-170+j*150+(h(j*9+k)-.5)*150,a=t-t0-h(k+j)*.12,c=['#c9742a','#d9b23a','#8a5a2a','#c94a2a'][k%4];let y;
      if(a<0)y=yE-260-(-a)*700;else y=yE+6+Math.max(0,a-.5)*(34+h(k+j*5)*30);if(y<230)continue;const mange=S(8.2+h(k+j*3)*.5,8.5+h(k+j*3)*.5,t);if(mange>=1)continue;
      g.save();g.globalAlpha=1-mange;g.translate(x0+Math.sin(a*3+k)*12*(a>.5?1:0),y);g.rotate(a*4+k);g.fillStyle=c;g.fillRect(-7,-2.5,14,5);g.restore();
      if(a>=0&&a<.5){g.strokeStyle='rgba(255,255,255,'+(.7*(1-a/.5))+')';g.lineWidth=2.5;g.beginPath();g.ellipse(x0,yE+3,10+a*90,3+a*12,0,0,TAU);g.stroke()}}}
  /* les poissons */
  const repas=S(7.15,7.6,t)*(1-S(8.35,8.8,t)),effroi=S(miaou+.15,miaou+.45,t)*(1-S(fuite+.9,fuite+1.6,t)),sursaut=Math.max(0,choc(miaou+.15,t,26,5))+Math.max(0,choc(gratte,t,26,5))*.6+Math.max(0,choc(ouaf,t,26,5))*.7;
  const fond=S(plouf-.05,plouf+.25,t)*(1-S(fuite+.7,fuite+1.5,t)),trem=effroi*(.35+.65*fond),miam=repas*Math.abs(Math.sin(t*11));
  const qA={dx:95*effroi+55*fond-18*sursaut+(h(Math.floor(t*22))-.5)*5*trem,dy:8*Math.sin(t*1.7)-175*repas+45*effroi+120*fond-6*vA*Math.abs(Math.sin(t*9)),rot:.04*Math.sin(t*1.3)-.38*repas+.1*effroi*(1-fond)-.16*fond+.05*vA*Math.sin(t*6),
    v:Math.max(vA,.5*miam),bat:4.5+9*effroi+6*repas+5*vA,nage:.25*Math.sin(t*3)+.9*vA*Math.sin(t*8)-.5*effroi,peur:effroi,rx:.5-1.6*effroi,ry:-.5*repas-.5*effroi*(1-fond)-.9*fond};
  const qB={dx:34*effroi-60*fond+16*sursaut+(h(Math.floor(t*22)+7)-.5)*7*trem,dy:7*Math.sin(t*1.5+2)-160*repas-20*effroi+135*fond-6*vB*Math.abs(Math.sin(t*9)),rot:.04*Math.sin(t*1.1+1)+.36*repas+.14*fond+.05*vB*Math.sin(t*6),
    v:Math.max(vB,.5*miam*(Math.sin(t*11+1)>0?1:.2)),bat:4+10*effroi+6*repas+5*vB,nage:.25*Math.sin(t*2.6+1)+.9*vB*Math.sin(t*8)-.15*effroi,peur:effroi,rx:-.5-.4*effroi,ry:-.5*repas-.3*effroi*(1-fond)-.9*fond};
  g.save();g.beginPath();g.arc(C[0],C[1],RB-9,0,TAU);g.clip();
  poisson(g,o,'A',1,t,qA,'#e8571a');poisson(g,o,'B',-1,t,qB,'#efe6da');
  /* la patte sous l'eau, qui cherche */
  if(plonge>0){g.save();dansEau();g.lineCap='round';g.strokeStyle='#0b0c12';g.fillStyle='#0b0c12';g.lineWidth=66;g.beginPath();g.moveTo(C[0]-lC+70,yC-10);g.quadraticCurveTo(C[0]-lC+90,yE+40,pat[0],pat[1]);g.stroke();
    for(let k=0;k<4;k++){const a=.5+k*.42+.2*Math.sin(t*5);g.beginPath();g.arc(pat[0]+Math.cos(a)*38,pat[1]+Math.sin(a)*34,17,0,TAU);g.fill();g.strokeStyle='#e9e4d6';g.lineWidth=4.5;g.beginPath();g.moveTo(pat[0]+Math.cos(a)*50,pat[1]+Math.sin(a)*46);g.lineTo(pat[0]+Math.cos(a+.25)*74,pat[1]+Math.sin(a+.25)*70);g.stroke();g.strokeStyle='#0b0c12'}g.restore()}
  /* les bulles : celles du château, celles de la parole, celles du plongeon */
  {const sx=C[0]-55,sy=C[1]+205;for(let k=0;k<5;k++){const a=((t*.33+k/5)%1),y=sy-a*(sy-yE-6);bulle(g,sx+Math.sin(a*9+k*2)*12+(k%2)*150,y,3+h(k)*4+a*3,.8*Math.min(1,a*8)*Math.min(1,(1-a)*10))}
    if(t>.3&&t<2.6)for(let k=0;k<16;k++){const a=(t-.3-h(k)*.9)/1.25;if(a<=0||a>=1)continue;bulle(g,sx+(h(k+20)-.5)*60+Math.sin(a*8+k)*16,sy-a*(sy-yE-6),6+h(k+3)*10,Math.min(1,(1-a)*8))}}
  bullesVoix(g,deplaceP(R.A_nez,R.A_centre,qA)[0],deplaceP(R.A_nez,R.A_centre,qA)[1],1,t,x=>P.passe('A',x),yE);bullesVoix(g,deplaceP(R.B_nez,R.B_centre,qB)[0],deplaceP(R.B_nez,R.B_centre,qB)[1],-1,t,x=>P.passe('B',x),yE);
  if(t>plouf&&t<plouf+1.6)for(let k=0;k<26;k++){const a=(t-plouf-h(k)*.25)/1.2;if(a<=0||a>=1)continue;bulle(g,pat[0]+(h(k+30)-.5)*240*(.3+a),yE+30+(1-a)*(170+h(k+8)*120),5+h(k+2)*11,Math.min(1,(1-a)*5))}
  g.restore();
  /* la teinte de l'eau par-dessus tout ce qui nage, et les reflets du verre */
  g.save();dansEau();g.fillStyle='rgba(70,170,170,.13)';g.fillRect(C[0]-RB,yE,2*RB,2*RB);const dg=g.createLinearGradient(0,yE,0,yE+50);dg.addColorStop(0,'rgba(230,255,255,.22)');dg.addColorStop(1,'rgba(230,255,255,0)');g.fillStyle=dg;g.fillRect(C[0]-RB,yE,2*RB,50);g.restore();
  g.save();g.globalCompositeOperation='lighter';g.lineCap='round';for(const[a0,a1,lw,al]of[[3.5,4.15,26,.2],[3.62,3.95,10,.35],[.42,.62,8,.07]]){g.strokeStyle='rgba(255,255,255,'+al+')';g.lineWidth=lw;g.beginPath();g.arc(C[0],C[1],RB-52,a0,a1);g.stroke()}g.restore();
  /* l'eau qui gicle au plongeon, la surface qui s'agite */
  if(t>plouf&&t<plouf+1.1){const a=t-plouf,x0=C[0]-170;g.fillStyle='rgba(225,245,250,.85)';for(let k=0;k<22;k++){const vx=(h(k+60)-.5)*620,vy=-380-h(k+70)*420,y=yE+vy*a+1100*a*a;if(y>yE+4)continue;g.beginPath();g.arc(x0+vx*a,y,3+h(k)*6,0,TAU);g.fill()}
    g.strokeStyle='rgba(255,255,255,'+(.7*(1-a/1.1))+')';g.lineWidth=4;for(let k=0;k<2;k++){g.beginPath();g.ellipse(x0,yE+3,60+a*(260+k*120),6+a*16,0,0,TAU);g.stroke()}}
  /* les griffes sur la vitre : trois traits qui restent un moment */
  for(const[t0,dx]of[[gratte+.05,0],[gratte+.77,46]]){if(t<t0)continue;const p=lin(t0,t0+.55,t),al=1-S(t0+1.6,t0+3,t);if(al<=0)continue;g.save();g.strokeStyle='rgba(245,250,255,'+(.8*al)+')';g.lineWidth=3.5;g.lineCap='round';
    for(let k=0;k<3;k++){g.beginPath();const x=C[0]-RB+70+dx+k*17,y=C[1]-170;g.moveTo(x,y+k*6);g.quadraticCurveTo(x-34,y+120*p,x-18+k*3,y+250*p);g.stroke()}g.restore()}
  /* la lampe éteinte : il ne reste que la lune */
  if(eteinte>0){g.fillStyle='rgba(5,9,30,'+(.46*eteinte)+')';g.fillRect(-40,-40,L+80,H+80)}
  if(t>=casse&&t<casse+.25){g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(255,230,180,'+(.35*(1-(t-casse)/.25))+')';g.fillRect(-40,-40,L+80,H+80);g.restore()}};
/* où se retrouve le point p quand son groupe (pivot c) est déplacé et tourné */
function deplaceP(p,c,q){const co=Math.cos(q.rot||0),si=Math.sin(q.rot||0),x=p[0]-c[0],y=p[1]-c[1];return[c[0]+(q.dx||0)+x*co-y*si,c[1]+(q.dy||0)+x*si+y*co]}

/* ================= Duel au soleil ================= */
/* un cactus : les bras d'abord (leur départ se cache dans le tronc), le tronc, le visage, le chapeau, la fleur.
   q = {dx,dy,rot,sy, bg,bd: bras, v: voix, rx,ry: regard, sourcil: angle, grand: yeux écarquillés, chapeau:{dx,dy,rot}, fleur: 0 à 1} */
function cactus(g,o,n,t,q){const R=o.M.reperes,bas=R[n+'_bas'],v=q.v||0;
  groupe(g,bas,q.rot||0,q.dx||0,q.dy||0,()=>{
    pose(g,o,n+'_brasG',{px:R[n+'_epauleG'][0],py:R[n+'_epauleG'][1],rot:q.bg||0});pose(g,o,n+'_brasD',{px:R[n+'_epauleD'][0],py:R[n+'_epauleD'][1],rot:q.bd||0});
    if(q.fleur>0){const f=R[n+'_fleur'],e=q.fleur,co=Math.cos(q[n==='A'?'bg':'bd']||0),si=Math.sin(q[n==='A'?'bg':'bd']||0),ep=R[n+(n==='A'?'_epauleG':'_epauleD')],x=ep[0]+(f[0]-ep[0])*co-(f[1]-ep[1])*si,y=ep[1]+(f[0]-ep[0])*si+(f[1]-ep[1])*co;
      pose(g,o,n+'_fleur',{px:f[0],py:f[1]+18,dx:x-f[0],dy:y-f[1],sx:e*1.7,sy:e*1.7,rot:.2*Math.sin(t*3+(n==='A'?0:2))*(e>.9?1:0)})}
    pose(g,o,n+'_corps');
    /* les yeux : la pupille, la paupière, le sourcil */
    const ry0=Math.abs(R[n+'_oeilBord'][1]-R[n+'_oeilD'][1]),cligne=((t*.27+(n==='A'?.1:.6))%1)<.03?1:(q.ferme||0);
    for(const[e,s]of[[R[n+'_oeilG'],-1],[R[n+'_oeilD'],1]]){const rp=q.grand?5:7.5;g.fillStyle='#0c0a08';g.beginPath();g.arc(e[0]+(q.rx||0)*7,e[1]+(q.ry||0)*8,rp,0,TAU);g.fill();g.fillStyle='rgba(255,255,255,.9)';g.beginPath();g.arc(e[0]+(q.rx||0)*7-2.5,e[1]+(q.ry||0)*8-3,2,0,TAU);g.fill();
      if(cligne>0){g.fillStyle=n==='A'?'#4f7a3c':'#476f46';g.beginPath();g.ellipse(e[0],e[1]-ry0*(1-cligne),16,ry0*1.05,0,0,TAU);g.fill()}
      g.strokeStyle=n==='A'?'#3a2414':'#141210';g.lineWidth=n==='A'?8:7;g.lineCap='round';const a=(q.sourcil||0)*s,yy=e[1]-ry0-9-(q.grand?9:0);g.beginPath();g.moveTo(e[0]-15,yy+15*Math.sin(a)*-1*-1);g.lineTo(e[0]+15,yy-15*Math.sin(a)*-1*-1);g.stroke()}
    /* la bouche : sous la moustache du shérif, derrière le foulard du bandit */
    const b=R[n+'_bouche'];if(n==='A'){g.fillStyle='#2a0f0a';g.beginPath();g.ellipse(b[0],b[1]+3,13+3*v,1.5+12*v,0,0,TAU);g.fill()}
    else if(v>.04){g.fillStyle='rgba(70,6,6,'+(.25+.3*v)+')';g.beginPath();g.ellipse(b[0],b[1]-6,15,3+11*v,0,0,TAU);g.fill()}
    const c=q.chapeau||{},pc=R[n+'_chapeau'];pose(g,o,n+'_chapeau',{px:pc[0],py:pc[1],dx:c.dx||0,dy:(c.dy||0)-3*v*Math.abs(Math.sin(t*9)),rot:c.rot||0})},1,q.sy||1)}
SCENES.desert=(g,o,t,P)=>{const R=o.M.reperes,K=o.M.calques,vA=P.v('A'),vB=P.v('B');
  const craa=7,sss=11.2,tchou=14.6,pan=19,dong=22.8,pop=24.2;
  const passe=lin(tchou,tchou+2.15,t),gronde=bosse(tchou-.1,tchou+2.3,t);
  const tr=gronde*3.5+Math.max(0,choc(pan,t,40,8))*9;g.translate((h(Math.floor(t*40))-.5)*tr,(h(Math.floor(t*40)+9)-.5)*tr);
  g.drawImage(o.fond,0,0,L,H);
  /* la cloche de la chapelle sonne midi */
  const son=S(dong-.1,dong+.1,t)*(1-S(dong+1.5,dong+2.2,t)),bal=.5*son*Math.sin((t-dong)*TAU*1.25);
  pose(g,o,'cloche',{px:R.cloche[0],py:R.cloche[1],rot:bal});
  if(son>0){for(const c of[dong+.08,dong+.88]){const a=t-c;if(a>0&&a<.7){g.strokeStyle='rgba(255,240,200,'+(.7*(1-a/.7))+')';g.lineWidth=5*(1-a/.7)+1.5;g.beginPath();g.arc(R.cloche[0],R.cloche[1]+46,40+a*230,0,TAU);g.stroke()}}}
  /* le train passe au loin, de droite à gauche, avec son panache */
  if(passe>0&&passe<1){const r=K.train,dx=(L-r[0]+60)-(L+r[2]+140)*passe,ch=[R.train_cheminee[0]+dx,R.train_cheminee[1]];
    for(let k=0;k<16;k++){const age=k*.11+((t*9)%1)*.11,x=ch[0]+age*520+Math.sin(age*5+k)*14,y=ch[1]-18-age*120-(1-Math.exp(-age*3))*40;halo(g,x,y,26+age*120,'rgba(235,228,220,.75)',.5*(1-age/1.9))}
    pose(g,o,'train',{dx,dy:1.5*Math.sin(t*38)})}
  pose(g,o,'saloon');pose(g,o,'arbre');
  /* le vautour : il se penche et crie, sursaute au coup de feu */
  {const cri=bosse(craa,craa+1.35,t),ha=Math.abs(Math.sin((t-craa)*TAU*1.5))*cri,peur=Math.max(0,choc(pan,t,16,2.6)),p=R.vautour;
    pose(g,o,'vautour',{px:p[0],py:p[1],rot:-.2*cri-.06*ha+.03*Math.sin(t*.9)+.14*peur,sy:1+.07*ha,dy:-46*Math.abs(peur)-4*ha});
    if(cri>.15){const b=R.vautour_bec;g.strokeStyle='rgba(255,246,220,'+(.85*cri)+')';g.lineWidth=5;g.lineCap='round';g.beginPath();for(let k=0;k<4;k++){const an=Math.PI+(k-1.5)*.32,d0=26+ha*16,d1=d0+26+k%2*12;g.moveTo(b[0]-34+Math.cos(an)*d0,b[1]+12+Math.sin(an)*d0);g.lineTo(b[0]-34+Math.cos(an)*d1,b[1]+12+Math.sin(an)*d1)}g.stroke()}
    if(t>pan&&t<pan+1.4){const a=t-pan;g.fillStyle='#231c18';for(let k=0;k<7;k++){g.save();g.globalAlpha=1-a/1.4;g.translate(p[0]-40+(h(k)-.5)*240*a,p[1]-150+(h(k+9)-.6)*130*a+170*a*a);g.rotate(a*5+k);g.beginPath();g.ellipse(0,0,13,4,0,0,TAU);g.fill();g.restore()}}}
  /* --- les deux cactus --- */
  const vent=bosse(.3,2.1,t),a=t-pan,vol=a>0&&a<1.05,regH=vol?1:0,fleurA=t<pop+.05?0:1+.4*choc(pop+.05,t,18,5),fleurB=t<pop+.38?0:1+.4*choc(pop+.38,t,18,5);
  const midi=S(dong,dong+.2,t)*(1-S(pop-.1,pop+.1,t)),fleuri=S(pop+.1,pop+.5,t)*(1-S(25.5,26,t)),regS=bosse(sss+.2,tchou-.3,t),regT=bosse(tchou+.1,tchou+2.2,t),regV=bosse(craa,craa+1.6,t);
  const qA={rot:-.035*vent+.012*Math.sin(t*.8)+.03*vA*Math.sin(t*5)-.05*Math.max(0,choc(pan,t,20,4)),sy:1-.018*vA*Math.abs(Math.sin(t*9)),v:vA,
    bg:.1*vA*Math.sin(t*7)-.1*vent+.16*Math.max(0,choc(pan,t,14,3))+.1*fleuri,bd:.16*vA*Math.sin(t*7+1)-.06*vent-.3*S(1.6,1.9,t)*(1-S(4,4.4,t)),
    rx:.8-1.3*regH*.5-.9*regV*.5-.6*regS*0+1.0*midi*.4-1.9*fleuri,ry:.9*regS-1.2*regH-.5*regV-.7*midi-1.1*fleuri+.3*regT*0,sourcil:.28-.5*regH-.45*fleuri-.2*regS,grand:vol||regS>.4,
    chapeau:{dx:-70*vent*h(3)+(vol?-46*Math.sin(a/1.05*Math.PI):0),dy:vol?-84*Math.sin(a/1.05*Math.PI):-20*Math.max(0,choc(pan+1.05,t,26,7)),rot:-.1*vent+(vol?-TAU*2*(a/1.05):0)},fleur:fleurA};
  const recul=Math.max(0,choc(pan,t,18,4));
  const qB={rot:-.03*vent+.012*Math.sin(t*.7+2)+.03*vB*Math.sin(t*5)+.05*recul,sy:1-.02*vB*Math.abs(Math.sin(t*9)),v:vB,
    bg:.12*vB*Math.sin(t*7)*(t>pan-1.2&&t<pan+1.5?0:1)-.08*vent+.22*S(pan-.9,pan-.3,t)*(1-S(pan+1.3,pan+2,t))-.5*recul,bd:-.14*vB*Math.sin(t*7+2)-.08*vent-.1*fleuri,
    rx:-.8+.7*regH*.5+.5*regV*.3+1.6*midi*.4+1.7*fleuri,ry:.9*regS-.9*regH*.6-.5*regV-.7*midi-.9*fleuri,sourcil:-.34+.5*fleuri+.25*regS,grand:regS>.4||fleuri>.3,
    chapeau:{dx:-50*vent*h(5),dy:-22*recul,rot:-.08*vent+.1*recul},fleur:fleurB};
  cactus(g,o,'A',t,qA);cactus(g,o,'B',t,qB);
  /* le coup de feu : la flamme au bout du canon, la fumée */
  if(a>=0&&a<1.3){const c=R.B_canon;if(a<.14){g.save();g.globalCompositeOperation='lighter';halo(g,c[0]-20,c[1],170,'rgba(255,220,120,1)',1-a/.14);g.fillStyle='#fff3c0';etoile(g,c[0]-34,c[1],70*(1-a/.2),a*20);g.restore()}
    for(let k=0;k<7;k++){const ag=a-k*.03;if(ag<=0)continue;halo(g,c[0]-30-ag*150-(h(k)-.5)*30,c[1]-ag*70-(h(k+4))*30,22+ag*70,'rgba(225,220,215,.8)',.45*Math.max(0,1-ag/1.2))}
    if(a<.25){g.save();g.globalCompositeOperation='lighter';g.fillStyle='rgba(255,235,190,'+(.22*(1-a/.25))+')';g.fillRect(-40,-40,L+80,H+80);g.restore()}}
  /* les fleurs éclosent : des pétales s'envolent */
  for(const[n,t0]of[['A',pop+.05],['B',pop+.38]]){const b=t-t0;if(b<=0||b>1.1)continue;const f=R[n+'_fleur'];g.fillStyle='#ff7ab4';for(let k=0;k<9;k++){const an=k/9*TAU+h(k),d=b*(90+h(k+2)*90);g.save();g.globalAlpha=1-b/1.1;g.translate(f[0]+Math.cos(an)*d,f[1]+Math.sin(an)*d*.7+120*b*b);g.rotate(b*6+k);g.beginPath();g.ellipse(0,0,10,5,0,0,TAU);g.fill();g.restore()}
    g.save();g.globalCompositeOperation='lighter';halo(g,f[0],f[1],110,'rgba(255,190,220,.9)',.6*(1-b/1.1));g.restore()}
  /* le serpent à sonnette se dresse entre eux, puis file quand le train arrive */
  {const leve=S(sss,sss+.45,t)*(1-S(tchou-.35,tchou+.05,t));if(leve>0){const p=R.serpent,sn=R.serpent_sonnette,la=R.serpent_langue,ro=.07*Math.sin(t*5.5)*leve;
      pose(g,o,'serpent',{px:p[0],py:p[1],sy:leve,sx:.7+.3*leve,rot:ro});
      if(leve>.9){const co=Math.cos(ro),si=Math.sin(ro),pt=q=>[p[0]+(q[0]-p[0])*co-(q[1]-p[1])*si,p[1]+(q[0]-p[0])*si+(q[1]-p[1])*co],l=pt(la),s2=pt(sn);
        if((t*3.1)%1<.45){g.strokeStyle='#c8202a';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(l[0]-6,l[1]);g.lineTo(l[0]+26,l[1]+2);g.lineTo(l[0]+40,l[1]-8);g.moveTo(l[0]+26,l[1]+2);g.lineTo(l[0]+40,l[1]+12);g.stroke()}
        g.strokeStyle='rgba(255,246,220,.8)';g.lineWidth=4;g.lineCap='round';g.beginPath();for(let k=0;k<3;k++){const r=22+k*13+((t*6)%1)*8;g.moveTo(s2[0]-r*.9,s2[1]-r*.5);g.quadraticCurveTo(s2[0]-r*1.15,s2[1],s2[0]-r*.9,s2[1]+r*.5)}g.stroke()}}}
  /* le virevoltant traverse la rue avec le vent */
  {const p=lin(.25,3.3,t);if(p>0&&p<1){const b=R.boule,x=L+260-(L+560)*p,ray=K.boule[2]/2,y=b[1]-Math.abs(Math.sin(p*Math.PI*5))*70*(1-p*.4);pose(g,o,'boule',{px:b[0],py:b[1],dx:x-b[0],dy:y-b[1],rot:-(L+560)*p/ray})}}
  /* la poussière : le vent du début, le souffle du train */
  const pous=Math.max(vent,.7*gronde);if(pous>0)for(let k=0;k<14;k++){const u=((t*.55+h(k))%1),y=760+h(k+20)*260;halo(g,L+200-u*(L+500),y-30*Math.sin(u*6+k),90+h(k+5)*120,'rgba(226,186,140,.6)',.22*pous*Math.sin(u*Math.PI))}};

/* dessine l'instant t du film ; rend faux tant que les images ne sont pas arrivées */
function dessine(g,cle,t,P){const o=charge(cle);if(o.n<o.tot||!SCENES[cle]){g.fillStyle='#05070c';g.fillRect(0,0,L,H);return false}
  g.save();/* un rien de marge pour que les secousses ne montrent pas le bord */g.translate(L/2,H/2);g.scale(1.016,1.016);g.translate(-L/2,-H/2);SCENES[cle](g,o,t,P||{v:()=>0});g.restore();return true}
return{dessine,charge,pret,SCENES,L,H,outils:{pose,groupe,halo,bouche,buee,S,lin,h,bosse,choc,clamp}}})();
