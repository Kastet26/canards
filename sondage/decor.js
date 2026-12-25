/* Le sondage en or massif : le plateau et les lingots.
   Le décor est calculé d'avance (outils/decor.py) : une image par groupe de lumières, que ce fichier additionne en direct avec la couleur
   et la force voulues, comme une régie lumière. Par-dessus, les lingots du tableau sont de vrais objets en 3D (three.js), en or poli qui
   reflète le plateau : ils tombent en place, se retournent, virent au plomb ou noircissent. Le texte gravé est dessiné dans leur matière.
   Les textes de l'émission (question, scores, prénoms) sont dessinés par ecran.js, sur une toile au-dessus.
   DECOR.geo() donne la correspondance entre les mètres du plateau et les pixels de la fenêtre. */
const DECOR=(()=>{
const I=window.SCENE,G=I.groupes,cv=document.getElementById('scene');
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),mix=(a,b,k)=>a+(b-a)*k,PI=Math.PI;
const hex=h=>[1,3,5].map(i=>Math.pow(parseInt(h.slice(i,i+2),16)/255,2.2));
let R=null;try{R=new THREE.WebGLRenderer({canvas:cv,antialias:true,powerPreference:'high-performance'})}catch(e){}
/* ---------- ambiances : couleur et force de chaque groupe de lumières, puis faisceaux [couleurs, force] ---------- */
const RUBIS='#ff2a48',SAPHIR='#2f7dff';
const A={
 attente:{amb:['#5566c8',.5],rid:['#2440c8',1.0],or:['#ffe2b0',.8],tab:['#ffd9a0',.55],g:[RUBIS,.9],d:[SAPHIR,.9],sol:['#ffe6c0',.3],f:[['#ffcf70','#6f8cff'],.5]},
 generique:{amb:['#6a5a3a',.6],rid:['#c8881e',1.2],or:['#fff0cc',1.25],tab:['#ffe0a8',.8],g:[RUBIS,1.2],d:[SAPHIR,1.2],sol:['#fff0d0',.8],f:[['#ffd76a','#ffffff'],1.2]},
 sondage:{amb:['#40408a',.4],rid:['#5a2ac0',.95],or:['#ffd9a0',.5],tab:['#c8b8ff',.75],g:[RUBIS,.65],d:[SAPHIR,.65],sol:['#d8c8ff',.25],f:[['#9a7bff','#ffcf70'],.55]},
 tableau:{amb:['#4a4a6a',.4],rid:['#1c2c8c',.8],or:['#ffe2b0',.85],tab:['#fff0d0',1.0],g:[RUBIS,.7],d:[SAPHIR,.7],sol:['#ffe6c0',.35],f:[['#ffcf70'],.4]},
 tourG:{amb:['#6a3040',.4],rid:['#b01030',.9],or:['#ffd9b0',.7],tab:['#fff0d0',.9],g:[RUBIS,1.6],d:[SAPHIR,.22],sol:['#ffc8c0',.35],f:[['#ff3a55','#ffb0a0'],.6]},
 tourD:{amb:['#30406a',.4],rid:['#1040c0',.9],or:['#ffd9b0',.7],tab:['#fff0d0',.9],g:[RUBIS,.22],d:[SAPHIR,1.6],sol:['#c0d0ff',.35],f:[['#3a7bff','#a0c8ff'],.6]},
 suspense:{amb:['#20203a',.25],rid:['#101850',.45],or:['#ffe2b0',.3],tab:['#ffffff',1.1],g:[RUBIS,.3],d:[SAPHIR,.3],sol:['#ffffff',.08],f:[['#ffffff'],.5]},
 bon:{amb:['#6a5a2a',.6],rid:['#d89a10',1.25],or:['#fff0c0',1.4],tab:['#fff0c0',1.2],g:[RUBIS,.8],d:[SAPHIR,.8],sol:['#ffe9b0',.7],f:[['#ffd76a','#fff3c0'],1.1]},
 toc:{amb:['#30343c',.35],rid:['#3a4048',.6],or:['#c0c8d0',.3],tab:['#c8d0d8',.6],g:[RUBIS,.35],d:[SAPHIR,.35],sol:['#a0a8b0',.15],f:[['#8a94a0'],.25]},
 piege:{amb:['#4a1008',.5],rid:['#c02808',1.1],or:['#ff9a50',.5],tab:['#ff7030',1.0],g:[RUBIS,.5],d:[SAPHIR,.2],sol:['#ff6030',.4],f:[['#ff4a10'],.7]},
 scores:{amb:['#4a4a7a',.5],rid:['#2c2ca8',1.0],or:['#ffe6b8',1.0],tab:['#ffe6b8',.7],g:[RUBIS,1.2],d:[SAPHIR,1.2],sol:['#ffe6c0',.5],f:[['#ffcf70','#ffffff'],.8]},
 finale:{amb:['#4a3a1a',.45],rid:['#8a5a08',1.0],or:['#fff0cc',1.0],tab:['#fff3d0',1.0],g:[RUBIS,1.0],d:[SAPHIR,1.0],sol:['#ffe9b0',.5],f:[['#ffd76a','#ff8a3a'],.9]},
 fete:{amb:['#6a5a2a',.7],rid:['#e0a010',1.3],or:['#fff3d0',1.5],tab:['#fff3d0',1.1],g:[RUBIS,1.4],d:[SAPHIR,1.4],sol:['#fff0c8',.9],f:[['#ffd76a','#ff5a8a','#5bc8ff','#ffffff'],1.3]}};
const etat={nom:'attente',vite:2.6,c:null,ecl:[1,1,1],eclF:0,pret:false,secousse:0,pulse:0};
function cible(nom){const a=A[nom],o={};for(const g of G){const k=hex(a[g][0]);o[g]=k.map(v=>v*a[g][1])}o.ff=a.f[1];return o}
etat.c=cible('attente');
function lumiere(nom,vite=2.6){if(A[nom]){etat.nom=nom;etat.vite=vite}}
/* ---------- la fenêtre : toute la largeur du plateau, ou toute sa hauteur utile sur un écran très large ---------- */
const HU=7.2;                                  // hauteur du cadre 16/9, en mètres, au niveau du tableau
function geo(){const W=innerWidth,H=innerHeight,a=W/H,vw=Math.max(I.lv,HU*a),vh=vw/a,s=W/vw,x0=-vw/2,z1=I.mz+vh/2;
  return{W,H,s,vw,vh,X:x=>(x-x0)*s,Y:z=>(z1-z)*s,x0,z1,
    /* le rectangle de l'image du décor, en fractions de la fenêtre */
    img:[(-I.lv/2-x0)/vw,(z1-(I.mz+I.lv*.375))/vh,I.lv/vw,I.lv*.75/vh]}}
/* ---------- le fond : les sept images additionnées ---------- */
const VS='varying vec2 q;void main(){q=uv;gl_Position=vec4(position.xy,0.,1.);}';
const FS=`precision highp float;varying vec2 q;uniform sampler2D t0,t1,t2,t3,t4,t5,t6;uniform vec3 c0,c1,c2,c3,c4,c5,c6,eclC;uniform vec4 vue,alc;uniform float tps,ecl,res;uniform vec4 fx[9];uniform vec4 fc[9];
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){return n(p)*.6+n(p*2.1+7.)*.3+n(p*4.3+3.)*.1;}
vec3 L(sampler2D s,vec2 u){vec3 v=texture2D(s,u).rgb;return v*v*(v*.3+.7);}
void main(){vec2 s=vec2(q.x,1.-q.y),u=(s-vue.xy)/vue.zw;vec3 c=vec3(0.);
  vec2 b=smoothstep(vec2(0.),vec2(.012),u)*smoothstep(vec2(1.),vec2(.988),u);float dedans=b.x*b.y;
  vec2 t=vec2(clamp(u.x,.001,.999),1.-clamp(u.y,.001,.999));
  vec3 or=L(t2,t),rid=L(t1,t);
  c=L(t0,t)*c0+rid*c1+or*c2+L(t3,t)*c3+L(t4,t)*c4+L(t5,t)*c5+L(t6,t)*c6;
  c+=eclC*ecl*(or*.9+rid*.5+L(t0,t)*.4);
  /* les faisceaux dans la fumée, coupés devant le tableau */
  vec2 a=u*vec2(1.,.75);float fu=.5+.8*fb(vec2(a.x*5.-tps*.05,a.y*6.+tps*.03));vec3 F=vec3(0.);
  for(int i=0;i<9;i++){vec2 d=a-fx[i].xy,k=vec2(sin(fx[i].z),cos(fx[i].z));float al=dot(d,k),pe=abs(dot(d,vec2(k.y,-k.x)));vec3 fi=fc[i].rgb*fc[i].a;if(al<=0.)continue;
    float w=.004+al*fx[i].w;F+=fi*exp(-pow(pe/w,2.)*1.6)*(.004/w*.6+.08)*exp(-al*2.1)*fu*1.7*smoothstep(0.,.01,al);}
  float da=step(alc.x,u.x)*step(u.x,alc.z)*step(alc.y,u.y)*step(u.y,alc.w);c+=F*(1.-da*.85);
  c*=dedans;c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);c=pow(clamp(c,0.,1.),vec3(.4545));
  vec2 vg=s-.5;c*=1.-dot(vg,vg)*.5;c+=(h(q*res+fract(tps)*97.)-.5)*.012;gl_FragColor=vec4(c,1.);}`;
let sF,cF,uni,sB,cam,env=null;const T={};
const FX=[...Array(9)].map(()=>new THREE.Vector4()),FC=[...Array(9)].map(()=>new THREE.Vector4());
/* du mètre du plateau à la fraction de l'image du décor */
const im=(x,z)=>[.5+x/I.lv,.5-(z-I.mz)/(I.lv*.75)];
/* ---------- l'or : ce que reflètent les lingots (un plateau imaginaire, peint ici) ---------- */
function reflets(){const c=document.createElement('canvas');c.width=1024;c.height=512;const g=c.getContext('2d');g.fillStyle='#06050a';g.fillRect(0,0,1024,512);
  let d=g.createLinearGradient(0,300,0,512);d.addColorStop(0,'#0a0705');d.addColorStop(.5,'#3a2610');d.addColorStop(1,'#120b05');g.fillStyle=d;g.fillRect(0,300,1024,212);
  d=g.createLinearGradient(0,0,0,70);d.addColorStop(0,'#fff0d0');d.addColorStop(1,'rgba(255,220,160,0)');g.fillStyle=d;g.fillRect(0,0,1024,70);
  const boite=(x,y,w,hh,col,fl=18)=>{g.save();g.filter='blur('+fl+'px)';g.fillStyle=col;g.fillRect(x-w/2,y,w,hh);g.restore()};
  for(const dx of[0,-1024,1024]){boite(768+dx,70,150,150,'#fff6e0');boite(560+dx,96,100,130,'#ffe2a8');boite(976+dx,96,100,130,'#ffe2a8');boite(664+dx,150,46,150,'#a87a30',10);boite(872+dx,150,46,150,'#a87a30',10);
    boite(768+dx,205,330,100,'#c0924a',28);boite(512+dx,150,70,120,'#1a4ac8',24);boite(1024+dx,150,70,120,'#d01a38',24);boite(256+dx,60,220,90,'#6a4a20',30)}
  g.fillStyle='#ffffff';for(let i=0;i<26;i++){const x=(430+i*26)%1024;g.beginPath();g.arc(x,250+Math.sin(i*1.7)*5,3.2,0,7);g.fill()}
  const t=new THREE.CanvasTexture(c);t.mapping=THREE.EquirectangularReflectionMapping;t.encoding=THREE.sRGBEncoding;const p=new THREE.PMREMGenerator(R);env=p.fromEquirectangular(t).texture;p.dispose();t.dispose();return env}
/* ---------- la forme d'un lingot : deux grandes faces biseautées (texte dessus et dessous), une ceinture ---------- */
const LW=6.0,LH=.6,LT=.36,LB=.075,PAS=.74;
function forme(){const P=[],N=[],U=[],gr=[[],[]];const w=LW/2-LB,hh=LH/2-LB,z=LT/2,zc=LT/2-LB;
  const F=[[-w,-hh,z],[w,-hh,z],[w,hh,z],[-w,hh,z]],B1=[[-LW/2,-LH/2,zc],[LW/2,-LH/2,zc],[LW/2,LH/2,zc],[-LW/2,LH/2,zc]],B2=B1.map(p=>[p[0],p[1],-zc]),K=F.map(p=>[p[0],p[1],-z]);
  const quad=(q,uv,k)=>{const[a,b,c,d]=q,v=(p,r)=>[p[0]-r[0],p[1]-r[1],p[2]-r[2]],e1=v(b,a),e2=v(c,a);let n=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]];const l=Math.hypot(...n);n=n.map(x=>x/l);
    const m=[0,1,2].map(i=>(a[i]+b[i]+c[i]+d[i])/4),dehors=n[0]*m[0]+n[1]*m[1]+n[2]*m[2]>0;if(!dehors)n=n.map(x=>-x);
    for(const i of dehors?[0,1,2,0,2,3]:[0,2,1,0,3,2]){gr[k].push(...q[i],...n,...(uv?uv[i]:[0,0]))}};
  quad(F,[[0,.5],[1,.5],[1,1],[0,1]],0);quad(K,[[0,.5],[1,.5],[1,0],[0,0]],0);
  for(let i=0;i<4;i++){const j=(i+1)%4;quad([F[i],F[j],B1[j],B1[i]],null,1);quad([B1[i],B1[j],B2[j],B2[i]],null,1);quad([B2[i],B2[j],K[j],K[i]],null,1)}
  const g=new THREE.BufferGeometry(),tout=[...gr[0],...gr[1]],n=tout.length/8;for(let i=0;i<n;i++){P.push(...tout.slice(i*8,i*8+3));N.push(...tout.slice(i*8+3,i*8+6));U.push(...tout.slice(i*8+6,i*8+8))}
  g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));
  g.addGroup(0,gr[0].length/8,0);g.addGroup(gr[0].length/8,gr[1].length/8,1);return g}
/* ---------- la gravure : une toile par lingot, moitié haute = face (la réponse), moitié basse = dos (le numéro) ---------- */
const CW=2048,CH=162,ENCRE='#2a1602',PT='px Oswald,"Arial Narrow",sans-serif';
let grain=null;
function fondToile(g){g.fillStyle='#ffffff';g.fillRect(0,0,CW,CH*2);if(!grain){grain=document.createElement('canvas');grain.width=256;grain.height=256;const q=grain.getContext('2d'),d=q.createImageData(256,256);let s=7;for(let i=0;i<d.data.length;i+=4){s=(s*16807)%2147483647;const v=226+(s%30);d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}q.putImageData(d,0,0)}
  g.save();g.globalAlpha=.5;g.fillStyle=g.createPattern(grain,'repeat');g.fillRect(0,0,CW,CH*2);g.restore()}
function ajuste(g,t,poids,taille,large){g.font=poids+' '+taille+PT;const w=g.measureText(t).width;if(w>large){taille=Math.max(taille*.6,taille*large/w);g.font=poids+' '+taille+PT}return taille}
function poincon(g,x,y,t,w=150){g.save();g.lineWidth=4;g.strokeStyle=ENCRE;g.globalAlpha=.75;g.beginPath();g.ellipse(x,y,w/2,34,0,0,7);g.stroke();g.font='600 34'+PT;g.textAlign='center';g.textBaseline='middle';g.fillStyle=ENCRE;g.fillText(t,x,y+2);g.restore()}
function grave(b){const g=b.cv.getContext('2d'),d=b.d;fondToile(g);g.fillStyle=ENCRE;g.strokeStyle=ENCRE;g.textBaseline='middle';
  /* la face */
  const y=CH/2+4;
  if(d.mode==='titre'){g.textAlign='center';g.font='400 '+(d.taille||118)+'px Limelight,Oswald,serif';let w=g.measureText(d.lab).width;if(w>CW-240)g.font='400 '+Math.floor((d.taille||118)*(CW-240)/w)+'px Limelight,Oswald,serif';g.fillText(d.lab,CW/2,y);poincon(g,120,CH/2,'999,9');poincon(g,CW-120,CH/2,'1 KG')}
  else if(d.mode==='prix'){g.textAlign='left';ajuste(g,d.lab,'600',70,880);g.globalAlpha=.85;g.fillText(d.lab,70,y);g.globalAlpha=1;g.fillRect(990,26,5,CH-52);g.textAlign='center';ajuste(g,d.nom,'700',104,940);g.fillText(d.nom,1500,y)}
  else if(d.mode==='mot'){g.textAlign='center';ajuste(g,d.lab,'700',112,CW-200);g.fillText(d.lab,CW/2,y)}
  else{g.lineWidth=7;g.beginPath();g.arc(104,CH/2,54,0,7);g.stroke();g.textAlign='center';g.font='700 78'+PT;g.fillText(String(d.rang),104,y);
    g.textAlign='left';ajuste(g,d.lab,'700',102,1440);g.fillText(d.lab,200,y,1440);g.fillRect(1690,24,5,CH-48);
    g.textAlign='center';g.font='700 108'+PT;g.fillText(String(d.pts),1866,y)}
  /* le dos */
  const yd=CH+CH/2+4;g.textAlign='center';
  if(d.mode==='rep'){g.lineWidth=8;g.beginPath();g.ellipse(CW/2,CH+CH/2,120,62,0,0,7);g.stroke();g.font='700 96'+PT;g.fillText(String(d.rang),CW/2,yd);poincon(g,330,CH+CH/2,'OR MASSIF',250);poincon(g,CW-330,CH+CH/2,'999,9',170);
    g.font='600 30'+PT;g.globalAlpha=.6;g.fillText('N° '+(4200+d.rang*37),CW/2-420,yd+2);g.fillText('1 KG',CW/2+420,yd+2);g.globalAlpha=1}
  else{poincon(g,CW/2,CH+CH/2,'OR MASSIF',280)}
  b.tex.needsUpdate=true}
/* ---------- les lingots ---------- */
const OR=new THREE.Color('#ffb22e'),PLOMB=new THREE.Color('#8a8f98'),SUIE=new THREE.Color('#2a211c'),ETEINT=new THREE.Color('#8a6420');
/* couleur, rugosité, force des reflets. Un lingot « éteint » reste lisse : plus rugueux, le projecteur l'éclaircirait au lieu de le ternir */
const LOOK={or:[OR,.25,1.1],plomb:[PLOMB,.55,.7],piege:[SUIE,.7,.4],eteint:[ETEINT,.32,.5]};
const BARRES=[];let cand=null,ombreT=null,geom=null,glint=null,tGlint=-9,xGlint=0;
function ombre(){const c=document.createElement('canvas');c.width=256;c.height=64;const g=c.getContext('2d');g.filter='blur(7px)';g.fillStyle='rgba(0,0,0,.85)';g.fillRect(14,14,228,36);return new THREE.CanvasTexture(c)}
function lingot(){const c=document.createElement('canvas');c.width=CW;c.height=CH*2;const tex=new THREE.CanvasTexture(c);tex.encoding=THREE.sRGBEncoding;tex.anisotropy=R.capabilities.getMaxAnisotropy();
  const mf=new THREE.MeshStandardMaterial({color:OR.clone(),metalness:1,roughness:.25,map:tex,bumpMap:tex,bumpScale:.014,envMapIntensity:1.1}),ms=new THREE.MeshStandardMaterial({color:OR.clone(),metalness:1,roughness:.29,envMapIntensity:1.1});
  const m=new THREE.Mesh(geom,[mf,ms]),g=new THREE.Group(),o=new THREE.Mesh(new THREE.PlaneGeometry(LW*1.08,LH*1.5),new THREE.MeshBasicMaterial({map:ombreT,transparent:true,depthWrite:false,opacity:.8}));
  o.position.set(0,-.09,-.55);g.add(o);g.add(m);g.visible=false;sB.add(g);
  return{g,m,o,mf,ms,cv:c,tex,d:{mode:'mot',lab:''},look:'or',lk:[OR.clone(),.25,1.1],rx:PI,rxA:PI,rxB:PI,tR:-9,dR:.6,y:0,yV:0,x:0,z:0,s:0,sV:0,vy:0,chute:0,tC:-9,brille:0,rz:0}}
function texte(i,d){const b=i<0?cand:BARRES[i];if(!b)return;b.d=d;grave(b)}
function look(i,nom){const b=i<0?cand:BARRES[i];if(b)b.look=nom}
/* n lingots au tableau, centrés ; les autres s'effacent */
function rangs(n,total=n){BARRES.forEach((b,i)=>{b.sV=i<n?1:0;b.yV=3.1+((total-1)/2-i)*PAS;if(i>=n)b.chute=0})}
/* le lingot i tombe à sa place, face cachée ou non */
function entre(i,t,face=false){const b=BARRES[i];if(!b)return;b.rx=b.rxA=b.rxB=face?0:PI;b.s=1;b.sV=1;b.y=b.yV+7;b.vy=0;b.chute=1;b.tC=t;b.g.visible=true;b.look='or';b.rz=0}
function retourne(i,t,face=true,d=.62){const b=BARRES[i];if(!b)return;b.rxA=b.rx;b.rxB=face?0:PI;b.tR=t;b.dR=d}
function brille(i,f=1){const b=i<0?cand:BARRES[i];if(b){b.brille=f;tGlint=performance.now()/1000;xGlint=-3.6}}
/* la proposition : un lingot qui flotte devant le tableau. mode : 'attend', 'bon' (il file vers sa ligne), 'toc' (il vire au plomb et tombe), null */
function candidat(mode,t,lab,vers){const b=cand;if(!mode){b.sV=0;b.mode=null;return}
  if(mode==='attend'){b.d={mode:'mot',lab};grave(b);b.look='or';b.lk=[OR.clone(),.25,1.1];b.x=0;b.y=3.1;b.z=2.6;b.s=.01;b.sV=.78;b.rx=0;b.rz=0;b.vy=0;b.g.visible=true}
  b.mode=mode;b.tM=t;b.vers=vers??3.1;if(mode==='toc'||mode==='piege')b.look=mode==='toc'?'plomb':'piege'}
const ease=x=>{x=clamp(x,0,1);const c=1.70158;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
let dernier=0;const sons={pose:null};
function anime(t,dt){
  for(const b of BARRES){const k=1-Math.exp(-dt*9);b.s=mix(b.s,b.sV,k);
    if(b.chute){if(t>=b.tC){b.vy-=38*dt;b.y+=b.vy*dt;if(b.y<=b.yV){b.y=b.yV;if(Math.abs(b.vy)>2.2){b.vy=-b.vy*.28;if(b.chute===1&&sons.pose)sons.pose();b.chute=2}else{b.vy=0;b.chute=0}}}}else b.y=mix(b.y,b.yV,k);
    if(t-b.tR<b.dR+.05){const x=clamp((t-b.tR)/b.dR,0,1);b.rx=mix(b.rxA,b.rxB,ease(x))}else if(b.tR>0)b.rx=b.rxB;
    pose(b,t,dt)}
  const b=cand;b.s=mix(b.s,b.sV,1-Math.exp(-dt*(b.mode?10:14)));
  if(b.mode==='attend'){b.y=3.1+Math.sin(t*1.7)*.05;b.rx=Math.sin(t*1.1)*.1;b.rz=Math.sin(t*.8)*.012}
  else if(b.mode==='bon'){const k=1-Math.exp(-dt*7);b.y=mix(b.y,b.vers,k);b.z=mix(b.z,.3,k);b.rx=mix(b.rx,0,k);b.sV=t-b.tM>.28?0:.78}
  else if(b.mode==='toc'||b.mode==='piege'){const e=t-b.tM;if(e>.55){b.vy-=30*dt;b.y+=b.vy*dt;b.rz+=dt*1.1;b.rx+=dt*2.2;if(b.y<-4){b.sV=0;b.s=0;b.mode=null}}else{b.rz=Math.sin(e*40)*.02*(1-e/.55)}}
  pose(b,t,dt)}
function pose(b,t,dt){const vis=b.s>.012;b.g.visible=vis;if(!vis)return;const L=LOOK[b.look],k=1-Math.exp(-dt*5);b.lk[0].lerp(L[0],k);b.lk[1]=mix(b.lk[1],L[1],k);b.lk[2]=mix(b.lk[2],L[2],k);b.brille*=Math.exp(-dt*2.2);
  for(const m of[b.mf,b.ms]){m.color.copy(b.lk[0]);m.roughness=b.lk[1]+(m===b.ms?.04:0);m.envMapIntensity=b.lk[2]*(1+b.brille*1.3)}
  b.g.position.set(b.x||0,b.y,b.z||0);b.g.scale.setScalar(b.s);b.m.rotation.set(b.rx+(b===cand?0:Math.sin(t*.7+b.yV*3)*.012),0,b.rz||0);
  b.o.material.opacity=.8*clamp(1-(b.z||0)*.6,0,1)*(b.chute===1?.2:1);b.o.scale.set(1,1+Math.abs(Math.sin(b.rx))*.15,1)}
/* ---------- chargement ---------- */
const image=u=>new Promise((ok,non)=>new THREE.TextureLoader().load(u,t=>{t.minFilter=THREE.LinearFilter;t.generateMipmaps=false;ok(t)},undefined,()=>non(new Error('image absente : '+u))));
async function charge(){if(!R)return false;R.outputEncoding=THREE.sRGBEncoding;R.toneMapping=THREE.ACESFilmicToneMapping;R.toneMappingExposure=1.05;R.autoClear=false;
  try{await Promise.all([document.fonts.load('700 80px Oswald'),document.fonts.load('600 40px Oswald'),document.fonts.load('400 80px Limelight')])}catch(e){}
  uni={vue:{value:new THREE.Vector4()},alc:{value:new THREE.Vector4()},tps:{value:0},ecl:{value:0},eclC:{value:new THREE.Vector3(1,1,1)},res:{value:1000},fx:{value:FX},fc:{value:FC}};
  await Promise.all(G.map(async(g,i)=>{T[g]=await image('img/decor-'+g+'.webp');uni['t'+i]={value:T[g]};uni['c'+i]={value:new THREE.Vector3()}}));
  sF=new THREE.Scene();cF=new THREE.OrthographicCamera(-1,1,1,-1,0,1);const q=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:uni,vertexShader:VS,fragmentShader:FS,depthTest:false,depthWrite:false,toneMapped:false}));q.frustumCulled=false;sF.add(q);
  sB=new THREE.Scene();sB.environment=reflets();cam=new THREE.PerspectiveCamera(30,1,.5,60);cam.position.set(0,I.zc,-I.yc);cam.matrixAutoUpdate=true;
  const soleil=new THREE.DirectionalLight(0xfff0d8,1.1);soleil.position.set(-3,9,10);sB.add(soleil);glint=new THREE.PointLight(0xfff6e0,0,9,2);sB.add(glint);
  geom=forme();ombreT=ombre();for(let i=0;i<6;i++)BARRES.push(lingot());cand=lingot();cand.o.visible=false;
  const a=I.alcove,p=im(a[0],a[3]),p2=im(a[2],a[1]);uni.alc.value.set(p[0],p[1],p2[0],p2[1]);
  etat.pret=true;return true}
function faisceaux(t){const cols=A[etat.nom].f[0].map(hex),f=etat.c.ff;
  for(let i=0;i<9;i++){const x=-5.2+i*1.3,p=im(x,7.0),c=cols[i%cols.length],an=Math.sin(t*(.35+.05*(i%3))+i*1.9)*.45-(x/8)*.3;FX[i].set(p[0],p[1]*.75,an,.05);FC[i].set(c[0],c[1],c[2],f*.5*(.75+.25*Math.sin(t*1.3+i*2.1)))}}
function dessine(t){if(!R||!etat.pret)return;const dt=Math.min(.1,t-dernier||.016);dernier=t;const g=geo(),e=Math.min(1,1920/g.W)*(window.__banc?.5:Math.min(window.devicePixelRatio||1,1.5)),w=Math.round(g.W*Math.min(e,1920/g.W)),hh=Math.round(g.H*Math.min(e,1920/g.W));
  if(cv.width!==w||cv.height!==hh)R.setSize(w,hh,false);
  const k=1-Math.exp(-dt*etat.vite),b=cible(etat.nom),c=etat.c;for(const n of G)for(let i=0;i<3;i++)c[n][i]=mix(c[n][i],b[n][i],k);c.ff=mix(c.ff,b.ff,k);etat.eclF*=Math.exp(-dt*3);etat.pulse*=Math.exp(-dt*1.6);
  const E=I.ech,F={amb:1.6,rid:1.5,or:1.25,tab:1.1,g:1.5,d:1.5,sol:1.2};G.forEach((n,i)=>{const p=(n==='g'||n==='d')?1+.18*Math.sin(t*3.1+(n==='d'?2:0))*(c[n][0]+c[n][1]+c[n][2]>1.2?1:0):1;uni['c'+i].value.set(c[n][0]*E[n]*F[n]*p,c[n][1]*E[n]*F[n]*p,c[n][2]*E[n]*F[n]*p)});
  const sx=etat.secousse*Math.sin(t*61)*.004,sy=etat.secousse*Math.cos(t*53)*.006;etat.secousse*=Math.exp(-dt*2.6);
  uni.vue.value.set(g.img[0]+sx,g.img[1]+sy,g.img[2],g.img[3]);uni.tps.value=t%1000;uni.ecl.value=etat.eclF;uni.eclC.value.set(...etat.ecl);uni.res.value=w;faisceaux(t);
  /* la caméra des lingots : la même que celle du décor, cadrée sur la même fenêtre */
  const n=.5,D=-I.yc;cam.projectionMatrix.makePerspective(g.x0*n/D,-g.x0*n/D,(g.z1-I.zc)*n/D,(g.z1-g.vh-I.zc)*n/D,n,60);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  anime(t,dt);const eg=t-tGlint;if(eg<1.1){xGlint=-3.8+eg*7;glint.position.set(xGlint,3.2,2.2);glint.intensity=14*Math.sin(Math.min(1,eg/1.1)*PI)}else glint.intensity=0;
  R.clear();R.render(sF,cF);R.clearDepth();R.render(sB,cam)}
return{charge,dessine,geo,lumiere,etat,A,LOOK,texte,look,rangs,entre,retourne,brille,candidat,sons,PAS,LW,LH,rang:i=>BARRES[i],possible:()=>!!R,
  eclair(col,f=1){etat.ecl=hex(col);etat.eclF=f},secoue(f=1){etat.secousse=f},montre(i,face){const b=BARRES[i];if(b){b.rx=b.rxA=b.rxB=face?0:PI;b.tR=-9}},cache(){for(const b of BARRES){b.sV=0}cand.sV=0;cand.mode=null}}
})();
