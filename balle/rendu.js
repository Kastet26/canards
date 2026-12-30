/* La balle magique : le dessin (WebGL 1, pour tenir aussi sur une tablette ou un téléphone modestes).
   Chaque appareil montre un morceau de mur (ou de sol) dans le noir. La balle y promène sa flaque de lumière et son ombre ;
   elle est calculée point par point comme une vraie sphère : motif qui tourne avec elle, reflets des lampes, bord net à toute taille.
   Rien ne vient d'une image : tout est fabriqué ici.

   const R=RENDU.cree(canvas)
   R.dessine({t, L, H,                          instant (s), largeur et hauteur du monde en diamètres de balle
     balles:[{x,y, d, r, k, q, type, c, chaud, a, flou:[[x,y,a]…]}],
                                               d : distance au fond (0,5 = posée dessus) ; r : rayon ; k : grossissement (elle vient vers nous) ;
                                               q : son orientation [x,y,z,w] ; c : ses trois couleurs ; chaud : 0 à 1 ; a : opacité
     bords:[g,d,h,b],                           un bord ouvert vers un autre écran : [r,v,b,force], sinon null
     chocs:[{x,y,age,f,c}],                     les ondes laissées par les rebonds
     points:[{x,y,r,c,a}],                      étincelles et taches de lumière (boule à facettes)
     portes:[{x0,x1,c,f}]})                     sur le téléphone : les portes du haut, une par écran
   R.taille()  remet le dessin à la taille de la fenêtre ; R.finesse : part de la définition gardée (baisse seule si l'appareil peine) */
window.RENDU=(()=>{
const NB=4,NC=6,NP=5;
const BRUIT=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1.,0.)),f.x),mix(h21(i+vec2(0.,1.)),h21(i+vec2(1.,1.)),f.x),f.y);}
float h31(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(h31(i),h31(i+vec3(1.,0.,0.)),f.x),mix(h31(i+vec3(0.,1.,0.)),h31(i+vec3(1.,1.,0.)),f.x),f.y),
             mix(mix(h31(i+vec3(0.,0.,1.)),h31(i+vec3(1.,0.,1.)),f.x),mix(h31(i+vec3(0.,1.,1.)),h31(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
float fbm(vec3 p){return vn3(p)*.55+vn3(p*2.03+7.1)*.3+vn3(p*4.1+3.3)*.15;}
`;
/* ---------- le fond : le mur dans le noir, la flaque de lumière de chaque balle, son ombre, les bords ouverts, les ondes des rebonds ---------- */
const FOND_V=`attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}`;
const FOND_F=`precision highp float;
uniform vec2 uRes;uniform float uS,uT;
uniform vec4 uB[${NB}];uniform vec4 uBC[${NB}];uniform vec4 uBK[${NB}];
uniform vec4 uE[4];uniform vec4 uI[${NC}];uniform vec3 uIC[${NC}];
uniform vec4 uP[${NP}];uniform vec4 uPC[${NP}];
${BRUIT}
void main(){
  vec2 p=vec2(gl_FragCoord.x,uRes.y-gl_FragCoord.y),u=p/uS;
  float g=vn(p*.6)*.22+vn(u*9.)*.28+vn(u*1.7+3.)*.5;
  vec3 alb=vec3(.40,.41,.46)*(.80+.40*g),col=alb*.006;
  for(int i=0;i<${NB};i++){vec4 b=uB[i];if(b.w<=0.)continue;vec4 c=uBC[i],k=uBK[i];
    float d=length(p-b.xy)/b.w;
    float lum=(.20*exp(-d*d/16.)+.30*exp(-d*d/4.5))*c.a;
    float e=max(0.,b.z-.5);
    vec2 s=b.xy+vec2(.62,.9)*b.z*uS;float rs=b.w*(1.+.10*e),pw=b.w*(.20+.5*e),ds=length(p-s);
    float om=(1.-smoothstep(rs-pw,rs+pw,ds))/(1.+.30*e);
    col+=alb*vec3(1.,.96,.90)*lum*(1.-.90*om);
    col+=alb*c.rgb*.16*exp(-d*d/3.2)*c.a;
    col+=c.rgb*k.x*1.5*exp(-ds*ds/(rs*rs*.10))*lum*om;
    col+=alb*vec3(1.,.30,.05)*k.y*k.y*(1.1*exp(-d*d/9.)+.5*exp(-d*d/50.))*c.a;}
  vec2 wh=uRes/uS;
  float al=uT*.9;
  col+=uE[0].rgb*uE[0].a*exp(-u.x*3.6)*(.6+.4*sin(al-u.y*1.3));
  col+=uE[1].rgb*uE[1].a*exp(-(wh.x-u.x)*3.6)*(.6+.4*sin(al+u.y*1.3));
  col+=uE[2].rgb*uE[2].a*exp(-u.y*3.6)*(.6+.4*sin(al-u.x*1.3));
  col+=uE[3].rgb*uE[3].a*exp(-(wh.y-u.y)*3.6)*(.6+.4*sin(al+u.x*1.3));
  for(int i=0;i<${NP};i++){vec4 q=uP[i];if(q.w<=0.)continue;
    float dx=max(max(q.x-u.x,u.x-q.y),0.),dd=length(vec2(dx*1.6,u.y));
    float bord=smoothstep(.0,.12,min(u.x-q.x,q.y-u.x));
    col+=uPC[i].rgb*q.w*(.9*exp(-u.y*u.y/.018)*bord+.30*exp(-dd*dd/.9)*(.75+.25*sin(uT*2.2+q.z)));}
  for(int i=0;i<${NC};i++){vec4 c=uI[i];if(c.w<=0.)continue;
    float d=length(u-c.xy),r=.25+c.z*7.,w=.10+c.z*.9;
    col+=uIC[i]*c.w*exp(-c.z*6.)*(exp(-(d-r)*(d-r)/(w*w))+.6*exp(-d*d/(.2+c.z*3.)));}
  col=col/(1.+col*.35);
  gl_FragColor=vec4(pow(col,vec3(.4545))+(h21(p+fract(uT))-.5)/255.,1.);
}`;

/* ---------- la balle : une sphère calculée dans son carré ---------- */
const BAL_V=`attribute vec2 p;uniform vec2 uRes,uC;uniform float uR;varying vec2 vU;
void main(){vU=p*1.06;vec2 q=uC+p*1.06*uR;gl_Position=vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0.,1.);}`;
const BAL_F=`precision highp float;
varying vec2 vU;uniform mat3 uM;uniform int uType;uniform vec3 uC1,uC2,uC3;uniform float uAA,uChaud,uA,uT,uFete;
${BRUIT}
const vec3 LU=vec3(-.487,.731,.478);
/* ce que la balle reflète : une grande lampe douce en haut à gauche, un liseré froid à droite, le mur éclairé derrière elle */
vec3 env(vec3 R){
  vec3 c=mix(vec3(.012,.012,.018),vec3(.07,.075,.10),smoothstep(-.4,1.,R.y));
  vec2 a=R.xy/(abs(R.z)+.42);
  float s1=smoothstep(.36,.22,abs(a.x+.60))*smoothstep(.34,.20,abs(a.y-.80))*step(0.,R.z);
  c+=vec3(1.,.96,.90)*3.4*s1;
  float s2=smoothstep(.16,.03,abs(a.x-1.30))*smoothstep(1.0,.4,abs(a.y-.05))*step(-.35,R.z);
  c+=vec3(.50,.66,1.)*1.2*s2;
  c+=vec3(.30,.29,.27)*smoothstep(.15,1.,-R.z)*.5;
  if(uFete>0.){vec3 f=vec3(0.);
    f+=vec3(1.,.15,.6)*smoothstep(.30,.12,length(a-vec2(.9,.7)));
    f+=vec3(.1,.8,1.)*smoothstep(.30,.12,length(a-vec2(-1.1,-.2)));
    f+=vec3(1.,.8,.1)*smoothstep(.26,.10,length(a-vec2(.2,-.9)));
    f+=vec3(.5,.3,1.)*smoothstep(.26,.10,length(a-vec2(-.2,1.5)));
    c+=f*2.6*uFete;}
  return c;}
void main(){
  float r=length(vU);if(r>1.+uAA)discard;
  float cv=1.-smoothstep(1.-uAA,1.+uAA,r);
  float zz=sqrt(max(0.,1.-r*r));vec3 N=vec3(vU.x,-vU.y,zz),V=vec3(0.,0.,1.),P=uM*N;
  vec3 H=normalize(LU+V),Rf=reflect(-V,N);
  float nl=dot(N,LU),F=.04+.96*pow(1.-zz,5.);
  vec3 col;
  if(uType==0){
    /* balle magique : caoutchouc marbré, verni */
    vec3 q=P*1.35;float w=fbm(q+2.2*vec3(fbm(q+1.7),fbm(q+9.2),fbm(q+5.1)));
    float bd=sin((P.y*1.9+w*5.2)*3.14159);
    vec3 alb=mix(uC1,uC2,smoothstep(-.25,.25,bd));alb=mix(alb,uC3,smoothstep(.80,.97,abs(sin((P.x*1.3+w*4.)*3.14159+1.))));
    float pail=step(.985,h31(floor(P*46.)))*.9;
    float dif=clamp(nl*.62+.38,0.,1.);dif*=dif;
    col=alb*(dif*1.15+.06)+alb*vec3(.3,.4,.65)*.10*clamp(dot(N,vec3(.75,-.35,.56)),0.,1.);
    col+=alb*alb*pow(1.-zz,2.2)*.35;
    col=col*(1.-F*.5)+env(Rf)*(F+.05);
    col+=vec3(1.)*(pow(max(dot(N,H),0.),260.)*1.8+pow(max(dot(N,H),0.),22.)*.10)+pail*pow(max(dot(N,H),0.),6.)*1.5;
  }else if(uType==1){
    /* bille de verre : on voit à travers, un ruban torsadé de couleur dans son cœur */
    vec3 T=refract(-V,N,1./1.48);float Lc=2.*dot(-N,T);vec3 acc=vec3(0.);float tr=1.;
    for(int k=0;k<9;k++){vec3 x=N+T*Lc*(float(k)+.5)/9.,o=uM*x;
      float rad=length(o.xz),ang=atan(o.z,o.x)+o.y*3.4;
      float a1=smoothstep(.20,.02,abs(sin(ang))*rad)*smoothstep(.62,.46,rad)*smoothstep(.80,.55,abs(o.y));
      float a2=smoothstep(.16,.02,abs(sin(ang+1.571))*rad)*smoothstep(.40,.28,rad)*smoothstep(.70,.45,abs(o.y));
      vec3 cc=mix(uC1,uC2,smoothstep(.1,.55,rad));
      float al=clamp(a1*.55+a2*.5,0.,1.);cc=mix(cc,uC3,a2/(a1+a2+.001));
      float ecl=.35+.65*clamp(dot(normalize(x+vec3(0.,0.,.2)),LU)*.5+.6,0.,1.);
      acc+=tr*al*cc*ecl*1.5;tr*=1.-al;}
    vec3 fond=vec3(.30,.33,.34)*(.55+.45*smoothstep(-.9,.6,dot(N.xy,vec2(.5,-.7))));
    col=acc+tr*fond;
    col+=tr*vec3(.9,1.,.95)*pow(clamp(dot(normalize(N.xy+1e-4),normalize(-LU.xy)),0.,1.),3.)*smoothstep(.25,.92,r)*.55;
    col*=mix(1.,.30,smoothstep(.78,.985,r));
    col=col*(1.-F)+env(Rf)*(F*1.3+.07);
    col+=vec3(1.)*pow(max(dot(N,H),0.),420.)*3.;
  }else if(uType==2){
    /* balle de ping-pong : mate, avec son cachet */
    float dif=clamp(nl*.7+.3,0.,1.);
    float pole=acos(clamp(P.z,-1.,1.)),an=atan(P.y,P.x);
    float tamp=smoothstep(.022,.008,abs(pole-.50))+smoothstep(.016,.006,abs(pole-.43));
    float et=0.;for(int k=0;k<3;k++){vec2 e=vec2(sin(pole)*cos(an),sin(pole)*sin(an))-vec2(float(k-1)*.14,0.);float ae=atan(e.y,e.x),re=length(e);et+=smoothstep(.012,.0,re-.055*(.62+.38*cos(ae*5.+1.571)));}
    tamp=clamp(tamp+et,0.,1.)*step(0.,P.z);
    float joint=smoothstep(.012,.004,abs(P.y+.12*sin(P.x*3.)))*.10;
    vec3 alb=mix(uC1,uC2,tamp)*(1.-joint);
    col=alb*(dif*dif*1.1+.07)+alb*uC1*pow(1.-zz,1.5)*.30;
    col=col*(1.-F*.3)+env(Rf)*(F*.35+.012);
    col+=vec3(1.)*(pow(max(dot(N,H),0.),60.)*.35+pow(max(dot(N,H),0.),9.)*.06);
  }else{
    /* boule à facettes : des petits miroirs, chacun renvoie sa lampe */
    float la=asin(clamp(P.y,-1.,1.)),nb=15.,il=floor((la/3.14159+.5)*nb),lc=((il+.5)/nb-.5)*3.14159;
    float nlo=max(4.,floor(30.*cos(lc)+.5)),lo=atan(P.z,P.x),io=floor((lo/6.28318+.5)*nlo),oc=((io+.5)/nlo-.5)*6.28318;
    vec3 C=vec3(cos(lc)*cos(oc),sin(lc),cos(lc)*sin(oc));vec3 Nf=normalize(C*uM);
    float fl=abs((la/3.14159+.5)*nb-il-.5)*2.,fo=abs((lo/6.28318+.5)*nlo-io-.5)*2.;
    float joint=smoothstep(.80,.96,max(fl,fo));
    float al=h31(vec3(il,io,3.));
    vec3 Rm=reflect(-V,normalize(mix(N,Nf,.92)));
    col=env(Rm)*(1.25+.5*al)*mix(vec3(.82,.86,.92),uC1,.10)+vec3(.02);
    col+=vec3(1.,.97,.9)*pow(max(dot(Nf,H),0.),900.)*40.;
    col=mix(col,vec3(.01),joint*.85);
    col*=.35+.65*clamp(nl*.5+.75,0.,1.);
  }
  if(uChaud>0.){float b=fbm(P*2.6+vec3(0.,uT*.35,0.)),h=uChaud;
    vec3 br=mix(vec3(.9,.10,.0),vec3(1.,.62,.08),smoothstep(.3,.8,h+b*.4-.2));br=mix(br,vec3(1.,.95,.75),smoothstep(.75,1.05,h+b*.25));
    float fis=smoothstep(.55,.40,abs(b-.5)*2.+(1.-h)*.9);
    col=mix(col,col*(1.-.75*h)+br*(.35+1.6*fis)*(.6+.4*sin(uT*(4.+10.*h))*h),clamp(h*1.25,0.,1.));}
  col=col/(1.+col*.30);
  gl_FragColor=vec4(pow(max(col,0.),vec3(.4545))*cv*uA,cv*uA);
}`;

/* ---------- les points de lumière : étincelles des rebonds, taches de la boule à facettes ---------- */
const PT_V=`attribute vec2 p;uniform vec2 uRes,uC;uniform float uR;varying vec2 vU;
void main(){vU=p;vec2 q=uC+p*uR;gl_Position=vec4(q.x/uRes.x*2.-1.,1.-q.y/uRes.y*2.,0.,1.);}`;
const PT_F=`precision mediump float;varying vec2 vU;uniform vec4 uCol;
void main(){float d=dot(vU,vU);if(d>1.)discard;float a=(1.-d);a=a*a*uCol.a;gl_FragColor=vec4(uCol.rgb*a,0.);}`;

function cree(canvas,opt){opt=opt||{};
  const gl=canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance',preserveDrawingBuffer:!!opt.garde});
  if(!gl)return null;
  const prog=(v,f)=>{const P=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const sh=gl.createShader(t);gl.shaderSource(sh,s);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error('programme de dessin : '+gl.getShaderInfoLog(sh));gl.attachShader(P,sh)}
    gl.bindAttribLocation(P,0,'p');gl.linkProgram(P);if(!gl.getProgramParameter(P,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(P));
    const U={},n=gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS);for(let i=0;i<n;i++){const a=gl.getActiveUniform(P,i),nom=a.name.replace(/\[0\]$/,'');U[nom]=gl.getUniformLocation(P,nom)}return{P,U}};
  let fond,bal,pt;try{fond=prog(FOND_V,FOND_F);bal=prog(BAL_V,BAL_F);pt=prog(PT_V,PT_F)}catch(e){console.error(e);return null}
  const carre=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,carre);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  gl.disable(gl.DEPTH_TEST);
  const fB=new Float32Array(NB*4),fBC=new Float32Array(NB*4),fBK=new Float32Array(NB*4),fE=new Float32Array(16),fI=new Float32Array(NC*4),fIC=new Float32Array(NC*3),fP=new Float32Array(NP*4),fPC=new Float32Array(NP*4),m3=new Float32Array(9);
  const api={gl,finesse:1,lent:0,
    /* la définition du dessin : celle de l'écran, plafonnée, et réduite si l'appareil n'arrive pas à suivre */
    taille(){const dpr=Math.min(window.devicePixelRatio||1,opt.dpr||2),l=canvas.clientWidth||innerWidth,h=canvas.clientHeight||innerHeight;let k=dpr*api.finesse;const maxi=opt.pixels||3.2e6;if(l*h*k*k>maxi)k=Math.sqrt(maxi/(l*h));
      const w=Math.max(2,Math.round(l*k)),hh=Math.max(2,Math.round(h*k));if(canvas.width!==w||canvas.height!==hh){canvas.width=w;canvas.height=hh}return[w,hh]},
    mesure(dt){if(dt>.034)api.lent+=dt;else api.lent=Math.max(0,api.lent-dt*.5);if(api.lent>1.6&&api.finesse>.5&&!opt.net){api.finesse=Math.max(.5,api.finesse*.8);api.lent=0}},
    dessine(sc){const[w,h]=api.taille(),S=w/sc.L,B=sc.balles||[];gl.viewport(0,0,w,h);
      /* le fond */
      gl.useProgram(fond.P);gl.disable(gl.BLEND);fB.fill(0);fBC.fill(0);fBK.fill(0);
      let n=0;for(const b of B){if(n>=NB||b.a<=.01)continue;const c=b.c[0],k=b.k||1;fB.set([b.x*S,b.y*S,b.d+(k-1)*2.2,b.r*S*k],n*4);
        fBC.set([c[0],c[1],c[2],b.a*(b.lum==null?1:b.lum)],n*4);fBK.set([b.type===1?1:0,b.chaud||0,0,0],n*4);n++}
      fE.fill(0);(sc.bords||[]).forEach((e,i)=>{if(e)fE.set(e,i*4)});
      fI.fill(0);fIC.fill(0);(sc.chocs||[]).slice(-NC).forEach((c,i)=>{fI.set([c.x,c.y,c.age,c.f],i*4);fIC.set(c.c||[1,1,1],i*3)});
      fP.fill(0);fPC.fill(0);(sc.portes||[]).slice(0,NP).forEach((p,i)=>{fP.set([p.x0,p.x1,i*1.7,p.f==null?1:p.f],i*4);fPC.set([p.c[0],p.c[1],p.c[2],1],i*4)});
      gl.uniform2f(fond.U.uRes,w,h);gl.uniform1f(fond.U.uS,S);gl.uniform1f(fond.U.uT,sc.t%1000);
      gl.uniform4fv(fond.U.uB,fB);gl.uniform4fv(fond.U.uBC,fBC);gl.uniform4fv(fond.U.uBK,fBK);gl.uniform4fv(fond.U.uE,fE);gl.uniform4fv(fond.U.uI,fI);gl.uniform3fv(fond.U.uIC,fIC);gl.uniform4fv(fond.U.uP,fP);gl.uniform4fv(fond.U.uPC,fPC);
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4);
      /* les points de lumière, sous les balles */
      const P=sc.points||[];if(P.length){gl.useProgram(pt.P);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.uniform2f(pt.U.uRes,w,h);
        for(const p of P){if(p.a<=.004)continue;gl.uniform2f(pt.U.uC,p.x*S,p.y*S);gl.uniform1f(pt.U.uR,p.r*S);gl.uniform4f(pt.U.uCol,p.c[0],p.c[1],p.c[2],p.a);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}}
      /* les balles (couleurs déjà multipliées par leur opacité) */
      gl.useProgram(bal.P);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.uniform2f(bal.U.uRes,w,h);gl.uniform1f(bal.U.uT,sc.t%1000);
      for(const b of B){if(b.a<=.01)continue;const k=b.k||1,R=b.r*S*k,q=b.q,x=q[0],y=q[1],z=q[2],ww=q[3];
        /* la matrice qui ramène un point vu à l'écran dans le repère de la balle (transposée de sa rotation), rangée par colonnes */
        m3[0]=1-2*(y*y+z*z);m3[3]=2*(x*y+z*ww);m3[6]=2*(x*z-y*ww);m3[1]=2*(x*y-z*ww);m3[4]=1-2*(x*x+z*z);m3[7]=2*(y*z+x*ww);m3[2]=2*(x*z+y*ww);m3[5]=2*(y*z-x*ww);m3[8]=1-2*(x*x+y*y);
        gl.uniformMatrix3fv(bal.U.uM,false,m3);gl.uniform1i(bal.U.uType,b.type|0);gl.uniform3fv(bal.U.uC1,b.c[0]);gl.uniform3fv(bal.U.uC2,b.c[1]);gl.uniform3fv(bal.U.uC3,b.c[2]);
        gl.uniform1f(bal.U.uAA,1.2/Math.max(4,R));gl.uniform1f(bal.U.uChaud,b.chaud||0);gl.uniform1f(bal.U.uFete,b.type===3?1:0);gl.uniform1f(bal.U.uR,R);
        if(b.flou)for(const f of b.flou){gl.uniform2f(bal.U.uC,f[0]*S,f[1]*S);gl.uniform1f(bal.U.uA,f[2]*b.a);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
        gl.uniform2f(bal.U.uC,b.x*S,b.y*S);gl.uniform1f(bal.U.uA,b.a);gl.drawArrays(gl.TRIANGLE_STRIP,0,4)}
    }};
  return api}
return{cree};
})();
