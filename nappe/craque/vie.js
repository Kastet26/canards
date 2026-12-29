/* La table qui craque : la mise en scène. Même contrat que ../vie.js : VIE.installe(terrain), VIE.pas(dt), VIE.dessine(lumière), VIE.moment(nom), VIE.miette(x, y).
   Un acte : repos, trois coups sous la table et les fissures (craque), les morceaux tombent (chute), le gouffre (ouvert), les morceaux remontent (repare), l'or referme les fissures (soude).
   Les moments : lave, oeil, etoiles (les trois mondes), bete (serpent de feu, clin de l'œil ou baleine), tentacules, repare, fissure (fausse alerte).
   Deux nombres font tout : fis, l'avancée des fissures, et ouv, l'instant d'ouverture (voir faille.js). */
'use strict';
const VIE=(()=>{
const R=RENDU,L=R.L,E=DECOR.etat,H=DECOR.OEIL,PI2=Math.PI*2,al=(a,b)=>a+(b-a)*Math.random(),pris=T=>T[Math.random()*T.length|0],borne=(v,a,b)=>v<a?a:v>b?b:v,lisse=(a,b,v)=>{v=borne((v-a)/(b-a),0,1);return v*v*(3-2*v)},NOIR=[0,0,0],MONDES=['lave','oeil','etoiles'],TEINTE=[[1,.42,.10],[.40,.90,.50],[.40,.62,1]];
const reg={poissons:1,messages:true,surprises:true,assiettes:'lumiere',verres:true};
let g=null,T=0,ph='repos',tp=0,prochain=8,tour=0,suivant=null,force=0,fisB=0,coup=0,rapide=1;
let chutes=[],debris=[],poussieres=[],braises=[],impacts=[],tentacules=[],eclairs=[],meteores=[],mots=[],serpent=null,baleine=null,faits={},paup=0,clin=0,clinA=5,regardB=[0,0],regardT=0,tremble=0,durO=50;
const D=()=>DECOR.FOND[E.monde],ouvert=(x,y)=>E.ouv>0&&g.tombe(x,y)<=E.ouv,surTable=(x,y,m=0)=>TABLE.bord(x,y)<-m;
/* un point à la profondeur z (cm, vers le bas), vu de l'œil */
const vu=(x,y,z)=>{const k=1/(1+z/H);return[E.vue[0]+(x-E.vue[0])*k,E.vue[1]+(y-E.vue[1])*k,k]};
const trouve=(marge=0)=>{for(let i=0;i<80;i++){const x=al(-.46,.46)*TABLE.F.long,y=al(-.46,.46)*TABLE.F.large;if(ouvert(x,y)&&g.vide(x,y)>marge)return[x,y]}return null};
const son=(n,v)=>VIE.son(n,v);

/* ---------- l'acte ---------- */
function va(p){ph=p;tp=0}
/* une nouvelle façon de casser ; ox, oy : là où ça commence */
function dessineFaille(o={}){const c=force?Math.max(1,reg.poissons):reg.poissons;g=FAILLE.terrain(g.objets,{casse:c,...o});R.terrain(g)}
function commence(m,o={}){suivant=null;chutes=[];tentacules=[];serpent=baleine=null;faits={};E.monde=m;force=o.force||0;E.ouv=0;E.fis=0;E.or=0;fisB=0;coup=0;paup=0;rapide=o.vite?1:0;dessineFaille(o.ici?{ox:o.ici[0],oy:o.ici[1]}:{});faits.faux=o.faux;faits.vite=o.tent;durO=al(46,58);va('craque')}
const profond=()=>force||reg.poissons>0;
function secoue(v){tremble=Math.max(tremble,v)}
function acte(dt){tp+=dt;const C=rapide?[.1,1.0,1.9,2.6]:[.5,2.3,4.0,5.2],fin=rapide?3.4:6.4,B=[.16,.40,.70,1.02];
  if(ph==='repos'){E.lueur+=(0-E.lueur)*Math.min(1,dt*2);if(reg.surprises&&(prochain-=dt)<0)prochaine();return}
  if(ph==='craque'){while(coup<4&&tp>C[coup]&&!(faits.faux&&coup>2)){fisB=B[coup]*(faits.faux?.72:1);secoue(.5+.5*coup/3);son('coup',.6+.13*coup);son('craque',.5+.16*coup);for(let k=0;k<5;k++)poudre(...bordFaille(),.7);coup++}
    E.fis+=(fisB-E.fis)*Math.min(1,dt*2.6);E.lueur+=((faits.faux?.35:.75)*E.fis-E.lueur)*Math.min(1,dt*1.5);
    if(tp>fin+(faits.faux||!profond()?5:0)){if(faits.faux||!profond()&&tp>16)va('soude');else if(profond()){va('chute');son('effondre',1);secoue(1)}}return}
  if(ph==='chute'){const u=borne(tp/8.5,0,1),v=u*.72+.28*u*u,av=E.ouv;E.fis=1.02;E.ouv=v*1.02;E.lueur+=(1-E.lueur)*Math.min(1,dt*1.4);for(const m of g.morceaux)if(m.t<=E.ouv&&m.t>av)detache(m);if(u>=1){E.ouv=1.02;va('ouvert')}return}
  if(ph==='ouvert'){E.lueur+=(1-E.lueur)*Math.min(1,dt*2);const fait=(n,t)=>tp>t&&!faits[n]&&(faits[n]=1);
    if(fait('mot1',9))message();if(fait('bete',4))bete();if(E.monde===1&&fait('tent',faits.vite?3:15))surgit();if(fait('mot2',24))message();if(E.monde!==1&&fait('bete2',30))bete();if(E.monde===1&&fait('bete3',34)){regardT=0;bete()}
    if(suivant||tp>durO&&!serpent&&!baleine){va('repare');for(const t of tentacules)t.fin=Math.min(t.fin,t.t+.1);son('remonte',1);E.or=0}return}
  if(ph==='repare'){const u=borne(tp/7.5,0,1);if(tentacules.length&&tp<.8){tp=Math.min(tp,.5)}E.ouv=1.02*(1-u*(1.35-.35*u));const n=g.morceaux.filter(m=>m.t>E.ouv&&!m.pose);for(const m of n){m.pose=1;son('pose',borne(m.aire/140,.25,.9));if(Math.random()<.6)poudre(m.x,m.y,.45)}E.lueur=.25+.75*(1-u);if(u>=1){E.ouv=0;son('soude',1);va('soude')}return}
  if(ph==='soude'){E.or+=(1-E.or)*Math.min(1,dt*2.4);E.ouv=0;E.lueur+=(0-E.lueur)*Math.min(1,dt*1.2);const a=E.fis;if(tp>1.6)E.fis=Math.max(0,E.fis-dt*.36);if(a>0&&E.fis<=0||tp>6){E.fis=E.or=0;va('repos');prochain=al(22,42);const s=suivant;if(s){suivant=null;commence(...s)}else if(reg.messages&&!faits.faux&&profond()&&reg.surprises)message('excuses')}}}
function prochaine(){prochain=30;tour++;if(tour%4===3)commence(pris([0,1,2]),{faux:1});else commence((tour-1-(tour/4|0))%3)}
const bordFaille=()=>{for(let i=0;i<30;i++){const x=al(-.42,.42)*TABLE.F.long,y=al(-.42,.42)*TABLE.F.large;if(g.libre(x,y)>1&&surTable(x,y,4))return[x,y]}return g.O};

/* ---------- les morceaux de table ---------- */
function detache(m){const d=Math.hypot(m.x,m.y)||1;chutes.push({m,x:m.x,y:m.y,z:0,vx:al(-3,3),vy:al(-3,3),vz:al(1,5),a:0,va:al(.5,2.1)*(Math.random()<.5?-1:1),ax:al(0,PI2),r:0,vr:al(-.5,.5),t:0});son('casse',borne(m.aire/110,.3,1));secoue(.35);poudre(m.x,m.y,1);poudre(m.x,m.y,.8);echardes(m.x,m.y,5,1);m.pose=0}
function echardes(x,y,n,f=1){for(let k=0;k<n;k++){const a=al(0,PI2),v=al(6,26)*f;debris.push({n:'eclat'+(Math.random()*5|0),x:x+al(-2,2),y:y+al(-2,2),vx:Math.cos(a)*v,vy:Math.sin(a)*v,z:0,vz:-al(20,60)*f,r:al(0,PI2),vr:al(-9,9),e:al(.35,.95),t:0})}}
function poudre(x,y,f=1){if(poussieres.length<160)poussieres.push({n:'fumee'+(Math.random()*3|0),x:x+al(-3,3),y:y+al(-3,3),vx:al(-5,5),vy:al(-5,5),r:al(0,PI2),vr:al(-.5,.5),t:0,d:al(1.4,2.8),e:al(.7,1.3)*f})}
/* un éclat de bois en volume : quatre tranches empilées, vues en perspective. a : bascule autour de l'axe ax ; r : rotation sur la table */
function morceau(m,x,y,z,a,ax,r,op=1){const P=m.P,n=P.length,ca=Math.cos(a),sa=Math.sin(a),ux=Math.cos(ax),uy=Math.sin(ax),c=Math.cos(r),s=Math.sin(r),W=TEINTE[E.monde],f=D(),lz=Math.exp(-z/26),bas=borne(z/f,0,1.3)**2*E.lueur*.9,sg=ca>=0?1:-1,X=[];
  const jour=JT(),pt=(px,py,t)=>{const qx=px*c-py*s,qy=px*s+py*c,u=qx*ux+qy*uy,v=-qx*uy+qy*ux,v2=v*ca-t*sa,zz=v*sa+t*ca;return vu(x+u*ux-v2*uy,y+u*uy+v2*ux,z+zz)};
  for(let k=0;k<4;k++){const e=(sg>0?3-k:k),t=e*.95,face=k===3,li=face?(sg>0?.90+.10*Math.exp(-z*.5)+.30*sa*Math.cos(ax-2.3):.62):.50,cc=[0,1,2].map(i=>Math.min(1.2,(li*lz*jour[i]*(face&&sg>0?1:[1.08,.92,.78][i])+W[i]*bas*(face?.55:.95)))*op);X.length=0;for(let i=0;i<n;i++){const q=pt(P[i][0],P[i][1],t);X.push(q)}const o=pt(0,0,t),U=(px,py)=>[(m.x+px)/200+.5,(m.y+py)/130+.5];
    for(let i=0;i<n;i++){const j=(i+1)%n,A=U(0,0),B=U(P[i][0],P[i][1]),C=U(P[j][0],P[j][1]);L.trous.s(o[0],o[1],A[0],A[1],cc[0],cc[1],cc[2],op,0);L.trous.s(X[i][0],X[i][1],B[0],B[1],cc[0],cc[1],cc[2],op,0);L.trous.s(X[j][0],X[j][1],C[0],C[1],cc[0],cc[1],cc[2],op,0)}}}
let N=0;
/* la couleur de la lumière du moment : la même que « jour » dans sol.js */
const JT=()=>[[1.02,.98,.38],[1,.77,.41],[.97,.56,.54]].map(([a,b,c])=>N<.5?a+(b-a)*N*2:b+(c-b)*(N*2-1));

/* ---------- les bêtes ---------- */
function bete(){if(E.monde===0)serpente();if(E.monde===1){clin=.001;regardT=0;son('oeil',.8);secoue(.4)}if(E.monde===2)nage()}
/* le serpent : sa tête suit une route sinueuse d'un bout à l'autre, le corps repasse exactement où elle est passée */
function serpente(){if(serpent)return;const s=Math.random()<.5?1:-1,l=TABLE.F.long*.5+62,h=TABLE.F.large*.5,y=al(-.5,.5)*h;serpent={s,x:-s*l,y,r:s>0?0:Math.PI,route:[],t:0,z:52,ph:al(0,9),but:[[-s*l*.35,al(-.55,.55)*h],[al(-14,14),al(-.35,.35)*h],[s*l*.4,al(-.6,.6)*h],[s*(l+190),al(-.5,.5)*h]],i:0,cri:0};son('bete',1)}
const LS=150;
function vaSerpent(dt){const s=serpent;s.t+=dt;const b=s.but[s.i],dx=b[0]-s.x,dy=b[1]-s.y;if(Math.hypot(dx,dy)<22&&s.i<3)s.i++;let e=(Math.atan2(dy,dx)-s.r)%PI2;if(e>Math.PI)e-=PI2;if(e<-Math.PI)e+=PI2;const v=s.i===2&&s.cri<1?20:29;s.r+=borne(e,-1,1)*dt*1.1+Math.sin(s.t*2.1+s.ph)*dt*.62;s.x+=Math.cos(s.r)*v*dt;s.y+=Math.sin(s.r)*v*dt;s.route.unshift([s.x,s.y]);const n=Math.ceil(LS/(v*dt))+40;if(s.route.length>n)s.route.length=n;
  const mi=Math.hypot(s.x,s.y*1.3)<46;s.z+=((mi?14:50)-s.z)*Math.min(1,dt*1.1);if(mi&&!s.cri&&s.z<26){s.cri=1;son('cri',1);secoue(.8);for(let k=0;k<46;k++)braise(s.x+Math.cos(s.r)*20,s.y+Math.sin(s.r)*20,s.z,Math.cos(s.r)*al(8,60)+al(-16,16),Math.sin(s.r)*al(8,60)+al(-16,16))}
  if(Math.abs(s.x)>TABLE.F.long*.5+LS+40||s.t>40)serpent=null}
function nage(){if(baleine)return;const a=al(-.32,.32)+(Math.random()<.5?Math.PI:0),l=TABLE.F.long*.5+76;baleine={a,x:-Math.cos(a)*l,y:-Math.sin(a)*l+al(-10,10),l,t:0,ph:al(0,9)};son('baleine',1)}
/* les tentacules sortent du gouffre, tâtent le bois, puis se retirent */
function surgit(){if(tentacules.length)return;const n=reg.poissons===2?5:4,L_=[];for(let k=0;k<400&&L_.length<n;k++){const p=trouve(3.2);if(!p)break;if(Math.hypot(p[0]/1.9,p[1])<17)continue;let bon=1;for(const z of[9,18,27]){const r=vu(p[0],p[1],z);if(!ouvert(r[0],r[1])||g.vide(r[0],r[1])<2.2)bon=0}if(!bon)continue;if(L_.some(q=>Math.hypot(q[0]-p[0],q[1]-p[1])<32))continue;L_.push(p)}
  L_.forEach((p,i)=>{let best=null;for(let k=0;k<24;k++){const a=k/24*PI2;let v=al(0,3);for(const d of[14,22,30,38,46]){const x=p[0]+Math.cos(a)*d,y=p[1]+Math.sin(a)*d;v+=borne(g.libre(x,y),-6,5)+borne(-TABLE.bord(x,y),-6,4)-(Math.hypot(x/1.6,y)<14?5:0)}if(!best||v>best.v)best={v,a}}tentacules.push({x:p[0],y:p[1],a:best.a,s:Math.random()<.5?1:-1,t:-i*.55,fin:al(15,19),L:al(50,70),ph:al(0,9),w:al(4.6,6.2)})});son('tentacule',1);secoue(.5)}
function message(genre){if(!reg.messages)return;const A=g.objets.filter(o=>o.t==='a');if(!A.length)return;const o=pris(A.filter(a=>a!==message.o).length?A.filter(a=>a!==message.o):A);message.o=o;const[ix,iy]=TABLE.dedans(o.x,o.y),d=o.r+8.5,t=pris(TEXTES[genre||MONDES[E.monde]]);mots.push({x:o.x+ix*d,y:o.y+iy*d,r:Math.atan2(iy,ix)+Math.PI/2,texte:t,t:0,d:15,slot:R.ecrit?R.ecrit(t):0});son('mot',.7)}

/* ---------- le temps qui passe ---------- */
function braise(x,y,z,vx=al(-2,2),vy=al(-2,2)){if(braises.length<420)braises.push({x,y,z,vx,vy,vz:-al(9,24),t:0,d:al(2.4,6),e:al(.16,.5),ph:al(0,9)})}
function touche(x,y,f=1){ /* quelque chose arrive au fond */if(E.monde===0){eclairs.push({x,y,t:0,d:1.1,f});son('plouf',.35+.5*f);for(let k=0;k<5*f+2;k++)braise(x+al(-4,4),y+al(-4,4),D()-2,al(-9,9),al(-9,9))}else if(E.monde===1){son('mou',.5*f);if(f>.4&&!clin)clin=.001}}
function pas(dt){if(!g)return;T+=dt;acte(dt);
  E.vue=[Math.sin(T*.23)*17+Math.sin(T*.101+1)*8,Math.cos(T*.19+.5)*11+Math.sin(T*.083)*5];tremble=Math.max(0,tremble-dt*1.3);const s=tremble*tremble*.16;E.secousse=[Math.sin(T*47)*s,Math.cos(T*41)*s];son('gronde',ph==='repos'?0:.25+.55*tremble+(ph==='ouvert'?.18:.12)*E.lueur);
  const f=D(),G=E.monde===2?46:95;
  for(const c of chutes){c.t+=dt;c.vz+=G*dt;c.z+=c.vz*dt;c.x+=c.vx*dt;c.y+=c.vy*dt;c.a+=c.va*dt*Math.min(1,c.t*2.2);c.r+=c.vr*dt;if(E.monde!==2&&c.z>f&&!c.fini){c.fini=1;touche(c.x,c.y,borne(c.m.aire/90,.35,1.2))}if(c.z>460)c.fini=1}chutes=chutes.filter(c=>!c.fini);
  for(const d of debris){d.t+=dt;if(d.pose){d.t2+=dt;continue}d.vz+=150*dt;d.z+=d.vz*dt;d.x+=d.vx*dt;d.y+=d.vy*dt;d.r+=d.vr*dt;if(d.z>=0&&d.vz>0&&!d.bas){if(ouvert(d.x,d.y))d.bas=1;else{d.pose=1;d.z=0;d.t2=0}}if(d.bas&&d.z>f)d.t2=99}debris=debris.filter(d=>!(d.t2>7));if(ph==='repare')for(const d of debris)if(d.pose)d.t2=Math.max(d.t2,5.5);
  for(const p of poussieres){p.t+=dt;const k=Math.exp(-dt*1.6);p.vx*=k;p.vy*=k;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt}poussieres=poussieres.filter(p=>p.t<p.d);
  if(E.ouv>.15&&ph!=='repare'){const q=E.monde===0?26:E.monde===2?7:0;for(let k=0;k<q*dt+Math.random()&&q;k++){const p=trouve(1);if(p)braise(p[0]*(1+f/H*.5),p[1]*(1+f/H*.5),f*al(.3,.95))}}
  for(const b of braises){b.t+=dt;b.z+=b.vz*dt;b.x+=(b.vx+Math.sin(T*1.7+b.ph)*3)*dt;b.y+=(b.vy+Math.cos(T*1.4+b.ph)*3)*dt}braises=braises.filter(b=>b.t<b.d);
  for(const e of eclairs)e.t+=dt;eclairs=eclairs.filter(e=>e.t<e.d);for(const i of impacts)i.t+=dt;impacts=impacts.filter(i=>i.t<i.d);
  if(E.monde===2&&E.ouv>.4&&Math.random()<dt*.28){const a=al(-.5,.5)+(Math.random()<.5?Math.PI:0);meteores.push({x:al(-90,90),y:al(-55,55),vx:Math.cos(a)*95,vy:Math.sin(a)*95,t:0,d:al(.7,1.2)})}for(const m of meteores){m.t+=dt;m.x+=m.vx*dt;m.y+=m.vy*dt}meteores=meteores.filter(m=>m.t<m.d);
  if(serpent)vaSerpent(dt);if(baleine){const b=baleine;b.t+=dt;const v=11.5;b.x+=Math.cos(b.a)*v*dt;b.y+=Math.sin(b.a)*v*dt;if(b.x*Math.cos(b.a)+b.y*Math.sin(b.a)>b.l)baleine=null}
  for(const t of tentacules)t.t+=dt;tentacules=tentacules.filter(t=>t.t<t.fin+2.4);
  /* l'œil : il s'ouvre, cligne, regarde un convive puis un autre, et le doigt qui touche la table */
  if(E.monde===1){const o=ph==='ouvert'||ph==='chute'&&E.ouv>.75;paup+=((o?1:0)-paup)*Math.min(1,dt*(o?.9:3));if((clinA-=dt)<0){clinA=al(4,10);clin=clin||.001}if(clin){clin+=dt;if(clin>.62)clin=0}const c=clin?1-Math.sin(clin/.62*Math.PI):1;
    if((regardT-=dt)<0){regardT=al(1.6,4.2);const A=g.objets.filter(q=>q.t==='a'),q=A.length?pris(A):{x:al(-60,60),y:al(-40,40)},n=Math.hypot(q.x,q.y)||1,k=al(.55,1);regardB=[q.x/n*14*k,q.y/n*7.5*k]}
    const m=Math.min(1,dt*9);E.regard=[E.regard[0]+(regardB[0]-E.regard[0])*m,E.regard[1]+(regardB[1]-E.regard[1])*m];E.oeil=[Math.min(1,.62*TABLE.F.large/120+.38*(TABLE.F.long-TABLE.F.large)/69),0,paup*c,.42+.22*Math.sin(T*.7)+.16*Math.sin(T*1.9)]}
  for(const m of mots)m.t+=dt;mots=mots.filter(m=>m.t<m.d)}

function moment(m){if(!g)return;const k=MONDES.indexOf(m),repos=ph==='repos',libre=repos||ph==='soude';
  if(k>=0){if(libre)commence(k,{force:1,vite:1});else if(E.monde===k&&(ph==='ouvert'||ph==='chute'||ph==='craque')){if(ph==='ouvert')bete();force=1;faits.faux=0}else if(ph==='craque'){E.monde=k;force=1;faits.faux=0}else if(ph==='repare')suivant=[k,{force:1,vite:1}];else{suivant=[k,{force:1,vite:1}];serpent=baleine=null;if(ph==='chute')durO=0}}
  if(m==='bete'){if(ph==='ouvert')bete();else if(libre)commence(tour++%3,{force:1,vite:1})}
  if(m==='tentacules'){if(ph==='ouvert'&&E.monde===1)surgit();else{const o={force:1,vite:1,tent:1};if(libre)commence(1,o);else if(ph==='craque'||ph==='chute'&&E.monde===1){E.monde=1;force=1;faits.faux=0;faits.vite=1}else{suivant=[1,o];serpent=baleine=null;if(ph==='chute')durO=0}}}
  if(m==='repare'){if(ph==='ouvert'||ph==='chute'){if(ph==='chute')for(const c of g.morceaux)c.pose=c.t>E.ouv?1:0;serpent=baleine=null;const v=E.ouv;va('repare');for(const t of tentacules)t.fin=Math.min(t.fin,t.t+.1);son('remonte',1);if(v<1)tp=7.5*(1-v)*.6}else if(ph==='craque')va('soude')}
  if(m==='fissure'&&libre)commence(pris([0,1,2]),{faux:1})}
/* un doigt sur la table : le bois se fend ; au cinquième coup au même endroit, il cède. Dans le trou : un caillou */
function miette(x,y){if(ouvert(x,y)){debris.push({n:'eclat'+(Math.random()*5|0),x,y,vx:al(-1,1),vy:al(-1,1),z:-14,vz:-8,r:al(0,PI2),vr:al(-8,8),e:1.3,t:0,caillou:1});son('caillou',.8);if(E.monde===1){const n=Math.hypot(x,y)||1;regardB=[x/n*14*Math.min(1,n/40),y/n*7.5*Math.min(1,n/30)];regardT=3}return}
  if(g.libre(x,y)<-.5)return;impacts.push({x,y,t:0,d:9,r:al(0,PI2),e:al(.55,.9)});if(impacts.length>24)impacts.shift();son('toc',1);son('craque',.45);secoue(.25);echardes(x,y,6,.8);poudre(x,y,.5);
  if(ph==='repos'&&impacts.filter(i=>i.t<8&&Math.hypot(i.x-x,i.y-y)<17).length>=5){prochain=30;impacts=[];commence(tour++%3,{force:1,vite:1,ici:[x,y]})}}

/* ---------- le dessin ---------- */
/* un ruban dont chaque point a sa couleur : P[i]=[x, y, demi-largeur, r, v, b, a], de la tête à la queue */
function bande(L,nom,P,flou=0,dx=0,dy=0,noir=0){const S=LUTINS[nom],n=P.length-1,Q=[];for(let i=0;i<=n;i++){const a=P[Math.max(0,i-1)],b=P[Math.min(n,i+1)],ux=a[0]-b[0],uy=a[1]-b[1],m=Math.hypot(ux,uy)||1,w=P[i][2];Q.push([P[i][0]+dx+uy/m*w,P[i][1]+dy-ux/m*w,P[i][0]+dx-uy/m*w,P[i][1]+dy+ux/m*w])}
  const c=i=>{const p=P[i],a=p[6]*(noir||1);return noir?[0,0,0,a]:[p[3]*a,p[4]*a,p[5]*a,a]};for(let i=0;i<n;i++){const u=S.u1+(S.u0-S.u1)*i/n,v=S.u1+(S.u0-S.u1)*(i+1)/n,a=Q[i],b=Q[i+1],A=c(i),B=c(i+1);L.s(a[0],a[1],u,S.v0,...A,flou);L.s(a[2],a[3],u,S.v1,...A,flou);L.s(b[2],b[3],v,S.v1,...B,flou);L.s(a[0],a[1],u,S.v0,...A,flou);L.s(b[2],b[3],v,S.v1,...B,flou);L.s(b[0],b[1],v,S.v0,...B,flou)}}
function dessine(j){if(!g)return;N=j.nuit;const q=R.quad,F=L.fin,U=L.sur,S=L.sous,W=TEINTE[E.monde],f=D(),tb=JT(),clair=(tb[0]+tb[1]+tb[2])/3;
  /* tout au fond */
  for(const e of eclairs){const u=e.t/e.d,p=vu(e.x,e.y,f);q(S,'halo',p[0],p[1],{e:(1.2+2.2*u)*e.f,add:1,a:(1-u)**2,c:[1,.62,.22]});q(S,'anneau',p[0],p[1],{e:(.15+1.1*u)*e.f,add:1,a:.8*(1-u),c:[1,.70,.28]})}
  for(const m of meteores){const u=m.t/m.d,a=Math.sin(u*Math.PI),r=Math.atan2(m.vy,m.vx);q(S,'halo',m.x-Math.cos(r)*8,m.y-Math.sin(r)*8,{r,ex:2.2,ey:.07,add:1,a:.8*a,c:[.7,.85,1]});q(S,'halo',m.x,m.y,{e:.16,add:1,a})}
  if(serpent&&serpent.route.length>3){const s=serpent,n=44,P=[],r=s.route,pas_=r.length>1?Math.hypot(r[0][0]-r[1][0],r[0][1]-r[1][1])||.5:.5;for(let i=0;i<=n;i++){const u=i/n,k=u*LS/pas_,a=r[Math.min(r.length-1,k|0)],z=s.z+(52-s.z)*lisse(0,.42,u),p=vu(a[0],a[1],z),e=1+.5*(1-(z-14)/38),w=(5.4+2.6*lisse(0,.22,u))*(1-lisse(.45,1,u)*.90)*e,l=.62+.42*(1-(z-14)/38);P.push([p[0],p[1],w,l,l,l,1])}
    const e=1+.5*(1-(s.z-14)/38),p=vu(s.x,s.y,s.z),l=.70+.40*(1-(s.z-14)/38);for(let i=2;i<=n;i+=5)q(S,'halo',P[i][0]+1.5,P[i][1]+2,{e:P[i][2]/2.6,c:[.10,.02,0],a:.42});bande(S,'serpent',P);q(S,'halo',p[0]+Math.cos(s.r)*12*e,p[1]+Math.sin(s.r)*12*e,{e:3.2*e,add:1,a:.16+.14*Math.sin(T*5)**2,c:[1,.4,.08]});q(S,'tete',p[0]+Math.cos(s.r)*9*e,p[1]+Math.sin(s.r)*9*e,{r:s.r,e:1.18*e,c:[l,l,l]})}
  if(baleine){const b=baleine,n=26,P=[],c=Math.cos(b.a),s=Math.sin(b.a),v=[E.vue[0]*.42,E.vue[1]*.42];for(let i=0;i<=n;i++){const u=i/n,d=(.5-u)*122,o=Math.sin(b.t*.85+b.ph-u*3.1)*(1.2+7.5*u*u),w=30.5*(1+.05*Math.sin(b.t*.85-u*3));P.push([b.x+v[0]+c*d-s*o,b.y+v[1]+s*d+c*o,w,1,1,1,.97])}for(let i=5;i<20;i+=5)q(S,'halo',P[i][0],P[i][1],{e:4.2,add:1,a:.10,c:[.3,.6,1]});bande(S,'baleine',P)}
  for(const d of debris)if(d.bas){const z=Math.max(0,d.z),p=vu(d.x,d.y,z),l=Math.exp(-z/40)*clair,c=[0,1,2].map(i=>l+W[i]*.6*E.lueur*z/f);if(ouvert(p[0],p[1])&&z<f)q(U,d.n,p[0],p[1],{r:d.r,e:d.e*p[2],c})}
  /* les morceaux : ceux qui tombent, ceux qui remontent */
  if(ph==='repare'){const M=[];for(const m of g.morceaux){const u=(E.ouv-m.t)/.30;if(u<=0||u>=1)continue;M.push([u,m])}M.sort((a,b)=>b[0]-a[0]);for(const[u,m]of M){const k=u*u,s=(m.k%2?1:-1);morceau(m,m.x+Math.sin(m.k)*9*k,m.y+Math.cos(m.k)*9*k,f*1.15*Math.pow(u,1.35),k*3.6*s,m.k*1.7,k*1.4*s,1)}}
  else{chutes.sort((a,b)=>b.z-a.z);for(const c of chutes)morceau(c.m,c.x,c.y,c.z,c.a,c.ax,c.r,1)}
  /* sur le bois */
  for(const i of impacts){const a=lisse(0,.06,i.t)*lisse(i.d,i.d-1.6,i.t),or=lisse(i.d-3.4,i.d-2,i.t)*lisse(i.d,i.d-1.2,i.t);if(ouvert(i.x,i.y))continue;q(U,'impact',i.x,i.y,{r:i.r,e:i.e*(.55+.45*lisse(0,.18,i.t)),a});if(or>0)q(U,'impact',i.x,i.y,{r:i.r,e:i.e,add:1,a:or*.9,c:[6,4.2,1.4]})}
  for(const d of debris)if(!d.bas){const z=-d.z,l=1+z*.02,a=d.pose?lisse(7,5,d.t2):1;q(U,d.n,d.x+.25+z*.45,d.y+.3+z*.5,{r:d.r,e:d.e,c:NOIR,a:.42*a/(1+z*.12),flou:Math.min(4,z*.3)});q(U,d.n,d.x,d.y,{r:d.r,e:d.e*l,c:tb,a})}
  for(const t of tentacules)if(t.t>0)tentacule(t,tb);
  for(const p of poussieres){const u=p.t/p.d,k=clair*.9;q(U,p.n,p.x,p.y,{r:p.r,e:p.e*(.35+.9*Math.sqrt(u)),a:.42*lisse(0,.08,u)*(1-u),c:[.80*k,.66*k,.50*k]})}
  /* la brume et les braises qui montent, plus grosses quand elles approchent */
  if(E.ouv>.1&&E.monde!==2)for(let i=0;i<14;i++){const u=(T*.045+i/14)%1,a=i*2.4+T*.02,r=.38+.30*Math.sin(i*5.1),p=vu(Math.cos(a)*TABLE.F.long*r*.8,Math.sin(a)*TABLE.F.large*r*.8,f*(1-u)*.8+5);if(ouvert(p[0],p[1])&&g.vide(p[0],p[1])>3.5)q(U,'fumee'+i%3,p[0],p[1],{r:a+T*.05,e:(1.1+1.0*u)*p[2],a:.13*Math.sin(u*Math.PI)*E.lueur*lisse(3.5,8,g.vide(p[0],p[1])),c:W.map(v=>.25+.6*v)})}
  const CB=E.monde===2?[.65,.85,1]:[1,.55,.16];for(const b of braises){const p=vu(b.x,b.y,b.z),u=b.t/b.d;if(!surTable(p[0],p[1],.6)||b.z>0&&!ouvert(p[0],p[1]))continue;const a=Math.sin(Math.min(1,u*4)*Math.PI/2)*(1-u)*(.7+.3*Math.sin(T*9+b.ph)),e=b.e*p[2]*p[2]*1.3;q(U,'grain',p[0],p[1],{e:e*1.1,add:1,a,c:CB.map(v=>.3+.8*v)});q(U,'halo',p[0],p[1],{e:e*.55,add:1,a:a*.55,c:CB})}
  /* les couverts */
  for(const o of g.objets){if(o.t==='v'){if(reg.verres){const v=.75+.25*Math.sin(T*.6+o.x),c=[0,1,2].map(i=>[1,.74,.42][i]*(1-E.lueur*.8)+W[i]*E.lueur*.8);q(F,'disque',o.x,o.y,{e:o.r/9.6,add:1,a:.07*v,c});q(F,'halo',o.x,o.y,{e:o.r/3.4,add:1,a:(.16+.22*Math.max(N,E.lueur))*v,c})}}
    else if(reg.assiettes==='lumiere'){const k=1-.22*N;q(F,'disque',o.x,o.y,{e:(o.r+.25)/9.6,a:1,c:[k,k*.955,k*.87]})}else if(reg.assiettes==='noir')q(F,'disque',o.x,o.y,{e:(o.r+.25)/9.6,a:1,c:NOIR})}}
function tentacule(t,tb){const n=40,s=lisse(0,2.6,t.t)*(1-lisse(t.fin,t.fin+2.2,t.t)),P=[];if(s<.02)return;let a=t.a+Math.sin(T*.5+t.ph)*.35-t.s*.35,x=t.x,y=t.y;const l=t.L*s/n,pts=[];for(let i=0;i<=n;i++){const u=i/n;pts.push([x,y]);a+=(t.s*(.018+.17*lisse(.55,1,u)*(1.1+.5*Math.sin(T*.8+t.ph)))+Math.sin(T*1.25+t.ph-u*5.5)*.055)*(.5+u);x+=Math.cos(a)*l;y+=Math.sin(a)*l}
  const W=TEINTE[E.monde];for(let i=n;i>=0;i--){const u=i/n,z=26*Math.pow(1-Math.min(1,u/.24),1.5),p=vu(pts[i][0],pts[i][1],z),k=lisse(0,.26,u),h=(t.w*Math.pow(1-u,.72)+.28)*(.55+.45*s),b=(.20+.80*k)*(1+.75*N);P.push([p[0],p[1],h,tb[0]*b+W[0]*.10*(1-k),tb[1]*b+W[1]*.14*(1-k),tb[2]*b+W[2]*.10*(1-k),lisse(.03,.30,u)])}
  bande(L.sur,'tentacule',P.slice(0,n-7),2.6,1.2,1.4,.5);bande(L.sur,'tentacule',P)}
return{pas,dessine,moment,miette,son(){},regle(o){const p=reg.poissons;Object.assign(reg,o);if(g&&reg.poissons!==p&&ph==='repos')prochain=Math.min(prochain,3)},
  installe(t){const vif=ph!=='repos';g=t;chutes=[];tentacules=[];debris=[];impacts=[];serpent=baleine=null;E.ouv=E.fis=E.or=E.lueur=0;suivant=null;faits={};va('repos');prochain=vif?4:Math.min(prochain,8)},
  get mots(){return mots},get pluie(){return 0},get reg(){return reg},get etat(){return{ph,tp,E,g,chutes,debris,braises,impacts,tentacules,serpent,baleine,mots,suivant,get prochain(){return prochain}}},get T(){return T}}})();
