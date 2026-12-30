/* La hotte qui n'existe plus : les nuanceurs communs. Repère des calculs : x à droite, y vers le bas, z vers le fond, l'oeil (le projecteur) à l'origine.
   nT est un bruit fractal périodique calculé une fois au départ (monde.js) : un seul accès remplace six octaves. */
'use strict';
const GL_BRUIT=`
precision highp float;
uniform sampler2D nT;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec4 fb4(vec2 p){return texture2D(nT,p*.0625);}
float fbm(vec2 p){return texture2D(nT,p*.0625).r;}
float fbd(vec2 p){return texture2D(nT,p*.0625).r+(texture2D(nT,p*.5+.37).g-.5)*.14;}
/* le même bruit, agrandi sans facettes : spline cubique en quatre lectures. À prendre dès qu'une case du bruit couvre plus d'un point de l'écran. */
vec4 doux(vec2 u){vec2 n=vec2(textureSize(nT,0)),s=u*n-.5,f=fract(s),i=s-f;vec2 f2=f*f,f3=f2*f,g=1.-f;vec2 a=g*g*g/6.,d=f3/6.,b=(4.-6.*f2+3.*f3)/6.,c=1.-a-b-d;vec2 x=a+b,y=c+d;vec2 p=(i-.5+b/x)/n,q=(i+1.5+d/y)/n;
 return (textureLod(nT,vec2(p.x,p.y),0.)*x.x+textureLod(nT,vec2(q.x,p.y),0.)*y.x)*x.y+(textureLod(nT,vec2(p.x,q.y),0.)*x.x+textureLod(nT,vec2(q.x,q.y),0.)*y.x)*y.y;}
float fbq(vec2 p){return doux(p*.0625).r;}
float fbs(vec2 p){return doux(p*.0625).r+(texture2D(nT,p*.5+.37).g-.5)*.14;}
/* le bruit sur une boule : les pas (gx, gy) sont donnés, donc pas de couture ni de fourmis au bord ; doux de près, filtré de loin */
float fbg(vec2 p,vec2 gx,vec2 gy){float e=max(dot(gx,gx),dot(gy,gy)),k=smoothstep(.12,.7,e*16384.),s=0.,z=0.;
 if(k<1.)s=doux(p*.0625).r;if(k>0.)s=mix(s,textureGrad(nT,p*.0625,gx*.0625,gy*.0625).r,k);
 k=smoothstep(.12,.7,e*1048576.);if(k<1.)z=doux(p*.5+.37).g;if(k>0.)z=mix(z,textureGrad(nT,p*.5+.37,gx*.5,gy*.5).g,k);return s+(z-.5)*.14;}
float caustique(vec2 p,float T){float s=0.;for(int k=0;k<2;k++){vec2 q=p*(k==0?1.:1.63)+vec2(k)*7.;q+=.22*vec2(sin(q.y*2.1+T*.9),cos(q.x*1.9-T*.8));vec2 i=floor(q),f=fract(q);float a=9.,b=9.;
 for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),o=h22(i+g);o=.5+.42*sin(T*.9+6.283*o);float d=length(g+o-f);if(d<a){b=a;a=d;}else if(d<b)b=d;}
 s+=pow(clamp(1.-(b-a)*1.1,0.,1.),5.)*(.35+.9*bruit(p*.9+T*.3));}return s;}
`;
/* la lumière que le monde d'en face envoie sur la cuisine ; autre : 1 quand on est dans une autre dimension, dim : 1 océan, 2 lave, 3 forêt, 4 horloge */
const COMMUN=GL_BRUIT+`
uniform float t,rest,ouvert,autre,dim,eclat,onde,mur;uniform vec3 M,ciel;
vec3 lueurDim(vec3 p,float f,float r){vec2 w=p.xy+p.z*vec2(.6,0.);float loin=1.2/(1.+r*r*.9);
 if(dim<1.5)return vec3(.05,.55,.62)*(.13+.72*caustique(w*4.2,t*1.3))*loin;
 if(dim<2.5){float v=.72+.28*fbm(vec2(t*1.7,3.))+.35*(fbm(w*1.3+vec2(0.,t*.6))-.5);return vec3(1.,.33,.06)*(.16+.62*smoothstep(-.3,1.,p.y))*v*loin;}
 if(dim<3.5){float o=smoothstep(.42,.62,fbm(w*2.1+vec2(.18*sin(t*.4),t*.05)));return (vec3(1.,.74,.34)*o*.42+vec3(.04,.20,.17))*loin;}
 vec2 q=w-vec2(.3,.1);float a=atan(q.y,q.x),rr=length(q);float roue=smoothstep(.0,.25,sin(a*6.+t*.22))*smoothstep(.12,.16,rr)*smoothstep(1.4,.5,rr);return vec3(1.,.62,.26)*(.16+.75*roue)*loin;}
vec3 lumiere(vec3 p,vec3 n,float base){
 vec3 L=vec3(1.,.93,.84)*(base<.5?mur*base*2.:rest*base);
 vec3 d=M-p;float r=length(d);d/=r;
 float f=(.25+.75*max(dot(n,d),0.))/(1.+r*r*2.2);
 L+=ouvert*(1.-autre)*f*(base<.5?1.5:1.)*(ciel+vec3(.9,.45,.16)*.30*max(0.,.6-d.x));
 if(autre>.01)L+=autre*lueurDim(p,f,r);
 float rr=length(p-M);L+=eclat*vec3(1.,.97,.92)*1.5/(1.+rr*rr*1.5);
 L+=vec3(.75,.9,1.)*1.6*exp(-pow((rr-onde)*7.,2.))*step(.01,onde)*exp(-onde*1.1);
 return L;}
vec3 teinteDim(){return dim<1.5?vec3(.35,.8,.85):dim<2.5?vec3(1.,.52,.30):dim<3.5?vec3(.75,.92,.62):vec3(1.,.80,.54);}
`;
const VS_POS=`varying vec3 P;varying vec3 N;attribute vec3 teinte;varying vec3 C;void main(){vec4 w=modelMatrix*vec4(position,1.);P=vec3(w.x,-w.y,-w.z);vec3 n=normalize(mat3(modelMatrix)*normal);N=vec3(n.x,-n.y,-n.z);C=teinte;gl_Position=projectionMatrix*viewMatrix*w;}`;
/* plein cadre, avec la direction du regard */
const VS_FOND=`varying vec3 D;uniform mat4 inv;void main(){vec4 w=inv*vec4(position.xy,0.,1.);D=w.xyz/w.w;gl_Position=vec4(position.xy,0.,1.);}`;
/* l'espace. Tout y est calculé d'un bloc, donc sans l'anticrénelage de la carte graphique : chaque bord (planète, lune, Terre, anneaux) calcule ici sa propre couverture, au point près. */
const FS_ESPACE=COMMUN+`varying vec3 D;uniform vec2 pl,incl,deriv;uniform float zoomP;uniform vec3 pa1,pa2,pa3,pa4,neA,neB;uniform float anneau;
vec3 etoiles(vec2 p){vec3 c=vec3(0);for(int k=0;k<4;k++){float g=k==0?26.:k==1?48.:k==2?85.:150.;vec2 q=(p+deriv*(k==0?.10:k==1?.06:k==2?.03:.02))*g+float(k)*31.7;vec2 i=floor(q),f=fract(q)-.5;vec2 h=h22(i);float m=h21(i+9.1);
  if(m>(k==0?.80:k==1?.72:.62)){vec2 o=(h-.5)*.6;float d=length(f-o)/g*1700.;float s=(k==0?2.3:k==1?1.5:k==2?1.0:.75)*(.7+.6*h.x);float sc=.75+.25*sin(t*(1.+3.*h.y)+h.x*40.);
   vec3 te=mix(vec3(.65,.8,1.),vec3(1.,.82,.6),step(.7,h.y));float bo=smoothstep(.5,.34,max(abs(f.x),abs(f.y)));c+=te*sc*exp(-d*d/(s*s))*(k==0?2.2:k==3?.8:1.4);if(k==0&&m>.93){vec2 e=abs(f-o)/g*1700.;c+=te*sc*.9*bo*(exp(-e.x*1.6-e.y*.13)+exp(-e.y*1.6-e.x*.13));}}}
 return c;}
/* une boule vue par le regard d : b = où passe le regard, dm = à quelle distance du centre, k = part du point couverte, n = la normale (ramenée au bord juste après lui) */
struct Boule{float b,dm,k,h;vec3 n;};
Boule boule(vec3 d,vec3 c,float r,float px){Boule o;o.b=dot(c,d);vec3 v=d*o.b-c;o.dm=length(v);o.k=o.b>0.?clamp((r-o.dm)/(px*o.b)+.5,0.,1.):0.;float s=min(o.dm,r*.9999);o.h=o.b-sqrt(r*r-s*s);o.n=normalize(v*(s/max(o.dm,1e-5))+d*(o.h-o.b));return o;}
/* les anneaux : les fines stries s'effacent avant de devenir plus petites qu'un point (e : ce que couvre un point, en rayons) */
float strie(float r,float f,float g,float e){return (bruit(vec2(r*f,g))-.5)*exp(-e*e*f*f*2.2);}
float dens(float r,float e){float x=(r-1.32)/1.03;if(x<-.05||x>1.05)return 0.;float n=.71+.45*strie(r,46.,3.,e)-.25*strie(r,120.,8.,e)+.16*strie(r,230.,5.,e);float a=smoothstep(0.,.06+e,x)*smoothstep(1.,.93-e,x);a*=1.-.92*smoothstep(.02+e,.0,abs(x-.62)-.022)*min(1.,.06/(.02+e));return anneau*clamp(a*n*(x<.62?1.:mix(1.,.72,smoothstep(.62,.63+e,x)))*(.55+.45*smoothstep(0.,.3,x)),0.,1.);}
/* les cratères de la lune : pente du sol, en deux tailles, jamais plus petits que trois points */
vec2 crateres(vec2 p,float e){vec2 g=vec2(0);for(int k=0;k<2;k++){float s=k==0?2.7:5.6;vec2 q=p*s+float(k)*7.7,i=floor(q),f=fract(q);for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 c=vec2(x,y),h=h22(i+c);float r=.16+.30*h21(i+c+3.3)*h.x;vec2 v=c+.2+.6*h-f;float l=length(v)/r;if(l<1.5)g+=normalize(v+1e-4)*smoothstep(1.2,3.4,r/(s*e))*(k==0?1.:.8)*(smoothstep(0.,.55,l)*smoothstep(1.05,.80,l)-.55*smoothstep(.85,1.05,l)*smoothstep(1.45,1.05,l));}}return g;}
void espace(vec3 d,float px,inout vec3 c){
 vec2 p=d.xy/d.z;
 vec2 q=p*3.1+deriv*.18+vec2(2.3,1.1);vec2 w=vec2(fbd(q+vec2(0,t*.012)),fbd(q+5.2));float n=fbd(q+2.4*w),n2=fbd(q*1.7+w*3.+9.);
 float voile=smoothstep(.44,.88,n);c=vec3(.004,.007,.02);
 c+=voile*mix(neA,neB,smoothstep(.44,.70,w.x))*1.25;c+=pow(voile,3.)*vec3(.35,.5,.75)*.8;c*=1.-.85*smoothstep(.42,.70,n2);
 float fil=pow(1.-abs(fbd(q*2.3+w*2.)-.5)*2.,14.);c+=voile*fil*mix(neB,neA,w.y)*.6;
 c+=etoiles(p)*(1.-.4*voile);
 vec3 sol=normalize(vec3(-.62,-.38,-.42));
 /* la Terre, en bas */
 {vec3 ce=normalize(vec3(.10+.05*sin(deriv.x*.6),.80,1.))*9.;float R=3.95;vec3 s2=normalize(vec3(-.35,-.8,-.05));Boule o=boule(d,ce,R,px);
  float al=max(o.dm-R,0.);vec3 nn=normalize(d*o.b-ce);float jour=smoothstep(-.35,.6,dot(nn,s2));c+=vec3(.18,.5,1.)*jour*(1.8*exp(-al*26.)+.45*exp(-al*7.));
  vec3 n=o.n,nr;{float a=t*.010;nr=vec3(n.x*cos(a)-n.z*sin(a),n.y,n.x*sin(a)+n.z*cos(a));}vec2 u=vec2(nr.x*3.4,nr.z*5.2+nr.y*1.5),gx=dFdx(u),gy=dFdy(u);
  if(o.k>0.){float cl=smoothstep(.45,.78,fbg(u*1.5+1.7*vec2(fbg(u*1.8,gx*1.8,gy*1.8),fbg(u*1.8+4.,gx*1.8,gy*1.8)),gx*2.2,gy*2.2));float te=smoothstep(.50,.58,fbg(u*.8+20.,gx*.8,gy*.8));
   vec3 su=mix(vec3(.01,.07,.26),mix(vec3(.10,.17,.07),vec3(.30,.24,.13),fbg(u*3.+7.,gx*3.,gy*3.)),te);float so=dot(n,s2),l=smoothstep(-.1,.9,so);vec3 hh=normalize(s2-d);float eau=pow(max(dot(n,hh),0.),60.)*(1.-te)*(1.-cl);su=mix(su,vec3(.95),cl*.9);float fr=pow(1.-max(dot(n,-d),0.),2.6);
   float gv=max(length(gx),length(gy))*70.;float ville=smoothstep(.60,.64,fbg(u*5.+3.,gx*5.,gy*5.))*te*pow(mix(bruit(u*70.),.5,smoothstep(.4,1.2,gv)),6.)*4.*smoothstep(.05,-.15,so);c=mix(c,su*l*1.25+eau*vec3(1.,.9,.7)*.9*l+vec3(1.,.7,.3)*ville+vec3(.2,.55,1.)*fr*1.6*l,o.k);}}
 /* la planète et ses anneaux */
 vec3 ce=normalize(vec3(pl.x,pl.y,1.))*10.;float R=.86*zoomP;vec3 ax=normalize(vec3(.30+incl.x,-.88,-.36+incl.y));Boule o=boule(d,ce,R,px);
 float ta=dot(ce,ax)/dot(d,ax);vec3 pa=d*ta;float ra=length(pa-ce)/R;vec2 gr=vec2(dFdx(ra),dFdy(ra));float da=ta>0.?dens(ra,min(length(gr)*.55,.5)):0.;
 vec3 an=vec3(0);if(da>0.){vec3 v=ce-pa;float m=dot(v,sol),q2=length(v-sol*m);float li=mix(1.,.05,smoothstep(R*1.03,R*.97,q2)*step(0.,m));float ton=bruit(vec2(ra*30.,1.));an=mix(pa1*.6+pa2*.4,pa3,ton)*li*1.15;}
 bool dev=ta<o.b;   /* cette partie de l'anneau passe devant la planète */
 if(!dev)c=mix(c,an,da);
 {vec3 nn=normalize(d*o.b-ce);c+=pa2*.42*exp(-max(o.dm-R,0.)*14./R)*smoothstep(-.3,.7,dot(nn,sol))*(1.-da)*(1.-o.k);}
 {vec3 n=o.n,pt=ce+n*R;float la=dot(n,ax);vec3 e1=normalize(cross(ax,vec3(0,0,1))),e2=cross(ax,e1);float lo=atan(dot(n,e1),dot(n,e2)),l2=lo+t*.05,lt=l2-floor(l2/6.28318)*6.28318;vec2 u=vec2(lt*2.5465,la*5.);
  vec2 dl=vec2(dFdx(lo),dFdy(lo));dl-=6.28318*floor(dl/6.28318+.5);vec2 gx=vec2(dl.x*2.5465,dFdx(la)*5.),gy=vec2(dl.y*2.5465,dFdy(la)*5.);
  if(o.k>0.){float po=smoothstep(.985,.80,abs(la));   /* aux pôles, les dessins s'effacent au lieu de se pincer */
   vec2 a=vec2(1.,3.),b0=vec2(2.,6.);vec2 tu=vec2(fbg(u*a,gx*a,gy*a),fbg(u*a+7.,gx*a,gy*a))-.5;tu+=.35*(vec2(fbg(u*b0+tu*3.,gx*b0,gy*b0),fbg(u*b0+tu*3.+5.,gx*b0,gy*b0))-.5);tu*=po;float y=la*6.5+tu.x*.85+.18*po*sin(lo*5.+t*.25+la*20.);
   float b=fbs(vec2(y*1.9,3.)+tu*.3),b2=bruit(vec2(y*5.5,9.));vec3 co=mix(pa1,pa2,smoothstep(.28,.70,b));co=mix(co,pa4,.55*smoothstep(.45,.8,b2));a=vec2(1.,7.);co=mix(co,pa3,.6*po*smoothstep(.62,.9,fbg(u*a+tu*4.,gx*a,gy*a)));a=vec2(4.,14.);co*=.88+.28*mix(.5,fbg(u*a+tu*9.,gx*a,gy*a),po);
   vec2 ov=(vec2(mod(l2+.6,6.283)-3.1,la+.33))*vec2(1.,2.3);float oo=length(ov);float ab=.5+.5*sin(oo*46.-atan(ov.y,ov.x)*2.+tu.x*9.);co=mix(co,pa1*mix(vec3(1.35,.8,.7),vec3(1.7,1.15,.95),ab*.5),smoothstep(.36,.22,oo));co=mix(co,pa3,.5*smoothstep(.05,.0,abs(oo-.36)));
   float l=dot(n,sol);float li=smoothstep(-.06,.85,l);
   float tr=dot(ce-pt,ax)/dot(sol,ax);if(tr>0.)li*=1.-.80*dens(length(pt+sol*tr-ce)/R,px*20./R);
   float bo=max(dot(n,-d),0.);co*=li*(.55+.55*pow(bo,.5))*1.3;co+=pa2*pow(1.-bo,3.)*.6*smoothstep(-.1,.5,l);c=mix(c,co,o.k);}}
 if(dev)c=mix(c,an,da);
 /* la lune */
 {float an2=t*.021;vec3 cl=ce*.8+vec3(-1.36*cos(an2),.12*sin(an2),-.9*sin(an2));Boule m=boule(d,cl,.17,px);m.k*=smoothstep(-.80,-.70,sin(an2));if(m.k>0.){vec3 n=m.n;vec2 s=n.xy/(1.+abs(n.z))*2.;float e=px*m.b/.17;vec2 cr=crateres(s,e);vec2 gx=vec2(e,0.)*4.,gy=gx.yx;float g=fbg(n.xy*4.+9.,gx,gy);
   vec3 nb=normalize(n+vec3(cr,0.)*.50*smoothstep(1.,.75,length(n.xy)));float l=smoothstep(-.05,.8,dot(nb,sol))*smoothstep(-.12,.12,dot(n,sol));c=mix(c,vec3(.62,.66,.72)*(.34+.95*g)*l*1.15,m.k);}}
}
void main(){vec3 w=normalize(vec3(D.x,-D.y,-D.z));float px=length(dFdx(w))*.5+length(dFdy(w))*.5;vec3 c=vec3(0);espace(w,px,c);c+=eclat*vec3(1.,.95,.9)*.9;gl_FragColor=vec4(c,1.);}`;
/* ---------- les décors calculés par Blender (outils/) : trois éclairages séparés, la profondeur, et l'oeil qui se déplace un peu ---------- */
const DECOR=COMMUN+`varying vec3 D;uniform sampler2D tA,tB,tC,tD,tM;uniform vec3 gain;uniform vec2 oeil,incl;
vec2 uvD(vec2 p){return vec2((p.x+.42)/.84,1.-(p.y+.20)/.62);}
/* tD.r : 1/profondeur, contours francs et élargis d'un point (pour avancer) ; tD.g : la même, adoucie (pour la brume) */
float disp(vec2 p){return texture2D(tD,uvD(p)).r;}
float prof(vec2 p){return texture2D(tD,uvD(p)).g;}
vec3 lisP(sampler2D s,vec2 p,float g){vec3 c=texture2D(s,uvD(p)).rgb;return c*c*g;}
/* avance le regard dans l'image en tenant compte de la profondeur : ce qui est près bouge plus. Quand le regard passe derrière un contour, l'image ne contient pas ce qu'il découvre :
   on y prolonge le fond en miroir, au lieu d'y étirer le bord de l'objet (c'est ce qui faisait des points autour des coraux). */
vec2 avance(vec2 p){int N=int(clamp(length(oeil)*480.,8.,40.));float s=.27,ds=.27/float(N);for(int i=0;i<N;i++){if(disp(p+oeil*s)>=s)break;s-=ds;}float a=s,b=s+ds;for(int i=0;i<6;i++){float m=.5*(a+b);if(disp(p+oeil*m)>=m)a=m;else b=m;}
 vec2 q=p+oeil*a,v=oeil/max(length(oeil),1e-5)*.0006;if(max(disp(q),disp(q-v))-a>.004){q=p+oeil*b+v;vec2 r=p+oeil*(2.*b-min(b,disp(q+v)))+v;if(disp(r)<b+.004)q=r;}return q;}
`;
const FS_LAVE=DECOR+`
vec3 braise(float h){return h<.0?vec3(0.):vec3(1.,.20,.02)*smoothstep(0.,.45,h)*1.1+vec3(1.,.42,.06)*smoothstep(.35,.8,h)*1.3+vec3(1.,.80,.35)*smoothstep(.72,1.,h)*2.2;}
void main(){vec3 w=normalize(vec3(D.x,-D.y,-D.z));vec2 p=w.xy/w.z;
 float pas=.55*length(dFdx(p));float ch=smoothstep(-.12,.3,p.y);p+=(vec2(fbm(p*22.+vec2(0,t*.9)),fbm(p*22.+vec2(7.,t*1.1)))-.5)*.0045*ch;
 vec2 q=avance(p);float dd=prof(q),z=1./max(dd,.012);vec3 X=vec3(q*z,z);vec2 m=texture2D(tM,uvD(q)).rg;
 float v1=.80+.35*fbm(vec2(t*.9,1.))+.25*(fbm(X.xz*.35+t*.12)-.5),v2=.75+.5*fbm(vec2(t*1.6,9.));
 vec3 a=lisP(tA,q,gain.x),b=lisP(tB,q,gain.y);vec3 c=a*v1*.62+b*.95;
 c*=mix(1.,.72,smoothstep(.0,-.1,q.y));
 /* fissures rougeoyantes dans la roche */
 float fi=pow(1.-abs(fbd(q*z*vec2(1.1,1.4)+z*.3)-.5)*2.,26.)*smoothstep(.55,.75,fbm(X.xz*.9+3.));c+=vec3(1.,.22,.03)*fi*1.4*(.6+.4*sin(t*.7+X.x*3.));
 if(m.x>.004){float zl=1.62/max(q.y,.006);vec2 u=vec2(q.x*zl,zl);float lo=smoothstep(26.,5.,zl);vec2 f=u*.55+vec2(.05*t,-.10*t);vec2 g=(doux((f*.55+t*.01)*.0625).rg-.5)*2.6;vec2 gx=vec2(zl*pas,0.),gy=vec2(q.x,1.)*zl*zl*.62*pas;float n=fbg(f*1.05+g*.55,gx*1.05,gy*1.05),n2=fbg(f*2.7-g*.8+t*.03,gx*2.7,gy*2.7);   /* au loin, filtré : sinon des tirets */
  float cr=abs(n-.5)*6.;float ch=pow(clamp(1.-cr,0.,1.),2.6)+.40*pow(clamp(1.-abs(n2-.5)*8.,0.,1.),3.);ch*=.62+.75*fbm(u*.25+t*.05);float pl=smoothstep(.56,.70,fbd(f*.5+3.));ch=mix(ch,.70+.25*n2,pl*.6);
  vec3 cro=vec3(.022,.012,.012)+vec3(.09,.025,.012)*n2;float bul=0.;{vec2 i=floor(u*1.3),r=fract(u*1.3)-.5;float h=h21(i+floor(t*.35+h21(i)*9.)*3.);float ph=fract(t*.35+h21(i)*9.);if(h>.86){float R=.30*ph;bul=smoothstep(.05,.0,abs(length(r)-R))*(1.-ph);}}
  vec3 l=mix(cro,braise(ch+bul),smoothstep(.10,.5,ch+bul));float hz=smoothstep(9.,45.,zl);l=mix(l,vec3(1.,.36,.07)*1.7,hz*.8);
  float ref=exp(-pow((u.x-2.35-.04*(zl-29.))/(1.0+.02*zl),2.))*smoothstep(10.,28.,zl);l+=vec3(1.,.55,.15)*ref*1.2*(.6+.8*n);c=mix(c,l,min(m.x*1.02,1.));}
 if(m.y>.004){float k=X.z<20.?4.:1.;vec2 u=vec2(X.x*1.9*k,X.y*.42*k);float n=fbd(u+vec2(0,-t*.85*sqrt(k)))*.6+fbd(u*vec2(2.6,1.)+vec2(4.,-t*1.5*sqrt(k)))*.55;c=mix(c,braise(clamp(n*1.28-.10,0.,1.15))*1.25*v2,min(m.y*1.02,1.));}
 /* fumée et brume, éclairées par la chute */
 float br=1.-exp(-max(z-4.,0.)*.026);float bo=fbs(vec2(q.x*5.+t*.03,q.y*7.+t*.10));vec3 fo=vec3(.42,.095,.022)*(.55+1.1*bo)+vec3(1.,.42,.10)*.55*exp(-pow((q.x-.085)*9.,2.))*smoothstep(.16,-.14,q.y);
 c=mix(c,fo*v2,br*(m.y>.5?.25:.80));c+=vec3(.55,.13,.03)*pow(bo,3.)*.5*smoothstep(.34,.0,q.y)*smoothstep(-.2,.0,q.y);
 c+=eclat*vec3(1.,.9,.75)*.9;gl_FragColor=vec4(max(c,0.),1.);}`;
const FS_FORET=DECOR+`
void main(){vec3 w=normalize(vec3(D.x,-D.y,-D.z));vec2 p=w.xy/w.z;vec2 q=avance(p);float dd=prof(q);
 /* le vent : les feuilles proches bougent un peu */
 {float h=smoothstep(.12,.18,dd)*(smoothstep(.05,-.05,q.y)+.45*smoothstep(.14,.26,q.y));q+=h*.0022*vec2(sin(t*1.3+q.x*31.+q.y*17.),.6*cos(t*1.7+q.x*23.));}
 float z=1./max(dd,.012);vec3 X=vec3(q*z,z);
 float nu=smoothstep(.25,.75,fbm(vec2(t*.05,2.)));float fe=.62+.75*fbm(X.xz*.8+vec2(.35*sin(t*.35),t*.06));
 vec3 a=lisP(tA,q,gain.x),b=lisP(tB,q,gain.y),c0=lisP(tC,q,gain.z);
 float pu=.72+.28*sin(t*.8+X.x*1.4+X.z*.9)+.25*sin(t*2.1+X.x*5.);
 vec3 c=a*mix(.8,1.6,nu)*fe*1.25+b*vec3(8.,8.6,7.6)*(.75+.5*fbm(X.xz*.5+t*.03))+c0*pu*2.0;
 /* brume : chaude vers le soleil, bleue dans l'ombre */
 vec2 ps=vec2(-.30,-.26);vec2 v=p-ps;float r=length(v),an=atan(v.y,v.x);float br=1.-exp(-max(z-6.,0.)*.052);float fu=fbs(vec2(q.x*4.-t*.02,q.y*7.+t*.008)+z*.05);
 vec3 fo=mix(vec3(.030,.115,.125),vec3(.78,.50,.20),exp(-r*4.4))*(.62+.75*fu);c=mix(c,fo,br*.92);
 /* rais de soleil */
 float ra=fbm(vec2(an*7.5,t*.045))*fbm(vec2(an*17.+3.,-t*.06));ra=smoothstep(.20,.46,ra);c+=vec3(1.,.74,.38)*ra*exp(-r*2.5)*(.25+.75*(1.-exp(-(z-4.)*.10)))*.62*mix(.55,1.25,nu);
 /* nappe de brume au sol */
 float na=smoothstep(.10,.23,q.y)*smoothstep(.36,.22,q.y)*smoothstep(5.,8.5,z);c=mix(c,vec3(.10,.24,.23)+c0*.3,na*.38*smoothstep(.35,.75,fbs(vec2(q.x*6.+t*.05,q.y*16.))));
 c+=eclat*vec3(1.,.97,.88)*.9;gl_FragColor=vec4(max(c,0.),1.);}`;
const FS_MER=DECOR+`uniform float jour;
void main(){vec3 w=normalize(vec3(D.x,-D.y,-D.z));vec2 p=w.xy/w.z;p+=.0016*vec2(sin(p.y*34.+t*.8),cos(p.x*29.-t*.7));vec2 q=avance(p);float dd=prof(q);
 {float h=smoothstep(.115,.16,dd)*smoothstep(.30,.12,q.y);q+=h*.0020*vec2(sin(t*.9+q.x*26.+q.y*12.),.35*cos(t*1.1+q.x*20.));}
 float z=1./max(dd,.012);vec3 X=vec3(q*z,z);
 vec3 a=lisP(tA,q,gain.x),b=lisP(tB,q,gain.y),c0=lisP(tC,q,gain.z);vec3 eau=exp(-vec3(.21,.045,.026)*(z*.72+max(X.y+2.5,0.)*.5));
 float ca=caustique(X.xz*1.15+X.y*vec2(.45,.2),t*.95);vec3 c=(a*(.22+.95*ca)*1.15+b*2.3)*eau+c0*(.72+.28*sin(t*.9+X.x*2.+X.z))*.85*exp(-vec3(.09,.03,.022)*z);
 float y=clamp((p.y+.12)/.46,0.,1.);vec3 fo=mix(vec3(.05,.50,.60),vec3(.0,.055,.16),pow(y,.62));float br=1.-exp(-max(z-3.5,0.)*.058);c=mix(c,fo,br);
 float an=atan(p.x+.09,p.y+.42);float r=fbm(vec2(an*15.+t*.16,t*.09))*fbm(vec2(an*31.-t*.2,4.+t*.07));r=smoothstep(.17,.44,r);c+=vec3(.30,.88,.82)*r*.75*(1.-y)*(1.-y)*(.3+.7*br);
 for(int k=0;k<3;k++){float g=9.+float(k)*8.;vec2 u=p*g+vec2(.25*sin(t*.7+p.y*g*.8),t*(.55+.25*float(k)));vec2 i=floor(u),f=fract(u)-.5;vec2 h=h22(i+float(k)*13.);if(h.x>.80){vec2 o=(h-.5)*.4;float s=.05+.10*h.y;float e=length(f-o)/s;c+=vec3(.6,1.,1.)*(.75*smoothstep(1.,.86,e)*smoothstep(.62,1.,e)+1.2*smoothstep(.28,.05,length((f-o)/s+vec2(.38,.38))));}}
 c+=eclat*vec3(.9,1.,1.)*.9;gl_FragColor=vec4(max(c,0.),1.);}`;
/* la salle de l'horloge : le fond seulement, les rouages sont de vraies pièces en 3D (dims.js) */
const FS_SALLE=COMMUN+`varying vec3 D;uniform vec2 oeil;
void main(){vec3 w=normalize(vec3(D.x,-D.y,-D.z));vec2 p=w.xy/w.z;vec2 q=p*9.+oeil;float d=length(p-vec2(.03,.03));
 vec3 c=mix(vec3(.30,.155,.050),vec3(.018,.012,.012),smoothstep(.0,.42,d));vec2 g=abs(fract(q*vec2(.55,.55))-.5);float jo=smoothstep(.485,.5,max(g.x,g.y));vec2 cl=abs(fract(q*vec2(.55,.55)*6.)-.5);float ri=smoothstep(.16,.10,length(fract(q*3.3)-.5))*smoothstep(.43,.45,max(g.x,g.y))*smoothstep(.485,.47,max(g.x,g.y));
 float n=fbd(q*1.7);c*=.72+.6*n;c*=1.-.7*jo;c+=vec3(.5,.3,.12)*ri*.20*exp(-d*4.);
 float an=atan(p.y+.55,p.x+.35);float ra=smoothstep(.22,.42,fbm(vec2(an*12.,t*.03))*fbm(vec2(an*23.+4.,-t*.04)));c+=vec3(1.,.66,.30)*ra*.20*exp(-length(p-vec2(-.35,-.5))*1.6);
 c+=vec3(1.,.6,.25)*pow(fbd(p*6.+vec2(t*.02,-t*.015)),3.)*.22;c+=eclat*vec3(1.,.93,.8)*.9;gl_FragColor=vec4(c,1.);}`;
