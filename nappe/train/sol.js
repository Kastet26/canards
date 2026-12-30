/* Le train miniature : le sol, dessiné par la carte graphique. La neige (relief, ombres bleues, grains qui brillent), le lac gelé et les sentiers.
   DECOR est lu par ../rendu.js : quand il existe, cette passe remplace l'eau. terr = grille de voie.js : r hauteur de neige, g lac (positif dedans), b distance à la voie, a sentier. */
'use strict';
const DECOR={dossier:'train/img/',images:['sol.webp','glace.webp'],sol:`uniform sampler2D ima,imb,terr;uniform vec4 G,V;
float H(vec2 p){return texture(terr,(p-G.xy)/G.zw).r;}
float ha(vec2 i){return fract(sin(dot(i,vec2(127.1,311.7)))*43758.5453);}
float br(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ha(i),ha(i+vec2(1.,0.)),f.x),mix(ha(i+vec2(0.,1.)),ha(i+vec2(1.,1.)),f.x),f.y);}
void main(){vec2 p=ici();float bt=bord(p);if(bt>2.5){o=vec4(0.);return;}
  const vec2 S=vec2(-.707,-.707);vec4 T=texture(terr,(p-G.xy)/G.zw);float e=.8,h=T.r;
  vec2 n=vec2(H(p+vec2(e,0.))-H(p-vec2(e,0.)),H(p+vec2(0.,e))-H(p-vec2(0.,e)))/(2.*e);
  vec3 g1=texture(ima,p/41.).rgb,g2=texture(ima,p.yx/17.+.37).rgb;vec2 gr=(g1.rg*2.-1.)*.16+(g2.rg*2.-1.)*.10;
  float so=0.;for(int i=1;i<6;i++){float k=float(i)*1.1;so=max(so,smoothstep(.0,.75,H(p+S*k)-h-k*.42));}
  vec2 m=n*1.25+gr;float li=clamp(.62-dot(m,S)*.95,0.,1.25);li=mix(.50,li,.35+.65*V.y)*(1.-.42*so*V.y);
  vec3 col=mix(vec3(.47,.58,.80),vec3(.93,.955,.99),smoothstep(.05,.95,li));
  col*=mix(1.,.90+.12*smoothstep(.3,.7,br(p*.045+vec2(t*.012,0.))),V.y);
  float s=T.a;if(s>0.){float pas=g2.r*.5+g1.g*.5;col=mix(col,vec3(.70,.72,.78)*(.72+.5*pas),smoothstep(.05,.55,s)*.62);}
  col*=1.-.20*smoothstep(3.6,1.2,T.b);
  float sc=smoothstep(.12,.5,g1.b)*smoothstep(.60,.82,br(p*1.7+vec2(sin(t*.23)*2.,t*.31)));col+=vec3(1.,.98,.94)*sc*(.25+.75*V.y)*.5;
  float l=T.g+(g2.r-.5)*.5;if(l>-.6){
    float w=br(p*.11+3.)*.55+br(p*.31)*.3+g1.r*.22;vec3 gl=texture(imb,p/78.+.5).rgb;float de=smoothstep(0.,7.,l);gl=mix(gl*1.18+.03,gl*.92,de);
    float re=br(p*vec2(.035,.12)+vec2(t*.05,t*.02))*.6+br(p*vec2(.09,.03)-t*.03)*.4;gl+=vec3(.55,.70,.85)*smoothstep(.42,.80,re+gr.x*.25)*.26*(.35+.65*V.y);
    float co=smoothstep(.62,.80,w+.34*smoothstep(3.4,.2,l));vec3 nl=mix(vec3(.62,.74,.90),vec3(.92,.95,.99),.55+gr.x*1.4-gr.y*1.2);gl=mix(gl,nl,co*.88);
    float bo=smoothstep(-.35,.35,l);col=mix(col,gl,bo);col*=1.-.30*smoothstep(1.1,.0,abs(l-.25))*step(0.,dot(n,S)+.02)*V.y;}
  o=vec4(col,1.);}`};
