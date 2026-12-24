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

/* dessine l'instant t du film ; rend faux tant que les images ne sont pas arrivées */
function dessine(g,cle,t,P){const o=charge(cle);if(o.n<o.tot||!SCENES[cle]){g.fillStyle='#05070c';g.fillRect(0,0,L,H);return false}
  g.save();/* un rien de marge pour que les secousses ne montrent pas le bord */g.translate(L/2,H/2);g.scale(1.016,1.016);g.translate(-L/2,-H/2);SCENES[cle](g,o,t,P||{v:()=>0});g.restore();return true}
return{dessine,charge,pret,SCENES,L,H,outils:{pose,groupe,halo,bouche,buee,S,lin,h,bosse,choc,clamp}}})();
