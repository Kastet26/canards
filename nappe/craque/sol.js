/* La table qui craque : le plateau, ses fissures et le gouffre, dessinés par la carte graphique (lu par ../rendu.js).
   Pour chaque point ouvert, on suit le regard vers le fond depuis un œil placé à la hauteur OEIL au-dessus de la table : c'est ce qui donne la profondeur. L'œil bouge lentement (vue), donc les parois aussi.
   monde : 0 la lave, 1 l'œil géant, 2 le vide étoilé. Le canal alpha vaut 1 là où la table est ouverte : les morceaux qui tombent s'y dessinent. */
'use strict';
const DECOR={dossier:'craque/img/',images:['bois.webp','roche.webp','lave.webp','ciel.webp','iris.webp'],dessous:true,
OEIL:130,FOND:[60,56,78],
etat:{ouv:0,fis:0,monde:0,vue:[0,0],secousse:[0,0],lueur:0,or:0,oeil:[1,0,0,.4],regard:[0,0]},
u(){const e=this.etat;return{ouv:e.ouv,fis:e.fis,monde:e.monde,vue:e.vue,sec:e.secousse,lueur:e.lueur,dore:e.or,oeil:e.oeil,regard:e.regard,OE:this.OEIL,FO:this.FOND[e.monde]}},
sol:`uniform sampler2D ima,imb,imc,imd,ime,terr,sous;uniform vec4 G,V,oeil;uniform vec2 vue,sec,regard;uniform float ouv,fis,monde,lueur,dore,OE,FO;
float ha(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1.,0.)),f.x),mix(ha(i+vec2(0.,1.)),ha(i+vec2(1.,1.)),f.x),f.y);}
vec4 te(vec2 p){return texture(terr,(p-G.xy)/G.zw);}
vec3 teinte(){return monde<.5?vec3(1.,.38,.07):monde<1.5?vec3(.42,.95,.50):vec3(.36,.58,1.);}
/* la chaleur devient une couleur */
vec3 braise(float h){return vec3(smoothstep(.05,.55,h)*1.05,smoothstep(.28,.95,h)*.88,smoothstep(.72,1.25,h)*.75);}
vec3 lave(vec2 q){vec2 v=vec2(.9,.35)+vec2(sin(q.y*.05),cos(q.x*.04))*.8;float P=9.,ph=t/P,a=fract(ph),b=fract(ph+.5),w=abs(2.*a-1.);vec3 A=texture(imc,(q-v*(a-.5)*P)/118.+floor(ph)*.37).rgb,B=texture(imc,(q-v*(b-.5)*P)/118.+.5+floor(ph+.5)*.21).rgb,c=mix(A,B,w);
  float so=br(q*.06+t*.10)*.6+br(q*.14-t*.13)*.4,h=c.r*(1.0+.5*so)+smoothstep(.50,.85,so)*.34*c.b;h=max(h,.10+.12*so);vec3 cr=mix(vec3(.05,.022,.018),vec3(.20,.085,.05),c.g)*(.7+.6*so);return cr*(1.-smoothstep(.15,.5,h))+braise(h*1.15);}
vec3 etoiles(vec2 p){vec2 d=vue*.55;vec3 a=1.55*texture(imd,(p*1.0-d)/210.+vec2(t*.00035,.13)).rgb,b=texture(imd,(p.yx*1.0+d*.55)/128.+vec2(.4,t*.0006)).rgb;float s=.70+.60*br(p*.9+vec2(t*.9,-t*.7));return a*1.08+b*b*.65*s+vec3(.012,.018,.045);}
/* la peau de la bête : les plaques de roche servent d'écailles */
vec3 peau(vec2 q,vec2 L){vec3 r=texture(imb,q/46.).rgb,r2=texture(imb,q.yx/17.+.3).rgb;vec2 n=(r.rg*2.-1.)*1.0+(r2.rg*2.-1.)*.35;float d=clamp(.52-dot(n,L)*.75,0.,1.4),s=pow(clamp(.62-dot(n,L)*.75,0.,1.),7.);vec3 c=mix(vec3(.055,.11,.085),vec3(.17,.23,.12),r.b)*(.55+.75*br(q*.045));c=mix(c,vec3(.20,.10,.13),.45*smoothstep(.4,.8,br(q*.03+7.)));return c*(.25+1.05*d)+vec3(.55,.75,.62)*s*.30;}
/* oeil : taille, (libre), paupières ouvertes, pupille ouverte */
vec3 monstre(vec2 q,vec2 p){const vec2 L=vec2(-.6,-.72);float re=oeil.x*(1.+.012*sin(t*.9));vec2 e=q/re;float ou=oeil.z,X=e.x/50.,ha_=31.*(1.-X*X),hh=ha_*mix(.02,1.,ou),y=e.y,d=abs(y)-max(hh,0.);if(abs(X)>=1.)d=length(vec2(max(abs(e.x)-50.,0.),y));
  vec3 c=peau(q+vec2(0.,sign(y)*(1.-ou)*9.*smoothstep(26.,0.,d)),L);float pl=max(ha_,0.)+7.;float cr=exp(-pow((abs(y)-pl)/2.4,2.))*step(abs(X),1.05);c*=1.-.70*cr;float bo=exp(-pow((abs(y)-pl+5.)/3.4,2.))*step(abs(X),1.02);c*=1.+.55*bo*(y<0.?1.:.35);c*=.62+.38*smoothstep(0.,60.,abs(d));c*=1.-.65*smoothstep(3.2,0.,d);
  if(d<0.&&ou>.01){vec2 g=regard,i=e-g;i.x*=1.;float r=length(i)/21.5,an=atan(i.y,i.x);float ve=texture(imb,e/64.+.2).b;vec3 b=mix(vec3(.80,.74,.50),vec3(.62,.30,.16),smoothstep(.75,1.9,length(e)/27.));float vn=pow(1.-abs(br(vec2(an*5.,length(e)*.10))*2.-1.),9.)+pow(1.-abs(br(vec2(an*11.+4.,length(e)*.17))*2.-1.),12.);b=mix(b,vec3(.62,.07,.04),clamp(vn*smoothstep(.95,1.5,r)*.85,0.,.85));b*=.75+.35*ve;
    float fe=abs(i.x)/(21.5*mix(.05,.52,oeil.w)),fy=abs(i.y)/(21.5*.86),pu=pow(pow(fe,1.6)+pow(fy,2.2),.55);float rr=clamp((r-.16)/.84,0.,1.);vec3 ir=texture(ime,vec2(an/6.28318,1.-(1.-rr)*.98)).rgb;ir=pow(ir,vec3(.85))*(1.35-.55*r)*(1.+.55*smoothstep(.2,1.,dot(normalize(i+.001),-L))*smoothstep(.2,.9,r));ir*=smoothstep(.98,1.35,pu)*.85+.15;ir=mix(ir,vec3(.008,.006,.004),smoothstep(1.16,.92,pu));
    b=mix(ir,b,smoothstep(.97,1.03,r));b*=1.-.55*exp(-pow((r-1.)/.06,2.));vec2 k=e-g*.55+vec2(9.,9.)+(p-vue)*.05;float rf=smoothstep(1.,.72,length(k*vec2(1.,1.25))/5.2)+.45*smoothstep(1.,.6,length(k-vec2(-6.5,7.5))/2.1);b+=vec3(.92,.98,1.)*rf*.85;
    b*=1.-.80*smoothstep(-7.,-.2,d)*(y<0.?1.:.6);c=mix(c,b,smoothstep(0.,-.7,d));}
  return c;}
vec3 fond(vec2 q,vec2 p){return monde<.5?lave(q):monde<1.5?monstre(q,p):etoiles(p);}
/* sous l'épaisseur du bois : des piliers de roche qui s'élargissent vers le bas ; au-dessus du vide, des îles qui flottent et s'amincissent */
bool dur(vec2 q,float z,float r){vec4 T=te(q);return z<3.4?T.r>ouv:monde>1.5?T.a<1.2-(z-3.4)*(.16+.22*r):T.a<(z*.032+(r-.3)*min(z*.35,3.4));}
void main(){vec2 p=ici()+sec;float bt=bord(p);if(bt>2.5){o=vec4(0.);return;}
  vec4 T=te(p);const vec2 S=vec2(-.707,-.707);vec3 W=teinte();float J=V.z,sg=step(.001,ouv);
  vec3 jour=J<.5?mix(vec3(1.02,1.,.97),vec3(.98,.77,.56),J*2.):mix(vec3(.98,.77,.56),vec3(.38,.41,.54),J*2.-1.);float bou=J>.02?1.-(.10+.16*J)*smoothstep(20.,95.,length(p*vec2(.8,1.)))+.03*sin(t*7.1)*sin(t*4.3)*(1.-abs(J*2.-1.)):1.;
  if(T.r>ouv){
    /* ---------- le bois ---------- */
    float bran=sg*smoothstep(ouv+.10,ouv+.004,T.r),id=fract(T.r*173.3);vec2 dec=(vec2(id,fract(id*7.7))-.5)*bran*.9+vec2(sin(t*31.+id*50.),cos(t*27.+id*30.))*bran*.05;
    vec3 c=texture(ima,(p+dec)/vec2(200.,130.)+.5).rgb;c*=1.-bran*.34*(.4+.6*fract(id*3.3));
    float k=smoothstep(T.b,T.b+.05,fis*1.07),gr=br(p*vec2(1.2,4.))*.6+br(p*vec2(5.,9.))*.4;float w=(.05+.17*k+.20*bran)*(.55+.9*gr);
    float ex=te(p+vec2(.32,0.)).g-te(p-vec2(.32,0.)).g,ey=te(p+vec2(0.,.32)).g-te(p-vec2(0.,.32)).g;vec2 na=vec2(ex,ey);
    float pres=smoothstep(.75,.0,T.g)*k,m=(1.-smoothstep(w*.55,w+.07,T.g))*k;
    c*=1.+dot(normalize(na+1e-4),S)*-.42*pres*smoothstep(w,w+.12,T.g);c=mix(c,vec3(.80,.60,.36)*(.7+.5*gr),pres*.30*smoothstep(.45,.9,gr));
    float ombre=0.,lu=0.,rive=1.;if(ouv>0.){for(int i=0;i<8;i++){float a=float(i)*.7854;vec2 d=vec2(cos(a),sin(a));lu+=step(te(p+d*2.6).r,ouv)*.7+step(te(p+d*6.5).r,ouv)*.3;rive=min(rive,step(ouv,te(p+d*.42).r));ombre+=step(te(p+d*.95).r,ouv);}
      vec3 vif=mix(vec3(.90,.70,.44),vec3(.55,.36,.19),gr)*(.75+.45*br(vec2(p.x*1.5,p.y*9.)));c=mix(c,vif,(1.-rive)*.85);c*=1.-.035*ombre*rive;}
    c*=jour*bou;c*=mix(.55,1.,smoothstep(.0,-1.1,bt));c*=1.+.10*smoothstep(-2.2,-1.2,bt)*smoothstep(-.6,-1.4,bt);
    c+=W*lu*lueur*(.026+.026*J)*(.6+.8*texture(ima,p/vec2(200.,130.)+.5).r);
    float cf=lueur*smoothstep(.35,1.,fis)*(1.-.72*smoothstep(.02,.35,ouv));vec3 creux=mix(vec3(.018,.010,.006),W*(1.05+.35*sin(t*3.+p.x*.2)),cf*.92);
    creux=mix(creux,vec3(1.,.74,.26)*(1.05+.5*sin(p.x*.8+p.y*.6-t*6.)),dore);c=mix(c,creux,m);
    c+=mix(W*cf,vec3(1.,.66,.20),dore)*exp(-T.g/.9)*k*(.10+.22*J)*max(cf,dore);o=vec4(c,0.);return;}
  /* ---------- le gouffre : on descend le long du regard ---------- */
  float r=br(p*.23)*.6+br(p*.61)*.4,z=0.,za=0.,tou=0.;vec2 dv=(p-vue)/OE;for(int i=1;i<=30;i++){za=z;z=FO*pow(float(i)/30.,1.55);if(dur(p+dv*z,z,r)){tou=1.;break;}}
  vec3 c;if(tou>.5){for(int i=0;i<6;i++){float m=(za+z)*.5;if(dur(p+dv*m,m,r))z=m;else za=m;}vec2 q=p+dv*z;float f=z/FO,bas=exp(-(FO-z)/(FO*.42)),ha2=exp(-z/13.);
    if(z<3.4){/* la tranche du plateau */float h=z/3.4,fi=br(vec2((q.x+q.y)*3.,z*7.))*.6+br(vec2((q.x-q.y)*9.,z*2.))*.4;c=mix(vec3(.86,.64,.38),vec3(.40,.24,.12),h)*(.62+.6*fi);c*=1.-.45*h;c=c*jour*bou*.95+W*lueur*.32*h;}
    else{float e=.7;vec2 g=vec2(te(q+vec2(e,0.)).a-te(q-vec2(e,0.)).a,te(q+vec2(0.,e)).a-te(q-vec2(0.,e)).a);vec2 n=normalize(g+1e-4);vec2 a=abs(n);a/=a.x+a.y;vec3 tx=texture(imb,vec2(q.y/34.,z/92.)).rgb*a.x+texture(imb,vec2(q.x/34.,z/92.)+.31).rgb*a.y;vec2 pe=tx.rg*2.-1.;
      float ver=clamp(.42+pe.y*1.15,0.,1.5),lat=clamp(.55-dot(n,S)*.42+pe.x*.55,0.,1.4);vec3 ro=mix(vec3(.20,.15,.12),vec3(.52,.42,.34),tx.b);
      c=ro*(jour*bou*lat*exp(-z/19.)*1.15+vec3(.05,.052,.065));c+=ro*(W*.8+.2)*lueur*(monde<.5?bas*2.3+.18:bas*1.15+.42)*ver;if(monde<.5)c+=braise(smoothstep(.50,.30,tx.b)*bas*1.4)*.55*lueur;c*=1.-.30*smoothstep(3.4,6.,z)*smoothstep(9.,6.,z);if(monde>.5&&monde<1.5)c*=1.-.35*smoothstep(.75,1.,f);}
    c=mix(c,W*(monde<.5?.42:.10),f*f*.30*lueur);}
  else{vec2 q=p+dv*FO;c=fond(q,p);if(monde<1.5){float ao=smoothstep(-1.,11.,te(q).a-FO*.05-r*3.6);c*=monde<.5?.72+.28*ao:.30+.80*ao;}
    vec2 wo=monde<.5?vec2(sin(p.y*.9+t*2.6),cos(p.x*.8+t*2.2))*.0011:vec2(0.);vec4 s=texture(sous,gl_FragCoord.xy/R+wo);c=c*(1.-s.a)+s.rgb;c*=lueur*.85+.15;}
  o=vec4(c,1.);}`};
