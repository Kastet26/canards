/* L'hypnotiseur : les illusions, dessinées par la carte graphique (WebGL 2), une image plein cadre par scène.
   Repère : le petit côté de l'image va de -1 à 1, y vers le haut ; uE = demi-largeur et demi-hauteur dans ce repère.
   Chaque scène lit ses réglages dans u[0..15] (voir le commentaire en tête de chacune).
   Rien ne clignote : tout mouvement reste sous 1,5 alternance par seconde en un point donné. */
'use strict';
const COMMUN=`#version 300 es
precision highp float;
uniform vec2 uR,uE;uniform float uT,uF,uC;uniform float u[16];
out vec4 o;
const float TAU=6.2831853,PI=3.14159265;
const vec3 IVOIRE=vec3(.93,.87,.74),ENCRE=vec3(.05,.03,.06),OR=vec3(.83,.61,.24),ORC=vec3(1.,.87,.55),POURPRE=vec3(.47,.05,.12);
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*vn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+vec2(17.1,9.3);a*=.5;}return s;}
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,-s,s,c);}
vec2 P(){return (gl_FragCoord.xy/uR*2.-1.)*uE;}
float PX(){return 2.*max(uE.x/uR.x,uE.y/uR.y);}
float seg(vec2 p,vec2 a,vec2 b){vec2 pa=p-a,ba=b-a;return length(pa-ba*clamp(dot(pa,ba)/dot(ba,ba),0.,1.));}
float boite(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
/* un métal doré : dégradé selon une coordonnée t de 0 à 1 en travers de la pièce */
vec3 dore(float t){float d=(t-.42)*9.;return mix(vec3(.42,.27,.08),ORC,smoothstep(0.,.55,t))*(1.-.45*smoothstep(.6,1.,t))+.25*exp(-d*d);}
/* marbre : q dans la dalle, fonce = 0 dalle claire, 1 dalle noire, plat = veines effacées */
vec3 marbre(vec2 q,float fonce,float id,float plat){
  q=rot(id*6.)*q*.9+id*53.;q.x*=.55;
  vec2 w=vec2(fbm(q*1.2+1.7),fbm(q*1.2+8.3));
  float n1=fbm(q*1.5+1.5*w),v1=pow(1.-abs(2.*n1-1.),15.);
  float n2=fbm(q*4.6+2.2*w+5.),v2=pow(1.-abs(2.*n2-1.),16.);
  float nu=fbm(q*1.1+w*1.3);
  vec3 bl=mix(vec3(.92,.89,.83),vec3(.80,.78,.74),smoothstep(.3,.75,nu)*(1.-plat*.7));
  bl=mix(bl,vec3(.50,.49,.51),(v1*.5+v2*.16)*(1.-plat));
  vec3 no=mix(vec3(.03,.026,.036),vec3(.075,.062,.08),nu);
  no=mix(no,vec3(.80,.64,.38),v1*.6*(1.-plat));no=mix(no,vec3(.55,.52,.5),v2*.22*(1.-plat));
  return mix(bl,no,fonce);}
/* le damier de marbre du cabaret ; e = taille d'un pixel dans q */
vec3 damier(vec2 q,float e,float plat){
  const float T=.25;vec2 g=q/T,i=floor(g),f=g-i;
  float fo=mod(i.x+i.y,2.),id=h21(i+.5);
  vec3 c=marbre(f,fo,id,plat);
  float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*T;
  float j=smoothstep(.002-e,.002+e,d);
  c*=1.+.09*(1.-smoothstep(.003,.014,d))*(1.-fo*.4);
  return mix(mix(vec3(.19,.16,.15),vec3(.012),fo),c,j);}
/* lumière d'un lustre sur un sol poli ; g = pente du sol */
vec3 lustre(vec3 c,vec2 p,vec2 g){
  vec3 n=normalize(vec3(-g,1.)),L=normalize(vec3(-.45,.55,.7));
  float di=clamp(dot(n,L)/L.z,0.,2.2);
  vec2 h=p-vec2(-.35,.4)-g*.9;
  float sp=exp(-dot(h,h)*1.5)*.13+exp(-dot(h,h)*12.)*.07;
  return c*mix(1.,di,.9)+sp*vec3(1.,.93,.8);}
float VIG=.4;
void fin(vec3 c,vec2 p){
  c=mix(vec3(.21,.18,.2),c,uC);
  vec2 v=p/uE;c*=1.-VIG*smoothstep(.6,1.5,dot(v,v));
  c=mix(vec3(.016,.01,.02),c,uF);
  c+=(h21(gl_FragCoord.xy+fract(uT)*61.)-.5)/128.;
  o=vec4(max(c,0.),1.);}
`;

const SCENES={
/* ---- le sol de marbre, qui gonfle, ondule, glisse ou tourne par anneaux ----
   0 bosse (-1 creux, 1 bosse) · 1 houle · 2 phase de la houle · 3 direction de la houle · 4 angle des anneaux · 5,6 glissement
   7 fil d'or (0 à 1) · 8 angle du fil · 9 anneaux visibles · 10 veines effacées · 11 second fil en croix */
sol:`
void main(){
  vec2 p=P();float e=PX(),r=length(p);
  vec2 q=p,g=vec2(0.);
  float an=u[9];
  if(u[4]!=0.){float k=floor(r/.3);q=rot(u[4]*max(.4,1.6-.22*k))*q;}
  vec2 d=vec2(cos(u[3]),sin(u[3])),t=vec2(-d.y,d.x);float ph=dot(p,d)*4.2-u[2];
  q+=d*u[1]*.085*cos(ph)+t*u[1]*.05*sin(ph*.5+1.);
  g+=d*u[1]*.62*cos(ph);
  float R0=1.08,x=clamp(r/R0,0.,1.),gb=.5+.5*cos(PI*x);
  q*=1.-.46*u[0]*gb;
  g+=u[0]*1.15*(-.5*PI/R0*sin(PI*x))*(p/max(r,1e-4));
  q+=vec2(u[5],u[6]);
  vec3 c=damier(q,e*1.3,u[10]);
  c*=1.-.3*max(-u[0],0.)*gb+.07*max(u[0],0.)*gb;
  c=lustre(c,p,g);
  if(an>0.){float dr=abs(fract(r/.3+.5)-.5)*.3,m=1.-smoothstep(.008-e,.008+e,dr);
    float a=atan(p.y,p.x);c=mix(c*(1.-.35*smoothstep(.03,.008,dr)*an),dore(.5+.45*sin(a*2.+1.+r*3.)),m*an);}
  for(int i=0;i<2;i++){float v=i==0?u[7]:u[11];if(v>0.){
    vec2 f=rot(-u[8]-float(i)*PI*.5)*p;float w=.042,df=abs(f.y)-w;
    c*=1.-.45*v*smoothstep(.05,0.,df)*step(0.,df);
    vec3 m=dore(.5+f.y/w*.5)*(.92+.16*vn(vec2(f.x*90.,f.y*6.)));
    c=mix(c,m,v*(1.-smoothstep(-e,e,df)));}}
  fin(c,p);}
`,
/* ---- la spirale, et l'œil de l'hypnotiseur en son centre ----
   0 phase (en tours) · 1 serrage · 2 nombre de bras · 3 taille de l'œil · 4 ouverture · 5,6 regard · 7 pupille · 8 lueur du réveil · 9 faisceau du regard */
spirale:`
float amande(vec2 p,float w,float h){float d0=(w*w-h*h)/(2.*h),rc=h+d0;return max(length(p-vec2(0.,-d0))-rc,length(p+vec2(0.,-d0))-rc);}
void main(){
  vec2 p=P();float e=PX(),r=length(p),a=atan(p.y,p.x);
  float N=u[2],K=u[1],rr=pow(r+.02,.6);
  float f=N*a/TAU+K*rr-u[0];
  float gr=length(vec2(N/(TAU*max(r,1e-3)),K*.6*pow(r+.02,-.4)));
  float s=cos(TAU*f),w=TAU*gr*e*1.2;
  float v=clamp(.5+s/max(w,1e-4)*.5,0.,1.);
  float fo=smoothstep(.02,.07,r);
  /* relief léger : les bras clairs semblent posés sur le fond */
  vec2 dir=normalize(vec2(K*.6*pow(r+.02,-.4),N/(TAU*max(r,1e-3))));
  vec2 L=vec2(-.55,.83);vec2 rh=p/max(r,1e-4),th=vec2(-rh.y,rh.x);
  float cote=dot(dir.x*rh+dir.y*th,L)*sin(TAU*f);
  float bord=1.-smoothstep(0.,.5,abs(s));
  vec3 cl=IVOIRE*(.93+.09*fbm(p*52.))*(1.-.06*vn(p*7.));
  vec3 fc=mix(ENCRE,vec3(.13,.03,.07),.5+.5*sin(a*1.+r*2.))*(.8+.4*fbm(p*47.));
  vec3 c=mix(fc,cl,v);
  c*=1.+.22*cote*bord;
  c=mix(c,OR*(1.+.5*cote),(1.-smoothstep(.0,.11,abs(s)))*.85*smoothstep(.12,.3,r));
  c*=mix(.3,1.,smoothstep(0.,.95,r))*fo+(1.-fo)*.0;
  c+=vec3(.9,.8,.6)*.06*exp(-r*r*2.);
  if(u[9]>0.){vec2 dd=normalize(vec2(u[5],u[6])+1e-4);float al=dot(p/max(r,1e-4),dd);
    float co=smoothstep(.8,.995,al)*smoothstep(.12,.45,r);c=mix(c,c*1.2+ORC*.5,co*u[9]);}
  /* l'œil */
  float S=u[3];
  if(S>.01){
    vec2 q=p/S;float ouv=max(u[4],.02);
    float da=amande(vec2(q.x,q.y/ouv),.5,.27)*min(1.,ouv*1.4);
    float dm=amande(q,.5,.27);
    c*=1.-.75*smoothstep(.22,0.,dm)*step(0.,dm);
    float es=e/S;
    if(dm<.045){
      vec3 pau=dore(.5-q.y*1.6+.2*sin(q.x*9.))*(.85+.15*vn(q*60.));
      vec3 o2=pau*.92;
      if(da<0.){
        vec2 lk=vec2(u[5],u[6])*.14,qi=q-lk;float ri=length(qi),ai=atan(qi.y,qi.x);
        vec3 bl=vec3(.93,.9,.86)*(1.-.28*smoothstep(.1,.5,length(q)))-.05*vec3(.0,.6,.6)*vn(q*14.);
        bl=mix(bl,vec3(.75,.35,.33),.18*smoothstep(.55,.9,vn(vec2(ai*3.,length(q)*9.)))*smoothstep(.2,.45,length(q)));
        float RI=.2,RP=mix(.055,.105,u[7]);
        float fib=vn(vec2(ai*26.,ri*14.))*.6+vn(vec2(ai*60.,ri*30.+3.))*.4;
        vec3 ir=mix(vec3(.05,.33,.36),vec3(.25,.78,.70),fib);
        ir=mix(ir,vec3(.92,.70,.30),smoothstep(RP+.055,RP,ri)*(.55+.45*fib));
        ir*=1.-.75*smoothstep(RI-.05,RI,ri);
        ir*=.75+.5*smoothstep(-.2,.2,-qi.y);
        o2=mix(bl,ir,1.-smoothstep(RI-es,RI+es,ri));
        o2=mix(o2,vec3(.01),1.-smoothstep(RP-es,RP+es,ri));
        o2*=1.-.5*smoothstep(-.02,-.14,da)*0.-.45*smoothstep(.1,.27,q.y/ouv*.9+.02);
        o2*=1.-.55*smoothstep(.07,0.,-da);
        vec2 h1=qi-vec2(-.065,.07),h2=qi-vec2(.05,-.06);
        o2+=vec3(1.)*(.95*smoothstep(.034,.02,length(h1*vec2(1.,1.4)))+.3*smoothstep(.02,.008,length(h2)));
      }
      c=mix(c,o2,1.-smoothstep(.04-es,.04+es,dm));
      float lis=abs(dm-.04);c=mix(c,vec3(.25,.14,.03),(1.-smoothstep(.004,.004+es*2.,lis))*.8);
      float lis2=abs(da);c=mix(c,vec3(.2,.11,.03),(1.-smoothstep(.006,.006+es*2.,lis2))*step(dm,.02));
    }
  }
  c=mix(c,vec3(1.,.95,.84),u[8]*(.35+.65*exp(-r*r*.9)));
  fin(c,p);}
`,
/* ---- le puits sans fond, sa margelle et ses planches ----
   0 rayon · 1 descente · 2 planche 1 (0 à 1) · 3 angle 1 · 4 planche 2 · 5 angle 2 · 6 et 7 demi-largeur des planches · 8 centre en y */
puits:`
vec3 bois(vec2 st,float id){
  float gn=fbm(vec2(st.x*2.2+id*7.,st.y*46.+id*3.)),g2=vn(vec2(st.x*5.+id,st.y*150.));
  float nd=smoothstep(.16,.0,length((st-vec2(.37*sin(id*40.),.03*sin(id*9.)))*vec2(1.,2.6)));
  vec3 c=mix(vec3(.50,.32,.16),vec3(.73,.53,.30),gn);c=mix(c,vec3(.36,.21,.10),g2*.35+nd*.7);
  return c;}
void main(){
  vec2 p0=P(),p=p0-vec2(0.,u[8]);float e=PX(),r=length(p),a=atan(p.y,p.x),R=u[0];
  vec3 c=lustre(damier(p0,e*1.3,0.),p0,vec2(0.));
  if(R>.004){
    float m=R*.1+.012;
    c*=1.-.5*smoothstep(R+m+.09,R+m,r);
    if(r<R+m){
      if(r>R){
        float t=(r-R)/m,k=a/TAU*26.,id=h21(vec2(floor(k),7.)),fk=fract(k);
        vec3 pi=mix(vec3(.50,.47,.43),vec3(.68,.65,.60),id)*(.82+.3*fbm(p*14.+id*30.));
        pi*=.72+.5*smoothstep(0.,.35,t)*smoothstep(1.,.75,t)+.16*dot(normalize(p),vec2(-.6,.75));
        float jo=smoothstep(.0,.05+e/R*8.,fk)*smoothstep(1.,.95-e/R*8.,fk);
        c=mix(vec3(.11,.1,.09),pi,jo*.85+.15);
      }else{
        float F=1.15,z=F*(R/max(r,1e-3)-1.),zz=z*3.1+u[1];
        float row=floor(zz),fz=zz-row,dz=3.1*F*R/max(r*r,1e-5)*e;
        float cols=20.,aa=a/TAU*cols+h21(vec2(row,3.))*.9,col=floor(aa),fa=aa-col,da=cols/TAU/max(r,1e-3)*e;
        float id=h21(vec2(mod(col,cols),row));
        vec3 br=mix(vec3(.36,.27,.21),vec3(.56,.46,.36),id)*(.75+.45*fbm(vec2(fa*2.5+id*9.,fz*1.8+row*.7)));
        br=mix(br,vec3(.25,.32,.2),.35*smoothstep(.55,.8,fbm(vec2(a*3.,zz*.35))));
        float mo=smoothstep(0.,.09+dz,fz)*smoothstep(1.,.91-dz,fz)*smoothstep(0.,.035+da,fa)*smoothstep(1.,.965-da,fa);
        br=mix(vec3(.09,.075,.07),br,mix(mo,.75,smoothstep(.25,.9,dz)));
        br*=.8+.3*smoothstep(.1,.5,fz);
        float cer=step(mod(row,7.),.5),fc=abs(fz-.5);
        br=mix(br,vec3(.20,.19,.2)+.35*smoothstep(.2,0.,fc),cer*smoothstep(.3+dz,.3,fc)*.9);
        float lum=exp(-z*.5)*(.72+.28*cos(a-2.2))*mix(.3,1.,smoothstep(0.,.4,z))*1.25+.05*exp(-z*.2);
        c=br*lum*vec3(1.,.93,.82);
        c+=vec3(.16,.05,.26)*exp(-r*r/(R*R*.012))*.5+vec3(.06,.02,.10)*exp(-r*r/(R*R*.09));
        c*=1.-.6*smoothstep(R*.985,R,r)*0.;
        for(int i=0;i<2;i++){float ex=i==0?u[2]:u[4];if(ex>0.){vec2 s=rot(-(i==0?u[3]:u[5]))*p;float Lh=R+m+.16;
          float ds=boite(s-vec2(-Lh+ex*Lh,0.),vec2(ex*Lh,i==0?u[6]:u[7]),.0);
          c*=1.-.55*smoothstep(.16,0.,ds)*smoothstep(-.1,.6,z);}}
      }
    }
    for(int i=0;i<2;i++){float ex=i==0?u[2]:u[4];if(ex>0.){
      vec2 s=rot(-(i==0?u[3]:u[5]))*p;float Lh=R+m+.16,W=i==0?u[6]:u[7];
      vec2 ct=vec2(-Lh+ex*Lh,0.);float ds=boite(s-ct,vec2(ex*Lh,W),.006);
      if(r>R)c*=1.-.4*smoothstep(.04,0.,ds)*step(0.,ds);
      if(ds<e){
        float moit=step(0.,s.y),id=float(i)*.37+moit*.21+.1;
        vec3 b=bois(vec2(s.x,s.y/W*.11),id);
        float jt=abs(s.y);b*=.55+.45*smoothstep(.0,.006+e,jt);
        b*=.86+.2*smoothstep(-W,W,s.y)+.12*smoothstep(.02,0.,-ds);
        b*=1.-.35*smoothstep(.012+e,.0,-ds);
        vec2 cl=vec2(abs(s.x)-(Lh-.05),abs(abs(s.y)-W*.5));float dc=length(cl);
        b=mix(b,vec3(.16,.15,.16),smoothstep(.013+e,.013-e,dc));b+=.3*smoothstep(.006,.0,length(cl-vec2(-.003,.003)));
        c=mix(c,b,1.-smoothstep(-e,e,ds));
      }}}
  }
  fin(c,p0);}
`,
/* ---- le mur du café : rangées de dalles décalées, joints gris ----
   0 décalage (0 à 1) · 1 pente réelle des joints · 2 dalles effacées · 3 règles dorées · 4 échelle · 5 centre en y */
mur:`
void main(){
  vec2 p=P();float e=PX();
  vec2 q=(p-vec2(0.,u[5]))/u[4];float es=e/u[4];
  const float H=.21,Wd=.3,J=.008;
  float j=floor(q.y/H);
  float s0=mod(j,2.)*2.-1.;
  if(q.y<j*H+u[1]*q.x*s0)j-=1.;else if(q.y>=(j+1.)*H-u[1]*q.x*s0)j+=1.;
  float sj=mod(j,2.)*2.-1.,yb=j*H+u[1]*q.x*sj,yh=(j+1.)*H-u[1]*q.x*sj;
  float dj=min(q.y-yb,yh-q.y);
  float m4=mod(j,4.),dec=(m4<.5?0.:m4<1.5?.5:m4<2.5?1.:.5)*u[0]*Wd;
  float gx=(q.x+dec)/Wd,ix=floor(gx),fx=gx-ix;
  float fo=mod(ix+j*0.,2.);
  vec3 dal=marbre(vec2(fx,(q.y-yb)/H*.7),fo,h21(vec2(ix,j)),.55);
  dal=mix(dal,vec3(.80,.76,.68),u[2]);
  float dv=min(fx,1.-fx)*Wd;
  vec3 c=mix(vec3(.43,.41,.40),dal,smoothstep(J-es,J+es,dj)*mix(smoothstep(.0015-es,.0015+es,dv),1.,u[2]));
  c=lustre(c,p,vec2(0.))*.96;
  if(u[3]>0.){float k=floor(q.y/H+.5),dr=abs(q.y-k*H);
    c=mix(c,vec3(.95,.72,.2),u[3]*(1.-smoothstep(.0045-es,.0045+es,dr)));}
  fin(c,p);}
`,
/* ---- l'ombre sur le damier (Adelson) : la dalle A et la dalle B ont exactement la même teinte ----
   0 le décor s'efface · 1 pont entre A et B · 2 miroir (1 ou -1) · 3 échelle · 4 centre en y · 5 centre en x */
ombre:`
const vec3 G=vec3(.365,.35,.34);
void main(){
  vec2 p=P();float e=PX();
  vec2 q=(p-vec2(u[5],u[4]))/u[3];q.x*=u[2];float es=e/u[3];
  const float T=.25;vec2 gi=floor(q/T),f=q/T-gi;
  float fo=mod(gi.x+gi.y,2.);
  vec3 cl=marbre(f,0.,h21(gi+.5),.82),cf=G*(.94+.12*fbm(f*3.+h21(gi)*20.));
  vec2 A=vec2(-.625,-.375),B=vec2(.375,-.125);
  float estA=step(max(abs(q.x-A.x),abs(q.y-A.y)),T*.5),estB=step(max(abs(q.x-B.x),abs(q.y-B.y)),T*.5);
  float k=G.r/.875;
  cl=mix(cl,vec3(.875,.84,.815),.75);
  vec2 so=(q-vec2(.5,-.12))*vec2(1.,1.18);float om=smoothstep(.78,.42,length(so));
  vec3 c=mix(cl,cf,fo);
  c=mix(c,G,estA);
  c*=mix(1.,k,om);
  c=mix(c,G,estB);
  float d=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*T;
  float jo=smoothstep(.002-es,.002+es,d);
  vec3 deco=mix(vec3(.05,.045,.05)*mix(1.,k,om),c,jo);
  /* la colonne de laiton qui porte l'ombre, vue du dessus */
  vec2 pc=q-vec2(1.06,.02);float rc=length(pc);
  deco*=1.-.5*smoothstep(.36,.26,rc)*step(.26,rc);
  if(rc<.26+es){float t=rc/.26;vec3 la=dore(.5-dot(normalize(pc+1e-5),vec2(-.5,.6))*.5*t)*(.9+.1*vn(pc*70.));
    la=mix(la,dore(.35)*.55,smoothstep(.72,.7,t));la=mix(la,dore(.5-dot(normalize(pc+1e-5),vec2(-.5,.6))*.35)*.9,smoothstep(.55,.53,t));
    la*=1.-.5*smoothstep(.03,.0,abs(t-.71));
    deco=mix(deco,la,1.-smoothstep(.26-es,.26+es,rc));}
  deco=lustre(deco,p,vec2(0.));
  vec3 fond=vec3(.10,.07,.11);
  float garde=max(estA,estB);
  c=mix(mix(deco,fond,u[0]),G,garde);
  if(u[1]>0.){vec2 ab=B-A;float t=clamp(dot(q-A,ab)/dot(ab,ab),0.,u[1]);float dp=length(q-A-ab*t)-.06;
    c=mix(c,G,1.-smoothstep(-es,es,dp));}
  fin(c,p);}
`,
/* ---- la carte d'ivoire et ses figures ----
   15 figure : 1 baguettes · 2 pièces d'or · 3 fils d'or · 4 ligne cachée · 5 course des souliers
   13 échelle · 14 centre en y · le reste dépend de la figure (voir jeu.js) */
carte:`
float E;
float aa(float d){return clamp(.5-d/E,0.,1.);}
vec3 piece(vec2 q,float r,vec3 c){float d=length(q)-r;
  vec3 m=dore(.5-q.y/r*.42+.08*sin(q.x/r*5.));
  float t=length(q)/r;m*=1.-.3*smoothstep(.86,.9,t)*smoothstep(.97,.92,t)+.18*smoothstep(.8,.86,t)*smoothstep(.9,.86,t);
  m*=.93+.1*vn(q*90.);
  c*=1.-.35*smoothstep(.05,0.,length(q-vec2(.012,-.016))-r);
  return mix(c,m,aa(d));}
void main(){
  vec2 p=P();float e=PX();
  vec2 q=(p-vec2(0.,u[14]))/u[13];E=e/u[13];
  int fig=int(u[15]+.5);VIG=.16;
  vec3 pap=IVOIRE*(.95+.07*fbm(p*5.))*(.97+.05*vn(p*vec2(140.,26.)));
  vec3 c=pap;
  if(fig==1){
    /* 0 longueur A · 1 longueur B · 2 ailettes · 3 rapprochement · 4 repères · 5 côté (1 ou -1) */
    for(int i=0;i<2;i++){float sd=i==0?-1.:1.,L=(i==0?u[0]:u[1])*.5,x=sd*mix(.62,.06,u[3]);
      vec2 s=q-vec2(x,0.);float sens=sd*u[5];
      float d=1e9;for(int k=0;k<2;k++){float ky=k==0?1.:-1.;vec2 b=vec2(0.,ky*L);
        for(int n=0;n<2;n++){float nx=n==0?1.:-1.;d=min(d,seg(s,b,b+vec2(nx*.19,ky*sens*.19)));}}
      c=mix(c,ENCRE,aa(d-.016)*u[2]);
      float dt=seg(s,vec2(0.,-L),vec2(0.,L))-.027;
      c*=1.-.3*smoothstep(.03,0.,seg(s-vec2(.01,-.012),vec2(0.,-L),vec2(0.,L))-.027);
      c=mix(c,dore(.5+s.x/.027*.45),aa(dt));}
    if(u[4]>0.){float L=u[0]*.5;for(int k=0;k<2;k++){float y=k==0?L:-L;
      float d=abs(q.y-y)-.004;float tir=step(.5,fract(q.x*14.));
      c=mix(c,POURPRE,aa(d)*u[4]*tir*step(abs(q.x),.3));}}
  }else if(fig==2){
    /* 0 rayon A · 1 rayon B · 2 entourage · 3 rapprochement · 4 côté */
    for(int i=0;i<2;i++){float sd=i==0?-1.:1.;vec2 ct=vec2(sd*.82,0.);vec2 s=q-ct;
      bool grand=sd*u[4]<0.;float n=grand?6.:9.,dist=grand?.4:.24,rr=grand?.17:.05;
      float an=atan(s.y,s.x)+(grand?.52:0.),k=floor(an/TAU*n+.5);vec2 cc=dist*vec2(cos(k*TAU/n-(grand?.52:0.)),sin(k*TAU/n-(grand?.52:0.)));
      float d=length(s-cc)-rr*mix(.6,1.,u[2]);
      c*=1.-.25*u[2]*smoothstep(.04,0.,length(s-cc-vec2(.01,-.014))-rr);
      c=mix(c,ENCRE*(1.+.6*smoothstep(rr,0.,length(s-cc-vec2(-.3,.4)*rr))),aa(d)*u[2]);}
    float rA=u[0],rB=u[1];
    vec2 cA=vec2(mix(-.82,0.,u[3]),0.),cB=vec2(mix(.82,0.,u[3]),0.);
    c=piece(q-cB,rB,c);
    float fu=smoothstep(.75,1.,u[3]);
    vec3 cAp=piece(q-cA,rA,c);c=mix(cAp,c,fu);
    float an=abs(length(q-cA)-rA)-.006;c=mix(c,POURPRE,aa(an)*fu);
  }else if(fig==3){
    /* 0 rayons · 1 courbure réelle · 2 règles droites */
    float r=length(q),a=atan(q.y,q.x);
    float n=30.,fa=abs(fract(a/PI*n+.5)-.5)/n*PI*r;
    c=mix(c,ENCRE,aa(fa-.0055)*u[0]*smoothstep(.03,.09,r));
    c=mix(c,ENCRE,aa(r-.035)*u[0]);
    for(int i=0;i<2;i++){float sd=i==0?-1.:1.;float hh=.68,t=clamp(q.y/hh,-1.,1.);
      float xr=sd*.3;float dr=max(abs(q.x-xr)-.0035,abs(q.y)-hh-.03);float tir=step(.5,fract(q.y*11.));
      c=mix(c,POURPRE,aa(dr)*u[2]*tir);
      float xc=sd*(.3-u[1]*(1.-t*t));float d=max(abs(q.x-xc)-.016,abs(q.y)-hh);
      c*=1.-.25*smoothstep(.02,0.,max(abs(q.x-xc-.008)-.016,abs(q.y+.008)-hh));
      c=mix(c,dore(.5+(q.x-xc)/.016*.45),aa(d));}
  }else if(fig==4){
    /* 0 bande opaque · 1 miroir · 2 la vraie est la rouge (1) ou la bleue (0) */
    vec2 s=vec2(q.x*u[1],q.y);
    float pen=.9,bw=.2,y0=.1,dl=.17;
    vec2 a0=vec2(-.93,y0+pen*(.93-bw)),a1=vec2(-bw,y0);
    vec2 v0=vec2(bw,y0-pen*2.*bw),dirv=vec2(.6,-pen*.6);
    vec3 ROU=vec3(.78,.1,.14),BLE=vec3(.12,.25,.62);
    bool vr=u[2]>.5;
    c=mix(c,vr?BLE:ROU,aa(seg(s,v0+vec2(0.,dl),v0+vec2(0.,dl)+dirv)-.019));
    c=mix(c,vr?ROU:BLE,aa(seg(s,v0,v0+dirv)-.019));
    c=mix(c,ENCRE,aa(seg(s,a0,mix(a1,v0,1.-u[0]))-.019));
    float db=abs(s.x)-bw;
    vec3 bande=dore(.45+.2*sin(s.y*2.3+s.x*1.2))*(.9+.14*vn(s*vec2(60.,8.)));
    c*=1.-.3*u[0]*smoothstep(.05,0.,db)*step(0.,db);
    c=mix(c,bande,aa(db)*mix(.12,1.,u[0]));
    c=mix(c,vec3(.3,.18,.05),aa(abs(db)-.004)*.8);
  }else if(fig==5){
    /* 0 avancée A · 1 avancée B · 2 contraste des rayures · 3 ligne d'arrivée · 4 côté du soulier clair */
    const float PER=.2;
    float ry=q.y+1.;float st=fract(ry/PER),ds=(abs(st-.5)-.25)*PER;
    vec3 ray=mix(vec3(.5,.47,.43),mix(vec3(.08,.06,.08),vec3(.95,.92,.84),aa(ds)),u[2]);
    c=ray*(.96+.05*fbm(p*6.));
    if(u[3]>0.){float yl=.55;vec2 g=floor(vec2(q.x,q.y-yl)/.05);float dm=abs(q.y-yl-.05)-.05;
      c=mix(c,mod(g.x+g.y,2.)<.5?vec3(.96):vec3(.05),aa(dm)*u[3]);}
    for(int i=0;i<2;i++){float sd=i==0?-1.:1.;bool clair=sd*u[4]<0.;
      float y=-1.+PER*.5+(i==0?u[0]:u[1])*1.5;vec2 s=q-vec2(sd*.62,y);
      float d=boite(s,vec2(.19,PER*.5),.012);
      vec3 col=clair?vec3(.93,.86,.42):vec3(.10,.13,.40);
      c=mix(c,col,aa(d));}
  }
  /* liseré doré de la carte */
  vec2 b=abs(p)-uE+.05;float db=max(b.x,b.y);
  c=mix(c,OR*.9,aa((abs(db+.03)-.006)/u[13]*u[13])*.0+(1.-smoothstep(.006-e,.006+e,abs(db+.03)))*.9);
  c=mix(c,vec3(.06,.03,.07),smoothstep(-e,e,db));
  fin(c,p);}
`,
/* ---- les serpents immobiles (dérive périphérique) : l'image est fixe, c'est l'œil qui la fait tourner ----
   0 échelle · 1 atténuation */
serpents:`
void main(){
  vec2 p=P();float e=PX();
  float S=u[0];vec2 g=p/(S*2.);float ry=floor(g.y/.866+.5);g.x+=.5*mod(ry,2.);float cx=floor(g.x+.5);
  vec2 l=vec2(g.x-cx,g.y-ry*.866)*2.;float r=length(l),a=atan(l.y,l.x),sens=mod(cx+ry,2.)*2.-1.;
  vec3 NO=vec3(.02,.015,.03),FO=vec3(.38,.04,.13),BL=vec3(.99,.97,.92),CL=vec3(.98,.79,.34);
  vec3 c=vec3(.05,.03,.06);
  if(r<.97){
    float lr=-log(max(r/.97,.02))/log(1.3),k=floor(lr),n=16.;
    float t=fract(sens*a/TAU*n+k*.5),w=n/TAU*e/(S*max(r,.06))*.8;
    c=mix(NO,FO,smoothstep(.13-w,.13+w,t));c=mix(c,BL,smoothstep(.5-w,.5+w,t));c=mix(c,CL,smoothstep(.63-w,.63+w,t));c=mix(c,NO,smoothstep(1.-w,1.,t)*.5);c=mix(c,NO,(1.-smoothstep(0.,w,t))*.5);
    c=mix(c,vec3(.05,.03,.06),smoothstep(.1,.06,r));
    c=mix(vec3(.05,.03,.06),c,smoothstep(.97,.97-e/S*1.5,r));
  }
  c=mix(vec3(.3,.22,.22),c,u[1]);
  fin(c,p);}
`,
/* ---- les anneaux vivants (Pinna et Brelstaff) : ils tournent quand on s'approche ou qu'on recule ----
   0 échelle · 1 respiration (zoom lent, de -1 à 1) */
anneaux:`
void main(){
  vec2 p=P();float e=PX();
  float z=1.+.0*u[1];vec2 q=p/(u[0]*z);float es=e/u[0];
  float r=length(q),a=atan(q.y,q.x);
  vec3 c=vec3(.47,.44,.46)*(.97+.05*vn(p*40.));
  float k=clamp(floor((r-.14)/.2+.5),0.,6.),rk=.14+k*.2;
  if(k>=1.){
    float n=floor(TAU*rk/.125),da=TAU/n,ia=floor(a/da+.5)*da;
    vec2 ct=rk*vec2(cos(ia),sin(ia));
    float sg=mod(k,2.)*2.-1.;
    vec2 l=rot(-(ia+sg*.38))*(q-ct);
    float d=boite(l,vec2(.04),0.);
    float tr=abs(d)-.0075;
    vec3 col=(l.x+l.y>0.)?vec3(.97,.95,.9):vec3(.03,.02,.04);
    c=mix(c,col,clamp(.5-tr/es,0.,1.));
  }
  float dc=length(q)-.035;c=mix(c,POURPRE,clamp(.5-dc/es,0.,1.));
  fin(c,p);}
`};

/* ---------- le moteur : un programme par scène, un triangle plein cadre ---------- */
const GLH={gl:null,prog:{},ok:false,ppx:1,E:[1,1],
  init(cv){const gl=cv.getContext('webgl2',{antialias:false,alpha:false,powerPreference:'high-performance'});if(!gl)return false;this.gl=gl;this.cv=cv;
    const vs=gl.createShader(gl.VERTEX_SHADER);gl.shaderSource(vs,'#version 300 es\nvoid main(){vec2 v=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(v,0.,1.);}');gl.compileShader(vs);
    for(const k in SCENES){const fs=gl.createShader(gl.FRAGMENT_SHADER);gl.shaderSource(fs,COMMUN+SCENES[k]);gl.compileShader(fs);
      if(!gl.getShaderParameter(fs,gl.COMPILE_STATUS)){console.error('scène '+k+' : '+gl.getShaderInfoLog(fs));return false}
      const pr=gl.createProgram();gl.attachShader(pr,vs);gl.attachShader(pr,fs);gl.linkProgram(pr);
      if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){console.error('scène '+k+' : '+gl.getProgramInfoLog(pr));return false}
      const U={};for(const n of['uR','uE','uT','uF','uC','u'])U[n]=gl.getUniformLocation(pr,n);this.prog[k]={pr,U}}
    this.vao=gl.createVertexArray();this.ok=true;return true},
  /* forme réelle de l'image au sol : rapport largeur / hauteur, pour que les ronds restent ronds */
  cadre(forme){const cv=this.cv,gl=this.gl,d=Math.min(devicePixelRatio||1,1.5)*this.ppx,w=Math.round(innerWidth*d),h=Math.round(innerHeight*d);
    if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}gl.viewport(0,0,w,h);
    const f=forme||innerWidth/innerHeight;this.E=f>=1?[f,1]:[1,1/f]},
  rend(sc,t,fondu,contraste,u){const gl=this.gl,P=this.prog[sc];if(!P)return;gl.useProgram(P.pr);gl.bindVertexArray(this.vao);
    gl.uniform2f(P.U.uR,this.cv.width,this.cv.height);gl.uniform2f(P.U.uE,this.E[0],this.E[1]);gl.uniform1f(P.U.uT,t%1000);gl.uniform1f(P.U.uF,fondu);gl.uniform1f(P.U.uC,contraste);
    gl.uniform1fv(P.U.u,u);gl.drawArrays(gl.TRIANGLES,0,3)}};
