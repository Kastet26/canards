/* La hotte qui n'existe plus : la scène. Elle ne sait que dessiner un état : MONDE.image(e). Le déroulé est dans vie.js, les autres dimensions dans dims.js.
   Calage : quatorze points en unités 16 x 9 (1 unité = 125 pixels de la photo qui a servi à retrouver la caméra). Les quatre points du carrelage donnent la caméra du projecteur,
   les autres replacent chaque arête sur son rayon : tout tombe juste, sans déformer l'image. */
'use strict';
const MONDE=(()=>{
const W=1280,H=720,Q=[0.10433105617537596,0.03167659987074512,0.01572880935901275,2657.16,1.14212,0.513434,3.88289,0.9979],PLAF=-.247;
const [TA,TI]=[.1,.1*Q[7]],COIN=Q[4],HAUT=Q[5],MUR=Q[6];
/* ---------- la caméra du projecteur ---------- */
const cp=Math.cos(Q[0]),sp=Math.sin(Q[0]),cy=Math.cos(Q[1]),sy=Math.sin(Q[1]),cr=Math.cos(Q[2]),sr=Math.sin(Q[2]);
const mul=(A,B)=>A.map((r,i)=>B[0].map((_,j)=>r.reduce((s,_,k)=>s+A[i][k]*B[k][j],0)));
const RR=mul(mul([[cr,-sr,0],[sr,cr,0],[0,0,1]],[[1,0,0],[0,cp,-sp],[0,sp,cp]]),[[cy,0,sy],[0,1,0],[-sy,0,cy]]);
const cam=new THREE.PerspectiveCamera(2*Math.atan(1500/Q[3])*180/Math.PI,4/3,.2,200);cam.setViewOffset(4000,3000,960,988,2000,1125);const P0=cam.projectionMatrix.clone();
{const s=[1,-1,-1],m=new THREE.Matrix4(),e=[];for(let i=0;i<3;i++)for(let j=0;j<3;j++)e.push(RR[j][i]*s[i]*s[j]);m.set(e[0],e[1],e[2],0,e[3],e[4],e[5],0,e[6],e[7],e[8],0,0,0,0,1);cam.matrixAutoUpdate=false;cam.matrix.copy(m);cam.matrixWorld.copy(m);cam.matrixWorldInverse.copy(m).invert();cam.updateMatrixWorld=()=>{};}
const rayon=(x,y)=>{const a=[(x-2000)/Q[3],(y-1500)/Q[3],1];return [0,1,2].map(i=>RR[0][i]*a[0]+RR[1][i]*a[1]+RR[2][i]*a[2])};
const enZ=(x,y,z)=>{const r=rayon(x,y);return r.map(v=>v*z/r[2])};
const photo=p=>{const c=[0,1,2].map(i=>RR[i][0]*p[0]+RR[i][1]*p[1]+RR[i][2]*p[2]);return [c[0]/c[2]*Q[3]+2000,c[1]/c[2]*Q[3]+1500]};   /* 3D -> pixel de la photo */
const uni=p=>[(p[0]-960)/125,(p[1]-988)/125],pix=u=>[u[0]*125+960,u[1]*125+988];
const V=p=>[p[0],-p[1],-p[2]],add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),sub=(a,b)=>a.map((v,i)=>v-b[i]),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],lon=a=>Math.hypot(...a),nor=a=>{const l=lon(a)||1;return a.map(v=>v/l)};
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},hz=n=>{const x=Math.sin(n*127.1+3.7)*43758.5453;return x-Math.floor(x)};
/* homographie qui envoie quatre points sur quatre autres (tableau de 9) */
function homog(A,B){const M=[],r=[];A.forEach(([x,y],i)=>{const[u,v]=B[i];M.push([x,y,1,0,0,0,-u*x,-u*y],[0,0,0,x,y,1,-v*x,-v*y]);r.push(u,v)});for(let i=0;i<8;i++){let k=i;for(let j=i+1;j<8;j++)if(Math.abs(M[j][i])>Math.abs(M[k][i]))k=j;[M[i],M[k]]=[M[k],M[i]];[r[i],r[k]]=[r[k],r[i]];if(Math.abs(M[i][i])<1e-9)return null;for(let j=i+1;j<8;j++){const f=M[j][i]/M[i][i];for(let c=i;c<8;c++)M[j][c]-=f*M[i][c];r[j]-=f*r[i]}}for(let i=7;i>=0;i--){for(let j=i+1;j<8;j++)r[i]-=M[i][j]*r[j];r[i]/=M[i][i]}return[...r,1]}
const hap=(h,p)=>{const w=h[6]*p[0]+h[7]*p[1]+h[8];return[(h[0]*p[0]+h[1]*p[1]+h[2])/w,(h[3]*p[0]+h[4]*p[1]+h[5])/w]};
/* ---------- le calage ---------- */
const NOMS=['Haut de la hotte, à gauche','Haut du premier pli','Haut du deuxième pli','Haut de la hotte, à droite','Bas de la hotte, à droite','Bas du deuxième pli','Bas du premier pli','Vitre grise, coin haut gauche','Vitre grise, coin bas gauche','Vitre grise, coin bas droit','Haut du carrelage, dans l’angle du mur','Robot blanc, coin haut gauche','Robot blanc, coin bas droit','Coin de la corniche du meuble'];
const VX=[COIN-1.597,COIN-.900],VY=[HAUT+.203,HAUT+.765],PROF=[3.36,3.42,3.62,3.60,3.32,3.32,3.10],B0=[1037,1612,2.98];
const MUR4=[[VX[0],VY[0],MUR],[VX[0],VY[1],MUR],[VX[1],VY[1],MUR],[COIN,HAUT,MUR]].map(photo);   /* les quatre points du carrelage, sur la photo */
const DEFAUT=[[1105,1012],[1432,1022],[1582,1044],[2487,1042],[2605,1612],[1783,1597],[1522,1625],...MUR4,[2598,1954],[2980,2180],[1366,1288]].map(p=>uni(p).map(v=>+v.toFixed(4)));
const ROBOT=[[2620.0,1986.0],[2622.0,1971.0],[2632.5,1958.0],[2660.0,1954.0],[2720.0,1967.5],[2769.0,1979.0],[2773.0,1992.0],[2805.0,1987.0],[2845.0,1991.0],[2871.0,2006.0],[2876.0,2026.0],[2901.0,2031.0],[2908.0,2052.5],[2925.0,2052.5],[2930.0,2080.0],[2980.0,2110.0],[2980.0,2180.0],[2598.0,2180.0],[2598.0,2145.0],[2603.0,2105.0],[2611.0,2052.5],[2617.0,2012.5]];
const MEUBLE=[[900,1120],[1085,1200],[1075,1228],[1300,1228],[1312,1286],[1366,1288],[1366,1306],[1308,1366],[1308,2200],[900,2200]];
const M=[.10,.14,3.42];let TT,BB,Hm=[1,0,0,0,1,0,0,0,1],calage=DEFAUT.map(p=>p.slice());
const ecran=p=>hap(Hm,uni(photo(p))).map(v=>v*80);   /* 3D -> repère 1280 x 720 */
const robot=()=>{const a=DEFAUT[11],b=DEFAUT[12],c=calage[11],d=calage[12];return ROBOT.map(p=>{const u=uni(p);return[c[0]+(u[0]-a[0])/(b[0]-a[0])*(d[0]-c[0]),c[1]+(u[1]-a[1])/(b[1]-a[1])*(d[1]-c[1])]})};
const meuble=()=>{const o=hap(Hm,DEFAUT[13]),c=calage[13];return MEUBLE.map(p=>{const u=hap(Hm,uni(p));return[u[0]+c[0]-o[0],u[1]+c[1]-o[1]]})};
const plafond=()=>{const h=[0,1,2,3].map(i=>[calage[i][0],calage[i][1]-(i===2?.03:.02)]),d=hap(Hm,uni([2886,1063]));return[[-9,-9],[30,-9],[30,d[1]+.1],d,h[3],h[2],h[1],h[0],[h[0][0]-.36,h[0][1]-.05],[-9,h[0][1]-.4]]};
const vitre=()=>[[VX[0],VY[0]],[VX[1],VY[0]],[VX[1],VY[1]],[VX[0],VY[1]]].map(([x,y])=>hap(Hm,uni(photo([x,y,MUR]))));
/* le quadrillage des joints, pour le calage */
const joints=()=>{const L=[],e=(x,y)=>hap(Hm,uni(photo([x,y,MUR])));for(let i=-17;i<=0;i++)L.push([e(COIN+i*TA,HAUT+(i<-13?.2*Q[7]:0)),e(COIN+i*TA,HAUT+.8*Q[7])]);for(let j=0;j<=8;j++)L.push([e(COIN-1.7,HAUT+j*TI),e(COIN,HAUT+j*TI)]);return L};
/* ---------- le moteur ---------- */
let R,S=new THREE.Scene(),X=new THREE.Group(),finesse=1,anti=4,niveau=0,cv,LARG=0,HAUTEUR=0,leger=false;S.add(X);S.matrixAutoUpdate=false;
const vec=a=>({value:new THREE.Vector3(...a)}),nul={value:0};
const U={t:nul,rest:{value:1},ouvert:{value:0},autre:{value:0},dim:{value:1},eclat:{value:0},onde:{value:0},M:vec(M),ciel:vec([.20,.42,1.]),pl:{value:new THREE.Vector2(.1,.04)},incl:{value:new THREE.Vector2()},deriv:{value:new THREE.Vector2()},zoomP:{value:1},mur:{value:0},joint:{value:0},nT:{value:null},oeil:{value:new THREE.Vector2()},inv:{value:new THREE.Matrix4()},
 pa1:vec([.52,.23,.10]),pa2:vec([.98,.80,.55]),pa3:vec([1.,.93,.80]),pa4:vec([.86,.47,.22]),neA:vec([.02,.16,.50]),neB:vec([.50,.07,.30]),anneau:{value:1}};
U.t={value:0};
const PAREIL={stencilWrite:true,stencilRef:1,stencilFunc:THREE.EqualStencilFunc,stencilZPass:THREE.KeepStencilOp};
const ADD={depthWrite:false,transparent:true,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor};
const mat=(vs,fs,o={},u={})=>new THREE.ShaderMaterial(Object.assign({vertexShader:vs,fragmentShader:fs,uniforms:Object.assign({},U,u),side:THREE.DoubleSide},o));
let ou=X;const maille=(g,m,o)=>{const x=new THREE.Mesh(g,m);x.renderOrder=o;x.frustumCulled=false;ou.add(x);return x};
const geo=(tris,te)=>{const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(new Float32Array(tris.flatMap(V)),3));g.setAttribute('teinte',new THREE.BufferAttribute(new Float32Array(te||tris.flatMap(()=>[1,0,0])),3));g.computeVertexNormals();return g};
const quad=(a,b,c,d)=>[a,b,c,a,c,d],PLEIN=new THREE.PlaneGeometry(2,2);
const POCH={colorWrite:false,depthWrite:false,depthTest:false,stencilWrite:true,stencilRef:1,stencilFunc:THREE.AlwaysStencilFunc,stencilZPass:THREE.ReplaceStencilOp};
const FS_MUR=COMMUN+`varying vec3 P,N,C;uniform float joint;void main(){vec3 n=C.y>.5?vec3(-1,0,0):vec3(0,0,-1);float a=C.y>.5?(${MUR.toFixed(4)}-P.z)/.1:(P.x-${COIN.toFixed(4)})/.1,b=(P.y-${HAUT.toFixed(4)})/${TI.toFixed(4)};
 float tuile=step(0.,b);vec3 c=lumiere(P,n,.26);c*=mix(.8,1.,tuile);c*=smoothstep(-1.25,-.5,P.x);
 vec2 f=abs(fract(vec2(a,b)+.5)-.5);float verre=step(-16.,a)*step(a,-9.)*step(2.,b);float l=exp(-min(f.x,f.y)*26.)*(1.-verre)*tuile*step(-16.02,a);float r=length(P-M);
 c+=l*vec3(.35,.75,1.)*(1.5*exp(-pow((r-joint*2.2)*5.,2.))+.12*step(r,joint*2.2))*step(.01,joint)*(1.-smoothstep(.75,1.,joint));gl_FragColor=vec4(c,1.);}`;
/* le chant d'un carreau lointain est plus mince qu'un point : il prend alors la lumière de la face (F), sinon il ferait une ligne pointillée */
const VS_PIECE=VS_POS.replace('varying vec3 P;','varying vec3 P;varying vec3 F;').replace('C=teinte;','C=teinte;vec3 f=mat3(modelMatrix)[2];F=vec3(f.x,-f.y,-f.z);');
const FS_PIECE=COMMUN+`varying vec3 P,N,C,F;uniform float cote,vol,verre,arete;void main(){float zs=P.y<.49&&P.x<.80?3.40:${(MUR+.004).toFixed(4)};if(cote>0.?P.z<zs:P.z>=zs)discard;vec3 n=normalize(N);if(dot(n,-P)<0.)n=-n;float dos=C.x;if(C.y>.5){vec3 f=normalize(F);float s=dot(f,-P)<0.?-1.:1.,k=smoothstep(.45,1.1,fwidth(C.z));n=normalize(mix(n,f*s,k));dos=mix(dos,s>0.?0.:.6,k);}
 vec3 cle=normalize(vec3(-.45,-.65,-.62));vec3 L=lumiere(P,mix(vec3(0,0,-1),n,vol),.26)*mix(1.,.25+1.15*max(dot(n,cle),0.),vol);
 float loin=smoothstep(3.6,4.6,P.z);L+=vol*vec3(1.,.90,.76)*(.12+1.05*max(dot(n,normalize(vec3(-.62,-.38,-.42))),0.))*mix(.55,.95,loin);
 vec3 h=normalize(normalize(-P)+cle);L+=vol*vec3(.9,.95,1.)*pow(max(dot(n,h),0.),40.)*.9;
 vec3 a=mix(vec3(1.),vec3(.55,.72,.78),verre);a*=mix(1.,.55,dos);L*=a;L+=vec3(.5,.85,1.)*arete*C.y*1.4;
 L=mix(L,L*teinteDim(),autre*.8);L=1.18*L/(1.+.38*L);gl_FragColor=vec4(L,1.);}`;
const FS_CADRE=COMMUN+`varying vec3 P,N,C;void main(){vec3 n=normalize(N);if(dot(n,-P)<0.)n=-n;vec3 L=lumiere(P,n,.16);float hotte=C.y;L+=ouvert*(1.-autre)*mix(ciel*.5,vec3(1.,.62,.30),max(0.,dot(n,normalize(vec3(-.5,-.6,.1)))))*(.16+.5*hotte)*(.35+.65*C.x);L*=mix(.55,.62,hotte);L=L/(1.+.55*L);gl_FragColor=vec4(L,1.);}`;
const FS_PAN=COMMUN+`varying vec3 P,N,C;void main(){vec3 n=normalize(N);if(dot(n,-P)<0.)n=-n;vec3 cle=normalize(vec3(-.55,-.35,-.75));float pl=C.y;float k=mix(1.,.10+1.35*pow(max(dot(n,cle),0.),1.3),smoothstep(0.,.35,pl));vec3 L=lumiere(P,n,1.)*k;
 L*=C.x;L*=1.-.05*pl*fbm(P.xy*60.);L+=pl*ouvert*(1.-autre)*ciel*1.1*.16*C.z;L+=pl*autre*teinteDim()*.22*C.z;vec3 v=normalize(-P);L+=pl*vec3(.35,.6,1.)*pow(1.-abs(dot(n,v)),3.)*.28*ouvert;gl_FragColor=vec4(L,1.);}`;
const FS_ARETE=COMMUN+`varying vec2 q;uniform vec4 sa[9];uniform vec2 sb[9];uniform float tete,garde,fente;
void main(){vec3 c=vec3(0);for(int i=0;i<9;i++){vec2 a=sa[i].xy,b=sa[i].zw,d=b-a;float h=clamp(dot(q-a,d)/dot(d,d),0.,1.);float r=length(q-a-d*h),s=sb[i].x+h*sb[i].y,e=tete-s;
 float I=0.;if(tete>0.&&e>0.)I=garde*(1.35*exp(-e*2.6)+.30);float fl=.9+.1*sin(s*40.-t*9.);c+=vec3(.55,.85,1.)*I*fl*(1.6*exp(-r*r/7.)+.32*exp(-r/9.)+.07*exp(-r/42.));
 float ht=clamp((tete-sb[i].x)/sb[i].y,0.,1.);if(tete>sb[i].x&&tete<sb[i].x+sb[i].y+.02){float rt=length(q-a-d*ht);c+=garde*vec3(.9,.97,1.)*(2.6*exp(-rt*rt/26.)+.55*exp(-rt/14.));}
 if(i==7&&fente>0.){float n=.55+.6*bruit(vec2(h*9.,t*3.));c+=fente*vec3(.62,.82,1.)*n*(2.4*exp(-r*r/(8.+60.*fente))+.7*exp(-r/(8.+26.*fente))+.16*exp(-r/110.));}}
 gl_FragColor=vec4(c,1.);}`;
const VS_Q=`varying vec2 q;void main(){q=vec2(position.x*.5+.5,.5-position.y*.5)*vec2(${W}.,${H}.);gl_Position=vec4(position.xy,0.,1.);}`;
const FS_VOEU=COMMUN+`varying vec2 q;uniform sampler2D tx;uniform float ecrit,force,fo;uniform vec4 tetev,cadreV;uniform vec3 encre;
void main(){vec3 c=vec3(0);float vo=0.;vec2 u=(q-cadreV.xy)/cadreV.zw;if(force>0.){vec2 e=(u-vec2(.5,.5))*vec2(1.75,1.75);float d=dot(e*e,e*e);vo=.80*force*exp(-d*1.15)*smoothstep(ecrit+.10,ecrit-.35,u.x);}if(u.x>0.&&u.x<1.&&u.y>0.&&u.y<1.&&force>0.){vec2 v=vec2(u.x,1.-u.y);float a=texture2D(tx,v).r,g=0.;for(int i=0;i<24;i++){float an=float(i)*2.4,ra=.0035*float(i);g+=texture2D(tx,v+vec2(cos(an),sin(an)*2.)*ra).r*(1.-float(i)/24.);}g/=12.;float w=smoothstep(ecrit,ecrit-.10,u.x);float et=pow(h21(floor(q/2.5)),14.)*(.6+.4*sin(t*7.+q.x));c+=w*force*(encre*a*(.86+1.5*et)+vec3(.30,.50,1.)*g*.20);float b=exp(-pow((u.x-ecrit)*26.,2.));c+=force*b*vec3(1.,.95,.8)*(a*2.0+g*.4);}
 if(fo>0.){vec2 d=normalize(tetev.zw),r=q-tetev.xy;float l=dot(r,-d),e=abs(dot(r,vec2(-d.y,d.x)));c+=fo*vec3(1.,.97,.9)*4.*exp(-dot(r,r)/60.);c+=fo*vec3(.7,.85,1.)*1.0*exp(-length(r)/16.);if(l>0.)c+=fo*mix(vec3(1.,.92,.75),vec3(.35,.55,1.),clamp(l/320.,0.,1.))*exp(-l/150.)*(1.6*exp(-e*e/(2.+18.*exp(-l/60.)))+.25*exp(-e/9.));}
 gl_FragColor=vec4(c,vo);}`;
/* ---------- ce qui dépend du calage ---------- */
const coupe=(poly,px,py,nx,ny)=>{const o=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a[0]-px)*nx+(a[1]-py)*ny,db=(b[0]-px)*nx+(b[1]-py)*ny;if(da<=0)o.push(a);if(da*db<0){const k=da/(da-db);o.push([a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k])}}return o};
const voro=(reg,gr)=>gr.map((s,i)=>{let p=reg;gr.forEach((q,j)=>{if(i!==j&&p.length)p=coupe(p,(s[0]+q[0])/2,(s[1]+q[1])/2,q[0]-s[0],q[1]-s[1])});return p}).filter(p=>p.length>2);
const cell=(i,j)=>{const x=COIN+i*TA,y=HAUT+j*TI;return [[x,y],[x+TA,y],[x+TA,y+TI],[x,y+TI]]};
const dans=(p,x,y)=>{let s=0;for(let i=0;i<p.length;i++){const a=p[i],b=p[(i+1)%p.length],c=(b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0]);if(c>0)s++;else s--}return Math.abs(s)===p.length};
const bez=(a,b,c,d,u)=>{const v=1-u;return a.map((_,i)=>v*v*v*a[i]+3*v*v*u*b[i]+3*v*u*u*c[i]+u*u*u*d[i])};
const NB=9,RG=4;let MORC=[],PANS=[],cadre,gCadre,G=null;
const uT={sa:{value:[]},sb:{value:[]},tete:{value:0},garde:{value:0},fente:{value:0}};
const cT=document.createElement('canvas');cT.width=1024;cT.height=384;const uV={tx:{value:null},ecrit:{value:0},force:{value:0},tetev:{value:new THREE.Vector4(-99,-99,0,0)},cadreV:{value:new THREE.Vector4(0,0,1,1)},fo:{value:0},encre:vec([1.,.93,.78])};let nomEcrit=null;
function prenom(s,c=[1.,.93,.78]){if(s===nomEcrit)return;nomEcrit=s;const x=cT.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,1024,384);x.textAlign='center';x.textBaseline='middle';let k=205;const ch=/^\d{1,2}$/.test(s);do{x.font=ch?'800 400px Outfit,sans-serif':k+'px Pacifico,"Brush Script MT",cursive';k-=8}while(!ch&&x.measureText(s).width>900&&k>60);x.fillStyle='#fff';x.fillText(s,512,ch?212:205);uV.encre.value.set(...c);uV.tx.value.needsUpdate=true}
function construit(){
 const vieux=G;G=new THREE.Group();ou=G;
 maille(geo([...quad([-1.9,PLAF,MUR],[COIN,PLAF,MUR],[COIN,1.36,MUR],[-1.9,1.36,MUR]),...quad([COIN,PLAF,MUR],[COIN,PLAF,2.2],[COIN,1.36,2.2],[COIN,1.36,MUR])],[...Array(6).fill([1,0,0]),...Array(6).fill([1,1,0])].flat()),mat(VS_POS,FS_MUR,{depthWrite:false,depthTest:false}),0);
 const matPoch=mat(VS_POS,`precision highp float;void main(){gl_FragColor=vec4(1);}`,POCH);
 maille(geo([0,1,2].flatMap(i=>quad(TT[i],TT[i+1],BB[i+1],BB[i]))),matPoch,1);
 /* les morceaux : carreaux, verre, enduit */
 MORC=[];for(let i=-16;i<0;i++)for(let j=0;j<8;j++){if(i<-9&&j>=2)continue;if(j<2&&i<-3)continue;if(i===-6&&(j===2||j===3))continue;MORC.push({p:cell(i,j),k:'c'})}
 {const reg=[[VX[0],VY[0]],[VX[1],VY[0]],[VX[1],VY[1]],[VX[0],VY[1]]],g=[],cx=VX[0]+.30,c2=VY[0]+.25;for(let i=0;i<13;i++){const r=i<4?.075:.27,a=i*2.4+.4;g.push([cx+Math.cos(a)*r*(1+.5*hz(i))*1.15,c2+Math.sin(a)*r*(1+.4*hz(i+9))])}voro(reg,g).forEach(p=>MORC.push({p,k:'v'}))}
 {const t3=photo(TT[3]),b3=photo(BB[3]);let pts=[[t3[0]+19,t3[1]+10],[2886,1072],[2862,1584],[b3[0]+21,b3[1]-28]].map(([x,y])=>enZ(x,y,MUR).slice(0,2)),g=[];pts[2][1]=pts[3][1]=HAUT;pts[1][0]=pts[2][0]=COIN;if(pts[3][0]<COIN-.05&&pts[0][0]<COIN-.05){const x0=Math.min(...pts.map(p=>p[0])),x1=COIN,y0=Math.min(...pts.map(p=>p[1])),y1=HAUT;for(let j=0;j<6;j++)for(let i=0;i<4;i++)g.push([x0+(i+.2+.6*hz(i*7+j*3))*(x1-x0)/4,y0+(j+.2+.6*hz(i*5+j*11+2))*(y1-y0)/6]);voro(pts,g).forEach(p=>MORC.push({p,k:'e'}))}}
 MORC.forEach((m,i)=>{let ar=0,cx=0,c2=0;const p=m.p;for(let k=0;k<p.length;k++){const a=p[k],b=p[(k+1)%p.length],c=a[0]*b[1]-b[0]*a[1];ar+=c;cx+=(a[0]+b[0])*c;c2+=(a[1]+b[1])*c}cx/=3*ar;c2/=3*ar;m.c=[cx,c2,MUR];m.i=i;
  const ep=m.k==='c'?.012:m.k==='v'?.007:.028,tr=[],te=[],re=(ar>0?p:[...p].reverse()).map(q=>[cx+(q[0]-cx)*.985,c2+(q[1]-c2)*.985]),L=(q,z)=>[q[0]-cx,q[1]-c2,z];for(let k=1;k<p.length-1;k++){tr.push(L(re[0],0),L(re[k+1],0),L(re[k],0));te.push(0,0,0,0,0,0,0,0,0);tr.push(L(re[0],ep),L(re[k],ep),L(re[k+1],ep));te.push(.6,0,0,.6,0,0,.6,0,0)}
  for(let k=0;k<p.length;k++){const a=re[k],b=re[(k+1)%p.length];tr.push(...quad(L(a,0),L(b,0),L(b,ep),L(a,ep)));for(const q of[0,0,1,0,1,1])te.push(.35,1,q)}
  m.g=geo(tr,te);const u={cote:{value:1},vol:{value:0},verre:{value:m.k==='v'?1:0},arete:{value:0}};m.u=u;const u2=Object.assign({},u,{cote:{value:-1}});m.d=maille(m.g,mat(VS_PIECE,FS_PIECE,Object.assign({side:THREE.FrontSide},PAREIL),u),3);m.f=maille(m.g,mat(VS_PIECE,FS_PIECE,{side:THREE.FrontSide},u2),6);
  m.trou=maille(geo(p.slice(1,-1).flatMap((_,k)=>[p[0],p[k+1],p[k+2]].map(q=>[q[0],q[1],MUR]))),matPoch,1);for(const x of[m.d,m.f])x.matrixAutoUpdate=false;
  m.bo=[];p.forEach((a,k)=>{const b=p[(k+1)%p.length],n=Math.max(1,Math.round(Math.hypot(a[0]-b[0],a[1]-b[1])/.034));for(let q=0;q<n;q++)m.bo.push([mix(a,b,q/n),mix(a,b,(q+1)/n)])});m.vo=m.bo.map(([a,b])=>{const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;let nx=b[1]-a[1],ny=a[0]-b[0];const l=Math.hypot(nx,ny);nx/=l;ny/=l;if((mx-cx)*nx+(my-c2)*ny<0){nx=-nx;ny=-ny}return [mx+nx*.010,my+ny*.010]})});
 MORC.forEach(m=>{m.vo=m.vo.map(q=>MORC.findIndex(o=>o!==m&&dans(o.p,q[0],q[1])))});
 /* l'ordre du départ : un premier carreau hésite, puis tout s'accélère */
 {const pr=MORC.find(m=>m.k==='c'&&Math.abs(m.c[0]-(COIN-.85))<.02&&Math.abs(m.c[1]-(HAUT+.45))<.06)||MORC[0];const gr=MORC.filter(m=>m!==pr&&m.k!=='v').map(m=>[m,lon(sub(m.c,[.55,.45,MUR]))+.5*hz(m.i+3)]).sort((a,b)=>a[1]-b[1]);pr.dep=0;gr.forEach(([m],k)=>m.dep=2.3+5.2*Math.pow(k/gr.length,.62));MORC.filter(m=>m.k==='v').forEach((m,k)=>m.dep=5.6+.16*k);
  MORC.forEach(m=>{const h=k=>hz(m.i*3.1+k);m.p1=[m.c[0]+(h(1)-.5)*.2,m.c[1]+(h(2)-.7)*.15,3.30-.25*h(3)];m.p2=[.18+(h(4)-.5)*.7,.36-.18*h(5),2.86-.12*h(6)];m.p3=[.02+(h(7)-.5)*.75,.12+(h(8)-.5)*.16,4.25];const z=5.2+5.5*h(9);m.p4=[(-.02+(h(10)-.5)*.50)*z,(.045+(h(11)-.5)*.17)*z,z];m.ax=nor([h(12)-.5,h(13)-.5,h(14)-.5]);m.ro=(h(15)>.5?1:-1)*(3+4*h(16));m.ve=nor([m.c[0]-M[0]+(h(17)-.5)*.5,m.c[1]-M[1]-.15+(h(18)-.5)*.5,-1.2-1.2*h(19)]);m.h=h(20)})}
 const n=(MORC.reduce((s,m)=>s+m.bo.length,0)+8)*6;gCadre=new THREE.BufferGeometry();for(const a of['position','normal','teinte'])gCadre.setAttribute(a,new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));cadre=maille(gCadre,mat(VS_POS,FS_CADRE,Object.assign({},PAREIL)),4);
 /* les pans de papier */
 const chaine=(T,B)=>{const g=new THREE.BufferGeometry(),n=NB*RG*6;for(const a of['position','normal','teinte'])g.setAttribute(a,new THREE.BufferAttribute(new Float32Array(n*3),3).setUsage(THREE.DynamicDrawUsage));const la=T.slice(1).map((p,i)=>(lon(sub(p,T[i]))+lon(sub(B[i+1],B[i])))/2),to=la.reduce((a,b)=>a+b),cu=[0];la.forEach(l=>cu.push(cu[cu.length-1]+l/to));const bout=u=>{let i=0;while(i<la.length-1&&u>cu[i+1])i++;return i};
  return{g,to,sur:(u,v)=>{const i=bout(u),k=(u-cu[i])/(cu[i+1]-cu[i]);return mix(mix(T[i],T[i+1],k),mix(B[i],B[i+1],k),v)},nrm:u=>{const i=bout(u);let n=nor(cross(sub(T[i+1],T[i]),sub(B[i],T[i])));if(n[2]>0)n=n.map(v=>-v);return n}}};
 PANS=[chaine([TT[3],TT[2]],[BB[3],BB[2]]),chaine([TT[0],TT[1],TT[2]],[BB[0],BB[1],BB[2]])];PANS.forEach(p=>{p.m=maille(p.g,mat(VS_POS,FS_PAN,{}),5)});
 /* les arêtes lumineuses */
 const SEG=[];{const l=(a,b)=>lon(sub(a,b));const pu=(a,b,s0)=>{SEG.push([ecran(a),ecran(b),s0,l(a,b)]);return s0+l(a,b)};let s1=pu(BB[3],TT[3],0);s1=pu(TT[3],TT[2],s1);const c2=s1;s1=pu(TT[2],TT[1],s1);pu(TT[1],TT[0],s1);let s2=pu(BB[3],BB[2],0);const b2=s2;s2=pu(BB[2],BB[1],s2);const b1=s2;pu(BB[1],BB[0],s2);pu(BB[2],TT[2],Math.max(b2,c2)+.25);pu(BB[1],TT[1],b1+.45)}
 uT.sa.value=SEG.map(s=>new THREE.Vector4(...s[0],...s[1]));uT.sb.value=SEG.map(s=>new THREE.Vector2(s[2],s[3]));
 const m2=mix(mix(TT[2],TT[3],.02),mix(BB[2],BB[3],.02),.12),m3=mix(TT[3],BB[3],.80),a=ecran(mix(TT[1],BB[1],.16)),b=ecran(mix(TT[3],BB[3],.86));uV.cadreV.value.set(a[0],a[1],b[0]-a[0]-14,b[1]-a[1]);
 X.add(G);ou=X;masque();if(vieux){X.remove(vieux);vieux.traverse(o=>{if(o.geometry&&o.geometry!==PLEIN)o.geometry.dispose();if(o.material)o.material.dispose()})}}
/* ---------- ce qui ne doit rien recevoir : plafond, meuble, robot ---------- */
const cM=document.createElement('canvas');cM.width=1280;cM.height=720;let tM=null;
function masque(){const x=cM.getContext('2d');x.setTransform(1,0,0,1,0,0);x.filter='none';x.fillStyle='#fff';x.fillRect(0,0,1280,720);x.filter='blur(1.1px)';x.fillStyle='#000';x.setTransform(80,0,0,80,0,0);for(const p of[plafond(),meuble(),robot()]){x.beginPath();p.forEach((q,i)=>i?x.lineTo(...q):x.moveTo(...q));x.closePath();x.fill()}if(tM)tM.needsUpdate=true}
/* accepte un calage (quatorze points) ; rend false s'il est impossible */
function cale(q,vite=false){const h=homog(DEFAUT.slice(7,11),q.slice(7,11));if(!h)return false;const inv=homog(q.slice(7,11),DEFAUT.slice(7,11));if(!inv)return false;
 const lim=[[0,0],[16,0],[16,9],[0,9]].map(p=>h[6]*p[0]+h[7]*p[1]+1);if(lim.some(v=>v<.3||v>3.5))return false;
 calage=q.map(p=>p.slice());Hm=h;const enc=q.slice(0,7).map((p,i)=>{const o=pix(hap(inv,p));return enZ(o[0],o[1],PROF[i])});TT=enc.slice(0,4);BB=[null,enc[6],enc[5],enc[4]];
 /* le coin bas gauche est caché par le meuble : il se déduit des trois points voisins */
 {const D=[DEFAUT[0],DEFAUT[1],DEFAUT[6]],C=[0,1,6].map(i=>hap(inv,q[i])),b=uni(B0),d=(D[1][0]-D[0][0])*(D[2][1]-D[0][1])-(D[2][0]-D[0][0])*(D[1][1]-D[0][1]),u=((b[0]-D[0][0])*(D[2][1]-D[0][1])-(D[2][0]-D[0][0])*(b[1]-D[0][1]))/d,v=((D[1][0]-D[0][0])*(b[1]-D[0][1])-(b[0]-D[0][0])*(D[1][1]-D[0][1]))/d,o=pix([0,1].map(k=>C[0][k]+u*(C[1][k]-C[0][k])+v*(C[2][k]-C[0][k])));BB[0]=enZ(o[0],o[1],B0[2])}
 /* la caméra : homographie en coordonnées d'écran, mise devant la projection */
 const A=[[8,0,8],[0,-4.5,4.5],[0,0,1]],Ai=[[1/8,0,-1],[0,-1/4.5,1],[0,0,1]],hh=mul(mul(Ai,[[h[0],h[1],h[2]],[h[3],h[4],h[5]],[h[6],h[7],1]]),A),K=new THREE.Matrix4().set(hh[0][0],hh[0][1],0,hh[0][2],hh[1][0],hh[1][1],0,hh[1][2],0,0,.3,0,hh[2][0],hh[2][1],0,hh[2][2]);
 cam.projectionMatrix.multiplyMatrices(K,P0);cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();U.inv.value.multiplyMatrices(cam.matrixWorld,cam.projectionMatrixInverse);if(R&&!vite)construit();return true}
/* ---------- chaque image ---------- */
const ecrit=(g,tris,te)=>{const P=g.attributes.position.array,N=g.attributes.normal.array,C=g.attributes.teinte.array;let o=0;for(let i=0;i<tris.length;i+=3){const a=V(tris[i]),b=V(tris[i+1]),c=V(tris[i+2]),n=nor(cross(sub(b,a),sub(c,a)));for(const [q,k] of[[a,i],[b,i+1],[c,i+2]]){P.set(q,o);N.set(n,o);C.set(te[k],o);o+=3}}g.setDrawRange(0,o/3);for(const k of['position','normal','teinte'])g.attributes[k].needsUpdate=true};
function plie(p,o,trem,r=1){const ph=[],w=p.to/NB;for(let k=0;k<NB;k++){const d=(NB-1-k)/NB*.55;let a=ss(d,d+.45,o)*1.475;a+=trem*(.10*Math.sin(U.t.value*9+k*1.7)+.13)*(k/NB);ph.push(cl(a,0,1.475))}
 const us=[0],hs=[0];ph.forEach((a,k)=>{us.push(us[k]+Math.cos(a)/NB*r);hs.push(Math.max(0,hs[k]+(k%2?-1:1)*Math.sin(a)*w*.62*r))});
 const pt=(k,j)=>{const a=ph[Math.min(k,NB-1)],z=(j%2?1:-1)*.034*Math.sin(a)*(k/NB*.6+.4)*(k?r:0);return add(p.sur(cl(us[k]+z,0,1),j/RG),p.nrm(us[k]),hs[k])};
 const tr=[],te=[];for(let k=0;k<NB;k++)for(let j=0;j<RG;j++){const a=pt(k,j),b=pt(k+1,j),c=pt(k+1,j+1),d=pt(k,j+1),f=Math.sin(ph[k]);const t0=[1-.72*f*(k%2?0:1),f,k%2?1:.2],t1=[1-.72*f*(k%2?1:0),f,k%2?.2:1];if((j+k)%2){tr.push(a,b,c,a,c,d);te.push(t0,t1,t1,t0,t1,t0)}else{tr.push(a,b,d,b,c,d);te.push(t0,t1,t0,t1,t1,t0)}}ecrit(p.g,tr,te)}
/* la poussière aspirée */
const NF=130,gF=new THREE.BufferGeometry();for(const n of['position','teinte'])gF.setAttribute(n,new THREE.BufferAttribute(new Float32Array(NF*18),3).setUsage(THREE.DynamicDrawUsage));let filets;
function poussiere(f){filets.visible=f>.01;if(!filets.visible)return;const P=gF.attributes.position.array,C=gF.attributes.teinte.array;for(let i=0;i<NF;i++){const h=k=>hz(i*5.3+k),v=.55+.5*h(1),u0=(U.t.value*v+h(2))%1,c0=Math.floor(U.t.value*v+h(2))%997,g=k=>hz(i*2.7+k+c0*1.9);const a=[-.45+1.6*g(1),.5+.75*g(2),3.8-.5*g(3)],b=[a[0]*.8+.05,a[1]*.7+.05,3.1],c=[.12+(g(4)-.5)*.8,.32,2.9],d=[.05+(g(5)-.5)*.5,.1,4.3];
  const p=bez(a,b,c,d,u0*u0),q=bez(a,b,c,d,Math.pow(cl(u0-.045),2));let dx=p[0]-q[0],dy=p[1]-q[1];const l=Math.hypot(dx,dy)||1,s=2.1*p[2]/1700;const n=[-dy/l*s,dx/l*s,0];const I=f*ss(0,.15,u0)*(1-ss(.9,1,u0))*(.35+.6*h(3));
  [[add(p,n),I,1],[add(p,n,-1),I,-1],[add(q,n,-1),0,-1],[add(p,n),I,1],[add(q,n,-1),0,-1],[add(q,n),0,1]].forEach(([z,I,e],k)=>{P.set(V(z),(i*6+k)*3);C.set([I,e,I?1:0],(i*6+k)*3)})}gF.attributes.position.needsUpdate=gF.attributes.teinte.needsUpdate=true}
let fEspace;const m4=new THREE.Matrix4(),qr=new THREE.Quaternion(),v3=p=>new THREE.Vector3(...V(p)),v3a=new THREE.Vector3(),v3b=new THREE.Vector3(),v3s=new THREE.Vector3();
function image(e){if(!R)return;R.info.reset();   /* sans cela, three ne renvoie pas les formes qui bougent à la carte graphique */
 U.t.value=e.t;for(const k of['rest','eclat','onde','joint','mur'])U[k].value=e[k]||0;U.zoomP.value=e.zoomP||1;U.pl.value.set(...e.pl);U.incl.value.set(...(e.incl||[0,0]));U.deriv.value.set(...(e.deriv||[0,0]));U.oeil.value.set(...(e.oeil||[0,0]));
 const dim=e.dim||0;U.autre.value=dim?(e.boum>0?1:ss(0,.35,e.ouvert)):0;U.dim.value=dim||1;U.ouvert.value=e.ouvert*(1+(e.lueur||0));uT.tete.value=e.tete||0;uT.garde.value=e.garde||0;uT.fente.value=e.fente||0;arete.visible=e.tete>0||e.fente>0;
 if(e.palette){const p=e.palette;for(const k of['pa1','pa2','pa3','pa4','neA','neB','ciel'])U[k].value.set(...p[k]);U.anneau.value=p.anneau}
 const boum=e.boum||0,suc=e.succion||0,decolle=boum>0||e.ouvert>0||e.trem>0;
 /* après l'explosion, le papier plié rentre dans le bord de la hotte (et en ressort quand elle se rebâtit) */
 const plis=1-ss(.9,1.7,boum);for(const p of PANS){p.m.visible=plis>0;if(plis>0)plie(p,e.ouvert,e.trem||0,plis)}
 const tr=[],te=[],PR=.24;if(decolle){const bo=[...TT,...[...BB].reverse()];for(let i=0;i<8;i++){const a=bo[i],b=bo[(i+1)%8],a2=add(a,[0,0,PR]),b2=add(b,[0,0,PR]);tr.push(...quad(a,b,b2,a2));te.push([1,1,0],[1,1,0],[.1,1,0],[1,1,0],[.1,1,0],[.1,1,0])}}
 const der=e.derive||[0,0];
 for(const m of MORC){let p=m.c,ang=0,vol=0,man=false,sc=1,ar=0;const T=suc-m.dep;
  if(boum>0){const d=.10*lon(sub(m.c,M))+.05*hz(m.i),b=Math.max(0,boum-d);if(b>0){man=true;vol=ss(0,.12,b);p=add(m.c,m.ve,2.9*b*(1+.35*b));p=add(p,[0,.5*b*b,0]);ang=m.ro*b*1.6}}
  else if(T>0){man=T>.10;const u=cl((T-.55)/1.65);if(T<.55){const k=T/.55;ang=.07*k*Math.sin(T*44+m.i);p=add(m.c,[0,0,-.035*k]);vol=.4*k;ar=k*.8}
   else if(T<2.2){const s=Math.pow(u,1.75);p=bez(add(m.c,[0,0,-.035]),m.p1,m.p2,m.p3,s);vol=.4+.6*ss(0,.25,u);ang=m.ro*s*.55;ar=.8*(1-u);sc=1+(m.k==='c'?.5:0)*ss(.7,1,u)}
   else{const k=T-2.2,g=ss(0,3,k);p=mix(m.p3,m.p4,1-Math.exp(-k*.75));p=[p[0]+g*(der[0]*p[2]*.05*(.5+m.h)+.10*Math.sin(e.t*.11+m.i)),p[1]+g*(der[1]*p[2]*.03+.06*Math.sin(e.t*.13+m.i*1.7)),p[2]];vol=1;sc=m.k==='c'?1.5:1.;ang=m.ro*(.55+.10*k+.10*(e.tour||0))}}
  else if(e.seul&&e.seul.i===m.i){const k=e.seul.k,b=Math.sin(Math.PI*k);man=k>.02&&k<.985;vol=ss(0,.15,b);p=[m.c[0]+.10*b*Math.sin(k*5),m.c[1]+.05*b*Math.sin(k*7),MUR-.55*Math.pow(b,1.4)];ang=6.28318*ss(.12,.88,k)*(m.ro>0?1:-1);ar=.7*(1-b);sc=1+.25*b}
  const vis=man&&p[2]>.6&&boum<4;m.trou.visible=man;m.f.visible=(T>0||boum>0||man)&&boum<4&&p[2]<MUR+.05&&p[2]>.6;m.d.visible=vis&&p[2]>3.2;m.u.vol.value=vol;m.u.arete.value=ar;
  if(vis||m.f.visible){qr.setFromAxisAngle(v3a.set(...m.ax),ang);m4.compose(v3b.set(...V(p)),qr,v3s.set(sc,sc,sc));m.f.matrix.copy(m4);m.d.matrix.copy(m4)}
  m.man=man}
 for(const m of MORC)if(m.man)for(let k=0;k<m.bo.length;k++){const v=m.vo[k];if(v>=0&&MORC[v].man)continue;const a=[...m.bo[k][0],MUR],b=[...m.bo[k][1],MUR];tr.push(...quad(a,b,add(b,[0,0,.07]),add(a,[0,0,.07])));te.push([1,0,0],[1,0,0],[.1,0,0],[1,0,0],[.1,0,0],[.1,0,0])}
 if(tr.length)ecrit(gCadre,tr,te);cadre.visible=tr.length>0;poussiere(e.filets||0);
 const vu=tr.length>0;fEspace.visible=vu&&!dim;if(window.DIMS)DIMS.anime(e,vu);
 const v=e.voeu;if(v&&v.nom){prenom(v.nom);uV.encre.value.set(...(v.encre||[1.,.93,.78]))}uV.force.value=v?v.force||0:0;uV.ecrit.value=v?v.ecrit||0:0;uV.fo.value=v?v.fo||0:0;voeu.visible=!!v;if(v&&v.p)uV.tetev.value.set(...v.p,...v.d);
 rend(e)}
/* ---------- rendu en haute dynamique, halos, puis l'écran ---------- */
let rt=null,ld=[],nv=[],arete,voeu;const camF=new THREE.OrthographicCamera(-1,1,1,-1,0,1),scF=new THREE.Scene(),mF=new THREE.Mesh(PLEIN);mF.frustumCulled=false;scF.add(mF);
const VF='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',brut=(fs,u)=>new THREE.ShaderMaterial({vertexShader:VF,fragmentShader:'precision highp float;varying vec2 u;'+fs,uniforms:u,depthTest:false,depthWrite:false});
const mBas=brut(`uniform sampler2D a;uniform vec2 px;uniform float seuil;vec3 s(vec2 d){vec3 c=min(texture2D(a,u+d*px).rgb,vec3(14.));if(seuil>0.){float l=max(c.r,max(c.g,c.b));c*=smoothstep(seuil,seuil+.75,l);}return c;}
void main(){vec3 c=s(vec2(0))*.125;c+=(s(vec2(-2,2))+s(vec2(2,2))+s(vec2(-2,-2))+s(vec2(2,-2)))*.03125;c+=(s(vec2(0,2))+s(vec2(-2,0))+s(vec2(2,0))+s(vec2(0,-2)))*.0625;c+=(s(vec2(-1,1))+s(vec2(1,1))+s(vec2(-1,-1))+s(vec2(1,-1)))*.125;gl_FragColor=vec4(c,1.);}`,{a:{value:null},px:{value:new THREE.Vector2()},seuil:{value:0}});
const mHaut=brut(`uniform sampler2D a,b;uniform vec2 px;uniform float k;void main(){vec3 c=texture2D(a,u).rgb*4.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){if(x==0&&y==0)continue;c+=texture2D(a,u+vec2(x,y)*px).rgb*(x==0||y==0?2.:1.);}gl_FragColor=vec4(texture2D(b,u).rgb+c/16.*k,1.);}`,{a:{value:null},b:{value:null},px:{value:new THREE.Vector2()},k:{value:.9}});
const mFin=brut(`uniform sampler2D a,b,m;uniform float clarte,halo,nuit;
vec3 courbe(vec3 c){vec3 x=max(c,0.);vec3 y=mix(x,.72+(1.-exp(-(x-.72)/.34))*.28,step(.72,x));float l=max(x.r,max(x.g,x.b));return mix(y,vec3(1.),.35*smoothstep(1.3,5.,l));}
void main(){vec3 c=texture2D(a,u).rgb+texture2D(b,u).rgb*halo;c=courbe(c*clarte);float f=smoothstep(1.,.93,u.x)*smoothstep(0.,.075,u.y);c*=f*f*(3.-2.*f)*texture2D(m,u).r*nuit;gl_FragColor=vec4(c,sqrt(dot(c,vec3(.299,.587,.114))));}`,{a:{value:null},b:{value:null},m:{value:null},clarte:{value:1},halo:{value:.5},nuit:{value:1}});
/* La netteté, une fois les couleurs finales connues. mLisse : suit chaque bord contrasté sur sa longueur et refait le demi-ton qui manque (les lumières fortes gardent des marches d'escalier
   même avec l'anticrénelage de la carte graphique). mAgrandit : quand l'image est calculée plus petite que l'écran, elle est agrandie par courbes et raffermie, au lieu d'être étirée par le navigateur. */
const TRAME='float hz(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}vec3 trame(vec3 c){return c+(hz(gl_FragCoord.xy)-.5)/255.*step(.004,c.r+c.g+c.b);}';
const mLisse=brut(`uniform sampler2D a;uniform vec2 px;uniform float fin;${TRAME}float L(vec2 p){return textureLod(a,p,0.).a;}
void main(){vec4 m=textureLod(a,u,0.);float M=m.a,N=L(u+vec2(0,px.y)),S=L(u-vec2(0,px.y)),E=L(u+vec2(px.x,0)),O=L(u-vec2(px.x,0));float hi=max(M,max(max(N,S),max(E,O))),lo=min(M,min(min(N,S),min(E,O))),co=hi-lo;vec3 c=m.rgb;
 if(co>max(.030,hi*.09)){float NE=L(u+px),SO=L(u-px),SE=L(u+vec2(px.x,-px.y)),NO=L(u+vec2(-px.x,px.y));
  float hor=abs(NO+SO-2.*O)+2.*abs(N+S-2.*M)+abs(NE+SE-2.*E),ver=abs(NO+NE-2.*N)+2.*abs(O+E-2.*M)+abs(SO+SE-2.*S);bool H=hor>=ver;
  float l1=H?S:O,l2=H?N:E,g1=l1-M,g2=l2-M,pas=H?px.y:px.x;bool un=abs(g1)>=abs(g2);float g=.25*max(abs(g1),abs(g2)),mo;if(un){pas=-pas;mo=.5*(l1+M);}else mo=.5*(l2+M);
  vec2 v=u;if(H)v.y+=pas*.5;else v.x+=pas*.5;vec2 of=H?vec2(px.x,0):vec2(0,px.y);vec2 p1=v-of,p2=v+of;float e1=L(p1)-mo,e2=L(p2)-mo;bool a1=abs(e1)>=g,a2=abs(e2)>=g;
  for(int i=0;i<9&&!(a1&&a2);i++){float s=i<4?1.:i<6?2.:4.;if(!a1){p1-=of*s;e1=L(p1)-mo;a1=abs(e1)>=g;}if(!a2){p2+=of*s;e2=L(p2)-mo;a2=abs(e2)>=g;}}
  float d1=H?u.x-p1.x:u.y-p1.y,d2=H?p2.x-u.x:p2.y-u.y;bool pr=d1<d2;float dm=min(d1,d2),k=.5-dm/(d1+d2);bool ce=M<mo;k=((pr?e1:e2)<0.)!=ce?k:0.;
  float av=(2.*(N+S+E+O)+NE+SO+SE+NO)/12.,so=clamp(abs(av-M)/co,0.,1.);so=so*so*(3.-2.*so);k=max(k,so*so*.30);vec2 w=u;if(H)w.y+=k*pas;else w.x+=k*pas;c=textureLod(a,w,0.).rgb;}
 gl_FragColor=vec4(fin>.5?trame(c):c,1.);}`,{a:{value:null},px:{value:new THREE.Vector2()},fin:{value:1}});
const mAgrandit=brut(`uniform sampler2D a;uniform vec2 px;uniform float force;${TRAME}vec3 T(vec2 p){return textureLod(a,p,0.).rgb;}
void main(){vec2 s=u/px,c=floor(s-.5)+.5,f=s-c;vec2 w0=f*(-.5+f*(1.-.5*f)),w1=1.+f*f*(-2.5+1.5*f),w2=f*(.5+f*(2.-1.5*f)),w3=f*f*(-.5+.5*f),w=w1+w2,m=c+w2/w;vec2 p0=(c-1.)*px,p1=m*px,p3=(c+2.)*px;
 vec3 r=T(vec2(p1.x,p0.y))*w.x*w0.y+T(vec2(p0.x,p1.y))*w0.x*w.y+T(p1)*w.x*w.y+T(vec2(p3.x,p1.y))*w3.x*w.y+T(vec2(p1.x,p3.y))*w.x*w3.y;r/=w.x*w0.y+w0.x*w.y+w.x*w.y+w3.x*w.y+w.x*w3.y;
 vec3 A=T(c*px),B=T((c+vec2(1,0))*px),C=T((c+vec2(0,1))*px),D=T((c+1.)*px),lo=min(min(A,B),min(C,D)),hi=max(max(A,B),max(C,D)),fl=.25*(T(u+vec2(px.x,0))+T(u-vec2(px.x,0))+T(u+vec2(0,px.y))+T(u-vec2(0,px.y)));
 r+=(r-fl)*force;vec3 ma=(hi-lo)*.12;gl_FragColor=vec4(trame(clamp(r,max(lo-ma,0.),hi+ma)),1.);}`,{a:{value:null},px:{value:new THREE.Vector2()},force:{value:.35}});
function passe(m,cible){mF.material=m;R.setRenderTarget(cible);R.render(scF,camF)}
function rend(e){R.setRenderTarget(rt);R.setClearColor(0,1);R.clear(true,true,true);R.render(S,cam);
 mBas.uniforms.seuil.value=.98;mBas.uniforms.a.value=rt.texture;mBas.uniforms.px.value.set(1/rt.width,1/rt.height);passe(mBas,nv[0].a);mBas.uniforms.seuil.value=0;for(let i=1;i<nv.length;i++){mBas.uniforms.a.value=nv[i-1].a.texture;mBas.uniforms.px.value.set(1/nv[i-1].a.width,1/nv[i-1].a.height);passe(mBas,nv[i].a)}
 let d=nv[nv.length-1].a;for(let i=nv.length-2;i>=0;i--){mHaut.uniforms.a.value=d.texture;mHaut.uniforms.b.value=nv[i].a.texture;mHaut.uniforms.px.value.set(1/d.width,1/d.height);passe(mHaut,nv[i].b);d=nv[i].b}
 mFin.uniforms.a.value=rt.texture;mFin.uniforms.b.value=d.texture;mFin.uniforms.nuit.value=e.nuit??1;passe(mFin,ld[0]);
 const p=mLisse.uniforms,gr=ld.length>1;p.a.value=ld[0].texture;p.px.value.set(1/LARG,1/HAUTEUR);p.fin.value=gr?0:1;passe(mLisse,gr?ld[1]:null);if(gr){const g=mAgrandit.uniforms;g.a.value=ld[1].texture;g.px.value.set(1/LARG,1/HAUTEUR);passe(mAgrandit,null)}}
/* l'image fait 16 x 9 unités ; sur un écran plus allongé elle prend toute la largeur */
function boite(){const w=innerWidth,h=innerHeight,b=w/h>1.84?w*9/16:h;return{w,h:b,y:(h-b)/2,haut:4.5-4.5*h/b,bas:4.5+4.5*h/b}}
/* Quand la carte graphique peine : d'abord moins de lissage, puis seulement un peu moins de points calculés. L'image envoyée à l'écran garde toujours tous ses points (2560 de large au plus). */
const NIV=[[1,4],[1,2],[.88,2],[.78,2],[.70,2],[.62,0]];
function taille(){if(!R)return;const bo=boite();cv.style.top=bo.y+'px';cv.style.height=bo.h+'px';const vrai=innerWidth*(devicePixelRatio||1),pair=v=>Math.max(2,Math.round(v)),W0=Math.max(320,Math.min(leger?1280:2560,vrai)),w=pair(Math.max(320,Math.min(leger?1280:1920,vrai)*finesse)),h=pair(w*bo.h/bo.w),L=pair(W0),l=pair(W0*bo.h/bo.w);if(w===LARG&&h===HAUTEUR&&cv.width===L&&cv.height===l)return;LARG=w;HAUTEUR=h;R.setSize(L,l,false);if(rt)rt.dispose();for(const x of ld)x.dispose();
 const o={type:THREE.HalfFloatType,format:THREE.RGBAFormat,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter};rt=new THREE.WebGLRenderTarget(w,h,{...o,stencilBuffer:true,depthBuffer:true,samples:leger?0:anti});ld=(L===w&&l===h?[0]:[0,1]).map(()=>new THREE.WebGLRenderTarget(w,h,{...o,depthBuffer:false}));for(const n of nv){n.a.dispose();n.b.dispose()}nv=[];for(let i=0,a=w,b=h;i<6;i++){a=Math.max(2,a>>1);b=Math.max(2,b>>1);const f=()=>new THREE.WebGLRenderTarget(a,b,{...o,depthBuffer:false});nv.push({a:f(),b:f()})}}
/* le bruit fractal périodique : 7 octaves, 16 cases, quatre tirages ; assez fin pour ne pas montrer ses facettes une fois agrandi */
function cuitBruit(){const n=leger?1024:2048,r=new THREE.WebGLRenderTarget(n,n,{type:THREE.HalfFloatType,format:THREE.RGBAFormat,wrapS:THREE.RepeatWrapping,wrapT:THREE.RepeatWrapping,minFilter:THREE.LinearMipmapLinearFilter,magFilter:THREE.LinearFilter,generateMipmaps:true,depthBuffer:false});
 passe(brut(`float h(vec2 p,float g){vec3 q=fract(vec3(p.xyx)*.1031+g*.137);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}float b(vec2 p,float n,float g){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);vec2 j=mod(i+1.,n);i=mod(i,n);return mix(mix(h(i,g),h(vec2(j.x,i.y),g),f.x),mix(h(vec2(i.x,j.y),g),h(j,g),f.x),f.y);}
 float f(vec2 p,float g){float s=0.,a=.5,n=16.;for(int i=0;i<7;i++){s+=a*b(p*n,n,g+float(i)*3.);p+=.37/n*0.;n*=2.;a*=.5;}return s;}void main(){gl_FragColor=vec4(f(u,1.),f(u,2.),f(u,4.),f(u,7.));}`,{}),r);r.texture.anisotropy=8;U.nT.value=r.texture}
async function init(c,o={}){cv=c;leger=!!o.leger;R=new THREE.WebGLRenderer({canvas:c,antialias:false,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:!!o.garde});if(!R.capabilities.isWebGL2)throw Error('webgl');R.autoClear=false;R.outputEncoding=THREE.LinearEncoding;R.setPixelRatio(1);R.localClippingEnabled=true;R.info.autoReset=false;
 cuitBruit();uV.tx.value=new THREE.CanvasTexture(cT);tM=new THREE.CanvasTexture(cM);mFin.uniforms.m.value=tM;taille();
 fEspace=maille(PLEIN,mat(VS_FOND,FS_ESPACE,Object.assign({depthTest:false,depthWrite:false},PAREIL)),2);arete=maille(PLEIN,mat(VS_Q,FS_ARETE,Object.assign({depthTest:false},ADD),uT),8);
 filets=maille(gF,mat(`attribute vec3 teinte;varying vec3 C;void main(){C=teinte;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,`precision highp float;varying vec3 C;void main(){gl_FragColor=vec4(C.x*(1.-C.y*C.y)*smoothstep(1.,.72,C.z)*1.25*vec3(.7,.85,1.),1.);}`,Object.assign({depthTest:false},ADD)),7);
 voeu=maille(PLEIN,mat(VS_Q,FS_VOEU,Object.assign({depthTest:false},ADD,{blendDst:THREE.OneMinusSrcAlphaFactor}),uV),9);prenom('★');construit();if(window.DIMS)DIMS.init({R,S,U,X,cam,PAREIL,ADD,maille,mat,geo,V,v3,add,sub,mix,nor,lon,cross,cl,ss,hz,PLEIN,MUR,M,ecran,leger,VS_FOND,passe,brut})}
cale(DEFAUT,true);
return{init,image,cale,boite,taille,ecran,homog,hap,joints,vitre,robot,meuble,prenom,masque,NOMS,DEFAUT,W,H,uV,get morceaux(){return MORC},get calage(){return calage},get info(){return R&&R.info},get finesse(){return finesse},set finesse(v){finesse=v;taille()},get niveau(){return niveau},set niveau(n){niveau=cl(n,0,NIV.length-1);[finesse,anti]=NIV[niveau];LARG=0;taille()},niveaux:NIV.length,set clarte(v){mFin.uniforms.clarte.value=v},get taille_(){return[LARG,HAUTEUR]},get gl(){return R&&R.getContext()},get R(){return R},ajoute(o){X.add(o)},outils:{V,add,sub,mix,nor,cl,ss,hz,lon}}})();
